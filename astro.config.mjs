// @ts-check
import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/config.mjs';

// Static prerender only (Cloudflare free tier friendly).
export default defineConfig({
  site: SITE_URL,
  output: 'static',
  compressHTML: false,
});
