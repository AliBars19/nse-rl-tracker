// Image field values and the background-image style helper (pure, no DOM).
import { esc } from './text.js';

const clamp = (n, lo, hi, fallback) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
};

/**
 * Normalise an image field value to { url, x, y, zoom } or null.
 * Accepts a bare URL string for convenience. x and y are the focal point in
 * percent (0-100, default 50), zoom is 1-3.
 */
export function normImage(value) {
  if (!value) return null;
  if (typeof value === 'string') return { url: value, x: 50, y: 50, zoom: 1 };
  if (typeof value !== 'object' || !value.url) return null;
  return {
    url: String(value.url),
    x: clamp(value.x, 0, 100, 50),
    y: clamp(value.y, 0, 100, 50),
    zoom: clamp(value.zoom, 1, 3, 1),
  };
}

/** Only same-origin paths, http(s), data:image and blob: (photos added in the browser) URLs are allowed into CSS. */
export function safeUrl(url) {
  const u = String(url ?? '').trim();
  if (!/^(\/(?!\/)|https?:\/\/|data:image\/|blob:)/i.test(u)) return '';
  return u.replace(/[\s'"()\\<>]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
}

const round = (n) => Math.round(n * 100) / 100;

/**
 * Style string for an element that shows a photo with cover fit, a focal point
 * and zoom. Already escaped for use inside style="...". The element must be
 * clipped by an overflow:hidden parent (the post root is), because zoom is a
 * transform. opts can override x, y or zoom. A missing image gives a flat
 * dark placeholder so layouts still read.
 */
export function img(value, opts = {}) {
  const im = normImage(value);
  const url = im ? safeUrl(im.url) : '';
  if (!im || !url) return 'background-color:#1a1b1e';
  const x = round(clamp(opts.x ?? im.x, 0, 100, 50));
  const y = round(clamp(opts.y ?? im.y, 0, 100, 50));
  const zoom = round(clamp(opts.zoom ?? im.zoom, 1, 3, 1));
  const css = [
    `background-image:url('${url}')`,
    'background-size:cover',
    'background-repeat:no-repeat',
    `background-position:${x}% ${y}%`,
    `transform-origin:${x}% ${y}%`,
    zoom === 1 ? '' : `transform:scale(${zoom})`,
  ].filter(Boolean).join(';');
  return esc(css);
}
