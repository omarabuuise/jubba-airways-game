// Mogadishu from real map data: streets, building footprints and coastline © OpenStreetMap contributors (ODbL).
// Tiles are generated on demand around the camera, so the whole city exists but only the near part costs anything.
import * as THREE from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { SEC, RNAMES, CITY } from './city_data.js';

const T = 400; // tile size, metres
const raw = (() => { const s = atob(CITY), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return gunzipSync(u).slice().buffer; })();
const sec = (n, A) => new A(raw, SEC[n][0], SEC[n][1] / A.BYTES_PER_ELEMENT);
export const COAST_REAL = (() => { const f = sec('co', Float32Array), o = []; for (let i = 0; i < f.length; i += 2) o.push({ x: f[i], z: f[i + 1] }); return o; })();
export const ROADS = (() => { const h = sec('rh', Uint16Array), n = sec('rn', Uint16Array), p = sec('rp', Int16Array), o = []; let k = 0; for (let i = 0; i < n.length; i++) { const pts = []; for (let j = 0; j < n[i]; j++, k += 2) pts.push({ x: p[k] / 2, z: p[k + 1] / 2 }); o.push({ k: h[i * 3], name: h[i * 3 + 2] ? RNAMES[h[i * 3 + 2] - 1] : '', pts }); } return o; })();
export const MAJOR = ROADS.filter(r => r.k < 3);
export const RW_HALF = [9.5, 7, 5, 3.1, 1.8];
// dual carriageways: two mapped lines side by side become two one-way roads with a planted median between them
{ const by = new Map(); for (const r of ROADS) { r.hw = RW_HALF[r.k]; r.dual = 0; if (r.k > 2 || !r.name) continue; if (!by.has(r.name)) by.set(r.name, []); by.get(r.name).push(r); }
  const lenOf = r => r.pts.reduce((s, p, i) => i ? s + Math.hypot(p.x - r.pts[i - 1].x, p.z - r.pts[i - 1].z) : 0, 0);
  for (const L of by.values()) for (const r of L) { if (lenOf(r) < 120) continue; const ds = []; let side = 0; for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, n = Math.max(1, Math.round(l / 60)); for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t; let b = 99, s = 0; for (const o of L) if (o !== r) for (let k = 1; k < o.pts.length; k++) { const a0 = o.pts[k - 1], b0 = o.pts[k], dx = b0.x - a0.x, dz = b0.z - a0.z, u = Math.max(0, Math.min(1, ((x - a0.x) * dx + (z - a0.z) * dz) / (dx * dx + dz * dz || 1))), ex = a0.x + dx * u - x, ez = a0.z + dz * u - z, d = Math.hypot(ex, ez); if (d < b) { b = d; s = Math.sign(ex * (q.z - p.z) - ez * (q.x - p.x)); } } ds.push(b); if (b < 28) side += s; } }
    const near = ds.filter(d => d > 3 && d < 28).sort((x, y) => x - y); if (near.length > ds.length * .6) { r.hw = Math.max(3.4, Math.min(6.4, near[near.length >> 1] / 2 - .9)); r.dual = side >= 0 ? 1 : -1; } } }
const hash = (a, b, c = 0) => { let t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b ^ 0xC2B2AE35, 0x27D4EB2F) ^ Math.imul(c + 11, 0x165667B1); t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0); };
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- lookups ----------
const RC = 80, rgrid = new Map(), rk = (i, j) => (i + 4096) * 8192 + j + 4096;
{ let id = 0; for (const r of MAJOR) for (let i = 1; i < r.pts.length; i++, id++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 40)), s = [a.x, a.z, b.x, b.z, r.k, r.hw], seen = new Set(); for (let q = 0; q <= n; q++) { const k = rk(Math.floor((a.x + (b.x - a.x) * q / n) / RC), Math.floor((a.z + (b.z - a.z) * q / n) / RC)); if (seen.has(k)) continue; seen.add(k); if (!rgrid.has(k)) rgrid.set(k, []); rgrid.get(k).push(s); } } }
export function majorDist(x, z, out) { // distance to the nearest main road edge line (searches ~160 m)
  let best = 1e9; const i0 = Math.floor(x / RC), j0 = Math.floor(z / RC);
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const a = rgrid.get(rk(i, j)); if (!a) continue; for (const s of a) { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z); if (d < best) { best = d; if (out) { out.k = s[4]; out.hw = s[5]; out.dx = dx; out.dz = dz; } } } }
  return best;
}
const TI = (x, z) => (Math.floor(x / T) + 512) * 1024 + Math.floor(z / T) + 512;
const BP = sec('bp', Int16Array), BS = sec('bs', Uint8Array), KN = sec('kn', Uint8Array), KP = sec('kp', Int16Array);
const bIdx = new Map(), kIdx = new Map(), BLK = [];
for (let i = 0; i < BP.length / 2; i++) { const k = TI(BP[i * 2] / 2, BP[i * 2 + 1] / 2); if (!bIdx.has(k)) bIdx.set(k, []); bIdx.get(k).push(i); }
{ let o = 0; for (let i = 0; i < KN.length / 2; i++) { const n = KN[i * 2], p = new Float32Array(n * 2); let cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = 0; j < n; j++) { const x = p[j * 2] = KP[o++] / 2, z = p[j * 2 + 1] = KP[o++] / 2; cx += x / n; cz += z / n; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    // orientation: longest edge
    let L = 0, a = 0; for (let j = 0; j < n; j++) { const q = (j + 1) % n, dx = p[q * 2] - p[j * 2], dz = p[q * 2 + 1] - p[j * 2 + 1], l = dx * dx + dz * dz; if (l > L) { L = l; a = Math.atan2(dz, dx); } }
    BLK.push({ p, n, t: KN[i * 2 + 1], cx, cz, a, i });
    for (let u = Math.floor(x0 / T); u <= Math.floor(x1 / T); u++) for (let v = Math.floor(z0 / T); v <= Math.floor(z1 / T); v++) { const k = (u + 512) * 1024 + v + 512; if (!kIdx.has(k)) kIdx.set(k, []); kIdx.get(k).push(i); } } }
const inP = (p, n, x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const zi = p[i * 2 + 1], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (p[j * 2] - p[i * 2]) * (z - zi) / (zj - zi) + p[i * 2]) c = !c; } return c; };
export const KEEP = []; // [x,z,r] no trees, stalls or parked cars here
export const CLEAR = []; // [x,z,r] landmark clearings
const cleared = (x, z, r) => { for (const c of CLEAR) if (Math.hypot(c[0] - x, c[1] - z) < c[2] + r) return true; return false; };

// ---------- building styles ----------
// 0 house · 1 shop-house · 2 mid-rise · 3 tower · 4 old stone (Xamar Weyne / Shingaani) · 5 tin-roofed cottage
const WALL = ['#efe8d8', '#f4f0e6', '#e8dcc2', '#f1ead9', '#e3d3b4', '#f3e3b0', '#eccf8f', '#e9d9c9', '#dcd6ca', '#d9c3a0', '#cfe0da', '#c4d6e2', '#eac9b4', '#f6f3ec', '#ded0b6', '#c9b28c'].map(c => new THREE.Color(c));
const TOWERC = ['#f1efe9', '#e9e2d2', '#dccfb6', '#f3efe4', '#e6ddcf', '#d8dde0', '#e8c890', '#f0ece2'].map(c => new THREE.Color(c));
const STONE = ['#cdbb95', '#bfae8b', '#d8c9a6', '#b8a583', '#d3c3a4', '#e2d8c2'].map(c => new THREE.Color(c));
const TIN = ['#2f5f9e', '#3a6db0', '#2b548a', '#8f3a2c', '#a0452f', '#3c7f77', '#a9adad', '#b9bcba', '#8c8f8e', '#7a4a30', '#9b9d98', '#44739f', '#b8bab6', '#5d7a4d'].map(c => new THREE.Color(c));
const FLAT = ['#cfc8b8', '#c2baa8', '#d9d3c5', '#b7ae9c', '#dedad0', '#c9c4b8'].map(c => new THREE.Color(c));
const OLD = [[4120, -2330, 620], [4700, -2420, 380]], CTR = [3300, -2900];
const N = 15; // record: x z w d a h style seed r g b rr rg rb rh(roof ridge)
const tileCache = new Map(); let EST = 0;
export function genTile(k) {
  let t = tileCache.get(k); if (t) { t.use = ++EST; return t; }
  const u = Math.floor(k / 1024) - 512, v = k % 1024 - 512, X0 = u * T, Z0 = v * T, r = rngOf(hash(u, v)), rec = [], yard = [], rd = {}, occ = new Map(), oc = 24;
  const occK = (x, z) => Math.floor(x / oc) * 100003 + Math.floor(z / oc);
  const mark = (x, z, R) => { const q = occK(x, z); if (!occ.has(q)) occ.set(q, []); occ.get(q).push([x, z, R]); };
  const busy = (x, z, R) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = occ.get(occK(x + i * oc, z + j * oc)); if (a) for (const o of a) if (Math.hypot(o[0] - x, o[1] - z) < (o[2] + R) * .92) return true; } return false; };
  const put = (x, z, w, d, a, real) => {
    if (cleared(x, z, Math.max(w, d) * .6)) return;
    const md = majorDist(x, z, rd), dc = Math.hypot(x - CTR[0], z - CTR[1]); if (md < rd.hw + Math.min(w, d) * .5 + (rd.k < 2 ? .8 : -.5)) return;
    const old = OLD.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2]), near = md < 42, big = w * d; let st, fl, h, col, roof = FLAT[r() * FLAT.length | 0], rh = 0, q = r();
    if (old) { st = 4; fl = 2 + (r() * 2.6 | 0); col = STONE[r() * STONE.length | 0]; if (r() < .12) { st = 2; fl = 4 + (r() * 4 | 0); col = TOWERC[r() * TOWERC.length | 0]; } }
    else if (near && rd.k < 2 && dc < 5200 && big > 90 && q < (rd.k === 0 ? .30 : .15)) { st = 3; fl = 5 + (r() * r() * 9 | 0); col = TOWERC[r() * TOWERC.length | 0]; }
    else if (near && q < .74) { st = 1; fl = 1 + (r() * 2.9 | 0); col = WALL[r() * WALL.length | 0]; }
    else if (dc < 4200 && q < .10 && big > 70) { st = 2; fl = 3 + (r() * 3 | 0); col = WALL[r() * WALL.length | 0]; }
    else if (dc < 6000 ? q < .50 : q < .24) { st = 0; fl = 1 + (r() < .36 ? 1 : 0) + (r() < .08 ? 1 : 0); col = WALL[r() * WALL.length | 0]; }
    else { st = 5; fl = 1; col = WALL[r() * WALL.length | 0]; }
    if (st === 3 && Math.min(w, d) < 11) { w = Math.max(w, 12); d = Math.max(d, 12); }
    if (big > 520 && st < 3 && !real) { st = 5; }
    { const px = x + 1223.8, pz = z - 1017.3, uu = px * .76896 - pz * .63929, vv = Math.abs(-px * .63929 - pz * .76896), e = uu > 3182 ? uu - 3182 : -uu; if (e > 0 && e < 3500 && vv < 260 + e * .06) { const mf = Math.max(1, Math.floor((e * .028 - 6) / 3.15)); if (fl > mf) { fl = mf; if (st === 3) st = 1; } } } // obstacle-free runway approaches
    // compounds: a house inside a walled yard
    if ((st === 0 || st === 5) && !near && w > 10.5 && d > 10.5 && r() < .58) { yard.push([x, z, w, d, a, 1.9 + r() * .7, r()]); const c = Math.cos(a), s = Math.sin(a), nw = w * (.55 + r() * .3), nd = d * (.5 + r() * .28), ox = (r() < .5 ? -1 : 1) * (w - nw) * .5 * .92, oz = (r() < .5 ? -1 : 1) * (d - nd) * .5 * .92; x += ox * c - oz * s; z += ox * s + oz * c; w = nw; d = nd; }
    h = fl * 3.15 + .35 + r() * .35; if (st === 5) { roof = TIN[r() * TIN.length | 0]; rh = Math.min(2.1, Math.min(w, d) * (.10 + r() * .07)); h -= .3; }
    const j = .94 + r() * .10; rec.push(x, z, w, d, a, h, st, r() * 997, col.r * j, col.g * j, col.b * j, roof.r * j, roof.g * j, roof.b * j, rh); mark(x, z, Math.hypot(w, d) * .42);
  };
  for (const i of bIdx.get(k) || []) { const w = BS[i * 4] / 2, d = BS[i * 4 + 1] / 2; put(BP[i * 2] / 2, BP[i * 2 + 1] / 2, Math.max(3, w - .5), Math.max(3, d - .5), BS[i * 4 + 2] / 255 * Math.PI, BS[i * 4 + 3] || w * d > 620); }
  for (const bi of kIdx.get(k) || []) { const b = BLK[bi], br = rngOf(hash(b.i, 7)), c = Math.cos(b.a), s = Math.sin(b.a), far = Math.hypot(b.cx - CTR[0], b.cz - CTR[1]);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let j = 0; j < b.n; j++) { const dx = b.p[j * 2] - b.cx, dz = b.p[j * 2 + 1] - b.cz, uu = dx * c + dz * s, vv = -dx * s + dz * c; u0 = Math.min(u0, uu); u1 = Math.max(u1, uu); v0 = Math.min(v0, vv); v1 = Math.max(v1, vv); }
    const lot = b.t ? 13 : 13 + br() * 5, nu = Math.max(1, Math.round((u1 - u0) / lot)), nv = Math.max(1, Math.round((v1 - v0) / (lot * (b.t ? 1 : .92)))), lu = (u1 - u0) / nu, lv = (v1 - v0) / nv, gap = b.t ? .5 : 1.1, dens = b.t ? 1 : far < 5500 ? .95 : far < 9000 ? .82 : .62;
    if (nu * nv > 1400) continue;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const h1 = br(), h2 = br(), uu = u0 + (i + .5) * lu, vv = v0 + (j + .5) * lv, x = b.cx + uu * c - vv * s, z = b.cz + uu * s + vv * c; if (h1 > dens) continue;
      if (Math.floor(x / T) !== u || Math.floor(z / T) !== v) continue; let w = lu - gap - h2 * 1.2, d = lv - gap - (1 - h2) * 1.2, ok = 0;
      for (const [a1, a2] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, 0]]) if (inP(b.p, b.n, x + a1 * w * c - a2 * d * s, z + a1 * w * s + a2 * d * c)) ok++;
      if (ok < 5) { if (ok < 3 || !inP(b.p, b.n, x, z)) continue; w *= .62; d *= .62; let k2 = 0; for (const [a1, a2] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) if (inP(b.p, b.n, x + a1 * w * c - a2 * d * s, z + a1 * w * s + a2 * d * c)) k2++; if (k2 < 4) continue; }
      if (w < 3.5 || d < 3.5 || busy(x, z, Math.min(w, d) * .5)) continue; put(x, z, w, d, b.a, false); } }
  t = { k, u, v, cx: X0 + T / 2, cz: Z0 + T / 2, rec: new Float32Array(rec), yard, n: rec.length / N, use: ++EST };
  tileCache.set(k, t); if (tileCache.size > 260) { let o = null; for (const q of tileCache.values()) if (!q.live && (!o || q.use < o.use)) o = q; if (o) tileCache.delete(o.k); }
  return t;
}
export function cityHit(x, y, z, r) {
  for (let i = Math.floor((x - 24 - r) / T); i <= Math.floor((x + 24 + r) / T); i++) for (let j = Math.floor((z - 24 - r) / T); j <= Math.floor((z + 24 + r) / T); j++) {
    const k = (i + 512) * 1024 + j + 512; if (!bIdx.has(k) && !kIdx.has(k)) continue; const t = genTile(k), a = t.rec;
    for (let q = 0; q < a.length; q += N) { const dx = x - a[q], dz = z - a[q + 1]; if (dx > 60 || dx < -60 || dz > 60 || dz < -60 || y - 2.4 > a[q + 5]) continue; const c = Math.cos(a[q + 4]), s = Math.sin(a[q + 4]); if (Math.abs(dx * c + dz * s) < a[q + 2] / 2 + r && Math.abs(-dx * s + dz * c) < a[q + 3] / 2 + r) return true; }
  } return false;
}

// ---------- building shader ----------
export const NIGHT = { value: 0 }, SKYC = { value: new THREE.Color('#9fc3e6') };
function boxGeo(parapet) { // unit footprint, metres offsets in `off`
  const P = [], O = [], Nn = [], I = []; const quad = (a, b, c, d, n) => { const k = P.length / 3; for (const [p, o] of [a, b, c, d]) { P.push(...p); O.push(...o); Nn.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const C = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], NN = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]], H = parapet ? .75 : 0, t = .22, z = [0, 0, 0];
  for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; quad([[b[0], 0, b[1]], z], [[a[0], 0, a[1]], z], [[a[0], 1, a[1]], [0, H, 0]], [[b[0], 1, b[1]], [0, H, 0]], NN[i]);
    if (parapet) { const ia = [-Math.sign(a[0]) * t, 0, -Math.sign(a[1]) * t], ib = [-Math.sign(b[0]) * t, 0, -Math.sign(b[1]) * t], hi = o => [o[0], H, o[2]];
      quad([[b[0], 1, b[1]], [0, H, 0]], [[a[0], 1, a[1]], [0, H, 0]], [[a[0], 1, a[1]], hi(ia)], [[b[0], 1, b[1]], hi(ib)], [0, 1, 0]); quad([[a[0], 1, a[1]], ia], [[b[0], 1, b[1]], ib], [[b[0], 1, b[1]], hi(ib)], [[a[0], 1, a[1]], hi(ia)], NN[i].map(v => -v)); } }
  const q = parapet ? t : 0; quad([[-.5, 1, -.5], [q, 0, q]], [[-.5, 1, .5], [q, 0, -q]], [[.5, 1, .5], [-q, 0, -q]], [[.5, 1, -.5], [-q, 0, q]], [0, 1, 0]);
  return { P: new Float32Array(P), O: new Float32Array(O), N: new Float32Array(Nn), I: new Uint16Array(I) };
}
const G_BOX = boxGeo(false), G_PAR = boxGeo(true);
const G_GAB = (() => { const e = .35, P = [], O = [], Nn = [], I = []; const add = (vs, n) => { const k = P.length / 3; for (const [p, o] of vs) { P.push(...p); O.push(...o); Nn.push(...n); } for (let i = 2; i < vs.length; i++) I.push(k, k + i - 1, k + i); };
  add([[[-.5, 0, .5], [-e, 0, e]], [[.5, 0, .5], [e, 0, e]], [[.5, 1, 0], [e, 0, 0]], [[-.5, 1, 0], [-e, 0, 0]]], [0, .95, .3]); add([[[.5, 0, -.5], [e, 0, -e]], [[-.5, 0, -.5], [-e, 0, -e]], [[-.5, 1, 0], [-e, 0, 0]], [[.5, 1, 0], [e, 0, 0]]], [0, .95, -.3]);
  add([[[.5, 0, .5], [0, 0, 0]], [[.5, 0, -.5], [0, 0, 0]], [[.5, 1, 0], [0, 0, 0]]], [1, 0, 0]); add([[[-.5, 0, -.5], [0, 0, 0]], [[-.5, 0, .5], [0, 0, 0]], [[-.5, 1, 0], [0, 0, 0]]], [-1, 0, 0]);
  return { P: new Float32Array(P), O: new Float32Array(O), N: new Float32Array(Nn), I: new Uint16Array(I) }; })();
const G_WALL = (() => { const P = [], O = [], Nn = [], I = [], t = .2; const quad = (vs, n) => { const k = P.length / 3; for (const [p, o] of vs) { P.push(...p); O.push(...o); Nn.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }; const C = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], NN = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]], z = [0, 0, 0];
  for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], ia = [-Math.sign(a[0]) * t, 0, -Math.sign(a[1]) * t], ib = [-Math.sign(b[0]) * t, 0, -Math.sign(b[1]) * t]; quad([[[b[0], 0, b[1]], z], [[a[0], 0, a[1]], z], [[a[0], 1, a[1]], z], [[b[0], 1, b[1]], z]], NN[i]); quad([[[a[0], 0, a[1]], ia], [[b[0], 0, b[1]], ib], [[b[0], 1, b[1]], ib], [[a[0], 1, a[1]], ia]], NN[i].map(v => -v)); quad([[[b[0], 1, b[1]], z], [[a[0], 1, a[1]], z], [[a[0], 1, a[1]], ia], [[b[0], 1, b[1]], ib]], [0, 1, 0]); }
  return { P: new Float32Array(P), O: new Float32Array(O), N: new Float32Array(Nn), I: new Uint16Array(I) }; })();
const RISE = { value: 2400 };
const VHEAD = 'attribute vec3 off; attribute vec4 iA; attribute vec4 iB; attribute vec3 iC; attribute vec3 iR; uniform float uRise; varying vec4 vF; flat varying vec3 vSt; varying vec3 vWall; varying vec3 vRoof; flat varying float vFace;\n';
const VPOS = `
  float ca = cos(iA.w), sa = sin(iA.w); float hh = iA.z; vec3 lp = vec3(position.x * iB.x + off.x, position.y * hh + off.y, position.z * iB.y + off.z);
  #ifdef GABLE
  lp.y += iB.z;
  #endif
  float dist0 = distance((modelMatrix * vec4(iA.x, 0.0, iA.y, 1.0)).xz, cameraPosition.xz); lp.y *= 1.0 - smoothstep(uRise * 0.86, uRise, dist0);
  vec3 transformed = vec3(iA.x + lp.x * ca - lp.z * sa, lp.y, iA.y + lp.x * sa + lp.z * ca);`;
const VNOR = `
  float ca0 = cos(iA.w), sa0 = sin(iA.w); vec3 objectNormal = vec3(normal.x * ca0 - normal.z * sa0, normal.y, normal.x * sa0 + normal.z * ca0);
  #ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
  #endif`;
function patch(m, kind, lite) {
  m.defines = { ...(m.defines || {}), ...(kind === 'gable' ? { GABLE: 1 } : {}), ...(lite ? { LITE: 1 } : {}) };
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = NIGHT; sh.uniforms.uSky = SKYC; sh.uniforms.uRise = RISE;
    sh.vertexShader = VHEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', VNOR).replace('#include <begin_vertex>', VPOS + `
      bool sx = abs(normal.x) > 0.5; vFace = abs(normal.y) > 0.5 ? 1.0 : 0.0; float len = sx ? iB.y : iB.x; vF = vec4((sx ? lp.z * sign(normal.x) : -lp.x * sign(normal.z)) + len * 0.5, lp.y, len, hh); if (vFace > 0.5) vF.xy = lp.xz; vSt = vec3(iB.z, iB.w, sx ? 1.0 + sign(normal.x) : 3.0 + sign(normal.z)); vWall = iC; vRoof = iR;`);
    sh.fragmentShader = `uniform float uNight; uniform vec3 uSky; varying vec4 vF; flat varying vec3 vSt; varying vec3 vWall; varying vec3 vRoof; flat varying float vFace;
      float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
      float pl(float x, float a, float b, float w){ return clamp((x - a) / w + 0.5, 0.0, 1.0) * clamp((b - x) / w + 0.5, 0.0, 1.0); }\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', kind === 'wallring' ? `
      { vec3 c = vWall; float w = fwidth(vF.x) + 0.01; float n = vn(vF.xy * 1.3 + vSt.y); c *= 0.80 + 0.28 * n; c *= mix(0.62, 1.0, smoothstep(0.0, 0.7, vF.y));
        if (vFace < 0.5 && abs(vSt.z - 2.0) < 0.5) { float g = pl(vF.x, vF.z * 0.5 - 1.6, vF.z * 0.5 + 1.2, w); vec3 gc = h1(vec2(vSt.y, 3.0)) < 0.5 ? vec3(0.10, 0.22, 0.36) : vec3(0.30, 0.10, 0.07); gc *= 0.75 + 0.35 * step(0.5, fract(vF.x * 3.0)); c = mix(c, gc, g); }
        diffuseColor.rgb = c; }` : kind === 'gable' ? `
      { vec3 c = vRoof; float u = vF.x, w = fwidth(u * 5.0) + 0.001; float cor = 0.5 + 0.5 * sin(u * 31.4); cor = mix(cor, 0.5, clamp(w * 1.2, 0.0, 1.0)); float rust = smoothstep(0.52, 0.86, vn(vF.xy * 0.55 + vSt.y) * 0.65 + vn(vF.xy * 2.7) * 0.35);
        c *= 0.82 + 0.26 * cor; c = mix(c, vec3(0.30, 0.15, 0.08), rust * 0.62 * step(0.35, h1(vec2(vSt.y, 5.0)))); c *= 0.86 + 0.2 * vn(vF.xy * 0.9 + 7.0); c = mix(c, c * 0.72, pl(fract(vF.y / 2.4), 0.0, 0.03, 0.03));
        diffuseColor.rgb = vFace > 0.5 ? c : vWall * 0.9; }` : `
      { float st = vSt.x, sd = vSt.y; vec3 c;
        if (vFace > 0.5) { // flat concrete roof or tin (far view)
          vec2 p = vF.xy; c = vRoof; float g = vn(p * 0.35 + sd) * 0.6 + vn(p * 1.7 + sd) * 0.4; c *= st > 4.5 ? 0.86 + 0.2 * g : 0.80 + 0.26 * g;
          #ifndef LITE
          float stain = smoothstep(0.55, 0.8, vn(p * 0.8 + sd * 1.7)); if (st < 4.5) c = mix(c, c * vec3(0.62, 0.59, 0.55), stain * 0.42);
          #endif
        } else {
          float u = vF.x, y = vF.y, L = vF.z, H = vF.w, FH = 3.15; float wu = fwidth(u) + 0.004, wy = fwidth(y) + 0.004;
          float seedF = h1(vec2(sd, vSt.z)); float bays = max(1.0, floor(L / (st > 2.5 && st < 3.5 ? 2.9 : 3.4))), bw = L / bays, bu = u / bw, bi = floor(bu), bx = fract(bu) * bw; float fi = floor(y / FH), fy = y - fi * FH, nF = floor(H / FH + 0.3);
          float rnd = h1(vec2(bi + sd, fi * 7.0 + vSt.z)); float grime = vn(vec2(u * 0.7, y * 0.28) + sd); c = vWall * (0.84 + 0.24 * grime);
          #ifndef LITE
          c *= 0.95 + 0.09 * vn(vec2(u, y) * 5.0); // plaster
          float drip = smoothstep(0.62, 0.92, vn(vec2(u * 2.2 + sd, y * 0.12))); c *= 1.0 - 0.20 * drip * (st > 3.5 && st < 4.5 ? 1.6 : 1.0);
          #endif
          float above = step(1.0, fi) * step(fi, nF - 0.5); float back = step(0.80, h1(vec2(sd * 1.3, vSt.z + 2.0))); // some blind walls
          float ww = st > 1.5 && st < 3.5 ? 0.62 : 0.52, x0 = bw * 0.5 - bw * ww * 0.5, x1 = bw * 0.5 + bw * ww * 0.5; if (st > 3.5) { x0 = bw * 0.5 - 0.48; x1 = bw * 0.5 + 0.48; } if (st < 0.5 || st > 4.5) { x0 = bw * 0.5 - 0.62; x1 = bw * 0.5 + 0.62; }
          float wy0 = 0.95, wy1 = 2.35; float isW = (above + (1.0 - step(1.0, fi)) * ((st < 0.5 || st > 2.5) ? step(0.35, rnd) : 0.0)) * (1.0 - back * step(st, 2.5)); if (nF < 1.5 && (st < 0.5 || st > 4.5)) isW = step(0.45, rnd) * (1.0 - back);
          // accent colour bands on taller buildings
          if (st > 1.5 && st < 3.5) { vec3 acc = seedF < 0.3 ? vec3(0.62, 0.26, 0.14) : seedF < 0.5 ? vec3(0.15, 0.27, 0.45) : seedF < 0.66 ? vec3(0.62, 0.40, 0.12) : seedF < 0.8 ? vec3(0.22, 0.24, 0.27) : c; float ab = step(0.5, fract(bi * 0.5)) * step(0.45, h1(vec2(sd, 9.0))); c = mix(c, acc * (0.85 + 0.2 * grime), ab * above * 0.9); c *= 1.0 - 0.25 * pl(fy, 0.0, 0.16, wy); }
          float fr = pl(bx, x0 - 0.09, x1 + 0.09, wu) * pl(fy, wy0 - 0.09, wy1 + 0.09, wy) * isW, win = pl(bx, x0, x1, wu) * pl(fy, wy0, wy1, wy) * isW;
          float sill = pl(bx, x0 - 0.16, x1 + 0.16, wu) * pl(fy, wy0 - 0.20, wy0 - 0.07, wy) * isW; float shade = pl(bx, x0 - 0.1, x1 + 0.1, wu) * pl(fy, wy1 + 0.09, wy1 + 0.30, wy) * isW;
          c = mix(c, min(vec3(1.0), c * 1.16), fr); c *= 1.0 - 0.34 * shade; c *= 1.0 + 0.12 * sill; c *= 1.0 - 0.22 * isW * pl(bx, x0, x1, wu) * smoothstep(wy0 - 1.0, wy0 - 0.1, fy) * step(fy, wy0 - 0.1) * grime;
          vec3 glass = mix(vec3(0.035, 0.05, 0.06), uSky * 0.42, 0.25 + 0.45 * h1(vec2(rnd * 31.0, 2.0)) * smoothstep(wy0, wy1, fy)); float mull = pl(abs(bx - bw * 0.5), -0.03, 0.03, wu) + pl(fy, 1.86, 1.91, wy); glass = mix(glass, vec3(0.55, 0.55, 0.53), clamp(mull, 0.0, 1.0) * 0.6);
          vec3 shut = h1(vec2(sd, 4.0)) < 0.4 ? vec3(0.12, 0.23, 0.36) : h1(vec2(sd, 4.0)) < 0.65 ? vec3(0.13, 0.28, 0.20) : vec3(0.24, 0.14, 0.08); float slat = 0.72 + 0.4 * step(0.4, fract(fy * 9.0)); if (st < 1.5 || st > 3.5) glass = mix(glass, shut * mix(slat, 0.95, clamp(wy * 6.0, 0.0, 1.0)), step(0.42, rnd));
          c = mix(c, glass, win);
          // recessed balconies on towers
          if (st > 2.5 && st < 3.5) { float bal = step(0.5, fract((bi + floor(seedF * 3.0)) / 3.0)) * above * step(0.35, h1(vec2(sd, 12.0))); float hole = pl(bx, 0.18, bw - 0.18, wu) * pl(fy, 0.14, 2.72, wy) * bal; vec3 in_ = c * (0.34 + 0.18 * fy / 2.7); in_ = mix(in_, vec3(0.05, 0.06, 0.07), pl(bx, bw * 0.3, bw * 0.7, wu) * pl(fy, 0.14, 2.2, wy)); c = mix(c, in_, hole); float rail = pl(fy, 0.14, 1.08, wy) * hole; float bars = mix(step(0.55, fract(bx * 7.0)), 0.45, clamp(wu * 8.0, 0.0, 1.0)); c = mix(c, vec3(0.16, 0.17, 0.19), rail * (bars * 0.8 + pl(fy, 1.0, 1.08, wy))); }
          // street level: roller shutters, open shops and painted signs, or doors
          float gf = 1.0 - step(1.0, fi); if (st > 0.5 && st < 3.5) { float sh = pl(bx, 0.22, bw - 0.22, wu) * pl(fy, 0.05, 2.35, wy) * gf; float open = step(0.55, rnd); vec3 roll = mix(vec3(0.42, 0.44, 0.46), rnd < 0.2 ? vec3(0.12, 0.30, 0.48) : rnd < 0.35 ? vec3(0.16, 0.36, 0.24) : vec3(0.44, 0.45, 0.45), 0.8) * mix(0.8 + 0.3 * step(0.5, fract(fy * 6.0)), 0.95, clamp(wy * 5.0, 0.0, 1.0)); float gx = floor(bx * 3.2) + bi * 7.0, gy = floor(fy * 2.6); float hg = h1(vec2(gx + sd, gy)); vec3 goods = hg < 0.3 ? vec3(0.30, 0.20, 0.11) : hg < 0.5 ? vec3(0.34, 0.31, 0.25) : hg < 0.66 ? vec3(0.30, 0.09, 0.06) : hg < 0.8 ? vec3(0.08, 0.15, 0.25) : vec3(0.30, 0.25, 0.07); vec3 inside = mix(vec3(0.045, 0.038, 0.03), goods * (0.55 + 0.4 * vn(vec2(bx * 9.0, fy * 9.0) + sd)), step(0.35, fy) * step(fy, 1.9) * step(0.22, fract(fy * 2.6)) * 0.75); c = mix(c, mix(roll, inside, open), sh);
            float sg = pl(fy, 2.45, 3.05, wy) * gf * step(0.25, h1(vec2(bi + sd, 21.0))) * pl(bx, 0.08, bw - 0.08, wu); float hs = h1(vec2(bi * 3.0 + sd, 22.0)); vec3 sc = hs < 0.2 ? vec3(0.60, 0.07, 0.06) : hs < 0.42 ? vec3(0.04, 0.19, 0.46) : hs < 0.58 ? vec3(0.03, 0.32, 0.17) : hs < 0.74 ? vec3(0.82, 0.50, 0.05) : vec3(0.80, 0.80, 0.78); float tx = step(0.42, h1(vec2(floor(bx * 6.0) + bi * 13.0, sd))) * pl(fy, 2.62, 2.88, wy) * pl(bx, 0.5, bw - 0.5, wu); c = mix(c, mix(sc, hs < 0.74 ? vec3(0.88) : vec3(0.07, 0.13, 0.34), tx * 0.85), sg); }
          else { float dr = pl(bx, bw * 0.5 - 0.5, bw * 0.5 + 0.5, wu) * pl(fy, 0.0, 2.1, wy) * gf * step(rnd, 0.24); c = mix(c, h1(vec2(sd, 8.0)) < 0.5 ? vec3(0.10, 0.20, 0.32) : vec3(0.26, 0.13, 0.07), dr); }
          // crumbling plaster in the old town
          if (st > 3.5 && st < 4.5) { float cr = smoothstep(0.50, 0.62, vn(vec2(u, y) * 0.55 + sd) * 0.7 + vn(vec2(u, y) * 2.1) * 0.3); c = mix(c, vec3(0.42, 0.35, 0.25) * (0.7 + 0.5 * vn(vec2(u * 1.6, y * 3.0))), cr * 0.75 * (1.0 - win)); }
          totalEmissiveRadiance += c * vec3(1.0, 0.70, 0.40) * uNight * 0.16 * exp(-y / 5.0) * step(0.5, st) * step(st, 4.5); c *= mix(0.60, 1.0, smoothstep(0.0, 1.4, y)); c = mix(c, vec3(0.52, 0.43, 0.31), 0.30 * (1.0 - smoothstep(0.0, 1.0, y))); c *= 1.0 - 0.20 * pl(y, H + 0.02, H + 0.12, wy + 0.05);
          float lit = step(0.58, h1(vec2(bi * 5.0 + sd, fi + vSt.z * 3.0))); totalEmissiveRadiance += (vec3(1.0, 0.72, 0.38) * win * lit * 0.75 + vec3(1.0, 0.80, 0.52) * gf * pl(bx, 0.22, bw - 0.22, wu) * pl(fy, 0.05, 2.35, wy) * step(0.5, st) * step(st, 3.5) * 0.5) * uNight;
        }
        diffuseColor.rgb = c; }`);
  };
  m.customProgramCacheKey = () => 'bld' + kind + (lite ? 'L' : 'H'); return m;
}
function depthMat(kind) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.defines = kind === 'gable' ? { GABLE: 1 } : {}; m.onBeforeCompile = sh => { sh.uniforms.uRise = RISE; sh.vertexShader = 'attribute vec3 off; attribute vec4 iA; attribute vec4 iB; uniform float uRise;\n' + sh.vertexShader.replace('#include <begin_vertex>', VPOS.replace(/float dist0[^;]*;[^;]*;/, '')); }; m.customProgramCacheKey = () => 'bd' + kind; return m; }
let MAT = null;
export function cityMaterials(lite) { if (!MAT) MAT = { bld: patch(new THREE.MeshLambertMaterial({ color: '#fff' }), 'bld', lite), gable: patch(new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide }), 'gable', lite), ring: patch(new THREE.MeshLambertMaterial({ color: '#fff' }), 'wallring', lite), dBld: depthMat('bld'), dGab: depthMat('gable') }; return MAT; }
function instGeo(G, n) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(G.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(G.N, 3)); g.setAttribute('off', new THREE.BufferAttribute(G.O, 3)); g.setIndex(new THREE.BufferAttribute(G.I, 1)); g.instanceCount = n; return g; }
const at = (g, n, a, s) => g.setAttribute(n, new THREE.InstancedBufferAttribute(a, s));
// recs: Float32Array of N-float records; near = parapets and gable roofs
export function buildingMeshes(rec, cx, cz, near, rad) {
  const n = rec.length / N, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3), R = new Float32Array(n * 3), gi = []; let hm = 6;
  for (let i = 0; i < n; i++) { const q = i * N; A.set([rec[q] - cx, rec[q + 1] - cz, rec[q + 5], rec[q + 4]], i * 4); B.set([rec[q + 2], rec[q + 3], rec[q + 6], rec[q + 7]], i * 4); C.set([rec[q + 8], rec[q + 9], rec[q + 10]], i * 3); R.set([rec[q + 11], rec[q + 12], rec[q + 13]], i * 3); hm = Math.max(hm, rec[q + 5]); if (near && rec[q + 14] > 0) gi.push(i); }
  const M = cityMaterials(), out = []; const sph = new THREE.Sphere(new THREE.Vector3(0, hm / 2, 0), rad + hm);
  const mk = (g, m, d) => { g.boundingSphere = sph; const o = new THREE.Mesh(g, m); o.position.set(cx, 0, cz); o.customDepthMaterial = d; o.matrixAutoUpdate = false; o.updateMatrix(); out.push(o); return o; };
  if (!near) { const g = instGeo(G_BOX, n); at(g, 'iA', A, 4); at(g, 'iB', B, 4); at(g, 'iC', C, 3); at(g, 'iR', R, 3); mk(g, M.bld, M.dBld); return out; }
  const flat = []; for (let i = 0; i < n; i++) if (!(rec[i * N + 14] > 0)) flat.push(i);
  const pick = (ids, a, s) => { const o = new Float32Array(ids.length * s); ids.forEach((i, k) => o.set(a.subarray(i * s, i * s + s), k * s)); return o; };
  for (const [ids, G] of [[flat, G_PAR], [gi, G_BOX]]) if (ids.length) { const g = instGeo(G, ids.length); at(g, 'iA', pick(ids, A, 4), 4); at(g, 'iB', pick(ids, B, 4), 4); at(g, 'iC', pick(ids, C, 3), 3); at(g, 'iR', pick(ids, R, 3), 3); mk(g, M.bld, M.dBld).castShadow = true; }
  if (gi.length) { const g = instGeo(G_GAB, gi.length), a = pick(gi, A, 4), b = pick(gi, B, 4); gi.forEach((i, k) => { const q = i * N; b[k * 4 + 2] = a[k * 4 + 2]; a[k * 4 + 2] = rec[q + 14]; if (b[k * 4] < b[k * 4 + 1]) { const w = b[k * 4]; b[k * 4] = b[k * 4 + 1]; b[k * 4 + 1] = w; a[k * 4 + 3] += Math.PI / 2; } }); at(g, 'iA', a, 4); at(g, 'iB', b, 4); at(g, 'iC', pick(gi, C, 3), 3); at(g, 'iR', pick(gi, R, 3), 3); mk(g, M.gable, M.dGab).castShadow = true; }
  return out;
}
function ringMesh(yard, cx, cz) { const n = yard.length; if (!n) return null; const A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3); yard.forEach((y, i) => { A.set([y[0] - cx, y[1] - cz, y[5], y[4]], i * 4); B.set([y[2], y[3], 0, y[6] * 997], i * 4); const c = WALL[y[6] * WALL.length | 0]; C.set([c.r * .92, c.g * .9, c.b * .86], i * 3); }); const g = instGeo(G_WALL, n); at(g, 'iA', A, 4); at(g, 'iB', B, 4); at(g, 'iC', C, 3); at(g, 'iR', C, 3); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 300); const m = new THREE.Mesh(g, cityMaterials().ring); m.position.set(cx, 0, cz); m.matrixAutoUpdate = false; m.updateMatrix(); m.customDepthMaterial = cityMaterials().dBld; m.castShadow = true; return m; }

// ---------- roads ----------
export const ROADM = { v: null };
export function roadNight(n) { if (ROADM.v) ROADM.v.forEach((m, k) => { m.emissive.set('#ffb469'); m.emissiveMap = m.map; m.emissiveIntensity = n * (k < 3 ? .30 : .07); m.needsUpdate = true; }); }
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function roadTex(kind) {
  const W = 256, H = 512, c = cvs(W, H), x = c.getContext('2d'), r = rngOf(31 + kind), sp = (n, f) => { for (let i = 0; i < n; i++) f(r() * W, r() * H); };
  if (kind === 3) { x.fillStyle = '#c0a67e'; x.fillRect(0, 0, W, H); sp(1500, (a, b) => { x.fillStyle = r() < .5 ? 'rgba(120,96,66,.13)' : 'rgba(232,214,178,.16)'; const q = 2 + r() * 12; x.fillRect(a, b, q, q * (1 + r() * 2)); }); for (const u of [78, 178]) { const g = x.createLinearGradient(u - 26, 0, u + 26, 0); g.addColorStop(0, 'rgba(110,88,60,0)'); g.addColorStop(.5, 'rgba(110,88,60,.30)'); g.addColorStop(1, 'rgba(110,88,60,0)'); x.fillStyle = g; x.fillRect(u - 26, 0, 52, H); } sp(420, (a, b) => { x.fillStyle = `rgba(${r() < .5 ? '90,80,70' : '235,228,215'},.5)`; x.fillRect(a, b, 1 + r() * 2, 1 + r() * 2); }); }
  else { const M = kind === 0; x.fillStyle = '#b7ab97'; x.fillRect(0, 0, W, H); const e = M ? 24 : 16; x.fillStyle = '#55555a'; x.fillRect(e, 0, W - 2 * e, H); sp(9000, (a, b) => { x.fillStyle = r() < .5 ? 'rgba(24,24,26,.16)' : 'rgba(168,164,156,.13)'; x.fillRect(a, b, 1 + r() * 1.4, 1 + r() * 2.4); }); sp(9, (a, b) => { x.fillStyle = 'rgba(30,30,32,.22)'; x.fillRect(a, b, 12 + r() * 26, 24 + r() * 60); }); for (const u of [.30, .42, .60, .72]) { const g = x.createLinearGradient(W * u - 12, 0, W * u + 12, 0); g.addColorStop(0, 'rgba(26,26,28,0)'); g.addColorStop(.5, 'rgba(26,26,28,.20)'); g.addColorStop(1, 'rgba(26,26,28,0)'); x.fillStyle = g; x.fillRect(W * u - 12, 0, 24, H); }
    for (const s of [0, 1]) { const g = x.createLinearGradient(s ? W - e : e, 0, s ? W - e - 34 : e + 34, 0); g.addColorStop(0, 'rgba(176,152,112,.75)'); g.addColorStop(1, 'rgba(176,152,112,0)'); x.fillStyle = g; x.fillRect(s ? W - e - 34 : e, 0, 34, H); for (let y = 0; y < H; y += 32) { x.fillStyle = kind < 2 ? (y / 32 % 2 ? '#e4e0d4' : '#caa53a') : '#a89c86'; x.fillRect(s ? W - e : e - 5, y, 5, 32); } for (let y = 0; y < H; y += 16) { x.fillStyle = 'rgba(80,70,55,.25)'; x.fillRect(s ? W - e + 5 : 0, y, e - 5, 1); } }
    if (M) { x.fillStyle = '#b49a72'; x.fillRect(W / 2 - 13, 0, 26, H); x.fillStyle = '#d9d4c6'; x.fillRect(W / 2 - 15, 0, 4, H); x.fillRect(W / 2 + 11, 0, 4, H); sp(160, (a, b) => { if (Math.abs(a - W / 2) < 10) { x.fillStyle = 'rgba(96,116,58,.6)'; x.fillRect(a, b, 4, 4); } }); }
    x.fillStyle = 'rgba(232,230,222,.8)'; for (let y = 0; y < H; y += 128) if (M) { x.fillRect(74, y, 3, 56); x.fillRect(W - 77, y, 3, 56); } else x.fillRect(W / 2 - 2, y, 3, 60); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function buildRoads(scene, lite) {
  const CH = 1600, ch = new Map(), LEN = [26, 24, 22, 16, 16], grp = new THREE.Group(); scene.add(grp);
  for (const r of ROADS) { if (r.k > 3 && lite) continue; const kk = r.k === 0 && r.dual ? 1 : r.k === 0 ? 0 : Math.min(3, r.k), hw = r.hw, P = r.pts, n = P.length; let s = 0, pl = null;
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(n - 1, i + 1)]; let d1 = Math.hypot(b.x - a.x, b.z - a.z) || 1, d2 = Math.hypot(c.x - b.x, c.z - b.z) || 1, n1x = -(b.z - a.z) / d1, n1z = (b.x - a.x) / d1, n2x = -(c.z - b.z) / d2, n2z = (c.x - b.x) / d2; if (!i) { n1x = n2x; n1z = n2z; } if (i === n - 1) { n2x = n1x; n2z = n1z; } let mx = n1x + n2x, mz = n1z + n2z, ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml; const k = hw / Math.max(.5, mx * n1x + mz * n1z); if (i) s += d1;
      const cur = [b.x + mx * k, b.z + mz * k, b.x - mx * k, b.z - mz * k, s / LEN[r.k]];
      if (pl) { const key = kk + '_' + Math.floor(b.x / CH) + '_' + Math.floor(b.z / CH); if (!ch.has(key)) ch.set(key, { kk, p: [], u: [], i: [] }); const g = ch.get(key), v = g.p.length / 3; g.p.push(pl[0], 0, pl[1], pl[2], 0, pl[3], cur[0], 0, cur[1], cur[2], 0, cur[3]); g.u.push(0, pl[4], 1, pl[4], 0, cur[4], 1, cur[4]); g.i.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); } pl = cur; } }
  const mats = ROADM.v = [0, 1, 2, 3].map(k => new THREE.MeshLambertMaterial({ map: roadTex(k), polygonOffset: true, polygonOffsetFactor: -1 - (3 - k) * .5, polygonOffsetUnits: -2 - (3 - k) })), Y = [.075, .065, .055, .035];
  for (const g of ch.values()) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); geo.setIndex(g.i); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mats[g.kk]); m.position.y = Y[g.kk]; m.renderOrder = -1; m.receiveShadow = true; m.userData.kk = g.kk; grp.add(m); }
  return grp;
}
// far view: roofs painted from the real footprints (blended in by the ground shader beyond the 3D radius)
export function paintRoofs(ctx, S, X0, Z0) {
  const pat = cvs(64, 64), y = pat.getContext('2d'), r = rngOf(5); y.fillStyle = '#b9a88a'; y.fillRect(0, 0, 64, 64); const cl = [...TIN, ...FLAT, ...FLAT, ...FLAT].map(c => '#' + c.getHexString()); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { y.fillStyle = cl[r() * cl.length | 0]; y.fillRect(i * 16 + 2, j * 16 + 2, 12, 12); }
  const p = ctx.createPattern(pat, 'repeat');
  for (const b of BLK) { ctx.setTransform(S, 0, 0, S, -X0 * S, -Z0 * S); ctx.beginPath(); for (let j = 0; j < b.n; j++) j ? ctx.lineTo(b.p[j * 2], b.p[j * 2 + 1]) : ctx.moveTo(b.p[0], b.p[1]); ctx.closePath(); if (p.setTransform) p.setTransform(new DOMMatrix().rotate(b.a * 57.2958)); ctx.fillStyle = p; ctx.fill(); }
  ctx.setTransform(S, 0, 0, S, -X0 * S, -Z0 * S); for (let i = 0; i < BP.length / 2; i++) { const w = BS[i * 4] / 2, d = BS[i * 4 + 1] / 2, a = BS[i * 4 + 2] / 255 * Math.PI; ctx.save(); ctx.translate(BP[i * 2] / 2, BP[i * 2 + 1] / 2); ctx.rotate(a); ctx.fillStyle = cl[hash(i, 3) % cl.length]; ctx.fillRect(-w / 2, -d / 2, w, d); ctx.restore(); }
}
export function paintRoads(ctx, minK = 4) { ctx.lineCap = ctx.lineJoin = 'round'; for (const pass of [4, 3, 2, 1, 0]) { ctx.strokeStyle = ['#4a4a4d', '#4d4d50', '#545355', '#bda47c', '#b79d74'][pass]; ctx.lineWidth = RW_HALF[pass] * 1.8; ctx.beginPath(); for (const r of ROADS) if (r.k === pass && r.k <= minK) r.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.stroke(); } }
export function paintBlocks(ctx, col) { ctx.fillStyle = col; ctx.beginPath(); for (const b of BLK) { for (let j = 0; j < b.n; j++) j ? ctx.lineTo(b.p[j * 2], b.p[j * 2 + 1]) : ctx.moveTo(b.p[0], b.p[1]); ctx.closePath(); } ctx.fill(); }
export function lightPoints(step) { const o = []; const r = rngOf(9); for (const b of BLK) { const a = Math.max(1, (b.p.length / 2 | 0)); void a; let A = 0; for (let j = 0; j < b.n; j++) { const q = (j + 1) % b.n; A += b.p[j * 2] * b.p[q * 2 + 1] - b.p[q * 2] * b.p[j * 2 + 1]; } A = Math.abs(A) / 2; const n = Math.min(40, A / (260 * step)); for (let i = 0; i < n; i++) o.push(b.cx + (r() - .5) * Math.sqrt(A), 3 + r() * 5, b.cz + (r() - .5) * Math.sqrt(A)); } for (let i = 0; i < BP.length / 2; i += 2 * step) o.push(BP[i * 2] / 2, 3 + r() * 7, BP[i * 2 + 1] / 2); return o; }

// ---------- streaming ----------
export function createCity(scene, Q, props) {
  const lite = Q === 'low'; cityMaterials(lite); const R = { low: 1200, medium: 2400, high: 3800 }[Q], RN = { low: 330, medium: 540, high: 950 }[Q], RP = { low: 240, medium: 400, high: 700 }[Q]; RISE.value = R;
  const grp = new THREE.Group(), live = new Map(); scene.add(grp); let lx = 1e9, lz = 1e9, want = [];
  const disp = o => { o.traverse(m => { if (m.isMesh) { if (!m.userData.shared) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); } }); grp.remove(o); };
  function update(x, z, budget = 1) {
    if (Math.hypot(x - lx, z - lz) > 60) { lx = x; lz = z; want = []; const n = Math.ceil(R / T) + 1, iu = Math.floor(x / T), iv = Math.floor(z / T), keep = new Set();
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const k = (iu + i + 512) * 1024 + iv + j + 512; if (!bIdx.has(k) && !kIdx.has(k)) continue; const cx = (iu + i + .5) * T, cz = (iv + j + .5) * T, d = Math.hypot(cx - x, cz - z); if (d > R + T * .72) continue; keep.add(k); const lod = d < RN + T * .5 ? 2 : 1, pr = d < RP + T * .5, L = live.get(k); if (!L || L.lod !== lod || L.pr !== pr) want.push([d - (L ? 0 : 400), k, lod, pr]); }
      for (const [k, L] of live) if (!keep.has(k)) { L.o.forEach(disp); if (L.p) disp(L.p); L.t.live = false; live.delete(k); } want.sort((a, b) => a[0] - b[0]); }
    for (let c = 0; c < budget && want.length; c++) { const [, k, lod, pr] = want.shift(); let L = live.get(k); const t = genTile(k); t.live = true; if (!L) { L = { t, o: [], lod: 0, pr: false, p: null }; live.set(k, L); }
      if (L.lod !== lod) { const o = t.n ? buildingMeshes(t.rec, t.cx, t.cz, lod === 2, T * .72) : []; if (lod === 2) { const w = ringMesh(t.yard, t.cx, t.cz); if (w) o.push(w); } o.forEach(m => { m.receiveShadow = lod === 2; grp.add(m); }); L.o.forEach(disp); L.o = o; L.lod = lod; }
      if (L.pr !== pr) { if (L.p) disp(L.p); L.p = pr && props ? props(t) : null; if (L.p) grp.add(L.p); L.pr = pr; } }
    return want.length;
  }
  return { group: grp, update, get pending() { return want.length; }, R, live };
}
export { T as TILE, N as REC, rngOf, hash };
