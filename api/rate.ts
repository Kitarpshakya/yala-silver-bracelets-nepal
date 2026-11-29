// GET /api/rate → { tola, tenGram, live, asOf } — today's silver rate from
// FENEGOSIDA (Federation of Nepal Gold and Silver Dealers' Association).
//
// Source: the JSON API behind fenegosida.org's own rate board,
//   GET https://api.fenegosida.org/api/website/v1/Dashboard/today
// which returns rows like
//   { rateType: "असली चाँदी दर (१० ग्राम)", todayBaseRatePerGram: 2739.5, todayDate: "…" }
//   { rateType: "असली चाँदी दर (१ तोला)",   todayBaseRatePerGram: 3195,   todayDate: "…" }
// (despite the field name, the value is the price for the unit in rateType).
// The site itself is now a client-rendered app, so the old HTML scrape found
// nothing and the rate silently froze — this API is what the page reads.
//
// On failure (or a value that fails the sanity check) it falls back to the LAST
// good rate (persisted in Blob, served with live: false) and only uses the
// hardcoded seed when no rate has ever been stored.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { RATE_PATH, readJson, writeJson } from './_lib.js';

const SOURCE = 'https://api.fenegosida.org/api/website/v1/Dashboard/today';

// Ultimate seed used only until the first successful fetch is stored
// (FENEGOSIDA, 27 Nov 2026). Keep in sync with FALLBACK_RATE in src/constants.ts.
const SEED = { tola: 3195, tenGram: 2739.5 };

// 1 tola = 11.6638 g, so the tola price must be ~1.166 × the 10 g price. A wide
// band still catches a wrong row (gold, a typo, a unit mix-up) being picked up.
const TOLA_PER_10G = 1.16638;
const RATIO_TOLERANCE = 0.03;

interface Row {
  rateType?: string;
  todayBaseRatePerGram?: number | string;
  todayDate?: string;
}

const isSilver = (t: string) => /चाँदी|चांदी|चादी|silver/i.test(t);
const isTenGram = (t: string) => /१०\s*ग्राम|10\s*(g|gm|gram|grm)/i.test(t);
const isTola = (t: string) => /तोला|tola/i.test(t);

/** Pull { tola, tenGram, asOf } out of the API rows, or null if implausible. */
export function parseRate(rows: unknown): { tola: number; tenGram: number; asOf?: string } | null {
  if (!Array.isArray(rows)) return null;
  const silver = (rows as Row[]).filter((r) => typeof r?.rateType === 'string' && isSilver(r.rateType));
  const tenRow = silver.find((r) => isTenGram(r.rateType!));
  const tolaRow = silver.find((r) => isTola(r.rateType!));
  const tenGram = Number(tenRow?.todayBaseRatePerGram);
  const tola = Number(tolaRow?.todayBaseRatePerGram);
  if (!(tenGram > 0) || !(tola > 0)) return null;
  if (Math.abs(tola / tenGram / TOLA_PER_10G - 1) > RATIO_TOLERANCE) return null;
  const asOf = tenRow?.todayDate && !isNaN(Date.parse(tenRow.todayDate)) ? new Date(tenRow.todayDate).toISOString() : undefined;
  return { tola, tenGram, asOf };
}

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
  try {
    const r = await fetch(SOURCE, {
      headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (rate-fetcher)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error('FENEGOSIDA API HTTP ' + r.status);
    const parsed = parseRate(await r.json());
    if (parsed) {
      const asOf = parsed.asOf || new Date().toISOString();
      // Remember this good rate so a later failure can fall back to it.
      await writeJson(RATE_PATH, { tola: parsed.tola, tenGram: parsed.tenGram, asOf }).catch(() => {});
      res.status(200).json({ tola: parsed.tola, tenGram: parsed.tenGram, live: true, asOf });
      return;
    }
    console.error('FENEGOSIDA API: no plausible silver rate in response');
  } catch (e) {
    console.error('rate fetch failed', e);
  }
  // Short CDN cache on the fallback, so a recovered source shows up quickly.
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');
  res.status(200).json(await lastKnown());
}

// The most recent rate we ever fetched successfully, or the seed if none.
async function lastKnown() {
  const saved = await readJson(RATE_PATH);
  if (saved && saved.tola && saved.tenGram) {
    return { tola: saved.tola, tenGram: saved.tenGram, live: false, asOf: saved.asOf };
  }
  return { ...SEED, live: false };
}
