# Driftless

This repo is a Driftless docs site: Astro and MDX, built to static files.

- Settings: `driftless.config.ts`. Structure: `docs/nav.ts`. Content: `docs/pages/<slug>.mdx`.
- Framework code is in `src/`. Change it only for framework work, not for content.
- Follow `STYLE-GUIDE.md` for every page. Write with the `ste80-humanizer` skill and run `npm run prose -- <file>`.
- A new page needs a nav entry, a source-map entry and an `.mdx` file. A content file with no nav entry stops the build.
- Diagrams: `docs-diagram` skill. Screenshots and clips: `docs-capture` skill. Product changes: `docs-update` skill. Skills are in `plugin/skills`.
- Run `npm run build` before you say a change is done.
