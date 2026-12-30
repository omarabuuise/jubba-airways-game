import * as THREE from 'three';
import { buildHeli } from './military.js';
import { AIRLINES, airline } from './airlines.js';
import { CARS, COLOURS } from './luxury.js';
import { buildPrivate, build777, build380, build737, buildATR72, buildHercules, buildGlobemaster, buildFalcon, buildFishbed } from './fleet.js';
import { createTroops, buildBaseLife, TROOP_CAP } from './troops.js';
import { HELIS, isHeli, stepHeli, heliHold } from './heli.js';
import { newState, step, D2R, R2D, GH, GEAR_H, FLAPS, contactH, setAircraftParams, AIRCRAFT } from './physics.js';
import * as W from './world.js';
import { shadowTex } from './aircraft.js';
import { LANG, T, both, setLang, startI18n, addNames } from './i18n.js';
import * as GL from './globe.js';
import { createAtlas, cityPhoto, localTime, cName, cLand } from './atlas.js';
import { createVoice } from './voice.js';
import { TERM, buildTerminal, updateTerminal, setTerminalEnv, paved, floorY, inTerminal, termXZ } from './terminal.js';
import { createFx } from './fx.js';
import { createStrike, RANGES, armed } from './strike.js';
import { createNearFolk } from './life.js';
import { createJourney } from './journey.js';
import { enrichCockpit } from './cockpit.js';
import { ROADM } from './city.js';
import { loadPeople, setPeopleQuality, FACES, SITTERS, buildPerson, redress, crowdGeometry, UNIFORMS, HEADGEAR, SKINS } from './people.js';
import { LOGO_BLUE } from './logo.js';
import { newAP, apStep } from './autopilot.js';
import * as S2 from './somalia.js';
import { WEATHER, buildWater, buildClouds, buildRain } from './weather.js';
for (const id of ['loadLogo', 'hudLogo', 'menuLogo', 'rotLogo']) { const im = document.getElementById(id); if (im) im.src = LOGO_BLUE; }
if (window.JB) await JB.ready; // phones wait here until they are held sideways

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const mobile = isTouch && Math.min(screen.width, screen.height) < 900;
const UA = navigator.userAgent || '';
const inApp = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|Snapchat|Line\//i.test(UA);
const iOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let Q = null; try { Q = localStorage.getItem('jubbaQ'); } catch (e) {}
if (!['low', 'medium', 'high'].includes(Q)) Q = (mobile || iOS || inApp || (navigator.deviceMemory && navigator.deviceMemory <= 3)) ? 'low' : (isTouch || (navigator.deviceMemory && navigator.deviceMemory <= 4)) ? 'medium' : 'high';
function setQuality(q) { try { localStorage.setItem('jubbaQ', q); } catch (e) {} try { location.reload(); } catch (e) {} setTimeout(() => toast('Reload the page to apply the new graphics setting', 5), 600); }
setPeopleQuality(Q);
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapPi = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------------- renderer / scene ----------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q === 'high', powerPreference: 'high-performance', logarithmicDepthBuffer: Q !== 'low' });
renderer.setPixelRatio(Math.min(devicePixelRatio, { low: 1, medium: 1.5, high: 2 }[Q]));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#c9dcea', 5000, 42000);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.4, 3000000);
const sunDir = new THREE.Vector3(-0.45, 0.78, 0.35).normalize();
scene.add(new THREE.HemisphereLight('#dcecff', '#b39a74', 1.55));
const sun = new THREE.DirectionalLight('#fff1dc', 2.1); sun.position.copy(sunDir).multiplyScalar(1000); scene.add(sun); scene.add(sun.target);
let SET = { shadows: Q !== 'low', clouds: true, easy: true, abrk: 2, weather: 'clear', volume: 0.8, atcVoice: true };
try { Object.assign(SET, JSON.parse(localStorage.getItem('jubbaSet') || '{}')); } catch (e) {}
const saveSet = () => { try { localStorage.setItem('jubbaSet', JSON.stringify(SET)); } catch (e) {} };
renderer.shadowMap.enabled = Q !== 'low' && SET.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sun.castShadow = renderer.shadowMap.enabled; { const n = Q === 'high' ? 3072 : matchMedia('(pointer: coarse)').matches ? 1024 : 2048; sun.shadow.mapSize.set(n, n); }
{ const c = sun.shadow.camera; c.left = c.bottom = -160; c.right = c.top = 160; c.near = 900; c.far = 3100; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6; }
let water, clouds, rain, wx = 'clear', windKt = 6, windFrom = 50;
const skyMat = W.buildSky(scene, sunDir);
const hemi = scene.children.find(o => o.isHemisphereLight);
let nightLights = [], tod = 'day', voiceOn = true, fogBase = 42000;
const ap = newAP();

let shExt = 160, pilotOpen = false;
let baseLife, troops, towns, cityLife, plane, P, shadow, cityMesh, apt, beacon, parked = [];
const S = newState();
let globe = null; // the world beyond Somalia
const inHorn = (x, z) => x > S2.CX0 && x < S2.CX0 + S2.CEXT && z > S2.CZ0 && z < S2.CZ0 + S2.CEXT;
const regName = (x, z) => inHorn(x, z) && S2.inSomalia(x, z) ? 'Somalia' : GL.placeAt(x, z);
addNames(Object.fromEntries([...GL.CITY.map(c => [c.name, c.so]), ...Object.entries(GL.COUNTRY_SO).map(([k, v]) => [GL.countryEn(k), v])]));
const env = {
  isWater: (x, z) => (Math.abs(x) < 40000 && Math.abs(z) < 40000) ? W.isWater(x, z) : !(inHorn(x, z) && S2.inLand(x, z)) && !GL.pad(x, z) && !GL.land(x, z),
  isPaved: (x, z) => W.isPaved(x, z) || S2.townRunwayPaved(x, z) || GL.paved(x, z),
  hitBuilding: (x, y, z) => W.hitBox(x, y, z, 7, cityMesh ? cityMesh.visible : false),
};

// ---------------- loading ----------------
async function load() {
  const steps = [
    ['Mapping the Mogadishu coastline…', () => {}],
    ['Laying out the city districts…', () => { W.genPalms(); }],
    ['Painting satellite scenery…', () => { ground = W.buildGround(scene, renderer, Q); }],
    ['Mapping all of Somalia…', () => { S2.buildCountry(scene, renderer, Q, GL.paintNeighbours); }],
    ['Mapping the world…', () => { globe = GL.createGlobe(scene, renderer, Q); }],
    ['Rolling in the sea and clouds…', () => { water = buildWater(scene); clouds = buildClouds(scene, Q); rain = buildRain(scene, Q); }],
    ['Raising 3D buildings…', () => { cityMesh = W.buildCity(scene, Q); cityLife = W.buildCityLife(scene, Q); towns = S2.buildTowns(scene, null, Q); }],
    ['Building Aden Adde International…', () => { apt = W.buildAirport(scene, renderer, Q); paved(apt.apron); apt.pave.forEach(m => paved(m, false)); W.buildLandmarks(scene, Q); }],
    ['Opening the Aden Abdulle terminal…', () => { buildTerminal(scene, Q, Math.min(8, renderer.capabilities.getMaxAnisotropy()), apt); }],
    ['Preparing the aircraft…', buildPlane],
    ['Calling the troops…', () => { baseLife = buildBaseLife(scene, W, Q); troops = createTroops(scene, { plane: () => plane, P: () => P, S, type: () => acType, heli: HELI, toast, speak, Q, agl: () => S.y - contactH(0, true), cam: () => camera.position, count: () => updTroopBtn() }); updTroopBtn(); }],
  ];
  setPeopleQuality(Q); await frame(); const ppl = loadPeople();
  for (let i = 0; i < steps.length; i++) {
    $('loadMsg').textContent = steps[i][0]; $('loadBar').style.width = (i / steps.length * 100) + '%';
    await frame(); steps[i][1]();
  }
  makeJourney(); nearFolk = createNearFolk(scene, Q); fx = createFx(scene, Q);
  strike = createStrike(scene, { W, S, Q, fx, toast, both, sfx, type: () => acType, plane: () => plane, cam: () => camera.position, far: () => camera.far, water: env.isWater, course: c => setCourse(c), audio: () => ({ ac, master, noise: noiseBuf, muted }) }); $('loadMsg').textContent = 'Dressing the people…'; await ppl;
  $('loadBar').style.width = '100%'; $('loadMsg').textContent = 'Preparing flight…';
  await frame();
  if (renderer.shadowMap.enabled) scene.traverse(o => { if (o.isMesh && !o.isSprite) { o.receiveShadow = true; if (o.userData.cast || (Q === 'high' && o.isInstancedMesh && o.geometry.type === 'BoxGeometry')) o.castShadow = true; } });
  if (renderer.shadowMap.enabled) for (const pl of [plane, ...parked]) pl.traverse(o => { if (o.isMesh) o.castShadow = !o.material.transparent; });
  setWeather(SET.weather || 'clear', true);
  reset('apron');
  renderer.compile(scene, camera);
  $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
  if (isTouch) { $('stick').hidden = false; $('pbtn').hidden = false; document.body.classList.add('touch'); }
  openMenu();
  last = performance.now(); requestAnimationFrame(loop);
}
let ground, nearFolk = null;
const AC = {
  b737: { name: 'Boeing 737', short: '737', build: build737, v1: 133, vr: 145, app: { kt: 145, trim: 5.6, thr: 0.31, n1: 46 }, cruise: { kt: 220, trim: 4.1, thr: 0.25, n1: 41 }, gate: 1600 },
  bizjet: { name: 'Private jet', short: 'Jet VIP', build: buildPrivate, v1: 112, vr: 122, app: { kt: 125, trim: 5.6, thr: 0.27, n1: 43 }, cruise: { kt: 250, trim: 2.4, thr: 0.22, n1: 40 }, cruiseKt: 470 },
  vip: { name: 'VIP helicopter', short: 'Heli VIP', build: o => buildHeli('vip', o), heli: true, app: { kt: 60, trim: 0, thr: 0.55, n1: 100 }, cruise: { kt: 100, trim: 0, thr: 0.6, n1: 100 }, start: [2400, 290], cruiseKt: 140 },
  b777: { name: 'Boeing 777', short: '777', build: build777, v1: 142, vr: 152, app: { kt: 148, trim: 5.6, thr: 0.30, n1: 45 }, cruise: { kt: 250, trim: 3.2, thr: 0.26, n1: 42 }, start: [3450, 300], cruiseKt: 480 },
  a380: { name: 'Airbus A380', short: 'A380', build: build380, v1: 138, vr: 148, app: { kt: 142, trim: 5.6, thr: 0.30, n1: 45 }, cruise: { kt: 250, trim: 2.6, thr: 0.26, n1: 42 }, start: [3450, 300], cruiseKt: 480 },
  atr: { name: 'ATR 72', short: 'ATR', build: buildATR72, v1: 100, vr: 108, app: { kt: 115, trim: 5.1, thr: 0.43, n1: 56 }, cruise: { kt: 180, trim: 3.1, thr: 0.37, n1: 51 }, gate: 1600 },
  c130: { name: 'C-130 Hercules', short: 'C-130', build: buildHercules, v1: 100, vr: 110, app: { kt: 120, trim: 2.6, thr: 0.40, n1: 53 }, cruise: { kt: 230, trim: 1.1, thr: 0.43, n1: 55 }, mil: true, start: [2700, 290], cruiseKt: 300 },
  f16: { name: 'F-16 Fighting Falcon', short: 'F-16', build: buildFalcon, v1: 135, vr: 145, app: { kt: 160, trim: 6.25, thr: 0.195, n1: 37, flap: 3 }, cruise: { kt: 380, trim: 2.25, thr: 0.19, n1: 37 }, mil: true, start: [3360, 463], cruiseKt: 520 },
  c17: { name: 'C-17 Globemaster', short: 'C-17', build: buildGlobemaster, v1: 130, vr: 140, app: { kt: 140, trim: 6.25, thr: 0.35, n1: 49 }, cruise: { kt: 260, trim: 2, thr: 0.30, n1: 45 }, mil: true, start: [3450, 300], cruiseKt: 420 },
  mig: { name: 'MiG-21 jet', short: 'MiG-21', build: buildFishbed, v1: 140, vr: 150, app: { kt: 170, trim: 2, thr: 0.22, n1: 39, flap: 3 }, cruise: { kt: 380, trim: 2.5, thr: 0.27, n1: 43 }, mil: true, start: [2610, 290], cruiseKt: 500 },
  mi17: { name: 'Mi-17 helicopter', short: 'Mi-17', build: o => buildHeli('mi17', o), heli: true, app: { kt: 60, trim: 0, thr: 0.55, n1: 100 }, cruise: { kt: 100, trim: 0, thr: 0.6, n1: 100 }, mil: true, start: [2250, 290], cruiseKt: 120 },
  uh: { name: 'UH-60 Black Hawk', short: 'Black Hawk', build: o => buildHeli('uh', o), heli: true, app: { kt: 60, trim: 0, thr: 0.55, n1: 100 }, cruise: { kt: 100, trim: 0, thr: 0.6, n1: 100 }, mil: true, start: [2325, 290], cruiseKt: 130 },
  scout: { name: 'AS350 Squirrel', short: 'AS350', build: o => buildHeli('scout', o), heli: true, app: { kt: 60, trim: 0, thr: 0.55, n1: 100 }, cruise: { kt: 100, trim: 0, thr: 0.6, n1: 100 }, mil: true, start: [2400, 290], cruiseKt: 110 },
};
let acType = AC[SET.aircraft] ? SET.aircraft : 'b737';
const HELI = () => isHeli(acType);
const camDist = () => ({ mig: 26, f16: 27, c17: 100, mi17: 34, uh: 28, scout: 20, c130: 70, b777: 118, a380: 132, bizjet: 48, vip: 23 })[acType] || 64;
const specOf = t => AIRCRAFT[t] || HELIS[t];
const acSpec = () => AC[acType];
// image-based reflections of the current sky + physically based aircraft paint (Medium / High)
let envDirty = true, envRT = null, pmrem = null, envScene = null, envGround = null;
function updateEnvMap() {
  if (!envDirty || Q === 'low') return; envDirty = false;
  if (!pmrem) { pmrem = new THREE.PMREMGenerator(renderer); envScene = new THREE.Scene(); const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat); envScene.add(m); envGround = new THREE.Mesh(new THREE.CylinderGeometry(49, 49, 30, 32, 1, true).translate(0, -15.6, 0), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false })); const fl = new THREE.Mesh(new THREE.CircleGeometry(49, 32).rotateX(-Math.PI / 2).translate(0, -12, 0), envGround.material); envScene.add(envGround, fl); }
  envGround.material.color.set(tod === 'night' ? '#0b0d12' : tod === 'day' ? '#a58f68' : '#8a6a4c').multiplyScalar(tod === 'day' ? .75 : .6);
  const old = envRT; envRT = pmrem.fromScene(envScene, 0, 0.1, 100); scene.environment = envRT.texture; scene.environmentIntensity = tod === 'night' ? 0.5 : 0.62; if (old) old.dispose();
}
const pbrCache = new Map();
function toPBR(g) {
  if (Q === 'low') return g;
  g.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material.isMeshPhongMaterial) return; const m = o.material; let s = pbrCache.get(m);
    if (!s) { const sh = m.shininess || 30, hsl = {}; m.color.getHSL(hsl); s = new THREE.MeshStandardMaterial({ color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, vertexColors: m.vertexColors, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, roughness: sh >= 110 ? 0.09 : sh >= 65 ? 0.27 : sh >= 45 ? 0.36 : sh >= 25 ? 0.5 : 0.72, metalness: sh >= 80 && sh < 110 ? 0.75 : sh >= 110 ? 0.3 : 0.08 }); pbrCache.set(m, s); }
    o.material = s; });
  const P_ = g.userData.P; if (P_ && P_.fusMat && pbrCache.has(P_.fusMat)) P_.fusMat = pbrCache.get(P_.fusMat); return g;
}
const JETS = ['b737', 'b777', 'a380'], myAirline = () => airline(typeof role !== 'undefined' && role !== 'pilot' ? 'jubba' : SET.airline), jetPaint = type => JETS.includes(type) && myAirline().art ? myAirline() : undefined;
function makePlane(type, opts) { const g = toPBR(AC[type].build({ ...opts, q: Q })); g.userData.acType = type; seatCrew(g, type); return g; }
function useAircraft(type, keepOld) {
  const pos = plane ? plane.position.clone() : null;
  if (plane && !keepOld) scene.remove(plane);
  acType = type; SET.aircraft = type; saveSet(); setAircraftParams(type);
  plane = makePlane(type, { landingLight: true, livery: jetPaint(type) }); P = plane.userData.P; scene.add(plane); airlineUi();
  if (renderer.shadowMap.enabled) plane.traverse(o => { if (o.isMesh) o.castShadow = !o.material.transparent; });
  if (pos) plane.position.copy(pos);
  if (typeof applyEnv === 'function' && skyMat) applyEnv();
  document.querySelectorAll('[data-ac]').forEach(b => b.classList.toggle('on', b.dataset.ac === type));
  if (typeof camS !== 'undefined') camS.dist = camDist();
  if (J) J.swapped(); if (troops) { troops.swap(); updTroopBtn(); }
  setShadowFor(type); document.body.classList.toggle('heli', isHeli(type)); milCls(type); const tl = $('thrLbl'); if (tl) tl.textContent = isHeli(type) ? 'COL' : 'THR';
}
const milCls = t => { document.body.classList.toggle('mil', !!AC[t].mil); document.body.classList.toggle('jet', t === 'f16' || t === 'mig'); };
let shadowBase = 1, heliShadowMap = null;
function setShadowFor(type) {
  if (!shadow) return;
  if (!heliShadowMap) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.55, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.ellipse(64, 60, 9, 22, 0, 0, 7); x.fill(); x.fillRect(62, 70, 4, 40); heliShadowMap = new THREE.CanvasTexture(c); }
  const h = isHeli(type); shadow.material.map = h ? heliShadowMap : shadow.userData.planeMap; shadow.material.needsUpdate = true;
  shadowBase = { b737: 1, bizjet: .8, vip: .38, b777: 1.9, a380: 2.2, atr: 0.75, c130: 1.05, c17: 1.45, mig: 0.4, f16: 0.45, mi17: 0.6, uh: 0.45, scout: 0.32 }[type] || 1;
}
function parkCollider(x, z, s = 1) { const { u, v } = W.toUV(x, z), c = { u0: u - 17 * s, u1: u + 17 * s, v0: v - 19 * s, v1: v + 19 * s, h: 12, kind: 'plane' }; W.addCollider(c); return c; }
function buildPlane() {
  setAircraftParams(acType); plane = makePlane(acType, { landingLight: true, livery: jetPaint(acType) }); camS.dist = camDist(); P = plane.userData.P; scene.add(plane);
  nightLights = W.buildNightLights(scene, Q); nightLights.push(towns.lights);
  const sg = new THREE.PlaneGeometry(40, 40); sg.rotateX(-Math.PI / 2);
  shadow = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.6 }));
  shadow.renderOrder = 2; scene.add(shadow); shadow.userData.planeMap = shadow.material.map; setShadowFor(acType);
  document.body.classList.toggle('heli', HELI()); milCls(acType); if ($('thrLbl')) $('thrLbl').textContent = HELI() ? 'COL' : 'THR';
  const PARK = [[1480, 330, 'b737'], [1720, 330, 'atr'], [2500, 372, 'c130'], [2590, 385, 'mig'], [2250, 385, 'mi17'], [2325, 385, 'uh'], [2400, 385, 'scout'], [2820, 340, 'c17'], [2960, 330, 'f16'], [3000, 462, 'f16'], [2595, 462, 'f16'],
    ...(Q === 'low' ? [] : [[3020, 330, 'f16'], [3080, 330, 'f16'], [3140, 330, 'f16'], [3120, 462, 'f16'], [3240, 462, 'f16']])];
  PARK.push([1360, 330, 'b737', airline('xiddig')]); PARK.push([2140, 385, 'bizjet'], [2465, 385, 'vip']); if (Q !== 'low') PARK.push([1840, 330, 'b737', airline('calanka')]);
  for (const [u, v, ty, livery] of PARK) {
    const pp = makePlane(ty, livery && { livery }); pp.userData.parked = true; const p = W.rw(u, v); pp.position.set(p.x, GH + GEAR_H, p.z); pp.rotation.y = -(RWH - Math.PI / 2);
    const sh = shadow.clone(); sh.material = shadow.material.clone(); sh.position.set(p.x, 0.25, p.z); sh.rotation.y = pp.rotation.y; sh.scale.setScalar({ atr: 0.75, c130: 1.05, c17: 1.45, mig: 0.4, f16: 0.45, mi17: 0.6, uh: 0.45, scout: 0.32, bizjet: .8, vip: .38 }[ty] || 1); if (AC[ty].heli) sh.material.map = heliShadowMap; scene.add(pp, sh); parked.push(pp);
    pp.userData.col = parkCollider(p.x, p.z, ty === 'c17' ? 1.5 : AC[ty].heli ? 0.45 : AC[ty].mil ? 0.6 : 1);
  }
  // gold course beacon
  beacon = new THREE.Group();
  const bm = new THREE.MeshBasicMaterial({ color: '#f5b82e', transparent: true, opacity: 0.35, depthWrite: false });
  beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 900, 20, 1, true), bm).translateY(450));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(60, 4, 8, 40), new THREE.MeshBasicMaterial({ color: '#f5b82e' })); ring.rotation.x = Math.PI / 2; ring.position.y = 3; beacon.add(ring);
  beacon.visible = false; scene.add(beacon);
}
const RWH = W.RW.hdg;
let J = null;
function makeJourney() {
  const doorPos = () => { const d = plane.localToWorld(P.door.clone()); return { x: d.x, z: d.z }; };
  J = createJourney({ S, W, scene, camera, camS, Q, isTouch, toast, speak, sfx, setCam, setTod, tod: () => tod, closeMenu, openMenu, plane: () => plane, P: () => P, acType: () => acType, walk: () => walk, doorPos,
    stairFoot: () => { const d = doorPos(), a = S.psi - Math.PI / 2; return { x: d.x + Math.sin(a) * 9.4, z: d.z - Math.cos(a) * 9.4 }; },
    apEngage: () => { if (altNow() < 400) return false; if (!ap.on) { ap.on = true; ap.gamI = 0; ap.hdg = Math.round(S.psi * R2D); ap.alt = Math.max(1000, Math.round(altNow() / 100) * 100); } if (!ap.athr) { ap.athr = true; ap.spd = Math.round(S.V * 1.944 / 5) * 5; } return true; },
    useAircraft: t => { J.starting = true; useAircraft(t); J.starting = false; }, reset: k => { J.starting = true; reset(k); J.starting = false; }, refresh: () => { updatePlane(0); prefill(); },
    walkAt: (x, z, psi, body) => { if (pilot) pilot.visible = false; walkBody = body(); if (walkBody.parent !== scene) scene.add(walkBody); walkBody.visible = true; walkBody.userData.person.mode = 'idle'; walk = { x, z, psi, v: 0, ph: 0 }; P.cockpit.visible = false; document.body.classList.add('walking'); camS.yaw = 0; camS.pitch = .12; camS.dist = 4.6; camS.heading = psi; if (camMode === 'cockpit') setCam('chase'); if (cityMesh) cityMesh.update(x, z, 24); },
    endWalk, cityHit: (x, z, m) => { const c = GL.nearCity(), s = c && Math.hypot(c.x - x, c.z - z) < c.r * 1.6 && globe.streetOf(c); return s ? s.hit(x - c.x, z - c.z, m) : undefined; }, makePerson: r => buildPerson(r === 'pax' ? paxLook() : r === 'crew' ? crewLook() : pilotLook()), isWater: env.isWater, traffic: () => cityLife && cityLife.group.visible ? cityLife.cars : [], roadMat: () => new THREE.MeshLambertMaterial({ map: ROADM.v[2].map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    street: (x, z) => { const ct = GL.cityOf(x, z); if (ct) return cName(ct); let b = null, bd = 30; for (const s of W.STREETS) for (let i = 1; i < s.pts.length; i++) { const p = s.pts[i - 1], q = s.pts[i], l2 = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 || 1, t = clamp(((x - p.x) * (q.x - p.x) + (z - p.z) * (q.z - p.z)) / l2, 0, 1), d = Math.hypot(p.x + (q.x - p.x) * t - x, p.z + (q.z - p.z) * t - z); if (d < bd) { bd = d; b = s.name; } } return b || placeName(x, z); },
    sky: () => { const k = skyMat.userData.mesh; k.position.copy(camera.position); k.scale.setScalar(camera.far * .8); } });
  J.buildCityPlaces();
}

// ---------------- starts ----------------
let camMode = 'chase', flightMsgT = 0, lastTouchSeen = null, wasGround = true, arrivedShown = false;
let stand = null;
function reset(kind, keepFlight) { reset0(kind, keepFlight); stand = kind === 'apron' ? { x: S.x, z: S.z } : null; }
function reset0(kind, keepFlight) {
  if (J && !J.starting) J.clear();
  if (troops) { troops.reset(); }
  if (strike) strike.clear();
  Object.assign(S, newState());
  if (HELI()) return resetHeli(kind, keepFlight);
  if (!keepFlight && typeof FL !== 'undefined') { FL.on = false; FL.simRate = 1; S.fuel = null; }
  if (typeof atcAuto !== 'undefined') atcAuto = {};
  if (kind === 'runway') {
    const p = W.rw(90, 0); Object.assign(S, { x: p.x, z: p.z, psi: RWH, parking: true, thr: 0, flapIdx: 2, flapDeg: 5, trim: 4.5 });
    S.y = contactH(0, true);
    toast(isTouch ? 'Runway 05 · slide THR up, rotate at ' + acSpec().vr + ' kt' : 'Runway 05 · full power (W), rotate at ' + acSpec().vr + ' kt (↓)', 6);
  } else if (kind === 'apron') {
    const st = acSpec().start || [1600, 330], p = W.rw(st[0], st[1]); Object.assign(S, { x: p.x, z: p.z, psi: ((acSpec().mil ? RWH + Math.PI / 2 : RWH - Math.PI / 2) + Math.PI * 2) % (Math.PI * 2), parking: true, thr: 0, flapIdx: 0, flapDeg: 0, trim: 4.5 });
    S.y = contactH(0, true);
    if (!(J && J.starting)) toast(acSpec().mil ? 'Air Force apron · release the brake (B), taxi forward to the taxiway, then runway 05' : 'Apron · release the brake and push back (Y), then taxi to runway 05', 6);
  } else if (kind === 'landing') {
    const d = 8300, p = W.rw(300 - d, 0), h = d * Math.tan(3 * D2R);
    const A = acSpec().app; Object.assign(S, { x: p.x, z: p.z, psi: RWH, onGround: false, parking: false, V: A.kt / 1.944, gam: -3 * D2R, flapIdx: A.flap || 4, flapDeg: FLAPS[A.flap || 4], trim: A.trim, thr: A.thr, n1: A.n1, gearDown: true, gearPos: 1 });
    S.th = S.trim * D2R + S.gam; S.y = GH + GEAR_H + h;
    toast('Final approach, runway 05 · hold about ' + (acSpec().app.kt - 5) + ' kt and a gentle 3° descent', 6);
  } else if (kind && kind.ap) {
    const a = kind.ap, d = { x: Math.sin(a.hdg), z: -Math.cos(a.hdg) }, u = -a.len / 2 + 90;
    Object.assign(S, { x: a.x + d.x * u, z: a.z + d.z * u, psi: a.hdg, parking: true, thr: 0, flapIdx: 2, flapDeg: 5, trim: 4.5 }); S.y = contactH(0, true);
    toast(kind.name + ' airport · release the brake and take off', 5);
  } else if (kind === 'city') {
    const p = W.toXZ(2.0560, 45.3700);
    const C = acSpec().cruise; Object.assign(S, { x: p.x, z: p.z, psi: 232 * D2R, onGround: false, parking: false, V: C.kt / 1.944, gam: 0, flapIdx: 0, flapDeg: 0, trim: C.trim, thr: C.thr, n1: C.n1, gearDown: false, gearPos: 0 });
    S.th = C.trim * D2R; S.y = 520;
    toast('City flight over Mogadishu · 1,700 ft heading 232°', 5);
  }
  ap.on = ap.athr = false; ap.gamI = 0; called.clear(); pa.dep = pa.arr = false; pa.cruise = kind === 'city'; repShown = true; repArmed = null;
  if (kind === 'city' || kind === 'landing') { ap.hdg = Math.round(S.psi * R2D); ap.alt = Math.round(((S.y - GH - GEAR_H) * 3.281 + 29) / 100) * 100; ap.spd = Math.round(S.V * 1.944 / 5) * 5; }
  locCur = null; locCand = null; locT = 0;
  camS.heading = S.psi; lastTouchSeen = null; wasGround = S.onGround; arrivedShown = false;
  paused = false; $('pausedBig').hidden = true;
  $('endPanel').hidden = true; $('ctrlPanel').hidden = true; $('repPanel').hidden = true;
  if (plane) updatePlane(0);
  prefill();
}
// weapons training: jump to the start of a range, buttons, and the score line
function goRange(r) {
  if (!r) r = RANGES.reduce((b, q) => Math.hypot(q.x - S.x, q.z - S.z) < Math.hypot(b.x - S.x, b.z - S.z) ? q : b);
  if (!armed(acType)) useAircraft('f16'); reset('city'); const p = strike.begin(r); Object.assign(S, { x: p.x, z: p.z, y: p.y, psi: p.psi }); ap.hdg = Math.round(S.psi * R2D); ap.alt = Math.round(altNow() / 100) * 100; camS.heading = S.psi; resetView(); armIn = null; if (course) setCourse(null); updatePlane(0); prefill();
  toast(both(r.so + ': KOR iyo HOOS ku toosi goobada, markay cagaar noqoto taabo BAM', r.name + ': put the ring on a target, tap BOMB when it turns green'), 6);
}
let armK = '', armIn = null;
function armHud() {
  const s = strike.st, on = armed(acType) && !walk && !J.busy() && !menuOpen && !S.crashed; document.body.classList.toggle('armed', on); if (!on) { armIn = null; return; }
  if (s.in !== armIn) { if (camMode === 'chase') { if (s.in) { camS.pitch = .34; camS.dist = 34; } else resetView(); } armIn = s.in; } // on a range the camera sits higher, so the ring on the ground shows above the nose
  const k = [s.bomb, s.msl, Math.floor(s.gun / 10), !!s.aimOn, !!s.lock, s.trig, s.in && s.in.id, s.in && s.in.left, LANG.v, acType].join(); if (k === armK) return; armK = k;
  $('aBombN').textContent = s.bomb; $('aMslN').textContent = s.msl; $('aGunN').textContent = Math.floor(s.gun);
  $('aBomb').classList.toggle('hot', !!s.aimOn && s.bomb > 0); $('aMsl').classList.toggle('hot', !!s.lock && s.msl > 0); $('aGun').classList.toggle('on', s.trig); $('arms').classList.toggle('safe', !s.in);
  $('rngGo').hidden = !!s.in; $('rngIn').hidden = !s.in; if (s.in) $('rngIn').textContent = s.in.left ? both(s.in.so, s.in.name) + ' · ' + (s.in.T.length - s.in.left) + '/' + s.in.T.length : both('⭐ Waa la dhammeeyay!', '⭐ Range cleared!');
}
// teleported: build the nearest city blocks at once so nothing pops in
function prefill() { if (cityMesh) { cityMesh.update(S.x, S.z, Q === 'low' ? 24 : 40); } }

// ---------------- input ----------------
const keys = new Set();
const inp = { pitch: 0, roll: 0 }, stick = { x: 0, y: 0, active: false };
let padYaw = 0, padArrow = false, lvlT = 0, lights = null, smokeOn = false, smokeT = 0, fx = null, strike = null, taxiHint = 0, bumpT = 0;
let padRoll = 0, tcMode = 'joy', padPitch = 0, touchBrake = false, touchRev = false, paused = false, muted = false, seatUp = false;
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.code; startAudio();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Home'].includes(k)) e.preventDefault();
  if (ap.on && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(k)) apOff('Autopilot disconnected');
  if (ap.athr && ['KeyW', 'KeyS', 'KeyT'].includes(k)) { ap.athr = false; toast('Autothrottle off', 1.4); }
  if (e.repeat && !['KeyX', 'KeyZ', 'KeyN', 'KeyH'].includes(k)) { keys.add(k); return; }
  keys.add(k);
  if (k === 'Escape') { closePanels(); return; }
  if (!$('navPanel').hidden || !$('ctrlPanel').hidden) { if (k === 'KeyV') toggleMap(); return; }
  const act = {
    KeyE: () => { if (walk || J.busy()) J.use(); else if (!HELI()) toggleSeat(); }, KeyK: () => setCam(camMode === 'cockpit' ? 'chase' : 'cockpit'), KeyI: () => { $('stick').hidden = !$('stick').hidden; $('pbtn').hidden = $('stick').hidden; resetView(); }, Home: resetView,
    KeyC: cycleCam, Slash: () => voice.toggle(), Digit1: () => reset('runway'), KeyR: () => reset('apron'), KeyL: () => reset('landing'), KeyF: () => reset('city'),
    KeyT: () => { S.thr = S.thr > 0.5 ? 0 : 1; }, KeyB: togglePark, KeyY: togglePush, KeyG: toggleGear, KeyQ: () => { if (!HELI()) toggleSpl(); },
    KeyX: () => flaps(1), KeyZ: () => flaps(-1), KeyN: () => trim(-0.25), KeyH: () => trim(0.25), KeyO: toggleEng,
    Enter: () => J.car ? J.getOut() : J.cab || J.role !== 'pilot' ? J.use() : walk ? ($('wUse').hidden || nearestDoor() ? board() : J.use()) : leaveSeat(),
    BracketRight: () => setRate(Math.min(16, FL.simRate * 2)), BracketLeft: () => setRate(Math.max(1, FL.simRate / 2)),
    Digit0: openQuick, Digit5: flares, Digit6: toggleSmoke, Digit7: levelWings, Comma: () => strike.bomb(), Period: () => strike.missile(), Semicolon: () => strike.trigger(true), Digit3: cycleWx, Digit4: troopAction,
    Digit8: toggleAP, Digit9: toggleATHR, Digit2: () => setTod({ dawn: 'day', day: 'sunset', sunset: 'night', night: 'dawn' }[tod]),
    KeyV: toggleMap, KeyJ: toggleBld, KeyU: () => $('hud').classList.toggle('hideInst'), KeyP: togglePause, KeyM: toggleSound,
  }[k];
  if (act) act();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Semicolon') strike.trigger(false); });
addEventListener('blur', () => { keys.clear(); if (strike) strike.trigger(false); });

function resetHeli(kind, keepFlight) {
  if (!keepFlight && typeof FL !== 'undefined') { FL.on = false; FL.simRate = 1; S.fuel = null; }
  if (typeof atcAuto !== 'undefined') atcAuto = {};
  const H = HELIS[acType]; Object.assign(S, { n1: 100, flapIdx: 0, flapDeg: 0, trim: 0, parking: false, hvx: undefined });
  const air = (p, psi, alt, kt) => { Object.assign(S, { x: p.x, z: p.z, psi, onGround: false, V: kt / 1.944, hvx: Math.sin(psi) * kt / 1.944, hvz: -Math.cos(psi) * kt / 1.944, hvy: 0, thr: 1 / H.lift }); S.y = contactH(0, true) + alt / 3.281; };
  if (kind === 'apron' || kind === 'runway' || !kind) {
    const st = kind === 'runway' ? [90, 0] : acSpec().start, p = W.rw(st[0], st[1]);
    Object.assign(S, { x: p.x, z: p.z, psi: kind === 'runway' ? RWH : (RWH + Math.PI / 2) % (Math.PI * 2), thr: 0 }); S.y = contactH(0, true);
    const plc = kind === 'runway' ? 'Runway 05' : 'Helipad'; toast(isTouch ? plc + ' · hold UP to lift off · the round stick flies it' : plc + ' · W raises the collective to lift off · arrows tilt · Q / E turn', 6);
  } else if (kind === 'landing') {
    air(W.rw(-1500, 0), RWH, 600, 70); toast('Approach to Aden Adde · slow down, then lower the collective to land on the runway or a helipad', 6);
  } else if (kind === 'city') {
    air(W.toXZ(2.0560, 45.3700), 232 * D2R, 900, 90); toast('Helicopter over Mogadishu · 900 ft', 5);
  } else if (kind && kind.ap) {
    const a = kind.ap; Object.assign(S, { x: a.x, z: a.z, psi: a.hdg, thr: 0 }); S.y = contactH(0, true); toast(kind.name + ' · lift off when ready', 5);
  }
  ap.on = ap.athr = false; called.clear(); pa.dep = pa.arr = false; repShown = true; repArmed = null;
  locCur = null; locCand = null; locT = 0;
  camS.heading = S.psi; lastTouchSeen = null; wasGround = S.onGround; arrivedShown = false;
  paused = false; $('pausedBig').hidden = true; $('mcp').hidden = true; $('hud').classList.remove('mcpOpen');
  $('endPanel').hidden = true; $('ctrlPanel').hidden = true; $('repPanel').hidden = true;
  if (plane) updatePlane(0);
  prefill();
}

// rolling slowly on the ground with the throttle closed: the stick drives the aircraft like a car
const taxiing = () => S.onGround && !S.crashed && S.thr < .12 && Math.abs(S.V) < 15;
function readInput(dt) {
  let tp = 0, tr = 0;
  if (keys.has('ArrowDown')) tp += 1; if (keys.has('ArrowUp')) tp -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) tr -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) tr += 1;
  let drive = -tp;
  if (stick.active) { tp = SET.inv ? stick.y : -stick.y; tr = stick.x; drive = -stick.y; }
  if (HELI() && stick.active) tp = stick.y;
  if (padPitch) { if (HELI()) { if (tcMode === 'arrows' && padArrow) tp = -padPitch; drive = padArrow ? padPitch : 0; } else { tp = padPitch; drive = padPitch; } }
  if (HELI()) { if (!padArrow && padPitch) S.lift = padPitch; else if (S.lift) S.lift = S.onGround ? null : 0; if (keys.has('KeyW') || keys.has('KeyS') || ap.on) S.lift = null; }
  if (padRoll) tr = padRoll;
  if (lvlT > 0) { lvlT -= dt; if (stick.active || padRoll || S.onGround) lvlT = 0; else { tr = clamp(-S.phi * 3, -1, 1); S.gRef = 0; } }
  if (vcT) { if (stick.active || padPitch || padRoll || walk) vcT = null; else { vcT.t -= dt; tr = vcT.tr || (S.onGround ? 0 : clamp(-S.phi * 3, -1, 1)); if (HELI() && !S.onGround) { tp = 0; S.lift = vcT.up || 0; } else tp = -(vcT.up || 0); drive = vcT.dr || 0; if (vcT.hdg !== undefined && !S.onGround) { const e = wrapPi(vcT.hdg - S.psi); tr = clamp(e * 1.7, -.75, .75); if (vcT.up && altNow() > 900) vcT.up = 0; if (Math.abs(e) < .04) { vcT = null; lvlT = 4; S.gRef = 0; } } if (vcT && vcT.alt !== undefined && Math.abs(altNow() - vcT.alt) < 60) { S.gRef = 0; lvlT = 3; vcT = null; } if (vcT && vcT.t <= 0) { if (!S.onGround) { lvlT = 3; if (HELI()) S.lift = 0; } vcT = null; } } }
  const k = Math.min(1, dt * 7);
  inp.pitch += (tp - inp.pitch) * k; inp.roll += (tr - inp.roll) * k; S.easy = SET.easy !== false && !ap.on; S.taxi = 0;
  if (walk || (J && (J.busy() || J.auto))) { inp.pitch = 0; inp.roll = 0; inp.yaw = 0; return; }
  if (keys.has('KeyW')) S.thr = Math.min(1, S.thr + dt * 0.55);
  if (keys.has('KeyS')) S.thr = Math.max(0, S.thr - dt * 0.55);
  inp.yaw = padYaw + (keys.has('Period') ? 1 : 0) - (keys.has('Comma') ? 1 : 0) + (HELI() ? (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0) : 0);
  S.brakeHold = keys.has('Space') || touchBrake; S.brkK = 1;
  const rev = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchRev; S.reverse = rev && S.onGround && S.V > 2;
  if (taxiing()) {
    if (rev && S.V < 2) drive = -1; // reverse at a standstill drives backwards
    if (Math.abs(drive) < .18) drive = 0; S.taxi = clamp(drive, -1, 1); S.taxiMax = HELI() ? 5 : acSpec().mil && !HELI() ? 11 : 9;
    if (S.parking && (S.taxi || Math.abs(tr) > .5) && !(tut && tut.wait)) { S.parking = false; toast('Parking brake released · Biriiga waa la furay', 1.4); }
    if ((S.taxi || Math.abs(tr) > .5) && !S.engOn) { S.engOn = true; toast('Engines starting…', 1.6); }
    if (S.taxi) { S.pushback = false; inp.pitch = 0; }
  }
  // autobrake after touchdown
  if (S.onGround && abrkOn) { if (S.thr > .25 || S.V < 12 || touchBrake) abrkOn = false; else { S.brakeHold = true; S.brkK = [0, .3, .55, 1][SET.abrk]; } }
  if (S.bump && S.bump !== bumpT) { bumpT = S.bump; sfx('thud'); toast('Meel xiran · Blocked. Pull the stick down to reverse', 2); }
}
let abrkOn = false, vcT = null;
function levelWings() { if (S.onGround) return toast('LEVEL works in the air', 1.4); if (HELI()) return toggleAP(); apOff(''); lvlT = 6; S.gRef = 0; toast('Leveling · Waan toosinayaa', 1.4); }
function toggleEasy() { SET.easy = SET.easy === false; saveSet(); toast(SET.easy ? 'Easy flying on · the aircraft holds its path' : 'Easy flying off · full manual', 2); }
function cycleAbrk() { SET.abrk = (SET.abrk + 1) % 4; saveSet(); toast('Autobrake ' + ['off', 'low', 'medium', 'maximum'][SET.abrk], 1.4); }
function cycleLights() { lights = lights === null ? tod === 'day' : !lights; toast(lights ? 'Aircraft lights on · Nalalka waa shidan yihiin' : 'Aircraft lights off', 1.4); }
function burner() { S.thr = S.thr > .9 ? .72 : 1; toast(S.thr === 1 ? 'Afterburner' : 'Military power', 1.2); }
const SPAN = { b737: 17, bizjet: 14, vip: 1, b777: 32, a380: 39, atr: 13.4, c130: 20, c17: 25, f16: 4.8, mig: 3.6, mi17: 1.2, uh: 1.1, scout: .9 }, fxV = new THREE.Vector3(); let flT = 0;
function flares() { if (!acSpec().mil) return toast('Flares are fitted to Air Force aircraft', 1.8); if (S.onGround) return toast('Flares can be released in the air', 1.6); if (performance.now() < flT) return; flT = performance.now() + 1600; const n = HELI() ? 8 : 12; for (let i = 0; i < n; i++) setTimeout(() => { const s = i % 2 ? 1 : -1; plane.localToWorld(fxV.set(s * (HELI() ? 1.3 : 2), -1, 5)); const o = fxV.clone(), v = plane.localToWorld(new THREE.Vector3(s * (12 + Math.random() * 8), -7 + Math.random() * 5, 5 - 8 - Math.random() * 6)).sub(o), f = S.V * .75; fx.add(o.x, o.y, o.z, v.x + Math.sin(S.psi) * f, v.y, v.z - Math.cos(S.psi) * f, 3.6 + Math.random(), 9, true, '#ff9a3a'); for (let q = 0; q < 5; q++) fx.add(o.x + v.x * q * .05, o.y + v.y * q * .05, o.z + v.z * q * .05, v.x * .3 + Math.sin(S.psi) * f * .3, v.y * .3, v.z * .3 - Math.cos(S.psi) * f * .3, 2.6, 4, false, '#cfd4d8'); sfx('chirp'); }, i * 110); toast('Flares!', .9); }
function toggleSmoke() { smokeOn = !smokeOn; toast(smokeOn ? 'Smoke on · Qiiq buluug iyo caddaan ah' : 'Smoke off', 1.4); }
const smL = [new THREE.Vector3(), new THREE.Vector3()]; let smHas = false;
function fxUpdate(dt) {
  if (!fx) return;
  if (smokeOn && !walk && !S.crashed && !J.busy() && !menuOpen && dt > 0) {
    // puffs are laid along the path flown since the last frame, so the ribbon stays unbroken on slow phones
    const w = SPAN[acType] * .82, gap = Math.max(1.3, Math.abs(S.V) * (Q === 'low' ? .013 : .008)), v = S.V * .05; let adv = false;
    for (let k = 0; k < 2; k++) { plane.localToWorld(fxV.set(k ? w : -w, 0, 6)); const L = smL[k], D = fxV.distanceTo(L); if (!smHas || D > 400) { L.copy(fxV); adv = true; continue; } const n = Math.min(40, Math.floor(D / gap)); if (!n && (smokeT += dt) < .12) continue; adv = true;
      const m = Math.max(1, n), X = L.x, Y = L.y, Z = L.z; for (let q = 1; q <= m; q++) { const f = q / m; fx.add(X + (fxV.x - X) * f, Y + (fxV.y - Y) * f, Z + (fxV.z - Z) * f, Math.sin(S.psi) * v, .3, -Math.cos(S.psi) * v, 5, Math.max(Q === 'low' ? 4 : 3.2, w * .35), false, k ? '#ffffff' : '#3f9fe8'); } L.copy(fxV); }
    if (adv) { smHas = true; smokeT = 0; }
  } else smHas = false;
  fx.update(dt, renderer.domElement.height, camera.fov, tod === 'night' ? .25 : tod === 'day' ? 1 : .75);
}

// autopilot
const altNow = () => (S.y - GH - GEAR_H) * 3.281 + 29;
function toggleAP() {
  if (HELI()) { if (ap.on) return apOff('Hover hold off'); if (S.onGround) return toast('Hover hold works once airborne', 1.8); ap.on = true; ap.holdY = S.y; toast('Hover hold on · the helicopter stops and holds height', 2.4); speak('Hover hold'); return; }
  if (ap.on) return apOff('Autopilot off');
  if (S.onGround || altNow() < 400) return toast('Autopilot engages above 400 ft', 1.8);
  ap.on = true; ap.gamI = 0; ap.hdg = Math.round(S.psi * R2D); ap.alt = Math.max(1000, Math.round(altNow() / 100) * 100);
  if (!ap.athr) { ap.athr = true; ap.spd = Math.round(S.V * 1.944 / 5) * 5; }
  $('mcp').hidden = false; $('hud').classList.add('mcpOpen'); toast('Autopilot on', 1.4); speak('Autopilot');
}
function toggleATHR() { if (S.onGround && !ap.athr) return toast('Autothrottle is for flight', 1.6); ap.athr = !ap.athr; if (ap.athr) ap.spd = Math.round(S.V * 1.944 / 5) * 5; toast(ap.athr ? 'Autothrottle on' : 'Autothrottle off', 1.4); }
function apOff(msg) { if (!ap.on) return; ap.on = false; ap.nav = false; toast(msg, 1.8); sfx('apoff'); }
function toggleMCP() { const m = $('mcp'); m.hidden = !m.hidden; $('hud').classList.toggle('mcpOpen', !m.hidden); requestAnimationFrame(setupHud); }

// systems actions
function togglePark() { S.parking = !S.parking; if (S.parking) S.pushback = false; toast(S.parking ? 'Parking brake set' : 'Parking brake released', 1.6); }
function togglePush() {
  if (!S.onGround) return;
  if (S.pushback) { S.pushback = false; S.V = 0; toast('Pushback complete', 1.6); return; }
  if (Math.abs(S.V) > 2) return toast('Stop the aircraft before pushback', 2);
  S.parking = false;
  S.pushback = true; S.thr = 0; toast('Pushing back · steer with ← → · press Y to stop', 2.4);
}
function toggleGear() {
  if (S.onGround && S.gearDown) return toast('Gear can\'t be raised on the ground', 1.8);
  S.gearDown = !S.gearDown; sfx('gear');
}
function toggleSpl() { S.spoiler = !S.spoiler; }
function flaps(d) { S.flapIdx = clamp(S.flapIdx + d, 0, FLAPS.length - 1); sfx('click'); }
function trim(d) { S.trim = clamp(+(S.trim + d).toFixed(2), -2, 12); }
function toggleEng() { S.engOn = !S.engOn; toast(S.engOn ? 'Engines starting…' : 'Engines shut down', 1.8); }
function toggleBld() { if (cityMesh) { cityMesh.visible = !cityMesh.visible; cityLife.group.visible = cityMesh.visible; towns.mesh.visible = cityMesh.visible; globe.show(cityMesh.visible); toast(cityMesh.visible ? '3D buildings on' : '3D buildings off', 1.4); } }
function setTod(m) { tod = m; applyEnv(); }
function cycleWx() { setWeather({ clear: 'cloudy', cloudy: 'rain', rain: 'storm', storm: 'fog', fog: 'dust', dust: 'clear' }[wx] || 'clear'); toast((WEATHER[wx] || {}).name + ' weather', 1.4); }
// lightning & thunder (storm)
// one soft flash that fades out, never a flicker: rapid flashing can harm people with photosensitive epilepsy
const FLASH = 1.1, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let boltT = 5, flash = 0, bolt = null;
function stormUpdate(dt) {
  const Wp = WEATHER[wx] || {};
  if (flash > 0) { flash -= dt; const e = FLASH - flash, k = flash > 0 ? (e < .08 ? e / .08 : Math.exp((.08 - e) * 4.2)) : 0; hemi.intensity = baseLight.hemi + k * (CALM ? .7 : 1.5); if (bolt) { bolt.visible = e < .34; bolt.material.opacity = .95 * Math.max(0, 1 - e / .34); } if (flash <= 0) hemi.intensity = baseLight.hemi; }
  if (!Wp.lightning) { if (bolt) bolt.visible = false; return; }
  boltT -= dt; if (boltT > 0) return;
  boltT = 4 + Math.random() * 9; flash = FLASH;
  if (!bolt) { bolt = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#eef4ff', fog: false, transparent: true, opacity: 0.95 })); bolt.frustumCulled = false; scene.add(bolt); }
  const a = camS.heading + (Math.random() - 0.5) * 1.6, d = 1800 + Math.random() * 4500, bx = camera.position.x + Math.sin(a) * d, bz = camera.position.z - Math.cos(a) * d;
  const pts = []; let x = bx, z = bz; for (let y = 1600; y > 0; y -= 120) { pts.push(new THREE.Vector3(x, y, z)); x += (Math.random() - 0.5) * 140; z += (Math.random() - 0.5) * 140; } pts.push(new THREE.Vector3(x, 0, z));
  bolt.geometry.setFromPoints(pts); bolt.visible = true;
  setTimeout(() => sfx('thunder', Math.max(0.3, 1 - d / 7000)), d / 340 * 1000 * 0.5);
}
function setWeather(w, quiet) {
  wx = WEATHER[w] ? w : 'clear'; if (!quiet) { SET.weather = wx; saveSet(); } const P_ = WEATHER[wx];
  windKt = P_.wind; windFrom = (40 + Math.random() * 40 + (wx === 'dust' ? 180 : 0)) % 360; applyEnv();
  document.querySelectorAll('#wxSeg button').forEach(b => b.classList.toggle('on', b.dataset.wx === wx));
  if (!quiet) toast('Weather: ' + P_.name + ' · wind ' + String(Math.round(windFrom)).padStart(3, '0') + '° at ' + windKt + ' kt', 2.5);
}
function applyEnv() {
  const m = tod;
  $('icTod').innerHTML = TOD_IC[m]; $('todT').textContent = { day: 'Day', dawn: 'Dawn', sunset: 'Sunset', night: 'Night' }[m]; $('bTod').classList.toggle('on', m !== 'day');
  tod = m; document.querySelectorAll('#todSeg button, #todSeg2 button').forEach(b => b.classList.toggle('on', b.dataset.tod === m));
  const T = {
    dawn: { zen: [0.22, 0.32, 0.6], hor: [0.99, 0.74, 0.58], sunC: [1, 0.72, 0.45], sun: [0.9, 0.08, 0.42], fog: '#e6b9a2', hemi: ['#f5d2c0', '#6d5f52', 1.1], dir: ['#ffc08a', 2.5], stars: 0, lights: true, cabin: 0.5, far: 34000 },
    day: { zen: [0.10, 0.36, 0.74], hor: [0.74, 0.86, 0.96], sunC: [1, 0.93, 0.80], sun: [-0.52, 0.66, 0.40], fog: '#c3d7e8', hemi: ['#c8dcff', '#a8916c', 1.35], dir: ['#ffeed2', 3.5], stars: 0, lights: false, cabin: 0, far: 38000 },
    sunset: { zen: [0.20, 0.30, 0.58], hor: [0.98, 0.64, 0.42], sunC: [1, 0.62, 0.32], sun: [-0.92, 0.07, 0.3], fog: '#d9a98a', hemi: ['#f2c7a6', '#6d5a48', 1.0], dir: ['#ffb27a', 2.5], stars: 0, lights: true, cabin: 0.6, far: 36000 },
    night: { zen: [0.012, 0.025, 0.07], hor: [0.06, 0.09, 0.17], sunC: [0.6, 0.65, 0.8], sun: [0.4, 0.55, -0.6], fog: '#0b1424', hemi: ['#6f88b8', '#1a1a22', 0.55], dir: ['#9fb4ff', 0.6], stars: 0.9, lights: true, cabin: 1, far: 30000 },
  }[m];
  const u = skyMat.uniforms; u.zen.value.setRGB(...T.zen, THREE.SRGBColorSpace); u.hor.value.setRGB(...T.hor, THREE.SRGBColorSpace); u.sunCol.value.setRGB(...T.sunC, THREE.SRGBColorSpace); u.stars.value = T.stars;
  if (globe) globe.night({ day: 0, dawn: .25, sunset: .35, night: 1 }[m], { day: 1, dawn: .7, sunset: .6, night: .03 }[m]);
  if (cityMesh) W.roadNight({ day: 0, dawn: .25, sunset: .3, night: 1 }[m]);
  W.BUILD_NIGHT.value = { day: 0, dawn: 0.35, sunset: 0.45, night: 1 }[m];
  u.sun.value.set(...T.sun).normalize(); sun.position.copy(u.sun.value).multiplyScalar(1000);
  TERM.sunDir.copy(u.sun.value); TERM.sunK.value = m === 'night' ? 0 : m === 'day' ? 1 : .8; scene.fog.color.set(T.fog); scene.fog.far = T.far; fogBase = T.far; hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2];
  sun.color.set(T.dir[0]); sun.intensity = T.dir[1];
  nightLights.forEach(l => { l.userData.on = l.visible = T.lights; l.material.opacity = (l.userData.k || 1) * (m === 'night' ? 1 : .5); });
  scene.traverse(o => { if (o.userData && o.userData.P) o.userData.P.fusMat.emissiveIntensity = T.cabin; });
  // weather on top of time of day
  const Wp = WEATHER[wx] || WEATHER.clear, grey = new THREE.Color(m === 'night' ? '#12161d' : Wp.lightning ? '#5b636d' : '#8d97a2'), dust = new THREE.Color(m === 'night' ? '#2a2216' : '#c9a774');
  const mist = new THREE.Color(m === 'night' ? '#1a2029' : '#d4dade');
  const mixC = c => { const k = new THREE.Color(c); if (Wp.grey) k.lerp(grey, Wp.grey); if (Wp.dust) k.lerp(dust, 0.75); if (Wp.mist) k.lerp(mist, 0.8); return k; };
  scene.fog.color.copy(mixC(T.fog)); fogBase = T.far * Wp.fogMul;
  u.zen.value.lerp(new THREE.Color(Wp.dust ? '#c9a774' : '#7d8894'), Math.max(Wp.grey * (Wp.rain ? 1.25 : 0.8), Wp.dust * 0.7) * (m === 'night' ? 0.2 : 1)); u.hor.value.copy(scene.fog.color);
  if (Wp.rain || Wp.grey > 0.3) u.sunCol.value.multiplyScalar(Wp.rain ? 0.05 : 0.5);
  hemi.intensity *= Wp.light; sun.intensity *= Wp.rain ? 0.3 : Wp.light;
  if (clouds) clouds.setCoverage(SET.clouds ? Wp.clouds : 0, m === 'night' ? '#4a5262' : Wp.rain ? '#a3abb5' : m === 'sunset' ? '#ffd8c0' : '#ffffff');
  if (rain) rain.set(Wp.rain, Wp.heavy);
  setTerminalEnv(m, Wp); W.SKYC.value.copy(u.hor.value).lerp(u.zen.value, 0.35); envDirty = true;
  baseLight = { hemi: hemi.intensity, sun: sun.intensity };
  const wb = $('icWx'); if (wb) { wb.innerHTML = WX_IC[wx] || WX_IC.clear; $('wxT').textContent = Wp.name; $('bWx').classList.toggle('on', wx !== 'clear'); }
  turb = Wp.turb;
}
let turb = 0, baseLight = { hemi: 1, sun: 1 };
const WX_IC = {"clear": "<circle cx=\"9\" cy=\"9\" r=\"3.5\"/><path d=\"M9 2v1.5M2 9h1.5M4 4l1 1M14 4l-1 1M8 20h9a3.5 3.5 0 0 0 .4-7 4.8 4.8 0 0 0-9.2 1.2A2.9 2.9 0 0 0 8 20z\"/>", "cloudy": "<path d=\"M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.4 3.4 0 0 0 7 18z\"/>", "rain": "<path d=\"M7 14h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.4 3.4 0 0 0 7 14z\"/><path d=\"M8 17l-1 3M12 17l-1 3M16 17l-1 3\"/>", "storm": "<path d=\"M7 14h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.4 3.4 0 0 0 7 14z\"/><path d=\"M12.5 14 10 18h3l-2 4\"/>", "fog": "<path d=\"M4 9h16M3 13h18M5 17h14M7 5h10\"/>", "dust": "<path d=\"M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8\"/>"};
const TOD_IC = {
  dawn: '<path d="M3 18h18M6 14a6 6 0 0 1 12 0M12 4v3M9.5 6.5 12 4l2.5 2.5"/>',
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  sunset: '<path d="M3 18h18M6 14a6 6 0 0 1 12 0M12 4v3M4.5 8.5l2 2M19.5 8.5l-2 2"/>',
  night: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
};
// phones: full screen and locked sideways from the first tap in the menu
function goFull(on = true) { if (!window.JB || JB.side) return; JB.full(on).catch(() => {}); }
if (isTouch) document.addEventListener('click', () => { if (SET.full !== false) goFull(); }, { once: true });
function togglePause() { if (S.crashed) return; paused = !paused; $('pausedBig').hidden = !paused; setIcon(); }
function toggleSound() { muted = !muted; startAudio(); setIcon(); }
function toggleSeat() { seatUp = !seatUp; if (camMode !== 'cockpit') setCam('cockpit'); toast(seatUp ? 'Seat raised' : 'Seat lowered', 1.2); }
function setIcon() {
  $('icPause').innerHTML = paused ? '<path d="M7 5l12 7-12 7z"/>' : '<path d="M8 5v14M16 5v14"/>';
  $('sndWave').style.display = muted ? 'none' : ''; $('sndX').style.display = muted ? '' : 'none';
}

// buttons
const tap = (id, f) => $(id).addEventListener('click', e => { startAudio(); f(e); e.currentTarget.blur(); });
tap('bMap', toggleMap); tap('bCam', () => setCam(camMode === 'cockpit' ? 'chase' : 'cockpit')); tap('bView', cycleCam);
tap('bTod', () => setTod({ dawn: 'day', day: 'sunset', sunset: 'night', night: 'dawn' }[tod]));
tap('bWx', cycleWx);
tap('bCtl', () => { $('ctrlPanel').hidden = false; }); tap('bAP', toggleMCP); tap('mAP', toggleAP); tap('mATHR', toggleATHR);
tap('mNAV', () => { if (!course) return toast('Set a course on the map first', 1.8); ap.nav = !ap.nav; });
document.querySelectorAll('#mcp .mv button').forEach(b => holdRepeat2(b, () => { const k = b.dataset.k, d = +b.dataset.d; if (k === 'hdg') { ap.nav = false; ap.hdg = (ap.hdg + d + 360) % 360; } else if (k === 'alt') ap.alt = clamp(ap.alt + d, 1000, 39000); else ap.spd = clamp(ap.spd + d, 130, 340); }));
document.querySelectorAll('#todSeg button').forEach(b => b.addEventListener('click', () => setTod(b.dataset.tod)));
document.querySelectorAll('#wxSeg button').forEach(b => b.addEventListener('click', () => setWeather(b.dataset.wx)));
document.querySelectorAll('#voiceSeg button').forEach(b => b.addEventListener('click', () => { voiceOn = b.dataset.v === '1'; document.querySelectorAll('#voiceSeg button').forEach(x => x.classList.toggle('on', x === b)); }));
$('repOk').addEventListener('click', () => { $('repPanel').hidden = true; }); tap('bPause', togglePause); tap('bSnd', toggleSound);
tap('sEng', toggleEng); tap('sTroop', troopAction); tap('sExit', leaveSeat); tap('wBoard', board); tap('sPush', togglePush); tap('sPark', togglePark); tap('sGear', toggleGear); tap('sSpl', toggleSpl);
tap('bSwap', openQuick); tap('sLvl', levelWings); tap('sEasy', toggleEasy); tap('sAbrk', cycleAbrk); tap('sLite', cycleLights); tap('sFlare', flares); tap('sSmoke', toggleSmoke); tap('rngGo', () => goRange()); tap('sAB', burner);
document.querySelectorAll('#thrTrack .det').forEach((d, i) => d.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (ap.athr) ap.athr = false; S.thr = [1, .8, 0][i]; startAudio(); }));
tap('sFlapUp', () => flaps(-1)); tap('sFlapDn', () => flaps(1)); tap('sSeat', toggleSeat);
function holdRepeat2(el, f) { let t; el.addEventListener('pointerdown', e => { e.preventDefault(); f(); t = setInterval(f, 140); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => clearInterval(t)); }
const holdRepeat = (id, f) => { let t; const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); f(); t = setInterval(f, 120); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => clearInterval(t)); };
holdRepeat('sTrimUp', () => trim(0.25)); holdRepeat('sTrimDn', () => trim(-0.25));
const hold = (id, set) => { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); startAudio(); set(true); el.setPointerCapture(e.pointerId); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => set(false)); };
hold('sBrk', v => { touchBrake = v; });
for (const [id, f] of [['aBomb', () => strike.bomb()], ['aMsl', () => strike.missile()]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); startAudio(); f(); });
hold('aGun', v => strike.trigger(v));
const padHold = (id, k, val) => hold(id, v => { if (k === 'p') { padPitch = v ? val : 0; padArrow = v; } else padRoll = v ? val : 0; $(id).classList.toggle('on', v); if (v) apOff('Autopilot disconnected'); });
hold('rudL', v => { padYaw = v ? -1 : 0; $('rudL').classList.toggle('on', v); }); hold('rudR', v => { padYaw = v ? 1 : 0; $('rudR').classList.toggle('on', v); });
padHold('aUp', 'p', 1); padHold('aDn', 'p', -1); padHold('aLeft', 'r', -1); padHold('aRight', 'r', 1);
function setTC(m) {
  if (!['joy', 'yoke', 'arrows'].includes(m)) m = 'joy'; tcMode = m; try { localStorage.setItem('jubbaTC2', m); } catch (e) {}
  document.body.classList.remove('tc-joy', 'tc-yoke', 'tc-arrows'); document.body.classList.add('tc-' + m);
  document.querySelectorAll('#tcSeg button').forEach(b => b.classList.toggle('on', b.dataset.tc === m));
}
document.querySelectorAll('#tcSeg button').forEach(b => b.addEventListener('click', () => setTC(b.dataset.tc)));
{ let m = 'joy'; try { m = localStorage.getItem('jubbaTC2') || 'joy'; } catch (e) {} setTC(m); }
// driving pads: one steering pad (slide the thumb from side to side), gas, brake and reverse
const carP = { gas: false, brk: false, rev: false, st: 0 };
for (const [id, k] of [['cGas', 'gas'], ['cBrk', 'brk'], ['cRev', 'rev']]) hold(id, v => { carP[k] = v; $(id).classList.toggle('on', v); });
{ const el = $('carL'), set = d => { carP.st = d; $('cL').classList.toggle('on', d < 0); $('cR').classList.toggle('on', d > 0); }, at = e => { const r = el.getBoundingClientRect(); set(e.clientX < r.left + r.width / 2 ? -1 : 1); }; el.addEventListener('pointerdown', e => { e.preventDefault(); startAudio(); el.setPointerCapture(e.pointerId); at(e); }); el.addEventListener('pointermove', e => { if (el.hasPointerCapture(e.pointerId)) at(e); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => set(0)); }
hold('bUp', v => { padPitch = v ? 1 : 0; $('bUp').classList.toggle('on', v); if (v) apOff('Autopilot disconnected'); });
hold('bDn', v => { padPitch = v ? -1 : 0; $('bDn').classList.toggle('on', v); if (v) apOff('Autopilot disconnected'); }); hold('sRev', v => { touchRev = v; });
for (const [id, f] of [['oPlan', () => openPlanner()], ['oTutT', () => startTutorial('takeoff')], ['oTutL', () => startTutorial('landing')], ['oLog', () => openLog()]]) { const el = document.getElementById(id); if (el) el.addEventListener('click', () => { startAudio(); f(); }); }
document.querySelectorAll('[data-start]').forEach(b => b.addEventListener('click', () => { startAudio(); again(b.dataset.start); }));
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closePanels));
function closePanels() { for (const id of ['ctrlPanel', 'navPanel', 'planPanel', 'logPanel', 'atcPanel', 'setPanel', 'swapPanel', 'quickPanel']) $(id).hidden = true; atlasCls(); }
$('crsJ').addEventListener('click', () => { startAudio(); jumpNear(); });
$('crsX').addEventListener('click', () => setCourse(null));

// throttle slider
{
  const tr = $('thrTrack'); let id = null;
  const set = e => { if (ap.athr) { ap.athr = false; toast('Autothrottle off', 1.4); } const r = tr.getBoundingClientRect(); S.thr = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); S.lift = null; };
  tr.addEventListener('pointerdown', e => { id = e.pointerId; tr.setPointerCapture(id); set(e); startAudio(); });
  tr.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); });
  tr.addEventListener('pointerup', () => { id = null; }); tr.addEventListener('pointercancel', () => { id = null; });
}
// round stick (walking, driving, taxi and flying) and the yoke
{
  const el = $('stick'), kn = $('knob'), th = $('thumb'); let id = null; const ring = () => document.body.classList.contains('walking') || tcMode === 'joy';
  const set = e => { const r = el.getBoundingClientRect(), round = ring(), R = round ? Math.min(r.width, r.height) * .36 : 0; let x = (e.clientX - r.left - r.width / 2) / (R || r.width * 0.36), y = (e.clientY - r.top - r.height / 2) / (R || r.height * 0.36);
    if (round) { const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } th.style.transform = `translate(${x * R}px,${y * R}px)`; const q = Math.min(1, m); if (q < .12) x = y = 0; } else { x = clamp(x, -1, 1); y = clamp(y, -1, 1); kn.style.transform = `translateY(${y * 16}px) rotate(${x * 42}deg)`; } stick.x = x; stick.y = y; };
  el.addEventListener('pointerdown', e => { if (!ring() && tcMode === 'arrows' || e.target.closest('#arrows button')) return; e.preventDefault(); id = e.pointerId; el.setPointerCapture(id); stick.active = true; el.classList.add('on'); set(e); startAudio(); if (!walk && !J.busy()) apOff('Autopilot disconnected'); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; stick.active = false; stick.x = stick.y = 0; el.classList.remove('on'); kn.style.transform = th.style.transform = ''; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
}

// ---------------- camera ----------------
const camS = { yaw: 0, pitch: 0.17, dist: 64, heading: 0, lookYaw: 0, lookPitch: 0, towerZoom: 1 };
const CAMS = ['chase', 'cockpit', 'tower', 'wing'];
function setCam(m) { camMode = m; $('bCamT').textContent = m === 'cockpit' ? 'Outside' : 'Cockpit'; $('bCam').classList.toggle('on', m === 'cockpit'); $('sSeat').hidden = m !== 'cockpit'; if (m !== 'cockpit') resetView(true); }
function cycleCam() { setCam(CAMS[(CAMS.indexOf(camMode) + 1) % CAMS.length]); toast({ chase: 'Chase camera', cockpit: 'Cockpit', tower: 'Tower view', wing: 'Wing view' }[camMode], 1.2); }
function resetView(keepDist) { camS.yaw = 0; camS.pitch = 0.17; camS.lookYaw = 0; camS.lookPitch = 0; if (!keepDist) camS.dist = camDist(); camS.towerZoom = 1; }
{
  const ptrs = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { startAudio(); canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 2) {
      p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoom(pinch / d); pinch = d; return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (camMode === 'cockpit') { camS.lookYaw = clamp(camS.lookYaw - dx * 0.005, -2.6, 2.6); camS.lookPitch = clamp(camS.lookPitch - dy * 0.004, -0.9, 0.9); }
    else { camS.yaw -= dx * 0.006; camS.pitch = clamp(camS.pitch + dy * 0.004, -0.15, 1.45); }
  });
  const up = e => { ptrs.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
}
function zoom(f) { if (camMode === 'tower') camS.towerZoom = clamp(camS.towerZoom / f, 0.3, 6); else if (camMode === 'cockpit') camera.fov = clamp(camera.fov * f, 30, 80); else camS.dist = clamp(camS.dist * f, 22, 600); }

const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
function updateCamera(dt) {
  const ck = camMode === 'cockpit';
  P.cockpit.visible = ck;
  document.body.classList.toggle('ownhud', ck && (acType === 'f16' || acType === 'mig' || acType === 'c17'));
  if (P.tub) P.tub.visible = !ck; if (P.hide) for (const o of P.hide) o.visible = !ck;
  const near = Q === 'low' ? (ck ? 0.2 : 1.0) : (ck ? 0.05 : 0.5); camera.near = near;
  camera.far = Q === 'low' ? Math.min(450000, 70000 + Math.max(0, S.y) * 40) : 3000000;
  if (ck) {
    enrichCockpit(P, Q); P.cockpit.userData.update(dt, ap, S);
    tmpV.copy(P.eye); tmpV.y += seatUp ? 0.2 : 0; plane.localToWorld(camera.position.copy(tmpV));
    tmpE.set(camS.lookPitch - 0.17, camS.lookYaw, 0, 'YXZ'); tmpQ.setFromEuler(tmpE);
    camera.quaternion.copy(plane.quaternion).multiply(tmpQ);
    if (camera.fov > 85 || camera.fov < 30 || camera.fov === 55 || camera.fov === 74) camera.fov = camera.aspect < 1 ? 80 : 70;
  } else if (camMode === 'tower') {
    camera.position.set(apt.tower.x, 46, apt.tower.z);
    const d = camera.position.distanceTo(plane.position);
    camera.fov = clamp(2 * Math.atan(42 / camS.towerZoom / d) * R2D, 2, 65);
    camera.lookAt(plane.position);
  } else if (camMode === 'wing') {
    tmpV.set(-12, 2.2, 12); plane.localToWorld(camera.position.copy(tmpV));
    tmpV.set(-2, 0, -30); plane.localToWorld(tmpV); camera.up.set(0, 1, 0).applyQuaternion(plane.quaternion); camera.lookAt(tmpV); camera.fov = 60;
  } else {
    camera.up.set(0, 1, 0); camera.fov = camera.aspect < 1 ? 74 : 55;
    camS.heading += wrapPi(S.psi - camS.heading) * Math.min(1, dt * 2.2);
    const yaw = camS.heading + Math.PI + camS.yaw, el = camS.pitch - (S.onGround ? 0 : S.gam * 0.6), d = camS.dist;
    const tx = plane.position.x, ty = plane.position.y + 2.5, tz = plane.position.z;
    camera.position.set(tx + Math.sin(yaw) * Math.cos(el) * d, ty + Math.sin(el) * d, tz - Math.cos(yaw) * Math.cos(el) * d);
    if (camera.position.y < 1.6) camera.position.y = 1.6;
    camera.lookAt(tx + Math.sin(S.psi) * 6, ty, tz - Math.cos(S.psi) * 6);
  }
  if (camMode !== 'wing') camera.up.set(0, 1, 0);
  if (strike && strike.st.shake > .01 && !CALM && !paused) { const a = strike.st.shake * (ck ? .05 : .5), t = performance.now() / 1000; camera.position.x += Math.sin(t * 31) * a; camera.position.y += Math.sin(t * 37 + 1) * a; }
  camera.updateProjectionMatrix();
  const sk = skyMat.userData.mesh; sk.position.copy(camera.position); sk.scale.setScalar(camera.far * 0.8);
}

// ---------------- aircraft visuals ----------------
function updatePlane(t) {
  if (P.crew) P.crew.visible = !(camMode === 'cockpit' && !walk && !menuOpen);
  plane.position.set(S.x, S.y, S.z);
  plane.rotation.set(S.th, -S.psi, -S.phi, 'YXZ');
  const gp = S.gearPos;
  for (const g of P.mains) { g.rotation.z = -g.userData.side * (1 - gp) * 1.5; g.visible = gp > 0.02; }
  P.nose.rotation.x = (1 - gp) * 1.55; P.nose.visible = gp > 0.02; P.noseWheel.rotation.y = -S.steer * (S.onGround ? 1 : 0);
  const fd = S.flapDeg * D2R;
  P.flaps.forEach(h => { h.rotation.x = fd * 0.95; h.position.z = Math.min(1, S.flapDeg / 15) * (h.userData.slide === undefined ? 0.45 : h.userData.slide); });
  const sp = S.spPos * (S.onGround ? 0.85 : 0.5);
  P.spoilers.forEach(h => { h.rotation.x = -sp; });
  P.ailerons.forEach(a => { a.h.rotation.x = -inp.roll * 0.3 * a.side; });
  const rpm = S.n1 / 100;
  P.fans.forEach(f => { f.rotation.z -= rpm * 1.2 * (P.propMul || 1); if (f.userData.disc) f.userData.disc.material.opacity = Math.min(0.25, rpm * 0.35); });
  if (P.rotor) { P.rotor.rotation.y -= rpm * 0.42; P.rotor.userData.disc.material.opacity = Math.min(0.28, rpm * rpm * 0.32); }
  if (P.tailRotor) { P.tailRotor.rotation.x += rpm * 0.9; P.tailRotor.userData.disc.material.opacity = Math.min(0.3, rpm * 0.35); }
  if (P.ab) { P.ab.visible = S.engOn && S.thr > 0.85 && !S.crashed; P.ab.scale.set(1, 1, 0.85 + Math.random() * 0.3); }
  const bk = (t % 1.2) < 0.12; P.beacons.forEach(b => { b.visible = bk && S.engOn; });
  const sk = (t % 1.0) < 0.06 && !S.onGround || ((t % 1.0) < 0.06 && Math.abs(S.V) > 30); P.strobes.forEach(b => { b.visible = sk; });
  P.thrLever.position.z = -15.8 - S.thr * 0.12; P.thrLever2.position.z = P.thrLever.position.z;
  for (const yk of P.yokes) { yk.position.z = -15.95 + inp.pitch * 0.07; yk.rotation.z = -inp.roll * 0.6; }
  const h = S.y - GH - (S.gearPos > 0.5 ? GEAR_H : 2.05);
  shadow.visible = h < 400 && (!sun.castShadow || sun.shadow.intensity === 0);
  if (shadow.visible) {
    const sx = S.x + h * 0.55, sz = S.z - h * 0.45;
    shadow.position.set(sx, W.isPaved(sx, sz) ? 0.2 : 0.04, sz); shadow.rotation.y = -S.psi;
    shadow.material.opacity = 0.55 * (1 - h / 400); shadow.scale.setScalar(shadowBase * (1 + h / 600));
  }
  if (P.landLight) { const on = lights === null ? tod !== 'day' && (S.gearDown || S.onGround) : lights; P.landLight.intensity = on ? 6 : 0; P.landGlow.forEach(g => { g.visible = on; }); }
  plane.updateMatrixWorld(true);
}

// ---------------- HUD ----------------
const hc = {};
function setupCanvas(id) { const c = $(id), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); c.width = Math.max(1, r.width * d); c.height = Math.max(1, r.height * d); const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); hc[id] = { c, x, w: r.width, h: r.height }; }
// The instruments are canvases: measure them again whenever they appear or change size (they can be hidden while driving or walking),
// and after the phone takes their memory back, or they stay as blank white or dark shapes.
{ const ro = window.ResizeObserver && new ResizeObserver(L => { for (const e of L) if (e.contentRect.width > 1) setupCanvas(e.target.id); }); for (const id of ['hdgC', 'spdC', 'altC', 'hudC']) { if (ro) ro.observe($(id)); $(id).addEventListener('contextrestored', () => setupCanvas(id)); } }
function setupHud() { ['hdgC', 'spdC', 'altC', 'hudC'].forEach(setupCanvas); }
function drawTape(id, val, step, lab, unit, sub, extra) {
  const { x, w, h } = hc[id]; if (w < 2) return; x.clearRect(0, 0, w, h);
  const ppu = 2.2 / (step / 10) * (h / 250), cy = h / 2;
  x.font = '600 12px Inter, system-ui, sans-serif'; x.textBaseline = 'middle';
  x.strokeStyle = 'rgba(255,255,255,0.6)'; x.fillStyle = '#dbe8f4'; x.lineWidth = 1;
  const v0 = Math.floor((val - cy / ppu) / step) * step;
  for (let v = v0; v < val + cy / ppu + step; v += step) {
    if (v < 0 && id === 'spdC') continue;
    const y = cy - (v - val) * ppu, major = Math.round(v) % lab === 0;
    x.beginPath(); x.moveTo(id === 'spdC' ? w - (major ? 14 : 8) : 0, y); x.lineTo(id === 'spdC' ? w : (major ? 14 : 8), y); x.stroke();
    if (major && y > 22 && y < h - 22) { x.textAlign = id === 'spdC' ? 'right' : 'left'; x.fillText(String(Math.round(v)), id === 'spdC' ? w - 18 : 18, y); }
  }
  if (extra) extra(x, w, h, cy, ppu, val);
  // readout box
  x.fillStyle = 'rgba(5,14,26,0.95)'; x.strokeStyle = '#5cc8f5'; x.lineWidth = 1.5;
  x.beginPath(); x.roundRect(4, cy - 15, w - 8, 30, 7); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.font = '800 17px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(String(Math.round(Math.max(id === 'spdC' ? 0 : -9999, val))), w / 2, cy + 1);
  x.font = '700 10px Inter, system-ui, sans-serif'; x.fillStyle = '#5cc8f5'; x.textAlign = 'center';
  x.fillText(unit, w / 2, 9); x.fillStyle = '#cfe0ef'; x.fillText(sub, w / 2, h - 9);
}
function bug(x, w, y, side) { x.fillStyle = '#ff7ad9'; x.beginPath(); if (side === 'r') { x.moveTo(w - 1, y - 6); x.lineTo(w - 7, y - 6); x.lineTo(w - 10, y); x.lineTo(w - 7, y + 6); x.lineTo(w - 1, y + 6); } else { x.moveTo(1, y - 6); x.lineTo(7, y - 6); x.lineTo(10, y); x.lineTo(7, y + 6); x.lineTo(1, y + 6); } x.closePath(); x.fill(); }
function drawHdg(hdg, crsBrg) {
  const { x, w, h } = hc.hdgC; if (w < 2) return; x.clearRect(0, 0, w, h);
  const ppd = w / 90, cx = w / 2;
  x.strokeStyle = 'rgba(255,255,255,0.55)'; x.fillStyle = '#dbe8f4'; x.font = '600 11px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let d = Math.floor((hdg - 50) / 5) * 5; d <= hdg + 50; d += 5) {
    const xx = cx + (d - hdg) * ppd, dd = ((d % 360) + 360) % 360, maj = dd % 30 === 0;
    x.beginPath(); x.moveTo(xx, h); x.lineTo(xx, h - (maj ? 10 : 5)); x.stroke();
    if (maj) x.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[dd] || String(dd / 10).padStart(2, '0'), xx, h - 18);
  }
  if (ap.on || !$('mcp').hidden) { const dl = ((ap.hdg - hdg + 540) % 360) - 180, xx = cx + clamp(dl, -44, 44) * ppd; x.fillStyle = '#ff7ad9'; x.fillRect(xx - 6, h - 4, 12, 4); x.fillRect(xx - 6, h - 10, 3, 6); x.fillRect(xx + 3, h - 10, 3, 6); }
  if (crsBrg != null) {
    let dlt = ((crsBrg - hdg + 540) % 360) - 180; const xx = cx + clamp(dlt, -44, 44) * ppd;
    x.fillStyle = '#f5b82e'; x.beginPath(); x.moveTo(xx, h - 1); x.lineTo(xx - 7, h - 12); x.lineTo(xx + 7, h - 12); x.closePath(); x.fill();
  }
  x.fillStyle = 'rgba(5,14,26,0.95)'; x.strokeStyle = '#5cc8f5'; x.lineWidth = 1.5;
  x.beginPath(); x.roundRect(cx - 27, 3, 54, 21, 6); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.font = '800 14px Inter, system-ui, sans-serif'; x.fillText(String(Math.round(hdg) % 360).padStart(3, '0') + '°', cx, 14);
}
const sysEl = {};
function setBtn(id, on, txt, warn) { const el = sysEl[id] || (sysEl[id] = $(id)); const k = (on ? 1 : 0) + '|' + txt + '|' + (warn ? 1 : 0); if (el._k === k) return; el._k = k; el.classList.toggle('on', !!on); el.classList.toggle('warn', !!warn); el.lastChild.textContent = txt; }
let flagsK = '';
function updateHud() {
  const kt = Math.max(0, S.V * 1.944 * Math.sqrt(Math.exp(-Math.max(0, S.y) / 8500)));
  const altFt = (S.y - GH - GEAR_H) * 3.281 + 29;
  const vs = S.onGround ? 0 : S.V * Math.sin(S.gam) * 196.85;
  const hdg = (S.psi * R2D + 360) % 360;
  let brg = null, dist = 0;
  if (course) { const dx = course.x - S.x, dz = course.z - S.z; brg = (Math.atan2(dx, -dz) * R2D + 360) % 360; dist = GL.dist(S.x, S.z, course.x, course.z); }
  drawTape('spdC', kt, 10, 20, 'KT', 'GS ' + Math.round(Math.abs(S.V) * 1.944), (x, w, h, cy, ppu, val) => {
    if (S.onGround) { const y = cy - (acSpec().vr - val) * ppu; x.fillStyle = '#5cc8f5'; x.font = '700 10px Inter'; x.textAlign = 'left'; x.fillText('R', 4, y); x.fillRect(12, y - 1, 8, 2); }
    if (ap.athr || !$('mcp').hidden) { const y = cy - (ap.spd - val) * ppu; bug(x, w, clamp(y, 6, h - 6), 'r'); }
    const st = 120 - [0, 4, 8, 12, 16, 18][S.flapIdx] * 1.6, ys = cy - (st - val) * ppu; x.fillStyle = 'rgba(255,77,79,0.85)'; x.fillRect(w - 5, ys, 4, h);
  });
  drawTape('altC', altFt, 100, 500, 'FT', (vs >= 0 ? '↑' : '↓') + Math.abs(Math.round(vs / 10) * 10) + ' fpm', (x, w, h, cy, ppu, val) => {
    const y = cy - (29 - val) * ppu; if (y < h) { x.fillStyle = 'rgba(205,170,110,0.35)'; x.fillRect(0, y, w, h - y); }
    if (ap.on || !$('mcp').hidden) { const yb = cy - (ap.alt - val) * ppu; bug(x, w, clamp(yb, 6, h - 6), 'l'); }
  });
  drawHdg(hdg, brg); drawHudOverlay(); drawPanel();
  // throttle
  $('thrKnob').classList.toggle('ath', ap.athr);
  setBtn('mAP', ap.on, 'AP'); setBtn('mATHR', ap.athr, 'A/THR'); setBtn('mNAV', ap.nav, 'NAV');
  $('vSPD').textContent = ap.spd; $('vHDG').textContent = String(ap.hdg).padStart(3, '0'); $('vALT').textContent = ap.alt;
  $('bAP').classList.toggle('on', ap.on || !$('mcp').hidden);
  $('thrFill').style.height = (S.thr * 100) + '%'; $('thrKnob').style.bottom = (S.thr * 100) + '%';
  $('thrVal').textContent = (S.reverse ? 'REV ' : '') + Math.round(S.thr * 100) + '%';
  $('n1').textContent = (HELI() ? 'NR ' : 'N1 ') + Math.round(S.n1) + '%';
  // systems
  setBtn('sEng', S.engOn, S.engOn ? (S.n1 < 20 ? 'Starting' : 'Running') : 'Off', !S.engOn);
  setBtn('sPush', S.pushback, S.pushback ? 'Pushing' : 'Off');
  setBtn('sPark', S.parking, S.parking ? 'Set' : 'Released', S.parking && S.thr > 0.25);
  setBtn('sGear', S.gearDown && S.gearPos > 0.99, S.gearPos > 0.99 ? 'Down' : S.gearPos < 0.01 ? 'Up' : 'Moving', !S.onGround && !S.gearDown && altFt < 1000 && vs < -200);
  setBtn('sSpl', S.spoiler, S.spoiler ? 'Deployed' : 'Stowed');
  setBtn('sRev', S.reverse, 'Reverse'); setBtn('sBrk', S.brakeHold, 'Brake');
  $('sFlapV').textContent = FLAPS[S.flapIdx] + (Math.abs(S.flapDeg - FLAPS[S.flapIdx]) > 0.2 ? '…' : '');
  $('sTrimV').textContent = (S.trim >= 0 ? '+' : '') + S.trim.toFixed(1);
  { const tx = taxiing() && !walk, b = document.body; if (b._tx !== tx || b._tt !== acType) { b._tx = tx; b._tt = acType; b.classList.toggle('taxi', tx); const hv = HELI(); $('bUp').lastChild.textContent = tx && !hv ? 'HORE' : 'UP'; $('bDn').lastChild.textContent = tx && !hv ? 'GADAAL' : 'DOWN'; } }
  setBtn('sEasy', SET.easy !== false, SET.easy !== false ? 'On' : 'Off'); setBtn('sAbrk', abrkOn, ['Off', 'Low', 'Med', 'Max'][SET.abrk]); setBtn('sLite', lights === null ? tod !== 'day' : lights, lights === null ? 'Auto' : lights ? 'On' : 'Off'); setBtn('sSmoke', smokeOn, smokeOn ? 'On' : 'Off'); setBtn('sLvl', lvlT > 0, 'Toosi'); setBtn('sAB', S.thr > .85 && S.engOn, S.thr > .85 ? 'On' : 'Off');
  setBtn('sSeat', seatUp, seatUp ? 'Lower' : 'Raise');
  // flags
  const f = [];
  if (S.stall) f.push(['r', 'STALL']);
  if (ap.on) f.push(['g', 'AP' + (ap.nav ? ' NAV' : '')]); if (ap.athr) f.push(['g', 'A/THR']);
  if (!S.onGround && !S.gearDown && altFt < 900 && vs < -300) f.push(['r', 'GEAR']);
  if (S.tailstrike && S.onGround) f.push(['r', 'TAIL STRIKE']);
  if (!HELI() && kt > (specOf(acType).maxKt || 340) + 10) f.push(['r', 'OVERSPEED']);
  if (!S.engOn) f.push(['a', 'ENGINES OFF']);
  if (S.parking && S.thr > 0.25) f.push(['a', 'PARKING BRAKE']);
  if (S.flapIdx > 0 && kt > 250 - S.flapIdx * 15) f.push(['a', 'FLAP SPEED']);
  if (S.pushback) f.push(['s', 'PUSHBACK']); if (S.taxiOn && S.V < -.2) f.push(['a', 'REVERSE · GADAAL']); else if (S.taxiOn && S.V > .2) f.push(['s', 'TAXI']);
  if (S.reverse) f.push(['s', 'REVERSE']);
  if (S.spoiler) f.push(['s', 'SPOILERS']);
  if (S.brakeHold) f.push(['g', 'BRAKES']);
  const fk = f.map(a => a.join(':')).join(','); if (fk !== flagsK) { flagsK = fk; $('flags').innerHTML = f.map(([c, t]) => `<span class="${c}">${t}</span>`).join(''); }
  // status + location
  $('status').textContent = statusText(kt, altFt, hdg);
  $('city').textContent = strike && strike.st.near && strike.st.dist < 4200 && !walk && !J.car ? both(strike.st.near.so, strike.st.near.name) : locationName();
  if (course) {
    $('crsInfo').textContent = `${(dist / 1852).toFixed(1)} nm · ${String(Math.round(brg)).padStart(3, '0')}°`;
    $('crsJ').hidden = !(dist > 90000 && !walk && !J.busy());
    if (dist < 500 && !arrivedShown) { arrivedShown = true; toast('Arrived over ' + course.name, 3); }
  }
}
function statusText(kt, altFt, hdg) {
  if (S.crashed) return 'Flight ended';
  if (J && J.car) return 'Driving'; if (J && J.cab) return S.onGround ? 'On board · parked or taxiing' : 'On board · in flight'; if (walk) return 'On foot';
  const { u, v } = W.toUV(S.x, S.z);
  if (S.onGround) {
    if (Math.abs(v) < 26 && u > -70 && u < W.RW.len + 70) {
      const rwy = Math.abs(((hdg - 50 + 540) % 360) - 180) < 90 ? 'Runway 05' : 'Runway 23';
      return kt > 40 ? rwy + ' · ' + (S.lastTouch && S.t - S.lastTouch.t < 60 ? 'rollout' : 'takeoff roll') : rwy;
    }
    if (u > 1290 && u < 1910 && v > 186 && v < 428) return S.pushback ? 'Apron · pushback' : 'Apron';
    if (W.isPaved(S.x, S.z)) return 'Taxiway' + (kt > 2 ? ' · taxiing' : '');
    { const { ap: q, d } = nearestAirport(S.x, S.z); if (d < 9000 && env.isPaved(S.x, S.z)) { const h = q.hdg, a = (S.x - q.x) * Math.cos(h) + (S.z - q.z) * Math.sin(h); if (Math.abs(a) > 40) return 'Taxiway'; const n = Math.round(hdg / 10) || 36, m = Math.round(((h * 57.2958 + 360) % 360) / 10) || 36, r = Math.abs(((n - m + 54) % 36) - 18) < 9 ? m : (m + 17) % 36 + 1; return 'Runway ' + String(r).padStart(2, '0') + (kt > 40 ? ' · ' + (S.lastTouch && S.t - S.lastTouch.t < 60 ? 'rollout' : 'takeoff roll') : ''); } }
    return 'Off pavement';
  }
  const fl = altFt > 5000 ? 'FL' + String(Math.round(altFt / 100)).padStart(3, '0') : Math.round(altFt / 10) * 10 + ' ft';
  if (u < 0 && u > -16000 && Math.abs(v) < 900 && altFt < 4000 && Math.abs(((hdg - 50 + 540) % 360) - 180) < 30) return 'Final · runway 05 · ' + fl;
  return 'Airborne · ' + fl;
}
function locationName() {
  if (Math.abs(S.x) > 40000 || Math.abs(S.z) > 40000) { const c = GL.cityOf(S.x, S.z); if (c) return c.name; }
  { const m = J && (J.car || walk); if (m) return J.place(m.x, m.z) || placeName(m.x, m.z); }
  if (W.inAirport(S.x, S.z)) return 'Aden Adde International';
  if (env.isWater(S.x, S.z)) return Math.abs(S.x) < 40000 && Math.abs(S.z) < 40000 ? 'Indian Ocean' : regName(S.x, S.z);
  for (const t of S2.TOWNS) if (Math.hypot(t.x - S.x, t.z - S.z) < t.r * 1.25 + (t.ap ? 1500 : 0)) return t.name;
  if (Math.hypot(S.x - 4000, S.z + 3000) > 16000) return regName(S.x, S.z);
  let best = null, bd = 2400;
  for (const d of W.DISTRICTS) { const dd = Math.hypot(d.x - S.x, d.z - S.z); if (dd < bd) { bd = dd; best = d.name; } }
  return best || 'Mogadishu';
}
// cockpit head-up display: horizon, pitch ladder, flight path marker
const pv = new THREE.Vector3();
function proj(dx, dy, dz, w, h) { pv.set(camera.position.x + dx, camera.position.y + dy, camera.position.z + dz).project(camera); return pv.z < 1 ? [(pv.x + 1) / 2 * w, (1 - pv.y) / 2 * h] : null; }
function drawHudOverlay() {
  const { x, w, h } = hc.hudC; x.clearRect(0, 0, w, h);
  if (camMode !== 'cockpit' || Math.abs(camS.lookYaw) > 0.5 || S.crashed) return;
  const col = '#6dffa8'; x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.6; x.font = '600 11px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 3;
  const ps = S.psi, fx = Math.sin(ps), fz = -Math.cos(ps), rx = Math.cos(ps), rz = Math.sin(ps), D = 1000;
  for (let e = -20; e <= 25; e += 5) {
    const ce = Math.cos(e * D2R) * D, se = Math.sin(e * D2R) * D, half = e === 0 ? 260 : 70, gap = e === 0 ? 0 : 22;
    const a = proj(fx * ce - rx * half, se, fz * ce - rz * half, w, h), b = proj(fx * ce - rx * gap, se, fz * ce - rz * gap, w, h);
    const c = proj(fx * ce + rx * gap, se, fz * ce + rz * gap, w, h), d = proj(fx * ce + rx * half, se, fz * ce + rz * half, w, h);
    if (!a || !d) continue;
    x.setLineDash(e < 0 ? [6, 5] : []);
    if (e === 0) { x.beginPath(); x.moveTo(...a); x.lineTo(...d); x.stroke(); continue; }
    x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.moveTo(...c); x.lineTo(...d); x.stroke();
    x.fillText(String(Math.abs(e)), a[0] - 14, a[1]); x.fillText(String(Math.abs(e)), d[0] + 14, d[1]);
  }
  x.setLineDash([]);
  if (Math.abs(S.V) > 15) {
    const cg = Math.cos(S.gam), m = proj(fx * cg * D, Math.sin(S.gam) * D, fz * cg * D, w, h);
    if (m) { x.beginPath(); x.arc(m[0], m[1], 7, 0, 7); x.moveTo(m[0] - 7, m[1]); x.lineTo(m[0] - 18, m[1]); x.moveTo(m[0] + 7, m[1]); x.lineTo(m[0] + 18, m[1]); x.moveTo(m[0], m[1] - 7); x.lineTo(m[0], m[1] - 13); x.stroke(); }
  }
  // aircraft reference (boresight)
  const bx = w / 2, by = h / 2 + Math.tan(0.17) * h / 2 / Math.tan(camera.fov * D2R / 2);
  x.beginPath(); x.moveTo(bx - 30, by); x.lineTo(bx - 12, by); x.lineTo(bx - 6, by + 6); x.moveTo(bx + 30, by); x.lineTo(bx + 12, by); x.lineTo(bx + 6, by + 6); x.stroke();
  x.shadowBlur = 0;
}

// location announcements ("Leaving Wadajir. Welcome to Hodan.")
let locCur = null, locCand = null, locT = 0, locClock = 0;
function announce(dt) {
  const nowS = performance.now() / 1000; if (nowS - locClock < 0.4) return; const step = Math.min(1, nowS - locClock); locClock = nowS;
  if (S.crashed || paused) return;
  const n = locationName(); if (J && (J.lvl || J.cab || (walk && J.place(walk.x, walk.z)))) return;
  if (locCur === null) { locCur = n; return; }
  if (n === locCur) { locCand = null; return; }
  if (n !== locCand) { locCand = n; locT = 0; return; }
  locT += step; if (locT < 1.6) return;
  const prev = locCur; locCur = n; locCand = null;
  const msg = (prev ? 'Leaving ' + prev + '. ' : '') + 'Welcome to ' + n + '.';
  toast(msg, 3.2); speak(msg);
}

// live cockpit displays (PFD, ND, engine page)
let panelClock = 0;
function drawPanel() {
  const now = performance.now(); if (camMode !== 'cockpit' || now - panelClock < 120) return; panelClock = now;
  const c = P.panelCanvas, x = c.getContext('2d'), W = 196, H = 210, Y = 39;
  x.fillStyle = '#15191e'; x.fillRect(0, 0, 1024, 288);
  const kt = Math.max(0, S.V * 1.944), alt = (S.y - GH - GEAR_H) * 3.281 + 29, hdg = (S.psi * R2D + 360) % 360, vs = S.onGround ? 0 : S.V * Math.sin(S.gam) * 196.85;
  const scr = (x0, f) => { x.save(); x.fillStyle = '#000'; x.fillRect(x0, Y, W, H); x.beginPath(); x.rect(x0, Y, W, H); x.clip(); f(x0); x.restore(); x.strokeStyle = '#333a42'; x.lineWidth = 4; x.strokeRect(x0 - 2, Y - 2, W + 4, H + 4); };
  const pfd = x0 => {
    const cx = x0 + W / 2, cy = Y + H / 2 - 6;
    x.save(); x.translate(cx, cy); x.rotate(-S.phi); x.translate(0, S.th * R2D * 3.2);
    x.fillStyle = '#2f7fd6'; x.fillRect(-200, -300, 400, 300); x.fillStyle = '#8a5a2b'; x.fillRect(-200, 0, 400, 300);
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(-200, 0); x.lineTo(200, 0); x.stroke();
    x.font = '700 10px Inter, sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center';
    for (let p = -20; p <= 20; p += 10) if (p) { const yy = -p * 3.2; x.beginPath(); x.moveTo(-22, yy); x.lineTo(22, yy); x.stroke(); x.fillText(Math.abs(p), 34, yy + 4); }
    x.restore();
    x.strokeStyle = '#ffd23f'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 44, cy); x.lineTo(cx - 14, cy); x.moveTo(cx + 14, cy); x.lineTo(cx + 44, cy); x.stroke(); x.fillStyle = '#ffd23f'; x.fillRect(cx - 3, cy - 3, 6, 6);
    x.fillStyle = 'rgba(30,34,40,0.9)'; x.fillRect(x0, Y, 40, H - 26); x.fillRect(x0 + W - 46, Y, 46, H - 26);
    x.fillStyle = '#fff'; x.font = '800 15px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(Math.round(kt), x0 + 20, cy + 5); x.fillText(Math.round(alt / 10) * 10, x0 + W - 23, cy + 5);
    x.font = '700 9px Inter, sans-serif'; x.fillStyle = '#5cc8f5'; x.fillText('KT', x0 + 20, Y + 12); x.fillText('FT', x0 + W - 23, Y + 12); x.fillText((vs >= 0 ? '+' : '') + Math.round(vs / 100) * 100, x0 + W - 23, Y + H - 34);
    x.fillStyle = '#111'; x.fillRect(x0, Y + H - 26, W, 26); x.fillStyle = '#fff'; x.font = '800 14px Inter, sans-serif'; x.fillText(String(Math.round(hdg) % 360).padStart(3, '0') + '°', cx, Y + H - 9);
    if (ap.on || ap.athr) { x.fillStyle = '#3ddc84'; x.font = '800 10px Inter, sans-serif'; x.fillText((ap.athr ? 'SPEED  ' : '') + (ap.on ? (ap.nav ? 'NAV  ' : 'HDG  ') + 'ALT  AP1' : ''), cx, Y + 12); }
  };
  const nd = x0 => {
    const cx = x0 + W / 2, cy = Y + H - 34, R = 150;
    x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, R, Math.PI * 1.2, Math.PI * 1.8); x.stroke();
    x.font = '700 10px Inter, sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center';
    for (let d = -50; d <= 50; d += 10) { const a = (d - (hdg % 10)) * D2R, hh = Math.round(hdg / 10) * 10 + d - (hdg % 10 > 5 ? 0 : 0); const ang = ((Math.floor(hdg / 10) * 10 + d) - hdg) * D2R; if (Math.abs(ang) > 0.95) continue;
      const px = cx + Math.sin(ang) * R, py = cy - Math.cos(ang) * R; x.beginPath(); x.moveTo(px, py); x.lineTo(cx + Math.sin(ang) * (R - 8), cy - Math.cos(ang) * (R - 8)); x.stroke();
      const v = ((Math.floor(hdg / 10) * 10 + d) % 360 + 360) % 360; if (v % 30 === 0) x.fillText(String(v / 10).padStart(2, '0'), cx + Math.sin(ang) * (R - 20), cy - Math.cos(ang) * (R - 20) + 4); void a; void hh; }
    if (course) { const b = Math.atan2(course.x - S.x, -(course.z - S.z)) - S.psi, d = Math.hypot(course.x - S.x, course.z - S.z), r = Math.min(R - 4, d / 250); x.strokeStyle = '#ff5fd2'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.sin(b) * r, cy - Math.cos(b) * r); x.stroke(); x.fillStyle = '#ff5fd2'; x.font = '700 10px Inter, sans-serif'; x.fillText((d / 1852).toFixed(1) + ' NM', cx, Y + 14); }
    x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx - 8, cy + 6); x.lineTo(cx + 8, cy + 6); x.closePath(); x.fill();
    x.fillStyle = '#3ddc84'; x.font = '700 10px Inter, sans-serif'; x.textAlign = 'left'; x.fillText('GS ' + Math.round(Math.abs(S.V) * 1.944), x0 + 6, Y + 14);
  };
  const eicas = x0 => {
    x.textAlign = 'center';
    for (let i = 0; i < 2; i++) { const cx = x0 + 52 + i * 92, cy = Y + 62; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, 34, Math.PI * 0.8, Math.PI * 2.2); x.stroke();
      x.strokeStyle = '#3ddc84'; x.beginPath(); x.arc(cx, cy, 34, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * S.n1 / 100)); x.stroke(); x.fillStyle = '#fff'; x.font = '800 15px Inter, sans-serif'; x.fillText(S.n1.toFixed(1), cx, cy + 6); x.font = '700 9px Inter, sans-serif'; x.fillStyle = '#9fb6cc'; x.fillText('N1 ENG ' + (i + 1), cx, cy + 46); }
    x.font = '800 12px Inter, sans-serif';
    x.fillStyle = '#9fb6cc'; x.fillText('FLAPS', x0 + 50, Y + 150); x.fillText('GEAR', x0 + 146, Y + 150);
    x.fillStyle = '#5cc8f5'; x.fillText(String(FLAPS[S.flapIdx]), x0 + 50, Y + 170);
    for (let g = 0; g < 3; g++) { const dn = S.gearPos > 0.99, up = S.gearPos < 0.01; x.fillStyle = dn ? '#3ddc84' : up ? '#555' : '#ff4d4f'; x.fillRect(x0 + 116 + g * 22, Y + 158, 18, 16); }
    x.fillStyle = '#9fb6cc'; x.fillText('TRIM ' + (S.trim >= 0 ? '+' : '') + S.trim.toFixed(1), x0 + W / 2, Y + 198);
    if (S.parking) { x.fillStyle = '#ffb020'; x.fillText('PARK BRK', x0 + W / 2, Y + 128); }
    if (S.fuel != null) { x.fillStyle = S.fuel < 500 ? '#ffb020' : '#3ddc84'; x.fillText('FUEL ' + Math.round(S.fuel) + ' KG', x0 + W / 2, Y + 112); }
  };
  scr(8, pfd); scr(212, nd); scr(414, eicas); scr(616, nd); scr(820, pfd);
  x.fillStyle = '#7f97ae'; x.font = '800 11px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('JUBBA AIRWAYS', 512, 22); x.fillText('5Y-JAB', 512, 274);
  P.panelTex.needsUpdate = true;
}

// cabin announcements
const pa = { dep: false, cruise: false, arr: false };
function chime() { if (!ac || muted) return; const now = ac.currentTime; for (const [f, t] of [[880, 0], [660, 0.45]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, now + t); g.gain.exponentialRampToValueAtTime(0.12, now + t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + t + 1.2); o.connect(g).connect(master); o.start(now + t); o.stop(now + t + 1.3); } }
function announcePA(text) { chime(); setTimeout(() => { if (LANG.v === 'so') { if (voiceOn && !paused) voice.say(text); } else speak(text); }, 1300); toast('🔔 ' + text, 5); }
function cabinPA(...args) { if (acSpec().mil) return; return cabinPA0(...args); }
function cabinPA0() {
  if (S.crashed) return;
  const kt = S.V * 1.944, alt = (S.y - GH - GEAR_H) * 3.281;
  if (!pa.dep && S.onGround && S.thr > 0.5 && kt < 40) { pa.dep = true; announcePA(both('Shaqaalaha diyaaradda, fadlan fadhiista, waan kacaynaa.', 'Cabin crew, please be seated for departure.')); }
  if (!pa.cruise && !S.onGround && alt > 3000) { pa.cruise = true; announcePA(both('Mudanayaal iyo marwooyin, ku soo dhowaada ' + myAirline().name + '. Ku raaxaysta duulimaadka.', 'Ladies and gentlemen, welcome aboard ' + myAirline().name + '. Sit back and enjoy the flight.')); }
  if (!pa.arr && S.onGround && S.lastTouch && kt < 30 && kt > 3) { pa.arr = true; let n = locationName(); if (n === 'Aden Adde International' || W.DISTRICTS.some(d => d.name === n)) n = 'Mogadishu'; announcePA(both('Ku soo dhowow ' + (n === 'Mogadishu' ? 'Muqdisho' : n) + '. Waad ku mahadsan tihiin inaad Jubba Airways raacdeen.', 'Welcome to ' + n + '. Thank you for flying ' + myAirline().name + '.')); }
}

// voice callouts
const called = new Set();
function speak(t) {
  if (!voiceOn || muted || paused) return;
  try { const u = new SpeechSynthesisUtterance(t); u.rate = 1.12; u.pitch = 0.9; u.volume = 0.9; speechSynthesis.speak(u); } catch (e) {}
}
function callouts() {
  if (S.crashed) return;
  const kt = S.V * 1.944;
  if (S.onGround && !S.reverse && S.thr > 0.5) {
    if (kt > acSpec().v1 && !called.has('v1')) { called.add('v1'); speak('V one'); }
    if (kt > acSpec().vr && !called.has('vr')) { called.add('vr'); speak('Rotate'); }
  }
  if (!S.onGround) {
    const vs = S.V * Math.sin(S.gam) * 196.85, ra = (S.y - contactH(Math.max(0, S.th), true)) * 3.281;
    if (vs > 400 && ra > 35 && ra < 400 && called.has('vr') && !called.has('pr')) { called.add('pr'); speak('Positive rate'); }
    if (ra > 1300) { for (const k of [...called]) if (k.startsWith('ra')) called.delete(k); }
    if (S.gearDown && vs < -100) for (const a of [1000, 500, 100, 50, 40, 30, 20, 10]) {
      if (ra < a && ra > a - 60 && !called.has('ra' + a)) { called.add('ra' + a); for (const b of [1000, 500, 100, 50, 40, 30, 20, 10]) if (b > a) called.add('ra' + b);
        speak(a === 20 && S.thr > 0.12 ? 'Retard' : { 1000: 'One thousand', 500: 'Five hundred', 100: 'One hundred', 50: 'Fifty', 40: 'Forty', 30: 'Thirty', 20: 'Twenty', 10: 'Ten' }[a]); break; }
    }
  } else if (kt < 60) { called.delete('pr'); if (kt < 20) { called.delete('v1'); called.delete('vr'); } }
}

// landing report
let repShown = true, repArmed = null;
function landingReport() {
  if (S.lastTouch && S.lastTouch !== repArmed && S.onGround) { repArmed = S.lastTouch; repShown = false; }
  if (repShown || !repArmed || !S.onGround || Math.abs(S.V) > 6 || S.crashed) return;
  repShown = true;
  if (repArmed.heli) return;
  const T = repArmed, { u, v } = W.toUV(T.x, T.z), to23 = Math.abs(((T.psi * R2D - 230 + 540) % 360) - 180) < 90;
  const dist = to23 ? W.RW.len - u : u, onRw = Math.abs(v) < 22.5 && u > 0 && u < W.RW.len;
  let score = 100; const rows = [];
  const rate = T.fpm, pr = rate < 120 ? 0 : rate < 250 ? 4 : rate < 400 ? 12 : rate < 600 ? 25 : 40; score -= pr;
  rows.push(['Touchdown rate', rate + ' fpm', pr <= 4 ? 'good' : pr <= 12 ? 'ok' : 'bad']);
  const pc = Math.min(25, Math.abs(v) * 1.6); score -= pc;
  rows.push(['Centreline', Math.abs(v).toFixed(1) + ' m ' + (v > 0 ? 'left' : 'right'), Math.abs(v) < 4 ? 'good' : Math.abs(v) < 10 ? 'ok' : 'bad']);
  const pd = dist < 150 ? Math.min(25, (150 - dist) / 8) : dist > 750 ? Math.min(25, (dist - 750) / 30) : 0; score -= pd;
  rows.push(['Touchdown point', Math.round(dist) + ' m past threshold', pd === 0 ? 'good' : pd < 10 ? 'ok' : 'bad']);
  const pb = Math.abs(T.bank) > 4 ? Math.min(15, (Math.abs(T.bank) - 4) * 3) : 0; score -= pb;
  rows.push(['Bank at touchdown', Math.abs(T.bank).toFixed(1) + '°', pb === 0 ? 'good' : 'ok']);
  rows.push(['Touchdown speed', Math.round(T.kt) + ' kt', Math.abs(T.kt - (acSpec().app.kt - 5)) < 20 ? 'good' : 'ok']);
  if (!onRw) score = Math.min(score, 30);
  score = Math.max(0, Math.round(score));
  const g = !onRw ? 'F' : score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 55 ? 'D' : 'E';
  $('repGrade').textContent = g; $('repGrade').style.borderColor = { A: '#3ddc84', B: '#5cc8f5', C: '#ffb020', D: '#ffb020' }[g] || '#ff4d4f';
  $('repScore').textContent = (onRw ? 'Runway ' + (to23 ? '23' : '05') : 'Off the runway') + ' · score ' + score + '/100';
  const R = $('repRows'); R.innerHTML = '';
  for (const [k, val, cl] of rows) { const d = document.createElement('div'); d.className = cl; const a = document.createElement('span'); a.textContent = k; const b = document.createElement('b'); b.textContent = val; d.append(a, b); R.append(d); }
  $('repPanel').hidden = false;
}

let toastT = 0;
function toast(msg, sec = 2.5) { const el = $('toast'); el.textContent = T(msg); el.classList.add('show'); toastT = performance.now() + sec * 1000; }

// ---------------- events from sim ----------------
function simEvents() {
  if (S.lastTouch && S.lastTouch !== lastTouchSeen) {
    lastTouchSeen = S.lastTouch; const f = S.lastTouch.fpm;
    toast(`Touchdown ${f} fpm · ${f < 120 ? 'butter!' : f < 300 ? 'smooth landing' : f < 600 ? 'firm landing' : 'hard landing'}${S.lastTouch.paved ? '' : ' · off the runway'}`, 4);
    sfx('thump', Math.min(1, f / 500));
  }
  if (wasGround && !S.onGround && !S.crashed) toast(HELI() ? 'Airborne · tilt forward to fly · 8 = hover hold' : 'Positive climb · gear up (G)', 3);
  wasGround = S.onGround;
  if (S.crashed && $('endPanel').hidden) { $('endWhy').textContent = S.crashed; $('endPanel').hidden = false; sfx('crash'); }
}

// ---------------- navigation map ----------------
let course = null, sel = null, navTab = 'places', mapStyle = 'streets';
const mv = { cx: 0, cz: 0, ppm: 0.05 };
let mapPaths = null;
function toggleMap() {
  const p = $('navPanel'); p.hidden = !p.hidden;
  if (p.hidden) atlasCls(); if (!p.hidden && (navTab === 'world' || Math.abs(S.x) > 1200000 || GL.cityOf(S.x, S.z))) { p.hidden = true; return openWorld(); }
  if (!p.hidden) { atlasCls(); mv.cx = S.x; mv.cz = S.z; mv.ppm = 0.045; renderList(); requestAnimationFrame(sizeMap); }
}
let atlas = null; const inAtlas = () => navTab === 'world' && !$('navPanel').hidden;
const flyMins = d => { const kt = AC[acType].cruiseKt || (acType === 'atr' ? 260 : 440); return Math.round(d / 1852 / kt * 60 + 18); }, hm = m => m < 60 ? m + ' ' + both('daq', 'min') : Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' ' + both('saac', 'h');
function openWorld(keep) { navTab = 'world'; const was = !$('navPanel').hidden && $('navPanel').classList.contains('atlas'); if ($('navPanel').hidden) { $('navPanel').hidden = false; } atlas ||= createAtlas({ renderer, globe, Q, where: () => J.car || walk || S }); atlasCls(); renderList(); requestAnimationFrame(() => { sizeMap(); if (keep) return; if (was) atlas.home(); else { cityCard(null); atlas.clear(); atlas.open(true); } }); }
function atlasCls() { const on = inAtlas(); $('navPanel').classList.toggle('atlas', on); document.body.classList.toggle('inAtlas', on); if (!on) $('cityCard').hidden = true; }
// the card with the picture of the chosen city
function cityCard(c) { const k = $('cityCard'); k.hidden = !c; if (!c) return; k.classList.remove('in'); void k.offsetWidth; k.classList.add('in'); const ph = $('ccPh'), im = new Image(); ph.style.backgroundImage = ''; ph.classList.add('wait'); im.onload = () => { if (atlas.sel === c) { ph.style.backgroundImage = `url(${im.src})`; ph.classList.remove('wait'); } }; im.onerror = () => ph.classList.remove('wait'); im.src = cityPhoto(c.id); $('ccN').textContent = cName(c); $('ccL').textContent = cLand(c); const d = GL.dist(S.x, S.z, c.ax, c.az), t = localTime(c.id); $('ccI').replaceChildren(...[[Math.round(d / 1000).toLocaleString('en') + ' km', both('masaafo', 'distance')], [hm(flyMins(d)), both('duulimaad', 'flight')], [t, both('saacadda', 'local time')]].filter(q => q[0]).map(([a, b]) => { const e = document.createElement('div'), s = document.createElement('small'); s.textContent = b; e.append(a, s); return e; })); $('ccGo').textContent = both('Gal ' + c.so, 'Enter ' + c.name); $('ccCrs').textContent = both('U duul', 'Fly there'); }
const mapMin = () => Math.max((mW || 500) / (GL.WX1 - GL.WX0), (mH || 300) / (GL.WZ1 - GL.WZ0) * .8);
function keepMap() { const m = mapMin(); mv.ppm = clamp(mv.ppm, m, 1.5); const hw = mW / 2 / mv.ppm, hh = mH / 2 / mv.ppm, f = (v, a, b, h) => b - a <= 2 * h ? (a + b) / 2 : clamp(v, a + h, b - h); mv.cx = f(mv.cx, GL.WX0, GL.WX1, hw); mv.cz = f(mv.cz, GL.WZ0, GL.WZ1, hh); }
const pickCity = c => { select({ name: both(c.so, c.name), x: c.ax, z: c.az, ap: c.ap, world: c }); $('selCard').hidden = true; cityCard(c); atlas.pick(c); document.querySelectorAll('#navList .wc').forEach(b => b.classList.toggle('on', b.dataset.id === c.id)); };
const plainT = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '');
function renderWorld() {
  const L = $('navList'), q = plainT($('navFind').value.trim()), top = L.scrollTop; L.innerHTML = ''; let n = 0;
  for (const [k, en, so] of GL.REGIONS) {
    const list = GL.CITY.filter(c => c.reg === k && (!q || [c.name, c.so, GL.countryEn(c.country), GL.COUNTRY_SO[c.country] || '', c.id].some(v => plainT(v).includes(q)))); if (!list.length) continue; n += list.length;
    const h = document.createElement('div'); h.className = 'nh'; h.textContent = both(so, en); L.append(h);
    for (const c of list) { const b = document.createElement('button'), a = document.createElement('div'), nm = document.createElement('b'), ct = document.createElement('i'), d = document.createElement('span'); b.className = 'wc'; b.dataset.id = c.id; const ph = document.createElement('img'); ph.loading = 'lazy'; ph.alt = ''; ph.src = cityPhoto(c.id); ph.onerror = () => { ph.style.visibility = 'hidden'; }; nm.style.fontWeight = '600'; nm.textContent = both(c.so, c.name); ct.textContent = both(GL.COUNTRY_SO[c.country] || c.country, GL.countryEn(c.country)); d.textContent = Math.round(GL.dist(S.x, S.z, c.ax, c.az) / 1000).toLocaleString('en') + ' km'; a.append(nm, ct); b.append(ph, a, d); if (sel && sel.world === c) b.classList.add('on'); b.onclick = () => pickCity(c, true); L.append(b); }
  }
  if (!n) { const d = document.createElement('div'); d.className = 'none'; d.textContent = both('Magaaladaas kuma jirto liiska. Magac kale isku day.', 'That city is not in the list. Try another name.'); L.append(d); } L.scrollTop = top;
}
$('navFind').addEventListener('input', renderWorld); $('navFind').addEventListener('keydown', e => e.stopPropagation());
$('mapW').addEventListener('click', () => openWorld());
$('ccGo').addEventListener('click', () => { const c = atlas.sel; if (!c) return; startAudio(); closePanels(); goCity(c); }); $('ccX').addEventListener('click', () => { select(null); cityCard(null); atlas.home(); document.querySelectorAll('#navList .wc.on').forEach(b => b.classList.remove('on')); });
$('ccCrs').addEventListener('click', () => { const c = atlas.sel; if (!c) return; setCourse({ name: both(c.so, c.name), x: c.ax, z: c.az, ap: c.ap, world: c }); closePanels(); toast(both('Jihada ' + c.so + ' waa la dejiyay. Raac calaamadda dahabka ah.', 'Course set to ' + c.name + '. Follow the gold marker.'), 3.5); });
function renderList() {
  $('navFind').hidden = navTab !== 'world'; $('navFind').placeholder = T('Search city or country'); if (navTab === 'world') { document.querySelectorAll('#navTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === navTab)); return renderWorld(); }
  document.querySelectorAll('#navTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === navTab));
  const items = navTab === 'places' ? [...(armed(acType) ? RANGES.map(q => ({ name: '🎯 ' + both(q.so, q.name), x: q.x, z: q.z, range: q })) : []), ...W.PLACES] : navTab === 'districts' ? W.DISTRICTS : navTab === 'cities' ? S2.TOWNS : W.STREETS;
  const L = $('navList'); L.innerHTML = '';
  items.forEach(it => {
    const p = it.pts ? it.pts[Math.floor(it.pts.length / 2)] : it;
    const b = document.createElement('button');
    const nm = document.createElement('b'); nm.style.fontWeight = '600'; nm.textContent = it.name;
    const ds = document.createElement('span'); ds.textContent = (Math.hypot(p.x - S.x, p.z - S.z) / 1852).toFixed(1) + ' nm';
    b.append(nm, ds); if (sel && sel.name === it.name) b.classList.add('on');
    b.onclick = () => { select({ name: it.name, x: p.x, z: p.z, pts: it.pts, ap: it.ap, town: it.r ? it : null, range: it.range }); mv.cx = p.x; mv.cz = p.z; mv.ppm = it.r ? 0.012 : Math.max(mv.ppm, 0.12); renderList(); drawMap(); };
    L.append(b);
  });
}
document.querySelectorAll('#navTabs button').forEach(b => b.addEventListener('click', () => { navTab = b.dataset.tab; if (navTab === 'world') return openWorld(); atlasCls(); requestAnimationFrame(sizeMap); if (mv.ppm < .002 && navTab !== 'cities') { mv.cx = 2500; mv.cz = -2500; mv.ppm = .045; } else if (navTab === 'cities' && (mv.ppm < .0002 || mv.ppm > .02)) { mv.cx = 150000; mv.cz = -400000; mv.ppm = Math.min(mW, mH) / 1700000; } renderList(); drawMap(); }));
document.querySelectorAll('#mapStyle button').forEach(b => b.addEventListener('click', () => { mapStyle = b.dataset.ms; document.querySelectorAll('#mapStyle button').forEach(x => x.classList.toggle('on', x === b)); drawMap(); }));
$('mapN').addEventListener('click', () => { if (inAtlas()) return atlas.me(); mv.cx = S.x; mv.cz = S.z; drawMap(); });
$('mzIn').addEventListener('click', () => { if (inAtlas()) return atlas.zoom(1.6); mv.ppm = clamp(mv.ppm * 1.5, mapMin(), 1.5); drawMap(); });
$('mzOut').addEventListener('click', () => { if (inAtlas()) return atlas.zoom(1 / 1.6); mv.ppm = clamp(mv.ppm / 1.5, mapMin(), 1.5); drawMap(); });
$('setCrs').addEventListener('click', () => { if (sel) { setCourse(sel); toast('Course set · steer toward the gold marker', 2.5); closePanels(); } });
$('startHere').addEventListener('click', () => { if (sel && sel.range) { goRange(sel.range); closePanels(); } else if (sel && sel.world) { const c = sel.world; closePanels(); goCity(c); } else if (sel && sel.town) { reset(sel.town); closePanels(); } });
$('clrCrs').addEventListener('click', () => { setCourse(null); select(null); renderList(); drawMap(); });
function select(s) {
  sel = s; $('selCard').hidden = !s; $('startHere').hidden = !(s && (s.ap || s.range || s.world));
  if (s) { $('selName').textContent = s.name; const ll = W.toLL(s.x, s.z), d = GL.dist(S.x, S.z, s.x, s.z); const b = (Math.atan2(s.x - S.x, -(s.z - S.z)) * R2D + 360) % 360; $('selInfo').textContent = `${s.world ? both(GL.COUNTRY_SO[s.world.country] || s.world.country, GL.countryEn(s.world.country)) + ' · ' + Math.round(d / 1000).toLocaleString('en') + ' km' : Math.abs(ll.lat).toFixed(4) + (ll.lat < 0 ? '°S ' : '°N ') + Math.abs(ll.lon).toFixed(4) + (ll.lon < 0 ? '°W' : '°E')} · ${(d / 1852).toFixed(d > 2e5 ? 0 : 1)} nm · ${String(Math.round(b)).padStart(3, '0')}°`; }
}
function setCourse(c) { course = c ? { ...c } : null; $('course').hidden = !course; if (course) $('crsName').textContent = course.name; beacon.visible = !!course; if (course) beacon.position.set(course.x, 0, course.z); arrivedShown = false; drawMap(); }
let mctx, mW = 0, mH = 0;
function sizeMap() { const c = $('mapC'), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); c.width = r.width * d; c.height = r.height * d; mW = r.width; mH = r.height; mctx = c.getContext('2d'); mctx.setTransform(d, 0, 0, d, 0, 0); drawMap(); }
const m2s = (x, z) => [mW / 2 + (x - mv.cx) * mv.ppm, mH / 2 + (z - mv.cz) * mv.ppm];
function drawMap() {
  if (!mctx || $('navPanel').hidden || navTab === 'world') return; keepMap();
  const x = mctx, sat = mapStyle === 'sat';
  x.save(); x.clearRect(0, 0, mW, mH);
  const toScreen = () => x.setTransform(...(() => { const d = Math.min(2, devicePixelRatio); return [d * mv.ppm, 0, 0, d * mv.ppm, d * (mW / 2 - mv.cx * mv.ppm), d * (mH / 2 - mv.cz * mv.ppm)]; })());
  const d = Math.min(2, devicePixelRatio);
  if (sat) {
    x.fillStyle = '#0a4a73'; x.fillRect(0, 0, mW, mH);
    toScreen();
    { const hw = mW / 2 / mv.ppm, hh = mH / 2 / mv.ppm; if (mv.ppm < .0009 || !inHorn(mv.cx - hw, mv.cz - hh) || !inHorn(mv.cx + hw, mv.cz + hh)) globe.sat(x, mv.cx - hw, mv.cz - hh, mv.cx + hw, mv.cz + hh); }
    if (mv.ppm > .0004) x.drawImage(S2.countryCanvas, S2.CX0, S2.CZ0, S2.CEXT, S2.CEXT);
    if (mv.ppm > 0.0015) for (const g of [ground.coarse, ground.fine]) x.drawImage(g.canvas, g.X0, g.Z0, g.X1 - g.X0, g.X1 - g.X0);
  } else {
    x.fillStyle = '#a8d4ec'; x.fillRect(0, 0, mW, mH);
    toScreen();
    const poly = (P, f) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p.x, p.z) : x.moveTo(p.x, p.z)); x.closePath(); x.fillStyle = f; x.fill(); };
    { const PAL = ['#f4ead2', '#dfead0', '#f3dccd', '#dfe2f2', '#ece5c6', '#d5e8e3'], P = globe.paths(mv.ppm); x.lineJoin = 'round';
      for (const { c, p, i } of P) { x.fillStyle = c.name === 'Somalia' ? (mv.ppm > .003 ? '#efe9dc' : '#ffd76e') : c.name === 'Antarctica' || c.name === 'Greenland' ? '#f7fafc' : PAL[(i * 5 + (i >> 2)) % 6]; x.fill(p, 'evenodd'); }
      x.strokeStyle = 'rgba(120,108,88,.75)'; x.lineWidth = .8 / mv.ppm; for (const { p } of P) x.stroke(p); x.fillStyle = '#a8d4ec'; for (const l of globe.LAKES) globe.lake(x, l); }
    if (mv.ppm > .0012) for (const c of GL.CITY) { x.fillStyle = 'rgba(214,206,190,.95)'; x.beginPath(); x.arc(c.x, c.z, c.r, 0, 7); x.fill(); x.strokeStyle = '#7d8590'; x.lineWidth = Math.max(60, 4 / mv.ppm); x.beginPath(); x.moveTo(c.ax - c.s * c.len / 2, c.az - c.c * c.len / 2); x.lineTo(c.ax + c.s * c.len / 2, c.az + c.c * c.len / 2); x.stroke(); }
    // city blocks in runway frame
    x.save(); const R = W.RW;
    x.transform(R.dx, R.dz, R.nx, R.nz, R.x, R.z);
    x.fillStyle = '#e4e7ea'; x.fillRect(-520, -420, 4240, 1200);
    x.fillStyle = '#7d8590'; x.fillRect(-70, -26, R.len + 140, 52); x.fillStyle = '#a7aeb6'; x.fillRect(-30, 165, R.len + 60, 30); x.fillRect(1290, 186, 620, 242);
    for (const c of [40, 1590, R.len - 40]) x.fillRect(c - 15, 0, 30, 185);
    x.restore();
    x.beginPath(); W.OCEAN.forEach((p, i) => i ? x.lineTo(p.x, p.z) : x.moveTo(p.x, p.z)); x.closePath(); x.fillStyle = '#a8d4ec'; x.fill();
    x.lineCap = x.lineJoin = 'round';
    if (!mapPaths) { mapPaths = [0, 1, 2, 3, 4].map(() => new Path2D()); for (const r of W.ROADS) r.pts.forEach((p, i) => i ? mapPaths[r.k].lineTo(p.x, p.z) : mapPaths[r.k].moveTo(p.x, p.z)); }
    if (mv.ppm > 0.035) { x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(6, 1.1 / mv.ppm); x.stroke(mapPaths[3]); }
    for (const [k, c1, c2, w0] of [[2, '#cfc6b4', '#ffffff', 12], [1, '#d9b870', '#ffe9b0', 15], [0, '#d79a4a', '#ffd27d', 20]]) { if (mv.ppm < 0.012 && k === 2) continue; x.strokeStyle = c1; x.lineWidth = Math.max(w0 + 6, (6 - k) / mv.ppm); x.stroke(mapPaths[k]); x.strokeStyle = c2; x.lineWidth = Math.max(w0, (4.2 - k) / mv.ppm); x.stroke(mapPaths[k]); }
  }
  if (sel && sel.pts) { x.beginPath(); sel.pts.forEach((p, i) => i ? x.lineTo(p.x, p.z) : x.moveTo(p.x, p.z)); x.strokeStyle = '#f5b82e'; x.lineWidth = Math.max(26, 6 / mv.ppm); x.stroke(); }
  x.setTransform(d, 0, 0, d, 0, 0);
  // course line
  if (course) { const a = m2s(S.x, S.z), b = m2s(course.x, course.z); x.setLineDash([8, 6]); x.strokeStyle = '#f5b82e'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.setLineDash([]); }
  // labels
  x.textAlign = 'center'; x.textBaseline = 'middle';
  { x.font = '600 12px Inter, system-ui, sans-serif';
    for (const t of S2.TOWNS) { if (mv.ppm > 0.02 || mv.ppm < .00028) continue; const [sx, sy] = m2s(t.x, t.z); if (sx < -60 || sx > mW + 60 || sy < -20 || sy > mH + 20) continue; if (mv.ppm < 0.0006 && t.r < 2000) continue;
      x.fillStyle = t.ap ? '#1a5fb4' : '#5a6b7b'; x.beginPath(); x.arc(sx, sy, t.ap ? 4.5 : 3.2, 0, 7); x.fill(); x.fillStyle = sat ? '#fff' : '#203040'; if (sat) { x.shadowColor = '#000'; x.shadowBlur = 3; } x.textAlign = 'left'; x.fillText(t.name + (t.ap ? ' ✈' : ''), sx + 7, sy); x.shadowBlur = 0; x.textAlign = 'center'; }
    if (mv.ppm < 0.02) { const [sx, sy] = m2s(4000, -3000); x.fillStyle = '#1a5fb4'; x.beginPath(); x.arc(sx, sy, 5, 0, 7); x.fill(); x.fillStyle = sat ? '#fff' : '#203040'; x.font = '700 12.5px Inter, system-ui, sans-serif'; x.textAlign = 'left'; x.lineJoin = 'round'; if (mv.ppm < .0004) { x.lineWidth = 3; x.strokeStyle = sat ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.85)'; x.strokeText(both('Muqdisho ✈', 'Mogadishu ✈'), sx + 8, sy); } x.fillText(both('Muqdisho ✈', 'Mogadishu ✈'), sx + 8, sy); x.textAlign = 'center'; }
  }
  if (mv.ppm < .02) { // countries and world cities, without labels on top of each other
    const box = [], fit = (a, b, c, d) => { if (box.some(u => a < u[2] && c > u[0] && b < u[3] && d > u[1])) return false; box.push([a, b, c, d]); return true; }; { const [a, b] = m2s(4000, -3000); box.push([a - 8, b - 9, a + 96, b + 9]); }
    const big = mv.ppm < .00006, cs = GL.CITY.map(c => [c, ...m2s(c.ax, c.az)]).filter(([, a, b]) => a > -20 && a < mW + 20 && b > -10 && b < mH + 10);
    for (const [c, a, b] of cs) { const on = sel && sel.world === c; x.fillStyle = on ? '#e0632a' : '#1a5fb4'; x.beginPath(); x.arc(a, b, on ? 6 : big ? 3 : 4.2, 0, 7); x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#fff'; x.stroke(); }
    x.textBaseline = 'middle'; x.lineJoin = 'round'; const tx = (t, a, b, col) => { x.lineWidth = 3; x.strokeStyle = sat ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.85)'; x.strokeText(t, a, b); x.fillStyle = sat ? '#fff' : col; x.fillText(t, a, b); };
    x.textAlign = 'center'; for (const c of [...globe.LAND].sort((a, b) => b.size - a.size)) { const w = c.size * mv.ppm; if (w < 34 || c.lx === undefined || w > mW * 2.5) continue; const [a, b] = m2s(c.lx, c.lz); if (a < 0 || a > mW || b < 0 || b > mH) continue; const f = clamp(w / 9, 10, 17); x.font = `700 ${f}px Inter, system-ui, sans-serif`; const n = both(GL.COUNTRY_SO[c.name] || GL.countryEn(c.name), GL.countryEn(c.name)), l = x.measureText(n).width; if (l > w * 1.5 && w < 160) continue; if (fit(a - l / 2 - 2, b - f / 2, a + l / 2 + 2, b + f / 2)) tx(n, a, b, '#6b6047'); }
    x.textAlign = 'left'; x.font = '600 12px Inter, system-ui, sans-serif'; cs.sort((p, q) => (sel && sel.world === q[0]) - (sel && sel.world === p[0]) || q[0].r - p[0].r); for (const [c, a, b] of cs) { const n = both(c.so, c.name), l = x.measureText(n).width; if (fit(a - 5, b - 8, a + 9 + l, b + 8)) tx(n, a + 8, b, '#17324d'); }
    x.textAlign = 'center';
  }
  if (mv.ppm > 0.02) {
    x.font = 'italic 600 11px Inter, system-ui, sans-serif';
    for (const dd of W.DISTRICTS) { const [sx, sy] = m2s(dd.x, dd.z); if (sx < -50 || sx > mW + 50 || sy < -20 || sy > mH + 20) continue; x.fillStyle = sat ? 'rgba(255,255,255,0.9)' : '#8a7f70'; if (sat) { x.shadowColor = '#000'; x.shadowBlur = 3; } x.fillText(dd.name.toUpperCase(), sx, sy); x.shadowBlur = 0; }
  }
  x.font = '600 11.5px Inter, system-ui, sans-serif';
  const used = [];
  for (const p of (mv.ppm > 0.006 ? W.PLACES : [])) {
    const [sx, sy] = m2s(p.x, p.z); if (sx < -80 || sx > mW + 80 || sy < -20 || sy > mH + 20) continue;
    x.fillStyle = '#1a5fb4'; x.beginPath(); x.arc(sx, sy, 4, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.stroke();
    if (mv.ppm > 0.06 || p === W.PLACES[0]) { x.fillStyle = sat ? '#fff' : '#203040'; if (sat) { x.shadowColor = '#000'; x.shadowBlur = 3; } x.textAlign = 'left'; const tw = x.measureText(p.name).width, bx = [sx, sy - 8, sx + 12 + tw, sy + 8]; if (!used.some(u => bx[0] < u[2] && bx[2] > u[0] && bx[1] < u[3] && bx[3] > u[1])) { used.push(bx); x.fillText(p.name, sx + 7, sy); } x.shadowBlur = 0; x.textAlign = 'center'; }
  }
  for (const q of RANGES) { const [sx, sy] = m2s(q.x, q.z); if (mv.ppm < .003 || sx < -60 || sx > mW + 60 || sy < -30 || sy > mH + 30) continue; for (const [a, c] of [[11, '#d23b2e'], [7.5, '#fff'], [4, '#d23b2e']]) { x.fillStyle = c; x.beginPath(); x.arc(sx, sy, a, 0, 7); x.fill(); } x.fillStyle = sat ? '#fff' : '#203040'; x.font = '700 12px Inter, system-ui, sans-serif'; x.textAlign = 'left'; x.fillText(both(q.so, q.name), sx + 15, sy); x.textAlign = 'center'; }
  // selection pin
  const pin = (p, c) => { const [sx, sy] = m2s(p.x, p.z); x.fillStyle = c; x.beginPath(); x.moveTo(sx, sy); x.arc(sx, sy - 16, 8, Math.PI * 0.8, Math.PI * 2.2); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(sx, sy - 16, 3, 0, 7); x.fill(); };
  if (course) pin(course, '#f5b82e'); if (sel && !sel.pts && (!course || sel.name !== course.name || sel.x !== course.x)) pin(sel, '#e8902a');
  // aircraft
  { const pl = J.car || walk || S, [sx, sy] = m2s(pl.x, pl.z); x.save(); x.translate(sx, sy); x.rotate(pl.psi); x.fillStyle = '#0d4fa3'; x.strokeStyle = '#fff'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(0, -11); x.lineTo(2, -3); x.lineTo(10, 2); x.lineTo(10, 4); x.lineTo(2, 2); x.lineTo(1.5, 7); x.lineTo(4, 9.5); x.lineTo(4, 11); x.lineTo(0, 10); x.lineTo(-4, 11); x.lineTo(-4, 9.5); x.lineTo(-1.5, 7); x.lineTo(-2, 2); x.lineTo(-10, 4); x.lineTo(-10, 2); x.lineTo(-2, -3); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  // scale bar
  const nm = mv.ppm * 1852, segs = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000], seg = segs.find(s => s * nm > 60) || 5000;
  x.fillStyle = sat ? '#fff' : '#203040'; x.fillRect(12, mH - 34, seg * nm, 3); x.font = '600 11px Inter'; x.textAlign = 'left'; x.fillText(seg + ' nm', 12, mH - 44);
  x.restore();
}
{
  const c = $('mapC'), ptrs = new Map(); let moved = 0, pinch = 0;
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  c.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 2) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (inAtlas()) { const r = c.getBoundingClientRect(); if (pinch) atlas.zoom(d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch = d; moved = 99; return; } if (pinch) mv.ppm = clamp(mv.ppm * d / pinch, mapMin(), 1.5); pinch = d; moved = 99; drawMap(); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY;
    if (inAtlas()) return moved > 5 ? atlas.drag(dx, dy) : 0;
    mv.cx -= dx / mv.ppm; mv.cz -= dy / mv.ppm; drawMap();
  });
  c.addEventListener('pointerup', e => {
    if (inAtlas()) { atlas.drop(); const r = c.getBoundingClientRect(); if (ptrs.size === 1 && moved < 8) { const h = atlas.hit(e.clientX - r.left, e.clientY - r.top); if (h && h !== atlas.sel) { pickCity(h); const on = $('navList').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); } } ptrs.delete(e.pointerId); pinch = 0; return; }
    if (ptrs.size === 1 && moved < 6) { const r = c.getBoundingClientRect(); const wx = mv.cx + (e.clientX - r.left - mW / 2) / mv.ppm, wz = mv.cz + (e.clientY - r.top - mH / 2) / mv.ppm; if (mv.ppm < .02) { let hit = null, hd = 24 / mv.ppm; for (const c of GL.CITY) { const d = Math.hypot(c.ax - wx, c.az - wz); if (d < hd) { hd = d; hit = c; } } if (hit) { ptrs.delete(e.pointerId); navTab = 'world'; pickCity(hit, false); const on = $('navList').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); return; } } select({ name: 'Dropped pin', x: wx, z: wz }); renderList(); drawMap(); }
    ptrs.delete(e.pointerId); pinch = 0;
  });
  c.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = 0; });
  c.addEventListener('wheel', e => { e.preventDefault(); if (inAtlas()) { const r = c.getBoundingClientRect(); return atlas.zoom(Math.exp(-e.deltaY * .0015), e.clientX - r.left, e.clientY - r.top); } mv.ppm = clamp(mv.ppm * Math.exp(-e.deltaY * 0.0015), mapMin(), 1.5); drawMap(); }, { passive: false });
}

// ---------------- audio ----------------
let noiseBuf, chopG, chopL, chopLG;
let ac, master, eng, engF, whine, whineG, wind, windF, rumble, rumbleG, beep, beepG;
function startAudio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), dd = buf.getChannelData(0); noiseBuf = buf;
      let b0 = 0; for (let i = 0; i < dd.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; dd[i] = w * 0.4 + b0 * 3; }
      const noise = () => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
      engF = ac.createBiquadFilter(); engF.type = 'lowpass'; eng = ac.createGain(); eng.gain.value = 0; noise().connect(engF).connect(eng).connect(master);
      whine = ac.createOscillator(); whine.type = 'sawtooth'; const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.Q.value = 6; whineG = ac.createGain(); whineG.gain.value = 0; whine.connect(wf).connect(whineG).connect(master); whine.start(); whine._f = wf;
      rumble = ac.createOscillator(); rumble.type = 'triangle'; rumbleG = ac.createGain(); rumbleG.gain.value = 0; rumble.connect(rumbleG).connect(master); rumble.start();
      windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 0.7; wind = ac.createGain(); wind.gain.value = 0; noise().connect(windF).connect(wind).connect(master);
      { const cf = ac.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 320; chopG = ac.createGain(); chopG.gain.value = 0; noise().connect(cf).connect(chopG).connect(master); chopL = ac.createOscillator(); chopL.type = 'sine'; chopL.frequency.value = 14; chopLG = ac.createGain(); chopLG.gain.value = 0; chopL.connect(chopLG).connect(chopG.gain); chopL.start(); }
      beep = ac.createOscillator(); beep.type = 'square'; beep.frequency.value = 620; beepG = ac.createGain(); beepG.gain.value = 0; beep.connect(beepG).connect(master); beep.start();
    } catch (e) { ac = null; return; }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
function updateAudio(t) {
  if (!ac) return;
  const now = ac.currentTime, on = !muted && !paused && !S.crashed, ck = camMode === 'cockpit';
  master.gain.setTargetAtTime(on ? 0.7 * SET.volume : 0, now, 0.08);
  const n = S.n1 / 100, sp = Math.abs(S.V) / 120;
  engF.frequency.setTargetAtTime(220 + n * n * 1500, now, 0.1);
  eng.gain.setTargetAtTime((ck ? 0.12 : 0.32) * Math.min(1, n * 1.3) * (S.n1 > 5 ? 1 : 0), now, 0.15);
  whine.frequency.setTargetAtTime(380 + n * 1400, now, 0.1); whine._f.frequency.setTargetAtTime(900 + n * 2600, now, 0.1);
  whineG.gain.setTargetAtTime((ck ? 0.015 : 0.035) * n, now, 0.15);
  rumble.frequency.setTargetAtTime(38 + n * 30, now, 0.1); rumbleG.gain.setTargetAtTime(0.12 * n + (S.onGround ? sp * 0.12 : 0), now, 0.15);
  windF.frequency.setTargetAtTime(500 + sp * 900, now, 0.2); wind.gain.setTargetAtTime(Math.min(0.5, sp * sp * (ck ? 0.32 : 0.2)), now, 0.2);
  const hk = HELI() ? Math.min(1, n * 1.1) : 0, bladeF = { mi17: 5 * 3.2, uh: 4 * 5.4, scout: 2 * 6.6, vip: 5 * 5.8 }[acType] || 14;
  chopL.frequency.setTargetAtTime(bladeF * Math.max(0.2, n), now, 0.2); chopG.gain.setTargetAtTime(hk * (ck ? 0.25 : 0.45), now, 0.15); chopLG.gain.setTargetAtTime(hk * (ck ? 0.22 : 0.42), now, 0.15);
  if (HELI()) { eng.gain.setTargetAtTime((ck ? 0.05 : 0.12) * n, now, 0.15); }
  if (P && P.ab && P.ab.visible) { rumbleG.gain.setTargetAtTime(0.35, now, 0.1); }
  if (J && (J.car || J.cab)) { const cr = J.car; if (cr) { const lx = cr.spec.lux, r = Math.min(1, Math.abs(cr.v) / cr.spec.max), gs = lx ? 13 : 9, gear = (Math.abs(cr.v) % gs) / gs, sp = lx && cr.spec.s.H < 1.42; engF.frequency.setTargetAtTime(sp ? 260 + gear * 620 + r * 420 : 170 + gear * 240 + r * 260, now, .08); eng.gain.setTargetAtTime(.10 + r * .10, now, .1); whineG.gain.setTargetAtTime(0, now, .1); rumble.frequency.setTargetAtTime(42 + gear * 34, now, .06); rumbleG.gain.setTargetAtTime(.10 + r * .06, now, .1); wind.gain.setTargetAtTime(r * r * .3, now, .2); } else { eng.gain.setTargetAtTime(.11 * Math.min(1, n * 1.3) * (S.n1 > 5 ? 1 : 0), now, .2); whineG.gain.setTargetAtTime(.010 * n, now, .2); wind.gain.setTargetAtTime(Math.min(.22, sp * sp * .16), now, .3); } }
  beepG.gain.setTargetAtTime(J && J.ownsPhysics() ? 0 : S.stall && (t % 0.5) < 0.25 ? 0.06 : 0, now, 0.01);
}
function sfx(kind, k = 1) {
  if (!ac || muted) return;
  const now = ac.currentTime, g = ac.createGain(), o = ac.createOscillator();
  if (kind === 'thunder') { const s = ac.createBufferSource(); s.buffer = noiseBuf; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.9 * k, now + 0.15); g.gain.exponentialRampToValueAtTime(0.001, now + 3.2); s.connect(lp).connect(g).connect(master); s.start(now); s.stop(now + 3.3); return; }
  if (kind === 'thump' || kind === 'crash') {
    o.type = 'sine'; o.frequency.setValueAtTime(kind === 'crash' ? 60 : 90, now); o.frequency.exponentialRampToValueAtTime(30, now + 0.4);
    g.gain.setValueAtTime(kind === 'crash' ? 0.9 : 0.25 + 0.4 * k, now); g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'crash' ? 1.4 : 0.45));
  } else if (kind === 'gear') { o.type = 'sawtooth'; o.frequency.value = 70; g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.05, now + 0.4); g.gain.linearRampToValueAtTime(0.0001, now + 3); }
  else if (kind === 'apoff') { o.type = 'triangle'; o.frequency.setValueAtTime(880, now); o.frequency.setValueAtTime(660, now + 0.25); o.frequency.setValueAtTime(880, now + 0.5); g.gain.setValueAtTime(0.08, now); g.gain.setValueAtTime(0.0001, now + 0.75); }
  else if (kind === 'ding') { o.type = 'sine'; o.frequency.setValueAtTime(880, now); o.frequency.setValueAtTime(660, now + .35); g.gain.setValueAtTime(.12, now); g.gain.exponentialRampToValueAtTime(.001, now + 1.1); }
  else if (kind === 'beep2') { o.type = 'sine'; o.frequency.value = 1800; g.gain.setValueAtTime(.07, now); g.gain.setValueAtTime(.0001, now + .12); g.gain.setValueAtTime(.07, now + .2); g.gain.setValueAtTime(.0001, now + .32); }
  else if (kind === 'horn') { o.type = 'sawtooth'; o.frequency.value = 415; g.gain.setValueAtTime(.12, now); g.gain.setValueAtTime(.12, now + .4); g.gain.exponentialRampToValueAtTime(.001, now + .5); }
  else if (kind === 'thud') { o.type = 'sine'; o.frequency.setValueAtTime(110, now); o.frequency.exponentialRampToValueAtTime(40, now + .18); g.gain.setValueAtTime(.5, now); g.gain.exponentialRampToValueAtTime(.001, now + .25); }
  else if (kind === 'chirp') { const s = ac.createBufferSource(); s.buffer = noiseBuf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; g.gain.setValueAtTime(.45, now); g.gain.exponentialRampToValueAtTime(.001, now + .5); s.connect(bp).connect(g).connect(master); s.start(now); s.stop(now + .6); return; }
  else { o.type = 'square'; o.frequency.value = 1400; g.gain.setValueAtTime(0.04, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05); }
  o.connect(g).connect(master); o.start(now); o.stop(now + 3.1);
}


// ================= v3 operations: airports, flight plans, fuel, time acceleration, ATC, checklists, tutorial =================
const rwyNum = h => String(Math.round(((h * R2D % 360) + 360) % 360 / 10) || 36).padStart(2, '0');
const AIRPORTS = [
  { id: 'MGQ', name: 'Mogadishu', full: 'Aden Adde International', x: W.rw(W.RW.len / 2, 0).x, z: W.rw(W.RW.len / 2, 0).z, hdg: RWH, len: W.RW.len, mgq: true },
  ...S2.TOWNS.filter(t => t.ap).map(t => ({ id: { Hargeisa: 'HGA', Burao: 'BUO', Berbera: 'BBO', Bosaso: 'BSA', Garowe: 'GGR', Galkayo: 'GLK', Beledweyne: 'BLW', Baidoa: 'BIB', Kismayo: 'KMU' }[t.name] || t.name.slice(0, 3).toUpperCase(), name: t.name, full: t.name + ' Airport', x: t.ap.x, z: t.ap.z, hdg: t.ap.hdg, len: t.ap.len, town: t })),
  ...GL.CITY.map(c => ({ id: c.id, name: c.name, full: c.name + ' Airport', x: c.ax, z: c.az, hdg: c.hdg, len: c.len, world: c })),
];
const apById = id => AIRPORTS.find(a => a.id === id);
const nearestAirport = (x, z) => { let b = null, bd = 1e12; for (const a of AIRPORTS) { const d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; b = a; } } return { ap: b, d: bd }; };
// runway end that best faces into the wind
function activeEnd(a) { const into = (windFrom * D2R), h1 = a.hdg, h2 = (a.hdg + Math.PI) % (2 * Math.PI); const d1 = Math.abs(wrapPi(h1 - into)), d2 = Math.abs(wrapPi(h2 - into)); return d1 <= d2 ? h1 : h2; }
function threshold(a, h) { const d = { x: Math.sin(h), z: -Math.cos(h) }; return { x: a.x - d.x * (a.len / 2 - 90), z: a.z - d.z * (a.len / 2 - 90), hdg: h }; }

// ---------- flight state ----------
const FL = { on: false, from: null, to: null, num: 'JBW101', call: 'Jubba 1 0 1', pax: 0, fuel0: 0, t0: 0, stage: 'gate', simRate: 1, done: false };
function startFlight(fromId, toId, start, type, weather) {
  const A = apById(fromId), B = apById(toId);
  if (type !== acType) useAircraft(type);
  setWeather(weather, true);
  const num = 100 + Math.floor(Math.random() * 300);
  Object.assign(FL, { on: true, from: A, to: B, num: (jetPaint(type) ? jetPaint(type).reg.slice(3) : 'JBW') + num, call: (jetPaint(type) ? jetPaint(type).name.split(' ')[0] : 'Jubba') + ' ' + String(num).split('').join(' '), pax: type === 'b777' ? 300 + Math.floor(Math.random() * 60) : type === 'a380' ? 430 + Math.floor(Math.random() * 80) : type === 'atr' ? 52 + Math.floor(Math.random() * 16) : 110 + Math.floor(Math.random() * 35), t0: performance.now(), done: false, simRate: 1, reqs: {} });
  const dist = GL.dist(A.x, A.z, B.x, B.z); globe.update(A.x, A.z, 0); wT = 0;
  if (A.mgq && start === 'gate') reset('apron', true); else {
    const h = activeEnd(A), th = threshold(A, h);
    reset({ name: A.name, ap: { x: A.x, z: A.z, hdg: h, len: A.len } }, true);
    Object.assign(S, { x: th.x, z: th.z, psi: h }); FL.reqs.taxi = FL.reqs.push = true;
  }
  const spec = specOf(type), cruiseKt = AC[type].cruiseKt || (type === 'atr' ? 260 : 400), hours = dist / 1852 / cruiseKt + 0.35;
  S.fuel = Math.min(dist > 2e6 ? 1e9 : spec.fuelMax, Math.round(hours * 3600 * spec.burn * 0.62 * 1.25 + spec.fuelMax * 0.12)); FL.fuel0 = S.fuel;
  setCourse({ name: B.name, x: B.x, z: B.z }); ap.alt = dist > 200000 ? (type === 'atr' ? 17000 : 31000) : dist > 60000 ? 12000 : 5000;
  closePanels(); $('planPanel').hidden = true; FL.stage = S.onGround ? (A.mgq && start === 'gate' ? 'gate' : 'hold') : 'air';
  toast(`${FL.num} · ${A.name} → ${B.name} · ${FL.pax} passengers · ${(dist / 1852).toFixed(0)} nm`, 5);
  setTimeout(() => atcSay(A, `${FL.call}, ${A.full} ${A.mgq ? 'ground' : 'tower'}, good ${tod === 'night' ? 'evening' : 'day'}. Wind ${String(Math.round(windFrom)).padStart(3, '0')} at ${windKt} knots. ${start === 'gate' && A.mgq ? 'Request pushback when ready.' : 'Report ready for departure.'}`), 1800);
}
function fuelBurn(dt) {
  if (S.fuel == null || !S.engOn) return;
  const spec = specOf(acType); S.fuel -= spec.burn * (0.22 + 0.78 * Math.pow(S.n1 / 100, 2)) * dt;
  if (S.fuel <= 0) { S.fuel = 0; S.engOn = false; toast('Out of fuel! Glide to the nearest runway.', 5); speak('Engine failure. Out of fuel.'); }
}
function finishFlight() {
  if (!FL.on || FL.done) return; FL.done = true; FL.on = false;
  const T = S.lastTouch, mins = (performance.now() - FL.t0) / 60000, used = FL.fuel0 - S.fuel;
  const rate = T ? T.fpm : 999, rows = [];
  let score = 100; const pr = rate < 120 ? 0 : rate < 250 ? 4 : rate < 400 ? 12 : rate < 600 ? 25 : 40; score -= pr;
  rows.push(['Landing', rate + ' fpm', pr <= 4 ? 'good' : pr <= 12 ? 'ok' : 'bad']);
  rows.push(['Passengers', FL.pax + ' on board, ' + (pr <= 12 ? 'happy' : 'shaken'), pr <= 12 ? 'good' : 'bad']);
  rows.push(['Fuel used', Math.round(used).toLocaleString() + ' kg (' + Math.round(S.fuel).toLocaleString() + ' kg left)', S.fuel > FL.fuel0 * 0.08 ? 'good' : 'ok']);
  rows.push(['Flight time', Math.round(mins) + ' min', 'good']);
  const chk = FL.chkMissed || 0; if (chk) { score -= Math.min(15, chk * 3); rows.push(['Checklist', chk + ' items missed', 'ok']); }
  score = Math.max(0, Math.round(score));
  const g = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 55 ? 'D' : 'E';
  $('rfTitle').textContent = 'Welcome to ' + FL.to.name; $('rfSub').textContent = `${FL.num} · ${FL.from.name} → ${FL.to.name} · ${AC[acType].name} · score ${score}`;
  $('rfGrade').textContent = g; $('rfGrade').style.borderColor = { A: '#3ddc84', B: '#5cc8f5', C: '#ffb020', D: '#ffb020' }[g] || '#ff4d4f';
  const R_ = $('rfRows'); R_.innerHTML = ''; for (const [k, v, c] of rows) { const d = document.createElement('div'); d.style.cssText = 'display:flex;justify-content:space-between;padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.05);font-size:14px'; const a = document.createElement('span'); a.textContent = k; const b = document.createElement('b'); b.textContent = v; b.style.color = c === 'good' ? '#3ddc84' : c === 'ok' ? '#ffb020' : '#ff8a8c'; d.append(a, b); R_.append(d); }
  try { const log = JSON.parse(localStorage.getItem('jubbaLog') || '[]'); log.unshift({ d: new Date().toLocaleDateString(), num: FL.num, from: FL.from.id, to: FL.to.id, ac: acType, g, score, min: Math.round(mins) }); localStorage.setItem('jubbaLog', JSON.stringify(log.slice(0, 60))); } catch (e) {}
  $('repPanel').hidden = true; $('repFlight').hidden = false; FL.simRate = 1;
  announcePA('Ladies and gentlemen, welcome to ' + FL.to.name + '. Thank you for flying ' + myAirline().name + '.');
}
$('rfNext').addEventListener('click', () => { $('repFlight').hidden = true; openPlanner(FL.to ? FL.to.id : 'MGQ'); });
$('rfStay').addEventListener('click', () => { $('repFlight').hidden = true; });

// ---------- planner UI ----------
function openPlanner(fromId) {
  const op = L => L.map(a => `<option value="${a.id}">${T(a.name)} (${a.id})</option>`).join(''), opts = `<optgroup label="${both('Soomaaliya', 'Somalia')}">${op(AIRPORTS.filter(a => !a.world))}</optgroup>` + GL.REGIONS.map(([k, en, so]) => `<optgroup label="${both(so, en)}">${op(AIRPORTS.filter(a => a.world && a.world.reg === k))}</optgroup>`).join('');
  $('pFrom').innerHTML = opts; $('pTo').innerHTML = opts;
  $('pFrom').value = fromId || 'MGQ'; $('pTo').value = $('pFrom').value === 'MGQ' ? 'HGA' : 'MGQ'; $('pWx').value = wx;
  document.querySelectorAll('#planPanel [data-ac]').forEach(b => b.classList.toggle('on', b.dataset.ac === acType));
  planSummary(); closePanels(); $('planPanel').hidden = false;
}
let planAc = null;
function planSummary() {
  const A = apById($('pFrom').value), B = apById($('pTo').value), ty = planAc || acType;
  $('pStart').options[0].disabled = !A.mgq; if (!A.mgq) $('pStart').value = 'runway';
  const nm = GL.dist(A.x, A.z, B.x, B.z) / 1852, kt = ty === 'atr' ? 260 : 400, mins = nm / kt * 60 + 20;
  const cells = [['Distance', Math.round(nm) + ' nm'], ['Time', mins < 60 ? Math.round(mins) + ' min' : (mins / 60).toFixed(1) + ' h'], ['Cruise', ty === 'atr' ? 'FL170' : 'FL310'], ['Tip', mins > 25 ? 'Use autopilot and ⏩' : 'Short hop, fly by hand']];
  $('planSum').innerHTML = cells.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
  $('pGo').disabled = A === B;
}
['pFrom', 'pTo', 'pStart'].forEach(id => $(id).addEventListener('change', planSummary));
document.querySelectorAll('#planPanel [data-ac]').forEach(b => b.addEventListener('click', () => { planAc = b.dataset.ac; document.querySelectorAll('#planPanel [data-ac]').forEach(x => x.classList.toggle('on', x === b)); planSummary(); }));
$('pGo').addEventListener('click', () => { startAudio(); startFlight($('pFrom').value, $('pTo').value, $('pStart').value, planAc || acType, $('pWx').value); });
$('pLog').addEventListener('click', openLog);
function openLog() {
  let log = []; try { log = JSON.parse(localStorage.getItem('jubbaLog') || '[]'); } catch (e) {}
  const L_ = $('logList'); L_.innerHTML = '';
  if (!log.length) { const d = document.createElement('div'); d.textContent = 'No flights yet. Plan your first one!'; L_.append(d); }
  for (const f of log) { const d = document.createElement('div'); const a = document.createElement('span'); a.textContent = `${f.d} · ${f.num} · ${f.from} → ${f.to} · ${f.ac === 'atr' ? 'ATR' : '737'}`; const b = document.createElement('b'); b.textContent = f.g + ' · ' + f.score; d.append(a, b); L_.append(d); }
  $('logTot').textContent = log.length + ' flights · ' + log.reduce((s, f) => s + (f.score || 0), 0).toLocaleString() + ' pilot points';
  $('planPanel').hidden = true; $('logPanel').hidden = false;
}

// ---------- time acceleration ----------
function setRate(r) {
  if (r > 1 && (S.onGround || altNow() < 1500)) { toast('Time acceleration works in flight above 1,500 ft', 2); r = 1; }
  FL.simRate = r; $('cRate').querySelector('b').textContent = '×' + r; $('cRate').classList.toggle('on', r > 1);
}
$('cRate').addEventListener('click', () => setRate({ 1: 2, 2: 4, 4: 8, 8: 16, 16: 1 }[FL.simRate]));

// ---------- ATC ----------
let atcT = 0;
function atcSay(a, text) {
  const who = a ? (a.mgq ? 'MOGADISHU' : a.name.toUpperCase()) + (FL.stage === 'air' || FL.stage === 'cruise' ? ' CONTROL' : ' TOWER') : 'ATC';
  $('atcWho').textContent = who; $('atcTxt').textContent = text; $('atcBubble').style.opacity = 1; atcT = performance.now() + 7000;
  const l = document.createElement('div'); const b = document.createElement('b'); b.textContent = who + ': '; l.append(b, document.createTextNode(text)); $('atcLog').prepend(l);
  if (SET.atcVoice && !muted && !paused) { try { const u = new SpeechSynthesisUtterance(text); u.rate = 1.08; u.pitch = 0.8; u.volume = 0.9; speechSynthesis.speak(u); } catch (e) {} }
}
function pilotSay(text) { const l = document.createElement('div'); const b = document.createElement('b'); b.textContent = 'YOU: '; l.append(b, document.createTextNode(text)); $('atcLog').prepend(l); }
function atcContext() {
  const here = nearestAirport(S.x, S.z), near = here.d < 9000 ? here.ap : null, alt = altNow(), dest = FL.on ? FL.to : null;
  const dDest = dest ? Math.hypot(dest.x - S.x, dest.z - S.z) : 1e9;
  const reqs = [];
  if (S.onGround && near) {
    const onRwy = Math.abs(wrapPi(S.psi - near.hdg)) < 0.3 || Math.abs(wrapPi(S.psi - near.hdg - Math.PI)) < 0.3;
    reqs.push(['push', 'Request pushback and start', () => `${FL.call}, pushback and start-up approved, facing ${near.mgq ? 'south-east' : 'the taxiway'}. Expect runway ${rwyNum(activeEnd(near))}.`]);
    reqs.push(['taxi', 'Request taxi', () => `${FL.call}, taxi to holding point runway ${rwyNum(activeEnd(near))}${near.mgq ? ' via Alpha' : ''}. QNH 1012.`]);
    reqs.push(['dep', 'Ready for departure', () => `${FL.call}, wind ${String(Math.round(windFrom)).padStart(3, '0')} at ${windKt} knots, runway ${rwyNum(activeEnd(near))}, cleared for take-off.`]);
    if (S.lastTouch && Math.abs(S.V) < 20) reqs.push(['gate', 'Request taxi to the gate', () => `${FL.call}, welcome to ${near.name}. Vacate the runway and taxi to the apron.`]);
    void onRwy;
  } else if (!S.onGround) {
    reqs.push(['climb', 'Request climb', () => { const fl = Math.round(Math.max(alt + 4000, ap.alt) / 1000) * 10; return `${FL.call}, climb and maintain ${fl >= 180 ? 'flight level ' + fl : fl * 100 + ' feet'}.`; }]);
    reqs.push(['desc', 'Request descent', () => `${FL.call}, descend to 3,000 feet${dest ? ', expect runway ' + rwyNum(activeEnd(dest)) + ' at ' + dest.name : ''}.`]);
    const tgt = dest && dDest < 60000 ? dest : near;
    if (tgt) reqs.push(['land', 'Request landing at ' + tgt.name, () => `${FL.call}, wind ${String(Math.round(windFrom)).padStart(3, '0')} at ${windKt} knots, runway ${rwyNum(activeEnd(tgt))}, cleared to land.`]);
  }
  return { near, reqs };
}
function openAtc() {
  const p = $('atcPanel'); p.hidden = !p.hidden; if (p.hidden) return; $('chk').hidden = true;
  const { near, reqs } = atcContext(); $('atcFreq').textContent = (near ? near.name.toUpperCase() + (near.mgq ? ' TOWER · 118.10' : ' TOWER · 119.70') : (inHorn(S.x, S.z) ? 'SOMALIA' : regName(S.x, S.z).toUpperCase()) + ' CONTROL · 125.20');
  const box = $('atcReqs'); box.innerHTML = '';
  for (const [k, label, fn] of reqs) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { pilotSay(label); setTimeout(() => atcSay(near, fn()), 900); FL.reqs = FL.reqs || {}; FL.reqs[k] = true; p.hidden = true; }; box.append(b); }
  if (!reqs.length) { const d = document.createElement('div'); d.textContent = 'Nothing to request right now.'; d.style.color = 'var(--mute)'; box.append(d); }
}
$('cAtc').addEventListener('click', () => { startAudio(); openAtc(); });
let atcAuto = {};
function atcAutoCalls() {
  if (!FL.on) return;
  const alt = altNow(), here = nearestAirport(S.x, S.z);
  if (!S.onGround && alt > 1500 && !atcAuto.dep) { atcAuto.dep = true; FL.stage = 'air'; atcSay(FL.from, `${FL.call}, contact ${FL.from.world ? GL.countryEn(FL.from.world.country) : 'Somalia'} Control on 125.2. Good flight.`); }
  if (!S.onGround && FL.to && Math.hypot(FL.to.x - S.x, FL.to.z - S.z) < 45000 && !atcAuto.app) { atcAuto.app = true; atcSay(FL.to, `${FL.call}, ${FL.to.name} approach, descend to 3,000 feet, expect runway ${rwyNum(activeEnd(FL.to))}.`); }
  if (S.onGround && S.lastTouch && Math.abs(S.V) < 15 && FL.to && here.ap === FL.to && here.d < FL.to.len / 2 + 2500 && !atcAuto.arr) { atcAuto.arr = true; atcSay(FL.to, `${FL.call}, welcome to ${FL.to.name}. Vacate the runway and taxi to the apron.`); }
  if (S.onGround && S.lastTouch && Math.abs(S.V) < 1 && FL.to && here.ap === FL.to && here.d < FL.to.len / 2 + 2500) finishFlight();
}

// ---------- checklists ----------
let chkPhase = '', chkLastPhase = '';
function checklist() {
  const alt = altNow(), kt = S.V * 1.944, A = acSpec(), climbing = !S.onGround && S.gam > 0.01;
  let ph;
  if (S.onGround && !S.lastTouch) ph = Math.abs(S.V) < 3 && S.parking ? 'Before start' : 'Before take-off';
  else if (S.onGround) ph = Math.abs(S.V) < 1 && S.parking ? 'Parking' : 'After landing';
  else if (HELI()) ph = climbing && alt < 1500 ? 'After take-off' : alt < 400 ? 'Landing' : 'Cruise';
  else if (S.gearDown && alt < 3000 && !climbing) ph = 'Landing';
  else if (!climbing && alt < 6000 && (FL.on ? Math.hypot(FL.to.x - S.x, FL.to.z - S.z) < 50000 : alt < 4000)) ph = 'Approach';
  else if (alt < 10000 && climbing) ph = 'After take-off';
  else ph = 'Cruise';
  const hItems = HELI() ? {
    'Before start': [['Rotor brake', 'OFF', true], ['Engines', 'RUNNING', S.engOn && S.n1 > 20], ['Rotor speed', '100%', S.n1 > 95]],
    'Before take-off': [['Rotor speed', '100%', S.n1 > 95], ['Area', 'CLEAR', true], ['Take-off clearance', 'RECEIVED', !FL.on || !!(FL.reqs && FL.reqs.dep)]],
    'After take-off': [['Speed', 'ABOVE 40 KT', kt > 40], ['Climb', 'POSITIVE', S.hvy > 0 || alt > 500]],
    'Cruise': [['Hover hold', 'OFF', !ap.on], ['Fuel', 'CHECK', !FL.on || S.fuel > FL.fuel0 * 0.1]],
    'Approach': [['Speed', 'BELOW 80 KT', kt < 80], ['Landing clearance', 'REQUESTED', !FL.on || !!(FL.reqs && FL.reqs.land)]],
    'Landing': [['Speed', 'BELOW 40 KT', kt < 40], ['Descent', 'BELOW 500 FPM', (S.hvy || 0) > -2.6]],
    'After landing': [['Collective', 'DOWN', S.thr < 0.1]],
    'Parking': [['Engines', 'OFF', !S.engOn]],
  } : null;
  const items = hItems ? hItems[ph] : {
    'Before start': [['Parking brake', 'SET', S.parking], ['Engines', 'RUNNING', S.engOn && S.n1 > 20], ['Beacon', 'ON', true], ['ATC clearance', 'RECEIVED', !FL.on || !!(FL.reqs && (FL.reqs.push || FL.reqs.taxi))]],
    'Before take-off': [['Flaps', '5–15', S.flapIdx >= 2 && S.flapIdx <= 3], ['Trim', 'SET 3–7', S.trim >= 3 && S.trim <= 7], ['Spoilers', 'STOWED', !S.spoiler], ['Parking brake', 'RELEASED', !S.parking], ['Take-off clearance', 'RECEIVED', !FL.on || !!(FL.reqs && FL.reqs.dep)]],
    'After take-off': [['Gear', 'UP', !S.gearDown], ['Flaps', 'UP above 2,000 ft', alt < 2000 || S.flapIdx === 0], ['Climb power', 'SET', S.thr > 0.6 || (ap.athr)]],
    'Cruise': [['Autopilot', 'ON', ap.on], ['Autothrottle', 'ON', ap.athr], ['Fuel', 'CHECK', !FL.on || S.fuel > FL.fuel0 * 0.1]],
    'Approach': [['Speed', 'BELOW 220 KT', kt < 220], ['Flaps', '15', S.flapIdx >= 3], ['Landing clearance', 'REQUESTED', !FL.on || !!(FL.reqs && FL.reqs.land)]],
    'Landing': [['Gear', 'DOWN, 3 GREEN', S.gearPos > 0.99], ['Flaps', '30 or 40', S.flapIdx >= 4], ['Speed', '≈ ' + (A.app.kt - 5) + ' KT', Math.abs(kt - (A.app.kt - 5)) < 15], ['Autopilot', 'OFF below 500 ft', alt > 500 || !ap.on]],
    'After landing': [['Spoilers', 'STOWED', !S.spoiler || Math.abs(S.V) > 20], ['Flaps', 'UP', S.flapIdx === 0], ['Taxi speed', 'BELOW 30 KT', kt < 30]],
    'Parking': [['Parking brake', 'SET', S.parking], ['Engines', 'OFF', !S.engOn]],
  }[ph];
  if (FL.on && chkLastPhase && chkLastPhase !== ph && chkPhase) FL.chkMissed = (FL.chkMissed || 0) + chkPhase;
  chkLastPhase = ph; chkPhase = items.filter(i => !i[2]).length;
  const done = items.length - chkPhase; $('cChk').querySelector('b').textContent = done + '/' + items.length; $('cChk').classList.toggle('on', done === items.length);
  if (!$('chk').hidden) $('chk').innerHTML = `<h4><span>${ph.toUpperCase()}</span><span>${done}/${items.length}</span></h4>` + items.map(([n, v, ok]) => `<div class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : ''}</i>${n}<span>${v}</span></div>`).join('');
}
$('cChk').addEventListener('click', () => { $('chk').hidden = !$('chk').hidden; if (!$('chk').hidden) $('atcPanel').hidden = true; });

// ---------- tutorial ----------
const LESSONS = {
  takeoff: { name: 'TAKE-OFF LESSON', start: 'runway', steps: [
    ['Welcome, captain!', 'This lesson teaches a take-off from Mogadishu. Follow each step; it moves on by itself.', () => tutClock > 4],
    ['Release the parking brake', isTouch ? 'Tap PARKING in the systems bar.' : 'Press B.', () => !S.parking, 'sPark'],
    ['Full power', isTouch ? 'Slide THR all the way up.' : 'Hold W, or press T for take-off power.', () => S.thr > 0.9, 'thrTrack'],
    ['Wait for rotate speed', () => `Keep straight on the centreline. At ${acSpec().vr} kt you will lift the nose.`, () => S.V * 1.944 > acSpec().vr - 4],
    ['Lift the nose', isTouch ? 'Hold UP, or push the stick up, until the wheels leave the ground.' : 'Hold ↓ gently until the wheels leave the ground.', () => !S.onGround, 'bUp'],
    ['Gear up', isTouch ? 'Tap GEAR.' : 'Press G.', () => !S.gearDown, 'sGear'],
    ['Climb to 2,000 ft', 'Keep the nose about 10° up. Watch the altitude tape on the right.', () => altNow() > 2000, 'alt'],
    ['Flaps up', isTouch ? 'Tap the − next to FLAPS until it shows 0.' : 'Press Z until the flaps show 0.', () => S.flapIdx === 0, 'sFlapUp'],
    ['Turn to heading 320°', isTouch ? 'Turn the yoke left. Level the wings when the heading tape shows 320.' : 'Hold ← to bank left; level the wings at 320°.', () => Math.abs(((S.psi * R2D - 320 + 540) % 360) - 180) < 12, 'hdg'],
    ['Turn on the autopilot', 'Open Autopilot and press AP. It will hold your height and heading.', () => ap.on, 'bAP'],
    ['Lesson complete!', 'Great flying. Try the landing lesson next from the menu.', () => tutClock > 6],
  ] },
  landing: { name: 'LANDING LESSON', start: 'landing', steps: [
    ['Final approach', 'You are lined up with runway 05. The plane is already set up; you keep it steady.', () => tutClock > 5],
    ['Hold the speed', () => `Keep about ${acSpec().app.kt - 5} kt with the throttle. More power = faster, less = slower.`, () => tutClock > 10, 'thrTrack'],
    ['Stay on the glide path', 'Aim at the runway numbers. Use UP/DOWN gently to keep a steady descent of about 700 fpm.', () => altNow() < 700],
    ['Check gear and flaps', 'Gear DOWN and flaps 30. They are already set; confirm on the systems bar.', () => S.gearDown && S.flapIdx >= 4, 'sGear'],
    ['Idle at 30 ft', 'When the voice says "Thirty", pull the throttle to idle and lift the nose slightly.', () => S.thr < 0.08 && altNow() < 120, 'thrTrack'],
    ['Touch down', 'Hold the nose a little up and let the plane settle onto the runway.', () => S.onGround],
    ['Stop the aircraft', isTouch ? 'Hold BRAKE and REVERSE until you stop.' : 'Hold Space (brakes) and Shift (reverse) until you stop.', () => Math.abs(S.V) < 2, 'sBrk'],
    ['Lesson complete!', 'Smooth work! Check your landing report.', () => tutClock > 6],
  ] },
};
let tut = null, tutClock = 0;
function startTutorial(k) {
  const L_ = LESSONS[k]; FL.on = false; reset(L_.start); tut = { k, i: 0 }; tutClock = 0; closePanels(); $('menuPanel') && ($('menuPanel').hidden = true);
  $('tutLesson').textContent = L_.name; $('tut').hidden = false; tutShow();
}
function tutShow() {
  document.querySelectorAll('.pulse').forEach(e => e.classList.remove('pulse'));
  const L_ = LESSONS[tut.k], st = L_.steps[tut.i]; $('tutStep').textContent = (tut.i + 1) + '/' + L_.steps.length;
  $('tutTitle').textContent = st[0]; $('tutText').textContent = typeof st[1] === 'function' ? st[1]() : st[1];
  $('tutDots').innerHTML = L_.steps.map((_, j) => `<i class="${j <= tut.i ? 'on' : ''}"></i>`).join('');
  if (st[3] && $(st[3])) $(st[3]).classList.add('pulse');
  speak(st[0]);
}
function tutUpdate(dt) {
  if (!tut || paused) return; tutClock += dt;
  const L_ = LESSONS[tut.k], st = L_.steps[tut.i];
  if (S.crashed) { $('tutTitle').textContent = 'Let\'s try again'; $('tutText').textContent = 'Choose the lesson again from the menu.'; return; }
  if (st[2]()) { tut.i++; tutClock = 0; if (tut.i >= L_.steps.length) { endTutorial(); return; } sfx('click'); tutShow(); }
}
function endTutorial() { tut = null; $('tut').hidden = true; document.querySelectorAll('.pulse').forEach(e => e.classList.remove('pulse')); }
$('tutSkip').addEventListener('click', () => { if (!tut) return; tut.i++; tutClock = 0; if (tut.i >= LESSONS[tut.k].steps.length) endTutorial(); else tutShow(); });
$('tutExit').addEventListener('click', endTutorial);

function opsUpdate(dt) {
  if (!paused && !S.crashed) fuelBurn(dt * FL.simRate);
  if (FL.simRate > 1 && (S.onGround || altNow() < 1200 || S.crashed)) setRate(1);
  atcAutoCalls(); checklist(); tutUpdate(dt);
  if (atcT && performance.now() > atcT) { $('atcBubble').style.opacity = 0; atcT = 0; }
  const f = $('cFuel'); f.hidden = S.fuel == null;
  if (S.fuel != null) { const pct = FL.fuel0 ? S.fuel / FL.fuel0 : 1; f.querySelector('b').textContent = Math.round(S.fuel).toLocaleString() + ' kg'; f.classList.toggle('low', pct < 0.15); f.classList.toggle('out', S.fuel <= 0); }
}


// ================= walk mode: the pilot can leave the aircraft and board another =================
const crewGeo = {};
function seatCrew(g, type) { // someone is visible behind the glass of jets and helicopters
  if (!AC[type].mil || type === 'c130' || type === 'c17') return; const heli = AC[type].heli, k = heli ? 'h' : 'j', P_ = g.userData.P;
  if (!crewGeo[k]) crewGeo[k] = crowdGeometry({ uniform: 'flight', head: 'helmet', mask: !heli, skin: 'brown' }, 'seat', { lod: 1 });
  const C = crewGeo[k], grp = new THREE.Group(), s = heli ? .88 : .80; for (const sx of heli ? [-1, 1] : [0]) { const m = new THREE.Mesh(C.geometry, C.material); m.scale.setScalar(s); m.position.set(heli ? sx * Math.abs(P_.eye.x) * 1.15 : 0, P_.eye.y - 1.72 * s - (heli ? .02 : .16), P_.eye.z + (heli ? .10 : .06)); m.castShadow = false; grp.add(m); for (const p of C.parts) { const q = new THREE.Mesh(p.geometry, p.material); q.scale.copy(m.scale); q.position.copy(m.position); grp.add(q); } } g.add(grp); P_.crew = grp;
}
let walk = null, pilot = null, welcomed = false, walkBody = null;
// the player's own pilot: designed in the PILOT screen, saved on this device
let PIL = { name: '', uniform: 'auto', head: 'auto', skin: 'brown', beard: 'stubble', hair: 'short', glasses: false };
try { Object.assign(PIL, JSON.parse(localStorage.getItem('jubbaPilot') || '{}')); } catch (e) {}
let PAX = { name: '', sex: 'm', face: 'shi', skin: 'brown', beard: 'stubble', hair: 'short', glasses: false, wear: 'civ', colour: '#8fb2d0' };
try { Object.assign(PAX, JSON.parse(localStorage.getItem('jubbaPax') || '{}')); } catch (e) {}
function paxLook() { const f = PAX.sex === 'f', av = FACES[f ? 'f' : 'm'].includes(PAX.face) ? PAX.face : f ? 'crw' : 'shi', c = PAX.colour; return f ? { sex: 'f', uniform: 'abaya', av, shirt: av === 'aba' ? '#1d1b22' : '#2c2733', scarf: c, c1: av === 'aba' ? '#' + new THREE.Color(c).multiplyScalar(.5).getHexString() : c, skin: PAX.skin, glasses: PAX.glasses } : { sex: 'm', uniform: 'civ', av, head: 'none', c1: av === 'shi' || av === 'kha' ? c : null, skin: PAX.skin, glasses: PAX.glasses }; }
let CRW = { name: '', sex: 'f', face: 'f0', skin: 'brown', beard: 'none', hair: 'short', glasses: false };
try { Object.assign(CRW, JSON.parse(localStorage.getItem('jubbaCrew') || '{}')); } catch (e) {}
function crewLook() { return CRW.sex === 'f' ? { sex: 'f', uniform: 'crew', face: CRW.face[0] === 'f' ? CRW.face : 'f0', skin: CRW.skin, glasses: CRW.glasses } : { sex: 'm', uniform: 'steward', head: 'none', face: CRW.face[0] === 'f' ? 'h1' : CRW.face, skin: CRW.skin, beard: CRW.beard, hair: CRW.hair, glasses: CRW.glasses }; }
function pilotLook(type = acType) { if (PIL.sex === 'f') return { sex: 'f', uniform: 'pilotf', head: PIL.head === 'auto' ? 'cap' : PIL.head, skin: PIL.skin, glasses: PIL.glasses }; const mil = AC[type].mil, jet = type === 'f16' || type === 'mig'; const uniform = PIL.uniform === 'auto' ? (mil ? 'flight' : 'captain') : PIL.uniform; return { ...PIL, uniform, head: PIL.head === 'auto' ? (jet ? 'helmet' : mil ? (AC[type].heli ? 'helmet' : 'headset') : 'cap') : PIL.head, mask: jet }; }
function getPilot() { if (pilot && !redress(pilot, pilotLook())) { const o = pilot; scene.remove(o); pilot = buildPerson(pilotLook()); pilot.position.copy(o.position); pilot.rotation.copy(o.rotation); pilot.visible = o.visible; scene.add(pilot); } if (!pilot) { pilot = buildPerson(pilotLook()); scene.add(pilot); } return pilot; }
const wkeys0 = () => { const m = Math.hypot(stick.x, stick.y), j = stick.active && m > .14 ? { x: stick.x, y: stick.y, m } : null; return { j, f: j ? j.y < -.22 : keys.has('KeyW') || keys.has('ArrowUp') || padPitch > 0, b: j ? j.y > .3 : keys.has('KeyS') || keys.has('ArrowDown') || padPitch < 0, l: !j && (keys.has('KeyA') || keys.has('ArrowLeft') || padRoll < 0), r: !j && (keys.has('KeyD') || keys.has('ArrowRight') || padRoll > 0), run: keys.has('ShiftLeft') || keys.has('ShiftRight') }; };
const wkeys = () => { const k = wkeys0(); if (J && J.car && isTouch) { k.f = k.f || carP.gas; k.b = k.b || carP.rev; k.brk = carP.brk; if (carP.st) { k.j = null; k.l = carP.st < 0; k.r = carP.st > 0; } } return k; };
const canExit = () => !walk && S.onGround && Math.abs(S.V) < 0.6 && !S.crashed;
function leaveSeat() { if (J.auto) return; if (S.onGround) { if (Math.abs(S.V) < 16) { S.V = 0; S.taxiOn = false; if (HELI()) S.hvx = S.hvz = 0; } return exitAircraft(); } if (acType !== 'b737') return openQuick(); J.leaveSeat(); }
function exitAircraft() {
  if (!canExit()) { toast(S.onGround ? 'Stop and set the parking brake first' : 'You can only leave on the ground', 2); return; }
  S.parking = true; S.thr = 0; S.engOn = false; ap.on = ap.athr = false; FL.simRate = 1;
  getPilot();
  const dl = P.door.clone(); const sd = dl.x > 0 ? 1 : -1; dl.x += 4 * sd; const d = plane.localToWorld(dl); pilot.position.set(d.x, 0.12, d.z); pilot.visible = true; walkBody = null;
  walk = { x: d.x, z: d.z, psi: S.psi, v: 0, ph: 0 };
  P.cockpit.visible = false;
  document.body.classList.add('walking'); camS.yaw = -sd; camS.dist = 7; camS.pitch = 0.22; camS.heading = walk.psi;
  if (camMode === 'cockpit') setCam('chase');
  toast('On foot. Walk to any aircraft door and press BOARD', 3.5);
}
function nearestDoor() {
  let best = null, bd = 6;
  for (const g of [plane, ...parked]) { if (!g.userData.P) continue; const d = g.localToWorld(g.userData.P.door.clone()), dist = Math.hypot(d.x - walk.x, d.z - walk.z); if (dist < bd) { bd = dist; best = g; } }
  return best;
}
function endWalk() { if (!walk) return; walk = null; if (pilot) pilot.visible = false; walkBody = null; document.body.classList.remove('walking', 'inhall'); camS.dist = camDist(); camS.pitch = 0.17; camS.heading = S.psi; }
function board() {
  if (!walk) return; const g = nearestDoor() || plane; if (J.trip || J.lvl) J.clear(); if (!walk && g !== plane) return; const nm_ = PIL.name ? 'Captain ' + PIL.name + ', w' : 'W';
  if (g !== plane) {
    const type = g.userData.acType, pos = g.position.clone(), heading = -g.rotation.y;
    if (g.userData.col) g.userData.col.h = -1e9;
    plane.userData.parked = true; parked.push(plane); if (P.landLight) P.landLight.intensity = 0; plane.userData.col = parkCollider(plane.position.x, plane.position.z);
    parked.splice(parked.indexOf(g), 1); scene.remove(g);
    useAircraft(type, true);
    Object.assign(S, newState(), { x: pos.x, z: pos.z, psi: (heading + Math.PI * 4) % (Math.PI * 2), parking: true, engOn: false, n1: 0, flapIdx: 0, flapDeg: 0, trim: 4.5 }); S.y = contactH(0, true);
    toast(nm_ + 'elcome aboard the ' + AC[type].name + '. Start the engines (ENGINES) when ready.', 4);
  } else toast('Back in the cockpit', 2);
  walk = null; if (pilot) pilot.visible = false; document.body.classList.remove('walking', 'inhall'); camS.dist = camDist(); camS.pitch = 0.17; camS.heading = S.psi;
}
function walkUpdate(dt) {
  if (!walk) return;
  const k = wkeys(), sp = k.run ? 4.2 : 1.8;
  if (k.l) walk.psi -= 2.2 * dt; if (k.r) walk.psi += 2.2 * dt;
  // the round stick: the person turns and walks the way the thumb points, seen from the camera
  if (k.j) { const to = camS.heading + camS.yaw + Math.atan2(k.j.x, -k.j.y); walk.psi += wrapPi(to - walk.psi) * Math.min(1, dt * 9); walk.jt = 1; } else if (k.f || k.b || k.l || k.r) walk.jt = 0; walk.j = k.j;
  const top = walk.hall || J.level() ? 2.6 : 4.4, tv = k.j ? (k.j.m < .82 ? .7 + k.j.m * 1.1 : 1.6 + (k.j.m - .82) / .18 * (top - 1.6)) : k.f ? sp : k.b ? -1.2 : 0; walk.v += (tv - walk.v) * Math.min(1, dt * 8);
  const nx = walk.x + Math.sin(walk.psi) * walk.v * dt, nz = walk.z - Math.cos(walk.psi) * walk.v * dt;
  { const hy = 1 + J.level(), free = (x, z) => !W.hitBox(x, hy, z, 0.35, true, true) && !env.isWater(x, z); if (free(nx, nz)) { walk.x = nx; walk.z = nz; } else if (free(nx, walk.z)) walk.x = nx; else if (free(walk.x, nz)) walk.z = nz; }
  walk.ph += Math.abs(walk.v) * dt * 3.2;
  const jf = J.floor(walk.x, walk.z), body = walkBody || pilot; walk.y = jf !== null ? jf : Math.max(W.isPaved(walk.x, walk.z) ? 0.12 : 0.04, floorY(walk.x, walk.z));
  body.position.set(walk.x, walk.y, walk.z); body.rotation.y = -walk.psi;
  body.userData.person.update(dt, walk.v);
  const door = nearestDoor(); $('wBoard').disabled = false; const wb = door && door !== plane ? 'BOARD ' + AC[door.userData.acType].short : 'GET IN'; if ($('wBoard').textContent !== wb) $('wBoard').textContent = wb;
  const hall = inTerminal(walk.x, walk.z); $('wLoc').textContent = (PIL.name ? 'Capt. ' + PIL.name + ' · ' : '') + (J.place(walk.x, walk.z) || hall || placeName(walk.x, walk.z));
  if (hall !== walk.hall) { if (hall && !walk.hall) { if (!welcomed) { welcomed = true; toast('Welcome to Aden Adde International Airport · Ku soo dhowow Muqdisho', 4); speak('Welcome to Aden Adde International Airport, Mogadishu'); } camS.dist = Math.min(camS.dist, 4.2); } walk.hall = hall; document.body.classList.toggle('inhall', !!hall); $('wTerm').textContent = hall ? 'TO AIRCRAFT' : 'TERMINAL'; }
}
const jLobby = () => { const p = J.place(walk.x, walk.z); return p && p.endsWith('Lobby'); };
function placeName(x, z) { if (W.inAirport(x, z)) return 'Aden Adde International'; let best = null, bd = 2600; for (const d of W.DISTRICTS) { const dd = Math.hypot(d.x - x, d.z - z); if (dd < bd) { bd = dd; best = d.name; } } if (best) return best; const t = S2.TOWNS.find(q => Math.hypot(q.x - x, q.z - z) < q.r * 1.25 + 1500); return t ? t.name : 'Mogadishu'; }
function walkCamera(dt) {
  if (walk.jt) { if (walk.j) camS.heading += wrapPi(walk.psi - camS.heading - camS.yaw) * Math.min(1, dt * 1.15 * Math.max(0, .35 - walk.j.y)); } else camS.heading += wrapPi(walk.psi - camS.heading) * Math.min(1, dt * 3);
  const yaw = camS.heading + Math.PI + camS.yaw, el = camS.pitch; const lv = J.level(), roomy = 2.45; let d = camS.dist; for (let q = .8; q <= camS.dist; q += .4) if (W.hitBox(walk.x + Math.sin(yaw) * Math.cos(el) * q, lv + Math.max(0.6, 1.6 + Math.sin(el) * q), walk.z - Math.cos(yaw) * Math.cos(el) * q, .3, true, true)) { d = Math.max(.7, q - .4); break; }
  const fy = walk.y || 0; camera.position.set(walk.x + Math.sin(yaw) * Math.cos(el) * d, clamp(1.6 + Math.sin(el) * d, 0.6, lv ? roomy : jLobby() ? 3.9 : walk.hall ? walk.hall[0] === 'A' ? 5 : 7 : 99) + fy, walk.z - Math.cos(yaw) * Math.cos(el) * d);
  camera.up.set(0, 1, 0); camera.lookAt(walk.x, 1.5 + fy, walk.z); camera.fov = camera.aspect < 1 ? 74 : 60; camera.near = 0.1; camera.updateProjectionMatrix();
  const sk = skyMat.userData.mesh; sk.position.copy(camera.position); sk.scale.setScalar(camera.far * 0.8);
  P.cockpit.visible = false;
}


// ================= main menu & settings =================
let menuOpen = false;
function openMenu() { airlineUi(); menuOpen = true; closePanels(); $('garagePanel').hidden = true; $('menuPanel').hidden = false; $('hud').style.visibility = 'hidden'; if (!walk && S.onGround && Math.abs(S.V) < 1) {} document.querySelectorAll('#menuPanel [data-ac]').forEach(b => b.classList.toggle('on', b.dataset.ac === acType)); }
function closeMenu() { menuOpen = false; $('menuPanel').hidden = true; $('hud').style.visibility = ''; requestAnimationFrame(setupHud); }
// airline chips under the hangar: the jets change paint at once
function airlineUi() { const L = $('airL'); if (!L) return; const cur = SET.airline || 'jubba'; L.hidden = !JETS.includes(acType); if (!L.children.length) for (const a of AIRLINES) { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = `linear-gradient(115deg,${a.c1} 58%,${a.c2} 58%)`; b.append(i, a.name); b.dataset.al = a.id; b.setAttribute('data-raw', ''); b.addEventListener('click', () => { if ((SET.airline || 'jubba') === a.id) return; SET.airline = a.id; saveSet(); useAircraft(acType); updatePlane(0); }); L.append(b); } for (const b of L.children) { const on = b.dataset.al === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }
document.querySelectorAll('#menuPanel [data-ac]').forEach(b => b.addEventListener('click', () => { if (b.dataset.ac !== acType) { useAircraft(b.dataset.ac); reset('apron'); } document.querySelectorAll('#menuPanel [data-ac]').forEach(x => x.classList.toggle('on', x === b)); }));
const mtap = (id, f) => $(id).addEventListener('click', () => { startAudio(); f(); });
mtap('mFree', () => { closeMenu(); reset('runway'); });
mtap('mPlan', () => { closeMenu(); openPlanner(); });
mtap('mTutT', () => { closeMenu(); startTutorial('takeoff'); });
mtap('mTutL', () => { closeMenu(); startTutorial('landing'); });
mtap('mPilot', () => openPilot());
mtap('mSet', () => openSettings());
mtap('mLog', () => { openLog(); });
mtap('oMenu', () => { endWalk(); reset('apron'); openMenu(); });
mtap('oSet', () => openSettings());
function segSync(id, attr, val) { document.querySelectorAll('#' + id + ' button').forEach(b => b.classList.toggle('on', b.dataset[attr] === String(val))); }
function openSettings() {
  segSync('qSeg2', 'q', Q); segSync('shSeg', 'v', SET.shadows && Q !== 'low' ? 1 : 0); segSync('clSeg', 'v', SET.clouds ? 1 : 0); segSync('bdSeg', 'v', cityMesh.visible ? 1 : 0);
  segSync('todSeg2', 'tod', tod); segSync('wxSeg2', 'wx', wx); segSync('vcSeg', 'v', voiceOn ? 1 : 0); segSync('atSeg', 'v', SET.atcVoice ? 1 : 0); segSync('tcSeg2', 'tc', tcMode); segSync('ivSeg', 'v', SET.inv ? 1 : 0); segSync('ezSeg', 'v', SET.easy !== false ? 1 : 0); $('fsRow').hidden = !document.fullscreenEnabled || !!(window.JB && JB.side); segSync('fsSeg', 'v', document.fullscreenElement ? 1 : 0);
  $('volR').value = SET.volume; $('setPanel').hidden = false;
}
// ---------- the garage ----------
let gCar = CARS[0], gCol = null, gAt = 'MGQ'; const GCITY = ['MGQ', 'DXB', 'LHR', 'CDG', 'JFK', 'NBO', 'IST', 'HND', 'CPT', 'FCO'];
function openGarage() { const here = abroad(); const L = $('gaList'); L.innerHTML = ''; for (const c of CARS) { const b = document.createElement('button'), im = document.createElement('img'), n = document.createElement('b'), s = document.createElement('small'); im.src = 'cars/' + c.id + '.jpg'; im.alt = ''; im.loading = 'lazy'; im.onerror = () => { im.style.background = c.col; im.removeAttribute('src'); }; n.textContent = c.name; s.textContent = both(c.kind[0], c.kind[1]); b.append(im, n, s); b.dataset.car = c.id; b.onclick = () => { gCar = c; gCol = null; garageSel(); }; L.append(b); }
  const P_ = $('gaAt'), ids = [...new Set([...(here ? [here.id] : []), ...GCITY])]; if (here) gAt = here.id; P_.innerHTML = ''; for (const id of ids) { const c = GL.CITY.find(q => q.id === id), b = document.createElement('button'); b.textContent = c ? cName(c) : both('Muqdisho', 'Mogadishu'); b.dataset.at = id; b.onclick = () => { gAt = id; garageSel(); }; P_.append(b); } $('garagePanel').hidden = false; garageSel(); }
function garageSel() { const c = gCar, col = gCol || c.col; document.querySelectorAll('#gaList button').forEach(b => b.classList.toggle('on', b.dataset.car === c.id)); document.querySelectorAll('#gaAt button').forEach(b => b.classList.toggle('on', b.dataset.at === gAt)); $('gaPic').src = 'cars/' + c.id + '.jpg'; $('gaN').textContent = c.name; $('gaK').textContent = both(c.kind[0], c.kind[1]); $('gaS').replaceChildren(...[[c.hp.toLocaleString('en') + ' hp', both('awood', 'power')], [c.t100.toFixed(1) + ' s', '0–100 km/h'], [c.top + ' km/h', both('ugu badan', 'top speed')]].map(([a, b]) => { const e = document.createElement('div'), s = document.createElement('small'); s.textContent = b; e.append(a, s); return e; })); $('gaC').replaceChildren(...[c.col, ...COLOURS.filter(q => q !== c.col)].map(q => { const b = document.createElement('button'); b.style.background = q; b.setAttribute('aria-label', q); b.classList.toggle('on', q === col); b.onclick = () => { gCol = q; garageSel(); }; return b; })); $('gaGo').textContent = both('Wad gaariga', 'Drive it'); }
function startCar(c, at, col) {
  const spec = { ...c, colour: col || undefined }, city = GL.CITY.find(q => q.id === at); closePanels(); $('garagePanel').hidden = true; if (menuOpen) closeMenu(); startAudio(); toast(both('Gaariga waa la diyaarinayaa…', 'Getting the car ready…'), 3);
  setTimeout(() => { let x, z, psi; if (city) { globe.update(city.ax, city.az, 0); globe.build(city); reset({ name: city.name, ap: city.ap }); wT = 0; const st = globe.streetOf(city), R = st.roads.filter(q => q[4] < 40 || st.roads.length < 3).map(q => ({ q, l: Math.hypot(q[2] - q[0], q[3] - q[1]), m: Math.hypot((q[0] + q[2]) / 2, (q[1] + q[3]) / 2) })).sort((a, b) => (b.l - b.m * 2) - (a.l - a.m * 2)); const free = ({ q }) => { const l = Math.hypot(q[2] - q[0], q[3] - q[1]), a = Math.hypot(q[0], q[1]) > Math.hypot(q[2], q[3]) ? [q[0], q[1], q[2], q[3]] : [q[2], q[3], q[0], q[1]], ux = (a[2] - a[0]) / l, uz = (a[3] - a[1]) / l; for (let s = l * .12; s < l * .12 + 170; s += 3) if (st.hit(a[0] + ux * s - uz * 5.4, a[1] + uz * s + ux * 5.4, 1.5)) return false; return l > 200; }, { q } = R.find(free) || R[0], t = Math.hypot(q[0], q[1]) > Math.hypot(q[2], q[3]) ? [q[0], q[1], q[2], q[3]] : [q[2], q[3], q[0], q[1]]; psi = Math.atan2(t[2] - t[0], -(t[3] - t[1])); x = city.x + lerp2(t[0], t[2], .12) + Math.cos(psi) * 5.4; z = city.z + lerp2(t[1], t[3], .12) + Math.sin(psi) * 5.4; }
    else { reset('apron'); const segs = []; for (const s of W.STREETS) for (let i = 1; i < s.pts.length; i++) { const l = Math.hypot(s.pts[i].x - s.pts[i - 1].x, s.pts[i].z - s.pts[i - 1].z); if (l > 70) segs.push([s.pts, i, l + (/mak/i.test(s.name) ? 120 : 0)]); } segs.sort((a, b) => b[2] - a[2]); let P2 = W.STREETS[0].pts; const at2 = (k, off) => { const a = P2[k - 1], b = P2[k]; psi = Math.atan2(b.x - a.x, -(b.z - a.z)); x = a.x + Math.cos(psi) * off; z = a.z + Math.sin(psi) * off; for (let q = -3; q < 66; q += 2) if (W.hitBox(x + Math.sin(psi) * q, 1, z - Math.cos(psi) * q, 1.25, true, true)) return false; return true; }; all: for (const [pts, k] of segs) { P2 = pts; for (const off of [3.4, 2.4, 4.4, 1.8]) if (at2(k, off)) break all; } if (cityMesh) cityMesh.update(x, z, 60); }
    setCam('chase'); J.startCar(spec, x, z, psi); toast(c.name + ' ' + both('waa diyaar.', 'is ready.') + ' ' + (isTouch ? both('Kubbadda hore u riix si aad u socoto.', 'Push the ball up to go.') : 'W A S D'), 4); }, 60);
}
const lerp2 = (a, b, t) => a + (b - a) * t;
$('gaGo').addEventListener('click', () => startCar(gCar, gAt, gCol)); mtap('mCars', openGarage); $('gaX').addEventListener('click', () => { $('garagePanel').hidden = true; });
mtap('mWorld', () => { closeMenu(); openWorld(); });
const segOn = (id, f) => document.querySelectorAll('#' + id + ' button').forEach(b => b.addEventListener('click', () => { f(b.dataset); openSettings(); }));
segOn('qSeg2', d => { if (d.q !== Q) setQuality(d.q); });
segOn('shSeg', d => { const on = d.v === '1'; if (on && Q === 'low') return toast('Shadows need Medium or High quality', 2); if (on !== SET.shadows) { SET.shadows = on; saveSet(); try { location.reload(); } catch (e) {} } });
segOn('clSeg', d => { SET.clouds = d.v === '1'; saveSet(); applyEnv(); });
segOn('bdSeg', d => { if ((d.v === '1') !== cityMesh.visible) toggleBld(); });
segOn('todSeg2', d => setTod(d.tod)); segOn('wxSeg2', d => setWeather(d.wx));
segOn('vcSeg', d => { voiceOn = d.v === '1'; }); segOn('atSeg', d => { SET.atcVoice = d.v === '1'; saveSet(); });
segOn('tcSeg2', d => setTC(d.tc)); segOn('ivSeg', d => { SET.inv = d.v === '1'; saveSet(); }); segOn('ezSeg', d => { SET.easy = d.v === '1'; saveSet(); }); segOn('fsSeg', d => { SET.full = d.v === '1'; saveSet(); goFull(SET.full); });
$('volR').addEventListener('input', e => { SET.volume = +e.target.value; saveSet(); });
$('sMore').addEventListener('click', () => { $('sys').classList.toggle('expanded'); $('sMore').lastChild.textContent = $('sys').classList.contains('expanded') ? 'Less' : 'More'; });
// ---- pilot designer ----
const FACE_N = [['shi', 'Shirt · Shaati'], ['den', 'Denim · Jiinis'], ['afr', 'Jacket · Jaakad'], ['kha', 'Khamiis'], ['sui', 'Suit']], FACE_F = [['crw', 'Hijab · Shaal'], ['aba', 'Abaya · Cabaayad']];
const PK = { sex: [['m', 'Man · Nin'], ['f', 'Woman · Naag']], face: [], wear: [['civ', 'Shirt · Shaati'], ['khamis', 'Khamiis'], ['suit', 'Suit'], ['dark', 'Black abaya']], colour: ['#8fb2d0', '#eef0ee', '#2f6f5b', '#7a3038', '#c9a24a', '#6b2f52', '#22262d', '#c98f97'].map(c => [c, '']), uniform: [['auto', 'Automatic'], ['captain', 'Captain white'], ['navy', 'Navy jacket'], ['flight', 'Flight suit'], ['desert', 'Desert suit'], ['army', 'SNA army']], head: [['auto', 'Automatic'], ['cap', 'Captain cap'], ['headset', 'Headset'], ['helmet', 'Flight helmet'], ['none', 'None']],
  skin: Object.keys(SKINS).map(k => [k, '']), beard: [['none', 'Clean'], ['stubble', 'Stubble'], ['full', 'Full beard']], hair: [['short', 'Short'], ['curly', 'Curly'], ['shaved', 'Shaved'], ['grey', 'Grey']], glasses: [[false, 'Off'], [true, 'On']] };
let pilYaw = .35, pilDrag = null, pilWasMenu = false;
const savePil = () => { try { localStorage.setItem('jubbaPilot', JSON.stringify(PIL)); localStorage.setItem('jubbaPax', JSON.stringify(PAX)); localStorage.setItem('jubbaCrew', JSON.stringify(CRW)); } catch (e) {} };
const LK = () => lookRole === 'pax' ? PAX : lookRole === 'crew' ? CRW : PIL;
function buildPil() { document.querySelectorAll('#pilotPanel [data-pk]').forEach(d => { const k = d.dataset.pk, L = LK(), f = L.sex === 'f', pax = lookRole === 'pax'; d.innerHTML = ''; const show = k === 'uniform' ? lookRole === 'pilot' && !f : k === 'head' ? lookRole === 'pilot' : k === 'wear' || k === 'beard' || k === 'hair' ? false : k === 'colour' ? pax && !['den', 'afr', 'sui'].includes(L.face) : k === 'face' ? pax : true; d.hidden = !show; if (d.previousElementSibling) d.previousElementSibling.hidden = !show; if (!show) return;
  let O = k === 'face' ? (f ? FACE_F : FACE_N) : PK[k]; if (k === 'wear') O = O.filter(([v]) => f ? v !== 'khamis' : v !== 'dark').map(([v, n]) => f && v === 'civ' ? [v, 'Abaya'] : f && v === 'suit' ? [v, 'Navy abaya'] : [v, n]);
  for (const [v, n] of O) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.textContent = n; if (k === 'skin') { b.style.background = `rgb(${SKINS[v].map(c => Math.min(255, c * 1.25 | 0))})`; b.setAttribute('aria-label', 'Skin tone ' + v); } if (k === 'colour') { b.style.background = v; b.setAttribute('aria-label', 'Colour ' + v); } b.addEventListener('click', () => { L[k] = v; if (k === 'sex') { L.face = v === 'f' ? 'crw' : 'shi'; buildPil(); } if (k === 'face') buildPil(); savePil(); syncPil(); dressPil(); }); d.append(b); } }); syncPil(); }
let model = null;
function dressPil() { const o = lookRole === 'pax' ? paxLook() : lookRole === 'crew' ? crewLook() : pilotLook(); if (!model || !redress(model, { glasses: false, head: 'none', ...o })) { const p = model; model = buildPerson(o); if (p) { model.position.copy(p.position); scene.remove(p); } scene.add(model); } if (renderer.shadowMap.enabled) model.traverse(m => { if (m.isMesh) m.castShadow = true; }); J.redress(); if (pilot) getPilot(); }
function syncPil() { const L = LK(); document.querySelectorAll('#pilotPanel [data-pk]').forEach(d => { const k = d.dataset.pk; d.querySelectorAll('button').forEach(b => { const on = b.dataset.v === String(L[k] ?? (k === 'sex' ? 'm' : k === 'face' ? (L.sex === 'f' ? 'crw' : 'shi') : '')); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }); }
function openPilot(r = 'pilot') { lookRole = r; pilotOpen = true; pilWasMenu = menuOpen; $('menuPanel').hidden = true; $('hud').style.visibility = 'hidden'; $('pilName').value = LK().name || ''; $('pilH').textContent = r === 'pax' ? 'Design your passenger' : r === 'crew' ? 'Design your crew member' : 'Design your pilot'; $('pilS').textContent = r === 'pax' ? 'Naqshadee rakaabkaaga · drag to turn' : r === 'crew' ? 'Naqshadee shaqaalaha · drag to turn' : 'Naqshadee duuliyahaaga · drag to turn'; $('pilSalute').textContent = r === 'pilot' ? 'Salute' : 'Wave'; buildPil(); dressPil(); model.visible = true; const d = P.door.clone(); d.x -= 9.5; d.z -= 4.5; const p = plane.localToWorld(d); model.position.set(p.x, W.isPaved(p.x, p.z) ? .12 : .04, p.z); model.userData.person.mode = 'idle'; model.userData.person.look = 0; $('pilotPanel').hidden = false; }
function closePilot() { pilotOpen = false; $('pilotPanel').hidden = true; if (model) model.visible = false; if (pilWasMenu) openMenu(); else $('hud').style.visibility = ''; }
$('pilName').addEventListener('input', e => { LK().name = e.target.value.replace(/[<>]/g, '').slice(0, 22); savePil(); }); $('pilName').addEventListener('keydown', e => e.stopPropagation());
$('pilDone').addEventListener('click', closePilot); $('pilSalute').addEventListener('click', () => { model.userData.person.salute = 2.4; });
canvas.addEventListener('pointerdown', e => { if (pilotOpen) pilDrag = [e.clientX, pilYaw]; }); addEventListener('pointermove', e => { if (pilotOpen && pilDrag) pilYaw = pilDrag[1] + (e.clientX - pilDrag[0]) * .012; }); addEventListener('pointerup', () => { pilDrag = null; });
function pilotCamera(dt) {
  const base = -plane.rotation.y ? plane.rotation.y : 0, out = base + Math.PI / 2, port = camera.aspect < 1, x = model.position.x, z = model.position.z, fx = -Math.sin(out), fz = -Math.cos(out), D = port ? 7.3 : 3.7;
  model.rotation.y = out + pilYaw; model.userData.person.update(dt, 0);
  camera.position.set(x + fx * D, port ? .95 : 1.45, z + fz * D); camera.up.set(0, 1, 0); const rx = -fz, rz = fx, off = port ? 0 : .78; camera.lookAt(x + rx * off, port ? -.16 : 1.02, z + rz * off); camera.fov = 34; camera.near = .1; camera.updateProjectionMatrix();
  const sk = skyMat.userData.mesh; sk.position.copy(camera.position); sk.scale.setScalar(camera.far * 0.8); P.cockpit.visible = false; camS.heading = out;
}
// ---- take any other aircraft while on foot ----
function openSwap() { const L = $('swapList'); L.innerHTML = ''; for (const k of Object.keys(AC)) { const pk = parked.filter(g => g.userData.acType === k).map(g => [Math.hypot(g.position.x - walk.x, g.position.z - walk.z), g]).sort((x, y) => x[0] - y[0])[0], b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); n.textContent = AC[k].name; s.textContent = k === acType && (!pk || pk[0] > 600) ? 'You arrived in this one' : pk ? 'Parked ' + (pk[0] < 1000 ? Math.round(pk[0]) + ' m' : (pk[0] / 1000).toFixed(1) + ' km') + ' away' : 'Not at this airport'; b.append(n, s); b.disabled = !pk; b.addEventListener('click', () => { $('swapPanel').hidden = true; const d = pk[1].localToWorld(pk[1].userData.P.door.clone()); walk.x = d.x; walk.z = d.z; board(); }); L.append(b); } $('swapPanel').hidden = false; }
// ---- switch aircraft or role at any moment, on the ground or in the air
function openQuick() { closePanels(); const L = $('quickList'); L.innerHTML = ''; document.querySelectorAll('#menuPanel .hcard').forEach(h => { const b = h.cloneNode(true), k = h.dataset.ac; b.removeAttribute('data-ac'); b.classList.toggle('on', k === acType); b.addEventListener('click', () => { $('quickPanel').hidden = true; switchTo(k); }); L.append(b); }); $('quickS').textContent = walk ? 'You are on foot · Lugta ayaad ku socotaa' : J.auto || J.trip ? 'You are on a trip · Safar ayaad ku jirtaa' : S.onGround ? 'You take over right here · Halkan ayaad ka bilaabaysaa' : 'You take over in the air, at this height · Hawada ayaad ka bilaabaysaa'; $('qExit').hidden = !!walk || J.busy() || !!J.auto || !S.onGround; $('quickPanel').hidden = false; }
function switchTo(type) {
  const busy = walk || J.busy() || J.auto || J.trip, was = { x: S.x, y: S.y, z: S.z, psi: S.psi, V: S.V, g: S.onGround, cr: S.crashed }; if (busy) { J.clear(); endWalk(); } if (type === acType && !busy && !was.cr) return;
  useAircraft(type); if (typeof FL !== 'undefined') { FL.on = false; FL.simRate = 1; } role = 'pilot'; setRole('pilot'); S.fuel = null;
  if (busy || was.cr || (was.g && stand && Math.hypot(was.x - stand.x, was.z - stand.z) < 45)) { reset('apron'); } else if (was.g) { S.x = was.x; S.z = was.z; if (env.hitBuilding(was.x, contactH(0, true), was.z)) reset('apron'); else { Object.assign(S, newState(), { x: was.x, z: was.z, psi: was.psi, parking: false, thr: 0, flapIdx: 0, flapDeg: 0, trim: 4.5, engOn: true, n1: HELI() ? 100 : 22, hvx: undefined }); S.y = contactH(0, true); } }
  else { const h = Math.max(was.y, 260); if (HELI()) { const v = Math.min(50, was.V || 40); Object.assign(S, newState(), { x: was.x, z: was.z, y: h, psi: was.psi, onGround: false, parking: false, V: v, hvx: Math.sin(was.psi) * v, hvz: -Math.cos(was.psi) * v, hvy: 0, n1: 100, flapIdx: 0, flapDeg: 0, trim: 0, thr: 1 / HELIS[type].lift }); } else { const C = acSpec().cruise; Object.assign(S, newState(), { x: was.x, z: was.z, y: h, psi: was.psi, onGround: false, parking: false, V: C.kt / 1.944, gam: 0, th: C.trim * D2R, flapIdx: 0, flapDeg: 0, trim: C.trim, thr: C.thr, n1: C.n1, gearDown: false, gearPos: 0 }); } }
  ap.on = ap.athr = false; ap.gamI = 0; $('mcp').hidden = true; $('hud').classList.remove('mcpOpen'); called.clear(); repShown = true; repArmed = null; lastTouchSeen = null; wasGround = wasGr = S.onGround; camS.heading = S.psi; resetView(); updatePlane(0); prefill(); toast(AC[type].name, 2);
}
tap('qMenu', () => { $('quickPanel').hidden = true; J.clear(); endWalk(); reset('apron'); openMenu(); }); tap('qExit', () => { $('quickPanel').hidden = true; leaveSeat(); }); tap('qTerm', () => { $('quickPanel').hidden = true; $('mTerm').click(); });
for (const [id, r] of [['qPax', 'pax'], ['qCrew', 'crew']]) tap(id, () => { $('quickPanel').hidden = true; J.clear(); endWalk(); reset('apron'); openMenu(); setRole(r); });
// jump between the aircraft and the terminal
function goTerminal(X, Z, a) { const p = termXZ(X, Z); walk.x = p.x; walk.z = p.z; walk.psi = RWH + a; walk.v = 0; camS.heading = walk.psi; camS.yaw = 0; camS.pitch = .12; camS.dist = 4.2; }
function toggleTerminal() { if (!walk) return; if (walk.hall) { const d = plane.localToWorld(P.door.clone().add(new THREE.Vector3(-5, 0, 0))); walk.x = d.x; walk.z = d.z; walk.psi = S.psi + Math.PI / 2; camS.heading = walk.psi; camS.yaw = -.5; camS.dist = 7; toast('Back at your aircraft', 1.6); } else goTerminal(7.5, -44, -Math.PI / 2 + Math.PI); }
tap('wTerm', toggleTerminal);
let role = 'pilot', lookRole = 'pilot';
function setRole(r) { role = r; document.querySelectorAll('#roleSeg button').forEach(b => { b.classList.toggle('on', b.dataset.role === r); b.setAttribute('aria-pressed', b.dataset.role === r); }); $('pilotMenu').hidden = r !== 'pilot'; $('paxMenu').hidden = r === 'pilot'; document.querySelectorAll('#paxMenu [data-for]').forEach(b => { b.hidden = b.dataset.for !== r; }); }
document.querySelectorAll('#roleSeg button').forEach(b => b.addEventListener('click', () => setRole(b.dataset.role)));
{ let city = 'Hargeisa'; const c = $('pxCity'); for (const n of ['Hargeisa', 'Kismayo', 'Garowe', 'Bosaso', 'Galkayo', 'Baidoa', 'Beledweyne', 'Berbera']) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.classList.toggle('on', n === city); b.addEventListener('click', () => { city = n; c.querySelectorAll('button').forEach(q => q.classList.toggle('on', q === b)); }); c.append(b); }
  mtap('pxArr', () => J.startTrip('arr', city)); mtap('pxDep', () => J.startTrip('dep', city)); mtap('pxHere', () => J.startTrip('here')); mtap('pxWork', () => J.startTrip('crew', city)); mtap('pxLook', () => openPilot(role)); mtap('pxSet', () => openSettings()); }
mtap('mTerm', () => { closeMenu(); endWalk(); reset('apron'); exitAircraft(); if (walk) { goTerminal(7.5, -52, Math.PI / 2); toast('Walk in through the doors · Gudaha u gal terminal-ka', 3.5); } });
tap('wSwap', () => { if (walk) openSwap(); });
// floating labels over the doors of nearby aircraft
const tags = new Map();
function doorTags() {
  for (const [g, s] of tags) if (!walk || !g.parent) s.visible = false; if (!walk) return;
  for (const g of [plane, ...parked]) { const d = Math.hypot(g.position.x - walk.x, g.position.z - walk.z); let s = tags.get(g); if (d > 140) { if (s) s.visible = false; continue; }
    if (!s) { const c = document.createElement('canvas'); c.width = 320; c.height = 96; const x = c.getContext('2d'); x.fillStyle = 'rgba(6,20,38,.88)'; x.beginPath(); x.roundRect(4, 4, 312, 66, 18); x.fill(); x.beginPath(); x.moveTo(146, 68); x.lineTo(174, 68); x.lineTo(160, 90); x.fill(); x.fillStyle = '#fff'; x.font = '700 34px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(AC[g.userData.acType].short, 160, 38); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false, toneMapped: false })); s.renderOrder = 20; s.center.set(.5, 0); scene.add(s); tags.set(g, s); }
    const p = g.localToWorld(g.userData.P.door.clone()), k = clamp(Math.hypot(p.x - camera.position.x, p.z - camera.position.z) * .085, .6, 8); s.position.set(p.x, 2.5, p.z); s.scale.set(k * 1.5, k * .45, 1); s.visible = d > 3 || g !== plane; }
}
// aircraft waiting at the regional airports, created when you get close
const regDone = new Set(); let regT = 0;
const STAND2 = W.rw(1600, 330), standDist = () => Math.hypot(plane.position.x - STAND2.x, plane.position.z - STAND2.z);
let wT = 0; const farOut = () => Math.abs(S.x) > 1200000 || Math.abs(S.z) > 1200000;
function worldTick(t) {
  if (t < wT) return; wT = t + .4; { const h = inHorn(S.x, S.z); nightLights.forEach(l => { l.visible = !!l.userData.on && h; }); } const f = farOut(); globe.update(S.x, S.z, S.y); ground.sea.position.x = Math.round(S.x / 1e5) * 1e5; ground.sea.position.z = Math.round(S.z / 1e5) * 1e5;
  if (sun.castShadow && (sun.shadow.intensity === 0) !== f) { sun.shadow.intensity = f ? 0 : 1; sun.shadow.autoUpdate = !f; } // shadow maps lose precision thousands of km from the origin
}
// start at any airport in the world
// arriving: a slow turn over the city, then down to the aircraft
let intro = null; const endIntro = () => { if (!intro) return; intro = null; document.body.classList.remove('cine'); $('cine').hidden = true; };
function startIntro(c) { intro = { c, t: 0, a: Math.atan2(c.ax - c.x, -(c.az - c.z)) + Math.PI * .62 }; $('cineN').textContent = cName(c); $('cineL').textContent = cLand(c) + (localTime(c.id) ? '  ·  ' + localTime(c.id) : ''); document.body.classList.add('cine'); $('cine').hidden = false; }
const ip = new THREE.Vector3(), iq = new THREE.Quaternion(), iv = new THREE.Vector3(), im4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
function introCamera(dt) { const I = intro, c = I.c; I.t += dt; const T1 = 6.2, T2 = 10, big = c.lm === 'supertall' ? 1.5 : 1, e = clamp(I.t / T1, 0, 1), a = I.a - e * .75, R = (1500 - 260 * e) * big, h = (430 - 90 * e) * big; ip.copy(camera.position); iq.copy(camera.quaternion); iv.set(c.x + Math.sin(a) * R, h, c.z - Math.cos(a) * R); const k = clamp((I.t - T1) / (T2 - T1), 0, 1), s = k * k * (3 - 2 * k); im4.lookAt(iv, camera.position.set(c.x, 110 * big, c.z), UP); camera.quaternion.setFromRotationMatrix(im4).slerp(iq, s); camera.position.copy(iv).lerp(ip, s); camera.position.y += Math.sin(Math.PI * s) * 160; camera.fov = 50 + 5 * s; camera.near = 1; camera.updateProjectionMatrix(); const sk = skyMat.userData.mesh; sk.position.copy(camera.position); if (I.t >= T2) endIntro(); }
addEventListener('pointerdown', e => { if (intro && intro.t > .5) { endIntro(); e.stopPropagation(); } }, true); addEventListener('keydown', () => { if (intro && intro.t > .5) endIntro(); }, true);
function goCity(c) { toast(both(c.so + ' waa la diyaarinayaa…', 'Preparing ' + c.name + '…'), 3); setTimeout(() => { wT = 0; globe.update(c.ax, c.az, 0); globe.build(c); reset({ name: c.name, ap: c.ap }); wT = 0; toast(both(c.so + ', ' + (GL.COUNTRY_SO[c.country] || c.country) + '. Biriigga fur oo kac.', c.name + ', ' + GL.countryEn(c.country) + '. Release the brake and take off.'), 5); if (camMode === 'chase' || camMode === undefined) startIntro(c); }, 60); }
// abroad, "runway" and "landing" mean the airport you are near, not Mogadishu
const abroad = () => { const q = nearestAirport(S.x, S.z); return q.ap.world && q.d < 150000 ? q.ap : null; };
function again(k) { const a = k === 'apron' ? null : abroad(); if (!a) return reset(k); $('endPanel').hidden = true; $('ctrlPanel').hidden = true; if (k === 'runway') return goCity(a.world); setCourse({ name: a.name, x: a.x, z: a.z }); S.crashed = null; jumpNear(); if (!HELI()) Object.assign(S, { gearDown: true, gearPos: 1, flapIdx: 4, flapDeg: 25 }); }
// skip the long cruise: appear on a straight approach to the place the course points at
function jumpNear() {
  if (!course || walk || J.busy()) return; const a = AIRPORTS.reduce((b, q) => { const d = Math.hypot(q.x - course.x, q.z - course.z); return d < 26000 && (!b || d < b.d) ? { q, d } : b; }, null), fuel = S.fuel, hdg = a ? activeEnd(a.q) : Math.atan2(course.x - S.x, -(course.z - S.z)), T0 = a ? threshold(a.q, hdg) : course, R = 24000;
  const x = T0.x - Math.sin(hdg) * R, z = T0.z + Math.cos(hdg) * R, y = a ? 1150 : 1500; globe.update(T0.x, T0.z, 0); reset('city', true); Object.assign(S, { x, z, y, psi: (hdg + Math.PI * 2) % (Math.PI * 2), fuel: fuel == null ? fuel : Math.max(fuel * .35, 600) }); if (HELI()) Object.assign(S, { hvx: Math.sin(hdg) * S.V, hvz: -Math.cos(hdg) * S.V });
  ap.hdg = Math.round(S.psi * R2D); ap.alt = Math.round(altNow() / 100) * 100; ap.spd = Math.round(S.V * 1.944 / 5) * 5; camS.heading = S.psi; locCur = null; wT = 0; resetView(); updatePlane(0); prefill(); atcAuto.dep = true;
  toast(both('Waad u dhowdahay ' + T(course.name) + '. Toos u soco, awoodda yaree, kadib deg.', 'Close to ' + course.name + '. Go straight, reduce power and land.'), 6);
}
function regionalParking(dt) { regT -= dt; if (regT > 0) return; regT = .7; const far = Q === 'low' ? 1500 : 3200; for (const g of parked) g.visible = Math.hypot(g.position.x - camera.position.x, g.position.y - camera.position.y, g.position.z - camera.position.z) < far; for (const t of S2.TOWNS) if (t.ap && !regDone.has(t.name) && Math.hypot(t.ap.x - S.x, t.ap.z - S.z) < 9000) { regDone.add(t.name); const types = [['atr', -120], ['uh', 10], ['mi17', 80]]; for (const [ty, u] of types) { const g = makePlane(ty), s = Math.sin(t.ap.hdg), c = Math.cos(t.ap.hdg); g.userData.parked = true; g.position.set(t.ap.x - c * 200 + s * u, GH + GEAR_H, t.ap.z - s * 200 - c * u); g.rotation.y = -(t.ap.hdg + Math.PI / 2); scene.add(g); parked.push(g); if (renderer.shadowMap.enabled) g.traverse(o => { if (o.isMesh) o.castShadow = !o.material.transparent; }); g.userData.col = parkCollider(g.position.x, g.position.z, AC[ty].heli ? .45 : 1); } break; } }
let menuNT = -9, menuNdc = 0;
function menuCamera(t) {
  // front quarter of the aircraft, swinging slowly; the F-16 stands in its shelter, so it is seen through the door
  const f = S.psi + (acType === 'f16' ? .2 + .12 * Math.sin(t * .11) : .72 + .4 * Math.sin(t * .11)), a = Math.PI - f, r = { atr: 30, bizjet: 33, vip: 15, b737: 42, b777: 78, a380: 88, c130: 44, c17: 62, mig: 20, f16: 25, mi17: 26, uh: 19, scout: 13 }[acType] || 36;
  camera.position.set(S.x + Math.sin(a) * r, (acType === 'f16' ? 4 : 7) + Math.sin(t * 0.13) * (acType === 'f16' ? .8 : 2), S.z + Math.cos(a) * r); camera.up.set(0, 1, 0);
  camera.lookAt(S.x, 3, S.z); camera.fov = 50; camera.near = 0.5; camera.updateProjectionMatrix();
  // the aircraft stands in the free space beside the menu, not behind it
  if (t - menuNT > .4 || t < menuNT) { menuNT = t; const b = document.querySelector('#menuPanel .mm').getBoundingClientRect(); menuNdc = innerWidth > innerHeight && b.width ? clamp((b.right + innerWidth) / innerWidth - 1, 0, .5) : 0; }
  if (menuNdc) camera.rotateOnWorldAxis(UP, Math.atan(menuNdc * camera.aspect * Math.tan(25 * Math.PI / 180)));
  const sk = skyMat.userData.mesh; sk.position.copy(camera.position); sk.scale.setScalar(camera.far * 0.8); P.cockpit.visible = false;
}

function updTroopBtn() {
  const b = $('sTroop'); if (!b || !troops) return; const cap = TROOP_CAP[acType] || 0;
  document.body.classList.toggle('troopy', cap > 0); if (!cap) return;
  const n = troops.st.aboard, air = !S.onGround, lab = air ? (n ? 'Rope ' + n : 'Empty') : (n || troops.st.veh ? 'Unload ' + n : 'Load ' + cap);
  if (b.lastChild.textContent !== lab) b.lastChild.textContent = lab; b.classList.toggle('on', n > 0);
}
function troopAction() {
  if (!troops) return; const cap = TROOP_CAP[acType] || 0; if (!cap) return toast('Troops ride in the C-130, C-17, Mi-17 and Black Hawk', 2.4);
  if (!S.onGround) return troops.fastRope();
  if (troops.st.aboard || troops.st.veh) troops.unload(); else troops.load();
  updTroopBtn();
}
function stepAny(h) {
  if (HELI()) {
    const H = HELIS[acType];
    if (ap.on && (Math.abs(inp.pitch) > 0.35 || Math.abs(inp.roll) > 0.35 || keys.has('KeyW') || keys.has('KeyS'))) apOff('Hover hold off');
    stepHeli(S, ap.on ? { ...heliHold(S, ap, H), yaw: inp.yaw } : inp, h, env, H); return null;
  } else { const o = apStep(ap, S, h); o.yaw = inp.yaw; step(S, ap.on ? o : inp, h, env); return o; }
}
// ---------------- main loop ----------------
let last = 0, acc = 0, wasGr = true;
const upright = () => !!window.JB && JB.portrait(); let wasUp = false;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  readInput(dt);
  const portrait = upright(); if (portrait !== wasUp) { wasUp = portrait; if (ac) (portrait || muted ? ac.suspend() : ac.resume()).catch(() => {}); try { speechSynthesis.cancel(); } catch (e) {} }
  if (portrait) return; // held upright: the game waits behind the turn-your-phone screen
  { const g = 1 + Math.sin(t * 0.7) * 0.15 + Math.sin(t * 2.3) * 0.08 * (WEATHER[wx].gust / 4), sp = windKt * 0.5144 * g, to = (windFrom + 180) * D2R; S.wind = { x: Math.sin(to) * sp, z: -Math.cos(to) * sp }; }
  if (!paused && !S.crashed && !S.onGround && turb > 0) { S.phi += (Math.random() - 0.5) * turb * 0.012; S.th += (Math.random() - 0.5) * turb * 0.004; }
  if (!paused && !S.crashed && $('navPanel').hidden && !portrait && !J.ownsPhysics()) {
    acc += dt * FL.simRate; const h = 1 / 120; let n = 0;
    while (acc >= h && n < 12 * FL.simRate) {
      if (ap.nav && course) ap.hdg = Math.round((Math.atan2(course.x - S.x, -(course.z - S.z)) * R2D + 360) % 360);
      const o = stepAny(h); acc -= h; n++;
      if (ap.on && ap.on && o) { inp.pitch = o.pitch * 0.3; inp.roll = o.roll; }
    }
    if (n >= 12 * FL.simRate) acc = 0;
  }
  if (S.x > GL.WX1) S.x -= GL.WX1 - GL.WX0; else if (S.x < GL.WX0) S.x += GL.WX1 - GL.WX0; // once around the earth
  if ((S.z < GL.WZ0 && Math.cos(S.psi) > 0) || (S.z > GL.WZ1 && Math.cos(S.psi) < 0)) { S.psi = (Math.PI - S.psi + Math.PI * 4) % (Math.PI * 2); if (HELI()) S.hvz = -S.hvz; camS.heading = S.psi; toast(both('Waa cirifka dunida. Waan soo noqonay.', 'That is the pole. Turning back.'), 3); }
  worldTick(t); globe.step(t, J.car || walk);
  if (S.onGround !== wasGr) { if (S.onGround && S.V > 30 && SET.abrk) abrkOn = true; wasGr = S.onGround; }
  if (S.onGround) { if (ap.on) apOff('Autopilot off'); if (ap.athr && S.V * 1.944 < 100) ap.athr = false; }
  if (!J.ownsPhysics()) { simEvents(); callouts(); landingReport(); if (!J.cab) cabinPA(); opsUpdate(dt); }
  J.menuOpen = menuOpen || pilotOpen; J.update(paused || portrait || !$('navPanel').hidden ? 0 : dt, wkeys());
  updateTerminal(paused ? 0 : dt, camera.position, J.cab || J.lvl || (camMode === 'cockpit' && !walk && !J.car && P.cockpit.userData.rich && !S.onGround) || walk && (inTerminal(walk.x, walk.z) || J.place(walk.x, walk.z)), acType === 'b737' && standDist() < 1.2);
  if (nearFolk && cityMesh.visible && !J.cab) nearFolk(dt, camera.position);
  if (cityLife && cityLife.group.visible && !paused) cityLife.update(dt, camera.position.x, camera.position.z);
  if (baseLife && !paused) baseLife.update(dt, t, camera.position);
  if (troops && !paused) { troops.update(dt); if (HELI()) updTroopBtn(); }
  { const hgt = Math.max(0, S.y); const far = fogBase + hgt * 60; scene.fog.far = menuOpen ? Math.max(far, 3200) : far; scene.fog.near = Math.min(5000 + hgt * 8, scene.fog.far * .13); }
  if (!J.ownsPhysics()) announce(dt);
  updatePlane(t);
  regionalParking(dt); doorTags();
  if (pilotOpen) pilotCamera(dt); else if (menuOpen) menuCamera(t); else if (J.camera(dt)) {} else if (walk) { walkUpdate(paused ? 0 : dt); walkCamera(dt); } else { updateCamera(dt); if (intro) introCamera(dt); }
  if (cityMesh) { const n = cityMesh.pending; cityMesh.update(camera.position.x, camera.position.z, n > 120 ? 6 : n > 30 ? 3 : 1); }
  if (water) water.update(t, windKt);
  if (apt && apt.windsock) { const yaw = -((windFrom + 180) * D2R) + Math.PI / 2; for (const sk of [apt.windsock, apt.windsock2]) { sk.rotation.y = yaw + Math.sin(t * 3) * 0.08; sk.rotation.z = -Math.max(0, 0.9 - windKt / 25); } }
  if (clouds) clouds.update(camera.position.x, camera.position.z, dt, S.wind || { x: 0, z: 0 });
  if (rain) rain.update(camera.position, paused ? 0 : dt, S.wind || { x: 0, z: 0 });
  stormUpdate(dt); strike.update(paused || !$('navPanel').hidden ? 0 : dt, !walk && !J.busy() && !menuOpen && !pilotOpen); armHud(); fxUpdate(paused ? 0 : dt);
  updateEnvMap();
  if (sun.castShadow) { const fo = J.car || walk, cx = pilotOpen ? model.position.x : fo ? fo.x : S.x, cz = pilotOpen ? model.position.z : fo ? fo.z : S.z, want = pilotOpen ? 9 : J.car ? 75 : walk ? 42 : clamp(95 + S.y * 1.5, 95, 620); if (Math.abs(want / shExt - 1) > .12) { shExt = want; const c = sun.shadow.camera; c.left = c.bottom = -shExt; c.right = c.top = shExt; c.updateProjectionMatrix(); sun.shadow.normalBias = clamp(shExt / 900, .015, .8); sun.shadow.bias = -0.00002 - shExt * 4e-7; }
    const q = 2 * shExt / sun.shadow.mapSize.x * 8, ahead = fo || pilotOpen ? 0 : shExt * .35, hx = Math.sin(camS.heading) * ahead, hz = -Math.cos(camS.heading) * ahead; sun.target.position.set(Math.round((cx + hx) / q) * q, 0, Math.round((cz + hz) / q) * q); sun.position.copy(skyMat.uniforms.sun.value).multiplyScalar(2000).add(sun.target.position); sun.target.updateMatrixWorld(); }
  updateHud();
  updateAudio(t);
  if (toastT && now > toastT) { $('toast').classList.remove('show'); toastT = 0; }
  if (!$('navPanel').hidden && (Math.floor(t * 4) !== Math.floor((t - dt) * 4))) drawMap();
  if (inAtlas() && mctx && atlas) { const c = $('mapC'); atlas.frame(dt, mctx, c.getBoundingClientRect(), innerWidth, innerHeight); return; }
  renderer.render(scene, camera);
  { const v = !!strike.st.view && !menuOpen, el = $('hitCam'); if (el.hidden === v) { el.hidden = !v; document.body.classList.toggle('hitv', v); } if (v) { const b = el.getBoundingClientRect(); strike.pip(renderer, { x: b.left, y: innerHeight - b.bottom, w: b.width, h: b.height, W: innerWidth, H: innerHeight }); } }
}
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  setupHud(); if (!$('navPanel').hidden) sizeMap();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && ac) ac.suspend().catch(() => {}); else if (ac && !muted) ac.resume().catch(() => {}); });

window.__dbg = { startCar, CARS, openGarage, get J2() { return J; }, get atlas() { return atlas; }, pickCity, endIntro, startIntro, air: id => { SET.airline = id; }, get globe() { return globe; }, GL, goCity, jumpNear, openWorld, env, setCourse, get strike() { return strike; }, goRange, RANGES, get S() { return S; }, SITTERS, lineup: (L, X = 20, Z = 22) => { const g = new THREE.Group(); L.forEach((o, i) => { const q = buildPerson(o), p = termXZ(X + i * .95, Z); q.position.set(p.x, .11, p.z); q.rotation.y = -RWH + Math.PI / 2 + Math.PI + (o.ry || 0); const P = q.userData.person; P.mode = o.mode || 'idle'; for (let k = 0; k < 30; k++) P.update(.05, o.v || 0); q.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.add(q); }); scene.add(g); return L.length; }, loc: () => { const { u, v } = W.toUV(walk.x, walk.z); return [+(u - 1600).toFixed(1), +(440 - v).toFixed(1), +(walk.y || 0).toFixed(2), walk.hall]; }, walkTo: (X, Z, n) => { const p = termXZ(X, Z); keys.add('KeyW'); keys.add('ShiftLeft'); for (let i = 0; i < n * 10; i++) { if (Math.hypot(p.x - walk.x, p.z - walk.z) < .5) break; walk.psi = Math.atan2(p.x - walk.x, -(p.z - walk.z)); walkUpdate(.05); } keys.delete('KeyW'); keys.delete('ShiftLeft'); return window.__dbg.loc(); }, shot: c => { S.parking = true; updatePlane(0); camera.near = .1; camera.fov = 62; camera.position.set(c[0], c[1], c[2]); camera.up.set(0, 1, 0); camera.lookAt(c[3], c[4], c[5]); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const sk = skyMat.userData.mesh; sk.position.copy(camera.position); sk.scale.setScalar(camera.far * .8); for (let i = 0; i < 12; i++) updateTerminal(.05, camera.position, false, true); updateEnvMap(); if (sun.castShadow) { const h = 90, k = sun.shadow.camera; k.left = k.bottom = -h; k.right = k.top = h; k.updateProjectionMatrix(); sun.target.position.set((c[0] + c[3]) / 2, 0, (c[2] + c[5]) / 2); sun.position.copy(skyMat.uniforms.sun.value).multiplyScalar(2000).add(sun.target.position); sun.target.updateMatrixWorld(); } renderer.render(scene, camera); }, cityFill: (x, z) => { for (let i = 0; i < 40; i++) cityMesh.update(x, z, 30); }, info: () => ({ pend: cityMesh.pending, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries }),  get troops() { return troops; }, troopAction, acSpec, forceBolt: () => { boltT = 0; stormUpdate(0.016); }, exitAircraft, leaveSeat, board, get J() { return J; }, wkeys, goTerminal, toggleTerminal, termXZ, get apt() { return apt; }, get walk() { return walk; }, startFlight, startTutorial, openPlanner, FL, setRate, useAircraft, get acType() { return acType; }, W, mv, camS, setWeather, get SET() { return SET; }, ap, setTod, toggleAP, get ground() { return ground; } };
// ---------------- talking to the first officer ----------------
const TOWN_SO = { Hargeisa: 'hargeysa', Burao: 'burco', Berbera: 'berbera', Borama: 'boorama', Erigavo: 'ceerigaabo', 'Las Anod': 'laascaanood|lascanod', Bosaso: 'boosaaso|bosaaso', Qardho: 'qardho', Garowe: 'garoowe', Galkayo: 'gaalkacyo|galkacyo', Hobyo: 'hobyo', Dhusamareb: 'dhuusamareeb', Adado: 'cadaado', Beledweyne: 'beledweyne|baladweyne', Jowhar: 'jowhar', Balcad: 'balcad', Afgooye: 'afgooye', Merca: 'marka|merka', Barawe: 'baraawe', Baidoa: 'baydhabo|baidabo', Bardera: 'baardheere', Luuq: 'luuq', Kismayo: 'kismaayo', Jilib: 'jilib', Eyl: 'eyl', Zeila: 'saylac', Dolow: 'doolow' };
const vfold = t => t.toLowerCase().replace(/dh/g, 'd').replace(/kh|x/g, 'h').replace(/c(?!h)/g, '').replace(/q/g, 'k').replace(/w/g, 'u').replace(/y/g, 'i').replace(/[^a-z ]/g, '').replace(/([a-z])\1+/g, '$1');
function findTown(raw) { const t = ' ' + vfold(raw) + ' ', L = [['Mogadishu', 'mogadishu|muqdisho|xamar'], ...S2.TOWNS.map(q => [q.name, q.name + (TOWN_SO[q.name] ? '|' + TOWN_SO[q.name] : '')]), ...GL.CITY.map(q => [q.name, q.name + '|' + q.so])]; for (const [n, w] of L) for (const k of w.split('|')) { const f = vfold(k); if (f.length > 3 && t.includes(' ' + f)) return n; } return null; }
const soNum = n => String(n);
function sayAlt() { return Math.max(0, Math.round((altNow()) / 50) * 50); }
function voiceRun(u) {
  const id = u && u.id, air = !S.onGround, B = both, W_ = walk || J.cab || J.car; if (!u) return null; if (menuOpen && !['settings', 'hello', 'who', 'maker', 'thanks', 'joke', 'help', 'menu', 'plane', 'mute', 'day', 'night', 'sunset', 'dawn', 'rain', 'storm', 'fog', 'clear'].includes(id)) closeMenu(); if (paused && !['pause', 'menu', 'settings'].includes(id)) togglePause();
  const steer = o => { vcT = { t: 7, ...o }; if (ap.on) apOff(''); }, town = u.raw && findTown(u.raw);
  if (town && !['whereq', 'land', 'plane', 'rain', 'day', 'night'].includes(id)) { const q = town === 'Mogadishu' ? { name: 'Mogadishu', x: 0, z: 0 } : S2.TOWNS.find(k => k.name === town) || GL.CITY.find(k => k.name === town), g = q.ap || q; if (W_) return B('Marka hore diyaaradda fuul, kadib ' + T(town) + ' ayaan u duuli doonnaa.', 'Get in the aircraft first, then we can fly to ' + town + '.'); setCourse({ name: town, x: g.x, z: g.z }); const d = Math.round(GL.dist(S.x, S.z, g.x, g.z) / 1000); if (air && !HELI()) { if (!ap.on) toggleAP(); if (ap.on) ap.nav = true; return B(`Haa Kabtan. Waxaan u duulaynaa ${T(town)}, ${soNum(d)} kiiloomitir.`, `Yes Captain. Heading to ${town}, ${d} kilometres.`); } return B(`Jihada ${T(town)} waan dejiyay, ${soNum(d)} kiiloomitir. Dheh “Duul” si aan u kacno.`, `Course set for ${town}, ${d} kilometres. Say “Take off” when ready.`); }
  switch (id) {
    case 'plane': case 'switch': if (id === 'switch') { openQuick(); return B('Dooro diyaaradda aad rabto.', 'Choose the aircraft you want.'); } if (menuOpen) closeMenu(); switchTo(u.type); return B(AC[u.type].name + ', waa diyaar Kabtan.', AC[u.type].name + ' is ready, Captain.');
    case 'takeoff': if (W_) return B('Marka hore diyaaradda fuul.', 'Get in the aircraft first.'); if (air) { steer({ up: .5, t: 5 }); return B('Hawada horeba waan joognaa. Kor ayaan u kacaynaa.', 'We are already flying. Climbing.'); } if (HELI()) { S.engOn = true; S.parking = false; steer({ up: 1, t: 9 }); return B('Kor ayaan u kacaynaa.', 'Lifting off.'); } if (!onRunway()) { if (abroad()) { again('runway'); return B('Runway-ga ayaan ku geynayaa. Mar kale dheh “Duul”.', 'Putting you on the runway. Say “Take off” again.'); } reset('runway'); } S.parking = false; S.engOn = true; if (S.flapIdx < 1) flaps(1); S.thr = 1; vcT = null; return B('Awood buuxda. Waan kacaynaa Kabtan!', 'Full power. Here we go, Captain!');
    case 'land': if (W_) return B('Diyaaradda ma dhex joogno.', 'We are not in the aircraft.'); again('landing'); return B('Runway-ga ayaan ku toosan nahay. Lugaha way hoosayaan. Si tartiib ah u soo deg.', 'We are lined up on final approach with the gear down. Bring her in gently.');
    case 'engOn': if (!S.engOn) toggleEng(); return B('Matoorradu way shidan yihiin.', 'Engines are running.'); case 'engOff': if (air) return B('Maya Kabtan, hawada ayaan joognaa!', 'Negative Captain, we are in the air!'); if (S.engOn) toggleEng(); return B('Matoorrada waan damiyay.', 'Engines are shut down.');
    case 'altset': case 'climb': case 'descend': { if (W_) return null; const n = u.n; if (n && n >= 300) { if (HELI() || !air) { steer({ up: n > altNow() ? 1 : -1, alt: n, t: 90 }); } else { if (!ap.on) toggleAP(); if (ap.on) { ap.alt = clamp(n, 500, 39000); } } return B(`Haa. Joogga ${soNum(n)} fuudh.`, `Roger. Altitude ${n} feet.`); } if (id === 'altset') return B(`Waxaan joognaa ${soNum(sayAlt())} fuudh.`, `We are at ${sayAlt()} feet.`); if (!air && !HELI()) return B('Dhulka ayaan joognaa. Dheh “Duul”.', 'We are on the ground. Say “Take off”.'); if (id === 'climb') { steer({ up: .62 }); if (!HELI()) S.thr = Math.max(S.thr, .8); return B('Kor ayaan u kacaynaa.', 'Climbing.'); } if (!air) return B('Dhulka horeba waan joognaa.', 'We are already on the ground.'); steer({ up: -.55 }); return B('Hoos ayaan u degaynaa.', 'Descending.'); }
    case 'left': case 'right': case 'hdgset': case 'uturn': { if (W_) return null; const n = u.n, D = id === 'left' ? -1 : 1; if (!air) { steer({ tr: D, dr: .45, t: 3.5 }); return id === 'left' ? B('Bidix ayaan u leexanayaa.', 'Turning left.') : B('Midig ayaan u leexanayaa.', 'Turning right.'); } const h = id === 'uturn' ? S.psi + Math.PI * .995 : n !== null && id === 'hdgset' ? n * D2R : S.psi + D * (n && n <= 180 ? n : 45) * D2R; steer({ hdg: h, t: 60, up: altNow() < 700 ? .45 : 0 }); const hd = Math.round(((h * R2D) % 360 + 360) % 360); return id === 'left' ? B(`Bidix, jihada ${hd}.`, `Left turn, heading ${hd}.`) : id === 'right' ? B(`Midig, jihada ${hd}.`, `Right turn, heading ${hd}.`) : B(`Jihada ${hd}.`, `Heading ${hd}.`); }
    case 'level': if (!air) return B('Dhulka ayaan joognaa.', 'We are on the ground.'); vcT = null; levelWings(); return B('Waan toosinayaa.', 'Leveling.');
    case 'apOn': if (!ap.on) toggleAP(); return ap.on ? B('Otomaatigu wuu shidan yahay. Aniga ayaa wada.', 'Autopilot is on. I have control.') : B('Marka hore 400 fuudh kor u kac.', 'Climb above 400 feet first.'); case 'apOff': apOff('Autopilot off'); ap.athr = false; vcT = null; return B('Adiga ayaa wada Kabtan.', 'You have control, Captain.');
    case 'gearUp': if (HELI()) return B('Helikobtarkani lugo la qaado ma laha.', 'This helicopter has fixed gear.'); if (!air) return B('Dhulka lugaha laguma qaadi karo.', 'Not on the ground, Captain.'); if (S.gearDown) toggleGear(); return B('Lugaha waa la qaaday.', 'Gear up.'); case 'gearDown': if (!S.gearDown) toggleGear(); return B('Lugaha waa hoos.', 'Gear down.');
    case 'flapDn': flaps(1); return 'Flaps ' + FLAPS[S.flapIdx]; case 'flapUp': flaps(-1); return 'Flaps ' + FLAPS[S.flapIdx];
    case 'spdset': if (u.n && air && !HELI()) { if (!ap.athr) toggleATHR(); ap.spd = clamp(u.n, 120, 600); return B(`Xawaaraha ${soNum(u.n)} knots.`, `Speed ${u.n} knots.`); } // falls through
    case 'spdq': { const k = Math.round(Math.abs(S.V) * 1.944); return B(`Xawaaruhu waa ${soNum(k)} knots, ${soNum(Math.round(k * 1.852))} kiiloomitir saacaddii.`, `Speed is ${k} knots.`); }
    case 'faster': ap.athr = false; S.thr = Math.min(1, S.thr + .25); return B(`Awoodda ${Math.round(S.thr * 100)} boqolkiiba.`, `Power ${Math.round(S.thr * 100)} percent.`); case 'slower': ap.athr = false; S.thr = Math.max(0, S.thr - .25); return B(`Awoodda ${Math.round(S.thr * 100)} boqolkiiba.`, `Power ${Math.round(S.thr * 100)} percent.`);
    case 'burner': S.thr = 1; return B('Awood buuxda!', 'Full power!'); case 'stop': if (air) return B('Hawada kuma joogsan karno Kabtan.', 'We cannot stop in the air, Captain.'); vcT = null; S.thr = 0; S.taxiOn = false; if (Math.abs(S.V) < 14) S.parking = true; else abrkOn = true; return B('Biriigga ayaan ku hayaa.', 'Braking.');
    case 'fwd': case 'back': if (air || W_) return B('Dhulka marka aan joogno ayay shaqaysaa.', 'That works on the ground.'); S.thr = 0; S.parking = false; S.engOn = true; steer({ dr: id === 'fwd' ? 1 : -1, t: 6 }); return id === 'fwd' ? B('Horay ayaan u soconaynaa.', 'Rolling forward.') : B('Gadaal ayaan u soconaynaa.', 'Backing up.');
    case 'altq': return B(`Waxaan joognaa ${soNum(sayAlt())} fuudh, ${soNum(Math.round(sayAlt() * .3048))} mitir.`, `We are at ${sayAlt()} feet.`); case 'fuelq': return S.fuel == null ? B('Shidaalku wuu buuxaa.', 'Fuel is full.') : B(`Shidaalku waa ${soNum(Math.round(S.fuel))} kiilo.`, `Fuel is ${Math.round(S.fuel)} kilograms.`);
    case 'whereq': { const n = walk ? placeName(walk.x, walk.z) : locationName(); return B(`Waxaan joognaa ${n}.`, `We are at ${n}.`); }
    case 'lightOn': lights = true; return B('Nalalka waa shidan yihiin.', 'Lights on.'); case 'lightOff': lights = false; return B('Nalalka waa la damiyay.', 'Lights off.'); case 'bomb': if (W_) return B('Marka hore diyaaradda fuul.', 'Get in the aircraft first.'); { const q = strike.st.bomb; strike.bomb(); return strike.st.bomb < q ? B('Bam waa la tuuray!', 'Bomb away!') : strike.st.in ? B('Wali maya, sug goobada cagaaran.', 'Not yet, wait for the green ring.') : B('Hubku wuxuu ka shaqeeyaa goobaha tababarka oo keliya.', 'Weapons work only on the training ranges.'); } case 'missile': if (W_) return B('Marka hore diyaaradda fuul.', 'Get in the aircraft first.'); { const q = strike.st.msl; strike.missile(); return strike.st.msl < q ? B('Gantaal waa la riday!', 'Missile away!') : strike.st.in ? B('Bartilmaameed ma qabsan. Afka u jeedi.', 'No lock yet. Point the nose at a target.') : B('Hubku wuxuu ka shaqeeyaa goobaha tababarka oo keliya.', 'Weapons work only on the training ranges.'); } case 'range': if (W_) return B('Marka hore diyaaradda fuul.', 'Get in the aircraft first.'); goRange(); return B('Waa goobta tababarka, Kabtan. Hubku waa diyaar.', 'Training range, Captain. Weapons are ready.'); case 'smoke': toggleSmoke(); return smokeOn ? B('Qiiq buluug iyo caddaan ah!', 'Smoke on!') : B('Qiiqa waan damiyay.', 'Smoke off.'); case 'flares': flares(); return acSpec().mil && air ? B('Flares waa la tuuray!', 'Flares away!') : B('Flares waxaa leh diyaaradaha ciidanka marka ay hawada joogaan.', 'Flares work in Air Force aircraft in flight.');
    case 'cockpit': setCam('cockpit'); return B('Waa kan cockpit-ka.', 'Cockpit view.'); case 'outside': setCam('chase'); return B('Waa tan dibadda.', 'Outside view.'); case 'camera': cycleCam(); return B('Kamarad kale.', 'Next camera.');
    case 'day': case 'night': case 'sunset': case 'dawn': setTod(id); return B({ day: 'Waa maalin.', night: 'Waa habeen.', sunset: 'Waa fiid.', dawn: 'Waa waaberi.' }[id], { day: 'Daytime.', night: 'Night time.', sunset: 'Sunset.', dawn: 'Dawn.' }[id]); case 'rain': case 'storm': case 'fog': case 'clear': setWeather(id); return B({ rain: 'Roob ayaa da’aya.', storm: 'Duufaan ayaa timid. Suunka xir!', fog: 'Ceeryaan.', clear: 'Cirku wuu caddaaday.' }[id], { rain: 'It is raining.', storm: 'A storm is coming. Fasten your belt!', fog: 'Fog.', clear: 'Clear sky.' }[id]);
    case 'pause': if (!paused) togglePause(); return B('Waa hakad. Dheh “Sii wad”.', 'Paused. Say “Continue”.'); case 'resume': if (paused) togglePause(); return B('Waan sii wadnaa.', 'Continuing.'); case 'menu': openMenu(); return B('Bogga hore.', 'Main menu.'); case 'map': toggleMap(); return B('Waa kan khariidadda.', 'Here is the map.'); case 'settings': openSettings(); return B('Waa tan dejinta.', 'Settings.'); case 'mute': setTimeout(() => { if (!muted) toggleSound(); }, 900); return B('Waan aamusayaa.', 'Going quiet.');
    case 'exit': if (W_) return B('Horeba dibadda ayaan joognaa.', 'We are already out.'); leaveSeat(); return walk ? B('Waan ka degnay.', 'We are out.') : B('Dooro meesha aad tegayso.', 'Choose where to go.'); case 'enter': if (walk) { board(); return B('Ku soo dhowow Kabtan.', 'Welcome aboard, Captain.'); } return B('Horeba diyaaradda ayaan ku jirnaa.', 'We are already aboard.');
    case 'water': case 'tea': case 'juice': case 'meal': { const b = document.querySelector('#crewBar [data-item=' + id + ']'); if ($('crewBar').hidden || !b) return B('Tani waxay shaqaysaa marka aad shaqaale diyaarad tahay.', 'That works when you play as cabin crew.'); b.click(); return B({ water: 'Biyo.', tea: 'Shaah.', juice: 'Cabitaan.', meal: 'Cunto.' }[id], { water: 'Water.', tea: 'Tea.', juice: 'Juice.', meal: 'A meal.' }[id]); }
    case 'hello': return B('Waan fiicanahay Kabtan, mahadsanid. Diyaaraddu way diyaarsan tahay. Xaggee u duulnaa?', 'I am well, Captain. The aircraft is ready. Where shall we fly?'); case 'who': return B('Waxaan ahay duuliye-ku-xigeenkaaga Jubba Airways.', 'I am your Jubba Airways first officer.'); case 'maker': return B('Ciyaartan waxaa diyaariyay Sayid Omar.', 'This game was prepared by Sayid Omar.'); case 'thanks': return B('Adigaa mudan Kabtan!', 'You are welcome, Captain!'); case 'joke': return B('Maxaa diyaaraddu u jeceshahay Muqdisho? Dabaysha badda ayaa lacag la’aan ah!', 'Why do aircraft love Mogadishu? The sea breeze is free!');
    case 'help': return B('Waxaad dhihi kartaa: Duul, Kor u kac, Hoos u deg, Bidix, Midig, Toosi, Lugaha qaad, U duul Hargeysa, F-16 ii keen, Xaggee joognaa, Habeen ka dhig.', 'You can say: Take off, Climb, Descend, Turn left, Turn right, Level, Gear up, Fly to Hargeisa, Give me the F-16, Where are we, Make it night.');
  } return null;
}
const onRunway = () => { const q = abroad(); if (q) { const e = (S.x - q.x) * Math.sin(q.hdg) - (S.z - q.z) * Math.cos(q.hdg), o = (S.x - q.x) * Math.cos(q.hdg) + (S.z - q.z) * Math.sin(q.hdg); return Math.abs(o) < 30 && Math.abs(Math.sin(S.psi - q.hdg)) < .3 && e * Math.sign(Math.cos(S.psi - q.hdg)) < q.len * .1; } const a = W.toUV(S.x, S.z), b = W.toUV(W.RW.x, W.RW.z), d = Math.abs(a.u - b.u); return Math.abs(a.v - b.v) < 30 && Math.abs(wrapPi(S.psi - RWH)) < .3 && d < W.RW.len * .45; };
const voice = createVoice({ muted: () => muted, run: u => { const r = voiceRun(u); startAudio(); return r; }, context: () => J && J.cab && !$('crewBar').hidden ? ['water', 'tea', 'juice', 'meal', 'help'] : walk || (J && (J.cab || J.car)) ? ['enter', 'whereq', 'switch', 'help'] : S.onGround ? ['takeoff', 'engOn', 'fwd', 'back', 'left', 'right', 'switch', 'exit', 'help'] : ['climb', 'descend', 'left', 'right', 'level', 'apOn', 'gearUp', 'gearDown', 'altq', 'whereq', 'fuelq', 'land', 'smoke', 'switch', 'help'] });
tap('bMic', () => voice.toggle());
// Liquid Glass: Chrome can bend the picture behind a panel; other browsers get the blurred lens, and Low quality a light tint only
document.body.classList.toggle('qlow', Q === 'low');
if (Q === 'high' && !isTouch && /Chrome\//.test(navigator.userAgent)) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), I = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = i / 63.5 - 1, v = j / 63.5 - 1, f = t => Math.sign(t) * Math.max(0, Math.abs(t) - .72) ** 2 * 12, o = (j * 128 + i) * 4; I.data[o] = 128 - clamp(f(u), -1, 1) * 127; I.data[o + 1] = 128 - clamp(f(v), -1, 1) * 127; I.data[o + 2] = 128; I.data[o + 3] = 255; } x.putImageData(I, 0, 0); $('lgMap').setAttribute('href', c.toDataURL()); for (const id of ['tr', 'sys', 'tl', 'thrBox', 'spd', 'alt', 'ring', 'voicePanel']) $(id).classList.add('rf'); document.body.classList.add('lens'); }
const applyLang = l => { SET.lang = l; saveSet(); setLang(l); if (window.JB) JB.text(l === 'so'); document.querySelectorAll('.langSeg button').forEach(b => { b.classList.toggle('on', b.dataset.lang === l); b.setAttribute('aria-pressed', b.dataset.lang === l); }); voice.relabel(); };
document.querySelectorAll('.langSeg button').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
startI18n(SET.lang === 'en' ? 'en' : 'so'); applyLang(SET.lang === 'en' ? 'en' : 'so');
window.__sim = { voice, S, reset, switchTo, openQuick, stepOne: h => { stepAny(h); }, stick, SET, advance: (sec, pi, ri) => { const h = 1 / 120; for (let i = 0; i < sec * 120; i++) { if (pi != null) inp.pitch = pi; if (ri != null) inp.roll = ri; stepAny(h); simEvents(); landingReport(); } updatePlane(0); }, setCam, toggleMap, inp, setCourse, get camMode() { return camMode; }, render: () => renderer.render(scene, camera) };
setupHud(); setCam('chase');
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); paused = true;
  const p = $('endPanel'); $('endWhy').textContent = Q === 'low' ? 'Your device ran out of graphics memory. Close other apps or tabs, then reload.' : 'Your device ran out of graphics memory. Restarting with Low graphics usually fixes this.';
  p.querySelector('h2').textContent = 'Graphics stopped'; p.querySelector('.starts').innerHTML = '<button class="btn pri" id="goLow">Restart with Low graphics</button>'; p.hidden = false;
  $('goLow').onclick = () => setQuality('low');
}, false);
load().catch(e => {
  console.error(e); $('loadMsg').textContent = 'Could not start the game on this device (' + (e && e.message || e) + ').';
  const b = document.createElement('button'); b.className = 'btn pri'; b.style.marginTop = '14px'; b.textContent = Q === 'low' ? 'Try again' : 'Try Low graphics'; b.onclick = () => setQuality('low'); $('loadMsg').after(b);
});
if (inApp) { const n = $('inapp'); if (n) { n.hidden = false; $('inappX').onclick = () => { n.hidden = true; }; } }
document.querySelectorAll('#qSeg button').forEach(b => { b.classList.toggle('on', b.dataset.q === Q); b.addEventListener('click', () => { if (b.dataset.q !== Q) setQuality(b.dataset.q); }); });
