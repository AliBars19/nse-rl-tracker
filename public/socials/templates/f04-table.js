// F4 "Standings + headline" (FORMAT-CATALOG.md): league table on a dark
// background (rank, crest, short name, P W L GD PTS for Rocket League), an
// accent cut line under the qualifying places, our row highlighted, and the F1
// crest-on-rule plus headline at the bottom.

const MAX_ROWS = 8;

const num = (n) => (Number.isFinite(Number(n)) ? String(Math.trunc(Number(n))) : '0');

function row(r, i, ctx) {
  const crest = r.crest?.url
    ? `<div class="photo t-f04-crestimg" data-img="rows.${i}.crest" style="${ctx.img(r.crest)}"></div>`
    : '';
  return `
    <div class="t-f04-row${r.ours ? ' ours' : ''}">
      <span class="t-f04-rank">${i + 1}</span>
      <span class="t-f04-crest">${crest}</span>
      <span class="t-f04-name" data-fit data-fit-lines="2" data-fit-min="18">${ctx.esc(r.name)}</span>
      <span class="t-f04-n">${num(r.p)}</span>
      <span class="t-f04-n">${num(r.w)}</span>
      <span class="t-f04-n">${num(r.l)}</span>
      <span class="t-f04-n">${num(r.gd)}</span>
      <span class="t-f04-n t-f04-pts">${num(r.pts)}</span>
    </div>`;
}

const team = (name, crest, p, w, gd, ours = false) => ({
  crest: crest ? { url: crest, x: 50, y: 50, zoom: 1 } : null,
  name, p, w, l: p - w, gd, pts: w * 3, ours,
});

export default {
  id: 'f04-table',
  name: 'Standings + headline',
  group: 'League',
  size: [1080, 1440],

  fields: [
    { key: 'title', type: 'text', label: 'Small line above the table', default: '', maxLength: 40, help: 'Optional, e.g. NSE DIVISION 1 | WEEK 6. Leave empty to hide it.' },
    {
      key: 'rows',
      type: 'list',
      label: 'Table rows (top to bottom)',
      itemLabel: 'Team',
      min: 1,
      max: MAX_ROWS,
      item: [
        { key: 'crest', type: 'image', label: 'Crest (optional)' },
        { key: 'name', type: 'text', label: 'Short name', default: 'TEAM', maxLength: 16, placeholder: 'CITY' },
        { key: 'p', type: 'number', label: 'Played', default: 0, min: 0, max: 99 },
        { key: 'w', type: 'number', label: 'Won', default: 0, min: 0, max: 99 },
        { key: 'l', type: 'number', label: 'Lost', default: 0, min: 0, max: 99 },
        { key: 'gd', type: 'number', label: 'Game difference', default: 0, min: -99, max: 99 },
        { key: 'pts', type: 'number', label: 'Points', default: 0, min: 0, max: 999 },
        { key: 'ours', type: 'toggle', label: 'Highlight this row (our team)', default: false },
      ],
    },
    { key: 'cutAfter', type: 'number', label: 'Cut line after place', default: 4, min: 0, max: MAX_ROWS, help: '0 hides the cut line.' },
    {
      key: 'headline',
      type: 'richtext',
      label: 'Headline',
      default: 'THE RACE FOR THE *PLAYOFFS*',
      help: 'Wrap words in *stars* for the accent colour. Enter starts a new line.',
    },
  ],

  sample: {
    title: 'NSE DIVISION 1 | WEEK 6',
    rows: [
      team('UOB', '/socials/fixtures/crest-opp-1.png', 6, 5, 11),
      team('CITY', '/socials/assets/brand/city-esports-logo-white.png', 6, 5, 9, true),
      team('KCL', '/socials/fixtures/crest-opp-2.png', 6, 4, 6),
      team('LDS', null, 6, 4, 3),
      team('BTH', null, 6, 3, 1),
      team('UCL', null, 6, 2, -4),
      team('MAN', null, 6, 1, -10),
      team('SHF', null, 6, 0, -16),
    ],
    cutAfter: 4,
    headline: 'ONE MORE *WIN* AND CITY ARE IN THE *PLAYOFFS*',
  },

  render(d, ctx) {
    const rows = d.rows.slice(0, MAX_ROWS);
    const cut = d.cutAfter > 0 && d.cutAfter < rows.length ? d.cutAfter : 0;
    const body = rows.map((r, i) => row(r, i, ctx) + (i + 1 === cut ? '<div class="t-f04-cut"></div>' : '')).join('');
    const title = d.title.trim() ? `<p class="t-f04-title" data-fit data-fit-lines="1" data-fit-min="20">${ctx.esc(d.title)}</p>` : '';
    return `
      <div class="t-f04">
        <div class="t-f04-table">
          ${title}
          <div class="t-f04-row t-f04-head">
            <span class="t-f04-rank">#</span><span class="t-f04-crest"></span><span class="t-f04-name">TEAM</span>
            <span class="t-f04-n">P</span><span class="t-f04-n">W</span><span class="t-f04-n">L</span><span class="t-f04-n">GD</span><span class="t-f04-n t-f04-pts">PTS</span>
          </div>
          ${body}
        </div>
        <div class="t-f04-foot">
          <div class="crest-rule t-f04-rule"><img src="${ctx.esc(ctx.crest)}" alt=""></div>
          <h1 class="headline t-f04-headline" data-fit data-fit-lines="3" data-fit-min="52">${ctx.rich(d.headline)}</h1>
        </div>
      </div>`;
  },

  css: `
    .t-f04 {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, #232427 0%, #18191b 48%, var(--c-black) 72%);
    }

    .t-f04-table { position: absolute; left: 0; right: 0; top: 40px; }
    .t-f04-title {
      margin: 0 64px 10px;
      font-family: 'Archivo', sans-serif;
      font-weight: 800;
      font-stretch: 100%;
      font-size: 30px;
      line-height: 1.2;
      color: var(--accent);
      white-space: nowrap;
    }
    .t-f04-row {
      display: grid;
      grid-template-columns: 56px 92px 1fr 88px 80px 80px 96px 112px;
      align-items: center;
      height: 96px;
      margin: 0 44px;
      padding: 0 20px;
      font-family: 'IBM Plex Sans', sans-serif;
      font-size: 34px;
      font-weight: 500;
      color: #e4e5e8;
    }
    .t-f04-row.ours { background: color-mix(in srgb, var(--accent) 26%, #17181b); color: var(--c-white); }
    .t-f04-head { height: 64px; font-size: 28px; font-weight: 500; color: #8b8d93; }
    .t-f04-rank { text-align: center; color: #b7b9be; }
    .t-f04-head .t-f04-rank { color: #8b8d93; }
    .t-f04-crest { position: relative; width: 64px; height: 64px; margin-left: 12px; overflow: hidden; }
    /* Crests keep their whole shape (contain, not cover) and have no placeholder block. */
    .t-f04-crestimg { background-color: transparent; background-size: contain !important; }
    .t-f04-name { font-weight: 700; line-height: 1.05; color: var(--c-white); padding-left: 4px; }
    .t-f04-head .t-f04-name { font-weight: 500; color: #8b8d93; }
    .t-f04-n { text-align: center; }
    .t-f04-pts { font-weight: 700; color: var(--c-white); }
    .t-f04-head .t-f04-pts { font-weight: 500; color: #8b8d93; }

    /* Cut line under the qualifying places: full width, accent. */
    .t-f04-cut { height: 4px; background: var(--accent); margin: -2px 0; position: relative; }

    .t-f04-foot {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 60px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .t-f04-rule { --crest-h: 104px; --crest-gap: 24px; --rule-w: 3px; margin-bottom: 28px; }
    .t-f04-headline {
      width: 972px;
      font-size: calc(104px * var(--headline-scale, 1));
      text-align: center;
      text-wrap: balance;
    }
  `,
};
