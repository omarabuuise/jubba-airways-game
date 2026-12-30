// Helicopter flight model: collective (thr), cyclic (pitch/roll), pedals (yaw).
import { D2R, G, GH, contactH } from './physics.js';

export const HELIS = {
  mi17:  { name: 'Mi-17', m: 11000, lift: 1.7, maxKt: 135, tilt: 0.33, yaw: 0.75, fuelMax: 2600, burn: 0.28, kv: 0.75 },
  uh:    { name: 'UH utility', m: 5200, lift: 1.85, maxKt: 150, tilt: 0.36, yaw: 0.95, fuelMax: 1300, burn: 0.16, kv: 0.8 },
  vip:   { name: 'VIP', m: 3600, lift: 1.95, maxKt: 160, tilt: 0.36, yaw: 1.0, fuelMax: 900, burn: 0.10, kv: 0.85 },
  scout: { name: 'Scout', m: 1450, lift: 2.0, maxKt: 125, tilt: 0.4, yaw: 1.2, fuelMax: 350, burn: 0.05, kv: 0.9 },
};
export const isHeli = t => !!HELIS[t];

// s keeps hvx/hvy/hvz (world m/s). inp: { pitch (+ pull), roll (+ right), yaw }
export function stepHeli(s, inp, dt, env, H) {
  if (s.crashed) return;
  s.t += dt;
  if (s.hvx === undefined) { s.hvx = Math.sin(s.psi) * s.V; s.hvz = -Math.cos(s.psi) * s.V; s.hvy = 0; }
  const rho = Math.exp(-Math.max(0, s.y) / 8500);
  // rotor speed follows the engine switch
  const nT = s.engOn ? 100 : 0;
  s.n1 += (nT - s.n1) * Math.min(1, dt * (s.n1 < 60 ? 0.35 : 0.8));
  const nr = Math.pow(Math.max(0, s.n1) / 100, 2);
  const f = { x: Math.sin(s.psi), z: -Math.cos(s.psi) }, r = { x: Math.cos(s.psi), z: Math.sin(s.psi) };
  const vf = s.hvx * f.x + s.hvz * f.z, vr = s.hvx * r.x + s.hvz * r.z, vh = Math.hypot(s.hvx, s.hvz);
  const hAGL = s.y - contactH(0, true);
  // attitude follows the cyclic (stiff, a little lag)
  const fwd = Math.min(1, vh / 22);
  const thT = s.onGround ? 0 : inp.pitch * H.tilt;
  const phT = s.onGround ? 0 : inp.roll * H.tilt * 1.15 * (0.35 + 0.65 * fwd);
  s.th += (thT - s.th) * Math.min(1, dt * 2.4);
  s.phi += (phT - s.phi) * Math.min(1, dt * 2.6);
  // yaw: pedals, plus stick in the hover, plus coordinated turn at speed
  const yawIn = (inp.yaw || 0) + (s.onGround ? 0 : inp.roll * (1 - fwd) * 0.8);
  let yr = yawIn * H.yaw;
  if (!s.onGround && vh > 8) yr += G * Math.tan(s.phi) / Math.max(vh, 12) * fwd;
  if (s.onGround && vh < 1) yr = (inp.yaw || 0) * H.yaw * 0.5 * (s.thr > 0.2 ? 1 : 0);
  s.psi = (s.psi + yr * dt + Math.PI * 2) % (Math.PI * 2);
  // UP / DOWN buttons: the collective is set for you, and height is held when you let go
  if (s.lift !== undefined && s.lift !== null) { const agl = Math.max(0, hAGL), tv = s.lift > 0 ? s.lift * 5.5 : s.lift < 0 ? -Math.min(4.5, 0.9 + agl * 0.35) : 0; if (s.lift > 0) { s.engOn = true; s.parking = false; } s.thr = s.onGround && s.lift <= 0 ? 0 : Math.max(0, Math.min(1, 1 / (H.lift * Math.max(0.3, nr) * rho * Math.max(0.5, Math.cos(s.th) * Math.cos(s.phi))) + (tv - s.hvy) * 0.16)); if (s.onGround && s.lift < 0) s.lift = null; }
  // thrust
  const ge = 0.14 * Math.max(0, 1 - hAGL / 14), etl = 0.1 * Math.min(1, vh / 14);
  const T = s.thr * H.lift * G * nr * rho * (1 + ge + etl);
  const cth = Math.cos(s.th), cph = Math.cos(s.phi);
  let ax = 0, az = 0, ay = T * cth * cph - G;
  const aF = -Math.sin(s.th) * T, aR = Math.sin(s.phi) * T * cth;
  ax = f.x * aF + r.x * aR; az = f.z * aF + r.z * aR;
  // drag (forward is slippery, sideways and vertical are draggy)
  const Vm = H.maxKt / 1.944, k2 = G * Math.tan(H.tilt) / (Vm * Vm);
  const dF = -(0.04 * vf + k2 * vf * Math.abs(vf)), dR = -(0.25 * vr + k2 * 3 * vr * Math.abs(vr));
  ax += f.x * dF + r.x * dR; az += f.z * dF + r.z * dR;
  ay -= H.kv * s.hvy;
  if (s.onGround) {
    if (ay > 0.05) { s.onGround = false; s.hvy = 0.2; }
    else {
      s.hvy = 0; const fr = Math.min(1, dt * (s.brakeHold || s.parking ? 6 : 2.5));
      s.hvx += ax * dt; s.hvz += az * dt; s.hvx -= s.hvx * fr; s.hvz -= s.hvz * fr;
      s.y = contactH(0, true);
    }
  }
  if (!s.onGround) {
    s.hvx += ax * dt; s.hvz += az * dt; s.hvy += ay * dt;
    if (s.wind) { s.x += s.wind.x * dt; s.z += s.wind.z * dt; }
  }
  if (s.onGround && s.taxi && s.thr < 0.3) { s.parking = false; const tv = s.taxi * (s.taxi > 0 ? 5 : 3), k = Math.min(1, dt * 2.5); s.hvx += (f.x * tv - s.hvx) * k; s.hvz += (f.z * tv - s.hvz) * k; }
  if (s.onGround && s.thr <= 0.3 && Math.abs(inp.roll) > 0.2) s.psi = (s.psi + inp.roll * 0.5 * dt + Math.PI * 2) % (Math.PI * 2);
  const px = s.x, pz = s.z; s.x += s.hvx * dt; s.z += s.hvz * dt;
  if (!s.onGround) {
    s.y += s.hvy * dt;
    const gy = contactH(0, true);
    if (s.y <= gy) {
      const fpm = Math.round(-s.hvy * 196.85), hs = Math.hypot(s.hvx, s.hvz);
      s.y = gy;
      if (env.isWater(s.x, s.z)) return crash(s, 'Ditched in the Indian Ocean');
      if (s.hvy < -4.2) return crash(s, `Hard landing — ${fpm} fpm`);
      if (Math.abs(s.phi) > 16 * D2R || Math.abs(s.th) > 18 * D2R) return crash(s, 'Rotor struck the ground');
      if (hs > 16) return crash(s, 'Skids dug in at speed');
      s.onGround = true; s.hvy = 0;
      s.lastTouch = { fpm, t: s.t, paved: env.isPaved(s.x, s.z), x: s.x, z: s.z, kt: hs * 1.944, bank: s.phi / D2R, pitch: s.th / D2R, psi: s.psi, heli: true };
    }
  }
  // outputs shared with the HUD
  s.V = Math.hypot(vh, s.hvy) * (vf < -0.5 ? -1 : 1);
  s.gam = Math.atan2(s.hvy, Math.max(0.1, vh));
  if (vh < 1 && Math.abs(s.hvy) > 0.1) s.gam = Math.sign(s.hvy) * 1.2;
  s.alpha = 0; s.stall = false; s.gearDown = true; s.gearPos = 1; s.flapDeg = 0; s.spPos = 0; s.steer = 0;
  s.hvs = s.hvy;
  if (env.isWater(s.x, s.z) && s.y < contactH(0, true) + 0.6) return crash(s, 'Ditched in the Indian Ocean');
  if (s.y < 140 && env.hitBuilding(s.x, s.y, s.z)) { if (s.onGround && vh < 14) { if (!env.hitBuilding(px, s.y, pz)) { s.x = px; s.z = pz; s.hvx = s.hvz = 0; s.bump = s.t; } return; } return crash(s, 'Collided with a building'); }
}
function crash(s, why) { s.crashed = why; s.V = 0; s.hvx = s.hvy = s.hvz = 0; }

// hover hold: kills drift and holds height
export function heliHold(s, ap, H) {
  const f = { x: Math.sin(s.psi), z: -Math.cos(s.psi) }, r = { x: Math.cos(s.psi), z: Math.sin(s.psi) };
  const vf = s.hvx * f.x + s.hvz * f.z, vr = s.hvx * r.x + s.hvz * r.z;
  const cl = x => Math.max(-1, Math.min(1, x));
  const hoverThr = 1 / (H.lift * Math.max(0.3, Math.pow(s.n1 / 100, 2)));
  const err = ap.holdY - s.y;
  s.thr = Math.max(0, Math.min(1, hoverThr + err * 0.02 - s.hvy * 0.05));
  return { pitch: cl(vf * 0.09), roll: cl(-vr * 0.09), yaw: 0 };
}
