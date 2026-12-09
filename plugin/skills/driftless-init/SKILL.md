---
name: driftless-init
description: Set up a Driftless docs site for an existing application, either in a folder of the app repo or in a separate docs repo. Reads the app's codebase, proposes the page structure, fills in driftless.config.ts, docs/nav.ts and docs/source-map.json, and drafts the first pages. Use when someone wants docs for their app, or asks to "document this app", "set up docs for this repo", "set up Driftless" or "/driftless-init".
---

# Set up Driftless for an app

The goal: a docs site whose structure matches what the app really does, with every page linked to the product files it describes.

## Before you start: choose the layout

A Driftless site is a folder with `driftless.config.ts`. It can live in one of two places. Ask the user once, and recommend in-app unless one of the reasons for a separate repo applies.

| Layout | Where the site folder goes | Choose it when |
|---|---|---|
| **In-app** (recommended) | A folder in the app repo: `apps/docs` if the repo has an `apps/` folder, otherwise `docs-site` | The user owns the app and builds it with a coding agent. Docs change in the same pull request as the code. |
| **Separate** | Its own repo, usually beside the app: `../<app>-docs` | The app is someone else's open-source project, another team owns the docs, or one site covers several products. |

Create the site folder with the `driftless-docs` package, which installs from the Driftless GitHub repo. It detects the layout from git, so the command is the same for both:

```bash
npx github:driftlessdocs/driftless init docs-site      # in-app: run in the app repo
npx github:driftlessdocs/driftless init ../my-app-docs # separate: then run git init in the new folder
```

In-app, `init` sets `product.path` to the repo root and writes `.driftless.json` at the repo root, so other agents find the docs. Then run `npm install` in the site folder.

- **Product code:** read it only. In-app, write only inside the site folder, `.driftless.json` and `.github/workflows/docs-check.yml`. Change nothing else in the app unless the user asks.

## 1. Learn the product

Read, in this order, and stop when you can describe the product:

1. README, any `docs/` folder, and the package or project manifest.
2. Routes and pages of the UI (for example `app/`, `pages/`, `src/routes/`). These become how-to pages.
3. Public API: route handlers, OpenAPI or Swagger files. These become API reference pages.
4. Configuration: environment variables, settings files, Docker and deployment files. These become reference and hosting pages.
5. Integrations: connectors, webhooks, SDK clients. These become integration pages.

Write down who uses the product: end users, operators, developers or all three.

## 2. Propose the structure

Present a short plan to the user before you write files:

- Tabs (usually Documentation, and API reference if there is a public API).
- Groups and pages, each with a page type: concept, how-to, integration or reference (see `STYLE-GUIDE.md`).
- For each page, the product files that decide what is true.
- The diagrams that would help, at most one per page.
- The screens worth a screenshot, and one or two flows worth a short clip.

Keep the first version small: about 8 to 20 pages. Pages can be added later.

## 3. Write the config

After the user agrees:

1. `driftless.config.ts`: set `site`, `product` (repo, local path, ref), `docsRepo`, and `capture.views` and `capture.clips` for the screens you chose. In-app, `product.path` is already set, and `docsRepo` is the app repo. Each page has an "Edit this page" link to its file on GitHub, in `docsRepo` on branch `main`. If the default branch has another name, set `editLink: { branch }`. If the user does not want the link, set `editLink: false`.
2. `docs/nav.ts`: replace the example tabs.
3. `docs/source-map.json`: one entry per page, with `type`, `sources` and `visuals`.
4. Delete example pages in `docs/pages` that are no longer in the nav.
5. Edit the product words table in `STYLE-GUIDE.md` with the product's own terms.
6. Separate layout: write a short `README.md` for the docs repo. Say what the docs cover, how to run them (`npm install`, `npm run dev`), where they deploy, and that Driftless builds them. If the repo has `.github/readme/` (images for the Driftless README), delete it. In-app: do not change the app's README. Add one line that links the docs folder, only if the user agrees.
7. Run `npm run check:sources`. Fix every problem it lists.

## 4. Draft the first pages

Write the introduction and the quickstart first. Then write the other pages in nav order, or as many as the user asks for.

- Follow the page type headings in `STYLE-GUIDE.md`.
- Check each fact against the product code. Record it in `verified` front matter with the product commit and an honest method.
- Use the `docs-diagram` skill for diagrams and the `docs-capture` skill for screenshots and clips.
- Run `npm run prose -- <file>` on each page, then `npm run build`.

## 5. Hand over

Tell the user:

- What you wrote, and which pages are still "Not written yet".
- How to install the checks:
  - In-app: copy `node_modules/driftless-docs/templates/github/docs-check.yml` to the app's `.github/workflows/`, and set `SITE_DIR`. It checks each pull request, attaches the built site, and runs the weekly drift check.
  - Separate: copy `docs-impact.yml` from the same folder to the app repo, and `drift.yml` to the docs repo. `drift.yml` builds each docs pull request and attaches the built site. A private product repo needs `PRODUCT_REPO_TOKEN`, and a private docs repo needs `DOCS_REPO_TOKEN`.
  - Both checks are advisory at first. Set `REQUIRE_DOCS` to `'true'` only after a few pull requests show that the source map flags the right pages.
- How to deploy: the site is static files in `dist/`. On any host, set the build command to `npm run build`, the output folder to `dist`, and the root directory to the site folder.
- That `/docs-update` keeps the docs current. In-app, the agent runs it before it opens each feature pull request, so the docs change goes in the same pull request.
