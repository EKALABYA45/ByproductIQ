import { createClient } from '@supabase/supabase-js';

/**
 * Creates a server-side Supabase client.
 * When `accessToken` is provided, all queries run with that user's JWT so Postgres RLS applies.
 */
export function createServerSupabase(accessToken = null) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }

  const options = accessToken
    ? {
        global: {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      }
    : {};

  return createClient(url, key, options);
}

export function extractBearerToken(reqOrHeaders) {
  let authHeader = '';
  if (typeof reqOrHeaders?.get === 'function') {
    authHeader = reqOrHeaders.get('authorization') || '';
  } else if (reqOrHeaders?.headers) {
    authHeader =
      reqOrHeaders.headers.authorization || reqOrHeaders.headers.Authorization || '';
  }
  const match = String(authHeader).match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}
