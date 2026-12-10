# Geospatial Insights

Astro portfolio + GIS knowledge hub with a bilingual-ready interface, light/dark themes, project pages, blog and Pages CMS configuration.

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

## CMS

This project is configured for [Pages CMS](https://pagescms.org/).

1. Push this repository to GitHub.
2. Sign in to https://app.pagescms.org with GitHub.
3. Install/authorize the Pages CMS GitHub App for this repository.
4. Open the repository. The `.pages.yml` file defines the Blog and GIS Projects collections.
5. Edit or create content. Saves are committed to GitHub and trigger a new deployment.

Media is uploaded to `public/uploads` and referenced by `/uploads/...`.

## Deploy

Connect the GitHub repository to Cloudflare Pages:
- Build command: `npm run build`
- Build output directory: `dist`
- Framework preset: Astro (or None)

Set `site` in `astro.config.mjs` to the final `https://YOUR-PROJECT.pages.dev` URL before production.

## Content notes

The three sample projects are starter summaries based on the portfolio topics. Review and replace them with final maps, methods, data sources, validation and results before presenting them as completed research.
