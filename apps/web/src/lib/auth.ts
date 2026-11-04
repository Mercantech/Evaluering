const ACCESS_KEY = 'eval_access_token';
const REFRESH_KEY = 'eval_refresh_token';
const PKCE_VERIFIER_KEY = 'eval_pkce_verifier';
const PKCE_STATE_KEY = 'eval_pkce_state';

function store(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage;
}

export function getToken(): string | null {
  return store()?.getItem(ACCESS_KEY) ?? null;
}

export function getRefreshToken(): string | null {
  return store()?.getItem(REFRESH_KEY) ?? null;
}

export function setTokens(accessToken: string, refreshToken?: string | null) {
  const s = store();
  if (!s) return;
  s.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) {
    s.setItem(REFRESH_KEY, refreshToken);
  }
}

/** @deprecated brug setTokens */
export function setToken(token: string) {
  setTokens(token);
}

export function clearToken() {
  const s = store();
  if (!s) return;
  s.removeItem(ACCESS_KEY);
  s.removeItem(REFRESH_KEY);
  // Ryd også evt. gammel localStorage-token
  try {
    window.localStorage.removeItem('eval_platform_token');
  } catch {
    /* ignore */
  }
}

export function savePkce(verifier: string, state: string) {
  const s = store();
  if (!s) return;
  s.setItem(PKCE_VERIFIER_KEY, verifier);
  s.setItem(PKCE_STATE_KEY, state);
}

export function takePkce(): { verifier: string; state: string } | null {
  const s = store();
  if (!s) return null;
  const verifier = s.getItem(PKCE_VERIFIER_KEY);
  const state = s.getItem(PKCE_STATE_KEY);
  s.removeItem(PKCE_VERIFIER_KEY);
  s.removeItem(PKCE_STATE_KEY);
  if (!verifier || !state) return null;
  return { verifier, state };
}
