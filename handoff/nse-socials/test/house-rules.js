// House-rule checkers shared by the tests (this file has no tests of its own).

/** Em dash, en dash and their close cousins (figure dash 2012, en 2013, em 2014, horizontal bar 2015). */
export const DASHES = new RegExp('[' + String.fromCharCode(0x2012, 0x2013, 0x2014, 0x2015) + ']');

function shadowHasBlur(value) {
  if (/^\s*none\s*$/i.test(value)) return false;
  // Split shadows on commas outside parentheses.
  const parts = value.split(/,(?![^(]*\))/);
  return parts.some((part) => {
    const lengths = part.replace(/(rgba?|hsla?|color-mix|var)\([^)]*\)/gi, ' ').match(/-?[\d.]+(px|em|rem|%)?/g) ?? [];
    // offset-x offset-y [blur [spread]]: a third length above 0 is a blur.
    return lengths.length >= 3 && parseFloat(lengths[2]) > 0;
  });
}

/**
 * List house-rule violations in a CSS string:
 * positive letter-spacing, blurred text/box shadows, blur or drop-shadow
 * filters, and radial or conic gradients (spotlights, vignettes) outside
 * the .halftone texture.
 */
export function cssViolations(css, { allowHalftone = false } = {}) {
  const out = [];
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/letter-spacing\s*:\s*([^;}'"`]+)/gi)) {
    const v = m[1].trim();
    if (!/^(0[a-z%]*|normal|-[\d.]+[a-z%]*|var\(.+\))$/i.test(v)) out.push(`letter-spacing: ${v}`);
  }
  for (const m of clean.matchAll(/(text-shadow|box-shadow)\s*:\s*([^;}]+)/gi)) {
    if (shadowHasBlur(m[2])) out.push(`${m[1]}: ${m[2].trim()}`);
  }
  for (const m of clean.matchAll(/(filter|backdrop-filter)\s*:\s*([^;}]+)/gi)) {
    if (/blur\(|drop-shadow\(/i.test(m[2])) out.push(`${m[1]}: ${m[2].trim()}`);
  }
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = m;
    if (/(radial|conic)-gradient\(/i.test(body) && !(allowHalftone && /\.halftone\b/.test(selector))) {
      out.push(`radial or conic gradient in "${selector.trim()}"`);
    }
  }
  return out;
}
