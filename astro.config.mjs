// @ts-check
import { defineConfig } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Pages stay prerendered (static); only routes with `export const prerender = false` (src/pages/api/chat.ts) run in the Worker.
  adapter: cloudflare(),
  integrations: [react()],

  vite: {
    plugins: [tailwindcss()]
  }
});