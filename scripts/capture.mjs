// Captures product images and short clips from a running copy of the product, in each theme.
// The views and clips are listed in driftless.config.ts under `capture`.
//
// Usage: npm run screenshots                 every view
//        npm run screenshots -- home settings only these views
//        npm run clips                       every clip, as .webm
//        npm run clips -- --gif              also write a .gif of each clip (needs ffmpeg)
//
// A clip with `zoom` set moves in on each click and each burst of typing (see lib/zoom.mjs).
//
// APP_URL overrides capture.appUrl. CHROMIUM_PATH uses an installed Chromium instead of
// Playwright's own (install that once with `npx playwright install chromium`).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at, config } from './lib/site.mjs';
import { renderZoomed, toActions, ZOOM_BINDING, zoomColor, zoomInitScript } from './lib/zoom.mjs';

// Playwright and sharp are large, so the package does not install them. Add them to the site folder once.
const load = (name) => import(name).catch(() => {
  console.error(`Capture needs ${name}. Install it in the site folder: npm install --save-dev playwright sharp`);
  process.exit(1);
});
const { chromium } = await load('playwright');
const { default: sharp } = await load('sharp');

const { capture } = config;
const appUrl = (process.env.APP_URL ?? capture.appUrl).replace(/\/$/, '');
const out = at('public/product');

// Capture only from a copy running on this computer, so customer data cannot reach the docs by accident.
const host = new URL(appUrl).hostname.replace(/^\[|\]$/g, '');
const local = ['localhost', '127.0.0.1', '::1'].includes(host) || host.endsWith('.localhost');
if (!local && process.env.CAPTURE_ALLOW_REMOTE !== '1') {
  console.error(`Refusing to capture from ${host}. Capture from a local copy with demo data.`);
  console.error('To capture from a test server that holds only demo data, set CAPTURE_ALLOW_REMOTE=1.');
  process.exit(1);
}
const args = process.argv.slice(2);
const clipsMode = args.includes('--clips');
const gif = args.includes('--gif');
const only = args.filter((a) => !a.startsWith('--'));
const pick = (items) => items.filter((i) => !only.length || only.includes(i.name));
const hasFfmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

const makeGif = (webm, file) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-vf', 'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', file]);

mkdirSync(out, { recursive: true });
// capture.setup runs once in Node (for example to sign in). Its result goes to capture.init in the browser.
const setupData = capture.setup ? await capture.setup({ appUrl }) : undefined;
const initScript = (theme) => ({ content: `(${capture.init.toString()})(${JSON.stringify(theme)}, ${JSON.stringify(setupData ?? null)});` });
// Apps that keep a socket open never reach "networkidle", so wait for load and then briefly for quiet.
const open = async (page, path) => {
  await page.goto(`${appUrl}${path}`, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
};
const launchOptions = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
const browser = await chromium.launch(launchOptions);
// A view with a selector shows one part of the screen. With padding, it keeps that much of the screen
// around the element, so the reader sees where the part is. The area stays inside the viewport.
const focused = async (page, view) => {
  const element = page.locator(view.selector).first();
  if (!view.padding) return element.screenshot();
  await element.scrollIntoViewIfNeeded();
  const b = await element.boundingBox();
  const { width, height } = capture.viewport;
  const x = Math.max(0, b.x - view.padding);
  const y = Math.max(0, b.y - view.padding);
  return page.screenshot({ clip: { x, y, width: Math.min(width, b.x + b.width + view.padding) - x, height: Math.min(height, b.y + b.height + view.padding) - y } });
};
// Playwright records video at 1x even with deviceScaleFactor 2. A browser that renders at 2x records at 2x.
let sharpBrowser;
const zoomBrowser = async () => (sharpBrowser ??= await chromium.launch({ ...launchOptions, args: ['--force-device-scale-factor=2'] }));
const items = pick(clipsMode ? capture.clips : capture.views);
if (!items.length) console.log(`No ${clipsMode ? 'clips' : 'views'} to capture. Add them to capture in driftless.config.ts.`);

for (const theme of capture.themes) {
  const contextOptions = { viewport: capture.viewport, deviceScaleFactor: 1.25, colorScheme: theme, reducedMotion: clipsMode ? 'no-preference' : 'reduce' };

  if (!clipsMode) {
    const context = await browser.newContext(contextOptions);
    if (capture.init) await context.addInitScript(initScript(theme));
    const page = await context.newPage();
    for (const view of items) {
      await open(page, view.path);
      if (view.prepare) await view.prepare(page);
      await page.waitForTimeout(600);
      const image = view.selector ? await focused(page, view) : await page.screenshot();
      await sharp(image).webp({ quality: 82 }).toFile(join(out, `${view.name}-${theme}.webp`));
      console.log(`${view.name}-${theme}.webp`);
    }
    await context.close();
    continue;
  }

  for (const clip of items) {
    const temp = mkdtempSync(join(tmpdir(), 'driftless-clip-'));
    // A zoomed clip is recorded at twice the size, so the close-up frames stay sharp.
    const zoom = clip.zoom && hasFfmpeg ? (clip.zoom === true ? {} : clip.zoom) : null;
    if (clip.zoom && !hasFfmpeg) console.warn(`${clip.name}: zoom needs ffmpeg, so this clip is not zoomed.`);
    const source = zoom ? { width: capture.viewport.width * 2, height: capture.viewport.height * 2 } : capture.viewport;
    const context = await (zoom ? await zoomBrowser() : browser).newContext({ ...contextOptions, deviceScaleFactor: zoom ? 2 : 1, recordVideo: { dir: temp, size: source } });
    if (capture.init) await context.addInitScript(initScript(theme));
    const events = [];
    if (zoom) {
      await context.exposeBinding(ZOOM_BINDING, (_source, event) => { events.push(event); });
      await context.addInitScript({ content: zoomInitScript });
    }
    const page = await context.newPage();
    const started = Date.now();
    await open(page, clip.path);
    await page.waitForTimeout(400);
    // The recording starts when the page opens. Trim the page load from the front of the clip.
    const trim = (Date.now() - started) / 1000;
    await clip.steps(page);
    await page.waitForTimeout(800);
    const video = page.video();
    await context.close();
    const raw = await video.path();
    const webm = join(out, `${clip.name}-${theme}.webm`);
    if (zoom) {
      await renderZoomed({ sharp, raw, trim, out: webm, viewport: capture.viewport, source, actions: toActions(events, started + trim * 1000), options: zoom, color: zoomColor(zoom, config, theme) });
    } else if (hasFfmpeg) {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(trim), '-i', raw, '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', webm]);
    } else {
      renameSync(raw, webm);
      if (gif) console.warn('ffmpeg is not installed, so no GIF was made and the page load was not trimmed.');
    }
    if (gif && hasFfmpeg) makeGif(webm, join(out, `${clip.name}-${theme}.gif`));
    rmSync(temp, { recursive: true, force: true });
    console.log(`${clip.name}-${theme}.webm${gif && hasFfmpeg ? ' + .gif' : ''}`);
  }
}
await browser.close();
await sharpBrowser?.close();
