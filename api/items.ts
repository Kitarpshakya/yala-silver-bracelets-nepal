// GET  /api/items  → { items, images }   (public)
// PUT  /api/items  → save { items, images }   (requires x-admin-key header)
import { put } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { DOC_PATH, checkAuth, readDoc } from './_lib';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const doc = await readDoc();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(doc || { items: null, images: {} });
    return;
  }

  if (req.method === 'PUT') {
    if (!checkAuth(req)) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const doc = {
        items: Array.isArray(body?.items) ? body.items : [],
        images: body?.images && typeof body.images === 'object' ? body.images : {},
      };
      await put(DOC_PATH, JSON.stringify(doc), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      res.status(200).json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: 'save failed' });
    }
    return;
  }

  res.status(405).json({ error: 'method not allowed' });
}
