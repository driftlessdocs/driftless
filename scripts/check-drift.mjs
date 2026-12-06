// Finds docs pages that may be out of date because their product sources changed.
//
// Drift mode (default): lists written pages whose sources changed after the page was last checked.
// Impact mode (PRODUCT_BASE set): lists written pages whose sources a pull request changes,
// from the merge base of PRODUCT_BASE and PRODUCT_REF to PRODUCT_REF.
//
// It works with both layouts (see lib/site.mjs):
// - separate: a page was checked at the commit in its `verified` front matter. Impact mode lists
//   every page whose sources the change touches. The docs change is a separate pull request.
// - in-app: docs and code share one history, so a page was checked at the last commit that changed it
//   (or at its `verified` commit, if that is later). Impact mode lists only pages whose sources the
//   change touches while the page itself stays unchanged. Pages that the change updates are listed apart.
//
// Usage: npm run check:drift                       print the report
//        npm run check:drift -- --issue            also keep one "Docs drift" GitHub issue up to date
//        npm run check:drift -- --json             print the result as JSON
//        npm run check:drift -- --fail             exit with code 1 if a page needs review or has a <Confirm> marker
//                                                  (in-app impact mode: a source changed and its page did not)
//        PRODUCT_BASE=main PRODUCT_REF=HEAD npm run check:drift    impact of one change
//
// The product repo is set in driftless.config.ts (override with PRODUCT_REPO and PRODUCT_REF).
// It must be a git checkout. The script only fetches and reads. It never changes the working tree.
// In both modes it also lists pages that still have a <Confirm> marker: a statement that the agent
// could not tie to product code. --fail fails on these too, so that no marker is published.
//
// The result shows possible staleness. It does not prove that a page is wrong.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { at, config, layout, productRepo as repo, sitePrefix } from './lib/site.mjs';

const ref = process.env.PRODUCT_REF ?? config.product.ref;
const base = process.env.PRODUCT_BASE;
const args = new Set(process.argv.slice(2));
const ISSUE_TITLE = 'Docs drift';
const DOCS_REPO = process.env.DOCS_REPO ?? config.docsRepo;

const run = (cmd, a, opts = {}) => execFileSync(cmd, a, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...opts }).trim();
const git = (...a) => run('git', ['-C', repo, ...a]);
const lines = (out) => out.split('\n').filter(Boolean);

if (base && args.has('--issue')) {
  console.error('--issue works only in drift mode. Unset PRODUCT_BASE to use it.');
  process.exit(2);
}

if (!args.has('--no-fetch')) git('fetch', '--quiet', 'origin');
const head = git('rev-parse', '--short', ref);
const map = JSON.parse(readFileSync(at('docs/source-map.json'), 'utf8')).pages;

// Impact mode compares the change with its merge base, like a pull request diff.
const range = base ? git('merge-base', base, ref) : null;

const inApp = layout === 'in-app';
const pagePath = (slug) => `${sitePrefix}docs/pages/${slug}.mdx`;
const isAncestor = (a, b) => {
  try { git('merge-base', '--is-ancestor', a, b); return true; } catch { return false; }
};

const stale = [];
const updated = [];
const broken = [];
const unverified = [];
const confirm = [];
const covered = new Set();
let written = 0;

for (const [slug, entry] of Object.entries(map)) {
  const file = at('docs/pages', `${slug}.mdx`);
  if (!existsSync(file)) continue;
  written += 1;
  const text = readFileSync(file, 'utf8');
  const images = /<(Screenshot|Clip)\b/.test(text);
  // Count markers in the page text only: code blocks and inline code can show the marker as an example.
  const prose = text.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
  const markers = (prose.match(/<Confirm\b/g) ?? []).length;
  if (markers) confirm.push({ slug, markers });
  // Read `verified` from the front matter only, so examples in the page body do not count.
  const front = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const commit = front.match(/^verified:\s*\n\s+commit:\s*["']?([0-9a-f]{7,40})/m)?.[1];

  if (range) {
    if (!entry.sources.length) continue;
    const changed = lines(git('diff', '--name-only', range, ref, '--', ...entry.sources));
    changed.forEach((f) => covered.add(f));
    if (!changed.length) continue;
    // In-app, the same change can update the page. Then the page is not stale: it is part of the change.
    const pageChanged = inApp && lines(git('diff', '--name-only', range, ref, '--', pagePath(slug))).length > 0;
    (pageChanged ? updated : stale).push({ slug, commit: commit ?? null, changed, images });
    continue;
  }

  if (commit) {
    try {
      git('cat-file', '-e', `${commit}^{commit}`);
    } catch {
      broken.push(`${slug}: commit ${commit} is not in the product repo`);
      continue;
    }
  }
  // In-app, the last commit that changed the page counts as a check, unless `verified` is later.
  let since = commit;
  if (inApp) {
    const last = git('log', '-1', '--format=%h', ref, '--', pagePath(slug));
    if (last && (!commit || isAncestor(commit, last))) since = last;
  }
  if (!since) { unverified.push(slug); continue; }
  if (!entry.sources.length) continue;
  const changed = lines(git('diff', '--name-only', since, ref, '--', ...entry.sources));
  if (changed.length) stale.push({ slug, commit: since, changed, images });
}

// In impact mode, also count changed files that no page maps. They can need a new page.
// In-app, the site folder's own files are docs, not product files, so they never count.
const unmapped = range
  ? lines(git('diff', '--name-only', range, ref)).filter((f) => !covered.has(f) && !(inApp && f.startsWith(sitePrefix || 'docs/')))
  : [];

const result = {
  mode: range ? 'impact' : 'drift',
  layout,
  head,
  base: range ? git('rev-parse', '--short', range) : null,
  written,
  stale,
  updated,
  unverified,
  broken,
  unmapped,
  confirm,
};

const report = range ? impactReport(result) : driftReport(result);

if (args.has('--json')) console.log(JSON.stringify(result, null, 2));
else console.log(report);

if (args.has('--issue')) {
  const needsIssue = stale.length || unverified.length || broken.length || confirm.length;
  const open = JSON.parse(run('gh', ['issue', 'list', '-R', DOCS_REPO, '--state', 'open', '--search', `"${ISSUE_TITLE}" in:title`, '--json', 'number,title']))
    .find((i) => i.title === ISSUE_TITLE);
  if (needsIssue && open) run('gh', ['issue', 'edit', '-R', DOCS_REPO, String(open.number), '--body-file', '-'], { input: report });
  else if (needsIssue) run('gh', ['issue', 'create', '-R', DOCS_REPO, '--title', ISSUE_TITLE, '--body-file', '-'], { input: report });
  else if (open) run('gh', ['issue', 'close', '-R', DOCS_REPO, String(open.number), '--comment', `All written pages match \`${head}\`.`]);
}

if (args.has('--fail') && (stale.length || broken.length || confirm.length)) process.exit(1);

function pageLines(pages, label) {
  return pages.flatMap((p) => [
    `- [ ] \`${p.slug}\` (${label(p)}${p.images ? ', has product images' : ''})`,
    ...p.changed.map((f) => `  - \`${f}\``),
  ]);
}

function driftReport(r) {
  const out = [
    `Product commit: \`${r.head}\`. Written pages: ${r.written}. Pages to review: ${r.stale.length}.`,
    '',
    ...pageLines(r.stale, (p) => `checked at \`${p.commit}\``),
  ];
  if (r.stale.some((p) => p.images)) out.push('', 'Recapture product images with `npm run screenshots` and `npm run clips` before you close this review.');
  if (r.unverified.length) out.push('', `No \`verified\` commit: ${r.unverified.map((s) => `\`${s}\``).join(', ')}.`);
  if (r.broken.length) out.push('', 'Problems:', ...r.broken.map((b) => `- ${b}`));
  out.push(...confirmLines(r));
  out.push('', 'To fix these, run `/docs-update sweep`.');
  return out.join('\n');
}

function confirmLines(r) {
  if (!r.confirm.length) return [];
  const n = r.confirm.reduce((a, p) => a + p.markers, 0);
  return ['', `${n} ${n === 1 ? 'statement needs' : 'statements need'} confirmation. Check each one against the product, then remove its \`<Confirm>\` marker:`,
    ...r.confirm.map((p) => `- \`${p.slug}\` (${p.markers})`)];
}

function files(n, other = '') {
  return n === 1 ? `1 ${other}changed file is` : `${n} ${other}changed files are`;
}

function impactReport(r) {
  const span = `(\`${r.base}\`..\`${r.head}\`)`;
  const out = [];
  if (r.stale.length) {
    const what = r.layout === 'in-app'
      ? `This change touches product files that ${r.stale.length} docs ${r.stale.length === 1 ? 'page describes' : 'pages describe'}, but does not update ${r.stale.length === 1 ? 'that page' : 'those pages'} ${span}.`
      : `This change touches product files that ${r.stale.length} docs ${r.stale.length === 1 ? 'page describes' : 'pages describe'} ${span}.`;
    out.push(what, '', ...pageLines(r.stale, (p) => (p.commit ? `verified at \`${p.commit}\`` : 'not verified')));
    if (r.stale.some((p) => p.images)) out.push('', 'Some of these pages have product images. They can need a recapture.');
  } else if (!r.updated.length) {
    out.push(`No docs pages describe the files that this change touches ${span}.`);
  }
  if (r.updated.length) {
    if (out.length) out.push('');
    out.push(`This change updates ${r.updated.length === 1 ? 'the docs page' : `${r.updated.length} docs pages`} for the product files it touches:`, ...r.updated.map((p) => `- \`${p.slug}\``));
  }
  out.push(...confirmLines(r));
  if (r.unmapped.length) out.push('', `${files(r.unmapped.length, r.stale.length || r.updated.length ? 'other ' : '')} not in the source map.`);
  if (r.stale.length) {
    out.push('', r.layout === 'in-app'
      ? 'To update the docs in this pull request, run `/docs-update`. If no docs change is needed, add `Docs: not needed (<reason>)` to the pull request body.'
      : 'To draft the docs change, run `/docs-update <pr-number>`.');
  }
  return out.join('\n');
}
