// Single source of truth for SEO / AEO metadata: titles, descriptions, and the
// schema.org JSON-LD graphs. Deliberately framework-free and browser-free so the
// serverless functions in /api (render, sitemap, llms) can import it too.
import type { Item, Rate } from '../types.js';
import { IG_HANDLE, IG_URL, WA_NUMBER, WA_URL } from '../constants.js';
import { priceOf } from './pricing.js';
import { fmt } from './format.js';

export const SITE_NAME = 'Yala Silver Bracelet Nepal';
export const SITE_TITLE = 'Yala Silver Bracelet Nepal — Handcrafted 92.5% Sterling Silver Bracelets';
export const SITE_DESC =
  "Handcrafted 92.5% sterling silver bracelets from Lalitpur, Nepal. Every piece is priced on its weight, the day's FENEGOSIDA silver rate and the jyala (making charge). Order on Instagram or WhatsApp.";

// Taken from the shop's Google Maps embed (see VisitShop.tsx).
export const GEO = { lat: 27.672847, lng: 85.324035 };
export const ADDRESS = { locality: 'Lalitpur', region: 'Bagmati Province', country: 'NP' };
export const PHONE = '+' + WA_NUMBER;

// Answer-engine content. These are the questions an assistant actually gets
// asked about a shop like this; the answers are short, factual and
// self-contained so they can be quoted whole. Rendered verbatim by <Faq> AND
// emitted as FAQPage JSON-LD — the two must stay in sync.
export const FAQS: { q: string; a: string }[] = [
  {
    q: 'Is the silver real?',
    a: 'Yes. Every bracelet is 92.5% sterling silver (chaandi) — the same standard as hallmarked sterling worldwide. The purity and approximate weight of each piece are shown on its page.',
  },
  {
    q: 'How is the price calculated?',
    a: "Price = weight in grams × today's per-gram silver rate + the jyala (making charge). The rate follows the official FENEGOSIDA daily silver price for Nepal, so prices move with the metal market and change from day to day.",
  },
  {
    q: 'How do I order?',
    a: 'There is no online checkout. Open any piece, choose a size and quantity, then send the prepared order message on Instagram DM or WhatsApp. We reply within the day to confirm size, final weight, price and delivery.',
  },
  {
    q: 'Where are you located?',
    a: 'The shop is in Lalitpur (Yala), in the Kathmandu Valley, Nepal, with the workshop in Kathmandu. You can visit to see the pieces, be sized on the spot and watch the silversmiths work — message us first and we will keep your piece ready.',
  },
  {
    q: 'Why is the weight approximate?',
    a: 'Each bracelet is made by hand, so the finished weight varies slightly from the listed figure. Because the price is calculated from the weight, the exact price is confirmed by message before delivery.',
  },
  {
    q: 'What sizes are available?',
    a: 'Each piece lists its own sizes — typically S, M, L and XL, and some pieces such as kadas and cuffs are adjustable. If your size is not listed, message us on Instagram or WhatsApp and we will tell you what is possible.',
  },
];

// ---------------------------------------------------------------- helpers

export const stripSlash = (u: string) => u.replace(/\/+$/, '');
export const absUrl = (origin: string, path: string) =>
  stripSlash(origin) + (path.startsWith('/') ? path : '/' + path);
export const productPath = (id: string) => '/product/' + encodeURIComponent(id);

/** Escape a string for use inside an HTML attribute or text node. */
export const esc = (s: string) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Serialize JSON-LD safely for embedding in a <script> tag. */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Collapse text to a single line of at most `max` characters. */
export function clamp(text: string, max = 155): string {
  const one = String(text).replace(/\s+/g, ' ').trim();
  if (one.length <= max) return one;
  return one.slice(0, max - 1).replace(/[\s,.;:—-]+$/, '') + '…';
}

// ---------------------------------------------------------------- per-page text

export const productTitle = (it: Item) =>
  `${it.name} — ${it.purity ?? 92.5}% Sterling Silver | ${SITE_NAME}`;

export function productDescription(it: Item, rate: Rate): string {
  const head = `${it.name} — handcrafted ${it.purity ?? 92.5}% sterling silver bracelet, about ${it.weight}g, NPR ${fmt(priceOf(it, rate))} at today's silver rate. `;
  return clamp(head + (it.desc || ''), 160);
}

// ---------------------------------------------------------------- JSON-LD

/** The shop itself — the entity every other node points back at. */
export function businessLd(origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': ['JewelryStore', 'Organization'],
    '@id': absUrl(origin, '/#business'),
    name: SITE_NAME,
    alternateName: 'Yala Silver Bracelets Nepal',
    url: stripSlash(origin) + '/',
    description: SITE_DESC,
    image: absUrl(origin, '/og-cover.jpg'),
    logo: absUrl(origin, '/og-cover.jpg'),
    telephone: PHONE,
    priceRange: 'NPR',
    currenciesAccepted: 'NPR',
    address: {
      '@type': 'PostalAddress',
      addressLocality: ADDRESS.locality,
      addressRegion: ADDRESS.region,
      addressCountry: ADDRESS.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: GEO.lat, longitude: GEO.lng },
    areaServed: { '@type': 'Country', name: 'Nepal' },
    knowsLanguage: ['en', 'ne'],
    sameAs: [IG_URL, WA_URL],
    makesOffer: {
      '@type': 'Offer',
      priceCurrency: 'NPR',
      itemOffered: {
        '@type': 'Product',
        name: 'Handcrafted 92.5% sterling silver bracelets',
        material: 'Sterling silver (92.5%)',
      },
    },
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'sales', url: IG_URL, availableLanguage: ['en', 'ne'] },
      { '@type': 'ContactPoint', contactType: 'customer support', telephone: PHONE, url: WA_URL, availableLanguage: ['en', 'ne'] },
    ],
  };
}

export function websiteLd(origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': absUrl(origin, '/#website'),
    url: stripSlash(origin) + '/',
    name: SITE_NAME,
    inLanguage: 'en',
    publisher: { '@id': absUrl(origin, '/#business') },
  };
}

export function faqLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

/** Product node for /product/:id. `image` must already be an absolute URL. */
export function productLd(it: Item, rate: Rate, origin: string, image?: string) {
  const url = absUrl(origin, productPath(it.id));
  const valid = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': url + '#product',
    name: it.name,
    description: (it.desc || '').replace(/\s+/g, ' ').trim() || SITE_DESC,
    sku: it.id,
    url,
    image: image ? [image] : undefined,
    material: `${it.purity ?? 92.5}% sterling silver`,
    category: 'Bracelets',
    weight: { '@type': 'QuantitativeValue', value: it.weight, unitCode: 'GRM' },
    size: it.sizes,
    brand: { '@type': 'Brand', name: SITE_NAME },
    offers: {
      '@type': 'Offer',
      url,
      price: priceOf(it, rate),
      priceCurrency: 'NPR',
      priceValidUntil: valid,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': absUrl(origin, '/#business') },
    },
  };
}

export function breadcrumbLd(it: Item, origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: stripSlash(origin) + '/' },
      { '@type': 'ListItem', position: 2, name: 'The collection', item: absUrl(origin, '/#collection') },
      { '@type': 'ListItem', position: 3, name: it.name, item: absUrl(origin, productPath(it.id)) },
    ],
  };
}

/** The collection grid, so the whole catalogue hangs off one node. */
export function itemListLd(items: Item[], rate: Rate, origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'The collection — handcrafted sterling silver bracelets',
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absUrl(origin, productPath(it.id)),
      name: it.name,
      item: {
        '@type': 'Product',
        name: it.name,
        url: absUrl(origin, productPath(it.id)),
        material: `${it.purity ?? 92.5}% sterling silver`,
        offers: {
          '@type': 'Offer',
          price: priceOf(it, rate),
          priceCurrency: 'NPR',
          availability: 'https://schema.org/InStock',
        },
      },
    })),
  };
}

export { IG_HANDLE, IG_URL, WA_URL };
