---
name: docs-update
description: Keep a Driftless docs site in step with product changes. Use when a product pull request is ready or changes, when one has merged and its docs must be finished, or for the weekly docs sweep. Triggers include "/docs-update", "update the docs for this PR", "does this need docs", "finish the docs PR" and "docs sweep".
---

# Docs update

Keep this quick. One product change needs one small docs change, or a clear "not needed".

## Find the site and the layout

- **Site folder:** the folder with `driftless.config.ts`. From the app repo, read `.driftless.json` at its root (`{ "docsPath": "docs-site" }` or `{ "docsPath": "../my-docs" }`). If there is neither, ask the user for the path once, and offer to save it in `.driftless.json`.
- **Product:** `product.repo` (GitHub name) and `product.path` (local checkout, relative to the site folder) in `driftless.config.ts`.
- **Layout:** if the site folder and `product.path` are in the same git repo, the layout is **in-app**. Otherwise it is **separate**. `npm run check:drift -- --json` prints it as `layout`.

| | In-app | Separate |
|---|---|---|
| Where the docs change goes | The same branch and pull request as the code | A linked pull request in the docs repo |
| Finish mode | Not needed: the merge covers both | Needed after the product merge |
| `verified.commit` | Not needed: the commit that changes a page counts as its check | Required |

## Rules for every mode

- Separate layout: do not change, stash or check out anything in the product checkout. It can hold unrelated work. Read with `gh pr diff`, `git show` and `git archive`. Do the docs work in a new git worktree of the docs repo, so that other docs work stays untouched.
- In-app layout: work on the current feature branch, and change only files in the site folder (and `.driftless.json`). Commit the docs change last, after the code commits, so that a rebase merge keeps the page current.
- Follow the docs repo's `STYLE-GUIDE.md`, and write with the `ste80-humanizer` skill.
- The product code decides what is true. Document only what the pull request really does.
- Never put customer data, real names, keys or internal hostnames in the docs.
- Do not merge a product pull request.
- If `product.repo` belongs to someone else (an upstream open-source project), never comment on, label or edit its pull requests. Link them from the docs pull request only.

## Choose the mode

| Request | Mode |
|---|---|
| `/docs-update` or `/docs-update <PR>` | Draft |
| `/docs-update finish <PR>`, or the product pull request has merged | Finish |
| `/docs-update sweep` | Sweep |

If no number is given, use the open product pull request for the current branch. In-app, the pull request may not exist yet: use the branch diff against the base branch instead (`git diff <base>...HEAD`).

## Draft

1. Read the title, body and diff of the product pull request.
2. Find affected pages. Match the changed files against `sources` in `docs/source-map.json`. Then read the diff for changes that the map cannot show: new features, renamed labels, changed defaults, new settings, new API behaviour and new limits.
3. Decide:
   - Docs are not needed for internal changes with no effect that a user, operator or API client can see.
   - Docs are needed for anything else. If unsure, draft the change.
4. If docs are not needed and you may edit the product pull request, set this line in its body, then stop:
   `Docs: not needed (<short reason>)`
   In-app, the docs check reads this line. If the pull request is not open yet, tell the agent or person who opens it to add the line.
5. If docs are needed, in-app:
   1. Edit the pages in the site folder on the current branch. Follow steps 2 to 5 of the separate list below. One difference: if a changed screen has a screenshot or clip, and the app runs on this computer, recapture it now with the `docs-capture` skill.
   2. Commit the docs change in its own commit, after the code. Do not set `verified.commit`.
   3. If you open the pull request, add a "Docs" section to its body that lists the pages you changed.
   4. Do not run Finish later. The merge covers code and docs together.
6. If docs are needed, separate:
   1. Use branch `product/pr-<number>` in the docs repo. If it exists, update it.
   2. Change only what the pull request affects. Add a page only for a new feature, and add it to `docs/nav.ts` and `docs/source-map.json`.
   3. Add new product source files to `sources` in the source map.
   4. If a flow changed, update its diagram with the `docs-diagram` skill. Do not recapture screenshots here. List affected images and clips in the docs pull request.
   5. Run `npm run prose -- <changed files>` and `npm run build`. Read the changed pages once more.
   6. Open or update a draft docs pull request. Its "Product change" section links the product pull request.
   7. If you may edit the product pull request, set this line in its body:
      `Docs: <docs repo>#<number>`

Replace an existing `Docs:` line. Keep the rest of the body unchanged.

## Finish

Separate layout only. In-app, there is nothing to finish.

1. Confirm that the product pull request has merged. If it was closed without a merge, close the docs pull request and stop.
2. Set `verified.commit` on each changed page to the short merge commit. Keep the method honest.
3. Run `npm run build`.
4. Mark the docs pull request ready. Merge it only if the user asked for that.

## Sweep

1. In the site folder, run `npm run check:drift`. It compares each page with `product.ref`: separate sites from the page's `verified.commit`, in-app sites from the last commit that changed the page.
2. For each listed page, read the source diff from its `verified` commit to `product.ref`.
3. Fix pages that are wrong. If a page is still right, change only its `verified.commit` (in-app: set `verified.commit` to the current commit, so the check counts it as checked).
4. If listed pages have screenshots or clips, start the product at `product.ref` from a clean export, then use the `docs-capture` skill. If the app does not start, say so and leave the images unchanged.
5. Open one docs pull request named `Docs sweep <date>`. Say what was checked and what was not.
