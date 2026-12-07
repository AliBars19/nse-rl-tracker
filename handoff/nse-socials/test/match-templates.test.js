// Behaviour tests for the match, player and league formats (F5 to F9):
// bracket import, crest fallbacks, list rendering and editor hooks (data-img, data-fit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCtx, normalizeData, renderPost, CREST_URL } from '../public/core/render.js';

const load = async (id) => (await import(`../public/templates/${id}.js`)).default;
const IDS = ['f05-result', 'f06-versus', 'f07-lineup', 'f08-player-card', 'f09-matchday-cover', 'f09-game-card', 'f09-fixtures'];

const render = (tpl, data, options = {}) => tpl.render(normalizeData(tpl, data), buildCtx(options, tpl));

// Bracket shape of ~/Downloads/Stream Overlays/program/bracket.json (trimmed).
const BRACKET = {
  ours: 'City Champions',
  rounds: [
    {
      name: 'QUARTERFINALS',
      date: 'TUE 1 DEC',
      bestOf: 7,
      matches: [
        { id: 'QF1', a: { name: 'Hallam Hammerheads' }, b: { name: 'City Champions' }, scoreA: 2, scoreB: 4, status: 'done' },
        { id: 'QF2', a: { name: 'QMUL Esports' }, b: { bye: true } },
        { id: 'QF3', a: { name: 'UoBeatYoAh' }, b: { name: 'Plymouth Leviathans' } },
      ],
    },
  ],
};
const ROUND = BRACKET.rounds[0];

/** Image field paths that hold a value in data (list items as key.index.item). */
function imagePaths(fields, data, prefix = '') {
  return fields.flatMap((f) => {
    const v = data?.[f.key];
    if (f.type === 'image') return v ? [prefix + f.key] : [];
    if (f.type === 'list') return (v ?? []).flatMap((item, i) => imagePaths(f.item, item, `${prefix}${f.key}.${i}.`));
    return [];
  });
}

for (const id of IDS) {
  test(`${id}: every sample photo carries data-img with its field path`, async () => {
    const tpl = await load(id);
    const html = render(tpl, tpl.sample);
    for (const p of imagePaths(tpl.fields, normalizeData(tpl, tpl.sample))) {
      assert.ok(html.includes(`data-img="${p}"`), `missing data-img="${p}"`);
    }
  });

  test(`${id}: text boxes are fitted and the sample is 3:4`, async () => {
    const tpl = await load(id);
    assert.deepEqual(tpl.size, [1080, 1440]);
    assert.ok((render(tpl, tpl.sample).match(/data-fit/g) ?? []).length >= 2, 'expected data-fit boxes');
  });

  test(`${id}: follows the accent and headline font options`, async () => {
    const tpl = await load(id);
    const html = renderPost(tpl, tpl.sample, { accent: 'amber', headlineFont: 'chakra' });
    assert.match(html, /font-chakra/);
    assert.match(html, /--accent:#f5b83d/);
    assert.match(tpl.css, /var\(--accent\)/, 'template css should use the accent');
  });

  test(`${id}: fromBracket (when present) never mutates its input`, async () => {
    const tpl = await load(id);
    if (!tpl.fromBracket) return;
    const data = normalizeData(tpl, tpl.sample);
    const before = JSON.stringify(data);
    const out = tpl.fromBracket({ bracket: BRACKET, round: ROUND, match: ROUND.matches[0] }, data);
    assert.equal(JSON.stringify(data), before);
    assert.notEqual(out, data);
  });
}

test('f05-result: fromBracket puts City Champions on top even when they are side b', async () => {
  const tpl = await load('f05-result');
  const out = tpl.fromBracket({ bracket: BRACKET, round: ROUND, match: ROUND.matches[0] }, normalizeData(tpl, tpl.sample));
  assert.equal(out.ourName, 'City Champions');
  assert.equal(out.theirName, 'Hallam Hammerheads');
  assert.equal(out.ourScore, 4);
  assert.equal(out.theirScore, 2);
  assert.equal(out.stage, 'QUARTER FINAL');
  assert.deepEqual(out.photo, tpl.sample.photo, 'keeps the photo');
});

test('f05-result: fromBracket keeps the typed score when the match has none yet', async () => {
  const tpl = await load('f05-result');
  const data = { ...normalizeData(tpl, tpl.sample), ourScore: 3, theirScore: 1 };
  const out = tpl.fromBracket({ bracket: BRACKET, round: ROUND, match: ROUND.matches[2] }, data);
  assert.equal(out.ourScore, 3);
  assert.equal(out.theirScore, 1);
  assert.equal(out.ourName, 'UoBeatYoAh', 'without our team in it, side a goes on top');
});

test('f05-result: our crest falls back to the club mark, a missing crest shows initials', async () => {
  const tpl = await load('f05-result');
  const html = render(tpl, { ...tpl.sample, ourCrest: null, theirCrest: null, theirName: 'Hallam Hammerheads' });
  assert.ok(html.includes(CREST_URL));
  assert.match(html, />HH</);
  assert.ok(html.includes('data-img="theirCrest"'), 'the placeholder still accepts a dropped crest');
});

test('f05-result: one row per game line on each side', async () => {
  const tpl = await load('f05-result');
  const data = { ...tpl.sample, ourLines: [{ label: 'G1', text: '3-1' }, { label: 'G2', text: '2-0' }], theirLines: [{ label: 'G3', text: '1-0' }] };
  const html = render(tpl, data);
  assert.equal((html.match(/class="t-f05-line"/g) ?? []).length, 3);
});

test('f06-versus: fromBracket fills names, stage line with best-of and the date', async () => {
  const tpl = await load('f06-versus');
  const out = tpl.fromBracket({ bracket: BRACKET, round: ROUND, match: ROUND.matches[0] }, normalizeData(tpl, tpl.sample));
  assert.equal(out.ourName, 'City Champions');
  assert.equal(out.theirName, 'Hallam Hammerheads');
  assert.equal(out.stage, 'QUARTER FINAL | BO7');
  assert.equal(out.date, 'TUE 1 DEC');
});

test('f06-versus: renders only the player slots that are filled', async () => {
  const tpl = await load('f06-versus');
  const one = { url: '/fixtures/cutout-1.png', x: 50, y: 50, zoom: 1 };
  const html = render(tpl, { ...tpl.sample, ours: [{ photo: one }], theirs: [] });
  assert.equal((html.match(/class="t-f06-player /g) ?? []).length, 1);
});

test('f07-lineup: handles 3 to 5 players and lists the subs', async () => {
  const tpl = await load('f07-lineup');
  for (const n of [3, 4, 5]) {
    const players = Array.from({ length: n }, (_, i) => ({ photo: null, num: String(i + 1), first: 'A', last: `PLAYER${i}`, note: '' }));
    const html = render(tpl, { ...tpl.sample, players });
    assert.equal((html.match(/class="t-f07-row"/g) ?? []).length, n);
    assert.match(html, new RegExp(`t-f07-rows n${n}`));
  }
  const html = render(tpl, tpl.sample);
  for (const s of tpl.sample.subs) assert.ok(html.includes(s.name));
});

test('f07-lineup: fromBracket fills the opponent and the stage', async () => {
  const tpl = await load('f07-lineup');
  const out = tpl.fromBracket({ bracket: BRACKET, round: ROUND, match: ROUND.matches[0] }, normalizeData(tpl, tpl.sample));
  assert.equal(out.theirName, 'Hallam Hammerheads');
  assert.equal(out.stage, 'QUARTER FINAL');
});

test('f08-player-card: hides the sponsor block when it is empty', async () => {
  const tpl = await load('f08-player-card');
  const html = render(tpl, { ...tpl.sample, sponsorLabel: '', sponsorText: '', sponsorLogo: null });
  assert.doesNotMatch(html, /t-f08-sponsor/);
});

test('f08-player-card: dark title text on a light accent background', async () => {
  const tpl = await load('f08-player-card');
  assert.match(render(tpl, { ...tpl.sample, bg: 'accent' }, { accent: 'white' }), /class="t-f08 [^"]*\bon-light\b/);
  assert.doesNotMatch(render(tpl, { ...tpl.sample, bg: 'accent' }, { accent: 'red' }), /on-light/);
});

test('f09-game-card: fromBracket fills both teams and the date bar', async () => {
  const tpl = await load('f09-game-card');
  const out = tpl.fromBracket({ bracket: BRACKET, round: ROUND, match: ROUND.matches[0] }, normalizeData(tpl, tpl.sample));
  assert.equal(out.ourName, 'City Champions');
  assert.equal(out.theirName, 'Hallam Hammerheads');
  assert.equal(out.date, 'TUE 1 DEC | QUARTER FINAL | BO7');
});

test('f09-fixtures: fromBracket lists every match of the round with two teams', async () => {
  const tpl = await load('f09-fixtures');
  const out = tpl.fromBracket({ bracket: BRACKET, round: ROUND, match: ROUND.matches[0] }, normalizeData(tpl, tpl.sample));
  assert.equal(out.rows.length, 2, 'the bye is skipped');
  assert.equal(out.rows[0].home, 'Hallam Hammerheads');
  assert.equal(out.rows[0].away, 'City Champions');
  assert.equal(out.rows[1].label, 'Game 2');
  assert.equal(out.subtitle, 'Quarter final');
  const html = render(tpl, out);
  assert.equal((html.match(/class="t-f09-fx-row"/g) ?? []).length, 2);
});

test('f09-fixtures: City Champions rows get the club mark when no crest is set', async () => {
  const tpl = await load('f09-fixtures');
  const html = render(tpl, { ...tpl.sample, rows: [{ label: 'Game 1', home: 'City Champions', homeCrest: null, away: 'Team Pigeon', awayCrest: null }] });
  assert.ok(html.includes(CREST_URL));
  assert.match(html, />TP</);
});
