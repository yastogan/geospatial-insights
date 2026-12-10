import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://example.pages.dev',
  output: 'server',
  session: { driver: 'memory' },
  adapter: cloudflare(),
  integrations: [sitemap()],
});
