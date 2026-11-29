# MoonCurb · Parking Rush — Official GitHub Pages Website

Official static GitHub Pages showcase for **MoonCurb · Parking Rush** — an offline 2.5D tactile street diorama sliding-block puzzle for Windows (`x64` & `ARM64`, `396` solver-verified `6×6` intersections across `Easy`, `Medium`, `Hard`, and `Extreme`, `0–9` & `A–Z` Easy Car Selector, smooth on-demand `2.5D / 2D` camera switching, Juniper Street Bakery celebrations, spoken Sun Tzu quotes, and an original `432 Hz` score).

## Structure

- `index.html` — Main showcase with an in-game Hybrid matte mid-gray (`#7A8089`) hero still, dated v0.0.2 development notes with Golden Solution Bulb (`29 / 99 / 199 / 299` moves) thresholds, two-voice Sun Tzu & Bakery Lady Night Dispatch ticker, on-demand 1080p gameplay trailer and shortest-witness walkthroughs, dual 432 Hz soundtrack player (`mooncurb.mp3` & `mooncurb-arcade-432hz.mp3`), interactive 396-round campaign atlas, playable 6×6 browser intersection with spatial graph-colored CVD-verified Okabe-Ito palette, `0–9` / `A–Z` car selector, `Shift+Arrow` full-lane sliding, `1` free optimal BFS Hint (`H`), step-by-step Solution Bulb playback, live Grayscale Proof (`G`), Undo/Redo, and instant Reset (`R`), interactive 4-mode visual style & camera switcher (`Hybrid`, `Sculpted 3D`, `Illustrated 2.5D`, `2D Top-Down`), Juniper Street Bakery dialogue cast medallions, interactive *How to Play* manual, accessibility guide, and 18-plate gallery.
- `trailer.html` — Dedicated English gameplay trailer watch page with native playback and `VideoObject` structured data.
- `support.html` — Player Support, Windows `x64` & `ARM64` system requirements, local save file locations (`%APPDATA%\Godot\app_userdata\MoonCurb - Parking Rush`), `1` free Hint (`H`) & Golden Solution Bulb (`29 / 99 / 199 / 299` moves) rules, `Ctrl+R` instant reset, `0–9` & `A–Z` car selector, `V` (`2.5D / 2D`), `Esc` / `F11` window shortcuts, and FAQ.
- `privacy.html` — Privacy Policy (100% offline play, zero telemetry, zero accounts, local-only saves).
- `copyright.html` — Original work (`© 2026 Bulent Ozkir`), clean-room `fogleman/rush`-inspired C# puzzle generator provenance, `[NCS 8BIT] DEAF KEV - Invincible 8bit` (`432 Hz`) gameplay music attribution, `398` curated public-domain Sun Tzu quotes, Unslop CC BY 4.0 credit, independent trademark disclaimer, and MIT licences for Godot Engine and .NET 8.
- `robots.txt` and `sitemap.xml` — Crawl guidance and canonical public URLs with image and video entries.
- `site.webmanifest` and `404.html` — Web app manifest (icons, screenshots, theme metadata) and custom `noindex, follow` 404 recovery page for GitHub Pages.
- `.nojekyll` — Static GitHub Pages marker.

## Site presentation

The site uses shared CSS and vanilla JavaScript with no build step. Serve the repository with a static HTTP server. When testing the custom 404 page, mount the site under `/mooncurb-site/` to match GitHub Pages so project-root links resolve from missing nested URLs as well. Clear View (`F9`) increases contrast across every page. The Microsoft Store icon in the header jumps to the download section, where the matching button opens the MoonCurb Microsoft Store product page (`9P0P6C56KXL4`). The closing button fades from curb-amber to pale mint and back once when it enters view, remaining static under reduced motion or forced colors.

Gameplay videos use seekable, fast-start inline MP4s with `preload="none"`. Gallery links open full-resolution PNGs directly when JavaScript is unavailable and open an accessible `<dialog>` lightbox viewer when JavaScript is active. Heavier plates display responsive WebP thumbnails from `assets/thumbnails/`.

The game supports `English` and `Türkçe` in-game; the website starts immediately with English in `assets/js/i18n-data.js` and lazy-loads `assets/js/i18n-translations.js` only when a visitor chooses or previously saved another language. Untranslated technical passages retain `lang="en"`.

This design pass follows [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0.

## Search indexing

After publishing, add `https://bulentozkir.github.io/mooncurb-site/` as a URL-prefix property in Google Search Console and submit [sitemap.xml](https://bulentozkir.github.io/mooncurb-site/sitemap.xml). Crawlers look for `robots.txt` at the host root rather than under the `/mooncurb-site/` project path, so submit the sitemap directly or reference it from a host-root `robots.txt` if present. Inspect the home and [trailer](./trailer.html) URLs once live and verify video indexing in Search Console.
