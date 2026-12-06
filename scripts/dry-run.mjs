// Replays the impact check over the last merges of the product, to tune the source map before
// you turn on REQUIRE_DOCS. For each commit on the first-parent history of product.ref, it runs
// check:drift in impact mode on that one commit, and reports what the pull request check would say.
//
// Usage: npm run dry-run [-- <count>] [-- --json]     (default: the last 20 commits)
//
// It only reads git history. It never changes the product checkout or the docs.
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { config, layout, productRepo as repo } from './lib/site.mjs';

const args = process.argv.slice(2);
const count = Number(args.find((a) => /^\d+$/.test(a)) ?? 20);
const json = args.includes('--json');
const ref = process.env.PRODUCT_REF ?? config.product.ref;
const drift = fileURLToPath(new URL('./check-drift.mjs', import.meta.url));
const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8' }).trim();

if (!args.includes('--no-fetch')) git('fetch', '--quiet', 'origin');
// Each commit on the first-parent history is one merged change. Skip the root commit: it has no parent.
const list = git('log', '--first-parent', '--format=%h%x09%s', `-${count}`, ref).split('\n').filter(Boolean)
  .map((l) => { const [sha, ...s] = l.split('\t'); return { sha, subject: s.join('\t') }; })
  .filter((c) => { try { git('rev-parse', '--verify', '--quiet', `${c.sha}^`); return true; } catch { return false; } });

const rows = list.map((c) => {
  const r = spawnSync(process.execPath, [drift, '--no-fetch', '--json'], {
    env: { ...process.env, PRODUCT_BASE: `${c.sha}^`, PRODUCT_REF: c.sha },
    encoding: 'utf8',
  });
  if (r.status !== 0 && !r.stdout.trim().startsWith('{')) throw new Error(`check:drift failed on ${c.sha}:\n${r.stderr}`);
  const res = JSON.parse(r.stdout);
  return { ...c, stale: res.stale.map((p) => p.slug), updated: res.updated.map((p) => p.slug), unmapped: res.unmapped.length };
});

const flagged = rows.filter((r) => r.stale.length);
const counts = {};
for (const r of flagged) for (const s of r.stale) counts[s] = (counts[s] ?? 0) + 1;
const summary = {
  layout,
  ref,
  commits: rows.length,
  flagged: flagged.length,
  updated: rows.filter((r) => r.updated.length).length,
  unmappedOnly: rows.filter((r) => !r.stale.length && !r.updated.length && r.unmapped).length,
  pages: Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([slug, n]) => ({ slug, n })),
  rows,
};

if (json) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  const cut = (s) => (s.length > 60 ? `${s.slice(0, 57)}...` : s);
  console.log(`Dry run over the last ${rows.length} commits of ${ref} (${layout}).\n`);
  console.log('| Commit | Change | Pages to review | Pages updated | Unmapped files |');
  console.log('|---|---|---|---|---|');
  for (const r of rows) {
    console.log(`| \`${r.sha}\` | ${cut(r.subject).replace(/\|/g, '\\|')} | ${r.stale.join(', ') || '-'} | ${r.updated.join(', ') || '-'} | ${r.unmapped || '-'} |`);
  }
  console.log(`\nThe pull request check would flag ${summary.flagged} of ${rows.length} changes.`);
  if (layout === 'in-app') console.log(`${summary.updated} changes updated docs pages in the same commit.`);
  if (summary.pages.length) console.log(`Pages flagged most often: ${summary.pages.slice(0, 5).map((p) => `\`${p.slug}\` (${p.n})`).join(', ')}.`);
  if (summary.unmappedOnly) console.log(`${summary.unmappedOnly} changes touched only files that no page maps. Check if some of them need a page.`);
  console.log('\nRead the flagged changes. If a page is flagged for changes that never affect it, narrow its sources in docs/source-map.json.');
  console.log('If a change that users can see is not flagged, add its files to the right page. Then turn on REQUIRE_DOCS.');
}
