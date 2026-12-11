import type { APIRoute } from 'astro';
import { getDatabase } from '../../../lib/content';

export const prerender = false;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const slugify = (value: string) => value.normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);

export const GET: APIRoute = async ({ locals, url }) => {
  const db = getDatabase(locals);
  if (!db) return json({ error: 'Content database is not configured.' }, 503);
  const kind = url.searchParams.get('kind') === 'project' ? 'project' : 'article';
  const result = await db.prepare('SELECT * FROM content WHERE kind = ? ORDER BY updated_at DESC, id DESC')
    .bind(kind).all();
  return json(result.results ?? []);
};

export const POST: APIRoute = async ({ locals, request }) => {
  const db = getDatabase(locals);
  if (!db) return json({ error: 'Content database is not configured.' }, 503);
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return json({ error: 'Invalid request body.' }, 400); }

  const kind = input.kind === 'project' ? 'project' : input.kind === 'article' ? 'article' : null;
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, 200) : '';
  const enteredSlug = typeof input.slug === 'string' ? slugify(input.slug) : '';
  const slug = enteredSlug || slugify(title) || `${kind ?? 'content'}-${Date.now()}`;
  if (!kind) return json({ error: 'Choose articles or projects.' }, 400);
  if (!title) return json({ error: 'Enter a title before saving.' }, 400);

  const text = (key: string, max = 12000) => typeof input[key] === 'string' ? (input[key] as string).trim().slice(0, max) : '';
  const numberOrNull = (key: string) => Number.isFinite(Number(input[key])) && input[key] !== '' && input[key] != null ? Math.round(Number(input[key])) : null;
  const flag = (key: string) => input[key] === true || input[key] === 1 ? 1 : 0;
  const values = [
    kind, slug, title, text('title_ar', 200), text('summary'), text('summary_ar'),
    text('description', 1000), text('description_ar', 1000), text('category', 100), text('category_ar', 100), text('published_at', 32),
    numberOrNull('year'), text('tools', 500), text('tools_ar', 500), text('cover', 1000),
    text('github_url', 1000), flag('featured'), flag('draft'), text('body'), text('body_ar'),
  ];

  try {
    const id = numberOrNull('id');
    if (id) {
      await db.prepare(`UPDATE content SET kind=?, slug=?, title=?, title_ar=?, summary=?, summary_ar=?, description=?, description_ar=?, category=?, category_ar=?, published_at=?, year=?, tools=?, tools_ar=?, cover=?, github_url=?, featured=?, draft=?, body=?, body_ar=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
        .bind(...values, id).run();
      return json({ id, slug });
    }
    const result = await db.prepare(`INSERT INTO content (kind, slug, title, title_ar, summary, summary_ar, description, description_ar, category, category_ar, published_at, year, tools, tools_ar, cover, github_url, featured, draft, body, body_ar) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(...values).run();
    const meta = result as { meta?: { last_row_id?: number } };
    return json({ id: meta.meta?.last_row_id, slug }, 201);
  } catch (error) {
    const message = error instanceof Error && error.message.includes('UNIQUE')
      ? 'That URL slug is already in use.' : 'Could not save this item.';
    return json({ error: message }, 409);
  }
};

export const DELETE: APIRoute = async ({ locals, request }) => {
  const db = getDatabase(locals);
  if (!db) return json({ error: 'Content database is not configured.' }, 503);
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isInteger(id) || id < 1) return json({ error: 'Invalid item.' }, 400);
  await db.prepare('DELETE FROM content WHERE id = ?').bind(id).run();
  return json({ ok: true });
};
