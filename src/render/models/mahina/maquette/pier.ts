import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { tilted } from '../../../stable';
import { discWater } from '../../../buildingWater';
import { P0, P1, P2, P3, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, cocoLamp, cocotier, facet, fern, gourd, hen, lash, log, nacreShell, paepae, palmRoof, pig, smokeAt, soil, soup, starRing, stone, tapaBand, torch, up, vaa } from '../pieces';
import { BLACK, BRASS, LIT, gasLamp, kid, lamp5, rope, still } from './frontForge';
import { tern } from './temple';
import { LAGOON, foam, pool, spout } from './well';
import { hang, post, spin } from './workshop';

/**
 * Le coin de pêche des Mahina et ses suites (1 × 1) façon maquette (lot 13a, 24 déc. 2026), âges 0 à 3 et 5. L'eau est vers +z,
 * la rive descend dès z = 0,3 : tout ce qui avance a ses pieux ou son bassin à lui. Les pêcheurs du jeu se posent à `RAFT_SPOTS`
 * (âge 0) et à `DECK_SPOTS` (`sim/agents.ts`) : le radeau et le platelage sont dessous, et rien d'autre ne s'y tient.
 * - Les Premiers Rivages, l'île au bout de la ligne : un gamin a ferré un îlot, avec son cocotier et son dormeur.
 * - Le Temps des Marae, le poisson du récit : un poisson géant de nattes, à la taille qu'on raconte. Le vrai est dessous.
 * - L'Âge des Pirogues, le parc en cœur : l'amoureux a bâti son parc à poissons en forme de cœur. Ça ne se voit que d'en haut.
 * - L'Âge de la Vapeur, la boîte à sardines : l'équipage fait la sieste, tête-bêche, dans une boîte au couvercle roulé.
 * - Les Cités-Récifs, la pouponnière : chaque bébé poisson a son berceau de nacre, sous un grand mobile.
 */
const PI = Math.PI;
type Glow = boolean | 'neon';

// ---------- Les pièces de la mer ----------

/** Pieu qui descend jusqu'au fond (y = -0,56) */
export const stake = (f: Lean, x: number, z: number, top: number, c: number, r = 0.014) => f.cyl(r, r * 1.1, top + 0.56, 5, x, -0.56, z, c);
/** Poisson, la tête vers +x local tourné de `ry`. 14 triangles */
export function fish(f: Lean, x: number, y: number, z: number, L: number, c: number, ry = 0, rz = 0, glow: Glow = false) {
  const g = f.sub(x, z, ry); g.add(new THREE.OctahedronGeometry(L * 0.36).scale(1.15, 0.52, 0.36), 0, y, 0, c, glow, rz);
  g.add(new THREE.ConeGeometry(L * 0.2, L * 0.26, 3).rotateZ(-PI / 2).scale(1, 1, 0.4).translate(-L * 0.42, 0, 0), 0, y, 0, dark(c, 0.86), glow, rz);
}
/** Corps tourné autour de l'axe x : chaque anneau donne [x, demi-hauteur, demi-largeur, hauteur du centre] ; `paint` : la couleur du pan (i, j) */
export function hullX(f: Lean, rings: [number, number, number, number][], seg: number, paint: (i: number, j: number) => number, glow: (i: number, j: number) => Glow = () => false) {
  const at = (i: number, j: number): V3 => { const [x, h, w, y] = rings[i], a = (j / seg) * PI * 2; return [x, y + Math.cos(a) * h, Math.sin(a) * w]; }, by = new Map<string, number[]>();
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < seg; j++) {
    const k = `${paint(i, j)}|${glow(i, j)}`, q = by.get(k) ?? []; by.set(k, q);
    const A = at(i, j), B = at(i + 1, j), C = at(i + 1, j + 1), D = at(i, j + 1); q.push(...A, ...D, ...C, ...A, ...C, ...B);
  }
  for (const [k, q] of by) { const [c, g] = k.split('|'); soup(f, q, 0, 0, 0, +c, g === 'neon' ? 'neon' : g === 'true'); }
}
/** Nappe d'eau au contour quelconque, vue de son milieu (cx, cz) : `edge(a)` donne le bord à l'angle a */
export function pond(f: Lean, y: number, cx: number, cz: number, edge: (a: number) => [number, number], seg: number, c = LAGOON) {
  const g = discWater(1, seg), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { if (Math.hypot(p.getX(i), p.getZ(i)) < 0.5) continue; const [x, z] = edge(Math.atan2(p.getZ(i), p.getX(i))); p.setXYZ(i, x - cx, 0, z - cz); }
  const s = g.attributes.aLight; for (let i = 0; i < s.count; i++) if (i % 3 === 0) s.setX(i, s.getX(i));
  f.p.water(g, f.X(cx, cz), f.base + y, f.Z(cx, cz), c, f.ry);
}
/** Platelage de z = `z0` à `z1`, large de `w`, son dessus à `top`, ses pieux au fond */
function deck(f: Lean, w: number, z0: number, z1: number, top: number, cols: number[], n: number, pile: number, r = 0.014) {
  const d = (z1 - z0) / n; for (let k = 0; k < n; k++) f.box(w, 0.018, d * 0.9, 0, top - 0.018, z0 + d * (k + 0.5), cols[k % cols.length]);
  for (const t of [0.12, 0.52, 0.94]) for (const s of [-1, 1]) stake(f, s * (w / 2 - 0.012), z0 + (z1 - z0) * t, top - 0.018, pile, r);
}

// ---------- Les Premiers Rivages : l'île au bout de la ligne ----------

const SKIN = 0xa8744e;
function shores(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], sand = [0xd8c8a0, 0xcdb88c, 0xe0d2b0][v], th = [P0.thatch, P0.thatchL, dark(P0.thatch, 0.88)][v];
  soil(f, [[0.02, 0.02, 0.4], [-0.3, -0.2, 0.2], [0.3, 0.2, 0.2]], sand, 1301);
  // la cuvette de marée entre ses pierres : elles descendent jusqu'au fond, la rive peut tomber
  const cx = -0.05, cz = 0.58, edge = (a: number, r = 1): [number, number] => { const c = Math.cos(a), s = Math.sin(a), q = r * Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), -1 / 3); return [cx + c * q * 0.41, cz + s * q * 0.255]; };
  pond(f, 0.004, cx, cz, (a) => edge(a), 20);
  for (let k = 0; k < 19; k++) { const a = (k / 19) * PI * 2, [x, z] = edge(a, 1.03), h = 0.004 + H(k, 41) * 0.036, r = 0.058 + H(k, 42) * 0.022, c = [P0.basalt, P0.basaltL, 0x5c5a48][k % 3]; f.sub(x, z, k * 1.7).wall(r, r * 1.25, 0.3, 5, 0, -0.3, 0, c); f.sub(x, z, k * 1.7).cup(r * 0.55, r, 0.012 + h, 5, 0, 0, 0, c); }
  // l'éboulis qui descend vers l'eau, deux rangs de rochers de plus en plus bas
  for (const [n, q, top, r0] of [[9, 1.2, -0.13, 0.085], [8, 1.3, -0.3, 0.1]]) for (let k = 0; k < n; k++) { const a = -0.25 + ((k + H(k, n)) / n) * (PI + 0.5), [x, z] = edge(a, q), r = r0 * (0.85 + H(k, 43) * 0.35), y = top + H(k, 44) * 0.07, c = [0x6a6660, 0x57524c, 0x66644e][(k + n) % 3], g = f.sub(x, z, k * 2.3); g.wall(r * 0.92, r * 1.2, 0.3, 5, 0, y - 0.3, 0, c); g.cup(r * 0.45, r * 0.92, 0.035, 5, 0, y, 0, c); }
  // l'îlot que la ligne soulève : son rocher, sa plage, son cocotier, son dormeur réveillé et son crabe
  const ix = -0.28, iz = 0.6, D = [0.55, -0.835], tilt = 0.44, ry = Math.atan2(-D[1], D[0]);
  { const S = hang(K, f, [ix, 0, iz], [-D[1], 0, D[0]], 0.05, 0.55), k = still(K);
    tilted(S, ix, 0.035, iz, ry, tilt, (g) => {
      g.wall(0.15, 0.1, 0.075, 9, 0, 0, 0, P0.basaltL); g.wall(0.1, 0.03, 0.13, 7, 0, -0.13, 0, P0.basalt); g.cyl(0.143, 0.155, 0.022, 9, 0, 0.074, 0, sand); fern(up(g, 0.094), -0.03, 0.08, 0.06, 3); stone(g, 0.09, 0.09, 0.06, 0.028, P0.basaltL, 4);
      cocotier(g, -0.02, -0.02, 0.36, 1304, { y: 0.09, lean: 0.05, ry: 2.6, leaf, crown: 0.17 });
      folk(k, g, 0.045, -0.015, -PI / 2, cloth(0, 1), { y: 0.094, step: 0.045, L: [-0.012, 0.23, 0.055], R: [0.018, 0.2, 0.055] });
      // l'hameçon de nacre planté dans la plage
      g.tube([0.165, 0.13, 0], [0.165, 0.05, 0], 0.008, P1.nacre, false, 5); g.tube([0.165, 0.05, 0], [0.13, 0.03, 0], 0.008, P1.nacre, false, 5); g.tube([0.13, 0.03, 0], [0.122, 0.075, 0], 0.006, P1.nacre, false, 5);
    }); }
  foam(f, ix, 0.006, iz, 0.13); for (const [a, r] of [[-0.03, 0.12], [0.05, 0.125], [0.02, 0.1]]) spout(f, [ix + D[0] * r - D[1] * a, 0.05, iz + D[1] * r + D[0] * a], [ix + D[0] * (r - 0.02) - D[1] * a, 0.005, iz + D[1] * (r - 0.02) + D[0] * a], 0.001, 0.005, 1, 3);
  // la ligne, et toute la famille qui tire : le petit devant, le cocotier au bout, qui plie
  const at = (t: number): [number, number] => [ix + D[0] * t, iz + D[1] * t], back = Math.atan2(D[1], -D[0]), y0 = 0.118, H0: V3 = [at(0.14)[0], 0.2, at(0.14)[1]];
  const T = at(1.17); rope(f, H0, [T[0], 0.14, T[1]], 0.004, 0.0045, 0xe8dcb8);
  const team: [number, number, number, FolkO][] = [[0.42, 0.74, cloth(0, 1), {}], [0.555, 0.95, cloth(0, 3), { long: true }], [0.69, 1.1, cloth(0, 2), {}], [0.835, 1.02, cloth(0, 4), { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.04] }], [0.965, 0.92, cloth(0, 0), { hair: 0xe8e4dc, long: true }]];
  team.forEach(([t, k, c, o], i) => { const [x, z] = at(t); tilted(f, x, 0, z, back, 0.36 + (i % 2) * 0.08, (h) => { const q = y0 / k + 0.012; folk(still(K), h.sub(0, 0, 0, k), 0, 0, PI / 2, c, { step: 0.045, L: [-0.012, q, 0.075], R: [0.014, q, 0.05], ...o }); });
    for (const s of [0, 1]) f.box(0.05, 0.004, 0.022, x - D[0] * (0.02 + s * 0.05), 0.002, z - D[1] * (0.02 + s * 0.05), dark(sand, 0.86), false, 0, back); });
  cocotier(f, T[0], T[1], 0.78, 1306, { lean: 0.27, ry: back, leaf, crown: 0.24 }); for (const s of [0, 1, 2]) f.wall(0.03, 0.03, 0.008, 6, T[0] - D[0] * 0.012, 0.125 + s * 0.012, T[1] - D[1] * 0.012, 0xe8dcb8);
  // le radeau de rondins, libre pour les pêcheurs du jeu, sa corde et son lest
  for (let k = 0; k < 5; k++) log(f, [-0.09 + k * 0.05, 0.02, 0.375 + (k % 2) * 0.012], [-0.09 + k * 0.05, 0.02, 0.82 - (k % 2) * 0.02], 0.027, k % 2 ? P0.post : dark(P0.post, 0.9));
  for (const z of [0.42, 0.6, 0.78]) f.box(0.26, 0.008, 0.02, 0.01, 0.046, z, P0.sennit);
  // l'abri de palmes, le feu et sa grillade, la grand-mère qui ne lève pas les yeux de son poisson
  palmRoof(f, -0.27, 0.05, -0.27, 0.12, 0.16, 0.25, { c: th, rows: 4, segs: 5, ry: 0.5 }); for (const [a, b] of [[-0.12, 0.1], [0.12, 0.02], [-0.06, -0.12]]) f.tube([-0.27 + a, 0, -0.27 + b], [-0.27 + a * 0.6, 0.2, -0.27 + b * 0.6], 0.008, P0.post, false, 4);
  { const X = -0.3, Z = 0.06; for (let k = 0; k < 6; k++) stone(f, X + Math.cos(k * 1.05) * 0.05, 0, Z + Math.sin(k * 1.05) * 0.045, 0.02, k % 2 ? P0.basalt : P0.basaltL, k); f.cone(0.024, 0.06, 5, X, 0.004, Z, 0xff8a34, true); f.cone(0.013, 0.036, 4, X + 0.014, 0.006, Z + 0.006, 0xffd070, true); smokeAt(K, f, X, 0.1, Z);
    for (const s of [-1, 1]) f.tube([X + s * 0.06, 0, Z], [X + s * 0.056, 0.09, Z], 0.004, P0.postD, false, 3); f.tube([X - 0.07, 0.086, Z], [X + 0.07, 0.086, Z], 0.003, P0.postD, false, 3); for (const s of [-1, 1]) fish(f, X + s * 0.025, 0.084, Z, 0.055, 0xc88a5a, PI / 2);
    folk(K, f, X - 0.11, Z + 0.03, PI / 2, P0.tapaBrown, { sit: true, y: 0.03, long: true, hair: 0xe8e4dc, L: [-0.02, 0.1, 0.06], R: [0.02, 0.1, 0.07], work: { s: 1, amp: 0.3, freq: 1.1 } }); stone(f, X - 0.11, 0, Z + 0.03, 0.035, P0.basaltL, 9); }
  // les deux maîtres pêcheurs, leurs harpons, et le plus beau poisson de leur journée
  { const g = folk(K, f, 0.36, 0.27, -2.0, cloth(0, 3), { L: [-0.045, 0.13, 0.05], R: [0.05, 0.13, 0.02] }); g.tube([0.052, 0, 0.03], [0.05, 0.34, 0.01], 0.0045, P0.postD, false, 4); g.cone(0.009, 0.04, 4, 0.05, 0.335, 0.009, P1.nacre); fish(g, -0.045, 0.1, 0.052, 0.04, 0x8a9aa4, 0, PI / 2); g.tube([-0.045, 0.135, 0.05], [-0.045, 0.115, 0.052], 0.0015, 0xe8dcb8, false, 3); }
  { const g = folk(K, f, 0.43, 0.13, -1.75, cloth(0, 2), { L: [-0.022, 0.155, 0.045], R: [0.022, 0.155, 0.045], beard: [0x2a221e, 0.03] }); g.tube([0.03, 0.005, 0.12], [0.06, 0.005, -0.18], 0.0045, P0.postD, false, 4); basket(f, 0.34, 0, 0.15, 0.032, 0x4a3a28); }
  // le cochon qui profite du panier, la poule, les calebasses, la torche
  pig(f, 0.14, 0, -0.42, -2.5, 0x3a302c, 0.9); basket(f, 0.05, 0, -0.37, 0.036, 0xb8c4cc); hen(f, 0.42, -0.12, 2.4); gourd(f, -0.44, 0, -0.06, 1.1); gourd(f, -0.42, 0, -0.12, 0.8, 0x9a6a30); torch(f, -0.42, 0, 0.27, 0.24); fern(f, -0.44, -0.42, 0.08, 6); fern(f, 0.45, 0.4, 0.06, 7);
  for (let i = 0; i < 6; i++) stone(f, 0.14 + H(i, 51) * 0.34, 0, 0.3 + H(i, 52) * 0.12, 0.012 + H(i, 53) * 0.01, i % 2 ? 0xf0e6dc : P0.basaltL, i);
  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0.02, 0.02, 0.4]], sand, 1301); { const e: V3[] = []; for (let k = 0; k < 10; k++) { const [x, z] = edge((k / 10) * PI * 2, 1.08); e.push([x, 0, z]); } facet(q, e.slice().reverse().map(([x, , z]): V3 => [x, 0.012, z]), 0x4a7488); for (let k = 0; k < 10; k++) { const a = e[k], b = e[(k + 1) % 10]; facet(q, [[a[0], 0.03, a[2]], [b[0], 0.03, b[2]], [b[0], -0.45, b[2]], [a[0], -0.45, a[2]]], k % 2 ? 0x57524c : P0.basaltL, true); } }
  palmRoof(q, -0.27, 0.05, -0.27, 0.12, 0.16, 0.25, { c: th, ry: 0.5, far: true }); cocotier(q, T[0], T[1], 0.78, 1306, { lean: 0.27, ry: back, leaf, crown: 0.24, far: true }); q.box(0.25, 0.04, 0.44, 0.01, 0.006, 0.6, P0.post);
  team.forEach(([t, k, c]) => { const [x, z] = at(t); q.tube([x, 0, z], [x + D[0] * 0.06, 0.17 * k, z + D[1] * 0.06], 0.026, c, false, 4); q.box(0.034, 0.034, 0.034, x + D[0] * 0.07, 0.16 * k, z + D[1] * 0.07, 0x3a2a22); }); post(q, 0.36, 0.27, SKIN); post(q, 0.43, 0.13, SKIN); post(q, -0.41, 0.09, P0.tapaBrown, 0, 0.13);
}

// ---------- Le Temps des Marae : le poisson du récit ----------

function tale(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), wood = [P0.post, dark(P0.post, 0.9), 0x9a7a58][v], M = [P0.tapa, P0.tapaBrown, [P1.ochre, 0xc07a30, 0x9a4a30][v]], mat = [P1.mat, 0xd8b878, 0xc8a468][v];
  soil(f, [[0.28, 0.2, 0.2], [-0.3, 0.2, 0.18]], P0.sand, 1311);
  paepae(f, 0, -0.22, 0.86, 0.46, 0.05, 1312, { top: P1.coral, step: false }); tapaBand(f, -0.27, 0.012, 0.014, 0.28, 0.028); tapaBand(f, 0.28, 0.012, 0.014, 0.28, 0.028);
  const g = up(f, 0.052);
  // le ponton de rondins, libre pour les pêcheurs du jeu ; les pieux liés, une va'a de chaque côté
  for (let k = 0; k < 5; k++) log(f, [-0.104 + k * 0.052, 0.002, 0.015], [-0.104 + k * 0.052, 0.002, 0.83 - (k % 2) * 0.03], 0.027, k % 2 ? wood : dark(wood, 0.88));
  for (const z of [0.16, 0.46, 0.76]) { f.box(0.33, 0.016, 0.03, 0, -0.036, z, P0.postD); for (const s of [-1, 1]) { stake(f, s * 0.15, z, 0.045, P0.postD); f.wall(0.02, 0.02, 0.014, 5, s * 0.15, 0.004, z, P0.sennit); } }
  vaa(f, -0.29, -0.05, 0.5, 0.44, { ry: PI / 2 + 0.06, c: P1.carved });
  // le poisson géant de nattes, pendu à son chevalet : bandes de tapa et de pandanus, écailles brunes, cerceaux ; il luit la nuit
  const Y = 0.6, F = g.sub(0.0, -0.2, 0.34), R: [number, number, number, number][] = [[-0.3, 0.04, 0.026, Y], [-0.2, 0.085, 0.058, Y], [-0.07, 0.13, 0.086, Y - 0.004], [0.08, 0.15, 0.1, Y - 0.008], [0.22, 0.135, 0.09, Y - 0.006], [0.33, 0.095, 0.064, Y], [0.4, 0.055, 0.044, Y + 0.004]];
  for (const z of [-1, 1]) F.tube([-0.31, 0, z * 0.17], [-0.31, 0.94, -z * 0.03], 0.013, P0.post, false, 5); F.wall(0.03, 0.03, 0.03, 6, -0.31, 0.79, 0, P0.sennit); carvedPost(F, 0.46, 0, 0, 0.9, 0.018); F.wall(0.027, 0.027, 0.03, 6, 0.46, 0.79, 0, P0.sennit); F.tube([-0.42, 0.83, 0], [0.5, 0.83, 0], 0.014, P0.postD, false, 5);
  { const w = F.w(0, 0.83, 0), S = F.on(K.sway(w, [Math.cos(F.ry), 0, -Math.sin(F.ry)], 0.06, 0.5), w);
    hullX(S, R, 8, (i) => (i === 5 ? M[2] : i % 2 ? M[0] : mat), (i) => i % 2 === 1 && i < 5);
    for (const [x, h, wd, y] of R) for (let j = 0; j < 8; j++) { const a = (j / 8) * PI * 2, b = ((j + 1) / 8) * PI * 2; S.tube([x, y + Math.cos(a) * h * 1.02, Math.sin(a) * wd * 1.02], [x, y + Math.cos(b) * h * 1.02, Math.sin(b) * wd * 1.02], 0.0045, M[1], false, 3); }
    // les écailles : trois dents par bande et par flanc
    for (const i of [1, 2, 3, 4]) for (const s of [-1, 1]) for (const j of [1, 2, 3]) { const P = (t: number, a: number): V3 => { const [x0, h0, w0, y] = R[i], [x1, h1, w1] = R[i + 1]; return [x0 + (x1 - x0) * t, y + Math.cos(a) * (h0 + (h1 - h0) * t) * 1.03, s * Math.sin(a) * (w0 + (w1 - w0) * t) * 1.06]; }, a = (j / 4) * PI; const T: V3[] = [P(0.18, a), P(0.86, a - 0.3), P(0.86, a + 0.3)]; facet(S, s > 0 ? [T[0], T[2], T[1]] : T, i % 2 ? M[1] : M[2]); }
    // l'œil de nacre, la gueule et ses dents, les nageoires de palmes
    for (const s of [-1, 1]) { S.add(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 9).rotateX(PI / 2), 0.315, Y + 0.036, s * 0.066, P1.nacre, true); S.add(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 7).rotateX(PI / 2), 0.32, Y + 0.038, s * 0.068, 0x2a2624); facet(S, [[0.16, Y - 0.04, s * 0.095], [0.06, Y - 0.15, s * 0.19], [0.02, Y - 0.07, s * 0.1]], M[2], true); }
    S.add(new THREE.CircleGeometry(1, 8).rotateY(PI / 2).scale(1, 0.052, 0.04), 0.398, Y + 0.004, 0, 0x3a1a16); for (let j = 0; j < 8; j++) { const a = (j / 8) * PI * 2, b = a + PI / 8, q = (c: number, r: number, x: number): V3 => [x, Y + 0.004 + Math.cos(c) * 0.055 * r, Math.sin(c) * 0.044 * r]; facet(S, [q(a, 1, 0.402), q(b + PI / 8, 1, 0.402), q(b, 0.5, 0.42)], 0xf6f0e2, true); }
    facet(S, [[0.24, Y + 0.12, 0], [0.08, Y + 0.14, 0], [-0.02, Y + 0.25, 0], [0.12, Y + 0.23, 0]], M[2], true); facet(S, [[-0.07, Y + 0.125, 0], [-0.2, Y + 0.08, 0], [-0.24, Y + 0.16, 0]], M[2], true);
    // la queue n'est pas finie : le poisson a encore grandi depuis hier, deux cerceaux nus attendent leurs nattes
    for (const [x, h] of [[-0.39, 0.06], [-0.47, 0.085]]) for (let j = 0; j < 8; j++) { const a = (j / 8) * PI * 2, b = ((j + 1) / 8) * PI * 2; S.tube([x, Y + Math.cos(a) * h, Math.sin(a) * h * 0.5], [x, Y + Math.cos(b) * h, Math.sin(b) * h * 0.5], 0.0045, P0.bamboo, false, 3); }
    for (const a of [0, PI / 2, PI, PI * 1.5]) { const q = (x: number, h: number): V3 => [x, Y + Math.cos(a) * h, Math.sin(a) * h * 0.55]; S.tube(q(-0.3, 0.04), q(-0.39, 0.06), 0.004, P0.bamboo, false, 3); S.tube(q(-0.39, 0.06), q(-0.47, 0.085), 0.004, P0.bamboo, false, 3); }
    for (const x of [-0.16, 0.18]) for (const s of [-1, 1]) S.tube([x, 0.83, 0], [x, Y + 0.09, s * 0.05], 0.003, P0.sennit, false, 3); }
  // l'échelle et celui qui rallonge la queue, une natte sur l'épaule
  { const a: V3 = [-0.45, 0, 0.12], b: V3 = [-0.43, 0.56, 0.05]; for (const s of [-1, 1]) F.tube([a[0] + s * 0.035, a[1], a[2]], [b[0] + s * 0.03, b[1], b[2]], 0.006, P0.bamboo, false, 4); for (let k = 1; k < 8; k++) { const t = k / 8; F.tube([a[0] - 0.036 + t * 0.02, b[1] * t, a[2] + (b[2] - a[2]) * t], [a[0] + 0.036 + t * 0.02, b[1] * t, a[2] + (b[2] - a[2]) * t], 0.004, P0.postD, false, 3); }
    const h = folk(K, F, -0.435, 0.1, PI - 0.1, cloth(1, 4), { y: 0.34, L: [-0.03, 0.53, 0.05], R: [0.05, 0.5, 0.05], work: { s: -1, amp: 0.3, freq: 1.2 } }); h.add(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6).rotateX(PI / 2 - 0.3), 0.045, 0.47, -0.02, mat); }
  // le conteur, les bras grands ouverts ; derrière lui, sa femme montre la vraie taille entre deux doigts
  { const k = folk(K, g, 0.23, -0.05, 0.45, cloth(1, 1), { L: [-0.1, 0.17, 0.03], R: [0.1, 0.17, 0.03], beard: [0x2a221e, 0.035] }); for (const s of [-1, 1]) k.box(0.02, 0.022, 0.012, s * 0.108, 0.158, 0.032, SKIN); }
  { folk(K, g, 0.375, -0.12, 0.65, cloth(1, 3), { long: true, skirt: P0.tapaBrown, L: [-0.012, 0.155, 0.065], R: [0.012, 0.155, 0.065] }); }
  // le vrai poisson, exposé comme un trésor : son billot sculpté, sa feuille, deux lampes, et l'enfant qui a le nez dessus
  { const X = 0.29, Z = 0.13; f.wall(0.04, 0.052, 0.105, 7, X, 0, Z, P1.carved); f.add(new THREE.CylinderGeometry(0.058, 0.058, 0.01, 7), X, 0.11, Z, P1.carvedD); facet(f, [[X - 0.07, 0.118, Z], [X, 0.118, Z + 0.035], [X + 0.07, 0.118, Z], [X, 0.118, Z - 0.035]], 0x6f9a3c); fish(f, X, 0.13, Z, 0.08, 0xe0702a, 0.5);
    kid(K, f, X - 0.085, Z + 0.03, 1.9, cloth(1, 0), { L: [-0.03, 0.115, 0.05], R: [0.03, 0.115, 0.05] }); }
  // le public : deux bouches bées, un qui s'est endormi, le chien et la poule
  folk(K, f, 0.2, 0.27, 2.6, cloth(1, 2), { sit: true, y: 0.02, long: true, L: [-0.024, 0.11, 0.045], R: [0.024, 0.11, 0.045] }); kid(K, f, 0.29, 0.325, 2.9, cloth(1, 3), { sit: true, y: 0.02, L: [-0.06, 0.2, 0.01], R: [0.06, 0.2, 0.01] });
  tilted(f, 0.45, 0.012, 0.17, 2.0, 1.25, (h) => folk(still(K), h, 0, 0, PI / 2, cloth(1, 4), { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.04], L: [-0.02, 0.12, 0.035], R: [0.02, 0.12, 0.035] })); hen(f, 0.44, 0.08, 2.0);
  // sur la plateforme : les nattes en rouleaux, les bandes de tapa qui attendent, la jarre, les torches ; à terre, la nasse et les paniers
  for (let k = 0; k < 4; k++) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6).rotateZ(PI / 2), -0.28 + (k === 3 ? 0.01 : 0), k === 3 ? 0.05 : 0.018, -0.4 + (k % 3) * 0.037 + (k === 3 ? 0.02 : 0), [mat, P0.tapa, M[2], P0.tapa][k]);
  gourd(g, -0.12, 0, -0.38, 1.3); gourd(g, -0.07, 0, -0.4, 0.9, 0x9a6a30); basket(g, 0.36, 0, -0.38, 0.034, P1.ochre); basket(g, 0.28, 0, -0.39, 0.03, P0.tapa); pig(f, -0.38, 0, 0.12, 0.4, 0x4a3c36, 0.85);
  torch(g, -0.4, 0, -0.03, 0.26); torch(f, 0.12, 0, 0.12, 0.2); torch(g, 0.4, 0, -0.4, 0.28); fern(f, -0.45, 0.24, 0.07, 3); fern(f, 0.47, -0.47, 0.06, 5);
  if (!K.far) return;
  const q = new Lean(K.far()), Q = up(q.sub(0, -0.2, 0.34), 0.052); q.box(0.86, 0.052, 0.46, 0, 0, -0.22, P1.coralD); q.box(0.27, 0.03, 0.82, 0, 0, 0.42, wood); for (const z of [0.16, 0.76]) for (const s of [-1, 1]) stake(q, s * 0.12, z, 0, P0.postD);
  // (le poisson se balance : il est déjà là de loin)
  for (const s of [-1, 1]) for (const z of [-1, 1]) if (s < 0) Q.tube([-0.31, 0, z * 0.17], [-0.31, 0.94, -z * 0.03], 0.013, P0.post, false, 3); else if (z > 0) Q.tube([0.46, 0, 0], [0.46, 0.9, 0], 0.017, P1.carved, false, 3); vaa(q, -0.29, -0.05, 0.5, 0.44, { ry: PI / 2 + 0.06, c: P1.carved, far: true });
  for (const [x, z, c, y] of [[0.23, -0.05, P1.ochre, 0.052], [0.375, -0.12, P1.mat, 0.052], [0.16, 0.24, P0.tapaBrown, 0], [0.37, 0.19, P0.tapa, 0]]) post(q, x, z, c, y, y ? 0.17 : 0.13); q.box(0.09, 0.08, 0.09, 0.29, 0, 0.13, P1.carved);
}

// ---------- L'Âge des Pirogues : le parc en cœur ----------

/** Un point du parc, tourné de 0,28 autour de son milieu : la pointe du cœur regarde un peu vers la droite, on le lit mieux */
const turned = (x: number, z: number): [number, number] => [x * 0.961 + z * 0.276, 0.475 - x * 0.276 + z * 0.961];
/** Le bord du cœur : t = 0 au creux (vers la rive), PI à la pointe (vers le large) ; `r` : resserré vers son milieu */
function heart(t: number, r = 1): [number, number] {
  const x = Math.pow(Math.sin(t), 3) * 0.45, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), z = ((12 - y) / 29) * 0.735 - 0.34;
  return turned(x * r, z * r);
}
const TUFF = [[0xb0523a, 0xc2664a, 0x9a4632], [0xa84a3a, 0xba5c48, 0x8e3e30], [0xb85c3a, 0xcc7250, 0xa04e30]];
function weir(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), red = TUFF[v], wood = P1.carved, RB = [P2.lashBlack, P2.lashRed, P2.lashBlack], N = 30;
  soil(f, [[0.3, 0.04, 0.2], [-0.28, 0.06, 0.2], [0, 0.02, 0.16]], 0xcdb88c, 1321);
  // le cœur : un mur de tuf rouge qui descend jusqu'au fond, son dessus en dalles de trois rouges, l'eau calme dedans
  pond(f, 0.0, 0, 0.475, (a) => heart(a + PI / 2, 0.9), N);
  for (let k = 0; k < N; k++) {
    const [a, b] = [k, k + 1].map((i) => (i / N) * PI * 2), h = 0.038, A = heart(a), B = heart(b), C = heart(a, 0.84), D = heart(b, 0.84), c = red[k % 3];
    facet(f, [[A[0], h, A[1]], [C[0], h, C[1]], [D[0], h, D[1]], [B[0], h, B[1]]], c); facet(f, [[A[0], h, A[1]], [B[0], h, B[1]], [B[0] * 1.04, -0.5, 0.475 + (B[1] - 0.475) * 1.04], [A[0] * 1.04, -0.5, 0.475 + (A[1] - 0.475) * 1.04]], dark(c, k % 2 ? 0.8 : 0.72)); facet(f, [[D[0], h, D[1]], [C[0], h, C[1]], [C[0], -0.02, C[1]], [D[0], -0.02, D[1]]], dark(c, 0.74));
  }
  for (const k of [2, 5, 8, 11.5, 18.5, 22, 25, 28]) { const [x, z] = heart((k / N) * PI * 2, 0.92); cocoLamp(f, x, 0.042, z); }
  // les poissons du parc, tous par deux, nez à nez
  for (const [x, z, a, c, d] of [[-0.25, -0.18, 0.5, 0xe0702a, 0xf0e6d2], [0.25, -0.19, -0.3, 0xf0e6d2, 0xe8a03a], [-0.23, -0.0, -0.6, 0xf0e6d2, 0xe0702a], [0.2, 0.0, 0.6, 0xe0702a, 0xe8a03a]] as number[][]) for (const s of [0, 1]) { const [X, Z] = turned(x, z), g = f.sub(X, Z, a + s * PI); fish(g, -0.052, 0.008, 0, 0.085, s ? d : c); }
  // la passerelle, libre pour les pêcheurs du jeu : deux longs bordages noircis, liés de noir et de rouge
  for (const x of [-0.021, 0.051]) f.box(0.068, 0.02, 0.73, x, 0.012, 0.345, x > 0 ? wood : dark(wood, 0.84));
  for (const z of [0.12, 0.42, 0.69]) for (const s of [-1, 1]) { const x = 0.015 + s * 0.08; stake(f, x, z, 0.07, P2.lashBlack, 0.01); f.wall(0.016, 0.016, 0.018, 5, x, 0.03, z, P2.lashRed); }
  // la terrasse et la maison des pêcheurs : poteaux rouges, murs de nattes, porte allumée, toit de palmes lié de noir et de rouge
  paepae(f, 0, -0.27, 0.92, 0.42, 0.055, 1322, { step: 0.22 }); const g = up(f, 0.057), hx = 0.06, hz = -0.29;
  g.shell('tb', 0.36, 0.15, 0.2, hx, 0, hz, P1.mat); g.shell('tb', 0.364, 0.03, 0.204, hx, 0, hz, P1.carvedD); for (const x of [-0.18, -0.07, 0.07, 0.18]) g.box(0.02, 0.17, 0.02, hx + x, 0, hz + 0.105, P2.lashRed);
  g.plate(0.1, 0.12, 0.006, hx, 0, hz + 0.103, LIT, true); g.box(0.15, 0.022, 0.02, hx, 0.125, hz + 0.115, P2.lashRed); for (const s of [-1, 1]) g.plate(0.055, 0.05, 0.006, hx + s * 0.125, 0.06, hz + 0.103, LIT, true); tapaBand(g, hx, 0.02, hz + 0.104, 0.001, 0.001);
  palmRoof(g, hx, 0.15, hz, 0.28, 0.17, 0.2, { c: [P0.thatch, dark(P0.thatch, 0.88), P0.thatchL][v], lash: RB, rows: 4, segs: 5 });
  // le mât du guetteur : il est le seul à voir le cœur, il en agite sa ceinture rouge
  { const X = -0.4, Z = -0.2, h = 0.82, S = g.sub(X, Z); S.tube([0, 0, 0], [0.02, h, 0.03], 0.016, wood, false, 6); for (const t of [0.12, 0.3, 0.5, 0.72, 0.9]) lash(S, [0, 0, 0], [0.02, h, 0.03], t, 0.017, RB); for (let k = 1; k < 9; k++) S.tube([-0.035 + k * 0.002, k * 0.085, 0.003 * k], [0.04 + k * 0.002, k * 0.085, 0.003 * k], 0.005, P0.postD, false, 3);
    for (const [a, b] of [[-0.24, 0.14], [0.2, 0.2], [-0.06, -0.12]]) S.tube([a, 0, b], [0.017, h * 0.86, 0.026], 0.0025, P0.sennit, false, 3);
    S.wall(0.07, 0.05, 0.075, 8, 0.02, h, 0.03, P1.mat); S.add(new THREE.CircleGeometry(0.052, 8).rotateX(-PI / 2), 0.02, h + 0.004, 0.03, P1.carvedD); S.wall(0.074, 0.074, 0.012, 8, 0.02, h + 0.068, 0.03, P2.lashRed);
    folk(K, S, 0.02, 0.035, 0.7, cloth(2, 0), { y: h + 0.006, L: [-0.012, h + 0.13, 0.045], R: [0.07, h + 0.24, 0.05], work: { s: 1, amp: 0.55, freq: 1.5, axis: [0, 0, 1], tool: (q, a) => facet(q, [[a[0], a[1], a[2]], [a[0] + 0.1, a[1] + 0.03, a[2]], [a[0] + 0.12, a[1] - 0.03, a[2] + 0.01], [a[0] + 0.01, a[1] - 0.04, a[2]]], 0xc8402a, true) } }); }
  // l'amoureux à genoux qui montre son cœur, et la belle qui n'y voit que des pierres
  { const s = folk(K, g, 0.23, -0.11, 0.75, cloth(2, 4), { sit: true, y: 0.035, L: [-0.09, 0.12, 0.0], R: [0.03, 0.135, 0.06] }); s.add(new THREE.OctahedronGeometry(0.014), 0.03, 0.15, 0.068, P1.nacre); for (const z of [0, 0.03]) s.box(0.05, 0.03, 0.03, 0, 0, z, SKIN); }
  { const b = folk(K, g, 0.345, -0.095, -0.95, cloth(2, 1), { long: true, skirt: P0.tapa, L: [-0.03, 0.082, 0.028], R: [0.022, 0.176, 0.024] }); b.box(0.012, 0.02, 0.012, 0.022, 0.18, 0.018, SKIN); }
  // les pierres qui restent, et le copain qui a tout porté, écroulé sur la terrasse
  for (let k = 0; k < 7; k++) stone(f, 0.43 + (k % 3) * 0.035 - 0.03, k > 4 ? 0.035 : 0, 0.0 + Math.floor((k % 5) / 3) * 0.04, 0.028, red[k % 3], k);
  tilted(g, 0.44, 0.022, -0.28, 0.35, PI / 2, (h) => folk(still(K), h, 0, 0, PI / 2, cloth(2, 2), { L: [-0.09, 0.1, -0.01], R: [0.075, 0.09, -0.01] })); g.box(0.1, 0.004, 0.22, 0.36, 0, -0.3, P1.mat, false, 0, PI / 2 + 0.35);
  // le futur beau-père, lui, ne regarde que les poissons : son épuisette, ses paniers pleins, son séchoir
  { const d = folk(K, f, -0.29, 0.08, 0.35, cloth(2, 3), { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.045], L: [-0.02, 0.12, 0.06], R: [0.025, 0.11, 0.045] }); d.tube([0.025, 0.1, 0.02], [-0.02, 0.06, 0.22], 0.005, P0.bamboo, false, 4); d.add(new THREE.TorusGeometry(0.032, 0.004, 3, 8).rotateX(PI / 2.6), -0.026, 0.055, 0.25, P0.postD); fish(d, -0.026, 0.06, 0.25, 0.06, 0xe8a03a, 1.2); }
  for (const [x, z, c] of [[-0.42, 0.14, 0xe0702a], [-0.44, 0.05, 0xf0e6d2]]) { basket(f, x, 0, z, 0.036, c); for (let k = 0; k < 3; k++) fish(f, x + Math.cos(k * 2) * 0.014, 0.046, z + Math.sin(k * 2) * 0.014, 0.045, k % 2 ? 0x8a9aa4 : c, k * 2.1, 0.5); }
  for (const s of [0, 1]) g.tube([-0.24 + s * 0.0, 0, -0.1 - s * 0.2], [-0.24, 0.13, -0.1 - s * 0.2], 0.006, P2.lashBlack, false, 4); g.tube([-0.24, 0.125, -0.08], [-0.24, 0.125, -0.32], 0.003, P0.sennit, false, 3); for (let k = 0; k < 5; k++) fish(g, -0.24, 0.1, -0.12 - k * 0.04, 0.05, k % 2 ? 0x8a9aa4 : 0xc88a5a, 0, PI / 2);
  torch(g, 0.43, 0, -0.09, 0.24); gourd(g, 0.35, 0, -0.43, 1.2); gourd(g, 0.42, 0, -0.43, 0.9, 0x9a6a30); fern(f, -0.46, 0.24, 0.05, 3); hen(f, 0.33, 0.03, 2.2);
  // deux sternes tournent au-dessus, elles aussi par deux
  { const T = spin(K, f, [0, 0.52, 0.47], 0.5); for (const s of [-1, 1]) tern(T, s * 0.16, 0.52 + s * 0.02, 0.47, s > 0 ? PI / 2 : -PI / 2, true, 0.9); }
  if (!K.far) return;
  const q = new Lean(K.far()), Q = up(q, 0.057); for (let k = 0; k < 14; k++) { const [a, b] = [k, k + 1].map((i) => (i / 14) * PI * 2), A = heart(a), B = heart(b), C = heart(a, 0.84), D = heart(b, 0.84), c = red[k % 3]; facet(q, [[A[0], 0.036, A[1]], [C[0], 0.036, C[1]], [D[0], 0.036, D[1]], [B[0], 0.036, B[1]]], c); facet(q, [[A[0], 0.036, A[1]], [B[0], 0.036, B[1]], [B[0], -0.45, B[1]], [A[0], -0.45, A[1]]], dark(c, 0.76)); facet(q, [[0, 0.004, 0.475], [D[0], 0.004, D[1]], [C[0], 0.004, C[1]]], 0x4a7488); }
  q.box(0.14, 0.02, 0.73, 0.015, 0.012, 0.345, wood); q.box(0.92, 0.057, 0.42, 0, 0, -0.27, P0.basalt); Q.shell('tb', 0.36, 0.15, 0.2, hx, 0, hz, P1.mat); Q.plate(0.1, 0.12, 0.006, hx, 0, hz + 0.103, LIT, true); palmRoof(Q, hx, 0.15, hz, 0.28, 0.17, 0.2, { c: [P0.thatch, dark(P0.thatch, 0.88), P0.thatchL][v], far: true });
  Q.tube([-0.4, 0, -0.2], [-0.38, 0.82, -0.17], 0.016, wood, false, 3); Q.wall(0.07, 0.05, 0.075, 5, -0.38, 0.82, -0.17, P1.mat); post(Q, -0.38, -0.165, P0.tapa, 0.84); for (const [x, z, c, y] of [[0.23, -0.11, P1.nightBlue, 0.057], [0.345, -0.095, P2.lashRed, 0.057], [-0.29, 0.08, P1.mat, 0]]) post(q, x, z, c, y, x === 0.23 ? 0.13 : 0.17); q.box(0.1, 0.06, 0.07, 0.43, 0, 0.02, red[0]);
}

// ---------- L'Âge de la Vapeur : la boîte à sardines ----------

/** Tour d'un rectangle aux coins ronds, dans le sens des aiguilles vu de dessus */
function rounded(w: number, d: number, r: number, n = 3): [number, number][] {
  const out: [number, number][] = []; for (let c = 0; c < 4; c++) for (let i = 0; i <= n; i++) { const a = ((c + i / n) * PI) / 2, sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1; out.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (d / 2 - r) + Math.sin(a) * r]); } return out;
}
function tin(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), paint = [P3.paintBlue, P3.paintRust, P3.paintGreen][v], alt = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], TIN = 0xc4c0b4, W = 0.84, D = 0.36, X0 = 0.03, Z0 = -0.27, Y0 = 0.185, Y1 = 0.35, BED = 0.315;
  soil(f, [[0.3, 0.04, 0.2], [-0.3, 0.06, 0.2]], 0xd0bd98, 1331);
  // le wharf de planches peintes, libre pour les pêcheurs du jeu, sa lanterne au bout
  deck(f, 0.32, 0.0, 0.84, 0.026, [P0.post, dark(P0.post, 0.88), P0.post], 14, dark(alt, 0.8)); gasLamp(up(f, 0.026), 0.135, 0.81, 0.26); for (const z of [0.3, 0.62]) { f.wall(0.014, 0.018, 0.04, 6, -0.135, 0.026, z, BLACK); f.cyl(0.021, 0.021, 0.01, 6, -0.135, 0.062, z, BLACK); }
  // la poissonnerie de chaux, dessous : soubassement, porte, vitrines, auvent de tôle, frise de tapa
  const g = f.sub(X0, Z0); g.box(0.86, 0.025, 0.4, 0, 0, 0, P0.basaltL); g.shell('tb', 0.76, 0.16, 0.3, 0, 0.025, 0, P3.lime); g.shell('tb', 0.766, 0.03, 0.306, 0, 0.025, 0, alt); tapaBand(g, 0, 0.158, 0.153, 0.74, 0.024);
  g.plate(0.11, 0.115, 0.006, -0.06, 0.025, 0.152, LIT, true); for (const x of [-0.24, 0.13, 0.29]) { g.plate(0.11, 0.075, 0.006, x, 0.062, 0.152, P3.win, true); g.shell('bd', 0.006, 0.075, 0.006, x, 0.062, 0.156, P3.lime); g.shell('b', 0.13, 0.012, 0.03, x, 0.05, 0.16, alt); } for (const s of [-1, 1]) g.shell(s > 0 ? 'l' : 'r', 0.006, 0.075, 0.1, s * 0.382, 0.062, 0, P3.win, true); { const b = g.sub(0, 0, PI); for (const x of [-0.22, 0, 0.22]) b.plate(0.11, 0.075, 0.006, x, 0.062, 0.152, P3.win, true); }
  // la boîte : ses flancs peints, ses bords de fer-blanc, l'étiquette au poisson, le fond où l'on dort
  const O = rounded(W, D, 0.1), I = rounded(W - 0.035, D - 0.035, 0.085), n = O.length, side: number[] = [], lip: number[] = [], inn: number[] = [], bed: number[] = [], rimLo: number[] = [];
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [O[i], O[(i + 1) % n], I[i], I[(i + 1) % n]], quad = (q: number[], A: V3, B: V3, C: V3, E: V3) => q.push(...A, ...B, ...C, ...A, ...C, ...E);
    quad(side, [a[0], Y0, a[1]], [a[0], Y1, a[1]], [b[0], Y1, b[1]], [b[0], Y0, b[1]]); quad(lip, [a[0] * 1.012, Y1, a[1] * 1.03], [c[0], Y1 + 0.006, c[1]], [d[0], Y1 + 0.006, d[1]], [b[0] * 1.012, Y1, b[1] * 1.03]); quad(lip, [a[0] * 1.012, Y1 - 0.016, a[1] * 1.03], [a[0] * 1.012, Y1, a[1] * 1.03], [b[0] * 1.012, Y1, b[1] * 1.03], [b[0] * 1.012, Y1 - 0.016, b[1] * 1.03]); quad(rimLo, [a[0] * 1.012, Y0, a[1] * 1.03], [a[0] * 1.012, Y0 + 0.018, a[1] * 1.03], [b[0] * 1.012, Y0 + 0.018, b[1] * 1.03], [b[0] * 1.012, Y0, b[1] * 1.03]);
    quad(inn, [c[0], Y1 + 0.006, c[1]], [c[0], BED, c[1]], [d[0], BED, d[1]], [d[0], Y1 + 0.006, d[1]]); bed.push(0, BED, 0, d[0], BED, d[1], c[0], BED, c[1]); }
  soup(g, side, 0, 0, 0, paint); soup(g, lip, 0, 0, 0, TIN); soup(g, rimLo, 0, 0, 0, TIN); soup(g, inn, 0, 0, 0, dark(TIN, 0.8)); soup(g, bed, 0, 0, 0, 0xd8b45a);
  { const zf = D / 2 + 0.002; g.plate(0.46, 0.105, 0.004, 0.06, Y0 + 0.032, zf, P3.lime); for (const [x, s, c] of [[0.0, 1, 0x6a8aa8], [0.14, 1, 0x8a9aa4]] as number[][]) { const y = Y0 + 0.084, L = 0.062 * s; facet(g, [[x + L, y, zf + 0.004], [x, y + 0.026, zf + 0.004], [x - L * 0.8, y, zf + 0.004], [x, y - 0.026, zf + 0.004]], c); facet(g, [[x - L * 0.7, y, zf + 0.004], [x - L * 1.25, y + 0.022, zf + 0.004], [x - L * 1.25, y - 0.022, zf + 0.004]], dark(c, 0.85)); facet(g, [[x + L * 0.55, y + 0.012, zf + 0.0045], [x + L * 0.45, y + 0.012, zf + 0.0045], [x + L * 0.45, y + 0.002, zf + 0.0045], [x + L * 0.55, y + 0.002, zf + 0.0045]], 0x2a2624); } for (const x of [-0.13, 0.25]) g.add(new THREE.CircleGeometry(0.03, 9), x, Y0 + 0.084, zf + 0.004, BRASS); }
  // le couvercle roulé par sa clé, une mouette dessus
  { const x = -W / 2 + 0.045, r = 0.062, y = Y1 + r + 0.004, L = D - 0.03; g.add(new THREE.CylinderGeometry(r, r, L, 10, 1, true).rotateX(PI / 2), x, y, 0, paint); for (const s of [-1, 1]) { g.add(new THREE.CircleGeometry(r, 10).rotateY(s > 0 ? 0 : PI), x, y, s * L / 2, TIN); let q = 0.054; for (let k = 0; k < 10; k++) { const a = k * 0.9, b = a + 0.9, q2 = q - 0.0045; g.tube([x + Math.cos(a) * q, y + Math.sin(a) * q, s * (L / 2 + 0.002)], [x + Math.cos(b) * q2, y + Math.sin(b) * q2, s * (L / 2 + 0.002)], 0.0035, 0x6a665e, false, 3); q = q2; } }
    for (const z of [-0.09, 0.09]) g.add(new THREE.CylinderGeometry(r + 0.002, r + 0.002, 0.02, 10, 1, true).rotateX(PI / 2), x, y, z, P3.lime); g.tube([x, y, L / 2], [x, y, L / 2 + 0.075], 0.0095, BRASS, false, 5); g.add(new THREE.TorusGeometry(0.044, 0.0095, 4, 10).rotateY(0.5), x, y + 0.042, L / 2 + 0.085, BRASS); tern(g, x, y + r, -0.05, 0.6, false, 1.1); }
  // la sieste : sept places, tête-bêche, une seule couverture ; à la troisième, un vrai thon qui dort comme les autres
  { const xs = Array.from({ length: 7 }, (_, i) => -0.23 + i * 0.094), y = BED, B: number[][] = [[], []];
    xs.forEach((x, i) => { const s = i % 2 ? -1 : 1, hz = s * 0.115; if (i === 2) { hullX(g.sub(x, 0, -s * PI / 2), [[-0.13, 0.004, 0.006, y + 0.03], [-0.07, 0.022, 0.026, y + 0.03], [0.03, 0.036, 0.036, y + 0.034], [0.1, 0.028, 0.028, y + 0.034], [0.145, 0.006, 0.006, y + 0.03]], 6, (a, j) => (j > 0 && j < 5 ? 0xc8d0d4 : 0x4a6078)); facet(g, [[x, y + 0.03, -s * 0.12], [x - 0.04, y + 0.036, -s * 0.16], [x + 0.04, y + 0.036, -s * 0.16]], 0x4a6078, true); g.box(0.012, 0.004, 0.012, x + 0.014, y + 0.064, hz * 0.85, 0x2a2624); return; }
      const sk = [0xa8744e, 0x8a5a3a, 0xc08a5e][i % 3]; g.box(0.07, 0.016, 0.05, x, y, hz + s * 0.01, P3.lime); g.shell('b', 0.034, 0.03, 0.036, x, y + 0.014, hz, sk); g.shell(s > 0 ? 'bb' : 'bf', 0.037, 0.032, 0.014, x, y + 0.014, hz + s * 0.019, i === 5 ? 0xe8e4dc : 0x2a221e); if (i === 4) g.cyl(0.03, 0.03, 0.006, 7, x, y + 0.045, hz, 0xd8c08a); for (const u of [-1, 1]) g.shell('b', 0.016, 0.036, 0.016, x + u * 0.013, y + 0.006, -s * 0.128, sk); });
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { const u = (t: number): [number, number] => { const a = xs[i] + (t - 0.5) * 0.094; return [a, y + 0.012 + Math.sin(t * PI) * 0.034]; }, [xa, ya] = u(k / 4), [xb, yb] = u((k + 1) / 4); B[i % 2].push(xa, ya, 0.085, xb, yb, 0.085, xb, yb, -0.085, xa, ya, 0.085, xb, yb, -0.085, xa, ya, -0.085); if (k === 0) for (const z of [-0.085, 0.085]) { const [m, h] = u(0.5), [e, l] = u(1), t: number[] = [xa, ya, z, e, l, z, m, h, z]; soup(g, z > 0 ? t : [xa, ya, z, m, h, z, e, l, z], 0, 0, 0, dark(P0.tapa, 0.8)); } }
    soup(g, B[0], 0, 0, 0, P0.tapa); soup(g, B[1], 0, 0, 0, 0xd8b088); g.tube([xs[6] + 0.03, y + 0.03, 0.08], [xs[6] + 0.07, Y1 + 0.016, 0.1], 0.0085, SKIN, false, 4); g.tube([xs[6] + 0.07, Y1 + 0.016, 0.1], [W / 2 + 0.012, Y1 - 0.045, 0.1], 0.0085, SKIN, false, 4); }
  // le contremaître à l'échelle, qui sonne la cloche depuis une heure
  { const x = 0.47, z = -0.05; for (const s of [-1, 1]) f.tube([x + 0.012, 0, z + s * 0.035 + 0.13], [x, 0.4, z + s * 0.03 - 0.02], 0.006, P0.postD, false, 4); for (let k = 1; k < 7; k++) f.tube([x + 0.012 - k * 0.0017, k * 0.057, z + 0.13 - k * 0.0214 - 0.035], [x + 0.012 - k * 0.0017, k * 0.057, z + 0.13 - k * 0.0214 + 0.035], 0.004, P0.post, false, 3);
    folk(K, f, x + 0.004, z + 0.065, PI + 0.5, cloth(3, 3), { y: 0.185, hat: 'brim', L: [-0.03, 0.36, 0.06], R: [0.07, 0.42, 0.05], work: { s: 1, amp: 0.7, freq: 2.6, axis: [0, 0, 1], tool: (h, a) => { h.cone(0.024, 0.045, 6, a[0], a[1] - 0.04, a[2], BRASS); h.ball(0.008, a[0], a[1] - 0.044, a[2], BLACK); } } }); }
  // l'équipe de nuit, l'oreiller sous le bras : c'est complet ; et le petit, qui range ses sardines de la même façon
  { const h = folk(K, f, 0.3, 0.12, PI + 0.5, cloth(3, 1), { L: [-0.05, 0.1, 0.02], R: [0.012, 0.16, 0.034], work: { s: 1, amp: 0.12, freq: 0.7 } }); h.box(0.05, 0.075, 0.06, -0.062, 0.075, 0.0, P3.lime, false, 0.15); const b = folk(K, f, 0.4, 0.22, PI + 0.35, cloth(3, 2), { long: true, L: [-0.02, 0.1, 0.05], R: [0.02, 0.1, 0.05] }); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 7).rotateZ(PI / 2), 0, 0.108, 0.062, P0.tapa); }
  { const x = -0.27, z = 0.1; f.box(0.13, 0.07, 0.09, x, 0, z, P0.post); f.box(0.108, 0.018, 0.07, x, 0.07, z, paint); f.box(0.096, 0.002, 0.058, x, 0.088, z, 0xd8b45a); for (let k = 0; k < 5; k++) fish(f, x - 0.034 + k * 0.017, 0.094, z, 0.052, 0x9ab0c0, k % 2 ? PI / 2 : -PI / 2); f.add(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 6).rotateX(PI / 2), x - 0.055, 0.1, z, paint); kid(K, f, x - 0.02, z + 0.1, PI, cloth(3, 4), { L: [-0.025, 0.13, 0.06], R: [0.025, 0.13, 0.06], work: { s: 1, amp: 0.25, freq: 1.2 } }); }
  // les boîtes de la semaine en pyramide, l'étal, la cheminée du fumoir, le va'a de pêche peint le long du wharf
  for (const [x, y] of [[0, 0], [0.075, 0], [0.15, 0], [0.037, 0.034], [0.112, 0.034], [0.075, 0.068]]) { f.box(0.066, 0.03, 0.05, 0.2 + x, y, -0.03, [paint, alt, P3.lime][Math.round(x * 100 + y * 100) % 3]); f.box(0.069, 0.005, 0.053, 0.2 + x, y + 0.028, -0.03, TIN); }
  g.cyl(0.024, 0.03, 0.34, 7, -0.3, 0.16, -0.2, 0x8a4a3a); g.wall(0.032, 0.032, 0.014, 7, -0.3, 0.48, -0.2, BLACK); smokeAt(K, g, -0.3, 0.54, -0.2, 2); for (const x of [-0.2, -0.38]) basket(f, x, 0, -0.03, 0.036, 0x9ab0c0);
  vaa(f, -0.31, -0.055, 0.52, 0.48, { ry: -PI / 2 + 0.05, c: paint, sail: 0.4, sailC: 0xe6cfa0 }); fern(f, 0.47, 0.34, 0.05, 4); hen(f, 0.16, 0.07, 0.4, 0xe8dcc8);
  if (!K.far) return;
  const q = new Lean(K.far()), G = q.sub(X0, Z0); q.box(0.32, 0.03, 0.84, 0, -0.004, 0.42, P0.post); for (const z of [0.1, 0.78]) for (const s of [-1, 1]) stake(q, s * 0.14, z, 0, dark(alt, 0.8)); G.shell('tb', 0.78, 0.185, 0.32, 0, 0, 0, P3.lime); for (const x of [-0.24, -0.06, 0.13, 0.29]) G.plate(0.11, 0.08, 0.006, x, 0.05, 0.162, x === -0.06 ? LIT : P3.win, true);
  { const o = rounded(W, D, 0.1, 1), m = o.length, A: number[] = [], B: number[] = []; for (let i = 0; i < m; i++) { const a = o[i], b = o[(i + 1) % m]; A.push(a[0], Y0, a[1], a[0], Y1, a[1], b[0], Y1, b[1], a[0], Y0, a[1], b[0], Y1, b[1], b[0], Y0, b[1]); B.push(0, Y1 - 0.01, 0, b[0], Y1, b[1], a[0], Y1, a[1]); } soup(G, A, 0, 0, 0, paint); soup(G, B, 0, 0, 0, TIN); }
  G.box(0.66, 0.02, 0.18, 0.06, Y1 - 0.006, 0, P0.tapa); for (let i = 0; i < 7; i++) if (i !== 2) G.box(0.035, 0.02, 0.035, -0.23 + i * 0.094, Y1 - 0.004, (i % 2 ? -1 : 1) * 0.115, 0x4a3226); G.plate(0.46, 0.105, 0.004, 0.06, Y0 + 0.032, D / 2 + 0.002, P3.lime);
  G.add(new THREE.CylinderGeometry(0.062, 0.062, D - 0.03, 7).rotateX(PI / 2), -W / 2 + 0.045, Y1 + 0.066, 0, paint); G.wall(0.026, 0.03, 0.34, 4, -0.3, 0.16, -0.2, 0x8a4a3a); vaa(q, -0.31, -0.055, 0.52, 0.48, { ry: -PI / 2 + 0.05, c: paint, sail: 0.4, sailC: 0xe6cfa0, far: true });
  for (const [x, z, c, y] of [[0.474, 0.015, P3.paintGreen, 0.185], [0.3, 0.12, P3.paintBlue, 0], [0.4, 0.22, 0xd8786c, 0]]) post(q, x, z, c, y);
}

// ---------- Les Cités-Récifs : la pouponnière ----------

const PINK = 0xe8b0a4;
/** Berceau de nacre : la vasque sur ses patins, son eau, son liseré qui luit, la capote dressée au fond (vers -z local) */
function cradle(f: Lean, r: number, c: number, still = false) {
  f.wall(r, r * 0.62, r * 0.62, 10, 0, 0, 0, c); f.wall(r * 0.88, r, 0.008, 10, 0, r * 0.62, 0, P5.shell); f.add(new THREE.TorusGeometry(r * 1.0, 0.005, 3, 12).rotateX(PI / 2), 0, r * 0.6, 0, P5.neon, 'neon');
  if (!still) pool(f, 0, r * 0.52, 0, r * 0.93, 10, 0x5a7a98, 0.02); else f.add(new THREE.CircleGeometry(r * 0.93, 10).rotateX(-PI / 2), 0, r * 0.52, 0, 0x4a6a88);
  const h = () => new THREE.SphereGeometry(r, 7, 3, 0, PI, 0, PI / 2).scale(1, 1.15, 0.95).rotateY(PI); f.add(h(), 0, r * 0.62, 0, c); const g = h(); g.scale(-0.95, 0.95, 0.95); f.add(g, 0, r * 0.62, 0, dark(c, 0.8));
}
/** Bébé poisson, joufflu, la tête hors de l'eau, tourné vers +z local : deux grands yeux, sa tétine au besoin ; `shut` : il dort */
function baby(f: Lean, y: number, s: number, c: number, o: { dummy?: boolean; fin?: boolean; shut?: boolean; cry?: boolean } = {}) {
  const g = up(f, y); g.ball(0.04 * s, 0, 0.018 * s, 0, c, false, 1, 0.95, 1.1); g.ball(0.022 * s, 0, 0.008 * s, 0.03 * s, dark(c, 1.18), false, 1.1, 0.8, 0.8);
  for (const u of [-1, 1]) { if (o.shut) g.box(0.014 * s, 0.003 * s, 0.004 * s, u * 0.02 * s, 0.032 * s, 0.04 * s, 0x2a2a34); else { g.ball(0.011 * s, u * 0.021 * s, 0.034 * s, 0.03 * s, 0xffffff); g.ball(0.006 * s, u * 0.022 * s, 0.035 * s, 0.039 * s, 0x2a2a34); } facet(g, [[u * 0.036 * s, 0.012 * s, 0], [u * 0.07 * s, 0.022 * s, -0.012 * s], [u * 0.04 * s, 0.004 * s, -0.022 * s]], dark(c, 0.85), true); }
  if (o.fin) facet(g, [[0, 0.05 * s, 0.014 * s], [0, 0.095 * s, -0.022 * s], [0, 0.048 * s, -0.03 * s]], dark(c, 0.85), true); else facet(g, [[0, 0.052 * s, 0.018 * s], [0, 0.072 * s, -0.004 * s], [0, 0.05 * s, -0.026 * s]], dark(c, 0.85), true);
  if (o.dummy) { g.ball(0.012 * s, 0, 0.01 * s, 0.05 * s, PINK, false, 1, 1, 0.6); g.add(new THREE.TorusGeometry(0.012 * s, 0.003 * s, 3, 7), 0, 0.004 * s, 0.062 * s, 0xf6f0e2); }
  if (o.cry) g.ball(0.013 * s, 0, 0.008 * s, 0.047 * s, 0x7a3038, false, 1, 1.1, 0.5);
}
function nursery(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), sh = [P5.shell, 0xf4ece4, 0xecedf4][v], w2 = [P5.weave, 0xe6d2cc, 0xd4dae4][v];
  // la passerelle de nacre, libre pour les pêcheurs du jeu, ses deux liserés
  deck(f, 0.24, -0.06, 0.82, 0.026, [sh, w2], 13, P5.shellD, 0.011); for (const s of [-1, 1]) f.box(0.008, 0.008, 0.86, s * 0.122, 0.018, 0.38, P5.neon, 'neon');
  // le pavillon des soins : coque tressée sur pilotis, sa porte de lumière, une lune pour enseigne, le jardin d'algues dessous
  f.box(0.64, 0.02, 0.36, 0, 0.05, -0.28, P5.shellD); for (const [x, z] of [[-0.28, -0.42], [0.28, -0.42], [-0.28, -0.14], [0.28, -0.14]]) stake(f, x, z, 0.05, P5.shellD, 0.013); nacreShell(f, 0, 0.07, -0.29, 0.26, 0.17, 0.25, { c: sh, c2: w2 });
  f.box(0.1, 0.13, 0.02, 0, 0.07, -0.13, P5.shellD); f.plate(0.075, 0.115, 0.006, 0, 0.07, -0.118, P5.neon2, true); f.box(0.13, 0.03, 0.09, 0, 0.022, -0.08, P5.shellD);
  { const g = up(f, 0.4), m: V3[] = []; for (let k = 0; k <= 8; k++) { const a = -1.9 + (k / 8) * 3.8; m.push([Math.cos(a + 0.5) * 0.08, 0.05 + Math.sin(a + 0.5) * 0.08, -0.24]); } for (let k = 0; k < 8; k++) { const i = (q: V3, t: number): V3 => { const c: V3 = [0.055, 0.08, -0.24]; return [c[0] + (q[0] - c[0]) * t, c[1] + (q[1] - c[1]) * t, -0.24]; }, e = 1 - 0.62 * Math.sin((k / 8) * PI), e2 = 1 - 0.62 * Math.sin(((k + 1) / 8) * PI); facet(g, [m[k], m[k + 1], i(m[k + 1], 1 - (1 - e2) * 0.75), i(m[k], 1 - (1 - e) * 0.75)], P5.neon2, true, 'neon'); } }
  for (let k = 0; k < 9; k++) f.cone(0.012 + (k % 3) * 0.004, 0.07 + H(k, 71) * 0.04, 4, -0.36 + k * 0.09, 0, -0.42 + (k % 2) * 0.05, k % 2 ? P5.algae : dark(P5.algae, 0.82));
  // le grand mobile : son arche de nacre, le compas d'étoiles qui tourne, la pirogue, l'étoile, la lune, le poisson et la conque
  const mx = 0.0, mz = 0.42, my = 0.84; { const P: V3[] = [[-0.42, -0.5, 0.02], [-0.45, 0.4, 0.06], [-0.38, 0.78, 0.16], [-0.2, 0.98, 0.3], [mx, 1.0, mz]]; for (let k = 0; k < 4; k++) f.tube(P[k], P[k + 1], 0.017 - k * 0.0025, k % 2 ? w2 : sh, false, 6); f.tube(P[4], [mx, my, mz], 0.004, P5.shellD, false, 4); f.ball(0.02, mx, 1.0, mz, P5.neon2, true); }
  { const T = spin(K, f, [mx, my, mz], 0.35), R = 0.21; starRing(T, mx, my, mz, R, { t: 0.007 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2, x = mx + Math.cos(a) * R, z = mz + Math.sin(a) * R, y = my - 0.13 - (i % 2) * 0.045, g = T.sub(x, z, -a); T.tube([x, my, z], [x, y + 0.02, z], 0.002, 0xb8b0c0, false, 3);
      if (i === 0) { canoeHull(g, 0, y - 0.02, 0, 0.13, 0.016, 0.02, P0.post, { ry: PI / 2, far: true }); facet(g, [[0, y + 0.004, -0.02], [0, y + 0.07, -0.05], [0, y + 0.06, 0.035]], P2.sail, true); }
      else if (i === 1) { const S: V3[] = []; for (let k = 0; k < 10; k++) { const b = (k / 10) * PI * 2 + PI / 2, r = k % 2 ? 0.018 : 0.044; S.push([0, y - 0.02 + Math.sin(b) * r, Math.cos(b) * r]); } for (let k = 0; k < 10; k++) facet(g, [[0, y - 0.02, 0], S[k], S[(k + 1) % 10]], P5.neon2, true, 'neon'); }
      else if (i === 2) { g.add(new THREE.TorusGeometry(0.03, 0.011, 4, 7, PI * 1.25).rotateY(PI / 2), 0, y - 0.02, 0, 0xf6ecc8, 'neon'); }
      else if (i === 3) fish(g, 0, y - 0.01, 0, 0.12, 0xe0a07a, PI / 2);
      else { g.add(new THREE.ConeGeometry(0.03, 0.075, 6).rotateZ(PI), 0, y - 0.03, 0, PINK); g.ball(0.028, 0, y + 0.008, 0, 0xf4dcd0); } } }
  // les berceaux : celui qu'on berce, le bébé requin et sa tétine, celui qui pleure à grands jets, celui qui dort
  const at: [number, number, number][] = [[-0.31, 0.22, 0.45], [-0.3, 0.58, 0.9], [0.32, 0.24, -0.35], [0.31, 0.6, -0.6]]; at.forEach(([x, z], i) => { if (i) stake(f, x, z, 0.03, P5.shellD, 0.018); f.cyl(0.075, 0.06, 0.016, 9, x, 0.018, z, P5.shellD); for (const u of [-1, 1]) if (i !== 1) f.sub(x, z, at[i][2]).box(0.012, 0.012, 0.13, u * 0.05, 0.03, 0, w2); });
  { const [x, z, a] = at[0], S = hang(K, f, [x, 0.04, z], [Math.sin(a), 0, Math.cos(a)], 0.16, 0.7), g = up(S.sub(x, z, a), 0.04); cradle(g, 0.112, sh, true); baby(g, 0.058, 1.15, 0xe89a5a, { dummy: true }); }
  { const [x, z, a] = at[1], g = up(f.sub(x, z, a), 0.034); cradle(g, 0.115, w2); baby(g, 0.058, 1.3, 0x8a98a8, { fin: true, dummy: true }); }
  { const [x, z, a] = at[2], g = up(f.sub(x, z, a), 0.034); cradle(g, 0.112, w2); baby(g, 0.058, 1.25, 0xe0c060, { cry: true }); for (const u of [-1, 1]) spout(g, [u * 0.03, 0.1, 0.04], [u * 0.125, 0.0, 0.1], 0.05, 0.0065, 4, 3); }
  { const [x, z, a] = at[3], g = up(f.sub(x, z, a), 0.034); cradle(g, 0.112, sh); baby(g, 0.056, 1.2, 0xb08ab8, { shut: true }); facet(g, [[-0.07, 0.074, 0.075], [0.07, 0.074, 0.075], [0.062, 0.09, 0.02], [-0.062, 0.09, 0.02]], P0.tapa, true); }
  // la nourrice qui berce, celle qui lit une histoire, celui qui se bouche les oreilles
  folk(K, f, -0.145, 0.26, -1.9, cloth(5, 2), { y: 0.026, long: true, L: [-0.02, 0.13, 0.07], R: [0.025, 0.12, 0.07], work: { s: 1, amp: 0.3, freq: 0.7 } });
  { const h = folk(K, f, 0.42, 0.4, -1.2, cloth(5, 4), { y: 0.045, sit: true, hair: 0xe8e4dc, long: true, L: [-0.03, 0.135, 0.06], R: [0.03, 0.135, 0.06] }); for (const s of [-1, 1]) facet(h, [[0, 0.13, 0.066], [s * 0.055, 0.145, 0.05], [s * 0.055, 0.175, 0.085], [0, 0.16, 0.1]], P3.lime, true); f.cyl(0.05, 0.05, 0.018, 8, 0.42, 0.018, 0.4, w2); stake(f, 0.42, 0.4, 0.02, P5.shellD, 0.012); }
  folk(K, f, 0.07, 0.14, 0.7, cloth(5, 1), { y: 0.026, L: [-0.026, 0.165, 0.004], R: [0.026, 0.165, 0.004] });
  // le papa mérou est venu en baquet à roulettes, un bouquet d'algues à la nageoire
  { const g = f.sub(0.41, -0.03, 0.75); for (const [a, b] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) g.ball(0.016, a, 0.016, b, 0x3a3844); g.wall(0.085, 0.07, 0.075, 9, 0, 0.026, 0, w2); g.wall(0.088, 0.088, 0.01, 9, 0, 0.094, 0, P5.neon, 'neon'); pool(g, 0, 0.092, 0, 0.08, 9, 0x5a7a98, 0.02);
    g.ball(0.058, 0, 0.14, 0, 0xb87a5a, false, 0.95, 1.15, 0.9); g.ball(0.036, 0, 0.125, 0.036, 0xd8a888, false, 1.2, 0.6, 0.8); for (const u of [-1, 1]) { g.ball(0.014, u * 0.028, 0.172, 0.036, 0xffffff); g.ball(0.007, u * 0.029, 0.172, 0.048, 0x2a2a34); facet(g, [[u * 0.05, 0.13, 0], [u * 0.1, 0.15, 0.03], [u * 0.055, 0.105, 0.01]], 0x9a5e42, true); }
    g.cyl(0.05, 0.05, 0.006, 8, 0, 0.196, 0, 0xe0cc9a); g.cup(0.026, 0.03, 0.024, 7, 0, 0.2, 0, 0xe0cc9a); for (let k = 0; k < 4; k++) g.tube([0.095, 0.145, 0.03], [0.09 + k * 0.012, 0.2, 0.02 + (k % 2) * 0.025], 0.005, k % 2 ? P5.algae : 0x8ab070, false, 3); }
  lamp5(up(f, 0.026), 0.1, 0.78, 0.2); lamp5(f, -0.42, -0.08, 0.26);
  if (!K.far) return;
  const q = new Lean(K.far()); q.box(0.24, 0.02, 0.88, 0, 0.006, 0.38, sh); for (const s of [-1, 1]) { q.box(0.008, 0.008, 0.86, s * 0.122, 0.018, 0.38, P5.neon, 'neon'); stake(q, s * 0.1, 0.74, 0, P5.shellD); } q.box(0.64, 0.07, 0.36, 0, 0, -0.28, P5.shellD); nacreShell(q, 0, 0.07, -0.29, 0.26, 0.17, 0.25, { c: sh, c2: w2, far: true }); q.plate(0.075, 0.115, 0.006, 0, 0.07, -0.118, P5.neon2, true);
  { const P: V3[] = [[-0.42, -0.4, 0.02], [-0.45, 0.4, 0.06], [-0.3, 0.88, 0.22], [mx, 1.0, mz]]; for (let k = 0; k < 3; k++) q.tube(P[k], P[k + 1], 0.015, sh, false, 3); } at.forEach(([x, z, a], i) => { if (!i) return; const g = up(q.sub(x, z, a), 0.03); g.cup(0.112, 0.07, 0.07, 6, 0, 0, 0, i % 3 ? w2 : sh); g.box(0.07, 0.05, 0.08, 0, 0.066, 0, [0xe89a5a, 0x8a98a8, 0xe0c060, 0xb08ab8][i]); g.add(new THREE.SphereGeometry(0.112, 4, 2, 0, PI, 0, PI / 2).rotateY(PI), 0, 0.07, 0, i % 3 ? w2 : sh); });
  q.cup(0.085, 0.07, 0.1, 6, 0.41, 0, -0.03, w2); q.box(0.09, 0.11, 0.09, 0.41, 0.09, -0.03, 0xb87a5a); post(q, -0.145, 0.26, 0x8a7ab8, 0.026); post(q, 0.42, 0.4, P5.algae, 0.03, 0.13); post(q, 0.07, 0.14, P5.weave, 0.026);
}

export const MODELS: MahinaMaquettes = { pier: { size: 1, ages: { 0: shores, 1: tale, 2: weir, 3: tin, 5: nursery } } };
