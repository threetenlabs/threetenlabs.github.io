import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Old URLs that only forward somewhere else stay out of the sitemap, and so
// does the game itself (public/play), which is not an Astro page.
const notInSitemap = [
  '/company/', '/games/yass/', '/game/solitaire/share/', '/games/yass/overview/',
  '/games/yass/play/', '/games/yass/layout/', '/games/yass/cards/', '/games/yass/score/',
  '/games/yass/presskit/', '/yarp/', '/yads/', '/yapp/', '/404/',
];

export default defineConfig({
  site: 'https://www.threetenlabs.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({ customPages: ['https://www.threetenlabs.com/play/'], filter: (page) => !notInSitemap.some((p) => page.endsWith(p)) }),
  ],
});
