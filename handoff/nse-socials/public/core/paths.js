// Immutable get and set by path (['players', 2, 'photo']) for editor state.

export function getIn(obj, path) {
  return path.reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

/** New object with value at path; every object or array along the way is copied. */
export function setIn(obj, path, value) {
  if (path.length === 0) return value;
  const [key, ...rest] = path;
  const base = obj ?? (typeof key === 'number' ? [] : {});
  const next = setIn(base[key], rest, value);
  if (Array.isArray(base)) return base.map((v, i) => (i === key ? next : v));
  return { ...base, [key]: next };
}

/** 'players.2.photo' to ['players', 2, 'photo'] (the data-img attribute format). */
export function parsePath(str) {
  return String(str).split('.').filter(Boolean).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
}
