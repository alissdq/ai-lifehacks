// Mikhailovich: big-headed stylised villager with jointed limbs (stand / sit / gestures).
import * as THREE from 'three';
import { M, mesh, box, cyl, sph, canvasTex, rnd } from './util.js';

const quilt = (base, dir) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${rnd(i) * .1})`; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1.5, 1.5); }
  for (let k = 0; k < 8; k++) {
    const gr = dir === 'v' ? g.createLinearGradient(k * 32, 0, k * 32 + 32, 0) : g.createLinearGradient(0, k * 32, 0, k * 32 + 32);
    gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(.15, 'rgba(255,255,255,.06)'); gr.addColorStop(.5, 'rgba(255,255,255,.10)'); gr.addColorStop(.85, 'rgba(0,0,0,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = gr; dir === 'v' ? g.fillRect(k * 32, 0, 32, h) : g.fillRect(0, k * 32, w, 32);
  }
});
const tweed = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#5d6650'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.14)'; g.fillRect(rnd(i + 5) * w, rnd(i + 6) * h, 2, 1); } for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, 0, 1, h); } });
const knit = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#b8322c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 8); g.lineTo(x + 8, y); g.stroke(); } });

export function makeMikh(o = {}) {
  const jc = o.jacket || '#2f4f7c';
  const skin = M(0xefc29f, { roughness: .55 }), jacket = new THREE.MeshStandardMaterial({ map: quilt(jc, 'v'), roughness: .85 });
  const sleeve = new THREE.MeshStandardMaterial({ map: quilt(jc, 'h'), roughness: .85 });
  const pants = M(0x2b2c33, { roughness: .9 }), felt = M(0x77787d, { roughness: 1 }), galosh = M(0x1c1c1e, { roughness: .3 });
  const mitt = M(0x6b4a2e, { roughness: .9 }), grey = M(o.hair || 0xe2e2e0, { roughness: .9 }), dark = M(0x16161a, { roughness: .3 });
  const capM = new THREE.MeshStandardMaterial({ map: tweed, roughness: .95 }), scarfM = new THREE.MeshStandardMaterial({ map: knit, roughness: 1 });
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .98; root.add(hips);
  mesh(box(.5, .26, .32), pants, 0, -.02, 0, hips);
  const torso = new THREE.Group(); hips.add(torso);
  const body = mesh(new THREE.CapsuleGeometry(.31, .3, 8, 20), jacket, 0, .34, 0, torso); body.scale.set(1.05, 1, .82);
  mesh(box(.04, .5, .02), M(0x1e3150), 0, .33, .265, torso); // zipper line
  for (let i = 0; i < 4; i++) mesh(sph(.022, 10), dark, .04, .14 + i * .12, .265, torso);
  mesh(box(.14, .1, .03), M(0x24406a), .17, .22, .26, torso); // pocket flap
  const scarf = mesh(new THREE.TorusGeometry(.2, .075, 10, 24), scarfM, 0, .66, .02, torso); scarf.rotation.x = Math.PI / 2 - .15;
  const tail = mesh(box(.12, .32, .05), scarfM, .1, .5, .25, torso); tail.rotation.z = .15;
  // arms: shoulder -> elbow -> hand
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .36, .6, 0); torso.add(sh);
    mesh(sph(.13, 14), jacket, 0, 0, 0, sh);
    mesh(new THREE.CapsuleGeometry(.105, .16, 6, 12), sleeve, 0, -.15, 0, sh);
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el);
    mesh(new THREE.CapsuleGeometry(.095, .15, 6, 12), sleeve, 0, -.12, 0, el);
    const hand = mesh(sph(.1, 14), mitt, 0, -.29, .01, el); hand.scale.set(1, 1.1, .85);
    mesh(sph(.045, 10), mitt, s * -.07, -.25, .05, el); // thumb
    arms.push({ sh, el, hand, s });
  }
  // legs: hip -> knee -> boot
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(s * .13, -.06, 0); hips.add(hp);
    mesh(new THREE.CapsuleGeometry(.11, .26, 6, 12), pants, 0, -.2, 0, hp);
    const kn = new THREE.Group(); kn.position.y = -.42; hp.add(kn);
    mesh(new THREE.CapsuleGeometry(.1, .2, 6, 12), pants, 0, -.14, 0, kn);
    const boot = mesh(new THREE.CapsuleGeometry(.105, .18, 6, 12), felt, 0, -.32, .02, kn);
    const sole = mesh(box(.2, .09, .32), galosh, 0, -.48, .06, kn); sole.geometry.translate(0, 0, 0);
    legs.push({ hp, kn, boot, sole });
  }
  // head
  const neck = new THREE.Group(); neck.position.y = .72; torso.add(neck);
  const head = new THREE.Group(); head.position.y = .3; neck.add(head);
  const skull = mesh(sph(.34, 32), skin, 0, 0, 0, head); skull.scale.set(1, .97, .95);
  for (const s of [-1, 1]) {
    mesh(sph(.075, 12), skin, s * .33, -.02, -.02, head);
    const ew = mesh(sph(.07, 16), M(0xffffff, { roughness: .3 }), s * .115, .06, .285, head); ew.scale.set(1, 1.15, .5);
    const pu = mesh(sph(.036, 12), dark, s * .11, .055, .318, head); pu.userData.eye = true;
    const br = mesh(new THREE.CapsuleGeometry(.03, .1, 4, 8), grey, s * .12, .17, .29, head); br.rotation.z = Math.PI / 2 + s * .18;
    const ch = mesh(sph(.06, 10), M(0xe89a8a, { roughness: .6, transparent: true, opacity: .55 }), s * .2, -.07, .26, head, false); ch.scale.set(1, .7, .4);
  }
  const eyes = head.children.filter(c => c.userData.eye || (c.geometry && c.geometry.parameters && c.geometry.parameters.radius === .07));
  mesh(sph(.075, 16), M(0xe58f7c, { roughness: .5 }), 0, -.03, .33, head); // nose
  for (const s of [-1, 1]) { const m = mesh(new THREE.CapsuleGeometry(.055, .12, 6, 10), grey, s * .085, -.12, .29, head); m.rotation.z = Math.PI / 2 + s * .5; m.scale.z = .7; }
  const mouth = mesh(new THREE.TorusGeometry(.05, .012, 6, 12, Math.PI), M(0x5a2b2b), 0, -.19, .3, head); mouth.rotation.z = Math.PI;
  // glasses
  if (!o.noGlasses) {
  const rim = M(0x2a2a2e, { metalness: .6, roughness: .3 });
  for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(.078, .011, 8, 28), rim, s * .115, .06, .33, head); mesh(cyl(.075, .075, .005, 24), M(0xdde8f0, { transparent: true, opacity: .18, metalness: .9, roughness: .05 }), s * .115, .06, .33, head, false).rotation.x = Math.PI / 2; const arm = mesh(box(.012, .012, .28), rim, s * .2, .07, .2, head); arm.rotation.y = s * .25; }
  mesh(box(.07, .012, .012), rim, 0, .07, .335, head);
  }
  if (o.ushanka) { const fur = M(0x8a6a4a, { roughness: 1 }), cl = M(0x3b3f45, { roughness: .9 }); const u = new THREE.Group(); u.position.y = .18; head.add(u);
    const top = mesh(sph(.37, 24), cl, 0, .04, -.02, u); top.scale.set(1, .5, 1.02); mesh(cyl(.38, .38, .14, 28), fur, 0, -.02, 0, u);
    for (const s of [-1, 1]) { const f = mesh(box(.07, .2, .2), fur, s * .37, -.11, -.04, u); f.rotation.z = s * .1; }
    const fr = mesh(box(.46, .1, .06), fur, 0, .1, .35, u); fr.rotation.x = -.5; }
  // flat cap
  const cap = new THREE.Group(); cap.visible = !o.ushanka; cap.position.set(0, .2, -.02); cap.rotation.x = -.12; head.add(cap);
  const crown = mesh(sph(.37, 24), capM, 0, .02, 0, cap); crown.scale.set(1.0, .38, 1.04);
  mesh(cyl(.355, .36, .1, 28), capM, 0, -.02, 0, cap);
  const brim = mesh(cyl(.25, .25, .025, 24, 1, false, 0, Math.PI), capM, 0, -.05, .26, cap); brim.rotation.y = -Math.PI / 2; brim.scale.set(1, 1, .7);
  mesh(sph(.03, 8), capM, 0, .16, 0, cap);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const pupils = head.children.filter(c => c.userData.eye);
  const whites = head.children.filter(c => c.geometry && c.geometry.parameters && c.geometry.parameters.radius === .07);
  return { root, hips, torso, head, neck, arms, legs, pupils, whites, cap, scarfTail: tail };
}

// pose: values in radians; sit 0..1
export function pose(P, o = {}) {
  const sit = o.sit || 0;
  P.hips.position.y = .98 - sit * .02;
  for (const L of P.legs) { L.hp.rotation.set(-sit * 1.5 + (o.step ? Math.sin(o.step + (L === P.legs[0] ? 0 : Math.PI)) * .45 : 0), 0, 0); L.kn.rotation.set(sit * 1.45 + (o.step ? Math.max(0, Math.sin(o.step + (L === P.legs[0] ? 0 : Math.PI))) * .5 : 0), 0, 0); }
  P.torso.rotation.set(o.lean || 0, o.twist || 0, 0);
  const a = o.arms || [[0, .15, -.25], [0, .15, -.25]];
  P.arms.forEach((A, i) => { const v = a[i]; A.sh.rotation.set(v[0], 0, A.s * v[1]); A.el.rotation.set(v[2], 0, 0); });
  const h = o.head || [0, 0, 0]; P.neck.rotation.set(h[1], h[0], h[2]);
  const bl = o.blink ? .1 : 1; P.whites.forEach(w => w.scale.y = 1.15 * bl); P.pupils.forEach(p => p.scale.y = bl);
  P.scarfTail.rotation.x = o.wind ? -.6 - Math.sin(o.wind * 9) * .25 : 0;
}
export const blinkAt = t => (t % 3.7) < .12;
