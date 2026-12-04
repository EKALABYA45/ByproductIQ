import { createServerSupabase } from './supabaseClient.js';

export function getHealthController() {
  return {
    status: 200,
    payload: { ok: true, service: 'byproductiq-backend-api' },
  };
}

export async function getSupabaseHealthController() {
  try {
    const supabase = createServerSupabase();
    const { error } = await supabase.from('listings').select('id').limit(1);
    if (error) {
      return { status: 500, payload: { ok: false, error: error.message } };
    }
    return { status: 200, payload: { ok: true, supabase: 'connected' } };
  } catch (err) {
    return {
      status: 500,
      payload: { ok: false, error: err instanceof Error ? err.message : 'Unknown error' },
    };
  }
}
