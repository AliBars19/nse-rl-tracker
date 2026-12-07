// F9 "Matchday cover" (FORMAT-CATALOG.md, reference ballerleagueuk MD9 carousel,
// slide 1): full-bleed person photo, "MATCH" across the full width, "DAY" under it
// with a big serif italic number in the accent, date and time lines on the right,
// event mark at the bottom.

export default {
  id: 'f09-matchday-cover',
  name: 'Matchday cover',
  group: 'League',
  size: [1080, 1440],

  fields: [
    { key: 'photo', type: 'image', label: 'Photo', help: 'A person works best. Drag on the preview to move it.' },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: false },
    { key: 'word1', type: 'text', label: 'Top word (full width)', default: 'MATCH', maxLength: 12 },
    { key: 'word2', type: 'text', label: 'Second word', default: 'DAY', maxLength: 10 },
    { key: 'number', type: 'text', label: 'Number (accent)', default: '06', maxLength: 3, help: 'e.g. 06, or 16 for ROUND OF 16. Empty hides it.' },
    { key: 'date', type: 'text', label: 'Date line', default: 'TUESDAY 1 DECEMBER', maxLength: 32 },
    { key: 'time', type: 'text', label: 'Time line', default: '7:15PM START', maxLength: 32 },
    { key: 'event', type: 'text', label: 'Event mark (bottom)', default: 'NSE DIVISION 1', maxLength: 28 },
  ],

  sample: {
    photo: { url: '/socials/fixtures/photo-1.jpg', x: 46, y: 40, zoom: 1 },
    grey: false,
    word1: 'MATCH',
    word2: 'DAY',
    number: '06',
    date: 'TUESDAY 1 DECEMBER',
    time: '7:15PM START',
    event: 'NSE DIVISION 1',
  },

  render(d, ctx) {
    const number = d.number.trim() ? `<p class="serif-num t-f09-mc-num" data-fit data-fit-min="120">${ctx.esc(d.number)}</p>` : '';
    return `
      <div class="t-f09-mc${d.number.trim() ? '' : ' no-num'}">
        <div class="photo${d.grey ? ' grey' : ''}" data-img="photo" style="${ctx.img(d.photo)}"></div>
        <div class="t-f09-mc-shade"></div>
        <div class="fade-bottom t-f09-mc-fade"></div>

        <p class="headline t-f09-mc-w1" data-fit data-fit-lines="1" data-fit-min="90">${ctx.esc(d.word1)}</p>
        <p class="headline t-f09-mc-w2" data-fit data-fit-lines="1" data-fit-min="90">${ctx.esc(d.word2)}</p>
        ${number}
        <div class="t-f09-mc-when">
          <p data-fit data-fit-lines="1" data-fit-min="16">${ctx.esc(d.date)}</p>
          <p data-fit data-fit-lines="1" data-fit-min="16">${ctx.esc(d.time)}</p>
        </div>

        <div class="t-f09-mc-event"><img src="${ctx.esc(ctx.crest)}" alt=""><span data-fit data-fit-lines="1" data-fit-min="16">${ctx.esc(d.event)}</span></div>
      </div>`;
  },

  css: `
    .t-f09-mc { position: absolute; inset: 0; }
    .t-f09-mc-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(11, 11, 10, 0.86) 0%, rgba(11, 11, 10, 0.5) 22%, rgba(11, 11, 10, 0) 40%); }
    .t-f09-mc-fade { --fade-start: 66%; --fade-end: 96%; }

    /* Two stacked words: the first fills the width, the second sits left beside the number. */
    .t-f09-mc-w1, .t-f09-mc-w2 { position: absolute; white-space: nowrap; line-height: 0.84; font-size: calc(260px * min(var(--headline-scale, 1), 1.09)); }
    .t-f09-mc-w1 { left: 14px; top: 10px; width: 1052px; text-align: center; }
    .t-f09-mc-w2 { left: 26px; top: 222px; width: 596px; }
    .t-f09-mc.no-num .t-f09-mc-w2 { width: 1028px; }

    .t-f09-mc-num {
      position: absolute;
      right: 44px;
      top: 168px;
      width: 400px;
      height: 300px;
      font-size: 304px;
      line-height: 0.9;
      text-align: right;
      white-space: nowrap;
      color: var(--accent);
    }

    .t-f09-mc-when {
      position: absolute;
      right: 56px;
      top: 486px;
      width: 520px;
      text-align: right;
      font-family: var(--headline-family), sans-serif;
      font-weight: 700;
      font-stretch: 108%;
      font-size: 32px;
      line-height: 1.35;
      text-transform: uppercase;
    }
    .t-f09-mc-when p { width: 520px; white-space: nowrap; }

    .t-f09-mc-event {
      position: absolute;
      left: 60px;
      right: 60px;
      bottom: 64px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
    }
    .t-f09-mc-event img { height: 70px; width: auto; }
    .t-f09-mc-event span {
      max-width: 760px;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: 112%;
      font-size: 42px;
      line-height: 1.2;
      text-transform: uppercase;
      white-space: nowrap;
      color: var(--accent);
    }
  `,
};
