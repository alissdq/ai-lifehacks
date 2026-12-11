// Ep07 «Снегоход из бензопилы»: the machine (built from parts, each part toggleable for the build-up) and the shed.
// Snowmobile local frame: faces +z, ground at y=0, centre line x=0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, mesh, box, cyl, sph, canvasTex, rnd, pbr, V } from './util.js';
import { addOutline } from './mikh3.js';

const finish = (g, px = 2.2) => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); addOutline(g, px); return g; };
const steel = M(0x9aa0a6, { metalness: .8, roughness: .32 }), dark = M(0x26282b, { metalness: .5, roughness: .5 });
const rubber = M(0x161616, { roughness: .92 }), chrome = M(0xdfe3e8, { metalness: 1, roughness: .12 });
const woodTex = (base = '#a77b4c', seed = 0) => canvasTex(64, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(60,30,10,${.12 + rnd(i + seed) * .2})`; g.lineWidth = 1 + rnd(i + 1 + seed) * 1.5; g.beginPath(); const x = rnd(i + 2 + seed) * w; g.moveTo(x, 0); g.bezierCurveTo(x + 4, h * .3, x - 4, h * .6, x + 2, h); g.stroke(); } });
const wood = (base, seed) => new THREE.MeshStandardMaterial({ map: woodTex(base, seed), roughness: .8 });
// painted pipe with rust and weld scars
const pipeM = new THREE.MeshStandardMaterial({ roughness: .55, metalness: .45, map: canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#4f6a5a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${120 + rnd(i) * 60 | 0},${60 + rnd(i + 1) * 30 | 0},20,${.25 + rnd(i + 2) * .4})`; g.beginPath(); g.ellipse(rnd(i + 3) * w, rnd(i + 4) * h, 2 + rnd(i + 5) * 10, 1 + rnd(i + 6) * 4, 0, 0, 7); g.fill(); } }) });
function tube(parent, a, b, r = .021, mat = pipeM) {
  const d = b.clone().sub(a), m = mesh(cyl(r, r, d.length(), 12), mat, 0, 0, 0, parent);
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
const weld = (parent, p, r = .032) => mesh(sph(r, 10), M(0x5a524a, { metalness: .6, roughness: .6 }), p.x, p.y, p.z, parent);
function sprocket(r, teeth, w = .012, mat = steel) {
  const s = new THREE.Shape(); for (let i = 0; i < teeth * 2; i++) { const a = i / (teeth * 2) * Math.PI * 2, rr = i % 2 ? r * .86 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(rr, 0); }
  s.closePath(); if (r > .06) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .17, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -w / 2); return new THREE.Mesh(g, mat);   // axis = local z
}

// ---------------- «Дружба»: the chainsaw (engine block + bar). Origin under the engine, bar points +z.
export function makeDruzhba(withBar = true) {
  const g = new THREE.Group(), orange = M(0xd2541c, { roughness: .45, metalness: .2 }), grey = M(0x6f7378, { roughness: .4, metalness: .6 });
  const eng = new THREE.Group(); g.add(eng); g.userData.engine = eng;
  mesh(new RoundedBoxGeometry(.3, .2, .34, 3, .03), orange, 0, .1, 0, eng);                   // crankcase + tank
  const cylG = new THREE.Group(); cylG.position.set(0, .2, .02); eng.add(cylG);
  for (let i = 0; i < 7; i++) mesh(new RoundedBoxGeometry(.2, .012, .18, 1, .005), grey, 0, .015 + i * .024, 0, cylG);   // cooling fins
  mesh(cyl(.055, .055, .17, 16), grey, 0, .09, 0, cylG);
  mesh(cyl(.012, .012, .05, 8), M(0xeeeeee), 0, .2, 0, cylG); mesh(cyl(.02, .02, .03, 8), dark, 0, .23, 0, cylG);   // spark plug
  const rec = mesh(cyl(.11, .11, .06, 24), orange, -.18, .14, -.02, eng); rec.rotation.z = Math.PI / 2;            // recoil starter (left)
  const handle = mesh(new RoundedBoxGeometry(.03, .03, .1, 2, .01), dark, -.23, .14, -.02, eng);
  const muf = mesh(new RoundedBoxGeometry(.08, .08, .14, 2, .02), M(0x3a3a3a, { metalness: .6, roughness: .5 }), .2, .16, .06, eng);
  mesh(cyl(.035, .03, .07, 12), dark, .14, .25, -.12, eng);                                     // carb / air filter
  const cap = mesh(cyl(.028, .028, .025, 12), dark, -.05, .21, -.14, eng);                     // fuel cap
  const out = new THREE.Group(); out.position.set(.19, .07, .14); eng.add(out); g.userData.out = out;  // output shaft (right side, forward)
  mesh(cyl(.022, .022, .05, 12), steel, 0, 0, 0, out).rotation.z = Math.PI / 2;
  // handle loop + rear handle (the saw's own frame)
  const hl = mesh(new THREE.TorusGeometry(.2, .016, 8, 24, Math.PI * 1.2), M(0x2b2b2b, { roughness: .5, metalness: .4 }), 0, .2, -.02, g); hl.rotation.set(0, Math.PI / 2, Math.PI * .4); g.userData.loop = hl;
  const bar = new THREE.Group(); bar.position.set(.12, .09, .17); g.add(bar); g.userData.bar = bar;
  const bs = new THREE.Shape(); bs.moveTo(0, -.045); bs.lineTo(.72, -.035); bs.absarc(.72, 0, .035, -Math.PI / 2, Math.PI / 2, false); bs.lineTo(0, .045); bs.closePath();
  const bm = mesh(new THREE.ExtrudeGeometry(bs, { depth: .01, bevelEnabled: false }), M(0xb8bcc2, { metalness: .85, roughness: .3 }), 0, 0, 0, bar); bm.rotation.y = -Math.PI / 2;
  for (let i = 0; i < 34; i++) { const u = i / 34; const c = mesh(box(.02, .012, .02), dark, .005, u < .5 ? .048 : -.048, .02 + (u % .5) * 2 * .7, bar); c.userData.noOutline = true; }
  const lbl = canvasTex(256, 80, (c, w, h) => { c.fillStyle = '#d2541c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4ecd8'; c.font = 'bold 54px sans-serif'; c.textAlign = 'center'; c.fillText('ДРУЖБА', w / 2, 58); });
  for (const s of [1, -1]) { const d = mesh(new THREE.PlaneGeometry(.22, .07), new THREE.MeshStandardMaterial({ map: lbl, roughness: .5 }), -.02 * s, .1, .1715 * s, eng); d.rotation.y = s > 0 ? 0 : Math.PI; d.userData.noOutline = true; }
  bar.visible = withBar;
  g.userData.recoil = handle.position.clone(); g.userData.cap = cap;
  return finish(g);
}

// ---------------- the snowmobile
// opts.w: track width (narrow .26 / wide .4). Parts in userData.parts — toggle .visible for the build-up.
const TR = { zf: .15, zr: -1.0, y: .17, r: .17 };   // track: front sprocket / rear idler centres (z), axle height, radius
export function trackLen() { return 2 * (TR.zf - TR.zr) + 2 * Math.PI * TR.r; }
function trackPoint(s) {   // point + outward normal on the belt loop (in z,y), s in [0,L) going forward along the bottom
  const D = TR.zf - TR.zr, L = trackLen(); s = ((s % L) + L) % L;
  if (s < D) return [V(0, TR.y - TR.r, TR.zr + s), V(0, -1, 0)];
  s -= D; if (s < Math.PI * TR.r) { const a = -Math.PI / 2 + s / TR.r; return [V(0, TR.y + Math.sin(a) * TR.r, TR.zf + Math.cos(a) * TR.r), V(0, Math.sin(a), Math.cos(a))]; }
  s -= Math.PI * TR.r; if (s < D) return [V(0, TR.y + TR.r, TR.zf - s), V(0, 1, 0)];
  s -= D; const a = Math.PI / 2 + s / TR.r; return [V(0, TR.y + Math.sin(a) * TR.r, TR.zr + Math.cos(a) * TR.r), V(0, Math.sin(a), Math.cos(a))];
}
function makeTrack(w) {
  const g = new THREE.Group(), th = .016;
  const st = (r) => { const s = new THREE.Shape(); s.moveTo(TR.zr, TR.y - r); s.lineTo(TR.zf, TR.y - r); s.absarc(TR.zf, TR.y, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(TR.zr, TR.y + r); s.absarc(TR.zr, TR.y, r, Math.PI / 2, Math.PI * 1.5, false); return s; };
  const ring = st(TR.r + th); const hole = st(TR.r); ring.holes.push(new THREE.Path(hole.getPoints(48).reverse()));
  const beltM = new THREE.MeshStandardMaterial({ roughness: .9, color: 0x1d1d1d, map: canvasTex(512, 32, (c, W, H) => { c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${rnd(i) * .07})`; c.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 2 + rnd(i + 3) * 20, 1); } }) });
  const belt = mesh(new THREE.ExtrudeGeometry(ring, { depth: w, bevelEnabled: false, curveSegments: 20 }), beltM, w / 2, 0, 0, g); belt.rotation.y = -Math.PI / 2;
  // wooden cleats (grousers) bolted across the belt
  const n = 24, L = trackLen(), cleats = [], cm = wood('#9c7446', 5);
  for (let i = 0; i < n; i++) { const c = new THREE.Group(); g.add(c); mesh(box(w + .05, .028, .045), cm, 0, .014, 0, c);
    for (const x of [-w / 3, 0, w / 3]) { const b = mesh(cyl(.007, .007, .006, 6), steel, x, .03, 0, c); b.userData.noOutline = true; }
    cleats.push(c); }
  g.userData.set = (s0) => { cleats.forEach((c, i) => { const [p, nrm] = trackPoint(s0 + i * L / n); c.position.copy(p).addScaledVector(nrm, th); c.quaternion.setFromUnitVectors(V(0, 1, 0), nrm); }); };
  g.userData.set(0); g.userData.belt = belt; g.userData.cleats = cleats;
  return g;
}
function wheelbarrowWheel(r = .12, w = .07) {   // idler roller: rubber tyre + red rim
  const g = new THREE.Group();
  const t = mesh(new THREE.TorusGeometry(r - .025, .028, 10, 28), rubber, 0, 0, 0, g); t.rotation.y = Math.PI / 2; t.scale.z = 1.1;
  const rim = mesh(cyl(r - .04, r - .04, w * .7, 20), M(0xa8281e, { roughness: .5, metalness: .4 }), 0, 0, 0, g); rim.rotation.z = Math.PI / 2;
  mesh(cyl(.02, .02, w + .03, 10), steel, 0, 0, 0, g).rotation.z = Math.PI / 2;
  return g;
}
function makeSki(len = .95) {   // wooden ski, tip curling up toward +z; origin at the binding
  const g = new THREE.Group(), m = wood('#b08550', 9), pts = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, z = -len * .45 + u * len, up = u > .72 ? Math.pow((u - .72) / .28, 2) * .17 : 0; pts.push([z, up]); }
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.forEach(([z, y]) => s.lineTo(z, y)); [...pts].reverse().forEach(([z, y], i) => s.lineTo(z - (i === 0 ? .03 : 0), y + .022)); s.closePath();
  const sk = mesh(new THREE.ExtrudeGeometry(s, { depth: .09, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }), m, .045, 0, 0, g); sk.rotation.y = -Math.PI / 2;
  mesh(box(.1, .04, .1), dark, 0, .04, 0, g);   // pivot bracket
  return g;
}
function makeZhiguliSeat() {   // brown vinyl car seat with tufted stripes and a backrest
  const g = new THREE.Group(), vinyl = new THREE.MeshStandardMaterial({ roughness: .45, color: 0x8a5a3a, map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#9a6a48'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,20,10,.55)'; for (let x = 16; x < w; x += 24) c.fillRect(x, 0, 3, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,230,200,${rnd(i) * .1})`; c.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 3, 3); } }) });
  mesh(new RoundedBoxGeometry(.46, .12, .48, 4, .05), vinyl, 0, .06, 0, g);
  const back = mesh(new RoundedBoxGeometry(.44, .5, .11, 4, .05), vinyl, 0, .3, -.24, g); back.rotation.x = -.22;
  const hr = mesh(new RoundedBoxGeometry(.24, .14, .09, 3, .04), vinyl, 0, .62, -.31, g); hr.rotation.x = -.22;
  for (const x of [-.06, .06]) mesh(cyl(.008, .008, .1, 6), chrome, x, .53, -.3, g).rotation.x = -.22;
  return g;
}
export function makeJerrycan(col = 0x2f5a2f) {   // army-green canister: the fuel tank
  const g = new THREE.Group(), m = M(col, { roughness: .5, metalness: .4 });
  mesh(new RoundedBoxGeometry(.17, .34, .26, 3, .025), m, 0, .17, 0, g);
  for (const s of [-1, 1]) { const x = mesh(new RoundedBoxGeometry(.01, .3, .02, 1, .004), m, s * .087, .17, 0, g); x.rotation.x = .75; const y = mesh(new RoundedBoxGeometry(.01, .3, .02, 1, .004), m, s * .087, .17, 0, g); y.rotation.x = -.75; }
  for (const z of [-.06, 0, .06]) mesh(box(.03, .05, .02), m, 0, .365, z, g);
  mesh(cyl(.025, .025, .05, 10), m, 0, .37, .1, g).rotation.x = .6;
  return g;
}
function makeHeadlight() {   // round motorcycle headlight; faces +z
  const g = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(.09, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), chrome, 0, 0, 0, g); shell.rotation.x = -Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(.088, .012, 8, 28), chrome, 0, 0, .002, g);
  const glass = mesh(new THREE.CircleGeometry(.082, 28), new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff1c8, emissiveIntensity: 0, roughness: .1 }), 0, 0, .004, g);
  glass.userData.noOutline = true; g.userData.glass = glass;
  for (const s of [-1, 1]) mesh(box(.012, .05, .03), chrome, s * .095, 0, -.03, g);
  return g;
}
function chainLoop(a, ra, b, rb, x) {   // roller chain around two sprockets (centres a,b in z,y; axis x)
  const d = b.clone().sub(a), L = d.length(), ang = Math.atan2(d.y, d.z), phi = Math.acos((ra - rb) / L), pts = [];
  for (let i = 0; i <= 20; i++) { const t = ang + phi + i / 20 * (2 * Math.PI - 2 * phi); pts.push(V(x, a.y + Math.sin(t) * ra, a.z + Math.cos(t) * ra)); }
  for (let i = 0; i <= 12; i++) { const t = ang - phi + i / 12 * 2 * phi; pts.push(V(x, b.y + Math.sin(t) * rb, b.z + Math.cos(t) * rb)); }
  const c = new THREE.CatmullRomCurve3(pts, true); const m = mesh(new THREE.TubeGeometry(c, 160, .006, 6, true), M(0x3a3a3a, { metalness: .8, roughness: .45 }), 0, 0, 0);
  m.userData.noOutline = true; return m;
}

export function makeSnowmobile(o = {}) {
  const w = o.w ?? .4, g = new THREE.Group(), P = {}, part = (k) => { const p = new THREE.Group(); g.add(p); P[k] = p; return p; };
  const fy = .42, fx = w / 2 + .07;   // frame rail height, half width
  // frame: two side rails, cross members, rear rack, front fork to the ski pivots, steering post
  const fr = part('frame');
  const rails = [];
  for (const s of [-1, 1]) { const a = V(s * fx, fy, -1.12), b = V(s * fx, fy, .55), c = V(s * .16, fy + .02, 1.02);
    rails.push(tube(fr, a, b), tube(fr, b, c));
    tube(fr, V(s * fx, fy, TR.zf), V(s * fx, TR.y, TR.zf), .018); tube(fr, V(s * fx, fy, TR.zr + .02), V(s * fx, TR.y, TR.zr), .018);   // axle drops
    tube(fr, V(s * fx, TR.y, TR.zr), V(s * fx, TR.y, TR.zf), .014);                    // slide rail along the axles
    weld(fr, b); weld(fr, V(s * fx, fy, TR.zf)); weld(fr, V(s * fx, fy, TR.zr + .02)); }
  for (const z of [-1.12, -.55, .05, .55]) { tube(fr, V(-fx, fy, z), V(fx, fy, z)); }
  for (const s of [-1, 1]) { mesh(box(.14, .012, .5), M(0x6b6e72, { metalness: .6, roughness: .55 }), s * (fx + .08), fy - .005, .2, fr); tube(fr, V(s * fx, fy, -.05), V(s * (fx + .15), fy, -.05), .014); tube(fr, V(s * fx, fy, .45), V(s * (fx + .15), fy, .45), .014); }   // footboards
  tube(fr, V(-.16, fy + .02, 1.02), V(.16, fy + .02, 1.02));
  // ---- track + axles + idler rollers (wheelbarrow wheels)
  const tr = part('track'); const T = makeTrack(w); tr.add(T); g.userData.track = T;
  const rol = part('rollers'), rollers = [];
  for (const [z, y, r] of [[TR.zr, TR.y, .16], [TR.zf, TR.y, .16], [-.55, .12, .1], [-.2, .12, .1]]) for (const s of [-1, 1]) {
    if (r > .12 && s > 0) { const ax = mesh(cyl(.02, .02, 2 * fx + .14, 10), steel, 0, y, z, rol); ax.rotation.z = Math.PI / 2; }
    const wl = wheelbarrowWheel(r, .07); wl.position.set(s * (w / 2 - .06), y, z); rol.add(wl); rollers.push(wl); }
  g.userData.rollers = rollers;
  // tensioner bolt on the rear axle drop
  const ten = part('tension');
  for (const s of [-1, 1]) { const b = mesh(cyl(.012, .012, .2, 8), chrome, s * (fx + .03), TR.y + .02, TR.zr + .1, ten); b.rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.022, .022, .018, 6), chrome, s * (fx + .03), TR.y + .02, TR.zr + .2, ten).rotation.x = Math.PI / 2; }
  // ---- engine (the «Дружба» without its bar) on a plate between the rails, front
  const en = part('engine'); const D = makeDruzhba(false); D.position.set(-.02, fy + .02, .34); en.add(D); g.userData.druzhba = D;
  mesh(box(2 * fx, .012, .42), M(0x55595e, { metalness: .6, roughness: .5 }), 0, fy + .015, .32, en);
  // ---- drive: small sprocket on the engine output, big sprocket on the front (drive) axle, chain
  const dr = part('drive'); const sx = fx + .1;
  const outP = V(sx, fy + .09, .48), drvP = V(sx, TR.y, TR.zf);
  const s1 = sprocket(.045, 9); s1.position.copy(outP); s1.rotation.y = Math.PI / 2; dr.add(s1);
  const s2 = sprocket(.13, 26); s2.position.copy(drvP); s2.rotation.y = Math.PI / 2; dr.add(s2);
  mesh(cyl(.016, .016, sx - .17, 10), steel, (sx + .17) / 2, outP.y, outP.z, dr).rotation.z = Math.PI / 2;   // jackshaft from the engine
  dr.add(chainLoop(V(0, drvP.y, drvP.z), .13, V(0, outP.y, outP.z), .045, sx));
  g.userData.sprockets = [s1, s2];
  // ---- skis + pivots, steering column and bicycle handlebar
  const sk = part('skis'), skis = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * .36, 0, 1.12); sk.add(piv); const k = makeSki(); k.position.y = .01; piv.add(k); skis.push(piv);
    tube(sk, V(s * .16, fy + .02, 1.02), V(s * .36, .06, 1.12), .02); weld(sk, V(s * .36, .07, 1.12), .03); }
  tube(sk, V(-.36, .06, 1.12), V(.36, .06, 1.12), .016);   // tie rod
  g.userData.skis = skis;
  const st = part('steer'); const top = V(0, 1.06, .14);   // bars pulled back within his reach
  tube(st, V(0, fy + .02, 1.02), top, .02); weld(st, V(0, fy + .03, 1.02));
  const bar = mesh(cyl(.016, .016, .62, 10), chrome, top.x, top.y + .02, top.z, st); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const gr = mesh(cyl(.024, .024, .12, 10), rubber, s * .27, top.y + .02, top.z, st); gr.rotation.z = Math.PI / 2; }
  g.userData.grips = [V(-.27, top.y + .02, top.z), V(.27, top.y + .02, top.z)];
  // ---- throttle cable from the right grip to the carburettor
  const th = part('throttle');
  mesh(box(.04, .03, .05), dark, .2, top.y + .02, top.z + .02, th);
  const cc = new THREE.CatmullRomCurve3([V(.2, top.y + .01, top.z + .03), V(.3, .95, .3), V(.24, .8, .4), V(.14, fy + .25, .25)]);
  const cab = mesh(new THREE.TubeGeometry(cc, 40, .006, 6), M(0x111111, { roughness: .5 }), 0, 0, 0, th); cab.userData.noOutline = true;
  // ---- seat (Zhiguli) + fuel tank (jerrycan) on the rear rack + fuel line
  const se = part('seat'); const Z = makeZhiguliSeat(); Z.position.set(0, fy + .03, -.35); se.add(Z);
  const ta = part('tank'); const J = makeJerrycan(); J.position.set(0, fy + .01, -.98); J.rotation.y = Math.PI / 2; ta.add(J);
  for (const s of [-1, 1]) tube(ta, V(s * .1, fy, -1.12), V(s * .1, fy + .3, -1.12), .012);
  const fl = new THREE.CatmullRomCurve3([V(.06, fy + .37, -.92), V(.12, fy + .1, -.7), V(.2, fy + .06, -.2), V(.12, fy + .16, .22)]);
  const fm = mesh(new THREE.TubeGeometry(fl, 40, .007, 6), M(0xc9d3a0, { roughness: .3, transparent: true, opacity: .85 }), 0, 0, 0, ta); fm.userData.noOutline = true;
  // ---- headlight on the steering post + a spot that the scene can switch on
  const hl = part('light'); const H = makeHeadlight(); H.position.set(0, .82, .86); H.rotation.x = .12; hl.add(H); tube(hl, V(0, .8, .82), V(0, .76, .79), .012);
  const spot = new THREE.SpotLight(0xfff0cc, 0, 22, .45, .5, 1.3); spot.position.set(0, .82, .9); spot.target.position.set(0, -.6, 8); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
  hl.add(spot, spot.target); g.userData.headlight = H; g.userData.spot = spot;
  g.userData.parts = P; g.userData.seat = V(0, fy + .17, -.35);
  finish(g);
  // drive animation: s = metres travelled
  g.userData.drive = (s) => { T.userData.set(-s); rollers.forEach((r, i) => r.rotation.x = s / (i < 4 ? .16 : .1)); s2.rotation.z = -s / TR.r; s1.rotation.z = -s / TR.r * 26 / 9; };
  g.userData.steer = (a) => { skis.forEach(k => k.rotation.y = a); };
  return g;
}

// ---------------- the shed (сарай): interior with one wall cut away toward +z. Floor at y=0, inside x[-2.2,2.2], z[-1.9,1.6].
export const SHED = { x0: -2.2, x1: 2.2, z0: -1.9, z1: 1.6, h: 2.75 };
export function makeShedBulb() {
  const g = new THREE.Group();
  mesh(cyl(.004, .004, .5, 4), M(0x111111), 0, .25, 0, g);
  const shade = mesh(new THREE.CylinderGeometry(.06, .2, .12, 24, 1, true), M(0x2f5a3a, { roughness: .4, metalness: .3, side: THREE.DoubleSide }), 0, -.04, 0, g);
  mesh(new THREE.CylinderGeometry(.199, .199, .012, 24, 1, true), M(0xf0f0e8, { side: THREE.DoubleSide }), 0, -.1, 0, g);
  const glass = mesh(sph(.045, 14), new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffd89a, emissiveIntensity: 2.6 }), 0, -.08, 0, g); glass.userData.noOutline = true;
  g.userData.glass = glass; g.userData.light = V(0, -.1, 0);
  return finish(g);
}
function makeWelder() {   // old welding transformer on wheels with a dial and two cables
  const g = new THREE.Group(), m = M(0x3e5f88, { roughness: .5, metalness: .4 });
  mesh(new RoundedBoxGeometry(.42, .5, .34, 3, .03), m, 0, .3, 0, g);
  for (const s of [-1, 1]) { const w = mesh(cyl(.06, .06, .04, 14), rubber, s * .17, .06, -.1, g); w.rotation.z = Math.PI / 2; }
  mesh(cyl(.06, .06, .02, 20), M(0xe8e4d8), 0, .38, .175, g).rotation.x = Math.PI / 2;
  mesh(box(.012, .05, .01), M(0x111111), .01, .39, .19, g);
  const tag = mesh(new THREE.PlaneGeometry(.18, .06), new THREE.MeshStandardMaterial({ map: canvasTex(180, 60, (c, w, h) => { c.fillStyle = '#d8d4c6'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = 'bold 26px sans-serif'; c.fillText('ТДМ-200', 14, 40); }) }), 0, .2, .171, g); tag.userData.noOutline = true;
  const cb = (pts) => { const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 40, .012, 6), M(0x141414, { roughness: .6 }), 0, 0, 0, g); t.userData.noOutline = true; };
  cb([[.12, .45, .17], [.25, .3, .5], [.4, .02, .8], [.7, .02, .9]]); cb([[-.12, .45, .17], [-.2, .1, .45], [-.1, .02, .75], [.3, .02, 1.0]]);
  g.userData.handle = V(.7, .02, .9);
  return finish(g);
}
function makeVise() {
  const g = new THREE.Group(), m = M(0x40556b, { metalness: .5, roughness: .45 });
  mesh(box(.14, .08, .12), m, 0, .04, 0, g); mesh(box(.16, .1, .05), m, 0, .12, .05, g); mesh(box(.16, .1, .05), m, 0, .12, -.04, g);
  const sc = mesh(cyl(.01, .01, .22, 8), steel, 0, .1, .18, g); sc.rotation.x = Math.PI / 2; const hb = mesh(cyl(.007, .007, .16, 6), steel, 0, .1, .28, g); hb.rotation.z = Math.PI / 2;
  return finish(g);
}
function wrenchShape() { const s = new THREE.Shape(); s.moveTo(-.012, 0); s.lineTo(.012, 0); s.lineTo(.012, .17); s.absarc(0, .19, .025, -Math.PI * .2, Math.PI * 1.2, false); s.closePath(); return s; }
export function buildShed(parent) {
  const g = new THREE.Group(); parent.add(g); const S = SHED;
  const floorM = pbr('brown_planks_05', 6, 6), wallM = pbr('weathered_planks', 3, 2), roofM = pbr('weathered_planks', 3, 3);
  const fl = mesh(new THREE.PlaneGeometry(S.x1 - S.x0 + 6, S.z1 - S.z0 + 5), floorM, (S.x0 + S.x1) / 2, 0, (S.z0 + S.z1 + 5) / 2, g); fl.rotation.x = -Math.PI / 2;   // floor runs on past the cut so it never ends in frame
  // sawdust + oil stains on the floor
  const st = mesh(new THREE.PlaneGeometry(S.x1 - S.x0, S.z1 - S.z0), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, map: canvasTex(512, 512, (c, w, h) => { for (let i = 0; i < 14; i++) { const gr = c.createRadialGradient(0, 0, 0, 0, 0, 40); gr.addColorStop(0, 'rgba(10,8,6,.45)'); gr.addColorStop(1, 'rgba(10,8,6,0)'); c.save(); c.translate(rnd(i) * w, rnd(i + 1) * h); c.scale(1 + rnd(i + 2), .6 + rnd(i + 3)); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.restore(); }
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(214,178,120,${.3 + rnd(i + 9) * .4})`; c.fillRect(rnd(i + 7) * w, rnd(i + 8) * h * .5 + h * .05, 2, 1); } }) }), (S.x0 + S.x1) / 2, .003, (S.z0 + S.z1) / 2, g, false);
  st.rotation.x = -Math.PI / 2;
  const wall = (w, h, x, y, z, ry) => { const m = mesh(new THREE.PlaneGeometry(w, h), wallM, x, y, z, g); m.rotation.y = ry; return m; };
  wall(S.x1 - S.x0, S.h, (S.x0 + S.x1) / 2, S.h / 2, S.z0, 0);
  wall(S.z1 - S.z0, S.h, S.x0, S.h / 2, (S.z0 + S.z1) / 2, Math.PI / 2);
  // right wall with a door gap (x1, z from .1 to 1.0)
  wall(1.9 + .1 - .1, S.h, S.x1, S.h / 2, (S.z0 + .1) / 2, -Math.PI / 2);
  wall(S.z1 - 1.0, S.h, S.x1, S.h / 2, (1.0 + S.z1) / 2, -Math.PI / 2);
  wall(.9, S.h - 2.05, S.x1, (S.h + 2.05) / 2, .55, -Math.PI / 2);
  const ceil = mesh(new THREE.PlaneGeometry(S.x1 - S.x0, S.z1 - S.z0), roofM, (S.x0 + S.x1) / 2, S.h, (S.z0 + S.z1) / 2, g); ceil.rotation.x = Math.PI / 2;
  // posts and beams (the cut shows their ends)
  const bm = wood('#6e5032', 3);
  for (const x of [S.x0 + .06, -.6, .9, S.x1 - .06]) mesh(box(.12, S.h, .12), bm, x, S.h / 2, S.z0 + .06, g);
  for (const x of [S.x0 + .06, S.x1 - .06]) mesh(box(.12, S.h, .12), bm, x, S.h / 2, S.z1 - .06, g);
  for (const z of [S.z0 + .3, -.2, 1.0]) mesh(box(S.x1 - S.x0, .14, .12), bm, (S.x0 + S.x1) / 2, S.h - .07, z, g);
  mesh(box(S.x1 - S.x0, .14, .12), bm, (S.x0 + S.x1) / 2, S.h - .07, S.z1 - .06, g);
  // window in the back wall: night outside, frost in the corners
  const win = new THREE.Group(); win.position.set(-1.35, 1.55, S.z0 + .01); g.add(win);
  mesh(new THREE.PlaneGeometry(.7, .55), new THREE.MeshStandardMaterial({ map: canvasTex(140, 110, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1838'); gr.addColorStop(1, '#3a4a7a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(rnd(i) * w, rnd(i + 1) * h * .6, 1, 1); } const fr = c.createRadialGradient(0, h, 0, 0, h, 60); fr.addColorStop(0, 'rgba(230,240,255,.8)'); fr.addColorStop(1, 'rgba(230,240,255,0)'); c.fillStyle = fr; c.fillRect(0, 0, w, h); }), emissive: 0x223355, emissiveIntensity: .5 }), 0, 0, .005, win);
  for (const [w2, h2, x, y] of [[.8, .06, 0, .3], [.8, .06, 0, -.3], [.06, .66, -.37, 0], [.06, .66, .37, 0], [.04, .55, 0, 0], [.7, .04, 0, .02]]) mesh(box(w2, h2, .05), wood('#e2dccb', 11), x, y, .02, win);
  // workbench along the back wall with a vise, tools and a pegboard
  const wb = new THREE.Group(); wb.position.set(-.3, 0, S.z0 + .38); g.add(wb); const top = wood('#7a5634', 4);
  mesh(box(2.0, .07, .62), top, 0, .92, 0, wb);
  for (const x of [-.94, .94]) for (const z of [-.26, .26]) mesh(box(.07, .9, .07), top, x, .45, z, wb);
  mesh(box(1.9, .04, .5), top, 0, .25, 0, wb);
  const vs = makeVise(); vs.position.set(.8, .955, .22); wb.add(vs);
  const pb = mesh(box(1.7, .9, .02), new THREE.MeshStandardMaterial({ color: 0x8b7a5e, roughness: .9 }), 0, 1.65, -.3, wb);
  const toolM = M(0x5a5f66, { metalness: .7, roughness: .4 });
  for (let i = 0; i < 6; i++) { const w2 = mesh(new THREE.ExtrudeGeometry(wrenchShape(), { depth: .008, bevelEnabled: false }), toolM, -.75 + i * .08, 1.4, -.28, wb); w2.scale.setScalar(.7 + i * .1); }
  for (const [x, c] of [[-.15, 0x9b2b1c], [.05, 0x2f4f9a], [.25, 0xd0a020]]) { mesh(cyl(.016, .016, .14, 8), M(c, { roughness: .5 }), x, 1.75, -.27, wb); mesh(cyl(.004, .004, .14, 6), steel, x, 1.61, -.27, wb); }
  const ham = mesh(box(.035, .28, .035), wood('#a77b4c', 2), .55, 1.62, -.27, wb); mesh(box(.12, .04, .04), dark, .55, 1.77, -.27, wb);
  const coil = mesh(new THREE.TorusGeometry(.12, .02, 8, 24), M(0x7a1f1f), .78, 1.55, -.27, wb);
  // the old «Дружба» lies on the bench in the first shots
  const saw = makeDruzhba(true); saw.position.set(-.35, .955, .05); saw.rotation.y = .5; wb.add(saw); g.userData.benchSaw = saw;
  // jars of bolts, an oil can, rags
  for (let i = 0; i < 4; i++) { const j = mesh(cyl(.045, .045, .12, 14), new THREE.MeshStandardMaterial({ color: 0xcfe0d8, transparent: true, opacity: .5, roughness: .1 }), -.85 + i * .11, 1.015, -.18, wb); j.userData.noOutline = true; mesh(cyl(.04, .04, .05, 10), steel, -.85 + i * .11, .99, -.18, wb); }
  mesh(cyl(.05, .06, .14, 14), M(0x9a2a1a, { metalness: .4, roughness: .5 }), .35, 1.025, .1, wb);
  // welder, tyre, jerrycans, conveyor belt roll, old skis against the wall, a wheelbarrow wheel
  const wd = makeWelder(); wd.position.set(1.45, 0, -1.35); wd.rotation.y = -.4; g.add(wd); g.userData.welder = wd;
  const tyre = mesh(new THREE.TorusGeometry(.26, .1, 12, 28), rubber, 1.9, .11, -1.45, g); tyre.rotation.x = Math.PI / 2;
  const roll = new THREE.Group(); roll.position.set(-1.75, 0, .2); g.add(roll);
  const rl = mesh(cyl(.3, .3, .42, 28), M(0x1e1e1e, { roughness: .95 }), 0, .3, 0, roll); rl.rotation.x = Math.PI / 2; rl.rotation.z = Math.PI / 2;
  mesh(cyl(.1, .1, .43, 16), M(0x8a6a44), 0, .3, 0, roll).rotation.z = Math.PI / 2;
  g.userData.beltRoll = roll;
  for (let i = 0; i < 2; i++) { const s = makeSki(1.6); s.position.set(S.x0 + .12, .8, -.6 + i * .14); s.rotation.set(0, -Math.PI / 2, 1.35); g.add(s); }
  const jc = makeJerrycan(0x8a2a1c); jc.position.set(1.95, 0, 1.25); jc.rotation.y = -.3; g.add(jc);
  const wbw = wheelbarrowWheel(.18, .08); wbw.position.set(-1.9, .2, 1.1); wbw.rotation.y = .3; wbw.rotation.z = .2; g.add(wbw);
  finish(g, 2);
  // the hanging bulb
  const bulb = makeShedBulb(); bulb.position.set(-.1, S.h - .55, -.3); g.add(bulb); g.userData.bulb = bulb;
  return g;
}

// ---------------- village street at night: the background for the ride (street along x at z = zs)
import { makeHouse, makeFence, makeAppleTree } from './world.js';
import { model } from './util.js';
const TINTS = [0xffffff, 0xd9a07a, 0x9ad0a0, 0xe8d28a, 0xc9b8e8, 0xffffff, 0xa8c8f0, 0xe0a0a0];
export function buildVillage(scene, zs = 30) {
  const g = new THREE.Group(); scene.add(g); const chimneys = [], lamps = [];
  const fit = (o, h) => { const b = new THREE.Box3().setFromObject(o), s = h / (b.max.y - b.min.y); o.scale.multiplyScalar(s); return o; };
  // far side of the street: a row of houses facing the street, each with its own fence and gate
  for (let i = 0; i < 8; i++) {
    const x = -30 + i * 8.6 + (rnd(i) - .5) * 1.5, z = zs - 7.5 - rnd(i + 3) * 1.2;
    const h = makeHouse({ tint: TINTS[i % TINTS.length], dark: rnd(i + 7) < .25 }); h.position.set(x, 0, z); h.rotation.y = (rnd(i + 5) - .5) * .12; g.add(h);
    chimneys.push(h.localToWorld(V(-1.2, 2.6 + 1.2 + 1.0, -.4)));
    const f = makeFence(7.6, i * 3); f.position.set(x, 0, zs - 3.2); g.add(f);
    if (i % 2 === 0) { const t = makeAppleTree(); t.position.set(x + 3.4, 0, zs - 4.6); t.scale.setScalar(1.3); g.add(t); }
  }
  // second row further back (roofs and lit windows over the fences), a few firs
  for (let i = 0; i < 7; i++) { const h = makeHouse({ tint: TINTS[(i + 3) % TINTS.length], dark: rnd(i + 21) < .4 }); h.position.set(-26 + i * 9.2, 0, zs - 17 - rnd(i + 11) * 2); h.rotation.y = (rnd(i + 13) - .5) * .3; g.add(h);
    chimneys.push(h.localToWorld(V(-1.2, 2.6 + 1.2 + 1.0, -.4))); }
  const firM = M(0x1f3a2c, { roughness: .9 }), snowM = M(0xeef3ff, { roughness: .9 });
  for (let i = 0; i < 14; i++) { const t = new THREE.Group(), s = 1.6 + rnd(i + 40) * 1.6; t.position.set(-34 + i * 5.3 + rnd(i + 41) * 2, 0, zs - 12 - rnd(i + 42) * 3); t.scale.setScalar(s); g.add(t);
    mesh(cyl(.06, .09, .6, 8), M(0x4a3526), 0, .3, 0, t); for (let k = 0; k < 3; k++) { mesh(new THREE.ConeGeometry(.75 - k * .2, .9, 10), firM, 0, .7 + k * .5, 0, t); mesh(new THREE.ConeGeometry(.6 - k * .17, .3, 10), snowM, 0, 1.02 + k * .5, 0, t); } }
  // street lamps on wooden poles along the near edge, warm pools of light on the snow
  for (let i = 0; i < 5; i++) { const x = -20 + i * 11, z = zs - 2.2, p = new THREE.Group(); p.position.set(x, 0, z); g.add(p);
    mesh(cyl(.07, .09, 5.2, 8), M(0x5a4532, { roughness: .9 }), 0, 2.6, 0, p); mesh(cyl(.025, .025, 1.0, 6), M(0x333333), 0, 5.0, .45, p).rotation.x = Math.PI / 2;
    mesh(new THREE.ConeGeometry(.22, .18, 16, 1, true), M(0x2c2c2c, { side: THREE.DoubleSide }), 0, 4.9, .95, p);
    const b = mesh(sph(.08, 12), new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd48a, emissiveIntensity: 3 }), 0, 4.82, .95, p); b.userData.noOutline = true;
    const L = new THREE.SpotLight(0xffc77a, 30, 14, .75, .6, 1.4); L.position.set(x, 4.8, z + .95); L.target.position.set(x, 0, z + 1.6); g.add(L, L.target); lamps.push(L); }
  // telegraph wires between the lamps
  const wire = M(0x111111); for (let i = 0; i < 4; i++) { const a = V(-20 + i * 11, 4.95, zs - 2.2), b = V(-9 + i * 11, 4.95, zs - 2.2), m = a.clone().lerp(b, .5).add(V(0, -.5, 0));
    const t = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 20, .008, 4), wire, 0, 0, 0, g, false); t.userData.noOutline = true; }
  // tyre tracks and footpaths in the street snow
  const trk = mesh(new THREE.PlaneGeometry(90, 1.2), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(1024, 32, (c, w, h) => { c.fillStyle = 'rgba(70,80,120,.28)'; c.fillRect(0, 4, w, 6); c.fillRect(0, 22, w, 6); }) }), 0, .005, zs - .2, g, false);
  trk.rotation.x = -Math.PI / 2;
  g.traverse(o => { if (o.isMesh && o.castShadow === undefined) o.castShadow = true; });
  g.userData = { chimneys, lamps };
  return g;
}
