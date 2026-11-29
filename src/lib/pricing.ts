// Prices are never stored — they are computed from the item's weight, today's
// per-gram silver rate, and the jyala (making charge). See CLAUDE.md.
import type { Item, Rate } from '../types.js';

export const perGramOf = (rate: Rate) => rate.tenGram / 10;

export const priceOf = (it: Item, rate: Rate) =>
  Math.round(it.weight * perGramOf(rate) + (it.jyala || 0));
