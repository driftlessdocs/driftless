// Finds the site that a script works on. A site is a folder with driftless.config.ts, docs/ and public/.
// The driftless-docs command sets DRIFTLESS_ROOT to the site folder. Without it, the site is the current folder.
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

// The real path, so it compares with git's: on Windows a path can hold short 8.3 names (C:\Users\ABCDEF~1).
export const root = realpathSync.native(resolve(process.env.DRIFTLESS_ROOT ?? '.'));
export const at = (...parts) => join(root, ...parts);
export const config = (await import(pathToFileURL(at('driftless.config.ts')).href)).default;
export const loadTabs = async () => (await import(pathToFileURL(at('docs/nav.ts')).href)).tabs;

// The product checkout: PRODUCT_REPO, or product.path from the config, relative to the site folder.
export const productRepo = resolve(root, process.env.PRODUCT_REPO ?? config.product.path);

const toplevel = (dir) => {
  try {
    return realpathSync.native(execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  } catch {
    return null;
  }
};

// The layout. "in-app": the site folder is inside the product repo, so docs and code share one history.
// "separate": the docs have their own repo. The tools detect it, so there is nothing to configure.
const siteTop = toplevel(root);
const productTop = toplevel(productRepo);
export const layout = siteTop && productTop && siteTop === productTop ? 'in-app' : 'separate';

// In-app only: the site folder's path inside the repo, such as "docs-site/". Empty at the repo root.
// It uses "/", as git paths do, on every platform.
const siteDir = layout === 'in-app' ? relative(productTop, root).split(sep).join('/') : '';
export const sitePrefix = siteDir ? `${siteDir}/` : '';
