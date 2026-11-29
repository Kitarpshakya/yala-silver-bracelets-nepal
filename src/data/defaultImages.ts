// Bundled sample imagery (SVGs in /public/dummy) shown until the admin uploads
// real photos. Merged UNDER the catalog's images map in CatalogContext, so any
// uploaded image overrides its dummy and the dummy paths are never persisted.
export const DEFAULT_IMAGES: Record<string, string> = {
  'brand-logo': '/dummy/logo.svg',
  'hero-photo': '/dummy/hero.svg',
  'craft-photo': '/dummy/craft.svg',
  'shop-photo': '/dummy/shop.svg',
  'ig-1': '/dummy/ig-1.svg',
  'ig-2': '/dummy/ig-2.svg',
  'ig-3': '/dummy/ig-3.svg',
  'ig-4': '/dummy/ig-4.svg',
  'ig-5': '/dummy/ig-5.svg',
  'ig-6': '/dummy/ig-6.svg',
  // Card photos for the default collection (modal photos fall back to these).
  'photo-classic-rope': '/dummy/item-classic-rope.svg',
  'photo-om-kada': '/dummy/item-om-kada.svg',
  'photo-heavy-curb': '/dummy/item-heavy-curb.svg',
  'photo-braided-slim': '/dummy/item-braided-slim.svg',
  'photo-snake-chain': '/dummy/item-snake-chain.svg',
  'photo-temple-cuff': '/dummy/item-temple-cuff.svg',
  'photo-box-chain': '/dummy/item-box-chain.svg',
  'photo-rudraksha': '/dummy/item-rudraksha.svg',
};
