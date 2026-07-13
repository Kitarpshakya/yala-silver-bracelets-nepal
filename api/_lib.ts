// Shared helpers for the serverless API.
import { list, put } from '@vercel/blob';
import type { VercelRequest } from '@vercel/node';

export const DOC_PATH = 'sbn/catalog.json';
export const RATE_PATH = 'sbn/rate.json';
export const IG_TOKEN_PATH = 'sbn/ig-token.json';

export function checkAuth(req: VercelRequest): boolean {
  const key = req.headers['x-admin-key'];
  const expected = process.env.ADMIN_PASSWORD || 'silver123';
  return typeof key === 'string' && key === expected;
}

// Read a small JSON doc from Blob by its exact path (null if missing/unreadable).
export async function readJson(path: string): Promise<any | null> {
  try {
    const { blobs } = await list({ prefix: path, limit: 1 });
    if (!blobs.length) return null;
    const r = await fetch(blobs[0].url, { cache: 'no-store' });
    return await r.json();
  } catch (e) {
    return null;
  }
}

// Overwrite a small JSON doc in Blob at an exact, stable path.
export async function writeJson(path: string, data: unknown): Promise<void> {
  await put(path, JSON.stringify(data), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

// Read the catalog doc ({ items: [...], images: { slotId: url } }) from Blob.
export async function readDoc(): Promise<any | null> {
  return readJson(DOC_PATH);
}
