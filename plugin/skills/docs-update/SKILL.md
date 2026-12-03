---
name: docs-update
description: Keep a Driftless docs site in step with product changes. Use when a product pull request is ready or changes, when one has merged and its docs must be finished, or for the weekly docs sweep. Triggers include "/docs-update", "update the docs for this PR", "does this need docs", "finish the docs PR" and "docs sweep".
---

# Docs update

Keep this quick. One product change needs one small docs change, or a clear "not needed".

## Find the two repos

- **Docs repo:** the repo with `driftless.config.ts` at its root. If the current repo is not it, read `.driftless.json` at the product repo root (`{ "docsPath": "../my-docs" }`). If neither exists, ask the user for the path once, and offer to save it in `.driftless.json`.
- **Product repo:** `product.repo` (GitHub name) and `product.path` (local checkout) in `driftless.config.ts`.

## Rules for every mode

- Do not change, stash or check out anything in the product checkout. It can hold unrelated work. Read with `gh pr diff`, `git show` and `git archive`.
- Do the docs work in a new git worktree of the docs repo, so that other docs work stays untouched.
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

If no number is given, use the open product pull request for the current branch.

## Draft

1. Read the title, body and diff of the product pull request.
2. Find affected pages. Match the changed files against `sources` in `docs/source-map.json`. Then read the diff for changes that the map cannot show: new features, renamed labels, changed defaults, new settings, new API behaviour and new limits.
3. Decide:
   - Docs are not needed for internal changes with no effect that a user, operator or API client can see.
   - Docs are needed for anything else. If unsure, draft the change.
4. If docs are not needed and you may edit the product pull request, set this line in its body, then stop:
   `Docs: not needed (<short reason>)`
5. If docs are needed:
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

1. Confirm that the product pull request has merged. If it was closed without a merge, close the docs pull request and stop.
2. Set `verified.commit` on each changed page to the short merge commit. Keep the method honest.
3. Run `npm run build`.
4. Mark the docs pull request ready. Merge it only if the user asked for that.

## Sweep

1. In the docs repo, run `npm run check:drift`. It compares each page's `verified.commit` with `product.ref`.
2. For each listed page, read the source diff from its `verified` commit to `product.ref`.
3. Fix pages that are wrong. If a page is still right, change only its `verified.commit`.
4. If listed pages have screenshots or clips, start the product at `product.ref` from a clean export, then use the `docs-capture` skill. If the app does not start, say so and leave the images unchanged.
5. Open one docs pull request named `Docs sweep <date>`. Say what was checked and what was not.
