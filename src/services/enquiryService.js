import { DEMO_ENQUIRIES } from '@/src/data/enquiries';
import { STORAGE_KEYS, readJson, writeJson } from './storageHelper';

/**
 * Buyer-Seller Enquiry & Messaging Service (localStorage prototype).
 *
 * SUPABASE PLUG-IN POINT:
 * Replace with queries on `enquiries` and `enquiry_messages` tables with RLS:
 *   supabase.from('enquiries').select('*, enquiry_messages(*)').order('created_at', { ascending: false })
 */

function ensureEnquiriesSeeded() {
  const existing = readJson(STORAGE_KEYS.ENQUIRIES, null);
  if (Array.isArray(existing) && existing.length > 0) {
    return existing;
  }
  writeJson(STORAGE_KEYS.ENQUIRIES, DEMO_ENQUIRIES);
  return DEMO_ENQUIRIES;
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
    status: 'pending',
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
