/**
 * Internal localStorage helper used ONLY by /src/services/*.js.
 * Pages and components never touch localStorage directly.
 */

export const SEED_VERSION = 2;

export const STORAGE_KEYS = {
  SESSION: 'byproductiq_proto_session_v1',
  SEED_VERSION: 'byproductiq_proto_seed_version',
  USERS: 'byproductiq_proto_users_v1',
  LISTINGS: 'byproductiq_proto_listings_v1',
  ENQUIRIES: 'byproductiq_proto_enquiries_v1',
  SAVED: 'byproductiq_proto_saved_v1',
  REPORTS: 'byproductiq_proto_ai_reports_v2',
  CHAT: 'byproductiq_chat_history_v1',
  DRAFT: 'byproductiq_proto_seller_draft_v1',
};

export function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readJson(key, fallback) {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

export function removeKey(key) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}
