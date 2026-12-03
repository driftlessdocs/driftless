// Driftless settings. This is the one file to edit when you set up a new docs site.
// The page structure is in docs/nav.ts. Page content is in docs/pages.
import type { DriftlessConfig } from './src/lib/types';

const config: DriftlessConfig = {
  site: {
    name: 'Your Product',
    docsTitle: 'Your Product Docs',
    website: 'https://example.com',
    cta: { label: 'Get started', href: 'https://example.com' },
    // logo: { light: '/brand/logo-light.svg', dark: '/brand/logo-dark.svg', width: 120, height: 32 },
    home: 'introduction',
  },

  versions: [{ id: 'latest', label: 'Latest', current: true }],

  ask: {
    // endpoint: 'https://your-worker.example.com/ask',
    samples: [
      {
        question: 'How do I add a page?',
        answer: [
          'Add an entry to docs/nav.ts.',
          'Then create docs/pages/<slug>.mdx. Until the file exists, the page shows "Not written yet".',
        ],
        sources: [{ title: 'Write a page', href: '/guides/write-a-page' }],
      },
    ],
  },

  product: {
    repo: 'your-org/your-app',
    path: '../your-app',
    ref: 'origin/main',
  },
  docsRepo: 'your-org/your-docs',

  capture: {
    appUrl: 'http://127.0.0.1:3000',
    viewport: { width: 1280, height: 800 },
    themes: ['light', 'dark'],
    // init: (theme) => localStorage.setItem('theme', theme),
    views: [
      // { name: 'home', path: '/' },
      // { name: 'settings', path: '/settings', selector: 'main' },
    ],
    clips: [
      // { name: 'create-item', path: '/', steps: async (page) => { await page.getByRole('button', { name: 'New' }).click(); } },
    ],
  },

  diagrams: {
    // The drawio-design default skin. Change these if you use your own diagram profile.
    palette: {
      '#f5f5f5': 'var(--d-paper)',
      '#ececec': 'var(--d-paper-2)',
      '#ffffff': 'var(--d-card)',
      '#2d3142': 'var(--d-ink)',
      '#111111': 'var(--d-ink)',
      '#4f5d75': 'var(--d-muted)',
      '#5a6580': 'var(--d-soft)',
      '#bfc0c0': 'var(--d-rule)',
      '#bf4520': 'var(--d-accent)',
      '#2e5aa8': 'var(--d-link)',
    },
    strict: false,
  },
};

export default config;
