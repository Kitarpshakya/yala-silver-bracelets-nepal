// Thin client for the Vercel serverless API (see /api/*). All network access
// lives here so components and context never call fetch() directly.
import type { CatalogDoc, InstagramPost, Item, Rate } from '../types';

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

// GET /api/items → shared catalog doc, or null when it couldn't be read.
// "Couldn't read" (network error, 5xx, non-JSON) is NOT the same as "no catalog
// saved yet" ({ items: null }) — the caller must not let an admin write on top
// of a failed read, or the real catalog would be overwritten.
// `fresh` bypasses the CDN cache (up to ~1 min old otherwise). Anything that may
// write afterwards (the admin) must read fresh, or its `rev` can be stale.
export async function fetchCatalog(fresh = false): Promise<CatalogDoc | null> {
  try {
    const r = await fetch(fresh ? `/api/items?fresh=${Date.now()}` : '/api/items', fresh ? { cache: 'no-store' } : undefined);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || typeof d !== 'object' || !Number.isInteger(d.rev)) return null;
    return {
      items: Array.isArray(d.items) ? (d.items as Item[]) : null,
      images: d.images && typeof d.images === 'object' ? d.images : {},
      rev: d.rev,
    };
  } catch (e) {
    return null;
  }
}

export type SaveResult = { ok: true; rev: number } | { ok: false; conflict: boolean };

// PUT /api/items → persist the whole { items, images, rev } doc. Requires admin
// key. `conflict` means the stored catalog moved on since `rev` (409).
export async function saveCatalog(doc: CatalogDoc, adminKey: string): Promise<SaveResult> {
  try {
    const r = await fetch('/api/items', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
      body: JSON.stringify(doc),
    });
    if (r.status === 409) return { ok: false, conflict: true };
    const d = await r.json().catch(() => null);
    if (r.ok && Number.isInteger(d?.rev)) return { ok: true, rev: d.rev };
    return { ok: false, conflict: false };
  } catch (e) {
    return { ok: false, conflict: false };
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

export type LoginResult = { ok: true } | { ok: false; reason: 'wrong' | 'locked' | 'unconfigured' | 'network' };

// POST /api/login → verify the admin password server-side.
export async function login(password: string): Promise<LoginResult> {
  try {
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (r.status === 429) return { ok: false, reason: 'locked' };
    if (r.status === 503) return { ok: false, reason: 'unconfigured' };
    const d = await r.json();
    return d?.ok === true ? { ok: true } : { ok: false, reason: 'wrong' };
  } catch (e) {
    return { ok: false, reason: 'network' };
  }
}
