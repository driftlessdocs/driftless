# Driftless

This repo is a Driftless docs site: Astro and MDX, built to static files. These instructions are for any coding agent.

- Settings: `driftless.config.ts`. Structure: `docs/nav.ts`. Content: `docs/pages/<slug>.mdx`.
- Framework code is in `src/`. Change it only for framework work, not for content.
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
- `npm run check:drift`: pages whose product sources changed after their `verified` commit.
- `npm run upstream:check`: upstream skill pins and the diagram palette.
