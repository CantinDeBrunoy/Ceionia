import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H, dog } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted, wheel } from '../../../stable';
import { fallWater } from '../../../buildingWater';
import { P0, P1, P2, P3, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, cocoLamp, coconutCrab, cocotier, facet, fern, frond, gourd, hen, log, nacreShell, nuts, paepae, palmRoof, pig, pod, smokeAt, soil, soup, stone, tapaBand, tapaRing, tinRoof, torch, up } from '../pieces';
import { Leaves } from './farm';
import { BLACK, BRASS, COPPER, LIT, disc, gasLamp, half, kid, lamp5, rope, still } from './frontForge';
import { foam, pool, sheet, spout } from './well';
import { hang, post } from './workshop';

/**
 * Les vigies du feu des Mahina (2 × 2) façon maquette (lots 12f et 13d, 24 déc. 2026), âges 0 à 3 et 5. Le milieu de l'avant reste
 * libre : les pompiers en sortent.
 * - Les Premiers Rivages, on souffle tous ensemble : ils ont allumé le grand feu de signal pour dire qu'il y avait un feu. Sept
 *   guetteurs soufflent dessus, la flamme se couche, et de l'autre côté on y grille son poisson.
 * - Le Temps des Marae, la vigie du trou souffleur : le guetteur est assis tout en haut de la colonne d'eau. Le poste vit sous
 *   des feuilles de taro, et le feu de signal n'a jamais pris.
 * - Les Grands Voyages, personne ne regarde en bas : quatre guetteurs, un par horizon. Le feu est dans leur cuisine, au pied de
 *   la tour. La grand-mère s'en occupe.
 * - L'Âge de la Vapeur, l'anguille : trop de vapeur, le tuyau s'est dressé, un pompier cramponné au cou. Il arrose tout le
 *   quartier, sauf le feu.
 *
 * Les Cités-Récifs, les poissons volants (lot 12f).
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

// ---------- Les outils des vigies (lot 13d) ----------

const FL = [0xffd25a, 0xffb03a, 0xff8a3a, 0xf2662e, 0xd84a26];
/** Boyau le long de P ([x, y, z, rayon]) : langue de feu, tuyau. `col` : couleur et lueur de chaque tronçon. 2 × `n` triangles par tronçon */
export function snake(f: Lean, P: [number, number, number, number][], col: (k: number) => [number, Glow], n = 6) {
  const V = P.map(([x, y, z]) => new THREE.Vector3(x, y, z)), Z = new THREE.Vector3(0, 0, 1), R = P.map(([, , , r], k) => {
    const d = V[Math.min(P.length - 1, k + 1)].clone().sub(V[Math.max(0, k - 1)]).normalize(), u = d.clone().cross(Z).normalize(), w = d.clone().cross(u);
    return Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return [V[k].x + u.x * c + w.x * s, V[k].y + u.y * c + w.y * s, V[k].z + u.z * c + w.z * s]; });
  });
  for (let k = 0; k + 1 < R.length; k++) { const T: number[] = [], [c, g] = col(k); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (P[k][3] > 1e-3) T.push(...R[k][i], ...R[k][j], ...R[k + 1][j]); if (P[k + 1][3] > 1e-3) T.push(...R[k][i], ...R[k + 1][j], ...R[k + 1][i]); } soup(f, T, 0, 0, 0, c, g); }
}
/** Une langue de feu, jaune au pied et rouge au bout */
export const lick = (f: Lean, P: [number, number, number, number][], shift = 0, n = 6) => snake(f, P, (k) => [FL[Math.min(4, k + shift)], 'neon'], n);
/** Flamme droite : trois pointes de tailles inégales */
function blaze(f: Lean, x: number, y: number, z: number, s: number, seed: number, n = 4) { for (let k = 0; k < n; k++) { const a = k * 2.4 + seed, r = k ? 0.055 * s : 0, h = (k ? 0.11 + H(k, seed) * 0.09 : 0.26) * s; f.wall(0, (k ? 0.03 : 0.052) * s, h, 5, x + Math.sin(a) * r, y, z + Math.cos(a) * r, FL[[1, 3, 2, 0][k % 4]], true); } }
/** Les joues gonflées d'un figurant de `folk` posé au même endroit */
const cheeks = (g: Lean, y = 0) => { for (const s of [-1, 1]) g.add(new THREE.OctahedronGeometry(0.0125), s * 0.0135, y + 0.151, 0.0135, 0xd4785a); g.box(0.007, 0.007, 0.006, 0, y + 0.147, 0.0165, 0x7a3a2c); };
/** Poisson embroché, long de 0,07, le long de x */
function skewered(f: Lean, x: number, y: number, z: number, c: number) { f.add(new THREE.OctahedronGeometry(0.03).scale(1.15, 0.52, 0.34), x, y, z, c); facet(f, [[x + 0.028, y, z], [x + 0.056, y + 0.02, z], [x + 0.05, y, z], [x + 0.056, y - 0.02, z]], dark(c, 0.8), true); }

// ---------- Les Premiers Rivages : on souffle tous ensemble ----------

/** Le bûcher (repère de la scène) : le vent des souffleurs va vers +x local */
const PYRE = { x: 0.1, z: -0.08, ry: 0.5 };

function pyre(f: Lean, far = false) {
  if (far) { f.cup(0.13, 0.2, 0.19, 6, 0, 0, 0, P0.postD); return; }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; stone(f, Math.cos(a) * 0.235, 0, Math.sin(a) * 0.235, 0.044 + H(k, 61) * 0.016, k % 3 ? P0.basalt : P0.basaltL, k + 60, 0.8); }
  f.add(new THREE.CircleGeometry(0.21, 9).rotateX(-PI / 2), 0, 0.004, 0, 0x3a2e28);
  for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { const y = 0.024 + j * 0.043, l = 0.165 - j * 0.012, o = 0.095 - j * 0.008, c = j > 2 ? 0x4a3226 : j % 2 ? 0x8a6e52 : 0x7a5c40; if (j % 2) log(f, [s * o, y, -l], [s * o, y, l], 0.023, c, 0xd8b88a); else log(f, [-l, y, s * o], [l, y, s * o], 0.023, c, 0xd8b88a); }
  f.ball(0.075, 0, 0.15, 0, 0xe8622a, true, 1.2, 0.5, 1.2);
}
function lying(f: Lean) {
  lick(f, [[-0.02, 0.15, 0, 0.115], [0.03, 0.31, 0, 0.145], [0.17, 0.44, 0.01, 0.13], [0.38, 0.5, 0.01, 0.098], [0.58, 0.5, 0, 0.056], [0.78, 0.565, 0, 0]], 0, 7);
  lick(f, [[0, 0.17, 0.08, 0.06], [0.07, 0.29, 0.12, 0.062], [0.2, 0.35, 0.13, 0.046], [0.38, 0.37, 0.12, 0]], 1, 5); lick(f, [[0, 0.17, -0.08, 0.06], [0.05, 0.33, -0.12, 0.066], [0.2, 0.45, -0.14, 0.05], [0.44, 0.47, -0.15, 0]], 1, 5);
  lick(f, [[0.04, 0.4, 0.05, 0.05], [0.11, 0.54, 0.05, 0.046], [0.27, 0.625, 0.05, 0]], 2, 5); lick(f, [[-0.07, 0.16, 0.05, 0.044], [-0.06, 0.29, 0.07, 0.036], [0.03, 0.4, 0.08, 0]], 0, 5);
  for (const [x, y, z, r] of [[0.86, 0.6, 0.02, 0.017], [0.7, 0.68, -0.05, 0.013], [0.95, 0.68, -0.04, 0.011], [0.5, 0.65, 0.07, 0.013]]) f.add(new THREE.OctahedronGeometry(r), x, y, z, FL[2], true);
}

function puff(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), th = [P0.thatch, dark(P0.thatch, 0.88), P0.thatchL][v], sand = [0xd8c8a0, 0xcdb88c, 0xe0d2b0][v], s0 = still(K), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v];
  soil(f, [[0.08, 0.02, 0.56], [-0.4, 0.3, 0.42], [0.5, -0.4, 0.4], [-0.5, -0.5, 0.42], [0.4, 0.58, 0.36], [0, 0.6, 0.34]], sand, 1701);
  // le feu de signal, couché par le souffle : il se relève, il se recouche
  const W = f.sub(PYRE.x, PYRE.z, PYRE.ry), ax: V3 = [Math.sin(PYRE.ry), 0, Math.cos(PYRE.ry)]; pyre(W);
  { const g = hang(K, W, [0, 0.16, 0], ax, 0.1, 0.55); lying(g); for (const [x, y, z] of [[0.62, 0.62, 0.02], [0.98, 0.6, 0.03]]) g.box(0.016, 0.01, 0.012, x, y, z, 0x3a2e28); } smokeAt(K, W, 0.86, 0.66, 0);
  // sept guetteurs en arc, penchés, les joues gonflées, et leur souffle
  for (let k = 0; k < 7; k++) { const a = PI + (k - 3) * 0.4, R = 0.47, c = Math.cos(a), n = Math.sin(a), g = W.sub(c * R, n * R, PI - a);
    tilted(g, 0, 0, 0, 0, -0.26, (q) => { const h = folk(s0, q, 0, 0, PI / 2, cloth(0, k + v), { step: 0.04, long: k === 2 || k === 5, hair: k === 0 ? 0xe8e4dc : undefined, ...(k % 3 === 0 ? { L: [-0.02, 0.145, 0.052], R: [0.02, 0.145, 0.052] } : k % 3 === 1 ? { L: [-0.03, 0.074, 0.032], R: [0.03, 0.074, 0.032] } : { L: [-0.075, 0.1, -0.03], R: [0.075, 0.1, -0.03] }) }); cheeks(h); });
    for (const [u, w, d, e] of [[0.09, 0.22, 0.004, 0.012], [0.13, 0.3, -0.012, -0.012], [0.17, 0.27, 0.018, 0]]) g.tube([u, 0.15 + u * 0.25 + d, e], [w, 0.15 + w * 0.3 + d, e * 1.8], 0.0042, 0xfaf6ea, false, 3); }
  // celui qui n'en peut plus, assis, la langue dehors ; le maître bat la mesure avec sa pagaie
  { const h = folk(K, W, -0.66, -0.2, PI / 2 + 0.5, cloth(0, 2), { sit: true, y: 0.03, L: [-0.06, 0.03, -0.03], R: [0.06, 0.03, -0.03] }); h.box(0.01, 0.016, 0.004, 0, 0.115, 0.02, 0xc85a4a); W.shell('b', 0.09, 0.03, 0.09, -0.66, 0, -0.2, 0xa89870); W.tube([-0.7, 0.03, -0.3], [-0.66, 0.05, -0.36], 0.004, P0.bamboo, false, 3); gourd(W, -0.6, 0, -0.32, 1.1); }
  folk(K, W, 0.16, 0.42, PI + 0.5, cloth(0, 4), { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.035], L: [-0.06, 0.13, 0.05], R: [0.06, 0.2, 0.04], work: { s: 1, amp: 0.5, freq: 1.1, tool: (h, q) => { h.tube([q[0], q[1] - 0.03, q[2]], [q[0], q[1] + 0.11, q[2] + 0.02], 0.005, P0.bamboo, false, 4); h.box(0.034, 0.06, 0.006, q[0], q[1] + 0.1, q[2] + 0.02, P0.post); } } });
  // un petit évente de toutes ses forces, avec une feuille grande comme lui : le feu lui dit merci
  { const g = kid(K, W, 0.1, -0.36, 0.3, cloth(0, 2), { step: 0.04, L: [-0.05, 0.1, 0.03], R: [0.045, 0.17, 0.05], work: { s: 1, amp: 0.6, freq: 2.2, axis: [0, 0, 1], tool: (h, q) => { h.tube([q[0], q[1] - 0.03, q[2]], [q[0] + 0.01, q[1] + 0.05, q[2]], 0.005, 0x7a8a3e, false, 3); facet(h, [[q[0] + 0.01, q[1] + 0.04, q[2]], [q[0] - 0.055, q[1] + 0.13, q[2]], [q[0] + 0.02, q[1] + 0.25, q[2]], [q[0] + 0.085, q[1] + 0.12, q[2]]], leaf, true); } } }); void g; }
  // le cocotier d'à côté, roussi, qui se passerait bien de tout ça
  cocotier(f, 0.88, -0.74, 0.66, 11, { ry: -2.4, lean: 0.07, crown: 0.21, leaf: 0x9a6a34, nuts: false }); { const y = 0.66; for (const [x, z] of [[0.8, -0.58], [0.72, -0.72]]) f.add(new THREE.OctahedronGeometry(0.013), x, y - 0.03, z, FL[2], true); nuts(f, 0.76, -0.62, 4, 3); }
  // de l'autre côté, on en profite : le poisson dans la flamme, l'assiette de feuille, et déjà la queue
  { const c = folk(K, W, 0.74, 0.13, -PI / 2 - 0.25, cloth(0, 1), { L: [-0.03, 0.12, 0.065], R: [0.03, 0.14, 0.06] }); void c; const a: V3 = [0.74, 0.12, 0.13], b: V3 = [0.42, 0.42, 0.13]; W.tube(a, b, 0.0055, P0.postD, false, 4); skewered(W, 0.455, 0.4, 0.13, 0xb8743a);
    for (const [x, z, k, r] of [[0.78, 0.3, 3, -PI / 2 - 0.9], [0.7, 0.46, 0, -PI / 2 - 1.4]] as const) { const g = folk(K, W, x, z, r, cloth(0, k), { L: [-0.05, 0.08, 0.02], R: [0.035, 0.15, 0.05], long: k === 3 }); g.tube([0.035, 0.1, 0.05], [0.035, 0.27, 0.05], 0.004, P0.postD, false, 3); const e = up(g.sub(0.035, 0.05, 1.2), 0); skewered(e, 0, 0.262, 0, [0x7a9ab0, 0xc87a5a, 0, 0x8aa0a8][k]); }
    kid(K, W, 0.58, 0.58, -PI / 2 - 1.8, cloth(0, 5), { L: [-0.05, 0.19, 0.03], R: [0.05, 0.19, 0.03], look: { amp: 0.4, freq: 0.6 } }); W.box(0.16, 0.05, 0.1, 0.54, 0, 0.33, P0.basaltL); facet(W, [[0.45, 0.053, 0.33], [0.54, 0.056, 0.385], [0.63, 0.053, 0.33], [0.54, 0.056, 0.275]], leaf, true); for (const u of [-0.03, 0.02]) skewered(W, 0.53 + u, 0.068, 0.33 + u, 0xb87a3e); }
  // le point d'eau, plein, à deux pas ; le petit qui lève sa calebasse et que personne n'écoute
  { const x = 0.54, z = 0.68; pool(f, x, 0.012, z, 0.19, 10, 0x4f86a0, 0.02); for (let k = 0; k < 13; k++) { const a = (k / 13) * PI * 2; stone(f, x + Math.cos(a) * 0.2, 0, z + Math.sin(a) * 0.2, 0.032 + H(k, 71) * 0.014, k % 3 ? P0.basaltL : P0.basalt, k + 90, 0.8); }
    for (const [u, w, s] of [[0.24, 0.44, 1.5], [0.33, 0.45, 1.2], [0.29, 0.52, 1.3]]) gourd(f, u, 0, w + 0.06, s, u > 0.3 ? 0xc89048 : 0xb0783a); const h = kid(K, f, 0.32, 0.72, -2.7, cloth(0, 3), { L: [-0.04, 0.09, 0.01], R: [0.04, 0.215, 0.015], work: { s: 1, amp: 0.25, freq: 1.4, tool: (q, m) => gourd(q, m[0], m[1] - 0.004, m[2], 1.25) } }); void h;
    hen(f, 0.68, 0.45, 0.8, 0xe8dcc8); folk(K, f, 0.56, 0.7, -2.4, cloth(0, 0), { sit: true, y: 0.0, long: true, L: [-0.05, 0.05, 0.05], R: [0.05, 0.05, 0.05] }); }
  // la hutte des guetteurs, sa conque sur trois piquets, le tronc à battre
  { const x = -0.56, z = -0.6; f.shell('b', 0.44, 0.02, 0.36, x, 0, z, 0xb09a70); for (const [a, b] of [[-0.27, 0.14], [0.27, 0.14], [-0.27, -0.14], [0.27, -0.14]]) f.wall(0.013, 0.015, 0.17, 5, x + a, 0, z + b, P0.post); f.shell('tb', 0.42, 0.16, 0.015, x, 0.01, z - 0.13, P1.mat); f.plate(0.34, 0.12, 0.004, x, 0.02, z - 0.12, 0xffc870, true); palmRoof(f, x, 0.16, z, 0.26, 0.24, 0.3, { c: th, rows: 4, segs: 6 }); f.shell('b', 0.2, 0.024, 0.09, x - 0.08, 0.02, z + 0.05, P0.tapa); f.ball(0.02, x - 0.16, 0.055, z + 0.05, 0xe8dcc0);
    cocoLamp(f, x + 0.12, 0.1, z + 0.17, 0.08); const cx = -0.9, cz = -0.28; for (let k = 0; k < 3; k++) { const a = k * 2.09; f.tube([cx + Math.cos(a) * 0.045, 0, cz + Math.sin(a) * 0.045], [cx - Math.cos(a) * 0.012, 0.17, cz - Math.sin(a) * 0.012], 0.0055, P0.postD, false, 4); } f.add(new THREE.ConeGeometry(0.036, 0.1, 7).rotateZ(1.2), cx, 0.19, cz, 0xf0d8c4); f.add(new THREE.OctahedronGeometry(0.026), cx + 0.03, 0.182, cz, 0xe8b8a0);
    log(f, [-0.36, 0.035, -0.86], [-0.08, 0.035, -0.92], 0.035, 0x7a5c40); f.box(0.16, 0.008, 0.014, -0.22, 0.066, -0.89, 0x2a2624, false, 0, 0.21); }
  // le perchoir du guetteur, trois perches ligaturées : la torche encore à la main, l'air de n'y être pour rien
  { const x = 0.05, z = -0.68, h = 0.86; for (let k = 0; k < 3; k++) { const a = k * 2.09 + 0.5; f.tube([x + Math.cos(a) * 0.17, 0, z + Math.sin(a) * 0.17], [x - Math.cos(a) * 0.05, h + 0.09, z - Math.sin(a) * 0.05], 0.0125, k ? P0.post : dark(P0.post, 0.86), false, 5); }
    f.cyl(0.115, 0.1, 0.022, 7, x, h - 0.06, z, P0.bamboo); f.wall(0.036, 0.036, 0.04, 6, x, h - 0.0, z, P0.sennit); for (let k = 0; k < 7; k++) { const t = 0.1 + k * 0.1, a = 0.5, q = 0.17 - t * 0.22; f.tube([x + Math.cos(a) * q - 0.045, t, z + Math.sin(a) * q + 0.02], [x + Math.cos(a) * q + 0.045, t, z + Math.sin(a) * q - 0.02], 0.006, P0.bamboo, false, 3); }
    const y = h - 0.036, g = folk(K, f, x + 0.03, z + 0.075, 0.5, cloth(0, 1 + v), { sit: true, y, L: [-0.05, y + 0.012, 0.03], R: [0.065, y + 0.075, 0.03] }); g.tube([0.065, y + 0.04, 0.032], [0.07, y + 0.15, 0.03], 0.0055, P0.postD, false, 4); g.cone(0.015, 0.05, 5, 0.07, y + 0.145, 0.03, P0.fire, true); }
  cocotier(f, -0.9, 0.5, 0.92, 3, { ry: 0.3, lean: 0.13, crown: 0.25, leaf }); cocotier(f, 0.36, -0.92, 0.8, 5, { ry: -1.7, crown: 0.25, leaf }); fern(f, -0.95, 0.12, 0.07, 1); fern(f, 0.95, 0.9, 0.07, 2); fern(f, -0.62, 0.9, 0.07, 3); fern(f, 0.02, -0.9, 0.08, 6); fern(f, 0.94, -0.88, 0.09, 8); torch(f, -0.34, 0, 0.86, 0.3); chips(f, 0.1, 0.2, 0.2, 9, 0x4a3a30, 1702); chips(f, -0.2, -0.2, 0.2, 7, 0xe0c890, 1703);
  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(PYRE.x, PYRE.z, PYRE.ry); soil(q, [[0.08, 0.02, 0.62], [-0.36, 0, 0.45]], sand, 1701); pyre(Q, true); for (let k = 0; k < 7; k++) { const a = PI + (k - 3) * 0.4; Q.sub(Math.cos(a) * 0.45, Math.sin(a) * 0.45, PI - a).shell('b', 0.045, 0.16, 0.05, 0.02, 0, 0, cloth(0, k + v), false, -0.24); } Q.cone(0.13, 0.2, 5, 0, 0.18, 0, FL[1], true); for (const [x, z, k] of [[0.74, 0.13, 1], [0.78, 0.3, 3], [0.7, 0.46, 0], [0.16, 0.42, 4]]) post(Q, x, z, cloth(0, k)); pool(q, 0.54, 0.014, 0.68, 0.21, 7, 0x4f86a0, 0.02);
  palmRoof(q, -0.56, 0.12, -0.6, 0.26, 0.25, 0.34, { c: th, far: true }); q.shell('b', 0.4, 0.13, 0.28, -0.56, 0, -0.6, P1.mat); q.tube([0.05, 0, -0.68], [0.05, 0.82, -0.68], 0.05, P0.postD, false, 3); post(q, 0.08, -0.61, cloth(0, 1 + v), 0.8); cocotier(q, -0.88, 0.5, 0.92, 3, { ry: 0.3, crown: 0.19, leaf, far: true }); cocotier(q, 0.36, -0.88, 0.8, 5, { ry: -1.7, crown: 0.18, leaf, far: true }); cocotier(q, 0.86, -0.74, 0.66, 11, { ry: -2.4, lean: 0.07, crown: 0.16, leaf: 0x9a6a34, far: true });
}

// ---------- Le Temps des Marae : la vigie du trou souffleur ----------

const SPRAY = 0xdceef2, HZ = -0.2, HY = 0.23, HT = 1.02;
/** Grande feuille de taro tenue en parapluie au-dessus d'un figurant de `folk` : la tige depuis sa main droite */
function brolly(g: Lean, c: number, y = 0, r = 0.082) { g.tube([0.042, y + 0.11, 0.03], [0.02, y + 0.235, 0.012], 0.0042, 0x9a5a52, false, 3); g.add(new THREE.ConeGeometry(r, 0.036, 7, 1, true), 0.01, y + 0.236, 0.004, c); g.add(new THREE.ConeGeometry(r * 0.98, 0.034, 7, 1, true).scale(-1, 1, 1), 0.01, y + 0.233, 0.004, dark(c, 0.7)); }
/** La colonne : un fût d'eau, ses filets, la corolle qui retombe */
function geyser(f: Lean, far = false) {
  const n = far ? 5 : 10, w = (g: THREE.BufferGeometry, y: number, c = SPRAY, x = 0, z = HZ) => f.p.water(g, f.X(x, z), f.base + y, f.Z(x, z), c, f.ry);
  w(fallWater(new THREE.CylinderGeometry(0.068, 0.092, HT - HY, n, 2, true).translate(0, (HT - HY) / 2, 0), 0, HT - HY), HY);
  w(fallWater(new THREE.CylinderGeometry(0.15, 0.066, 0.075, n, 1, true).translate(0, 0.0375, 0), 0, 0.09), HT - 0.07); w(fallWater(new THREE.CylinderGeometry(0.15, 0.225, 0.16, n, 1, true).translate(0, -0.08, 0), 0, -0.16), HT + 0.005, 0xe8f4f6);
  if (far) return;
  w(new THREE.BufferGeometry().copy(fallWater(new THREE.CircleGeometry(0.15, n).rotateX(-PI / 2), 0, 1)), HT + 0.004, 0xf2fafb);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2 + 0.3, r = 0.235 + H(k, 81) * 0.05, l = 0.12 + H(k, 82) * 0.22; w(fallWater(new THREE.CylinderGeometry(0.003, 0.007, l, 3, 1, true).translate(0, -l / 2, 0), 0, -l), HT - 0.17 - H(k, 83) * 0.25, 0xeaf6f8, Math.cos(a) * r, HZ + Math.sin(a) * r); }
}

function blowhole(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), th = [P0.thatch, dark(P0.thatch, 0.88), P0.thatchL][v], wet = [0x9a9484, 0x8e8878, 0xa69e8c][v], lf = [0x5f9440, 0x4f8a3e, 0x6f9a3c][v], s0 = still(K);
  soil(f, [[0, 0.5, 0.46], [-0.55, 0.35, 0.4], [0.6, 0.4, 0.4], [-0.5, -0.5, 0.42], [0.55, -0.5, 0.42]], wet, 1721);
  // la terrasse à gradins, luisante, sa margelle, l'eau qui jaillit et le bassin où elle retombe
  paepae(f, 0, HZ, 1.16, 0.92, 0.11, 1722, { top: 0x5a5854, step: 0.4 }); paepae(up(f, 0.12), 0, HZ, 0.74, 0.6, 0.1, 1723, { top: 0x62605a, step: 0.3 });
  for (let k = 0; k < 11; k++) { const a = (k / 11) * PI * 2; stone(f, Math.cos(a) * 0.145, HY - 0.012, HZ + Math.sin(a) * 0.145, 0.042 + H(k, 85) * 0.014, k % 3 ? 0x3a3836 : P0.basaltL, k + 110, 0.8); } foam(f, 0, HY + 0.006, HZ, 0.14, 0x4f86a0, 9); geyser(f);
  for (const s of [-1, 1]) { sheet(f, s * 0.475, 0.127, HZ, 0.16, 0.62, 0x4f86a0); foam(f, s * 0.47, 0.128, HZ + 0.1, 0.06, 0x4f86a0); }
  // le guetteur, tout en haut sur sa natte, la main sur les yeux, sa conque contre lui ; il monte et il descend
  const top = (q: Lean, k0: ModelKit) => { const y = HT + 0.05; q.shell('', 0.21, 0.012, 0.17, 0, y - 0.014, HZ, P1.mat); for (const s of [-1, 1]) q.shell('b', 0.016, 0.0135, 0.172, s * 0.07, y - 0.0135, HZ, P1.ochre); q.wall(0.055, 0.075, 0.1, 7, 0, y - 0.11, HZ, 0xf0f8f9);
    const g = folk(k0, q, 0, HZ, 0.55, cloth(1, 1 + v), { sit: true, y, L: [-0.06, y + 0.03, 0.03], R: [0.02, y + 0.112, 0.045] }); g.shell('t', 0.036, 0.005, 0.02, 0.004, y + 0.107, 0.03, 0x8a5a3c); q.add(new THREE.ConeGeometry(0.022, 0.07, 6).rotateZ(1.3), -0.075, y + 0.018, HZ + 0.02, 0xf0d8c4); };
  if (K.fan) K.fan((q) => top(f.on(q, [0, 0, 0]), s0), f.w(0, HT, HZ), [0, 0, 1], 0.05, 0.34, 0, 0.11); else top(f, s0);
  // la queue des petits, leur natte sous le bras ; le premier est déjà assis au bord du trou, les bras en l'air
  { kid(K, f, 0.2, HZ + 0.16, -2.2, cloth(1, 3), { sit: true, y: HY / 0.74 + 0.02, L: [-0.06, HY / 0.74 + 0.17, 0.02], R: [0.06, HY / 0.74 + 0.17, 0.02], work: { s: 1, amp: 0.3, freq: 1.8 } }); f.shell('b', 0.13, 0.01, 0.1, 0.2, HY, HZ + 0.16, P1.mat);
    for (const [x, z, y, k] of [[0.26, 0.17, 0.12, 0], [0.12, 0.3, 0.012, 4], [0.24, 0.42, 0.0, 2], [0.36, 0.53, 0, 1]] as const) { const Y = y / 0.74, g = kid(K, f, x, z, PI - 0.25 + k * 0.1, cloth(1, k), { y: Y, L: [-0.04, Y + 0.09, 0.02], R: [0.045, Y + 0.12, 0.03], look: k === 2 ? { amp: 0.5, freq: 0.5 } : undefined }); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 6).rotateX(PI / 2), 0.052, Y + 0.1, 0.0, k % 2 ? P1.mat : 0xdcc494); } }
  // tout le poste vit sous des feuilles de taro ; le feu de signal, dessous, n'a jamais pris
  { const x = 0.68, z = 0.46; for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; f.tube([x + Math.cos(a) * 0.12, 0, z + Math.sin(a) * 0.12], [x - Math.cos(a) * 0.015, 0.2, z - Math.sin(a) * 0.015], 0.0125, k % 2 ? 0x5a4636 : 0x4a3a2e, false, 5); stone(f, x + Math.cos(a + 0.4) * 0.17, 0, z + Math.sin(a + 0.4) * 0.17, 0.034, k % 2 ? P0.basalt : P0.basaltL, k + 130, 0.8); }
    smokeAt(K, f, x, 0.22, z); const g = folk(K, f, 0.86, 0.32, -1.2, cloth(1, 0), { L: [-0.045, 0.09, 0.04], R: [0.06, 0.2, 0.09] }); g.tube([0.06, 0.18, 0.09], [0.05, 0.33, 0.15], 0.0045, 0x9a5a52, false, 3); g.add(new THREE.ConeGeometry(0.115, 0.045, 7, 1, true), 0.04, 0.335, 0.165, lf); g.add(new THREE.ConeGeometry(0.113, 0.043, 7, 1, true).scale(-1, 1, 1), 0.04, 0.331, 0.165, dark(lf, 0.7));
    folk(K, f, 0.62, 0.72, PI + 0.2, cloth(1, 5), { sit: true, y: 0.03, L: [-0.012, 0.06, 0.07], R: [0.016, 0.085, 0.065], work: { s: 1, amp: 0.35, freq: 3.2, tool: (h, q) => h.tube([q[0], q[1] + 0.03, q[2] - 0.02], [0, 0.008, 0.1], 0.004, P0.bamboo, false, 3) } }); f.box(0.09, 0.03, 0.08, 0.62, 0, 0.72, P0.post); f.box(0.09, 0.012, 0.03, 0.6, 0, 0.61, P0.sennit); for (let k = 0; k < 7; k++) f.tube([0.77 + H(k, 91) * 0.1, 0.006 + k * 0.004, 0.72 + H(k, 92) * 0.06], [0.88 + H(k, 93) * 0.06, 0.006 + k * 0.003, 0.78 + H(k, 94) * 0.08], 0.0042, 0x4a3a2e, false, 3); }
  // le poisson que la mer envoie avec : on le reçoit au panier, sous la pluie
  { const g = folk(K, f, -0.42, 0.5, PI - 0.5, cloth(1, 2), { long: true, L: [-0.06, 0.15, 0.07], R: [0.06, 0.15, 0.07] }); g.wall(0.072, 0.05, 0.06, 8, 0, 0.13, 0.085, P1.mat); g.add(new THREE.CircleGeometry(0.062, 8).rotateX(-PI / 2), 0, 0.165, 0.085, 0x8aa0b0); for (const [x, y, z, r, c] of [[-0.36, 0.62, 0.1, 0.7, 0x7a9ab8], [-0.3, 0.86, -0.02, -0.5, 0xd88a5a], [-0.4, 0.38, 0.27, 1.2, 0x8ab0a0]]) tilted(f, x, y, z, 0.6, r, (q) => skewered(q, 0, 0, 0, c)); hen(f, -0.58, 0.44, 0.4, 0xe8dcc8); basket(f, -0.6, 0, 0.58, 0.05, 0x8aa0b0); }
  brolly(folk(K, f, -0.74, 0.18, 1.3, cloth(1, 4), { L: [-0.05, 0.1, 0.03], R: [0.042, 0.115, 0.03] }), lf); { const g = folk(K, f, -0.86, 0.62, 1.9, cloth(1, 0), { long: true, step: 0.03, L: [-0.05, 0.09, 0.03], R: [0.042, 0.115, 0.03] }); brolly(g, dark(lf, 1.15)); const q = f.sub(-0.8, 0.76, 1.4); pig(q, 0, 0, 0, 0, [0x4a3c36, 0xb8806a, 0x5a4a40][v], 1.1); facet(q, [[-0.07, 0.085, 0], [0, 0.1, 0.05], [0.08, 0.085, 0], [0, 0.1, -0.05]], lf, true); }
  // le relais, en bas, n'entend rien : la main derrière l'oreille ; les taros, eux, n'ont jamais été aussi beaux
  { const g = folk(K, f, -0.17, 0.42, PI + 0.25, cloth(1, 3), { L: [-0.028, 0.158, 0.006], R: [0.06, 0.1, 0.05], look: { amp: 0.25, freq: 0.5 } }); g.tube([0.06, 0.08, 0.05], [0.06, 0.24, 0.05], 0.006, P1.carved, false, 4); g.cone(0.014, 0.03, 5, 0.06, 0.235, 0.05, P1.nacre); }
  { const L = new Leaves(); for (let i = 0; i < 9; i++) { const x = -0.86 + (i % 3) * 0.105, z = -0.44 + Math.floor(i / 3) * 0.115, h = 0.1 + H(i, 97) * 0.05; for (let k = 0; k < 4; k++) { const a = k * 1.57 + H(i, 98) * 2, r = h * 0.5, T: V3 = [x + Math.cos(a) * r, h, z + Math.sin(a) * r]; L.stem(0x9a5a52, [x, 0, z], T, 0.0035); L.leaf(k % 2 ? lf : dark(lf, 1.14), T, a, 0.085, 0.07, 0.03, 0.014); } } L.flush(f); f.shell('b', 0.36, 0.016, 0.38, -0.755, 0, -0.33, 0x5a4636); }
  { pool(f, -0.42, 0.008, 0.72, 0.1, 9, 0x4f86a0); foam(f, -0.42, 0.01, 0.72, 0.05, 0x4f86a0); kid(K, f, -0.43, 0.71, 0.9, cloth(1, 1), { y: 0.05, step: 0.05, L: [-0.07, 0.2, 0.0], R: [0.07, 0.2, 0.0], work: { s: 1, amp: 0.4, freq: 2.2 } }); for (let k = 0; k < 6; k++) { const a = k * 1.05; f.tube([-0.42 + Math.cos(a) * 0.05, 0.015, 0.72 + Math.sin(a) * 0.05], [-0.42 + Math.cos(a) * 0.1, 0.07, 0.72 + Math.sin(a) * 0.1], 0.005, SPRAY, false, 3); } }
  // le fare des veilleurs, au sec : le grand tambour, les nattes, la lampe ; l'étendoir de tapa qui ne sèche pas
  { const x = 0.64, z = -0.8; f.shell('b', 0.48, 0.05, 0.28, x, 0, z, P0.basaltL); for (const s of [-1, 1]) { carvedPost(f, x + s * 0.2, 0.05, z + 0.14, 0.16, 0.015, { c: P1.carved, top: false }); f.wall(0.012, 0.014, 0.17, 5, x + s * 0.2, 0.05, z - 0.13, P1.carved); } f.shell('tb', 0.42, 0.15, 0.014, x, 0.05, z - 0.13, P1.mat); f.plate(0.36, 0.11, 0.004, x, 0.065, z - 0.121, 0xffc870, true); palmRoof(f, x, 0.21, z, 0.26, 0.2, 0.24, { c: th, rows: 4, segs: 6 }); tapaBand(f, x, 0.19, z + 0.158, 0.42, 0.028); f.wall(0.04, 0.034, 0.09, 8, x + 0.1, 0.05, z + 0.03, P1.carved); f.add(new THREE.CircleGeometry(0.04, 8).rotateX(-PI / 2), x + 0.1, 0.141, z + 0.03, P0.tapa); cocoLamp(f, x - 0.06, 0.13, z + 0.17, 0.07); }
  { for (const x of [-0.92, -0.42]) f.wall(0.009, 0.011, 0.24, 5, x, 0, -0.76, P0.bamboo); rope(f, [-0.92, 0.23, -0.76], [-0.42, 0.23, -0.76], 0.02); for (let k = 0; k < 4; k++) { const x = -0.88 + k * 0.11; facet(f, [[x, 0.222, -0.756], [x + 0.085, 0.218, -0.756], [x + 0.08, 0.075, -0.75], [x + 0.005, 0.08, -0.75]], [P0.tapa, P1.ochre, 0xd8c090, P0.tapaBrown][k], true); f.add(new THREE.OctahedronGeometry(0.007).scale(0.7, 1.4, 0.7), x + 0.04, 0.05 - (k % 2) * 0.02, -0.75, 0xcfe6ee); } }
  for (const s of [-1, 1]) carvedPost(f, s * 0.24, 0, 0.92, 0.36, 0.024, { c: P1.carved, face: true }); torch(f, -0.62, 0, 0.92, 0.34); torch(f, 0.42, 0, 0.88, 0.34); for (const [x, z] of [[0.54, 0.22], [-0.54, 0.22], [0.54, -0.62], [-0.54, -0.62]]) torch(f, x, 0.12, z, 0.24); for (const s of [-1, 1]) cocoLamp(f, s * 0.3, HY, HZ + 0.24); coconutCrab(f, 0.45, 0.34, 2.4);
  cocotier(f, 0.93, 0.0, 0.84, 7, { ry: 2.9, crown: 0.25 }); cocotier(f, -0.93, -0.06, 0.92, 9, { ry: 0.3, crown: 0.26 }); fern(f, 0.94, -0.36, 0.08, 1); fern(f, -0.94, 0.9, 0.06, 2); fern(f, 0.24, -0.88, 0.09, 3); fern(f, -0.2, -0.9, 0.08, 4); fern(f, 0.94, 0.92, 0.06, 5);
  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0, 0.2, 0.74], [0, -0.35, 0.6]], wet, 1721); paepae(q, 0, HZ, 1.16, 0.92, 0.11, 0, { top: 0x5a5854, far: true }); paepae(up(q, 0.12), 0, HZ, 0.74, 0.6, 0.1, 0, { top: 0x62605a, far: true }); q.wall(0.13, 0.17, 0.045, 7, 0, HY - 0.01, HZ, P0.basalt); geyser(q, true); q.box(0.21, 0.016, 0.17, 0, HT + 0.036, HZ, P1.mat); post(q, 0, HZ, cloth(1, 1 + v), HT + 0.05, 0.12); for (const s of [-1, 1]) { q.wall(0.01, 0.01, 0.24, 3, s * 0.54, 0.12, 0.22, P0.bamboo); q.cone(0.018, 0.05, 4, s * 0.54, 0.36, 0.22, P0.fire, true); }
  for (const [x, z, y, k] of [[0.26, 0.17, 0.12, 0], [0.12, 0.3, 0, 4], [0.24, 0.42, 0, 2], [0.36, 0.53, 0, 1]]) q.shell('b', 0.04, 0.13, 0.036, x, y, z, cloth(1, k)); for (const [x, z, r] of [[-0.74, 0.18, 0.08], [-0.86, 0.62, 0.08], [0.72, 0.38, 0.11]]) { post(q, x, z, cloth(1, 4)); q.cone(r, 0.04, 5, x, 0.22, z, lf); } post(q, -0.42, 0.5, cloth(1, 2)); q.cone(0.12, 0.2, 5, 0.68, 0, 0.46, 0x4a3a2e);
  palmRoof(q, 0.64, 0.2, -0.8, 0.26, 0.2, 0.25, { c: th, far: true }); q.shell('b', 0.42, 0.19, 0.24, 0.64, 0, -0.8, P1.mat); q.shell('b', 0.4, 0.13, 0.01, -0.67, 0.08, -0.76, P0.tapa); q.shell('b', 0.36, 0.1, 0.38, -0.755, 0, -0.33, lf); for (const s of [-1, 1]) q.wall(0.024, 0.026, 0.4, 4, s * 0.24, 0, 0.92, P1.carved); cocotier(q, 0.9, 0, 0.84, 7, { ry: 2.9, crown: 0.18, far: true }); cocotier(q, -0.88, -0.06, 0.92, 9, { ry: 0.3, crown: 0.19, far: true });
}

// ---------- Les Grands Voyages : personne ne regarde en bas ----------

/** La tour : son centre, la hauteur de son plancher ; la cuisine à son pied */
const TW = { x: -0.12, z: -0.36, h: 0.96 }, KIT = { x: 0.42, z: 0.06 };
/** Les deux pentes d'un toit de palmes à pignons, le faîte le long de x, ses planches de rive rouges qui se croisent */
export function gableRoof(f: Lean, x: number, y: number, z: number, w: number, d: number, h: number, c: number, far = false) {
  const g = up(f.sub(x, z), y); for (const s of [-1, 1]) { const E: V3[] = [[-w / 2, 0, (s * d) / 2], [w / 2, 0, (s * d) / 2], [w / 2, h, 0], [-w / 2, h, 0]]; if (far) { facet(g, E, s > 0 ? c : dark(c, 0.86), true); continue; }
    const n = 4; for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n + 0.05, at = (u: number, t: number, o: number): V3 => [u, h * t + o, (s * d * (1 - t)) / 2 + s * o * 0.6]; facet(g, [at(-w / 2, a, 0.012), at(w / 2, a, 0.012), at(w / 2, Math.min(1, b), 0), at(-w / 2, Math.min(1, b), 0)], k % 2 ? c : dark(c, 0.9), true); }
    for (const u of [-1, 1]) { g.tube([(u * w) / 2, -0.012, s * (d / 2 + 0.012)], [(u * w) / 2, h + 0.045, -s * 0.026], 0.0095, P2.lashRed, false, 4); g.box(0.012, 0.022, 0.022, (u * w) / 2, -0.02, s * (d / 2 + 0.01), P2.lashBlack); } }
  if (!far) { g.tube([-w / 2 - 0.02, h + 0.008, 0], [w / 2 + 0.02, h + 0.008, 0], 0.013, P2.lashBlack, false, 5); for (const u of [-1, 1]) facet(g, [[(u * w) / 2, 0.01, -d / 2 + 0.03], [(u * w) / 2, 0.01, d / 2 - 0.03], [(u * w) / 2, h - 0.02, 0]], P1.mat, true); }
}
function tower(f: Lean, th: number, far = false) {
  const { x, z, h } = TW, g = f.sub(x, z), a = 0.215, b = 0.15, at = (s: number, u: number, t: number): V3 => [s * (a + (b - a) * t), h * t, u * (a + (b - a) * t)];
  for (const s of [-1, 1]) for (const u of [-1, 1]) { if (far) { g.tube(at(s, u, 0), at(s, u, 1), 0.02, P2.lashRed, false, 3); continue; }
    g.tube(at(s, u, 0), at(s, u, 1.27), 0.0175, 0x5a2f22, false, 6); for (let k = 0; k < 4; k++) { const t = 0.08 + k * 0.27; g.tube(at(s, u, t), at(s, u, t + 0.045), 0.0215, k % 2 ? P2.lashBlack : P2.lashRed, false, 5); } }
  g.box(0.6, 0.024, 0.6, 0, h - 0.012, 0, P2.palisade); if (far) { gableRoof(g, 0, h + 0.24, 0, 0.4, 0.38, 0.19, th, true); return; }
  for (let k = 0; k < 3; k++) { const t0 = 0.02 + k * 0.31, t1 = t0 + 0.31; for (let i = 0; i < 4; i++) { const A = [[-1, 1], [1, 1], [1, -1], [-1, -1]][i], B = [[1, 1], [1, -1], [-1, -1], [-1, 1]][i], sw = (i + k) % 2; g.tube(at(sw ? B[0] : A[0], sw ? B[1] : A[1], t0 + 0.02), at(sw ? A[0] : B[0], sw ? A[1] : B[1], t1 - 0.02), 0.0085, P2.palisade, false, 4); g.tube(at(A[0], A[1], t1), at(B[0], B[1], t1), 0.0105, k % 2 ? P2.lashRed : 0x3a2620, false, 4); } }
  // l'échelle, la rambarde, les bouts de poutres et la frise du plancher
  for (const s of [-1, 1]) g.tube([-0.25, 0, 0.1 + s * 0.035], [-0.19, h, 0.02 + s * 0.035], 0.0065, P0.bamboo, false, 3); for (let k = 1; k < 11; k++) { const t = k / 11; g.tube([-0.25 + 0.06 * t, h * t, 0.1 - 0.08 * t - 0.035], [-0.25 + 0.06 * t, h * t, 0.1 - 0.08 * t + 0.035], 0.005, P0.bamboo, false, 3); }
  for (let i = 0; i < 4; i++) { const q = g.sub(0, 0, (i * PI) / 2); tapaBand(q, 0, h - 0.05, 0.302, 0.6, 0.04, { a: P2.lashRed, b: P2.lashBlack }); q.box(0.56, 0.011, 0.011, 0, h + 0.075, 0.28, P2.lashRed); f.sub(x, z, (i * PI) / 2).wall(0.0095, 0.0095, 0.1, 4, 0.28, h, 0.28, P2.lashBlack); q.tube([0.1, h * 0.86, 0.17], [0.16, h - 0.02, 0.28], 0.009, 0x3a2620, false, 4); q.tube([-0.1, h * 0.86, 0.17], [-0.16, h - 0.02, 0.28], 0.009, 0x3a2620, false, 4); }
  gableRoof(g, 0, h + 0.25, 0, 0.4, 0.38, 0.17, th);
}
/** Pieux pointus d'une palissade, et sa lisse liée de rouge */
export function stakes(f: Lean, L: Leaves, a: [number, number], b: [number, number], h: number, seed: number) {
  const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.082); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, q = h * (0.85 + H(k, seed) * 0.3), c = [P2.palisade, dark(P2.palisade, 0.86), 0x8a7050][k % 3]; L.stem(c, [x, 0, z], [x + (H(k, seed + 1) - 0.5) * 0.02, q, z], 0.016); L.mound(c, x + (H(k, seed + 1) - 0.5) * 0.02, q, z, 0.016, 0.03, 3); } for (const y of [0.42, 0.78]) f.tube([a[0], h * y, a[1]], [b[0], h * y, b[1]], 0.0065, P2.lashRed, false, 3);
}
/** La main en visière d'un figurant de `folk` : place de la main droite, et le trait d'ombre */
const visor = (y: number): V3 => [0.016, y + 0.172, 0.034];

function horizons(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), L = new Leaves(), th = [0x9a7c4c, 0x8a6e44, 0xa88a58][v], earth = [0xa88a62, 0x9a7c58, 0xb4966c][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v];
  soil(f, [[0.1, 0.4, 0.56], [-0.5, 0.36, 0.42], [0.55, 0.2, 0.42], [-0.12, -0.36, 0.46], [0.55, -0.5, 0.4], [-0.6, -0.55, 0.36]], earth, 1741);
  stakes(f, L, [-0.93, 0.3], [-0.93, -0.93], 0.26, 1); stakes(f, L, [-0.93, -0.93], [0.93, -0.93], 0.26, 2); stakes(f, L, [0.93, -0.93], [0.93, -0.2], 0.26, 3);
  tower(f, th);
  // les quatre guetteurs, un par horizon, la main en visière ; le dernier trouve que ça sent bon
  const T = f.sub(TW.x, TW.z), y = TW.h + 0.012; for (let i = 0; i < 4; i++) { const r = (i * PI) / 2 + 0.12, last = i === 1; folk(K, T, Math.sin(r) * 0.225, Math.cos(r) * 0.225, r, cloth(2, i + v), { y, L: last ? [-0.045, y + 0.09, 0.03] : [-0.05, y + 0.1, 0.06], R: visor(y), look: { amp: 0.35, freq: 0.3 + i * 0.07, phase: i }, long: i === 2 }); }
  { const g = T.sub(0, 0, PI / 4); g.wall(0.03, 0.034, 0.06, 7, 0, y, 0, P1.carved); g.cone(0.02, 0.05, 5, 0, y + 0.05, 0, P0.fire, true); }
  // leur cuisine, à leurs pieds : le toit flambe, la marmite aussi
  const { x: kx, z: kz } = KIT, Q = f.sub(kx, kz, 0.12); Q.shell('b', 0.5, 0.025, 0.36, 0, 0, 0, P0.basaltL); for (const s of [-1, 1]) for (const u of [-1, 1]) Q.wall(0.013, 0.015, 0.235, 5, s * 0.2, 0.02, u * 0.13, u < 0 ? 0x2a2220 : 0x5a2f22);
  gableRoof(Q, 0, 0.24, 0, 0.5, 0.38, 0.15, [0x7a5c38, 0x6e5234, 0x86683e][v]); facet(Q, [[0.02, 0.302, 0.121], [0.2, 0.306, 0.119], [0.17, 0.386, 0.028], [0.06, 0.39, 0.022]], 0x241a16, true);
  { const g = hang(K, Q, [0.1, 0.33, 0.06], [0, 0, 1], 0.12, 0.8); for (const [a, b, s, q] of [[0.1, 0.05, 1.35, 1], [-0.04, 0.02, 0.85, 3], [0.2, 0.03, 0.9, 5]]) blaze(g, a, 0.32, b, s, q); g.box(0.012, 0.01, 0.012, 0.1, 0.33, 0.06, 0x2a2220); } blaze(Q, 0.24, 0.235, 0.15, 0.55, 7, 3); blaze(Q, -0.08, 0.05, 0, 0.62, 2); smokeAt(K, Q, 0.1, 0.72, 0.03, 2); smokeAt(K, Q, -0.1, 0.52, -0.04);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; stone(Q, -0.08 + Math.cos(a) * 0.065, 0.02, Math.sin(a) * 0.065, 0.024, k % 2 ? P0.basalt : P0.basaltL, k + 150, 0.8); } Q.cup(0.05, 0.034, 0.045, 7, -0.08, 0.085, 0, 0x2a2624); for (const [x, c] of [[0.07, 0x8aa84a], [0.16, 0xe0a04a]]) basket(Q, x, 0.025, 0.08, 0.036, c);
  // la grand-mère s'en occupe : un pas, une calebasse, sans lâcher sa cuillère ; ses réserves d'eau en rang
  { const g = folk(K, f, 0.52, 0.42, PI + 0.12, cloth(2, 3), { hair: 0xe8e4dc, skirt: P2.lashRed, L: [-0.05, 0.16, 0.06], R: [0.05, 0.1, 0.03] }); g.tube([0.05, 0.08, 0.02], [0.056, 0.17, 0.05], 0.0045, P0.bamboo, false, 3); g.ball(0.011, 0.057, 0.176, 0.052, P0.bamboo); const w = up(g.sub(-0.048, 0.075), 0.16); w.add(new THREE.OctahedronGeometry(0.036).scale(1, 0.95, 1.1), 0, 0.012, 0, 0xc07a34); spout(g, [-0.045, 0.19, 0.11], [-0.0, 0.33, 0.3], 0.05, 0.012, 5, 5); for (const [x, z, s] of [[0.68, 0.46, 1.5], [0.76, 0.42, 1.3], [0.74, 0.52, 1.4]]) gourd(f, x, 0, z, s, s > 1.35 ? 0xb0783a : 0xc89048); }
  // le petit tire la corde de la cloche de bois, en bas, de toutes ses forces : là-haut on scrute la mer
  { const x = -0.5, z = 0.24, g = f.sub(x, z, 0.35); for (const s of [-1, 1]) { g.wall(0.014, 0.017, 0.36, 5, s * 0.15, 0, 0, 0x5a2f22); g.ball(0.018, s * 0.15, 0.37, 0, P2.lashBlack); } g.tube([-0.18, 0.335, 0], [0.18, 0.335, 0], 0.012, P2.lashRed, false, 5);
    const b = hang(K, g, [0, 0.33, 0], [Math.sin(g.ry), 0, Math.cos(g.ry)], 0.42, 1.5); b.tube([0, 0.33, 0], [0, 0.27, 0], 0.005, P0.sennit, false, 3); b.add(new THREE.CylinderGeometry(0.044, 0.044, 0.17, 8).rotateZ(PI / 2), 0, 0.23, 0, 0x8a5a34); b.box(0.12, 0.09, 0.014, 0, 0.185, 0.038, 0x241a16); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.0465, 0.0465, 0.014, 8, 1, true).rotateZ(PI / 2), s * 0.066, 0.23, 0, P2.lashRed); b.tube([0.07, 0.19, 0], [0.12, 0.1, 0.06], 0.0035, P0.sennit, false, 3);
    tilted(g, 0.2, 0.0, 0.12, -0.6, -0.42, (q) => { kid(still(K), q, 0, 0, -PI / 2 - 0.2, cloth(2, 5), { L: [-0.02, 0.2, 0.05], R: [0.03, 0.17, 0.05], step: 0.04 }); }); }
  // la brigade court avec ses calebasses, vers l'horizon qu'on lui montre ; le chien, lui, a compris
  for (const [x, z, k] of [[-0.42, 0.66, 0], [-0.62, 0.74, 2], [-0.82, 0.68, 4]]) { const g = folk(K, f, x, z, -PI / 2 + 0.15 - k * 0.06, cloth(2, k + v), { step: 0.05, L: [-0.075, 0.1, 0.02], R: [0.075, 0.1, 0.02], ...(k === 4 ? { L: [-0.05, 0.16, 0.09] as V3 } : {}) }); for (const s of k === 4 ? [1] : [-1, 1]) gourd(g, s * 0.078, 0.03, 0.02, 1.25, s > 0 ? 0xb0783a : 0xc89048); }
  dog(f, 0.2, 0.42, 0.9, 0xb88a5a); { const g = f.sub(0.2, 0.42, 0.9); for (const u of [-0.14, 0, 0.14]) g.tube([0.085, 0.03 + u * 0.05, u * 0.1], [0.115, 0.034 + u * 0.12, u * 0.2], 0.003, 0xfaf6ea, false, 3); }
  // le râtelier du poste : les seaux d'écorce, les battes à feu bien rangées, la pirogue-citerne pleine
  { const x = -0.68, z = -0.6; f.shell('b', 0.4, 0.02, 0.28, x, 0, z, P0.basaltL); for (const s of [-1, 1]) for (const u of [-1, 1]) f.wall(0.011, 0.013, 0.24, 5, x + s * 0.17, 0, z + u * 0.1, 0x5a2f22); gableRoof(f, x, 0.24, z, 0.44, 0.32, 0.13, th); f.plate(0.3, 0.12, 0.004, x, 0.07, z - 0.09, 0xffc870, true); f.shell('tb', 0.32, 0.17, 0.01, x, 0.03, z - 0.1, P1.mat); f.box(0.34, 0.012, 0.012, x, 0.16, z + 0.11, P2.lashRed); for (let k = 0; k < 4; k++) { const u = x - 0.12 + k * 0.08; f.tube([u, 0.02, z + 0.13], [u, 0.19, z + 0.115], 0.005, P0.bamboo, false, 3); facet(f, [[u - 0.026, 0.25, z + 0.115], [u, 0.17, z + 0.12], [u + 0.026, 0.25, z + 0.115]], 0x8a8a4a, true); } }
  canoeHull(f, 0.62, 0.02, -0.62, 0.52, 0.07, 0.075, 0x5a2f22, { ry: 0.25 }); { const g = f.sub(0.62, -0.62, 0.25); sheet(g, 0, 0.078, 0, 0.34, 0.085, 0x4f86a0, 0.03); for (const s of [-1, 1]) g.box(0.03, 0.03, 0.15, s * 0.14, 0, 0, P2.palisade); } gourd(f, 0.36, 0, -0.62, 1.4);
  for (const s of [-1, 1]) { carvedPost(f, s * 0.27, 0, 0.92, 0.42, 0.027, { c: 0x5a2f22, face: true }); f.wall(0.03, 0.03, 0.03, 6, s * 0.27, 0.22, 0.92, P2.lashRed); } torch(f, -0.3, 0, 0.5, 0.34); torch(f, 0.93, 0, 0.6, 0.34); torch(f, 0.86, 0, -0.12, 0.34); cocoLamp(f, -0.68, 0.16, -0.42, 0.06);
  // ceux qui attendent le dîner, assis sur leur natte, la demi-noix tendue
  { const x = 0.7, z = 0.76; f.shell('b', 0.34, 0.008, 0.24, x, 0, z, P1.mat); for (const s of [-1, 1]) f.shell('b', 0.018, 0.0095, 0.245, x + s * 0.13, 0, z, P2.lashRed); for (const [u, k, r] of [[-0.1, 1, -2.7], [0.0, 4, PI], [0.1, 0, 2.8]]) { const g = folk(K, f, x + u, z + 0.03, r, cloth(2, k + v), { sit: true, y: 0.02, long: k === 4, L: [-0.035, 0.09, 0.06], R: [0.035, 0.09, 0.06] }); half(g, 0, 0.09, 0.07, 1.2); } }
  cocotier(f, 0.8, -0.82, 0.78, 13, { ry: -2.4, crown: 0.24, leaf }); fern(f, 0.93, 0.93, 0.06, 6); fern(f, -0.93, 0.92, 0.06, 1); fern(f, -0.4, -0.84, 0.08, 2); fern(f, 0.3, -0.82, 0.08, 3); fern(f, -0.82, 0.42, 0.07, 4); chips(f, 0.6, 0.26, 0.12, 8, 0x3a2e28, 1743); hen(f, -0.36, 0.44, 0.4, 0xc8683a); L.flush(f);
  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0.1, 0.3, 0.66], [0, -0.36, 0.6]], earth, 1741); tower(q, th, true); for (let i = 0; i < 4; i++) { const r = (i * PI) / 2 + 0.12; post(q, TW.x + Math.sin(r) * 0.225, TW.z + Math.cos(r) * 0.225, cloth(2, i + v), y); } for (const [a, b] of [[[-0.93, 0.3], [-0.93, -0.93]], [[-0.93, -0.93], [0.93, -0.93]], [[0.93, -0.93], [0.93, -0.2]]]) q.sub((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])).shell('rlb', Math.hypot(b[0] - a[0], b[1] - a[1]), 0.22, 0.02, 0, 0, 0, P2.palisade);
  { const g = q.sub(kx, kz, 0.12); gableRoof(g, 0, 0.24, 0, 0.5, 0.38, 0.15, 0x7a5c38, true); g.shell('b', 0.4, 0.22, 0.24, 0, 0, 0, 0x4a3228); g.cone(0.07, 0.3, 5, 0.1, 0.3, 0.05, FL[2], true); g.cone(0.05, 0.2, 4, -0.03, 0.32, 0.03, FL[0], true); } gableRoof(q, -0.68, 0.22, -0.6, 0.44, 0.32, 0.14, th, true); q.shell('b', 0.34, 0.2, 0.2, -0.68, 0, -0.6, P1.mat);
  for (const [x, z, k] of [[0.52, 0.42, 3], [-0.42, 0.66, 0], [-0.62, 0.74, 2], [-0.82, 0.68, 4]]) post(q, x, z, cloth(2, k + (k === 3 ? 0 : v))); q.shell('b', 0.48, 0.09, 0.11, 0.62, 0, -0.62, 0x5a2f22, false, 0, 0.25); for (const s of [-1, 1]) q.wall(0.026, 0.028, 0.46, 4, s * 0.27, 0, 0.92, 0x5a2f22); cocotier(q, 0.8, -0.82, 0.78, 13, { ry: -2.4, crown: 0.18, leaf, far: true }); for (const u of [-0.1, 0, 0.1]) q.shell('b', 0.05, 0.11, 0.05, 0.7 + u, 0, 0.79, cloth(2, 1 + v));
}

// ---------- L'Âge de la Vapeur : l'anguille ----------

/** L'anguille : le pied du tuyau, son cap (le grand S se lit dans son plan) */
const EEL = { x: 0.36, z: 0.24, ry: 0.55 }, EELP: [number, number, number, number][] = [[0, 0.03, 0, 0.034], [0.09, 0.13, 0, 0.036], [0.06, 0.29, 0, 0.037], [-0.09, 0.4, 0, 0.037], [-0.13, 0.55, 0, 0.037], [0.0, 0.69, 0, 0.037], [0.13, 0.8, 0, 0.036], [0.15, 0.95, 0, 0.035], [0.05, 1.07, 0, 0.034], [-0.09, 1.08, 0, 0.034]];
function eel(f: Lean, red: number, far = false) {
  const P = far ? EELP.filter((_, k) => k % 2 === 0 || k === 9) : EELP.slice(0, -1).flatMap((a, k) => { const b = EELP[k + 1]; return [a, a.map((q, i) => (q + b[i]) / 2) as [number, number, number, number]]; }).concat([EELP[9]]);
  snake(f, P, (k) => [k % 2 ? red : 0xf0e6d0, false], far ? 4 : 7); const [x, y] = EELP[9]; if (far) { f.box(0.1, 0.06, 0.06, x - 0.05, y - 0.03, 0, BRASS); return; }
  // la lance de laiton : la bague, le bec, deux boulons qui ont l'air de deux yeux
  const c = (r0: number, r1: number, a: number, b: number, k: number) => f.add(new THREE.CylinderGeometry(r1, r0, b - a, 8, 1, true).rotateZ(PI / 2), x - (a + b) / 2, y, 0, k); c(0.043, 0.043, -0.012, 0.02, BRASS); c(0.038, 0.024, 0.02, 0.1, BRASS); c(0.029, 0.029, 0.1, 0.116, dark(BRASS, 0.8)); for (const s of [-1, 1]) { f.ball(0.0135, x - 0.036, y + 0.032, s * 0.022, 0xf8f0dc); f.ball(0.007, x - 0.044, y + 0.037, s * 0.025, 0x2a2420); }
}

function steamEel(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), red = 0xa83c2c, tin = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], sand = [0xd6c8a4, 0xcabb96, 0xe0d4b4][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], s0 = still(K), HELM = (g: Lean, y = 0, sit = false) => { const t = y + (sit ? 0.012 : 0.07) + 0.108; g.add(new THREE.OctahedronGeometry(0.026).scale(0.9, 0.75, 1), 0, t, 0, BRASS); g.shell('b', 0.046, 0.005, 0.054, 0, t - 0.006, -0.003, BRASS); };
  soil(f, [[0.2, 0.3, 0.62], [-0.45, 0.4, 0.44], [0.55, -0.4, 0.4], [-0.3, -0.4, 0.5]], sand, 1761); soil(f, [[-0.5, 0.42, 0.24]], dark(sand, 0.78), 1764);
  // la caserne de chaux, ses deux grandes portes ouvertes, le clocheton et sa cloche
  { const x = -0.34, z = -0.6; f.shell('b', 0.98, 0.05, 0.5, x, 0, z, P0.basaltL); f.shell('tb', 0.9, 0.29, 0.42, x, 0.05, z, P3.lime); for (const s of [-1, 1]) { const u = x + s * 0.21; f.plate(0.27, 0.23, 0.006, u, 0.05, z + 0.212, 0xffc870, true); f.shell('b', 0.31, 0.022, 0.016, u, 0.28, z + 0.214, tin); for (const w of [-1, 1]) { f.box(0.13, 0.225, 0.012, u + w * 0.19, 0.05, z + 0.25, tin, false, 0, -w * 0.95); f.box(0.1, 0.014, 0.004, u + w * 0.183, 0.15, z + 0.26, P3.lime, false, 0, -w * 0.95); } f.wall(0.03, 0.03, 0.09, 7, u + 0.05, 0.05, z + 0.23, tin); f.tube([u - 0.09, 0.05, z + 0.216], [u - 0.06, 0.25, z + 0.216], 0.004, 0x8a6a48, false, 3); f.tube([u - 0.05, 0.05, z + 0.216], [u - 0.02, 0.25, z + 0.216], 0.004, 0x8a6a48, false, 3); }
    tapaBand(f, x, 0.305, z + 0.214, 0.88, 0.03); tinRoof(f, x, 0.335, z, 0.44, 0.27, 0.2, tin, { rust: 0.12 }); for (const s of [-1, 1]) f.shell('b', 0.014, 0.1, 0.09, x + s * 0.452, 0.14, z, P3.win, true);
    const c = up(f.sub(x, z), 0.53); c.box(0.13, 0.03, 0.13, 0, -0.03, 0, P3.lime); for (const s of [-1, 1]) for (const u of [-1, 1]) c.wall(0.007, 0.008, 0.1, 4, s * 0.046, 0, u * 0.046, P3.lime); c.wall(0.0, 0.1, 0.075, 4, 0, 0.1, 0, tin); c.wall(0.012, 0.028, 0.042, 7, 0, 0.045, 0, BRASS); c.tube([0, 0.17, 0], [0, 0.25, 0], 0.004, BLACK, false, 3); facet(c, [[0, 0.25, 0], [0.09, 0.235, 0], [0, 0.21, 0]], red, true); }
  // la pompe à vapeur : sa chaudière de cuivre, ses roues, sa cheminée ; trop de robinets
  { const g = f.sub(-0.02, 0.06, 0.25); for (const s of [-1, 1]) for (const u of [-0.14, 0.13]) wheel(g, u, u < 0 ? 0.066 : 0.055, s * 0.095, u < 0 ? 0.062 : 0.05, red); g.box(0.4, 0.03, 0.15, 0, 0.075, 0, red); g.box(0.36, 0.008, 0.155, 0, 0.09, 0, BRASS); g.wall(0.075, 0.08, 0.2, 9, -0.1, 0.1, 0, COPPER); for (const y of [0.12, 0.2, 0.285]) g.wall(0.082, 0.082, 0.012, 9, -0.1, y, 0, BRASS); g.cone(0.082, 0.05, 9, -0.1, 0.3, 0, dark(COPPER, 0.85)); g.wall(0.022, 0.018, 0.14, 6, -0.1, 0.33, 0, BLACK); g.wall(0.034, 0.02, 0.03, 6, -0.1, 0.46, 0, BRASS); g.shell('b', 0.06, 0.045, 0.01, -0.1, 0.11, 0.077, 0xff9a4a, true); smokeAt(K, g, -0.1, 0.5, 0, 2);
    g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8).rotateZ(PI / 2), 0.06, 0.145, 0, BRASS); g.add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8).rotateX(PI / 2), 0.15, 0.13, 0.05, COPPER); g.box(0.17, 0.13, 0.012, 0.08, 0.2, 0.03, 0x4a3a2e); for (let k = 0; k < 8; k++) { const r = 0.0155; g.add(new THREE.TorusGeometry(r, 0.0038, 3, 7), 0.018 + (k % 4) * 0.041, 0.234 + Math.floor(k / 4) * 0.054, 0.041, k === 5 ? 0x5a8a4a : k % 3 ? red : BRASS); }
    // les jets de vapeur aux joints
    for (const [x, y, z, a] of [[-0.03, 0.27, 0.05, -0.9], [-0.17, 0.25, 0.05, 0.9]]) g.add(new THREE.ConeGeometry(0.02, 0.11, 5, 1, true).rotateZ(PI + a), x - Math.sin(a) * 0.055, y + 0.04, z, 0xf4f2ec);
    // le mécanicien cherche le bon robinet, celui de la notice lui tourne le dos
    const m = folk(K, g, 0.1, 0.17, PI - 0.1, cloth(3, 1), { L: [-0.04, 0.2, 0.09], R: [0.035, 0.18, 0.03], work: { s: -1, amp: 0.25, freq: 2.4 }, look: { amp: 0.7, freq: 0.9 } }); HELM(m); const n = folk(K, g, 0.27, 0.16, 0.5, cloth(3, 2), { L: [-0.045, 0.13, 0.055], R: [0.045, 0.13, 0.055] }); HELM(n); facet(n, [[-0.05, 0.12, 0.06], [0.05, 0.12, 0.06], [0.05, 0.18, 0.085], [-0.05, 0.18, 0.085]], 0xf8f0dc, true); for (let k = 0; k < 3; k++) facet(n, [[-0.038, 0.13 + k * 0.016, 0.0665 + k * 0.0067], [0.034, 0.13 + k * 0.016, 0.0665 + k * 0.0067], [0.034, 0.135 + k * 0.016, 0.0686 + k * 0.0067], [-0.038, 0.135 + k * 0.016, 0.0686 + k * 0.0067]], 0x4a4038, true); }
  // le tuyau traîne au sol, puis se dresse ; un pompier est resté cramponné tout en haut, les pieds dans le vent
  { const A = f.sub(EEL.x, EEL.z, EEL.ry), S: V3[] = [[0.14, 0.12, 0.09], [0.26, 0.036, 0.1], [0.4, 0.036, 0.06], [0.47, 0.036, 0.16], [EEL.x, 0.036, EEL.z]]; for (let k = 0; k < 4; k++) f.tube(S[k], S[k + 1], 0.033, k % 2 ? red : 0xf0e6d0, false, 7);
    const ax: V3 = [Math.sin(EEL.ry), 0, Math.cos(EEL.ry)], g = hang(K, A, [0, 0.02, 0], ax, 0.075, 0.6); eel(g, red); tilted(g, 0.17, 0.96, 0.02, 0, -1.32, (q) => { const h = folk(s0, q, 0, 0, PI / 2, cloth(3, 0), { step: 0.05, L: [-0.02, 0.185, 0.03], R: [0.02, 0.19, 0.03] }); void h; }); { const h = g.sub(0.32, 0.02); h.add(new THREE.OctahedronGeometry(0.026).scale(0.9, 0.75, 1), 0.1, 1.12, 0, BRASS, false, 0.6); }
    spout(g, [-0.21, 1.08, 0], [-0.98, 0.0, 0.1], 0.13, 0.026, 13, 6); spout(g, [-0.21, 1.075, 0.01], [-0.84, 0.1, 0.18], 0.1, 0.012, 11, 4); }
  { const g = f.sub(EEL.x, EEL.z, EEL.ry); foam(g, -0.98, 0.0, 0.1, 0.12, 0x5f8fa8, 9); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; g.tube([-0.98 + Math.cos(a) * 0.06, 0.01, 0.1 + Math.sin(a) * 0.06], [-0.98 + Math.cos(a) * 0.12, 0.075, 0.1 + Math.sin(a) * 0.12], 0.005, 0xe4f0f4, false, 3); } }
  // trois pompiers tirent sur la queue de l'anguille ; le chef siffle
  for (const [x, z, k] of [[0.52, 0.42, 3], [0.6, 0.5, 4], [0.68, 0.58, 5]]) { const g = f.sub(x, z, PI + 0.72); tilted(g, 0, 0, 0, PI / 2, 0.3, (q) => { const h = folk(s0, q, 0, 0, -PI / 2 + PI, cloth(3, k), { step: 0.045, L: [-0.018, 0.13, 0.07], R: [0.018, 0.115, 0.07] }); HELM(h); }); } f.tube([EEL.x + 0.02, 0.07, EEL.z + 0.02], [0.74, 0.13, 0.62], 0.0055, P0.sennit, false, 4);
  { const g = folk(K, f, 0.78, 0.12, -1.0, 0x2e3c5a, { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.03], L: [-0.06, 0.21, 0.04], R: [0.012, 0.155, 0.045], work: { s: -1, amp: 0.4, freq: 1.7 } }); HELM(g); g.ball(0.0085, 0.006, 0.156, 0.044, BRASS); }
  // le feu pour lequel on était venu : un tas de bourre de coco, le seul endroit sec du quartier
  { const x = 0.8, z = 0.84; for (let k = 0; k < 7; k++) { const a = k * 0.9, q = k < 5 ? 0.05 : 0.018; f.add(new THREE.OctahedronGeometry(0.032).scale(1.2, 0.7, 1), x + Math.cos(a) * q, k < 5 ? 0.014 : 0.042, z + Math.sin(a) * q, k % 2 ? 0x8a6238 : 0x6e4c2c, false, a, 0, a); } blaze(f, x, 0.045, z, 0.55, 2); smokeAt(K, f, x, 0.2, z);
    folk(K, f, 0.62, 0.9, PI / 2 + 0.3, cloth(3, 4), { L: [-0.055, 0.09, 0.015], R: [0.075, 0.13, 0.05], hat: 'brim' }); hen(f, 0.9, 0.92, 2.6, 0xc8683a); }
  // le quartier, dessous, s'organise : l'un se savonne, l'autre passe avec son ombrelle, la lessive est à refaire
  { const g = f.sub(EEL.x, EEL.z, EEL.ry), a = folk(K, f, g.X(-0.8, 0.24), g.Z(-0.8, 0.24), 0.3, cloth(3, 0), { L: [-0.045, 0.185, 0.0], R: [0.045, 0.185, 0.0], work: { s: 1, amp: 0.4, freq: 2.4 } }); for (const [x, y, z, r] of [[-0.012, 0.185, 0, 0.019], [0.016, 0.19, 0.004, 0.017], [0, 0.2, 0.006, 0.014], [0.03, 0.12, 0.018, 0.013]]) a.add(new THREE.OctahedronGeometry(r), x, y, z, 0xfaf8f4); }
  { const g = folk(K, f, -0.7, 0.78, 1.3, cloth(3, 3), { skirt: [0xb0683a, 0x4f7a5a, 0x3e5f86][v], long: true, L: [-0.05, 0.09, 0.03], R: [0.042, 0.13, 0.03] }); g.tube([0.042, 0.11, 0.03], [0.01, 0.29, 0.01], 0.004, P0.postD, false, 3); g.add(new THREE.ConeGeometry(0.105, 0.05, 8, 1, true), 0.008, 0.29, 0.008, 0xe0a42c); g.add(new THREE.ConeGeometry(0.103, 0.048, 8, 1, true).scale(-1, 1, 1), 0.008, 0.286, 0.008, 0xa87820); const q = f.sub(-0.86, 0.72, 1.3); pig(q, 0, 0, 0, 0, 0xb8806a, 1.1); }
  { for (const z of [-0.12, 0.24]) f.wall(0.009, 0.011, 0.26, 5, -0.92, 0, z, P3.lime); rope(f, [-0.92, 0.25, -0.12], [-0.92, 0.25, 0.24], 0.02); for (let k = 0; k < 3; k++) { const z = -0.07 + k * 0.1; facet(f, [[-0.915, 0.24, z], [-0.915, 0.238, z + 0.075], [-0.9, 0.11, z + 0.07], [-0.9, 0.105, z + 0.005]], [0xf4eee0, 0x9a4a32, 0x3e5f86][k], true); f.add(new THREE.OctahedronGeometry(0.0075).scale(0.7, 1.4, 0.7), -0.9, 0.07 - (k % 2) * 0.025, z + 0.035, 0xcfe6ee); } }
  // la citerne de tôle et ses seaux rouges en rang, la lanterne, les palmiers
  { const x = 0.66, z = -0.62; f.wall(0.14, 0.14, 0.24, 10, x, 0.04, z, P3.iron); for (const y of [0.06, 0.15, 0.24]) f.wall(0.145, 0.145, 0.012, 10, x, y, z, dark(P3.iron, 0.75)); pool(f, x, 0.262, z, 0.135, 10, 0x4f86a0, 0.02); f.box(0.32, 0.04, 0.32, x, 0, z, P0.basaltL); f.tube([x, 0.1, z + 0.13], [x, 0.1, z + 0.2], 0.012, BRASS, false, 5); spout(f, [x, 0.1, z + 0.2], [x, 0.045, z + 0.23], 0.004, 0.006, 3); for (let k = 0; k < 4; k++) { const u = x - 0.12 + k * 0.075, w = z + 0.25 + (k === 1 ? -0.01 : 0.02); f.wall(0.028, 0.021, 0.045, 7, u, 0, w, red); f.add(new THREE.CircleGeometry(0.026, 7).rotateX(-PI / 2), u, 0.036, w, k === 1 ? 0x6a9ab4 : 0x3a2a24); } hen(f, 0.44, -0.42, 0.5, 0xe8dcc8); }
  gasLamp(f, -0.64, 0.42); gasLamp(f, 0.32, 0.86); gasLamp(f, 0.9, -0.24); cocotier(f, 0.34, -0.9, 0.86, 17, { ry: -1.57, crown: 0.25, leaf }); fern(f, -0.93, 0.93, 0.06, 1); fern(f, -0.93, -0.3, 0.07, 2); fern(f, 0.93, -0.88, 0.08, 3);
  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0.2, 0.3, 0.64], [-0.3, -0.1, 0.62]], sand, 1761); { const x = -0.34, z = -0.6; q.shell('b', 0.9, 0.34, 0.42, x, 0, z, P3.lime); for (const s of [-1, 1]) q.plate(0.27, 0.23, 0.006, x + s * 0.21, 0.05, z + 0.214, 0xffc870, true); tinRoof(q, x, 0.335, z, 0.44, 0.27, 0.2, tin, { far: true }); q.box(0.1, 0.1, 0.1, x, 0.53, z, P3.lime); q.cone(0.09, 0.08, 4, x, 0.63, z, tin); }
  { const g = q.sub(-0.02, 0.06, 0.25); g.box(0.4, 0.09, 0.2, 0, 0, 0, red); g.wall(0.075, 0.08, 0.24, 6, -0.1, 0.09, 0, COPPER); g.wall(0.02, 0.02, 0.18, 4, -0.1, 0.33, 0, BLACK); g.box(0.17, 0.2, 0.06, 0.08, 0.09, 0, BRASS); post(g, 0.1, 0.17, cloth(3, 1)); post(g, 0.27, 0.16, cloth(3, 2)); }
  for (const [x, z, k] of [[0.52, 0.42, 3], [0.6, 0.5, 4], [0.68, 0.58, 5], [-0.7, 0.78, 3], [0.62, 0.9, 4]]) post(q, x, z, cloth(3, k)); q.cone(0.045, 0.16, 4, 0.8, 0.02, 0.84, FL[2], true); post(q, 0.78, 0.12, 0x2e3c5a); q.cone(0.1, 0.05, 6, -0.7, 0.29, 0.78, 0xe0a42c); q.wall(0.14, 0.14, 0.26, 7, 0.66, 0, -0.62, P3.iron); pool(q, 0.66, 0.262, -0.62, 0.135, 7, 0x4f86a0, 0.02); for (const [x, z] of [[-0.64, 0.42], [0.32, 0.86]]) { q.wall(0.01, 0.012, 0.33, 3, x, 0, z, BLACK); q.box(0.045, 0.05, 0.045, x, 0.33, z, LIT, true); } cocotier(q, 0.34, -0.86, 0.86, 17, { ry: -1.57, crown: 0.18, leaf, far: true });
}

export const MODELS: MahinaMaquettes = { fire: { size: 2, ages: { 0: puff, 1: blowhole, 2: horizons, 3: steamEel, 5: flyingFish } } };
