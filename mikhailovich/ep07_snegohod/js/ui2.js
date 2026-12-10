// Series UI v2 (own identity): condensed subtitles with the spoken word in yellow, yellow string tags pinned to 3D
// points, white blueprint dimension lines, and the "ПРОВЕРЕНО МИХАЛЫЧЕМ" stamp.
import { clamp, easeBack, rnd } from './util.js';

export const UI_W = 720, UI_H = 1280;
export const SUB_FONT = '"RC", "Inter", sans-serif';
const YEL = '#ffd21f';

export function buildChunks(words) {
  const chunks = []; let cur = [];
  const flush = () => { if (cur.length) chunks.push(cur); cur = []; };
  words.forEach((w, i) => {
    cur.push(w); const len = cur.map(x => x[0]).join(' ').length, next = words[i + 1];
    if (/[.!?:,]$/.test(w[0]) || len > 13 || cur.length >= 2 || (next && next[1] - w[2] > .3)) flush();
  });
  flush();
  return chunks.map((c, i) => ({ words: c, t0: c[0][1], t1: Math.min(c[c.length - 1][2] + .3, chunks[i + 1] ? chunks[i + 1][0][1] : 1e9) }));
}
export function drawSubs(ctx, chunks, t) {
  const c = chunks.find(c => t >= c.t0 - .02 && t < c.t1); if (!c) return;
  ctx.save(); ctx.font = `800 58px ${SUB_FONT}`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const parts = c.words.map((w, i) => ({ txt: w[0].toUpperCase().replace(/[,.]$/, ''), cur: t >= w[1] - .03 && (i === c.words.length - 1 || t < c.words[i + 1][1] - .03) }));
  const sp = ctx.measureText(' ').width, ws = parts.map(p => ctx.measureText(p.txt).width), total = ws.reduce((a, b) => a + b, 0) + sp * (parts.length - 1);
  let x = UI_W / 2 - total / 2; const y = UI_H * .74, pop = 1 + .1 * (1 - easeBack(clamp((t - c.t0) / .16)));
  ctx.translate(UI_W / 2, y); ctx.scale(pop, pop); ctx.translate(-UI_W / 2, -y);
  parts.forEach((p, i) => {
    ctx.lineWidth = 11; ctx.strokeStyle = '#111'; ctx.strokeText(p.txt, x, y);
    ctx.fillStyle = p.cur ? YEL : '#ffffff'; ctx.fillText(p.txt, x, y); x += ws[i] + sp;
  });
  ctx.restore();
}

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const fade = (t, t0, t1) => clamp((t - t0) / .25) * (1 - clamp((t - (t1 - .25)) / .25));

// yellow cardboard tag hanging on a string from a screen point (ax, ay)
export function drawTag(ctx, text, ax, ay, t, t0, t1, side = 1) {
  const a = fade(t, t0, t1); if (a <= 0 || !isFinite(ax)) return;
  const pop = easeBack(clamp((t - t0) / .35)), sw = Math.sin((t - t0) * 3) * .04 * (1 - clamp((t - t0) / 1.5));
  ctx.save(); ctx.globalAlpha = a; ctx.font = `800 30px ${SUB_FONT}`;
  const tw = ctx.measureText(text).width, w = tw + 54, h = 52;
  const tx = clamp(ax + side * 70, 20 + w / 2, UI_W - 20 - w / 2), ty0 = clamp(ay - 120, 90, UI_H - 200), ty = Math.abs(ty0 - UI_H * .74) < 72 ? UI_H * .74 - 92 : ty0;
  // string
  ctx.strokeStyle = 'rgba(245,240,225,.95)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + tx) / 2, ay - 20, tx - side * (w / 2 - 14), ty); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ax, ay, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke();
  ctx.translate(tx, ty); ctx.rotate(sw - side * .04); ctx.scale(pop, pop);
  // tag body with cut corners on the string side
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const x0 = -w / 2, y0 = -h / 2, c = 14; ctx.beginPath();
  if (side > 0) { ctx.moveTo(x0 + c, y0); ctx.lineTo(-x0, y0); ctx.lineTo(-x0, -y0); ctx.lineTo(x0 + c, -y0); ctx.lineTo(x0, -y0 - c); ctx.lineTo(x0, y0 + c); }
  else { ctx.moveTo(x0, y0); ctx.lineTo(-x0 - c, y0); ctx.lineTo(-x0, y0 + c); ctx.lineTo(-x0, -y0 - c); ctx.lineTo(-x0 - c, -y0); ctx.lineTo(x0, -y0); }
  ctx.closePath(); ctx.fillStyle = YEL; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 3; ctx.strokeStyle = '#1a1a1a'; ctx.stroke();
  ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(side > 0 ? x0 + 12 : -x0 - 12, 0, 5, 0, 7); ctx.fill();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, side > 0 ? 8 : -8, 2);
  ctx.restore();
}

// blueprint dimension line between two screen points, drawn on progressively, with a label in the middle
export function drawDim(ctx, label, x0, y0, x1, y1, t, t0, t1) {
  const a = fade(t, t0, t1); if (a <= 0 || !isFinite(x0 + x1)) return;
  const k = clamp((t - t0) / .5), ex = x0 + (x1 - x0) * k, ey = y0 + (y1 - y0) * k, ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang), ny = Math.cos(ang);
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(0,30,80,.7)'; ctx.shadowBlur = 6;
  ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
  for (const [px, py, on] of [[x0, y0, 1], [x1, y1, k >= 1]]) if (on) { ctx.beginPath(); ctx.moveTo(px - nx * 16, py - ny * 16); ctx.lineTo(px + nx * 16, py + ny * 16); ctx.stroke(); }
  const head = (px, py, d) => { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - Math.cos(ang - .4) * 16 * d, py - Math.sin(ang - .4) * 16 * d); ctx.lineTo(px - Math.cos(ang + .4) * 16 * d, py - Math.sin(ang + .4) * 16 * d); ctx.closePath(); ctx.fill(); };
  head(x0, y0, -1); if (k >= 1) head(x1, y1, 1);
  if (k >= 1 && label) { ctx.font = `800 30px ${SUB_FONT}`; const tw = ctx.measureText(label).width; let mx = (x0 + x1) / 2 + nx * 30, my = (y0 + y1) / 2 + ny * 30;
    mx = clamp(mx, tw / 2 + 28, UI_W - tw / 2 - 28);
    if (Math.abs(my - UI_H * .74) < 80) my = UI_H * .74 - 84;
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(18,40,86,.85)'; rr(ctx, mx - tw / 2 - 12, my - 21, tw + 24, 42, 8); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, mx, my + 1); }
  ctx.restore();
}

// red rubber stamp slammed onto the frame (pre-drawn once on its own canvas, worn ink knocked out there)
let STAMP = null;
function stampCanvas() {
  if (STAMP) return STAMP; const c = document.createElement('canvas'); c.width = 520; c.height = 190; const g = c.getContext('2d'); g.translate(260, 95);
  const col = '#e3262b'; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 7; rr(g, -250, -86, 500, 172, 14); g.stroke(); g.lineWidth = 3; rr(g, -236, -72, 472, 144, 10); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 70px ${SUB_FONT}`; g.fillText('ПРОВЕРЕНО', 0, -20); g.font = `800 44px ${SUB_FONT}`; g.fillText('МИХАЛЫЧЕМ', 0, 40);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i++) { g.globalAlpha = .5 + rnd(i) * .5; g.beginPath(); g.arc(-250 + rnd(i + 1) * 500, -86 + rnd(i + 2) * 172, .8 + rnd(i + 3) * 3.2, 0, 7); g.fill(); }
  return (STAMP = c);
}
export function drawStamp(ctx, t, t0, t1) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const k = clamp((t - t0) / .22), sc = 2.4 - 1.4 * (k * k), sh = t - t0 < .4 ? Math.sin((t - t0) * 90) * 6 * (1 - clamp((t - t0 - .22) / .18)) : 0;
  ctx.save(); ctx.globalAlpha = a * Math.min(1, k * 1.5); ctx.translate(UI_W / 2 + sh, UI_H * .36); ctx.rotate(-.18); ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6; ctx.drawImage(stampCanvas(), -260, -95); ctx.restore();
}
