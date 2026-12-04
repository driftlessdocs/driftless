// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// The site to build: the repo root, or another folder with DRIFTLESS_ROOT (for example examples/open-webui).
const root = resolve(process.env.DRIFTLESS_ROOT ?? '.');
process.env.DRIFTLESS_ROOT = root;
const { default: config } = await import(pathToFileURL(join(root, 'driftless.config.ts')).href);

export default defineConfig({
  output: 'static',
  // Set SITE_URL when you deploy. The site must be served from the root of its domain.
  site: process.env.SITE_URL || undefined,
  publicDir: join(root, 'public'),
  // Each site keeps its own content cache, so two sites can run at the same time.
  cacheDir: root === resolve('.') ? './node_modules/.astro' : join(root, '.astro'),
  outDir: join(root, 'dist'),
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  redirects: { '/': `/${config.site.home}` },
  integrations: [mdx()],
  vite: { resolve: { alias: { '@site': root } } },
  markdown: {
    // Code colours come from tokens in src/styles/tokens.css, so they follow the theme.
    shikiConfig: { theme: 'css-variables', wrap: false },
  },
});
