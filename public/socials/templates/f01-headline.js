// F1 "Headline photo" (FORMAT-CATALOG.md): full-bleed photo, bottom fade to
// black, the crest on a thin rule, and a 1-3 line heavy uppercase headline.
//
// This is the exemplar template. To add a format, copy this file to
// public/templates/fNN-name.js, change id/name/group/fields/sample, and write
// render() and css. The editor and the export pick it up automatically.
//
// Rules every template follows (checked by test/templates.test.js):
// - render(data, ctx) is pure: it returns an HTML string, no DOM access.
// - Escape every user string with ctx.esc() or ctx.rich() (rich adds *accent* and line breaks).
// - Photos: style="${ctx.img(value)}" plus data-img="<field key>" so the owner can drag
//   the focal point on the preview (list items use "listKey.index.itemKey").
// - Text that could overflow goes in a box with data-fit (and data-fit-min in px).
// - Every CSS selector starts with .t-<short id> (here .t-f01). Shared pieces
//   (.photo, .fade-bottom, .crest-rule, .headline, .serif-num, .halftone) live in base.css.
// - House rules: letter-spacing 0 or negative, no glow or blurred shadows, no
//   spotlights or vignettes, no em or en dashes in any copy.

export default {
  id: 'f01-headline',
  name: 'Headline photo',
  group: 'Club',
  size: [1080, 1440],

  fields: [
    { key: 'photo', type: 'image', label: 'Photo', help: 'Portrait works best. Drag on the preview to move it.' },
    {
      key: 'headline',
      type: 'richtext',
      label: 'Headline',
      default: 'WE ARE THROUGH TO THE *QUARTER FINALS*',
      help: 'Wrap words in *stars* for the accent colour. Enter starts a new line.',
    },
    { key: 'kicker', type: 'text', label: 'Small line above the crest', default: '', maxLength: 48, help: 'Optional. Leave empty to hide it.' },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: false },
  ],

  sample: {
    photo: { url: '/socials/fixtures/photo-1.jpg', x: 50, y: 30, zoom: 1 },
    headline: 'CITY CHAMPIONS ARE *THROUGH* TO THE QUARTER *FINALS*',
    kicker: '',
    grey: false,
  },

  render(d, ctx) {
    const kicker = d.kicker.trim() ? `<p class="t-f01-kicker">${ctx.esc(d.kicker)}</p>` : '';
    return `
      <div class="t-f01">
        <div class="photo${d.grey ? ' grey' : ''}" data-img="photo" style="${ctx.img(d.photo)}"></div>
        <div class="fade-bottom t-f01-fade"></div>
        <div class="t-f01-foot">
          ${kicker}
          <div class="crest-rule t-f01-rule"><img src="${ctx.esc(ctx.crest)}" alt=""></div>
          <h1 class="headline t-f01-headline" data-fit data-fit-lines="3" data-fit-min="56">${ctx.rich(d.headline)}</h1>
        </div>
      </div>`;
  },

  css: `
    .t-f01 { position: absolute; inset: 0; }
    .t-f01-fade { --fade-start: 40%; --fade-end: 84%; }

    /* Bottom stack: kicker, crest rule, headline. Anchored to the bottom so the
       rule rides up when the headline needs a third line, as in the reference. */
    .t-f01-foot {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 66px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .t-f01-kicker {
      max-width: 900px;
      margin-bottom: 22px;
      font-family: 'Archivo', sans-serif;
      font-weight: 700;
      font-stretch: 100%;
      font-size: 30px;
      line-height: 1.1;
      text-transform: uppercase;
      text-align: center;
    }
    .t-f01-rule { --crest-h: 124px; --crest-gap: 26px; --rule-w: 3px; margin-bottom: 30px; }

    /* Max size 132px (scaled up for the narrower Chakra Petch); fitText shrinks
       it until it fits in 3 lines of this width. */
    .t-f01-headline {
      width: 972px;
      font-size: calc(132px * var(--headline-scale, 1));
      text-align: center;
      text-wrap: balance;
    }
  `,
};
