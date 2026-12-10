export interface ContentItem {
  id: number;
  kind: 'article' | 'project';
  slug: string;
  title: string;
  title_ar: string;
  summary: string;
  summary_ar: string;
  description: string;
  description_ar: string;
  category: string;
  category_ar: string;
  published_at: string;
  year: number | null;
  tools: string;
  tools_ar: string;
  cover: string;
  github_url: string;
  featured: number;
  draft: number;
  body: string;
  body_ar: string;
  updated_at: string;
}

export interface ContentDatabase {
  prepare(query: string): {
    bind(...values: unknown[]): {
      all<T>(): Promise<{ results?: T[] }>;
      first<T>(): Promise<T | null>;
      run(): Promise<unknown>;
    };
  };
}

export function getDatabase(locals: App.Locals): ContentDatabase | null {
  return (locals as App.Locals & { runtime?: { env?: { CONTENT_DB?: ContentDatabase } } })
    .runtime?.env?.CONTENT_DB ?? null;
}

export async function listContent(
  db: ContentDatabase | null,
  kind: ContentItem['kind'],
  includeDrafts = false,
): Promise<ContentItem[]> {
  if (!db) return [];
  const query = includeDrafts
    ? 'SELECT * FROM content WHERE kind = ? ORDER BY COALESCE(published_at, updated_at) DESC, id DESC'
    : 'SELECT * FROM content WHERE kind = ? AND draft = 0 ORDER BY COALESCE(published_at, updated_at) DESC, id DESC';
  const result = await db.prepare(query).bind(kind).all<ContentItem>();
  return result.results ?? [];
}

export async function findContent(
  db: ContentDatabase | null,
  kind: ContentItem['kind'],
  slug: string,
): Promise<ContentItem | null> {
  if (!db) return null;
  return db.prepare('SELECT * FROM content WHERE kind = ? AND slug = ? AND draft = 0')
    .bind(kind, slug).first<ContentItem>();
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char] ?? char));

function inlineMarkdown(value: string) {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

export function renderMarkdown(source: string) {
  const lines = source.replace(/\r/g, '').split('\n');
  const output: string[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let code: string[] = [];
  let inCode = false;
  const flushParagraph = () => {
    if (paragraph.length) output.push(`<p>${paragraph.map(inlineMarkdown).join('<br>')}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list.length) output.push(`<ul>${list.map((item) => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`);
    list = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      flushParagraph(); flushList();
      if (inCode) output.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
      code = []; inCode = !inCode; continue;
    }
    if (inCode) { code.push(line); continue; }
    if (!line.trim()) { flushParagraph(); flushList(); continue; }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph(); flushList();
      const level = heading[1].length;
      output.push(`<h${level + 1}>${inlineMarkdown(heading[2])}</h${level + 1}>`);
      continue;
    }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (bullet) { flushParagraph(); list.push(bullet[1]); continue; }
    flushList(); paragraph.push(line);
  }
  flushParagraph(); flushList();
  if (inCode) output.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
  return output.join('\n');
}
