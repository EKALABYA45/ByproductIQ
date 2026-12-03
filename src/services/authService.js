import {
  SEED_VERSION,
  STORAGE_KEYS,
  readJson,
  writeJson,
  removeKey,
} from './storageHelper';
import { ensureSeedSynced } from './seedSync';

export { SEED_VERSION };

/**
 * Auth & User Profile Service (localStorage prototype).
 *
 * SUPABASE PLUG-IN POINT:
 * Replace localStorage user lookups & session persistence with:
 *   const supabase = createBrowserClient(...)
 *   supabase.auth.signInWithPassword({ email, password })
 *   supabase.auth.signUp({ email, password, options: { data: profileFields } })
 *   supabase.from('profiles').select('*').eq('id', user.id).single()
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

export async function login({ email, password, expectedRole }) {
  // Simulate realistic async network latency
  await new Promise((resolve) => setTimeout(resolve, 420));

  const users = ensureUsersSeeded();
  const normalizedEmail = String(email || '').trim().toLowerCase();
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
  await new Promise((resolve) => setTimeout(resolve, 480));

  const users = ensureUsersSeeded();
  const normalizedEmail = String(payload.email || '').trim().toLowerCase();

  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return {
      ok: false,
      error: 'An account with this email already exists. Please log in instead.',
    };
  }

  const role = payload.role === 'buyer' ? 'buyer' : 'seller';
  const newUser = {
    id: `${role}-${Date.now()}`,
    role,
    name: String(payload.name || '').trim(),
    email: normalizedEmail,
    password: payload.password,
    phone: String(payload.phone || '').trim() || '+91 90000 00000',
    city: String(payload.city || '').trim(),
    organizationName: String(payload.organizationName || '').trim(),
    sellerType: role === 'seller' ? payload.sellerType || 'Individual / Household' : undefined,
    showPhone: role === 'seller' ? true : undefined,
    buyerType: role === 'buyer' ? payload.buyerType || 'Independent Maker / Studio' : undefined,
    interests: role === 'buyer' ? (Array.isArray(payload.interests) ? payload.interests : []) : undefined,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };

  const nextUsers = [newUser, ...users];
  writeJson(STORAGE_KEYS.USERS, nextUsers);

  const safeUser = sanitizeUser(newUser);
  writeJson(STORAGE_KEYS.SESSION, safeUser);
  return { ok: true, user: safeUser };
}

export function logout() {
  removeKey(STORAGE_KEYS.SESSION);
}

export async function updateProfile(userId, updates) {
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
