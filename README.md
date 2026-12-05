# Driftless

Your code changes. Your docs should change with it.

Driftless is an open-source, self-hosted docs framework for teams that build with coding agents. It is a static docs site and a set of agent skills. The skills write pages from your code, update them from each pull request, keep your draw.io architecture diagrams current, and capture screenshots and short clips. Scripts that do not use AI find the pages that a change can make out of date.

Use it for a side project, an internal enterprise app, or a customer-facing SaaS product.

## Why Driftless

- **Diagrams that stay true to the code.** Architecture diagrams are editable draw.io files, not images. When the infrastructure changes, the agent edits the diagram in place and keeps your manual edits. Exports follow the site's light and dark themes. Drawn with [drawio-design](https://github.com/MitchStares/drawio-design).
- **Pages linked to code.** `docs/source-map.json` ties each page to the product files it describes. Each page records the product commit it was checked against.
- **Drift checks.** A check lists the pages that each product pull request affects, and a weekly workflow keeps one "Docs drift" issue up to date. Both are advisory by default.
- **Your agent, your hosting.** The skills run in Claude Code, Codex, or any agent that reads `AGENTS.md`. The site is static files on any host, or a small container behind your own sign-in.
- **No telemetry.** No install ping, no analytics, no hosted service. See [PRIVACY.md](PRIVACY.md).

## What you get

- **A fast static site.** Astro and MDX. Tabs, sidebar, search, light and dark themes, system fonts by default, API reference pages, versions, and copy-as-Markdown on every page.
- **Output for AI tools.** `llms.txt`, `llms-full.txt`, a plain Markdown copy of every page, and an Ask panel that you can connect to a model.
- **Repeatable images.** Screenshots and clips are defined in config and captured with Playwright, in light and dark, from seeded demo data.
- **Agent skills.** `driftless-init`, `docs-update`, `docs-diagram` and `docs-capture`, plus `ste80-humanizer` for plain-English writing.

## Start

```bash
git clone https://github.com/MitchStares/driftless my-docs
cd my-docs
rm -rf .git && git init
npm install
npm run dev      # http://127.0.0.1:4322
```

Then install the skills and run `driftless-init` in your agent.

**Claude Code:**

```text
/plugin marketplace add MitchStares/driftless
/plugin install driftless@driftless
```

This also installs the drawio-design and ste80-humanizer plugins. Plugin auto-update is off for community marketplaces. Turn it on in `/plugin` → **Marketplaces**, or update with `claude plugin update driftless@driftless`.

**Codex:**

```bash
codex plugin marketplace add MitchStares/driftless
codex plugin add driftless@driftless
codex plugin marketplace add MitchStares/drawio-design
codex plugin add drawio-design@mitchstares-skills
```

**Other agents:** `AGENTS.md` tells the agent which skill file in `plugin/skills` to read for each task.

The full guide is at [driftlessdocs.dev](https://driftlessdocs.dev). That site is built with Driftless, in its own repo: [driftless-site](https://github.com/MitchStares/driftless-site).

## Limits

- The drift check compares file paths. A changed source file means a page *can* be out of date. It does not prove the page is wrong, and it cannot find a wrong page whose sources did not change.
- Checks are advisory. The pull request check can block a merge, but only if you turn that on.
- The pull request workflow (`templates/github/docs-impact.yml`) is in beta.
- Diagram export needs the draw.io desktop app. Clips need `ffmpeg`. The prose checker needs Python 3.
- The docs and the product live in separate repos. One repo for both is not supported yet.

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
| `plugin/` | The agent skills, with Claude Code and Codex plugin manifests |
| `AGENTS.md` | Instructions for any coding agent |
| `templates/github/` | Workflows to copy into the product repo |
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
| `npm run check:drift` | List pages whose product files changed. Add `-- --issue` to update the GitHub issue, `-- --json` for JSON, or `-- --fail` to exit non-zero. Set `PRODUCT_BASE` to check one change. |

## Example

[Open WebUI example](https://github.com/MitchStares/driftless-site/tree/main/examples/open-webui): unofficial docs for Open WebUI, with a demo stack that makes every screenshot repeatable. It lives in the driftless-site repo, so this template stays small.

## Deploy

Any static host works: Cloudflare Pages, Netlify, Vercel, Azure Static Web Apps, or GitHub Pages with a custom domain. Build with `npm run build` and publish `dist/`. Serve the site from the root of a domain or subdomain.

## Privacy

Driftless sends nothing to us or to anyone else. Astro's own telemetry and update check are off. [PRIVACY.md](PRIVACY.md) lists every network call that a script or workflow can make.

## Licence

MIT. See [LICENSE](LICENSE). The vendored `ste80-humanizer` checker and the optional Geist fonts have their own licences. See [NOTICE.md](NOTICE.md).

## Upstream plugins

Driftless does not copy the drawio-design and ste80-humanizer skills. The marketplace lists them from their own repos, pinned to a tested version in `upstream.json`, and the driftless plugin depends on them. One install gets all three.

Driftless copies only the prose checker (`vendor/ste80-humanizer/ste_check.py`), so that `npm run prose` and CI work without an agent.

A weekly workflow (`.github/workflows/upstream-sync.yml`) moves the pins to the latest upstream versions, refreshes the checker, builds the site and opens one "Upstream sync" pull request. Run it by hand with `npm run upstream:sync`. `npm run upstream:check` also checks that the diagram palette covers drawio-design's colours.
