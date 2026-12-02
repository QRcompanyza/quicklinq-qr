import { TYPES, FORMS, payload } from './content.js';
import { BODY, FRAME, BALL, makeScene, drawScene, renderCanvas, toSVG, tileSVG } from './render.js';
import { processLogo, ICONS, iconDataURL } from './logo.js';
import { verify } from './scan.js';
import { TEMPLATES } from './templates.js';
import * as pif from './popup.js';

window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];

const KEY = 'quicklinq:v1';
const ICON_COLOR = '#e2702f';

const DEFAULT = {
  type: 'url',
  data: {
    url: { url: 'https://qrco.co.za' },
    text: {}, email: {}, phone: {}, sms: {}, whatsapp: {},
    wifi: { security: 'WPA', hidden: false },
    vcard: {}, location: {}, event: {},
  },
  colors: {
    mode: 'single', gradientType: 'linear', angle: 135,
    fg: '#1d46a3', fg2: '#e2702f', bg: '#ffffff', transparent: false,
    customEyes: true, frame: '#1d46a3', ball: '#e2702f',
  },
  logo: { src: null, clear: true, removeBg: false, size: 22 },
  shapes: { body: 'fluid', frame: 'rounded', ball: 'rounded' },
  size: 1200,
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

function merge(base, saved) {
  for (const k of Object.keys(saved || {})) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && saved[k] && typeof saved[k] === 'object') merge(base[k], saved[k]);
    else if (k in base) base[k] = saved[k];
  }
  return base;
}

function load() {
  const s = structuredClone(DEFAULT);
  try {
    return merge(s, JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch {
    return s;
  }
}

let state = load();

const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), state);
function set(path, value) {
  const keys = path.split('.');
  let o = state;
  for (const k of keys.slice(0, -1)) o = o[k] ??= {};
  o[keys.at(-1)] = value;
}

const debounce = (fn, ms) => {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
};

const save = debounce(() => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Probably a big logo over the storage limit: keep everything else.
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...state, logo: { ...state.logo, src: null } }));
    } catch {
      // storage unavailable
    }
  }
}, 300);

/* ---------- content ---------- */

function renderTypes() {
  const nav = $('#types');
  nav.innerHTML = TYPES.map(
    (t) => `<button type="button" role="tab" data-type="${t.id}" aria-selected="${t.id === state.type}">${t.label}</button>`
  ).join('');
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (!b || b.dataset.type === state.type) return;
    state.type = b.dataset.type;
    $$('[data-type]', nav).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    renderForm();
    openSection('content');
    update();
  });
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function renderForm() {
  const form = $('#contentForm');
  const t = state.type;
  form.innerHTML = FORMS[t]
    .map((fld) => {
      const path = `data.${t}.${fld.k}`;
      const id = `f-${t}-${fld.k}`;
      const cls = fld.half ? 'field half' : 'field';
      const hint = fld.hint ? `<span class="hint">${esc(fld.hint)}</span>` : '';
      if (fld.type === 'checkbox') {
        return `<label class="${cls} switch inline"><input type="checkbox" id="${id}" data-bind="${path}"><span class="knob"></span>${esc(fld.label)}</label>`;
      }
      let input;
      if (fld.type === 'textarea') input = `<textarea id="${id}" rows="3" data-bind="${path}" placeholder="${esc(fld.ph || '')}"></textarea>`;
      else if (fld.type === 'select')
        input = `<select id="${id}" data-bind="${path}">${fld.options.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>`;
      else input = `<input id="${id}" type="${fld.type || 'text'}" data-bind="${path}" placeholder="${esc(fld.ph || '')}" autocomplete="off">`;
      return `<div class="${cls}"><label for="${id}">${esc(fld.label)}</label>${input}${hint}</div>`;
    })
    .join('');
  sync(form);
}

/* ---------- binding ---------- */

function sync(root = document) {
  $$('[data-bind]', root).forEach((el) => {
    if (el === document.activeElement && el.type !== 'radio' && el.type !== 'checkbox') return;
    const v = get(el.dataset.bind);
    if (el.type === 'checkbox') el.checked = !!v;
    else if (el.type === 'radio') el.checked = el.value === v;
    else el.value = v ?? '';
  });
  $$('[data-out]').forEach((o) => (o.textContent = (o.dataset.out === 'size' ? `${state.size} × ` : '') + get(o.dataset.out) + (o.dataset.suffix || '')));
  $$('[data-show]').forEach((el) => {
    let rule = el.dataset.show;
    const neg = rule.startsWith('!');
    if (neg) rule = rule.slice(1);
    const [path, list] = rule.split(':');
    const v = get(path);
    let show = list ? list.split(',').includes(v) : !!v;
    if (neg) show = !show;
    el.hidden = !show;
  });
  $$('[data-shape-group]').forEach((b) => b.setAttribute('aria-pressed', String(state.shapes[b.dataset.shapeGroup] === b.dataset.shape)));
}

function onInput(e) {
  const el = e.target.closest('[data-bind]');
  if (!el) return;
  const path = el.dataset.bind;
  let v;
  if (el.type === 'checkbox') v = el.checked;
  else if (el.type === 'radio') {
    if (!el.checked) return;
    v = el.value;
  } else if (el.type === 'range') v = Number(el.value);
  else v = el.value;
  if (el.classList.contains('hex')) {
    if (!/^#?[0-9a-f]{6}$/i.test(v.trim())) return;
    v = '#' + v.trim().replace('#', '').toLowerCase();
  }
  set(path, v);
  if (path === 'logo.removeBg') refreshLogo();
  sync();
  update();
}

/* ---------- accordion ---------- */

function openSection(name) {
  $$('.acc').forEach((a) => $('.acc-head', a).setAttribute('aria-expanded', String(a.dataset.acc === name)));
}

function initAccordion() {
  $$('.acc-head').forEach((h) =>
    h.addEventListener('click', () => {
      const open = h.getAttribute('aria-expanded') === 'true';
      $$('.acc-head').forEach((x) => x.setAttribute('aria-expanded', 'false'));
      h.setAttribute('aria-expanded', String(!open));
    })
  );
}

/* ---------- design tiles ---------- */

function initTiles() {
  const groups = { body: BODY, frame: FRAME, ball: BALL };
  for (const [group, shapes] of Object.entries(groups)) {
    $(`[data-tiles="${group}"]`).innerHTML = Object.entries(shapes)
      .map(([key, s]) => `<button type="button" class="tile" data-shape-group="${group}" data-shape="${key}" title="${s.label}" aria-label="${s.label}">${tileSVG(group, key)}</button>`)
      .join('');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-shape-group]');
    if (!b) return;
    state.shapes[b.dataset.shapeGroup] = b.dataset.shape;
    sync();
    update();
  });
}

/* ---------- logo ---------- */

let logoAsset = null;
let logoToken = 0;

async function refreshLogo() {
  const token = ++logoToken;
  const err = $('#logoError');
  err.hidden = true;
  if (!state.logo.src) {
    logoAsset = null;
  } else {
    try {
      const asset = await processLogo(state.logo.src, state.logo.removeBg);
      if (token !== logoToken) return;
      logoAsset = asset;
    } catch (e) {
      if (token !== logoToken) return;
      logoAsset = null;
      err.textContent = e.message;
      err.hidden = false;
    }
  }
  const thumb = $('#logoThumb');
  thumb.innerHTML = logoAsset ? `<img src="${logoAsset.dataURL}" alt="Your logo">` : '<span>No logo</span>';
  thumb.classList.toggle('has', !!logoAsset);
  update();
}

function setLogo(src, removeBg = false) {
  state.logo.src = src;
  state.logo.removeBg = removeBg;
  sync();
  refreshLogo();
}

function initLogo() {
  $('#logoFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const err = $('#logoError');
    if (file.size > 5 * 1024 * 1024) {
      err.textContent = 'That image is over 5 MB. Try a smaller one.';
      err.hidden = false;
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      // JPGs can't be transparent, so start with their background removed.
      setLogo(reader.result, file.type === 'image/jpeg');
      openSection('logo');
    };
    reader.readAsDataURL(file);
  });
  $('#logoRemove').addEventListener('click', () => setLogo(null));

  const icons = $('#icons');
  icons.innerHTML =
    `<button type="button" class="icon-pick" data-icon="qrco" title="QR.co" aria-label="QR.co logo"><img src="assets/qrco-mark-512.png" alt=""></button>` +
    ICONS.map((i) => `<button type="button" class="icon-pick" data-icon="${i.id}" title="${i.label}" aria-label="${i.label} icon"><img src="${iconDataURL(i.id, ICON_COLOR)}" alt=""></button>`).join('');
  icons.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-icon]');
    if (!b) return;
    if (b.dataset.icon === 'qrco') {
      const blob = await (await fetch('assets/qrco-mark-512.png')).blob();
      const r = new FileReader();
      r.onload = () => setLogo(r.result);
      r.readAsDataURL(blob);
    } else {
      setLogo(iconDataURL(b.dataset.icon, ICON_COLOR));
    }
  });
}

/* ---------- render ---------- */

let scene = null;
let text = '';
const canvas = $('#qr');

function buildScene(forText = text) {
  return makeScene({
    text: forText,
    shapes: state.shapes,
    colors: state.colors,
    logo: logoAsset ? { ...logoAsset, size: state.logo.size, clear: state.logo.clear } : null,
  });
}

function setScan(st, msg) {
  const el = $('#scan');
  el.dataset.state = st;
  el.textContent = msg;
}

function drawPreview() {
  const stage = $('#stage');
  stage.classList.toggle('checker', !!scene && state.colors.transparent);
  $('#placeholder').hidden = !!scene;
  canvas.hidden = !scene;
  $$('[data-dl]').forEach((b) => (b.disabled = !scene));
  if (!scene) return;
  const css = canvas.getBoundingClientRect().width || 320;
  const px = Math.round(css * (window.devicePixelRatio || 1));
  if (canvas.width !== px) canvas.width = canvas.height = px;
  drawScene(canvas.getContext('2d'), scene, px);
}

const renderAt = (px) => renderCanvas(scene, px, '#ffffff');

let scanToken = 0;
const scheduleScan = debounce(async () => {
  if (!scene) return;
  const token = ++scanToken;
  const expected = text;
  const result = await verify(renderAt, expected);
  if (token !== scanToken) return;
  if (result === 'ok') setScan('ok', 'Scan-tested: this code reads correctly.');
  else if (result === 'mismatch') setScan('warn', 'It scans, but the text came back different. Check any special characters.');
  else setScan('warn', 'Couldn’t confirm this scans. Try your phone camera, or use more contrast, a smaller logo or simpler shapes.');
}, 350);

function update() {
  text = payload(state.type, state.data);
  scanToken++;
  if (!text.trim()) {
    scene = null;
    setScan('empty', 'Fill in the content to make your code.');
  } else {
    try {
      scene = buildScene();
      setScan('checking', 'Checking it scans…');
      scheduleScan();
    } catch {
      scene = null;
      setScan('error', 'That’s too much content for one QR code. Try shortening it.');
    }
  }
  drawPreview();
  save();
}

/* ---------- downloads ---------- */

function fileName(ext) {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `quicklinq-${state.type}-${stamp}.${ext}`;
}

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const pngBlob = (px) => new Promise((res) => renderCanvas(scene, px).toBlob(res, 'image/png'));

function loadJsPDF() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'vendor/jspdf.umd.min.js';
    s.onload = () => resolve(window.jspdf);
    s.onerror = () => reject(new Error('PDF tool failed to load.'));
    document.head.append(s);
  });
}

function flash(btn, label) {
  const old = btn.textContent;
  btn.textContent = label;
  setTimeout(() => (btn.textContent = old), 1600);
}

async function download(kind, btn) {
  if (!scene) return;
  const size = state.size;
  try {
    if (kind === 'png') downloadBlob(await pngBlob(size), fileName('png'));
    else if (kind === 'svg') downloadBlob(new Blob([toSVG(scene, size)], { type: 'image/svg+xml' }), fileName('svg'));
    else if (kind === 'pdf') {
      const { jsPDF } = await loadJsPDF();
      const mm = Math.max(30, Math.round((size / 300) * 25.4));
      const doc = new jsPDF({ unit: 'mm', format: [mm, mm], compress: true });
      doc.addImage(renderCanvas(scene, size).toDataURL('image/png'), 'PNG', 0, 0, mm, mm);
      doc.save(fileName('pdf'));
    } else if (kind === 'copy') {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob(size) })]);
      flash(btn, 'Copied');
    }
  } catch {
    flash(btn, kind === 'copy' ? 'Can’t copy here' : 'Try again');
  }
}

/* ---------- templates ---------- */

function initTemplates() {
  const dlg = $('#templates');
  const grid = $('#templateGrid');
  grid.innerHTML = TEMPLATES.map((t, i) => `<button type="button" class="template" data-tpl="${i}"><canvas width="240" height="240"></canvas><span>${t.name}</span></button>`).join('');
  $('#templatesBtn').addEventListener('click', () => {
    $$('[data-tpl]', grid).forEach((b) => {
      const t = TEMPLATES[b.dataset.tpl];
      const sc = makeScene({ text: 'https://qrco.co.za', shapes: t.shapes, colors: t.colors, logo: null });
      drawScene($('canvas', b).getContext('2d'), sc, 240);
    });
    dlg.showModal();
  });
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tpl]');
    if (!b) return;
    const t = TEMPLATES[b.dataset.tpl];
    state.colors = structuredClone(t.colors);
    state.shapes = { ...t.shapes };
    dlg.close();
    sync();
    update();
  });
  dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
}

/* ---------- start ---------- */

function init() {
  renderTypes();
  renderForm();
  initAccordion();
  initTiles();
  initLogo();
  initTemplates();
  pif.init();
  $('#pifBtn').addEventListener('click', pif.show);
  $('#swapBtn').addEventListener('click', () => {
    [state.colors.fg, state.colors.fg2] = [state.colors.fg2, state.colors.fg];
    sync();
    update();
  });
  document.addEventListener('input', onInput);
  document.addEventListener('change', onInput);
  $$('[data-dl]').forEach((b) => b.addEventListener('click', () => download(b.dataset.dl, b)));
  new ResizeObserver(() => drawPreview()).observe($('#stage'));
  sync();
  update();
  if (state.logo.src) refreshLogo();
  pif.firstVisit();
}

init();
