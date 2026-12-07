// F3 "Meme caption" (FORMAT-CATALOG.md): full-bleed photo (black and white by
// default) with a short white caption in the lower third: one small line over
// one huge line. The crest on a rule above the caption is optional.

export default {
  id: 'f03-meme',
  name: 'Meme caption',
  group: 'Club',
  size: [1080, 1440],

  fields: [
    { key: 'photo', type: 'image', label: 'Photo', help: 'Drag on the preview to move it.' },
    { key: 'small', type: 'richtext', label: 'Small line', default: 'ABSOLUTE', help: 'Wrap words in *stars* for the accent colour.' },
    { key: 'big', type: 'richtext', label: 'Big line', default: 'CINEMA', help: 'Keep it to one or two words. Long text wraps to two lines and shrinks to fit.' },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: true },
    { key: 'shade', type: 'toggle', label: 'Darken the bottom of the photo', default: true, help: 'Keeps white text readable on bright photos.' },
    { key: 'crestRule', type: 'toggle', label: 'Crest on a rule above the caption', default: false },
  ],

  sample: {
    photo: { url: '/socials/fixtures/photo-1.jpg', x: 50, y: 35, zoom: 1 },
    small: 'THAT 3-1 COMEBACK WAS',
    big: 'CINEMA',
    grey: true,
    shade: true,
    crestRule: false,
  },

  render(d, ctx) {
    const rule = d.crestRule ? `<div class="crest-rule t-f03-rule"><img src="${ctx.esc(ctx.crest)}" alt=""></div>` : '';
    const small = d.small.trim() ? `<p class="t-f03-small" data-fit data-fit-lines="1" data-fit-min="28">${ctx.rich(d.small)}</p>` : '';
    return `
      <div class="t-f03">
        <div class="photo${d.grey ? ' grey' : ''}" data-img="photo" style="${ctx.img(d.photo)}"></div>
        ${d.shade ? '<div class="fade-bottom t-f03-fade"></div>' : ''}
        <div class="t-f03-foot">
          ${rule}
          ${small}
          <p class="t-f03-big" data-fit data-fit-lines="2" data-fit-min="56">${ctx.rich(d.big)}</p>
        </div>
      </div>`;
  },

  css: `
    .t-f03 { position: absolute; inset: 0; }
    /* A soft shade only (not the F1 fade to black), so the photo still reads. */
    .t-f03-fade { --fade-start: 55%; --fade-end: 120%; }

    /* Caption anchored in the lower third, as in the reference (big line ends near 80%). */
    .t-f03-foot {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 270px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .t-f03-rule { --crest-h: 104px; --crest-gap: 24px; --rule-w: 3px; margin-bottom: 34px; }

    .t-f03-small,
    .t-f03-big {
      width: 960px;
      font-family: var(--headline-family), sans-serif;
      font-stretch: 100%;
      text-transform: uppercase;
      text-align: center;
      letter-spacing: -0.01em;
      color: var(--c-white);
    }
    .t-f03-small { white-space: nowrap; font-weight: 600; font-size: 64px; line-height: 1.1; }
    .t-f03-big {
      font-weight: 700;
      font-size: calc(196px * var(--headline-scale, 1));
      line-height: 1;
      text-wrap: balance;
      margin-top: -6px;
      letter-spacing: -0.02em;
    }
  `,
};
