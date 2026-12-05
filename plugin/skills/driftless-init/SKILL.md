---
name: driftless-init
description: Set up a Driftless docs site for an existing application. Reads the app's codebase, proposes the page structure, fills in driftless.config.ts, docs/nav.ts and docs/source-map.json, and drafts the first pages. Use when someone has cloned Driftless and wants docs for their app, or asks to "document this app", "set up docs for this repo" or "/driftless-init".
---

# Set up Driftless for an app

The goal: a docs site whose structure matches what the app really does, with every page linked to the product files it describes.

## Before you start

You need two folders:

- **Docs repo:** a clone of Driftless (it has `driftless.config.ts`). If there is none, ask where to create one, then clone `https://github.com/MitchStares/driftless` there and remove its `.git` folder to start fresh history.
- **Product repo:** the app to document. Read it only. Do not change anything in it unless the user asks.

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

1. `driftless.config.ts`: set `site`, `product` (repo, local path, ref), `docsRepo`, and `capture.views` and `capture.clips` for the screens you chose.
2. `docs/nav.ts`: replace the example tabs.
3. `docs/source-map.json`: one entry per page, with `type`, `sources` and `visuals`.
4. Delete example pages in `docs/pages` that are no longer in the nav.
5. Edit the product words table in `STYLE-GUIDE.md` with the product's own terms.
6. Replace `README.md`. The template README describes Driftless, not these docs. Write a short README: what the docs cover, how to run them (`npm install`, `npm run dev`), where they deploy, and that they are built with Driftless.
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
- How to install the drift check (`.github/workflows/drift.yml`, plus `PRODUCT_REPO_TOKEN` for a private product repo).
- That `/docs-update` keeps the docs current from each product pull request.
