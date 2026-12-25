// Fails the build if anything the apps or the stores depend on went missing.
// REQUIRE_GAME=1 (the deploy workflow) also insists the browser game is there.
import { existsSync, readFileSync } from 'node:fs';

const must = [
  '.well-known/apple-app-site-association', '.well-known/assetlinks.json',
  'app-ads.txt', 'ads.txt', 'CNAME', '.nojekyll', 'google52cec0dfdf19e73f.html', 'robots.txt',
  'index.html', 'yass/index.html', 'yass/privacy/index.html', 'yarp/index.html', 'yads/index.html', 'yapp/index.html', 'games/yass/index.html',
  'games/yass/faq/index.html', 'games/yass/delete/index.html', 'game/solitaire/share/index.html',
  'support/index.html', '404.html', 'sitemap-index.xml',
];
if (process.env.REQUIRE_GAME === '1') must.push('play/index.html', 'play/flutter_bootstrap.js');
const missing = must.filter((f) => !existsSync(new URL(`../dist/${f}`, import.meta.url)));
const aasa = JSON.parse(readFileSync(new URL('../dist/.well-known/apple-app-site-association', import.meta.url), 'utf8'));
if (!aasa.applinks) missing.push('apple-app-site-association is not valid applinks JSON');
if (missing.length) { console.error('Build is missing:\n  ' + missing.join('\n  ')); process.exit(1); }
console.log(`check-build: all ${must.length} required files present`);
