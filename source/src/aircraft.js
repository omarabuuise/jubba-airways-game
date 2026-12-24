// Twin-jet narrowbody in Jubba Airways livery: white body, light-blue cheatline, blue tail.
import * as THREE from 'three';
import { mkCanvas, canvasTex } from './world.js';
import { LOGO_WHITE } from './logo.js';

export const JUBBA_BLUE = '#2196f0', JUBBA_SKY = '#2aa6ea', JUBBA_NAVY = '#0b3d91';
const bellyHW = z => { const z0 = CYL0 + (CYL1 - CYL0) * 0.38; return z < z0 ? 0.035 : 0.035 + 0.30 * Math.pow(Math.min(1, (z - z0) / (CYL1 - z0)), 1.3); };
let R = 1.98, CYL0 = -12, CYL1 = 9; // fuselage barrel from z=-12 (front) to z=+9 (737); ATR sets its own
let FUS = { tz: -5.4, ts: 0.0125, win0: -10.2, win1: 7.6, reg: 7.9, NL: 6.8, doors: [[-10.9, -10.05], [7.7, 8.5], [0.45, 1.15]], skip: [[-9.6, -8.7], [0.3, 1.3]] };

// LIV: null = Jubba Airways; otherwise a plain visiting aircraft without any airline's name
let LIV = null;
function fuselageTex() {
  const W = 1024, H = 2048, c = mkCanvas(W, H), x = c.getContext('2d');
  const ec = mkCanvas(W / 2, H / 2), ex = ec.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, W / 2, H / 2); ex.fillStyle = '#ffd99a';
  const ppmA = W / (2 * Math.PI * R), ppmL = H / (CYL1 - CYL0);
  const Y = z => (z - CYL0) * ppmL;
  x.fillStyle = '#fbfcfd'; x.fillRect(0, 0, W, H);
  // blue belly sweeping up towards the tail
  for (let y = 0; y < H; y += 2) {
    const z = CYL0 + y / ppmL, hw = bellyHW(z);
    if (LIV) { if (LIV.sweep && z > 3) { const k = (z - 3) / 6; x.fillStyle = z % .9 < .35 ? '#f2f6fa' : LIV.sweep; x.fillRect((0.5 - .3 * k) * W, y, .6 * k * W, 2); } continue; }
    x.fillStyle = JUBBA_BLUE; x.fillRect((0.5 - hw) * W, y, hw * 2 * W, 2);
    x.fillStyle = JUBBA_NAVY; x.fillRect((0.5 - hw - 0.006) * W, y, 0.006 * W, 2); x.fillRect((0.5 + hw) * W, y, 0.006 * W, 2);
  }
  for (const side of [1, -1]) {
    const U = u => (side > 0 ? u : 1 - u) * W;
    // windows
    x.fillStyle = '#1c2938';
    for (let z = FUS.win0; z < FUS.win1; z += 0.53) {
      if (FUS.skip.some(([s0, s1]) => z > s0 && z < s1)) continue;
      const wy = Y(z), wu = U(0.205);
      x.beginPath(); x.roundRect(wu - 0.17 * ppmA, wy - 0.12 * ppmL, 0.34 * ppmA, 0.25 * ppmL, 9); x.fill();
      ex.fillRect((wu - 0.15 * ppmA) / 2, (wy - 0.1 * ppmL) / 2, 0.3 * ppmA / 2, 0.2 * ppmL / 2);
    }
    // doors
    x.strokeStyle = 'rgba(90,100,112,0.8)'; x.lineWidth = 3;
    for (const [z0, z1] of FUS.doors) {
      const u0 = U(0.168), u1 = U(0.262);
      x.beginPath(); x.roundRect(Math.min(u0, u1), Y(z0), Math.abs(u1 - u0) * (z0 > 0 && z0 < 2 ? 0.55 : 1), Y(z1) - Y(z0), 10); x.stroke();
    }
    // titles
    const cx = U(0.148), cy = Y(FUS.tz), s = FUS.ts;
    x.save();
    if (side > 0) x.setTransform(0, -ppmL * s, ppmA * s, 0, cx, cy); else x.setTransform(0, ppmL * s, -ppmA * s, 0, cx, cy);
    x.font = '800 100px Inter, "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = JUBBA_SKY; if (!LIV) x.fillText('JUBBA AIRWAYS', 0, 0);
    x.restore();
    // registration near tail
    x.save();
    const rx = U(0.215), ry = Y(FUS.reg);
    if (side > 0) x.setTransform(0, -ppmL * 0.0035, ppmA * 0.0035, 0, rx, ry); else x.setTransform(0, ppmL * 0.0035, -ppmA * 0.0035, 0, rx, ry);
    x.font = '700 100px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#56606b'; x.fillText(LIV ? LIV.reg : '5Y-JAB', 0, 0);
    x.restore();
  }
  return [canvasTex(c), canvasTex(ec)];
}
const noseR = t => R * Math.sqrt(Math.max(0, 1 - Math.pow(t / FUS.NL, 2.2)));
function noseTex(n) {
  const W = 512, H = 256, c = mkCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#fbfcfd'; x.fillRect(0, 0, W, H);
  const k = FUS.NL / 6.8, V = t => H * (1 - (t * k / FUS.NL)); // windows are placed in 737 nose units, scaled to this nose
  const g = x.createLinearGradient(0.33 * W, 0, 0.67 * W, 0);
  g.addColorStop(0, 'rgba(205,212,219,0)'); g.addColorStop(0.2, '#d3d9df'); g.addColorStop(0.8, '#d3d9df'); g.addColorStop(1, 'rgba(205,212,219,0)');
  x.fillStyle = g; x.fillRect(0.33 * W, V(4.6), 0.34 * W, H - V(4.6));
  if (!LIV) { x.fillStyle = JUBBA_BLUE; x.beginPath(); x.moveTo(0.465 * W, V(0)); x.lineTo(0.535 * W, V(0)); x.lineTo(0.505 * W, V(4.2)); x.lineTo(0.495 * W, V(4.2)); x.closePath(); x.fill(); }
  for (const s of [1, -1]) {
    const U = u => (s > 0 ? u : 1 - u) * W;
    // cockpit windows
    x.fillStyle = '#16212c';
    const quad = (a, b, cc, d) => { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...cc); x.lineTo(...d); x.closePath(); x.fill(); };
    quad([U(0.006), V(4.55)], [U(0.075), V(4.35)], [U(0.085), V(3.55)], [U(0.006), V(3.75)]);
    quad([U(0.088), V(4.32)], [U(0.15), V(3.98)], [U(0.16), V(3.35)], [U(0.097), V(3.53)]);
    quad([U(0.165), V(3.92)], [U(0.205), V(3.6)], [U(0.21), V(3.2)], [U(0.172), V(3.3)]);
  }
  return canvasTex(c);
}
function finLogoTex() {
  const t = new THREE.TextureLoader().load(LOGO_WHITE); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function extrudePlan(pts, depth) { // pts: [x(span), z(chord)] → slab of given thickness, top at y=0
  const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // shape y → z, extrude → −y
  return g;
}
function taper(g, span, k) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 - k * Math.min(1, Math.abs(p.getX(i)) / span); p.setY(i, p.getY(i) * f); } g.computeVertexNormals(); return g; }
function hingedPanel(x0, z0, x1, z1, chord, thick, mat) {
  const len = Math.hypot(x1 - x0, z1 - z0), beta = -Math.asin((z1 - z0) / len);
  const pivot = new THREE.Group(); pivot.position.set(x0, 0, z0); pivot.rotation.y = beta;
  const hinge = new THREE.Group(); pivot.add(hinge);
  const g = new THREE.BoxGeometry(len, thick, chord); g.translate(len / 2, -thick / 2, chord / 2);
  hinge.add(new THREE.Mesh(g, mat));
  return { pivot, hinge };
}

export function buildAircraft(opts = {}) {
  const P = {}; LIV = opts.livery || null;
  const grp = new THREE.Group();
  const D = THREE.DoubleSide;
  const mWhite = new THREE.MeshPhongMaterial({ color: '#f7f9fb', specular: '#666', shininess: 70 });
  const mWing = new THREE.MeshPhongMaterial({ color: '#d3d9df', specular: '#555', shininess: 50, side: D });
  const mWingDk = new THREE.MeshPhongMaterial({ color: '#b6bec7', specular: '#444', shininess: 40, side: D });
  const mBlue = LIV ? new THREE.MeshPhongMaterial({ color: LIV.tail, specular: '#555', shininess: 70, side: D }) : new THREE.MeshPhongMaterial({ color: JUBBA_BLUE, emissive: '#0b3a66', specular: '#555', shininess: 70, side: D });
  const mSky = new THREE.MeshPhongMaterial({ color: JUBBA_SKY, specular: '#555', shininess: 70, side: D });
  const mMetal = new THREE.MeshPhongMaterial({ color: '#9aa3ad', specular: '#888', shininess: 90, side: D });
  const mDark = new THREE.MeshPhongMaterial({ color: '#23292f', specular: '#222', shininess: 20, side: D });
  const mTyre = new THREE.MeshLambertMaterial({ color: '#1b1d20' });

  // fuselage barrel
  const fg = new THREE.CylinderGeometry(R, R, CYL1 - CYL0, 64, 1, true); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, (CYL0 + CYL1) / 2);
  const [fTex, fEm] = fuselageTex();
  P.fusMat = new THREE.MeshPhongMaterial({ map: fTex, emissiveMap: fEm, emissive: '#ffffff', emissiveIntensity: 0, specular: '#666', shininess: 70 });
  grp.add(new THREE.Mesh(fg, P.fusMat));
  // nose
  const npts = []; for (let j = 0; j <= 16; j++) { const t = 6.8 * j / 16; npts.push(new THREE.Vector2(Math.max(0.001, noseR(t)), t)); }
  const ng = new THREE.LatheGeometry(npts, 56); ng.rotateX(-Math.PI / 2); ng.translate(0, 0, CYL0);
  const np = ng.attributes.position; for (let i = 0; i < np.count; i++) { const t = -(np.getZ(i) - CYL0); np.setY(i, np.getY(i) - 0.32 * Math.pow(t / 6.8, 2)); }
  ng.computeVertexNormals();
  grp.add(new THREE.Mesh(ng, new THREE.MeshPhongMaterial({ map: noseTex(), specular: '#666', shininess: 70 })));
  // tail cone (upswept)
  const tpts = []; for (let j = 0; j <= 14; j++) { const t = 9.8 * j / 14, f = t / 9.8; tpts.push(new THREE.Vector2(Math.max(0.3, R * (1 - 0.82 * Math.pow(f, 1.25))), t)); }
  const tg = new THREE.LatheGeometry(tpts, 48); tg.rotateX(Math.PI / 2); tg.translate(0, 0, CYL1);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const f = (tp.getZ(i) - CYL1) / 9.8; tp.setY(i, tp.getY(i) + 1.45 * Math.pow(f, 1.4)); }
  tg.computeVertexNormals();
  grp.add(new THREE.Mesh(tg, LIV ? new THREE.MeshPhongMaterial({ color: LIV.cone, specular: '#666', shininess: 70 }) : new THREE.MeshPhongMaterial({ color: JUBBA_BLUE, emissive: '#0b3a66', specular: '#666', shininess: 70 })));
  const apu = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.6, 12).rotateX(Math.PI / 2), mDark); apu.position.set(0, 1.45, 18.9); grp.add(apu);
  // belly fairing
  const bf = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), mWing); bf.scale.set(2.1, 0.75, 7.2); bf.position.set(0, -1.55, 1.0); grp.add(bf);

  // wings (right built, left mirrored)
  P.flaps = []; P.spoilers = []; P.ailerons = [];
  for (const side of [1, -1]) {
    const wg = new THREE.Group(); wg.position.set(0, -1.25, 0);
    if (side < 0) { wg.scale.x = -1; wg.rotation.z = -5 * Math.PI / 180; } else wg.rotation.z = 5 * Math.PI / 180;
    const w = taper(extrudePlan([[0.5, -3.2], [17, 5.4], [17, 7.0], [6, 4.2], [0.5, 4.2]], 0.5), 17, 0.65);
    w.translate(0, 0.25, 0);
    wg.add(new THREE.Mesh(w, mWing));
    const fi = hingedPanel(1.9, 2.9, 6, 2.9, 1.3, 0.12, mWingDk); fi.pivot.position.y = 0.02; wg.add(fi.pivot); P.flaps.push(fi.hinge);
    const fo = hingedPanel(6.3, 3.276, 13.4, 5.085, 1.0, 0.1, mWingDk); fo.pivot.position.y = 0.0; wg.add(fo.pivot); P.flaps.push(fo.hinge);
    const ai = hingedPanel(13.7, 5.163, 16.6, 5.9, 0.85, 0.08, mWingDk); wg.add(ai.pivot); ai.side = side; P.ailerons.push({ h: ai.hinge, side });
    for (let k = 0; k < 3; k++) {
      const x0 = 6.6 + k * 2.1, z0 = 3.276 + (x0 - 6.3) * 0.2545 - 0.85;
      const sp = hingedPanel(x0, z0, x0 + 2.0, z0 + 2.0 * 0.2545, 0.8, 0.06, mWing); sp.pivot.position.y = 0.27; wg.add(sp.pivot); P.spoilers.push(sp.hinge);
    }
    grp.add(wg);
    // engine
    const eg = new THREE.Group(); eg.position.set(side * 5.7, -2.0, -5.2);
    const prof = [[0.86, 0], [0.97, 0.12], [1.02, 0.5], [1.02, 1.8], [0.98, 2.8], [0.82, 3.7], [0.62, 4.3]].map(([r, t]) => new THREE.Vector2(r, t));
    const nac = new THREE.LatheGeometry(prof, 36); nac.rotateX(Math.PI / 2);
    eg.add(new THREE.Mesh(nac, mBlue));
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.09, 10, 36), mMetal); lip.position.z = 0.04; eg.add(lip);
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.86, 24), mDark); fan.position.z = 0.35; eg.add(fan);
    const spin = new THREE.Group(); spin.position.z = 0.36;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 16).rotateX(-Math.PI / 2), mWhite); cone.position.z = -0.2; spin.add(cone);
    for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.02), mMetal); bl.rotation.z = b * 2.094; bl.position.set(Math.sin(b * 2.094) * -0.45, Math.cos(b * 2.094) * 0.45, 0.01); spin.add(bl); }
    eg.add(spin); (P.fans = P.fans || []).push(spin);
    const ex = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 20).rotateX(Math.PI / 2), mMetal); ex.position.z = 4.7; eg.add(ex);
    const py = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 3.6), mWing); py.position.set(0, 0.95, 1.6); eg.add(py);
    grp.add(eg);
  }
  // detail: flap-track fairings, antennas, gear bay doors
  for (const side of [1, -1]) for (const fx of [4.2, 7.6, 10.6]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.05, 2.4, 8).rotateX(Math.PI / 2), mWing); f.scale.set(1, 1.4, 1);
    f.position.set(side * fx, -1.25 + fx * 0.087 - 0.32, 4.6 + (fx - 4) * 0.25); grp.add(f);
  }
  for (const [y, z, h] of [[R + 0.25, -4, 0.5], [R + 0.2, 3, 0.4], [-R - 0.2, -7, 0.35]]) { const ant = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.35), mMetal); ant.position.set(0, y * (y > 0 ? 1 : 1), z); ant.rotation.x = -0.4; grp.add(ant); }
  // horizontal stabiliser
  for (const side of [1, -1]) {
    const hg = new THREE.Group(); hg.position.set(0, 0.55, 0);
    if (side < 0) { hg.scale.x = -1; hg.rotation.z = -6 * Math.PI / 180; } else hg.rotation.z = 6 * Math.PI / 180;
    const h = taper(extrudePlan([[0.3, 14.6], [6.3, 17.6], [6.3, 18.8], [0.3, 18.5]], 0.28), 6.3, 0.5); h.translate(0, 0.14, 0);
    hg.add(new THREE.Mesh(h, mWing)); grp.add(hg);
  }
  // vertical fin (Jubba blue) with logo
  const fsh = new THREE.Shape([[11.6, 1.4], [16.5, 8.6], [18.4, 8.6], [18.9, 1.4]].map(([a, b]) => new THREE.Vector2(a, b)));
  const fgm = new THREE.ExtrudeGeometry(fsh, { depth: 0.36, bevelEnabled: false }); fgm.translate(0, 0, -0.18); fgm.rotateY(-Math.PI / 2);
  grp.add(new THREE.Mesh(fgm, mBlue));
  const lt = finLogoTex();
  if (LIV && LIV.fin) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(.42, 6.2 - i * .7), new THREE.MeshPhongMaterial({ color: i % 2 ? '#f4f7fa' : LIV.fin, shininess: 60 })); st.rotation.set(-.62 * 1, s * Math.PI / 2, 0, 'YXZ'); st.position.set(s * .195, 4.6 - i * .25, 14.9 + i * .62); grp.add(st); }
  if (!LIV) for (const s of [1, -1]) {
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false }));
    lp.rotation.y = s * Math.PI / 2; lp.position.set(s * 0.2, 4.4, 16.0); grp.add(lp);
  }
  // landing gear
  P.mains = [];
  for (const side of [1, -1]) {
    const g = new THREE.Group(); g.position.set(side * 3.9, -1.55, 1.8);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.25, 10), mMetal); st.position.y = -0.62; g.add(st);
    for (const o of [-0.42, 0.42]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.36, 20).rotateZ(Math.PI / 2), mTyre); wh.position.set(o, -1.22, 0); g.add(wh);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.38, 14).rotateZ(Math.PI / 2), mMetal); hub.position.copy(wh.position); g.add(hub); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 1.1), mWing); door.position.set(side * 0.3, -0.55, 0); g.add(door);
    g.userData.side = side; grp.add(g); P.mains.push(g);
  }
  const ngp = new THREE.Group(); ngp.position.set(0, -1.45, -13.6);
  const nst = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.45, 10), mMetal); nst.position.y = -0.72; ngp.add(nst);
  const nw = new THREE.Group(); nw.position.y = -1.48; ngp.add(nw);
  for (const o of [-0.25, 0.25]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 18).rotateZ(Math.PI / 2), mTyre); wh.position.x = o; nw.add(wh); }
  grp.add(ngp); P.nose = ngp; P.noseWheel = nw;
  // lights
  const lamp = (c, x, y, z, r = 0.16) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); grp.add(m); return m; };
  const tipY = -1.25 + 17 * Math.sin(5 * Math.PI / 180) + 0.1;
  lamp('#ff2a2a', -17.15, tipY, 5.7); lamp('#22ff55', 17.15, tipY, 5.7); lamp('#ffffff', 0, 1.6, 18.95, 0.12);
  if (opts.landingLight) {
    const sl = new THREE.SpotLight('#fff4e0', 0, 900, 0.32, 0.55, 0); sl.position.set(0, -1.2, -12);
    const tg = new THREE.Object3D(); tg.position.set(0, -14, -160); grp.add(tg); sl.target = tg; grp.add(sl); P.landLight = sl;
    P.landGlow = [lamp('#fffbe8', -2.2, -1.7, -3.6, 0.22), lamp('#fffbe8', 2.2, -1.7, -3.6, 0.22)];
  }
  P.beacons = [lamp('#ff2020', 0, R + 0.05, -2, 0.2), lamp('#ff2020', 0, -R - 0.05, 4, 0.2)];
  P.strobes = [lamp('#ffffff', -17.15, tipY, 6.3, 0.2), lamp('#ffffff', 17.15, tipY, 6.3, 0.2)];

  addCockpit(grp, P, 0, 0);
  P.eye = new THREE.Vector3(-0.55, 0.95, -15.45); P.type = 'b737'; P.door = new THREE.Vector3(-3.4, 0, -10.4);
  grp.userData.P = P;
  return grp;
}
function addCockpit(grp, P, dy, dz) {
  // cockpit interior (shown in cockpit camera)
  const ck = new THREE.Group(); ck.visible = false;
  const cm = new THREE.MeshLambertMaterial({ color: '#2b3036' }), cm2 = new THREE.MeshLambertMaterial({ color: '#3b434c' });
  const glare = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 0.16), cm); glare.position.set(0, 0.64, -16.5); ck.add(glare);
  const pc = mkCanvas(1024, 288), pt = canvasTex(pc); P.panelCanvas = pc; P.panelTex = pt;
  { const x = pc.getContext('2d'), t0 = panelTex().image; x.drawImage(t0, 0, 0, 1024, 288); pt.needsUpdate = true; }
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.73), new THREE.MeshBasicMaterial({ map: pt, toneMapped: false })); panel.position.set(0, 0.24, -16.36); panel.rotation.x = -0.32; ck.add(panel);
  const pframe = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.8, 0.06), cm); pframe.position.set(0, 0.235, -16.39); pframe.rotation.x = -0.32; ck.add(pframe);
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 1.2), cm2); ped.position.set(0, -0.32, -15.6); ck.add(ped);
  const thl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.06), new THREE.MeshLambertMaterial({ color: '#ddd' })); thl.position.set(-0.08, -0.08, -15.8); ck.add(thl); P.thrLever = thl;
  const thr2 = thl.clone(); thr2.position.x = 0.08; ck.add(thr2); P.thrLever2 = thr2;
  // window frame
  const post = (x, y, z, h, rx, rz, w = 0.035) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), cm); p.position.set(x, y, z); p.rotation.set(rx, 0, rz); ck.add(p); };
  post(-1.3, 0.86, -15.75, 0.7, 0.45, -0.32, 0.04); post(1.3, 0.86, -15.75, 0.7, 0.45, 0.32, 0.04);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.1), cm); top.position.set(0, 1.36, -15.95); top.rotation.x = 0.35; ck.add(top);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 2.2), cm); sill.position.set(-1.5, 0.45, -15.3); ck.add(sill); const sill2 = sill.clone(); sill2.position.x = 1.5; ck.add(sill2);
  P.yokes = [];
  for (const sx of [-0.55, 0.55]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), cm2); col.position.set(sx, -0.38, -15.98); ck.add(col);
    const yk = new THREE.Group(); yk.position.set(sx, 0.0, -15.95);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.05), cm2); yk.add(bar);
    for (const hx of [-0.16, 0.16]) { const horn = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.06), new THREE.MeshLambertMaterial({ color: '#1a1d21' })); horn.position.set(hx, 0.07, 0); yk.add(horn); }
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.04), new THREE.MeshLambertMaterial({ color: '#0d4fa3' })); hub.position.z = 0.02; yk.add(hub);
    ck.add(yk); P.yokes.push(yk);
  }
  P.yoke = P.yokes[0];
  ck.position.set(0, dy, dz); grp.add(ck); P.cockpit = ck;
}
function panelTex() {
  const c = mkCanvas(512, 144), x = c.getContext('2d');
  x.fillStyle = '#1f252b'; x.fillRect(0, 0, 512, 144);
  const scr = (px, col) => { x.fillStyle = '#05080b'; x.fillRect(px, 18, 96, 96); x.fillStyle = col; x.fillRect(px + 6, 24, 84, 42); x.fillStyle = '#7a4a1f'; x.fillRect(px + 6, 66, 84, 42); x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(px + 30, 66); x.lineTo(px + 66, 66); x.stroke(); };
  scr(14, '#3f7fd0'); scr(120, '#1a2a3a'); scr(296, '#1a2a3a'); scr(402, '#3f7fd0');
  x.fillStyle = '#05080b'; x.fillRect(226, 18, 60, 96); x.fillStyle = '#3ddc84'; x.fillRect(234, 30, 8, 60); x.fillRect(252, 30, 8, 60);
  x.fillStyle = '#9aa'; x.font = '10px sans-serif'; x.fillText('JUBBA', 236, 108);
  return canvasTex(c);
}

export function shadowTex() {
  const c = mkCanvas(256, 256), x = c.getContext('2d'); // 40 m square, centre = aircraft origin, up = nose
  const k = 256 / 40, P = (a, b) => [128 + a * k, 128 + b * k];
  x.filter = 'blur(3px)'; x.fillStyle = 'rgba(0,0,0,0.55)';
  x.beginPath(); x.ellipse(128, 128, 2 * k, 19 * k, 0, 0, Math.PI * 2); x.fill();
  const poly = pts => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...P(...p)) : x.moveTo(...P(...p))); x.fill(); };
  poly([[0, -3.2], [17, 5.4], [17, 7], [0, 4.2]]); poly([[0, -3.2], [-17, 5.4], [-17, 7], [0, 4.2]]);
  poly([[0, 14.6], [6.3, 17.6], [6.3, 18.8], [0, 18.5]]); poly([[0, 14.6], [-6.3, 17.6], [-6.3, 18.8], [0, 18.5]]);
  const t = canvasTex(c); return t;
}

// ---------- Jubba ATR 72-style turboprop (high wing, T-tail, six-blade props) ----------
export function buildATR(opts = {}) {
  const P = {}, grp = new THREE.Group(), D = THREE.DoubleSide;
  const saved = { R, CYL0, CYL1, FUS }; LIV = null;
  R = 1.42; CYL0 = -8; CYL1 = 5.5;
  FUS = { tz: -2.0, ts: 0.0082, win0: -6.6, win1: 4.9, reg: 4.6, NL: 4.4, doors: [[-7.6, -6.9], [4.9, 5.4]], skip: [[-0.6, 0.2]] };
  const [fTex, fEm] = fuselageTex(), nTex = noseTex();
  const mWhite = new THREE.MeshPhongMaterial({ color: '#f7f9fb', specular: '#666', shininess: 70 });
  const mWing = new THREE.MeshPhongMaterial({ color: '#e9edf1', specular: '#555', shininess: 50, side: D });
  const mWingDk = new THREE.MeshPhongMaterial({ color: '#b6bec7', specular: '#444', shininess: 40, side: D });
  const mBlue = new THREE.MeshPhongMaterial({ color: JUBBA_BLUE, emissive: '#0b3a66', specular: '#555', shininess: 70, side: D });
  const mMetal = new THREE.MeshPhongMaterial({ color: '#9aa3ad', specular: '#888', shininess: 90, side: D });
  const mDark = new THREE.MeshPhongMaterial({ color: '#23292f', specular: '#222', shininess: 20, side: D });
  const mTyre = new THREE.MeshLambertMaterial({ color: '#1b1d20' });
  // fuselage
  const fg = new THREE.CylinderGeometry(R, R, CYL1 - CYL0, 56, 1, true); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, (CYL0 + CYL1) / 2);
  P.fusMat = new THREE.MeshPhongMaterial({ map: fTex, emissiveMap: fEm, emissive: '#ffffff', emissiveIntensity: 0, specular: '#666', shininess: 70 });
  grp.add(new THREE.Mesh(fg, P.fusMat));
  const npts = []; for (let j = 0; j <= 16; j++) { const t = 4.4 * j / 16; npts.push(new THREE.Vector2(Math.max(0.001, noseR(t)), t)); }
  const ng = new THREE.LatheGeometry(npts, 48); ng.rotateX(-Math.PI / 2); ng.translate(0, 0, CYL0);
  const np = ng.attributes.position; for (let i = 0; i < np.count; i++) { const t = -(np.getZ(i) - CYL0); np.setY(i, np.getY(i) - 0.25 * Math.pow(t / 4.4, 2)); }
  ng.computeVertexNormals(); grp.add(new THREE.Mesh(ng, new THREE.MeshPhongMaterial({ map: nTex, specular: '#666', shininess: 70 })));
  const tpts = []; for (let j = 0; j <= 14; j++) { const t = 7.2 * j / 14, f = t / 7.2; tpts.push(new THREE.Vector2(Math.max(0.25, R * (1 - 0.8 * Math.pow(f, 1.2))), t)); }
  const tg = new THREE.LatheGeometry(tpts, 40); tg.rotateX(Math.PI / 2); tg.translate(0, 0, CYL1);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const f = (tp.getZ(i) - CYL1) / 7.2; tp.setY(i, tp.getY(i) + 1.0 * Math.pow(f, 1.3)); }
  tg.computeVertexNormals(); grp.add(new THREE.Mesh(tg, new THREE.MeshPhongMaterial({ color: JUBBA_BLUE, emissive: '#0b3a66', specular: '#666', shininess: 70 })));
  R = saved.R; CYL0 = saved.CYL0; CYL1 = saved.CYL1; FUS = saved.FUS;
  // wing root fairing on top + sponsons
  const wr = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), mWhite); wr.scale.set(1.3, 0.55, 3.6); wr.position.set(0, 1.25, -0.2); grp.add(wr);
  for (const s of [1, -1]) { const sp = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 3.2, 6, 12).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: JUBBA_BLUE, emissive: '#0b3a66', shininess: 60 })); sp.position.set(s * 1.35, -1.0, 1.6); grp.add(sp); }
  // high straight wing
  P.flaps = []; P.spoilers = []; P.ailerons = []; P.fans = [];
  for (const side of [1, -1]) {
    const wg = new THREE.Group(); wg.position.set(0, 1.55, 0); if (side < 0) wg.scale.x = -1; wg.rotation.z = side * -0.02;
    const w = taper(extrudePlan([[0.3, -1.6], [13.5, -0.9], [13.5, 0.75], [0.3, 1.15]], 0.42), 13.5, 0.45); w.translate(0, 0.21, 0);
    wg.add(new THREE.Mesh(w, mWing));
    const fl = hingedPanel(1.6, 0.6, 8.2, 0.42, 0.62, 0.08, mWingDk); fl.pivot.position.y = 0.0; wg.add(fl.pivot); P.flaps.push(fl.hinge);
    const ai = hingedPanel(8.6, 0.4, 13.0, 0.3, 0.5, 0.06, mWingDk); wg.add(ai.pivot); P.ailerons.push({ h: ai.hinge, side });
    grp.add(wg);
    // nacelle + 6-blade propeller
    const eg = new THREE.Group(); eg.position.set(side * 4.1, 1.0, -0.6);
    const prof = [[0.2, 0], [0.48, 0.5], [0.62, 1.4], [0.6, 3.2], [0.42, 4.6], [0.2, 5.4]].map(([r, t]) => new THREE.Vector2(r, t));
    const nac = new THREE.LatheGeometry(prof, 24); nac.rotateX(Math.PI / 2); nac.translate(0, 0, -2.2);
    eg.add(new THREE.Mesh(nac, mWhite));
    const lipb = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.07, 8, 20), mBlue); lipb.position.z = -1.7; eg.add(lipb);
    const spin = new THREE.Group(); spin.position.z = -2.35;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.75, 16).rotateX(-Math.PI / 2), mWhite); cone.position.z = -0.2; spin.add(cone);
    for (let b = 0; b < 6; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.95, 0.04), mDark); bl.geometry.translate(0, 1.05, 0); bl.rotation.z = b * Math.PI / 3; bl.rotation.y = 0.25; spin.add(bl);
      const tipc = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.05), new THREE.MeshBasicMaterial({ color: '#f2c230' })); tipc.position.y = 1.95; bl.add(tipc); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), new THREE.MeshBasicMaterial({ color: '#222', transparent: true, opacity: 0, depthWrite: false, side: D })); spin.add(disc); spin.userData.disc = disc;
    eg.add(spin); P.fans.push(spin);
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 8).rotateX(Math.PI / 2), mMetal); ex.position.set(side * 0.45, -0.1, 1.6); eg.add(ex);
    grp.add(eg);
  }
  P.propMul = 4;
  // T-tail
  const fsh = new THREE.Shape([[7.6, 1.0], [11.0, 6.6], [12.4, 6.6], [12.6, 1.0]].map(([a, b]) => new THREE.Vector2(a, b)));
  const fgm = new THREE.ExtrudeGeometry(fsh, { depth: 0.3, bevelEnabled: false }); fgm.translate(0, 0, -0.15); fgm.rotateY(-Math.PI / 2);
  grp.add(new THREE.Mesh(fgm, mBlue));
  const lt = finLogoTex();
  for (const s of [1, -1]) { const lp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false })); lp.rotation.y = s * Math.PI / 2; lp.position.set(s * 0.17, 3.7, 10.9); grp.add(lp); }
  for (const side of [1, -1]) { const hg = new THREE.Group(); hg.position.set(0, 6.55, 0); if (side < 0) hg.scale.x = -1;
    const h = taper(extrudePlan([[0.2, 10.6], [3.7, 11.6], [3.7, 12.5], [0.2, 12.6]], 0.2), 3.7, 0.4); h.translate(0, 0.1, 0); hg.add(new THREE.Mesh(h, mWing)); grp.add(hg); }
  // landing gear (same contact geometry as the 737: wheels 3.35 m below the axis, mains 1.8 m aft)
  P.mains = [];
  for (const side of [1, -1]) {
    const g = new THREE.Group(); g.position.set(side * 1.45, -1.4, 1.8);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.4, 10), mMetal); st.position.y = -0.7; g.add(st);
    for (const o of [-0.22, 0.22]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.26, 18).rotateZ(Math.PI / 2), mTyre); wh.position.set(o, -1.52, 0); g.add(wh); }
    g.userData.side = side; grp.add(g); P.mains.push(g);
  }
  const ngp = new THREE.Group(); ngp.position.set(0, -1.3, -6.8);
  const nst = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 10), mMetal); nst.position.y = -0.8; ngp.add(nst);
  const nw = new THREE.Group(); nw.position.y = -1.7; ngp.add(nw);
  for (const o of [-0.18, 0.18]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16).rotateZ(Math.PI / 2), mTyre); wh.position.x = o; nw.add(wh); }
  grp.add(ngp); P.nose = ngp; P.noseWheel = nw;
  // lights
  const lamp = (c, x, y, z, r = 0.14) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); grp.add(m); return m; };
  lamp('#ff2a2a', -13.55, 1.75, 0); lamp('#22ff55', 13.55, 1.75, 0); lamp('#ffffff', 0, 6.7, 12.7, 0.1);
  if (opts.landingLight) {
    const sl = new THREE.SpotLight('#fff4e0', 0, 800, 0.32, 0.55, 0); sl.position.set(0, -1.0, -7); const tgt = new THREE.Object3D(); tgt.position.set(0, -14, -150); grp.add(tgt); sl.target = tgt; grp.add(sl); P.landLight = sl;
    P.landGlow = [lamp('#fffbe8', -1.5, -1.2, -5.5, 0.18), lamp('#fffbe8', 1.5, -1.2, -5.5, 0.18)];
  }
  P.beacons = [lamp('#ff2020', 0, 1.95, 2, 0.18), lamp('#ff2020', 0, -1.45, 3, 0.18)];
  P.strobes = [lamp('#ffffff', -13.55, 1.75, 0.6, 0.18), lamp('#ffffff', 13.55, 1.75, 0.6, 0.18)];
  addCockpit(grp, P, -0.22, 5.9);
  P.eye = new THREE.Vector3(-0.5, 0.73, -9.55); P.type = 'atr'; P.door = new THREE.Vector3(-2.6, 0, 5.1);
  grp.userData.P = P;
  return grp;
}

// ---------- the pilot (walk mode) ----------
export function buildPilot(mil) {
  const g = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: mil ? '#5b6142' : '#f4f6f8' }), navy = new THREE.MeshLambertMaterial({ color: mil ? '#5b6142' : '#14243d' }), skin = new THREE.MeshLambertMaterial({ color: '#6b4a32' }), gold = new THREE.MeshLambertMaterial({ color: '#d9b44a' });
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(s * 0.12, 0.92, 0); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.9, 0.2), navy); leg.position.y = -0.45; lp.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.3), new THREE.MeshLambertMaterial({ color: '#111' })); shoe.position.set(0, -0.88, -0.04); lp.add(shoe); g.add(lp); legs.push(lp);
    const ap_ = new THREE.Group(); ap_.position.set(s * 0.3, 1.5, 0); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.14), white); arm.position.y = -0.3; ap_.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), skin); hand.position.y = -0.64; ap_.add(hand); g.add(ap_); arms.push(ap_);
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.16), gold); ep.position.set(s * 0.22, 1.56, 0); g.add(ep);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), white); torso.position.y = 1.24; g.add(torso);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.02), navy); tie.position.set(0, 1.32, -0.14); g.add(tie);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), skin); head.position.y = 1.72; g.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.1, 14), navy); cap.position.y = 1.86; g.add(cap);
  const peak = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.12), new THREE.MeshLambertMaterial({ color: '#0b0f16' })); peak.position.set(0, 1.82, -0.15); g.add(peak);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.01), gold); badge.position.set(0, 1.87, -0.16); g.add(badge);
  if (mil) { tie.visible = false; cap.visible = false; peak.visible = false; badge.visible = false;
    const hel = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshPhongMaterial({ color: '#d9dcde', shininess: 80 })); hel.position.y = 1.73; g.add(hel);
    const vis = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 8, -0.9, 1.8, 1.2, 0.6), new THREE.MeshPhongMaterial({ color: '#2a2410', specular: '#ffd27a', shininess: 140 })); vis.rotation.y = Math.PI; vis.position.y = 1.73; g.add(vis);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.01), new THREE.MeshBasicMaterial({ color: '#4189dd' })); patch.position.set(0.13, 1.4, -0.135); g.add(patch); }
  g.userData = { legs, arms }; g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export { extrudePlan, taper, hingedPanel, addCockpit };
