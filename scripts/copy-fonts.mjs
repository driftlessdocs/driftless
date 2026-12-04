// Copies the self-hosted Geist variable fonts (SIL OFL 1.1) from the `geist` package into public/fonts.
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const src = `${root}node_modules/geist/dist/fonts/`;
const site = process.env.DRIFTLESS_ROOT ? `${process.env.DRIFTLESS_ROOT.replace(/\/$/, '')}/` : root;
const out = `${site}public/fonts/`;
await mkdir(out, { recursive: true });
await Promise.all([
  copyFile(`${src}geist-sans/Geist-Variable.woff2`, `${out}Geist-Variable.woff2`),
  copyFile(`${src}geist-mono/GeistMono-Variable.woff2`, `${out}GeistMono-Variable.woff2`),
  copyFile(`${root}node_modules/geist/LICENSE.txt`, `${out}OFL.txt`),
]);
