# Privacy

Driftless collects no data about you, your site or your readers. It has no telemetry, no install ping, no usage analytics and no hosted service. It has no opt-in telemetry setting, and we do not plan one.

This file lists every network call that Driftless can make, so you can check this claim. It was last reviewed for Driftless 0.1.0 with Astro 7.4.

## The published site

The built site loads nothing from other hosts. Icons, scripts, styles and the search index are all files on your own host. The default theme uses each reader's system fonts. If you choose `theme.fonts: 'geist'` or your own fonts, your site serves those files too.

| Call | When | Where it goes |
|---|---|---|
| The search index and the Markdown copy of a page | A reader searches, or copies a page | Your own site |
| Ask | Only if you set `ask.endpoint` in `driftless.config.ts` | The endpoint that you set |

The footer has a "Built with Driftless" link to the GitHub repo. It is a plain link. The browser does not load it until a reader clicks it.

## Building and previewing

Astro, the site builder, sends anonymous usage data and checks npm for new versions by default. Driftless turns both off in `astro.config.mjs` (`ASTRO_TELEMETRY_DISABLED` and `ASTRO_DISABLE_UPDATE_CHECK`), so `npm run dev`, `npm run build` and `npm run preview` make no such calls.

`npm install` downloads packages from the npm registry, like any Node project.

## Scripts and workflows that you run

These make network calls only when you run them, and only to services that you configure.

| Script or workflow | Calls |
|---|---|
| `npm run check:drift` | `git fetch` from the product repo. With `--issue`, the GitHub API through the `gh` CLI, to update one issue in your docs repo. |
| `npm run screenshots`, `npm run clips` | Your app at `capture.appUrl`. The script refuses a host other than `localhost` unless you set `CAPTURE_ALLOW_REMOTE=1`. Installing Playwright's browser downloads it once. |
| `npm run diagrams` | None. It runs the draw.io desktop app on your machine. The draw.io app can check for its own updates. That is outside Driftless. |
| `npm run upstream:check`, `npm run upstream:sync` | GitHub, to read the pinned upstream skill repos. |
| `.github/workflows/*.yml`, `templates/github/docs-impact.yml` | GitHub, with the token that you give the workflow. |

## Agent skills

The skills run inside your coding agent, such as Claude Code or Codex. They read and change files in your repos, and they can run `git` and `gh`. Your agent sends your prompts and the files it reads to its model provider. That is part of the agent you chose, not part of Driftless. Driftless adds no other service.

## Report a problem

If you find a network call that is not on this list, open an issue. We treat it as a bug.
