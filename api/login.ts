// POST /api/login { password } → { ok } | { ok: false, error }
// Lets the client verify the admin password without shipping it in the bundle.
// 401 wrong password · 429 too many wrong guesses · 503 ADMIN_PASSWORD unset.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authorize } from './_auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }
  let body: any;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch (e) {
    res.status(400).json({ ok: false, error: 'bad request' });
    return;
  }
  const auth = authorize(req.headers, body?.password);
  if (auth.ok) res.status(200).json({ ok: true });
  else res.status(auth.status).json({ ok: false, error: auth.error });
}
