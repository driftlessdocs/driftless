import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Adds the trailing "/" to a link between pages that an author wrote as /drift or /guides/setup#step-2.
// Pages build to <slug>/index.html, and some hosts redirect /drift to /drift/. With the "/",
// a click goes straight to the page, and every link matches the URL in the sitemap.
// It leaves alone links to files (a "." in the last segment, such as /llms.txt or /drift.md),
// links that already end in "/", and links to other sites.
/** @param {string} url */
export function pageLink(url) {
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  const [, path = '', rest = ''] = url.match(/^([^?#]*)(.*)$/) ?? [];
  if (!path || path.endsWith('/') || path.split('/').pop().includes('.')) return url;
  return `${path}/${rest}`;
}

/** Rewrites href="/..." in every HTML file under dir with pageLink. */
export function pageLinks(dir) {
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
    const file = join(entry.parentPath, entry.name);
    const html = readFileSync(file, 'utf8');
    const next = html.replace(/\bhref="(\/[^"]*)"/g, (m, url) => `href="${pageLink(url)}"`);
    if (next !== html) writeFileSync(file, next);
  }
}
