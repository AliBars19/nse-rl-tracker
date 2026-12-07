// Match helpers shared by the match templates (F5 to F9): team initials, crest
// boxes, our side first from the NSE bracket, and round names in house wording.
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

/**
 * Our team first: when the bracket names the club in bracket.ours and it is side
 * b of the match, the sides (and scores) swap; otherwise side a goes first.
 */
export function ourSideFirst({ bracket, match }) {
  const ours = String(bracket?.ours ?? '').trim();
  const swap = Boolean(ours) && sameTeam(match?.b?.name, ours);
  const [us, them] = swap ? [match?.b, match?.a] : [match?.a, match?.b];
  const [usScore, themScore] = swap ? [match?.scoreB, match?.scoreA] : [match?.scoreA, match?.scoreB];
  return { us: us?.name ?? '', them: them?.name ?? '', usScore, themScore };
}

/** Bracket round names in house wording: QUARTERFINALS becomes QUARTER FINAL. */
export function stageName(name) {
  const n = String(name ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (/^QUARTER ?FINALS?$/.test(n)) return 'QUARTER FINAL';
  if (/^SEMI ?FINALS?$/.test(n)) return 'SEMI FINAL';
  if (/^GRAND ?FINALS?$/.test(n)) return 'GRAND FINAL';
  return n;
}

/** stageName in sentence case: Quarter final, Round of 16. */
export function roundTitle(name) {
  const n = stageName(name);
  return n ? n[0] + n.slice(1).toLowerCase() : '';
}
