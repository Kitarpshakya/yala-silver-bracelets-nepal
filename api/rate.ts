// Vercel serverless function: fetches today's silver rate from FENEGOSIDA
// server-side (no CORS issues) and returns { tola, tenGram, live, asOf }.
// On failure it falls back to the LAST successfully-scraped rate (persisted in
// Blob) — i.e. yesterday's price — and only uses the hardcoded seed when no
// rate has ever been stored.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { RATE_PATH, readJson, writeJson } from './_lib';

// Ultimate seed used only until the first successful scrape is stored.
const SEED = { tola: 4510, tenGram: 3866.5 };

export default async function handler(_req: VercelRequest, res: VercelResponse) {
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
      // Remember this good rate so a later failure can fall back to it.
      const asOf = new Date().toISOString();
      writeJson(RATE_PATH, { tola: tt, tenGram: t10, asOf }).catch(() => {});
      res.status(200).json({ tola: tt, tenGram: t10, live: true, asOf });
      return;
    }
    res.status(200).json(await lastKnown());
  } catch (e) {
    res.status(200).json(await lastKnown());
  }
}

// The most recent rate we ever scraped successfully, or the seed if none.
async function lastKnown() {
  const saved = await readJson(RATE_PATH);
  if (saved && saved.tola && saved.tenGram) {
    return { tola: saved.tola, tenGram: saved.tenGram, live: false, asOf: saved.asOf };
  }
  return { ...SEED, live: false };
}
