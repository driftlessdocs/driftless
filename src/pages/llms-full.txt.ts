import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { href, pages, site } from '../lib/nav';

// Every written page as Markdown in one file, for agents that want the whole site in one request.
// Pages that are not written yet are left out. llms.txt is the short index.
export const GET: APIRoute = async () => {
  const entries = new Map((await getCollection('docs')).map((e) => [e.id, e]));
  const sections = pages.flatMap((page) => {
    const entry = entries.get(page.slug);
    const body = entry?.body?.trim();
    if (!entry || !body) return [];
    const title = entry.data.title ?? page.title;
    const description = entry.data.description ?? page.description;
    return [`# ${title}\n\nSource: ${href(page.slug)}\n\n> ${description}\n\n${body}`];
  });
  return new Response(`# ${site.docsTitle}\n\n${sections.join('\n\n---\n\n')}\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
};
