import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { pages, type FlatPage } from '../lib/nav';

export function getStaticPaths() {
  return pages.map((page) => ({ params: { slug: page.slug }, props: { page } }));
}

export const GET: APIRoute = async ({ props }) => {
  const { page } = props as { page: FlatPage };
  const entry = (await getCollection('docs')).find((e) => e.id === page.slug);
  const title = entry?.data.title ?? page.title;
  const description = entry?.data.description ?? page.description;
  const body = entry?.body?.trim() ?? 'This page is not written yet.';
  return new Response(`# ${title}\n\n> ${description}\n\n${body}\n`, {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
};
