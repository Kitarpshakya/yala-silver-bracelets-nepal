// Admin password checks for /api/login and every write endpoint.
//
// - Fails CLOSED: with no ADMIN_PASSWORD configured, nobody can log in or write
//   (there is deliberately no built-in default password).
// - Constant-time comparison (hash both sides, then timingSafeEqual).
// - Per-IP throttling of wrong guesses. Counters live in this function
//   instance's memory, so they reset on cold starts and aren't shared between
//   instances — enough to make naive brute force slow, not a hard guarantee. For
//   that, add a Vercel Firewall rate-limit rule on /api/login.
//
// No imports beyond node:crypto so it can be unit-tested on its own.
import { createHash, timingSafeEqual } from 'node:crypto';

export const MAX_FAILURES = 10;
export const WINDOW_MS = 15 * 60 * 1000;

type Headers = Record<string, string | string[] | undefined>;
export type AuthResult = { ok: true } | { ok: false; status: 401 | 429 | 503; error: string };

const failures = new Map<string, { count: number; first: number }>();

export function clientIp(headers: Headers): string {
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
  return pick(headers['x-forwarded-for']).split(',')[0].trim() || pick(headers['x-real-ip']).trim() || 'unknown';
}

function sha256(s: string): Buffer {
  return createHash('sha256').update(s, 'utf8').digest();
}

/** Check a candidate password for the request's client. */
export function authorize(headers: Headers, candidate: unknown, now = Date.now()): AuthResult {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return { ok: false, status: 503, error: 'ADMIN_PASSWORD is not configured on the server' };

  const ip = clientIp(headers);
  const rec = failures.get(ip);
  if (rec && now - rec.first > WINDOW_MS) failures.delete(ip);
  const live = failures.get(ip);
  if (live && live.count >= MAX_FAILURES) {
    return { ok: false, status: 429, error: 'too many attempts — try again later' };
  }

  const good = typeof candidate === 'string' && timingSafeEqual(sha256(candidate), sha256(expected));
  if (good) {
    failures.delete(ip);
    return { ok: true };
  }

  if (live) live.count++;
  else failures.set(ip, { count: 1, first: now });
  return { ok: false, status: 401, error: 'unauthorized' };
}

/** Test hook. */
export function _resetFailures(): void {
  failures.clear();
}
