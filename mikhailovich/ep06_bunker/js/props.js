// Tools and props for ep06 (all outlined like the character). Each tool is a Group whose local axes are documented.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, mesh, box, cyl, sph, canvasTex, rnd } from './util.js';
import { addOutline } from './mikh3.js';

const woodTex = (base = '#a77b4c') => canvasTex(64, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(60,30,10,${.12 + rnd(i) * .2})`; g.lineWidth = 1 + rnd(i + 1) * 1.5; g.beginPath(); const x = rnd(i + 2) * w; g.moveTo(x, 0); g.bezierCurveTo(x + 4, h * .3, x - 4, h * .6, x + 2, h); g.stroke(); } });
const wood = () => new THREE.MeshStandardMaterial({ map: woodTex(), roughness: .8 });
const steel = M(0x8a8f96, { metalness: .75, roughness: .35 }), dark = M(0x2a2b2e, { metalness: .5, roughness: .5 });
const finish = (g, px = 2.4) => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); addOutline(g, px); return g; };

// shovel: shaft along +y from blade top (y=0) to D-grip (y=1.2); blade below, tip at y=-.34, face toward +z
export function makeShovel() {
  const g = new THREE.Group();
  mesh(cyl(.026, .03, 1.12, 12), wood(), 0, .56, 0, g);
  const dg = mesh(new THREE.TorusGeometry(.065, .018, 8, 18, Math.PI), wood(), 0, 1.13, 0, g); dg.rotation.z = 0;
  mesh(cyl(.018, .018, .13, 8), wood(), 0, 1.13, 0, g).rotation.z = Math.PI / 2;
  mesh(cyl(.034, .03, .12, 12), dark, 0, .0, 0, g);
  const shp = new THREE.Shape(); shp.moveTo(-.13, 0); shp.lineTo(.13, 0); shp.lineTo(.12, -.24); shp.quadraticCurveTo(.06, -.33, 0, -.34); shp.quadraticCurveTo(-.06, -.33, -.12, -.24); shp.closePath();
  const bl = mesh(new THREE.ExtrudeGeometry(shp, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }), M(0x6d7177, { metalness: .7, roughness: .45 }), 0, -.04, -.006, g); bl.rotation.x = -.12;
  g.userData.top = new THREE.Vector3(0, 1.13, 0); g.userData.mid = new THREE.Vector3(0, .5, 0); g.userData.blade = new THREE.Vector3(0, -.2, .02);
  return finish(g);
}
// hammer: handle along +y (grip at y=.07), head at y=.34 along x, striking face at -x... face toward +z when used
export function makeHammer() {
  const g = new THREE.Group();
  mesh(cyl(.017, .022, .38, 10), wood(), 0, .19, 0, g);
  const hd = mesh(new RoundedBoxGeometry(.06, .06, .18, 2, .01), dark, 0, .36, .0, g);
  mesh(cyl(.03, .03, .03, 12), steel, 0, .36, .1, g).rotation.x = Math.PI / 2;
  g.userData.grip = new THREE.Vector3(0, .07, 0); g.userData.face = new THREE.Vector3(0, .36, .115);
  return finish(g);
}
// hand saw: handle grip at origin (axis local y), blade extends along +z, teeth down (-y)
export function makeSaw() {
  const g = new THREE.Group();
  const shp = new THREE.Shape(); shp.moveTo(0, .06); shp.lineTo(.62, .02); shp.lineTo(.62, -.06); shp.lineTo(0, -.09); shp.closePath();
  const b = mesh(new THREE.ExtrudeGeometry(shp, { depth: .004, bevelEnabled: false }), M(0xb8bcc2, { metalness: .8, roughness: .3 }), -.002, -.02, .06, g); b.rotation.y = -Math.PI / 2;
  const hs = new THREE.Shape(); hs.moveTo(-.06, -.1); hs.lineTo(.05, -.1); hs.lineTo(.07, .08); hs.lineTo(-.04, .09); hs.closePath();
  const hole = new THREE.Path(); hole.moveTo(-.025, -.06); hole.lineTo(.03, -.06); hole.lineTo(.04, .05); hole.lineTo(-.02, .055); hole.closePath(); hs.holes.push(hole);
  const h = mesh(new THREE.ExtrudeGeometry(hs, { depth: .03, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }), M(0x8a3b1e, { roughness: .6 }), .015, 0, .0, g); h.rotation.y = -Math.PI / 2;
  g.userData.grip = new THREE.Vector3(0, -.02, 0);
  return finish(g, 2);
}
export function makeLog(len = 1.5, r = .12) {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#4a3423'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = rnd(i) > .5 ? 'rgba(20,10,5,.5)' : 'rgba(140,110,80,.25)'; c.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 6 + rnd(i + 3) * 30, 1 + rnd(i + 4) * 2); } }), roughness: 1 });
  const ends = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#c99a63'; c.fillRect(0, 0, w, h); for (let k = 1; k < 9; k++) { c.strokeStyle = 'rgba(120,70,30,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(w / 2, h / 2, k * 7, 0, 7); c.stroke(); } }), roughness: .9 });
  const m = mesh(new THREE.CylinderGeometry(r, r * 1.04, len, 20), [bark, ends, ends], 0, 0, 0, g); m.rotation.z = Math.PI / 2;
  return finish(g);
}
export function makeSawhorse() {
  const g = new THREE.Group(), w = wood();
  for (const x of [-.45, .45]) for (const s of [-1, 1]) { const l = mesh(box(.06, .9, .06), w, x, .42, s * .14, g); l.rotation.x = s * .32; }
  mesh(box(1.1, .07, .1), w, 0, .82, 0, g);
  return finish(g);
}
// bike: faces +z; crank centre at (0,.36,0); seat top at (0,1.02,-.32); bars at (0,1.12,.42)
export function makeBike() {
  const g = new THREE.Group(); const fr = M(0x1f5a3c, { roughness: .45, metalness: .3 });
  const tube = (a, b, r = .022) => { const d = b.clone().sub(a); const m = mesh(cyl(r, r, d.length(), 10), fr, 0, 0, 0, g); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bb = V(0, .36, 0), seat = V(0, .92, -.3), head = V(0, .95, .48), rear = V(0, .34, -.62), front = V(0, .34, .72);
  tube(bb, seat); tube(seat, head); tube(bb, head); tube(bb, rear); tube(seat, rear); tube(head, front, .02);
  const spokes = [[], []];
  for (const c of [rear, front]) { const w = mesh(new THREE.TorusGeometry(.32, .028, 8, 36), M(0x111111, { roughness: .7 }), c.x, c.y, c.z, g); w.rotation.y = Math.PI / 2;
    for (let k = 0; k < 12; k++) { const sp = mesh(cyl(.003, .003, .62, 4), steel, c.x, c.y, c.z, g); sp.rotation.x = k / 12 * Math.PI; sp.userData.noOutline = true; sp.userData.a0 = sp.rotation.x; spokes[c === rear ? 0 : 1].push(sp); } }
  mesh(new RoundedBoxGeometry(.16, .05, .26, 2, .02), M(0x1a1410, { roughness: .6 }), 0, .99, -.32, g); tube(seat, V(0, .97, -.31), .018);
  const bar = mesh(cyl(.018, .018, .6, 10), steel, 0, 1.1, .44, g); bar.rotation.z = Math.PI / 2; tube(head, V(0, 1.1, .44), .02);
  for (const s of [-1, 1]) mesh(cyl(.026, .026, .12, 10), M(0x111111), s * .26, 1.1, .44, g).rotation.z = Math.PI / 2;
  const crank = new THREE.Group(); crank.position.copy(bb); g.add(crank);
  mesh(new THREE.TorusGeometry(.09, .012, 6, 24), steel, .03, 0, 0, crank).rotation.y = Math.PI / 2;
  const pedals = [];
  for (const s of [-1, 1]) { const arm = new THREE.Group(); arm.rotation.x = s > 0 ? Math.PI : 0; crank.add(arm); mesh(box(.02, .17, .025), steel, s * .07, -.085, 0, arm);
    const pd = mesh(box(.1, .025, .06), M(0x222222), s * .12, -.17, 0, arm); pedals.push(pd); }
  // dynamo on the rear wheel + wire to a bulb
  mesh(cyl(.022, .022, .07, 10), M(0xc9c9c9, { metalness: .7, roughness: .3 }), .05, .62, -.5, g);
  g.userData = { crank, pedals, spokes, bar: V(0, 1.1, .44), seat: V(0, 1.0, -.32) };
  return finish(g);
}
// old fridge door used as the bunker door: white rounded slab with a chrome lever handle; hinge at local x=0, opens about y
export function makeFridgeDoor() {
  const g = new THREE.Group(); const slab = mesh(new RoundedBoxGeometry(.78, 1.7, .1, 4, .06), M(0xe9e7df, { roughness: .35 }), .39, .85, 0, g);
  const gasket = mesh(new RoundedBoxGeometry(.72, 1.64, .03, 3, .03), M(0x9a9a92, { roughness: .8 }), .39, .85, -.06, g); gasket.userData.noOutline = true;
  const h = mesh(new RoundedBoxGeometry(.05, .38, .05, 2, .02), M(0xd8dade, { metalness: .9, roughness: .18 }), .7, 1.0, .08, g);
  mesh(box(.03, .04, .06), M(0xd8dade, { metalness: .9, roughness: .18 }), .7, 1.17, .05, g); mesh(box(.03, .04, .06), M(0xd8dade, { metalness: .9, roughness: .18 }), .7, .83, .05, g);
  const badge = mesh(new THREE.PlaneGeometry(.16, .04), M(0xb9b9b4, { metalness: .8, roughness: .3 }), .39, 1.55, .051, g); badge.userData.noOutline = true;
  g.userData.handle = new THREE.Vector3(.7, 1.0, .1);
  return finish(g);
}
export function makeFrame() { // brick/plank door frame around the fridge door
  const g = new THREE.Group(), w = wood();
  mesh(box(.1, 1.95, .16), w, -.06, .97, 0, g); mesh(box(.1, 1.95, .16), w, .86, .97, 0, g); mesh(box(1.02, .1, .16), w, .4, 1.92, 0, g);
  return finish(g);
}
