// Vercel serverless function: fetches today's silver rate from FENEGOSIDA
// server-side (no CORS issues) and returns { tola, tenGram, live }.
// Falls back to the last-known rate if the fetch or parse fails.

const FALLBACK = { tola: 4510, tenGram: 3866.5, live: false };

import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
  try {
    const r = await fetch('https://www.fenegosida.org/', {
      headers: { 'User-Agent': 'Mozilla/5.0 (rate-fetcher)' },
      signal: AbortSignal.timeout(8000),
    });
    const html = await r.text();
    const text = html.replace(/<[^>]+>/g, ' ');
    const tenG = text.match(/SILVER\s+per\s+10\s+grm\s+Nrs\s*([\d,.]+)/i);
    const tola = text.match(/SILVER\s+per\s+1\s+tola[\s\S]{0,40}?([\d,][\d,.]+)/i);
    const t10 = tenG && parseFloat(tenG[1].replace(/,/g, ''));
    const tt = tola && parseFloat(tola[1].replace(/,/g, ''));
    if (t10 && tt) {
      res.status(200).json({ tola: tt, tenGram: t10, live: true });
      return;
    }
    res.status(200).json(FALLBACK);
  } catch (e) {
    res.status(200).json(FALLBACK);
  }
}
