// @ts-check
import { defineConfig } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Pages stay prerendered (static); only routes with `export const prerender = false` (src/pages/api/chat.ts) run in the Worker.
  adapter: cloudflare(),
  // We do not use Astro sessions. Without this the adapter adds a SESSION KV binding that `wrangler preview` cannot provision.
  session: false,
  integrations: [react()],

  vite: {
    plugins: [tailwindcss()]
  }
});