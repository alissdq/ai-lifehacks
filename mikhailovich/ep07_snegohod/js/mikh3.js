// Mikhalych v3: serious 90s grandpa-inventor. Quilted ватник with buttons, тельняшка at the neck,
// треники with white stripes, tall black кирзовые сапоги, red knit gloves with real fingers,
// flat tweed cap, round glasses, white mustache, stubble, pencil behind the ear.
// Joints: hips > torso > {neck > head, arms[sh > el > wr > fingers]}, legs[hp > kn > ft].
// Two-bone IK for arms (wrist to a grip on a tool) and legs (foot to a pedal / step).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, mesh, box, cyl, sph, canvasTex, rnd } from './util.js';

// ---------- outline: back faces pushed out in screen space ----------
const outlineMats = {};
function outlineMat(px) {
  if (!outlineMats[px]) outlineMats[px] = new THREE.ShaderMaterial({
    uniforms: { px: { value: px }, col: { value: new THREE.Color(0x0b0a0a) } }, side: THREE.BackSide,
    vertexShader: `uniform float px; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      vec3 n = normalize(normalMatrix * normal); vec2 d = n.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0.0);
      p.xy += d * vec2(2.0/720.0, 2.0/1280.0) * px * p.w; p.z += 0.0008 * p.w; gl_Position = p; }`,
    fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }`,
  });
  return outlineMats[px];
}
export function addOutline(root, px = 2.2) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.noOutline && !(o.material && o.material.transparent)) list.push(o); });
  for (const o of list) { const h = new THREE.Mesh(o.geometry, outlineMat(o.userData.olPx || px)); h.userData.noOutline = true; h.castShadow = false; h.receiveShadow = false; o.add(h); }
}

const V2 = (x, y) => new THREE.Vector2(Math.max(0, x), y);
function roundCyl(R, h, c, seg = 44) {
  const pts = [V2(0, -h)];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(V2(R - c + Math.cos(a) * c, -h + c + Math.sin(a) * c)); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(V2(R - c + Math.cos(a) * c, h - c + Math.sin(a) * c)); }
  pts.push(V2(0, h)); return new THREE.LatheGeometry(pts, seg);
}
// quilted tube (sleeve): capsule-like with ring channels
function quiltTube(r, len, rings, bulge = .012, seg = 24) {
  const pts = [], n = 70, H = len / 2 + r;
  for (let i = 0; i <= n; i++) {
    const y = -H + i / n * 2 * H; let x;
    if (y < -len / 2) x = Math.sqrt(Math.max(0, r * r - (y + len / 2) ** 2)); else if (y > len / 2) x = Math.sqrt(Math.max(0, r * r - (y - len / 2) ** 2)); else x = r;
    const u = (y + H) / (2 * H); x += bulge * Math.pow(Math.abs(Math.sin(u * rings * Math.PI)), .5) * (x / r);
    pts.push(V2(x, y));
  }
  return new THREE.LatheGeometry(pts, seg);
}
// ватник body: hem -> straight quilted body -> shoulders; vertical quilt channels baked into the radius
const CH = 9; // channels = 2*CH around
function vatnikTorso() {
  const pts = [], n = 90, y0 = -.04, y1 = .76;
  for (let i = 0; i <= n; i++) {
    const y = y0 + i / n * (y1 - y0); let x;
    if (y < .02) x = .22 + (.3 - .22) * Math.sin(((y - y0) / .06) * Math.PI / 2);
    else if (y < .52) x = .305 + .008 * Math.sin((y - .02) / .5 * Math.PI);
    else { const k = (y - .52) / (y1 - .52); x = .305 * Math.sqrt(Math.max(0, 1 - k * k * .86)) * (1 - k * .12); }
    pts.push(V2(i === 0 ? 0 : x, y));
  }
  pts.push(V2(0, y1));
  const g = new THREE.LatheGeometry(pts, 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < .03 || y > .64) continue;
    const phi = Math.atan2(x, z), k = Math.min(1, (y - .03) / .04, (.64 - y) / .06), f = 1 + .032 * Math.pow(Math.abs(Math.sin(phi * CH)), .45) * k; p.setXYZ(i, x * f, y, z * f); }
  g.computeVertexNormals(); return g;
}

// ---------- textures ----------
const noiseTex = (base, n, a, sz = 128) => canvasTex(sz, sz, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = rnd(i) > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.4})`; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1 + rnd(i + 3) * 2, 1 + rnd(i + 4) * 2); } });
// cotton twill with stitch lines between quilt channels (u = k/18)
function vatnikTex(base) { return canvasTex(512, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = ((x + y) / 2 | 0) % 3 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.06)'; g.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(rnd(i + 5) * w, rnd(i + 6) * h, 2 + rnd(i + 7) * 4, 1); }
  for (let k = 0; k <= 2 * CH; k++) { const x = k / (2 * CH) * w; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 1.5, 0, 3, h);
    g.fillStyle = 'rgba(210,210,190,.35)'; for (let y = 0; y < h; y += 9) g.fillRect(x - .6, y, 1.2, 5); }
  // wear: lighter rubbed patches
  for (let i = 0; i < 26; i++) { const gr = g.createRadialGradient(rnd(i + 40) * w, rnd(i + 41) * h, 0, rnd(i + 40) * w, rnd(i + 41) * h, 30); gr.addColorStop(0, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }); }
function ringTex(base) { return canvasTex(128, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(rnd(i + 5) * w, rnd(i + 6) * h, 3, 1); } }); }
const tweed = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5f615f'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const d = ((x + y) / 2 | 0) % 4 < 2; g.fillStyle = d ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.10)'; g.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(230,230,220,.12)' : 'rgba(20,20,20,.15)'; g.fillRect(rnd(i + 5) * w, rnd(i + 6) * h, 3, 1); } }); tweed.repeat.set(3, 3);
const knit = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9e2620'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 7) for (const s of [-1, 1]) { const gr = g.createLinearGradient(x + 4, y, x + 4 + s * 4, y + 7); gr.addColorStop(0, 'rgba(255,150,130,.32)'); gr.addColorStop(1, 'rgba(60,0,0,.45)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x + 4 + s * 2, y + 3.5, 2.1, 3.9, s * .5, 0, 7); g.fill(); } }); knit.repeat.set(2, 2);
const stripes = canvasTex(64, 64, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = '#f1f1ec'; g.fillRect(0, y, w, 9); g.fillStyle = '#1c2a63'; g.fillRect(0, y + 9, w, 7); } }); stripes.repeat.set(1, 3);
const leather = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#17161a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.2)'; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1 + rnd(i + 3) * 2, 1); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(120,120,130,.18)'; g.lineWidth = 1.5; g.beginPath(); const y = 40 + rnd(i + 9) * 180; g.moveTo(0, y); g.bezierCurveTo(w * .3, y - 10, w * .6, y + 10, w, y); g.stroke(); } });
const wrinkles = canvasTex(256, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(150,90,70,.55)'; g.lineWidth = 2.2; g.lineCap = 'round';
  for (const [y, s] of [[20, .8], [38, 1]]) { g.beginPath(); g.moveTo(w * (.5 - .32 * s), y + 4); g.quadraticCurveTo(w / 2, y - 6, w * (.5 + .32 * s), y + 4); g.stroke(); } });

export function makeMikh(o = {}) {
  const jc = o.jacket || '#3e5a8c';
  const skin = new THREE.MeshStandardMaterial({ color: 0xeebfa0, roughness: .55 });
  const bareM = o.bare ? new THREE.MeshStandardMaterial({ color: 0xe9b89a, roughness: .6 }) : null;   // bare skin (neighbour from the banya)
  const vat = bareM || new THREE.MeshStandardMaterial({ map: vatnikTex(jc), roughness: .92 });
  const vatR = bareM || new THREE.MeshStandardMaterial({ map: ringTex(jc), roughness: .92 });
  const vatDark = bareM || new THREE.MeshStandardMaterial({ color: new THREE.Color(jc).multiplyScalar(.62), roughness: .9 });
  const pants = new THREE.MeshStandardMaterial({ map: noiseTex('#2a3050', 2500, .05), roughness: .75 });
  const stripeM = M(0xf2f2ee, { roughness: .6 });
  const boot = new THREE.MeshStandardMaterial({ map: leather, roughness: .38, metalness: 0 });
  const glove = o.bare ? skin : new THREE.MeshStandardMaterial({ map: knit, roughness: 1 });
  const white = M(0xf2f0ea, { roughness: .75 }), black = new THREE.MeshStandardMaterial({ color: 0x0c0c0f, roughness: .12 }), browM = M(0x707072, { roughness: .8 });
  const capM = new THREE.MeshStandardMaterial({ map: tweed, roughness: .95 }), btnM = M(0x101012, { roughness: .3 });
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .86; root.add(hips);
  mesh(new RoundedBoxGeometry(.5, .26, .32, 3, .1), pants, 0, -.02, 0, hips);
  const torso = new THREE.Group(); hips.add(torso);
  const body = mesh(vatnikTorso(), vat, 0, 0, 0, torso); body.scale.set(1.04, 1, .8);
  const hem = mesh(new THREE.TorusGeometry(.232, .03, 8, 40), vatDark, 0, -.03, 0, torso); hem.rotation.x = Math.PI / 2; hem.scale.set(1.04, .8, 1);
  // front placket + 5 buttons
  { const pl = mesh(new RoundedBoxGeometry(.06, .62, .03, 2, .012), vat, 0, .3, .248, torso); pl.userData.olPx = 1.6;
    for (let i = 0; i < 5; i++) { const b = mesh(cyl(.017, .017, .012, 14), btnM, 0, .07 + i * .12, .266, torso); b.rotation.x = Math.PI / 2; b.userData.noOutline = true; } }
  // patch pockets with flaps
  for (const s of [-1, 1]) { const pk = mesh(new RoundedBoxGeometry(.13, .12, .02, 2, .008), vat, s * .16, .17, .245, torso); pk.rotation.y = s * .32; pk.userData.olPx = 1.4;
    const fl = mesh(new RoundedBoxGeometry(.14, .035, .026, 2, .01), vatDark, s * .162, .235, .25, torso); fl.rotation.y = s * .32; fl.userData.olPx = 1.4; }
  // тельняшка in the V of the collar + fold-down collar
  { const tl = mesh(new THREE.CircleGeometry(.075, 20, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ map: stripes, roughness: .9 }), 0, .735, .155, torso); tl.rotation.x = -.35; tl.scale.set(1, 1.3, 1); tl.userData.noOutline = true;
    const ring = mesh(new THREE.TorusGeometry(.15, .04, 10, 30), vat, 0, .735, .0, torso); ring.rotation.x = Math.PI / 2 - .15;
    for (const s of [-1, 1]) { const c = mesh(new RoundedBoxGeometry(.15, .1, .03, 2, .012), vatDark, s * .085, .69, .175, torso); c.rotation.set(-.5, s * -.45, s * .65); c.userData.olPx = 1.8; } }
  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .345, .6, 0); torso.add(sh);
    mesh(sph(.125, 18), vatR, 0, 0, 0, sh);
    mesh(quiltTube(.1, .2, 4, .011), vatR, 0, -.165, 0, sh);
    const el = new THREE.Group(); el.position.y = -.33; sh.add(el);
    mesh(sph(.095, 14), vatR, 0, 0, 0, el);
    mesh(quiltTube(.092, .16, 3, .01), vatR, 0, -.125, 0, el);
    const cuff = mesh(new THREE.TorusGeometry(.078, .024, 8, 18), vatDark, 0, -.24, 0, el); cuff.rotation.x = Math.PI / 2;
    const wr = new THREE.Group(); wr.position.y = -.28; el.add(wr);
    // knit glove: rib cuff, palm, 4 two-segment fingers, thumb
    const gc = mesh(cyl(.052, .056, .06, 14), glove, 0, .005, 0, wr);
    const palm = mesh(new RoundedBoxGeometry(.11, .1, .052, 3, .022), glove, 0, -.055, .004, wr);
    const fingers = [];
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * .026, len = [.034, .04, .038, .03][k];
      const f1 = new THREE.Group(); f1.position.set(x, -.1, .004); wr.add(f1);
      mesh(new THREE.CapsuleGeometry(.0125, len, 4, 8), glove, 0, -len / 2 - .006, 0, f1);
      const f2 = new THREE.Group(); f2.position.y = -len - .012; f1.add(f2);
      mesh(new THREE.CapsuleGeometry(.0115, len * .8, 4, 8), glove, 0, -len * .4 - .006, 0, f2);
      fingers.push([f1, f2]);
    }
    const th = new THREE.Group(); th.position.set(s * .05, -.035, .018); wr.add(th);
    mesh(new THREE.CapsuleGeometry(.014, .04, 4, 8), glove, 0, -.028, 0, th);
    arms.push({ sh, el, wr, fingers, thumb: th, s });
  }
  // legs
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(s * .125, -.06, 0); hips.add(hp);
    mesh(new THREE.CapsuleGeometry(.115, .2, 6, 14), pants, 0, -.17, 0, hp);
    { const st = mesh(box(.012, .34, .012), stripeM, s * .116, -.17, -.01, hp); st.userData.noOutline = true; const st2 = mesh(box(.012, .34, .012), stripeM, s * .116, -.17, .016, hp); st2.userData.noOutline = true; }
    const kn = new THREE.Group(); kn.position.y = -.36; hp.add(kn);
    mesh(sph(.104, 14), pants, 0, 0, 0, kn);
    // tall кирзовый boot shaft from just below the knee
    mesh(new THREE.CylinderGeometry(.11, .094, .3, 20), boot, 0, -.19, 0, kn);
    const top = mesh(new THREE.TorusGeometry(.104, .014, 8, 22), boot, 0, -.04, 0, kn); top.rotation.x = Math.PI / 2;
    const ft = new THREE.Group(); ft.position.y = -.36; kn.add(ft);
    mesh(sph(.094, 14), boot, 0, 0, 0, ft);
    mesh(new RoundedBoxGeometry(.165, .1, .27, 3, .048), boot, 0, -.028, .06, ft);
    mesh(new RoundedBoxGeometry(.175, .03, .28, 2, .012), M(0x0a0a0b, { roughness: .6 }), 0, -.07, .06, ft);
    mesh(new RoundedBoxGeometry(.17, .03, .08, 2, .01), M(0x0a0a0b, { roughness: .6 }), 0, -.095, -.04, ft);
    legs.push({ hp, kn, ft });
  }
  // head
  const neck = new THREE.Group(); neck.position.y = .72; torso.add(neck);
  mesh(cyl(.1, .11, .12, 16), skin, 0, .04, 0, neck);
  const head = new THREE.Group(); head.position.y = .3; neck.add(head);
  const skull = mesh(roundCyl(.31, .3, .13), skin, 0, 0, 0, head); skull.scale.set(1, 1, .9);
  const FZ = .279;
  for (const s of [-1, 1]) { const e = mesh(sph(.07, 14), skin, s * .305, -.01, -.01, head); e.scale.set(.45, 1, .8); }
  const pupils = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .095, .03, FZ); head.add(g);
    const e = mesh(sph(.021, 18), black, 0, 0, 0, g); e.scale.set(1, 1.3, .42); e.userData.noOutline = true;
    const gl = mesh(sph(.0055, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), .007, .012, .009, g, false); gl.userData.noOutline = true;
    pupils.push(g); }
  const brows = [];
  for (const s of [-1, 1]) { const b = mesh(new RoundedBoxGeometry(.125, .05, .036, 2, .017), browM, s * .098, .095, FZ + .005, head); b.userData.side = s; b.userData.olPx = 2.2; brows.push(b); }
  { const wk = mesh(new THREE.PlaneGeometry(.3, .075), new THREE.MeshBasicMaterial({ map: wrinkles, transparent: true, depthWrite: false }), 0, .165, FZ + .002, head, false); wk.userData.noOutline = true; }
  const nose = mesh(sph(.038, 16), M(0xd99f82, { roughness: .5 }), 0, -.025, FZ + .03, head); nose.scale.set(1, .92, .75);
  for (const s of [-1, 1]) { const m = mesh(new THREE.CapsuleGeometry(.031, .076, 8, 14), white, s * .057, -.08, FZ + .012, head); m.rotation.z = Math.PI / 2 + s * .25; m.scale.z = .6; m.userData.olPx = 2.2; }
  const mouth = mesh(new RoundedBoxGeometry(.06, .012, .01, 2, .005), M(0x3a1616), 0, -.16, FZ + .002, head); mouth.userData.noOutline = true;
  { const st = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 210; i++) { const x = rnd(i + 70) * w, y = rnd(i + 71) * h, cx = (x - w / 2) / (w / 2), cy = y / h; if (cy < .25 + Math.abs(cx) * .1 || (Math.abs(cx) < .5 && cy < .55)) continue; g.fillStyle = 'rgba(80,66,60,.7)'; g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } });
    const sm = mesh(new THREE.PlaneGeometry(.46, .23), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }), 0, -.15, FZ + .003, head, false); sm.userData.noOutline = true; }
  { const pen = new THREE.Group(); pen.position.set(.33, .05, .02); pen.rotation.set(0, 0, -1.05); head.add(pen);
    mesh(cyl(.016, .016, .2, 6), M(0xf2b51a, { roughness: .5 }), 0, 0, 0, pen); mesh(new THREE.ConeGeometry(.016, .045, 6), M(0xe8c99a, { roughness: .7 }), 0, .122, 0, pen);
    mesh(new THREE.ConeGeometry(.006, .016, 6), M(0x222222), 0, .148, 0, pen); mesh(cyl(.017, .017, .03, 8), M(0xbfbfbf, { metalness: .6, roughness: .3 }), 0, -.11, 0, pen); mesh(cyl(.016, .016, .025, 8), M(0xe07a8a), 0, -.135, 0, pen); }
  for (const s of [-1, 1]) { const h = mesh(sph(.08, 12), white, s * .27, .15, -.06, head); h.scale.set(.55, .8, 1.1); }
  { const rim = M(0x111114, { roughness: .25, metalness: .2 });
    for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.055, .009, 10, 32), rim, s * .095, .035, FZ + .03, head); r.userData.noOutline = true;
      const a = mesh(box(.08, .012, .012), rim, s * .185, .045, FZ + .018, head); a.userData.noOutline = true; }
    const br = mesh(box(.06, .012, .012), rim, 0, .05, FZ + .03, head); br.userData.noOutline = true; }
  const cap = new THREE.Group(); cap.position.set(0, .27, -.01); cap.rotation.x = -.1; head.add(cap);
  const crown = mesh(sph(.36, 28), capM, 0, .0, -.01, cap); crown.scale.set(1.0, .4, 1.05);
  mesh(cyl(.335, .335, .09, 32), capM, 0, -.03, 0, cap);
  const brim = mesh(cyl(.24, .24, .028, 28, 1, false, 0, Math.PI), capM, 0, -.065, .25, cap); brim.rotation.y = -Math.PI / 2; brim.scale.set(1, 1, .62);
  mesh(sph(.028, 8), capM, 0, .14, 0, cap);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  addOutline(root, 3.0);
  return { root, hips, torso, head, neck, arms, legs, pupils, brows, mouth, cap };
}

// ---------- posing ----------
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
// FK pose; arms: [[shX, shZ(out), elbowX, shY], ...]; grip 0..1 per hand
export function pose(P, o = {}) {
  const sit = o.sit || 0;
  P.root.position.y = o.drop || 0;
  P.hips.position.y = .86 - sit * .02; P.hips.rotation.set(o.hipTilt || 0, o.hipYaw || 0, 0);
  P.legs.forEach((L, i) => { const ph = i ? Math.PI : 0, st = o.step;
    L.hp.rotation.set(-sit * 1.5 + (st != null ? Math.sin(st + ph) * .42 : 0) + (o.legs ? o.legs[i][0] : 0), 0, o.legs ? o.legs[i][2] || 0 : 0);
    L.kn.rotation.set(sit * 1.45 + (st != null ? Math.max(0, Math.sin(st + ph + 1.2)) * .7 : 0) + (o.legs ? o.legs[i][1] : 0), 0, 0); L.ft.rotation.set(0, 0, 0); });
  P.torso.rotation.set(o.lean || 0, o.twist || 0, o.side || 0);
  const a = o.arms || [[0, .12, -.2, 0], [0, .12, -.2, 0]];
  P.arms.forEach((A, i) => { const v = a[i]; A.sh.quaternion.setFromEuler(new THREE.Euler(v[0], v[3] || 0, A.s * v[1], 'YXZ')); A.el.rotation.set(v[2], 0, 0); A.wr.rotation.set(0, 0, 0); });
  const h = o.head || [0, 0, 0]; P.neck.rotation.set(h[1], h[0], h[2]);
  const bl = o.blink ? .12 : 1; P.pupils.forEach(p => p.scale.y = bl);
  const bw = o.brow ?? .5; P.brows.forEach(b => { b.rotation.z = -b.userData.side * bw * .32; b.position.y = .095 + (bw < 0 ? -bw * .012 : -bw * .01); });
  const mo = o.mouth || 0; P.mouth.scale.set(1 - mo * .45, 1 + mo * 3.2, 1);
  const g = o.grip ?? [.25, .25]; P.arms.forEach((A, i) => setGrip(A, g[i]));
  P.root.updateMatrixWorld(true);
}
export function setGrip(A, c) {
  A.fingers.forEach(([f1, f2], k) => { f1.rotation.x = -c * (1.45 + k * .05); f2.rotation.x = -c * 1.6; });
  A.thumb.rotation.set(-c * .9, 0, A.s * (.5 - c * .9));
}
// two-bone IK. j1 (parent space position), j2 child at (0,-L1,0); target/pole in j1's parent space.
function twoBone(j1, j2, L1, L2, target, pole, bendSign) {
  const d = target.clone().sub(j1.position); const dist = THREE.MathUtils.clamp(d.length(), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-4); const dn = d.normalize();
  const th = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1)), b = Math.PI - th;
  j2.rotation.set(bendSign * b, 0, 0);
  const fa = new THREE.Vector3(0, -Math.cos(bendSign * b), -Math.sin(bendSign * b));
  const hl = new THREE.Vector3(0, -L1, 0).addScaledVector(fa, L2).normalize();
  const q1 = new THREE.Quaternion().setFromUnitVectors(hl, dn);
  const e1 = new THREE.Vector3(0, -L1, 0).applyQuaternion(q1); const ep = e1.addScaledVector(dn, -e1.dot(dn)); const pp = pole.clone().addScaledVector(dn, -pole.dot(dn));
  const ang = Math.atan2(dn.dot(new THREE.Vector3().crossVectors(ep, pp)), ep.dot(pp));
  j1.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(dn, ang).multiply(q1));
}
const GRIP = new THREE.Vector3(0, -.085, .03); // centre of the fist (handle runs along hand-local x)
// orientation (world) for a hand holding a handle along axis `ax`, fingers wrapping toward `down`
export function gripQuat(ax, down) { const x = ax.clone().normalize(), y = down.clone().addScaledVector(x, -down.dot(x)).normalize().negate(), z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
// put hand i on world point `p` with world orientation `qw` (null: keep wrist straight, aim fist at p)
export function handTo(P, i, p, qw, pole) {
  const A = P.arms[i]; P.root.updateMatrixWorld(true);
  let wristW = p.clone(); if (qw) wristW.sub(GRIP.clone().applyQuaternion(qw));
  const tgt = P.torso.worldToLocal(wristW.clone());
  const tq = P.torso.getWorldQuaternion(new THREE.Quaternion()).invert();
  const pl = pole ? pole.clone().applyQuaternion(tq) : new THREE.Vector3(A.s * .6, -.2, -1);
  twoBone(A.sh, A.el, .33, .28, tgt, pl.normalize(), -1);
  P.root.updateMatrixWorld(true);
  if (qw) { const pq = A.el.getWorldQuaternion(new THREE.Quaternion()); A.wr.quaternion.copy(pq.invert().multiply(qw)); }
  P.root.updateMatrixWorld(true);
}
// put foot i (ankle) at world point
export function footTo(P, i, p, pole) {
  const L = P.legs[i]; P.root.updateMatrixWorld(true);
  const tgt = P.hips.worldToLocal(p.clone()); const pl = pole ? pole.clone().applyQuaternion(P.hips.getWorldQuaternion(new THREE.Quaternion()).invert()) : new THREE.Vector3(0, 0, 1);
  twoBone(L.hp, L.kn, .36, .36, tgt, pl.clone().normalize(), 1);
  P.root.updateMatrixWorld(true);
  const pq = L.kn.getWorldQuaternion(new THREE.Quaternion()), rq = P.root.getWorldQuaternion(new THREE.Quaternion()); L.ft.quaternion.copy(pq.invert().multiply(rq)); // keep sole level with the root
  P.root.updateMatrixWorld(true);
}
// turn the neck so the face looks at a world point (clamped)
export function lookAt(P, p, k = 1) {
  P.root.updateMatrixWorld(true); const hp = P.head.getWorldPosition(new THREE.Vector3()); const d = P.torso.worldToLocal(p.clone()).sub(P.torso.worldToLocal(hp.clone()));
  const yaw = Math.atan2(d.x, d.z), pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z));
  P.neck.rotation.set(THREE.MathUtils.clamp(pitch, -.6, .7) * k, THREE.MathUtils.clamp(yaw, -1.1, 1.1) * k, 0); P.root.updateMatrixWorld(true);
}
export const blinkAt = t => (t % 3.7) < .12;
