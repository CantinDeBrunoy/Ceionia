import * as THREE from 'three';
import type { Parts, Glow } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, tiledRoof, blob, IRON } from './maquette';
import { folk } from './barber';
import { at, bot, pigeon } from './temple';
import { paving, tilted } from './stable';
import { limb, flames } from './fire';
import { lampPost, hound } from './police';
import { boulder, tuft } from './health';
import { rectWater } from './buildingWater';

/**
 * Le cimetière (2 × 2) façon maquette (lot 14d, 25 déc. 2026) : un seul lieu, six âges, et jamais une blague sur les morts. Le
 * tertre des premiers ne bouge pas. Restent toujours sa porte de pierre, les mains à l'ocre sur les pierres levées, la petite
 * lampe allumée derrière la porte, le banc de pierre plate, et le chêne planté au sommet, qui grandit d'âge en âge.
 * - Préhistoire, le gland : au sommet, l'ancien et une enfant plantent l'arbre. En bas, chacun laisse sa main sur la pierre.
 * - Antiquité, la place gardée : le tertre ceint de marbre et de cyprès. Une famille déjeune là, une place reste servie.
 * - Moyen Âge, la chapelle sur la butte, et des stèles rondes, chacune à son métier. La lanterne des morts.
 * - Âge industriel, le journal : le chêne est immense et doré. Un vieux monsieur lit le journal à sa femme, chaque matin.
 * - Époque moderne, les noms : un ruban de pierre noire s'enroule autour du tertre. Le chêne a des béquilles.
 * - Âge futuriste, les feuilles : une couronne de lumière sur le vieux tronc, et au sommet on replante un gland.
 * L'allée (|x| < 0,15 devant) et le rond de rayon 0,36 autour de (0 ; 0,42) restent plats et libres : le cortège s'y arrête,
 * face à la porte (`funeral.ts`, `Game.burial`)
 */
const WHITE = 0xf4f1e8, GOLD = 0xe2b548, LIT = 0xffdc98, STONE = 0xa8a294, OCHRE = 0xb5452c, BARK = 0x6b4f38, MARBLE = 0xece6d8;
const FLOWERS = [0xf25c7a, 0xffd24a, 0xfaf4ea, 0xb07ad8, 0xff8a3a, 0x7ab8ff];
/** Le tertre : son centre, ses demi-axes, sa hauteur ; la place du chêne ; celle de la chapelle, puis de la cloche */
const MZ = -0.44, RX = 0.56, RZ = 0.5, MH = 0.35, OX = -0.17, OZ = -0.52, CX = 0.21, CZ = -0.47;
/** Un point du tertre : `a` depuis la porte vers la droite, `d` du sommet (0) au pied (1) */
const E = (a: number, d: number): [number, number] => [Math.sin(a) * RX * d, MZ + Math.cos(a) * RZ * d];
/** La hauteur du tertre en (x, z) */
const hill = (x: number, z: number) => { const d = Math.hypot(x / RX, (z - MZ) / RZ); return d >= 1 ? 0 : MH * (1 - Math.pow(d, 2.3)); };

// ---------- Ce qui reste d'âge en âge ----------

/** Le tertre d'herbe, à facettes de trois verts ; de près, il est ouvert devant, à la place de la porte */
function mound(f: Lean, c: number, n = 20, ds = [1, 0.88, 0.7, 0.48, 0.22, 0]) {
  const pos: number[][] = [[], [], []], V = (a: number, d: number) => { const [x, z] = E(a, d); return [x, hill(x, z), z]; };
  for (let i = 0; i + 1 < ds.length; i++) for (let k = 0; k < n; k++) {
    if (n > 12 && i < 2 && (k === 0 || k === n - 1)) continue; // la porte
    const a = (k / n) * PI * 2, b = ((k + 1) / n) * PI * 2, q = pos[Math.floor(H(k + i * 31, 3) * 3)], A = V(a, ds[i]), B = V(b, ds[i]), D = V(b, ds[i + 1]), F = V(a, ds[i + 1]);
    q.push(...A, ...B, ...D); if (ds[i + 1] > 0) q.push(...A, ...D, ...F);
  }
  pos.forEach((q, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); f.add(g, 0, 0, 0, dk(c, 0.92 + i * 0.07)); });
}
/** Une main posée sur la pierre : la paume, quatre doigts, le pouce (à gauche ou à droite), face à +z local */
function hand(g: Lean, x: number, y: number, z: number, s: number, c: number, rz = 0, left = false, glow: Glow = false) {
  const n = Math.cos(rz), m = Math.sin(rz), t = left ? -1 : 1, V = (u: number, w: number): V3 => g.w(x + (u * n - w * m) * s, y + (u * m + w * n) * s, z);
  quad(g.p, V(-0.27, 0), V(0.27, 0), V(0.33, 0.52), V(-0.33, 0.52), c, glow);
  for (let i = 0; i < 4; i++) { const u = -0.25 + i * 0.167, k = (i - 1.5) * 0.09, L = 0.98 + [0, 0.13, 0.1, -0.05][left ? 3 - i : i]; quad(g.p, V(u - 0.06, 0.5), V(u + 0.06, 0.5), V(u + k + 0.05, L), V(u + k - 0.05, L), c, glow); }
  const T = [V(t * 0.26, 0.06), V(t * 0.66, 0.42), V(t * 0.58, 0.52), V(t * 0.31, 0.32)]; if (left) T.reverse(); quad(g.p, T[0], T[1], T[2], T[3], c, glow);
}
/** Une pierre levée, plus étroite en haut, posée en (x, y, z), tournée de `ry` ; ses mains : [x, y, taille, penché, gauche, couleur] */
function menhir(f: Lean, x: number, y: number, z: number, ry: number, w: number, h: number, d: number, c: number, hands: [number, number, number, number, boolean?, number?][] = [], glow: Glow = false) {
  const g = at(f, x, y, z, ry), b = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), P = b.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) if (P.getY(i) > 0.01) P.setXYZ(i, P.getX(i) * 0.72 + w * 0.05, P.getY(i) + P.getX(i) * 0.3, P.getZ(i) * 0.8);
  const ng = b.toNonIndexed(); ng.computeVertexNormals(); g.add(ng, 0, 0, 0, c);
  for (const [u, v, s, r, l, k] of hands) hand(g, u, v, d / 2 + 0.0025 - (v / h) * d * 0.1, s, k ?? OCHRE, r, !!l, glow);
}
/** Une spirale gravée, face à +z local */
function spiral(g: Lean, x: number, y: number, z: number, R: number, c: number, turns = 2.2) { const n = 18, V = (t: number, o: number): V3 => { const a = t * turns * PI * 2, r = R * (0.1 + 0.9 * t) + o; return g.w(x + Math.cos(a) * r, y + Math.sin(a) * r, z); }; for (let k = 0; k < n; k++) quad(g.p, V(k / n, 0.0035), V((k + 1) / n, 0.0035), V((k + 1) / n, -0.0035), V(k / n, -0.0035), c, false, true); }
/** La porte du tertre : deux montants, le couloir, la dalle, et au fond la petite lampe qu'on n'éteint jamais. Mêmes mains sur les pierres */
function door(f: Lean, age: number) {
  const c = dk(STONE, 1 - age * 0.025), k = age >= 5 ? 0x7af0e0 : [OCHRE, OCHRE, 0xa85a44, 0xa06a58, 0xa06a58][age], g: Glow = age >= 5 ? 'neon' : false;
  for (const s of [-1, 1]) { f.box(0.05, 0.2, 0.3, s * 0.105, 0, -0.08, dk(c, 0.86)); menhir(f, s * 0.115, 0, 0.07, s * 0.06, 0.085, 0.215, 0.09, dk(c, 0.98)); }
  f.box(0.34, 0.07, 0.2, 0, 0.176, -0.12, dk(c, 0.9), false, 0.02); f.add(new THREE.CylinderGeometry(0.2, 0.225, 0.07, 7).scale(1, 1, 0.5), 0, 0.247, 0.035, dk(c, 1.04), false, 0.02, 0, 0.25);
  f.plate(0.2, 0.2, 0.004, 0, 0, -0.12, 0x6a4426, true); f.add(new THREE.PlaneGeometry(0.18, 0.22).rotateX(-PI / 2), 0, 0.002, -0.02, 0x7a5230, true); f.box(0.08, 0.045, 0.045, -0.035, 0, 0.03, dk(c, 0.8));
  f.cup(0.024, 0.015, 0.014, 7, -0.035, 0.045, 0.03, 0x9a6440); if (age >= 5) f.ball(0.022, -0.035, 0.082, 0.03, 0xffe8a0, 'neon'); else f.wall(0, 0.015, 0.05, 5, -0.035, 0.058, 0.03, 0xffc04a, true);
  menhir(f, -0.285, 0, 0.1, -0.12, 0.13, 0.3, 0.07, c, [[-0.02, 0.1, 0.055, 0.1, false, k], [0.022, 0.19, 0.05, -0.12, true, k]], g);
  menhir(f, 0.285, 0, 0.1, 0.12, 0.13, 0.27, 0.07, dk(c, 1.03), [[0.022, 0.085, 0.05, -0.1, true, k], [-0.018, 0.165, 0.055, 0.14, false, k]], g);
}
/** Le banc de pierre plate, à gauche de l'allée, tourné vers elle : rend son repère (le siège est à 0,058) */
function bench(f: Lean, c = STONE): Lean {
  const g = f.sub(-0.53, 0.5, 1.2); for (const s of [-1, 1]) boulder(g, s * 0.1, 0.02, 0, 0.034, dk(c, 0.85), 0.9); g.box(0.31, 0.022, 0.092, 0, 0.036, 0, dk(c, 1.05), false, 0, 0.03); return g;
}
/** Le chêne : racines, tronc, maîtresses branches, et ses nuages de feuilles [x, y, z, rayon] comptés depuis le pied */
function oak(f: Lean, h: number, r0: number, tufts: [number, number, number, number][], cols: number[], lean = 0) {
  const y = hill(OX, OZ) - 0.02, t: V3 = [OX + lean, y + h * 0.45, OZ];
  limb(f, [OX, y, OZ], t, r0, r0 * 0.66, BARK, 7); for (let k = 0; k < 4 && r0 > 0.03; k++) { const a = k * 1.6 + 0.4, s = Math.sin(a) * r0 * 2.1, w = Math.cos(a) * r0 * 2.1; limb(f, [OX + s, hill(OX + s, OZ + w) - 0.01, OZ + w], [OX + s * 0.25, y + r0 * 2, OZ + w * 0.25], r0 * 0.4, r0 * 0.5, dk(BARK, 0.92), 4); }
  tufts.forEach(([x, v, z, r], i) => { limb(f, [t[0], t[1] - 0.02, t[2]], [OX + x * 0.8, y + v - r * 0.35, OZ + z * 0.8], r0 * 0.5, r0 * 0.2, dk(BARK, 0.95), 4); f.ball(r, OX + x, y + v, OZ + z, cols[i % cols.length], false, 1, 0.78, 1, r > 0.09 ? 1 : 0); });
}
/** Des fleurs semées autour de (x, z), au pied `y` */
function bloom(f: Lean, x: number, y: number, z: number, n: number, r: number, seed: number, cols = FLOWERS, glow: Glow = false) {
  for (let i = 0; i < n; i++) { const a = H(i, seed) * 6.3, d = Math.sqrt(H(i, seed + 1)) * r, u = x + Math.sin(a) * d, w = z + Math.cos(a) * d; f.wall(0, 0.0145, 0.009, 4, u, y + 0.011 + H(i, seed + 2) * 0.012, w, cols[Math.floor(H(i, seed + 3) * cols.length)], glow); }
  if (n > 2) f.wall(0, r * 0.9 + 0.01, 0.017, 6, x, y, z, 0x5f8a3c);
}
/** Des pâquerettes semées sur le tertre, des touffes d'herbe autour */
function meadow(f: Lean, seed: number, cols: number[], n = 9, water = false) {
  for (let k = 0; k < n; k++) { const a = 0.7 + H(k, seed) * 5.0, d = 0.3 + H(k, seed + 1) * 0.55, [x, z] = E(a, d); bloom(f, x, hill(x, z) - 0.004, z, 2, 0.032, seed + 9 + k, cols); }
  for (let k = 0; k < 12; k++) { const a = H(k, seed + 2) * 6.3, x = Math.sin(a) * 0.93, z = Math.cos(a) * 0.9; if ((Math.abs(x) > 0.36 || z < 0) && Math.hypot(x / RX, (z - MZ) / RZ) > 1.25 && !(water && x > 0.3 && z > 0.3)) tuft(f, x, z, k); }
}
/** Un petit oiseau posé, tourné vers +z local */
function robin(f: Lean, x: number, y: number, z: number, ry: number, c = 0x7a6248, breast = 0xe0683a) { const g = at(f, x, y, z, ry); g.ball(0.013, 0, 0.014, 0, c, false, 0.85, 0.9, 1.2); g.ball(0.009, 0, 0.013, 0.008, breast); g.ball(0.0085, 0, 0.027, 0.007, c); g.box(0.006, 0.003, 0.018, 0, 0.014, -0.02, dk(c, 0.8)); }
/** Un bouquet dans son pot */
function pot(f: Lean, x: number, z: number, seed: number, c = 0xb8653e, y = 0, k = 1) { f.wall(0.022 * k, 0.015 * k, 0.03 * k, 6, x, y, z, c); f.ball(0.026 * k, x, y + 0.036 * k, z, 0x5f8a42, false, 1, 0.7, 1); bloom(f, x, y + 0.036 * k, z, 6, 0.024 * k, seed); }
/** Une nappe de terre ou de gravier au bord irrégulier, en éventail : de petits triangles, jamais une dalle (`tests/rendu.test.ts`) */
function patch(f: Lean, x: number, z: number, rx: number, rz: number, c: number, seed: number, y: number, n: number, e: number) {
  const V = (k: number): V3 => { const a = (k / n) * PI * 2, u = Math.cos(a), w = Math.sin(a), r = Math.pow(Math.pow(Math.abs(u), e) + Math.pow(Math.abs(w), e), -1 / e) * (0.94 + H(k % n, seed) * 0.06); return [u * r * rx, 0, w * r * rz]; }, pos: number[] = [];
  for (let k = 0; k < n; k++) pos.push(0, 0, 0, ...V(k + 1), ...V(k)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.add(g, x, y, z, c);
}
/** L'allée jusqu'à la porte, et le rond où l'on s'arrête */
function alley(f: Lean, c: number, slab: number | null, seed: number, w = 0.15) {
  patch(f, 0, 0.42, 0.42, 0.36, c, seed, 0.001, 16, 2.4); patch(f, 0, 0.78, w, 0.24, c, seed + 1, 0.0005, 12, 5);
  if (slab !== null) paving(f, -w * 0.86, w * 0.86, 0.14, 1.0, 3, 9, slab, seed);
}
/** Cyprès : un fuseau à trois étages */
function cypress(f: Lean, x: number, y: number, z: number, h: number, c = 0x416b42) {
  f.wall(0.007, 0.009, 0.04, 4, x, y, z, BARK); f.cyl(0.043, 0.024, h * 0.2, 6, x, y + 0.03, z, c); f.wall(0.034, 0.043, h * 0.35, 6, x, y + 0.03 + h * 0.2, z, dk(c, 1.08)); f.wall(0, 0.034, h * 0.42, 6, x, y + 0.03 + h * 0.55, z, dk(c, 1.18));
}

// ---------- Préhistoire : le gland ----------

function age0(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), HIDE = [0xd8bc8a, 0x9a6a44, 0xc87a4a, 0x7a5a44];
  mound(f, 0x86a856); alley(f, 0xc2a47a, null, 3); for (let k = 0; k < 6; k++) f.add(new THREE.CircleGeometry(0.05 + H(k, 4) * 0.02, 6).rotateX(-PI / 2).scale(1.15, 1, 0.85), (H(k, 5) - 0.5) * 0.1, 0.004, 0.3 + k * 0.13, dk(STONE, 0.95 + H(k, 6) * 0.15), false, 0, 0, k);
  // le mur de quartz blanc, de part et d'autre de la porte, semé de galets sombres
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
    const a = s * (0.2 + k * 0.155), b = s * (0.2 + (k + 1) * 0.155), h0 = 0.225 - k * 0.026, h1 = 0.225 - (k + 1) * 0.026, [x0, z0] = E(a, 1.015), [x1, z1] = E(b, 1.015), [u0, w0] = E(a, 0.86), [u1, w1] = E(b, 0.86), q = (A: V3, B: V3, D: V3, F: V3, c: number) => (s > 0 ? quad(p, f.w(...A), f.w(...B), f.w(...D), f.w(...F), c) : quad(p, f.w(...B), f.w(...A), f.w(...F), f.w(...D), c));
    q([x0, 0, z0], [x1, 0, z1], [x1, h1, z1], [x0, h0, z0], [0xf6f3ec, 0xe8e2d6, 0xfbf9f4][k % 3]); q([x0, h0, z0], [x1, h1, z1], [u1, Math.max(hill(u1, w1), h1), w1], [u0, Math.max(hill(u0, w0), h0), w0], 0x93b562);
    if (k < 6) for (let i = 0; i < 2; i++) { const t = 0.3 + i * 0.4, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; f.add(new THREE.OctahedronGeometry(0.013), x, (0.3 + H(k + i * 9, 8) * 0.45) * h1, z, 0x6a6862); }
  }
  for (let k = 0; k < 11; k++) { const a = 1.35 + k * 0.36, [x, z] = E(a, 1.05); boulder(f, x, 0.018, z, 0.045 + H(k, 9) * 0.015, dk(STONE, 0.86 + H(k, 10) * 0.2)); }
  door(f, 0); const b = bench(f); meadow(f, 12, FLOWERS, 12);
  // au sommet, l'ancien et l'enfant plantent le chêne
  { const y = hill(OX, OZ) - 0.004; f.add(new THREE.SphereGeometry(0.062, 7, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.42, 1), OX, y, OZ, 0x7a5638); limb(f, [OX, y, OZ], [OX + 0.008, y + 0.15, OZ], 0.007, 0.004, 0x8a6a44, 4); for (let k = 0; k < 7; k++) { const a = k * 2.4; f.ball(0.026 - k * 0.0014, OX + 0.006 + Math.sin(a) * 0.027, y + 0.095 + k * 0.014, OZ + Math.cos(a) * 0.027, k % 2 ? 0x9ccf4a : 0x7ab83a, false, 1, 0.6, 1); }
    const A = (x: number, z: number, ry: number) => at(f, x, hill(x, z) - 0.002, z, ry);
    const g = folk(K, A(OX - 0.13, OZ + 0.02, 1.5), 0, 0, 0, HIDE[0], { skirt: HIDE[0], hair: 0xe8e4dc, long: true, beard: [0xe8e4dc, 0.045, 0.034], L: [-0.03, 0.06, 0.075], R: [0.045, 0.115, 0.05] }); g.tube([0.045, -0.02, 0.055], [0.045, 0.22, 0.05], 0.005, C.wood, false, 4);
    const e = at(A(OX + 0.12, OZ + 0.05, -1.75), 0, 0, 0, 0, 0.72); folk(K, e, 0, 0, 0, HIDE[2], { skirt: HIDE[2], long: true, hair: 0x5a3a24, L: [-0.02, 0.055, 0.09], R: [0.02, 0.055, 0.09] }); }
  // la grande pierre des mains : un père soulève le plus petit
  menhir(f, 0.68, 0, 0.2, 0.42, 0.27, 0.42, 0.09, dk(STONE, 1.06), [[-0.075, 0.07, 0.062, 0.12], [0.02, 0.05, 0.058, -0.06, true], [0.095, 0.1, 0.06, -0.2], [-0.02, 0.16, 0.064, 0.05], [0.07, 0.205, 0.058, -0.14, true], [-0.065, 0.255, 0.056, 0.16, true], [0.03, 0.3, 0.05, 0]]);
  { const g = folk(K, f, 0.55, 0.36, 2.6, HIDE[1], { legs: 0xc89870, L: [-0.03, 0.17, 0.07], R: [0.03, 0.17, 0.07] }); folk(K, at(g, 0, 0.13, 0.095, 0, 0.62), 0, 0, 0, HIDE[2], { legs: 0xe0ac84, L: [-0.04, 0.12, 0.03], R: [0.03, 0.22, 0.07] }); }
  { const g = folk(K, f, 0.86, 0.42, -0.6, HIDE[3], { skirt: HIDE[3], long: true, L: [-0.05, 0.17, 0.06], R: [0.05, 0.17, 0.06] }); for (const s of [-1, 1]) g.box(0.02, 0.022, 0.02, s * 0.05, 0.166, 0.062, OCHRE); f.cup(0.045, 0.03, 0.026, 8, 0.72, 0, 0.42, 0x8a6a4a); f.add(new THREE.CircleGeometry(0.038, 8).rotateX(-PI / 2), 0.72, 0.027, 0.42, OCHRE); }
  for (const [x, z] of [[0.6, 0.27], [0.79, 0.2], [-0.24, 0.2], [0.24, 0.2]]) { f.cup(0.02, 0.013, 0.012, 6, x, 0, z, dk(STONE, 0.7)); f.wall(0, 0.009, 0.028, 4, x, 0.011, z, 0xffb84a, true); }
  // le feu, et celle qui veille sur le banc ; on arrive avec des fleurs
  folk(K, b, 0.05, 0, 0, HIDE[0], { sit: true, y: 0.058, skirt: HIDE[0], long: true, hair: 0xb8b0a4, L: [-0.03, 0.09, 0.05], R: [0.03, 0.09, 0.05] }); { const x = -0.7, z = 0.12; for (let k = 0; k < 6; k++) boulder(f, x + Math.sin(k * 1.05) * 0.075, 0.012, z + Math.cos(k * 1.05) * 0.075, 0.024, dk(STONE, 0.7 + (k % 2) * 0.12)); for (let k = 0; k < 3; k++) f.tube([x + Math.sin(k * 2.1) * 0.05, 0.01, z + Math.cos(k * 2.1) * 0.05], [x - Math.sin(k * 2.1) * 0.02, 0.06, z - Math.cos(k * 2.1) * 0.02], 0.01, BARK, false, 4); flames(f, x, 0.02, z, 0.7, 4, 2); K.smoke(x, 0.2, z, 0); }
  { const g = folk(K, f, 0.42, 0.84, -2.6, HIDE[[2, 0, 3][v]], { skirt: HIDE[[2, 0, 3][v]], long: true, L: [-0.03, 0.1, 0.06], R: [0.03, 0.1, 0.06] }); g.ball(0.026, 0, 0.118, 0.066, 0x6a9a48); bloom(g, 0, 0.12, 0.066, 7, 0.026, 41); folk(K, at(f, 0.53, 0, 0.9, -2.5, 0.66), 0, 0, 0, HIDE[1], { legs: 0xc89870, L: [-0.04, 0.17, 0.02] }); }
  // le cercle des pierres levées, chacune sa spirale
  for (const [x, z, r, h] of [[-0.8, -0.44, 0.9, 0.34], [-0.92, -0.06, 1.1, 0.28], [-0.88, 0.4, 1.2, 0.33], [-0.6, 0.84, 0.6, 0.26], [0.92, -0.3, 0.5, 0.36], [0.8, -0.78, 0.7, 0.3]]) { menhir(f, x, 0, z, r, 0.13, h, 0.075, dk(STONE, 0.95 + H(Math.round(h * 100), 2) * 0.12)); spiral(at(f, x, 0, z, r), 0.004, h * 0.58, 0.036, 0.036, 0x6a5e50); }
  // une cruche, des paniers de fruits devant la porte ; un chien roux qui attend son monde
  for (const [x, z, c] of [[-0.36, 0.24, 0xc08a50], [0.4, 0.22, 0xb07a44]]) { f.cup(0.04, 0.028, 0.03, 8, x, 0, z, c); for (let k = 0; k < 5; k++) f.ball(0.013, x + Math.sin(k * 1.3) * 0.02, 0.032, z + Math.cos(k * 1.3) * 0.02, [0xc8443a, 0xe8a03a, 0x7a4a8a][k % 3]); }
  hound(f, -0.36, 0.78, 0.7, 0xb8733c);
  for (let k = 0; k < 9; k++) { const x = -0.95 + H(k, 51) * 1.9; if (Math.abs(x) > 0.24) bloom(f, x, 0, 0.62 + H(k, 52) * 0.32, 3, 0.035, 60 + k); }
}

// ---------- Antiquité : la place gardée ----------

/** Une paroi de marbre qui suit le tertre, de l'angle a0 à a1, au pied `d`, de y0 à y1, et sa corniche */
function drum(f: Lean, a0: number, a1: number, n: number, d: number, y0: number, y1: number, c: number, cap: number) {
  const r = 0.02, V = (a: number, k: number, y: number): V3 => { const [x, z] = E(a, k); return f.w(x, y, z); };
  for (let k = 0; k < n; k++) {
    const a = a0 + ((a1 - a0) * k) / n, b = a0 + ((a1 - a0) * (k + 1)) / n, u = d - 0.09;
    quad(f.p, V(a, d, y0), V(b, d, y0), V(b, d, y1), V(a, d, y1), dk(c, 0.95 + (k % 2) * 0.06)); quad(f.p, V(a, d + r, y1), V(b, d + r, y1), V(b, d + r, y1 + 0.026), V(a, d + r, y1 + 0.026), cap); quad(f.p, V(a, d + r, y1 + 0.026), V(b, d + r, y1 + 0.026), V(b, u, y1 + 0.026), V(a, u, y1 + 0.026), dk(cap, 1.04)); quad(f.p, V(b, u, y0), V(a, u, y0), V(a, u, y1 + 0.026), V(b, u, y1 + 0.026), dk(c, 0.86));
  }
}
/** Stèle à fronton peint : deux petites silhouettes qui se tiennent la main */
function stela(f: Lean, x: number, z: number, ry: number, h: number, c: number, seed: number) {
  const g = f.sub(x, z, ry); g.box(0.15, 0.03, 0.07, 0, 0, 0, dk(MARBLE, 0.9)); g.shell('b', 0.115, h, 0.036, 0, 0.03, 0, MARBLE); g.plate(0.09, h * 0.62, 0.003, 0, 0.03 + h * 0.2, 0.019, c); g.gable(0.125, 0.04, 0.05, 0, 0.03 + h, 0, MARBLE); g.plate(0.02, 0.02, 0.004, 0, 0.038 + h, 0.026, GOLD, false, 0.785);
  const Y = 0.036 + h * 0.2; for (const [u, k, col] of [[-0.018, 1, WHITE], [0.022, 0.66, GOLD]] as const) { g.add(new THREE.CylinderGeometry(0.4, 1, 1, 3, 1).scale(0.016, h * 0.4 * k, 0.003), u, Y + h * 0.2 * k, 0.021, col); g.add(new THREE.CircleGeometry(0.0095, 6), u, Y + h * 0.4 * k + 0.008, 0.0225, 0xe0ac84); } g.plate(0.005, 0.03, 0.002, 0.004, Y + h * 0.2, 0.0225, 0xe0ac84, false, 0.7); bloom(g, 0, 0, 0.07, 5, 0.05, seed);
}
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), RED = [0xb8443a, 0x2f6a9a, 0x7a4a8a][v], TILE = 0xc8683e;
  mound(f, 0x7fa653); alley(f, 0xd8c49c, 0xe6dcc4, 5); drum(f, 0.29, PI * 2 - 0.29, 22, 1.03, 0, 0.13, MARBLE, 0xf6f2e8); drum(f, 0.5, PI * 2 - 0.5, 16, 0.6, 0.2, 0.285, MARBLE, 0xf6f2e8); door(f, 1);
  // la frise peinte, et les cyprès sur la terrasse
  for (let k = 0; k < 26; k++) { const a = 0.42 + (k / 25) * (PI * 2 - 0.84), [x, z] = E(a, 1.036); f.add(new THREE.PlaneGeometry(0.036, 0.036), x, 0.075, z, k % 2 ? RED : GOLD, false, 0.785, 0, Math.atan2(Math.sin(a) / RX, Math.cos(a) / RZ)); }
  for (let k = 0; k < 9; k++) { const a = 0.62 + (k / 8) * (PI * 2 - 1.24), [x, z] = E(a, 1.045), t = Math.atan2(Math.sin(a) / RX, Math.cos(a) / RZ), g = f.sub(x, z, t); g.box(0.045, 0.012, 0.03, 0, 0.018, 0.012, 0xf6f2e8); g.wall(0, 0.009, 0.03, 4, 0, 0.03, 0.014, 0xffb84a, true); }
  for (const [a, d] of [[0.62, 0.97], [0.75, 0.97], [5.72, 0.97]]) { const [x, z] = E(a, d); pigeon(f, x, 0.156, z, a * 2, WHITE); } meadow(f, 40, [WHITE, 0xf25c7a, 0xffd24a], 6);
  for (const a of [0.85, 1.5, 2.2, 2.9, 3.6, 4.3, 5.0, 5.5]) { const [x, z] = E(a, 0.8); cypress(f, x, hill(x, z) - 0.02, z, 0.3 + H(Math.round(a * 10), 3) * 0.05); }
  oak(f, 0.42, 0.024, [[0, 0.4, 0, 0.12], [-0.08, 0.3, 0.03, 0.085], [0.08, 0.32, 0.03, 0.088], [0.0, 0.31, -0.08, 0.085]], [0x86b84c, 0x6fa640, 0x98c65a]);
  // la famille autour de la nappe : la place gardée a son coussin, son assiette pleine et sa couronne
  { const g = at(f, 0.63, 0, 0.5, -0.35); g.box(0.4, 0.006, 0.28, 0, 0.002, 0, WHITE); for (const s of [-1, 1]) g.box(0.4, 0.007, 0.022, 0, 0.002, s * 0.115, RED);
    const plate = (x: number, z: number, full: boolean) => { g.cyl(0.03, 0.022, 0.006, 8, x, 0.009, z, TILE); if (full) { g.ball(0.013, x - 0.008, 0.02, z, 0xe8b04a); g.ball(0.011, x + 0.01, 0.019, z + 0.004, 0x7a3a5a); g.ball(0.01, x + 0.002, 0.019, z - 0.012, 0xb8c84a); } };
    for (const [x, z] of [[-0.1, 0.07], [0.1, 0.07], [-0.12, -0.06]]) plate(x, z, false); plate(0.1, -0.06, true); g.ball(0.042, 0, 0.022, 0, 0xd8a45a, false, 1.2, 0.55, 0.9); g.wall(0.012, 0.02, 0.03, 7, 0.03, 0.03, 0.07, TILE); g.wall(0.014, 0.009, 0.018, 7, 0.03, 0.06, 0.07, dk(TILE, 0.9));
    const sit = (x: number, z: number, ry: number, c: number, o: Parameters<typeof folk>[6] = {}) => { g.box(0.095, 0.02, 0.08, x, 0, z, 0xd8a050, false, 0, ry); return folk(K, g, x, z, ry, c, { sit: true, y: 0.02, skirt: c, L: [-0.03, 0.07, 0.06], R: [0.03, 0.07, 0.06], ...o }); };
    sit(-0.27, 0.05, 1.35, 0xf0e8d4, { hair: 0xd8d4cc, beard: [0xd8d4cc, 0.03, 0.03], R: [0.05, 0.13, 0.07] }); sit(-0.1, -0.21, 0.1, 0x6a94b4, { long: true, R: [0.06, 0.06, 0.08] }); sit(0.28, 0.08, -1.45, 0x5a9a7a, { long: true }); { const e = at(g, -0.12, 0, 0.21, 3.0, 0.72); e.box(0.1, 0.028, 0.08, 0, 0, 0, TILE); folk(K, e, 0, 0, 0, 0xc86a5a, { sit: true, y: 0.028, L: [-0.03, 0.08, 0.06], R: [0.05, 0.16, 0.06] }); }
    // le coussin vide, la couronne et la lampe
    g.box(0.11, 0.028, 0.09, 0.12, 0, -0.21, RED); g.add(new THREE.TorusGeometry(0.034, 0.009, 4, 9).rotateX(PI / 2), 0.12, 0.036, -0.21, 0x6a9a3e); for (let k = 0; k < 5; k++) g.wall(0.011, 0.004, 0.012, 4, 0.12 + Math.sin(k * 1.26) * 0.034, 0.042, -0.21 + Math.cos(k * 1.26) * 0.034, FLOWERS[k]); g.cup(0.018, 0.012, 0.012, 6, 0.2, 0.008, -0.1, TILE); g.wall(0, 0.009, 0.028, 4, 0.2, 0.02, -0.1, 0xffb84a, true); }
  // les stèles peintes, les piliers de l'entrée et leurs vases de feu, le banc
  stela(f, -0.8, 0.02, 0.75, 0.24, RED, 21); stela(f, -0.84, 0.38, 0.95, 0.2, 0x3a6a94, 22); stela(f, 0.86, 0.02, -0.4, 0.22, 0x8a9a4a, 23);
  for (const s of [-1, 1]) { f.box(0.1, 0.02, 0.1, s * 0.27, 0, 0.92, dk(MARBLE, 0.9)); f.box(0.075, 0.17, 0.075, s * 0.27, 0.02, 0.92, MARBLE); f.box(0.095, 0.018, 0.095, s * 0.27, 0.19, 0.92, 0xf6f2e8); f.cup(0.036, 0.016, 0.034, 8, s * 0.27, 0.208, 0.92, TILE); flames(f, s * 0.27, 0.236, 0.92, 0.34, 3, 4); cypress(f, s * 0.42, 0, 0.9, 0.4 + s * 0.03); }
  const b = bench(f, MARBLE); { const g = folk(K, b, -0.06, 0, 0, 0xe8dcc4, { sit: true, y: 0.058, skirt: 0xe8dcc4, long: true, hair: 0x9a9088, L: [-0.02, 0.1, 0.055], R: [0.03, 0.1, 0.055] }); g.ball(0.02, 0, 0.115, 0.06, 0x6a9a48); bloom(g, 0, 0.115, 0.06, 5, 0.02, 31); }
  pot(f, -0.36, 0.06, 32, TILE, 0, 1.3); pot(f, 0.42, 0.05, 33, TILE, 0, 1.3); for (let k = 0; k < 6; k++) bloom(f, -0.92 + H(k, 71) * 0.5, 0, 0.62 + H(k, 72) * 0.3, 3, 0.04, 80 + k, [0xf25c7a, 0xfaf4ea]);
}

// ---------- Moyen Âge : la chapelle sur la butte ----------

/** Une stèle ronde sur son pied, l'outil de celui qui repose là gravé dessus, ses fleurs et sa petite flamme */
function trade(f: Lean, x: number, z: number, ry: number, k: number, c = 0xb8ae9a) {
  const g = f.sub(x, z, ry), y = 0.135, D = 0x5a5046, F = 0.0205; patch(g, 0, 0.1, 0.075, 0.12, 0x7a5f44, k + 3, 0.002, 9, 3); g.box(0.075, 0.09, 0.036, 0, 0, 0, c); g.add(new THREE.CylinderGeometry(0.075, 0.075, 0.036, 12).rotateX(PI / 2), 0, y, 0, dk(c, 1.05)); g.add(new THREE.RingGeometry(0.058, 0.066, 12), 0, y, 0.0185, dk(c, 0.8));
  const bar = (u: number, w: number, L: number, t: number, a: number) => g.add(new THREE.PlaneGeometry(t, L), u, y + w, F, D, false, a), dot = (u: number, w: number, r: number, r0 = 0) => g.add(r0 ? new THREE.RingGeometry(r0, r, 8) : new THREE.CircleGeometry(r, 8), u, y + w, F, D);
  if (k === 0) { bar(0.012, 0.014, 0.062, 0.01, 0.4); bar(-0.012, 0.014, 0.062, 0.01, -0.4); dot(-0.018, -0.026, 0.015, 0.008); dot(0.018, -0.026, 0.015, 0.008); }
  else if (k === 1) { bar(0, -0.01, 0.07, 0.012, 0); bar(0, 0.026, 0.026, 0.056, 0); } else if (k === 2) { dot(0, 0, 0.036); for (const s of [-1, 0, 1]) g.add(new THREE.PlaneGeometry(0.005, 0.034), s * 0.015, y, F + 0.001, c, false, -0.4); }
  else if (k === 3) { bar(0, -0.008, 0.06, 0.01, 0); dot(0, 0.028, 0.019, 0.01); bar(0.012, -0.03, 0.01, 0.02, 0); bar(0.011, -0.014, 0.008, 0.016, 0); } else { g.add(new THREE.CircleGeometry(0.03, 8).scale(1.2, 0.6, 1), -0.004, y, F, D); g.add(new THREE.CircleGeometry(0.02, 3), 0.04, y, F, D, false, PI); }
  bloom(g, 0, 0.004, 0.11, 7, 0.07, k * 7 + 1); g.wall(0.012, 0.012, 0.018, 6, 0.05, 0.002, 0.06, 0xd8c8a8); g.wall(0, 0.007, 0.02, 4, 0.05, 0.02, 0.06, 0xffb84a, true);
}
/** La chapelle au sommet : `late`, celle de l'âge industriel, avec sa flèche et sa rosace */
function chapel(f: Lean, K: ModelKit, wall: number, roof: number, late: boolean) {
  const y = MH * 0.8, g = at(f, CX, y, CZ, 0.16), h = late ? 0.2 : 0.16, w = 0.21, d = 0.27, X = w / 2, Z = d / 2, dark = dk(wall, 0.8);
  g.shell('b', w + 0.06, 0.09, d + 0.06, 0, -0.07, 0, dark); g.shell('b', w, h, d, 0, 0.02, 0, wall); const r = at(g, 0, 0.02 + h, 0, 0); tiledRoof(r.p, r.X(0, 0), r.base, r.Z(0, 0), d, w, late ? 0.18 : 0.14, roof, wall, g.ry + PI / 2, 4, 0.02);
  g.plate(0.075, 0.1, 0.008, 0, 0.02, Z, dark); g.plate(0.055, 0.085, 0.012, 0, 0.02, Z, 0x6a4a34); g.add(new THREE.CircleGeometry(0.0375, 8, 0, PI), 0, 0.12, Z + 0.006, dark); g.add(new THREE.CircleGeometry(0.0275, 8, 0, PI), 0, 0.105, Z + 0.0135, 0x6a4a34);
  g.add(new THREE.CircleGeometry(late ? 0.036 : 0.02, 8), 0, h + (late ? 0.045 : 0.035), Z + 0.004, late ? 0x8ac8f0 : LIT, true); if (late) for (let k = 0; k < 3; k++) g.add(new THREE.PlaneGeometry(0.006, 0.072), 0, h + 0.045, Z + 0.006, dark, false, (k * PI) / 3);
  for (const s of [-1, 1]) for (const u of late ? [-0.08, 0, 0.08] : [-0.05, 0.05]) { const q = g.sub(s * X, u, (s * PI) / 2); q.plate(0.036, 0.08, 0.006, 0, 0.055, 0, dark); q.plate(0.024, 0.07, 0.008, 0, 0.06, 0, late ? [0xf2b84a, 0x8ac8f0, 0xe87a5a][Math.round(u * 12) + 1] : LIT, true); if (late) q.shell('bd', 0.02, h * 0.8, 0.03, 0.04, 0.02, 0.014, dark); }
  // le clocheton, sa cloche qui se balance
  const by = 0.02 + h + (late ? 0.13 : 0.1), bz = Z - 0.04; for (const s of [-1, 1]) g.box(0.016, 0.1, 0.03, s * 0.034, by, bz, wall); if (late) { g.wall(0, 0.056, 0.2, 4, 0, by + 0.1, bz, roof); g.ball(0.01, 0, by + 0.31, bz, GOLD); } else g.gable(0.1, 0.045, 0.05, 0, by + 0.1, bz, roof);
  const P: V3 = [0, by + 0.088, bz], piv = g.w(...P), q = g.on(K.sway(piv, [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.35, 1.1), piv); q.cone(0.024, 0.045, 7, 0, by + 0.035, bz, 0xb8863a); q.wall(0.027, 0.027, 0.006, 7, 0, by + 0.035, bz, dk(0xb8863a, 0.8));
}
/** L'escalier de la butte, de l'allée à la porte de la chapelle */
function steps(f: Lean, c: number) { for (let k = 0; k < 8; k++) { const t = k / 7, x = 0.42 - t * 0.17, z = 0.05 - t * 0.33; f.box(0.13, 0.05, 0.062, x, Math.max(0, hill(x, z) - 0.022), z, dk(c, 0.92 + (k % 2) * 0.1), false, 0, 0.35 - t * 0.2); } }
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0x5a6a80, 0xb8593a, 0x6a5a4a][v], WALL = 0xcfc4ae;
  mound(f, 0x7aa04e); alley(f, 0xc8b48e, 0xb0a894, 7); door(f, 2); steps(f, 0xb8ae9a); chapel(f, K, WALL, ROOF, false); meadow(f, 50, [WHITE, 0xffd24a, 0xb07ad8]); robin(f, 0.5, 0.21, 0.68, 0.5); robin(f, -0.55, 0.095, 0.95, -0.8, 0x4a5a78, 0xf0c050);
  oak(f, 0.62, 0.042, [[-0.01, 0.6, 0, 0.17], [-0.17, 0.46, 0.05, 0.13], [0.11, 0.5, -0.1, 0.13], [-0.06, 0.45, 0.15, 0.12], [-0.08, 0.45, -0.15, 0.13]], [0x5f8f40, 0x6fa24a, 0x528038]);
  for (let k = 0; k < 9; k++) { const a = 1.2 + k * 0.5, [x, z] = E(a, 1.04); boulder(f, x, 0.016, z, 0.038 + H(k, 9) * 0.014, dk(STONE, 0.8 + H(k, 10) * 0.2)); }
  // les stèles des métiers : le tailleur, le maçon, le boulanger, le serrurier, le pêcheur
  trade(f, 0.52, 0.34, -0.1, 0); trade(f, 0.8, 0.26, -0.22, 1, 0xc4b8a2); trade(f, 0.5, 0.68, -0.05, 2, 0xc4b8a2); trade(f, -0.72, 0.16, 0.5, 3); trade(f, -0.84, 0.56, 0.65, 4, 0xc4b8a2);
  // l'apprenti apporte un pain à son maître, deux moutons tondent l'herbe
  { const g = folk(K, f, 0.68, 0.84, -2.45, 0xe8e0d0, { hat: 'cap', hatColor: WHITE, legs: 0x6a5a4a, L: [-0.03, 0.1, 0.065], R: [0.03, 0.1, 0.065] }); g.ball(0.036, 0, 0.118, 0.07, 0xd8964a, false, 1.2, 0.6, 0.8); }
  for (const [x, z, r] of [[0.9, 0.56, 2.3], [-0.72, -0.42, 0.4]]) { const g = f.sub(x, z, r); g.ball(0.05, 0, 0.066, 0, 0xf0ece0, false, 1.3, 0.85, 0.9, 1); g.box(0.034, 0.03, 0.026, 0.07, 0.034, 0, 0x4a4038); for (const s of [-1, 1]) for (const u of [-0.035, 0.035]) g.shell('tb', 0.01, 0.036, 0.01, u, 0, s * 0.02, 0x4a4038); }
  // la lanterne des morts, allumée toute la nuit
  { const g = f.sub(0.84, -0.28); g.cup(0.12, 0.14, 0.03, 8, 0, 0, 0, dk(WALL, 0.85)); g.cup(0.09, 0.1, 0.03, 8, 0, 0.03, 0, WALL); g.wall(0.04, 0.05, 0.42, 8, 0, 0.06, 0, WALL); g.cyl(0.062, 0.05, 0.02, 8, 0, 0.48, 0, dk(WALL, 0.9)); g.wall(0.036, 0.036, 0.09, 8, 0, 0.5, 0, 0xffc870, true); for (let k = 0; k < 4; k++) g.box(0.014, 0.09, 0.014, Math.sin(k * 1.57 + 0.78) * 0.045, 0.5, Math.cos(k * 1.57 + 0.78) * 0.045, WALL); g.cone(0.066, 0.14, 8, 0, 0.59, 0, dk(WALL, 0.9)); }
  // le gardien vient l'allumer, au bout de sa perche
  { const g = folk(K, f, 0.66, -0.12, 2.3, 0x5a6a48, { skirt: 0x4a5a3c, hat: 'brim', hatColor: 0xb89a5a, beard: [0x9a8a78, 0.02], L: [-0.012, 0.14, 0.07], R: [0.03, 0.1, 0.05] }); g.tube([0.036, 0.07, 0.03], [-0.03, 0.42, 0.17], 0.0045, C.wood, false, 4); g.wall(0, 0.009, 0.026, 4, -0.03, 0.42, 0.17, 0xffb84a, true); }
  // le vieux couple sur le banc ; le muret de pierres sèches et le portillon
  const b = bench(f); folk(K, b, -0.05, 0, 0, 0x6a5a7a, { sit: true, y: 0.058, skirt: 0x6a5a7a, long: true, hair: 0xd8d4cc, L: [-0.03, 0.1, 0.05], R: [0.045, 0.1, 0.03] }); folk(K, b, 0.045, 0, 0, 0x7a6a44, { sit: true, y: 0.058, hat: 'brim', hatColor: 0x8a7a50, beard: [0xd8d4cc, 0.03], L: [-0.045, 0.1, 0.03], R: [0.03, 0.1, 0.05] });
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = s * (0.31 + k * 0.125); f.shell('b', 0.12, 0.07 + H(k, 20 + s) * 0.03, 0.065, x, 0, 0.955 - H(k, 22 + s) * 0.01, dk(STONE, 0.86 + H(k, 24 + s) * 0.24), false, 0, (H(k, 26) - 0.5) * 0.14); }
  for (const s of [-1, 1]) f.box(0.03, 0.2, 0.03, s * 0.22, 0, 0.93, C.darkwood); { const g = at(f, 0, 0.2, 0.93); tiledRoof(p, g.X(0, 0), g.base, g.Z(0, 0), 0.52, 0.14, 0.07, ROOF, C.darkwood, 0, 2, 0.012); }
}

// ---------- Âge industriel : le journal ----------

/** Une pierre tombale arrondie, son lit de fleurs */
function headstone(f: Lean, x: number, z: number, ry: number, c: number, seed: number, cols: number[] = FLOWERS, n = 9): Lean {
  const g = f.sub(x, z, ry); g.shell('b', 0.115, 0.11, 0.034, 0, 0, 0, c); g.add(new THREE.CylinderGeometry(0.0575, 0.0575, 0.034, 10, 1, false, 0, PI).rotateX(-PI / 2).rotateZ(-PI / 2), 0, 0.11, 0, c); for (const y of [0.1, 0.078, 0.056]) g.plate(y > 0.09 ? 0.06 : 0.045, 0.008, 0.002, 0, y, 0.018, dk(c, 0.62));
  g.box(0.13, 0.016, 0.2, 0, 0, 0.12, dk(c, 0.85)); g.box(0.106, 0.02, 0.176, 0, 0, 0.12, 0x6a5038); bloom(g, 0, 0.016, 0.12, n, 0.07, seed, cols); return g;
}
/** Grille de fer : un panneau de (x0, z0) à (x1, z1), ses barreaux et ses deux lisses */
function grille(f: Lean, x0: number, z0: number, x1: number, z1: number, n: number, h = 0.17) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), u = (dx / L) * 0.004, w = (dz / L) * 0.004, V = (t: number, y: number, s: number): V3 => f.w(x0 + dx * t + u * s, y, z0 + dz * t + w * s);
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; quad(f.p, V(t, 0, -1), V(t, 0, 1), V(t, h, 0.6), V(t, h, -0.6), 0x2a2c30, false, true); } for (const y of [0.03, h - 0.035]) quad(f.p, V(0, y, 0), V(1, y, 0), V(1, y + 0.012, 0), V(0, y + 0.012, 0), 0x2a2c30, false, true);
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), LEAF = [[0xe0a030, 0xd07a28, 0xeabc48, 0xc85f2a], [0xd86a34, 0xc04a30, 0xe89040, 0xb8402c], [0xe6c040, 0xd0a02e, 0xf0d868, 0xbc8a2a]][v], SLATE = 0x4e5a70, WALL = 0xd4c8b0;
  mound(f, 0x7c9a4a); alley(f, 0xcabfa6, null, 9, 0.16); door(f, 3); steps(f, 0xbcb2a0); chapel(f, K, WALL, SLATE, true); meadow(f, 60, [0xf0a040, WHITE, 0xd86a8a], 5);
  oak(f, 0.9, 0.074, [[0.0, 0.9, 0, 0.25], [-0.32, 0.64, 0.06, 0.21], [0.24, 0.78, -0.17, 0.2], [-0.13, 0.64, 0.29, 0.2], [-0.16, 0.66, -0.25, 0.2], [0.17, 0.86, 0.14, 0.18], [-0.25, 0.86, -0.08, 0.19], [-0.36, 0.72, 0.28, 0.15]], LEAF, -0.03);
  // les feuilles tombées, et le jardinier qui les ramasse avec un petit
  for (let k = 0; k < 46; k++) { const a = H(k, 31) * 6.3, d = 0.45 + H(k, 32) * 0.62, x = -0.2 + Math.sin(a) * d, z = -0.35 + Math.cos(a) * d * 1.3; if (Math.abs(x) > 0.96 || Math.abs(z) > 0.94) continue; f.add(new THREE.CircleGeometry(0.017, 4).scale(1, 1.5, 1).rotateX(-PI / 2), x, hill(x, z) + 0.006, z, LEAF[k % 4], false, 0, 0, k); }
  { const x = 0.74, z = 0.74; f.add(new THREE.SphereGeometry(0.1, 8, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.6, 1), x, 0, z, LEAF[0]); for (let k = 0; k < 12; k++) f.add(new THREE.CircleGeometry(0.018, 4), x + (H(k, 41) - 0.5) * 0.16, 0.025 + H(k, 42) * 0.035, z + 0.03 + H(k, 43) * 0.05, LEAF[(k + 1) % 4], false, k, -0.9); const g = folk(K, f, x + 0.12, z - 0.13, -0.75, 0x4a5a48, { hat: 'cap', hatColor: 0x3a3a38, beard: [0x8a8078, 0.02], L: [-0.02, 0.09, 0.07], R: [0.03, 0.13, 0.04] }); g.tube([0.035, 0.17, 0.02], [-0.03, 0.015, 0.14], 0.005, C.wood, false, 4); g.box(0.07, 0.012, 0.012, -0.03, 0.008, 0.142, IRON, false, 0, -0.3); folk(K, at(f, 0.62, 0, 0.84, 0.9, 0.68), 0, 0, 0, 0xc84a3e, { legs: 0x3a4456, hat: 'cap', hatColor: 0xe0b040, L: [-0.06, 0.24, 0.03], R: [0.06, 0.24, 0.03] }); for (let k = 0; k < 7; k++) { const q = LEAF[k % 4]; f.add(new THREE.OctahedronGeometry(0.013).scale(1, 0.35, 1), 0.63 + (H(k, 44) - 0.5) * 0.16, 0.17 + H(k, 45) * 0.1, 0.84 + (H(k, 46) - 0.5) * 0.14, q, false, k); } }
  // sur le banc : il lui lit le journal, sa canne à côté ; la pierre blanche est la sienne à elle, ses roses fraîches
  { const b = bench(f), g = folk(K, b, 0.05, 0, -0.35, 0x3a4456, { sit: true, y: 0.058, hat: 'top', hatColor: 0x2c2e34, hair: 0xe4e0d8, beard: [0xe4e0d8, 0.024, 0.034], legs: 0x4a4a52, L: [-0.062, 0.115, 0.07], R: [0.062, 0.115, 0.07] });
    for (const s of [-1, 1]) { const V = (u: number, y: number, z: number) => g.w(s * u, y, z), q = [V(0, 0.082, 0.088), V(0.078, 0.086, 0.066), V(0.078, 0.176, 0.05), V(0, 0.172, 0.072)]; quad(p, q[0], q[1], q[2], q[3], 0xf8f5ea, false, true); for (const y of [0.1, 0.116, 0.132]) { const n = [V(0.012, y, 0.0875 - (y - 0.082) * 0.18), V(0.066, y, 0.0725 - (y - 0.082) * 0.18), V(0.066, y + 0.006, 0.0715 - (y - 0.082) * 0.18), V(0.012, y + 0.006, 0.0865 - (y - 0.082) * 0.18)]; quad(p, n[0], n[1], n[2], n[3], 0x8a8a88, false, true); } }
    b.tube([0.14, 0, 0.05], [0.12, 0.13, 0.015], 0.005, 0x5a3a24, false, 4); b.box(0.09, 0.006, 0.05, -0.085, 0.058, 0, 0xd86a5a); for (const x of [-0.105, -0.065]) b.wall(0.012, 0.01, 0.018, 6, x, 0.064, 0, WHITE); }
  headstone(f, -0.65, 0.745, 1.2, 0xfaf7f0, 51, [0xf25c7a, 0xe03a54, 0xff9ab0], 16); robin(f, -0.65, 0.167, 0.745, 1.5);
  // le chien couché sur la tombe de son maître : on lui a mis une gamelle et une couverture
  { const g = headstone(f, 0.58, 0.28, -0.1, 0xa8a49c, 52, FLOWERS, 4); g.box(0.12, 0.012, 0.11, 0, 0.02, 0.13, 0xa8443a); g.box(0.075, 0.034, 0.045, -0.004, 0.032, 0.13, 0x9a6a3e, false, 0, -0.15); g.box(0.032, 0.03, 0.032, 0.05, 0.034, 0.142, 0x9a6a3e); g.box(0.018, 0.014, 0.018, 0.071, 0.034, 0.148, 0x5a3a24); for (const s of [-1, 1]) g.box(0.012, 0.022, 0.007, 0.046, 0.042, 0.142 + s * 0.018, 0x5a3a24); g.box(0.04, 0.01, 0.01, -0.05, 0.032, 0.15, 0x9a6a3e, false, 0, -0.5); g.cup(0.024, 0.02, 0.014, 8, 0.11, 0, 0.17, 0x7a98b4); }
  headstone(f, 0.86, 0.24, -0.2, 0xc4beb0, 53); headstone(f, -0.84, 0.14, 0.7, 0xb4aea2, 54);
  // la grille, ses piliers, le portail grand ouvert ; les réverbères
  for (const s of [-1, 1]) { grille(f, s * 0.29, 0.965, s * 0.97, 0.965, 11); grille(f, s * 0.97, 0.965, s * 0.97, -0.05, 15); for (const [x, z, h] of [[s * 0.26, 0.955, 0.24], [s * 0.965, 0.955, 0.2], [s * 0.965, -0.08, 0.2]]) { f.box(0.06, h, 0.06, x, 0, z, WALL); f.wall(0, 0.05, 0.04, 4, x, h, z, dk(WALL, 0.86)); } grille(f, s * 0.235, 0.945, s * 0.2, 0.74, 5, 0.19); lampPost(f, s < 0 ? -0.46 : 0.74, s < 0 ? 0.24 : 0.03, 0.32, 0x2a2c30, LIT); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI, b = ((k + 1) / 6) * PI; f.tube([-Math.cos(a) * 0.26, 0.27 + Math.sin(a) * 0.13, 0.955], [-Math.cos(b) * 0.26, 0.27 + Math.sin(b) * 0.13, 0.955], 0.006, 0x2a2c30, false, 4); } f.tube([0, 0.4, 0.955], [0, 0.36, 0.955], 0.004, 0x2a2c30, false, 3); f.box(0.034, 0.045, 0.034, 0, 0.315, 0.955, LIT, true); f.cone(0.03, 0.022, 4, 0, 0.36, 0.955, 0x2a2c30);
}

// ---------- Époque moderne : les noms ----------

/** Le ruban de pierre noire : le mur des noms, qui part à droite de la porte et monte en s'enroulant autour du tertre */
const RIB = (t: number): { a: number; d: number } => ({ a: 0.5 + t * (PI * 2 + 0.35), d: 1.1 - t * 0.5 });
function ribbon(f: Lean, n: number, names: boolean) {
  const V = (t: number, o: number, y: number): V3 => { const { a, d } = RIB(t), [x, z] = E(a, d + o); return f.w(x, Math.max(0, hill(...E(a, d))) + y, z); }, h = (t: number) => 0.17 * Math.min(1, 0.35 + t * 8, 0.3 + (1 - t) * 7), W = 0.035;
  for (let k = 0; k < n; k++) {
    const t = k / n, u = (k + 1) / n, c = k % 3 ? 0x2e3238 : 0x363b42; quad(f.p, V(t, 0, -0.05), V(u, 0, -0.05), V(u, 0, h(u)), V(t, 0, h(t)), c); quad(f.p, V(u, -W, -0.02), V(t, -W, -0.02), V(t, -W, h(t)), V(u, -W, h(u)), 0x3c424a); quad(f.p, V(t, 0, h(t)), V(u, 0, h(u)), V(u, -W, h(u)), V(t, -W, h(t)), 0x59616b);
    quad(f.p, V(t, 0.13, 0.004), V(u, 0.13, 0.004), V(u, 0, 0.004), V(t, 0, 0.004), k % 2 ? 0xe2ddd0 : 0xd6d0c2);
    if (names && k > 1 && k < n - 1) for (let r = 0; r < 4; r++) { const m = (t + u) / 2, s = (u - t) * (0.24 + H(k + r * 17, 5) * 0.16), y = 0.03 + r * 0.032; quad(f.p, V(m - s, 0.003, y), V(m + s, 0.003, y), V(m + s, 0.003, y + 0.01), V(m - s, 0.003, y + 0.01), 0xd8c890, H(k + r * 7, 6) > 0.72); }
  }
  // la fin du ruban, et une ligne de lumière à son pied
  { const q = [V(1, 0, -0.05), V(1, -W, -0.05), V(1, -W, h(1)), V(1, 0, h(1))]; quad(f.p, q[0], q[1], q[2], q[3], 0x59616b, false, true); }
}
/** Cerisier en fleurs */
function cherry(f: Lean, x: number, z: number, h: number, c: number) { limb(f, [x, 0, z], [x + 0.02, h * 0.55, z], 0.02, 0.013, 0x5a4038, 5); for (const [u, y, w, r] of [[0.02, 1, 0, 0.11], [-0.075, 0.82, 0.03, 0.08], [0.1, 0.84, -0.02, 0.085], [0.02, 0.8, 0.08, 0.075]]) { limb(f, [x + 0.02, h * 0.5, z], [x + u, h * y - 0.02, z + w], 0.01, 0.005, 0x5a4038, 4); f.ball(r, x + u, h * y, z + w, dk(c, 0.92 + y * 0.1), false, 1, 0.75, 1, r > 0.1 ? 1 : 0); } }
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), PINK = [0xf4a8bc, 0xf8d0da, 0xf2b8a0][v], COAT = [0xd8553a, 0x3a7ab8, 0xe0a030][v];
  mound(f, 0x8ab25a); ribbon(f, 34, true); door(f, 4); alley(f, 0xd8d2c4, 0xe6e1d6, 11); meadow(f, 70, [WHITE, PINK, 0xffe07a], 9, true); for (const [x, z, a] of [[-0.3, 0.42, 2.6], [-0.27, 0.52, 3.4], [-0.33, 0.6, 1.4]]) pigeon(f, x, 0, z, a);
  // le vieux chêne : ses branches trop lourdes reposent sur des béquilles
  oak(f, 0.74, 0.07, [[0.02, 0.72, 0, 0.18], [-0.3, 0.46, 0.08, 0.16], [0.14, 0.58, -0.18, 0.14], [-0.14, 0.42, 0.27, 0.13], [-0.16, 0.56, -0.2, 0.15]], [0x7a9a4a, 0x8aa858, 0x6a8a40], 0.02);
  for (const [x, z, y] of [[OX - 0.29, OZ + 0.08, 0.36], [OX - 0.13, OZ + 0.26, 0.33], [OX + 0.13, OZ - 0.17, 0.46]]) { const g = hill(x, z), t = hill(OX, OZ) + y; f.tube([x, g - 0.02, z], [x, t - 0.04, z], 0.01, 0xd8b888, false, 5); for (const s of [-1, 1]) f.tube([x, t - 0.045, z], [x + s * 0.03, t + 0.01, z], 0.008, 0xd8b888, false, 4); }
  // la cloche de la chapelle, gardée dans une arche mince
  { const y = MH * 0.78, g = at(f, CX, y, CZ, 0.25); for (const s of [-1, 1]) tilted(g, s * 0.1, -0.04, 0, 0, s * 0.2, (q) => q.box(0.026, 0.43, 0.06, 0, 0, 0, 0xf0ece2)); const P: V3 = [0, 0.34, 0], piv = g.w(...P), q = g.on(K.sway(piv, [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.28, 0.9), piv); q.wall(0.006, 0.006, 0.05, 4, 0, 0.29, 0, IRON); q.cone(0.05, 0.075, 8, 0, 0.215, 0, 0xc8943c); q.wall(0.044, 0.054, 0.02, 8, 0, 0.2, 0, 0xc8943c); q.ball(0.013, 0, 0.198, 0, 0x7a5a28); }
  // la petite, sur les épaules, décalque le nom de son grand-père ; deux autres mains sur le mur
  { const g = folk(K, f, 0.52, 0.12, -2.52, 0x4a6a8a, { legs: 0x3a4456, L: [-0.03, 0.17, 0.05], R: [0.03, 0.17, 0.05] }); const e = at(g, 0, 0.13, -0.012, 0, 0.78); folk(K, e, 0, 0, 0, COAT, { sit: true, y: 0.07, long: true, legs: 0x6a5a8a, L: [-0.035, 0.15, 0.09], R: [0.035, 0.17, 0.09] }); quad(p, e.w(-0.06, 0.1, 0.1), e.w(0.06, 0.1, 0.1), e.w(0.06, 0.2, 0.094), e.w(-0.06, 0.2, 0.094), WHITE, false, true); }
  folk(K, f, 0.72, -0.14, -2.0, 0x8a6a9a, { skirt: 0x5a4a6a, long: true, hair: 0xd8d4cc, R: [0.03, 0.14, 0.085] }); pot(f, 0.7, 0.02, 61, WHITE); pot(f, 0.4, 0.14, 62, WHITE);
  // le miroir d'eau et ses lanternes de papier
  { const x = 0.62, z = 0.6; f.box(0.5, 0.03, 0.4, x, 0, z, 0xe6e1d6); f.p.water(rectWater(0.44, 0.34, 0.02), f.X(x, z), f.base + 0.032, f.Z(x, z), 0x4a8aa8, 0); for (const [u, w, c] of [[-0.14, -0.07, 0xffc870], [0.02, 0.06, 0xffa8a0], [0.13, -0.05, 0xfff0c0], [-0.09, 0.1, 0xffd890], [0.15, 0.1, 0xffb870]] as const) { f.box(0.05, 0.006, 0.05, x + u, 0.034, z + w, C.wood, false, 0, u * 9); f.box(0.036, 0.044, 0.036, x + u, 0.04, z + w, c, true, 0, u * 9); } const g = folk(K, at(f, 0.92, 0, 0.62, -1.57, 0.76), 0, 0, 0, 0x5aa07a, { sit: true, y: 0.03, legs: 0x3a4456, L: [-0.03, 0.05, 0.08], R: [0.03, 0.05, 0.08] }); g.box(0.04, 0.045, 0.04, 0, 0.045, 0.1, 0xffc870, true); }
  { const b = bench(f); folk(K, b, -0.05, 0, 0, 0x7a8a9a, { sit: true, y: 0.058, hair: 0xe4e0d8, bald: true, L: [-0.03, 0.1, 0.05], R: [0.05, 0.1, 0.03] }); const g = folk(K, b, 0.05, 0, 0, 0xc88a9a, { sit: true, y: 0.058, long: true, hair: 0xe4e0d8, skirt: 0x8a6a7a, L: [-0.05, 0.1, 0.03], R: [0.03, 0.1, 0.05] }); g.ball(0.018, 0.03, 0.11, 0.055, 0x6a9a48); bloom(g, 0.03, 0.11, 0.055, 4, 0.018, 71); }
  cherry(f, -0.8, 0.2, 0.42, PINK); cherry(f, 0.84, -0.62, 0.46, PINK); cherry(f, -0.8, 0.8, 0.38, PINK); for (let k = 0; k < 14; k++) f.add(new THREE.CircleGeometry(0.013, 4).rotateX(-PI / 2), [-0.8, 0.84, -0.8][k % 3] + (H(k, 81) - 0.5) * 0.3, 0.003, [0.2, -0.62, 0.8][k % 3] + (H(k, 82) - 0.5) * 0.28, PINK, false, 0, 0, k);
  for (const s of [-1, 1]) for (const z of [0.3, 0.6, 0.9]) { const x = s * (z < 0.7 ? 0.4 : 0.22); if (z === 0.6 && s > 0) continue; f.box(0.024, 0.07, 0.024, x, 0, z, 0x4a5058); f.box(0.026, 0.018, 0.026, x, 0.07, z, LIT, true); }
  for (let k = 0; k < 8; k++) bloom(f, -0.62 + H(k, 91) * 0.34, 0, 0.7 + H(k, 92) * 0.24, 3, 0.05, 100 + k, [WHITE, 0xf8e8a0, PINK]);
}

// ---------- Âge futuriste : les feuilles de lumière ----------

/** Une feuille en losange, la face tournée vers (dx, dy, dz) */
function leaf(g: Lean, x: number, y: number, z: number, dx: number, dy: number, dz: number, s: number, c: number, turn = 0) {
  const n = new THREE.Vector3(dx, dy, dz).normalize(), u = new THREE.Vector3(-n.z, 0, n.x).normalize().negate(), w = new THREE.Vector3().crossVectors(n, u), C1 = Math.cos(turn) * s, S1 = Math.sin(turn) * s;
  const V = (a: number, b: number): V3 => g.w(x + u.x * a + w.x * b, y + u.y * a + w.y * b, z + u.z * a + w.z * b), k = 0.58; quad(g.p, V(-S1, C1), V(-C1 * k, -S1 * k), V(S1, -C1), V(C1 * k, S1 * k), c, 'neon');
}
/** Un nuage de feuilles de lumière : le cœur, et les feuilles dressées tout autour */
function leaves(g: Lean, x: number, y: number, z: number, r: number, n: number, s: number, cols: number[], seed: number) {
  g.ball(r * 0.82, x, y, z, dk(cols[seed % cols.length], 0.72), false, 1, 0.76, 1, 1);
  for (let k = 0; k < n; k++) { const u = 1 - (2 * (k + 0.5)) / n, a = k * 2.4 + seed, m = Math.sqrt(1 - u * u), q = r * (0.9 + H(k, seed) * 0.24), X = Math.sin(a) * m, Z = Math.cos(a) * m; leaf(g, x + X * q, y + u * q * 0.76, z + Z * q, X, u + 0.35, Z, s * (0.8 + H(k, seed + 1) * 0.5), cols[Math.floor(H(k, seed + 3) * cols.length)], (H(k, seed + 2) - 0.5) * 1.6); }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), LV = [[0xffd86a, 0xffb05a, 0xfff0b0, 0x9af0c0], [0x7af0e0, 0x9ad0ff, 0xd8fff4, 0xc8a8ff], [0xffa8c8, 0xffd0a0, 0xfff0e0, 0xc8a0ff]][v], PEARL = 0xf2efe8, TEAL = 0x7af0e0;
  mound(f, 0x82b060); patch(f, 0, 0.6, 0.42, 0.36, 0xe4e0d8, 14, 0.0012, 16, 2.4); alley(f, 0xe4e0d8, PEARL, 13); door(f, 5); meadow(f, 80, [WHITE, LV[2], 0xffd86a]);
  // le vieux tronc, ses branches nues, et sa couronne refaite en lumière : une feuille par personne
  const y = hill(OX, OZ) - 0.02, B: [number, number, number, number][] = [[0.02, 0.88, 0, 0.25], [-0.31, 0.64, 0.06, 0.2], [0.26, 0.74, -0.14, 0.2], [-0.1, 0.62, 0.28, 0.18], [-0.12, 0.66, -0.27, 0.19]];
  limb(f, [OX, y, OZ], [OX, y + 0.36, OZ], 0.076, 0.05, 0x6a5444, 8); for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.3, s = Math.sin(a) * 0.15, w = Math.cos(a) * 0.15; limb(f, [OX + s, hill(OX + s, OZ + w) - 0.01, OZ + w], [OX + s * 0.25, y + 0.14, OZ + w * 0.25], 0.026, 0.034, 0x5e4a3c, 4); }
  B.forEach(([u, h, w, r], i) => { limb(f, [OX, y + 0.32, OZ], [OX + u * 0.6, y + h - r * 0.5, OZ + w * 0.6], 0.036, 0.018, 0x6a5444, 5); for (const s of [-1, 1]) limb(f, [OX + u * 0.55, y + h - r * 0.55, OZ + w * 0.55], [OX + u + s * r * 0.5, y + h + r * 0.25, OZ + w - s * r * 0.3], 0.014, 0.004, 0x7a6250, 4); leaves(f, OX + u, y + h, OZ + w, r, 64, 0.044, LV, 10 + i * 9); });
  // quelques feuilles montent, doucement
  { const P: V3 = [OX, y + 0.8, OZ], w = f.w(...P), g = f.on(K.turn(w, [0, 1, 0], 0.05), w); for (let k = 0; k < 9; k++) { const a = k * 0.72, r = 0.2 + k * 0.022, X = OX + Math.sin(a) * r, Z = OZ + Math.cos(a) * r, Y = y + 1.0 + k * 0.028; g.add(new THREE.CircleGeometry(0.03, 4).scale(0.62, 1, 1).rotateX(-0.6), X, Y, Z, LV[k % 4], 'neon', 0, 0, a); g.add(new THREE.OctahedronGeometry(0.004), X, Y - 0.026, Z, 0x7a6250); } }
  // au sommet, un ancien et une enfant replantent un gland, comme le premier jour
  { const x = 0.2, z = -0.44, h = hill(x, z) - 0.004, A = (u: number, w: number, r: number) => at(f, u, hill(u, w) - 0.002, w, r); f.add(new THREE.SphereGeometry(0.055, 7, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.42, 1), x, h, z, 0x7a5638); limb(f, [x, h, z], [x + 0.005, h + 0.1, z], 0.006, 0.003, 0x8a6a44, 4); for (let k = 0; k < 5; k++) f.ball(0.021, x + Math.sin(k * 2.4) * 0.022, h + 0.075 + k * 0.012, z + Math.cos(k * 2.4) * 0.022, k % 2 ? 0x9ccf4a : 0x7ab83a, false, 1, 0.6, 1);
    folk(K, A(x - 0.12, z + 0.05, 1.5), 0, 0, 0, 0x6a86a8, { skirt: 0x5a7698, hair: 0xe8e4dc, beard: [0xe8e4dc, 0.03, 0.034], L: [-0.03, 0.06, 0.075], R: [0.03, 0.08, 0.07] }); folk(K, at(A(x + 0.12, z + 0.05, -1.75), 0, 0, 0, 0, 0.72), 0, 0, 0, 0xf2b84a, { legs: 0x5a5a7a, long: true, hair: 0x5a3a24, L: [-0.02, 0.055, 0.09], R: [0.02, 0.055, 0.09] }); }
  // l'anneau d'eau claire au pied du tertre, ses galets de lumière
  { const n = 26, V = (a: number, d: number, h: number): V3 => { const [x, z] = E(a, d); return f.w(x, h, z); }; for (let k = 0; k < n; k++) { const a = 0.42 + (k / n) * (PI * 2 - 0.84), b = 0.42 + ((k + 1) / n) * (PI * 2 - 0.84); quad(p, V(a, 1.155, 0), V(b, 1.155, 0), V(b, 1.155, 0.03), V(a, 1.155, 0.03), PEARL); quad(p, V(a, 1.155, 0.03), V(b, 1.155, 0.03), V(b, 1.115, 0.03), V(a, 1.115, 0.03), PEARL); quad(p, V(a, 1.115, 0.012), V(b, 1.115, 0.012), V(b, 0.99, 0.012), V(a, 0.99, 0.012), k % 2 ? 0x5ab8c8 : 0x68c4d0); if (k % 3 === 1) { const [x, z] = E(a, 1.055); f.ball(0.02, x, 0.018, z, LV[k % 4], 'neon', 1, 0.6, 1); } } }
  // sur le banc, elle écoute une feuille ; à droite, on en décroche une à deux
  { const b = bench(f, PEARL), g = folk(K, b, 0, 0, 0, 0x9a7ab8, { sit: true, y: 0.058, long: true, skirt: 0x7a5a98, hair: 0xe4e0d8, L: [-0.03, 0.09, 0.05], R: [0.034, 0.165, 0.03] }); g.add(new THREE.CircleGeometry(0.024, 4).scale(0.62, 1, 1), 0.045, 0.19, 0.032, LV[0], 'neon'); for (let k = 0; k < 3; k++) g.add(new THREE.RingGeometry(0.034 + k * 0.018, 0.038 + k * 0.018, 8, 1, -0.7, 1.4), 0.045, 0.19, 0.03, LV[2], 'neon'); }
  { const g = folk(K, f, 0.62, 0.34, -0.3, 0x4a8a9a, { legs: 0x3a4456, L: [-0.03, 0.16, 0.05], R: [0.03, 0.16, 0.05] }); folk(K, at(g, 0, 0.13, -0.012, 0, 0.72), 0, 0, 0, 0xf07a6a, { sit: true, y: 0.07, legs: 0x5a5a7a, L: [-0.035, 0.12, 0.05], R: [0.05, 0.25, 0.04] }); g.add(new THREE.CircleGeometry(0.036, 4).scale(0.62, 1, 1), 0.04, 0.35, 0.02, LV[1], 'neon'); }
  folk(K, f, 0.82, 0.44, -0.9, 0xe0a870, { long: true, skirt: 0xc88a5a, L: [-0.045, 0.12, 0.05] });
  // des pierres couchées, une feuille debout sur chacune ; des herbes blanches, des bornes de nacre à l'entrée
  for (const [x, z, k] of [[0.5, 0.74, 0], [0.76, 0.76, 1], [-0.8, 0.66, 2], [-0.84, 0.3, 3], [-0.62, 0.86, 1], [0.88, 0.1, 2]]) { f.ball(0.07, x, 0.012, z, PEARL, false, 1.1, 0.4, 0.8, 1); f.wall(0.003, 0.003, 0.07, 3, x, 0.03, z, 0xc8ccd0); f.add(new THREE.CircleGeometry(0.034, 4).scale(0.62, 1, 1), x, 0.12, z + 0.004, LV[k], 'neon', 0, 0, 0.5); f.add(new THREE.CircleGeometry(0.034, 4).scale(0.62, 1, 1), x, 0.12, z, LV[k], 'neon', 0, 0, 0.5 + PI); bloom(f, x, 0, z, 6, 0.12, 110 + k * 5 + Math.round(x * 10), [WHITE, 0xe8f4f0, LV[2]]); }
  // le petit jardinier mécanique arrose, sans bruit
  { const g = bot(f, 0.64, 0, 0.91, -2.4, WHITE, TEAL, { L: [-0.03, 0.06, 0.045], R: [0.03, 0.07, 0.05] }); g.wall(0.018, 0.022, 0.034, 7, 0, 0.05, 0.062, 0xe8b04a); g.tube([0, 0.06, 0.075], [0, 0.09, 0.115], 0.005, 0xe8b04a, false, 4); }
  for (const s of [-1, 1]) { f.cup(0.03, 0.042, 0.2, 8, s * 0.32, 0, 0.92, PEARL); f.ball(0.034, s * 0.32, 0.225, 0.92, 0xffe8b0, 'neon', 1, 1, 1, 1); for (const z of [0.22, 0.5, 0.74]) f.add(new THREE.PlaneGeometry(0.012, 0.16).rotateX(-PI / 2), s * 0.165, 0.004, z, TEAL, 'neon'); }
}

// ---------- De loin ----------

function far(q: Parts, age: number, v: number) {
  const f = new Lean(q), y = hill(OX, OZ); mound(f, [0x86a856, 0x7fa653, 0x7aa04e, 0x7c9a4a, 0x8ab25a, 0x82b060][age], 10, [1, 0.72, 0.3, 0]);
  const path = [0xc2a47a, 0xd8c49c, 0xc8b48e, 0xcabfa6, 0xd8d2c4, 0xe4e0d8][age]; patch(f, 0, 0.42, 0.42, 0.36, path, 3, 0.002, 8, 2.4); patch(f, 0, 0.78, 0.15, 0.24, path, 4, 0.002, 4, 5);
  for (const s of [-1, 1]) { f.box(0.08, 0.21, 0.1, s * 0.115, 0, 0.06, STONE); f.box(0.12, 0.28, 0.07, s * 0.285, 0, 0.1, STONE); } f.box(0.38, 0.07, 0.24, 0, 0.21, 0.0, STONE); f.plate(0.15, 0.2, 0.004, 0, 0, 0.0, 0x8a5c34, true); f.box(0.09, 0.055, 0.3, -0.53, 0, 0.5, STONE);
  const T: [number, number, number, number][][] = [[[0, 0.12, 0, 0.05]], [[0, 0.36, 0, 0.15]], [[0, 0.55, 0, 0.22], [-0.12, 0.45, 0.04, 0.17]], [[0.02, 0.78, 0, 0.28], [-0.22, 0.62, 0.05, 0.24], [0.08, 0.66, -0.16, 0.22], [-0.08, 0.6, 0.22, 0.2]], [[0.02, 0.68, 0, 0.21], [-0.28, 0.46, 0.08, 0.17], [-0.05, 0.5, -0.2, 0.18], [-0.12, 0.42, 0.24, 0.14]], [[0.02, 0.82, 0, 0.27], [-0.28, 0.62, 0.06, 0.22], [0.2, 0.68, -0.12, 0.21], [-0.1, 0.6, 0.24, 0.2]]];
  const L = [0x7ab83a, 0x7ab046, 0x5f8f40, [0xd89434, 0xd06a34, 0xdcb43a][v], 0x7a9a4a, [0xffd07a, 0x9aeee4, 0xffbccc][v]][age]; f.wall(0.008 + age * 0.008, 0.012 + age * 0.012, [0.1, 0.3, 0.46, 0.66, 0.58, 0.72][age], 5, OX, y - 0.02, OZ, BARK); for (const [x, h, z, r] of T[age]) f.ball(r, OX + x, y + h, OZ + z, dk(L, 0.92 + h * 0.12), age === 5 ? 'neon' : false, 1, 0.8, 1);
  const folks = (P: [number, number, number][]) => P.forEach(([x, z, c]) => blob(f, x, z, 0, c));
  if (age === 0) { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const [x, z] = E(s * (0.42 + k * 0.32), 1.0); f.shell('b', 0.2, 0.17 - k * 0.045, 0.06, x, 0, z, 0xf2eee4, false, 0, s * (0.42 + k * 0.32)); } for (const [x, z, h] of [[-0.8, -0.44, 0.34], [-0.92, -0.06, 0.28], [-0.88, 0.4, 0.33], [-0.6, 0.84, 0.26], [0.92, -0.3, 0.36], [0.8, -0.78, 0.3]]) f.box(0.11, h, 0.075, x, 0, z, STONE, false, 0, 0.9); menhir(f, 0.68, 0, 0.2, 0.42, 0.27, 0.42, 0.09, STONE); f.plate(0.13, 0.2, 0.004, 0.695, 0.09, 0.25, OCHRE, false, 0, 0.42); f.box(0.09, 0.05, 0.09, -0.7, 0, 0.12, 0xff9a3a, true); folks([[0.55, 0.36, 0x9a7350], [0.42, 0.84, 0xc9a26c]]); blob(f, OX - 0.13, OZ, y, 0xb98a5c); }
  else if (age === 1) { drum(f, 0.29, PI * 2 - 0.29, 9, 1.03, 0, 0.13, MARBLE, 0xf6f2e8); for (const a of [0.85, 1.6, 2.6, 3.6, 4.6, 5.45]) { const [x, z] = E(a, 0.8); f.wall(0, 0.045, 0.34, 4, x, hill(x, z), z, 0x4a7548); } for (const s of [-1, 1]) f.wall(0, 0.045, 0.4, 4, s * 0.42, 0, 0.9, 0x4a7548); f.box(0.4, 0.02, 0.28, 0.63, 0, 0.5, WHITE); folks([[0.4, 0.44, 0xf0e8d4], [0.86, 0.56, 0xd8a050]]); for (const s of [-1, 1]) f.box(0.08, 0.24, 0.08, s * 0.27, 0, 0.92, MARBLE); }
  else if (age === 2 || age === 3) { const w = age === 2 ? 0xcfc4ae : 0xd4c8b0, r = age === 2 ? [0x5a6a80, 0xb8593a, 0x6a5a4a][v] : 0x4e5a70, g = at(f, CX, MH * 0.8, CZ, 0.16), h = age === 2 ? 0.18 : 0.22; g.shell('b', 0.21, h + 0.06, 0.27, 0, -0.06, 0, w); g.sub(0, 0, PI / 2).gable(0.3, age === 2 ? 0.15 : 0.19, 0.24, 0, h, 0, r); g.plate(0.06, 0.09, 0.006, 0, 0.02, 0.135, LIT, true); g.wall(0, 0.05, age === 2 ? 0.1 : 0.24, 4, 0, h + 0.13, 0.09, r);
    if (age === 2) { f.wall(0.045, 0.06, 0.48, 5, 0.84, 0, -0.28, w); f.box(0.07, 0.09, 0.07, 0.84, 0.49, -0.28, 0xffc870, true); f.wall(0, 0.066, 0.14, 5, 0.84, 0.58, -0.28, w); for (const [x, z] of [[0.52, 0.34], [0.8, 0.26], [0.5, 0.68], [-0.72, 0.16], [-0.84, 0.56]]) f.box(0.13, 0.2, 0.036, x, 0, z, 0xb8ae9a); for (const s of [-1, 1]) f.shell('b', 0.72, 0.08, 0.06, s * 0.62, 0, 0.95, STONE); f.gable(0.52, 0.08, 0.16, 0, 0.2, 0.93, r); folks([[0.68, 0.84, 0xe8e0d0]]); }
    else { for (const [x, z, c] of [[-0.65, 0.745, 0xfaf7f0], [0.58, 0.28, 0xa8a49c], [0.86, 0.24, 0xc4beb0], [-0.84, 0.14, 0xb4aea2]]) f.box(0.115, 0.16, 0.036, x, 0, z, c); for (const s of [-1, 1]) { f.box(0.66, 0.012, 0.012, s * 0.63, 0.12, 0.965, 0x2a2c30); f.box(0.012, 0.012, 1.0, s * 0.97, 0.12, 0.46, 0x2a2c30); for (const [x, z] of [[0.26, 0.955], [0.965, 0.955], [0.965, -0.08]]) f.box(0.06, 0.22, 0.06, s * x, 0, z, w); f.box(0.04, 0.05, 0.04, s < 0 ? -0.46 : 0.74, 0.32, s < 0 ? 0.24 : 0.03, LIT, true); f.box(0.016, 0.32, 0.016, s < 0 ? -0.46 : 0.74, 0, s < 0 ? 0.24 : 0.03, 0x2a2c30); } f.box(0.17, 0.07, 0.17, 0.74, 0, 0.74, L); folks([[0.86, 0.61, 0x4a5a48]]); blob(f, -0.53, 0.52, 0.05, 0x3a4456); } }
  else if (age === 4) { ribbon(f, 14, false); f.box(0.5, 0.034, 0.4, 0.62, 0, 0.6, 0x6aa0b8); for (const [x, z, h] of [[-0.8, 0.2, 0.42], [0.84, -0.62, 0.46], [-0.8, 0.8, 0.38]]) { f.wall(0.012, 0.02, h * 0.7, 4, x, 0, z, 0x5a4038); f.ball(0.14, x, h * 0.92, z, [0xf4a8bc, 0xf8d0da, 0xf2b8a0][v], false, 1, 0.75, 1); } const g = at(f, CX, MH * 0.75, CZ, 0.25); g.wall(0.02, 0.15, 0.42, 4, 0, 0, 0, 0xf0ece2); folks([[0.52, 0.12, 0x4a6a8a], [0.72, -0.14, 0x8a6a9a]]); blob(f, -0.53, 0.5, 0.05, 0xc88a9a); }
  else { for (let k = 0; k < 9; k++) { const a = 0.42 + (k / 9) * (PI * 2 - 0.84), b = 0.42 + ((k + 1) / 9) * (PI * 2 - 0.84), V = (t: number, d: number): V3 => { const [x, z] = E(t, d); return f.w(x, 0.014, z); }; quad(q, V(a, 1.15), V(b, 1.15), V(b, 0.98), V(a, 0.98), 0x5ab8c8); } for (const s of [-1, 1]) { f.box(0.05, 0.2, 0.05, s * 0.32, 0, 0.92, 0xf2efe8); f.box(0.05, 0.05, 0.05, s * 0.32, 0.2, 0.92, 0xffe8b0, 'neon'); } for (const [x, z] of [[0.5, 0.74], [0.76, 0.76], [-0.8, 0.66], [-0.84, 0.3]]) f.box(0.04, 0.07, 0.01, x, 0.08, z, L, 'neon'); folks([[0.62, 0.34, 0x4a8a9a], [0.82, 0.44, 0xe0a870]]); blob(f, -0.53, 0.5, 0.05, 0x9a7ab8); blob(f, 0.08, -0.39, hill(0.08, -0.39), 0x6a86a8); }
}

export function cemeteryModel(p: Parts, age: number, K: ModelKit, v: number) {
  const a = Math.max(0, Math.min(5, age)), k = v % 3; [age0, age1, age2, age3, age4, age5][a](p, K, k); if (K.far) far(K.far(), a, k);
}
