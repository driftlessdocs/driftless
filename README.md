<!-- Using this template for your own docs? The driftless-init skill replaces this README with one for your site. -->

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/banner-dark.svg">
    <img alt="Driftless. Your code changes. Your docs change with it." src=".github/readme/banner-light.svg" width="100%">
  </picture>
</p>

<p align="center">
  Open-source docs that keep up with your code.<br>
  Your coding agent updates pages, diagrams and screenshots from each pull request. You review and merge.
</p>

<p align="center">
  <a href="https://github.com/driftlessdocs/driftless/actions/workflows/ci.yml"><img alt="Build" src="https://github.com/driftlessdocs/driftless/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-0f766e"></a>
  <img alt="Node.js 24 or later" src="https://img.shields.io/badge/node-%E2%89%A524-0f766e">
  <a href="https://driftlessdocs.com/skills"><img alt="Works with Claude Code and Codex" src="https://img.shields.io/badge/agents-Claude%20Code%20%7C%20Codex-0f766e"></a>
  <a href="PRIVACY.md"><img alt="No telemetry" src="https://img.shields.io/badge/telemetry-none-0f766e"></a>
</p>

<p align="center">
  <a href="https://driftlessdocs.com"><b>Docs</b></a> ·
  <a href="https://driftlessdocs.com/agents"><b>For coding agents</b></a> ·
  <a href="https://openwebui.driftlessdocs.com/"><b>Example site</b></a> ·
  <a href="PRIVACY.md"><b>Privacy</b></a>
</p>

---

## Why Driftless

- **Diagrams that stay true to the code.** Architecture diagrams are editable draw.io files. When the code changes, the agent edits the diagram in place and keeps your manual edits.
- **Pages linked to code.** Each page lists the product files it describes, and the commit it was checked against.
- **A check on each pull request.** It lists the pages that a change can make out of date. It blocks a merge only if you turn that on.
- **Your agent, your host.** The skills run in Claude Code, Codex, or any agent that reads `AGENTS.md`. The site is static files on any host.
- **No telemetry.** No install ping, no analytics, no hosted service. [PRIVACY.md](PRIVACY.md) lists every network call.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/how-it-works-dark.svg">
  <img alt="A product pull request goes to the docs-update skill, which opens a docs pull request. The docs site builds. A weekly drift check opens an issue for pages to review, and the sweep fixes them." src=".github/readme/how-it-works-light.svg" width="100%">
</picture>

1. You open a product pull request.
2. A check lists the docs pages that it affects.
3. Your agent drafts a linked docs pull request: pages, diagrams and screenshots.
4. You review. The product merges first, then the docs record the merge commit.

A weekly check finds anything that slipped through.

## Quickstart

**1. Create the docs site: in a folder of your app repo, or in a repo of its own.**

In-app keeps docs and code in one pull request. Choose it unless another team owns the docs, or the product is someone else's project.

```bash
# In-app: a docs-site folder in your app repo
cd my-app && npx github:driftlessdocs/driftless init docs-site
cd docs-site && npm install && npm run dev
```

```bash
# Separate: a docs repo of its own, from this template
gh repo create my-docs --template driftlessdocs/driftless --private --clone
cd my-docs && npm install && npm run dev
```

A site that `init` creates holds only your config, pages, diagrams and media. The framework comes from the `driftless-docs` package, installed from this repo's release tags, so `npm update driftless-docs` upgrades it. A repo made from the template has its own copy of the framework.

**2. Install the skills in your agent.**

<details open>
<summary><b>Claude Code</b></summary>

```text
/plugin marketplace add driftlessdocs/driftless
/plugin install driftless@driftless
```

This also installs [drawio-design](https://github.com/MitchStares/drawio-design) and [ste80-humanizer](https://github.com/driftlessdocs/ste80-humanizer).
</details>

<details>
<summary><b>Codex</b></summary>

```bash
codex plugin marketplace add driftlessdocs/driftless
codex plugin add driftless@driftless
codex plugin marketplace add MitchStares/drawio-design
codex plugin add drawio-design@mitchstares-skills
```
</details>

<details>
<summary><b>Other agents</b></summary>

No install. `AGENTS.md` tells the agent which skill file in `plugin/skills` to read for each task.
</details>

**3. Run `driftless-init`.** It asks which layout you want, reads your product code, proposes the page structure and drafts the first pages.

> [!TIP]
> Or let your agent do all of it. Tell it: *Set up Driftless for this repo, from driftlessdocs.com/agents.*

## See it working

<a href="https://openwebui.driftlessdocs.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/example-intro-dark.webp">
    <img alt="A Driftless docs site: the introduction page of the Open WebUI example, with a product screenshot." src=".github/readme/example-intro-light.webp" width="100%">
  </picture>
</a>

The [Open WebUI example](https://openwebui.driftlessdocs.com/) has 21 pages, 3 diagrams, 13 screenshots and 1 clip. A script and seeded demo data make every image. It is unofficial and not affiliated with Open WebUI.

[driftlessdocs.com](https://driftlessdocs.com) is built with Driftless too, and drift-checks itself against this repo.

## What you get

| Part | What it does |
|---|---|
| Static site | Astro and MDX: tabs, sidebar, search, light and dark themes, versions, API reference pages and an optional landing page |
| Source map | `docs/source-map.json` links each page to the product files it describes |
| Drift checks | `npm run check:drift` per pull request (`PRODUCT_BASE`) or for the whole site, with `--json` and `--fail` |
| PR workflow | `templates/github/docs-check.yml` (in-app) or `docs-impact.yml` (separate) comments on each pull request with the affected pages. It can require the docs change: in the same pull request in-app, or as a linked docs pull request. The docs change is built and attached to the run for review. |
| Diagrams | Editable draw.io files, exported to SVG that follows the site theme |
| Screenshots and clips | Defined in config, captured with Playwright, in light and dark |
| Click to enlarge | Readers click a diagram, a screenshot or a Markdown image to open it in a dialog, fitted to the window. Zoom and drag show the detail of a large diagram. Clips and videos have an enlarge button too. A video keeps playing from the same point, and its own full-screen button still works. Images in links keep their link, and small images such as badges are left out. Add `data-no-zoom` to an element to leave out the images and videos in it |
| Output for AI tools | `llms.txt`, `llms-full.txt` and a Markdown copy of every page. Each page links them in its head. `site.summary` puts a summary for agents at the top of `llms.txt` |
| Search engines | `sitemap.xml` and `robots.txt`. Set `site.url` (or `SITE_URL`) to give the sitemap full URLs, and `site.contentSignals` to declare how AI tools may use the content. A `public/robots.txt` or `public/sitemap.xml` of your own replaces the generated file |
| Agent skills | `driftless-init`, `docs-update`, `docs-diagram` and `docs-capture` |

## Configuration

One file, `driftless.config.ts`, holds the settings. The defaults are neutral: system fonts and a plain accent, so readers download nothing extra.

```ts
theme: {
  fonts: 'system',                                 // or 'geist', or your own self-hosted files
  // fonts: { sans: "'Inter'", heading: { family: "'Roboto Serif', serif", weight: 400 }, files: [...] },
  accent: { light: '#b45309', dark: '#f5a524' },   // buttons, links, selection
  diagramAccent: { light: '#b45309', dark: '#f5a524' },
},
```

Refer to [Set up your site](https://driftlessdocs.com/setup) for every setting.

## Commands

| Command | Use |
|---|---|
| `npm run dev` | Run the site locally. In a site folder, each script runs `driftless-docs <command>`. |
| `npm run build` | Build the static site into `dist/` |
| `npm run diagrams` | Export `docs/diagrams/*.drawio` to theme-aware SVG. Needs the draw.io desktop app. |
| `npm run screenshots` | Capture product images from a running copy of the product |
| `npm run clips` | Record short clips. Add `-- --gif` for GIFs. Needs `ffmpeg`. |
| `npm run prose -- <file>` | Check the writing style. Needs Python 3. |
| `npm run check:sources` | Check the source map against the product repo |
| `npm run check:drift` | List pages whose product files changed |
| `npm run check:diagrams -- --base <ref>` | Check the changed diagrams: not regenerated, and exported again |

## Where things are

| Path | What it holds |
|---|---|
| `driftless.config.ts` | Site, theme, versions, Ask, product repo, capture and diagram settings |
| `docs/nav.ts` | Tabs, groups and pages |
| `docs/pages/` | Page content (`.mdx`) |
| `docs/diagrams/` | `.drawio` sources and exported `.svg` |
| `docs/source-map.json` | The product files behind each page |
| `plugin/` | The agent skills, with Claude Code and Codex plugin manifests |
| `AGENTS.md` | Instructions for any coding agent |
| `templates/github/` | Workflows to copy: `docs-check.yml` for in-app sites, `docs-impact.yml` and `drift.yml` for separate ones |
| `bin/driftless-docs.mjs` | The `driftless-docs` command: `init`, and the commands above for a site folder |
| `src/` | Framework code |

## Deploy

Any static host works: Cloudflare, Netlify, Vercel, Azure Static Web Apps, or GitHub Pages with a custom domain. Run `npm run build` and publish `dist/`. For an in-app site, set the host's root directory to the site folder, such as `docs-site`. For internal docs, the `Dockerfile` serves the site from a small nginx container behind your own sign-in.

## Limits

- The drift check compares file paths. A changed file means that a page *can* be out of date. It does not prove that the page is wrong.
- The pull request workflow is in beta.
- Diagram export needs the draw.io desktop app. Clips need `ffmpeg`. The prose checker needs Python 3.

## FAQ

<details>
<summary><b>Do I need Claude Code?</b></summary>

No. The skills are plain Markdown. Claude Code and Codex install them as a plugin. Other agents read `AGENTS.md`. The site, the drift checks and the workflows run without any agent.
</details>

<details>
<summary><b>Does the agent change my docs without review?</b></summary>

No. Every change goes through a docs pull request that a person reviews and merges.
</details>

<details>
<summary><b>Is there a hosted version?</b></summary>

No. Driftless is static files and scripts that you run and host yourself.
</details>

<details>
<summary><b>How do I get framework updates?</b></summary>

If `init` created your site, run `npm update driftless-docs`. The package installs from this repo's release tags. If you made your repo from the template, compare it with this repo and take the changes you want.
</details>

## Contributing

Bug reports, ideas and pull requests are welcome. Open an issue first for a large change. Run `npm run build` and `npm run test:site` before you open a pull request.

## Acknowledgements

- [drawio-design](https://github.com/MitchStares/drawio-design) draws the diagrams. It is a port of [diagram-design](https://github.com/cathrynlavery/diagram-design) by Cathryn Lavery.
- [ste80-humanizer](https://github.com/driftlessdocs/ste80-humanizer) by Dodaios checks the writing. The original repo is no longer online, so Driftless keeps a copy. Its pattern catalogue is adapted from [humanizer](https://github.com/blader/humanizer) by Siqi Chen.
- Built on [Astro](https://astro.build), with [Lucide](https://lucide.dev) icons and optional [Geist](https://vercel.com/font) fonts.

Third-party licences are in [NOTICE.md](NOTICE.md).

## Licence

[MIT](LICENSE). Driftless started as the docs system for Flight Path.
