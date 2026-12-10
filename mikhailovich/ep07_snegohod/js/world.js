// Ep06 world: a dacha at night and the cellar under it, built as a cutaway (the ground is sliced at z = CUT).
// Units are metres; the character faces +z; the camera usually looks toward -z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, pbr, M, mesh, box, cyl, sph, canvasTex, rnd, loadModel, model } from './util.js';
import { addOutline } from './mikh3.js';

export const CUT = 1.2;                                     // front face of the earth
export const CELL = { x0: -1.7, x1: 1.7, y0: -2.78, y1: -.4, z0: -1.6, z1: CUT }; // cellar interior
export const HATCH = { x: 1.0, z: CUT - .36, w: .72, d: .72 };   // opening in the earth roof, sliced by the cut so the shaft shows in section
export const LADX0 = HATCH.x + HATCH.w / 2 - .06 - (-CELL.y0) * Math.tan(.2);   // ladder foot x; x at height y: ladX(y)
export const ladX = y => LADX0 + (y - CELL.y0) * Math.tan(.2);
export const SHADOW_LAYER = 1;                              // shadow-only blockers live here

export function preloadWorld() {
  ['wooden_barrels_01', 'old_tyre', 'metal_jerrycan', 'painted_wooden_bench', 'wooden_crate_01'].forEach(loadModel);
}

const finish = (g, px = 2) => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); addOutline(g, px); return g; };
const woodTex = (base = '#a77b4c', seed = 0) => canvasTex(64, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(50,25,8,${.1 + rnd(i + seed) * .22})`; g.lineWidth = 1 + rnd(i + 1 + seed) * 1.5; g.beginPath(); const x = rnd(i + 2 + seed) * w; g.moveTo(x, 0); g.bezierCurveTo(x + 4, h * .3, x - 4, h * .6, x + 2, h); g.stroke(); }
  for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(40,20,5,.45)'; g.beginPath(); g.ellipse(rnd(i + 9 + seed) * w, rnd(i + 19 + seed) * h, 3, 6, 0, 0, 7); g.fill(); } });
const woodM = (base, seed) => new THREE.MeshStandardMaterial({ map: woodTex(base, seed), roughness: .85 });

// ---------------------------------------------------------------- the cut face (soil cross-section)
function earthTex() {
  const X0 = -9, X1 = 9, Y0 = -6, PW = 3072, PH = 1024, px = x => (x - X0) / (X1 - X0) * PW, py = y => -y / -Y0 * PH, S = PW / (X1 - X0);
  const draw = (g) => {
    const gr = g.createLinearGradient(0, 0, 0, PH);
    gr.addColorStop(0, '#2c1d13'); gr.addColorStop(.1, '#3a2717'); gr.addColorStop(.22, '#5b3e26'); gr.addColorStop(.45, '#6a4a2e'); gr.addColorStop(.7, '#4f3722'); gr.addColorStop(1, '#2a1c12');
    g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    // wavy strata
    for (let k = 0; k < 14; k++) { const y0 = (.08 + k * .066) * PH; g.strokeStyle = `rgba(${k % 2 ? '30,18,8' : '140,105,70'},${.12 + rnd(k) * .12})`; g.lineWidth = 4 + rnd(k + 3) * 14; g.beginPath();
      for (let x = 0; x <= PW; x += 32) g.lineTo(x, y0 + Math.sin(x * .004 + k) * 10 + Math.sin(x * .013 + k * 3) * 5); g.stroke(); }
    // grain
    for (let i = 0; i < 90000; i++) { const v = rnd(i * 1.3) ; g.fillStyle = v > .5 ? `rgba(170,130,90,${(v - .5) * .5})` : `rgba(15,8,3,${(.5 - v) * .6})`; g.fillRect(rnd(i + .7) * PW, rnd(i + .3) * PH, 1 + rnd(i + .9) * 3, 1 + rnd(i + .1) * 2); }
    // stones
    for (let i = 0; i < 520; i++) { const x = rnd(i + 11) * PW, y = (.12 + rnd(i + 12) * .88) * PH, r = (2 + Math.pow(rnd(i + 13), 3) * 26) * (S / 170), a = rnd(i + 14) * 3;
      const c = 80 + rnd(i + 15) * 70 | 0, tint = rnd(i + 16) > .6 ? [c + 20, c, c - 20] : [c, c, c + 5];
      g.fillStyle = 'rgba(10,6,3,.55)'; g.beginPath(); g.ellipse(x + r * .25, y + r * .3, r * 1.25, r * .8, a, 0, 7); g.fill();
      g.fillStyle = `rgb(${tint})`; g.beginPath(); g.ellipse(x, y, r * 1.2, r * .75, a, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(x - r * .35, y - r * .25, r * .5, r * .25, a, 0, 7); g.fill(); }
    // roots: fine ones everywhere near the top, thick ones under the apple tree (x≈3)
    const root = (x, y, len, w, ang, depth, seed) => { g.strokeStyle = `rgba(${150 + rnd(seed) * 40},${115 + rnd(seed + 1) * 30},80,.85)`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y);
      let cx = x, cy = y, a = ang; for (let s = 0; s < 12; s++) { a += (rnd(seed + s) - .5) * .5; cx += Math.cos(a) * len / 12; cy += Math.sin(a) * len / 12; g.lineTo(cx, cy); } g.stroke();
      g.strokeStyle = 'rgba(30,15,5,.5)'; g.lineWidth = w * .35; g.stroke();
      if (depth > 0) for (let b = 0; b < 3; b++) { const f = .3 + rnd(seed + 40 + b) * .6; root(x + (cx - x) * f, y + (cy - y) * f, len * .55, w * .55, a + (rnd(seed + 50 + b) - .5) * 1.6, depth - 1, seed * 3 + b + 7); } };
    for (let i = 0; i < 140; i++) root(rnd(i + 70) * PW, (.12 + rnd(i + 71) * .05) * PH, 30 + rnd(i + 72) * 90, 1 + rnd(i + 73) * 2, Math.PI / 2 + (rnd(i + 74) - .5) * 1.6, 1, i * 13);
    for (let i = 0; i < 7; i++) root(px(3.0) + (rnd(i) - .5) * 60, py(-.15), 200 + rnd(i + 1) * 260, 9 + rnd(i + 2) * 8, Math.PI / 2 + (i - 3) * .35, 2, 500 + i * 31);
    // dark sod line + snow layer on top
    g.fillStyle = '#1e140c'; g.fillRect(0, py(-.16), PW, py(-.22) - py(-.16));
    for (let x = 0; x < PW; x += 3) { const d = py(-.13 - Math.sin(x * .02) * .01 - rnd(x) * .012); const sg = g.createLinearGradient(0, 0, 0, d); sg.addColorStop(0, '#f4f7ff'); sg.addColorStop(.75, '#d5def5'); sg.addColorStop(1, '#a9b5d8'); g.fillStyle = sg; g.fillRect(x, 0, 3, d); }
    // disturbed darker soil around the cellar walls
    g.fillStyle = 'rgba(20,12,6,.35)'; g.fillRect(px(-2.3), py(-.2), px(2.3) - px(-2.3), py(-3.1) - py(-.2));
  };
  const t = canvasTex(PW, PH, draw); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / (X1 - X0), 1 / -Y0); t.offset.set(-X0 / (X1 - X0), 1);
  const b = canvasTex(PW, PH, draw, false); b.wrapS = b.wrapT = THREE.ClampToEdgeWrapping; b.repeat.copy(t.repeat); b.offset.copy(t.offset);
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 3, roughness: .97, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .32 });
}

// ---------------------------------------------------------------- props
// kerosene hurricane lantern ("летучая мышь"); origin at the bottom; bail top at userData.bail
export function makeLantern() {
  const g = new THREE.Group(), tin = M(0xa3352a, { roughness: .55, metalness: .3 }), wire = M(0x6b6b6b, { metalness: .8, roughness: .4 });
  const tank = mesh(new THREE.LatheGeometry([0, .06, .068, .07, .066, .04, .03].map((r, i) => new THREE.Vector2(r, [0, 0, .01, .03, .055, .07, .075][i])), 24), tin, 0, 0, 0, g);
  const glass = mesh(new THREE.LatheGeometry([.03, .045, .056, .058, .05, .034, .028].map((r, i) => new THREE.Vector2(r, .075 + i * .022)), 24), new THREE.MeshStandardMaterial({ color: 0xfff3d8, transparent: true, opacity: .28, roughness: .05, emissive: 0xff9a3a, emissiveIntensity: .35, depthWrite: false }), 0, 0, 0, g);
  glass.userData.noOutline = true;
  const flame = mesh(new THREE.SphereGeometry(.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), 0, .12, 0, g, false); flame.scale.set(1, 2.1, 1); flame.userData.noOutline = true;
  mesh(cyl(.04, .05, .035, 20), tin, 0, .222, 0, g); mesh(cyl(.016, .03, .03, 16), tin, 0, .25, 0, g);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .4; mesh(cyl(.0035, .0035, .15, 5), wire, Math.cos(a) * .064, .148, Math.sin(a) * .064, g); }
  for (const s of [-1, 1]) { const tb = mesh(cyl(.006, .006, .2, 6), tin, s * .078, .12, 0, g); tb.rotation.z = s * .08; }
  const bail = mesh(new THREE.TorusGeometry(.08, .004, 5, 20, Math.PI), wire, 0, .23, 0, g);
  g.userData = { flame: V(0, .12, 0), bail: V(0, .31, 0), flameMesh: flame };
  return finish(g, 1.6);
}
// enamel pot with painted flowers and a blue rim (90s kitchen classic); origin at the bottom
function enamelTex() {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(180,175,160,.25)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a4f9c'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 8, w, 8);
    const flower = (cx, cy, r, col) => { for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; g.fillStyle = col; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, r * .5, r * .32, a, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(120,10,20,.6)'; for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2 + .5; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * .3, cy + Math.sin(a) * r * .3, r * .2, r * .1, a, 0, 7); g.fill(); }
      g.fillStyle = '#f2c230'; g.beginPath(); g.arc(cx, cy, r * .2, 0, 7); g.fill(); };
    const leaf = (cx, cy, l, a) => { g.fillStyle = '#3f7d3a'; g.beginPath(); g.ellipse(cx, cy, l, l * .35, a, 0, 7); g.fill(); g.strokeStyle = '#2a5626'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - Math.cos(a) * l, cy - Math.sin(a) * l); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke(); };
    for (const bx of [256, 768]) { [[-60, 20, -.6], [55, 30, .7], [-20, 70, -1.2], [30, -30, .3], [-80, -20, 2.6]].forEach(([dx, dy, a]) => leaf(bx + dx, 125 + dy, 34, a));
      flower(bx - 25, 120, 46, '#d8322e'); flower(bx + 40, 95, 34, '#e9584a'); flower(bx + 10, 165, 28, '#d8322e'); flower(bx - 70, 160, 22, '#f08a2a'); }
    // chips in the enamel: small black spots with a blue-grey edge
    [[60, 18], [480, 230], [900, 40], [640, 200]].forEach(([x, y], i) => { g.fillStyle = '#5b6b85'; g.beginPath(); g.ellipse(x, y, 9 + i * 2, 6, i, 0, 7); g.fill(); g.fillStyle = '#16181c'; g.beginPath(); g.ellipse(x, y, 6 + i * 2, 3.5, i, 0, 7); g.fill(); });
  });
}
export function makeEnamelPot(r = .14, h = .17) {
  const g = new THREE.Group(), en = new THREE.MeshStandardMaterial({ map: enamelTex(), roughness: .22, metalness: 0 }), blue = M(0x2a4f9c, { roughness: .25 });
  const prof = []; for (let i = 0; i <= 12; i++) { const u = i / 12; prof.push(new THREE.Vector2(r * (.92 + .08 * Math.sin(u * Math.PI * .9)) , u * h)); }
  const body = mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(r * .88, 0), ...prof], 40), en, 0, 0, 0, g);
  mesh(new THREE.TorusGeometry(r * 1.0, .008, 8, 40), blue, 0, h, 0, g).rotation.x = Math.PI / 2;
  const lid = mesh(new THREE.LatheGeometry([0, .2, .5, .8, 1].map(u => new THREE.Vector2(r * 1.02 * (1 - u), h + .004 + Math.sin(u * Math.PI / 2) * .028 * (1 - u * .4))), 40), new THREE.MeshStandardMaterial({ map: enamelTex(), roughness: .22 }), 0, 0, 0, g);
  mesh(new THREE.TorusGeometry(r * 1.02, .006, 6, 40), blue, 0, h + .004, 0, g).rotation.x = Math.PI / 2;
  mesh(cyl(.016, .022, .022, 16), blue, 0, h + .042, 0, g); mesh(sph(.018, 14), blue, 0, h + .055, 0, g);
  for (const s of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(.03, .008, 6, 14, Math.PI), blue, s * (r + .012), h * .78, 0, g); hd.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0); hd.rotation.x = 0; hd.rotation.z = 0; hd.rotateY(0); }
  return finish(g, 1.6);
}
// glass jar with contents (pickles / tomatoes / jam); origin at the bottom
const jarContentTex = (kind) => canvasTex(256, 256, (g, w, h) => {
  const base = { pick: '#6f7d2e', tom: '#b8452a', jam: '#7a1f22', apr: '#d0812a' }[kind]; g.fillStyle = base; g.fillRect(0, 0, w, h);
  if (kind === 'pick') { for (let i = 0; i < 26; i++) { const x = rnd(i) * w, y = rnd(i + 1) * h; g.fillStyle = rnd(i + 2) > .5 ? '#4f5c1c' : '#88963c'; g.beginPath(); g.ellipse(x, y, 16, 46, (rnd(i + 3) - .5) * .6, 0, 7); g.fill();
      g.fillStyle = 'rgba(30,40,8,.5)'; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(x + (rnd(i * 9 + k) - .5) * 20, y + (rnd(i * 9 + k + 1) - .5) * 70, 2, 0, 7); g.fill(); } }
    for (let i = 0; i < 12; i++) { g.strokeStyle = '#2f4a1a'; g.lineWidth = 3; g.beginPath(); const x = rnd(i + 40) * w; g.moveTo(x, rnd(i + 41) * h); g.lineTo(x + 30, rnd(i + 42) * h); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = '#efe6c8'; g.beginPath(); g.arc(rnd(i + 60) * w, rnd(i + 61) * h, 7, 0, 7); g.fill(); } }
  else if (kind === 'tom') { for (let i = 0; i < 14; i++) { const x = rnd(i) * w, y = rnd(i + 1) * h, r = 30 + rnd(i + 2) * 14; const rg = g.createRadialGradient(x - r * .3, y - r * .3, 2, x, y, r); rg.addColorStop(0, '#f07a4e'); rg.addColorStop(1, '#8e2a18'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    for (let i = 0; i < 8; i++) { g.strokeStyle = '#3d5a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(rnd(i + 30) * w, rnd(i + 31) * h); g.lineTo(rnd(i + 32) * w, rnd(i + 33) * h); g.stroke(); } }
  else { for (let i = 0; i < 40; i++) { g.fillStyle = kind === 'jam' ? 'rgba(160,40,40,.5)' : 'rgba(240,170,70,.5)'; g.beginPath(); g.arc(rnd(i) * w, rnd(i + 1) * h, 6 + rnd(i + 2) * 12, 0, 7); g.fill(); } }
});
const labelTex = (txt, seed) => canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#efe7cf'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(150,120,70,.25)'; for (let i = 0; i < 200; i++) g.fillRect(rnd(i + seed) * w, rnd(i + seed + 1) * h, 2, 2);
  g.fillStyle = '#2b3a7a'; g.font = 'italic 700 40px serif'; g.textAlign = 'center'; g.save(); g.translate(w / 2, h / 2 + 14); g.rotate((rnd(seed) - .5) * .12); g.fillText(txt, 0, 0); g.restore(); });
const glassM = new THREE.MeshStandardMaterial({ color: 0xd8f0e0, transparent: true, opacity: .25, roughness: .04, metalness: .1, depthWrite: false });
export function makeJar(kind, r = .075, h = .22, label, seed = 1) {
  const g = new THREE.Group();
  const prof = [[0, 0], [r * .92, 0], [r, .01], [r, h * .78], [r * .8, h * .9], [r * .68, h * .94], [r * .68, h]].map(([a, b]) => new THREE.Vector2(a, b));
  const gl = mesh(new THREE.LatheGeometry(prof, 28), glassM, 0, 0, 0, g, false); gl.userData.noOutline = true; gl.renderOrder = 2;
  const fill = kind === 'jam' || kind === 'apr' ? .82 : .86;
  mesh(new THREE.CylinderGeometry(r * .93, r * .93, h * .78 * fill, 24), new THREE.MeshStandardMaterial({ map: jarContentTex(kind), roughness: .35 }), 0, h * .78 * fill / 2 + .006, 0, g);
  if (kind === 'pick' || kind === 'tom') mesh(new THREE.CylinderGeometry(r * .7, r * .7, h * .1, 24), new THREE.MeshStandardMaterial({ color: 0xc7c48a, transparent: true, opacity: .55, roughness: .1 }), 0, h * .86, 0, g, false).userData.noOutline = true;
  if (kind === 'jam' || kind === 'apr') { // cloth cover tied with string
    const cl = mesh(new THREE.CylinderGeometry(r * .78, r * .95, .03, 24, 1, true), new THREE.MeshStandardMaterial({ map: canvasTex(128, 32, (c, w, hh) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { c.fillStyle = (x + y) % 2 ? '#c63a3a' : '#f2ece0'; c.fillRect(x * 8, y * 8, 8, 8); } }), roughness: .9, side: THREE.DoubleSide }), 0, h - .005, 0, g);
    mesh(new THREE.CircleGeometry(r * .72, 24), new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c) => { for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { c.fillStyle = (x + y) % 2 ? '#c63a3a' : '#f2ece0'; c.fillRect(x * 8, y * 8, 8, 8); } }), roughness: .9 }), 0, h + .012, 0, g).rotation.x = -Math.PI / 2;
    mesh(new THREE.TorusGeometry(r * .7, .003, 4, 24), M(0xd8cfb0), 0, h - .01, 0, g).rotation.x = Math.PI / 2;
  } else { mesh(cyl(r * .72, r * .72, .018, 24), M(0xb39a58, { metalness: .45, roughness: .55 }), 0, h + .006, 0, g); }
  if (label) { const lb = mesh(new THREE.PlaneGeometry(r * 1.3, r * .65), new THREE.MeshStandardMaterial({ map: labelTex(label, seed), roughness: .9 }), 0, h * .42, r + .002, g, false); lb.userData.noOutline = true; }
  return finish(g, 1.3);
}
// wooden slat crate full of potatoes; origin at the bottom centre
const potTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#a7804e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(90,60,30,.5)' : 'rgba(200,170,120,.4)'; g.beginPath(); g.arc(rnd(i + 1) * w, rnd(i + 2) * h, 1 + rnd(i + 3) * 3, 0, 7); g.fill(); } for (let i = 0; i < 6; i++) { g.fillStyle = '#5a3c1c'; g.beginPath(); g.arc(rnd(i + 50) * w, rnd(i + 51) * h, 2.5, 0, 7); g.fill(); } });
const potatoM = new THREE.MeshStandardMaterial({ map: potTex, roughness: .95 });
export function makePotato(seed) { const m = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), potatoM); m.scale.set(1 + rnd(seed) * .5, .75 + rnd(seed + 1) * .2, .8 + rnd(seed + 2) * .25); m.rotation.set(rnd(seed + 3) * 3, rnd(seed + 4) * 3, 0); m.castShadow = m.receiveShadow = true; return m; }
export function makeCrate(w = .6, d = .4, h = .32, seed = 0) {
  const g = new THREE.Group(), wd = woodM('#b48a58', seed);
  for (const x of [-1, 1]) for (const z of [-1, 1]) mesh(box(.04, h, .04), wd, x * (w / 2 - .02), h / 2, z * (d / 2 - .02), g);
  for (let k = 0; k < 3; k++) { const y = .05 + k * (h - .08) / 2; for (const z of [-1, 1]) mesh(box(w, .06, .015), wd, 0, y, z * d / 2, g).rotation.z = (rnd(seed + k + z) - .5) * .02; for (const x of [-1, 1]) mesh(box(.015, .06, d), wd, x * w / 2, y, 0, g); }
  mesh(box(w, .015, d), wd, 0, .008, 0, g);
  for (let i = 0; i < 46; i++) { const p = makePotato(seed * 100 + i); const lay = i < 26 ? 0 : 1; p.position.set((rnd(seed + i * 3) - .5) * (w - .1), h * (.55 + lay * .25) + rnd(seed + i * 5) * .03, (rnd(seed + i * 7) - .5) * (d - .1)); g.add(p); }
  mesh(box(w - .04, h * .55, d - .04), M(0x6e5434, { roughness: 1 }), 0, h * .3, 0, g); // packed potatoes below the top layers
  return finish(g, 1.6);
}
export function makeSack() {
  const g = new THREE.Group(), burl = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#9a8158'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) { c.fillStyle = 'rgba(60,45,25,.35)'; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(50,35,15,.25)'; c.beginPath(); c.arc(rnd(i) * w, rnd(i + 1) * h, 6 + rnd(i + 2) * 10, 0, 7); c.fill(); } }), roughness: 1 });
  const bd = mesh(new THREE.SphereGeometry(.22, 20, 16), burl, 0, .26, 0, g); bd.scale.set(1, 1.25, .85);
  const pos = bd.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setX(i, pos.getX(i) * (1 + Math.sin(i * 1.7) * .03)); if (y < -.15) pos.setY(i, -.15 + (y + .15) * .3); } bd.geometry.computeVertexNormals();
  mesh(cyl(.05, .08, .1, 12), burl, 0, .55, 0, g); mesh(new THREE.TorusGeometry(.052, .008, 5, 14), M(0x5a4628), 0, .53, 0, g).rotation.x = Math.PI / 2;
  mesh(cyl(.07, .04, .07, 12), burl, 0, .62, 0, g);
  return finish(g, 1.6);
}
// galvanised bucket with a wire bail; origin at the bottom
export function makeBucket() {
  const g = new THREE.Group(), zinc = new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#9aa1a8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const v = 120 + rnd(i) * 90 | 0; c.fillStyle = `rgb(${v},${v + 4},${v + 8})`; c.beginPath(); const x = rnd(i + 1) * w, y = rnd(i + 2) * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x + (rnd(i * 5 + k) - .5) * 40, y + (rnd(i * 5 + k + 9) - .5) * 30); c.fill(); } }), metalness: .75, roughness: .42 });
  mesh(new THREE.LatheGeometry([[0, 0], [.105, 0], [.108, .01], [.14, .27], [.15, .28]].map(([a, b]) => new THREE.Vector2(a, b)), 32), zinc, 0, 0, 0, g).material.side = THREE.DoubleSide;
  for (const y of [.08, .19]) mesh(new THREE.TorusGeometry(.115 + y * .12, .004, 5, 32), zinc, 0, y, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(.15, .006, 6, 32), zinc, 0, .28, 0, g).rotation.x = Math.PI / 2;
  const bail = mesh(new THREE.TorusGeometry(.15, .004, 5, 24, Math.PI), M(0x777777, { metalness: .8, roughness: .4 }), 0, .28, 0, g); bail.rotation.y = .3; bail.rotation.x = -.9;
  return finish(g, 1.6);
}
// 70s valve radio: veneer box with a cloth grille, a dial and two knobs
export function makeRadio() {
  const g = new THREE.Group(), ven = woodM('#5a3418', 7);
  mesh(new RoundedBoxGeometry(.44, .26, .2, 3, .02), ven, 0, .13, 0, g);
  const face = mesh(new THREE.PlaneGeometry(.4, .22), new THREE.MeshStandardMaterial({ map: canvasTex(400, 220, (c, w, h) => {
    c.fillStyle = '#3a2010'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9b48a'; c.fillRect(14, 14, 230, 192);
    for (let i = 14; i < 244; i += 4) { c.fillStyle = 'rgba(90,70,40,.35)'; c.fillRect(i, 14, 1, 192); } for (let i = 14; i < 206; i += 4) { c.fillStyle = 'rgba(90,70,40,.3)'; c.fillRect(14, i, 230, 1); }
    c.fillStyle = '#e9ddb4'; c.fillRect(258, 18, 128, 80); c.fillStyle = '#222'; c.font = '700 13px sans-serif'; ['ДВ', 'СВ', 'КВ', 'УКВ'].forEach((s, i) => { c.fillText(s, 262, 34 + i * 18); for (let k = 0; k < 9; k++) c.fillRect(296 + k * 10, 26 + i * 18, 1, 8); });
    c.fillStyle = '#c0301e'; c.fillRect(330, 20, 2, 76); c.fillStyle = '#d9c9a0'; c.font = 'italic 700 18px serif'; c.fillText('Океан', 290, 130);
  }), roughness: .6 }), 0, .13, .101, g, false); face.userData.noOutline = true;
  for (const x of [.13, .18]) mesh(cyl(.022, .022, .025, 16), M(0x1a1612, { roughness: .4 }), x, .06, .11, g).rotation.x = Math.PI / 2;
  const ant = mesh(cyl(.003, .003, .36, 5), M(0xcccccc, { metalness: .9, roughness: .2 }), -.16, .4, -.06, g); ant.rotation.z = .5;
  return finish(g, 1.6);
}
// wall calendar 1996
export function makeCalendar() {
  const tex = canvasTex(300, 420, (c, w, h) => {
    c.fillStyle = '#f1ead6'; c.fillRect(0, 0, w, h);
    const sky = c.createLinearGradient(0, 20, 0, 190); sky.addColorStop(0, '#6aa0d8'); sky.addColorStop(1, '#d7e6f0'); c.fillStyle = sky; c.fillRect(20, 20, w - 40, 170);
    c.fillStyle = '#3a6b3a'; c.beginPath(); c.moveTo(20, 190); c.lineTo(110, 90); c.lineTo(170, 150); c.lineTo(220, 100); c.lineTo(w - 20, 190); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(95, 107); c.lineTo(110, 90); c.lineTo(125, 107); c.fill();
    c.fillStyle = '#b02020'; c.font = '900 46px serif'; c.textAlign = 'center'; c.fillText('1996', w / 2, 240);
    c.fillStyle = '#222'; c.font = '700 20px sans-serif'; c.fillText('ДЕКАБРЬ', w / 2, 268); c.font = '15px sans-serif';
    for (let d = 1; d <= 31; d++) { const k = d + 6, x = 38 + (k % 7) * 37, y = 296 + Math.floor(k / 7) * 24; c.fillStyle = k % 7 === 6 ? '#b02020' : '#222'; c.fillText(String(d), x, y); }
    c.strokeStyle = '#b02020'; c.lineWidth = 2; c.beginPath(); c.arc(38 + (16 % 7) * 37, 296 + Math.floor(16 / 7) * 24 - 5, 13, 0, 7); c.stroke();
    for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(120,90,40,.08)'; c.fillRect(rnd(i) * w, rnd(i + 1) * h, 4, 4); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .42), new THREE.MeshStandardMaterial({ map: tex, roughness: .9, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}
export function makeTable() {
  const g = new THREE.Group(), wd = woodM('#8a6036', 4);
  const cloth = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#eef0f2'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 32) { c.fillStyle = 'rgba(70,120,190,.35)'; c.fillRect(i, 0, 14, h); c.fillRect(0, i, w, 14); }
    for (let i = 0; i < 14; i++) { const x = rnd(i) * w, y = rnd(i + 1) * h; c.fillStyle = '#c3262d'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.arc(x + 11, y + 3, 7, 0, 7); c.fill(); c.strokeStyle = '#2f6a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 6); c.quadraticCurveTo(x + 6, y - 20, x + 14, y - 22); c.lineTo(x + 11, y - 3); c.stroke(); } }), roughness: .35 });
  mesh(box(.72, .03, .5), cloth, 0, .72, 0, g); mesh(box(.74, .07, .52), cloth, 0, .69, 0, g).scale.set(1, 1, 1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) mesh(box(.045, .66, .045), wd, x * .31, .33, z * .2, g);
  mesh(box(.62, .05, .03), wd, 0, .6, .2, g); mesh(box(.62, .05, .03), wd, 0, .6, -.2, g);
  return finish(g, 1.6);
}
export function makeStool() {
  const g = new THREE.Group(), wd = woodM('#9a6c3c', 5);
  mesh(cyl(.17, .17, .035, 24), wd, 0, .45, 0, g);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, l = mesh(cyl(.018, .022, .46, 8), wd, Math.cos(a) * .11, .22, Math.sin(a) * .11, g); l.rotation.set(Math.sin(a) * .12, 0, -Math.cos(a) * .12); }
  return finish(g, 1.6);
}
export function makeLadder(h = 2.9) {
  const g = new THREE.Group(), wd = woodM('#8f6a40', 8);
  for (const x of [-.2, .2]) mesh(box(.05, h, .07), wd, x, h / 2, 0, g);
  for (let y = .25; y < h - .1; y += .3) mesh(cyl(.02, .02, .42, 8), wd, 0, y, 0, g).rotation.z = Math.PI / 2;
  return finish(g, 1.6);
}

// ---------------------------------------------------------------- outdoor pieces
function windowTex() {
  return canvasTex(256, 288, (c, w, h) => {
    const rg = c.createRadialGradient(w / 2, h * .55, 10, w / 2, h * .55, w * .7); rg.addColorStop(0, '#ffe3a6'); rg.addColorStop(.6, '#f7ae58'); rg.addColorStop(1, '#b96428'); c.fillStyle = rg; c.fillRect(0, 0, w, h);
    // lace curtains at the bottom half and drapes on the sides
    c.fillStyle = 'rgba(255,245,225,.55)'; c.fillRect(0, h * .55, w, h * .45); c.fillStyle = 'rgba(200,150,90,.5)'; for (let x = 0; x < w; x += 10) for (let y = h * .55; y < h; y += 10) { c.beginPath(); c.arc(x + 5, y + 5, 3, 0, 7); c.fill(); }
    for (const s of [0, 1]) { const x = s ? w - 46 : 0; const dg = c.createLinearGradient(x, 0, x + 46, 0); dg.addColorStop(0, '#8e2a20'); dg.addColorStop(.5, '#c4503a'); dg.addColorStop(1, '#7a2016'); c.fillStyle = dg; c.fillRect(x, 0, 46, h); }
    c.fillStyle = '#5a3a20'; c.fillRect(w * .6, h * .4, 34, 30); c.fillStyle = '#2f6a2a'; c.beginPath(); c.arc(w * .6 + 17, h * .38, 22, 0, 7); c.fill(); // geranium pot on the sill
    c.fillStyle = '#c52f2f'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(w * .6 + 6 + k * 6, h * .3 + (k % 2) * 6, 5, 0, 7); c.fill(); }
    c.fillStyle = '#f4f0e6'; c.fillRect(w / 2 - 5, 0, 10, h); c.fillRect(0, h * .36, w, 10);
  });
}
export function makeHouse(o = {}) {
  const g = new THREE.Group(); const W2 = o.w ?? 5.2, D = 3.2, Hh = 2.6;
  const wall = pbr('blue_painted_planks', 2.5, 1.4, o.tint ? { color: o.tint } : {}); const trim = M(0xf2efe6, { roughness: .6 });
  mesh(box(W2, Hh, D), wall, 0, Hh / 2 + .25, 0, g);
  mesh(box(W2 + .1, .3, D + .1), pbr('red_brick_03', 3, .2, { color: 0x9a8a80 }), 0, .15, 0, g); // brick base
  const roofM = pbr('roof_07', 3, 1.2, { color: 0x8a8f96 }), snowM = pbr('snow_02', 3, 1, { color: 0xf2f5ff });
  const run = D / 2 + .35, ang = .62, L = run / Math.cos(ang), rise = (D / 2) * Math.tan(ang);
  for (const s of [-1, 1]) {
    const r = mesh(box(W2 + .6, .07, L), roofM, 0, Hh + .25 + rise / 2 - .08, s * (run / 2 - .17), g); r.rotation.x = s * ang;
    const sn = mesh(box(W2 + .64, .1, L * .96), snowM, 0, Hh + .25 + rise / 2 - .0, s * (run / 2 - .15), g); sn.rotation.x = s * ang;
    const sh = new THREE.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(0, rise); sh.closePath();
    const gab = mesh(new THREE.ShapeGeometry(sh), pbr('weathered_plank_siding', .6, .4), s * W2 / 2 + s * .001, Hh + .25, 0, g); gab.rotation.y = s * Math.PI / 2;
    // little attic window in the gable
  }
  // chimney
  mesh(box(.5, 1.4, .5), pbr('red_brick_03', .6, 1.3), -1.2, Hh + rise + .2, -.4, g); mesh(box(.6, .08, .6), snowM, -1.2, Hh + rise + .92, -.4, g);
  // front windows with carved white frames (nalichniki)
  const wt = windowTex(); const glow = new THREE.MeshStandardMaterial({ map: wt, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: o.dark ? .08 : 1.25, roughness: .2 });
  for (const x of [-1.6, .1]) {
    mesh(new THREE.PlaneGeometry(.9, 1.0), glow, x, 1.65, D / 2 + .012, g, false);
    for (const dx of [-.5, .5]) mesh(box(.1, 1.2, .05), trim, x + dx, 1.65, D / 2 + .03, g);
    mesh(box(1.2, .1, .08), trim, x, 1.12, D / 2 + .05, g); const top = new THREE.Shape(); top.moveTo(-.65, 0); top.lineTo(.65, 0); top.lineTo(.4, .18); top.lineTo(0, .3); top.lineTo(-.4, .18); top.closePath();
    mesh(new THREE.ExtrudeGeometry(top, { depth: .04, bevelEnabled: false }), trim, x, 2.2, D / 2 + .02, g);
    for (const s of [-1, 1]) { const sh = mesh(box(.42, 1.04, .03), pbr('green_rough_planks', .4, 1, { color: 0x6aa070 }), x + s * .74, 1.65, D / 2 + .04, g); }
    mesh(box(1.0, .05, .14), snowM, x, 1.12 + .07, D / 2 + .08, g); // snow on the sill
  }
  // door + porch
  mesh(box(.9, 1.95, .06), pbr('brown_planks_05', .6, 1.2), 1.6, 1.25, D / 2 + .02, g); mesh(sph(.03, 10), M(0xc9a64a, { metalness: .8, roughness: .3 }), 1.9, 1.2, D / 2 + .07, g);
  for (let k = 0; k < 3; k++) { mesh(box(1.3, .14, .32), pbr('weathered_planks', 1, .3), 1.6, .07 + k * .14, D / 2 + .62 - k * .26, g); mesh(box(1.32, .03, .33), snowM, 1.6, .15 + k * .14, D / 2 + .62 - k * .26, g); }
  const pl = mesh(sph(.06, 12), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), 1.6, 2.45, D / 2 + .12, g, false); pl.userData.noOutline = true;
  g.userData.porch = V(1.6, 2.45, D / 2 + .25);
  return g;
}
export function makeAppleTree() {
  const g = new THREE.Group(), bark = pbr('bark_brown_02', 1, 2, { color: 0x6a5a50 }), snowM = M(0xf4f7ff, { roughness: .9 });
  const branch = (p, dir, len, r, d, seed) => {
    const end = p.clone().addScaledVector(dir, len); const m = mesh(cyl(r * .7, r, len, 8), bark, 0, 0, 0, g); m.position.copy(p).lerp(end, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    if (dir.y > .2 && r < .06) { const s = mesh(cyl(r * .55, r * .8, len * .8, 6), snowM, 0, 0, 0, g); s.position.copy(m.position).add(V(0, r * .7, 0)); s.quaternion.copy(m.quaternion); s.scale.set(1, 1, .6); }
    if (d > 0) for (let k = 0; k < (d > 2 ? 3 : 2); k++) { const a = rnd(seed + k) * Math.PI * 2, nd = dir.clone().multiplyScalar(.7).add(V(Math.cos(a) * .7, .25 + rnd(seed + k + 5) * .5, Math.sin(a) * .7)).normalize(); branch(end, nd, len * (.62 + rnd(seed + k + 9) * .2), r * .62, d - 1, seed * 3 + k + 11); }
  };
  branch(V(0, 0, 0), V(.08, 1, .02).normalize(), 1.3, .13, 4, 3);
  const ring = mesh(new THREE.CircleGeometry(.5, 20), M(0xe5ebfb, { roughness: 1 }), 0, .01, 0, g); ring.rotation.x = -Math.PI / 2;
  return g;
}
export function makeFence(len, seed = 0) {
  const g = new THREE.Group(), pk = pbr('green_rough_planks', .3, 1, { color: 0x8aa58a }), rail = pbr('weathered_planks', 3, .1);
  const n = Math.round(len / .22);
  for (let i = 0; i <= n; i++) { const h = 1.25 + rnd(i + seed) * .08; const p = mesh(box(.11, h, .025), pk, -len / 2 + i * .22, h / 2, 0, g); p.rotation.z = (rnd(i + seed + 3) - .5) * .06;
    const cap = mesh(box(.12, .05, .045), M(0xf2f5ff, { roughness: .9 }), p.position.x, h + .02, 0, g, false); }
  for (const y of [.35, 1.0]) mesh(box(len, .08, .05), rail, 0, y, -.04, g);
  for (let x = -len / 2; x <= len / 2 + .01; x += 2.4) mesh(box(.1, 1.5, .1), rail, x, .75, -.08, g);
  return g;
}

// ---------------------------------------------------------------- build everything
export function buildWorld(scene) {
  const W = { cutFront: [], snowfall: null };
  // --- earth: snow surface with the hatch hole (z < CUT), the cut face, and the front ground used when not cutting
  const snowM = pbr('snow_02', .35, .35, { color: 0xeef2ff }); snowM.shadowSide = THREE.DoubleSide;
  const hx0 = HATCH.x - HATCH.w / 2, hx1 = HATCH.x + HATCH.w / 2, hz0 = HATCH.z - HATCH.d / 2, hz1 = HATCH.z + HATCH.d / 2;
  const sh = new THREE.Shape(); sh.moveTo(-30, -CUT); sh.lineTo(hx0, -CUT); sh.lineTo(hx0, -hz0); sh.lineTo(hx1, -hz0); sh.lineTo(hx1, -CUT); sh.lineTo(30, -CUT); sh.lineTo(30, 40); sh.lineTo(-30, 40); sh.closePath();
  const top = mesh(new THREE.ShapeGeometry(sh), snowM, 0, 0, 0, scene); top.rotation.x = -Math.PI / 2;
  // snow lip along the cut edge
  for (const [a, b] of [[-9, hx0 - .1], [hx1 + .1, 9]]) mesh(new RoundedBoxGeometry(b - a, .07, .09, 2, .03), M(0xf0f4ff, { roughness: .9 }), (a + b) / 2, -.01, CUT - .04, scene);
  // cut face with the cellar opening (walls included)
  const ef = new THREE.Shape(), ox0 = CELL.x0 - .13, ox1 = CELL.x1 + .13, oy0 = CELL.y0 - .13, oy1 = CELL.y1 + .05;
  [[-9, -6], [9, -6], [9, 0], [hx1 + .05, 0], [hx1 + .05, oy1], [ox1, oy1], [ox1, oy0], [ox0, oy0], [ox0, oy1], [hx0 - .05, oy1], [hx0 - .05, 0], [-9, 0]].forEach(([x, y], k) => k ? ef.lineTo(x, y) : ef.moveTo(x, y)); ef.closePath();
  const face = mesh(new THREE.ShapeGeometry(ef), earthTex(), 0, 0, CUT, scene); face.receiveShadow = true;
  // dark earth fill behind the face so nothing shows through the seams
  const fill = M(0x1c120b, { roughness: 1 });
  mesh(box(18, 6, 12), fill, 0, -3.01, CUT - 6.02, scene).visible = false;
  // shadow-only blocker in front of the cut: keeps the moon out of the open cut (lamp is unaffected)
  const blk = new THREE.Mesh(box(18, 6, 4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); blk.position.set(0, -3.0, CUT + 2.01); blk.castShadow = true; blk.layers.set(SHADOW_LAYER); scene.add(blk);
  const front = mesh(new THREE.PlaneGeometry(60, 40), snowM, 0, 0, CUT + 20, scene); front.rotation.x = -Math.PI / 2; W.cutFront.push(front);

  // --- cellar shell: brick walls, plank floor, plank ceiling on beams, hatch shaft
  const brick = (w, h) => pbr('red_brick_03', w / 1.1, h / 1.1, { color: 0xb0948a });
  const wy = (CELL.y0 + CELL.y1) / 2 - .04, wh = CELL.y1 - CELL.y0 + .26, wl = CELL.z1 - CELL.z0 + .12;
  for (const s of [-1, 1]) mesh(box(.12, wh, wl), brick(wl, wh), s * (CELL.x1 + .06), wy, (CELL.z0 + CELL.z1) / 2 - .06, scene);
  mesh(box(CELL.x1 - CELL.x0 + .24, wh, .12), brick(3.6, wh), 0, wy, CELL.z0 - .06, scene);
  mesh(box(CELL.x1 - CELL.x0 + .24, .13, wl), pbr('brown_planks_05', 1.2, 1.1, { color: 0x9a8270 }), 0, CELL.y0 - .065, (CELL.z0 + CELL.z1) / 2 - .06, scene);
  const plank = pbr('weathered_planks', .5, 1, { color: 0xb5a08a }); const beamM = woodM('#6a4a2a', 21);
  for (let z = CELL.z0; z < CELL.z1 - .01; z += .19) {
    const zc = z + .095;
    if (zc > hz0 - .02 && zc < hz1 + .02) { // split around the hatch
      const l0 = hx0 - CELL.x0, l1 = CELL.x1 - hx1; mesh(box(l0, .05, .18), plank, CELL.x0 + l0 / 2, CELL.y1 + .025, zc, scene); mesh(box(l1, .05, .18), plank, hx1 + l1 / 2, CELL.y1 + .025, zc, scene);
    } else mesh(box(CELL.x1 - CELL.x0, .05, .18), plank, 0, CELL.y1 + .025, zc, scene).rotation.z = (rnd(z * 10) - .5) * .004;
  }
  for (const x of [-1.1, -.1, .45, 1.55]) mesh(box(.12, .14, CELL.z1 - CELL.z0), beamM, x, CELL.y1 - .07, (CELL.z0 + CELL.z1) / 2, scene);
  for (const x of [-1.62, 1.62]) for (const z of [CELL.z0 + .08, .2]) mesh(box(.12, CELL.y1 - CELL.y0, .12), beamM, x, (CELL.y0 + CELL.y1) / 2, z, scene);
  // hatch shaft lining and frame on the surface
  const shaftM = pbr('weathered_planks', .4, .4, { color: 0x8a7a6a });
  const sy = (CELL.y1 + 0) / 2, shH = -CELL.y1 + .02;
  mesh(box(HATCH.w + .1, shH, .05), shaftM, HATCH.x, sy, hz0 - .025, scene);
  mesh(box(.05, shH, HATCH.d), shaftM, hx0 - .025, sy, HATCH.z, scene); mesh(box(.05, shH, HATCH.d), shaftM, hx1 + .025, sy, HATCH.z, scene);
  const frM = woodM('#5a4028', 31);
  mesh(box(HATCH.w + .3, .1, .14), frM, HATCH.x, .05, hz0 - .07, scene);
  mesh(box(.14, .1, HATCH.d - .01), frM, hx0 - .07, .05, HATCH.z - .005, scene); mesh(box(.14, .1, HATCH.d - .01), frM, hx1 + .07, .05, HATCH.z - .005, scene);
  // iron lid hinged on the back edge (rotation.x < 0 opens it)
  const lidPivot = new THREE.Group(); lidPivot.position.set(HATCH.x, .1, hz0 - .02); scene.add(lidPivot);
  const lid = mesh(box(HATCH.w + .14, .035, HATCH.d), pbr('rusty_metal_02', .5, .5, { color: 0x6f7a72 }), 0, .018, HATCH.d / 2, lidPivot);
  mesh(new THREE.TorusGeometry(.05, .01, 6, 14, Math.PI), M(0x3a3a3a, { metalness: .8, roughness: .4 }), 0, .04, HATCH.d * .85, lidPivot).rotation.x = 0;
  const lidSnow = mesh(new RoundedBoxGeometry(HATCH.w + .1, .05, HATCH.d - .04, 2, .02), M(0xf2f5ff, { roughness: .9 }), 0, .055, HATCH.d / 2, lidPivot);
  for (const x of [-.25, .25]) mesh(cyl(.02, .02, .08, 8), M(0x3a3a3a, { metalness: .8, roughness: .4 }), x, .02, 0, lidPivot).rotation.z = Math.PI / 2;
  addOutline(lidPivot, 1.8); W.lid = lidPivot;
  const ladG = new THREE.Group(); ladG.position.set(LADX0, CELL.y0, HATCH.z); ladG.rotation.z = -.2; scene.add(ladG); const lad = makeLadder(3.2); lad.rotation.y = Math.PI / 2; ladG.add(lad);   // leans on the right shaft wall: seen side-on in the cut

  // --- cellar dressing
  const shelfM = woodM('#9b7247', 41);
  const shelfX0 = -1.62, shelfX1 = .25, sw = shelfX1 - shelfX0, sx = (shelfX0 + shelfX1) / 2, sz = CELL.z0 + .17;
  const shelves = new THREE.Group(); scene.add(shelves);
  const kinds = ['pick', 'tom', 'jam', 'pick', 'apr', 'tom', 'pick', 'jam'], labels = { pick: 'Огурцы', tom: 'Помидоры', jam: 'Вишня', apr: 'Абрикос' };
  [.42, .92, 1.42].forEach((hy, si) => {
    const y = CELL.y0 + hy; mesh(box(sw, .035, .32), shelfM, sx, y, sz, shelves);
    for (const x of [shelfX0 + .1, sx, shelfX1 - .1]) { mesh(box(.04, .2, .04), shelfM, x, y - .11, CELL.z0 + .03, shelves); const br = mesh(box(.03, .03, .3), shelfM, x, y - .1, sz, shelves); br.rotation.x = .6; }
    let x = shelfX0 + .12;
    for (let k = 0; x < shelfX1 - .1; k++) {
      const kind = kinds[(k + si * 3) % kinds.length], big = kind === 'pick' || kind === 'tom';
      const r = big ? .075 : .05, h = big ? .23 : .13;
      const j = makeJar(kind, r, h, rnd(k + si * 10) > .35 ? labels[kind] + (big ? ' 96' : '') : null, k + si * 20);
      j.position.set(x + r, y + .018, sz + (rnd(k * 3 + si) - .5) * .08); j.rotation.y = (rnd(k + si * 7) - .5) * .5; shelves.add(j); x += r * 2 + .025 + rnd(k + si) * .03;
    }
  });
  W.shelves = shelves;
  const crate1 = makeCrate(.62, .42, .34, 1); crate1.position.set(1.15, CELL.y0, CELL.z0 + .3); scene.add(crate1);
  const crate2 = makeCrate(.62, .42, .34, 2); crate2.position.set(1.12, CELL.y0 + .35, CELL.z0 + .3); crate2.rotation.y = .06; scene.add(crate2);
  const sack = makeSack(); sack.position.set(.55, CELL.y0, CELL.z0 + .38); sack.rotation.y = .4; scene.add(sack);
  for (let i = 0; i < 6; i++) { const p = makePotato(900 + i); p.position.set(.8 + rnd(i) * .5, CELL.y0 + .03, CELL.z0 + .62 + rnd(i + 3) * .3); scene.add(p); } // a few spilled
  const bucket = makeBucket(); bucket.position.set(1.42, CELL.y0, -.3); scene.add(bucket);
  const table = makeTable(); table.position.set(-1.3, CELL.y0, .25); table.rotation.y = Math.PI / 2; scene.add(table);
  const pot = makeEnamelPot(); pot.position.set(-1.32, CELL.y0 + .735, .45); pot.rotation.y = .5; scene.add(pot); W.pot = pot;
  const radio = makeRadio(); radio.position.set(-1.38, CELL.y0 + .735, .02); radio.rotation.y = Math.PI / 2 - .25; scene.add(radio); W.radio = radio;
  const stool = makeStool(); stool.position.set(-.72, CELL.y0, .55); scene.add(stool);
  const cal = makeCalendar(); cal.position.set(CELL.x0 + .005, CELL.y0 + 1.45, -.55); cal.rotation.y = Math.PI / 2; scene.add(cal);
  const nail = mesh(cyl(.006, .006, .03, 6), M(0x555555, { metalness: .8 }), CELL.x0 + .015, CELL.y0 + 1.67, -.55, scene); nail.rotation.z = Math.PI / 2;
  // hanging lantern = the cellar's light
  const hook = mesh(cyl(.005, .005, .16, 5), M(0x555555, { metalness: .8, roughness: .4 }), .95, CELL.y1 - .22, .05, scene);
  const lan = makeLantern(); lan.position.set(.95, CELL.y1 - .61, .05); scene.add(lan); W.cellarLantern = lan;
  // condensation drops on the beams
  const dropM = new THREE.MeshStandardMaterial({ color: 0xb8c4cc, roughness: .2, metalness: .1, transparent: true, opacity: .45 });
  for (let i = 0; i < 18; i++) { const d = mesh(sph(.008 + rnd(i) * .006, 8), dropM, [-1.1, -.1, .45][i % 3] + (rnd(i + 1) - .5) * .08, CELL.y1 - .145, CELL.z0 + rnd(i + 2) * (CELL.z1 - CELL.z0 - .1), scene, false); d.scale.y = 1.4; }
  // models: barrel + jerrycan in the cellar, crate by the shelves
  const fit = (m, x, y, z, ry = 0, s = 1) => { m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  fit(model('metal_jerrycan'), .2, CELL.y0, .65, -.6, .9);

  // --- outside: house, fence, tree, beds, path, odds and ends
  const house = makeHouse(); house.position.set(-2.0, 0, -7.4); scene.add(house); W.house = house;
  const porch = new THREE.PointLight(0xffc27a, 4, 8, 2); porch.position.copy(house.localToWorld(house.userData.porch.clone())); scene.add(porch); W.porch = porch;
  const winL = new THREE.PointLight(0xffa860, 2.2, 6, 2); winL.position.set(-2.75, 1.6, -5.2); scene.add(winL);
  const f1 = makeFence(16, 1); f1.position.set(0, 0, -11.5); scene.add(f1);
  for (const s of [-1, 1]) { const f = makeFence(11.5, 7 + s); f.position.set(s * 8, 0, -5.75); f.rotation.y = Math.PI / 2; scene.add(f); }
  const tree = makeAppleTree(); tree.position.set(3.0, 0, -.6); scene.add(tree);
  const bedM = pbr('snow_02', .5, .2, { color: 0xf0f4ff }), boardM = pbr('weathered_planks', 2, .15);
  for (let i = 0; i < 3; i++) { const z = -3.6 + i * 1.1; const b = mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), bedM, -4.6, 0, z, scene); b.scale.set(1.5, .18, .38);
    mesh(box(3.1, .14, .04), boardM, -4.6, .07, z + .4, scene); mesh(box(3.1, .14, .04), boardM, -4.6, .07, z - .4, scene);
    for (let k = 0; k < 3; k++) mesh(cyl(.012, .015, .5, 5), woodM('#6a4a2a', i * 3 + k), -5.6 + k * 1.0, .25, z, scene); }
  fit(model('wooden_barrels_01'), -4.85, 0, -5.4, .2, 1); fit(model('old_tyre'), 4.4, .12, 1.0, .8, 1).rotation.x = -1.3;
  fit(model('painted_wooden_bench'), 1.2, 0, -5.0, Math.PI, 1);
  // trodden path with footprints from the porch to the hatch
  const fpTex = canvasTex(64, 128, (c, w, h) => { const rg = c.createRadialGradient(w / 2, h * .35, 2, w / 2, h * .35, w * .45); rg.addColorStop(0, 'rgba(60,70,110,.55)'); rg.addColorStop(1, 'rgba(60,70,110,0)'); c.fillStyle = rg; c.beginPath(); c.ellipse(w / 2, h * .35, w * .4, h * .3, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(w / 2, h * .78, w * .3, h * .16, 0, 0, 7); c.fill(); }, true);
  const fpM = new THREE.MeshStandardMaterial({ map: fpTex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  const a = V(-.4, 0, -4.6), b = V(HATCH.x - .5, 0, HATCH.z - .2);
  for (let i = 0; i < 16; i++) { const u = i / 15, p = a.clone().lerp(b, u), dir = b.clone().sub(a).normalize(), side = V(dir.z, 0, -dir.x).multiplyScalar(i % 2 ? .1 : -.1);
    const fp = mesh(new THREE.PlaneGeometry(.13, .27), fpM, p.x + side.x, .004, p.z + side.z, scene, false); fp.rotation.x = -Math.PI / 2; fp.rotation.z = Math.atan2(dir.x, dir.z) + Math.PI; }
  // stars + moon
  const sp = []; for (let i = 0; i < 900; i++) { const th = rnd(i) * Math.PI * 2, ph = .08 + rnd(i + 1) * 1.3; sp.push(Math.cos(th) * Math.cos(ph) * 120, Math.sin(ph) * 120, Math.sin(th) * Math.cos(ph) * 120); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })));
  const moonDisk = mesh(sph(3.2, 24), new THREE.MeshBasicMaterial({ color: 0xf3f0dc, fog: false }), -40, 60, -70, scene, false);
  // snowfall
  const N = 1400, base = []; for (let i = 0; i < N; i++) base.push(-7 + rnd(i + .1) * 14, rnd(i + .2) * 7, -9 + rnd(i + .3) * 17);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(base.slice(), 3));
  const flakeTex = canvasTex(32, 32, (c, w, h) => { const rg = c.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, w, h); });
  const flakes = new THREE.Points(fg, new THREE.PointsMaterial({ map: flakeTex, size: .035, transparent: true, depthWrite: false, color: 0xffffff })); scene.add(flakes);
  W.snowAt = (t) => { const p = fg.attributes.position; for (let i = 0; i < N; i++) { const y = ((base[i * 3 + 1] - t * (.45 + rnd(i) * .3)) % 7 + 7) % 7; p.setXYZ(i, base[i * 3] + Math.sin(t * .7 + i) * .15, y, base[i * 3 + 2] + Math.cos(t * .5 + i * 1.3) * .1); } p.needsUpdate = true; };
  W.setCut = (on) => W.cutFront.forEach(o => o.visible = !on);
  return W;
}
