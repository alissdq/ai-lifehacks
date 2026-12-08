// Effects: soft steam/smoke sprites, snowfall, cyan force arrows, green highlight overlay, fly-in.
import * as THREE from 'three';
import { canvasTex, rnd, clamp, easeBack } from './util.js';

const puffTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.75)'); gr.addColorStop(.7, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { const x = 30 + rnd(i) * 68, y = 30 + rnd(i + 9) * 68, r = 8 + rnd(i + 3) * 16; const g2 = g.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, 'rgba(255,255,255,.25)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = g2; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
});
export class Puffs {
  constructor(scene, n = 420) {
    this.pool = []; this.i = 0;
    for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, fog: true })); s.visible = false; scene.add(s); this.pool.push(s); }
  }
  reset() { this.i = 0; this.pool.forEach(s => s.visible = false); }
  // continuous emitter: n particles cycling with period `life`
  emit(o, dir, t, n, life, size, spread, seed, opacity = .7, color = 0xffffff, grow = 2.2) {
    for (let k = 0; k < n; k++) {
      if (this.i >= this.pool.length) return;
      const s = this.pool[this.i++], ph = ((t / life) + k / n) % 1, cyc = Math.floor(t / life + k / n), q = seed * 31 + k * 7 + cyc * 13;
      s.visible = true;
      s.position.set(o.x + dir.x * ph + (rnd(q) - .5) * spread * ph, o.y + dir.y * ph + (rnd(q + 1) - .5) * spread * ph * .6 + ph * ph * .3, o.z + dir.z * ph + (rnd(q + 2) - .5) * spread * ph);
      const sc = size * (.5 + ph * grow); s.scale.set(sc, sc, 1);
      s.material.opacity = opacity * (1 - ph) * Math.min(1, ph * 8); s.material.color.setHex(color); s.material.rotation = rnd(q + 3) * 6;
    }
  }
  // one-shot burst at time t0
  burst(o, t, t0, n, life, size, speed, seed, opacity = .8, color = 0xffffff, up = .5) {
    const a = t - t0; if (a < 0 || a > life) return; const ph = a / life;
    for (let k = 0; k < n; k++) {
      if (this.i >= this.pool.length) return;
      const s = this.pool[this.i++], q = seed * 17 + k * 11; s.visible = true;
      const dx = rnd(q) - .5, dy = rnd(q + 1) * up + .1, dz = rnd(q + 2) - .5, d = speed * (1 - Math.pow(1 - ph, 3));
      s.position.set(o.x + dx * d, o.y + dy * d, o.z + dz * d);
      const sc = size * (.6 + ph * 2); s.scale.set(sc, sc, 1); s.material.opacity = opacity * (1 - ph); s.material.color.setHex(color); s.material.rotation = rnd(q + 4) * 6;
    }
  }
}

export class Snow {
  constructor(scene, n = 2600) {
    const tex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
    this.n = n; this.pos = new Float32Array(n * 3); this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.pts = new THREE.Points(this.geo, new THREE.PointsMaterial({ map: tex, size: .07, transparent: true, depthWrite: false, opacity: .95 })); this.pts.frustumCulled = false; scene.add(this.pts);
  }
  update(t, cam, wind = 0) {
    for (let i = 0; i < this.n; i++) {
      const fall = (rnd(i + 5000) * 10 + t * (.5 + rnd(i + 900) * .4)) % 10;
      const wx = (rnd(i) * 20 - t * wind * (1 + rnd(i + 7)) % 20 + 40) % 20 - 10;
      this.pos[i * 3] = cam.x + wx + Math.sin(t * .8 + i) * .2; this.pos[i * 3 + 1] = cam.y + 5 - fall; this.pos[i * 3 + 2] = cam.z - 9 + rnd(i + 3000) * 11;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}

// cyan arrow (shaft along +y), drawn on top
const arrowMat = () => new THREE.MeshBasicMaterial({ color: 0x5fe3ff, transparent: true, opacity: .9, depthTest: false, depthWrite: false });
export function makeArrow(len = .4, r = .02) {
  const g = new THREE.Group(), m = arrowMat();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len * .7, 8), m); sh.position.y = len * .35; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, len * .3, 12), m); hd.position.y = len * .85; g.add(hd);
  g.renderOrder = 999; g.traverse(o => o.renderOrder = 999); g.userData.mat = m; return g;
}
export function arrowOpacity(a, o) { a.userData.mat.opacity = o; a.visible = o > .01; }
// chevrons flowing along a curve
export function makeFlow(curve, n = 6, parent) {
  const items = [];
  for (let i = 0; i < n; i++) { const a = makeArrow(.12, .012); parent.add(a); items.push(a); }
  return { items, curve, update(t, o, speed = .6) {
    items.forEach((a, i) => { const u = ((t * speed) + i / n) % 1; const p = curve.getPointAt(u), tg = curve.getTangentAt(u);
      a.position.copy(p); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); arrowOpacity(a, o * Math.min(1, Math.sin(u * Math.PI) * 2)); }); } };
}

// green highlight: translucent fill + inverted-hull outline, toggled via set(k)
const hlMat = new THREE.MeshBasicMaterial({ color: 0x47ff4a, transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function hullMat() {
  const m = new THREE.MeshBasicMaterial({ color: 0x3dff40, side: THREE.BackSide, transparent: true, opacity: 1, depthWrite: false });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.012;'); };
  return m;
}
export function makeHighlight(obj) {
  const over = [];
  obj.traverse(o => { if (o.isMesh && !o.userData.hl && !o.userData.noHl) {
    const c = new THREE.Mesh(o.geometry, hlMat.clone()); c.userData.hl = true; c.renderOrder = 5; c.visible = false; c.castShadow = false; c.receiveShadow = false;
    const h = new THREE.Mesh(o.geometry, hullMat()); h.userData.hl = true; h.userData.hull = true; h.renderOrder = 4; h.visible = false; h.castShadow = false;
    o.add(c); o.add(h); over.push(c, h); } });
  return { obj, set(k) { over.forEach(c => { c.visible = k > .01; c.material.opacity = (c.userData.hull ? .95 : .42) * k; }); } };
}
// fly-in: returns offset vector for part appearing at t0 (from direction `from`)
export function flyIn(t, t0, from, dur = .7) {
  const p = clamp((t - t0) / dur); const e = easeBack(p);
  return { k: p, off: from.clone().multiplyScalar(1 - e), scale: .6 + .4 * Math.min(1, e) };
}
