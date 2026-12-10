// Ep06 bunker gear: vent pipes, cut-away bucket filter, periscope with mirrors, ceiling bulb, babka, coloured flow arrows.
import * as THREE from 'three';
import { M, mesh, box, cyl, sph, canvasTex, rnd, pbr } from './util.js';
import { addOutline, makeMikh } from './mikh3.js';
import { CELL } from './world.js';

const finish = (g, px = 2) => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); addOutline(g, px); return g; };
const pipeM = () => new THREE.MeshStandardMaterial({ map: canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#7d8288'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = rnd(i) > .5 ? 'rgba(120,70,40,.35)' : 'rgba(40,40,40,.25)'; c.beginPath(); c.arc(rnd(i + 1) * w, rnd(i + 2) * h, 2 + rnd(i + 3) * 7, 0, 7); c.fill(); } }), metalness: .6, roughness: .5 });

export const PIPE_A = { x: -1.42, z: -1.28, y0: CELL.y0 + .14, y1: .62 };   // intake: opens near the floor
export const PIPE_B = { x: .32, z: -1.32, y0: CELL.y1 - .16, y1: 1.05 };    // exhaust: opens under the ceiling
export const PERI = { x: -.85, z: -.95, y0: CELL.y0 + 1.28, y1: .86 };     // periscope tube (square)

// vertical pipe with clamps; userData.bottom/top
export function makePipe(p, r = .05, cap = false) {
  const g = new THREE.Group(), m = pipeM(), L = p.y1 - p.y0;
  mesh(cyl(r, r, L, 18), m, 0, L / 2, 0, g);
  mesh(new THREE.TorusGeometry(r, .008, 6, 18), M(0x55585c, { metalness: .7, roughness: .4 }), 0, .01, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(r, .008, 6, 18), M(0x55585c, { metalness: .7, roughness: .4 }), 0, L - .01, 0, g).rotation.x = Math.PI / 2;
  for (const y of [.5, 1.2, 1.9]) if (y < L - .9) { mesh(cyl(r + .012, r + .012, .03, 18), M(0x3a3a3a, { metalness: .6, roughness: .5 }), 0, y, 0, g); mesh(box(.03, .03, .12), M(0x3a3a3a, { metalness: .6 }), 0, y, -.08, g); }
  if (cap) { mesh(new THREE.ConeGeometry(r * 2.4, .1, 18), M(0x6d7177, { metalness: .6, roughness: .45 }), 0, L + .13, 0, g); for (const s of [-1, 1]) mesh(box(.008, .1, .008), M(0x555555), s * r * .9, L + .04, 0, g); }
  g.position.set(p.x, p.y0, p.z);
  return finish(g, 1.8);
}
// inverted bucket filter, cut in half (open toward +z) so the layers show; origin at the rim (bottom), pipe enters from below
export function makeFilter() {
  const g = new THREE.Group();
  const zinc = M(0x9aa1a8, { metalness: .7, roughness: .42, side: THREE.DoubleSide });
  const prof = [[.15, 0], [.14, .01], [.108, .27], [.0, .28]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(new THREE.LatheGeometry(prof, 32, Math.PI / 2, Math.PI), zinc, 0, 0, 0, g); // back half
  for (const y of [.08, .19]) mesh(new THREE.TorusGeometry(.142 - y * .12, .004, 5, 24, Math.PI), zinc, 0, y, 0, g).rotation.set(Math.PI / 2, 0, Math.PI);
  // section face (cut edge) + layers
  const cotton = new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(200,195,185,${.3 + rnd(i) * .4})`; c.beginPath(); c.arc(rnd(i + 1) * w, rnd(i + 2) * h, 4 + rnd(i + 3) * 8, 0, 7); c.fill(); } }), roughness: 1 });
  const coal = new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#141414'; c.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { c.fillStyle = rnd(i) > .5 ? '#2c2c2e' : '#060606'; c.beginPath(); const x = rnd(i + 1) * w, y = rnd(i + 2) * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x + (rnd(i * 7 + k) - .5) * 14, y + (rnd(i * 7 + k + 3) - .5) * 12); c.fill(); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x, y, 2, 1); } }), roughness: .7 });
  const layer = (y0, y1, m) => { const r0 = .148 - y0 * .14, r1 = .148 - y1 * .14; const c = mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 28, 1, false, Math.PI / 2, Math.PI), m, 0, (y0 + y1) / 2, 0, g);
    const sh = new THREE.Shape(); sh.moveTo(-r0, y0); sh.lineTo(r0, y0); sh.lineTo(r1, y1); sh.lineTo(-r1, y1); sh.closePath(); mesh(new THREE.ShapeGeometry(sh), m, 0, 0, .001, g); return c; };
  layer(.03, .13, cotton); layer(.13, .2, coal); layer(.2, .25, cotton);
  // pipe stub inside up to the top layer
  mesh(new THREE.CylinderGeometry(.05, .05, .26, 16, 1, false, Math.PI / 2, Math.PI), M(0x7d8288, { metalness: .6, roughness: .5, side: THREE.DoubleSide }), 0, -.12, 0, g);
  g.userData = { top: new THREE.Vector3(0, .28, 0), coal: new THREE.Vector3(0, .165, .1), cotton: new THREE.Vector3(.08, .08, .08) };
  return finish(g, 1.6);
}
// square periscope tube, front face open (cutaway) so both 45° mirrors show; top window faces -z (the yard), eyepiece faces +z
export function makePeriscope() {
  const g = new THREE.Group(), L = PERI.y1 - PERI.y0, s = .13, wood = M(0x7a8a66, { roughness: .6 }), mir = new THREE.MeshStandardMaterial({ color: 0xcfe3ff, metalness: 1, roughness: .05, emissive: 0x2a3a55, emissiveIntensity: .4 });
  mesh(box(s, L, .012), wood, 0, L / 2, -s / 2, g);                 // back
  for (const x of [-1, 1]) mesh(box(.012, L, s), wood, x * s / 2, L / 2, 0, g);   // sides
  mesh(box(s, .012, s), wood, 0, L, 0, g); mesh(box(s, .012, s), wood, 0, 0, 0, g);
  mesh(box(s, .03, .012), wood, 0, L - s - .015, s / 2, g); mesh(box(s, .03, .012), wood, 0, s + .015, s / 2, g); // front lips framing the cut
  // windows: top on the back (-z), eyepiece on the front (+z) bottom
  mesh(box(s * .8, s * .8, .02), M(0x10161c, { roughness: .1 }), 0, L - s / 2, -s / 2 - .008, g);
  const eye = mesh(cyl(.035, .04, .06, 16), M(0x1a1a1a, { roughness: .4 }), 0, s / 2, s / 2 + .03, g); eye.rotation.x = Math.PI / 2;
  // mirrors at 45°: top reflects -z light down, bottom sends it to +z
  const mt = mesh(new THREE.PlaneGeometry(s * .95, s * 1.35), mir, 0, L - s / 2, 0, g, false); mt.rotation.x = -Math.PI / 4; mt.userData.noOutline = true;
  const mb = mesh(new THREE.PlaneGeometry(s * .95, s * 1.35), mir, 0, s / 2, 0, g, false); mb.rotation.x = -Math.PI / 4; mb.material = mir; mb.userData.noOutline = true;
  for (const m of [mt, mb]) { const bk = mesh(new THREE.PlaneGeometry(s * .95, s * 1.35), M(0x333333), 0, 0, -.004, m); bk.rotation.y = Math.PI; }
  for (const y of [.35, .95]) if (y < L - .3) mesh(box(s + .03, .03, s + .03), M(0x3a3a3a, { metalness: .5 }), 0, y, 0, g);
  // grips by the eyepiece
  for (const x of [-1, 1]) { const h = mesh(cyl(.016, .016, .12, 8), M(0x222222, { roughness: .5 }), x * (s / 2 + .05), s * .6, .02, g); h.rotation.z = Math.PI / 2; }
  g.position.set(PERI.x, PERI.y0, PERI.z); g.rotation.y = Math.PI / 2;   // eyepiece faces +x: he looks into it side-on to the cut
  g.userData = { top: new THREE.Vector3(0, L - s / 2, 0), bottom: new THREE.Vector3(0, s / 2, 0), eye: new THREE.Vector3(0, s / 2, s / 2 + .06), win: new THREE.Vector3(0, L - s / 2, -s / 2 - .1) };
  return finish(g, 1.8);
}
// ceiling bulb on a twisted wire
export function makeBulb() {
  const g = new THREE.Group();
  mesh(cyl(.004, .004, .3, 5), M(0x222222), 0, .15, 0, g);
  mesh(cyl(.022, .026, .05, 12), M(0x2a2a2a, { roughness: .5 }), 0, -.02, 0, g);
  const glass = mesh(sph(.045, 16), new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffc870, emissiveIntensity: 0, roughness: .1, transparent: true, opacity: .9 }), 0, -.08, 0, g);
  g.userData.glass = glass;
  return finish(g, 1.5);
}
// grandma: same rig as Mikhalych, with a flowered headscarf, a long skirt, no cap/moustache/pencil
export function makeBabka() {
  const B = makeMikh({ jacket: '#6e3e4c' });
  B.cap.visible = false;
  B.head.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CapsuleGeometry') o.visible = false;                  // moustache
    if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.position.y < -.1) o.visible = false; // stubble
    if (o.isGroup && o.position.x > .3) o.visible = false;                                      // pencil
  });
  const scarfT = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#b8282e'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = rnd(i) * w, y = rnd(i + 1) * h; c.fillStyle = '#f4d24a'; for (let p = 0; p < 5; p++) { const a = p / 5 * 6.28; c.beginPath(); c.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 0, 7); c.fill(); } c.fillStyle = '#2f6a35'; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); }
    c.fillStyle = '#1d1d1d'; c.fillRect(0, h - 8, w, 8); });
  const scarf = new THREE.MeshStandardMaterial({ map: scarfT, roughness: .9 });
  const sc = mesh(new THREE.SphereGeometry(.355, 28, 16, 0, Math.PI * 2, 0, Math.PI * .58), scarf, 0, .03, -.02, B.head); sc.scale.set(1, 1.02, 1.0);
  const knot = mesh(new THREE.ConeGeometry(.08, .16, 10), scarf, 0, -.3, .12, B.head); knot.rotation.x = Math.PI;
  const tail = mesh(new THREE.ConeGeometry(.18, .32, 3), scarf, 0, -.02, -.3, B.head); tail.rotation.x = .5;
  const skirtT = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#3a3048'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(i, 0, 2, h); } });
  const skirt = mesh(new THREE.CylinderGeometry(.27, .36, .6, 24, 1, true), new THREE.MeshStandardMaterial({ map: skirtT, roughness: .95, side: THREE.DoubleSide }), 0, -.3, 0, B.hips);
  B.skirt = skirt; [sc, knot, tail, skirt].forEach(o => { o.castShadow = true; addOutline(o, 2.4); });
  { const st = []; B.legs.forEach(L => L.kn.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0xf2f2ee) st.push(o); })); st.forEach(o => o.visible = false); }
  B.root.scale.setScalar(.88);
  return B;
}
// coloured flow arrows along a curve (drawn on top)
export function makeFlowC(curve, n, color, parent, size = .13) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthTest: false, depthWrite: false });
  const items = [];
  for (let i = 0; i < n; i++) { const a = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(size * .1, size * .1, size * .7, 8), mat); sh.position.y = size * .35; a.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(size * .26, size * .35, 12), mat); hd.position.y = size * .85; a.add(hd); a.renderOrder = 999; a.traverse(o => o.renderOrder = 999); parent.add(a); items.push(a); }
  return { items, mat, update(t, o, speed = .35) {
    mat.opacity = .95 * o;
    items.forEach((a, i) => { const u = ((t * speed) + i / n) % 1; a.position.copy(curve.getPointAt(u)); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(u)); a.visible = o > .01; const f = Math.min(1, Math.sin(u * Math.PI) * 3); a.scale.setScalar(f); }); } };
}
