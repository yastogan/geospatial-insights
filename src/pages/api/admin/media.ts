import type { APIRoute } from 'astro';
import { getDatabase } from '../../../lib/content';

export const prerender = false;

export const POST: APIRoute = async ({ locals, request }) => {
  const db = getDatabase(locals);
  if (!db) return Response.json({ error: 'Content database is not configured.' }, { status: 503 });

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'Choose an image to upload.' }, { status: 400 });
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowed.has(file.type)) return Response.json({ error: 'Upload a JPG, PNG or WebP image.' }, { status: 415 });
  if (file.size > 1_800_000) return Response.json({ error: 'The optimized image must be under 1.8 MB. Try a smaller image.' }, { status: 413 });

  const id = crypto.randomUUID();
  try {
    await db.prepare('INSERT INTO media (id, content_type, data) VALUES (?, ?, ?)')
      .bind(id, file.type, await file.arrayBuffer()).run();
    return Response.json({ url: `/media/${id}` }, { status: 201 });
  } catch {
    return Response.json({ error: 'Could not store this image.' }, { status: 500 });
  }
};
