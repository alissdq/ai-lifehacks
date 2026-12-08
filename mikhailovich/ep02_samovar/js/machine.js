// The samovar locomotive: garden cart + samovar + every upgrade as a separate part (for fly-in / highlight).
// Local frame: +x forward, +y up, +z right side (camera side).
import * as THREE from 'three';
import { pbr, M, mesh, box, cyl, sph } from './util.js';

export const WR = .28, AX = .55, WZ = .5, DECK = .62, CRZ = .7, CRANK = .11;
export function buildMachine() {
  const root = new THREE.Group();      // world transform (path)
  const body = new THREE.Group(); root.add(body);   // bounces / tilts
  const parts = {};
  const P = (name) => { const g = new THREE.Group(); body.add(g); parts[name] = g; return g; };
  const wood = pbr('wood_planks', 1, .6, { color: 0xc49a6c }), iron = M(0x3d4045, { metalness: .7, roughness: .45 }), rust = pbr('rusty_metal_02', .5, .5, { metalness: .5 });
  const brass = M(0xd2a24a, { metalness: 1, roughness: .22 }), black = M(0x1d1d20, { metalness: .5, roughness: .4 }), steel = M(0xb9bec4, { metalness: 1, roughness: .2 });
  const mats = { wood, iron, rust, brass, black, steel };

  // ---- cart (deck, frame, wheels, handle, seat crate) ----
  const cart = P('cart');
  mesh(box(1.8, .06, 1.0), wood, 0, DECK - .03, 0, cart);
  for (const z of [-.5, .5]) mesh(box(1.8, .14, .04), wood, 0, DECK + .06, z, cart);
  mesh(box(.04, .14, 1.0), wood, .9, DECK + .06, 0, cart);
  for (const z of [-.4, .4]) mesh(box(1.9, .07, .06), iron, 0, DECK - .09, z, cart);
  for (const x of [-AX, AX]) { mesh(box(.12, .2, .9), iron, x, DECK - .2, 0, cart); }
  const handle = new THREE.Group(); handle.position.set(-.9, DECK + .02, 0); cart.add(handle);
  for (const z of [-.42, .42]) { const b = mesh(cyl(.025, .025, .8, 8), iron, -.3, .2, z, handle); b.rotation.z = Math.PI / 2 - .5; }
  const hb = mesh(cyl(.03, .03, .9, 8), M(0x2a2a2a, { roughness: .6 }), -.64, .38, 0, handle); hb.rotation.x = Math.PI / 2;
  const crate = mesh(box(.46, .38, .56), pbr('wood_planks', .5, .4, { color: 0xb08860 }), -.52, DECK + .19, 0, cart);
  // wheels (spin in update)
  const wheels = [];
  for (const x of [-AX, AX]) for (const z of [-WZ, WZ]) {
    const w = new THREE.Group(); w.position.set(x, WR, z); cart.add(w);
    const tyre = mesh(new THREE.TorusGeometry(WR - .025, .03, 10, 36), iron, 0, 0, 0, w);
    const disc = mesh(cyl(WR - .04, WR - .04, .03, 32), rust, 0, 0, 0, w); disc.rotation.x = Math.PI / 2;
    for (let k = 0; k < 6; k++) { const sp = mesh(box(.025, WR * 1.8, .035), iron, 0, 0, z > 0 ? .02 : -.02, w); sp.rotation.z = k * Math.PI / 6; }
    mesh(cyl(.05, .05, .1, 12), black, 0, 0, 0, w).rotation.x = Math.PI / 2;
    wheels.push(w);
  }
  for (const x of [-AX, AX]) mesh(cyl(.03, .03, 1.08, 8), black, x, WR, 0, cart).rotation.x = Math.PI / 2;
  // crank pin on front-right wheel
  const pin = mesh(cyl(.025, .025, .1, 10), steel, 0, CRANK, .06, wheels[3]); pin.rotation.x = Math.PI / 2;

  // ---- samovar (separate so it can stand on a stump first) ----
  const samovar = new THREE.Group(); samovar.name = 'samovar';
  const prof = [[0, 0], [.2, 0], [.22, .03], [.13, .1], [.12, .2], [.19, .22], [.27, .3], [.32, .42], [.335, .55], [.32, .68], [.27, .78], [.2, .84], [.21, .87], [.14, .9], [.12, .94], [0, .94]];
  mesh(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 48), brass, 0, 0, 0, samovar);
  for (let i = 0; i < 4; i++) { const leg = mesh(box(.05, .05, .05), brass, Math.cos(i * 1.57 + .78) * .18, .01, Math.sin(i * 1.57 + .78) * .18, samovar); }
  for (const s of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(.085, .016, 8, 18, Math.PI), black, 0, .7, s * .36, samovar); hd.rotation.y = Math.PI / 2; hd.rotation.x = s * Math.PI / 2; }
  mesh(cyl(.11, .11, .015, 32), brass, 0, .62, .0, samovar);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mesh(sph(.018, 8), brass, Math.cos(a) * .33, .55, Math.sin(a) * .33, samovar); }
  const tap = new THREE.Group(); tap.position.set(0, .3, .27); samovar.add(tap);
  mesh(cyl(.022, .026, .14, 12), brass, 0, 0, .07, tap).rotation.x = Math.PI / 2; mesh(cyl(.016, .016, .06, 8), brass, 0, -.04, .14, tap);
  mesh(box(.09, .025, .025), M(0x2a1a10), 0, .04, .1, tap);
  // fire vents (glow) at the bottom
  const fireM = new THREE.MeshBasicMaterial({ color: 0xff7a20 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; const v = mesh(box(.035, .03, .01), fireM, Math.cos(a) * .125, .15, Math.sin(a) * .125, samovar, false); v.rotation.y = -a + Math.PI / 2; }
  const fireLight = new THREE.PointLight(0xff8a30, 0, 1.6, 2); fireLight.position.set(0, .15, .25); samovar.add(fireLight);
  const chimney = mesh(cyl(.05, .055, .4, 20), brass, 0, 1.12, 0, samovar);
  const SAM = { x: .28, y: DECK, chimTop: 1.32 };
  // lid on the chimney (L5) — child of samovar
  const lid = new THREE.Group(); lid.position.set(0, SAM.chimTop, 0); samovar.add(lid); parts.lid = lid;
  mesh(cyl(.075, .075, .035, 24), black, 0, .018, 0, lid); mesh(sph(.025, 10), brass, 0, .05, 0, lid);
  // safety valve (L15)
  const valve = new THREE.Group(); valve.position.set(.13, .9, -.06); samovar.add(valve); parts.valve = valve;
  mesh(cyl(.02, .02, .14, 10), brass, 0, .07, 0, valve);
  for (let i = 0; i < 5; i++) { const r = mesh(new THREE.TorusGeometry(.03, .007, 6, 14), steel, 0, .1 + i * .02, 0, valve); r.rotation.x = Math.PI / 2; }
  mesh(cyl(.04, .04, .015, 14), black, 0, .21, 0, valve);
  // whistle (L18)
  const whistle = new THREE.Group(); whistle.position.set(-.12, .9, .08); samovar.add(whistle); parts.whistle = whistle;
  mesh(cyl(.025, .025, .2, 12), brass, 0, .1, 0, whistle); mesh(cyl(.04, .03, .1, 14), brass, 0, .24, 0, whistle); mesh(new THREE.TorusGeometry(.02, .006, 6, 12), steel, .04, .2, 0, whistle);
  // ---- steam cylinder + pipe (L6) ----
  const cylG = P('cylinder');
  const cy = mesh(cyl(.09, .09, .42, 24), rust, -.25, WR + .03, CRZ, cylG); cy.rotation.z = Math.PI / 2;
  for (const x of [-.46, -.04]) mesh(cyl(.105, .105, .03, 24), iron, x, WR + .03, CRZ, cylG).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const b = mesh(sph(.012, 6), steel, -.46, WR + .03 + Math.cos(i) * .08, CRZ + Math.sin(i) * .08, cylG); }
  mesh(box(.3, .2, .05), iron, -.25, WR + .2, CRZ - .1, cylG);
  const pipeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(SAM.x + .1, DECK + .78, .28), new THREE.Vector3(SAM.x + .05, DECK + .82, .55), new THREE.Vector3(-.05, DECK + .45, .72), new THREE.Vector3(-.22, WR + .2, CRZ)]);
  mesh(new THREE.TubeGeometry(pipeCurve, 48, .025, 10), iron, 0, 0, 0, cylG);
  parts.pipeCurve = pipeCurve;
  // ---- connecting rod + piston rod + crosshead (L7) ----
  const rodG = P('rod');
  const pistonRod = mesh(cyl(.018, .018, 1, 10), steel, 0, 0, 0, rodG); pistonRod.rotation.z = Math.PI / 2;
  const cross = mesh(box(.08, .09, .07), iron, 0, 0, 0, rodG);
  const conRod = mesh(box(1, .045, .035), M(0x8d939a, { metalness: .9, roughness: .3 }), 0, 0, 0, rodG);
  const guide = mesh(box(.42, .02, .06), iron, .23, WR + .085, CRZ, rodG);
  // ---- valve chest "золотник" (L9) ----
  const chest = P('chest');
  mesh(box(.3, .1, .14), iron, -.25, WR + .17, CRZ, chest); mesh(box(.32, .02, .16), steel, -.25, WR + .225, CRZ, chest);
  const ecc = mesh(box(.5, .025, .025), steel, 0, 0, 0, chest);
  // ---- flanges (L11) ----
  const flG = P('flanges');
  for (const w of wheels) { const f = mesh(cyl(WR + .055, WR + .055, .02, 36), M(0x6b4a2a, { metalness: .4, roughness: .5 }), w.position.x, WR, w.position.z - Math.sign(w.position.z) * .045, flG); f.rotation.x = Math.PI / 2; }
  // ---- brake (L13): lever + wooden shoe on rear-right wheel ----
  const brake = P('brake');
  const lever = new THREE.Group(); lever.position.set(-.3, DECK - .05, .56); brake.add(lever);
  mesh(cyl(.018, .02, .75, 8), iron, 0, .37, 0, lever); mesh(sph(.035, 10), black, 0, .76, 0, lever);
  const shoe = mesh(box(.16, .06, .07), M(0x7a5232), -AX + .23, WR + .2, WZ, brake); shoe.rotation.z = -.7;
  const link = mesh(box(.32, .02, .02), iron, -.38, WR + .3, .54, brake); link.rotation.z = .3;
  // ---- exhaust into chimney (L17) ----
  const exG = P('exhaust');
  const exCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-.05, WR + .1, CRZ), new THREE.Vector3(.1, DECK + .3, .62), new THREE.Vector3(SAM.x + .05, DECK + 1.0, .3), new THREE.Vector3(SAM.x, DECK + 1.25, .08)]);
  mesh(new THREE.TubeGeometry(exCurve, 48, .02, 8), M(0x55585c, { metalness: .7, roughness: .4 }), 0, 0, 0, exG);
  // ---- springs (L19) ----
  const spG = P('springs');
  const helix = new THREE.Curve(); helix.getPoint = (u, tgt = new THREE.Vector3()) => tgt.set(Math.cos(u * Math.PI * 12) * .045, u * .2, Math.sin(u * Math.PI * 12) * .045);
  const helixGeo = new THREE.TubeGeometry(helix, 160, .008, 5);
  for (const x of [-AX - .12, -AX + .12, AX - .12, AX + .12]) for (const z of [-.38, .38]) mesh(helixGeo, steel, x, WR + .1, z, spG);
  // ---- cab from an old door (L20) ----
  const cab = P('cab');
  const doorM = pbr('weathered_plank_siding', .6, 1, { color: 0x9b6b4a });
  mesh(box(.06, 1.7, 1.0), doorM, -.86, DECK + .85, 0, cab);
  mesh(box(.02, .45, .4), M(0x2a3a48, { metalness: .5, roughness: .06 }), -.84, DECK + 1.25, 0, cab, false);
  mesh(sph(.03, 8), brass, -.82, DECK + .8, .38, cab);
  for (const z of [-.47, .47]) mesh(box(.05, 1.0, .05), wood, -.05, DECK + 1.2, z, cab);
  const roof = mesh(box(.95, .05, 1.12), doorM, -.45, DECK + 1.72, 0, cab); roof.rotation.z = .06;
  mesh(box(.98, .07, 1.15), M(0xf7f9fc, { roughness: .9 }), -.45, DECK + 1.77, 0, cab).rotation.z = .06;

  return { root, body, parts, wheels, samovar, SAM, lid, valve, whistle, chimney, pistonRod, cross, conRod, ecc, lever, shoe, fireM, fireLight, mats, tap };
}

// mechanism kinematics from wheel angle (rad)
export function updateMech(m, ang) {
  m.wheels.forEach(w => w.rotation.z = -ang);
  const a = -ang, px = AX + CRANK * Math.cos(a), py = WR + CRANK * Math.sin(a), L = .5;
  const cx = px - Math.sqrt(L * L - (py - WR) ** 2), y = WR + .03;
  m.cross.position.set(cx, y, CRZ);
  const x0 = -.04; m.pistonRod.position.set((x0 + cx) / 2, y, CRZ); m.pistonRod.scale.set(1, Math.max(.01, cx - x0), 1);
  m.conRod.position.set((cx + px) / 2, (y + py) / 2, CRZ - .07); m.conRod.scale.set(Math.hypot(px - cx, py - y), 1, 1); m.conRod.rotation.z = Math.atan2(py - y, px - cx);
  const ex = AX + .05 * Math.cos(a + 1.57), ey = WR + .05 * Math.sin(a + 1.57);
  m.ecc.position.set((ex - .25) / 2 + .0, (ey + WR + .17) / 2, CRZ + .09); m.ecc.scale.set(Math.hypot(ex + .1, ey - WR - .17) / .5, 1, 1); m.ecc.rotation.z = Math.atan2(ey - WR - .17, ex + .1);
  return cx; // crosshead x (piston position)
}
