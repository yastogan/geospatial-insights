export type AdminEnvironment = {
  ADMIN_PASSWORD?: string;
  ADMIN_LOGIN_RATE_LIMIT?: {
    limit: (input: { key: string }) => Promise<{ success: boolean }>;
  };
};

const COOKIE_NAME = 'gis_admin_session';
const SESSION_SECONDS = 12 * 60 * 60;
const encoder = new TextEncoder();

function getAdminPassword(env: AdminEnvironment): string | null {
  return env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length >= 16 ? env.ADMIN_PASSWORD : null;
}

async function getSigningKey(password: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function encodeBase64Url(value: Uint8Array): string {
  let binary = '';
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(value: string): Uint8Array {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export async function verifyAdminPassword(candidate: string, env: AdminEnvironment): Promise<boolean> {
  const password = getAdminPassword(env);
  if (!password || candidate.length < 16 || candidate.length > 512) return false;
  const key = await getSigningKey(candidate);
  const expected = await crypto.subtle.sign('HMAC', await getSigningKey(password), encoder.encode('geospatial-insights-admin-password-v1'));
  return crypto.subtle.verify('HMAC', key, expected, encoder.encode('geospatial-insights-admin-password-v1'));
}

export async function isSiteAdmin(request: Request, env: AdminEnvironment): Promise<boolean> {
  const password = getAdminPassword(env);
  if (!password) return false;
  const cookieHeader = request.headers.get('Cookie') ?? '';
  const cookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const token = cookie?.slice(COOKIE_NAME.length + 1) ?? '';
  const [expiryText, signatureText, extra] = token.split('.');
  if (!expiryText || !signatureText || extra || !/^\d{10}$/.test(expiryText)) return false;
  const expiry = Number(expiryText);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiry) || expiry <= now || expiry > now + SESSION_SECONDS + 60) return false;
  try {
    return await crypto.subtle.verify('HMAC', await getSigningKey(password), decodeBase64Url(signatureText), encoder.encode(expiryText));
  } catch {
    return false;
  }
}

export async function createAdminSessionCookie(env: AdminEnvironment): Promise<string | null> {
  const password = getAdminPassword(env);
  if (!password) return null;
  const expiryText = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const signature = await crypto.subtle.sign('HMAC', await getSigningKey(password), encoder.encode(expiryText));
  return `${COOKIE_NAME}=${expiryText}.${encodeBase64Url(new Uint8Array(signature))}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
}

export function clearAdminSessionCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
