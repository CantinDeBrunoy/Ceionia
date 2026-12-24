import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { H, Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { P0, P1, P2, P3, cloth, dark } from '../kit';
import { PA } from '../pa';
import { basket, carvedPost, clawSail, cocotier, facet, fern, gourd, lash, soil, soup, tapaBand, tinRoof, torch, up } from '../pieces';
import { gasLamp, kid } from './frontForge';
import { dot, elder, slabs, standing, stoneRow, tern } from './temple';

/**
 * Le cimetière des Mahina (2 × 2) façon maquette (lot 13e, 24 déc. 2026), âges 0 à 3 : un lieu de paix, sans aucun gag. Une
 * idée par âge, sur un seul thème, le dernier voyage : chez un peuple de navigateurs, on ne meurt pas, on repart en mer.
 * - Âge 0, la pirogue de pierres : les pierres dressées dessinent une grande pirogue, sa voile de tapa blanc, son balancier.
 *   Chaque famille y a son banc.
 * - Âge 1, l'arbre des ancêtres : un frangipanier immense a poussé sur le tombeau de corail, ses fleurs tombent sur tous
 * - Âge 2, les proues : ceux que la mer a gardés ont ici la proue de leur pirogue, dressée ; au milieu, la lampe qu'on
 *   n'éteint jamais, pour qu'ils retrouvent l'île
 * - Âge 3, le soir des lumières : les tombes de chaux en terrasses, une bougie sur chacune
 * L'allée (|x| < 0,15, z > 0,75) et le rond du devant (centre 0 ; 0,42, rayon 0,36) restent plats et libres : le cortège s'y
 * arrête (`render/funeral.ts`), face au monument.
 */
const PI = Math.PI, WHITE = 0xfaf6ea, PEBBLE = 0xf2eee4, PINK = 0xf0b0b8, YEL = 0xf2d870, RED = 0xd8484a, GRASS = 0x6f9a48;

/** Fleur ou galet : un octaèdre. 8 triangles */
const dotF = (f: Lean, x: number, y: number, z: number, r: number, c: number, sy = 0.8) => f.add(new THREE.OctahedronGeometry(r).scale(1, sy, 1), x, y + r * sy * 0.7, z, c, false, 0, 0, x * 11 + z * 7);
/** Couronne de fleurs posée à plat */
function wreath(f: Lean, x: number, y: number, z: number, r: number, seed: number, n = 6) { const C = [WHITE, YEL, RED, PINK]; for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; dotF(f, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.0125, C[Math.floor(H(k, seed) * 4)]); } }
/** Gravier de corail blanc ratissé en vagues : une ligne en arc, à plat. 2 triangles par pas */
function ripple(f: Lean, P: (t: number) => [number, number], w: number, n: number, c = PEBBLE, y = 0.003) {
  const o: number[] = []; for (let k = 0; k < n; k++) { const [a, b] = P(k / n), [d, e] = P((k + 1) / n), L = Math.hypot(d - a, e - b) || 1, nx = (-(e - b) / L) * w, nz = ((d - a) / L) * w; o.push(a - nx, 0, b - nz, d + nx, 0, e + nz, d - nx, 0, e - nz, a - nx, 0, b - nz, a + nx, 0, b + nz, d + nx, 0, e + nz); }
  soup(f, o, 0, y, 0, c);
}

// ---------- Âge 0 : la pirogue de pierres ----------

/** La coque de pierres : à la fraction s (-1 la poupe, 1 la proue), sa demi-largeur ; elle va de x = -0.9 à x = 0.9 */
const HULL = { z: -0.56, L: 0.88, w: 0.27 }, half = (s: number) => HULL.w * Math.pow(Math.max(0, 1 - s * s), 0.82);

function stoneCanoe(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], grass = [GRASS, 0x628f4e, 0x7f9a44][v], sail = [0xf0e8d4, 0xe8dcc0, 0xf4eee0][v], { z: Z, L, w: W } = HULL;
  soil(f, [[0, 0.6, 0.42]], P0.sand, 1310); soil(f, [[-0.3, -0.42, 0.62], [0.36, -0.42, 0.6]], 0xb8a884, 1312);
  // la mer de gravier blanc : les vagues que la proue ouvre, le sillage derrière la poupe
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) ripple(f, (t) => { const u = 0.95 - t * (1.5 - k * 0.2); return [u, Z + s * (0.03 + (W + 0.045 + k * 0.05) * Math.pow(Math.min(1, t * 1.9), 0.7) + Math.sin(t * 12 + k) * 0.008)]; }, 0.0115, 13);
  // les pierres dressées : la ligne du plat-bord se relève à la proue et à la poupe
  for (const s of [-1, 1]) for (let k = 0; k < 19; k++) { const u = -0.95 + (k / 18) * 1.9, h = 0.1 + 0.22 * Math.pow(Math.abs(u), 3) + H(k, 1320 + s) * 0.025; standing(f, u * L, Z + s * half(u), 0.046, h, 1330 + k * 3 + s, k % 3 ? P0.basalt : P0.basaltL); }
  standing(f, L + 0.02, Z, 0.062, 0.6, 1371, P0.basaltL); standing(f, -L - 0.01, Z, 0.055, 0.46, 1372, P0.basaltL); f.add(new THREE.TorusGeometry(0.052, 0.008, 3, 8).rotateX(PI / 2 + 0.15), L + 0.02, 0.42, Z, WHITE);
  // dedans, l'herbe et les fleurs blanches ; chaque famille a son banc, une pierre plate en travers, ses fleurs, sa lampe dans une noix
  { const o: number[] = [], n = 14, P = (i: number, s: number, k: number): number[] => { const u = -0.95 + (i / n) * 1.9; return [u * L, k ? 0.075 : 0.012, s * half(u) * (k ? 0.55 : 0.92)]; }; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = P(i, s, 0), b = P(i + 1, s, 0), c = P(i + 1, s, 1), d = P(i, s, 1); if (s > 0) o.push(...a, ...b, ...c, ...a, ...c, ...d); else o.push(...b, ...a, ...d, ...b, ...d, ...c); } for (let i = 0; i < n; i++) { const a = P(i, -1, 1), b = P(i + 1, -1, 1), c = P(i + 1, 1, 1), d = P(i, 1, 1); o.push(...d, ...c, ...b, ...d, ...b, ...a); } soup(f, o, 0, 0, Z, grass); }
  for (const [i, u] of [-0.62, -0.38, -0.14, 0.3, 0.54].entries()) { const h = half(u) * 0.86, x = u * L; f.shell('b', 0.085, 0.03, h * 2, x, 0.07, Z, i % 2 ? P1.coral : P0.basaltL); if (i % 2) f.box(0.05, 0.005, h * 1.5, x, 0.1, Z, P0.tapa); for (const s of [-1, 1]) dotF(f, x, 0.1, Z + s * h * 0.6, 0.014, [YEL, RED, WHITE, PINK, YEL][i]); f.wall(0.017, 0.01, 0.014, 6, x + 0.012, 0.1, Z, 0x5e4430); f.add(new THREE.OctahedronGeometry(0.016).scale(0.85, 1.9, 0.85), x + 0.012, 0.13, Z, P0.fire, 'neon'); }
  for (let k = 0; k < 30; k++) { const u = -0.8 + H(k, 1341) * 1.6, z = (H(k, 1342) - 0.5) * 1.1 * half(u); if (Math.abs(((u + 1.86) % 0.24) - 0.0) < 0.05) continue; dotF(f, u * L, 0.074, Z + z, 0.011, k % 5 ? WHITE : YEL); }
  // le mât et la voile de tapa blanc, que le vent gonfle
  { const x = 0.08; f.tube([x, 0.07, Z], [x + 0.03, 0.98, Z], 0.0125, P0.post, false, 6); lash(f, [x, 0.07, Z], [x + 0.03, 0.98, Z], 0.5, 0.0125, [P0.sennit]); for (let k = 0; k < 5; k++) { const a = k * 1.26; dotF(f, x + Math.cos(a) * 0.045, 0.075, Z + Math.sin(a) * 0.045, 0.022, k % 2 ? P0.basalt : P0.basaltL); }
    const pv = f.w(x, 0.2, Z), S = f.on(K.sway(pv, [0, 1, 0], 0.05, 0.35), pv); clawSail(S, x, 0.2, Z, 0.78, { ry: 0.12, c: sail, c2: dark(sail, 0.93) }); for (const [u, y] of [[0.05, 0.5], [0.12, 0.62], [0.03, 0.68]]) S.box(0.05, 0.007, 0.004, x + u, y, Z + 0.052, P0.tapaBrown, false, 0.2, -0.12); }
  // le balancier de galets blancs, au premier plan, et ses deux bras
  for (let k = 0; k < 13; k++) f.add(new THREE.OctahedronGeometry(0.044 - Math.abs(k - 6) * 0.002).scale(1.45, 0.8, 0.85), -0.6 + k * 0.1, 0.02, -0.03, k % 2 ? P1.coral : PEBBLE); for (const x of [-0.34, 0.34]) for (let k = 0; k < 4; k++) f.add(new THREE.OctahedronGeometry(0.028).scale(0.9, 0.7, 1.3), x, 0.013, -0.085 - k * 0.063, k % 2 ? P1.coral : PEBBLE);

  // ceux qui viennent : une ancienne pose des fleurs à la proue ; un homme assis près de son banc ; la petite fait au revoir
  { const g = elder(K, f, 0.76, -0.2, PI - 0.5, cloth(0, 2), { bun: true, L: [-0.02, 0.1, 0.075], R: [0.03, 0.1, 0.075] }); for (let k = 0; k < 4; k++) dotF(g, -0.012 + (k % 2) * 0.026, 0.1 + (k > 1 ? 0.014 : 0), 0.09, 0.0125, k % 2 ? WHITE : YEL); }
  folk(K, f, -0.56, -0.15, PI + 0.2, cloth(0, 1), { sit: true, y: 0.02, L: [-0.02, 0.05, 0.075], R: [0.03, 0.05, 0.07] });
  folk(K, f, 0.52, 0.13, PI + 0.2, cloth(0, 4), { long: true, L: [-0.05, 0.095, 0.03] }); kid(K, f, 0.455, 0.15, PI + 0.1, cloth(0, 3), { R: [0.05, 0.215, 0.03], L: [-0.045, 0.12, 0.02], work: { s: 1, amp: 0.35, freq: 0.7, axis: [0, 0, 1] } });
  // l'étal des offrandes, les petits tertres au bord, l'arbre à fer qui veille, les feuilles rouges de l'allée
  { const g = f.sub(-0.66, 0.36, 0.3); for (const a of [-1, 1]) for (const b of [-1, 1]) g.wall(0.0055, 0.0065, 0.13, 4, a * 0.075, 0, b * 0.05, P0.postD); g.box(0.19, 0.01, 0.13, 0, 0.13, 0, P0.post); for (const [x, z, r, c] of [[-0.05, 0, 0.028, 0x9ab84a], [0.012, 0.022, 0.026, 0x6a4a2a], [0.055, -0.015, 0.024, 0xe8b83a], [0.01, -0.03, 0.02, WHITE]]) dotF(g, x, 0.14, z, r, c, 1); gourd(g, -0.13, 0, 0.05, 1.1); }
  for (const [x, z, s] of [[-0.6, 0.68, 0.9], [0.84, 0.38, 0.95], [0.6, 0.62, 0.8]]) { f.add(new THREE.IcosahedronGeometry(1, 0).scale(0.13 * s, 0.05 * s, 0.1 * s), x, 0, z, grass); standing(f, x - 0.02, z - 0.1 * s, 0.024, 0.1 + s * 0.03, Math.round(x * 70 + 1380), P0.basaltL); for (let k = 0; k < 4; k++) dotF(f, x - 0.06 + k * 0.04, 0, z + 0.1 * s, 0.011, k % 2 ? PEBBLE : 0xe8d0c0); dotF(f, x, 0.045 * s, z, 0.014, RED); }
  { const x = -0.84, z = 0.0; f.tube([x, 0, z], [x + 0.03, 1.02, z], 0.022, 0x5e4a3e, false, 5); for (let k = 0; k < 10; k++) { const a = k * 1.7, y = 0.4 + k * 0.066, d = 0.15 - k * 0.011, e: V3 = [x + 0.015 + Math.cos(a) * d, y + 0.05, z + Math.sin(a) * d]; f.tube([x + 0.015, y - 0.03, z], e, 0.006, 0x5e4a3e, false, 3); f.add(new THREE.IcosahedronGeometry(0.066 - k * 0.002, 0).scale(1, 1.7, 1), e[0], y, e[2], [0x3e5e3a, 0x4a6c40, 0x365234][k % 3]); } }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) fern(f, s * 0.2, 0.84 + k * 0.05, 0.05, 1390 + k + s * 7, 0x9a3a42); for (let k = 0; k < 5; k++) f.add(new THREE.CircleGeometry(0.042 - k * 0.002, 6).rotateX(-PI / 2), (k % 2 ? 1 : -1) * 0.022, 0.003, 0.97 - k * 0.09, k % 2 ? P0.basaltL : P1.coralD);
  for (const s of [-1, 1]) torch(f, s * 0.43, 0, 0.4, 0.27); torch(f, 0.95, 0, -0.12, 0.3); for (const [x, z, s] of [[0.93, 0.08, 0.08], [-0.94, 0.26, 0.07], [0.2, -0.95, 0.07]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), 0x5e8f3e);
  cocotier(f, 0.62, -0.95, 0.9, 1395, { lean: 0.06, ry: 0.5, leaf, crown: 0.2 }); cocotier(f, -0.9, 0.84, 0.6, 1396, { lean: 0.05, ry: 2.8, leaf, crown: 0.18 }); tern(f, L + 0.02, 0.655, Z, 0.4); tern(f, -0.42, 0.045, -0.03, 2.2);

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[-0.24, -0.42, 0.5], [0.26, -0.42, 0.5]], 0xb8a884, 1312); for (const s of [-1, 1]) { ripple(q, (t) => { const u = 0.93 - t * 1.6; return [u, Z + s * (0.04 + (W + 0.06) * Math.pow(Math.min(1, t * 1.9), 0.7))]; }, 0.013, 6); for (let k = 0; k < 11; k++) { const u = -0.94 + (k / 10) * 1.88; q.wall(0.036, 0.052, 0.12 + 0.22 * Math.pow(Math.abs(u), 3), 4, u * L, 0, Z + s * half(u), k % 2 ? P0.basalt : P0.basaltL); } }
  q.wall(0.02, 0.06, 0.63, 4, L + 0.02, 0, Z, P0.basaltL); q.wall(0.02, 0.055, 0.48, 4, -L - 0.01, 0, Z, P0.basaltL); { const o: number[] = [], n = 6; for (let i = 0; i < n; i++) { const a = -0.95 + (i / n) * 1.9, b = -0.95 + ((i + 1) / n) * 1.9; o.push(a * L, 0, half(a) * 0.9, b * L, 0, half(b) * 0.9, b * L, 0, -half(b) * 0.9, a * L, 0, half(a) * 0.9, b * L, 0, -half(b) * 0.9, a * L, 0, -half(a) * 0.9); } soup(q, o, 0, 0.06, Z, grass); } for (const [i, u] of [-0.62, -0.38, -0.14, 0.3, 0.54].entries()) q.shell('b', 0.085, 0.045, half(u) * 1.7, u * L, 0.06, Z, i % 2 ? P1.coral : P0.basaltL);
  q.tube([0.08, 0.06, Z], [0.11, 0.98, Z], 0.013, P0.post, false, 3); clawSail(q, 0.08, 0.2, Z, 0.78, { ry: 0.12, c: sail, c2: dark(sail, 0.93), far: true }); q.shell('b', 1.26, 0.035, 0.055, 0, 0, -0.03, PEBBLE); for (const x of [-0.34, 0.34]) q.shell('b', 0.04, 0.02, 0.24, x, 0, -0.18, PEBBLE);
  for (const [x, z, c, h] of [[0.76, -0.2, 2, 0.14], [-0.56, -0.15, 1, 0.09], [0.52, 0.13, 4, 0.14], [0.455, 0.15, 3, 0.1]]) dot(q, x, 0, z, cloth(0, c), h); q.shell('', 0.19, 0.05, 0.13, -0.66, 0.12, 0.36, P0.post); q.tube([-0.82, 0, 0], [-0.82, 0.5, 0], 0.022, 0x5e4a3e, false, 3); q.cone(0.17, 0.78, 6, -0.82, 0.32, 0, 0x3e5e3a); for (const [x, z] of [[-0.43, 0.4], [0.43, 0.4]]) { q.tube([x, 0, z], [x, 0.27, z], 0.01, P0.bamboo, false, 3); q.cone(0.02, 0.06, 4, x, 0.27, z, P0.fire, 'neon'); }
  cocotier(q, 0.62, -0.86, 0.9, 1395, { far: true, lean: 0, crown: 0.14 }); cocotier(q, -0.84, 0.82, 0.6, 1396, { far: true, lean: 0, crown: 0.13 });
}

// ---------- Âge 1 : l'arbre des ancêtres ----------

/** Tombe à galets blancs : bordure de basalte, lit de corail, pierre au chevet (-z), fleurs. 60 triangles */
function grave(f: Lean, x: number, z: number, ry: number, seed: number, k = 1) {
  const g = f.sub(x, z, ry, k); g.shell('b', 0.17, 0.05, 0.28, 0, 0, 0, seed % 2 ? P0.basalt : dark(P0.basaltL, 0.86)); g.plate(0.145, 0.012, 0.25, 0, 0.05, 0, PEBBLE); standing(g, 0, -0.135, 0.034, 0.13 + H(seed, 2) * 0.05, seed, P0.basaltL);
  if (seed % 3 === 0) { g.box(0.176, 0.005, 0.1, 0, 0.06, 0.03, P0.tapa); g.box(0.178, 0.006, 0.014, 0, 0.0605, 0.03, P0.tapaBrown); } else wreath(g, 0, 0.06, 0.03, 0.036, seed, 5);
}
/** Le frangipanier : fourches grises, une rosette de feuilles et un bouquet au bout de chaque branche. Rend la place des bouquets */
function frangipani(f: Lean, x: number, y: number, z: number, s: number, leaf: number, fl: number[], seed: number, far = false): V3[] {
  const g = up(f.sub(x, z, 0, s), y), B = 0x9a8a78, tips: V3[] = [];
  if (far) g.tube([0, 0, 0], [0, 0.42, 0], 0.06, B, false, 4); else { g.wall(0.055, 0.085, 0.24, 7, 0, 0, 0, B); for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.5; g.tube([Math.cos(a) * 0.15, -0.01, Math.sin(a) * 0.15], [Math.cos(a) * 0.03, 0.12, Math.sin(a) * 0.03], 0.024, dark(B, 0.88), false, 4); } }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.2, m: V3 = [Math.cos(a) * 0.2, 0.44 + H(i, seed) * 0.08, Math.sin(a) * 0.18]; g.tube([0, 0.2, 0], m, 0.033, i % 2 ? B : dark(B, 0.92), false, far ? 3 : 5);
    for (let j = 0; j < 2; j++) { const b = a + (j ? 0.42 : -0.42), r = 0.36 + H(i * 2 + j, seed + 1) * 0.1, t: V3 = [Math.cos(b) * r, 0.62 + H(i * 2 + j, seed + 2) * 0.16, Math.sin(b) * r * 0.9]; g.tube(m, t, 0.018, B, false, far ? 3 : 4); tips.push(t); }
  }
  { const m: V3 = [0.01, 0.6, 0]; g.tube([0, 0.2, 0], m, 0.03, B, false, far ? 3 : 5); for (const [u, w] of [[-0.1, -0.06], [0.11, 0.05], [0.0, 0.12]]) { const t: V3 = [u, 0.86 + u * 0.3, w]; if (!far) g.tube(m, t, 0.017, B, false, 4); tips.push(t); } }
  tips.forEach((t, i) => {
    g.add(new THREE.IcosahedronGeometry(0.15, 0).scale(1, 0.42, 1), t[0], t[1] + 0.02, t[2], i % 2 ? leaf : dark(leaf, 0.86), false, 0, 0, i); if (far) { g.add(new THREE.OctahedronGeometry(0.13).scale(1, 0.6, 1), t[0], t[1] + 0.065, t[2], fl[i % fl.length], false, 0, 0, i); return; }
    g.add(new THREE.IcosahedronGeometry(0.095, 0).scale(1, 0.55, 1), t[0], t[1] + 0.08, t[2], fl[i % fl.length], false, 0, 0, i * 2); for (let k = 0; k < 5; k++) { const b = k * 1.257 + i; dotF(g, t[0] + Math.cos(b) * 0.115, t[1] + 0.045, t[2] + Math.sin(b) * 0.115, 0.025, k % 2 ? fl[(i + 1) % fl.length] : YEL); }
  });
  return tips;
}

function ancestorTree(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], fl = [[0xfffaf0, 0xfdeee6, 0xfffaf0], [0xf6c0c8, 0xfadcdc, 0xf2a8b4], [0xfff0c8, 0xfffaf0, 0xf8e0a0]][v], coral = [P1.coral, 0xd8ccb4, 0xe2dccc][v], TZ = -0.5;
  soil(f, [[0, 0.52, 0.42], [-0.56, 0.3, 0.32], [0.56, 0.3, 0.32]], P0.sand, 1410);
  // le tombeau de corail à trois gradins, grandes dalles taillées ; l'arbre a poussé au sommet, ses racines descendent les marches
  for (const [w, d, h, y] of [[1.16, 0.84, 0.11, 0], [0.86, 0.6, 0.1, 0.11], [0.56, 0.38, 0.09, 0.21]]) { const g = up(f.sub(0, TZ), y); g.shell('b', w, h, d, 0, 0, 0, coral); g.shell('b', w + 0.014, 0.016, d + 0.014, 0, h - 0.016, 0, dark(coral, 1.06)); const n = Math.round(w / 0.19); for (let k = 1; k < n; k++) { g.plate(0.005, h - 0.02, 0.003, -w / 2 + (k * w) / n, 0, d / 2, dark(coral, 0.68)); } for (const s of [-1, 1]) for (let k = 1; k < 4; k++) g.sub((s * w) / 2, 0, (s * PI) / 2).plate(0.005, h - 0.02, 0.003, -d / 2 + (k * d) / 4, 0, 0, dark(coral, 0.68)); }
  f.add(new THREE.IcosahedronGeometry(1, 0).scale(0.2, 0.05, 0.15), 0, 0.3, TZ, GRASS); frangipani(f, 0, 0.31, TZ, 0.98, leaf, fl, 1420);
  { const R = (x: number, z: number, P: V3[]) => { let a: V3 = [x, 0.33, z]; for (const b of P) { f.tube(a, b, 0.013, 0x8a7a68, false, 4); a = b; } }; R(0.06, TZ + 0.06, [[0.14, 0.31, TZ + 0.2], [0.17, 0.215, TZ + 0.215], [0.2, 0.215, TZ + 0.31], [0.21, 0.11, TZ + 0.32]]); R(-0.06, TZ + 0.06, [[-0.2, 0.31, TZ + 0.19], [-0.22, 0.215, TZ + 0.21], [-0.29, 0.215, TZ + 0.3]]); R(0.07, TZ, [[0.29, 0.31, TZ + 0.02], [0.3, 0.215, TZ + 0.03], [0.42, 0.21, TZ + 0.06], [0.44, 0.11, TZ + 0.07]]); }
  // la pierre de l'ancêtre au pied, un collier de fleurs, les offrandes sur la première marche
  standing(f, 0, -0.03, 0.045, 0.24, 1431, P0.basaltL); f.add(new THREE.TorusGeometry(0.044, 0.008, 3, 8).rotateX(PI / 2 + 0.2), 0, 0.17, -0.028, YEL); for (const [x, c] of [[-0.26, 0x9ab84a], [-0.2, 0xe8b83a], [0.33, WHITE], [0.39, RED]]) dotF(f, x, 0.11, -0.13, 0.024, c, 0.9); basket(f, 0.24, 0, -0.03, 0.032, WHITE); gourd(f, -0.33, 0.11, -0.13, 1.2);

  // les tombes des familles, sous les branches ; l'enclos de basalte bas, ses deux poteaux sculptés
  for (const s of [-1, 1]) { grave(f, s * 0.52, 0.12, s * -0.2, 1441 + s, 0.95); grave(f, s * 0.76, 0.18, s * -0.2, 1445 + s, 0.95); grave(f, s * 0.58, 0.52, s * -0.25, 1450 + s, 0.95); grave(f, s * 0.82, 0.58, s * -0.25, 1454 + s, 0.95); }
  { const W = (x: number, z: number, w: number, ry: number, seed: number) => { const g = f.sub(x, z, ry); g.shell('b', w, 0.07, 0.06, 0, 0, 0, P0.basalt); const n = Math.round(w / 0.115); for (let k = 0; k < n; k++) { const h = 0.02 + H(k, seed) * 0.022; g.shell('b', (w / n) * 0.9, h, 0.05 + H(k, seed + 1) * 0.018, -w / 2 + ((k + 0.5) * w) / n, 0.07, 0, H(k, seed + 2) > 0.5 ? P0.basaltL : dark(P0.basalt, 1.15)); } }; for (const s of [-1, 1]) { W(s * 0.95, 0.0, 1.88, PI / 2, 1460 + s); W(s * 0.585, 0.92, 0.68, 0, 1464 + s); } W(0, -0.95, 1.84, 0, 1468); }
  for (const s of [-1, 1]) { carvedPost(f, s * 0.22, 0, 0.92, 0.42, 0.022, { face: true }); torch(f, s * 0.42, 0, 0.72, 0.25); }
  // l'allée de dalles claires
  slabs(f, -0.12, 0.12, 0.06, 0.98, 2, 7, 0.004, [coral, dark(coral, 0.9), dark(coral, 0.96)], 1475);

  // les fleurs tombées : sur les gradins, sur les tombes, sur l'allée ; quelques-unes en l'air
  for (let k = 0; k < 52; k++) { const a = H(k, 1481) * 6.3, r = 0.12 + Math.sqrt(H(k, 1482)) * 0.72, x = Math.cos(a) * r, z = TZ + 0.12 + Math.sin(a) * r * 0.86; if (z < -0.9 || Math.abs(x) > 0.9) continue; const ax = Math.abs(x), dz = Math.abs(z - TZ), y = ax < 0.28 && dz < 0.19 ? 0.3 : ax < 0.43 && dz < 0.3 ? 0.21 : ax < 0.58 && dz < 0.42 ? 0.11 : 0; f.add(new THREE.CircleGeometry(0.0165, 5).rotateX(-PI / 2), x, y + 0.006, z, k % 4 ? fl[k % 3] : YEL); }
  { const pv = f.w(0, 0.9, TZ), S = f.on(K.sway(pv, [0, 0, 1], 0.09, 0.4), pv); for (const [x, y, z] of [[0.42, 0.66, 0.02], [-0.38, 0.5, 0.06], [0.2, 0.42, 0.14], [-0.6, 0.72, -0.28], [0.58, 0.4, -0.1], [-0.16, 0.6, 0.1]]) dotF(S, x, y, z, 0.0145, x > 0 ? fl[0] : fl[1], 0.4); }

  // celle qui balaie l'allée et laisse les pétales sur les pierres ; le vieil homme assis contre le gradin, sa petite-fille
  { const g = folk(K, f, 0.42, 0.34, -1.0, cloth(1, 2), { long: true, L: [-0.02, 0.1, 0.07], R: [0.035, 0.13, 0.055], work: { s: 1, amp: 0.16, freq: 0.8 } }); g.tube([0.035, 0.16, 0.05], [-0.03, 0.03, 0.125], 0.0045, P0.bamboo, false, 4); g.add(new THREE.ConeGeometry(0.026, 0.055, 5).rotateX(-0.6), -0.036, 0.024, 0.135, P0.thatch); }
  elder(K, f, -0.43, -0.03, 0.35, cloth(1, 0), { sit: true, y: 0.03, L: [-0.045, 0.045, 0.05], R: [0.05, 0.07, 0.05] }); kid(K, f, -0.345, 0.0, 0.1, cloth(1, 3), { sit: true, y: 0.02, L: [-0.05, 0.1, 0.03] });
  // deux qui se recueillent devant une tombe ; le frère aîné qui arrive avec une palme tressée de fleurs
  { const g = folk(K, f, -0.78, 0.8, PI - 0.1, cloth(1, 4), { L: [-0.012, 0.1, 0.05], R: [0.014, 0.1, 0.05] }); void g; folk(K, f, -0.7, 0.8, PI + 0.1, cloth(1, 1), { long: true, L: [-0.03, 0.07, 0.04], R: [0.045, 0.1, 0.0] }); }
  tern(f, 0.36, 0.99, TZ + 0.1, 0.6); tern(f, -0.3, 1.06, TZ - 0.1, 2.4); for (const [x, z, s, c] of [[0.36, 0.86, 0.06, 0x9a3a42], [-0.36, 0.86, 0.06, 0x9a3a42], [0.86, -0.3, 0.08, 0x5e8f3e], [-0.86, -0.34, 0.08, 0x5e8f3e], [0.8, -0.84, 0.09, 0x9a3a42]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c); cocotier(f, -0.8, -0.8, 0.82, 1495, { lean: 0.04, ry: 2.6, leaf, crown: 0.18 });

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0, 0.44, 0.44]], P0.sand, 1410); for (const [w, d, h, y] of [[1.16, 0.84, 0.11, 0], [0.86, 0.6, 0.1, 0.11], [0.56, 0.38, 0.09, 0.21]]) q.shell('b', w, h, d, 0, y, TZ, coral); frangipani(q, 0, 0.3, TZ, 0.98, leaf, fl, 1420, true); q.wall(0.03, 0.045, 0.26, 4, 0, 0, -0.03, P0.basaltL);
  for (const s of [-1, 1]) { for (const [x, z] of [[0.52, 0.12], [0.76, 0.18], [0.58, 0.52], [0.82, 0.58]]) { q.shell('b', 0.16, 0.05, 0.27, s * x, 0, z, P0.basalt, false, 0, s * -0.22); q.plate(0.135, 0.012, 0.23, s * x, 0.05, z, PEBBLE, false, 0, s * -0.22); } q.shell('b', 0.06, 0.1, 1.88, s * 0.95, 0, 0, P0.basalt); q.shell('b', 0.68, 0.1, 0.06, s * 0.585, 0, 0.92, P0.basalt); q.wall(0.02, 0.024, 0.5, 4, s * 0.22, 0, 0.92, P1.carved); q.tube([s * 0.42, 0, 0.72], [s * 0.42, 0.25, 0.72], 0.01, P0.bamboo, false, 3); q.cone(0.02, 0.06, 4, s * 0.42, 0.25, 0.72, P0.fire, 'neon'); }
  q.shell('b', 1.84, 0.1, 0.06, 0, 0, -0.95, P0.basalt); q.shell('b', 0.24, 0.005, 0.92, 0, 0, 0.52, coral); for (const [x, z, c, h] of [[0.42, 0.34, 2, 0.14], [-0.43, -0.03, 0, 0.09], [-0.345, 0, 3, 0.07], [-0.78, 0.8, 4, 0.14], [-0.7, 0.8, 1, 0.14]]) dot(q, x, 0, z, cloth(1, c), h); cocotier(q, -0.8, -0.8, 0.82, 1495, { far: true, lean: 0, crown: 0.14 }); for (let k = 0; k < 10; k++) q.add(new THREE.CircleGeometry(0.03, 3).rotateX(-PI / 2), (H(k, 1483) - 0.5) * 1.1, 0.112, TZ + 0.36 + (k % 2) * 0.04, fl[k % 3]);
}

// ---------- Âge 2 : les proues ----------

/** Une proue de pirogue dressée, creux tourné vers +z local : la coque, le plat-bord, deux bancs, l'étrave sculptée et ses plumes. 110 triangles, 26 de loin */
function prow(f: Lean, x: number, y: number, z: number, h: number, w: number, c: number, o: { ry?: number; seed?: number; far?: boolean } = {}) {
  const g = up(f.sub(x, z, o.ry ?? 0), y), n = o.far ? 2 : 5, out: number[][] = [[], []], ins: number[] = [], at = (k: number): V3[] => { const t = k / n, r = w * Math.pow(1 - t * t * 0.985, 0.55), d = w * 0.95 * Math.pow(1 - t * 0.86, 0.6), b = -0.16 * h * t * t; return [[-r, h * t, b], [-r * 0.62, h * t, b - d * 0.72], [0, h * t, b - d], [r * 0.62, h * t, b - d * 0.72], [r, h * t, b]]; };
  for (let k = 0; k < n; k++) { const A = at(k), B = at(k + 1); for (let i = 0; i < 4; i++) { const q = out[i === 1 || i === 2 ? 1 : 0]; q.push(...A[i], ...B[i], ...A[i + 1], ...A[i + 1], ...B[i], ...B[i + 1]); ins.push(...A[i], ...A[i + 1], ...B[i], ...A[i + 1], ...B[i + 1], ...B[i]); } if (!o.far) for (const e of [0, 4]) g.tube(A[e], B[e], 0.0085, dark(c, 1.25), false, 4); }
  soup(g, out[0], 0, 0, 0, c); soup(g, out[1], 0, 0, 0, dark(c, 0.8)); soup(g, ins, 0, 0, 0.001, dark(c, 0.5)); const T = at(n)[4], tz = T[2]; g.box(0.03, 0.12, 0.022, 0, h - 0.01, tz - 0.012, P1.carved); if (o.far) return;
  // (l'étrave : deux volutes ajourées, une touffe de plumes blanches et noires ; les bancs, une rangée de nacres)
  for (const [q, r] of [[0.035, 0.026], [0.088, 0.02]]) g.add(new THREE.TorusGeometry(r, 0.007, 3, 7), 0, h + q, tz + 0.002, P1.carved); for (let k = 0; k < 3; k++) facet(g, [[-0.012 + k * 0.012, h + 0.1, tz], [-0.034 + k * 0.026, h + 0.18, tz - 0.02], [-0.018 + k * 0.026, h + 0.185, tz - 0.02], [0.0 + k * 0.012, h + 0.1, tz]], k % 2 ? P2.lashBlack : WHITE, true);
  for (const t of [0.3, 0.58]) { const r = w * Math.pow(1 - t * t * 0.985, 0.55), b = -0.16 * h * t * t; g.box(r * 1.9, 0.02, 0.028, 0, h * t, b - 0.02, dark(c, 0.95)); lash(g, [-r, h * t + 0.01, b - 0.02], [r, h * t + 0.01, b - 0.02], 0.12, 0.012); lash(g, [-r, h * t + 0.01, b - 0.02], [r, h * t + 0.01, b - 0.02], 0.88, 0.012); }
  for (let k = 0; k < 4; k++) { const t = 0.12 + k * 0.2, r = w * Math.pow(1 - t * t * 0.985, 0.55), b = -0.16 * h * t * t; for (const s of [-1, 1]) g.plate(0.012, 0.014, 0.003, s * r * 0.97, h * t, b + 0.008, P1.nacre); }
  // (au pied, les galets blancs et une couronne)
  for (let k = 0; k < 7; k++) { const a = -0.3 + (k / 6) * (PI + 0.6); dotF(g, Math.cos(a) * (w + 0.03), 0, Math.sin(a) * 0.075 + 0.005, 0.019, PEBBLE, 0.7); } wreath(g, 0, 0, 0.045, 0.028, o.seed ?? 3, 5);
}

function prows(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), red = [PA.red, 0x8a4a2a, 0x7e3324][v], wood = [0x6e4a34, 0x5e4a3a, 0x7a5638][v], leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], grass = [PA.grass, 0x628a4e, 0x7a9048][v];
  soil(f, [[0, 0.52, 0.44], [-0.6, 0.42, 0.3], [0.6, 0.42, 0.3]], P0.sand, 1510);
  // les deux terrasses d'herbe, leurs bords de pieux
  const T1 = 0.075, T2 = 0.15; f.shell('b', 1.86, T1, 0.98, 0, 0, -0.45, P2.earth); f.plate(1.84, 0.006, 0.97, 0, T1, -0.45, grass); f.shell('b', 1.5, T2 - T1, 0.44, 0, T1, -0.7, P2.earth); f.plate(1.48, 0.006, 0.43, 0, T2, -0.7, dark(grass, 1.08));
  { const edge = (x0: number, x1: number, z: number, y0: number, h: number, n: number, seed: number) => { for (let k = 0; k < n; k++) { const x = x0 + ((x1 - x0) * k) / (n - 1); f.shell('bf', ((x1 - x0) / n) * 0.86, h + H(k, seed) * 0.02, 0.022, x, y0, z, k % 2 ? P2.palisade : dark(P2.palisade, 0.84), false, 0, PI); f.plate(((x1 - x0) / n) * 0.86, h + H(k, seed) * 0.02, 0.022, x, y0, z, k % 2 ? P2.palisade : dark(P2.palisade, 0.84)); } }; edge(-0.91, -0.17, 0.045, 0, T1, 12, 1521); edge(0.17, 0.91, 0.045, 0, T1, 12, 1522); edge(-0.73, 0.73, -0.475, T1, T2 - T1, 19, 1523); }
  for (let k = 0; k < 3; k++) f.shell('b', 0.3, 0.025 * (3 - k), 0.05, 0, 0, 0.055 + k * 0.045, k % 2 ? P0.basaltL : P1.coralD);
  // les proues dressées, en arc, tournées vers la mer ; la plus haute au milieu, celle du premier navigateur
  const PR: [number, number, number, number, number, number][] = [[-0.6, -0.68, 0.5, 0.078, 0.3, 0], [-0.33, -0.76, 0.66, 0.088, 0.14, 1], [0.0, -0.8, 0.9, 0.104, 0, 0], [0.33, -0.76, 0.62, 0.086, -0.14, 2], [0.6, -0.68, 0.54, 0.078, -0.3, 0]], PC = [red, wood, dark(red, 1.18)];
  PR.forEach(([x, z, h, w, ry, c], k) => prow(f, x, T2, z, h, w, PC[c], { ry, seed: k + 3 }));
  for (const s of [-1, 1]) prow(f, s * 0.79, T1, -0.26, 0.4, 0.066, PC[s > 0 ? 1 : 2], { ry: s * -0.5, seed: 9 + s });
  // la lampe qu'on n'éteint jamais : une colonne de pierre, sa grande coquille, sa flamme ; l'ancienne qui y verse l'huile de coco
  f.wall(0.12, 0.13, 0.04, 8, 0, T1, -0.24, P0.basalt); f.add(new THREE.CircleGeometry(0.12, 8).rotateX(-PI / 2), 0, T1 + 0.04, -0.24, P0.basaltL); f.wall(0.04, 0.055, 0.2, 6, 0, T1 + 0.04, -0.24, P0.basaltL); tapaBand(f, 0, T1 + 0.12, -0.185, 0.06, 0.03); f.wall(0.1, 0.045, 0.06, 9, 0, T1 + 0.24, -0.24, PEBBLE); f.wall(0.1, 0.092, 0.012, 9, 0, T1 + 0.3, -0.24, P1.coralD); f.add(new THREE.CircleGeometry(0.09, 9).rotateX(-PI / 2), 0, T1 + 0.285, -0.24, 0x8a6a3a); for (const [x, z, s, c] of [[0, -0.24, 1, P0.fire], [0.024, -0.222, 0.72, 0xffd890], [-0.022, -0.226, 0.6, 0xff9a48]]) f.add(new THREE.OctahedronGeometry(0.036 * s).scale(0.85, 2.6, 0.85), x, T1 + 0.285 + 0.075 * s, z, c, 'neon');
  { const g = elder(K, f, 0.2, -0.2, -PI / 2 - 0.2, P0.tapa, { bun: true, y: T1 + 0.006, skirt: P0.tapa, L: [-0.02, T1 + 0.16, 0.085], R: [0.028, T1 + 0.2, 0.08] }); gourd(g, 0.004, T1 + 0.17, 0.09, 1, 0x9a6a34); }
  // les tertres de ceux qui dorment ici, leur poteau et leur pagaie plantée
  for (const [x, z, c] of [[-0.52, -0.3, 0], [-0.3, -0.2, 1], [0.5, -0.32, 1]] as [number, number, number][]) { f.add(new THREE.IcosahedronGeometry(1, 0).scale(0.085, 0.045, 0.13), x, T1, z, dark(grass, 0.9)); carvedPost(f, x, T1, z - 0.15, 0.2, 0.014, { face: true }); if (c) { f.tube([x + 0.045, T1, z - 0.13], [x + 0.06, T1 + 0.2, z - 0.14], 0.005, P0.post, false, 4); f.box(0.034, 0.075, 0.007, x + 0.0625, T1 + 0.19, z - 0.14, red); } for (let k = 0; k < 5; k++) dotF(f, x - 0.05 + k * 0.025, T1, z + 0.14, 0.012, k % 2 ? PEBBLE : 0xe8d0c0); dotF(f, x, T1 + 0.04, z + 0.02, 0.016, c ? RED : WHITE); }

  // un père et sa fille, la main sur le bois ; deux frères qui font brûler une torche neuve ; celui qui attend, assis face au large
  folk(K, f, -0.36, -0.58, PI + 0.1, cloth(2, 2), { y: T2 + 0.006, R: [-0.01, T2 + 0.17, 0.09], L: [-0.045, T2 + 0.09, 0.03] }); kid(K, f, -0.44, -0.58, PI, cloth(2, 5), { y: T2 + 0.006, long: true, L: [-0.03, 0.18 + T2, 0.07], R: [0.045, 0.13 + T2, 0.03] });
  folk(K, f, 0.62, 0.14, PI + 0.25, cloth(2, 1), { long: true, L: [-0.012, 0.1, 0.05], R: [0.014, 0.1, 0.05] }); folk(K, f, 0.71, 0.16, PI + 0.1, cloth(2, 4), { L: [-0.03, 0.08, 0.04], R: [0.03, 0.08, 0.04] }); folk(K, f, -0.62, 0.13, PI - 0.3, cloth(2, 0), { sit: true, y: 0.02, L: [-0.03, 0.05, 0.07], R: [0.03, 0.05, 0.07] });
  // dehors : la porte de bois rouge, les torches de l'allée, les pagaies croisées, les cordylines
  for (const s of [-1, 1]) { carvedPost(f, s * 0.28, 0, 0.93, 0.4, 0.024, { c: red, face: true }); torch(f, s * 0.44, 0, 0.36, 0.28); for (let k = 0; k < 3; k++) fern(f, s * (0.46 + k * 0.14), 0.92, 0.06, 1551 + k + s * 9, k % 2 ? 0x5e8f3e : 0x9a3a42); stoneRow(f, [s * 0.92, 0.18], [s * 0.92, 0.84], 5, 1561 + s, 0.06, 0.12); } slabs(f, -0.12, 0.12, 0.2, 0.98, 2, 6, 0.004, [P1.coral, P1.coralD, P0.basaltL], 1575);
  for (const [x, z, s] of [[0.7, 0.58, 1], [-0.68, 0.56, 1]]) { f.add(new THREE.IcosahedronGeometry(1, 0).scale(0.15 * s, 0.05, 0.11), x, 0, z, grass); standing(f, x, z - 0.12, 0.028, 0.14, Math.round(1580 + x * 9), P0.basaltL); wreath(f, x, 0.045, z, 0.036, Math.round(x * 9 + 20), 5); }
  cocotier(f, 0.86, -0.86, 0.94, 1591, { lean: 0.03, ry: 0.5, leaf, crown: 0.19 }); cocotier(f, -0.86, -0.88, 0.76, 1592, { lean: 0.03, ry: 2.6, leaf, crown: 0.17 }); tern(f, 0.0, 1.25, -0.95, 0.5); { const pv = f.w(0, 1.2, -0.4), F = f.on(K.turn(pv, [0, 1, 0], -0.16), pv); for (const [a, y] of [[0, 0], [2.4, 0.09], [4.1, 0.04]]) tern(F, Math.cos(a) * 0.42, 1.2 + y, -0.4 + Math.sin(a) * 0.42, -a + PI / 2, true, 1.25); }

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0, 0.5, 0.44]], P0.sand, 1510); q.shell('b', 1.86, T1, 0.98, 0, 0, -0.45, P2.palisade); q.plate(1.84, 0.006, 0.97, 0, T1, -0.45, grass); q.shell('b', 1.5, T2 - T1, 0.44, 0, T1, -0.7, P2.palisade); q.plate(1.48, 0.006, 0.43, 0, T2, -0.7, dark(grass, 1.08)); q.shell('b', 0.3, 0.05, 0.13, 0, 0, 0.1, P1.coralD);
  PR.forEach(([x, z, h, w, ry, c]) => prow(q, x, T2, z, h, w, PC[c], { ry, far: true })); for (const s of [-1, 1]) { prow(q, s * 0.79, T1, -0.26, 0.4, 0.066, PC[s > 0 ? 1 : 2], { ry: s * -0.5, far: true }); q.wall(0.024, 0.026, 0.46, 4, s * 0.28, 0, 0.93, red); q.tube([s * 0.44, 0, 0.36], [s * 0.44, 0.28, 0.36], 0.01, P0.bamboo, false, 3); q.cone(0.02, 0.06, 4, s * 0.44, 0.28, 0.36, P0.fire, 'neon'); q.shell('b', 0.05, 0.08, 0.7, s * 0.92, 0, 0.5, P0.basalt); q.add(new THREE.OctahedronGeometry(1).scale(0.15, 0.05, 0.11), s * 0.69, 0, 0.57, grass); }
  q.wall(0.05, 0.12, 0.24, 5, 0, T1, -0.24, P0.basaltL); q.wall(0.095, 0.04, 0.055, 6, 0, T1 + 0.24, -0.24, PEBBLE); q.add(new THREE.OctahedronGeometry(0.045).scale(0.85, 2.4, 0.85), 0, T1 + 0.38, -0.24, P0.fire, 'neon'); for (const [x, y, z, c, h] of [[0.2, T1, -0.2, -1, 0.14], [-0.36, T2, -0.58, 2, 0.14], [-0.44, T2, -0.58, 5, 0.1], [0.62, 0, 0.14, 1, 0.14], [0.71, 0, 0.16, 4, 0.14], [-0.62, 0, 0.13, 0, 0.09]]) dot(q, x, y, z, c < 0 ? P0.tapa : cloth(2, c), h, c < 0 ? PEBBLE : undefined); for (const [x, z] of [[-0.52, -0.3], [-0.3, -0.2], [0.5, -0.32]]) { q.add(new THREE.OctahedronGeometry(1).scale(0.09, 0.05, 0.13), x, T1, z, dark(grass, 0.9)); q.wall(0.014, 0.016, 0.22, 3, x, T1, z - 0.15, P1.carved); }
  cocotier(q, 0.82, -0.82, 0.94, 1591, { far: true, lean: 0, crown: 0.13 }); cocotier(q, -0.82, -0.82, 0.76, 1592, { far: true, lean: 0, crown: 0.13 });
}

// ---------- Âge 3 : le soir des lumières ----------

/** Bougie : la cire, la flamme qui garde sa couleur la nuit. 14 triangles */
function candle(f: Lean, x: number, y: number, z: number, h = 0.026) { f.wall(0.0085, 0.0095, h, 3, x, y, z, WHITE); f.add(new THREE.OctahedronGeometry(0.018).scale(0.8, 1.75, 0.8), x, y + h + 0.018, z, 0xffc870, 'neon'); }
/** Tombe de chaux : deux marches, la stèle ronde au chevet (-z), la couronne, les bougies. 100 triangles, 20 de loin */
function limeTomb(f: Lean, x: number, y: number, z: number, seed: number, o: { ry?: number; roof?: number; far?: boolean; wet?: boolean } = {}) {
  const g = up(f.sub(x, z, o.ry ?? 0), y), c = seed % 4 === 1 ? P3.limeD : P3.lime; g.shell('b', 0.17, 0.03, 0.27, 0, 0, 0.0, dark(c, 0.9)); g.shell('b', 0.13, 0.05, 0.23, 0, 0.03, -0.005, c);
  if (o.far) { g.shell('b', 0.12, 0.12, 0.024, 0, 0.05, -0.11, c); g.plate(0.05, 0.03, 0.05, 0, 0.08, 0.05, 0xffc870, 'neon'); if (o.roof) tinRoof(g, 0, 0.28, -0.01, 0.16, 0.12, 0.09, o.roof, { ry: PI / 2, far: true }); return; }
  g.shell('b', 0.12, 0.075, 0.022, 0, 0.08, -0.112, c); g.add(new THREE.CylinderGeometry(0.06, 0.06, 0.022, 9, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), 0, 0.155, -0.112, c); g.plate(0.07, 0.004, 0.002, 0, 0.13, -0.1, 0x8a7a68); g.plate(0.05, 0.004, 0.002, 0, 0.117, -0.1, 0x8a7a68);
  wreath(g, 0, 0.08, -0.03, 0.032, seed, 5); candle(g, -0.04, 0.08, 0.075); candle(g, 0.04, 0.08, 0.075, 0.02); if (seed % 2) candle(g, 0, 0.03, 0.123, 0.03);
  if (o.roof) { for (const a of [-1, 1]) for (const b of [-1, 1]) g.wall(0.006, 0.007, 0.28, 4, a * 0.09, 0, b * 0.125 - 0.005, P0.postD); tinRoof(g, 0, 0.28, -0.005, 0.14, 0.115, 0.085, o.roof, { ry: PI / 2, segs: 4 }); }
}

function eveningOfLights(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), LM = P3.lime, LD = P3.limeD, leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], RO = [[P3.paintRust, P3.paintGreen], [P3.paintGreen, P3.paintBlue], [P3.paintBlue, P3.paintRust]][v], grass = [0x7a9a50, 0x6c9450, 0x86984a][v], fl = [[0xfffaf0, 0xfdeee6], [0xf6c0c8, 0xfadcdc], [0xfff0c8, 0xf8e0a0]][v];
  soil(f, [[0, 0.52, 0.44], [-0.6, 0.4, 0.32], [0.6, 0.4, 0.32]], P0.sand, 1610);
  // la colline en trois terrasses, leurs murets de chaux, l'escalier du milieu, une bougie au bout de chaque marche
  const TY = [0.1, 0.2, 0.31], TF = [0.03, -0.3, -0.63], WD = [1.9, 1.74, 1.4]; TY.forEach((y, k) => { const d = TF[k] + 0.97; f.shell('b', WD[k], y - (k ? TY[k - 1] : 0), d, 0, k ? TY[k - 1] : 0, TF[k] - d / 2, LD); f.plate(WD[k] - 0.03, 0.006, d - 0.02, 0, y, TF[k] - d / 2, grass); for (const s of [-1, 1]) { f.shell('b', WD[k] / 2 - 0.13, 0.028, 0.034, s * (WD[k] / 4 + 0.065), y, TF[k] - 0.017, LM); f.shell('b', 0.034, 0.028, d - 0.03, s * (WD[k] / 2 - 0.017), y, TF[k] - d / 2 - 0.015, LM); } });
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) { const y0 = k ? TY[k - 1] : 0, h = ((TY[k] - y0) * (3 - i)) / 3; f.shell('b', 0.24, h, 0.034, 0, y0, TF[k] + 0.017 + i * 0.034, i % 2 ? LD : LM); for (const s of [-1, 1]) if (i !== 1) candle(f, s * 0.1, y0 + h, TF[k] + 0.017 + i * 0.034, 0.018); }
  // les tombes ; trois ont leur petit toit de tôle
  ([[-0.78, 0, 0], [-0.55, 0, 1], [-0.3, 0, 0], [0.32, 0, 0], [0.56, 0, 0], [0.8, 0, 2], [-0.7, 1, 2], [-0.44, 1, 0], [0.42, 1, 1], [0.68, 1, 0], [-0.54, 2, 0], [-0.3, 2, 0], [0.32, 2, 0], [0.56, 2, 0]] as [number, number, number][]).forEach(([x, k, r], i) => limeTomb(f, x, TY[k] + 0.006, TF[k] - 0.17, 1620 + i, { roof: r ? RO[r - 1] : undefined }));
  // tout en haut, la pierre de l'ancêtre, blanchie elle aussi, une couronne au cou, un cercle de bougies à ses pieds
  { const g = up(f.sub(0, -0.8), TY[2]); g.wall(0.13, 0.14, 0.03, 9, 0, 0, 0, LM); g.add(new THREE.CircleGeometry(0.13, 9).rotateX(-PI / 2), 0, 0.03, 0, LM); g.add(new THREE.CylinderGeometry(0.042, 0.062, 0.42, 5, 1, true).translate(0, 0.21, 0), 0, 0.03, 0, LM); g.cone(0.042, 0.05, 5, 0, 0.45, 0, LD); for (let k = 0; k < 8; k++) { const a = k * 0.785; dotF(g, Math.cos(a) * 0.055, 0.32 + Math.sin(a) * 0.014, Math.sin(a) * 0.055, 0.017, [RED, WHITE, YEL, PINK][k % 4]); candle(g, Math.cos(a + 0.4) * 0.1, 0.03, Math.sin(a + 0.4) * 0.1, 0.03); } }
  // le dos de la colline : ses contreforts, sa frise de tapa, ses niches et leurs bougies ; un frangipanier à chaque coin
  { const g = f.sub(0, -0.97, PI); for (let k = 0; k < 5; k++) { g.shell('b', 0.05, 0.26, 0.03, -0.62 + k * 0.31, 0, 0.012, LM); if (k < 4) { g.plate(0.08, 0.075, 0.003, -0.465 + k * 0.31, 0.06, 0, 0x5a5248); candle(g, -0.465 + k * 0.31, 0.06, 0.006, 0.02); } } for (const s of [-1, 1]) tapaBand(g, s * 0.31, 0.2, 0.002, 0.52, 0.035); }
  for (const s of [-1, 1]) frangipaniS(f, s * 0.84, TY[1] - 0.1, -0.84, s, leaf, fl);

  // celui qui repeint à la chaux, son seau ; la petite qui allume une bougie, sa mère la main autour de la flamme
  { const g = folk(K, f, -0.56, 0.12, PI - 0.1, P3.paintBlue, { hat: 'brim', L: [-0.04, 0.07, 0.04], R: [0.03, 0.13, 0.085], work: { s: 1, amp: 0.3, freq: 0.9 } }); g.box(0.034, 0.012, 0.02, 0.03, 0.125, 0.098, WHITE); f.wall(0.026, 0.022, 0.04, 7, -0.47, 0, 0.14, P3.iron); f.add(new THREE.CircleGeometry(0.024, 7).rotateX(-PI / 2), -0.47, 0.036, 0.14, WHITE); }
  { kid(K, f, 0.43, 0.13, PI + 0.2, 0xf2ead8, { long: true, skirt: 0xf2ead8, L: [-0.012, 0.13, 0.07], R: [0.014, 0.13, 0.07] }); candle(f, 0.415, 0.1, 0.075, 0.03); folk(K, f, 0.52, 0.16, PI + 0.6, LM, { long: true, skirt: LM, L: [-0.012, 0.13, 0.07], R: [0.03, 0.1, 0.07] }); }
  // la grand-mère, assise à côté de son mari comme chaque soir, deux bols posés entre eux
  elder(K, f, -0.18, TF[0] - 0.16, 0.25, cloth(3, 1), { bun: true, sit: true, y: TY[0] + 0.03, long: true, L: [-0.03, TY[0] + 0.06, 0.06], R: [0.03, TY[0] + 0.06, 0.06] }); for (const x of [-0.215, -0.185]) f.cup(0.012, 0.008, 0.012, 6, x, TY[0] + 0.006, TF[0] - 0.055, P0.postD);
  // la famille en blanc qui chante à mi-voix, un petit endormi sur l'épaule ; celui qui monte avec une brassée de fleurs
  { const g = f.sub(-0.66, 0.46, 2.5); for (let k = 0; k < 4; k++) { const h = folk(K, g, -0.14 + k * 0.095, (k % 2) * 0.05, 0, k % 2 ? LM : 0xf6efe0, { long: k % 2 === 0, skirt: k % 2 ? undefined : LM, hat: k === 1 ? 'brim' : undefined, L: k === 3 ? [-0.03, 0.13, 0.035] : [-0.014, 0.11, 0.05], R: [0.016, 0.11, 0.05] }); if (k !== 3) candle(h, 0.001, 0.115, 0.058, 0.03); else { h.shell('b', 0.034, 0.05, 0.028, -0.026, 0.115, 0.034, YEL); h.shell('b', 0.026, 0.026, 0.026, -0.03, 0.16, 0.028, 0x2a221e); } } }
  { const g = folk(K, f, 0.06, TF[1] - 0.12, PI - 0.1, cloth(3, 2), { y: TY[1] + 0.006, step: 0.02, L: [-0.02, TY[1] + 0.11, 0.06], R: [0.03, TY[1] + 0.11, 0.06] }); for (let k = 0; k < 6; k++) dotF(g, -0.03 + (k % 3) * 0.032, TY[1] + 0.12 + (k > 2 ? 0.02 : 0), 0.066, 0.018, [RED, WHITE, YEL, PINK][k % 4]); }
  { const g = f.sub(0.72, 0.3, -2.9); folk(K, g, 0, 0, 0, 0x3a3a44, { legs: 0x3a3a44, L: [-0.012, 0.1, 0.05], R: [0.014, 0.1, 0.05] }); folk(K, g, 0.085, 0.0, -0.15, cloth(3, 4), { long: true, L: [-0.045, 0.11, 0.0], R: [0.02, 0.1, 0.05] }); }
  // la grille ouverte, les piliers de chaux, les lampes à gaz ; les petites lampes de papier au bord de l'allée, la mare de cierges
  for (const s of [-1, 1]) { f.shell('b', 0.6, 0.075, 0.034, s * 0.62, 0, 0.945, LM); f.shell('b', 0.034, 0.075, 0.88, s * 0.93, 0, 0.5, LM); f.shell('b', 0.075, 0.24, 0.075, s * 0.3, 0, 0.945, LM); f.cone(0.06, 0.05, 4, s * 0.3, 0.24, 0.945, LD); tapaBand(f, s * 0.3, 0.17, 0.984, 0.07, 0.03); for (let k = 0; k < 4; k++) candle(f, s * (0.42 + k * 0.15), 0.075, 0.945, 0.022); for (let k = 0; k < 4; k++) candle(f, s * 0.19, 0, 0.885 - k * 0.05, 0.02); gasLamp(f, s * 0.84, 0.82, 0.32); }
  slabs(f, -0.13, 0.13, 0.14, 0.98, 2, 6, 0.004, [LM, LD, dark(LD, 0.95)], 1675);
  for (const [x, z, s, c] of [[0.86, 0.24, 0.07, 0x5e8f3e], [-0.86, 0.22, 0.07, 0x9a3a42], [0.5, 0.86, 0.05, 0x9a3a42], [-0.5, 0.86, 0.05, 0x5e8f3e]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c); cocotier(f, -0.88, 0.74, 0.7, 1691, { lean: 0.03, ry: 2.8, leaf, crown: 0.17 });

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0, 0.5, 0.44]], P0.sand, 1610); TY.forEach((y, k) => { const d = TF[k] + 0.97, y0 = k ? TY[k - 1] : 0; q.shell('b', WD[k], y - y0 + 0.02, d, 0, y0, TF[k] - d / 2, LM); q.plate(WD[k] - 0.07, 0.006, d - 0.06, 0, y + 0.018, TF[k] - d / 2, grass); q.shell('b', 0.24, (y - y0) * 0.66, 0.08, 0, y0, TF[k] + 0.04, LD); });
  ([[-0.78, 0, 0], [-0.55, 0, 1], [-0.3, 0, 0], [0.32, 0, 0], [0.56, 0, 0], [0.8, 0, 2], [-0.7, 1, 2], [-0.44, 1, 0], [0.42, 1, 1], [0.68, 1, 0], [-0.54, 2, 0], [-0.3, 2, 0], [0.32, 2, 0], [0.56, 2, 0]] as [number, number, number][]).forEach(([x, k, r], i) => limeTomb(q, x, TY[k] + 0.02, TF[k] - 0.17, 1620 + i, { roof: r ? RO[r - 1] : undefined, far: true })); q.wall(0.02, 0.062, 0.48, 5, 0, TY[2], -0.8, LM); q.wall(0.13, 0.14, 0.04, 6, 0, TY[2], -0.8, 0xffc870, 'neon');
  for (const s of [-1, 1]) { q.shell('b', 0.6, 0.075, 0.034, s * 0.62, 0, 0.945, LM); q.plate(0.5, 0.02, 0.01, s * 0.65, 0.075, 0.945, 0xffc870, 'neon'); q.shell('b', 0.034, 0.075, 0.88, s * 0.93, 0, 0.5, LM); q.shell('b', 0.075, 0.28, 0.075, s * 0.3, 0, 0.945, LM); q.tube([s * 0.84, 0, 0.82], [s * 0.84, 0.32, 0.82], 0.011, P2.lashBlack, false, 3); q.box(0.042, 0.05, 0.042, s * 0.84, 0.32, 0.82, 0xffd08a, true); frangipaniS(q, s * 0.8, TY[1] - 0.1, -0.82, s, leaf, fl, true); }
  for (const [x, z, c, h] of [[-0.56, 0.12, P3.paintBlue, 0.14], [0.43, 0.13, 0xf2ead8, 0.1], [0.52, 0.16, LM, 0.14], [-0.6, 0.42, LM, 0.14], [-0.7, 0.5, LM, 0.14], [-0.78, 0.55, LM, 0.14], [0.72, 0.3, 0x3a3a44, 0.14], [0.64, 0.31, cloth(3, 4), 0.14]]) dot(q, x, 0, z, c, h); cocotier(q, -0.84, 0.74, 0.7, 1691, { far: true, lean: 0, crown: 0.13 });
}
/** Petit frangipanier du coin des terrasses, une lanterne de papier à une branche */
function frangipaniS(f: Lean, x: number, y: number, z: number, s: number, leaf: number, fl: number[], far = false) {
  const g = up(f.sub(x, z), y), B = 0x9a8a78; g.tube([0, 0, 0], [0, far ? 0.46 : 0.3, 0], 0.024, B, false, far ? 3 : 5);
  for (let k = 0; k < (far ? 1 : 5); k++) { const a = k * 1.26 + 0.5, e: V3 = far ? [0, 0.5, 0] : [Math.cos(a) * 0.13, 0.46 + (k % 2) * 0.09, Math.sin(a) * 0.11]; if (!far) g.tube([0, 0.28, 0], e, 0.013, B, false, 4); g.add(new THREE.IcosahedronGeometry(far ? 0.19 : 0.095, 0).scale(1, far ? 0.55 : 0.5, 1), e[0], e[1] + 0.02, e[2], k % 2 ? leaf : dark(leaf, 0.88), false, 0, 0, k); g.add(new THREE.OctahedronGeometry(far ? 0.14 : 0.055).scale(1, 0.6, 1), e[0], e[1] + (far ? 0.09 : 0.065), e[2], fl[k % 2]); }
  if (!far) { g.tube([-s * 0.1, 0.46, 0.06], [-s * 0.1, 0.34, 0.06], 0.0025, P2.lashBlack, false, 3); g.wall(0.024, 0.024, 0.05, 6, -s * 0.1, 0.3, 0.06, 0xffd89a, 'neon'); }
}

export const MODELS: MahinaMaquettes = { cemetery: { size: 2, ages: { 0: stoneCanoe, 1: ancestorTree, 2: prows, 3: eveningOfLights } } };
