// Form controls generated from a template's fields (see SPEC "Template contract").
// Each control reads its value from getValue(path) and reports edits through
// api.set(path, value, { rebuild }). Image uploads go through api.upload.
import { normalizeData } from './core/render.js';

/** Tiny element builder: el('div', { class: 'x', onclick() {} }, child, 'text'). */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

const help = (field) => (field.help ? el('span', { class: 'help', text: field.help }) : null);
const labelText = (field) => el('span', { class: 'field-label', text: field.label });

function textControl(field, value, path, api) {
  const multi = field.type === 'richtext' || field.type === 'textarea';
  const input = multi
    ? el('textarea', { rows: field.type === 'richtext' ? 3 : 5, spellcheck: 'true' })
    : el('input', { type: 'text', maxLength: field.maxLength ?? undefined });
  input.name = path.join('.');
  input.value = value ?? '';
  if (field.placeholder) input.placeholder = field.placeholder;
  input.addEventListener('input', () => api.set(path, input.value));
  return el('label', { class: 'field' }, labelText(field), input, help(field));
}

function numberControl(field, value, path, api) {
  const input = el('input', { type: 'number', step: field.step ?? 1, name: path.join('.') });
  if (field.min !== undefined) input.min = field.min;
  if (field.max !== undefined) input.max = field.max;
  input.value = value ?? '';
  input.addEventListener('input', () => {
    if (input.value !== '') api.set(path, Number(input.value));
  });
  return el('label', { class: 'field' }, labelText(field), input, help(field));
}

function selectControl(field, value, path, api) {
  const select = el('select', { name: path.join('.') }, field.options.map((o) => el('option', { value: String(o.value), text: o.label })));
  select.value = String(value);
  select.addEventListener('change', () => {
    const opt = field.options.find((o) => String(o.value) === select.value);
    api.set(path, opt ? opt.value : select.value);
  });
  return el('label', { class: 'field' }, labelText(field), select, help(field));
}

function toggleControl(field, value, path, api) {
  const input = el('input', { type: 'checkbox', name: path.join('.') });
  input.checked = Boolean(value);
  input.addEventListener('change', () => api.set(path, input.checked));
  return el('div', {}, el('label', { class: 'toggle' }, input, el('span', { class: 'switch' }), el('span', { text: field.label })), help(field));
}

function imageControl(field, value, path, api) {
  const key = path.join('.');
  const file = el('input', { type: 'file', name: `${key}.file`, accept: 'image/jpeg,image/png,image/webp,image/avif,image/gif', hidden: true });
  const drop = el('div', { class: 'drop', tabindex: '0', role: 'button', 'data-image-path': key, 'aria-label': `${field.label}: drop, paste or click to choose an image` },
    value?.url ? el('img', { src: value.url, alt: '' }) : null,
    el('span', { text: value?.url ? 'Drop, paste or click to replace. Drag on the preview to move it.' : 'Drop, paste or click to choose a photo' }));
  if (api.isActive(key)) drop.classList.add('active');
  const pick = () => { api.activate(key); file.click(); };
  drop.addEventListener('click', pick);
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  drop.addEventListener('focus', () => api.activate(key));
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    const f = [...(e.dataTransfer?.files ?? [])].find((x) => x.type.startsWith('image/'));
    if (f) api.upload(f, path);
  });
  file.addEventListener('change', () => { if (file.files[0]) api.upload(file.files[0], path); });
  return el('div', { class: 'field' }, labelText(field), drop, file, value?.url ? imageTools(value, path, api) : null, help(field));
}

function imageTools(value, path, api) {
  const zoom = el('input', { type: 'range', name: `${path.join('.')}.zoom`, min: '1', max: '3', step: '0.01', 'aria-label': 'Zoom' });
  zoom.value = String(value.zoom ?? 1);
  zoom.addEventListener('input', () => api.set(path, { ...api.get(path), zoom: Number(zoom.value) }));
  return el('div', { class: 'image-tools' },
    el('span', { text: 'Zoom' }), zoom,
    el('button', { class: 'btn btn-small', type: 'button', text: 'Centre', onclick: () => api.set(path, { ...api.get(path), x: 50, y: 50, zoom: 1 }, { rebuild: true }) }),
    el('button', { class: 'btn btn-small', type: 'button', text: 'Remove', onclick: () => api.set(path, null, { rebuild: true }) }));
}

function listControl(field, value, path, api) {
  const items = Array.isArray(value) ? value : [];
  const min = field.min ?? 0;
  const max = field.max ?? Infinity;
  const move = (from, to) => {
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    api.set(path, next, { rebuild: true });
  };
  const blank = () => normalizeData({ fields: field.item }, {});
  const rows = items.map((item, i) => el('div', { class: 'list-item' },
    el('div', { class: 'list-head' },
      el('span', { class: 'grow', text: `${field.itemLabel ?? 'Item'} ${i + 1}` }),
      el('button', { class: 'btn btn-small', type: 'button', text: 'Up', disabled: i === 0, onclick: () => move(i, i - 1) }),
      el('button', { class: 'btn btn-small', type: 'button', text: 'Down', disabled: i === items.length - 1, onclick: () => move(i, i + 1) }),
      el('button', { class: 'btn btn-small', type: 'button', text: 'Remove', disabled: items.length <= min, onclick: () => api.set(path, items.filter((_, j) => j !== i), { rebuild: true }) })),
    field.item.map((sub) => control(sub, [...path, i, sub.key], api))));
  return el('fieldset', { class: 'list' },
    el('legend', { text: `${field.label} (${items.length}${Number.isFinite(max) ? '/' + max : ''})` }),
    rows,
    el('button', { class: 'btn btn-small', type: 'button', text: `Add ${(field.itemLabel ?? 'item').toLowerCase()}`, disabled: items.length >= max, onclick: () => api.set(path, [...items, blank()], { rebuild: true }) }),
    help(field));
}

const CONTROLS = {
  text: textControl,
  textarea: textControl,
  richtext: textControl,
  number: numberControl,
  select: selectControl,
  toggle: toggleControl,
  image: imageControl,
  list: listControl,
};

/** The control for one field at path. */
export function control(field, path, api) {
  const make = CONTROLS[field.type];
  if (!make) return el('p', { class: 'help', text: `Unknown field type ${field.type}` });
  return make(field, api.get(path), path, api);
}
