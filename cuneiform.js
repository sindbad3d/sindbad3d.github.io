/* Sindbad3D — cuneiform name plate engine (shared with Sindbad3D Studio) */
(function () {
"use strict";
const TAU = Math.PI * 2, D2R = Math.PI / 180;
let XF = null;
function withXF(f, fn) { const old = XF; XF = old ? (p => old(f(p))) : f; try { fn(); } finally { XF = old; } }
const rotX = a => p => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
const rotZ = a => p => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
const mov = (x, y, z) => p => [p[0] + x, p[1] + y, p[2] + z];
const chain = (...fs) => p => fs.reduce((q, f) => f(q), p);
const upright = p => [p[0], -p[2], p[1]];      // XY-plane art -> stands up facing -Y (proper rotation)
const alongX = p => [p[2], p[0], p[1]];        // profile drawn in (y,z) extruded along X

function tri(P, a, b, c, h) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * h[0] + ny * h[1] + nz * h[2] < 0) { const t = b; b = c; c = t; }
  if (XF) { a = XF(a); b = XF(b); c = XF(c); }
  P.t.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
}
function quad(P, a, b, c, d, h) { tri(P, a, b, c, h); tri(P, a, c, d, h); }
function box(P, x0, y0, z0, x1, y1, z1) {
  const p = (x, y, z) => [x, y, z];
  quad(P, p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0), [0, 0, -1]);
  quad(P, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), [0, 0, 1]);
  quad(P, p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), [0, -1, 0]);
  quad(P, p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), [0, 1, 0]);
  quad(P, p(x0, y0, z0), p(x0, y1, z0), p(x0, y1, z1), p(x0, y0, z1), [-1, 0, 0]);
  quad(P, p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1), [1, 0, 0]);
}
const area = pts => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function clean(pts) {
  let o = [];
  for (const p of pts) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) o.push(p); }
  if (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-6) o.pop();
  let ch = true;
  while (ch && o.length > 3) { ch = false; for (let i = 0; i < o.length; i++) { const a = o[(i + o.length - 1) % o.length], b = o[i], c = o[(i + 1) % o.length]; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-9) { o.splice(i, 1); ch = true; break; } } }
  return area(o) < 0 ? o.reverse() : o;
}
function earclip(pts) {
  const idx = pts.map((_, i) => i), res = [];
  const cr = (A, B, C) => (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 100000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      const A = pts[a], B = pts[b], C = pts[c];
      if (cr(A, B, C) <= 1e-12) continue;
      let ok = true;
      for (const j of idx) { if (j === a || j === b || j === c) continue; const Pj = pts[j]; if (cr(A, B, Pj) >= -1e-9 && cr(B, C, Pj) >= -1e-9 && cr(C, A, Pj) >= -1e-9) { ok = false; break; } }
      if (ok) { res.push([a, b, c]); idx.splice(i, 1); cut = true; break; }
    }
    if (!cut) { res.push([idx[0], idx[1], idx[2]]); idx.splice(1, 1); }
  }
  if (idx.length === 3) res.push(idx);
  return res;
}
function prism(P, raw, z0, z1) {
  const pts = clean(raw); if (pts.length < 3) return;
  for (const [a, b, c] of earclip(pts)) {
    tri(P, [...pts[a], z0], [...pts[b], z0], [...pts[c], z0], [0, 0, -1]);
    tri(P, [...pts[a], z1], [...pts[b], z1], [...pts[c], z1], [0, 0, 1]);
  }
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; quad(P, [...a, z0], [...b, z0], [...b, z1], [...a, z1], [b[1] - a[1], a[0] - b[0], 0]); }
}
function band(P, O, I, z0, z1) {
  const n = O.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, o0 = O[i], o1 = O[j], i0 = I[i], i1 = I[j];
    quad(P, [...o0, z0], [...o1, z0], [...i1, z0], [...i0, z0], [0, 0, -1]);
    quad(P, [...o0, z1], [...o1, z1], [...i1, z1], [...i0, z1], [0, 0, 1]);
    quad(P, [...o0, z0], [...o1, z0], [...o1, z1], [...o0, z1], [o1[1] - o0[1], o0[0] - o1[0], 0]);
    quad(P, [...i0, z0], [...i1, z0], [...i1, z1], [...i0, z1], [i0[1] - i1[1], i1[0] - i0[0], 0]);
  }
}
function loft(P, A, za, B, zb) {
  for (const [a, b, c] of earclip(A)) tri(P, [...A[a], za], [...A[b], za], [...A[c], za], [0, 0, -1]);
  for (const [a, b, c] of earclip(B)) tri(P, [...B[a], zb], [...B[b], zb], [...B[c], zb], [0, 0, 1]);
  for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; quad(P, [...A[i], za], [...A[j], za], [...B[j], zb], [...B[i], zb], [A[j][1] - A[i][1], A[i][0] - A[j][0], 0]); }
}
const circle = (r, n = 64, cx = 0, cy = 0, a0 = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(a0 + TAU * i / n), cy + r * Math.sin(a0 + TAU * i / n)]);
function rrect(w, h, r, seg = 8, cx = 0, cy = 0) {
  r = Math.max(0.05, Math.min(r, w / 2 - 0.01, h / 2 - 0.01)); const o = [];
  const cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]];
  for (const [x, y, a] of cs) for (let k = 0; k <= seg; k++) { const t = (a + 90 * k / seg) * D2R; o.push([cx + x + r * Math.cos(t), cy + y + r * Math.sin(t)]); }
  return o;
}
const ngon = (n, r, a0 = 0) => circle(r, n, 0, 0, a0);
function offset(pts, d) {
  const n = pts.length, o = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    let n1 = [b[1] - a[1], a[0] - b[0]], n2 = [c[1] - b[1], b[0] - c[0]];
    const l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1; n1 = [n1[0] / l1, n1[1] / l1]; n2 = [n2[0] / l2, n2[1] / l2];
    let m = [n1[0] + n2[0], n1[1] + n2[1]]; const lm = Math.hypot(...m) || 1; m = [m[0] / lm, m[1] / lm];
    const k = Math.min(3, 1 / Math.max(0.2, m[0] * n1[0] + m[1] * n1[1]));
    o.push([b[0] + m[0] * d * k, b[1] + m[1] * d * k]);
  }
  return o;
}
function resample(pts, step) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < k; j++) o.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); } return clean(o.length > 400 ? o.filter((_, i) => i % Math.ceil(o.length / 400) === 0) : o); }
function beam2(a, b, th) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * th / 2, ny = dx / l * th / 2; return [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]; }

// ---------- raster (text + shapes) ----------
const FONTS = { "Lalezar": 400, "Cairo": 900, "Rubik": 800, "Reem Kufi": 700, "Changa": 800, "Lemonada": 700, "Archivo Black": 400, "Bungee": 400, "Pacifico": 400 };
let _cv = null;
function textGrid(text, font, size, res) {
  text = String(text || " ").trim() || " ";
  const lines = text.split("\n"), px = Math.max(4, size / res);
  if (typeof document === "undefined") { // node test stub: blocky letters
    const w = Math.round(lines.reduce((m, l) => Math.max(m, l.length), 1) * px * 0.6), h = Math.round(px * lines.length);
    const g = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = (x % Math.round(px * 0.6)) < px * 0.4 && (y % px) < px * 0.8 ? 1 : 0; return { g, w, h, res };
  }
  _cv = _cv || document.createElement("canvas"); const ctx = _cv.getContext("2d", { willReadFrequently: true });
  const f = `${FONTS[font] || (font === CUNE_FONT ? 400 : 700)} ${px}px "${font}", "Rubik", sans-serif`; ctx.font = f;
  const lh = px * 1.25, pad = Math.ceil(px * 0.6);
  const W = Math.ceil(Math.max(...lines.map(l => ctx.measureText(l).width)) + pad * 2), H = Math.ceil(lh * lines.length + pad * 2);
  _cv.width = W; _cv.height = H; ctx.clearRect(0, 0, W, H); ctx.font = f; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  lines.forEach((l, i) => { ctx.direction = /[֐-ۿݐ-ݿﭐ-﻿]/.test(l) ? "rtl" : "ltr"; ctx.fillText(l, W / 2, pad + lh * (i + 0.5)); });
  const d = ctx.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 110) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { g: new Uint8Array(1), w: 1, h: 1, res };
  const w = x1 - x0 + 1, h = y1 - y0 + 1, g = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = d[((y + y0) * W + x + x0) * 4 + 3] > 110 ? 1 : 0;
  return { g, w, h, res };
}
function fitText(text, font, size, res, maxW, maxH) {
  let G = textGrid(text, font, size, res);
  const s = Math.min(1, maxW / (G.w * res), maxH / (G.h * res));
  if (s < 0.999) G = textGrid(text, font, size * s * 0.97, res);
  return G;
}
function dilate(G, r) {
  const w = G.w + 2 * r, h = G.h + 2 * r, g = new Uint8Array(w * h), offs = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r) offs.push(dy * w + dx);
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    if (!G.g[y * G.w + x]) continue;
    const edge = x === 0 || y === 0 || x === G.w - 1 || y === G.h - 1 || !G.g[y * G.w + x - 1] || !G.g[y * G.w + x + 1] || !G.g[(y - 1) * G.w + x] || !G.g[(y + 1) * G.w + x];
    const c = (y + r) * w + x + r;
    if (edge) for (const o of offs) g[c + o] = 1; else g[c] = 1;
  }
  return { g, w, h, res: G.res };
}
function shapeGrid(inside, x0, y0, x1, y1, res) {
  const w = Math.ceil((x1 - x0) / res), h = Math.ceil((y1 - y0) / res), g = new Uint8Array(w * h);
  for (let r = 0; r < h; r++) { const y = y1 - (r + 0.5) * res; for (let c = 0; c < w; c++) g[r * w + c] = inside(x0 + (c + 0.5) * res, y) ? 1 : 0; }
  return { g, w, h, res, ox: x0, oy: y1 - h * res };
}
function gridBoxes(P, G, ox, oy, z0, z1, mirror = false) {
  const { g, w, h, res } = G; let act = new Map();
  const emit = (s, e, r0, r1) => { let xa = ox + s * res, xb = ox + e * res; if (mirror) { const W = w * res; [xa, xb] = [ox + W - (xb - ox), ox + W - (xa - ox)]; } box(P, xa, oy + (h - r1) * res, z0, xb, oy + (h - r0) * res, z1); };
  for (let r = 0; r <= h; r++) {
    const nxt = new Map();
    if (r < h) { let c = 0; while (c < w) { if (g[r * w + c]) { const s = c; while (c < w && g[r * w + c]) c++; const k = s + "," + c; nxt.set(k, act.has(k) ? act.get(k) : r); } else c++; } }
    for (const [k, r0] of act) if (!nxt.has(k) || nxt.get(k) !== r0) { const [s, e] = k.split(",").map(Number); emit(s, e, r0, r); }
    act = nxt;
  }
}
const gw = G => G.w * G.res, gh = G => G.h * G.res;
const centered = (P, G, cx, cy, z0, z1, mirror) => gridBoxes(P, G, cx - gw(G) / 2, cy - gh(G) / 2, z0, z1, mirror);
function ringAt(P, cx, cy, ro, ri, z0, z1) { band(P, circle(ro, 48, cx, cy), circle(ri, 48, cx, cy), z0, z1); }
function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function inRRect(x, y, w, h, r) { const dx = Math.abs(x) - (w / 2 - r), dy = Math.abs(y) - (h / 2 - r); if (dx > r || dy > r) return false; if (dx > 0 && dy > 0) return dx * dx + dy * dy <= r * r; return Math.abs(x) <= w / 2 && Math.abs(y) <= h / 2; }
function edgePoint(G, ox, oy, side) { // where to hang a key ring on a raster outline
  const { g, w, h, res } = G;
  if (side === "Top") { for (let r = 0; r < h; r++) { const cols = []; for (let c = 0; c < w; c++) if (g[r * w + c]) cols.push(c); if (cols.length) { const c = cols[Math.floor(cols.length / 2)]; return [ox + (c + 0.5) * res, oy + (h - r) * res]; } } }
  const order = side === "Right" ? [...Array(w).keys()].reverse() : [...Array(w).keys()];
  for (const c of order) { const rows = []; for (let r = 0; r < h; r++) if (g[r * w + c]) rows.push(r); if (rows.length > 2) { const r = rows[Math.floor(rows.length / 2)]; return [ox + (c + (side === "Right" ? 1 : 0)) * res, oy + (h - r - 0.5) * res]; } }
  return [ox, oy + h * res / 2];
}
function addRing(P, pt, side, ro, ri, z1) {
  const ov = Math.max(1.2, (ro - ri) * 0.9), [x, y] = pt;
  const c = side === "Left" ? [x - ro + ov, y] : side === "Right" ? [x + ro - ov, y] : [x, y + ro - ov];
  ringAt(P, c[0], c[1], ro, ri, 0, z1);
}


// ---------- cuneiform (Akkadian syllabary) name writer ----------
const CUNE_FONT = "Noto Sans Cuneiform";
const CSIGN = { a: 0x12000, e: 0x1208a, i: 0x1213f, u: 0x1230b,
  ba: 0x12040, bi: 0x12049, bu: 0x1204d, da: 0x12055, di: 0x12072, du: 0x1207a, ga: 0x120b5, gi: 0x12100, gu: 0x12116,
  "ḫa": 0x12129, "ḫi": 0x1212d, "ḫu": 0x12137, ka: 0x12157, ki: 0x121a0, ku: 0x121aa, la: 0x121b7, li: 0x121f7, lu: 0x121fb,
  ma: 0x12220, mi: 0x1222a, mu: 0x1222c, na: 0x1223e, ni: 0x1224c, nu: 0x12261, pa: 0x1227a, pi: 0x1227f, pu: 0x1204d,
  qa: 0x122e1, qi: 0x121a0, qu: 0x121aa, ra: 0x1228f, ri: 0x12291, ru: 0x12292, sa: 0x12293, si: 0x122db, su: 0x122e2,
  "ṣa": 0x1235d, "ṣi": 0x12363, "ṣu": 0x1236a, "ša": 0x122ad, "ši": 0x12146, "šu": 0x122d7, ta: 0x122eb, ti: 0x122fe, tu: 0x12305,
  "ṭa": 0x12055, "ṭi": 0x12072, "ṭu": 0x1207a, wa: 0x1227f, wi: 0x1227f, wu: 0x1227f, za: 0x1235d, zi: 0x12363, zu: 0x1236a, ya: 0x12140,
  ab: 0x1200a, ib: 0x12141, ub: 0x12312, ap: 0x1200a, ip: 0x12141, up: 0x12312, ad: 0x1201c, id: 0x12009, ud: 0x12313,
  at: 0x1201c, it: 0x12009, ut: 0x12313, "aṭ": 0x1201c, "iṭ": 0x12009, "uṭ": 0x12313, ag: 0x1201d, ig: 0x12145, ug: 0x1228c,
  ak: 0x1201d, ik: 0x12145, uk: 0x1228c, aq: 0x1201d, iq: 0x12145, uq: 0x1228c, "aḫ": 0x12134, "iḫ": 0x12134, "uḫ": 0x12134,
  al: 0x12020, il: 0x1214b, ul: 0x1230c, am: 0x12120, im: 0x1214e, um: 0x1231d, an: 0x1202d, in: 0x12154, un: 0x12326,
  ar: 0x12148, ir: 0x12155, ur: 0x12328, "aš": 0x12038, "iš": 0x12156, "uš": 0x12351, as: 0x1228d, az: 0x1228d, "aṣ": 0x1228d,
  is: 0x12156, iz: 0x12156, "iṣ": 0x12156, us: 0x12351, uz: 0x12351, "uṣ": 0x12351 };
const CDET = { "Man 𒁹": 0x12079, "Woman 𒊩": 0x122a9 };
const AR_NAMES = { "محمد": "muḫammad", "احمد": "aḫmad", "محمود": "maḫmud", "مصطفي": "muṣṭapa", "علي": "ali", "حسن": "ḫasan", "حسين": "ḫusayn", "عباس": "abbas",
  "جعفر": "gapar", "كاظم": "kazim", "رضا": "riḍa", "مهدي": "maḫdi", "ابراهيم": "ibraḫim", "اسماعيل": "ismail", "يوسف": "yusup", "موسي": "musa", "عيسي": "isa",
  "عمر": "umar", "عثمان": "usman", "خالد": "ḫalid", "سعد": "sad", "سعيد": "said", "كريم": "karim", "امير": "amir", "نزار": "nizar", "زيد": "zayd", "حيدر": "ḫaydar",
  "مرتضي": "murtada", "منتظر": "muntazar", "سجاد": "saggad", "باقر": "baqir", "صادق": "ṣadiq", "عبدالله": "abdullaḫ", "عبدالرحمن": "abdurraḫman",
  "عبدالكريم": "abdulkarim", "ياسين": "yasin", "طه": "ṭaḫa", "نور": "nur", "فاطمه": "paṭima", "زينب": "zaynab", "مريم": "maryam", "ساره": "sara",
  "رقيه": "ruqayya", "زهراء": "zaḫra", "الزهراء": "zaḫra", "ايمان": "iman", "هدي": "ḫuda", "رحمه": "raḫma", "ليلي": "layla", "سلمي": "salma", "نرجس": "nargis",
  "سندباد": "sindibad", "بغداد": "bagdad", "بابل": "babil", "اشور": "aššur", "سومر": "šumir", "اكد": "akkad", "عشتار": "ištar", "جلجامش": "gilgameš",
  "يونس": "yunus", "داود": "dawud", "سليمان": "sulayman", "يحيي": "yaḫya", "زكريا": "zakariya", "مالك": "malik", "ادم": "adam", "حمزه": "ḫamza", "بلال": "bilal",
  "مسلم": "muslim", "قاسم": "qasim", "هاشم": "ḫašim", "صالح": "ṣaliḫ", "رانيا": "ranya", "دينا": "dina", "مني": "muna", "اسراء": "isra", "ضحي": "duḫa" };
const AR_MAP = { "ب": "b", "ت": "t", "ث": "s", "ج": "g", "ح": "ḫ", "خ": "ḫ", "د": "d", "ذ": "z", "ر": "r", "ز": "z", "س": "s", "ش": "š", "ص": "ṣ", "ض": "d", "ط": "ṭ", "ظ": "z",
  "ع": "'", "غ": "g", "ف": "p", "ق": "q", "ك": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "ه": "ḫ", "پ": "p", "چ": "š", "ڤ": "w" };
const arNorm = w => w.replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
function arPhon(word) {
  const w = arNorm(word);
  if (AR_NAMES[w]) return latPhon(AR_NAMES[w], false);
  let chars = [...word.replace(/إ/g, "\u0627\u0650").replace(/[أآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\u0640/g, "")];
  const T = [];
  if (w.length > 3 && chars[0] === "ا" && chars[1] === "ل") { T.push({ v: "a" }, { c: "l", keep: 1 }); chars = chars.slice(2); }
  const hk = c => /[\u064B-\u065F\u0670]/.test(c);
  chars.forEach((ch, k) => {
    const prev = T[T.length - 1], nxt = chars.slice(k + 1).find(c => !hk(c)), last = !chars.slice(k + 1).some(c => !hk(c));
    if (ch === "\u064E" || ch === "\u064F" || ch === "\u0650") { if (prev && prev.c) T.push({ v: ch === "\u064E" ? "a" : ch === "\u064F" ? "u" : "i" }); return; }
    if (ch === "\u0652") { if (prev) prev.keep = 1; return; }
    if (ch === "\u0651") { if (prev && prev.c) { prev.keep = 1; T.push({ c: prev.c }); } return; }
    if (hk(ch)) return;
    if (ch === "ا") { if (!(prev && prev.v)) T.push({ v: "a" }); return; }
    if (ch === "ه" && last && T.length > 1) { if (!(prev && prev.v)) T.push({ v: "a" }); return; }
    if (ch === "و") { T.push(!prev || prev.v || nxt === "ا" || nxt === "و" || (last && prev.v) ? { c: "w" } : { v: "u" }); return; }
    if (ch === "ي") { T.push(!prev || prev.v || nxt === "ا" || nxt === "ي" ? { c: "y" } : { v: "i" }); return; }
    if (ch === "ء" || ch === "ئ" || ch === "ؤ") { if (!(prev && prev.v)) T.push({ v: ch === "ؤ" ? "u" : ch === "ئ" ? "i" : "a" }); return; }
    if (AR_MAP[ch]) T.push({ c: AR_MAP[ch] });
  });
  const O = [];  // Arabic script omits short vowels: default to "a" between two consonants
  T.forEach((t, j) => { O.push(t); const n = T[j + 1]; if (t.c && n && n.c && !t.keep && n.c !== t.c) O.push({ v: "a" }); });
  return O;
}
function latPhon(s, english = true) {
  let w = String(s).toLowerCase().normalize("NFC").replace(/[-'’ʾʿ.]/g, m => m === "'" || m === "ʿ" || m === "ʾ" ? "'" : "");
  w = w.replace(/[āâ]/g, "a").replace(/[īî]/g, "i").replace(/[ūû]/g, "u").replace(/[ēê]/g, "e").replace(/ḥ|ẖ/g, "ḫ").replace(/ḍ|ḏ/g, "d").replace(/ẓ/g, "z").replace(/ṯ/g, "s").replace(/ġ/g, "g");
  if (english) {
    if (w.length > 3 && /[aeiouy].*[^aeiouy]e$/.test(w) && !/(ee|ie|ue)$/.test(w)) w = w.slice(0, -1);
    w = w.replace(/sch/g, "š").replace(/sh/g, "š").replace(/kh/g, "ḫ").replace(/gh/g, "g").replace(/th/g, "t").replace(/ph/g, "p").replace(/ch/g, "š").replace(/ck/g, "k").replace(/qu/g, "kw")
      .replace(/ee|ea|ie/g, "i").replace(/oo|ou/g, "u").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/x/g, "ks").replace(/j/g, "g").replace(/f/g, "p").replace(/v/g, "w")
      .replace(/([aeiou])h(?![aeiou])/g, "$1").replace(/h/g, "ḫ");
  } else w = w.replace(/sh/g, "š").replace(/kh/g, "ḫ").replace(/h/g, "ḫ").replace(/j/g, "g").replace(/f/g, "p").replace(/v/g, "w").replace(/c/g, "k").replace(/x/g, "ks");
  const T = [], ch = [...w];
  ch.forEach((c, j) => {
    const n = ch[j + 1], p = T[T.length - 1];
    if ("aeiou".includes(c)) { const v = c === "o" ? "u" : c === "e" ? "i" : c; if (!(p && p.v === v)) T.push({ v }); }
    else if (c === "y") { if (n && "aeiou".includes(n)) T.push({ c: "y" }); else if (!(p && p.v === "i")) T.push({ v: "i" }); }
    else if (c === "w") T.push(n && "aeiou".includes(n) ? { c: "w" } : { v: "u" });
    else if ("bdgḫklmnpqrsṣštṭz'".includes(c)) T.push({ c });
  });
  return T;
}
function spellWord(T) {
  // split into syllables: onset C + V + coda C; leftover consonants get an echo vowel
  const S = [], vi = T.map((t, i) => t.v ? i : -1).filter(i => i >= 0);
  if (!vi.length) return T.filter(t => t.c && t.c !== "'").map(t => cuneSyl(t.c, "a")).flat();
  const out = [];
  vi.forEach((v, n) => {
    const prevV = n ? vi[n - 1] : -1, cons = T.slice(prevV + 1, v).map(t => t.c);
    let lead = cons;
    if (n > 0 && cons.length >= 2) { S[S.length - 1].coda = cons[0]; lead = cons.slice(1); }
    const onset = lead.length ? lead[lead.length - 1] : null;
    lead.slice(0, -1).forEach(c => S.push({ orphan: c }));
    S.push({ on: onset, v: T[v].v });
  });
  const tail = T.slice(vi[vi.length - 1] + 1).map(t => t.c);
  if (tail.length) { S[S.length - 1].coda = tail[0]; tail.slice(1).forEach(c => S.push({ orphan: c })); }
  S.forEach((s, i) => {
    if (s.orphan) { if (s.orphan === "'") return; const nb = S.slice(i + 1).find(x => x.v) || [...S.slice(0, i)].reverse().find(x => x.v); out.push(...[].concat(cuneSyl(s.orphan, nb ? nb.v : "a"))); return; }
    const v = s.v === "e" ? "i" : s.v === "o" ? "u" : s.v, hasCoda = s.coda && s.coda !== "'", onset = s.on && s.on !== "'";
    if (onset) out.push(...[].concat(cuneSyl(s.on, v)));
    else if (!hasCoda || "yw".includes(s.coda)) out.push(v);
    if (hasCoda) out.push(s.coda === "y" ? "i" : s.coda === "w" ? "u" : v + s.coda);
  });
  return out;
}
function cuneSyl(c, v) { return c === "y" ? (v === "a" ? "ya" : v === "u" ? ["i", "u"] : "i") : c + v; }
function cuneify(p) {
  const rd = String(p.reading || "").trim(), src = rd || String(p.text || "").trim();
  const whole = arNorm(src.replace(/\s+/g, "")), words = !rd && AR_NAMES[whole] ? [whole] : src.split(/\s+/).filter(Boolean), sylls = [];
  for (const w of words) { const T = rd ? latPhon(w, false) : /[؀-ۿ]/.test(w) ? arPhon(w) : latPhon(w, true); const s = spellWord(T); if (s.length) sylls.push(s); }
  const det = CDET[p.det];
  const glyphs = (det ? String.fromCodePoint(det) : "") + sylls.map(s => s.map(x => CSIGN[x] ? String.fromCodePoint(CSIGN[x]) : "").join("")).join(" ");
  return { reading: (det ? (p.det.startsWith("Man") ? "ᵐ" : "ᶠ") : "") + sylls.map(s => s.join("-")).join(" "), glyphs: glyphs.trim() };
}


const ITEM = { colors: [["Tablet", "#222222"], ["Signs", "#f5d21c"]],
  build(p, M) {
    const B = M.P(0), C = M.P(1), r = cuneify(p), res = 0.2, plaque = p.layout === "Plaque", hw = plaque && p.holes ? 11 : 0;
    // fixed plate sizes (mm): door/wall plaque and desk stand face (111 mm face at 65° = ~10 cm tall); writing is scaled to fill the plate
    const PLATE = { "Plaque": [200, 100], "Desk stand": [200, 111] }, FIX = p.plate || PLATE[p.layout] || PLATE["Desk stand"];
    const mk = (cs, ns, maxW) => {
      let Gc = textGrid(r.glyphs || "𒀀", CUNE_FONT, cs, res);
      if (gw(Gc) > maxW) Gc = textGrid(r.glyphs || "𒀀", CUNE_FONT, cs * maxW / gw(Gc) * 0.97, res);
      if (p.bold > 0) Gc = dilate(Gc, Math.max(1, Math.round(p.bold * cs / 16)));
      const ls = [Gc];
      if (p.under.startsWith("Name") && String(p.text).trim()) ls.push(fitText(p.text, p.font, ns, res, maxW, ns * 6.7));
      if (p.under.endsWith("eading") && r.reading) ls.push(fitText(r.reading, "Rubik", ns * 0.75, res, maxW, ns * 4.4));
      const gp = Math.max(2.5, ns * 0.45);
      return { ls, gp, H: ls.reduce((a, g) => a + gh(g), 0) + gp * (ls.length - 1) };
    };
    const pad = Math.min(p.pad, FIX[1] * 0.16), aw = FIX[0] - 2 * pad - 2 * hw, ah = FIX[1] - 2 * pad;
    let T = mk(p.csize, p.nsize, aw);
    for (let k = 0; k < 2; k++) { // two passes: fit the writing to the fixed plate (grow or shrink)
      const cw = Math.max(...T.ls.map(gw)), f = Math.min(aw / cw, ah / T.H, 4) * 0.97;
      if (Math.abs(f - 1) < 0.03) break;
      const cs = T.cs || p.csize; T = mk(cs * f, cs * f * p.nsize / p.csize, aw); T.cs = cs * f; T.ns = cs * f * p.nsize / p.csize;
    }
    if (T.ls.length > 1) for (let k = 0; k < 2; k++) { // long names: give the spare height to the Arabic/English name line
      const spare = ah - T.H, nh = gh(T.ls[1]), cs = T.cs || p.csize, ns = T.ns || cs * p.nsize / p.csize;
      if (spare < 1.5 || nh < 1) break;
      const ns2 = Math.min(ns * (nh + spare * 0.9) / nh, Math.max(ns, cs * 0.8), ah * 0.4);
      if (ns2 < ns * 1.05) break;
      const T2 = mk(cs, ns2, aw); if (T2.H > ah) break; T2.cs = cs; T2.ns = ns2; T = T2;
    }
    const lines = T.ls, gap = T.gp, Hc = T.H, W = FIX[0], L = FIX[1];
    const R = Math.min(6, L / 4);
    const lay = (z0, z1) => {
      let y = Hc / 2; for (const g of lines) { centered(C, g, 0, y - gh(g) / 2, z0, z1); y -= gh(g) + gap; }
      if (p.border) { const b = Math.min(3.5, pad * 0.35), bw = 1.6, r0 = Math.max(1, R - b); band(C, rrect(W - 2 * b, L - 2 * b, r0), rrect(W - 2 * b - 2 * bw, L - 2 * b - 2 * bw, Math.max(0.5, r0 - bw)), z0, z1); }
    };
    if (plaque) {
      const t = p.thick;
      if (hw) { const hs = [[-W / 2 + pad * 0.5 + hw * 0.6, 0], [W / 2 - pad * 0.5 - hw * 0.6, 0]]; const G0 = shapeGrid((x, y) => inRRect(x, y, W, L, R) && !hs.some(h => Math.hypot(x - h[0], y - h[1]) < 2.4), -W / 2, -L / 2, W / 2, L / 2, 0.25); gridBoxes(B, G0, G0.ox, G0.oy, 0, t); }
      else prism(B, rrect(W, L, R), 0, t);
      lay(t - 0.01, t + p.relief);
    } else {
      const a = p.angle * D2R, H = L * Math.sin(a), f = L * Math.cos(a), Dp = Math.max(f + 14, H * 0.7, 30);
      withXF(alongX, () => prism(B, [[0, 0], [Dp, 0], [Dp, 3], [f + 4, H], [f, H]], -W / 2, W / 2));
      const u = [0, f / L, H / L], nn = [0, -H / L, f / L];
      withXF(q => [q[0], (q[1] + L / 2) * u[1] + q[2] * nn[1], (q[1] + L / 2) * u[2] + q[2] * nn[2]], () => lay(-0.05, p.relief));
    }
  } };
function runBuild(item, params, img) {
  const parts = item.colors.map(([n, c]) => ({ name: n, color: c, t: [] }));
  const M = { P: i => parts[i], img };
  item.build(params, M);
  const all = parts.filter(p => p.t.length);
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const p of all) for (let i = 0; i < p.t.length; i += 3) for (let k = 0; k < 3; k++) { const v = p.t[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
  const sh = [-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]];
  for (const p of all) { const a = new Float32Array(p.t.length); for (let i = 0; i < a.length; i++) a[i] = p.t[i] + sh[i % 3]; p.t = a; let v = 0; for (let i = 0; i < a.length; i += 9) v += (a[i] * (a[i + 4] * a[i + 8] - a[i + 5] * a[i + 7]) - a[i + 1] * (a[i + 3] * a[i + 8] - a[i + 5] * a[i + 6]) + a[i + 2] * (a[i + 3] * a[i + 7] - a[i + 4] * a[i + 6])) / 6; p.vol = v; }
  return { parts: all, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]] };
}

const off = typeof document !== "undefined" ? document.createElement("canvas") : null;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function drawModel(canvas, mdl, c, o = {}) {
  const ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height; ctx.clearRect(0, 0, W, H);
  if (o.bg) { const g = ctx.createRadialGradient(W / 2, H * 0.2, 10, W / 2, H * 0.3, W); g.addColorStop(0, "#2b2f35"); g.addColorStop(1, "#121417"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (!mdl) return;
  const tris = mdl.parts.reduce((a, p) => a + p.t.length / 9, 0), q = o.fast && tris > 60000 ? 0.5 : 1, skip = o.fast && tris > 400000 ? Math.ceil(tris / 400000) : 1;
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), ce = Math.cos(c.pitch), se = Math.sin(c.pitch), sz = mdl.size, tz = sz[2] / 2;
  const s = Math.min(W, H) * 0.78 / (Math.hypot(...sz) || 1) * c.zoom;
  const P = (x, y, z, k = 1) => { z -= tz; const x1 = x * cy - y * sy, y1 = x * sy + y * cy; return [(W / 2 + s * x1) * k, (H * 0.55 - s * (z * ce + y1 * se)) * k, y1 * ce - z * se]; };
  if (o.bed) {
    const bx = o.bed[0] / 2, by = o.bed[1] / 2, dpr = o.dpr || 1;
    ctx.beginPath(); [[-bx, -by], [bx, -by], [bx, by], [-bx, by]].forEach(([x, y], i) => { const p = P(x, y, 0); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath();
    ctx.fillStyle = "#24272c"; ctx.fill(); ctx.strokeStyle = "#f08a1c55"; ctx.lineWidth = 1.5 * dpr; ctx.stroke();
    ctx.strokeStyle = "#ffffff12"; ctx.lineWidth = dpr; ctx.beginPath();
    for (let v = -Math.floor(bx / 20) * 20; v <= bx; v += 20) { const a = P(v, -by, 0), b = P(v, by, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    for (let v = -Math.floor(by / 20) * 20; v <= by; v += 20) { const a = P(-bx, v, 0), b = P(bx, v, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
  }
  const w = Math.round(W * q), h = Math.round(H * q); off.width = w; off.height = h;
  const oc = off.getContext("2d"), img = oc.createImageData(w, h), buf = new Uint32Array(img.data.buffer), zb = new Float32Array(w * h).fill(1e9);
  const L = [-0.35, 0.6, -0.72], ll = Math.hypot(...L); L[0] /= ll; L[1] /= ll; L[2] /= ll;
  for (const part of mdl.parts) {
    const col0 = hex(part.color), a = part.t, step = 9 * skip;
    for (let i = 0; i < a.length; i += step) {
      const A = P(a[i], a[i + 1], a[i + 2], q), B = P(a[i + 3], a[i + 4], a[i + 5], q), C = P(a[i + 6], a[i + 7], a[i + 8], q);
      const ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(ar) < 1e-9) continue;
      const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const n1 = nx * cy - ny * sy, n2 = nx * sy + ny * cy, nu = nz * ce + n2 * se, nd = n2 * ce - nz * se;
      let d = n1 * L[0] + nu * L[1] + nd * L[2]; if (nd > 0) d = -d;
      const k = 0.34 + 0.66 * Math.max(0, d), col = (255 << 24) | (Math.min(255, col0[2] * k) << 16) | (Math.min(255, col0[1] * k) << 8) | Math.min(255, col0[0] * k);
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / ar, w1 = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / ar, w2 = 1 - w0 - w1;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const z = w0 * A[2] + w1 * B[2] + w2 * C[2], oo = y * w + x; if (z < zb[oo]) { zb[oo] = z; buf[oo] = col; }
      }
    }
  }
  oc.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, W, H);
}

// print weight estimate: outer shell (walls/top/bottom) solid + infill inside
function stats(m, o = {}) {
  const shell = o.shell ?? 0.8, infill = (o.infill ?? 15) / 100, dens = o.density ?? 1.24;
  return m.parts.map(p => {
    let A = 0; const a = p.t;
    for (let i = 0; i < a.length; i += 9) { const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2]; A += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; }
    const V = Math.abs(p.vol), sh = Math.min(V, A * shell);
    return { name: p.name, grams: (sh + (V - sh) * infill) / 1000 * dens };
  });
}
async function fonts(p) {
  if (typeof document === "undefined" || !document.fonts) return;
  try { await Promise.all([document.fonts.load(`400 40px "${CUNE_FONT}"`, cuneify(p).glyphs || "\u{12000}"), document.fonts.load(`400 40px "Lalezar"`, String(p.text || "") + "ابت")]); } catch (e) { }
}
// ---------- print files (same as Sindbad3D Studio export) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = d => { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const xesc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
function zip(files) {
  const te = new TextEncoder(), chunks = [], cen = []; let off = 0;
  for (const [name, raw] of files) {
    const d = typeof raw === "string" ? te.encode(raw) : raw, nm = te.encode(name), c = crc32(d), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
    chunks.push(new Uint8Array(h.buffer), nm, d);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint32(16, c, true); ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    cen.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + d.length;
  }
  const cs = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  const allc = [...chunks, ...cen, new Uint8Array(e.buffer)], out = new Uint8Array(allc.reduce((a, b) => a + b.length, 0)); let p = 0; for (const c of allc) { out.set(c, p); p += c.length; } return out;
}
function stl(parts) {
  const n = parts.reduce((a, p) => a + p.t.length / 9, 0), b = new ArrayBuffer(84 + 50 * n), v = new DataView(b); let o = 84;
  new TextEncoder().encodeInto("Sindbad3D", new Uint8Array(b, 0, 80)); v.setUint32(80, n, true);
  for (const p of parts) { const a = p.t; for (let i = 0; i < a.length; i += 9) { const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; v.setFloat32(o, nx / l, true); v.setFloat32(o + 4, ny / l, true); v.setFloat32(o + 8, nz / l, true); o += 12; for (let k = 0; k < 9; k++) { v.setFloat32(o, a[i + k], true); o += 4; } o += 2; } }
  return new Uint8Array(b);
}
function threemf(parts, title) {
  // 3MF in the Bambu/Orca layout (also read by Creality Print): one object made of parts, and
  // Metadata/model_settings.config gives each part its own filament (extruder 1, 2, …)
  const objs = [], comps = [], cfg = [], asm = parts.length + 2;
  parts.forEach((p, idx) => {
    const map = new Map(), vs = [], ts = [], a = p.t;
    const vid = i => { const k = a[i].toFixed(4) + " " + a[i + 1].toFixed(4) + " " + a[i + 2].toFixed(4); let id = map.get(k); if (id === undefined) { id = vs.length; map.set(k, id); vs.push(`<vertex x="${a[i].toFixed(4)}" y="${a[i + 1].toFixed(4)}" z="${a[i + 2].toFixed(4)}"/>`); } return id; };
    for (let i = 0; i < a.length; i += 9) { const x = vid(i), y = vid(i + 3), z = vid(i + 6); if (x !== y && y !== z && x !== z) ts.push(`<triangle v1="${x}" v2="${y}" v3="${z}"/>`); }
    objs.push(`<object id="${idx + 2}" name="${xesc(p.name)}" type="model" pid="1" pindex="${idx}"><mesh><vertices>${vs.join("")}</vertices><triangles>${ts.join("")}</triangles></mesh></object>`);
    comps.push(`<component objectid="${idx + 2}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`);
    cfg.push(`<part id="${idx + 2}" subtype="normal_part"><metadata key="name" value="${xesc(p.name)}"/><metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/><metadata key="extruder" value="${idx + 1}"/></part>`);
  });
  const mats = parts.map(p => `<base name="${xesc(p.name)}" displaycolor="${p.color.toUpperCase()}FF"/>`).join("");
  const mdl = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021"><metadata name="Application">BambuStudio-01.09.00.00</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">${xesc(title)}</metadata><metadata name="Designer">Sindbad3D</metadata><resources><basematerials id="1">${mats}</basematerials>${objs.join("")}<object id="${asm}" name="${xesc(title)}" type="model"><components>${comps.join("")}</components></object></resources><build><item objectid="${asm}" transform="1 0 0 0 1 0 0 0 1 128 128 0" printable="1"/></build></model>`;
  const conf = `<?xml version="1.0" encoding="UTF-8"?><config><object id="${asm}"><metadata key="name" value="${xesc(title)}"/><metadata key="extruder" value="1"/>${cfg.join("")}</object></config>`;
  return zip([["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/></Types>'], ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'], ["3D/3dmodel.model", mdl], ["Metadata/model_settings.config", conf]]);
}
// design code: everything needed to rebuild a customer's plate exactly
const DEF = { text: "", reading: "", det: "Man \u{12079}", layout: "Desk stand", under: "Name", font: "Lalezar", csize: 16, bold: 1, nsize: 9, pad: 9, angle: 65, thick: 3, relief: 1.2, border: true, holes: false };
const b64u = u8 => { let s = ""; u8.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
function toCode(o) { return "CZ1:" + b64u(new TextEncoder().encode(JSON.stringify(o))); }
function fromCode(code) {
  const m = String(code).match(/CZ1:([A-Za-z0-9_-]+)/); if (!m) throw new Error("bad code");
  const b = m[1].replace(/-/g, "+").replace(/_/g, "/"), bin = atob(b + "===".slice((b.length + 3) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
}
function params(o) { const cs = +o.csize || 16; return { ...DEF, text: String(o.text || ""), reading: String(o.reading || ""), det: o.det || DEF.det, layout: o.layout || DEF.layout, under: o.under || DEF.under, csize: cs, nsize: cs * 0.56, bold: cs >= 16 ? 1 : 0 }; }
async function files(o) {
  const p = params(o); await fonts(p);
  const m = runBuild(ITEM, p), cols = [o.c1 || "#222222", o.c2 || "#f5d21c"];
  m.parts.forEach((q, i) => { q.color = /^#[0-9a-f]{6}$/i.test(cols[i]) ? cols[i] : q.color; q.name = (i ? "Signs" : "Tablet"); });
  const r = cuneify(p), safe = (r.reading.replace(/^[ᵐᶠ]/, "") || "name").normalize("NFKD").replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "name", base = "cuneiform_" + safe, s = m.size;
  const out = [[base + ".3mf", threemf(m.parts, "Sindbad3D cuneiform " + safe)], [base + "_all-parts.stl", stl(m.parts)]];
  m.parts.forEach(q => out.push([`${base}_${q.name.toLowerCase()}.stl`, stl([q])]));
  out.push(["README.txt", `Sindbad3D — cuneiform name plate\nName: ${p.text}\nReading: ${r.reading}\nSigns: ${r.glyphs}\nLayout: ${p.layout} · sign height ${p.csize} mm · name under: ${p.under}\nColours: Tablet ${o.n1 || ""} ${cols[0]} · Signs ${o.n2 || ""} ${cols[1]}\nSize: ${s.map(v => v.toFixed(1)).join(" x ")} mm\n\n${base}.3mf: Tablet is set to filament 1 and Signs to filament 2 (Creality Print / Orca / Bambu).\nLoad ${o.n1 || "the tablet colour"} in slot 1 and ${o.n2 || "the signs colour"} in slot 2, or change the part's filament in the slicer.\nDesign code: ${toCode(o)}\n`]);
  return { name: base + ".zip", data: zip(out), size: s };
}
// shared low-level helpers for other in-browser product engines (e.g. plate.js)
const lib = { runBuild, gridBoxes, box, prism, band, circle, rrect, drawModel, stats, zip, stl, threemf };
const api = { lib, cuneify, fonts, stats, draw: drawModel, toCode, fromCode, params, files, build: (p, colors) => { const m = runBuild(ITEM, p); m.parts.forEach((q, i) => q.color = colors[i] || q.color); return m; },
  defaults: { text: "", reading: "", det: "Man \u{12079}", layout: "Desk stand", under: "Name", font: "Lalezar", csize: 16, bold: 1, nsize: 9, pad: 9, angle: 65, thick: 3, relief: 1.2, border: true, holes: false } };
if (typeof window !== "undefined") window.Cune = api;
if (typeof module !== "undefined") module.exports = api;
})();
