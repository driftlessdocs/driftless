import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { href, pages } from '../lib/nav';

const plain = (body: string) =>
  body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_`[\]()>|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const GET: APIRoute = async () => {
  const entries = new Map((await getCollection('docs')).map((e) => [e.id, e]));
  const index = pages.map((p) => {
    const entry = entries.get(p.slug);
    const body = entry?.body ?? '';
    return {
      title: entry?.data.title ?? p.title,
      href: href(p.slug),
      tab: p.tab.title,
      group: p.section ?? p.group ?? '',
      description: entry?.data.description ?? p.description,
      headings: [...body.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1]),
      text: plain(body),
    };
  });
  return new Response(JSON.stringify(index), { headers: { 'content-type': 'application/json' } });
};
