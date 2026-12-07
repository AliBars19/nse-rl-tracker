// F9 "Series card" (FORMAT-CATALOG.md, reference ballerleagueuk MD9 carousel, game
// slides): "SERIES" across the top with a serif italic number, event mark on the
// left and both crests on the right, a photo band with one face per team, the two
// team names big with VS between, and a date bar in the accent along the bottom.

import { crest, ourSideFirst, stageName } from '../core/match.js';
import { luminance } from '../core/color.js';

export default {
  id: 'f09-game-card',
  name: 'Series card',
  group: 'League',
  size: [1080, 1440],

  fields: [
    { key: 'word', type: 'text', label: 'Top word', default: 'SERIES', maxLength: 10 },
    { key: 'number', type: 'text', label: 'Number (accent)', default: '01', maxLength: 3 },
    { key: 'event', type: 'text', label: 'Event mark (left)', default: 'NSE DIV 1', maxLength: 20 },
    { key: 'ourName', type: 'text', label: 'Our team', default: 'City Champions', maxLength: 32 },
    { key: 'ourCrest', type: 'image', label: 'Our crest', help: 'Empty uses the City Esports mark.' },
    { key: 'ourPhoto', type: 'image', label: 'Our face (left)', help: 'Cut-out PNG or a photo.' },
    { key: 'theirName', type: 'text', label: 'Opponent', default: 'UoBeatYoAh', maxLength: 32 },
    { key: 'theirCrest', type: 'image', label: 'Opponent crest', help: 'Empty shows their initials in a ring.' },
    { key: 'theirPhoto', type: 'image', label: 'Their face (right)' },
    { key: 'band', type: 'image', label: 'Band background', help: 'Optional photo behind the two faces.' },
    { key: 'date', type: 'text', label: 'Date bar', default: 'SAT 5 DEC | 7:15PM | BO7', maxLength: 40 },
  ],

  sample: {
    word: 'SERIES',
    number: '01',
    event: 'NSE DIV 1',
    ourName: 'City Champions',
    ourCrest: null,
    ourPhoto: { url: '/fixtures/cutout-1.png', x: 50, y: 18, zoom: 1 },
    theirName: 'UoBeatYoAh',
    theirCrest: { url: '/fixtures/crest-opp-1.png', x: 50, y: 50, zoom: 1 },
    theirPhoto: { url: '/fixtures/cutout-2.png', x: 50, y: 18, zoom: 1 },
    band: { url: '/fixtures/photo-2.jpg', x: 50, y: 60, zoom: 1 },
    date: 'SAT 5 DEC | 7:15PM | BO7',
  },

  fromBracket(pick, data) {
    const s = ourSideFirst(pick);
    const parts = [pick.round?.date, stageName(pick.round?.name), pick.round?.bestOf ? `BO${pick.round.bestOf}` : ''].filter(Boolean);
    return {
      ...data,
      ourName: s.us || data.ourName,
      theirName: s.them || data.theirName,
      date: parts.length ? parts.join(' | ') : data.date,
    };
  },

  render(d, ctx) {
    const light = luminance(ctx.accent) > 0.4;
    return `
      <div class="t-f09-gc${light ? ' on-light' : ''}">
        <div class="halftone t-f09-gc-dots t-f09-gc-dots-top"></div>
        <div class="halftone t-f09-gc-dots t-f09-gc-dots-low"></div>

        <p class="headline t-f09-gc-word" data-fit data-fit-lines="1" data-fit-min="90">${ctx.esc(d.word)}</p>
        <p class="serif-num t-f09-gc-num" data-fit data-fit-min="80">${ctx.esc(d.number)}</p>

        <div class="t-f09-gc-event">
          <img src="${ctx.esc(ctx.crest)}" alt="">
          <p data-fit data-fit-lines="2" data-fit-min="14">${ctx.esc(d.event)}</p>
        </div>
        <div class="t-f09-gc-crests">
          ${crest(ctx, d.ourCrest, { path: 'ourCrest', name: d.ourName, cls: 't-f09-gc-crest', club: true })}
          ${crest(ctx, d.theirCrest, { path: 'theirCrest', name: d.theirName, cls: 't-f09-gc-crest' })}
        </div>

        <div class="t-f09-gc-band">
          ${d.band ? `<div class="photo t-f09-gc-band-bg" data-img="band" style="${ctx.img(d.band)}"></div>` : ''}
          <div class="t-f09-gc-band-tint"></div>
          <div class="t-f09-gc-face t-f09-gc-face-us" data-img="ourPhoto" style="${ctx.img(d.ourPhoto)}"></div>
          <div class="t-f09-gc-face t-f09-gc-face-them" data-img="theirPhoto" style="${ctx.img(d.theirPhoto)}"></div>
        </div>

        <div class="t-f09-gc-teams">
          <p class="headline t-f09-gc-team" data-fit data-fit-lines="1" data-fit-min="44">${ctx.esc(d.ourName)}</p>
          <p class="serif-num t-f09-gc-vs">vs</p>
          <p class="headline t-f09-gc-team" data-fit data-fit-lines="1" data-fit-min="44">${ctx.esc(d.theirName)}</p>
        </div>

        <div class="t-f09-gc-bar"><p class="headline" data-fit data-fit-lines="1" data-fit-min="28">${ctx.esc(d.date)}</p></div>
      </div>`;
  },

  css: `
    .t-f09-gc { position: absolute; inset: 0; background: linear-gradient(180deg, #121417 0%, var(--c-ink) 50%, var(--c-navy) 100%); --bar-fg: #ffffff; }
    .t-f09-gc.on-light { --bar-fg: var(--c-ink); }

    .t-f09-gc-dots { --dot-color: var(--accent); --dot-gap: 20px; --dot-r: 4.6px; }
    .t-f09-gc-dots-top {
      left: 0;
      top: 0;
      width: 760px;
      height: 470px;
      -webkit-mask-image: linear-gradient(110deg, #000 0%, rgba(0, 0, 0, 0.45) 35%, transparent 70%);
      mask-image: linear-gradient(110deg, #000 0%, rgba(0, 0, 0, 0.45) 35%, transparent 70%);
    }
    .t-f09-gc-dots-low {
      right: 0;
      top: 920px;
      width: 760px;
      height: 420px;
      -webkit-mask-image: linear-gradient(290deg, #000 0%, rgba(0, 0, 0, 0.45) 35%, transparent 70%);
      mask-image: linear-gradient(290deg, #000 0%, rgba(0, 0, 0, 0.45) 35%, transparent 70%);
    }

    .t-f09-gc-word {
      position: absolute;
      left: 20px;
      top: 4px;
      width: 1040px;
      font-size: calc(250px * var(--headline-scale, 1));
      line-height: 0.86;
      text-align: center;
      white-space: nowrap;
    }
    .t-f09-gc-num {
      position: absolute;
      left: 340px;
      top: 190px;
      width: 400px;
      height: 250px;
      font-size: 230px;
      line-height: 1.05;
      text-align: center;
      white-space: nowrap;
      color: var(--accent);
    }

    .t-f09-gc-event { position: absolute; left: 50px; top: 270px; width: 300px; display: flex; align-items: center; gap: 14px; }
    .t-f09-gc-event img { width: 92px; height: auto; flex: 0 0 92px; }
    .t-f09-gc-event p {
      width: 194px;
      max-height: 64px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 108%;
      font-size: 26px;
      line-height: 1.1;
      text-transform: uppercase;
    }

    .t-f09-gc-crests { position: absolute; right: 56px; top: 262px; display: flex; gap: 22px; }
    .t-f09-gc-crest { position: relative; width: 110px; height: 120px; background-size: contain !important; }
    .t-f09-gc-crest.is-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 110px;
      height: 110px;
      margin-top: 5px;
      border: 4px solid #ffffff;
      border-radius: 50%;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-size: 40px;
    }

    /* Photo band with one face per team; cut-outs show the band photo behind them. */
    .t-f09-gc-band { position: absolute; left: 0; right: 0; top: 458px; height: 470px; overflow: hidden; background: #1a1b1e; }
    .t-f09-gc-band-bg { opacity: 0.7; }
    .t-f09-gc-band-tint { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11, 11, 10, 0.55) 0%, rgba(11, 11, 10, 0.1) 50%, color-mix(in srgb, var(--accent) 35%, transparent) 100%); }
    .t-f09-gc-face { position: absolute; top: 20px; bottom: 0; width: 560px; background-repeat: no-repeat; }
    .t-f09-gc-face-us { left: 0; }
    .t-f09-gc-face-them { right: 0; }

    .t-f09-gc-teams {
      position: absolute;
      left: 30px;
      right: 30px;
      top: 950px;
      height: 360px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .t-f09-gc-team { width: 1020px; font-size: calc(140px * var(--headline-scale, 1)); line-height: 0.92; text-align: center; white-space: nowrap; }
    .t-f09-gc-vs { font-size: 96px; line-height: 0.9; color: var(--accent); margin: 2px 0 6px; }

    .t-f09-gc-bar {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 112px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--accent);
      color: var(--bar-fg);
    }
    .t-f09-gc-bar p { width: 1000px; font-size: calc(64px * var(--headline-scale, 1)); line-height: 1; text-align: center; white-space: nowrap; }
  `,
};
