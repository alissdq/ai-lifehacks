// Episode 4 world: winter spruce forest at night — snow ground, firs, birches, fallen trunks, stars and moon.
import * as THREE from 'three';
import { pbr, M, mesh, box, cyl, sph, canvasTex, rnd } from './util.js';

const birchTex = canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#ece8df'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const y = rnd(i) * h, x = rnd(i + 3) * w, l = 6 + rnd(i + 5) * 26; g.fillStyle = `rgba(30,28,26,${.55 + rnd(i + 7) * .4})`; g.fillRect(x - l / 2, y, l, 2 + rnd(i + 9) * 4); }
  for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(120,110,100,.18)'; g.fillRect(rnd(i + 40) * w, rnd(i + 41) * h, 3, 1); }
});

export function buildWorld4(scene) {
  const W = {};
  const snowM = pbr('snow_02', 60, 60, { normalScale: .8, color: 0xe9eefa }); snowM.map = null;
  const ground = mesh(new THREE.PlaneGeometry(400, 400, 80, 80), snowM, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2;
  { const p = ground.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); p.setZ(i, r < 7 ? 0 : (Math.sin(x * .21) * Math.cos(y * .17) * .35 + Math.sin(x * .07 + y * .05) * .5) * Math.min(1, (r - 7) / 6)); } ground.geometry.computeVertexNormals(); }
  const snowCap = M(0xf3f6fc, { roughness: .9 }); W.snowCap = snowCap;
  // snow lumps around the camp
  for (let i = 0; i < 26; i++) { const a = rnd(i + 70) * 6.28, r = 3.6 + rnd(i + 71) * 9; const d = mesh(sph(1, 14), snowCap, Math.cos(a) * r, -.1, Math.sin(a) * r, scene); d.scale.set(.5 + rnd(i) * 1.2, .18 + rnd(i + 1) * .25, .4 + rnd(i + 2) * .8); d.rotation.y = rnd(i + 5) * 3; }
  // ---------- firs ----------
  const firM = M(0x1c3527, { roughness: .9 }), firM2 = M(0x254634, { roughness: .9 }), barkM = M(0x4a3528, { roughness: 1 });
  function fir(x, z, s, k) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd(k) * 6; scene.add(g);
    mesh(cyl(.12, .18, 1.2, 6), barkM, 0, .6, 0, g);
    for (let i = 0; i < 7; i++) { const r = 1.6 - i * .21, y = .9 + i * .6; mesh(new THREE.ConeGeometry(r, 1.2, 9), i % 2 ? firM : firM2, 0, y, 0, g); const sn = mesh(new THREE.ConeGeometry(r * .82, .4, 9), snowCap, 0, y + .34, 0, g); sn.rotation.y = .3; }
    return g;
  }
  // ---------- birches ----------
  const birchM = new THREE.MeshStandardMaterial({ map: birchTex, roughness: .8 }), twigM = M(0x3a2a22, { roughness: 1 });
  function birch(x, z, s, k) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd(k) * 6; scene.add(g);
    const tr = mesh(cyl(.09, .14, 7, 10), birchM, 0, 3.5, 0, g); tr.rotation.z = (rnd(k + 1) - .5) * .08;
    for (let i = 0; i < 9; i++) { const b = mesh(cyl(.015, .03, 1.6, 5), twigM, 0, 3.2 + i * .42, 0, g); b.rotation.set(0, i * 2.3, .7 + rnd(k + i) * .4); b.position.x = Math.cos(i * 2.3) * .5; b.position.z = -Math.sin(i * 2.3) * .5; }
    return g;
  }
  W.firs = [];
  const keep = (x, z) => Math.hypot(x, z) > 5.2 && !(Math.abs(z + 11) < 2.2 && x > -24 && x < -10);
  for (let i = 0; i < 150; i++) { const a = rnd(i + 200) * 6.28, r = 6 + rnd(i + 300) * 40; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (!keep(x, z)) continue; W.firs.push(fir(x, z, 1.1 + rnd(i + 400) * 1.4, i)); }
  [[-4.2, -5.2, 1.5], [5.4, -4.6, 1.9], [-6.2, 1.8, 2.1], [6.4, 2.6, 1.7], [-2.0, -7.4, 2.3], [2.6, 7.0, 2.0], [-4.6, 6.4, 1.6]].forEach((f, i) => W.firs.push(fir(f[0], f[1], f[2], i + 90)));
  // dense firs along the "lost" walk path (z ≈ -11, x -24..-10)
  for (let i = 0; i < 16; i++) { const x = -25 + i * 1.0 + rnd(i + 500) * .6, s = i % 2 ? 1 : -1; W.firs.push(fir(x, -11 + s * (3.2 + rnd(i + 510) * 2), 1.2 + rnd(i + 520), i + 600)); }
  W.birches = [];
  [[-3.2, -3.9, 1], [3.6, -3.4, .9], [-5.0, -1.2, 1.1], [4.4, 4.6, 1], [-14, -8.2, 1], [-19, -13.6, 1.1], [-17, -8.4, .9]].forEach((b, i) => W.birches.push(birch(b[0], b[1], b[2], i + 50)));
  // fallen trunk + stump near camp
  const deadM = pbr('bark_brown_02', 1, 3);
  const ft = mesh(cyl(.22, .26, 4.2, 12), deadM, -3.8, .2, 1.6, scene); ft.rotation.set(0, .6, Math.PI / 2); mesh(box(4, .14, .45), snowCap, -3.8, .44, 1.6, scene).rotation.y = -.97;
  // ---------- sky: stars + moon ----------
  const N = 1400, sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const u = rnd(i + 900) * 2 - 1, th = rnd(i + 901) * 6.28, y = Math.abs(u) * .95 + .05, r = Math.sqrt(1 - y * y); sp.set([Math.cos(th) * r * 280, y * 280, Math.sin(th) * r * 280], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stTex = canvasTex(32, 32, g => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(220,230,255,.6)'); gr.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  W.stars = new THREE.Points(sg, new THREE.PointsMaterial({ map: stTex, size: 2.2, sizeAttenuation: true, transparent: true, depthWrite: false, fog: false, opacity: 1 }));
  W.stars.frustumCulled = false; scene.add(W.stars);
  const moonTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,252,240,1)'); gr.addColorStop(.28, 'rgba(250,248,235,1)'); gr.addColorStop(.33, 'rgba(200,215,255,.35)'); gr.addColorStop(1, 'rgba(150,170,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(190,190,180,.35)'; [[54, 56, 8], [72, 70, 6], [60, 76, 4], [74, 52, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
  W.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false })); W.moon.scale.set(40, 40, 1); W.moon.position.set(-90, 150, -170); scene.add(W.moon);
  return W;
}
