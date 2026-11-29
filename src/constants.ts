// Business + brand constants. Edit these to point the site at your accounts.
import type { Rate } from './types.js';

export const IG_HANDLE = 'silverbracelet_nepal';
export const WA_NUMBER = '9779843822912'; // country code + number, digits only

export const IG_URL = `https://www.instagram.com/${IG_HANDLE}/`;
export const WA_URL = `https://wa.me/${WA_NUMBER}`;

// Used until /api/rate returns the live FENEGOSIDA rate (and if it fails).
// FENEGOSIDA, 27 Nov 2026 — keep in sync with SEED in api/rate.ts.
export const FALLBACK_RATE: Rate = { tola: 3195, tenGram: 2739.5, live: false };
