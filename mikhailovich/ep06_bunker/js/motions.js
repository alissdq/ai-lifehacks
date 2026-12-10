// Motion library for Mikhalych v3. Each motion(MK, P, t, api) poses the character + props at local time t
// and returns { cam: {p, l, fov}, label }. Tools drive the hands (IK); feet stay planted (IK).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = u => u * u * (3 - 2 * u);
// keyframes: [[u, {name: number|Vector3}], ...] sampled at u with per-segment smoothstep (holds feel keyed)
function keys(K, u, loop = true) {
  if (loop) u = ((u % 1) + 1) % 1; else u = clamp(u, K[0][0], K[K.length - 1][0]);
  let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++;
  const [ua, a] = K[i], [ub, b] = K[i + 1], k = sstep(clamp((u - ua) / (ub - ua))), o = {};
  for (const n in a) o[n] = a[n].isVector3 ? a[n].clone().lerp(b[n], k) : a[n] + (b[n] - a[n]) * k;
  return o;
}
// orient a tool: local +y along `dir`, local +z toward `face` (orthogonalised)
function aim(obj, pos, dir, face) {
  const y = dir.clone().normalize(), z = face.clone().addScaledVector(y, -face.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); obj.position.copy(pos); obj.updateMatrixWorld(true);
}
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.clone().normalize(), y.clone().normalize(), z.clone().normalize()));
const axisOf = (obj, v) => v.clone().applyQuaternion(obj.getWorldQuaternion(new THREE.Quaternion()));
const W = (obj, v) => obj.localToWorld(v.clone());
// plant both feet (ankle world points) after the body is posed
function plant(MK, api, fr, fl, pole = V(0, 0, 1)) { api.footTo(MK, 0, fr, pole); api.footTo(MK, 1, fl, pole); }
// palm-down flat hand on a surface (fingers along `fwd`)
function palmDown(fwd, s) { const y = fwd.clone().negate(), z = V(0, -1, 0), x = new THREE.Vector3().crossVectors(y, z); return basis(x, y, z); }

export const SEQ = [[0, 'turn'], [4.5, 'dig'], [8.5, 'saw'], [12, 'hammer'], [15.5, 'carry'], [19.5, 'pedal'], [23.5, 'wipe'], [26.5, 'door']];
export const END = 30.5;

export const MOTIONS = {
  // turntable: idle breathing, slow full turn
  turn(MK, P, t, api) {
    const br = Math.sin(t * 2.2) * .015;
    api.pose(MK, { lean: br, arms: [[.05, .14, -.25 - br * 3, 0], [.05, .14, -.25 - br * 3, 0]], head: [0, -.03, 0], blink: api.blink, brow: .6, grip: [.35, .35] });
    MK.root.rotation.y = -Math.PI / 4 + t / 4.5 * Math.PI * 2; MK.root.updateMatrixWorld(true);
    plant(MK, api, MK.root.localToWorld(V(-.13, .09, .02)), MK.root.localToWorld(V(.13, .09, .02)));
    return { cam: { p: V(0, 1.4, 5.2), l: V(0, 1.1, 0), fov: 34 }, label: 'МИХАЛЫЧ v3' };
  },
  dig(MK, P, t, api) {
    const T = 2.0, u = t / T;
    const k = keys([
      [0, { tip: V(-.14, .12, .66), top: V(-.16, 1.3, .3), lean: .14, drop: .02, tw: 0 }],
      [.22, { tip: V(-.14, -.16, .7), top: V(-.15, 1.16, .42), lean: .26, drop: .1, tw: 0 }],
      [.4, { tip: V(-.14, -.1, .66), top: V(-.2, .95, .06), lean: .34, drop: .14, tw: -.05 }],
      [.58, { tip: V(-.1, .44, .66), top: V(-.22, 1.15, .16), lean: .36, drop: .08, tw: 0 }],
      [.76, { tip: V(.62, .58, .42), top: V(-.05, 1.22, .02), lean: .2, drop: .04, tw: .42 }],
      [1, { tip: V(-.14, .12, .66), top: V(-.16, 1.3, .3), lean: .14, drop: .02, tw: 0 }],
    ], u);
    api.pose(MK, { lean: k.lean, twist: k.tw, drop: -k.drop, blink: api.blink, brow: .8, mouth: .1, grip: [.9, .9] });
    P.shovel.visible = true; P.dirt.visible = true;
    const dir = k.top.clone().sub(k.tip); aim(P.shovel, k.tip.clone().addScaledVector(dir.clone().normalize(), .34), dir, V(0, .2, -1));
    const top = W(P.shovel, P.shovel.userData.top), mid = W(P.shovel, P.shovel.userData.mid);
    api.handTo(MK, 0, top, api.gripQuat(axisOf(P.shovel, V(1, 0, 0)), axisOf(P.shovel, V(0, -1, 0)).add(V(0, 0, -.5))), V(-1, -.4, -.4));
    api.handTo(MK, 1, mid, api.gripQuat(axisOf(P.shovel, V(0, 1, 0)), V(0, -1, 0).add(axisOf(P.shovel, V(0, 0, 1)))), V(1, -.6, -.3));
    plant(MK, api, V(-.2, .09, .22), V(.16, .09, -.14), V(0, .1, 1));
    api.lookAt(MK, W(P.shovel, P.shovel.userData.blade), .8);
    // dirt: on the blade from lever to throw, then flies left and lands
    const ul = ((u % 1) + 1) % 1, blade = W(P.shovel, P.shovel.userData.blade);
    if (ul > .4 && ul < .76) { P.clump.visible = true; P.clump.position.copy(blade).add(V(0, .06, 0)); }
    if (ul >= .76) { const f = (ul - .76) / .24 * .55; const p0 = V(.62, .7, .42); P.bits.forEach((b, i) => { b.visible = true; const vx = 1.2 + i % 4 * .25, vz = (i % 5 - 2) * .25; b.position.set(p0.x + vx * f, Math.max(.02, p0.y + 1.2 * f - 4.9 * f * f), p0.z + vz * f); }); }
    const a = t / 4 * .5; return { cam: { p: V(3.6 * Math.cos(.9 + a), 1.7, 3.6 * Math.sin(.9 + a) + .4), l: V(0, .95, .35), fov: 40 }, label: 'КОПАЕТ' };
  },
  saw(MK, P, t, api) {
    P.horse.visible = true; P.log.visible = true; P.saw.visible = true;
    P.horse.position.set(0, 0, .78); P.horse.rotation.set(0, 0, 0); P.log.position.set(0, .99, .78); P.log.rotation.set(0, 0, 0);
    const osc = Math.sin(t / .62 * Math.PI * 2), cutK = Math.min(1, t / 3.2);
    api.pose(MK, { lean: .34 + osc * .02, twist: -.12, drop: -.1, blink: api.blink, brow: .9, grip: [.92, .15] });
    const hp = V(-.18, 1.2 - cutK * .06, .34 + osc * .16), dir = V(0, -.42, 1); // blade forward/down
    aim(P.saw, hp, V(0, 1, .2), dir); // local y up (handle), local z = blade direction
    api.handTo(MK, 0, W(P.saw, P.saw.userData.grip), api.gripQuat(axisOf(P.saw, V(0, 1, 0)), axisOf(P.saw, V(0, 0, 1))), V(-1, -.3, -.6));
    api.handTo(MK, 1, V(.24, 1.13, .76), palmDown(V(0, 0, 1)), V(1, -.2, -.6));
    plant(MK, api, V(-.22, .09, .12), V(.18, .09, -.06));
    api.lookAt(MK, V(-.18, 1.0, .8), .9);
    P.dust.forEach((d, i) => { const ph = (t * 1.7 + i / P.dust.length) % 1; d.visible = true; d.position.set(-.18 + (rnd(i) - .5) * .06, .95 - ph * .9, .78 + (rnd(i + 3) - .5) * .12); });
    return { cam: { p: V(-2.5, 2.3, 3.1), l: V(-.1, 1.0, .55), fov: 40 }, label: 'ПИЛИТ' };
  },
  hammer(MK, P, t, api) {
    P.horse.visible = true; P.board.visible = true; P.nail.visible = true; P.hammer.visible = true;
    P.horse.position.set(0, 0, .78); P.board.position.set(0, .875, .78);
    const T = .9, u = ((t / T) % 1), sink = Math.min(1, Math.floor(t / T) * .22 + (u > .6 ? .22 : 0)) ;
    const nail = V(.02, .9 + .04 * (1 - sink), .76); P.nail.position.copy(nail);
    const k = keys([[0, { a: 0, l: .3 }], [.5, { a: 1, l: .22 }], [.62, { a: -.05, l: .36 }], [.72, { a: .08, l: .34 }], [1, { a: 0, l: .3 }]], u);
    api.pose(MK, { lean: k.l, twist: -.1, drop: -.08, blink: api.blink, brow: 1, mouth: u > .55 && u < .7 ? .3 : 0, grip: [.95, .7] });
    // hammer: grip point + handle direction from strike (a=0) to raised (a=1)
    const strikeG = V(-.12, 1.02, .5), raiseG = V(-.24, 1.5, .3);
    const g = strikeG.clone().lerp(raiseG, k.a);
    const dS = nail.clone().add(V(0, .04, 0)).sub(strikeG).normalize(), dR = V(.1, .75, -.4).normalize();
    const dir = dS.clone().lerp(dR, k.a).normalize();
    aim(P.hammer, g.clone().addScaledVector(dir, -.07), dir, V(0, -1, .3).lerp(V(0, .3, 1), k.a));
    api.handTo(MK, 0, W(P.hammer, P.hammer.userData.grip), api.gripQuat(axisOf(P.hammer, V(0, 1, 0)), axisOf(P.hammer, V(-1, 0, 0))), V(-1, -.5, -.3));
    api.handTo(MK, 1, nail.clone().add(V(.05, .04, -.02)), palmDown(V(-.6, 0, 1)), V(1, -.3, -.5));
    plant(MK, api, V(-.2, .09, .1), V(.17, .09, -.06));
    api.lookAt(MK, nail, .95);
    return { cam: { p: V(-2.4, 2.0, 3.3), l: V(-.05, 1.05, .55), fov: 40 }, label: 'ЗАБИВАЕТ ГВОЗДЬ' };
  },
  carry(MK, P, t, api) {
    P.log.visible = true; const st = t * 5.2;
    const x = 1.6 - t * .85, bob = Math.abs(Math.sin(st)) * .035;
    api.pose(MK, { step: st, lean: .12, side: .05, drop: bob - .03, blink: api.blink, brow: .7, mouth: .15, arms: [[0, .1, -.3, 0], [-Math.sin(st) * .4, .12, -.35, 0]], grip: [.2, .5] });
    MK.root.position.x = x; MK.root.rotation.y = -Math.PI / 2; MK.root.updateMatrixWorld(true);
    // log on the right shoulder, along the walking direction
    const sh = MK.arms[0].sh.getWorldPosition(new THREE.Vector3());
    P.log.position.copy(sh).add(V(0, .14, 0)); P.log.rotation.set(0, 0, 0); P.log.updateMatrixWorld(true);
    api.handTo(MK, 0, sh.clone().add(V(-.32, .23, .02)), palmDown(V(0, 0, 1)), V(0, -1, .4));
    api.lookAt(MK, V(x - 3, 1.5, 0), .6);
    return { cam: { p: V(-.4, 1.5, 4.8), l: V(x * .6, 1.15, 0), fov: 38 }, label: 'НЕСЁТ БРЕВНО' };
  },
  pedal(MK, P, t, api) {
    P.bike.visible = true; P.bike.position.set(0, 0, 0); P.bike.rotation.set(0, 0, 0); P.bike.scale.setScalar(1.0); P.bike.updateMatrixWorld(true);
    const ang = t * Math.PI * 2 * 1.15; P.bike.userData.crank.rotation.x = ang; P.bike.userData.spokes[0].forEach(sp => sp.rotation.x = sp.userData.a0 + ang * 2.6); P.bike.updateMatrixWorld(true); // forward: top of the crank goes forward (+z), rear wheel turns forward
    const bob = Math.sin(ang * 2) * .012;
    api.pose(MK, { drop: .2 + bob, lean: .45, blink: api.blink, brow: .9, mouth: .25 + .1 * Math.sin(t * 3), grip: [.9, .9] });
    MK.root.position.z = -.36; MK.root.updateMatrixWorld(true);
    for (const i of [0, 1]) { const s = MK.arms[i].s; api.handTo(MK, i, V(s * .26, 1.12, .44), api.gripQuat(V(1, 0, 0), V(0, -1, -.5)), V(s * 1, -.4, -.3)); }
    P.bike.userData.pedals.forEach((pd, i) => { const pw = pd.getWorldPosition(new THREE.Vector3()); api.footTo(MK, i === 0 ? 1 : 0, pw.add(V(0, .1, -.02)), V(MK.legs[0] ? 0 : 0, .3, 1)); });
    const lit = clamp(t / 2.5); P.bulb.visible = true; P.bulb.position.set(.9, 1.55, 1.2); P.bulb.material.emissiveIntensity = 2 * lit; P.bulbL.position.copy(P.bulb.position); P.bulbL.intensity = 1.6 * lit;
    api.lookAt(MK, P.bulb.position, .7);
    return { cam: { p: V(3.8, 1.8, 2.2), l: V(0, 1.15, .1), fov: 40 }, label: 'КРУТИТ ПЕДАЛИ' };
  },
  wipe(MK, P, t, api) {
    const u = clamp(t / 2.6);
    const k = keys([[0, { h: V(-.3, 1.05, .2), b: -.2 }], [.25, { h: V(-.16, 2.13, .5), b: -.6 }], [.55, { h: V(.2, 2.12, .47), b: -.7 }], [.7, { h: V(-.34, 1.55, .5), b: -.4 }], [.78, { h: V(-.38, 1.5, .52), b: -.4 }], [1, { h: V(-.3, 1.05, .2), b: -.2 }]], u, false);
    api.pose(MK, { blink: api.blink || (u > .25 && u < .5), brow: k.b, mouth: u > .3 && u < .7 ? .6 : .1, grip: [.15, .35], arms: [[0, .12, -.3, 0], [.05, .14, -.25, 0]], head: [0, .28 * Math.sin(clamp(u * 1.3) * Math.PI), 0], lean: .1 * Math.sin(clamp(u * 1.3) * Math.PI) });
    const shake = u > .68 && u < .8 ? Math.sin(t * 40) * .03 : 0;
    // forehead path in head space (above the glasses, under the cap brim)
    const fh = k.h.y > 1.9 ? MK.head.localToWorld(V(k.h.x * .9, .19, .4)) : k.h.clone();
    const q = basis(V(0, -1, 0), V(-1, 0, 0), V(0, 0, -1)); api.handTo(MK, 0, fh.add(V(shake, 0, 0)), u > .15 && u < .62 ? q : null, V(-1, -.3, -.2));
    plant(MK, api, V(-.13, .09, .02), V(.13, .09, .02));
    return { cam: { p: V(1.1, 1.8, 3.6), l: V(0, 1.45, 0), fov: 32 }, label: 'УФФ…' };
  },
  door(MK, P, t, api) {
    P.door.visible = true; P.frame.visible = true;
    P.frame.position.set(.55, 0, 1.22); P.frame.rotation.set(0, Math.PI, 0); P.frame.scale.setScalar(1.25);
    const pulse = Math.max(0, Math.sin(t / .9 * Math.PI * 2)), open = pulse * .05;
    P.door.position.set(.48, .03, 1.15); P.door.scale.setScalar(1.25); P.door.rotation.set(0, Math.PI + open, 0); P.door.updateMatrixWorld(true);
    const hd = W(P.door, P.door.userData.handle);
    api.pose(MK, { lean: -.18 - pulse * .1, drop: -.1, blink: api.blink, brow: -.7, mouth: .6 * pulse + .2, grip: [.95, .95] });
    MK.root.position.set(-.3, 0, .5 - pulse * .04); MK.root.updateMatrixWorld(true);
    api.handTo(MK, 0, hd.clone().add(V(0, .08, 0)), api.gripQuat(V(0, 1, 0), V(0, 0, 1).add(V(1, 0, 0))), V(-1, -.3, -.3));
    api.handTo(MK, 1, hd.clone().add(V(0, -.08, 0)), api.gripQuat(V(0, 1, 0), V(0, 0, 1).add(V(1, 0, 0))), V(1, -.3, -.3));
    plant(MK, api, V(-.2, .09, .25), V(.17, .09, -.22));
    api.lookAt(MK, hd, .7);
    return { cam: { p: V(3.4, 1.6, .2), l: V(-.1, 1.1, .6), fov: 42 }, label: 'ДВЕРЬ ЗАКЛИНИЛО' };
  },
};
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
