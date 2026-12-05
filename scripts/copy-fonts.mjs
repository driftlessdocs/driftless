// Copies the self-hosted Geist variable fonts (SIL OFL 1.1) from the `geist` package into public/fonts,
// but only when driftless.config.ts sets theme.fonts to "geist". With any other setting it removes
// copies left from an earlier build, so a site never ships font files it does not use.
import { copyFile, mkdir, rm, rmdir } from 'node:fs/promises';
import { packageDir } from './lib/package-dir.mjs';
import { at, config } from './lib/site.mjs';

// The geist package, wherever npm installed it: beside this package or in a parent node_modules.
const geist = packageDir('geist');
const src = `${geist}/dist/fonts/`;
const out = at('public/fonts');
const files = ['Geist-Variable.woff2', 'GeistMono-Variable.woff2', 'OFL.txt'];

if (config.theme?.fonts === 'geist') {
  await mkdir(out, { recursive: true });
  await Promise.all([
    copyFile(`${src}geist-sans/Geist-Variable.woff2`, `${out}/Geist-Variable.woff2`),
    copyFile(`${src}geist-mono/GeistMono-Variable.woff2`, `${out}/GeistMono-Variable.woff2`),
    copyFile(`${geist}/LICENSE.txt`, `${out}/OFL.txt`),
  ]);
} else {
  await Promise.all(files.map((f) => rm(`${out}/${f}`, { force: true })));
  // Remove the folder too if nothing else is in it. A folder with your own fonts stays.
  await rmdir(out).catch(() => {});
}
