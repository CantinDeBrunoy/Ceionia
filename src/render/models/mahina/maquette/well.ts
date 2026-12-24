import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { discWater, rectWater, fallWater, splashWater, waterTint } from '../../../buildingWater';
import { P0, P1, cloth, dark } from '../kit';
import { basket, cocotier, facet, fern, gourd, hen, pig, soil, stone, torch } from '../pieces';
import { kid } from './frontForge';

/**
 * Le point d'eau des Mahina (1 × 1) façon maquette (lot 12f, 24 déc. 2026), âge 0 : la lune dans le point d'eau.
 * La pleine lune est tombée dans la source, un homme couché sur un cocotier penché la pêche à l'épuisette. Sa femme attend, ses
 * calebasses vides en rang, l'ancien lui montre le ciel, le cochon boit dedans. Une petite fille, elle, a rempli son bol : elle
 * rentre chez elle avec la lune. Un village en compte beaucoup : 3 000 triangles au plus, une seule pièce qui bouge.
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

export const MODELS: MahinaMaquettes = { well: { size: 1, cap: 3000, ages: { 0: source } } };
