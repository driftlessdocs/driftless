// Checks the CI test site build in test/fixture/dist: the landing page, the docs page and the theme CSS.
// Run it after the build: npm run test:site
import { existsSync, readFileSync } from 'node:fs';

const dist = 'test/fixture/dist';
const problems = [];
const read = (f) => (existsSync(`${dist}/${f}`) ? readFileSync(`${dist}/${f}`, 'utf8') : (problems.push(`missing ${f}`), ''));

const landing = read('index.html');
if (landing && !landing.includes('data-fixture-landing')) problems.push('"/" is not the landing page');
if (landing && !landing.includes('href="/start/"')) problems.push('the landing page does not link to the first docs page');
if (landing && !landing.includes('html:root{') ) problems.push('the landing page has no theme CSS');
if (landing && !landing.includes('--bg:#f6f7ee')) problems.push('theme.background is not applied');
if (landing && !landing.includes("html[data-theme='dark']{--bg:#161e28")) problems.push('the dark theme values are missing');

const page = read('start/index.html');
if (page && !page.includes('--primary:#0f766e')) problems.push('theme.accent is not applied on docs pages');
if (page && !page.includes('--font-heading:Georgia, serif,var(--font);--heading-weight:500;--heading-tracking:-0.01em;')) problems.push('theme.fonts.heading is not applied on docs pages');
if (page && !page.includes('class="logo" href="/"')) problems.push('the logo does not link to the landing page');
if (page && !page.includes('data-driftless-theme-toggle')) problems.push('the docs header has no theme toggle');

if (existsSync(`${dist}/fonts`)) problems.push('fonts were copied, but theme.fonts is not "geist"');

// The landing page must not load the docs styles, so docs class names cannot clash with its own.
// Docs pages must still load them.
const css = (html) => [
  ...[...html.matchAll(/<link[^>]+href="(\/_astro\/[^"]+\.css)"/g)].map((m) => read(m[1].slice(1))),
  ...[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]),
].join('\n');
const docsOnly = ['.doc-col', '.card-group', '.tab-list'];
const landingCss = css(landing);
for (const sel of docsOnly) if (landingCss.includes(sel)) problems.push(`the landing page loads the docs style ${sel}`);
if (landing && !landingCss.includes('.skip-link')) problems.push('the landing page is missing the base styles');
if (landing && !landingCss.includes('.diagram-canvas')) problems.push('the landing page is missing the media styles');
if (page && !css(page).includes('.doc-col')) problems.push('docs pages no longer load the docs styles');

// Click to enlarge: both layouts carry the lightbox dialog and its button template. npm run test:lightbox tests the behaviour.
for (const [name, html] of [['landing page', landing], ['docs page', page]]) {
  if (html && !(html.includes('id="lightbox"') && html.includes('id="lightbox-trigger"'))) problems.push(`the ${name} has no lightbox`);
}
if (landing && !css(landing).includes('.lightbox')) problems.push('the landing page is missing the lightbox styles');

// The site's own public/robots.txt replaces the generated one. The sitemap is still generated, with full URLs.
// Compare without CR: a Windows checkout with core.autocrlf gives the fixture file CRLF line endings.
if (read('robots.txt').replace(/\r\n/g, '\n') !== 'User-agent: *\nDisallow: /\n') problems.push('the site\'s own robots.txt was not kept');
const sitemap = read('sitemap.xml');
if (sitemap && (!sitemap.includes('<loc>https://fixture.example/</loc>') || !sitemap.includes('<loc>https://fixture.example/start/</loc>'))) problems.push('the sitemap does not list the landing page and the docs page');

// Agents find the machine-readable copies from the page head, and the summary at the top of llms.txt.
if (landing && (!landing.includes('href="/llms.txt"') || !landing.includes('rel="sitemap"'))) problems.push('the landing page head does not link llms.txt and the sitemap');
if (page && !page.includes('<link rel="alternate" type="text/markdown" href="/start.md"')) problems.push('the docs page head does not link its Markdown copy');
if (!read('llms.txt').startsWith('# Fixture\n\n> A test site. Start at /start.md.\n')) problems.push('llms.txt does not start with the summary');

if (problems.length) {
  console.error(`Test site: ${problems.length} problem(s)\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('Test site: landing page, docs page, theme settings, style isolation, lightbox, robots.txt, the sitemap and the agent links are correct.');
