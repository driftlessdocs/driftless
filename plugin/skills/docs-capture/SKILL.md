---
name: docs-capture
description: Capture product screenshots and short looping clips for a Driftless docs site from a running copy of the app, in light and dark. Use when a page needs an image of a screen or a clip of a flow, when the UI changed, or during a docs sweep. Triggers include "take screenshots", "recapture the images", "record a clip", "make a GIF of" and "/docs-capture".
---

# Screenshots and clips

Images must be repeatable, so every capture is defined in `driftless.config.ts` under `capture`, and a script takes it. Do not take one-off screenshots by hand.

## Before you start

- The app must run on this computer, at `capture.appUrl` or at `APP_URL`. The script refuses other hosts unless `CAPTURE_ALLOW_REMOTE=1`; set that only for a test server with demo data. Never capture customer data, real names, keys or internal hostnames.
- Playwright needs a browser once: `npx playwright install chromium`. Or set `CHROMIUM_PATH` to an installed Chromium. Clips also need `npx playwright install ffmpeg`.
- Clips need `ffmpeg` to trim the page load and to make GIFs.

## Add a screenshot

1. Add a view to `capture.views`: `{ name, path }`. Add `selector` to capture one element, such as a dialog. Add `prepare: async (page) => { ... }` for clicks that must happen first.
2. If the app keeps its theme or demo mode in storage, set it in `capture.init`. If it needs a sign-in, do it once in `capture.setup` (it runs in Node) and pass the session to `init`. If the app has no demo data, write a seed script, and a mock server for any paid API it calls. The [Open WebUI example](https://github.com/MitchStares/driftless-site/tree/main/examples/open-webui) has both.
3. Run `npm run screenshots -- <name>`. It writes `public/product/<name>-light.webp` and `-dark.webp`.
4. Look at both images. Check that the control the page talks about is in view.
5. Add it to the page: `<Screenshot name="<name>" alt="..." />`. Add `screenshot: <name>` to the page's `visuals` in the source map.

## Add a clip

Use a clip only for a flow that a still image cannot show, such as a drag, an animation or a multi-step change. Keep it under 10 seconds.

1. Add a clip to `capture.clips`: `{ name, path, steps: async (page) => { ... } }`. Write steps with Playwright locators by role and label. Add short `page.waitForTimeout` pauses so a reader can follow each step.
2. Run `npm run clips -- <name>`. Add `--gif` for a GIF copy, for example for a README or a pull request.
3. Watch both clips. Re-record if a step is too fast or the clip shows loading states.
4. Add it to the page: `<Clip name="<name>" alt="..." />`. Add `clip: <name>` to the page's `visuals`.

## Zoom a clip

A full-screen clip makes small clicks and typing hard to see. Add `zoom: true` to a clip, and the camera moves in on each click and each burst of typing. It follows the action, then moves back out. The clip also shows a pointer, and a ring at each click. The steps do not change.

- Use zoom when the clip clicks small controls, opens a menu or types into a field. It helps most when the result shows elsewhere on the screen.
- Do not use zoom when the change covers the whole screen, such as a page change or a large drag. Do not use it for one click with no follow-up. Use a screenshot for that.
- Zoom needs `ffmpeg`. Without it, the clip records without zoom and the script shows a warning.

Options: `zoom: { scale, padding, cursor }`.

| Option | Default | Effect |
|---|---|---|
| `scale` | `1.8` | The closest zoom. Use `1.4` if the reader must see the area around the control. |
| `padding` | `120` | Space around the element in view, in CSS pixels. A large element gets less zoom. |
| `cursor` | `true` | Set `false` to leave out the pointer and the click ring. |

The camera reacts only to real clicks and key presses in the page. So:

- Put each click and each burst of typing in its own step, with a pause of 300 to 600 ms between steps. Actions close together become one shot that pans from control to control. An action after a longer pause starts a new shot from the full frame.
- Wait for the result after the last action, for example with `waitFor` and a 2 second pause. The camera moves out during this time, so the reader sees the result in the full frame.
- Watch both themes. Check that the camera does not stay on an empty area after the page layout changes. If it does, add a short pause before the action that changes the layout.

## Recapture after a product change

Run `npm run screenshots` and `npm run clips` against the product at `product.ref`. Compare the new images with the old ones before you commit. List changed images in the docs pull request.
