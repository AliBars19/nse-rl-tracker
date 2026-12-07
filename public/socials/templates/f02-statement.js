// F2 "Club statement" (FORMAT-CATALOG.md): solid accent background, a big
// "CLUB STATEMENT" title with a thick rule under it, and centred uppercase
// body paragraphs. Text is black on light accents and white on dark ones.

import { luminance } from '../core/color.js';
import { paragraphs } from '../core/text.js';

export default {
  id: 'f02-statement',
  name: 'Club statement',
  group: 'Club',
  size: [1080, 1440],

  fields: [
    { key: 'title', type: 'text', label: 'Title', default: 'CLUB STATEMENT', maxLength: 32 },
    {
      key: 'body',
      type: 'textarea',
      label: 'Statement',
      default: '',
      help: 'A blank line starts a new paragraph. Wrap words in *stars* to underline them. The text shrinks to fit.',
    },
  ],

  sample: {
    title: 'CLUB STATEMENT',
    body: [
      'CITY ESPORTS CAN CONFIRM THAT CITY CHAMPIONS HAVE QUALIFIED FOR THE NSE DIVISION 1 PLAYOFFS AFTER A 3-1 WIN OVER UOBEATYOAH.',
      'THE SQUAD WILL NOW PREPARE FOR A BEST OF 7 QUARTER FINAL. WE WANT EVERY ONE OF YOU IN THE CHAT FOR IT.',
      'THANK YOU FOR THE SUPPORT ALL SEASON.\nTHE JOB IS NOT DONE.',
    ].join('\n\n'),
  },

  render(d, ctx) {
    const tone = luminance(ctx.accent) > 0.4 ? 'on-light' : 'on-dark';
    const paras = paragraphs(d.body).map((p) => `<p class="t-f02-para">${ctx.rich(p)}</p>`).join('');
    return `
      <div class="t-f02 ${tone}">
        <div class="t-f02-head"><h1 class="headline t-f02-title" data-fit data-fit-lines="1" data-fit-min="32">${ctx.esc(d.title)}</h1></div>
        <div class="t-f02-rule"></div>
        <div class="t-f02-body" data-fit data-fit-min="22">${paras}</div>
      </div>`;
  },

  css: `
    .t-f02 { position: absolute; inset: 0; background: var(--accent); --ink: #0b0b0a; color: var(--ink); }
    .t-f02.on-dark { --ink: #ffffff; }
    /* Accent words would vanish on an accent background, so they are underlined instead. */
    .t-f02 .acc { color: inherit; text-decoration: underline; text-decoration-thickness: 0.09em; text-underline-offset: 0.12em; }

    /* The title sits on the rule: it shrinks downwards onto it, never away from it. */
    .t-f02-head {
      position: absolute;
      left: 64px;
      right: 64px;
      top: 0;
      height: 204px;
      display: flex;
      align-items: flex-end;
    }
    .t-f02-title {
      width: 100%;
      font-size: calc(124px * var(--headline-scale, 1));
      text-align: center;
      white-space: nowrap;
    }
    .t-f02-rule {
      position: absolute;
      left: 30px;
      right: 30px;
      top: 226px;
      height: 18px;
      background: var(--ink);
    }

    /* Body: the CSS size is the maximum, fitText shrinks long statements. */
    .t-f02-body {
      position: absolute;
      left: 60px;
      right: 60px;
      top: 316px;
      height: 1060px;
      font-family: 'Archivo', sans-serif;
      font-weight: 800;
      font-stretch: 100%;
      font-size: 60px;
      line-height: 1.08;
      letter-spacing: -0.01em;
      text-transform: uppercase;
      text-align: center;
    }
    .t-f02-para + .t-f02-para { margin-top: 0.9em; }
  `,
};
