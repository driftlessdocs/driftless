// The whole site structure lives here. Add a page by adding an entry. It renders as a
// "Not written yet" page until a matching file exists at docs/pages/<slug>.mdx.
// Icons are Lucide names: https://lucide.dev/icons
import type { NavTab } from '../src/lib/types';

export const tabs: NavTab[] = [
  {
    id: 'documentation',
    title: 'Documentation',
    icon: 'book-open',
    groups: [
      {
        items: [
          { title: 'Introduction', slug: 'introduction', icon: 'info', description: 'What the product does and where to start.' },
        ],
      },
      {
        title: 'Get started',
        items: [
          { title: 'Quickstart', slug: 'get-started/quickstart', icon: 'rocket', description: 'Get the product running and see a first result.' },
        ],
      },
      {
        title: 'Concepts',
        items: [
          { title: 'Example concept', slug: 'concepts/example', icon: 'lightbulb', description: 'A concept page: what something is and how it behaves.' },
        ],
      },
      {
        title: 'Guides',
        items: [
          { title: 'Example how-to', slug: 'guides/example', icon: 'list-checks', description: 'A how-to page: one job, done in numbered steps.' },
        ],
      },
      {
        title: 'Reference',
        items: [
          { title: 'Example reference', slug: 'reference/example', icon: 'table', description: 'A reference page: facts to look up.' },
          { title: 'Changelog', slug: 'changelog', icon: 'history', description: 'What changed in each release.' },
        ],
      },
    ],
  },
  {
    id: 'api',
    title: 'API reference',
    icon: 'braces',
    groups: [
      {
        items: [
          { title: 'Overview', slug: 'api/overview', icon: 'info', description: 'Base URL, authentication and errors.' },
        ],
      },
      {
        title: 'Items',
        items: [
          { title: 'Get an item', slug: 'api/items/get', method: 'GET', description: 'Return one item by its ID.' },
        ],
      },
    ],
  },
  {
    // Framework guide. It is internal, so it shows in `npm run dev` but not in production builds.
    // Keep it for your docs team, or delete this tab and docs/pages/driftless.
    id: 'driftless',
    title: 'Using Driftless',
    icon: 'compass',
    internal: true,
    groups: [
      {
        title: 'Set up',
        items: [
          { title: 'Set up your site', slug: 'driftless/setup', icon: 'settings', description: 'Name, logo, theme and the product repo.' },
          { title: 'Agent skills', slug: 'driftless/skills', icon: 'sparkles', description: 'Install the Claude Code plugin and use each skill.' },
          { title: 'Deploy', slug: 'driftless/deploy', icon: 'cloud-upload', description: 'Publish the site on a static host, or in a container behind your sign-in.' },
        ],
      },
      {
        title: 'Write',
        items: [
          { title: 'Write a page', slug: 'driftless/write-a-page', icon: 'pen-line', description: 'Add a page, pick its type and check the writing.' },
          { title: 'Components', slug: 'driftless/components', icon: 'blocks', description: 'Every component you can use in a page.' },
          { title: 'Diagrams', slug: 'driftless/diagrams', icon: 'workflow', description: 'Draw editable draw.io diagrams that follow the theme.' },
          { title: 'Screenshots and clips', slug: 'driftless/screenshots', icon: 'camera', description: 'Capture product images and short clips from a running app.' },
        ],
      },
      {
        title: 'Keep it current',
        items: [
          { title: 'Linked pull requests', slug: 'driftless/linked-prs', icon: 'git-pull-request', description: 'Draft docs for each product change, and finish them after the merge.' },
          { title: 'How drift checks work', slug: 'driftless/drift', icon: 'git-compare', description: 'Link pages to product code and find pages that went out of date.' },
          { title: 'Ask and search', slug: 'driftless/ask', icon: 'message-circle-question', description: 'How search works and how to connect Ask to a model.' },
        ],
      },
    ],
  },
];
