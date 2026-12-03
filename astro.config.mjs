// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import config from './driftless.config.ts';

export default defineConfig({
  output: 'static',
  // Set SITE_URL when you deploy. The site must be served from the root of its domain.
  site: process.env.SITE_URL,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  redirects: { '/': `/${config.site.home}` },
  integrations: [mdx()],
  markdown: {
    // Code colours come from tokens in src/styles/tokens.css, so they follow the theme.
    shikiConfig: { theme: 'css-variables', wrap: false },
  },
});
