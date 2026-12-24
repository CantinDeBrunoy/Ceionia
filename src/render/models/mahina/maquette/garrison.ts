import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { beret, mast } from '../../../garrison';
import { TEAM_A } from '../../../teamPaint';
import { P5, cloth, dark } from '../kit';
import { chips, cocotier, coconutCrab, facet, fern, hen, nacreShell, pod, soil, solarSail, soup, starRing, up } from '../pieces';
import { NIGHT, colors, disc, half, kid, lamp5, troop } from './frontForge';

/**
 * La caserne de la garnison des Mahina (2 × 2) façon maquette (lot 12c, 24 déc. 2026), âge 5 : le corail aux toboggans.
 * Les dortoirs sont des alvéoles de nacre au bout des branches d'un grand corail, au-dessus du long corps de logis (celui de
 * l'âge moderne, en coque tressée). À l'appel de la conque, toute la section descend par le toboggan et doit tomber dans ses
 * bottes. En bas ça s'empile, l'un remonte à contresens chercher son calot, l'officier fait l'appel. Une paire de bottes
 * manque : la frégate s'est envolée avec. Les enfants du village font la queue à l'autre toboggan, celui des exercices.
 */
const PI = Math.PI, SKIN = 0xb98a62;

/** Toboggan le long de `P`, large de `w` : le fond, ses deux joues, un liseré de néon sur les bords. 24 triangles par tronçon, 4 de loin */
function chute(f: Lean, P: V3[], w: number, c: number, c2: number, far = false) {
  const n = P.length, S = P.map((_, i): [number, number] => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [(-z / l) * w * 0.5, (x / l) * w * 0.5]; }), T: number[][] = [[], []], J: number[][] = [[], []];
  const e = (i: number, s: number, h = 0, k = 1): V3 => [P[i][0] + S[i][0] * s * k, P[i][1] + h, P[i][2] + S[i][1] * s * k], quad = (q: number[], a: V3, b: V3, d: V3, g: V3) => { q.push(...a, ...b, ...d, ...a, ...d, ...g, ...a, ...d, ...b, ...a, ...g, ...d); };
  for (let i = 0; i + 1 < n; i++) { quad(T[i % 2], e(i, -1), e(i, 1), e(i + 1, 1), e(i + 1, -1)); if (far) continue; for (const s of [-1, 1]) { quad(J[i % 2], e(i, s), e(i + 1, s), e(i + 1, s, 0.03, 1.2), e(i, s, 0.03, 1.2)); f.tube(e(i, s, 0.031, 1.2), e(i + 1, s, 0.031, 1.2), 0.005, P5.neon, 'neon', 3); } }
  soup(f, T[0], 0, 0, 0, c); soup(f, T[1], 0, 0, 0, dark(c, 0.9)); soup(f, J[0], 0, 0, 0, c2); soup(f, J[1], 0, 0, 0, dark(c2, 0.9));
}
/** Soldat à plat ventre, les bras devant, la tête vers +z local, relevé de `tilt` radians ; `cap` : son calot. 90 triangles */
export function diver(f: Lean, x: number, y: number, z: number, ry: number, tilt = 0, c = NIGHT, cap = true) {
  const g = up(f.sub(x, z, ry), y), q = (u: number, h: number, w: number): V3 => [u, h * Math.cos(tilt) + w * Math.sin(tilt), w * Math.cos(tilt) - h * Math.sin(tilt)];
  for (const s of [-1, 1]) { g.tube(q(s * 0.013, 0.018, -0.03), q(s * 0.013, 0.018, 0.045), 0.0165, c, false, 5); g.tube(q(s * 0.014, 0.014, -0.03), q(s * 0.02, 0.016, -0.115), 0.0115, 0x2c3448, false, 4);  g.tube(q(s * 0.03, 0.02, 0.035), q(s * 0.026, 0.026, 0.115), 0.0105, c, false, 4); const h = q(s * 0.026, 0.026, 0.125); g.plate(0.02, 0.014, 0.022, h[0], h[1] - 0.007, h[2], SKIN); }
  const h = q(0, 0.032, 0.062); g.box(0.032, 0.03, 0.032, h[0], h[1] - 0.012, h[2], SKIN); g.box(0.035, 0.012, 0.035, h[0], h[1] + 0.018, h[2] - 0.002, 0x2a221e); if (cap) g.box(0.042, 0.013, 0.042, h[0], h[1] + 0.029, h[2], TEAM_A);
}
/** Alvéole-dortoir : une coquille de nacre et sa fenêtre ronde allumée, tournée de `ry` ; `sheet` : la couverture qui pend à la fenêtre. 130 triangles */
function cell(f: Lean, x: number, y: number, z: number, r: number, ry: number, c: number, sheet = 0) {
  const g = up(f.sub(x, z, ry), y); pod(g, 0, 0, 0, 0, [[r * 0.3, 0], [r, r * 0.55], [r * 0.95, r * 1.05]], c, { segs: 4 }); pod(g, 0, 0, 0, 0, [[r * 0.95, r * 1.05], [r * 0.6, r * 1.48], [0, r * 1.6]], P5.shell, { segs: 4 }); pod(g, 0, 0, 0, 0, [[r * 1.0, r * 0.98], [r * 0.985, r * 1.06]], P5.neon, { segs: 4, glow: 'neon' });
  disc(g, 0, r * 0.62, r * 0.985, r * 0.42, 9, P5.shellD); disc(g, 0, r * 0.62, r * 0.985 + 0.004, r * 0.33, 9, P5.neon2, true); if (sheet) { facet(g, [[-r * 0.28, r * 0.42, r * 1.02], [-r * 0.26, -r * 0.3, r * 1.1], [r * 0.26, -r * 0.34, r * 1.1], [r * 0.28, r * 0.42, r * 1.02]], sheet, true); }
}

const CELLS: [number, number, number, number, number][] = [[0.24, 0.5, 0.12, 0.13, 0.9], [-0.25, 0.46, 0.1, 0.13, -0.8], [0.02, 0.62, 0.2, 0.125, 0.1], [0.24, 0.8, -0.02, 0.12, 1.2], [-0.24, 0.76, 0.02, 0.125, -1.0], [-0.02, 0.92, 0.13, 0.115, -0.1]];
const TX = -0.08, TZ = -0.42, TURN = 1.75;
/** Le grand toboggan : `t` de 0 (sous la plateforme) à 1 (la sortie, devant) ; il s'élargit en descendant, la fin est plate */
const spiral = (t: number): V3 => { const a = PI / 2 - TURN * PI * 2 * (1 - t), q = Math.max(0, 1 - t / 0.13), r = 0.36 + 0.14 * t - 0.23 * q * q, y = 0.05 + 1.03 * Math.pow(1 - t, 1.08); return [TX + Math.cos(a) * r, y, TZ + Math.sin(a) * r]; };
const run2: V3[] = [[0.53, 0.63, -0.3], [0.56, 0.59, -0.23], [0.61, 0.44, -0.15], [0.65, 0.36, -0.07], [0.68, 0.34, 0.0], [0.71, 0.23, 0.08], [0.73, 0.12, 0.17], [0.745, 0.06, 0.26], [0.75, 0.045, 0.35]];

function coral(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), GR = 0xd8d0c8, co = [0xd87a68, 0xb88ac8, 0xe0a05a][v], cc = [0xe8d8e4, 0xd4dcec, 0xf0e0cc][v], tint = [0xf0dcd8, 0xe4dcf0, 0xf4e6cc][v];
  soil(f, [[0.0, 0.45, 0.62], [-0.55, 0.3, 0.42], [0.55, 0.3, 0.44], [0.0, -0.45, 0.6]], GR, 501);
  // le long corps de logis en coque tressée : la bande de verre, les deux anneaux de l'entrée, la porte
  const hx = TX + 0.02, hz = -0.6; f.shell('b', 1.36, 0.03, 0.5, hx, 0, hz + 0.02, P5.shellD); nacreShell(f, hx, 0.05, hz, 0.86, 0.225, 0.3, { c: P5.weave, c2: 0xd8ccbc, segs: 4 }); for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.085, 0.007, 3, 10), hx + s * 0.4, 0.2, hz + 0.238, P5.neon, 'neon');
  // le corail : le tronc, les branches, leurs bouts clairs ; les alvéoles au bout de chacune
  const C = f.sub(TX, TZ), br = (a: V3, b: V3, r: number, k = 1) => C.tube(a, b, r, dark(co, k), false, 5); br([0, 0.02, 0.0], [0.01, 0.36, 0.0], 0.085); br([0.01, 0.34, 0], [-0.01, 0.7, 0.01], 0.07, 0.95); br([-0.01, 0.68, 0.01], [0, 1.08, 0], 0.052);
  CELLS.forEach(([x, y, z, r], i) => { const m: V3 = [x * 0.62, y - 0.12, z * 0.62]; br([0, y - 0.2, 0], m, 0.036, i % 2 ? 0.95 : 1.03); br(m, [x, y + 0.03, z], 0.03, i % 2 ? 1.02 : 0.95); C.add(new THREE.OctahedronGeometry(0.044), ...m, co); cell(C, x, y, z, r, CELLS[i][4], cc, [TEAM_A, 0, 0xe0a03a, 0, TEAM_A, 0][i]); });
  for (const [a, y, l] of [[2.6, 0.38, 0.2], [0.35, 0.3, 0.17], [-1.2, 0.62, 0.22], [-2.2, 0.85, 0.2], [3.6, 0.95, 0.15], [0.9, 0.98, 0.14]] as V3[]) { const b: V3 = [Math.cos(a) * l, y + l * 0.7, Math.sin(a) * l]; br([0, y, 0], b, 0.022); br(b, [b[0] * 1.15, b[1] + 0.07, b[2] * 1.15], 0.016, 1.1); C.add(new THREE.OctahedronGeometry(0.022), b[0] * 1.15, b[1] + 0.075, b[2] * 1.15, tint); }
  // la plateforme du guetteur : la conque du réveil, sa rambarde ; la perle allumée
  C.cyl(0.13, 0.07, 0.03, 10, 0, 1.07, 0, P5.shell); C.add(new THREE.TorusGeometry(0.125, 0.005, 3, 14).rotateX(PI / 2), 0, 1.16, 0, P5.neon, 'neon'); for (let k = 0; k < 6; k++) C.tube([Math.cos(k * 1.047) * 0.125, 1.1, Math.sin(k * 1.047) * 0.125], [Math.cos(k * 1.047) * 0.125, 1.16, Math.sin(k * 1.047) * 0.125], 0.004, P5.shellD, false, 3);
  { const g = troop(K, C, 0, 0.01, 0.6, { y: 1.1, L: [-0.015, 1.27, 0.055], R: [0.02, 1.26, 0.075], look: { amp: 0.0, freq: 0.1 } }); g.add(new THREE.ConeGeometry(0.036, 0.1, 7, 1, true).rotateX(-PI / 2 - 0.35), 0, 1.285, 0.1, 0xf0c8a8); g.add(new THREE.CircleGeometry(0.03, 7).rotateX(-0.35), 0, 1.301, 0.144, 0xc8583a); g.ball(0.018, 0.012, 1.275, 0.06, 0xf4e0c8); }
  // le grand toboggan, ses étais ; la sortie file à gauche vers les bottes
  const n = 23, P = Array.from({ length: n + 1 }, (_, i) => spiral(i / n)), end = P[n]; P.push([end[0] - 0.12, 0.04, end[2] + 0.005], [end[0] - 0.22, 0.04, end[2] + 0.02]); chute(f, P, 0.088, tint, cc); for (const i of [4, 8, 12, 16]) f.tube([TX, P[i][1] - 0.06, TZ], [P[i][0], P[i][1] - 0.006, P[i][2]], 0.011, dark(co, 0.9), false, 4);
  const on = (t: number, back = false): [Lean, number] => { const a = spiral(t - 0.01), b = spiral(t + 0.01), s = back ? -1 : 1; return [f.sub((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.atan2((b[0] - a[0]) * s, (b[2] - a[2]) * s)), (a[1] + b[1]) / 2]; };
  // ceux qui descendent : bras en l'air, à plat ventre, l'oreiller dans les bras, la tasse à la main ; celui qui remonte
  { const [g, y] = on(0.36); troop(K, g, 0, 0, 0, { sit: true, y: y + 0.004, L: [-0.06, y + 0.18, 0.02], R: [0.06, y + 0.19, 0.0] }); } { const [g, y] = on(0.62); const h = troop(K, g, 0, 0, 0, { sit: true, y: y + 0.004, cap: false, body: tint, legs: tint, L: [-0.02, y + 0.07, 0.05], R: [0.02, y + 0.07, 0.05] }); hen(up(h, y + 0.03), 0, 0.055, -PI / 2, 0xf0e8d8); } { const [g, y] = on(0.925); troop(K, g, 0, 0, 0, { sit: true, y: y + 0.004, L: [-0.05, y + 0.08, 0.05], R: [0.05, y + 0.17, 0.04] }); half(g, 0.05, y + 0.178, 0.04, 1); }
  { const [g, y] = on(0.79, true); const h = troop(K, g, 0, 0, 0, { y: y + 0.004, step: 0.045, cap: false, body: tint, L: [-0.05, y + 0.13, 0.07], R: [0.05, y + 0.16, 0.06], work: { s: 1, amp: 0.5, freq: 1.1 } }); h.box(0.035, 0.012, 0.01, 0, y + 0.155, 0.016, NIGHT); } { const [g, y] = on(0.19); diver(g, 0, y + 0.006, 0, 0, -0.32); }
  // l'empilement à la sortie, sur les tapis ; un crabe s'est mis à l'abri
  { const x = end[0] - 0.36, z = end[2] + 0.03; f.box(0.3, 0.025, 0.24, x, 0, z, 0x7a6ac0); f.box(0.29, 0.02, 0.23, x, 0.025, z, 0x9a8cd8); diver(f, x + 0.02, 0.045, z + 0.02, -PI / 2, 0); diver(f, x - 0.03, 0.09, z - 0.02, -PI / 2 + 0.9, 0.08, tint, false); const g = troop(K, f, x - 0.0, z, 0.5, { sit: true, y: 0.134, L: [-0.06, 0.28, 0.02], R: [0.05, 0.21, 0.05] }); g.box(0.012, 0.008, 0.004, 0, 0.226, 0.018, 0x5a2a22); } coconutCrab(f, -0.86, 0.02, 1.2);
  // les bottes rangées deux par deux, l'aire au compas ; la section : tout le monde a une paire, mais pas forcément au bon endroit
  for (let i = 0; i < 7; i++) if (i !== 2) for (const s of [-1, 1]) { const x = -0.42 + i * 0.125 + s * 0.016, z = 0.36; f.box(0.02, 0.042, 0.022, x, 0, z, 0x2a2430); f.plate(0.02, 0.016, 0.02, x, 0, z + 0.018, 0x2a2430); }
  starRing(f, -0.05, 0.004, 0.64, 0.33, { t: 0.006, ticks: false });
  for (let i = 0; i < 4; i++) { const x = -0.3 + i * 0.165, z = 0.56, g = troop(K, f, x, z, [0.05, 0, 0.02, -0.1][i], { cap: i !== 1 && i !== 3, body: i === 1 ? tint : NIGHT, legs: i === 2 ? SKIN : 0x2c3448, L: i === 1 ? [-0.1, 0.13, 0.02] : [-0.04, 0.07, 0.005], R: i === 0 ? [0.022, 0.178, 0.02] : i === 1 ? [0.1, 0.13, 0.02] : [0.04, 0.07, 0.005] }); if (i === 1) for (const s of [-1, 1]) { g.box(0.024, 0.024, 0.046, s * 0.112, 0.118, 0.03, 0x2a2430); g.box(0.024, 0.02, 0.024, s * 0.112, 0.142, 0.018, 0x2a2430); } if (i === 2) { g.box(0.05, 0.024, 0.038, 0, 0.06, 0, 0xd8485a); for (const [a, b] of [[-0.012, 0.012], [0.01, -0.01]]) g.plate(0.008, 0.008, 0.002, a, 0.068 + b * 0.3, 0.02, 0xfaf8f4); } if (i === 3) { g.wall(0.034, 0.04, 0.045, 8, 0, 0.158, 0, 0x5a5e66); g.add(new THREE.CircleGeometry(0.034, 8).rotateX(-PI / 2), 0, 0.203, 0, 0x6a6e76); g.tube([0.036, 0.17, 0], [0.1, 0.178, 0.02], 0.006, 0x3a3a40, false, 4); } }
  for (let i = 0; i < 2; i++) { const x = -0.22 + i * 0.165, z = 0.74; if (i === 1) { const g = troop(K, f, x, z, 0, { L: [-0.045, 0.085, 0.045], R: [0.045, 0.085, 0.045] }); g.box(0.034, 0.006, 0.004, 0, 0.155, 0.018, 0x2a221e); for (let k = 0; k < 3; k++) g.ball(0.006 + k * 0.004, 0.05 + k * 0.02, 0.2 + k * 0.032, 0, 0xdcd4f4); } else troop(K, f, x, z, 0, { hat: 'brim', hatColor: 0xd8b878, body: 0xe0803a, L: [-0.05, 0.1, 0.04], R: [0.055, 0.2, 0.02] }); }
  // l'officier et sa montre ; la grand-mère qui rapporte un calot oublié ; la sentinelle, elle, est impeccable
  { const g = folk(K, f, 0.36, 0.64, -PI / 2, 0x3a3464, { legs: 0x2c2840, L: [-0.02, 0.13, 0.065], R: [0.05, 0.21, 0.04], work: { s: 1, amp: 0.45, freq: 0.7 } }); beret(g, 0.18); g.box(0.055, 0.005, 0.075, -0.02, 0.135, 0.085, P5.shell); g.box(0.046, 0.002, 0.064, -0.02, 0.1405, 0.085, P5.neon2, true); for (const s of [-1, 1]) g.box(0.022, 0.006, 0.03, s * 0.03, 0.14, 0, 0xe0b04a); }
  { const g = folk(K, f, 0.42, 0.88, -2.2, 0xd8786c, { skirt: P5.shell, long: true, hair: 0xe8e4dc, L: [-0.03, 0.1, 0.05], R: [0.04, 0.18, 0.06] }); g.box(0.042, 0.014, 0.042, 0.04, 0.185, 0.065, TEAM_A); } { const g = f.sub(0.86, 0.78, -0.5); pod(g, 0, 0, -0.02, 0, [[0.1, 0], [0.085, 0.24], [0.05, 0.31], [0, 0.33]], cc, { segs: 4 }); g.plate(0.1, 0.22, 0.006, 0, 0.005, 0.073, P5.neon2, true); g.plate(0.12, 0.012, 0.01, 0, 0.23, 0.074, P5.neon, 'neon'); const h = troop(K, g, 0, 0.13, 0, { L: [-0.04, 0.07, 0.005], R: [0.05, 0.12, 0.03] }); h.tube([0.05, 0.01, 0.035], [0.05, 0.28, 0.02], 0.006, P5.shellD, false, 4); h.ball(0.012, 0.05, 0.285, 0.02, P5.neon, 'neon'); }
  // le toboggan des exercices : l'échelle, les enfants du village qui font la queue, le sergent qui descend coincé
  chute(f, run2, 0.1, 0xe8a03a, tint); for (const i of [2, 4]) f.tube([run2[i][0], 0, run2[i][2]], [run2[i][0], run2[i][1], run2[i][2]], 0.012, P5.shellD, false, 5); { const a: V3 = [0.8, 0, -0.44], b: V3 = [0.555, 0.68, -0.375], at = (t: number, e: number): V3 => [a[0] + (b[0] - a[0]) * t + e * 0.01, 0.68 * t, a[2] + (b[2] - a[2]) * t + e * 0.036]; f.cyl(0.075, 0.06, 0.02, 8, 0.51, 0.605, -0.36, P5.shell); f.wall(0.014, 0.018, 0.61, 5, 0.5, 0, -0.38, P5.shellD); for (const e of [-1, 1]) f.tube(at(0, e), at(1.08, e), 0.007, P5.shellD, false, 4); for (let i = 1; i < 8; i++) f.tube(at(i * 0.125, -1), at(i * 0.125, 1), 0.005, P5.neon, 'neon', 3); const m = at(0.42, 0); kid(K, f, m[0] + 0.03, m[2] - 0.005, -PI / 2 + 0.25, cloth(5, 2), { y: m[1] - 0.02, step: 0.025, L: [-0.03, m[1] + 0.17, 0.045], R: [0.03, m[1] + 0.13, 0.05] }); }
  kid(K, f, 0.92, -0.36, -PI / 2 - 0.2, cloth(5, 3), { long: true, L: [-0.045, 0.2, 0.03], R: [0.045, 0.21, 0.03] }); { const g = up(f.sub(0.665, -0.035, 0.4), 0.362); folk(K, g, 0, 0, 0, NIGHT, { sit: true, y: 0, legs: 0x2c3448, L: [-0.07, 0.07, 0.02], R: [0.07, 0.07, 0.02] }); beret(g, 0.122); } { const g = f.sub(0.76, 0.42, 0.4); kid(K, g, 0, 0, 0, cloth(5, 0), { step: 0.04, L: [-0.06, 0.2, 0.04], R: [0.06, 0.2, 0.04] }); }
  // la frégate, ses longues ailes coudées, sa queue fourchue ; elle tourne autour du corail avec les bottes volées
  { const pv: V3 = f.w(TX, 0, TZ), T = f.on(K.turn(pv, [0, 1, 0], 0.045), pv), g = up(T.sub(TX + 0.47, TZ + 0.2, PI - 0.4), 1.24), B = 0x2a2834; pod(g, 0, 0, 0, 0, [[0, -0.016], [0.016, 0], [0, 0.018]], B, { segs: 3 }); for (const e of [-1, 1]) { facet(g, [[0, 0.006, 0.03], [e * 0.1, 0.04, 0.045], [e * 0.11, 0.036, 0.0], [0, 0.004, -0.03]], B, true); facet(g, [[e * 0.1, 0.04, 0.045], [e * 0.24, 0.015, -0.02], [e * 0.11, 0.036, 0.0]], dark(B, 1.25), true); facet(g, [[0, 0.004, -0.015], [e * 0.05, 0.002, -0.12], [0, 0.004, -0.06]], B, true); g.box(0.02, 0.042, 0.022, e * 0.013, -0.075, 0.0, 0x2a2430); g.box(0.02, 0.016, 0.02, e * 0.013, -0.075, 0.018, 0x2a2430); g.tube([e * 0.013, -0.034, 0], [0, -0.01, 0], 0.003, P5.shell, false, 3); } g.tube([0, 0.006, 0.02], [0, 0.014, 0.075], 0.009, B, false, 4); g.ball(0.013, 0, 0.004, 0.045, 0xd8485a); g.tube([0, 0.014, 0.072], [0, 0.006, 0.115], 0.004, 0xe0b04a, false, 3); }
  // le mât, la voile, les lampes, les cocotiers, les algues
  colors(f, -0.86, 0.46, 0.94, 5); solarSail(f, 0.84, 0, -0.84, 0.5, { ry: 0.3 }); cocotier(f, -0.88, -0.44, 0.84, 511, { lean: 0.05, ry: PI * 0.8, crown: 0.19 }); lamp5(f, -0.62, 0.88); lamp5(f, 0.16, 0.93); fern(f, -0.92, 0.84, 0.08, 513); fern(f, 0.92, 0.46, 0.07, 515); chips(f, -0.45, 0.32, 0.12, 6, P5.shell, 519, 0.01);
  if (!K.far) return;
  const Q = new Lean(K.far()), c = Q.sub(TX, TZ); soil(Q, [[0.0, 0.42, 0.55], [0.0, -0.4, 0.55]], GR, 501); nacreShell(Q, hx, 0.05, hz, 0.78, 0.225, 0.3, { c: P5.weave, far: true }); c.wall(0.05, 0.09, 1.08, 5, 0, 0, 0, co); c.wall(0.13, 0.08, 0.05, 6, 0, 1.06, 0, P5.shell); c.box(0.05, 0.18, 0.05, 0, 1.1, 0, NIGHT);
  CELLS.forEach(([x, y, z, r, a]) => { c.tube([0, y - 0.18, 0], [x, y + 0.03, z], 0.032, co, false, 3); c.add(new THREE.OctahedronGeometry(r * 1.05).scale(1, 0.8, 1), x, y + r * 0.75, z, cc); const g = up(c.sub(x, z, a), y); g.plate(r * 0.6, r * 0.6, 0.004, 0, r * 0.5, r * 0.8, P5.neon2, true); });
  chute(Q, Array.from({ length: 15 }, (_, i) => spiral(i / 14)), 0.12, tint, cc, true); chute(Q, [run2[0], run2[2], run2[4], run2[6], run2[8]], 0.11, 0xe8a03a, tint, true); Q.box(0.28, 0.16, 0.2, end[0] - 0.36, 0, end[2] + 0.03, 0x9a8cd8); for (let i = 0; i < 4; i++) Q.box(0.055, 0.18, 0.045, -0.3 + i * 0.165, 0, 0.56, i === 1 ? tint : NIGHT); for (let i = 0; i < 2; i++) Q.box(0.055, 0.18, 0.045, -0.22 + i * 0.165, 0, 0.74, i ? NIGHT : 0xe0803a); Q.box(0.055, 0.18, 0.045, 0.36, 0, 0.64, 0x3a3464); Q.wall(0.05, 0.1, 0.32, 5, 0.86, 0, 0.78, cc);
  mast(Q, -0.86, 0.46, 0.94, 0.26, 0.16, 0.02, 0xd8d0d4); solarSail(Q, 0.74, 0, -0.8, 0.42, { ry: 0.3, far: true }); cocotier(Q, -0.83, -0.44, 0.84, 511, { lean: 0.02, ry: PI * 0.8, crown: 0.14, far: true });
}

export const MODELS: MahinaMaquettes = { garrison: { size: 2, ages: { 5: coral } } };
