import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://geospatial-insights.monsef-abdeddaim-b.workers.dev',
  output: 'server',
  session: { driver: 'memory' },
  adapter: cloudflare(),
});
