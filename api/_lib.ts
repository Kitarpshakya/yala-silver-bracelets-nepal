// Shared helpers for the serverless API.
import { list } from '@vercel/blob';
import type { VercelRequest } from '@vercel/node';

export const DOC_PATH = 'sbn/catalog.json';

export function checkAuth(req: VercelRequest): boolean {
  const key = req.headers['x-admin-key'];
  const expected = process.env.ADMIN_PASSWORD || 'silver123';
  return typeof key === 'string' && key === expected;
}

// Read the catalog doc ({ items: [...], images: { slotId: url } }) from Blob.
export async function readDoc(): Promise<any | null> {
  try {
    const { blobs } = await list({ prefix: DOC_PATH, limit: 1 });
    if (!blobs.length) return null;
    const r = await fetch(blobs[0].url, { cache: 'no-store' });
    return await r.json();
  } catch (e) {
    return null;
  }
}
