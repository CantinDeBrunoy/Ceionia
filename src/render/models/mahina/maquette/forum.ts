import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H, dog } from '../../../maquette';
import { folk } from '../../../barber';
import { sector } from '../../../senate';
import { discWater } from '../../../buildingWater';
import { TEAM_BANNER } from '../../../teamPaint';
import { P0, P1, P2, P3, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, clawSail, cocoLamp, cocotier, facet, fern, gourd, hen, nuts, palmRoof, pig, posts, smokeAt, soil, soup, stone, tapaBand, tinRoof, torch, up } from '../pieces';
import { colors, disc, gasLamp, kid, nut, rope, still } from './frontForge';
import { Leaves } from './farm';
import { gableRoof, stakes } from './fire';
import { greatTree } from './temple';

/**
 * Le marché des Mahina (3 × 3) façon maquette (lot 12d, 24 déc. 2026, et 13g, 25 déc. 2026, pour l'âge 2), de -1,5 à 1,5.
 * - Âge 1, le marché sur l'eau : les étals sont des pirogues, chacune sous sa voile, son enseigne peinte dessus. On saute de
 *   l'une à l'autre, on rentre à la nage le panier sur la tête, et le marchand trop chargé coule sans lâcher ses prix.
 * - Âge 2, la queue qui se mord la queue : on attend tout autour de la halle, si longtemps que le premier s'est retrouvé
 *   derrière le dernier. Plus on avance dans la file, plus la barbe est longue. La halle est pleine, la marchande attend.
 * - Âge 3, le petit train des halles : on fait ses courses sans descendre du wagon, les marchands tendent leur étal au
 *   passage. Il ne s'arrête jamais, c'est bien l'ennui : on court après, on dort sur les bananes, la poule conduit.
 */
const PI = Math.PI;
/** Point de l'angle `a` (0 vers +z, compté vers +x) au rayon `r` */
const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];

// ---------- Âge 1 : le marché sur l'eau ----------

/** Les enseignes peintes sur les voiles : poisson, calebasse, feuille, flamme, losanges de tapa, chapeau. Des polygones convexes autour de (0, 0) */
const SIGN: [number, number][][][] = [
  [[[-0.6, 0], [0, -0.42], [0.45, 0], [0, 0.42]], [[0.32, 0], [0.9, -0.36], [0.9, 0.36]]], [[[-0.46, -0.3], [0, -0.6], [0.46, -0.3], [0.4, 0.1], [0, 0.26], [-0.4, 0.1]], [[-0.14, 0.2], [0.14, 0.2], [0.2, 0.66], [-0.2, 0.66]]], [[[0, -0.7], [0.4, -0.1], [0, 0.7], [-0.4, -0.1]], [[0.1, -0.5], [0.8, -0.3], [0.3, 0.1]], [[-0.1, -0.5], [-0.3, 0.1], [-0.8, -0.3]]],
  [[[0, -0.6], [0.42, -0.2], [0.1, 0.8], [-0.42, -0.2]]], [[[0, 0.1], [0.3, 0.45], [0, 0.8], [-0.3, 0.45]], [[0, -0.8], [0.3, -0.45], [0, -0.1], [-0.3, -0.45]], [[-0.62, -0.35], [-0.32, 0], [-0.62, 0.35], [-0.9, 0]], [[0.62, -0.35], [0.9, 0], [0.62, 0.35], [0.32, 0]]], [[[-0.9, -0.24], [0.9, -0.24], [0.4, 0.02], [-0.4, 0.02]], [[-0.4, 0], [0.4, 0], [0.26, 0.46], [-0.26, 0.46]]],
];
/** Pirogue-étal, le long de x, sa voile dressée vers la poupe et tournée vers +z, son enseigne peinte. Rend le repère du pont. 200 triangles, 40 de loin */
function stall(f: Lean, x: number, z: number, ry: number, len: number, hull: number, sail: number, sign: number, o: { h?: number; ink?: number; y?: number; far?: boolean } = {}) {
  const g = up(f.sub(x, z, ry), o.y ?? 0.022), h = o.h ?? 0.46, w = len * 0.105, d = len * 0.12;
  canoeHull(g, 0, 0, 0, len, w, d, hull, { far: o.far, sheer: 0.05 }); const m = up(g.sub(-len * 0.3, -0.004), d * 0.4);
  clawSail(m, 0, 0, 0, h, { c: sail, c2: dark(sail, 0.92), far: o.far });
  if (o.far) return g;
  cocoLamp(g, len * 0.4, d * 1.25, 0);
  for (const P of SIGN[sign]) facet(m, P.map(([u, v]): V3 => [0.15 * h + u * h * 0.17, 0.6 * h + v * h * 0.2, h * 0.075 + 0.006 - u * u * 0.006]), o.ink ?? P0.tapaBrown, true);
  return g;
}
/** Fruits et légumes en rang : boules colorées en tas serré. 8 triangles pièce */
function heap(f: Lean, x: number, y: number, z: number, n: number, r: number, cols: number[], seed: number) { for (let k = 0; k < n; k++) { const lay = k < n * 0.6 ? 0 : 1, a = k * 2.4 + seed, d = r * (lay ? 0.5 : 1) * Math.sqrt(H(k, seed) * 0.8 + 0.2); f.add(new THREE.OctahedronGeometry(0.017 + H(k, seed + 1) * 0.005), x + Math.cos(a) * d * 1.4, y + 0.012 + lay * 0.02, z + Math.sin(a) * d * 0.8, cols[k % cols.length], false, a, 0, a); } }
/** Poisson couché le long de x, de longueur `l`. 14 triangles */
function fish(f: Lean, x: number, y: number, z: number, l: number, c: number, ry = 0) { const g = up(f.sub(x, z, ry), y); g.add(new THREE.OctahedronGeometry(l * 0.32).scale(1.25, 0.42, 0.5), 0, l * 0.13, 0, c); facet(g, [[-l * 0.34, l * 0.13, 0], [-l * 0.55, l * 0.24, l * 0.1], [-l * 0.5, l * 0.13, 0], [-l * 0.55, l * 0.05, -l * 0.12]], dark(c, 0.8), true); }
/** Ronds dans l'eau autour d'un point */
const ripple = (f: Lean, x: number, z: number, r: number, c: number, y = 0.0325) => { for (const k of [0.6, 1]) f.add(new THREE.RingGeometry(r * k - 0.008, r * k, 12).rotateX(-PI / 2), x, y, z, c); };
/** Nageur vers +z local : la tête, les épaules, les bras qui brassent, et ce qu'il porte sur la tête */
function swim(f: Lean, x: number, z: number, ry: number, load?: number) {
  const g = up(f.sub(x, z, ry), 0.03); g.shell('b', 0.06, 0.016, 0.04, 0, 0, -0.02, 0x9a6a44); g.shell('b', 0.034, 0.036, 0.034, 0, 0.012, 0.014, 0xa8744e); g.shell('b', 0.038, 0.014, 0.036, 0, 0.044, 0.01, 0x241e1a); for (const s of [-1, 1]) g.tube([s * 0.028, 0.01, -0.01], load ? [s * 0.03, 0.062, 0.012] : [s * 0.07, 0.004, 0.05], 0.009, 0xa8744e, false, 4);
  if (load !== undefined) { basket(g, 0, 0.056, 0.012, 0.04, load); for (let k = 0; k < 3; k++) g.add(new THREE.OctahedronGeometry(0.016), Math.cos(k * 2.1) * 0.018, 0.106, 0.012 + Math.sin(k * 2.1) * 0.018, [0xe0a03a, 0x8aa84a, 0xc8583a][k]); }
}

function lagoon(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), LAG = [0x5f97a8, 0x5a8fae, 0x6a9c9c][v], FOAM = dark(LAG, 1.3), coral = [P1.coral, 0xe0d6c2, 0xd6ccb8][v], LX = 0.12, LZ = 0.1, R = 1.16, S = [[P1.tapa, 0xc88a4a, 0xe8d0a0, 0xa8583a, P2.sail, 0xd8b06a], [P2.sail, P1.tapa, 0xb8683a, 0xe0c080, 0xc89a5a, 0xe8dcc0], [0xe0c080, P2.sail, P1.tapa, 0xc88a4a, 0xe8d8b4, 0xa86a44]][v], hull = (k: number) => [P1.carved, 0x7a5638, 0x8a5a3a, 0x5e4a38][(k + v) % 4];
  // le lagon, son bourrelet de corail, la plage tout autour, ses pierres
  soil(f, [[-1.1, 0.75, 0.46], [-0.95, -0.85, 0.5], [1.05, -0.95, 0.42], [1.12, 1.08, 0.4], [-0.35, 1.2, 0.4], [0.2, -1.2, 0.36]], P0.sand, 1310);
  { const n = 26, A: number[] = [], B: number[] = []; for (let k = 0; k < n; k++) { const q = (i: number, r: number, y: number): V3 => { const a = (i / n) * PI * 2, w = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5); return [LX + Math.sin(a) * r * w, y, LZ + Math.cos(a) * r * w]; }; A.push(...q(k, R - 0.03, 0.03), ...q(k, R + 0.05, 0.05), ...q(k + 1, R + 0.05, 0.05), ...q(k, R - 0.03, 0.03), ...q(k + 1, R + 0.05, 0.05), ...q(k + 1, R - 0.03, 0.03)); B.push(...q(k, R + 0.05, 0.05), ...q(k, R + 0.2, 0), ...q(k + 1, R + 0.2, 0), ...q(k, R + 0.05, 0.05), ...q(k + 1, R + 0.2, 0), ...q(k + 1, R + 0.05, 0.05)); } soup(f, A, 0, 0, 0, dark(coral, 0.96)); soup(f, B, 0, 0, 0, P0.sand); }
  f.add(discWater(R + 0.036, 26, 0.12), LX, 0.03, LZ, LAG); for (let k = 0; k < 15; k++) { const a = H(k, 71) * 6.3, r = R + 0.03; stone(f, LX + Math.sin(a) * r, 0.03, LZ + Math.cos(a) * r, 0.03 + H(k, 72) * 0.025, k % 3 ? coral : P0.basaltL, 1320 + k); }

  // les pirogues-étals. Les fruits et les légumes, sa marchande qui pèse à la main
  { const g = stall(f, -0.42, 0.46, 0.28, 0.66, hull(0), S[0], 2, { ink: 0x5e8038 }); heap(g, 0.07, 0.05, 0, 9, 0.05, [0x8aa84a, 0xe0b84a, 0x8aa84a], 3); heap(g, 0.2, 0.055, 0, 5, 0.028, [0xc8583a, 0xe08a3a], 4); basket(g, -0.07, 0.03, 0.0, 0.035, 0x7a4a6a); folk(K, g, -0.17, -0.01, 0.3, cloth(1, 0), { sit: true, y: 0.045, long: true, L: [-0.05, 0.13, 0.07], R: [0.05, 0.17, 0.06], work: { s: 1, amp: 0.3, freq: 0.7 } }); }
  // les étoffes de tapa : pliées, étendues entre deux gaules ; le vendeur se drape
  { const g = stall(f, -0.62, -0.12, -0.18, 0.64, hull(1), S[1], 4, { ink: P0.tapaBlack }); for (let k = 0; k < 4; k++) g.shell('b', 0.09, 0.016, 0.06, 0.08, 0.05 + k * 0.016, 0, [P0.tapa, P0.tapaBrown, 0xc88a4a, P0.tapa][k]); for (const x of [0.16, 0.27]) g.tube([x, 0.04, 0], [x, 0.24, 0], 0.005, P0.bamboo, false, 4); tapaBand(g, 0.215, 0.12, 0.003, 0.11, 0.11, { kind: 'losanges' }); tapaBand(g, 0.215, 0.12, -0.003, 0.11, 0.11, { ry: PI }); folk(K, g, -0.12, 0, 0.1, 0xa85a3a, { y: 0.05, L: [-0.09, 0.2, 0.03], R: [0.09, 0.2, 0.03] }); }
  // le poissonnier : thons, bonites ; un gamin pêche dans son étal, de la pirogue d'à côté
  { const g = stall(f, 0.62, 0.02, 0.5, 0.7, hull(2), S[3], 0, { ink: P0.tapa, h: 0.5 }); fish(g, 0.12, 0.05, 0.0, 0.2, 0x4a5a72); fish(g, 0.2, 0.062, 0.02, 0.13, 0x8a98a4, 0.3); fish(g, 0.05, 0.06, 0.025, 0.12, 0x9aa8b0, -0.4); fish(g, 0.02, 0.055, -0.02, 0.12, 0xc87a5a, 0.2); folk(K, g, -0.13, 0, 0.6, cloth(1, 3), { y: 0.05, L: [-0.04, 0.12, 0.08], R: [0.06, 0.25, 0.03] }); fish(up(g, 0.27), -0.09, 0, 0.02, 0.12, 0x5a6a82, 1.3); }
  { const g = up(f.sub(0.88, 0.36, 2.5), 0.022); canoeHull(g, 0, 0, 0, 0.34, 0.035, 0.045, hull(3), { sheer: 0.03 }); kid(K, g, 0, 0, PI + 0.5, cloth(1, 4), { sit: true, y: 0.03, L: [-0.02, 0.12, 0.05], R: [0.02, 0.13, 0.05] }); g.tube([-0.01, 0.1, -0.03], [-0.13, 0.27, -0.2], 0.004, P0.bamboo, false, 3); rope(g, [-0.13, 0.27, -0.2], [-0.15, 0.13, -0.22], 0, 0.0022); fish(up(g, 0.09), -0.15, 0, -0.22, 0.08, 0x9aa8b0, 1.2); }
  // les calebasses et les pots ; la cuisine flottante, son feu dans un plat de pierre, ses brochettes
  { const g = stall(f, 0.0, -0.34, 0.12, 0.62, hull(3), S[2], 1, { ink: 0x8a4a2a }); for (let k = 0; k < 7; k++) gourd(g, 0.02 + (k % 4) * 0.062, 0.05, (k > 3 ? 0.03 : -0.015), 1 + H(k, 5) * 0.5, [0xb0783a, 0x9a6a34, 0xc89a5a][k % 3]); folk(K, g, -0.14, 0, -0.2, cloth(1, 5), { sit: true, y: 0.05, hair: 0x8a8278, R: [0.05, 0.14, 0.08] }); }
  { const g = stall(f, 0.1, 0.14, -0.42, 0.62, hull(1), S[4], 3, { ink: 0xb8542a, h: 0.42 }); g.wall(0.055, 0.04, 0.02, 7, 0.09, 0.05, 0, P0.basaltL); g.cone(0.028, 0.05, 5, 0.09, 0.062, 0, 0xff9a4a, 'neon'); for (let k = 0; k < 4; k++) { const z = -0.03 + k * 0.02; g.tube([0.02, 0.108, z], [0.17, 0.108, z], 0.003, P0.bamboo, false, 3); for (const x of [0.07, 0.11]) g.box(0.016, 0.012, 0.012, x, 0.103, z, 0x9a4a2a); } for (const x of [0.02, 0.17]) g.tube([x, 0.05, 0], [x, 0.112, 0], 0.004, P0.post, false, 3); smokeAt(K, g, 0.09, 0.14, 0, 1); folk(K, g, -0.11, 0, PI / 2 - 0.3, cloth(1, 2), { y: 0.05, apron: P0.tapa, L: [-0.03, 0.17, 0.1], R: [0.04, 0.15, 0.1], work: { s: 1, amp: 0.3, freq: 1.2 } }); }
  // les chapeaux et les nattes, au fond à droite
  { const g = stall(f, 0.62, -0.5, -0.3, 0.6, hull(0), S[5], 5, { ink: 0x5a3a26 }); for (let k = 0; k < 5; k++) { const x = 0.02 + (k % 3) * 0.09, z = k > 2 ? 0.03 : -0.02; g.add(new THREE.ConeGeometry(0.044, 0.03, 8), x, 0.07 + (k % 2) * 0.02, z, k % 2 ? 0xd8c08a : 0xc8a868); } folk(K, g, -0.12, 0, 0.3, cloth(1, 1), { sit: true, y: 0.05, hat: 'brim', L: [-0.05, 0.13, 0.05], R: [0.03, 0.2, 0.03] }); }

  // la pirogue qui coule : tout ce qu'on peut y mettre, y est ; le marchand écope, son fils souffle dans la conque, le cochon a pris de la hauteur
  { const g = up(f.sub(0.44, 0.78, 0.2), 0.03 - 0.068), y = 0.075; canoeHull(g, 0, 0, 0, 0.74, 0.085, 0.082, hull(2), { sheer: 0.05, inside: LAG }); g.add(new THREE.CircleGeometry(0.07, 8).rotateX(-PI / 2).scale(3.2, 1, 0.9), 0, 0.0735, 0, LAG);
    for (let k = 0; k < 9; k++) g.add(new THREE.OctahedronGeometry(0.036), -0.12 + (k % 5) * 0.058 + (k > 4 ? 0.03 : 0), y + (k > 4 ? 0.055 : 0.018), (k % 2 ? 0.026 : -0.026), k % 3 ? 0x9ab04a : 0x7a9a3e, false, 0, 0, k); for (const [x, z, c] of [[-0.08, 0, 0xe0a03a], [0.04, 0.02, 0xc8583a]]) basket(g, x, y + 0.07, z, 0.048, c); g.box(0.2, 0.012, 0.09, -0.02, y + 0.123, 0, P0.bamboo); for (let k = 0; k < 6; k++) nut(g, -0.1 + k * 0.032, y + 0.135, (k % 2 ? 0.02 : -0.02), 1); pig(g, -0.02, y + 0.17, 0, 0.3, 0x4a3c36, 0.8); hen(up(g, y + 0.02), 0.17, 0.0, 0.4, 0xb8683a);
    folk(K, g, 0.25, 0, PI / 2 - 0.5, cloth(1, 3), { y: 0.03, L: [-0.05, 0.12, 0.08], R: [0.06, 0.16, 0.09], work: { s: 1, amp: 0.7, freq: 1.8 } }); gourd(g, 0.33, 0.16, 0.06, 1.3); kid(K, g, -0.27, 0, -0.3, cloth(1, 1), { y: 0.05, L: [-0.05, 0.22, 0.02], R: [0.05, 0.22, 0.02] });
    ripple(f, 0.44, 0.78, 0.3, FOAM); for (const [x, z, c] of [[0.16, 0.98, 0x9ab04a], [0.72, 0.98, 0x9ab04a], [0.78, 0.76, 0xe0a03a], [0.3, 1.08, 0xc8583a], [0.58, 1.06, 0x7a9a3e]]) f.add(new THREE.OctahedronGeometry(0.026), x, 0.034, z, c, false, x, 0, z); }
  { const g = up(f.sub(0.06, 0.92, 0.9), 0.022); canoeHull(g, 0, 0, 0, 0.32, 0.036, 0.045, hull(1), { sheer: 0.03 }); heap(g, 0.06, 0.03, 0, 4, 0.02, [0x9ab04a, 0xe0a03a], 9); kid(K, g, -0.05, 0, PI / 2, cloth(1, 5), { y: 0.03, L: [-0.04, 0.1, 0.08], R: [0.04, 0.1, 0.08] }); }

  // on saute d'un étal à l'autre, on rentre à la nage, le chien suit, le tout premier radeau
  folk(still(K), f, -0.2, 0.3, 1.1, cloth(1, 4), { y: 0.13, step: 0.05, L: [-0.1, 0.2, 0.0], R: [0.1, 0.22, 0.01] }); basket(up(f, 0.3), -0.29, 0, 0.32, 0.03, 0x8aa84a);
  folk(K, up(f, 0.022), 0.29, 0.3, 0.7, cloth(1, 0), { y: 0.03, long: true, R: [0.04, 0.17, 0.08] }); { const g = up(f.sub(0.29, 0.3, 0.2), 0.022); for (let k = 0; k < 5; k++) g.tube([-0.09, 0.012, -0.05 + k * 0.025], [0.09, 0.012, -0.05 + k * 0.025], 0.0125, P0.bamboo, false, 5); }
  swim(f, -0.82, 0.24, -1.7, 0xe0b84a); swim(f, -0.3, -0.5, 2.6); swim(f, 0.95, -0.2, -2.0, 0x8aa84a); { const g = f.sub(-0.72, 0.66, -2.2); g.shell('b', 0.028, 0.03, 0.04, 0, 0.03, 0.01, 0x8a5a34); g.shell('b', 0.018, 0.016, 0.02, 0, 0.032, 0.04, 0x6a4428); g.tube([0, 0.03, -0.05], [0, 0.07, -0.08], 0.005, 0x8a5a34, false, 3); }

  // au fond, le maître du marché sur sa plateforme : il voit tout, il a tout vu venir
  { const g = f.sub(-0.02, -0.96, 0); posts(g, 0, 0, 0, 0.16, 0.2, 0.2, { n: 2, t: 0.016 }); g.box(0.7, 0.022, 0.44, 0, 0.19, 0, P0.bamboo); for (let k = 0; k < 8; k++) g.plate(0.004, 0.003, 0.44, -0.3 + k * 0.086, 0.213, 0, P0.postD); tapaBand(g, 0, 0.17, 0.222, 0.68, 0.036, { kind: 'dents' }); const u = up(g, 0.212); posts(u, 0, 0, 0, 0.18, 0.15, 0.24, { n: 2, t: 0.011, c: P1.carved }); palmRoof(u, 0, 0.23, 0, 0.18, 0.27, 0.27, { segs: 5, rows: 5 });
    u.box(0.09, 0.04, 0.07, -0.1, 0, -0.02, P1.carved); folk(K, u, -0.1, -0.01, 0.2, 0xe8d8b4, { sit: true, y: 0.055, hair: 0x8a8278, beard: [0x8a8278, 0.03], L: [-0.05, 0.11, 0.05], R: [0.07, 0.16, 0.07] }); folk(K, u, 0.1, 0.05, 0.5, cloth(1, 2), { L: [0.0, 0.19, 0.06], R: [0.03, 0.19, 0.06] }); u.add(new THREE.ConeGeometry(0.026, 0.08, 6).rotateX(PI / 2 + 0.2), 0.14, 0.21, 0.13, P1.nacre); basket(u, -0.24, 0, 0.08, 0.036, 0xe0b84a); for (let k = 0; k < 4; k++) g.tube([0.24, 0.03 + k * 0.05, 0.23 + 0.05 - k * 0.012], [0.33, 0.03 + k * 0.05, 0.23 + 0.05 - k * 0.012], 0.005, P0.bamboo, false, 3); for (const x of [0.24, 0.33]) g.tube([x, 0, 0.29], [x, 0.22, 0.23], 0.007, P0.postD, false, 4); }
  // la plage d'arrivée : le ponton, ceux qui débarquent, les pirogues tirées au sec, les auvents, le banian
  { const g = f.sub(-0.3, 1.24, 0); for (let k = 0; k < 7; k++) g.box(0.2, 0.012, 0.045, H(k, 6) * 0.02, 0.055, 0.16 - k * 0.055, k % 2 ? P0.bamboo : dark(P0.bamboo, 0.9)); for (const [x, z] of [[-0.09, 0.14], [0.09, 0.14], [-0.09, -0.16], [0.09, -0.16]]) g.tube([x, 0, z], [x, 0.09, z], 0.011, P0.postD, false, 5); }
  for (const s of [-1, 1]) carvedPost(f, -0.3 + s * 0.17, 0, 1.4, 0.34, 0.02, { c: P1.carved, face: true }); folk(K, f, -0.3, 1.16, PI, cloth(1, 1), { y: 0.067, L: [-0.05, 0.2, 0.02], R: [0.05, 0.2, 0.02] }); basket(up(f, 0.27), -0.3, 0, 1.16, 0.045, 0xc8583a); folk(K, f, -0.26, 1.38, PI + 0.2, cloth(1, 3), { long: true, L: [-0.06, 0.1, 0.03] }); kid(K, f, -0.36, 1.42, PI, cloth(1, 0));
  torch(f, -0.62, 0, 1.34, 0.3); torch(f, 0.86, 0.04, 1.06, 0.26); for (const x of [-0.32, 0.32]) torch(f, x, 0.2, -0.77, 0.2); torch(f, -0.98, 0.03, 0.68, 0.26);
  greatTree(f, -1.06, -0.98, 1.0, 1350, [0x4f7f3c, 0x5a8a44, 0x47763e][v]); { const g = f.sub(-1.2, 0.3, 1.45); canoeHull(g, 0, 0.012, 0, 0.6, 0.055, 0.075, hull(3), { sheer: 0.06 }); g.tube([-0.2, 0.012, 0.13], [0.2, 0.012, 0.13], 0.011, P0.bamboo, false, 5); for (const x of [-0.1, 0.1]) g.tube([x, 0.085, -0.05], [x, 0.02, 0.13], 0.006, P0.postD, false, 4); }
  { const g = f.sub(-1.16, 0.88, 0.7); posts(g, 0, 0, 0, 0.13, 0.1, 0.24, { n: 1, t: 0.009 }); facet(g, [[-0.2, 0.27, 0.13], [-0.2, 0.22, -0.14], [0.2, 0.22, -0.14], [0.2, 0.27, 0.13]].reverse() as V3[], P1.mat, true); tapaBand(g, 0, 0.23, 0.135, 0.38, 0.04); g.box(0.28, 0.004, 0.18, 0, 0.002, 0, P0.thatchL); folk(K, g, -0.05, -0.02, 0, cloth(1, 2), { sit: true, y: 0.02, hair: 0xd8d2c8, long: true, L: [-0.02, 0.09, 0.06], R: [0.02, 0.09, 0.06] }); basket(g, 0.07, 0, 0.05, 0.036, 0x8a5a7a); basket(g, 0.13, 0, -0.03, 0.03, 0xe0b84a); }
  // ce qui revient du marché, à droite : la mère, ses paniers, le cochon qui a changé d'avis
  { const g = f.sub(1.24, 0.98, 0.3); folk(K, g, 0, 0, 0.4, cloth(1, 5), { long: true, L: [-0.06, 0.09, 0.04], R: [0.06, 0.1, 0.05] }); basket(g, -0.09, 0, 0.05, 0.036, 0x8aa84a); pig(g, 0.13, 0, 0.14, -0.6, 0x4a3c36, 0.9); rope(g, [0.06, 0.1, 0.05], [0.13, 0.05, 0.12], 0.01, 0.003); }
  { const g = f.sub(1.2, -0.72, -0.6); for (let k = 0; k < 6; k++) nut(g, (k % 3) * 0.04 - 0.04, k > 2 ? 0.034 : 0, (k % 2) * 0.03, 1.1); folk(K, g, 0.0, -0.1, 0, cloth(1, 4), { sit: true, y: 0.02 }); }
  for (const [x, z, h, s, r, l] of [[1.32, -1.2, 0.94, 1, 2.4, 0.1], [-1.4, -0.3, 0.7, 2, 0.4, 0.05], [0.66, -1.36, 0.8, 3, 1.4, 0.06]]) cocotier(f, x, z, h, 1360 + s, { lean: l, ry: r }); for (const [x, z, s] of [[-1.38, 1.24, 0.09], [1.42, 0.5, 0.09], [1.4, -0.3, 0.08], [-0.62, -1.32, 0.09], [0.34, 1.42, 0.07], [0.94, 1.38, 0.08]]) fern(f, x, z, s, Math.round(x * 40 + z * 90));

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CylinderGeometry(R + 0.05, R + 0.2, 0.05, 14, 1, true), LX, 0.025, LZ, P0.sand); q.add(new THREE.CircleGeometry(R + 0.05, 14).rotateX(-PI / 2), LX, 0.048, LZ, LAG);
  for (const [x, z, r, l, k, s] of [[-0.42, 0.46, 0.28, 0.66, 0, 0], [-0.62, -0.12, -0.18, 0.64, 1, 1], [0.62, 0.02, 0.5, 0.7, 2, 3], [0.0, -0.34, 0.12, 0.62, 3, 2], [0.1, 0.14, -0.42, 0.62, 1, 4], [0.62, -0.5, -0.3, 0.6, 0, 5]]) { const g = stall(q, x, z, r, l, hull(k), S[s], 0, { far: true, y: 0.045, h: s === 3 ? 0.5 : 0.46 }); g.shell('b', 0.055, 0.15, 0.045, -0.13, 0.04, 0, cloth(1, k + s)); g.shell('b', 0.2, 0.04, 0.07, 0.1, 0.05, 0, [0x8aa84a, P0.tapa, 0x6a7a8a, 0xb0783a, 0x9a4a2a, 0xd8c08a][[0, 1, 3, 2, 4, 5].indexOf(s)]); }
  { const g = q.sub(0.44, 0.78, 0.2); canoeHull(g, 0, 0.0, 0, 0.74, 0.085, 0.075, hull(2), { far: true }); g.shell('b', 0.28, 0.12, 0.11, -0.02, 0.05, 0, 0x9ab04a); g.shell('b', 0.09, 0.05, 0.05, -0.02, 0.17, 0, 0x4a3c36); g.shell('b', 0.055, 0.17, 0.045, 0.25, 0.04, 0, cloth(1, 3)); }
  { const g = q.sub(-0.02, -0.96); for (const s of [-1, 1]) g.shell('tb', 0.04, 0.2, 0.3, s * 0.28, 0, 0, P0.post); g.shell('', 0.7, 0.03, 0.44, 0, 0.185, 0, P0.bamboo); for (const s of [-1, 1]) g.shell('tb', 0.03, 0.24, 0.2, s * 0.26, 0.21, 0, P1.carved); palmRoof(up(g, 0.212), 0, 0.23, 0, 0.18, 0.27, 0.27, { far: true }); g.shell('b', 0.07, 0.14, 0.06, -0.1, 0.21, 0, 0xe8d8b4); }
  greatTree(q, -0.96, -0.94, 0.94, 0, [0x4f7f3c, 0x5a8a44, 0x47763e][v], true); for (const [x, z, h, s, r] of [[1.26, -1.2, 0.94, 1, 2.4], [-1.27, -0.3, 0.7, 2, 0.4], [0.66, -1.27, 0.8, 3, 1.4]]) cocotier(q, x, z, h, 1360 + s, { far: true, lean: 0.03, ry: r, crown: 0.17 }); canoeHull(q, -1.2, 0.01, 0.3, 0.6, 0.055, 0.075, hull(3), { ry: 1.45, far: true }); q.shell('b', 0.2, 0.05, 0.38, -0.3, 0.01, 1.22, P0.bamboo); q.shell('b', 0.38, 0.03, 0.26, -1.16, 0.23, 0.88, P1.mat, false, 0, 0.7);
  for (const [x, z, c] of [[-0.3, 1.16, 1], [1.24, 0.98, 5], [-0.26, 1.36, 3]]) q.shell('b', 0.055, 0.17, 0.045, x, 0.03, z, cloth(1, c));
}

// ---------- Âge 2 : la queue qui se mord la queue ----------

/** La file fait le tour de la halle : place et cap de celui qui se tient à l'angle `a` */
const inLine = (a: number, k = 1): [number, number, number] => [Math.sin(a) * 1.2 * k, Math.cos(a) * 1.06 * k, Math.atan2(Math.cos(a) * 1.2, -Math.sin(a) * 1.06)];
const LINE = 27, FIRST = 0.98, STEP = (PI * 2 - 0.2) / (LINE - 1);

function endlessLine(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), L = new Leaves(), EARTH = [0xa88860, 0x9a7c56, 0xb49468][v], TH = [0xa08050, 0x8e7046, 0xb09058][v], RED = [0x9c3a26, 0xa8482a, 0x8a3430][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], CLOTH = [0xf0e6cc, 0xf6eeda, 0xe8dab8][v];
  // la piste qu'ils ont usée à force d'attendre ; l'herbe a repoussé au milieu
  const ring = (r0: number, r1: number, y: number, c: number, q = f, n = 34) => q.add(sector(r0, r1, 0, y, 0, PI * 2, n, 't').scale(1.2, 1, 1.06), 0, 0, 0, c); ring(0.86, 1.13, 0.003, EARTH); ring(0.93, 1.06, 0.0055, dark(EARTH, 0.86));
  soil(f, [[0.05, 1.34, 0.17], [1.3, 1.22, 0.16], [-1.3, 1.24, 0.16], [-0.9, -1.36, 0.14]], EARTH, 2210);

  // la halle : sa terrasse, ses poteaux rouges, son mur du fond éclairé, son grand toit, ses pignons peints
  const W = 1.36, D = 0.78, H0 = 0.35, Z = -0.12; f.shell('b', W + 0.12, 0.07, D + 0.2, 0, 0, Z + 0.04, dark(EARTH, 0.74)); f.shell('b', W + 0.13, 0.012, D + 0.21, 0, 0.07, Z + 0.04, P0.basaltL); const g = up(f, 0.082);
  g.shell('b', W - 0.06, H0 - 0.08, 0.02, 0, 0, Z - D / 2 + 0.06, RED); for (let k = 0; k < 6; k++) { const x = -0.55 + k * 0.22; g.plate(0.11, 0.12, 0.006, x, 0.1, Z - D / 2 + 0.072, 0xffc870, true); } for (const x of [-0.66, -0.33, 0, 0.33, 0.66]) { g.wall(0.017, 0.02, H0 - 0.05, 6, x, 0, Z + D / 2 - 0.07, RED); for (const y of [0.08, 0.2]) g.wall(0.0215, 0.0215, 0.016, 6, x, y, Z + D / 2 - 0.07, P2.lashBlack); } g.box(W, 0.03, 0.03, 0, H0 - 0.055, Z + D / 2 - 0.07, dark(RED, 0.8));
  gableRoof(g, 0, H0 - 0.03, Z, W + 0.12, D + 0.16, 0.38, TH); tapaBand(g, 0, H0 - 0.062, Z + D / 2 + 0.088, W + 0.06, 0.036, { a: RED, b: P2.lashBlack });
  for (const s of [-1, 1]) { const q = up(g.sub(s * (W / 2 + 0.072), Z, (s * PI) / 2), H0 - 0.03); facet(q, [[-0.44, 0.0, 0], [0.44, 0.0, 0], [0, 0.37, 0]], RED); for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) { const x = (k - (3 - j) / 2) * 0.155, y = 0.03 + j * 0.095; facet(q, [[x - 0.06, y, 0.004], [x + 0.06, y, 0.004], [x, y + 0.07, 0.004]], (k + j) % 2 ? P2.lashBlack : P1.nacre); facet(q, [[x - 0.028, y + 0.01, 0.007], [x + 0.028, y + 0.01, 0.007], [x, y + 0.042, 0.007]], RED); } carvedPost(g, s * (W / 2 + 0.05), H0 + 0.36, Z, 0.08, 0.016, { c: RED, face: true }); }
  // tout est prêt, tout est plein : les paniers en gradins, les poissons secs, les nattes, les calebasses ; et personne devant
  for (let j = 0; j < 2; j++) g.shell('b', W - 0.1, 0.05 * (2 - j), 0.12, 0, 0, Z + D / 2 - 0.16 + j * 0.13, j ? 0x8a6040 : 0x74503a); { const FILL = [0xb05a6a, 0x6a9a4a, 0xe0b04a, 0xf0e6d0, 0x8a5a3a, 0xc8743a]; for (let j = 0; j < 2; j++) for (let k = 0; k < 8; k++) { if (Math.abs(k - 3.5) < 1 && j) continue; const x = -0.56 + k * 0.16, z = Z + D / 2 - 0.16 + j * 0.13, y = 0.05 * (2 - j), c = FILL[(k * 2 + j) % 6]; if ((k + j) % 4 === 3) { gourd(g, x - 0.03, y, z, 1.4); gourd(g, x + 0.04, y, z + 0.01, 1.1, 0x9a6a34); continue; } g.wall(0.052, 0.04, 0.045, 7, x, y, z, k % 2 ? P1.mat : 0xb8925a); g.add(new THREE.OctahedronGeometry(0.046).scale(1, 0.62, 1), x, y + 0.045, z, c, false, 0, 0, k); for (let i = 0; i < 2; i++) g.add(new THREE.OctahedronGeometry(0.02), x + (i ? 0.02 : -0.02), y + 0.07, z + 0.012, dark(c, i ? 0.88 : 1.12), false, i, 0, k); } }
  for (let k = 0; k < 10; k++) { const x = -0.6 + k * 0.133, y = H0 - 0.066, z = Z + D / 2 - 0.045; facet(g, [[x, y, z], [x - 0.017, y - 0.028, z], [x, y - 0.062, z], [x + 0.017, y - 0.028, z]], k % 2 ? 0xc89a6a : 0xb0b8ba, true); }
  // la marchande, assise au bord de sa terrasse, le menton dans les mains, attend le client ; son mari dort sur les nattes
  folk(K, g, -0.14, 0.375, 0.4, cloth(2, 3), { long: true, sit: true, y: 0.0, L: [-0.014, 0.112, 0.045], R: [0.014, 0.112, 0.045], look: { amp: 0.7, freq: 0.3 } }); { const q = g.sub(0.46, Z - 0.04, 0.5); q.box(0.22, 0.05, 0.12, 0, 0, 0, P1.mat); q.box(0.07, 0.045, 0.07, 0.01, 0.05, 0, cloth(2, 1)); q.box(0.045, 0.045, 0.045, -0.06, 0.05, 0, 0x9a6a48); }
  // les flancs, leur porte éclairée ; un brasier à chaque bout de la terrasse
  for (const s of [-1, 1]) { const q = g.sub(s * (W / 2 - 0.04), Z - 0.14, (s * PI) / 2); q.shell('b', 0.42, H0 - 0.06, 0.02, 0, 0, 0, RED); q.plate(0.13, 0.19, 0.006, 0, 0, 0.013, 0xffc870, true); for (const u of [-1, 1]) q.shell('b', 0.016, 0.2, 0.012, u * 0.072, 0, 0.016, P1.nacre); g.wall(0.04, 0.026, 0.045, 7, s * 0.68, 0, 0.35, P0.basalt); g.add(new THREE.CircleGeometry(0.037, 7).rotateX(-PI / 2), s * 0.68, 0.043, 0.35, 0xff8a3a, true); g.cone(0.024, 0.07, 5, s * 0.68, 0.045, 0.35, 0xffb03a, true); }
  // l'étendard au bout du faîte ; les lampes sous l'avant-toit
  { const x = -0.84, z = -0.62; f.wall(0.012, 0.015, 0.94, 5, x, 0, z, P1.carved); f.ball(0.022, x, 0.955, z, P1.nacre); const pv = f.w(x, 0.9, z), q = f.on(K.sway(pv, [0, 1, 0], 0.35, 0.7), pv); q.box(0.17, 0.26, 0.006, x + 0.1, 0.64, z, TEAM_BANNER); q.box(0.19, 0.014, 0.014, x + 0.1, 0.9, z, P1.carved); } for (const x of [-0.5, 0.17, 0.5]) cocoLamp(g, x, H0 - 0.15, Z + D / 2 + 0.03, 0.09);

  // la file : vingt-sept, l'un derrière l'autre, et le premier derrière le dernier. Plus on avance, plus la barbe est longue
  for (let i = 0; i < LINE; i++) {
    const a = FIRST + 0.1 + i * STEP, [x, z, ry] = inLine(a), c = cloth(2, i * 3 + 1), y = 0.004, old = i / LINE;
    if (i % 9 === 4) { kid(K, f, x, z, ry, c, { y: 0.006, L: [-0.04, 0.17, 0.03], look: { amp: 0.8, freq: 0.5, phase: i } }); continue; }
    if (i === 12) { pig(f, x, 0, z, ry, 0xc89a84, 1.1); basket(f, x, 0.09, z, 0.03, 0x6a9a4a); continue; }
    if (i === 17) { const g2 = f.sub(x, z, ry); folk(K, g2, 0, 0, 0, c, { sit: true, y: 0.016, L: [-0.03, 0.05, 0.06], R: [0.03, 0.05, 0.06], hair: 0xe0dad0, beard: [0xe8e4da, 0.075, 0.034] }); continue; }
    const beard: [number, number, number?] | undefined = i % 3 && old > 0.3 ? [old > 0.65 ? 0xe4e0d6 : 0x4a4038, 0.02 + old * 0.075, 0.03] : undefined, carry = i % 4, end = i === LINE - 1 || i === 0;
    const h = folk(K, f, x, z, ry + (i === 0 ? PI - 0.5 : 0), c, { y, step: i % 2 ? 0.02 : -0.015, long: i % 3 === 0, hair: beard && old > 0.65 ? 0xe4e0d6 : undefined, beard,
      L: end ? [-0.05, 0.19, 0.045] : carry === 0 ? [-0.045, 0.225, 0] : [-0.03, 0.12, 0.055], R: end ? [0.05, 0.13, 0.07] : carry === 0 ? [0.045, 0.225, 0] : carry === 2 ? [0.03, 0.135, 0.07] : [0.045, 0.085, 0.01], look: end ? { amp: 0.2, freq: 1.1, phase: i } : i % 5 === 2 ? { amp: 0.7, freq: 0.4, phase: i } : undefined });
    if (!end && carry === 0) basket(h, 0, 0.19, 0, 0.042, [0xb05a6a, 0x6a9a4a, 0xe0b04a][i % 3]); if (!end && carry === 3) { h.wall(0.03, 0.024, 0.04, 6, 0.045, 0.04, 0.01, P1.mat); }
  }
  // l'aïeule bat son étoffe en attendant : la bande passe déjà sur l'épaule de six personnes
  { const n = 26, a0 = FIRST + 0.1 + 20.6 * STEP, a1 = FIRST + 0.1 + 25.4 * STEP, P = (t: number, o: number): V3 => { const a = a0 + (a1 - a0) * t, [x, z] = inLine(a, 1.045 + o * 0.0); return [x, 0.128 + o * 0.045 - Math.abs(Math.sin(t * PI * 5)) * 0.016, z]; }; for (let k = 0; k < n; k++) facet(f, [P(k / n, 0), P((k + 1) / n, 0), P((k + 1) / n, 1), P(k / n, 1)], k % 4 === 3 ? P0.tapaBrown : CLOTH, true); }

  // au milieu, le petit malin : ses patates douces grillées, à ceux qui patientent ; son tas de coquillages
  { const [x, z] = [0.52, 0.62], q = f.sub(x, z, 0.7); q.wall(0.055, 0.04, 0.04, 8, 0.1, 0, 0.0, P0.basalt); q.add(new THREE.CircleGeometry(0.05, 8).rotateX(-PI / 2), 0.1, 0.038, 0, 0xff8a3a, true); for (let k = 0; k < 4; k++) q.add(new THREE.OctahedronGeometry(0.018).scale(1.5, 0.8, 0.8), 0.08 + (k % 2) * 0.04, 0.05, -0.02 + Math.floor(k / 2) * 0.035, 0xb05a6a, false, 0, 0, k); smokeAt(K, q, 0.1, 0.07, 0, 1); kid(K, q, -0.02, 0, PI / 2, cloth(2, 5), { L: [-0.045, 0.13, 0.05], R: [0.05, 0.22, 0.04], work: { s: 1, amp: 0.35, freq: 1.8, tool: (h, r) => { h.tube([r[0], r[1] - 0.02, r[2]], [r[0], r[1] + 0.05, r[2] + 0.01], 0.004, P0.bamboo, false, 3); h.add(new THREE.OctahedronGeometry(0.02).scale(0.8, 1.4, 0.8), r[0], r[1] + 0.065, r[2] + 0.012, 0xb05a6a); } } }); q.wall(0.05, 0.06, 0.012, 7, 0.0, 0, 0.13, P1.mat); for (let k = 0; k < 7; k++) q.add(new THREE.OctahedronGeometry(0.013), Math.cos(k * 0.9) * (k ? 0.026 : 0), 0.018 + (k ? 0 : 0.016), 0.13 + Math.sin(k * 0.9) * (k ? 0.026 : 0), k % 2 ? 0xf6f0e4 : 0xe8d8c8); }
  // dehors, une famille arrive et cherche la fin
  folk(K, f, 0.1, 1.4, 2.6, cloth(2, 0), { L: [-0.055, 0.1, 0.02], R: [0.016, 0.196, 0.03], look: { amp: 0.9, freq: 0.4 } }); folk(K, f, -0.06, 1.42, 2.9, cloth(2, 4), { long: true, L: [-0.045, 0.225, 0], R: [0.045, 0.225, 0] }); basket(f, -0.06, 0.19, 1.42, 0.045, 0xe0b04a); kid(K, f, 0.22, 1.43, -2.6, cloth(2, 2), { R: [0.06, 0.16, 0.05] });
  // et celui qui n'y croit plus a planté sa natte : il dort là depuis trois jours
  { const q = f.sub(1.27, 1.25, 0.5); for (const s of [-1, 1]) facet(q, [[-0.15, 0, s * 0.1], [0.15, 0, s * 0.1], [0.15, 0.15, 0], [-0.15, 0.15, 0]], s > 0 ? P1.mat : dark(P1.mat, 0.85), true); for (const x of [-0.15, 0.15]) q.tube([x, 0, 0], [x, 0.17, 0], 0.006, P0.postD, false, 4); q.box(0.05, 0.028, 0.05, 0.19, 0, 0.0, 0x9a6a48); q.box(0.052, 0.032, 0.02, 0.215, 0, 0, 0x2a221e); }

  // les greniers sur leurs pieds, la palissade du fond, les torches, les bêtes, les palmiers
  for (const [x, z, a] of [[1.24, -1.24, -0.5], [-1.28, -1.2, 0.6]]) { const q = f.sub(x, z, a); for (const [u, w] of [[-0.09, -0.07], [0.09, -0.07], [-0.09, 0.07], [0.09, 0.07]]) q.wall(0.01, 0.012, 0.16, 4, u, 0, w, P1.carved); q.shell('', 0.24, 0.12, 0.18, 0, 0.16, 0, RED); q.plate(0.07, 0.075, 0.006, 0, 0.18, 0.093, 0x2a1c16); gableRoof(q.sub(0, 0, PI / 2), 0, 0.28, 0, 0.22, 0.31, 0.13, TH); }
  stakes(f, L, [-1.0, -1.44], [0.96, -1.44], 0.2, 2217); stakes(f, L, [-1.44, 1.05], [-1.44, 1.42], 0.16, 2218); stakes(f, L, [-1.4, 1.44], [-0.36, 1.45], 0.14, 2219); L.flush(f); for (const [x, z] of [[-0.3, 1.38], [0.6, 1.36], [1.4, 0.3], [-1.42, 0.2]]) torch(f, x, 0, z, 0.3);
  dog(f, 0.78, 1.36, -1.2, 0xc8a070); hen(f, -0.3, 0.6, 0.4, 0xe8e0d0); hen(f, -0.42, 0.66, 2.2, 0xa8603a); hen(f, 0.02, 0.58, -1.4, 0x3a3230); pig(f, -1.24, 0, 1.24, 2.2, 0x4a3c36, 0.8); nuts(f, 1.38, -0.78, 6, 3);
  for (const [x, z, h, s] of [[-1.42, -0.72, 0.84, 1], [0.92, -1.32, 1.0, 2], [-0.98, 1.36, 0.62, 4]]) cocotier(f, x, z, h, 2200 + s, { lean: 0.06, ry: Math.atan2(z, -x) + 0.3, leaf }); for (const [x, z, s] of [[1.43, 0.78, 0.08], [1.42, -0.4, 0.08], [-1.43, 0.66, 0.08], [0.4, -1.4, 0.07], [-0.62, -1.38, 0.07], [0.44, 1.44, 0.06]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()), G = up(q, 0.082); ring(0.86, 1.13, 0.004, EARTH, q, 16); q.shell('b', W + 0.12, 0.082, D + 0.2, 0, 0, Z + 0.04, P0.basaltL); G.shell('b', W - 0.06, H0 - 0.06, D - 0.2, 0, 0, Z - 0.05, RED); for (const s of [-1, 1]) { G.sub(s * (W / 2 - 0.028), Z - 0.14, (s * PI) / 2).plate(0.13, 0.19, 0.006, 0, 0, 0.002, 0xffc870, true); G.cone(0.034, 0.09, 4, s * 0.68, 0.02, 0.35, 0xffa03a, true); } gableRoof(G, 0, H0 - 0.03, Z, W + 0.12, D + 0.16, 0.38, TH, true); for (const s of [-1, 1]) facet(up(G.sub(s * (W / 2 + 0.062), Z, (s * PI) / 2), H0 - 0.03), [[-0.46, 0, 0], [0.46, 0, 0], [0, 0.38, 0]], RED); G.shell('b', W - 0.1, 0.09, 0.22, 0, 0, Z + D / 2 - 0.1, 0xb8925a); G.plate(W, 0.036, 0.006, 0, H0 - 0.062, Z + D / 2 + 0.088, P1.nacre);
  for (let i = 0; i < LINE; i++) { const [x, z, ry] = inLine(FIRST + 0.1 + i * STEP); if (i % 3 !== 2) q.sub(x, z, ry).shell('b', 0.055, i % 9 === 4 ? 0.13 : 0.18, 0.05, 0, 0, 0, cloth(2, i * 3 + 1)); } { const n = 5, a0 = FIRST + 0.1 + 20.6 * STEP, a1 = FIRST + 0.1 + 25.4 * STEP; for (let k = 0; k < n; k++) { const [x, z] = inLine(a0 + ((a1 - a0) * k) / n, 1.045), [x1, z1] = inLine(a0 + ((a1 - a0) * (k + 1)) / n, 1.045); facet(q, [[x, 0.12, z], [x1, 0.12, z1], [x1, 0.17, z1], [x, 0.17, z]], CLOTH, true); } }
  q.add(new THREE.CircleGeometry(0.05, 5).rotateX(-PI / 2), 0.6, 0.04, 0.56, 0xff8a3a, true); q.shell('b', 0.05, 0.13, 0.05, 0.5, 0, 0.64, cloth(2, 5)); q.shell('b', 0.24, 0.18, 0.06, 0.03, 0, 1.41, cloth(2, 0)); q.wall(0, 0.16, 0.15, 4, 1.27, 0, 1.25, P1.mat); for (const [x, z] of [[1.24, -1.24], [-1.26, -1.2]]) { q.shell('', 0.24, 0.14, 0.18, x, 0.15, z, RED); q.wall(0, 0.19, 0.14, 4, x, 0.28, z, TH); } q.shell('b', 1.96, 0.2, 0.02, 0, 0, -1.44, P2.palisade); q.shell('b', 1.04, 0.14, 0.02, -0.88, 0, 1.44, P2.palisade); q.wall(0.012, 0.015, 0.94, 3, -0.84, 0, -0.62, P1.carved);
  for (const [x, z, h, s] of [[-1.33, -0.7, 0.84, 1], [0.92, -1.26, 1.0, 2], [-0.98, 1.3, 0.62, 4]]) cocotier(q, x, z, h, 2200 + s, { lean: 0.04, ry: Math.atan2(z, -x), leaf, far: true, crown: 0.17 });
}

// ---------- Âge 3 : le petit train des halles ----------

/** Rayon de la voie, autour des halles */
const RT = 1.13;
/** Banane, en régime : un éventail jaune. 12 triangles */
function bananas(f: Lean, x: number, y: number, z: number, s = 1, ry = 0, c = 0xe8c03a) { const g = up(f.sub(x, z, ry), y); for (let k = 0; k < 3; k++) g.add(new THREE.OctahedronGeometry(0.03 * s).scale(0.42, 0.42, 1.1), (k - 1) * 0.02 * s, 0.014 * s + (k % 2) * 0.012 * s, 0, k % 2 ? dark(c, 0.9) : c, false, 0, (k - 1) * 0.2); }
/** Quelqu'un du train, en cinq pièces : il tourne avec lui, vu aussi de loin. 34 à 44 triangles */
function rider(g: Lean, x: number, y: number, z: number, c: number, o: { ry?: number; hair?: number; reach?: V3; hat?: boolean } = {}) {
  const h = up(g.sub(x, z, o.ry ?? 0), y), sk = 0xa8744e; h.shell('b', 0.05, 0.062, 0.034, 0, 0, 0, c); h.shell('b', 0.031, 0.034, 0.031, 0, 0.064, 0, sk); if (o.hat) h.cone(0.04, 0.026, 6, 0, 0.09, 0, 0xd8c08a); else h.shell('b', 0.035, 0.014, 0.036, 0, 0.09, -0.002, o.hair ?? 0x241e1a);
  if (o.reach) h.tube([0.022, 0.05, 0], o.reach, 0.009, sk, false, 3);
}

function littleTrain(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.ironRust, P3.paintGreen, 0x9a5a4a][v], eng = [P3.paintGreen, 0x8a3a30, P3.paintBlue][v], IRON = 0x4a5258, lime = P3.lime, pave = [0xcfc4b0, 0xc8bca8, 0xd4cab8][v], S3 = still(K);
  // le parvis pavé rond, la voie : ballast, traverses, deux rails ; les coins de sable
  soil(f, [[-1.16, 1.16, 0.36], [1.16, 1.16, 0.36], [-1.16, -1.16, 0.36], [1.16, -1.16, 0.36]], P0.sand, 1330); for (let k = 0; k < 24; k++) { const a = (k / 24) * PI * 2, b = ((k + 1) / 24) * PI * 2; f.add(sector(0.7, 1.02, 0, 0, a, b - 0.015, 1, 't'), 0, 0.008, 0, k % 2 ? pave : dark(pave, 0.93)); f.add(sector(1.235, 1.36, 0, 0, a, b - 0.015, 1, 't'), 0, 0.006, 0, k % 2 ? dark(pave, 0.96) : dark(pave, 0.88)); } f.add(new THREE.CircleGeometry(1.36, 28).rotateX(-PI / 2), 0, 0.003, 0, 0x8a7a66);
  for (let k = 0; k < 44; k++) { const a = (k / 44) * PI * 2, [x, z] = at(a, RT); f.sub(x, z, a).plate(0.034, 0.004, 0.18, 0, 0.012, 0, 0x5a4636); } for (const r of [RT - 0.055, RT + 0.055]) { f.add(sector(r - 0.007, r + 0.007, 0, 0.022, 0, PI * 2, 40, 'to'), 0, 0, 0, 0xa8aeb2); }

  // les halles : douze colonnes de fonte, un grand toit rond de tôle, une lanterne vitrée, un second toit, le mât
  f.wall(0.7, 0.72, 0.035, 24, 0, 0, 0, dark(lime, 0.9)); f.add(new THREE.CircleGeometry(0.7, 24).rotateX(-PI / 2), 0, 0.035, 0, 0xd8cdb8);
  for (let k = 0; k < 12; k++) { const a = ((k + 0.5) / 12) * PI * 2, [x, z] = at(a, 0.62); f.wall(0.015, 0.021, 0.36, 6, x, 0.035, z, lime); f.box(0.05, 0.02, 0.05, x, 0.035, z, IRON, false, 0, a); const [x2, z2] = at(a + PI / 12, 0.625); for (const s of [-1, 1]) f.tube([x, 0.33, z], [x + (x2 - x) * 0.4 * s, 0.4, z + (z2 - z) * 0.4 * s], 0.006, IRON, false, 3); }
  f.add(sector(0.6, 0.64, 0.385, 0.42, 0, PI * 2, 24, 'oib'), 0, 0, 0, IRON); tinRoof(f, 0, 0.4, 0, 0, 0.84, 0.22, roof, { segs: 9 }); f.wall(0.36, 0.38, 0.14, 12, 0, 0.56, 0, P3.win, true); for (let k = 0; k < 12; k++) { const [x, z] = at((k / 12) * PI * 2, 0.377); f.box(0.014, 0.15, 0.014, x, 0.555, z, lime); }
  tinRoof(f, 0, 0.69, 0, 0, 0.46, 0.17, roof, { segs: 7 }); f.wall(0.05, 0.06, 0.07, 6, 0, 0.84, 0, lime); f.cone(0.085, 0.07, 6, 0, 0.91, 0, dark(roof, 0.86)); up(f, 0.95).tube([0, 0, 0], [0, 0.16, 0], 0.006, IRON, false, 4); facet(up(f, 1.03), [[0, 0.07, 0], [0, 0.0, 0], [0.12, 0.035, 0]], P3.paintRust, true);
  // le portail blanc et son fronton, l'horloge arrêtée ; il enjambe la voie
  { const z = 0.86; for (const s of [-1, 1]) { f.shell('b', 0.09, 0.46, 0.09, s * 0.3, 0, 1.31, lime); f.shell('b', 0.115, 0.03, 0.115, s * 0.3, 0.45, 1.31, dark(lime, 0.88)); f.shell('b', 0.08, 0.46, 0.08, s * 0.3, 0, z - 0.02, lime); tapaBand(f, s * 0.3, 0.3, 1.3575, 0.088, 0.05, { a: P3.paintBlue, b: P3.lashRed }); } f.shell('', 0.74, 0.07, 0.6, 0, 0.47, 1.08, lime); for (const s of [1, -1]) facet(f, ([[-0.4, 0.54, 1.39], [0.4, 0.54, 1.39], [0, 0.72, 1.39]] as V3[]).map(([a, b, c]): V3 => [a * s, b, s > 0 ? c : 0.77]), lime); for (const s of [-1, 1]) facet(f, [[0, 0.735, 1.41], [0, 0.735, 0.75], [s * 0.43, 0.535, 0.75], [s * 0.43, 0.535, 1.41]], roof, true);
    disc(f, 0, 0.61, 1.395, 0.062, 14, IRON); disc(f, 0, 0.61, 1.398, 0.052, 14, 0xfff0d0, true); f.box(0.007, 0.036, 0.003, 0, 0.61, 1.4, 0x26262a); f.box(0.026, 0.007, 0.003, 0.012, 0.607, 1.4, 0x26262a); tapaBand(f, 0, 0.483, 1.382, 0.7, 0.045, { kind: 'dents', a: P3.paintBlue, b: P3.lashRed }); }
  // dedans : le comptoir rond, ses pyramides ; la balance, la bascule
  f.add(sector(0.2, 0.36, 0.035, 0.12, 0, PI * 2, 16, 'tio'), 0, 0, 0, 0xb08a5a); for (let k = 0; k < 10; k++) { const [x, z] = at((k / 10) * PI * 2, 0.28); heap(up(f, 0.115), x, 0, z, 5, 0.035, [[0xe0a03a, 0xe8b84a], [0x8aa84a, 0x9ab04a], [0xc8583a, 0xd87a4a], [0x8a4a6a, 0x7a3a5a]][k % 4], k); } f.cyl(0.03, 0.05, 0.3, 6, 0, 0.035, 0, lime); f.ball(0.05, 0, 0.36, 0, 0xffe2a0, true);

  // sur le quai, tout autour : les étals tendus vers le train, chacun sa ruse
  const stand = (a: number, c: number, i: number, goods: (g: Lean) => void, o: Parameters<typeof folk>[6]) => { const [x, z] = at(a, 0.87), g = f.sub(x, z, a); g.shell('b', 0.24, 0.075, 0.1, 0, 0.008, 0.03, c); g.box(0.26, 0.01, 0.12, 0, 0.083, 0.03, dark(c, 1.15)); goods(up(g, 0.093)); folk(K, g, 0, -0.06, 0, cloth(3, i + v), o); };
  stand(1.02, 0x9a7a52, 0, (g) => { heap(g, -0.06, 0, 0.03, 6, 0.035, [0xe0a03a, 0xc8583a], 1); heap(g, 0.06, 0, 0.03, 5, 0.03, [0x8aa84a], 2); }, { y: 0.008, L: [-0.05, 0.15, 0.09], R: [0.04, 0.2, 0.1], apron: lime, work: { s: 1, amp: 0.4, freq: 1.1 } });
  stand(1.72, 0x7a8a94, 1, (g) => { fish(g, 0, 0, 0.03, 0.19, 0x4a5a72); fish(g, 0.03, 0.012, 0.06, 0.12, 0x9aa8b0, 0.3); }, { y: 0.008, R: [0.03, 0.21, 0.05], L: [-0.03, 0.17, 0.06], apron: 0x5a7a9a }); { const g = f.sub(...at(1.72, 0.87), 1.72); g.tube([0.02, 0.16, 0.0], [0.06, 0.34, 0.2], 0.005, P0.bamboo, false, 4); rope(g, [0.06, 0.34, 0.2], [0.06, 0.24, 0.22], 0, 0.0025); fish(up(g, 0.2), 0.06, 0, 0.22, 0.1, 0x8a98a4, 1.2); }
  stand(2.5, 0xa86a4a, 2, (g) => { for (let k = 0; k < 6; k++) gourd(g, -0.09 + k * 0.036, 0, 0.03, 1.1, k % 2 ? 0xb0783a : 0x9a6a34); }, { y: 0.008, long: true, L: [-0.07, 0.2, 0.04] }); stand(3.4, 0x9a7a52, 3, (g) => { for (let k = 0; k < 4; k++) bananas(g, -0.08 + k * 0.054, 0, 0.03, 1, k); }, { y: 0.008, apron: lime }); stand(4.2, 0x6a7a5a, 4, (g) => { for (let k = 0; k < 4; k++) g.shell('b', 0.1, 0.016, 0.07, -0.05, k * 0.016, 0.03, [0xc8583a, 0xe8d8b4, 0x3e5f86, 0xe0a03a][k]); g.shell('b', 0.08, 0.03, 0.06, 0.07, 0, 0.03, P3.paintBlue); }, { y: 0.008, long: true, R: [0.06, 0.2, 0.05] });
  stand(5.1, 0x9a7a52, 5, (g) => { for (let k = 0; k < 4; k++) g.add(new THREE.ConeGeometry(0.042, 0.03, 8), -0.075 + k * 0.05, 0.015 + (k % 2) * 0.016, 0.03, k % 2 ? 0xd8c08a : 0xc8a868); }, { y: 0.008, L: [-0.04, 0.2, 0.09], hat: 'brim' });

  // le train : il tourne sans fin. La locomotive et sa poule, le tender, trois wagons de clients
  { const pv = f.w(0, 0, 0), F = f.on(K.turn(pv, [0, 1, 0], 0.2), pv), car = (a: number) => { const [x, z] = at(a, RT); return up(F.sub(x, z, a), 0.022); };
    // (le long de x local, l'avant vers +x)
    const wheels = (g: Lean, xs: number[], r = 0.026) => { for (const x of xs) for (const s of [-1, 1]) g.add(s > 0 ? new THREE.CircleGeometry(r, 7) : new THREE.CircleGeometry(r, 7).rotateY(PI), x, r, s * 0.062, 0x26262a); };
    { const g = car(0.62); g.shell('', 0.27, 0.025, 0.1, 0, 0.034, 0, 0x26262a); wheels(g, [-0.08, 0.0, 0.09], 0.032); g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.17, 8, 1, true).rotateZ(PI / 2), 0.05, 0.1, 0, eng); g.add(new THREE.CircleGeometry(0.041, 8).rotateY(PI / 2), 0.136, 0.1, 0, 0x26262a); g.add(new THREE.CircleGeometry(0.014, 6).rotateY(PI / 2), 0.138, 0.112, 0, 0xffe2a0, true); for (const x of [0.0, 0.07]) g.add(new THREE.CylinderGeometry(0.0425, 0.0425, 0.012, 8, 1, true).rotateZ(PI / 2), x, 0.1, 0, 0xc8a04a);
      g.wall(0.026, 0.014, 0.075, 6, 0.1, 0.135, 0, 0x26262a); g.ball(0.018, 0.045, 0.142, 0, 0xc8a04a); g.shell('tb', 0.1, 0.1, 0.1, -0.085, 0.059, 0, eng); g.box(0.125, 0.012, 0.125, -0.085, 0.2, 0, dark(eng, 0.7)); for (const [a, b] of [[-0.13, 0.045], [-0.13, -0.045], [-0.04, 0.045], [-0.04, -0.045]]) g.shell('tb', 0.01, 0.05, 0.01, a, 0.155, b, eng); facet(g, [[0.135, 0.06, 0.05], [0.18, 0.012, 0], [0.135, 0.06, -0.05]].reverse() as V3[], 0x26262a, true); hen(up(g, 0.148), -0.085, 0, 0, 0xb8683a); }
    { const g = car(0.385); g.shell('b', 0.14, 0.07, 0.1, 0, 0.034, 0, eng); wheels(g, [-0.04, 0.04]); for (let k = 0; k < 4; k++) nut(g, -0.045 + k * 0.03, 0.1, (k % 2 ? 0.02 : -0.02), 1.1); }
    const wagon = (a: number, c: number) => { const g = car(a); g.shell('t', 0.24, 0.05, 0.115, 0, 0.034, 0, c); g.plate(0.23, 0.003, 0.105, 0, 0.05, 0, 0x7a5a3c); g.box(0.246, 0.01, 0.006, 0, 0.076, 0.058, dark(c, 1.25)); wheels(g, [-0.07, 0.07]); g.tube([0.12, 0.045, 0], [0.16, 0.045, 0], 0.007, 0x26262a, false, 3); return up(g, 0.052); };
    { const g = wagon(0.13, 0xb8583a); rider(g, 0.05, 0, 0, cloth(3, 1), { ry: 0, reach: [0.02, 0.06, 0.1] }); rider(g, -0.05, 0, 0, cloth(3, 4), { hat: true, ry: PI, reach: [0.0, 0.07, 0.09] }); basket(g, 0.0, 0, 0.036, 0.022, 0xe0a03a); }
    { const g = wagon(-0.15, 0xd8a83a); for (let k = 0; k < 5; k++) bananas(g, -0.08 + k * 0.04, (k % 2) * 0.014, 0.0, 1.15, k * 0.5); const s = up(g, 0.045); s.shell('b', 0.1, 0.034, 0.05, -0.01, 0, 0, cloth(3, 5)); s.shell('b', 0.08, 0.022, 0.044, 0.08, 0, 0, 0x4a4a52); s.shell('b', 0.032, 0.032, 0.032, -0.078, 0.002, 0, 0xa8744e); s.cone(0.04, 0.026, 6, -0.08, 0.03, 0, 0xd8c08a); }
    { const g = wagon(-0.43, 0x4f7a5a); rider(g, 0.05, 0, 0, cloth(3, 2), { hair: 0xd8d2c8 }); g.tube([0.04, 0.05, 0.02], [0.08, 0.03, 0.05], 0.003, lime, false, 3); g.shell('b', 0.06, 0.008, 0.05, 0.05, 0.01, 0.045, 0xc8583a); rider(g, -0.06, 0, 0, cloth(3, 0), { ry: PI, reach: [-0.04, 0.11, 0.02] }); }
    // (le dernier attelé : un baigneur de tôle, tiré au bout d'une corde, le monsieur qui n'a pas lâché)
    { const g = car(-0.72); g.tube([0.17, 0.055, 0], [0.06, 0.07, 0], 0.004, P0.sennit, false, 3); const h = up(g, 0.045); h.shell('b', 0.1, 0.034, 0.048, -0.02, 0, 0, cloth(3, 3)); h.shell('b', 0.1, 0.022, 0.044, -0.115, 0.012, 0, 0x4a4a52); h.shell('b', 0.032, 0.032, 0.032, 0.045, 0.006, 0, 0xa8744e); h.tube([0.02, 0.02, 0.02], [0.075, 0.03, 0.0], 0.008, 0xa8744e, false, 3); } }
  smokeAt(K, f, 0, 0.93, 0, 1);

  // au passage à niveau du portail : le garde-barrière salue, la file attend un trou
  { const b = f.sub(0.44, 1.36, 0); b.shell('b', 0.02, 0.12, 0.02, 0, 0, 0, IRON); b.tube([0, 0.11, 0], [0.12, 0.4, 0], 0.008, lime, false, 4); for (const t of [0.3, 0.6, 0.9]) b.tube([0.12 * t, 0.11 + 0.29 * t, 0], [0.12 * (t + 0.12), 0.11 + 0.29 * (t + 0.12), 0], 0.0095, 0xb8402a, false, 4); }
  folk(K, f, 0.54, 1.38, PI + 0.4, 0x2e3a52, { hat: 'cap', hatColor: 0x2e3a52, L: [-0.05, 0.22, 0.03], R: [0.03, 0.12, 0.05] }); f.tube([0.6, 0.2, 1.35], [0.63, 0.36, 1.35], 0.004, P0.bamboo, false, 3); facet(f, [[0.63, 0.36, 1.35], [0.62, 0.28, 1.35], [0.72, 0.31, 1.35]], 0xb8402a, true);
  folk(S3, f, 0.06, 1.42, PI, cloth(3, 2), { long: true, L: [-0.06, 0.1, 0.04] }); folk(S3, f, -0.06, 1.44, PI + 0.2, cloth(3, 0), { hat: 'brim' }); kid(K, f, 0.15, 1.44, PI - 0.2, cloth(3, 4), { R: [0.05, 0.2, 0.03] });
  // ceux qui courent après : la monnaie, le chapeau, la dame et son filet à provisions tendu
  for (const [a, r, c, o] of [[-1.05, 1.3, 1, { L: [-0.05, 0.2, 0.08], R: [0.05, 0.2, 0.08] }], [-1.24, 1.29, 4, { L: [-0.06, 0.13, 0.05], R: [0.04, 0.22, 0.06], long: true }], [-1.42, 1.3, 3, { R: [0.03, 0.2, 0.08], L: [-0.04, 0.1, -0.02] }]] as [number, number, number, Parameters<typeof folk>[6]][]) { const [x, z] = at(a, r); folk(S3, f, x, z, a + PI / 2, cloth(3, c), { step: 0.045, y: 0.008, ...o }); }
  { const [x, z] = at(-0.9, 1.31); f.add(new THREE.ConeGeometry(0.036, 0.026, 7), x, 0.24, z, 0xd8c08a, false, 0.4, 0, 0.3); }

  // devant à gauche, la criée : il saluait le train, il a gagné un thon
  { const g = f.sub(-1.08, 1.14, 0.5); g.box(0.12, 0.05, 0.1, 0, 0, -0.14, 0x9a7a52); folk(K, g, 0, -0.14, 0, cloth(3, 5), { y: 0.05, hat: 'top', L: [-0.05, 0.12, 0.06], R: [0.06, 0.25, 0.04], work: { s: 1, amp: 0.4, freq: 1.4 } }); g.cone(0.022, 0.035, 6, 0.065, 0.24, -0.09, 0xc8a04a); g.box(0.34, 0.03, 0.13, 0.02, 0.03, 0.02, 0x9a7a52); for (const s of [-1, 1]) g.box(0.02, 0.03, 0.11, s * 0.13 + 0.02, 0, 0.02, P0.postD); fish(up(g, 0.06), 0.02, 0, 0.02, 0.32, 0x3e4e6a); folk(S3, g, 0.13, 0.17, PI + 0.4, cloth(3, 2), { R: [0.06, 0.24, 0.02], L: [-0.05, 0.12, 0.02] }); folk(S3, g, -0.02, 0.19, PI, cloth(3, 1), { long: true, L: [-0.03, 0.18, 0.02], R: [0.03, 0.18, 0.02] }); folk(S3, g, -0.17, 0.15, PI - 0.5, cloth(3, 0), { hat: 'brim' }); }
  // devant à droite, bas : les cageots, le chien qui choisit, le banc de la dame qui attend l'arrêt depuis ce matin
  { const g = f.sub(1.18, 1.14, -0.7); for (const [x, z, c, k] of [[-0.1, 0, 0xe0a03a, 1], [0.02, 0.02, 0x8aa84a, 2], [0.13, -0.02, 0xc8583a, 3]] as number[][]) { g.shell('b', 0.1, 0.04, 0.08, x, 0, z, 0xb08a5a); heap(up(g, 0.036), x, 0, z, 5, 0.03, [c, dark(c, 1.1)], k); } dog(g, 0.05, 0.17, PI + 0.2, 0x8a5a34); }
  { const g = f.sub(1.36, 0.62, -PI / 2 + 0.4); g.box(0.24, 0.012, 0.07, 0, 0.055, 0, 0x9a7a52); for (const s of [-1, 1]) g.box(0.012, 0.055, 0.06, s * 0.1, 0, 0, IRON); folk(K, g, 0.03, 0, 0, cloth(3, 1), { sit: true, y: 0.067, hair: 0xd8d2c8, long: true, L: [-0.03, 0.14, 0.05], R: [0.03, 0.14, 0.05] }); basket(g, -0.07, 0.067, 0, 0.032, 0x8aa84a); f.tube([1.42, 0, 0.42], [1.42, 0.32, 0.42], 0.008, IRON, false, 4); f.sub(1.42, 0.42, -PI / 2 + 0.6).box(0.13, 0.08, 0.008, 0, 0.27, 0, P3.paintBlue); f.sub(1.42, 0.42, -PI / 2 + 0.6).box(0.08, 0.012, 0.01, 0, 0.305, 0, lime); }
  // au fond, la charrette du coprah et son cheval de bois, les sacs, les cocotiers ; les becs de gaz, les drapeaux
  { const g = f.sub(-1.2, -1.18, 0.8); for (let k = 0; k < 6; k++) g.add(new THREE.DodecahedronGeometry(0.055, 0).scale(1.1, 0.8, 0.8), (k % 3) * 0.1 - 0.1, k > 2 ? 0.105 : 0.04, k > 2 ? 0.01 : 0, k % 2 ? P3.copra : dark(P3.copra, 0.9), false, 0, 0, k); folk(S3, g, 0.02, 0.13, 0, cloth(3, 4), { sit: true, y: 0.03 }); }
  for (const [x, z] of [[-0.62, 1.34], [0.78, 1.26], [1.36, -0.5], [-1.4, 0.4], [-1.36, -0.62], [0.5, -1.38]]) gasLamp(f, x, z, 0.32); colors(f, -0.46, 1.42, 0.6, 3);
  for (const [x, z, h, s, r] of [[1.36, -1.32, 0.9, 1, 2.3], [-1.4, -0.9, 0.76, 2, 0.4], [-0.5, -1.42, 0.7, 3, 1.6]]) cocotier(f, x, z, h, 1390 + s, { lean: 0.05, ry: r }); for (const [x, z, s] of [[-1.42, 0.74, 0.08], [1.42, 0.9, 0.08], [1.4, -0.86, 0.09], [0.86, -1.36, 0.08], [-0.86, -1.38, 0.07]]) fern(f, x, z, s, Math.round(x * 40 + z * 90));

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(1.36, 14).rotateX(-PI / 2), 0, 0.004, 0, pave); q.add(sector(RT - 0.09, RT + 0.09, 0, 0, 0, PI * 2, 14, 't'), 0, 0.012, 0, 0x6a5a48); for (const r of [RT - 0.055, RT + 0.055]) q.add(sector(r - 0.01, r + 0.01, 0, 0, 0, PI * 2, 14, 't'), 0, 0.02, 0, 0xa8aeb2);
  for (let k = 0; k < 8; k++) { const [x, z] = at(((k + 0.5) / 8) * PI * 2, 0.62); q.shell('tb', 0.04, 0.38, 0.04, x, 0.02, z, lime); } q.wall(0.36, 0.36, 0.11, 9, 0, 0.02, 0, 0xc89a4a); tinRoof(q, 0, 0.4, 0, 0, 0.84, 0.22, roof, { far: true }); q.wall(0.37, 0.37, 0.14, 8, 0, 0.56, 0, P3.win, true); tinRoof(q, 0, 0.69, 0, 0, 0.46, 0.17, roof, { far: true }); q.cone(0.085, 0.14, 5, 0, 0.84, 0, dark(roof, 0.86));
  for (const s of [-1, 1]) for (const z of [1.31, 0.84]) q.shell('tb', 0.09, 0.47, 0.09, s * 0.3, 0, z, lime); q.shell('', 0.74, 0.07, 0.6, 0, 0.47, 1.08, lime); facet(q, [[-0.4, 0.54, 1.39], [0.4, 0.54, 1.39], [0, 0.72, 1.39]], lime); for (const s of [-1, 1]) facet(q, [[0, 0.735, 1.41], [0, 0.735, 0.75], [s * 0.43, 0.535, 0.75], [s * 0.43, 0.535, 1.41]], roof, true); q.box(0.09, 0.09, 0.004, 0, 0.565, 1.394, 0xfff0d0, true);
  [1.02, 1.72, 2.5, 3.4, 4.2, 5.1].forEach((a, k) => { const [x, z] = at(a, 0.87), g = q.sub(x, z, a); g.shell('b', 0.24, 0.1, 0.1, 0, 0.008, 0.03, [0xe0a03a, 0x6a7a8a, 0xb0783a, 0xe8c03a, 0x3e5f86, 0xd8c08a][k]); g.shell('b', 0.055, 0.17, 0.045, 0, 0.008, -0.06, cloth(3, k + v)); }); { const g = q.sub(-1.08, 1.14, 0.5); g.shell('b', 0.34, 0.09, 0.12, 0.02, 0, 0.02, 0x4a5a72); for (const [x, z, c] of [[0, -0.14, 5], [0.13, 0.17, 2], [-0.17, 0.15, 0]]) g.shell('b', 0.055, 0.18, 0.045, x, 0, z, cloth(3, c)); }
  for (const [x, z, h, s, r] of [[1.26, -1.26, 0.9, 1, 2.3], [-1.26, -0.9, 0.76, 2, 0.4], [-0.5, -1.27, 0.7, 3, 1.6]]) cocotier(q, x, z, h, 1390 + s, { far: true, lean: 0.03, ry: r, crown: 0.17 }); q.shell('b', 0.3, 0.05, 0.1, 1.18, 0, 1.14, 0xc88a4a, false, 0, -0.7);
}

export const MODELS: MahinaMaquettes = { forum: { size: 3, ages: { 1: lagoon, 2: endlessLine, 3: littleTrain } } };
