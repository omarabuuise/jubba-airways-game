// The airline crew flies: a complete stand-to-stand flight (pushback, taxi, take-off, cruise, approach, landing, taxi in)
// used when the player is a passenger. It drives the same aircraft state S that the flight model uses.
import { D2R, contactH, GH, GEAR_H } from './physics.js';
import { rw, RW } from './world.js';
import { TOWNS } from './somalia.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
export function airport(name) { // runway frame: at(u, v), u along the runway from the threshold, v to the left
  if (name === 'Mogadishu') return { name, mgq: true, hdg: RW.hdg, len: RW.len, at: (u, v) => rw(u, v) };
  const t = TOWNS.find(q => q.name === name).ap, s = Math.sin(t.hdg), c = Math.cos(t.hdg); return { name, hdg: t.hdg, len: t.len, at: (u, v) => ({ x: t.x + s * (u - t.len / 2) - c * v, z: t.z - c * (u - t.len / 2) - s * v }) };
}
export const CITIES = ['Hargeisa', 'Kismayo', 'Garowe', 'Bosaso', 'Galkayo', 'Baidoa', 'Beledweyne', 'Berbera'];
function smooth(p, n = 4) { for (let k = 0; k < n; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if (i) o.push({ x: a.x * .75 + b.x * .25, z: a.z * .75 + b.z * .25 }); if (i < p.length - 2) o.push({ x: a.x * .25 + b.x * .75, z: a.z * .25 + b.z * .75 }); } o.push(p[p.length - 1]); p = o; } const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); return { p, c, L: c[c.length - 1] }; }
const along = (r, s) => { s = clamp(s, 0, r.L); let i = 1; while (i < r.c.length - 1 && r.c[i] < s) i++; const a = r.p[i - 1], b = r.p[i], l = r.c[i] - r.c[i - 1] || 1, t = (s - r.c[i - 1]) / l; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, psi: Math.atan2(b.x - a.x, -(b.z - a.z)) }; };

export function createAutoFlight(S, from, to, hooks) {
  const A = airport(from), B = airport(to), f = { A, B, phase: 'parked', t: 0, timeK: 1, dist: 0, total: 0, done: false }, say = (k, d) => hooks.say(k, d);
  const T0 = A.at(90, 0), thr = B.at(0, 0), dir = { x: Math.sin(B.hdg), z: -Math.cos(B.hdg) }, IP = { x: thr.x - dir.x * 15000, z: thr.z - dir.z * 15000 }; f.total = Math.hypot(thr.x - T0.x, thr.z - T0.z); const hc = clamp(f.total * .05, 1500, 9200);
  let path = null, s = 0, v = 0, rev = false, on = null;
  const ground = () => { S.onGround = true; S.y = contactH(0, true); S.gam = 0; S.phi = 0; S.gearDown = true; S.gearPos = 1; };
  const go = (ph, d) => { f.phase = ph; f.t = 0; say(ph, d); };
  const put = q => { S.x = q.x; S.z = q.z; };
  const roll = (dt, vm, next) => { // follow a taxi path
    const left = path.L - s, tv = Math.min(vm, Math.sqrt(Math.max(0, 2 * .7 * left)) + .25); v += clamp(tv - v, -1.4 * dt, .8 * dt); s += v * dt; const q = along(path, s), l = along(path, s + (rev ? 6 : 9)); put(q); const h = rev ? wrap(l.psi + Math.PI) : l.psi, e = wrap(h - S.psi); S.psi += clamp(e, -.22 * dt, .22 * dt) + e * Math.min(1, dt * .9) * .5; S.psi = (S.psi + TAU) % TAU; S.steer = clamp(e * 2, -1, 1); S.V = rev ? -v : v; S.th = 0; ground(); if (left < .4) { v = 0; S.V = 0; next(); } };
  const P = (Ap, L) => smooth(L.map(([u, w]) => Ap.at(u, w)));
  f.park = () => { // at the stand, doors open
    ground(); if (A.mgq) { put(A.at(1600, 330)); S.psi = (A.hdg - Math.PI / 2 + TAU) % TAU; } else { put(T0); S.psi = A.hdg; } S.V = 0; S.engOn = false; S.n1 = 0; S.thr = 0; S.parking = true; f.phase = 'parked'; };
  f.depart = () => { S.engOn = true; S.parking = false; if (A.mgq) { path = P(A, [[1600, 330], [1600, 240], [1600, 182], [1655, 180]]); s = 0; v = 0; rev = true; go('push'); } else go('lineup'); };
  const lineup = () => { put(T0); S.psi = A.hdg; ground(); S.V = 0; v = 0; S.flapIdx = 2; S.flapDeg = 5; go('lineup'); };
  f.step = dt0 => {
    const dt = dt0 * f.timeK; f.t += dt; S.n1 += ((on ?? 22) - S.n1) * Math.min(1, dt0 * .6); S.thr = clamp((S.n1 - 20) / 80, 0, 1); S.spoiler = false; S.fuel = S.fuel || null;
    const p = f.phase;
    if (p === 'parked') { on = 0; return; }
    if (p === 'push') { on = 20; roll(dt, 1.9, () => { rev = false; path = P(A, [[1655, 180], [1500, 180], [120, 180], [48, 180], [48, 60], [48, 0], [90, 0]]); s = 0; go('taxi'); }); return; }
    if (p === 'taxi') { on = 27; S.flapIdx = 2; S.flapDeg = Math.min(5, S.flapDeg + dt); roll(dt, 13, lineup); return; }
    if (p === 'lineup') { on = 24; if (f.t > 4) go('takeoff'); return; }
    if (p === 'takeoff') { on = 94; S.V += (S.n1 > 70 ? 2.35 : .5) * dt; put({ x: S.x + Math.sin(S.psi) * S.V * dt, z: S.z - Math.cos(S.psi) * S.V * dt }); ground(); S.th = S.V > 72 ? Math.min(9 * D2R, (S.th || 0) + 2.6 * D2R * dt) : 0; S.y = contactH(S.th, true); if (S.V > 78) { S.onGround = false; f.vs = 0; go('climb'); } return; }
    if (p === 'climb' || p === 'cruise' || p === 'descent' || p === 'final') {
      const h = S.y - GH - GEAR_H, dx = S.x - thr.x, dz = S.z - thr.z, al = -(dx * dir.x + dz * dir.z), cr = dx * dir.z * -1 + dz * dir.x, dIP = Math.hypot(S.x - IP.x, S.z - IP.z), dT = Math.hypot(dx, dz); f.dist = dT;
      let hd; if (p === 'climb' && h < 420) hd = A.hdg; else if (p === 'final') hd = B.hdg - clamp(cr * .0011, -.7, .7); else hd = Math.atan2(IP.x - S.x, -(IP.z - S.z));
      const e = wrap(hd - S.psi), bank = clamp(e * 1.5, -25 * D2R, 25 * D2R); S.phi += clamp(bank - S.phi, -.12 * dt, .12 * dt) + (bank - S.phi) * Math.min(1, dt * .25); S.psi = (S.psi + 9.81 * Math.tan(S.phi) / Math.max(60, S.V) * dt + TAU) % TAU;
      const tgt = p === 'final' ? Math.max(0, (al + 330) * Math.tan(3 * D2R)) : p === 'climb' ? hc : Math.min(hc, 830 + Math.max(0, dIP - 2600) * Math.tan(3.1 * D2R));
      const Vt = p === 'final' ? 71 : p === 'descent' ? (dIP < 14000 ? 88 : 150) : h < 2600 ? 128 : 225; S.V += clamp(Vt - S.V, -1.1 * dt, 1.3 * dt);
      let vs = clamp((tgt - h) * (p === 'final' ? .35 : .09), p === 'final' ? -6.5 : -11, p === 'climb' ? (h < 1500 ? 13 : 11) : 6); if (p === 'final') { vs += -S.V * Math.sin(3 * D2R) * (al > -330 ? 1 : 0); vs = clamp(vs, -7.5, 2); if (h < 14) vs = -Math.max(.75, h * .27); }
      f.vs += (vs - f.vs) * Math.min(1, dt * (h < 20 ? 2.2 : .8)); S.y += f.vs * dt; S.gam = Math.asin(clamp(f.vs / S.V, -.3, .3)); S.x += Math.sin(S.psi) * S.V * Math.cos(S.gam) * dt; S.z -= Math.cos(S.psi) * S.V * Math.cos(S.gam) * dt;
      const aoa = clamp(2.2 + (150 - S.V) * .055, 1.6, 6.5) * D2R, th = S.gam + aoa + (p === 'final' && h < 14 ? 2.2 * D2R * (1 - h / 14) : 0); S.th += (th - S.th) * Math.min(1, dt * 1.6);
      on = p === 'climb' ? 88 : p === 'cruise' ? 78 : p === 'descent' ? 42 : 52; if (p === 'final' && h < 9) on = 26;
      const gear = p === 'final' && dT < 13000 || p === 'climb' && h < 40; S.gearDown = gear; S.gearPos = clamp(S.gearPos + (gear ? .14 : -.14) * dt, 0, 1); const fl = p === 'final' ? 30 : p === 'descent' && dIP < 12000 ? 10 : p === 'climb' && h < 500 ? 5 : 0; S.flapDeg += clamp(fl - S.flapDeg, -1.4 * dt, 1.4 * dt); S.flapIdx = S.flapDeg > 20 ? 4 : S.flapDeg > 2 ? 2 : 0;
      f.timeK = p === 'cruise' ? 5 : p === 'climb' && h > 2500 ? 3 : p === 'descent' && dIP > 30000 ? 3 : 1; const start = Math.tan(3.1 * D2R), need = (hc - 830) / start + 6000;
      if (p === 'climb' && (h > hc * .94 || dIP < need)) go(dIP < need ? 'descent' : 'cruise'); else if (p === 'cruise' && dIP < need) { f.timeK = 1; go('descent'); } else if (p === 'descent' && (dIP < 2400 || al < 14500 && al > 6000 && Math.abs(cr) < 1500 && Math.abs(wrap(B.hdg - S.psi)) < .9)) go('final');
      if (p === 'final' && S.y <= contactH(S.th, true) + .02) { S.onGround = true; f.fpm = Math.round(-f.vs * 196.85); hooks.touch(f.fpm); go('rollout'); }
      return; }
    if (p === 'rollout') { S.th += (0 - S.th) * Math.min(1, dt * .8); S.spPos = 1; S.spoiler = true; on = S.V > 38 ? 70 : 24; S.V = Math.max(9, S.V - 2.3 * dt); const dx = S.x - thr.x, dz = S.z - thr.z, cr = dx * dir.z * -1 + dz * dir.x, u = dx * dir.x + dz * dir.z; S.psi = (B.hdg - clamp(cr * .02, -.12, .12) + TAU) % TAU; put({ x: S.x + Math.sin(S.psi) * S.V * dt, z: S.z - Math.cos(S.psi) * S.V * dt }); ground(); S.y = contactH(S.th, true); S.phi = 0;
      if (S.V <= 9.05 && (!B.mgq || u > 1440 && u < 1560 || u > 1560)) { v = S.V; s = 0; rev = false; S.spPos = 0; path = B.mgq ? (u < 1575 ? P(B, [[u, 0], [1560, 0], [1590, 30], [1590, 182], [1600, 214], [1600, 330]]) : P(B, [[u, 0], [B.len - 80, 0], [B.len - 40, 40], [B.len - 40, 180], [1660, 180], [1600, 210], [1600, 330]])) : P(B, [[u, 0], [u + 60, 0], [u + 90, 40], [B.len / 2 - 18, 110], [B.len / 2 - 56, 186]]); go('taxiin'); } return; }
    if (p === 'taxiin') { on = 25; S.flapDeg = Math.max(0, S.flapDeg - dt); roll(dt, 11, () => { S.parking = true; S.engOn = false; f.done = true; go('arrived'); }); return; }
    if (p === 'arrived') on = 0;
  };
  f.canSkip = () => ['push', 'taxi', 'climb', 'cruise', 'descent', 'final', 'taxiin'].includes(f.phase) && !(f.phase === 'climb' && S.y < 500) && !(f.phase === 'final' && f.dist < 7500);
  f.skip = () => { const p = f.phase; if (p === 'push' || p === 'taxi') lineup(); else if (p === 'taxiin') { put(along(path, path.L)); S.psi = along(path, path.L - 1).psi; ground(); s = path.L; v = 0; S.V = 0; }
    else { const d = 6200; S.x = thr.x - dir.x * d; S.z = thr.z - dir.z * d; S.psi = B.hdg; S.V = 74; S.phi = 0; f.vs = -3.7; S.gam = -3 * D2R; S.y = GH + GEAR_H + (d + 330) * Math.tan(3 * D2R); S.gearDown = true; S.gearPos = 1; S.flapDeg = 30; S.flapIdx = 4; f.timeK = 1; S.onGround = false; go('final'); } };
  return f;
}
