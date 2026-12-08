// Zoomed clips: the camera moves in on each click and each burst of typing, follows the action,
// then eases back out. Used by capture.mjs for a clip with `zoom` set.
//
// 1. During the recording, a page script reports each pointerdown and keydown, with the box of the
//    element that got it. The clip's steps do not change.
// 2. The clip is recorded at twice the viewport size, so a zoomed frame stays sharp.
// 3. After the recording, ffmpeg decodes the frames. Each frame is cropped to the camera's view,
//    scaled to the viewport size, given a pointer, and encoded again.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const FPS = 25;
// Seconds. A clip's zoom.timing overrides lead, move, hold and out.
export const DEFAULT_TIMING = { lead: 1, move: 0.8, hold: 1.2, out: 1 };
const FIXED = { typingGap: 0.6, glide: 0.6, ring: 0.45 };

// Runs in the page before the app's own scripts. Reports through the binding that capture.mjs exposes.
export const ZOOM_BINDING = '__driftlessZoomEvent';
export const zoomInitScript = `(() => {
  const report = window[${JSON.stringify(ZOOM_BINDING)}];
  if (typeof report !== 'function') return;
  const now = () => performance.timeOrigin + performance.now();
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  const control = (el) => el.closest?.('button, a, input, textarea, select, label, summary, [role], [contenteditable=""], [contenteditable="true"], [tabindex]') ?? el;
  // After each action, watch the control for 1.5 s. If it moves or leaves the page, the layout
  // changed, and the camera should not stay on the old place.
  let watch = 0;
  const follow = (el, start) => {
    const id = ++watch;
    const t0 = now();
    const tick = () => {
      if (id !== watch || now() - t0 > 1500) return;
      const b = box(el);
      if (!el.isConnected || Math.abs(b.x - start.x) > 40 || Math.abs(b.y - start.y) > 40) {
        report({ type: 'moved', t: now() });
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element)) return;
    const el = control(e.target);
    const b = box(el);
    report({ type: 'click', t: now(), x: e.clientX, y: e.clientY, box: b });
    follow(el, b);
  }, true);
  addEventListener('keydown', (e) => {
    const el = document.activeElement;
    if (!el || el === document.body) return;
    const target = control(el);
    const b = box(target);
    report({ type: 'key', t: now(), box: b });
    follow(target, b);
  }, true);
})();`;

// The pointer and click ring take the brand colour for the theme: zoom.color, then theme.accent,
// then the default accent in src/styles/tokens.css (the first --accent is light, the second dark).
export function zoomColor(zoom, config, theme) {
  const pick = (c) => (typeof c === 'string' ? c : c?.[theme]);
  let color = pick(zoom.color) ?? pick(config.theme?.accent);
  if (!color) {
    const tokens = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');
    const found = [...tokens.matchAll(/--accent:\s*([^;]+);/g)].map((m) => m[1].trim());
    color = (theme === 'dark' ? found[1] : found[0]) ?? '#3b5bdb';
  }
  // The colour goes into an SVG attribute, so keep only characters a CSS colour uses.
  return color.replace(/[^#\w\s(),.%-]/g, '');
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

// Turns raw page events (ms, page clock) into actions in clip seconds.
// Keys close together become one typing action that lasts from the first key to the last.
export function toActions(events, startMs) {
  const actions = [];
  for (const e of events) {
    const t = (e.t - startMs) / 1000;
    if (t < 0) continue;
    const last = actions.at(-1);
    if (e.type === 'moved') {
      if (last && last.moved === undefined && t >= last.end) last.moved = t;
      continue;
    }
    if (e.type === 'key' && last?.type === 'type' && t - last.end <= FIXED.typingGap) {
      last.end = t;
      delete last.moved;
      continue;
    }
    if (e.type === 'key') actions.push({ type: 'type', t, end: t, box: e.box });
    else actions.push({ type: 'click', t, end: t, box: e.box, x: e.x, y: e.y });
  }
  return actions;
}

// The view for one action: the element and some space around it, no closer than maxScale.
function frameFor(box, { width, height, scale, padding }) {
  const needW = Math.max(box.w + 2 * padding, ((box.h + 2 * padding) * width) / height);
  const s = clamp(width / needW, 1, scale);
  return { cx: box.x + box.w / 2, cy: box.y + box.h / 2, s };
}

// Keeps the view inside the frame.
function fit(view, width, height) {
  const hw = width / view.s / 2;
  const hh = height / view.s / 2;
  return { cx: clamp(view.cx, hw, width - hw), cy: clamp(view.cy, hh, height - hh), s: view.s };
}

// True if the box, with a small margin, is already inside the view.
function inView(box, view, width, height) {
  const hw = width / view.s / 2;
  const hh = height / view.s / 2;
  const m = 16;
  return box.x - m >= view.cx - hw && box.x + box.w + m <= view.cx + hw && box.y - m >= view.cy - hh && box.y + box.h + m <= view.cy + hh;
}

// Returns camera(t) → { cx, cy, s }: the centre of the view in CSS pixels, and the zoom.
export function cameraPath(actions, opts) {
  const { width, height } = opts;
  const T = { ...DEFAULT_TIMING, ...opts.timing };
  const full = { cx: width / 2, cy: height / 2, s: 1 };
  const keys = [{ t: 0, v: full }];
  const push = (t, v) => keys.push({ t: Math.max(t, keys.at(-1).t), v });
  let current = full;
  let lastEnd = -Infinity;
  actions.forEach((a, i) => {
    // If the control is already in view, such as an item in a menu that just opened, the camera stays still.
    const stay = current !== full && inView(a.box, current, width, height);
    const view = stay ? current : fit(frameFor(a.box, opts), width, height);
    if (!stay) {
      // A new shot starts from the full frame. An action soon after the last one pans from there.
      push(current === full ? a.t - T.lead : Math.max(lastEnd, a.t - T.move), current);
      push(a.t, view);
    }
    push(a.end, view);
    current = view;
    lastEnd = a.end;
    const next = actions[i + 1];
    // If the layout changed after the action, move out at once instead of holding on the old place.
    const hold = a.moved >= a.end ? Math.min(T.hold, a.moved - a.end) : T.hold;
    const backOut = a.end + hold + T.out;
    if (!next || next.t - T.lead >= backOut) {
      push(a.end + hold, view);
      push(backOut, full);
      current = full;
    }
  });
  return (t) => {
    let j = keys.length - 1;
    while (j > 0 && keys[j].t > t) j--;
    const a = keys[j];
    const b = keys[j + 1];
    if (!b || b.t === a.t) return fit(a.v, width, height);
    const p = ease(clamp((t - a.t) / (b.t - a.t), 0, 1));
    // Interpolate the zoom as a ratio, so zooming in and out move at an even pace.
    const s = a.v.s * (b.v.s / a.v.s) ** p;
    return fit({ cx: a.v.cx + (b.v.cx - a.v.cx) * p, cy: a.v.cy + (b.v.cy - a.v.cy) * p, s }, width, height);
  };
}

// Returns pointer(t) → { x, y, ring }: where to draw the pointer, and the click ring's progress (0–1) if one shows.
export function pointerPath(actions, { width, height }) {
  const clicks = actions.filter((a) => a.type === 'click');
  const rest = { x: width * 0.62, y: height * 0.62 };
  return (t) => {
    let from = rest;
    let fromT = 0;
    for (const c of clicks) {
      const to = { x: c.x, y: c.y };
      if (t < c.t) {
        const start = Math.max(fromT, c.t - FIXED.glide);
        const p = ease(clamp((t - start) / (c.t - start || 1), 0, 1));
        return { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p, ring: null };
      }
      from = to;
      fromT = c.t;
    }
    const since = t - fromT;
    return { ...from, ring: clicks.length && since <= FIXED.ring ? since / FIXED.ring : null };
  };
}

// The pointer and click ring, drawn on the output frame. Plain SVG, so no image files are needed.
// It is a small square around the pointer, placed with top and left, because a full-frame SVG is slow to draw.
function overlay(pos, view, { width, height }, colors) {
  const k = Math.sqrt(view.s);
  const x = (pos.x - (view.cx - width / view.s / 2)) * view.s;
  const y = (pos.y - (view.cy - height / view.s / 2)) * view.s;
  const half = Math.ceil(40 * k);
  const left = Math.round(clamp(x - half, 0, width - 2 * half));
  const top = Math.round(clamp(y - half, 0, height - 2 * half));
  const px = x - left;
  const py = y - top;
  let ring = '';
  if (pos.ring !== null) {
    const r = (8 + 26 * pos.ring) * k;
    ring = `<circle cx="${px}" cy="${py}" r="${r}" fill="none" stroke="${colors.ring}" stroke-width="3" opacity="${0.7 * (1 - pos.ring)}"/>`;
  }
  const arrow = `<path transform="translate(${px} ${py}) scale(${(22 * k) / 24})" d="M1 1 L1 19 L6 14.5 L9.5 22 L13 20.5 L9.5 13 L16 13 Z" fill="${colors.pointer}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${2 * half}" height="${2 * half}">${ring}${arrow}</svg>`;
  return { input: Buffer.from(svg), left, top };
}

const run = (cmd, args, stdio) => {
  const child = spawn(cmd, args, { stdio });
  const done = new Promise((resolve, reject) => {
    let err = '';
    child.stderr?.on('data', (d) => { err += d; });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}: ${err.trim()}`))));
  });
  return { child, done };
};

// Crops, scales and re-encodes the raw recording. `source` is the recorded size, twice the viewport.
export async function renderZoomed({ sharp, raw, trim, out, viewport, source, actions, options, color }) {
  const colors = { ring: color, pointer: color };
  const { width, height } = viewport;
  const opts = { width, height, scale: options.scale ?? 1.8, padding: options.padding ?? 120, timing: options.timing };
  const camera = cameraPath(actions, opts);
  const pointer = options.cursor === false ? null : pointerPath(actions, opts);
  const ratio = source.width / width;
  const frameBytes = source.width * source.height * 4;

  const dec = run('ffmpeg', ['-loglevel', 'error', '-ss', String(trim), '-i', raw, '-an', '-vf', `fps=${FPS}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], ['ignore', 'pipe', 'pipe']);
  const enc = run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(FPS), '-i', '-', '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-pix_fmt', 'yuv420p', out], ['pipe', 'ignore', 'pipe']);
  const write = (buf) => new Promise((resolve) => {
    if (enc.child.stdin.write(buf)) resolve();
    else enc.child.stdin.once('drain', resolve);
  });
  const render = async (frame, t) => {
    const view = camera(t);
    const w = Math.round((width / view.s) * ratio);
    const h = Math.round((height / view.s) * ratio);
    const left = clamp(Math.round((view.cx - width / view.s / 2) * ratio), 0, source.width - w);
    const top = clamp(Math.round((view.cy - height / view.s / 2) * ratio), 0, source.height - h);
    let img = sharp(frame, { raw: { width: source.width, height: source.height, channels: 4 } })
      .extract({ left, top, width: w, height: h })
      .resize(width, height, { kernel: 'lanczos3' });
    if (pointer) img = img.composite([overlay(pointer(t), view, opts, colors)]);
    return img.ensureAlpha().raw().toBuffer();
  };

  // Render a few frames at once, and write them in order.
  const queue = [];
  let chunks = [];
  let buffered = 0;
  let n = 0;
  for await (const chunk of dec.child.stdout) {
    chunks.push(chunk);
    buffered += chunk.length;
    if (buffered < frameBytes) continue;
    let all = Buffer.concat(chunks, buffered);
    while (all.length >= frameBytes) {
      queue.push(render(all.subarray(0, frameBytes), n++ / FPS));
      all = all.subarray(frameBytes);
      if (queue.length >= 6) await write(await queue.shift());
    }
    chunks = all.length ? [all] : [];
    buffered = all.length;
  }
  while (queue.length) await write(await queue.shift());
  enc.child.stdin.end();
  await Promise.all([dec.done, enc.done]);
}
