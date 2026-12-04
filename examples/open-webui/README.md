# Open WebUI example

Unofficial example docs for [Open WebUI](https://github.com/open-webui/open-webui) v0.13.5, made with Driftless. They are not affiliated with or endorsed by Open WebUI Inc. The official docs are at [docs.openwebui.com](https://docs.openwebui.com).

## What it shows

- 21 pages: concepts, how-tos, configuration reference and API reference.
- Each page records the Open WebUI commit it was checked against, and how.
- `docs/source-map.json` links each page to the Open WebUI files behind it.
- Three draw.io diagrams that follow the site theme.
- 13 screenshots and one clip, in light and dark, captured by a script.

## Build and run the site

The site is static. Building or hosting it does not need Open WebUI, Docker or the demo stack.

From the repo root:

```bash
npm run example:dev      # http://127.0.0.1:4322
npm run example:build    # static site in examples/open-webui/dist
```

To deploy it on its own, use build command `npm run example:build` and output folder `examples/open-webui/dist`.

## Capture the images again (maintainers only)

> **This is not part of the hosted site.** The docs site is static HTML with no sign-in and no running app behind it. Visitors see only the finished screenshots and clips in `public/product/`.
>
> The demo stack below runs on your own computer, only to produce those images. Never deploy it.

The images come from a local demo stack: Open WebUI v0.13.5, plus a small mock model server (`demo/mock-llm.mjs`). The mock answers chat with canned text and returns fake embeddings, so you need no API key and no network.

Open WebUI does not show any screen without an account. So the seed script creates a fictional admin account, and the capture script signs in as that account before it takes the pictures.

```bash
docker compose -f examples/open-webui/demo/compose.yml up -d
node examples/open-webui/demo/seed.mjs
npx playwright install chromium ffmpeg
npm run example:screenshots
npm run example:clips
docker compose -f examples/open-webui/demo/compose.yml down -v
```

The seed creates a fictional workspace: three users, a group, a "Team handbook" knowledge base, a prompt, a custom model and a folder. The demo account is in `demo/account.mjs`. It is a placeholder for the local stack only, not a real credential.

## Check for drift

The drift check needs an Open WebUI checkout next to the Driftless repo:

```bash
git clone --filter=blob:none https://github.com/open-webui/open-webui ../open-webui
npm run example:check
```

To move the docs to a newer release, set `product.ref` in `driftless.config.ts`, run the check, and fix the listed pages.

## Licence

The page text, diagrams and demo code are MIT, like Driftless. The screenshots show Open WebUI, which has its own [licence](https://github.com/open-webui/open-webui/blob/main/LICENSE) and branding rules. The screenshots show the app and its branding unchanged.
