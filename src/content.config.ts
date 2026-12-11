import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const example = z.object({ label: z.string(), lang: z.string(), code: z.string() });

// The glob loader reads a string base as a URL when it starts with a scheme, and on Windows "C:/..." looks like
// one (scheme "c:"). A file URL works on every platform.
const pages = process.env.DRIFTLESS_ROOT ? pathToFileURL(resolve(process.env.DRIFTLESS_ROOT, 'docs/pages') + '/') : './docs/pages';

const docs = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: pages }),
  schema: z.object({
    // Title and description may be left out: the entry in docs/nav.ts supplies them.
    title: z.string().optional(),
    description: z.string().optional(),
    // The product commit this page was checked against, and how.
    verified: z.object({ commit: z.string(), method: z.string() }).optional(),
    // API reference pages.
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional(),
    path: z.string().optional(),
    requests: z.array(example).optional(),
    responses: z.array(example).optional(),
  }),
});

export const collections = { docs };
