// Somali Air Force aircraft and helicopters (Ciidanka Cirka Soomaaliyeed).
import * as THREE from 'three';
import { mkCanvas, canvasTex } from './world.js';
import { extrudePlan, taper, hingedPanel, addCockpit } from './aircraft.js';
import { Kit, M4, mats, lathe, rod, wheelTo, blurDisc, lamp as glowLamp, antenna } from './airframe.js';

const SOM_BLUE = '#4189dd', D = THREE.DoubleSide;
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.382 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
let _round, _flag;
function roundelTex() { if (_round) return _round; const c = mkCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = SOM_BLUE; x.beginPath(); x.arc(128, 128, 114, 0, 7); x.fill();
  x.fillStyle = '#ffffff'; star(x, 128, 134, 78); return (_round = canvasTex(c)); }
function flagTex() { if (_flag) return _flag; const c = mkCanvas(300, 200), x = c.getContext('2d'); x.fillStyle = SOM_BLUE; x.fillRect(0, 0, 300, 200); x.fillStyle = '#fff'; star(x, 150, 106, 62); return (_flag = canvasTex(c)); }
function textTex(t, col, font = '800 64px Inter, Arial, sans-serif', w = 1024, h = 128) { const c = mkCanvas(w, h), x = c.getContext('2d'); x.fillStyle = col; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 4); return canvasTex(c); }
function camoTex(cols) { const c = mkCanvas(512, 512), x = c.getContext('2d'); x.fillStyle = cols[0]; x.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { x.fillStyle = cols[1 + (i % (cols.length - 1))]; x.beginPath(); const cx = r() * 512, cy = r() * 512, rad = 30 + r() * 60; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, rr = rad * (0.6 + r() * 0.6); x.lineTo(cx + Math.cos(a) * rr * 1.6, cy + Math.sin(a) * rr); } x.fill(); }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function decal(parent, tex, w, h, x, y, z, ry, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); parent.add(m); return m; }
function sides(parent, tex, w, h, xAbs, y, z) { decal(parent, tex, w, h, xAbs, y, z, Math.PI / 2); decal(parent, tex, w, h, -xAbs, y, z, -Math.PI / 2); }
function lampF(grp) { return (c, x, y, z, r = 0.14) => { return glowLamp(grp, c, x, y, z, Math.min(.06, r * .5), 7); const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); grp.add(m); return m; }; }
function wheel(r, w, mat) { return new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2), mat); }
function landingLight(grp, P, lamp, z, y) {
  const sl = new THREE.SpotLight('#fff4e0', 0, 700, 0.34, 0.55, 0); sl.position.set(0, y, z); const tgt = new THREE.Object3D(); tgt.position.set(0, y - 14, z - 150); grp.add(tgt); sl.target = tgt; grp.add(sl); P.landLight = sl;
  P.landGlow = [lamp('#fffbe8', -0.6, y, z, 0.16), lamp('#fffbe8', 0.6, y, z, 0.16)];
}
function finish(grp, P, type, eye, door, ck) {
  addCockpit(grp, P, eye.y - 0.95, eye.z + 15.45);
  P.cockpit.scale.x = ck || 1; if (ck && ck < 0.8) P.yokes.forEach(y => { y.visible = false; });
  P.eye = eye; P.door = door; P.type = type; P.mil = true; grp.userData.P = P;
  grp.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  return grp;
}

// ---------- C-130 type transport ----------
export function buildC130(opts = {}) {
  const P = { flaps: [], spoilers: [], ailerons: [], fans: [], mains: [], beacons: [], strobes: [] }, grp = new THREE.Group(), lamp = lampF(grp);
  const grey = new THREE.MeshPhongMaterial({ color: '#848d92', specular: '#333', shininess: 25, side: D }), dark = new THREE.MeshPhongMaterial({ color: '#5b6368', shininess: 20, side: D });
  const blk = new THREE.MeshPhongMaterial({ color: '#202428', shininess: 30, side: D }), glass = new THREE.MeshPhongMaterial({ color: '#142231', specular: '#9ab', shininess: 120 }), tyre = new THREE.MeshLambertMaterial({ color: '#1b1d20' }), metal = new THREE.MeshPhongMaterial({ color: '#9aa3ad', shininess: 80 });
  P.fusMat = grey; const R = 2.1, cy = -0.2;
  const f = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 15, 40, 1, true).rotateX(Math.PI / 2), grey); f.position.set(0, cy, -1.5); grp.add(f);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), grey); nose.scale.set(R, R, 4.6); nose.position.set(0, cy, -9); grp.add(nose);
  const rad = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), blk); rad.scale.set(0.95, 1.05, 1.1); rad.position.set(0, cy - 0.35, -13.4); grp.add(rad);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.5), glass); w.position.set(s * (0.55 + i * 0.55), cy + 1.3 - i * 0.12, -11.4 + i * 0.45); w.rotation.set(-0.5, s * (0.35 + i * 0.35), 0); grp.add(w); }
  const tpts = []; for (let j = 0; j <= 12; j++) { const t = 11 * j / 12, k = t / 11; tpts.push(new THREE.Vector2(Math.max(0.35, R * (1 - 0.82 * Math.pow(k, 1.1))), t)); }
  const tg = new THREE.LatheGeometry(tpts, 32); tg.rotateX(Math.PI / 2); tg.translate(0, cy, 6);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const k = (tp.getZ(i) - 6) / 11; tp.setY(i, tp.getY(i) + 2.0 * Math.pow(k, 1.2)); } tg.computeVertexNormals(); grp.add(new THREE.Mesh(tg, grey));
  const rp = new THREE.Group(); rp.position.set(0, cy - R + 0.25, 6.6); const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 5.6), dark); ramp.position.z = 2.8; rp.add(ramp);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshBasicMaterial({ color: '#2b2f33', side: D })); inner.position.set(0, cy - R + 1.5, 6.55); grp.add(inner);
  rp.rotation.x = -0.42; rp.userData.closed = -0.42; rp.userData.open = Math.asin((3.35 + cy - R + 0.25) / 5.6); grp.add(rp); P.ramp = rp;
  P.tdoor = new THREE.Vector3(0, -3.35, 6.6 + 5.4); P.tin = new THREE.Vector3(0, -3.35 + 0.9, 2);
  // sponsons & wing box
  for (const s of [-1, 1]) { const sp = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 5.2, 6, 14).rotateX(Math.PI / 2), grey); sp.position.set(s * 1.95, cy - 1.4, 1.0); grp.add(sp); }
  const wb = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8), grey); wb.scale.set(1.4, 0.6, 4.4); wb.position.set(0, cy + 2.0, -1); grp.add(wb);
  for (const side of [1, -1]) {
    const wg = new THREE.Group(); wg.position.set(0, cy + 2.3, -1); if (side < 0) wg.scale.x = -1; wg.rotation.z = side * -0.015;
    const w = taper(extrudePlan([[0.3, -2.6], [20, -1.3], [20, 1.0], [0.3, 2.4]], 0.6), 20, 0.5); w.translate(0, 0.3, 0); wg.add(new THREE.Mesh(w, grey));
    const fl = hingedPanel(1.8, 1.8, 12, 0.85, 0.9, 0.08, dark); wg.add(fl.pivot); P.flaps.push(fl.hinge);
    const ai = hingedPanel(12.4, 0.8, 19.6, 0.55, 0.6, 0.06, dark); wg.add(ai.pivot); P.ailerons.push({ h: ai.hinge, side });
    decal(wg, roundelTex(), 2.6, 2.6, 15, 0.32, 0, 0, -Math.PI / 2);
    grp.add(wg);
    for (const ex of [5.3, 10.3]) {
      const eg = new THREE.Group(); eg.position.set(side * ex, cy + 1.75, -3.2);
      const prof = [[0.25, 0], [0.62, 0.5], [0.78, 1.6], [0.7, 4.2], [0.35, 5.6]].map(([r, t]) => new THREE.Vector2(r, t));
      const nac = new THREE.LatheGeometry(prof, 20); nac.rotateX(Math.PI / 2); nac.translate(0, 0, -0.6); eg.add(new THREE.Mesh(nac, grey));
      const spin = new THREE.Group(); spin.position.z = -0.8;
      spin.add(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 14).rotateX(-Math.PI / 2), grey).translateZ(-0.2));
      for (let b = 0; b < 4; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.05, 0.05), blk); bl.geometry.translate(0, 1.1, 0); bl.rotation.z = b * Math.PI / 2; bl.rotation.y = 0.25; spin.add(bl);
        const tc = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.06), new THREE.MeshBasicMaterial({ color: '#f2c230' })); tc.position.y = 2.05; bl.add(tc); }
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 28), new THREE.MeshBasicMaterial({ color: '#222', transparent: true, opacity: 0, depthWrite: false, side: D })); spin.add(disc); spin.userData.disc = disc;
      eg.add(spin); P.fans.push(spin); grp.add(eg);
    }
  }
  P.propMul = 4;
  // tail: tall fin + stabilizer
  const fsh = new THREE.Shape([[10.4, 1.4], [14.2, 9.4], [16.4, 9.4], [17.0, 1.4]].map(([a, b]) => new THREE.Vector2(a, b)));
  const fgm = new THREE.ExtrudeGeometry(fsh, { depth: 0.36, bevelEnabled: false }); fgm.translate(0, 0, -0.18); fgm.rotateY(-Math.PI / 2); const fin = new THREE.Mesh(fgm, grey); fin.position.y = cy; grp.add(fin);
  for (const s of [1, -1]) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshLambertMaterial({ map: flagTex(), side: D })); fl.rotation.y = s * Math.PI / 2; fl.position.set(s * 0.2, cy + 6.6, 14.6); grp.add(fl); }
  for (const side of [1, -1]) { const hg = new THREE.Group(); hg.position.set(0, cy + 1.7, 0); if (side < 0) hg.scale.x = -1;
    const h = taper(extrudePlan([[0.2, 13.0], [7.6, 14.6], [7.6, 16.2], [0.2, 16.6]], 0.3), 7.6, 0.4); h.translate(0, 0.15, 0); hg.add(new THREE.Mesh(h, grey)); grp.add(hg); }
  sides(grp, roundelTex(), 1.9, 1.9, R + 0.03, cy + 0.3, 4.2);
  sides(grp, textTex('SOMALI AIR FORCE', '#1d2630'), 7.5, 0.95, R + 0.03, cy + 1.0, -4.5);
  sides(grp, textTex('CIIDANKA CIRKA SOOMAALIYEED', '#1d2630', '700 52px Inter, Arial, sans-serif'), 7.5, 0.75, R + 0.03, cy + 0.15, -4.5);
  sides(grp, textTex('1301', '#1d2630', '800 90px Inter, Arial, sans-serif', 512, 128), 2.4, 0.6, 0.22, cy + 3.3, 14.4);
  // gear (contact 3.35 below origin, mains 1.8 aft)
  for (const side of [1, -1]) { const g = new THREE.Group(); g.position.set(side * 1.95, cy - 2.2, 1.8);
    for (const zo of [-0.9, 0.9]) { const wh = wheel(0.55, 0.45, tyre); wh.position.set(0, 0, zo); g.add(wh); }
    g.userData.side = side; grp.add(g); P.mains.push(g); }
  P.mains.forEach(g => g.children.forEach(w => { w.position.y = -3.35 - g.position.y + 0.55; }));
  const ngp = new THREE.Group(); ngp.position.set(0, cy - 1.8, -9.8); const nst = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), metal); nst.position.y = -0.5; ngp.add(nst);
  const nw = new THREE.Group(); nw.position.y = -3.35 - ngp.position.y + 0.42; ngp.add(nw); for (const o of [-0.22, 0.22]) { const wh = wheel(0.42, 0.25, tyre); wh.position.x = o; nw.add(wh); }
  grp.add(ngp); P.nose = ngp; P.noseWheel = nw;
  lamp('#ff2a2a', -20.1, cy + 2.4, -1); lamp('#22ff55', 20.1, cy + 2.4, -1); lamp('#ffffff', 0, cy + 9.5, 16.4, 0.1);
  if (opts.landingLight) landingLight(grp, P, lamp, -12, cy - 1.2);
  P.beacons = [lamp('#ff2020', 0, cy + R + 0.1, 3, 0.18), lamp('#ff2020', 0, cy - R - 0.05, 2, 0.18)];
  P.strobes = [lamp('#ffffff', -20.1, cy + 2.4, -0.4, 0.18), lamp('#ffffff', 20.1, cy + 2.4, -0.4, 0.18)];
  return finish(grp, P, 'c130', new THREE.Vector3(-0.55, cy + 1.25, -11.2), new THREE.Vector3(-2.6, 0, -7.6));
}

// ---------- MiG-21 type jet ----------
export function buildJet(opts = {}) {
  const P = { flaps: [], spoilers: [], ailerons: [], fans: [], mains: [], beacons: [], strobes: [] }, grp = new THREE.Group(), lamp = lampF(grp);
  const body = new THREE.Group(); const cy = -1.55; body.position.y = cy; grp.add(body);
  const skin = new THREE.MeshPhongMaterial({ color: '#a8b3bc', specular: '#666', shininess: 60, side: D }), dark = new THREE.MeshPhongMaterial({ color: '#59626a', shininess: 30, side: D });
  const glass = new THREE.MeshPhongMaterial({ color: '#9fb6c4', specular: '#ffffff', shininess: 160, transparent: true, opacity: 0.30, depthWrite: false }), tyre = new THREE.MeshLambertMaterial({ color: '#1b1d20' }), metal = new THREE.MeshPhongMaterial({ color: '#8b939b', shininess: 80 });
  P.fusMat = skin;
  const prof = [[0.46, 0], [0.62, 1.2], [0.78, 3.6], [0.82, 8.5], [0.74, 12.4], [0.56, 14.2]].map(([r, t]) => new THREE.Vector2(r, t));
  const fg = new THREE.LatheGeometry(prof, 28); fg.rotateX(Math.PI / 2); fg.translate(0, 0, -7.4); body.add(new THREE.Mesh(fg, skin));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.4, 16).rotateX(-Math.PI / 2), dark); cone.position.z = -7.9; body.add(cone);
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6).rotateX(Math.PI / 2), metal); probe.position.set(0, 0.5, -7.9); body.add(probe);
  const can = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass); can.scale.set(0.5, 0.45, 1.5); can.position.set(0, 0.62, -3.6); body.add(can);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 7.5), skin); spine.position.set(0, 0.62, 1.2); body.add(spine);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.9, 20, 1, true).rotateX(Math.PI / 2), dark); noz.position.z = 7.2; body.add(noz);
  const ab = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.2, 16, 1, true).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })); ab.position.z = 9.2; ab.visible = false; body.add(ab); P.ab = ab;
  for (const side of [1, -1]) {
    const wg = new THREE.Group(); wg.position.set(0, -0.15, 0); if (side < 0) wg.scale.x = -1;
    const w = taper(extrudePlan([[0.6, -1.6], [3.6, 3.2], [3.6, 3.9], [0.6, 4.4]], 0.18), 3.6, 0.5); w.translate(0, 0.09, 0); wg.add(new THREE.Mesh(w, skin));
    const fl = hingedPanel(0.8, 4.2, 2.4, 4.2, 0.45, 0.05, dark); wg.add(fl.pivot); P.flaps.push(fl.hinge);
    const ai = hingedPanel(2.5, 3.9, 3.5, 3.9, 0.4, 0.05, dark); wg.add(ai.pivot); P.ailerons.push({ h: ai.hinge, side });
    decal(wg, roundelTex(), 1.1, 1.1, 2.3, 0.1, 2.4, 0, -Math.PI / 2);
    body.add(wg);
    const hg = new THREE.Group(); hg.position.set(0, 0.05, 0); if (side < 0) hg.scale.x = -1;
    hg.add(new THREE.Mesh(taper(extrudePlan([[0.4, 5.4], [2.1, 6.8], [2.1, 7.2], [0.4, 7.3]], 0.1), 2.1, 0.4), skin)); body.add(hg);
  }
  const fsh = new THREE.Shape([[3.4, 0.6], [6.4, 3.4], [7.3, 3.4], [7.5, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)));
  const fgm = new THREE.ExtrudeGeometry(fsh, { depth: 0.14, bevelEnabled: false }); fgm.translate(0, 0, -0.07); fgm.rotateY(-Math.PI / 2); body.add(new THREE.Mesh(fgm, skin));
  for (const s of [1, -1]) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshLambertMaterial({ map: flagTex(), side: D })); fl.rotation.y = s * Math.PI / 2; fl.position.set(s * 0.08, 2.2, 6.3); body.add(fl); }
  sides(body, roundelTex(), 0.95, 0.95, 0.84, 0.05, 3.6);
  sides(body, textTex('21', '#1d2630', '800 100px Inter, Arial, sans-serif', 256, 128), 0.9, 0.45, 0.8, 0.05, -5.2);
  // gear
  for (const side of [1, -1]) { const g = new THREE.Group(); g.position.set(side * 1.3, cy - 0.2, 1.8); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), metal); st.position.y = -0.6; g.add(st);
    const wh = wheel(0.36, 0.22, tyre); wh.position.y = -3.35 - g.position.y + 0.36; g.add(wh); g.userData.side = side; grp.add(g); P.mains.push(g); }
  const ngp = new THREE.Group(); ngp.position.set(0, cy - 0.55, -4.4); const nst = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), metal); nst.position.y = -0.55; ngp.add(nst);
  const nw = new THREE.Group(); nw.position.y = -3.35 - ngp.position.y + 0.28; nw.add(wheel(0.28, 0.16, tyre)); ngp.add(nw); grp.add(ngp); P.nose = ngp; P.noseWheel = nw;
  lamp('#ff2a2a', -3.7, cy - 0.1, 3.6, 0.09); lamp('#22ff55', 3.7, cy - 0.1, 3.6, 0.09);
  if (opts.landingLight) landingLight(grp, P, lamp, -3, cy - 0.7);
  P.beacons = [lamp('#ff2020', 0, cy + 3.45, 6.9, 0.1)]; P.strobes = [lamp('#ffffff', -3.7, cy - 0.1, 3.9, 0.09), lamp('#ffffff', 3.7, cy - 0.1, 3.9, 0.09)];
  return finish(grp, P, 'mig', new THREE.Vector3(0, cy + 0.85, -3.7), new THREE.Vector3(-1.8, 0, -3.5), 0.45);
}

// ---------- helicopters ----------
const HK = {
  mi17:  { R: 1.3, Lc: 8.6, boom: 9.6, rotor: 10.6, blades: 5, tr: 1.9, trB: 3, gearH: 0.85, wheels: true, cols: ['#6b7449', '#b8a274', '#4b5338'], text: 'XOOGGA DALKA', num: 'SNA-17', eye: 0.55, win: 5, round: true, tanks: true },
  uh:    { R: 1.05, Lc: 6.4, boom: 8.0, rotor: 8.2, blades: 4, tr: 1.5, trB: 4, gearH: 0.7, wheels: 'bh', cols: ['#62674b'], text: 'SOMALI AIR FORCE', num: 'SAF-60', eye: 0.45, win: 2, flat: true },
  scout: { R: 0.85, Lc: 3.9, boom: 5.6, rotor: 5.4, blades: 3, tr: 0.9, trB: 2, gearH: 0.6, wheels: false, cols: ['#454c54'], text: 'SOMALI AIR FORCE', num: 'SAF-350', eye: 0.4, win: 1, gloss: true },
};
// lofted fuselages: [z, half width, y bottom, y top, squareness], metres, rotor mast at z = 0
const HL = {
  uh: { z0: -5.1, z1: 10.2, eye: [.48, 1.86, -3.02], body: [[-4.95, .05, 1.02, 1.12, 2], [-4.80, .34, .86, 1.32, 2.1], [-4.4, .68, .70, 1.56, 2.4], [-3.9, .92, .58, 1.76, 2.7], [-3.4, 1.05, .52, 2.10, 3], [-2.9, 1.12, .48, 2.44, 3.3], [-2.3, 1.17, .46, 2.55, 3.8], [-1, 1.18, .46, 2.58, 4], [1.9, 1.18, .46, 2.58, 4], [2.7, 1.05, .60, 2.54, 3.2], [3.6, .74, .95, 2.42, 2.7], [5.2, .52, 1.20, 2.26, 2.4], [7.6, .36, 1.42, 2.10, 2.3], [9.4, .22, 1.62, 2.06, 2.2]],
    top: [[-2.5, .18, 2.40, 2.56, 2], [-1.9, .62, 2.35, 2.86, 2.4], [-1.0, .80, 2.35, 3.06, 2.8], [.8, .80, 2.35, 3.10, 2.8], [2.2, .62, 2.30, 2.92, 2.4], [3.6, .28, 2.20, 2.56, 2.2], [4.6, .10, 2.15, 2.34, 2]], eng: [.98, 2.74, -.9, 1.7, .34], glass: [[[-4.12, 1.72], [-3.05, 2.38], [-2.95, 2.36], [-2.95, 1.55], [-3.95, 1.55]], [[-2.80, 1.55], [-2.80, 2.32], [-1.85, 2.38], [-1.85, 1.50]], [[-4.30, 1.10], [-3.70, 1.20], [-3.70, .82], [-4.20, .86]]], win: [[-1.05, 1.62, .72, .62], [-.20, 1.62, .72, .62], [1.25, 1.66, .5, .5]], door: [-.35, .56, 1.75, 1.88], fin: [[8.5, 1.9], [9.9, 4.25], [10.7, 4.25], [10.1, 1.8]], stab: [9.3, 1.78, 2.15, 1.05], trp: [.42, 4.0, 10.2], cone: [9.9] },
  mi17: { z0: -6.2, z1: 11.9, eye: [.56, 2.16, -4.72], body: [[-6.0, .06, 1.42, 1.56, 2], [-5.86, .46, 1.12, 1.90, 2], [-5.5, .84, .92, 2.36, 2.1], [-5.0, 1.08, .80, 2.70, 2.3], [-4.3, 1.21, .74, 2.94, 2.5], [-3.5, 1.25, .72, 3.00, 2.6], [0, 1.25, .72, 3.00, 2.6], [2.4, 1.25, .72, 3.00, 2.6], [3.4, 1.12, 1.02, 3.00, 2.5], [4.4, .82, 1.62, 2.98, 2.3], [5.4, .60, 2.00, 2.96, 2.2], [8.4, .40, 2.32, 2.98, 2.1], [11.2, .24, 2.62, 3.04, 2]],
    top: [[-4.0, .75, 2.85, 3.02, 2.4], [-3.75, .95, 2.80, 3.72, 2.6], [-2.4, .98, 2.80, 3.86, 2.8], [1.2, .92, 2.80, 3.92, 2.8], [2.8, .70, 2.80, 3.70, 2.5], [4.2, .30, 2.80, 3.20, 2.2]], glass: [[[-5.95, 1.55], [-5.5, 2.34], [-4.85, 2.72], [-4.75, 2.70], [-4.75, 1.72], [-5.9, 1.42]], [[-4.60, 1.72], [-4.60, 2.62], [-3.85, 2.62], [-3.85, 1.72]], [[-5.7, 1.28], [-4.95, 1.42], [-4.95, 1.02], [-5.4, 1.0]]], round: [[-2.75, 2.2], [-1.85, 2.2], [-.95, 2.2], [-.05, 2.2], [.85, 2.2], [1.75, 2.2]], door: [-3.35, 1.0, .95, 1.75], fin: [[10.3, 2.8], [11.5, 4.7], [12.2, 4.7], [11.9, 2.6]], stab: [9.4, 2.62, 1.35, .75], trp: [-.42, 4.35, 11.75], intake: 1 },
  scout: { z0: -3.9, z1: 7.7, eye: [.36, 1.64, -1.72], body: [[-3.72, .04, 1.02, 1.10, 2], [-3.6, .26, .88, 1.24, 2], [-3.2, .58, .70, 1.44, 2.2], [-2.7, .80, .60, 1.72, 2.4], [-2.2, .91, .55, 2.06, 2.6], [-1.6, .97, .52, 2.36, 2.8], [-.8, .98, .51, 2.46, 3], [.2, .96, .53, 2.46, 2.9], [.9, .84, .66, 2.40, 2.6], [1.6, .56, 1.04, 2.24, 2.4], [2.3, .32, 1.48, 2.10, 2.2], [3.2, .23, 1.62, 2.04, 2.1], [7.0, .12, 1.80, 2.02, 2]],
    top: [[-1.3, .16, 2.38, 2.46, 2], [-.8, .46, 2.32, 2.78, 2.4], [.2, .50, 2.30, 2.94, 2.6], [1.2, .40, 2.20, 2.84, 2.4], [2.0, .20, 2.05, 2.52, 2.2]], glass: [[[-3.05, 1.40], [-1.78, 2.34], [-1.68, 2.32], [-1.68, 1.36], [-2.9, 1.28]], [[-1.55, 1.34], [-1.55, 2.30], [-.62, 2.36], [-.62, 1.34]], [[-3.35, 1.18], [-2.35, 1.20], [-2.45, .78], [-3.1, .82]], [[-1.5, 1.22], [-.70, 1.22], [-.70, .86], [-1.42, .90]]], win: [[-.10, 1.86, .52, .84]], door: [-1.62, .60, 1.05, 1.76], fin: [[6.1, 1.9], [6.9, 3.15], [7.4, 3.15], [7.2, 1.85]], fin2: [[6.4, 1.9], [6.9, .95], [7.25, .95], [7.2, 1.9]], stab: [5.3, 1.86, 1.25, .42], trp: [.26, 1.92, 7.05] },
};
// the VIP helicopter: a longer, smoother cabin with wide windows, no weapons, no military marks
HK.vip = { R: 1.0, Lc: 4.9, boom: 6.8, rotor: 6.4, blades: 5, tr: .95, trB: 7, gearH: .62, wheels: false, cols: ['#f3f2ee'], text: 'GORGOR VIP', num: 'VIP', eye: .4, win: 2, gloss: true, vip: ['#141b2e', '#c9a24a'] };
{ const kz = 1.24, kx = 1.16, ky = 1.06, q = HL.scout, S = L => L.map(a => [a[0] * kz, a[1] * kx, a[2] * ky, a[3] * ky, a[4]]), pt = L => L.map(p => [p[0] * kz, p[1] * ky]); HL.vip = { ...q, z0: q.z0 * kz, z1: q.z1 * kz, eye: [.42, 1.74, -2.16], body: S(q.body), top: S(q.top), glass: q.glass.map(pt), win: [[-.62, 1.52, .86, .74], [.36, 1.52, .72, .72]], door: [-.80, .62, 1.10, 1.78], fin: pt(q.fin), fin2: pt(q.fin2), stab: [6.5, 1.97, 1.45, .5], trp: [.30, 2.04, 8.74] }; }
function loft(sec, z0, z1, n = 40) { const V = [], U = [], I = []; for (const [z, w, y0, y1, e] of sec) { const cy = (y0 + y1) / 2, h = (y1 - y0) / 2; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 2 / e, y = cy + h * Math.sign(s) * Math.abs(s) ** k; V.push(w * Math.sign(c) * Math.abs(c) ** k, y, z); U.push((z - z0) / (z1 - z0), y / 4); } }
  for (let j = 0; j < sec.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < sec.length; j++) { const a = j * (n + 1), b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return g; }
function heliSkin(kind, H, K) {
  const W = 2048, h = 512, c = mkCanvas(W, h), x = c.getContext('2d'), gc = mkCanvas(1024, 256), gx = gc.getContext('2d'), X = z => (z - H.z0) / (H.z1 - H.z0) * W, Y = y => h - y / 4 * h, S = W / (H.z1 - H.z0); let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  x.fillStyle = K.cols[0]; x.fillRect(0, 0, W, h);
  if (K.vip) { const L = d => { x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 60; i++) { const z = H.z0 + (H.z1 - H.z0) * i / 60, u = i / 60; x.lineTo(X(z), Y(1.12 + d + .10 * Math.sin(u * 5) + .95 * Math.max(0, u - .38) ** .9 * 1.35)); } x.lineTo(W, h); x.closePath(); x.fill(); }; x.fillStyle = K.vip[1]; L(.10); x.fillStyle = K.cols[0]; L(.07); x.fillStyle = K.vip[1]; L(.045); x.fillStyle = K.vip[0]; L(0); }
  if (K.cols.length > 1) for (let i = 0; i < 46; i++) { x.fillStyle = K.cols[1 + i % (K.cols.length - 1)]; const cx = r() * W, cy = r() * h, rad = 26 + r() * 62; x.beginPath(); for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.283, q = rad * (.6 + r() * .55); x.lineTo(cx + Math.cos(a) * q * 1.6, cy + Math.sin(a) * q); } x.closePath(); x.fill(); }
  for (let i = 0; i < (K.vip ? 200 : 1500); i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,245,220,.030)'; x.fillRect(r() * W, r() * h, 6 + r() * 46, 2 + r() * 9); }
  x.strokeStyle = 'rgba(0,0,0,.30)'; x.lineWidth = 1.3; for (let z = H.z0 + .6; z < H.z1; z += .78) { x.beginPath(); x.moveTo(X(z), 0); x.lineTo(X(z), h); x.stroke(); } for (const y of [.95, 1.45, 2.0, 2.5, 3.0]) { x.beginPath(); x.moveTo(0, Y(y)); x.lineTo(W, Y(y)); x.stroke(); }
  x.fillStyle = 'rgba(0,0,0,.22)'; for (let z = H.z0 + .6; z < H.z1; z += .78) for (let y = .5; y < 3.2; y += .09) x.fillRect(X(z) + 4, Y(y), 1.6, 1.6);
  const rr = (z, y, w, d, q) => { x.beginPath(); x.roundRect(X(z), Y(y + d), w * S, d / 4 * h, q); };
  if (H.door) { const [z, y, w, d] = H.door; x.strokeStyle = 'rgba(0,0,0,.62)'; x.lineWidth = 3; rr(z, y, w, d, 10); x.stroke(); x.fillStyle = 'rgba(0,0,0,.10)'; x.fill(); x.fillStyle = '#c9a72e'; x.fillRect(X(z) + 8, Y(y + d * .5), 14, 4); }
  const dark = () => { const g = x.createLinearGradient(0, Y(3), 0, Y(1)); g.addColorStop(0, '#3d5261'); g.addColorStop(.5, '#141d25'); g.addColorStop(1, '#0c1116'); return g; };
  for (const [z, y, w, d] of H.win || []) { x.fillStyle = dark(); rr(z, y, w, d, 9); x.fill(); x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 4; x.stroke(); }
  for (const [z, y] of H.round || []) { x.fillStyle = dark(); x.beginPath(); x.ellipse(X(z), Y(y), .23 * S, .23 / 4 * h, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(20,20,16,.85)'; x.lineWidth = 5; x.stroke(); }
  gx.scale(.5, .5); for (const p of H.glass) { const P = (k, q) => { k.beginPath(); p.forEach(([z, y], i) => i ? k.lineTo(X(z), Y(y)) : k.moveTo(X(z), Y(y))); k.closePath(); k.lineJoin = 'round'; }; P(x); x.strokeStyle = 'rgba(18,20,20,.95)'; x.lineWidth = 12; x.stroke(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over'; P(gx); gx.fillStyle = 'rgba(92,120,138,.36)'; gx.fill(); }
  const bc = mkCanvas(1024, 256), bx = bc.getContext('2d'); bx.fillStyle = '#808080'; bx.fillRect(0, 0, 1024, 256); bx.scale(.5, .5); bx.strokeStyle = '#4e4e4e'; bx.lineWidth = 2.4; for (let z = H.z0 + .6; z < H.z1; z += .78) { bx.beginPath(); bx.moveTo(X(z), 0); bx.lineTo(X(z), h); bx.stroke(); } for (const y of [.95, 1.45, 2.0, 2.5, 3.0]) { bx.beginPath(); bx.moveTo(0, Y(y)); bx.lineTo(W, Y(y)); bx.stroke(); } bx.fillStyle = '#a8a8a8'; for (let z = H.z0 + .6; z < H.z1; z += .78) for (let y = .5; y < 3.9; y += .075) { bx.fillRect(X(z) + 5, Y(y), 2.2, 2.2); bx.fillRect(X(z) - 7, Y(y), 2.2, 2.2); }
  const t = canvasTex(c); t.anisotropy = 8; const bt = canvasTex(bc, false); bt.anisotropy = 4; return { map: t, bump: bt, glass: canvasTex(gc) };
}
export function buildHeli(kind, opts = {}) {
  const K = HK[kind], k2 = kind === 'vip' ? 'scout' : kind, P = { flaps: [], spoilers: [], ailerons: [], fans: [], mains: [], beacons: [], strobes: [], heli: true }, grp = new THREE.Group(), lamp = lampF(grp);
  const b = new THREE.Group(); b.position.y = -3.35; grp.add(b);
  const camo = K.cols.length > 1 ? camoTex(K.cols) : null; if (camo) camo.repeat.set(2, 1);
  const skin = new THREE.MeshPhongMaterial({ color: camo ? '#ffffff' : K.cols[0], map: camo, specular: K.gloss ? '#aab' : '#222', shininess: K.gloss ? 110 : 18, side: D }), plain = new THREE.MeshPhongMaterial({ color: K.cols[K.cols.length - 1], shininess: 18, side: D });
  const dark = new THREE.MeshPhongMaterial({ color: '#2a2e31', shininess: 30, side: D }), glass = new THREE.MeshPhongMaterial({ color: '#6d8ea3', specular: '#ffffff', shininess: 160, transparent: true, opacity: 0.38, depthWrite: false }), metal = new THREE.MeshPhongMaterial({ color: '#7d858c', shininess: 70 });
  P.fusMat = skin;
  const cyc = K.gearH + K.R * 1.05, R = K.R, Lc = K.Lc;
  // fuselage from real cross-sections, cut-out cockpit glazing, seats inside
  const H = HL[kind], tx = heliSkin(kind, H, K), skinS = new THREE.MeshStandardMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 1.2, roughness: K.gloss ? .22 : .62, metalness: K.gloss ? .35 : .08, side: D, alphaTest: .5 }), M = mats(opts.q === 'low'), kit = new Kit(b, M), glassS = new THREE.MeshStandardMaterial({ map: tx.glass, transparent: true, depthWrite: false, roughness: .05, metalness: .55 });
  const bg = loft(H.body, H.z0, H.z1), hull = new THREE.Mesh(bg, skinS), pane = new THREE.Mesh(bg, glassS); pane.scale.set(1.002, 1.001, 1); pane.castShadow = false; pane.renderOrder = 3; b.add(hull, pane); P.hide = [hull, pane];
  const topM = new THREE.MeshStandardMaterial({ color: K.cols[K.cols.length > 1 ? 2 : 0], roughness: K.gloss ? .24 : .72, metalness: .1, side: D }); { const tm = new THREE.Mesh(loft(H.top, H.z0, H.z1, 28), skinS); b.add(tm); P.hide.push(tm); }
  const bz0 = 2.6, bl = H.trp[2] - bz0, tz = H.trp[2];
  if (H.eng) for (const s of [-1, 1]) { const [ex, ey, e0, e1, er] = H.eng; const nac = new THREE.Mesh(new THREE.CapsuleGeometry(er, e1 - e0 - .3, 6, 16).rotateX(Math.PI / 2), topM); nac.position.set(s * ex, ey, (e0 + e1) / 2); b.add(nac); const it = new THREE.Mesh(new THREE.CylinderGeometry(er * .78, er * .86, .16, 16).rotateX(Math.PI / 2), dark); it.position.set(s * ex, ey, e0 - .08); b.add(it); const xh = new THREE.Mesh(new THREE.CylinderGeometry(er * .66, er * .8, .55, 14, 1, true).rotateX(Math.PI / 2), dark); xh.position.set(s * (ex + .06), ey + .02, e1 + .18); xh.rotation.y = s * .3; b.add(xh); }
  if (H.intake) for (const s of [-1, 1]) { const it = new THREE.Mesh(new THREE.SphereGeometry(.38, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), topM); it.position.set(s * .50, 3.36, -3.98); b.add(it); const rg = new THREE.Mesh(new THREE.TorusGeometry(.40, .05, 8, 20), dark); rg.position.set(s * .50, 3.36, -3.92); b.add(rg); const xh = new THREE.Mesh(new THREE.CylinderGeometry(.26, .30, .5, 14, 1, true).rotateZ(Math.PI / 2), dark); xh.position.set(s * 1.05, 3.40, -.2); b.add(xh); }
  if (k2 === 'scout') { const xh = new THREE.Mesh(new THREE.CylinderGeometry(.17, .20, .55, 14, 1, true).rotateX(Math.PI / 2), dark); xh.position.set(.0, 2.50, 2.1); xh.rotation.x = -.25; b.add(xh); }
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.46, .75, .12), dark); st.position.set(s * H.eye[0], H.eye[1] - .52, H.eye[2] + .34); b.add(st); P.hide.push(st); }
  const fl0 = new THREE.Mesh(new THREE.BoxGeometry(1.5, .05, 2.2), dark); fl0.position.set(0, H.eye[1] - 1.12, H.eye[2]); b.add(fl0); P.hide.push(fl0);
  for (const F of [H.fin, H.fin2]) if (F) { const fg = new THREE.ExtrudeGeometry(new THREE.Shape(F.map(([z, y]) => new THREE.Vector2(z, y))), { depth: .13, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }); fg.translate(0, 0, -.065); fg.rotateY(-Math.PI / 2); b.add(new THREE.Mesh(fg, topM)); }
  { const [z, y, sp, ch] = H.stab, s = new THREE.Mesh(new THREE.BoxGeometry(sp * 2, .07, ch), topM); s.position.set(0, y, z); b.add(s); }
  const tr = new THREE.Group(); tr.position.set(...H.trp);
  for (let i = 0; i < K.trB; i++) { const bb = new THREE.Mesh(new THREE.BoxGeometry(0.035, K.tr * .86, 0.17, 1, 3, 1), dark); bb.geometry.translate(0, K.tr * .43, 0); bb.rotation.x = i * Math.PI * 2 / K.trB; tr.add(bb); const tp = new THREE.Mesh(new THREE.BoxGeometry(0.036, K.tr * .14, 0.17), new THREE.MeshLambertMaterial({ color: '#c9402f' })); tp.geometry.translate(0, K.tr * .93, 0); bb.add(tp); }
  const tdisc = blurDisc(K.tr, K.trB, '#c9402f'); tdisc.geometry.rotateY(Math.PI / 2); tr.add(tdisc); tr.userData.disc = tdisc;
  b.add(tr); P.tailRotor = tr;
  // main rotor
  const mastY = H.top[3][3] + .62;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 10), metal); mast.position.set(0, mastY - 0.4, 0); b.add(mast);
  const rot = new THREE.Group(); rot.position.set(0, mastY, 0);
  rot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), metal));
  const chord = K.rotor * 0.05; for (let i = 0; i < K.blades; i++) { const a = i * Math.PI * 2 / K.blades, arm = new THREE.Mesh(new THREE.BoxGeometry(K.rotor * .13, .12, .16).translate(K.rotor * .065, 0, 0), metal); arm.rotation.y = a; rot.add(arm); } rot.add(new THREE.Mesh(new THREE.CylinderGeometry(.22, .34, .16, 14).translate(0, .18, 0), dark));
  { const RK = new Kit(rot, M), R0 = K.rotor, tw = (t, c) => { const g = new THREE.BoxGeometry(1, 1, 1, 10, 1, 4), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const e = q.getX(k) + .5, u = q.getZ(k), r = R0 * (t + (c - t) * e), z = u * chord, f = r / R0, th = .055 * (1 - f * .5) * Math.sqrt(Math.max(0, 1 - (u * 2) ** 2 * .97)), a = .16 - .12 * f, y = q.getY(k) * th * 2; q.setXYZ(k, r, y * Math.cos(a) - z * Math.sin(a) * .6 - f * f * R0 * .032 + .02, z * Math.cos(a) + (f > .95 ? (f - .95) * R0 * .5 * (kind === 'uh' ? 1 : 0) : 0)); } g.computeVertexNormals(); return g; };
    for (let i = 0; i < K.blades; i++) { const a = i * Math.PI * 2 / K.blades; RK.add('mech', tw(.13, .945), M4(0, 0, 0, 0, a, 0), '#25292c'); RK.add('mech', tw(.945, 1), M4(0, 0, 0, 0, a, 0), kind === 'mi17' ? '#c9b23a' : '#3a3f43'); RK.add('chrome', rod([.30, .05, .13], [R0 * .10, .05, .10], .022, 6), M4(0, 0, 0, 0, a, 0), '#c5cbd0'); RK.add('mech', rod([.24, -.42, .17], [R0 * .075, .02, .17], .018, 6), M4(0, 0, 0, 0, a, 0), '#aab1b6'); RK.add('mech', lathe([[.10, -.10], [.13, -.05], [.13, .05], [.10, .10]], 14), M4(R0 * .055 * Math.cos(a), .02, -R0 * .055 * Math.sin(a), Math.PI / 2), '#5b6368'); }
    RK.add('mech', lathe([[.30, -.05], [.36, 0], [.30, .05]], 22), M4(0, -.36, 0, Math.PI / 2), '#8a9196'); RK.done(); }
  const disc = blurDisc(K.rotor, K.blades, null); disc.geometry.rotateX(-Math.PI / 2); rot.add(disc); rot.userData.disc = disc;
  b.add(rot); P.rotor = rot;
  // gear
  if (K.wheels === 'bh') {
    for (const s of [-1, 1]) { const x = s * (R + .55), z = -Lc * .28; kit.add('mech', rod([s * (R - .1), K.gearH + .25, z + .35], [x, .42, z], .075, 10), null, '#5b6048'); kit.add('chrome', rod([s * (R - .05), K.gearH + 1.05, z], [x - s * .04, .55, z], .045, 10), null, '#dfe4e7'); wheelTo(kit, x + s * .16, .40, z, .40, .26, '#7d858b'); }
    kit.add('mech', rod([0, 1.0, 5.4], [0, .30, 6.2], .06, 10), null, '#5b6048'); kit.add('chrome', rod([0, 1.35, 6.2], [0, .34, 6.2], .035, 8), null, '#dfe4e7'); wheelTo(kit, 0, .24, 6.2, .24, .16, '#7d858b');
  } else if (K.wheels) {
    for (const s of [-1, 1]) { const x = s * (R + .75); kit.add('mech', rod([s * (R - .1), K.gearH + .05, .5], [x, .46, .9], .06, 10), null, '#7c8468'); kit.add('mech', rod([s * (R - .1), K.gearH + .05, 1.3], [x, .46, .9], .06, 10), null, '#7c8468'); kit.add('chrome', rod([s * (R - .02), K.gearH + 1.15, .9], [x - s * .03, .55, .9], .05, 10), null, '#dfe4e7'); wheelTo(kit, x + s * .14, .43, .9, .43, .27, '#8f979c'); }
    const nz = -Lc / 2 + 1.2; kit.add('chrome', rod([0, K.gearH + .1, nz], [0, .34, nz], .055, 10), null, '#dfe4e7'); kit.add('mech', rod([0, K.gearH + .05, nz + .6], [0, .45, nz], .035, 8), null, '#7c8468'); for (const o of [-.16, .16]) wheelTo(kit, o, .30, nz, .30, .17, '#8f979c');
  } else {
    for (const s of [-1, 1]) { const x = s * R * 1.12; kit.add('mech', rod([x, .06, -Lc * .42], [x, .06, Lc * .46], .045, 12), null, '#6d757b'); kit.add('mech', rod([x, .06, -Lc * .42], [x, .20, -Lc * .50], .045, 12), null, '#6d757b'); kit.add('mech', rod([x, .20, -Lc * .50], [x, .42, -Lc * .54], .045, 12), null, '#6d757b'); for (const zz of [-Lc * .20, Lc * .22]) { kit.add('mech', rod([x, .08, zz], [x * .93, K.gearH * .72, zz], .038, 10), null, '#6d757b'); kit.add('mech', rod([x * .93, K.gearH * .72, zz], [s * R * .55, K.gearH + .02, zz], .038, 10), null, '#6d757b'); } kit.add('mech', new THREE.BoxGeometry(.18, .03, .7), M4(x * .98, .34, -Lc * .20), '#3a3f43'); }
  }
  { const Bt = z => { for (let i = 1; i < H.body.length; i++) if (z <= H.body[i][0]) { const p = H.body[i - 1], q = H.body[i], t = (z - p[0]) / (q[0] - p[0]); return p[3] + (q[3] - p[3]) * t; } return 2; }, az = H.trp[2] * .62; antenna(kit, 0, Bt(az) - .02, az, .30, 1, '#3a3f43'); for (const s of [-1, 1]) { kit.add('mech', rod([s * .55, H.eye[1] + .55, H.eye[2] - .95], [s * .15, H.eye[1] + .10, H.eye[2] - 1.28], .012, 5), null, '#121416'); } } kit.done();
  P.nose = new THREE.Group(); P.noseWheel = new THREE.Group(); grp.add(P.nose); P.nose.add(P.noseWheel);
  if (K.tanks) for (const s of [-1, 1]) { const tk = new THREE.Mesh(new THREE.CapsuleGeometry(.42, 2.6, 8, 16).rotateX(Math.PI / 2), topM); tk.position.set(s * 1.52, 1.35, .5); b.add(tk); }
  P.tdoor = new THREE.Vector3(-(R * 1.15 + 0.6), -3.35, -Lc * 0.02); P.tin = new THREE.Vector3(0, -3.35 + K.gearH + 0.3, -Lc * 0.02);
  P.rope = new THREE.Vector3(-(R * 1.15 + 0.15), -3.35 + cyc + R * 0.6, -Lc * 0.02);
  // markings
  const bw = H.body, at = z => { for (let i = 1; i < bw.length; i++) if (z <= bw[i][0]) { const t = (z - bw[i - 1][0]) / (bw[i][0] - bw[i - 1][0]), q = k => bw[i - 1][k] + (bw[i][k] - bw[i - 1][k]) * t; return [q(1), (q(2) + q(3)) / 2, q(3) - q(2)]; } return [.2, 2, .4]; };
  const tzq = { uh: 5.4, mi17: 6.9, scout: 4.6 }[k2], q1 = at(tzq); sides(b, textTex(K.text, K.vip ? '#f3f2ee' : '#0d1216'), { uh: 2.9, mi17: 3.2, scout: 1.9 }[k2], { uh: .34, mi17: .38, scout: .20 }[k2], q1[0] + .03, q1[1], tzq);
  const rz = { uh: 3.05, mi17: 3.0, scout: .55 }[k2], q2 = at(rz); if (!K.vip) sides(b, roundelTex(), { uh: .8, mi17: .9, scout: .5 }[kind], { uh: .8, mi17: .9, scout: .5 }[kind], q2[0] + .03, q2[1] + (kind === 'scout' ? -.5 : 0), rz);
  for (const s of [1, -1]) { const f0 = H.fin, cz = (f0[0][0] + f0[1][0] + f0[2][0] + f0[3][0]) / 4 + .1, cy2 = (f0[0][1] + f0[1][1]) / 2 + .2, fw = { uh: .72, mi17: .78, scout: .36 }[k2], fl = new THREE.Mesh(new THREE.PlaneGeometry(fw, fw * .66), new THREE.MeshLambertMaterial({ map: flagTex(), side: D })); fl.rotation.y = s * Math.PI / 2; fl.position.set(s * .115, cy2, cz); b.add(fl); }
  const lampB = lampF(b);
  P.beacons = [lampB('#ff2020', 0, H.top[4][3] + .05, H.top[4][0], 0.1), lampB('#ff2020', 0, at(0)[1] - at(0)[2] / 2 - .03, 0, 0.12)];
  P.strobes = [lampB('#ffffff', 0, H.fin[1][1] + .08, H.fin[2][0], 0.08)];
  { const nz = kind === 'uh' ? 1.4 : kind === 'mi17' ? 1.6 : .4, n = at(nz); lampB('#ff2a2a', -n[0] - .03, n[1], nz, 0.08); lampB('#22ff55', n[0] + .03, n[1], nz, 0.08); }
  if (opts.landingLight) landingLight(grp, P, lamp, -Lc / 2 + 0.6, -3.35 + K.gearH + 0.2);
  P.rotorR = K.rotor;
  return finish(grp, P, kind, new THREE.Vector3(H.eye[0], -3.35 + H.eye[1], H.eye[2]), new THREE.Vector3(-(R + 0.9), 0, -0.3), 0.55);
}

// ---------- F-16 type fighter ----------
export function buildF16(opts = {}) {
  const P = { flaps: [], spoilers: [], ailerons: [], fans: [], mains: [], beacons: [], strobes: [] }, grp = new THREE.Group(), lamp = lampF(grp);
  const body = new THREE.Group(), cy = -1.45; body.position.y = cy; grp.add(body);
  const skin = new THREE.MeshPhongMaterial({ color: '#8c959c', specular: '#777', shininess: 55, side: D }), dark = new THREE.MeshPhongMaterial({ color: '#5a6167', shininess: 40, side: D });
  const glass = new THREE.MeshPhongMaterial({ color: '#c2a86a', specular: '#ffe9a8', shininess: 160, transparent: true, opacity: 0.32, depthWrite: false }), tyre = new THREE.MeshLambertMaterial({ color: '#1b1d20' }), metal = new THREE.MeshPhongMaterial({ color: '#8b939b', shininess: 80 });
  P.fusMat = skin;
  const prof = [[0.02, 0], [0.32, 1.1], [0.58, 2.7], [0.78, 4.6], [0.86, 7.2], [0.86, 11.2], [0.68, 14.0], [0.56, 15.1]].map(([r, t]) => new THREE.Vector2(r, t));
  const fg = new THREE.LatheGeometry(prof, 28); fg.rotateX(Math.PI / 2); fg.translate(0, 0, -7.6); const fus = new THREE.Mesh(fg, skin); fus.scale.set(1, 0.92, 1); body.add(fus);
  const rad = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(0, 3), 20).rotateX(Math.PI / 2).translate(0, 0, -7.6), dark); rad.scale.set(1.01, 0.93, 1); body.add(rad);
  const can = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass); can.scale.set(0.46, 0.55, 1.9); can.position.set(0, 0.6, -3.9); body.add(can);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 6.5), skin); spine.position.set(0, 0.55, 0.8); body.add(spine);
  const intake = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 4.2, 6, 14).rotateX(Math.PI / 2), skin); intake.scale.set(1.15, 0.75, 1); intake.position.set(0, -0.72, -0.2); body.add(intake);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 8, 18), dark); lip.scale.set(1.15, 0.75, 1); lip.position.set(0, -0.72, -2.55); body.add(lip);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.47, 18), new THREE.MeshBasicMaterial({ color: '#0c0d0f' })); hole.scale.set(1.15, 0.75, 1); hole.rotation.y = Math.PI; hole.position.set(0, -0.72, -2.5); body.add(hole);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.2, 16, 1, true).rotateX(Math.PI / 2), dark); noz.position.z = 8.0; body.add(noz);
  const ab = new THREE.Mesh(new THREE.ConeGeometry(0.46, 3.6, 16, 1, true).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); ab.position.z = 10.3; ab.visible = false; body.add(ab); P.ab = ab;
  for (const side of [1, -1]) {
    const wg = new THREE.Group(); wg.position.set(0, -0.05, 0); if (side < 0) wg.scale.x = -1;
    const w = taper(extrudePlan([[0.4, -4.6], [0.85, -1.4], [4.75, 2.1], [4.75, 3.0], [0.7, 3.8]], 0.16), 4.75, 0.5); w.translate(0, 0.08, 0); wg.add(new THREE.Mesh(w, skin));
    const fl = hingedPanel(0.9, 3.75, 3.2, 3.1, 0.45, 0.05, dark); wg.add(fl.pivot); P.flaps.push(fl.hinge);
    const ai = hingedPanel(3.3, 3.05, 4.6, 2.95, 0.4, 0.05, dark); wg.add(ai.pivot); P.ailerons.push({ h: ai.hinge, side });
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6).rotateX(Math.PI / 2), metal); rail.position.set(4.8, 0, 2.0); wg.add(rail);
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 3.4, 6, 12).rotateX(Math.PI / 2), skin); tank.position.set(2.3, -0.75, 1.0); wg.add(tank);
    const py = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 1.6), skin); py.position.set(2.3, -0.3, 1.2); wg.add(py);
    decal(wg, roundelTex(), 1.0, 1.0, 3.3, 0.09, 2.2, 0, -Math.PI / 2);
    body.add(wg);
    const hg = new THREE.Group(); hg.position.set(0, 0.0, 0); if (side < 0) hg.scale.x = -1; hg.rotation.z = side * 0.1;
    hg.add(new THREE.Mesh(taper(extrudePlan([[0.6, 5.4], [3.1, 7.3], [3.1, 8.0], [0.6, 8.1]], 0.1), 3.1, 0.4), skin)); body.add(hg);
    const vf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 1.4), skin); vf.position.set(side * 0.55, -0.8, 6.2); vf.rotation.z = side * 0.4; body.add(vf);
  }
  const fsh = new THREE.Shape([[3.6, 0.6], [6.6, 4.2], [7.7, 4.2], [7.9, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)));
  const fgm = new THREE.ExtrudeGeometry(fsh, { depth: 0.13, bevelEnabled: false }); fgm.translate(0, 0, -0.065); fgm.rotateY(-Math.PI / 2); body.add(new THREE.Mesh(fgm, skin));
  for (const s of [1, -1]) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.85), new THREE.MeshLambertMaterial({ map: flagTex(), side: D })); fl.rotation.y = s * Math.PI / 2; fl.position.set(s * 0.08, 3.1, 6.9); body.add(fl);
    const code = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshLambertMaterial({ map: textTex('SO 16', '#1d2630', '800 90px Inter, Arial, sans-serif', 512, 128), transparent: true, depthWrite: false, side: D })); code.rotation.y = s * Math.PI / 2; code.position.set(s * 0.08, 1.9, 6.6); body.add(code); }
  sides(body, roundelTex(), 0.85, 0.85, 0.62, -0.7, 0.6);
  sides(body, textTex('CIIDANKA CIRKA', '#1d2630', '800 70px Inter, Arial, sans-serif'), 2.2, 0.28, 0.8, 0.1, -1.6);
  for (const side of [1, -1]) { const g = new THREE.Group(); g.position.set(side * 1.15, cy - 0.5, 1.8); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 8), metal); st.position.y = -0.5; g.add(st);
    const wh = wheel(0.38, 0.22, tyre); wh.position.y = -3.35 - g.position.y + 0.38; g.add(wh); g.userData.side = side; grp.add(g); P.mains.push(g); }
  const ngp = new THREE.Group(); ngp.position.set(0, cy - 1.0, -2.6); const nst = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8), metal); nst.position.y = -0.4; ngp.add(nst);
  const nw = new THREE.Group(); nw.position.y = -3.35 - ngp.position.y + 0.28; nw.add(wheel(0.28, 0.16, tyre)); ngp.add(nw); grp.add(ngp); P.nose = ngp; P.noseWheel = nw;
  lamp('#ff2a2a', -4.85, cy - 0.05, 2.4, 0.08); lamp('#22ff55', 4.85, cy - 0.05, 2.4, 0.08);
  if (opts.landingLight) landingLight(grp, P, lamp, -2.4, cy - 1.0);
  P.beacons = [lamp('#ff2020', 0, cy + 4.25, 7.5, 0.1)]; P.strobes = [lamp('#ffffff', -4.85, cy - 0.05, 2.7, 0.08), lamp('#ffffff', 4.85, cy - 0.05, 2.7, 0.08)];
  return finish(grp, P, 'f16', new THREE.Vector3(0, cy + 0.95, -4.3), new THREE.Vector3(-1.8, 0, -3.8), 0.45);
}

// ---------- C-17 type strategic transport ----------
export function buildC17(opts = {}) {
  const P = { flaps: [], spoilers: [], ailerons: [], fans: [], mains: [], beacons: [], strobes: [] }, grp = new THREE.Group(), lamp = lampF(grp);
  const grey = new THREE.MeshPhongMaterial({ color: '#7d868c', specular: '#333', shininess: 25, side: D }), dark = new THREE.MeshPhongMaterial({ color: '#555c61', shininess: 20, side: D });
  const glass = new THREE.MeshPhongMaterial({ color: '#142231', specular: '#9ab', shininess: 120 }), tyre = new THREE.MeshLambertMaterial({ color: '#1b1d20' }), metal = new THREE.MeshPhongMaterial({ color: '#9aa3ad', shininess: 80 }), blk = new THREE.MeshBasicMaterial({ color: '#0d0f11' });
  P.fusMat = grey; const R = 3.3, cy = 0.75;
  const f = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 24, 40, 1, true).rotateX(Math.PI / 2), grey); f.position.set(0, cy, -2); grp.add(f);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), grey); nose.scale.set(R, R, 7); nose.position.set(0, cy, -14); grp.add(nose);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), glass); w.position.set(s * (0.6 + i * 0.75), cy + 2.15 - i * 0.2, -18.6 + i * 0.6); w.rotation.set(-0.55, s * (0.3 + i * 0.35), 0); grp.add(w); }
  const tpts = []; for (let j = 0; j <= 14; j++) { const t = 15 * j / 14, k = t / 15; tpts.push(new THREE.Vector2(Math.max(0.6, R * (1 - 0.78 * Math.pow(k, 1.15))), t)); }
  const tg = new THREE.LatheGeometry(tpts, 32); tg.rotateX(Math.PI / 2); tg.translate(0, cy, 10);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const k = (tp.getZ(i) - 10) / 15; tp.setY(i, tp.getY(i) + 2.6 * Math.pow(k, 1.1)); } tg.computeVertexNormals(); grp.add(new THREE.Mesh(tg, grey));
  // cargo ramp (opens to the ground)
  const rp = new THREE.Group(); rp.position.set(0, cy - R + 0.35, 10.6); const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 7.2), dark); ramp.position.z = 3.6; rp.add(ramp);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ color: '#2b2f33', side: D })); inner.position.set(0, cy - R + 2.1, 10.55); grp.add(inner);
  rp.rotation.x = -0.42; rp.userData.closed = -0.42; rp.userData.open = Math.asin((3.35 + cy - R + 0.35) / 7.2); grp.add(rp); P.ramp = rp;
  P.tdoor = new THREE.Vector3(0, -3.35, 10.6 + 7.2); P.tin = new THREE.Vector3(0, -3.35 + 0.6, 4);
  for (const s of [-1, 1]) { const sp = new THREE.Mesh(new THREE.CapsuleGeometry(1.2, 9, 6, 14).rotateX(Math.PI / 2), grey); sp.position.set(s * 2.9, cy - 2.2, 1.5); grp.add(sp); }
  const wb = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8), grey); wb.scale.set(2.4, 0.9, 7); wb.position.set(0, cy + 3.0, 0); grp.add(wb);
  const zle = x => -5.5 + (x - 0.8) / 24.2 * 10;
  for (const side of [1, -1]) {
    const wg = new THREE.Group(); wg.position.set(0, cy + 3.4, -0.5); if (side < 0) wg.scale.x = -1; wg.rotation.z = side * 0.06;
    const w = taper(extrudePlan([[0.8, -5.5], [25, 4.5], [25.3, 7.2], [0.8, 5.0]], 0.9), 25, 0.6); w.translate(0, 0.45, 0); wg.add(new THREE.Mesh(w, grey));
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 2.2), grey); wl.position.set(25.2, 1.2, 6.0); wl.rotation.z = -0.15; wg.add(wl);
    const fl = hingedPanel(2.5, 5.0, 16, 6.2, 1.4, 0.1, dark); wg.add(fl.pivot); P.flaps.push(fl.hinge);
    const ai = hingedPanel(17, 6.3, 24.5, 6.9, 0.9, 0.08, dark); wg.add(ai.pivot); P.ailerons.push({ h: ai.hinge, side });
    decal(wg, roundelTex(), 3.6, 3.6, 19, 0.47, 4.6, 0, -Math.PI / 2);
    grp.add(wg);
    for (const ex of [9, 16]) {
      const eg = new THREE.Group(); eg.position.set(side * ex, cy + 1.2 + (ex - 9) * 0.06 * 1, -0.5 + zle(ex) - 2.2);
      const prof = [[1.25, 0], [1.38, 0.6], [1.3, 3.6], [0.9, 6.0], [0.55, 6.6]].map(([r, t]) => new THREE.Vector2(r, t));
      const nac = new THREE.LatheGeometry(prof, 24); nac.rotateX(Math.PI / 2); eg.add(new THREE.Mesh(nac, grey));
      const lipm = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.1, 8, 24), metal); eg.add(lipm);
      const fan = new THREE.Group(); fan.position.z = 0.5; const fd = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), blk); fd.rotation.y = Math.PI; fan.add(fd);
      for (let b = 0; b < 10; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.04), metal); bl.geometry.translate(0, 0.6, 0); bl.rotation.z = b * Math.PI / 5; bl.rotation.y = 0.4; fan.add(bl); }
      fan.add(new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 14).rotateX(-Math.PI / 2), metal));
      eg.add(fan); P.fans.push(fan);
      const py = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.6, 4), grey); py.position.set(0, 1.4, 3.2); eg.add(py);
      grp.add(eg);
    }
  }
  P.propMul = 1;
  const fsh = new THREE.Shape([[15.5, 2.0], [21.5, 12.5], [25.2, 12.5], [25.8, 2.0]].map(([a, b]) => new THREE.Vector2(a, b)));
  const fgm = new THREE.ExtrudeGeometry(fsh, { depth: 0.5, bevelEnabled: false }); fgm.translate(0, 0, -0.25); fgm.rotateY(-Math.PI / 2); const fin = new THREE.Mesh(fgm, grey); fin.position.y = cy; grp.add(fin);
  for (const side of [1, -1]) { const hg = new THREE.Group(); hg.position.set(0, cy + 12.4, 0); if (side < 0) hg.scale.x = -1; hg.add(new THREE.Mesh(taper(extrudePlan([[0.2, 20.5], [9.5, 24.2], [9.5, 25.8], [0.2, 26.0]], 0.4), 9.5, 0.4), grey)); grp.add(hg); }
  for (const s of [1, -1]) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), new THREE.MeshLambertMaterial({ map: flagTex(), side: D })); fl.rotation.y = s * Math.PI / 2; fl.position.set(s * 0.27, cy + 9.2, 22.4); grp.add(fl); }
  sides(grp, textTex('SOMALI AIR FORCE', '#1d2630'), 12, 1.5, R + 0.03, cy + 1.6, -8);
  sides(grp, textTex('1701', '#1d2630', '800 100px Inter, Arial, sans-serif', 512, 128), 3, 0.8, R + 0.03, cy + 0.2, -10);
  sides(grp, roundelTex(), 2.2, 2.2, R + 0.03, cy + 0.6, 6);
  for (const side of [1, -1]) { const g = new THREE.Group(); g.position.set(side * 2.9, cy - 2.8, 1.8);
    for (const zo of [-2.4, 0, 2.4]) for (const xo of [-0.35, 0.35]) { const wh = wheel(0.65, 0.45, tyre); wh.position.set(xo * side + side * 0.2, -3.35 - g.position.y + 0.65, zo); g.add(wh); }
    g.userData.side = side; grp.add(g); P.mains.push(g); }
  const ngp = new THREE.Group(); ngp.position.set(0, cy - 2.6, -16); const nst = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8), metal); nst.position.y = -0.5; ngp.add(nst);
  const nw = new THREE.Group(); nw.position.y = -3.35 - ngp.position.y + 0.55; ngp.add(nw); for (const o of [-0.3, 0.3]) { const wh = wheel(0.55, 0.35, tyre); wh.position.x = o; nw.add(wh); }
  grp.add(ngp); P.nose = ngp; P.noseWheel = nw;
  lamp('#ff2a2a', -25.4, cy + 3.8, 6, 0.2); lamp('#22ff55', 25.4, cy + 3.8, 6, 0.2); lamp('#ffffff', 0, cy + 13, 26, 0.12);
  if (opts.landingLight) landingLight(grp, P, lamp, -18, cy - 2.5);
  P.beacons = [lamp('#ff2020', 0, cy + R + 0.2, 2, 0.22), lamp('#ff2020', 0, cy - R - 0.05, -4, 0.22)];
  P.strobes = [lamp('#ffffff', -25.4, cy + 3.8, 6.6, 0.2), lamp('#ffffff', 25.4, cy + 3.8, 6.6, 0.2)];
  return finish(grp, P, 'c17', new THREE.Vector3(-0.6, cy + 1.8, -18.4), new THREE.Vector3(-3.8, 0, -12));
}

// ---------- soldiers ----------
const CAMO = [['#8f7f58', '#6d6446', '#5b6140'], ['#5d6340', '#4d5235', '#6b6a4a']];
export function buildSoldier(v = 0) {
  const c = CAMO[v % 2], g = new THREE.Group(), m = col => new THREE.MeshLambertMaterial({ color: col }), uni = m(c[0]), dk = m(c[1]), hm = m(c[2]), skin = m('#5a3f2c'), boot = m('#2b2620');
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(s * 0.12, 0.92, 0); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.86, 0.2), uni); leg.position.y = -0.43; lp.add(leg);
    const bt = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.3), boot); bt.position.set(0, -0.86, -0.04); lp.add(bt); g.add(lp); legs.push(lp);
    const ap = new THREE.Group(); ap.position.set(s * 0.3, 1.48, 0); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.15), uni); arm.position.y = -0.3; ap.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), skin); hand.position.y = -0.63; ap.add(hand); g.add(ap); arms.push(ap);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.3), uni); torso.position.y = 1.22; g.add(torso);
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.34), dk); vest.position.y = 1.26; g.add(vest);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.22), dk); pack.position.set(0, 1.25, 0.27); g.add(pack);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), skin); head.position.y = 1.7; g.add(head);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hm); helm.position.y = 1.72; g.add(helm);
  g.userData = { legs, arms };
  return g;
}
function mergedParts(parts) {
  const geos = []; const col = new THREE.Color();
  for (const [geo, color, x, y, z] of parts) { const g = geo.toNonIndexed(); g.translate(x, y, z); const n = g.attributes.position.count, cc = new Float32Array(n * 3); col.set(color); for (let i = 0; i < n; i++) cc.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.deleteAttribute('uv'); geos.push(g); }
  let tot = 0; for (const g of geos) tot += g.attributes.position.count;
  const pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), cl = new Float32Array(tot * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); cl.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(cl, 3)); return out;
}
// one-mesh soldier for crowds (instanced)
export function soldierGeometry(v = 0) {
  const c = CAMO[v % 2], B = (a, b, cc) => new THREE.BoxGeometry(a, b, cc);
  return mergedParts([[B(0.18, 0.86, 0.2), c[0], -0.12, 0.49, 0], [B(0.18, 0.86, 0.2), c[0], 0.12, 0.49, 0], [B(0.19, 0.14, 0.3), '#2b2620', -0.12, 0.07, -0.04], [B(0.19, 0.14, 0.3), '#2b2620', 0.12, 0.07, -0.04],
    [B(0.48, 0.62, 0.3), c[0], 0, 1.22, 0], [B(0.5, 0.42, 0.34), c[1], 0, 1.26, 0], [B(0.4, 0.5, 0.22), c[1], 0, 1.25, 0.27], [B(0.13, 0.62, 0.15), c[0], -0.3, 1.18, 0], [B(0.13, 0.62, 0.15), c[0], 0.3, 1.18, 0],
    [new THREE.SphereGeometry(0.13, 8, 6), '#5a3f2c', 0, 1.7, 0], [new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), c[2], 0, 1.72, 0]]);
}
export function crewGeometry() { // ground crew in hi-vis vests
  const B = (a, b, cc) => new THREE.BoxGeometry(a, b, cc);
  return mergedParts([[B(0.18, 0.86, 0.2), '#4d5235', -0.12, 0.49, 0], [B(0.18, 0.86, 0.2), '#4d5235', 0.12, 0.49, 0], [B(0.48, 0.62, 0.3), '#4d5235', 0, 1.22, 0], [B(0.5, 0.42, 0.33), '#e8e23a', 0, 1.26, 0],
    [B(0.13, 0.62, 0.15), '#4d5235', -0.3, 1.18, 0], [B(0.13, 0.62, 0.15), '#4d5235', 0.3, 1.18, 0], [new THREE.SphereGeometry(0.13, 8, 6), '#5a3f2c', 0, 1.7, 0], [B(0.36, 0.1, 0.36), '#e2e2e2', 0, 1.86, 0]]);
}
export function mrapGeometry() {
  const B = (a, b, cc) => new THREE.BoxGeometry(a, b, cc), W = () => new THREE.CylinderGeometry(0.62, 0.62, 0.45, 14).rotateZ(Math.PI / 2), tan = '#b49b6c';
  return mergedParts([[B(2.5, 1.6, 6.4), tan, 0, 1.9, 0], [B(2.4, 1.2, 2.4), tan, 0, 3.3, -1.6], [B(2.42, 0.55, 2.0), '#2b3640', 0, 3.4, -1.6], [B(2.3, 0.6, 0.2), '#2b3640', 0, 3.35, -2.82], [B(2.6, 0.3, 6.6), '#8d7a52', 0, 1.15, 0],
    [W(), '#1b1d20', -1.25, 0.62, -2.2], [W(), '#1b1d20', 1.25, 0.62, -2.2], [W(), '#1b1d20', -1.25, 0.62, 0.4], [W(), '#1b1d20', 1.25, 0.62, 0.4], [W(), '#1b1d20', -1.25, 0.62, 2.2], [W(), '#1b1d20', 1.25, 0.62, 2.2]]);
}
export function truckGeometry() {
  const B = (a, b, cc) => new THREE.BoxGeometry(a, b, cc), W = () => new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12).rotateZ(Math.PI / 2), ol = '#59603f';
  return mergedParts([[B(2.4, 2.0, 2.2), ol, 0, 1.9, -3.0], [B(2.3, 0.7, 1.8), '#2b3640', 0, 2.4, -3.1], [B(2.5, 0.4, 8.2), '#3d4230', 0, 1.0, 0], [B(2.5, 2.4, 5.6), '#6b7050', 0, 2.5, 1.2],
    [W(), '#1b1d20', -1.2, 0.55, -3.0], [W(), '#1b1d20', 1.2, 0.55, -3.0], [W(), '#1b1d20', -1.2, 0.55, 1.2], [W(), '#1b1d20', 1.2, 0.55, 1.2], [W(), '#1b1d20', -1.2, 0.55, 2.6], [W(), '#1b1d20', 1.2, 0.55, 2.6]]);
}
