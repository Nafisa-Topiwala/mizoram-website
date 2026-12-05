# Mizoram Tourism — website

Static site, no build step. All six stages are in: opening film + logo portal, 3D terrain map, culture storytelling,
brandbook flipbook, brand applications & campaign showcase, and the closing section with footer.

## Run it
- **Just open `index.html`** — everything, including the map, works straight from disk.
- Or serve the folder: `python3 -m http.server 8080` and open http://localhost:8080

## Publish on GitHub Pages
1. Create a new repository on GitHub and upload **the contents of this folder** (so `index.html` is at the top level,
   next to `css/`, `js/`, `assets/`, `data/`). Keep the hidden `.nojekyll` file.
2. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branch `main`, folder `/ (root)`, then **Save**.
3. After a minute the site is live at `https://<your-username>.github.io/<repository-name>/`.
4. On fonts.adobe.com, open kit **gur5msw** and add `<your-username>.github.io` to its domains,
   otherwise the Baileywick headings fall back to a stand-in font.

## Services used (no secret keys in the code)
- Map tiles: OpenFreeMap (free, no key) · Terrain: AWS Terrain Tiles (free, no key)
- Optional: add a MapTiler key in `js/map-config.js` (`MAPTILER_KEY`) — restrict it to your domain.
- Libraries load from CDNs: GSAP + ScrollTrigger, Lenis, MapLibre GL, StPageFlip (page-flip 2.0.7).

## Showcase images
`assets/showcase/` holds the designer's own mock-ups, extracted 1:1 from the brandbook PDF (pages 34–42).

## Brandbook flipbook
The 44 pages in `assets/book/pages/` are the PDF rendered 1:1 to WebP (nothing redrawn). If the PDF changes,
re-render the pages at 1600 px wide with the same file names (p01.webp … p44.webp).

## Fonts
Baileywick JF Gothic loads from your Adobe Fonts kit (gur5msw). When you publish, add the live domain to that
kit's allowed domains on fonts.adobe.com, or the headings fall back to Futura/Jost.
Jost and Lobster are still stand-ins for Futura 100 ARM and Puan Display: put the licensed `.woff2` files in `assets/fonts/` and uncomment the `@font-face` block in `css/main.css`.

## Photo credits
Images in `assets/img/web/` come from Wikimedia Commons. Each is credited on the page where it appears
(map info cards and the culture section) with author, licence and a link to the source file.
CC BY-SA licences require that credit to stay visible.

## Social links
The footer links to the official Mizoram Tourism accounts listed on mizoramtourism.com
(Instagram, Facebook, YouTube, X). Swap them in `index.html` if the campaign gets its own handles.

## Brandbook PDF
`assets/book/brandbook.pdf` is the supplied PDF with InDesign's hidden editing data removed (50 MB → 8.4 MB).
Every page renders identically; the untouched original is kept with the source files.
