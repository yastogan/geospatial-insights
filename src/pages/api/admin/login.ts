import type { APIRoute } from 'astro';
import { createAdminSessionCookie, type AdminEnvironment, verifyAdminPassword } from '../../../lib/auth';

export const prerender = false;

const json = (body: unknown, status = 200, cookie?: string) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(cookie ? { 'Set-Cookie': cookie } : {}),
  },
});

export const POST: APIRoute = async ({ locals, request, url }) => {
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'Invalid request origin.' }, 403);
  const env = (locals as typeof locals & { runtime?: { env?: AdminEnvironment } }).runtime?.env ?? {};
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 16) {
    return json({ error: 'Admin sign-in is not configured yet. Set the ADMIN_PASSWORD secret in Worker settings.' }, 503);
  }
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (!clientIp || !env.ADMIN_LOGIN_RATE_LIMIT) {
    return json({ error: 'Admin sign-in protection is not configured yet.' }, 503);
  }
  const { success } = await env.ADMIN_LOGIN_RATE_LIMIT.limit({ key: clientIp });
  if (!success) return json({ error: 'Too many sign-in attempts. Wait a minute and try again.' }, 429);

  let input: { password?: unknown };
  try { input = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  if (typeof input.password !== 'string' || !await verifyAdminPassword(input.password, env)) {
    return json({ error: 'The password is incorrect.' }, 401);
  }

  const cookie = await createAdminSessionCookie(env);
  if (!cookie) return json({ error: 'Admin sign-in is not configured.' }, 503);
  return json({ ok: true }, 200, cookie);
};
