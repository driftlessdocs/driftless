// Builds the CSS for theme settings in driftless.config.ts: fonts, heading font, accent and diagram accent.
// The defaults live in src/styles/tokens.css. This only adds overrides that a site sets.
// @site is the site folder: the repo root, or DRIFTLESS_ROOT (see astro.config.mjs).
import config from '@site/driftless.config';
import type { FontFile, HeadingFont } from './types';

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

// Heading font, weight and tracking. The body font stays the fallback, so a missing file still shows text.
function headingVars(h: string | HeadingFont | undefined): string {
  if (!h) return '';
  const { family, weight, letterSpacing } = typeof h === 'string' ? { family: h } as HeadingFont : h;
  return `--font-heading:${family},var(--font);` + (weight != null ? `--heading-weight:${weight};` : '') + (letterSpacing ? `--heading-tracking:${letterSpacing};` : '');
}

function fontVars(): string {
  if (fonts === 'geist') return `--font:'Geist',${SYSTEM_SANS};--mono:'Geist Mono',${SYSTEM_MONO};`;
  if (typeof fonts === 'object') return `--font:${fonts.sans},${SYSTEM_SANS};--mono:${fonts.mono ? `${fonts.mono},` : ''}${SYSTEM_MONO};` + headingVars(fonts.heading);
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

// Panels, code blocks and borders are mixed from the page background, so they keep its tint.
const backgroundVars = (c: string, mode: 'light' | 'dark') => {
  const edge = mode === 'light' ? 'black' : 'white';
  return [
    `--bg:${c}`,
    `--surface:color-mix(in srgb,${c} 55%,${mode === 'light' ? 'white' : 'black'})`,
    `--paper:color-mix(in srgb,${c} 96%,${edge})`,
    `--surface-3:color-mix(in srgb,${c} 92%,${edge})`,
    `--code-bg:color-mix(in srgb,${c} 96%,${edge})`,
    `--astro-code-background:color-mix(in srgb,${c} 96%,${edge})`,
    `--border:color-mix(in srgb,${c} 88%,${edge})`,
    `--border-strong:color-mix(in srgb,${c} 80%,${edge})`,
    '',
  ].join(';');
};

function themeCss(): string {
  const t = config.theme;
  const light = fontVars() + (t?.background ? backgroundVars(t.background.light, 'light') : '') + (t?.accent ? accentVars(t.accent.light, 'light') : '') + (t?.diagramAccent ? `--d-accent:${t.diagramAccent.light};` : '');
  const dark = (t?.background ? backgroundVars(t.background.dark, 'dark') : '') + (t?.accent ? accentVars(t.accent.dark, 'dark') : '') + (t?.diagramAccent ? `--d-accent:${t.diagramAccent.dark};` : '');
  // html:root and html[data-theme] outrank the defaults in tokens.css, whatever order the styles load in.
  // The dark block comes last, so it wins over the light values in dark mode.
  return [
    ...fontFiles.map(fontFace),
    light && `html:root{${light}}`,
    dark && `html[data-theme='dark']{${dark}}`,
  ].filter(Boolean).join('\n');
}

export const css = themeCss();
