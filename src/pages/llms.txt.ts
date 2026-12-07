import type { APIRoute } from 'astro';
import { mdHref, pages, site, tabs } from '../lib/nav';

export const GET: APIRoute = () => {
  const sections = tabs.map((tab) => {
    const lines = pages
      .filter((p) => p.tab.id === tab.id)
      .map((p) => `- [${p.title}](${mdHref(p.slug)}): ${p.description}`);
    return `## ${tab.title}\n\n${lines.join('\n')}`;
  });
  const summary = site.summary ? `> ${site.summary.trim().replace(/\n+/g, ' ')}\n\n` : '';
  return new Response(`# ${site.docsTitle}\n\n${summary}${sections.join('\n\n')}\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
};
