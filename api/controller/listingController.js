import { createServerSupabase } from './supabaseClient.js';

/**
 * @param {Record<string, any>} [filters]
 * @param {string | null} [accessToken]
 */
export async function getListingsController(filters = {}, accessToken = null) {
  const supabase = createServerSupabase(accessToken);
  let query = supabase.from('listings').select('*').order('created_at', { ascending: false });

  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  } else if (filters.onlyActive) {
    query = query.eq('status', 'active');
  }

  if (filters.sellerId) query = query.eq('seller_id', filters.sellerId);
  if (filters.category && filters.category !== 'all') query = query.eq('category', filters.category);
  if (filters.city && filters.city !== 'all') query = query.ilike('city', filters.city);
  if (filters.negotiableOnly) query = query.eq('negotiable', true);

  const { data, error } = await query;
  if (error) {
    return { status: 400, payload: { ok: false, error: error.message } };
  }
  return { status: 200, payload: { ok: true, listings: data || [] } };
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
  return { status: 200, payload: { ok: true, listing: data } };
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
      title: body.title,
      material_name: body.materialName || body.title,
      category: body.category,
      description: body.description || '',
      quantity: Number(body.quantity || 0),
      unit: body.unit || 'kg',
      frequency: body.frequency || 'One-time batch',
      condition: body.condition || 'Clean & dry',
      city: body.city,
      price: Number(body.price || 0),
      price_unit: body.priceUnit || 'per kg',
      negotiable: Boolean(body.negotiable ?? true),
      negotiable_terms: body.negotiableTerms || '',
      open_to_offers: Boolean(body.openToOffers ?? true),
      photos: Array.isArray(body.photos) ? body.photos : [],
      status: 'active',
    })
    .select('*')
    .single();

  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return { status: 201, payload: { ok: true, listing: data } };
}

export async function updateListingController(id, updates, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase
    .from('listings')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return { status: 200, payload: { ok: true, listing: data } };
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
