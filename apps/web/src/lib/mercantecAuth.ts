import { getRefreshToken, savePkce, setTokens, takePkce } from '@/lib/auth';

const AUTH_ISSUER = (
  process.env.NEXT_PUBLIC_AUTH_ISSUER || 'https://auth.mercantec.tech'
).replace(/\/$/, '');

const CLIENT_ID =
  process.env.NEXT_PUBLIC_AUTH_CLIENT_ID?.trim() || 'evaluering';

const AUTHORIZE_URL = `${AUTH_ISSUER}/oauth/authorize`;
const TOKEN_URL = `${AUTH_ISSUER}/oauth/token`;

function redirectUri(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/auth/callback`;
}

function randomString(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return base64Url(arr);
}

function base64Url(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256(input: string): Promise<ArrayBuffer> {
  const data = new TextEncoder().encode(input);
  return crypto.subtle.digest('SHA-256', data);
}

export async function startMercantecLogin() {
  const verifier = randomString(64);
  const state = randomString(16);
  const challenge = base64Url(await sha256(verifier));
  savePkce(verifier, state);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(),
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    scope: 'openid profile',
  });

  // Fuld browser-navigation — ikke fetch
  window.location.assign(`${AUTHORIZE_URL}?${params.toString()}`);
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
};

async function postToken(body: URLSearchParams): Promise<TokenResponse> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    let message = 'Token-udveksling fejlede';
    try {
      const data = (await res.json()) as { error_description?: string; error?: string };
      message = data.error_description || data.error || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  return res.json() as Promise<TokenResponse>;
}

export async function finishMercantecLogin(code: string, state: string) {
  const pkce = takePkce();
  if (!pkce) {
    throw new Error('Manglende PKCE-session — prøv at logge ind igen');
  }
  if (pkce.state !== state) {
    throw new Error('Ugyldig state — login afbrudt');
  }

  const tokens = await postToken(
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: CLIENT_ID,
      code_verifier: pkce.verifier,
    }),
  );

  setTokens(tokens.access_token, tokens.refresh_token ?? null);
  return tokens;
}

export async function refreshMercantecTokens(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  try {
    const tokens = await postToken(
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refresh,
        client_id: CLIENT_ID,
      }),
    );
    setTokens(tokens.access_token, tokens.refresh_token ?? refresh);
    return tokens.access_token;
  } catch {
    return null;
  }
}

export function getAuthClientId() {
  return CLIENT_ID;
}
