// Autopilot: heading select, altitude hold (with vertical speed limit) and autothrottle speed hold.
import { D2R, R2D, GH, GEAR_H } from './physics.js';

export function newAP() { return { on: false, athr: false, hdg: 50, alt: 3000, spd: 220, vsMax: 1800, gamI: 0 }; }
const wrap = a => ((a + 540) % 360) - 180;

// returns {pitch, roll} commands and updates throttle/trim on S
export function apStep(ap, S, dt) {
  const out = { pitch: 0, roll: 0 };
  const kt = S.V * 1.944, altFt = (S.y - GH - GEAR_H) * 3.281 + 29;
  const acc = ap.lastKt == null ? 0 : (kt - ap.lastKt) / dt; ap.lastKt = kt;
  ap.acc = ap.acc == null ? acc : ap.acc + (acc - ap.acc) * Math.min(1, dt * 2);
  if (ap.athr) {
    const tAcc = Math.max(-1.5, Math.min(1.5, (ap.spd - kt) * 0.12));
    S.thr = Math.max(0, Math.min(1, S.thr + (tAcc - ap.acc) * 0.06 * dt));
  }
  if (!ap.on) return out;
  // lateral: heading → bank → roll rate
  const hErr = wrap(ap.hdg - S.psi * R2D);
  const bankCmd = Math.max(-25, Math.min(25, hErr * 1.6)) * D2R;
  out.roll = Math.max(-1, Math.min(1, (bankCmd - S.phi) * 3));
  // vertical: altitude → vertical speed → flight path angle
  const aErr = ap.alt - altFt;
  let vs = Math.max(-ap.vsMax, Math.min(ap.vsMax, aErr * 4)); // fpm
  if (ap.athr && vs < 0 && kt > ap.spd + 10) vs *= Math.max(0.25, 1 - (kt - ap.spd - 10) / 30); // protect speed in descents
  if (ap.athr && vs > 0 && kt < ap.spd - 15) vs *= Math.max(0.2, 1 - (ap.spd - 15 - kt) / 30);
  const gamCmd = Math.asin(Math.max(-0.3, Math.min(0.3, (vs / 196.85) / Math.max(40, S.V))));
  const e = gamCmd - S.gam;
  ap.gamI = Math.max(-0.4, Math.min(0.4, ap.gamI + e * dt * 1.5));
  out.pitch = Math.max(-1, Math.min(1, e * 14 + ap.gamI * 3 - (S._thd || 0) * 6));
  // auto-trim so the stick returns to neutral
  S.trim = Math.max(-2, Math.min(12, S.trim + out.pitch * 0.9 * dt));
  return out;
}
