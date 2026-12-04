import { STORAGE_KEYS, readJson, writeJson, removeKey } from './storageHelper';
import { ensureSeedSynced } from './seedSync';
import { doesBuyerMatchCategory } from './categoryMatcher';
import { apiRequest, getAccessToken } from './apiClient';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function upsertLocalListing(listing) {
  if (!listing?.id) return;
  const all = ensureListingsSeeded();
  const idx = all.findIndex((l) => l.id === listing.id);
  const next = idx === -1 ? [listing, ...all] : all.map((l) => (l.id === listing.id ? listing : l));
  writeJson(STORAGE_KEYS.LISTINGS, next);
}

/**
 * Material Listings & Saved Items Service (localStorage prototype).
 *
 * SUPABASE PLUG-IN POINT:
 * Replace with queries against `listings` and `saved_listings` tables:
 *   supabase.from('listings').select('*, profiles(name, city, phone, show_phone)')
 *   supabase.from('saved_listings').upsert({ buyer_id, listing_id })
 */

function ensureListingsSeeded() {
  return ensureSeedSynced().listings;
}

function ensureSavedSeeded() {
  return ensureSeedSynced().saved;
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
    if (doesBuyerMatchCategory(interests, item.category)) score += 3;
    if (city && item.city.toLowerCase() === city) score += 2;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.filter((s) => s.score > 0).slice(0, 6).map((s) => s.item);
}

export async function createListingAsync(data, seller) {
  if (getAccessToken() && UUID_REGEX.test(String(seller?.id || ''))) {
    const { ok, data: resData } = await apiRequest('/api/listings', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        sellerName: seller.name,
      }),
    });

    if (!ok || !resData?.listing) {
      throw new Error(resData?.error || 'Failed to save listing to database.');
    }

    upsertLocalListing(resData.listing);
    return resData.listing;
  }

  return createListing(data, seller);
}

export async function fetchListingsBySellerAsync(sellerId) {
  if (UUID_REGEX.test(String(sellerId || ''))) {
    try {
      const { ok, data } = await apiRequest(
        `/api/listings?sellerId=${encodeURIComponent(sellerId)}`,
        { method: 'GET' }
      );
      if (ok && Array.isArray(data?.listings)) {
        data.listings.forEach(upsertLocalListing);
        return data.listings;
      }
    } catch {
      // Fallback to local cache
    }
  }
  return getListingsBySeller(sellerId);
}

export async function fetchListingsAsync(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.onlyActive) params.set('onlyActive', 'true');
    if (filters.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters.sellerId) params.set('sellerId', filters.sellerId);
    if (filters.category && filters.category !== 'all') params.set('category', filters.category);
    if (filters.city && filters.city !== 'all') params.set('city', filters.city);
    if (filters.negotiableOnly) params.set('negotiableOnly', 'true');

    const qs = params.toString();
    const { ok, data } = await apiRequest(`/api/listings${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
    if (ok && Array.isArray(data?.listings)) {
      if (filters.onlyActive && !filters.sellerId) {
        // Replace all cached Supabase (UUID) listings with the live active list
        // so unlisted/paused/sold/deleted items are removed from local cache.
        const current = ensureListingsSeeded();
        const demoOnly = current.filter((l) => !UUID_REGEX.test(String(l.id || '')));
        writeJson(STORAGE_KEYS.LISTINGS, [...data.listings, ...demoOnly]);
      } else {
        data.listings.forEach(upsertLocalListing);
      }
    }
  } catch {
    // Keep local listings if offline
  }
  return getListings(filters);
}

export async function fetchListingByIdAsync(id) {
  if (UUID_REGEX.test(String(id || ''))) {
    try {
      const { ok, data } = await apiRequest(`/api/listings/${encodeURIComponent(id)}`, {
        method: 'GET',
      });
      if (ok && data?.listing) {
        upsertLocalListing(data.listing);
        return data.listing;
      }
    } catch {
      // Fallback to local cache
    }
  }
  return getListingById(id);
}

export async function updateListingAsync(id, updates) {
  if (getAccessToken() && UUID_REGEX.test(String(id || ''))) {
    const { ok, data } = await apiRequest(`/api/listings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    if (ok && data?.listing) {
      upsertLocalListing(data.listing);
      return data.listing;
    }
  }
  return updateListing(id, updates);
}

export async function deleteListingAsync(id) {
  if (getAccessToken() && UUID_REGEX.test(String(id || ''))) {
    const { ok } = await apiRequest(`/api/listings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!ok) return false;
  }
  return deleteListing(id);
}

export async function fetchSavedListingsAsync(buyerId) {
  if (getAccessToken() && UUID_REGEX.test(String(buyerId || ''))) {
    try {
      const { ok, data } = await apiRequest('/api/listings/saved', { method: 'GET' });
      if (ok && Array.isArray(data?.ids) && Array.isArray(data?.listings)) {
        data.listings.forEach(upsertLocalListing);
        const map = ensureSavedSeeded();
        map[buyerId] = data.ids;
        writeJson(STORAGE_KEYS.SAVED, map);
        return data.listings;
      }
    } catch {
      // Fallback to local cache
    }
  }
  return getSavedListings(buyerId);
}

export async function fetchSavedIdsAsync(buyerId) {
  if (getAccessToken() && UUID_REGEX.test(String(buyerId || ''))) {
    try {
      const { ok, data } = await apiRequest('/api/listings/saved', { method: 'GET' });
      if (ok && Array.isArray(data?.ids)) {
        if (Array.isArray(data?.listings)) {
          data.listings.forEach(upsertLocalListing);
        }
        const map = ensureSavedSeeded();
        map[buyerId] = data.ids;
        writeJson(STORAGE_KEYS.SAVED, map);
        return data.ids;
      }
    } catch {
      // Fallback to local cache
    }
  }
  return getSavedIds(buyerId);
}

export async function toggleSaveAsync(buyerId, listingId) {
  if (
    getAccessToken() &&
    UUID_REGEX.test(String(buyerId || '')) &&
    UUID_REGEX.test(String(listingId || ''))
  ) {
    const { ok, data } = await apiRequest(
      `/api/listings/${encodeURIComponent(listingId)}/save`,
      { method: 'POST' }
    );
    if (ok && typeof data?.saved === 'boolean') {
      const map = ensureSavedSeeded();
      const current = Array.isArray(map[buyerId]) ? map[buyerId] : [];
      const nextIds = data.saved
        ? [listingId, ...current.filter((id) => id !== listingId)]
        : current.filter((id) => id !== listingId);
      map[buyerId] = nextIds;
      writeJson(STORAGE_KEYS.SAVED, map);
      return { saved: data.saved, ids: nextIds };
    }
  }
  return toggleSave(buyerId, listingId);
}
