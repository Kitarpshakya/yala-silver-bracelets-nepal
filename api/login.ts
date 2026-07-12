// POST /api/login { password } → { ok }
// Lets the client verify the admin password without shipping it in the bundle.
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const expected = process.env.ADMIN_PASSWORD || 'silver123';
    res.status(200).json({ ok: body?.password === expected });
  } catch (e) {
    res.status(400).json({ error: 'bad request' });
  }
}
