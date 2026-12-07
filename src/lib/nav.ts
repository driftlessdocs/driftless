// Navigation helpers. Framework code: edit docs/nav.ts and driftless.config.ts instead.
// @site is the site folder: the repo root, or DRIFTLESS_ROOT (see astro.config.mjs).
import config from '@site/driftless.config';
import { tabs as allTabs } from '@site/docs/nav';
import type { NavItem, NavPage, NavSection, NavTab } from './types';

export type { NavItem, NavPage, NavSection, NavTab } from './types';
export interface FlatPage extends NavPage {
  tab: NavTab;
  group?: string;
  section?: string;
}

// Internal tabs show in dev, and in a build only with DRIFTLESS_INTERNAL=1.
export const showInternal = import.meta.env.DEV || process.env.DRIFTLESS_INTERNAL === '1';
export const tabs = allTabs.filter((tab) => !tab.internal || showInternal);
export const site = config.site;
export const versions = config.versions;
export const ask = config.ask;

export const isSection = (item: NavItem): item is NavSection => 'items' in item;

const flatten = (list: NavTab[]): FlatPage[] => list.flatMap((tab) =>
  tab.groups.flatMap((group) =>
    group.items.flatMap((item): FlatPage[] =>
      isSection(item)
        ? item.items.map((p) => ({ ...p, tab, group: group.title, section: item.title }))
        : [{ ...item, tab, group: group.title }],
    ),
  ),
);

export const pages = flatten(tabs);
/** Every page in docs/nav.ts, including internal tabs that this build leaves out. */
export const allPages = flatten(allTabs);

/** A page's URL. It ends in "/" because each page builds to <slug>/index.html, which every static host serves at that URL. */
export const href = (slug: string) => `/${slug}/`;
/** The page as Markdown, built by [...slug].md.ts. */
export const mdHref = (slug: string) => `/${slug}.md`;
export const firstPage = (tab: NavTab) => pages.find((p) => p.tab.id === tab.id)!;
/** The first docs page. */
export const docsHomeHref = href(site.home);
/** The site home: the landing page if the site has one, else the first docs page. */
export const homeHref = site.landing ? '/' : docsHomeHref;
