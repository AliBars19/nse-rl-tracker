/**
 * House rules for the NSE Socials post templates (public/socials, see docs/socials.md),
 * as checks the template tests run: no positive letter-spacing, no blurred shadows or
 * blur filters, no radial or conic gradients (spotlights, vignettes) outside the halftone
 * texture, and no em or en dashes in copy.
 */

/** Figure dash, en dash, em dash and horizontal bar. */
export const DASHES = new RegExp("[" + String.fromCharCode(0x2012, 0x2013, 0x2014, 0x2015) + "]");

function shadowHasBlur(value: string): boolean {
  if (/^\s*none\s*$/i.test(value)) return false;
  // Split shadows on commas outside parentheses.
  return value.split(/,(?![^(]*\))/).some((part) => {
    const lengths = part.replace(/(rgba?|hsla?|color-mix|var)\([^)]*\)/gi, " ").match(/-?[\d.]+(px|em|rem|%)?/g) ?? [];
    // offset-x offset-y [blur [spread]]: a third length above 0 is a blur.
    return lengths.length >= 3 && parseFloat(lengths[2]) > 0;
  });
}

export function cssViolations(css: string, { allowHalftone = false } = {}): string[] {
  const out: string[] = [];
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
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
