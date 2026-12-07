# NSE Socials

Local editor for City Esports Instagram posts (NSE Rocket League), in the style of @ndl.fc and @ballerleagueuk.
Pick a format, drop photos in, type the text, click Export, get a PNG.

## Start

```
node server.js
```

Then open http://127.0.0.1:4317 (set `PORT=5000` to use another port). Node 22, no npm install needed.
Google Chrome (`/usr/bin/google-chrome`) is used for exports.

## Make a post

1. Pick a format on the left (thumbnails show each format's sample).
2. Fill the form on the right. In headlines, wrap words in `*stars*` for the accent colour; Enter starts a new line.
3. Photos: drop a file on the photo box (or on the preview), click it to browse, or paste with Ctrl+V.
   Drag on the preview to move the photo inside its frame; use the Zoom slider to crop in.
4. Post style: accent colour (City red, amber, white or any colour) and headline font (Archivo wide or Chakra Petch).
5. Click **Export PNG** (or Ctrl+E). The PNG is saved to `exports/<format>-<date>-<time>.png` at 2x
   (2160 x 2880 for posts, 2160 x 3840 for 9:16), and your browser downloads a copy.

Your work is autosaved per format in the browser. **Reset to sample** clears the current format.
Uploaded images are kept in `uploads/` (named by content hash, so the same photo is stored once).
Formats with match data can show **Fill from NSE bracket**, which reads
`~/Downloads/Stream Overlays/program/bracket.json` (read only).

## Add a format

Add one file, `public/templates/fNN-name.js`. Nothing else to register: the editor, the export and the tests find it.
Copy `public/templates/f01-headline.js` (the commented exemplar) and change it. The contract (full version in `SPEC.md`):

```js
export default {
  id: 'f02-statement',            // the file name without .js
  name: 'Club statement',         // picker label
  group: 'Club',                  // Match | Club | Player | League | Reel
  size: [1080, 1440],             // or [1080, 1920] for 9:16
  fields: [ /* image, richtext, text, textarea, number, select, toggle, list */ ],
  sample: { /* full example data; images point to /fixtures/... */ },
  render(data, ctx) { return '<div class="t-f02">...</div>'; },  // pure, returns HTML
  css: `.t-f02 { ... }`,           // every selector starts with .t-f02
  // optional: fromBracket({ bracket, round, match }, data) { return newData; }
};
```

- `ctx`: `accent`, `headlineFont`, `crest` (club mark URL), `esc(s)`, `rich(s)` (`*accent*` and line breaks), `img(value)` (photo style with focal point and zoom), `size`.
- Photos: `<div class="photo" data-img="photo" style="${ctx.img(d.photo)}"></div>`. `data-img` is the field path (`players.2.photo` inside lists) so the preview drag works.
- Text that may overflow: add `data-fit` (plus `data-fit-lines="3"` or a fixed height, and `data-fit-min="48"`). The CSS font-size is the maximum.
- Shared pieces in `public/styles/base.css`: `.headline`, `.serif-num`, `.photo` (`.grey`), `.fade-bottom`, `.crest-rule`, `.halftone`, `.acc`.
- House rules (tested): letter-spacing never positive, no glow or blurred shadows, no spotlights or vignettes, no em or en dashes.

Check a template on its own at http://127.0.0.1:4317/render.html?template=fNN-name (exact canvas size).

## Tests

```
node --test
```

Covers the server (uploads, traversal, templates list, export validation, bracket), the render core,
every template's contract and house rules, and a real Chrome export smoke test (skipped without Chrome).

## Layout

`server.js` and `lib/` (server), `public/` (editor, render page, `core/` shared runtime, `styles/`, `templates/`),
`assets/` (fonts, brand), `fixtures/` (placeholder images, regenerate with `sh fixtures/make.sh`), `test/`.
`uploads/` and `exports/` are not committed.
