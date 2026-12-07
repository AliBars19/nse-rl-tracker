// F10 "Stat grid" (FORMAT-CATALOG.md): optional photo on top fading into the
// background, a title, and a 2-column grid of up to 12 cards: crest, name and a
// big serif italic number with an optional unit (playoff odds, season stats).

const MAX_ROWS = 12;

function card(r, i, ctx) {
  const crest = r.crest?.url
    ? `<span class="t-f10-crest"><span class="photo t-f10-crestimg" data-img="rows.${i}.crest" style="${ctx.img(r.crest)}"></span></span>`
    : '';
  const unit = r.unit.trim() ? `<span class="t-f10-unit">${ctx.esc(r.unit)}</span>` : '';
  return `
    <div class="t-f10-row">
      ${crest}
      <span class="t-f10-name" data-fit data-fit-lines="2" data-fit-min="13">${ctx.esc(r.name)}</span>
      <span class="t-f10-value serif-num" data-fit data-fit-lines="1" data-fit-min="28">${ctx.esc(r.value)}${unit}</span>
    </div>`;
}

const team = (name, value, crest = null) => ({
  crest: crest ? { url: crest, x: 50, y: 50, zoom: 1 } : null,
  name, value, unit: '%',
});

export default {
  id: 'f10-stat-grid',
  name: 'Stat grid',
  group: 'League',
  size: [1080, 1440],

  fields: [
    { key: 'photo', type: 'image', label: 'Photo on top (optional)', help: 'A group photo works best. Leave empty for a plain background.' },
    { key: 'kicker', type: 'text', label: 'Small line above the title', default: '', maxLength: 40, help: 'Optional, e.g. NSE DIVISION 1.' },
    { key: 'title', type: 'richtext', label: 'Title', default: 'PLAYOFF ODDS', help: 'Wrap words in *stars* for the accent colour.' },
    {
      key: 'rows',
      type: 'list',
      label: 'Rows (fill the left column first)',
      itemLabel: 'Row',
      min: 1,
      max: MAX_ROWS,
      item: [
        { key: 'crest', type: 'image', label: 'Crest (optional)' },
        { key: 'name', type: 'text', label: 'Name', default: 'TEAM', maxLength: 28 },
        { key: 'value', type: 'text', label: 'Number', default: '0', maxLength: 8, placeholder: '96.8' },
        { key: 'unit', type: 'text', label: 'Unit (optional)', default: '', maxLength: 4, placeholder: '%' },
      ],
    },
    { key: 'cards', type: 'select', label: 'Card colour', options: [{ value: 'light', label: 'White cards' }, { value: 'dark', label: 'Dark cards' }], default: 'light' },
  ],

  sample: {
    photo: { url: '/socials/fixtures/photo-3.jpg', x: 50, y: 28, zoom: 1 },
    kicker: 'NSE DIVISION 1',
    title: 'PLAYOFF *ODDS*',
    rows: [
      team('UOBEATYOAH', '96.8', '/socials/fixtures/crest-opp-1.png'),
      team('CITY CHAMPIONS', '91.2', '/socials/assets/brand/city-esports-logo-white.png'),
      team('KCL KNIGHTS', '72.6', '/socials/fixtures/crest-opp-2.png'),
      team('LEEDS GRYPHONS', '54.1'),
      team('BATH BLUE', '33.0'),
      team('UCL SILVER', '18.4'),
      team('MANCHESTER MOTION', '9.7'),
      team('SHEFFIELD STEEL', '1.9'),
      team('WARWICK WOLVES', '0.8'),
      team('DURHAM DRIFT', '0.1'),
    ],
    cards: 'light',
  },

  render(d, ctx) {
    const rows = d.rows.slice(0, MAX_ROWS);
    const photo = d.photo?.url
      ? `<div class="photo" data-img="photo" style="${ctx.img(d.photo)}"></div><div class="t-f10-fade"></div>`
      : '';
    const kicker = d.kicker.trim() ? `<p class="t-f10-kicker" data-fit data-fit-lines="1" data-fit-min="18">${ctx.esc(d.kicker)}</p>` : '';
    return `
      <div class="t-f10 ${d.cards === 'dark' ? 'dark' : 'light'}${photo ? ' has-photo' : ''}">
        ${photo}
        <div class="t-f10-stack">
          ${kicker}
          <h1 class="headline t-f10-title" data-fit data-fit-lines="2" data-fit-min="40">${ctx.rich(d.title)}</h1>
          <div class="t-f10-grid" style="--rows:${Math.ceil(rows.length / 2)}">${rows.map((r, i) => card(r, i, ctx)).join('')}</div>
        </div>
      </div>`;
  },

  css: `
    .t-f10 { position: absolute; inset: 0; background: var(--c-navy); }
    .t-f10 > .photo { bottom: 40%; }
    /* The photo fades into the background (linear only). */
    .t-f10-fade {
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
      bottom: 40%;
      background: linear-gradient(180deg, rgba(7, 9, 13, 0) 45%, rgba(7, 9, 13, 0.7) 78%, var(--c-navy) 100%);
    }

    /* Title and grid sit at the bottom under a photo, centred without one. */
    .t-f10-stack {
      position: absolute;
      left: 48px;
      right: 48px;
      top: 48px;
      bottom: 48px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .t-f10.has-photo .t-f10-stack { justify-content: flex-end; }
    .t-f10-kicker {
      width: 100%;
      font-family: 'Archivo', sans-serif;
      font-weight: 800;
      font-stretch: 100%;
      font-size: 30px;
      line-height: 1.2;
      text-align: center;
      white-space: nowrap;
      color: var(--accent);
      margin-bottom: 8px;
    }
    .t-f10-title {
      width: 100%;
      font-size: calc(84px * var(--headline-scale, 1));
      text-align: center;
      text-wrap: balance;
      margin-bottom: 28px;
    }

    /* Two columns, filled top to bottom (left column first). */
    .t-f10-grid {
      width: 100%;
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: repeat(var(--rows), 82px);
      grid-auto-flow: column;
      gap: 12px 20px;
    }
    .t-f10-row {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 0 20px 0 14px;
      border-radius: 10px;
      background: var(--c-white);
      color: var(--c-black);
      min-width: 0;
    }
    .t-f10.dark .t-f10-row { background: #171a21; color: var(--c-white); }
    .t-f10-crest { position: relative; flex: 0 0 56px; height: 56px; overflow: hidden; }
    .t-f10-crestimg { background-color: transparent; background-size: contain !important; }
    /* A white club mark disappears on a white card, so crests sit on a dark tile there. */
    .t-f10.light .t-f10-crest { background: var(--c-black); border-radius: 8px; }
    .t-f10.light .t-f10-crestimg { inset: 6px; }
    .t-f10-name {
      flex: 1 1 auto;
      min-width: 0;
      max-height: 64px;
      font-family: 'Archivo', sans-serif;
      font-weight: 800;
      font-stretch: 100%;
      font-size: 27px;
      line-height: 1.05;
      text-transform: uppercase;
      letter-spacing: -0.01em;
    }
    .t-f10-value {
      flex: 0 0 auto;
      max-width: 190px;
      font-size: 58px;
      line-height: 1.1;
      white-space: nowrap;
      text-align: right;
    }
    .t-f10-unit { font-size: 0.82em; margin-left: 2px; }
  `,
};
