import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, ROPE, H, dk, blob } from './maquette';
import { flames, limb, pebble } from './fire';
import { clan, dirt, lying, still, tuft } from './health';
import { hound } from './police';
import { at } from './well';
import { tilted } from './stable';

/**
 * Le tailleur de silex (`workshop`, 2 × 2, âge 0) façon maquette (lot 10, 24 déc. 2026), de -1 à 1, façade vers +z : la plus
 * grande hache du monde. Elle est restée plantée dans son rocher et personne n'arrive à la retirer. Trois hommes s'y pendent
 * l'un à l'autre, trois autres tirent sur la corde, la file attend son tour (le costaud, le maigre, la grand-mère). Le tailleur,
 * lui, a tendu sa peau sur le manche et travaille à l'ombre. Le potier et la forge des âges suivants restent dans models.ts
 * (`workshop`), les bureaux dans office.ts
 */
const BONE = 0xece2c8, STONE = 0xb0a898, OCHRE = 0xb8452c, BARK = 0x8a6444, CUT = 0xd8b888;

/** La hache : le pied de la tête sur le manche, puis `s` le long du manche, `t` vers le tranchant, `w` dans l'épaisseur */
// (la lame est tournée de `YAW` vers le devant à droite, d'où regarde la caméra)
const TILT = 0.34, YAW = 0.36, HX = -0.46, HY = 0.83, HZ = -0.04;
const axe = (s: number, t: number, w = 0): V3 => { const u = Math.cos(TILT) * s + Math.sin(TILT) * t; return [HX + Math.cos(YAW) * u + Math.sin(YAW) * w, HY + Math.sin(TILT) * s - Math.cos(TILT) * t, HZ - Math.sin(YAW) * u + Math.cos(YAW) * w]; };
/** Le rocher : son milieu, sous le tranchant */
const RX = -0.31, RZ = -0.1;
/** Contour de la tête, du talon au tranchant */
const HEAD: [number, number][] = [[-0.1, -0.29], [0.1, -0.29], [0.15, -0.12], [0.16, 0.06], [0.24, 0.24], [0.38, 0.36], [0.27, 0.5], [0, 0.57], [-0.27, 0.5], [-0.38, 0.36], [-0.24, 0.24], [-0.16, 0.06], [-0.15, -0.12]];
/** La tête taillée à grands éclats : deux faces bombées, chaque éclat à sa teinte, le tranchant poli plus clair */
function flint(f: Lean, c: number, edge: number, lite = false) {
  const n = HEAD.length, tri = (a: V3, b: V3, d: V3, k: number, s: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute((s < 0 ? [a, b, d] : [a, d, b]).flatMap((q) => f.w(...q)), 3)); f.p.add(g, 0, 0, 0, k > 2 ? edge : dk(c, k)); };
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const A = HEAD[i], B = HEAD[(i + 1) % n], keen = i > 4 && i < 9, mid = (q: [number, number], k: number): V3 => axe(q[0] * k, 0.03 + (q[1] - 0.03) * k, s * 0.075), M: V3 = axe(0, 0.04, s * 0.095), a = axe(...A), b = axe(...B), k1 = keen ? 3 : 0.8 + H(i, 61 + s) * 0.42, k2 = 0.84 + H(i, 71 + s) * 0.36;
    if (lite) { tri(a, b, M, keen ? 3 : 0.92 + (i % 3) * 0.1, s); continue; }
    const deep = (j: number) => (j > 3 && j < 10 ? 0.7 : 0.6) + H(j, 81) * 0.1, q = mid(A, deep(i)), r = mid(B, deep((i + 1) % n));
    tri(a, b, r, k1, s); tri(a, r, q, keen ? 3 : k1 * 1.08, s); tri(q, r, M, k2, s);
  }
}
/** Le rocher fendu : des pans irréguliers, le dessus plat ; rend le point du pan `k` de l'étage `i`, pour y peindre */
function split(f: Lean, x: number, z: number, c: number, seg: number) {
  const R = [[0.45, 0], [0.47, 0.12], [0.38, 0.28]], P = (i: number, k: number): V3 => { const n = ((k % seg) + seg) % seg, a = (n / seg) * PI * 2 + 0.1, j = 0.9 + H(n + i * 20, 91) * 0.18; return [x + Math.sin(a) * R[i][0] * j * 1.08, R[i][1] * (i ? 0.88 + H(n + i * 20, 92) * 0.22 : 1), z + Math.cos(a) * R[i][0] * j * 0.88]; };
  for (let k = 0; k < seg; k++) {
    for (const i of [0, 1]) quad(f.p, f.w(...P(i, k)), f.w(...P(i, k + 1)), f.w(...P(i + 1, k + 1)), f.w(...P(i + 1, k)), dk(c, 0.84 + H(k + i * 9, 93) * 0.24));
    quad(f.p, f.w(...P(2, k)), f.w(...P(2, k + 1)), f.w(x, 0.31, z), f.w(x, 0.31, z), dk(c, 1.04 + H(k, 94) * 0.12));
  }
  return (i: number, k: number, u: number, t: number): V3 => { const q = [P(i, k), P(i, k + 1), P(i + 1, k), P(i + 1, k + 1)], m = [0, 1, 2].map((e) => (q[0][e] * (1 - u) + q[1][e] * u) * (1 - t) + (q[2][e] * (1 - u) + q[3][e] * u) * t), L = Math.hypot(m[0] - x, m[2] - z); return [m[0] + ((m[0] - x) / L) * 0.006, m[1] + 0.003, m[2] + ((m[2] - z) / L) * 0.006]; };
}
/** Petite hache emmanchée, couchée ou plantée */
function hatchet(f: Lean, a: V3, b: V3, c: number) {
  limb(f, a, b, 0.0055, 0.0075, BARK, 4); const t = 0.88, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
  f.add(new THREE.OctahedronGeometry(0.024).scale(1.5, 1, 0.45), x, y, z, c, false, 0.3);
}
/** Torche plantée : la perche, la mèche, la flamme */
export function torch(f: Lean, x: number, z: number, h: number, k = 0.45) { limb(f, [x, 0, z], [x + 0.008, h, z], 0.013, 0.012, BARK, 5); f.wall(0.021, 0.013, 0.035, 6, x + 0.008, h - 0.012, z, 0x4a3a2c); flames(f, x + 0.008, h + 0.012, z, k, 3, 2); }

export function toolmakerModel(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), HIDE = [0xd0a478, 0xb88468, 0xdcbc90][v], PAINT = [0xb8452c, 0x3f7a8a, 0xc87a2a][v], FL = [0x8c9ab0, 0xb8844c, 0x78a686][v], EDGE = [0xe4eaf0, 0xf4d8a8, 0xd4f0d8][v], SK = [0xc89870, 0xd8a882, 0xb88660], WD = 0xb48c5e;
  // le sol : la terre battue par les éclats et les pieds, l'herbe tout autour
  for (const [x, z, r] of [[0.3, -0.4, 0.2], [0.32, 0.0, 0.17], [0.56, 0.5, 0.17], [0.58, 0.8, 0.12], [-0.46, 0.62, 0.19], [-0.16, 0.5, 0.16], [-0.86, 0.02, 0.11], [0.68, -0.34, 0.13]]) dirt(f, x, z, r);
  for (const [k, [x, z]] of [[0.92, -0.35], [0.9, 0.36], [0.1, 0.92], [-0.12, 0.76], [-0.9, 0.86], [-0.93, -0.36], [-0.62, -0.86], [-0.1, -0.8], [0.3, 0.56], [0.94, 0.62], [0.8, 0.94], [-0.4, 0.9]].entries()) tuft(f, x, z, k);
  // le rocher fendu, la fente autour du tranchant et ses lézardes, le compte des essais à l'ocre
  const face = split(f, RX, RZ, STONE, 11);
  { const s = new THREE.Shape([[-0.33, 0.0], [-0.22, -0.07], [0, -0.09], [0.22, -0.08], [0.33, -0.01], [0.22, 0.08], [0, 0.09], [-0.2, 0.08]].map(([a, b]) => new THREE.Vector2(a, -b))); f.add(new THREE.ShapeGeometry(s).rotateX(-PI / 2), RX + 0.02, 0.322, RZ - 0.02, 0x4a4238, false, 0, 0, YAW); }
  { const line = (q: V3[]) => q.slice(1).forEach((b, i) => limb(f, q[i], b, 0.012 - i * 0.004, 0.008 - i * 0.003, 0x5a5044, 4)); line([face(1, 1, 0.9, 1), face(1, 1, 0.5, 0.4), face(0, 1, 0.75, 0.85), face(0, 1, 0.6, 0.45)]); line([face(1, 9, 0.2, 1), face(1, 9, 0.5, 0.5), face(1, 9, 0.35, 0.05)]); }
  { const mark = (k: number, t: number, n: number) => { const st = (u0: number, t0: number, u1: number, t1: number, wu: number, wt: number) => quad(p, f.w(...face(1, k, u0 - wu, t0 - wt)), f.w(...face(1, k, u0 + wu, t0 + wt)), f.w(...face(1, k, u1 + wu, t1 + wt)), f.w(...face(1, k, u1 - wu, t1 - wt)), OCHRE, false, true); for (let i = 0; i < Math.min(n, 4); i++) st(0.2 + i * 0.13, t - 0.13, 0.2 + i * 0.13, t + 0.13, 0.018, 0); if (n > 4) st(0.12, t - 0.12, 0.68, t + 0.12, 0, 0.022); }; mark(0, 0.7, 5); mark(10, 0.7, 5); mark(0, 0.32, 5); mark(10, 0.32, 5); mark(1, 0.24, 3); }
  // la hache : la tête, le manche et ses nœuds, les ligatures de corde
  flint(f, FL, EDGE);
  { const s = [-0.17, 0.3, 0.72, 1.06, 1.32], bend = [0, 0.008, -0.012, 0.006, 0]; for (let k = 0; k < 4; k++) limb(f, axe(s[k], bend[k]), axe(s[k + 1], bend[k + 1]), 0.058 - k * 0.004, 0.054 - k * 0.004, dk(WD, 0.95 + (k % 2) * 0.08), 7); }
  for (const s of [-0.17, 1.32]) { const [x, y, z] = axe(s, 0); f.add(new THREE.CircleGeometry(s < 0 ? 0.058 : 0.042, 7).rotateY(s < 0 ? -PI / 2 : PI / 2), x, y, z, CUT, false, TILT, 0, YAW); }
  for (const s of [-0.12, 0.13, 0.17, 0.21, 1.24]) limb(f, axe(s - 0.016, 0), axe(s + 0.016, 0), 0.067, 0.067, dk(ROPE, 0.9 + H(Math.round(s * 100 + 20), 95) * 0.16), 7);
  for (const w of [-0.1, 0.1]) for (const e of [-1, 1]) for (const o of [0, 0.028]) f.tube(axe(-0.13 * e + o, -0.11, w * 0.8), axe(0.13 * e + o, 0.13, w), 0.012, dk(ROPE, 1 - o * 4), false, 4);
  { const [x, y, z] = axe(0.86, -0.045); limb(f, [x, y, z], [x - 0.05, y + 0.07, z + 0.02], 0.016, 0.008, BARK, 4); f.ball(0.016, x - 0.062, y + 0.085, z + 0.022, 0x8ab05a, false, 1.5, 0.6, 1); f.ball(0.012, x - 0.04, y + 0.092, z + 0.014, 0x9ac46a, false, 1.4, 0.6, 1); }
  // (deux bagues peintes, trois plumes et des lanières aux ligatures)
  for (const [s, c] of [[0.44, PAINT], [0.49, 0xf0e4c8], [1.12, PAINT]]) { const e = 0.056 - s * 0.009; limb(f, axe(s - 0.014, 0.001), axe(s + 0.014, 0.001), e, e, c, 7); }
  for (let k = 0; k < 4; k++) { const [x, y, z] = axe(0.14 + k * 0.03, 0.06, 0.03), L = 0.13 + H(k, 108) * 0.06; f.tube([x, y, z], [x, y - L, z + 0.012], 0.0035, ROPE, false, 3); if (k % 2) f.add(new THREE.ConeGeometry(0.014, 0.075, 4).rotateX(PI).scale(1, 1, 0.3), x, y - L - 0.03, z + 0.012, k === 1 ? PAINT : 0xf4eee0); else f.ball(0.013, x, y - L - 0.004, z + 0.012, BONE); }
  // la peau tendue au manche : quatre liens, un seul pan vers l'arrière, une bordure et des mains peintes
  { const S = [0.36, 0.56, 0.78, 1.0], R = S.map((s) => axe(s, 0.085)), B = S.map((s, k): V3 => [axe(s, 0)[0] * 1.06 + 0.03, 0.04 + (k % 3 ? 0.02 : 0), -0.95 + (k % 3 ? 0.03 : 0)]), M = S.map((_, k): V3 => [(R[k][0] + B[k][0]) / 2, (R[k][1] + B[k][1]) / 2 - 0.05 + (k % 2) * 0.012, (R[k][2] + B[k][2]) / 2]);
    for (let k = 0; k < 3; k++) { quad(p, f.w(...R[k + 1]), f.w(...R[k]), f.w(...M[k]), f.w(...M[k + 1]), dk(HIDE, [1, 0.9, 1.06][k]), false, true); quad(p, f.w(...M[k + 1]), f.w(...M[k]), f.w(...B[k]), f.w(...B[k + 1]), dk(HIDE, [0.92, 1.04, 0.95][k]), false, true); }
    for (const [k, s] of S.entries()) { for (const w of [-0.04, 0.04]) f.tube(R[k], axe(s, -0.05, w), 0.006, ROPE, false, 3); limb(f, [B[k][0], 0, B[k][2] - 0.03], [B[k][0], 0.075, B[k][2] - 0.045], 0.009, 0.007, BONE, 4); f.tube(B[k], [B[k][0], 0.06, B[k][2] - 0.04], 0.004, ROPE, false, 3); }
    // (au dos, trois mains à l'ocre)
    for (const [k, t] of [[0, 0.45], [1, 0.7], [2, 0.4]]) { const m = (u: number, q: number): V3 => [0, 1, 2].map((i) => (B[k][i] + (B[k + 1][i] - B[k][i]) * u) * (1 - q) + (M[k][i] + (M[k + 1][i] - M[k][i]) * u) * q + [0, 0.012, -0.018][i]) as V3, r = (u0: number, u1: number, q0: number, q1: number) => quad(p, f.w(...m(u0, q0)), f.w(...m(u1, q0)), f.w(...m(u1, q1)), f.w(...m(u0, q1)), PAINT, false, true); r(0.36, 0.62, t, t + 0.16); for (let i = 0; i < 4; i++) r(0.36 + i * 0.07, 0.41 + i * 0.07, t + 0.16, t + 0.26 + (i % 3 ? 0.03 : 0)); } }
  // le tailleur à l'ombre, sa souche, ses éclats ; il n'a pas levé la tête. L'apprenti qui apporte un rognon
  { const x = 0.34, z = -0.42; f.cyl(0.05, 0.058, 0.055, 7, x, 0, z, 0x9a7650); const g = clan(K, f, x, z, 0.5, 0x8a5a40, { sit: true, y: 0.055, hair: 0xf0e8d8, beard: [0xf0e8d8, 0.055], L: [-0.02, 0.095, 0.062], R: [0.035, 0.155, 0.055], work: { s: 1, amp: 0.45, freq: 1.5, tool: (h, m) => h.add(new THREE.OctahedronGeometry(0.017), m[0], m[1], m[2] + 0.008, 0xe8e0d0) } }); g.add(new THREE.OctahedronGeometry(0.026).scale(0.7, 1.3, 0.5), -0.012, 0.105, 0.074, FL);
    for (let k = 0; k < 30; k++) { const a = H(k, 101) * 6.3, d = 0.07 + H(k, 102) * 0.17; f.add(new THREE.TetrahedronGeometry(0.015 + H(k, 103) * 0.013).scale(1.2, 0.5, 1), x + 0.04 + Math.sin(a) * d, 0.006, z + 0.07 + Math.cos(a) * d * 0.8, dk(FL, 0.85 + H(k, 104) * 0.45), false, 0, 0, a); }
    const b = clan(K, f, 0.12, -0.6, 1.0, HIDE, { step: 0.026, L: [-0.028, 0.13, 0.055], R: [0.028, 0.13, 0.055], hair: 0x7a4a28 }); pebble(b, 0, 0.145, 0.068, 0.04, 0xe8e0d0, 0.8); }
  // ce qu'il fait vraiment : des haches à la taille des gens, sur leur peau et dans une souche ; une cliente repart avec la sienne
  { const g = f.sub(0.4, -0.17, 0.35); g.shell('b', 0.28, 0.008, 0.14, 0, 0, 0, dk(HIDE, 1.1)); for (let k = 0; k < 4; k++) hatchet(g, [-0.1 + k * 0.066, 0.016, 0.058], [-0.1 + k * 0.066, 0.018, -0.045], dk(FL, 0.9 + (k % 2) * 0.25)); }
  { const x = -0.89, z = 0.06; f.cyl(0.05, 0.06, 0.075, 8, x, 0, z, 0x9a7650); f.cyl(0.046, 0.046, 0.003, 8, x, 0.075, z, CUT); hatchet(f, [x + 0.09, 0.2, z + 0.02], [x, 0.085, z], FL); for (let k = 0; k < 5; k++) pebble(f, x + (k % 3) * 0.045 - 0.03, 0.022 + (k > 2 ? 0.035 : 0), z - 0.16 + (k % 2) * 0.05, 0.036, dk(0xe8e0d0, 0.9 + H(k, 105) * 0.12)); }
  { const g = clan(K, f, 0.24, 0.32, 0.5, PAINT, { step: 0.03, R: [0.05, 0.15, 0.055], L: [-0.05, 0.21, 0.02], hair: 0x4a2e1c }); hatchet(g, [0.05, 0.1, 0.055], [0.052, 0.215, 0.06], FL); }
  // la grappe : trois hommes pendus l'un à l'autre au bout du manche, le petit qui saute pour attraper les pieds du dernier
  { const [x, y, z] = axe(1.14, 0.04), piv = f.w(x, y, z), g = f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.1, 0.42), piv), S = still(K);
    for (let k = 0; k < 3; k++) { const y0 = y - 0.236 - k * 0.222; clan(S, g, x, z, 0.75, [HIDE, 0x6e5240, PAINT][k], { y: y0, L: [k ? -0.018 : -0.03, y0 + 0.236, 0.006], R: [k ? 0.018 : 0.03, y0 + 0.236, 0.006], step: k === 2 ? 0.05 : 0.012, skin: SK[k], hair: [0x2a2420, 0xb8683a, 0x7a4a28][k], beard: k === 1 ? [0xb8683a, 0.036] : undefined }); }
    clan(K, at(f, x + 0.03, 0.05, z + 0.03, 0.4, 0.78), 0, 0, 0, 0xe0d2b0, { y: 0, step: 0.03, L: [-0.03, 0.225, 0.02], R: [0.03, 0.235, 0.02], hair: 0xc8743a }); }
  // la corde et ses trois tireurs, arc-boutés, qui ahanent ensemble ; le louveteau tire aussi, au bout ; le quatrième est tombé assis
  { const [x, y, z] = axe(0.98, 0.02), tx = 0.57, d = (q: Parts) => { const h = f.on(q, [0, 0, 0]); h.tube([x, y, z], [tx, 0.17, 0.3], 0.0065, ROPE, false, 4); h.tube([tx, 0.17, 0.3], [tx, 0.12, 0.84], 0.0065, ROPE, false, 4); h.tube([tx, 0.12, 0.84], [tx, 0.075, 0.87], 0.0065, ROPE, false, 4);
      for (let k = 0; k < 3; k++) tilted(h, tx + (k % 2 ? 0.024 : -0.018), 0, 0.42 + k * 0.155, PI / 2, 0.46, (e) => { clan(still(K), e, 0, 0, PI / 2, [0x9a6e4a, HIDE, 0xb8622e][k], { step: 0.04, L: [-0.012, 0.13, 0.075], R: [0.014, 0.125, 0.055], skin: SK[(k + 1) % 3], hair: [0x4a3426, 0x2a2420, 0xc8743a][k], beard: k ? undefined : [0x4a3426, 0.03] }); }); };
    if (K.fan) K.fan(d, f.w(tx, 0, 0.3), [1, 0, 0], 0.035, 0.75, 0, 0); else d(p);
    tilted(f, tx, 0, 0.94, PI / 2, 0.16, (e) => hound(e, 0, 0, 0, 0x8a8f98));
    const g = clan(K, f, 0.34, 0.76, 0.6, 0x8a5a40, { sit: true, y: 0.012, L: [-0.055, 0.02, -0.03], R: [0.02, 0.12, 0.03], hair: 0x2a2420 }); g.box(0.03, 0.012, 0.05, 0, 0, 0.06, SK[1]); }
  // la file : le costaud qui se montre, le maigre qui retrousse des manches qu'il n'a pas, la grand-mère et sa canne
  { const g = clan(K, f.sub(-0.14, 0.52, 0.45, 1.42), 0, 0, 0, 0x5a4034, { L: [-0.074, 0.185, 0.0], R: [0.074, 0.185, 0.0], skin: SK[1], hair: 0x2a2018, beard: [0x2a2018, 0.034, 0.034], work: { s: 1, amp: 0.22, freq: 0.6, axis: [0, 0, 1] } }); g.shell('b', 0.078, 0.036, 0.046, 0, 0.106, 0, SK[1]); for (const s of [-1, 1]) { g.ball(0.0165, s * 0.052, 0.157, 0, SK[1]); g.tube([s * 0.018, 0.142, 0.022], [0, 0.118, 0.024], 0.003, BONE, false, 3); }
    clan(K, f, -0.44, 0.62, 1.1, HIDE, { L: [-0.02, 0.12, 0.045], R: [0.0, 0.1, 0.05], hair: 0xb8683a, skin: SK[0] });
    const o = clan(K, f, -0.64, 0.68, 1.2, 0x8a7a68, { skirt: 0x8a7a68, hair: 0xe8e4dc, L: [-0.03, 0.2, 0.03], R: [0.045, 0.1, 0.045], skin: SK[1] }); o.tube([0.045, 0, 0.055], [0.045, 0.115, 0.045], 0.005, BARK, false, 4); o.ball(0.017, 0, 0.196, -0.018, 0xe8e4dc); }
  // celui qui a déjà essayé : à plat dos, et l'amie qui l'évente avec une fougère
  { f.box(0.1, 0.01, 0.24, -0.84, 0, 0.38, dk(HIDE, 0.85), false, 0, 0.5); lying(f, -0.84, 0.0, 0.38, 0.5 - PI / 2, 0x6e5240, { hair: 0x2a2420 }); clan(K, f, -0.69, 0.42, -1.5, PAINT, { L: [-0.03, 0.1, 0.02], R: [0.03, 0.17, 0.05], hair: 0xc8743a, work: { s: 1, amp: 0.5, freq: 1.2, tool: (h, m) => { for (let k = -1; k < 2; k++) h.add(new THREE.ConeGeometry(0.014, 0.09, 3).rotateX(0.7).rotateZ(k * 0.4), m[0] + k * -0.012, m[1] + 0.035, m[2] + 0.03, dk(0x7aa050, 1 + k * 0.12)); } } }); }
  // la petite, elle, a retiré la sienne : un caillou fendu et sa hachette brandie
  { const g = clan(K, f.sub(-0.3, 0.86, 0.6, 0.8), 0, 0, 0, 0xe0d2b0, { skin: SK[1], hair: 0x7a3f22, L: [-0.05, 0.1, 0.03], R: [0.045, 0.23, 0.01], step: 0.02 }); hatchet(g, [0.045, 0.19, 0.01], [0.055, 0.32, 0.012], FL); for (const s of [-1, 1]) { g.ball(0.013, s * 0.024, 0.18, -0.012, 0x7a3f22); pebble(f, -0.2 + s * 0.026, 0.02, 0.84 - s * 0.012, 0.042, STONE, 0.9); } }
  // l'enfant grimpé sur le talon de la hache, qui voit tout ; le corbeau sur le manche
  { const [x, y, z] = axe(0, -0.29); clan(K, f, x + 0.005, z, 0.7, PAINT, { sit: true, y: y - 0.004, hair: 0x7a4a28, L: [-0.045, y + 0.02, 0.01], R: [0.055, y + 0.17, 0.01], work: { s: 1, amp: 0.35, freq: 1.1, axis: [0, 0, 1] } }); }
  { const [x, y, z] = axe(0.62, -0.05), g = at(f, x, y, z, 0.9); g.ball(0.022, 0, 0.022, 0, 0x2c2c34, false, 0.8, 0.9, 1.4); g.ball(0.013, 0, 0.044, 0.022, 0x2c2c34); g.add(new THREE.ConeGeometry(0.005, 0.02, 4).rotateX(PI / 2), 0, 0.043, 0.042, 0xe0a040); g.box(0.012, 0.004, 0.03, 0, 0.02, -0.036, 0x2c2c34); }
  // la réserve : les manches en fagot, le foyer et ses pierres, deux torches, le levier cassé
  { const g = f.sub(0.86, -0.72, 1.35); for (let k = 0; k < 6; k++) g.add(new THREE.CylinderGeometry(0.014, 0.016, 0.4, 5).rotateZ(PI / 2), 0, 0.016 + (k > 2 ? 0.028 : 0), (k % 3) * 0.034 - 0.034 + (k > 2 ? 0.016 : 0), dk(0xa07850, 0.9 + H(k, 106) * 0.25)); g.shell('b', 0.02, 0.064, 0.13, 0.08, 0, 0, ROPE); }
  for (let k = 0; k < 7; k++) { const a = k * 0.9; pebble(f, 0.28 + Math.sin(a) * 0.075, 0.014, 0.06 + Math.cos(a) * 0.07, 0.027, dk(STONE, 0.75 + H(k, 107) * 0.3)); } flames(f, 0.28, 0.008, 0.06, 0.62, 4, 1); K.smoke(...f.w(0.28, 0.17, 0.06), 0);
  torch(f, 0.92, 0.12, 0.34); torch(f, -0.92, 0.72, 0.34);
  limb(f, [-0.06, 0.012, 0.74], [0.1, 0.02, 0.77], 0.014, 0.012, 0xa07850, 5); limb(f, [0.12, 0.012, 0.8], [0.18, 0.018, 0.72], 0.012, 0.013, 0xa07850, 5); f.wall(0, 0.012, 0.03, 4, 0.1, 0.012, 0.77, CUT);
  for (const [x, z, r] of [[0.44, 0.14, 0.03], [0.9, 0.82, 0.04], [-0.92, -0.82, 0.055], [-0.78, -0.55, 0.045], [-0.94, 0.2, 0.035]]) pebble(f, x, r * 0.35, z, r, STONE);
  for (const [k, [x, z]] of [[0.72, 0.28], [-0.24, 0.88], [-0.88, -0.6], [0.36, 0.94], [0.94, -0.12]].entries()) for (let i = 0; i < 3; i++) { const a = x + (i - 1) * 0.024, b = z + (i % 2) * 0.02; f.wall(0.003, 0.004, 0.032, 3, a, 0, b, 0x7a9a4a); f.add(new THREE.OctahedronGeometry(0.0105), a, 0.037, b, [0xf4f0e0, 0xf2c84b, 0xd8786c][(k + i) % 3]); }
  // l'herbe et la mousse au pied du rocher, une fougère, les os du déjeuner
  for (let k = 0; k < 9; k++) { const a = -2.9 + k * 0.62, x = RX + Math.sin(a) * 0.53, z = RZ + Math.cos(a) * 0.43; f.wall(0, 0.011, 0.06 + H(k, 109) * 0.05, 3, x, -0.004, z, dk(0x86a858, 0.85 + H(k, 110) * 0.3)); f.wall(0, 0.01, 0.045 + H(k, 111) * 0.04, 3, x + 0.018, -0.004, z + 0.008, 0x9ab862); }
  for (let k = 0; k < 7; k++) { const a = k * 0.9; f.add(new THREE.ConeGeometry(0.018, 0.15, 3).translate(0, 0.075, 0).rotateZ(0.75).rotateY(a).scale(1, 1, 1), -0.72, 0, -0.62, dk(0x6f9a48, 0.88 + (k % 3) * 0.12)); }
  for (const [x, z, a] of [[0.42, 0.24, 0.4], [0.47, 0.2, 1.6]]) { f.add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.06, 4).rotateZ(PI / 2), x, 0.008, z, BONE, false, 0, 0, a); for (const s of [-1, 1]) f.ball(0.009, x + s * Math.cos(a) * 0.03, 0.009, z - s * Math.sin(a) * 0.03, BONE); }
  if (K.far) far(K.far(), v);
}

function far(q: Parts, v: number) {
  const f = new Lean(q), HIDE = [0xd0a478, 0xb88468, 0xdcbc90][v], PAINT = [0xb8452c, 0x3f7a8a, 0xc87a2a][v], FL = [0x8c9ab0, 0xb8844c, 0x78a686][v];
  split(f, RX, RZ, STONE, 7); flint(f, FL, [0xe4eaf0, 0xf4d8a8, 0xd4f0d8][v], true); limb(f, axe(-0.17, 0), axe(1.32, 0), 0.058, 0.042, 0xb48c5e, 5); limb(f, axe(-0.12, 0), axe(0.2, 0), 0.07, 0.07, ROPE, 5);
  { const a = axe(0.36, 0.085), b = axe(1.0, 0.085); quad(q, f.w(...b), f.w(...a), f.w(a[0] * 1.06 + 0.03, 0.02, -0.95), f.w(b[0] * 1.06 + 0.03, 0.02, -0.95), HIDE, false, true); }
  for (const [x, z, r] of [[0.3, -0.38, 0.2], [0.54, 0.6, 0.2], [-0.4, 0.6, 0.2]]) f.add(new THREE.CircleGeometry(r, 6).rotateX(-PI / 2), x, 0.003, z, 0xc8a878);
  // (la grappe se balance, elle est déjà là)
  { const [x, y, z] = axe(0.98, 0.02); f.tube([x, y, z], [0.57, 0.17, 0.3], 0.008, ROPE, false, 3); for (let k = 0; k < 3; k++) blob(f, 0.57, 0.48 + k * 0.16, 0, [0x9a6e4a, HIDE, 0xb8622e][k]); }
  blob(f.sub(-0.14, 0.52, 0, 1.42), 0, 0, 0, 0xd8a882); blob(f, -0.44, 0.62, 0, HIDE); blob(f, -0.64, 0.68, 0, 0x8a7a68); blob(f, 0.34, -0.42, 0, 0x8a5a40); blob(f, 0.24, 0.32, 0, PAINT); blob(f, axe(0, -0.29)[0], axe(0, -0.29)[2], axe(0, -0.29)[1], PAINT);
  f.box(0.05, 0.1, 0.05, 0.28, 0, 0.06, 0xffa84a, true); for (const [x, z] of [[0.92, 0.12], [-0.92, 0.72]]) { f.tube([x, 0, z], [x, 0.34, z], 0.014, BARK, false, 3); f.box(0.035, 0.06, 0.035, x, 0.34, z, 0xffb15c, true); }
  f.sub(0.86, -0.72, 1.35).box(0.4, 0.06, 0.1, 0, 0, 0, C.wood);
}
