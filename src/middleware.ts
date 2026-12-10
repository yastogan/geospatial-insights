import { defineMiddleware } from 'astro:middleware';
import { isSiteAdmin, type AdminEnvironment } from './lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;
  const adminPath = path === '/admin' || path.startsWith('/admin/')
    || path === '/api/admin' || path.startsWith('/api/admin/');
  if (!adminPath) return next();

  const loginRoute = path === '/admin/login' || path === '/api/admin/login';
  if (!loginRoute) {
    const env = (context.locals as typeof context.locals & { runtime?: { env?: AdminEnvironment } }).runtime?.env ?? {};
    if (!await isSiteAdmin(context.request, env)) {
      const apiPath = path === '/api/admin' || path.startsWith('/api/admin/');
      if (!apiPath) return context.redirect('/admin/login', 303);
      return new Response(JSON.stringify({ error: 'Sign in to continue.' }), {
        status: 401,
        headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(context.request.method)
      && context.request.headers.get('Origin') !== context.url.origin) {
      return new Response(JSON.stringify({ error: 'Requests must come from this website.' }), {
        status: 403,
        headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
  }

  const response = await next();
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store, private');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
});
