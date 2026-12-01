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

The site uses shared CSS and vanilla JavaScript with no build step. Serve the repository with a static HTTP server. When testing the custom 404 page, mount the site under `/mooncurb-site/` to match GitHub Pages so project-root links resolve from missing nested URLs as well. Contrast (`F9`) increases contrast across every page. The Microsoft Store link in the header jumps to the download section, where the matching button opens the MoonCurb Microsoft Store product page (`9P0P6C56KXL4`). The closing button briefly deepens its blue once when it enters view, remaining static under reduced motion or forced colors.

The website uses Midnight Navy (`#0B0F1A`), Crisp White (`#FFFFFF`), and a single Electric Blue (`#0066FF`) accent. Links have white text and blue underlines; primary actions have white text on blue, with a deeper blue hover state. Contrast mode switches to a black-and-white palette. Original screenshots, artwork, and the playable board's vehicle colors stay unchanged.

Gameplay videos use seekable, fast-start inline MP4s with `preload="none"`. The 60-second trailer was recorded in the Windows v0.0.4 build. It shows the 3D streets and walking pedestrians, the illustrated and high-contrast wooden boards, the language picker, and the Juniper Street Bakery arrival. The 1280×720 video keeps the game sound effects and uses the original MoonCurb opening theme. The poster on both pages is a still from that recording. Gallery links open the full-size image without JavaScript and an accessible `<dialog>` lightbox when JavaScript is active. Gallery thumbnails and the responsive homepage artwork use WebP.

The game's gameplay music alternates between `mooncurb.mp3` (“[NCS 8BIT] DEAF KEV - Invincible 8bit”) and `mooncurb2.mp3` (“Rob Gasser - Ricochet”). Both trailer views let visitors select either gameplay track or the original opening theme, `mooncurb-arcade-432hz.mp3`. The website player advances through those three tracks in that order and repeats. Playing a muted trailer starts the selected soundtrack; pausing or ending the trailer pauses it. Unmuting the video pauses the separate player so the recorded audio does not overlap it. Track titles stay in their original language, and the [credits](./copyright.html) preserve NCS's original English attribution and link to its usage policy; attribution is not a grant of a game or commercial-use licence.

The five gameplay screenshots below the homepage stats show the welcome screen, difficulty picker, overhead and angled gameplay, and 2D-Simple board in that order. They use WebP thumbnails and lossless full-size images in their own lightbox group.

The bakery feature, gallery, and guide show the current v0.0.4 spoken dialogue and portrait reactions, captured from an isolated exported game with `--smoke-release --capture-previews`. The screenshot stays at its native resolution; the 768×432 WebP preview is padded rather than cropped. The browser's 24 sample exchanges follow game quote IDs 1–24, using their current quotes and replies in all 30 languages. Browser portraits play clearly labelled sound effects, not the Windows game's offline-generated speech. In the animated preview, the Bakery Lady replies after five seconds; reduced motion shows the text immediately. The style preview starts with the game's overhead 2D view and Illustrated 2.5D artwork.

The website's [language list](./assets/js/i18n-data.js) follows the Windows game's 30 options and their order. English (US) is the default when no preference has been set. Regional and script variants have separate choices. A supported `?lang=tr` (or any other listed locale code) overrides the saved choice. Older links still work, as do the game's `zh-cn` and `zh-tw` codes for `zh-Hans` and `zh-Hant`. Each non-default locale has a JSON catalog in [locales](./assets/js/locales/) that loads only when selected.

When changing text, keep each catalog's keys and `{placeholders}` in sync with English. Run `python tests/test_locales.py` to check catalog and page references.

All seven toolbars put Language after Menu, Contrast, and Microsoft Store in both visual and keyboard order. A navy navigation strip separates the page links from the blue-accented controls; each control has a visible label, text at 1.125rem, a minimum height of 3.25rem, and a 4px keyboard focus outline. Current links and the active Contrast toggle are underlined so color isn't their only cue. At narrow widths and high zoom, the toolbar and expanded menu wrap and scroll with the page.

The gallery includes the game's welcome screen and art, the 2D-Simple wooden board, gameplay, menus, Help, Settings, and bakery scenes. Capture new gameplay in an isolated game copy with separate save data. Use 768×432 thumbnails for standard 16:9 captures and responsive artwork for the hero.

The browser's solution playback starts with an immediate move, then waits three seconds between moves, including under reduced motion. Without JavaScript, the site still shows its US English pages and FAQ. Screenshot text, existing media, and original license notices are not changed by the selector.

This design follows [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0.

## Search indexing

After publishing, add `https://bulentozkir.github.io/mooncurb-site/` as a URL-prefix property in Google Search Console and submit [sitemap.xml](https://bulentozkir.github.io/mooncurb-site/sitemap.xml). Crawlers look for `robots.txt` at the host root rather than under the `/mooncurb-site/` project path, so submit the sitemap directly or reference it from a host-root `robots.txt` if present. Inspect the home and [trailer](./trailer.html) URLs once live and verify video indexing in Search Console.
