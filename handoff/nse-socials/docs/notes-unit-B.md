# Unit B notes (templates F2, F3, F4, F10, F11, F12)

Lane: sonnet writer. One dated line per decision or deviation.

## 2026-12-07
- Runtime tweak: `--headline-stretch` set to 110% in base.css (both `.post` and `.post.font-archivo`), per the measured reference (Archivo wdth 107-110). Re-exported the f01 sample: three balanced lines, nothing overflows, rule and crest unchanged.
- No shared helper module: every `.js` in public/templates is treated as a template by the tests, so the small helpers (luminance, paragraph split) are inlined in f02 and f11-story-slide.
- f02: text colour is picked by WCAG relative luminance of ctx.accent (> 0.4 gives black `#0b0b0a`, else white). Amber and white give black, red gives white.
- f02: `*stars*` words are underlined instead of accent-coloured (accent text on an accent background would vanish).
- f02: the title box is bottom-aligned onto the thick rule, so a long title shrinks onto the rule instead of leaving a gap. Title font follows the headline-font switch; body is Archivo 800 at normal width (the reference body is a plain bold grotesque, not the wide headline cut). Body uses greedy wrapping like the reference (no text-wrap balance).
- f03: caption uses the headline family at weight 600/700 and normal width (the reference caption is a plain medium sans, not the heavy wide cut), so the font switch still applies. Added a "Darken the bottom" toggle (default on, soft linear fade only) so white text reads on bright photos; the reference photo was already dark.
- f03: the big line allows 2 lines (balanced) instead of 1, so a 28-character team name stays large instead of shrinking to a sliver.
- f03: big line uses line-height 1.08, not 1. With Chakra Petch at line-height 1 the glyph overflow is 0.149em against the fitText tolerance of 0.15em, so at device scale 2 rounding made fitText shrink "CINEMA" to a random small size. 1.08 removes the borderline. See runtime problems below.
- f04: rank is the row position (no rank field), GD is shown as a plain signed number like the reference ("-4", "11"), columns P W L GD PTS. Team names may wrap to 2 lines and shrink (min 18px) so a 28-character name fits the name column.
- f04 and f10: crest slots override the shared photo placeholder (transparent background) and use `background-size: contain !important` so non-square crests are never cropped; focal point and zoom still apply. Rows without a crest render no image element at all.
- f04: optional small league line above the table (empty by default = hidden), same convention as the F1 kicker.
- f10: card colour select (white cards like the reference, or dark). On white cards a crest sits on a small black tile because the City mark is white. Value is a text field (allows "<0.01"), unit is per row (default empty, sample uses %). Grid fills the left column first. Without a photo the title and grid are centred vertically; with one they sit at the bottom.
- f11: both files use the scope `.t-f11` required by the test, with distinct prefixes `.t-f11-cover` and `.t-f11-slide` so their CSS never collides when both thumbnails share a page.
- f11 cover: optional club mark top right (default on) in place of the reference's league and sponsor marks.
- f11 slide: dim is a uniform rgba overlay (no vignette), clamped 0-90 by the number field. The optional second photo is a white framed print, tilted 3 degrees (rotation, not a notch); with a print the text keeps to the upper area. Optional small club mark at the bottom (default on) where the reference has the sponsor mark.
- f12: the sticker and the bottom headline stay inside the middle 3:4 crop (y 240 to 1680) that the profile grid shows: sticker top at 300px, foot bottom at 300px. Bottom headline empty = hidden (with the crest rule and fade). Sticker text colour select: accent (accent words white) or white (accent words in accent).
- Tests: test/unit-b-templates.test.js (9 behaviour tests); the generic contract and house-rule tests in templates.test.js cover the 7 new templates automatically.

## Runtime problems found (not fixed: lib/ is out of scope for this unit)
1. Export race: `lib/exporter.js` only checks that the render page reported ready at some point before Chrome exited, not that it was ready before the screenshot. With Chakra Petch and long text, about 1 export in 3 came out unfitted (headline at its maximum size, overflowing, and a half-painted strip at the bottom): reproduced on f11-story-cover (3 of 4), f12-reel-cover (1 of 2), f03-meme (1 of 1) and on Unit A's own f01-headline (1 of 3). Re-exporting gives a correct PNG. Suggested fix: drive Chrome over the DevTools protocol (`--remote-debugging-pipe`) and capture only after `body[data-ready]`, or raise `--virtual-time-budget` and retry when the ready POST arrives after the PNG file was written.
2. fitText height tolerance (0.15em) sits right at Chakra Petch's glyph overflow at line-height 1 (0.149em measured on f03), so boxes with no fixed height can shrink at random under scale 2 rounding. Templates can avoid it with a line-height a little above 1; a runtime fix would be a slightly larger tolerance for Chakra.
