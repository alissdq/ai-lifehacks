// Snowy village: ground, street, houses with carved window frames, fences, poles, trees, shop, props.
import * as THREE from 'three';
import { pbr, M, mesh, box, cyl, sph, rnd, canvasTex, model } from './util.js';

export const PATH_PTS = [[-3, 9.5], [4.2, 9.5], [8, 8.2], [11.5, 4.5], [15, 1.2], [19, 0], [26, 0], [200, 0]];
export const path = new THREE.CatmullRomCurve3(PATH_PTS.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
export const PATH_LEN = path.getLength();
// arc length s -> position/heading
export function onPath(s) {
  const u = THREE.MathUtils.clamp(s / PATH_LEN, 0, 1);
  const p = path.getPointAt(u), t = path.getTangentAt(u);
  return { p, yaw: Math.atan2(-t.z, t.x) };
}
// s of the point on path nearest to x on the straight street part
export function sAtX(x) { return PATH_LEN - (200 - x); }

const FENCE_TEX = ['brown_planks_05', 'blue_painted_planks', 'green_rough_planks'];
export function buildWorld(scene) {
  const W = {};
  const snowM = pbr('snow_02', 60, 60, { normalScale: .8, color: 0xffffff });
  const ground = mesh(new THREE.PlaneGeometry(400, 400), snowM, 60, 0, 0, scene); ground.rotation.x = -Math.PI / 2;
  // trodden street with tyre tracks (decal)
  const trackTex = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (const y0 of [70, 186]) for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(120,128,140,${.06 + rnd(i + y0) * .07})`; g.lineWidth = 8 + rnd(i + y0 + 1) * 16;
      g.beginPath(); g.moveTo(0, y0 + (rnd(i + y0 + 2) - .5) * 18);
      for (let x = 0; x <= w; x += 64) g.lineTo(x, y0 + Math.sin(x * .01 + i) * 4 + (rnd(i + y0 + 3) - .5) * 14);
      g.stroke();
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(105,115,130,.10)'; g.beginPath(); g.ellipse(rnd(i + 70) * w, 110 + rnd(i + 80) * 40, 6, 3.5, rnd(i) * 3, 0, 7); g.fill(); }
  });
  trackTex.repeat.set(12, 1);
  const road = mesh(new THREE.PlaneGeometry(240, 8), new THREE.MeshStandardMaterial({ map: trackTex, transparent: true, depthWrite: false, roughness: 1 }), 80, .01, 0, scene, false);
  road.rotation.x = -Math.PI / 2;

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
  function fenceRun(x0, x1, z, col = 0xa58a6a, gapAt = null) {
    const n = Math.floor((x1 - x0) / .16), geo = box(.14, 1, .03), mat = pbr(FENCE_TEX[Math.floor(Math.abs(x0) * 7) % 3], .25, 1, { color: col });
    const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.receiveShadow = true; const m4 = new THREE.Matrix4();
    let c = 0;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * .16 + .08; if (gapAt && x > gapAt[0] && x < gapAt[1]) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); continue; }
      const hh = 1.25 + rnd(i * 3.1 + x0) * .15; m4.compose(new THREE.Vector3(x, hh / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, hh, 1)); im.setMatrixAt(i, m4); c++;
    }
    scene.add(im);
    for (const y of [.35, 1.0]) { const segs = gapAt ? [[x0, gapAt[0]], [gapAt[1], x1]] : [[x0, x1]]; for (const [a, b] of segs) if (b > a) { mesh(box(b - a, .08, .05), mat, (a + b) / 2, y, z - .04, scene); mesh(box(b - a, .05, .07), snowCap, (a + b) / 2, y + .06, z - .04, scene, false); } }
    for (let x = x0; x <= x1; x += 2.4) { if (gapAt && x > gapAt[0] && x < gapAt[1]) continue; mesh(box(.1, 1.5, .1), M(0x6e5a44), x, .75, z - .07, scene); }
    const dr = mesh(sph(1, 14), snowCap, (x0 + x1) / 2, -.55, z + .15, scene, false); dr.scale.set((x1 - x0) / 2, .75, .6);
    return im;
  }
  // ---------- trees ----------
  const barkM = pbr('bark_brown_02', 1, 2, { color: 0x8a8580 });
  const birchTex = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#ecebe6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(30,30,30,${.5 + rnd(i) * .4})`; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 8 + rnd(i + 3) * 30, 2 + rnd(i + 4) * 5); } });
  const birchM = new THREE.MeshStandardMaterial({ map: birchTex, roughness: .9 });
  function branch(parent, len, r, depth, seed, mat) {
    const g = new THREE.Group(); parent.add(g);
    const m = new THREE.Mesh(cyl(r * .62, r, len, depth > 2 ? 7 : 4), mat); m.position.y = len / 2; m.castShadow = depth > 1; g.add(m);
    if (depth > 0) for (let i = 0; i < (depth > 2 ? 4 : 3); i++) {
      const c = branch(g, len * (.55 + rnd(seed + i) * .25), r * .58, depth - 1, seed * 3 + i * 17 + 1, mat);
      c.position.y = len * (.45 + rnd(seed + i + 40) * .55); c.rotation.z = (rnd(seed + i + 9) - .5) * 1.5; c.rotation.x = (rnd(seed + i + 19) - .5) * 1.2; c.rotation.y = rnd(seed + i + 29) * 6.28;
    }
    return g;
  }
  function tree(x, z, s, bir) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); branch(g, 3.2, .2, 4, Math.floor(x * 13 + z * 7 + 100), bir ? birchM : barkM); }
  const firM = M(0x2a4636, { roughness: .9 });
  function fir(x, z, s) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    mesh(cyl(.12, .18, 1.2, 6), barkM, 0, .6, 0, g);
    for (let i = 0; i < 6; i++) { const r = 1.6 - i * .24, y = .9 + i * .62; mesh(new THREE.ConeGeometry(r, 1.2, 9), firM, 0, y, 0, g); const sn = mesh(new THREE.ConeGeometry(r * .82, .45, 9), snowCap, 0, y + .32, 0, g); sn.rotation.y = .3; }
  }
  // ---------- layout ----------
  // north side (z<0): houses every ~12 m; shop at x=34; Tolik's house at x=150
  const NX = [-22, -9, 4, 16, 46, 58, 70, 82, 94, 106, 118, 130, 162, 174];
  NX.forEach((x, i) => { house(x, -1, { w: 6.5 + rnd(i) * 1.5, seed: i * 7 + 3 }); fenceRun(x - 5.5, x + 5.5, -6.5, 0xffffff, [x + 2.6, x + 4.2]); });
  W.tolik = house(150, -1, { w: 7.5, mat: siding[1], seed: 2, door: true }); fenceRun(144.5, 155.5, -6.5, 0xffffff, [151.2, 154.6]);
  // south side (z>0)
  const SX = [-24, -12, 24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168];
  SX.forEach((x, i) => house(x, 1, { w: 6.5 + rnd(i + 40) * 1.5, seed: i * 5 + 11 }));
  SX.forEach((x, i) => fenceRun(x - 5.5, x + 5.5, 6.5, 0xffffff));
  // Mikhailovich's house + yard (south, x=0): yard fence with gate gap where the rails leave
  W.mikhHouse = house(-1, 1, { w: 8, mat: siding[2], seed: 4, door: true, z: 18.5 });
  fenceRun(-6, 13, 6.5, 0xe8dcc8, [8.8, 12.6]);
  // side fence of the yard that the cart crashes into (along z at x=5.6)
  const crash = new THREE.Group(); crash.position.set(5.6, 0, 0); scene.add(crash);
  const cm = pbr('brown_planks_05', .25, 1, { color: 0xe8dcc8 });
  for (let z = 6.8; z < 15.2; z += .16) mesh(box(.03, 1.3 + rnd(z * 9) * .12, .14), cm, 0, .66, z, crash);
  for (const y of [.35, 1.0]) mesh(box(.05, .08, 8.4), cm, -.04, y, 11, crash);
  W.crashFence = crash;
  // shop "ПРОДУКТЫ" at x=34 north
  W.shop = (() => {
    const g = new THREE.Group(); g.position.set(34, 0, -12); scene.add(g);
    const w = 10, h = 3.6, d = 6;
    mesh(box(w, h, d - 1.6), brick, 0, h / 2, -.8, g);
    // hollow front: wall pieces around two windows and the door, so the interior is visible
    const fz = d / 2 - .1, fw = (x0, x1, y0, y1) => mesh(box(x1 - x0, y1 - y0, .2), brick, (x0 + x1) / 2, (y0 + y1) / 2, fz, g);
    fw(-5, -4.6, 0, h); fw(4.6, 5, 0, h); fw(-1.4, -.65, 0, h); fw(.65, 1.4, 0, h); fw(-.65, .65, 2.35, h);
    for (const wx of [-3, 3]) { fw(wx - 1.6, wx + 1.6, 0, .75); fw(wx - 1.6, wx + 1.6, 2.75, h); }
    for (const sx of [-5, 5]) mesh(box(.2, h, 1.6), brick, sx * .98, h / 2, d / 2 - .8, g);
    mesh(box(w - .4, .05, 1.6), M(0x7a6650), 0, .02, d / 2 - .8, g, false); mesh(box(w - .4, .05, 1.6), M(0xf3ead2, { emissive: 0xffe2b0, emissiveIntensity: .3 }), 0, h - .05, d / 2 - .8, g, false);
    mesh(box(w + .3, .35, d + .3), M(0x9a9a98), 0, h + .15, 0, g); mesh(box(w + .4, .3, d + .4), snowCap, 0, h + .45, 0, g);
    // sign
    const signTex = canvasTex(1024, 192, (c, W2, H2) => { c.fillStyle = '#1f4f8f'; c.fillRect(0, 0, W2, H2); c.strokeStyle = '#e8e2d0'; c.lineWidth = 10; c.strokeRect(10, 10, W2 - 20, H2 - 20);
      c.fillStyle = '#ffffff'; c.font = 'bold 128px Inter, DejaVu Sans, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ПРОДУКТЫ', W2 / 2, H2 / 2 + 6); });
    mesh(box(6, 1.1, .12), new THREE.MeshStandardMaterial({ map: signTex, roughness: .6, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: .15 }), 0, h + 1.05, d / 2 + .1, g);
    // shop windows with lit interior shelves
    const interior = new THREE.Group(); g.add(interior);
    const wallIn = M(0xf3ead2, { emissive: 0xffe2b0, emissiveIntensity: .35 });
    for (const wx of [-3, 3]) {
      mesh(box(3.2, 2.0, .05), M(0x2a3a48, { metalness: .5, roughness: .05, transparent: true, opacity: .35 }), wx, 1.75, d / 2 + .03, g, false);
      mesh(box(3.4, .12, .12), trim, wx, 2.8, d / 2 + .06, g); mesh(box(3.4, .12, .12), trim, wx, .7, d / 2 + .06, g);
      mesh(box(.1, 2.1, .1), trim, wx, 1.75, d / 2 + .06, g);
      mesh(box(4.6, 3.4, .05), wallIn, wx, 1.75, d / 2 - 1.55, interior, false);
      for (let sh = 0; sh < 3; sh++) {
        const y = 1.05 + sh * .6; mesh(box(3.0, .05, .4), M(0x8a6a48), wx, y, d / 2 - 1.0, interior, false);
        for (let k = 0; k < 9; k++) {
          const kind = (k + sh) % 3, px = wx - 1.3 + k * .32;
          if (kind === 0) { const l = mesh(new THREE.CapsuleGeometry(.07, .16, 4, 8), M(0xb87a3c, { roughness: .8 }), px, y + .09, d / 2 - 1.0, interior, false); l.rotation.z = Math.PI / 2; }
          else if (kind === 1) mesh(cyl(.06, .06, .18, 10), M([0xc0392b, 0x2e86c1, 0xf1c40f][k % 3], { roughness: .4 }), px, y + .12, d / 2 - 1.0, interior, false);
          else mesh(cyl(.07, .07, .2, 10), M(0xd9e6c8, { roughness: .1, transparent: true, opacity: .8 }), px, y + .13, d / 2 - 1.0, interior, false);
        }
      }
    }
    const pl = new THREE.PointLight(0xffd7a0, 6, 6, 1.5); pl.position.set(0, 2.2, d / 2 - .6); g.add(pl);
    // door with sign
    mesh(box(1.3, 2.3, .1), M(0x6b4a32, { roughness: .6 }), 0, 1.2, d / 2 + .04, g);
    mesh(box(.8, 1.0, .02), M(0x2a3a48, { metalness: .5, roughness: .05 }), 0, 1.55, d / 2 + .1, g, false);
    const open = canvasTex(256, 96, (c, W2, H2) => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#c0392b'; c.font = 'bold 50px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ОТКРЫТО', W2 / 2, H2 / 2); });
    mesh(box(.6, .22, .02), new THREE.MeshStandardMaterial({ map: open }), 0, 1.75, d / 2 + .12, g, false);
    mesh(box(2.4, .3, 1.4), M(0x9a9a98, { roughness: 1 }), 0, .15, d / 2 + .7, g); mesh(box(2.0, .3, .8), M(0x9a9a98, { roughness: 1 }), 0, .45, d / 2 + .45, g);
    mesh(box(3, .12, 1.4), snowCap, 0, 3.0, d / 2 + .7, g); mesh(cyl(.05, .05, 2.9, 8), trim, -1.3, 1.45, d / 2 + 1.3, g); mesh(cyl(.05, .05, 2.9, 8), trim, 1.3, 1.45, d / 2 + 1.3, g);
    return g;
  })();
  fenceRun(27, 29.5, -6.5, 0xffffff); fenceRun(38.5, 41, -6.5, 0xffffff);
  // power poles + wires
  const poleM = M(0x5a4a3c, { roughness: 1 }), wireM = M(0x222222);
  for (let x = -30; x < 190; x += 22) { mesh(cyl(.11, .14, 7.5, 8), poleM, x, 3.75, -7.4, scene); mesh(box(1.4, .1, .1), poleM, x, 7.1, -7.4, scene); }
  for (let x = -30; x < 168; x += 22) for (const dz of [-.55, .55]) {
    const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector3(x + u * 22, 7.15 - Math.sin(u * Math.PI) * .7, -7.4 + dz)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .012, 4), wireM, 0, 0, 0, scene, false);
  }
  // trees behind houses and between them
  for (let i = 0; i < 26; i++) tree(-30 + i * 8.5 + rnd(i) * 4, -20 - rnd(i + 3) * 8, 1.2 + rnd(i + 5) * .7, i % 3 === 0);
  for (let i = 0; i < 24; i++) tree(-28 + i * 9 + rnd(i + 30) * 4, 21 + rnd(i + 33) * 8, 1.1 + rnd(i + 35) * .6, i % 2 === 0);
  for (let i = 0; i < 16; i++) fir(-26 + i * 13 + rnd(i + 60) * 5, -27 - rnd(i + 61) * 6, 1.5 + rnd(i + 62) * .6);
  for (let i = 0; i < 14; i++) fir(-20 + i * 14 + rnd(i + 70) * 5, 29 + rnd(i + 71) * 6, 1.4 + rnd(i + 72) * .5);
  for (let i = 0; i < 12; i++) { const x = -18 + i * 16 + rnd(i + 90) * 4; if (x > 25 && x < 44) continue; tree(x, -8.2 - rnd(i + 91) * .6, .9 + rnd(i + 92) * .4, true); }
  // props
  const put = (name, x, z, s = 1, ry = 0) => { const m = model(name, s); m.position.set(x, 0, z); m.rotation.y = ry; scene.add(m); return m; };
  put('covered_car', 52, -5.2, 1, .05); put('covered_car', 112, 5.0, 1, Math.PI + .1);
  put('painted_wooden_bench', 30.5, -7.6, 1, 0); put('wooden_barrels_01', 39.5, -7.8, 1, .4); put('wooden_crate_01', 38.6, -7.5, 1.4, .3);
  put('old_tyre', -4.5, 7.6, 1.3, 0); put('wooden_bucket_01', 3.6, 13.6, 1.2, 0);
  put('street_lamp_01', 41.5, -6.9, 1, Math.PI / 2); put('street_lamp_01', 101, -6.9, 1, Math.PI / 2);
  for (const x of [41.5, 101]) { const l = new THREE.PointLight(0xffb060, 14, 16, 1.4); l.position.set(x, 4.2, -5.6); scene.add(l); const bulb = mesh(sph(.22, 10, 8), M(0xffd090, { emissive: 0xffa040, emissiveIntensity: 3 }), x, 4.3, -5.6, scene, false); }
  put('metal_jerrycan', 4.2, 14.2, 1, .6);
  // stump in the yard (samovar stands on it in the opening)
  W.stump = mesh(cyl(.32, .38, .55, 18), pbr('bark_brown_02', 1, .5), 1.1, .275, 11.0, scene); W.stump.add(mesh(cyl(.3, .3, .02, 18), M(0xc9a57a), 0, .285, 0, null));
  // hill for the opening shot ("только с горки")
  const hill = mesh(sph(20, 48), snowM, -66, -14, 0, scene); hill.scale.set(1, 1, .8);
  W.hill = { cx: -66, cy: -14, r: 20 };
  // note on Tolik's door
  const note = canvasTex(256, 320, (c, w2, h2) => { c.fillStyle = '#f5f1e4'; c.fillRect(0, 0, w2, h2); c.fillStyle = '#c9c3b0'; for (let y = 60; y < h2; y += 34) c.fillRect(14, y, w2 - 28, 1);
    c.fillStyle = '#1d3d8f'; c.font = 'italic 600 34px DejaVu Serif, serif'; c.textAlign = 'center'; ['Ушёл', 'пить чай', 'к Михалычу!', '', 'Толик'].forEach((l, i) => c.fillText(l, w2 / 2, 55 + i * 50)); });
  W.note = mesh(box(.32, .4, .005), new THREE.MeshStandardMaterial({ map: note, roughness: .9 }), 150 + 3.75 - 1.0, 1.55, -13 + 2.75 + .07, scene, false); W.note.rotation.z = .04;
  return W;
}

