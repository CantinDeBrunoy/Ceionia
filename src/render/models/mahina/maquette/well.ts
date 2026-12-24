import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { discWater, rectWater, fallWater, splashWater, waterTint } from '../../../buildingWater';
import { P0, P1, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, cocotier, facet, fern, gourd, hen, pig, soil, soup, stone, tapaBand, torch } from '../pieces';
import { banana, dot, hibiscus, mounds, palm, stakes, taros } from '../houses/kit';
import { hammock } from '../houses/lagoons';
import { kid } from './frontForge';

/**
 * Le point d'eau des Mahina (1 × 1) façon maquette (lot 12f, 24 déc. 2026), âge 0 : la lune dans le point d'eau.
 * La pleine lune est tombée dans la source, un homme couché sur un cocotier penché la pêche à l'épuisette. Sa femme attend, ses
 * calebasses vides en rang, l'ancien lui montre le ciel, le cochon boit dedans. Une petite fille, elle, a rempli son bol : elle
 * rentre chez elle avec la lune. Un village en compte beaucoup : 3 000 triangles au plus, une seule pièce qui bouge.
 *
 * Lot 12h, âge 1, chacun son tuyau : la source est captée, chacun a tiré son bambou jusque chez lui. L'un finit droit dans la
 * bouche d'un dormeur, un autre dans celle du cochon ; au bassin de tout le monde, il ne reste qu'une goutte.
 * Âge 2, l'anguille de la citerne : la grande anguille aux yeux clairs, que l'on nourrit à la main, tient le seau. Un poisson, une
 * calebasse d'eau. Un resquilleur a voulu se servir par-derrière : il pend au bout de la queue.
 *
 * Ce fichier exporte aussi l'eau des dix modèles du lot (`pool`, `sheet`, `spout`, `foam`)
 */
const PI = Math.PI;

// ---------- L'eau du lot ----------

export const LAGOON = 0x5f8fa8;
/** Nappe ronde ; `calm` : sans écume au bord */
export function pool(f: Lean, x: number, y: number, z: number, r: number, seg = 10, c = LAGOON, calm = 0) { f.p.water(discWater(r * f.k, seg, calm), f.X(x, z), f.base + y * f.k, f.Z(x, z), c, f.ry); }
/** Nappe rectangulaire */
export function sheet(f: Lean, x: number, y: number, z: number, w: number, d: number, c = LAGOON, calm = 0) { f.p.water(rectWater(w * f.k, d * f.k, calm), f.X(x, z), f.base + y * f.k, f.Z(x, z), c, f.ry); }
/** Tache d'écume, là où l'eau tombe */
export function foam(f: Lean, x: number, y: number, z: number, r: number, c = LAGOON, seg = 7) { f.p.water(splashWater(r * f.k, seg), f.X(x, z), f.base + (y + 0.003) * f.k, f.Z(x, z), waterTint(c, 0.05), f.ry); }
/** Filet d'eau de `a` à `b`, en cloche de `rise` au-dessus du plus haut des deux. 8 triangles par tronçon */
export function spout(f: Lean, a: V3, b: V3, rise: number, r = 0.006, n = 5, seg = 4) {
  const A = new THREE.Vector3(...f.w(...a)), B = new THREE.Vector3(...f.w(...b)).sub(A), top = Math.max(0, B.y) + rise * f.k;
  const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(B.x * 0.5, top * 2 - B.y * 0.5, B.z * 0.5), B), n, r * f.k, seg);
  g.computeBoundingBox(); f.p.water(fallWater(g, g.boundingBox!.max.y + 0.01, g.boundingBox!.min.y), A.x, A.y, A.z, 0xcfe6ee);
}

// ---------- Les Premiers Rivages : la lune dans le point d'eau ----------

const MOON = 0xf8f2dc, SKIN = 0xa8744e, PX = 0, PZ = -0.03, PR = 0.2;
/** La lune à plat et ses mers, centrée en (x, y, z). `r` : son rayon */
function moon(f: Lean, x: number, y: number, z: number, r: number, seg = 14) {
  const d = (u: number, h: number, w: number, q: number, n: number, c: number) => f.add(new THREE.CircleGeometry(q, n).rotateX(-PI / 2), x + u, y + h, z + w, c, 'neon');
  d(0, 0, 0, r, seg, MOON); if (seg < 10) return;
  for (const [u, w, q] of [[-0.3, -0.28, 0.27], [0.22, 0.12, 0.2], [-0.22, 0.42, 0.15], [0.42, -0.34, 0.12]]) d(u * r, 0.0012, w * r, q * r, 6, 0xd8cfb0);
}

function source(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], sand = [0xd8c8a0, 0xcdb88c, 0xe0d2b0][v], pagne = [P0.tapa, 0xb8583a, 0xe0c898][v];
  soil(f, [[0.02, 0.04, 0.33], [-0.2, 0.24, 0.17], [0.2, 0.2, 0.16]], sand, 1201);
  // la source entre ses pierres de basalte, la lune dedans, les dalles plates où l'on s'agenouille
  pool(f, PX, 0.014, PZ, PR + 0.02, 11, 0x37607c, 0.03); moon(f, PX - 0.045, 0.0165, PZ + 0.015, 0.095);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2 + 0.2, r = PR + 0.035 + H(k, 31) * 0.02; if (Math.sin(a) > 0.86) continue; stone(f, PX + Math.cos(a) * r, 0, PZ + Math.sin(a) * r, 0.037 + H(k, 33) * 0.017, k % 4 === 1 ? 0x5a6a40 : k % 3 ? P0.basalt : P0.basaltL, k + 40, 0.85); }
  for (const [x, z, r] of [[-0.05, 0.215, 0.05], [0.05, 0.225, 0.045], [0.0, 0.3, 0.05]]) f.cyl(r, r * 1.1, 0.014, 6, x, 0, z, P0.basaltL);
  // la conduite de bambou qui descend de la colline sur ses fourches, et son filet d'eau
  const P: V3[] = [[0.1, 0.125, -0.19], [0.21, 0.19, -0.28], [0.32, 0.26, -0.36], [0.4, 0.31, -0.43]];
  f.tube(P[0], P[2], 0.0125, P0.bamboo, false, 6); f.tube([0.3, 0.262, -0.345], P[3], 0.0145, dark(P0.bamboo, 0.88), false, 6);
  for (const [x, y, z] of P.slice(1)) for (const s of [-1, 1]) f.tube([x + s * 0.035, 0, z + 0.01], [x - s * 0.014, y + 0.016, z], 0.0055, P0.postD, false, 4);
  spout(f, P[0], [0.07, 0.014, -0.155], 0.004, 0.0075, 5); foam(f, 0.07, 0.014, -0.155, 0.045, 0x37607c);
  // le cocotier penché, l'homme couché dessus, un bras autour du tronc
  const bx = -0.42, bz = -0.2, L = 0.62, h = 0.6, ry = -0.27, T = 0.61, g = f.sub(bx, bz, ry), a = Math.atan2(h, 2 * L * T), on = (t: number): V3 => [L * t * t, h * t, 0];
  cocotier(f, bx, bz, h, 1203, { lean: L, ry, leaf, crown: 0.21 }); for (const [x, z] of [[-0.04, 0.03], [0.03, -0.045], [-0.02, -0.03]]) stone(f, bx + x, 0, bz + z, 0.026, P0.basalt, 60 + x * 90);
  const m = on(T); let hand: V3 = [0, 0, 0];
  tilted(g, m[0], m[1], 0, 0, a, (q) => {
    const y = 0.02; q.box(0.076, 0.036, 0.054, 0, y, 0, SKIN); q.box(0.044, 0.04, 0.06, -0.052, y - 0.002, 0, pagne);
    q.box(0.034, 0.033, 0.034, 0.06, y + 0.008, 0.012, SKIN); q.box(0.026, 0.037, 0.037, 0.05, y + 0.011, 0.012, 0x2a221e); q.box(0.018, 0.02, 0.02, 0.046, y + 0.044, 0.012, 0x2a221e);
    for (const s of [-1, 1]) { q.tube([-0.066, y + 0.014, s * 0.022], [-0.115, y - 0.03, s * 0.036], 0.0115, SKIN, false, 4); q.tube([-0.115, y - 0.03, s * 0.036], [-0.165, y - 0.016 + s * 0.02, s * 0.03], 0.0095, SKIN, false, 4); }
    q.tube([0.03, y + 0.02, -0.03], [0.07, y - 0.03, -0.026], 0.0095, SKIN, false, 4); q.tube([0.03, y + 0.02, 0.03], [0.05, y - 0.055, 0.075], 0.0095, SKIN, false, 4); q.box(0.018, 0.018, 0.018, 0.05, y - 0.068, 0.077, SKIN);
  });
  { const c = Math.cos(a), s = Math.sin(a), u = 0.05, w = -0.038; hand = g.w(m[0] + u * c - w * s, m[1] + u * s + w * c, 0.077); }
  // l'épuisette : sa perche, son cercle au ras de l'eau, juste à côté de la lune (la seule pièce qui bouge)
  { const S = f.on(K.sway(hand, [0.4, 0, 1], 0.07, 0.9), hand), H0: V3 = [f.x0 + hand[0], hand[1] - f.base, hand[2]], e: V3 = [0.045, 0.036, 0.03], t0: V3 = [H0[0] * 1.35 - e[0] * 0.35, H0[1] * 1.3 - e[1] * 0.3, H0[2] * 1.35 - e[2] * 0.35];
    S.tube(t0, e, 0.0055, P0.bamboo, false, 5); S.add(new THREE.TorusGeometry(0.052, 0.005, 3, 10).rotateX(PI / 2), e[0] + 0.03, e[1] - 0.006, e[2] + 0.035, P0.postD);
    S.add(new THREE.CylinderGeometry(0.05, 0.014, 0.05, 7, 1, true).scale(-1, 1, 1), e[0] + 0.03, e[1] - 0.03, e[2] + 0.035, P0.sennit); S.add(new THREE.CylinderGeometry(0.051, 0.015, 0.05, 7, 1, true), e[0] + 0.03, e[1] - 0.03, e[2] + 0.035, dark(P0.sennit, 0.85)); }
  // sa femme, les poings sur les hanches, et ses calebasses vides qui font la queue (une poule s'est mise dans le rang)
  folk(K, f, -0.25, 0.185, 1.0, cloth(0, v + 1), { long: true, L: [-0.05, 0.088, 0.018], R: [0.05, 0.088, 0.018] });
  f.box(0.3, 0.005, 0.09, -0.27, 0, 0.29, P1.mat, false, 0, -0.35); for (let k = 0; k < 4; k++) gourd(f, -0.37 + k * 0.06 + (k > 2 ? 0.05 : 0), 0.005, 0.255 + k * 0.022 + (k > 2 ? 0.02 : 0), [1.15, 1, 0.9, 1.05][k], [0xb0783a, 0x9a6a30, 0xc08a48, 0x8a5a2a][k]);
  hen(f, -0.187, 0.325, -0.35, [0xa8603a, 0xe8dcc8, 0x4a3a30][v]);
  // l'ancien, qui montre la vraie lune ; le cochon qui boit l'autre
  { const e = folk(K, f, 0.32, 0.1, -1.9, 0x7a3f22, { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.035], L: [-0.05, 0.1, 0.045], R: [0.062, 0.225, 0.028] }); e.tube([-0.052, 0, 0.052], [-0.05, 0.15, 0.044], 0.005, P0.postD, false, 4); e.box(0.007, 0.022, 0.007, 0.064, 0.232, 0.03, SKIN); }
  pig(f, -0.262, 0.0, 0.0, 0.1);
  // la petite qui rentre avec la lune dans son bol, et le petit frère qui n'en revient pas
  { const g2 = kid(K, f, 0.13, 0.345, 0.5, cloth(0, 2 + v), { long: true, step: 0.035, L: [-0.034, 0.12, 0.058], R: [0.034, 0.12, 0.058] }); g2.cup(0.042, 0.02, 0.028, 8, 0, 0.12, 0.066, 0x5a3a22); g2.add(new THREE.CircleGeometry(0.036, 8).rotateX(-PI / 2), 0, 0.1485, 0.066, 0x37607c); g2.add(new THREE.CircleGeometry(0.024, 8).rotateX(-PI / 2), 0, 0.1505, 0.066, MOON, 'neon'); }
  kid(K, f, 0.26, 0.3, -0.95, cloth(0, 3 + v), { L: [-0.055, 0.17, 0.03], R: [0.055, 0.17, 0.03] });
  // la lisière : les fougères, les tiges à eau, la torche, le panier de noix
  fern(f, -0.13, -0.32, 0.1, 71, leaf); fern(f, 0.3, -0.2, 0.09, 73, leaf); fern(f, 0.4, 0.02, 0.07, 75, dark(leaf, 0.9)); torch(f, -0.43, 0, 0.16, 0.24); basket(f, 0.4, 0, 0.26, 0.03, 0x6a4a2a);
  for (let k = 0; k < 3; k++) f.tube([-0.03 + k * 0.03, 0, -0.37 + (k % 2) * 0.012], [0.0 + k * 0.022, 0.2 + k * 0.02, -0.33], 0.0105, k % 2 ? P0.bamboo : dark(P0.bamboo, 0.85), false, 5);
  // la seconde passe : les épuisettes déjà crevées, la grenouille qui se croit au clair de lune, la rigole du trop-plein et ses taros, les gouttes derrière la petite
  for (const [x, z, r, q] of [[-0.34, 0.4, 0.7, 0.8], [-0.29, 0.43, -0.3, 1]]) { const n = f.sub(x, z, r); n.tube([-0.12, 0.006, 0], [0.04, 0.012, 0], 0.005, dark(P0.bamboo, q), false, 4); n.add(new THREE.TorusGeometry(0.036, 0.0045, 3, 8, 5.2).rotateX(-PI / 2), 0.076, 0.012, 0, P0.postD); }
  { const g = f.sub(PX + 0.232, PZ + 0.1, -2.0); g.ball(0.02, 0, 0.066, 0, 0x7a9a3a, false, 0.9, 0.75, 1.2); for (const s of [-1, 1]) { g.ball(0.0075, s * 0.01, 0.082, 0.012, 0xf4ecc8); g.box(0.012, 0.01, 0.026, s * 0.02, 0.05, -0.004, 0x63822e); } }
  for (const [x, z, h, r] of [[0.19, 0.17, 0.085, 0.5], [0.225, 0.2, 0.07, 2.2], [0.175, 0.21, 0.06, 4.0]]) { const X = x + Math.sin(r) * 0.03, Z = z + Math.cos(r) * 0.03, c = Math.cos(r), n = Math.sin(r); f.tube([x, 0, z], [X, h, Z], 0.003, 0x8a5a4a, false, 3); facet(f, [[X - n * 0.02, h + 0.006, Z - c * 0.02], [X + c * 0.028, h + 0.004, Z - n * 0.028], [X + n * 0.055, h - 0.022, Z + c * 0.055], [X - c * 0.028, h + 0.004, Z + n * 0.028]], dark(leaf, 0.95), true); }
  for (const [x, z, q] of [[0.02, 0.36, 0.011], [0.055, 0.375, 0.009], [0.085, 0.36, 0.007]]) f.add(new THREE.CircleGeometry(q, 5).rotateX(-PI / 2), x, 0.007, z, dark(sand, 0.72));
  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0.02, 0.06, 0.34]], sand, 1201); Q.wall(PR + 0.03, PR + 0.07, 0.028, 8, PX, 0, PZ, P0.basalt); Q.add(new THREE.CircleGeometry(PR + 0.03, 8).rotateX(-PI / 2), PX, 0.028, PZ, 0x37607c); moon(Q, PX - 0.045, 0.031, PZ + 0.015, 0.105, 8);
  cocotier(Q, bx, bz, h, 1203, { lean: L, ry, leaf, crown: 0.21, far: true }); { const q = Q.sub(bx, bz, ry); q.box(0.17, 0.04, 0.055, L * 0.44 - 0.02, h * 0.44 + 0.03, 0, SKIN, false, Math.atan2(h, L)); }
  Q.tube(P[0], P[3], 0.013, P0.bamboo, false, 3); Q.tube(P[3], [0.4, 0, -0.43], 0.008, P0.postD, false, 3);
  for (const [x, z, y, c] of [[-0.25, 0.185, 0.18, cloth(0, v + 1)], [0.32, 0.1, 0.18, 0x7a3f22], [0.13, 0.345, 0.13, cloth(0, 2 + v)], [0.26, 0.3, 0.13, cloth(0, 3 + v)]]) Q.shell('b', 0.05, y, 0.04, x, 0, z, c); Q.shell('b', 0.11, 0.05, 0.045, -0.262, 0, 0, 0x4a3c36); Q.shell('b', 0.26, 0.04, 0.05, -0.27, 0, 0.29, 0xa8743a, false, 0, -0.35);
}

// ---------- Le Temps des Marae : chacun son tuyau ----------

/** Conduite de bambou le long des points : un tronçon par segment, ses nœuds plus sombres. 12 par tronçon et par nœud */
function bamboo(f: Lean, P: V3[], r = 0.0125) { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; f.tube(a, b, r - i * 0.0008, i % 2 ? dark(P0.bamboo, 0.9) : P0.bamboo, false, 6); for (const t of i ? [0, 0.55] : [0.5]) f.tube(at(t), at(t + 0.05), r * 1.22, dark(P0.bamboo, 0.7), false, 6); } }
/** Deux perches croisées sous une conduite. 16 triangles */
function fork(f: Lean, x: number, y: number, z: number, ry: number) { const g = f.sub(x, z, ry); for (const e of [-1, 1]) g.tube([e * 0.04, 0, 0], [-e * 0.015, y + 0.012, 0], 0.0055, P0.postD, false, 4); }

function pipes(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), s = v % 2 ? -1 : 1, leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], sand = [0xd8c8a0, 0xcdb88c, 0xe0d2b0][v], T = 0.36;
  soil(f, [[0.02 * s, 0.08, 0.34], [-0.26 * s, 0.16, 0.16], [0.28 * s, 0.18, 0.16]], sand, 1301);
  // le mur de basalte et la source qui sort du rocher dans son bac ; la frise, le poteau gardien
  f.shell('bt', 0.5, T - 0.05, 0.15, 0, 0, -0.38, P0.basalt); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) f.shell('bd', 0.082, 0.075, 0.008, -0.196 + i * 0.098 + (j % 2 ? 0.02 : -0.01), 0.01 + j * 0.1, -0.303, dark(P0.basaltL, 0.8 + H(i * 3 + j, 1303) * 0.4)); { const g = f.sub(0, -0.455, PI); for (let i = 0; i < 12; i++) g.plate(0.105, 0.08, 0.008, -0.18 + (i % 4) * 0.12 + (i > 3 && i < 8 ? 0.02 : -0.01), 0.012 + Math.floor(i / 4) * 0.1, 0, dark(P0.basaltL, 0.75 + H(i, 1307) * 0.4)); } f.shell('b', 0.53, 0.02, 0.18, 0, T - 0.05, -0.38, P0.basaltL);
  f.shell('b', 0.4, 0.055, 0.125, 0, T - 0.03, -0.375, P0.post); f.shell('bt', 0.41, 0.014, 0.135, 0, T + 0.006, -0.375, P1.carvedD); sheet(f, 0, T + 0.026, -0.375, 0.37, 0.095); for (const [x, y, z, r] of [[-0.06, 0.4, -0.435, 0.055], [0.05, 0.4, -0.435, 0.058], [0.0, 0.46, -0.44, 0.052]]) stone(f, x, y - 0.03, z, r, r > 0.06 ? P0.basalt : P0.basaltL, 1305 + x * 90, 0.95); spout(f, [0.0, 0.46, -0.42], [0.0, T + 0.027, -0.375], 0.012, 0.011, 5); foam(f, 0, T + 0.027, -0.375, 0.04); tapaBand(f, 0, T - 0.024, -0.3115, 0.36, 0.034); carvedPost(f, s * 0.29, 0, -0.33, 0.4, 0.02);
  // le bassin de tout le monde, à sec ; elle a retourné sa calebasse, il en tombe une goutte
  { const x = -s * 0.03, z = -0.09; for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; stone(f, x + Math.cos(a) * 0.1, 0, z + Math.sin(a) * 0.085, 0.03, k % 3 ? P0.basaltL : P0.basalt, 1310 + k, 0.8); } f.add(new THREE.CircleGeometry(0.092, 9).rotateX(-PI / 2), x, 0.009, z, 0xb89a70); for (const [a, l] of [[0.4, 0.07], [2.2, 0.06], [4.1, 0.075], [5.4, 0.05]]) f.shell('rlbdf', l, 0.001, 0.005, x + Math.cos(a) * 0.035, 0.0105, z + Math.sin(a) * 0.035, 0x7a6040, false, 0, -a);
    const q = folk(K, f, x, z - 0.115, 0, cloth(1, v + 1), { long: true, L: [-0.03, 0.135, 0.06], R: [0.03, 0.135, 0.06] }); q.ball(0.024, 0, 0.142, 0.075, 0xb0783a); q.wall(0.012, 0.007, 0.022, 5, 0, 0.1, 0.075, 0x8a5a2a); q.add(new THREE.OctahedronGeometry(0.008).scale(0.8, 1.5, 0.8), 0, 0.06, 0.075, 0x9ac4e0, true); gourd(f, x - s * 0.15, 0, z + 0.03, 1.1, 0x9a6a30); gourd(f, x - s * 0.13, 0, z + 0.09, 0.9, 0xc08a48); }
  // 1, le dormeur : le tuyau finit droit dans sa bouche (le hamac est la seule pièce qui bouge)
  { const X = -s * 0.36, Z = 0.12, Y = 0.23, pv = f.w(X, Y, Z), G = f.on(K.sway(pv, [0, 0, 1], 0.07, 0.8), pv); hammock(G.sub(X, Z, PI / 2), [-0.24, Y, 0], [0.24, Y, 0], 0.09, [0xb8583a, 0xd8b058, 0x7a9a5a][v], cloth(1, v + 2), 1.15); carvedPost(f, X, 0, Z + 0.25, 0.27, 0.016, { face: false }); palm(f, X, Z - 0.26, 0.72, 1321, { leaf, crown: 0.18 }); bamboo(f, [[-s * 0.16, T - 0.01, -0.31], [-s * 0.27, T - 0.03, -0.1], [X + s * 0.012, 0.285, 0.18]]); fork(f, -s * 0.26, T - 0.045, -0.11, s * 0.6); spout(f, [X + s * 0.012, 0.285, 0.18], [X, 0.18, 0.226], 0.002, 0.006, 4); }
  // 2, la douche : une demi-noix percée, la mousse dans les cheveux
  { const X = s * 0.25, Z = 0.11; bamboo(f, [[s * 0.16, T - 0.01, -0.31], [s * 0.24, T, -0.1], [X, T - 0.02, Z - 0.02]]); fork(f, s * 0.232, T - 0.02, -0.115, -s * 0.3); f.cup(0.036, 0.018, 0.022, 7, X, T - 0.055, Z, 0x5a3a22); for (const [a, b] of [[-0.02, 0.012], [0.02, 0.012], [0, -0.02], [0.004, 0.03]]) spout(f, [X + a * 0.8, T - 0.05, Z + b * 0.8], [X + a * 2, 0.02 + (b > 0.02 ? 0 : 0.14), Z + b * 1.6], 0.001, 0.0035, 2, 3); foam(f, X, 0.008, Z, 0.085, LAGOON, 9); f.cyl(0.07, 0.08, 0.008, 8, X, 0, Z, P0.basaltL);
    const q = folk(K, f, X, Z, s * 0.35, SKIN, { L: [-0.034, 0.185, 0.012], R: [0.034, 0.185, 0.012], legs: SKIN, skirt: undefined, y: 0.008 }); q.shell('b', 0.06, 0.05, 0.04, 0, 0.045, 0, cloth(1, v + 3)); for (const [a, b, c, r] of [[0, 0.198, 0, 0.022], [-0.016, 0.19, 0.012, 0.014], [0.018, 0.192, 0.008, 0.013]]) q.ball(r, a, b, c, 0xf8f4ec); }
  // 3, le cochon, la gueule ouverte ; 4, le bain de pieds de la grand-mère
  { const X = s * 0.1, Z = 0.36; bamboo(f, [[s * 0.07, T - 0.01, -0.31], [s * 0.1, 0.27, -0.03], [X, 0.15, 0.2]]); fork(f, s * 0.1, 0.255, -0.035, 0); fork(f, X, 0.15, 0.17, 0.1); pig(f, X, 0, Z, PI / 2 + 0.1, [0x4a3c36, 0xc88a78, 0x6a4a3a][v], 1.35); f.shell('b', 0.02, 0.008, 0.02, X - 0.011, 0.028, Z - 0.115, 0xa85a50); spout(f, [X, 0.148, 0.2], [X - 0.008, 0.045, Z - 0.112], 0.003, 0.0065, 4); foam(f, X - 0.005, 0.006, Z - 0.125, 0.035); }
  { const X = -s * 0.15, Z = 0.21; bamboo(f, [[-s * 0.08, T - 0.01, -0.31], [-s * 0.16, 0.27, -0.06], [X, 0.17, 0.14]]); fork(f, -s * 0.16, 0.255, -0.065, 0); f.cup(0.052, 0.04, 0.036, 9, X, 0, Z, 0x8a5a34); pool(f, X, 0.03, Z, 0.047, 8, LAGOON, 0.03); spout(f, [X, 0.168, 0.14], [X + s * 0.012, 0.032, Z - 0.02], 0.003, 0.0055, 4); const q = folk(K, f, X - s * 0.055, Z + 0.075, PI - s * 0.95, cloth(1, v), { sit: true, y: 0.055, hair: 0xe8e4dc, skirt: cloth(1, v), L: [-0.05, 0.075, 0.03], R: [0.045, 0.13, 0.05] }); f.cyl(0.036, 0.042, 0.055, 7, X - s * 0.06, 0, Z + 0.08, 0x8a7458); q.add(new THREE.CircleGeometry(0.03, 7), 0.05, 0.155, 0.052, P0.thatchL); q.add(new THREE.CircleGeometry(0.03, 7).rotateY(PI), 0.05, 0.155, 0.051, P0.thatch); }
  // 5, les taros ; 6, le petit a branché son bassin sur la douche, sa pirogue flotte
  { const P: V3[] = [[s * 0.2, T - 0.01, -0.36], [s * 0.34, 0.26, -0.3], [s * 0.4, 0.13, -0.2]]; bamboo(f, P); spout(f, P[2], [s * 0.41, 0.02, -0.16], 0.002, 0.0055, 3); taros(f, s * 0.38, -0.1, 0.17, 0.17, 6, 1331, true); }
  { const X = s * 0.36, Z = 0.33; bamboo(f, [[s * 0.25, T - 0.03, 0.04], [s * 0.39, 0.22, 0.12], [s * 0.385, 0.11, 0.24]], 0.0095); fork(f, s * 0.385, 0.21, 0.125, 0.5); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2; stone(f, X + Math.cos(a) * 0.075, 0, Z + Math.sin(a) * 0.065, 0.02, k % 2 ? P1.coral : P0.basaltL, 1340 + k, 0.7); } pool(f, X, 0.012, Z, 0.066, 8); spout(f, [s * 0.385, 0.108, 0.24], [X, 0.013, Z - 0.03], 0.003, 0.005, 3); canoeHull(f, X, 0.01, Z + 0.008, 0.075, 0.012, 0.012, 0xb8583a, { ry: 0.5, far: true }); f.shell('rlbt', 0.024, 0.034, 0.001, X, 0.02, Z + 0.008, P0.tapa, false, 0, 0.5); f.shell('rlbf', 0.024, 0.034, 0.001, X, 0.02, Z + 0.007, P0.tapa, false, 0, 0.5); kid(K, f, X - s * 0.115, Z + 0.035, s * PI / 2, cloth(1, v + 4), { L: [-0.045, 0.15, 0.04], R: [0.045, 0.15, 0.04] }); }
  fern(f, -s * 0.31, -0.42, 0.075, 1351, leaf); fern(f, s * 0.2, 0.43, 0.05, 1353, leaf); banana(f, s * 0.37, -0.37, 0.18, 1355); torch(f, -s * 0.23, 0, -0.27, 0.42); hen(f, -s * 0.06, 0.42, s * 1.2, 0xe8dcc8);
  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0, 0.08, 0.36]], sand, 1301); Q.shell('b', 0.52, T - 0.03, 0.17, 0, 0, -0.38, P0.basalt); Q.shell('b', 0.41, 0.055, 0.135, 0, T - 0.03, -0.375, P0.post); Q.shell('rlbdf', 0.37, 0.001, 0.095, 0, T + 0.027, -0.375, LAGOON); Q.shell('b', 0.17, 0.12, 0.08, 0, T, -0.45, P0.basaltL);
  for (const [a, b] of [[[-s * 0.16, T - 0.01, -0.31], [-s * 0.35, 0.285, 0.18]], [[s * 0.16, T - 0.01, -0.31], [s * 0.25, T - 0.02, 0.09]], [[s * 0.07, T - 0.01, -0.31], [s * 0.1, 0.15, 0.2]], [[-s * 0.08, T - 0.01, -0.31], [-s * 0.15, 0.17, 0.14]], [[s * 0.2, T - 0.01, -0.36], [s * 0.4, 0.13, -0.2]]] as [V3, V3][]) Q.tube(a, b, 0.0135, P0.bamboo, false, 3);
  palm(Q, -s * 0.36, -0.14, 0.72, 1321, { leaf, crown: 0.18, far: true }); Q.shell('tb', 0.03, 0.27, 0.03, -s * 0.36, 0, 0.37, P1.carved); Q.shell('b', 0.17, 0.06, 0.17, s * 0.38, 0, -0.1, 0x5f9a48); Q.shell('b', 0.055, 0.06, 0.13, s * 0.1, 0.01, 0.36, [0x4a3c36, 0xc88a78, 0x6a4a3a][v]);
  dot(Q, -s * 0.03, 0, -0.205, 0.18, cloth(1, v + 1)); dot(Q, s * 0.25, 0, 0.11, 0.18, SKIN); Q.shell('b', 0.05, 0.03, 0.05, s * 0.25, 0.17, 0.11, 0xf8f4ec); dot(Q, -s * 0.205, 0, 0.285, 0.16, cloth(1, v)); dot(Q, s * 0.245, 0, 0.365, 0.13, cloth(1, v + 4)); Q.shell('rlbdf', 0.12, 0.001, 0.11, s * 0.36, 0.012, 0.33, LAGOON);
}

// ---------- Les Grands Voyages : l'anguille de la citerne ----------

const EEL = 0x46545a, BELLY = 0xcbb98e, FIN = 0x6a7a68;
/** Une anguille le long des points : le dos, le ventre clair tourné vers l'avant, la nageoire. Rend de quoi y poser une pièce : le point, l'avancée, le côté, le dos */
function eel(f: Lean, pts: V3[], r: (t: number) => number, n: number, seg: number, far = false) {
  const V = (a: V3) => new THREE.Vector3(...a), cv = new THREE.CatmullRomCurve3(pts.map(V)), Fr = cv.computeFrenetFrames(n, false), down = (t: number) => { const u = Math.min(1, Math.max(0, (t - 0.55) / 0.3)); return new THREE.Vector3(0, -0.6 - 0.4 * u, 0.8 - 0.75 * u).normalize(); }, A: number[] = [], B: number[] = [], C: number[] = [], S: number[] = [];
  const dir = (i: number, k: number) => { const a = (k / seg) * PI * 2; return Fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(Fr.binormals[i], Math.sin(a)); }, P = (i: number, k: number) => cv.getPointAt(i / n).addScaledVector(dir(i, k), r(i / n));
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1), m = dir(i, k + 0.5), up1 = b.clone().sub(a).cross(d.clone().sub(a)).dot(m) > 0, q = m.dot(down(i / n)) > 0.5 && !far ? B : (i + k) % 5 === 0 ? S : A, put = (...w: THREE.Vector3[]) => { for (const x of w) q.push(x.x, x.y, x.z); }; if (up1) { put(a, b, c); put(a, c, d); } else { put(a, c, b); put(a, d, c); } }
  const back = (t: number) => { const T = cv.getTangentAt(t), D = down(t); return D.clone().multiplyScalar(-1).addScaledVector(T, D.dot(T)).normalize(); };
  if (!far) for (let i = 1; i < n - 3; i++) { const e = (j: number, h: number) => cv.getPointAt(j / n).addScaledVector(back(j / n), r(j / n) * h), a = e(i, 0.9), b = e(i + 1, 0.9), c = e(i + 1, i % 2 ? 1.5 : 1.35), d = e(i, i % 2 ? 1.35 : 1.5); for (const w of [a, b, c, a, c, d, a, c, b, a, d, c]) C.push(w.x, w.y, w.z); }
  soup(f, A, 0, 0, 0, EEL); soup(f, S, 0, 0, 0, dark(EEL, 0.8)); soup(f, B, 0, 0, 0, BELLY); soup(f, C, 0, 0, 0, FIN);
  return (t: number, side: number, up1: number, on = 0): V3 => { const T = cv.getTangentAt(t), b = back(t), q = cv.getPointAt(t).addScaledVector(new THREE.Vector3().crossVectors(T, b), side * r(t)).addScaledVector(b, up1 * r(t)).addScaledVector(T, on); return [q.x, q.y, q.z]; };
}
/** Un poisson, le nez vers +x local. 14 triangles */
const fish = (f: Lean, x: number, y: number, z: number, ry: number, l: number, c: number, rz = 0) => { const g = f.sub(x, z, ry); g.add(new THREE.OctahedronGeometry(l * 0.42).scale(1, 0.52, 0.26), 0, y, 0, c, false, rz); g.add(new THREE.ConeGeometry(l * 0.2, l * 0.26, 3).rotateZ(-PI / 2).scale(1, 1, 0.3), -Math.cos(rz) * l * 0.44, y - Math.sin(rz) * l * 0.44, 0, dark(c, 0.8), false, rz); };

function cistern(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), s = v % 2 ? -1 : 1, leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], Z = -0.12, R = 0.2, T = 0.035, W = T + 0.15;
  soil(f, [[0, 0.1, 0.34], [-s * 0.24, 0.24, 0.17], [s * 0.24, 0.24, 0.17]], [0xcdb88c, 0xc4ae84, 0xd8c8a0][v], 1401);
  // la terrasse, la citerne en pierres sèches, sa margelle ; la palissade du pā et ses deux gardiens
  f.shell('b', 0.8, T, 0.62, 0, 0, -0.13, P0.basalt); f.shell('rlbdf', 0.78, 0.001, 0.6, 0, T, -0.13, 0x9a8a6a); f.shell('b', 0.2, T * 0.5, 0.07, -s * 0.05, 0, 0.2, P0.basaltL); f.wall(R, R + 0.012, 0.15, 12, 0, T, Z, dark(P0.basalt, 0.8)); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { const a = ((i + (j % 2) / 2) / 12) * PI * 2; f.sub(Math.sin(a) * (R + 0.004), Z + Math.cos(a) * (R + 0.004), a).plate(0.09, 0.041, 0.014, 0, T + 0.003 + j * 0.049, 0, dark(P0.basaltL, 0.72 + H(i + j * 12, 1403) * 0.5)); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * PI * 2; f.sub(Math.sin(a) * (R - 0.004), Z + Math.cos(a) * (R - 0.004), a).shell('b', 0.1, 0.02, 0.052, 0, W - 0.002, 0, i % 3 ? P0.basaltL : dark(P0.basaltL, 1.15)); } pool(f, 0, W - 0.01, Z, R - 0.024, 12, 0x37607c);
  stakes(f, [-0.42, -0.46], [0.42, -0.46], 13, 0.24, 1405, P1.carvedD); for (const e of [-1, 1]) { stakes(f, [e * 0.46, -0.4], [e * 0.46, -0.16], 4, 0.21, 1407 + e, P1.carvedD); carvedPost(f, e * 0.46, 0, -0.46, 0.42, 0.02); }
  // l'anguille : elle sort de l'eau, passe par-dessus la margelle, le seau dans la gueule ; ses yeux clairs, son collier de fleurs
  const neck: V3[] = [[s * 0.03, W - 0.08, Z - 0.03], [-s * 0.08, W + 0.06, Z - 0.06], [-s * 0.14, 0.4, Z - 0.03], [-s * 0.08, 0.6, Z + 0.06], [s * 0.05, 0.665, Z + 0.16], [s * 0.14, 0.62, Z + 0.26], [s * 0.17, 0.545, Z + 0.33], [s * 0.135, 0.485, Z + 0.43]], rad = (t: number) => (t < 0.84 ? 0.058 - 0.01 * t : t < 0.92 ? 0.05 + (t - 0.84) * 0.17 : 0.0636 - Math.pow((t - 0.92) / 0.08, 1.7) * 0.043), at = eel(f, neck, rad, 20, 8);
  for (const e of [-1, 1]) { const a = at(0.92, e * 0.68, 0.62), b = at(0.92, e * 0.84, 0.8, 0.008); f.ball(0.0205, ...a, 0xb4cdf0, 'neon'); f.ball(0.0105, ...b, 0x1a1c22); } for (let k = 0; k < 11; k++) { const a = (k / 11) * PI * 2; f.add(new THREE.OctahedronGeometry(0.0165), ...at(0.8 + Math.sin(a) * 0.006, Math.cos(a) * 1.18, Math.sin(a) * 1.18), [0xf4f0e8, 0xd8484a, 0xf4f0e8, 0xf0b83a][k % 4]); }
  const mouth = at(0.985, 0, -0.35), bx = mouth[0], by = mouth[1] - 0.115, bz = mouth[2]; for (const e of [-1, 1]) { f.tube(at(0.975, e * 0.95, -0.2), [bx + e * 0.03, by + 0.035, bz], 0.0035, P0.sennit, false, 3); } f.tube(at(0.975, -0.95, -0.2), at(0.975, 0.95, -0.2), 0.0045, P0.sennit, false, 3); f.cup(0.034, 0.026, 0.045, 8, bx, by - 0.01, bz, P1.carved); f.wall(0.0352, 0.0345, 0.007, 8, bx, by + 0.018, bz, P0.sennit); pool(f, bx, by + 0.03, bz, 0.03, 8, 0x37607c, 0.03);
  // la queue : elle n'aime pas qu'on se serve par-derrière. Le resquilleur pend par la cheville (la seule pièce qui bouge)
  const tail: V3[] = [[-s * 0.02, W - 0.08, Z + 0.04], [s * 0.09, W + 0.05, Z - 0.02], [s * 0.18, 0.4, Z - 0.09], [s * 0.29, 0.56, Z - 0.1], [s * 0.39, 0.54, Z - 0.05], [s * 0.405, 0.46, Z - 0.0], [s * 0.36, 0.435, Z + 0.02], [s * 0.335, 0.47, Z - 0.01]]; eel(f, tail, (t) => 0.05 - 0.039 * t, 16, 7);
  { const X = s * 0.365, Y = 0.44, ZZ = Z + 0.012, pv = f.w(X, Y, ZZ), G = f.on(K.sway(pv, [0, 0, 1], 0.17, 1.1), pv); tilted(G, X, Y + 0.012, ZZ, s * 0.25, PI, (g) => { const q = folk(K, g, 0, 0, 0, cloth(2, v + 1), { L: [-0.055, 0.2, 0.02], R: [0.05, 0.205, -0.01], step: 0.001 }); q.tube([0.0, 0.07, 0.0], [0.045, 0.045, 0.03], 0.012, cloth(2, v + 1), false, 4); }); gourd(f, s * 0.33, T, Z + 0.09, 1.2, 0xb0783a); f.add(new THREE.CircleGeometry(0.045, 7).rotateX(-PI / 2), s * 0.3, T + 0.002, Z + 0.13, 0x6a6a58); }
  // la file : un poisson contre une calebasse d'eau. Elle est servie, le vieux n'a qu'une sardine, le petit porte plus gros que lui
  { const X = bx - s * 0.115, ZQ = bz + 0.035; folk(K, f, X, ZQ, s * PI / 2, cloth(2, v), { long: true, skirt: cloth(2, v), L: [-0.026, 0.13, 0.062], R: [0.026, 0.13, 0.062] }); const gx = X + s * 0.066; gourd(f, gx, 0.115, ZQ, 1.15, 0xc08a48); spout(f, [bx - s * 0.03, by + 0.03, bz + 0.004], [gx, 0.17, ZQ], 0.004, 0.0065, 4); }
  { const q = folk(K, f, -s * 0.16, 0.345, s * 1.2, cloth(2, v + 2), { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.03], L: [-0.045, 0.085, 0.01], R: [0.03, 0.14, 0.06] }); fish(q, 0.03, 0.128, 0.064, 0, 0.032, 0xb8c0c4, -1.4); gourd(f, -s * 0.155, 0, 0.42, 1, 0x9a6a30); } { const q = kid(K, f, -s * 0.32, 0.35, s * 1.35, cloth(2, v + 3), { L: [-0.05, 0.168, 0.0], R: [0.05, 0.168, 0.0] }); fish(q, 0, 0.215, 0, 0, 0.24, 0xc87a5a); }
  { const x = bx + s * 0.12, z = 0.33; basket(f, x, 0, z, 0.05, 0x8a9aa0); fish(f, x - 0.012, 0.062, z, 0.5, 0.085, 0x9ab0b8, 0.5); fish(f, x + 0.016, 0.066, z + 0.01, 2.2, 0.08, 0xc88a6a, 0.7); fish(f, x, 0.06, z - 0.02, -1.0, 0.075, 0xd8b058, 0.4); } kid(K, f, -s * 0.13, Z + 0.17, s * 0.5, cloth(2, v + 4), { long: true, sit: true, y: (W + 0.018) / 0.74, L: [-0.05, 0.36, 0.03], R: [0.05, 0.36, 0.03] });
  // les abords : les calebasses vides en rang, les patates douces, la fougère, la torche
  for (let k = 0; k < 4; k++) gourd(f, -s * (0.25 + k * 0.045), T, 0.13, [1.1, 0.9, 1.0, 0.85][k], [0xb0783a, 0x9a6a30, 0xc08a48, 0x8a5a2a][k]); mounds(f, -s * 0.385, -0.02, 2, 3, 1411); hibiscus(f, s * 0.42, 0.22, 0.04, [0xd8484a, 0xf4f0e8, 0xf0b83a][v]); fern(f, s * 0.37, 0.4, 0.06, 1413, leaf); hen(f, s * 0.02, 0.44, -s * 1.3, 0xa8603a); torch(f, -s * 0.36, T, -0.33, 0.32); torch(f, s * 0.24, 0, 0.42, 0.24);
  // (de loin, le resquilleur et le dormeur sont ceux de près : la pièce qui se balance reste dessinée)
  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0, 0.1, 0.36]], [0xcdb88c, 0xc4ae84, 0xd8c8a0][v], 1401); Q.shell('b', 0.8, T, 0.62, 0, 0, -0.13, 0x9a8a6a); Q.wall(R + 0.012, R + 0.012, 0.165, 7, 0, T, Z, P0.basaltL); Q.add(new THREE.CircleGeometry(R + 0.012, 7).rotateX(-PI / 2), 0, W + 0.015, Z, 0x37607c); Q.shell('b', 0.86, 0.23, 0.02, 0, 0, -0.46, P1.carvedD); for (const e of [-1, 1]) Q.shell('b', 0.02, 0.2, 0.26, e * 0.46, 0, -0.29, P1.carvedD);
  neck[0] = [neck[0][0], W, neck[0][2]]; tail[0] = [tail[0][0], W, tail[0][2]]; eel(Q, neck, (t) => (t > 0.86 ? 0.04 : 0.058), 6, 4, true); eel(Q, tail, (t) => 0.05 - 0.036 * t, 5, 3, true); Q.shell('b', 0.06, 0.045, 0.05, bx, by - 0.01, bz, P1.carved);
  for (const e of [-1, 1]) Q.add(new THREE.OctahedronGeometry(0.024), ...at(0.92, e * 0.75, 0.65), 0xb4cdf0, 'neon'); dot(Q, bx - s * 0.115, 0, bz + 0.035, 0.18, cloth(2, v)); dot(Q, -s * 0.16, 0, 0.345, 0.18, cloth(2, v + 2)); dot(Q, -s * 0.32, 0, 0.35, 0.13, cloth(2, v + 3)); Q.shell('b', 0.17, 0.05, 0.04, -s * 0.32, 0.14, 0.35, 0xc87a5a); Q.cup(0.05, 0.04, 0.055, 5, bx + s * 0.12, 0, 0.33, P1.mat);
}

export const MODELS: MahinaMaquettes = { well: { size: 1, cap: 3000, ages: { 0: source, 1: pipes, 2: cistern } } };
