// Tests both layouts end to end, in temporary git repos:
// - in-app: `driftless-docs init` inside an app repo, the drift rules on squash and rebase merges,
//   and the impact check that fails when a source changes without its page.
// - separate: `driftless-docs init` in its own repo, with `verified` commits.
// With --pack it also installs the packed package into the in-app site and builds it from there.
// Usage: npm run test:layouts [-- --pack]
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = fileURLToPath(new URL('..', import.meta.url));
const bin = join(pkg, 'bin/driftless-docs.mjs');
const tmp = mkdtempSync(join(tmpdir(), 'driftless-layouts-'));
const env = { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com', DRIFTLESS_ROOT: '' };
delete env.DRIFTLESS_ROOT;
const failures = [];

const sh = (cmd, a, cwd) => execFileSync(cmd, a, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const git = (cwd, ...a) => sh('git', a, cwd);
const write = (file, text) => writeFileSync(file, text);
const cli = (cwd, ...a) => spawnSync(process.execPath, [bin, ...a], { cwd, env, encoding: 'utf8' });
const drift = (cwd, extra = {}, ...flags) => {
  const r = spawnSync(process.execPath, [bin, 'check:drift', '--no-fetch', '--json', ...flags], { cwd, env: { ...env, ...extra }, encoding: 'utf8' });
  if (!r.stdout.trim().startsWith('{')) throw new Error(`check:drift failed in ${cwd}:\n${r.stderr}`);
  return { ...JSON.parse(r.stdout), status: r.status };
};
const expect = (name, ok) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failures.push(name); };
const slugs = (pages) => pages.map((p) => p.slug).join(',');
const PAGE = 'get-started/quickstart';
const mapSource = (site, source) => {
  const file = join(site, 'docs/source-map.json');
  const map = JSON.parse(readFileSync(file, 'utf8'));
  map.pages[PAGE].sources = [source];
  write(file, `${JSON.stringify(map, null, 2)}\n`);
};

try {
  // In-app: an app repo with the site in docs-site/.
  const app = join(tmp, 'app');
  sh('mkdir', ['-p', join(app, 'src')]);
  git(app, 'init', '-q', '-b', 'main');
  write(join(app, 'src/auth.ts'), 'export const provider = "password";\n');
  git(app, 'add', '.');
  git(app, 'commit', '-qm', 'App');
  const init = cli(app, 'init', 'docs-site');
  expect('in-app: init succeeds', init.status === 0 && /in-app/.test(init.stdout));
  const site = join(app, 'docs-site');
  expect('in-app: product.path points at the repo root', /path: '\.\.'/.test(readFileSync(join(site, 'driftless.config.ts'), 'utf8')));
  expect('in-app: .driftless.json points at the site', JSON.parse(readFileSync(join(app, '.driftless.json'), 'utf8')).docsPath === 'docs-site');
  writeFileSync(join(site, 'driftless.config.ts'), readFileSync(join(site, 'driftless.config.ts'), 'utf8').replace("ref: 'origin/main'", "ref: 'HEAD'"));
  mapSource(site, 'src/auth.ts');
  git(app, 'add', '.');
  git(app, 'commit', '-qm', 'Docs');

  let r = drift(site);
  expect('in-app: layout detected', r.layout === 'in-app');
  expect('in-app: a page committed after its sources is current', !slugs(r.stale).includes(PAGE));

  // A feature branch that changes the source but not the page.
  git(app, 'checkout', '-qb', 'feature');
  write(join(app, 'src/auth.ts'), 'export const provider = "google";\n');
  git(app, 'commit', '-qam', 'Google sign-in');
  r = drift(site, { PRODUCT_BASE: 'main' }, '--fail');
  expect('in-app impact: source changed, page not: listed and fails', slugs(r.stale) === PAGE && r.status === 1);

  // The same branch, now with the page updated too.
  const page = join(site, `docs/pages/${PAGE}.mdx`);
  write(page, `${readFileSync(page, 'utf8')}\nSign in with Google.\n`);
  git(app, 'commit', '-qam', 'Docs for Google sign-in');
  r = drift(site, { PRODUCT_BASE: 'main' }, '--fail');
  expect('in-app impact: page updated in the same change: passes', !r.stale.length && slugs(r.updated) === PAGE && r.status === 0);

  // Squash merge: code and docs in one commit on main.
  git(app, 'checkout', '-q', 'main');
  git(app, 'merge', '-q', '--squash', 'feature');
  git(app, 'commit', '-qm', 'Google sign-in (squash)');
  r = drift(site);
  expect('in-app: squash merge leaves the page current', !slugs(r.stale).includes(PAGE));

  // A later code-only commit on main makes the page stale.
  write(join(app, 'src/auth.ts'), 'export const provider = "github";\n');
  git(app, 'commit', '-qam', 'GitHub sign-in');
  r = drift(site);
  expect('in-app: a later source change makes the page stale', slugs(r.stale) === PAGE);

  // Rebase merge with the docs commit last: current. With the docs commit first: stale.
  git(app, 'checkout', '-qb', 'rebase-good');
  write(page, `${readFileSync(page, 'utf8')}\nSign in with GitHub.\n`);
  git(app, 'commit', '-qam', 'Docs for GitHub sign-in');
  r = drift(site);
  expect('in-app: rebase with the docs commit last is current', !slugs(r.stale).includes(PAGE));
  write(page, `${readFileSync(page, 'utf8')}\nAlso GitLab.\n`);
  git(app, 'commit', '-qam', 'Docs first');
  write(join(app, 'src/auth.ts'), 'export const provider = "gitlab";\n');
  git(app, 'commit', '-qam', 'Code after docs');
  r = drift(site);
  expect('in-app: rebase with the docs commit first is stale', slugs(r.stale) === PAGE);

  // Separate: a docs repo of its own, with verified commits.
  const product = join(tmp, 'product');
  sh('mkdir', ['-p', join(product, 'src')]);
  git(product, 'init', '-q', '-b', 'main');
  write(join(product, 'src/auth.ts'), 'export const provider = "password";\n');
  git(product, 'add', '.');
  git(product, 'commit', '-qm', 'Product');
  const docs = join(tmp, 'docs');
  const init2 = cli(tmp, 'init', 'docs');
  expect('separate: init succeeds', init2.status === 0 && /separate/.test(init2.stdout));
  git(docs, 'init', '-q', '-b', 'main');
  writeFileSync(join(docs, 'driftless.config.ts'), readFileSync(join(docs, 'driftless.config.ts'), 'utf8').replace("path: '../your-app'", "path: '../product'").replace("ref: 'origin/main'", "ref: 'HEAD'"));
  mapSource(docs, 'src/auth.ts');
  r = drift(docs);
  expect('separate: layout detected', r.layout === 'separate');
  expect('separate: a page with no verified commit is unverified', r.unverified.includes(PAGE));
  const sha = git(product, 'rev-parse', '--short', 'HEAD');
  write(page.replace(site, docs), readFileSync(page.replace(site, docs), 'utf8').replace(/^---\r?\n/, `---\nverified:\n  commit: ${sha}\n  method: test\n`));
  r = drift(docs);
  expect('separate: verified at the current commit is current', !slugs(r.stale).includes(PAGE) && !r.unverified.includes(PAGE));
  write(join(product, 'src/auth.ts'), 'export const provider = "google";\n');
  git(product, 'commit', '-qam', 'Google sign-in');
  r = drift(docs, { PRODUCT_BASE: 'HEAD~1' }, '--fail');
  expect('separate impact: lists the page and does not count it as updated', slugs(r.stale) === PAGE && !r.updated.length);

  // A <Confirm> marker: listed in both modes, and --fail fails on it.
  const docsPage = page.replace(site, docs);
  const before = readFileSync(docsPage, 'utf8');
  write(docsPage, `${before}\nExports finish in <Confirm reason="No limit in the code">about one minute</Confirm>.\n`);
  r = drift(docs, {}, '--fail');
  expect('confirm: drift mode lists the marker and fails', r.confirm.some((p) => p.slug === PAGE && p.markers === 1) && r.status === 1);
  r = drift(docs, { PRODUCT_BASE: 'HEAD' });
  expect('confirm: impact mode lists the marker', r.confirm.some((p) => p.slug === PAGE));
  write(docsPage, before);
  r = drift(docs);
  expect('confirm: no marker, no entry', !r.confirm.length);
  write(docsPage, `${before}\nAn example: \`<Confirm reason="x">a</Confirm>\`.\n\n\`\`\`mdx\n<Confirm reason="x">b</Confirm>\n\`\`\`\n`);
  r = drift(docs);
  expect('confirm: markers in code are examples and do not count', !r.confirm.length);
  write(docsPage, before);

  // Diagrams: regenerated files and stale exports fail.
  const ddir = join(docs, 'docs/diagrams');
  const cellXml = (cells) => `<mxfile><diagram id="p" name="Page-1"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.map(([id, label]) => `<mxCell id="${id}" value="${label}" vertex="1" parent="1"><mxGeometry width="80" height="40" as="geometry"/></mxCell>`).join('')}</root></mxGraphModel></diagram></mxfile>`;
  const base5 = [['a', 'App'], ['b', 'API'], ['c', 'DB'], ['d', 'Queue'], ['f', 'Worker']];
  write(join(ddir, 'flow.drawio'), cellXml(base5));
  write(join(ddir, 'flow.svg'), '<svg>v1</svg>\n');
  git(docs, 'add', '.');
  git(docs, 'commit', '-qm', 'Docs site with a diagram');
  const tryChange = (branch, cells, svg) => {
    git(docs, 'checkout', '-q', '-B', branch, 'main');
    write(join(ddir, 'flow.drawio'), cellXml(cells));
    if (svg) write(join(ddir, 'flow.svg'), svg);
    git(docs, 'commit', '-qam', 'Diagram change');
    return spawnSync(process.execPath, [bin, 'check:diagrams', '--base', 'main'], { cwd: docs, env, encoding: 'utf8' });
  };
  const relabel = base5.map((c) => (c[0] === 'b' ? ['b', 'API v2'] : c));
  let d = tryChange('d-ok', relabel, '<svg>v2</svg>\n');
  expect('diagrams: an in-place edit with a new export passes', d.status === 0);
  d = tryChange('d-stale', relabel, null);
  expect('diagrams: a .drawio change without a new export fails', d.status === 1 && d.stdout.includes('did not'));
  d = tryChange('d-regen', base5.map(([id, l]) => [`n-${id}`, l]), '<svg>v2</svg>\n');
  expect('diagrams: a regenerated file fails', d.status === 1 && d.stdout.includes('regenerated'));
  d = tryChange('d-remote', relabel, '<svg><style>@import url(https://fonts.example.com/x.css);</style></svg>\n');
  expect('diagrams: an export that loads from another host fails', d.status === 1 && d.stdout.includes('another host'));
  git(docs, 'checkout', '-q', 'main');

  // Optional: the packed package, installed and built in the in-app site.
  if (process.argv.includes('--pack')) {
    const tgz = sh('npm', ['pack', '--silent', '--pack-destination', tmp], pkg).split('\n').pop();
    const pkgJson = JSON.parse(readFileSync(join(site, 'package.json'), 'utf8'));
    pkgJson.dependencies['driftless-docs'] = `file:${join(tmp, tgz)}`;
    write(join(site, 'package.json'), `${JSON.stringify(pkgJson, null, 2)}\n`);
    sh('npm', ['install', '--silent', '--no-audit', '--no-fund'], site);
    write(page, `${readFileSync(page, 'utf8')}\nA <Confirm reason="test">marked statement</Confirm>.\n`);
    const build = spawnSync('npm', ['run', 'build'], { cwd: site, env, encoding: 'utf8' });
    expect('package: the in-app site builds from the packed package', build.status === 0 && /Complete!/.test(build.stdout));
    const html = build.status === 0 ? readFileSync(join(site, 'dist', PAGE, 'index.html'), 'utf8') : '';
    expect('package: a <Confirm> marker renders highlighted', /<mark class="confirm"[^>]*title="Needs confirmation: test"/.test(html));
    expect('package: "Edit this page" links to the page inside the site folder', html.includes(`/edit/main/${relative(app, site)}/docs/pages/${PAGE}.mdx"`));
    if (build.status !== 0) console.error(build.stdout.slice(-2000), build.stderr.slice(-2000));
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log(failures.length ? `\n${failures.length} layout test(s) failed.` : '\nAll layout tests passed.');
process.exit(failures.length ? 1 : 0);
