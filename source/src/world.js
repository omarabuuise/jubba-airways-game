// Mogadishu scenery: geography, procedural city, ground textures, Aden Adde International Airport.
import * as THREE from 'three';
import { COAST_REAL, ROADS, MAJOR, CLEAR, majorDist, cityHit, paintRoads, paintRoofs, paintBlocks, lightPoints, createCity, buildRoads, NIGHT, SKYC, RW_HALF, buildingMeshes, roadNight } from './city.js';
export { roadNight };
import { createNearFolk, folkInst, setLifeQuality, tileProps, createTraffic, geos, lifeMats, inst as instL, CLOTH, HIJ } from './life.js';
export { ROADS, MAJOR, SKYC };

export const LAT0 = 2.0140, LON0 = 45.3040, KX = 111251, KZ = 110574;
export const toXZ = (lat, lon) => ({ x: (lon - LON0) * KX, z: -(lat - LAT0) * KZ });
export const toLL = (x, z) => ({ lat: LAT0 - z / KZ, lon: LON0 + x / KX });

// Runway 05/23 thresholds (published): 05 = 2.0048N 45.2930E, 23 = 2.0232N 45.3150E
const T05 = toXZ(2.0048, 45.2930), T23 = toXZ(2.0232, 45.3150);
export const RW = { x: T05.x, z: T05.z, len: Math.hypot(T23.x - T05.x, T23.z - T05.z), w: 45 };
RW.hdg = Math.atan2(T23.x - T05.x, -(T23.z - T05.z));
RW.dx = Math.sin(RW.hdg); RW.dz = -Math.cos(RW.hdg); RW.nx = -Math.cos(RW.hdg); RW.nz = -Math.sin(RW.hdg);
export const rw = (u, v) => ({ x: RW.x + RW.dx * u + RW.nx * v, z: RW.z + RW.dz * u + RW.nz * v });
export const toUV = (x, z) => { const px = x - RW.x, pz = z - RW.z; return { u: px * RW.dx + pz * RW.dz, v: px * RW.nx + pz * RW.nz }; };

let seed = 20261212;
export const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- coastline (SW → NE), ocean lies to the south-east ----------
const L = (a, b) => toXZ(a, b);
// real coastline (OpenStreetMap) joined to the national coast at both ends
export const COAST = [L(1.71, 44.77), L(1.86, 45.04), ...COAST_REAL, L(2.19, 45.60), L(2.30, 45.80)];
export const OCEAN = [...COAST, { x: 72000, z: 72000 }, { x: -59400, z: 72000 }];
export function coastPoint(x, inland = 0) { let b = null, bd = 1e9; for (let i = 1; i < COAST.length; i++) { const a = COAST[i - 1], c = COAST[i]; if ((a.x - x) * (c.x - x) > 0) continue; const t = (x - a.x) / (c.x - a.x || 1), z = a.z + (c.z - a.z) * t, l = Math.hypot(c.x - a.x, c.z - a.z) || 1; if (z < bd) { bd = z; b = { x: x + (c.z - a.z) / l * inland * Math.sign(c.x - a.x), z: z - Math.abs(c.x - a.x) / l * inland, dx: (c.x - a.x) / l, dz: (c.z - a.z) / l }; } } return b; }

function inPoly(p, x, z) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c;
  }
  return c;
}
const ZLO = new Map(); for (let i = 1; i < COAST.length; i++) { const a = COAST[i - 1], b = COAST[i]; for (let k = Math.floor(Math.min(a.x, b.x) / 500); k <= Math.floor(Math.max(a.x, b.x) / 500); k++) { const q = ZLO.get(k) || [1e9, -1e9]; q[0] = Math.min(q[0], a.z, b.z); q[1] = Math.max(q[1], a.z, b.z); ZLO.set(k, q); } }
export const isWater = (x, z) => { const q = ZLO.get(Math.floor(x / 500)); if (q) { if (z < q[0]) return false; if (z > q[1] && z < 60000) return true; } return inPoly(OCEAN, x, z); };
export function inAirport(x, z) { const { u, v } = toUV(x, z); return u > -520 && u < 3720 && v > -420 && v < 780; }
export function isPaved(x, z) {
  const { u, v } = toUV(x, z);
  if (u > -70 && u < RW.len + 70 && Math.abs(v) < 30) return true;
  if (u > -30 && u < RW.len + 30 && Math.abs(v - 180) < 17) return true;
  for (const c of [40, 1590, RW.len - 40]) if (Math.abs(u - c) < 17 && v > 0 && v < 185) return true;
  if (u > 1290 && u < 1910 && v > 186 && v < 428) return true;
  if (u > 2190 && u < 3560 && v > 186 && v < 425) return true;
  if (v >= 425 && v < 476 && ((u > 2565 && u < 2625) || [3000, 3120, 3240, 3360].some(c => Math.abs(u - c) < 11.5))) return true;
  return false;
}

// ---------- named places (positions from OpenStreetMap) ----------
const at = (n, x, z) => ({ name: n, x, z });
export const PLACES = [
  { name: 'Aden Adde International Airport', ...rw(1600, 440) }, at('Lido Beach', 6280, -2650), at('Hamar Weyne Old Town', 4120, -2300), at('Port of Mogadishu', 3600, -1290), at('Bakara Market', 2030, -3560), at('Villa Somalia', 3649, -2992), at('KM4 Junction', 743, -1953),
  at('Mogadishu Stadium', 3500, -5923), at('Mosque of Islamic Solidarity', 3419, -2853), at('Mogadishu Cathedral', 4183, -2417), at('Shangani Lighthouse', 4438, -2020), at('Urubu Hotel', 4438, -2286), at('Daljirka Dahsoon', 4227, -2782), at('Taalada Sayyidka', 2864, -2539),
  at('National Theatre', 3724, -2601), at('Federal Parliament', 3043, -2566), at('City Hall', 4207, -2293), at('Sinai Junction', 3967, -4139), at('Ex-Control Afgooye', -2374, -3424), at('Banadir Junction', -350, -2293), { name: 'Jazeera Beach', ...coastPoint(-6400, 40) },
];
export const DISTRICTS = [['Hamar Weyne', 3990, -2120], ['Hamar Jajab', 2796, -1675], ['Shangani', 4780, -2437], ['Abdiaziz', 6100, -2925], ['Bondhere', 4242, -3517], ['Waberi', 1970, -1888], ['Hodan', 228, -2761], ['Wadajir', -2092, -1354], ['Dharkenley', -4425, -1930],
  ['Hawl Wadaag', 2163, -3913], ['Wardhigley', 3104, -4254], ['Yaqshid', 4553, -4840], ['Karaan', 7292, -4291], ['Shibis', 5117, -3720], ['Heliwaa', 9197, -7720], ['Kaxda', -7799, -1766], ['Daynile', -2078, -5624]].map(([n, x, z]) => at(n, x, z));
const TERM_GATE = rw(1600, 700);
export const JAZ = (() => { const p = coastPoint(-6400); return { x: p.x - RW.nx * 330, z: p.z - RW.nz * 330 }; })();
const NICE_ORDER = ['Maka Al Mukarama Road', 'Airport Road', 'Lido Road', 'Wadnaha Road', 'Sodonka Road'];
const NICE = { 'Makka Al-mukarama': 'Maka Al Mukarama Road', 'Jidka Sodonka': 'Sodonka Road', 'Wadada Afgooye': 'Afgooye Road', 'Wadada Liido': 'Lido Road', 'Balad Road': 'Balcad Road', 'Garoonka Diyaaradaha': 'Airport Road', 'W. Jamaal Cabdi-Naasir': 'Jamaal Cabdi Naasir Street', 'Corso de la Republica / Corso Somalia': 'Corso Somalia', 'Sinay Road': 'Sinai Road', '21st October Road': '21 October Road (Warshadaha)', 'W. Waabari': 'Waaberi Road', 'Via General Daoud': 'General Daauud Road', 'Digfer Road': 'Digfeer Road' };
export const STREETS = (() => { const m = new Map(); for (const r of MAJOR) { if (!r.name || /[\u0600-\u06ff]/.test(r.name)) continue; let l = 0; for (let i = 1; i < r.pts.length; i++) l += Math.hypot(r.pts[i].x - r.pts[i - 1].x, r.pts[i].z - r.pts[i - 1].z); const n = NICE[r.name] || r.name, q = m.get(n); if (l > 420 && (!q || q.l < l)) m.set(n, { name: n, pts: r.pts, l }); } return [...m.values()].sort((a, b) => (NICE_ORDER.indexOf(b.name) < 0 ? 0 : 1) - (NICE_ORDER.indexOf(a.name) < 0 ? 0 : 1) || b.l - a.l); })();
export const mainRoadDist = (x, z) => majorDist(x, z);
// ---------- procedural city (grid aligned with the coast / runway frame) ----------
export const CELL = 100;
export const city = { blocks: [], bld: [], grid: new Map(), trees: [], palms: [], mosques: [], tanks: [], balc: [], stairs: [], awn: [], roofs: [] };
const key = (iu, iv) => iu * 1000000 + iv;
export function addCollider(b) {
  const i0 = Math.floor(b.u0 / CELL), i1 = Math.floor(b.u1 / CELL), j0 = Math.floor(b.v0 / CELL), j1 = Math.floor(b.v1 / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); if (!city.grid.has(k)) city.grid.set(k, []); city.grid.get(k).push(b); }
}
export const EXT = []; // extra colliders (hotels)
export function hitBox(x, y, z, r, lists, skipPlanes) {
  if (lists && cityHit(x, y, z, r)) return true; if (lists) for (const f of EXT) if (f(x, y, z, r)) return true;
  const { u, v } = toUV(x, z), iu = Math.floor(u / CELL), iv = Math.floor(v / CELL);
  for (let i = iu - 1; i <= iu + 1; i++) for (let j = iv - 1; j <= iv + 1; j++) {
    const a = city.grid.get(key(i, j)); if (!a) continue;
    for (const b of a) if ((lists || b.kind !== 'city') && !(skipPlanes ? b.kind === 'plane' || b.kind === 'solid' : b.kind === 'walk') && u > b.u0 - r && u < b.u1 + r && v > b.v0 - r && v < b.v1 + r && (b.kind === 'walk' ? y : y - 2.4) < b.h) return true;
  }
  return false;
}
// landmark sites kept free of generated buildings
CLEAR.push([3419, -2853, 62], [3649, -2992, 40], [4438, -2020, 16], [4227, -2782, 24], [2864, -2539, 24], [743, -1953, 26], [3500, -5923, 128], [4183, -2417, 40], [4438, -2286, 46], [4427, -2344, 14], [-350, -2293, 20], [6411, -2768, 22], [3602, -1330, 60]);
export const LIDO_HOTELS = [[5905, 20], [6040, 34], [6165, 26], [6255, 42], [6470, 30], [6560, 24]].map(([x, h]) => { const p = coastPoint(x, 64); CLEAR.push([p.x, p.z, 19]); return { ...p, h }; });
export function genCity() {}
export function genPalms() {
  for (let x = 5850; x < 10500; x += 17) { const p = coastPoint(x, 30 + rnd() * 34); if (p && rnd() < (x < 7200 ? .75 : .35) && !isWater(p.x, p.z)) city.palms.push([p.x, 0, p.z, rnd() * 6, .85 + rnd() * .4]); }
  for (let x = -7600; x < -5200; x += 24) { const p = coastPoint(x, 45 + rnd() * 70); if (p && rnd() < .6 && !isWater(p.x, p.z)) city.palms.push([p.x, 0, p.z, rnd() * 6, .8 + rnd() * .4]); }
  for (const [cx, cz, n, r] of [[3649, -2992, 26, 90], [2864, -2539, 10, 34], [4227, -2782, 12, 40], [3419, -2853, 16, 75]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = r * (.8 + rnd() * .2); city.palms.push([cx + Math.cos(a) * q, 0, cz + Math.sin(a) * q, rnd() * 6, .8 + rnd() * .3]); }
  for (let u = 1300; u < 1900; u += 26) { const p = rw(u, 531); city.palms.push([p.x, 0, p.z, u, 1]); }
}

// ---------- ground textures ----------
const BLOBS = [];
{
  let s2 = 777; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
  const cols = ['rgba(176,132,88,', 'rgba(214,192,152,', 'rgba(150,140,98,', 'rgba(190,150,105,', 'rgba(128,124,84,'];
  for (let i = 0; i < 2600; i++) BLOBS.push([-45000 + r2() * 90000, -45000 + r2() * 90000, 500 + r2() * 2600, cols[Math.floor(r2() * 5)]]);
  for (let i = 0; i < 520; i++) BLOBS.push([-6000 + r2() * 19000, -13000 + r2() * 19000, 200 + r2() * 1100, cols[Math.floor(r2() * 5)]]);
}
function frameTf(ctx, X0, Z0, s) { // runway frame (u,v) metres → canvas
  ctx.setTransform(RW.dx * s, RW.dz * s, RW.nx * s, RW.nz * s, (RW.x - X0) * s, (RW.z - Z0) * s);
}
function path(ctx, pts, close) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); if (close) ctx.closePath(); }
export function paintGround(cv, X0, Z0, X1, fine) {
  const ctx = cv.getContext('2d'), W = cv.width, s = W / (X1 - X0);
  const wt = () => ctx.setTransform(s, 0, 0, s, -X0 * s, -Z0 * s);
  const ext = X1 - X0;
  ctx.fillStyle = '#c6a97e'; ctx.fillRect(0, 0, W, W);
  wt();
  // large tonal variation (reddish dunes inland, lighter coastal sand, scrub) — same world-space blobs for every texture
  for (const [x, z, r, col] of BLOBS) {
    if (x + r < X0 || x - r > X1 || z + r < Z0 || z - r > Z0 + ext) continue;
    const g = ctx.createRadialGradient(x, z, 0, x, z, r); g.addColorStop(0, col + '0.38)'); g.addColorStop(1, col + '0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, z - r, r * 2, r * 2);
  }
  // scrub & acacia dots
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const nd = fine ? 70000 : 22000;
  for (let i = 0; i < nd; i++) {
    const t = rnd();
    ctx.fillStyle = t < 0.5 ? 'rgba(98,104,64,0.38)' : t < 0.8 ? 'rgba(120,96,64,0.18)' : 'rgba(236,222,190,0.2)';
    const r = 0.6 + rnd() * (fine ? 2.2 : 1.4);
    ctx.fillRect(rnd() * W, rnd() * W, r, r);
  }
  wt();
  // beach
  ctx.lineJoin = ctx.lineCap = 'round';
  path(ctx, COAST); ctx.strokeStyle = '#eadcbc'; ctx.lineWidth = 110; ctx.stroke();
  // city fabric: sandy plots and every mapped street
  paintBlocks(ctx, fine ? '#c9b28a' : '#bda888'); paintRoads(ctx, fine ? 4 : 2);
  frameTf(ctx, X0, Z0, s);
  // airport grounds
  ctx.fillStyle = '#cdbc93'; ctx.fillRect(-520, -420, 4240, 1200);
  ctx.strokeStyle = '#8f8471'; ctx.lineWidth = 8; ctx.strokeRect(-520, -420, 4240, 1200);
  const ins = fine ? 9 : 0;
  ctx.fillStyle = fine ? '#8d8676' : '#5d5d5f';
  ctx.fillRect(-70 + ins, -30 + ins, RW.len + 140 - 2 * ins, 60 - 2 * ins); ctx.fillRect(-30 + ins, 163 + ins, RW.len + 60 - 2 * ins, 34 - 2 * ins);
  for (const c of [40, 1590, RW.len - 40]) ctx.fillRect(c - 17 + ins, ins, 34 - 2 * ins, 185 - ins);
  ctx.fillStyle = '#64676b'; ctx.fillRect(1290 + ins, 186 + ins, 620 - 2 * ins, 242 - 2 * ins);
  ctx.fillStyle = '#a3a8ab'; ctx.fillRect(1525, 440, 150, 46); ctx.fillRect(1472, 450, 53, 36); ctx.fillRect(1690, 452, 62, 34); ctx.fillStyle = '#6a6c70'; ctx.fillRect(1430, 510, 360, 22); ctx.fillRect(1450, 532, 210, 80);
  ctx.fillStyle = '#86888a'; ctx.fillRect(2190 + ins, 186 + ins, 1370 - 2 * ins, 239 - 2 * ins);
  for (const c of [3000, 3120, 3240, 3360]) ctx.fillRect(c - 12, 420, 24, 56); ctx.fillRect(2565, 420, 60, 70);
  wt();
  for (const [x, z, r] of [[3649, -2992, 95], [3040, -2480, 60], [5650, -2300, 90], [4183, -2417, 0]]) { const g = ctx.createRadialGradient(x, z, 0, x, z, r + 1); g.addColorStop(0, 'rgba(112,128,72,.75)'); g.addColorStop(1, 'rgba(112,128,72,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, z, r, 0, 7); ctx.fill(); }
  // ocean
  path(ctx, OCEAN, true); ctx.fillStyle = '#0f4f78'; ctx.fill();
  ctx.save(); path(ctx, OCEAN, true); ctx.clip();
  const bands = 22;
  for (let i = 0; i < bands; i++) {
    const f = i / (bands - 1), w = 1800 * Math.pow(1 - f, 2.2) + 30;
    const r = Math.round(16 + f * 120), g = Math.round(90 + f * 125), b = Math.round(138 + f * 62);
    path(ctx, COAST); ctx.strokeStyle = `rgba(${r},${g},${b},0.22)`; ctx.lineWidth = w; ctx.stroke();
  }
  path(ctx, COAST); ctx.strokeStyle = 'rgba(250,253,255,0.85)'; ctx.lineWidth = fine ? 7 : 20; ctx.stroke();
  { const g = ctx.createRadialGradient(JAZ.x, JAZ.z, 30, JAZ.x, JAZ.z, 380); g.addColorStop(0, 'rgba(92,214,214,0.95)'); g.addColorStop(0.8, 'rgba(70,190,200,0.9)'); g.addColorStop(1, 'rgba(70,190,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(JAZ.x, JAZ.z, 380, 0, 7); ctx.fill(); }
  ctx.restore();
  // harbour mole and quay (concrete)
  path(ctx, [{ x: 3309, z: -985 }, { x: 3560, z: -905 }, { x: 4185, z: -1163 }]); ctx.strokeStyle = '#a7a196'; ctx.lineWidth = 22; ctx.stroke(); path(ctx, [{ x: 3405, z: -1175 }, { x: 3690, z: -1392 }]); ctx.lineWidth = 46; ctx.stroke();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- canvas helpers ----------
export function canvasTex(cv, srgb = true) { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
export function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export function detailTex() {
  const c = mkCanvas(256, 256), x = c.getContext('2d'), id = x.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = 150 + rnd() * 90 + (rnd() < 0.04 ? -60 : 0); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  x.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function groundMat(tex, rep, dtex, roof, rad) {
  const m = new THREE.MeshLambertMaterial({ map: tex });
  m.onBeforeCompile = sh => {
    sh.uniforms.dTex = { value: dtex }; if (roof) { sh.uniforms.rTex = { value: roof }; sh.uniforms.rR = { value: rad }; }
    sh.fragmentShader = 'uniform sampler2D dTex;\n' + (roof ? 'uniform sampler2D rTex; uniform float rR;\n' : '') + sh.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>\n float dA = texture2D(dTex, vMapUv * ${rep.toFixed(1)}).r, dB = texture2D(dTex, vMapUv.yx * ${(rep * 0.131).toFixed(2)} + 0.37).r; diffuseColor.rgb *= mix(0.80, 1.16, dA) * mix(0.90, 1.08, dB);` + (roof ? `\n vec4 rf = texture2D(rTex, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, rf.rgb / max(rf.a, 0.02) * 0.92, clamp(rf.a, 0.0, 1.0) * smoothstep(rR * 0.80, rR * 1.0, vFogDepth));` : ''));
  };
  m.customProgramCacheKey = () => 'gnd' + rep.toFixed(1) + (roof ? 'r' : '');
  return m;
}

export function buildGround(scene, renderer, q) {
  const maxT = renderer.capabilities.maxTextureSize, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const dt = detailTex();
  // fine: city + airport
  const FX0 = -9600, FZ0 = -13400, FX1 = 14600;
  const fs = Math.min({ low: 2048, medium: 3072, high: 4096 }[q], maxT);
  const fc = mkCanvas(fs, fs); paintGround(fc, FX0, FZ0, FX1, true);
  const ft = canvasTex(fc); ft.anisotropy = aniso;
  const rs = Math.min({ low: 1024, medium: 2048, high: 4096 }[q], maxT), rc = mkCanvas(rs, rs), rx = rc.getContext('2d'); paintRoofs(rx, rs / (FX1 - FX0), FX0, FZ0); { const k = rs / (FX1 - FX0); rx.globalCompositeOperation = 'destination-out'; rx.setTransform(k, 0, 0, k, -FX0 * k, -FZ0 * k); path(rx, OCEAN, true); rx.fill(); rx.setTransform(1, 0, 0, 1, 0, 0); } const rt_ = canvasTex(rc); rt_.anisotropy = aniso;
  const fg = new THREE.PlaneGeometry(FX1 - FX0, FX1 - FX0); fg.rotateX(-Math.PI / 2);
  const fm = new THREE.Mesh(fg, groundMat(ft, (FX1 - FX0) / 34, dt, rt_, { low: 1200, medium: 2400, high: 3800 }[q]));
  fm.position.set((FX0 + FX1) / 2, 0, FZ0 + (FX1 - FX0) / 2); fm.renderOrder = -2; scene.add(fm);
  // coarse: region
  const CX0 = -45000, CZ0 = -45000, CX1 = 45000;
  const cs = q === 'low' ? 512 : 1024, cc = mkCanvas(cs, cs); paintGround(cc, CX0, CZ0, CX1, false);
  const ct = canvasTex(cc); ct.anisotropy = aniso;
  const cg = new THREE.PlaneGeometry(CX1 - CX0, CX1 - CX0); cg.rotateX(-Math.PI / 2);
  const cm = new THREE.Mesh(cg, groundMat(ct, (CX1 - CX0) / 60, dt));
  cm.position.set(0, -0.6, 0); cm.renderOrder = -3; cm.material.depthWrite = false; scene.add(cm);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(8000000, 8000000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#0a4a73' }));
  sea.position.y = -1.6; sea.renderOrder = -5; sea.material.depthWrite = false; scene.add(sea);
  return { sea, fine: { canvas: fc, X0: FX0, Z0: FZ0, X1: FX1 }, coarse: { canvas: cc, X0: CX0, Z0: CZ0, X1: CX1 } };
}

// ---------- buildings ----------
export const BUILD_NIGHT = NIGHT;
let blockedFn = null;
export function buildCity(scene, q) {
  setLifeQuality(q);
  const roads = buildRoads(scene, q === 'low'); blockedFn = (x, z, r) => cityHit(x, 1, z, r) || inAirport(x, z) || isWater(x, z);
  const c = createCity(scene, q, tileProps(q, blockedFn));
  return { roads, get visible() { return c.group.visible; }, set visible(v) { c.group.visible = v; }, update: c.update, get pending() { return c.pending; }, live: c.live, R: c.R };
}

// ---------- airport ----------
function place(obj, u, v, y = 0, rot = 0) { const p = rw(u, v); obj.position.set(p.x, y, p.z); obj.rotation.y = -RW.hdg + rot; return obj; }
function strip(u0, u1, v0, v1, y, mat) { // geometry x = across (−v), y→ along u
  const g = new THREE.PlaneGeometry(v1 - v0, u1 - u0); g.rotateX(-Math.PI / 2);
  return place(new THREE.Mesh(g, mat), (u0 + u1) / 2, (v0 + v1) / 2, y);
}
function runwayTex(maxT, q) {
  const H = Math.min(q === 'low' ? 4096 : 8192, maxT), W = 256, c = mkCanvas(W, H), x = c.getContext('2d');
  const kx = W / 52, ky = H / (RW.len + 140);
  x.fillStyle = '#3d3d40'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 6); }
  // u measured from runway 05 threshold, texture covers u = -70 … len+70
  x.setTransform(kx, 0, 0, ky, W / 2, H - 70 * ky); // (acr, -u)
  x.fillStyle = 'rgba(20,20,22,0.35)';
  for (let i = 0; i < 140; i++) { const u = 250 + rnd() * 700, uu = RW.len - 250 - rnd() * 700; x.fillRect(-6 + rnd() * 12, -u, 0.6 + rnd() * 1.2, -(10 + rnd() * 40)); x.fillRect(-6 + rnd() * 12, -uu, 0.6 + rnd(), -(10 + rnd() * 40)); }
  x.fillStyle = '#f2f2ee';
  x.fillRect(-22.5, -RW.len, 0.9, RW.len); x.fillRect(21.6, -RW.len, 0.9, RW.len);
  for (let u = 92; u < RW.len - 92; u += 50) x.fillRect(-0.45, -(u + 30), 0.9, 30);
  const end = () => {
    for (let i = 0; i < 6; i++) { x.fillRect(1.7 + i * 3.4, -36, 1.8, 30); x.fillRect(-3.5 - i * 3.4, -36, 1.8, 30); }
    x.fillRect(-22.5, -3, 45, 1.6); // threshold bar
    x.save(); x.font = '800 100px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.translate(0, -48); x.scale(0.12, 0.2);
    x.fillText(x.__num, 0, 0); x.restore();
    for (const [u, n] of [[150, 3], [450, 2], [600, 2], [750, 1], [900, 1]]) for (let k = 0; k < n; k++) { x.fillRect(6 + k * 3, -(u + 22), 1.8, 22); x.fillRect(-7.8 - k * 3, -(u + 22), 1.8, 22); }
    x.fillRect(5.5, -(300 + 50), 8, 50); x.fillRect(-13.5, -(300 + 50), 8, 50);
    // (no other markings)
  };
  x.__num = '05'; end();
  x.save(); x.translate(0, -RW.len); x.rotate(Math.PI); x.__num = '23'; end(); x.restore();
  x.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}
function taxiTex() {
  const c = mkCanvas(64, 128), x = c.getContext('2d');
  x.fillStyle = '#4a4a4c'; x.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 300; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; x.fillRect(rnd() * 64, rnd() * 128, 1, 2); }
  x.fillStyle = '#e3b324'; x.fillRect(31, 0, 2.2, 128);
  x.fillStyle = '#d9a91f'; x.fillRect(2, 0, 1.4, 128); x.fillRect(60.6, 0, 1.4, 128);
  const t = canvasTex(c); t.wrapT = THREE.RepeatWrapping; return t;
}
function apronTex(k = 1) {
  const c = mkCanvas(1024 * k, 512 * k), x = c.getContext('2d'); x.scale(k, k); // 620 m (u) × 242 m (v): canvas x = u, y = v (flipped below)
  x.fillStyle = '#5e6165'; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${rnd() < .6 ? '20,20,22' : '190,190,186'},${.05 + rnd() * .07})`; x.lineWidth = 1 + rnd() * 2.5; const y = rnd() * 512, a = rnd() * 1024; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a + 100, y + (rnd() - .5) * 60, a + 160 + rnd() * 200, y + (rnd() - .5) * 90); x.stroke(); }
  for (let i = 0; i < 6000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'; x.fillRect(rnd() * 1024, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
  x.strokeStyle = 'rgba(0,0,0,0.13)'; x.lineWidth = .5;
  for (let i = 0; i < 1024; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); }
  for (let j = 0; j < 512; j += 12) { x.beginPath(); x.moveTo(0, j); x.lineTo(1024, j); x.stroke(); }
  const ku = 1024 / 620, kv = 512 / 242;
  x.strokeStyle = '#e3b324'; x.lineWidth = 1;
  for (const su of [70, 190, 310, 430, 550]) { // stands: lead-in lines from taxiway edge to stop bar near terminal
    x.beginPath(); x.moveTo(su * ku, 0); x.lineTo(su * ku, (215) * kv); x.stroke();
    x.beginPath(); x.moveTo((su - 6) * ku, 200 * kv); x.lineTo((su + 6) * ku, 200 * kv); x.stroke();
    x.strokeStyle = '#d24b3c'; x.strokeRect((su - 22) * ku, 120 * kv, 44 * ku, 98 * kv); x.strokeStyle = '#e3b324';
  }
  x.beginPath(); x.moveTo(0, 12 * kv); x.lineTo(1024, 12 * kv); x.stroke();
  return c;
}
function signTex(text, w, h, bg, fg, font) {
  const c = mkCanvas(w, h), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2); return canvasTex(c);
}
function facadeTex() {
  const c = mkCanvas(2048, 128), x = c.getContext('2d');
  x.fillStyle = '#eef1f4'; x.fillRect(0, 0, 2048, 128);
  const g = x.createLinearGradient(0, 30, 0, 110); g.addColorStop(0, '#2b5a7d'); g.addColorStop(1, '#173a57');
  x.fillStyle = g; x.fillRect(0, 34, 2048, 78);
  x.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 2048; i += 24) x.fillRect(i, 34, 2, 78);
  x.fillRect(0, 70, 2048, 2);
  x.fillStyle = '#0d4fa3'; x.font = '800 24px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('ADEN ADDE INTERNATIONAL AIRPORT  •  MOGADISHU', 1024, 18);
  return canvasTex(c);
}
export function buildAirport(scene, renderer, q) {
  const maxT = renderer.capabilities.maxTextureSize, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const out = { colliders: [], pave: [] };
  const rt = canvasTex(runwayTex(maxT, q)); rt.anisotropy = aniso;
  const rg = new THREE.PlaneGeometry(52, RW.len + 140); rg.rotateX(-Math.PI / 2);
  scene.add(place(new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: rt, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })), RW.len / 2, 0, 0.14));
  const tt = taxiTex(); tt.anisotropy = aniso;
  const tmat = len => { const t = tt.clone(); t.needsUpdate = true; t.repeat.set(1, len / 40); return new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); };
  { const m = tmat(RW.len + 60); out.pave.push(m); scene.add(strip(-30, RW.len + 30, 163, 197, 0.08, m)); }
  for (const c of [40, 1590, RW.len - 40]) {
    const g = new THREE.PlaneGeometry(185, 34); g.rotateX(-Math.PI / 2); // along v
    const t = tt.clone(); t.needsUpdate = true; t.repeat.set(1, 185 / 40); t.rotation = 0;
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    // orient: geometry y→ along v; rotate an extra 90° so its long side follows v
    const gg = new THREE.PlaneGeometry(34, 185); gg.rotateX(-Math.PI / 2);
    const mm = new THREE.Mesh(gg, m.material); place(mm, c, 92, 0.1, Math.PI / 2); scene.add(mm);
  }
  const at = canvasTex(apronTex(q === 'low' ? 1 : 2)); at.anisotropy = aniso;
  const ag = new THREE.PlaneGeometry(620, 242); ag.rotateX(-Math.PI / 2);
  // apron canvas x = u, canvas top (v=1 → −z local) = v near taxiway: rotate so local −z points along −v
  const apron = new THREE.Mesh(ag, new THREE.MeshLambertMaterial({ map: at, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  place(apron, 1600, 307, 0.09, -Math.PI / 2); scene.add(apron); out.apron = apron.material;
  // runway edge & threshold lights
  const lg = new THREE.SphereGeometry(0.4, 6, 4);
  const lights = [];
  for (let u = 0; u <= RW.len; u += 60) { lights.push([u, 23.5, '#fff6d8'], [u, -23.5, '#fff6d8']); }
  for (let v = -21; v <= 21; v += 3) { lights.push([-3, v, '#3dff7a'], [RW.len + 3, v, '#ff3b30']); lights.push([RW.len + 3 + 0.01, v, '#3dff7a']); }
  for (let u = 0; u <= RW.len; u += 120) lights.push([u, 163, '#3a7bff'], [u, 197, '#3a7bff']);
  const lm = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: '#ffffff' }), lights.length);
  const o = new THREE.Object3D(), col = new THREE.Color();
  lights.forEach(([u, v, c], i) => { const p = rw(u, v); o.position.set(p.x, 0.5, p.z); o.updateMatrix(); lm.setMatrixAt(i, o.matrix); lm.setColorAt(i, col.set(c)); });
  scene.add(lm);
  // approach lights for 05
  for (let u = -60; u >= -900; u -= 60) { const b = place(new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#fff2c4' })), u, 0, 0.6); scene.add(b); }

  const white = new THREE.MeshLambertMaterial({ color: '#eef1f3' }), roof = new THREE.MeshLambertMaterial({ color: '#b9c0c6' }), glass = new THREE.MeshLambertMaterial({ color: '#2d5675' });
  // control tower
  const tw = new THREE.Group();
  tw.add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 36, 16), white).translateY(18));
  tw.add(new THREE.Mesh(new THREE.CylinderGeometry(6.5, 5, 5, 12), glass).translateY(38.5));
  tw.add(new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.8, 12), white).translateY(41.4));
  tw.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 8), roof).translateY(45.5));
  scene.add(place(tw, 1880, 520));
  out.tower = rw(1880, 520); out.colliders.push({ u0: 1873, u1: 1887, v0: 513, v1: 527, h: 46 });
  // modern Air Force hangars (curved roofs, glazed doors)
  { const ft = (() => { const c = mkCanvas(512, 256), x = c.getContext('2d'); x.fillStyle = '#dfe3e6'; x.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#8e9aa4' : '#9ba7b0'; x.fillRect(16 + i * 60, 70, 56, 186); x.fillStyle = 'rgba(30,50,70,0.55)'; for (let k = 0; k < 4; k++) x.fillRect(22 + i * 60, 80 + k * 14, 44, 8); }
      x.fillStyle = '#2b4a66'; x.fillRect(0, 22, 512, 30); return canvasTex(c); })();
    const fm = new THREE.MeshLambertMaterial({ map: ft }), wm = new THREE.MeshLambertMaterial({ color: '#d7dbde' }), rm = new THREE.MeshLambertMaterial({ color: '#b9c1c7', side: THREE.DoubleSide });
    for (const [u, wd] of [[2250, 70], [2340, 70], [2440, 50]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(wd, 15, 80), [wm, wm, wm, wm, fm, wm]); scene.add(place(b, u, 470, 7.5, Math.PI / 2));
      const roofc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 80, 24, 1, true, Math.PI / 2, Math.PI), rm); roofc.rotation.x = Math.PI / 2; roofc.scale.set(wd / 2, 1, 4.5);
      const gb = new THREE.Mesh(new THREE.CircleGeometry(1, 24, 0, Math.PI), rm); gb.scale.set(wd / 2, 4.5, 1); gb.position.z = 40; const gb2 = gb.clone(); gb2.position.z = -40;
      const rg = new THREE.Group(); rg.add(roofc, gb, gb2); scene.add(place(rg, u, 470, 15, Math.PI / 2));
      out.colliders.push({ u0: u - wd / 2, u1: u + wd / 2, v0: 430, v1: 510, h: 19 });
    }
  }
  // ---- airport life: windsock, signs, fence, ground vehicles, car park, ILS ----
  const ws = new THREE.Group(); ws.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 8, 6), roof).translateY(4));
  const sock = new THREE.Group(); sock.position.y = 7.6; ws.add(sock);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.55 - i * 0.07, 0.48 - i * 0.07, 0.9, 10, 1, true).rotateZ(Math.PI / 2), new THREE.MeshLambertMaterial({ color: i % 2 ? '#ffffff' : '#f26b1d', side: THREE.DoubleSide })); s.position.x = 0.5 + i * 0.9; sock.add(s); }
  const wsp = rw(330, 120); ws.position.set(wsp.x, 0, wsp.z); scene.add(ws); out.windsock = sock;
  const ws2 = ws.clone(); const wsp2 = rw(RW.len - 330, 120); ws2.position.set(wsp2.x, 0, wsp2.z); scene.add(ws2); out.windsock2 = ws2.children[1];
  const signMat = (t, bg, fg) => new THREE.MeshBasicMaterial({ map: signTex(t, 256, 96, bg, fg, '800 60px Inter, Arial, sans-serif') });
  const sign2 = (t, bg, fg, u, v, rot) => { const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.3), [roof, roof, roof, roof, signMat(t, bg, fg), signMat(t, bg, fg)]); place(m, u, v, 1.0, rot); scene.add(m); };
  for (const [c, n] of [[40, 'A1'], [1590, 'A2'], [RW.len - 40, 'A3']]) { sign2(n, '#f2c230', '#111111', c + 24, 150, 0); sign2('05-23', '#c8102e', '#ffffff', c - 24, 45, 0); }
  const fenceM = new THREE.MeshLambertMaterial({ color: '#9aa0a6' });
  for (const [u0, v0, u1, v1] of [[-480, -300, 3680, -300], [-480, 760, 3680, 760], [-480, -300, -480, 760], [3680, -300, 3680, 760]]) {
    const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / 80), ps = []; for (let i = 0; i < n; i++) { const t = (i + .5) / n, U = u0 + (u1 - u0) * t, V = v0 + (v1 - v0) * t, p = rw(U, V); if (v0 === 760 && Math.abs(U - 1712) < 45) continue; if (!isWater(p.x, p.z) && !isWater(rw(U - 40, V - 40).x, rw(U - 40, V - 40).z)) ps.push([U, V]); } const fm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 2.6, L / n), fenceM, Math.max(1, ps.length)), fo = new THREE.Object3D(); ps.forEach(([U, V], i) => { place(fo, U, V, 1.3, u0 === u1 ? Math.PI / 2 : 0); fo.updateMatrix(); fm.setMatrixAt(i, fo.matrix); }); fm.count = ps.length; fm.computeBoundingSphere(); scene.add(fm); }
  const veh = [], vc = [];
  const addV = (u, v, sx, sy, sz, col, rot = 0) => { veh.push([u, v, sx, sy, sz, rot]); vc.push(col); };
  addV(1860, 380, 2.5, 3.2, 8, '#c8102e'); addV(1340, 390, 2.5, 3.0, 8, '#f4f4f2');
  const vm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#ffffff' }), veh.length), vo = new THREE.Object3D(), vcol = new THREE.Color();
  veh.forEach(([u, v, sx, sy, sz, rot], i) => { const p = rw(u, v); vo.position.set(p.x, 0.1, p.z); vo.rotation.set(0, -RW.hdg + rot, 0); vo.scale.set(sx, sy, sz); vo.updateMatrix(); vm.setMatrixAt(i, vo.matrix); vm.setColorAt(i, vcol.set(vc[i])); out.colliders.push({ u0: u - Math.max(sx, sz) / 2, u1: u + Math.max(sx, sz) / 2, v0: v - Math.max(sx, sz) / 2, v1: v + Math.max(sx, sz) / 2, h: sy }); });
  vm.instanceMatrix.needsUpdate = true; vm.instanceColor.needsUpdate = true; vm.computeBoundingSphere(); scene.add(vm);
  for (let i = -2; i <= 2; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), roof); scene.add(place(a, RW.len + 280, i * 5, 1.1)); }
  // fuel farm & fire station
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 10, 18), white); scene.add(place(t, 2700 + (i % 2) * 26, 520 + Math.floor(i / 2) * 26, 5)); }
  const fs = new THREE.Mesh(new THREE.BoxGeometry(26, 8, 40), new THREE.MeshLambertMaterial({ color: '#c8473f' })); scene.add(place(fs, 1250, 380, 4));
  out.colliders.push({ u0: 2680, u1: 2750, v0: 500, v1: 560, h: 10 }, { u0: 1230, u1: 1270, v0: 367, v1: 393, h: 8 });
  // ---- Somali Air Force apron: helipads, hangars, flags ----
  { const c = mkCanvas(1440, 478), x = c.getContext('2d'), sx = 2; x.fillStyle = '#8b8d8f'; x.fillRect(0, 0, 1440, 478);
    for (let i = 0; i < 1440; i += 30) { x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(i, 0, 1, 478); } for (let j = 0; j < 478; j += 30) { x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(0, j, 1440, 1); }
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(40,40,40,${0.04 + rnd() * 0.06})`; x.beginPath(); x.arc(rnd() * 1440, rnd() * 478, 4 + rnd() * 20, 0, 7); x.fill(); }
    const U = u => (u - 2190) * sx, V = v => (v - 186) * sx;
    x.strokeStyle = '#e8c23a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, V(205)); x.lineTo(1440, V(205)); x.stroke();
    for (const u of [2610, 2700]) { x.beginPath(); x.moveTo(U(u), V(205)); x.lineTo(U(u), V(300)); x.stroke(); }
    for (const u of [2250, 2325, 2400]) { x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.arc(U(u), V(290), 26, 0, 7); x.stroke(); x.fillStyle = '#ffffff'; x.fillRect(U(u) - 11, V(290) - 14, 5, 28); x.fillRect(U(u) + 6, V(290) - 14, 5, 28); x.fillRect(U(u) - 6, V(290) - 2.5, 12, 5);
      x.strokeStyle = '#e8c23a'; x.lineWidth = 2; x.beginPath(); x.arc(U(u), V(290), 32, 0, 7); x.stroke(); }
    x.fillStyle = '#ffffff'; x.font = '800 26px Inter, Arial, sans-serif'; x.fillText('SOMALI AIR FORCE', U(2470), V(420));
    const t = canvasTex(c); t.anisotropy = aniso; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1;
    const g = new THREE.PlaneGeometry(720, 239); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); place(m, 2550, 305.5, 0.09, -Math.PI / 2); scene.add(m);
    const sgn = new THREE.Mesh(new THREE.PlaneGeometry(64, 5), new THREE.MeshLambertMaterial({ map: signTex('CIIDANKA CIRKA SOOMAALIYEED', 1400, 110, '#4189dd', '#ffffff', '800 64px Inter, Arial, sans-serif') }));
    scene.add(place(sgn, 2340, 429.4, 12, Math.PI / 2));
    const fc = mkCanvas(150, 100), fx = fc.getContext('2d'); fx.fillStyle = '#4189dd'; fx.fillRect(0, 0, 150, 100); fx.fillStyle = '#fff'; fx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 31; fx.lineTo(75 + Math.cos(a) * r, 53 + Math.sin(a) * r); } fx.fill();
    const fm = new THREE.MeshLambertMaterial({ map: canvasTex(fc), side: THREE.DoubleSide });
    for (const u of [2180, 2195, 2210]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 14, 6), roof); scene.add(place(pole, u, 430, 7)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3), fm); scene.add(place(fl, u + 2.4, 430, 12.3)); }
  }
  // ---- fighter apron, hardened aircraft shelters, maintenance hangar ----
  { const c = mkCanvas(1300, 478), x = c.getContext('2d'), sx = 2; x.fillStyle = '#8d8f91'; x.fillRect(0, 0, 1300, 478);
    for (let i = 0; i < 1300; i += 30) { x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(i, 0, 1, 478); } for (let j = 0; j < 478; j += 30) { x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(0, j, 1300, 1); }
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(40,40,40,${0.04 + rnd() * 0.06})`; x.beginPath(); x.arc(rnd() * 1300, rnd() * 478, 4 + rnd() * 18, 0, 7); x.fill(); }
    const U = u => (u - 2910) * sx, V = v => (v - 186) * sx;
    x.strokeStyle = '#e8c23a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, V(205)); x.lineTo(1300, V(205)); x.stroke();
    for (const u of [3000, 3120, 3240, 3360]) { x.beginPath(); x.moveTo(U(u), V(205)); x.lineTo(U(u), V(425)); x.stroke(); }
    for (const u of [2960, 3020, 3080, 3140]) { x.strokeStyle = '#f2f2f2'; x.lineWidth = 2; x.strokeRect(U(u) - 18, V(330) - 22, 36, 44); }
    x.fillStyle = '#ffffff'; x.font = '800 22px Inter, Arial, sans-serif'; x.fillText('QUICK REACTION ALERT', U(2940), V(372)); x.fillText('DIYAAR U AHAW', U(2960), V(388));
    const t = canvasTex(c); t.anisotropy = aniso; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1;
    const g = new THREE.PlaneGeometry(650, 239); g.rotateX(-Math.PI / 2);
    scene.add(place(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })), 3235, 305.5, 0.09, -Math.PI / 2)); }
  { const con = new THREE.MeshLambertMaterial({ color: '#a19e97', side: THREE.DoubleSide }), floor = new THREE.MeshLambertMaterial({ color: '#d2d0ca' }), lampM = new THREE.MeshBasicMaterial({ color: '#ffe7b0' });
    for (const u of [3000, 3120, 3240, 3360]) {
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 36, 22, 1, true, Math.PI / 2, Math.PI), con); arch.rotation.x = Math.PI / 2; arch.scale.set(1, 1, 0.85);
      const g = new THREE.Group(); g.add(arch); scene.add(place(g, u, 458, 0, Math.PI / 2));
      const back = new THREE.Mesh(new THREE.CircleGeometry(12, 22, 0, Math.PI), con); back.scale.y = 0.85; scene.add(place(back, u, 476, 0, Math.PI / 2));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(12, 0.9, 6, 22, Math.PI), con); rim.scale.y = 0.85; scene.add(place(rim, u, 440, 0, Math.PI / 2));
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(23, 36).rotateX(-Math.PI / 2), floor); scene.add(place(fl, u, 458, 0.11, Math.PI / 2));
      for (let k = 0; k < 4; k++) { const lp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.15, 0.5), lampM); scene.add(place(lp, u, 446 + k * 9, 9.6, Math.PI / 2)); }
      for (const s of [-1, 1]) { const lp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 24), lampM); scene.add(place(lp, u + s * 8, 458, 6.5, Math.PI / 2)); }
      out.colliders.push({ u0: u - 12.6, u1: u - 11.4, v0: 440, v1: 476, h: 8 }, { u0: u + 11.4, u1: u + 12.6, v0: 440, v1: 476, h: 8 }, { u0: u - 12, u1: u + 12, v0: 475, v1: 478, h: 10 });
    }
    // open maintenance hangar, lit inside
    const wallM = new THREE.MeshLambertMaterial({ color: '#d4d8dc' }), u0 = 2595;
    const lt = (() => { const c = mkCanvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#c9cdd1'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#8a9097'; x.lineWidth = 3; for (let i = 0; i < 512; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
      x.fillStyle = '#fffbe9'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) x.fillRect(i * 64 + 14, j * 64 + 26, 36, 10); return canvasTex(c); })();
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(60, 58), new THREE.MeshBasicMaterial({ map: lt, side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; const cg = new THREE.Group(); cg.add(ceil); scene.add(place(cg, u0, 461, 17.6, Math.PI / 2));
    const fc = mkCanvas(256, 256), fx = fc.getContext('2d'); fx.fillStyle = '#eceeef'; fx.fillRect(0, 0, 256, 256); fx.fillStyle = '#e8c23a'; fx.fillRect(0, 124, 256, 6); fx.fillRect(124, 0, 6, 256); fx.fillStyle = 'rgba(0,0,0,0.12)'; fx.fillRect(0, 60, 256, 1); fx.fillRect(0, 190, 256, 1);
    const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 58).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ map: canvasTex(fc), shininess: 90, specular: '#666' })); scene.add(place(fl2, u0, 461, 0.12, Math.PI / 2));
    for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.8, 18, 58), wallM); scene.add(place(sw, u0 + s * 30, 461, 9, Math.PI / 2)); }
    const bw = new THREE.Mesh(new THREE.BoxGeometry(60, 18, 0.8), wallM); scene.add(place(bw, u0, 490, 9, 0)); bw.rotation.y += Math.PI / 2;
    const roofB = new THREE.Mesh(new THREE.BoxGeometry(61, 0.8, 59), wallM); scene.add(place(roofB, u0, 461, 18.2, Math.PI / 2));
    const head = new THREE.Mesh(new THREE.BoxGeometry(61, 4, 1), [wallM, wallM, wallM, wallM, new THREE.MeshLambertMaterial({ map: signTex('XARUNTA DAYACTIRKA · MAINTENANCE', 1400, 92, '#d4d8dc', '#14243d', '800 52px Inter, Arial, sans-serif') }), wallM]);
    scene.add(place(head, u0, 432, 16, Math.PI / 2));
    const tm = new THREE.MeshLambertMaterial({ color: '#2b62b8' }), cm = new THREE.MeshLambertMaterial({ color: '#f26b1d' });
    for (const [du, dv] of [[-14, 8], [-16, 12], [13, 6], [15, 18], [-8, 22]]) { const cart = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.7), tm); scene.add(place(cart, u0 + du, 432 + dv, 0.6)); }
    for (const du of [-12, -6, 6, 12]) { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 10), cm); scene.add(place(cone, u0 + du, 437, 0.5)); }
    out.colliders.push({ u0: u0 - 30.5, u1: u0 - 29.5, v0: 432, v1: 490, h: 18 }, { u0: u0 + 29.5, u1: u0 + 30.5, v0: 432, v1: 490, h: 18 }, { u0: u0 - 30, u1: u0 + 30, v0: 489, v1: 491, h: 18 });
  }
  // perimeter wall (low)
  out.colliders.forEach(b => { b.kind = 'apt'; addCollider(b); });
  return out;
}

// ---------- landmarks ----------
export function buildLandmarks(scene, q = 'medium') {
  const W = new THREE.MeshLambertMaterial({ color: '#f4f2ec' }), G = new THREE.MeshLambertMaterial({ color: '#3f8f6a' });
  const add = (obj, lat, lon, y = 0, rot) => { const p = Math.abs(lat) > 90 ? { x: lat, z: lon } : toXZ(lat, lon); obj.position.set(p.x, y, p.z); obj.rotation.y = rot === undefined ? -RW.hdg : rot; scene.add(obj); return p; };
  const col = (p, hw, hd, h) => { const { u, v } = toUV(p.x, p.z); const b = { u0: u - hd, u1: u + hd, v0: v - hw, v1: v + hw, h, kind: 'lm' }; addCollider(b); };
  // Mosque of Islamic Solidarity (Masjidka Isbaheysiga): grey domes, two slender minarets
  const arch = (() => { const c = mkCanvas(512, 128), x = c.getContext('2d'); x.fillStyle = '#f5f3ee'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#7d8a96';
    for (let i = 0; i < 8; i++) { const cx = 32 + i * 64; x.beginPath(); x.moveTo(cx - 16, 110); x.lineTo(cx - 16, 52); x.arc(cx, 52, 16, Math.PI, 0); x.lineTo(cx + 16, 110); x.fill(); }
    x.fillStyle = '#d9d4c8'; x.fillRect(0, 0, 512, 10); const t = canvasTex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; })();
  const archM = new THREE.MeshLambertMaterial({ map: arch }), domeM = new THREE.MeshLambertMaterial({ color: '#9aa4ab' });
  const m = new THREE.Group();
  m.add(new THREE.Mesh(new THREE.BoxGeometry(60, 15, 60), [archM, archM, W, W, archM, archM]).translateY(7.5));
  m.add(new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 6, 32), W).translateY(18));
  m.add(new THREE.Mesh(new THREE.SphereGeometry(15.5, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeM).translateY(21));
  m.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 6), new THREE.MeshLambertMaterial({ color: '#c9a548' })).translateY(39));
  for (const [a, b] of [[0, -24], [0, 24], [-24, 0], [24, 0]]) { const d2 = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeM); d2.position.set(a, 15, b); m.add(d2); }
  for (const [a, b] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) { const d3 = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeM); d3.position.set(a, 15, b); m.add(d3); }
  for (const a of [-34, 34]) {
    const mn = new THREE.Group(); mn.position.set(a, 0, -34);
    mn.add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 8, 8), W).translateY(4));
    mn.add(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 58, 8), W).translateY(37));
    for (const y of [36, 54]) { mn.add(new THREE.Mesh(new THREE.CylinderGeometry(3.0, 2.2, 1.6, 8), W).translateY(y)); }
    mn.add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 8, 8), W).translateY(70));
    mn.add(new THREE.Mesh(new THREE.ConeGeometry(1.9, 9, 8), domeM).translateY(78.5));
    m.add(mn);
  }
  col(add(m, 3419, -2853, 0, -0.65), 38, 38, 82);
  // Arba'a Rukun mosque (small, old town)
  const ar = new THREE.Group();
  ar.add(new THREE.Mesh(new THREE.BoxGeometry(18, 7, 18), W).translateY(3.5));
  ar.add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), W).translateY(7));
  ar.add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 18, 8), W).translateX(9).translateY(9));
  col(add(ar, 4427, -2344), 10, 10, 18);
  // old Mogadishu lighthouse (Shangani): weathered stone, stepped octagonal tiers on a rocky point
  const stoneT = (() => { const c = mkCanvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#cdbb94'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${90 + rnd() * 40},${80 + rnd() * 30},${60 + rnd() * 20},${0.1 + rnd() * 0.2})`; x.fillRect(rnd() * 256, rnd() * 256, 4 + rnd() * 30, 2 + rnd() * 18); }
    x.fillStyle = 'rgba(40,36,30,0.75)'; for (let i = 0; i < 10; i++) x.fillRect(20 + (i % 5) * 48, i < 5 ? 60 : 170, 10, 22); return canvasTex(c); })();
  const stoneL = new THREE.MeshLambertMaterial({ map: stoneT }), rock = new THREE.MeshLambertMaterial({ color: '#4d4a45' });
  const lh = new THREE.Group();
  [[7.5, 8.5, 9, 0], [6.2, 6.8, 7, 9], [5.0, 5.4, 6, 16], [3.6, 4.0, 5, 22]].forEach(([rt, rb, hh, y]) => { lh.add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, hh, 8), stoneL).translateY(y + hh / 2)); lh.add(new THREE.Mesh(new THREE.CylinderGeometry(rt + 0.5, rt + 0.5, 0.6, 8), stoneL).translateY(y + hh)); });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, mer = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.1), stoneL); mer.position.set(Math.cos(a) * 3.8, 28, Math.sin(a) * 3.8); lh.add(mer); }
  for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + rnd() * 2.5, 0), rock); const a = rnd() * 6.28, d = 9 + rnd() * 10; r.position.set(Math.cos(a) * d, 0.3, Math.sin(a) * d); r.rotation.set(rnd(), rnd(), rnd()); lh.add(r); }
  const lhp = add(lh, 4438, -2020); col(lhp, 9, 9, 30);
  // fishing skiffs in the cove beside the lighthouse
  { const hs = new THREE.Shape(); hs.moveTo(0, -3.6); hs.quadraticCurveTo(1.0, -1.6, 0.95, 1.5); hs.lineTo(0.8, 3.4); hs.lineTo(-0.8, 3.4); hs.lineTo(-0.95, 1.5); hs.quadraticCurveTo(-1.0, -1.6, 0, -3.6);
    const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.9, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.translate(0, -0.25, 0);
    const pts = [], bc = ['#27a59a', '#f4f4f2', '#2a7fd0', '#e46b8a', '#33b0c9', '#f4f4f2', '#3d9b5e', '#1d6fb8'];
    const cx0 = 4585, cz0 = -2150;
    for (let i = 0; i < 900 && pts.length < 70; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 170, x = cx0 + Math.cos(a) * d, z = cz0 + Math.sin(a) * d; if (isWater(x, z) && isWater(x - RW.nx * 25, z - RW.nz * 25)) pts.push([x, z]); }
    const bm = new THREE.InstancedMesh(hg, new THREE.MeshLambertMaterial({ color: '#ffffff' }), Math.max(1, pts.length)), bo = new THREE.Object3D(), cc = new THREE.Color();
    pts.forEach(([x, z], i) => { bo.position.set(x, 0.15, z); bo.rotation.set(0, 0.9 + (rnd() - 0.5) * 0.5, 0); bo.updateMatrix(); bm.setMatrixAt(i, bo.matrix); bm.setColorAt(i, cc.set(bc[i % bc.length])); });
    bm.instanceMatrix.needsUpdate = true; if (bm.instanceColor) bm.instanceColor.needsUpdate = true; bm.computeBoundingSphere(); scene.add(bm); }
  // Lido beachfront hotels, Uruba hotel and cathedral ruins
  { const rec = [], C = ['#f1efe9', '#e6ddcf', '#f3efe4', '#d8dde0', '#e8c890', '#f0ece2']; LIDO_HOTELS.forEach((p, i) => { const c = new THREE.Color(C[i]); rec.push(p.x, p.z, 30, 20, Math.atan2(p.dz, p.dx), p.h, 3, 31 + i * 57, c.r, c.g, c.b, .72, .70, .66, 0); col(p, 13, 13, p.h); });
    const st = new THREE.Color('#cbb890'); rec.push(4438, -2286, 52, 24, .35, 17, 4, 12, st.r, st.g, st.b, .5, .45, .36, 0, 4416, -2262, 20, 20, .35, 11, 4, 77, st.r, st.g, st.b, .5, .45, .36, 0); col({ x: 4438, z: -2286 }, 22, 26, 17);
    rec.push(4183, -2417, 20, 44, .25, 13, 4, 55, st.r, st.g, st.b, .5, .45, .36, 0, 4170, -2442, 8, 8, .25, 24, 4, 56, st.r, st.g, st.b, .5, .45, .36, 0, 4186, -2446, 8, 8, .25, 19, 4, 58, st.r, st.g, st.b, .5, .45, .36, 0); col({ x: 4183, z: -2425 }, 20, 20, 20);
    buildingMeshes(new Float32Array(rec), 4800, -2400, true, 2200).forEach(o => scene.add(o)); }
  // Daljirka Dahsoon monument
  const dd = new THREE.Group(), stone = new THREE.MeshLambertMaterial({ color: '#efe9dc' });
  dd.add(new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 22), stone).translateY(0.6));
  dd.add(new THREE.Mesh(new THREE.BoxGeometry(12, 3, 12), stone).translateY(2.7));
  dd.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 22, 12), stone).translateY(15.2));
  dd.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.4, 10), new THREE.MeshLambertMaterial({ color: '#4a4d52' })).translateY(28));
  dd.add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), new THREE.MeshLambertMaterial({ color: '#4a4d52' })).translateY(30.2));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.2), new THREE.MeshBasicMaterial({ color: '#4189dd', side: THREE.DoubleSide })); fl.position.set(3, 24, 0); dd.add(fl);
  col(add(dd, 4227, -2782), 11, 11, 31);
  // Mogadishu Stadium: oval stands full of fans, red running track, floodlights
  const crowdT = (() => { const c = mkCanvas(512, 128), x = c.getContext('2d'); x.fillStyle = '#c9ccd0'; x.fillRect(0, 0, 512, 128);
    const cc = ['#2c5fae', '#3a70c4', '#f2f2f2', '#d8433b', '#e9c13a', '#2a2d33', '#4b8be0'];
    for (let i = 0; i < 5200; i++) { x.fillStyle = cc[Math.floor(rnd() * cc.length)]; x.fillRect(rnd() * 512, 8 + rnd() * 112, 2, 2); }
    for (let r = 0; r < 8; r++) { x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, 8 + r * 14, 512, 1); } const t = canvasTex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t; })();
  const pitchT = (() => { const c = mkCanvas(256, 168), x = c.getContext('2d'); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#4f9a3e' : '#58a645'; x.fillRect(i * 256 / 12, 0, 256 / 12 + 1, 168); }
    x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.strokeRect(8, 8, 240, 152); x.beginPath(); x.moveTo(128, 8); x.lineTo(128, 160); x.stroke(); x.beginPath(); x.arc(128, 84, 22, 0, 7); x.stroke(); x.strokeRect(8, 50, 30, 68); x.strokeRect(218, 50, 30, 68); return canvasTex(c); })();
  const sg = new THREE.Group();
  const stands = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.0, 1, 48, 1, true), new THREE.MeshLambertMaterial({ map: crowdT, side: THREE.DoubleSide }));
  stands.scale.set(78, 14, 56); stands.position.y = 7; sg.add(stands);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), new THREE.MeshLambertMaterial({ color: '#ece8de', side: THREE.DoubleSide })); wall.scale.set(103.5, 15, 74.5); wall.position.y = 7.5; sg.add(wall);
  const roofS = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -0.7, 1.4), new THREE.MeshLambertMaterial({ color: '#dfe3e6', side: THREE.DoubleSide })); roofS.scale.set(104, 2, 75); roofS.position.y = 16; sg.add(roofS);
  const track = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#b5503c' })); track.scale.set(77, 1, 55); track.position.y = 0.35; sg.add(track);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(105, 68).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pitchT })); pitch.position.y = 0.4; sg.add(pitch);
  for (const [a, b] of [[-92, -62], [92, -62], [-92, 62], [92, 62]]) { const ml = new THREE.Group(); ml.position.set(a, 0, b);
    ml.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 42, 6), new THREE.MeshLambertMaterial({ color: '#9aa0a6' })).translateY(21));
    const lb = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 1), new THREE.MeshBasicMaterial({ color: '#fff9e0' })); lb.position.y = 43; lb.lookAt(-a, 0, -b); ml.add(lb); sg.add(ml); }
  const sp = add(sg, 3500, -5923, 0, -1.438); col(sp, 70, 95, 16);
  // Villa Somalia
  const vs = new THREE.Group();
  vs.add(new THREE.Mesh(new THREE.BoxGeometry(40, 12, 60), W).translateY(6));
  vs.add(new THREE.Mesh(new THREE.BoxGeometry(24, 8, 24), W).translateY(16));
  vs.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 30), new THREE.MeshLambertMaterial({ color: '#888' })).translateX(30).translateY(15));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ color: '#4189dd', side: THREE.DoubleSide })); flag.position.set(34, 27, 0); vs.add(flag);
  col(add(vs, 3649, -2992, 0, -0.4), 22, 32, 30);
  // port: quay cranes, a container ship and stacked containers
  const pg = new THREE.Group(), or = new THREE.MeshLambertMaterial({ color: '#c4572a' }), hull = new THREE.MeshLambertMaterial({ color: '#23405c' }), red = new THREE.MeshLambertMaterial({ color: '#7e2a20' });
  for (let i = 0; i < 3; i++) { const c = new THREE.Group(); for (const [a, b] of [[-7, -8], [7, -8], [-7, 8], [7, 8]]) c.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 34, 1.1), or).translateX(a).translateY(17).translateZ(b)); c.add(new THREE.Mesh(new THREE.BoxGeometry(58, 1.8, 2), or).translateY(34).translateX(16)); c.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 14, 1.4), or).translateY(41)); c.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 17), or).translateX(-7).translateY(20)); c.add(new THREE.Mesh(new THREE.BoxGeometry(5, 4, 6), W).translateY(37).translateX(-6)); c.position.set(0, 0, i * 48 - 48); pg.add(c); }
  { const s = new THREE.Shape(); s.moveTo(-11, -70); s.lineTo(11, -70); s.lineTo(11, 50); s.quadraticCurveTo(9, 72, 0, 84); s.quadraticCurveTo(-9, 72, -11, 50); const g = new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const sh = new THREE.Mesh(g, hull); sh.position.set(33, -3, 0); pg.add(sh); const b = new THREE.Mesh(g, red); b.scale.set(1.004, .34, 1.002); b.position.copy(sh.position); pg.add(b); const br = new THREE.Mesh(new THREE.BoxGeometry(17, 17, 12), W); br.position.set(33, 16, 58); pg.add(br); const fn = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 5), hull); fn.position.set(33, 27, 60); pg.add(fn);
    const L = [], cc = ['#9e3324', '#2b5c8f', '#2f7a56', '#c2752a', '#6f7478', '#d9d6cc', '#27486e'], co = new THREE.Color(), o = new THREE.Object3D(); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) for (let k = 0; k < 1 + (rnd() * 4 | 0); k++) L.push([33 - 7.8 + j * 2.6, 9.3 + k * 2.6, -62 + i * 12.4 + 0]); for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { if (rnd() < .2) continue; for (let k = 0; k < 1 + (rnd() * 4 | 0); k++) L.push([-34 - j * 5 - (j >> 1) * 5, 1.4 + k * 2.6, -62 + i * 13.2]); }
    const cm = new THREE.InstancedMesh(new THREE.BoxGeometry(2.44, 2.55, 12.1), new THREE.MeshLambertMaterial({ color: '#fff' }), L.length); L.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); cm.setMatrixAt(i, o.matrix); cm.setColorAt(i, co.set(cc[rnd() * cc.length | 0])); }); cm.computeBoundingSphere(); pg.add(cm); }
  add(pg, 3560, -1282, 0, Math.atan2(-.79, .61));
  // roundabouts: KM4, Daljirka Dahsoon, Lido, Ex-Control
  const rbM = new THREE.MeshLambertMaterial({ color: '#5f9a48' }), kerb = new THREE.MeshLambertMaterial({ color: '#e6e1d6' });
  for (const [a, b, r, kind] of [[743, -1953, 11, 'km4'], [2864, -2539, 12, 'x'], [6411, -2774, 9, 'lido'], [-350, -2293, 9, 'x']]) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r + 1, r + 1, 0.5, 32), kerb).translateY(0.25));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 32), rbM).translateY(0.3));
    if (kind === 'km4') { g.add(new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 2, 16), kerb).translateY(1.6)); for (let i = 0; i < 6; i++) g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.2, 12), new THREE.MeshLambertMaterial({ color: i % 2 ? '#ffffff' : '#c8372d' })).translateY(3.7 + i * 2.2)); g.add(new THREE.Mesh(new THREE.ConeGeometry(2, 3, 12), new THREE.MeshLambertMaterial({ color: '#c8372d' })).translateY(18)); }
    if (kind === 'lido') { g.add(new THREE.Mesh(new THREE.CylinderGeometry(r - 3, r - 3, 0.9, 32), new THREE.MeshLambertMaterial({ color: '#3a8fd8' })).translateY(0.5)); g.add(new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 2.2, 20), kerb).translateY(1.1)); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 5, 10), new THREE.MeshLambertMaterial({ color: '#d9f0ff', transparent: true, opacity: 0.7 })).translateY(4)); }
    if (kind === 'x') g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 14), new THREE.MeshLambertMaterial({ color: '#888' })).translateY(7));
    add(g, a, b, 0.05, 0);
  }
  // Lido beach: Friday crowds, umbrellas and tea stalls along the real shoreline
  { const g = geos(), lm = lifeMats(q), men = [], wom = [], um = [], st = [], N = { low: 260, medium: 900, high: 1500 }[q] || 600, uc = ['#d8433b', '#e9b52a', '#2a7fd0', '#f4f4f2', '#2f9a68', '#e8752a'];
    for (let i = 0; i < N; i++) { const x = 5860 + rnd() * 860, inl = -16 + rnd() * rnd() * 58, p = coastPoint(x, inl), wet = inl < 0, y = wet ? -.35 - rnd() * .5 : .04; (rnd() < .6 ? men : wom).push([p.x, y, p.z, rnd() * 6.28, (rnd() < .3 ? .62 : .9) + rnd() * .08, (rnd() < .5 ? CLOTH : HIJ)[rnd() * 9 | 0]]); }
    for (let x = 5870; x < 6720; x += 9) { const p = coastPoint(x, 22 + rnd() * 16); if (rnd() < .7) um.push([p.x, 0, p.z, 0, 1, uc[rnd() * 6 | 0]]); if (rnd() < .22) { const s2 = coastPoint(x, 50); st.push([s2.x, 0, s2.z, Math.atan2(-s2.dz, s2.dx) + Math.PI, 1.15, uc[rnd() * 6 | 0]]); } }
    { const seg = L => { const o = {}; for (const p of L) (o[Math.floor(p[0] / 110)] ||= []).push(p); return Object.values(o); }; for (const L of seg(men)) scene.add(folkInst('man', L, false)); for (const L of seg(wom)) scene.add(folkInst('woman', L, false)); } scene.add(instL(g.stall, lm.soft, st, true)); const ug = new THREE.ConeGeometry(1.7, .55, 10, 1, true).toNonIndexed(); ug.translate(0, 2.35, 0); ug.computeVertexNormals(); const pc = new Float32Array(ug.attributes.position.count * 3).fill(1); ug.setAttribute('color', new THREE.BufferAttribute(pc, 3)); ug.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(pc.length / 3).fill(1), 1)); scene.add(instL(ug, lm.soft, um, true)); scene.add(instL(new THREE.CylinderGeometry(.03, .03, 2.4, 4).translate(0, 1.2, 0), new THREE.MeshLambertMaterial({ color: '#ddd' }), um.map(u => u.slice(0, 5)), false)); }
  // Jazeera: a sand crescent enclosing a turquoise lagoon
  { const c = JAZ; const thc = Math.atan2(RW.nz, -RW.nx); const sand = new THREE.Mesh(new THREE.RingGeometry(330, 380, 64, 1, thc - 1.95, 3.9).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#ead9b2' }));
    sand.position.set(c.x, 0.3, c.z); scene.add(sand);
    const lag = new THREE.Mesh(new THREE.CircleGeometry(335, 48).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#46c9c4', transparent: true, opacity: 0.55, shininess: 90, depthWrite: false })); lag.position.set(c.x, 0.07, c.z); lag.renderOrder = 0; scene.add(lag);
  }
  return true;
}

// ---------- sky ----------
export function buildSky(scene, sunDir) {
  const g = new THREE.SphereGeometry(1, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { sun: { value: sunDir }, zen: { value: new THREE.Color(0.16, 0.42, 0.80) }, hor: { value: new THREE.Color(0.78, 0.88, 0.96) }, sunCol: { value: new THREE.Color(1.0, 0.92, 0.75) }, stars: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; }',
    fragmentShader: `varying vec3 vD; uniform vec3 sun, zen, hor, sunCol; uniform float stars;
      float hsh(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 d = normalize(vD), sn = normalize(sun); float h = clamp(d.y,-0.2,1.0);
        vec3 c = h>0. ? mix(hor, zen, 1.0 - exp(-h * 4.6)) : mix(hor, hor * vec3(0.80,0.74,0.64), min(1.,-h*5.));
        c = mix(c, zen * 0.72, smoothstep(0.35, 1.0, h));
        float s = max(dot(d, sn),0.), low = 1.0 - smoothstep(0.0, 0.45, sn.y);
        c += sunCol * (pow(s, 6.) * 0.10 + pow(s, 48.) * 0.22 + low * pow(s, 3.) * exp(-max(h,0.) * 7.) * 0.55);
        c += sunCol * smoothstep(0.99975, 0.99993, s) * 14. + sunCol * pow(s, 1400.) * 2.2;
        if (h > 0.02) { vec2 p = d.xz / (d.y + 0.12); float ci = n2(p * 1.6 + 3.) * 0.5 + n2(p * vec2(5., 2.4)) * 0.3 + n2(p * vec2(14., 5.)) * 0.2; ci = smoothstep(0.56, 0.95, ci) * smoothstep(0.02, 0.22, h) * 0.38; c = mix(c, mix(hor, vec3(1.0), 0.45) * (0.35 + 0.65 * max(max(hor.r, hor.g), hor.b)), ci); }
        if (stars > 0. && h > 0.03) { vec3 q = floor(d*420.); float st = step(0.9975, hsh(q)); c += vec3(st * (0.35 + 0.65 * hsh(q + 7.))) * stars * smoothstep(0.03, 0.25, h); }
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(g, m); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); m.userData.mesh = sky; return m;
}

// ---------- night lights (points, shown at sunset / night) ----------
function pts(pos, col, size) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m); p.visible = false; p.frustumCulled = false; return p;
}
export function buildNightLights(scene, q) {
  const pos = [], col = [], c = new THREE.Color();
  const warm = ['#ffd38a', '#ffe7b8', '#fff4dc', '#ffc070', '#d8ecff'];
  { const P = lightPoints(q === 'low' ? 5 : 2); for (let i = 0; i < P.length; i += 3) { if (inAirport(P[i], P[i + 2])) continue; pos.push(P[i], P[i + 1], P[i + 2]); c.set(warm[Math.floor(rnd() * warm.length)]); const f = .5 + rnd() * .5; col.push(c.r * f, c.g * f, c.b * f); } }
  for (const st of MAJOR) for (let i = 1; i < st.pts.length; i++) {
    const a = st.pts[i - 1], b = st.pts[i], L = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 0; d < L; d += 40) { const t = d / L; pos.push(a.x + (b.x - a.x) * t, 9, a.z + (b.z - a.z) * t); col.push(1, 0.66, 0.30); }
  }
  const city_ = pts(pos, col, 1.35 * Math.min(2, devicePixelRatio || 1)); city_.userData.k = q === 'low' ? .5 : .42; city_.material.onBeforeCompile = sh => { sh.vertexShader = 'varying float vNd;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vNd = -mvPosition.z;'); sh.fragmentShader = 'varying float vNd;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= clamp(1500.0 / max(vNd, 1.0), 0.10, 1.0);\n #include <opaque_fragment>'); }; scene.add(city_);
  // airport: edge, threshold, taxiway and apron flood lights
  const ap = [], ac = [];
  const add = (u, v, y, h) => { const p = rw(u, v); ap.push(p.x, y, p.z); c.set(h); ac.push(c.r, c.g, c.b); };
  for (let u = 0; u <= RW.len; u += 60) { add(u, 23.5, 0.6, '#fff1c8'); add(u, -23.5, 0.6, '#fff1c8'); }
  for (let v = -21; v <= 21; v += 3) { add(-3, v, 0.6, '#4dff8a'); add(RW.len + 3, v, 0.6, '#ff4a3a'); }
  for (let u = 0; u <= RW.len; u += 30) add(u, 0, 0.3, '#ffffff');
  for (let u = 0; u <= RW.len; u += 60) { add(u, 163, 0.5, '#4a86ff'); add(u, 197, 0.5, '#4a86ff'); }
  for (let u = -60; u >= -900; u -= 30) for (let v = -6; v <= 6; v += 3) add(u, v, 0.7, '#fff2c4');
  const apt = pts(ap, ac, 3.2); scene.add(apt);
  return [city_, apt];
}

// ---------- city life: trees, palms, mosques, water tanks, traffic ----------
function inst(geo, mat, n, fill) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { fill(o, c, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (m.instanceColor || c._set) m.setColorAt(i, c); }
  m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); return m;
}
export function buildCityLife(scene, q) {
  const tr = createTraffic(scene, q), pal = city.palms.length ? instL(geos().palm, lifeMats(q).soft, city.palms, q !== 'low') : null; if (pal) tr.group.add(pal);
  // fishing boats and dhows further out
  const L = []; for (let i = 0; i < (q === 'low' ? 14 : 40); i++) { const p = coastPoint(3000 + rnd() * 6500, -150 - rnd() * 900); if (p && isWater(p.x, p.z)) L.push([p.x, .1, p.z, rnd() * 6.28, 1 + rnd() * .8, '#ffffff']); }
  const hs = new THREE.Shape(); hs.moveTo(0, -4.4); hs.quadraticCurveTo(1.5, -1.6, 1.35, 1.8); hs.lineTo(1.0, 4.2); hs.lineTo(-1.0, 4.2); hs.lineTo(-1.35, 1.8); hs.quadraticCurveTo(-1.5, -1.6, 0, -4.4); const hg = new THREE.ExtrudeGeometry(hs, { depth: 1.2, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.translate(0, -.3, 0);
  if (L.length) tr.group.add(instL(hg, new THREE.MeshLambertMaterial({ color: '#d9d2c2' }), L, false));
  return tr;
}
