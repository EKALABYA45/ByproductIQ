import { hasManifestImage } from './imageManifestHelper';

const MATERIAL_PHOTO_RULES = [
  { match: ['tyre', 'tire'], path: '/listings/old-tyres-pile.jpg' },
  { match: ['egg tray', 'egg carton', 'pulp tray'], path: '/listings/egg-trays-stack.jpg' },
  { match: ['pet', 'water bottle', 'plastic bottle'], path: '/listings/plastic-bottles-bag.jpg' },
  { match: ['plastic bag', 'ldpe', 'polybag'], path: '/products/plastic-bag-wall-art.jpg' },
  { match: ['cardboard', 'corrugated', 'carton'], path: '/listings/cardboard-sheets.jpg' },
  { match: ['glass bottle', 'wine bottle', 'beverage bottle'], path: '/listings/glass-bottles-crate.jpg' },
  { match: ['fabric', 'denim', 'tailor', 'sari', 'hosiery'], path: '/listings/fabric-scraps-heap.jpg' },
  { match: ['jute', 'burlap'], path: '/products/jute-sack-planter.jpg' },
  { match: ['wood', 'timber', 'pine', 'teak', 'pallet'], path: '/products/wood-offcut-toys.jpg' },
  { match: ['marble', 'granite', 'tile', 'ceramic'], path: '/products/marble-mosaic-coasters.jpg' },
  { match: ['coconut'], path: '/products/coconut-shell-bowl.jpg' },
  { match: ['newspaper', 'magazine', 'newsprint'], path: '/products/newspaper-paper-beads.jpg' },
  { match: ['tin can', 'aluminium can', 'soda can'], path: '/products/can-lantern.jpg' },
  { match: ['pcb', 'circuit board', 'e-waste', 'ewaste'], path: '/products/ewaste-circuit-art.jpg' },
  { match: ['wire', 'cable'], path: '/products/used-wire-copper.jpg' },
  { match: ['candle', 'wax'], path: '/products/candle-wax-recycled-candles.jpg' },
];

const CATEGORY_FALLBACK_PHOTOS = {
  Rubber: '/listings/old-tyres-pile.jpg',
  'Paper & Pulp': '/listings/cardboard-sheets.jpg',
  Plastics: '/listings/plastic-bottles-bag.jpg',
  Glass: '/listings/glass-bottles-crate.jpg',
  Textiles: '/listings/fabric-scraps-heap.jpg',
  'Timber & Wood': '/products/wood-offcut-toys.jpg',
  'Stone & Ceramic': '/products/marble-mosaic-coasters.jpg',
  'Agri-Waste': '/products/coconut-shell-bowl.jpg',
  Metals: '/products/can-lantern.jpg',
  'Organic & Wax': '/products/candle-wax-recycled-candles.jpg',
};

export function resolveListingPhoto(listing) {
  const explicit = listing?.photos?.[0];
  if (explicit && hasManifestImage(explicit)) {
    return explicit;
  }

  const text = `${listing?.materialName || ''} ${listing?.title || ''}`.toLowerCase();
  for (const rule of MATERIAL_PHOTO_RULES) {
    if (rule.match.some((kw) => text.includes(kw)) && hasManifestImage(rule.path)) {
      return rule.path;
    }
  }

  const catPath = CATEGORY_FALLBACK_PHOTOS[listing?.category || ''];
  if (catPath && hasManifestImage(catPath)) {
    return catPath;
  }

  return null;
}
