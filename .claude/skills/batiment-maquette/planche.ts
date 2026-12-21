// Planche de vignettes, un modèle par case, rendus dans la page du jeu déjà chargée (skill batiment-maquette).
// window.__planche = { items: [[sorte, âge, variante?, titre?, rayon?, loin?, ancien?]], cols, cw, ch, out, night?, same?, rad?, cy? }
// `loin` : la version de loin. `ancien` : le modèle d'avant, extrait par avant.sh. L'image part au récepteur (recepteur.mjs)
import * as THREE from 'three';
import { getModel as neuf } from '../../../src/render/models';
import { mats, LIGHTS } from '../../../src/render/materials';
import type { KindId } from '../../../src/build/catalog';
import { KINDS } from '../../../src/build/catalog';

type Item = [string, number, number?, string?, number?, boolean?, boolean?];
const cfg = (window as any).__planche as { items: Item[]; cols: number; cw: number; ch: number; out: string; night?: boolean; same?: boolean };
const { items, cols: COLS, cw: CW, ch: CH } = cfg;
let ancien = neuf;
if (items.some((it) => it[6])) ancien = (await import(/* @vite-ignore */ '/.claude/maquette/avant/entree.ts')).getModel;
const ROWS = Math.ceil(items.length / COLS), LH = 22;
const cell = document.createElement('canvas'); cell.width = CW; cell.height = CH;
const r = new THREE.WebGLRenderer({ canvas: cell, antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(CW, CH, false);
r.toneMapping = THREE.NeutralToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(cfg.night ? 0x1b2333 : 0xe9dfc8);
const scene = new THREE.Scene();
const hemi = new THREE.HemisphereLight(0xfff3df, 0x7f8a5c, cfg.night ? 0.35 : 1.55); scene.add(hemi);
const sun = new THREE.DirectionalLight(cfg.night ? 0x8fa6d8 : 0xffe4bd, cfg.night ? 0.6 : 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const savedNight = LIGHTS.night.value, savedHour = LIGHTS.hour.value;
if (cfg.night) { LIGHTS.night.value = 1; LIGHTS.hour.value = 22; }
const cam = new THREE.PerspectiveCamera(24, CW / CH, 0.05, 200);
const grid = document.createElement('canvas'); grid.width = CW * COLS; grid.height = (CH + LH) * ROWS;
const gx = grid.getContext('2d')!; gx.fillStyle = '#1e2026'; gx.fillRect(0, 0, grid.width, grid.height); gx.font = 'bold 15px Segoe UI, sans-serif';
const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: 0x88a75a, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
const tris = (g?: THREE.BufferGeometry | null) => !g ? 0 : (g.index ? g.index.count : g.attributes.position.count) / 3;
// même échelle pour tous (rayon d'une case 3 × 3) si same
items.forEach(([kind, age, v, title, rr, far, old], i) => {
  const g = new THREE.Group(); let t = 0;
  try {
    const m = (old ? ancien : neuf)(kind as KindId, age, { v: v ?? 0, L: false, R: false, F: false });
    const add = (geo: THREE.BufferGeometry, p?: [number, number, number], mat: THREE.Material = mats.body) => { const me = new THREE.Mesh(geo, mat); if (p) me.position.set(...p); me.castShadow = me.receiveShadow = true; g.add(me); t += tris(geo); };
    if (far && m.far) { add(m.far.body); if (m.far.glow) add(m.far.glow, undefined, mats.glow); } else { add(m.body); if (m.glow) add(m.glow, undefined, mats.glow); }
    if (m.rotor) add(m.rotor.geo, m.rotor.pivot);
    if (m.vane?.geo) add(m.vane.geo);
    for (const s of m.sways ?? []) { add(s.geo, s.pivot); if (s.glow) add(s.glow, s.pivot, mats.glow); }
    if (m.crowd && !far) add(m.crowd);
  } catch (e) { console.warn(kind, age, e); }
  const box = new THREE.Box3().setFromObject(g), sp = box.getBoundingSphere(new THREE.Sphere());
  const fixed = rr ?? (cfg as any).rad;
  if (fixed) sp.center.set(0, (cfg as any).cy ?? 0.12, 0);
  const size = KINDS[kind as KindId]?.size ?? 1;
  const rad = fixed ?? (cfg.same ? Math.max(sp.radius, size * 0.75) : sp.radius);
  ground.scale.setScalar(rad * 1.15); ground.position.set(sp.center.x, box.min.y + 0.001, sp.center.z);
  scene.add(g, ground);
  const dir = new THREE.Vector3(0.95, 0.85, 1.3).normalize();
  cam.position.copy(sp.center).addScaledVector(dir, rad / Math.sin(THREE.MathUtils.degToRad(12)) * 0.9); cam.lookAt(sp.center);
  sun.position.copy(sp.center).add(new THREE.Vector3(-0.75, 2.3, 1.6).multiplyScalar(rad * 2)); sun.target.position.copy(sp.center);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -rad * 1.3; sc.right = sc.top = rad * 1.3; sc.near = 0.1; sc.far = rad * 8; sc.updateProjectionMatrix();
  r.render(scene, cam);
  scene.remove(g, ground);
  const x = (i % COLS) * CW, y = Math.floor(i / COLS) * (CH + LH);
  gx.drawImage(cell, x, y + LH); gx.fillStyle = '#f0f0f0';
  gx.fillText(title ? `${title} · ${Math.round(t)} triangles` : `${kind} · âge ${age} · ${size}×${size} · ${Math.round(t)} tri`, x + 6, y + 16);
});
LIGHTS.night.value = savedNight; LIGHTS.hour.value = savedHour;
await fetch('http://127.0.0.1:5372/' + cfg.out, { method: 'POST', body: grid.toDataURL('image/jpeg', 0.88) });
r.dispose();
(window as any).__done = true;
