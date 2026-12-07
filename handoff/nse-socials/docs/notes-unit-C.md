# Unit C notes: F5 to F9 templates (2026-12-07)

Lane: sonnet writer. Templates added: f05-result, f06-versus, f07-lineup, f08-player-card,
f09-matchday-cover, f09-game-card, f09-fixtures. Behaviour tests: test/match-templates.test.js.

## Decisions
- 2026-12-07: Small match helpers (initials, crest box, our-side-first, stage names) are copied into each template rather than shared. The brief allows new files only as templates in public/templates/, a helper there would be picked up as a template by test/templates.test.js, and public/core/ is off limits. Conservative choice; a later unit could move them into public/core/match.js.
- 2026-12-07: Crests are .photo-style divs using ctx.img (so they accept drops and carry data-img) with `background-size: contain !important`, because ctx.img writes `cover` inline. Our crest falls back to ctx.crest; a missing opponent crest shows the team initials in a white ring (no notches), and the ring still has data-img so a dropped file lands there.
- 2026-12-07: fromBracket puts the team named in `bracket.ours` first (on top or left), even when the bracket has it as side b; with no match on ours, side a goes first. Round names map to house wording: QUARTERFINALS to QUARTER FINAL, SEMIFINALS to SEMI FINAL. Scores are copied only when the bracket has them, so a pre-match pick keeps the typed score. Team names are stored as written in the bracket; the templates uppercase them in CSS.
- 2026-12-07: F5 per-game lines are two lists (ours, theirs) of label + text, default a 4-2 BO7: ours G1 3-1, G2 2-0, G4 2-1 OT, G6 4-2; theirs G3 0-1, G5 2-3. The same lists work for scorer or MVP lines. The optional kicker (FULL TIME, SERIES WIN) sits under the event mark; empty hides it.
- 2026-12-07: F6 player slots: the first player per side is the large front one, then outer back, then inner back, so 1 to 3 players per side always look placed. Title is two text fields (big white line, smaller accent line) skewed -9deg to echo the italic reference, since the bundled Archivo has no italic. Team names are shown small under the crests (the reference has none) because NSE opponents are often unknown by crest alone.
- 2026-12-07: F7 shows 3 to 5 rows; the tile grows when there are fewer rows (280 px for 3, 250 for 4, 226 for 5) so a 3v3 line-up fills the column like the 6-row reference. The ghost number field also takes a role (e.g. ST).
- 2026-12-07: F8 background is a select (accent or dark). On a light accent (luminance above 0.4: amber, white) the title and side labels go ink, and the card starts below the title instead of overlapping it, because an ink title over the dark card disappears. On the accent background, *stars* keep the title colour (an ink word over the card did not read); they colour words only on the dark background. Sponsor line shows only when a sponsor name or logo is set.
- 2026-12-07: F9 templates share the .t-f09 scope (the test scopes by the fNN prefix), so they use the sub-prefixes .t-f09-mc, .t-f09-gc and .t-f09-fx.
- 2026-12-07: F9 series card: the date bar is a solid accent bar, with ink text on light accents. Fixtures: rows with the team named in "Our team name" and no crest get the City Esports mark; 1 to 4 rows use a roomier size, 7 to 8 rows a dense size. The fixtures subtitle keeps mixed case (serif italic, as in the reference "Matchday 9").
- 2026-12-07: Halftone corners use base.css .halftone in the accent with a linear mask fade. The reference dots grow towards the corner; ours are uniform dots faded by the mask (no radial gradients outside .halftone). Reference crop marks, thin arcs and the glow behind the F8 player were left out under the house rules.
- 2026-12-07: New fixtures: fixtures/cutout-1.png and cutout-2.png (transparent 720x960 silhouettes, 24 KB each) from a separate script, fixtures/make-cutouts.sh, so Unit A's make.sh is untouched.

## Runtime findings (no runtime files changed)
- fitText with data-fit-lines on a DM Serif numeral box at line-height 1 counted 2 lines and shrank the number to the floor (F8 stat values). Workaround inside the template: a fixed height box with line-height 1.15 and no data-fit-lines.
- A centred line that overflows its box overflows both sides, but scrollWidth only counts the right side. fitText still catches it (half the overflow is still past the box), so no change needed. Logged in case a future template relies on exact centring overflow.
- data-fit floors: long one-word tags (no spaces) need a low data-fit-min (14 px) in narrow boxes, or base.css overflow:hidden clips them at the floor. F7 names use 12 to 14 px floors for that reason.

## Verification (2026-12-07)
- node --test: 150 pass, 0 fail (includes 26 new behaviour tests).
- Exported every sample through POST /api/export and compared each with its reference (DgGlKoOMR3D_1, DfEufNZs9LE_1, DgceSFNs0Dy_1, DgpvT5tCAql_1 and _2, DgpiBDBCI1R_1 and _2, Dgo81p2jFDn_1, _2 and _8). Also exported a long-text variant of each (28-character team names, maximum list lengths, Chakra Petch on three of them): nothing overflows. Fixed during the pass: F5 label overlap, F7 tag clipping, F8 title over the side labels, F9 cover word over the number, crowded 8-row fixtures.
