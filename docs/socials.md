# NSE Socials (Instagram post maker)

**Admin → Socials** makes Instagram posts for City Esports' NSE Rocket League matches, in the style of @ndl.fc and @ballerleagueuk. Pick a format, drop photos in, type the text,
export a PNG. It is its own section: it reads no data from the tracker or Supabase, so every name, score and stat is typed by hand. (An earlier version could fill a
format from a bracket file; that was removed on purpose.)

## How it is built
- The editor is a plain browser app in `public/socials/` (served as static files, no build step): `index.html`, `editor.js`, `editor-fields.js`, `editor.css`, the shared runtime in `core/`,
  `styles/base.css`, one ES module per format in `templates/`, fonts and the club mark in `assets/`, placeholder images for the samples in `fixtures/`.
- `src/app/admin/(panel)/socials/page.tsx` shows it in an iframe inside the admin chrome, so the page is behind the admin login. The files under `/socials/` are public by URL, but they hold
  only code and brand assets, never data.
- **Photos stay in the browser** (`photos.js`): a file is stored as a Blob in IndexedDB (keyed by a hash of its content) and shown through an object URL. Saved posts refer to it as
  `idb:<key>`. Text and options are autosaved per format in localStorage. Nothing is uploaded to Supabase or the web host. Clearing the browser's site data clears the photos; a post
  whose photo is gone opens with that photo field empty.
- **Export happens in the browser** (`render.html`): the editor loads that page in a hidden iframe, which renders the post at its exact canvas size (fonts loaded, images decoded,
  `fitText` done), then captures it to a PNG at 2x (2160 x 2880, or 2160 x 3840 for the 9:16 reel cover) with [modern-screenshot](https://github.com/qq15725/modern-screenshot)
  (MIT, version 4.7.0, vendored as `vendor/modern-screenshot.mjs`; to update, replace that file with `dist/index.mjs` of a newer release and re-check the exports).
  The browser downloads the file as `<format>-<date>-<time>.png`. Ctrl+E exports too.
- Checked in Chrome against a direct Chrome render of every format (default, Chakra Petch with amber, and a photo added by hand): the exports match to within anti-aliasing. Safari and Firefox
  draw the same page differently in some cases and were not checked; use Chrome for exports.

## House rules (hard, tested)
- letter-spacing is never above 0. No em or en dashes in copy. No glow, no blurred shadows, no vignette or spotlight effects (radial gradients are only allowed in the `.halftone` texture).
- No decorative notches or tabs on cards. Default accent City red `#bb1121`; the stream amber `#f5b83d` is an option.
- `src/lib/socials/templates.test.ts` checks every template for the contract and these rules (`npm test`). How a format looks is checked by eye.

## Add or change a format
1. Add `public/socials/templates/fNN-name.js`; copy `f01-headline.js` (the commented exemplar). It default-exports
   `{ id, name, group, size, fields, sample, render(data, ctx), css }`: `id` equals the file name, `group` is Match, Club, Player, League or Reel, `size` is `[1080, 1440]` (or `[1080, 1920]`),
   `fields` drive the form (image, richtext, text, textarea, number, select, toggle, list), `sample` is a full example (images point at `/socials/fixtures/...` or `/socials/assets/...`),
   `render` is pure and returns an HTML string, and every selector in `css` starts with `.t-fNN`.
2. Add the id to `public/socials/templates/index.json` (the editor reads that list; the test fails if it is out of date).
3. In `render`: photos are `<div class="photo" data-img="photo" style="${ctx.img(d.photo)}"></div>` (`data-img` is the field path, so drag-to-move works); text that may overflow gets `data-fit`
   (plus `data-fit-lines="3"`, `data-fit-min="48"`); `ctx` has `accent`, `headlineFont`, `crest`, `esc`, `rich` (`*word*` becomes the accent colour) and `img`.
4. Shared pieces in `styles/base.css`: `.headline`, `.serif-num`, `.photo` (`.grey`), `.fade-bottom`, `.crest-rule`, `.halftone`, `.acc`. Size headlines with
   `calc(<px> * var(--headline-scale, 1))` so Archivo and Chakra Petch fill the same width.
5. Check a format on its own at `/socials/render.html?template=fNN-name` (exact canvas size), and by eye in the editor.

Why each format looks the way it does (reference posts, measurements, the fitText rules): `docs/socials/format-catalog.md` and `docs/socials/implementation-notes.md`.

## Open
- The roster is not hard-coded: the two roster docs from before disagreed (Daniel/Yameen/Stavic against STAV1C/YAM.EEN/kidwys), and names are typed per post anyway.
- Compare each format's export with the old local Chrome exports by eye (the owner has them); the automated check against a direct Chrome render is done.
