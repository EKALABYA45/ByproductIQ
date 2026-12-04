import { createServerSupabase, extractBearerToken } from '../controller/supabaseClient.js';

/**
 * Verifies the Bearer access token with Supabase Auth.
 * Returns { ok: true, user, accessToken } or { ok: false, status: 401, payload }.
 */
export async function verifySessionToken(accessToken) {
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      payload: {
        ok: false,
        code: 'SESSION_EXPIRED',
        error: 'Authentication required. Please sign in.',
      },
    };
  }

  try {
    const supabase = createServerSupabase(accessToken);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);

    if (error || !user) {
      return {
        ok: false,
        status: 401,
        payload: {
          ok: false,
          code: 'SESSION_EXPIRED',
          error: 'Session expired or invalid. Please sign in again.',
        },
      };
    }

    return { ok: true, user, accessToken };
  } catch {
    return {
      ok: false,
      status: 401,
      payload: {
        ok: false,
        code: 'SESSION_EXPIRED',
        error: 'Session verification failed. Please sign in again.',
      },
    };
  }
}

/**
 * Express middleware: verifies the user's session before executing the route controller.
 */
export async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  const check = await verifySessionToken(token);

  if (!check.ok) {
    res.status(check.status).json(check.payload);
    return;
  }

  req.user = check.user;
  req.accessToken = check.accessToken;
  next();
}

/**
 * Express middleware: attaches req.user & req.accessToken if a valid token is present,
 * without blocking public requests.
 */
export async function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (token) {
    const check = await verifySessionToken(token);
    if (check.ok) {
      req.user = check.user;
      req.accessToken = check.accessToken;
    }
  }
  next();
}
