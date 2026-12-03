import { DEMO_SELLERS } from '@/src/data/sellers';
import { DEMO_BUYERS } from '@/src/data/buyers';
import { DEMO_LISTINGS, INITIAL_SAVED_IDS_BY_BUYER } from '@/src/data/listings';
import { DEMO_ENQUIRIES } from '@/src/data/enquiries';
import {
  SEED_VERSION,
  STORAGE_KEYS,
  canUseStorage,
  readJson,
  writeJson,
} from './storageHelper';

/**
 * Versioned non-destructive seed merger.
 * When SEED_VERSION is higher than the stored version in localStorage,
 * new seed users, listings, saved IDs, and enquiries are merged in
 * WITHOUT wiping any existing or user-created data.
 */

function mergeById(existingList, seedList) {
  const current = Array.isArray(existingList) ? [...existingList] : [];
  const existingIds = new Set(current.map((item) => item?.id).filter(Boolean));

  for (const seedItem of seedList) {
    if (!existingIds.has(seedItem.id)) {
      current.push(seedItem);
      existingIds.add(seedItem.id);
    }
  }
  return current;
}

function mergeUsers(existingUsers, seedUsers) {
  const current = Array.isArray(existingUsers) ? [...existingUsers] : [];
  const existingIds = new Set(current.map((u) => u?.id).filter(Boolean));
  const existingEmails = new Set(
    current.map((u) => String(u?.email || '').toLowerCase()).filter(Boolean)
  );

  for (const seedUser of seedUsers) {
    const emailKey = String(seedUser.email || '').toLowerCase();
    if (!existingIds.has(seedUser.id) && !existingEmails.has(emailKey)) {
      current.push(seedUser);
      existingIds.add(seedUser.id);
      existingEmails.add(emailKey);
    }
  }
  return current;
}

function mergeSavedMap(existingMap, seedMap) {
  const merged =
    existingMap && typeof existingMap === 'object' ? { ...existingMap } : {};

  for (const [buyerId, ids] of Object.entries(seedMap)) {
    if (!Array.isArray(merged[buyerId])) {
      merged[buyerId] = [...ids];
    } else {
      const set = new Set(merged[buyerId]);
      for (const id of ids) {
        if (!set.has(id)) {
          merged[buyerId].push(id);
          set.add(id);
        }
      }
    }
  }
  return merged;
}

export function ensureSeedSynced() {
  const seedUsers = [...DEMO_SELLERS, ...DEMO_BUYERS];
  if (!canUseStorage()) {
    return {
      users: seedUsers,
      listings: DEMO_LISTINGS,
      saved: INITIAL_SAVED_IDS_BY_BUYER,
      enquiries: DEMO_ENQUIRIES,
    };
  }

  const storedVersionRaw = readJson(STORAGE_KEYS.SEED_VERSION, 0);
  const storedVersion = typeof storedVersionRaw === 'number' ? storedVersionRaw : 0;

  const existingUsers = readJson(STORAGE_KEYS.USERS, null);
  const existingListings = readJson(STORAGE_KEYS.LISTINGS, null);
  const existingSaved = readJson(STORAGE_KEYS.SAVED, null);
  const existingEnquiries = readJson(STORAGE_KEYS.ENQUIRIES, null);

  if (
    storedVersion >= SEED_VERSION &&
    Array.isArray(existingUsers) &&
    Array.isArray(existingListings) &&
    existingSaved &&
    Array.isArray(existingEnquiries)
  ) {
    return {
      users: existingUsers,
      listings: existingListings,
      saved: existingSaved,
      enquiries: existingEnquiries,
    };
  }

  const users = mergeUsers(existingUsers, seedUsers);
  const listings = mergeById(existingListings, DEMO_LISTINGS);
  const saved = mergeSavedMap(existingSaved, INITIAL_SAVED_IDS_BY_BUYER);
  const enquiries = mergeById(existingEnquiries, DEMO_ENQUIRIES);

  writeJson(STORAGE_KEYS.USERS, users);
  writeJson(STORAGE_KEYS.LISTINGS, listings);
  writeJson(STORAGE_KEYS.SAVED, saved);
  writeJson(STORAGE_KEYS.ENQUIRIES, enquiries);
  writeJson(STORAGE_KEYS.SEED_VERSION, SEED_VERSION);

  return { users, listings, saved, enquiries };
}
