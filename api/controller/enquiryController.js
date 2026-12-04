import { createServerSupabase } from './supabaseClient.js';

export async function getEnquiriesController(accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase
    .from('enquiries')
    .select('*, enquiry_messages(*)')
    .order('created_at', { ascending: false });

  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return { status: 200, payload: { ok: true, enquiries: data || [] } };
}

export async function createEnquiryController(body, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
  } = await supabase.auth.getUser(accessToken);
  if (!user) return { status: 401, payload: { ok: false, error: 'Invalid session' } };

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
    })
    .select('*')
    .single();

  if (error || !enquiry) {
    return { status: 400, payload: { ok: false, error: error?.message || 'Failed to create enquiry.' } };
  }

  if (body.message) {
    await supabase.from('enquiry_messages').insert({
      enquiry_id: enquiry.id,
      sender_role: body.initiatorRole || 'buyer',
      sender_name: body.senderName || body.buyerName,
      text: body.message,
    });
  }

  return { status: 201, payload: { ok: true, enquiry } };
}

export async function respondEnquiryController(id, body, accessToken) {
  if (!accessToken) return { status: 401, payload: { ok: false, error: 'Unauthorized' } };

  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase
    .from('enquiries')
    .update({ status: body.status })
    .eq('id', id)
    .select('*')
    .single();

  if (error) return { status: 400, payload: { ok: false, error: error.message } };

  if (body.replyText) {
    await supabase.from('enquiry_messages').insert({
      enquiry_id: id,
      sender_role: 'seller',
      sender_name: body.sellerName || 'Seller',
      text: body.replyText,
    });
  }

  return { status: 200, payload: { ok: true, enquiry: data } };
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
      text: body.text,
    })
    .select('*')
    .single();

  if (error) return { status: 400, payload: { ok: false, error: error.message } };
  return { status: 201, payload: { ok: true, message: data } };
}
