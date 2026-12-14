// Types for driftless.config.ts and docs/nav.ts. Framework code: you do not need to edit this file.

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface NavPage {
  title: string;
  /** Path of the page. The content file is docs/pages/<slug>.mdx. */
  slug: string;
  description: string;
  /** A Lucide icon name: https://lucide.dev/icons */
  icon?: string;
  /** A logo in public/logos/<logo>.svg, for integration pages. */
  logo?: string;
  method?: HttpMethod;
}
export interface NavSection {
  title: string;
  icon?: string;
  items: NavPage[];
}
export type NavItem = NavPage | NavSection;
export interface NavGroup {
  title?: string;
  items: NavItem[];
}
export interface NavTab {
  id: string;
  title: string;
  icon: string;
  groups: NavGroup[];
  /**
   * An internal tab shows in `npm run dev` only. Production builds leave it out, with its pages,
   * search entries and llms.txt lines. Set DRIFTLESS_INTERNAL=1 to include it in a build.
   * Use it for pages that only the docs team needs, such as how to write and maintain the docs.
   */
  internal?: boolean;
}

export interface AskSample {
  question: string;
  answer: string[];
  sources: { title: string; href: string }[];
}

export interface CaptureView {
  /** Output name. Files are public/product/<name>-<theme>.webp. */
  name: string;
  /** Path on the app, added to appUrl. */
  path: string;
  /** Capture only this element instead of the whole viewport. */
  selector?: string;
  /** With `selector`: also keep this much of the screen around the element, in CSS pixels. */
  padding?: number;
  /** Steps to run after the page loads and before the capture. `page` is a Playwright page. */
  prepare?: (page: any) => Promise<void>;
}

export interface CaptureClip {
  /** Output name. Files are public/product/<name>-<theme>.webm (and .gif with --gif). */
  name: string;
  path: string;
  /** The steps to record. Keep a clip under 10 seconds. */
  steps: (page: any) => Promise<void>;
  /**
   * Move in on each click and each burst of typing, follow the action, then move back out.
   * It also draws a pointer and a ring at each click. Needs ffmpeg. Off by default.
   */
  zoom?: boolean | ClipZoom;
}

export interface ClipZoom {
  /** The closest zoom, as a multiple of the full frame. Defaults to 1.8. */
  scale?: number;
  /** Space around the element in view, in CSS pixels. Defaults to 120. A large element gets less zoom. */
  padding?: number;
  /** Draw the pointer and the click ring. Defaults to true. */
  cursor?: boolean;
  /** Colour of the pointer and the click ring. Defaults to theme.accent, then the default accent. */
  color?: string | ThemeColour;
  /**
   * Camera timing in seconds. Larger values make the camera slower and calmer.
   * The camera can pan only as slowly as the pause between two actions allows.
   */
  timing?: {
    /** Time to move in before the first action of a shot. Defaults to 1. */
    lead?: number;
    /** Longest time to pan from one control to the next. Defaults to 0.8. */
    move?: number;
    /** Time to stay on the last control before moving out. Defaults to 1.2. */
    hold?: number;
    /** Time to move back out to the full frame. Defaults to 1. */
    out?: number;
  };
}

/** A self-hosted font file in public/, for theme.fonts. */
export interface FontFile {
  family: string;
  /** Path under public/, for example "/fonts/Inter-Variable.woff2". */
  src: string;
  /** CSS font-weight value or range. Defaults to "100 900". */
  weight?: string;
  style?: 'normal' | 'italic';
}

/** The font for page titles and section headings, for theme.fonts.heading. */
export interface HeadingFont {
  /** Font stack, for example "'Roboto Serif', Georgia, serif". The body font is the fallback. */
  family: string;
  /** CSS font-weight for headings. Defaults to 600. */
  weight?: number | string;
  /** CSS letter-spacing for headings, for example "-0.01em". Defaults to the built-in tracking for each level. */
  letterSpacing?: string;
}

/** A colour for each theme, as hex or any CSS colour. */
export interface ThemeColour {
  light: string;
  dark: string;
}

export interface DriftlessConfig {
  /**
   * Fonts and colours. Leave it out for the neutral default: system fonts and the default accent.
   * Nothing here makes a reader's browser call another host. Font files are served from your site.
   */
  theme?: {
    /**
     * "system" (default): each reader's own platform fonts. Nothing to download.
     * "geist": Geist and Geist Mono, copied from the geist package and served from your site (about 140 KB).
     * An object: your own font stacks, with optional self-hosted files in public/.
     * Set heading to give page titles and section headings their own font, for example a serif.
     */
    fonts?: 'system' | 'geist' | { sans: string; mono?: string; heading?: string | HeadingFont; files?: FontFile[] };
    /** Primary and accent colour. Hover, selection and border shades are mixed from it. */
    accent?: ThemeColour;
    /** Accent colour in diagrams (--d-accent). Defaults to the drawio-design skin accent. */
    diagramAccent?: ThemeColour;
    /** Page background. Panels and code blocks are mixed from it. Defaults to white and near-black. */
    background?: ThemeColour;
  };
  site: {
    /** Product name, used in the footer and the Ask panel. */
    name: string;
    /** Browser title suffix and llms.txt heading. */
    docsTitle: string;
    /**
     * One or two sentences about the product, for agents. It is the summary at the top of llms.txt.
     * Say where an agent should start, for example "To set up X, start at /setup.md".
     */
    summary?: string;
    /**
     * Full URL of the deployed docs site, for example "https://docs.example.com". It gives
     * sitemap.xml and robots.txt their full URLs. The SITE_URL environment variable overrides it.
     */
    url?: string;
    /**
     * How the site lets crawlers use its content, as a Content-Signal line in robots.txt
     * (contentsignals.org). Leave a use out to state no preference for it.
     */
    contentSignals?: { search?: boolean; 'ai-input'?: boolean; 'ai-train'?: boolean };
    /** Product website, linked in the footer. Leave empty to hide the link. */
    website?: string;
    /** Primary button in the header. Leave out to hide it. */
    cta?: { label: string; href: string };
    /** Logos in public/brand. Leave out to show the site name as text. */
    logo?: { light: string; dark: string; width?: number; height?: number };
    /** Slug of the first docs page. "/" redirects here, unless `landing` is on. */
    home: string;
    /**
     * Show a landing page at "/". The site folder must have landing/Landing.astro.
     * Build it with src/layouts/LandingLayout.astro. The docs still start at `home`.
     */
    landing?: boolean;
    /** Footer copyright holder. Defaults to site.name. */
    copyright?: string;
    /** Banner text shown at the top of every page, for example "Unofficial docs". */
    banner?: string;
  };
  /** Version switcher entries. One entry hides nothing; it shows the current version. */
  versions: { id: string; label: string; note?: string; current?: boolean }[];
  ask: {
    /** POST endpoint that answers questions. Leave empty for preview mode (samples and search matches). */
    endpoint?: string;
    samples: AskSample[];
  };
  /** The product that these docs describe. Used by the drift checks and the agent skills. */
  product: {
    /** GitHub "owner/name" of the product repo. */
    repo: string;
    /** Local checkout of the product repo. Override with PRODUCT_REPO. */
    path: string;
    /** Git ref that the docs follow, for example "origin/main" or a release tag. Override with PRODUCT_REF. */
    ref: string;
  };
  /** GitHub "owner/name" of this docs repo, for the drift issue and the "Edit this page" link. */
  docsRepo: string;
  /**
   * "Edit this page" link at the end of each page. It opens the page's .mdx file in GitHub's web editor.
   * It is on by default. Set false to hide it.
   */
  editLink?: false | {
    /** GitHub "owner/name" of the repo that holds the pages. Default: docsRepo. */
    repo?: string;
    /** Branch to edit. Default: "main". */
    branch?: string;
    /** Path of the site folder inside that repo, such as "docs-site". Default: found with git at build time. Use "" for the repo root. */
    path?: string;
  };
  capture: {
    /** URL of a running copy of the product. Override with APP_URL. */
    appUrl: string;
    viewport: { width: number; height: number };
    themes: ('light' | 'dark')[];
    /** Runs once in Node before capture, for example to sign in. Its result is passed to `init` as `data`. Must be JSON-serialisable. */
    setup?: (ctx: { appUrl: string }) => Promise<unknown>;
    /**
     * Runs in the page before each load. Use it to set the app's theme, demo mode or session.
     * It is sent to the browser as source text, so it cannot use variables from the config file.
     */
    init?: (theme: 'light' | 'dark', data: any) => void;
    views: CaptureView[];
    clips: CaptureClip[];
  };
  diagrams: {
    /** Light-mode hex colour in a .drawio file → CSS custom property in src/styles/tokens.css. */
    palette: Record<string, string>;
    /** Stop the export on a colour outside the palette. When false, the colour is kept as drawn. */
    strict: boolean;
  };
}
