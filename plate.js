/* Sindbad3D — Iraqi car plate keychain engine (new unified plate: IRQ band + "GG X #####").
   Draws the top face on a canvas, splits it into colours and turns each colour into print boxes
   with the shared helpers from cuneiform.js (Cune.lib). Needs cuneiform.js loaded first. */
(function () {
"use strict";
const GOVS = [["11","بغداد","Baghdad"],["12","نينوى","Nineveh"],["13","ميسان","Maysan"],["14","البصرة","Basra"],["15","الأنبار","Anbar"],["16","القادسية","Qadisiyah"],["17","المثنى","Muthanna"],["18","بابل","Babil"],["19","كربلاء","Karbala"],["20","ديالى","Diyala"],["21","السليمانية","Sulaymaniyah"],["22","أربيل","Erbil"],["23","حلبجة","Halabja"],["24","دهوك","Duhok"],["25","كركوك","Kirkuk"],["26","صلاح الدين","Saladin"],["27","ذي قار","Dhi Qar"],["28","النجف","Najaf"],["29","واسط","Wasit"]];
const TYPES = [["private","خصوصي","Private","#ffffff"],["taxi","أجرة","Taxi","#d8312c"],["truck","حمل","Truck","#f5c518"],["gov","حكومي","Government","#1f74b1"],["agri","زراعي","Agricultural","#3faa4a"]];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const FONT = "Barlow Condensed";
// geometry (mm) — total length 65 incl. the key-ring lug
const G = { W: 56, H: 12.5, R: 1.6, frame: 0.9, band: 6.2, div: 0.55, lugR: 5, lugC: 4, hole: 2, fil: 1.25, base: 2.2, top: 1.0, relief: 0.8, PX: 20 };
const defaults = { gov: "11", letter: "A", num: "12345", type: "private" };
const typeOf = t => TYPES.find(x => x[0] === t) || TYPES[0];
const govOf = g => GOVS.find(x => x[0] === g) || GOVS[0];
function clean(p) {
  const o = { ...defaults, ...(p || {}) };
  o.gov = govOf(String(o.gov))[0]; o.type = typeOf(o.type)[0];
  o.letter = (String(o.letter || "A").toUpperCase().match(/[A-Z]/) || ["A"])[0];
  o.num = String(o.num || "").replace(/\D/g, "").slice(0, 5) || "1";
  return o;
}
async function fonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  try { await Promise.all([document.fonts.load(`600 40px "${FONT}"`, "0123456789ABC"), document.fonts.load(`700 40px "${FONT}"`, "IRQ")]); } catch (e) { }
}
// marker colours used only on the working canvas
const MK = { black: [0, 0, 0], white: [255, 255, 255], band: [255, 0, 255] };
function paint(p, which) {
  const { W, H, R, frame, band, div, lugR, lugC, hole, fil, PX } = G;
  const x0 = -lugC - lugR - 0.5, x1 = W + 0.5, y0 = -H / 2 - 0.5, y1 = H / 2 + 0.5;
  const cw = Math.ceil((x1 - x0) * PX), ch = Math.ceil((y1 - y0) * PX);
  const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
  const c = cv.getContext("2d", { willReadFrequently: true });
  c.setTransform(PX, 0, 0, PX, -x0 * PX, y1 * PX); // mm, origin at plate left edge / centre line, y down
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const outline = () => {
    rr(0, -H / 2, W, H, R); c.fill();
    c.beginPath(); c.arc(-lugC, 0, lugR, 0, Math.PI * 2); c.fill();
    c.fillRect(-lugC, -lugR, lugC + R, lugR * 2);
    for (const s of [-1, 1]) { // concave fillets where the lug meets the plate
      c.beginPath(); c.moveTo(-fil, s * lugR); c.lineTo(R, s * lugR); c.lineTo(R, s * (lugR + fil)); // squares the plate corner into the lug
      for (let k = 0; k <= 12; k++) { const a = Math.PI / 2 * k / 12; c.lineTo(-fil + fil * Math.cos(a), s * (lugR + fil - fil * Math.sin(a))); }
      c.closePath(); c.fill();
    }
  };
  const k = MK;
  const col = a => `rgb(${a[0]},${a[1]},${a[2]})`;
  c.fillStyle = col(k.black); outline();
  if (which === "top") {
    const fx = frame, fy = -H / 2 + frame, fw = W - 2 * frame, fh = H - 2 * frame, fr = Math.max(0.3, R - frame);
    c.fillStyle = col(k.white); rr(fx, fy, fw, fh, fr); c.fill();
    const bandCol = p.type === "private" ? k.white : k.band;
    c.save(); rr(fx, fy, fw, fh, fr); c.clip(); c.fillStyle = col(bandCol); c.fillRect(fx, fy, band - fx, fh); c.restore();
    c.fillStyle = col(k.black); c.fillRect(band, fy, div, fh);
    // IRQ stacked in the band
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    // IRQ: the Q tail hangs below its baseline, so leave room for it at the bottom
    const cap = 2.75; c.font = `700 ${cap / 0.7}px "${FONT}"`;
    const bx = (fx + band) / 2, tail = 0.45, gap = (fh - 3 * cap - tail) / 4;
    c.strokeStyle = col(k.black); c.lineWidth = 0.14; c.lineJoin = "round"; // thicken the small letters so they print (≥ ~0.6 mm strokes)
    "IRQ".split("").forEach((L, i) => { const y = fy + gap * (i + 1) + cap * (i + 1); c.fillText(L, bx, y); c.strokeText(L, bx, y); });
    // registration: code · letter · number, fitted to the white field
    const ax0 = band + div + 1.0, ax1 = W - frame - 1.0, avail = ax1 - ax0;
    let capH = 7.9, fpx = capH / 0.7;
    const meas = (t, f) => { c.font = `600 ${f}px "${FONT}"`; return c.measureText(t).width; };
    const parts = [p.gov, p.letter, p.num], gaps = [0.32, 0.55];
    const total = f => parts.reduce((s, t) => s + meas(t, f), 0) + (gaps[0] + gaps[1]) * f;
    const tw = total(fpx); if (tw > avail) fpx *= avail / tw;
    let x = ax0 + (avail - total(fpx)) / 2; const base = (fy + fh / 2) + capH * (fpx / (capH / 0.7)) / 2;
    c.textAlign = "left"; c.font = `600 ${fpx}px "${FONT}"`;
    parts.forEach((t, i) => { c.fillText(t, x, base); x += meas(t, fpx) + (i < 2 ? gaps[i] * fpx : 0); c.font = `600 ${fpx}px "${FONT}"`; });
  }
  // key-ring hole through everything
  c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(-lugC, 0, hole, 0, Math.PI * 2); c.fill(); c.globalCompositeOperation = "source-over";
  // classify pixels into colour grids
  const d = c.getImageData(0, 0, cw, ch).data, grids = {};
  for (const n of Object.keys(MK)) grids[n] = { g: new Uint8Array(cw * ch), w: cw, h: ch, res: 1 / PX };
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    if (d[i + 3] < 128) continue;
    // magenta-ish = band; otherwise split black/white by brightness (anti-aliased greys never become band)
    const r = d[i], gg = d[i + 1], bl = d[i + 2];
    const best = (r - gg > 90 && bl - gg > 90) ? "band" : (r + gg + bl < 383 ? "black" : "white");
    grids[best].g[j] = 1;
  }
  return { grids, ox: x0, oy: y0 };
}
function build(p0, colors) {
  const L = window.Cune && window.Cune.lib; if (!L) throw new Error("cuneiform.js not loaded");
  const p = clean(p0), t = typeOf(p.type);
  const item = {
    colors: [["Black", "#222222"], ["White", "#f4f4f4"], [t[2], t[3]]],
    build(_, M) {
      const B = paint(p, "base"), T = paint(p, "top"), z1 = G.base, z2 = G.base + G.top;
      L.gridBoxes(M.P(0), B.grids.black, B.ox, B.oy, 0, z1);
      // black letters, frame, divider and lug stand proud of the white face by G.relief
      L.gridBoxes(M.P(0), T.grids.black, T.ox, T.oy, z1, z2 + G.relief);
      L.gridBoxes(M.P(1), T.grids.white, T.ox, T.oy, z1, z2);
      L.gridBoxes(M.P(2), T.grids.band, T.ox, T.oy, z1, z2);
    }
  };
  const m = L.runBuild(item, p);
  if (colors) m.parts.forEach((q, i) => { if (colors[i]) q.color = colors[i]; });
  m.params = p; return m;
}
const label = p => `${p.gov} ${p.letter} ${p.num}`;
async function files(p0) {
  const L = window.Cune.lib; await fonts(); const m = build(p0), p = m.params, t = typeOf(p.type), g = govOf(p.gov);
  const safe = `${p.gov}${p.letter}${p.num}`, base = "iq_plate_" + safe;
  const out = [[base + ".3mf", L.threemf(m.parts, "Sindbad3D plate " + label(p))], [base + "_all-parts.stl", L.stl(m.parts)]];
  m.parts.forEach(q => out.push([`${base}_${q.name.toLowerCase()}.stl`, L.stl([q])]));
  const slots = m.parts.map((q, i) => `${i + 1}: ${q.name} ${q.color}`).join("\n");
  out.push(["README.txt", `Sindbad3D — Iraqi plate keychain\nPlate: ${label(p)}\nGovernorate: ${g[2]} (${g[0]})\nType: ${t[2]}\nSize: ${m.size.map(v => v.toFixed(1)).join(" x ")} mm\n\nFilament slots in ${base}.3mf:\n${slots}\n\nPrint flat as it opens, no supports, 0.2 mm layers (0.12 mm for sharper letters), 100% top layers.\nColour changes happen only in the top 1 mm; black letters and frame are raised 0.8 mm above the white face.\n`]);
  return { name: base + ".zip", data: L.zip(out), size: m.size };
}
// order line <-> params ("اللوحة: 11 A 12345 · النوع: خصوصي")
function toLine(p) { p = clean(p); return `اللوحة: ${label(p)} · المحافظة: ${govOf(p.gov)[1]} · النوع: ${typeOf(p.type)[1]}`; }
function fromLine(s) {
  s = String(s || ""); const m = s.match(/اللوحة:\s*(\d{2})\s+([A-Z])\s+(\d{1,5})/); if (!m) return null;
  const ty = (s.match(/النوع:\s*([^·\n]+)/) || [])[1] || "";
  return clean({ gov: m[1], letter: m[2], num: m[3], type: (TYPES.find(x => x[1] === ty.trim()) || TYPES[0])[0] });
}
const api = { GOVS, TYPES, LETTERS, defaults, geometry: G, clean, fonts, build, files, toLine, fromLine, label };
if (typeof window !== "undefined") window.Plate = api;
})();
