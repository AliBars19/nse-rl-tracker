# NSE Socials: Instagram post editor (SPEC, 2026-12-07)

Owner goal: Instagram posts for City Esports' NSE Rocket League matches in the style of @ndl.fc / @ballerleagueuk.
The owner picks a format, drops photos in, types text and scores, clicks Export, and gets a PNG.
Format research: `docs/FORMAT-CATALOG.md` (F1 to F12). Read it before building any template.

## Decisions (owner-approved or orchestrator calls, logged in implementation-notes.md)
1. Workflow: local editor page with live preview and an Export button (owner chose, 2026-12-07).
2. Canvas 1080x1440 (3:4) for posts; 1080x1920 (9:16) for F12 reel cover. Export at device scale 2 (2160x2880 / 2160x3840 PNG).
3. Export fidelity: the server renders the same template with headless Chrome (`/usr/bin/google-chrome`), not client-side canvas tricks. Same command style as `~/Downloads/Stream Overlays/thumbnails/README.txt`.
4. Zero npm dependencies. Node 22 built-ins only (http, fs, path, child_process, crypto, node:test). ES modules everywhere (`"type": "module"`).
5. This folder is independent of `~/Downloads/Stream Overlays` (another session works there). Never write to that folder. Reading `~/Downloads/Stream Overlays/program/bracket.json` is allowed (read-only import).

## Brand and house rules (HARD)
- Colours: black `#0b0b0a`, ink `#111214`, white `#ffffff`, City red `#bb1121`, stream amber `#f5b83d`, navy `#07090d`. Accent is a per-post choice: red (default) or amber (or white).
- Fonts (bundled in `assets/fonts/`, load with @font-face, never from the internet):
  - Headline: "Archivo" variable (`Archivo-var.ttf`, axes wght 100-900, wdth 62-125). Reference look = weight 900, width 125 (font-stretch: 125%), uppercase.
  - Alternative headline (switch in the editor, per post): "Chakra Petch" 700 (`ChakraPetch-700.woff2`), the stream brand font.
  - Numerals for scores, matchday numbers: "DM Serif Display" italic (`DMSerifDisplay-Italic.ttf`).
  - Body / small labels: "IBM Plex Sans" (`IBMPlexSans-var.woff2`), and Archivo at lower weights.
- letter-spacing must be 0 or negative everywhere. No positive letter-spacing, no tracked caps.
- No em dashes or en dashes in any default copy, label or placeholder. Use commas, colons or plain hyphens.
- No glow, no text-shadow blur halos, no box-shadow glows, no radial spotlight or vignette pulses. Linear gradients for photo fades are fine. Halftone dot textures are fine.
- No decorative notches or tabs on cards.
- Club mark: `assets/brand/city-esports-logo-white.png` (white wolf shield, 512x512, transparent). Banner: `assets/brand/city-esports-banner.png`.

## Folder layout
```
server.js                 node server.js -> http://127.0.0.1:4317 (PORT env overrides)
lib/                      server-side helpers (export, uploads, bracket import), each unit-tested
public/index.html         the editor
public/editor.js          editor logic (format picker, form, preview, autosave, export)
public/editor.css
public/render.html        bare page used by headless Chrome: renders one job at exact canvas size, no editor UI
public/core/              shared runtime used by BOTH editor preview and render.html (rich text, fit text, helpers)
public/styles/base.css    @font-face, tokens (CSS variables), shared pieces (crest rule, halftone, fades)
public/templates/fNN-*.js one ES module per format (see contract)
assets/                   fonts, brand (served at /assets/)
uploads/                  images the owner drops in (gitignored), served at /uploads/
exports/                  PNG output (gitignored)
test/                     node:test tests (node --test)
fixtures/                 small generated placeholder images for tests and sample data
```

## Template contract (the volatile interface; do not change without updating this file)
Each `public/templates/fNN-name.js` default-exports:
```js
export default {
  id: 'f01-headline',              // equals the file name without .js
  name: 'Headline photo',          // shown in the picker
  group: 'Match' | 'Club' | 'Player' | 'League' | 'Reel',
  size: [1080, 1440],              // canvas px
  fields: [                        // drives the form; order = form order
    { key: 'photo', type: 'image', label: 'Main photo' },
    { key: 'headline', type: 'richtext', label: 'Headline', default: 'WE WON THE *DERBY*', help: 'Wrap words in *stars* for the accent colour' },
    { key: 'score', type: 'number', label: 'Score', default: 3, min: 0, max: 9 },
    { key: 'mode', type: 'select', label: 'Style', options: [{value:'dark', label:'Dark'}], default: 'dark' },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: false },
    { key: 'players', type: 'list', label: 'Players', min: 1, max: 6, item: [ /* fields */ ], default: [ /* items */ ] },
    { key: 'body', type: 'textarea', label: 'Body', default: '' },
    { key: 'name', type: 'text', label: 'Name', default: '', maxLength: 24 },
  ],
  sample: { /* full data object used for previews and tests; image fields point to /fixtures/... */ },
  render(data, ctx) { return '<div class="t-f01">...</div>'; },  // pure: returns an HTML string, no DOM access
  css: `.t-f01 { ... }`,            // every selector scoped under .t-<short id>
};
```
- Global post options every template gets automatically (editor adds them, templates read them from ctx): `ctx.accent` (CSS colour), `ctx.headlineFont` ('archivo' | 'chakra'), `ctx.crest` (URL of the City Esports mark), `ctx.esc(s)` HTML escape, `ctx.rich(s)` escape + turn `*word*` into `<span class="acc">word</span>` and newlines into <br>, `ctx.img(url, opts)` returns a background-image style string with object-fit cover and optional focal point.
- Image field values are `{ url, x, y, zoom }` (focal point 0-100 %, zoom 1-3). The form gives drag-to-reposition and a zoom slider in the preview or form.
- Text must never overflow: core provides `fitText` (shrink font until it fits its box), which runs after render in both the editor and render.html. Templates mark boxes with `data-fit` (and optional `data-fit-min`).
- Templates are discovered at runtime: `GET /api/templates` lists `public/templates/*.js` so writers never edit a shared registry.
- Additions (2026-12-07, unit A, additive only):
  - `ctx.size` is the template's `[w, h]`.
  - Photo elements carry `data-img="<field path>"` (`photo`, or `players.2.photo` inside a list) so the editor can drag the focal point and accept drops on the preview.
  - `data-fit-lines="N"` caps a fitted box at N lines (alternative to a fixed height or max-height). At `data-fit-min` the text is left as is, never clipped silently. REVISED 2026-12-07 (unit D): fitText measures each box's font (glyph overflow allowance and line count from two empty marker spans, 1px epsilon; 0.2em fallback without a DOM, in flex/grid text and vertical writing modes). A box still too WIDE at `data-fit-min` (an unbreakable word or nowrap text) keeps shrinking down to 10px, and only if that is still too wide gets `overflow-wrap: anywhere`.
  - Shared pure helpers (unit D, additive): templates may import `../core/match.js` (initials, sameTeam, crest, ourSideFirst, stageName, roundTitle), `../core/color.js` (luminance) and `../core/text.js` (paragraphs). Only `../core/*.js` imports are allowed in templates (tested), so they load the same in Node and the browser.
  - Optional `fromBracket({ bracket, round, match }, data) -> data`: when present, the editor shows "Fill from NSE bracket" with every match that has two named teams.
  - Optional list field keys `itemLabel` (e.g. 'Player', used for "Add player"); fields may have `placeholder` and `step` (number).
  - Shared pieces in `public/styles/base.css` (use them, do not restyle them per template): `.headline` (follows the font switch), `.serif-num`, `.photo` + `.grey`, `.fade-bottom` (`--fade-start`, `--fade-end`), `.crest-rule` with an `<img>` inside (`--crest-h`, `--crest-gap`, `--rule-w`), `.halftone` (`--dot-gap`, `--dot-r`, `--dot-color`), `.acc`. Radial gradients are only allowed inside `.halftone` (tested).
  - Headline font tokens are CSS variables on `.post`: `--headline-family`, `--headline-weight`, `--headline-stretch`, `--headline-leading`, `--headline-scale` (1 for Archivo, 1.2 for Chakra Petch; size headlines with `calc(<px> * var(--headline-scale, 1))` so both fonts fill the same width).

## Server API
- `GET /` editor, `GET /render.html?job=<id>` render page, static `/public`, `/assets`, `/uploads`, `/fixtures`.
- `POST /api/upload` raw image body (Content-Type image/*; jpeg, png, webp, avif, gif, max 40 MB) -> `{ url: '/uploads/<sha256-16>.<ext>' }`. Deduplicates by hash. Rejects other types with 415, too large with 413.
- `GET /api/templates` -> `["f01-headline", ...]` sorted.
- `POST /api/export` JSON `{ template, data, options }` -> stores the job in memory, starts google-chrome headless (`--headless=new --remote-debugging-pipe --hide-scrollbars`, throwaway `--user-data-dir`, never `--no-sandbox`) and drives it over the DevTools protocol on fd 3/4: device metrics at the canvas size with deviceScaleFactor 2, navigate to `/render.html?job=<id>`, poll until `document.body.dataset.ready === '1'` (fails fast on `data-error`), then `Page.captureScreenshot` clipped to the canvas. Writes `exports/<template>-<YYYYMMDD-HHMMSS>.png`, returns `{ file, url }`. Validates template id against the directory (no path traversal). One export at a time (queue). 60 s timeout. render.html sets `document.body.dataset.ready = '1'` once fonts, images and fitText are done. REVISED 2026-12-07 (unit D): replaced `--screenshot` plus a ready POST, which could capture before fitText ran.
- `GET /api/bracket` -> read-only JSON from `~/Downloads/Stream Overlays/program/bracket.json` (404 if missing). Used by "Fill from NSE bracket" on match formats.
- Binds 127.0.0.1 only.

## Editor UX
- Left: format picker grouped by `group`, with a small live thumbnail per format (rendered from `sample`).
- Middle: live preview, scaled to fit the window, exact canvas pixels underneath.
- Right: form generated from `fields`, plus global options (accent, headline font). Image fields: drop zone + click to browse + paste from clipboard; drag on the preview image to move the focal point; zoom slider.
- Autosave each format's data in localStorage (image URLs only, files live in uploads/). "Reset to sample" button.
- Export button -> shows "Saved to exports/..." with a link to open the PNG, and triggers a download.
- Keyboard: Ctrl+E export.

## Tests (node --test, all must pass)
- Server: upload accepts image, rejects non-image (415) and oversize (413), dedupes; templates list; export validates id; path traversal blocked; bracket endpoint 404 when file missing (inject path).
- Templates: every template module loads, has id = file name, valid fields, `render(sample, ctx)` returns a non-empty string, css selectors are scoped, and default strings contain no em/en dash. Every template's CSS has no positive letter-spacing and no text-shadow/box-shadow with blur used as glow.
- Export smoke test (skipped if google-chrome is missing): exports f01 sample, PNG exists with the right pixel size (read the PNG header).
