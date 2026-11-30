# MoonCurb · Parking Rush — Website

Static GitHub Pages site for **MoonCurb · Parking Rush**, an offline sliding-block street puzzle for Windows (`x64` and `ARM64`).

## Structure

- `index.html` — Main overview with a gameplay hero still, dated v0.0.2 build notes, 60-second 1080p gameplay trailer and walkthroughs, 432 Hz soundtrack player (`mooncurb.mp3` and `mooncurb-arcade-432hz.mp3`), interactive 396-round atlas, playable 6×6 browser board (mouse drag, keyboard `0–9` / `A–Z`, `1` free hint, solution playback, and grayscale proof), visual style switcher (`Hybrid`, `Sculpted 3D`, `Illustrated 2.5D`, `2D`), Juniper Street Bakery overview, *How to Play* manual, accessibility controls, and gallery.
- `trailer.html` — Dedicated gameplay trailer watch page with `VideoObject` structured data.
- `support.html` — Windows requirements, v0.0.2 MSI SHA-256 checksums, save file locations (`%APPDATA%\Godot\app_userdata\MoonCurb - Parking Rush`), keyboard shortcuts, hint and Solution Bulb rules, and FAQ.
- `privacy.html` — Offline-only privacy policy (no telemetry, accounts, or ads).
- `copyright.html` — Copyright, clean-room `fogleman/rush`-inspired generator notice, `[NCS 8BIT] DEAF KEV - Invincible 8bit` (432 Hz) music credit, public-domain Sun Tzu quotes, Unslop CC BY 4.0 credit, trademark notice, and MIT licences for Godot Engine and .NET 8.
- `robots.txt` and `sitemap.xml` — Crawl guidance and canonical URLs with image and video entries.
- `site.webmanifest` and `404.html` — Web app manifest and custom `noindex, follow` 404 recovery page.
- `.nojekyll` — Static GitHub Pages marker.

## Site presentation

The site uses shared CSS and vanilla JavaScript with no build step. Serve the repository with a static HTTP server. When testing the custom 404 page, mount the site under `/mooncurb-site/` to match GitHub Pages so project-root links resolve from missing nested URLs as well. Clear View (`F9`) increases contrast across every page. The Microsoft Store icon in the header jumps to the download section, where the matching button opens the MoonCurb Microsoft Store product page (`9P0P6C56KXL4`). The closing button fades from curb-amber to pale mint and back once when it enters view, remaining static under reduced motion or forced colors.

Gameplay videos use seekable, fast-start inline MP4s with `preload="none"`. Gallery links open full-resolution PNGs directly when JavaScript is unavailable and open an accessible `<dialog>` lightbox viewer when JavaScript is active. Heavier plates display responsive WebP thumbnails from `assets/thumbnails/`.

The game supports `English` and `Türkçe` in-game; the website starts immediately with English in `assets/js/i18n-data.js` and lazy-loads `assets/js/i18n-translations.js` only when a visitor chooses or previously saved another language. Untranslated technical passages retain `lang="en"`.

This design pass follows [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0.

## Search indexing

After publishing, add `https://bulentozkir.github.io/mooncurb-site/` as a URL-prefix property in Google Search Console and submit [sitemap.xml](https://bulentozkir.github.io/mooncurb-site/sitemap.xml). Crawlers look for `robots.txt` at the host root rather than under the `/mooncurb-site/` project path, so submit the sitemap directly or reference it from a host-root `robots.txt` if present. Inspect the home and [trailer](./trailer.html) URLs once live and verify video indexing in Search Console.
