// 2D overlay drawn on top of the 3D frame: karaoke subtitles, physics info cards, thought bubble.
import { clamp, ease } from './util.js';

export const UI_W = 720, UI_H = 1280;
const FONT = '"Inter", "DejaVu Sans", sans-serif';

// ---------- subtitles ----------
export function buildChunks(words) {
  const chunks = []; let cur = [];
  const flush = () => { if (cur.length) chunks.push(cur); cur = []; };
  words.forEach((w, i) => {
    cur.push(w); const len = cur.map(x => x[0]).join(' ').length;
    const endSent = /[.!?:]$/.test(w[0]), next = words[i + 1];
    if (endSent || len > 16 || cur.length >= 3 || (/,$/.test(w[0]) && cur.length >= 2) || (next && next[1] - w[2] > .35)) flush();
  });
  flush();
  return chunks.map((c, i) => ({ words: c, t0: c[0][1], t1: Math.min(c[c.length - 1][2] + .35, chunks[i + 1] ? chunks[i + 1][0][1] : 1e9) }));
}
export function drawSubs(ctx, chunks, t) {
  const c = chunks.find(c => t >= c.t0 - .02 && t < c.t1); if (!c) return;
  ctx.save(); ctx.font = `800 36px ${FONT}`; ctx.textBaseline = 'middle';
  const parts = c.words.map(w => ({ txt: w[0].toUpperCase(), on: t >= w[1] - .03 }));
  const sp = ctx.measureText(' ').width; const ws = parts.map(p => ctx.measureText(p.txt).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (parts.length - 1);
  let x = UI_W / 2 - total / 2; const y = UI_H * .765;
  const pop = 1 + .06 * (1 - clamp((t - c.t0) / .12));
  ctx.translate(UI_W / 2, y); ctx.scale(pop, pop); ctx.translate(-UI_W / 2, -y);
  parts.forEach((p, i) => {
    ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,24,28,.55)'; ctx.strokeText(p.txt, x, y);
    ctx.fillStyle = p.on ? '#ffffff' : 'rgba(200,206,214,.72)'; ctx.fillText(p.txt, x, y); x += ws[i] + sp;
  });
  ctx.restore();
}

// ---------- info cards ----------
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const CY = '#5fe3ff', YE = '#ffd34d', LG = '#d9dee3', RD = '#ff6b5b';
function arrow(ctx, x0, y0, x1, y1, col, w = 3) {
  const a = Math.atan2(y1 - y0, x1 - x0); ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(a) * 6, y1 - Math.sin(a) * 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(a - .5) * 10, y1 - Math.sin(a - .5) * 10); ctx.lineTo(x1 - Math.cos(a + .5) * 10, y1 - Math.sin(a + .5) * 10); ctx.fill();
}
function wheel(ctx, cx, cy, r, ang, col = LG) {
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  for (let k = 0; k < 3; k++) { const a = ang + k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineWidth = 1.5; ctx.stroke(); }
}
const DIAG = {
  pressure: (c, t) => { c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.ellipse(60, 46, 26, 32, 0, 0, 7); c.stroke(); const k = (t * 1.5) % 1;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; arrow(c, 60 + Math.cos(a) * 8, 46 + Math.sin(a) * 10, 60 + Math.cos(a) * (18 + k * 6), 46 + Math.sin(a) * (22 + k * 6), CY, 2); } },
  cylinder: (c, t) => { const px = 38 + (Math.sin(t * 3) * .5 + .5) * 40; c.fillStyle = 'rgba(95,227,255,.35)'; c.fillRect(22, 32, px - 22, 28); c.strokeStyle = LG; c.lineWidth = 3; c.strokeRect(20, 30, 76, 32);
    c.fillStyle = YE; c.fillRect(px, 32, 8, 28); c.fillRect(px + 8, 43, 30, 6); arrow(c, 4, 46, 20, 46, CY, 3); },
  crank: (c, t) => { const a = t * 3, cx = 82, cy = 46, r = 22; wheel(c, cx, cy, r, a); const px = cx + Math.cos(a) * 12, py = cy + Math.sin(a) * 12, hx = px - Math.sqrt(1600 - (py - cy) ** 2);
    c.strokeStyle = YE; c.lineWidth = 4; c.beginPath(); c.moveTo(hx, cy); c.lineTo(px, py); c.stroke(); c.fillStyle = YE; c.beginPath(); c.arc(px, py, 4, 0, 7); c.fill(); c.strokeStyle = LG; c.strokeRect(8, cy - 10, 30, 20); c.fillStyle = LG; c.fillRect(hx - 4, cy - 8, 6, 16); },
  dead: (c, t) => { const cx = 82, cy = 46; wheel(c, cx, cy, 22, 0); c.strokeStyle = YE; c.lineWidth = 4; c.beginPath(); c.moveTo(30, cy); c.lineTo(cx - 12, cy); c.stroke(); c.strokeStyle = LG; c.lineWidth = 3; c.strokeRect(4, cy - 10, 28, 20);
    if ((t * 2) % 1 < .6) { c.strokeStyle = RD; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 10, cy - 10); c.lineTo(cx + 10, cy + 10); c.moveTo(cx + 10, cy - 10); c.lineTo(cx - 10, cy + 10); c.stroke(); } },
  valve: (c, t) => { const s = Math.sin(t * 4) > 0, px = 40 + (Math.sin(t * 4) * .5 + .5) * 36; c.strokeStyle = LG; c.lineWidth = 3; c.strokeRect(16, 40, 84, 30); c.strokeRect(36, 18, 44, 14);
    c.fillStyle = 'rgba(95,227,255,.4)'; if (s) c.fillRect(18, 42, px - 18, 26); else c.fillRect(px + 8, 42, 98 - px - 8, 26); c.fillStyle = YE; c.fillRect(px, 42, 8, 26); arrow(c, s ? 44 : 72, 22, s ? 26 : 92, 44, CY, 2.5); },
  flange: (c, t) => { c.fillStyle = '#8a6a48'; c.fillRect(20, 66, 80, 14); c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.moveTo(40, 66); c.lineTo(40, 20); c.lineTo(80, 20); c.lineTo(80, 66); c.stroke();
    c.fillStyle = YE; c.fillRect(30, 54, 10, 24); arrow(c, 18, 40, 32, 58, CY, 2.5); },
  brake: (c, t) => { const k = Math.min(1, (t % 2) * 1.5); wheel(c, 72, 48, 26, -t * 3 * (1 - k)); c.fillStyle = '#b07a48'; c.save(); c.translate(36 + k * 6, 30 + k * 4); c.rotate(-.6); c.fillRect(-12, -5, 24, 10); c.restore();
    c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 84); c.lineTo(34 + k * 6, 30 + k * 4); c.stroke(); arrow(c, 18, 14, 34, 28, CY, 2.5); },
  safety: (c, t) => { const open = (t % 1.4) < .6, lift = open ? 8 : 0; c.strokeStyle = LG; c.lineWidth = 3; c.strokeRect(46, 52, 28, 30); c.beginPath(); for (let i = 0; i < 6; i++) { c.lineTo(i % 2 ? 70 : 50, 46 - lift - i * 5); } c.stroke();
    c.fillStyle = YE; c.fillRect(44, 48 - lift, 32, 5); if (open) { arrow(c, 46, 50, 24, 36, CY, 2.5); arrow(c, 74, 50, 96, 36, CY, 2.5); } },
  draft: (c, t) => { c.strokeStyle = LG; c.lineWidth = 3; c.strokeRect(46, 6, 16, 30); c.beginPath(); c.ellipse(54, 60, 26, 22, 0, 0, 7); c.stroke(); c.fillStyle = `rgba(255,140,40,${.5 + .4 * Math.sin(t * 9)})`; c.beginPath(); c.ellipse(54, 72, 16, 7, 0, 0, 7); c.fill();
    const k = (t * 1.2) % 1; arrow(c, 54, 40, 54, 8 - k * 4, CY, 3); arrow(c, 10, 84, 34, 74, CY, 2.5); arrow(c, 98, 84, 74, 74, CY, 2.5); },
  dense: (c, t) => { c.fillStyle = '#eef3fb'; c.strokeStyle = '#9fb0c8'; c.lineWidth = 1.5; for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { c.fillRect(8 + k * 24 + (r % 2) * 10, 50 - r * 18, 22, 16); c.strokeRect(8 + k * 24 + (r % 2) * 10, 50 - r * 18, 22, 16); }
    c.strokeStyle = CY; c.lineWidth = 2; c.beginPath(); c.moveTo(6, 70); c.lineTo(60, 70); c.stroke();
    const k = (t * .7) % 1; for (let i = 0; i < 12; i++) { const x = 70 + (i % 4) * 11, y0 = 40 + Math.floor(i / 4) * 10, y = Math.min(70, y0 + k * k * 60 * (.6 + (i % 3) * .2)); c.fillStyle = YE; c.beginPath(); c.arc(x + k * (i % 2 ? 6 : -6), y, 3.5, 0, 7); c.fill(); } },
  dome: (c, t) => { c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.arc(60, 84, 46, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(8, 84); c.lineTo(112, 84); c.stroke();
    const k = (t * .8) % 1; for (const s of [-1, 1]) { const a0 = -Math.PI / 2 + s * (.25 + k * 1.1), a1 = a0 + s * .35; arrow(c, 60 + Math.cos(a0) * 54, 84 + Math.sin(a0) * 54, 60 + Math.cos(a1) * 54, 84 + Math.sin(a1) * 54, CY, 3); }
    c.strokeStyle = YE; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 5, r = 40 - i * .55; c.lineTo(60 + Math.cos(a) * r, 84 - Math.abs(Math.sin(a)) * 3 - i * .62); } c.stroke(); },
  fur: (c, t) => { c.fillStyle = '#eef3fb'; c.fillRect(46, 10, 28, 76); c.fillStyle = 'rgba(95,227,255,.9)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(52 + (i % 3) * 8, 16 + i * 5, 2.2 + (i % 2), 0, 7); c.fill(); }
    const k = (t * 1.2) % 1; arrow(c, 98, 48, 98 - k * 22 - 2, 48, YE, 3); arrow(c, 76, 48, 96 - (1 - k) * 4, 48 - 18 * k, YE, 2); c.fillStyle = YE; c.font = '700 16px sans-serif'; c.fillText('тепло', 82, 82); },
  trap: (c, t) => { c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.arc(46, 64, 36, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(4, 64); c.lineTo(82, 64); c.lineTo(82, 74); c.lineTo(116, 74); c.stroke(); c.beginPath(); c.moveTo(82, 86); c.lineTo(116, 86); c.stroke();
    c.fillStyle = 'rgba(95,227,255,.45)'; c.fillRect(82, 74, 34, 12); c.fillStyle = 'rgba(255,211,77,.4)'; c.beginPath(); c.arc(46, 64, 30, Math.PI, 0); c.lineTo(76, 50); c.lineTo(16, 50); c.fill();
    const k = (t * 1) % 1; arrow(c, 46, 58, 46, 38 - k * 6, YE, 2.5); arrow(c, 112, 80, 96 - k * 6, 80, CY, 2.5); },
  bough: (c, t) => { c.fillStyle = '#eef3fb'; c.fillRect(10, 66, 100, 24); c.fillStyle = '#3d6e3e'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(18 + i * 11, 62, 9, 4, .3, 0, 7); c.fill(); }
    c.fillStyle = '#ef9b6a'; c.beginPath(); c.ellipse(60, 48, 30, 9, 0, 0, 7); c.fill(); const k = (t * 1.2) % 1; arrow(c, 40, 60, 40, 60 + 16 * k + 4, CY, 2); c.strokeStyle = RD; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 70); c.lineTo(48, 84); c.moveTo(48, 70); c.lineTo(32, 84); c.stroke(); arrow(c, 80, 46, 80, 30 - 4 * k, YE, 2.5); },
  temp: (c, t) => { const th = (x, lvl, col, lab) => { c.strokeStyle = LG; c.lineWidth = 2.5; c.beginPath(); c.arc(x, 78, 9, 0, 7); c.stroke(); c.strokeRect(x - 5, 12, 10, 60); c.fillStyle = col; c.beginPath(); c.arc(x, 78, 6.5, 0, 7); c.fill(); c.fillRect(x - 3, 72 - lvl, 6, lvl + 2); c.font = '700 14px sans-serif'; c.fillText(lab, x + 9, 24); };
    const k = Math.min(1, t / 1.2); th(26, 34 * k, '#ffb050', '0°'); th(78, 8, '#5fe3ff', '−20'); },
  ice: (c, t) => { c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.arc(60, 90, 50, Math.PI, 0); c.stroke(); const k = Math.min(1, (t % 3) / 1.5);
    c.strokeStyle = `rgba(95,227,255,${.3 + .7 * k})`; c.lineWidth = 6; c.beginPath(); c.arc(60, 90, 45, Math.PI, 0); c.stroke(); const u = (t * .8) % 1; c.fillStyle = YE; for (const s of [-1, 1]) { const a = -Math.PI / 2 + s * (.2 + u * 1.2); c.beginPath(); c.arc(60 + Math.cos(a) * 45, 90 + Math.sin(a) * 45, 4, 0, 7); c.fill(); } },
  vent: (c, t) => { c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.arc(50, 80, 40, Math.PI, -Math.PI / 2 - .2); c.stroke(); c.beginPath(); c.arc(50, 80, 40, -Math.PI / 2 + .2, 0); c.stroke(); c.beginPath(); c.moveTo(6, 80); c.lineTo(114, 80); c.stroke();
    const k = (t * 1.1) % 1; arrow(c, 50, 64, 50, 22 - k * 16, YE, 3); arrow(c, 114, 74, 92 - k * 8, 74, CY, 3); },
  nosnow: (c, t) => { c.fillStyle = '#eef3fb'; c.beginPath(); c.arc(60, 50, 24, 0, 7); c.fill(); c.fillStyle = 'rgba(95,227,255,.9)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(48 + (i % 4) * 8, 42 + Math.floor(i / 4) * 14, 2.5, 0, 7); c.fill(); }
    if ((t * 2) % 1 < .7) { c.strokeStyle = RD; c.lineWidth = 6; c.beginPath(); c.moveTo(30, 20); c.lineTo(90, 80); c.moveTo(90, 20); c.lineTo(30, 80); c.stroke(); } },
  // ---- ep04 (nodya) ----
  nodya: (c, t) => { const fl = (x, y, s) => { c.fillStyle = `rgba(255,${150 + 60 * Math.sin(t * 9 + x)},40,.9)`; c.beginPath(); c.ellipse(x, y - s * .6, s * .45, s, 0, 0, 7); c.fill(); };
    c.fillStyle = '#7a5434'; c.fillRect(10, 58, 100, 20); c.fillRect(10, 36, 100, 20); c.fillStyle = '#a77a4c'; c.beginPath(); c.ellipse(10, 68, 4, 10, 0, 0, 7); c.ellipse(10, 46, 4, 10, 0, 0, 7); c.fill();
    const k = Math.min(1, t / 1.5); for (let i = 0; i < 9; i++) { const x = 16 + i * 11; if (Math.abs(x - 60) < k * 55) fl(x, 58, 6 + 2 * Math.sin(t * 7 + i)); } },
  bark: (c, t) => { c.fillStyle = '#7a5434'; c.fillRect(10, 62, 100, 18); c.fillRect(10, 22, 100, 18); c.fillStyle = '#efe9dc'; for (let i = 0; i < 6; i++) { c.fillRect(16 + i * 16, 44, 12, 5); c.fillStyle = '#222'; c.fillRect(18 + i * 16, 45, 4, 1.5); c.fillStyle = '#efe9dc'; }
    c.strokeStyle = '#9a7048'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(14 + i * 14, 56); c.lineTo(28 + i * 14, 50); c.stroke(); }
    const k = Math.min(1, (t % 3) / 1.6); for (let i = 0; i < 9; i++) { const x = 16 + i * 11; if (Math.abs(x - 60) < k * 55) { c.fillStyle = 'rgba(255,170,50,.9)'; c.beginPath(); c.ellipse(x, 50, 3.5, 7, 0, 0, 7); c.fill(); } } arrow(c, 60, 92, 60, 72, YE, 2.5); },
  noair: (c, t) => { c.fillStyle = '#7a5434'; c.beginPath(); c.arc(60, 66, 20, 0, 7); c.fill(); c.beginPath(); c.arc(60, 26, 20, 0, 7); c.fill(); c.strokeStyle = '#a77a4c'; c.lineWidth = 2; for (const y of [66, 26]) for (const r of [6, 12, 17]) { c.beginPath(); c.arc(60, y, r, 0, 7); c.stroke(); }
    const k = (t * 1.2) % 1; arrow(c, 4, 46, 26 + k * 8, 46, CY, 2.5); arrow(c, 116, 46, 94 - k * 8, 46, CY, 2.5);
    if ((t * 2) % 1 < .65) { c.strokeStyle = RD; c.lineWidth = 4; c.beginPath(); c.moveTo(50, 36); c.lineTo(70, 56); c.moveTo(70, 36); c.lineTo(50, 56); c.stroke(); } },
  air: (c, t) => { c.fillStyle = '#7a5434'; c.beginPath(); c.arc(60, 70, 19, 0, 7); c.fill(); c.beginPath(); c.arc(60, 22, 19, 0, 7); c.fill(); c.fillStyle = YE; c.beginPath(); c.moveTo(38, 52); c.lineTo(60, 49); c.lineTo(60, 43); c.lineTo(38, 40); c.fill(); c.beginPath(); c.moveTo(82, 52); c.lineTo(60, 49); c.lineTo(60, 43); c.lineTo(82, 40); c.fill();
    const k = (t * 1.2) % 1; arrow(c, 2, 46 + 12 * (1 - k), 30 + k * 10, 46, CY, 2.5); arrow(c, 118, 46 + 12 * (1 - k), 90 - k * 10, 46, CY, 2.5); c.fillStyle = `rgba(255,150,40,${.6 + .3 * Math.sin(t * 9)})`; c.beginPath(); c.ellipse(60, 46, 10, 4, 0, 0, 7); c.fill(); },
  length: (c, t) => { c.fillStyle = '#7a5434'; c.fillRect(6, 34, 64, 10); c.fillRect(6, 22, 64, 10); for (let i = 0; i < 7; i++) { c.fillStyle = `rgba(255,${150 + 60 * Math.sin(t * 8 + i)},40,.9)`; c.beginPath(); c.ellipse(11 + i * 9, 26, 3, 7, 0, 0, 7); c.fill(); }
    c.fillStyle = '#7a5434'; for (let i = 0; i < 4; i++) { c.save(); c.translate(96, 80); c.rotate(-.6 + i * .4); c.fillRect(-2, -18, 4, 18); c.restore(); } c.fillStyle = `rgba(255,${160 + 50 * Math.sin(t * 9)},40,.9)`; c.beginPath(); c.ellipse(96, 66, 9, 15, 0, 0, 7); c.fill();
    c.fillStyle = YE; c.font = '700 13px sans-serif'; c.fillText('8 ч', 26, 62); c.fillStyle = RD; c.fillText('30 мин', 2, 92); c.fillStyle = '#d9dee3'; c.fillText('', 0, 0); },
  stakes: (c, t) => { c.fillStyle = '#7a5434'; c.beginPath(); c.arc(60, 72, 18, 0, 7); c.fill(); const k = Math.min(1, (t % 3) / .6), roll = (t % 3) < 1.4 ? 0 : 0; c.beginPath(); c.arc(60, 36, 18, 0, 7); c.fill();
    c.fillStyle = YE; c.fillRect(28, 24 - (1 - k) * 30, 7, 68); c.fillRect(85, 24 - (1 - k) * 30, 7, 68); arrow(c, 14, 36, 28, 36, CY, 2.5); arrow(c, 106, 36, 92, 36, CY, 2.5); c.fillStyle = '#eef3fb'; c.fillRect(0, 90, 120, 8); },
  wind: (c, t) => { const k = (t * .9) % 1; for (let i = 0; i < 3; i++) arrow(c, 4 + k * 20, 18 + i * 10, 30 + k * 20, 18 + i * 10, CY, 2);
    c.fillStyle = '#7a5434'; c.fillRect(30, 52, 70, 12); c.fillStyle = 'rgba(255,160,40,.9)'; c.fillRect(32, 50, 66, 3);
    c.fillStyle = 'rgba(190,190,200,.5)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(100 + ((k * 30 + i * 6) % 20), 52 - i * 2, 4 + i, 0, 7); c.fill(); }
    c.fillStyle = '#ef9b6a'; c.beginPath(); c.ellipse(64, 82, 24, 6, 0, 0, 7); c.fill(); c.fillStyle = '#efc29f'; c.beginPath(); c.arc(38, 82, 6, 0, 7); c.fill(); },
  mirror: (c, t) => { c.fillStyle = '#2f5a34'; c.fillRect(94, 12, 14, 80); c.fillStyle = '#3d6e3e'; for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(100, 16 + i * 10, 10, 4, .4, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,150,40,.9)'; c.beginPath(); c.ellipse(16, 76, 10, 14, 0, 0, 7); c.fill(); c.fillStyle = '#ef9b6a'; c.beginPath(); c.ellipse(60, 84, 18, 6, 0, 0, 7); c.fill();
    const k = (t * .9) % 1; if (k < .5) arrow(c, 26, 66 - k * 40, 26 + k * 2 * 64, 66 - k * 2 * 36, YE, 3); else arrow(c, 90, 30, 90 - (k - .5) * 2 * 30, 30 + (k - .5) * 2 * 44, YE, 3); },
  bed: (c, t) => { c.fillStyle = '#eef3fb'; c.fillRect(6, 70, 108, 26); const k = (t * 1.2) % 1; c.fillStyle = '#3d6e3e'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(14 + i * 11, 64, 9, 5, .3, 0, 7); c.fill(); }
    c.fillStyle = '#ef9b6a'; c.beginPath(); c.ellipse(60, 50, 34, 9, 0, 0, 7); c.fill(); arrow(c, 40, 64, 40, 66 + 18 * k, CY, 2); c.strokeStyle = RD; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 74); c.lineTo(48, 90); c.moveTo(48, 74); c.lineTo(32, 90); c.stroke(); arrow(c, 84, 42, 84, 24 - 4 * k, YE, 2.5); },
  dist: (c, t) => { c.fillStyle = 'rgba(255,150,40,.9)'; c.beginPath(); c.ellipse(18, 62, 11, 18, 0, 0, 7); c.fill(); c.fillStyle = '#7a5434'; c.fillRect(6, 74, 26, 10);
    for (let i = 0; i < 5; i++) { const u = ((t * .8) + i / 5) % 1; c.fillStyle = YE; c.beginPath(); c.arc(22 + u * 30, 52 - Math.sin(u * 3) * 26 + u * u * 30, 2, 0, 7); c.fill(); }
    c.fillStyle = '#ef9b6a'; c.beginPath(); c.ellipse(92, 76, 22, 7, 0, 0, 7); c.fill(); c.setLineDash([5, 4]); c.strokeStyle = CY; c.lineWidth = 2; c.beginPath(); c.moveTo(32, 92); c.lineTo(72, 92); c.stroke(); c.setLineDash([]);
    c.fillStyle = CY; c.font = '700 13px sans-serif'; c.fillText('1 м', 42, 88); },
  burn: (c, t) => { const k = Math.min(1, t / 3); c.fillStyle = '#7a5434'; const r = 16 - 6 * k; c.beginPath(); c.arc(40, 70 - r + 16, r, 0, 7); c.fill(); c.beginPath(); c.arc(40, 40 - (16 - r) * 1.2, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,120,30,.7)'; c.fillRect(30, 52, 20, 4);
    c.strokeStyle = LG; c.lineWidth = 3; c.beginPath(); c.arc(92, 48, 22, 0, 7); c.stroke(); const a = -Math.PI / 2 + k * Math.PI * 1.6; c.strokeStyle = YE; c.beginPath(); c.moveTo(92, 48); c.lineTo(92 + Math.cos(a) * 16, 48 + Math.sin(a) * 16); c.stroke(); c.strokeStyle = CY; c.beginPath(); c.moveTo(92, 48); c.lineTo(92, 34); c.stroke(); },
};
export function drawCard(ctx, card, t) {
  if (!card || t < card.t0 || t > card.t1) return;
  const a = Math.min(clamp((t - card.t0) / .25), clamp((card.t1 - t) / .25)); const e = ease(a);
  const w = 440, h = 118, x = (UI_W - w) / 2, y = UI_H * .835 + (1 - e) * 20;
  ctx.save(); ctx.globalAlpha = e;
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 16; rr(ctx, x, y, w, h, 16); ctx.fillStyle = 'rgba(34,44,52,.9)'; ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1.5; ctx.stroke();
  rr(ctx, x + 10, y + 10, 120, 98, 10); ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
  ctx.save(); ctx.translate(x + 10, y + 10); rr(ctx, 0, 0, 120, 98, 10); ctx.clip(); DIAG[card.kind](ctx, t - card.t0); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = `700 ${card.title.length > 15 ? 22 : 25}px ${FONT}`; ctx.textBaseline = 'top'; ctx.fillText(card.title, x + 146, y + 18);
  ctx.font = `500 18px ${FONT}`; ctx.fillStyle = '#c9d1d8';
  card.legend.forEach((l, i) => { ctx.fillStyle = [CY, YE][i]; ctx.fillRect(x + 146, y + 62 + i * 26, 14, 3); ctx.fillStyle = '#c9d1d8'; ctx.fillText(l, x + 168, y + 53 + i * 26); });
  ctx.restore();
}

// ---------- thought bubble ----------
export function drawBubble(ctx, b, t) {
  if (!b || t < b.t0 || t > b.t1 || !b.img) return;
  const a = Math.min(clamp((t - b.t0) / .3), clamp((b.t1 - t) / .3)), e = ease(a);
  const cx = b.x || 150, cy = b.y || 150, r = (b.r || 105) * (.7 + .3 * e);
  ctx.save(); ctx.globalAlpha = e; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff';
  ctx.beginPath(); for (let i = 0; i < 9; i++) { const ang = i / 9 * 6.28; ctx.moveTo(cx + Math.cos(ang) * r * .82 + r * .3, cy + Math.sin(ang) * r * .62); ctx.arc(cx + Math.cos(ang) * r * .82, cy + Math.sin(ang) * r * .62, r * .3, 0, 7); }
  ctx.fill(); ctx.beginPath(); ctx.ellipse(cx, cy, r * .95, r * .72, 0, 0, 7); ctx.fill();
  const tx = b.tailX || cx + 70, ty = b.tailY || cy + 120;
  [[.55, 16], [.8, 10], [1, 6]].forEach(([k, rr2]) => { ctx.beginPath(); ctx.arc(cx + (tx - cx) * k, cy + r * .6 + (ty - cy - r * .6) * k, rr2, 0, 7); ctx.fill(); });
  ctx.shadowBlur = 0; ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, r * .86, r * .64, 0, 0, 7); ctx.clip();
  const iw = r * 1.9, ih = iw * b.img.height / b.img.width; ctx.drawImage(b.img, cx - iw / 2, cy - ih / 2, iw, ih); ctx.restore();
  ctx.restore();
}
