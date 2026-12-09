// Episode 3 world: frozen lake at night, snowy firs, distant village (hidden by blizzard until dawn).
import * as THREE from 'three';
import { pbr, M, mesh, box, cyl, sph, canvasTex, rnd } from './util.js';

export function buildWorld3(scene) {
  const W = {};
  const snowM = pbr('snow_02', 80, 80, { normalScale: .9, color: 0xe9eefa }); snowM.map = null;
  const ground = mesh(new THREE.PlaneGeometry(500, 500), snowM, 0, 0, -60, scene); ground.rotation.x = -Math.PI / 2;
  // icy patches on the lake (dark, glossy)
  const iceM = M(0x8fa8c8, { roughness: .12, metalness: .1, transparent: true, opacity: .55 });
  for (let i = 0; i < 14; i++) { const p = mesh(new THREE.CircleGeometry(1.5 + rnd(i) * 4, 24), iceM, -30 + rnd(i + 3) * 60, .005, -25 + rnd(i + 7) * 40, scene, false); p.rotation.x = -Math.PI / 2; p.scale.y = .5 + rnd(i + 9) * .6; }
  // wind ripples: low elongated drifts
  const driftM = M(0xf6f8ff, { roughness: .95 });
  for (let i = 0; i < 40; i++) { const d = mesh(sph(1, 14), driftM, -40 + rnd(i + 20) * 80, -.12, -40 + rnd(i + 30) * 60, scene); d.scale.set(1.5 + rnd(i) * 3, .25 + rnd(i + 1) * .25, .6 + rnd(i + 2)); d.rotation.y = .4 + rnd(i + 5) * .4; if (Math.hypot(d.position.x, d.position.z) < 6) d.visible = false; }
  // ---------- materials ----------
  const siding = [pbr('blue_painted_planks', 2, 1.5), pbr('green_rough_planks', 2, 1.5), pbr('weathered_plank_siding', 2, 1.5), pbr('brown_planks_05', 2, 1.5, { color: 0xe8d8b8 })];
  const roofM = pbr('grey_roof_01', 3, 2), trim = M(0xf1eee6, { roughness: .7 }), trim2 = M(0xd8c9a0, { roughness: .7 });
  const snowCap = M(0xf7f9fc, { roughness: .9 }), glass = M(0x1d2731, { metalness: .6, roughness: .06 });
  const brick = pbr('red_brick_03', 3, 2), brickSmall = pbr('red_brick_03', .6, 1.2), plank = pbr('weathered_planks', 1, 1);
  const glow = M(0xffc070, { emissive: 0xff9a3c, emissiveIntensity: 2.4 }), curtain = M(0xf4f1ea, { roughness: .9 });
  W.mats = { snowCap, trim, glass, plank };

  // carved window frame (nalichnik) facing +z
  function windowAt(g, x, y, zf, lit, tcol = trim) {
    mesh(box(1.0, 1.25, .06), glass, x, y, zf + .02, g);
    if (lit) mesh(box(.9, 1.15, .02), glow, x, y, zf - .06, g, false);
    mesh(box(.06, 1.25, .08), tcol, x, y, zf + .05, g); mesh(box(1.0, .06, .08), tcol, x, y + .2, zf + .05, g);
    mesh(box(.3, .9, .03), curtain, x - .32, y + .05, zf - .02, g, false); mesh(box(.3, .9, .03), curtain, x + .32, y + .05, zf - .02, g, false);
    for (const s of [-1, 1]) mesh(box(.14, 1.45, .1), tcol, x + s * .58, y, zf + .07, g);
    mesh(box(1.4, .12, .2), tcol, x, y - .72, zf + .1, g); mesh(box(1.45, .08, .26), snowCap, x, y - .64, zf + .12, g);
    const sh = new THREE.Shape(); sh.moveTo(-.7, 0); sh.lineTo(.7, 0); sh.lineTo(.5, .22); sh.quadraticCurveTo(0, .55, -.5, .22); sh.lineTo(-.7, 0);
    mesh(new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false }), tcol, x, y + .72, zf + .02, g);
  }
  function gableRoof(g, w, d, h, rh, mat) {
    const ang = Math.atan2(rh, d / 2 + .5), len = Math.hypot(d / 2 + .5, rh) + .1;
    for (const s of [-1, 1]) {
      const r = mesh(box(w + .8, .12, len), mat, 0, h + rh / 2, s * (d / 4 + .25), g); r.rotation.x = s * ang;
      const sc = mesh(box(w + .9, .16, len), snowCap, 0, h + rh / 2 + .13, s * (d / 4 + .25), g); sc.rotation.x = s * ang;
      for (let i = 0; i < 9; i++) { const ic = mesh(new THREE.ConeGeometry(.035, .12 + rnd(i + w * 7 + s) * .3, 5), M(0xdfeefa, { roughness: .1, transparent: true, opacity: .85 }), -w / 2 + (i + .5) * w / 9, h - .12, s * (d / 2 + .45), g, false); ic.rotation.x = Math.PI; }
    }
    const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(0, rh); tri.lineTo(d / 2, 0); tri.lineTo(-d / 2, 0);
    for (const s of [-1, 1]) { const t = mesh(new THREE.ShapeGeometry(tri), g.userData.sid, s * w / 2, h, 0, g); t.rotation.y = s * Math.PI / 2; }
  }
  function house(x, side, o = {}) {
    const w = o.w || 7, d = o.d || 5.5, h = o.h || 3, rh = o.rh || 1.8, k = o.seed || Math.floor(x * 3 + side * 5 + 50);
    const g = new THREE.Group(); g.position.set(x, 0, side * (o.z || 13)); g.rotation.y = side > 0 ? Math.PI : 0; scene.add(g);
    const sid = o.mat || siding[k % siding.length]; g.userData.sid = sid;
    mesh(box(w, h, d), sid, 0, h / 2 + .35, 0, g);
    mesh(box(w + .15, .45, d + .15), M(0x8a8c8f, { roughness: .95 }), 0, .2, 0, g);
    for (const cx of [-w / 2, w / 2]) for (const cz of [-d / 2, d / 2]) mesh(box(.18, h, .18), o.trim || trim, cx, h / 2 + .35, cz, g);
    const roofG = new THREE.Group(); roofG.rotation.y = Math.PI / 2; roofG.position.y = .35; g.add(roofG); roofG.userData.sid = sid;
    gableRoof(roofG, d, w, h, rh, roofM);
    const nWin = o.win || 3;
    for (let i = 0; i < nWin; i++) windowAt(g, -w / 2 + (i + .5) * w / nWin, h * .55 + .4, d / 2, rnd(k + i) > .12, o.trim || (k % 3 ? trim : trim2));
    const ch = mesh(box(.55, 1.6, .55), brickSmall, w * .22, h + rh * .7 + .35, -d * .1, g); mesh(box(.65, .14, .65), snowCap, w * .22, h + rh * .7 + 1.18, -d * .1, g);
    if (rnd(k + 9) > .5) { const a = new THREE.Group(); a.position.set(-w * .25, h + rh + .35, 0); g.add(a); mesh(cyl(.02, .02, 1.6, 6), M(0x555555), 0, .8, 0, a); for (let i = 0; i < 4; i++) mesh(cyl(.012, .012, .7 - i * .12, 5), M(0x555555), 0, 1.0 + i * .18, 0, a).rotation.z = Math.PI / 2; }
    // snow drift along the front wall
    const dr = mesh(sph(1, 16), snowCap, 0, -.35, d / 2 + .3, g); dr.scale.set(w * .55, .7, .8);
    if (o.door) { mesh(box(1.0, 2.0, .08), M(0x5b3a26, { roughness: .7 }), w / 2 - 1.0, 1.35, d / 2 + .02, g); mesh(box(1.6, .3, 1.0), plank, w / 2 - 1.0, .3, d / 2 + .5, g); }
    if (rnd(k + 3) > .4) { // woodpile
      const wp = new THREE.Group(); wp.position.set(-w / 2 - .9, 0, d / 4); g.add(wp);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const l = mesh(cyl(.11, .11, 1.0, 8), M(0x9a7550, { roughness: 1 }), 0, .12 + r * .21, c * .23 - .6 + (r % 2) * .1, wp); l.rotation.z = Math.PI / 2; }
      mesh(box(1.1, .1, 1.5), snowCap, 0, .95, -.1, wp);
    }
    return g;
  }
  // ---------- firs (shore) ----------
  const firM = M(0x203a2c, { roughness: .9 }), firM2 = M(0x2a4a36, { roughness: .9 }), barkM = M(0x4a3528, { roughness: 1 });
  function fir(x, z, s, k) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd(k) * 6; scene.add(g);
    mesh(cyl(.12, .18, 1.2, 6), barkM, 0, .6, 0, g);
    for (let i = 0; i < 6; i++) { const r = 1.6 - i * .24, y = .9 + i * .62; mesh(new THREE.ConeGeometry(r, 1.2, 9), i % 2 ? firM : firM2, 0, y, 0, g); const sn = mesh(new THREE.ConeGeometry(r * .8, .42, 9), snowCap, 0, y + .33, 0, g); sn.rotation.y = .3; }
    return g;
  }
  W.firs = [];
  for (let i = 0; i < 70; i++) { const a = rnd(i + 200) * 6.28, r = 26 + rnd(i + 300) * 22; const x = Math.cos(a) * r, z = Math.sin(a) * r * .8 - 10; if (z < -55 || (z > 9 && Math.abs(x) < 30)) continue; W.firs.push(fir(x, z, 1.2 + rnd(i + 400) * 1.3, i)); }
  // close firs framing the igloo site
  [[-7, -6, 1.6], [-9.5, -3, 2.1], [8, -7, 1.8], [10.5, -2.5, 1.4], [-6, -11, 2.4], [5, -12, 2.2]].forEach((f, i) => W.firs.push(fir(f[0], f[1], f[2], i + 90)));
  // ---------- village 100 m away (+z, hidden by the blizzard) ----------
  W.village = new THREE.Group(); scene.add(W.village);
  const VX = [[-20, 100, 0.3], [-10, 104, -.2], [0, 99, .1], [10, 103, -.3], [20, 100, .2], [-15, 114, 0], [5, 116, .2], [16, 113, -.1], [-26, 110, .4], [27, 109, -.3]];
  VX.forEach(([x, z, ry], i) => { const h = house(0, -1, { w: 6.5 + rnd(i) * 1.5, seed: i * 7 + 3 }); h.position.set(x, 0, z); h.rotation.y = Math.PI + ry; W.village.add(h); });
  return W;
}
