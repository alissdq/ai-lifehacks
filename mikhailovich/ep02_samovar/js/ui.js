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
  ctx.fillStyle = '#fff'; ctx.font = `700 ${card.title.length > 16 ? 21 : 25}px ${FONT}`; ctx.textBaseline = 'top'; ctx.fillText(card.title, x + 146, y + 18);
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
