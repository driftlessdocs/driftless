---
name: docs-update
description: Keep a Driftless docs site in step with product changes. Use when a feature is built and about to get a pull request, when a product pull request is ready or changes, when one has merged and its docs must be finished, or for the weekly docs sweep. Triggers include "/docs-update", "update the docs for this PR", "does this need docs", "finish the docs PR" and "docs sweep".
---

# Docs update

Keep this quick. One product change needs one small docs change, or a clear "not needed".

Run it in the session that built the feature, before you open the product pull request. You already know what the change does, and the reviewers then get the code and the docs together.

## Find the site and the layout

- **Site folder:** the folder with `driftless.config.ts`. From the app repo, read `.driftless.json` at its root (`{ "docsPath": "docs-site" }` or `{ "docsPath": "../my-docs" }`). If there is neither, ask the user for the path once, and offer to save it in `.driftless.json`.
- **Product:** `product.repo` (GitHub name) and `product.path` (local checkout, relative to the site folder) in `driftless.config.ts`.
- **Layout:** if the site folder and `product.path` are in the same git repo, the layout is **in-app**. Otherwise it is **separate**. `npm run check:drift -- --json` prints it as `layout`.

| | In-app | Separate |
|---|---|---|
| Where the docs change goes | The same branch and pull request as the code | A linked draft pull request in the docs repo, on branch `docs/<product repo name>/<product branch>` |
| Finish mode | Not needed: the merge covers both | Needed after the product merge |
| `verified.commit` | Not needed: the commit that changes a page counts as its check | Required |

## Rules for every mode

- Separate layout: do not change, stash or check out anything in the product checkout. It can hold unrelated work. Read with `gh pr diff`, `git show` and `git archive`. Do the docs work in a new git worktree of the docs repo, so that other docs work stays untouched.
- In-app layout: work on the current feature branch, and change only files in the site folder (and `.driftless.json`). Commit the docs change last, after the code commits, so that a rebase merge keeps the page current.
- Follow the docs repo's `STYLE-GUIDE.md`, and write with the `ste80-humanizer` skill.
- The product code decides what is true. Document only what the pull request really does.
- Never put customer data, real names, keys or internal hostnames in the docs.
- If you cannot tie a statement to the code or the pull request, do not guess. Do not leave it out silently either. Wrap it in `<Confirm reason="<what to check>">…</Confirm>`. The site highlights it, and `npm run check:drift` lists every page that still has one. A reviewer checks the statement and removes the marker.
- Do not merge a product pull request.
- If `product.repo` belongs to someone else (an upstream open-source project), never comment on, label or edit its pull requests. Link them from the docs pull request only.

## Choose the mode

| Request | Mode |
|---|---|
| `/docs-update` or `/docs-update <PR>` | Draft |
| `/docs-update finish <PR>`, or the product pull request has merged | Finish |
| `/docs-update sweep` | Sweep |

If no number is given, use the open product pull request for the current branch. In the feature session, the pull request usually does not exist yet. Then use the branch diff against the base branch (`git diff <base>...HEAD`).

## Draft

1. Read the title, body and diff of the product pull request, or the branch diff if it is not open yet.
2. Find affected pages. Match the changed files against `sources` in `docs/source-map.json`. Then read the diff for changes that the map cannot show: new features, renamed labels, changed defaults, new settings, new API behaviour and new limits.
3. Decide:
   - Docs are not needed for internal changes with no effect that a user, operator or API client can see.
   - Docs are needed for anything else. If unsure, draft the change.
4. If docs are not needed and you may edit the product pull request, set this line in its body, then stop:
   `Docs: not needed (<short reason>)`
   The docs checks read this line. If the pull request is not open yet, add the line when you open it, or tell the person who opens it.
5. If docs are needed, in-app:
   1. Edit the pages in the site folder on the current branch. Follow steps 3 to 6 of the separate list below.
   2. Commit the docs change in its own commit, after the code. Do not set `verified.commit`. If you run Draft again on the same branch, add a new docs commit at the end, so that the docs stay last.
   3. If you open the pull request, add a "Docs" section to its body that lists the pages you changed.
   4. Do not run Finish later. The merge covers code and docs together.
6. If docs are needed, separate:
   1. Find or create the docs branch. Its name is `docs/<product repo name>/<product branch>`, so it exists before the product pull request does. Look for an open docs pull request with that head: `gh pr list -R <docs repo> --head <branch> --state open`. Older docs pull requests use `product/pr-<number>`. Update those in place.
   2. If the branch exists, check who committed last. Every commit you make carries the trailer `Docs-update: <product repo>@<product branch>`. If the tip commit of the branch has no such trailer, a person changed the branch after you. Stop. Comment on the docs pull request with what you would change, and tell the user. Never force-push, and never rewrite commits on the branch.
   3. Change only what the product change affects. Add a page only for a new feature, and add it to `docs/nav.ts` and `docs/source-map.json`.
   4. Add new product source files to `sources` in the source map.
   5. If a flow changed, update its diagram with the `docs-diagram` skill. If a changed screen has a screenshot or clip and the app runs on this computer, recapture it with the `docs-capture` skill. Otherwise, list the affected images and clips in the docs pull request.
   6. Run `npm run prose -- <changed files>` and `npm run build`. Read the changed pages once more.
   7. Commit with the `Docs-update:` trailer. Push without force.
   8. Open or update a draft docs pull request. Its "Product change" section names the product repo and branch, and links the product pull request when it exists. List any `<Confirm>` markers in a "Needs confirmation" section.
   9. Link the product pull request to the docs pull request:
      - If you open the product pull request, put this line in its body: `Docs: <docs repo>#<number>`. Then add the product pull request link to the docs pull request.
      - If the product pull request is already open and you may edit it, set the line now.
      - Otherwise, tell the person who opens it to add the line.

Replace an existing `Docs:` line. Keep the rest of the body unchanged.

## Finish

Separate layout only. In-app, there is nothing to finish.

1. Find the docs pull request from the `Docs:` line in the product pull request body. If there is none, look for the branch `docs/<product repo name>/<product branch>`, then `product/pr-<number>`.
2. Confirm that the product pull request has merged. If it was closed without a merge, close the docs pull request and stop.
3. Read the branch tip as in Draft step 6.2. Here a person's commits do not stop you: keep them, and add your commit after them.
4. Set `verified.commit` on each changed page to the short merge commit. Keep the method honest.
5. Run `npm run build`. Commit with the `Docs-update:` trailer, and push without force.
6. If a changed page still has a `<Confirm>` marker, leave the pull request in draft and list the markers for the user. Otherwise, mark it ready. Merge it only if the user asked for that.

## Sweep

1. In the site folder, run `npm run check:drift`. It compares each page with `product.ref`: separate sites from the page's `verified.commit`, in-app sites from the last commit that changed the page.
2. For each listed page, read the source diff from its `verified` commit to `product.ref`.
3. Fix pages that are wrong. If a page is still right, change only its `verified.commit` (in-app: set `verified.commit` to the current commit, so the check counts it as checked).
4. If listed pages have screenshots or clips, start the product at `product.ref` from a clean export, then use the `docs-capture` skill. If the app does not start, say so and leave the images unchanged.
5. Mark any statement that you cannot check with `<Confirm>`.
6. Open one docs pull request named `Docs sweep <date>`. Say what was checked and what was not.
