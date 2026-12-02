// QR drawing. Every shape is an SVG path in module units (1 unit = 1 module),
// so the same paths feed the canvas preview, PNG/PDF export and SVG export.

const f = (v) => Math.round(v * 1000) / 1000;

export function rr(x, y, w, h, rad) {
  const m = Math.min(w, h) / 2;
  const [a, b, c, d] = rad.map((r) => Math.min(Math.max(r, 0), m));
  const arc = (r, ex, ey) => (r ? `A${f(r)} ${f(r)} 0 0 1 ${f(ex)} ${f(ey)}` : '');
  return (
    `M${f(x + a)} ${f(y)}H${f(x + w - b)}${arc(b, x + w, y + b)}` +
    `V${f(y + h - c)}${arc(c, x + w - c, y + h)}` +
    `H${f(x + d)}${arc(d, x, y + h - d)}` +
    `V${f(y + a)}${arc(a, x + a, y)}Z`
  );
}

const circle = (cx, cy, r) =>
  // Clockwise, like rr(), so overlapping shapes merge instead of punching holes.
  `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0Z`;

const diamond = (cx, cy, r) =>
  `M${f(cx)} ${f(cy - r)}L${f(cx + r)} ${f(cy)}L${f(cx)} ${f(cy + r)}L${f(cx - r)} ${f(cy)}Z`;

// Square of side s with corners cut back by c.
const oct = (x, y, s, c) =>
  `M${f(x + c)} ${f(y)}H${f(x + s - c)}L${f(x + s)} ${f(y + c)}V${f(y + s - c)}L${f(x + s - c)} ${f(y + s)}H${f(x + c)}L${f(x)} ${f(y + s - c)}V${f(y + c)}Z`;

// Four-pointed star centred on (cx, cy); k sets how full the waist is.
const sparkle = (cx, cy, r, k) =>
  `M${f(cx)} ${f(cy - r)}Q${f(cx + k)} ${f(cy - k)} ${f(cx + r)} ${f(cy)}Q${f(cx + k)} ${f(cy + k)} ${f(cx)} ${f(cy + r)}` +
  `Q${f(cx - k)} ${f(cy + k)} ${f(cx - r)} ${f(cy)}Q${f(cx - k)} ${f(cy - k)} ${f(cx)} ${f(cy - r)}Z`;

const plus = (x, y, s, t) => {
  const a = (s - t) / 2;
  return `M${f(x + a)} ${f(y)}h${f(t)}v${f(a)}h${f(a)}v${f(t)}h${f(-a)}v${f(a)}h${f(-t)}v${f(-a)}h${f(-a)}v${f(-t)}h${f(a)}Z`;
};

// Square with sides pulled inward by d.
const pinch = (x, y, s, d) => {
  const c = s / 2;
  return `M${f(x)} ${f(y)}Q${f(x + c)} ${f(y + d)} ${f(x + s)} ${f(y)}Q${f(x + s - d)} ${f(y + c)} ${f(x + s)} ${f(y + s)}` +
    `Q${f(x + c)} ${f(y + s - d)} ${f(x)} ${f(y + s)}Q${f(x + d)} ${f(y + c)} ${f(x)} ${f(y)}Z`;
};

// Stable pseudo-random 0..1 per module, so "random" shapes don't flicker between renders.
const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1000 / 1000;

// n = which neighbours are also drawn (t, r, b, l)
export const BODY = {
  square: { label: 'Square', draw: (x, y) => `M${x} ${y}h1v1h-1Z` },
  fluid: {
    label: 'Fluid',
    draw: (x, y, n) =>
      rr(x, y, 1, 1, [!n.t && !n.l ? 0.5 : 0, !n.t && !n.r ? 0.5 : 0, !n.b && !n.r ? 0.5 : 0, !n.b && !n.l ? 0.5 : 0]),
  },
  classy: {
    label: 'Classy',
    draw: (x, y, n) => rr(x, y, 1, 1, [!n.t && !n.l ? 0.5 : 0, 0, !n.b && !n.r ? 0.5 : 0, 0]),
  },
  dots: { label: 'Dots', draw: (x, y) => circle(x + 0.5, y + 0.5, 0.42) },
  soft: { label: 'Soft', draw: (x, y) => rr(x + 0.06, y + 0.06, 0.88, 0.88, [0.3, 0.3, 0.3, 0.3]) },
  mini: { label: 'Mini', draw: (x, y) => `M${f(x + 0.15)} ${f(y + 0.15)}h.7v.7h-.7Z` },
  diamond: { label: 'Diamond', draw: (x, y) => diamond(x + 0.5, y + 0.5, 0.56) },
  vbars: {
    label: 'Vertical',
    draw: (x, y, n) => rr(x + 0.1, y, 0.8, 1, [!n.t ? 0.4 : 0, !n.t ? 0.4 : 0, !n.b ? 0.4 : 0, !n.b ? 0.4 : 0]),
  },
  hbars: {
    label: 'Horizontal',
    draw: (x, y, n) => rr(x, y + 0.1, 1, 0.8, [!n.l ? 0.4 : 0, !n.r ? 0.4 : 0, !n.r ? 0.4 : 0, !n.l ? 0.4 : 0]),
  },
  liquid: {
    label: 'Liquid',
    draw: (x, y, n) =>
      rr(x, y, 1, 1, [!n.t && !n.l ? 0.5 : 0, !n.t && !n.r ? 0.5 : 0, !n.b && !n.r ? 0.5 : 0, !n.b && !n.l ? 0.5 : 0]),
    // Concave fillets in empty cells where two drawn modules meet at a corner.
    gap: (x, y, n) => {
      let d = '';
      if (n.t && n.l && n.tl) d += `M${x} ${y}h.5A.5 .5 0 0 0 ${x} ${f(y + 0.5)}Z`;
      if (n.t && n.r && n.tr) d += `M${x + 1} ${y}v.5A.5 .5 0 0 0 ${f(x + 0.5)} ${y}Z`;
      if (n.b && n.r && n.br) d += `M${x + 1} ${y + 1}h-.5A.5 .5 0 0 0 ${x + 1} ${f(y + 0.5)}Z`;
      if (n.b && n.l && n.bl) d += `M${x} ${y + 1}v-.5A.5 .5 0 0 0 ${f(x + 0.5)} ${y + 1}Z`;
      return d;
    },
  },
  smooth: {
    label: 'Smooth',
    draw: (x, y, n) =>
      rr(x, y, 1, 1, [!n.t && !n.l ? 0.3 : 0, !n.t && !n.r ? 0.3 : 0, !n.b && !n.r ? 0.3 : 0, !n.b && !n.l ? 0.3 : 0]),
  },
  classyAlt: {
    label: 'Classy alt',
    draw: (x, y, n) => rr(x, y, 1, 1, [0, !n.t && !n.r ? 0.5 : 0, 0, !n.b && !n.l ? 0.5 : 0]),
  },
  chain: {
    label: 'Chain',
    draw: (x, y, n) =>
      circle(x + 0.5, y + 0.5, 0.42) + (n.r ? `M${f(x + 0.5)} ${f(y + 0.25)}h1v.5h-1Z` : '') + (n.b ? `M${f(x + 0.25)} ${f(y + 0.5)}h.5v1h-.5Z` : ''),
  },
  leaf: { label: 'Leaf', draw: (x, y) => rr(x + 0.05, y + 0.05, 0.9, 0.9, [0.45, 0, 0.45, 0]) },
  cut: { label: 'Cut', draw: (x, y) => oct(x + 0.03, y + 0.03, 0.94, 0.26) },
  tiny: { label: 'Tiny dots', draw: (x, y) => circle(x + 0.5, y + 0.5, 0.3) },
  bubbles: { label: 'Bubbles', draw: (x, y) => circle(x + 0.5, y + 0.5, 0.3 + hash(x, y) * 0.2) },
  pixels: {
    label: 'Pixels',
    draw: (x, y) => {
      const s = 0.62 + hash(x, y) * 0.38;
      return `M${f(x + (1 - s) / 2)} ${f(y + (1 - s) / 2)}h${f(s)}v${f(s)}h${f(-s)}Z`;
    },
  },
  sparkle: { label: 'Sparkle', draw: (x, y) => sparkle(x + 0.5, y + 0.5, 0.55, 0.14) },
  plus: { label: 'Plus', draw: (x, y) => plus(x + 0.05, y + 0.05, 0.9, 0.38) },
};

// Corner radii [tl, tr, br, bl] for the top-left eye; the other eyes are mirrored.
export const FRAME = {
  square: { label: 'Square', rad: [0, 0, 0, 0] },
  soft: { label: 'Soft', rad: [1, 1, 1, 1] },
  rounded: { label: 'Rounded', rad: [2.2, 2.2, 2.2, 2.2] },
  circle: { label: 'Circle', rad: [3.5, 3.5, 3.5, 3.5] },
  squircle: { label: 'Squircle', rad: [2.9, 2.9, 2.9, 2.9] },
  leaf: { label: 'Leaf', rad: [3, 0, 3, 0] },
  leafAlt: { label: 'Leaf alt', rad: [0, 3, 0, 3] },
  petal: { label: 'Petal', rad: [3, 3, 0, 3] },
  softPetal: { label: 'Soft petal', rad: [2, 2, 0, 2] },
  corner: { label: 'One corner', rad: [3, 0, 0, 0] },
  mixed: { label: 'Round out, square in', draw: (x, y, rad) => rr(x, y, 7, 7, rad) + rr(x + 1, y + 1, 5, 5, [0, 0, 0, 0]), rad: [2.4, 2.4, 2.4, 2.4] },
  inset: { label: 'Square out, round in', draw: (x, y) => rr(x, y, 7, 7, [0, 0, 0, 0]) + rr(x + 1, y + 1, 5, 5, [1.6, 1.6, 1.6, 1.6]) },
  cut: { label: 'Cut', draw: (x, y) => oct(x, y, 7, 2) + oct(x + 1, y + 1, 5, 1.6) },
  dotted: {
    label: 'Dotted',
    draw: (x, y) => {
      let d = '';
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 7; j++) if (i === 0 || i === 6 || j === 0 || j === 6) d += circle(x + j + 0.5, y + i + 0.5, 0.5);
      return d;
    },
  },
};

export const BALL = {
  square: { label: 'Square', rad: [0, 0, 0, 0] },
  soft: { label: 'Soft', rad: [0.6, 0.6, 0.6, 0.6] },
  rounded: { label: 'Rounded', rad: [1, 1, 1, 1] },
  circle: { label: 'Circle', rad: [1.5, 1.5, 1.5, 1.5] },
  leaf: { label: 'Leaf', rad: [1.5, 0, 1.5, 0] },
  petal: { label: 'Petal', rad: [1.5, 1.5, 0, 1.5] },
  softPetal: { label: 'Soft petal', rad: [0.9, 0.9, 0, 0.9] },
  squircle: { label: 'Squircle', rad: [1.25, 1.25, 1.25, 1.25] },
  leafAlt: { label: 'Leaf alt', rad: [0, 1.5, 0, 1.5] },
  corner: { label: 'One corner', rad: [1.5, 0, 0, 0] },
  cut: { label: 'Cut', draw: (x, y) => oct(x, y, 3, 0.9) },
  pinch: { label: 'Pinched', draw: (x, y) => pinch(x - 0.1, y - 0.1, 3.2, 0.45) },
  diamond: { label: 'Diamond', draw: (x, y) => diamond(x + 1.5, y + 1.5, 1.6) },
  star: { label: 'Star', draw: (x, y) => sparkle(x + 1.5, y + 1.5, 1.75, 0.5) },
  plus: { label: 'Plus', draw: (x, y) => rr(x, y + 0.8, 3, 1.4, [0.3, 0.3, 0.3, 0.3]) + rr(x + 0.8, y, 1.4, 3, [0.3, 0.3, 0.3, 0.3]) },
  clover: {
    label: 'Clover',
    draw: (x, y) => circle(x + 0.85, y + 0.85, 0.85) + circle(x + 2.15, y + 0.85, 0.85) + circle(x + 0.85, y + 2.15, 0.85) + circle(x + 2.15, y + 2.15, 0.85) + circle(x + 1.5, y + 1.5, 0.9),
  },
  vbars: { label: 'Vertical bars', draw: (x, y) => [0, 1, 2].map((i) => rr(x + i + 0.06, y, 0.88, 3, [0.44, 0.44, 0.44, 0.44])).join('') },
  hbars: { label: 'Horizontal bars', draw: (x, y) => [0, 1, 2].map((i) => rr(x, y + i + 0.06, 3, 0.88, [0.44, 0.44, 0.44, 0.44])).join('') },
  dots: {
    label: 'Nine dots',
    draw: (x, y) => {
      let d = '';
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) d += circle(x + j + 0.5, y + i + 0.5, 0.45);
      return d;
    },
  },
};

function orient(rad, pos) {
  if (pos === 'tr') return [rad[1], rad[0], rad[3], rad[2]];
  if (pos === 'bl') return [rad[3], rad[2], rad[1], rad[0]];
  return rad;
}

function framePath(x, y, key, pos) {
  const s = FRAME[key] || FRAME.square;
  const rad = s.rad ? orient(s.rad, pos) : null;
  if (s.draw) return s.draw(x, y, rad);
  return rr(x, y, 7, 7, rad) + rr(x + 1, y + 1, 5, 5, rad.map((r) => Math.max(r - 1, 0)));
}

function ballPath(x, y, key, pos) {
  const s = BALL[key] || BALL.square;
  if (s.draw) return s.draw(x + 2, y + 2);
  return rr(x + 2, y + 2, 3, 3, orient(s.rad, pos));
}

const eyes = (n) => [
  { x: 0, y: 0, pos: 'tl' },
  { x: n - 7, y: 0, pos: 'tr' },
  { x: 0, y: n - 7, pos: 'bl' },
];

export function makeMatrix(text, ecl) {
  const qr = window.qrcode(0, ecl);
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return { n, dark: (r, c) => r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c) };
}

function inEye(r, c, n) {
  return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
}

function buildPaths(m, shapes, cleared) {
  const { n } = m;
  const on = (r, c) => m.dark(r, c) && !inEye(r, c, n) && !cleared.has(r * n + c);
  const { draw, gap } = BODY[shapes.body] || BODY.square;
  let body = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const nb = { t: on(r - 1, c), r: on(r, c + 1), b: on(r + 1, c), l: on(r, c - 1) };
      if (on(r, c)) body += draw(c, r, nb);
      else if (gap && !inEye(r, c, n) && !cleared.has(r * n + c)) {
        Object.assign(nb, { tl: on(r - 1, c - 1), tr: on(r - 1, c + 1), br: on(r + 1, c + 1), bl: on(r + 1, c - 1) });
        body += gap(c, r, nb);
      }
    }
  }
  let frames = '';
  let balls = '';
  for (const e of eyes(n)) {
    frames += framePath(e.x, e.y, shapes.frame, e.pos);
    balls += ballPath(e.x, e.y, shapes.ball, e.pos);
  }
  return { body, frames, balls };
}

// Modules within `pad` of any visible logo pixel are left out, so the logo sits on clean space.
function clearCells(n, logo, box, pad = 0.5) {
  const set = new Set();
  const { mask } = logo;
  const r0 = Math.max(0, Math.floor(box.y - pad));
  const r1 = Math.min(n - 1, Math.ceil(box.y + box.h + pad));
  const c0 = Math.max(0, Math.floor(box.x - pad));
  const c1 = Math.min(n - 1, Math.ceil(box.x + box.w + pad));
  const mx = (v) => ((v - box.x) / box.w) * mask.w;
  const my = (v) => ((v - box.y) / box.h) * mask.h;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const ix0 = Math.max(0, Math.floor(mx(c - pad)));
      const ix1 = Math.min(mask.w - 1, Math.ceil(mx(c + 1 + pad)) - 1);
      const iy0 = Math.max(0, Math.floor(my(r - pad)));
      const iy1 = Math.min(mask.h - 1, Math.ceil(my(r + 1 + pad)) - 1);
      let hit = false;
      for (let iy = iy0; iy <= iy1 && !hit; iy++) {
        for (let ix = ix0; ix <= ix1; ix++) {
          if (mask.data[iy * mask.w + ix] > 40) {
            hit = true;
            break;
          }
        }
      }
      if (hit) set.add(r * n + c);
    }
  }
  return set;
}

function paints(colors) {
  const body =
    colors.mode === 'gradient'
      ? { type: colors.gradientType, c1: colors.fg, c2: colors.fg2, angle: colors.angle }
      : { type: 'solid', color: colors.fg };
  if (!colors.customEyes) return { body, frame: body, ball: body };
  return { body, frame: { type: 'solid', color: colors.frame }, ball: { type: 'solid', color: colors.ball } };
}

// logo: { img, dataURL, mask, w, h, size (percent of code width), clear }
export function makeScene({ text, shapes, colors, logo, margin = 3 }) {
  const m = makeMatrix(text, logo ? 'H' : 'Q');
  const { n } = m;
  let box = null;
  let cleared = new Set();
  if (logo) {
    const L = (logo.size / 100) * n;
    const a = logo.w / logo.h;
    const w = a >= 1 ? L : L * a;
    const h = a >= 1 ? L / a : L;
    box = { x: (n - w) / 2, y: (n - h) / 2, w, h };
    if (logo.clear) cleared = clearCells(n, logo, box);
  }
  return {
    n,
    margin,
    paths: buildPaths(m, shapes, cleared),
    paints: paints(colors),
    bg: colors.transparent ? null : colors.bg,
    logo: logo ? { ...box, img: logo.img, dataURL: logo.dataURL } : null,
  };
}

function linear(angle, n) {
  const a = (angle * Math.PI) / 180;
  const c = n / 2;
  const L = (n / 2) * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
  return [c - Math.cos(a) * L, c - Math.sin(a) * L, c + Math.cos(a) * L, c + Math.sin(a) * L];
}

function canvasPaint(ctx, p, n) {
  if (p.type === 'solid') return p.color;
  const g =
    p.type === 'radial'
      ? ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * 0.72)
      : ctx.createLinearGradient(...linear(p.angle, n));
  g.addColorStop(0, p.c1);
  g.addColorStop(1, p.c2);
  return g;
}

export function drawScene(ctx, scene, px, bgOverride) {
  const { n, margin, paths, paints: p, logo } = scene;
  const s = px / (n + margin * 2);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, px, px);
  const bg = scene.bg || bgOverride;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, px, px);
  }
  ctx.translate(margin * s, margin * s);
  ctx.scale(s, s);
  ctx.fillStyle = canvasPaint(ctx, p.body, n);
  ctx.fill(new Path2D(paths.body));
  ctx.fillStyle = canvasPaint(ctx, p.frame, n);
  ctx.fill(new Path2D(paths.frames), 'evenodd');
  ctx.fillStyle = canvasPaint(ctx, p.ball, n);
  ctx.fill(new Path2D(paths.balls));
  if (logo) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logo.img, logo.x, logo.y, logo.w, logo.h);
  }
  ctx.restore();
}

export function renderCanvas(scene, px, bgOverride) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  drawScene(cv.getContext('2d'), scene, px, bgOverride);
  return cv;
}

function svgPaint(p, id, n, defs) {
  if (p.type === 'solid') return p.color;
  const stops = `<stop offset="0" stop-color="${p.c1}"/><stop offset="1" stop-color="${p.c2}"/>`;
  if (p.type === 'radial') {
    defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(n / 2)}" cy="${f(n / 2)}" r="${f(n * 0.72)}">${stops}</radialGradient>`);
  } else {
    const [x1, y1, x2, y2] = linear(p.angle, n).map(f);
    defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`);
  }
  return `url(#${id})`;
}

export function toSVG(scene, px) {
  const { n, margin, paths, paints: p, logo } = scene;
  const u = n + margin * 2;
  const defs = [];
  const fb = svgPaint(p.body, 'ql-body', n, defs);
  const ff = svgPaint(p.frame, 'ql-frame', n, defs);
  const fl = svgPaint(p.ball, 'ql-ball', n, defs);
  const bg = scene.bg ? `<rect width="${u}" height="${u}" fill="${scene.bg}"/>` : '';
  const img = logo
    ? `<image href="${logo.dataURL}" x="${f(logo.x)}" y="${f(logo.y)}" width="${f(logo.w)}" height="${f(logo.h)}" preserveAspectRatio="xMidYMid meet"/>`
    : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${u} ${u}" shape-rendering="geometricPrecision">` +
    (defs.length ? `<defs>${defs.join('')}</defs>` : '') +
    bg +
    `<g transform="translate(${margin} ${margin})">` +
    `<path d="${paths.body}" fill="${fb}"/>` +
    `<path d="${paths.frames}" fill="${ff}" fill-rule="evenodd"/>` +
    `<path d="${paths.balls}" fill="${fl}"/>` +
    img +
    `</g></svg>`
  );
}

// Small previews for the design tiles.
const SAMPLE = ['11010', '11011', '01110', '11101', '01011'];

export function tileSVG(group, key) {
  let d;
  let rule = '';
  let vb;
  if (group === 'body') {
    const on = (r, c) => SAMPLE[r] && SAMPLE[r][c] === '1';
    const { draw, gap } = BODY[key];
    d = '';
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 5; c++) {
        const nb = {
          t: on(r - 1, c), r: on(r, c + 1), b: on(r + 1, c), l: on(r, c - 1),
          tl: on(r - 1, c - 1), tr: on(r - 1, c + 1), br: on(r + 1, c + 1), bl: on(r + 1, c - 1),
        };
        if (on(r, c)) d += draw(c, r, nb);
        else if (gap) d += gap(c, r, nb);
      }
    vb = '-0.5 -0.5 6 6';
  } else if (group === 'frame') {
    d = framePath(0, 0, key, 'tl');
    rule = ' fill-rule="evenodd"';
    vb = '-0.5 -0.5 8 8';
  } else {
    d = ballPath(-2, -2, key, 'tl');
    vb = '-0.4 -0.4 3.8 3.8';
  }
  return `<svg viewBox="${vb}" aria-hidden="true"><path d="${d}" fill="currentColor"${rule}/></svg>`;
}
