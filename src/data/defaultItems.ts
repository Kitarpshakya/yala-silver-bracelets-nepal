// Default collection, used until the admin CMS (#/admin) saves a catalog to Vercel Blob.
// Final price = weight (g) × today's per-gram rate + jyala (making charge).
import type { Item } from '../types.js';

export const DEFAULT_ITEMS: Item[] = [
  { id: 'classic-rope', name: 'Classic Rope Bracelet', jyala: 2400, purity: 92.5, weight: 18, sizes: ['S', 'M', 'L', 'XL'], desc: 'Our signature twisted-rope weave, drawn from solid sterling wire and hand-polished to a soft lustre. Everyday weight, secure hook clasp.' },
  { id: 'om-kada', name: 'Om Engraved Kada', jyala: 3800, purity: 92.5, weight: 32, sizes: ['Adjustable'], desc: 'A traditional open kada, hand-engraved with the Om mantra along the outer band. Solid and substantial, with gently flared ends.' },
  { id: 'heavy-curb', name: 'Curb Chain, Heavy', jyala: 4800, purity: 92.5, weight: 41, sizes: ['M', 'L', 'XL'], desc: 'A heavy flat curb chain with hand-filed links and a lobster clasp. Our weightiest piece — made to be noticed.' },
  { id: 'braided-slim', name: 'Braided Slim Band', jyala: 1700, purity: 92.5, weight: 12, sizes: ['S', 'M', 'L'], desc: 'Fine three-strand braid in a slim profile. Light on the wrist — a first silver piece, or one for stacking.' },
  { id: 'snake-chain', name: 'Snake Chain Bracelet', jyala: 3300, purity: 92.5, weight: 22, sizes: ['S', 'M', 'L'], desc: 'Round snake-link chain with a liquid, fabric-like drape. Machine-drawn links, hand-finished clasp and polish.' },
  { id: 'temple-cuff', name: 'Temple Motif Cuff', jyala: 5000, purity: 92.5, weight: 36, sizes: ['Adjustable'], desc: 'An open cuff chased with a repeating temple-roof motif from the Kathmandu Valley. Each cuff is chased by hand — patterns vary slightly.' },
  { id: 'box-chain', name: 'Box Chain, Classic', jyala: 2500, purity: 92.5, weight: 16, sizes: ['S', 'M', 'L', 'XL'], desc: 'Crisp square box links with a clean geometric shine. A quiet, durable everyday chain.' },
  { id: 'rudraksha', name: 'Rudraksha & Silver Band', jyala: 5800, purity: 92.5, weight: 20, sizes: ['M', 'L'], desc: 'Genuine rudraksha beads set between sterling spacer beads on a solid silver frame. Traditional protection, worn modern.' },
];
