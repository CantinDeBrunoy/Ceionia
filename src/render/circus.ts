import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, IRON, ROPE, H, dk, horse, ladder, neonWord } from './maquette';
import { folk, type FolkO } from './barber';
import { lampPost, mark } from './police';
import { flames } from './fire';
import { ground, tufts, wheel } from './stable';
import { boulder, still } from './health';
import { viewer } from './tennis';
import { fallWater, splashWater, waterTint } from './buildingWater';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le cirque (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 14h, 25 déc. 2026), âges 2 à 5, de -1,5 à 1,5,
 * l'entrée du chapiteau vers +z. La toile est éclairée du dedans : la nuit, elle luit de ses propres couleurs (`'neon'`).
 * - Moyen Âge, le chapiteau rapiécé : la toile est cousue de draps, de rideaux et d'une culotte, que son propriétaire en
 *   caleçon vient réclamer à la couturière. Le funambule descend du mât, l'éléphant douche ceux qui le lavent.
 * - Âge industriel, l'homme-canon : le grand chapiteau à deux mâts, le canon qui fume encore, et deux jambes qui battent
 *   l'air au-dessus du trou de la toile. L'écuyère tourne dans sa piste, l'orgue à vapeur joue tout seul.
 * - Époque moderne, le clown géant : le chapiteau est son chapeau, on entre par sa bouche. Les trapézistes en plein air, la
 *   toute petite voiture d'où sortent sept clowns, et l'éléphant à la retraite qui fait la queue, son billet à la trompe.
 * - Âge futuriste, la toile s'est envolée : des drones la tiennent au-dessus de la piste ouverte et de ses gradins, un
 *   éléphant de lumière tourne en équilibre sur sa boule, et le machiniste n'a pas lâché la corde à temps.
 * La grande parade (`shows/parade.ts`) sort par l'entrée (0, `DOOR[âge]`), file tout droit et revient saluer : l'allée
 * (|x| < 0,25) et le parvis (x de -0,7 à 0,95, z de 0,88 à 1,3) restent libres à chaque âge.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, GOLD = 0xe8b83a, NOSE = 0xe8202a;
/** Le seuil de l'entrée (z), à chaque âge : la parade en part et y revient */
export const DOOR = [0.46, 0.46, 0.46, 0.5, 0.49, 0.5];
export const BULBS = [0xffe2a0, 0xff9a6a, 0xffd0e8, 0xfff4d0, 0xa8e8ff];
export const NEONS = [0xff4aa8, 0x4ae8ff, 0xffe24a, 0x9a6aff, 0x4aff9a];

// ---------- Pièces partagées avec la fête foraine et le parc aquatique ----------

/**
 * Toile tendue : une liste de méridiens (chacun du bord vers le mât, de gauche à droite vus du dehors), une bande entre deux
 * voisins, coupée à chaque rang. `col` donne la couleur de la bande `i` au rang `j` (`null` : ouverte)
 */
export function canvas(f: Lean, M: V3[][], col: (i: number, j: number) => number | null, glow: Glow = false, closed = true) {
  const by = new Map<number, number[]>(), n = M.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = M[i], b = M[(i + 1) % n];
    for (let j = 0; j + 1 < a.length; j++) {
      const c = col(i, j); if (c === null) continue;
      const t = by.get(c) ?? []; by.set(c, t);
      const flat = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-5;
      if (!flat(a[j], b[j])) t.push(...a[j], ...b[j], ...b[j + 1]);
      if (!flat(a[j + 1], b[j + 1])) t.push(...a[j], ...b[j + 1], ...a[j + 1]);
    }
  }
  for (const [c, t] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); f.add(g, 0, 0, 0, c, glow); }
}
/** Méridiens d'une toile ronde de profil `prof` (rayon, hauteur), la bande 0 centrée sur +z */
export function round(prof: [number, number][], n: number, cx = 0, cz = 0, a0 = -PI / n): V3[][] {
  return Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * PI * 2; return prof.map(([r, y]) => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r] as V3); });
}
/** Lambrequin : une pointe pendue au bord de la toile sous chaque bande */
export function valance(f: Lean, M: V3[][], h: number, col: (i: number) => number | null, glow: Glow = false, cx = 0, cz = 0, out = 0.012, closed = true) {
  const push = (p: V3): V3 => { const d = Math.hypot(p[0] - cx, p[2] - cz) || 1; return [p[0] + ((p[0] - cx) / d) * out, p[1], p[2] + ((p[2] - cz) / d) * out]; };
  const n = M.length, by = new Map<number, number[]>();
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const c = col(i); if (c === null) continue;
    const a = push(M[i][0]), b = push(M[(i + 1) % n][0]), t = by.get(c) ?? []; by.set(c, t);
    t.push(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h, (a[2] + b[2]) / 2, ...b);
  }
  for (const [c, t] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); f.add(g, 0, 0, 0, c, glow); }
}
/** Pièce plate (tournée vers +z) posée sur un pan de toile, du bord (r0, y0) au haut (r1, y1), à l'angle `az`, à la part `u` du pan */
export function pinned(f: Lean, g: THREE.BufferGeometry, cx: number, cz: number, lo: [number, number], hi: [number, number], az: number, u: number, c: number, glow: Glow = false, lift = 0.006) {
  const b = Math.atan2(lo[0] - hi[0], hi[1] - lo[1]), r = lo[0] + (hi[0] - lo[0]) * u + Math.cos(b) * lift, y = lo[1] + (hi[1] - lo[1]) * u + Math.sin(b) * lift;
  f.add(g.rotateX(-b).rotateY(az), cx + Math.sin(az) * r, y, cz + Math.cos(az) * r, c, glow);
}
/** Guirlande : le fil qui pend de `a` à `b`, `n` ampoules (ou lampions, `r`) allumées la nuit */
export function strand(f: Lean, a: V3, b: V3, n: number, sag: number, cols: number[], glow: Glow = true, r = 0.012, wire = 0x5a5048, seed = 0) {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], m = Math.max(2, Math.ceil(n / 3));
  for (let k = 0; k < m; k++) f.tube(at(k / m), at((k + 1) / m), 0.0018, wire, false, 3);
  for (let k = 0; k < n; k++) { const q = at((k + 0.5) / n); f.add(new THREE.OctahedronGeometry(r, 0), q[0], q[1] - r, q[2], cols[(k + seed) % cols.length], glow); }
}
/** Fanions triangulaires pendus à un fil */
export function bunting(f: Lean, a: V3, b: V3, n: number, sag: number, cols: number[]) {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], ry = -Math.atan2(b[2] - a[2], b[0] - a[0]);
  for (let k = 0; k < 4; k++) f.tube(at(k / 4), at((k + 1) / 4), 0.0018, ROPE, false, 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.02, 0, 0, 0, -0.045, 0, 0.02, 0, 0, -0.02, 0, 0, 0.02, 0, 0, 0, -0.045, 0], 3));
  for (let k = 0; k < n; k++) { const q = at((k + 0.5) / n); f.add(g.clone(), q[0], q[1], q[2], cols[k % cols.length], false, 0, 0, ry); }
}
/** Drapeau immobile en haut d'une hampe, à deux pointes */
export function flag(f: Lean, x: number, y: number, z: number, h: number, w: number, c: number, pole = 0x6e523c, glow: Glow = false) {
  f.cyl(0.006, 0.008, h, 5, x, y, z, pole); f.ball(0.014, x, y + h, z, GOLD);
  const t = w * 0.5, s = new THREE.Shape([[0, 0], [w, 0.012], [w * 0.72, -t / 2], [w, -t], [0, -t + 0.01]].map(([a, b]) => new THREE.Vector2(a, b)));
  for (const k of [0, 1]) { const g = new THREE.ShapeGeometry(s); if (k) g.setIndex(Array.from(g.index!.array).reverse()); f.add(g, x, y + h - 0.02, z, c, glow, 0, 0, 0.3); }
}
/** Étoile à cinq branches, face vers +z */
export function star(r: number, q = r * 0.42): THREE.BufferGeometry {
  return new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, k) => new THREE.Vector2(Math.sin((k / 5) * PI) * (k % 2 ? q : r), Math.cos((k / 5) * PI) * (k % 2 ? q : r)))));
}
/** Ballons au bout de leurs fils, tenus en (x, y, z) */
export function balloons(f: Lean, x: number, y: number, z: number, cols: number[], h = 0.24, glow: Glow = false) {
  cols.forEach((c, k) => { const a = k * 2.4, r = k ? 0.045 : 0, b: V3 = [x + Math.sin(a) * r, y + h + (k % 3) * 0.022, z + Math.cos(a) * r]; f.tube([x, y, z], b, 0.0012, 0xe8e8e8, false, 3); f.ball(0.03, b[0], b[1] + 0.03, b[2], c, glow, 1, 1.18, 1); });
}

export interface JumboO { k?: number; coat?: number; cloth?: number; trim?: number; trunk?: V3[]; glow?: Glow; y?: number; saddle?: boolean; lift?: number }
/** Éléphant tourné vers +z local, haut de 0,36 à l'échelle 1 ; `trunk` : les points de sa trompe ; il marche au pas */
export function jumbo(f0: Lean, x: number, z: number, ry: number, o: JumboO = {}): Lean {
  const g = f0.sub(x, z, ry, o.k ?? 1), y = (o.y ?? 0) / (o.k ?? 1), c = o.coat ?? 0x98939c, d = dk(c, 0.82), G = o.glow ?? false, F = o.cloth ?? 0xc8402e, T = o.trim ?? GOLD;
  for (const s of [-1, 1]) for (const [u, k] of [[-0.085, 0], [0.1, 1]]) {
    const a = (s > 0) === !!k ? 0.022 : -0.012; g.tube([s * 0.058, y + 0.17, u], [s * 0.06, y + 0.012, u + a], 0.036, d, G, 7);
    g.wall(0.038, 0.04, 0.014, 7, s * 0.06, y, u + a, dk(c, 0.7), G);
  }
  g.ball(1, 0, y + 0.21, 0, c, G, 0.108, 0.105, 0.17, 1); g.ball(1, 0, y + 0.275, 0.175, c, G, 0.077, 0.083, 0.078, 1);
  // la trompe, les oreilles en éventail, les défenses, l'œil, la queue
  const t = o.trunk ?? [[0, 0.25, 0.24], [0, 0.18, 0.285], [0, 0.1, 0.29], [0, 0.04, 0.315]];
  for (let k = 0; k + 1 < t.length; k++) g.tube([t[k][0], y + t[k][1], t[k][2]], [t[k + 1][0], y + t[k + 1][1], t[k + 1][2]], 0.03 - k * 0.0055, k % 2 ? c : dk(c, 0.93), G, 6);
  for (const s of [-1, 1]) {
    const ear = new THREE.Shape(); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2, r = 0.075 * (1 + 0.22 * Math.cos(a - 0.9)); if (k) ear.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ear.moveTo(r, 0); }
    const e = new THREE.ShapeGeometry(ear).scale(s, 1, 1).translate(s * 0.066, 0, 0);
    for (const q of [0, 1]) { const h = e.clone(); if ((s < 0) !== !!q) h.scale(1, 1, 1); const ix = Array.from(h.index!.array); if ((s < 0) !== !!q) ix.reverse(); h.setIndex(ix); g.add(h.rotateY(-s * 0.5), s * 0.052, y + 0.285, 0.15, q ? d : 0xd8a0a4, G); }
    g.add(new THREE.ConeGeometry(0.011, 0.085, 5, 1, true).rotateX(PI / 2 - 0.35), s * 0.04, y + 0.225, 0.26, 0xf4efe0, G); g.box(0.012, 0.016, 0.012, s * 0.062, y + 0.292, 0.218, 0x17171c, G);
  }
  g.tube([0, y + 0.25, -0.165], [0, y + 0.13, -0.19], 0.007, d, G, 3); g.ball(0.013, 0, y + 0.12, -0.19, 0x4a4a52);
  if (o.saddle !== false) {
    // la couverture brodée et sa frange, la coiffe du front
    const cl = new THREE.CylinderGeometry(0.114, 0.114, 0.17, 9, 1, true, -PI * 0.42, PI * 0.84).rotateX(PI / 2).rotateZ(PI);
    g.add(cl.scale(1, -1, -1), 0, y + 0.206, -0.01, F); for (const u of [-0.095, 0.075]) g.add(new THREE.CylinderGeometry(0.117, 0.117, 0.014, 9, 1, true, -PI * 0.42, PI * 0.84).rotateX(PI / 2).rotateZ(PI).scale(1, -1, -1), 0, y + 0.206, u, T, G);
    g.add(new THREE.ConeGeometry(0.045, 0.075, 3).rotateX(PI), 0, y + 0.33, 0.2, F, false, 0, -0.55); g.ball(0.013, 0, y + 0.365, 0.2, T, G);
  }
  return g;
}

/** Clown : les cheveux en deux houppes, le nez rouge, la collerette, le chapeau pointu et les chaussures trop grandes */
export function clown(K: ModelKit, f: Lean, x: number, z: number, ry: number, suit: number, hair: number, o: FolkO = {}): Lean {
  const g = folk(K, f, x, z, ry, suit, { legs: suit, hair, ...o }), t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07);
  for (const s of [-1, 1]) { g.ball(0.017, s * 0.024, t + 0.094, -0.004, hair); if (!o.sit) g.shell('b', 0.026, 0.014, 0.046, s * 0.017, o.y ?? 0, 0.014, 0xd8352e); }
  g.add(new THREE.OctahedronGeometry(0.0105, 0), 0, t + 0.086, 0.02, NOSE); g.wall(0.02, 0.044, 0.012, 7, 0, t + 0.062, 0, WHITE);
  return g;
}

/** Baladin sur la corde ou gymnaste : bras en croix, la perche en main */
function walker(K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number) {
  const draw = (q: Parts) => {
    const g = folk({ sway: K.sway, turn: K.turn, smoke: K.smoke }, f.on(q, [0, 0, 0]), x, z, ry, c, { y, legs: WHITE, L: [-0.075, y + 0.1, 0.03], R: [0.075, y + 0.1, 0.03], step: 0.03, hat: 'cone', hatColor: GOLD });
    g.tube([-0.3, y + 0.075, 0.034], [0, y + 0.107, 0.034], 0.0045, WHITE, false, 4); g.tube([0, y + 0.107, 0.034], [0.3, y + 0.075, 0.034], 0.0045, WHITE, false, 4);
    // deux oiseaux qui n'aident pas
    g.ball(0.016, 0.27, y + 0.098, 0.034, 0x5a86c8, false, 1.4, 1, 1); g.ball(0.01, 0.288, y + 0.11, 0.034, 0x5a86c8); g.ball(0.016, 0.225, y + 0.102, 0.034, 0x5a86c8, false, 1.4, 1, 1);
  };
  if (K.fan) K.fan(draw, f.w(x, y, z), [Math.sin(ry), 0, Math.cos(ry)], 0.13, 0.32, 0); else draw(f.p);
}

/** Roulotte tournée vers +z local : caisse peinte, toit en berceau, fenêtre allumée, porte et marches, tuyau de poêle */
function caravan(f0: Lean, x: number, z: number, ry: number, body: number, trim: number, roof: number, K?: ModelKit) {
  const f = f0.sub(x, z, ry), L = 0.46, D = 0.24, y = 0.09, h = 0.19;
  f.box(L, 0.018, D, 0, y - 0.018, 0, dk(trim, 0.7)); f.shell('tb', L, h, D, 0, y, 0, body);
  f.add(new THREE.CylinderGeometry(D * 0.56, D * 0.56, L + 0.06, 8, 1, false, -PI / 2, PI).rotateZ(PI / 2).rotateX(-PI / 2).scale(1, 0.62, 1), 0, y + h - 0.004, 0, roof);
  for (const u of [-L / 2 + 0.01, L / 2 - 0.01]) f.box(0.02, h, D + 0.012, u, y, 0, trim);
  f.plate(L, 0.016, 0.012, 0, y + h - 0.016, D / 2, trim); f.plate(L, 0.014, 0.012, 0, y + 0.04, D / 2, trim);
  for (const s of [-1, 1]) for (const u of [-1, 1]) wheel(f, u * 0.14, 0.06, s * (D / 2 - 0.006), 0.06, trim);
  f.plate(0.1, 0.085, 0.006, -0.1, y + 0.075, D / 2, LIT, true); f.plate(0.006, 0.085, 0.01, -0.1, y + 0.075, D / 2, trim); for (const s of [-1, 1]) f.plate(0.034, 0.095, 0.012, -0.1 + s * 0.068, y + 0.07, D / 2, trim);
  f.plate(0.08, 0.15, 0.008, 0.11, y + 0.005, D / 2, trim); f.plate(0.04, 0.045, 0.012, 0.11, y + 0.09, D / 2, LIT, true); for (let k = 0; k < 2; k++) f.box(0.09, 0.03 + k * 0.03, 0.04, 0.11, 0, D / 2 + 0.075 - k * 0.04, C.wood);
  f.shell('bfd', 0.006, 0.085, 0.08, L / 2 + 0.003, y + 0.07, 0, LIT, true);
  f.cyl(0.012, 0.012, 0.08, 5, -0.13, y + h + 0.05, -0.03, IRON); if (K) K.smoke(...f.w(-0.13, y + h + 0.15, -0.03), 1);
}

export function circusModel(p: Parts, age: number, K: ModelKit, v: number) { [age2, age3, age4, age5][Math.max(2, Math.min(5, age)) - 2](p, K, ((v % 3) + 3) % 3); }

/* ------------------------------------------- Moyen Âge : le chapiteau rapiécé ------------------------------------------- */
const T2 = { cz: -0.28, n: 16, wall: [[0.74, 0], [0.76, 0.28]] as [number, number][], roof: [[0.8, 0.27], [0.58, 0.44], [0.35, 0.64], [0.14, 0.9], [0, 1.02]] as [number, number][] };
const SCRAPS = [
  [0xc8583e, 0xead9a8, 0x4f7fb0, 0xd9a63c, 0x7f9f5a, 0xf0dcae, 0xb05a78, 0xe2b48a],
  [0x4f7fb0, 0xead9a8, 0xc8583e, 0x7fa8a0, 0xd9a63c, 0xf0dcae, 0x7a6aa0, 0xe2b48a],
  [0x7f9f5a, 0xead9a8, 0xd9a63c, 0xc8583e, 0x4f7fb0, 0xf0dcae, 0xc87a4a, 0xe2c08a]];

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), { cz, n, wall, roof } = T2, S = SCRAPS[v], WOOD = 0x9a6e48, DARK = 0x6a4e38, SAND = 0xcdb688;
  ground(f, 0, -0.12, 1.02, 1.06, SAND, 31, -0.004, 30, 2.4); ground(f, 0, 0.98, 0.72, 0.42, dk(SAND, 1.03), 33, -0.002, 22, 3);
  tufts(f, [[-1.38, 0.35], [-0.95, -1.35], [1.32, 0.35], [1.36, 1.36], [-0.6, 1.42], [0.85, -1.36], [1.4, -1.1]]);
  // la toile : chaque pièce vient d'ailleurs, jamais deux pareilles côte à côte ; à la nuit, les bougies la traversent
  const scrap = (i: number, j: number) => S[(i * 3 + j * 5 + Math.floor(H(i, j + 60) * 2)) % 8];
  const W = round(wall, n, 0, cz), R = round(roof, n, 0, cz);
  canvas(f, W, (i) => (i === 0 ? null : S[[1, 5, 7, 5][i % 4]]), 'neon'); canvas(f, R, scrap, 'neon');
  valance(f, R, 0.055, (i) => S[(i * 5 + 3) % 8], false, 0, cz, 0.002);
  // les coutures à gros points, les pois et les rayures des tissus
  for (let i = 0; i < n; i++) { const a = -PI / n + (i / n) * PI * 2; for (let j = 0; j < 2; j++) for (const u of [0.25, 0.7]) pinned(f, new THREE.PlaneGeometry(0.05, 0.009), 0, cz, roof[j], roof[j + 1], a, u, WHITE, false, 0.008); }
  const dots = (az: number, j: number, c: number) => { for (let k = 0; k < 6; k++) pinned(f, new THREE.CircleGeometry(0.018, 6), 0, cz, roof[j], roof[j + 1], az + ((k % 3) - 1) * 0.085, 0.3 + Math.floor(k / 3) * 0.36, c, 'neon', 0.012); };
  const bars = (az: number, j: number, c: number) => { for (let k = 0; k < 4; k++) pinned(f, new THREE.PlaneGeometry(0.018, 0.24), 0, cz, roof[j], roof[j + 1], az + (k - 1.5) * 0.09, 0.5, c, 'neon', 0.012); };
  const g16 = (PI * 2) / n; dots(g16 * 4, 0, WHITE); dots(-g16, 0, 0xf2e8cf); bars(0, 0, 0xc8583e); bars(g16 * 3, 1, 0x7a5a8a); dots(g16, 1, 0xc8583e); bars(-g16 * 3, 0, WHITE);
  // la culotte cousue au beau milieu, et la chemise du même
  const BLUE = [0x2f5a9a, 0xa83a4a, 0x7a3a8a][v], pants = (k: number) => new THREE.ShapeGeometry(new THREE.Shape([[-0.075, 0.1], [0.075, 0.1], [0.115, -0.15], [0.028, -0.15], [0, -0.02], [-0.028, -0.15], [-0.115, -0.15]].map(([a, b]) => new THREE.Vector2(a * k, b * k))));
  pinned(f, pants(1.12), 0, cz, roof[0], roof[1], 0.72, 0.52, WHITE, 'neon', 0.014); pinned(f, pants(1), 0, cz, roof[0], roof[1], 0.72, 0.52, BLUE, 'neon', 0.018); pinned(f, new THREE.PlaneGeometry(0.15, 0.022), 0, cz, roof[0], roof[1], 0.72, 0.84, 0xe8b83a, 'neon', 0.021);
  pinned(f, new THREE.PlaneGeometry(0.05, 0.05).rotateZ(0.3), 0, cz, roof[0], roof[1], 0.67, 0.42, 0xd9a63c, 'neon', 0.022);
  const shirt = new THREE.ShapeGeometry(new THREE.Shape([[-0.05, 0.09], [0.05, 0.09], [0.17, 0.05], [0.15, 0], [0.065, 0.025], [0.07, -0.1], [-0.07, -0.1], [-0.065, 0.025], [-0.15, 0], [-0.17, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)))); pinned(f, shirt, 0, cz, roof[1], roof[2], -0.18, 0.45, WHITE, 'neon', 0.014);
  // le mât et son drapeau, les haubans et leurs piquets
  flag(f, 0, 1.0, cz, 0.28, 0.2, TEAM_FLAG);
  for (let i = 1; i < n; i += 2) { if (i === 1 || i === n - 1) continue; const a = -PI / n + (i / n) * PI * 2, s = Math.sin(a), c = Math.cos(a); f.tube([s * 0.8, 0.27, cz + c * 0.8], [s * 1.0, 0.01, cz + c * 1.0], 0.0035, ROPE, false, 3); f.tube([s * 1.0, 0.05, cz + c * 1.0], [s * 0.98, 0, cz + c * 0.98], 0.008, DARK, false, 4); }
  // l'entrée : la lumière du dedans, les deux pans relevés, les torches
  f.plate(0.32, 0.27, 0.004, 0, 0, cz + 0.68, LIT, true); f.plate(0.3, 0.05, 0.004, 0, 0, cz + 0.69, 0x9a7a4a);
  for (const s of [-1, 1]) {
    f.add(new THREE.CylinderGeometry(0.022, 0.045, 0.16, 6, 1, true), s * 0.165, 0.2, cz + 0.755, S[0]); f.add(new THREE.CylinderGeometry(0.04, 0.022, 0.12, 6, 1, true), s * 0.165, 0.065, cz + 0.755, S[0]); f.wall(0.026, 0.026, 0.014, 6, s * 0.165, 0.115, cz + 0.755, GOLD);
    f.cyl(0.01, 0.013, 0.34, 5, s * 0.3, 0, 0.56, DARK); f.wall(0.024, 0.014, 0.03, 6, s * 0.3, 0.33, 0.56, IRON); flames(f, s * 0.3, 0.35, 0.56, 0.42, 3, 2 + s);
  }
  // l'enseigne : un drap peint, le soleil et la lune qui se font face
  for (const s of [-1, 1]) f.tube([s * 0.44, 0, 0.62], [s * 0.42, 0.62, 0.6], 0.011, WOOD, false, 5); f.tube([-0.46, 0.6, 0.6], [0.46, 0.61, 0.6], 0.009, WOOD, false, 5);
  f.plate(0.76, 0.16, 0.008, 0, 0.435, 0.6, 0xf2e6c4); f.shell('rlbf', 0.76, 0.16, 0.006, 0, 0.435, 0.596, 0xd8c8a0);
  f.add(star(0.066, 0.045), -0.2, 0.515, 0.606, 0xe8a83a); f.add(new THREE.CircleGeometry(0.043, 9), -0.2, 0.515, 0.608, 0xf6cc5a); f.add(new THREE.CircleGeometry(0.055, 10), 0.2, 0.515, 0.606, 0x5a76a8); f.add(new THREE.CircleGeometry(0.046, 9), 0.222, 0.522, 0.608, 0xf2e6c4);
  for (const [x, c] of [[-0.2, 0x8a5a20], [0.17, WHITE]]) { for (const s of [-1, 1]) f.plate(0.008, 0.01, 0.002, x + s * 0.013, 0.52, 0.609, c); f.plate(0.024, 0.006, 0.002, x, 0.498, 0.609, c); }
  for (const x of [-0.06, 0, 0.06]) f.add(star(0.022), x, 0.515, 0.606, 0xc8583e);
  strong(f, K, S, DARK); sewing(f, K, WOOD, DARK, BLUE); washing(f, K, v); ropewalk(f, K, DARK, S); band(f, K, WOOD, DARK, S);
  caravan(f, -1.12, -0.5, PI / 2 - 0.35, [0x7a9a58, 0x4f7fb0, 0xb8523e][v], 0xe0c890, 0x8a5a3a, K); caravan(f, 0.42, -1.27, PI, [0xb8523e, 0x7a9a58, 0x4f7fb0][v], 0xe0c890, 0x7a4a34);
  // le linge de la troupe entre la roulotte et son piquet : il manque des draps
  f.cyl(0.009, 0.011, 0.36, 5, -0.55, 0, -1.34, DARK); f.cyl(0.009, 0.011, 0.36, 5, -1.2, 0, -1.2, DARK); f.tube([-0.55, 0.34, -1.34], [-1.2, 0.34, -1.2], 0.003, ROPE, false, 3);
  for (let k = 0; k < 4; k++) { const t = 0.16 + k * 0.23; f.box(0.1, 0.13 - (k % 2) * 0.04, 0.006, -0.55 - 0.65 * t, 0.205 + (k % 2) * 0.04, -1.34 + 0.14 * t, S[(k * 3 + 1) % 8], false, 0, 0.21); }
  if (K.far) far2(K.far(), v);
}

/** Devant à droite, l'homme fort et ses deux tonneaux au bout d'une perche, que la petite tient sans effort par-dessous ; le resquilleur sous la toile */
function strong(f: Lean, K: ModelKit, S: number[], DARK: number) {
  const x = 1.2, z = 1.12, g = folk(K, f, x, z, 1.0, SKIN[0], { legs: 0xc8402e, bald: true, beard: [0x2a2018, 0.014, 0.05], L: [-0.075, 0.245, 0.01], R: [0.075, 0.245, 0.01] });
  g.box(0.03, 0.04, 0.036, -0.012, 0.09, 0.002, 0xd8a03a); for (const d of [-1, 1]) g.shell('tb', 0.02, 0.016, 0.02, d * 0.07, 0.19, 0.005, DARK);
  g.tube([-0.26, 0.255, 0.01], [0.26, 0.255, 0.01], 0.007, DARK, false, 5);
  for (const d of [-1, 1]) { const q = new THREE.CylinderGeometry(0.062, 0.062, 0.05, 9).rotateZ(PI / 2); g.add(q, d * 0.27, 0.255, 0.01, 0x8a5e3c); g.add(new THREE.CylinderGeometry(0.052, 0.062, 0.03, 9, 1).rotateZ(-d * PI / 2), d * 0.31, 0.255, 0.01, 0x7a5030); g.add(new THREE.CylinderGeometry(0.052, 0.062, 0.03, 9, 1).rotateZ(d * PI / 2), d * 0.23, 0.255, 0.01, 0x7a5030); g.add(new THREE.CylinderGeometry(0.064, 0.064, 0.01, 9, 1, true).rotateZ(PI / 2), d * 0.27, 0.255, 0.01, IRON); }
  f.cyl(0.13, 0.14, 0.03, 9, x, -0.012, z, 0xb08a5c);
  const c = f.sub(x - 0.2, z - 0.02, 1.1, 0.78); folk(K, c, 0, 0, 0, S[6], { skirt: S[6], hair: 0xd8b060, long: true, L: [-0.05, 0.2, 0.02], R: [0.05, 0.2, 0.02] });
  // le resquilleur : la tête est déjà dedans, il reste les jambes et le fond de culotte
  const a = -0.62, h = f.sub(Math.sin(a) * 0.83, T2.cz + Math.cos(a) * 0.83, a); h.ball(0.034, 0, 0.034, -0.035, S[2], false, 1.05, 0.95, 1.1); for (const d of [-1, 1]) { h.tube([d * 0.018, 0.026, -0.02], [d * 0.03, 0.02, 0.075], 0.014, S[2], false, 5); h.box(0.022, 0.034, 0.018, d * 0.03, 0.004, 0.082, DARK); }
  h.box(0.022, 0.018, 0.003, 0.012, 0.03, 0.003, S[3], false, 0.3);
}

/** La couturière sur son échelle, le propriétaire de la culotte en caleçon, sa femme qui rit */
function sewing(f: Lean, K: ModelKit, WOOD: number, DARK: number, BLUE: number) {
  const { cz } = T2, az = 1.02, s = Math.sin(az), c = Math.cos(az);
  ladder(f.p, f.w(s * 1.06, 0, cz + c * 1.06), f.w(s * 0.79, 0.36, cz + c * 0.79), 6, WOOD);
  const g = folk(still(K), f, s * 0.985, cz + c * 0.985, az + PI, 0xb05a78, { y: 0.15, skirt: 0x8a4a60, hair: 0xb8b0a8, long: true, L: [-0.05, 0.25, 0.06], R: [0.06, 0.33, 0.06] }); g.tube([0.06, 0.33, 0.06], [-0.04, 0.33, 0.15], 0.002, 0xc83a3a, false, 3); g.ball(0.02, -0.05, 0.25, 0.07, 0xc83a3a);
  // lui : torse nu, caleçon à pois, chaussettes, les bras au ciel
  const m = folk(K, f, 0.68, 0.6, PI + 0.5, SKIN[0], { skin: SKIN[0], legs: SKIN[0], hair: 0x5a3a24, bald: true, beard: [0x5a3a24, 0.03], L: [-0.06, 0.2, 0.03], R: [0.075, 0.225, 0.05], work: { s: 1, amp: 0.35, freq: 1.2 } });
  m.shell('b', 0.062, 0.05, 0.044, 0, 0.04, 0, WHITE); for (const [x, y] of [[-0.018, 0.05], [0.014, 0.066], [0.02, 0.046], [-0.01, 0.078]]) for (const d of [1, -1]) m.add(new THREE.CircleGeometry(0.006, 5).rotateY(d > 0 ? 0 : PI), x, y, d * 0.0225, NOSE);
  for (const d of [-1, 1]) m.shell('b', 0.024, 0.022, 0.026, d * 0.014, 0, 0, BLUE);
  folk(K, f, 0.86, 0.56, PI + 0.95, 0x7f9f5a, { skirt: 0x6a8a4a, hair: 0x8a5a30, long: true, L: [-0.012, 0.165, 0.03], R: [0.012, 0.165, 0.03] });
  // le panier à chiffons
  f.wall(0.05, 0.038, 0.05, 7, 1.02, 0, 0.42, DARK); f.ball(0.042, 1.02, 0.055, 0.42, 0x4f7fb0, false, 1, 0.6, 1); f.ball(0.028, 1.045, 0.07, 0.43, 0xd9a63c, false, 1, 0.6, 1);
}

/** La toilette de l'éléphant : la brosse, le baquet, et la trompe qui arrose le laveur */
function washing(f: Lean, K: ModelKit, v: number) {
  const x = 1.14, z = -0.52, ry = 0.5; ground(f, x, z + 0.02, 0.33, 0.36, 0xa88a5c, 37, 0.0005, 14, 2);
  f.p.water(splashWater(0.12, 9), f.X(x + 0.1, z), f.base + 0.004, f.Z(x + 0.1, z + 0.27), waterTint(0x6fa8b8, 0.03));
  const e = jumbo(f, x, z, ry, { k: 1.08, cloth: [0xc8402e, 0x2f6a9a, 0x7a4a8a][v], trunk: [[0, 0.25, 0.24], [0.02, 0.24, 0.3], [0.06, 0.29, 0.335], [0.12, 0.33, 0.32]] });
  const j = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.125, 0.335, 0.318), new THREE.Vector3(0.22, 0.43, 0.27), new THREE.Vector3(0.235, 0.2, 0.18)), 6, 0.012, 4); j.computeBoundingBox();
  const q = e.w(0, 0, 0); f.p.water(fallWater(j.scale(e.k, e.k, e.k), 0.42, 0.18), q[0], q[1], q[2], 0xbfe4ee, e.ry);
  // le laveur trempé, sa brosse ; le petit qui frotte la patte sur son tabouret
  folk(K, e, 0.235, 0.175, -PI / 2, 0x8a7a5a, { hat: 'brim', hatColor: 0xd8c08a, L: [-0.04, 0.2, 0.05], R: [0.05, 0.2, 0.05] });
  const b = folk(K, f, x - 0.27, z + 0.05, PI / 2 + 0.2, 0xd9a63c, { y: 0.06, hair: 0x3a2a20, R: [0.03, 0.17, 0.085], work: { s: 1, amp: 0.4, freq: 1.4, tool: (h, w) => h.box(0.05, 0.02, 0.026, w[0], w[1] - 0.01, w[2] + 0.014, C.wood) } }); b.cyl(0.045, 0.05, 0.06, 7, 0, 0, 0, C.wood);
  f.cup(0.06, 0.05, 0.06, 9, x + 0.02, 0, z + 0.5, 0x9a6a44); f.wall(0.0615, 0.0585, 0.012, 9, x + 0.02, 0.036, z + 0.5, IRON); f.ball(0.03, x, 0.068, z + 0.5, WHITE, false, 1.2, 0.6, 1); f.ball(0.022, x + 0.035, 0.066, z + 0.49, WHITE, false, 1, 0.7, 1);
  boulder(f, x + 0.24, 0.045, z - 0.5, 0.09, 0xd8c070, 0.7); boulder(f, x + 0.12, 0.035, z - 0.58, 0.07, 0xcdb260, 0.7);
}

/** Le funambule : la corde du mât au grand poteau, ses lampions, l'homme et sa perche, le chapeau à sous */
function ropewalk(f: Lean, K: ModelKit, DARK: number, S: number[]) {
  const { cz } = T2, a: V3 = [0, 1.05, cz], b: V3 = [-1.2, 0.8, 1.18];
  f.cyl(0.014, 0.02, 0.86, 6, b[0], 0, b[2], DARK); f.ball(0.02, b[0], 0.87, b[2], GOLD);
  for (const [dx, dz] of [[-0.2, 0.18], [0.04, 0.26], [-0.24, -0.08]]) f.tube([b[0], 0.8, b[2]], [b[0] + dx, 0.01, b[2] + dz], 0.003, ROPE, false, 3);
  f.tube(a, b, 0.005, 0xe8dcc0, false, 4);
  const t = 0.56, at = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], w = at(t);
  walker(K, f, w[0], w[1] + 0.004, w[2], Math.atan2(b[0] - a[0], b[2] - a[2]), 0xc8402e);
  // les lampions de papier, du mât aux poteaux
  for (const [k, e] of ([[-1.32, 0.52, 0.02], [1.42, 0.52, 0.62], [1.4, 0.5, -0.06]] as V3[]).entries()) { f.cyl(0.009, 0.012, e[1] + 0.02, 5, e[0], 0, e[2], DARK); strand(f, [0, 1.08, cz], e, k === 1 ? 9 : 7, 0.06, [S[0], S[3], S[4], S[2]].map((c) => dk(c, 1.12)), 'neon', 0.023, 0x6a5c4c, k); }
  strand(f, b, [-1.32, 0.52, 0.02], 6, 0.07, [S[3], S[0], S[2]], 'neon', 0.023, 0x6a5c4c);
}

/** À gauche, les baladins : le jongleur, le tambour et la flûte, les gamins sur leur rondin, le chapeau à sous et l'ours au tutu */
function band(f: Lean, K: ModelKit, WOOD: number, DARK: number, S: number[]) {
  const jx = -0.92, jz = 0.62, hy = 0.29;
  const j = folk(still(K), f, jx, jz, 0.5, S[4], { legs: S[0], hat: 'cone', hatColor: S[3], L: [-0.055, 0.15, 0.045], R: [0.055, 0.15, 0.045] }); j.shell('b', 0.029, 0.072, 0.037, 0.0145, 0.069, 0, S[0]);
  const w = j.w(0, hy, 0.045), T = j.on(K.turn(w, [Math.sin(0.5), 0, Math.cos(0.5)], 0.7), w);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; T.ball(0.016, Math.sin(a) * 0.085, hy + Math.cos(a) * 0.115, 0.045, [S[0], GOLD, 0x4f7fb0, WHITE, 0x7f9f5a][k]); }
  const d = folk(K, f, -1.24, 0.42, 0.9, S[2], { hat: 'cap', hatColor: S[0], L: [-0.04, 0.13, 0.06], R: [0.04, 0.15, 0.06], work: { s: 1, amp: 0.45, freq: 1.8 } }); d.add(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 9), 0, 0.09, 0.07, 0xc8402e); d.add(new THREE.CircleGeometry(0.045, 9).rotateX(-PI / 2), 0, 0.121, 0.07, 0xf2e8cf);
  const fl = folk(K, f, -1.3, 0.66, 1.15, S[6], { legs: 0x5a4a3a, hat: 'brim', hatColor: 0x6a8a4a, L: [-0.012, 0.155, 0.045], R: [0.03, 0.145, 0.055] }); fl.tube([-0.004, 0.165, 0.022], [0.05, 0.13, 0.085], 0.0055, WOOD, false, 4);
  // le rondin et les petits, le nez en l'air ; le chapeau et les sous
  f.add(new THREE.CylinderGeometry(0.032, 0.032, 0.4, 7).rotateZ(PI / 2), -0.86, 0.03, 1.3, DARK, false, 0, 0, 0.35);
  for (const [k, u] of [-0.13, 0, 0.13].entries()) viewer(K, f, -0.86 + u * 0.94, 1.3 - u * 0.34, PI + 0.35 - 0.3, 0.06, [S[3], S[0], S[4]][k], { up: k === 1, long: k === 2 });
  f.cup(0.03, 0.036, 0.03, 7, -0.7, 0, 0.8, 0x5a4a6a); f.cyl(0.055, 0.055, 0.004, 9, -0.7, 0, 0.8, 0x5a4a6a); for (let k = 0; k < 4; k++) f.add(new THREE.CircleGeometry(0.01, 6).rotateX(-PI / 2), -0.7 + H(k, 91) * 0.1 - 0.05, 0.031 - (k > 1 ? 0.024 : 0), 0.8 + H(k, 92) * 0.12 - 0.02, GOLD);
}

function far2(q: Parts, v: number) {
  const f = new Lean(q), { cz, wall, roof } = T2, S = SCRAPS[v], n = 10, W = round(wall, n, 0, cz), R = round([roof[0], roof[2], roof[4]], n, 0, cz);
  ground(f, 0, -0.12, 1.02, 1.06, 0xcdb688, 31, -0.004, 10, 2.4); ground(f, 0, 0.98, 0.72, 0.42, 0xd2bc8e, 33, -0.002, 8, 3);
  canvas(f, W, (i) => (i === 0 ? LIT : S[[1, 5, 7, 5][i % 4]]), 'neon'); canvas(f, R, (i, j) => S[(i * 3 + j * 5) % 8], 'neon');
  f.box(0.012, 0.3, 0.012, 0, 0.98, cz, 0x6e523c); f.box(0.18, 0.09, 0.006, 0.09, 1.16, cz, TEAM_FLAG);
  f.box(0.78, 0.17, 0.012, 0, 0.43, 0.6, 0xf2e6c4); for (const s of [-1, 1]) { f.box(0.016, 0.6, 0.016, s * 0.43, 0, 0.61, 0x9a6e48); f.box(0.05, 0.08, 0.05, s * 0.3, 0.34, 0.56, 0xffa84a, true); }
  const e = f.sub(1.14, -0.52, 0.5); e.box(0.2, 0.2, 0.34, 0, 0.12, 0, 0x98939c); e.box(0.15, 0.15, 0.14, 0, 0.22, 0.21, 0x98939c); e.box(0.21, 0.12, 0.17, 0, 0.21, 0, 0xc8402e); for (const s of [-1, 1]) for (const u of [-0.1, 0.1]) e.box(0.06, 0.13, 0.06, s * 0.06, 0, u, 0x7c7880);
  for (const [x, z, ry, c] of [[-1.12, -0.5, PI / 2 - 0.35, [0x7a9a58, 0x4f7fb0, 0xb8523e][v]], [0.42, -1.27, PI, [0xb8523e, 0x7a9a58, 0x4f7fb0][v]]]) { const g = f.sub(x, z, ry); g.box(0.46, 0.21, 0.24, 0, 0.08, 0, c); g.gable(0.5, 0.09, 0.27, 0, 0.29, 0, 0x8a5a3a); g.plate(0.1, 0.085, 0.006, -0.1, 0.16, 0.121, LIT, true); }
  f.box(0.026, 0.86, 0.026, -1.2, 0, 1.18, 0x6a4e38); f.tube([0, 1.05, cz], [-1.2, 0.8, 1.18], 0.005, 0xe8dcc0, false, 3); f.box(0.055, 0.17, 0.04, -0.67, 0.92, 0.54, 0xc8402e);
  for (const [x, z, c] of [[-0.92, 0.62, S[4]], [-1.24, 0.42, S[2]], [-1.3, 0.66, S[6]], [0.68, 0.6, SKIN[0]], [0.86, 0.56, S[4]]]) { f.box(0.055, 0.14, 0.04, x, 0, z, c); f.box(0.034, 0.04, 0.034, x, 0.14, z, 0xc89870); }
}

/* ------------------------------------------- Âge industriel : l'homme-canon ------------------------------------------- */
/** La toile à deux mâts : demi-écart des mâts, rayon, centre, et le profil commun (part du rayon, hauteur) */
const T3 = { m: 0.36, r: 0.72, cz: -0.22, wall: 0.31, roof: [[1.045, 0.3], [0.74, 0.52], [0.42, 0.78], [0.16, 1.06], [0.02, 1.2]] as [number, number][] };
const STRIPES3 = [[0xd0402e, 0xf4e0b4, 0x2a5a8a], [0x2f5f9a, 0xf4e0b4, 0xc8402e], [0x2f7a5a, 0xf4e0b4, 0xc8402e]];

/** Méridiens du grand chapiteau : deux demi-ronds de `k` bandes et deux pans droits de `s` bandes, la toile creusée entre les mâts */
function bigTop(prof: [number, number][], k: number, s: number): V3[][] {
  const { m, r, cz } = T3, out: V3[][] = [], half = m / s;
  const straight = (u: number, dir: number) => out.push(prof.map(([q, y]) => { const sag = (1 - (u / m) ** 2) * Math.max(0, 1 - q) * 0.17; return [u, y - sag, cz + dir * q * r] as V3; }));
  const cap = (a: number, side: number) => out.push(prof.map(([q, y]) => [side * m + Math.sin(a) * q * r, y, cz + Math.cos(a) * q * r] as V3));
  for (let i = 0; i < s; i++) straight(-m + (i + 0) * 2 * half, 1);
  for (let i = 0; i < k; i++) cap((i / k) * PI, 1);
  for (let i = 0; i < s; i++) straight(m - i * 2 * half, -1);
  for (let i = 0; i < k; i++) cap(PI + (i / k) * PI, -1);
  return out;
}

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), { m, cz, wall, roof } = T3, [A, B, D] = STRIPES3[v], SAND = 0xd6bd88, n = 11, s = 5, IRONG = 0x2a3a34;
  ground(f, 0, cz, 1.2, 0.86, SAND, 41, -0.004, 30, 2.6); ground(f, 0, 0.92, 0.86, 0.46, dk(SAND, 1.03), 43, -0.002, 24, 3); ground(f, -1.05, 0.86, 0.4, 0.4, 0xc8a466, 45, 0.001, 18, 2);
  // la toile rayée, ses nervures dorées, son lambrequin ; le soir, elle rougeoie
  const W = bigTop([[1, 0], [1.01, wall]], n, s), R = bigTop(roof, n, s), N = W.length, door = 2;
  canvas(f, W, (i) => (i === door ? null : i % 2 ? B : A), 'neon'); canvas(f, R, (i) => (i % 2 ? B : A), 'neon'); valance(f, R, 0.06, (i) => (i % 2 ? A : GOLD), false, 0, cz, 0.003);
  for (let i = 0; i < N; i += 2) for (let j = 0; j < 3; j++) f.tube(R[i][j].map((c, q) => (q === 1 ? c + 0.004 : c)) as V3, R[i][j + 1].map((c, q) => (q === 1 ? c + 0.004 : c)) as V3, 0.0042, GOLD, false, 3);
  // les ampoules au bord et le long du faîte ; les deux mâts, leurs drapeaux ; les haubans
  for (let i = 0; i < N; i++) { const q = R[i][0]; f.add(new THREE.OctahedronGeometry(0.014, 0), q[0], q[1] + 0.008, q[2], BULBS[i % 5], true); }
  for (const d of [-1, 1]) flag(f, d * m, 1.19, cz, 0.3, 0.22, d < 0 ? TEAM_FLAG : A, 0xe8dcc0); strand(f, [-m, 1.24, cz], [m, 1.24, cz], 7, 0.09, BULBS, true, 0.014);
  for (let i = 0; i < N; i += 2) { const q = R[i][0], d = Math.hypot(q[0], q[2] - cz), ux = q[0] / d, uz = (q[2] - cz) / d; if (uz > 0.75) continue; f.tube(q, [q[0] + ux * 0.2, 0.01, q[2] + uz * 0.2], 0.0032, 0x5a4a3c, false, 3); f.cyl(0.007, 0.009, 0.05, 4, q[0] + ux * 0.2, 0, q[2] + uz * 0.2, 0x5a4a3c); }
  front3(f, A, B, D); gun(f, K, A, IRONG); ring3(f, K, A, D); organ3(f, K, A, D);
  // la ménagerie : l'éléphant libre, son ballot de foin et sa cornac ; les roulottes derrière
  const e = jumbo(f, 1.17, -0.62, 0.62, { k: 1.12, cloth: A, trunk: [[0, 0.25, 0.24], [0, 0.17, 0.29], [0.01, 0.13, 0.34], [0.03, 0.17, 0.39]] }); e.ball(0.03, 0.035, 0.185, 0.4, 0xd8c070, false, 1.6, 0.6, 1);
  folk(K, f, 1.16, -0.06, PI + 0.3, 0xf0d8c0, { skirt: 0x7a3a5a, hat: 'brim', hatColor: 0xe8dcc0, R: [0.05, 0.17, 0.05], work: { s: 1, amp: 0.3, freq: 0.9 } });
  boulder(f, 0.9, 0.05, -0.98, 0.1, 0xd8c070, 0.7); boulder(f, 1.04, 0.04, -1.08, 0.08, 0xcdb260, 0.7); f.cup(0.055, 0.046, 0.05, 8, 1.36, 0, -0.32, 0x9a6a44);
  caravan(f, -0.52, -1.265, PI - 0.05, D, GOLD, A); caravan(f, 0.28, -1.275, PI + 0.04, A, GOLD, D, K); caravan(f, -1.24, -0.72, -PI / 2, 0xe0a63a, A, 0x3a6a4a);
  for (const [x, z] of [[-0.78, 1.34], [0.95, 1.38], [1.4, 0.18], [-1.4, 0.26]]) lampPost(f, x, z, 0.42, IRONG, 0xfff0c0);
  strand(f, [-0.78, 0.46, 1.34], [0.95, 0.46, 1.38], 15, 0.1, BULBS); strand(f, [-1.4, 0.46, 0.26], [-m, 1.2, cz], 11, 0.08, BULBS); strand(f, [1.4, 0.46, 0.18], [m, 1.2, cz], 11, 0.08, BULBS);
  tufts(f, [[-1.42, 1.38], [1.38, 1.2], [-1.4, -1.3], [0.98, -1.38], [-1.42, 0.06], [1.42, -0.3]]);
  if (K.far) far3(K.far(), v);
}

/** La façade peinte de l'entrée : l'arche, ses volutes, « CIRQUE » en lettres d'or, le soleil et ses ampoules, les deux lions */
function front3(f: Lean, A: number, B: number, D: number) {
  const z = DOOR[3] + 0.03;
  // l'arche : un panneau percé, le seuil éclairé du dedans, les rideaux
  const s = new THREE.Shape([[-0.5, 0], [-0.5, 0.42], [-0.42, 0.5], [-0.3, 0.47], [-0.24, 0.58], [0.24, 0.58], [0.3, 0.47], [0.42, 0.5], [0.5, 0.42], [0.5, 0], [0.16, 0], [0.16, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)));
  for (let k = 1; k < 6; k++) s.lineTo(Math.cos((k / 6) * PI) * 0.16, 0.2 + Math.sin((k / 6) * PI) * 0.1); s.lineTo(-0.16, 0.2); s.lineTo(-0.16, 0);
  f.add(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.03), 0, 0, z, A);
  f.plate(0.34, 0.3, 0.004, 0, 0, z - 0.034, LIT, true); for (const d of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.018, 0.04, 0.16, 6, 1, true), d * 0.14, 0.18, z - 0.012, D); f.add(new THREE.CylinderGeometry(0.036, 0.018, 0.1, 6, 1, true), d * 0.146, 0.05, z - 0.012, D); }
  for (const [x, w] of [[-0.33, 0.24], [0.33, 0.24]]) { f.plate(w, 0.27, 0.006, x, 0.06, z, GOLD); f.plate(w - 0.026, 0.244, 0.008, x, 0.073, z, B); }
  // les affiches peintes : l'homme-canon qui vole, la tête de lion
  f.tube([-0.41, 0.11, z + 0.012], [-0.31, 0.2, z + 0.012], 0.02, 0x3a3a44, false, 6); f.box(0.03, 0.05, 0.006, -0.27, 0.235, z + 0.01, D, false, -0.8); f.ball(0.014, -0.238, 0.29, z + 0.014, SKIN[0]); f.add(star(0.034), -0.31, 0.215, z + 0.01, 0xf28a3c);
  f.add(star(0.092, 0.07), 0.33, 0.2, z + 0.01, 0xb8622e); f.add(new THREE.CircleGeometry(0.055, 9), 0.33, 0.2, z + 0.013, 0xe8b04a); for (const d of [-1, 1]) f.plate(0.012, 0.014, 0.003, 0.33 + d * 0.02, 0.21, z + 0.014, 0x2a2018); f.plate(0.022, 0.012, 0.003, 0.33, 0.186, z + 0.014, 0x6a3a20);
  // le bandeau au nom du cirque, le soleil doré au-dessus, les volutes et les ampoules de la bordure
  f.box(0.72, 0.125, 0.03, 0, 0.36, z + 0.012, D); for (const y of [0.352, 0.485]) f.box(0.75, 0.014, 0.04, 0, y, z + 0.012, GOLD); neonWord(f, 'CIRQUE', 0, 0.378, z + 0.031, 1.12, GOLD, 0xf6dc8a, false);
  for (let k = 0; k < 13; k++) for (const y of [0.359, 0.492]) f.add(new THREE.OctahedronGeometry(0.0095, 0), -0.36 + k * 0.06, y, z + 0.037, BULBS[k % 5], true);
  f.add(star(0.12, 0.085), 0, 0.6, z + 0.006, GOLD); f.add(new THREE.CircleGeometry(0.076, 12), 0, 0.6, z + 0.01, 0xf6d468); for (const d of [-1, 1]) f.plate(0.012, 0.016, 0.003, d * 0.026, 0.608, z + 0.011, 0x7a4a20); f.add(new THREE.CircleGeometry(0.028, 7, PI, PI), 0, 0.592, z + 0.012, 0xc8402e);
  for (const d of [-1, 1]) { f.add(new THREE.TorusGeometry(0.05, 0.014, 4, 9), d * 0.42, 0.52, z - 0.01, GOLD); f.ball(0.02, d * 0.42, 0.52, z - 0.008, 0xffe2a0, true); }
  // de dos, la façade n'est que planches et contrefiches
  for (const d of [-1, 1]) f.tube([d * 0.42, 0.4, z - 0.04], [d * 0.44, 0, z - 0.2], 0.01, C.darkwood, false, 4);
}

/** L'homme-canon : la pièce encore fumante, l'artificier qui a rallumé sa mèche, Monsieur Loyal, et les jambes dans la toile */
function gun(f: Lean, K: ModelKit, A: number, IR: number) {
  const { m, r, cz, roof } = T3, x = 1.12, z = 0.78, yaw = Math.atan2(-0.72, -0.8), g = f.sub(x, z, yaw), a = 0.72, up1: V3 = [0, 0.16, -0.02];
  const at = (u: number, w = 0): V3 => [0, up1[1] + Math.sin(a) * u + Math.cos(a) * w, up1[2] + Math.cos(a) * u - Math.sin(a) * w];
  const barrel = (u0: number, u1: number, r0: number, r1: number, c: number) => { const L = u1 - u0; g.add(new THREE.CylinderGeometry(r1, r0, L, 10, 1, true).rotateX(PI / 2 - a), 0, at((u0 + u1) / 2)[1], at((u0 + u1) / 2)[2], c); };
  // le fût rouge à bandes d'or, la bouche noire, les étoiles, l'affût et ses roues
  barrel(-0.16, 0.4, 0.105, 0.082, A); for (const [u, q] of [[-0.12, 0.109], [0.08, 0.1], [0.37, 0.094]]) barrel(u, u + 0.035, q, q, GOLD); g.ball(0.105, ...at(-0.16), A); g.ball(0.03, ...at(-0.28), GOLD);
  g.add(new THREE.CircleGeometry(0.084, 10).rotateX(-a), ...at(0.403), 0x1c1a20); for (const d of [-1, 1]) g.add(star(0.034).rotateY((d * PI) / 2), d * 0.1, at(0.2)[1], at(0.2)[2], WHITE);
  for (const d of [-1, 1]) { wheel(g, d * 0.135, 0.1, -0.03, 0.1, GOLD, 4); g.box(0.022, 0.05, 0.34, d * 0.1, 0.07, -0.12, IR, false, 0, 0); } g.box(0.24, 0.02, 0.02, 0, 0.09, -0.03, IR);
  const mz = g.w(...at(0.5)); K.smoke(mz[0], mz[1], mz[2], 0); g.ball(0.05, ...at(0.47), 0xe8e4dc, false, 1, 0.8, 1); g.ball(0.034, ...at(0.56, 0.05), 0xf2efe8);
  // l'artificier au boutefeu, les doigts dans l'oreille ; Monsieur Loyal, le chapeau envolé, les bras ouverts
  const t = folk(K, f, x + 0.24, z + 0.08, -1.9, 0x3a4a6a, { hat: 'cap', hatColor: 0x2a2a30, beard: [0x3a2a22, 0.02], L: [-0.03, 0.19, 0.004], R: [0.07, 0.13, 0.06] }); t.tube([0.07, 0.13, 0.06], [0.1, 0.2, 0.16], 0.004, C.wood, false, 3); t.ball(0.011, 0.1, 0.205, 0.165, 0xff9a3a, true);
  const L = folk(K, f, 0.62, 0.68, 2.5, 0xc8202a, { legs: WHITE, beard: [0x2a2018, 0.012, 0.04], L: [-0.085, 0.18, 0.03], R: [0.085, 0.19, 0.03] }); L.plate(0.022, 0.05, 0.003, 0, 0.082, 0.0185, WHITE); for (const d of [-1, 1]) L.shell('tb', 0.022, 0.03, 0.024, d * 0.014, 0, 0, 0x1e1e22);
  L.cup(0.021, 0.02, 0.044, 7, 0.07, 0.27, -0.05, 0x1e1e22); L.cyl(0.033, 0.033, 0.005, 8, 0.07, 0.268, -0.05, 0x1e1e22);
  // deux brancardiers qui ont l'habitude : ils attendent assis sur leur brancard
  for (const [k, u] of [-0.07, 0.07].entries()) { const q = viewer(K, f, 1.3 + u * 0.3, 0.36 - u, -PI / 2 + 0.3, 0.05, WHITE, { legs: WHITE, hat: 'cap', hatColor: WHITE, still: !k }); q.plate(0.02, 0.006, 0.002, 0, 0.09, 0.019, NOSE); q.plate(0.006, 0.02, 0.002, 0, 0.083, 0.019, NOSE); }
  f.box(0.09, 0.012, 0.34, 1.3, 0.036, 0.36, 0xf0e8d4, false, 0, -0.3); for (const d of [-1, 1]) f.box(0.01, 0.012, 0.44, 1.3 + d * 0.045, 0.036, 0.36, C.wood, false, 0, -0.3); for (const u of [-0.13, 0.13]) f.box(0.07, 0.036, 0.012, 1.3 - u * 0.3, 0, 0.36 + u, C.wood);
  // là-haut : le trou aux bords déchirés, les jambes rayées qui battent l'air
  const lo = roof[1], hi = roof[2], az = 0.78, R0 = lo[0] * r, R1 = hi[0] * r, hole = new THREE.CircleGeometry(0.105, 9);
  pinned(f, hole, m, cz, [R0, lo[1]], [R1, hi[1]], az, 0.4, 0x3a1a18, false, 0.01);
  for (let k = 0; k < 9; k++) { const w = (k / 9) * PI * 2, g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([Math.cos(w - 0.35) * 0.1, Math.sin(w - 0.35) * 0.1, 0, Math.cos(w + 0.35) * 0.1, Math.sin(w + 0.35) * 0.1, 0, Math.cos(w) * 0.16, Math.sin(w) * 0.16, 0.03], 3)); pinned(f, g2, m, cz, [R0, lo[1]], [R1, hi[1]], az, 0.4, k % 2 ? A : 0xf4ead2, false, 0.012); }
  const b = Math.atan2(R0 - R1, hi[1] - lo[1]), rr = R0 + (R1 - R0) * 0.4, y = lo[1] + (hi[1] - lo[1]) * 0.4, s = Math.sin(az), c = Math.cos(az), px = m + s * rr, pz = cz + c * rr;
  const out = (d: number, w: number, h: number): V3 => [px + s * Math.cos(b) * d + c * w - s * Math.sin(b) * h, y + Math.sin(b) * d + Math.cos(b) * h, pz + c * Math.cos(b) * d - s * w - c * Math.sin(b) * h];
  for (const d of [-1, 1]) {
    const draw = (q: Parts) => { const h = f.on(q, [0, 0, 0]); for (let k = 0; k < 4; k++) h.tube(out(0.01 + k * 0.052, d * (0.03 + k * 0.012), k * 0.012), out(0.062 + k * 0.052, d * (0.042 + k * 0.012), 0.012 + k * 0.012), 0.027, k % 2 ? WHITE : 0x2f5f9a, false, 6); const e = out(0.235, d * 0.084, 0.07); h.box(0.05, 0.075, 0.045, e[0], e[1] - 0.03, e[2], 0x1e1e22, false, 0, az); };
    if (K.fan) K.fan(draw, f.w(...out(0.02, d * 0.03, 0)), [c, 0, -s], 0.3, 1.5, d > 0 ? 0 : PI); else draw(f.p);
  }
}

/** La piste de l'écuyère : sciure et banquette rouge, deux chevaux blancs au galop, la voltigeuse debout sur le premier */
function ring3(f: Lean, K: ModelKit, A: number, D: number) {
  const x = -1.05, z = 0.86, R = 0.24;
  for (let k = 0; k < 14; k++) { if (k === 2 || k === 3) continue; const a = (k / 14) * PI * 2; f.box(0.165, 0.045, 0.028, x + Math.sin(a) * 0.36, 0, z + Math.cos(a) * 0.36, k % 2 ? A : WHITE, false, 0, a); }
  const w = f.w(x, 0, z), T = f.on(K.turn(w, [0, 1, 0], -0.13), w);
  for (const [k, a] of [0, PI].entries()) {
    const h = T.sub(x + Math.sin(a) * R, z + Math.cos(a) * R, a); horse(h, WHITE, k ? 0xe8c86a : 0xd8d0c8, A); h.tube([0.1, 0.17, 0], [0.105, 0.225, 0], 0.005, k ? D : A, false, 4); h.ball(0.014, 0.106, 0.235, 0, k ? D : A);
    if (k) continue;
    const g = folk({ sway: K.sway, turn: K.turn, smoke: K.smoke }, h, 0, 0, PI / 2, 0xf0a0c0, { y: 0.147, legs: SKIN[0], hair: 0x8a5a30, long: true, L: [-0.085, 0.31, 0], R: [0.085, 0.33, 0] }); g.wall(0.026, 0.06, 0.02, 8, 0, 0.212, 0, WHITE);
  }
  // le dresseur au milieu, la chambrière, et deux petits accoudés
  const t = folk(K, f, x, z, 0.6, D, { hat: 'top', legs: WHITE, R: [0.07, 0.14, 0.05], work: { s: 1, amp: 0.4, freq: 0.7 } }); t.tube([0.07, 0.14, 0.05], [0.09, 0.24, 0.14], 0.003, 0x3a2a20, false, 3);
  folk(K, f, x + 0.36, z + 0.27, -2.3, 0xe0a63a, { hair: 0x8a5a30, L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03] }); folk(K, f, x + 0.24, z + 0.42, -2.7, 0x7a9ac0, { skirt: 0x7a9ac0, hair: 0xd8b060, long: true });
}

/** L'orgue à vapeur : sa voiture sculptée, ses tuyaux d'or qui fument, l'organiste */
function organ3(f: Lean, K: ModelKit, A: number, D: number) {
  const g = f.sub(-1.22, 0.02, PI / 2 - 0.62), y = 0.08;
  for (const s of [-1, 1]) for (const u of [-0.12, 0.12]) wheel(g, u, 0.055, s * 0.09, 0.055, GOLD, 4);
  g.box(0.42, 0.13, 0.18, 0, y, 0, A); g.box(0.45, 0.02, 0.21, 0, y + 0.13, 0, GOLD); g.box(0.45, 0.018, 0.21, 0, y - 0.01, 0, GOLD); g.plate(0.3, 0.08, 0.006, 0, y + 0.025, 0.09, D); g.add(star(0.035), 0, y + 0.065, 0.098, GOLD);
  for (let k = 0; k < 9; k++) { const u = Math.abs(k - 4), h = 0.22 - u * 0.034; g.cyl(0.0165, 0.0165, h, 6, -0.172 + k * 0.043, y + 0.15, -0.03, k % 2 ? GOLD : 0xf6dc8a); g.wall(0, 0.0165, 0.024, 6, -0.172 + k * 0.043, y + 0.15 + h, -0.03, GOLD); }
  g.box(0.24, 0.05, 0.05, 0, y + 0.15, 0.055, C.darkwood); g.plate(0.22, 0.006, 0.03, 0, y + 0.2, 0.06, WHITE);
  const w = g.w(0, y + 0.42, -0.03); K.smoke(w[0], w[1], w[2], 1);
  const o = folk(K, g, 0, 0.17, PI, 0x3a3a46, { hat: 'top', L: [-0.05, 0.2, 0.06], R: [0.05, 0.2, 0.06], y: 0.06, work: { s: 1, amp: 0.3, freq: 2.1 } }); o.box(0.1, 0.06, 0.07, 0, 0, 0, C.wood);
}

function far3(q: Parts, v: number) {
  const f = new Lean(q), { m, cz, wall, roof } = T3, [A, B, D] = STRIPES3[v], W = bigTop([[1, 0], [1.01, wall]], 6, 2), R = bigTop([roof[0], roof[2], roof[4]], 6, 2), z = DOOR[3] + 0.03;
  ground(f, 0, cz, 1.2, 0.86, 0xd6bd88, 41, -0.004, 12, 2.6); ground(f, 0, 0.92, 0.86, 0.46, 0xdcc48c, 43, -0.002, 8, 3); ground(f, -1.05, 0.86, 0.4, 0.4, 0xc8a466, 45, 0.001, 8, 2);
  canvas(f, W, (i) => (i % 2 ? B : A), 'neon'); canvas(f, R, (i) => (i % 2 ? B : A), 'neon');
  for (const d of [-1, 1]) { f.box(0.014, 0.32, 0.014, d * m, 1.17, cz, 0xe8dcc0); f.box(0.2, 0.1, 0.006, d * m + 0.1, 1.36, cz, d < 0 ? TEAM_FLAG : A); }
  f.box(1, 0.46, 0.04, 0, 0, z - 0.02, A); f.box(0.5, 0.12, 0.03, 0, 0.46, z - 0.02, A); f.plate(0.32, 0.28, 0.006, 0, 0, z, LIT, true); f.box(0.74, 0.13, 0.03, 0, 0.36, z + 0.01, D); f.plate(0.6, 0.07, 0.004, 0, 0.385, z + 0.026, GOLD); f.box(0.17, 0.17, 0.02, 0, 0.52, z, GOLD);
  for (const s of [-1, 1]) f.plate(0.24, 0.26, 0.006, s * 0.33, 0.06, z, B);
  const g = f.sub(1.12, 0.78, Math.atan2(-0.72, -0.8)); g.add(new THREE.CylinderGeometry(0.085, 0.105, 0.6, 7).rotateX(PI / 2 - 0.72), 0, 0.24, 0.08, A); for (const s of [-1, 1]) g.box(0.03, 0.2, 0.2, s * 0.13, 0, -0.03, GOLD);
  const e = f.sub(1.17, -0.62, 0.62); e.box(0.21, 0.2, 0.36, 0, 0.12, 0, 0x98939c); e.box(0.16, 0.15, 0.14, 0, 0.23, 0.22, 0x98939c); e.box(0.22, 0.12, 0.18, 0, 0.22, 0, A); for (const s of [-1, 1]) for (const u of [-0.1, 0.1]) e.box(0.06, 0.13, 0.06, s * 0.065, 0, u, 0x7c7880);
  for (const [x, w, ry, c, t] of [[-0.52, -1.3, PI, D, A], [0.28, -1.32, PI, A, D], [-1.24, -0.72, -PI / 2, 0xe0a63a, 0x3a6a4a]]) { const h = f.sub(x, w, ry); h.box(0.46, 0.21, 0.24, 0, 0.08, 0, c); h.gable(0.5, 0.09, 0.27, 0, 0.29, 0, t); }
  { const h = f.sub(-1.22, 0.02, PI / 2 - 0.62); h.box(0.42, 0.15, 0.18, 0, 0.06, 0, A); h.box(0.36, 0.18, 0.03, 0, 0.21, -0.03, GOLD); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + 0.3; f.box(0.34, 0.045, 0.028, -1.05 + Math.sin(a) * 0.34, 0, 0.86 + Math.cos(a) * 0.34, k % 2 ? A : WHITE, false, 0, a); }
}

/* ------------------------------------------- Époque moderne : le clown géant ------------------------------------------- */
const FACE4 = 0xf8e2cc;
/** Le visage : centre, rayon du bas et du haut, hauteur ; le chapeau, qui penche un peu */
const T4 = { cz: -0.36, r: 0.85, top: 0.7, h: 0.7, n: 24, hat: [[0.8, 0.69], [0.6, 0.9], [0.41, 1.18], [0.24, 1.48], [0.095, 1.76], [0, 1.85]] as [number, number][] };
const SUITS4 = [[0xd8352e, 0xffe6b0, 0xf28a2c, 0x2a7ad8], [0x2a7ad8, 0xffe05a, 0xd8352e, 0xd84a9a], [0x8a4ad0, 0xffe05a, 0x3ab86a, 0xf28a2c]];
/** Méridiens du chapeau : son bout penche vers la droite */
function hat4(n: number, prof = T4.hat): V3[][] {
  return round(prof, n, 0, T4.cz).map((m) => m.map(([x, y, z]) => { const k = Math.max(0, y - 0.9); return [x + k * k * 0.24, y - k * k * 0.05, z] as V3; }));
}

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), { cz, r, top, h, n } = T4, [A, B, HAIRC, D] = SUITS4[v], at = (az: number, d = r): [number, number] => [Math.sin(az) * d, cz + Math.cos(az) * d];
  ground(f, 0, -0.05, 1.2, 1.12, 0xc8beb0, 51, -0.004, 30, 3); mark(f, 0, 1.02, 0.44, 0.88, 0xd8352e, 0.001); for (const s of [-1, 1]) mark(f, s * 0.21, 1.02, 0.012, 0.88, GOLD, 0.002);
  // le chapeau : la toile rayée, ses lumières, le pompon ; le visage dessous, les cheveux en houppes
  const M = hat4(n); canvas(f, M, (i) => (Math.floor(i / 2) % 2 ? B : A), 'neon');
  for (let i = 0; i < n; i += 2) for (let j = 0; j < 4; j++) f.tube(M[i][j], M[i][j + 1], 0.004, 0xfff0c0, 'neon', 3);
  const tip = M[0][5]; f.ball(0.105, tip[0], tip[1] + 0.03, tip[2], 0xffe05a, 'neon', 1, 1, 1, 1);
  for (const [az, j, u] of [[0.5, 1, 0.4], [-0.55, 1, 0.5], [0.15, 2, 0.6], [1.35, 1, 0.45], [-1.4, 2, 0.4], [2.6, 1, 0.5], [-2.4, 1, 0.5]]) { const a = T4.hat[j], b = T4.hat[j + 1], y = a[1] + (b[1] - a[1]) * u, k = Math.max(0, y - 0.9); pinned(f, star(0.085, 0.045), k * k * 0.24, cz, a, b, az, u, GOLD, 'neon', 0.02); }
  f.wall(top, r, h, n, 0, 0, cz, FACE4, 'neon'); f.add(new THREE.TorusGeometry(top + 0.085, 0.045, 5, n).rotateX(PI / 2), 0, h, cz, D); for (let k = 0; k < n; k++) { const q = at((k / n) * PI * 2, top + 0.13); f.add(new THREE.OctahedronGeometry(0.015, 0), q[0], h, q[1], BULBS[k % 5], true); }
  for (const s of [-1, 1]) for (const [a, y, q] of [[1.12, 0.5, 0.15], [1.3, 0.3, 0.17], [1.55, 0.52, 0.17], [1.62, 0.2, 0.17], [1.95, 0.42, 0.17], [2.05, 0.17, 0.15], [2.4, 0.3, 0.15], [2.78, 0.38, 0.13]]) { const w = at(s * a, r - y * 0.2 + 0.04); f.ball(q, w[0], y, w[1], dk(HAIRC, 0.92 + H(Math.round(a * 20), 4) * 0.16), false, 0.95, 0.95, 0.95, 1); }
  face4(f, D); f.ball(0.12, 0, 0.44, cz - top - 0.09, HAIRC, false, 1, 0.95, 0.95, 1); for (const [w, c, d] of [[0.17, D, 0.006], [0.13, LIT, 0.012]]) pinned(f, new THREE.PlaneGeometry(w, 0.21 + (w > 0.15 ? 0.03 : 0)).translate(0, 0.115, 0), 0, cz, [r, 0], [top, h], PI, 0.001, c, w < 0.15, d);
  trapeze(f, K, A, D); buggy(f, K, HAIRC, D); queue4(f, K, A, B, D);
  // derrière : la caravane, le groupe et ses câbles, la loge où l'on se maquille
  { const g = f.sub(-0.62, -1.32, PI); g.box(0.52, 0.2, 0.2, 0, 0.05, 0, 0xe4e8ec); g.shell('b', 0.46, 0.05, 0.16, 0, 0.25, 0, 0xd0d6dc); g.plate(0.52, 0.03, 0.004, 0, 0.12, 0.1, A); g.plate(0.12, 0.07, 0.005, -0.12, 0.15, 0.1, LIT, true); g.plate(0.08, 0.15, 0.005, 0.1, 0.055, 0.1, D); for (const u of [-0.12, 0.12]) wheel(g, u, 0.04, 0.09, 0.04, 0x2a2a2e); }
  { const g = f.sub(0.5, -1.3, PI); g.box(0.36, 0.22, 0.2, 0, 0.03, 0, D); g.box(0.12, 0.17, 0.19, 0.25, 0.03, 0, WHITE); g.plate(0.3, 0.1, 0.004, 0, 0.09, 0.1, WHITE); g.add(star(0.04), 0, 0.14, 0.106, A); for (const u of [-0.1, 0.24]) wheel(g, u, 0.045, 0.09, 0.045, 0x2a2a2e); }
  for (const [x, z] of [[-0.62, 1.38], [0.62, 1.4], [1.42, -0.55]]) { f.cyl(0.008, 0.012, 0.5, 5, x, 0, z, 0x5a626a); f.ball(0.034, x, 0.52, z, 0xfff0c0, true); }
  strand(f, [-0.62, 0.5, 1.38], [0.62, 0.5, 1.4], 13, 0.08, NEONS, 'neon', 0.014); strand(f, [0.62, 0.5, 1.4], [1.42, 0.5, -0.55], 17, 0.09, NEONS, 'neon', 0.014, 0x5a5048, 2); strand(f, [-0.62, 0.5, 1.38], [-1.02, 1.14, 1.24], 7, 0.05, NEONS, 'neon', 0.014, 0x5a5048, 1);
  tufts(f, [[-1.4, 1.42], [1.4, -1.3], [-1.42, -0.6], [1.42, 0.0], [-0.2, -1.42]]);
  if (K.far) far4(K.far(), v);
}

/** Le visage du clown, penché vers le ciel : la bouche où l'on entre, les dents, le nez qui luit, les yeux, les joues */
function face4(f: Lean, D: number) {
  const { cz, r, top, h } = T4, on = (g: THREE.BufferGeometry, az: number, y: number, lift: number, c: number, glow: Glow = false) => pinned(f, g, 0, cz, [r, 0], [top, h], az, y / h, c, glow, lift);
  // les lèvres : un gros ruban rouge en éclat de rire autour de la porte ; dedans, la lumière de la piste
  const laugh = (w: number, up: number, mid: number, foot: number) => { const s = new THREE.Shape(); s.moveTo(-w, up); s.quadraticCurveTo(0, mid, w, up); s.quadraticCurveTo(w * 0.98, up * 0.4, foot, 0); s.lineTo(-foot, 0); s.quadraticCurveTo(-w * 0.98, up * 0.4, -w, up); return s; };
  on(new THREE.ExtrudeGeometry(laugh(0.45, 0.33, 0.2, 0.27), { depth: 0.14, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.12), 0, 0.001, 0.03, 0xe0302a, 'neon');
  on(new THREE.ShapeGeometry(laugh(0.36, 0.285, 0.165, 0.2), 6), 0, 0.001, 0.053, 0xffb870, true);
  for (let k = 0; k < 7; k++) { const x = -0.21 + k * 0.07; on(new THREE.BoxGeometry(0.06, 0.06, 0.014).translate(x, 0, 0), 0, 0.195 + x * x * 0.85, 0.06, 0xf4f2ee, 'neon'); }
  // le nez, qui s'allume ; les yeux, leurs étoiles ; les sourcils étonnés ; les joues
  const nz = cz + r - (r - top) * (0.38 / h); f.ball(0.115, 0, 0.385, nz + 0.075, NOSE, 'neon', 1, 1, 1, 1); f.ball(0.028, 0.045, 0.455, nz + 0.15, 0xffe0e0, 'neon', 1, 0.8, 0.5);
  for (const s of [-1, 1]) {
    const az = s * 0.29; on(star(0.15, 0.062).scale(0.86, 1.1, 1), az, 0.525, 0.006, D, 'neon'); on(new THREE.CircleGeometry(0.078, 14).scale(0.86, 1.18, 1), az, 0.525, 0.013, 0xffffff, 'neon');
    on(new THREE.CircleGeometry(0.038, 10), az + 0.012, 0.5, 0.019, 0x1c1c22); on(new THREE.CircleGeometry(0.013, 6), az + 0.03, 0.52, 0.024, 0xffffff, 'neon'); on(new THREE.TorusGeometry(0.075, 0.011, 3, 6, PI * 0.7).rotateZ(PI * 0.15), az, 0.595, 0.012, 0x3a2a24);
    on(new THREE.CircleGeometry(0.075, 12), s * 0.62, 0.32, 0.007, 0xf08a8a, 'neon');
  }
}

/** Le grand trapèze en plein air : le portique, le voltigeur lâché au bout de son élan, le porteur, le filet et son dormeur */
function trapeze(f: Lean, K: ModelKit, A: number, D: number) {
  const x = -1.14, z0 = -0.02, z1 = 1.24, h = 1.14, POLE = 0xd8dce0;
  for (const z of [z0, z1]) { for (const s of [-1, 1]) f.tube([x + s * 0.2, 0, z], [x + s * 0.12, h, z], 0.012, POLE, false, 5); for (const y of [0.4, 0.78]) f.tube([x - 0.18 + y * 0.07, y, z], [x + 0.18 - y * 0.07, y, z], 0.006, POLE, false, 4); f.box(0.27, 0.02, 0.02, x, h, z, POLE); for (const s of [-1, 1]) f.add(new THREE.OctahedronGeometry(0.022, 0), x + s * 0.13, h + 0.03, z, NEONS[s > 0 ? 0 : 1], 'neon'); }
  for (const s of [-1, 1]) f.tube([x + s * 0.12, h, z0], [x + s * 0.12, h, z1], 0.006, POLE, false, 4);
  // la plateforme et l'échelle ; celui qui attend son tour
  f.box(0.24, 0.014, 0.12, x, 0.8, z0 + 0.05, A); ladder(f.p, f.w(x + 0.17, 0, z0 - 0.02), f.w(x + 0.09, 0.8, z0 + 0.0), 9, POLE);
  folk(still(K), f, x, z0 + 0.05, 0, D, { y: 0.814, legs: WHITE, L: [-0.05, 0.98, 0.05], R: [0.05, 1.0, 0.05] });
  const bar = (S: Lean, z: number, L: number) => { for (const s of [-1, 1]) S.tube([x + s * 0.05, h, z], [x + s * 0.05, h - L, z], 0.0028, 0xe8e4dc, false, 3); S.tube([x - 0.062, h - L, z], [x + 0.062, h - L, z], 0.006, GOLD, false, 4); };
  const sway = K.swing ?? K.sway, L = 0.34;
  // le voltigeur, pendu par les mains, les jambes en arrière
  { const z = z0 + 0.44, w = f.w(x, h, z), S = f.on(sway(w, [1, 0, 0], 0.62, 0.36), w); bar(S, z, L); const y = h - L - 0.165; const g = S.sub(x, z); g.box(0.052, 0.07, 0.034, 0, y + 0.02, 0, A); g.box(0.032, 0.034, 0.032, 0, y + 0.092, 0.004, SKIN[1]); g.box(0.034, 0.013, 0.034, 0, y + 0.122, 0.002, 0x2a2a2e); for (const s of [-1, 1]) { g.tube([s * 0.03, y + 0.085, 0], [s * 0.034, y + 0.168, 0], 0.0095, SKIN[1], false, 4); g.tube([s * 0.013, y + 0.024, 0], [s * 0.013, y - 0.03, -0.05], 0.012, WHITE, false, 4); } }
  // le porteur, la tête en bas, les bras tendus
  { const z = z1 - 0.4, w = f.w(x, h, z), S = f.on(sway(w, [1, 0, 0], 0.5, 0.36), w); bar(S, z, 0.3); const y = h - 0.3, g = S.sub(x, z); for (const s of [-1, 1]) { g.tube([s * 0.014, y + 0.008, 0], [s * 0.014, y - 0.055, 0.016], 0.012, WHITE, false, 4); g.tube([s * 0.03, y - 0.115, 0.01], [s * 0.034, y - 0.21, -0.02], 0.0095, SKIN[0], false, 4); } g.box(0.052, 0.07, 0.034, 0, y - 0.122, 0.012, D); g.box(0.032, 0.034, 0.032, 0, y - 0.158, 0.012, SKIN[0]); g.box(0.034, 0.012, 0.034, 0, y - 0.17, 0.012, 0x8a5a30); }
  // le filet : une grille de cordes sur ses piquets
  const ny = 0.2; for (const z of [z0 + 0.14, z1 - 0.08]) for (const s of [-1, 1]) f.cyl(0.008, 0.01, ny + 0.02, 5, x + s * 0.24, 0, z, POLE);
  const y = (u: number, w: number) => ny - 0.06 * Math.cos(u * PI * 0.5) * Math.sin(w * PI); for (let i = 0; i <= 6; i++) { const u = -1 + i / 3; for (let k = 0; k < 3; k++) f.tube([x + u * 0.24, y(u, k / 3), z0 + 0.14 + (k / 3) * 1.04], [x + u * 0.24, y(u, (k + 1) / 3), z0 + 0.14 + ((k + 1) / 3) * 1.04], 0.0022, WHITE, false, 3); }
  for (let k = 0; k <= 12; k++) { const w = k / 12, z = z0 + 0.14 + w * 1.04; for (const s of [-1, 1]) f.tube([x + s * 0.24, ny, z], [x, y(0, w), z], 0.0022, WHITE, false, 3); }
}

/** La toute petite voiture et ses clowns : quatre dehors, un qui sort par le toit, une paire de chaussures qui dépasse */
function buggy(f: Lean, K: ModelKit, HC: number, D: number) {
  const g = f.sub(0.86, 0.5, PI), Y = 0xffd23a;
  g.box(0.26, 0.075, 0.14, 0, 0.03, 0, Y); g.shell('b', 0.13, 0.075, 0.125, -0.02, 0.105, 0, Y); g.box(0.15, 0.014, 0.14, -0.02, 0.18, 0, D); g.shell('rlbtd', 0.1, 0.05, 0.004, -0.02, 0.118, 0.064, 0x9fc4dc);
  for (const s of [-1, 1]) for (const u of [-0.08, 0.08]) wheel(g, u, 0.03, s * 0.068, 0.034, 0x2a2a2e); for (const s of [-1, 1]) g.ball(0.016, 0.132, 0.075, s * 0.045, 0xfff0c0, true); g.ball(0.022, 0.14, 0.05, 0, NOSE);
  const cols = [0x4aa8e8, 0xf2a03a, 0x6ac86a, 0xf07ab8], hair = [HC, 0x3a9ae8, 0xe84a8a, 0x5ac85a];
  clown(still(K), f, 0.88, 0.5, PI - 0.6, 0xf07ab8, 0x3a9ae8, { y: 0.17, sit: true, L: [-0.07, 0.32, 0.02], R: [0.07, 0.32, 0.02] });
  for (let k = 0; k < 4; k++) { const x = 0.62 - k * 0.115, z = 0.62 - (k % 2) * 0.05, c = clown(K, f, x, z, -PI / 2 + 0.7 + k * 0.2, cols[k], hair[k], { hat: k % 2 ? 'cone' : undefined, hatColor: GOLD, step: 0.02, L: [-0.05, 0.16 + (k % 2) * 0.05, 0.05], R: [0.05, 0.13 + (k % 3) * 0.04, 0.05], work: { s: 1, amp: 0.5, freq: 1 + k * 0.13, phase: k } }); if (k === 2) balloons(c, 0.05, 0.17, 0.05, NEONS.slice(0, 3), 0.2, 'neon'); }
  for (const s of [-1, 1]) f.box(0.05, 0.03, 0.03, 0.735, 0.075, 0.5 + s * 0.03, 0xd8352e, false, 0.5);
}

/** La billetterie en forme de seau de pop-corn, et la queue : la grand-mère, l'éléphant retraité et son billet, le petit au ballon */
function queue4(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const x = 1.2, z = 1.16;
  const M = round([[0.115, 0], [0.155, 0.32]], 14, x, z); canvas(f, M, (i) => (i % 2 ? 0xf6ead0 : A), 'neon'); f.cyl(0.15, 0.15, 0.006, 14, x, 0.31, z, 0xf2d880);
  for (let k = 0; k < 13; k++) { const a = k * 2.4, d = 0.13 * Math.sqrt(k / 13); f.ball(0.046, x + Math.sin(a) * d, 0.335 + (1 - k / 13) * 0.05, z + Math.cos(a) * d, k % 3 ? 0xfff2c8 : 0xf8dc88, 'neon'); }
  { const g = f.sub(x, z, PI - 0.28); g.plate(0.13, 0.11, 0.006, 0, 0.12, 0.136, LIT, true); g.box(0.17, 0.014, 0.06, 0, 0.108, 0.15, WHITE); g.box(0.034, 0.034, 0.02, 0.01, 0.155, 0.142, SKIN[2]); g.box(0.036, 0.016, 0.024, 0.01, 0.186, 0.141, 0xd84a3e); g.box(0.05, 0.035, 0.02, 0.01, 0.12, 0.142, D); }
  neonWord(f.sub(x, z, 0.55), 'TICKETS', 0, 0.2, 0.147, 0.42, 0x2a2a30, 0x2a2a30, false);
  folk(K, f, 1.24, 0.86, 0, 0xb07ac0, { skirt: 0x8a5a9a, hair: 0xe8e4e0, long: true, hat: 'brim', hatColor: 0xe8c86a, R: [0.03, 0.15, 0.05] });
  const e = jumbo(f, 1.2, 0.36, 0.06, { k: 1.18, saddle: false, trunk: [[0, 0.25, 0.24], [-0.02, 0.18, 0.29], [-0.07, 0.17, 0.325], [-0.11, 0.21, 0.335]] });
  // son canotier, ses lunettes rondes, son nœud papillon ; le billet au bout de la trompe
  e.cyl(0.085, 0.085, 0.008, 12, 0, 0.345, 0.165, 0xf0dca0); e.cup(0.052, 0.055, 0.04, 10, 0, 0.352, 0.165, 0xf0dca0); e.wall(0.0565, 0.0565, 0.014, 10, 0, 0.355, 0.165, A);
  e.box(0.036, 0.055, 0.004, -0.115, 0.215, 0.34, B === 0xffffff ? 0xffe05a : B, false, 0.25); for (const s of [-1, 1]) { e.add(new THREE.TorusGeometry(0.02, 0.0035, 3, 8).rotateY(s * 0.6), s * 0.05, 0.297, 0.232, 0x2a2a30); e.add(new THREE.ConeGeometry(0.024, 0.045, 4).rotateZ((s * PI) / 2), s * 0.022, 0.182, 0.168, NOSE); }
  const c = folk(K, f, 1.24, -0.04, 0, D, { legs: 0x3a5a8a, hat: 'cap', hatColor: A, R: [0.045, 0.17, 0.03] }); balloons(c, 0.045, 0.17, 0.03, [0xffe05a], 0.2, 'neon');
  folk(K, f, 1.16, -0.2, 0.2, 0x5a8a5a, { L: [-0.045, 0.1, 0.02], look: { amp: 0.4, freq: 0.3 } });
}

function far4(q: Parts, v: number) {
  const f = new Lean(q), { cz, r, top, h, hat } = T4, [A, B, HC, D] = SUITS4[v], on = (g: THREE.BufferGeometry, az: number, y: number, lift: number, c: number, glow: Glow = false) => pinned(f, g, 0, cz, [r, 0], [top, h], az, y / h, c, glow, lift);
  ground(f, 0, -0.05, 1.2, 1.12, 0xc8beb0, 51, -0.004, 12, 3); mark(f, 0, 1.02, 0.44, 0.88, 0xd8352e, 0.002);
  canvas(f, hat4(12, [hat[0], hat[2], hat[4], hat[5]]), (i) => (i % 2 ? B : A), 'neon'); f.wall(top, r, h, 12, 0, 0, cz, FACE4, 'neon'); f.wall(top + 0.11, top + 0.11, 0.08, 12, 0, h - 0.04, cz, D); f.ball(0.105, 0.23, 1.83, cz, 0xffe05a, 'neon');
  for (const s of [-1, 1]) { f.ball(0.3, s * 0.8, 0.36, cz + 0.06, HC); const a = s * 0.29; on(new THREE.PlaneGeometry(0.22, 0.24), a, 0.525, 0.02, D, 'neon'); on(new THREE.PlaneGeometry(0.13, 0.17), a, 0.525, 0.026, 0xffffff, 'neon'); on(new THREE.PlaneGeometry(0.06, 0.06), a, 0.5, 0.032, 0x1c1c22); }
  on(new THREE.PlaneGeometry(0.72, 0.28).translate(0, 0.14, 0), 0, 0.001, 0.03, 0xe0302a, 'neon'); on(new THREE.PlaneGeometry(0.52, 0.2).translate(0, 0.1, 0), 0, 0.001, 0.04, 0xffb870, true); f.ball(0.12, 0, 0.385, cz + r, NOSE, 'neon');
  for (const w of [-0.02, 1.24]) for (const s of [-1, 1]) f.tube([-1.14 + s * 0.2, 0, w], [-1.14 + s * 0.12, 1.14, w], 0.012, 0xd8dce0, false, 3); for (const s of [-1, 1]) f.tube([-1.14 + s * 0.12, 1.14, -0.02], [-1.14 + s * 0.12, 1.14, 1.24], 0.008, 0xd8dce0, false, 3); f.box(0.24, 0.02, 0.12, -1.14, 0.8, 0.03, A);
  f.cup(0.155, 0.115, 0.32, 8, 1.2, 0, 1.16, A); f.ball(0.14, 1.2, 0.34, 1.16, 0xfff2c8, false, 1, 0.5, 1); f.box(0.26, 0.14, 0.14, 0.86, 0.03, 0.5, 0xffd23a);
  const e = f.sub(1.2, 0.36, 0.06); e.box(0.22, 0.21, 0.38, 0, 0.13, 0, 0x98939c); e.box(0.17, 0.16, 0.15, 0, 0.25, 0.23, 0x98939c); e.box(0.15, 0.04, 0.15, 0, 0.41, 0.2, 0xf0dca0); for (const s of [-1, 1]) for (const u of [-0.11, 0.11]) e.box(0.07, 0.14, 0.07, s * 0.07, 0, u, 0x7c7880);
  for (let k = 0; k < 3; k++) { f.box(0.055, 0.14, 0.04, 0.6 - k * 0.12, 0, 0.6, [0x4aa8e8, 0xf2a03a, 0x6ac86a][k]); f.box(0.05, 0.05, 0.04, 0.6 - k * 0.12, 0.14, 0.6, HC); }
  { const g = f.sub(-0.62, -1.32, PI); g.box(0.52, 0.24, 0.2, 0, 0.03, 0, 0xe4e8ec); } f.box(0.46, 0.24, 0.2, 0.5, 0.02, -1.3, D);
}

/* ------------------------------------------- Âge futuriste : la toile s'est envolée ------------------------------------------- */
const T5 = { cz: -0.32, r: 0.86, y: 1.02, n: 20 };
const SKY5 = [[0xff4aa8, 0xf0ecff, 0x4ae8ff], [0x4ae8ff, 0xf0ecff, 0xffe24a], [0x9a6aff, 0xf0ecff, 0x4aff9a]];

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), { cz, r, y, n } = T5, [A, B, D] = SKY5[v], DECK = 0x71769a, WALL = 0xe4e8f2, NAVY = 0x3a3e68;
  ground(f, 0, -0.06, 1.22, 1.16, DECK, 61, -0.004, 32, 4); for (const s of [-1, 1]) mark(f, s * 0.24, 1.0, 0.014, 0.92, D, 0.001, 0, 'neon');
  // la toile : une corolle à festons, tenue en l'air par ses quatre drones ; dessous, on voit qu'elle est légère
  const prof: [number, number][] = [[r + 0.08, y - 0.06], [r * 0.86, y + 0.1], [r * 0.56, y + 0.24], [r * 0.24, y + 0.4], [0, y + 0.62]];
  const lift = (M: V3[][]) => M.map((m, i) => m.map(([a, b, c], j) => [a, b + (j === 0 ? (i % 5 === 2 ? 0.1 : i % 5 === 0 || i % 5 === 4 ? -0.02 : 0.04) : 0), c] as V3));
  const M = lift(round(prof, n, 0, cz)); canvas(f, M, (i) => (i % 2 ? B : A), 'neon'); canvas(f, M.map((m) => m.map(([a, b, c]) => [a, b - 0.008, c] as V3)).reverse(), (i) => (i % 2 ? dk(A, 0.72) : dk(B, 0.62)));
  for (let i = 0; i < n; i++) f.tube(M[i][0], M[(i + 1) % n][0], 0.007, D, 'neon', 4); f.ball(0.05, 0, y + 0.66, cz, D, 'neon'); flag(f, 0, y + 0.68, cz, 0.2, 0.18, TEAM_FLAG, 0xd8dce8);
  for (const k of [0, 1, 2, 3]) {
    const a = -PI / n + ((k * 5 + 2.5) / n) * PI * 2, q: V3 = [Math.sin(a) * (r + 0.24), y + 0.33, cz + Math.cos(a) * (r + 0.24)], h = M[k * 5 + 2][0], g = f.sub(q[0], q[2], a);
    g.ball(0.05, 0, q[1], 0, WALL, false, 1.2, 0.7, 1.2); g.ball(0.022, 0, q[1] - 0.012, 0.052, D, 'neon'); for (const s of [-1, 1]) for (const t of [-1, 1]) { g.tube([0, q[1], 0], [s * 0.085, q[1] + 0.022, t * 0.085], 0.006, 0x6a7088, false, 3); g.add(new THREE.CircleGeometry(0.045, 9).rotateX(-PI / 2), s * 0.085, q[1] + 0.03, t * 0.085, 0xb8c4e0); g.add(new THREE.CircleGeometry(0.045, 9).rotateX(PI / 2), s * 0.085, q[1] + 0.028, t * 0.085, 0x8a94b4); }
    f.tube([q[0], q[1] - 0.03, q[2]], h, 0.0035, 0xf0f4ff, 'neon', 3);
  }
  bowl(f, K, A, D, WALL, NAVY); hologram(f, K, D); lifted(f, K, M, A); yard5(f, K, A, D, WALL, NAVY);
  if (K.far) far5(K.far(), v);
}

/** Les gradins autour de la piste ouverte, leur public, la porte au néon */
function bowl(f: Lean, K: ModelKit, A: number, D: number, WALL: number, NAVY: number) {
  const { cz, r } = T5, n = 20, gap = (i: number) => i === 0 || i === n - 1;
  // deux marches et le mur du dehors : des bandes d'anneau, ouvertes devant
  const step = (r0: number, r1: number, y0: number, y1: number): V3[][] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI * 2; return [[r1, 0], [r1, y1], [r0, y1], [r0, y0]].map(([q, h]) => [Math.sin(a) * q, h, cz + Math.cos(a) * q] as V3); });
  for (const [r0, r1, y0, y1, c] of [[0.66, r, 0.14, 0.24, NAVY], [0.5, 0.67, 0, 0.12, dk(NAVY, 1.35)]]) canvas(f, step(r0, r1, y0, y1), (i, j) => (gap(i) ? null : j === 0 ? WALL : j === 1 ? c : dk(c, 0.8)), false, false);
  for (let i = 1; i < n - 1; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2; f.tube([Math.sin(a) * (r + 0.004), 0.232, cz + Math.cos(a) * (r + 0.004)], [Math.sin(b) * (r + 0.004), 0.232, cz + Math.cos(b) * (r + 0.004)], 0.006, i % 2 ? A : D, 'neon', 3); if (i % 3 === 1) { const m = (a + b) / 2; f.sub(Math.sin(m) * (r - 0.004), cz + Math.cos(m) * (r - 0.004), m).add(star(0.055), 0, 0.12, 0.008, i % 2 ? D : A, 'neon'); } }
  for (const s of [-1, 1]) { const a = (s * PI * 2) / n, g = f.sub(0, cz, a); g.box(0.012, 0.24, r - 0.5, 0, 0, (r + 0.5) / 2, WALL); }
  // la piste : le cercle de lumière
  f.add(new THREE.CircleGeometry(0.46, 24).rotateX(-PI / 2), 0, 0.003, cz, 0xb8925c, 'neon'); f.add(new THREE.TorusGeometry(0.46, 0.016, 4, 24).rotateX(PI / 2), 0, 0.018, cz, A, 'neon');
  // le public : au fond et sur les côtés, là où on le voit
  const wear = [0xf07ab8, 0x4aa8e8, 0xffd23a, 0x6ac86a, 0xf2f0ea, 0xb07ae8, 0xf28a3c];
  for (const [k, a] of [0.75, 1.15, 1.6, 2.0, 2.45, 2.85, 3.25, 3.7, 4.1, 4.5, 4.95, 5.4].entries()) viewer(K, f, Math.sin(a) * 0.73, cz + Math.cos(a) * 0.73, a + PI, 0.27, wear[k % 7], { up: k % 4 === 1, long: k % 3 === 0, still: k % 2 === 0 });
  for (const [k, a] of [1.4, 1.85, 2.3, 2.7, 3.1, 3.55, 3.95, 4.35, 4.8].entries()) viewer(K, f, Math.sin(a) * 0.565, cz + Math.cos(a) * 0.565, a + PI, 0.15, wear[(k * 3 + 2) % 7], { up: k % 5 === 2, long: k % 2 === 0, still: k % 2 === 0 });
  // la porte : deux pylônes, l'arche et « CIRQUE » au néon
  const z = DOOR[5]; for (const s of [-1, 1]) { f.box(0.05, 0.5, 0.05, s * 0.29, 0, z, WALL); f.box(0.054, 0.012, 0.054, s * 0.29, 0.3, z, A, 'neon'); f.box(0.054, 0.012, 0.054, s * 0.29, 0.2, z, D, 'neon'); f.box(0.054, 0.012, 0.054, s * 0.29, 0.1, z, A, 'neon'); }
  f.box(0.66, 0.15, 0.04, 0, 0.46, z, NAVY); neonWord(f, 'CIRQUE', 0, 0.492, z + 0.026, 1.06, A, D); f.box(0.69, 0.012, 0.05, 0, 0.61, z, D, 'neon'); f.box(0.69, 0.012, 0.05, 0, 0.45, z, D, 'neon');
}

/** L'éléphant de lumière en équilibre sur sa boule, qui tourne au milieu de la piste, et son dompteur au pupitre */
function hologram(f: Lean, K: ModelKit, D: number) {
  const { cz } = T5, w = f.w(0, 0, cz), T = f.on(K.turn(w, [0, 1, 0], 0.07), w), q = 0x6adcff;
  T.ball(0.115, 0, 0.13, cz, 0xffd23a, 'neon', 1, 1, 1, 1); T.add(new THREE.TorusGeometry(0.118, 0.008, 4, 14).rotateX(PI / 2), 0, 0.13, cz, 0xff4a8a, 'neon');
  // il se tient sur une patte de devant, la croupe en l'air
  jumbo(T, 0, cz, 0, { k: 1.25, y: 0.245, coat: q, cloth: 0xff6ab0, trim: 0xffe24a, glow: 'neon', trunk: [[0, 0.25, 0.24], [0, 0.24, 0.31], [0, 0.31, 0.35], [0, 0.38, 0.33]] });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; T.add(star(0.035).rotateY(a), Math.sin(a) * 0.34, 0.5 + Math.sin(k * 2) * 0.12, cz + Math.cos(a) * 0.34, k % 2 ? 0xffe24a : D, 'neon'); T.add(star(0.035).rotateY(a + PI), Math.sin(a) * 0.34, 0.5 + Math.sin(k * 2) * 0.12, cz + Math.cos(a) * 0.34, k % 2 ? 0xffe24a : D, 'neon'); }
  folk(K, f, 0.24, cz + 0.3, -2.4, 0xc8202a, { hat: 'top', legs: WHITE, L: [-0.06, 0.19, 0.04], R: [0.07, 0.17, 0.05], work: { s: 1, amp: 0.5, freq: 0.6, tool: (h, m) => h.tube(m, [m[0] + 0.02, m[1] + 0.08, m[2] + 0.05], 0.004, 0xffe24a, false, 3) } });
}

/** Le machiniste qui n'a pas lâché la corde, pendu au bord de la toile, et son collègue qui lui crie de sauter */
function lifted(f: Lean, K: ModelKit, M: V3[][], A: number) {
  const q = M[6][0], L = 0.2, w = f.w(...q), S = f.on((K.swing ?? K.sway)(w, [1, 0, 0.1], 0.3, 0.28), w), x = q[0], z = q[2], y = q[1] - L - 0.2;
  S.tube(q, [x, q[1] - L, z], 0.0045, 0xf0e8d0, false, 4); S.tube([x, q[1] - L, z], [x + 0.012, y - 0.1, z + 0.02], 0.0045, 0xf0e8d0, false, 4);
  const g = S.sub(x, z, 0.7); g.box(0.055, 0.07, 0.036, 0, y + 0.03, 0, 0xf28a3c); g.box(0.032, 0.034, 0.032, 0, y + 0.102, 0, SKIN[0]); g.box(0.038, 0.02, 0.038, 0, y + 0.13, 0, 0xffe05a); for (const s of [-1, 1]) { g.tube([s * 0.03, y + 0.092, 0], [0, y + 0.19 + s * 0.012, 0], 0.0105, 0xf28a3c, false, 4); g.tube([s * 0.014, y + 0.034, 0], [s * 0.034, y - 0.035, s * 0.03], 0.0125, 0x3a4a6a, false, 4); g.box(0.022, 0.016, 0.036, s * 0.034, y - 0.05, s * 0.03 + 0.006, 0x2a2a2e); }
  folk(K, f, 0.98, -0.12, PI + 0.2, 0xf28a3c, { legs: 0x3a4a6a, hat: 'helmet', hatColor: 0xffe05a, L: [-0.03, 0.17, 0.045], R: [0.03, 0.17, 0.045] });
  // en bas, ils tendent un trampoline
  f.add(new THREE.TorusGeometry(0.13, 0.012, 4, 14).rotateX(PI / 2), 1.12, 0.07, -0.42, A, 'neon'); f.add(new THREE.CircleGeometry(0.125, 14).rotateX(-PI / 2), 1.12, 0.066, -0.42, 0x2a2c48); for (let k = 0; k < 5; k++) { const a = k * 1.257; f.cyl(0.006, 0.006, 0.07, 4, 1.12 + Math.sin(a) * 0.13, 0, -0.42 + Math.cos(a) * 0.13, 0xb8c4e0); }
  folk(K, f, 1.32, -0.36, -1.9, 0xf28a3c, { legs: 0x3a4a6a, hat: 'helmet', hatColor: 0xffe05a, L: [-0.04, 0.09, 0.07], R: [0.04, 0.09, 0.07] });
}

/** Le parvis : le robot qui jongle avec des planètes, la borne aux billets, la nacelle à barbe à papa, les loges en capsules */
function yard5(f: Lean, K: ModelKit, A: number, D: number, WALL: number, NAVY: number) {
  // le robot jongleur sur sa roue, quatre petites planètes en cercle au-dessus de ses mains (la lune est mate : une pièce animée toute en lumière ne serait pas dessinée)
  const x = -1.04, z = 0.74, g = f.sub(x, z, 0.75);
  g.add(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12).rotateZ(PI / 2), 0, 0.07, 0, NAVY); g.add(new THREE.TorusGeometry(0.07, 0.008, 4, 14).rotateY(PI / 2), 0, 0.07, 0, D, 'neon'); g.box(0.03, 0.05, 0.03, 0, 0.13, 0, 0x8a94b4); g.ball(0.075, 0, 0.245, 0, WALL, false, 1, 1.05, 0.85, 1); g.wall(0.036, 0.06, 0.02, 9, 0, 0.32, 0, NOSE); g.ball(0.058, 0, 0.375, 0, WALL, false, 1, 0.92, 0.95, 1); g.box(0.075, 0.03, 0.02, 0, 0.365, 0.045, NAVY); for (const s of [-1, 1]) { g.box(0.014, 0.014, 0.006, s * 0.02, 0.373, 0.055, D, 'neon'); g.tube([s * 0.07, 0.27, 0], [s * 0.13, 0.235, 0.07], 0.012, 0x8a94b4, false, 5); g.tube([s * 0.13, 0.235, 0.07], [s * 0.12, 0.31, 0.12], 0.011, WALL, false, 5); g.ball(0.018, s * 0.12, 0.32, 0.125, D, 'neon'); } g.add(new THREE.OctahedronGeometry(0.018, 0), 0, 0.36, 0.062, NOSE, 'neon'); g.cone(0.032, 0.075, 8, 0.012, 0.42, 0, A, 'neon');
  const w = g.w(0, 0.52, 0.12), T = g.on(K.turn(w, [Math.sin(g.ry), 0, Math.cos(g.ry)], 0.35), w); for (let k = 0; k < 4; k++) { const a = (k / 4) * PI * 2, px = Math.sin(a) * 0.19, py = 0.52 + Math.cos(a) * 0.17, c = [0xffb04a, 0x4aa8ff, 0xff6a5a, 0x9affa0][k]; T.ball(0.04, px, py, 0.12, c, 'neon', 1, 1, 1, 0); if (k === 1) T.ball(0.015, px + 0.05, py + 0.03, 0.12, 0xd8d4e8, false, 1, 1, 1, 0); if (k === 0) T.add(new THREE.TorusGeometry(0.062, 0.006, 3, 12).rotateX(1.2), px, py, 0.12, 0xfff0c0, 'neon'); }
  for (const [k, q] of ([[-0.66, 0.86, -1.9], [-0.76, 1.0, -2.2], [-1.24, 1.08, 2.7]] as V3[]).entries()) folk(K, f, q[0] + (k < 2 ? -0.06 : 0), q[1], q[2], [0xffd23a, 0x4aa8e8, 0xf07ab8][k], { hair: [0x8a5a30, 0x2a2a2e, 0xd8b060][k], long: k === 2, L: [-0.05, k === 0 ? 0.2 : 0.1, 0.03], R: [0.05, k === 0 ? 0.2 : 0.1, 0.03] });
  // le seul fauve de la maison : un lion de lumière qui saute dans son cerceau
  { const b = f.sub(-1.12, -0.12, 0.95), O = 0xffb03a, H2 = 0.3; b.add(new THREE.TorusGeometry(0.15, 0.011, 5, 16), 0, H2, 0, 0xff5a3a, 'neon'); b.cyl(0.05, 0.07, 0.05, 8, 0, 0, 0, WALL); b.cyl(0.012, 0.012, 0.1, 5, 0, 0.05, 0, 0x8a94b4);
    b.ball(1, 0, H2 + 0.01, 0.01, O, 'neon', 0.042, 0.042, 0.1, 1); b.add(star(0.075, 0.056), 0, H2 + 0.05, 0.1, 0xe0702a, 'neon'); b.add(star(0.075, 0.056).rotateY(PI), 0, H2 + 0.05, 0.098, 0xe0702a, 'neon'); b.ball(0.04, 0, H2 + 0.05, 0.118, O, 'neon'); for (const s of [-1, 1]) { b.box(0.009, 0.012, 0.006, s * 0.015, H2 + 0.055, 0.152, 0x3a2030); b.tube([s * 0.025, H2 - 0.005, 0.08], [s * 0.03, H2 + 0.005, 0.185], 0.013, O, 'neon', 5); b.tube([s * 0.025, H2 - 0.01, -0.07], [s * 0.03, H2 - 0.05, -0.17], 0.014, O, 'neon', 5); }
    b.tube([0, H2 + 0.03, -0.08], [0, H2 + 0.09, -0.19], 0.006, O, 'neon', 4); b.ball(0.018, 0, H2 + 0.1, -0.2, 0xe0702a, 'neon'); }
  // la borne à billets et son client, la nacelle à barbe à papa
  { const b = f.sub(1.24, 1.14, -0.5); b.box(0.12, 0.24, 0.08, 0, 0, 0, WALL); b.plate(0.09, 0.09, 0.006, 0, 0.125, 0.04, D, 'neon'); b.box(0.14, 0.012, 0.1, 0, 0.24, 0, A, 'neon'); b.add(new THREE.PlaneGeometry(0.1, 0.05), 0, 0.31, 0, 0xffe24a, 'neon'); b.add(new THREE.PlaneGeometry(0.1, 0.05).rotateY(PI), 0, 0.31, 0, 0xffe24a, 'neon'); folk(K, b, 0.02, 0.2, PI, 0x6ac86a, { R: [0.02, 0.17, 0.08], work: { s: 1, amp: 0.2, freq: 1.2 } }); }
  { const b = f.sub(1.26, 0.42, 0.9); b.add(new THREE.CylinderGeometry(0.13, 0.09, 0.07, 12), 0, 0.12, 0, WALL); b.add(new THREE.TorusGeometry(0.1, 0.01, 4, 14).rotateX(PI / 2), 0, 0.07, 0, A, 'neon'); b.cyl(0.006, 0.006, 0.26, 4, 0, 0.15, 0, 0x8a94b4); b.cone(0.17, 0.08, 10, 0, 0.4, 0, 0xffb8dc, 'neon'); for (const [k, u] of [-0.07, 0, 0.07].entries()) { b.cone(0.012, 0.07, 5, u, 0.15, 0.06, WHITE); b.ball(0.042, u, 0.24, 0.06, [0xffb8dc, 0xb8e4ff, 0xfff0a8][k], false, 1, 1.1, 1); } folk(K, b, 0, 0.24, PI, 0xffd23a, { hair: 0x8a5a30, R: [0.04, 0.17, 0.06] }); }
  // les loges : trois capsules allumées derrière, et les bornes de lumière du parvis
  for (const [k, q] of ([[-0.72, -1.3, PI - 0.2], [0, -1.38, PI], [0.72, -1.3, PI + 0.2]] as V3[]).entries()) { const b = f.sub(q[0], q[1] + 0.06, q[2]); b.add(new THREE.CapsuleGeometry(0.1, 0.24, 2, 8).rotateZ(PI / 2), 0, 0.14, 0, WALL); b.plate(0.2, 0.05, 0.004, 0, 0.13, 0.1, LIT, true); b.box(0.3, 0.02, 0.12, 0, 0.022, 0, [A, D, A][k], 'neon'); }
  for (const [x2, z2] of [[-0.62, 1.36], [0.5, 1.36], [-1.4, 0.2], [1.42, 0.72]]) { f.box(0.03, 0.2, 0.03, x2, 0, z2, NAVY); f.box(0.034, 0.05, 0.034, x2, 0.2, z2, D, 'neon'); }
}

function far5(q: Parts, v: number) {
  const f = new Lean(q), { cz, r, y } = T5, [A, B, D] = SKY5[v], NAVY = 0x3a3e68, WALL = 0xe4e8f2, z = DOOR[5];
  ground(f, 0, -0.06, 1.22, 1.16, 0x71769a, 61, -0.004, 12, 4); for (const s of [-1, 1]) mark(f, s * 0.24, 1.0, 0.02, 0.92, D, 0.002, 0, 'neon');
  const M = round([[r + 0.08, y - 0.02], [r * 0.5, y + 0.27], [0, y + 0.62]], 10, 0, cz); canvas(f, M, (i) => (i % 2 ? B : A), 'neon'); canvas(f, round([[r + 0.08, y - 0.03], [0, y + 0.3]], 10, 0, cz).reverse(), () => dk(A, 0.6));
  for (const k of [0, 1, 2, 3]) { const a = -PI / 20 + ((k * 5 + 2.5) / 20) * PI * 2, x = Math.sin(a) * (r + 0.24), w = cz + Math.cos(a) * (r + 0.24); f.box(0.2, 0.05, 0.2, x, y + 0.31, w, 0xb8c4e0, false, 0, a); f.tube([x, y + 0.31, w], [Math.sin(a) * (r + 0.08), y, cz + Math.cos(a) * (r + 0.08)], 0.005, 0xf0f4ff, 'neon', 3); }
  const n = 12, S = Array.from({ length: n + 1 }, (_, i) => { const a = 0.32 + (i / n) * (PI * 2 - 0.64); return [[r, 0], [r, 0.24], [0.5, 0.1], [0.5, 0]].map(([u, h]) => [Math.sin(a) * u, h, cz + Math.cos(a) * u] as V3); }); canvas(f, S, (_, j) => (j === 0 ? WALL : NAVY), false, false);
  f.add(new THREE.CircleGeometry(0.47, 12).rotateX(-PI / 2), 0, 0.004, cz, 0xe8c890); for (let k = 0; k < 9; k++) { const a = 1 + k * 0.54; f.box(0.06, 0.12, 0.05, Math.sin(a) * 0.66, 0.16, cz + Math.cos(a) * 0.66, [0xf07ab8, 0x4aa8e8, 0xffd23a, 0x6ac86a][k % 4], false, 0, a); }
  for (const s of [-1, 1]) f.box(0.05, 0.5, 0.05, s * 0.29, 0, z, WALL); f.box(0.66, 0.15, 0.04, 0, 0.46, z, NAVY); f.plate(0.5, 0.07, 0.004, 0, 0.5, z + 0.02, A, 'neon');
  f.box(0.13, 0.34, 0.11, -1.04, 0.07, 0.74, WALL, false, 0, 0.75); f.box(0.12, 0.24, 0.08, 1.24, 0, 1.14, WALL); f.cone(0.17, 0.08, 6, 1.26, 0.4, 0.42, 0xffb8dc, 'neon'); f.cup(0.13, 0.09, 0.07, 6, 1.26, 0.09, 0.42, WALL);
  for (const x of [-0.72, 0, 0.72]) { f.box(0.42, 0.18, 0.18, x, 0.03, x ? -1.24 : -1.32, WALL); }
}
