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
];
