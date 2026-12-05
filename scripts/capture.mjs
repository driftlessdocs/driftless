// Captures product images and short clips from a running copy of the product, in each theme.
// The views and clips are listed in driftless.config.ts under `capture`.
//
// Usage: npm run screenshots                 every view
//        npm run screenshots -- home settings only these views
//        npm run clips                       every clip, as .webm
//        npm run clips -- --gif              also write a .gif of each clip (needs ffmpeg)
//
// APP_URL overrides capture.appUrl. CHROMIUM_PATH uses an installed Chromium instead of
// Playwright's own (install that once with `npx playwright install chromium`).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at, config } from './lib/site.mjs';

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

mkdirSync(out, { recursive: true });
// capture.setup runs once in Node (for example to sign in). Its result goes to capture.init in the browser.
const setupData = capture.setup ? await capture.setup({ appUrl }) : undefined;
const initScript = (theme) => ({ content: `(${capture.init.toString()})(${JSON.stringify(theme)}, ${JSON.stringify(setupData ?? null)});` });
// Apps that keep a socket open never reach "networkidle", so wait for load and then briefly for quiet.
const open = async (page, path) => {
  await page.goto(`${appUrl}${path}`, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
};
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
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
      const image = view.selector ? await page.locator(view.selector).first().screenshot() : await page.screenshot();
      await sharp(image).webp({ quality: 82 }).toFile(join(out, `${view.name}-${theme}.webp`));
      console.log(`${view.name}-${theme}.webp`);
    }
    await context.close();
    continue;
  }

  for (const clip of items) {
    const temp = mkdtempSync(join(tmpdir(), 'driftless-clip-'));
    const context = await browser.newContext({ ...contextOptions, deviceScaleFactor: 1, recordVideo: { dir: temp, size: capture.viewport } });
    if (capture.init) await context.addInitScript(initScript(theme));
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
    if (hasFfmpeg) {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(trim), '-i', raw, '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', webm]);
      if (gif) {
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-vf', 'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', join(out, `${clip.name}-${theme}.gif`)]);
      }
    } else {
      renameSync(raw, webm);
      if (gif) console.warn('ffmpeg is not installed, so no GIF was made and the page load was not trimmed.');
    }
    rmSync(temp, { recursive: true, force: true });
    console.log(`${clip.name}-${theme}.webm${gif && hasFfmpeg ? ' + .gif' : ''}`);
  }
}
await browser.close();
