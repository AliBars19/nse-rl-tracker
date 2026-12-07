// F7 "Starting line-up" (FORMAT-CATALOG.md, reference ballerleagueuk MD9 line-ups),
// adapted to Rocket League 3v3: a column of 3 to 5 players (ghost serif number or
// role, first name, big surname or tag, square headshot), a hero cut-out on the
// right, our crest, "CITY CHAMPIONS VS OPPONENT", the title, the stage and a subs list.

import { crest, ourSideFirst, stageName } from '../core/match.js';

const player = (num, first, last, note, url) => ({ photo: url ? { url, x: 50, y: 40, zoom: 1 } : null, num, first, last, note });

export default {
  id: 'f07-lineup',
  name: 'Starting line-up',
  group: 'Match',
  size: [1080, 1440],

  fields: [
    { key: 'hero', type: 'image', label: 'Hero photo (right)', help: 'A cut-out PNG or a portrait. Drag on the preview to move it.' },
    {
      key: 'players',
      type: 'list',
      label: 'Players',
      help: '3 starters, up to 5 rows.',
      itemLabel: 'Player',
      min: 1,
      max: 5,
      item: [
        { key: 'photo', type: 'image', label: 'Headshot' },
        { key: 'num', type: 'text', label: 'Ghost number or role', default: '', maxLength: 3 },
        { key: 'first', type: 'text', label: 'First name (small)', default: '', maxLength: 20 },
        { key: 'last', type: 'text', label: 'Name or tag (big)', default: '', maxLength: 20 },
        { key: 'note', type: 'text', label: 'Note (accent)', default: '', maxLength: 16, placeholder: 'CAPTAIN' },
      ],
      default: [player('7', 'ALEX', 'VORTEX', 'CAPTAIN'), player('11', 'SAM', 'KESTREL', ''), player('23', 'JAY', 'NOVA', '')],
    },
    { key: 'ourName', type: 'text', label: 'Our team', default: 'City Champions', maxLength: 32 },
    { key: 'theirName', type: 'text', label: 'Opponent', default: 'UoBeatYoAh', maxLength: 32 },
    { key: 'crest', type: 'image', label: 'Crest', help: 'Empty uses the City Esports mark.' },
    { key: 'title', type: 'richtext', label: 'Title', default: 'STARTING\nLINE-UP', help: 'Enter starts a new line. *Stars* for the accent.' },
    { key: 'stage', type: 'text', label: 'Stage', default: 'GRAND FINAL', maxLength: 28 },
    { key: 'subsLabel', type: 'text', label: 'Subs heading', default: 'SUBS', maxLength: 16 },
    {
      key: 'subs',
      type: 'list',
      label: 'Subs',
      itemLabel: 'Sub',
      max: 4,
      item: [
        { key: 'num', type: 'text', label: 'Number', default: '', maxLength: 3 },
        { key: 'name', type: 'text', label: 'Name', default: '', maxLength: 28 },
      ],
      default: [{ num: '4', name: 'MILO FLARE' }],
    },
    { key: 'event', type: 'text', label: 'Event mark (top right)', default: 'NSE DIV 1', maxLength: 24 },
  ],

  sample: {
    hero: { url: '/fixtures/cutout-2.png', x: 50, y: 20, zoom: 1 },
    players: [
      player('7', 'ALEX', 'VORTEX', 'CAPTAIN', '/fixtures/headshot-1.jpg'),
      player('11', 'SAM', 'KESTREL', '', '/fixtures/headshot-2.jpg'),
      player('23', 'JAY', 'NOVA', '', '/fixtures/headshot-1.jpg'),
    ],
    ourName: 'City Champions',
    theirName: 'UoBeatYoAh',
    crest: null,
    title: 'STARTING\nLINE-UP',
    stage: 'GRAND FINAL',
    subsLabel: 'SUBS',
    subs: [{ num: '4', name: 'MILO FLARE' }, { num: '19', name: 'RYAN ORBIT' }],
    event: 'NSE DIV 1',
  },

  fromBracket(pick, data) {
    const s = ourSideFirst(pick);
    return {
      ...data,
      ourName: s.us || data.ourName,
      theirName: s.them || data.theirName,
      stage: stageName(pick.round?.name) || data.stage,
    };
  },

  render(d, ctx) {
    const rows = d.players.map((p, i) => `
      <div class="t-f07-row">
        <div class="t-f07-who">
          <span class="serif-num t-f07-ghost">${ctx.esc(p.num)}</span>
          <p class="t-f07-first" data-fit data-fit-lines="1" data-fit-min="12">${ctx.esc(p.first)}</p>
          <p class="t-f07-last" data-fit data-fit-lines="2" data-fit-min="14">${ctx.esc(p.last)}</p>
          ${p.note.trim() ? `<p class="t-f07-note" data-fit data-fit-lines="1" data-fit-min="12">${ctx.esc(p.note)}</p>` : ''}
        </div>
        <div class="t-f07-tile"><div class="photo" data-img="players.${i}.photo" style="${ctx.img(p.photo)}"></div></div>
      </div>`).join('');
    const subs = d.subs.length ? `
      <div class="t-f07-subs">
        <p class="t-f07-subs-label">${ctx.esc(d.subsLabel)}</p>
        ${d.subs.map((s) => `<div class="t-f07-sub"><span class="t-f07-sub-num">${ctx.esc(s.num)}</span><span class="t-f07-sub-name" data-fit data-fit-min="14">${ctx.esc(s.name)}</span></div>`).join('')}
      </div>` : '';
    return `
      <div class="t-f07">
        <div class="t-f07-hero" data-img="hero" style="${ctx.img(d.hero)}"></div>
        <div class="t-f07-shade"></div>

        <p class="t-f07-event" data-fit data-fit-lines="1" data-fit-min="14">${ctx.esc(d.event)}</p>

        <div class="t-f07-rows n${d.players.length}">${rows}</div>

        <div class="t-f07-side">
          <div class="t-f07-main">
            ${crest(ctx, d.crest, { path: 'crest', name: d.ourName, cls: 't-f07-crest', club: true })}
            <p class="t-f07-match" data-fit data-fit-lines="2" data-fit-min="16">${ctx.esc(d.ourName)} VS ${ctx.esc(d.theirName)}</p>
            <h1 class="headline t-f07-title" data-fit data-fit-lines="2" data-fit-min="40">${ctx.rich(d.title)}</h1>
            <p class="t-f07-stage" data-fit data-fit-lines="1" data-fit-min="16">${ctx.esc(d.stage)}</p>
          </div>
          ${subs}
        </div>
      </div>`;
  },

  css: `
    .t-f07 { position: absolute; inset: 0; background: linear-gradient(160deg, #1a1b20 0%, var(--c-ink) 45%, var(--c-navy) 100%); }

    /* Hero fills the right two thirds; a cut-out PNG shows the dark background through it. */
    .t-f07-hero { position: absolute; left: 380px; top: 60px; right: -60px; bottom: 0; background-repeat: no-repeat; }
    .t-f07-shade {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(90deg, var(--c-black) 0%, rgba(11, 11, 10, 0.9) 34%, rgba(11, 11, 10, 0) 62%),
        linear-gradient(0deg, rgba(11, 11, 10, 0.95) 0%, rgba(11, 11, 10, 0.6) 26%, rgba(11, 11, 10, 0) 52%);
    }

    .t-f07-event {
      position: absolute;
      right: 56px;
      top: 64px;
      width: 420px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: 30px;
      line-height: 1.2;
      text-align: right;
      text-transform: uppercase;
      white-space: nowrap;
      color: var(--accent);
    }

    /* Player column: rows centred vertically; the tile shrinks as rows are added. */
    .t-f07-rows {
      position: absolute;
      left: 40px;
      top: 70px;
      bottom: 70px;
      width: 550px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      --tile: 280px;
      gap: 84px;
    }
    .t-f07-rows.n4 { --tile: 250px; gap: 46px; }
    .t-f07-rows.n5 { --tile: 226px; gap: 30px; }
    .t-f07-row { display: flex; align-items: center; gap: 14px; height: var(--tile); }
    .t-f07-who {
      position: relative;
      width: 250px;
      height: var(--tile);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      text-transform: uppercase;
    }
    .t-f07-ghost {
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      transform: translateY(-50%);
      font-size: 250px;
      line-height: 1;
      color: rgba(255, 255, 255, 0.13);
      white-space: nowrap;
      overflow: hidden;
    }
    .t-f07-first, .t-f07-last, .t-f07-note { position: relative; width: 250px; font-family: var(--headline-family), sans-serif; line-height: 1.08; }
    .t-f07-first { font-weight: 700; font-stretch: 110%; font-size: 28px; white-space: nowrap; }
    .t-f07-last { font-weight: 800; font-stretch: 112%; font-size: 46px; }
    .t-f07-note { font-weight: 800; font-stretch: 110%; font-size: 22px; margin-top: 6px; color: var(--accent); white-space: nowrap; }

    .t-f07-tile {
      position: relative;
      flex: 0 0 var(--tile);
      width: var(--tile);
      height: var(--tile);
      border-radius: 22px;
      overflow: hidden;
      background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 45%, #2a2c31) 0%, #1a1b1e 100%);
    }

    /* Right column: crest, match line, title and stage on top, subs at the bottom. */
    .t-f07-side {
      position: absolute;
      left: 612px;
      right: 40px;
      top: 560px;
      bottom: 70px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .t-f07-crest { width: 150px; height: 150px; margin-bottom: 26px; background-size: contain !important; background-position: left center !important; }
    .t-f07-crest.is-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 140px;
      height: 140px;
      border: 5px solid #ffffff;
      border-radius: 50%;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-size: 50px;
      background: rgba(11, 11, 10, 0.6);
    }
    .t-f07-match, .t-f07-stage, .t-f07-subs-label {
      width: 428px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: 30px;
      line-height: 1.15;
      text-wrap: balance;
      text-transform: uppercase;
      color: var(--accent);
    }
    .t-f07-stage { white-space: nowrap; margin-top: 10px; }
    .t-f07-title { width: 428px; margin-top: 12px; font-size: calc(96px * var(--headline-scale, 1)); line-height: 0.98; }

    .t-f07-subs-label { margin-bottom: 14px; }
    .t-f07-sub {
      display: flex;
      align-items: baseline;
      height: 46px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 700;
      font-stretch: 108%;
      font-size: 28px;
      line-height: 1.3;
      text-transform: uppercase;
    }
    .t-f07-sub-num { flex: 0 0 66px; }
    .t-f07-sub-name { width: 362px; height: 46px; white-space: nowrap; }
  `,
};
