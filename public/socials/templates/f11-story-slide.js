// F11 "Story slide" (FORMAT-CATALOG.md): the inner slides of a story
// carousel. Dimmed full-bleed photo with centred uppercase paragraphs at the
// top or in the middle, an optional second photo inset and a small club mark.

import { paragraphs } from '../core/text.js';

export default {
  id: 'f11-story-slide',
  name: 'Story slide',
  group: 'Club',
  size: [1080, 1440],

  fields: [
    { key: 'photo', type: 'image', label: 'Background photo', help: 'Drag on the preview to move it.' },
    { key: 'dim', type: 'number', label: 'Darken the photo (%)', default: 45, min: 0, max: 90, step: 5 },
    {
      key: 'body',
      type: 'textarea',
      label: 'Text',
      default: '',
      help: 'A blank line starts a new paragraph. Wrap words in *stars* for the accent colour. The text shrinks to fit.',
    },
    { key: 'position', type: 'select', label: 'Text position', options: [{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }], default: 'top' },
    { key: 'inset', type: 'image', label: 'Second photo (optional)', help: 'Shown as a framed print in the lower half.' },
    { key: 'crest', type: 'toggle', label: 'Club mark at the bottom', default: true },
    { key: 'grey', type: 'toggle', label: 'Black and white photo', default: false },
  ],

  sample: {
    photo: { url: '/socials/fixtures/photo-1.jpg', x: 50, y: 40, zoom: 1 },
    dim: 45,
    body: 'NOT MANY PLAYERS CAN SAY THEY HAVE CARRIED A TEAM THROUGH A BEST OF 7 SEMI FINAL. KAI CAN\n\nHE CAME OFF THE SUBS BENCH IN WEEK 2 AND HAS NOT MISSED A SERIES SINCE',
    position: 'top',
    inset: { url: '/socials/fixtures/photo-3.jpg', x: 50, y: 35, zoom: 1 },
    crest: true,
    grey: false,
  },

  render(d, ctx) {
    const dim = Math.min(90, Math.max(0, Number(d.dim) || 0)) / 100;
    const paras = paragraphs(d.body).map((p) => `<p class="t-f11-slide-para">${ctx.rich(p)}</p>`).join('');
    const inset = d.inset?.url
      ? `<div class="t-f11-slide-print"><div class="photo" data-img="inset" style="${ctx.img(d.inset)}"></div></div>`
      : '';
    const pos = d.position === 'middle' ? 'middle' : 'top';
    return `
      <div class="t-f11-slide${inset ? ' has-inset' : ''}">
        <div class="photo${d.grey ? ' grey' : ''}" data-img="photo" style="${ctx.img(d.photo)}"></div>
        <div class="t-f11-slide-dim" style="background:rgba(11,11,10,${dim})"></div>
        ${inset}
        <div class="t-f11-slide-text ${pos}">
          <div class="t-f11-slide-body" data-fit data-fit-min="24">${paras}</div>
        </div>
        ${d.crest ? `<img class="t-f11-slide-mark" src="${ctx.esc(ctx.crest)}" alt="">` : ''}
      </div>`;
  },

  css: `
    .t-f11-slide { position: absolute; inset: 0; }
    .t-f11-slide-dim { position: absolute; inset: 0; }

    /* Text area: top band, or centred in the canvas. With an inset photo the
       text keeps to the upper part so the print is never covered. */
    .t-f11-slide-text {
      position: absolute;
      left: 60px;
      right: 60px;
      top: 130px;
      bottom: 200px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .t-f11-slide-text.middle { top: 200px; justify-content: center; }
    .t-f11-slide.has-inset .t-f11-slide-text { bottom: 760px; }
    .t-f11-slide.has-inset .t-f11-slide-text.middle { top: 100px; }
    .t-f11-slide-body {
      max-height: 100%;
      font-family: var(--headline-family), sans-serif;
      font-weight: 800;
      font-stretch: var(--headline-stretch);
      font-size: calc(50px * var(--headline-scale, 1));
      line-height: 1.1;
      letter-spacing: -0.01em;
      text-transform: uppercase;
      text-align: center;
      text-wrap: balance;
    }
    .t-f11-slide-para + .t-f11-slide-para { margin-top: 0.8em; }

    /* Framed print: white border, slight tilt. */
    .t-f11-slide-print {
      position: absolute;
      left: 50%;
      bottom: 190px;
      width: 470px;
      height: 520px;
      margin-left: -235px;
      border: 16px solid var(--c-white);
      border-bottom-width: 56px;
      background: var(--c-white);
      overflow: hidden;
      transform: rotate(-3deg);
    }
    .t-f11-slide-mark { position: absolute; left: 50%; bottom: 52px; height: 96px; width: auto; transform: translateX(-50%); }
  `,
};
