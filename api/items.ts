// GET  /api/items  → { items, images, rev }   (public, CDN-cached 60s;
//                    ?fresh=<anything> bypasses the cache — used by the CMS)
// PUT  /api/items  → save { items, images, rev }   (requires x-admin-key header)
//
// Safety rails, because a PUT replaces the WHOLE catalog:
// - GET answers 503 when Blob can't be read (instead of an "empty" catalog), so
//   the CMS never mistakes an outage for a blank shop and overwrites it.
// - `rev` is an optimistic-concurrency counter. A PUT must carry the rev it was
//   based on; if the stored doc has moved on (another tab, another device, an
//   old cached copy of the admin), the write is refused with 409 instead of
//   silently clobbering newer data. Docs saved before `rev` existed count as 0.
//
// Caching: every uncached GET costs a Blob list() call (a metered operation),
// so the public GET is cached at Vercel's CDN for a minute — storefront
// visitors see a CMS save within ~1 min. The admin must never base a write on
// a cached copy (stale rev → spurious 409s), so `?fresh=…` skips every cache;
// the CMS always reads that way. Errors are never cached.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { DOC_PATH, checkAuth, readDocStrict, writeJson } from './_lib.js';

// Browsers always revalidate (max-age=0); the CDN holds it 60s and may serve a
// stale copy for 5 more minutes while it refreshes in the background.
const PUBLIC_CACHE = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';

const revOf = (doc: any): number => (doc && Number.isInteger(doc.rev) ? doc.rev : 0);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const fresh = req.query.fresh !== undefined;
    try {
      const doc = await readDocStrict();
      res.setHeader('Cache-Control', fresh ? 'no-store' : PUBLIC_CACHE);
      res.status(200).json({
        items: Array.isArray(doc?.items) ? doc.items : null,
        images: doc?.images && typeof doc.images === 'object' ? doc.images : {},
        rev: revOf(doc),
      });
    } catch (e) {
      console.error('catalog read failed', e);
      res.setHeader('Cache-Control', 'no-store');
      res.status(503).json({ error: 'catalog temporarily unavailable' });
    }
    return;
  }

  if (req.method === 'PUT') {
    const auth = checkAuth(req);
    if (!auth.ok) {
      res.status(auth.status).json({ error: auth.error });
      return;
    }
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!Number.isInteger(body?.rev)) {
        res.status(400).json({ error: 'missing rev — reload the admin page' });
        return;
      }
      const current = await readDocStrict();
      if (body.rev !== revOf(current)) {
        res.status(409).json({ error: 'the catalog was changed elsewhere — reload the admin page', rev: revOf(current) });
        return;
      }
      const doc = {
        items: Array.isArray(body?.items) ? body.items : [],
        images: body?.images && typeof body.images === 'object' ? body.images : {},
        rev: revOf(current) + 1,
      };
      await writeJson(DOC_PATH, doc);
      res.status(200).json({ ok: true, rev: doc.rev });
    } catch (e) {
      console.error('catalog save failed', e);
      res.status(500).json({ error: 'save failed' });
    }
    return;
  }

  res.status(405).json({ error: 'method not allowed' });
}
