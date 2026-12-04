// Checks that every page has a source-map entry and that every source exists in the product repo.
// It reads product.ref from driftless.config.ts through git, so local changes in the checkout have no effect.
// Usage: npm run check:sources   (PRODUCT_REPO and PRODUCT_REF override the config)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { at, config, loadTabs } from './lib/site.mjs';

const tabs = await loadTabs();

const repo = resolve(process.env.PRODUCT_REPO ?? config.product.path);
const ref = process.env.PRODUCT_REF ?? config.product.ref;
const files = new Set(execFileSync('git', ['-C', repo, 'ls-tree', '-r', '--name-only', ref], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\n'));
const exists = (f) => files.has(f) || [...files].some((x) => x.startsWith(`${f.replace(/\/$/, '')}/`));
const map = JSON.parse(readFileSync(at('docs/source-map.json'), 'utf8')).pages;
const slugs = new Set(tabs.flatMap((t) => t.groups.flatMap((g) => g.items.flatMap((i) => ('items' in i ? i.items : [i]).map((p) => p.slug)))));
const problems = [
  ...[...slugs].filter((s) => !map[s]).map((s) => `No source-map entry: ${s}`),
  ...Object.keys(map).filter((s) => !slugs.has(s)).map((s) => `Not in the navigation: ${s}`),
  ...Object.entries(map).flatMap(([s, e]) => e.sources.filter((f) => !exists(f)).map((f) => `${s}: missing ${f}`)),
];
problems.forEach((p) => console.error(p));
console.log(`${slugs.size} pages, ${problems.length} problems (checked against ${ref})`);
process.exit(problems.length ? 1 : 0);
