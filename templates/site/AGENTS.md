# Docs site

This folder is a Driftless docs site: Astro and MDX, built to static files with the `driftless-docs` package. These instructions are for any coding agent.

- Settings: `driftless.config.ts`. Structure: `docs/nav.ts`. Content: `docs/pages/<slug>.mdx`. Product files behind each page: `docs/source-map.json`.
- The framework is in `node_modules/driftless-docs`. Do not edit it. Upgrade it with `npm update driftless-docs`.
- Follow `STYLE-GUIDE.md` for every page, and run `npm run prose -- <file>`.
- A new page needs a nav entry, a source-map entry and an `.mdx` file.
- Run `npm run check:sources` and `npm run build` before you report that a change is complete.
- When a product change affects a page, use the `docs-update` skill. If the skills are not installed as a plugin, read them in `node_modules/driftless-docs/plugin/skills/<name>/SKILL.md`.
