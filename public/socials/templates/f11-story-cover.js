// F11 "Story cover" (FORMAT-CATALOG.md): first slide of a story carousel.
// Full-bleed photo fading to black, a small accent kicker and a big 3-4 line
// headline at the bottom, optional club mark top right.

export default {
  id: 'f11-story-cover',
  name: 'Story cover',
  group: 'Club',
  size: [1080, 1440],

  fields: [
    { key: 'photo', type: 'image', label: 'Photo', help: 'A player portrait works best. Drag on the preview to move it.' },
    { key: 'kicker', type: 'text', label: 'Series name (small accent line)', default: 'BECOMING A CHAMPION', maxLength: 40, help: 'Leave empty to hide it.' },
    {
      key: 'headline',
      type: 'richtext',
      label: 'Headline',
      default: 'THE STORY OF OUR SEASON',
      help: 'Three or four lines read best. Wrap words in *stars* for the accent colour.',
    },
    { key: 'crest', type: 'toggle', label: 'Club mark top right', default: true },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: false },
  ],

  sample: {
    photo: { url: '/socials/fixtures/photo-2.jpg', x: 50, y: 30, zoom: 1 },
    kicker: 'BECOMING A CHAMPION',
    headline: 'FROM SUBS BENCH TO THE NSE GRAND FINAL',
    crest: true,
    grey: false,
  },

  render(d, ctx) {
    const kicker = d.kicker.trim()
      ? `<p class="t-f11-cover-kicker" data-fit data-fit-lines="1" data-fit-min="20">${ctx.esc(d.kicker)}</p>`
      : '';
    const crest = d.crest ? `<img class="t-f11-cover-mark" src="${ctx.esc(ctx.crest)}" alt="">` : '';
    return `
      <div class="t-f11-cover">
        <div class="photo${d.grey ? ' grey' : ''}" data-img="photo" style="${ctx.img(d.photo)}"></div>
        <div class="fade-bottom t-f11-cover-fade"></div>
        ${crest}
        <div class="t-f11-cover-foot">
          ${kicker}
          <h1 class="headline t-f11-cover-headline" data-fit data-fit-lines="4" data-fit-min="40">${ctx.rich(d.headline)}</h1>
        </div>
      </div>`;
  },

  css: `
    .t-f11-cover { position: absolute; inset: 0; }
    .t-f11-cover-fade { --fade-start: 46%; --fade-end: 92%; }
    .t-f11-cover-mark { position: absolute; top: 56px; right: 60px; height: 120px; width: auto; }

    .t-f11-cover-foot {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 64px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .t-f11-cover-kicker {
      width: 960px;
      margin-bottom: 22px;
      font-family: var(--headline-family), sans-serif;
      font-weight: var(--headline-weight);
      font-stretch: var(--headline-stretch);
      font-size: calc(46px * var(--headline-scale, 1));
      line-height: 1.1;
      text-transform: uppercase;
      text-align: center;
      white-space: nowrap;
      color: var(--accent);
    }
    .t-f11-cover-headline {
      width: 972px;
      font-size: calc(112px * var(--headline-scale, 1));
      text-align: center;
      text-wrap: balance;
    }
  `,
};
