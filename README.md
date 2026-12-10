# Geospatial Insights

Astro portfolio and GIS knowledge hub with an in-site content studio, Arabic/English interface, projects and articles.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:4321

## Build

```bash
npm run build
npm run preview
```

## In-site content studio

Articles, GIS news, projects and optimized cover images created in `/admin/` are stored in Cloudflare D1. This content is independent of GitHub; GitHub is only used for the site's source code and deployment.

### One-time Cloudflare setup

1. Deploy this Astro project to the existing Cloudflare Worker (`geospatial-insights`) with `npm run deploy`, or connect the Worker to the repository through Workers Builds.
2. Create a D1 database and apply `migrations/0001_content.sql` to it. With Wrangler, for example: `npx wrangler d1 create geospatial-insights-content`, then `npx wrangler d1 execute geospatial-insights-content --remote --file=migrations/0001_content.sql`.
3. The Wrangler configuration binds the D1 database as `CONTENT_DB`. The site compresses cover images and stores them in D1 too, so no separate image-storage product is needed.
4. In the Worker dashboard, add `ADMIN_PASSWORD` as a secret under **Settings → Variables and Secrets**. Choose a unique password with at least 16 characters and keep it private.

The admin session uses a signed, HTTP-only, secure, same-site cookie that expires after 12 hours. Changing the password secret invalidates existing sessions. Mutating API requests are accepted only from the site's own origin, and login attempts are rate-limited to five per minute per Cloudflare location and client IP. Cloudflare supports applying a D1 migration from its dashboard or Wrangler.

Once configured, open `https://YOUR-SITE/admin/` to add, edit, publish or delete articles and projects. Set an article as a draft to keep it hidden from public pages. Project source-code repositories can still be linked in the project form.

## Deploy

Run `npm run deploy` for a direct Cloudflare Worker deploy. GitHub remains optional for content editing; it can be connected to Workers Builds if you want automatic code deployments. Set `site` in `astro.config.mjs` to the public site URL before production.

## Content notes

The three sample projects are starter summaries based on the portfolio topics. Review and replace them with final maps, methods, data sources, validation and results before presenting them as completed research.
