// Shared helpers: math, deterministic random, materials, asset loading.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const ease = p => (p = clamp(p), p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
export const easeOut = p => 1 - Math.pow(1 - clamp(p), 3);
export const easeBack = p => { p = clamp(p); const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
const gltfLoader = new GLTFLoader(manager);
export const rgbeLoader = new HDRLoader(manager);

const texCache = {};
function tex(file, srgb) {
  if (!texCache[file]) {
    const t = texLoader.load(file); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; texCache[file] = t;
  }
  return texCache[file];
}
export function preloadTex(names) { for (const n of names) { tex(`assets/tex/${n}_diff.jpg`, true); tex(`assets/tex/${n}_nor.jpg`); tex(`assets/tex/${n}_rough.jpg`); } }
function rep(t, x, y) { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; }
// PBR material from Poly Haven texture set (assets/tex/<name>_{diff,nor,rough}.jpg)
export function pbr(name, rx = 1, ry = 1, opts = {}) {
  const b = `assets/tex/${name}`; const ns = opts.normalScale; opts = { ...opts }; delete opts.normalScale;
  const m = new THREE.MeshStandardMaterial({
    map: rep(tex(`${b}_diff.jpg`, true), rx, ry), normalMap: rep(tex(`${b}_nor.jpg`), rx, ry),
    roughnessMap: rep(tex(`${b}_rough.jpg`), rx, ry), roughness: 1, ...opts,
  });
  if (ns) m.normalScale.set(ns, ns);
  return m;
}
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });

// models: loaded once, cloned on use
const models = {};
export function loadModel(name) {
  gltfLoader.load(`assets/models/${name}/${name}.gltf`, g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    models[name] = g.scene;
  });
}
export function model(name, s = 1) { const m = models[name].clone(true); m.scale.setScalar(s); return m; }

export function mesh(geo, mat, x = 0, y = 0, z = 0, parent, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true;
  if (parent) parent.add(m); return m;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, s = 24) => new THREE.CylinderGeometry(rt, rb, h, s);
export const sph = (r, s = 24) => new THREE.SphereGeometry(r, s, Math.max(8, s * .75 | 0));
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
