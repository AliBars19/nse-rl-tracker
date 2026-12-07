// NSE Socials editor: format picker, live preview, generated form, autosave, export.
import { renderPost, normalizeData, normOptions, ACCENTS, DEFAULT_OPTIONS } from './core/render.js';
import { mountPost, imageSize } from './core/dom.js';
import { getIn, setIn, parsePath } from './core/paths.js';
import { control, el } from './editor-fields.js';

const GROUP_ORDER = ['Match', 'Club', 'Player', 'League', 'Reel'];
const STORE = 'nse-socials:';
const THUMB_W = 100;
const $ = (id) => document.getElementById(id);

const state = {
  templates: new Map(),
  id: null,
  data: null,
  options: { ...DEFAULT_OPTIONS },
  activeImage: null,
  scale: 1,
  renderToken: 0,
};

const tpl = () => state.templates.get(state.id);

// ---------- status line ----------
function status(message, { error = false, html = null } = {}) {
  const box = $('status');
  box.classList.toggle('error', error);
  if (html) box.replaceChildren(html);
  else box.textContent = message;
}

async function fetchJson(url, init) {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `${res.status} ${res.statusText}`);
  return body;
}

// ---------- autosave ----------
function loadSaved(id) {
  try {
    return JSON.parse(localStorage.getItem(`${STORE}post:${id}`) ?? 'null');
  } catch {
    return null;
  }
}

function save() {
  try {
    localStorage.setItem(`${STORE}post:${state.id}`, JSON.stringify({ data: state.data, options: state.options }));
    localStorage.setItem(`${STORE}last`, state.id);
  } catch (err) {
    status(`Autosave failed: ${err.message}`, { error: true });
  }
}

// ---------- picker ----------
function buildPicker() {
  const picker = $('picker');
  picker.replaceChildren();
  const groups = [...new Set([...GROUP_ORDER, ...[...state.templates.values()].map((t) => t.group)])];
  for (const group of groups) {
    const list = [...state.templates.values()].filter((t) => t.group === group);
    if (!list.length) continue;
    picker.append(el('h2', { class: 'group-title', text: group }), el('div', { class: 'group-grid' }, list.map(pickCard)));
  }
  renderThumbs();
}

function pickCard(t) {
  const [w, h] = t.size;
  const inner = el('div', { class: 'thumb-inner', style: `width:${w}px;height:${h}px;transform:scale(${THUMB_W / w})` });
  return el('button', { class: 'pick', type: 'button', 'data-id': t.id, onclick: () => select(t.id) },
    el('div', { class: 'thumb', style: `aspect-ratio:${w}/${h}` }, inner),
    el('span', { class: 'pick-name', text: t.name }));
}

async function renderThumbs() {
  for (const card of document.querySelectorAll('.pick')) {
    const t = state.templates.get(card.dataset.id);
    const inner = card.querySelector('.thumb-inner');
    const scale = card.querySelector('.thumb').clientWidth / t.size[0];
    inner.style.transform = `scale(${scale})`;
    try {
      await mountPost(inner, t, t.sample, {});
    } catch (err) {
      card.classList.add('broken');
      console.error(`Thumbnail for ${t.id} failed`, err);
    }
  }
}

function markCurrent() {
  for (const card of document.querySelectorAll('.pick')) card.setAttribute('aria-current', String(card.dataset.id === state.id));
}

// ---------- selection and form ----------
function select(id) {
  const t = state.templates.get(id);
  if (!t) return;
  state.id = id;
  const saved = loadSaved(id);
  state.data = normalizeData(t, saved?.data ?? t.sample);
  state.options = normOptions(saved?.options ?? DEFAULT_OPTIONS);
  state.activeImage = null;
  localStorage.setItem(`${STORE}last`, id);
  markCurrent();
  buildForm();
  fitPreview();
  renderPreview();
}

const api = {
  get: (path) => getIn(state.data, path),
  set(path, value, { rebuild = false } = {}) {
    state.data = setIn(state.data, path, value);
    save();
    renderPreview();
    if (rebuild) buildForm();
  },
  upload: (file, path) => uploadTo(file, path),
  activate(key) {
    state.activeImage = key;
    for (const d of document.querySelectorAll('.drop')) d.classList.toggle('active', d.dataset.imagePath === key);
  },
  isActive: (key) => state.activeImage === key,
};

function buildForm() {
  const t = tpl();
  const form = $('form');
  const scroll = form.scrollTop;
  form.replaceChildren(
    el('section', { class: 'section' }, el('h2', { class: 'section-title', text: 'Post style' }), accentChoices(), fontChoices(), bracketButton(t)),
    el('section', {}, el('h2', { class: 'section-title', text: t.name }), t.fields.map((f) => control(f, [f.key], api))));
  form.scrollTop = scroll;
}

function setOption(key, value) {
  state.options = normOptions({ ...state.options, [key]: value });
  save();
  renderPreview();
}

function accentChoices() {
  const choice = (value, label, colour) => {
    const input = el('input', { type: 'radio', name: 'accent', value });
    input.checked = state.options.accent === value;
    input.addEventListener('change', () => setOption('accent', value));
    return el('label', { class: 'choice' }, input, el('span', {}, el('span', { class: 'swatch', style: `background:${colour}` }), label));
  };
  const custom = el('input', { type: 'color', name: 'accentCustom', 'aria-label': 'Custom accent colour', title: 'Custom accent colour' });
  custom.value = /^#[0-9a-f]{6}$/i.test(state.options.accent) ? state.options.accent : ACCENTS.red;
  custom.addEventListener('input', () => {
    setOption('accent', custom.value);
    for (const r of document.querySelectorAll('input[name="accent"]')) r.checked = false;
  });
  return el('div', {}, el('span', { class: 'field-label', text: 'Accent colour' }),
    el('div', { class: 'choice-row' }, choice('red', 'City red', ACCENTS.red), choice('amber', 'Amber', ACCENTS.amber), choice('white', 'White', ACCENTS.white), el('label', { class: 'choice' }, custom)));
}

function fontChoices() {
  const choice = (value, label) => {
    const input = el('input', { type: 'radio', name: 'headlineFont', value });
    input.checked = state.options.headlineFont === value;
    input.addEventListener('change', () => setOption('headlineFont', value));
    return el('label', { class: 'choice' }, input, el('span', { text: label }));
  };
  return el('div', {}, el('span', { class: 'field-label', text: 'Headline font' }),
    el('div', { class: 'choice-row' }, choice('archivo', 'Archivo wide'), choice('chakra', 'Chakra Petch')));
}

// ---------- NSE bracket import (only for templates with fromBracket) ----------
function bracketButton(t) {
  if (typeof t.fromBracket !== 'function') return null;
  const holder = el('div', { class: 'bracket-pick' });
  const button = el('button', { class: 'btn', type: 'button', text: 'Fill from NSE bracket', onclick: () => showBracket(holder) });
  return el('div', {}, button, holder);
}

async function showBracket(holder) {
  let bracket;
  try {
    bracket = await fetchJson('/api/bracket');
  } catch (err) {
    status(`Bracket: ${err.message}`, { error: true });
    return;
  }
  const matches = (bracket.rounds ?? []).flatMap((round) => (round.matches ?? [])
    .filter((m) => m.a?.name && m.b?.name)
    .map((match) => ({ round, match })));
  const select = el('select', { name: 'bracketMatch', 'aria-label': 'Match' },
    el('option', { value: '', text: `Pick a match (${matches.length})` }),
    matches.map((m, i) => el('option', { value: String(i), text: `${m.round.name}: ${m.match.a.name} vs ${m.match.b.name}` })));
  select.addEventListener('change', () => {
    const pick = matches[Number(select.value)];
    if (!pick || select.value === '') return;
    state.data = normalizeData(tpl(), tpl().fromBracket({ bracket, ...pick }, state.data));
    save();
    buildForm();
    renderPreview();
    status(`Filled from ${pick.match.a.name} vs ${pick.match.b.name}`);
  });
  holder.replaceChildren(select);
}

// ---------- preview ----------
function fitPreview() {
  const t = tpl();
  if (!t) return;
  const [w, h] = t.size;
  const stage = $('stage');
  const availW = stage.clientWidth - 48;
  const availH = stage.clientHeight - 48 - 28;
  state.scale = Math.max(0.05, Math.min(availW / w, availH / h));
  $('frame').style.width = `${Math.round(w * state.scale)}px`;
  $('frame').style.height = `${Math.round(h * state.scale)}px`;
  $('canvas').style.transform = `scale(${state.scale})`;
  $('meta').textContent = `${w} x ${h}, shown at ${Math.round(state.scale * 100)}%. Exports at ${w * 2} x ${h * 2}.`;
}

let previewQueued = false;
function renderPreview() {
  if (previewQueued) return;
  previewQueued = true;
  requestAnimationFrame(async () => {
    previewQueued = false;
    const token = ++state.renderToken;
    try {
      await mountPost($('canvas'), tpl(), state.data, state.options);
    } catch (err) {
      if (token === state.renderToken) status(`Preview failed: ${err.message}`, { error: true });
      console.error(err);
    }
  });
}

// ---------- images: upload, paste, drop on preview ----------
async function uploadTo(file, path) {
  const key = path.join('.');
  const drop = document.querySelector(`.drop[data-image-path="${CSS.escape(key)}"]`);
  drop?.classList.add('busy');
  status(`Uploading ${file.name || 'image'}...`);
  try {
    const { url } = await fetchJson('/api/upload', { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
    api.activate(key);
    api.set(path, { url, x: 50, y: 50, zoom: 1 }, { rebuild: true });
    status('Image added. Drag on the preview to move it.');
  } catch (err) {
    drop?.classList.remove('busy');
    status(`Upload failed: ${err.message}`, { error: true });
  }
}

function firstImagePath(fields, prefix = []) {
  for (const f of fields) {
    if (f.type === 'image') return [...prefix, f.key];
  }
  return null;
}

function onPaste(e) {
  const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
  if (!file) return;
  const path = state.activeImage ? parsePath(state.activeImage) : firstImagePath(tpl().fields);
  if (!path) return status('This format has no image field', { error: true });
  e.preventDefault();
  uploadTo(file, path);
}

/** The [data-img] element under a screen point inside the preview, if any. */
function imageAt(x, y) {
  return document.elementsFromPoint(x, y).find((n) => n.dataset?.img && $('canvas').contains(n)) ?? null;
}

function bindPreviewDrop() {
  const frame = $('frame');
  frame.addEventListener('dragover', (e) => { e.preventDefault(); frame.classList.add('drop-target'); });
  frame.addEventListener('dragleave', () => frame.classList.remove('drop-target'));
  frame.addEventListener('drop', (e) => {
    e.preventDefault();
    frame.classList.remove('drop-target');
    const file = [...(e.dataTransfer?.files ?? [])].find((f) => f.type.startsWith('image/'));
    const target = imageAt(e.clientX, e.clientY);
    const path = target ? parsePath(target.dataset.img) : firstImagePath(tpl().fields);
    if (file && path) uploadTo(file, path);
  });
}

// ---------- drag to move the focal point ----------
async function startDrag(e) {
  const target = imageAt(e.clientX, e.clientY);
  if (!target || e.button !== 0) return;
  const path = parsePath(target.dataset.img);
  const start = api.get(path);
  api.activate(path.join('.'));
  if (!start?.url) return;
  e.preventDefault();
  const canvas = $('canvas');
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // Synthetic or already released pointers cannot be captured; dragging still works inside the canvas.
  }
  canvas.classList.add('dragging');
  const size = await imageSize(new URL(start.url, location.href).href);
  const w = target.offsetWidth;
  const h = target.offsetHeight;
  const cover = size ? Math.max(w / size.width, h / size.height) : 1;
  const overX = size ? size.width * cover - w : 0;
  const overY = size ? size.height * cover - h : 0;
  const zoom = start.zoom ?? 1;
  const span = (over, box) => (over > 1 ? over * zoom : box * zoom);
  let current = start;
  const move = (ev) => {
    const dx = (ev.clientX - e.clientX) / state.scale;
    const dy = (ev.clientY - e.clientY) / state.scale;
    const x = Math.min(100, Math.max(0, start.x - (dx / span(overX, w)) * 100));
    const y = Math.min(100, Math.max(0, start.y - (dy / span(overY, h)) * 100));
    current = { ...start, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    target.style.backgroundPosition = `${current.x}% ${current.y}%`;
    target.style.transformOrigin = `${current.x}% ${current.y}%`;
  };
  const end = () => {
    canvas.removeEventListener('pointermove', move);
    canvas.classList.remove('dragging');
    if (current !== start) api.set(path, current);
  };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end, { once: true });
  canvas.addEventListener('pointercancel', end, { once: true });
}

function bindDrag() {
  const canvas = $('canvas');
  canvas.addEventListener('pointerdown', startDrag);
  let hoverQueued = false;
  canvas.addEventListener('pointermove', (e) => {
    if (hoverQueued || canvas.classList.contains('dragging')) return;
    hoverQueued = true;
    requestAnimationFrame(() => {
      hoverQueued = false;
      const target = imageAt(e.clientX, e.clientY);
      canvas.classList.toggle('can-drag', Boolean(target && api.get(parsePath(target.dataset.img))?.url));
    });
  });
}

// ---------- export ----------
async function exportPost() {
  const button = $('export');
  if (button.disabled) return;
  button.disabled = true;
  status('Exporting...');
  try {
    const out = await fetchJson('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: state.id, data: state.data, options: state.options }),
    });
    const link = el('a', { href: out.url, target: '_blank', rel: 'noopener', text: out.file });
    status('', { html: el('span', {}, 'Saved to ', link) });
    const download = el('a', { href: out.url, download: out.file.split('/').pop() });
    document.body.append(download);
    download.click();
    download.remove();
  } catch (err) {
    status(`Export failed: ${err.message}`, { error: true });
  } finally {
    button.disabled = false;
  }
}

function resetToSample() {
  const t = tpl();
  if (!confirm(`Reset "${t.name}" to its sample? Your text and images for this format will be cleared.`)) return;
  state.data = normalizeData(t, t.sample);
  state.options = { ...DEFAULT_OPTIONS };
  save();
  buildForm();
  renderPreview();
  status('Reset to sample');
}

// ---------- boot ----------
async function loadTemplates() {
  const ids = await fetchJson('/api/templates');
  const loaded = await Promise.all(ids.map(async (id) => {
    try {
      return (await import(`/templates/${id}.js`)).default;
    } catch (err) {
      console.error(`Template ${id} failed to load`, err);
      status(`Template ${id} failed to load: ${err.message}`, { error: true });
      return null;
    }
  }));
  for (const t of loaded) if (t?.id) state.templates.set(t.id, t);
}

async function boot() {
  try {
    await loadTemplates();
  } catch (err) {
    status(`Could not load formats: ${err.message}`, { error: true });
    return;
  }
  if (!state.templates.size) return status('No formats found in public/templates', { error: true });
  buildPicker();
  const last = localStorage.getItem(`${STORE}last`);
  select(state.templates.has(last) ? last : state.templates.keys().next().value);
  new ResizeObserver(fitPreview).observe($('stage'));
  bindDrag();
  bindPreviewDrop();
  document.addEventListener('paste', onPaste);
  $('export').addEventListener('click', exportPost);
  $('reset').addEventListener('click', resetToSample);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      exportPost();
    }
  });
}

// renderPost is re-exported for debugging from the console (window.nse.renderPost).
window.nse = { state, renderPost };
boot();
