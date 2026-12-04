import { createServerSupabase } from './supabaseClient.js';

export function mapListingRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    title: row.title,
    materialName: row.material_name,
    category: row.category,
    description: row.description || '',
    quantity: Number(row.quantity ?? 0),
    unit: row.unit || 'kg',
    frequency: row.frequency || 'One-time',
    condition: row.condition || 'Clean & Dry',
    city: row.city,
    price: Number(row.price ?? 0),
    priceUnit: row.price_unit || 'per kg',
    negotiable: Boolean(row.negotiable),
    negotiableTerms: row.negotiable_terms || '',
    openToOffers: Boolean(row.open_to_offers),
    photos: Array.isArray(row.photos) ? row.photos : [],
    gradient:
      Array.isArray(row.gradient) && row.gradient.length >= 2
        ? [row.gradient[0], row.gradient[1]]
        : ['#1f6f5b', '#0f3d33'],
    status: row.status || 'active',
    hasAiReport: Boolean(row.has_ai_report),
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

/**
 * @param {Record<string, any>} [filters]
 * @param {string | null} [accessToken]
 */
export async function getListingsController(filters = {}, accessToken = null) {
  const supabase = createServerSupabase(accessToken);
  let query = supabase.from('listings').select('*').order('created_at', { ascending: false });

  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  } else if (filters.onlyActive === true || filters.onlyActive === 'true') {
    query = query.eq('status', 'active');
  }

  if (filters.sellerId) query = query.eq('seller_id', filters.sellerId);
  if (filters.category && filters.category !== 'all') query = query.eq('category', filters.category);
  if (filters.city && filters.city !== 'all') query = query.ilike('city', filters.city);
  if (filters.negotiableOnly === true || filters.negotiableOnly === 'true') {
    query = query.eq('negotiable', true);
  }

  const { data, error } = await query;
  if (error) {
    return { status: 400, payload: { ok: false, error: error.message } };
  }
  return {
    status: 200,
    payload: { ok: true, listings: (data || []).map(mapListingRow) },
  };
}

/**
 * @param {string} id
 * @param {string | null} [accessToken]
 */
export async function getListingByIdController(id, accessToken = null) {
  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase.from('listings').select('*').eq('id', id).single();
  if (error || !data) {
    return { status: 404, payload: { ok: false, error: 'Listing not found.' } };
  }
  return { status: 200, payload: { ok: true, listing: mapListingRow(data) } };
}

export async function createListingController(body, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
  } = await supabase.auth.getUser(accessToken);

  if (!user) return { status: 401, payload: { ok: false, error: 'Invalid session' } };

  const { data, error } = await supabase
    .from('listings')
    .insert({
      seller_id: user.id,
      seller_name: body.sellerName || user.user_metadata?.name || 'Seller',
      title: body.title || body.materialName,
      material_name: body.materialName || body.title,
      category: body.category,
      description: body.description || '',
      quantity: Number(body.quantity || 0),
      unit: body.unit || 'kg',
      frequency: body.frequency || 'One-time',
      condition: body.condition || 'Clean & Dry',
      city: body.city,
      price: body.openToOffers ? 0 : Number(body.price || 0),
      price_unit: body.priceUnit || `per ${body.unit || 'kg'}`,
      negotiable: Boolean(body.negotiable ?? true),
      negotiable_terms: body.negotiableTerms || '',
      open_to_offers: Boolean(body.openToOffers ?? true),
      photos: Array.isArray(body.photos) ? body.photos : [],
      gradient: Array.isArray(body.gradient) ? body.gradient : ['#1f6f5b', '#0f3d33'],
      status: 'active',
      has_ai_report: Boolean(body.hasAiReport),
      is_demo: false,
    })
    .select('*')
    .single();

  if (error) {
    console.error('[Supabase Create Listing Error]', error);
    return { status: 400, payload: { ok: false, error: error.message } };
  }
  return { status: 201, payload: { ok: true, listing: mapListingRow(data) } };
}

export async function updateListingController(id, updates, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const dbUpdates = {};
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.materialName !== undefined) dbUpdates.material_name = updates.materialName;
  if (updates.category !== undefined) dbUpdates.category = updates.category;
  if (updates.description !== undefined) dbUpdates.description = updates.description;
  if (updates.quantity !== undefined) dbUpdates.quantity = Number(updates.quantity);
  if (updates.unit !== undefined) dbUpdates.unit = updates.unit;
  if (updates.frequency !== undefined) dbUpdates.frequency = updates.frequency;
  if (updates.condition !== undefined) dbUpdates.condition = updates.condition;
  if (updates.city !== undefined) dbUpdates.city = updates.city;
  if (updates.price !== undefined) dbUpdates.price = Number(updates.price);
  if (updates.priceUnit !== undefined) dbUpdates.price_unit = updates.priceUnit;
  if (updates.negotiable !== undefined) dbUpdates.negotiable = Boolean(updates.negotiable);
  if (updates.negotiableTerms !== undefined) dbUpdates.negotiable_terms = updates.negotiableTerms;
  if (updates.openToOffers !== undefined) dbUpdates.open_to_offers = Boolean(updates.openToOffers);
  if (updates.photos !== undefined) dbUpdates.photos = updates.photos;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.hasAiReport !== undefined) dbUpdates.has_ai_report = Boolean(updates.hasAiReport);

  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase
    .from('listings')
    .update(dbUpdates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return { status: 200, payload: { ok: true, listing: mapListingRow(data) } };
}

export async function deleteListingController(id, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const { error } = await supabase.from('listings').delete().eq('id', id);

  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return { status: 200, payload: { ok: true } };
}

export async function toggleSavedListingController(listingId, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
  } = await supabase.auth.getUser(accessToken);
  if (!user) return { status: 401, payload: { ok: false, error: 'Invalid session' } };

  const { data: existing } = await supabase
    .from('saved_listings')
    .select('*')
    .eq('buyer_id', user.id)
    .eq('listing_id', listingId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from('saved_listings')
      .delete()
      .eq('buyer_id', user.id)
      .eq('listing_id', listingId);
    return { status: 200, payload: { ok: true, saved: false } };
  }

  const { error } = await supabase
    .from('saved_listings')
    .insert({ buyer_id: user.id, listing_id: listingId });
  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return { status: 200, payload: { ok: true, saved: true } };
}

export async function getSavedListingsController(accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
  } = await supabase.auth.getUser(accessToken);
  if (!user) return { status: 401, payload: { ok: false, error: 'Invalid session' } };

  const { data, error } = await supabase
    .from('saved_listings')
    .select('listing_id, listings(*)')
    .eq('buyer_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return { status: 400, payload: { ok: false, error: error.message } };

  const rows = data || [];
  const ids = rows.map((r) => r.listing_id).filter(Boolean);
  const listings = rows
    .map((r) => (r.listings ? mapListingRow(r.listings) : null))
    .filter(Boolean);

  return { status: 200, payload: { ok: true, ids, listings } };
}
