import * as THREE from 'three';
import type { Parts, Glow } from './parts';
import { quad, type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, H, dk, barrel, ROPE, IRON } from './maquette';
import { folk } from './barber';
import { at, bot } from './temple';
import { still, tuft } from './health';
import { ground, tilted } from './stable';
import { gull, cat, rowboat, flagpole } from './lighthouse';

/**
 * La halle aux poissons (2 × 2) façon maquette (lot 14e, 25 déc. 2026) : quatre bâtiments, le poisson, ceux qui l'achètent, et
 * un chat à chaque âge.
 * - Moyen Âge, vendredi : la halle ronde de chaume. Tout le monastère fait la queue, du plus grand au plus petit, et le dernier
 *   moine est un chat.
 * - Âge industriel, la criée : le crieur a un cornet de cuivre plus gros que lui, les acheteurs tiennent leur chapeau.
 * - Époque moderne, le saumon volant : un seul immense store rayé, et du camion à l'étal on se lance le poisson.
 * - Âge futuriste, le bocal : un bocal géant sert de vivier et d'enseigne, le comptoir tourne autour.
 * Pas d'eau dessinée hors du bocal, pas de dalle : un sol à la mesure de chaque scène
 */
const WHITE = 0xf7f4ec, GOLD = 0xe8b84a, LIT = 0xffe0a0, ICE = 0xe4f2f6, DARK = 0x2e3238, STEEL = 0xb8c0c8;
const HUES = [0x7a9ab4, 0xe07a3c, 0x4a78a8, 0xc8d0d6, 0xd8543c, 0x6a9a96];
const place = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];

// ---------- Pièces communes ----------

/** Un poisson, la tête vers +z local ; `flat` : couché sur le flanc. 12 triangles */
export function fish(f: Lean, x: number, y: number, z: number, ry: number, c: number, s = 1, flat = false, glow: Glow = false) {
  const g = at(f, x, y, z, ry, s), w = flat ? 0.017 : 0.009, h = flat ? 0.008 : 0.018;
  g.add(new THREE.OctahedronGeometry(1).scale(w, h, 0.04), 0, 0, 0, c, glow);
  const t = (a: number, b: number): V3 => (flat ? g.w(a, 0.001, b) : g.w(0, a, b)); quad(g.p, t(0.004, -0.03), t(-0.004, -0.03), t(-0.018, -0.062), t(0.018, -0.062), dk(c, 0.78), glow, true);
}
/** Un gros poisson rond, la tête vers +z local, de longueur `L` : dos, ventre, queue, nageoires, œil */
export function bigFish(f: Lean, x: number, y: number, z: number, ry: number, L: number, back: number, belly: number, o: { sword?: boolean; glow?: Glow; fat?: number } = {}) {
  const g = at(f, x, y, z, ry, L), P: [number, number][] = [[-0.36, 0.022], [-0.2, 0.1], [0.04, 0.16], [0.26, 0.125], [0.42, 0.012]], k = o.fat ?? 1, gl = o.glow ?? false, n = 8;
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < n; j++) {
    const V = (q: [number, number], m: number): V3 => { const a = (m / n) * PI * 2 + PI / n; return g.w(Math.sin(a) * q[1] * 0.62 * k, Math.cos(a) * q[1] * k, q[0]); };
    quad(g.p, V(P[i + 1], j), V(P[i + 1], j + 1), V(P[i], j + 1), V(P[i], j), j < 2 || j > 4 ? back : belly, gl);
  }
  quad(g.p, g.w(0, 0.02, -0.34), g.w(0, -0.02, -0.34), g.w(0, -0.15, -0.5), g.w(0, 0.15, -0.5), dk(back, 0.85), gl, true); quad(g.p, g.w(0, 0.14 * k, 0.1), g.w(0, 0.13 * k, -0.08), g.w(0, 0.24 * k, -0.16), g.w(0, 0.25 * k, -0.02), dk(back, 0.85), gl, true);
  for (const s of [-1, 1]) { quad(g.p, g.w(s * 0.085 * k, -0.02, 0.18), g.w(s * 0.085 * k, -0.06, 0.12), g.w(s * 0.17 * k, -0.1, 0.02), g.w(s * 0.16 * k, -0.06, 0.06), dk(back, 0.9), gl, true); g.box(0.012, 0.032, 0.032, s * 0.058 * k, 0.02, 0.3, DARK); }
  if (o.sword) g.tube([0, 0.012, 0.4], [0, 0.03, 0.68], 0.009, dk(back, 0.8), gl, 4);
}
/** Caisse de poissons sur leur glace */
export function fishCrate(f: Lean, x: number, y: number, z: number, ry: number, c: number, k = 0, n = 4) {
  const g = at(f, x, y, z, ry); g.shell('tb', 0.15, 0.05, 0.1, 0, 0, 0, c); g.add(new THREE.PlaneGeometry(0.142, 0.092).rotateX(-PI / 2), 0, 0.042, 0, ICE);
  for (let i = 0; i < n; i++) fish(g, -0.052 + (i * 0.104) / Math.max(1, n - 1), 0.052, (H(i, k) - 0.5) * 0.014, i % 2 ? 0.2 : PI - 0.15, HUES[(i + k) % 6], 0.8, true);
}
/** Poissons pendus par la queue à une corde tendue de `a` à `b` */
function hung(f: Lean, a: V3, b: V3, n: number, k: number, s = 1) {
  f.tube(a, b, 0.003, ROPE, false, 3);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t, g = f.sub(x, z, Math.atan2(-(b[2] - a[2]), b[0] - a[0])); g.add(new THREE.OctahedronGeometry(1).scale(0.017 * s, 0.04 * s, 0.008 * s), 0, y - 0.06 * s, 0, HUES[(i + k) % 6]); quad(g.p, g.w(-0.016 * s, y, 0), g.w(-0.004, y - 0.026 * s, 0), g.w(0.004, y - 0.026 * s, 0), g.w(0.016 * s, y, 0), dk(HUES[(i + k) % 6], 0.8), false, true); }
}

// ---------- Moyen Âge : vendredi ----------

const HX = -0.14, HZ = -0.24;
/** Moine en bure, la tonsure, la corde à la taille, les mains sur le panier */
function monk(f: Lean, x: number, z: number, ry: number, k: number, i: number, fat = 1) {
  const g = f.sub(x, z, ry, k), R = [0x7a5236, 0x6a4830, 0x8a6040][i % 3], skin = SKIN[i % 3];
  g.wall(0.03 * fat, 0.044 * fat, 0.09, 8, 0, 0, 0, R); g.wall(0.02, 0.03 * fat, 0.055, 8, 0, 0.09, 0, R); g.wall(0.0315 * fat, 0.0325 * fat, 0.009, 8, 0, 0.082, 0, 0xe4d8b8); g.box(0.006, 0.05, 0.004, 0.014, 0.036, 0.036 * fat, 0xe4d8b8);
  g.wall(0.03, 0.034, 0.016, 7, 0, 0.133, -0.003, dk(R, 0.84)); g.shell('b', 0.034, 0.034, 0.034, 0, 0.146, 0, skin); g.shell('tb', 0.039, 0.014, 0.039, 0, 0.162, -0.001, [0x5a3a24, 0xd8d0c0, 0x3a2a20][(i + 1) % 3]);
  for (const s of [-1, 1]) g.tube([s * 0.03, 0.124, 0], [s * 0.016, 0.092, 0.044 * fat], 0.0125, dk(R, 0.92), false, 4); g.wall(0.026, 0.018, 0.026, 6, 0, 0.066, 0.056 * fat, 0xc89a5c);
}
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TH = [0xdcb45c, 0xc8a468, 0xd0b27a][v], WOOD = C.darkwood, ST = 0xb8ae9c, h = f.sub(HX, HZ, PI / 8);
  ground(f, HX, HZ, 0.78, 0.74, 0xb8a888, 3, -0.004, 22, 2.2); for (let k = 0; k < 30; k++) { const [x, z] = place(H(k, 5) * 6.3, 0.52 + H(k, 6) * 0.22); f.add(new THREE.CircleGeometry(0.036 + H(k, 7) * 0.02, 6).rotateX(-PI / 2), HX + x, 0.002 + k * 0.0001, HZ + z, dk(0xb0a48e, 0.88 + H(k, 8) * 0.24), false, 0, 0, k); }
  // les poteaux et leurs écharpes, la sablière, le grand toit de chaume en deux étages, le lanternon qui fume
  for (let k = 0; k < 8; k++) { const [x, z] = place((k * PI) / 4, 0.5), [x2, z2] = place((k * PI) / 4 + PI / 4, 0.5); h.box(0.04, 0.54, 0.04, x, 0, z, WOOD, false, 0, (k * PI) / 4); h.box(0.055, 0.03, 0.055, x, 0, z, ST, false, 0, (k * PI) / 4); h.tube([x, 0.53, z], [x2, 0.53, z2], 0.018, WOOD, false, 4); for (const s of [0.24, -0.24]) { const [u, w] = place((k * PI) / 4 + s, 0.487); h.tube([x, 0.41, z], [u, 0.52, w], 0.01, WOOD, false, 4); } }
  const ROW: [number, number][] = [[0.71, 0.46], [0.6, 0.57], [0.49, 0.68], [0.385, 0.785], [0.27, 0.89]];
  f.add(new THREE.RingGeometry(0.42, 0.71, 16).rotateX(PI / 2), HX, 0.465, HZ, dk(TH, 0.5));
  for (let i = 0; i + 1 < ROW.length; i++) f.wall(ROW[i + 1][0] - 0.012, ROW[i][0], ROW[i + 1][1] - ROW[i][1] + 0.014, 16, HX, ROW[i][1], HZ, dk(TH, [0.92, 1.02, 0.94, 1.05][i]));
  f.wall(0.715, 0.7, 0.026, 16, HX, 0.442, HZ, dk(TH, 0.78)); f.cyl(0.285, 0.285, 0.018, 12, HX, 0.888, HZ, WOOD); f.wall(0.2, 0.2, 0.13, 8, HX, 0.9, HZ, 0x4a3628); for (let k = 0; k < 8; k++) { const [x, z] = place((k * PI) / 4 + PI / 8, 0.187); h.plate(0.07, 0.08, 0.004, x, 0.915, z, 0xffa850, true, 0, (k * PI) / 4 + PI / 8); }
  f.wall(0.2, 0.32, 0.1, 12, HX, 0.99, HZ, dk(TH, 0.95)); f.wall(0.014, 0.214, 0.2, 12, HX, 1.085, HZ, dk(TH, 1.04)); f.add(new THREE.RingGeometry(0.16, 0.32, 12).rotateX(PI / 2), HX, 0.992, HZ, dk(TH, 0.5)); K.smoke(HX + 0.12, 1.02, HZ - 0.1, 1);
  f.wall(0.008, 0.01, 0.12, 4, HX, 1.25, HZ, IRON); bigFish(f, HX, 1.385, HZ, 2.2, 0.34, 0xd8a43a, GOLD);
  // au milieu le fumoir de pierre, tout autour les étals, les poissons pendus sous l'avant-toit
  f.wall(0.12, 0.17, 0.42, 8, HX, 0, HZ, 0x9a9080); for (const a of [0.3, 0.9, 1.6]) { const [x, z] = place(a, 0.158); at(f, HX + x, 0.03, HZ + z, a).plate(0.08, 0.09, 0.008, 0, 0, 0, 0xff8a3a, true); }
  for (const k of [0, 1, 2, 3, 6, 7]) { const a = (k * PI) / 4 + PI / 8, g = h.sub(...place(a, 0.44), a); g.shell('tb', 0.33, 0.14, 0.1, 0, 0, 0, dk(C.wood, 0.9 + (k % 2) * 0.12)); g.box(0.36, 0.018, 0.15, 0, 0.14, 0.01, 0xd4ccbc); g.add(new THREE.PlaneGeometry(0.33, 0.12).rotateX(-PI / 2), 0, 0.1605, 0.012, k % 2 ? 0xa8bc7a : ICE); for (let i = 0; i < 5; i++) fish(g, -0.12 + i * 0.06, 0.168, 0.012, i % 2 ? 0.3 : -0.2, HUES[(i + k) % 6], 1.05, true); if (k < 3 || k === 7) hung(g, [-0.16, 0.48, 0.07], [0.16, 0.48, 0.07], 5, k * 2, 1.25); }
  for (const [a, c, s] of [[0.28, 0x3f6a8a, 1], [1.15, 0xa8483a, -1], [-0.55, 0x5a7a4a, 1]] as const) { const [x, z] = place(a, 0.31); folk(K, f, HX + x, HZ + z, a, c, { apron: 0xf0ead8, hat: 'cap', hatColor: dk(c, 0.7), L: [-0.045, 0.16, 0.06], R: [0.05, 0.17, 0.055], work: { s, amp: 0.35, freq: 1.3 } }); }
  for (const k of [0, 1, 2, 3, 6, 7]) { const [x, z] = place((k * PI) / 4 + PI / 8, 0.672); h.wall(0.003, 0.003, 0.05, 3, x, 0.4, z, IRON); h.box(0.036, 0.046, 0.036, x, 0.355, z, 0xffc070, true); h.box(0.044, 0.008, 0.044, x, 0.4, z, IRON); }
  for (const k of [0, 2, 7]) { const [x, z] = place((k * PI) / 4, 0.55); h.tube([x * 0.94, 0.42, z * 0.94], [x, 0.42, z], 0.005, IRON, false, 3); h.box(0.028, 0.038, 0.028, x, 0.368, z, 0xffc070, true); h.box(0.034, 0.007, 0.034, x, 0.406, z, IRON); }
  // vendredi : la queue des moines, du père abbé au dernier novice
  const Q: [number, number, number, number, number][] = [[0.17, 0.4, -2.5, 1.22, 1.35], [0.31, 0.5, -2.3, 1.12, 1], [0.38, 0.65, -2.8, 1.06, 1.05], [0.27, 0.78, 2.1, 0.98, 1], [0.11, 0.8, 1.6, 0.9, 1], [-0.03, 0.8, 1.6, 0.8, 1], [-0.15, 0.8, 1.6, 0.68, 1]];
  Q.forEach(([x, z, r, k, w], i) => { monk(f, x, z, r, k, i, w); if (i % 3 === 1) { const g = f.sub(x, z, r, k); g.tube([0.03, 0.09, 0.03], [0.062, 0.12, 0.05], 0.004, C.darkwood, false, 3); g.box(0.022, 0.03, 0.022, 0.062, 0.086, 0.05, 0xffc870, true); } });
  { const g = f.sub(-0.27, 0.8, 1.57), R = 0x7a5236, FUR = 0xe0913a; g.wall(0.017, 0.034, 0.062, 7, 0, 0, 0, R); g.wall(0.0265, 0.028, 0.006, 7, 0, 0.026, 0, 0xe4d8b8); g.shell('', 0.04, 0.034, 0.034, 0, 0.06, 0.004, FUR); g.shell('d', 0.05, 0.042, 0.02, 0, 0.058, -0.012, dk(R, 0.84)); g.plate(0.02, 0.013, 0.004, 0, 0.063, 0.022, WHITE); for (const s of [-1, 1]) { g.cone(0.01, 0.02, 3, s * 0.012, 0.092, 0.006, FUR); g.box(0.005, 0.007, 0.003, s * 0.009, 0.08, 0.0225, DARK); } g.tube([0, 0.008, -0.03], [0.01, 0.03, -0.075], 0.006, FUR, false, 4); g.wall(0.014, 0.01, 0.014, 6, 0, 0.034, 0.038, 0xc89a5c); }
  // la barque du matin, ses paniers, le pêcheur ; le filet qui sèche, la charrette, les tonneaux de saumure
  rowboat(f, -0.72, 0.58, 1.25, 0.42, [0x3f6a8a, 0x8a3a2e, 0x5a7a4a][v], 0xb88a5a, { mast: 0.34 }); { const g = folk(K, f, -0.52, 0.62, 0.9, 0x5a6a7a, { hat: 'brim', hatColor: 0xd8b868, step: 0.03, L: [-0.05, 0.13, 0.05], R: [0.05, 0.13, 0.05] }); g.wall(0.05, 0.036, 0.04, 7, 0, 0.115, 0.07, 0xc89a5c); for (let i = 0; i < 3; i++) fish(g, (i - 1) * 0.022, 0.155, 0.07, i * 0.5, HUES[i], 0.8, true); }
  for (const [x, z] of [[-0.94, 0.0], [-0.94, 0.34]]) f.box(0.018, 0.24, 0.018, x, 0, z, WOOD); { const g = f.sub(-0.94, 0.17, PI / 2); g.tube([-0.17, 0.23, 0], [0.17, 0.23, 0], 0.005, ROPE, false, 3); for (let k = -3; k <= 3; k++) g.tube([k * 0.045, 0.228, 0], [k * 0.045 + 0.02, 0.05, 0.01], 0.0022, 0x8a7a5a, false, 3); for (const y of [0.18, 0.13, 0.08]) g.tube([-0.15, y, 0.004], [0.16, y - 0.012, 0.006], 0.0022, 0x8a7a5a, false, 3); for (let k = -2; k <= 2; k++) g.ball(0.013, k * 0.06, 0.226, 0, k % 2 ? 0xd8543c : 0xe8c87a); }
  { const g = f.sub(0.74, 0.12, -0.35); g.shell('t', 0.3, 0.075, 0.2, 0, 0.075, 0, C.wood); g.add(new THREE.PlaneGeometry(0.28, 0.18).rotateX(-PI / 2), 0, 0.14, 0, 0xa8bc7a); for (let k = 0; k < 7; k++) fish(g, -0.11 + (k % 4) * 0.072, 0.15 + Math.floor(k / 4) * 0.012, Math.floor(k / 4) * 0.07 - 0.035, k, HUES[k % 6], 1.15, true); for (const s of [-1, 1]) { g.add(new THREE.TorusGeometry(0.066, 0.009, 4, 10), 0, 0.066, s * 0.112, 0x5a4030); for (let k = 0; k < 2; k++) g.add(new THREE.BoxGeometry(0.008, 0.13, 0.008), 0, 0.066, s * 0.112, 0x8a6a48, false, k * 1.57 + 0.4); g.tube([-0.14, 0.09, s * 0.07], [-0.36, 0.012, s * 0.055], 0.008, WOOD, false, 4); } }
  for (const [x, z] of [[0.62, -0.62], [0.76, -0.58], [0.68, -0.74]]) { barrel(f, x, 0, z, 0.052, 0.11); f.add(new THREE.CircleGeometry(0.044, 8).rotateX(-PI / 2), x, 0.111, z, 0xe8e4d8); } fishCrate(f, 0.78, 0, 0.42, 0.3, C.wood, 2); fishCrate(f, 0.78, 0.05, 0.42, 0.1, C.wood, 4);
  gull(f, HX + 0.36, 0.755, HZ + 0.2, 1.1); gull(f, HX - 0.42, 0.7, HZ + 0.2, -0.6); gull(f, 0.6, 0, 0.56, 0.9); gull(f, 0.62, 0.02, 0.8, -1.2, true); flagpole(f, 0.8, -0.24, 0.5, WOOD); for (const [x, z] of [[0.92, -0.1], [-0.9, -0.7], [0.5, -0.9], [-0.6, 0.94]]) tuft(f, x, z, Math.round(x * 10));
}

// ---------- Âge industriel : la criée ----------

const VX = -0.16, VZ = -0.5, VW = 1.44, VR = 0.36, VY = 0.4;
/** Voûte de fer : panneaux de zinc et de verre le long de x local, `n` pans, `m` travées */
function vault(g: Lean, W: number, R: number, y: number, n: number, m: number, zinc: number, iron: number, rise = 0.82, ribs = true) {
  const Q = (i: number, j: number): V3 => { const a = PI - (j / n) * PI; return [-W / 2 + (i * W) / m, y + Math.sin(a) * R * rise, Math.cos(a) * R]; }, P = (i: number, j: number) => g.w(...Q(i, j));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const glass = j === 2 || j === n - 3; quad(g.p, P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), glass ? 0xffe6b0 : dk(zinc, 0.94 + ((i + j) % 2) * 0.08), glass); }
  if (ribs) for (let i = 0; i <= m; i += m > 3 ? 2 : 1) for (let j = 0; j < n; j++) { const a = Q(i, j), b = Q(i, j + 1); g.add(new THREE.BoxGeometry(0.02, 0.014, Math.hypot(b[1] - a[1], b[2] - a[2]) + 0.008).rotateX(-Math.atan2(b[1] - a[1], b[2] - a[2])), a[0], (a[1] + b[1]) / 2 + 0.004, (a[2] + b[2]) / 2, iron); }
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BR = [0xb0604a, 0xa87858, 0x98584e][v], IRONC = [0x2f6a5a, 0x34567a, 0x7a3440][v], ZINC = 0xa9b2ba, CU = 0xd88a4a, h = f.sub(VX, VZ);
  ground(f, 0, 0.12, 0.92, 0.72, 0xb4a894, 23, -0.004, 24, 4); for (let k = 0; k < 34; k++) f.add(new THREE.PlaneGeometry(0.1, 0.06).rotateX(-PI / 2), -0.76 + (k % 9) * 0.19, 0.001 + k * 0.0001, 0.02 + Math.floor(k / 9) * 0.2, dk(0xb4a894, 0.86 + H(k, 9) * 0.24), false, 0, 0, (k % 2) * 0.1);
  // la halle : piles de brique, arcs de fer, la grande voûte de zinc et de verre, l'horloge au fronton
  h.shell('b', VW, VY, 0.03, 0, 0, -0.33, BR); for (const s of [-1, 1]) { h.shell('b', 0.03, VY, 0.68, s * (VW / 2 - 0.015), 0, 0, BR); h.add(new THREE.CircleGeometry(VR, 12, 0, PI).scale(1, 0.82, 1).rotateY((s * PI) / 2), s * (VW / 2 - 0.01), VY, 0, 0xffe6b0, true); for (let k = 1; k < 5; k++) { const a = (k * PI) / 5; h.tube([s * (VW / 2 - 0.004), VY, 0], [s * (VW / 2 - 0.004), VY + Math.sin(a) * VR * 0.8, Math.cos(a) * VR * 0.98], 0.007, IRONC, false, 3); } }
  for (let k = 0; k < 6; k++) { const x = -VW / 2 + 0.035 + (k * (VW - 0.07)) / 5; h.box(0.07, VY - 0.03, 0.06, x, 0, 0.33, BR); h.box(0.084, 0.03, 0.074, x, 0, 0.33, 0xc8bca8); h.box(0.084, 0.024, 0.074, x, VY - 0.05, 0.33, 0xe4d8c0); if (k < 5) { const c = x + (VW - 0.07) / 10; h.add(new THREE.TorusGeometry(0.105, 0.011, 3, 8, PI), c, VY - 0.13, 0.335, IRONC); h.shell('b', 0.22, 0.02, 0.02, c, VY - 0.035, 0.335, IRONC); } }
  h.box(VW + 0.03, 0.03, 0.05, 0, VY - 0.012, 0.345, IRONC); h.box(VW + 0.03, 0.03, 0.05, 0, VY - 0.012, -0.345, IRONC); vault(h, VW + 0.03, VR, VY, 9, 6, ZINC, IRONC); h.box(VW, 0.05, 0.1, 0, VY + VR * 0.8, 0, IRONC); h.box(VW - 0.1, 0.02, 0.13, 0, VY + VR * 0.8 + 0.05, 0, ZINC);
  { const g = h.sub(0, 0.2, PI / 2); vault(g, 0.34, 0.27, VY + 0.02, 7, 2, ZINC, IRONC, 1.15); const q = at(h, 0, VY + 0.02, 0.365, 0); q.add(new THREE.CircleGeometry(0.262, 12, 0, PI).scale(1, 1.15, 1), 0, 0, 0, BR); q.add(new THREE.TorusGeometry(0.262, 0.014, 3, 12, PI).scale(1, 1.15, 1), 0, 0, 0.004, 0xe4d8c0); q.add(new THREE.CylinderGeometry(0.098, 0.098, 0.016, 14).rotateX(PI / 2), 0, 0.15, 0.006, IRONC); q.add(new THREE.CircleGeometry(0.083, 14), 0, 0.15, 0.016, 0xfff2d0, true); q.box(0.008, 0.06, 0.004, 0.0, 0.15, 0.018, DARK); q.box(0.007, 0.045, 0.004, 0.016, 0.142, 0.018, DARK, false, -1.2); q.wall(0.005, 0.005, 0.1, 4, 0, 0.3, -0.02, IRON); bigFish(q, 0, 0.42, -0.02, 1.2, 0.24, 0xd8a43a, GOLD); }
  // dedans, les tables de marbre et la glace
  for (let k = 0; k < 4; k++) { const x = -0.5 + k * 0.33; h.shell('tb', 0.27, 0.12, 0.13, x, 0, 0.12, 0xd8d0c0); h.box(0.29, 0.014, 0.16, x, 0.12, 0.12, WHITE); h.add(new THREE.PlaneGeometry(0.27, 0.14).rotateX(-PI / 2), x, 0.136, 0.12, ICE); for (let i = 0; i < 4; i++) fish(h, x - 0.09 + i * 0.06, 0.143, 0.12, i % 2 ? 0.2 : -0.3, HUES[(i + k) % 6], 1.15, true); }
  // le crieur dans sa chaire, et son cornet de cuivre sur affût
  { const g = f.sub(-0.76, 0.42); g.shell('b', 0.17, 0.2, 0.17, 0, 0, 0, C.darkwood); for (const y of [0.05, 0.12]) g.shell('tb', 0.176, 0.012, 0.176, 0, y, 0, C.wood); g.box(0.2, 0.016, 0.2, 0, 0.2, 0, C.wood); g.shell('b', 0.02, 0.07, 0.2, -0.09, 0.216, 0, C.wood); for (const s of [-1, 1]) g.shell('b', 0.2, 0.07, 0.014, 0, 0.216, s * 0.093, C.wood); folk(K, g, 0, 0, PI / 2 + 0.05, 0x3a3a48, { y: 0.216, hat: 'top', hatColor: 0x22222a, beard: [0xb85a2a, 0.025, 0.04], L: [-0.05, 0.38, 0.07], R: [0.05, 0.44, 0.02], work: { s: 1, amp: 0.5, freq: 1.8, axis: [0, 0, 1] } }); }
  const AX: V3 = [1, -0.1, 0.05], O: V3 = [-0.68, 0.385, 0.425], S: [number, number][] = [[0, 0.014], [0.18, 0.026], [0.36, 0.05], [0.5, 0.095], [0.585, 0.185]];
  { const piv = f.w(-0.4, 0.33, 0.44), g = f.on(K.swing ? K.swing(piv, [0, 0, 1], 0.018, 3.2) : p, K.swing ? piv : [0, 0, 0]), D = new THREE.Vector3(...AX).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
    for (let i = 0; i + 1 < S.length; i++) { const [a, r0] = S[i], [b, r1] = S[i + 1], m = (a + b) / 2, G = (inn: boolean) => { const q = new THREE.CylinderGeometry(inn ? r1 * 0.97 : r1, inn ? r0 * 0.9 : r0, b - a, 12, 1, true).applyQuaternion(Q); return inn ? (() => { const ix = Array.from(q.index!.array); for (let k = 0; k < ix.length; k += 3) [ix[k], ix[k + 1]] = [ix[k + 1], ix[k]]; q.setIndex(ix); return q; })() : q; }; const c: V3 = [O[0] + D.x * m, O[1] + D.y * m, O[2] + D.z * m]; g.add(G(false), ...c, dk(CU, 0.94 + (i % 2) * 0.1)); if (i > 1) g.add(G(true), ...c, dk(CU, 0.6)); }
    const e = S[4][0]; g.add(new THREE.TorusGeometry(S[4][1], 0.012, 4, 14).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), D)), O[0] + D.x * e, O[1] + D.y * e, O[2] + D.z * e, GOLD); }
  { const g = f.sub(-0.38, 0.44, 0.05); for (const s of [-1, 1]) { g.tube([0.0, 0.33, s * 0.02], [-0.09, 0.05, s * 0.07], 0.012, C.darkwood, false, 4); g.tube([0.0, 0.33, s * 0.02], [0.09, 0.05, s * 0.07], 0.012, C.darkwood, false, 4); g.add(new THREE.TorusGeometry(0.06, 0.01, 4, 10), 0, 0.066, s * 0.1, 0x5a4030); for (let k = 0; k < 3; k++) g.add(new THREE.BoxGeometry(0.008, 0.12, 0.008), 0, 0.066, s * 0.1, 0x8a6a48, false, k * 1.05); } g.box(0.2, 0.02, 0.17, 0, 0.055, 0, C.darkwood); }
  // les acheteurs sur leurs gradins, plaqués en arrière, la main au chapeau ; la mouette s'en va avec la perruque
  for (let k = 0; k < 3; k++) f.shell('b', 0.18, 0.055 * (k + 1), 0.62, 0.42 + k * 0.17, 0, 0.44, dk(C.wood, 0.95 + (k % 2) * 0.1));
  const COAT = [0x5a3a4a, 0x3a5a7a, 0x4a6a4a, 0x8a5a34, 0x6a4a7a, 0x2f4a4a, 0x9a4a3a, 0x54545e];
  for (let k = 0; k < 8; k++) { const r = k < 2 ? 0 : k < 5 ? 1 : 2, i = r === 0 ? k + 0.5 : r === 1 ? k - 2 : k - 5, bald = k === 0; tilted(f, 0.415 + r * 0.17, 0.055 * (r + 1), 0.24 + i * 0.2, PI + (i - 1) * 0.16, 0.2, (g) => { const hat = bald ? undefined : (['top', 'cap', 'brim', 'top', 'brim', 'cap', 'top', 'top'] as const)[k]; folk(still(K), g, 0, 0, PI / 2, COAT[k], { bald, long: k === 4, skirt: k === 4 ? COAT[k] : undefined, hat, hatColor: k === 4 ? 0xe8a0b0 : [0x22222a, 0x5a4a34, 0xd8c08a][k % 3], L: bald ? [-0.07, 0.16, 0.05] : [-0.034, 0.192, 0.006], R: k % 3 === 1 ? [0.03, 0.192, 0.004] : [0.055, 0.09, 0.05] }); }); }
  { gull(f, 0.3, 0.62, 0.36, 0.9, true, 1.5); const g = at(f, 0.33, 0.545, 0.38, 0.9, 1.35); g.shell('', 0.046, 0.024, 0.046, 0, 0, 0, 0xf2ead8); for (const s of [-1, 1]) for (const y of [-0.012, -0.026]) g.add(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 5).rotateX(PI / 2), s * 0.025, y, 0, 0xf2ead8); g.tube([0, 0.02, 0], [0, 0.055, 0.0], 0.003, 0xf2a03a, false, 3); }
  // le lot en vente : un espadon sur sa charrette, le commis à l'ardoise, le chat qui se bouche les oreilles
  { const g = f.sub(-0.16, 0.78, 0.02); g.box(0.52, 0.02, 0.17, 0, 0.09, 0, C.wood); for (const s of [-1, 1]) for (const x of [-0.18, 0.18]) { g.add(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 9).rotateX(PI / 2), x, 0.042, s * 0.078, 0x5a4030); g.add(new THREE.CircleGeometry(0.016, 6).rotateY(s > 0 ? 0 : PI), x, 0.042, s * 0.0875, C.metal); } g.add(new THREE.PlaneGeometry(0.5, 0.155).rotateX(-PI / 2), 0, 0.1115, 0, ICE); bigFish(g, -0.05, 0.165, 0, PI / 2, 0.5, 0x3f6a94, 0xdfe6ea, { sword: true }); }
  { const g = folk(K, f, 0.22, 0.86, -0.5, 0x7a6a54, { apron: 0xe8e0cc, hat: 'cap', hatColor: 0x4a4a42, L: [-0.05, 0.13, 0.05], R: [0.05, 0.13, 0.05] }); g.add(new THREE.BoxGeometry(0.12, 0.085, 0.008), 0, 0.12, 0.062, C.darkwood); g.box(0.106, 0.071, 0.004, 0, 0.084, 0.066, 0x2a3a34); for (let k = 0; k < 3; k++) g.box(0.05 - k * 0.01, 0.006, 0.003, -0.015, 0.096 + k * 0.018, 0.069, WHITE); }
  { const g = f.sub(-0.12, 0.5, 0.7); cat(g, 0, 0, 0, 0, 0x3a3a42); for (const s of [-1, 1]) g.tube([s * 0.016, 0.03, 0.006], [s * 0.022, 0.082, 0.008], 0.006, 0x3a3a42, false, 4); }
  // le fumoir et sa haute cheminée, les paniers en pile, les réverbères
  { const g = f.sub(0.76, -0.52, -0.1); g.shell('b', 0.32, 0.24, 0.32, 0, 0, 0, dk(BR, 0.9)); g.gable(0.36, 0.11, 0.38, 0, 0.24, 0, 0x6a7280); g.plate(0.1, 0.15, 0.01, -0.07, 0, 0.161, 0x3a2a22); g.plate(0.07, 0.06, 0.008, -0.07, 0.02, 0.166, 0xff8a3a, true); g.wall(0.045, 0.06, 0.62, 8, 0.07, 0.24, -0.06, BR); g.cyl(0.06, 0.05, 0.035, 8, 0.07, 0.85, -0.06, dk(BR, 0.7)); K.smoke(g.X(0.07, -0.06), 0.9, g.Z(0.07, -0.06), 2); hung(g, [0.0, 0.2, 0.175], [0.15, 0.2, 0.175], 4, 1, 1); }
  { const g = folk(K, f, -0.86, 0.08, 0.6, 0x4a5a6a, { step: 0.03, legs: 0x3a3a40, L: [-0.05, 0.2, 0.0], R: [0.05, 0.2, 0.0] }); for (let k = 0; k < 4; k++) { g.wall(0.055, 0.044, 0.036, 8, 0, 0.19 + k * 0.034, 0, dk(0xc89a5c, 0.9 + (k % 2) * 0.16)); } for (let i = 0; i < 3; i++) fish(g, (i - 1) * 0.025, 0.332, 0, i, HUES[i + 1], 0.85, true); }
  for (const [x, z] of [[-0.93, 0.72], [0.93, -0.12]]) { f.cyl(0.009, 0.014, 0.4, 6, x, 0, z, IRONC); f.shell('b', 0.04, 0.055, 0.04, x, 0.4, z, LIT, true); f.cone(0.036, 0.03, 4, x, 0.455, z, IRONC); } fishCrate(f, 0.56, 0, 0.9, 0.2, C.wood, 1); fishCrate(f, 0.74, 0, 0.88, -0.1, C.wood, 3); fishCrate(f, 0.73, 0.05, 0.88, 0.1, C.wood, 5);
  gull(f, VX - 0.42, VY + VR * 0.8 + 0.07, VZ, 0.4); gull(f, VX + 0.5, VY + VR * 0.8 + 0.07, VZ, -0.5); gull(f, -0.62, 0, 0.84, 1.2); for (const [x, z] of [[0.95, 0.3], [-0.95, -0.2], [0.5, -0.9]]) tuft(f, x, z, Math.round(x * 10));
}

// ---------- Époque moderne : le saumon volant ----------

/** Le grand store : de l'arrière haut au lambrequin de devant, une bande de couleur sur deux */
const AW = 1.5, AX0 = -0.2; const AWN: [number, number][] = [[-0.86, 0.98], [-0.7, 0.93], [-0.5, 0.8], [-0.28, 0.67], [-0.04, 0.58], [0.2, 0.53]];
function awning(f: Lean, n: number, a: number, b: number, near: boolean) {
  const w = AW / n, P = near ? AWN : [AWN[0], AWN[2], AWN[5]];
  for (let k = 0; k < n; k++) {
    const x0 = AX0 - AW / 2 + k * w, x1 = x0 + w, c = k % 2 ? a : b, xs = (t: number, z: number) => AX0 + (t - AX0) * (1 + (z + 0.86) * 0.06);
    for (let i = 0; i + 1 < P.length; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1]; quad(f.p, f.w(xs(x0, z0), y0, z0), f.w(xs(x0, z1), y1, z1), f.w(xs(x1, z1), y1, z1), f.w(xs(x1, z0), y0, z0), c); if (near) quad(f.p, f.w(xs(x1, z0), y0 - 0.012, z0), f.w(xs(x1, z1), y1 - 0.012, z1), f.w(xs(x0, z1), y1 - 0.012, z1), f.w(xs(x0, z0), y0 - 0.012, z0), dk(c, 0.7)); }
    if (!near) continue;
    const [z, y] = P[P.length - 1], X0 = xs(x0, z), X1 = xs(x1, z), m = (X0 + X1) / 2; quad(f.p, f.w(X0, y - 0.05, z + 0.012), f.w(X1, y - 0.05, z + 0.012), f.w(X1, y, z), f.w(X0, y, z), dk(c, 0.96), false, true); quad(f.p, f.w(X0, y - 0.05, z + 0.012), f.w(m - 0.02, y - 0.085, z + 0.014), f.w(m + 0.02, y - 0.085, z + 0.014), f.w(X1, y - 0.05, z + 0.012), dk(c, 0.96), false, true);
  }
}
/** Le poisson de néon : le contour en tubes, une écaille, l'œil, la queue */
function neonFish(f: Lean, x: number, y: number, z: number, ry: number, k: number, c: number, c2: number, r = 0.012) {
  const g = at(f, x, y, z, ry, k), B: [number, number][] = [[0.5, 0.02], [0.36, 0.13], [0.12, 0.19], [-0.14, 0.15], [-0.34, 0.05], [-0.52, 0.17], [-0.46, 0], [-0.52, -0.17], [-0.34, -0.05], [-0.14, -0.15], [0.12, -0.17], [0.36, -0.1]];
  B.forEach(([a, b], i) => { const [u, w] = B[(i + 1) % B.length]; g.tube([a, b, 0], [u, w, 0], r / k, i > 3 && i < 8 ? c2 : c, 'neon', 4); }); g.tube([0.24, 0.13, 0], [0.2, 0, 0], r / k, c2, 'neon', 4); g.tube([0.2, 0, 0], [0.24, -0.11, 0], r / k, c2, 'neon', 4); g.ball(0.03, 0.34, 0.045, 0, 0xffffff, 'neon'); for (const a of [-0.02, -0.18]) g.tube([a, 0.05, 0], [a - 0.06, 0, 0], r / k, c2, 'neon', 4);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), B4 = [0x2f74b8, 0xd8483a, 0x2f9a8a][v], CRATE = 0x3a78c0, SAL = 0xf08a5a, W4 = 0xf4f4f0, FL = 0xc4c8ca;
  ground(f, 0, 0.02, 0.95, 0.9, FL, 33, -0.004, 26, 6); for (let k = 0; k < 5; k++) f.add(new THREE.PlaneGeometry(1.7, 0.006).rotateX(-PI / 2), 0, 0, -0.1 + k * 0.2, dk(FL, 0.86)); for (let k = 0; k < 8; k++) f.add(new THREE.PlaneGeometry(0.006, 0.84).rotateX(-PI / 2), -0.77 + k * 0.22, 0.0005, 0.3, dk(FL, 0.86));
  // la chambre froide au fond, les poteaux blancs, le grand store rayé et son lambrequin
  f.shell('b', 1.42, 0.62, 0.28, AX0, 0, -0.76, W4); f.shell('b', 1.42, 0.05, 0.284, AX0, 0.5, -0.76, B4); f.shell('b', 0.24, 0.46, 0.3, 0.68, 0, -0.75, W4); for (const [x, y] of [[0.68, 0.46], [-0.6, 0.62]]) { f.shell('b', 0.15, 0.08, 0.13, x, y, -0.8, 0xd0d4d8); f.cyl(0.045, 0.045, 0.012, 8, x, y + 0.08, -0.8, DARK); }
  f.plate(0.18, 0.3, 0.012, 0.68, 0.02, -0.6, STEEL); f.plate(0.015, 0.09, 0.02, 0.62, 0.13, -0.594, DARK); f.plate(0.1, 0.05, 0.01, 0.68, 0.36, -0.6, 0x7ae0ff, 'neon'); awning(f, 12, B4, W4, true);
  for (const x of [-0.94, -0.46, 0.06, 0.54]) { f.cyl(0.014, 0.018, x === -0.94 || x === 0.54 ? 0.53 : 0.53, 6, x, 0, 0.16, W4); f.cyl(0.03, 0.034, 0.02, 6, x, 0, 0.16, STEEL); } for (const s of [-1, 1]) { const x = AX0 + s * 0.765; f.tube([x, 0.95, -0.84], [x, 0.53, 0.16], 0.012, W4, false, 4); }
  neonFish(f, -0.26, 1.13, -0.62, -0.12, 0.72, 0x5ae0ff, 0xff7ab8); for (const x of [-0.42, -0.08]) f.tube([x, 0.86, -0.62], [x, 1.02, -0.62], 0.009, STEEL, false, 4);
  // les étals en gradins sur la glace, leurs prix, les lampes sous le store
  for (let k = 0; k < 3; k++) { const x = -0.68 + k * 0.44, g = f.sub(x, 0.05); g.shell('tb', 0.4, 0.13, 0.26, 0, 0, 0, W4); g.shell('tb', 0.404, 0.03, 0.264, 0, 0.09, 0, B4); g.add(new THREE.BoxGeometry(0.4, 0.014, 0.28), 0, 0.155, 0, ICE, 'neon', 0, 0.24); g.plate(0.36, 0.014, 0.006, 0, 0.02, 0.131, LIT, true); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) fish(g, -0.16 + i * 0.064, 0.187 - r * 0.031, -0.065 + r * 0.125, i % 2 ? 0.25 : -0.15, k === 1 ? (r ? SAL : 0xe8704a) : HUES[(i * (r + 1) + k) % 6], 1.15, true); for (const i of [-1, 1]) { g.box(0.05, 0.034, 0.003, i * 0.11, 0.165, 0.118, 0xfff0a0); g.box(0.03, 0.006, 0.003, i * 0.11, 0.178, 0.1205, 0xd8402e); } f.shell('t', 0.09, 0.02, 0.05, x, 0.5, 0.02, LIT, true); f.tube([x, 0.52, 0.02], [x, 0.55, 0.02], 0.003, DARK, false, 3); }
  bigFish(f, 0.2, 0.225, 0.07, -PI / 2, 0.36, 0x3f5f86, 0xdfe6ea);
  for (const [x, c, s] of [[-0.68, 0x3a5a8a, 1], [-0.24, 0x4a7a5a, -1]] as const) folk(K, f, x, -0.16, 0, c, { apron: WHITE, hat: 'cap', hatColor: W4, L: [-0.05, 0.17, 0.06], R: [0.05, 0.17, 0.06], work: { s, amp: 0.4, freq: 1.5 } });
  f.tube([-0.94, 0.45, 0.178], [0.54, 0.45, 0.178], 0.003, DARK, false, 3); for (let k = 0; k < 9; k++) f.ball(0.015, -0.9 + k * 0.176, 0.436, 0.18, LIT, true);
  // le camion, celui qui lance, le saumon en vol, celui qui attrape
  { const g = f.sub(0.68, 0.4, PI / 2 + 0.06), T = W4; g.shell('b', 0.36, 0.25, 0.24, 0.07, 0.07, 0, T); g.shell('tb', 0.364, 0.05, 0.244, 0.07, 0.1, 0, B4); g.shell('b', 0.15, 0.17, 0.22, -0.19, 0.06, 0, B4); g.shell('tb', 0.154, 0.06, 0.2, -0.193, 0.14, 0, 0x9ad0e8); g.shell('tb', 0.12, 0.06, 0.224, -0.185, 0.14, 0, 0x9ad0e8); g.shell('b', 0.1, 0.06, 0.16, -0.12, 0.25, 0, STEEL); g.shell('b', 0.54, 0.04, 0.2, -0.01, 0.03, 0, DARK);
    for (const s of [-1, 1]) { for (const x of [-0.18, 0.14]) { g.add(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 9).rotateX(PI / 2), x, 0.046, s * 0.105, 0x26262a); g.add(new THREE.CircleGeometry(0.022, 7).rotateY(s > 0 ? 0 : PI), x, 0.046, s * 0.1215, STEEL); } g.box(0.008, 0.026, 0.034, -0.269, 0.09, s * 0.07, 0xfff4d0, true); const q = at(g, 0.07, 0.215, s * 0.123, s > 0 ? PI / 2 : -PI / 2); bigFish(q, 0, 0, 0, 0, 0.2, SAL, SAL, { fat: 0.6 }); }
    g.plate(0.004, 0.2, 0.2, 0, 0, 0, DARK); g.shell('l', 0.01, 0.2, 0.2, 0.248, 0.09, 0, 0x3a4a5a); g.add(new THREE.BoxGeometry(0.012, 0.24, 0.12), 0.262, 0.195, 0.17, T, false, 0, 0, -0.3); }
  const tx = 0.46, cx4 = -0.06, zz = 0.64;
  { const g = folk(K, f, tx, zz, -PI / 2, 0xf28a3c, { apron: WHITE, legs: 0x3a5a8a, hat: 'cap', hatColor: W4, step: 0.03, L: [-0.03, 0.225, 0.045], R: [0.03, 0.225, 0.045] }); g.shell('b', 0.055, 0.03, 0.04, 0, 0, 0, 0xf2d03a); }
  folk(K, f, cx4 - 0.16, zz, PI / 2, 0x3a78c0, { apron: WHITE, legs: 0x4a4a52, hat: 'cap', hatColor: W4, step: 0.03, L: [-0.05, 0.22, 0.05], R: [0.05, 0.22, 0.05] });
  { const px = (tx + cx4 - 0.16) / 2, py = 0.4, R = 0.35, piv = f.w(px, py, zz), g = K.swing ? f.on(K.swing(piv, [0, 0, 1], 1.55, 0.3), piv) : f; bigFish(g, px, py + R, zz, -PI / 2, 0.4, SAL, 0xfff0e4); }
  // dessous, les clients se baissent, une dame filme, le chat suit le vol des yeux
  for (const [x, z, r, c, k] of [[0.04, 0.54, 0.4, 0xb05a8a, 0.74], [0.18, 0.68, -0.7, 0x5a8a5a, 0.72]] as const) { const g = folk(K, at(f, x, 0, z, 0, k), 0, 0, r, c, { hair: k > 0.73 ? 0xd8a050 : 0x3a2a22, long: k > 0.73, L: [-0.03, 0.19, 0.014], R: [0.03, 0.19, 0.014] }); void g; }
  { const g = folk(K, f, 0.06, 0.9, PI + 0.1, 0xe8c04a, { long: true, legs: 0x3a4a7a, hair: 0x8a4a2a, L: [-0.014, 0.165, 0.07], R: [0.014, 0.165, 0.07] }); g.box(0.05, 0.028, 0.006, 0, 0.158, 0.08, DARK); g.box(0.042, 0.021, 0.003, 0, 0.161, 0.0755, 0x9adcff, 'neon'); g.shell('b', 0.05, 0.05, 0.02, 0.05, 0.045, 0, 0x8a3a5a); }
  { const g = folk(K, f, -0.42, 0.42, PI - 0.3, 0x6a7a9a, { legs: 0x3a3a44, hair: 0xe0dcd0, bald: true, L: [-0.05, 0.11, 0.05], R: [0.06, 0.09, 0.0] }); g.shell('t', 0.07, 0.07, 0.045, 0.062, 0.01, 0, 0xd8c49a); fish(g, 0.062, 0.09, 0, 0.3, HUES[1], 0.9); } cat(f, 0.3, 0, 0.88, -0.5, 0xe0913a, false, 1.15);
  { const g = folk(K, f, -0.76, 0.44, 2.7, 0xa8483a, { skirt: 0x8a3a32, hair: 0xd8d4c8, long: true, R: [0.05, 0.16, 0.06], L: [-0.05, 0.1, 0.02] }); g.wall(0.034, 0.026, 0.03, 7, -0.06, 0.055, 0.02, 0xc89a5c); }
  // les caisses bleues en piles, le diable, les bidons, les mouettes au premier rang
  for (const [x, z, n, r] of [[-0.72, 0.78, 3, 0.1], [-0.54, 0.8, 2, -0.12], [-0.38, 0.84, 1, 0.2]]) for (let k = 0; k < n; k++) { if (k === n - 1) fishCrate(f, x, k * 0.052, z, r + k * 0.06, CRATE, k + n); else f.shell('tb', 0.15, 0.05, 0.1, x, k * 0.052, z, dk(CRATE, 0.94), false, 0, r + k * 0.06); }
  for (const [x, z] of [[0.92, -0.16], [0.88, -0.3]]) { f.cyl(0.035, 0.04, 0.09, 7, x, 0, z, 0xe8c04a); } gull(f, AX0 + 0.62, 0.86, -0.6, 0.2); for (const x of [-0.72, -0.6, -0.44]) gull(f, x, 0.545, 0.12, x * 0.4 + 0.4); gull(f, 0.72, 0.335, 0.34, -1.2); gull(f, -0.9, 0, 0.66, 1.1); flagpole(f, -0.94, 0.5, 0.5, W4); for (const [x, z] of [[0.95, 0.1], [-0.96, 0.3], [0.9, -0.92]]) tuft(f, x, z, Math.round(x * 10));
}

// ---------- Âge futuriste : le bocal ----------

const BX = -0.1, BZ = -0.2, BY = 0.72, BR = 0.5;
/** Le bocal : on n'en dessine que le dedans, la moitié du fond ; le ciel de l'eau en dégradé, le col ouvert */
function bowl(f: Lean, seg: number, rows: number) {
  const t0 = 0.72, t1 = 2.62; const W = [0xd8f4fa, 0xb4e8f4, 0x90d8ee, 0x70c6e4, 0x58b2da, 0x469ccc];
  for (let j = 0; j < rows; j++) { const a = t0 + ((t1 - t0) * j) / rows, b = t0 + ((t1 - t0) * (j + 1)) / rows, ra = Math.sin(a) * BR, rb = Math.sin(b) * BR, ya = BY + Math.cos(a) * BR, yb = BY + Math.cos(b) * BR, c = W[Math.min(5, Math.round((j / (rows - 1)) * 5))]; for (let i = 0; i < seg; i++) { const u = (i / seg) * PI * 2, w = ((i + 1) / seg) * PI * 2, P = (r: number, y: number, m: number): V3 => f.w(BX + Math.sin(m) * r, y, BZ + Math.cos(m) * r); quad(f.p, P(ra, ya, u), P(ra, ya, w), P(rb, yb, w), P(rb, yb, u), c, 'neon'); } }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), N5 = [0x4fe0ff, 0xff9a5a, 0x8affa0][v], KOI = [0xff8a2a, 0xf25a4a, 0xffc23a][v], SH = 0xf8fafc, JO = 0x5a6674, b = f.sub(BX, BZ), rim = BR * Math.sin(0.72), ry = BY + Math.cos(0.72) * BR;
  ground(f, 0, 0, 0.95, 0.93, 0xd4dae0, 43, -0.004, 24, 3); for (const r of [0.86, 0.9]) f.add(new THREE.RingGeometry(r, r + 0.012, 28, 1, 0.2, 5.4).rotateX(-PI / 2), BX + 0.08, 0.002, BZ + 0.16, N5, 'neon');
  // le comptoir rond, son tapis qui tourne avec les assiettes, le socle lumineux
  f.wall(0.62, 0.66, 0.17, 20, BX, 0, BZ, SH); f.wall(0.646, 0.65, 0.014, 20, BX, 0.045, BZ, N5, 'neon'); f.add(new THREE.RingGeometry(0.4, 0.66, 20).rotateX(-PI / 2), BX, 0.17, BZ, 0xe4e9ee); f.add(new THREE.CircleGeometry(0.37, 18).rotateX(-PI / 2), BX, 0.24, BZ, dk(JO, 0.8)); f.add(new THREE.RingGeometry(0.5, 0.6, 20).rotateX(-PI / 2), BX, 0.173, BZ, 0x3a4654); f.wall(0.36, 0.44, 0.07, 18, BX, 0.17, BZ, JO); f.wall(0.415, 0.42, 0.012, 18, BX, 0.19, BZ, N5, 'neon');
  { const piv = f.w(BX, 0.17, BZ), g = f.on(K.turn(piv, [0, 1, 0], 0.035), piv); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2, [x, z] = place(a, 0.55), q = at(g, BX + x, 0.175, BZ + z, a); q.cup(0.038, 0.026, 0.01, 6, 0, 0, 0, [SH, N5, 0xffd24a][k % 3]); if (k % 3 === 0) { q.shell('b', 0.024, 0.016, 0.036, 0, 0.01, 0, WHITE); q.shell('b', 0.027, 0.009, 0.042, 0, 0.026, 0, 0xf2784a); } else if (k % 3 === 1) for (const s of [-1, 1]) { q.wall(0.013, 0.013, 0.018, 5, s * 0.014, 0.01, 0, 0x2a3a34); q.add(new THREE.CircleGeometry(0.013, 5).rotateX(-PI / 2), s * 0.014, 0.028, 0, 0xfff4e8); } else fish(q, 0, 0.018, 0, 0.6, HUES[k % 6], 0.8, true); } }
  // le bocal, son col, le sable et la petite halle de chaume au fond, les algues, les bulles
  bowl(f, 20, 7); f.add(new THREE.TorusGeometry(rim, 0.022, 5, 22).rotateX(PI / 2), BX, ry, BZ, 0xe4f6fa); f.add(new THREE.TorusGeometry(BR * 0.93, 0.006, 3, 22).rotateX(PI / 2), BX, BY + 0.18, BZ, 0xe8fbff, 'neon');
  // le reflet de la vitre : deux éclats blancs courbes, sur la sphère
  for (const [m0, w, t0, t1] of [[0.06, 0.05, 0.86, 1.62], [0.19, 0.022, 0.98, 1.4]]) for (let k = 0; k < 5; k++) { const R1 = BR * 1.004, V = (m: number, t: number): V3 => f.w(BX + Math.sin(m) * Math.sin(t) * R1, BY + Math.cos(t) * R1, BZ + Math.cos(m) * Math.sin(t) * R1), ta = t0 + ((t1 - t0) * k) / 5, tb = t0 + ((t1 - t0) * (k + 1)) / 5, wa = w * Math.sin((k / 5) * PI), wb = w * Math.sin(((k + 1) / 5) * PI); quad(f.p, V(m0 - wb, tb), V(m0 + wb, tb), V(m0 + wa, ta), V(m0 - wa, ta), 0xe6fafe, 'neon'); }
  const FLOOR = BY - BR * 0.82; f.cyl(0.29, 0.25, 0.03, 14, BX, FLOOR - 0.02, BZ, 0xe8d49a); { const g = at(b, -0.12, FLOOR + 0.01, -0.02, 0.3, 0.2); for (let k = 0; k < 6; k++) { const [x, z] = place((k * PI) / 3, 0.4); g.box(0.06, 0.4, 0.06, x, 0, z, C.darkwood); } g.wall(0.3, 0.6, 0.34, 9, 0, 0.36, 0, 0xdcb45c); g.wall(0.14, 0.14, 0.12, 7, 0, 0.68, 0, 0x4a3628); g.cup(0, 0.26, 0.26, 9, 0, 0.78, 0, 0xd0a850); }
  for (const [x, z, h] of [[0.16, 0.06, 0.34], [0.2, -0.04, 0.24], [-0.2, 0.1, 0.26], [0.08, -0.18, 0.4], [-0.02, 0.2, 0.16]]) for (const s of [-1, 1]) { b.add(new THREE.ConeGeometry(0.018, h, 3), x + s * 0.016, FLOOR + h / 2, z, s > 0 ? 0x3aa06a : 0x5ac07a, false, s * 0.13); }
  for (let k = 0; k < 8; k++) b.ball(0.012 + (k % 3) * 0.005, 0.02 + Math.sin(k * 2) * 0.025, FLOOR + 0.3 + k * 0.075, -0.1 + Math.cos(k * 1.7) * 0.025, 0xeafcff, 'neon');
  { const piv = f.w(BX, BY, BZ), g = f.on(K.turn(piv, [0, 1, 0], 0.05), piv).sub(BX, BZ); for (const [a, r, y, L, c, d] of [[0.35, 0.28, 0.08, 0.4, KOI, WHITE], [2.5, 0.29, 0.0, 0.3, WHITE, KOI], [4.5, 0.27, 0.15, 0.26, 0xffd84a, WHITE]] as const) { const [x, z] = place(a, r); bigFish(g, x, BY + y, z, a + PI / 2, L, c, d, { fat: 1.25, glow: 'neon' }); } for (let k = 0; k < 6; k++) { const [x, z] = place(1.7 + (k % 4) * 0.17 + Math.floor(k / 4) * 0.08, 0.3 + (k % 2) * 0.05); fish(g, x, BY + 0.02 + Math.floor(k / 4) * 0.05 - (k % 2) * 0.03, z, 1.7 + (k % 4) * 0.17 + PI / 2, 0xffe07a, 1); } }
  // le bras du robot et son épuisette, le chat au bord, un masque sur le nez
  const E1: V3 = [0.6, 0.62, -0.42], E2: V3 = [0.42, 1.36, -0.3], E3: V3 = [0.06, 1.42, -0.2]; b.cyl(0.075, 0.1, 0.09, 9, 0.62, 0, -0.44, JO); b.ball(0.055, 0.62, 0.1, -0.44, N5, 'neon'); for (const [a, c, r] of [[[0.62, 0.1, -0.44], E1, 0.034], [E1, E2, 0.03], [E2, E3, 0.024]] as [V3, V3, number][]) { b.tube(a, c, r, SH, false, 7); b.ball(r * 1.5, ...c, JO, false, 1, 1, 1, 1); }
  { const w = b.w(...E3), g = b.on(K.sway(w, [1, 0, 0.4], 0.09, 0.5), w), [x, y, z] = E3; g.tube([x, y, z], [x - 0.02, y - 0.22, z + 0.05], 0.009, JO, false, 5); g.add(new THREE.TorusGeometry(0.07, 0.008, 3, 9).rotateX(PI / 2), x - 0.025, y - 0.24, z + 0.06, N5, 'neon'); g.wall(0.069, 0.02, 0.09, 8, x - 0.025, y - 0.33, z + 0.06, 0xd8f0f4); fish(g, x - 0.025, y - 0.235, z + 0.06, 0.8, KOI, 1.1); }
  { const a = 1.75, [x, z] = place(a, rim), g = at(b, x, ry + 0.012, z, a + PI, 1.5); cat(g, 0, 0, 0, 0, 0xe0913a); g.box(0.034, 0.016, 0.006, 0, 0.062, 0.025, N5, 'neon'); g.shell('tb', 0.04, 0.007, 0.034, 0, 0.066, 0.008, DARK); }
  // les clients au comptoir, leurs tabourets, les baguettes ; une petite nez à nez avec le poisson
  const CO = [0xb05ac8, 0x3a7ac8, 0xf2a03a, 0x4aa06a, 0xd8485a]; [0.12, 0.62, 1.35, -0.42, -1.1].forEach((a, i) => { const [x, z] = place(a, 0.775); b.cyl(0.034, 0.034, 0.012, 8, x, 0.085, z, N5); b.wall(0.007, 0.007, 0.085, 4, x, 0, z, JO); const g = folk(K, b, x, z, a + PI, CO[i], { sit: true, y: 0.097, long: i % 2 === 1, legs: 0x3a4456, L: [-0.045, 0.19, 0.055], R: [0.04, 0.2, 0.07], work: { s: 1, amp: 0.3, freq: 1 + i * 0.13, phase: i } }); g.tube([0.04, 0.2, 0.07], [0.02, 0.215, 0.125], 0.0025, 0xe8c890, false, 3); });
  { const [x, z] = place(0.36, 0.54), q = at(b, x, 0.176, z, 0.36 + PI, 0.7); folk(K, q, 0, 0, 0, 0xf27aa8, { long: true, hair: 0x8a4a2a, legs: 0xf2f0ec, L: [-0.045, 0.16, 0.055], R: [0.045, 0.16, 0.055] }); }
  // le chef robot tranche, les deux cuves de l'aquaculture, le drone livreur, les stores rayés du vieux marché
  { const g = f.sub(0.68, 0.36, 0.55); g.shell('tb', 0.36, 0.14, 0.16, 0, 0, 0, SH); g.shell('tb', 0.364, 0.012, 0.164, 0, 0.1, 0, N5, 'neon'); g.box(0.4, 0.016, 0.2, 0, 0.14, 0, 0xe4e9ee); g.add(new THREE.PlaneGeometry(0.2, 0.15).rotateX(-PI / 2), 0.08, 0.158, 0, ICE); for (let i = 0; i < 3; i++) fish(g, 0.03 + i * 0.06, 0.166, 0, 0.2, HUES[i + 1], 1.2, true); const r = bot(g, -0.1, 0.05, -0.15, 0, SH, N5, { L: [-0.05, 0.12, 0.09], R: [0.05, 0.15, 0.09] }); r.cyl(0.032, 0.026, 0.045, 8, 0, 0.145, 0, WHITE); r.box(0.006, 0.024, 0.05, 0.05, 0.13, 0.1, STEEL);
    for (const s of [-1, 1]) g.wall(0.007, 0.007, 0.5, 4, s * 0.19, 0, 0.09, SH); for (let k = 0; k < 6; k++) { const x0 = -0.21 + k * 0.07; quad(p, g.w(x0, 0.58, -0.1), g.w(x0, 0.48, 0.15), g.w(x0 + 0.07, 0.48, 0.15), g.w(x0 + 0.07, 0.58, -0.1), k % 2 ? N5 : WHITE, false, true); quad(p, g.w(x0, 0.44, 0.153), g.w(x0 + 0.07, 0.44, 0.153), g.w(x0 + 0.07, 0.48, 0.15), g.w(x0, 0.48, 0.15), k % 2 ? dk(N5, 0.9) : 0xe8e8e4, false, true); } for (const s of [-1, 1]) g.wall(0.007, 0.007, 0.57, 4, s * 0.19, 0, -0.09, SH); }
  for (const [x, z, h] of [[-0.84, -0.7, 0.42], [-0.86, -0.42, 0.32]]) { f.cup(0.1, 0.1, 0.05, 12, x, 0, z, JO); f.wall(0.09, 0.09, h, 12, x, 0.05, z, 0x5ac0dc, 'neon'); f.cyl(0.1, 0.1, 0.04, 12, x, h + 0.05, z, SH); for (let k = 0; k < 3; k++) { const g = at(f, x + 0.094 * Math.sin(0.6 + k * 0.4), 0.12 + k * 0.08, z + 0.094 * Math.cos(0.6 + k * 0.4), 0.6 + k * 0.4 + PI / 2); fish(g, 0, 0, 0, 0, KOI, 0.9); } } f.tube([-0.84, 0.03, -0.7], [-0.6, 0.03, -0.4], 0.018, SH, false, 5);
  { const g = at(f, -0.66, 0.92, 0.5, 0.7); g.shell('', 0.09, 0.03, 0.09, 0, 0.05, 0, SH); for (const s of [-1, 1]) for (const t of [-1, 1]) { g.tube([s * 0.03, 0.066, t * 0.03], [s * 0.085, 0.075, t * 0.085], 0.005, JO, false, 3); g.add(new THREE.TorusGeometry(0.034, 0.005, 3, 9).rotateX(PI / 2), s * 0.085, 0.082, t * 0.085, N5, 'neon'); } g.tube([0, 0.05, 0], [0, 0.0, 0], 0.003, JO, false, 3); g.ball(0.045, 0, -0.04, 0, 0x9fe4f4, 'neon', 1, 1.1, 1, 1); fish(g, 0, -0.04, 0.046, 1.2, KOI, 0.8); }
  gull(f, BX - 0.16, ry + 0.02, BZ + rim * 0.86, 2.6); gull(f, -0.7, 0, 0.72, 0.9); { const g = folk(K, f, -0.5, 0.78, 2.6, 0x5a7ab8, { legs: 0x2a3444, hair: 0xe8e4dc, R: [0.05, 0.21, 0.04], L: [-0.055, 0.09, 0.02] }); g.ball(0.034, -0.062, 0.05, 0.03, 0x9fe4f4, 'neon'); } flagpole(f, -0.9, 0.42, 0.5, SH);
}

// ---------- De loin ----------

function far(q: Parts, age: number, v: number) {
  const f = new Lean(q); const crowd = (P: [number, number, number][], c: number[]) => P.forEach(([x, z, h], i) => { f.shell('b', 0.07, h, 0.06, x, 0, z, c[i % c.length]); });
  if (age === 2) {
    const TH = [0xdcb45c, 0xc8a468, 0xd0b27a][v]; ground(f, HX, HZ, 0.78, 0.74, 0xb8a888, 3, -0.004, 10, 2.2); for (let k = 0; k < 8; k++) { const [x, z] = place((k * PI) / 4 + PI / 8, 0.5); f.shell('tb', 0.045, 0.5, 0.045, HX + x, 0, HZ + z, C.darkwood); } f.wall(0.46, 0.46, 0.15, 8, HX, 0, HZ, C.wood); f.wall(0.12, 0.17, 0.5, 5, HX, 0, HZ, 0xff9a4a, true);
    f.wall(0.48, 0.71, 0.235, 12, HX, 0.45, HZ, dk(TH, 0.94)); f.wall(0.26, 0.49, 0.23, 12, HX, 0.68, HZ, dk(TH, 1.02)); f.cyl(0.27, 0.27, 0.01, 8, HX, 0.89, HZ, C.darkwood); f.wall(0.2, 0.2, 0.12, 8, HX, 0.9, HZ, 0xb06a34, true); f.cup(0, 0.32, 0.3, 10, HX, 0.99, HZ, TH); f.box(0.28, 0.08, 0.03, HX, 1.27, HZ, GOLD, false, 0, 0.6);
    crowd([[0.17, 0.4, 0.2], [0.31, 0.5, 0.19], [0.38, 0.65, 0.18], [0.27, 0.78, 0.16], [0.11, 0.8, 0.14], [-0.03, 0.8, 0.13], [-0.15, 0.8, 0.11]], [0x7a5236, 0x6a4830]); f.shell('b', 0.38, 0.09, 0.16, -0.72, 0, 0.58, [0x3f6a8a, 0x8a3a2e, 0x5a7a4a][v], false, 0, 1.25); f.shell('b', 0.3, 0.14, 0.2, 0.74, 0, 0.12, C.wood, false, 0, -0.35);
  } else if (age === 3) {
    const BRK = [0xb0604a, 0xa87858, 0x98584e][v], I3 = [0x2f6a5a, 0x34567a, 0x7a3440][v], h = f.sub(VX, VZ); ground(f, 0, 0.12, 0.92, 0.72, 0xb4a894, 23, -0.004, 10, 4); h.shell('b', VW, VY, 0.6, 0, 0, 0, 0x5a4a40); for (let k = 0; k < 6; k++) h.shell('tb', 0.08, VY, 0.06, -VW / 2 + 0.035 + (k * (VW - 0.07)) / 5, 0, 0.32, BRK); for (const s of [-1, 1]) h.shell('tb', 0.03, VY, 0.68, s * (VW / 2 - 0.01), 0, 0, BRK);
    vault(h, VW + 0.03, VR, VY, 9, 1, 0xa9b2ba, I3, 0.82, false); for (const s of [-1, 1]) h.add(new THREE.CircleGeometry(VR, 7, 0, PI).scale(1, 0.82, 1).rotateY((s * PI) / 2), s * (VW / 2), VY, 0, 0xffe6b0, true); h.shell('b', VW, 0.07, 0.12, 0, VY + VR * 0.8, 0, I3); h.shell('b', VW + 0.03, 0.03, 0.72, 0, VY - 0.02, 0, I3); vault(h.sub(0, 0.2, PI / 2), 0.34, 0.27, VY + 0.02, 7, 1, 0xa9b2ba, I3, 1.15, false); h.add(new THREE.CircleGeometry(0.27, 8, 0, PI).scale(1, 1.15, 1), 0, VY + 0.02, 0.37, BRK); h.add(new THREE.CircleGeometry(0.09, 8), 0, VY + 0.17, 0.378, 0xfff2d0, true);
    f.shell('b', 0.17, 0.22, 0.17, -0.76, 0, 0.42, C.darkwood); f.shell('b', 0.07, 0.2, 0.07, -0.76, 0.2, 0.42, 0x3a3a48); f.add(new THREE.CylinderGeometry(0.185, 0.02, 0.58, 9, 1, true).rotateZ(-PI / 2), -0.39, 0.34, 0.44, 0xd88a4a, false, -0.1); f.add(new THREE.CircleGeometry(0.17, 9).rotateY(PI / 2), -0.12, 0.33, 0.44, 0x8a5230); f.shell('b', 0.2, 0.2, 0.1, -0.38, 0, 0.44, C.darkwood);
    for (let k = 0; k < 3; k++) { f.shell('b', 0.18, 0.055 * (k + 1), 0.62, 0.42 + k * 0.17, 0, 0.44, C.wood); for (let i = 0; i < 3; i++) if (k || i < 2) f.shell('b', 0.06, 0.2, 0.07, 0.42 + k * 0.17, 0.055 * (k + 1), 0.24 + i * 0.2, [0x5a3a4a, 0x3a5a7a, 0x4a6a4a][(k + i) % 3]); } f.shell('b', 0.5, 0.17, 0.12, -0.16, 0.04, 0.78, 0x5a82a4); { const g = f.sub(0.76, -0.52, -0.1); g.shell('b', 0.32, 0.24, 0.32, 0, 0, 0, dk(BRK, 0.9)); g.gable(0.36, 0.11, 0.38, 0, 0.24, 0, 0x6a7280); g.wall(0.05, 0.06, 0.64, 6, 0.07, 0.24, -0.06, BRK); }
  } else if (age === 4) {
    const B4 = [0x2f74b8, 0xd8483a, 0x2f9a8a][v]; ground(f, 0, 0.02, 0.95, 0.9, 0xc4c8ca, 33, -0.004, 10, 6); f.shell('b', 1.42, 0.62, 0.28, AX0, 0, -0.76, 0xf4f4f0); f.shell('b', 0.24, 0.46, 0.3, 0.68, 0, -0.75, 0xf4f4f0); awning(f, 12, B4, 0xf4f4f0, false); f.shell('b', 1.3, 0.16, 0.26, AX0 - 0.04, 0, 0.05, 0xd8e6ea); for (const x of [-0.94, 0.54]) f.shell('tb', 0.03, 0.53, 0.03, x, 0, 0.16, 0xf4f4f0);
    neonFish(f, -0.26, 1.13, -0.62, -0.12, 0.72, 0x5ae0ff, 0xff7ab8, 0.016); { const g = f.sub(0.68, 0.4, PI / 2 + 0.06); g.shell('b', 0.36, 0.28, 0.24, 0.07, 0.04, 0, 0xf4f4f0); g.shell('b', 0.15, 0.2, 0.22, -0.19, 0.03, 0, B4); } crowd([[0.46, 0.42, 0.18], [-0.22, 0.42, 0.18], [0.08, 0.36, 0.13], [0.12, 0.8, 0.18], [-0.36, 0.5, 0.18]], [0xf28a3c, 0x3a78c0, 0xb05a8a, 0xe8c04a, 0x6a7a9a]); f.shell('b', 0.34, 0.12, 0.12, -0.62, 0, 0.8, 0x3a78c0);
  } else {
    const N5 = [0x4fe0ff, 0xff9a5a, 0x8affa0][v], b = f.sub(BX, BZ); ground(f, 0, 0, 0.95, 0.93, 0xd4dae0, 43, -0.004, 10, 3); f.wall(0.62, 0.66, 0.17, 12, BX, 0, BZ, 0xf8fafc); f.add(new THREE.RingGeometry(0.36, 0.63, 12).rotateX(-PI / 2), BX, 0.17, BZ, 0xb8c0c8); f.wall(0.4, 0.44, 0.07, 12, BX, 0.17, BZ, N5, 'neon'); f.add(new THREE.CircleGeometry(0.4, 12).rotateX(-PI / 2), BX, 0.24, BZ, 0x48525e); f.cyl(0.29, 0.25, 0.03, 10, BX, BY - BR * 0.82 - 0.02, BZ, 0xe8d49a); bowl(f, 12, 4); f.add(new THREE.TorusGeometry(BR * Math.sin(0.72), 0.026, 3, 12).rotateX(PI / 2), BX, BY + Math.cos(0.72) * BR, BZ, 0xe4f6fa);
    b.tube([0.62, 0, -0.44], [0.6, 0.62, -0.42], 0.045, 0xf8fafc, false, 4); b.tube([0.6, 0.62, -0.42], [0.42, 1.36, -0.3], 0.04, 0xf8fafc, false, 4); b.tube([0.42, 1.36, -0.3], [0.06, 1.42, -0.2], 0.034, 0xf8fafc, false, 4); { const g = f.sub(0.68, 0.36, 0.55); g.shell('b', 0.38, 0.16, 0.2, 0, 0, 0, 0xf8fafc); for (let k = 0; k < 6; k++) { const x0 = -0.21 + k * 0.07; quad(q, g.w(x0, 0.5, -0.1), g.w(x0, 0.38, 0.15), g.w(x0 + 0.07, 0.38, 0.15), g.w(x0 + 0.07, 0.5, -0.1), k % 2 ? N5 : WHITE, false, true); } }
    for (const [x, z, h] of [[-0.84, -0.7, 0.42], [-0.86, -0.42, 0.32]]) { f.wall(0.095, 0.095, h, 7, x, 0.03, z, 0x5ac0dc, 'neon'); f.cup(0.1, 0.1, 0.05, 7, x, h + 0.03, z, 0xf8fafc); } [0.12, 0.62, 1.35, -0.42, -1.1].forEach((a, i) => { const [x, z] = place(a, 0.775); b.shell('b', 0.07, 0.24, 0.06, x, 0, z, [0xb05ac8, 0x3a7ac8, 0xf2a03a, 0x4aa06a, 0xd8485a][i], false, 0, a); });
  }
}

export function fishmarketModel(p: Parts, age: number, K: ModelKit, v: number) {
  v %= 3; [age2, age3, age4, age5][Math.min(5, Math.max(2, age)) - 2](p, K, v);
  if (K.far) far(K.far(), Math.min(5, Math.max(2, age)), v);
}
