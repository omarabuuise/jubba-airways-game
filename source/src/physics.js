// Jubba Airlines flight model — point-mass with attitude, tuned for a ~70 t twin-jet.
export const D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const G = 9.81;
export const GH = 0.2;            // pavement/ground contact height (m)
export const GEAR_H = 3.35;       // origin height above contact with gear down
export const BELLY_H = 2.05;      // origin height above ground with gear up
export const FLAPS = [0, 1, 5, 15, 30, 40];
const FLAP_CL = [0, 0.22, 0.42, 0.62, 0.86, 1.0];
export const AIRCRAFT = {
  b737: { m: 68000, S: 124.6, CL0: 0.3, CLa: 5.4, CD0: 0.021, k: 0.046, Tmax: 236000, idleT: 9000, aStall: 14 * D2R, wheelbase: 13.9, maxKt: 330, fuelMax: 18000, burn: 0.9 },
  bizjet: { m: 36000, S: 107, CL0: 0.3, CLa: 5.3, CD0: 0.019, k: 0.045, Tmax: 138000, idleT: 4500, aStall: 14 * D2R, wheelbase: 12.6, maxKt: 380, fuelMax: 20000, burn: 0.42, agile: 1.15 },
  b777: { m: 250000, S: 436, CL0: 0.32, CLa: 5.4, CD0: 0.020, k: 0.043, Tmax: 880000, idleT: 26000, aStall: 14 * D2R, wheelbase: 31, maxKt: 350, fuelMax: 145000, burn: 3.4, agile: 0.72 },
  a380: { m: 420000, S: 845, CL0: 0.32, CLa: 5.3, CD0: 0.020, k: 0.044, Tmax: 1300000, idleT: 38000, aStall: 14 * D2R, wheelbase: 30, maxKt: 340, fuelMax: 250000, burn: 6, agile: 0.6 },
  c130: { m: 52000, S: 162, CL0: 0.35, CLa: 5.6, CD0: 0.03, k: 0.045, Tmax: 150000, idleT: 4000, aStall: 15 * D2R, wheelbase: 9.8, maxKt: 300, fuelMax: 20000, burn: 0.75, agile: 0.8 },
  f16:  { m: 12000, S: 27.9, CL0: 0.05, CLa: 3.7, CD0: 0.021, k: 0.11, Tmax: 125000, idleT: 2500, aStall: 25 * D2R, wheelbase: 4.0, maxKt: 750, fuelMax: 3200, burn: 1.0, agile: 2.8 },
  c17:  { m: 190000, S: 353, CL0: 0.32, CLa: 5.3, CD0: 0.023, k: 0.05, Tmax: 640000, idleT: 18000, aStall: 14 * D2R, wheelbase: 20, maxKt: 350, fuelMax: 60000, burn: 2.8, agile: 0.7 },
  mig:  { m: 8200, S: 23, CL0: 0.05, CLa: 3.4, CD0: 0.022, k: 0.12, Tmax: 70000, idleT: 1500, aStall: 24 * D2R, wheelbase: 4.7, maxKt: 620, fuelMax: 2400, burn: 0.8, agile: 2.4 },
  atr:  { m: 21000, S: 61, CL0: 0.35, CLa: 5.5, CD0: 0.027, k: 0.04, Tmax: 46000, idleT: 2500, aStall: 15 * D2R, wheelbase: 10.8, maxKt: 280, fuelMax: 5000, burn: 0.22 },
};
export function setAircraftParams(k) { if (!AIRCRAFT[k]) return; P.agile = 1; Object.assign(P, AIRCRAFT[k]); }
const P = {
  m: 68000, S: 124.6, CL0: 0.3, CLa: 5.4, CD0: 0.021, k: 0.046,
  Tmax: 236000, idleT: 9000, aStall: 14 * D2R, wheelbase: 13.9, maxKt: 330, fuelMax: 18000, burn: 0.9,
};

function flapCL(deg) {
  for (let i = 1; i < FLAPS.length; i++) if (deg <= FLAPS[i]) {
    const t = (deg - FLAPS[i - 1]) / (FLAPS[i] - FLAPS[i - 1]);
    return FLAP_CL[i - 1] + t * (FLAP_CL[i] - FLAP_CL[i - 1]);
  }
  return FLAP_CL[FLAP_CL.length - 1];
}
// origin height while main gear on ground at pitch th (pivot on main gear, 1.8 m aft of origin)
export function contactH(th, gearDown) {
  return gearDown ? GH + GEAR_H * Math.cos(th) + 1.8 * Math.sin(th) : GH + BELLY_H + 3 * Math.sin(Math.max(0, th));
}

export function newState() {
  return {
    x: 0, y: 0, z: 0, V: 0, psi: 0, gam: 0, th: 0, phi: 0, onGround: true,
    thr: 0, n1: 22, engOn: true, flapIdx: 2, flapDeg: 5, spoiler: false, spPos: 0,
    gearDown: true, gearPos: 1, brakeHold: false, parking: true, reverse: false, pushback: false,
    trim: 4.5, steer: 0, crashed: null, tailstrike: false, stall: false, alpha: 0,
    gRef: null, lift: null, taxi: 0, taxiOn: false, bump: 0, lastTouch: null, t: 0, paved: true, hvx: undefined, hvy: 0, hvz: 0,
  };
}

// env: { isWater(x,z), isPaved(x,z), hitBuilding(x,y,z) }  inp: { pitch, roll }
export function step(s, inp, dt, env) {
  if (s.crashed) return;
  s.t += dt; const px = s.x, pz = s.z; let pc = inp.pitch; const yaw = inp.yaw || 0;
  const rho = 1.225 * Math.exp(-Math.max(0, s.y) / 8500);
  const sig = rho / 1.225;
  // ---- systems ----
  const flapTarget = FLAPS[s.flapIdx];
  s.flapDeg += Math.sign(flapTarget - s.flapDeg) * Math.min(Math.abs(flapTarget - s.flapDeg), 3.2 * dt);
  s.spPos += ((s.spoiler ? 1 : 0) - s.spPos) * Math.min(1, dt * 3);
  const gT = s.gearDown ? 1 : 0;
  s.gearPos += Math.sign(gT - s.gearPos) * Math.min(Math.abs(gT - s.gearPos), dt / 7);
  const n1T = s.engOn ? 22 + s.thr * 78 : 0;
  const rate = n1T > s.n1 ? (s.n1 < 20 ? 2.2 : 0.55) : 0.7;
  s.n1 += (n1T - s.n1) * Math.min(1, dt * rate);
  let Tn = s.n1 > 18 ? P.idleT + (P.Tmax - P.idleT) * Math.pow(Math.max(0, (s.n1 - 22) / 78), 1.35) : 0;
  Tn *= Math.pow(sig, 0.7);
  let T = Tn;
  if (s.reverse && s.onGround) T = -0.42 * Tn;
  if (s.pushback && (s.thr > 0.3 || !s.onGround)) s.pushback = false;

  // ---- aero ----
  const V = s.V, q = 0.5 * rho * V * V;
  const alpha = s.onGround ? s.th : s.th - s.gam;
  s.alpha = alpha;
  let CL = P.CL0 + P.CLa * alpha + flapCL(s.flapDeg);
  const aS = P.aStall;
  s.stall = false;
  if (alpha > aS) {
    const CLmax = P.CL0 + P.CLa * aS + flapCL(s.flapDeg);
    CL = Math.max(CLmax * 0.55, CLmax - (alpha - aS) * 4.5);
    if (!s.onGround) s.stall = true;
  }
  if (s.onGround) CL *= 1 - 0.75 * s.spPos; else CL *= 1 - 0.18 * s.spPos;
  let CD = P.CD0 + P.k * CL * CL + 0.018 * s.gearPos + 0.075 * s.flapDeg / 40 + (s.onGround ? 0.09 : 0.035) * s.spPos;
  const kt = V * 1.944;
  if (kt > P.maxKt) CD += (kt - P.maxKt) * (kt - P.maxKt) * 2e-5;
  const L = q * P.S * CL, D = q * P.S * CD, W = P.m * G;
  const eff = Math.min(1.25, Math.max(0.12, q / 4200));

  if (s.onGround) {
    s.phi += -s.phi * Math.min(1, dt * 4);
    s.gam = 0;
    const N = Math.max(0, W - L);
    s.paved = env.isPaved(s.x, s.z);
    const mu = s.paved ? 0.016 : 0.07;
    const braking = s.brakeHold || s.parking;
    const bF = braking ? 0.42 * N * (s.parking || !s.brkK ? 1 : s.brkK) : 0;
    const sgn = Math.sign(V) || 0;
    let F = T - D * sgn;
    // taxi with the stick: push forward to roll, pull to drive backwards, let go to stop
    if (s.thr > 0.12 || Math.abs(V) > 15 || s.parking || s.pushback) s.taxiOn = false; else if (s.taxi) s.taxiOn = true;
    if (s.taxiOn) {
      const c = s.taxi || 0, tv = c > 0 ? c * (s.taxiMax || 9) : c * 4, k = Math.abs(tv) < Math.abs(V) || tv * V < 0 ? 2.8 : 1.7; s.V += Math.max(-k * dt, Math.min(k * dt, tv - V)); if (!c && Math.abs(s.V) < 0.08) s.V = 0;
    } else if (s.pushback) {
      s.V += (-1.7 - s.V) * Math.min(1, dt * 0.6);
    } else {
      const res = mu * N + bF;
      if (Math.abs(V) < 0.25 && Math.abs(F) <= res) { s.V = 0; }
      else {
        const fr = Math.abs(V) < 0.25 ? Math.sign(F) * res : sgn * res;
        let a = (F - fr) / P.m;
        const nv = V + a * dt;
        s.V = (sgn !== 0 && Math.sign(nv) !== sgn && Math.abs(V) < 2 && !s.reverse) ? 0 : nv;
        if (s.reverse && sgn > 0 && nv < 0) s.V = 0;
      }
    }
    // nosewheel / rudder steering
    const spd = Math.abs(s.V) * 1.944;
    const maxSteer = spd < 25 ? 1.0 - spd * 0.026 : Math.max(0.06, 0.35 - (spd - 25) * 0.004);
    const target = Math.max(-1, Math.min(1, inp.roll + yaw)) * maxSteer;
    s.steer += (target - s.steer) * Math.min(1, dt * 4);
    s.psi += (s.V * Math.tan(s.steer) / P.wheelbase) * dt;
    // turning on the spot with one engine and the opposite brake
    if (Math.abs(s.V) < 1.2 && s.thr < 0.12 && !s.parking && s.engOn && Math.abs(inp.roll + yaw) > 0.25) s.psi += Math.max(-1, Math.min(1, inp.roll + yaw)) * Math.min(0.42, 3.4 / P.wheelbase) * (1 - Math.abs(s.V) / 1.4) * dt;
    // rotation about main gear
    const rotEff = Math.min(1, Math.max(0, (kt - 70) / 60));
    if (inp.pitch > 0.05 && rotEff > 0) s.th += inp.pitch * 0.08 * rotEff * dt;
    else s.th -= (inp.pitch < -0.05 ? 0.09 : 0.05) * dt;
    s.th = Math.max(0, Math.min(12.5 * D2R, s.th));
    s.tailstrike = s.th > 11 * D2R;
    // liftoff
    if (L > W * 1.005 && s.V > 45 && s.gearPos > 0.5) { s.onGround = false; s.gam = 0.005; }
    s.y = contactH(s.th, s.gearPos > 0.5);
  } else {
    // pitch: stick commands rate; trim sets the alpha the aircraft settles at (speed stability)
    const trimA = s.trim * D2R;
    let thd = eff * 0.105 * (P.agile > 1 ? 1.6 : 1) * pc + 0.42 * Math.min(1, eff) * (trimA - alpha);
    if (s.stall) thd -= 0.12; // nose drops in a stall
    // easy flying: the stick changes the climb path and the aircraft then holds it, also in turns
    if (s.easy) {
      const ag = P.agile > 1, up = ag ? 1.0 : 0.30, dn = ag ? 0.8 : 0.20, lead = ag ? 0.22 : 0.07; if (s.gRef == null) s.gRef = s.thr > 0.6 && s.y < 60 ? Math.max(s.gam, 0.10) : s.gam;
      if (Math.abs(pc) > 0.06) { s.gRef = Math.max(s.gam - lead, Math.min(s.gam + lead, s.gRef + pc * (ag ? 0.5 : 0.16) * dt)); s.gH = true; } else if (s.gH) { s.gH = false; s.gRef = s.gam + (s.gRef - s.gam) * 0.3; } s.gRef = Math.max(-dn, Math.min(up, s.gRef)); const Vq = Math.max(30, V), aMax = aS * 0.8;
      const need = W * Math.cos(s.gam) / Math.max(0.3, Math.cos(s.phi)) + P.m * Vq * Math.max(-0.12, Math.min(0.12, (s.gRef - s.gam) * 0.9)), aReq = (need / Math.max(1, q * P.S) - P.CL0 - flapCL(s.flapDeg)) / P.CLa;
      if (aReq > aMax) s.gRef = Math.min(s.gRef, s.gam + 0.02); const aT = Math.max(-0.07, Math.min(aMax, aReq)); thd = Math.max(-0.22, Math.min(0.22, (s.gam + aT - s.th) * 2.6)); s.trim = Math.max(-2, Math.min(12, aT / D2R));
    } else s.gRef = null;
    s.th += thd * dt; s._thd = thd;
    s.th = Math.max(-35 * D2R, Math.min(35 * D2R, s.th));
    // roll
    let phd = eff * 0.62 * (s.easy ? Math.max(1.1, P.agile || 1) : P.agile || 1) * inp.roll;
    if (Math.abs(inp.roll) < 0.05 && Math.abs(s.phi) < 35 * D2R) phd -= (s.easy ? 0.55 : 0.12) * s.phi; else if (s.easy && Math.abs(inp.roll) < 0.05) phd -= 0.45 * s.phi;
    { const bl = P.agile > 1 ? 1.22 : 0.72; if (s.easy && Math.abs(s.phi) > bl && s.phi * inp.roll > 0) phd = -0.3 * Math.sign(s.phi) * (Math.abs(s.phi) - bl); }
    s.phi += phd * dt;
    s.phi = Math.max(-(P.agile > 1 ? 85 : 67) * D2R, Math.min((P.agile > 1 ? 85 : 67) * D2R, s.phi));
    const Vc = Math.max(25, V);
    s.gam += ((L * Math.cos(s.phi) - W * Math.cos(s.gam)) / (P.m * Vc)) * dt;
    s.gam = Math.max(-1.2, Math.min(1.2, s.gam));
    s.psi += (L * Math.sin(s.phi) / (P.m * Vc * Math.cos(s.gam))) * (s.easy ? 1.6 : 1) * dt;
    if (yaw) { s.psi += yaw * 0.15 * Math.min(1.5, Math.max(1, P.agile || 1)) * Math.min(1, eff) * dt; s.phi += yaw * 0.10 * dt; }
    s.V += ((T - D) / P.m - G * Math.sin(s.gam)) * dt;
    if (s.V < 22) s.V = 22;
  }
  s.psi = (s.psi + Math.PI * 2) % (Math.PI * 2);

  // ---- integrate position ----
  const ch = Math.cos(s.gam);
  if (!s.onGround && s.wind) { s.x += s.wind.x * dt; s.z += s.wind.z * dt; }
  s.x += s.V * ch * Math.sin(s.psi) * dt;
  s.z -= s.V * ch * Math.cos(s.psi) * dt;
  if (!s.onGround) {
    s.y += s.V * Math.sin(s.gam) * dt;
    const gy = contactH(Math.max(0, s.th), s.gearPos > 0.98);
    if (s.y <= gy) touchdown(s, gy, env);
  }
  if (env.isWater(s.x, s.z) && s.y < GH + GEAR_H + 2) return crash(s, 'Ditched in the Indian Ocean');
  if (s.y < 140 && env.hitBuilding(s.x, s.y, s.z)) {
    // a slow bump on the ground just stops the aircraft
    if (s.onGround && Math.abs(s.V) < 16) { if (!env.hitBuilding(px, s.y, pz)) { s.x = px; s.z = pz; s.V = 0; s.bump = s.t; } return; }
    return crash(s, 'Collided with a building');
  }
}

function touchdown(s, gy, env) {
  const vs = s.V * Math.sin(s.gam); // m/s, negative = descending
  const fpm = Math.round(-vs * 196.85);
  s.y = gy;
  if (env.isWater(s.x, s.z)) return crash(s, 'Ditched in the Indian Ocean');
  if (s.gearPos < 0.98) return crash(s, 'Belly landing — the landing gear was up');
  if (vs < -5.2) return crash(s, `Hard impact — ${fpm} fpm at touchdown`);
  if (Math.abs(s.phi) > 13 * D2R) return crash(s, 'Wingtip struck the ground');
  if (s.th < -3 * D2R) return crash(s, 'Nose-first impact');
  if (s.V * 1.944 > 230) return crash(s, 'Impact at excessive speed');
  s.onGround = true; s.gam = 0; s.gRef = null; s.th = Math.max(0, s.th);
  s.lastTouch = { fpm, t: s.t, paved: env.isPaved(s.x, s.z), x: s.x, z: s.z, kt: s.V * 1.944, bank: s.phi * R2D, pitch: s.th * R2D, psi: s.psi };
}
function crash(s, why) { s.crashed = why; s.V = 0; }
