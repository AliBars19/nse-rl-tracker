// fitText: shrink [data-fit] boxes until their text fits (never grows past the CSS size).
//
// A [data-fit] element needs a width and one of: a height, a max-height, or
// data-fit-lines="N" (at most N lines). base.css gives it overflow:hidden.
// The CSS font-size is the maximum; data-fit-min (px, default 12) is the floor.
// At the floor the text is left as it is, with one exception: a box that is still
// too WIDE there (a long word with no spaces, or nowrap text) keeps shrinking down
// to HARD_FLOOR_PX, and if even that is too wide the word may break anywhere, so
// nothing is ever silently clipped.

export const HARD_FLOOR_PX = 10;
const EPSILON_PX = 1;
// Glyph overflow allowance used only when the font cannot be measured (no DOM).
const FALLBACK_OVERFLOW_EM = 0.2;

function px(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

const NO_MARKERS = new Set(['flex', 'inline-flex', 'grid', 'inline-grid']);

/** First and last text node with visible characters under el (or null). */
function textEnds(el, doc) {
  const walker = doc.createTreeWalker(el, 4 /* NodeFilter.SHOW_TEXT */);
  let first = null;
  let last = null;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.data.trim()) {
      first ??= n;
      last = n;
    }
  }
  return first ? { first, last } : null;
}

/**
 * Line metrics of a box: font size, line height, how far the font's content area
 * pokes out of a line box (half of content area minus line height: lines tighter
 * than the font let glyphs overflow, and scrollHeight counts that), and the
 * number of lines.
 *
 * With a DOM, two empty marker spans are put right before the first and right
 * after the last text and measured with offsetTop/offsetHeight. Those are layout
 * values, so a scaled preview, a skew or a rotated side label do not change them,
 * and a fixed-height box taller than its text does not inflate the line count.
 * Empty inline spans add no width or height, so the layout is unchanged. Without
 * a DOM (unit tests), with text straight inside a flex or grid box, or in a
 * vertical writing mode, the counts come from scrollHeight with a 0.2em allowance.
 */
export function lineMetrics(el, getStyle = globalThis.getComputedStyle) {
  const cs = getStyle(el);
  const fontSize = px(cs.fontSize);
  const lineHeight = px(cs.lineHeight) || fontSize * 1.2;
  const doc = el.ownerDocument;
  const horizontal = !cs.writingMode || cs.writingMode.startsWith('horizontal');
  const ends = doc?.createTreeWalker && horizontal ? textEnds(el, doc) : null;
  if (ends && ![ends.first.parentNode, ends.last.parentNode].some((p) => NO_MARKERS.has(getStyle(p).display))) {
    const a = doc.createElement('span');
    const b = doc.createElement('span');
    ends.first.parentNode.insertBefore(a, ends.first);
    ends.last.parentNode.insertBefore(b, ends.last.nextSibling);
    const contentArea = Math.max(a.offsetHeight, b.offsetHeight);
    const sameFrame = a.offsetParent === b.offsetParent;
    const lines = Math.round((b.offsetTop - a.offsetTop) / lineHeight) + 1;
    a.remove();
    b.remove();
    if (sameFrame) return { fontSize, lineHeight, overflow: Math.max(0, (contentArea - lineHeight) / 2), lines };
  }
  if (doc?.createTreeWalker && !ends) return { fontSize, lineHeight, overflow: 0, lines: 0 };
  const pad = px(cs.paddingTop) + px(cs.paddingBottom);
  const overflow = fontSize * FALLBACK_OVERFLOW_EM;
  const lines = Math.max(1, Math.round((el.scrollHeight - pad - overflow) / lineHeight));
  return { fontSize, lineHeight, overflow, lines };
}

const tooWide = (el) => el.scrollWidth > el.clientWidth + EPSILON_PX;

function fits(el, getStyle) {
  if (tooWide(el)) return false;
  const { overflow, lines } = lineMetrics(el, getStyle);
  if (el.scrollHeight > el.clientHeight + overflow + EPSILON_PX) return false;
  const maxLines = Number(el.dataset.fitLines) || 0;
  return !(maxLines && lines > maxLines);
}

/** Largest size in [lo, hi] (0.5px steps) for which ok() holds, assuming ok(lo). */
function search(el, lo, hi, ok) {
  while (hi - lo > 0.5) {
    const mid = (lo + hi) / 2;
    el.style.fontSize = `${mid}px`;
    if (ok()) lo = mid;
    else hi = mid;
  }
  const size = Math.floor(lo * 2) / 2;
  el.style.fontSize = `${size}px`;
  return size;
}

export function fitElement(el, getStyle = globalThis.getComputedStyle) {
  el.style.fontSize = '';
  if (el.style.overflowWrap) el.style.overflowWrap = '';
  const max = px(getStyle(el).fontSize);
  if (fits(el, getStyle)) return max;
  const min = Math.min(max, Number(el.dataset.fitMin) || 12);
  el.style.fontSize = `${min}px`;
  if (fits(el, getStyle)) return search(el, min, max, () => fits(el, getStyle));
  if (!tooWide(el)) return min;
  // Still too wide at the floor: an unbreakable word. Shrink below data-fit-min.
  const floor = Math.min(min, HARD_FLOOR_PX);
  el.style.fontSize = `${floor}px`;
  if (!tooWide(el)) return search(el, floor, min, () => !tooWide(el));
  el.style.overflowWrap = 'anywhere';
  return floor;
}

/** Fit every [data-fit] element under root. Returns the chosen sizes. */
export function fitText(root, getStyle = globalThis.getComputedStyle) {
  return [...root.querySelectorAll('[data-fit]')].map((el) => fitElement(el, getStyle));
}
