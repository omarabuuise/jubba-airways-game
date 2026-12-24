// Soldiers: board / unload military aircraft, fast-rope from helicopters, and life around the air base.
import * as THREE from 'three';
import { mrapGeometry, truckGeometry } from './military.js';
import { buildPerson, crowdGeometry } from './people.js';

export const TROOP_CAP = { c130: 14, c17: 16, mi17: 10, uh: 8 };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function createTroops(scene, ctx) {
  const pool = [], active = [], deployed = [], vehicles = [];
  const st = { aboard: 0, veh: false, mode: null, ropeOn: false };
  const maxDeployed = ctx.Q === 'low' ? 16 : 32; let nth = 0;
  const LOOK = ['deep', 'brown', 'brown', 'tan'], BEARD = ['none', 'stubble', 'stubble', 'full'];
  const vmat = new THREE.MeshLambertMaterial({ vertexColors: true }), mrapG = mrapGeometry();
  let rope = null;
  function soldier() { let g = pool.pop(); if (!g) { const n = nth++; g = buildPerson({ uniform: 'army', camo: 'woodland', head: n % 9 === 8 ? 'beret' : 'combat', rifle: true, pack: n % 3 !== 1, skin: LOOK[n % 4], beard: BEARD[(n * 3) % 4], glasses: n % 5 === 2 }); g.scale.setScalar(.96 + (n * 7 % 9) * .009); scene.add(g); } g.visible = true; g.userData.person.mode = 'idle'; return g; }
  function free(g) { g.visible = false; pool.push(g); }
  function dirs() {
    const plane = ctx.plane(), P = ctx.P(), q = plane.quaternion;
    const ramp = !!P.ramp, o = (ramp ? v3(0, 0, 1) : v3(-1, 0, 0)).applyQuaternion(q); o.y = 0; o.normalize();
    const lat = v3(-o.z, 0, o.x);
    const Dw = plane.localToWorld(P.tdoor.clone()); Dw.y = 0.15;
    const In = plane.localToWorld(P.tin.clone()); if (!ramp) In.y = Math.max(0.15, In.y);
    return { o, lat, Dw, In, ramp };
  }
  function addDeployed(g, faceX, faceZ) { g.rotation.y = Math.atan2(faceX - g.position.x, faceZ - g.position.z) + Math.PI; deployed.push(g); while (deployed.length > maxDeployed) free(deployed.shift()); }
  function walker(g, path, delay, speed, onDone) { active.push({ g, path, i: 0, delay, speed, ph: Math.random() * 6, onDone }); }
  const cap = () => TROOP_CAP[ctx.type()] || 0;
  function canGround() { const S = ctx.S; return S.onGround && Math.abs(S.V) < 0.6 && !S.crashed; }
  function load() {
    if (!cap()) return ctx.toast('This aircraft does not carry troops', 2);
    if (!canGround()) return ctx.toast('Stop on the ground to load troops', 2);
    if (st.aboard >= cap()) return ctx.toast('Troops already aboard', 1.6);
    if (st.mode) return;
    const { o, lat, Dw, In, ramp } = dirs(); st.mode = 'board';
    let n = cap() - st.aboard, k = 0;
    // soldiers already standing nearby board first
    for (let i = deployed.length - 1; i >= 0 && n > 0; i--) { const g = deployed[i]; if (g.position.distanceTo(Dw) < 70) { deployed.splice(i, 1); board(g, k++); n--; } }
    for (let i = 0; i < n; i++, k++) { const g = soldier(), row = Math.floor(k / 4), col = k % 4; g.position.copy(Dw).addScaledVector(o, 16 + row * 1.6).addScaledVector(lat, (col - 1.5) * 1.4); g.position.y = 0.15; board(g, k); }
    function board(g, idx) {
      walker(g, [Dw.clone().addScaledVector(o, 3), Dw.clone(), In.clone()], idx * 0.55, 2.3, () => { free(g); st.aboard++; ctx.count(st.aboard, cap()); if (st.aboard >= cap() && !(ctx.type() === 'c17' && !st.veh)) done(); });
    }
    if (ctx.type() === 'c17' && !st.veh) {
      const m = new THREE.Mesh(mrapG, vmat); m.position.copy(Dw).addScaledVector(o, 38).addScaledVector(lat, 8); m.position.y = 0.1; scene.add(m);
      walker(m, [Dw.clone().addScaledVector(o, 12), Dw.clone(), In.clone().addScaledVector(o, -6)], k * 0.55 + 1.5, 3.2, () => { scene.remove(m); st.veh = true; if (st.aboard >= cap()) done(); });
    }
    ctx.toast(`Boarding ${cap()} soldiers${ctx.type() === 'c17' && !st.veh ? ' and an MRAP' : ''} · ciidanka ayaa fuulaya`, 3); ctx.speak('Troops boarding');
    function done() { st.mode = null; ctx.toast(`${st.aboard} soldiers aboard · ready for departure`, 2.6); }
  }
  function unload() {
    if (!st.aboard && !st.veh) return ctx.toast('No troops aboard', 1.6);
    if (!canGround()) return ctx.toast('Stop on the ground to unload', 2);
    if (st.mode) return;
    const { o, lat, Dw, In } = dirs(); st.mode = 'unload'; const n = st.aboard; let left = n;
    if (st.veh) { const m = new THREE.Mesh(mrapG, vmat); m.position.copy(In).addScaledVector(o, -6); scene.add(m); st.veh = false;
      walker(m, [In.clone(), Dw.clone(), Dw.clone().addScaledVector(o, 22).addScaledVector(lat, 12)], 0.2, 3.2, () => { vehicles.push(m); while (vehicles.length > 4) scene.remove(vehicles.shift()); }); }
    for (let i = 0; i < n; i++) { const g = soldier(); g.position.copy(In); const row = Math.floor(i / 6), col = i % 6, fp = Dw.clone().addScaledVector(o, 9 + row * 1.7).addScaledVector(lat, (col - 2.5) * 1.3);
      walker(g, [Dw.clone(), Dw.clone().addScaledVector(o, 4), fp], 0.8 + i * 0.6, 2.3, () => { addDeployed(g, Dw.x, Dw.z); if (--left <= 0) { st.mode = null; ctx.toast('Troops deployed · ciidanka waa la dejiyey', 2.4); } }); }
    st.aboard = 0; ctx.count(0, cap()); ctx.toast(`Unloading ${n} soldiers`, 2); ctx.speak('Troops disembarking');
  }
  function fastRope() {
    const S = ctx.S, P = ctx.P();
    if (!ctx.heli() || !P.rope) return;
    if (!st.aboard) return ctx.toast('No troops aboard', 1.6);
    const agl = ctx.agl(), hs = Math.hypot(S.hvx || 0, S.hvz || 0);
    if (S.onGround) return unload();
    if (agl < 3 || agl > 35) return ctx.toast('Fast rope: hover between 10 and 110 ft', 2.2);
    if (hs > 3) return ctx.toast('Fast rope: stop moving first (hover)', 2);
    if (st.mode) return;
    st.mode = 'rope'; st.ropeOn = true; ctx.toast('Fast rope! · hold the hover', 2.4); ctx.speak('Rope, rope, rope');
    if (!rope) { rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([v3(0, 0, 0), v3(0, -1, 0)]), new THREE.LineBasicMaterial({ color: '#2b2a22' })); rope.frustumCulled = false; scene.add(rope); }
    rope.visible = true; ropeQ = st.aboard; ropeT = 0.6; ropeK = 0;
  }
  let ropeQ = 0, ropeT = 0, ropeK = 0;
  function ropeUpdate(dt) {
    const S = ctx.S, P = ctx.P(); if (!st.ropeOn) return;
    const top = ctx.plane().localToWorld(P.rope.clone());
    rope.geometry.setFromPoints([top, v3(top.x, 0.15, top.z)]);
    const hs = Math.hypot(S.hvx || 0, S.hvz || 0);
    if (hs > 6 || ctx.agl() > 40 || S.crashed || S.onGround) ropeQ = 0;
    ropeT -= dt;
    if (ropeQ > 0 && ropeT <= 0) {
      ropeT = 1.3; ropeQ--; st.aboard--; ctx.count(st.aboard, cap());
      const g = soldier(); g.position.copy(top); const k = ropeK++, { o, lat } = dirs();
      active.push({ g, rope: true, delay: 0, ph: 0, onDone: null, k, o, lat });
    }
    if (ropeQ <= 0 && !active.some(a => a.rope)) { ropeT -= dt; if (ropeT < -1) { st.ropeOn = false; rope.visible = false; st.mode = null; if (!st.aboard) ctx.toast('All troops on the ground', 2); } }
  }
  function update(dt) {
    const P = ctx.P();
    if (P && P.ramp) { const want = st.mode === 'board' || st.mode === 'unload' ? P.ramp.userData.open : P.ramp.userData.closed; P.ramp.rotation.x += (want - P.ramp.rotation.x) * Math.min(1, dt * 1.2); }
    const S = ctx.S;
    if ((st.mode === 'board' || st.mode === 'unload') && (Math.abs(S.V) > 1.5 || !S.onGround)) {
      // aircraft left: whoever is outside stays behind
      for (let i = active.length - 1; i >= 0; i--) { const a = active[i]; if (a.rope) continue; if (a.g.isMesh) { scene.remove(a.g); } else addDeployed(a.g, a.g.position.x + 1, a.g.position.z); active.splice(i, 1); }
      st.mode = null;
    }
    ropeUpdate(dt);
    const cp = ctx.cam(); for (const g of deployed) if (g.visible && g.position.distanceToSquared(cp) < 22500) g.userData.person.update(dt, 0);
    for (const a of active) if (a.delay > 0 && a.g.userData.person) a.g.userData.person.update(dt, 0);
    for (let i = active.length - 1; i >= 0; i--) {
      const a = active[i], g = a.g;
      if (a.delay > 0) { a.delay -= dt; continue; }
      if (a.rope) {
        const top = ctx.plane().localToWorld(P.rope.clone());
        g.position.x = top.x; g.position.z = top.z; g.position.y -= 4.5 * dt; g.rotation.y = Math.atan2(a.o.x, a.o.z);
        g.userData.person.mode = 'rope'; g.userData.person.update(dt, 0);
        if (g.position.y <= 0.15) { g.position.y = 0.15; active.splice(i, 1); const fp = g.position.clone().addScaledVector(a.o, 7 + Math.floor(a.k / 4) * 1.5).addScaledVector(a.lat, ((a.k % 4) - 1.5) * 1.6); g.userData.person.mode = 'idle'; walker(g, [fp], 0, 3.6, () => addDeployed(g, top.x, top.z)); }
        continue;
      }
      const tgt = a.path[a.i], dx = tgt.x - g.position.x, dz = tgt.z - g.position.z, d = Math.hypot(dx, dz), step = a.speed * dt;
      if (d > 0.01) g.rotation.y = Math.atan2(dx, dz) + Math.PI;
      if (d <= step) { g.position.x = tgt.x; g.position.z = tgt.z; g.position.y = tgt.y; a.i++; if (a.i >= a.path.length) { active.splice(i, 1); if (a.onDone) a.onDone(); continue; } }
      else { const k = step / d; g.position.x += dx * k; g.position.z += dz * k; g.position.y += (tgt.y - g.position.y) * Math.min(1, k * 1.2); }
      if (g.userData.person) g.userData.person.update(dt, a.speed);
    }
  }
  function reset() { for (const a of active) { if (a.g.isMesh) scene.remove(a.g); else free(a.g); } active.length = 0; st.mode = null; st.ropeOn = false; if (rope) rope.visible = false; }
  function swap() { reset(); st.aboard = 0; st.veh = false; ctx.count(0, cap()); }
  return { st, load, unload, fastRope, update, reset, swap, cap, get busy() { return !!st.mode; } };
}

// ---------- the air base: parade, ground crew, a marching squad, vehicles ----------
export function buildBaseLife(scene, W, Q) {
  const low = Q === 'low', grp = new THREE.Group(); scene.add(grp);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const o = new THREE.Object3D(), H = -W.RW.hdg;
  const put = (m, i, u, v, rot = 0, y = 0.1) => { const p = W.rw(u, v); o.position.set(p.x, y, p.z); o.rotation.set(0, H + rot, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };
  const crowd = (opts, pose, n) => { const c = crowdGeometry(opts, pose), m = new THREE.InstancedMesh(c.geometry, c.material, n); m.castShadow = !low; grp.add(m); return m; };
  // parade in front of the hangars, facing the flags
  const pr = low ? 2 : 4, pc = low ? 5 : 8, par = [crowd({ uniform: 'army', head: 'beret', skin: 'deep', beard: 'none' }, 'attention', pr * pc / 2), crowd({ uniform: 'army', head: 'beret', skin: 'brown', beard: 'stubble' }, 'attention', pr * pc / 2)], used = [0, 0];
  for (let r = 0; r < pr; r++) for (let c = 0; c < pc; c++) { const w = (r + c) % 2; put(par[w], used[w]++, 2230 + c * 1.5, 412 - r * 1.8, Math.PI); }
  par.forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  // ground crew next to the jets and transports
  const spots = [[2955, 318], [2962, 322], [3015, 318], [3075, 322], [3135, 318], [2812, 312], [2830, 312], [2508, 345], [2520, 350], [2595, 362], [2600, 453], [2584, 455], [3003, 452], [3121, 452], [2258, 372], [2330, 372]];
  const cw = [crowd({ uniform: 'flight', head: 'headset', skin: 'tan', beard: 'stubble' }, 'idle', 8), crowd({ uniform: 'desert', head: 'none', skin: 'brown', beard: 'full', glasses: true }, 'idle', 8)]; spots.forEach(([u, v], i) => put(cw[i % 2], i >> 1, u, v, i * 0.9)); cw.forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  // Jubba crew and passengers' staff at the civil gates
  const jb = crowd({ uniform: 'captain', head: 'cap', skin: 'brown', beard: 'none' }, 'idle', 4), jn = crowd({ uniform: 'navy', head: 'none', skin: 'tan', beard: 'stubble' }, 'idle', 4); [[1466, 322], [1586, 318], [1706, 322], [1712, 326]].forEach(([u, v], i) => put(jb, i, u, v, 2 + i)); [[1470, 326], [1590, 322], [1735, 330], [1610, 400]].forEach(([u, v], i) => put(jn, i, u, v, 4 + i * 1.3)); [jb, jn].forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  // vehicles beside the transports
  const vm = [[2848, 395, 'm', 0], [2856, 395, 'm', 0], [2864, 395, 'm', 0], [2470, 405, 't', 0], [2486, 405, 't', 0], [2735, 400, 't', 0.2], [2752, 400, 'm', 0.2], [3150, 410, 't', 1.57]];
  const mr = vm.filter(x => x[2] === 'm'), tr = vm.filter(x => x[2] === 't');
  const mm = new THREE.InstancedMesh(mrapGeometry(), mat, mr.length), tm = new THREE.InstancedMesh(truckGeometry(), mat, tr.length);
  mr.forEach(([u, v, , r], i) => { put(mm, i, u, v, r); W.addCollider({ u0: u - 4, u1: u + 4, v0: v - 2, v1: v + 2, h: 4, kind: 'apt' }); });
  tr.forEach(([u, v, , r], i) => { put(tm, i, u, v, r); W.addCollider({ u0: u - 5, u1: u + 5, v0: v - 2, v1: v + 2, h: 4, kind: 'apt' }); });
  for (const m of [mm, tm]) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); grp.add(m); }
  // a squad marching up and down the apron edge, in step
  const N = low ? 4 : 10, sq = []; for (let i = 0; i < N; i++) { const g = buildPerson({ uniform: 'army', head: 'combat', rifle: true, skin: ['deep', 'brown', 'tan'][i % 3], beard: i % 2 ? 'stubble' : 'none' }); g.userData.person.ph = 0; grp.add(g); sq.push(g); }
  let s = 0; const home = W.rw(2700, 320);
  const update = (dt, t, cam) => {
    const d = Math.hypot(cam.x - home.x, cam.z - home.z); grp.visible = d < 2600; if (d > 900) return;
    s += dt * 1.45; const L = 900, pos = s % (2 * L), dir = pos < L ? 1 : -1, base = 2200 + (pos < L ? pos : 2 * L - pos);
    for (let i = 0; i < N; i++) { const r = i >> 1, c = i % 2, p = W.rw(base - dir * r * 1.7, 418 + c * 1.3), g = sq[i]; g.position.set(p.x, .1, p.z); g.rotation.y = H + (dir > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.PI + Math.PI; g.userData.person.ph = sq[0].userData.person.ph; g.userData.person.update(dt, 1.45); }
  };
  return { group: grp, update };
}
