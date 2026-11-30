# MoonCurb · Parking Rush — Website

Static GitHub Pages site for **MoonCurb · Parking Rush**, an offline sliding-block street puzzle for Windows.

## Structure

- `index.html` — Game overview, recent updates, playable board, guide, and gallery. The board preview includes the new 2D-Simple wooden view.
- `trailer.html` — Dedicated gameplay trailer watch page with `VideoObject` structured data.
- `support.html` — Installation, saved progress, controls, accessibility, and troubleshooting.
- `faq.html` — A separate page for frequently asked questions, linked from the navigation and Support.
- `privacy.html` — Offline-only privacy policy (no telemetry, accounts, or ads).
- `copyright.html` — Credits, music and art attributions, and open-source license notices.
- `robots.txt` and `sitemap.xml` — Crawl guidance and canonical URLs with image and video entries.
- `site.webmanifest` and `404.html` — Web app manifest and custom `noindex, follow` 404 recovery page.
- `.nojekyll` — Static GitHub Pages marker.

## Site presentation

The site uses shared CSS and vanilla JavaScript with no build step. Serve the repository with a static HTTP server. When testing the custom 404 page, mount the site under `/mooncurb-site/` to match GitHub Pages so project-root links resolve from missing nested URLs as well. Clear View (`F9`) increases contrast across every page. The Microsoft Store icon in the header jumps to the download section, where the matching button opens the MoonCurb Microsoft Store product page (`9P0P6C56KXL4`). The closing button fades from curb-amber to pale mint and back once when it enters view, remaining static under reduced motion or forced colors.

Gameplay videos use seekable, fast-start inline MP4s with `preload="none"`. Gallery links open full-resolution PNGs directly when JavaScript is unavailable and open an accessible `<dialog>` lightbox viewer when JavaScript is active. Heavier plates display responsive WebP thumbnails from `assets/thumbnails/`.

The website's language selector mirrors the 30 locale codes, native labels, order, and reading directions in the Windows game's `LocaleService.SupportedLocales`, including English and Türkçe. English is the default when no preference has been set. A supported `?lang=tr` (or any other locale code) overrides the saved choice. English strings are in [i18n-data.js](./assets/js/i18n-data.js); each other language has a JSON catalog in [locales](./assets/js/locales/) that loads only when selected.

When changing text, keep each catalog's keys and `{placeholders}` in sync with English. Run `python tests/test_locales.py` to check catalog and page references.

Player-facing copy avoids build numbers and implementation details. All seven pages share a labeled Contrast toggle, controls at least 48px tall, strong keyboard focus, and underlined current-page indicators. The header wraps on narrow screens and uses its measured height for anchor offsets. Mobile quick links keep a visible scrollbar, and section highlighting only scrolls that rail horizontally.

The gallery includes the game's welcome screen and art, the 2D-Simple wooden board, gameplay, menus, Help, Settings, and bakery scenes. Capture screenshots in an isolated game copy with separate save data. Full screenshots are 1920×1080, with 768×432 gallery thumbnails and smaller versions of the hero image for narrow screens.

The browser's solution playback starts with an immediate move, then waits three seconds between moves, including under reduced motion. Without JavaScript, the site still shows its English pages and FAQ. Screenshot text, existing media, and original license notices are not changed by the selector.

This design follows [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0.

## Search indexing

After publishing, add `https://bulentozkir.github.io/mooncurb-site/` as a URL-prefix property in Google Search Console and submit [sitemap.xml](https://bulentozkir.github.io/mooncurb-site/sitemap.xml). Crawlers look for `robots.txt` at the host root rather than under the `/mooncurb-site/` project path, so submit the sitemap directly or reference it from a host-root `robots.txt` if present. Inspect the home and [trailer](./trailer.html) URLs once live and verify video indexing in Search Console.
