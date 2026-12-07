import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

const site = process.env.PUBLIC_SITE_URL || 'https://pronoia.llc';

export default defineConfig({
  site,

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [react()],
});
