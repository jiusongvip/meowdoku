import { SITE_URL } from '../config.mjs';
import levels from '../data/levels.json';

export function GET() {
  const paths = ['/', '/play/', '/levels/', '/how-to-play/', '/tips/', '/about/', '/contact/', '/privacy/', '/terms/',
    ...levels.map((l) => `/level/${l.level}/`)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
