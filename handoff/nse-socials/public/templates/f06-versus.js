// F6 "Versus poster" (FORMAT-CATALOG.md, references ballerleagueuk "Betasquad Derby"
// and "Grudgement Day"): big 1-2 line title at the top, up to 3 player cut-outs per
// side (first one large in front), two crests with VS between, date line, stage line
// in the accent and the event mark at the bottom, with halftone corners.

import { crest, ourSideFirst, stageName } from '../core/match.js';

const cut = (url, y = 30) => ({ photo: { url, x: 50, y, zoom: 1 } });
// Slot order per side: the first player is the big one in front, then outer back, inner back.
const SLOTS = ['front', 'outer', 'inner'];

export default {
  id: 'f06-versus',
  name: 'Versus poster',
  group: 'Match',
  size: [1080, 1440],

  fields: [
    { key: 'title', type: 'text', label: 'Title, big line', default: 'GRAND', maxLength: 18 },
    { key: 'title2', type: 'text', label: 'Title, accent line', default: 'FINAL', maxLength: 24, help: 'Optional second line in the accent colour.' },
    {
      key: 'ours',
      type: 'list',
      label: 'Our players (left)',
      help: 'Cut-out PNGs with a transparent background work best. The first one stands in front.',
      itemLabel: 'Player',
      max: 3,
      item: [{ key: 'photo', type: 'image', label: 'Photo' }],
      default: [],
    },
    {
      key: 'theirs',
      type: 'list',
      label: 'Their players (right)',
      itemLabel: 'Player',
      max: 3,
      item: [{ key: 'photo', type: 'image', label: 'Photo' }],
      default: [],
    },
    { key: 'ourName', type: 'text', label: 'Our team', default: 'City Champions', maxLength: 32 },
    { key: 'ourCrest', type: 'image', label: 'Our crest', help: 'Empty uses the City Esports mark.' },
    { key: 'theirName', type: 'text', label: 'Opponent', default: 'UoBeatYoAh', maxLength: 32 },
    { key: 'theirCrest', type: 'image', label: 'Opponent crest', help: 'Empty shows their initials in a ring.' },
    { key: 'date', type: 'text', label: 'Date line', default: 'SATURDAY 5 DECEMBER', maxLength: 32 },
    { key: 'stage', type: 'text', label: 'Stage line (accent)', default: 'GRAND FINAL | BO7', maxLength: 32 },
    { key: 'event', type: 'text', label: 'Event mark (bottom)', default: 'NSE DIVISION 1', maxLength: 28 },
    { key: 'bg', type: 'image', label: 'Background photo', help: 'Optional, shown dimmed behind the players.' },
  ],

  sample: {
    title: 'GRAND',
    title2: 'FINAL',
    ours: [cut('/fixtures/cutout-1.png'), cut('/fixtures/cutout-2.png'), cut('/fixtures/cutout-1.png')],
    theirs: [cut('/fixtures/cutout-2.png'), cut('/fixtures/cutout-1.png'), cut('/fixtures/cutout-2.png')],
    ourName: 'City Champions',
    ourCrest: null,
    theirName: 'UoBeatYoAh',
    theirCrest: { url: '/fixtures/crest-opp-2.png', x: 50, y: 50, zoom: 1 },
    date: 'SATURDAY 5 DECEMBER',
    stage: 'GRAND FINAL | BO7',
    event: 'NSE DIVISION 1',
    bg: { url: '/fixtures/photo-3.jpg', x: 50, y: 50, zoom: 1 },
  },

  fromBracket(pick, data) {
    const s = ourSideFirst(pick);
    const stage = stageName(pick.round?.name);
    const bo = pick.round?.bestOf ? ` | BO${pick.round.bestOf}` : '';
    return {
      ...data,
      ourName: s.us || data.ourName,
      theirName: s.them || data.theirName,
      stage: stage ? stage + bo : data.stage,
      date: pick.round?.date || data.date,
    };
  },

  render(d, ctx) {
    const side = (list, key, team) => list
      .map((p, i) => ({ p, i, slot: SLOTS[i] }))
      .filter(({ p }) => p.photo)
      .reverse() // back row first so the front player paints on top
      .map(({ i, p, slot }) => `<div class="t-f06-player ${team} s-${slot}" data-img="${key}.${i}.photo" style="${ctx.img(p.photo)}"></div>`)
      .join('');
    const title2 = d.title2.trim() ? `<p class="headline t-f06-title2" data-fit data-fit-lines="1" data-fit-min="48">${ctx.esc(d.title2)}</p>` : '';
    return `
      <div class="t-f06">
        ${d.bg ? `<div class="photo t-f06-bg" data-img="bg" style="${ctx.img(d.bg)}"></div>` : ''}
        <div class="t-f06-dim"></div>
        <div class="halftone t-f06-dots t-f06-dots-tl"></div>
        <div class="halftone t-f06-dots t-f06-dots-br"></div>

        ${side(d.ours, 'ours', 'us')}
        ${side(d.theirs, 'theirs', 'them')}
        <div class="t-f06-floor"></div>

        <div class="t-f06-title">
          <p class="headline t-f06-title1" data-fit data-fit-lines="1" data-fit-min="64">${ctx.esc(d.title)}</p>
          ${title2}
        </div>

        <div class="t-f06-crests">
          <div class="t-f06-team">
            ${crest(ctx, d.ourCrest, { path: 'ourCrest', name: d.ourName, cls: 't-f06-crest', club: true })}
            <p class="t-f06-name" data-fit data-fit-lines="2" data-fit-min="14">${ctx.esc(d.ourName)}</p>
          </div>
          <p class="t-f06-vs">VS</p>
          <div class="t-f06-team">
            ${crest(ctx, d.theirCrest, { path: 'theirCrest', name: d.theirName, cls: 't-f06-crest' })}
            <p class="t-f06-name" data-fit data-fit-lines="2" data-fit-min="14">${ctx.esc(d.theirName)}</p>
          </div>
        </div>

        <div class="t-f06-foot">
          <p class="t-f06-date" data-fit data-fit-lines="1" data-fit-min="28">${ctx.esc(d.date)}</p>
          <p class="t-f06-stage" data-fit data-fit-lines="1" data-fit-min="18">${ctx.esc(d.stage)}</p>
          <div class="t-f06-event"><img src="${ctx.esc(ctx.crest)}" alt=""><span data-fit data-fit-lines="1" data-fit-min="14">${ctx.esc(d.event)}</span></div>
        </div>
      </div>`;
  },

  css: `
    .t-f06 { position: absolute; inset: 0; background: linear-gradient(180deg, #16181c 0%, var(--c-ink) 55%, var(--c-black) 100%); }
    .t-f06-bg { opacity: 0.45; }
    .t-f06-dim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(11, 11, 10, 0.2) 0%, rgba(11, 11, 10, 0.55) 100%); }

    .t-f06-dots { width: 560px; height: 640px; --dot-color: var(--accent); --dot-gap: 20px; --dot-r: 4.5px; }
    .t-f06-dots-tl {
      left: 0;
      top: 0;
      -webkit-mask-image: linear-gradient(135deg, #000 0%, rgba(0, 0, 0, 0.5) 30%, transparent 58%);
      mask-image: linear-gradient(135deg, #000 0%, rgba(0, 0, 0, 0.5) 30%, transparent 58%);
    }
    .t-f06-dots-br {
      right: 0;
      bottom: 0;
      -webkit-mask-image: linear-gradient(315deg, #000 0%, rgba(0, 0, 0, 0.5) 30%, transparent 58%);
      mask-image: linear-gradient(315deg, #000 0%, rgba(0, 0, 0, 0.5) 30%, transparent 58%);
    }

    /* Player cut-outs: 3:4 boxes, back row higher and smaller, front player large near the middle. */
    .t-f06-player { position: absolute; background-repeat: no-repeat; }
    .t-f06-player.s-front { top: 550px; width: 450px; height: 600px; }
    .t-f06-player.s-outer { top: 430px; width: 300px; height: 400px; }
    .t-f06-player.s-inner { top: 380px; width: 300px; height: 400px; }
    .t-f06-player.us.s-front { left: 120px; }
    .t-f06-player.us.s-outer { left: -40px; }
    .t-f06-player.us.s-inner { left: 170px; }
    .t-f06-player.them.s-front { right: 120px; }
    .t-f06-player.them.s-outer { right: -40px; }
    .t-f06-player.them.s-inner { right: 170px; }

    /* Players fade into the floor so the crests and date read cleanly. */
    .t-f06-floor {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(11, 11, 10, 0) 52%, rgba(11, 11, 10, 0.78) 68%, var(--c-black) 80%);
    }

    .t-f06-title { position: absolute; left: 40px; right: 40px; top: 44px; text-align: center; }
    .t-f06-title1, .t-f06-title2 { width: 1000px; line-height: 0.92; transform: skewX(-9deg); white-space: nowrap; }
    .t-f06-title1 { font-size: calc(200px * var(--headline-scale, 1)); }
    .t-f06-title2 { font-size: calc(118px * var(--headline-scale, 1)); color: var(--accent); margin-top: 6px; }

    .t-f06-crests {
      position: absolute;
      left: 0;
      right: 0;
      top: 830px;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      gap: 34px;
    }
    .t-f06-team { width: 300px; display: flex; flex-direction: column; align-items: center; }
    .t-f06-crest { width: 190px; height: 210px; position: relative; background-size: contain !important; }
    .t-f06-crest.is-empty {
      width: 190px;
      height: 190px;
      margin: 10px 0;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 6px solid #ffffff;
      border-radius: 50%;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-size: 66px;
      background: rgba(11, 11, 10, 0.6);
    }
    .t-f06-name {
      width: 300px;
      max-height: 64px;
      margin-top: 14px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 700;
      font-stretch: 110%;
      font-size: 26px;
      line-height: 1.15;
      text-align: center;
      text-transform: uppercase;
    }
    .t-f06-vs {
      margin-top: 60px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 900;
      font-stretch: 125%;
      font-size: 72px;
      line-height: 1;
      color: var(--accent);
      transform: skewX(-9deg);
    }

    .t-f06-foot { position: absolute; left: 60px; right: 60px; bottom: 56px; display: flex; flex-direction: column; align-items: center; }
    .t-f06-date, .t-f06-stage {
      width: 960px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 100%;
      text-align: center;
      text-transform: uppercase;
      white-space: nowrap;
      line-height: 1.1;
    }
    .t-f06-date { font-size: 70px; }
    .t-f06-stage { font-size: 40px; margin-top: 8px; color: var(--accent); }
    .t-f06-event { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 44px; width: 960px; }
    .t-f06-event img { height: 58px; width: auto; }
    .t-f06-event span {
      max-width: 700px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: 32px;
      text-transform: uppercase;
      white-space: nowrap;
      line-height: 1.2;
    }
  `,
};
