// Realistic people: photographic avatars and motion capture (Microsoft Rocketbox, MIT licence), dressed for Mogadishu.
import * as THREE from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { HB, HP, CB, HDIR, CLIPS, HBIN, HIMG } from './human_data.js';
import { ACC, GR, GL } from './acc_data.js';

const b64 = s => { const a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return u; };
const B = Object.fromEntries(HB.map((n, i) => [n.replace('Bip01_', ''), i])); B.root = 0; const NB = HB.length;
let QL = 'medium', LOWP = false; export function setPeopleQuality(q) { QL = q; LOWP = q === 'low'; }
export const F_SCALE = 1, PTIME = { value: 0 }, INDOOR = { value: 0 }, INLIGHT = { value: new THREE.Color(1, 1, 1) };
export const SKINS = { deep: [70, 43, 30], brown: [103, 66, 44], tan: [134, 92, 64], light: [170, 124, 92] }, SKT = { deep: .74, brown: 1, tan: 1.30, light: 1.62 };
export const UNIFORMS = { captain: 'Jubba captain', navy: 'Navy jacket', flight: 'Flight suit', desert: 'Desert suit', army: 'SNA soldier' };
export const HEADGEAR = { cap: 'Cap', headset: 'Headset', helmet: 'Flight helmet', none: 'None' };
export const FACES = { m: ['shi', 'den', 'afr', 'kha', 'sui'], f: ['crw', 'aba'] };

// ---------- data ----------
let BUF = null; const AVC = {}, CLC = {};
const bin = () => BUF || (BUF = gunzipSync(b64(HBIN)).slice().buffer);
const undelta = (a, st) => { const n = a.length / st, o = new a.constructor(a.length); for (let c = 0; c < st; c++) { let v = 0; for (let i = 0; i < n; i++) { v += a[c * n + i]; o[i * st + c] = v; v = o[i * st + c]; } } return o; };
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
function avatar(id) {
  if (AVC[id]) return AVC[id]; const d = HDIR[id], b = bin(), n = d.n, A = { id, n, d };
  A.pos = undelta(new Int16Array(b, d.p, n * 3), 3); A.nor = undelta(new Int8Array(b, d.no, n * 3), 3); A.uv = undelta(new Uint16Array(b, d.uv, n * 2), 2); A.bi = new Uint8Array(b, d.bi, n * 4); A.bw = new Uint8Array(b, d.bw, n * 4);
  A.idx = d.i.map(([o, k]) => { const s = new Uint16Array(b, o, k), r = new Uint16Array(k); let v = 0; for (let i = 0; i < k; i++) { v = (v + s[i]) & 65535; r[i] = v; } return r; }); A.nv = [n, d.n1, d.n2, d.n3];
  // rest pose: inverse matrices, local rotations and offsets
  A.inv = new Float32Array(NB * 16); A.lq = new Float32Array(NB * 4); A.lt = new Float32Array(NB * 3); A.wp = d.rest.map(r => new THREE.Vector3(r[0], r[1], r[2])); A.wq = d.rest.map(r => new THREE.Quaternion(r[3], r[4], r[5], r[6]).normalize());
  for (let i = 0; i < NB; i++) { _m.compose(A.wp[i], A.wq[i], ONE).invert().toArray(A.inv, i * 16); const p = HP[i]; if (p < 0) { A.wq[i].toArray(A.lq, 0); A.wp[i].toArray(A.lt, 0); } else { _q.copy(A.wq[p]).invert(); _p.copy(A.wp[i]).sub(A.wp[p]).applyQuaternion(_q).toArray(A.lt, i * 3); _q.multiply(A.wq[i]).toArray(A.lq, i * 4); } }
  A.fem = id === 'crj' || id === 'crw' || id === 'aba' || id === 'pf'; A.hs = A.wp[0].y / (A.fem ? .919 : .895);
  A.eye = A.wp[B.LEye].clone().add(A.wp[B.REye]).multiplyScalar(.5); A.eyeW = Math.abs(A.wp[B.LEye].x - A.wp[B.REye].x);
  A.lid = [B.LEyeBlinkTop, B.REyeBlinkTop].map(i => new THREE.Vector3(0, -.0112, .0008).applyQuaternion(A.wq[HP[i]].clone().invert())); A.jaw = new THREE.Vector3(1, 0, 0).applyQuaternion(A.wq[B.Head].clone().invert());
  return AVC[id] = A;
}
function clip(k) { if (CLC[k]) return CLC[k]; const c = CLIPS[k], b = bin(), nc = CB.length, q = new Int16Array(b, c.q, c.n * nc * 3), f = new Float32Array(c.n * nc * 4), po = new Int16Array(b, c.p, c.n * 3), pos = new Float32Array(c.n * 3);
  for (let j = 0; j < nc; j++) for (let a = 0; a < 3; a++) { let v = 0; const o = (j * 3 + a) * c.n; for (let i = 0; i < c.n; i++) { v = (v + q[o + i]) << 16 >> 16; f[(i * nc + j) * 4 + a] = v / 32767; } }
  for (let i = 0; i < c.n * nc; i++) { const x = f[i * 4], y = f[i * 4 + 1], z = f[i * 4 + 2]; f[i * 4 + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); } for (let i = 0; i < c.n * 3; i++) pos[i] = po[i] / 10000;
  return CLC[k] = { n: c.n, T: c.T, st: c.st, q: f, p: pos }; }

// ---------- textures ----------
const TX = {}, waits = [];
function image(b, w, cb) { const im = new Image(); waits.push(new Promise(r => { im.onload = () => { cb(im); r(); }; im.onerror = r; })); im.src = 'data:image/webp;base64,' + b; }
function tex(id) {
  if (TX[id]) return TX[id]; const [c, n, m] = HIMG[id], W = { low: 1024, medium: 1536, high: 2048 }[QL], mk = (b, w, srgb, fill) => { const cv = document.createElement('canvas'); cv.width = cv.height = 4; const x = cv.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOWP ? 2 : 8; image(b, w, im => { const k = Math.min(1, w / im.width); let s = im; if (k < 1) { s = document.createElement('canvas'); s.width = Math.round(im.width * k); s.height = Math.round(im.height * k); const y = s.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(im, 0, 0, s.width, s.height); } t.dispose(); t.image = s; t.needsUpdate = true; }); return t; };
  return TX[id] = { map: mk(c, W, true, '#5a4a40'), nor: LOWP ? null : mk(n, QL === 'high' ? 1024 : 768, false, '#8080ff'), mask: mk(m, 512, false, '#000000') };
}
export function loadPeople(step) { const ids = Object.keys(HIMG); ids.forEach(id => { avatar(id); tex(id); }); let k = 0; for (const w of waits) w.then(() => step && step(++k / waits.length)); return Promise.all(waits); }

// ---------- material ----------
const lin = c => new THREE.Color(c), lumOf = c => c.r * .2126 + c.g * .7152 + c.b * .0722;
const INL = `{ vec3 N = normalize(normal), U = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), V = normalize(vViewPosition), K = normalize(U * 1.1 + vec3(0.35, 0.0, 0.9)); float wr = clamp(dot(N, K) * 0.62 + 0.38, 0.0, 1.0), up = dot(N, U) * 0.5 + 0.5; vec3 li = vec3(0.30, 0.31, 0.33) + vec3(0.36, 0.355, 0.34) * up + vec3(0.62, 0.60, 0.55) * wr * wr; float sp = pow(max(dot(N, normalize(K + V)), 0.0), mix(10.0, 24.0, mkS)) * mix(0.012, 0.055, mkS), rm = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  vec3 ind = diffuseColor.rgb * li + diffuseColor.rgb * vec3(0.34, 0.11, 0.06) * (1.0 - abs(dot(N, K))) * 0.4 * mkS + vec3(sp) + rm * 0.03; outgoingLight = mix(outgoingLight, ind * uInL, uIndoor); }\n #include <opaque_fragment>`;
// VAT: whole crowds move from one baked clip, read in the vertex shader
const VATV = `{ float ph = VPH; ph = fract(ph) * uVN; float fa = floor(ph), fb = mod(fa + 1.0, uVN), fm = ph - fa; int vi = gl_VertexID; vec3 pa = texelFetch(uVT, ivec2(vi, int(fa)), 0).xyz, pb = texelFetch(uVT, ivec2(vi, int(fb)), 0).xyz; vPosA = mix(pa, pb, fm); int o = int(uVN); vNorA = normalize(mix(texelFetch(uVT, ivec2(vi, int(fa) + o), 0).xyz, texelFetch(uVT, ivec2(vi, int(fb) + o), 0).xyz, fm)); }`;
function skinMaterial(id, o, vat) {
  const T = tex(id), D = HDIR[id], m = new THREE.MeshStandardMaterial({ map: T.map, roughness: .94, metalness: 0, normalMap: vat && vat.far ? null : T.nor, side: THREE.FrontSide }); if (D.op) m.alphaTest = .42; if (m.normalMap) m.normalScale.set(.9, .9);
  const c1 = o.c1 ? lin(o.c1) : null, c2 = o.c2 ? lin(o.c2) : null, inst = !!(vat && vat.tint), U = { uMk: { value: T.mask }, uSk: { value: SKT[o.skin] || 1 }, uC1: { value: c1 || new THREE.Color(1, 1, 1) }, uC2: { value: c2 || new THREE.Color(1, 1, 1) }, uOn: { value: new THREE.Vector4(c1 || inst ? 1 : 0, c2 ? 1 : 0, Math.pow(D.ref.c1 || 1, 2.2), Math.pow(D.ref.c2 || 1, 2.2)) }, uIndoor: INDOOR, uInL: INLIGHT, uEye: { value: 1024 / D.H }, uFl: { value: o.flat || 1 } };
  if (vat) Object.assign(U, { uVT: { value: vat.t }, uVN: { value: vat.n }, uVS: { value: 1 / vat.T }, uPT: PTIME });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); if (!vat || !vat.gait) sh.uniforms.uIndoor = U.uIndoor;
    if (vat) { const ph = vat.gait ? 'aW.x * 0.15915494' : 'uPT * uVS + fract(dot(IM[3].xz, vec2(0.373, 0.731)))'; sh.vertexShader = (vat.gait ? 'attribute vec2 aW; varying float vIn;\n' : '') + 'uniform highp sampler2D uVT; uniform float uVN, uVS, uPT; varying vec3 vIC;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `vec3 vPosA, vNorA;\n #ifdef USE_INSTANCING\n mat4 IM = instanceMatrix;\n #else\n mat4 IM = modelMatrix;\n #endif\n` + VATV.replace('VPH', ph) + '\n vec3 objectNormal = vNorA; vIC = vec3(1.0);\n #ifdef USE_INSTANCING_COLOR\n vIC = instanceColor.xyz;\n #endif' + (vat.gait ? '\n vIn = aW.y;' : '')).replace('#include <begin_vertex>', 'vec3 transformed = vPosA;').replace('#include <color_vertex>', ''); }
    sh.fragmentShader = (vat ? 'varying vec3 vIC;\n' : '') + (vat && vat.gait ? 'varying float vIn;\n' : '') + 'uniform sampler2D uMk; uniform float uSk, uEye, uFl; uniform vec3 uC1, uC2, uInL; uniform vec4 uOn; uniform float uIndoor;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n vec3 mk = texture2D(uMk, vMapUv).rgb; float mkS = mk.r, lm = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb *= mix(1.0, uSk, mk.r);
      { vec3 a = ${inst ? 'vIC' : 'uC1'}; diffuseColor.rgb = mix(diffuseColor.rgb, a * pow(clamp(lm / uOn.z, 0.05, 1.9), uFl), mk.g * uOn.x); diffuseColor.rgb = mix(diffuseColor.rgb, uC2 * clamp(lm / uOn.w, 0.05, 1.9), mk.b * uOn.y); } vec2 eq = vec2(vMapUv.x * 2.0 - 1.0, (1.0 - vMapUv.y) / uEye); float eyeM = step(0.19, eq.x) * step(eq.x, 0.345) * step(0.865, eq.y) * step(eq.y, 1.0);`).replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.56, mkS); roughnessFactor = mix(roughnessFactor, 0.12, eyeM);')
      .replace('#include <opaque_fragment>', `{ float rimS = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * vec3(0.5, 0.18, 0.11) * rimS * mkS * clamp(dot(outgoingLight, vec3(0.6)), 0.0, 0.6); }\n` + (vat && vat.gait ? INL.replace('uIndoor);', 'max(uIndoor, vIn));') : INL));
  }; m.customProgramCacheKey = () => 'hum' + (vat ? (vat.gait ? 'g' : 'v') + (inst ? 't' : '') : '') + LOWP; return m;
}
const accMat = {}; function accM(k) { if (accMat[k]) return accMat[k]; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: k === 'visor' || k === 'glass' ? .1 : k === 'fhelm' ? .35 : .7, metalness: k === 'visor' ? .6 : k === 'glass' ? .3 : 0, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uIndoor = INDOOR; sh.uniforms.uInL = INLIGHT; sh.fragmentShader = 'uniform float uIndoor; uniform vec3 uInL;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '{ vec3 N = normalize(normal), U = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); outgoingLight = mix(outgoingLight, diffuseColor.rgb * (0.62 + 0.4 * dot(N, U)) * uInL, uIndoor); }\n #include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'hacc'; return accMat[k] = m; }
const accG = {}; function accGeo(k) { if (accG[k]) return accG[k]; const a = ACC[k], g = new THREE.BufferGeometry(), c = new Float32Array(a.c.length); a.c.forEach((v, i) => { c[i] = Math.pow(v / 255, 2.2); }); g.setAttribute('position', new THREE.Float32BufferAttribute(a.v, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(a.i); g.computeVertexNormals(); return accG[k] = g; }

// ---------- which avatar wears what ----------
function pick(o) {
  let id = o.av, c1 = null, c2 = null; const s = o.shirt, F = { sky: '#8fb2d0', white: '#eceef0', black: '#25272c', olive: '#7c7a55', maroon: '#7a3038', navy: '#22304f', weave: '#e8e8e8' }, sh = F[s] || s;
  if (!id) { const u = o.uniform; if (o.sex === 'f') id = u === 'pilotf' ? 'pf' : u === 'crew' ? (sh ? 'crw' : 'crj') : HDIR[o.face] ? o.face : (o.face === 'f1' || o.face === 'f3') ? 'aba' : 'crw'; else id = u === 'captain' ? 'cap' : u === 'navy' ? 'jac' : u === 'flight' || u === 'desert' ? 'so2' : u === 'army' ? (o.head === 'beret' || o.head === 'cap' || o.head === 'none' ? 'so2' : 'sol') : u === 'ground' ? 'hiv' : u === 'khamis' ? 'kha' : u === 'suit' ? 'sui' : u === 'steward' ? 'stw' : u === 'police' ? 'pol' : HDIR[o.face] ? o.face : { h4: 'den', h3: 'afr' }[o.face] || 'shi'; }
  if (id === 'crj') { c1 = o.scarf || '#eef3f8'; c2 = '#0f3069'; } else if (id === 'crw') { c1 = o.scarf || '#2a9be8'; c2 = sh || (o.uniform === 'crew' ? '#1b2f63' : '#2c2733'); } else if (id === 'aba') c1 = o.uniform === 'abaya' && sh && sh !== '#1d1b22' ? sh : o.scarf && o.scarf !== '#1d1b22' ? '#' + lin(o.scarf).multiplyScalar(.45).getHexString() : null; else if (id === 'shi') c1 = sh || null; else if (id === 'kha') c1 = sh || null; else if (id === 'so2') c1 = o.uniform === 'flight' ? '#5d6849' : o.uniform === 'desert' ? '#a48f68' : null;
  if (o.c1) c1 = o.c1; if (o.c2) c2 = o.c2; const acc = []; if (o.head === 'helmet') { acc.push('fhelm', 'visor'); if (o.mask) acc.push('mask'); } if (o.head === 'headset') acc.push('headset'); if (o.glasses && o.head !== 'helmet') acc.push('glass'); if (o.rifle) acc.push('rifle');
  const hat = o.head !== 'none' && o.head !== 'helmet' && o.head !== 'headset'; return { id, c1, c2, flat: id === 'so2' && c1 ? .28 : 1, skin: o.skin || 'brown', hat: id === 'hiv' ? o.head !== 'none' || true : id === 'kha' ? true : hat || !['cap', 'jac', 'pf', 'so2'].includes(id), acc };
}
const geoC = new Map();
function skinGeo(id, lod, hat) { const k = id + lod + hat; if (geoC.has(k)) return geoC.get(k); const A = avatar(id), g = new THREE.BufferGeometry(), n = A.nv[lod], pos = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (let i = 0; i < n * 3; i++) pos[i] = A.pos[i] / 15000; for (let i = 0; i < n * 2; i++) uv[i] = A.uv[i] / 65535;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(A.nor.slice(0, n * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(A.bi.slice(0, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(A.bw.slice(0, n * 4), 4, true));
  const ix = A.idx[lod]; g.setIndex(new THREE.BufferAttribute(lod === 0 && !hat && A.d.hat ? ix.slice(0, ix.length - A.d.hat) : ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-.8, 0, -.8), new THREE.Vector3(.8, 2, .8)); geoC.set(k, g); return g; }

// ---------- posing ----------
const DUM = HB.map(() => new THREE.Bone()), DINV = HB.map(() => new THREE.Matrix4());
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), vS = new THREE.Vector3(), vE = new THREE.Vector3(), vH = new THREE.Vector3(), vT = new THREE.Vector3(), vP = new THREE.Vector3(), AY = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
const SITY = { m: .9507, f: .870 };
const CURL = ['L', 'R'].flatMap(s => ['Finger1', 'Finger11', 'Finger2', 'Finger21'].map(n => B[s + '_' + n]));
const FACC = ['Hand', 'Finger0', 'Finger01', 'Finger1', 'Finger11', 'Finger2', 'Finger21'];
class Person {
  constructor(grp, mesh, id, o) { this.grp = grp; this.mesh = mesh; this.A = avatar(id); this.id = id; this.o = o; this.t = Math.random() * 40; this.ph = Math.random(); this.speed = 0; this.mode = 'idle'; this.salute = 0; this.look = 0; this.lq = new Float32Array(NB * 4); this.root = new THREE.Vector3(); this.wq = HB.map(() => new THREE.Quaternion()); this.wp = HB.map(() => new THREE.Vector3()); this.lt = this.A.lt.slice(); this.bm = new Float32Array(NB * 16); this.acc = []; this.cur = null; this.fade = 0; this.prev = null; this.ctm = 0; this.saT = Math.random() * 3; this.eye = 0; this.s = this.A.fem ? 'F' : 'M'; this.robe = this.A.fem; }
  // blend a clip pose at time t (seconds) into the local rotations
  mix(name, t, w, up = false) { const c = clip(name), f = ((t / c.T) % 1 + 1) % 1 * c.n, a = Math.floor(f) % c.n, b = (a + 1) % c.n, k = f - Math.floor(f), nc = CB.length, Q = c.q, L = this.lq; for (let j = 0; j < nc; j++) { const bi = CB[j]; if (up && !UPPER[bi]) continue; const p = (a * nc + j) * 4, q = (b * nc + j) * 4, o = bi * 4; let s = Q[p] * Q[q] + Q[p + 1] * Q[q + 1] + Q[p + 2] * Q[q + 2] + Q[p + 3] * Q[q + 3] < 0 ? -1 : 1, x = Q[p] + (Q[q] * s - Q[p]) * k, y = Q[p + 1] + (Q[q + 1] * s - Q[p + 1]) * k, z = Q[p + 2] + (Q[q + 2] * s - Q[p + 2]) * k, v = Q[p + 3] + (Q[q + 3] * s - Q[p + 3]) * k; if (w < 1) { s = x * L[o] + y * L[o + 1] + z * L[o + 2] + v * L[o + 3] < 0 ? -1 : 1; x = L[o] + (x * s - L[o]) * w; y = L[o + 1] + (y * s - L[o + 1]) * w; z = L[o + 2] + (z * s - L[o + 2]) * w; v = L[o + 3] + (v * s - L[o + 3]) * w; } const n = 1 / Math.sqrt(x * x + y * y + z * z + v * v); L[o] = x * n; L[o + 1] = y * n; L[o + 2] = z * n; L[o + 3] = v * n; }
    if (!up) { const g = this.A.hs, P = c.p, x = P[a * 3] + (P[b * 3] - P[a * 3]) * k, y = P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * k, z = P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * k; if (w >= 1) this.root.set(x * g, y * g, z * g); else this.root.lerp(va.set(x * g, y * g, z * g), w); } }
  fk() { const L = this.lq, T = this.lt, Wq = this.wq, Wp = this.wp; Wq[0].set(L[0], L[1], L[2], L[3]); Wp[0].copy(this.root); for (let i = 1; i < NB; i++) { const p = HP[i]; Wp[i].set(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]).applyQuaternion(Wq[p]).add(Wp[p]); Wq[i].set(L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3]).premultiply(Wq[p]); } }
  sub(i) { const L = this.lq, T = this.lt, p = HP[i]; this.wp[i].set(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]).applyQuaternion(this.wq[p]).add(this.wp[p]); this.wq[i].set(L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3]).premultiply(this.wq[p]); }
  turn(i, axis, a, kids) { qa.setFromAxisAngle(axis, a); this.wq[i].premultiply(qa); for (const k of kids) this.sub(k); }
  // two-bone reach: wrist to a point given in body space (x right, y up, z backwards, like the cabin and cockpit code)
  reach(s, t, pole, w = 1, chest = false, roll = 0) { const S = s, u = B[S + '_UpperArm'], f = B[S + '_Forearm'], h = B[S + '_Hand']; vT.set(-t[0], t[1], -t[2]); vP.set(-pole[0], pole[1], -pole[2]);
    if (chest) { const c = B.Spine2; qa.copy(this.wq[c]).multiply(qb.copy(this.A.wq[c]).invert()); vT.sub(this.A.wp[c]).applyQuaternion(qa).add(this.wp[c]); vP.applyQuaternion(qa); } else { vT.x += this.wp[0].x; vT.y += this.wp[0].y - this.refY; vT.z += this.wp[0].z - this.refZ; }
    vS.copy(this.wp[u]); vE.copy(this.wp[f]); vH.copy(this.wp[h]); const l1 = vE.distanceTo(vS), l2 = vH.distanceTo(vE); va.copy(vT).sub(vS); const d = Math.min(va.length(), (l1 + l2) * .995); va.normalize(); const ca = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), sa = Math.sqrt(1 - ca * ca); vb.copy(vP).addScaledVector(va, -vP.dot(va)).normalize(); vc.copy(va).multiplyScalar(ca).addScaledVector(vb, sa).normalize();
    qa.setFromUnitVectors(vb.copy(vE).sub(vS).normalize(), vc); if (w < 1) qa.slerp(qb.identity(), 1 - w); this.wq[u].premultiply(qa); this.sub(f); this.sub(h); vE.copy(this.wp[f]); vb.copy(this.wp[h]).sub(vE).normalize(); vc.copy(vS).addScaledVector(va, d).sub(vE).normalize(); qa.setFromUnitVectors(vb, vc); if (w < 1) qa.slerp(qb.identity(), 1 - w); this.wq[f].premultiply(qa); this.sub(h);
    if (roll) { vb.copy(this.wp[h]).sub(this.wp[f]).normalize(); qa.setFromAxisAngle(vb, roll * w); this.wq[h].premultiply(qa); qa.setFromAxisAngle(vb, roll * w * .45); const wh = qb.copy(this.wq[h]); this.wq[f].premultiply(qa); this.wq[h].copy(wh); }
    for (let k = 1; k < FACC.length; k++) this.sub(B[S + '_' + FACC[k]]); }
  update(dt, speed = 0) { const o = this.o, s = this.s, A = this.A, M = this.mode; this.t += dt; const t = this.t; this.speed += (speed - this.speed) * Math.min(1, dt * 7); const v = Math.abs(this.speed), w = Math.min(1, v / .85), run = Math.max(0, Math.min(1, (v - 2.5) / 1.3)), st = 1.48 + .62 * run; this.ph += (this.speed || 0) * dt / (st * Math.max(.45, w));
    this.refY = A.wp[0].y; this.refZ = 0; const sit = M === 'sit' || M === 'seat';
    // main motion, cross-faded when it changes
    const main = sit ? 'sit' + s : M === 'talk' ? 'talk' + s : M === 'phone' ? 'text' + s : M === 'call' ? 'callM' : M === 'push' ? 'push' + s : M === 'wave' ? 'wave' + s : (M === 'idle' && s === 'M' && !o.rifle && ((t / 23 | 0) % 3 === 1)) ? 'lookM' : 'idle' + s;
    if (this.cur !== main) { this.prev = this.cur; this.fade = this.prev ? .45 : 0; this.cur = main; } if (this.fade > 0) this.fade -= dt; const frozen = M === 'attention' ? .4 : t;
    if (w < 1 || sit) { if (this.fade > 0 && this.prev) { this.mix(this.prev, t, 1); this.mix(main, frozen, 1 - this.fade / .45); } else this.mix(main, frozen, 1); }
    if (w > 0 && !sit) { this.mix('walk' + s, this.ph * CLIPS['walk' + s].T, w >= 1 ? 1 : w); if (run > 0) this.mix('run' + s, this.ph * CLIPS['run' + s].T, run); if (M === 'phone' || M === 'call') this.mix(main, t, .9, true); }
    if (sit) { this.root.set(0, SITY[A.fem ? 'f' : 'm'], -.06); this.refY = this.root.y; this.refZ = -.06; }
    // blinking, small eye movements, the jaw while talking
    const T = this.lt; { const c = (t * .24 + this.saT) % 1, k = c < .012 ? c / .012 : c < .022 ? 1 : c < .04 ? 1 - (c - .022) / .018 : 0; [B.LEyeBlinkTop, B.REyeBlinkTop].forEach((b, j) => { const l = A.lid[j]; T[b * 3] = A.lt[b * 3] + l.x * k; T[b * 3 + 1] = A.lt[b * 3 + 1] + l.y * k; T[b * 3 + 2] = A.lt[b * 3 + 2] + l.z * k; }); }
    for (const b of FACE_B) for (let k = 0; k < 4; k++) this.lq[b * 4 + k] = A.lq[b * 4 + k];
    if (M === 'talk') { const k = Math.max(0, Math.sin(t * 9.1) * .5 + Math.sin(t * 14.3) * .4 + .25) * .10 * (Math.sin(t * .9) > -.45 ? 1 : 0), i = B.MJaw * 4; qa.setFromAxisAngle(A.jaw, k).multiply(qb.set(A.lq[i], A.lq[i + 1], A.lq[i + 2], A.lq[i + 3])); this.lq[i] = qa.x; this.lq[i + 1] = qa.y; this.lq[i + 2] = qa.z; this.lq[i + 3] = qa.w; }
    const grip = M === 'seat' || M === 'push' ? .75 : M === 'type' ? .25 : M === 'tray' || M === 'give' ? .2 : o.rifle && !sit ? .8 : 0; if (grip) for (const b of CURL) { qa.setFromAxisAngle(AZ, grip).premultiply(qb.set(this.lq[b * 4], this.lq[b * 4 + 1], this.lq[b * 4 + 2], this.lq[b * 4 + 3])); this.lq[b * 4] = qa.x; this.lq[b * 4 + 1] = qa.y; this.lq[b * 4 + 2] = qa.z; this.lq[b * 4 + 3] = qa.w; }
    this.fk(); this.saT -= 0; if ((this.ctm -= dt) < 0) { this.ctm = .6 + Math.random() * 2.4; this.eyeT = (Math.random() - .5) * .34; } this.eye += ((this.eyeT || 0) - this.eye) * Math.min(1, dt * 22);
    const HK = [B.MJaw, B.LEyeBlinkTop, B.REyeBlinkTop, B.LEye, B.REye], lk = -this.look; if (lk) { this.turn(B.Neck, AY, lk * .4, [B.Head]); this.turn(B.Head, AY, lk * .6, HK); }
    if (M === 'phone' || M === 'type') { va.copy(AX).applyQuaternion(qc.setFromAxisAngle(AY, 0)); this.turn(B.Head, va, M === 'type' ? .22 : .1, HK); }
    qa.setFromAxisAngle(AY, this.eye); this.wq[B.LEye].premultiply(qa); this.wq[B.REye].premultiply(qa);
    // hands
    if (M === 'rope') { this.reach('L', [-.05, 1.98, -.20], [-1, -.3, -.2]); this.reach('R', [.05, 1.80, -.22], [1, -.4, -.2]); }
    else if (M === 'seat') { this.reach('R', [.11, 1.13, -.42], [1, -1, .2]); this.reach('L', [-.13, 1.13, -.42], [-1, -1, .2]); }
    else if (M === 'push' && w > .05) { this.reach('R', [.22, 1.04, -.44], [1, -1, .3]); this.reach('L', [-.22, 1.04, -.44], [-1, -1, .3]); }
    else if (M === 'type') { const a = Math.sin(t * 9) * .010, b = Math.sin(t * 7 + 1) * .010; this.reach('R', [.13, 1.08 + a, -.36], [1, -1, .3]); this.reach('L', [-.13, 1.08 + b, -.36], [-1, -1, .3]); }
    else if (M === 'tray') { this.reach('L', [-.17, 1.07, -.32], [-1, -1, .3], 1, false, 1.3); this.reach('R', [.17, 1.07, -.32], [1, -1, .3], 1, false, -1.3); }
    else if (M === 'give') { this.reach('L', [-.17, 1.07, -.32], [-1, -1, .3], 1, false, 1.3); this.reach('R', [.30, 1.12, -.50], [1, -1, .3]); }
    else if (o.rifle && !sit) { this.reach('R', [GR[0] + .015, GR[1] + .035, GR[2] + .05], [1, -.7, .5], 1, true); this.reach('L', [GL[0] - .02, GL[1] + .02, GL[2] + .065], [-1, -.8, .3], 1, true, .9); }
    if (this.salute > 0) { this.salute = Math.max(0, this.salute - dt); const k = Math.max(0, Math.min(1, this.salute * 3, (2.4 - this.salute) * 4 + .02)); this.reach('R', [.115, A.eye.y + .045, -.12], [1, -.1, -.25], k); }
    this.bones(); }
  bones() { const bm = this.bm, inv = this.A.inv; for (let i = 0; i < NB; i++) { _m.compose(this.wp[i], this.wq[i], ONE); _m2.fromArray(inv, i * 16); _m.multiply(_m2).toArray(bm, i * 16); } if (this.mesh) { this.mesh.skeleton.dirty = true; for (const a of this.acc) { a.m.matrix.fromArray(bm, a.b * 16).multiply(a.base); a.m.matrixWorldNeedsUpdate = true; } } }
}
const UPPER = HB.map((n, i) => { for (let k = i; k >= 0; k = HP[k]) if (HB[k] === 'Bip01_Spine1') return true; return false; }), FACE_B = [B.MJaw, B.LEye, B.REye, B.LEyeBlinkTop, B.REyeBlinkTop];
function accBase(k, A) { const m = new THREE.Matrix4(); if (k === 'rifle') return m.makeRotationY(Math.PI); const s = A.eyeW / .0575; m.makeTranslation(A.eye.x, A.eye.y, A.eye.z).multiply(_m.makeRotationY(Math.PI)).multiply(_m2.makeScale(s, s, s)); return m.multiply(new THREE.Matrix4().makeTranslation(0, -1.6789, .1349)); }

export function buildPerson(opts = {}) {
  const R = pick(opts), A = avatar(R.id), lod = LOWP ? 1 : 0, grp = new THREE.Group(), inner = new THREE.Group(), mat = skinMaterial(R.id, R); inner.rotation.y = Math.PI; grp.add(inner);
  const mesh = new THREE.SkinnedMesh(skinGeo(R.id, lod, R.hat), mat), sk = new THREE.Skeleton(DUM, DINV); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.5); mesh.bind(sk, new THREE.Matrix4()); mesh.bindMode = 'detached'; mesh.bindMatrixInverse.identity(); mesh.castShadow = mesh.receiveShadow = true; inner.add(mesh);
  const P = new Person(grp, mesh, R.id, { ...opts }); P.R = R; sk.boneMatrices = P.bm; sk.dirty = true; sk.update = function () { if (this.boneTexture && this.dirty) { this.boneTexture.image.data.set(P.bm); this.boneTexture.needsUpdate = true; this.dirty = false; } }; const cbt = sk.computeBoneTexture; sk.computeBoneTexture = function () { this.boneMatrices = P.bm; cbt.call(this); this.boneMatrices = P.bm; this.dirty = true; return this; };
  setAcc(P, inner); grp.userData.person = P; P.update(.01, 0); return grp;
}
function setAcc(P, inner) { for (const a of P.acc) inner.remove(a.m); P.acc = P.R.acc.map(k => { const m = new THREE.Mesh(accGeo(k), accM(k)); m.matrixAutoUpdate = false; m.castShadow = true; inner.add(m); return { m, b: k === 'rifle' ? B.Spine2 : B.Head, base: accBase(k, P.A) }; }); }
export function redress(grp, opts) { const P = grp.userData.person, o = { ...P.o, ...opts }, R = pick(o); if (R.id !== P.id) return false; P.o = o; P.R = R; P.mesh.geometry = skinGeo(R.id, LOWP ? 1 : 0, R.hat); const c = P.mesh.castShadow, old = P.mesh.material; P.mesh.material = skinMaterial(R.id, R); old.dispose(); P.mesh.castShadow = c; setAcc(P, P.mesh.parent); P.update(0, 0); return true; }

// ---------- crowds ----------
const VC = new Map();
function bakeVat(id, pose, lod, n, T, opt = {}) { const key = [id, pose, lod, n].join(); if (VC.has(key)) return VC.get(key); const A = avatar(id), P = new Person(null, null, id, { rifle: opt.rifle }), nv = A.nv[lod], W = nv, H = n * 2, D = new Uint16Array(W * H * 4), hf = THREE.DataUtils.toHalfFloat, p0 = new Float32Array(nv * 3), n0 = new Float32Array(nv * 3); P.t = 3; P.saT = .5; P.mode = pose === 'walk' ? 'idle' : pose; P.update(.01, 0);
  for (let f = 0; f < n; f++) { if (pose === 'walk') { P.speed = 1.3; P.ph = f / n; P.t = 3; P.update(0, 1.3); P.ph = f / n; } else { P.t = 3 + f / n * T; P.fade = 0; P.update(0, 0); } if (pose === 'walk') { P.mix('walk' + P.s, f / n * CLIPS['walk' + P.s].T, 1); P.fk(); P.bones(); } const b = P.bm;
    for (let i = 0; i < nv; i++) { const x = A.pos[i * 3] / 15000, y = A.pos[i * 3 + 1] / 15000, z = A.pos[i * 3 + 2] / 15000, a = A.nor[i * 3] / 127, c = A.nor[i * 3 + 1] / 127, d = A.nor[i * 3 + 2] / 127; let X = 0, Y = 0, Z = 0, U = 0, V = 0, Q = 0; for (let k = 0; k < 4; k++) { const w = A.bw[i * 4 + k] / 255; if (!w) continue; const m = A.bi[i * 4 + k] * 16; X += w * (b[m] * x + b[m + 4] * y + b[m + 8] * z + b[m + 12]); Y += w * (b[m + 1] * x + b[m + 5] * y + b[m + 9] * z + b[m + 13]); Z += w * (b[m + 2] * x + b[m + 6] * y + b[m + 10] * z + b[m + 14]); U += w * (b[m] * a + b[m + 4] * c + b[m + 8] * d); V += w * (b[m + 1] * a + b[m + 5] * c + b[m + 9] * d); Q += w * (b[m + 2] * a + b[m + 6] * c + b[m + 10] * d); }
      X = -X; Z = -Z; U = -U; Q = -Q; const o = (f * W + i) * 4, q = ((f + n) * W + i) * 4; D[o] = hf(X); D[o + 1] = hf(Y); D[o + 2] = hf(Z); D[o + 3] = 15360; D[q] = hf(U); D[q + 1] = hf(V); D[q + 2] = hf(Q); D[q + 3] = 15360; if (!f) { p0.set([X, Y, Z], i * 3); n0.set([U, V, Q], i * 3); } } }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; const r = { t, n, T, p0, n0, bm: P.bm.slice(), P }; VC.set(key, r); return r; }
// one baked, instanced and moving body. o2: { lod, gait, tint } (gait: phase comes from the aW attribute, tint: clothes take the instance colour)
export function crowdGeometry(opts, pose = 'attention', o2 = {}) {
  if (typeof o2 !== 'object') o2 = {}; const R = pick(opts), lod = o2.lod ?? (LOWP ? 2 : 1), gait = !!o2.gait, still = pose === 'attention', p = still ? 'idle' : pose, n = gait ? 16 : pose === 'talk' ? 30 : 20, T = gait ? 1.07 : pose === 'talk' ? 8 : pose === 'type' ? 5.5 : 9, V = bakeVat(R.id, gait ? 'walk' : p, lod, n, T, { rifle: opts.rifle }), A = avatar(R.id), nv = A.nv[lod], g = new THREE.BufferGeometry(), uv = new Float32Array(nv * 2); for (let i = 0; i < nv * 2; i++) uv[i] = A.uv[i] / 65535;
  g.setAttribute('position', new THREE.BufferAttribute(V.p0.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(V.n0.slice(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(A.idx[lod], 1)); g.addGroup(0, A.idx[lod].length, 0); g.computeBoundingSphere(); const material = [skinMaterial(R.id, R, { t: V.t, n: V.n, T: V.T, gait, tint: o2.tint, far: lod > 1 })];
  // helmets and rifles as extra parts on the same instances
  const parts = R.acc.map(k => { const a = accGeo(k).clone(), m = new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().fromArray(V.bm, (k === 'rifle' ? B.Spine2 : B.Head) * 16)).multiply(accBase(k, A)); a.applyMatrix4(m); return { geometry: a, material: accM(k) }; });
  return { geometry: g, material, parts };
}
export const SITTERS = [{ uniform: 'civ', shirt: '#9db9d2', skin: 'brown', head: 'none', face: 'shi' }, { sex: 'f', uniform: 'abaya', shirt: '#2a2430', scarf: '#8e2f36', skin: 'brown', face: 'crw' }, { uniform: 'suit', head: 'none', skin: 'brown', face: 'sui' }, { sex: 'f', uniform: 'abaya', shirt: '#3b2b52', scarf: '#d3b26c', skin: 'tan', face: 'crw' }, { uniform: 'khamis', head: 'koofi', shirt: '#e4e0d2', skin: 'brown', face: 'kha' }, { uniform: 'civ', skin: 'brown', head: 'none', face: 'den' }, { sex: 'f', uniform: 'abaya', shirt: '#1d1b22', skin: 'brown', face: 'aba' }, { uniform: 'civ', skin: 'brown', head: 'none', face: 'afr' }];
export const seatedLOD = i => crowdGeometry(SITTERS[i % SITTERS.length], 'sit', { lod: 2 });
