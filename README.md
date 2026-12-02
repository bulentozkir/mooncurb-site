# MoonCurb · Parking Rush — Website

Static GitHub Pages site for **MoonCurb · Parking Rush**, an offline sliding-block street puzzle for Windows.

## Structure

- `index.html` — Game overview, gameplay screenshots, playable board, guide, and gallery.
- `trailer.html` — Dedicated gameplay trailer watch page with `VideoObject` structured data.
- `support.html` — Installation, saved progress, controls, accessibility, and troubleshooting.
- `faq.html` — A separate page for frequently asked questions, linked from the navigation and Support.
- `privacy.html` — Offline-only privacy policy (no telemetry, accounts, or ads).
- `copyright.html` — Credits, music and art attributions, and open-source license notices.
- `robots.txt` and `sitemap.xml` — Crawl guidance and canonical URLs with image and video entries.
- `site.webmanifest` and `404.html` — Web app manifest and custom `noindex, follow` 404 recovery page.
- `.nojekyll` — Static GitHub Pages marker.

## Site presentation

The site uses shared CSS and vanilla JavaScript with no build step. Serve the repository with a static HTTP server. When testing the custom 404 page, mount the site under `/mooncurb-site/` to match GitHub Pages so project-root links resolve from missing nested URLs as well. Contrast (`F9`) increases contrast across every page. The Microsoft Store links in the header and hero jump to the download section, where the matching button opens the MoonCurb Microsoft Store product page (`9P0P6C56KXL4`). The closing button briefly deepens its blue once when it enters view, remaining static under reduced motion or forced colors.

The website uses Midnight Navy (`#0B0F1A`), Crisp White (`#FFFFFF`), and a single Electric Blue (`#0066FF`) accent. Links have white text and blue underlines; primary actions have white text on blue, with a deeper blue hover state. Contrast mode switches to a black-and-white palette without recoloring game screenshots, artwork, or the playable board's vehicle paints.

Gameplay videos use seekable, fast-start inline MP4s with `preload="none"`. The 60-second trailer was recorded from an isolated copy of the current Windows v0.0.8 source with its updated 16-paint fleet and white roof badges. It shows the 3D streets, Top-down and Classic boards, language picker, guided Help, tabbed Settings, and Juniper Street Bakery arrival. The recording omits promotional callouts so it does not display obsolete view names. The 1280×720 video keeps the game sound effects and uses the original MoonCurb opening theme. The poster on both pages is a still from that recording. Gallery links open the full-size image without JavaScript and an accessible `<dialog>` lightbox when JavaScript is active. Gallery thumbnails and the responsive homepage artwork use WebP.

The game's gameplay music alternates between `mooncurb.mp3` (“[NCS 8BIT] DEAF KEV - Invincible 8bit”) and `mooncurb2.mp3` (“Rob Gasser - Ricochet”). The second track is imported directly from the game without re-encoding: its detected vocal stem is removed, it is tuned to A4=432 Hz without changing tempo, and its sound is quantized through an 8-bit PCM master before MP3 encoding. MP3 has no fixed PCM bit depth. Both trailer views identify this version as “8-bit, 432 Hz” and let visitors select either gameplay track or the original opening theme, `mooncurb-arcade-432hz.mp3`. The website player advances through those three tracks in that order and repeats. Playing a muted trailer starts the selected soundtrack; pausing or ending the trailer pauses it. Unmuting the video pauses the separate player so the recorded audio does not overlap it. Track titles stay in their original language, and the [credits](./copyright.html) preserve NCS's original English attribution and link to its usage policy; processing and attribution are not a grant of a game or commercial-use licence.

The hero shows actual v0.0.8 Illustrated 3D gameplay, with 480px, 768px, and 1280px responsive WebP images. The five screenshots below the stats retain their welcome screen, difficulty picker, Top-down, Illustrated 3D, and Classic order. The first two share a row on desktop, followed by the three board views; smaller screens stack them. They use padded 768×432 WebP thumbnails and lossless, native-resolution full-size images in their own lightbox group.

The current welcome screen, difficulty picker, board views, level picker, Help, Settings, credits, and bakery scene were captured from an isolated copy of the current Windows v0.0.8 release with `--smoke-release --capture-previews`, without touching the game worktree or a player's saves. Full-size WebP captures retain their native dimensions; thumbnails are padded rather than cropped. Help shows the English guided tutorial's bus-clearing step. The gallery, style selector, illustrated guide, credits page, sitemap, and web manifest use these same canonical captures. Hybrid and Sculpted share the same 3D board geometry, so their board previews use the same capture. Scene illustrations and logos are imported from the game's originals; the dusk, downtown, and bakery scenes retain their full 1536×1024 compositions. The transparent bakery-arrival car is exported from the game's current `CurbFastbackStudio` viewport, replacing the older realistic car artwork. The trailer was freshly recorded with `--record-trailer` rather than relabelling older footage; its isolated capture identity does not conflict with a running player's game.

The browser demo and numbered paint reference use the game's `VehicleColorPalette.SelectorPaints`: red, amber, royal blue, lime, orange, pearl white, magenta, teal, green, mustard, lavender, salmon, slate grey, navy, mint, and burgundy. Paint follows the selector number in every sample round, not a per-board color assignment. Red is reserved for the striped **★1** target; **0** selects car **10**, followed by **A–F**. The board, selector, and accessibility legend use lossless transparent sprites exported directly through the game's `FleetArtwork.Get`, including its subdued blocker finishes, distinctive markings, dark outlines, headlights, and taillights. Both vehicle lengths and orientations are available in `assets/vehicles`; white roof badges keep dark labels readable. Paint names, view names, and color-setting instructions follow all 30 game locale catalogs. The reference shows default paints; paint swapping, Reset colors, and the colorblind preset remain Windows game settings.

The guide describes the game's clickable directional move arrows and its Display, Audio, Accessibility, Controls, and About settings tabs. View and Art style are separate choices. Classic keeps the same cars and parking lot, with bold markings and still scenery, rather than replacing cars with wooden blocks. The gallery and Support explain that the complete board and menus fit the game window. These changes are integrated into the existing sections, not a separate updates feed. The guide's first chapter also remains readable without JavaScript.

The Windows game's solution lightbulb unlocks after 999 manual moves in the same level, in every difficulty. That cumulative count survives restarts and saved-game reloads. Support and the localized guide follow this rule; the browser demo still lets visitors watch a solution immediately.

The browser's 24 sample exchanges follow game quote IDs 1–24, using their current quotes and replies in all 30 languages. Keep both lines synchronized with the game's `sun-tzu-quotes.json`, mapping regional locale codes and retaining the website's localized attributions. Browser portraits play clearly labelled sound effects. The Windows game uses captions and offline-generated nonverbal cartoon murmurs, not spoken dialogue or text-to-speech. In the animated preview, the Bakery Lady replies after five seconds; reduced motion shows the text immediately. The style preview starts with the game's Top-down view and Painted town artwork.

The website's [language list](./assets/js/i18n-data.js) follows the Windows game's 30 options and their order. English (US) is the default when no preference has been set. Regional and script variants have separate choices. A supported `?lang=tr` (or any other listed locale code) overrides the saved choice. Older links still work, as do the game's `zh-cn` and `zh-tw` codes for `zh-Hans` and `zh-Hant`. Each non-default locale has a JSON catalog in [locales](./assets/js/locales/) that loads only when selected.

When changing text, keep each catalog's keys and `{placeholders}` in sync with English. Run `python tests/test_locales.py` to check catalog and page references.

After changing media, run `python -m unittest discover -s tests` to check localization, local asset links, dynamic screenshot sources, and unused screenshots or thumbnails. Keep only game-derived media and update the media, script, and affected catalog cache versions together.

All seven toolbars put Language after Menu, Contrast, and Microsoft Store in both visual and keyboard order. A navy navigation strip separates the page links from the blue-accented controls; each control has a visible label, text at 1.125rem, a minimum height of 3.25rem, and a 4px keyboard focus outline. Current links and the active Contrast toggle are underlined so color isn't their only cue. At narrow widths and high zoom, the toolbar and expanded menu wrap and scroll with the page. At phone widths (640px and below), the duplicate quick-link strip is hidden; Menu still contains every destination.

The gallery includes the game's welcome screen and art, Classic board, gameplay, menus, guided Help, tabbed Settings, and bakery scenes. Capture new gameplay in an isolated game copy with separate save data. Use 768×432 thumbnails for standard 16:9 captures and responsive artwork for the hero.

The browser's solution playback starts with an immediate move, then waits three seconds between moves, including under reduced motion. Without JavaScript, the site still shows its US English pages and FAQ. Screenshot text, existing media, and original license notices are not changed by the selector.

This design follows [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0.

## Search indexing

All six indexable pages ship their unique titles, descriptions, canonical URLs, social cards, and JSON-LD in the HTML, without requiring JavaScript. The homepage identifies the full game name in its main heading and discovers its stylesheet before its structured-data block. The responsive hero image retains high fetch priority without a competing preload, and the watch page's video poster is preloaded. Below-the-fold images remain lazy-loaded, and audio and video retain `preload="none"`.

The language selector also translates search descriptions, social titles and descriptions, image descriptions where annotated, and Open Graph locales. Page, game, video, breadcrumb, and FAQ structured data stay synchronized with the rendered language; FAQ answers include all their visible explanatory paragraphs. Keep the six `meta_*_description` keys translated in every catalog, and keep the English HTML and JSON-LD values aligned with the English catalog.

Language query parameters remain **UI preferences**, not independently indexed translations: GitHub Pages serves the same English HTML for every query string. Canonical and social URLs intentionally stay on the clean English URLs, and the sitemap lists those URLs only. Do not add `hreflang` links to these query variants; separately indexable translations would need their own pre-rendered HTML URLs and reciprocal language annotations.

The sitemap uses full-size image URLs rather than gallery thumbnails. Its video title, description, file, and poster match the dedicated [watch page](./trailer.html). Update `lastmod` and the corresponding page's `dateModified` when that page's substantive content or metadata changes, not automatically on every deployment. Keep the actual trailer publication date distinct from page modification dates. Do not invent prices, reviews, ratings, or rich-result eligibility.

Run the dependency-free checks before publishing:

```powershell
python -m unittest discover -s tests
```

The SEO tests check static metadata and localization references, structured data against visible FAQ and breadcrumb content, sitemap coverage and dates, video metadata, image loading and poster preloading, and internal links and fragments. Browser checks should also cover a non-English language, Arabic right-to-left layout, switching back to English, mobile widths, and the nested custom 404 page.

After publishing:

1. Add `https://bulentozkir.github.io/mooncurb-site/` as a URL-prefix property in [Google Search Console](https://search.google.com/search-console/) and submit [sitemap.xml](https://bulentozkir.github.io/mooncurb-site/sitemap.xml). Submit the same sitemap in [Bing Webmaster Tools](https://www.bing.com/webmasters/).
2. Crawlers look for `robots.txt` at the **host root**, not under the `/mooncurb-site/` project path. Submit the sitemap directly or reference it from a host-root `robots.txt` in the host-root site's repository. This project cannot configure that file or host-wide HTTP redirects and caching headers.
3. Inspect the home and [trailer](./trailer.html) URLs once live. Check the rendered HTML, canonical selection, video indexing, real HTTP 404 responses for missing URLs, and the [Rich Results Test](https://search.google.com/test/rich-results). Valid structured data does not guarantee a rich result; Google limits FAQ rich results to eligible government and health sites.
4. Monitor mobile Core Web Vitals and indexing in Search Console. Use [PageSpeed Insights](https://pagespeed.web.dev/) on the published URLs; local checks cannot establish real-user performance or guarantee search rankings.
