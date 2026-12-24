import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P5, cloth, dark } from '../kit';
import { canoeHull, cocotier, facet, fern, frond, nacreShell, pod, smokeAt, soil, soup, tapaRing, up } from '../pieces';
import { BLACK, disc, kid, lamp5, rope } from './frontForge';
import { foam, pool } from './well';

/**
 * La caserne des pompiers des Mahina (2 × 2) façon maquette (lot 12f, 24 déc. 2026), âge 5 : les poissons volants.
 * Les drones-pompes sont des poissons volants. Ils sortent d'un bassin, sautent par-dessus la cour en crachant leur eau, et
 * replongent dans l'autre : une grande roue verticale (`turn`), dont la moitié tourne sous terre. Au milieu, là où tous les jets
 * se croisent, un cuisinier essaie depuis midi de griller du poisson. Le hangar est une grande nasse tressée, la sirène une
 * conque en haut du mât
 */
const PI = Math.PI, RED = 0xc8402e, REDD = 0x8e2a20, CREAM = 0xf4ecdc, WILLOW = 0xc09a5e;

/** Poisson volant, long de 0,34, la tête vers +x, le ventre vers -y : le corps haut, deux éventails nervurés rabattus en arrière, la queue en fourche */
function flyer(f: Lean, x: number, y: number, z: number, ry: number, c: number, k = 1) {
  const g = up(f, y).sub(x, z, ry, k), R: [number, number, number, number][] = [[-0.13, 0.013, 0.005, 0.004], [-0.055, 0.036, 0.02, 0], [0.045, 0.052, 0.031, -0.004], [0.11, 0.041, 0.027, -0.002], [0.148, 0.016, 0.014, 0.002]], n = 6, T: number[] = [], B: number[] = [];
  const at = (i: number, j: number): V3 => { const a = (j / n) * PI * 2 + PI / 6; return [R[i][0], R[i][3] + Math.sin(a) * R[i][1], Math.cos(a) * R[i][2]]; };
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); (j < 3 ? T : B).push(...a, ...b, ...d, ...d, ...b, ...e); }
  soup(g, T, 0, 0, 0, c); soup(g, B, 0, 0, 0, CREAM); g.add(new THREE.CircleGeometry(0.0145, 6).rotateY(PI / 2), 0.1485, 0.002, 0, 0x2a2834);
  for (const s of [-1, 1]) {
    // l'éventail : quatre plumes d'une nervure à l'autre, le bord en dents
    const o: V3 = [0.06, 0.012, s * 0.024], tip = (t: number, r: number): V3 => { const a = 1.28 + t * 1.42; return [o[0] + Math.cos(a) * r, 0.02 + Math.sin(a) * r * 0.42, s * (0.026 + Math.sin(a) * r)]; };
    for (let i = 0; i < 4; i++) facet(g, [o, tip(i / 4, 0.18 - i * 0.022), tip((i + 0.5) / 4, 0.146 - i * 0.02), tip((i + 0.92) / 4, 0.16 - i * 0.022)], i % 2 ? c : 0xf2c49a, true);
    g.add(new THREE.OctahedronGeometry(0.0155), 0.102, 0.014, s * 0.024, 0xffe8b0, 'neon'); g.add(new THREE.OctahedronGeometry(0.0075), 0.106, 0.014, s * 0.0345, 0x2a2834);
  }
  facet(g, [[-0.12, 0.004, 0], [-0.205, 0.085, 0], [-0.222, 0.06, 0], [-0.152, 0.002, 0]], c, true); facet(g, [[-0.12, 0.004, 0], [-0.152, 0.002, 0], [-0.222, -0.062, 0], [-0.205, -0.09, 0]], c, true); facet(g, [[0.05, 0.046, 0], [-0.01, 0.092, 0], [-0.05, 0.07, 0], [-0.06, 0.03, 0]], REDD, true);
  return g;
}

function flyingFish(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), red = [RED, 0xd8683a, 0xb83a4e][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], GR = 0xd6cec8;
  soil(f, [[0.12, 0.24, 0.6], [-0.4, 0.45, 0.42], [0.62, 0.55, 0.32], [-0.3, -0.35, 0.5]], GR, 1601);

  // la roue des poissons : son axe au ras du sol, au-dessus du gril ; elle sort du bassin de gauche et rentre dans celui de droite
  const CX = 0.2, CZ = 0.2, R = 0.6, WY = 0.05;
  for (const s of [-1, 1]) { const x = CX + s * R; pod(f, x, 0, CZ, 0, [[0.225, 0], [0.225, 0.05], [0.185, 0.055]], P5.shell, { segs: 8 }); pod(f, x, 0.052, CZ, 0, [[0.215, 0], [0.205, 0.008]], P5.neon, { segs: 8, glow: 'neon' }); pool(f, x, WY - 0.008, CZ, 0.19, 14, 0x4f86a0); foam(f, x - s * 0.02, WY - 0.006, CZ, 0.12, 0x4f86a0, 10);
    // la gerbe : des lames d'eau en couronne
    for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2 + 0.2, q = 0.075 + (k % 3) * 0.014, h = 0.075 + (k % 2) * 0.045, S = Math.sin(a), C = Math.cos(a); facet(f, [[x + S * q - C * 0.017, WY - 0.01, CZ + C * q + S * 0.017], [x + S * q + C * 0.017, WY - 0.01, CZ + C * q - S * 0.017], [x + S * (q + 0.045), WY + h, CZ + C * (q + 0.045)]], k % 2 ? 0xdcecf0 : 0xb4d4e0, true); } }
  { const pv = f.w(CX, 0.02, CZ), T = f.on(K.turn(pv, [0, 0, 1], -0.07), pv);
    for (let k = 0; k < 5; k++) { tilted(T, CX, 0.02, CZ, 0, (k / 5) * PI * 2 + 0.3, (q) => { // le poisson, dessiné en haut de la roue, puis tourné autour de l'axe
      flyer(q, 0, R, 0, 0, k % 2 ? red : dark(red, 0.88), 1.3);
      // son jet, de la bouche au gril : comme il vise l'axe, il touche toujours
      { const m: V3 = [0.187, R - 0.004, 0], e: V3 = [0.02, 0.15, 0]; for (let i = 0; i < 3; i++) { const at = (t: number): V3 => [m[0] + (e[0] - m[0]) * t + Math.sin(t * PI) * 0.022, m[1] + (e[1] - m[1]) * t, 0]; q.tube(at(i / 3), at((i + 1) / 3 + 0.02), 0.005 + i * 0.0035, i % 2 ? 0xf0f8fa : 0xcfe6ee, false, 4); } } }); } }

  // le gril noyé, sa vapeur, le cuisinier en ciré qui a sorti le parapluie, et ce qui reste du menu
  { const g = f.sub(CX, CZ - 0.02, 0.25); for (const s of [-1, 1]) for (const t of [-1, 1]) g.tube([s * 0.075, 0, t * 0.045], [s * 0.065, 0.09, t * 0.04], 0.006, BLACK, false, 4); g.cup(0.105, 0.075, 0.04, 9, 0, 0.075, 0, 0x4a464e); g.add(new THREE.CircleGeometry(0.098, 9).rotateX(-PI / 2), 0, 0.1165, 0, 0x6a7a84); for (let i = -3; i < 4; i++) g.box(0.19 - Math.abs(i) * 0.014, 0.004, 0.005, 0, 0.119, i * 0.025, BLACK); for (const [x, z, r] of [[-0.04, 0.025, 0.3], [0.045, -0.015, -0.4], [0.0, -0.05, 0.1]]) { const q = up(g.sub(x, z, r), 0.128); q.add(new THREE.OctahedronGeometry(0.03).scale(1.4, 0.35, 0.6), 0, 0, 0, 0x8aa0b0); facet(q, [[-0.036, 0, 0], [-0.062, 0.004, 0.018], [-0.062, 0.004, -0.018]], 0x7a90a0, true); } smokeAt(K, g, 0, 0.16, 0, 1); }
  { const g = folk(K, f, CX - 0.03, CZ + 0.2, PI - 0.1, 0xe8c040, { hat: 'brim', hatColor: 0xe8c040, skirt: 0xe8c040, L: [-0.055, 0.21, 0.03], R: [0.055, 0.19, 0.05], work: { s: 1, amp: 0.4, freq: 2.4, axis: [0, 0, 1], tool: (h, q) => { h.tube([q[0], q[1] - 0.02, q[2]], [q[0] + 0.02, q[1] + 0.13, q[2]], 0.005, BLACK, false, 4); h.box(0.036, 0.045, 0.004, q[0] + 0.024, q[1] + 0.13, q[2], 0xb8bcc4); } } }); g.box(0.03, 0.012, 0.004, 0, 0.158, 0.02, BLACK); }
  pool(f, CX + 0.02, 0.0135, CZ + 0.02, 0.26, 12, 0x8aa8ac, 0.03);
  // la petite table, la file des clients, l'assiette vide, trempés aussi
  { const x = 0.52, z = 0.62; for (const [q, w, c, L, i] of [[0, 0, cloth(5, 0), true, 0], [0.13, 0.05, cloth(5, 3), false, 1], [0.255, 0.075, cloth(5, 4), true, 2]] as [number, number, number, boolean, number][]) { const g = folk(K, f, x + q, z + w, -2.45 + i * 0.18, c, { long: L, L: [-0.034, 0.11, 0.055], R: [0.034, 0.11, 0.055] }); g.cyl(0.036, 0.028, 0.006, 9, 0, 0.114, 0.07, P5.shell); if (i === 1) { frond(g, 0.0, 0.225, -0.01, 0.13, 0, leaf); frond(g, 0.0, 0.225, -0.01, 0.13, PI, leaf); } if (i === 2) { g.box(0.036, 0.006, 0.075, 0, 0.21, 0.02, 0xf4f0e6); } } }

  // la nasse : le hangar tressé, ses cerceaux, sa gueule en entonnoir, sa queue nouée ; les poissons de réserve pendus dedans
  { const g = f.sub(-0.5, -0.12, 0.2), L = 0.86, prof: [number, number, number][] = [[0, 0.33, 0.24], [0.17, 0.37, 0.25], [0.36, 0.36, 0.25], [0.55, 0.28, 0.235], [0.72, 0.16, 0.2], [L, 0.06, 0.2]], n = 12;
    const at = (i: number, a: number, o = 0): V3 => { const [z, r, y] = prof[i]; return [Math.sin(a) * (r + o), Math.max(0.0, y + Math.cos(a) * (r + o)), -z]; }, A: number[] = [], B: number[] = [], lim = 2.35;
    for (let i = 0; i + 1 < prof.length; i++) for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const a = -lim + ((k + 0.5) / n) * lim * 2, st = (lim * 2) / n, w = st * 0.25, b = a + s * st, P = at(i, a - w), Q = at(i, a + w), S = at(i + 1, b + w), T = at(i + 1, b - w); if (Math.abs(b) > lim) continue; (s > 0 ? A : B).push(...P, ...Q, ...S, ...P, ...S, ...T, ...P, ...S, ...Q, ...P, ...T, ...S); }
    soup(g, A, 0, 0, 0, WILLOW); soup(g, B, 0, 0.004, 0, dark(WILLOW, 0.8));
    prof.forEach((_, i) => { if (i === prof.length - 1) return; const m = i ? 9 : 14; for (let k = 0; k < m; k++) g.tube(at(i, -lim + (k / m) * lim * 2, 0.006), at(i, -lim + ((k + 1) / m) * lim * 2, 0.006), i ? 0.009 : 0.017, i ? 0x8a6a3e : red, false, i ? 3 : 4); });
    // l'entonnoir : des lattes qui rentrent vers le fond, le bord allumé la nuit
    for (let k = 0; k < 11; k++) { const a = -1.9 + (k / 10) * 3.8, q = at(0, a, -0.012); g.tube(q, [q[0] * 0.55, 0.24 + (q[1] - 0.24) * 0.55, -0.24], 0.0065, 0xd8b878, false, 3); }
    for (let k = 0; k < 9; k++) { const a = -1.6 + (k / 8) * 3.2, q = at(0, a, 0.02); g.box(0.022, 0.022, 0.012, q[0], q[1] - 0.011, 0.014, 0xffd8a0, true); }
    // la queue, son nœud et sa touffe
    g.ball(0.05, 0, 0.2, -L - 0.01, 0x8a6a3e); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; g.tube([0, 0.2, -L - 0.03], [Math.cos(a) * 0.06, 0.2 + Math.sin(a) * 0.06 + 0.02, -L - 0.13], 0.008, WILLOW, false, 3); }
    // dedans : le plancher, deux poissons sur leurs berceaux, un troisième au plafond, la lampe
    g.box(0.5, 0.02, 0.62, 0, 0, -0.32, P5.shellD); g.box(0.012, 0.004, 0.6, -0.12, 0.021, -0.3, P5.neon, 'neon'); g.box(0.012, 0.004, 0.6, 0.12, 0.021, -0.3, P5.neon, 'neon');
    for (const [x, z] of [[-0.13, -0.3], [0.13, -0.42]]) { g.wall(0.012, 0.02, 0.06, 5, x, 0.02, z, P5.shellD); flyer(g, x, 0.13, z, -PI / 2, red, 0.85); } }

  // le mât de la conque : trois pieds de lamellé, la hune, la grande conque d'alarme, celui qui souffle et celle qui se bouche les oreilles
  { const x = 0.62, z = -0.56, Y = 0.94; for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2 + 0.5, q = (r: number, y: number): V3 => [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; f.tube(q(0.2, 0), q(0.1, 0.45), 0.017, k % 2 ? P5.glulam : P5.glulamD, false, 5); f.tube(q(0.1, 0.45), q(0.13, Y), 0.015, k % 2 ? P5.glulam : P5.glulamD, false, 5); f.cyl(0.032, 0.04, 0.02, 6, ...q(0.2, 0), P5.shell); }
    for (const y of [0.24, 0.45, 0.7]) f.add(new THREE.TorusGeometry(y < 0.3 ? 0.15 : 0.108, 0.007, 3, 9).rotateX(PI / 2), x, y, z, red);
    pod(f, x, Y, z, 0, [[0.1, -0.03], [0.2, 0.01], [0.2, 0.03]], P5.shell, { segs: 7, cap: true }); tapaRing(f, x, Y - 0.004, z, 0, 0.206, 0.03, { segs: 7 }); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2, b = ((k + 1) / 9) * PI * 2, q = (t: number): V3 => [x + Math.sin(t) * 0.19, Y + 0.11, z + Math.cos(t) * 0.19]; if (k === 1) continue; f.tube(q(a), q(b), 0.005, P5.glulam, false, 3); f.tube([x + Math.sin(a) * 0.19, Y + 0.03, z + Math.cos(a) * 0.19], q(a), 0.005, P5.glulamD, false, 3); }
    conch(up(f.sub(x + 0.02, z + 0.02, 0.6), Y + 0.27), 0.5, red);
    f.tube([x - 0.04, Y + 0.03, z - 0.02], [x + 0.0, Y + 0.22, z], 0.012, P5.shellD, false, 5);
    { const g = up(f, Y + 0.03); folk(K, g, x - 0.135, z - 0.1, 0.9, red, { hat: 'helmet', hatColor: 0xf0c040, L: [-0.02, 0.155, 0.05], R: [0.025, 0.15, 0.05], work: { s: 1, amp: 0.1, freq: 2 } }); folk(K, g, x + 0.11, z + 0.09, 0.5, red, { hat: 'helmet', hatColor: 0xf0c040, L: [-0.034, 0.165, 0.0], R: [0.034, 0.165, 0.0] }); }
    // la perche de descente, et celui qui descend avec son café
    f.tube([x - 0.24, 0, z + 0.06], [x - 0.24, Y + 0.16, z + 0.06], 0.007, 0xc8ccd4, false, 5); f.tube([x - 0.24, Y + 0.15, z + 0.06], [x - 0.12, Y + 0.12, z + 0.04], 0.006, 0xc8ccd4, false, 4); { const g = folk(K, up(f, 0.42), x - 0.24, z + 0.1, PI, red, { step: 0.03, hat: 'helmet', hatColor: 0xf0c040, L: [0.0, 0.2, 0.036], R: [0.075, 0.13, 0.02] }); g.cup(0.012, 0.009, 0.02, 6, 0.075, 0.13, 0.02, P5.shell); }
    f.cyl(0.075, 0.085, 0.02, 9, x - 0.24, 0, z + 0.06, 0x8a3a3a); }

  // le dresseur au bord du bassin : son sifflet, son seau de friandises, le cerceau que tient son aide ; le chef et son chronomètre
  { const x = CX - R; const g = folk(K, f, x + 0.1, CZ + 0.32, -2.6, red, { hat: 'cap', hatColor: P1.nightBlue, L: [-0.055, 0.1, 0.03], R: [0.045, 0.225, 0.04], work: { s: 1, amp: 0.3, freq: 1.4 } }); g.wall(0.026, 0.02, 0.04, 7, -0.062, 0.045, 0.034, 0x8a8f9a); g.add(new THREE.OctahedronGeometry(0.022).scale(0.9, 0.5, 0.9), -0.062, 0.088, 0.034, 0xe8c040); g.box(0.008, 0.008, 0.014, 0.0, 0.153, 0.024, 0xf0f0f0); }
  { const g = f.sub(CX - 0.36, CZ + 0.02, 0); g.tube([0, 0, 0.19], [0, 0.3, 0.17], 0.007, P0.bamboo, false, 4); g.add(new THREE.TorusGeometry(0.15, 0.008, 4, 14).rotateY(PI / 2).rotateZ(-0.55), 0.0, 0.44, 0.0, 0xf0c040, 'neon'); folk(K, f, CX - 0.36, CZ + 0.24, PI, cloth(5, 2), { L: [-0.02, 0.16, 0.05], R: [0.02, 0.12, 0.05] }); }
  { const g = folk(K, f, 0.02, 0.62, 2.6, P1.nightBlue, { hat: 'helmet', hatColor: 0xf0c040, beard: [0xe8e4dc, 0.025], L: [-0.05, 0.09, 0.02], R: [0.025, 0.145, 0.06] }); g.cyl(0.014, 0.014, 0.006, 8, 0.025, 0.15, 0.068, 0xf4ecd8); }

  // le trophée : tous les poissons grillés déjà sauvés ; la pirogue-pompe volante et son échelle ; le chat
  { const g = f.sub(-0.68, 0.72, 0.5); for (const s of [-1, 1]) { g.box(0.05, 0.02, 0.1, s * 0.16, 0, 0, P5.shell); g.box(0.034, 0.004, 0.08, s * 0.16, 0.045, 0, P5.neon, 'neon'); g.tube([s * 0.16, 0.02, 0], [s * 0.16, 0.05, 0], 0.01, P5.shellD, false, 4); } canoeHull(g, 0, 0.06, 0, 0.56, 0.065, 0.075, red, { inside: P5.shellD }); g.box(0.13, 0.075, 0.105, 0.09, 0.115, 0, P5.pearlGlass, true); g.box(0.15, 0.014, 0.12, 0.085, 0.19, 0, CREAM); for (const s of [-1, 1]) g.box(0.024, 0.02, 0.024, 0.085, 0.204, s * 0.035, s > 0 ? 0xff6a4a : 0xffb060, 'neon'); g.tube([-0.24, 0.17, 0.03], [0.02, 0.21, 0.03], 0.006, 0xc8ccd4, false, 4); g.tube([-0.24, 0.17, -0.03], [0.02, 0.21, -0.03], 0.006, 0xc8ccd4, false, 4); for (let i = 0; i < 7; i++) g.box(0.006, 0.006, 0.06, -0.225 + i * 0.038, 0.17 + i * 0.006, 0, 0xc8ccd4); g.add(new THREE.TorusGeometry(0.03, 0.012, 4, 9), -0.13, 0.145, 0.068, CREAM); tapaDots(g, -0.16, 0.112, 0.071); }
  { const g = f.sub(-0.06, -0.62, 0.2); for (const s of [-1, 1]) g.wall(0.009, 0.012, 0.3, 5, s * 0.17, 0, 0, P5.glulamD); rope(g, [-0.17, 0.29, 0], [0.17, 0.29, 0], 0.03, 0.004); for (let i = 0; i < 5; i++) { const x = -0.115 + i * 0.058, y = 0.268 - (1 - Math.pow((i - 2) / 2.6, 2)) * 0.024; facet(g, [[x, y, 0.003], [x - 0.014, y - 0.024, 0.003], [x - 0.012, y - 0.075, 0.003], [x + 0.012, y - 0.075, 0.003], [x + 0.014, y - 0.024, 0.003]], [red, CREAM][i % 2], true); facet(g, [[x, y - 0.07, 0.003], [x - 0.016, y - 0.1, 0.003], [x + 0.016, y - 0.1, 0.003]], [red, CREAM][i % 2], true); } }
  // les bottes et les casques en rang, prêts à sauter dedans ; un enfant les a tous essayés
  for (let i = 0; i < 4; i++) { const x = -0.12 + i * 0.075, z = -0.28; for (const s of [-1, 1]) { f.shell('tb', 0.018, 0.04, 0.02, x + s * 0.013, 0, z, 0x2e3238); f.shell('tb', 0.018, 0.014, 0.034, x + s * 0.013, 0, z + 0.014, 0x2e3238); } if (i !== 2) f.ball(0.028, x, 0.05, z, 0xf0c040, false, 1, 0.7, 1.15); }
  { const g = kid(K, f, 0.24, -0.27, 0.4, cloth(5, 1), { step: 0.03, L: [-0.05, 0.08, 0.03], R: [0.05, 0.08, 0.03] }); for (const [k, s] of [[0, 1.5], [1, 1.25]]) g.ball(0.028 * s, 0, 0.18 + k * 0.028, 0, 0xf0c040, false, 1, 0.65, 1.1); for (const s of [-1, 1]) g.box(0.032, 0.06, 0.036, s * 0.015, 0, s * 0.02, 0x2e3238); }

  // les cocotiers, les coraux, les lampes
  cocotier(f, -0.84, -0.74, 0.86, 1605, { lean: 0.1, ry: 0.5, leaf }); cocotier(f, 0.86, -0.18, 0.66, 1607, { lean: 0.05, ry: -0.6, leaf, crown: 0.2 }); fern(f, 0.86, 0.36, 0.1, 1609, leaf); fern(f, -0.88, 0.16, 0.1, 1611, leaf); fern(f, 0.3, -0.82, 0.1, 1613, leaf); fern(f, -0.4, 0.9, 0.08, 1615, leaf);
  lamp5(f, -0.9, 0.46, 0.34); lamp5(f, 0.9, 0.86, 0.34); lamp5(f, -0.16, 0.86, 0.34); nacreShell(f, 0.88, 0, -0.84, 0, 0.09, 0.1, { neon: false });

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0.06, 0.2, 0.64]], GR, 1601);
  for (const s of [-1, 1]) { pod(Q, CX + s * R, 0, CZ, 0, [[0.215, 0], [0.21, 0.052]], P5.shell, { segs: 4 }); Q.add(new THREE.CircleGeometry(0.205, 8).rotateX(-PI / 2), CX + s * R, 0.05, CZ, 0x5a92ac); Q.cone(0.1, 0.08, 5, CX + s * R, 0.05, CZ, 0xdcecf0); }
  { const g = Q.sub(-0.5, -0.12, 0.2), pr: [number, number, number][] = [[0, 0.34, 0.24], [0.4, 0.37, 0.25], [0.72, 0.16, 0.2], [0.88, 0.05, 0.2]], pos: number[] = [], n = 7; const at = (i: number, k: number): V3 => { const [z, r, y] = pr[i], a = -2.35 + (k / n) * 4.7; return [Math.sin(a) * r, Math.max(0, y + Math.cos(a) * r), -z]; }; for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k), d = at(i + 1, k + 1); pos.push(...a, ...b, ...c, ...b, ...d, ...c); } soup(g, pos, 0, 0, 0, dark(WILLOW, 0.86)); g.add(new THREE.CircleGeometry(0.31, 9), 0, 0.25, -0.05, 0x5a4a3a); for (let k = 0; k < n; k++) g.tube(at(0, k), at(0, k + 1), 0.02, red, false, 3); g.plate(0.34, 0.2, 0.004, 0, 0.12, -0.04, 0xffd8a0, true); }
  { const x = 0.62, z = -0.56; for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2 + 0.5; Q.tube([x + Math.sin(a) * 0.2, 0, z + Math.cos(a) * 0.2], [x + Math.sin(a) * 0.1, 0.94, z + Math.cos(a) * 0.1], 0.018, P5.glulam, false, 3); } pod(Q, x, 0.94, z, 0, [[0.1, -0.03], [0.2, 0.01], [0.2, 0.03]], P5.shell, { segs: 4, cap: true }); const g = up(Q.sub(x + 0.02, z + 0.02, 0.6), 1.21); g.add(new THREE.ConeGeometry(0.13, 0.34, 6).rotateX(-PI / 2), 0, 0, -0.08, 0xf0dcc0); g.add(new THREE.CircleGeometry(0.12, 6), 0, 0, 0.095, 0xff8a6a, 'neon'); Q.box(0.055, 0.19, 0.045, x - 0.13, 0.97, z - 0.1, red); Q.box(0.055, 0.19, 0.045, x + 0.11, 0.97, z + 0.09, red); }
  { const g = Q.sub(-0.68, 0.72, 0.5); canoeHull(g, 0, 0.04, 0, 0.56, 0.065, 0.09, red, { far: true, inside: P5.shellD }); g.box(0.14, 0.1, 0.11, 0.09, 0.11, 0, P5.pearlGlass, true); }
  Q.wall(0.1, 0.07, 0.12, 6, CX, 0, CZ - 0.02, 0x4a464e); for (const [x, z, c] of [[CX - 0.03, CZ + 0.2, 0xe8c040], [0.52, 0.62, cloth(5, 0)], [0.65, 0.67, cloth(5, 3)], [0.775, 0.695, cloth(5, 4)], [CX - R + 0.1, CZ + 0.32, red], [CX - 0.36, CZ + 0.24, cloth(5, 2)], [0.02, 0.62, P1.nightBlue]]) Q.shell('b', 0.06, 0.2, 0.045, x, 0, z, c);
  cocotier(Q, -0.82, -0.72, 0.86, 1605, { lean: 0.07, ry: 0.5, leaf, crown: 0.18, far: true }); cocotier(Q, 0.86, -0.18, 0.66, 1607, { lean: 0.03, ry: 2.6, leaf, crown: 0.16, far: true });
}

/** Trois points de tapa sur un flanc de coque */
const tapaDots = (g: Lean, x: number, y: number, z: number) => { for (let i = 0; i < 3; i++) g.plate(0.02, 0.02, 0.002, x + i * 0.034, y, z, CREAM, false, 0.78); };
/** Conque : une spire qui grossit vers son pavillon, tourné vers +z ; ses côtes, le dedans rose allumé */
function conch(g: Lean, len: number, lip: number) {
  const N = 7, n = 7, ring = (i: number, j: number): V3 => { const t = i / N, r = 0.012 + Math.pow(t, 1.5) * 0.115, a = (j / n) * PI * 2 + i * 0.32; return [Math.cos(a) * r + Math.sin(i * 1.1) * 0.012, Math.sin(a) * r * 0.95 + (1 - t) * 0.09, (t - 0.72) * len]; }, A: number[] = [], B: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const a = ring(i, j), b = ring(i, j + 1), c = ring(i + 1, j), d = ring(i + 1, j + 1); ((i + j) % 2 ? A : B).push(...a, ...b, ...c, ...b, ...d, ...c); }
  soup(g, A, 0, 0, 0, 0xf4e6d0); soup(g, B, 0, 0, 0, 0xd8a878);
  for (let j = 0; j < n; j++) { const a = ring(N, j), b = ring(N, j + 1), o = (q: V3, k: number, z: number): V3 => [q[0] * k, q[1] * k, q[2] + z]; g.tube(o(a, 1.16, 0.02), o(b, 1.16, 0.02), 0.012, 0xf4e6d0, false, 4); facet(g, [a, o(a, 1.16, 0.02), o(b, 1.16, 0.02), b], 0xf0b8a0, true); if (j % 2 === 0) { const q = ring(5, j); g.cone(0.014, 0.04, 4, q[0] * 1.15, q[1] * 1.15, q[2], 0xf4e6d0); } }
  disc(g, 0, 0, 0.28 * len - 0.04, 0.115, 8, 0xff9a80, 'neon'); disc(g, 0, 0, 0.28 * len - 0.036, 0.05, 6, dark(lip, 0.6));
}

export const MODELS: MahinaMaquettes = { fire: { size: 2, ages: { 5: flyingFish } } };
