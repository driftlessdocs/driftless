# Driftless

Docs that stay in step with your product.

Driftless is a static docs site with a set of agent skills. The skills write pages from your code, update them from each pull request, draw editable diagrams, and capture screenshots and short clips. A weekly check finds pages that went out of date.

Use it for a side project, an internal enterprise app, or a customer-facing SaaS product.

## What you get

- **A fast static site.** Astro and MDX. Tabs, sidebar, search, light and dark themes, API reference pages, versions, and copy-as-Markdown on every page.
- **AI-ready output.** `llms.txt`, a plain Markdown copy of every page, and an Ask panel that you can connect to a model.
- **Pages linked to code.** `docs/source-map.json` ties each page to the product files it describes. Each page records the product commit it was checked against.
- **Drift checks.** A GitHub Action lists pages whose product files changed, in one "Docs drift" issue.
- **Repeatable images.** Screenshots and clips are defined in config and captured with Playwright, in light and dark.
- **Editable diagrams.** draw.io files that follow the site theme, drawn with the [drawio-design](https://github.com/MitchStares/drawio-design) skill.
- **Agent skills.** A Claude Code plugin with `driftless-init`, `docs-update`, `docs-diagram`, `docs-capture` and `ste80-humanizer`.

## Start

```bash
git clone https://github.com/MitchStares/driftless my-docs
cd my-docs
rm -rf .git && git init
npm install
npm run dev      # http://127.0.0.1:4322
```

Then open **Using Driftless** in the site, or install the plugin and run `/driftless-init` from Claude Code:

```text
/plugin marketplace add MitchStares/driftless
/plugin install driftless
```

## Where things are

| Path | What it holds |
|---|---|
| `driftless.config.ts` | Site, versions, Ask, product repo, capture and diagram settings |
| `docs/nav.ts` | Tabs, groups and pages |
| `docs/pages/` | Page content (`.mdx`) |
| `docs/diagrams/` | `.drawio` sources and exported `.svg` |
| `docs/source-map.json` | The product files behind each page |
| `public/` | Logo, product images and clips |
| `src/` | Framework code |
| `plugin/` | The Claude Code plugin and its skills |
| `STYLE-GUIDE.md` | Writing rules and page types |

## Commands

| Command | Use |
|---|---|
| `npm run dev` | Run the site locally. |
| `npm run build` | Build the static site into `dist/`. |
| `npm run diagrams` | Export `docs/diagrams/*.drawio` to theme-aware SVG. Needs the draw.io desktop app. |
| `npm run screenshots` | Capture product images. Needs a running copy of the product. |
| `npm run clips` | Record short clips. Add `-- --gif` for GIFs. Needs `ffmpeg`. |
| `npm run prose -- <file>` | Check the writing style. Needs Python 3. |
| `npm run check:sources` | Check the source map against the product repo. |
| `npm run check:drift` | List pages whose product files changed. Add `-- --issue` to update the GitHub issue. |

## Deploy

Any static host works: Cloudflare Pages, Netlify, Vercel, Azure Static Web Apps, or GitHub Pages with a custom domain. Build with `npm run build` and publish `dist/`. Serve the site from the root of a domain or subdomain.

## Licence

MIT. See [LICENSE](LICENSE). The bundled `ste80-humanizer` skill and the Geist fonts have their own licences. See [NOTICE.md](NOTICE.md).
