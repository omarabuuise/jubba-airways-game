// Sea, clouds, rain and weather presets.
import * as THREE from 'three';
import { OCEAN, mkCanvas } from './world.js';

export const WEATHER = {
  clear:  { name: 'Clear',  clouds: 0.25, rain: false, fogMul: 1.0, grey: 0.0, dust: 0, light: 1.0, wind: 6,  gust: 1, turb: 0.0 },
  cloudy: { name: 'Cloudy', clouds: 1.0,  rain: false, fogMul: 0.7, grey: 0.35, dust: 0, light: 0.8, wind: 12, gust: 4, turb: 0.25 },
  rain:   { name: 'Rain',   clouds: 1.0,  rain: true,  fogMul: 0.28, grey: 0.7, dust: 0, light: 0.55, wind: 20, gust: 8, turb: 0.6 },
  storm:  { name: 'Storm',  clouds: 1.0,  rain: true,  heavy: true, lightning: true, fogMul: 0.18, grey: 0.92, dust: 0, light: 0.4, wind: 28, gust: 14, turb: 1.0 },
  fog:    { name: 'Fog',    clouds: 0.5,  rain: false, mist: true, fogMul: 0.032, grey: 0.0, dust: 0, light: 0.85, wind: 3, gust: 1, turb: 0.0 },
  dust:   { name: 'Dust',   clouds: 0.1,  rain: false, fogMul: 0.22, grey: 0.0, dust: 1, light: 0.8, wind: 24, gust: 7, turb: 0.45 },
};

// ---------- animated sea over the ocean around Mogadishu ----------
function waterNormals() {
  const n = 256, c = mkCanvas(n, n), x = c.getContext('2d'), id = x.createImageData(n, n), h = new Float32Array(n * n);
  for (let k = 0; k < 7; k++) { const fx = 1 + Math.floor(Math.random() * 6), fy = 1 + Math.floor(Math.random() * 6), ph = Math.random() * 6.28, a = 1 / (k + 1);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] += a * Math.sin((i * fx + j * fy) / n * Math.PI * 2 + ph); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], dy = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i], o = (j * n + i) * 4;
    id.data[o] = 128 + dx * 40; id.data[o + 1] = 128 + dy * 40; id.data[o + 2] = 255; id.data[o + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function buildWater(scene) {
  const shape = new THREE.Shape(OCEAN.map(p => new THREE.Vector2(p.x, -p.z)));
  const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 90, pos.getZ(i) / 90);
  const nt = waterNormals(), nt2 = nt.clone(); nt2.needsUpdate = true;
  const m = new THREE.MeshPhongMaterial({ color: '#12608c', specular: '#ffffff', shininess: 140, transparent: true, opacity: 0.55, normalMap: nt, normalScale: new THREE.Vector2(0.55, 0.55), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.position.y = 0.04; mesh.renderOrder = -1; mesh.receiveShadow = true; scene.add(mesh);
  return { mesh, update(t, wind) { nt.offset.set(t * 0.011 * (1 + wind / 20), t * 0.006); m.normalScale.setScalar(0.4 + Math.min(0.6, wind / 40)); } };
}

// ---------- clouds (billboard clusters that follow the player) ----------
function cloudTex() { // cumulus: grey flat base, sun-lit crown, soft edges that never touch the border
  const W = 512, H = 256, c = mkCanvas(W, H), x = c.getContext('2d'), R = Math.random, tops = [];
  const puff = (px, py, r, col, a) => { const m = Math.min(px, W - px, py, H - py) - 4; r = Math.min(r, m); if (r < 4) return; const g = x.createRadialGradient(px, py - r * .15, r * .05, px, py, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .72})`); g.addColorStop(.82, `rgba(${col},${a * .22})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); };
  const n = 5 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const t = (i + .5) / n; tops.push([92 + t * (W - 184) + (R() - .5) * 44, (.22 + .80 * Math.sin(t * 3.14)) * (.45 + R() * .6)]); }
  for (let i = 0; i < 26; i++) { const px = 104 + R() * (W - 208); puff(px, 182 + R() * 18, 22 + R() * 26, '176,187,201', .34); }
  for (const [tx, h] of tops) for (let k = 0; k < 22; k++) { const f = R(), sp = 62 * (1 - f * .55); puff(tx + (R() - .5) * 2 * sp, 186 - f * h * 128, 20 + (1 - f) * 34 + R() * 10, f < .3 ? '205,213,224' : f < .6 ? '232,237,243' : '252,253,254', .42); }
  for (const [tx, h] of tops) for (let k = 0; k < 9; k++) puff(tx - 14 + (R() - .5) * 74, 186 - (.55 + R() * .5) * h * 122, 9 + R() * 17, '255,255,255', .5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buildClouds(scene, Q) {
  const N = Q === 'low' ? 30 : Q === 'medium' ? 70 : 100, FIELD = 46000, grp = new THREE.Group(); scene.add(grp);
  const tex = [cloudTex(), cloudTex(), cloudTex()], items = [];
  for (let i = 0; i < N; i++) {
    const cx = (Math.random() - 0.5) * FIELD, cz = (Math.random() - 0.5) * FIELD, alt = 1300 + Math.random() * 1200, n = Q === 'low' ? 2 : 3;
    for (let k = 0; k < n; k++) {
      const m = new THREE.SpriteMaterial({ map: tex[(i + k) % 3], transparent: true, depthWrite: false, opacity: 0.9, fog: true });
      const s = new THREE.Sprite(m), sz = 620 + Math.random() * 900; s.scale.set(sz * 2.2, sz * 1.1, 1);
      s.userData = { ox: cx + (Math.random() - 0.5) * 900, oz: cz + (Math.random() - 0.5) * 900, y: alt + (Math.random() - 0.5) * 160, rank: i / N };
      grp.add(s); items.push(s);
    }
  }
  let cover = 0.25;
  return {
    group: grp,
    setCoverage(c, tint) { cover = c; for (const s of items) { s.visible = s.userData.rank < c; s.material.color.set(tint || '#ffffff'); } },
    update(px, pz, dt, wind) {
      for (const s of items) {
        if (!s.visible) continue;
        s.userData.ox += wind.x * dt; s.userData.oz += wind.z * dt;
        let dx = s.userData.ox - px, dz = s.userData.oz - pz;
        dx = ((dx + FIELD / 2) % FIELD + FIELD) % FIELD - FIELD / 2; dz = ((dz + FIELD / 2) % FIELD + FIELD) % FIELD - FIELD / 2;
        s.position.set(px + dx, s.userData.y, pz + dz);
      }
    },
  };
}

// ---------- rain streaks around the camera ----------
export function buildRain(scene, Q) {
  const N = Q === 'low' ? 1400 : 4000, B = 90, pos = new Float32Array(N * 6), sp = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * B * 2, y = Math.random() * B, z = (Math.random() - 0.5) * B * 2; pos.set([x, y, z, x, y - 1.6, z], i * 6); sp[i] = 18 + Math.random() * 8; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfd8e3', transparent: true, opacity: 0.45, fog: false }));
  lines.frustumCulled = false; lines.visible = false; scene.add(lines); let heavyK = 1;
  return {
    set(on, heavy) { lines.visible = on; lines.material.opacity = heavy ? 0.7 : 0.45; heavyK = heavy ? 1.5 : 1; },
    update(cam, dt, wind) {
      if (!lines.visible) return;
      lines.position.copy(cam);
      const p = g.attributes.position.array;
      for (let i = 0; i < N; i++) {
        const o = i * 6; let y = p[o + 1] - sp[i] * heavyK * dt;
        let x = p[o] + wind.x * dt * 0.6, z = p[o + 2] + wind.z * dt * 0.6;
        if (y < -B / 2) { y += B; x = (Math.random() - 0.5) * B * 2; z = (Math.random() - 0.5) * B * 2; }
        if (x > B) x -= 2 * B; if (x < -B) x += 2 * B; if (z > B) z -= 2 * B; if (z < -B) z += 2 * B;
        p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x - wind.x * 0.04; p[o + 4] = y - 1.6; p[o + 5] = z - wind.z * 0.04;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
