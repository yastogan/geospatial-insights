import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getDatabase, listContent } from '../lib/content';

export const prerender = false;

const xmlEscape = (value: string) => value.replace(/[<>&"']/g, (char) => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
}[char] ?? char));

const encodedSlug = (slug: string) => slug.split('/').map(encodeURIComponent).join('/');

export const GET: APIRoute = async ({ locals }) => {
  const base = import.meta.env.SITE ?? 'https://geospatial-insights.monsef-abdeddaim-b.workers.dev';
  const [articles, projects, legacyArticles, legacyProjects] = await Promise.all([
    listContent(getDatabase(locals), 'article'),
    listContent(getDatabase(locals), 'project'),
    getCollection('blog', ({ data }) => !data.draft),
    getCollection('projects'),
  ]);

  const paths = new Set(['/', '/about/', '/learning/', '/blog/', '/projects/']);
  for (const item of articles) paths.add(`/blog/${encodedSlug(item.slug)}/`);
  for (const item of projects) paths.add(`/projects/${encodedSlug(item.slug)}/`);
  for (const item of legacyArticles) paths.add(`/blog/${encodedSlug(item.id)}/`);
  for (const item of legacyProjects) paths.add(`/projects/${encodedSlug(item.id)}/`);

  const urls = [...paths].map((path) => `  <url><loc>${xmlEscape(new URL(path, base).toString())}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
};
