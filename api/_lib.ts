// Shared helpers for the serverless API.
import { del, list, put } from '@vercel/blob';
import type { VercelRequest } from '@vercel/node';
import { authorize } from './_auth.js';
import type { AuthResult } from './_auth.js';

export const DOC_PATH = 'sbn/catalog.json';
export const RATE_PATH = 'sbn/rate.json';
export const IMAGES_PREFIX = 'sbn/images/';

// The Instagram token is a secret, but Blob (SDK 0.x) only has PUBLIC blobs. So
// it is never written to a fixed, guessable path: each write gets a random
// suffix (sbn/private/ig-token-<random>.json) and the URL is only discoverable
// via list(), which needs BLOB_READ_WRITE_TOKEN. LEGACY_IG_TOKEN_PATH is the old
// fixed path; it is still read once for migration and deleted on the next write.
const IG_TOKEN_PREFIX = 'sbn/private/ig-token';
const LEGACY_IG_TOKEN_PATH = 'sbn/ig-token.json';

/** Check the admin key header on a write request. */
export function checkAuth(req: VercelRequest): AuthResult {
  return authorize(req.headers, req.headers['x-admin-key']);
}

// Read a small JSON doc from Blob by its exact path.
// Returns null ONLY when the blob doesn't exist; throws if it couldn't be read.
// Callers that are about to overwrite data must use this, so a transient Blob
// failure is never mistaken for "empty".
export async function readJsonStrict(path: string): Promise<any | null> {
  const { blobs } = await list({ prefix: path, limit: 10 });
  const blob = blobs.find((b) => b.pathname === path);
  if (!blob) return null;
  const r = await fetch(blob.url, { cache: 'no-store' });
  if (!r.ok) throw new Error(`blob read ${path}: HTTP ${r.status}`);
  return await r.json();
}

// Lenient variant for read-only callers that have their own fallback.
export async function readJson(path: string): Promise<any | null> {
  try {
    return await readJsonStrict(path);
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
    // @vercel/blob 0.x always overwrites and doesn't know this option; >= 1.0
    // refuses to overwrite without it. Remove this directive after upgrading.
    // @ts-expect-error -- option added in @vercel/blob 1.0
    allowOverwrite: true,
  });
}

// Read the catalog doc ({ items: [...], images: { slotId: url } }) from Blob.
export async function readDoc(): Promise<any | null> {
  return readJson(DOC_PATH);
}

export async function readDocStrict(): Promise<any | null> {
  return readJsonStrict(DOC_PATH);
}

/** The stored Instagram token record ({ token, ... }), or null. */
export async function readIgToken(): Promise<{ token?: string } | null> {
  try {
    const { blobs } = await list({ prefix: IG_TOKEN_PREFIX });
    const newest = [...blobs].sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))[0];
    if (newest) {
      const r = await fetch(newest.url, { cache: 'no-store' });
      if (r.ok) return await r.json();
    }
  } catch (e) {
    /* fall through to the legacy path */
  }
  return readJson(LEGACY_IG_TOKEN_PATH);
}

/** Store a new Instagram token record and remove every older copy. */
export async function writeIgToken(data: { token: string } & Record<string, unknown>): Promise<void> {
  const fresh = await put(IG_TOKEN_PREFIX + '.json', JSON.stringify(data), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: true,
  });
  const stale: string[] = [];
  const { blobs } = await list({ prefix: IG_TOKEN_PREFIX });
  for (const b of blobs) if (b.url !== fresh.url) stale.push(b.url);
  const legacy = await list({ prefix: LEGACY_IG_TOKEN_PATH, limit: 10 });
  for (const b of legacy.blobs) if (b.pathname === LEGACY_IG_TOKEN_PATH) stale.push(b.url);
  if (stale.length) await del(stale);
}

// A replaced image is only deleted once the saved catalog no longer references
// it AND it is old enough that it can't be an upload whose catalog save is
// still in flight.
const STALE_IMAGE_MIN_AGE_MS = 60 * 60 * 1000;

/**
 * Delete older files of ONE image slot that the saved catalog no longer uses.
 * Scoped to the slot on purpose: a bad catalog write can never cascade into
 * deleting every photo. Covers both the per-slot folder (sbn/images/<slot>/…)
 * and the legacy fixed file (sbn/images/<slot>.<ext>). Best effort.
 */
export async function deleteStaleSlotImages(slotId: string, keepUrl: string): Promise<number> {
  const doc = await readDocStrict(); // throws → caller skips cleanup
  const referenced = new Set(Object.values(doc?.images || {}).filter((u): u is string => typeof u === 'string'));
  const cutoff = Date.now() - STALE_IMAGE_MIN_AGE_MS;
  const legacy = new RegExp('^' + IMAGES_PREFIX + slotId.replace(/[-]/g, '\\-') + '\\.[a-z]+$');
  const { blobs } = await list({ prefix: IMAGES_PREFIX + slotId, limit: 1000 });
  const stale = blobs
    .filter((b) => b.pathname.startsWith(IMAGES_PREFIX + slotId + '/') || legacy.test(b.pathname))
    .filter((b) => b.url !== keepUrl && !referenced.has(b.url) && +new Date(b.uploadedAt) < cutoff)
    .map((b) => b.url);
  if (stale.length) await del(stale);
  return stale.length;
}
