// Tests click to enlarge in a browser, on the CI test site in test/fixture/dist.
// Build the test site first (npm run test:site), then: npm run test:lightbox
// Needs Playwright's Chromium: npx playwright install chromium
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const dist = 'test/fixture/dist';
if (!existsSync(join(dist, 'start/index.html'))) {
  console.error('Build the test site first: npm run test:site');
  process.exit(1);
}
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.json': 'application/json' };
const server = createServer((req, res) => {
  let file = join(dist, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, ''));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const failures = [];
const expect = (name, ok) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failures.push(name); };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/start/`, { waitUntil: 'networkidle' });
  const dialog = page.locator('#lightbox');
  const isOpen = () => dialog.evaluate((d) => d.open);

  // Which images get a button.
  const triggers = page.locator('.zoom-trigger');
  expect('five items get an enlarge button: diagram, screenshot, Markdown image, clip and video', await triggers.count() === 5);
  expect('an image inside a link gets no button', await page.locator('a .zoom-trigger, a .zoomable-image').count() === 0);
  expect('a small badge gets no button', await page.locator('.zoomable-image img[src$="badge.png"]').count() === 0);
  expect('the buttons have accessible names', (await triggers.evaluateAll((b) => b.map((x) => x.getAttribute('aria-label')))).join() === 'Enlarge diagram,Enlarge screenshot,Enlarge image,Enlarge video,Enlarge video');

  // Open with the keyboard, close with Esc.
  const diagramBtn = page.locator('.diagram-canvas .zoom-trigger');
  await diagramBtn.focus();
  await page.keyboard.press('Enter');
  expect('Enter on the button opens the dialog', await isOpen());
  expect('the dialog is modal and named by the alt text', await dialog.evaluate((d) => d.matches(':modal') && d.getAttribute('aria-modal') === 'true' && d.getAttribute('aria-label') === 'Fixture diagram: the docs loop.'));
  expect('focus moves to the close button', await page.evaluate(() => document.activeElement?.matches('[data-lightbox-close]')));
  expect('the enlarged diagram keeps its alt text', await page.locator('.lightbox-item[role="img"]').getAttribute('aria-label') === 'Fixture diagram: the docs loop.');
  expect('the caption shows', await page.locator('#lightbox-caption').textContent() === 'A fixture diagram');
  const sizes = await page.evaluate(() => ({
    inline: document.querySelector('.diagram-canvas svg').getBoundingClientRect().width,
    big: document.querySelector('.lightbox-item').getBoundingClientRect().width,
  }));
  expect('the diagram shows larger than on the page', sizes.big > sizes.inline * 1.4);
  expect('the copy adds no duplicate ids', await page.evaluate(() => document.querySelectorAll('.lightbox-item [id]').length === 0));
  await page.keyboard.press('Escape');
  expect('Esc closes the dialog', !(await isOpen()));
  expect('focus returns to the button', await diagramBtn.evaluate((b) => b === document.activeElement));

  // A click on the diagram opens it. Zoom, then a click beside the image closes it.
  await page.locator('.diagram-canvas').click({ position: { x: 40, y: 40 } });
  expect('a click on the diagram opens the dialog', await isOpen());
  await page.locator('[data-lightbox-zoom]').click();
  expect('Zoom makes the diagram larger than the window, so it scrolls', await page.locator('[data-lightbox-stage]').evaluate((s) => s.scrollWidth > s.clientWidth));
  await page.locator('[data-lightbox-zoom]').click();
  await page.locator('[data-lightbox-stage]').click({ position: { x: 4, y: 4 } });
  expect('a click beside the image closes the dialog', !(await isOpen()));
  await page.locator('.diagram-canvas').click({ position: { x: 40, y: 40 } });
  await page.locator('[data-lightbox-close]').click();
  expect('the close button closes the dialog', !(await isOpen()));

  // Theme: the enlarged diagram and screenshot follow the current theme.
  const fill = () => page.evaluate(() => {
    const rect = (root) => getComputedStyle(root.querySelector('svg rect')).fill;
    return { page: rect(document.querySelector('.diagram-canvas')), big: rect(document.querySelector('.lightbox-item')) };
  });
  await page.locator('.diagram-canvas').click({ position: { x: 40, y: 40 } });
  const light = await fill();
  await page.keyboard.press('Escape');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await page.locator('.diagram-canvas').click({ position: { x: 40, y: 40 } });
  const dark = await fill();
  await page.keyboard.press('Escape');
  expect('in light mode the enlarged diagram matches the page', light.big === light.page);
  expect('in dark mode the enlarged diagram matches the page', dark.big === dark.page && dark.big !== light.big);
  await page.locator('.shot:not(.clip) .shot-frame').click();
  expect('in dark mode the enlarged screenshot is the dark image', (await page.locator('.lightbox-item img:visible').getAttribute('src')).endsWith('fixture-dark.webp'));
  await page.keyboard.press('Escape');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // Markdown image: fitted, then Zoom shows its own pixels.
  await page.locator('.zoomable-image').click();
  expect('the Markdown image opens with its title as the caption', await isOpen() && await page.locator('#lightbox-caption').textContent() === 'A Markdown image');
  await page.locator('.lightbox-item').click();
  expect('a click on the image zooms to its own size', await page.locator('.lightbox-item').evaluate((i) => Math.round(i.getBoundingClientRect().width) === 2400));
  await page.keyboard.press('Escape');

  // A linked image still follows its link.
  await page.locator('a:has(img[alt="A linked fixture image."])').click();
  await page.waitForLoadState();
  expect('a click on a linked image follows the link', !(await isOpen()) && page.url() === `${base}/`);

  // Reduced motion: no open animation.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.diagram-canvas').click({ position: { x: 40, y: 40 } });
  expect('with reduced motion the dialog does not animate', await dialog.evaluate((d) => getComputedStyle(d).animationName === 'none'));
  await page.keyboard.press('Escape');

  // Videos move into the dialog and back. They keep playing from where they were, and are not reloaded.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(`${base}/start/`, { waitUntil: 'networkidle' });
  const video = page.locator('video[title="A Markdown video"]');
  await video.evaluate(async (v) => { v.muted = true; await v.play(); });
  await page.waitForTimeout(1200);
  const before = await video.evaluate((v) => { window.__video = v; return v.currentTime; });
  const videoBtn = page.locator('.zoomable-media .zoom-trigger');
  await videoBtn.click();
  const inside = await page.evaluate(() => {
    const v = window.__video;
    return { inDialog: Boolean(v.closest('#lightbox')), paused: v.paused, time: v.currentTime, label: document.querySelector('#lightbox').getAttribute('aria-label'), width: v.getBoundingClientRect().width };
  });
  expect('the video moves into the dialog, larger, named by its label', inside.inDialog && inside.label === 'Fixture video.' && inside.width > 900);
  expect('the video keeps playing from the same point', !inside.paused && inside.time >= before);
  expect('a video gets no Zoom button', await page.locator('[data-lightbox-zoom]').isHidden());
  await page.locator('#lightbox video').click({ position: { x: 200, y: 120 } });
  expect('a click on the video in the dialog does not close it', await isOpen());
  await page.evaluate(() => window.__video.play());
  // Native full screen from the dialog: Esc leaves full screen, and the dialog stays open.
  const fullscreen = await page.evaluate(() => window.__video.requestFullscreen().then(() => true, () => false));
  if (fullscreen) {
    // A real browser leaves full screen on Esc itself. Here the key reaches the page, which must not close the dialog.
    await page.keyboard.press('Escape');
    expect('Esc in full screen does not close the dialog', await isOpen());
    await page.evaluate(() => document.exitFullscreen());
    await page.waitForTimeout(100);
    await page.keyboard.press('Escape');
    expect('Esc just after leaving full screen does not close the dialog either', await isOpen());
  } else {
    console.log('skip full screen check: this browser refused full screen');
  }
  await page.waitForTimeout(600);
  const mid = await page.evaluate(() => window.__video.currentTime);
  await page.keyboard.press('Escape');
  // The dialog's close event, which puts the video back, comes a moment after the dialog closes.
  await page.waitForFunction(() => !window.__video.closest('#lightbox'));
  const after = await page.evaluate(() => {
    const v = window.__video;
    return { back: Boolean(v.closest('.zoomable-media')) && !v.closest('#lightbox'), paused: v.paused, time: v.currentTime, same: v === document.querySelector('video[title="A Markdown video"]') };
  });
  expect('Esc closes the dialog and the video goes back to its place, still playing', !(await isOpen()) && after.back && after.same && !after.paused && after.time >= mid);
  expect('focus returns to the video button', await videoBtn.evaluate((b) => b === document.activeElement));
  await page.evaluate(() => window.__video.pause());
  const paused = await page.evaluate(() => window.__video.currentTime);
  await videoBtn.click();
  expect('a paused video stays paused at the same point', await page.evaluate((t) => window.__video.paused && Math.abs(window.__video.currentTime - t) < 0.05, paused));
  await page.locator('[data-lightbox-stage]').click({ position: { x: 4, y: 4 } });
  expect('a click beside the video closes the dialog', !(await isOpen()));
  await page.locator('.clip .shot-frame').click();
  expect('a clip opens with both theme videos', await isOpen() && await page.locator('#lightbox video').count() === 2);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#lightbox video'));
  expect('the clip videos go back', await page.locator('.clip .shot-frame video').count() === 2);

  // Landing pages load it too.
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.locator('.diagram-canvas').click({ position: { x: 40, y: 40 } });
  expect('a diagram on the landing page opens', await isOpen());

  expect('no script errors', errors.length === 0);
  if (errors.length) console.error(errors.join('\n'));
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`\nLightbox: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('\nLightbox: all checks pass.');
