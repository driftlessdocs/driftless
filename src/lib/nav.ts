// Navigation helpers. Framework code: edit docs/nav.ts and driftless.config.ts instead.
// @site is the site folder: the repo root, or DRIFTLESS_ROOT (see astro.config.mjs).
import config from '@site/driftless.config';
import { tabs } from '@site/docs/nav';
import type { NavItem, NavPage, NavSection, NavTab } from './types';

export type { NavItem, NavPage, NavSection, NavTab } from './types';
export interface FlatPage extends NavPage {
  tab: NavTab;
  group?: string;
  section?: string;
}

export { tabs };
export const site = config.site;
export const versions = config.versions;
export const ask = config.ask;

export const isSection = (item: NavItem): item is NavSection => 'items' in item;

export const pages: FlatPage[] = tabs.flatMap((tab) =>
  tab.groups.flatMap((group) =>
    group.items.flatMap((item): FlatPage[] =>
      isSection(item)
        ? item.items.map((p) => ({ ...p, tab, group: group.title, section: item.title }))
        : [{ ...item, tab, group: group.title }],
    ),
  ),
);

export const href = (slug: string) => `/${slug}`;
export const firstPage = (tab: NavTab) => pages.find((p) => p.tab.id === tab.id)!;
export const homeHref = href(site.home);
