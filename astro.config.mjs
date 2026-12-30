import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Old URLs that only forward somewhere else stay out of the sitemap.
// scripts/check-build.mjs fails the build if the sitemap lists a page that
// forwards, is noindex, or names another page as canonical.
const notInSitemap = [
  '/company/', '/games/yass/', '/game/solitaire/share/', '/games/yass/overview/',
  '/games/yass/play/', '/games/yass/layout/', '/games/yass/cards/', '/games/yass/score/',
  '/games/yass/presskit/', '/yarp/', '/yads/', '/yapp/', '/play/', '/404/',
];

export default defineConfig({
  site: 'https://www.threetenlabs.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({ filter: (page) => !notInSitemap.some((p) => page.endsWith(p)) }),
  ],
});
