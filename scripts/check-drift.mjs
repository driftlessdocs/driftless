// Lists written pages whose product sources changed after the commit in their `verified` front matter.
// Usage: npm run check:drift            print the report
//        npm run check:drift -- --issue  also keep one "Docs drift" GitHub issue up to date
// The product repo is set in driftless.config.ts (override with PRODUCT_REPO and PRODUCT_REF).
// It must be a git checkout. The script only fetches and reads. It never changes the working tree.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, config } from './lib/site.mjs';

const repo = resolve(process.env.PRODUCT_REPO ?? config.product.path);
const ref = process.env.PRODUCT_REF ?? config.product.ref;
const args = new Set(process.argv.slice(2));
const ISSUE_TITLE = 'Docs drift';
const DOCS_REPO = process.env.DOCS_REPO ?? config.docsRepo;

const run = (cmd, a, opts = {}) => execFileSync(cmd, a, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...opts }).trim();
const git = (...a) => run('git', ['-C', repo, ...a]);

if (!args.has('--no-fetch')) git('fetch', '--quiet', 'origin');
const head = git('rev-parse', '--short', ref);
const map = JSON.parse(readFileSync(at('docs/source-map.json'), 'utf8')).pages;

const stale = [];
const broken = [];
let written = 0;
let unverified = [];

for (const [slug, entry] of Object.entries(map)) {
  const file = at('docs/pages', `${slug}.mdx`);
  if (!existsSync(file)) continue;
  written += 1;
  const text = readFileSync(file, 'utf8');
  // Read `verified` from the front matter only, so examples in the page body do not count.
  const front = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const commit = front.match(/^verified:\s*\n\s+commit:\s*["']?([0-9a-f]{7,40})/m)?.[1];
  if (!commit) { unverified.push(slug); continue; }
  try {
    git('cat-file', '-e', `${commit}^{commit}`);
  } catch {
    broken.push(`${slug}: commit ${commit} is not in the product repo`);
    continue;
  }
  if (!entry.sources.length) continue;
  const changed = git('diff', '--name-only', commit, ref, '--', ...entry.sources).split('\n').filter(Boolean);
  if (changed.length) stale.push({ slug, commit, changed, images: /<(Screenshot|Clip)\b/.test(text) });
}

const lines = [
  `Product commit: \`${head}\`. Written pages: ${written}. Pages to review: ${stale.length}.`,
  '',
  ...stale.flatMap((p) => [`- [ ] \`${p.slug}\` (checked at \`${p.commit}\`${p.images ? ', has product images' : ''})`, ...p.changed.map((f) => `  - \`${f}\``)]),
];
if (stale.some((p) => p.images)) lines.push('', 'Recapture product images with `npm run screenshots` and `npm run clips` before you close this review.');
if (unverified.length) lines.push('', `No \`verified\` commit: ${unverified.map((s) => `\`${s}\``).join(', ')}.`);
if (broken.length) lines.push('', 'Problems:', ...broken.map((b) => `- ${b}`));
lines.push('', 'To fix these, run `/docs-update sweep`.');
const report = lines.join('\n');
console.log(report);

if (args.has('--issue')) {
  const needsIssue = stale.length || unverified.length || broken.length;
  const open = JSON.parse(run('gh', ['issue', 'list', '-R', DOCS_REPO, '--state', 'open', '--search', `"${ISSUE_TITLE}" in:title`, '--json', 'number,title']))
    .find((i) => i.title === ISSUE_TITLE);
  if (needsIssue && open) run('gh', ['issue', 'edit', '-R', DOCS_REPO, String(open.number), '--body-file', '-'], { input: report });
  else if (needsIssue) run('gh', ['issue', 'create', '-R', DOCS_REPO, '--title', ISSUE_TITLE, '--body-file', '-'], { input: report });
  else if (open) run('gh', ['issue', 'close', '-R', DOCS_REPO, String(open.number), '--comment', `All written pages match \`${head}\`.`]);
}
