// renderPost: the one function that turns (template, data, options) into HTML.
// Used by the editor preview, the thumbnails and render.html, so every view is
// the same markup. Pure (no DOM), so it also runs under node --test.
import { esc, rich } from './text.js';
import { img, normImage } from './image.js';

export const ACCENTS = {
  red: '#bb1121',
  amber: '#f5b83d',
  white: '#ffffff',
};
export const HEADLINE_FONTS = ['archivo', 'chakra'];
export const CREST_URL = '/socials/assets/brand/city-esports-logo-white.png';
export const DEFAULT_OPTIONS = { accent: 'red', headlineFont: 'archivo' };

/** Accent option (a key of ACCENTS or a #hex colour) to a CSS colour. */
export function resolveAccent(accent) {
  if (ACCENTS[accent]) return ACCENTS[accent];
  if (typeof accent === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(accent)) return accent.toLowerCase();
  return ACCENTS.red;
}

const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v);

/** Valid post options ({ accent, headlineFont }), defaults for anything unknown. */
export function normOptions(options = {}) {
  const accent = options?.accent;
  return {
    accent: ACCENTS[accent] || isHex(accent) ? accent : DEFAULT_OPTIONS.accent,
    headlineFont: HEADLINE_FONTS.includes(options?.headlineFont) ? options.headlineFont : DEFAULT_OPTIONS.headlineFont,
  };
}

/** The ctx object every template's render(data, ctx) receives. */
export function buildCtx(options = {}, tpl = null) {
  const o = normOptions(options);
  return Object.freeze({
    accent: resolveAccent(o.accent),
    headlineFont: o.headlineFont,
    crest: CREST_URL,
    size: tpl?.size ?? [1080, 1440],
    esc,
    rich,
    img,
  });
}

const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** The value a field starts with when the data has none. */
export function defaultFor(field) {
  if (field.default !== undefined) return clone(field.default);
  switch (field.type) {
    case 'image': return null;
    case 'toggle': return false;
    case 'number': return field.min ?? 0;
    case 'list': return [];
    case 'select': return field.options?.[0]?.value ?? '';
    default: return '';
  }
}

function normValue(field, value) {
  if (value === undefined || value === null) {
    return field.type === 'image' ? null : defaultFor(field);
  }
  switch (field.type) {
    case 'image': return normImage(value);
    case 'toggle': return Boolean(value);
    case 'number': {
      const n = Number(value);
      if (!Number.isFinite(n)) return defaultFor(field);
      return Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, n));
    }
    case 'select': return field.options?.some((o) => o.value === value) ? value : defaultFor(field);
    case 'list': {
      const items = Array.isArray(value) ? value : [];
      const capped = items.slice(0, field.max ?? items.length);
      return capped.map((item) => normalizeFields(field.item ?? [], item ?? {}));
    }
    default: return String(value);
  }
}

function normalizeFields(fields, data) {
  return Object.fromEntries(fields.map((f) => [f.key, normValue(f, data?.[f.key])]));
}

/**
 * Fill every field of tpl from data, falling back to defaults. Returns a new
 * object; data is never mutated. Unknown keys are dropped.
 */
export function normalizeData(tpl, data = {}) {
  return normalizeFields(tpl.fields, data ?? {});
}

/**
 * Full post HTML: a .post root at the template's exact canvas size with the
 * accent, headline font class and the template's scoped CSS, around
 * tpl.render(data, ctx). data defaults to the template sample.
 */
export function renderPost(tpl, data = tpl.sample, options = {}) {
  const ctx = buildCtx(options, tpl);
  const [w, h] = tpl.size;
  const body = tpl.render(normalizeData(tpl, data), ctx);
  return `<div class="post font-${ctx.headlineFont}" data-template="${esc(tpl.id)}" style="width:${w}px;height:${h}px;--accent:${ctx.accent}"><style>${tpl.css ?? ''}</style>${body}</div>`;
}
