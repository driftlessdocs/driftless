---
name: docs-diagram
description: Create or change a diagram on a Driftless docs site as an editable draw.io file that follows the site theme in light and dark. Use when a docs page needs an architecture, flow, sequence or other diagram, or when a product change alters a flow that a diagram shows. Triggers include "add a diagram", "draw the architecture", "update the diagram" and "/docs-diagram".
---

# Docs diagrams

Diagrams are drawn with the **drawio-design** skill and exported by the docs repo. One `.drawio` file serves both themes.

## Before you start

- Check that the `drawio-design` skill is available. The driftless plugin depends on it, so it is normally installed. If it is not, tell the user to run `/plugin install drawio-design@driftless`.
- `npm run diagrams` needs the draw.io desktop app. Set `DRAWIO` to its path if `drawio` is not on PATH.

## Fonts: always system mode

A Driftless site loads nothing from other hosts. So always use drawio-design's `system` font source, whatever its skin or profile says:

- Do not add a Google Fonts link, an `@import` or a `fontSource=` key to a `.drawio` file. Keep each `fontFamily` as drawio-design writes it.
- Export check files with `export_svg.py --system-fonts`, and run `self_check.py --offline`.
- The site sets the diagram text font, from `theme.fonts` in `driftless.config.ts`. The export removes the font family from each diagram, so diagrams follow the site.

## Make or change a diagram

1. Decide if a diagram helps. Use one for a flow, a boundary or a relationship. Do not add one for decoration.
2. Read the diagram rules in the docs repo's `STYLE-GUIDE.md`.
3. If the repo has a `.diagram-design` marker, drawio-design uses that profile. If not, it uses its default skin, which matches the default palette in `driftless.config.ts`.
4. Use drawio-design to write `docs/diagrams/<name>.drawio`. To change a diagram, edit the file in place. Do not regenerate it over manual edits.
5. Run `npm run diagrams -- <name>`. It writes `docs/diagrams/<name>.svg` and maps each palette colour to a theme token.
6. If the export warns about colours outside the palette, change them to palette colours, or add them to `diagrams.palette` in `driftless.config.ts` and to the `--d-*` tokens in `src/styles/tokens.css`.
7. Run drawio-design's `check_drawio.py` on the file. Then check that the file has no `fontSource=` key.
8. Add it to the page with alt text that states what it shows:
   `<Diagram name="<name>" alt="..." caption="..." />`
   Readers can click the diagram to open it larger, so a dense diagram can stay on the page. The enlarged view uses the same alt text and caption.
9. Add `diagram: <name>` to the page's `visuals` in `docs/source-map.json`.
10. Run `npm run check:diagrams -- --base <base branch>`. It fails if the file looks regenerated, or if the `.svg` was not exported again. Fix the cause.

## Brand the diagrams

To match a brand, create a drawio-design profile (its onboarding asks for a website, tokens or a design system). Write the marker file `.diagram-design` with `profile: <slug>`. Set the profile's font source to `system`. Then put the profile's light colours in `diagrams.palette` and its light and dark values in the `--d-*` tokens. To change only the highlight colour, set `theme.diagramAccent` in `driftless.config.ts`. Set `diagrams.strict: true` to stop the export on any colour outside the palette.
