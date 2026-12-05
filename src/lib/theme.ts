// Builds the CSS for theme settings in driftless.config.ts: fonts, accent and diagram accent.
// The defaults live in src/styles/tokens.css. This only adds overrides that a site sets.
// @site is the site folder: the repo root, or DRIFTLESS_ROOT (see astro.config.mjs).
import config from '@site/driftless.config';
import type { FontFile } from './types';

const SYSTEM_SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const SYSTEM_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const GEIST_FILES: FontFile[] = [
  { family: 'Geist', src: '/fonts/Geist-Variable.woff2' },
  { family: 'Geist Mono', src: '/fonts/GeistMono-Variable.woff2' },
];

const fonts = config.theme?.fonts ?? 'system';

/** Font files that the page loads. The first one is preloaded. */
export const fontFiles: FontFile[] =
  fonts === 'geist' ? GEIST_FILES : typeof fonts === 'object' ? fonts.files ?? [] : [];

const fontFace = (f: FontFile) =>
  `@font-face{font-family:'${f.family}';src:url('${f.src}') format('${f.src.endsWith('.woff') ? 'woff' : 'woff2'}');font-weight:${f.weight ?? '100 900'};font-style:${f.style ?? 'normal'};font-display:swap}`;

function fontVars(): string {
  if (fonts === 'geist') return `--font:'Geist',${SYSTEM_SANS};--mono:'Geist Mono',${SYSTEM_MONO};`;
  if (typeof fonts === 'object') return `--font:${fonts.sans},${SYSTEM_SANS};--mono:${fonts.mono ? `${fonts.mono},` : ''}${SYSTEM_MONO};`;
  return '';
}

// Shades are mixed from the one accent colour, so a site sets a single value per theme.
const accentVars = (c: string, mode: 'light' | 'dark') => {
  const edge = mode === 'light' ? 'black' : 'white';
  return [
    `--primary:${c}`,
    `--accent:${c}`,
    `--primary-hover:color-mix(in srgb,${c} 82%,${edge})`,
    `--on-primary:${mode === 'light' ? '#ffffff' : `color-mix(in srgb,${c} 18%,black)`}`,
    `--accent-line:color-mix(in srgb,${c} 38%,var(--bg))`,
    `--selected:color-mix(in srgb,${c} 11%,var(--bg))`,
    `--selected-text:color-mix(in srgb,${c} 78%,${edge})`,
    `--note-line:color-mix(in srgb,${c} 30%,var(--bg))`,
    '',
  ].join(';');
};

function themeCss(): string {
  const t = config.theme;
  const light = fontVars() + (t?.accent ? accentVars(t.accent.light, 'light') : '') + (t?.diagramAccent ? `--d-accent:${t.diagramAccent.light};` : '');
  const dark = (t?.accent ? accentVars(t.accent.dark, 'dark') : '') + (t?.diagramAccent ? `--d-accent:${t.diagramAccent.dark};` : '');
  // html:root and html[data-theme] outrank the defaults in tokens.css, whatever order the styles load in.
  // The dark block comes last, so it wins over the light values in dark mode.
  return [
    ...fontFiles.map(fontFace),
    light && `html:root{${light}}`,
    dark && `html[data-theme='dark']{${dark}}`,
  ].filter(Boolean).join('\n');
}

export const css = themeCss();
