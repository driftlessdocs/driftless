// Example site: unofficial docs for Open WebUI, written with Driftless.
// Build it from the repo root: npm run example:build   (or example:dev)
import type { DriftlessConfig } from '../../src/lib/types';
import { demoAdmin } from './demo/account.mjs';

const config: DriftlessConfig = {
  // An example of another product's docs, so it uses neutral system fonts, not a brand font.
  theme: { fonts: 'system' },

  site: {
    name: 'Open WebUI',
    docsTitle: 'Open WebUI Docs (unofficial example)',
    website: 'https://github.com/open-webui/open-webui',
    cta: { label: 'Built with Driftless', href: 'https://github.com/MitchStares/driftless' },
    home: 'introduction',
    copyright: 'Driftless contributors. Open WebUI is a trademark of Open WebUI Inc.',
    banner: 'Unofficial example docs made with Driftless. Not affiliated with or endorsed by Open WebUI. The official docs are at docs.openwebui.com.',
  },

  versions: [{ id: 'v0.13.5', label: 'v0.13.5', note: 'Pinned release', current: true }],

  ask: { samples: [] },

  product: {
    repo: 'open-webui/open-webui',
    // A checkout beside the Driftless repo. Paths are relative to the folder you run the scripts from.
    path: '../open-webui',
    ref: 'v0.13.5',
  },
  docsRepo: 'MitchStares/driftless',

  capture: {
    appUrl: 'http://127.0.0.1:8080',
    viewport: { width: 1280, height: 800 },
    themes: ['light', 'dark'],
    // Sign in once as the demo admin. Start and seed the demo stack first: see demo/compose.yml.
    setup: async ({ appUrl }) => {
      const res = await fetch(`${appUrl}/api/v1/auths/signin`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: demoAdmin.email, password: demoAdmin.password }),
      });
      if (!res.ok) throw new Error('Sign-in failed. Run node examples/open-webui/demo/seed.mjs first.');
      return { token: (await res.json()).token };
    },
    init: (theme, data) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('theme', theme);
    },
    views: [
      { name: 'home', path: '/' },
      { name: 'chat', path: '/', prepare: async (page) => {
        await page.getByRole('button', { name: /demo-assistant/ }).first().click();
        await page.getByText('Handbook helper', { exact: true }).first().click();
        await page.locator('#chat-input').click();
        await page.keyboard.type('When is support open?');
        await page.keyboard.press('Enter');
        await page.getByText('Demo reply from a mock model').last().waitFor({ timeout: 20000 });
        await page.waitForTimeout(1500);
      } },
      { name: 'models', path: '/workspace/models' },
      { name: 'model-editor', path: '/workspace/models/edit?id=handbook-helper' },
      { name: 'knowledge', path: '/workspace/knowledge', prepare: async (page) => {
        await page.getByText('Team handbook', { exact: true }).first().click();
        await page.getByText('onboarding.md').first().waitFor();
      } },
      { name: 'prompts', path: '/workspace/prompts' },
      { name: 'connections', path: '/?settings=admin:connections' },
      { name: 'documents', path: '/?settings=admin:documents' },
      { name: 'web-search', path: '/?settings=admin:web' },
      { name: 'authentication', path: '/?settings=admin:authentication' },
      { name: 'users', path: '/admin/users/overview' },
      { name: 'groups', path: '/admin/users/groups' },
      { name: 'functions', path: '/admin/functions' },
    ],
    clips: [
      { name: 'start-a-chat', path: '/', steps: async (page) => {
        await page.waitForTimeout(600);
        await page.getByRole('button', { name: /demo-assistant/ }).first().click();
        await page.waitForTimeout(500);
        await page.getByText('Handbook helper', { exact: true }).first().click();
        await page.waitForTimeout(500);
        await page.locator('#chat-input').click();
        await page.keyboard.type('How does onboarding work?', { delay: 45 });
        await page.waitForTimeout(300);
        await page.keyboard.press('Enter');
        await page.getByText('Demo reply from a mock model').last().waitFor({ timeout: 20000 });
        await page.waitForTimeout(2500);
      } },
    ],
  },

  diagrams: {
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
