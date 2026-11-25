import { DEMO_LISTINGS, INITIAL_SAVED_IDS_BY_BUYER } from '@/src/data/listings';
import { STORAGE_KEYS, readJson, writeJson, removeKey } from './storageHelper';

/**
 * Material Listings & Saved Items Service (localStorage prototype).
 *
 * SUPABASE PLUG-IN POINT:
 * Replace with queries against `listings` and `saved_listings` tables:
 *   supabase.from('listings').select('*, profiles(name, city, phone, show_phone)')
 *   supabase.from('saved_listings').upsert({ buyer_id, listing_id })
 */

function ensureListingsSeeded() {
  const existing = readJson(STORAGE_KEYS.LISTINGS, null);
  if (Array.isArray(existing) && existing.length > 0) {
    return existing;
  }
  writeJson(STORAGE_KEYS.LISTINGS, DEMO_LISTINGS);
  return DEMO_LISTINGS;
}

function ensureSavedSeeded() {
  const existing = readJson(STORAGE_KEYS.SAVED, null);
  if (existing && typeof existing === 'object') {
    return existing;
  }
  writeJson(STORAGE_KEYS.SAVED, INITIAL_SAVED_IDS_BY_BUYER);
  return INITIAL_SAVED_IDS_BY_BUYER;
}

export function getListings(filters = {}) {
  const all = ensureListingsSeeded();
  let items = [...all];

  if (filters.status && filters.status !== 'all') {
    items = items.filter((l) => l.status === filters.status);
  } else if (filters.onlyActive) {
    items = items.filter((l) => l.status === 'active');
  }

  if (filters.sellerId) {
    items = items.filter((l) => l.sellerId === filters.sellerId);
  }

  if (filters.category && filters.category !== 'all') {
    items = items.filter((l) => l.category === filters.category);
  }

  if (filters.city && filters.city !== 'all') {
    items = items.filter((l) => l.city.toLowerCase() === filters.city.toLowerCase());
  }

  if (filters.condition && filters.condition !== 'all') {
    items = items.filter((l) =>
      l.condition.toLowerCase().includes(filters.condition.toLowerCase())
    );
  }

  if (filters.negotiableOnly) {
    items = items.filter((l) => Boolean(l.negotiable || l.openToOffers));
  }

  if (filters.minQty !== undefined && filters.minQty !== '') {
    const minQ = Number(filters.minQty);
    if (!Number.isNaN(minQ)) {
      items = items.filter((l) => Number(l.quantity) >= minQ);
    }
  }

  if (filters.maxQty !== undefined && filters.maxQty !== '') {
    const maxQ = Number(filters.maxQty);
    if (!Number.isNaN(maxQ)) {
      items = items.filter((l) => Number(l.quantity) <= maxQ);
    }
  }

  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    const minP = Number(filters.minPrice);
    if (!Number.isNaN(minP)) {
      items = items.filter((l) => Number(l.price) >= minP);
    }
  }

  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    const maxP = Number(filters.maxPrice);
    if (!Number.isNaN(maxP)) {
      items = items.filter((l) => Number(l.price) <= maxP);
    }
  }

  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.materialName.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q)
    );
  }

  switch (filters.sort) {
    case 'price-asc':
      items.sort((a, b) => Number(a.price) - Number(b.price));
      break;
    case 'price-desc':
      items.sort((a, b) => Number(b.price) - Number(a.price));
      break;
    case 'qty-desc':
      items.sort((a, b) => Number(b.quantity) - Number(a.quantity));
      break;
    case 'newest':
    default:
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
  }

  return items;
}

export function getListingById(id) {
  const all = ensureListingsSeeded();
  return all.find((l) => l.id === id) || null;
}

export function getListingsBySeller(sellerId) {
  return getListings({ sellerId, sort: 'newest' });
}

export function createListing(data, seller) {
  const all = ensureListingsSeeded();
  const palettes = [
    ['#123D33', '#B7E36B'],
    ['#3D7BFF', '#FFD23F'],
    ['#FF4F9A', '#FFD23F'],
    ['#C8A26B', '#123D33'],
  ];
  const gradient = palettes[all.length % palettes.length];

  const newListing = {
    id: `lst-${Date.now()}`,
    sellerId: seller.id,
    sellerName: seller.name,
    title: data.title || data.materialName,
    materialName: data.materialName,
    category: data.category,
    description: data.description,
    quantity: Number(data.quantity) || 1,
    unit: data.unit || 'kg',
    frequency: data.frequency || 'One-time',
    condition: data.condition || 'Clean & Dry',
    city: data.city || seller.city || 'Bhubaneswar',
    price: data.openToOffers ? 0 : Number(data.price) || 0,
    priceUnit: data.priceUnit || `per ${data.unit || 'kg'}`,
    negotiable: Boolean(data.negotiable || data.openToOffers),
    negotiableTerms: data.negotiableTerms || '',
    openToOffers: Boolean(data.openToOffers),
    photos: Array.isArray(data.photos) ? data.photos : [],
    gradient,
    status: 'active',
    hasAiReport: Boolean(data.hasAiReport),
    isDemo: Boolean(seller.isDemo),
    createdAt: new Date().toISOString(),
  };

  const next = [newListing, ...all];
  writeJson(STORAGE_KEYS.LISTINGS, next);
  return newListing;
}

export function updateListing(id, updates) {
  const all = ensureListingsSeeded();
  const idx = all.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  const updated = { ...all[idx], ...updates, id: all[idx].id };
  all[idx] = updated;
  writeJson(STORAGE_KEYS.LISTINGS, all);
  return updated;
}

export function deleteListing(id) {
  const all = ensureListingsSeeded();
  const next = all.filter((l) => l.id !== id);
  writeJson(STORAGE_KEYS.LISTINGS, next);
  return true;
}

export function saveDraft(sellerId, draftData) {
  const map = readJson(STORAGE_KEYS.DRAFT, {});
  map[sellerId || 'anon'] = {
    ...draftData,
    updatedAt: new Date().toISOString(),
  };
  writeJson(STORAGE_KEYS.DRAFT, map);
}

export function getDraft(sellerId) {
  const map = readJson(STORAGE_KEYS.DRAFT, {});
  return map[sellerId || 'anon'] || null;
}

export function clearDraft(sellerId) {
  const map = readJson(STORAGE_KEYS.DRAFT, {});
  if (!sellerId) {
    removeKey(STORAGE_KEYS.DRAFT);
    return;
  }
  delete map[sellerId];
  writeJson(STORAGE_KEYS.DRAFT, map);
}

export function getSavedIds(buyerId) {
  if (!buyerId) return [];
  const map = ensureSavedSeeded();
  return Array.isArray(map[buyerId]) ? map[buyerId] : [];
}

export function toggleSave(buyerId, listingId) {
  if (!buyerId) return { saved: false, ids: [] };
  const map = ensureSavedSeeded();
  const current = Array.isArray(map[buyerId]) ? map[buyerId] : [];
  const exists = current.includes(listingId);
  const nextIds = exists
    ? current.filter((id) => id !== listingId)
    : [listingId, ...current];
  map[buyerId] = nextIds;
  writeJson(STORAGE_KEYS.SAVED, map);
  return { saved: !exists, ids: nextIds };
}

export function getSavedListings(buyerId) {
  const ids = getSavedIds(buyerId);
  const all = ensureListingsSeeded();
  return ids.map((id) => all.find((l) => l.id === id)).filter(Boolean);
}

export function getRecommendedForBuyer(buyer) {
  const active = getListings({ onlyActive: true, sort: 'newest' });
  if (!buyer) return active.slice(0, 6);
  const interests = Array.isArray(buyer.interests) ? buyer.interests : [];
  const city = (buyer.city || '').toLowerCase();

  const scored = active.map((item) => {
    let score = 0;
    if (interests.includes(item.category)) score += 3;
    if (city && item.city.toLowerCase() === city) score += 2;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.filter((s) => s.score > 0).slice(0, 6).map((s) => s.item);
}
