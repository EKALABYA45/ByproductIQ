import {
  SEED_VERSION,
  STORAGE_KEYS,
  readJson,
  writeJson,
  removeKey,
} from './storageHelper';
import { ensureSeedSynced } from './seedSync';
import { apiRequest, getAccessToken, setAccessToken } from './apiClient';

export { SEED_VERSION };

/**
 * Auth & User Profile Service
 * Connects to backend `/api/auth/*` endpoints (with localStorage fallback for demo accounts).
 */

function ensureUsersSeeded() {
  return ensureSeedSynced().users;
}

function sanitizeUser(user) {
  if (!user) return null;
  const copy = { ...user };
  delete copy.password;
  return copy;
}

export function getDemoCredentials(role) {
  if (role === 'buyer') {
    return { email: 'buyer@demo.com', password: 'demo123' };
  }
  return { email: 'seller@demo.com', password: 'demo123' };
}

export function getSession() {
  const session = readJson(STORAGE_KEYS.SESSION, null);
  if (!session || !session.id) return null;
  const users = ensureUsersSeeded();
  const liveUser = users.find((u) => u.id === session.id);
  return sanitizeUser(liveUser || session);
}

export async function getSessionAsync() {
  const token = getAccessToken();
  if (token) {
    try {
      const { ok, data } = await apiRequest('/api/auth/session', { method: 'GET' });
      if (ok && data?.user) {
        writeJson(STORAGE_KEYS.SESSION, data.user);
        return data.user;
      }
      // Token was rejected (expired or invalid) — clear session and force re-login
      setAccessToken(null);
      removeKey(STORAGE_KEYS.SESSION);
      return null;
    } catch {
      // If network error, keep existing session temporarily
      return getSession();
    }
  }

  const localSession = getSession();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(localSession?.id || '')
  );
  // Real Supabase accounts must have a valid token; clear stale UUID sessions without a token
  if (isUuid) {
    removeKey(STORAGE_KEYS.SESSION);
    return null;
  }

  return localSession;
}

export async function login({ email, password, expectedRole }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  try {
    const { ok, status, data } = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: normalizedEmail, password, expectedRole }),
    });

    if (ok && data?.user) {
      if (data.accessToken) setAccessToken(data.accessToken);
      writeJson(STORAGE_KEYS.SESSION, data.user);
      return { ok: true, user: data.user };
    }

    if (status === 403) {
      return { ok: false, error: data?.error || 'Role mismatch.' };
    }
  } catch {
    // Fall back to local demo accounts if API is unreachable
  }

  // Fallback for seeded demo accounts in prototype mode
  const users = ensureUsersSeeded();
  const matched = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
  );

  if (!matched) {
    return {
      ok: false,
      error: 'Invalid email or password. Try the demo account button below.',
    };
  }

  if (expectedRole && matched.role !== expectedRole) {
    return {
      ok: false,
      error: `This email belongs to a ${matched.role} account. Please use the ${matched.role} login page.`,
    };
  }

  const safeUser = sanitizeUser(matched);
  writeJson(STORAGE_KEYS.SESSION, safeUser);
  return { ok: true, user: safeUser };
}

export async function register(payload) {
  try {
    const { ok, data } = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (ok && data?.user) {
      if (data.accessToken) setAccessToken(data.accessToken);
      writeJson(STORAGE_KEYS.SESSION, data.user);
      return { ok: true, user: data.user };
    }

    return {
      ok: false,
      error: data?.error || 'Could not create account. Please try again.',
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to reach the authentication server. Please try again.',
    };
  }
}

export async function logout() {
  try {
    if (getAccessToken()) {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    }
  } catch {
    // Ignore network errors during logout
  }
  setAccessToken(null);
  removeKey(STORAGE_KEYS.SESSION);
}

export async function verifyPassword(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  try {
    const { ok, data } = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: normalizedEmail, password }),
    });
    if (ok && data?.user) {
      if (data.accessToken) setAccessToken(data.accessToken);
      return { ok: true };
    }
  } catch {
    // Fall back to local demo check if offline
  }

  const users = ensureUsersSeeded();
  const matched = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
  );
  if (matched) {
    return { ok: true };
  }

  return { ok: false, error: 'Incorrect password. Please try again.' };
}

export async function updateProfile(userId, updates) {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(userId || '')
  );

  if (isUuid) {
    if (!getAccessToken()) {
      return {
        ok: false,
        error: 'Session token missing. Please log out and sign in again to update your profile.',
      };
    }

    try {
      const { ok, data } = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });

      if (!ok || !data?.user) {
        return { ok: false, error: data?.error || 'Failed to update profile.' };
      }

      const currentSession = readJson(STORAGE_KEYS.SESSION, null);
      if (currentSession && currentSession.id === userId) {
        writeJson(STORAGE_KEYS.SESSION, data.user);
      }
      return { ok: true, user: data.user };
    } catch {
      return { ok: false, error: 'Failed to reach server while updating profile.' };
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 260));
  const users = ensureUsersSeeded();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    return { ok: false, error: 'User account not found.' };
  }

  const updated = {
    ...users[idx],
    ...updates,
    id: users[idx].id,
    role: users[idx].role,
    email: users[idx].email,
  };

  users[idx] = updated;
  writeJson(STORAGE_KEYS.USERS, users);

  const currentSession = readJson(STORAGE_KEYS.SESSION, null);
  const safeUser = sanitizeUser(updated);
  if (currentSession && currentSession.id === userId) {
    writeJson(STORAGE_KEYS.SESSION, safeUser);
  }
  return { ok: true, user: safeUser };
}

export function getAllSellers() {
  return ensureUsersSeeded()
    .filter((u) => u.role === 'seller')
    .map(sanitizeUser);
}

export function getAllBuyers() {
  return ensureUsersSeeded()
    .filter((u) => u.role === 'buyer')
    .map(sanitizeUser);
}

export function getUserById(userId) {
  const users = ensureUsersSeeded();
  return sanitizeUser(users.find((u) => u.id === userId) || null);
}

export async function fetchUserByIdAsync(userId) {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(userId || '')
  );
  if (isUuid) {
    try {
      const { ok, data } = await apiRequest(`/api/auth/users/${encodeURIComponent(userId)}`, {
        method: 'GET',
      });
      if (ok && data?.user) {
        return data.user;
      }
    } catch {
      // Fallback to local cache
    }
  }
  return getUserById(userId);
}

export function getNotificationsForUser(user) {
  if (!user) return [];
  if (user.id === 'seller-rakesh') {
    return [
      {
        id: 'notif-rk1',
        title: 'Enquiry from Ananya Das (Cuttack)',
        detail: 'Requested 20 kg of Colourful Tailoring Fabric Scraps.',
        time: '1h ago',
        href: '/seller/enquiries',
        isDemo: true,
      },
      {
        id: 'notif-rk2',
        title: 'New enquiry on Clean PET Plastic Bottles',
        detail: 'Ananya Das requested 30 kg for a botanical installation.',
        time: '1d ago',
        href: '/seller/enquiries',
        isDemo: true,
      },
      {
        id: 'notif-rk3',
        title: 'Accepted pickup: Old Car Tyres',
        detail: '25 pieces confirmed with Ananya Das at Bhubaneswar yard.',
        time: '2d ago',
        href: '/seller/enquiries',
        isDemo: true,
      },
    ];
  }

  if (user.id === 'buyer-ananya') {
    return [
      {
        id: 'notif-an1',
        title: 'Enquiry accepted: Old Car Tyres',
        detail: 'Rakesh Nayak unlocked phone & WhatsApp pickup details.',
        time: '2h ago',
        href: '/buyer/enquiries',
        isDemo: true,
      },
      {
        id: 'notif-an2',
        title: 'New Bhubaneswar match: Glass Bottles',
        detail: '150 washed & crated bottles listed by Rakesh Nayak.',
        time: '1d ago',
        href: '/buyer/listing/lst-rakesh-5',
        isDemo: true,
      },
      {
        id: 'notif-an3',
        title: 'Saved listing update: Fabric Scraps',
        detail: 'Negotiable rate available for artisan groups (35 kg).',
        time: '2d ago',
        href: '/buyer/listing/lst-rakesh-6',
        isDemo: true,
      },
    ];
  }

  if (user.role === 'seller') {
    return [
      {
        id: 'notif-s1',
        title: 'New enquiry on Pine & Teak Offcuts',
        detail: 'Zoya Khan (Bhubaneswar) requested 40 kg for prototype organisers.',
        time: '2h ago',
        href: '/seller/enquiries',
        isDemo: true,
      },
      {
        id: 'notif-s2',
        title: 'AI report ready on PET Water Bottles',
        detail: '5 structured product ideas & 2 local buyer matches identified.',
        time: '1d ago',
        href: '/seller/items/lst-102/report',
        isDemo: true,
      },
      {
        id: 'notif-s3',
        title: 'Corrugated Carton inquiry waiting',
        detail: 'Karthik Reddy asked about weekly 120 kg pickup.',
        time: '1d ago',
        href: '/seller/enquiries',
        isDemo: true,
      },
    ];
  }

  return [
    {
      id: 'notif-b1',
      title: 'Enquiry accepted: Clear PET Bottles',
      detail: 'Aarav Pattnaik unlocked inspection details for your 25 kg request.',
      time: '3h ago',
      href: '/buyer/enquiries',
      isDemo: true,
    },
    {
      id: 'notif-b2',
      title: 'New match in Timber & Wood',
      detail: 'Untreated Pine & Teak Carpentry Offcuts listed in Bhubaneswar.',
      time: '1d ago',
      href: '/buyer/listing/lst-101',
      isDemo: true,
    },
    {
      id: 'notif-b3',
      title: 'Saved listing update',
      detail: 'Indigo Denim & Cotton Tailor Offcuts offers student/SHG discount.',
      time: '2d ago',
      href: '/buyer/listing/lst-106',
      isDemo: true,
    },
  ];
}
