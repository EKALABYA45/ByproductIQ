import { createServerSupabase } from './supabaseClient.js';

export function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    city: row.city || '',
    organizationName: row.organization_name || '',
    sellerType: row.seller_type || undefined,
    showPhone: row.show_phone ?? true,
    buyerType: row.buyer_type || undefined,
    interests: Array.isArray(row.interests) ? row.interests : [],
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export async function loginController({ email, password, expectedRole }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { status: 400, payload: { ok: false, error: 'Email and password are required.' } };
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error || !data?.user || !data?.session) {
    return {
      status: 401,
      payload: { ok: false, error: error?.message || 'Invalid email or password.' },
    };
  }

  const authedClient = createServerSupabase(data.session.access_token);
  const { data: profile, error: profileErr } = await authedClient
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  if (profileErr || !profile) {
    return {
      status: 404,
      payload: { ok: false, error: 'Account profile not found.' },
    };
  }

  if (expectedRole && profile.role !== expectedRole) {
    return {
      status: 403,
      payload: {
        ok: false,
        error: `This email belongs to a ${profile.role} account. Please use the ${profile.role} login page.`,
      },
    };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      user: mapProfileRow(profile),
      accessToken: data.session.access_token,
    },
  };
}

export async function registerController(payload) {
  const normalizedEmail = String(payload?.email || '').trim().toLowerCase();
  const normalizedPhone = String(payload?.phone || '').trim();
  const role = payload?.role === 'buyer' ? 'buyer' : 'seller';

  if (!normalizedEmail || !payload?.password || !payload?.name || !normalizedPhone) {
    return {
      status: 400,
      payload: { ok: false, error: 'Name, email, phone number, and password are required.' },
    };
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: payload.password,
    options: {
      data: {
        role,
        name: String(payload.name || '').trim(),
      },
    },
  });

  if (error || !data?.user) {
    return {
      status: 400,
      payload: { ok: false, error: error?.message || 'Could not create account.' },
    };
  }

  const accessToken = data.session?.access_token || null;
  const dbClient = createServerSupabase(accessToken);

  const profileInsert = {
    id: data.user.id,
    role,
    name: String(payload.name || '').trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    city: String(payload.city || '').trim(),
    organization_name: String(payload.organizationName || '').trim(),
    seller_type: role === 'seller' ? payload.sellerType || 'Individual / Household' : null,
    show_phone: role === 'seller',
    buyer_type: role === 'buyer' ? payload.buyerType || 'Independent Maker / Studio' : null,
    interests: role === 'buyer' && Array.isArray(payload.interests) ? payload.interests : [],
    is_demo: false,
  };

  const { data: inserted, error: insertErr } = await dbClient
    .from('profiles')
    .upsert(profileInsert, { onConflict: 'id' })
    .select('*')
    .single();

  if (insertErr) {
    return {
      status: 400,
      payload: {
        ok: false,
        error: insertErr.message || 'Account created, but failed to save profile.',
      },
    };
  }

  return {
    status: 201,
    payload: {
      ok: true,
      user: mapProfileRow(inserted),
      accessToken,
    },
  };
}

export async function sessionController(accessToken) {
  if (!accessToken) {
    return { status: 401, payload: { ok: false, user: null } };
  }

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(accessToken);

  if (error || !user) {
    return { status: 401, payload: { ok: false, user: null } };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    return { status: 404, payload: { ok: false, user: null } };
  }

  return { status: 200, payload: { ok: true, user: mapProfileRow(profile) } };
}

export async function updateProfileController(accessToken, updates) {
  if (!accessToken) {
    return { status: 401, payload: { ok: false, error: 'Unauthorized' } };
  }

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser(accessToken);

  if (userErr || !user) {
    return { status: 401, payload: { ok: false, error: 'Invalid session' } };
  }

  const dbUpdates = {};
  if (updates?.name !== undefined) dbUpdates.name = updates.name;
  if (updates?.phone !== undefined) dbUpdates.phone = updates.phone;
  if (updates?.city !== undefined) dbUpdates.city = updates.city;
  if (updates?.organizationName !== undefined) {
    dbUpdates.organization_name = updates.organizationName;
  }
  if (updates?.sellerType !== undefined) dbUpdates.seller_type = updates.sellerType;
  if (updates?.showPhone !== undefined) dbUpdates.show_phone = updates.showPhone;
  if (updates?.buyerType !== undefined) dbUpdates.buyer_type = updates.buyerType;
  if (updates?.interests !== undefined) dbUpdates.interests = updates.interests;

  const { data: updated, error } = await supabase
    .from('profiles')
    .update(dbUpdates)
    .eq('id', user.id)
    .select('*')
    .single();

  if (error || !updated) {
    console.error('[Supabase Update Profile Error]', error);
    return {
      status: 400,
      payload: { ok: false, error: error?.message || 'Failed to update profile.' },
    };
  }

  return { status: 200, payload: { ok: true, user: mapProfileRow(updated) } };
}

export async function logoutController(accessToken) {
  if (accessToken) {
    const supabase = createServerSupabase(accessToken);
    await supabase.auth.signOut().catch(() => {});
  }
  return { status: 200, payload: { ok: true } };
}

/**
 * @param {string} userId
 * @param {string | null} [accessToken]
 */
export async function getUserByIdController(userId, accessToken = null) {
  if (!userId) {
    return { status: 400, payload: { ok: false, error: 'Missing user ID.' } };
  }

  const supabase = createServerSupabase(accessToken);
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !profile) {
    return { status: 404, payload: { ok: false, error: 'User profile not found.' } };
  }

  return { status: 200, payload: { ok: true, user: mapProfileRow(profile) } };
}
