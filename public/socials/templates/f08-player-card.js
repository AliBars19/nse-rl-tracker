// F8 "Player card" (FORMAT-CATALOG.md, reference ballerleagueuk wildcards): a huge
// 2-line title at the top, the player photo in a rounded card, a name plate with
// crest and two stat cells, an optional "powered by" sponsor line and vertical
// side labels. Good for MATCH MVP, NEW SIGNING, PLAYER OF THE SERIES.

import { crest } from '../core/match.js';
import { luminance } from '../core/color.js';

export default {
  id: 'f08-player-card',
  name: 'Player card',
  group: 'Player',
  size: [1080, 1440],

  fields: [
    { key: 'title', type: 'richtext', label: 'Title', default: 'MATCH\nMVP', help: 'Two short lines, e.g. MATCH MVP or NEW SIGNING. *Stars* colour words on the dark background.' },
    { key: 'bg', type: 'select', label: 'Background', options: [{ value: 'accent', label: 'Accent colour' }, { value: 'dark', label: 'Dark' }], default: 'accent' },
    { key: 'photo', type: 'image', label: 'Player photo', help: 'Drag on the preview to move it.' },
    { key: 'first', type: 'text', label: 'First name (small)', default: 'ALEX', maxLength: 20 },
    { key: 'last', type: 'text', label: 'Name or tag (big)', default: 'VORTEX', maxLength: 24 },
    { key: 'crest', type: 'image', label: 'Crest on the name plate', help: 'Empty uses the City Esports mark.' },
    { key: 'stat1Label', type: 'text', label: 'Stat 1 label', default: 'GOALS', maxLength: 10 },
    { key: 'stat1Value', type: 'text', label: 'Stat 1 value', default: '7', maxLength: 6 },
    { key: 'stat2Label', type: 'text', label: 'Stat 2 label', default: 'SAVES', maxLength: 10 },
    { key: 'stat2Value', type: 'text', label: 'Stat 2 value', default: '11', maxLength: 6 },
    { key: 'leftLabel', type: 'text', label: 'Side label, left', default: 'GRAND FINAL | BO7', maxLength: 32 },
    { key: 'rightLabel', type: 'text', label: 'Side label, right', default: 'CITY ESPORTS', maxLength: 32 },
    { key: 'sponsorLabel', type: 'text', label: 'Sponsor heading', default: 'POWERED BY', maxLength: 20 },
    { key: 'sponsorText', type: 'text', label: 'Sponsor name', default: '', maxLength: 24, help: 'The sponsor line shows when a name or logo is set.' },
    { key: 'sponsorLogo', type: 'image', label: 'Sponsor logo', help: 'Transparent PNG works best.' },
  ],

  sample: {
    title: 'MATCH\nMVP',
    bg: 'accent',
    photo: { url: '/socials/fixtures/photo-1.jpg', x: 50, y: 24, zoom: 1 },
    first: 'ALEX',
    last: 'VORTEX',
    crest: null,
    stat1Label: 'GOALS',
    stat1Value: '7',
    stat2Label: 'SAVES',
    stat2Value: '11',
    leftLabel: 'GRAND FINAL | BO7',
    rightLabel: 'CITY ESPORTS',
    sponsorLabel: 'POWERED BY',
    sponsorText: '',
    sponsorLogo: null,
  },

  render(d, ctx) {
    const light = d.bg === 'accent' && luminance(ctx.accent) > 0.4;
    const hasSponsor = Boolean(d.sponsorText.trim() || d.sponsorLogo);
    const crestBox = crest(ctx, d.crest, { path: 'crest', name: d.last, cls: 't-f08-crest', club: true });
    const stat = (label, value) => `
      <div class="t-f08-stat">
        <p class="t-f08-stat-label" data-fit data-fit-lines="1" data-fit-min="12">${ctx.esc(label)}</p>
        <p class="serif-num t-f08-stat-value" data-fit data-fit-lines="1" data-fit-min="24">${ctx.esc(value)}</p>
      </div>`;
    const sponsor = hasSponsor ? `
      <div class="t-f08-sponsor">
        ${d.sponsorLabel.trim() ? `<p class="t-f08-sponsor-label">${ctx.esc(d.sponsorLabel)}</p>` : ''}
        ${d.sponsorLogo
          ? `<div class="t-f08-sponsor-logo" data-img="sponsorLogo" style="${ctx.img(d.sponsorLogo)}"></div>`
          : `<p class="headline t-f08-sponsor-name" data-fit data-fit-lines="1" data-fit-min="28">${ctx.esc(d.sponsorText)}</p>`}
      </div>` : '';
    const classes = ['t-f08', d.bg === 'dark' ? 'on-dark' : 'on-accent', light ? 'on-light' : '', hasSponsor ? 'has-sponsor' : ''].filter(Boolean).join(' ');
    return `
      <div class="${classes}">
        <div class="halftone t-f08-dots"></div>

        <p class="t-f08-side t-f08-side-left" data-fit data-fit-min="14">${ctx.esc(d.leftLabel)}</p>
        <p class="t-f08-side t-f08-side-right" data-fit data-fit-min="14">${ctx.esc(d.rightLabel)}</p>

        <div class="t-f08-card">
          <div class="photo" data-img="photo" style="${ctx.img(d.photo)}"></div>
          <div class="t-f08-plate">
            ${crestBox}
            <div class="t-f08-name">
              <p class="t-f08-first" data-fit data-fit-lines="1" data-fit-min="14">${ctx.esc(d.first)}</p>
              <p class="t-f08-last" data-fit data-fit-lines="1" data-fit-min="20">${ctx.esc(d.last)}</p>
            </div>
            <div class="t-f08-stats">${stat(d.stat1Label, d.stat1Value)}${stat(d.stat2Label, d.stat2Value)}</div>
          </div>
        </div>

        <h1 class="headline t-f08-title" data-fit data-fit-lines="2" data-fit-min="90">${ctx.rich(d.title)}</h1>
        ${sponsor}
      </div>`;
  },

  css: `
    .t-f08 { position: absolute; inset: 0; --fg: #ffffff; --card-bottom: 64px; }
    .t-f08.on-accent { background: var(--accent); }
    .t-f08.on-dark { background: linear-gradient(180deg, #17181c 0%, var(--c-black) 100%); }
    .t-f08.on-light { --fg: var(--c-ink); }
    .t-f08.has-sponsor { --card-bottom: 214px; }
    /* A dark title would vanish where it overlaps the dark card, so on a light
       accent the card starts below the title instead. */
    .t-f08.on-light { --card-top: calc(440px + (var(--headline-scale, 1) - 1) * 550px); }

    /* On an accent background the accent words keep the title colour: an ink word
       over the dark card would not read. Stars only colour words on the dark background. */
    .t-f08.on-accent .acc { color: inherit; }

    .t-f08-dots {
      inset: 0;
      --dot-color: rgba(0, 0, 0, 0.16);
      --dot-gap: 18px;
      --dot-r: 3.2px;
      -webkit-mask-image: linear-gradient(160deg, transparent 30%, #000 100%);
      mask-image: linear-gradient(160deg, transparent 30%, #000 100%);
    }
    .t-f08.on-dark .t-f08-dots { --dot-color: var(--accent); opacity: 0.6; }

    .t-f08-title {
      position: absolute;
      left: 20px;
      top: 18px;
      width: 1040px;
      font-size: calc(250px * var(--headline-scale, 1));
      line-height: 0.86;
      text-align: center;
      color: var(--fg);
      z-index: 2;
    }

    /* Rounded photo card; the name plate sits on its bottom edge. No notches. */
    .t-f08-card {
      position: absolute;
      left: 176px;
      right: 176px;
      top: var(--card-top, 250px);
      bottom: var(--card-bottom);
      border-radius: 24px;
      overflow: hidden;
      background: #15171a;
    }
    .t-f08-plate {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 172px;
      display: flex;
      align-items: center;
      gap: 26px;
      padding: 0 34px;
      background: rgba(21, 23, 26, 0.94);
    }
    .t-f08-crest { flex: 0 0 104px; width: 104px; height: 104px; position: relative; background-size: contain !important; }
    .t-f08-crest.is-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      border: 4px solid #ffffff;
      border-radius: 50%;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-size: 38px;
    }
    .t-f08-name { flex: 1 1 auto; min-width: 0; text-transform: uppercase; font-family: var(--headline-family), sans-serif; }
    .t-f08-first, .t-f08-last { width: 100%; white-space: nowrap; line-height: 1.05; }
    .t-f08-first { font-weight: 700; font-stretch: 110%; font-size: 34px; }
    .t-f08-last { font-weight: 800; font-stretch: 112%; font-size: 50px; }

    .t-f08-stats { flex: 0 0 246px; display: flex; gap: 14px; }
    .t-f08-stat { width: 116px; text-align: center; }
    .t-f08-stat-label {
      width: 116px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 700;
      font-stretch: 105%;
      font-size: 20px;
      line-height: 1.2;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .t-f08-stat-value { width: 116px; font-size: 76px; line-height: 1; padding-top: 6px; white-space: nowrap; color: #ffffff; }

    /* Vertical side labels, reading bottom to top, centred on the card. */
    .t-f08-side {
      position: absolute;
      top: 480px;
      bottom: calc(var(--card-bottom) + 40px);
      width: 64px;
      writing-mode: vertical-rl;
      transform: rotate(180deg);
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      white-space: nowrap;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: 36px;
      line-height: 1;
      text-transform: uppercase;
      color: var(--fg);
    }
    .t-f08-side-left { left: 56px; }
    .t-f08-side-right { right: 56px; }

    .t-f08-sponsor {
      position: absolute;
      left: 140px;
      right: 140px;
      bottom: 48px;
      height: 140px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: var(--fg);
    }
    .t-f08-sponsor-label {
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 110%;
      font-size: 26px;
      line-height: 1.2;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .t-f08-sponsor-logo { position: relative; width: 420px; height: 90px; background-size: contain !important; }
    .t-f08-sponsor-name { width: 800px; font-size: calc(72px * var(--headline-scale, 1)); text-align: center; white-space: nowrap; }
  `,
};
