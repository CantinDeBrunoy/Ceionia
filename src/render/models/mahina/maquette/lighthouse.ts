import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import type { ModelOpts } from '../../../models';
import { H, Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { flames, limb } from '../../../fire';
import { K as MK, P0, P1, P2, P3, P4, P5, dark } from '../kit';
import { basket, chips, cocotier, facet, fern, frond, gourd, hen, lash, log, palmRoof, pig, pod, smokeAt, soil, starRing, stone, tapaBand, tapaRing, torch, up, vaa } from '../pieces';
import { gasLamp, kid, lamp4, lamp5, rope, still } from './frontForge';
import { dot, elder, sitDog } from './temple';

/**
 * Le feu de la passe des Mahina (2 × 2) façon maquette, de -1 à 1, âges 2 à 5 (lot 13m, 25 déc. 2026). Un peuple qui navigue aux
 * étoiles n'a pas besoin d'un phare : alors il s'en sert pour autre chose. Le faisceau tournant part du cœur de chaque lanterne
 * (`lit`, voir `beacon.ts`), et la tour garde sa hauteur : on la voit de la mer. Pas d'eau dessinée, la grève est à gauche.
 * - Âge 2, la grillade (`grill`) : le village fait griller son poisson au feu de la tour, au bout de perches immenses.
 * - Âge 3, la boîte à musique (`musicBox`) : la lampe tourne par un mouvement d'horlogerie, on y a mis de la musique.
 * - Âge 4, la lampe de chevet (`bedside`) : on a mis un abat-jour, depuis tout le quartier vient lire au lit.
 * - Âge 5, les chats (`cats`) : le faisceau tourne, et tous les chats de l'île courent après.
 */
const PI = Math.PI, HAIR = 0x1e1a1a, BRASS = 0xd0a444, LIT = 0xffd08a;
/** Le faisceau, au cœur de la lanterne : sa couleur, ses tours par seconde. Il n'est pas dans le kit des modèles façon maquette, on le prend dans celui des vagues */
const lit = (x: number, y: number, z: number, color: number, speed: number) => MK.beam?.(x, y, z, color, speed);
/** Le cap : la grève à gauche, ses galets, les rochers de basalte au bord. 150 triangles, 12 de loin */
function cape(f: Lean, sand: number, seed: number, lod = false) {
  if (lod) { f.add(new THREE.CircleGeometry(0.3, 6).scale(0.8, 2.6, 1).rotateX(-PI / 2), -0.74, 0.006, 0.05, sand); return; }
  soil(f, [[-0.72, -0.56, 0.27], [-0.76, -0.12, 0.24], [-0.74, 0.32, 0.26], [-0.7, 0.72, 0.27]], sand, seed);
  for (let k = 0; k < 11; k++) stone(f, -0.93 + H(k, seed) * 0.06, 0, -0.86 + k * 0.17, 0.03 + H(k, seed + 1) * 0.035, k % 3 ? P0.basalt : P0.basaltL, seed + k, 0.75);
  for (let k = 0; k < 6; k++) stone(f, -0.5 + H(k, seed + 2) * 0.05, 0, -0.8 + k * 0.32, 0.014, 0xc2b8a2, seed + 20 + k);
}

// ---------- Les Grands Voyages : la grillade ----------

const T2 = { x: -0.04, z: -0.06, y: 1.38 };
/** Ce qui cuit au bout d'une perche, la perche au milieu : poisson, thon, langouste, crevettes en brochette, fruit à pain, poisson brûlé */
type Food = 'fish' | 'tuna' | 'lobster' | 'shrimps' | 'bread' | 'burnt';
function food(g: Lean, x: number, y: number, z: number, what: Food, c: number, s = 1) {
  const O = (r: number, sx: number, sy: number, sz: number, dx: number, dy: number, col: number) => g.add(new THREE.OctahedronGeometry(r * s).scale(sx, sy, sz), x + dx * s, y + dy * s, z, col);
  if (what === 'bread') { O(0.05, 1, 1.1, 1, 0, 0, 0x9aa84a); return; }
  if (what === 'shrimps') { for (let k = 0; k < 4; k++) O(0.026, 1.2, 0.7, 0.6, (k % 2 ? 1 : -1) * 0.006, -0.06 + k * 0.036, k % 2 ? 0xf0805a : 0xe86848); return; }
  if (what === 'lobster') { O(0.05, 0.5, 1.4, 0.4, 0, 0, 0xd8402a); for (const e of [-1, 1]) { facet(g, [[x + e * 0.01 * s, y + 0.05 * s, z], [x + e * 0.055 * s, y + 0.09 * s, z], [x + e * 0.03 * s, y + 0.13 * s, z]], 0xe85a3a, true); facet(g, [[x, y - 0.06 * s, z], [x + e * 0.035 * s, y - 0.1 * s, z], [x, y - 0.09 * s, z]], 0xe85a3a, true); } return; }
  const k = what === 'tuna' ? 1.75 : 1, d = dark(c, 0.72); O(0.062 * k, 1, 0.44, 0.34, 0, 0, c); O(0.05 * k, 0.9, 0.3, 0.38, 0.004, -0.008 * k, 0xf0e0c0);
  facet(g, [[x - 0.045 * k * s, y, z], [x - 0.098 * k * s, y + 0.034 * k * s, z], [x - 0.082 * k * s, y, z], [x - 0.098 * k * s, y - 0.034 * k * s, z]], d, true); facet(g, [[x + 0.012 * k * s, y + 0.02 * k * s, z], [x - 0.02 * k * s, y + 0.046 * k * s, z], [x - 0.028 * k * s, y + 0.014 * k * s, z]], d, true);
}
/** Une perche : son angle autour de la tour, la distance de son pied, la hauteur de son bout, ce qu'elle cuit, et qui la tient (`n` : à deux) */
interface Rod { a: number; r: number; y: number; food: Food; c: number; wear: number; n?: number; s?: number }
const RODS: Rod[] = [
  { a: 0.02, r: 0.74, y: 1.56, food: 'fish', c: 0x5a86a8, wear: 0x8e3a24 }, { a: 0.7, r: 0.82, y: 1.7, food: 'tuna', c: 0x3e5a7a, wear: 0xd8b070, n: 2 }, { a: 1.12, r: 0.64, y: 1.5, food: 'shrimps', c: 0, wear: 0xe9dcc0 },
  { a: 1.5, r: 0.84, y: 1.62, food: 'fish', c: 0xd8604a, wear: 0x7a3f22 }, { a: 1.92, r: 0.66, y: 1.52, food: 'bread', c: 0, wear: 0xb0683a }, { a: -0.42, r: 0.68, y: 1.64, food: 'lobster', c: 0, wear: 0x24466e },
  { a: -0.86, r: 0.8, y: 1.54, food: 'fish', c: 0xe0b04a, wear: 0xe9dcc0 }, { a: -1.32, r: 0.64, y: 1.6, food: 'burnt', c: 0x2a2624, wear: 0x8e3a24 }, { a: -1.86, r: 0.74, y: 1.52, food: 'fish', c: 0x6a9a7a, wear: 0xb0683a },
  { a: 3.0, r: 0.72, y: 1.62, food: 'shrimps', c: 0, wear: 0x7a3f22 }, { a: -2.55, r: 0.74, y: 1.56, food: 'fish', c: 0xd8803a, wear: 0xe9dcc0 },
  { a: 2.35, r: 0.6, y: 1.5, food: 'lobster', c: 0, wear: 0x24466e }, { a: 0.36, r: 0.88, y: 1.46, food: 'bread', c: 0, wear: 0xb0683a },
];
/** La frégate, noire à gorge rouge, qui se sert ; tournée vers +x local. 30 triangles */
function frigate(f: Lean, x: number, y: number, z: number, ry: number, s = 1) {
  const g = up(f.sub(x, z, ry, s), y), B = 0x24242a; g.add(new THREE.OctahedronGeometry(0.03).scale(2, 0.7, 0.7), 0, 0, 0, B); g.add(new THREE.OctahedronGeometry(0.016), 0.036, -0.012, 0, 0xc8302a); g.tube([0.055, 0.004, 0], [0.095, -0.004, 0], 0.004, 0xd8c8a0, false, 3);
  for (const e of [-1, 1]) { facet(g, [[0.026, 0.008, e * 0.012], [0.034, 0.05, e * 0.1], [-0.02, 0.04, e * 0.1], [-0.022, 0.008, e * 0.012]], B, true); facet(g, [[0.034, 0.05, e * 0.1], [-0.05, 0.03, e * 0.2], [-0.02, 0.04, e * 0.1]], dark(B, 1.4), true); facet(g, [[-0.05, 0, 0], [-0.12, 0.004, e * 0.03], [-0.07, 0, e * 0.002]], B, true); }
}
function grill(p: Parts, K: ModelKit, v: number, o: ModelOpts) {
  const f = new Lean(p), { x: X, z: Z, y: Y } = T2, seed = 4200 + v * 3, roof = [0, -6, 6][v], G = f.sub(X, Z);
  cape(f, 0xc8b88e, seed); soil(f, [[X, Z, 0.62], [0.5, 0.5, 0.3], [0.45, -0.4, 0.3]], P2.earth, seed + 40); chips(f, 0.1, 0.3, 0.5, 14, 0xb89a68, seed + 41);
  // le cairn, les quatre perches liées de noir et de rouge, leurs croix, la plate-forme et le feu
  for (let k = 0; k < 11; k++) { const a = (k / 11) * PI * 2; stone(G, Math.sin(a) * 0.23, 0, Math.cos(a) * 0.23, 0.085, k % 2 ? P0.basalt : P0.basaltL, seed + k, 0.9); } G.cyl(0.18, 0.23, 0.13, 8, 0, 0, 0, P0.basalt);
  const leg = (i: number, t: number): V3 => { const a = PI / 4 + (i * PI) / 2, r = 0.2 - t * 0.075; return [Math.sin(a) * r, 0.08 + t * (Y - 0.08), Math.cos(a) * r]; };
  for (let i = 0; i < 4; i++) {
    limb(G, leg(i, 0), leg(i, 1.09), 0.02, 0.014, P0.post, 5); for (const t of [0.34, 0.64, 0.93]) { G.tube(leg(i, t), leg((i + 1) % 4, t), 0.0085, P0.bamboo, false, 4); lash(G, leg(i, t - 0.03), leg(i, t + 0.03), 0.5, 0.019); }
    G.tube(leg(i, 0.05), leg((i + 1) % 4, 0.34), 0.006, P0.postD, false, 3); if (i % 2) G.tube(leg((i + 1) % 4, 0.36), leg(i, 0.64), 0.006, P0.postD, false, 3);
  }
  for (let k = 0; k < 7; k++) G.shell('b', 0.044, 0.014, 0.34, -0.15 + k * 0.05, Y, 0, k % 2 ? P0.post : dark(P0.post, 0.88)); G.cup(0.115, 0.07, 0.06, 8, 0, Y + 0.014, 0, P0.basalt); G.add(new THREE.CircleGeometry(0.1, 8).rotateX(-PI / 2), 0, Y + 0.077, 0, 0xff7a2a, true);
  flames(G, 0, Y + 0.07, 0, 1.55, 5, seed); smokeAt(K, G, 0, Y + 0.42, 0, 1); lit(X, Y + 0.2, Z, 0xffc070, 0.07);
  { const A: V3 = [-0.02, 0, -0.32], B: V3 = [-0.02, Y + 0.06, -0.17]; for (const s of [-0.026, 0.026]) G.tube([A[0] + s, A[1], A[2]], [B[0] + s, B[1], B[2]], 0.006, P0.bamboo, false, 3); for (let k = 1; k < 13; k++) { const t = k / 13; G.tube([-0.046, B[1] * t, A[2] + (B[2] - A[2]) * t], [0.006, B[1] * t, A[2] + (B[2] - A[2]) * t], 0.004, P0.postD, false, 3); } }
  // le gardien du feu, tout en haut : il retourne les poissons des autres, et chasse la frégate de sa pince
  { const h = up(G, Y + 0.014), g = folk(K, h, -0.125, 0.115, 1.7, 0xe9dcc0, { apron: 0x5e8f3e, L: [-0.05, 0.12, 0.03], R: [0.04, 0.2, 0.04], work: { s: 1, amp: 0.5, freq: 1.5, tool: (q, m) => { for (const e of [-1, 1]) q.tube([m[0] + e * 0.004, m[1], m[2]], [m[0] + e * 0.012, m[1] + 0.1, m[2] + 0.05], 0.004, P0.bamboo, false, 3); } } }); g.wall(0.02, 0.034, 0.02, 7, 0, 0.176, 0, P1.mat); }
  { const at: V3 = [X + 0.27, Y + 0.44, Z + 0.1], draw = (q: Parts) => { const g = new Lean(q); frigate(g, at[0], at[1], at[2], -1.1, 1.15); food(new Lean(q, at[0], at[2], -1.1), 0.14, at[1] - 0.05, 0, 'fish', 0xd8a04a, 0.9); }; if (K.fan) K.fan(draw, at, [1, 0, 0.4], 0.16, 1.1, 0, 0.05); else draw(p); }
  // les perches de tout le village, le poisson au bout, et ceux qui les tiennent
  RODS.forEach((r, k) => {
    const g = G.sub(0, 0, r.a), A: V3 = [0, 0.004, r.r], M: V3 = [0, r.y * 0.55, r.r * 0.52 + 0.07], T: V3 = [0, r.y, 0.18], big = r.food === 'tuna';
    const draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]); limb(h, A, M, big ? 0.012 : 0.009, 0.0075, k % 2 ? P0.bamboo : dark(P0.bamboo, 0.86), 4); limb(h, M, T, 0.0075, 0.004, k % 2 ? P0.bamboo : dark(P0.bamboo, 0.86), 3); if (big) lash(h, A, M, 0.97, 0.009); food(h, 0, r.y - 0.01, 0.2, r.food, r.c, 1.3); if (r.food === 'burnt') { h.cone(0.022, 0.07, 4, 0.02, r.y + 0.018, 0.2, 0xffa040, true); h.cone(0.016, 0.05, 4, -0.03, r.y + 0.018, 0.2, 0xffc860, true); } };
    if (K.fan) K.fan(draw, g.w(...A), [Math.cos(r.a), 0, -Math.sin(r.a)], big ? 0.02 : 0.013, 0.5 + (k % 3) * 0.14, k * 1.7); else draw(p);
    const b = g.sub(0, r.r + 0.045, PI), up2 = k % 3 === 1; folk(K, b, 0, 0, 0, r.wear, { L: [-0.012, 0.1, 0.062], R: [0.012, 0.165, 0.085], skirt: k % 4 === 2 ? P0.tapa : undefined, long: k % 4 === 2, look: up2 ? { amp: 0.2, freq: 0.4, phase: k } : undefined });
    if (r.n) { const c = g.sub(0.075, r.r - 0.05, PI - 0.5); folk(K, c, 0, 0, 0, 0x5e8f3e, { L: [-0.05, 0.17, 0.05], R: [-0.03, 0.22, 0.05], step: 0.03 }); }
  });
  // un petit, un bâton de petit : il y croit. Le chien aussi
  { const g = G.sub(0, 0, 0.36), h = g.sub(0, 0.52, PI); kid(K, h, 0, 0, 0, 0xe0a93a, { L: [-0.012, 0.13, 0.05], R: [0.014, 0.19, 0.05] }); limb(h, [0.004, 0.09, 0.03], [0, 0.35, 0.1], 0.006, 0.004, P0.bamboo, 3); food(h, 0, 0.35, 0.1, 'fish', 0x5a86a8, 0.42); sitDog(f, g.X(0.12, 0.5), g.Z(0.12, 0.5), g.ry + PI - 0.5, 0xc8a070); }
  // ceux qui ont fini : la natte, les arêtes, la grand-mère qui se lèche les doigts ; les paniers du jour, le cochon qui se sert
  { const g = f.sub(0.76, 0.78, -2.35); g.box(0.36, 0.008, 0.28, 0, 0, 0, P1.mat); tapaBand(g, 0, 0.0085, 0.1, 0.34, 0.001); elder(K, g, -0.08, -0.05, 0.3, 0x8e3a24, { sit: true, y: 0.02, bun: true, L: [-0.02, 0.09, 0.035], R: [0.035, 0.05, 0.05], work: { s: 1, amp: 0.4, freq: 0.7 } }); kid(K, g, 0.09, -0.04, -0.3, 0xd8b070, { sit: true, y: 0.02, L: [-0.03, 0.09, 0.05], R: [0.03, 0.09, 0.05] });
    for (const [x, z, r] of [[-0.03, 0.09, 0.3], [0.06, 0.08, 1.2]]) { const h = g.sub(x, z, r); h.tube([-0.035, 0.014, 0], [0.035, 0.014, 0], 0.003, 0xf4ecd8, false, 3); for (let k = 0; k < 3; k++) h.box(0.004, 0.003, 0.026 - k * 0.006, 0.012 - k * 0.018, 0.013, 0, 0xf4ecd8); h.add(new THREE.OctahedronGeometry(0.011), 0.04, 0.015, 0, 0xf4ecd8); } }
  // le plat du soir : les fruits à pain, les feuilles, la demi-noix de sel ; celui dont le poisson a brûlé n'a plus d'appétit
  { const g = f.sub(0.3, 0.92, 0.2); g.box(0.2, 0.012, 0.09, 0, 0, 0, P1.carved); for (let k = 0; k < 4; k++) g.add(new THREE.OctahedronGeometry(0.026).scale(1, 0.8, 1), -0.07 + k * 0.046, 0.026, (k % 2) * 0.02 - 0.01, k % 2 ? 0x9aa84a : 0xd8a86a, false, 0, 0, k); frond(g, 0.02, 0.013, 0.02, 0.1, 0.4, 0x5e8f3e); frond(g, -0.03, 0.013, -0.01, 0.1, 2.7, 0x6f9e46); }
  basket(f, -0.34, 0, 0.84, 0.055, 0x7a9ab0); basket(f, -0.22, 0, 0.9, 0.045, 0xd8705a); for (let k = 0; k < 4; k++) f.add(new THREE.OctahedronGeometry(0.034).scale(1, 0.4, 0.4), -0.34 + (H(k, 5) - 0.5) * 0.07, 0.07 + k * 0.007, 0.84 + (H(k, 6) - 0.5) * 0.06, [0x5a86a8, 0xd8604a, 0xa8b8c0, 0xe0b04a][k], false, 0, 0, k * 1.3); pig(f, -0.1, 0, 0.93, PI + 0.25, 0x4a3c36, 1.1);
  // la maison des guetteurs, sa réserve de bois ; la pirogue rentrée à l'odeur, tirée sur la grève ; le cocotier, les torches
  { const g = f.sub(0.64, -0.68, -0.6); g.shell('b', 0.42, 0.05, 0.34, 0, 0, 0, P0.basalt); for (const [x, z] of [[-0.14, 0.1], [0.14, 0.1], [-0.14, -0.1], [0.14, -0.1]]) g.wall(0.011, 0.012, 0.17, 4, x, 0.05, z, P2.lashRed); g.shell('tb', 0.28, 0.13, 0.17, 0, 0.05, -0.03, P1.carved); g.plate(0.08, 0.11, 0.004, 0.03, 0.05, 0.057, LIT, true); palmRoof(g, 0, 0.2, 0, 0.14, 0.18, 0.2, { rows: 3, segs: 5, lash: [P2.lashBlack, P2.lashRed] }); }
  for (let k = 0; k < 6; k++) { const y = 0.018 + Math.floor(k / 3) * 0.032; log(f, [0.26 + (k % 3) * 0.036, y, -0.88], [0.26 + (k % 3) * 0.036, y, -0.7], 0.017); }
  vaa(f, -0.72, 0.01, 0.42, 0.46, { ry: PI / 2 + 0.15, c: P1.carved, sail: 0.42, sailC: P2.sail, lash: [P2.lashBlack, P2.lashRed] }); folk(K, f, -0.56, 0.12, 1.2, 0x24466e, { L: [-0.05, 0.1, 0.05], R: [0.03, 0.14, 0.05], step: 0.04, look: { amp: 0.25, freq: 0.5 } }); gourd(f, -0.6, 0, 0.7, 1.1);
  cocotier(f, 0.76, 0.12 + roof * 0.01, 0.62, 4230 + v, { lean: 0.05, crown: 0.2 }); torch(f, 0.42, 0, 0.9, 0.26); torch(f, -0.46, 0, 0.62, 0.26); torch(f, 0.86, 0, -0.32, 0.26); fern(f, 0.92, -0.92, 0.1, 7); fern(f, 0.3, -0.62, 0.08, 9); fern(f, 0.94, 0.42, 0.08, 4);

  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(X, Z); cape(q, 0xc8b88e, seed, true); q.add(new THREE.CircleGeometry(0.72, 9).rotateX(-PI / 2), 0.08, 0.005, 0.05, P2.earth); Q.wall(0.17, 0.27, 0.13, 6, 0, 0, 0, P0.basalt);
  for (let i = 0; i < 4; i++) Q.tube(leg(i, 0), leg(i, 1.05), 0.018, P0.post, false, 3); Q.shell('b', 0.34, 0.03, 0.34, 0, Y, 0, P0.post); Q.cone(0.11, 0.36, 5, 0, Y + 0.03, 0, 0xffa03a, true);
  RODS.forEach((r) => { const g = Q.sub(0, 0, r.a); g.tube([0, 0, r.r], [0, r.y, 0.15], 0.009, P0.bamboo, false, 3); if (r.food !== 'shrimps') g.add(new THREE.OctahedronGeometry(r.food === 'tuna' ? 0.1 : 0.06).scale(1, 0.45, 0.35), 0, r.y - 0.01, 0.2, r.c || 0xd8402a); const [x, , z] = g.w(0, 0, r.r + 0.045); q.wall(0.026, 0.034, 0.17, 3, x, 0, z, r.wear); });
  palmRoof(q, 0.64, 0.2, -0.68, 0.14, 0.18, 0.2, { ry: -0.6, far: true }); q.shell('tb', 0.28, 0.2, 0.2, 0.64, 0, -0.68, P1.carved, false, 0, -0.6); vaa(q, -0.72, 0.01, 0.42, 0.46, { ry: PI / 2 + 0.15, c: P1.carved, sail: 0.42, sailC: P2.sail, far: true }); cocotier(q, 0.76, 0.12, 0.62, 4230 + v, { lean: 0.05, crown: 0.2, far: true });
}

// ---------- La Vapeur : la boîte à musique ----------

/** La boîte : son centre, sa largeur, sa profondeur, le bas, le dessus ; le couvercle s'ouvre vers l'arrière, un peu penché */
const BOX = { x: -0.1, z: -0.1, w: 1.2, d: 1.0, y0: 0.05, y1: 0.4 }, LID = 0.24, KEY: V3 = [0.68, 0.275, -0.1];
/** Un couple de danseurs de bois, raides, peints de laque : elle en robe à volants, lui bras tendu. 74 triangles */
function dolls(g: Lean, x: number, y: number, z: number, ry: number, dress: number, coat: number, lod = false) {
  const h = up(g.sub(x, z, ry), y); h.wall(0.02, 0.055, 0.1, lod ? 4 : 6, 0, 0, 0.034, dress); h.shell('b', 0.04, 0.055, 0.03, 0, 0.1, 0.034, dress); h.shell('b', 0.034, 0.036, 0.034, 0, 0.155, 0.034, 0xb87a4c); h.shell('b', 0.038, 0.016, 0.038, 0, 0.183, 0.036, HAIR);
  h.shell('b', 0.042, 0.09, 0.03, 0, 0, -0.036, 0xf1ede4); h.shell('b', 0.054, 0.072, 0.034, 0, 0.09, -0.036, coat); h.shell('b', 0.034, 0.036, 0.034, 0, 0.162, -0.036, 0xa06a42); if (lod) return; h.wall(0.021, 0.021, 0.034, 6, 0, 0.196, -0.036, 0x24242a); h.add(new THREE.CircleGeometry(0.034, 6).rotateX(-PI / 2), 0, 0.199, -0.036, 0x24242a);
  h.tube([0.026, 0.15, 0.03], [0.085, 0.165, 0], 0.008, 0xb87a4c, false, 3); h.tube([0.028, 0.148, -0.036], [0.085, 0.165, 0], 0.009, coat, false, 3); h.tube([-0.028, 0.14, -0.034], [-0.026, 0.125, 0.03], 0.009, coat, false, 3);
}
/** Une note de musique dorée, plaquée sur une façade (vers +z) */
function note(f: Lean, x: number, y: number, z: number, s: number, c = BRASS) { f.add(new THREE.CircleGeometry(0.018 * s, 6).scale(1.2, 0.85, 1), x, y, z, c); f.plate(0.006 * s, 0.075 * s, 0.002, x + 0.018 * s, y, z, c); facet(f, [[x + 0.018 * s, y + 0.075 * s, z + 0.001], [x + 0.018 * s, y + 0.05 * s, z + 0.001], [x + 0.048 * s, y + 0.036 * s, z + 0.001]], c, true); }
/** Un vrai couple, dans la cour, qui danse de tout son cœur : chacun regarde l'autre */
function waltz(K: ModelKit, f: Lean, x: number, z: number, ry: number, c1: number, c2: number, i: number) {
  const at = f.w(x, 0, z), draw = (q: Parts) => { const g = new Lean(q, at[0], at[2], f.ry + ry), S = still(K); folk(S, g, 0, -0.052, 0, c1, { L: [-0.028, 0.14, 0.07], R: [0.07, 0.17, 0.05], step: 0.02 }); folk(S, g, 0, 0.052, PI, c2, { L: [-0.07, 0.17, 0.05], R: [0.028, 0.14, 0.05], skirt: c2, long: true }); };
  if (K.fan) K.fan(draw, at, [0, 1, 0], 0.7, 0.45, i * 2.1, 0.025); else draw(f.p);
}
/** La tour de chaux à huit pans, ses bandes bleu de nuit, sa galerie, sa lanterne et sa coupole verte, posée en y */
function limeTower(f: Lean, y0: number, h: number, r0: number, r1: number, lod = false) {
  const n = lod ? 1 : 7, m = lod ? 5 : 8, R = (t: number) => r0 + (r1 - r0) * t;
  for (let i = 0; i < n; i++) f.wall(R((i + 1) / n), R(i / n), h / n, m, 0, y0 + (h * i) / n, 0, i === 2 || i === 5 ? P3.nightBlue : i % 2 ? P3.lime : dark(P3.lime, 0.96));
  const top = y0 + h; if (lod) { for (const t of [0.29, 0.71]) f.wall(R(t + 0.14) + 0.004, R(t) + 0.004, h * 0.14, 5, 0, y0 + h * t, 0, P3.nightBlue); f.cyl(0.15, 0.1, 0.05, 6, 0, top, 0, 0x33383c); f.wall(0.068, 0.068, 0.12, 5, 0, top + 0.05, 0, 0xffe2a0, true); f.cone(0.1, 0.11, 6, 0, top + 0.17, 0, P3.paintGreen); return; }
  for (const i of [2, 5]) tapaRing(f, 0, y0 + (h * i) / n - 0.012, 0, 0, R(i / n) - 0.004, 0.024, { segs: 5, base: P3.lime, a: P3.nightBlue, b: P3.paintRust });
  for (const [t, a] of [[0.2, 0.0], [0.52, 0.785], [0.86, 0.0], [0.52, -0.785], [0.2, 1.57]]) { const g = f.sub(0, 0, a), z = R(t) * Math.cos(PI / 8) + 0.002; g.shell('d', 0.042, 0.062, 0.012, 0, y0 + h * t, z, P3.paintGreen); g.plate(0.028, 0.044, 0.004, 0, y0 + h * t + 0.008, z + 0.007, LIT, true); }
  // la galerie de fonte, la lanterne et sa lentille de laiton, la coupole, la girouette en poisson
  f.wall(0.155, r1, 0.045, 8, 0, top, 0, 0x3a4044); f.cyl(0.165, 0.165, 0.012, 10, 0, top + 0.045, 0, 0x2a2e32); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; f.tube([Math.sin(a) * 0.155, top + 0.05, Math.cos(a) * 0.155], [Math.sin(a) * 0.155, top + 0.115, Math.cos(a) * 0.155], 0.0035, 0x2a2e32, false, 3); } f.add(new THREE.TorusGeometry(0.155, 0.0045, 3, 10).rotateX(PI / 2), 0, top + 0.117, 0, 0x2a2e32);
  f.wall(0.075, 0.078, 0.03, 8, 0, top + 0.057, 0, P3.paintGreen); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; f.tube([Math.sin(a) * 0.074, top + 0.085, Math.cos(a) * 0.074], [Math.sin(a) * 0.074, top + 0.205, Math.cos(a) * 0.074], 0.0045, 0x2a2e32, false, 3); }
  for (let k = 0; k < 4; k++) { const r = k === 1 || k === 2 ? 0.046 : 0.034; f.cyl(r, r, 0.02, 7, 0, top + 0.09 + k * 0.027, 0, k % 2 ? 0xfff0c0 : 0xffdc90, true); }
  f.wall(0.095, 0.09, 0.014, 8, 0, top + 0.2, 0, dark(P3.paintGreen, 0.8)); f.add(new THREE.SphereGeometry(0.092, 8, 4, 0, PI * 2, 0, PI / 2), 0, top + 0.212, 0, P3.paintGreen); f.add(new THREE.OctahedronGeometry(0.018), 0, top + 0.312, 0, BRASS); f.tube([0, top + 0.31, 0], [0, top + 0.41, 0], 0.004, 0x2a2e32, false, 3); facet(f, [[-0.05, top + 0.38, 0.035], [-0.01, top + 0.4, 0.007], [0.05, top + 0.38, -0.035], [-0.01, top + 0.36, 0.007]], BRASS, true); facet(f, [[-0.044, top + 0.38, 0.031], [-0.075, top + 0.405, 0.052], [-0.075, top + 0.355, 0.052]], BRASS, true);
}
function musicBox(p: Parts, K: ModelKit, v: number, o: ModelOpts) {
  const f = new Lean(p), B = BOX, seed = 4300 + v * 3, B0 = f.sub(B.x, B.z), zf = B.z + B.d / 2, xr = B.x + B.w / 2, S = still(K), RED = 0xa83a34, coat = [P3.nightBlue, 0x3a5a44, 0x6a3040][v], hh = B.y1 - B.y0;
  cape(f, 0xcdbf9c, seed); soil(f, [[0.1, 0.7, 0.32], [0.62, 0.62, 0.28], [0.72, -0.1, 0.24]], 0xd8c9a6, seed + 40);
  // la boîte : laque bleu de nuit, filets de chaux, frise de tapa, coins et pieds de laiton, dessus de velours
  B0.shell('tb', B.w, hh, B.d, 0, B.y0, 0, coat); for (const [y, h, e] of [[B.y0, 0.03, 0.015], [B.y1 - 0.03, 0.03, 0.015]]) B0.shell('tb', B.w + e * 2, h, B.d + e * 2, 0, y, 0, P3.lime); B0.shell('rlbfd', B.w + 0.03, 0.002, B.d + 0.03, 0, B.y1, 0, P3.lime); B0.shell('rlbfd', B.w - 0.07, 0.002, B.d - 0.07, 0, B.y1 + 0.003, 0, RED);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { B0.wall(0.045, 0.03, B.y0 + 0.004, 6, x * (B.w / 2 - 0.05), 0, z * (B.d / 2 - 0.05), BRASS); if (x > 0 || z > 0) for (const y of [B.y0 + 0.004, B.y1 - 0.066]) B0.shell('tb', 0.075, 0.062, 0.075, x * (B.w / 2 - 0.018), y, z * (B.d / 2 - 0.018), BRASS); }
  tapaBand(f, B.x, B.y1 - 0.075, zf + 0.002, B.w - 0.16, 0.036, { base: P3.lime, a: P3.paintRust, b: coat }); tapaBand(f, xr + 0.002, B.y1 - 0.075, B.z, B.d - 0.16, 0.036, { ry: PI / 2, base: P3.lime, a: P3.paintRust, b: coat });
  // le couvercle ouvert, son capiton rouge et ses clous de laiton, ses deux compas
  { const c = Math.cos(LID), s = Math.sin(LID), L = (u: number, h: number, w: number): V3 => [B.x + u, B.y1 + h * c + w * s, B.z - B.d / 2 - h * s + w * c], W = B.w / 2, Q = 0.86;
    facet(f, [L(-W, 0, 0), L(W, 0, 0), L(W, Q, 0), L(-W, Q, 0)], P3.lime); facet(f, [L(W, 0, -0.06), L(-W, 0, -0.06), L(-W, Q, -0.06), L(W, Q, -0.06)], coat); facet(f, [L(-W, Q, 0), L(W, Q, 0), L(W, Q, -0.06), L(-W, Q, -0.06)], dark(coat, 1.2)); for (const e of [-1, 1]) facet(f, e > 0 ? [L(W, 0, 0), L(W, 0, -0.06), L(W, Q, -0.06), L(W, Q, 0)] : [L(-W, 0, -0.06), L(-W, 0, 0), L(-W, Q, 0), L(-W, Q, -0.06)], coat);
    // au dos du couvercle, le compas d'étoiles doré, une frise en bas et en haut
    { const C = (u: number, h: number): V3 => L(u, h, -0.0635), q = Q * 0.52; for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2, r = k % 4 === 0 ? 0.3 : k % 2 ? 0.14 : 0.21, d = 0.2, col = k % 2 ? P3.lime : BRASS; facet(f, [C(0, q), C(Math.sin(a - d) * r * 0.4, q + Math.cos(a - d) * r * 0.4), C(Math.sin(a) * r, q + Math.cos(a) * r), C(Math.sin(a + d) * r * 0.4, q + Math.cos(a + d) * r * 0.4)], col, true); } for (const y of [0.06, Q - 0.07]) for (let k = 0; k < 20; k++) { const u = -W + 0.06 + k * ((B.w - 0.12) / 20), e = k % 2 ? 0.03 : -0.0; facet(f, [C(u, y + e), C(u + 0.054, y + e), C(u + 0.027, y + 0.03 - e)], k % 2 ? P3.paintRust : P3.lime, true); } }
    const n = 6, m = 4, U = (i: number) => -W + 0.05 + (i / n) * (B.w - 0.1), V = (j: number) => 0.05 + (j / m) * (Q - 0.1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const C = L((U(i) + U(i + 1)) / 2, (V(j) + V(j + 1)) / 2, 0.028), P: V3[] = [L(U(i), V(j), 0.004), L(U(i + 1), V(j), 0.004), L(U(i + 1), V(j + 1), 0.004), L(U(i), V(j + 1), 0.004)]; for (let k = 0; k < 4; k++) facet(f, [P[k], P[(k + 1) % 4], C], [dark(RED, 0.8), RED, dark(RED, 1.14), dark(RED, 0.95)][k]); }
    for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) { const b = L(U(i), V(j), 0.01); f.add(new THREE.OctahedronGeometry(0.011), ...b, BRASS); }
    for (const e of [-1, 1]) { f.tube([B.x + e * (W - 0.03), B.y1, B.z - 0.1], L(e * (W - 0.03), 0.42, 0.01), 0.008, BRASS, false, 4); facet(f, [L(e * W * 0.98, 0.02, 0.006), L(e * W * 0.98, Q - 0.02, 0.006), L(e * W * 0.95, Q - 0.02, 0.006), L(e * W * 0.95, 0.02, 0.006)], BRASS, true); } facet(f, [L(-W * 0.97, Q - 0.03, 0.006), L(W * 0.97, Q - 0.03, 0.006), L(W * 0.97, Q - 0.012, 0.006), L(-W * 0.97, Q - 0.012, 0.006)], BRASS, true); }
  // les globes de gaz tout autour du couvercle, comme au théâtre, et aux coins de la boîte
  { const c = Math.cos(LID), s = Math.sin(LID), L = (u: number, h: number): V3 => [B.x + u, B.y1 + h * c + 0.02 * s, B.z - B.d / 2 - h * s + 0.02 * c], W = B.w / 2 - 0.022, b = (q: V3, r: number) => f.add(new THREE.OctahedronGeometry(r), ...q, 0xffe0a0, true); for (let k = 0; k < 7; k++) b(L(-W + (k * W) / 3, 0.838), 0.017); for (const e of [-1, 1]) { for (let k = 0; k < 4; k++) b(L(e * W, 0.12 + k * 0.18), 0.017); const x = B.x + e * (B.w / 2 - 0.03), z = zf - 0.03; f.wall(0.008, 0.014, 0.09, 5, x, B.y1, z, BRASS); f.add(new THREE.IcosahedronGeometry(0.03, 0), x, B.y1 + 0.115, z, 0xffe0a0, true); } }
  // la tour sort de la boîte ; la lampe et le plateau tournent sur le même mouvement
  limeTower(B0, B.y1, 1.04, 0.15, 0.088); lit(B.x, B.y1 + 1.04 + 0.14, B.z, 0xfff0c8, 0.085); B0.cyl(0.18, 0.19, 0.035, 8, 0, B.y1 + 0.02, 0, BRASS);
  { const q = K.turn([B.x, B.y1, B.z], [0, 1, 0], 0.32), g = new Lean(q); g.wall(0.455, 0.465, 0.02, 16, 0, 0.004, 0, BRASS); for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2, b = ((k + 1) / 16) * PI * 2; facet(g, [[Math.sin(a) * 0.17, 0.024, Math.cos(a) * 0.17], [Math.sin(a) * 0.455, 0.024, Math.cos(a) * 0.455], [Math.sin(b) * 0.455, 0.024, Math.cos(b) * 0.455], [Math.sin(b) * 0.17, 0.024, Math.cos(b) * 0.17]], k % 2 ? P3.lime : 0xe8c8a0); }
    for (let k = 0; k < 4; k++) { const a = (k / 5) * PI * 2 + 0.3; dolls(g, Math.sin(a) * 0.33, 0.024, Math.cos(a) * 0.33, a + 0.6, [0xe0b04a, 0xd8604a, 0xf0e8d8, 0x7aa87a][k], [P3.nightBlue, 0x6a3040, P3.nightBlue, 0x3a3a44][k]); }
    // un marin est resté sur le plateau : il fait le tour, la main tendue vers la dame suivante ; la poule aussi
    { const a = (4 / 5) * PI * 2 + 0.3, h = new Lean(q, Math.sin(a) * 0.35, Math.cos(a) * 0.35, a + 1.4, 1, 0.024); folk(S, h, 0, 0, 0, 0xf4f0e8, { legs: P3.nightBlue, step: 0.04, L: [-0.03, 0.15, 0.09], R: [0.05, 0.19, 0.02] }); h.shell('b', 0.04, 0.012, 0.04, 0, 0.184, 0, P3.nightBlue); hen(new Lean(q, Math.sin(a - 0.5) * 0.41, Math.cos(a - 0.5) * 0.41, 0, 1, 0.024), 0, 0, a, 0xf0e8d8); } }
  // la grande clé de laiton : elle tourne, et l'un des trois tourne avec
  f.sub(0, 0).tube([xr, KEY[1], KEY[2]], [KEY[0], KEY[1], KEY[2]], 0.028, BRASS, false, 6); f.add(new THREE.CircleGeometry(0.075, 8).rotateY(PI / 2), xr + 0.012, KEY[1], KEY[2], dark(BRASS, 0.8));
  { const q = K.turn(KEY, [1, 0, 0], -0.55), g = new Lean(q); for (const e of [-1, 1]) { g.add(new THREE.TorusGeometry(0.088, 0.024, 4, 10).rotateY(PI / 2), 0, e * 0.135, 0, BRASS); } g.shell('', 0.044, 0.1, 0.06, 0, -0.05, 0, dark(BRASS, 0.88)); { const h = new Lean(q, 0.05, 0, -PI / 2, 1, -0.115); folk(S, h, 0, 0, 0, 0xd8604a, { L: [-0.06, 0.21, 0.02], R: [0.06, 0.21, 0.02], step: 0.03 }); } }
  for (const [z, c, up1] of [[0.24, 0x5a7a9a, 0], [-0.44, 0xe0c070, 1]]) { const g = folk(K, f, 0.75, z, z > KEY[2] ? PI - 0.25 : -0.25, c, { step: 0.055, L: [-0.03, 0.12 + up1 * 0.08, 0.1], R: [0.03, 0.14 + up1 * 0.08, 0.1], work: { s: 1, amp: 0.2, freq: 0.9, phase: z } }); if (up1) g.shell('b', 0.038, 0.014, 0.038, 0, 0.184, 0, 0xd8604a); }
  // en façade : la fenêtre du mécanisme, son cylindre à picots et son peigne d'acier ; la porte du gardien, les notes dorées
  { const x0 = B.x - 0.33, y = 0.12, w = 0.4, h = 0.15; f.shell('d', w + 0.04, h + 0.04, 0.012, x0, y - 0.02, zf + 0.004, BRASS); f.plate(w, h, 0.004, x0, y, zf + 0.012, 0xffc878, true); f.add(new THREE.CylinderGeometry(0.052, 0.052, w - 0.02, 8, 1, true, 0, PI).rotateZ(PI / 2).rotateX(PI), x0, y + 0.085, zf + 0.016, dark(BRASS, 1.1)); f.add(new THREE.CylinderGeometry(0.052, 0.052, w - 0.02, 7, 1, true).rotateZ(PI / 2), x0, y + 0.082, zf + 0.018, dark(BRASS, 1.12));
    for (let k = 0; k < 18; k++) { const a = -0.5 + H(k, 3) * 1.4; f.add(new THREE.OctahedronGeometry(0.0075), x0 - w / 2 + 0.03 + k * ((w - 0.06) / 17), y + 0.082 + Math.sin(a) * 0.054, zf + 0.018 + Math.cos(a) * 0.054, 0x5a4020); } for (let k = 0; k < 9; k++) facet(f, [[x0 - w / 2 + 0.02 + k * 0.041, y + 0.004, zf + 0.03], [x0 - w / 2 + 0.054 + k * 0.041, y + 0.004, zf + 0.03], [x0 - w / 2 + 0.05 + k * 0.041, y + 0.045 - k * 0.002, zf + 0.075], [x0 - w / 2 + 0.026 + k * 0.041, y + 0.045 - k * 0.002, zf + 0.075]], k % 2 ? 0xc8ccd0 : 0xa8aeb4, true); }
  { const x = B.x + 0.2; f.shell('d', 0.12, 0.2, 0.016, x, 0.06, zf + 0.004, P3.lime); f.plate(0.085, 0.165, 0.006, x, 0.06, zf + 0.014, P3.paintGreen); f.plate(0.045, 0.045, 0.003, x, 0.15, zf + 0.019, LIT, true); for (let k = 0; k < 2; k++) f.shell('b', 0.17, 0.03, 0.1 - k * 0.045, x, k * 0.03, zf + 0.05 - k * 0.022, P1.coral); }
  note(f, B.x + 0.36, 0.16, zf + 0.005, 1.25); note(f, B.x + 0.47, 0.12, zf + 0.005, 1); { const g = f.sub(xr + 0.004, 0, PI / 2); note(g, B.z * -1 - 0.42 + 0.0, 0.14, 0, 1.2); note(g, 0.42 - B.z * -1 + 0.18, 0.17, 0, 1); }
  // la cour : on danse. Le gardien en a assez, les mains sur les oreilles ; l'orchestre du village, au chômage, boude
  waltz(K, f, 0.3, 0.72, 0.4, 0x5a7a9a, 0xe8c060, 0); waltz(K, f, 0.68, 0.66, 1.9, 0x8a5a3a, 0xe07a6a, 1); waltz(K, f, 0.52, 0.9, -0.8, 0xf1ede4, 0x7aa87a, 2);
  { const g = elder(K, f, B.x + 0.2, zf + 0.16, 0.2, 0x3a4a6a, { L: [-0.028, 0.165, 0.012], R: [0.028, 0.165, 0.012], look: { amp: 0.35, freq: 0.7 } }); g.cone(0.021, 0.06, 5, 0, 0.18, 0, 0xf1ede4); }
  { const g = f.sub(-0.38, 0.74, 0.35); log(g, [-0.16, 0.026, 0], [0.16, 0.026, 0], 0.026); for (const [x, c] of [[-0.085, 0xd8b070], [0.07, 0x7a3f22]]) folk(K, g, x, 0, x > 0 ? 0.5 : -0.4, c, { sit: true, y: 0.05, L: [0.012, 0.1, 0.036], R: [-0.012, 0.115, 0.034], hat: 'brim', hatColor: P1.mat }); g.add(new THREE.OctahedronGeometry(0.036).scale(0.8, 1, 0.35), 0.0, 0.04, 0.1, 0xb0783a); g.tube([0, 0.07, 0.1], [0.012, 0.15, 0.09], 0.006, 0x5a3a22, false, 3); g.wall(0.04, 0.034, 0.07, 7, -0.17, 0, 0.09, P1.carved); g.add(new THREE.CircleGeometry(0.04, 7).rotateX(-PI / 2), -0.17, 0.07, 0.09, 0xf0e2c4); }
  // l'échelle : trois petits attendent que le plateau repasse, une burette huile la clé
  { const x = B.x - 0.5, a: V3 = [x, 0, zf + 0.17], b: V3 = [x, B.y1 + 0.05, zf + 0.01]; for (const s of [-0.03, 0.03]) f.tube([a[0] + s, a[1], a[2]], [b[0] + s, b[1], b[2]], 0.006, P0.post, false, 3); for (let k = 1; k < 6; k++) { const t = k / 6; f.tube([x - 0.03, b[1] * t, a[2] + (b[2] - a[2]) * t], [x + 0.03, b[1] * t, a[2] + (b[2] - a[2]) * t], 0.004, P0.postD, false, 3); }
    kid(K, f, x, zf + 0.12, PI, 0xe0a93a, { y: 0.17, L: [-0.04, 0.2, 0.04], R: [0.04, 0.23, 0.04], step: 0.03 }); for (const [dx, c, l] of [[0.16, 0xc86a8a, 0.4], [0.27, 0x5a8a6a, -0.3]]) kid(K, f, x + dx, zf - 0.03, 0.2, c, { sit: true, y: (B.y1 + 0.004) / 0.74, L: [-0.035, 0.05 + B.y1 / 0.74, 0.02], R: [0.035, 0.05 + B.y1 / 0.74, 0.02], look: { amp: l, freq: 0.5 } }); }
  { const g = f.sub(0.62, -0.1); g.wall(0.04, 0.05, 0.06, 6, 0.24, 0, 0.0, 0x4a5a5a); g.cone(0.04, 0.03, 6, 0.24, 0.06, 0, 0x4a5a5a); g.tube([0.24, 0.085, 0], [0.18, 0.13, 0.01], 0.006, BRASS, false, 3); }
  tapaBand(f, B.x, B.y0 + 0.035, zf + 0.002, B.w - 0.18, 0.026, { base: coat, a: BRASS, b: BRASS }); tapaBand(f, xr + 0.002, B.y0 + 0.035, B.z, B.d - 0.18, 0.026, { ry: PI / 2, base: coat, a: BRASS, b: BRASS });
  // la grève : un équipage s'est arrêté pour écouter ; la grand-mère danse avec son balai ; les lampes, le cocotier
  vaa(f, -0.84, 0.01, 0.3, 0.46, { ry: PI / 2 - 0.1, c: P3.paintBlue, sail: 0.4, sailC: 0xf1ede4 }); { const at: V3 = [0.86, 0, -0.62], draw = (q: Parts) => { const g = new Lean(q, at[0], at[2], 0.9); elder(S, g, 0, 0, 0, 0xc86a8a, { bun: true, skirt: 0xc86a8a, L: [-0.03, 0.13, 0.05], R: [0.03, 0.16, 0.05] }); g.tube([0, 0.015, 0.055], [0, 0.27, 0.055], 0.005, P0.post, false, 3); g.cone(0.028, 0.06, 5, 0, 0.0, 0.055, P0.thatch); }; if (K.fan) K.fan(draw, at, [0, 1, 0], 0.8, 0.5, 1, 0.02); else draw(p); }
  folk(K, f, -0.72, 0.66, 1.3, 0xf4f0e8, { legs: P3.nightBlue, L: [-0.045, 0.19, 0.03], R: [0.045, 0.19, 0.03], work: { s: 1, amp: 0.3, freq: 1.1 } }); gasLamp(f, 0.12, 0.93, 0.3); gasLamp(f, 0.9, 0.34, 0.3); gasLamp(f, -0.62, 0.92, 0.3); cocotier(f, 0.78, -0.82, 0.72, 4320 + v, { lean: 0.04, ry: 0.4, crown: 0.2 }); fern(f, 0.93, 0.9, 0.09, 3); fern(f, -0.4, -0.9, 0.09, 6); gourd(f, -0.55, 0, 0.62, 1);

  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(B.x, B.z); cape(q, 0xcdbf9c, seed, true); Q.shell('tb', B.w, hh, B.d, 0, B.y0, 0, coat); Q.shell('b', B.w + 0.03, 0.03, B.d + 0.03, 0, B.y1 - 0.028, 0, P3.lime); Q.shell('rlbfd', B.w - 0.07, 0.002, B.d - 0.07, 0, B.y1 + 0.003, 0, RED); limeTower(Q, B.y1, 1.04, 0.15, 0.088, true);
  { const c = Math.cos(LID), s = Math.sin(LID), L = (u: number, h: number): V3 => [B.x + u, B.y1 + h * c, B.z - B.d / 2 - h * s], W = B.w / 2; facet(q, [L(-W, 0), L(W, 0), L(W, 0.86), L(-W, 0.86)], RED); facet(q, [L(W, 0), L(-W, 0), L(-W, 0.86), L(W, 0.86)], coat); }
  q.plate(0.4, 0.15, 0.01, B.x - 0.33, 0.12, zf + 0.01, 0xffc878, true); for (const [x, z, c] of [[0.3, 0.72, 0xe8c060], [0.68, 0.66, 0xe07a6a], [0.52, 0.9, 0x7aa87a]]) q.wall(0.04, 0.06, 0.18, 4, x, 0, z, c); vaa(q, -0.84, 0.01, 0.3, 0.46, { ry: PI / 2 - 0.1, c: P3.paintBlue, sail: 0.4, sailC: 0xf1ede4, far: true });
}

// ---------- Le Fenua moderne : la lampe de chevet ----------

/** La lampe : son pied tourné, comme un vase ; l'abat-jour, son bas, son haut, ses rayons, ses pans */
const LAMP = { x: -0.04, z: -0.08 }, FOOT: [number, number][] = [[0.31, 0], [0.31, 0.035], [0.13, 0.085], [0.12, 0.12], [0.205, 0.24], [0.225, 0.4], [0.18, 0.58], [0.08, 0.74], [0.05, 0.86], [0.046, 1.2]];
const SHADE = { y0: 1.12, y1: 1.62, r0: 0.5, r1: 0.27, n: 14 };
/** Un hibiscus imprimé sur l'abat-jour, à l'angle `a`, à la fraction `t` de la hauteur */
function printed(g: Lean, a: number, t: number, s: number, c: number, at: (a: number, t: number) => V3) {
  const h = SHADE.y1 - SHADE.y0, r = SHADE.r0 + (SHADE.r1 - SHADE.r0) * t, P = (d: number, l: number): V3 => at(a + (Math.sin(d) * l) / r, t + (Math.cos(d) * l) / h);
  for (let k = 0; k < 5; k++) { const d = (k / 5) * PI * 2 + a; facet(g, [P(d, s * 0.12), P(d + 0.5, s * 0.8), P(d, s), P(d - 0.5, s * 0.8)], c, true); } facet(g, [P(0, s * 0.24), P(2.1, s * 0.24), P(4.2, s * 0.24)], 0xf0c040, true); for (const d of [0.9, 3.9]) facet(g, [P(d + a, s * 0.95), P(d + a + 0.3, s * 1.5), P(d + a, s * 1.9), P(d + a - 0.3, s * 1.5)], 0x5e8f4e, true);
}
function shade(f: Lean, lod = false) {
  const { y0, y1, r0, r1 } = SHADE, n = lod ? 9 : SHADE.n, at = (a: number, t: number, out = 0): V3 => { const r = r0 + (r1 - r0) * t + out; return [Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r]; };
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2, b = ((k + 1) / n) * PI * 2; facet(f, [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], k % 2 ? 0xfff0cc : 0xffe8b8, true, true); if (lod) continue; facet(f, [at(a, 0, 0.004), at(b, 0, 0.004), at(b, 0.07, 0.004), at(a, 0.07, 0.004)], 0xd8604a, true); facet(f, [at(a, 0.94, 0.004), at(b, 0.94, 0.004), at(b, 1, 0.004), at(a, 1, 0.004)], 0xd8604a, true); for (let j = 0; j < 3; j++) { const c = a + ((j + 0.5) / 3) * (b - a), m = at(c, 0); f.add(new THREE.OctahedronGeometry(0.014).scale(0.8, 1.5, 0.8), m[0], m[1] - 0.022, m[2], j % 2 ? 0xf0c040 : 0xd8604a); } }
  if (lod) { for (let k = 0; k < 3; k++) printed(f, 0.2 + k * 2.1, 0.5, 0.11, 0xd8404a, (a, t) => at(a, t, 0.012)); return; }
  for (let k = 0; k < 7; k++) printed(f, 0.2 + (k / 7) * PI * 2, k % 2 ? 0.64 : 0.4, k % 2 ? 0.07 : 0.088, k % 2 ? 0xe8804a : 0xd8404a, (a, t) => at(a, t, 0.007));
  for (let k = 0; k < 3; k++) { const a = k * 2.09; f.tube([0, y1 - 0.03, 0], at(a, 0.96), 0.006, BRASS, false, 3); } f.cyl(0.03, 0.022, 0.07, 6, 0, y0 + 0.08, 0, BRASS); f.add(new THREE.IcosahedronGeometry(0.085, 1).scale(1, 1.15, 1), 0, y0 + 0.25, 0, 0xffffe8, false); f.add(new THREE.IcosahedronGeometry(0.088, 0).scale(1, 1.15, 1), 0, y0 + 0.25, 0, 0xfff4c8, true); f.tube([0, y0 + 0.33, 0], [0, y1 + 0.03, 0], 0.008, BRASS, false, 4); f.add(new THREE.OctahedronGeometry(0.03), 0, y1 + 0.05, 0, BRASS);
}
/** Un lit et sa couverture tifaifai, un motif cousu dessus ; le dormeur a la tête à -z local, un livre ouvert, ou un masque. 130 triangles */
interface Bed { x: number; z: number; ry: number; c: number; m: number; wear: number; who: 'read' | 'mask' | 'pillow' | 'two' | 'dog'; w?: number }
function bed(K: ModelKit, f: Lean, b: Bed, i: number) {
  const g = f.sub(b.x, b.z, b.ry), w = b.w ?? 0.13, L = 0.27; g.shell('b', w + 0.016, 0.03, L, 0, 0.02, 0, P4.glulam); for (const s of [-1, 1]) for (const t of [-1, 1]) g.shell('tb', 0.014, 0.02, 0.014, s * w * 0.46, 0, t * L * 0.46, P4.glulamD); g.shell('b', w + 0.02, 0.12, 0.014, 0, 0.0, -L / 2, P4.glulamD); g.shell('b', w, 0.02, L - 0.02, 0, 0.045, 0, 0xffffff);
  if (b.who === 'dog') { g.shell('b', w + 0.012, 0.018, 0.17, 0, 0.055, 0.045, b.c); g.shell('b', 0.05, 0.03, 0.09, 0, 0.07, 0.03, b.c); g.add(new THREE.OctahedronGeometry(0.028).scale(0.9, 0.7, 1.2), 0, 0.085, -0.075, 0xc8a070); for (const s of [-1, 1]) g.add(new THREE.OctahedronGeometry(0.014).scale(0.5, 0.5, 1.4), s * 0.024, 0.088, -0.09, 0x8a6240); return; }
  g.shell('b', w + 0.014, 0.022, 0.175, 0, 0.052, 0.042, b.c); g.shell('b', w * 0.62, 0.02, 0.15, 0, 0.074, 0.045, b.c);
  // le motif : une fleur à huit pétales pliée dans l'étoffe, comme un vrai tifaifai
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2, q = 0.043; facet(g, [[0, 0.0955, 0.045], [Math.sin(a - 0.3) * q * 0.7, 0.0955, 0.045 + Math.cos(a - 0.3) * q], [Math.sin(a) * q * 0.9, 0.0955, 0.045 + Math.cos(a) * q * 1.5], [Math.sin(a + 0.3) * q * 0.7, 0.0955, 0.045 + Math.cos(a + 0.3) * q]], b.m); }
  const sk = [0x9a6a44, 0xa87850, 0x8a5a38], head = (x: number, j: number) => { g.shell('b', 0.06, 0.022, 0.05, x, 0.062, -0.095, 0xf8f4ea); g.shell('b', 0.034, 0.034, 0.036, x, 0.08, -0.085, sk[(i + j) % 3]); g.shell('bf', 0.038, 0.034, 0.016, x, 0.084, -0.106, HAIR); g.shell('b', 0.05, 0.03, 0.045, x, 0.062, -0.045, b.wear); };
  const book = (x: number, c: number) => { for (const s of [-1, 1]) { facet(g, [[x, 0.12, -0.01], [x + s * 0.034, 0.128, -0.016], [x + s * 0.034, 0.166, -0.03], [x, 0.158, -0.024]], 0xfffaf0, true); facet(g, [[x, 0.119, -0.005], [x + s * 0.036, 0.127, -0.011], [x + s * 0.036, 0.168, -0.026], [x, 0.16, -0.02]], c, true); limb(g, [x + s * 0.03, 0.085, -0.045], [x + s * 0.03, 0.138, -0.024], 0.009, 0.007, sk[i % 3], 3); } };
  if (b.who === 'two') { head(-0.045, 0); head(0.045, 1); book(-0.045, 0xc8402a); g.shell('b', 0.072, 0.03, 0.055, 0.045, 0.108, -0.085, 0xf8f4ea); return; }
  head(0, 0); if (b.who === 'read') book(0, [0xc8402a, 0x2a6a8a, 0xe0a030, 0x5a8a4a][i % 4]); else if (b.who === 'mask') { g.shell('b', 0.037, 0.012, 0.02, 0, 0.108, -0.08, 0x24466e); g.shell('b', 0.02, 0.004, 0.012, 0, 0.0805 + 0.034, -0.062, 0x5a2a20); } else g.shell('b', 0.075, 0.03, 0.06, 0, 0.108, -0.085, 0xf8f4ea);
}
const BEDS: Bed[] = [
  { x: 0.02, z: 0.62, ry: -0.1, c: 0xd8404a, m: 0xfff4e4, wear: 0x7ab0c8, who: 'read' }, { x: 0.3, z: 0.66, ry: 0.42, c: 0x2e6a4a, m: 0xf4e8c8, wear: 0xe8c060, who: 'two', w: 0.21 }, { x: 0.58, z: 0.42, ry: 0.95, c: 0xf0c040, m: 0xd8604a, wear: 0xf4f0e4, who: 'read' },
  { x: 0.7, z: 0.1, ry: 1.4, c: 0x3a5a9a, m: 0xf4f0e4, wear: 0xe07a6a, who: 'mask' }, { x: -0.3, z: 0.6, ry: -0.5, c: 0xf4e8d4, m: 0x3a7a5a, wear: 0xc86a8a, who: 'read' }, { x: 0.62, z: -0.28, ry: 1.9, c: 0xe07a9a, m: 0xfff4e4, wear: 0x5a8a4a, who: 'read' },
];
function bedside(p: Parts, K: ModelKit, v: number, o: ModelOpts) {
  const f = new Lean(p), { x: X, z: Z } = LAMP, G = f.sub(X, Z), seed = 4400 + v * 3, S = still(K), glaze = [P4.nightBlue, 0x2e5a48, 0x7a3a34][v];
  cape(f, 0xd8ccb0, seed); G.cyl(0.46, 0.48, 0.02, 16, 0, 0, 0, P4.glulam); G.add(new THREE.RingGeometry(0.4, 0.42, 16).rotateX(-PI / 2), 0, 0.0215, 0, P4.glulamD);
  // le pied tourné : le vase émaillé, sa frise de tapa, ses hublots allumés, la porte et son perron
  pod(G, 0, 0.02, 0, 0, FOOT.slice(0, 4), P4.glulamD, { segs: 7 }); pod(G, 0, 0.02, 0, 0, FOOT.slice(3, 9), glaze, { segs: 7 }); pod(G, 0, 0.02, 0, 0, FOOT.slice(8), P4.concrete, { segs: 5 }); tapaRing(G, 0, 0.4, 0, 0, 0.228, 0.05, { segs: 8, base: P4.concrete, a: 0xd8604a, b: glaze }); tapaRing(G, 0, 0.62, 0, 0, 0.17, 0.028, { segs: 7, base: P4.concrete, a: glaze, b: 0xd8604a });
  for (const [a, y, r] of [[0.2, 0.53, 0.205], [1.4, 0.53, 0.205], [2.5, 0.3, 0.222], [-0.9, 0.3, 0.222], [1.05, 0.3, 0.222], [-0.4, 0.53, 0.205]]) { const g = G.sub(0, 0, a); g.add(new THREE.CircleGeometry(0.033, 8), 0, y, r + 0.004, P4.concrete); g.add(new THREE.CircleGeometry(0.023, 8), 0, y, r + 0.007, LIT, true); }
  { const g = G.sub(0, 0, 0.42); g.shell('d', 0.09, 0.15, 0.09, 0, 0.09, 0.15, P4.concrete); g.plate(0.06, 0.12, 0.004, 0, 0.09, 0.197, 0xd8604a); for (let k = 0; k < 3; k++) g.shell('b', 0.13, 0.03, 0.2 - k * 0.05, 0, 0.02 + k * 0.024, 0.23 - k * 0.02, P4.concrete); }
  shade(G); lit(X, SHADE.y0 + 0.27, Z, 0xfff0c8, 0.09);
  // la chaînette, et le gardien en pyjama pendu au bout : trop léger pour éteindre. Le tabouret est tombé
  { const a = 0.86, r = 0.43, at: V3 = [X + Math.sin(a) * r, SHADE.y0 + 0.02, Z + Math.cos(a) * r], g = new Lean(K.sway(at, [1, 0, -0.6], 0.09, 0.5)), L = 0.56; for (let k = 0; k < 11; k++) g.add(new THREE.OctahedronGeometry(0.0125), 0, -0.02 - k * 0.055, 0, BRASS); g.tube([0, 0, 0], [0, -L, 0], 0.003, BRASS, false, 3); g.add(new THREE.OctahedronGeometry(0.03).scale(1, 1.3, 1), 0, -L - 0.02, 0, 0x6a4a2a); const h = new Lean(g.p, 0.03, 0.03, -2.3, 1.3, -L - 0.29); folk(S, h, 0, 0, 0, 0xf4f0e4, { legs: 0xf4f0e4, step: 0.05, L: [-0.008, 0.2, 0.036], R: [0.008, 0.225, 0.036] }); for (const y of [0.078, 0.1, 0.122]) h.shell('tb', 0.058, 0.009, 0.038, 0, y, 0, 0xd8604a); h.cone(0.022, 0.07, 5, 0, 0.18, -0.004, 0xd8604a); }
  { const g = f.sub(X + 0.41, Z + 0.3, 0.5); g.shell('', 0.09, 0.012, 0.09, 0, 0.04, 0, P4.glulam, false, PI / 2); for (const [y, z] of [[0.012, 0.03], [0.07, 0.03], [0.012, -0.03], [0.07, -0.03]]) g.tube([0.01, y + 0.03, z], [0.085, y + 0.028, z], 0.005, P4.glulamD, false, 3); }
  // tout le quartier a apporté son lit
  BEDS.forEach((b, i) => bed(K, f, b, i + v));
  bed(K, f, { x: -0.1, z: 0.86, ry: -0.35, c: 0x8a6ab0, m: 0, wear: 0, who: 'dog', w: 0.08 }, 0);
  // les savates au pied de chaque lit ; la pile de livres et le petit qui n'y voit plus rien
  BEDS.forEach((b, i) => { const g = f.sub(b.x, b.z, b.ry); for (const s of [-1, 1]) g.box(0.02, 0.006, 0.042, (b.w ?? 0.13) * 0.5 + 0.045 + s * 0.013, 0, 0.06, [0xd8604a, 0x3a7a8a, 0xf0c040][i % 3], false, 0, s * 0.12); });
  { const g = folk(K, f, -0.42, 0.88, 0.7, 0x7ab0c8, { step: 0.04, L: [-0.02, 0.09, 0.055], R: [0.02, 0.09, 0.055] }); for (let k = 0; k < 8; k++) g.box(0.06, 0.018, 0.045, Math.sin(k * 1.7) * 0.007, 0.09 + k * 0.019, 0.062, [0xc8402a, 0x2a6a8a, 0xe0a030, 0x5a8a4a, 0xf4e8d4][k % 5], false, 0, H(k, 8) * 0.5); }
  // celui au masque n'arrive pas à dormir : il compte les cochons. L'un saute la barrière, le troisième dort déjà
  { const g = f.sub(0.5, 0.86, 0.1); for (const x of [-0.05, 0.05]) for (const z of [-0.055, 0.055]) if (x > 0) g.box(0.014, 0.1, 0.014, 0, 0, z, 0xffffff); for (const y of [0.035, 0.07]) g.box(0.008, 0.014, 0.15, 0, y, 0, 0xffffff); pig(g, -0.15, 0, 0, 0, 0x4a3c36, 0.95); const at = g.w(0, 0.15, 0), draw = (q: Parts) => pig(new Lean(q, at[0], at[2], g.ry), 0, at[1] - 0.03, 0, 0, 0xd89a8a, 0.95); if (K.fan) K.fan(draw, at, [0, 0, 1], 0.28, 0.9, 0, 0.05); else draw(p); pig(g, 0.16, -0.012, 0.03, 0.5, 0x7a5a4a, 0.95); }
  // la grand-mère dans son fauteuil lit l'histoire aux petits, pour la dixième fois
  { const g = f.sub(-0.56, 0.26, 1.15); g.shell('b', 0.13, 0.05, 0.12, 0, 0.012, 0, 0xc86a4a); g.shell('b', 0.13, 0.12, 0.03, 0, 0.05, -0.06, 0xc86a4a); for (const s of [-1, 1]) g.shell('b', 0.026, 0.05, 0.12, s * 0.072, 0.045, 0, dark(0xc86a4a, 0.86)); elder(K, g, 0, 0, 0, 0x5a8a6a, { sit: true, y: 0.062, bun: true, L: [-0.035, 0.13, 0.055], R: [0.035, 0.13, 0.055], look: { amp: 0.18, freq: 0.5 } }); for (const s of [-1, 1]) { facet(g, [[0, 0.12, 0.06], [s * 0.05, 0.128, 0.056], [s * 0.05, 0.175, 0.075], [0, 0.167, 0.08]], 0xfffaf0, true); facet(g, [[0, 0.119, 0.064], [s * 0.052, 0.127, 0.06], [s * 0.052, 0.177, 0.079], [0, 0.169, 0.084]], 0xc8402a, true); }
    for (const [a, c] of [[-0.55, 0xf0c040], [0, 0x7ab0c8], [0.5, 0xe07a9a]]) kid(K, g, Math.sin(a) * 0.17, 0.02 + Math.cos(a) * 0.17, a + PI, c, { sit: true, y: 0.02, L: [-0.02, 0.09, 0.04], R: [0.02, 0.09, 0.04] }); }
  // celui qui arrive, son lit sur le dos ; le capitaine sur la grève attend qu'on rallume, la grève est à lui tout seul
  { const g = folk(K, f, 0.88, 0.82, -2.4, 0x3a7a8a, { step: 0.06, L: [-0.07, 0.19, 0.01], R: [0.07, 0.19, 0.01] }); g.shell('', 0.14, 0.024, 0.28, 0, 0.2, -0.02, P4.glulam); g.shell('b', 0.13, 0.02, 0.26, 0, 0.224, -0.02, 0xfff4e4); g.shell('b', 0.135, 0.016, 0.16, 0, 0.238, 0.03, 0xe8804a); g.shell('', 0.14, 0.09, 0.014, 0, 0.2, -0.16, P4.glulamD); g.shell('b', 0.07, 0.02, 0.04, 0, 0.243, -0.12, 0xffffff); }
  vaa(f, -0.84, 0.01, 0.5, 0.46, { ry: PI / 2 + 0.1, c: P4.nightBlue, sail: 0.4, sailC: 0xf4e8d4 }); { const g = folk(K, f, -0.62, 0.72, 0.95, 0xf4f0e8, { legs: P4.nightBlue, L: [0.014, 0.12, 0.034], R: [-0.014, 0.108, 0.036], look: { amp: 0.3, freq: 0.35 } }); g.shell('b', 0.042, 0.016, 0.042, 0, 0.184, 0, 0xffffff); g.shell('b', 0.036, 0.006, 0.02, 0, 0.184, 0.028, 0x24242a); }
  // le hamac entre deux cocotiers, le fil et sa prise, grande comme un tabouret ; les petites lampes éteintes, on n'en a plus besoin
  cocotier(f, 0.24, -0.82, 0.62, 4420 + v, { crown: 0.17, lean: 0.02, ry: 2 }); cocotier(f, 0.79, -0.72, 0.56, 4424 + v, { crown: 0.18, lean: 0.03, ry: 0.5 });
  { const A: V3 = [0.25, 0.27, -0.85], B: V3 = [0.8, 0.27, -0.72], M: V3 = [0.525, 0.11, -0.785]; rope(f, A, [0.38, 0.16, -0.82]); rope(f, B, [0.67, 0.16, -0.75]); for (const s of [-1, 1]) facet(f, [[0.38, 0.16, -0.82], [M[0], M[1], M[2] + s * 0.05], [0.67, 0.16, -0.75]], s > 0 ? 0xe8804a : 0xf0c040, true); f.sub(M[0], M[2], 0.23).shell('b', 0.2, 0.04, 0.05, -0.01, 0.12, 0, 0x5a8a9a); f.shell('b', 0.036, 0.034, 0.036, 0.41, 0.17, -0.813, 0xa87850); f.shell('b', 0.07, 0.006, 0.05, 0.41, 0.2, -0.81, 0xfffaf0, false, 0.2); }
  { const W: V3[] = [[X - 0.3, 0.03, Z - 0.1], [-0.46, 0.012, -0.3], [-0.4, 0.012, -0.5], [-0.22, 0.012, -0.56], [-0.12, 0.012, -0.72], [-0.2, 0.06, -0.86]]; for (let k = 0; k + 1 < W.length; k++) f.tube(W[k], W[k + 1], 0.011, 0x2a2a30, false, 4); const g = f.sub(-0.24, -0.9, 0.2); g.shell('b', 0.17, 0.17, 0.03, 0, 0, -0.03, P4.concrete); g.shell('', 0.085, 0.06, 0.05, 0.03, 0.05, 0.012, 0x2a2a30); hen(g, -0.05, 0.05, 0.6, 0xe8d8b8); }
  lamp4(f, 0.93, -0.2, -1.4, 0.3); fern(f, 0.92, 0.92, 0.09, 5); fern(f, -0.5, -0.8, 0.08, 8);

  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(X, Z); cape(q, 0xd8ccb0, seed, true); pod(Q, 0, 0, 0, 0, [[0.3, 0], [0.12, 0.1], [0.225, 0.4], [0.05, 0.84], [0.046, 1.3]], glaze, { segs: 3 }); Q.cyl(0.46, 0.48, 0.02, 8, 0, 0, 0, P4.glulam); shade(Q, true);
  for (const b of BEDS) { const g = q.sub(b.x, b.z, b.ry); g.shell('b', (b.w ?? 0.13) + 0.02, 0.07, 0.2, 0, 0.02, 0.03, b.c); g.shell('b', (b.w ?? 0.13) + 0.02, 0.09, 0.07, 0, 0.02, -0.1, 0xf8f4ea); } dot(q, -0.56, 0.05, 0.26, 0xc86a4a); vaa(q, -0.84, 0.01, 0.5, 0.46, { ry: PI / 2 + 0.1, c: P4.nightBlue, sail: 0.4, sailC: 0xf4e8d4, far: true }); cocotier(q, 0.24, -0.82, 0.62, 4420 + v, { crown: 0.17, lean: 0.02, ry: 2, far: true }); cocotier(q, 0.79, -0.72, 0.56, 4424 + v, { crown: 0.18, lean: 0.03, ry: 0.5, far: true });
}

// ---------- Les Pirogues d'étoiles : les chats ----------

const COAT = [0xe08a3a, 0x2c2a30, 0x8a8a92, 0xf0e8dc, 0xb87a4a, 0x5a5248], EYE = 0xb8ff6a;
/** Un chat qui court ou qui saute, tourné vers +z local : le corps tendu, la queue droite, les yeux qui luisent. 62 triangles */
function racer(g: Lean, i: number, s = 1, leap = 0) {
  const c = COAT[i % 6], d = dark(c, i % 6 === 1 ? 1.7 : 0.72), B = (w: number, h: number, l: number, x: number, y: number, z: number, col: number, rx: number) => g.add(new THREE.BoxGeometry(w * s, h * s, l * s).rotateX(rx), x * s, y * s, z * s, col), t = -leap * 0.5;
  B(0.032, 0.032, 0.085, 0, 0.05 + leap * 0.02, 0, c, t); g.add(new THREE.OctahedronGeometry(0.026 * s), 0, (0.072 + leap * 0.05) * s, 0.056 * s, c); for (const e of [-1, 1]) { facet(g, [[e * 0.004 * s, (0.088 + leap * 0.05) * s, 0.052 * s], [e * 0.02 * s, (0.084 + leap * 0.05) * s, 0.052 * s], [e * 0.016 * s, (0.112 + leap * 0.05) * s, 0.05 * s]], d, true); facet(g, [[e * 0.003 * s, (0.076 + leap * 0.05) * s, 0.08 * s], [e * 0.013 * s, (0.076 + leap * 0.05) * s, 0.074 * s], [e * 0.009 * s, (0.086 + leap * 0.05) * s, 0.074 * s]], EYE, true, 'neon');
    facet(g, [[e * 0.013 * s, 0.05 * s, 0.03 * s], [e * 0.013 * s, 0.046 * s, 0.044 * s], [e * 0.014 * s, (0.008 + leap * 0.06) * s, 0.082 * s]], c, true); facet(g, [[e * 0.013 * s, 0.044 * s, -0.042 * s], [e * 0.013 * s, 0.04 * s, -0.026 * s], [e * 0.014 * s, 0.002 * s, -0.076 * s]], c, true); }
  g.tube([0, 0.055 * s, -0.04 * s], [0, (0.095 + leap * 0.01) * s, -0.1 * s], 0.007 * s, d, false, 3);
}
/** Un chat assis, le nez en l'air, tourné vers +z local. 50 triangles */
function sitCat(f: Lean, x: number, y: number, z: number, ry: number, i: number, s = 1) {
  const g = up(f.sub(x, z, ry, s), y), c = COAT[i % 6], d = dark(c, i % 6 === 1 ? 1.7 : 0.72); g.add(new THREE.OctahedronGeometry(0.034).scale(0.85, 1.3, 1), 0, 0.038, -0.004, c); g.add(new THREE.OctahedronGeometry(0.026), 0, 0.092, 0.012, c); for (const e of [-1, 1]) { facet(g, [[e * 0.004, 0.108, 0.01], [e * 0.021, 0.102, 0.01], [e * 0.016, 0.131, 0.006]], d, true); facet(g, [[e * 0.003, 0.094, 0.037], [e * 0.013, 0.094, 0.031], [e * 0.009, 0.105, 0.031]], EYE, true, 'neon'); g.shell('tb', 0.012, 0.04, 0.012, e * 0.013, 0, 0.024, c); } g.tube([0, 0.01, -0.03], [0.05, 0.008, -0.01], 0.008, d, false, 3); g.tube([0.05, 0.008, -0.01], [0.04, 0.008, 0.035], 0.006, d, false, 3);
}
const T5 = { x: 0, z: 0, top: 1.5 }, TURNS = 3.1, SPIN = 0.1 * PI * 2;
/** La rampe : à la fraction `t`, son angle, son rayon, sa hauteur */
const ramp = (t: number) => ({ a: t * TURNS * PI * 2, r: 0.52 - 0.31 * t, y: 0.13 + 1.27 * t });
function cats(p: Parts, K: ModelKit, v: number, o: ModelOpts) {
  const f = new Lean(p), { x: X, z: Z, top } = T5, seed = 4500 + v * 3, G = f.sub(X, Z);
  cape(f, 0xe4ddd0, seed); G.cyl(0.6, 0.63, 0.014, 18, 0, 0, 0, P5.shellD); G.add(new THREE.RingGeometry(0.56, 0.575, 18).rotateX(-PI / 2), 0, 0.016, 0, P5.neon, 'neon');
  // le compas d'étoiles, incrusté dans le perron ; la piste que les chats ont creusée dans l'herbe, à force
  for (let k = 0; k < 16; k++) { const g = G.sub(0, 0, (k / 16) * PI * 2), L = k % 4 === 0 ? 0.53 : k % 2 ? 0.34 : 0.44, c = k % 4 === 0 ? P5.nightBlue : k % 2 ? 0xd8a0b0 : 0x5a78a8; for (const s of [-1, 1]) facet(g, s > 0 ? [[0, 0.0165, 0.15], [0, 0.0165, L], [0.045, 0.0165, 0.21]] : [[0, 0.0165, 0.15], [-0.045, 0.0165, 0.21], [0, 0.0165, L]], s > 0 ? c : dark(c, 0.8)); }
  f.add(new THREE.RingGeometry(0.71, 0.89, 26).rotateX(-PI / 2), X, 0.008, Z, 0xb09a68); chips(f, 0, 0, 0.9, 16, 0xc8b27c, seed + 9);
  // le mât de nacre, ses hublots, la porte ; la perle dans ses trois griffes, le compas d'étoiles
  const R = (y: number) => 0.145 - 0.09 * Math.min(1, y / top); for (let k = 0; k < 7; k++) { const a = (k / 7) * top, b = ((k + 1) / 7) * top; G.wall(R(b) * 0.96, R(a) * 1.06, b - a, 9, 0, a, 0, k % 2 ? P5.shell : 0xf0ccd2); if (k) G.wall(R(a) * 1.08 + 0.002, R(a) * 1.08 + 0.002, 0.01, 9, 0, a - 0.004, 0, P5.neon, 'neon'); }
  for (let k = 0; k < 7; k++) for (let j = 0; j < 3; j++) { const a = ((j * 3 + (k % 3) + 0.5) / 9) * PI * 2, y = (k + 0.5) * (top / 7), g = G.sub(0, 0, a), z = R(y) * 1.01 * Math.cos(PI / 9) + 0.006, w = R(y) * 0.24; if (k === 0) continue; facet(g, [[0, y - 0.075, z + 0.004], [w, y, z], [0, y + 0.075, z - 0.004], [-w, y, z]], 0xffe2b0, false, true); }
  { const g = G.sub(0, 0, 0.785); g.shell('d', 0.1, 0.17, 0.03, 0, 0.014, 0.135, P5.shell); g.plate(0.066, 0.135, 0.004, 0, 0.014, 0.152, 0xffe2b0, true); }
  G.wall(0.09, 0.05, 0.05, 9, 0, top - 0.02, 0, P5.shellD); G.add(new THREE.CircleGeometry(0.09, 9).rotateX(-PI / 2), 0, top + 0.03, 0, P5.shell); G.add(new THREE.IcosahedronGeometry(0.1, 1), 0, top + 0.15, 0, P5.neon2, true); for (let k = 0; k < 3; k++) { const h = G.sub(0, 0, k * 2.094 + 0.3); limb(h, [0, top + 0.02, 0.085], [0, top + 0.15, 0.135], 0.014, 0.011, P5.shell, 4); limb(h, [0, top + 0.15, 0.135], [0, top + 0.27, 0.07], 0.011, 0.004, P5.shell, 4); }
  starRing(up(G, top + 0.15), 0, 0, 0, 0.19, { stand: false, t: 0.007 }); lit(X, top + 0.15, Z, 0xfff0d8, 0.1);
  // la rampe en vrille, qui tourne avec la lampe, et la file des chats qui montent
  { const g = new Lean(K.turn([X, 0, Z], [0, 1, 0], SPIN * 0.7)), n = 42, W = 0.12, P = (t: number, e: number, dy = 0): V3 => { const q = ramp(t); return [Math.sin(q.a) * (q.r + e), q.y + dy, Math.cos(q.a) * (q.r + e)]; };
    for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n; facet(g, [P(a, -W / 2), P(a, W / 2), P(b, W / 2), P(b, -W / 2)], k % 2 ? P5.shell : 0xecb4c4, true); facet(g, [P(a, W / 2, -0.03), P(b, W / 2, -0.03), P(b, W / 2, 0), P(a, W / 2, 0)], 0xf0c8d0); facet(g, [P(a, W / 2, -0.004), P(b, W / 2, -0.004), P(b, W / 2, 0.02), P(a, W / 2, 0.02)], P5.neon, false, 'neon'); }
    for (let k = 0; k < 12; k++) { const t = 0.05 + k * 0.08 + H(k, seed) * 0.02, q = ramp(t), pt = P(t, 0); racer(new Lean(g.p, pt[0], pt[2], q.a + PI / 2, 1, pt[1]), k + v, 1.5 - t * 0.25, k % 3 === 1 ? 0.7 : 0.15); } }
  // la tache de lumière au sol, et les trois plus rapides, qui ne l'attrapent jamais
  { const g = new Lean(K.turn([X, 0, Z], [0, 1, 0], SPIN)), r = 0.8; g.add(new THREE.CircleGeometry(0.095, 9).scale(1.35, 1, 1).rotateX(-PI / 2), 0.0, 0.018, r, 0xfff4d0, 'neon'); for (const [a, l, i] of [[-0.22, 1, 0], [-0.48, 0.4, 3], [-0.74, 0.9, 1]]) racer(new Lean(g.p, Math.sin(a) * r, Math.cos(a) * r, a + PI / 2, 1.6, l * 0.035), i + v, 1, l); }
  // celui qui est arrivé en haut le premier a sauté sur le compas d'étoiles, il ne sait plus redescendre ; un autre regarde sous la perle
  { const g = new Lean(p, X + 0.19 * Math.sin(0.5), Z + 0.19 * Math.cos(0.5), 0.5 + PI, 1.25, top + 0.15); g.add(new THREE.BoxGeometry(0.034, 0.085, 0.032), 0, -0.052, -0.014, COAT[0]); g.add(new THREE.OctahedronGeometry(0.027), 0, 0.012, -0.022, COAT[0]); for (const e of [-1, 1]) { facet(g, [[e * 0.004, 0.028, -0.022], [e * 0.021, 0.024, -0.022], [e * 0.016, 0.052, -0.022]], 0xa85a20, true); g.tube([e * 0.012, -0.02, -0.01], [e * 0.022, 0.012, 0.004], 0.007, COAT[0], false, 3); g.tube([e * 0.01, -0.09, -0.014], [e * 0.016, -0.13, -0.02], 0.007, COAT[0], false, 3); } g.tube([0, -0.09, -0.03], [0.03, -0.17, -0.04], 0.007, 0xc8b8a0, false, 3); }
  // une chatte et ses petits, en file : la leçon ; ceux du perron suivent la lumière des yeux ; un gros est coincé dans la chatière
  { for (let k = 0; k < 4; k++) sitCat(G, 0.13 + k * 0.09, 0.014, 0.3 - k * 0.11, 0.8 + k * 0.1, k ? k + 1 : 0, k ? 0.62 : 1.15); sitCat(G, -0.16, 0.014, 0.24, 0.2, 1 + v, 1.2); sitCat(G, -0.3, 0.014, 0.06, -0.6, 5, 1.15); sitCat(G, -0.02, 0.014, 0.4, 0.4, 4, 1.1); }
  // les coins, hors de la course : la gardienne et sa pelote, celle qui appelle avec son bol, personne ne vient
  { const g = f.sub(0.86, 0.84, -2.3); elder(K, g, 0, 0, 0, 0xe8c0d0, { bun: true, skirt: 0x8a7ab0, L: [-0.03, 0.12, 0.05], R: [0.035, 0.15, 0.07], work: { s: 1, amp: 0.5, freq: 1.2, tool: (q, m) => { q.wall(0.026, 0.016, 0.018, 6, m[0], m[1], m[2], P5.shell); q.add(new THREE.OctahedronGeometry(0.018).scale(1.5, 0.5, 0.6), m[0], m[1] + 0.02, m[2], 0xe07a4a); } } }); for (let k = 0; k < 4; k++) { g.wall(0.026, 0.016, 0.018, 6, -0.13 + k * 0.055, 0, 0.1 - k * 0.02, k % 2 ? P5.shell : 0xe0b0c0); g.add(new THREE.OctahedronGeometry(0.016).scale(1.4, 0.5, 0.6), -0.13 + k * 0.055, 0.02, 0.1 - k * 0.02, 0xe07a4a); } }
  // le seul qui a compris dort sur son coussin ; le chien n'en revient pas
  { const g = f.sub(-0.84, 0.86, 0.6); g.cyl(0.085, 0.095, 0.035, 9, 0, 0, 0, 0xc86a8a); g.add(new THREE.OctahedronGeometry(0.052).scale(1.25, 0.55, 1), 0, 0.055, 0, COAT[0]); g.add(new THREE.OctahedronGeometry(0.026), 0.045, 0.07, 0.03, COAT[0]); for (const e of [0, 1]) facet(g, [[0.035 + e * 0.02, 0.085, 0.03], [0.05 + e * 0.02, 0.082, 0.03], [0.042 + e * 0.022, 0.106, 0.028]], dark(COAT[0], 0.72), true); g.tube([-0.05, 0.05, 0.02], [0.0, 0.045, 0.06], 0.009, dark(COAT[0], 0.72), false, 3); }
  sitDog(f, 0.3, 0.965, PI + 0.2, 0xc8a070); { const g = f.sub(-0.92, 0.6, 1.2); kid(K, g, 0, 0, 0, 0xf0c040, { L: [-0.04, 0.2, 0.02], R: [0.04, 0.2, 0.02], step: 0.03 }); }
  // la maison de la gardienne, une perle sur pied ; trois chats sur le toit guettent le prochain tour ; un autre est monté au cocotier
  { const g = f.sub(0.83, -0.83, -0.7); g.wall(0.03, 0.05, 0.1, 6, 0, 0, 0, P5.shellD); pod(g, 0, 0.09, 0, 0.05, [[0.03, 0], [0.13, 0.05], [0.145, 0.11], [0.1, 0.19], [0, 0.225]], P5.shell, { segs: 5 }); pod(g, 0, 0.17, 0, 0.05, [[0.148, 0], [0.142, 0.05]], 0xffe2b0, { segs: 5, glow: true }); pod(g, 0, 0.225, 0, 0.05, [[0.14, 0], [0.134, 0.01]], P5.neon, { segs: 5, glow: 'neon' }); sitCat(g, 0.03, 0.31, 0, 0.1, 2 + v, 1.2); sitCat(g, -0.07, 0.29, 0.02, -0.3, 0, 1.1); sitCat(g, 0.0, 0.0, 0.2, 0.3, 3, 1.1); g.box(0.09, 0.02, 0.05, 0.08, 0, 0.2, 0xc86a8a); for (let k = 0; k < 3; k++) g.add(new THREE.OctahedronGeometry(0.012), 0.055 + k * 0.025, 0.026, 0.2, 0xe07a4a); }
  cocotier(f, -0.81, -0.81, 0.62, 4520 + v, { crown: 0.19, lean: 0.03, ry: 0.8 }); { const g = new Lean(p, -0.785, -0.785, 0.785, 1, 0.36); g.add(new THREE.BoxGeometry(0.034, 0.08, 0.034), 0, 0, 0.034, COAT[3]); g.add(new THREE.OctahedronGeometry(0.026), 0, 0.056, 0.045, COAT[3]); for (const e of [-1, 1]) { facet(g, [[e * 0.004, 0.07, 0.045], [e * 0.021, 0.066, 0.045], [e * 0.016, 0.094, 0.043]], 0xc8b8a0, true); facet(g, [[e * 0.003, 0.058, 0.07], [e * 0.013, 0.058, 0.064], [e * 0.009, 0.068, 0.064]], EYE, true, 'neon'); g.tube([e * 0.012, 0.02, 0.03], [e * 0.026, 0.03, 0.0], 0.007, COAT[3], false, 3); g.tube([e * 0.012, -0.03, 0.03], [e * 0.026, -0.03, 0.0], 0.007, COAT[3], false, 3); } g.tube([0, -0.03, 0.045], [0.02, -0.1, 0.07], 0.007, 0xc8b8a0, false, 3); }
  // le gardien, perché sur son tabouret de nacre, compte les chats ; les lampes, les fleurs
  { const g = f.sub(0.58, 0.93, PI + 0.55); g.box(0.26, 0.014, 0.07, 0, 0.05, 0, P5.shell); for (const e of [-1, 1]) g.box(0.014, 0.05, 0.05, e * 0.1, 0, 0, P5.shellD); [[-0.08, 0x7a9ab8, 0.5], [0.0, 0xe8a03a, 0.5], [0.08, 0x5a8a6a, 0.5]].forEach(([x, c, a], k) => { const h = folk(K, g, x, 0, 0, c, { sit: true, y: 0.064, long: k === 1, L: [-0.03, 0.08, 0.05], R: [0.028, 0.13, 0.055], look: { amp: a, freq: 0.63, phase: 0 } }); if (k !== 1) { h.cone(0.012, 0.03, 5, 0.028, 0.125, 0.058, 0xd8a86a); h.add(new THREE.OctahedronGeometry(0.014), 0.028, 0.162, 0.058, k ? 0xf4e8f0 : 0xe07a9a); } }); }
  // la pelote : le gardien voulait les occuper, le fil fait maintenant quatre fois le tour de la tour
  { const Y: V3 = [-0.33, 0.062, 0.965], RED = 0xd8404a; f.add(new THREE.IcosahedronGeometry(0.062, 1), ...Y, RED); for (const r of [0.3, 1.4, 2.4]) f.add(new THREE.TorusGeometry(0.0625, 0.005, 3, 10), Y[0], Y[1], Y[2], dark(RED, 0.75), false, 0, r, r * 1.7); sitCat(f, Y[0], 0.12, Y[2], 2.6, 1 + v, 0.75); const n = 34, W = (k: number): V3 => { const t = k / n, y = 0.12 + t * 0.8, a = -0.3 + t * PI * 2 * 4, r = R(y) * 1.07 + 0.006; return [X + Math.sin(a) * r, y, Z + Math.cos(a) * r]; }; f.tube([Y[0], 0.02, Y[2] - 0.05], [-0.14, 0.02, 0.42], 0.005, RED, false, 3); f.tube([-0.14, 0.02, 0.42], W(0), 0.005, RED, false, 3); for (let k = 0; k < n; k++) f.tube(W(k), W(k + 1), 0.006, RED, false, 3); { const e = W(n); f.tube(e, [e[0] * 1.6, e[1] + 0.03, e[2] * 1.6], 0.005, RED, false, 3); } }
  // les chatières de la tour : une tête à chacune
  for (const [a, y, i] of [[1.5, 0.42, 3], [-0.1, 0.62, 0], [0.9, 0.98, 4], [-1.2, 0.36, 2], [3.0, 0.5, 5], [2.4, 0.86, 1]]) { const g = G.sub(0, 0, a), z = R(y) * 1.02 + 0.008, c = COAT[(i + v) % 6], q = up(g, y); q.add(new THREE.CircleGeometry(0.034, 8), 0, 0, z, 0x4a3a50); q.add(new THREE.OctahedronGeometry(0.026), 0, 0, z + 0.014, c); for (const e of [-1, 1]) { facet(q, [[e * 0.004, 0.014, z + 0.012], [e * 0.021, 0.01, z + 0.012], [e * 0.016, 0.04, z + 0.01]], dark(c, 0.72), true); facet(q, [[e * 0.003, 0.002, z + 0.039], [e * 0.013, 0.002, z + 0.033], [e * 0.009, 0.013, z + 0.033]], EYE, true, 'neon'); q.add(new THREE.OctahedronGeometry(0.009), e * 0.018, -0.024, z + 0.012, c); } }
  // derrière, les poissons mis à sécher : il en reste deux, et deux voleurs
  { const g = f.sub(0.22, -0.95, 0.12); for (const e of [-1, 1]) g.tube([e * 0.16, 0, 0], [e * 0.16, 0.22, 0], 0.007, P5.shellD, false, 4); g.tube([-0.17, 0.21, 0], [0.17, 0.21, 0], 0.004, P5.shellD, false, 3); for (let k = 0; k < 6; k++) if (k === 1 || k === 4) food(g, -0.125 + k * 0.05, 0.16, 0, 'fish', 0x8aa8b8, 0.6); else g.tube([-0.125 + k * 0.05, 0.21, 0], [-0.125 + k * 0.05, 0.18, 0], 0.002, 0xf4ecd8, false, 3); sitCat(g, 0.0, 0, 0.05, 2.8, 2, 1.1); const h = new Lean(p, g.X(-0.08, 0), g.Z(-0.08, 0), g.ry + 0.4, 1.1, 0.02); racer(h, 5, 1, 1); }
  lamp5(f, 0.95, 0.6, 0.26); lamp5(f, -0.6, 0.95, 0.24); fern(f, 0.96, -0.55, 0.08, 4); fern(f, -0.6, -0.95, 0.09, 6); fern(f, 0.55, -0.96, 0.08, 2);

  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(X, Z); cape(q, 0xe4ddd0, seed, true); Q.add(new THREE.CircleGeometry(0.62, 9).rotateX(-PI / 2), 0, 0.012, 0, P5.shellD); Q.wall(0.055, 0.15, top, 5, 0, 0, 0, P5.shell); Q.add(new THREE.OctahedronGeometry(0.13), 0, top + 0.15, 0, P5.neon2, true); Q.add(new THREE.RingGeometry(0.17, 0.2, 8).rotateX(-PI / 2), 0, top + 0.15, 0, P5.neon, 'neon');
  q.add(new THREE.RingGeometry(0.71, 0.89, 12).rotateX(-PI / 2), X, 0.009, Z, 0xb09a68); { const g = q.sub(0.83, -0.83, -0.7); pod(g, 0, 0.04, 0, 0.05, [[0.03, 0], [0.145, 0.14], [0, 0.27]], P5.shell, { segs: 3 }); } cocotier(q, -0.81, -0.81, 0.62, 4520 + v, { crown: 0.19, lean: 0.03, ry: 0.8, far: true }); dot(q, 0.86, 0, 0.84, 0x8a7ab0); q.cyl(0.09, 0.1, 0.06, 5, -0.84, 0, 0.86, 0xc86a8a);
}

export const MODELS: MahinaMaquettes = { lighthouse: { size: 2, ages: { 2: grill, 3: musicBox, 4: bedside, 5: cats } } };
