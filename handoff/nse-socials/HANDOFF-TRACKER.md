# Handoff: add "NSE Socials" (Instagram post maker) to the NSE RL Tracker site

From the owner's local Claude Code session, 2026-12-07. For the Claude Code session that works on github.com/AliBars19/nse-rl-tracker (Next.js 16, React 19, Tailwind 4, Supabase, on Vercel).

## What it is
A working local tool that makes Instagram posts for City Esports' NSE Rocket League matches, in the style of @ndl.fc and @ballerleagueuk. Pick a format, drop photos in, type the text, export a PNG.
- 15 templates, all 3:4 at 1080x1440 (the reel cover is 9:16 at 1080x1920). Exports are at 2x (2160x2880).
- Formats: headline photo, club statement, meme caption, standings and headline, full-time series result, versus poster, starting line-up, player card (MVP), matchday cover, series card, fixtures list, stat grid, story cover, story slide, reel cover.
- Every template has been checked by eye against the reference posts.

## Where the code is
The whole project is in this repo at `handoff/nse-socials/`, on the branch `feat/nse-socials-import`. It was copied as it is from the owner's local git repo. All paths below are relative to that folder. Nothing in it is wired into the Next app yet, and `eslint.config.mjs` ignores the folder so it can't break lint. Once the port is done, delete `handoff/nse-socials/` and remove that ignore line. Read these first:
- `README.md`
- `SPEC.md`: the template contract and the house rules
- `implementation-notes.md` and `docs/FORMAT-CATALOG.md`

Layout:
- `public/templates/fNN-*.js`: one ES module per format. Each exports `{id, name, group, size, fields, sample, render(data, ctx) -> HTML string, css}`. `render` is pure and does not touch the DOM.
- `public/core/`: shared code.
  - `text.js`: rich text, where `*word*` becomes the accent colour.
  - `image.js`: focal point and zoom.
  - `fit.js`: fitText, which shrinks text to fit its box. It measures each font, counts lines and has a 10 px floor.
  - `match.js`: team helpers.
  - `color.js`: colour helpers.
  - `render.js`
- `public/styles/base.css`: fonts, colour variables, and the shared crest rule, photo fade and halftone pieces.
- `public/editor.js`, `editor-fields.js`, `editor.css`, `index.html`: the editor. It has the format picker, live preview and a form generated from `fields`. Photos can be dropped, pasted or dragged to move the focal point. It also has a zoom slider, autosave to localStorage and Ctrl+E to export.
- `assets/fonts` and `assets/brand`: the fonts are Archivo (variable, used at weight 900 and width 110 for headlines), Chakra Petch 700, DM Serif Display Italic and IBM Plex Sans, all OFL. The brand files are the City Esports wolf logo and the banner.
- `lib/` and `server.js`: a local Node server that exports PNGs by driving headless Chrome. **This part will not work on Vercel** (see below).

## What to build in the tracker
1. A new route, ideally inside the admin panel (for example `src/app/admin/(panel)/socials/`) so it sits behind the existing admin login. Ask the owner if he wants it public instead.
2. Port the templates and core as they are: they are framework-free ES modules returning HTML strings, so a client component can render them into a scaled preview. Porting them to JSX is optional, but keep each template's look identical.
3. **Do the export in the browser, not on the server.** Render the post at its exact canvas size and save it with a client library (for example modern-screenshot or html-to-image) at 2x. Embed the fonts so they appear in the PNG. Before shipping, compare all 15 exports by eye against the local Chrome versions (the owner can send those). Make sure of these:
   - The fonts are the real ones, not a fallback.
   - fitText has finished before the capture.
   - The black-and-white photo filters and the halftone dots come through.
4. **Photos stay in the browser:** use object URLs, plus IndexedDB if they should survive a reload. Nothing is uploaded to Supabase or Vercel unless the owner asks.
5. **Replace "Fill from NSE bracket"** (it used to read a local `bracket.json`) with the tracker's own data. Fill team names, series scores, stage and date from your Supabase fixtures and results, and the standings table and stat grid from your standings and player stats.
6. The tracker's existing gates still apply (lint, typecheck, tests, build). Visual output is checked by eye, per the owner: no new test suites are needed for how the templates look.

## House rules (hard)
- letter-spacing is never above 0.
- No em or en dashes in any copy.
- No glow, no blurred shadows, no vignette or spotlight effects.
- No decorative notches or tabs on cards.
- The default accent is City red `#bb1121`; the stream amber `#f5b83d` is an option.
- Commits use `<type>: <description>`, in logical parts, with no attribution trailers.

## Open question for the owner
The player names are not hard-coded, because the roster sources disagree (Daniel/Yameen/Stavic in one doc, STAV1C/YAM.EEN/kidwys in another). Use the tracker's roster table as the source of truth.
