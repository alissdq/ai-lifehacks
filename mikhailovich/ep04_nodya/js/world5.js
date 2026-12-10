// Episode 4 v2 world: blue-hour winter spruce forest. Instanced spruces with drooping jagged tiers and snow on
// the branches (vertex colours), soft snow ground, clutter near the camp (grass, sticks, cones, rocks), stars, moon.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pbr, M, mesh, box, cyl, sph, canvasTex, rnd } from './util.js';

const C = (h) => new THREE.Color(h);
// one spruce variant as a single merged, vertex-coloured geometry (height ~ 1 per unit scale * 9)
function spruceGeo(seed) {
  const parts = [], green = [C(0x1d3a2a), C(0x24452f), C(0x173222)], snowC = C(0xe9eef8), trunkC = C(0x3b2a20);
  const trunk = new THREE.CylinderGeometry(.09, .2, 2.0, 7).translate(0, 1.0, 0); paint(trunk, () => trunkC); parts.push(trunk);
  const tiers = 9 + (rnd(seed) * 3 | 0);
  for (let i = 0; i < tiers; i++) {
    const u = i / (tiers - 1), r = 2.05 * (1 - u * .9) + .12, y = 1.0 + u * 7.4, hgt = .95 + (1 - u) * .5, seg = 30;
    const g = new THREE.ConeGeometry(r, hgt, seg, 5, true); const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      let x = p.getX(k), yy = p.getY(k), z = p.getZ(k); const a = Math.atan2(z, x), rr = Math.hypot(x, z) / r;
      const jag = 1 + .22 * Math.sin(a * 9 + seed + i) * rnd(seed * 3 + i) + .12 * Math.sin(a * 23 + i * 2);
      x *= jag; z *= jag; yy -= rr * rr * .35 * (1 - u * .5);                 // droop at the tips
      p.setXYZ(k, x, yy, z);
    }
    g.computeVertexNormals(); g.rotateY(rnd(seed + i * 7) * 6.28); g.translate(0, y, 0);
    // under-side (darker, closes the cone visually)
    const ug = new THREE.CircleGeometry(r * .92, seg).rotateX(Math.PI / 2).translate(0, y - hgt / 2 - .05, 0);
    paint(g, (pos, nrm, k) => { const top = nrm.y > .45 && rnd(k * 7 + i) > .28 && (pos.y - (y - hgt / 2)) > hgt * (.1 + rnd(k + i) * .35); const gc = green[(k + i) % 3].clone().multiplyScalar(.7 + rnd(k * 3 + seed) * .55); return top ? snowC.clone().multiplyScalar(.9 + rnd(k) * .1) : gc; });
    paint(ug, () => C(0x10221a)); parts.push(g, ug);
  }
  const cap = new THREE.ConeGeometry(.16, .9, 8).translate(0, 8.75, 0); paint(cap, (p, n) => n.y > .3 ? snowC : green[0]); parts.push(cap);
  const m = mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)); m.computeBoundingSphere(); return m;
}
function paint(g, f) {
  const p = g.attributes.position, n = g.attributes.normal || (g.computeVertexNormals(), g.attributes.normal), c = new Float32Array(p.count * 3);
  const pos = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let k = 0; k < p.count; k++) { pos.fromBufferAttribute(p, k); nrm.fromBufferAttribute(n, k); const col = f(pos, nrm, k); c.set([col.r, col.g, col.b], k * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

export function buildWorld5(scene) {
  const W = {};
  const snowM = pbr('snow_02', 60, 60, { normalScale: .9, color: 0xeef2fb }); snowM.map = null;
  const ground = mesh(new THREE.PlaneGeometry(400, 400, 120, 120), snowM, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2;
  { const p = ground.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y);
    const bump = Math.sin(x * .21) * Math.cos(y * .17) * .35 + Math.sin(x * .07 + y * .05) * .5 + Math.sin(x * .9 + y * 1.3) * .04;
    p.setZ(i, r < 5 ? Math.sin(x * 1.1 + y * .8) * .015 : bump * Math.min(1, (r - 5) / 6)); } ground.geometry.computeVertexNormals(); }
  const snowCap = M(0xf2f5fc, { roughness: .9 }); W.snowCap = snowCap;
  // soft snow drifts
  for (let i = 0; i < 40; i++) { const a = rnd(i + 70) * 6.28, r = 3.4 + rnd(i + 71) * 12; const d = mesh(sph(1, 16), snowCap, Math.cos(a) * r, -.12, Math.sin(a) * r, scene); d.scale.set(.6 + rnd(i) * 1.4, .2 + rnd(i + 1) * .3, .5 + rnd(i + 2) * .9); d.rotation.y = rnd(i + 5) * 3; }
  // ---------- spruces (instanced, 5 variants) ----------
  const treeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: false });
  const spots = [];
  const keep = (x, z) => Math.hypot(x, z) > 4.6 && !(Math.abs(z + 11) < 2.0 && x > -24 && x < -10);
  for (let i = 0; i < 420; i++) { const a = rnd(i + 200) * 6.28, r = 5 + Math.pow(rnd(i + 300), .8) * 60; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (keep(x, z)) spots.push([x, z, .55 + rnd(i + 400) * .55, i]); }
  [[-3.9, -4.8, .62], [5.0, -4.3, .8], [-5.8, 1.6, .85], [6.0, 2.4, .7], [-1.8, -6.9, .9], [2.4, 6.4, .8], [-4.3, 5.9, .66], [4.8, -1.0, .5], [-5.2, -2.2, .55], [1.2, -5.6, .58]].forEach((f, i) => spots.push([f[0], f[1], f[2], i + 900]));
  for (let i = 0; i < 22; i++) { const x = -25 + i * .75 + rnd(i + 500) * .5, s = i % 2 ? 1 : -1; spots.push([x, -11 + s * (2.6 + rnd(i + 510) * 2.4), .5 + rnd(i + 520) * .4, i + 600]); }
  W.trees = spots;
  const NV = 5, geos = [...Array(NV)].map((_, v) => spruceGeo(v * 13 + 3));
  for (let v = 0; v < NV; v++) {
    const mine = spots.filter(s => s[3] % NV === v); const im = new THREE.InstancedMesh(geos[v], treeM, mine.length); im.castShadow = true; im.receiveShadow = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    mine.forEach((s, k) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(s[3] + 7) * 6.28); m4.compose(new THREE.Vector3(s[0], 0, s[1]), q, new THREE.Vector3(s[2], s[2] * (.9 + rnd(s[3] + 9) * .25), s[2])); im.setMatrixAt(k, m4); });
    scene.add(im);
  }
  // ---------- clutter near the camp ----------
  const grassM = M(0x5a4a34, { roughness: 1 }), stickM = M(0x4a3526, { roughness: 1 }), coneM = M(0x6a4428, { roughness: .9 }), rockM = M(0x6d6f76, { roughness: .85 });
  for (let i = 0; i < 34; i++) { const a = rnd(i + 1200) * 6.28, r = 2.9 + rnd(i + 1201) * 5; const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(g);
    for (let k = 0; k < 6; k++) { const b = mesh(cyl(.004, .008, .3 + rnd(i * 9 + k) * .35, 3), grassM, 0, .15, 0, g, false); b.rotation.set((rnd(i + k) - .5) * .9, 0, (rnd(i + k + 3) - .5) * .9); b.position.y = .14; } }
  for (let i = 0; i < 26; i++) { const a = rnd(i + 1300) * 6.28, r = 2.9 + rnd(i + 1301) * 5; const s = mesh(cyl(.01, .016, .3 + rnd(i) * .5, 5), stickM, Math.cos(a) * r, .015, Math.sin(a) * r, scene); s.rotation.set(Math.PI / 2, 0, rnd(i + 3) * 6); }
  for (let i = 0; i < 22; i++) { const a = rnd(i + 1400) * 6.28, r = 2.8 + rnd(i + 1401) * 4.5; const c = mesh(sph(.04, 8), coneM, Math.cos(a) * r, .03, Math.sin(a) * r, scene); c.scale.set(.8, .8, 1.4); c.rotation.y = rnd(i) * 6; }
  for (let i = 0; i < 9; i++) { const a = rnd(i + 1500) * 6.28, r = 2.6 + rnd(i + 1501) * 5; const c = mesh(new THREE.DodecahedronGeometry(.25 + rnd(i) * .35, 1), rockM, Math.cos(a) * r, .05, Math.sin(a) * r, scene); c.scale.y = .55; c.rotation.y = rnd(i + 2) * 6;
    const sn = mesh(sph(1, 12), snowCap, 0, .18, 0, c); sn.scale.set(.27 + rnd(i) * .3, .08, .27 + rnd(i) * .3); }
  // fallen trunk near camp
  const deadM = pbr('bark_brown_02', 1, 3);
  const ft = mesh(cyl(.22, .26, 4.2, 14), deadM, -3.8, .2, 1.6, scene); ft.rotation.set(0, .6, Math.PI / 2); const fs = mesh(new THREE.CapsuleGeometry(.16, 3.6, 6, 10), snowCap, -3.8, .4, 1.6, scene); fs.rotation.set(0, .6, Math.PI / 2); fs.scale.set(1, 1, .5);
  // ---------- sky: stars + moon ----------
  const N = 1100, sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const u = rnd(i + 900) * 2 - 1, th = rnd(i + 901) * 6.28, y = Math.abs(u) * .9 + .1, r = Math.sqrt(1 - y * y); sp.set([Math.cos(th) * r * 280, y * 280, Math.sin(th) * r * 280], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stTex = canvasTex(32, 32, g => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(220,230,255,.5)'); gr.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  W.stars = new THREE.Points(sg, new THREE.PointsMaterial({ map: stTex, size: 1.6, sizeAttenuation: true, transparent: true, depthWrite: false, fog: false, opacity: .8 }));
  W.stars.frustumCulled = false; scene.add(W.stars);
  const moonTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,252,240,1)'); gr.addColorStop(.26, 'rgba(250,248,235,1)'); gr.addColorStop(.31, 'rgba(210,220,255,.45)'); gr.addColorStop(1, 'rgba(150,170,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(190,190,180,.3)'; [[54, 56, 8], [72, 70, 6], [60, 76, 4], [74, 52, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
  W.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false })); W.moon.scale.set(34, 34, 1); W.moon.position.set(-90, 120, -170); scene.add(W.moon);
  return W;
}
