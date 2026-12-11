import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { World, N, VEG_FOREST } from '../world/world';
import { Building, sizeOf } from '../build/catalog';
import { PowerLine, POWER_HOME } from '../sim/power';
import { Parts } from './parts';
import { Fr, PI, V3, dk } from './frame';
import { mats } from './materials';

/**
 * Les lignes électriques sur la carte : de la centrale aux bâtiments raccordés, des supports plantés tous les quelques pas et
 * des câbles qui pendent de l'un à l'autre. Entre la centrale, les producteurs et les ateliers, de grands pylônes (treillis
 * d'acier à l'époque moderne, mâts blancs au futur) ; sur un tronçon qui mène à des maisons, des poteaux de distribution. À
 * côté de chaque bâtiment raccordé, un dernier support, un coffret au pied du mur et le câble de branchement.
 * Les supports se posent sur une case libre (ni bâtiment, ni route, ni eau), décalés au besoin ; sinon le câble porte plus
 * loin. Tout est fait d'un maillage instancié par sorte de support, plus un maillage pour les câbles
 */

/** Sorte de support : grand pylône, ou poteau (celui d'un bout de ligne porte le transformateur) */
export type Mast = 'tower' | 'pole' | 'poleTx';
/** Un support posé : sa sorte, sa place, son cap (l'axe z local suit la ligne) */
export interface Support { kind: Mast; x: number; z: number; ry: number }
/** Une portée de câbles d'un support au suivant */
interface Span { a: Support; b: Support }
/** Un branchement : du support au coffret au pied du bâtiment */
interface Drop { s: Support; x: number; z: number; ry: number }

/** Écart au plus entre deux supports d'une même portée (cases) */
const TOWER_STEP = 3.4, POLE_STEP = 2.3;
/** Les supports des bouts : à cette distance du bord du bâtiment */
const OUT = 0.5;
/** Hauteur des points d'attache des câbles, dans le repère du support (x : de travers à la ligne, y : hauteur) */
const ATTACH: Record<Mast, [number, number][]> = {
  tower: [[-0.42, 1.06], [0.42, 1.06], [-0.3, 1.3], [0.3, 1.3]],
  pole: [[-0.15, 0.86], [0.15, 0.86], [0, 0.98]],
  poleTx: [[-0.15, 0.86], [0.15, 0.86], [0, 0.98]],
};
/** Le fil de garde au sommet des pylônes */
const PEAK = 1.56;

/** Le centre d'un bâtiment */
const mid = (b: Building): [number, number] => { const s = sizeOf(b); return [b.x + s / 2, b.z + s / 2]; };

/** Où un rayon parti du centre du bâtiment vers (tx, tz) sort de son emprise élargie de `OUT` */
function exitPoint(b: Building, tx: number, tz: number): [number, number] {
  const [cx, cz] = mid(b), h = sizeOf(b) / 2 + OUT, dx = tx - cx, dz = tz - cz;
  const k = Math.min(Math.abs(dx) > 1e-6 ? h / Math.abs(dx) : Infinity, Math.abs(dz) > 1e-6 ? h / Math.abs(dz) : Infinity);
  return Number.isFinite(k) ? [cx + dx * k, cz + dz * k] : [cx + h, cz];
}

/**
 * Une case où planter un support : dans la carte, sans bâtiment, route, ni eau ; `open` : hors des bois aussi (les arbres
 * cachaient les supports, et les abattre retirerait au village le bien-être de ses forêts : ce serait un malus)
 */
function free(w: World, x: number, z: number, open: boolean) {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (!w.inCells(cx, cz)) return false;
  const k = cz * N + cx;
  return !w.occ[k] && !w.road[k] && !w.lake[k] && !w.isWet(cx, cz) && (!open || (w.veg[k] !== VEG_FOREST && !w.decor[k]));
}

/** Décalages essayés autour de la place idéale d'un support : de travers à la ligne, puis le long d'elle */
const NUDGE = [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35], [0.7, 0], [-0.7, 0], [0.5, 0.5], [-0.5, -0.5], [0, 0.8], [0, -0.8], [1, 0], [-1, 0]];

/** La place la plus proche de (x, z) où planter un support, à découvert de préférence, sinon dans les bois ; null : aucune */
function spot(w: World, x: number, z: number, ux: number, uz: number): [number, number] | null {
  for (const open of [true, false]) for (const [a, b] of NUDGE) {
    const px = x - uz * a + ux * b, pz = z + ux * a + uz * b;
    if (free(w, px, pz, open)) return [px, pz];
  }
  return null;
}

/**
 * Supports, portées et branchements de ces lignes. Un tronçon qui touche une maison prend des poteaux, les autres des
 * pylônes ; un arrêt démoli est sauté. Pur calcul : sans three
 */
export function layPower(w: World, lines: PowerLine[]) {
  const supports: Support[] = [], spans: Span[] = [], drops: Drop[] = [];
  for (const l of lines) {
    const stops = l.stops.map((id) => w.buildings.get(id)).filter((b): b is Building => !!b);
    for (let i = 0; i + 1 < stops.length; i++) {
      const A = stops[i], B = stops[i + 1], home = POWER_HOME.includes(A.kind) || POWER_HOME.includes(B.kind);
      const [ax, az] = exitPoint(A, ...mid(B)), [bx, bz] = exitPoint(B, ...mid(A));
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, ry = Math.atan2(dx, dz);
      const n = Math.max(1, Math.ceil(L / (home ? POLE_STEP : TOWER_STEP))), chain: Support[] = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n, end = j === 0 || j === n;
        const p = spot(w, ax + dx * t, az + dz * t, ux, uz);
        if (!p) continue;
        // (le poteau au bout d'une ligne de maisons porte le transformateur)
        const kind: Mast = !home ? 'tower' : end && j === n && i + 2 === stops.length ? 'poleTx' : 'pole';
        const s: Support = { kind, x: p[0], z: p[1], ry };
        chain.push(s);
        supports.push(s);
        // au pied de chaque bâtiment raccordé (le bout de chaque tronçon : jamais la centrale) : le coffret et son branchement
        if (j === n) {
          const [cx, cz] = mid(B), h = sizeOf(B) / 2 + 0.06, ex = Math.max(-h, Math.min(h, p[0] - cx)), ez = Math.max(-h, Math.min(h, p[1] - cz));
          // le coffret contre le mur le plus proche du support, la porte vers lui
          const onX = Math.abs(p[0] - cx) > Math.abs(p[1] - cz);
          drops.push({ s, x: cx + (onX ? Math.sign(ex) * h : ex), z: cz + (onX ? ez : Math.sign(ez) * h), ry: onX ? Math.sign(ex) * PI / 2 : ez < 0 ? PI : 0 });
        }
      }
      for (let j = 0; j + 1 < chain.length; j++) spans.push({ a: chain[j], b: chain[j + 1] });
    }
  }
  return { supports, spans, drops };
}

// ---------- Les modèles des supports ----------

const STEEL = 0x8a929c, GLASS = 0x9fb8c8, CONC = 0xc8c4bc, FW = 0xf2f4f6, NEON = 0x5ae0ff;

/** Chaîne d'isolateurs qui pend de (x, y) : des assiettes empilées */
function insulators(f: Fr, x: number, y: number, n: number, c: number) {
  for (let k = 0; k < n; k++) f.cyl(0.022, 0.022, 0.012, 7, x, y - 0.03 - k * 0.026, 0, c);
  f.tube([x, y, 0], [x, y - n * 0.026 - 0.02, 0], 0.004, 0x5a5e66, false, 3);
}

/** Pylône en treillis de l'époque moderne : quatre membrures, entretoises, croix de Saint-André, deux consoles, fil de garde */
function latticeTower(p: Parts) {
  const f = new Fr(p, 0, 0, 0, 1, 0), c = STEEL, leg = (y: number) => 0.17 - 0.13 * Math.min(1, y / 1.2);
  // les massifs de béton et les membrures
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    f.box(0.07, 0.04, 0.07, a * 0.17, 0, b * 0.17, CONC);
    f.tube([a * 0.17, 0.03, b * 0.17], [a * leg(1.2), 1.2, b * leg(1.2)], 0.011, c, false, 4);
    f.tube([a * leg(1.2), 1.2, b * leg(1.2)], [a * 0.035, 1.46, b * 0.035], 0.009, c, false, 4);
  }
  // les entretoises et les croix de chaque étage, sur les quatre faces
  const lv = [0.03, 0.3, 0.55, 0.78, 0.98, 1.2];
  for (let i = 0; i + 1 < lv.length; i++) {
    const y0 = lv[i], y1 = lv[i + 1], w0 = leg(y0), w1 = leg(y1);
    for (const s of [-1, 1]) {
      f.tube([-w1, y1, s * w1], [w1, y1, s * w1], 0.005, c, false, 3); f.tube([s * w1, y1, -w1], [s * w1, y1, w1], 0.005, c, false, 3);
      f.tube([-w0, y0, s * w0], [w1, y1, s * w1], 0.0035, c, false, 3); f.tube([w0, y0, s * w0], [-w1, y1, s * w1], 0.0035, c, false, 3);
      f.tube([s * w0, y0, -w0], [s * w1, y1, w1], 0.0035, c, false, 3); f.tube([s * w0, y0, w0], [s * w1, y1, -w1], 0.0035, c, false, 3);
    }
  }
  // les deux consoles (de travers à la ligne), en treillis, et leurs chaînes d'isolateurs
  for (const [y, wd] of [[1.12, 0.44], [1.36, 0.32]]) {
    for (const s of [-1, 1]) {
      f.tube([0, y, -0.04], [s * wd, y, -0.015], 0.006, c, false, 3); f.tube([0, y, 0.04], [s * wd, y, 0.015], 0.006, c, false, 3);
      f.tube([s * 0.04, y + 0.07, 0], [s * wd, y, 0], 0.004, c, false, 3);
      for (let k = 1; k < 4; k++) f.tube([s * wd * (k / 4), y, -0.03], [s * wd * ((k + 0.5) / 4), y, 0.03], 0.0025, c, false, 3);
      insulators(f, s * (wd - 0.02), y, 2, GLASS);
    }
  }
  // le pic du fil de garde, la plaque de danger, la ceinture anti-escalade et ses pointes, le balisage
  f.tube([0, 1.46, 0], [0, PEAK, 0], 0.008, c, false, 3);
  f.box(0.1, 0.012, 0.02, 0, PEAK - 0.01, 0, c);
  f.box(0.05, 0.05, 0.004, 0, 0.2, leg(0.2) + 0.004, 0xf2c23a);
  f.box(0.018, 0.024, 0.005, 0, 0.214, leg(0.2) + 0.006, 0x1a1a1e);
  f.box(0.05, 0.012, 0.004, 0, 0.166, leg(0.2) + 0.004, 0xd8392c);
  for (const s of [-1, 1]) { f.box(leg(0.42) * 2 + 0.02, 0.012, 0.01, 0, 0.42, s * leg(0.42), 0x6a6e76); f.box(0.01, 0.012, leg(0.42) * 2 + 0.02, s * leg(0.42), 0.42, 0, 0x6a6e76); }
  for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) f.cone(0.006, 0.03, 4, k * 0.035, 0.432, s * leg(0.43), 0x6a6e76);
  // l'échelle de la jambe et sa crinoline
  for (let k = 0; k < 9; k++) f.box(0.04, 0.004, 0.004, 0.13 - k * 0.006, 0.08 + k * 0.12, 0.13 - k * 0.006, dk(c, 0.8));
}

/** Pylône du futur : un mât blanc effilé, une traverse en aile, des isolateurs bleutés, un anneau de lumière */
function futureTower(p: Parts, q: Parts) {
  const f = new Fr(p, 0, 0, 0, 1, 0), g = new Fr(q, 0, 0, 0, 1, 0);
  f.cyl(0.09, 0.12, 0.05, 10, 0, 0, 0, 0xdfe4ea);
  f.cyl(0.035, 0.07, 1.4, 10, 0, 0.05, 0, FW);
  f.cyl(0.012, 0.035, 0.14, 8, 0, 1.45, 0, FW);
  // la traverse en aile, à deux étages, relevée aux bouts
  for (const [y, wd] of [[1.12, 0.44], [1.36, 0.32]]) {
    f.box(wd * 2, 0.03, 0.05, 0, y - 0.015, 0, FW);
    for (const s of [-1, 1]) { f.box(0.03, 0.05, 0.05, s * wd, y - 0.015, 0, FW); insulators(f, s * (wd - 0.02), y - 0.015, 2, 0x9fe8ff); }
    g.box(wd * 2 - 0.06, 0.006, 0.052, 0, y - 0.004, 0, NEON, 'neon');
  }
  // l'anneau de lumière qui cercle le mât, la bande au pied, le feu du sommet
  g.add(new THREE.TorusGeometry(0.075, 0.01, 6, 20).rotateX(PI / 2), 0, 0.9, 0, NEON, 'neon');
  g.add(new THREE.TorusGeometry(0.085, 0.008, 6, 20).rotateX(PI / 2), 0, 0.08, 0, NEON, 'neon');
  g.ball(0.018, 0, PEAK, 0, 0xff4a3a, true);
  f.box(0.05, 0.08, 0.004, 0, 0.3, 0.062, 0x2a3a5a);
  g.box(0.03, 0.03, 0.004, 0, 0.32, 0.066, NEON, 'neon');
}

/** Poteau de distribution : béton (moderne) ou mât blanc (futur), traverse, trois isolateurs ; `tx` : le transformateur */
function pole(p: Parts, q: Parts, fut: boolean, tx: boolean) {
  const f = new Fr(p, 0, 0, 0, 1, 0), g = new Fr(q, 0, 0, 0, 1, 0), c = fut ? FW : 0xb8b2a6;
  f.cyl(0.022, 0.032, 0.94, 7, 0, 0, 0, c);
  f.box(0.36, 0.022, 0.03, 0, 0.82, 0, fut ? FW : 0x6a5040);
  for (const s of [-1, 1]) f.tube([0, 0.7, 0], [s * 0.12, 0.82, 0], 0.005, fut ? 0xdfe4ea : STEEL);
  for (const x of [-0.15, 0.15]) { f.cyl(0.004, 0.004, 0.03, 5, x, 0.842, 0, STEEL); f.cyl(0.014, 0.018, 0.026, 7, x, 0.86, 0, fut ? 0x9fe8ff : 0xe8e4dc); }
  f.cyl(0.012, 0.016, 0.026, 7, 0, 0.954, 0, fut ? 0x9fe8ff : 0xe8e4dc);
  // le numéro du poteau, la marche d'échelle, la plaque
  for (let k = 0; k < 4; k++) f.box(0.05, 0.006, 0.006, 0, 0.3 + k * 0.11, 0, STEEL);
  f.box(0.03, 0.04, 0.004, 0, 0.2, 0.03, fut ? 0x2a3a5a : 0xf2c23a);
  if (fut) { g.add(new THREE.TorusGeometry(0.036, 0.006, 6, 16).rotateX(PI / 2), 0, 0.6, 0, NEON, 'neon'); g.ball(0.016, 0, 1.0, 0, NEON, 'neon'); }
  if (tx) {
    // le transformateur sur sa console, ses ailettes, ses deux bornes, et le lampadaire de rue qui pend du poteau
    f.box(0.08, 0.012, 0.06, 0, 0.5, -0.06, STEEL);
    f.cyl(0.04, 0.04, 0.13, 10, 0, 0.512, -0.07, fut ? FW : 0x7a8a7a);
    for (let k = 0; k < 6; k++) f.box(0.006, 0.1, 0.03, Math.cos((k / 6) * PI * 2) * 0.04, 0.525, -0.07 + Math.sin((k / 6) * PI * 2) * 0.04, dk(fut ? FW : 0x7a8a7a, 0.85));
    for (const x of [-0.02, 0.02]) f.cyl(0.006, 0.008, 0.03, 6, x, 0.642, -0.07, GLASS);
    f.tube([0, 0.66, 0], [0, 0.69, 0.16], 0.005, fut ? FW : STEEL);
    f.box(0.05, 0.016, 0.08, 0, 0.67, 0.18, fut ? FW : 0x4a4e56);
    // le hauban du poteau de bout de ligne, ancré dans le sol, et sa gaine jaune
    f.tube([0, 0.8, 0], [0, 0, 0.42], 0.004, 0x5a5e66);
    f.tube([0, 0.1, 0.367], [0, 0, 0.42], 0.009, 0xf2c23a);
    g.box(0.034, 0.004, 0.06, 0, 0.664, 0.18, fut ? 0xbff4ff : 0xffe2a0, true);
  }
}

/** Coffret de branchement au pied d'un bâtiment : son socle, sa porte, l'éclair */
function cabinet(p: Parts, fut: boolean) {
  const f = new Fr(p, 0, 0, 0, 1, 0), c = fut ? FW : 0xa8aca8;
  f.box(0.13, 0.02, 0.07, 0, 0, 0, CONC);
  f.box(0.12, 0.16, 0.06, 0, 0.02, 0, c);
  f.box(0.13, 0.012, 0.07, 0, 0.18, 0, dk(c, 0.85));
  f.box(0.1, 0.13, 0.004, 0, 0.035, 0.031, dk(c, 0.92));
  f.box(0.03, 0.03, 0.003, 0, 0.11, 0.034, fut ? NEON : 0xf2c23a);
  f.box(0.012, 0.018, 0.003, 0.035, 0.08, 0.034, 0x2a2a2e);
}

/** Les géométries d'une sorte de support, corps et lumières (une par âge visible : 4, 5) */
function mastGeo(kind: Mast | 'cabinet', fut: boolean) {
  const p = new Parts(), q = new Parts();
  if (kind === 'tower') { if (fut) futureTower(p, q); else latticeTower(p); }
  else if (kind === 'cabinet') cabinet(p, fut);
  else pole(p, q, fut, kind === 'poleTx');
  const merge = (list: THREE.BufferGeometry[]) => {
    if (!list.length) return null;
    const g = mergeGeometries(list, false);
    for (const x of list) x.dispose();
    return g;
  };
  return { body: merge(p.body), glow: merge(q.glow) };
}

/** Lumières des supports : toujours vives (feu de balisage, néons du futur), sans ombre */
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Câbles du futur : lumineux */
const neonWire = new THREE.MeshBasicMaterial({ color: 0x7ae8ff });

export class PowerView {
  group = new THREE.Group();
  private key = '';
  private geos = new Map<string, { body: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null }>();
  private meshes: THREE.Mesh[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private up = new THREE.Vector3(0, 1, 0);

  constructor(private world: World) {}

  /** À chaque image : les lignes se redessinent quand elles, le village ou l'âge changent. `edit` : la ligne en cours de tracé */
  update(age: number, edit: { stops: number[]; line: number | null } | null) {
    const w = this.world, fut = age >= 5;
    const lines = w.power.filter((l) => l.id !== edit?.line);
    if (edit && edit.stops.length >= 2) lines.push({ id: -1, stops: edit.stops });
    const key = `${w.powerVersion}|${w.version}|${fut}|${lines.map((l) => l.stops.join('.')).join('/')}`;
    if (key === this.key) return;
    this.key = key;
    for (const m of this.meshes) { this.group.remove(m); if (m.geometry && ![...this.geos.values()].some((g) => g.body === m.geometry || g.glow === m.geometry)) m.geometry.dispose(); }
    this.meshes = [];
    if (!lines.length) return;
    const { supports, spans, drops } = layPower(w, lines);
    const y = (x: number, z: number) => w.hAt(x, z);
    // les supports et les coffrets : un maillage instancié par sorte (corps, lumières)
    const kinds: (Mast | 'cabinet')[] = ['tower', 'pole', 'poleTx', 'cabinet'];
    for (const k of kinds) {
      const list = k === 'cabinet' ? drops.map((d) => ({ x: d.x, z: d.z, ry: d.ry })) : supports.filter((s) => s.kind === k);
      if (!list.length) continue;
      const gk = `${k}|${fut}`;
      if (!this.geos.has(gk)) this.geos.set(gk, mastGeo(k, fut));
      const g = this.geos.get(gk)!;
      for (const [geo, mat] of [[g.body, mats.body], [g.glow, glowMat]] as [THREE.BufferGeometry | null, THREE.Material][]) {
        if (!geo) continue;
        const mesh = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((s, i) => { this.q.setFromAxisAngle(this.up, s.ry); this.m.compose(new THREE.Vector3(s.x, y(s.x, s.z), s.z), this.q, new THREE.Vector3(1, 1, 1)); mesh.setMatrixAt(i, this.m); });
        mesh.castShadow = mat === mats.body;
        mesh.receiveShadow = mat === mats.body;
        mesh.computeBoundingSphere();
        this.add(mesh);
      }
    }
    // les câbles : des tubes à trois pans qui pendent d'un support à l'autre
    const dark: number[] = [], col: number[] = [], neon: number[] = [];
    const cable = fut ? 0x6a7a8a : 0x2a2e34, c = new THREE.Color();
    const tube = (out: number[], a: V3, b: V3, r: number, color: number | null) => {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
      if (L < 1e-4) return;
      d.normalize();
      const s = new THREE.Vector3(0, 1, 0).cross(d);
      if (s.lengthSq() < 1e-6) s.set(1, 0, 0);
      s.normalize();
      const t = d.clone().cross(s);
      const ring = (p: V3) => [0, 1, 2].map((i) => { const ang = (i / 3) * PI * 2; return [p[0] + (s.x * Math.cos(ang) + t.x * Math.sin(ang)) * r, p[1] + (s.y * Math.cos(ang) + t.y * Math.sin(ang)) * r, p[2] + (s.z * Math.cos(ang) + t.z * Math.sin(ang)) * r]; });
      const A = ring(a), B = ring(b);
      if (color !== null) c.setHex(color);
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        for (const v of [A[i], B[i], B[j], A[i], B[j], A[j]]) { out.push(v[0], v[1], v[2]); if (color !== null) col.push(c.r, c.g, c.b); }
      }
    };
    /** une boule de balisage (octaèdre) centrée en p */
    const ball = (p: V3, r: number, color: number) => {
      c.setHex(color);
      const v = [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].map(([x, yy, z]) => [p[0] + x, p[1] + yy, p[2] + z]);
      for (const [i, j, k] of [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]]) for (const q of [v[i], v[j], v[k]]) { dark.push(q[0], q[1], q[2]); col.push(c.r, c.g, c.b); }
    };
    /** un câble qui pend de a à b, en quelques pas ; `marks` : boules de balisage rouges et blanches */
    const hang = (a: V3, b: V3, sag: number, r: number, wire: number | 'neon', marks = 0, birds = 0, dampers = false) => {
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(4, Math.ceil(L / 0.45));
      const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      let prev = a;
      for (let i = 1; i <= n; i++) { const pt = at(i / n); if (wire === 'neon') tube(neon, prev, pt, r, null); else tube(dark, prev, pt, r, wire); prev = pt; }
      // les amortisseurs de vibrations, tout près des pinces, sous les conducteurs des pylônes
      if (dampers) for (const t of [0.05, 0.95]) { const p = at(t), q = at(t + 0.02); tube(dark, [p[0], p[1] - 0.012, p[2]], [q[0], q[1] - 0.012, q[2]], 0.009, 0x4a4e56); tube(dark, p, [p[0], p[1] - 0.012, p[2]], 0.003, 0x4a4e56); }
      for (let k = 1; k <= marks; k++) ball(at(k / (marks + 1)), 0.045, k % 2 ? 0xe8442a : 0xf4f4f0);
      // des oiseaux posés sur le fil
      for (let k = 0; k < birds; k++) {
        const p = at(0.3 + k * 0.13), h = Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2, ox = Math.sin(h) * 0.02, oz = Math.cos(h) * 0.02;
        tube(dark, [p[0], p[1] + 0.01, p[2]], [p[0], p[1] + 0.045, p[2]], 0.016, 0x3a3430);
        tube(dark, [p[0], p[1] + 0.04, p[2]], [p[0] + ox, p[1] + 0.055, p[2] + oz], 0.011, 0x2a2420);
      }
    };
    const world = (s: Support, ax: number, ay: number): V3 => [s.x + Math.cos(s.ry) * ax, y(s.x, s.z) + ay, s.z - Math.sin(s.ry) * ax];
    spans.forEach((sp, i) => {
      const { a, b } = sp, L = Math.hypot(b.x - a.x, b.z - a.z), tower = a.kind === 'tower' && b.kind === 'tower';
      const pa = ATTACH[a.kind], pb = ATTACH[b.kind], n = Math.min(pa.length, pb.length);
      // (les deux supports regardent la ligne dans le même sens : chaque câble garde son côté)
      const flip = Math.cos(a.ry - b.ry) < 0 ? -1 : 1;
      for (let k = 0; k < n; k++) hang(world(a, pa[k][0], pa[k][1]), world(b, pb[k][0] * flip, pb[k][1]), 0.05 + L * 0.03, tower ? 0.015 : 0.01, fut ? 'neon' : cable, 0, k === 0 && (i * 7) % 5 === 1 ? 2 : 0, tower);
      // le fil de garde au sommet des pylônes, balisé sur les grandes portées
      if (tower) hang(world(a, 0, PEAK), world(b, 0, PEAK), 0.04 + L * 0.025, 0.009, cable, L > 2.8 ? 2 : 0);
    });
    // les branchements : du support au coffret
    for (const d of drops) {
      const at = ATTACH[d.s.kind], lo = at[0];
      const a = world(d.s, lo[0], lo[1]), b: V3 = [d.x, y(d.x, d.z) + 0.17, d.z];
      hang(a, b, 0.04, 0.008, fut ? 'neon' : cable);
      tube(dark, b, [d.x, y(d.x, d.z) + 0.02, d.z], 0.008, 0x4a4e56);
    }
    const geo = (pos: number[], colors: number[] | null) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return g;
    };
    if (dark.length) { const mesh = new THREE.Mesh(geo(dark, col), mats.body); mesh.castShadow = true; this.add(mesh); }
    if (neon.length) this.add(new THREE.Mesh(geo(neon, null), neonWire));
  }

  private add(m: THREE.Mesh) { this.group.add(m); this.meshes.push(m); }
}
