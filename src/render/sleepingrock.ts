import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, ROPE, H, dk, blob } from './maquette';
import { flames, limb, pebble, up } from './fire';
import { boulder, clan, dirt, lying, tuft } from './health';
import { at } from './well';
import { torch } from './toolmaker';

/**
 * Le pierrier de la Préhistoire (`quarry`, 1 × 1, âge 0) façon maquette (lot 10, 24 déc. 2026), de -0,5 à 0,5, façade vers +z :
 * le rocher qui dort. Le plus beau rocher du pierrier, gris et moussu comme les autres, est un rhinocéros laineux. L'un tape
 * dessus au pic de bois de cerf (`fan`), les traits de coupe sont déjà tracés à l'ocre, le sac du casse-croûte pend à la corne.
 * L'autre vient de voir l'œil s'ouvrir. Un troisième emporte un joli petit caillou qui a, lui aussi, une corne. Les carrières
 * des âges suivants sont dans quarry.ts
 */
const BONE = 0xf0e4c4, WOOD = 0x8a6444, INK = 0x1c1612, SK = [0xc89870, 0xd8a882, 0xb88660];
/** Le rhinocéros couché, du derrière au museau : (où, demi-largeur, hauteur) */
const HULL: [number, number, number][] = [[-0.36, 0.03, 0.05], [-0.33, 0.12, 0.15], [-0.22, 0.19, 0.225], [-0.08, 0.205, 0.235], [0.05, 0.19, 0.285], [0.14, 0.145, 0.24], [0.2, 0.1, 0.17], [0.27, 0.1, 0.17], [0.34, 0.08, 0.13], [0.42, 0.07, 0.105], [0.462, 0.05, 0.07], [0.476, 0.042, 0.002]];
/** Point du dos : la tranche `i`, le tour `t` de 0 (le sol à gauche) à 1 (le sol à droite) */
export const skin = (i: number, t: number, n: number, k = 1): V3 => { const [z, w, h] = HULL[i], e = Math.round(t * n), j = e > 0 && e < n ? 0.95 + H(i * 11 + e, 301) * 0.1 : 1; return [-Math.cos(t * PI) * w * j * k, Math.sin(t * PI) ** 0.72 * h * j * k, z]; };
/** Sa peau de pierre : des pans gris, la mousse sur le dessus */
export function hide(g: Lean, rock: number, moss: number, n: number) {
  for (let i = 0; i + 1 < HULL.length; i++) for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n, top = u > 0.34 && u < 0.66 && i < 6 && H(k + i * 9, 302) < 0.78, c = top ? dk(moss, 0.86 + H(k + i * 7, 303) * 0.26) : dk(rock, 0.84 + H(k + i * 7, 304) * 0.26);
    quad(g.p, g.w(...skin(i + 1, k / n, n)), g.w(...skin(i + 1, (k + 1) / n, n)), g.w(...skin(i, (k + 1) / n, n)), g.w(...skin(i, k / n, n)), c);
  }
}
/** Les deux cornes, celle de devant la plus grande */
export function horns(g: Lean, seg = 6) {
  for (const [a, b, r, s, c] of [[[0, 0.075, 0.415], [0, 0.17, 0.47], 0.036, 0.027, 0xc8b088], [[0, 0.17, 0.47], [0, 0.255, 0.482], 0.027, 0.015, BONE], [[0, 0.255, 0.482], [0, 0.32, 0.465], 0.015, 0.002, 0xfcf4e0], [[0, 0.11, 0.335], [0, 0.185, 0.355], 0.024, 0.003, BONE]] as [V3, V3, number, number, number][]) limb(g, a, b, r, s, c, seg);
}
/** Fleur des champs sur sa tige */
export function flower(f: Lean, x: number, y: number, z: number, h: number, c: number) { f.wall(0.002, 0.003, h, 3, x, y, z, 0x5e8f3e); f.add(new THREE.CylinderGeometry(0.013, 0.007, 0.008, 5), x, y + h + 0.003, z, c); f.ball(0.005, x, y + h + 0.009, z, 0xf8d848); }
/** Pic en bois de cerf : le manche, la pointe, l'andouiller ; `a` le bas du manche, `b` le haut */
function antler(h: Lean, a: V3, b: V3, n: V3) { limb(h, a, b, 0.005, 0.0065, WOOD, 4); const q = (s: number, y: number): V3 => [b[0] + n[0] * s, b[1] + n[1] * s + y, b[2] + n[2] * s]; limb(h, b, q(0.06, 0.004), 0.0085, 0.0015, BONE, 4); limb(h, b, q(-0.03, 0.014), 0.0075, 0.003, BONE, 4); limb(h, q(0.015, 0), q(0.028, 0.03), 0.0045, 0.0015, BONE, 3); }
/** Le petit : un caillou, une corne, quatre pattes en l'air */
export function calf(g: Lean, rock: number, moss: number) {
  g.ball(0.04, 0, 0, 0, rock, false, 0.9, 0.85, 1.25); g.ball(0.022, 0, 0.026, -0.012, moss, false, 1.2, 0.7, 1.4); g.ball(0.027, 0, 0.004, 0.054, dk(rock, 1.08), false, 0.9, 0.9, 1.15); g.wall(0.001, 0.0095, 0.032, 5, 0, 0.018, 0.074, BONE);
  for (const s of [-1, 1]) { g.ball(0.0085, s * 0.021, 0.012, 0.064, 0xfff4c8); g.box(0.006, 0.008, 0.007, s * 0.0265, 0.008, 0.067, INK); g.add(new THREE.ConeGeometry(0.008, 0.018, 4), s * 0.018, 0.034, 0.042, dk(rock, 0.8)); for (const z of [-0.026, 0.024]) g.box(0.016, 0.024, 0.016, s * 0.026, -0.05, z, dk(rock, 0.86)); }
}

export function sleepingRockModel(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROCK = [0xa8a8a6, 0xc4aa88, 0x8c9aa4][v], MOSS = [0x7fa04a, 0x8fa850, 0x6a9a52][v], HIDE = [0x7e5236, 0x8a5e44, 0xdcc8a4][v], PAINT = [0xb8452c, 0x3f7a8a, 0xc8642a][v], FLOW = [0xf4f0e4, 0xe8c040, 0xd888b8];
  for (const [x, z, r] of [[0.06, 0.24, 0.15], [-0.22, 0.2, 0.13], [0.3, 0.2, 0.11], [-0.3, 0.38, 0.1], [0.3, -0.3, 0.12]]) dirt(f, x, z, r, 0xc0ae90);
  for (const [k, [x, z]] of [[0.46, 0.4], [0.1, 0.46], [-0.46, 0.18], [0.0, -0.45], [0.46, -0.12], [-0.45, 0.46], [-0.12, -0.4]].entries()) tuft(f, x, z, k);
  // le plus beau rocher du pierrier
  const g = f.sub(-0.05, -0.11, 1.2), n = 9; hide(g, ROCK, MOSS, n); horns(g);
  // ses pattes repliées, ses ongles, la queue, le souffle du museau, le sourire de celui qui dormait bien
  for (const s of [-1, 1]) { g.ball(0.05, s * 0.155, 0.045, 0.14, dk(ROCK, 0.94), false, 0.8, 0.9, 1.3); g.box(0.05, 0.034, 0.075, s * 0.158, 0, 0.215, dk(ROCK, 0.88)); g.ball(0.062, s * 0.17, 0.05, -0.2, dk(ROCK, 0.96), false, 0.75, 0.95, 1.3); g.box(0.052, 0.034, 0.07, s * 0.2, 0, -0.12, dk(ROCK, 0.88)); for (let k = -1; k < 2; k++) { g.box(0.013, 0.016, 0.008, s * 0.158 + k * 0.0165, 0, 0.253, BONE); g.box(0.013, 0.016, 0.008, s * 0.2 + k * 0.0165, 0, -0.085, BONE); } g.ball(0.0085, s * 0.036, 0.055, 0.455, 0x4a4440); g.tube([s * 0.044, 0.03, 0.455], [s * 0.078, 0.034, 0.4], 0.004, 0x4a4440, false, 3); g.tube([s * 0.078, 0.034, 0.4], [s * 0.088, 0.05, 0.375], 0.004, 0x4a4440, false, 3); }
  g.tube([0, 0.1, -0.345], [-0.05, 0.012, -0.375], 0.009, dk(ROCK, 0.9), false, 4); g.ball(0.013, -0.055, 0.012, -0.378, dk(MOSS, 0.7));
  // l'œil qui s'ouvre, du côté du témoin, et qui cherche là-haut ; l'autre dort encore
  g.ball(0.031, -0.078, 0.108, 0.31, 0xfffbe2, false, 0.8, 1, 1, 1); g.ball(0.0145, -0.099, 0.117, 0.311, INK, false, 0.6, 1, 1); g.ball(0.0045, -0.107, 0.123, 0.315, 0xffffff); g.shell('b', 0.02, 0.012, 0.07, -0.086, 0.137, 0.309, dk(ROCK, 0.72), false, 0.35); g.box(0.008, 0.007, 0.05, 0.088, 0.1, 0.31, 0x4a4440);
  { const ears = (h: Lean) => { for (const s of [-1, 1]) { h.add(new THREE.ConeGeometry(0.02, 0.055, 5).scale(1, 1, 0.6), s * 0.066, 0.185, 0.225, dk(ROCK, 0.9), false, -s * 0.5); h.add(new THREE.ConeGeometry(0.011, 0.034, 4).scale(1, 1, 0.6), s * 0.066, 0.18, 0.233, 0xd8a090, false, -s * 0.5); } }; if (K.fan) K.fan((q) => ears(g.on(q, [0, 0, 0])), g.w(0, 0.16, 0.225), [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.16, 2.1, 0); else ears(g); }
  // les traits de coupe à l'ocre : quatre belles tranches, déjà comptées
  for (const i of [2, 3, 5]) for (let k = 0; k < n; k++) for (const [a, b] of [[0.12, 0.42], [0.62, 0.92]]) { const A = skin(i, k / n, n, 1.02), B = skin(i, (k + 1) / n, n, 1.02), m = (t: number, d: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + 0.002, A[2] + d]; quad(p, g.w(...m(a, 0.007)), g.w(...m(b, 0.007)), g.w(...m(b, -0.007)), g.w(...m(a, -0.007)), PAINT); }
  // sur son dos : les fleurs, les champignons, l'oiseau ; à la corne, le casse-croûte et la gourde
  for (const [k, [i, t]] of [[2, 0.42], [2, 0.6], [3, 0.36], [4, 0.6], [5, 0.44], [1, 0.5]].entries()) { const q = skin(i, t, n, 0.99); flower(g, q[0], q[1], q[2] + 0.02, 0.026 + H(k, 305) * 0.016, FLOW[k % 3]); }
  for (const [i, t, r] of [[1, 0.36, 0.016], [1, 0.42, 0.012]]) { const q = skin(i, t, n, 0.98); g.wall(0.005, 0.006, 0.02, 5, q[0], q[1], q[2] + 0.03, 0xf4eedc); g.add(new THREE.ConeGeometry(r, 0.014, 7), q[0], q[1] + 0.025, q[2] + 0.03, 0xc8402e); }
  { const q = skin(2, 0.5, n), b = at(g, q[0] + 0.03, q[1] + 0.004, q[2] - 0.03, -0.9, 1); b.ball(0.016, 0, 0.022, 0, 0x4a7ab0, false, 0.9, 0.95, 1.4); b.ball(0.011, 0, 0.04, 0.014, 0x4a7ab0); b.add(new THREE.ConeGeometry(0.004, 0.014, 4).rotateX(PI / 2), 0, 0.039, 0.03, 0xf0a030); b.box(0.01, 0.004, 0.026, 0, 0.026, -0.03, 0x35608e); }
  g.add(new THREE.TorusGeometry(0.024, 0.0035, 3, 8).rotateX(PI / 2 - 0.2), 0, 0.205, 0.476, ROPE); g.tube([-0.024, 0.205, 0.476], [-0.036, 0.15, 0.48], 0.003, ROPE, false, 3); g.ball(0.024, -0.038, 0.13, 0.48, HIDE, false, 1, 1.15, 0.85); g.box(0.02, 0.01, 0.014, -0.038, 0.152, 0.48, PAINT); g.tube([0.024, 0.205, 0.476], [0.034, 0.17, 0.478], 0.003, ROPE, false, 3); g.ball(0.015, 0.035, 0.155, 0.478, 0xd89a3a); g.ball(0.01, 0.035, 0.172, 0.478, 0xd89a3a);
  // celui qui tape, de tout son cœur, debout sur le dos
  { const q = g.w(0, 0, -0.1), h = clan(K, up(f, 0.228), q[0], q[2], 1.1, HIDE, { skin: SK[0], hair: 0x2a2420, step: 0.02, L: [-0.035, 0.12, 0.05], R: [0.045, 0.2, 0.035], work: { s: 1, amp: 0.75, freq: 1.1, axis: [1, 0, 0], tool: (d, a) => antler(d, [a[0], a[1] - 0.03, a[2] - 0.012], [a[0], a[1] + 0.085, a[2] + 0.03], [0, -0.3, 0.95]) } }); h.ball(0.005, 0.03, 0.17, 0.02, 0x9ad0e8); }
  // les éclats qui n'en sont pas : trois pics cassés au pied du rocher
  for (const [x, z, r] of [[-0.2, 0.13, 0.4], [-0.11, 0.17, 2.2], [-0.03, 0.12, 1.1]]) { const b = f.sub(x, z, r); limb(b, [-0.04, 0.007, 0], [0.012, 0.007, 0], 0.005, 0.006, WOOD, 4); limb(b, [0.03, 0.008, 0.012], [0.07, 0.008, 0.03], 0.008, 0.002, BONE, 4); }
  // celui qui a vu l'œil : les bras au ciel, les cheveux dressés, le pic lâché
  { const h = clan(K, f, 0.14, 0.245, 2.45, PAINT, { skin: SK[1], hair: 0xc8743a, L: [-0.062, 0.2, 0.012], R: [0.062, 0.2, 0.012], step: 0.02 }); h.shell('b', 0.014, 0.014, 0.004, 0, 0.127, 0.0165, 0x5a2a24); for (let k = 0; k < 5; k++) h.add(new THREE.ConeGeometry(0.007, 0.034, 4), (k - 2) * 0.0085, 0.182, (k % 2) * 0.012 - 0.004, 0xc8743a, false, -(k - 2) * 0.22); antler(f, [0.21, 0.008, 0.3], [0.28, 0.01, 0.35], [0.6, 0, -0.75]); }
  // celui qui comprend plus vite que les autres : il fait « stop » à celui d'en haut, un doigt sur la bouche
  { clan(K, f, -0.06, 0.29, PI + 0.35, HIDE, { skin: SK[2], hair: 0x4a3426, L: [-0.06, 0.21, 0.02], R: [0.006, 0.138, 0.03], long: true, work: { s: -1, amp: 0.4, freq: 2, axis: [0, 0, 1] } }); }
  // la petite, elle, a compris depuis longtemps : une poignée d'herbe pour le rocher
  { const h = clan(K, f.sub(0.468, 0.135, -1.95, 0.76), 0, 0, 0, PAINT, { skin: SK[1], hair: 0x7a4a28, long: true, L: [-0.02, 0.1, 0.07], R: [0.02, 0.1, 0.07] }); for (let k = 0; k < 5; k++) h.add(new THREE.ConeGeometry(0.006, 0.075, 3), (k - 2) * 0.007, 0.125, 0.082, k % 2 ? 0x7fae48 : 0x9ac85a, false, (2 - k) * 0.22, 0.5); h.ball(0.01, 0, 0.168, 0.018, FLOW[1]); }
  // le joli petit caillou : il l'emporte en sifflant
  { const h = clan(K, f, -0.27, 0.27, 0.45, PAINT, { skin: SK[0], hair: 0x2a2420, beard: [0x2a2420, 0.028], step: 0.035, L: [-0.045, 0.082, 0.052], R: [0.045, 0.082, 0.052] }), c = at(h, 0, 0.115, 0.066, PI / 2 - 0.25, 0.92); calf(c, ROCK, MOSS); }
  // les vrais rochers, moussus et fleuris tout pareil : lesquels dorment ?
  for (const [x, z, r, s] of [[-0.39, -0.39, 0.088, 1], [-0.45, 0.04, 0.045, 0.85], [0.44, -0.44, 0.05, 0.9]]) { boulder(f, x, r * 0.42, z, r, dk(ROCK, 0.96), s); f.ball(r * 0.6, x, r * (0.42 + s * 0.62), z, MOSS, false, 1.1, 0.42, 1); flower(f, x + r * 0.2, r * (0.55 + s * 0.8), z, 0.024, FLOW[Math.round(r * 100) % 3]); }
  // les pierres taillées et comptées, le traîneau et ses cordes
  for (const [x, y, z, a] of [[-0.42, 0, 0.3, 0.2], [-0.42, 0, 0.375, 0.1], [-0.415, 0.045, 0.335, 0.4], [-0.34, 0, 0.425, 0.9]]) f.box(0.074, 0.044, 0.058, x, y, z, dk(ROCK, 1.1 + H(Math.round(z * 90), 306) * 0.12), false, 0, a);
  { const b = f.sub(0.31, 0.39, 0.35); for (const s of [-1, 1]) { b.tube([-0.1, 0.012, s * 0.042], [0.07, 0.012, s * 0.042], 0.008, WOOD, false, 4); b.tube([0.07, 0.012, s * 0.042], [0.1, 0.035, s * 0.042], 0.008, WOOD, false, 4); b.tube([0.1, 0.035, s * 0.042], [0.15, 0.004, s * 0.015], 0.0028, ROPE, false, 3); } for (let k = 0; k < 4; k++) b.box(0.014, 0.008, 0.108, -0.075 + k * 0.042, 0.02, 0, dk(WOOD, 1.2)); for (const [x, y, z, r] of [[-0.05, 0.05, 0.012, 0.03], [0.012, 0.047, -0.016, 0.027], [-0.02, 0.085, -0.004, 0.022]]) boulder(b, x, y, z, r, dk(ROCK, 1.06)); }
  // l'abri de pierres levées : sa dalle, le rideau de peau, l'équipe de nuit qui dort elle aussi
  { const b = f.sub(0.3, -0.33, 0.2); for (const [x, z, w, d] of [[-0.1, 0, 0.045, 0.15], [0.1, 0, 0.045, 0.15], [0, -0.075, 0.18, 0.035]]) b.shell('b', w, 0.135, d, x, 0, z, dk(ROCK, 0.9 + H(Math.round(x * 60) + 9, 307) * 0.14), false, x * 0.3); b.add(new THREE.CylinderGeometry(0.155, 0.17, 0.05, 7).scale(1.05, 1, 0.8), 0, 0.158, 0, dk(ROCK, 1.02), false, 0.05); for (const [x, z, w, k] of [[-0.05, -0.02, 0.085, 1], [0.055, 0.03, 0.06, 0.9], [0.03, -0.06, 0.05, 1.12]]) b.add(new THREE.CylinderGeometry(w * 0.7, w, 0.013, 6).scale(1.15, 1, 0.8), x, 0.189 + x * 0.05, z, dk(MOSS, k), false, 0.05, 0, x * 30); flower(b, -0.07, 0.19, 0.0, 0.026, FLOW[1]); flower(b, 0.05, 0.196, 0.03, 0.02, FLOW[0]); b.box(0.16, 0.014, 0.09, 0, 0, 0.02, 0x9a8a4a); lying(b, 0, 0.014, 0.025, 0, HIDE, { hair: 0x7a4a28 }); b.plate(0.05, 0.12, 0.006, 0.062, 0.012, 0.076, HIDE, false, 0.05); }
  // le feu, la torche
  { const x = 0.0, z = 0.42; for (let k = 0; k < 6; k++) pebble(f, x + Math.sin(k * 1.05) * 0.05, 0.009, z + Math.cos(k * 1.05) * 0.046, 0.019, dk(ROCK, 0.86 + H(k, 308) * 0.22)); flames(f, x, 0.005, z, 0.42, 4, 2); K.smoke(...f.w(x, 0.12, z), 0); }
  torch(f, -0.45, -0.16, 0.3, 0.42);
  for (let k = 0; k < 16; k++) { const x = -0.44 + H(k, 309) * 0.88, z = 0.12 + H(k, 310) * 0.36; f.add(new THREE.TetrahedronGeometry(0.01 + H(k, 311) * 0.01).scale(1.2, 0.6, 1), x, 0.004, z, dk(ROCK, 0.85 + H(k, 312) * 0.3), false, 0, 0, k); }
  if (K.far) far(K.far(), v);
}

function far(q: Parts, v: number) {
  const f = new Lean(q), ROCK = [0xa8a8a6, 0xc4aa88, 0x8c9aa4][v], MOSS = [0x7fa04a, 0x8fa850, 0x6a9a52][v], HIDE = [0x7e5236, 0x8a5e44, 0xdcc8a4][v], PAINT = [0xb8452c, 0x3f7a8a, 0xc8642a][v];
  const g = f.sub(-0.05, -0.11, 1.2); hide(g, ROCK, MOSS, 5); horns(g, 4); g.ball(0.027, -0.079, 0.107, 0.31, 0xfff0a8); for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.02, 0.055, 4), s * 0.066, 0.185, 0.225, dk(ROCK, 0.9), false, -s * 0.5); g.box(0.06, 0.05, 0.12, s * 0.16, 0, 0.19, dk(ROCK, 0.88)); }
  { const o = g.w(0, 0, -0.1); blob(f, o[0], o[2], 0.22, HIDE); } blob(f, 0.14, 0.245, 0, PAINT); blob(f, -0.06, 0.29, 0, HIDE); blob(f, -0.27, 0.27, 0, PAINT);
  for (const [x, z, r, s] of [[-0.39, -0.39, 0.088, 1], [0.44, -0.44, 0.05, 0.9]]) f.add(new THREE.OctahedronGeometry(r).scale(1, s, 1), x, r * 0.42, z, ROCK);
  { const b = f.sub(0.3, -0.33, 0.2); for (const x of [-0.1, 0.1]) b.box(0.045, 0.135, 0.15, x, 0, 0, dk(ROCK, 0.9)); b.add(new THREE.CylinderGeometry(0.15, 0.17, 0.05, 6).scale(1.05, 1, 0.8), 0, 0.158, 0, ROCK); }
  f.box(0.08, 0.06, 0.13, -0.42, 0, 0.335, dk(ROCK, 1.12)); f.box(0.13, 0.06, 0.08, 0.3, 0.01, 0.39, dk(ROCK, 1.06), false, 0, 0.35);
  f.box(0.04, 0.08, 0.04, 0, 0, 0.42, 0xffa84a, true); f.tube([-0.45, 0, -0.16], [-0.45, 0.3, -0.16], 0.012, C.darkwood, false, 3); f.box(0.03, 0.05, 0.03, -0.45, 0.3, -0.16, 0xffb15c, true);
}
