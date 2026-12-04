import { STORAGE_KEYS, writeJson } from './storageHelper';
import { ensureSeedSynced } from './seedSync';
import { apiRequest, getAccessToken } from './apiClient';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function upsertLocalEnquiry(enquiry) {
  if (!enquiry?.id) return;
  const all = ensureEnquiriesSeeded();
  const idx = all.findIndex((e) => e.id === enquiry.id);
  const next = idx === -1 ? [enquiry, ...all] : all.map((e) => (e.id === enquiry.id ? enquiry : e));
  writeJson(STORAGE_KEYS.ENQUIRIES, next);
}

/**
 * Buyer-Seller Enquiry & Messaging Service (localStorage prototype).
 *
 * SUPABASE PLUG-IN POINT:
 * Replace with queries on `enquiries` and `enquiry_messages` tables with RLS:
 *   supabase.from('enquiries').select('*, enquiry_messages(*)').order('created_at', { ascending: false })
 */

function ensureEnquiriesSeeded() {
  return ensureSeedSynced().enquiries;
}

export function getEnquiriesForSeller(sellerId) {
  return ensureEnquiriesSeeded()
    .filter((e) => e.sellerId === sellerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getEnquiriesForBuyer(buyerId) {
  return ensureEnquiriesSeeded()
    .filter((e) => e.buyerId === buyerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getEnquiryById(id) {
  return ensureEnquiriesSeeded().find((e) => e.id === id) || null;
}

export function createEnquiry({ listing, buyer, requestedQuantity, message, initiatorRole = 'buyer' }) {
  const all = ensureEnquiriesSeeded();
  const senderName = initiatorRole === 'seller' ? listing.sellerName : buyer.name;
  const newEnquiry = {
    id: `enq-${Date.now()}`,
    listingId: listing.id,
    listingTitle: listing.title,
    sellerId: listing.sellerId,
    sellerName: listing.sellerName,
    buyerId: buyer.id,
    buyerName: buyer.name,
    buyerCity: buyer.city || 'India',
    requestedQuantity: requestedQuantity || `${listing.quantity} ${listing.unit}`,
    status: 'sent',
    unreadForSeller: initiatorRole === 'buyer',
    unreadForBuyer: initiatorRole === 'seller',
    isDemo: Boolean(buyer.isDemo || listing.isDemo),
    createdAt: new Date().toISOString(),
    messages: [
      {
        id: `msg-${Date.now()}`,
        senderRole: initiatorRole,
        senderName,
        text: message,
        timestamp: new Date().toISOString(),
      },
    ],
  };

  writeJson(STORAGE_KEYS.ENQUIRIES, [newEnquiry, ...all]);
  return newEnquiry;
}

export function respondToEnquiry(enquiryId, status, replyText, sellerName) {
  const all = ensureEnquiriesSeeded();
  const idx = all.findIndex((e) => e.id === enquiryId);
  if (idx === -1) return null;

  const existing = all[idx];
  const nextMessages = [...existing.messages];
  if (replyText && replyText.trim()) {
    nextMessages.push({
      id: `msg-${Date.now()}`,
      senderRole: 'seller',
      senderName: sellerName || existing.sellerName,
      text: replyText.trim(),
      timestamp: new Date().toISOString(),
    });
  }

  const updated = {
    ...existing,
    status,
    unreadForSeller: false,
    unreadForBuyer: true,
    messages: nextMessages,
  };
  all[idx] = updated;
  writeJson(STORAGE_KEYS.ENQUIRIES, all);
  return updated;
}

export function sendMessage(enquiryId, senderRole, senderName, text) {
  if (!text || !text.trim()) return null;
  const all = ensureEnquiriesSeeded();
  const idx = all.findIndex((e) => e.id === enquiryId);
  if (idx === -1) return null;

  const existing = all[idx];
  const updated = {
    ...existing,
    unreadForSeller: senderRole === 'buyer',
    unreadForBuyer: senderRole === 'seller',
    messages: [
      ...existing.messages,
      {
        id: `msg-${Date.now()}`,
        senderRole,
        senderName,
        text: text.trim(),
        timestamp: new Date().toISOString(),
      },
    ],
  };
  all[idx] = updated;
  writeJson(STORAGE_KEYS.ENQUIRIES, all);
  return updated;
}

export function getEnquiryCountsByListing(sellerId) {
  const enquiries = getEnquiriesForSeller(sellerId);
  const counts = {};
  for (const e of enquiries) {
    counts[e.listingId] = (counts[e.listingId] || 0) + 1;
  }
  return counts;
}

export async function fetchEnquiriesForSellerAsync(sellerId) {
  if (getAccessToken() && UUID_REGEX.test(String(sellerId || ''))) {
    try {
      const { ok, data } = await apiRequest('/api/enquiries', { method: 'GET' });
      if (ok && Array.isArray(data?.enquiries)) {
        data.enquiries.forEach(upsertLocalEnquiry);
        return data.enquiries.filter((e) => e.sellerId === sellerId);
      }
    } catch {
      // Fallback to local cache
    }
  }
  return getEnquiriesForSeller(sellerId);
}

export async function fetchEnquiriesForBuyerAsync(buyerId) {
  if (getAccessToken() && UUID_REGEX.test(String(buyerId || ''))) {
    try {
      const { ok, data } = await apiRequest('/api/enquiries', { method: 'GET' });
      if (ok && Array.isArray(data?.enquiries)) {
        data.enquiries.forEach(upsertLocalEnquiry);
        return data.enquiries.filter((e) => e.buyerId === buyerId);
      }
    } catch {
      // Fallback to local cache
    }
  }
  return getEnquiriesForBuyer(buyerId);
}

export async function createEnquiryAsync({
  listing,
  buyer,
  requestedQuantity,
  message,
  initiatorRole = 'buyer',
}) {
  if (
    getAccessToken() &&
    UUID_REGEX.test(String(listing?.id || '')) &&
    UUID_REGEX.test(String(buyer?.id || ''))
  ) {
    const senderName = initiatorRole === 'seller' ? listing.sellerName : buyer.name;
    const { ok, data } = await apiRequest('/api/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        listingId: listing.id,
        listingTitle: listing.title,
        sellerId: listing.sellerId,
        sellerName: listing.sellerName,
        buyerId: buyer.id,
        buyerName: buyer.name,
        buyerCity: buyer.city || 'India',
        requestedQuantity: requestedQuantity || `${listing.quantity} ${listing.unit}`,
        message,
        initiatorRole,
        senderName,
      }),
    });

    if (!ok || !data?.enquiry) {
      throw new Error(data?.error || 'Failed to send enquiry.');
    }

    upsertLocalEnquiry(data.enquiry);
    return data.enquiry;
  }

  return createEnquiry({ listing, buyer, requestedQuantity, message, initiatorRole });
}

export async function respondToEnquiryAsync(enquiryId, status, replyText, sellerName) {
  if (getAccessToken() && UUID_REGEX.test(String(enquiryId || ''))) {
    const { ok, data } = await apiRequest(
      `/api/enquiries/${encodeURIComponent(enquiryId)}/respond`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, replyText, sellerName }),
      }
    );

    if (!ok || !data?.enquiry) {
      throw new Error(data?.error || 'Failed to update enquiry.');
    }

    upsertLocalEnquiry(data.enquiry);
    return data.enquiry;
  }

  return respondToEnquiry(enquiryId, status, replyText, sellerName);
}

export async function sendMessageAsync(enquiryId, senderRole, senderName, text) {
  if (!text || !text.trim()) return null;

  if (getAccessToken() && UUID_REGEX.test(String(enquiryId || ''))) {
    const { ok, data } = await apiRequest(
      `/api/enquiries/${encodeURIComponent(enquiryId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ senderRole, senderName, text: text.trim() }),
      }
    );

    if (!ok || !data?.message) {
      throw new Error(data?.error || 'Failed to send message.');
    }

    const existing = getEnquiryById(enquiryId);
    if (existing) {
      const updated = {
        ...existing,
        unreadForSeller: senderRole === 'buyer',
        unreadForBuyer: senderRole === 'seller',
        messages: [...existing.messages, data.message],
      };
      upsertLocalEnquiry(updated);
      return updated;
    }
    return null;
  }

  return sendMessage(enquiryId, senderRole, senderName, text);
}
