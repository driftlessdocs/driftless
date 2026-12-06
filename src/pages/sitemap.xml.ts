import type { APIRoute } from 'astro';
import { href, pages, site as settings } from '../lib/nav';

// sitemap.xml (sitemaps.org protocol): the landing page, if any, and every published docs page.
// A sitemap needs full URLs, so it lists nothing until the site URL is set (SITE_URL or site.url).
export const GET: APIRoute = ({ site }) => {
  const paths = [...(settings.landing ? ['/'] : []), ...pages.map((p) => href(p.slug))];
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const urls = site ? paths.map((p) => `  <url><loc>${escape(new URL(p, site).href)}</loc></url>`) : [];
  const body = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''];
  return new Response(body.join('\n'), { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
