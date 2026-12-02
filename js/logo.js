// Logo preparation: load, optionally erase a solid background, trim empty edges,
// and build a small alpha mask used to clear the QR modules behind the logo.

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This image could not be opened.'));
    img.src = src;
  });
}

function canvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return cv;
}

const dist = (d, i, r, g, b) => Math.hypot(d[i] - r, d[i + 1] - g, d[i + 2] - b);

// Flood-fills the background colour inward from the image edges, so white inside
// the logo itself (a letter's counter, say) is kept.
function removeBackground(id) {
  const { data, width: w, height: h } = id;
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  if (corners.some((p) => data[p * 4 + 3] < 16)) return; // already transparent

  let best = corners[0];
  let bestScore = -1;
  for (const a of corners) {
    const score = corners.filter((b) => dist(data, a * 4, data[b * 4], data[b * 4 + 1], data[b * 4 + 2]) < 40).length;
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  const R = data[best * 4];
  const G = data[best * 4 + 1];
  const B = data[best * 4 + 2];
  const TOL = 60;
  const SOFT = 120;

  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const push = (p) => {
    if (!seen[p] && dist(data, p * 4, R, G, B) < TOL) {
      seen[p] = 1;
      stack[sp++] = p;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (sp) {
    const p = stack[--sp];
    data[p * 4 + 3] = 0;
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < (h - 1) * w) push(p + w);
  }

  // Soften the edge pixels that were blended with the old background.
  for (let p = 0; p < w * h; p++) {
    if (seen[p]) continue;
    const x = p % w;
    const touches = (x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1]) || (p >= w && seen[p - w]) || (p < (h - 1) * w && seen[p + w]);
    if (!touches) continue;
    const dd = dist(data, p * 4, R, G, B);
    if (dd < SOFT) data[p * 4 + 3] = Math.round(data[p * 4 + 3] * ((dd - TOL) / (SOFT - TOL)));
  }
}

function trim(cv) {
  const ctx = cv.getContext('2d');
  const { data, width: w, height: h } = ctx.getImageData(0, 0, cv.width, cv.height);
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null; // nothing visible
  if (x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1) return cv;
  const out = canvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(cv, -x0, -y0);
  return out;
}

function alphaMask(cv, max = 128) {
  const s = Math.min(1, max / Math.max(cv.width, cv.height));
  const w = Math.max(1, Math.round(cv.width * s));
  const h = Math.max(1, Math.round(cv.height * s));
  const small = canvas(w, h);
  const ctx = small.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(cv, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const data = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) data[i] = px[i * 4 + 3];
  return { w, h, data };
}

export async function processLogo(src, removeBg) {
  const img = await loadImage(src);
  let w = img.naturalWidth || 512;
  let h = img.naturalHeight || 512;
  const s = Math.min(1, 1024 / Math.max(w, h));
  w = Math.max(1, Math.round(w * s));
  h = Math.max(1, Math.round(h * s));
  const cv = canvas(w, h);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  if (removeBg) {
    const id = ctx.getImageData(0, 0, w, h);
    removeBackground(id);
    ctx.putImageData(id, 0, 0);
  }
  const out = trim(cv);
  if (!out) throw new Error('Nothing was left of this logo after removing its background.');
  return { img: out, dataURL: out.toDataURL('image/png'), mask: alphaMask(out), w: out.width, h: out.height };
}

// Our own icon set, drawn as white line art on a coloured circle.
export const ICONS = [
  { id: 'web', label: 'Website', svg: '<circle cx="32" cy="32" r="14"/><ellipse cx="32" cy="32" rx="6" ry="14"/><path d="M18 32h28M20 25h24M20 39h24"/>' },
  { id: 'wifi', label: 'Wi-Fi', svg: '<path d="M17 29a22 22 0 0 1 30 0M22 35a14 14 0 0 1 20 0M27 41a6 6 0 0 1 10 0"/><circle cx="32" cy="46" r="1.6" fill="#fff"/>' },
  { id: 'mail', label: 'Email', svg: '<rect x="17" y="21" width="30" height="22" rx="3"/><path d="M18 23l14 11 14-11"/>' },
  { id: 'phone', label: 'Phone', svg: '<path d="M24 18h-3a3 3 0 0 0-3 3c0 14 11 25 25 25a3 3 0 0 0 3-3v-3l-6-3-3 3c-4-2-8-6-10-10l3-3-3-6z"/>' },
  { id: 'chat', label: 'Chat', svg: '<path d="M32 18a14 14 0 0 0-12 21l-2 7 7-2a14 14 0 1 0 7-26z"/>' },
  { id: 'pin', label: 'Location', svg: '<path d="M32 47s-11-11-11-20a11 11 0 0 1 22 0c0 9-11 20-11 20z"/><circle cx="32" cy="27" r="4"/>' },
  { id: 'calendar', label: 'Event', svg: '<rect x="18" y="20" width="28" height="26" rx="3"/><path d="M18 28h28M25 16v8M39 16v8"/>' },
  { id: 'link', label: 'Link', svg: '<path d="M29 35a6 6 0 0 0 8.5 0l5-5a6 6 0 0 0-8.5-8.5l-2 2M35 29a6 6 0 0 0-8.5 0l-5 5a6 6 0 0 0 8.5 8.5l2-2"/>' },
  { id: 'play', label: 'Video', svg: '<path d="M27 22l15 10-15 10z" fill="#fff"/>' },
  { id: 'heart', label: 'Heart', svg: '<path d="M32 45s-14-8-14-18a7 7 0 0 1 14-3 7 7 0 0 1 14 3c0 10-14 18-14 18z"/>' },
  { id: 'star', label: 'Star', svg: '<path d="M32 17l4.5 9.5 10.5 1.4-7.7 7.2 2 10.4L32 40.5l-9.3 5 2-10.4-7.7-7.2 10.5-1.4z"/>' },
];

export function iconDataURL(id, color) {
  const icon = ICONS.find((i) => i.id === id);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64">` +
    `<circle cx="32" cy="32" r="32" fill="${color}"/>` +
    `<g fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${icon.svg}</g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
