// POST /api/upload { slotId, dataUrl } → { url }   (requires x-admin-key)
// Stores the image in Vercel Blob and returns its public URL.
//
// Every upload gets a NEW url (sbn/images/<slotId>/<timestamp>.<ext>): Blob URLs
// are cached long-term by browsers and the CDN, so overwriting a fixed path
// would leave visitors looking at the old photo. Older files of the same slot
// are cleaned up once the saved catalog has moved on from them.
import { put } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { IMAGES_PREFIX, checkAuth, deleteStaleSlotImages } from './_lib.js';

const SLOT_ID = /^[a-z0-9][a-z0-9-]{0,99}$/i;
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }
  const auth = checkAuth(req);
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.error });
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { slotId, dataUrl } = body || {};
    const m = /^data:(image\/[\w+.-]+);base64,(.+)$/.exec(typeof dataUrl === 'string' ? dataUrl : '');
    if (typeof slotId !== 'string' || !SLOT_ID.test(slotId) || !m || !TYPES[m[1]]) {
      res.status(400).json({ error: 'expected a valid slotId and a JPEG/PNG/WebP/GIF dataUrl' });
      return;
    }
    const buf = Buffer.from(m[2], 'base64');
    const blob = await put(`${IMAGES_PREFIX}${slotId}/${Date.now()}.${TYPES[m[1]]}`, buf, {
      access: 'public',
      contentType: m[1],
      addRandomSuffix: true,
    });
    try {
      await deleteStaleSlotImages(slotId, blob.url);
    } catch (e) {
      console.error('stale image cleanup skipped', e);
    }
    res.status(200).json({ url: blob.url });
  } catch (e) {
    console.error('upload failed', e);
    res.status(500).json({ error: 'upload failed', detail: (e as Error)?.message || String(e) });
  }
}
