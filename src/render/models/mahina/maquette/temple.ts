import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { discWater } from '../../../buildingWater';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { PA } from '../pa';
import { basket, canoeHull, carvedPost, chips, clawSail, cocoLamp, cocotier, facet, fern, gourd, hen, lash, paepae, palmRoof, pod, posts, ribs, soil, soup, starRing, tapaBand, tinRoof, torch, up } from '../pieces';
import { gasLamp, kid, lamp4, lamp5, rope } from './frontForge';

/**
 * Le temple des Mahina (2 × 2) façon maquette (lots 12d et 13e, 24 déc. 2026) : un lieu respecté, sans gag. La même cour pavée
 * de corail, bordée de pierres dressées, et le même ahu de basalte au fond traversent les premiers âges.
 * - Âge 1, le marae et la corde des ancêtres : une longue corde à nœuds, un nœud par génération, part du doyen au pied de l'ahu
 *   et s'enroule dans la cour, de main en main, des plus vieux aux plus jeunes, jusqu'au tout-petit au milieu.
 * - Âge 2, le grand marae et la tour des offrandes : pour les premières récoltes, tout le village dresse une tour de bois
 *   garnie, étage par étage, d'ignames, de fruits, de poissons et de fleurs. Les paniers montent de main en main.
 * - Âge 3, le temple de corail et le tapis de fleurs : de la grille aux marches, un grand tapa de pétales. Le pasteur n'ose
 *   plus sortir.
 * - Âge 4, le centre culturel et le retour de l'ancien : un poteau sculpté, parti au loin dans un musée, revient prendre la
 *   place que les autres lui gardaient.
 * - Âge 5, le dôme des étoiles et la coque du ciel : une demi-coque de nacre penchée vers le ciel, posée sur le vieil ahu. Dedans, le
 *   ciel des navigateurs tourne lentement (le grand hameçon, Matariki, la Croix du Sud) ; devant, une pirogue immobile sur
 *   son bassin noir, où une vieille navigatrice montre une étoile.
 * Le devant (z au-dessus de 0,7, |x| sous 0,85) reste plat : la fête du temple y pose sa table et son chœur (`shows/rite.ts`)
 */
const PI = Math.PI, OLD = 0xd8d2c8, GREY = 0x8a8682;

/** Dallage irrégulier, de (x0, z0) à (x1, z1) : `nx` × `nz` dalles aux joints inégaux, posées à plat en y. 2 triangles par dalle */
export function slabs(f: Lean, x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, y: number, cols: number[], seed: number, o: { gap?: number; skip?: (x: number, z: number) => boolean } = {}) {
  const T: number[][] = cols.map(() => []), w = (x1 - x0) / nx, d = (z1 - z0) / nz, k = 1 - (o.gap ?? 0.055);
  const P = (i: number, j: number): [number, number] => [x0 + i * w + (i % nx ? (H(i * 7 + j, seed) - 0.5) * w * 0.4 : 0), z0 + j * d + (j % nz ? (H(i + j * 11, seed + 1) - 0.5) * d * 0.4 : 0)];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const q = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, mz = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
    if (o.skip?.(mx, mz)) continue;
    const [a, b, c, e] = q.map(([x, z]): V3 => [mx + (x - mx) * k, y, mz + (z - mz) * k]);
    T[Math.floor(H(i * 3 + j * 5, seed + 2) * cols.length)].push(...a, ...b, ...c, ...a, ...c, ...e);
  }
  T.forEach((t, i) => soup(f, t, 0, 0, 0, cols[i]));
}
/** Pierre dressée, un peu penchée, taillée en pointe. 15 triangles */
export function standing(f: Lean, x: number, z: number, r: number, h: number, seed: number, c = P0.basalt) {
  const t = 0.86 + H(seed, 3) * 0.3, k = dark(c, 0.85 + H(seed, 4) * 0.5);
  f.add(new THREE.CylinderGeometry(r * 0.72, r, h, 5, 1, true).translate(0, h / 2, 0), x, 0, z, k, false, (H(seed, 5) - 0.5) * 0.14, 0, H(seed, 6) * 6);
  f.add(new THREE.CylinderGeometry(0, r * 0.72, r * 0.7 * t, 5, 1, true).translate(0, h + r * 0.35 * t, 0), x, 0, z, dark(k, 1.15), false, (H(seed, 5) - 0.5) * 0.14, 0, H(seed, 6) * 6);
}
/** Rang de pierres dressées de `a` à `b` */
export function stoneRow(f: Lean, a: [number, number], b: [number, number], n: number, seed: number, h0 = 0.09, h1 = 0.17, c = P0.basalt) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; standing(f, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.026 + H(i, seed) * 0.008, h0 + (h1 - h0) * H(i, seed + 1), seed + i * 3, c); } }
/** Grand arbre du village : racines en contreforts, branches, voûte de feuilles large et basse ; des oiseaux blancs s'y posent */
export function greatTree(f: Lean, x: number, z: number, s: number, seed: number, leaf = 0x4f7f3c, far = false) {
  const g = f.sub(x, z, 0, s), bark = 0x6e5a46, P: V3[] = [[0, 1.0, 0], [-0.24, 0.86, 0.12], [0.25, 0.88, 0.08], [0.03, 0.84, 0.26], [-0.1, 0.86, -0.24], [0.2, 0.84, -0.2], [-0.3, 0.76, -0.1], [0.12, 0.98, -0.06]];
  if (far) { g.wall(0.045, 0.08, 0.8, 4, 0, 0, 0, bark); g.add(new THREE.IcosahedronGeometry(0.4, 0).scale(1.05, 0.5, 0.95), 0, 0.92, 0, leaf); return; }
  g.wall(0.05, 0.075, 0.5, 6, 0, 0, 0, bark);
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.3; g.tube([Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13], [Math.cos(a) * 0.03, 0.24, Math.sin(a) * 0.03], 0.022, dark(bark, 0.85), false, 4); }
  for (const k of [1, 2, 3, 5]) g.tube([0, 0.44, 0], [P[k][0] * 0.8, P[k][1] - 0.06, P[k][2] * 0.8], 0.022, bark, false, 4);
  g.tube([0, 0.46, 0], [0, 0.94, 0], 0.03, bark, false, 5);
  P.forEach(([a, b, c], k) => g.add(new THREE.IcosahedronGeometry(0.17 + H(k, seed) * 0.04, 0).scale(1.08, 0.62, 1), a, b, c, [leaf, dark(leaf, 0.88), dark(leaf, 1.14)][k % 3], false, 0, 0, k * 2.1));
}
/** Sterne blanche perchée ou en vol (`fly`), tournée vers +x local tourné de `ry`. 6 à 8 triangles */
export function tern(f: Lean, x: number, y: number, z: number, ry: number, fly = false, s = 1) {
  const g = up(f.sub(x, z, ry, s), y), W = 0xf6f3ec;
  facet(g, [[0.04, 0.008, 0], [-0.01, 0.014, -0.012], [-0.05, 0.006, 0], [-0.01, 0.014, 0.012]], W, true);
  if (fly) for (const s2 of [-1, 1]) facet(g, [[0.012, 0.012, 0], [-0.016, 0.012, 0], [-0.03, 0.03, s2 * 0.07]], dark(W, 0.94), true);
  else facet(g, [[0.03, 0.03, 0], [-0.005, 0.034, 0], [-0.03, 0.002, 0], [0.02, 0, 0]], W, true);
}

// ---------- Âge 1 : la corde des ancêtres ----------

/** Planche sculptée (unu) dressée sur l'ahu : panneaux ajourés l'un sur l'autre, losanges de tapa, un oiseau en tête. 64 triangles */
function unu(f: Lean, x: number, y: number, z: number, h: number, c: number) {
  const g = up(f.sub(x, z), y), n = Math.round(h / 0.15), u = h / n;
  for (let i = 0; i < n; i++) {
    g.shell(i ? '' : 'b', 0.066 - i * 0.004, u * 0.62, 0.014, 0, i * u, 0, i % 2 ? dark(c, 0.82) : c); g.shell('tb', 0.03, u * 0.4, 0.012, 0, i * u + u * 0.61, 0, dark(c, 0.62));
    const q = 0.022 - i * 0.001, m = i * u + u * 0.31, l = u * 0.2; facet(g, [[-q, m, 0.0085], [0, m - l, 0.0085], [q, m, 0.0085], [0, m + l, 0.0085]], i % 2 ? P0.tapa : P2.lashRed);
  }
  facet(g, [[0, h - 0.004, 0], [0.034, h + 0.05, 0], [0, h + 0.03, 0], [-0.034, h + 0.05, 0]], c, true); g.box(0.012, 0.024, 0.012, 0, h + 0.02, 0, dark(c, 0.62));
}

function marae(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), coral = [P1.coral, 0xd8ccb4, 0xe2dccc][v], wood = [P1.carved, 0x7a4a34, 0x5e4a38][v], leaf = [0x4f7f3c, 0x5a8a44, 0x47763e][v];
  soil(f, [[0, 0.82, 0.3], [-0.84, 0.3, 0.24], [0.84, -0.4, 0.3], [-0.72, -0.62, 0.3], [0.84, 0.36, 0.22]], P0.sand, 1210);
  // la cour de corail, ses dalles inégales, une dalle de basalte ici et là ; les pierres dressées, l'entrée au milieu
  f.shell('b', 1.34, 0.012, 1.1, 0, 0, 0.11, dark(coral, 0.62)); slabs(f, -0.65, 0.65, -0.42, 0.64, 8, 6, 0.0135, [coral, coral, dark(coral, 0.9), dark(coral, 0.96), dark(coral, 0.8)], 1201);
  for (const s of [-1, 1]) { stoneRow(f, [s * 0.68, -0.34], [s * 0.68, 0.58], 8, 1220 + s, 0.09, 0.18); stoneRow(f, [s * 0.6, 0.67], [s * 0.26, 0.67], 4, 1240 + s, 0.05, 0.1); }
  // l'ahu : trois gradins de basalte, leurs tables de corail, les planches sculptées, les pierres-dossiers des chefs
  paepae(f, 0, -0.68, 1.3, 0.48, 0.09, 1250, { top: coral, step: 0.3 }); paepae(up(f, 0.1), 0, -0.73, 1.06, 0.34, 0.08, 1251, { top: coral, step: false }); paepae(up(f, 0.19), 0, -0.78, 0.84, 0.2, 0.07, 1252, { top: coral, step: false });
  [0.36, 0.45, 0.54, 0.66, 0.54, 0.45, 0.36].forEach((h, k) => unu(f, -0.33 + k * 0.11, 0.27, -0.79, h, k % 2 ? dark(wood, 1.2) : wood));
  for (const [x, h] of [[-0.26, 0.17], [0, 0.22], [0.26, 0.17]]) { f.shell('b', 0.1, h, 0.03, x, 0.012, -0.395, P0.basaltL); f.shell('bd', 0.1, 0.02, 0.09, x, 0.012, -0.34, P0.basalt); }
  for (let k = 0; k < 4; k++) cocoLamp(f, -0.48 + k * 0.32, 0.102, -0.475);
  // les offrandes : la table haute et ses fruits, les palmes posées, les calebasses d'eau
  { const g = f.sub(0.85, 0.36, 0.25); posts(g, 0, 0, 0, 0.18, 0.06, 0.3, { n: 1, t: 0.008 }); g.box(0.26, 0.016, 0.16, 0, 0.3, 0, P0.bamboo); for (const [x, z, c] of [[-0.08, 0.02, 0x9ab04a], [-0.02, -0.04, 0x9ab04a], [0.03, 0.03, 0xe0b84a], [0.09, -0.02, 0x9ab04a]] as V3[]) g.ball(0.026, x, 0.338, z, c); for (let k = 0; k < 7; k++) facet(g, [[-0.13 + k * 0.04, 0.302, 0.084], [-0.1 + k * 0.04, 0.302, 0.084], [-0.115 + k * 0.04, 0.23, 0.09]], k % 2 ? 0x6f8f44 : 0x5e8038, true); tapaBand(g, 0, 0.296, 0.082, 0.24, 0.022); basket(g, -0.05, 0, 0.13, 0.035, 0x8a9a4a); gourd(g, 0.07, 0, 0.14, 1.2); gourd(g, 0.12, 0, 0.09, 0.9, 0x9a6a34); }

  // la corde : une spirale, chacun tourné vers le dedans ; les hanches et les tailles rapetissent, les cheveux noircissent
  const W: [number, number, number, number, FolkO?][] = [
    // [x, z, taille, teinte, le reste]
    [0.12, -0.27, 1, 0, { sit: true, y: 0.035, hair: OLD, beard: [OLD, 0.045] }], [0.34, -0.2, 1, 3, { hair: OLD, long: true }], [0.52, -0.03, 1, 1, { hair: GREY, beard: [GREY, 0.03] }], [0.56, 0.2, 1, 4], [0.44, 0.4, 1, 2, { long: true }],
    [0.2, 0.5, 1, 5], [-0.06, 0.52, 0.98, 1, { long: true }], [-0.33, 0.43, 0.94, 3], [-0.48, 0.24, 0.9, 0], [-0.49, 0.05, 0.85, 2, { long: true }], [-0.37, -0.13, 0.8, 4], [-0.17, -0.12, 0.74, 1], [-0.02, 0.0, 0.66, 5, { long: true }],
  ];
  const CORD = 0xf0dca8, TIE = [P2.lashRed, P0.tapaBlack, P2.lashRed, P0.tapaBrown], hands: [V3, V3][] = [];
  W.forEach(([x, z, k, c, o = {}], i) => {
    const a = W[Math.max(0, i - 1)], b = W[i + 1] ?? [0.05, 0.13], ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), y0 = o.y ?? 0, y = 0.014 / k + y0, hy = y + (o.sit ? 0.075 : 0.125), g = f.sub(x, z, ry, k);
    folk(K, g, 0, 0, 0, cloth(1, c), { ...o, y, L: [-0.05, hy, 0.05], R: [0.05, hy, 0.05] });
    const at = (u: number): V3 => { const q = g.w(u, hy, 0.054); return [q[0], q[1] - 0.012, q[2]]; }; hands.push([at(-0.05), at(0.05)]);
  });
  // (le tout-petit, assis au milieu, tient le bout ; devant lui, la corde encore sans nœuds, pour ceux qui viendront)
  { const g = f.sub(0.07, 0.17, 2.6, 0.56); folk(K, g, 0, 0, 0, P0.tapa, { sit: true, y: 0.03, L: [-0.03, 0.12, 0.055], R: [0.03, 0.12, 0.055] }); const q = g.w(0, 0.12, 0.06); hands.push([[q[0], q[1] - 0.012, q[2]], [q[0], q[1] - 0.012, q[2]]]); f.box(0.2, 0.004, 0.17, 0.07, 0.0145, 0.17, P1.mat); f.add(new THREE.TorusGeometry(0.03, 0.009, 3, 9).rotateX(PI / 2), 0.14, 0.024, 0.13, CORD); }
  hands.forEach(([a, b], i) => {
    f.tube(a, b, 0.0105, CORD, false, 4); const n = hands[i + 1]?.[0]; if (!n) return;
    const m: V3 = [(b[0] + n[0]) / 2, (b[1] + n[1]) / 2 - 0.022, (b[2] + n[2]) / 2]; f.tube(b, m, 0.0105, CORD, false, 4); f.tube(m, n, 0.0105, CORD, false, 4);
    f.add(new THREE.OctahedronGeometry(0.024), m[0], m[1], m[2], TIE[(i + 1) % 4], false, 0, 0, i); facet(f, [[m[0] - 0.012, m[1] - 0.01, m[2]], [m[0] + 0.012, m[1] - 0.01, m[2]], [m[0], m[1] - 0.066, m[2]]], i % 2 ? P0.tapa : P2.lashRed, true);
  });
  // (elle vient de l'ahu : le premier bout est noué au pied de la grande planche)
  rope(f, [0, 0.29, -0.7], [0.03, 0.12, -0.42], 0.01, 0.0095, CORD); rope(f, [0.03, 0.12, -0.42], hands[0][0], 0.01, 0.0095, CORD);

  // le tambour qui bat les générations, celui qui les dit debout au pied de l'ahu, celle qui balaie les feuilles
  { const g = f.sub(-0.52, -0.3, 0.9); g.wall(0.04, 0.046, 0.2, 8, 0, 0.012, 0.09, wood); for (const y of [0.05, 0.12]) g.wall(0.046, 0.048, 0.014, 8, 0, y, 0.09, P0.tapa); g.add(new THREE.CircleGeometry(0.041, 8).rotateX(-PI / 2), 0, 0.213, 0.09, P0.tapa); for (let k = 0; k < 6; k++) { const a = k * 1.05; g.tube([Math.sin(a) * 0.043, 0.2, 0.09 + Math.cos(a) * 0.043], [Math.sin(a + 0.4) * 0.047, 0.13, 0.09 + Math.cos(a + 0.4) * 0.047], 0.003, P0.sennit, false, 3); } folk(K, g, 0, 0, 0, cloth(1, 2), { y: 0.014, L: [-0.03, 0.21, 0.07], R: [0.04, 0.24, 0.07], work: { s: 1, amp: 0.3, freq: 0.5 } }); }
  folk(K, f, 0.5, -0.32, -0.5, P0.tapa, { y: 0.014, hair: GREY, L: [-0.05, 0.14, 0.05], R: [0.07, 0.17, 0.06], long: true }); f.tube([0.5, 0.014, -0.23], [0.55, 0.3, -0.26], 0.0055, wood, false, 4);
  { const g = folk(K, f, -0.86, -0.18, 0.7, cloth(1, 5), { L: [-0.02, 0.1, 0.06], R: [0.03, 0.14, 0.05], long: true }); g.tube([0.04, 0.18, 0.04], [-0.05, 0.03, 0.1], 0.0045, P0.bamboo, false, 4); g.cone(0.024, 0.05, 5, -0.055, 0, 0.105, P0.thatch); } for (let k = 0; k < 4; k++) f.box(0.02, 0.003, 0.012, -0.78 + H(k, 61) * 0.14, 0.001, -0.12 + H(k, 62) * 0.14, k % 2 ? 0x8a8a3e : 0xa87a3a, false, 0, k);

  // le grand arbre du lieu et ses sternes blanches ; deux tournent au-dessus de l'ahu
  greatTree(f, -0.78, -0.62, 0.84, 1260, leaf); for (const [x, y, z, r] of [[-0.7, 0.9, -0.42, 0.4], [-0.78, 0.98, -0.62, 1.2]]) tern(f, x, y, z, r);
  { const pv = f.w(0.1, 1.05, -0.52), F = f.on(K.turn(pv, [0, 1, 0], -0.22), pv); for (const [a, y] of [[0, 0], [2.2, 0.08]]) tern(F, 0.1 + Math.cos(a) * 0.3, 1.05 + y, -0.52 + Math.sin(a) * 0.3, -a + PI / 2, true, 1.25); }
  for (const [x, z] of [[-0.93, -0.36], [-0.7, -0.88]]) { f.wall(0.009, 0.012, 0.27, 5, x, 0, z, wood); facet(f, [[x, 0.25, z + 0.014], [x, 0.09, z + 0.02], [x + 0.07, 0.09, z + 0.02], [x + 0.07, 0.25, z + 0.014]], P0.tapa, true); }
  // à droite, la pirogue des grandes traversées, à l'abri sous ses palmes, proue levée vers l'entrée
  { const g = f.sub(0.86, -0.42, PI / 2); soil(g, [[0, 0, 0.2]], P0.sand, 1270); for (const x of [-0.17, 0.17]) { g.shell('b', 0.03, 0.05, 0.16, x, 0, 0, P0.postD); } canoeHull(g, 0, 0.05, 0, 0.66, 0.05, 0.075, wood, { sheer: 0.07 }); for (const s of [-1, 1]) { g.tube([s * 0.31, 0.15, 0], [s * 0.36, 0.28, 0], 0.01, dark(wood, 0.8), false, 5); lash(g, [s * 0.31, 0.15, 0], [s * 0.36, 0.28, 0], 0.5, 0.012, [P0.tapa, P2.lashRed, P0.tapa]); } posts(g, 0, 0, 0, 0.3, 0.095, 0.26, { n: 1, t: 0.009 }); palmRoof(g, 0, 0.25, 0, 0.3, 0.13, 0.13, { segs: 3, rows: 3 }); }
  // à gauche, le petit fare des gardiens, sa natte, le gardien assis
  { const g = f.sub(-0.84, 0.3, PI / 2); paepae(g, 0, 0, 0.36, 0.28, 0.035, 1280, { step: false }); const u = up(g, 0.045); pod(u, 0, 0, -0.02, 0.12, [[0.095, 0], [0.095, 0.15]], P1.mat, { segs: 3 }); tapaBand(u, 0, 0.11, 0.077, 0.13, 0.026); u.plate(0.055, 0.1, 0.006, 0, 0, 0.076, dark(P0.postD, 0.7)); posts(u, 0, 0, 0, 0.14, 0.13, 0.15, { n: 2, t: 0.008 }); palmRoof(u, 0, 0.14, 0, 0.14, 0.17, 0.17, { segs: 4, rows: 4 }); }
  { const g = f.sub(-0.8, 0.55, 0.5); g.box(0.13, 0.004, 0.11, 0, 0.001, 0, P1.mat); folk(K, g, 0, 0, 0, cloth(1, 3), { sit: true, y: 0.02, hair: GREY }); }
  // l'entrée (dégagée devant : c'est là que se tient le rite, voir shows/rite.ts) : deux gardiens sculptés, sobres, et leurs torches ; ceux qui arrivent se découvrent et pendent leur chapeau
  for (const s of [-1, 1]) { carvedPost(f, s * 0.19, 0, 0.67, 0.34, 0.02, { c: wood, face: true }); torch(f, s * 0.97, 0, s < 0 ? 0.7 : 0.76, 0.26); f.wall(0.045, 0.026, 0.05, 6, s * 0.57, 0.1, -0.5, P0.basaltL); f.cone(0.036, 0.11, 5, s * 0.57, 0.135, -0.5, P0.fire, 'neon'); f.wall(0.036, 0.022, 0.035, 6, s * 0.3, 0.012, 0.6, P0.basaltL); f.cone(0.028, 0.08, 5, s * 0.3, 0.035, 0.6, P0.fire, 'neon'); }
  folk(K, f, 0.9, 0.73, PI + 0.2, cloth(1, 4), { L: [-0.03, 0.18, 0.05], R: [0.03, 0.18, 0.05] }); folk(K, f.sub(0.88, 0.86, PI - 0.1, 0.72), 0, 0, 0, cloth(1, 1), { L: [-0.05, 0.13, 0.03] });
  f.tube([0.9, 0, 0.62], [0.9, 0.2, 0.62], 0.008, P0.postD, false, 4); f.tube([0.82, 0.18, 0.62], [0.98, 0.18, 0.62], 0.006, P0.postD, false, 4); for (const x of [0.84, 0.96]) { f.add(new THREE.CylinderGeometry(0.034, 0.034, 0.005, 8).rotateX(PI / 2 - 0.2), x, 0.145, 0.632, 0xd8c08a); f.add(new THREE.CylinderGeometry(0.012, 0.019, 0.02, 6).rotateX(PI / 2 - 0.2), x, 0.147, 0.644, 0xd8c08a); }
  // les cordylines du lieu, les fougères, les cocotiers
  for (const [x, z, s, c] of [[-0.72, -0.4, 0.09, 0x8a3a3a], [0.72, -0.36, 0.09, 0x8a3a3a], [-0.95, 0.06, 0.07, 0x5e8f3e], [0.93, 0.08, 0.08, 0x5e8f3e], [0.76, 0.66, 0.06, 0x8a3a3a], [-0.7, 0.68, 0.06, 0x8a3a3a]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c);
  cocotier(f, -0.92, 0.86, 0.62, 1291, { lean: 0.07, ry: 2.6 });

  if (!K.far) return;
  const q = new Lean(K.far()); q.shell('b', 1.34, 0.014, 1.1, 0, 0, 0.11, coral); for (const s of [-1, 1]) { q.shell('b', 0.04, 0.12, 0.96, s * 0.68, 0, 0.12, P0.basalt); q.shell('b', 0.38, 0.07, 0.04, s * 0.43, 0, 0.67, P0.basalt); carvedFar(q, s * 0.19, 0.67, wood); }
  paepae(q, 0, -0.68, 1.3, 0.48, 0.09, 0, { top: coral, far: true }); paepae(up(q, 0.09), 0, -0.73, 1.06, 0.34, 0.09, 0, { top: coral, far: true }); paepae(up(q, 0.18), 0, -0.78, 0.84, 0.2, 0.08, 0, { top: coral, far: true }); [0.38, 0.47, 0.56, 0.7, 0.56, 0.47, 0.38].forEach((h, k) => q.shell('b', 0.06, h, 0.014, -0.33 + k * 0.11, 0.26, -0.79, k % 2 ? dark(wood, 1.2) : wood));
  greatTree(q, -0.72, -0.6, 0.78, 0, leaf, true); { const g = q.sub(0.86, -0.42, PI / 2); palmRoof(g, 0, 0.25, 0, 0.3, 0.13, 0.13, { far: true }); canoeHull(g, 0, 0.05, 0, 0.66, 0.05, 0.075, wood, { far: true, sheer: 0.07 }); } palmRoof(q, -0.84, 0.17, 0.3, 0.14, 0.17, 0.17, { ry: PI / 2, far: true }); pod(q, -0.84, 0, 0.3, 0.12, [[0.1, 0], [0.1, 0.17]], P1.mat, { segs: 2, ry: PI / 2 });
  for (const [x, z, , c] of W.filter((_, i) => i % 2 === 0)) q.shell('b', 0.055, 0.15, 0.04, x, 0.01, z, cloth(1, c)); cocotier(q, -0.81, 0.81, 0.62, 1291, { far: true, lean: 0.03, crown: 0.14 }); posts(q, 0.85, 0, 0.36, 0.12, 0.07, 0.3, { n: 1, t: 0.008 }); q.box(0.26, 0.03, 0.16, 0.85, 0.3, 0.36, 0x9ab04a);
}
const carvedFar = (q: Lean, x: number, z: number, c: number) => q.wall(0.02, 0.024, 0.4, 4, x, 0, z, c);

// ---------- Ce que partagent les âges 2 à 4 ----------

const HOAR = 0xf2eee4, WHITE = 0xfaf6ea, PETAL = [WHITE, 0xf2c84a, 0xd8503a, 0xe88aa0];
/** Un ancien : `folk` coiffé de blanc, sa barbe (`mahinaLook` noircit tous les cheveux clairs) ; `bun` : une ancienne et son chignon */
export function elder(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO & { bun?: boolean } = {}): Lean {
  const y = (o.y ?? 0) + (o.sit ? 0.012 : 0.07), g = folk(K, f, x, z, ry, c, { ...o, beard: o.bun ? undefined : o.beard ?? [HOAR, 0.032] });
  g.shell('b', 0.0385, 0.017, 0.0385, 0, y + 0.099, 0, HOAR); g.shell('bf', 0.0385, 0.034, 0.01, 0, y + 0.068, -0.0155, HOAR);
  if (o.bun) g.add(new THREE.OctahedronGeometry(0.0165), 0, y + 0.122, -0.013, HOAR);
  return g;
}
/** De loin : un habitant en un bloc et sa tête. 20 triangles */
export const dot = (q: Lean, x: number, y: number, z: number, c: number, h = 0.14, hair = 0x2a221e) => { q.shell('b', 0.055, h, 0.042, x, y, z, c); q.shell('b', 0.036, 0.036, 0.036, x, y + h, z, hair); };
/** Chien assis, bien droit, le museau levé vers ce qu'il regarde (+z local). 70 triangles */
export function sitDog(f: Lean, x: number, z: number, ry: number, c = 0xb8865a, y = 0) {
  const g = up(f.sub(x, z, ry), y), d = dark(c, 0.72); g.add(new THREE.OctahedronGeometry(0.03).scale(0.8, 0.85, 1), 0, 0.022, -0.012, c); g.add(new THREE.CylinderGeometry(0.013, 0.021, 0.05, 5, 1, true).rotateX(0.25), 0, 0.045, 0.008, c);
  for (const s of [-1, 1]) { g.shell('tb', 0.01, 0.045, 0.01, s * 0.011, 0, 0.022, c); g.box(0.007, 0.016, 0.007, s * 0.0125, 0.092, 0.006, d); } g.add(new THREE.BoxGeometry(0.027, 0.026, 0.028).rotateX(-0.45), 0, 0.082, 0.016, c); g.add(new THREE.BoxGeometry(0.014, 0.012, 0.018).rotateX(-0.45), 0, 0.087, 0.036, d);
  g.tube([0, 0.012, -0.036], [0.012, 0.034, -0.062], 0.005, d, false, 3);
}
/** Fleur, fruit ou galet : un octaèdre. 8 triangles */
const ball = (f: Lean, x: number, y: number, z: number, r: number, c: number, sy = 1, sx = 1) => f.add(new THREE.OctahedronGeometry(r).scale(sx, sy, 1), x, y + r * sy * 0.8, z, c, false, 0, 0, x * 11 + z * 7);
/** Guirlande de fleurs qui pend de `a` à `b` */
export function garland(f: Lean, a: V3, b: V3, sag: number, n: number, cols: number[] = PETAL, r = 0.0125) {
  for (let k = 0; k <= n; k++) { const t = k / n; f.add(new THREE.OctahedronGeometry(r), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, cols[k % cols.length], false, 0, 0, k); }
}

// ---------- Âge 2 : la tour des offrandes ----------

/** Grand poteau rouge de l'ahu (pou) : fût à pans gravés, ligatures, tête de gardien sobre aux yeux de nacre. 90 triangles */
function pou(f: Lean, x: number, y: number, z: number, h: number, c: number, w = 0.056) {
  const g = up(f.sub(x, z), y), d = dark(c, 0.66); g.shell('tb', w, h, w * 0.8, 0, 0, 0, c); for (const t of [0.2, 0.46, 0.72]) { const m = h * t, l = h * 0.09, q = w * 0.34, e = w * 0.41; facet(g, [[-q, m + l, e], [-q, m + l * 0.4, e], [0, m - l, e], [0, m - l * 0.4, e]], P1.nacre); facet(g, [[0, m - l * 0.4, e], [0, m - l, e], [q, m + l * 0.4, e], [q, m + l, e]], P1.nacre); }
  for (const [t, k] of [[0.06, P2.lashBlack], [0.33, P2.lashBlack], [0.59, P2.lashBlack], [0.9, P2.lashBlack]]) g.shell('tb', w * 1.12, h * 0.035, w * 0.92, 0, h * t, 0, k);
  g.shell('b', w * 1.25, w * 1.05, w * 1.05, 0, h, 0, d); g.cone(w * 0.72, w * 0.7, 4, 0, h + w * 1.05, 0, c); for (const s of [-1, 1]) g.plate(w * 0.24, w * 0.24, 0.003, s * w * 0.28, h + w * 0.45, w * 0.53, P1.nacre);
}
/** Les étages de la tour : hauteur du plancher, demi-côté */
const LV: [number, number][] = [[0.05, 0.36], [0.27, 0.29], [0.475, 0.22], [0.665, 0.155], [0.835, 0.095]];

function firstFruits(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), coral = [P1.coral, 0xd8ccb4, 0xe2dccc][v], red = [PA.red, 0x8a4a2a, 0x7e3324][v], leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], TZ = 0.02;
  soil(f, [[0, 0.8, 0.32], [-0.84, 0.3, 0.2], [0.8, 0.34, 0.24]], P0.sand, 2310);
  // la grande cour de corail et ses pierres dressées ; l'ahu à trois gradins, les cinq grands poteaux rouges, les planches sculptées
  f.shell('b', 1.56, 0.012, 1.1, 0, 0, 0.11, dark(coral, 0.62)); slabs(f, -0.76, 0.76, -0.42, 0.64, 8, 6, 0.0135, [coral, coral, dark(coral, 0.9), dark(coral, 0.96), P0.basaltL], 2301, { skip: (x, z) => Math.abs(x) < 0.3 && Math.abs(z - TZ) < 0.3 });
  for (const s of [-1, 1]) stoneRow(f, [s * 0.82, -0.32], [s * 0.82, 0.6], 7, 2320 + s, 0.1, 0.19);
  paepae(f, 0, -0.7, 1.66, 0.46, 0.1, 2350, { top: coral, step: false }); paepae(up(f, 0.112), 0, -0.75, 1.36, 0.32, 0.09, 2351, { top: coral, step: false }); paepae(up(f, 0.214), 0, -0.8, 1.08, 0.2, 0.08, 2352, { top: coral, step: false });
  [0.46, 0.6, 0.78, 0.6, 0.46].forEach((h, k) => pou(f, -0.46 + k * 0.23, 0.306, -0.8, h, red)); for (let k = 0; k < 4; k++) if (k % 3 === 0) unu(f, -0.345 + k * 0.23, 0.306, -0.8, 0.3, P1.carved);
  for (const s of [-1, 1]) { f.wall(0.05, 0.028, 0.055, 6, s * 0.68, 0.112, -0.56, P0.basaltL); f.cone(0.04, 0.12, 5, s * 0.68, 0.15, -0.56, P0.fire, 'neon'); torch(f, s * 0.95, 0, 0.72, 0.28); }

  // la tour : quatre grandes perches liées en tête, cinq planchers frangés de feuilles, une offrande par étage
  const g = up(f.sub(0, TZ), 0.012), FR: number[] = [], FR2: number[] = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) { g.tube([a * 0.405, 0, b * 0.405], [-a * 0.045, 1.17, -b * 0.045], 0.0125, P0.post, false, 5); lash(g, [a * 0.405, 0, b * 0.405], [-a * 0.045, 1.17, -b * 0.045], 0.36, 0.0125); }
  g.wall(0.03, 0.034, 0.05, 6, 0, 1.02, 0, P2.lashRed);
  LV.forEach(([y, h], k) => {
    const e = h + 0.055; g.shell(k ? '' : 'b', e * 2, 0.014, e * 2, 0, y, 0, k % 2 ? P0.bamboo : 0xa8925a); if (!k) g.shell('tb', e * 2 - 0.04, y, e * 2 - 0.04, 0, 0, 0, P0.basalt);
    { const m = [0x6e5238, 0x86963e, 0xc8922e, 0xb8684c, 0xe8d8c0][k], hh = [0.062, 0.06, 0.066, 0.05, 0.03][k]; g.add(new THREE.CylinderGeometry((h - 0.045) * 1.3, (h + 0.004) * 1.414, hh, 4, 1).rotateY(PI / 4), 0, y + 0.014 + hh / 2, 0, m); }
    for (let s = 0; s < 4; s++) {
      const q = up(g.sub(0, 0, (s * PI) / 2), y + 0.014), n = Math.max(4, Math.round((e * 2) / 0.052)), c = Math.cos((s * PI) / 2), m = Math.sin((s * PI) / 2);
      for (let i = 0; i < n; i++) { const u0 = -e + (i * 2 * e) / n, u1 = u0 + (2 * e) / n, d = 0.045 + H(i + s * 9, k + 41) * 0.03, z = e + 0.002, P = (u: number, yy: number): number[] => [u * c + z * m, yy, -u * m + z * c]; (i % 2 ? FR : FR2).push(...P(u0, y + 0.012), ...P((u0 + u1) / 2, y - d), ...P(u1, y + 0.012)); }
      const N = [7, 6, 5, 4, 3][k];
      for (let i = 0; i < N; i++) {
        const u = -h + ((i + 0.5) * 2 * h) / N; if (!s && !i && k < 4) continue;
        if (k === 0) { if (i % 2) ball(q, u, 0, h + 0.005, 0.05, 0x8a6a4a, 0.8, 0.75); else { ball(q, u, 0, h, 0.043, 0xa87060, 0.95); q.add(new THREE.ConeGeometry(0.034, 0.05, 4, 1, true).rotateX(PI), u, 0.082, h, 0x5e8f3e); } }
        else if (k === 1) ball(q, u, 0, h, 0.043, i % 3 ? 0xa8be52 : 0x8aa840, 1.05);
        else if (k === 2) q.add(new THREE.CylinderGeometry(0.014, 0.036, 0.085, 5), u, 0.042, h, (i + s) % 2 ? 0xe8b83a : 0xd8863a);
        else if (k === 3) { ball(q, u, 0, h, 0.031, [0xd8503a, 0xf2c84a][i % 2]); facet(q, [[u - 0.016, -0.012, e + 0.006], [u, -0.105, e + 0.006], [u + 0.016, -0.012, e + 0.006]], i % 2 ? 0x8fb0c4 : 0xc87a5a); facet(q, [[u, -0.095, e + 0.006], [u - 0.014, -0.125, e + 0.006], [u + 0.014, -0.125, e + 0.006]], i % 2 ? 0x6f8fa4 : 0xa85a42); }
        else ball(q, u, 0, h, 0.026, PETAL[(i + s) % 4]);
      }
    }
  });
  soup(g, FR, 0, 0, 0, leaf); soup(g, FR2, 0, 0, 0, dark(leaf, 0.8));
  // en haut, les premières palmes et les fleurs blanches, que pose la doyenne des grimpeuses ; les lampes des quatre coins
  for (let k = 0; k < 7; k++) { const a = k * 0.9; facet(g, [[0, 1.16, 0], [Math.cos(a + 0.25) * 0.09, 1.235, Math.sin(a + 0.25) * 0.09], [Math.cos(a) * 0.17, 1.19, Math.sin(a) * 0.17], [Math.cos(a - 0.25) * 0.09, 1.235, Math.sin(a - 0.25) * 0.09]], k % 2 ? leaf : dark(leaf, 1.2), true); } for (let k = 0; k < 6; k++) ball(g, Math.cos(k * 1.05) * 0.04, 1.165 + (k % 2) * 0.025, Math.sin(k * 1.05) * 0.04, 0.026, k % 3 ? WHITE : 0xd8503a);
  for (const [k, s] of [[1, 1], [2, 1], [3, 1], [1, -1]]) { const [y, h] = LV[k]; g.box(0.02, 0.022, 0.02, s * (h + 0.04), y + 0.014, h + 0.04, 0x6a4a2a); g.cone(0.021, 0.062, 5, s * (h + 0.04), y + 0.034, h + 0.04, P0.fire, 'neon'); }
  for (const s of [-1, 1]) torch(f, s * 0.47, 0.012, 0.47, 0.22);
  // les paniers montent de main en main, le long du coin gauche
  const pass = (x: number, y: number, z: number, c: number, hold: boolean, o: FolkO = {}) => { const h = folk(K, g, x, z, 0.1, cloth(2, c), hold ? { y, L: [-0.028, 0.19, 0.055], R: [0.028, 0.19, 0.055], ...o } : { y, L: [-0.03, 0.07, 0.07], R: [0.03, 0.07, 0.07], ...o }); if (hold) basket(h, 0, y + 0.185, 0.055, 0.03, [0x9ab04a, 0xe8b83a, 0xd8503a][c % 3]); };
  pass(-0.33, 0.064, 0.375, 1, true, { L: [-0.028, 0.255, 0.055], R: [0.028, 0.255, 0.055] }); pass(-0.255, 0.284, 0.31, 2, false, { L: [-0.03, 0.34, 0.07], R: [0.03, 0.34, 0.07] }); pass(-0.175, 0.489, 0.24, 4, true, { L: [-0.028, 0.675, 0.05], R: [0.028, 0.675, 0.05] }); pass(-0.1, 0.679, 0.175, 0, false, { L: [-0.03, 0.735, 0.07], R: [0.03, 0.735, 0.07] });
  folk(K, g, 0.0, 0.085, 0, WHITE, { y: 0.849, long: true, L: [-0.03, 1.08, 0.02], R: [0.035, 1.09, 0.015] });

  // ceux d'en bas : la file des paniers, ceux qui portent le régime de fe'i, le thon ; à gauche, on tresse la guirlande de la fête
  { const h = folk(K, f, -0.42, 0.53, 2.5, cloth(2, 3), { y: 0.014, L: [-0.028, 0.2, 0.05], R: [0.028, 0.2, 0.05] }); basket(h, 0, 0.2, 0.05, 0.034, 0xe8b83a); } { const h = folk(K, f, -0.62, 0.6, 1.9, cloth(2, 5), { y: 0.014, long: true, L: [-0.028, 0.12, 0.06], R: [0.028, 0.12, 0.06] }); basket(h, 0, 0.1, 0.07, 0.034, 0x9ab04a); }
  { const h = f.sub(0.6, 0.18, 0.35); for (const s of [-1, 1]) folk(K, h, 0, s * 0.15, PI, cloth(2, s + 2), { y: 0.014, step: 0.03, R: [0.034, 0.155, 0.02] }); h.tube([-0.036, 0.166, -0.24], [-0.036, 0.166, 0.24], 0.0075, P0.postD, false, 4); h.add(new THREE.CylinderGeometry(0.055, 0.022, 0.13, 6), -0.036, 0.09, 0, 0xd8863a); h.wall(0.045, 0.057, 0.03, 6, -0.036, 0.12, 0, 0xe8b83a); h.cone(0.024, 0.045, 5, -0.036, 0.0, 0, 0x8a3a4a); }
  { const h = f.sub(-0.6, 0.12, 0.2); h.box(0.26, 0.004, 0.4, 0, 0.0135, 0, P1.mat); elder(K, h, -0.02, -0.12, 0.3, cloth(2, 0), { sit: true, y: 0.03, bun: true, L: [-0.02, 0.07, 0.07], R: [0.03, 0.08, 0.06] }); folk(K, h, 0.02, 0.13, PI - 0.3, cloth(2, 4), { sit: true, y: 0.03, long: true, L: [-0.03, 0.08, 0.06], R: [0.02, 0.07, 0.07], work: { s: -1, amp: 0.25, freq: 1.4 } }); garland(h, [0.0, 0.085, -0.05], [0.01, 0.085, 0.06], 0.02, 6); for (let k = 0; k < 9; k++) { const a = k * 0.78, q = 0.05 + k * 0.004; h.add(new THREE.OctahedronGeometry(0.0125), 0.09 + Math.cos(a) * q, 0.026, Math.sin(a) * q, PETAL[k % 4]); } basket(h, -0.1, 0.014, 0.02, 0.036, 0xe88aa0); }
  // au premier rang : les enfants assis, l'une chuchote à l'oreille de l'autre, et le chien, bien droit, les yeux sur les poissons
  { const h = up(f, 0.014); kid(K, h, 0.1, 0.56, PI, cloth(2, 1), { sit: true, y: 0.02 }); kid(K, h, 0.185, 0.565, -2.2, cloth(2, 5), { sit: true, y: 0.02, long: true, R: [0.02, 0.115, 0.05], L: [-0.01, 0.115, 0.055] }); kid(K, h, 0.42, 0.52, PI + 0.4, cloth(2, 3), { sit: true, y: 0.02, L: [-0.04, 0.2, 0.06] }); sitDog(h, 0.3, 0.555, PI + 0.25); }
  // les tambours de l'ahu, le doyen qui attend de dire les mots, le grand arbre rouge du rivage
  for (const [x, z, h] of [[-0.62, -0.32, 0.2], [-0.5, -0.36, 0.26]]) { f.wall(0.038, 0.045, h, 8, x, 0.012, z, P1.carved); f.add(new THREE.CircleGeometry(0.039, 8).rotateX(-PI / 2), x, h + 0.013, z, P0.tapa); f.wall(0.047, 0.047, 0.014, 8, x, 0.05, z, P2.lashRed); } folk(K, f, -0.6, -0.22, PI + 0.2, cloth(2, 2), { y: 0.014, L: [-0.03, 0.22, 0.07], R: [0.04, 0.26, 0.07], work: { s: 1, amp: 0.35, freq: 0.9 } });
  { const h = elder(K, f, 0.52, -0.36, -0.35, P0.tapa, { y: 0.014, skirt: P0.tapa, L: [-0.05, 0.14, 0.05], R: [0.055, 0.15, 0.04] }); h.tube([0.055, 0.014, 0.045], [0.055, 0.29, 0.04], 0.006, P1.carvedD, false, 4); ball(h, 0.055, 0.28, 0.04, 0.014, P1.nacre); }
  greatTree(f, -0.84, -0.4, 0.7, 2360, leaf); for (let k = 0; k < 14; k++) { const a = H(k, 2361) * 6.3, d = 0.06 + H(k, 2362) * 0.17; ball(f, -0.84 + Math.cos(a) * d, 0.7 - d * 0.55, -0.4 + Math.sin(a) * d, 0.021, k % 3 ? 0xc8402c : 0xd8604a, 0.7); }
  // la pirogue des îlots, encore pleine de fruits
  { const h = f.sub(0.92, -0.06, PI / 2 + 0.05); canoeHull(h, 0, 0.012, 0, 0.62, 0.05, 0.07, 0x7a5a40, { sheer: 0.06 }); for (let k = 0; k < 7; k++) ball(h, -0.17 + k * 0.055, 0.05, (k % 2 - 0.5) * 0.03, 0.028, [0x9ab04a, 0xe8b83a, 0x7a5a3e][k % 3]); } folk(K, f, 0.86, 0.36, PI - 0.3, cloth(2, 0), { L: [-0.03, 0.1, 0.06], R: [0.03, 0.1, 0.06] }); ball(f, 0.848, 0.1, 0.295, 0.034, 0x9ab04a);
  for (const [x, z, s, c] of [[-0.95, 0.06, 0.08, 0x8a3a3a], [0.93, 0.56, 0.06, 0x5e8f3e], [-0.92, 0.5, 0.07, 0x5e8f3e], [0.72, -0.34, 0.08, 0x8a3a3a]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c); cocotier(f, 0.9, -0.56, 0.8, 2391, { lean: 0.02, ry: 0.4, leaf, crown: 0.18 }); cocotier(f, -0.93, 0.88, 0.56, 2392, { lean: 0.04, ry: 2.6, leaf, crown: 0.17 });

  if (!K.far) return;
  const q = new Lean(K.far()), t = up(q.sub(0, TZ), 0.012); q.shell('b', 1.56, 0.014, 1.1, 0, 0, 0.11, coral); for (const s of [-1, 1]) q.shell('b', 0.04, 0.13, 0.98, s * 0.82, 0, 0.13, P0.basalt);
  paepae(q, 0, -0.7, 1.66, 0.46, 0.1, 0, { top: coral, far: true }); paepae(up(q, 0.1), 0, -0.75, 1.36, 0.32, 0.1, 0, { top: coral, far: true }); paepae(up(q, 0.2), 0, -0.8, 1.08, 0.2, 0.1, 0, { top: coral, far: true }); [0.46, 0.6, 0.78, 0.6, 0.46].forEach((h, k) => { q.shell('b', 0.056, h, 0.045, -0.46 + k * 0.23, 0.3, -0.8, red); q.shell('b', 0.07, 0.07, 0.06, -0.46 + k * 0.23, 0.3 + h, -0.8, dark(red, 0.66)); });
  LV.forEach(([y, h], k) => { const e = h + 0.055; t.shell('b', e * 2, 0.05, e * 2, 0, y - 0.036, 0, leaf); t.shell('b', h * 2 + 0.05, 0.07, h * 2 + 0.05, 0, y + 0.014, 0, [0x7a5a3e, 0x9ab04a, 0xe0a83a, 0xc87a5a, WHITE][k]); }); for (const a of [-1, 1]) for (const b of [-1, 1]) t.tube([a * 0.405, 0, b * 0.405], [-a * 0.045, 1.17, -b * 0.045], 0.014, P0.post, false, 3); t.add(new THREE.OctahedronGeometry(0.12).scale(1.1, 0.5, 1.1), 0, 1.19, 0, leaf);
  for (const [x, y, z, c] of [[-0.33, 0.07, 0.4, 1], [-0.255, 0.3, 0.33, 2], [-0.175, 0.5, 0.26, 4], [0, 0.86, 0.1, 0], [-0.42, 0.014, 0.53, 3], [-0.62, 0.014, 0.6, 5], [0.6, 0.014, 0.05, 1], [0.6, 0.014, 0.32, 3], [0.52, 0.014, -0.36, 0], [-0.6, 0.014, -0.22, 2]]) dot(q, x, y, z, cloth(2, c)); for (const [x, c] of [[0.1, 1], [0.19, 5], [0.42, 3]]) dot(q, x, 0.014, 0.55, cloth(2, c), 0.07);
  greatTree(q, -0.6, -0.4, 0.7, 0, dark(leaf, 0.86), true); canoeHull(q, 0.92, 0.012, -0.06, 0.62, 0.05, 0.07, 0x7a5a40, { ry: PI / 2, far: true, sheer: 0.06 }); cocotier(q, 0.86, -0.56, 0.8, 2391, { far: true, lean: 0, crown: 0.12 }); cocotier(q, -0.86, 0.86, 0.56, 2392, { far: true, lean: 0.01, ry: 0, crown: 0.12 }); for (const s of [-1, 1]) q.cone(0.045, 0.12, 4, s * 0.68, 0.13, -0.56, P0.fire, 'neon');
}

// ---------- Âge 3 : le tapis de fleurs ----------

/** Le tapis : ses bords, et la place de la dernière fleur */
const RUG = { x: 0.52, z0: 0.37, z1: 0.985, cz: 0.665 };
/** Le grand tapa de pétales, à plat : bordure en dents, losanges, l'étoile du milieu, sa dernière pointe encore vide. 230 triangles */
function petalRug(f: Lean, pal: number[], far = false) {
  const { x: X, z0, z1, cz } = RUG, [A, B, C, D] = pal, flat = (pts: [number, number][], y: number, c: number) => facet(f, pts.map(([a, b]): V3 => [a, y, b]), c);
  const rect = (x0: number, x1: number, a: number, b: number, y: number, c: number) => flat([[x0, a], [x0, b], [x1, b], [x1, a]], y, c);
  rect(-X, X, z0, z1, 0.003, A); rect(-X + 0.065, X - 0.065, z0 + 0.06, z1 - 0.06, 0.0045, B); if (far) { flat([[-0.27, cz], [0, cz + 0.22], [0.27, cz], [0, cz - 0.22]], 0.006, D); flat([[-0.13, cz], [0, cz + 0.12], [0.13, cz], [0, cz - 0.12]], 0.0075, C); return; }
  const nx = 16, nz = 9, t: number[] = [], w = (2 * X) / nx, d = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) { const u = -X + i * w; t.push(u, 0, z0 + 0.012, u + w / 2, 0, z0 + 0.054, u + w, 0, z0 + 0.012, u, 0, z1 - 0.012, u + w, 0, z1 - 0.012, u + w / 2, 0, z1 - 0.054); } for (let j = 0; j < nz; j++) { const u = z0 + j * d; t.push(-X + 0.012, 0, u, -X + 0.012, 0, u + d, -X + 0.056, 0, u + d / 2, X - 0.012, 0, u, X - 0.056, 0, u + d / 2, X - 0.012, 0, u + d); } soup(f, t, 0, 0.0055, 0, C);
  // (aux quatre coins du champ, des losanges emboîtés ; entre eux, des chevrons)
  for (const s of [-1, 1]) for (const e of [-1, 1]) for (const [k, c] of [[1, D], [0.62, A], [0.3, C]]) { const u = s * 0.335, m = cz + e * 0.14; flat([[u - 0.1 * k, m], [u, m + 0.095 * k], [u + 0.1 * k, m], [u, m - 0.095 * k]], 0.006 + (1 - k) * 0.002, c as number); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const u = s * (0.31 + k * 0.045); flat(s > 0 ? [[u, cz], [u + 0.028, cz + 0.03], [u + 0.046, cz + 0.03], [u + 0.018, cz], [u + 0.046, cz - 0.03], [u + 0.028, cz - 0.03]] : [[u, cz], [u - 0.028, cz - 0.03], [u - 0.046, cz - 0.03], [u - 0.018, cz], [u - 0.046, cz + 0.03], [u - 0.028, cz + 0.03]], 0.0085, WHITE); }
  // l'étoile du milieu : seize pointes de deux couleurs sur un disque clair, un cœur
  const S: number[][] = [[], []]; f.add(new THREE.CircleGeometry(0.215, 20).rotateX(-PI / 2), 0, 0.0065, cz, A); for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2, r = k % 2 ? 0.15 : 0.205, h = 0.19; S[k % 2].push(Math.cos(a) * r, 0, cz + Math.sin(a) * r, Math.cos(a - h) * 0.075, 0, cz + Math.sin(a - h) * 0.075, Math.cos(a + h) * 0.075, 0, cz + Math.sin(a + h) * 0.075); } soup(f, S[0], 0, 0.008, 0, C); soup(f, S[1], 0, 0.0085, 0, D);
  f.add(new THREE.CircleGeometry(0.078, 16).rotateX(-PI / 2), 0, 0.009, cz, WHITE); f.add(new THREE.CircleGeometry(0.052, 12).rotateX(-PI / 2), 0, 0.0095, cz, C); f.add(new THREE.CircleGeometry(0.024, 8).rotateX(-PI / 2), 0, 0.0105, cz, 0x8a7458);
}
/** Fenêtre en plein cintre d'un mur tourné vers +z : l'encadrement, le verre bleu-gris allumé la nuit, les volets. 40 triangles */
function arched(f: Lean, x: number, y: number, z: number, w: number, h: number, shut: number) {
  f.plate(w + 0.022, h + 0.008, 0.006, x, y - 0.008, z, P3.limeD); f.add(new THREE.CircleGeometry(w / 2 + 0.011, 7, 0, PI), x, y + h, z + 0.003, P3.limeD); f.plate(w, h, 0.005, x, y, z + 0.003, P3.win, true); f.add(new THREE.CircleGeometry(w / 2, 7, 0, PI), x, y + h, z + 0.006, P3.win, true); f.plate(0.005, h + w * 0.45, 0.003, x, y, z + 0.006, P3.lime);
  if (shut) for (const s of [-1, 1]) f.plate(w * 0.46, h, 0.01, x + s * (w * 0.75 + 0.012), y, z + 0.002, shut);
}

function flowerRug(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], shut = [P3.paintGreen, P3.paintRust, P3.paintBlue][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], LM = P3.lime, LD = P3.limeD, BLK = 0x2a2a30, NZ = -0.45;
  const pal = [[0xd8503a, 0xf6ead2, 0xf2b83a, 0xc8508a], [0xe88a3a, 0xfaf4e4, 0xd8503a, 0x8a5ab0], [0xd8607a, 0xfbf2dc, 0xf2c84a, 0x5a7ac0]][v];
  soil(f, [[0, 0.6, 0.6], [-0.7, 0.1, 0.3], [0.7, 0.05, 0.3]], P0.sand, 2410);
  // la nef de chaux de corail sur son paepae, arrondie au bout ; son toit de tôle peinte, ses fenêtres, ses contreforts, la frise
  paepae(f, 0, -0.42, 0.74, 1.12, 0.05, 2411, { top: P1.coral, step: false }); const n = up(f, 0.062);
  pod(n, 0, 0, NZ, 0.5, [[0.26, 0], [0.26, 0.34]], LM, { segs: 6, ry: PI / 2 }); pod(n, 0, 0, NZ, 0.5, [[0.268, 0], [0.268, 0.04]], LD, { segs: 6, ry: PI / 2 }); tinRoof(n, 0, 0.34, NZ, 0.5, 0.33, 0.3, roof, { ry: PI / 2, rust: 0.05 });
  for (const s of [-1, 1]) { const w = n.sub(s * 0.26, NZ, (s * PI) / 2); for (let k = 0; k < 3; k++) arched(w, -0.18 + k * 0.18, 0.08, 0, 0.056, 0.13, shut); for (let k = 0; k < 4; k++) w.shell('b', 0.03, 0.22, 0.03, -0.27 + k * 0.18, 0, 0.014, LD); tapaBand(w, 0, 0.292, 0.003, 0.52, 0.032); }
  // la tour du clocher : la cloche, la flèche de tôle et sa croix (validée par l'auteur), la rosace, le portail grand ouvert
  const T = up(f.sub(0, 0.06), 0.062); T.shell('bt', 0.27, 0.66, 0.24, 0, 0, 0, LM); for (const [y, w] of [[0.33, 0.012], [0.46, 0.012], [0.66, 0.04]]) T.shell('', 0.27 + w, 0.018, 0.24 + w, 0, y, 0, LD);
  for (let s = 0; s < 4; s++) { const w = T.sub(0, 0, (s * PI) / 2), z = s % 2 ? 0.135 : 0.12; w.plate(0.1, 0.1, 0.003, 0, 0.5, z, 0x3a3026); w.add(new THREE.CircleGeometry(0.05, 7, 0, PI), 0, 0.6, z + 0.002, 0x3a3026); w.wall(0.016, 0.036, 0.05, 6, 0, 0.53, z - 0.005, 0xc89a4a); } T.cone(0.215, 0.34, 4, 0, 0.678, 0, roof); for (let k = 0; k < 4; k++) { const a = (k * PI) / 2; T.tube([Math.sin(a) * 0.212, 0.68, Math.cos(a) * 0.212], [0, 1.02, 0], 0.007, dark(roof, 0.7), false, 3); }
  T.box(0.012, 0.11, 0.012, 0, 1.0, 0, LM); T.box(0.062, 0.012, 0.012, 0, 1.06, 0, LM);
  { const w = T.sub(0, 0.12); w.add(new THREE.CircleGeometry(0.046, 12), 0, 0.395, 0.003, LD); w.add(new THREE.CircleGeometry(0.037, 12), 0, 0.395, 0.005, P3.win, true); for (let k = 0; k < 4; k++) w.box(0.074, 0.005, 0.003, 0, 0.3925, 0.005, LM, false, (k * PI) / 4); tapaBand(w, 0, 0.29, 0.002, 0.25, 0.034); w.plate(0.13, 0.19, 0.004, 0, 0, 0, LD); w.add(new THREE.CircleGeometry(0.065, 8, 0, PI), 0, 0.19, 0.003, LD); w.plate(0.104, 0.19, 0.003, 0, 0, 0.003, 0xf0c47a, true); w.add(new THREE.CircleGeometry(0.052, 8, 0, PI), 0, 0.19, 0.007, 0xf0c47a, true); for (const s of [-1, 1]) w.shell('b', 0.012, 0.2, 0.055, s * 0.068, 0, 0.03, P1.carvedD, false, 0, s * 0.5); garland(w, [-0.08, 0.255, 0.012], [0.08, 0.255, 0.012], 0.03, 7, [WHITE, 0xd8503a]); }
  // les marches, et le tapis qui les monte ; le pasteur sur le seuil, un pied en l'air, le chapeau contre le cœur : il n'ose pas
  for (let k = 0; k < 3; k++) { f.shell('b', 0.42 - k * 0.04, 0.0205, 0.19 - k * 0.05, 0, k * 0.0205, 0.275 - k * 0.025, k % 2 ? P1.coralD : P1.coral); f.box(0.2, 0.004, 0.048, 0, (k + 1) * 0.0205, 0.345 - k * 0.05, pal[k % 2 ? 1 : 0]); for (let i = 0; i < 4; i++) ball(f, -0.075 + i * 0.05, (k + 1) * 0.0205, 0.345 - k * 0.05, 0.0085, pal[k % 2 ? 0 : 2]); }
  { const g = folk(K, f, 0.02, 0.215, 0.1, BLK, { y: 0.062, skirt: BLK, L: [-0.01, 0.16, 0.032], R: [0.075, 0.18, 0.02] }); g.plate(0.02, 0.016, 0.003, 0, 0.19, 0.0185, WHITE); g.tube([0.014, 0.085, 0.01], [0.016, 0.075, 0.07], 0.0105, BLK, false, 4); g.cyl(0.032, 0.032, 0.005, 8, -0.012, 0.155, 0.043, BLK); g.cup(0.018, 0.02, 0.018, 7, -0.012, 0.16, 0.043, BLK); }
  petalRug(f, pal);
  // la dernière fleur : couchée sur une planche au-dessus du tapis, la petite tend le bras, son frère lui tient les pieds
  { const g = f.sub(0.6, 0.62, 0.08); for (const x of [-0.02, 0.12]) g.box(0.03, 0.045, 0.1, x, 0, 0, P0.postD); g.box(0.62, 0.01, 0.07, -0.2, 0.045, 0, 0xb08a5a); g.shell('b', 0.07, 0.03, 0.048, -0.33, 0.055, 0, 0xf2c84a); g.shell('b', 0.075, 0.022, 0.05, -0.26, 0.055, 0, 0x4f7a5a); for (const s of [-1, 1]) { g.tube([-0.23, 0.066, s * 0.012], [-0.12, 0.064, s * 0.014], 0.0085, 0x9a6a44, false, 4); g.box(0.014, 0.022, 0.014, -0.115, 0.055, s * 0.014, 0x8a5a3a); } g.shell('b', 0.03, 0.03, 0.03, -0.388, 0.06, 0, 0x9a6a44); g.shell('b', 0.024, 0.026, 0.034, -0.372, 0.068, 0, 0x241e1a); g.tube([-0.36, 0.075, 0.018], [-0.47, 0.05, 0.03], 0.0075, 0x9a6a44, false, 4); g.add(new THREE.OctahedronGeometry(0.02), -0.49, 0.045, 0.034, 0xd8503a); kid(K, g, -0.035, 0, -PI / 2, cloth(3, 4), { sit: true, y: 0.075, L: [-0.018, 0.075, 0.1], R: [0.018, 0.075, 0.1] }); }
  // ceux qui posent les pétales, à genoux au bord, leurs paniers d'une seule couleur ; la grand-mère qui dirige
  [[-0.6, 0.4, PI / 2, 1, 0], [-0.6, 0.53, PI / 2 + 0.2, 4, 1], [-0.6, 0.66, PI / 2 - 0.1, 2, 2], [0.6, 0.44, -PI / 2, 5, 3]].forEach(([x, z, ry, c, k]) => { const s = Math.sign(-x), g = folk(K, f, x, z, ry, cloth(3, c), { sit: true, y: 0.022, long: k % 2 === 0, L: [-0.03, 0.035, 0.08], R: [0.03, 0.05, 0.085], work: k % 2 ? undefined : { s: 1, amp: 0.3, freq: 1.2, phase: k } }); void g; basket(f, x - s * 0.03, 0, z - 0.066, 0.032, pal[k]); });
  { const g = elder(K, f, -0.77, 0.6, 1.3, WHITE, { bun: true, skirt: WHITE, R: [0.03, 0.15, 0.09], L: [-0.05, 0.1, 0.04] }); g.tube([-0.05, 0, 0.045], [-0.05, 0.11, 0.045], 0.0045, P1.carvedD, false, 3); }
  // un garçon barre la route de la poule, le balai en travers ; le chien couché, un pétale sur le nez
  { const g = folk(K, f, -0.42, 0.24, -0.5, cloth(3, 3), { step: 0.03, L: [-0.06, 0.1, 0.04], R: [0.05, 0.09, 0.05] }); g.tube([-0.12, 0.13, 0.035], [0.13, 0.04, 0.06], 0.0045, P0.bamboo, false, 4); g.add(new THREE.ConeGeometry(0.026, 0.06, 5).rotateZ(1.2), 0.15, 0.032, 0.062, P0.thatch); hen(f, -0.5, 0.36, -0.3); }
  { const g = f.sub(0.74, 0.42, 2.4), c = 0xc89a68; g.box(0.085, 0.028, 0.045, 0, 0, 0, c); g.box(0.03, 0.026, 0.03, 0.058, 0.004, 0, c); g.box(0.018, 0.011, 0.016, 0.079, 0.004, 0, dark(c, 0.7)); g.tube([-0.04, 0.012, 0], [-0.085, 0.006, 0.02], 0.005, c, false, 3); g.box(0.009, 0.003, 0.008, 0.08, 0.0155, 0, 0xd8503a); for (const s of [-1, 1]) g.box(0.012, 0.004, 0.014, 0.05, 0.03, s * 0.016, dark(c, 0.7)); }
  // la charrette aux fleurs, un tas par couleur ; le chœur du dimanche répète en blanc, celle qui donne le ton
  { const g = f.sub(0.76, 0.18, 0.5); g.box(0.24, 0.02, 0.15, 0, 0.06, 0, 0x9a7446); for (const s of [-1, 1]) { g.box(0.24, 0.035, 0.008, 0, 0.08, s * 0.075, roof); g.add(new THREE.TorusGeometry(0.05, 0.007, 3, 9), -0.03, 0.055, s * 0.09, P0.postD); g.tube([0.12, 0.07, s * 0.055], [0.26, 0.03, s * 0.045], 0.006, P0.postD, false, 4); for (let k = 0; k < 2; k++) g.box(0.092, 0.005, 0.004, -0.03, 0.0525, s * 0.09, P0.postD, false, (k * PI) / 2); } pal.forEach((c, k) => { ball(g, -0.085 + k * 0.057, 0.07, (k % 2 - 0.5) * 0.04, 0.044, c, 0.9); ball(g, -0.075 + k * 0.05, 0.072, (0.5 - (k % 2)) * 0.06, 0.03, dark(c, 1.12)); }); }
  for (let k = 0; k < 5; k++) { const x = -0.88 + (k % 3) * 0.105 + (k > 2 ? 0.05 : 0), z = k > 2 ? -0.08 : 0.03, g = folk(K, f, x, z, 0.35, LM, { y: k > 2 ? 0.05 : 0, skirt: LM, long: k % 2 === 0, hat: k % 2 ? undefined : 'brim', L: [-0.018, 0.1 + (k > 2 ? 0.05 : 0), 0.045], R: [0.018, 0.1 + (k > 2 ? 0.05 : 0), 0.045] }); g.plate(0.012, 0.008, 0.002, 0, (k > 2 ? 0.05 : 0) + 0.147, 0.0172, 0x6a2a24); } f.box(0.27, 0.05, 0.08, -0.77, 0, -0.08, 0x9a7446); folk(K, f, -0.7, 0.2, PI - 0.4, roof, { long: true, L: [-0.06, 0.18, 0.05], R: [0.06, 0.2, 0.04], work: { s: 1, amp: 0.4, freq: 1.1, axis: [0, 0, 1] } });
  // l'enclos de chaux bas et ses piliers, les lampes, les tiaré, les cocotiers
  for (const s of [-1, 1]) { f.shell('b', 0.028, 0.06, 1.3, s * 0.955, 0, 0.32, LM); f.shell('b', 0.055, 0.11, 0.055, s * 0.955, 0, 0.965, LM); f.cone(0.045, 0.035, 4, s * 0.955, 0.11, 0.965, LD); gasLamp(f, s * 0.9, 0.86); for (let k = 0; k < 4; k++) { const x = s * 0.47, z = -0.2 - k * 0.2; ball(f, x, 0, z, 0.062, k % 2 ? leaf : dark(leaf, 0.84), 0.75); for (let i = 0; i < 3; i++) ball(f, x + Math.cos(i * 2.1 + k) * 0.035, 0.055, z + Math.sin(i * 2.1 + k) * 0.035, 0.0125, k % 2 ? WHITE : 0xd8503a); } } gasLamp(f, 0.34, 0.27, 0.27); gasLamp(f, -0.34, 0.27, 0.27);
  chips(f, 0.1, 0.5, 0.42, 26, pal[0], 2440, 0.013); chips(f, 0.3, 0.4, 0.46, 20, pal[2], 2441, 0.013); tern(f, 0.04, 0.735, -0.52, 1.9); tern(f, 0.0, 0.735, -0.64, 1.2); cocotier(f, -0.84, -0.66, 0.8, 2491, { lean: 0.03, ry: 2.8, leaf, crown: 0.18 }); cocotier(f, 0.82, -0.6, 0.92, 2492, { lean: 0.04, ry: 0.3, leaf, crown: 0.19 });
  { const x = 0.76, z = -0.2; f.tube([x, 0, z], [x, 0.16, z], 0.014, 0x8a7a68, false, 5); for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4, e: V3 = [x + Math.cos(a) * 0.11, 0.28 + (k % 2) * 0.05, z + Math.sin(a) * 0.1]; f.tube([x, 0.15, z], e, 0.01, 0x8a7a68, false, 4); f.add(new THREE.IcosahedronGeometry(0.075, 0).scale(1, 0.6, 1), e[0], e[1] + 0.02, e[2], k % 2 ? leaf : dark(leaf, 0.88)); for (let i = 0; i < 3; i++) ball(f, e[0] + Math.cos(i * 2.1) * 0.04, e[1] + 0.045, e[2] + Math.sin(i * 2.1) * 0.04, 0.013, WHITE); } }

  if (!K.far) return;
  const q = new Lean(K.far()), m = up(q, 0.05), U = up(q.sub(0, 0.06), 0.062); soil(q, [[0, 0.52, 0.5]], P0.sand, 2410); paepae(q, 0, -0.42, 0.74, 1.12, 0.062, 0, { top: P1.coral, far: true });
  pod(m, 0, 0, NZ, 0.5, [[0.26, 0], [0.26, 0.35]], LM, { segs: 3, ry: PI / 2 }); tinRoof(m, 0, 0.35, NZ, 0.5, 0.33, 0.3, roof, { ry: PI / 2, far: true }); for (const s of [-1, 1]) { const w = m.sub(s * 0.26, NZ, (s * PI) / 2); for (let k = 0; k < 3; k++) w.plate(0.06, 0.17, 0.004, -0.18 + k * 0.18, 0.08, 0, P3.win, true); w.plate(0.52, 0.03, 0.004, 0, 0.3, 0, P0.tapaBrown); }
  U.shell('bt', 0.27, 0.66, 0.24, 0, 0, 0, LM); U.shell('', 0.3, 0.02, 0.28, 0, 0.66, 0, LD); U.cone(0.215, 0.34, 4, 0, 0.678, 0, roof); U.box(0.012, 0.11, 0.012, 0, 1.0, 0, LM); U.box(0.062, 0.012, 0.012, 0, 1.06, 0, LM); for (let s = 0; s < 4; s++) { const w = U.sub(0, 0, (s * PI) / 2); w.plate(0.1, 0.13, 0.003, 0, 0.5, s % 2 ? 0.135 : 0.12, 0x3a3026); } U.plate(0.11, 0.23, 0.004, 0, 0, 0.12, 0xf0c47a, true); U.plate(0.25, 0.03, 0.004, 0, 0.29, 0.12, P0.tapaBrown); U.plate(0.07, 0.07, 0.004, 0, 0.36, 0.12, P3.win, true);
  q.shell('b', 0.4, 0.05, 0.17, 0, 0, 0.27, P1.coral); q.shell('b', 0.2, 0.054, 0.18, 0, 0, 0.27, pal[0]); petalRug(q, pal, true); dot(q, 0.02, 0.062, 0.215, BLK); for (const [x, z, c, h] of [[-0.6, 0.4, 1, 0.07], [-0.6, 0.53, 4, 0.07], [-0.6, 0.66, 2, 0.07], [0.6, 0.44, 5, 0.07], [0.57, 0.62, 4, 0.1], [-0.42, 0.24, 3, 0.14]]) dot(q, x, 0, z, cloth(3, c), h); dot(q, -0.77, 0, 0.6, WHITE, 0.14, HOAR); q.box(0.4, 0.05, 0.06, 0.4, 0.02, 0.62, 0xb08a5a);
  for (let k = 0; k < 3; k++) dot(q, -0.88 + k * 0.105, 0, 0.0, LM); q.box(0.24, 0.09, 0.15, 0.76, 0.04, 0.18, pal[0], false, 0, 0.5); for (const s of [-1, 1]) { q.shell('b', 0.028, 0.06, 1.3, s * 0.955, 0, 0.32, LM); q.shell('b', 0.055, 0.12, 0.055, s * 0.955, 0, 0.965, LM); q.box(0.042, 0.05, 0.042, s * 0.9, 0.33, 0.86, 0xffd08a, true); q.tube([s * 0.9, 0, 0.86], [s * 0.9, 0.33, 0.86], 0.011, P2.lashBlack, false, 3); q.shell('b', 0.09, 0.07, 0.7, s * 0.47, 0, -0.5, leaf); }
  cocotier(q, -0.82, -0.66, 0.8, 2491, { far: true, lean: 0, crown: 0.13 }); cocotier(q, 0.8, -0.6, 0.92, 2492, { far: true, lean: 0, crown: 0.13 }); q.tube([0.76, 0, -0.2], [0.76, 0.25, -0.2], 0.014, 0x8a7a68, false, 3); q.add(new THREE.IcosahedronGeometry(0.15, 0).scale(1, 0.55, 1), 0.76, 0.32, -0.2, leaf);
}

// ---------- Âge 4 : le retour de l'ancien ----------

/** Vieux poteau sculpté, dessiné dans un repère dressé (`P` : le point à la hauteur t, décalé de u et de w) : il peut pencher. 110 triangles */
function oldPost(f: Lean, x: number, y: number, z: number, h: number, c: number, o: { lean?: number; ry?: number; w?: number; far?: boolean } = {}) {
  const a = o.lean ?? 0, w = o.w ?? 0.075, g = up(f.sub(x, z, o.ry ?? 0), y), d = dark(c, 0.62), l = dark(c, 1.28), B = (bw: number, bh: number, bd: number, u: number, t: number, e: number, k: number) => g.add(new THREE.BoxGeometry(bw, bh, bd).translate(u, t + bh / 2, e).rotateZ(-a), 0, 0, 0, k);
  B(w, h * 0.72, w * 0.8, 0, 0, 0, c); B(w * 1.3, h * 0.2, w * 1.1, 0, h * 0.72, 0, dark(c, 0.86)); if (o.far) return; B(w * 1.42, h * 0.05, w * 1.2, 0, h * 0.92, 0, d); B(w * 0.8, h * 0.06, w * 0.7, 0, h * 0.97, 0, c);
  for (const s of [-1, 1]) { B(w * 0.26, h * 0.022, 0.006, s * w * 0.3, h * 0.835, w * 0.55, P1.nacre); B(w * 0.42, h * 0.02, 0.012, s * w * 0.3, h * 0.87, w * 0.55, d); } B(w * 0.2, h * 0.08, 0.014, 0, h * 0.775, w * 0.55, d); // (le visage : paupières basses, nez droit, calme)
  for (const t of [0.06, 0.24, 0.44, 0.62]) B(w * 1.08, h * 0.022, w * 0.88, 0, h * t, 0, d); for (let k = 0; k < 3; k++) { const m = h * (0.155 + k * 0.19), q = w * 0.32, r = h * 0.055, e = w * 0.41, P = (u: number, t: number): V3 => [u * Math.cos(a) + t * Math.sin(a), -u * Math.sin(a) + t * Math.cos(a), e]; facet(g, [P(-q, m), P(0, m - r), P(q, m), P(0, m + r)], l); facet(g, [P(-q * 0.5, m), P(0, m - r * 0.5), P(q * 0.5, m), P(0, m + r * 0.5)].map(([u, t, k2]): V3 => [u, t, k2 + 0.001]), d); }
}
/** Case de côtes : un cœur de verre et de bois, ses côtes dressées ouvertes devant */
function ribCase(f: Lean, x: number, z: number, r: number, h: number, n: number, far = false) {
  const hh = h * 0.4; f.wall(r * 0.74, r * 0.78, hh, far ? 5 : 9, x, 0, z, far ? P4.glass : P4.concrete, far); if (!far) f.wall(r * 0.755, r * 0.775, hh * 0.62, 9, x, hh * 0.2, z, P4.glass, true); f.cone(r * 0.86, h * 0.24, far ? 5 : 9, x, hh, z, P4.glulamD);
  ribs(f, x, 0, z, r, h, PI * 0.72, PI * 2.28, n, { rise: 0, slats: 4, far });
}

function homecoming(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), old = [0x7a6450, 0x6e5a4c, 0x86694c][v], back = [0x8e4a30, 0x7e4030, 0x96562e][v], leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], CZ = 0.1, RP = 0.5, D = 0x2a2e3a;
  soil(f, [[0, 0.8, 0.28], [-0.72, 0.28, 0.26], [0.72, 0.24, 0.26]], P0.sand, 2510);
  // les trois cases de côtes, plus hautes au milieu, et la galerie de verre et de bois qui les relie
  ribCase(f, -0.56, -0.66, 0.2, 0.74, 9); ribCase(f, 0.03, -0.7, 0.24, 1.04, 11); ribCase(f, 0.6, -0.66, 0.19, 0.62, 9);
  f.shell('b', 1.66, 0.17, 0.14, 0, 0, -0.4, P4.concrete); f.plate(1.6, 0.11, 0.004, 0, 0.035, -0.33, P4.glass, true); for (let k = 0; k < 15; k++) f.shell('tb', 0.012, 0.16, 0.014, -0.8 + k * 0.1143, 0, -0.318, k % 2 ? P4.glulam : P4.glulamD); f.box(1.76, 0.016, 0.26, 0, 0.17, -0.36, P4.glulam); tapaBand(f, 0, 0.128, -0.31, 1.5, 0.034);
  // la cour ronde, son tapa incrusté ; les vieux poteaux en demi-cercle, une guirlande à chacun, et la place gardée au milieu
  f.wall(0.62, 0.63, 0.012, 24, 0, 0, 0.12, P4.concreteD); f.add(new THREE.CircleGeometry(0.62, 24).rotateX(-PI / 2), 0, 0.012, 0.12, P4.concrete); { const A: number[] = [], B: number[] = []; for (let k = 0; k < 28; k++) { const a = (k / 28) * PI * 2, h = PI / 30; (k % 2 ? A : B).push(Math.cos(a) * 0.6, 0, 0.12 + Math.sin(a) * 0.6, Math.cos(a - h) * 0.52, 0, 0.12 + Math.sin(a - h) * 0.52, Math.cos(a + h) * 0.52, 0, 0.12 + Math.sin(a + h) * 0.52); } soup(f, A, 0, 0.0145, 0, P0.tapaBrown); soup(f, B, 0, 0.0145, 0, P0.tapaBlack); }
  const ring = [-1.3, -0.86, -0.43, 0.43, 0.86, 1.3], HT = [0.42, 0.52, 0.6, 0.58, 0.5, 0.42]; ring.forEach((a, k) => { const x = Math.sin(a) * RP, z = CZ + 0.02 - Math.cos(a) * RP * 0.72; oldPost(f, x, 0.012, z, HT[k], k % 2 ? old : dark(old, 0.86), { ry: -a * 0.35, w: 0.062 }); f.add(new THREE.TorusGeometry(0.046, 0.0085, 3, 8).rotateX(PI / 2 + 0.2), x, HT[k] * 0.7, z + 0.004, k % 2 ? WHITE : 0xd8503a); f.add(new THREE.CircleGeometry(0.02, 7).rotateX(-PI / 2), x, 0.016, z + 0.07, 0xffe0a0, 'neon'); });
  // celui qui revient : son pied est déjà dans sa place, il penche encore ; un brin de paille, l'étiquette du musée au bout d'un fil
  const LEAN = 0.62, PH = 0.82, PX = -0.04, PZ = CZ - 0.24, tip: V3 = [PX + Math.sin(LEAN) * PH * 0.9, 0.012 + Math.cos(LEAN) * PH * 0.9, PZ], mid: V3 = [PX + Math.sin(LEAN) * PH * 0.55, 0.012 + Math.cos(LEAN) * PH * 0.55, PZ];
  f.wall(0.075, 0.085, 0.016, 10, PX, 0.012, PZ, P0.basalt); f.add(new THREE.CircleGeometry(0.073, 10).rotateX(-PI / 2), PX, 0.0285, PZ, 0x4a3a2a); oldPost(f, PX, 0.014, PZ, PH, back, { lean: LEAN, w: 0.092 }); for (let k = 0; k < 7; k++) { const a = k * 0.9; ball(f, PX + Math.cos(a) * 0.105, 0.014, PZ + Math.sin(a) * 0.1, 0.017, PETAL[k % 4]); } f.tube([mid[0] + 0.03, mid[1] - 0.05, PZ + 0.045], [mid[0] + 0.03, mid[1] - 0.12, PZ + 0.05], 0.0018, WHITE, false, 3); f.plate(0.045, 0.03, 0.002, mid[0] + 0.03, mid[1] - 0.15, PZ + 0.05, WHITE);
  // à gauche on tire, à la corde de sennit ; à droite on soutient, avec les fourches et l'épaule
  const TEAM: [number, number, number][] = [[-0.5, 0.06, 1], [-0.62, 0.12, 4], [-0.74, 0.18, 0], [-0.86, 0.24, 3]], h1: V3 = [-0.45, 0.13, 0.03], h2: V3 = [-0.9, 0.11, 0.255]; rope(f, tip, h1, 0.03, 0.0065, P0.sennit); rope(f, h1, h2, 0.004, 0.0065, P0.sennit); TEAM.forEach(([x, z, c], k) => folk(K, f, x, z, PI / 2 - 0.12, cloth(4, c), { step: 0.045, L: [-0.012, 0.115, 0.075], R: [0.012, 0.125, 0.045], long: k === 1 }));
  rope(f, [tip[0], tip[1] + 0.01, tip[2] - 0.02], [-0.42, 0.13, -0.18], 0.03, 0.0055, P0.sennit); folk(K, f, -0.47, -0.2, PI / 2, cloth(4, 2), { step: 0.045, L: [-0.012, 0.115, 0.06], R: [0.012, 0.125, 0.04] });
  for (const [x, z, c, t] of [[0.56, -0.02, 5, 0.86], [0.5, -0.2, 1, 0.7]]) { const e: V3 = [PX + Math.sin(LEAN) * PH * t, Math.cos(LEAN) * PH * t - 0.045, PZ + (z > -0.1 ? 0.03 : -0.03)]; f.tube([x + 0.07, 0.03, z], e, 0.0085, P0.bamboo, false, 4); folk(K, f, x + 0.03, z + 0.035, -PI / 2 - 0.2, cloth(4, c), { step: 0.035, L: [-0.02, 0.17, 0.05], R: [0.02, 0.12, 0.05] }); }
  // la grand-mère a posé son front contre lui, les deux mains à plat sur le bois
  elder(K, f, PX + 0.045, PZ + 0.115, PI + 0.12, WHITE, { bun: true, skirt: 0x5a4a8a, y: 0.012, L: [-0.035, 0.16, 0.055], R: [0.03, 0.16, 0.055] }); kid(K, f, PX - 0.1, PZ + 0.16, PI - 0.5, 0xd8786c, { y: 0.016, R: [0.03, 0.2, 0.06] });

  // la caisse du voyage, ouverte, sa paille, ses étiquettes de tous les ports ; le couvercle contre elle
  { const g = f.sub(0.55, 0.36, -0.35), c = 0xc8a878; g.shell('bt', 0.62, 0.1, 0.17, 0, 0, 0, c); for (const s of [-1, 1]) { g.box(0.62, 0.02, 0.012, 0, 0.09, s * 0.083, dark(c, 0.8)); g.box(0.012, 0.102, 0.18, s * 0.2, 0, 0, dark(c, 0.8)); } g.box(0.58, 0.01, 0.14, 0, 0.066, 0, 0xe8cf8a); for (let k = 0; k < 14; k++) facet(g, [[-0.27 + k * 0.04, 0.074, -0.04 + H(k, 2521) * 0.07], [-0.24 + k * 0.04, 0.074, 0.0 + H(k, 2522) * 0.05], [-0.25 + k * 0.042, 0.11 + H(k, 2523) * 0.025, H(k, 2524) * 0.06]], k % 2 ? 0xf2dc9a : 0xd8b868, true); for (const [x, y, k] of [[-0.1, 0.03, 0xc8483a], [-0.05, 0.05, WHITE], [0.06, 0.028, 0x3e6a9a], [0.12, 0.05, 0xf2c84a], [0.27, 0.035, WHITE]]) g.plate(0.045, 0.032, 0.002, x, y, 0.086, k, false, (x * 7) % 0.3); g.add(new THREE.BoxGeometry(0.62, 0.012, 0.17).rotateX(-1.2), 0.02, 0.078, -0.13, dark(c, 1.08)); }
  // le convoyeur du musée, costume et gants blancs, une couronne de fleurs déjà sur la tête, qui sort son mouchoir ; une petite lui tend une noix
  { const g = folk(K, f, 0.33, 0.55, 2.9, D, { legs: D, skin: 0xd8a888, hair: 0x4a3626, L: [-0.03, 0.17, 0.035], R: [0.045, 0.08, 0.03] }); g.box(0.022, 0.022, 0.008, -0.022, 0.16, 0.042, WHITE); g.box(0.019, 0.018, 0.019, 0.045, 0.07, 0.03, WHITE); g.plate(0.018, 0.045, 0.003, 0, 0.09, 0.0185, WHITE); for (let k = 0; k < 7; k++) { const a = k * 0.9; g.add(new THREE.OctahedronGeometry(0.0095), Math.cos(a) * 0.022, 0.186, Math.sin(a) * 0.022, PETAL[k % 4]); } }
  { const g = f.sub(0.2, 0.52, 1.35, 0.74); folk(K, g, 0, 0, 0, 0xf2c84a, { long: true, y: 0.018, L: [-0.018, 0.14, 0.075], R: [0.018, 0.14, 0.075] }); ball(g, 0, 0.13, 0.08, 0.026, 0x7a9a3e); g.tube([0.004, 0.165, 0.08], [0.012, 0.205, 0.085], 0.0025, 0xd8503a, false, 3); }
  // le premier rang, assis : les anciens, le chien bien droit ; ceux qui chantent, le tambour
  { const h = up(f, 0.014); elder(K, h, -0.3, 0.5, PI - 0.25, cloth(4, 1), { sit: true, y: 0.03 }); elder(K, h, -0.19, 0.55, PI - 0.1, cloth(4, 4), { sit: true, y: 0.03, bun: true }); sitDog(h, -0.08, 0.56, PI, 0xb8865a); kid(K, h, 0.02, 0.57, PI, cloth(4, 2), { sit: true, y: 0.02 }); f.box(0.3, 0.004, 0.13, -0.25, 0.0125, 0.53, P1.mat); }
  { const g = f.sub(-0.72, 0.52, 0.9); for (let k = 0; k < 3; k++) { const h = folk(K, g, -0.13 + k * 0.12, 0, 0.35, cloth(4, k + 3), { long: k === 1, L: [-0.04, 0.12, 0.05], R: [0.04, 0.12 + (k % 2) * 0.05, 0.05] }); h.plate(0.012, 0.008, 0.002, 0, 0.147, 0.0172, 0x6a2a24); } g.wall(0.034, 0.04, 0.1, 8, 0.2, 0, 0.08, P1.carved); g.add(new THREE.CircleGeometry(0.035, 8).rotateX(-PI / 2), 0.2, 0.101, 0.08, P0.tapa); folk(K, g, 0.21, -0.0, 0.2, cloth(4, 0), { L: [-0.03, 0.115, 0.07], R: [0.03, 0.13, 0.07], work: { s: 1, amp: 0.4, freq: 1.1 } }); }
  // les lampes, les arbres à pain, le jardin des plantes du pays, les cocotiers
  for (const [x, z, r] of [[-0.93, 0.74, 0.6], [0.93, 0.7, -0.6], [0.92, -0.14, -1.2]]) lamp4(f, x, z, r); for (let k = 0; k < 7; k++) { const x = -0.78 + k * 0.26; if (Math.abs(x) < 0.12) continue; ball(f, x, 0, -0.27, 0.045, k % 2 ? leaf : dark(leaf, 0.82), 0.8); ball(f, x + 0.02, 0.045, -0.255, 0.0125, k % 2 ? WHITE : 0xd8503a); } for (const [x, z, s, c] of [[0.86, 0.36, 0.08, 0x8a3a3a], [-0.92, 0.0, 0.08, 0x5e8f3e], [0.62, 0.64, 0.05, 0x5e8f3e], [-0.94, 0.44, 0.06, 0x8a3a3a]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c);
  cocotier(f, -0.9, -0.42, 0.72, 2591, { lean: 0.02, ry: 2.8, leaf, crown: 0.17 }); cocotier(f, 0.9, -0.5, 0.84, 2592, { lean: 0.03, ry: 0.3, leaf, crown: 0.18 });

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0, 0.76, 0.2]], P0.sand, 2510); ribCase(q, -0.56, -0.66, 0.2, 0.74, 9, true); ribCase(q, 0.03, -0.7, 0.24, 1.04, 11, true); ribCase(q, 0.6, -0.66, 0.19, 0.62, 9, true); q.shell('b', 1.66, 0.17, 0.14, 0, 0, -0.4, P4.concrete); q.plate(1.6, 0.11, 0.004, 0, 0.035, -0.33, P4.glass, true); q.plate(1.5, 0.034, 0.004, 0, 0.13, -0.32, P0.tapaBrown); q.box(1.76, 0.016, 0.26, 0, 0.17, -0.36, P4.glulam);
  q.wall(0.62, 0.63, 0.014, 12, 0, 0, 0.12, P4.concreteD); q.add(new THREE.CircleGeometry(0.62, 12).rotateX(-PI / 2), 0, 0.014, 0.12, P4.concrete); ring.forEach((a, k) => oldPost(q, Math.sin(a) * RP, 0.012, CZ + 0.02 - Math.cos(a) * RP * 0.72, HT[k], old, { w: 0.062, far: true })); oldPost(q, PX, 0.014, PZ, PH, back, { lean: LEAN, w: 0.092, far: true }); q.tube(tip, h1, 0.0075, P0.sennit, false, 3); q.tube(h1, h2, 0.0075, P0.sennit, false, 3); for (const [x, z, t] of [[0.56, -0.02, 0.86], [0.5, -0.2, 0.7]]) q.tube([x + 0.07, 0.03, z], [PX + Math.sin(LEAN) * PH * t, Math.cos(LEAN) * PH * t - 0.045, PZ], 0.009, P0.bamboo, false, 3);
  for (const [x, z, c] of [...TEAM, [-0.47, -0.2, 2], [0.59, 0.015, 5], [0.53, -0.165, 1]]) dot(q, x, 0, z, cloth(4, c)); dot(q, PX + 0.045, 0.012, PZ + 0.115, 0x5a4a8a, 0.14, HOAR); dot(q, 0.33, 0, 0.55, D); dot(q, 0.2, 0, 0.52, 0xf2c84a, 0.1); for (const [x, c] of [[-0.3, 1], [-0.19, 4]]) dot(q, x, 0.014, 0.52, cloth(4, c), 0.08, HOAR); for (let k = 0; k < 3; k++) dot(q, -0.8 + k * 0.08, 0, 0.6 - k * 0.08, cloth(4, k + 3)); q.box(0.62, 0.1, 0.17, 0.55, 0, 0.36, 0xc8a878, false, 0, -0.35); q.box(0.56, 0.02, 0.13, 0.55, 0.09, 0.36, 0xe8cf8a, false, 0, -0.35);
  cocotier(q, -0.86, -0.42, 0.72, 2591, { far: true, lean: 0, crown: 0.12 }); cocotier(q, 0.86, -0.5, 0.84, 2592, { far: true, lean: 0, crown: 0.12 }); for (const [x, z] of [[-0.93, 0.74], [0.93, 0.7]]) { q.tube([x, 0, z], [x, 0.34, z], 0.01, P4.glulam, false, 3); q.box(0.05, 0.02, 0.05, x, 0.34, z, 0xffe0b0, true); }
}

// ---------- Âge 5 : la coque du ciel ----------

/** La coque : son centre, son rayon, l'inclinaison de son axe (elle regarde devant elle et vers le haut) */
const C: V3 = [0, 0.8, -0.3], R = 0.65, TILT = 0.72, AX: V3 = [0, Math.sin(TILT), Math.cos(TILT)], UP: V3 = [0, Math.cos(TILT), -Math.sin(TILT)], OPEN = 1.5;
/** Point de la coque : à l'angle `t` de son fond, dans la direction `a` (0 : +x, PI / 2 : vers le haut), au rayon `r` */
const onShell = (t: number, a: number, r = R): V3 => { const s = Math.sin(t) * r, c = -Math.cos(t) * r, x = Math.cos(a) * s, y = Math.sin(a) * s; return [C[0] + x, C[1] + AX[1] * c + UP[1] * y, C[2] + AX[2] * c + UP[2] * y]; };
/** Le même, en carte plate du ciel vue de face : (u, v) en radians depuis le pôle */
const sky = (u: number, v: number, r = R - 0.046): V3 => onShell(Math.hypot(u, v), Math.atan2(v, u), r);
/** La coque dedans ou dehors : `n` pans, `m` rangs ; deux teintes tressées dehors, la nuit dedans */
function bowl(f: Lean, r: number, n: number, m: number, inside: boolean, cols: number[]) {
  const T: number[][] = cols.map(() => []);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const t0 = (j / m) * OPEN, t1 = ((j + 1) / m) * OPEN, a0 = (i / n) * PI * 2, a1 = ((i + 1) / n) * PI * 2, A = onShell(t0, a0, r), B = onShell(t0, a1, r), D = onShell(t1, a0, r), E = onShell(t1, a1, r);
    const q = inside ? T[Math.min(cols.length - 1, Math.floor((j / m) * cols.length))] : T[0], w = inside ? q : T[1];
    const tri = (o: number[], a: V3, b: V3, c: V3) => { if (inside) o.push(...a, ...b, ...c); else o.push(...a, ...c, ...b); };
    if ((i + j) % 2) { tri(q, A, D, E); if (j) tri(w, A, E, B); } else { if (j) tri(q, A, D, B); tri(w, j ? B : A, D, E); }
  }
  T.forEach((t, i) => soup(f, t, 0, 0, 0, cols[i]));
}
/** Étoile : un losange à quatre branches tourné vers celui qui regarde la coque. 2 ou 4 triangles */
function star(f: Lean, u: number, v: number, s: number, c: number, big = false) {
  const d = (s * 1.5) / R, k = big ? 0.3 : 0.62, P = big ? [[0, d], [-d * k, d * k], [-d, 0], [-d * k, -d * k], [0, -d], [d * k, -d * k], [d, 0], [d * k, d * k]] : [[0, d], [-d * k, 0], [0, -d], [d * k, 0]];
  const pts = P.map(([a, b]) => sky(u + a, v + b)), m = sky(u, v, R - 0.048), o: number[] = []; for (let i = 0; i < pts.length; i++) o.push(...m, ...pts[i], ...pts[(i + 1) % pts.length]); soup(f, o, 0, 0, 0, c, 'neon');
}
/** Un veilleur couché sur sa natte, les mains sous la nuque, la tête du côté de -z local ; il regarde le ciel. 62 triangles */
function gazer(f: Lean, x: number, z: number, ry: number, i: number, k = 1) {
  const g = f.sub(x, z, ry, k), c = cloth(5, i), sk = [0xa8744e, 0x8a5a3a, 0x9a6a44][i % 3];
  g.box(0.1, 0.005, 0.27, 0, 0.001, 0, i % 2 ? P5.weave : P1.nightBlue); g.shell('b', 0.056, 0.032, 0.08, 0, 0.006, -0.02, c); for (const s of [-1, 1]) { g.shell('bf', 0.021, 0.022, 0.09, s * 0.015, 0.006, 0.062, i % 3 ? 0x4a4a52 : sk); g.tube([s * 0.03, 0.02, -0.045], [s * 0.052, 0.022, -0.085], 0.008, c, false, 3); g.tube([s * 0.052, 0.022, -0.085], [s * 0.014, 0.018, -0.1], 0.007, sk, false, 3); }
  g.shell('b', 0.032, 0.032, 0.032, 0, 0.014, -0.082, sk); g.shell('bf', 0.035, 0.036, 0.014, 0, 0.012, -0.104, 0x241e1a);
}

function skyShell(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), coral = [P1.coral, 0xe0dce0, 0xd8ccb4][v], nacre = [P5.shell, 0xf2ece2, 0xece8f2][v], NIGHT = [0x2e4a86, 0x3d3480, 0x24507a][v], neon = P5.neon, pearl = P5.neon2;
  // la vieille cour du marae, ses pierres dressées ; l'ahu de basalte, qui porte maintenant la coque
  soil(f, [[0, 0.84, 0.28], [-0.8, 0.5, 0.24], [0.8, 0.5, 0.26]], P5.shellD, 1510); f.shell('b', 1.5, 0.012, 1.16, 0, 0, 0.1, dark(coral, 0.62)); slabs(f, -0.74, 0.74, -0.46, 0.67, 10, 7, 0.0135, [coral, coral, dark(coral, 0.9), dark(coral, 0.96), dark(coral, 0.82)], 1501, { skip: (x, z) => Math.hypot(x, z - 0.33) < 0.28 });
  for (const s of [-1, 1]) { stoneRow(f, [s * 0.78, -0.42], [s * 0.78, 0.62], 7, 1520 + s, 0.08, 0.16); stoneRow(f, [s * 0.68, 0.7], [s * 0.3, 0.7], 4, 1540 + s, 0.04, 0.08); }
  paepae(f, 0, -0.5, 1.36, 0.78, 0.07, 1550, { top: coral, step: false }); paepae(up(f, 0.08), 0, -0.48, 0.96, 0.56, 0.06, 1551, { top: coral, step: false });

  // la coque du ciel : nacre tressée dehors, la nuit dedans, plus claire vers l'horizon
  bowl(f, R, 18, 6, false, [nacre, P5.shellD]); bowl(f, R - 0.026, 18, 6, true, [dark(NIGHT, 0.72), dark(NIGHT, 0.9), NIGHT, dark(NIGHT, 1.35)]);
  { const lip: number[] = [], glow: number[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2, b = ((i + 1) / 18) * PI * 2, o0 = onShell(OPEN, a, R + 0.014), o1 = onShell(OPEN, b, R + 0.014), n0 = onShell(OPEN, a, R - 0.034), n1 = onShell(OPEN, b, R - 0.034), h = (q: V3): V3 => [q[0] + AX[0] * 0.022, q[1] + AX[1] * 0.022, q[2] + AX[2] * 0.022]; lip.push(...h(o0), ...h(n1), ...h(o1), ...h(o0), ...h(n0), ...h(n1), ...o0, ...h(o0), ...o1, ...o1, ...h(o0), ...h(o1), ...n0, ...n1, ...h(n0), ...n1, ...h(n1), ...h(n0)); const e = onShell(OPEN, a, R - 0.014), g = onShell(OPEN, b, R - 0.014), e2 = onShell(OPEN, a, R - 0.004), g2 = onShell(OPEN, b, R - 0.004), l = (q: V3): V3 => [q[0], q[1] + AX[1] * 0.0235, q[2] + AX[2] * 0.0235]; glow.push(...l(e2), ...l(g), ...l(g2), ...l(e2), ...l(e), ...l(g)); } soup(f, lip, 0, 0, 0, nacre); soup(f, glow, 0, 0, 0, neon, 'neon'); }
  // les trente-deux maisons du compas d'étoiles, en perles sur l'horizon de la coque : les quatre grandes aux points cardinaux
  for (let i = 0; i < 32; i++) { const q = onShell(OPEN, (i / 32) * PI * 2, R - 0.01), big = i % 8 === 0; if (i % 2 && !big) { f.add(new THREE.OctahedronGeometry(0.0075), q[0], q[1] + AX[1] * 0.03, q[2] + AX[2] * 0.03, P5.nacre); continue; } f.add(new THREE.OctahedronGeometry(big ? 0.024 : 0.012), q[0], q[1] + AX[1] * 0.034, q[2] + AX[2] * 0.034, big ? pearl : neon, 'neon'); }
  // ses nervures de nacre et les arcs qui la portent, liés à l'ahu
  for (let k = 0; k < 7; k++) { const a = -PI / 2 + (k - 3) * 0.86; for (let j = 0; j < 4; j++) f.tube(onShell(0.3 + j * 0.3, a, R + 0.008), onShell(0.6 + j * 0.3, a, R + 0.008), 0.0095, P5.shellD, false, 4); }
  for (const s of [-1, 1]) for (const [x, z, a, t] of [[0.42, -0.16, -0.75, 0.95], [0.5, -0.5, -0.25, 0.75], [0.3, -0.8, 0.5, 0.65]]) { const q = onShell(t, s > 0 ? a : PI - a, R + 0.01), m: V3 = [s * (x + 0.05), 0.24, z]; f.tube([s * x, 0.07, z], m, 0.02, nacre, false, 6); f.tube(m, q, 0.017, nacre, false, 6); lash(f, [s * x, 0.07, z], m, 0.4, 0.02, [P5.neon, P2.lashBlack, P5.neon], 0.014); }

  // le ciel des navigateurs : il tourne autour du pôle, au fond de la coque
  { const pv = f.w(...C), F = f.on(K.turn(pv, AX, 0.05), pv);
    const line = (P: [number, number][], c: number) => { for (let i = 0; i + 1 < P.length; i++) F.tube(sky(...P[i]), sky(...P[i + 1]), 0.0058, c, 'neon', 3); };
    // le grand hameçon, la Croix du Sud, Matariki, la pirogue (les trois rois et leur voile), le cerf-volant
    const HOOK: [number, number][] = [[-0.42, 0.92], [-0.62, 0.72], [-0.68, 0.46], [-0.64, 0.2], [-0.72, -0.06], [-0.92, -0.2], [-1.1, -0.06], [-1.06, 0.16]]; line(HOOK, neon); HOOK.forEach(([a, b], i) => star(F, a, b, i === 2 ? 0.042 : 0.028, i === 2 ? 0xffc89a : pearl, true));
    const CROSS: [number, number][] = [[0.5, -0.5], [0.72, -0.94], [0.44, -0.8], [0.82, -0.66]]; line([CROSS[0], CROSS[1]], neon); line([CROSS[2], CROSS[3]], neon); CROSS.forEach(([a, b]) => star(F, a, b, 0.034, pearl, true));
    for (const [a, b, s] of [[0.62, 0.72, 0.026], [0.7, 0.8, 0.02], [0.72, 0.68, 0.022], [0.8, 0.76, 0.018], [0.66, 0.6, 0.017], [0.8, 0.64, 0.016], [0.88, 0.84, 0.014]]) star(F, a, b, s, pearl, true);
    const BOAT: [number, number][] = [[-0.5, -0.86], [-0.3, -0.94], [-0.08, -0.98], [-0.2, -0.6], [-0.3, -0.94]]; line(BOAT, neon); BOAT.slice(0, 4).forEach(([a, b]) => star(F, a, b, 0.026, pearl, true));
    const KITE: [number, number][] = [[0.98, 0.0], [1.18, 0.2], [1.2, -0.12], [0.98, 0.0]]; line(KITE, neon); KITE.slice(0, 3).forEach(([a, b]) => star(F, a, b, 0.022, pearl, true));
    // la voie de lait, en semis serré le long d'un arc, et les étoiles perdues ; le pôle, qui ne bouge pas
    for (let k = 0; k < 46; k++) { const t = -1.2 + (k / 45) * 2.4, w = (H(k, 81) - 0.5) * 0.34; star(F, t * 0.72 + w * 0.7, t * 0.72 * -0.5 + 0.12 + w, 0.008 + H(k, 82) * 0.009, k % 3 ? 0xc8c0ff : neon); }
    for (let k = 0; k < 34; k++) { const a = H(k, 83) * 6.3, t = 0.25 + Math.sqrt(H(k, 84)) * 1.1; star(F, Math.cos(a) * t, Math.sin(a) * t, 0.007 + H(k, 85) * 0.006, k % 4 ? pearl : 0xffd8b0); }
    star(F, 0, 0, 0.05, pearl, true); { const q = sky(0, 0); F.add(new THREE.OctahedronGeometry(0.014), q[0], q[1], q[2], P5.nacre); } }

  // le bassin noir et la pirogue double qui ne bouge pas : c'est le ciel qui tourne autour d'elle
  f.wall(0.285, 0.3, 0.032, 18, 0, 0.012, 0.33, P0.basalt); f.add(new THREE.RingGeometry(0.255, 0.285, 18).rotateX(-PI / 2), 0, 0.044, 0.33, P0.basaltL); f.add(discWater(0.256, 18, 0.03), 0, 0.036, 0.33, 0x1e3048);
  starRing(f, 0, 0.047, 0.33, 0.27, { t: 0.0035, ticks: false }); for (let k = 0; k < 9; k++) { const a = H(k, 91) * 6.3, r = 0.1 + H(k, 92) * 0.13; f.add(new THREE.CircleGeometry(0.005, 4).rotateX(-PI / 2), Math.cos(a) * r, 0.0385, 0.33 + Math.sin(a) * r, pearl, 'neon'); }
  { const g = up(f.sub(0, 0.33, PI / 2), 0.034), w = 0x7a5a40; for (const s of [-1, 1]) canoeHull(g, 0, 0, s * 0.062, 0.42, 0.026, 0.045, w, { sheer: 0.04 }); for (const x of [-0.11, 0, 0.11]) g.tube([x, 0.05, -0.09], [x, 0.05, 0.09], 0.006, P0.postD, false, 4); g.box(0.2, 0.008, 0.1, -0.01, 0.054, 0, P0.bamboo);
    // (la voile roulée sur sa vergue, le balancier de la barre ; la navigatrice debout, les deux élèves)
    g.tube([-0.12, 0.062, 0.0], [-0.03, 0.27, 0.0], 0.006, P0.postD, false, 4); g.tube([-0.1, 0.075, 0.016], [0.06, 0.14, 0.03], 0.013, P2.sail, false, 5);
    folk(K, g, 0.05, 0, PI / 2, 0x5a4a9a, { y: 0.062, hair: OLD, long: true, skirt: 0x5a4a9a, L: [-0.045, 0.13, 0.03], R: [0.05, 0.27, 0.08] }); folk(K, g.sub(-0.045, -0.034, PI / 2, 0.8), 0, 0, 0, cloth(5, 1), { sit: true, y: 0.1, R: [0.05, 0.27, 0.06] }); folk(K, g.sub(-0.045, 0.034, PI / 2, 0.8), 0, 0, 0, cloth(5, 3), { sit: true, y: 0.1 }); }

  // ceux qui regardent, couchés sur leurs nattes, de part et d'autre du bassin
  [[-0.4, 0.16, PI + 0.5], [-0.55, 0.24, PI + 0.4], [-0.42, 0.5, PI + 0.55], [-0.58, 0.56, PI + 0.4], [0.4, 0.14, PI - 0.5], [0.42, 0.44, PI - 0.6]].forEach(([x, z, r], i) => gazer(up(f, 0.014), x, z, r, i + v, i === 1 || i === 4 ? 0.72 : 1));
  // la leçon du compas : seize coquillages en rond sur la natte, une petite pirogue au milieu, l'ancien et trois enfants
  { const g = up(f.sub(0.62, 0.29, 0.2), 0.014); g.wall(0.115, 0.115, 0.004, 12, 0, 0, 0, P1.mat); g.add(new THREE.CircleGeometry(0.115, 12).rotateX(-PI / 2), 0, 0.004, 0, P1.mat); for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2; g.add(new THREE.OctahedronGeometry(k % 4 ? 0.008 : 0.013), Math.cos(a) * 0.092, 0.011, Math.sin(a) * 0.092, k % 4 ? P5.nacre : neon, k % 4 ? false : 'neon'); } canoeHull(g, 0, 0.006, 0, 0.09, 0.012, 0.016, 0x7a5a40, { ry: 0.7, far: true }); clawSail(g, 0, 0.02, 0, 0.07, { ry: 0.7, far: true });
    folk(K, g, 0.0, -0.16, 0, cloth(5, 2), { sit: true, y: 0.03, hair: OLD, beard: [OLD, 0.03], R: [0.03, 0.08, 0.1] }); for (const [x, z, r, c] of [[0.14, 0.09, -2.2, 4], [-0.13, 0.1, 2.3, 0], [0.01, 0.17, PI, 3]]) folk(K, g.sub(x, z, r, 0.72), 0, 0, 0, cloth(5, c), { sit: true, y: 0.03, ...(c === 0 ? { L: [-0.03, 0.09, 0.08] as V3 } : {}) }); }
  // celle qui mesure une étoile à la main tendue, le couple debout, un enfant sur des épaules
  folk(K, f, -0.68, -0.02, PI - 0.7, cloth(5, 4), { y: 0.014, R: [0.03, 0.17, 0.075], long: true }); { const g = folk(K, f, 0.31, 0.62, PI + 0.4, cloth(5, 5), { L: [-0.03, 0.2, 0.01], R: [0.03, 0.2, 0.01] }); folk(K, g.sub(0, -0.004, 0, 0.62), 0, 0, 0, cloth(5, 1), { sit: true, y: 0.3, R: [0.06, 0.46, 0.04] }); } folk(K, f, 0.2, 0.67, PI + 0.2, cloth(5, 0), { long: true, L: [-0.045, 0.13, 0.03] });

  // le chemin d'étoiles depuis l'entrée, les lampes basses, les jardins de taros et d'algues, les cocotiers, les sternes
  for (let k = 0; k < 5; k++) f.add(new THREE.CircleGeometry(0.012 - k * 0.001, 4).rotateX(-PI / 2), (k % 2 ? 1 : -1) * 0.03, 0.004, 0.94 - k * 0.055, k % 2 ? neon : pearl, 'neon');
  for (const [x, z] of [[-0.9, 0.66], [0.92, 0.7], [-0.88, -0.24], [0.88, -0.24]]) lamp5(f, x, z, 0.16); for (const s of [-1, 1]) { f.shell('b', 0.2, 0.04, 0.3, s * 0.87, 0, -0.66, P5.shellD); f.shell('btrlf', 0.17, 0.045, 0.27, s * 0.87, 0, -0.66, 0x5a4434); for (let k = 0; k < 4; k++) fern(up(f, 0.044), s * (0.83 + (k % 2) * 0.08), -0.76 + k * 0.065, 0.055, k + 7, k % 2 ? P5.algae : 0x4f8a3e); }
  for (const [x, z, s, c] of [[-0.93, 0.12, 0.08, 0x5e8f3e], [0.94, 0.16, 0.08, 0x8a3a3a], [-0.9, 0.42, 0.06, 0x8a3a3a], [0.6, 0.76, 0.05, P5.algae], [-0.66, 0.78, 0.05, P5.algae]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c);
  cocotier(f, -0.9, 0.84, 0.6, 1591, { lean: 0.07, ry: 2.6 }); cocotier(f, 0.93, -0.9, 0.8, 1592, { lean: 0.05, ry: 2.2 }); { const q = onShell(OPEN, PI / 2 + 0.24, R - 0.01); tern(f, q[0], q[1] + 0.03, q[2] + 0.01, 0.3); tern(f, q[0] - 0.09, q[1] + 0.015, q[2] + 0.02, 2.6); }

  if (!K.far) return;
  const q = new Lean(K.far()); q.shell('b', 1.5, 0.014, 1.16, 0, 0, 0.1, coral); for (const s of [-1, 1]) q.shell('b', 0.04, 0.11, 1.08, s * 0.78, 0, 0.1, P0.basalt); paepae(q, 0, -0.5, 1.36, 0.78, 0.07, 0, { top: coral, far: true }); paepae(up(q, 0.07), 0, -0.48, 0.96, 0.56, 0.07, 0, { top: coral, far: true });
  bowl(q, R, 12, 3, false, [nacre, P5.shellD]); bowl(q, R - 0.02, 12, 3, true, [dark(NIGHT, 0.8), NIGHT, dark(NIGHT, 1.3)]); { const rim: number[] = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, b = ((i + 1) / 12) * PI * 2, o0 = onShell(OPEN + 0.03, a, R + 0.02), o1 = onShell(OPEN + 0.03, b, R + 0.02), n0 = onShell(OPEN + 0.03, a, R - 0.035), n1 = onShell(OPEN + 0.03, b, R - 0.035); rim.push(...o0, ...n1, ...o1, ...o0, ...n0, ...n1); } soup(q, rim, 0, 0, 0, neon, 'neon'); }
  for (const s of [-1, 1]) q.tube([s * 0.42, 0.07, -0.16], onShell(0.95, s > 0 ? -0.75 : PI + 0.75, R), 0.022, nacre, false, 4); q.wall(0.3, 0.3, 0.04, 10, 0, 0.012, 0.33, P0.basalt); q.add(new THREE.CircleGeometry(0.27, 10).rotateX(-PI / 2), 0, 0.053, 0.33, 0x1e3048); canoeHull(q, 0, 0.04, 0.33, 0.42, 0.08, 0.05, 0x7a5a40, { ry: PI / 2, far: true }); q.shell('b', 0.05, 0.15, 0.05, 0, 0.06, 0.28, 0x5a4a9a);
  for (const [x, z, c] of [[-0.45, 0.3, 1], [0.5, 0.3, 3], [-0.52, 0.55, 2]]) q.shell('b', 0.09, 0.05, 0.2, x, 0.012, z, cloth(5, c)); cocotier(q, -0.81, 0.81, 0.6, 1591, { far: true, lean: 0.03, crown: 0.14 }); cocotier(q, 0.82, -0.82, 0.8, 1592, { far: true, lean: 0.02, crown: 0.14 });
}

export const MODELS: MahinaMaquettes = { temple: { size: 2, ages: { 1: marae, 2: firstFruits, 3: flowerRug, 4: homecoming, 5: skyShell } } };
