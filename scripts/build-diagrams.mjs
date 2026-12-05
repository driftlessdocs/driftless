// Exports each docs/diagrams/*.drawio file to a theme-aware SVG next to it.
// Needs the draw.io desktop app (set DRAWIO to its path if it is not on PATH).
// Run it after you change a diagram: npm run diagrams
// Draw new diagrams with the drawio-design skill. See https://driftlessdocs.com/diagrams.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { at, config } from './lib/site.mjs';

const dir = at('docs/diagrams');
const tokens = Object.fromEntries(Object.entries(config.diagrams.palette).map(([k, v]) => [k.toLowerCase(), v]));
const unknown = new Set();
const hex = (r, g, b) => `#${[r, g, b].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
// Returns the token for a palette colour. Other colours stop the export in strict mode, or stay as drawn.
const token = (value, original = value) => {
  const t = tokens[value.toLowerCase()];
  if (t) return t;
  if (config.diagrams.strict) throw new Error(`Colour ${value} is not in the diagram palette (driftless.config.ts)`);
  unknown.add(value.toLowerCase());
  return original;
};

function clean(svg) {
  return svg
    .replace(/<\?xml[\s\S]*?\?>\s*/, '')
    .replace(/<!DOCTYPE[\s\S]*?>\s*/, '')
    .replace(/<svg([^>]*?)\sstyle="[^"]*"/, '<svg$1')
    .replace(/<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"/, '<svg$1')
    .replace(/\scontent="[^"]*"/, '')
    .replace(/light-dark\(rgb\((\d+), (\d+), (\d+)\), rgb\([^)]*\)\)/g, (m, r, g, b) => token(hex(r, g, b), m))
    .replace(/(fill|stroke)="(#[0-9a-fA-F]{6})"/g, (_, attr, value) => `${attr}="${token(value)}"`)
    // Mono text keeps its face through a class, because the site sets the font with CSS.
    .replace(/<g([^>]*?)\sfont-family="[^"]*Mono[^"]*"/g, '<g class="d-mono"$1')
    .replace(/\sfont-family="[^"]*"/g, '')
    .replace(/font-family:\s*[^;"]+;?/g, '')
    .replace(/\spointer-events="[^"]*"/g, '')
    // draw.io adds a Google Fonts @import. The site serves its own fonts, so readers' browsers call no other host.
    .replace(/@import\s+url\([^)]*\);?(&#xa;|\s)*/g, '')
    .replace(/<style[^>]*>\s*<\/style>/g, '')
    .replace(/<defs>\s*<\/defs>/g, '');
}

const temp = mkdtempSync(join(tmpdir(), 'driftless-diagrams-'));
// Pass names to export only those: npm run diagrams -- architecture request-flow
const only = process.argv.slice(2);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.drawio') && (!only.length || only.includes(basename(f, '.drawio'))))) {
  const name = basename(file, '.drawio');
  const out = join(temp, `${name}.svg`);
  execFileSync(process.env.DRAWIO ?? 'drawio', ['--no-sandbox', '-x', '-f', 'svg', '-o', out, join(dir, file)], { stdio: 'ignore' });
  writeFileSync(join(dir, `${name}.svg`), `${clean(readFileSync(out, 'utf8')).trim()}\n`);
  console.log(`Exported ${name}`);
}
rmSync(temp, { recursive: true, force: true });
if (unknown.size) console.warn(`Kept colours outside the palette (they will not change with the theme): ${[...unknown].join(', ')}`);
