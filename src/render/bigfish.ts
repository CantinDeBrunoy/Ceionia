import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, ROPE, H, dk, blob } from './maquette';
import { flames, limb, pebble } from './fire';
import { clan, dirt, still, tuft } from './health';
import { at } from './well';
import { torch } from './toolmaker';

/**
 * Le coin de pêche de la Préhistoire (`pier`, 1 × 1, âge 0) façon maquette (lot 10, 24 déc. 2026), l'eau vers +z :
 * grand comme ça. Le pêcheur raconte sa prise les bras écartés, ses bras ne suffisent pas, trois amis continuent. La grand-mère
 * montre le vrai : petit comme ça. Personne ne regarde l'eau, sauf le dernier de la file : le poisson est là, il écoute, une
 * nageoire en cornet. Il est si grand qu'il passe sous le radeau, la tête d'un côté, la queue de l'autre (`swing`). Le bout du
 * radeau est tantôt sur l'eau, tantôt au-dessus du sable : son corps est dessiné en entier, le ventre à -0,2.
 * Le radeau ne change pas (trois rondins, de z = 0,14 à 0,86) et ses deux places de pêcheurs restent libres (`RAFT_SPOTS`
 * d'agents.ts : (-0,03 ; 0,74) et (0,02 ; 0,42), les pieds à 0,06). Les jetées des âges suivants sont dans pier.ts
 */
const BONE = 0xf0e4c4, WOOD = 0x8a6444, INK = 0x1c1612, CREAM = 0xfae6c4, SK = [0xc89870, 0xd8a882, 0xb88660];
/** Le milieu du poisson, en travers sous le radeau */
const FZ = 0.68;

/** Petit poisson pendu, tête en haut */
function small(f: Lean, x: number, y: number, z: number, c: number, ry = 0) { const g = f.sub(x, z, ry); g.ball(0.02, 0, y, 0, c, false, 0.4, 1.5, 0.85); g.add(new THREE.ConeGeometry(0.017, 0.026, 4).scale(0.35, 1, 1), 0, y - 0.036, 0, dk(c, 0.85)); }
/** Un des quatre bras écartés : l'homme debout face au public, les mains à hauteur d'épaule */
function teller(K: ModelKit, f: Lean, x: number, z: number, ry: number, hide: number, o: { skin: number; hair: number; beard?: [number, number]; long?: boolean; awe?: boolean; k?: number }) {
  const g = clan(K, f.sub(x, z, ry, o.k ?? 1), 0, 0, 0, hide, { skin: o.skin, hair: o.hair, long: o.long, ...(o.beard ? { beard: o.beard } : {}), L: [-0.108 / (o.k ?? 1), 0.135 / (o.k ?? 1), 0.006], R: [0.108 / (o.k ?? 1), 0.135 / (o.k ?? 1), 0.006] });
  if (o.awe) { g.shell('b', 0.016, 0.018, 0.004, 0, 0.124, 0.0165, 0x5a2a24); for (const s of [-1, 1]) { g.plate(0.013, 0.013, 0.003, s * 0.009, 0.147, 0.0165, 0xffffff); g.plate(0.005, 0.005, 0.0045, s * 0.009, 0.15, 0.0165, INK); } }
  else g.plate(0.02, 0.007, 0.003, 0, 0.133, 0.0165, 0xffffff);
  return g;
}

export function bigFishModel(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), FISH = [0xf0843a, 0xe2584a, 0xf0b83c][v], HIDE = [0x7e5236, 0x8a5e44, 0xdcc8a4][v], PAINT = [0x3f7a8a, 0xc87a2a, 0xb8452c][v];
  for (const [x, z, r] of [[0, -0.16, 0.19], [-0.28, -0.26, 0.13], [0.28, -0.24, 0.13], [0, 0.1, 0.13], [-0.32, 0.06, 0.12], [0.24, 0.14, 0.11]]) dirt(f, x, z, r);
  for (const [k, [x, z]] of [[-0.46, -0.44], [0.47, -0.12], [0.16, -0.45], [-0.14, -0.45], [-0.47, 0.44], [0.46, 0.45]].entries()) tuft(f, x, z, k);
  // le radeau : ses trois rondins, ses traverses, ses liens
  for (const x of [-0.075, 0, 0.075]) { f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 7).rotateX(PI / 2), x, 0.03, 0.5, x ? C.wood : dk(C.wood, 0.9)); f.add(new THREE.CircleGeometry(0.026, 7), x, 0.03, 0.8605, 0xd8b888); }
  for (const z of [0.24, 0.76]) { f.box(0.24, 0.025, 0.03, 0, 0.06, z, C.darkwood); for (const x of [-0.075, 0, 0.075]) f.box(0.016, 0.029, 0.036, x, 0.0585, z, ROPE); }
  // le poisson : la tête sort à droite du radeau, il écoute, le canard s'est posé dessus
  { const head = (h: Lean) => { const D = dk(FISH, 0.8);
      h.ball(0.142, 0.285, 0.0, FZ, FISH, false, 1.12, 1, 0.86, 2); h.ball(0.12, 0.292, -0.045, FZ, CREAM, false, 1.2, 0.95, 0.9, 1);
      // la grande bouche : les lèvres, l'ouverture, les hameçons perdus en os, comme des trophées
      h.add(new THREE.TorusGeometry(0.05, 0.0175, 5, 10).rotateY(PI / 2).scale(1, 0.72, 1), 0.446, 0.005, FZ, dk(CREAM, 0.96)); h.ball(0.05, 0.438, 0.005, FZ, 0x6a2a28, false, 0.34, 0.7, 0.98, 1);
      for (const [dz, l] of [[0.036, 0.07], [0.012, 0.05], [-0.034, 0.06]]) { h.tube([0.462, 0.034, FZ + dz], [0.476, 0.014, FZ + dz * 1.2], 0.0035, BONE, false, 4); h.tube([0.474, 0.02, FZ + dz], [0.47, 0.02 - l, FZ + dz * 1.35], 0.0013, 0xe8e4dc, false, 3); }
      for (const s of [-1, 1]) { const z = FZ + s * 0.092;
        h.ball(0.034, 0.342, 0.068, z, 0xfffbe6, false, 1, 1, 0.62, 1); h.ball(0.0175, 0.333, 0.077, z + s * 0.0165, INK, false, 1, 1, 0.5); h.ball(0.005, 0.341, 0.087, z + s * 0.0235, 0xffffff); h.box(0.058, 0.011, 0.022, 0.342, 0.112, z - s * 0.006, D, false, 0.24);
        // la nageoire en cornet derrière l'ouïe
        h.add(new THREE.TorusGeometry(0.058, 0.0065, 3, 7, PI * 0.9).rotateZ(PI * 0.62).scale(0.75, 1, 1), 0.262, 0.018, FZ + s * 0.112, D);
        for (let k = 0; k < 3; k++) quad(h.p, h.w(0.212, 0.02, FZ + s * 0.118), h.w(0.168 - k * 0.012, 0.055 + k * 0.034, FZ + s * (0.15 + k * 0.004)), h.w(0.176 + k * 0.012, 0.09 + k * 0.026, FZ + s * (0.152 + k * 0.004)), h.w(0.214, 0.034, FZ + s * 0.118), k % 2 ? dk(D, 1.15) : D, false, true); }
      // l'épine du dos, les taches
      for (let k = 0; k < 4; k++) { const x = 0.19 + k * 0.038, y = [0.098, 0.118, 0.128, 0.13][k]; quad(h.p, h.w(x - 0.022, y - 0.02, FZ), h.w(x + 0.022, y - 0.01, FZ), h.w(x - 0.006, y + 0.05 - k * 0.006, FZ), h.w(x - 0.03, y + 0.052 - k * 0.006, FZ), k % 2 ? D : dk(FISH, 1.12), false, true); }
      for (const [x, y, s, r] of [[0.2, 0.07, 1, 0.017], [0.235, 0.1, 1, 0.012], [0.2, 0.07, -1, 0.017], [0.3, 0.12, -1, 0.012]]) h.ball(r, x, y, FZ + s * (0.088 - (y - 0.07) * 0.9), dk(CREAM, 1.02), false, 1, 1, 0.5);
      const d = at(h, 0.352, 0.136, FZ - 0.012, 0.9, 0.9), W = 0xf4f0e6; d.ball(0.02, 0, 0.014, 0, W, false, 0.9, 0.75, 1.45); d.ball(0.0125, 0, 0.042, 0.022, 0x3a7a5a); d.tube([0, 0.018, 0.018], [0, 0.038, 0.022], 0.007, W, false, 4); d.box(0.012, 0.004, 0.018, 0, 0.037, 0.036, 0xf0a030); d.box(0.012, 0.012, 0.014, 0, 0.022, -0.03, 0x8a7a68); };
    if (K.fan) K.fan((q) => head(new Lean(q)), [0.29, -0.1, FZ], [1, 0, 0], 0.03, 0.55, 0, 0.014); else head(f); }
  // le corps, sous les rondins : le dos orange, le ventre clair (il se voit sur une rive sèche)
  f.ball(0.1, 0.035, -0.106, FZ, FISH, false, 2.7, 0.98, 1.05, 2); f.ball(0.1, 0.045, -0.128, FZ, CREAM, false, 2.5, 0.92, 0.98, 1);
  // la queue se dresse à gauche et bat l'air
  { const piv: V3 = [-0.24, -0.05, FZ + 0.01], g = f.on((K.swing ?? K.sway)(piv, [1, 0, 0], 0.16, 0.6), piv), z = FZ + 0.01, D = dk(FISH, 0.82); limb(g, [-0.13, -0.112, z], [-0.235, -0.07, z], 0.068, 0.064, FISH, 8); g.ball(0.066, -0.235, -0.07, z, FISH); limb(g, [-0.235, -0.07, z], [-0.27, 0.04, z], 0.064, 0.045, FISH, 7); g.ball(0.046, -0.27, 0.04, z, FISH); limb(g, [-0.27, 0.04, z], [-0.31, 0.115, z], 0.045, 0.026, FISH, 7); g.ball(0.027, -0.312, 0.118, z, D);
    const R: V3[] = [[-0.225, 0.3, z], [-0.27, 0.315, z], [-0.32, 0.262, z], [-0.38, 0.252, z], [-0.445, 0.262, z], [-0.478, 0.205, z], [-0.468, 0.15, z]], O: V3 = [-0.31, 0.112, z]; for (let k = 0; k + 1 < R.length; k++) for (const s of [-1, 1]) { const A = R[k], B = R[k + 1], c = (k % 2 ? D : dk(FISH, 1.1)), m: V3 = [O[0], O[1], z + s * 0.012]; if (s > 0) quad(g.p, g.w(...m), g.w(...A), g.w(...B), g.w(...m), c); else quad(g.p, g.w(...m), g.w(...B), g.w(...A), g.w(...m), c); } }
  // « grand comme ça » : le pêcheur et ses trois amis, bout à bout ; le dernier, lui, vient de voir
  { const z = -0.29, X = [-0.324, -0.108, 0.108, 0.324]; teller(K, f, X[0], z, 0, HIDE, { skin: SK[2], hair: 0x2a2420, beard: [0x2a2420, 0.03] }); { const g = teller(K, f, X[1], z, 0, PAINT, { skin: SK[0], hair: 0xc8743a, beard: [0xc8743a, 0.042], k: 1.12 }); for (const s of [-1, 0, 1]) g.box(0.008, 0.044, 0.004, s * 0.011, 0.172, -0.012, s ? 0xf4f0e4 : PAINT, false, -s * 0.3); for (let k = 0; k < 4; k++) g.add(new THREE.ConeGeometry(0.004, 0.013, 3), -0.012 + k * 0.008, 0.114, 0.022, BONE, false, PI); }
    teller(K, f, X[2], z, 0, HIDE, { skin: SK[1], hair: 0x7a4a28, long: true, k: 0.94 });
    { const d = (q: Parts) => teller(still(K), f.on(q, [0, 0, 0]), X[3], z, 0.0, PAINT, { skin: SK[0], hair: 0x2a2420, awe: true }); if (K.fan) K.fan(d, f.w(X[3], 0, z), [0, 0, 1], 0.03, 3.2, 0, 0.006); else d(p); }
    for (const s of [-1, 1]) f.box(0.012, 0.034, 0.028, s * 0.437, 0.122, z + 0.006, SK[s > 0 ? 0 : 2]); }
  // la grand-mère : non, petit comme ça
  { const g = clan(K, f, 0.305, -0.055, 0.5, 0x9a6a5a, { skin: SK[1], hair: 0xe4e0d6, long: true, L: [-0.017, 0.118, 0.06], R: [0.017, 0.118, 0.06] }); g.ball(0.0085, 0, 0.12, 0.064, 0xc8d4dc, false, 1.5, 0.7, 0.7); g.shell('b', 0.04, 0.012, 0.038, 0, 0.158, -0.002, PAINT); }
  // le public, sur son tronc, le dos à l'eau : l'un bâille, l'autre compte sur ses doigts, la petite montre du doigt
  { f.add(new THREE.CylinderGeometry(0.036, 0.04, 0.25, 7).rotateX(PI / 2), -0.36, 0.034, 0.045, WOOD); for (const s of [-1, 1]) f.add(new THREE.CircleGeometry(0.03, 7).rotateY(s > 0 ? 0 : PI), -0.36, 0.034, 0.045 + s * 0.126, 0xd8b888);
    const a = clan(K, f, -0.36, 0.1, 1.75, HIDE, { sit: true, y: 0.062, skin: SK[1], hair: 0x4a3426, L: [-0.03, 0.12, 0.05], R: [0.008, 0.19, 0.035] }); a.shell('b', 0.014, 0.014, 0.004, 0, 0.178, 0.0165, 0x5a2a24); clan(K, f, -0.36, -0.015, 1.9, PAINT, { sit: true, y: 0.062, skin: SK[0], hair: 0x2a2420, long: true, L: [-0.028, 0.145, 0.045], R: [0.028, 0.145, 0.045] });
    clan(K, f.sub(0.18, 0.1, -2.75, 0.74), 0, 0, 0, PAINT, { skin: SK[1], hair: 0xc8743a, long: true, L: [-0.036, 0.075, 0.012], R: [0.04, 0.2, 0.05], work: { s: 1, amp: 0.4, freq: 1.8, axis: [0, 0, 1] } }); }
  // le séchoir : une perche, trois petits poissons, la place du grand marquée à l'ocre
  { const x = -0.43, z0 = 0.2, z1 = 0.46; for (const z of [z0, z1]) for (const s of [-1, 1]) limb(f, [x + s * 0.035, 0, z], [x - s * 0.009, 0.255, z], 0.0095, 0.007, C.darkwood, 4); f.tube([x, 0.235, z0 - 0.025], [x, 0.235, z1 + 0.025], 0.008, WOOD, false, 5); for (const [k, z] of [0.24, 0.285, 0.33].entries()) { f.tube([x, 0.235, z], [x, 0.21, z], 0.0018, ROPE, false, 3); small(f, x, 0.182, z, [0xc8d4dc, 0xd8b28c, 0xc8d4dc][k]); } for (const z of [0.375, 0.43]) f.box(0.018, 0.02, 0.012, x, 0.226, z, PAINT); }
  // la pirogue et sa pagaie ; les harpons ; le panier et la nasse
  { const g = f.sub(0.41, 0.235, 0.12), c = 0x9a6e48, P = (t: number, s: number, y: number): V3 => [s * Math.sin(PI * (0.06 + t * 0.88)) * 0.062, y + (2 * t - 1) ** 4 * 0.03, (t - 0.5) * 0.42]; for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const a = k / 6, b = (k + 1) / 6, q = [P(a, s, 0.066), P(b, s, 0.066), P(b, s * 0.45, 0.004), P(a, s * 0.45, 0.004)].map((e) => g.w(...e)); if (s > 0) quad(p, q[1], q[0], q[3], q[2], dk(c, 0.9 + (k % 2) * 0.12), false, true); else quad(p, q[0], q[1], q[2], q[3], dk(c, 0.9 + (k % 2) * 0.12), false, true); const u = [P(a, 0.45, 0.012), P(a, -0.45, 0.012), P(b, -0.45, 0.012), P(b, 0.45, 0.012)].map((e) => g.w(...e)); if (s > 0) quad(p, u[0], u[1], u[2], u[3], dk(c, 0.62)); } for (const z of [-0.07, 0.075]) g.box(0.11, 0.008, 0.022, 0, 0.052, z, WOOD); limb(g, [-0.03, 0.064, -0.12], [0.025, 0.07, 0.06], 0.0048, 0.0048, 0xc89a68, 4); g.add(new THREE.CylinderGeometry(0.02, 0.014, 0.006, 6).scale(1, 1, 1.9), 0.034, 0.071, 0.09, 0xc89a68, false, 0, 0, 0.3); }
  for (const [x, z, a] of [[-0.475, -0.12, 0.05], [-0.46, -0.075, -0.06]]) { limb(f, [x, 0, z], [x + a, 0.33, z - 0.02], 0.0055, 0.0045, WOOD, 4); limb(f, [x + a, 0.33, z - 0.02], [x + a * 1.12, 0.375, z - 0.023], 0.007, 0.001, BONE, 4); f.box(0.014, 0.006, 0.006, x + a, 0.33, z - 0.02, BONE); }
  { const x = -0.24, z = 0.24; f.wall(0.045, 0.034, 0.056, 8, x, 0, z, 0xc9a46a); f.wall(0.048, 0.045, 0.01, 8, x, 0.053, z, 0x9a7452); f.add(new THREE.CircleGeometry(0.043, 8).rotateX(-PI / 2), x, 0.05, z, dk(0x9a7452, 0.6)); const g = f.sub(x, z, 0.6); g.ball(0.018, 0, 0.066, 0, 0xc8d4dc, false, 0.6, 0.9, 1.5); }
  // le feu où l'on fume le poisson, les torches de la berge et du radeau
  { const x = 0.235, z = 0.3; for (let k = 0; k < 6; k++) pebble(f, x + Math.sin(k * 1.05) * 0.052, 0.009, z + Math.cos(k * 1.05) * 0.048, 0.02, dk(0xb0a898, 0.82 + H(k, 341) * 0.25)); flames(f, x, 0.005, z, 0.42, 4, 2); K.smoke(...f.w(x, 0.12, z), 0); for (const s of [-1, 1]) { limb(f, [x + s * 0.066, 0, z - 0.01], [x + s * 0.03, 0.1, z], 0.003, 0.0025, WOOD, 3); small(f, x + s * 0.034, 0.1, z, s > 0 ? 0xc89a6a : 0xb88a5a, 0.4); } }
  torch(f, 0.46, -0.42, 0.3, 0.42); torch(at(f, 0, 0.066, 0, 0, 1), 0.1, 0.81, 0.2, 0.36);
  for (const [x, z, r] of [[-0.17, 0.42, 0.024], [0.15, 0.43, 0.02], [-0.3, 0.44, 0.028], [0.3, 0.47, 0.026]]) pebble(f, x, r * 0.3, z, r, dk(0xb0a898, 0.95));
  if (K.far) far(K.far(), v);
}

function far(q: Parts, v: number) {
  const f = new Lean(q), FISH = [0xf0843a, 0xe2584a, 0xf0b83c][v], HIDE = [0x7e5236, 0x8a5e44, 0xdcc8a4][v], PAINT = [0x3f7a8a, 0xc87a2a, 0xb8452c][v];
  for (const x of [-0.075, 0, 0.075]) f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 5).rotateX(PI / 2), x, 0.03, 0.5, x ? C.wood : dk(C.wood, 0.9)); for (const z of [0.24, 0.76]) f.box(0.24, 0.025, 0.03, 0, 0.06, z, C.darkwood);
  // (la queue bat déjà, elle est là)
  f.ball(0.142, 0.285, 0, FZ, FISH, false, 1.12, 1, 0.86, 1); f.ball(0.05, 0.43, 0.0, FZ, CREAM, false, 0.6, 0.8, 1.05); f.ball(0.1, 0.035, -0.106, FZ, FISH, false, 2.7, 0.98, 1.05, 1); for (const s of [-1, 1]) { f.ball(0.034, 0.342, 0.068, FZ + s * 0.092, 0xfffbe6, false, 1, 1, 0.62); f.box(0.02, 0.02, 0.01, 0.336, 0.07, FZ + s * 0.115, INK); } f.ball(0.024, 0.35, 0.155, FZ - 0.012, 0xf4f0e6, false, 1.3, 1, 1);
  for (const [k, x] of [-0.324, -0.108, 0.108, 0.324].entries()) blob(f, x, -0.29, 0, k % 2 ? PAINT : HIDE); f.box(0.88, 0.02, 0.018, 0, 0.125, -0.286, SK[0]);
  blob(f, 0.305, -0.055, 0, 0x9a6a5a); f.add(new THREE.CylinderGeometry(0.036, 0.04, 0.25, 5).rotateX(PI / 2), -0.36, 0.034, 0.045, WOOD); blob(f, -0.36, 0.1, 0.03, HIDE); blob(f, -0.36, -0.015, 0.03, PAINT);
  f.tube([-0.43, 0.235, 0.18], [-0.43, 0.235, 0.48], 0.009, WOOD, false, 3); for (const z of [0.2, 0.46]) f.tube([-0.43, 0, z], [-0.43, 0.24, z], 0.012, C.darkwood, false, 3); f.box(0.012, 0.07, 0.12, -0.43, 0.15, 0.285, 0xc8d4dc);
  f.ball(0.1, 0.41, 0.035, 0.235, 0x9a6e48, false, 0.6, 0.4, 2);
  f.box(0.04, 0.08, 0.04, 0.235, 0, 0.3, 0xffa84a, true); for (const [x, y, z, h] of [[0.46, 0, -0.42, 0.3], [0.1, 0.066, 0.81, 0.2]]) { f.tube([x, y, z], [x, y + h, z], 0.012, C.darkwood, false, 3); f.box(0.03, 0.05, 0.03, x, y + h, z, 0xffb15c, true); }
}
