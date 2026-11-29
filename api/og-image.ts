// GET /og-cover.jpg (rewritten to /api/og-image) — the link-preview image used
// by WhatsApp, Instagram, Facebook, X and search results.
//
// Rather than ship a file that goes stale, this proxies whatever the admin has
// uploaded as the hero photo (falling back to the first item's card photo), so
// the preview always matches the site. Dropping a real, purpose-made
// public/og-cover.jpg into the repo overrides this automatically — static files
// are served before rewrites.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readDoc } from './_lib.js';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const doc = await readDoc();
  const images: Record<string, string> = (doc?.images as Record<string, string>) || {};

  // Only uploaded Blob images qualify: the bundled /dummy placeholders are SVGs,
  // which social crawlers refuse to render.
  const candidates = [images['hero-photo'], images['craft-photo'], ...Object.keys(images).filter((k) => k.startsWith('photo-')).map((k) => images[k])];
  const src = candidates.find((u) => typeof u === 'string' && /^https?:\/\//i.test(u) && !/\.svg($|\?)/i.test(u));

  if (!src) {
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    res.status(404).send('No cover image set. Upload a hero photo in /admin, or add public/og-cover.jpg.');
    return;
  }

  try {
    const upstream = await fetch(src, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error('upstream ' + upstream.status);
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Content-Length', String(buf.length));
    // An hour, so a newly uploaded hero photo shows up in link previews the same day.
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(buf);
  } catch {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    res.status(502).send('Cover image unavailable.');
  }
}
