// GET /llms.txt (rewritten to /api/llms) — a plain-text, machine-first summary
// of the shop for answer engines and assistants: what we sell, how the price is
// derived, how to order, and the live catalogue with today's computed prices.
//
// This is the same information the storefront shows, in the form an LLM can use
// without executing JavaScript. See https://llmstxt.org.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { RATE_PATH, readDoc, readJson } from './_lib.js';
import { DEFAULT_ITEMS } from '../src/data/defaultItems.js';
import { FALLBACK_RATE, IG_HANDLE, IG_URL, WA_URL } from '../src/constants.js';
import type { Item, Rate } from '../src/types.js';
import { priceOf } from '../src/lib/pricing.js';
import { fmt } from '../src/lib/format.js';
import { FAQS, PHONE, SITE_DESC, SITE_NAME, productPath, stripSlash } from '../src/lib/seo.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  const proto = ((req.headers['x-forwarded-proto'] as string) || 'https').split(',')[0];
  const origin = stripSlash(process.env.SITE_URL || proto + '://' + host);

  const doc = await readDoc();
  const items: Item[] = Array.isArray(doc?.items) && doc.items.length ? doc.items : DEFAULT_ITEMS;
  const stored = await readJson(RATE_PATH);
  const rate: Rate = stored?.tenGram ? { ...stored, live: false } : FALLBACK_RATE;

  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESC}`,
    '',
    '## About',
    '',
    'Yala Silver Bracelet Nepal is a family silversmith shop in Lalitpur (Yala), Kathmandu Valley, Nepal,',
    'selling handcrafted 92.5% sterling silver (chaandi) bracelets — rope and box chains, curb chains,',
    'engraved kadas, chased cuffs and rudraksha bands. The pieces are woven, engraved and polished by hand',
    'in a Kathmandu workshop by Newar silversmiths.',
    '',
    '## How prices work',
    '',
    'Prices are not fixed and are never stored. For every piece:',
    '',
    '    price (NPR) = weight in grams × per-gram silver rate + jyala (making charge)',
    '',
    `Today's reference rate: NPR ${fmt(rate.tola)} per tola, NPR ${rate.tenGram.toLocaleString('en-IN')} per 10 g`,
    '(source: FENEGOSIDA, the Federation of Nepal Gold and Silver Dealers Association).',
    'Because the rate moves daily, quoted prices change daily. Weights are approximate — each piece is',
    'handmade — so the exact price is confirmed by message before delivery.',
    '',
    '## How to order',
    '',
    'There is no online checkout, cart or payment page. Orders are placed by message:',
    '',
    `- Instagram DM: ${IG_URL} (@${IG_HANDLE})`,
    `- WhatsApp: ${WA_URL} (${PHONE})`,
    '',
    'Each product page prepares an order message with the piece, size, quantity, computed price and a link.',
    'We reply within the day to confirm size, final weight, price and delivery.',
    '',
    '## Visit',
    '',
    'Shop: Lalitpur (Yala), Kathmandu Valley, Bagmati Province, Nepal. Workshop: Kathmandu.',
    'Customers can visit to see the pieces, be sized on the spot and watch the silversmiths work.',
    'Message before visiting and we will keep the piece ready.',
    '',
    '## Collection',
    '',
    ...items.map(
      (it) =>
        `- [${it.name}](${origin + productPath(it.id)}): ${it.purity ?? 92.5}% sterling silver, ` +
        `approx ${it.weight} g, sizes ${it.sizes.join(' / ')}, NPR ${fmt(priceOf(it, rate))} at today's rate. ` +
        (it.desc || '').replace(/\s+/g, ' ').trim(),
    ),
    '',
    '## FAQ',
    '',
    ...FAQS.flatMap(({ q, a }) => [`### ${q}`, '', a, '']),
    '## Links',
    '',
    `- [Storefront](${origin}/)`,
    `- [Sitemap](${origin}/sitemap.xml)`,
    '',
  ];

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(lines.join('\n'));
}
