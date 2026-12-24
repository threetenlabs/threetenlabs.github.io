# threetenlabs.com

The Three Ten Labs website: an [Astro](https://astro.build) static site, deployed to GitHub Pages (the `gh-pages` branch) on every push to `main`.

```
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/, then scripts/check-build.mjs
```

## What must never break

Phones and the stores read these, so `scripts/check-build.mjs` fails the build if one goes missing:

- `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json`: universal and app links for shared deals (`/games/yass/?shareId=...`, `/game/solitaire/share/...`).
- `/app-ads.txt`, `/ads.txt`: AdMob seller verification.
- `/yass/`: the one Y.A.S.S. link. Phones go to their store; a computer sees the product page.
- `/yass/privacy/`: linked from both store listings and the app.
- `/games/yass/faq/`, `/games/yass/delete/`: linked from the app and the Play data-deletion form.
- `google52cec0dfdf19e73f.html`: Google Search Console verification.
- `CNAME`, `.nojekyll`.

Old Docusaurus URLs that now live elsewhere forward with a meta refresh (see `src/pages/games/yass/*`, `src/pages/company/`).

## The game at /play/

`/play/` is the Flutter web build of [threetenlabs/yass](https://github.com/threetenlabs/yass), not part of this repo. To update it:

1. In the yass repo, at the commit you are shipping: `make build-web-prod`. It writes `build/play.zip`.
2. Attach it to a release of this repo: `gh release create play-<version> build/play.zip --repo threetenlabs/threetenlabs.github.io --title "Web game <version>" --notes "From threetenlabs/yass <commit>"`.
3. Set `release` in `game.json` to that tag and merge. The deploy downloads the zip into `dist/play/`, and refuses to deploy while `game.json` names no release.

## Reviews

`src/lib/reviews.ts` holds real player reviews, copied word for word. The section on `/yass/` appears once it has entries.
