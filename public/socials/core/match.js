// Match helpers shared by the match templates (F5 to F9): team initials, team
// name comparison and crest boxes.
// Pure (no DOM): templates import it in the browser and under node --test, as
// '../core/match.js' (resolves to /core/match.js and public/core/match.js).

/** Up to two initials of a team name, uppercase ('?' when empty). */
export function initials(name) {
  return String(name ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}

/** Team names compared without case or outer spaces. */
export function sameTeam(a, b) {
  return String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
}

/**
 * A crest box: the uploaded crest, the City Esports mark (club: true), or the
 * team initials in a ring. Always carries data-img so a dropped file lands there.
 */
export function crest(ctx, value, { path, name, cls, club = false }) {
  const v = value?.url ? value : club ? { url: ctx.crest } : null;
  if (v) return `<div class="${cls}" data-img="${path}" style="${ctx.img(v)}"></div>`;
  return `<div class="${cls} is-empty" data-img="${path}"><span>${ctx.esc(initials(name))}</span></div>`;
}
