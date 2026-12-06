# Documentation style guide

Use this guide for every page on the docs site. The goal is simple: a reader finds the answer quickly and understands it on the first read.

## Reader

Write for two readers:

- The person who uses the product each day.
- The engineer who connects, hosts or extends the product.

Change these two lines to describe your readers. Do not assume that the reader knows the product's terms. Link a term the first time a page uses it.

## Writing rules

We write about 80% of the way to ASD-STE100. The `ste80-humanizer` skill is the reference for these rules. Use it on every new or changed page.

| Rule | Do this |
|---|---|
| One idea | Put one idea in each sentence. Put one action in each step. |
| Length | Keep instructions to about 20 words and descriptions to about 25. |
| Voice | Use active voice. Name who acts: the reader or the product. |
| Tense | Use present tense, the imperative or "will". |
| Conditions | Put the condition first: "If the test fails, check the role." |
| Verbs | Put the action in the verb: "decide", not "make a decision". |
| Words | Use plain common words. Use "use", not "utilize". |
| Terms | Use one term for one thing. Do not rotate synonyms. |
| Certainty | Use "can" and "must" for facts. Use "may" only for real uncertainty. |
| Punctuation | Do not use semicolons or dashes as sentence punctuation. |

### Remove AI writing habits

The skill lists these habits in full. It draws on Wikipedia's "Signs of AI writing". The most common ones are:

- Contrast for effect, such as "it is not X, it is Y".
- One-line closers and dramatic fragments.
- Groups of three that exist only for rhythm.
- Sales words, such as "seamless", "robust" and "powerful".
- Text about the page, such as "this section explains".
- A bold label at the start of every list item.

Run the checker on changed pages:

```bash
npm run prose -- docs/pages/get-started/quickstart.mdx
```

The checker only finds places to look at. A person or agent still reads the page.

## Product words

Replace this table with your product's own terms. One term for one thing makes the docs easier to search and to translate.

| Use | Meaning | Do not use |
|---|---|---|
| Your Product | The product | the platform, the tool |
| project | A container for the reader's work | workspace, space |
| item | One thing inside a project | record, entry |

Write interface labels in bold, with the exact words and capitals from the app. Use "select" for buttons, tabs and menu items. Use "enter" for text fields. Use "go to" for pages.

## Page types

Every page uses one of these types. `docs/source-map.json` sets the type of each page.

### Concept

Explains what something is and how it behaves.

1. Lead sentence: what it is and why the reader needs it.
2. A diagram or product image, if one makes the idea faster to understand.
3. Short sections, each with a heading that names its subject.
4. Links to the related how-to pages.

### How-to

Gets one job done.

1. Lead sentence: the result the reader gets.
2. "Before you start": the access and items that the reader needs.
3. Numbered steps, with one action in each step.
4. A way to confirm that it worked.
5. "If it does not work": the common failures and their fixes.
6. "Next steps": two links at most.

### Integration

Connects one platform. All integration pages use the same headings, in this order:

1. What the product reads or sends
2. How it works (a diagram)
3. Before you start
4. Connect the platform
5. What a run holds
6. Cost, if the connection adds cost
7. Limits
8. If it does not work

### Reference

Lists facts for lookup. Use tables and parameter lists. Keep explanation to a minimum, and link to a concept page for background.

## Visual rules

Use a visual when it saves the reader effort. Do not add one for decoration.

| The reader needs to | Use |
|---|---|
| Understand a flow, a boundary or a relationship | A diagram |
| Recognize a screen or find a control | A product image |
| Compare views of the same area | Tabs with one short sentence and one image each |
| Choose between options, or look up values | A table |
| Copy exact settings | A code block |
| Follow a sequence | Numbered steps |
| Avoid a mistake | A warning, before the step it protects |

Show code only when the reader must copy it: settings, commands, API calls and permissions.

### Diagrams

- Draw diagrams with the `docs-diagram` skill, which uses [drawio-design](https://github.com/MitchStares/drawio-design). The source is `docs/diagrams/<name>.drawio`. After a change, run `npm run diagrams`.
- To change a diagram, edit the `.drawio` file in draw.io or in place. Do not regenerate it over manual edits.
- One file serves light and dark. The export maps each colour in `diagrams.palette` (`driftless.config.ts`) to a `--d-*` token in `src/styles/tokens.css`.
- Make the canvas 560px wide, so text draws at about its real size in the page column.
- Set each text label to plain text, with HTML labels turned off. Use sentence case and plain words.
- Keep one idea in each diagram, and about 9 boxes at most.
- Flow goes left to right or top to bottom.
- Use the accent colour on one or two items at most: the item the diagram is about.
- Use a dashed outline for a boundary that the customer owns, and a dashed arrow for an optional or scheduled path.
- Run `check_drawio.py` from drawio-design on each changed diagram. It checks the grid, text fit, palette and connectors.
- Give every diagram alt text that states what it shows.

### Product images

- Capture images with `npm run screenshots` and flows with `npm run clips`, so they stay repeatable.
- Use demo or seed data for every image. Add `--gif` to `npm run clips` only for READMEs and pull requests.
- Never show customer data, real names, keys or internal hostnames.
- The script captures light and dark versions. Crop with care, and keep the control in view.

### Tables

- Keep cells short. Use fragments if they are clear.
- Put the item that the reader looks up in the first column.
- Do not use a table for a sequence of actions.

## Accuracy

- The product code decides what is true. Existing notes are a starting point.
- Document only features that have shipped.
- Do not describe planned work, except on a page that is about plans.
- Each written page records what it was checked against:

```yaml
verified:
  commit: a1b2c3d
  method: Ran the steps on a local deployment
```

- State the method honestly. "Read the code" is valid. Do not write "tested" if nobody ran it.
- If you cannot check a statement against the code, wrap it in a marker. Do not guess, and do not drop it silently:

```mdx
Exports finish in <Confirm reason="No limit found in the export code">about one minute</Confirm>.
```

- The site highlights the statement. `npm run check:drift` lists each page that still has a marker. A reviewer checks the statement, then removes the marker.

## Keeping the docs current

Docs work must stay small. One product change should need one small docs change.

1. When a feature is built, run `/docs-update` in the same session, before you open the product pull request.
   - If the docs are in the app repo, the skill commits the docs change to the feature branch. The code and the docs go in one pull request.
   - If the docs are in their own repo, the skill opens a draft docs pull request. The product pull request gets the line `Docs: <docs repo>#<number>`.
   - If the change needs no docs, the product pull request gets the line `Docs: not needed (<reason>)`.
2. With a separate docs repo, merge the product pull request first. Then run `/docs-update finish <number>` to complete the docs pull request.
3. Each week, the drift workflow runs `npm run check:drift -- --issue`. It keeps one "Docs drift" issue up to date with the pages whose sources changed.
4. Run `/docs-update sweep` to fix those pages and recapture images and clips.
5. Fix small mistakes when you see them. No plan is needed.

These steps are advisory. A missing docs change blocks a merge only if the workflow is set to require it.
