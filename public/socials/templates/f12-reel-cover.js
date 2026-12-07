// F12 "Reel cover" (FORMAT-CATALOG.md): 9:16 cover for a reel. Full-bleed
// photo with a caption sticker near the top (black box, accent or white
// uppercase text, 1-2 lines) and an optional F1-style crest rule and headline
// at the bottom. Text stays inside the middle 3:4 area (y 240 to 1680) that
// the profile grid shows.

export default {
  id: 'f12-reel-cover',
  name: 'Reel cover',
  group: 'Reel',
  size: [1080, 1920],

  fields: [
    { key: 'photo', type: 'image', label: 'Photo', help: 'A frame from the clip works best. Drag on the preview to move it.' },
    {
      key: 'caption',
      type: 'richtext',
      label: 'Caption sticker',
      default: 'CITY WIN IT IN OVERTIME',
      help: 'One or two lines. Enter starts a new line. Leave empty to hide the sticker.',
    },
    { key: 'stickerColor', type: 'select', label: 'Sticker text colour', options: [{ value: 'accent', label: 'Accent colour' }, { value: 'white', label: 'White' }], default: 'accent' },
    {
      key: 'headline',
      type: 'richtext',
      label: 'Headline at the bottom (optional)',
      default: '',
      help: 'Shows the crest rule and a headline like the headline photo format. Wrap words in *stars* for the accent colour.',
    },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: false },
  ],

  sample: {
    photo: { url: '/socials/fixtures/photo-2.jpg', x: 50, y: 40, zoom: 1 },
    caption: 'CITY WIN GAME 7 WITH\n3 SECONDS LEFT',
    stickerColor: 'accent',
    headline: 'INTO THE *GRAND FINAL*',
    grey: false,
  },

  render(d, ctx) {
    const sticker = d.caption.trim()
      ? `<div class="t-f12-top"><p class="t-f12-sticker ${d.stickerColor === 'white' ? 'white' : 'accent'}" data-fit data-fit-lines="2" data-fit-min="30">${ctx.rich(d.caption)}</p></div>`
      : '';
    const foot = d.headline.trim()
      ? `<div class="fade-bottom t-f12-fade"></div>
        <div class="t-f12-foot">
          <div class="crest-rule t-f12-rule"><img src="${ctx.esc(ctx.crest)}" alt=""></div>
          <h1 class="headline t-f12-headline" data-fit data-fit-lines="3" data-fit-min="56">${ctx.rich(d.headline)}</h1>
        </div>`
      : '';
    return `
      <div class="t-f12">
        <div class="photo${d.grey ? ' grey' : ''}" data-img="photo" style="${ctx.img(d.photo)}"></div>
        ${foot}
        ${sticker}
      </div>`;
  },

  css: `
    .t-f12 { position: absolute; inset: 0; }
    .t-f12-fade { --fade-start: 52%; --fade-end: 86%; }

    /* Sticker: shrink-wrapped black box, centred, inside the grid-safe area. */
    .t-f12-top { position: absolute; left: 0; right: 0; top: 300px; display: flex; justify-content: center; }
    .t-f12-sticker {
      display: inline-block;
      max-width: 900px;
      padding: 14px 26px 16px;
      background: var(--c-black);
      font-family: var(--headline-family), sans-serif;
      font-weight: var(--headline-weight);
      font-stretch: 100%;
      font-size: calc(58px * var(--headline-scale, 1));
      line-height: 1.08;
      text-transform: uppercase;
      text-align: center;
      letter-spacing: -0.01em;
    }
    .t-f12-sticker.accent { color: var(--accent); }
    .t-f12-sticker.white { color: var(--c-white); }
    .t-f12-sticker.white .acc { color: var(--accent); }
    .t-f12-sticker.accent .acc { color: var(--c-white); }

    .t-f12-foot {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 300px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .t-f12-rule { --crest-h: 124px; --crest-gap: 26px; --rule-w: 3px; margin-bottom: 30px; }
    .t-f12-headline {
      width: 972px;
      font-size: calc(124px * var(--headline-scale, 1));
      text-align: center;
      text-wrap: balance;
    }
  `,
};
