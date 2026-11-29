// GET /api/cron/refresh-instagram — invoked by Vercel Cron (see vercel.json).
// Instagram long-lived tokens expire in ~60 days; refreshing keeps the feed
// alive without manual intervention. Reads the current token (Blob store, or
// the INSTAGRAM_TOKEN env seed on first run), calls the refresh endpoint, and
// writes the new token back to Blob (at a random, unlisted path — see
// writeIgToken in ../_lib).
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readIgToken, writeIgToken } from '../_lib.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // When CRON_SECRET is set, Vercel Cron sends it as a Bearer token. Reject
  // anything else so the endpoint can't be triggered by outsiders.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }

  const stored = await readIgToken();
  const current = stored?.token || process.env.INSTAGRAM_TOKEN;
  if (!current) {
    res.status(200).json({ ok: false, reason: 'no token configured' });
    return;
  }

  try {
    const url =
      'https://graph.instagram.com/refresh_access_token' +
      `?grant_type=ig_refresh_token&access_token=${encodeURIComponent(current)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    if (!data?.access_token) {
      res.status(200).json({ ok: false, reason: 'refresh returned no token', detail: data?.error?.message });
      return;
    }
    await writeIgToken({
      token: data.access_token,
      expiresIn: data.expires_in,
      refreshedAt: new Date().toISOString(),
    });
    res.status(200).json({ ok: true, expiresIn: data.expires_in });
  } catch (e) {
    res.status(200).json({ ok: false, reason: (e as Error)?.message || String(e) });
  }
}
