#!/usr/bin/env node
// The driftless-docs command. Run it in a site folder: the folder with driftless.config.ts.
// It builds that folder with the framework in this package, so the site folder holds only content.
//
//   driftless-docs init [folder]   create a site folder (in-app or a separate repo, detected from git)
//                                  Without an install: npx github:driftlessdocs/driftless init docs-site
//   The package installs from GitHub release tags (github:driftlessdocs/driftless#semver:^0.2.0).
//   driftless-docs dev | build | preview | check
//   driftless-docs check:sources | check:drift [flags] | check:diagrams --base <ref> | diagrams | screenshots | clips | prose <files>
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageDir } from '../scripts/lib/package-dir.mjs';

const pkg = fileURLToPath(new URL('..', import.meta.url));
const { version } = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
const [cmd, ...args] = process.argv.slice(2);

const run = (file, a = [], cwd = process.cwd()) => spawnSync(process.execPath, [file, ...a], { stdio: 'inherit', cwd }).status ?? 1;
const script = (name, a = []) => run(join(pkg, 'scripts', name), a);
const astro = (a) => run(join(packageDir('astro'), 'bin/astro.mjs'), a, pkg);

const commands = {
  init: () => init(args[0] ?? '.'),
  dev: () => script('copy-fonts.mjs') || astro(['dev', ...args]),
  build: () => script('copy-fonts.mjs') || astro(['build', ...args]),
  preview: () => astro(['preview', ...args]),
  check: () => astro(['check', ...args]),
  fonts: () => script('copy-fonts.mjs'),
  diagrams: () => script('build-diagrams.mjs', args),
  screenshots: () => script('capture.mjs', args),
  clips: () => script('capture.mjs', ['--clips', ...args]),
  'check:sources': () => script('check-source-map.mjs', args),
  'check:drift': () => script('check-drift.mjs', args),
  'check:diagrams': () => script('check-diagrams.mjs', args),
  prose: () => prose(),
};

if (!commands[cmd]) {
  console.log(`driftless-docs ${version}\n\nCommands: ${Object.keys(commands).join(', ')}\nRefer to https://driftlessdocs.com/setup`);
  process.exit(cmd && cmd !== 'help' && cmd !== '--help' ? 1 : 0);
}
// Every command except init works on a site folder. Scripts find it through DRIFTLESS_ROOT.
if (cmd !== 'init') {
  process.env.DRIFTLESS_ROOT = resolve(process.env.DRIFTLESS_ROOT ?? '.');
  if (!existsSync(join(process.env.DRIFTLESS_ROOT, 'driftless.config.ts'))) {
    console.error(`No driftless.config.ts in ${process.env.DRIFTLESS_ROOT}. Run this in a site folder, or create one with: npx github:driftlessdocs/driftless init docs-site`);
    process.exit(1);
  }
}
process.exit(commands[cmd]());

// Runs the prose checker with the first Python 3 that works. On Windows, "python3" is often the Microsoft Store
// stub, which exits with an error, so the command tries "python" and the "py -3" launcher too.
function prose() {
  const candidates = [['python3'], ['python'], ['py', '-3']];
  const python = candidates.find(([cmd, ...a]) => spawnSync(cmd, [...a, '-c', 'import sys; sys.exit(sys.version_info[0] != 3)'], { stdio: 'ignore' }).status === 0);
  if (!python) {
    console.error('The prose check needs Python 3. Install it, then make sure python3, python or py -3 runs it.');
    return 1;
  }
  const [cmd, ...a] = python;
  return spawnSync(cmd, [...a, '-I', join(pkg, 'vendor/ste80-humanizer/ste_check.py'), ...args], { stdio: 'inherit' }).status ?? 1;
}

// Creates a site folder from the starter pages in this package.
// In a git repo that is not the new folder itself, the site is in-app: product.path points at the repo root,
// and .driftless.json at the repo root points back at the site folder. Otherwise it is a separate docs repo.
function init(target) {
  let dir = resolve(target);
  if (existsSync(join(dir, 'driftless.config.ts'))) {
    console.error(`${dir} already has a Driftless site.`);
    return 1;
  }
  if (existsSync(dir) && readdirSync(dir).some((f) => !f.startsWith('.'))) {
    console.error(`${dir} is not empty. Choose a new folder, such as docs-site.`);
    return 1;
  }
  mkdirSync(dir, { recursive: true });
  // The real path, so it compares with git's: on Windows a path can hold short 8.3 names (C:\Users\ABCDEF~1).
  dir = realpathSync.native(dir);
  let top = null;
  try {
    top = realpathSync.native(execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  } catch { /* not in a git repo */ }
  const inApp = Boolean(top) && top !== dir;
  // Paths written into the config and .driftless.json use "/", so they read the same on every platform.
  // A "\\" in the config's string literal would also be an escape character.
  const posix = (p) => p.split(sep).join('/');

  cpSync(join(pkg, 'templates/site/AGENTS.md'), join(dir, 'AGENTS.md'));
  for (const item of ['docs', 'public', 'STYLE-GUIDE.md']) {
    cpSync(join(pkg, item), join(dir, item), { recursive: true, filter: (src) => !src.includes(`${join(pkg, 'public', 'fonts')}`) });
  }
  let conf = readFileSync(join(pkg, 'driftless.config.ts'), 'utf8').replace("from './src/lib/types'", "from 'driftless-docs/types'");
  if (inApp) {
    conf = conf.replace(/(product:\s*\{[\s\S]*?path:\s*)'[^']*'/, `$1'${posix(relative(dir, top)) || '.'}'`);
    writeFileSync(join(top, '.driftless.json'), `${JSON.stringify({ docsPath: posix(relative(top, dir)) }, null, 2)}\n`);
  }
  writeFileSync(join(dir, 'driftless.config.ts'), conf);
  const name = basename(dir).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const scripts = Object.fromEntries(['dev', 'build', 'preview', 'diagrams', 'screenshots', 'clips', 'prose', 'check:sources', 'check:drift', 'check:diagrams'].map((c) => [c, `driftless-docs ${c}`]));
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify({ name, private: true, type: 'module', scripts, dependencies: { 'driftless-docs': `github:driftlessdocs/driftless#semver:^${version}` } }, null, 2)}\n`);
  writeFileSync(join(dir, 'tsconfig.json'), `${JSON.stringify({
    extends: 'astro/tsconfigs/strict',
    include: ['**/*'],
    exclude: ['dist'],
    compilerOptions: { paths: { '@site/*': ['./*'], '@driftless/*': ['./node_modules/driftless-docs/src/*'] } },
  }, null, 2)}\n`);
  // Ignore only the Geist copies that the build makes. Font files that a site adds to public/fonts must be committed.
  writeFileSync(join(dir, '.gitignore'), ['node_modules', 'dist', '.astro', 'public/fonts/Geist-Variable.woff2', 'public/fonts/GeistMono-Variable.woff2', 'public/fonts/OFL.txt', ''].join('\n'));

  console.log(`Created a Driftless site in ${relative(process.cwd(), dir) || '.'} (${inApp ? `in-app, inside ${top}` : 'separate docs repo'}).`);
  console.log(`Next: cd ${relative(process.cwd(), dir) || '.'} && npm install && npm run dev`);
  if (!inApp) console.log('Then set product.repo, product.path and product.ref in driftless.config.ts.');
  return 0;
}
