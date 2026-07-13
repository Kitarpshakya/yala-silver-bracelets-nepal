// Thin client for the Vercel serverless API (see /api/*). All network access
// lives here so components and context never call fetch() directly.
import type { CatalogDoc, InstagramPost, Rate } from '../types';

// GET /api/instagram → the account's latest posts, or [] when the feed isn't
// configured / reachable (caller falls back to the manual ig-* image slots).
export async function fetchInstagram(): Promise<InstagramPost[]> {
  try {
    const r = await fetch('/api/instagram');
    const d = await r.json();
    return Array.isArray(d?.posts) ? (d.posts as InstagramPost[]) : [];
  } catch (e) {
    return [];
  }
}

// GET /api/rate → live silver rate, or null on failure (caller keeps fallback).
export async function fetchRate(): Promise<Rate | null> {
  try {
    const r = await fetch('/api/rate');
    const d = await r.json();
    if (d && d.tola && d.tenGram) return d as Rate;
  } catch (e) {
    /* ignore — caller falls back */
  }
  return null;
}

// GET /api/items → shared catalog doc, or null on failure.
export async function fetchCatalog(): Promise<CatalogDoc | null> {
  try {
    const r = await fetch('/api/items');
    return (await r.json()) as CatalogDoc;
  } catch (e) {
    return null;
  }
}

// PUT /api/items → persist the whole { items, images } doc. Requires admin key.
export async function saveCatalog(doc: CatalogDoc, adminKey: string): Promise<boolean> {
  try {
    const r = await fetch('/api/items', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
      body: JSON.stringify(doc),
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}

// POST /api/upload → store an image dataURL in Blob, return its public URL.
export async function uploadImage(slotId: string, dataUrl: string, adminKey: string): Promise<string> {
  const r = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
    body: JSON.stringify({ slotId, dataUrl }),
  });
  if (!r.ok) {
    const detail = await r.json().then((d) => d?.detail || d?.error).catch(() => '');
    throw new Error('upload failed (' + r.status + ')' + (detail ? ': ' + detail : ''));
  }
  const { url } = await r.json();
  return url as string;
}

// POST /api/login → verify the admin password server-side.
export async function login(password: string): Promise<boolean> {
  try {
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const { ok } = await r.json();
    return !!ok;
  } catch (e) {
    return false;
  }
}
