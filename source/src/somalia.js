// Country-scale Somalia: coastline, rivers, towns with buildings, regional airports. Positions are approximate.
import * as THREE from 'three';
import { toXZ, rw, toUV, RW, rnd, mkCanvas, canvasTex, addCollider, groundMat, detailTex, COAST } from './world.js';
import { buildingMeshes, TILE, REC } from './city.js';

const L = (a, b) => toXZ(a, b);
// land mass (Horn of Africa) — everything outside is sea
const LAND_LL = [[12.6, 30], [12.6, 43.3], [11.6, 43.2], [11.47, 43.25], [11.35, 43.47], [10.69, 43.94], [10.44, 45.01], [10.63, 45.7], [10.98, 47.1],
  [11.16, 48.2], [11.29, 49.18], [11.47, 49.87], [11.87, 51.05], [11.83, 51.28], [10.42, 51.4], [9.0, 50.6], [7.98, 49.85], [6.95, 49.35],
  [5.35, 48.52], [4.65, 47.86], [3.8, 47.3], [3.0, 46.6], [2.75, 46.32], [2.30, 45.80], [2.045, 45.36], [1.71, 44.77], [1.11, 44.03], [0.3, 43.0],
  [-0.36, 42.54], [-1.66, 41.56], [-2.27, 40.9], [-3.22, 40.12], [-4.5, 39.4], [-6, 39], [-6, 30]];
export const SOM_LL = [[11.46, 43.25], [11.35, 43.47], [10.69, 43.94], [10.44, 45.01], [10.63, 45.7], [10.98, 47.1], [11.16, 48.2], [11.29, 49.18],
  [11.47, 49.87], [11.87, 51.05], [11.83, 51.28], [10.42, 51.4], [9.0, 50.6], [7.98, 49.85], [6.95, 49.35], [5.35, 48.52], [4.65, 47.86], [3.8, 47.3],
  [3.0, 46.6], [2.75, 46.32], [2.30, 45.80], [2.045, 45.36], [1.71, 44.77], [1.11, 44.03], [0.3, 43.0], [-0.36, 42.54], [-1.66, 41.56],
  [-0.9, 41.0], [2.8, 41.0], [3.95, 41.9], [4.17, 42.07], [4.5, 43.0], [4.9, 44.0], [5.1, 45.1], [6.5, 46.4], [8.0, 47.98], [8.95, 46.0],
  [9.05, 44.6], [9.62, 43.33], [10.3, 43.05], [11.0, 42.92]];
const SHABELLE = [[6.2, 44.6], [5.1, 45.1], [4.74, 45.2], [3.85, 45.57], [3.3, 45.55], [2.78, 45.5], [2.36, 45.39], [2.14, 45.12], [1.85, 44.85], [1.79, 44.53], [1.2, 43.6], [0.6, 42.95]];
const JUBBA = [[4.6, 41.95], [4.17, 42.07], [3.8, 42.55], [3.2, 42.4], [2.35, 42.28], [1.6, 42.5], [1.08, 42.58], [0.49, 42.78], [0.07, 42.75], [-0.25, 42.62]];
export const LAND = LAND_LL.flatMap(([a, b]) => a === 2.045 ? COAST.slice(1, -1).filter((_, i) => i % 6 === 0).reverse() : [L(a, b)]);
export const SOM = SOM_LL.map(([a, b]) => L(a, b));

// name, lat, lon, size (m radius of the built-up area), airport [lat, lon, heading°, length m] or null
export const TOWNS = [
  ['Hargeisa', 9.56, 44.06, 4200, [9.518, 44.089, 70, 3000]], ['Burao', 9.52, 45.53, 2800, [9.527, 45.555, 40, 2500]], ['Berbera', 10.43, 45.02, 1800, [10.389, 44.941, 50, 4100]],
  ['Borama', 9.94, 43.18, 2000, null], ['Gabiley', 9.70, 43.63, 1100, null], ['Erigavo', 10.62, 47.37, 1500, null], ['Las Anod', 8.47, 47.36, 2000, null],
  ['Bosaso', 11.28, 49.18, 3000, [11.275, 49.149, 60, 2500]], ['Qardho', 9.50, 49.08, 1300, null], ['Garowe', 8.40, 48.48, 2400, [8.457, 48.567, 50, 3000]],
  ['Eyl', 7.98, 49.82, 700, null], ['Galkayo', 6.77, 47.43, 3000, [6.781, 47.454, 20, 3000]], ['Hobyo', 5.35, 48.52, 900, null], ['Dhusamareb', 5.53, 46.39, 1500, null],
  ['Adado', 6.14, 46.62, 1000, null], ['Beledweyne', 4.74, 45.20, 2200, [4.767, 45.237, 70, 2500]], ['Jowhar', 2.78, 45.50, 1600, null], ['Balcad', 2.36, 45.39, 1000, null],
  ['Afgooye', 2.14, 45.12, 1800, null], ['Wanlaweyn', 2.62, 44.89, 900, null], ['Merca', 1.71, 44.77, 1500, null], ['Barawe', 1.11, 44.03, 1200, null],
  ['Baidoa', 3.12, 43.65, 2800, [3.102, 43.629, 30, 2500]], ['Bardera', 2.35, 42.28, 1500, null], ['Luuq', 3.80, 42.55, 1000, null], ['Dolow', 4.17, 42.07, 1000, null],
  ['Garbahaarrey', 3.33, 42.22, 900, null], ['Bu\'aale', 1.08, 42.58, 800, null], ['Jilib', 0.49, 42.78, 1000, null], ['Kismayo', -0.36, 42.54, 3000, [-0.377, 42.459, 50, 3700]],
  ['Zeila', 11.35, 43.47, 700, null], ['Las Qoray', 11.16, 48.20, 600, null],
].map(([name, a, b, r, ap]) => ({ name, ...L(a, b), r, ap: ap ? { ...L(ap[0], ap[1]), hdg: ap[2] * Math.PI / 180, len: ap[3] } : null }));

function inPoly(p, x, z) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; }
  return c;
}
export const inLand = (x, z) => inPoly(LAND, x, z);
export const inSomalia = (x, z) => inPoly(SOM, x, z);
export function townRunwayPaved(x, z) {
  for (const t of TOWNS) if (t.ap) {
    const dx = x - t.ap.x, dz = z - t.ap.z, s = Math.sin(t.ap.hdg), c = -Math.cos(t.ap.hdg);
    const u = dx * s + dz * c, v = dx * -c + dz * s;
    if (Math.abs(u) < t.ap.len / 2 + 60 && Math.abs(v) < 30) return true;
  }
  return false;
}
export function regionName(x, z) {
  if (!inLand(x, z)) { const ll = { lat: 2.014 - z / 110574, lon: 45.304 + x / 111251 }; return ll.lat > 11 && ll.lon < 51.3 ? 'Gulf of Aden' : 'Indian Ocean'; }
  if (inSomalia(x, z)) return 'Somalia';
  const lat = 2.014 - z / 110574, lon = 45.304 + x / 111251;
  if (lat > 10.9 && lon < 43.4) return 'Djibouti';
  return lat < 3.9 && lon < 41.9 ? 'Kenya' : 'Ethiopia';
}

// ---------- country texture ----------
export const CX0 = -900000, CZ0 = -1300000, CEXT = 1800000; // x: 37.2°E…53.4°E, z: 13.8°N…-2.5°S
function paintCountry(cv, more) {
  const ctx = cv.getContext('2d'), W = cv.width, s = W / CEXT;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0a4a73'; ctx.fillRect(0, 0, W, W);
  ctx.setTransform(s, 0, 0, s, -CX0 * s, -CZ0 * s);
  const path = (pts, close) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); if (close) ctx.closePath(); };
  ctx.lineJoin = ctx.lineCap = 'round';
  // shallow coastal water
  for (const [w, col] of [[60000, 'rgba(20,110,150,0.35)'], [26000, 'rgba(40,150,170,0.45)'], [9000, 'rgba(90,190,190,0.55)']]) { path(LAND, true); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }
  if (more) more(ctx);
  path(LAND, true); ctx.fillStyle = '#b39466'; ctx.fill();
  ctx.save(); path(LAND, true); ctx.clip();
  // terrain tones: greener south-west, red-brown northern highlands, pale coastal dunes
  const blob = (lat, lon, r, col) => { const p = L(lat, lon), g = ctx.createRadialGradient(p.x, p.z, 0, p.x, p.z, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r, p.z - r, 2 * r, 2 * r); };
  blob(1.5, 42.5, 380000, 'rgba(118,128,78,0.55)'); blob(3.5, 44.2, 260000, 'rgba(128,130,82,0.45)'); blob(-2.5, 39.5, 400000, 'rgba(100,120,70,0.6)');
  blob(9.8, 45.5, 300000, 'rgba(140,92,58,0.55)'); blob(10.6, 48.5, 220000, 'rgba(130,86,56,0.55)'); blob(8.5, 39.5, 500000, 'rgba(110,112,70,0.55)');
  blob(7.0, 47.5, 300000, 'rgba(206,176,128,0.45)'); blob(5.0, 46.5, 250000, 'rgba(196,166,118,0.4)');
  for (let i = 0; i < 1400; i++) { const lat = -6 + rnd() * 19, lon = 37 + rnd() * 16, r = 8000 + rnd() * 40000; blob(lat, lon, r, ['rgba(160,124,84,0.25)', 'rgba(200,176,132,0.25)', 'rgba(110,110,70,0.22)'][i % 3]); }
  path(LAND, true); ctx.strokeStyle = '#e8d8b4'; ctx.lineWidth = 2600; ctx.stroke();
  // rivers with green belts
  for (const R of [SHABELLE, JUBBA]) {
    const P = R.map(([a, b]) => L(a, b));
    path(P); ctx.strokeStyle = 'rgba(78,112,58,0.75)'; ctx.lineWidth = 9000; ctx.stroke();
    path(P); ctx.strokeStyle = '#3f7d6e'; ctx.lineWidth = 700; ctx.stroke();
  }
  // borders (dashed, subtle)
  ctx.setLineDash([9000, 6000]); path(SOM.slice(27)); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1400; ctx.stroke(); ctx.setLineDash([]);
  // towns
  for (const t of TOWNS) { const g = ctx.createRadialGradient(t.x, t.z, 0, t.x, t.z, t.r * 1.3); g.addColorStop(0, 'rgba(214,204,186,0.95)'); g.addColorStop(1, 'rgba(214,204,186,0)'); ctx.fillStyle = g; ctx.fillRect(t.x - t.r * 1.3, t.z - t.r * 1.3, t.r * 2.6, t.r * 2.6); }
  { const m = L(2.04, 45.33), g = ctx.createRadialGradient(m.x, m.z, 0, m.x, m.z, 12000); g.addColorStop(0, 'rgba(214,204,186,0.95)'); g.addColorStop(1, 'rgba(214,204,186,0)'); ctx.fillStyle = g; ctx.fillRect(m.x - 12000, m.z - 12000, 24000, 24000); }
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
export let countryCanvas = null;
export function buildCountry(scene, renderer, q, more) {
  const sz = { low: 1024, medium: 2048, high: 4096 }[q]; countryCanvas = mkCanvas(sz, sz); paintCountry(countryCanvas, more);
  const t = canvasTex(countryCanvas); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const g = new THREE.PlaneGeometry(CEXT, CEXT); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, groundMat(t, CEXT / 90, detailTex())); m.position.set(CX0 + CEXT / 2, -1.0, CZ0 + CEXT / 2); m.renderOrder = -4; m.material.depthWrite = false; scene.add(m);
  return m;
}

// ---------- towns: buildings, runways ----------
function genericRunwayTex() {
  const c = mkCanvas(64, 1024), x = c.getContext('2d');
  x.fillStyle = '#434346'; x.fillRect(0, 0, 64, 1024);
  x.fillStyle = '#efefe9'; x.fillRect(1, 0, 2, 1024); x.fillRect(61, 0, 2, 1024);
  for (let y = 40; y < 984; y += 26) x.fillRect(31, y, 2, 13);
  for (const y0 of [6, 1002]) for (let i = 0; i < 8; i++) x.fillRect(6 + i * 7 + (i > 3 ? 4 : 0), y0, 4, 16);
  return canvasTex(c);
}
export function buildTowns(scene, buildMat, q) {
  const dens = { low: 0.18, medium: 0.42, high: 0.7 }[q];
  const bld = [], PAL = ['#f4f1ea', '#ece5d7', '#e9dcc4', '#f6f2e7', '#e2d5be', '#efe3d0', '#e7f0f5', '#f2e4e8', '#eef3e6'];
  for (const t of TOWNS) {
    const step = 46, n = Math.ceil(t.r / step);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const d = Math.hypot(i, j) * step; if (d > t.r) continue;
      if (rnd() > dens * (1 - 0.55 * d / t.r)) continue;
      const x = t.x + i * step + (rnd() - 0.5) * 10, z = t.z + j * step + (rnd() - 0.5) * 10;
      if (!inLand(x, z)) continue;
      if (t.ap) { const dx = x - t.ap.x, dz = z - t.ap.z; if (Math.hypot(dx, dz) < t.ap.len / 2 + 400) continue; }
      const st = 1 + Math.floor(rnd() * rnd() * (t.r > 2500 ? 4 : 2.6)), w = 14 + rnd() * 20, dd = 14 + rnd() * 20;
      bld.push({ x, z, w, d: dd, h: st * 3.4 + 0.8, c: PAL[Math.floor(rnd() * PAL.length)] });
    }
  }
  const mesh = new THREE.Group(), by = new Map(), TINC = ['#2f5f9e', '#8f3a2c', '#a9adad', '#b9bcba', '#3c7f77', '#cfc8b8', '#d9d3c5', '#c2baa8'].map(c => new THREE.Color(c)), wc = new THREE.Color();
  bld.forEach((b, i) => { let t = TOWNS[0], bd = 1e18; for (const q of TOWNS) { const d = (q.x - b.x) ** 2 + (q.z - b.z) ** 2; if (d < bd) { bd = d; t = q; } } if (!by.has(t)) by.set(t, []); wc.set(b.c); const tin = b.h < 5 && i % 5 < 3, r = TINC[(tin ? i % 5 : 5 + i % 3)]; by.get(t).push(b.x, b.z, b.w, b.d, RW.hdg + .2, b.h, tin ? 5 : b.h > 12 ? 2 : i % 4 === 0 ? 1 : 0, (i * 37) % 997, wc.r, wc.g, wc.b, r.r, r.g, r.b, 0);
    const { u, v } = toUV(b.x, b.z), hh = Math.max(b.w, b.d) / 2; addCollider({ u0: u - hh, u1: u + hh, v0: v - hh, v1: v + hh, h: b.h, kind: 'city' }); });
  for (const [t, r] of by) buildingMeshes(new Float32Array(r), t.x, t.z, false, t.r * 1.5).forEach(o => mesh.add(o)); scene.add(mesh);
  const rt = genericRunwayTex(), rmat = new THREE.MeshLambertMaterial({ map: rt, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  for (const t of TOWNS) if (t.ap) {
    const geo = new THREE.PlaneGeometry(45, t.ap.len); geo.rotateX(-Math.PI / 2);
    const r = new THREE.Mesh(geo, rmat); r.position.set(t.ap.x, 0.12, t.ap.z); r.rotation.y = -t.ap.hdg; scene.add(r);
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(240, 520).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8d8d88', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    ap.position.x = t.ap.x - Math.cos(t.ap.hdg) * 190; ap.position.z = t.ap.z - Math.sin(t.ap.hdg) * 190; ap.rotation.y = -t.ap.hdg; scene.add(ap);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(30, 9, 90), new THREE.MeshLambertMaterial({ color: '#eef1f3' }));
    tb.position.set(t.ap.x - Math.cos(t.ap.hdg) * 340, 4.5, t.ap.z - Math.sin(t.ap.hdg) * 340); tb.rotation.y = -t.ap.hdg; scene.add(tb);
    const tw = new THREE.Group(), wm = new THREE.MeshLambertMaterial({ color: '#eef1f3' });
    tw.add(new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.4, 20, 10), wm).translateY(10)); tw.add(new THREE.Mesh(new THREE.CylinderGeometry(4, 3.2, 3.5, 10), new THREE.MeshLambertMaterial({ color: '#2d5675' })).translateY(21.7));
    tw.position.set(t.ap.x - Math.cos(t.ap.hdg) * 330 + Math.sin(t.ap.hdg) * 110, 0, t.ap.z - Math.sin(t.ap.hdg) * 330 - Math.cos(t.ap.hdg) * 110); scene.add(tw);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(40, 4), new THREE.MeshBasicMaterial({ map: (() => { const c = mkCanvas(512, 52), x = c.getContext('2d'); x.fillStyle = '#0b2340'; x.fillRect(0, 0, 512, 52); x.fillStyle = '#fff'; x.font = '800 30px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t.name.toUpperCase() + ' AIRPORT', 256, 28); return canvasTex(c); })() }));
    sg.position.set(tb.position.x + Math.cos(t.ap.hdg) * 15.2, 11, tb.position.z + Math.sin(t.ap.hdg) * 15.2); sg.rotation.y = -t.ap.hdg + Math.PI / 2; scene.add(sg);
  }
  // night lights for towns
  const pos = [], cc = [];
  for (const b of bld) if (rnd() < 0.5) { pos.push(b.x, b.h * 0.6, b.z); cc.push(1, 0.82, 0.55); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.visible = false; pts.frustumCulled = false; scene.add(pts);
  return { mesh, lights: pts };
}
