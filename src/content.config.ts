import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const example = z.object({ label: z.string(), lang: z.string(), code: z.string() });

const docs = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: `${process.env.DRIFTLESS_ROOT ?? '.'}/docs/pages` }),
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
