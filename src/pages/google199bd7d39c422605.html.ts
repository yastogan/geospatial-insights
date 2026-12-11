import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = () => new Response('google-site-verification: google199bd7d39c422605.html', {
  headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'public, max-age=3600',
  },
});
