// F9 "Fixtures list" (FORMAT-CATALOG.md, reference ballerleagueuk MD9 carousel, last
// slide): serif italic subtitle, "FIXTURES" across the top, up to 8 rows of
// TEAM crest VS crest TEAM with a small label each, a vertical side label and the
// event mark at the bottom.

import { crest, roundTitle, sameTeam } from '../core/match.js';

const row = (label, home, away, homeCrest = null, awayCrest = null) => ({ label, home, homeCrest, away, awayCrest });

export default {
  id: 'f09-fixtures',
  name: 'Fixtures list',
  group: 'League',
  size: [1080, 1440],

  fields: [
    { key: 'subtitle', type: 'text', label: 'Subtitle (serif, accent)', default: 'Quarter final', maxLength: 28, help: 'Mixed case reads best here, e.g. Matchday 6.' },
    { key: 'title', type: 'text', label: 'Title', default: 'FIXTURES', maxLength: 12 },
    { key: 'side', type: 'text', label: 'Side label', default: 'NSE WINTER 26', maxLength: 24 },
    { key: 'ourTeam', type: 'text', label: 'Our team name', default: 'City Champions', maxLength: 32, help: 'Rows with this team and no crest get the City Esports mark.' },
    {
      key: 'rows',
      type: 'list',
      label: 'Fixtures',
      itemLabel: 'Fixture',
      min: 1,
      max: 8,
      item: [
        { key: 'label', type: 'text', label: 'Label', default: 'Game 1', maxLength: 20 },
        { key: 'home', type: 'text', label: 'Home team', default: '', maxLength: 32 },
        { key: 'homeCrest', type: 'image', label: 'Home crest' },
        { key: 'away', type: 'text', label: 'Away team', default: '', maxLength: 32 },
        { key: 'awayCrest', type: 'image', label: 'Away crest' },
      ],
      default: [row('Game 1', 'City Champions', 'IC Trees of Green')],
    },
    { key: 'event', type: 'text', label: 'Event mark (bottom)', default: 'NSE DIVISION 1', maxLength: 28 },
  ],

  sample: {
    subtitle: 'Quarter final',
    title: 'FIXTURES',
    side: 'NSE WINTER 26',
    ourTeam: 'City Champions',
    rows: [
      row('Game 1 | BO7', 'City Champions', 'IC Trees of Green', null, { url: '/fixtures/crest-opp-2.png', x: 50, y: 50, zoom: 1 }),
      row('Game 2 | BO7', 'Warwick Whimsy', 'Southampton Deluxe Menu'),
      row('Game 3 | BO7', 'UoBeatYoAh', 'Plymouth Leviathans', { url: '/fixtures/crest-opp-1.png', x: 50, y: 50, zoom: 1 }),
      row('Game 4 | BO7', 'Legion.RKC', 'Team Pigeon'),
    ],
    event: 'NSE DIVISION 1',
  },

  fromBracket({ bracket, round }, data) {
    const rows = (round?.matches ?? [])
      .filter((m) => m?.a?.name && m?.b?.name)
      .slice(0, 8)
      .map((m, i) => row(`Game ${i + 1}`, m.a.name, m.b.name));
    return {
      ...data,
      subtitle: roundTitle(round?.name) || data.subtitle,
      ourTeam: bracket?.ours || data.ourTeam,
      rows: rows.length ? rows : data.rows,
    };
  },

  render(d, ctx) {
    const rowCrest = (value, name, path) => crest(ctx, value, { path, name, cls: 't-f09-fx-crest', club: Boolean(name.trim()) && sameTeam(name, d.ourTeam) });
    const rows = d.rows.map((r, i) => `
      <div class="t-f09-fx-row">
        <p class="serif-num t-f09-fx-label" data-fit data-fit-lines="1" data-fit-min="16">${ctx.esc(r.label)}</p>
        <div class="t-f09-fx-line">
          <p class="t-f09-fx-team t-f09-fx-home" data-fit data-fit-lines="2" data-fit-min="16">${ctx.esc(r.home)}</p>
          ${rowCrest(r.homeCrest, r.home, `rows.${i}.homeCrest`)}
          <p class="serif-num t-f09-fx-vs">VS</p>
          ${rowCrest(r.awayCrest, r.away, `rows.${i}.awayCrest`)}
          <p class="t-f09-fx-team t-f09-fx-away" data-fit data-fit-lines="2" data-fit-min="16">${ctx.esc(r.away)}</p>
        </div>
      </div>`).join('');
    return `
      <div class="t-f09-fx">
        <div class="t-f09-fx-tint"></div>
        <div class="halftone t-f09-fx-dots"></div>

        <p class="serif-num t-f09-fx-sub" data-fit data-fit-lines="1" data-fit-min="28">${ctx.esc(d.subtitle)}</p>
        <h1 class="headline t-f09-fx-title" data-fit data-fit-lines="1" data-fit-min="80">${ctx.esc(d.title)}</h1>
        <p class="t-f09-fx-side" data-fit data-fit-min="14">${ctx.esc(d.side)}</p>

        <div class="t-f09-fx-rows${d.rows.length > 6 ? ' dense' : d.rows.length <= 4 ? ' roomy' : ''}">${rows}</div>

        <div class="t-f09-fx-event"><img src="${ctx.esc(ctx.crest)}" alt=""><span data-fit data-fit-lines="1" data-fit-min="16">${ctx.esc(d.event)}</span></div>
      </div>`;
  },

  css: `
    .t-f09-fx { position: absolute; inset: 0; background: linear-gradient(170deg, #17191c 0%, var(--c-ink) 45%, var(--c-navy) 100%); }
    /* A linear accent wash in the bottom-right corner (no radial glow). */
    .t-f09-fx-tint { position: absolute; inset: 0; background: linear-gradient(315deg, color-mix(in srgb, var(--accent) 38%, transparent) 0%, transparent 38%); }
    .t-f09-fx-dots {
      right: 0;
      top: 0;
      width: 620px;
      height: 520px;
      --dot-color: var(--accent);
      --dot-gap: 20px;
      --dot-r: 4px;
      opacity: 0.8;
      -webkit-mask-image: linear-gradient(225deg, #000 0%, rgba(0, 0, 0, 0.35) 30%, transparent 60%);
      mask-image: linear-gradient(225deg, #000 0%, rgba(0, 0, 0, 0.35) 30%, transparent 60%);
    }

    .t-f09-fx-sub { position: absolute; left: 140px; top: 30px; width: 800px; font-size: 70px; line-height: 1.1; text-align: center; color: var(--accent); white-space: nowrap; }
    .t-f09-fx-title { position: absolute; left: 20px; top: 118px; width: 1040px; font-size: calc(230px * var(--headline-scale, 1)); line-height: 0.86; text-align: center; white-space: nowrap; }

    .t-f09-fx-side {
      position: absolute;
      left: 34px;
      top: 420px;
      bottom: 220px;
      width: 50px;
      writing-mode: vertical-rl;
      transform: rotate(180deg);
      display: flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: 34px;
      line-height: 1;
      text-transform: uppercase;
      color: var(--accent);
    }

    /* Rows share the space between the title and the event mark. */
    .t-f09-fx-rows {
      position: absolute;
      left: 96px;
      right: 34px;
      top: 340px;
      bottom: 150px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 30px;
      --crest: 104px;
      --team: 34px;
    }
    .t-f09-fx-rows.dense { gap: 8px; --crest: 76px; --team: 28px; }
    .t-f09-fx-rows.roomy { gap: 58px; --crest: 124px; --team: 38px; }
    .t-f09-fx-rows.roomy .t-f09-fx-label { font-size: 42px; }
    .t-f09-fx-row { display: flex; flex-direction: column; align-items: center; }
    .t-f09-fx-label { width: 300px; font-size: 38px; line-height: 1.15; text-align: center; color: var(--accent); white-space: nowrap; }
    .t-f09-fx-rows.dense .t-f09-fx-label { font-size: 30px; }
    .t-f09-fx-line { display: flex; align-items: center; gap: 18px; }
    .t-f09-fx-team {
      width: 290px;
      max-height: calc(var(--team) * 2.3);
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: var(--team);
      line-height: 1.08;
      text-transform: uppercase;
    }
    .t-f09-fx-home { text-align: right; }
    .t-f09-fx-away { text-align: left; }
    .t-f09-fx-crest { position: relative; flex: 0 0 var(--crest); width: var(--crest); height: var(--crest); background-size: contain !important; }
    .t-f09-fx-crest.is-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      border: 4px solid #ffffff;
      border-radius: 50%;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-size: calc(var(--crest) * 0.34);
    }
    .t-f09-fx-vs { width: 86px; font-size: 64px; line-height: 1; text-align: center; }

    .t-f09-fx-event {
      position: absolute;
      left: 60px;
      right: 60px;
      bottom: 54px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
    }
    .t-f09-fx-event img { height: 60px; width: auto; }
    .t-f09-fx-event span {
      max-width: 760px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: 38px;
      line-height: 1.2;
      text-transform: uppercase;
      white-space: nowrap;
      color: var(--accent);
    }
  `,
};
