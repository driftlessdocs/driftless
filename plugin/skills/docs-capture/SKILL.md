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

1. Add a view to `capture.views`: `{ name, path }`. Add `selector` to capture one part, such as a menu or a dialog, and `padding` to keep some of the screen around it. Add `prepare: async (page) => { ... }` for clicks that must happen first.
2. If the app keeps its theme or demo mode in storage, set it in `capture.init`. If it needs a sign-in, do it once in `capture.setup` (it runs in Node) and pass the session to `init`. If the app has no demo data, write a seed script, and a mock server for any paid API it calls. The [Open WebUI example](https://openwebui.driftlessdocs.com/about/) uses both.
3. Run `npm run screenshots -- <name>`. It writes `public/product/<name>-light.webp` and `-dark.webp`.
4. Look at both images. Check that the control the page talks about is in view.
5. Add it to the page: `<Screenshot name="<name>" alt="..." />`. Add `screenshot: <name>` to the page's `visuals` in the source map. Readers can click a screenshot to open it at full size. A clip or a video opens larger from its enlarge button, and keeps playing.

### Focus on one part of the product

If a section is about one part of the product, show that part, not the whole screen. Examples are a menu, a dialog, a settings panel and a toolbar. In a full-screen image, a small menu is hard to find and hard to read.

- Use a full-screen view for the page that introduces a screen, or when the reader must find the part on the screen.
- Use a focused view when the text names one control or panel, and the reader already knows the screen.
- Use both if a page needs them: one full-screen view near the top, and focused views in the sections below.

To make a focused view:

1. Open the part in `prepare`, for example click the button that opens the menu, then wait 300 to 500 ms.
2. Set `selector` to the part. Prefer a stable `id` or `role`. A Playwright selector also works, for example `#model-list >> xpath=../..` for the parent of the parent.
3. Add `padding: 60` to 100. The image then keeps that much of the screen around the part, in CSS pixels. The reader sees where the part is, such as the button that opened a menu. Without `padding`, the image is cut tight to the element. Use that only for a part that makes sense alone, such as a dialog.
4. Give each focused view its own name, such as `model-menu`. Write alt text that names the part and its state.

The area stays inside the viewport. If the part is near the edge, the padding on that side is smaller.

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

Options: `zoom: { scale, padding, cursor, color, timing }`.

| Option | Default | Effect |
|---|---|---|
| `scale` | `1.8` | The closest zoom. Use `1.4` if the reader must see the area around the control. |
| `padding` | `120` | Space around the element in view, in CSS pixels. A large element gets less zoom. |
| `cursor` | `true` | Set `false` to leave out the pointer and the click ring. |
| `color` | `theme.accent` | Colour of the pointer and the click ring. A string, or `{ light, dark }`. |
| `timing` | see below | Camera timing in seconds: `{ lead, move, hold, out }`. |

The pointer and the click ring use the site's brand colour. The script takes `theme.accent` from `driftless.config.ts` for each theme. If the site has no accent, it uses the default accent. Set `color` only if the clip needs a different colour from the site.

### Change the speed

The user can ask for a slower or a faster camera in their own words. Change `timing` to match, then record the clip again.

| Timing | Default | Request | Change |
|---|---|---|---|
| `lead` | `1` | "The zoom in is too sudden." | Increase it, for example to `1.4`. |
| `move` | `0.8` | "The pans are too fast." | Increase it, and make the pauses between steps longer. |
| `hold` | `1.2` | "It zooms out too soon." | Increase it, for example to `1.8`. |
| `out` | `1` | "The zoom out is too fast." | Increase it, for example to `1.4`. |

For "slower overall", multiply all four values by about 1.5. For "faster", multiply them by about 0.7. A pan cannot be slower than the pause between two actions. If a pan is still too fast, make the `page.waitForTimeout` before that action longer.

### Write steps for zoom

The camera reacts only to real clicks and key presses in the page. So:

- Put each click and each burst of typing in its own step. Put a pause of 500 to 900 ms between steps.
- If the next control is already in view, the camera stays still. An example is an item in a menu that just opened. Otherwise, actions close together become one shot that pans from control to control. An action after a longer pause starts a new shot from the full frame.
- Wait for the result after the last action, for example with `waitFor` and a 2 second pause. The camera moves out during this time, so the reader sees the result in the full frame.
- Watch both themes. Check that the camera does not stay on an empty area after the page layout changes. If it does, make `hold` shorter for that clip.

## Recapture after a product change

Run `npm run screenshots` and `npm run clips` against the product at `product.ref`. Compare the new images with the old ones before you commit. List changed images in the docs pull request.
