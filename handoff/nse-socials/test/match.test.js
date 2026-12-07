// Shared helpers in public/core/match.js, color.js and text.js (used by several templates).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crest, initials, ourSideFirst, roundTitle, sameTeam, stageName } from '../public/core/match.js';
import { luminance } from '../public/core/color.js';
import { paragraphs } from '../public/core/text.js';
import { buildCtx } from '../public/core/render.js';

test('initials: up to two letters, uppercase, ? when empty', () => {
  assert.equal(initials('city champions esports'), 'CC');
  assert.equal(initials('  rivals  '), 'R');
  assert.equal(initials(''), '?');
  assert.equal(initials(null), '?');
});

test('sameTeam ignores case and outer spaces', () => {
  assert.ok(sameTeam(' City Champions', 'city champions '));
  assert.ok(!sameTeam('City', 'City Champions'));
  assert.ok(sameTeam(undefined, ''));
});

test('ourSideFirst puts bracket.ours first and swaps the scores with it', () => {
  const match = { a: { name: 'Rivals FC' }, b: { name: 'city champions' }, scoreA: 2, scoreB: 4 };
  assert.deepEqual(ourSideFirst({ bracket: { ours: 'City Champions' }, match }), { us: 'city champions', them: 'Rivals FC', usScore: 4, themScore: 2 });
  assert.deepEqual(ourSideFirst({ bracket: { ours: 'Nobody' }, match }), { us: 'Rivals FC', them: 'city champions', usScore: 2, themScore: 4 });
  assert.deepEqual(ourSideFirst({ bracket: {}, match: {} }), { us: '', them: '', usScore: undefined, themScore: undefined });
});

test('stageName and roundTitle map bracket round names to house wording', () => {
  assert.equal(stageName('QUARTERFINALS'), 'QUARTER FINAL');
  assert.equal(stageName('semi finals'), 'SEMI FINAL');
  assert.equal(stageName('Grand  Final'), 'GRAND FINAL');
  assert.equal(stageName('round of 16'), 'ROUND OF 16');
  assert.equal(roundTitle('QUARTERFINALS'), 'Quarter final');
  assert.equal(roundTitle('ROUND OF 16'), 'Round of 16');
  assert.equal(roundTitle(''), '');
});

test('crest: uploaded crest, club mark, or escaped initials in a ring', () => {
  const ctx = buildCtx({});
  const up = crest(ctx, { url: '/uploads/a.png', x: 50, y: 50, zoom: 1 }, { path: 'theirCrest', name: 'X', cls: 'c' });
  assert.match(up, /^<div class="c" data-img="theirCrest" style="[^"]*\/uploads\/a\.png/);
  assert.ok(crest(ctx, null, { path: 'ourCrest', name: 'X', cls: 'c', club: true }).includes(ctx.crest));
  assert.equal(crest(ctx, null, { path: 'p', name: '<b>ad guys', cls: 'c' }), '<div class="c is-empty" data-img="p"><span>&lt;G</span></div>');
});

test('luminance: amber and white are light, red and junk are dark', () => {
  assert.ok(luminance('#f5b83d') > 0.4);
  assert.ok(luminance('#fff') > 0.99);
  assert.ok(luminance('#bb1121') < 0.4);
  assert.equal(luminance('not a colour'), 0);
});

test('paragraphs split on blank lines and drop empty ones', () => {
  assert.deepEqual(paragraphs('one\ntwo\r\n\r\n\n three \n\n'), ['one\ntwo', 'three']);
  assert.deepEqual(paragraphs(null), []);
});
