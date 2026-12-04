import { createServerSupabase } from './supabaseClient.js';

export function mapMessageRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    senderRole: row.sender_role,
    senderName: row.sender_name,
    text: row.text,
    timestamp: row.timestamp || new Date().toISOString(),
  };
}

export function mapEnquiryRow(row) {
  if (!row) return null;
  const rawMsgs = Array.isArray(row.enquiry_messages) ? row.enquiry_messages : [];
  const messages = rawMsgs
    .map(mapMessageRow)
    .filter(Boolean)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    buyerCity: row.buyer_city || '',
    requestedQuantity: row.requested_quantity || '',
    status: row.status || 'sent',
    unreadForSeller: Boolean(row.unread_for_seller),
    unreadForBuyer: Boolean(row.unread_for_buyer),
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at || new Date().toISOString(),
    messages,
  };
}

export async function getEnquiriesController(accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase
    .from('enquiries')
    .select('*, enquiry_messages(*)')
    .order('created_at', { ascending: false });

  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return {
    status: 200,
    payload: { ok: true, enquiries: (data || []).map(mapEnquiryRow) },
  };
}

export async function createEnquiryController(body, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
  } = await supabase.auth.getUser(accessToken);
  if (!user) return { status: 401, payload: { ok: false, error: 'Invalid session' } };

  const initiatorRole = body.initiatorRole === 'seller' ? 'seller' : 'buyer';

  const { data: enquiry, error } = await supabase
    .from('enquiries')
    .insert({
      listing_id: body.listingId,
      listing_title: body.listingTitle,
      seller_id: body.sellerId,
      seller_name: body.sellerName,
      buyer_id: body.buyerId || user.id,
      buyer_name: body.buyerName,
      buyer_city: body.buyerCity || '',
      requested_quantity: body.requestedQuantity || '',
      status: 'sent',
      unread_for_seller: initiatorRole === 'buyer',
      unread_for_buyer: initiatorRole === 'seller',
      is_demo: false,
    })
    .select('*')
    .single();

  if (error || !enquiry) {
    console.error('[Supabase Create Enquiry Error]', error);
    return {
      status: 400,
      payload: { ok: false, error: error?.message || 'Failed to create enquiry.' },
    };
  }

  let messages = [];
  if (body.message) {
    const { data: msg } = await supabase
      .from('enquiry_messages')
      .insert({
        enquiry_id: enquiry.id,
        sender_role: initiatorRole,
        sender_name: body.senderName || body.buyerName,
        text: body.message,
      })
      .select('*')
      .single();
    if (msg) messages = [msg];
  }

  return {
    status: 201,
    payload: {
      ok: true,
      enquiry: mapEnquiryRow({ ...enquiry, enquiry_messages: messages }),
    },
  };
}

export async function respondEnquiryController(id, body, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const { error } = await supabase
    .from('enquiries')
    .update({
      status: body.status,
      unread_for_seller: false,
      unread_for_buyer: true,
    })
    .eq('id', id);

  if (error) return { status: 400, payload: { ok: false, error: error.message } };

  if (body.replyText && String(body.replyText).trim()) {
    await supabase.from('enquiry_messages').insert({
      enquiry_id: id,
      sender_role: 'seller',
      sender_name: body.sellerName || 'Seller',
      text: String(body.replyText).trim(),
    });
  }

  const { data: full } = await supabase
    .from('enquiries')
    .select('*, enquiry_messages(*)')
    .eq('id', id)
    .single();

  return { status: 200, payload: { ok: true, enquiry: mapEnquiryRow(full) } };
}

export async function sendEnquiryMessageController(id, body, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase
    .from('enquiry_messages')
    .insert({
      enquiry_id: id,
      sender_role: body.senderRole,
      sender_name: body.senderName,
      text: String(body.text || '').trim(),
    })
    .select('*')
    .single();

  if (error) return { status: 400, payload: { ok: false, error: error.message } };

  await supabase
    .from('enquiries')
    .update({
      unread_for_seller: body.senderRole === 'buyer',
      unread_for_buyer: body.senderRole === 'seller',
    })
    .eq('id', id);

  return { status: 201, payload: { ok: true, message: mapMessageRow(data) } };
}
