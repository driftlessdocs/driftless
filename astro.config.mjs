// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packageDir } from './scripts/lib/package-dir.mjs';
import { pageLinks } from './scripts/lib/page-links.mjs';

// Driftless sends no telemetry. Astro's CLI does by default, so turn it off for every command.
// Also turn off the dev server's check for new Astro versions on npm. Refer to PRIVACY.md.
// Astro reads both after it loads this config, before it sends anything.
process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.ASTRO_DISABLE_UPDATE_CHECK = 'true';

// The framework: the folder that holds this file. In an installed site it is node_modules/driftless-docs.
const framework = fileURLToPath(new URL('.', import.meta.url));
// The site to build: DRIFTLESS_ROOT, set by the driftless-docs command to the site folder.
// Without it, the site is the framework folder itself (this repo's own starter pages).
const root = resolve(process.env.DRIFTLESS_ROOT ?? framework);
process.env.DRIFTLESS_ROOT = root;
// Icon.astro reads icons from here. npm may install lucide-static beside this package or inside it.
process.env.DRIFTLESS_ICONS = join(packageDir('lucide-static'), 'icons');
const { default: config } = await import(pathToFileURL(join(root, 'driftless.config.ts')).href);

export default defineConfig({
  output: 'static',
  // The site's full URL, for the sitemap and robots.txt: SITE_URL, else site.url in driftless.config.ts.
  // The site must be served from the root of its domain.
  site: process.env.SITE_URL || config.site.url || undefined,
  publicDir: join(root, 'public'),
  // Each site keeps its own content cache, so two sites can run at the same time.
  cacheDir: root === resolve(framework) ? join(framework, 'node_modules/.astro') : join(root, '.astro'),
  outDir: join(root, 'dist'),
  // Pages build to <slug>/index.html, which every static host serves. Page URLs end in "/" (see href in
  // src/lib/nav.ts). 'ignore' keeps /drift working in the dev server too.
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // "/" is the site's landing page when it has one (site.landing), or a redirect to the first docs page.
  redirects: config.site.landing ? {} : { '/': `/${config.site.home}/` },
  integrations: [
    mdx(),
    {
      // Serves <site>/landing/Landing.astro at "/" when site.landing is on.
      name: 'driftless-landing',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          if (config.site.landing) injectRoute({ pattern: '/', entrypoint: join(framework, 'src/landing/LandingRoute.astro') });
        },
      },
    },
    {
      // After the build, links between pages get their trailing "/", so a click goes straight to the page.
      // It works on the built HTML, so it covers Markdown links, components and the landing page alike.
      name: 'driftless-page-links',
      hooks: { 'astro:build:done': ({ dir }) => pageLinks(fileURLToPath(dir)) },
    },
    {
      // Generates /robots.txt and /sitemap.xml, unless the site has its own file in public/.
      // The site owner's file always wins, so the framework never overrides their crawler rules.
      name: 'driftless-crawlers',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          for (const file of ['robots.txt', 'sitemap.xml']) {
            if (!existsSync(join(root, 'public', file))) injectRoute({ pattern: `/${file}`, entrypoint: join(framework, 'src/routes', `${file}.ts`) });
          }
        },
      },
    },
  ],
  // @site is the site folder. @driftless is the framework, for landing pages in any site folder.
  vite: { resolve: { alias: { '@site': root, '@driftless': join(framework, 'src') } } },
  markdown: {
    // Code colours come from tokens in src/styles/tokens.css, so they follow the theme.
    shikiConfig: { theme: 'css-variables', wrap: false },
  },
});
