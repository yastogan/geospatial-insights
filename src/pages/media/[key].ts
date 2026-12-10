import type { APIRoute } from 'astro';
import { getDatabase } from '../../lib/content';

export const prerender = false;

export const GET: APIRoute = async ({ locals, params }) => {
  const db = getDatabase(locals);
  const key = params.key;
  if (!db || !key || key.includes('/')) return new Response('Not found', { status: 404 });
  const image = await db.prepare('SELECT content_type, data FROM media WHERE id = ?')
    .bind(key).first<{ content_type: string; data: ArrayBuffer | Uint8Array }>();
  if (!image) return new Response('Not found', { status: 404 });
  return new Response(image.data, {
    headers: {
      'Content-Type': image.content_type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
