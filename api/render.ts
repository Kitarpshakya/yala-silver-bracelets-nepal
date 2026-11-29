// Serves /product/:id (see the rewrite in vercel.json) with real per-item
// metadata in the HTML source.
//
// Why this exists: the storefront is a client-rendered SPA, so a crawler that
// does not execute JavaScript — WhatsApp and Instagram link previews (the exact
// channels every order goes through), plus GPTBot / ClaudeBot / PerplexityBot —
// would otherwise see an empty <div id="root"> and the generic home-page title
// on every product link. This function takes the built index.html, swaps the
// block between the seo:start / seo:end markers for this item's title,
// description, canonical, social cards and Product + BreadcrumbList JSON-LD, and
// serves that. The React app then boots exactly as before.
//
// The home page needs none of this: its metadata is static in index.html.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { RATE_PATH, readDoc, readJson } from './_lib.js';
import { DEFAULT_ITEMS } from '../src/data/defaultItems.js';
import { FALLBACK_RATE } from '../src/constants.js';
import type { Item, Rate } from '../src/types.js';
import { priceOf } from '../src/lib/pricing.js';
import {
  SITE_DESC,
  SITE_NAME,
  SITE_TITLE,
  breadcrumbLd,
  esc,
  ldJson,
  productDescription,
  productLd,
  productPath,
  productTitle,
  stripSlash,
} from '../src/lib/seo.js';

const START = '<!-- seo:start -->';
const END = '<!-- seo:end -->';

// The built index.html is immutable for the lifetime of a deployment, so one
// fetch per warm lambda is enough.
let shellCache: string | null = null;

async function getShell(origin: string): Promise<string | null> {
  if (shellCache) return shellCache;
  try {
    const r = await fetch(origin + '/index.html', { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const html = await r.text();
    if (!html.includes(START)) return null;
    shellCache = html;
    return html;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  const proto = ((req.headers['x-forwarded-proto'] as string) || 'https').split(',')[0];
  const deployment = proto + '://' + host;
  // Canonical URLs always point at the public site, never at a preview host.
  const origin = stripSlash(process.env.SITE_URL || deployment);

  const raw = req.query.id;
  const id = Array.isArray(raw) ? raw[0] : raw || '';

  const doc = await readDoc();
  const items: Item[] = Array.isArray(doc?.items) && doc.items.length ? doc.items : DEFAULT_ITEMS;
  const images: Record<string, string> = (doc?.images as Record<string, string>) || {};
  const item = items.find((x) => x.id === id);

  const stored = await readJson(RATE_PATH);
  const rate: Rate = stored?.tenGram ? { ...stored, live: false } : FALLBACK_RATE;

  const head = item ? itemHead(item, rate, images, origin) : notFoundHead(origin);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Prices move with the daily silver rate, so don't hold the rendered head for
  // long — the payload is tiny and the CDN absorbs the traffic anyway.
  res.setHeader('Cache-Control', item ? 'public, s-maxage=1800, stale-while-revalidate=86400' : 'public, s-maxage=60');

  const shell = await getShell(deployment);
  if (!shell) {
    // The shell should always be fetchable (it is a static asset on the same
    // deployment). If it ever isn't, still answer with a valid, indexable page
    // rather than a 500.
    res.status(item ? 200 : 404).send(fallbackPage(head, item, origin));
    return;
  }

  const before = shell.slice(0, shell.indexOf(START) + START.length);
  const after = shell.slice(shell.indexOf(END));
  res.status(item ? 200 : 404).send(before + '\n' + head + '\n    ' + after);
}

/** The replacement <head> block for a known item. */
function itemHead(it: Item, rate: Rate, images: Record<string, string>, origin: string): string {
  const url = origin + productPath(it.id);
  const title = productTitle(it);
  const desc = productDescription(it, rate);

  const slot = images['modal-photo-' + it.id] || images['photo-' + it.id];
  // Bundled /dummy placeholders are SVGs, which social crawlers can't preview.
  const image = slot && /^https?:\/\//i.test(slot) ? slot : origin + '/og-cover.jpg';

  return [
    tag(`<title>${esc(title)}</title>`),
    meta('name', 'description', desc),
    meta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'),
    tag(`<link data-seo rel="canonical" href="${esc(url)}" />`),
    meta('property', 'og:type', 'product'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', 'en_US'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', desc),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:alt', `${it.name} — ${it.purity ?? 92.5}% sterling silver bracelet`),
    meta('property', 'product:price:amount', String(priceOf(it, rate))),
    meta('property', 'product:price:currency', 'NPR'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', desc),
    meta('name', 'twitter:image', image),
    ld(productLd(it, rate, origin, image)),
    ld(breadcrumbLd(it, origin)),
  ].join('\n');
}

/** A /product/:id that no longer exists: keep it out of the index. */
function notFoundHead(origin: string): string {
  return [
    tag(`<title>Piece not found — ${esc(SITE_NAME)}</title>`),
    meta('name', 'description', SITE_DESC),
    meta('name', 'robots', 'noindex, follow'),
    tag(`<link data-seo rel="canonical" href="${esc(origin)}/" />`),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:title', SITE_TITLE),
    meta('property', 'og:description', SITE_DESC),
    meta('property', 'og:url', origin + '/'),
    meta('property', 'og:image', origin + '/og-cover.jpg'),
  ].join('\n');
}

const tag = (s: string) => '    ' + s;
const meta = (attr: 'name' | 'property', key: string, content: string) =>
  tag(`<meta data-seo ${attr}="${key}" content="${esc(content)}" />`);
const ld = (data: unknown) => tag(`<script data-seo type="application/ld+json">${ldJson(data)}</script>`);

/** Last-resort page, used only if the built index.html can't be fetched. */
function fallbackPage(head: string, item: Item | undefined, origin: string): string {
  const body = item
    ? `<h1>${esc(item.name)}</h1><p>${esc(item.desc || '')}</p>
       <p>${item.purity ?? 92.5}% sterling silver · about ${item.weight} g</p>`
    : `<h1>${esc(SITE_NAME)}</h1><p>${esc(SITE_DESC)}</p>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${head}
</head><body style="background:#0d0c0a;color:#ece8e1;font-family:Helvetica,Arial,sans-serif;padding:40px">
${body}<p><a style="color:#d8c49a" href="${esc(origin)}/">View the full collection →</a></p>
</body></html>`;
}
