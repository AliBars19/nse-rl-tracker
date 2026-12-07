// Behaviour checks for the unit B templates (F2, F3, F4, F10, F11, F12).
// The generic contract and house-rule checks live in templates.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPost } from '../public/core/render.js';

const load = async (id) => (await import(`../public/templates/${id}.js`)).default;
const count = (html, needle) => html.split(needle).length - 1;
const teamRows = (html) => (html.match(/t-f04-rank">\d/g) ?? []).length;

test('f02: dark text on a light accent, white text on a dark accent', async () => {
  const tpl = await load('f02-statement');
  assert.match(renderPost(tpl, tpl.sample, { accent: 'amber' }), /t-f02 on-light/);
  assert.match(renderPost(tpl, tpl.sample, { accent: 'white' }), /t-f02 on-light/);
  assert.match(renderPost(tpl, tpl.sample, { accent: 'red' }), /t-f02 on-dark/);
  assert.match(renderPost(tpl, tpl.sample, { accent: '#0b0b0a' }), /t-f02 on-dark/);
});

test('f02: a blank line starts a new paragraph, single newlines stay in the paragraph', async () => {
  const tpl = await load('f02-statement');
  const html = renderPost(tpl, { ...tpl.sample, body: 'ONE\nSTILL ONE\n\nTWO\n\n\nTHREE' });
  assert.equal(count(html, '<p class="t-f02-para">'), 3);
  assert.match(html, /ONE<br>STILL ONE/);
});

test('f03: greyscale by default, crest rule only when toggled on', async () => {
  const tpl = await load('f03-meme');
  const html = renderPost(tpl, tpl.sample);
  assert.match(html, /class="photo grey"/);
  assert.doesNotMatch(html, /crest-rule/);
  assert.match(renderPost(tpl, { ...tpl.sample, crestRule: true }), /crest-rule/);
  assert.doesNotMatch(renderPost(tpl, { ...tpl.sample, grey: false }), /photo grey/);
});

test('f04: cut line after N rows, our row highlighted, at most 8 rows', async () => {
  const tpl = await load('f04-table');
  const rows = Array.from({ length: 10 }, (_, i) => ({ name: 'T' + i, p: 6, w: 3, l: 3, gd: i - 5, pts: 9, ours: i === 1 }));
  const html = renderPost(tpl, { ...tpl.sample, rows, cutAfter: 3 });
  assert.equal(teamRows(html), 8);
  assert.equal(count(html, 't-f04-row ours'), 1);
  const cut = html.indexOf('class="t-f04-cut"');
  assert.ok(cut > 0, 'cut line rendered');
  assert.equal(teamRows(html.slice(0, cut)), 3);
  assert.match(html, />-5</);
  assert.doesNotMatch(renderPost(tpl, { ...tpl.sample, cutAfter: 0 }), /class="t-f04-cut"/);
});

test('f04: rows without a crest leave the crest slot empty', async () => {
  const tpl = await load('f04-table');
  const html = renderPost(tpl, { ...tpl.sample, rows: [{ name: 'CITY', crest: null }] });
  assert.doesNotMatch(html, /data-img="rows\.0\.crest"/);
  const withCrest = renderPost(tpl, { ...tpl.sample, rows: [{ name: 'CITY', crest: '/fixtures/crest-opp-1.png' }] });
  assert.match(withCrest, /data-img="rows\.0\.crest"/);
});

test('f10: at most 12 rows, photo optional, unit rendered next to the number', async () => {
  const tpl = await load('f10-stat-grid');
  const rows = Array.from({ length: 14 }, (_, i) => ({ name: 'TEAM ' + i, value: String(i), unit: '%' }));
  const html = renderPost(tpl, { ...tpl.sample, rows });
  assert.equal(count(html, 'class="t-f10-row"'), 12);
  assert.match(html, /class="t-f10-unit">%</);
  assert.doesNotMatch(renderPost(tpl, { ...tpl.sample, photo: null }), /data-img="photo"/);
});

test('f11 cover: kicker and headline', async () => {
  const tpl = await load('f11-story-cover');
  const html = renderPost(tpl, tpl.sample);
  assert.match(html, /class="t-f11-cover-kicker"/);
  assert.match(html, /data-img="photo"/);
});

test('f11 slide: dim amount, text position, optional inset photo', async () => {
  const tpl = await load('f11-story-slide');
  const html = renderPost(tpl, { ...tpl.sample, dim: 60, position: 'middle', inset: null });
  assert.match(html, /rgba\(11,11,10,0\.6\)/);
  assert.match(html, /t-f11-slide-text middle/);
  assert.doesNotMatch(html, /data-img="inset"/);
  assert.match(renderPost(tpl, { ...tpl.sample, inset: '/fixtures/photo-2.jpg' }), /data-img="inset"/);
  // The dim slider is clamped to 0-90.
  assert.match(renderPost(tpl, { ...tpl.sample, dim: 400 }), /rgba\(11,11,10,0\.9\)/);
});

test('f12: 9:16 canvas, caption sticker, bottom headline only when filled in', async () => {
  const tpl = await load('f12-reel-cover');
  assert.deepEqual(tpl.size, [1080, 1920]);
  const html = renderPost(tpl, { ...tpl.sample, headline: '' });
  assert.match(html, /class="t-f12-sticker/);
  assert.doesNotMatch(html, /crest-rule/);
  assert.match(renderPost(tpl, { ...tpl.sample, headline: 'CITY *WIN*' }), /crest-rule/);
  assert.match(renderPost(tpl, { ...tpl.sample, stickerColor: 'white' }), /t-f12-sticker white/);
});
