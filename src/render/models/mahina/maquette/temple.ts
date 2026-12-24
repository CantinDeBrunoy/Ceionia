import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { discWater } from '../../../buildingWater';
import { P0, P1, P2, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, clawSail, cocoLamp, cocotier, facet, fern, gourd, lash, paepae, palmRoof, pod, posts, soil, soup, starRing, tapaBand, torch, up } from '../pieces';
import { lamp5, rope } from './frontForge';

/**
 * Le temple des Mahina (2 × 2) façon maquette (lot 12d, 24 déc. 2026) : un lieu respecté, sans gag. La même cour pavée de
 * corail, bordée de pierres dressées, et le même ahu de basalte au fond traversent les âges.
 * - Âge 1, le marae et la corde des ancêtres : une longue corde à nœuds, un nœud par génération, part du doyen au pied de l'ahu
 *   et s'enroule dans la cour, de main en main, des plus vieux aux plus jeunes, jusqu'au tout-petit au milieu.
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

export const MODELS: MahinaMaquettes = { temple: { size: 2, ages: { 1: marae, 5: skyShell } } };
