// Mikhalych v2: toy-figure look (flat-front cylinder head, glossy dot eyes, bar brows, puffy quilted jacket,
// screen-space black outline). Same joint layout and API as people.js, so all poses keep working.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, mesh, box, cyl, sph, canvasTex, rnd } from './util.js';

// ---------- outline: back faces pushed out in screen space (constant pixel width) ----------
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

// ---------- geometry helpers ----------
// rounded cylinder (flat-front toy head) via lathe
function roundCyl(R, h, c, seg = 44) {
  const pts = [V2(0, -h)];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(V2(R - c + Math.cos(a) * c, -h + c + Math.sin(a) * c)); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(V2(R - c + Math.cos(a) * c, h - c + Math.sin(a) * c)); }
  pts.push(V2(0, h)); return new THREE.LatheGeometry(pts, seg);
}
const V2 = (x, y) => new THREE.Vector2(Math.max(0, x), y);
// quilted puffer tube: capsule-like (radius r, straight length len, centred) with ring bulges
function puffTube(r, len, rings, bulge = .018, seg = 24) {
  const pts = [], n = 70, H = len / 2 + r;
  for (let i = 0; i <= n; i++) {
    const y = -H + i / n * 2 * H; let x;
    if (y < -len / 2) x = Math.sqrt(Math.max(0, r * r - (y + len / 2) ** 2)); else if (y > len / 2) x = Math.sqrt(Math.max(0, r * r - (y - len / 2) ** 2)); else x = r;
    const u = (y + H) / (2 * H); x += bulge * Math.pow(Math.abs(Math.sin(u * rings * Math.PI)), .6) * (x / r);
    pts.push(V2(x, y));
  }
  return new THREE.LatheGeometry(pts, seg);
}
// puffer torso: bottom hem -> quilted body -> rounded shoulders -> collar
function puffTorso() {
  const pts = [], n = 90, y0 = -.02, y1 = .76;
  for (let i = 0; i <= n; i++) {
    const y = y0 + i / n * (y1 - y0); let x;
    if (y < .04) x = .2 + (.29 - .2) * Math.sin(((y - y0) / .06) * Math.PI / 2);
    else if (y < .52) x = .3 + .012 * Math.sin((y - .04) / .48 * Math.PI);
    else { const k = (y - .52) / (y1 - .52); x = .3 * Math.sqrt(Math.max(0, 1 - k * k * .86)) * (1 - k * .12); }
    if (y > .05 && y < .62) x += .02 * Math.pow(Math.abs(Math.sin((y - .05) / .57 * 5 * Math.PI)), .55);
    pts.push(V2(i === 0 ? 0 : x, y));
  }
  pts.push(V2(0, y1)); return new THREE.LatheGeometry(pts, 40);
}

// ---------- textures ----------
const noiseTex = (base, n, a, sz = 128) => canvasTex(sz, sz, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = rnd(i) > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.4})`; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1 + rnd(i + 3) * 2, 1 + rnd(i + 4) * 2); } });
const tweed = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5f615f'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const d = ((x + y) / 2 | 0) % 4 < 2; g.fillStyle = d ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.10)'; g.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(230,230,220,.12)' : 'rgba(20,20,20,.15)'; g.fillRect(rnd(i + 5) * w, rnd(i + 6) * h, 3, 1); } });
const knit = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#a8241f'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 10) for (let y = 0; y < h; y += 8) { for (const s of [-1, 1]) { const gr = g.createLinearGradient(x + 5, y, x + 5 + s * 5, y + 8); gr.addColorStop(0, 'rgba(255,140,120,.35)'); gr.addColorStop(1, 'rgba(60,0,0,.45)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x + 5 + s * 2.4, y + 4, 2.6, 4.6, s * .5, 0, 7); g.fill(); } } });
knit.repeat.set(3, 1.5); tweed.repeat.set(3, 3);
const feltTex = noiseTex('#7c7b78', 5000, .07); feltTex.repeat.set(2, 2);

export function makeMikh(o = {}) {
  const jc = o.jacket || 0x2c5a9c;
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c3a0, roughness: .5 });
  const jacket = new THREE.MeshStandardMaterial({ color: jc, roughness: .55, metalness: 0 });
  const jDark = new THREE.MeshStandardMaterial({ color: new THREE.Color(jc).multiplyScalar(.7), roughness: .5 });
  const pants = M(0x33343b, { roughness: .85 }), felt = new THREE.MeshStandardMaterial({ map: feltTex, roughness: 1 }), galosh = M(0x151517, { roughness: .28 });
  const mitt = new THREE.MeshStandardMaterial({ map: noiseTex('#6e4a2c', 3000, .08), roughness: .95 }), white = M(0xf2f0ea, { roughness: .75 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0c0f, roughness: .12 }), browM = M(0x6e6e70, { roughness: .8 });
  const capM = new THREE.MeshStandardMaterial({ map: tweed, roughness: .95 }), scarfM = new THREE.MeshStandardMaterial({ map: knit, roughness: 1 });
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .98; root.add(hips);
  mesh(new RoundedBoxGeometry(.52, .28, .34, 3, .1), pants, 0, -.02, 0, hips);
  const torso = new THREE.Group(); hips.add(torso);
  const body = mesh(puffTorso(), jacket, 0, 0, 0, torso); body.scale.set(1.05, 1, .82);
  const hem = mesh(new THREE.TorusGeometry(.27, .035, 10, 32), jDark, 0, .0, 0, torso); hem.rotation.x = Math.PI / 2; hem.scale.set(1.05, .82, 1);
  { const z = mesh(box(.018, .6, .02), M(0x1a2c48, { roughness: .4 }), 0, .32, .262, torso); z.userData.noOutline = true; }
  for (const s of [-1, 1]) { const pk = mesh(box(.012, .14, .012), M(0x1a2c48), s * .17, .2, .25, torso); pk.rotation.z = s * .25; pk.userData.noOutline = true; }
  // scarf: thick knitted collar + hanging tail
  const scarf = mesh(new THREE.TorusGeometry(.17, .085, 12, 28), scarfM, 0, .7, .02, torso); scarf.rotation.x = Math.PI / 2 - .12;
  const tail = mesh(new RoundedBoxGeometry(.13, .34, .06, 2, .025), scarfM, .11, .5, .26, torso); tail.rotation.z = .12;
  for (let i = 0; i < 5; i++) { const f = mesh(cyl(.007, .007, .05, 4), scarfM, -.05 + i * .025, -.19, 0, tail); f.userData.noOutline = true; }
  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .36, .6, 0); torso.add(sh);
    mesh(sph(.135, 18), jacket, 0, 0, 0, sh);
    mesh(puffTube(.108, .16, 3, .014), jacket, 0, -.15, 0, sh);
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el);
    mesh(puffTube(.1, .14, 2, .013), jacket, 0, -.1, 0, el);
    const cuff = mesh(new THREE.TorusGeometry(.085, .028, 8, 18), jDark, 0, -.2, 0, el); cuff.rotation.x = Math.PI / 2;
    const hand = mesh(sph(.1, 16), mitt, 0, -.29, .01, el); hand.scale.set(1, 1.12, .82);
    mesh(sph(.046, 10), mitt, s * -.075, -.25, .05, el);
    arms.push({ sh, el, hand, s });
  }
  // legs
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(s * .13, -.06, 0); hips.add(hp);
    mesh(new THREE.CapsuleGeometry(.115, .26, 6, 14), pants, 0, -.2, 0, hp);
    const kn = new THREE.Group(); kn.position.y = -.42; hp.add(kn);
    mesh(new THREE.CapsuleGeometry(.105, .2, 6, 14), pants, 0, -.12, 0, kn);
    const boot = mesh(new THREE.CapsuleGeometry(.118, .18, 6, 16), felt, 0, -.32, .02, kn);
    const sole = mesh(new RoundedBoxGeometry(.23, .1, .34, 3, .04), galosh, 0, -.48, .06, kn);
    legs.push({ hp, kn, boot, sole });
  }
  // head
  const neck = new THREE.Group(); neck.position.y = .72; torso.add(neck);
  const head = new THREE.Group(); head.position.y = .3; neck.add(head);
  const skull = mesh(roundCyl(.31, .3, .13), skin, 0, 0, 0, head); skull.scale.set(1, 1, .9);
  const FZ = .279; // face plane
  for (const s of [-1, 1]) { const e = mesh(sph(.07, 14), skin, s * .305, -.01, -.01, head); e.scale.set(.45, 1, .8); }
  // eyes: glossy black ovals with a glint
  const pupils = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .095, .03, FZ); head.add(g);
    const e = mesh(sph(.021, 18), black, 0, 0, 0, g); e.scale.set(1, 1.3, .42); e.userData.noOutline = true;
    const gl = mesh(sph(.0055, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), .007, .012, .009, g, false); gl.userData.noOutline = true;
    pupils.push(g); }
  // brows: thick rounded bars
  const brows = [];
  for (const s of [-1, 1]) { const b = mesh(new RoundedBoxGeometry(.12, .046, .034, 2, .016), browM, s * .098, .095, FZ + .005, head); b.userData.side = s; b.userData.olPx = 2.2; brows.push(b); }
  // cheeks
  for (const s of [-1, 1]) { const c = mesh(new THREE.CircleGeometry(.05, 18), new THREE.MeshBasicMaterial({ color: 0xf08a80, transparent: true, opacity: .45, depthWrite: false }), s * .19, -.075, FZ + .004, head, false); c.scale.y = .7; c.visible = false; }
  // nose, mustache, mouth
  const nose = mesh(sph(.036, 16), M(0xdca386, { roughness: .5 }), 0, -.025, FZ + .03, head); nose.scale.set(1, .9, .75);
  for (const s of [-1, 1]) { const m = mesh(new THREE.CapsuleGeometry(.03, .072, 8, 14), white, s * .055, -.08, FZ + .012, head); m.rotation.z = Math.PI / 2 + s * .22; m.scale.z = .6; m.userData.olPx = 2.2; }
  const mouth = mesh(new RoundedBoxGeometry(.06, .012, .01, 2, .005), M(0x3a1616), 0, -.16, FZ + .002, head); mouth.userData.noOutline = true;
  // grey stubble dots on the jaw
  { const st = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 170; i++) { const x = rnd(i + 70) * w, y = rnd(i + 71) * h, cx = (x - w / 2) / (w / 2), cy = y / h; if (cy < .25 + Math.abs(cx) * .1 || (Math.abs(cx) < .5 && cy < .55)) continue; g.fillStyle = 'rgba(110,105,100,.75)'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } });
    const sm = mesh(new THREE.PlaneGeometry(.46, .23), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }), 0, -.15, FZ + .003, head, false); sm.userData.noOutline = true; }
  // pencil behind the right ear (series signature)
  { const pen = new THREE.Group(); pen.position.set(.33, .05, .02); pen.rotation.set(0, 0, -1.05); head.add(pen);
    mesh(cyl(.016, .016, .2, 6), M(0xf2b51a, { roughness: .5 }), 0, 0, 0, pen); mesh(new THREE.ConeGeometry(.016, .045, 6), M(0xe8c99a, { roughness: .7 }), 0, .122, 0, pen);
    mesh(new THREE.ConeGeometry(.006, .016, 6), M(0x222222), 0, .148, 0, pen); mesh(cyl(.017, .017, .03, 8), M(0xbfbfbf, { metalness: .6, roughness: .3 }), 0, -.11, 0, pen); mesh(cyl(.016, .016, .025, 8), M(0xe07a8a), 0, -.135, 0, pen); }
  // hair tufts under the cap
  for (const s of [-1, 1]) { const h = mesh(sph(.08, 12), white, s * .27, .15, -.06, head); h.scale.set(.55, .8, 1.1); }
  // glasses: thick round black frames
  if (!o.noGlasses) {
    const rim = M(0x111114, { roughness: .25, metalness: .2 });
    for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.055, .009, 10, 32), rim, s * .095, .035, FZ + .03, head); r.userData.noOutline = true;
      const a = mesh(box(.012, .012, .27), rim, s * .29, .05, -.1 + .16, head); a.userData.noOutline = true; a.position.z = .14; a.rotation.y = s * .06; }
    const br = mesh(box(.06, .012, .012), rim, 0, .05, FZ + .03, head); br.userData.noOutline = true;
  }
  // flat cap
  const cap = new THREE.Group(); cap.position.set(0, .27, -.01); cap.rotation.x = -.1; head.add(cap);
  const crown = mesh(sph(.36, 28), capM, 0, .0, -.01, cap); crown.scale.set(1.0, .4, 1.05);
  mesh(cyl(.335, .335, .09, 32), capM, 0, -.03, 0, cap);
  const brim = mesh(cyl(.24, .24, .028, 28, 1, false, 0, Math.PI), capM, 0, -.065, .25, cap); brim.rotation.y = -Math.PI / 2; brim.scale.set(1, 1, .62);
  mesh(sph(.028, 8), capM, 0, .14, 0, cap);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  addOutline(root, 3.0);
  return { root, hips, torso, head, neck, arms, legs, pupils, whites: [], brows, mouth, cap, scarfTail: tail };
}

// pose: values in radians; sit 0..1; brow -1 worried .. +1 angry; mouth: 0 line, 1 open "o"
export function pose(P, o = {}) {
  const sit = o.sit || 0;
  P.hips.position.y = .98 - sit * .02;
  for (const L of P.legs) { const ph = L === P.legs[0] ? 0 : Math.PI; L.hp.rotation.set(-sit * 1.5 + (o.step ? Math.sin(o.step + ph) * .45 : 0), 0, 0); L.kn.rotation.set(sit * 1.45 + (o.step ? Math.max(0, Math.sin(o.step + ph)) * .5 : 0), 0, 0); }
  P.torso.rotation.set(o.lean || 0, o.twist || 0, 0);
  const a = o.arms || [[0, .15, -.25], [0, .15, -.25]];
  P.arms.forEach((A, i) => { const v = a[i]; A.sh.rotation.set(v[0], 0, A.s * v[1]); A.el.rotation.set(v[2], 0, 0); });
  const h = o.head || [0, 0, 0]; P.neck.rotation.set(h[1], h[0], h[2]);
  const bl = o.blink ? .12 : 1; P.pupils.forEach(p => p.scale.y = bl);
  const bw = o.brow ?? .4; P.brows.forEach(b => { b.rotation.z = -b.userData.side * bw * .32; b.position.y = .095 + (bw < 0 ? -bw * .012 : -bw * .01); });
  const mo = o.mouth || 0; P.mouth.scale.set(1 - mo * .45, 1 + mo * 3.2, 1);
  P.scarfTail.rotation.x = o.wind ? -.6 - Math.sin(o.wind * 9) * .25 : 0;
}
export const blinkAt = t => (t % 3.7) < .12;
