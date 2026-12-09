# Driftless

This repo is a Driftless docs site: Astro and MDX, built to static files. These instructions are for any coding agent.

- Settings: `driftless.config.ts`. Structure: `docs/nav.ts`. Content: `docs/pages/<slug>.mdx`.
- Framework code is in `src/`, `scripts/` and `bin/`. Change it only for framework work, not for content. This repo is also the `driftless-docs` package, which sites install from its GitHub release tags.
- A site can live in this repo, in a folder of an app repo (in-app), or in a repo of its own (separate). `npx github:driftlessdocs/driftless init <folder>` creates one, and the tools detect the layout from git.
- Follow `STYLE-GUIDE.md` for every page. Write with the `ste80-humanizer` skill and run `npm run prose -- <file>`.
- A new page needs a nav entry, a source-map entry and an `.mdx` file. A content file with no nav entry stops the build.
- Run `npm run build` before you report that a change is complete.

## Skills

The skills are plain Markdown in `plugin/skills/<name>/SKILL.md`. If your agent did not load them as a plugin, read the skill file before you start the task.

| Task | Skill |
|---|---|
| Set up docs for an app, or draft the first pages | `plugin/skills/driftless-init/SKILL.md` |
| Docs for a product pull request, finish them after the merge, or the weekly sweep | `plugin/skills/docs-update/SKILL.md` |
| Create or change a diagram | `plugin/skills/docs-diagram/SKILL.md` (needs the drawio-design skill) |
| Screenshots and clips | `plugin/skills/docs-capture/SKILL.md` |

When a skill names a command such as `/docs-update sweep`, read it as the task "run docs-update in sweep mode".

## Checks

- `npm run check:sources`: every page has a source-map entry, and every source file exists.
- `npm run check:drift`: pages whose product sources changed after the last check of the page. Separate sites use the page's `verified` commit. In-app sites use the last commit that changed the page. It also lists pages with a `<Confirm>` marker.
- `npm run check:diagrams -- --base <ref>`: fails if a changed diagram looks regenerated, or its `.svg` export is out of date.
- `npm run test:layouts`: both layouts end to end, in temporary git repos. Add `-- --pack` to build from the packed package too.
- `npm run upstream:check`: upstream skill pins and the diagram palette.
