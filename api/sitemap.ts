// GET /sitemap.xml (rewritten to /api/sitemap) — generated from the live
// catalog, so a piece added in the CMS is crawlable without a redeploy.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readDoc } from './_lib.js';
import { DEFAULT_ITEMS } from '../src/data/defaultItems.js';
import type { Item } from '../src/types.js';
import { esc, productPath, stripSlash } from '../src/lib/seo.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  const proto = ((req.headers['x-forwarded-proto'] as string) || 'https').split(',')[0];
  const origin = stripSlash(process.env.SITE_URL || proto + '://' + host);

  const doc = await readDoc();
  const items: Item[] = Array.isArray(doc?.items) && doc.items.length ? doc.items : DEFAULT_ITEMS;
  const today = new Date().toISOString().slice(0, 10);

  const urls = [
    { loc: origin + '/', priority: '1.0', changefreq: 'daily' },
    ...items.map((it) => ({ loc: origin + productPath(it.id), priority: '0.8', changefreq: 'weekly' })),
  ];

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map(
        (u) =>
          '  <url>\n' +
          `    <loc>${esc(u.loc)}</loc>\n` +
          `    <lastmod>${today}</lastmod>\n` +
          `    <changefreq>${u.changefreq}</changefreq>\n` +
          `    <priority>${u.priority}</priority>\n` +
          '  </url>',
      )
      .join('\n') +
    '\n</urlset>\n';

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(xml);
}
