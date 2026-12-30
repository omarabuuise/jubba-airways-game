// Weapons training for the fast jets: three ranges outside the city, with unmanned targets.
// Weapons are locked everywhere else, so nothing in Mogadishu or any town can be hit.
import * as THREE from 'three';
export const RANGES = [
  { id: 'desert', name: 'Desert Range', so: 'Goobta Lamadegaanka', x: 0, z: -18000, psi: 0, sea: false },
  { id: 'field', name: 'Old Airfield Range', so: 'Garoonkii Hore', x: 10500, z: -19500, psi: .25, sea: false },
  { id: 'sea', name: 'Sea Range', so: 'Goobta Badda', x: 7000, z: 9000, psi: 2.5, sea: true },
];
const ARM_R = 5200, HIT_R = 3300, G = 9.81, ASSIST = 230;
const LOAD = { f16: { bomb: 6, msl: 4, gun: 510 }, mig: { bomb: 4, msl: 4, gun: 400 } };
export const armed = t => !!LOAD[t];

// ---- target shapes: a few boxes and cylinders merged into one coloured mesh each
export function shape(parts) {
  const P = [], N = [], C = [], c = new THREE.Color(), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
  for (const [k, s, p, col, r] of parts) {
    let g = k === 'b' ? new THREE.BoxGeometry(...s) : k === 'c' ? new THREE.CylinderGeometry(s[0], s[1], s[2], s[3] || 14) : k === 's' ? new THREE.SphereGeometry(s[0], 14, 8, 0, Math.PI * 2, 0, s[1] || Math.PI) : new THREE.CylinderGeometry(s[0], s[0], s[1], 18, 1, false, -Math.PI / 2, Math.PI);
    g = g.toNonIndexed(); g.applyMatrix4(m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...(r || [0, 0, 0]))), new THREE.Vector3(1, 1, 1))); c.set(col);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); g.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const OL = '#6d6a45', OD = '#4c4a33', SA = '#b79a6a', RD = '#d23b2e', WH = '#f1efe6', GY = '#8d949a', DK = '#33383c';
const wheels = (n, L, y = .6, w = 1.5) => { const o = []; for (let i = 0; i < n; i++) for (const s of [1, -1]) o.push(['c', [y, y, .5, 12], [s * w, y, -L / 2 + L * i / (n - 1)], '#1d1f21', [0, 0, Math.PI / 2]]); return o; };
const KIND = {
  tank: { r: 9, hp: 60, g: () => shape([['b', [3.6, 1.1, 7.2], [0, 1.2, 0], OL], ['b', [1, 1.2, 7.4], [1.9, .8, 0], OD], ['b', [1, 1.2, 7.4], [-1.9, .8, 0], OD], ['c', [1.35, 1.6, .95, 12], [0, 2.2, .3], OL], ['c', [.13, .16, 5], [0, 2.3, -3.4], OD, [Math.PI / 2, 0, 0]], ['b', [2, .06, 2], [0, 2.7, .3], RD], ['b', [1, .08, 1], [0, 2.72, .3], WH]]) },
  truck: { r: 9, hp: 30, g: () => shape([['b', [2.5, .4, 8], [0, 1.1, 0], DK], ['b', [2.5, 1.9, 2], [0, 2.1, -2.9], SA], ['b', [2.2, .7, .1], [0, 2.6, -3.95], '#22303c'], ['b', [2.6, 2.2, 5], [0, 2.4, 1.3], OL], ['b', [2.62, .5, 5.02], [0, 2.4, 1.3], RD], ...wheels(3, 5.6)]) },
  bunker: { r: 16, hp: 130, g: () => shape([['b', [15, 3.4, 11], [0, 1.7, 0], '#a49a86'], ['b', [17, 1, 13], [0, 3.8, 0], '#8c836f'], ['b', [9, .8, .3], [0, 2.3, -5.5], '#1b1c1d'], ['b', [3, .1, 13.1], [0, 4.32, 0], RD], ['b', [17.1, .1, 3], [0, 4.33, 0], RD]]) },
  fuel: { r: 13, hp: 30, big: 1.7, g: () => shape([['c', [5.5, 5.5, 7, 22], [0, 3.5, 0], WH], ['c', [5.55, 5.55, 1.3, 22], [0, 4.6, 0], RD], ['c', [.6, 5.5, .9, 22], [0, 7.4, 0], '#d9d6cb'], ['b', [.8, 7, .3], [5.5, 3.5, 0], GY]]) },
  radar: { r: 11, hp: 30, g: () => shape([['b', [6, 3, 6], [0, 1.5, 0], '#a49a86'], ['c', [.35, .5, 6], [0, 5.5, 0], GY], ['b', [9, 3.4, .3], [0, 9.2, 0], DK, [-.25, 0, 0]], ['b', [9.2, .5, .34], [0, 9.2, 0], RD, [-.25, 0, 0]]]) },
  hangar: { r: 26, hp: 150, big: 1.5, g: () => shape([['h', [12, 26], [0, 0, 0], '#9aa1a5', [-Math.PI / 2, 0, 0]], ['b', [24, 2, 26], [0, 1, 0], '#8b9195'], ['b', [15, 7, .3], [0, 3.500, -13.1], '#2a2f33'], ['b', [3, .1, 24], [0, 12.05, 0], RD]]) },
  tower: { r: 9, hp: 60, g: () => shape([['b', [4.6, 14, 4.6], [0, 7, 0], '#c9bfa8'], ['b', [7, 3.2, 7], [0, 15.4, 0], '#26343f'], ['b', [7.6, .6, 7.6], [0, 17.3, 0], RD], ['c', [.08, .1, 5], [0, 20, 0], WH]]) },
  jet: { r: 11, hp: 30, g: () => shape([['c', [.9, .75, 13, 12], [0, 1.9, 0], '#7f8a86', [Math.PI / 2, 0, 0]], ['c', [.05, .9, 2.6, 12], [0, 1.9, -7.8], '#5f6a66', [-Math.PI / 2, 0, 0]], ['b', [9.5, .16, 3.6], [0, 1.8, 1.6], '#6f7a76'], ['b', [4.6, .14, 1.7], [0, 1.9, 5.8], '#6f7a76'], ['b', [.16, 2.8, 2.2], [0, 3.9, 5.4], RD], ['b', [.2, 1.2, .2], [0, .7, -4], DK], ['b', [.2, 1.1, .2], [1.5, .6, 1.5], DK], ['b', [.2, 1.1, .2], [-1.5, .6, 1.5], DK]]) },
  ship: { r: 34, hp: 200, sea: 1, big: 1.6, g: () => shape([['b', [15, 6, 70], [0, 1.6, 4], '#7a4038'], ['b', [15.2, 1.4, 70.2], [0, 4.6, 4], '#33383c'], ['c', [.4, 7.500, 16, 4], [0, 1.6, -39], '#7a4038', [-Math.PI / 2, Math.PI / 4, 0]], ['b', [13, 11, 11], [0, 10, 31], WH], ['b', [13.2, 1.500, 1], [0, 13.6, 25.4], '#22303c'], ['c', [1.6, 1.8, 6], [0, 18, 34], RD], ['b', [11, 4, 14], [0, 7, 10], '#b5533c'], ['b', [11, 4, 14], [0, 7, -7], '#c79a3b'], ['b', [11, 4, 12], [0, 7, -22], '#4f7f8c']]) },
  barge: { r: 20, hp: 60, sea: 1, g: () => shape([['b', [14, 2.6, 34], [0, .7, 0], '#59626a'], ['b', [14.1, .3, 34.1], [0, 2.1, 0], '#c9bfa8'], ['b', [10, .1, 3], [0, 2.3, 0], RD, [0, .8, 0]], ['b', [10, .1, 3], [0, 2.31, 0], RD, [0, -.8, 0]], ['b', [4, 4, 4], [0, 4.2, 12], '#d2863a']]) },
};
// [kind, metres right of the axis, metres along the axis, turn]
const LAYOUT = {
  desert: [['bunker', 0, 0, 0], ['tank', -130, -330, .4], ['tank', -60, -390, .2], ['tank', 20, -350, -.3], ['truck', 260, 120, 1.4], ['truck', 285, 175, 1.35], ['truck', 312, 232, 1.4], ['fuel', -300, 200, 0], ['fuel', -330, 240, 0], ['radar', 120, 480, .6]],
  field: [['hangar', -170, 120, 1.57], ['hangar', -170, 190, 1.57], ['tower', -150, -10, 0], ['jet', 110, -120, -1.2], ['jet', 112, -70, -1.2], ['jet', 114, -20, -1.2], ['fuel', 190, 240, 0], ['truck', 95, 160, .2], ['radar', -260, -260, .4]],
  sea: [['ship', 0, 0, .9], ['ship', 520, 420, -.5], ['barge', -330, -220, .3], ['barge', -260, 60, -.2], ['barge', 230, -330, 1.1], ['barge', -520, 380, .7]],
};
export function createStrike(scene, o) {
  const { W, S, Q, fx, toast, both, mil } = o, low = Q === 'low', mat = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .08 }), burnt = low ? new THREE.MeshLambertMaterial({ color: '#23211f' }) : new THREE.MeshStandardMaterial({ color: '#23211f', roughness: 1 });
  const geo = {}, V = () => new THREE.Vector3(), tmp = V(), dir = V(), X = c => new THREE.CanvasTexture(c);
  const cv = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = X(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const flat = (t, s, y = .3, op = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: op, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = y; m.renderOrder = 2; return m; };
  const bull = cv(512, (x, n) => { const r = n / 2; for (const [k, c] of [[.98, '#f1efe6'], [.80, '#c8362a'], [.60, '#f1efe6'], [.40, '#c8362a'], [.18, '#f1efe6']]) { x.fillStyle = c; x.globalAlpha = .82; x.beginPath(); x.arc(r, r, r * k, 0, 7); x.fill(); } });
  const scar = cv(128, (x, n) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(12,10,8,.95)'); g.addColorStop(.45, 'rgba(24,19,14,.75)'); g.addColorStop(1, 'rgba(40,30,20,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
  const mark = cv(96, (x, n) => { x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 13; const d = () => { x.beginPath(); x.moveTo(48, 12); x.lineTo(84, 48); x.lineTo(48, 84); x.lineTo(12, 48); x.closePath(); x.stroke(); }; d(); x.strokeStyle = '#ff5347'; x.lineWidth = 7; d(); });
  const lockT = cv(128, (x, n) => { for (const [c, w] of [['rgba(0,0,0,.55)', 13], ['#6dffa8', 7]]) { x.strokeStyle = c; x.lineWidth = w; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { x.beginPath(); x.moveTo(64 + a * 52, 64 + b * 26); x.lineTo(64 + a * 52, 64 + b * 52); x.lineTo(64 + a * 26, 64 + b * 52); x.stroke(); } } });
  const spr = (t, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false })); m.scale.setScalar(s); m.renderOrder = 9; return m; };
  // ---- ranges
  const R = RANGES.map(r => {
    const g = new THREE.Group(); g.position.set(r.x, 0, r.z); g.rotation.y = -r.psi; g.visible = false; scene.add(g);
    if (!r.sea) { g.add(flat(bull, 150)); if (r.id === 'field') { const c = cv(256, (x, n) => { x.fillStyle = '#5b5c5c'; x.fillRect(0, 0, n, n); x.fillStyle = '#cfcdc4'; for (let i = 0; i < 8; i++) x.fillRect(n / 2 - 5, i * 32 + 6, 10, 18); x.fillStyle = 'rgba(190,160,110,.5)'; for (let i = 0; i < 60; i++) x.fillRect(Math.random() * n, Math.random() * n, 30, 6); }); const m = flat(c, 1, .22, .95); m.scale.set(46, 1, 1300); g.add(m); } }
    const T = LAYOUT[r.id].map(([k, a, b, t]) => { const K = KIND[k], m = new THREE.Mesh(geo[k] || (geo[k] = K.g()), mat); m.position.set(a, 0, -b); m.rotation.y = t; m.castShadow = !low; g.add(m); const s = spr(mark, .034); s.position.set(a, K.sea ? 26 : k === 'tower' ? 27 : 17, -b); g.add(s); return { k, K, m, s, hp: K.hp, dead: 0, w: V(), burn: 0, sm: 0 }; });
    g.updateMatrixWorld(true); for (const t of T) t.m.getWorldPosition(t.w);
    return { ...r, g, T, left: T.length, done: 0 };
  });
  // ---- things in flight, marks on the ground
  const bombG = shape([['c', [.23, .23, 1.7, 10], [0, 0, 0], '#59604a', [Math.PI / 2, 0, 0]], ['c', [.02, .23, .6, 10], [0, 0, -1.15], '#59604a', [-Math.PI / 2, 0, 0]], ['b', [.9, .04, .5], [0, 0, .95], '#3c4034'], ['b', [.04, .9, .5], [0, 0, .95], '#3c4034'], ['c', [.235, .235, .16, 10], [0, 0, -.55], '#e0b13a', [Math.PI / 2, 0, 0]]]);
  const mslG = shape([['c', [.13, .13, 3, 8], [0, 0, 0], '#e9ecec', [Math.PI / 2, 0, 0]], ['c', [.01, .13, .5, 8], [0, 0, -1.75], DK, [-Math.PI / 2, 0, 0]], ['b', [.8, .03, .4], [0, 0, 1.2], GY], ['b', [.03, .8, .4], [0, 0, 1.2], GY]]);
  const shots = [], pool = (n, f) => Array.from({ length: n }, () => { const m = f(); m.visible = false; scene.add(m); return m; });
  const bombM = pool(4, () => { const m = new THREE.Mesh(bombG, mat); m.scale.setScalar(1.5); return m; }), mslM = pool(4, () => { const m = new THREE.Mesh(mslG, mat); m.scale.setScalar(1.6); return m; }), scars = pool(14, () => flat(scar, 1, .34)); let sI = 0;
  const trG = new THREE.BoxGeometry(.16, .16, 11), trM = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }), trc = pool(16, () => new THREE.Mesh(trG, trM)), rounds = trc.map(m => ({ m, on: false, p: V(), v: V(), t: 0 })); let rI = 0;
  const ballT = cv(128, (x, n) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,246,214,1)'); g.addColorStop(.35, 'rgba(255,190,84,.95)'); g.addColorStop(.7, 'rgba(240,98,30,.5)'); g.addColorStop(1, 'rgba(160,40,10,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
  const balls = pool(6, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ballT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.renderOrder = 7; m.userData.t = 9; return m; }); let bI = 0;
  const aim = new THREE.Group(); { const mk = (a, b) => new THREE.Mesh(new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: .95, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); aim.add(mk(.80, 1), mk(0, .13)); aim.children.forEach(m => { m.renderOrder = 8; }); aim.visible = false; scene.add(aim); }
  const pipT = cv(128, (x, n) => { for (const [c, w] of [['rgba(0,0,0,.5)', 12], ['#fff', 6.5]]) { x.strokeStyle = c; x.fillStyle = c; x.lineWidth = w; x.beginPath(); x.arc(64, 64, 46, 0, 7); x.stroke(); x.beginPath(); x.arc(64, 64, w * .85, 0, 7); x.fill(); } }), aimS = spr(pipT, .085); aimS.visible = false; scene.add(aimS);
  const lockS = spr(lockT, .075); lockS.visible = false; scene.add(lockS);
  const st = { bomb: 0, msl: 0, gun: 0, type: '', rB: 0, rM: 0, near: null, in: null, aimOn: null, lock: null, shake: 0, hits: 0, trig: false, gT: 0, cd: 0, said: 0, view: null };
  // the hit camera: stands beside the place where the weapon will land, starts just before and stays a moment after
  const show = (x, z, v, t) => { if (st.view && st.view.left < 90 && st.view.hit) return; const a = Math.atan2(v.x, -v.z) + .55, k = st.in && st.in.sea ? 1.7 : 1; if (!st.view || Math.hypot(st.view.x - x, st.view.z - z) > 60) st.view = { x, z, px: x - Math.sin(a) * 105 * k, pz: z + Math.cos(a) * 105 * k, py: 34 * k, left: t, hit: false }; else st.view.left = Math.max(st.view.left, t); };
  const load = t => { const L = LOAD[t]; st.type = t; if (L) Object.assign(st, { bomb: L.bomb, msl: L.msl, gun: L.gun, rB: 0, rM: 0 }); };
  // ---- sound
  function snd(kind, k = 1, wait = 0) {
    const A = o.audio(); if (!A.ac || A.muted) return; const c = A.ac, t = c.currentTime + wait, g = c.createGain(), n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = A.noise;
    if (kind === 'boom') { f.type = 'lowpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(90, t + 1.6); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1.1 * k, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 2.6); const b = c.createOscillator(), bg = c.createGain(); b.frequency.setValueAtTime(74, t); b.frequency.exponentialRampToValueAtTime(27, t + .8); bg.gain.setValueAtTime(.0001, t); bg.gain.linearRampToValueAtTime(.9 * k, t + .02); bg.gain.exponentialRampToValueAtTime(.001, t + 1.2); b.connect(bg).connect(A.master); b.start(t); b.stop(t + 1.3); n.connect(f).connect(g).connect(A.master); n.start(t); n.stop(t + 2.7); }
    else if (kind === 'msl') { f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + .3); f.frequency.exponentialRampToValueAtTime(500, t + 1.4); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.9, t + .06); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); n.connect(f).connect(g).connect(A.master); n.start(t); n.stop(t + 1.6); }
    else if (kind === 'gun') { f.type = 'bandpass'; f.Q.value = .7; f.frequency.value = 850; g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .075); n.connect(f).connect(g).connect(A.master); n.start(t, Math.random()); n.stop(t + .09); }
    else if (kind === 'drop') { f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); n.connect(f).connect(g).connect(A.master); n.start(t); n.stop(t + .25); }
  }
  // ---- explosion: one fireball that swells and fades, sparks, dust and smoke. It never flickers.
  const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  function blast(x, y, z, k = 1, water = false) {
    const b = balls[bI++ % balls.length]; b.position.set(x, y + 5 * k, z); b.userData.t = 0; b.userData.k = k * (water ? .55 : 1); b.visible = true;
    const n = low ? .55 : 1;
    if (water) { for (let i = 0; i < 34 * n; i++) { const a = Math.random() * 6.3, h = Math.random(); fx.add(x + rnd(5), y + 1, z + rnd(5), Math.cos(a) * 14 * (1 - h) * k, 18 + 46 * h * k, Math.sin(a) * 14 * (1 - h) * k, 2.2 + h * 1.6, 5 + 6 * k, false, '#e9f4f8'); } }
    else for (let i = 0; i < 20 * n; i++) { const a = Math.random() * 6.3, v = 26 + Math.random() * 26; fx.add(x, y + 1.5, z, Math.cos(a) * v * k, 2 + Math.random() * 6, Math.sin(a) * v * k, 2.6 + Math.random() * 1.6, 6 + 5 * k, false, '#b99c72'); }
    for (let i = 0; i < 26 * n; i++) { const a = Math.random() * 6.3, e = Math.random() * 1.3, v = (24 + Math.random() * 46) * k; fx.add(x, y + 2, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + 8, Math.sin(a) * Math.cos(e) * v, .9 + Math.random() * 1.3, 2.2 + Math.random() * 2.6 * k, true, i % 3 ? '#ff9a3a' : '#ffd27a'); }
    for (let i = 0; i < 16 * n; i++) fx.add(x + rnd(5 * k), y + 4 + Math.random() * 8 * k, z + rnd(5 * k), rnd(7), 9 + Math.random() * 20 * k, rnd(7), 4.5 + Math.random() * 3.5, 9 + 8 * k, false, i % 2 ? '#3a3430' : '#5a514a');
    if (!water) { const s = scars[sI++ % scars.length]; s.position.set(x, .3 + (sI % 14) * .012, z); s.scale.setScalar(34 * k); s.rotation.y = Math.random() * 6; s.visible = true; }
    const d = o.cam().distanceTo(tmp.set(x, y, z)); snd('boom', Math.min(1, Math.max(.16, 620 / (d + 260))), Math.min(4, d / 340)); st.shake = Math.max(st.shake, Math.min(1, 260 / (d + 60)));
  }
  function kill(r, t) {
    t.dead = 1; t.burn = 45; t.s.visible = false; t.m.material = burnt; t.sink = t.K.sea ? .001 : 0; if (!t.K.sea) { t.m.scale.set(1.04, t.k === 'tower' ? .35 : .55, 1.04); t.m.rotation.z = rnd(.12); }
    blast(t.w.x, t.K.sea ? 4 : 2, t.w.z, t.K.big || 1.15, false); r.left--; st.hits++;
    if (r.left <= 0) { r.done = 28; toast(both('⭐ ' + r.so + ' waa la dhammeeyay! Bartilmaameedyadu way soo noqonayaan.', '⭐ ' + r.name + ' cleared! New targets are on the way.'), 5); o.sfx('ding'); }
    else toast(both('Waa la helay! Waxaa haray ' + r.left, 'Target hit! ' + r.left + ' to go'), 1.8);
  }
  function hurt(x, z, rad, dmg) { let n = 0; for (const r of R) { if (Math.hypot(r.x - x, r.z - z) > HIT_R + 400) continue; for (const t of r.T) { if (t.dead) continue; const d = Math.hypot(t.w.x - x, t.w.z - z) - t.K.r * .55; if (d < rad) { t.hp -= dmg * (d < rad * .5 ? 1 : .6); n++; if (t.hp <= 0) kill(r, t); } } } return n; }
  const vel = v => v.set(Math.sin(S.psi) * Math.cos(S.gam), Math.sin(S.gam), -Math.cos(S.psi) * Math.cos(S.gam));
  function impact() { const vy = S.V * Math.sin(S.gam), h = Math.max(0, S.y - 2), t = (vy + Math.sqrt(vy * vy + 2 * G * h)) / G, c = S.V * Math.cos(S.gam) * t; return { x: S.x + Math.sin(S.psi) * c, z: S.z - Math.cos(S.psi) * c, t }; }
  const nearest = (x, z) => { let b = R[0], bd = 1e12; for (const r of R) { const d = Math.hypot(r.x - x, r.z - z); if (d < bd) { bd = d; b = r; } } return { r: b, d: bd }; };
  function ready() {
    if (!LOAD[o.type()]) { toast(both('Hubka waxaa leh F-16 iyo MiG-21', 'Only the F-16 and MiG-21 carry weapons'), 2.2); return false; }
    if (S.crashed) return false; if (S.onGround) { toast(both('Marka hore hawada u kac', 'Take off first'), 1.6); return false; }
    if (!st.in) { const n = nearest(S.x, S.z); if (performance.now() > st.said) { st.said = performance.now() + 2500; toast(both('Hubku wuxuu ka shaqeeyaa goobaha tababarka oo keliya. Taabo “Tag goobta”.', 'Weapons work only on the training ranges. Tap “Go to range”.'), 3.4); o.course({ name: both(n.r.so, n.r.name), x: n.r.x, z: n.r.z }); } return false; }
    return true;
  }
  function bomb() {
    if (!ready() || st.cd > 0) return; if (st.bomb <= 0) return toast(both('Bamamka waa la soo buuxinayaa…', 'Reloading bombs…'), 1.4);
    const i = impact(); if (Math.hypot(i.x - st.in.x, i.z - st.in.z) > HIT_R) return toast(both('Aad bay uga fog tahay. Goobta u jeedso, kadib sug goobada cagaaran.', 'Too far out. Point at the range and wait for the green ring.'), 2.4);
    const m = bombM.find(q => !q.visible); if (!m) return; st.bomb--; st.cd = .35; if (st.rB <= 0) st.rB = 7; const s = { m, k: 'b', p: V(), v: V(), t: 0, tgt: st.aimOn }; o.plane().localToWorld(s.p.set(0, -1.6, 0)); vel(s.v).multiplyScalar(S.V); m.visible = true; shots.push(s); snd('drop'); toast(both('Bam waa la tuuray', 'Bomb away'), 1);
  }
  function missile() {
    if (!ready() || st.cd > 0) return; if (st.msl <= 0) return toast(both('Gantaallada waa la soo buuxinayaa…', 'Reloading missiles…'), 1.4);
    if (!st.lock) return toast(both('Diyaaradda bartilmaameedka u jeedso, kadib sug calaamadda cagaaran', 'Point the nose at a target and wait for the green lock'), 2.4);
    const m = mslM.find(q => !q.visible); if (!m) return; st.msl--; st.cd = .5; if (st.rM <= 0) st.rM = 9; const s = { m, k: 'm', p: V(), v: V(), t: 0, tgt: st.lock, sp: S.V + 40, q: V() }; const sd = st.msl % 2 ? 1 : -1; o.plane().localToWorld(s.p.set(sd * 3.2, -.8, -1)); vel(s.v); s.q.copy(s.p); m.visible = true; shots.push(s); snd('msl'); toast(both('Gantaal waa la riday', 'Missile away'), 1);
  }
  function fireGun() {
    if (st.gun <= 0) return; const r = rounds[rI++ % rounds.length]; st.gun--; r.on = true; r.t = 0; o.plane().localToWorld(r.p.set(-.8, .1, -4)); vel(r.v); r.v.x += rnd(.0035); r.v.y += rnd(.0035) + .001; r.v.z += rnd(.0035); r.m.visible = true; r.m.position.copy(r.p); r.m.lookAt(tmp.copy(r.p).add(r.v)); r.v.multiplyScalar(900 + S.V); snd('gun');
  }
  const trigger = on => { if (on && !ready()) { st.trig = false; return; } if (on && st.gun <= 0) toast(both('Rasaasta waa la soo buuxinayaa…', 'Reloading the gun…'), 1.4); st.trig = on; };
  function restore(r) { for (const t of r.T) { t.dead = 0; t.hp = t.K.hp; t.burn = 0; t.sink = 0; t.m.material = mat; t.m.scale.set(1, 1, 1); t.m.rotation.z = 0; t.m.position.y = 0; t.m.visible = true; t.s.visible = true; } r.left = r.T.length; r.done = 0; }
  function clear() { for (const s of shots) s.m.visible = false; shots.length = 0; for (const r of rounds) { r.on = false; r.m.visible = false; } st.trig = false; st.shake = 0; st.view = null; }
  // ---- every frame
  function update(dt, active) {
    const t0 = o.type(), A = active && !!LOAD[t0] && !S.crashed; if (t0 !== st.type) { load(t0); clear(); }
    const cp = o.cam(); st.cd = Math.max(0, st.cd - dt); st.shake = Math.max(0, st.shake - dt * 1.6);
    const nr = nearest(S.x, S.z); st.near = nr.r; st.dist = nr.d; const was = st.in; st.in = A && !S.onGround && nr.d < ARM_R ? nr.r : null;
    if (st.in && st.in !== was) { toast(both(st.in.so + ': hubku waa diyaar', st.in.name + ': weapons ready'), 2.6); }
    for (const r of R) { const d = Math.hypot(r.x - cp.x, r.z - cp.z); r.g.visible = d < (low ? 9000 : 16000); if (r.done > 0 && (r.done -= dt) <= 0) restore(r); if (!r.g.visible) continue;
      for (const t of r.T) { if (t.s.visible) t.s.material.opacity = d < 9000 ? 1 : 0; if (t.sink) { t.sink = Math.min(1, t.sink + dt / 16); t.m.position.y = -t.sink * 15; t.m.rotation.z = t.sink * .35; if (t.sink >= 1) t.m.visible = false; }
        if (t.burn > 0) { t.burn -= dt; t.sm -= dt; if (t.sm <= 0 && !(t.sink > .7)) { t.sm = low ? .5 : .28; const k = Math.min(1, t.burn / 12); { const u = Math.random() ** 1.2, h = u * 38 * k; fx.add(t.w.x + rnd(2) + h * .22, 4 + h, t.w.z + rnd(2), 2, 7, rnd(1.5), 3 + 2 * u, 2.2 + 3.4 * u, false, Math.random() < .5 ? '#3b3532' : '#59514c'); } if (t.burn > 8) fx.add(t.w.x + rnd(3), 2.5, t.w.z + rnd(3), rnd(2), 5, rnd(2), .8, 6 * k, true, '#ff8a2e'); } } } }
    // aiming: where a bomb dropped now would land, and what the missile sees
    st.aimOn = st.lock = null; aim.visible = aimS.visible = false; lockS.visible = false;
    if (st.in) {
      const i = impact(); let bd = ASSIST; for (const t of st.in.T) { if (t.dead || shots.some(s => s.tgt === t)) continue; const d = Math.hypot(t.w.x - i.x, t.w.z - i.z); if (d < bd) { bd = d; st.aimOn = t; } }
      const D = cp.distanceTo(tmp.set(i.x, 1, i.z)); aim.visible = Math.hypot(i.x - st.in.x, i.z - st.in.z) < HIT_R; aim.position.set(i.x, 1.2, i.z); aim.scale.setScalar(Math.max(14, D * .026)); aim.rotation.y = -S.psi; aimS.visible = aim.visible; aimS.position.copy(aim.position); for (const m of [...aim.children, aimS]) m.material.color.set(st.aimOn ? '#4dff8e' : '#ffb52e');
      vel(dir); let best = .93; for (const t of st.in.T) { if (t.dead || shots.some(s => s.tgt === t)) continue; tmp.copy(t.w).sub(S); const d = tmp.length(); if (d < 500 || d > 7000) continue; const c = tmp.dot(dir) / d; if (c > best) { best = c; st.lock = t; } }
      if (st.lock) { lockS.visible = true; lockS.position.copy(st.lock.w).y += 8; }
    }
    // reloading
    const L = LOAD[t0]; if (L && dt) { if (st.bomb < L.bomb && (st.rB -= dt) <= 0) { st.bomb++; st.rB = 7; } if (st.msl < L.msl && (st.rM -= dt) <= 0) { st.msl++; st.rM = 9; } if (!st.trig && st.gun < L.gun) st.gun = Math.min(L.gun, st.gun + dt * 45); }
    if (st.trig) { if (!st.in) st.trig = false; else { st.gT -= dt; let n = 0; while (st.gT <= 0 && n++ < 3) { st.gT += .065; fireGun(); } } }
    if (!dt) return;
    if (st.view && (st.view.left -= dt) <= 0) st.view = null;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt; let hit = false;
      if (s.k === 'b') {
        s.v.y -= G * dt; if (s.tgt && !s.tgt.dead) { const h = Math.max(.5, s.p.y), T = Math.max(.25, (s.v.y + Math.sqrt(s.v.y * s.v.y + 2 * G * h)) / G), k = Math.min(1, dt * 2.5); s.v.x += ((s.tgt.w.x - s.p.x) / T - s.v.x) * k; s.v.z += ((s.tgt.w.z - s.p.z) / T - s.v.z) * k; }
        s.p.addScaledVector(s.v, dt); hit = s.p.y <= 1; { const T = (s.v.y + Math.sqrt(s.v.y * s.v.y + 2 * G * Math.max(0, s.p.y))) / G; if (T < 2.6) show(s.p.x + s.v.x * T, s.p.z + s.v.z * T, s.v, T + 1); }
      } else {
        s.sp = Math.min(640, s.sp + dt * 420); const T = s.tgt.w; dir.set(T.x, 3, T.z).sub(s.p); const d = dir.length(); dir.multiplyScalar(1 / d); s.v.lerp(dir, Math.min(1, dt * (1.5 + s.t * 3))).normalize(); s.p.addScaledVector(s.v, s.sp * dt); if (d < 1300) show(T.x, T.z, s.v, d / s.sp + 1); hit = d < s.sp * dt + 6 || s.p.y < 1 || s.t > 22;
        const g = low ? 16 : 8, L2 = s.p.distanceTo(s.q), n = Math.min(low ? 4 : 9, Math.floor(L2 / g)); for (let q = 1; q <= n; q++) { tmp.lerpVectors(s.q, s.p, q / n); fx.add(tmp.x, tmp.y, tmp.z, rnd(1), .5, rnd(1), 2.6, 2.2, false, '#eceff0'); } if (n) s.q.copy(s.p); fx.add(s.p.x, s.p.y, s.p.z, 0, 0, 0, .12, 5, true, '#ffb040');
      }
      s.m.position.copy(s.p); s.m.lookAt(tmp.copy(s.p).sub(s.v));
      if (hit) { if (st.view && Math.hypot(st.view.x - s.p.x, st.view.z - s.p.z) < 90) { st.view.hit = true; st.view.left = 2.6; } s.m.visible = false; shots.splice(i, 1); const x = s.p.x, z = s.p.z, w = o.water(x, z), n = hurt(x, z, s.k === 'b' ? 42 : 26, s.k === 'b' ? 200 : 140); if (!n) { blast(x, 1, z, s.k === 'b' ? 1 : .7, w); toast(both('Ku dhowaad! Mar kale isku day.', 'Close! Try again.'), 1.4); } }
    }
    for (const r of rounds) { if (!r.on) continue; r.t += dt; r.v.y -= G * dt; r.p.addScaledVector(r.v, dt); r.m.position.copy(r.p); if (r.p.y <= .5 || r.t > 3.2) { r.on = false; r.m.visible = false; if (r.p.y <= .5) { const k = (r.p.y - .5) / r.v.y; r.p.addScaledVector(r.v, -k); const w = o.water(r.p.x, r.p.z); fx.add(r.p.x, 1, r.p.z, rnd(3), w ? 16 : 9, rnd(3), .9, w ? 3 : 4, false, w ? '#eef6f9' : '#c9ad82'); if (hurt(r.p.x, r.p.z, 9, 8)) fx.add(r.p.x, 2, r.p.z, rnd(8), 10, rnd(8), .5, 2.5, true, '#ffc060'); } } }
    for (const b of balls) { if (!b.visible) continue; const t = b.userData.t += dt, u = t / 1.15; if (u >= 1) { b.visible = false; continue; } b.scale.setScalar(b.userData.k * (12 + 44 * (1 - (1 - u) ** 3))); b.position.y += dt * 7; b.material.opacity = Math.min(1, t / .05) * (1 - u) ** 1.4; }
  }
  // drawn into a corner of the same canvas, only while something is about to hit
  const c2 = new THREE.PerspectiveCamera(42, 16 / 9, 1, 60000);
  function pip(renderer, box) { const v = st.view; if (!v) return; c2.position.set(v.px, v.py, v.pz); c2.lookAt(v.x, 9, v.z); c2.aspect = box.w / box.h; c2.far = o.far(); c2.updateProjectionMatrix(); const a = aim.visible, l = lockS.visible; aim.visible = aimS.visible = lockS.visible = false; const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true); renderer.setScissor(box.x, box.y, box.w, box.h); renderer.setViewport(box.x, box.y, box.w, box.h); renderer.render(scene, c2); renderer.setScissorTest(false); renderer.setViewport(0, 0, box.W, box.H); renderer.shadowMap.autoUpdate = sh; aim.visible = aimS.visible = a; lockS.visible = l; }
  return { st, R, update, pip, bomb, missile, trigger, clear, impact, kill, get busy() { return shots.length > 0; }, restore: () => R.forEach(restore), begin: r => { const d = 5000, x = r.x - Math.sin(r.psi) * d, z = r.z + Math.cos(r.psi) * d; return { x, z, psi: (r.psi + Math.PI * 2) % (Math.PI * 2), y: 560 }; } };
}
