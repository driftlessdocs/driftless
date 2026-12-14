// CI test site. It exercises a second site folder, the landing page and the theme settings.
// Build and check it with: npm run test:site
import type { DriftlessConfig } from '../../src/lib/types';

const config: DriftlessConfig = {
  theme: {
    // Own font stacks with no files: the heading settings are tested, and no font files are copied.
    fonts: { sans: 'system-ui', heading: { family: 'Georgia, serif', weight: 500, letterSpacing: '-0.01em' } },
    accent: { light: '#0f766e', dark: '#5ec4b6' },
    diagramAccent: { light: '#0f766e', dark: '#5ec4b6' },
    background: { light: '#f6f7ee', dark: '#161e28' },
  },
  site: { name: 'Fixture', docsTitle: 'Fixture', summary: 'A test site. Start at /start.md.', home: 'start', landing: true, url: 'https://fixture.example', contentSignals: { 'ai-train': false } },
  versions: [{ id: 'latest', label: 'Latest', current: true }],
  ask: { samples: [] },
  product: { repo: 'example/fixture', path: '.', ref: 'HEAD' },
  docsRepo: 'example/fixture',
  capture: { appUrl: 'http://127.0.0.1:3000', viewport: { width: 1280, height: 800 }, themes: ['light'], views: [], clips: [] },
  diagrams: { palette: {}, strict: false },
};

export default config;
