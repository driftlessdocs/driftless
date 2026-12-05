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

## Recapture after a product change

Run `npm run screenshots` and `npm run clips` against the product at `product.ref`. Compare the new images with the old ones before you commit. List changed images in the docs pull request.
