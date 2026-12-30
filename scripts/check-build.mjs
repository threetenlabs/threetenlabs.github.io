// Fails the build if anything the apps or the stores depend on went missing.
import { existsSync, readFileSync } from 'node:fs';

const must = [
  '.well-known/apple-app-site-association', '.well-known/assetlinks.json',
  'app-ads.txt', 'ads.txt', 'CNAME', '.nojekyll', 'google52cec0dfdf19e73f.html', 'robots.txt',
  'index.html', 'yass/index.html', 'yass/privacy/index.html', 'yarp/index.html', 'yads/index.html', 'yapp/index.html', 'games/yass/index.html',
  'games/yass/faq/index.html', 'games/yass/delete/index.html', 'game/solitaire/share/index.html',
  'support/index.html', 'play/index.html', '404.html', 'sitemap-index.xml',
];
const missing = must.filter((f) => !existsSync(new URL(`../dist/${f}`, import.meta.url)));
const aasa = JSON.parse(readFileSync(new URL('../dist/.well-known/apple-app-site-association', import.meta.url), 'utf8'));
if (!aasa.applinks) missing.push('apple-app-site-association is not valid applinks JSON');
// Every page the sitemap lists must exist and be indexable under its own URL.
// Search Console mails "Alternate page with proper canonical tag" or "Not found"
// for anything else (2026-12-30: /play/ was still listed after the game moved).
const dist = (f) => readFileSync(new URL(`../dist/${f}`, import.meta.url), 'utf8');
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const sub of locs(dist('sitemap-index.xml'))) {
  for (const url of locs(dist(new URL(sub).pathname.slice(1)))) {
    const file = new URL(url).pathname.slice(1) + 'index.html';
    if (!existsSync(new URL(`../dist/${file}`, import.meta.url))) { missing.push(`sitemap lists ${url}, but there is no page`); continue; }
    const html = dist(file);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (canonical !== url) missing.push(`sitemap lists ${url}, but its canonical is ${canonical}`);
    if (/<meta name="robots" content="noindex/.test(html)) missing.push(`sitemap lists ${url}, but it is noindex`);
  }
}
if (missing.length) { console.error('Build is missing:\n  ' + missing.join('\n  ')); process.exit(1); }
console.log(`check-build: all ${must.length} required files present`);
