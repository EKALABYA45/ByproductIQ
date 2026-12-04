const TOKEN_KEY = 'byproductiq_access_token_v1';
const SESSION_KEY = 'byproductiq_proto_session_v1';

export function getApiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
}

export function getAccessToken() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return null;
  }
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token) {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const base = getApiBaseUrl();
  const token = getAccessToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  // If the backend middleware rejects an expired/invalid token, clear local session immediately
  if (
    res.status === 401 &&
    typeof window !== 'undefined' &&
    (token || data?.code === 'SESSION_EXPIRED') &&
    !String(path).startsWith('/api/auth/login')
  ) {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new CustomEvent('byproductiq:session-expired'));
  }

  return { ok: res.ok, status: res.status, data };
}
