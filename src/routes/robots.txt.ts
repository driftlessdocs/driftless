import type { APIRoute } from 'astro';
import { site as settings } from '../lib/nav';

// robots.txt (RFC 9309): every crawler may read every page. It names the sitemap when the site URL is set.
// site.contentSignals adds a Content-Signal line (contentsignals.org) for search, ai-input and ai-train.
export const GET: APIRoute = ({ site }) => {
  const lines = ['User-agent: *'];
  const signals = Object.entries(settings.contentSignals ?? {}).map(([use, ok]) => `${use}=${ok ? 'yes' : 'no'}`);
  if (signals.length) lines.push(`Content-Signal: ${signals.join(', ')}`);
  lines.push('Allow: /');
  if (site) lines.push('', `Sitemap: ${new URL('/sitemap.xml', site)}`);
  return new Response(`${lines.join('\n')}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
