import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, rich } from '../public/core/text.js';
import { img, normImage, safeUrl } from '../public/core/image.js';
import { buildCtx, normalizeData, renderPost, resolveAccent, ACCENTS } from '../public/core/render.js';
import { fitElement, lineMetrics, HARD_FLOOR_PX } from '../public/core/fit.js';
import { getIn, setIn, parsePath } from '../public/core/paths.js';

test('esc escapes HTML specials and tolerates null', () => {
  assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  assert.equal(esc(null), '');
  assert.equal(esc(3), '3');
});

test('rich turns *word* into an accent span and newlines into <br>', () => {
  assert.equal(rich('WE WON THE *DERBY*'), 'WE WON THE <span class="acc">DERBY</span>');
  assert.equal(rich('A\nB\r\nC'), 'A<br>B<br>C');
  assert.equal(rich('*TWO WORDS* and *one*'), '<span class="acc">TWO WORDS</span> and <span class="acc">one</span>');
  assert.equal(rich('*no\nspan*'), '*no<br>span*');
  assert.equal(rich('lonely * star'), 'lonely * star');
});

test('rich escapes before adding markup', () => {
  assert.equal(rich('*<script>*'), '<span class="acc">&lt;script&gt;</span>');
});

test('normImage accepts strings, objects and clamps values', () => {
  assert.equal(normImage(null), null);
  assert.equal(normImage(''), null);
  assert.equal(normImage({}), null);
  assert.deepEqual(normImage('/a.jpg'), { url: '/a.jpg', x: 50, y: 50, zoom: 1 });
  assert.deepEqual(normImage({ url: '/a.jpg', x: 140, y: -3, zoom: 9 }), { url: '/a.jpg', x: 100, y: 0, zoom: 3 });
  assert.deepEqual(normImage({ url: '/a.jpg', x: 'bad' }), { url: '/a.jpg', x: 50, y: 50, zoom: 1 });
});

test('img builds a cover background with focal point and zoom', () => {
  const s = img({ url: '/uploads/abc.jpg', x: 30, y: 70, zoom: 1.5 });
  assert.match(s, /background-image:url\(&#39;\/uploads\/abc\.jpg&#39;\)/);
  assert.match(s, /background-size:cover/);
  assert.match(s, /background-position:30% 70%/);
  assert.match(s, /transform-origin:30% 70%/);
  assert.match(s, /transform:scale\(1\.5\)/);
  assert.doesNotMatch(img('/a.jpg'), /transform:scale/);
  assert.match(img('/a.jpg', { x: 10 }), /background-position:10% 50%/);
});

test('img refuses unsafe URLs and gives a placeholder', () => {
  assert.equal(img(null), 'background-color:#1a1b1e');
  assert.equal(img('javascript:alert(1)'), 'background-color:#1a1b1e');
  assert.equal(img('//evil.example/x.png'), 'background-color:#1a1b1e');
  assert.equal(safeUrl("/a b'(c).png"), '/a%20b%27%28c%29.png');
});

test('resolveAccent maps names and hex, falls back to red', () => {
  assert.equal(resolveAccent('amber'), ACCENTS.amber);
  assert.equal(resolveAccent('#ABCDEF'), '#abcdef');
  assert.equal(resolveAccent('url(x)'), ACCENTS.red);
  assert.equal(resolveAccent(undefined), ACCENTS.red);
});

test('buildCtx exposes the contract helpers', () => {
  const ctx = buildCtx({ accent: 'white', headlineFont: 'chakra' });
  assert.equal(ctx.accent, '#ffffff');
  assert.equal(ctx.headlineFont, 'chakra');
  assert.equal(ctx.crest, '/assets/brand/city-esports-logo-white.png');
  for (const fn of ['esc', 'rich', 'img']) assert.equal(typeof ctx[fn], 'function');
  assert.equal(buildCtx({ headlineFont: 'comic' }).headlineFont, 'archivo');
});

const demo = {
  id: 'f98-demo',
  size: [1080, 1440],
  fields: [
    { key: 'photo', type: 'image', label: 'Photo' },
    { key: 'title', type: 'richtext', label: 'Title', default: 'HELLO *WORLD*' },
    { key: 'score', type: 'number', label: 'Score', default: 1, min: 0, max: 9 },
    { key: 'mode', type: 'select', label: 'Mode', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] },
    { key: 'grey', type: 'toggle', label: 'Grey' },
    { key: 'players', type: 'list', label: 'Players', max: 2, item: [{ key: 'name', type: 'text', label: 'Name', default: 'X' }, { key: 'pic', type: 'image', label: 'Pic' }] },
  ],
  sample: { title: 'SAMPLE' },
  render: (d, ctx) => `<p>${ctx.rich(d.title)}</p><i>${d.score}</i><b>${d.players.length}</b>`,
  css: '.t-f98 { color: red }',
};

test('normalizeData fills defaults, clamps and never mutates input', () => {
  const input = { score: 42, mode: 'zzz', grey: 1, players: [{}, { name: 'B', pic: '/p.jpg' }, { name: 'C' }], extra: 1 };
  const frozen = JSON.stringify(input);
  const d = normalizeData(demo, input);
  assert.equal(JSON.stringify(input), frozen);
  assert.deepEqual(d, {
    photo: null,
    title: 'HELLO *WORLD*',
    score: 9,
    mode: 'a',
    grey: true,
    players: [{ name: 'X', pic: null }, { name: 'B', pic: { url: '/p.jpg', x: 50, y: 50, zoom: 1 } }],
  });
});

test('renderPost wraps the template at its canvas size with accent, font and css', () => {
  const html = renderPost(demo, demo.sample, { accent: 'amber', headlineFont: 'chakra' });
  assert.match(html, /^<div class="post font-chakra" data-template="f98-demo" style="width:1080px;height:1440px;--accent:#f5b83d">/);
  assert.ok(html.includes('<style>.t-f98 { color: red }</style>'));
  assert.ok(html.includes('<p>SAMPLE</p><i>1</i><b>0</b>'));
  assert.match(renderPost(demo), /font-archivo/);
});

// Fake element: content height grows with font size (perPx lines-worth), box is 300px tall.
function fakeBox({ perPx, min, lines, lineHeight = 1, clientHeight = 300 }) {
  const fs = (e) => parseFloat(e.style.fontSize) || 120;
  const el = {
    style: { fontSize: '' },
    dataset: { ...(min ? { fitMin: String(min) } : {}), ...(lines ? { fitLines: String(lines) } : {}) },
    clientWidth: 900,
    scrollWidth: 900,
    get clientHeight() { return clientHeight ?? this.scrollHeight; },
    get scrollHeight() { return fs(this) * perPx; },
  };
  const getStyle = (e) => ({ fontSize: `${fs(e)}px`, lineHeight: `${fs(e) * lineHeight}px` });
  return [el, getStyle];
}

test('fitElement keeps the CSS size when the text fits', () => {
  const [el, gs] = fakeBox({ perPx: 2 });
  assert.equal(fitElement(el, gs), 120);
  assert.equal(el.style.fontSize, '', 'leaves the CSS size in charge');
});

test('fitElement shrinks until the box fits, allowing small glyph overflow', () => {
  const [el, gs] = fakeBox({ perPx: 4 });
  const size = fitElement(el, gs);
  // Without a DOM the allowance is 0.2em plus 1px: fits when 4 * fs <= 300 + 0.2 * fs + 1, so fs <= 79.2
  assert.ok(size >= 78.5 && size <= 79.2, `got ${size}`);
});

test('fitElement respects data-fit-min', () => {
  const [el, gs] = fakeBox({ perPx: 40, min: 20 });
  assert.equal(fitElement(el, gs), 20);
});

test('fitElement caps the number of lines with data-fit-lines', () => {
  // Auto-height box (clientHeight follows content); 4 lines at 120px, pretend wrapping
  // drops to 3 lines below 100px.
  const el = {
    style: { fontSize: '' },
    dataset: { fitLines: '3' },
    clientWidth: 900,
    scrollWidth: 900,
    get scrollHeight() { const f = parseFloat(this.style.fontSize) || 120; return (f < 100 ? 3 : 4) * f; },
    get clientHeight() { return this.scrollHeight; },
  };
  const gs = (e) => { const f = parseFloat(e.style.fontSize) || 120; return { fontSize: `${f}px`, lineHeight: `${f}px` }; };
  const size = fitElement(el, gs);
  assert.ok(size >= 99 && size < 100, `got ${size}`);
});

// Fake DOM box for the marker measurement in lineMetrics: the text has
// linesAt(fontSize) lines at the given line-height, and the font's content area is
// contentEm * fontSize tall (so it pokes out of a tight line box). scrollHeight
// is rounded up like a 2x device does.
function fakeDomBox({ boxHeight = null, width = 900, lineHeightEm = 1, contentEm = 1.3, linesAt = () => 1, textWidthAt = () => 0, min, lines } = {}) {
  const fs = (e) => parseFloat(e.style.fontSize) || 120;
  const markers = [];
  const el = {
    style: { fontSize: '' },
    dataset: { ...(min ? { fitMin: String(min) } : {}), ...(lines ? { fitLines: String(lines) } : {}) },
    ownerDocument: {
      createTreeWalker: () => {
        let done = false;
        return { nextNode: () => (done ? null : ((done = true), text)) };
      },
      createElement: () => {
        const m = {
          offsetParent: el,
          get offsetTop() { return markers.indexOf(m) === 0 ? 0 : (linesAt(fs(el)) - 1) * fs(el) * lineHeightEm; },
          get offsetHeight() { return contentEm * fs(el); },
          remove() { markers.splice(markers.indexOf(m), 1); },
        };
        return m;
      },
    },
    insertBefore(node) { markers.push(node); },
    get clientWidth() { return width; },
    get scrollWidth() { return Math.max(width, textWidthAt(fs(this))); },
    get contentHeight() { return linesAt(fs(this)) * fs(this) * lineHeightEm; },
    get clientHeight() { return boxHeight ?? this.contentHeight; },
    get scrollHeight() {
      const overflow = Math.max(0, (contentEm - lineHeightEm) * fs(this) / 2);
      return Math.max(this.clientHeight, Math.ceil(this.contentHeight + overflow));
    },
  };
  const text = { data: 'TEXT', parentNode: el, nextSibling: null };
  const getStyle = (e) => ({ fontSize: `${fs(e)}px`, lineHeight: `${fs(e) * lineHeightEm}px`, display: 'block', writingMode: 'horizontal-tb' });
  return [el, getStyle, markers];
}

test('fit (a): a one-line Chakra headline at line-height 1 is not shrunk by its glyph overflow', () => {
  // Chakra Petch: content area 1.3em, so glyphs poke 0.15em out of a line-height 1 box
  // (18px at 120px, rounded up to 19 at 2x). The old 0.15em tolerance tipped over.
  const [el, gs, markers] = fakeDomBox({ boxHeight: 120, contentEm: 1.3 });
  assert.equal(fitElement(el, gs), 120);
  assert.equal(markers.length, 0, 'measurement markers are removed');
  const m = lineMetrics(el, gs);
  assert.equal(m.overflow, 18, 'the overflow allowance is measured from the font');
});

test('fit (a): text that is a full line too tall still shrinks', () => {
  // 2 lines above 100px, 1 below; box is one line (120px) tall.
  const [el, gs] = fakeDomBox({ boxHeight: 120, contentEm: 1.3, linesAt: (f) => (f > 100 ? 2 : 1) });
  const size = fitElement(el, gs);
  assert.ok(size <= 100 && size >= 99.5, `got ${size}`);
});

test('fit (b): a single DM Serif italic number in a taller box counts as one line', () => {
  // DM Serif Display: content area 1.37em. Box is 200px tall, one line of 76px text.
  const [el, gs] = fakeDomBox({ boxHeight: 200, contentEm: 1.37, lines: 1 });
  el.style.fontSize = '';
  const getStyle = (e) => ({ ...gs(e), fontSize: `${parseFloat(e.style.fontSize) || 76}px`, lineHeight: `${parseFloat(e.style.fontSize) || 76}px` });
  assert.equal(lineMetrics(el, getStyle).lines, 1);
  assert.equal(fitElement(el, getStyle), 76);
});

test('fit (b): data-fit-lines still caps real wrapping', () => {
  const [el, gs] = fakeDomBox({ lines: 2, linesAt: (f) => (f > 90 ? 3 : 2) });
  const size = fitElement(el, gs);
  assert.ok(size <= 90 && size >= 89.5, `got ${size}`);
});

test('fit (c): a long unbroken word below data-fit-min shrinks to fit the width', () => {
  // The word is 10em wide, the box 300px: it fits at 30px, below the 40px floor.
  const [el, gs] = fakeDomBox({ width: 300, min: 40, textWidthAt: (f) => f * 10 });
  const size = fitElement(el, gs);
  assert.ok(size <= 30 && size >= 29.5, `got ${size}`);
  assert.ok(!el.style.overflowWrap, 'no forced breaks when shrinking was enough');
});

test('fit (c): a word too wide even at the hard floor may break anywhere', () => {
  const [el, gs] = fakeDomBox({ width: 300, min: 40, textWidthAt: (f) => f * 100 });
  assert.equal(fitElement(el, gs), HARD_FLOOR_PX);
  assert.equal(el.style.overflowWrap, 'anywhere');
  // A later fit starts clean.
  const [el2, gs2] = fakeDomBox({ width: 300, min: 40 });
  el2.style.overflowWrap = 'anywhere';
  fitElement(el2, gs2);
  assert.equal(el2.style.overflowWrap, '');
});

test('fit (c): a box that is too tall (not too wide) at the floor stays at data-fit-min', () => {
  const [el, gs] = fakeDomBox({ boxHeight: 100, min: 40, linesAt: () => 5 });
  assert.equal(fitElement(el, gs), 40);
});

test('setIn copies along the path and never mutates', () => {
  const data = { a: 1, players: [{ name: 'A' }, { name: 'B' }] };
  const before = JSON.stringify(data);
  const next = setIn(data, ['players', 1, 'name'], 'Z');
  assert.equal(JSON.stringify(data), before);
  assert.equal(next.players[1].name, 'Z');
  assert.equal(next.players[0], data.players[0], 'untouched branches are shared');
  assert.notEqual(next.players, data.players);
  assert.deepEqual(setIn({}, ['x', 'y'], 2), { x: { y: 2 } });
});

test('getIn and parsePath read data-img style paths', () => {
  assert.deepEqual(parsePath('players.2.photo'), ['players', 2, 'photo']);
  assert.equal(getIn({ p: [{ q: 5 }] }, parsePath('p.0.q')), 5);
  assert.equal(getIn({}, ['missing', 'deep']), undefined);
});
