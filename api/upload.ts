// POST /api/upload { slotId, dataUrl } → { url }   (requires x-admin-key)
// Stores the image in Vercel Blob and returns its public URL.
import { put } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkAuth } from './_lib';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }
  if (!checkAuth(req)) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { slotId, dataUrl } = body || {};
    const m = /^data:(image\/[\w+.-]+);base64,(.+)$/.exec(dataUrl || '');
    if (!slotId || !m) {
      res.status(400).json({ error: 'expected slotId and image dataUrl' });
      return;
    }
    const ext = (m[1].split('/')[1] || 'png').replace('jpeg', 'jpg');
    const buf = Buffer.from(m[2], 'base64');
    const blob = await put(`sbn/images/${slotId}.${ext}`, buf, {
      access: 'public',
      contentType: m[1],
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    res.status(200).json({ url: blob.url });
  } catch (e) {
    console.error('upload failed', e);
    res.status(500).json({ error: 'upload failed', detail: (e as Error)?.message || String(e) });
  }
}
