// F5 "Full-time result" (FORMAT-CATALOG.md, reference ballerleagueuk "NDL 5-4 N5"):
// full-bleed celebration photo, huge serif italic series score on the right edge
// (ours on top, theirs at the bottom) with a crest under each digit, per-game
// lines down the left (ours top, theirs bottom), event mark top-left, team names
// in the right-hand corners, stage bottom-left and a halftone corner in the accent.

import { crest, ourSideFirst, stageName } from '../core/match.js';

const game = (label, text) => ({ label, text });

export default {
  id: 'f05-result',
  name: 'Full-time result',
  group: 'Match',
  size: [1080, 1440],

  fields: [
    { key: 'photo', type: 'image', label: 'Celebration photo', help: 'Drag on the preview to move it.' },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: false },
    { key: 'ourName', type: 'text', label: 'Our team', default: 'City Champions', maxLength: 32 },
    { key: 'ourScore', type: 'number', label: 'Our series score', default: 4, min: 0, max: 9 },
    { key: 'ourCrest', type: 'image', label: 'Our crest', help: 'Empty uses the City Esports mark.' },
    { key: 'theirName', type: 'text', label: 'Opponent', default: 'UoBeatYoAh', maxLength: 32 },
    { key: 'theirScore', type: 'number', label: 'Opponent series score', default: 2, min: 0, max: 9 },
    { key: 'theirCrest', type: 'image', label: 'Opponent crest', help: 'Empty shows their initials in a ring.' },
    {
      key: 'ourLines',
      type: 'list',
      label: 'Our lines (top left)',
      help: 'Games we won (G1, 3-1) or a scorer or MVP line.',
      itemLabel: 'Line',
      max: 7,
      item: [
        { key: 'label', type: 'text', label: 'Label', default: 'G1', maxLength: 6 },
        { key: 'text', type: 'text', label: 'Text', default: '3-1', maxLength: 28 },
      ],
      default: [game('G1', '3-1'), game('G2', '2-0'), game('G4', '2-1 OT'), game('G6', '4-2')],
    },
    {
      key: 'theirLines',
      type: 'list',
      label: 'Their lines (bottom left)',
      itemLabel: 'Line',
      max: 7,
      item: [
        { key: 'label', type: 'text', label: 'Label', default: 'G3', maxLength: 6 },
        { key: 'text', type: 'text', label: 'Text', default: '0-1', maxLength: 28 },
      ],
      default: [game('G3', '0-1'), game('G5', '2-3')],
    },
    { key: 'event', type: 'text', label: 'Event mark (top left)', default: 'NSE DIV 1', maxLength: 24 },
    { key: 'kicker', type: 'text', label: 'Kicker', default: '', maxLength: 20, placeholder: 'FULL TIME', help: 'Optional, e.g. FULL TIME or SERIES WIN. Empty hides it.' },
    { key: 'stage', type: 'text', label: 'Stage (bottom left)', default: 'GRAND FINAL', maxLength: 28 },
  ],

  sample: {
    photo: { url: '/fixtures/photo-2.jpg', x: 50, y: 35, zoom: 1 },
    grey: false,
    ourName: 'City Champions',
    ourScore: 4,
    ourCrest: null,
    theirName: 'UoBeatYoAh',
    theirScore: 2,
    theirCrest: { url: '/fixtures/crest-opp-1.png', x: 50, y: 50, zoom: 1 },
    ourLines: [game('G1', '3-1'), game('G2', '2-0'), game('G4', '2-1 OT'), game('G6', '4-2')],
    theirLines: [game('G3', '0-1'), game('G5', '2-3')],
    event: 'NSE DIV 1',
    kicker: 'SERIES WIN',
    stage: 'GRAND FINAL',
  },

  fromBracket(pick, data) {
    const s = ourSideFirst(pick);
    const score = (v, fallback) => (Number.isFinite(v) ? v : fallback);
    return {
      ...data,
      ourName: s.us || data.ourName,
      theirName: s.them || data.theirName,
      ourScore: score(s.usScore, data.ourScore),
      theirScore: score(s.themScore, data.theirScore),
      stage: stageName(pick.round?.name) || data.stage,
    };
  },

  render(d, ctx) {
    const lines = (list) => list.map((l) => `
      <div class="t-f05-line"><span class="t-f05-label" data-fit data-fit-min="14">${ctx.esc(l.label)}</span><span class="t-f05-text" data-fit data-fit-min="16">${ctx.esc(l.text)}</span></div>`).join('');
    const kicker = d.kicker.trim() ? `<p class="headline t-f05-kicker" data-fit data-fit-min="24">${ctx.esc(d.kicker)}</p>` : '';
    return `
      <div class="t-f05">
        <div class="photo${d.grey ? ' grey' : ''}" data-img="photo" style="${ctx.img(d.photo)}"></div>
        <div class="t-f05-shade"></div>
        <div class="halftone t-f05-dots"></div>

        <div class="t-f05-top">
          <p class="t-f05-event" data-fit data-fit-min="16">${ctx.esc(d.event)}</p>
          ${kicker}
          <div class="t-f05-lines">${lines(d.ourLines)}</div>
        </div>
        <p class="t-f05-name t-f05-ours" data-fit data-fit-lines="2" data-fit-min="18">${ctx.esc(d.ourName)}</p>

        <p class="serif-num t-f05-score t-f05-score-us">${ctx.esc(d.ourScore)}</p>
        ${crest(ctx, d.ourCrest, { path: 'ourCrest', name: d.ourName, cls: 't-f05-crest t-f05-crest-us', club: true })}
        ${crest(ctx, d.theirCrest, { path: 'theirCrest', name: d.theirName, cls: 't-f05-crest t-f05-crest-them' })}
        <p class="serif-num t-f05-score t-f05-score-them">${ctx.esc(d.theirScore)}</p>

        <div class="t-f05-bottom">
          <div class="t-f05-lines">${lines(d.theirLines)}</div>
          <p class="t-f05-stage" data-fit data-fit-min="16">${ctx.esc(d.stage)}</p>
        </div>
        <p class="t-f05-name t-f05-theirs" data-fit data-fit-lines="2" data-fit-min="18">${ctx.esc(d.theirName)}</p>
      </div>`;
  },

  css: `
    .t-f05 { position: absolute; inset: 0; }

    /* Linear shades only: dark down the left for the game lines, and at the top and bottom edges. */
    .t-f05-shade {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(90deg, rgba(11, 11, 10, 0.72) 0%, rgba(11, 11, 10, 0.35) 34%, rgba(11, 11, 10, 0) 58%),
        linear-gradient(180deg, rgba(11, 11, 10, 0.55) 0%, rgba(11, 11, 10, 0) 26%, rgba(11, 11, 10, 0) 70%, rgba(11, 11, 10, 0.8) 100%);
    }

    /* Halftone in the accent over the bottom-right corner, fading towards the middle. */
    .t-f05-dots {
      right: 0;
      bottom: 0;
      width: 700px;
      height: 860px;
      --dot-color: var(--accent);
      --dot-gap: 22px;
      --dot-r: 5.5px;
      -webkit-mask-image: linear-gradient(315deg, #000 8%, rgba(0, 0, 0, 0.55) 34%, transparent 62%);
      mask-image: linear-gradient(315deg, #000 8%, rgba(0, 0, 0, 0.55) 34%, transparent 62%);
    }

    /* Shared small caps style: headline family at a medium weight. */
    .t-f05-event, .t-f05-line, .t-f05-name, .t-f05-stage {
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      text-transform: uppercase;
      line-height: 1.15;
    }

    .t-f05-top { position: absolute; left: 64px; top: 56px; width: 470px; }
    .t-f05-event { width: 470px; font-size: 32px; color: var(--accent); white-space: nowrap; }
    .t-f05-kicker { width: 470px; margin-top: 14px; font-size: calc(54px * var(--headline-scale, 1)); white-space: nowrap; }
    .t-f05-top .t-f05-lines { margin-top: 60px; }

    .t-f05-line { display: flex; align-items: baseline; font-size: 30px; height: 46px; }
    .t-f05-label { flex: 0 0 112px; width: 112px; height: 46px; padding-right: 12px; white-space: nowrap; }
    .t-f05-text { flex: 0 0 358px; width: 358px; height: 46px; white-space: nowrap; }

    .t-f05-bottom { position: absolute; left: 64px; bottom: 60px; width: 470px; }
    .t-f05-stage { width: 470px; margin-top: 64px; font-size: 32px; color: var(--accent); white-space: nowrap; }

    .t-f05-name { position: absolute; right: 64px; width: 400px; font-size: 32px; text-align: right; }
    .t-f05-ours { top: 56px; max-height: 80px; }
    .t-f05-theirs { bottom: 60px; max-height: 80px; display: flex; flex-direction: column; justify-content: flex-end; }

    /* Series score: DM Serif italic digits hugging the right edge. */
    .t-f05-score {
      position: absolute;
      right: 58px;
      width: 420px;
      font-size: 470px;
      line-height: 0.8;
      text-align: right;
    }
    .t-f05-score-us { top: 150px; }
    .t-f05-score-them { bottom: 140px; }

    .t-f05-crest {
      position: absolute;
      right: 92px;
      width: 150px;
      height: 160px;
      background-size: contain !important;
    }
    .t-f05-crest-us { top: 560px; }
    .t-f05-crest-them { top: 750px; }
    .t-f05-crest.is-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      border: 5px solid #ffffff;
      border-radius: 50%;
      width: 150px;
      height: 150px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-size: 52px;
      background: rgba(11, 11, 10, 0.55);
    }
  `,
};
