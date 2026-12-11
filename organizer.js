/* Sindbad3D — parametric organizer (box / drawer / tray) engine + shop customiser.
   Original Sindbad3D design. Builds a watertight body (floor + walls) plus divider boxes,
   previews it with Cune.draw and exports 3MF/STL with the shared helpers in cuneiform.js (Cune.lib). */
(function () {
"use strict";
const EN = () => typeof document !== "undefined" && document.documentElement.lang === "en";
const T = (ar, en) => EN() ? en : ar;
const TYPES = [["box", "صندوق", "Box"], ["drawer", "درج بمقبض", "Drawer with pull"], ["tray", "صينية", "Tray"]];
const PRESET = { box: { h: 50, handle: 0, rad: 6 }, drawer: { h: 60, handle: 1, rad: 4 }, tray: { h: 22, handle: 0, rad: 10 } };
const LIM = { w: [40, 250], d: [40, 250], h: [15, 150], rows: [1, 10], cols: [1, 10], wall: [1.2, 3], rad: [0, 20], divH: [30, 100] };
const WALLS = [1.2, 1.6, 2, 2.4];
const BED = [250, 250, 290];   // Creality Hi build volume with a small margin
const MIN_CELL = 12;           // smallest compartment side in mm
const defaults = { type: "box", w: 120, d: 80, h: 50, rows: 2, cols: 3, wall: 1.6, rad: 6, divH: 100, handle: 0, c1: "أبيض", c2: "أبيض" };
const num = (v, a, b, f) => { v = +v; if (!isFinite(v)) v = f; return Math.min(b, Math.max(a, v)); };
const DT = wall => Math.max(1.2, Math.min(1.6, wall));    // divider thickness
const FLOOR = wall => Math.max(1.2, Math.min(2, wall));    // floor thickness

function clean(p0) {
  const o = { ...defaults, ...(p0 || {}) };
  o.type = TYPES.some(t => t[0] === o.type) ? o.type : "box";
  o.w = Math.round(num(o.w, ...LIM.w, 120)); o.d = Math.round(num(o.d, ...LIM.d, 80)); o.h = Math.round(num(o.h, ...LIM.h, 50));
  o.wall = WALLS.includes(+o.wall) ? +o.wall : 1.6;
  const dt = DT(o.wall), iw = o.w - 2 * o.wall, id = o.d - 2 * o.wall;
  const maxC = n => Math.max(1, Math.floor((n + dt) / (MIN_CELL + dt)));
  o.cols = Math.round(num(o.cols, 1, Math.min(LIM.cols[1], maxC(iw)), 1));
  o.rows = Math.round(num(o.rows, 1, Math.min(LIM.rows[1], maxC(id)), 1));
  o.divH = Math.round(num(o.divH, ...LIM.divH, 100) / 5) * 5;
  o.handle = +o.handle ? 1 : 0;
  if (o.handle && o.h < 20) o.handle = 0;
  // the inner corner must stay inside one compartment so dividers always meet a flat wall
  const cw = (iw - (o.cols - 1) * dt) / o.cols, cd = (id - (o.rows - 1) * dt) / o.rows;
  const rMax = Math.max(0, Math.min(LIM.rad[1], Math.min(o.w, o.d) / 2 - 2, (o.cols > 1 ? cw - 1 : 99) + o.wall, (o.rows > 1 ? cd - 1 : 99) + o.wall));
  o.rad = Math.round(num(o.rad, 0, rMax, 6));
  o.c1 = String(o.c1 || "أبيض"); o.c2 = String(o.c2 || o.c1);
  return o;
}
function cells(p) {
  const dt = DT(p.wall), iw = p.w - 2 * p.wall, id = p.d - 2 * p.wall;
  return { cw: (iw - (p.cols - 1) * dt) / p.cols, cd: (id - (p.rows - 1) * dt) / p.rows, dt, iw, id, fl: FLOOR(p.wall) };
}
function rr(w, h, r, seg) { // CCW rounded rectangle, always 4*(seg+1) points so outer/inner rings match
  r = Math.max(0, Math.min(r, w / 2, h / 2)); const o = [];
  const cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]];
  for (const [x, y, a] of cs) for (let k = 0; k <= seg; k++) { const t = (a + (seg ? 90 * k / seg : 45)) * Math.PI / 180; o.push([x + r * Math.cos(t), y + r * Math.sin(t)]); }
  return o;
}
// triangle with outward hint (same rule as cuneiform.js tri)
function tri(P, a, b, c, h) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  if ((uy * vz - uz * vy) * h[0] + (uz * vx - ux * vz) * h[1] + (ux * vy - uy * vx) * h[2] < 0) { const t = b; b = c; c = t; }
  P.t.push(...a, ...b, ...c);
}
const quad = (P, a, b, c, d, h) => { tri(P, a, b, c, h); tri(P, a, c, d, h); };
function fan(P, pts, z, up) { // convex rounded rect cap
  let cx = 0, cy = 0; pts.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7) continue; tri(P, [cx, cy, z], [a[0], a[1], z], [b[0], b[1], z], [0, 0, up]); }
}
function boxM(P, x0, y0, z0, x1, y1, z1) {
  const p = (x, y, z) => [x, y, z];
  quad(P, p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0), [0, 0, -1]);
  quad(P, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), [0, 0, 1]);
  quad(P, p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), [0, -1, 0]);
  quad(P, p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), [0, 1, 0]);
  quad(P, p(x0, y0, z0), p(x0, y1, z0), p(x0, y1, z1), p(x0, y0, z1), [-1, 0, 0]);
  quad(P, p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1), [1, 0, 0]);
}
// closed extrusion along X of a convex (y,z) profile, x0..x1
function prismX(P, prof, x0, x1) {
  let cy = 0, cz = 0; prof.forEach(q => { cy += q[0]; cz += q[1]; }); cy /= prof.length; cz /= prof.length;
  for (let i = 0; i < prof.length; i++) {
    const a = prof[i], b = prof[(i + 1) % prof.length];
    tri(P, [x0, cy, cz], [x0, a[0], a[1]], [x0, b[0], b[1]], [-1, 0, 0]);
    tri(P, [x1, cy, cz], [x1, a[0], a[1]], [x1, b[0], b[1]], [1, 0, 0]);
    const n = [0, (b[1] - a[1]), -(b[0] - a[0])], m = [0, (a[0] + b[0]) / 2 - cy, (a[1] + b[1]) / 2 - cz];
    if (n[1] * m[1] + n[2] * m[2] < 0) { n[1] = -n[1]; n[2] = -n[2]; }
    quad(P, [x0, a[0], a[1]], [x1, a[0], a[1]], [x1, b[0], b[1]], [x0, b[0], b[1]], n);
  }
}

function build(p0, hexes) {
  const p = clean(p0), { w, d, h, wall, rad } = p, c = cells(p), fl = c.fl, seg = rad > 0 ? 10 : 0;
  const body = { name: "Body", color: (hexes && hexes[0]) || "#f4f4f4", t: [] };
  const divs = { name: "Dividers", color: (hexes && hexes[1]) || body.color, t: [] };
  const O = rr(w, d, rad, seg), I = rr(c.iw, c.id, rad > 0 ? Math.max(0.4, rad - wall) : 0, seg);
  // body: one watertight shell — bottom, outer wall, rim, inner wall, floor top
  fan(body, O, 0, -1); fan(body, I, fl, 1);
  for (let i = 0; i < O.length; i++) {
    const j = (i + 1) % O.length, a = O[i], b = O[j], ai = I[i], bi = I[j];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-7) quad(body, [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], h], [a[0], a[1], h], [b[1] - a[1], a[0] - b[0], 0]);
    quad(body, [a[0], a[1], h], [b[0], b[1], h], [bi[0], bi[1], h], [ai[0], ai[1], h], [0, 0, 1]);
    if (Math.hypot(ai[0] - bi[0], ai[1] - bi[1]) > 1e-7) quad(body, [ai[0], ai[1], fl], [bi[0], bi[1], fl], [bi[0], bi[1], h], [ai[0], ai[1], h], [ai[1] - bi[1], bi[0] - ai[0], 0]);
  }
  // dividers: sink 0.3 mm into floor and walls so they fuse in any slicer
  const e = 0.3, top = fl + (h - fl) * p.divH / 100, x0 = -c.iw / 2, y0 = -c.id / 2;
  for (let k = 1; k < p.cols; k++) { const x = x0 + k * c.cw + (k - 1) * c.dt; boxM(divs, x, y0 - e, fl - e, x + c.dt, -y0 + e, top); }
  for (let k = 1; k < p.rows; k++) { const y = y0 + k * c.cd + (k - 1) * c.dt; boxM(divs, x0 - e, y, fl - e, -x0 + e, y + c.dt, top); }
  // drawer pull on the front (-Y): 45° underside, prints without supports
  if (p.handle) {
    const hh = Math.min(20, h * 0.55), pr = Math.min(11, hh * 0.6), hw = Math.min(70, Math.max(24, (w - 2 * rad) * 0.45)), yF = -d / 2;
    prismX(body, [[yF + wall * 0.8, h - hh], [yF + wall * 0.8, h], [yF - pr, h], [yF - pr, h - hh + pr]], -hw / 2, hw / 2);
  }
  const parts = [body]; if (divs.t.length) { if (p.c2 !== p.c1) parts.push(divs); else body.t.push(...divs.t); }
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const q of parts) {
    for (let i = 0; i < q.t.length; i++) { const v = q.t[i], k = i % 3; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
  }
  const sh = [-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]];
  for (const q of parts) { const a = new Float32Array(q.t.length); for (let i = 0; i < a.length; i++) a[i] = q.t[i] + sh[i % 3]; q.t = a; let v = 0; for (let i = 0; i < a.length; i += 9) v += (a[i] * (a[i + 4] * a[i + 8] - a[i + 5] * a[i + 7]) - a[i + 1] * (a[i + 3] * a[i + 8] - a[i + 5] * a[i + 6]) + a[i + 2] * (a[i + 3] * a[i + 7] - a[i + 4] * a[i + 6])) / 6; q.vol = v; }
  return { parts, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], params: p, cells: c };
}
// grams: thin walls are almost solid, so shell 0.8 mm solid + 15% infill elsewhere
function grams(m) { return window.Cune ? Cune.stats(m, { shell: 0.8, infill: 15 }).reduce((a, x) => a + x.grams, 0) : 0; }
function price(m, prod) {
  const g = grams(m), rate = +(prod && prod.perGram) || 70, min = +(prod && prod.price) || 3000;
  return { g, price: Math.max(min, Math.ceil(g * rate / 250) * 250) };
}
const typeName = (t, en) => { const x = TYPES.find(q => q[0] === t) || TYPES[0]; return en ? x[2] : x[1]; };
const b64u = u8 => { let s = ""; u8.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
function toCode(p) { p = clean(p); const k = ["type", "w", "d", "h", "rows", "cols", "wall", "rad", "divH", "handle", "c1", "c2"]; return "ORG1:" + b64u(new TextEncoder().encode(JSON.stringify(k.map(x => p[x])))); }
function fromCode(s) {
  const m = String(s || "").match(/ORG1:([A-Za-z0-9_-]+)/); if (!m) return null;
  try {
    const b = m[1].replace(/-/g, "+").replace(/_/g, "/"), a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b + "===".slice((b.length + 3) % 4)), c => c.charCodeAt(0))));
    const k = ["type", "w", "d", "h", "rows", "cols", "wall", "rad", "divH", "handle", "c1", "c2"], o = {}; k.forEach((x, i) => o[x] = a[i]); return clean(o);
  } catch (e) { return null; }
}
const label = p => `${typeName(p.type)} ${p.w}×${p.d}×${p.h} · ${p.rows}×${p.cols}`;
// order line: readable Arabic for the owner + a code that rebuilds the exact model
function toLine(p) {
  p = clean(p);
  return [`المنظّم: ${typeName(p.type)} ${p.w}×${p.d}×${p.h} ملم`, `الأقسام: ${p.rows} صف × ${p.cols} عمود (${p.rows * p.cols} ${p.rows * p.cols >= 3 && p.rows * p.cols <= 10 ? "أقسام" : "قسم"})`, `الجدار ${p.wall} ملم`, `الفواصل ${p.divH}%`, `الزوايا ${p.rad} ملم`, p.handle ? "مع مقبض" : "بدون مقبض", `اللون: ${p.c1}${p.c2 !== p.c1 ? " / الفواصل: " + p.c2 : ""}`, toCode(p)].join(" · ");
}
const fromLine = fromCode;
async function files(p0, colorMap) {
  const L = window.Cune.lib, p = clean(p0), cm = colorMap || {}, hx = n => /^#[0-9a-f]{6}$/i.test(cm[n] || "") ? cm[n] : "#f4f4f4";
  const m = build(p, [hx(p.c1), hx(p.c2)]), c = m.cells, s = m.size;
  const base = `organizer_${p.type}_${p.w}x${p.d}x${p.h}_${p.rows}x${p.cols}`;
  const out = [[base + ".3mf", L.threemf(m.parts, "Sindbad3D organizer " + base)], [base + "_all-parts.stl", L.stl(m.parts)]];
  if (m.parts.length > 1) m.parts.forEach(q => out.push([`${base}_${q.name.toLowerCase()}.stl`, L.stl([q])]));
  const slots = m.parts.map((q, i) => `${i + 1}: ${q.name} — ${i ? p.c2 : p.c1} ${q.color}`).join("\n");
  out.push(["README.txt", `Sindbad3D — parametric organizer\nType: ${typeName(p.type, true)}\nOuter size: ${s.map(v => v.toFixed(1)).join(" x ")} mm (W x D x H${p.handle ? ", incl. pull" : ""})\nGrid: ${p.rows} rows x ${p.cols} columns = ${p.rows * p.cols} compartments, each ${c.cw.toFixed(1)} x ${c.cd.toFixed(1)} mm\nWall ${p.wall} mm · floor ${c.fl} mm · dividers ${c.dt} mm at ${p.divH}% height · corner radius ${p.rad} mm\nApprox. weight: ${Math.round(grams(m))} g PLA\n\nFilament slots in ${base}.3mf:\n${slots}\n\nPrint as it opens (open side up), no supports. 0.2 mm layers, 2-3 walls, 10-15% infill.\nThe drawer pull has a 45° underside so it prints without supports.\nDesign code: ${toCode(p)}\n`]);
  return { name: base + ".zip", data: L.zip(out), size: s };
}

/* ================= shop customiser ================= */
let S = null;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function open(prod, ctx) {
  const cols = Object.keys(ctx.colors || {});
  const prm = clean({ ...defaults, c1: cols.includes("أبيض") ? "أبيض" : cols[0], c2: cols.includes("أبيض") ? "أبيض" : cols[0] });
  S = { prod, ctx, prm, qty: 1, cam: { yaw: -0.55, pitch: 0.62, zoom: 0.95 }, model: null, timer: 0, pr: null, cols };
  const mb = $("#mbox"); mb.classList.add("cz");
  const rng = (k, lab, unit, step) => `<label class="ozr"><span>${lab}<b><input type="number" data-ozn="${k}" inputmode="numeric" step="${step || 1}" min="${LIM[k][0]}" max="${LIM[k][1]}" value="${prm[k]}">${unit}</b></span><input type="range" data-ozr="${k}" min="${LIM[k][0]}" max="${LIM[k][1]}" step="${step || 1}" value="${prm[k]}"></label>`;
  const stp = (k, lab) => `<div class="ozs"><span>${lab}</span><div class="qty" style="margin:0"><button type="button" data-ozs="${k}" data-v="1" aria-label="${T("زيادة", "More")}">+</button><span id="oz_${k}">${prm[k]}</span><button type="button" data-ozs="${k}" data-v="-1" aria-label="${T("نقصان", "Fewer")}">−</button></div></div>`;
  const sw = n => `<div class="swatches">${S.cols.map(c => `<button type="button" class="sw" data-ozc="${n}" data-v="${esc(c)}" aria-pressed="${c === prm["c" + n]}"><i style="background:${ctx.hex(ctx.colors[c])}"></i>${esc(EN() && ctx.colorEn ? ctx.colorEn(c) : c)}</button>`).join("")}</div>`;
  mb.innerHTML = `<div class="czv" id="ozv" aria-label="${T("معاينة ثلاثية الأبعاد، اسحب حتى تدوّرها", "3D preview, drag to rotate")}"><canvas id="ozc"></canvas><div class="hint">${T("اسحب حتى تدوّر المنظّم", "Drag to rotate the organizer")}</div><div class="dims" id="ozd"></div></div>
   <div class="mbody ozb"><button class="x" data-close aria-label="${T("إغلاق", "Close")}">×</button>
   <span class="cat note">${esc(ctx.catName ? ctx.catName(prod) : prod.cat)}</span><h2 style="font-size:24px">${esc(ctx.pName ? ctx.pName(prod) : prod.name)}</h2>
   <div><b class="ozh">${T("النوع", "Type")}</b><div class="seg">${TYPES.map(([v, a, e]) => `<button type="button" data-ozt="${v}" aria-pressed="${v === prm.type}">${EN() ? e : a}</button>`).join("")}</div></div>
   <fieldset class="ozf"><legend>${T("القياسات الخارجية (ملم)", "Outer size (mm)")}</legend>${rng("w", T("العرض", "Width"), T(" ملم", " mm"))}${rng("d", T("العمق", "Depth"), T(" ملم", " mm"))}${rng("h", T("الارتفاع", "Height"), T(" ملم", " mm"))}</fieldset>
   <fieldset class="ozf"><legend>${T("الأقسام", "Compartments")}</legend><div class="ozg">${stp("cols", T("أعمدة (بالعرض)", "Columns (across)"))}${stp("rows", T("صفوف (بالعمق)", "Rows (deep)"))}</div><p class="note" id="ozcell" style="margin:6px 0 0"></p>${rng("divH", T("ارتفاع الفواصل", "Divider height"), "%", 5)}</fieldset>
   <fieldset class="ozf"><legend>${T("التفاصيل", "Details")}</legend>
    <div><b class="ozh">${T("سمك الجدار", "Wall thickness")}</b><div class="seg">${WALLS.map(v => `<button type="button" data-ozw="${v}" aria-pressed="${v === prm.wall}">${v} ${T("ملم", "mm")}</button>`).join("")}</div></div>
    ${rng("rad", T("استدارة الزوايا", "Corner radius"), T(" ملم", " mm"))}
    <div><b class="ozh">${T("المقبض الأمامي", "Front pull")}</b><div class="seg"><button type="button" data-ozk="0" aria-pressed="${!prm.handle}">${T("بدون", "None")}</button><button type="button" data-ozk="1" aria-pressed="${!!prm.handle}">${T("مع مقبض", "With pull")}</button></div></div></fieldset>
   <fieldset class="ozf"><legend>${T("الألوان", "Colours")}</legend><b class="ozh">${T("لون المنظّم", "Organizer colour")}</b>${sw(1)}<b class="ozh" style="margin-top:10px">${T("لون الفواصل", "Divider colour")}</b>${sw(2)}</fieldset>
   <div class="czprice"><span class="note" id="ozw">…</span><span class="price" id="ozp">…</span></div>
   ${prod.inStock ? `<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div class="qty" style="margin:0"><button type="button" data-ozq="1" aria-label="${T("زيادة", "More")}">+</button><span id="oz_q">1</span><button type="button" data-ozq="-1" aria-label="${T("نقصان", "Fewer")}">−</button></div><button class="btn p" id="oz_add" style="flex:1">${T("أضف للسلة", "Add to cart")}</button></div>` : `<p class="err">${T("نفدت الكمية حالياً.", "Out of stock for now.")}</p>`}
   </div>`;
  ctx.show();
  const v = $("#ozv"); let drag = null;
  v.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; v.setPointerCapture(e.pointerId); });
  v.addEventListener("pointermove", e => { if (!drag || !S) return; S.cam.yaw -= (e.clientX - drag[0]) * 0.01; S.cam.pitch = Math.max(-0.1, Math.min(1.5, S.cam.pitch + (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; draw(); });
  v.addEventListener("pointerup", () => drag = null); v.addEventListener("pointercancel", () => drag = null);
  rebuild(true);
}
function sync() { // push clamped values back into the controls
  const p = S.prm;
  for (const k of ["w", "d", "h", "divH", "rad"]) { document.querySelectorAll(`[data-ozr="${k}"],[data-ozn="${k}"]`).forEach(el => { if (document.activeElement !== el || el.type === "range") el.value = p[k]; }); }
  for (const k of ["rows", "cols"]) { const el = $("#oz_" + k); if (el) el.textContent = p[k]; }
  document.querySelectorAll("[data-ozt]").forEach(b => b.setAttribute("aria-pressed", b.dataset.ozt === p.type));
  document.querySelectorAll("[data-ozw]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.ozw === p.wall));
  document.querySelectorAll("[data-ozk]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.ozk === p.handle));
  document.querySelectorAll("[data-ozc]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === p["c" + b.dataset.ozc]));
}
function hexes() { const c = S.ctx; return [c.hex(c.colors[S.prm.c1]), c.hex(c.colors[S.prm.c2])]; }
function rebuild(now) {
  if (!S) return; clearTimeout(S.timer);
  S.timer = setTimeout(() => {
    if (!S) return;
    S.prm = clean(S.prm); sync();
    try { S.model = build(S.prm, hexes()); } catch (e) { return; }
    const s = S.model.size, c = S.model.cells; S.pr = price(S.model, S.prod);
    $("#ozd").textContent = T(`المقاس ${s[0].toFixed(0)} × ${s[1].toFixed(0)} × ${s[2].toFixed(0)} ملم`, `Size ${s[0].toFixed(0)} × ${s[1].toFixed(0)} × ${s[2].toFixed(0)} mm`);
    $("#ozcell").textContent = T(`${S.prm.rows * S.prm.cols} ${S.prm.rows * S.prm.cols >= 3 && S.prm.rows * S.prm.cols <= 10 ? "أقسام" : "قسم"}، كل قسم ${c.cw.toFixed(0)} × ${c.cd.toFixed(0)} ملم من الداخل`, `${S.prm.rows * S.prm.cols} compartments, each ${c.cw.toFixed(0)} × ${c.cd.toFixed(0)} mm inside`);
    $("#ozw").textContent = T(`الوزن التقريبي ${Math.round(S.pr.g)} غرام`, `Approx. weight ${Math.round(S.pr.g)} g`);
    $("#ozp").textContent = S.ctx.money(S.pr.price);
    draw();
  }, now ? 0 : 120);
}
function draw() {
  const c = $("#ozc"); if (!c || !S || !S.model) return; const v = $("#ozv"), d = Math.min(2, devicePixelRatio || 1), W = Math.round(v.clientWidth * d), H = Math.round(v.clientHeight * d);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  Cune.draw(c, S.model, S.cam, {});
}
function thumb() {
  const th = document.createElement("canvas"); th.width = th.height = 200; const g = th.getContext("2d"); g.fillStyle = "#1b1e22"; g.fillRect(0, 0, 200, 200);
  Cune.draw(th, S.model, { yaw: -0.55, pitch: 0.65, zoom: 1.15 }, {}); try { return th.toDataURL("image/jpeg", 0.7); } catch (e) { return ""; }
}
function onClick(e) {
  if (!S) return; const t = e.target.closest("button"); if (!t || !t.closest("#mbox")) return; const p = S.prm, ds = t.dataset;
  if (ds.ozt) { Object.assign(p, { type: ds.ozt }, PRESET[ds.ozt]); rebuild(true); return; }
  if (ds.ozs) { p[ds.ozs] = p[ds.ozs] + +ds.v; rebuild(true); return; }
  if (ds.ozw) { p.wall = +ds.ozw; rebuild(true); return; }
  if (ds.ozk !== undefined) { p.handle = +ds.ozk; rebuild(true); return; }
  if (ds.ozc) { const was = p.c1 === p.c2; p["c" + ds.ozc] = ds.v; if (ds.ozc === "1" && was) p.c2 = ds.v; rebuild(true); return; }
  if (ds.ozq) { S.qty = Math.max(1, S.qty + +ds.ozq); $("#oz_q").textContent = S.qty; return; }
  if (t.id === "oz_add") {
    if (!S.model) return; S.prm = clean(S.prm);
    const p2 = S.prm, s = S.model.size, line = toLine(p2) + ` · الوزن ≈ ${Math.round(S.pr.g)} غ · المقاس ${s[0].toFixed(0)}×${s[1].toFixed(0)}×${s[2].toFixed(0)} ملم`;
    S.ctx.add({ id: S.prod.id, color: "", opt: "", text: "", qty: S.qty, price: S.pr.price, thumb: thumb(), info: line }, label(p2));
  }
}
function onInput(e) {
  if (!S) return; const t = e.target, k = t.dataset.ozr || t.dataset.ozn; if (!k) return;
  if (t.dataset.ozn && (t.value === "" || +t.value < LIM[k][0])) return; // let people finish typing
  S.prm[k] = +t.value; rebuild(!!t.dataset.ozn);
}
if (typeof document !== "undefined") {
  document.addEventListener("click", onClick);
  document.addEventListener("input", onInput);
  document.addEventListener("change", e => { if (S && e.target.dataset && e.target.dataset.ozn) { S.prm[e.target.dataset.ozn] = +e.target.value; rebuild(true); } });
  window.addEventListener("resize", () => { if (S) draw(); });
}
const api = { TYPES, LIM, WALLS, BED, defaults, clean, build, grams, price, files, toLine, fromLine, toCode, fromCode, label, open, close: () => { S = null; }, active: () => !!S };
if (typeof window !== "undefined") window.Org = api;
if (typeof module !== "undefined") module.exports = api;
})();
