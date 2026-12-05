// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Driftless sends no telemetry. Astro's CLI does by default, so turn it off for every command.
// Also turn off the dev server's check for new Astro versions on npm. Refer to PRIVACY.md.
// Astro reads both after it loads this config, before it sends anything.
process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.ASTRO_DISABLE_UPDATE_CHECK = 'true';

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
  // "/" is the site's landing page when it has one (site.landing), or a redirect to the first docs page.
  redirects: config.site.landing ? {} : { '/': `/${config.site.home}` },
  integrations: [
    mdx(),
    {
      // Serves <site>/landing/Landing.astro at "/" when site.landing is on.
      name: 'driftless-landing',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          if (config.site.landing) injectRoute({ pattern: '/', entrypoint: './src/landing/LandingRoute.astro' });
        },
      },
    },
  ],
  // @site is the site folder. @driftless is the framework, for landing pages in any site folder.
  vite: { resolve: { alias: { '@site': root, '@driftless': resolve('src') } } },
  markdown: {
    // Code colours come from tokens in src/styles/tokens.css, so they follow the theme.
    shikiConfig: { theme: 'css-variables', wrap: false },
  },
});
