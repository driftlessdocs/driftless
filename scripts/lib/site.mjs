// Finds the site that a script works on. A site is a folder with driftless.config.ts, docs/ and public/.
// The default is the repo root. Set DRIFTLESS_ROOT to work on another site, such as a second site folder.
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const root = resolve(process.env.DRIFTLESS_ROOT ?? '.');
export const at = (...parts) => join(root, ...parts);
export const config = (await import(pathToFileURL(at('driftless.config.ts')).href)).default;
export const loadTabs = async () => (await import(pathToFileURL(at('docs/nav.ts')).href)).tabs;
