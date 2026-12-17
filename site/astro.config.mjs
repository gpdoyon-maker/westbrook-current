import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://westbrookcurrents.com',
  trailingSlash: 'never',
  integrations: [sitemap({ filter: (page) => !page.includes('/verify') && !page.includes('/remembered-'), customPages: ['https://westbrookcurrents.com/budget/'] })],
});
