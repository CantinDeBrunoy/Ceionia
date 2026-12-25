import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { flowers, H, Lean } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { limb } from '../../../fire';
import { P0, P1, P2, P5, cloth, dark } from '../kit';
import { basket, carvedPost, chips, cocotier, facet, fern, gourd, hen, log, nuts, pig, smokeAt, soil, soup, tapaBand, torch, up, vaa } from '../pieces';
import { BRASS, colors, disc, gasLamp, half, kid, lamp4, lamp5, pipe, rope, still } from './frontForge';
import { chief } from './manor';
import { dot, elder, sitDog, slabs, standing, stoneRow, tern } from './temple';

/**
 * La plateforme des chefs (3 × 3) façon maquette, de -1,5 à 1,5, âges 1 à 5 (lot 13i, 25 déc. 2026). Un seul lieu, respecté,
 * qu'on reconnaît d'un âge à l'autre : quatre gradins de corail sur du basalte (`block`), l'escalier de douze marches, l'allée
 * de pierres dressées, la pierre où le chef s'assoit, et le banian (`banyan`), une pousse au premier âge, qui grandit toujours.
 * Le sourire vient de ceux qui la bâtissent, la visitent, la montrent et la nettoient. Les Septi en font leur palais (`septiKin`).
 * - Âge 1, de main en main (`stoneChain`) : tout le village fait la chaîne, et les pierres passent. Pas que les pierres.
 * - Âge 2, à la bonne hauteur (`eyeToEye`) : pour parler au chef les yeux dans les yeux, on vient sur des échasses.
 * - Âge 3, la machine à monter l'escalier (`stairMachine`) : les anciens la trouvent si agréable qu'ils n'en descendent plus.
 * - Âge 4, échelle un (`scaleOne`) : la maquette contient sa maquette. Et le cordon autour de la vraie, à qui est-il ?
 * - Âge 5, le grand ménage (`springClean`) : on a soulevé les gradins un par un pour balayer dessous.
 */
const PI = Math.PI;

// ---------- Le lieu, le même à tous les âges ----------

/** Le milieu des gradins en z, la hauteur d'un gradin, ses demi-largeurs et demi-profondeurs, du bas vers le haut */
const ZP = -0.24, TH = 0.17, W = [0.88, 0.7, 0.52, 0.36], D = [0.72, 0.57, 0.43, 0.3], TOP = TH * 4;
/** Le bord avant du gradin `k`, et le pied de l'escalier */
const front = (k: number) => ZP + D[k], FOOT = front(0) + 0.15;
const CORAL = [P1.coral, 0xe8e2d2, P1.coralD, 0xd2c8b0], LAVA = [P0.basaltL, 0x5a5650, 0x7a756c, P0.basalt];
/** Un mur de pierres vu du dehors, de `a` à `b` (le dehors à droite quand on va de `a` vers `b`, vu de dessus) : `n` pierres par rang, joints décalés. 2 triangles par pierre */
function course(f: Lean, a: [number, number], b: [number, number], y: number, h: number, seed: number, cols: number[], rows = 2, sz = 0.135) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = -dz, nz = dx, T: number[][] = cols.map(() => []), rh = h / rows, g = 0.006;
  for (let r = 0; r < rows; r++) {
    const n = Math.max(1, Math.round(L / sz)), w = L / n, cut = (i: number) => (i <= 0 ? 0 : i >= n + (r % 2) ? L : Math.min(L, Math.max(0, (i - (r % 2) * 0.5 + (H(i * 5 + r, seed) - 0.5) * 0.36) * w)));
    for (let i = 0; i < n + (r % 2); i++) {
      const u0 = cut(i) + g, u1 = cut(i + 1) - g, e = 0.004 + H(i + r * 9, seed + 3) * 0.009, y0 = y + r * rh + g * 0.6, y1 = y + (r + 1) * rh - g * 0.6; if (u1 - u0 < 0.012) continue;
      const P = (u: number, v: number): V3 => [a[0] + dx * u + nx * e, v, a[1] + dz * u + nz * e], A = P(u0, y0), B = P(u1, y0), C = P(u1, y1), E = P(u0, y1);
      T[Math.floor(H(i * 3 + r, seed + 5) * cols.length)].push(...A, ...B, ...C, ...A, ...C, ...E);
    }
  }
  T.forEach((t, i) => soup(f, t, 0, 0, 0, cols[i]));
}
interface BlockO { seed?: number; x0?: number; x1?: number; h?: number; lip?: boolean; lod?: boolean; under?: number }
/** Un gradin entier, posé en `y` : le noyau sombre, les pierres du mur, le dallage, la lèvre claire. 150 à 330 triangles, 10 avec `lod` */
function block(f: Lean, k: number, y: number, o: BlockO = {}) {
  const x0 = o.x0 ?? -W[k], x1 = o.x1 ?? W[k], h = o.h ?? TH, z0 = ZP - D[k], z1 = ZP + D[k], g = up(f, y), base = k === 0, cols = base ? LAVA : CORAL, s = (o.seed ?? 0) + k * 13;
  if (o.lod) { g.shell('b', x1 - x0, h, z1 - z0, (x0 + x1) / 2, 0, ZP, base ? P0.basaltL : k % 2 ? P1.coral : P1.coralD); g.shell('bfrl', x1 - x0, 0.002, z1 - z0, (x0 + x1) / 2, h, ZP, base ? 0x8a857a : 0xe6dfcd); return; }
  g.shell(o.under === undefined ? 'b' : '', x1 - x0, h, z1 - z0, (x0 + x1) / 2, 0, ZP, base ? 0x34312f : 0x8c8270);
  for (const [a, b, i] of [[[x0, z1], [x1, z1], 0], [[x1, z1], [x1, z0], 1], [[x1, z0], [x0, z0], 2], [[x0, z0], [x0, z1], 3]] as [[number, number], [number, number], number][]) course(g, a, b, 0, h, s + i, cols, h > 0.12 ? 2 : 1, i % 2 ? 0.16 : 0.14);
  slabs(g, x0 + 0.03, x1 - 0.03, z0 + 0.03, z1 - 0.03, Math.round((x1 - x0) / 0.2), Math.round((z1 - z0) / 0.2), h + 0.002, base ? [0x8a857a, 0x7c776c] : [0xe2dac6, 0xd8cfb8, 0xeae4d4], s + 7, { skip: k < 3 ? (x, z) => Math.abs(x) < W[k + 1] - 0.08 && Math.abs(z - ZP) < D[k + 1] - 0.08 : undefined });
  if (o.lip === false) return; const lip = base ? 0x9a9488 : 0xf6f2e8;
  for (const z of [z0, z1]) g.shell('bd', x1 - x0 + 0.024, 0.017, 0.032, (x0 + x1) / 2, h - 0.004, z - (z === z1 ? 0.004 : -0.004), lip, false, 0, z === z0 ? PI : 0); for (const x of [x0, x1]) g.shell('bd', z1 - z0, 0.0165, 0.032, x - (x === x1 ? 0.004 : -0.004), h - 0.004, ZP, lip, false, 0, x === x1 ? PI / 2 : -PI / 2);
}
/** Les marches `a` à `b` de l'escalier de face (0 à 11), des dalles de basalte nues. 8 triangles par marche */
function flight(f: Lean, a = 0, b = 12, y = 0, lod = false) {
  const n = 12, run = (FOOT - front(3)) / n, rise = TOP / n, HW = 0.15, z = (i: number) => FOOT - i * run;
  if (lod) { facet(f, [[-HW, y, z(0)], [HW, y, z(0)], [HW, y + TOP, z(12)], [-HW, y + TOP, z(12)]], 0x9a9488); return; }
  for (let i = a; i < b; i++) f.plate(HW * 2, rise, run, 0, y + i * rise, z(i) - run / 2, i % 2 ? 0x7c776c : 0x8f897d);
  // les flancs, fermés jusqu'au sol ; pas de rampe : des dalles nues, à la façon des marae
  const pos: number[][] = [[], []]; for (let i = a; i < b; i++) for (const s of [-1, 1]) { const x = s * HW, u = z(i), w = z(i + 1), d = y + a * rise, t = y + (i + 1) * rise, A: V3 = [x, d, u], B: V3 = [x, d, w], C: V3 = [x, t, w], E: V3 = [x, t, u]; pos[i % 2].push(...(s > 0 ? [...A, ...B, ...C, ...A, ...C, ...E] : [...A, ...C, ...B, ...A, ...E, ...C])); } soup(f, pos[0], 0, 0, 0, 0xa39d90); soup(f, pos[1], 0, 0, 0, 0x8f897d);
}
/** Les pierres dressées aux coins des gradins `k0` à `k1` (les pierres-dossiers des marae) : c'est à elles qu'on reconnaît le lieu */
function corners(f: Lean, k0 = 0, k1 = 2, lift: (k: number) => number = () => 0, lod = false) { for (let k = k0; k <= k1; k++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s * (W[k] - 0.06), z = ZP + t * (D[k] - 0.06), y = (k + 1) * TH + lift(k), h = 0.17 - k * 0.02; if (lod) { if (t > 0) up(f, y).cone(0.035, h, 3, x, 0, z, P0.basalt); } else standing(up(f, y), x, z, 0.032, h, k * 7 + s + t * 2 + 40, P0.basalt); } }
/**
 * Les lumières du lieu, la nuit : l'escalier et les coins des gradins se dessinent dans le noir. Lampes de noix de bancoul (âges 1
 * et 2), globes de gaz (3), filets de lumière sous les margelles (4), cadres de néon sous les gradins soulevés (5). 220 triangles
 */
function lights(f: Lean, age: number, lift: (k: number) => number = () => 0, lod = false) {
  const run = (FOOT - front(3)) / 12, warm = 0xffc070;
  if (age >= 4) { const c = age === 5 ? P5.neon : 0xffdc9a, g = age === 5 ? 'neon' as const : true, h = age === 5 ? 0.02 : 0.013; for (let k = 0; k < 4; k++) { const y = age === 5 ? k * TH + lift(k) - 0.004 : (k + 1) * TH - 0.026; if (age === 5 && !k) continue; for (const t of [-1, 1]) { f.shell('bd', W[k] * 2 + 0.03, h, 0.012, 0, y, ZP + t * (D[k] + 0.012), c, g, 0, t < 0 ? PI : 0); f.shell('bd', D[k] * 2 + 0.03, h, 0.012, t * (W[k] + 0.012), y, ZP, c, g, 0, t * PI / 2); } } for (let i = 1; i < 12; i += lod ? 3 : 1) f.box(0.27, 0.008, 0.006, 0, i * TOP / 12 + lift(Math.floor(i / 3)) + 0.004, FOOT - i * run + 0.003, c, g); return; }
  const lamp = (x: number, y: number, z: number, s = 1) => { if (age === 3) { if (!lod) f.wall(0.005 * s, 0.007 * s, 0.03 * s, 4, x, y, z, 0x3a4248); f.add(new THREE.OctahedronGeometry(0.019 * s), x, y + 0.045 * s, z, 0xffe0a0, true); } else { if (!lod) f.cup(0.022 * s, 0.013 * s, 0.018 * s, 5, x, y, z, 0x5a3a22); f.cone(0.018 * s, 0.05 * s, lod ? 3 : 4, x, y + 0.014 * s, z, warm, true); } };
  for (let i = 1; i <= 12; i += lod ? 3 : 2) for (const s of [-1, 1]) lamp(s * 0.128, i * TOP / 12, FOOT - (i - 0.5) * run); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) for (const t of [-1, 1]) if (!lod || t > 0) lamp(s * (W[k] - 0.15), (k + 1) * TH, ZP + t * (D[k] - 0.045), 1.35);
}
/** La pierre du chef, son dossier et sa natte, face à l'escalier, posée en y. 30 triangles */
function seat(f: Lean, y: number, x = 0, z = front(3) - 0.2) { f.shell('b', 0.15, 0.05, 0.1, x, y, z, P0.basaltL); f.shell('b', 0.15, 0.17, 0.03, x, y, z - 0.055, P0.basalt); f.plate(0.13, 0.006, 0.09, x, y + 0.05, z, P1.mat); }
/** L'allée de pierres dressées, de l'escalier à la rue */
function avenue(f: Lean, seed: number, far = false) {
  if (far) { f.shell('bfrl', 0.34, 0.004, 0.72, 0, 0, 1.08, 0x8a857a); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.cone(0.045, 0.19, 3, s * 0.255, 0, 0.8 + k * 0.19, P0.basalt); return; }
  slabs(f, -0.17, 0.17, FOOT + 0.04, 1.44, 3, 7, 0.004, [0x8a857a, 0x9a9488, 0x7c776c], seed); for (const s of [-1, 1]) stoneRow(f, [s * 0.255, FOOT + 0.1], [s * 0.255, 1.4], 6, seed + s, 0.1, 0.19);
}
/**
 * Le banian, toujours le même : des troncs serrés, une voûte large et plate, des racines qui pendent jusqu'aux dalles. `s` : sa
 * taille (1 : 0,95 de haut, 1,3 de large). `hang` : longueur des racines qui pendent. 330 à 520 triangles, 60 de loin
 */
function banyan(f: Lean, x: number, y: number, z: number, s: number, seed: number, leaf: number, o: { far?: boolean; roots?: number; hang?: number } = {}) {
  const g = up(f.sub(x, z, 0, s), y / s), bark = 0x7a6650, C: [number, number, number, number][] = [[0, 0.86, 0, 0.27], [-0.34, 0.74, 0.1, 0.24], [0.35, 0.76, 0.06, 0.25], [0.06, 0.72, 0.32, 0.23], [-0.12, 0.76, -0.3, 0.24], [0.24, 0.73, -0.28, 0.22], [-0.42, 0.68, -0.16, 0.2], [0.44, 0.66, 0.24, 0.19], [-0.2, 0.68, 0.32, 0.2], [0.2, 0.9, -0.08, 0.2], [-0.2, 0.9, 0.0, 0.2]];
  if (o.far) { g.wall(0.07, 0.13, 0.6, 4, 0, 0, 0, bark); for (const k of [0, 1, 2]) g.add(new THREE.IcosahedronGeometry(C[k][3] * 1.5, 0).scale(1.15, 0.55, 1.25), C[k][0], C[k][1], C[k][2], k ? leaf : dark(leaf, 1.12)); return; }
  for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.3, r = 0.1 + (k % 2) * 0.03, c = C[[2, 3, 1, 4, 5][k]]; limb(g, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * 0.045, 0.34, Math.sin(a) * 0.045], 0.036, 0.04, k % 2 ? bark : dark(bark, 0.86), 5); limb(g, [Math.cos(a) * 0.04, 0.32, Math.sin(a) * 0.04], [c[0] * 0.8, c[1] - 0.05, c[2] * 0.8], 0.036, 0.016, k % 2 ? dark(bark, 0.92) : bark, 4); }
  limb(g, [0, 0.02, 0], [0, 0.8, 0], 0.07, 0.03, dark(bark, 0.8), 6);
  C.forEach(([a, b, c, r], k) => g.add(new THREE.IcosahedronGeometry(r, 0).scale(1.12, 0.56, 1.06), a, b, c, [leaf, dark(leaf, 0.86), dark(leaf, 1.16)][k % 3], false, 0, 0, k * 2.1 + seed));
  const n = o.roots ?? 12; for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + H(k, seed) * 0.5, r = 0.2 + H(k, seed + 1) * 0.26, u = Math.cos(a) * r, w = Math.sin(a) * r; limb(g, [u * 0.94, o.hang === undefined ? 0 : -o.hang * (0.4 + H(k, seed + 2) * 0.6), w * 0.94], [u, 0.64, w], 0.006 + (k % 3) * 0.004, 0.011, k % 2 ? 0x8f7a5e : bark, 3); }
}

// ---------- Le Temps des Chefferies : de main en main ----------

const SKIN = [0x9a6a44, 0x8a5a38, 0xa87850];
/** Un maillon de la chaîne, face à +z, les bras tendus vers ses deux voisins ; `load` dessine ce qu'il tient à bout de bras droit (x > 0). 70 triangles */
function link(q: Lean, y: number, k: number, wrap: number, load?: (h: Lean) => void) {
  const sk = SKIN[k % 3], girl = k % 4 === 2; q.shell('tb', 0.052, 0.036, 0.024, 0, y, 0, sk); q.shell('b', 0.058, 0.046, 0.038, 0, y + 0.034, 0, wrap); q.shell('b', 0.055, 0.066, 0.035, 0, y + 0.075, 0, girl ? dark(wrap, 1.18) : sk);
  q.shell('b', 0.033, 0.035, 0.033, 0, y + 0.142, 0, sk); q.shell('b', 0.037, 0.014, 0.037, 0, y + 0.174, -0.001, 0x1e1a1a); if (girl) q.shell('b', 0.037, 0.05, 0.012, 0, y + 0.13, -0.018, 0x1e1a1a); else q.shell('b', 0.016, 0.014, 0.016, 0, y + 0.187, -0.006, 0x1e1a1a);
  for (const s of [-1, 1]) q.tube([s * 0.031, y + 0.13, 0], [load ? 0.062 : s * 0.066, y + 0.1, load ? 0.028 + s * 0.012 : 0.026], 0.0105, sk, false, 4); if (load) load(up(q.sub(0.082, 0.03), y));
}
/** La grande pierre de corail qui passe : un bloc taillé, chacun le sien. 12 triangles */
const stoneLoad = (k: number) => (h: Lean) => h.shell('', 0.066 + H(k, 3) * 0.02, 0.05 + H(k, 4) * 0.016, 0.054, 0, 0.082, 0, CORAL[k % 4], false, (H(k, 5) - 0.5) * 0.3);
const LOADS: Record<number, (h: Lean) => void> = {
  // une poule, un cochon, une calebasse, un bébé, une sandale : la chaîne ne regarde plus ce qu'elle passe
  9: (h) => { h.shell('', 0.05, 0.04, 0.032, 0, 0.09, 0, 0xa8603a); h.shell('', 0.018, 0.026, 0.016, 0.026, 0.12, 0, 0xc87a48); h.shell('', 0.01, 0.01, 0.006, 0.026, 0.146, 0, 0xc8302a); facet(h, [[-0.02, 0.12, 0], [-0.05, 0.15, 0.01], [-0.045, 0.115, 0]], 0x5a3020, true); },
  17: (h) => { h.shell('', 0.085, 0.045, 0.046, 0, 0.085, 0, 0x4a3c36); h.shell('', 0.032, 0.034, 0.036, 0.054, 0.09, 0, 0x4a3c36); h.shell('', 0.01, 0.014, 0.018, 0.072, 0.096, 0, 0xc89a8a); for (const s of [-1, 1]) h.shell('', 0.012, 0.03, 0.012, s * 0.026, 0.062, 0.014, 0x3a2e2a); },
  26: (h) => { h.shell('', 0.034, 0.05, 0.03, 0, 0.09, 0, P0.tapa); h.shell('', 0.03, 0.03, 0.03, 0, 0.14, 0, 0xa87850); h.shell('', 0.032, 0.01, 0.032, 0, 0.166, 0, 0x1e1a1a); for (const s of [-1, 1]) h.tube([s * 0.014, 0.13, 0.01], [s * 0.034, 0.16, 0.02], 0.007, 0xa87850, false, 3); },
  35: (h) => gourd(h, 0, 0.08, 0, 1.3),
};

/**
 * Âge 1, de main en main. La légende dit que la plateforme fut bâtie en une nuit, sans un mot, par une chaîne d'hommes et de femmes
 * du rivage au sommet. On y est : il ne manque plus qu'un coin, en haut. La chaîne passe tout ce qu'on lui tend.
 */
function stoneChain(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), wraps = [[0xf0e6d0, 0xe0a93a, 0xa8402a], [0xe0a93a, 0xf0e6d0, 0x7a4a2a], [0xa8402a, 0xf0e6d0, 0xd8b88a]][v];
  soil(f, [[0, 1.02, 0.42], [-0.86, 1.08, 0.4], [0.8, 1.0, 0.34], [-1.16, 0.2, 0.2], [1.16, 0.0, 0.2]], P0.sand, 1300 + v);
  for (let k = 0; k < 3; k++) block(f, k, k * TH, { seed: 31 }); flight(f); corners(f); avenue(f, 1311);
  lights(f, 1);
  // le quatrième gradin : il lui manque son coin
  block(f, 3, 3 * TH, { seed: 31, x1: 0.09 }); block(f, 3, 3 * TH, { seed: 77, x0: 0.09, h: TH / 2, lip: false });
  const T = up(f, TOP), M = up(f, 3 * TH + TH / 2); seat(T, 0, -0.1);
  for (const [x, z, r] of [[0.2, front(3) - 0.42, 0.1], [0.28, front(3) - 0.5, -0.1], [0.17, front(3) - 0.52, 0.3]]) M.shell('b', 0.075, 0.06, 0.07, x, 0, z, CORAL[Math.round(x * 50) % 4], false, 0, r);
  // en haut : le chef attend sa place, l'ancienne la pousse de banian dans son panier, le maître des pierres pose la dernière
  chief(K, T, -0.1, front(3) - 0.19, 0.12, { sit: true, y: 0.056, L: [-0.034, 0.12, 0.04], R: [0.034, 0.12, 0.04] });
  { const g = elder(S, T, -0.27, front(3) - 0.14, 0.35, P0.tapaBrown, { bun: true, skirt: P0.tapa, L: [-0.02, 0.1, 0.055], R: [0.03, 0.1, 0.055] }); basket(g, 0.004, 0.078, 0.068, 0.034, 0x5a4028); limb(g, [0.004, 0.11, 0.068], [0.0, 0.2, 0.072], 0.006, 0.004, 0x7a6650, 4); for (let k = 0; k < 8; k++) { const a = k * 2.4, y = 0.16 + k * 0.009; facet(g, [[0, y, 0.07], [Math.cos(a) * 0.026 - Math.sin(a) * 0.013, y + 0.016, 0.07 + Math.sin(a) * 0.026 + Math.cos(a) * 0.013], [Math.cos(a) * 0.05, y + 0.012, 0.07 + Math.sin(a) * 0.05], [Math.cos(a) * 0.026 + Math.sin(a) * 0.013, y + 0.016, 0.07 + Math.sin(a) * 0.026 - Math.cos(a) * 0.013]], k % 2 ? 0x5fa03e : 0x7ab84e, true); } }
  { const g = folk(K, M, 0.17, front(3) - 0.29, 0.5, wraps[1], { L: [-0.03, 0.05, 0.06], R: [0.034, 0.12, 0.06], step: 0.03, work: { s: 1, amp: 0.7, freq: 2.2, tool: (h, q) => { h.tube([q[0], q[1] - 0.01, q[2]], [q[0], q[1] + 0.035, q[2] + 0.04], 0.005, P0.post, false, 4); h.shell('', 0.05, 0.026, 0.026, q[0], q[1] + 0.03, q[2] + 0.045, 0x5a4636); } } }); g.shell('b', 0.085, 0.07, 0.075, 0.01, 0, 0.1, 0xf0eadc); }
  folk(S, T, 0.045, front(3) - 0.4, 1.3, wraps[2], { L: [-0.05, 0.19, 0.03], R: [0.02, 0.15, 0.08] });
  // les hautes perches du sommet, leurs flammes de tapa : elles se voient de tout le village
  for (const s of [-1, 1]) carvedPost(T, s < 0 ? -0.31 : -0.31 + 0.36, 0, ZP - 0.24, 0.62, 0.02, { face: true }); { const pv: V3 = [-0.13, TOP + 0.6, ZP - 0.24], q = new Lean(K.sway(pv, [1, 0, 0], 0.07, 0.9)); q.tube([-0.24, 0, 0], [0.24, 0, 0], 0.008, P0.bamboo, false, 4); for (const [x, c, h] of [[-0.1, P0.tapa, 0.42], [0.01, wraps[1], 0.5], [0.11, P0.tapa, 0.4]] as [number, number, number][]) { facet(q, [[x - 0.048, -h, 0.02], [x + 0.048, -h, 0.02], [x + 0.048, 0, 0], [x - 0.048, 0, 0]], c, true); for (let k = 0; k < 4; k++) facet(q, [[x - 0.03, -h + 0.07 + k * 0.085, 0.022 - k * 0.003], [x + 0.03, -h + 0.07 + k * 0.085, 0.022 - k * 0.003], [x, -h + 0.12 + k * 0.085, 0.021 - k * 0.003]], c === P0.tapa ? P0.tapaBrown : P0.tapa); } }

  // la chaîne : du radeau de corail à gauche jusqu'au coin qui manque, en trois lacets sur les gradins
  const path: V3[] = [[-0.8, 0, 1.12], [-0.3, 0, 1.0], [0.3, 0, 1.0], [0.98, 0, 0.86], [1.04, 0, 0.6], [0.75, TH, front(1) + 0.075], [-0.74, TH, front(1) + 0.075], [-0.56, 2 * TH, front(2) + 0.07], [0.56, 2 * TH, front(2) + 0.07], [0.46, 3 * TH, front(3) + 0.065], [0.1, 3 * TH, front(3) + 0.065]];
  const legs: [V3, V3, number][] = [[path[0], path[1], 5], [path[1], path[2], 5], [path[2], path[3], 6], [path[4], path[5], 1], [path[5], path[6], 13], [path[7], path[8], 10], [path[9], path[10], 3]]; const L: V3[] = [];
  legs.forEach(([a, b, n], i) => { for (let k = 0; k < n; k++) { const t = n === 1 ? 0 : (k + (i === 1 || i === 2 ? 1 : 0)) / (n - (i === 1 || i === 2 ? 0 : 1)); L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * (n === 1 ? 0 : t), a[2] + (b[2] - a[2]) * t]); } });
  L.forEach(([x, y0, z], i) => {
    const onStep = Math.abs(x) < 0.15 && y0 > 0, y = onStep ? y0 + 0.03 : y0, load = LOADS[i] ?? (i % 2 ? stoneLoad(i) : undefined), draw = (q: Parts) => link(new Lean(q, x, z, 0, 1, y), 0, i, wraps[i % 3], load);
    if (K.fan) K.fan(draw, [x, y, z], [0, 1, 0], 0.42, 1.5, i % 2 ? PI : 0); else draw(p);
  });
  // au départ : la pirogue tirée au sec, pleine de blocs ; la plus petite, sur la pointe des pieds, tend son caillou
  { vaa(f, -1.0, 0.015, 1.12, 0.56, { ry: 0.7, c: P0.postD, paddle: false }); const g = f.sub(-1.0, 1.12, 0.7); for (const [a, y, c] of [[-0.16, 0.05, 0], [-0.04, 0.05, 1], [0.09, 0.05, 2], [-0.09, 0.1, 3], [0.03, 0.1, 1]]) g.shell('b', 0.1, 0.055, 0.075, a, y, 0, CORAL[c], false, 0, a * 2); }
  { const g = kid(S, f, -0.88, 1.36, 0.9, P1.ochre, { y: 0.02, long: true, L: [-0.012, 0.2, 0.06], R: [0.012, 0.2, 0.06] }); g.add(new THREE.OctahedronGeometry(0.013), 0, 0.217, 0.064, 0xfaf6ec); }
  folk(K, f, -0.72, 1.36, -1.3, P0.tapaBrown, { L: [-0.03, 0.07, 0.085], R: [0.03, 0.07, 0.085], look: { amp: 0.25, freq: 0.8 } });
  // le dormeur : les pierres passent au-dessus de lui ; le tambour donne la mesure, le chien compte
  { const g = f.sub(0.5, 1.2, 1.45); g.shell('b', 0.06, 0.034, 0.1, 0, 0.004, 0, SKIN[0]); g.shell('b', 0.064, 0.038, 0.05, 0, 0.004, -0.07, wraps[0]); for (const s of [-1, 1]) g.shell('b', 0.02, 0.02, 0.09, s * 0.018, 0, -0.13, SKIN[0]); g.shell('b', 0.034, 0.034, 0.034, 0, 0.012, 0.07, SKIN[0]); g.shell('b', 0.038, 0.036, 0.014, 0, 0.012, 0.09, 0x1e1a1a); g.shell('b', 0.09, 0.026, 0.04, 0, 0, 0.09, 0xdcd4c0); }
  { const g = f.sub(-0.5, 0.76, 0.3); g.cyl(0.056, 0.046, 0.12, 8, 0, 0, 0, P1.carved); g.wall(0.058, 0.058, 0.018, 8, 0, 0.1, 0, P0.sennit); g.add(new THREE.CircleGeometry(0.054, 8).rotateX(-PI / 2), 0, 0.1215, 0, P0.tapa); folk(K, g, 0, -0.09, 0, wraps[1], { L: [-0.03, 0.14, 0.06], R: [0.03, 0.15, 0.07], work: { s: 1, amp: 0.5, freq: 3 } }); }
  sitDog(f, 0.74, 1.24, -2.6); basket(f, 0.92, 0.0, 1.14, 0.045, 0xe0b04a); gourd(f, 1.02, 0, 1.08, 1.3); gourd(f, 1.08, 0, 1.15, 1); chips(f, 0.3, 0.8, 0.3, 14, P1.coral, 1330, 0.02); chips(f, -1.0, 0.9, 0.25, 12, P1.coral, 1331, 0.02);
  // derrière : le levier et ses rondins, deux qui poussent le dernier gros bloc
  { const g = f.sub(-0.25, -1.2, 0.2); for (let k = 0; k < 4; k++) log(g, [-0.18 + k * 0.12, 0.02, -0.1], [-0.18 + k * 0.12, 0.02, 0.1], 0.018); g.shell('', 0.26, 0.15, 0.15, -0.02, 0.04, 0, P1.coralD); for (const s of [-1, 1]) folk(K, g, 0.22, s * 0.045, -PI / 2, wraps[s < 0 ? 0 : 2], { step: 0.045, L: [-0.03, 0.12, 0.07], R: [0.03, 0.12, 0.07] }); }
  for (const s of [-1, 1]) { torch(f, s * 0.42, 0, 0.62, 0.34); torch(f, s * 0.76, TH, front(0) - 0.05, 0.24); } torch(T, -0.31, 0, front(3) - 0.05, 0.22); for (const [x, z] of [[-1.18, 0.62], [1.24, 0.86]]) torch(f, x, 0, z, 0.32);
  cocotier(f, -1.1, -0.98, 1.0, 1341, { lean: 0.08, ry: 2.2, crown: 0.28 }); cocotier(f, 1.13, -1.0, 0.86, 1342, { lean: 0.06, ry: 0.9, crown: 0.26 }); cocotier(f, 1.22, 0.22, 0.62, 1343, { lean: 0.03, ry: 1.2, crown: 0.22 }); for (const [x, z, s] of [[-1.1, -0.1, 0.12], [1.12, -0.5, 0.11], [-1.3, 0.5, 0.1], [0.62, -1.2, 0.12], [1.3, 1.2, 0.09]]) fern(f, x, z, s, Math.round(x * 30)); tern(f, -0.31, TOP + 0.69, ZP - 0.24, 0.5); tern(f, 0.36, TOP + 0.6, 0.1, 2.4, true, 1.3); tern(f, 0.52, TOP + 0.72, -0.1, 2.1, true, 1.1);
  tapaBand(T, -0.1, 0.13, front(3) - 0.238, 0.13, 0.026); for (const [x, z] of [[0.35, front(3) - 0.01], [0.35, ZP - D[3] + 0.02]]) up(f, 3 * TH).wall(0.006, 0.006, 0.24, 4, x, 0, z, P0.bamboo); rope(T, [0.35, 0.0, front(3) - 0.01], [0.35, 0.0, ZP - D[3] + 0.02], 0, 0.004, 0xc8302a); rope(T, [0.35, 0.0, front(3) - 0.01], [0.09, 0.0, front(3) - 0.01], 0, 0.004, 0xc8302a);

  if (!K.far) return;
  const q = new Lean(K.far()); for (let k = 0; k < 3; k++) block(q, k, k * TH, { lod: true }); block(q, 3, 3 * TH, { lod: true, x1: 0.09 }); block(q, 3, 3 * TH, { lod: true, x0: 0.09, h: TH / 2 }); flight(q, 0, 12, 0, true); corners(q, 0, 2, undefined, true); avenue(q, 0, true); lights(q, 1, undefined, true);
  L.forEach(([x, y, z], i) => { if (i % 2 === 0) { q.shell('bd', 0.06, 0.15, 0.04, x, y, z, i % 4 ? SKIN[0] : wraps[(i / 2) % 3]); q.plate(0.07, 0.06, 0.05, x + 0.07, y + 0.08, z + 0.02, P1.coral); } });
  for (const x of [-0.31, 0.05]) q.wall(0.02, 0.022, 0.68, 4, x, TOP, ZP - 0.24, P1.carved); dot(q, -0.1, TOP + 0.05, front(3) - 0.19, P1.nightBlue, 0.09, 0xf2eee4); q.shell('b', 0.5, 0.06, 0.1, -1.1, 0.02, 1.12, P0.postD, false, 0, 0.7); q.shell('b', 0.26, 0.1, 0.08, -1.1, 0.06, 1.12, P1.coral, false, 0, 0.7);
  cocotier(q, -1.1, -0.98, 1.0, 1341, { far: true, lean: 0.08, ry: 2.2, crown: 0.2 }); cocotier(q, 1.13, -1.0, 0.86, 1342, { far: true, lean: 0.06, ry: 0.9, crown: 0.2 }); cocotier(q, 1.22, 0.22, 0.62, 1343, { far: true, lean: 0.03, ry: 1.2, crown: 0.2 }); for (const s of [-1, 1]) q.cone(0.03, 0.07, 4, s * 0.42, 0.33, 0.62, 0xffb15c, true);
}

// ---------- L'Âge des Grands Voyages : à la bonne hauteur ----------

/** Les teintures du temps des voyages : le curcuma, le tapa blanchi, la terre rouge, le tapa brun, l'ocre */
const DYE = [0xe0a93a, 0xf0e6d0, 0xa8402a, 0x7a4a2a, 0xc8793a];
/** Une paire d'échasses des Marquises, plantées de part et d'autre de l'origine, l'étrier sculpté à la hauteur `h`. 100 triangles */
function stilts(g: Lean, h: number, w = 0.036, red = P2.lashRed) {
  for (const s of [-1, 1]) { g.wall(0.0095, 0.0125, h + 0.17, 5, s * w, 0, 0.012, P0.bamboo); for (let k = 0; k < 4; k++) g.wall(0.0135, 0.0145, 0.036, 5, s * w, h * (0.12 + k * 0.21), 0.012, k % 2 ? red : P2.lashBlack); g.shell('t', 0.03, 0.05, 0.05, s * (w - 0.014), h - 0.052, 0.008, P1.carved); g.shell('btd', 0.034, 0.016, 0.056, s * (w - 0.014), h - 0.034, 0.008, red); }
}
interface WalkO extends FolkO { small?: number; wide?: number; extra?: (g: Lean, h: number) => void; phase?: number; old?: boolean; bun?: boolean }
/** Quelqu'un sur ses échasses, qui balance un peu pour tenir debout (le tout tourne autour de ses pieds). 210 triangles */
function walker(K: ModelKit, f: Lean, x: number, z: number, ry: number, h: number, c: number, o: WalkO = {}) {
  const S = still(K), draw = (q: Parts) => { const g = new Lean(q, x, z, ry), k = o.small ?? 1, L: V3 = o.L ?? [-0.037, h / k + 0.125, 0.014], R: V3 = o.R ?? [0.037, h / k + 0.125, 0.014]; stilts(g, h, o.wide); const w = o.old ? elder(S, g, 0, 0, 0, c, { ...o, y: h, L, R }) : folk(S, g.sub(0, 0, 0, k), 0, 0, 0, c, { ...o, y: h / k, L, R }); o.extra?.(w, h / k); };
  if (K.fan) K.fan(draw, [f.X(x, z), 0, f.Z(x, z)], [Math.cos(ry + 0.6), 0, -Math.sin(ry + 0.6)], 0.028, 0.75 + (Math.abs(x) % 0.3), o.phase ?? x * 5 + z * 3); else draw(f.p);
}

/**
 * Âge 2, à la bonne hauteur. On parle à un chef les yeux dans les yeux. Il est assis tout en haut : les visiteurs sont donc venus sur
 * des échasses. L'escalier est vide, il y a même une flèche. Seule la grand-mère l'a pris, elle est déjà assise à côté de lui.
 */
function eyeToEye(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = up(f, TOP), red = [P2.lashRed, 0xa8442a, 0x7a3a2a][v], leaf = [0x4f7f3c, 0x5a8a3a, 0x3f7448][v], H0 = 0.64;
  soil(f, [[0, 1.06, 0.4], [-0.8, 1.06, 0.36], [0.84, 1.0, 0.36], [-1.16, 0.1, 0.24], [1.16, 0.1, 0.24]], P2.earth, 1400 + v);
  for (let k = 0; k < 4; k++) block(f, k, k * TH, { seed: 31 }); flight(f); corners(f); avenue(f, 1311); lights(f, 2); banyan(T, 0.08, 0, ZP - 0.14, 0.66, 5, leaf, { roots: 9 });
  // le pā s'y est installé : les panneaux sculptés rouges, les deux grands poteaux et leurs planches de rive, les couleurs
  for (let k = 0; k < 10; k++) { const x = -0.6 + k * (1.2 / 9), y = TH + 0.012, z = front(1) + 0.014; if (Math.abs(x) < 0.17) continue; f.plate(0.086, 0.138, 0.012, x, y, z, red); for (let j = 0; j < 3; j++) { const w = y + 0.014 + j * 0.04, e = z + 0.0075, c = j % 2 ? P2.lashBlack : P0.tapa; facet(f, [[x - 0.034, w, e], [x, w + 0.026, e], [x, w + 0.038, e], [x - 0.034, w + 0.012, e]], c); facet(f, [[x, w + 0.026, e], [x + 0.034, w, e], [x + 0.034, w + 0.012, e], [x, w + 0.038, e]], c); } }
  for (const s of [-1, 1]) { carvedPost(T, s * 0.31, 0, front(3) - 0.05, 0.3, 0.02, { face: true, c: red }); torch(f, s * 0.42, 0, 0.62, 0.5); torch(f, s * 0.6, 2 * TH, front(1) - 0.05, 0.24); torch(f, s * 1.02, 0, 0.28, 0.5); torch(f, s * 1.02, 0, -0.9, 0.5); }
  // en haut : le chef sur sa pierre, la grand-mère à côté de lui, ses fruits entre eux deux ; elle est venue par l'escalier
  seat(T, 0, -0.1); chief(K, T, -0.1, front(3) - 0.19, 0.1, { sit: true, y: 0.056, L: [-0.034, 0.1, 0.05], R: [0.05, 0.13, 0.05], look: { amp: 0.5, freq: 0.5 } });
  T.shell('b', 0.1, 0.045, 0.08, 0.1, 0, front(3) - 0.16, P1.carved); elder(K, T, 0.1, front(3) - 0.17, -0.25, P0.tapaBrown, { bun: true, sit: true, y: 0.045, skirt: P0.tapa, L: [-0.045, 0.1, 0.05], R: [0.03, 0.08, 0.05] }); basket(T, 0.01, 0, front(3) - 0.09, 0.032, 0xe0b04a); T.tube([0.17, 0.0, front(3) - 0.12], [0.16, 0.17, front(3) - 0.16], 0.005, P0.post, false, 4);

  // ceux qui sont venus sur leurs échasses, à la hauteur de ses yeux
  const toChief = (x: number, z: number) => Math.atan2(-0.1 - x, front(3) - 0.19 - z), W0 = (x: number, z: number, i: number, o: WalkO = {}, h = H0) => walker(K, f, x, z, toChief(x, z), h, DYE[(i + v) % 5], o);
  // l'envoyé et son fruit à pain sur un plat ; celui qui commence un long discours ; la marchande et son balancier
  W0(-0.44, 0.86, 1, { R: [0.03, H0 + 0.13, 0.09], extra: (g, h) => { g.cyl(0.05, 0.036, 0.012, 7, 0.03, h + 0.135, 0.105, P1.carved); g.add(new THREE.IcosahedronGeometry(0.03, 0), 0.03, h + 0.17, 0.105, 0x8aa83e); } });
  W0(0.44, 0.84, 4, { old: true, R: [0.075, H0 + 0.2, 0.05] }, H0 + 0.02);
  W0(-1.05, 0.55, 2, { long: true, extra: (g, h) => { g.tube([-0.2, h + 0.145, -0.012], [0.2, h + 0.145, -0.012], 0.006, P0.bamboo, false, 4); for (const s of [-1, 1]) { for (const d of [-1, 1]) g.tube([s * 0.19, h + 0.145, -0.012], [s * 0.19 + d * 0.03, h + 0.01, -0.012], 0.002, P0.sennit, false, 3); basket(g, s * 0.19, h - 0.036, -0.012, 0.045, s < 0 ? 0xe0b04a : 0xb84a34); } } });
  // la mère et le petit sur le dos ; le porteur d'eau, la calebasse sur la tête ; la flûte et le tambour
  W0(1.17, 0.5, 0, { long: true, extra: (g, h) => { g.shell('b', 0.05, 0.06, 0.03, 0, h + 0.07, -0.034, P1.mat); g.shell('b', 0.03, 0.028, 0.028, 0.004, h + 0.13, -0.034, SKIN[2]); g.shell('b', 0.032, 0.01, 0.031, 0.004, h + 0.155, -0.035, 0x1e1a1a); } });
  W0(1.3, 0.04, 3, { L: [-0.03, H0 + 0.2, 0.004], extra: (g, h) => gourd(g, 0, h + 0.18, 0, 1.7) }); W0(-1.18, -0.08, 1, { R: [0.03, H0 + 0.1, 0.07], L: [-0.03, H0 + 0.1, 0.07], extra: (g, h) => { g.cyl(0.038, 0.032, 0.06, 7, 0, h + 0.04, 0.07, P1.carved); g.plate(0.05, 0.002, 0.05, 0, h + 0.1, 0.07, P0.tapa); } }); W0(1.28, -0.5, 2, {});
  W0(-0.55, -1.16, 3, {}, H0 + 0.03); W0(0.62, -1.14, 1, { long: true });
  // le petit a pris les plus grandes : il regarde le chef d'en haut, son père a honte
  walker(K, f, -0.66, 1.06, toChief(-0.66, 1.06), 1.12, P1.ochre, { small: 0.74, wide: 0.028, R: [0.07, 1.12 / 0.74 + 0.21, 0.02] }); W0(-0.86, 0.96, 0, { R: [0.07, H0 + 0.24, 0.02], L: [-0.037, H0 + 0.125, 0.014], old: true });
  // l'apprenti, très fier de ses dix centimètres ; le chien a les siennes, une par patte
  { const g = kid(S, f, 0.42, 1.32, 0.3, P1.mat, { y: 0.09, L: [-0.06, 0.32, 0.01], R: [0.06, 0.32, 0.01] }); for (const s of [-1, 1]) g.shell('b', 0.026, 0.09, 0.03, s * 0.016, 0, 0, red); }
  { const h = 0.3, draw = (q: Parts) => { const g = new Lean(q, 0.66, 1.16, -0.5), c = 0xc89a62; for (const a of [-1, 1]) for (const s of [-1, 1]) { g.tube([a * 0.05, 0, s * 0.026], [a * 0.032, h, s * 0.016], 0.0068, P0.bamboo, false, 4); for (const t of [0.25, 0.6]) g.tube([a * (0.05 - 0.018 * t), h * t, s * (0.026 - 0.01 * t)], [a * (0.05 - 0.018 * (t + 0.09)), h * (t + 0.09), s * (0.026 - 0.01 * (t + 0.09))], 0.0095, t > 0.5 ? red : P2.lashBlack, false, 4); g.shell('tb', 0.012, 0.035, 0.012, a * 0.03, h, s * 0.014, c); } g.shell('', 0.09, 0.036, 0.04, 0, h + 0.03, 0, c); g.shell('', 0.036, 0.036, 0.034, 0.055, h + 0.056, 0, c); g.shell('', 0.022, 0.016, 0.018, 0.08, h + 0.058, 0, dark(c, 0.7)); for (const s of [-1, 1]) g.shell('b', 0.01, 0.018, 0.008, 0.05, h + 0.09, s * 0.012, dark(c, 0.7)); g.tube([-0.045, h + 0.06, 0], [-0.075, h + 0.1, 0], 0.005, dark(c, 0.8), false, 3); };
    if (K.fan) K.fan(draw, [0.66, 0, 1.16], [1, 0, 0.4], 0.05, 1.6, 1); else draw(p); }
  // celui qui s'est rattrapé au banian : ses échasses sont restées debout sans lui
  { const x = 0.47, z = 0.0, y = 1.0; folk(S, up(f, y - 0.2), x, z, 0.5, cloth(2, 1), { L: [-0.024, 0.24, 0.0], R: [0.024, 0.24, 0.0], step: 0.03 }); limb(f, [0.2, 1.06, -0.26], [0.56, 1.05, 0.07], 0.02, 0.012, 0x7a6650, 5); const g = f.sub(1.02, 0.42, -0.6); g.tube([0.05, 0, 0.0], [-0.12, 0.76, -0.02], 0.0105, P0.bamboo, false, 5); g.tube([0.1, 0, 0.07], [-0.02, 0.8, 0.0], 0.0105, P0.bamboo, false, 5); for (const [t, c] of [[0.2, red], [0.45, P2.lashBlack], [0.65, red]] as [number, number][]) { g.tube([0.05 - 0.17 * t, 0.76 * t, -0.02 * t], [0.05 - 0.17 * (t + 0.05), 0.76 * (t + 0.05), -0.02 * (t + 0.05)], 0.0145, c, false, 5); g.tube([0.1 - 0.12 * t, 0.8 * t, 0.07 - 0.07 * t], [0.1 - 0.12 * (t + 0.05), 0.8 * (t + 0.05), 0.07 - 0.07 * (t + 0.05)], 0.0145, c, false, 5); } }
  // la flèche au pied des marches, et le garde qui la montre : personne ne regarde si bas
  { const g = f.sub(0.24, 0.98, -0.25); g.wall(0.009, 0.011, 0.26, 5, 0, 0, 0, P1.carved); g.box(0.19, 0.1, 0.014, 0, 0.2, 0, 0xd8b88a); g.plate(0.1, 0.026, 0.004, 0.022, 0.237, 0.009, red); facet(g, [[-0.075, 0.25, 0.0115], [-0.022, 0.212, 0.0115], [-0.022, 0.288, 0.0115]], red); }
  { const g = folk(K, f, 0.08, 1.1, 0.35, red, { L: [-0.05, 0.05, 0.02], R: [0.075, 0.15, -0.02], look: { amp: 0.6, freq: 0.7 } }); g.tube([-0.05, 0.0, 0.02], [-0.05, 0.34, 0.02], 0.005, P0.postD, false, 4); }
  // en bas, ce qu'on a laissé : les sandales, un tas d'échasses pour ceux qui arrivent, la tisseuse que tout ça amuse
  { const g = f.sub(1.08, 0.98, 0.7); for (let k = 0; k < 6; k++) { const a = -0.05 + (k % 3) * 0.05, y = 0.014 + Math.floor(k / 3) * 0.024; g.tube([-0.3, y, a], [0.3, y, a + (k % 2) * 0.03], 0.0115, P0.bamboo, false, 5); g.tube([-0.12, y, a], [-0.05, y, a + 0.005], 0.0155, k % 2 ? red : P2.lashBlack, false, 5); } }
  { const g = f.sub(-1.28, 0.7, 1.2); elder(K, g, 0, 0, 0, P0.tapa, { bun: true, sit: true, y: 0.02, skirt: red, L: [-0.03, 0.06, 0.07], R: [0.03, 0.06, 0.07], look: { amp: 0.4, freq: 0.4 } }); g.plate(0.16, 0.006, 0.12, 0, 0.012, 0.11, P1.mat); }
  // derrière : la fabrique d'échasses, le sculpteur d'étriers, une paire à l'essai contre le mur ; la poule cherche le bout de l'une d'elles
  { const g = f.sub(-0.1, -1.18, PI); g.plate(0.34, 0.006, 0.2, 0, 0, 0.0, P1.mat); folk(K, g, 0, -0.04, 0, DYE[(4 + v) % 5], { sit: true, y: 0.02, L: [-0.03, 0.07, 0.07], R: [0.03, 0.1, 0.07], work: { s: 1, amp: 0.5, freq: 2.4, tool: (h, q) => { h.tube([q[0], q[1], q[2]], [q[0], q[1] + 0.04, q[2] + 0.02], 0.005, P0.post, false, 4); h.shell('', 0.012, 0.012, 0.04, q[0], q[1] + 0.036, q[2] + 0.03, P0.basalt); } } }); g.shell('b', 0.04, 0.05, 0.04, 0, 0.02, 0.07, P1.carved); for (let k = 0; k < 4; k++) g.shell('b', 0.034, 0.05, 0.045, 0.11 + (k % 2) * 0.04, 0.006, -0.04 + Math.floor(k / 2) * 0.06, k % 2 ? red : P1.carved, false, 0, k); chips(g, 0, 0.1, 0.16, 12, 0xd8b070, 1450); }
  for (const x of [-0.42, -0.35]) { f.tube([x, 0, -1.12], [x + 0.02, 0.66, ZP - D[0] - 0.02], 0.0105, P0.bamboo, false, 5); f.tube([x + 0.005, 0.2, -1.074], [x + 0.008, 0.26, -1.06], 0.0145, red, false, 5); } hen(f, 0.2, -1.3, 0.6);
  colors(f, -1.26, -1.02, 1.05, 2); cocotier(f, 1.13, -1.0, 0.9, 1441, { lean: 0.07, ry: 0.9, crown: 0.27 }); cocotier(f, -1.19, -0.56, 0.74, 1443, { lean: 0.03, ry: 2.2, crown: 0.25 }); for (const [x, z, s] of [[-1.1, -0.6, 0.12], [1.3, 0.62, 0.1], [0.1, -1.2, 0.12], [1.3, 1.3, 0.09]]) fern(f, x, z, s, Math.round(x * 30)); pig(f, -0.28, 0, 1.36, 0.4);

  if (!K.far) return;
  const q = new Lean(K.far()); for (let k = 0; k < 4; k++) block(q, k, k * TH, { lod: true }); flight(q, 0, 12, 0, true); corners(q, 0, 2, undefined, true); avenue(q, 0, true); lights(q, 2, undefined, true); banyan(q, 0.08, TOP, ZP - 0.14, 0.66, 5, leaf, { far: true }); for (const s of [-1, 1]) q.shell('btrl', 0.44, 0.13, 0.01, s * 0.4, TH + 0.014, front(1) + 0.012, red);
  for (const [x, z, h, i] of [[-0.44, 0.86, H0, 1], [0.44, 0.84, H0, 4], [-1.05, 0.55, H0, 2], [1.17, 0.5, H0, 0], [1.3, 0.04, H0, 3], [-1.18, -0.08, H0, 1], [1.28, -0.5, H0, 2], [-0.55, -1.16, H0, 3], [0.62, -1.14, H0, 1], [-0.66, 1.06, 1.1, 1], [-0.86, 0.96, H0, 0]]) { const c = DYE[(i + v) % 5]; for (const s of [-1, 1]) q.wall(0.012, 0.014, h, 3, x + s * 0.036, 0, z, s < 0 ? red : P0.bamboo); dot(q, x, h, z, c, 0.13); }
  dot(q, -0.1, TOP + 0.05, front(3) - 0.19, P1.nightBlue, 0.09, 0xf2eee4); dot(q, 0.1, TOP + 0.04, front(3) - 0.17, P0.tapaBrown, 0.09, 0xf2eee4); q.box(0.19, 0.1, 0.014, 0.24, 0.2, 0.98, 0xd8b88a); for (const s of [-1, 1]) q.cone(0.03, 0.07, 4, s * 0.42, 0.33, 0.62, 0xffb15c, true);
  colors(q, -1.26, -1.02, 1.05, 2); cocotier(q, 1.13, -1.0, 0.9, 1441, { far: true, lean: 0.06, ry: 0.9, crown: 0.2 }); cocotier(q, -1.19, -0.56, 0.74, 1443, { far: true, lean: 0.04, ry: 3.0, crown: 0.2 });
}

// ---------- L'Âge de la Vapeur : la machine à monter l'escalier ----------

const IRON = 0x3a4248, GREEN = 0x3f6a52, CZ0 = 0.24, CZ1 = 1.1, CR = 0.3, CY0 = 1.08, CY1 = 0.44;
/** Le câble de la machine : `t` de 0 à 1 monte à gauche, de 1 à 2 redescend à droite */
const cable = (t: number): V3 => { const k = t <= 1 ? 1 - t : t - 1; return [t <= 1 ? -CR : CR, CY0 + (CY1 - CY0) * k, CZ0 + (CZ1 - CZ0) * k]; };
/** Un fauteuil de rotin à grand dossier rond, pendu au câble ; `who` y assoit quelqu'un (siège à y = 0,055). 52 triangles */
function armchair(K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number, i: number, who: (g: Lean) => void) {
  const draw = (q: Parts) => { const g = new Lean(q, x, z, ry, 1, y - 0.34), B: V3[] = []; for (let k = 0; k <= 6; k++) { const a = (k / 6) * PI; B.push([Math.cos(a) * 0.07, 0.12 + Math.sin(a) * 0.1, -0.042]); } g.tube([0, 0.22, -0.05], [0, 0.34, 0], 0.005, IRON, false, 4); g.cup(0.045, 0.034, 0.02, 7, 0, 0.034, 0, c); facet(g, [[-0.04, 0.045, -0.034], [0.04, 0.045, -0.034], ...B], c, true); facet(g, [[-0.022, 0.06, -0.03], [0.022, 0.06, -0.03], [0.04, 0.13, -0.034], [0, 0.195, -0.038], [-0.04, 0.13, -0.034]], dark(c, 0.72)); g.box(0.07, 0.006, 0.03, 0, 0.012, 0.045, c); for (const s of [-1, 1]) g.tube([s * 0.042, 0.05, 0.01], [s * 0.034, 0.014, 0.045], 0.004, c, false, 3); who(g); };
  if (K.fan) K.fan(draw, [x, y, z], [1, 0, 0], 0.07, 0.8, i * 1.7); else draw(f.p);
}
/** Une roue de fonte à plat, ses rayons. 100 triangles */
function wheel(f: Lean, y: number, z: number, r: number) { f.add(new THREE.TorusGeometry(r, 0.014, 4, 14).rotateX(PI / 2), 0, y, z, GREEN); f.cyl(0.035, 0.035, 0.04, 6, 0, y - 0.02, z, IRON); for (let k = 0; k < 3; k++) { const a = (k / 3) * PI; f.tube([Math.cos(a) * r, y, z + Math.sin(a) * r], [-Math.cos(a) * r, y, z - Math.sin(a) * r], 0.008, IRON, false, 4); } }

/**
 * Âge 3, la machine à monter l'escalier. Douze marches, c'est beaucoup pour des anciens : l'ingénieur a bâti une machine à balancier
 * trois fois plus haute que l'escalier. Les fauteuils montent d'un côté, passent en haut et redescendent de l'autre. Les anciens
 * trouvent ça si agréable qu'aucun ne descend. Le chef attend son conseil tout seul, en haut, devant des sièges vides.
 */
function stairMachine(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = up(f, TOP), paint = [GREEN, 0x9a4a32, 0x3e5f86][v], leaf = [0x4f7f3c, 0x5a8a3a, 0x3f7448][v], cane = 0xd0a868;
  soil(f, [[-0.1, 1.08, 0.46], [-0.95, 1.02, 0.42], [0.74, 1.06, 0.36], [-1.16, 0.1, 0.22]], P1.coralD, 1500 + v);
  for (let k = 0; k < 4; k++) block(f, k, k * TH, { seed: 31 }); flight(f); corners(f); avenue(f, 1311); lights(f, 3); banyan(T, 0.04, 0, ZP - 0.18, 0.82, 5, leaf, { roots: 10 });
  // le chef, son livre d'or ouvert, et les sièges de son conseil : tous vides
  seat(T, 0, 0, front(3) - 0.22); chief(K, T, 0, front(3) - 0.21, 0, { sit: true, y: 0.056, L: [-0.012, 0.13, 0.042], R: [0.034, 0.08, 0.05], look: { amp: 0.7, freq: 0.45 } }); for (const [x, z, r] of [[-0.24, 0.0, 0.6], [-0.27, -0.13, 1.0], [0.24, 0.0, -0.6], [0.27, -0.13, -1.0]]) { const g = T.sub(x, z - 0.01, r); g.box(0.075, 0.03, 0.06, 0, 0, 0, P1.carved); g.plate(0.066, 0.006, 0.052, 0, 0.03, 0, 0xb8463a); }

  // les deux roues, leurs mâts, le câble
  f.wall(0.022, 0.03, CY1 + 0.03, 6, 0, 0, CZ1, IRON); f.wall(0.02, 0.026, CY0 - 0.46, 6, 0, 0.5, CZ0, IRON); wheel(f, CY1, CZ1, CR); wheel(f, CY0, CZ0, CR);
  for (const s of [-1, 1]) f.tube([s * CR, CY0 + 0.012, CZ0], [s * CR, CY1 + 0.012, CZ1], 0.0065, 0x26282c, false, 4);
  for (let i = 0; i < 14; i++) { const [x, y, z] = cable(0.07 + i * 0.143); f.add(new THREE.OctahedronGeometry(0.022).scale(1, 1.2, 1), x, y - 0.03, z, i % 2 ? 0xffb060 : 0xffe0a0, true); }
  // ils ne descendent plus : l'une tricote, l'un dort, l'une s'évente, l'un lit le journal, le cochon a pris un billet
  const E = (c: number, o: Parameters<typeof elder>[6], ex?: (g: Lean) => void) => (g: Lean) => { const e = elder(S, g, 0, 0.002, 0, c, { sit: true, y: 0.055, ...o }); ex?.(e); };
  const WHO: ((g: Lean) => void)[] = [
    E(0xf1ede4, { bun: true, skirt: 0x3e5f86, L: [-0.026, 0.12, 0.05], R: [0.026, 0.12, 0.05] }, (g) => { for (const s of [-1, 1]) g.tube([s * 0.03, 0.12, 0.05], [-s * 0.02, 0.15, 0.062], 0.0025, 0xe8e4dc, false, 3); facet(g, [[-0.028, 0.03, 0.062], [0.028, 0.03, 0.062], [0.024, 0.125, 0.058], [-0.024, 0.125, 0.058]], 0xd8584a, true); }),
    E(0xd8786c, { L: [-0.04, 0.09, 0.03], R: [0.04, 0.09, 0.03] }, (g) => g.shell('b', 0.05, 0.012, 0.05, 0, 0.17, 0.006, 0xe8dcc0)),
    E(0xe0b04a, { bun: true, skirt: 0xf1ede4, L: [-0.03, 0.08, 0.05], R: [0.045, 0.15, 0.05] }, (g) => facet(g, [[0.045, 0.14, 0.055], [0.085, 0.19, 0.06], [0.045, 0.215, 0.06], [0.008, 0.19, 0.06]], 0xcdb27a, true)),
    (g) => { pig(g, 0, 0.05, 0, -PI / 2, 0x4a3c36, 0.8); g.shell('b', 0.03, 0.012, 0.03, 0, 0.125, 0.035, 0xb8463a); },
    E(0x4f7a5a, { L: [-0.045, 0.13, 0.06], R: [0.045, 0.13, 0.06] }, (g) => { for (const s of [-1, 1]) facet(g, [[0, 0.09, 0.075], [s * 0.055, 0.09, 0.06], [s * 0.055, 0.165, 0.055], [0, 0.165, 0.07]], 0xf4f0e4, true); }),
    E(0xf1ede4, { bun: true, skirt: 0xb8463a, L: [-0.05, 0.2, 0.0], R: [0.05, 0.2, 0.0] }),
    E(0x3e5f86, { L: [-0.03, 0.09, 0.05], R: [0.04, 0.12, 0.04] }, (g) => { g.tube([0.04, 0.12, 0.04], [0.02, 0.33, 0.0], 0.003, 0x5a4636, false, 3); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2, b = ((k + 1) / 6) * PI * 2; facet(g, [[0.02 + Math.cos(b) * 0.085, 0.29, Math.sin(b) * 0.085], [0.02 + Math.cos(a) * 0.085, 0.29, Math.sin(a) * 0.085], [0.02, 0.335, 0]], k % 2 ? 0xf1ede4 : 0xd8584a, true); } }),
    E(0xe0b04a, { L: [-0.02, 0.1, 0.05], R: [0.02, 0.1, 0.05] }, (g) => { g.shell('b', 0.036, 0.05, 0.028, 0, 0.09, 0.034, 0xd8786c); g.shell('b', 0.026, 0.026, 0.026, 0, 0.14, 0.034, SKIN[2]); g.shell('b', 0.029, 0.01, 0.029, 0, 0.162, 0.033, 0x1e1a1a); }),
  ];
  [0.14, 0.42, 0.7, 0.97, 1.08, 1.36, 1.64, 1.9].forEach((t, i) => { const [x, y, z] = cable(t); armchair(K, f, x, y, z, x < 0 ? -0.35 : 0.25, i % 3 === 1 ? dark(cane, 0.85) : cane, i, WHO[i]); });
  { const y = CY1; armchair(K, f, 0.12, y, CZ1 + CR * 0.92, 0.1, cane, 9, E(0xd8786c, { bun: true, skirt: 0x4f7a5a, L: [-0.04, 0.09, 0.03], R: [0.06, 0.2, 0.02] })); }
  // en haut, le groom tend la main ; sur les marches, le petit en est à son dixième aller-retour ; en bas, on fait la queue
  folk(K, T, 0.17, front(3) - 0.03, 0.7, 0xb8303a, { hat: 'cap', L: [-0.03, 0.12, 0.07], R: [0.05, 0.13, 0.07], work: { s: 1, amp: 0.3, freq: 1 } }); kid(K, up(f, 0.29), -0.08, 0.38, PI, 0xe0b04a, { step: 0.05, L: [-0.06, 0.2, 0.02], R: [0.06, 0.2, 0.02] });
  for (const [x, z, c, b] of [[0.5, 1.22, 0xf1ede4, 1], [0.64, 1.16, 0x3e5f86, 0], [0.78, 1.1, 0xd8786c, 1]]) { const g = elder(K, f, x, z, -1.2, c, { bun: !!b, skirt: b ? 0x4f7a5a : undefined, L: [-0.03, 0.1, 0.05], R: [0.045, 0.09, 0.05] }); g.tube([0.045, 0, 0.055], [0.045, 0.1, 0.05], 0.004, P0.post, false, 3); }

  // le marchand de noix fraîches a compris le premier : il les tend au bout d'une perche, à ceux qui repassent
  { const g = f.sub(0.92, 0.84, -0.5); g.box(0.26, 0.012, 0.15, 0, 0.15, 0, P1.carved); g.box(0.24, 0.07, 0.13, 0, 0.08, 0, 0xf1ede4); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 10).rotateX(PI / 2), s * 0.07, 0.06, 0.08, 0xb8463a); g.tube([s * 0.12, 0.15, -0.06], [s * 0.12, 0.38, -0.06], 0.005, BRASS, false, 4); g.tube([s * 0.12, 0.15, 0.06], [s * 0.12, 0.34, 0.06], 0.005, BRASS, false, 4); } for (let k = 0; k < 6; k++) facet(g, [[-0.15 + k * 0.05, 0.33, 0.1], [-0.1 + k * 0.05, 0.33, 0.1], [-0.1 + k * 0.05, 0.4, -0.08], [-0.15 + k * 0.05, 0.4, -0.08]], k % 2 ? 0xf1ede4 : 0x3f7a64, true); for (let k = 0; k < 5; k++) half(g, -0.09 + k * 0.045, 0.162, 0.02 - (k % 2) * 0.05, 1); }
  { const x = 0.66, z = 0.86, tip: V3 = [0.4, 0.55, 0.94]; folk(K, f, x, z, -1.2, 0xf1ede4, { hat: 'brim', L: [-0.02, 0.13, 0.07], R: [0.02, 0.1, 0.06], look: { amp: 0.3, freq: 0.8 } }); f.tube([x + 0.04, 0.02, z - 0.02], tip, 0.0055, P0.bamboo, false, 4); half(f, tip[0], tip[1], tip[2], 1.3); f.tube([tip[0], tip[1] + 0.01, tip[2]], [tip[0] - 0.01, tip[1] + 0.06, tip[2]], 0.002, 0xd8584a, false, 3); }
  // la machine : la colonne et le balancier, le volant qui tourne, le cylindre, la chaudière et sa cheminée
  const PX = -0.98, PZ = 1.1, PY = 1.42;
  f.shell('b', 1.02, 0.06, 0.4, -0.93, 0, PZ, 0x8f897d); for (const s of [-1, 1]) { limb(f, [PX + s * 0.13, 0.05, PZ], [PX + s * 0.03, PY - 0.04, PZ], 0.03, 0.022, paint, 6); f.tube([PX - 0.09, 0.45 + s * 0.24, PZ], [PX + 0.09, 0.45 + s * 0.24, PZ], 0.011, paint, false, 4); } f.shell('', 0.1, 0.07, 0.09, PX, PY - 0.05, PZ, BRASS);
  { const q = new Lean(K.sway([PX, PY, PZ], [0, 0, 1], 0.2, 1.1)); for (const s of [-1, 1]) { const g = q.sub(0, 0, 0); limb(g, [0, 0, 0], [s * 0.44, 0.0, 0], 0.07, 0.034, paint, 6); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 8).rotateX(PI / 2), s * 0.44, 0, 0, BRASS); } q.add(new THREE.CylinderGeometry(0.04, 0.04, 0.17, 8).rotateX(PI / 2), 0, 0, 0, BRASS); q.tube([-0.44, 0, 0], [-0.42, -0.72, 0], 0.013, 0xc8ccd2, false, 5); q.tube([0.44, 0, 0.05], [0.42, -0.94, 0.05], 0.016, IRON, false, 5); }
  { const q = new Lean(K.turn([PX + 0.44, 0.38, PZ - 0.01], [0, 0, 1], 1.1)); q.add(new THREE.TorusGeometry(0.3, 0.024, 4, 16), 0, 0, 0, 0xb8463a); for (let k = 0; k < 3; k++) { const a = (k / 3) * PI; q.tube([Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0], [-Math.cos(a) * 0.29, -Math.sin(a) * 0.29, 0], 0.013, 0xb8463a, false, 4); } q.add(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8).rotateX(PI / 2), 0, 0, 0, BRASS); }
  f.tube([PX + 0.44, 0.38, PZ - 0.02], [0, 0.38, PZ - 0.02], 0.014, IRON, false, 5); f.cyl(0.085, 0.085, 0.46, 9, PX - 0.42, 0.06, PZ, IRON); for (const y of [0.1, 0.3, 0.49]) f.wall(0.092, 0.092, 0.022, 9, PX - 0.42, y, PZ, BRASS);
  { const bz = 0.68, by = 0.23; pipe(f.sub(-1.12, bz, PI / 2), 0, by, -0.27, 0.27, 0.15, 0.15, 10, 0x4a5a52); for (const x of [-0.2, 0, 0.2]) pipe(f.sub(-1.12, bz, PI / 2), 0, by, x - 0.014, x + 0.014, 0.157, 0.157, 10, BRASS); disc(f.sub(-0.85, bz, PI / 2), 0, by, 0, 0.15, 10, 0x3a4640); disc(f.sub(-0.846, bz, PI / 2), 0, by - 0.03, 0, 0.065, 8, 0xff9a4a, true); f.shell('b', 0.46, 0.09, 0.2, -1.14, 0, bz, 0x9a5a44); f.wall(0.048, 0.06, 1.32, 8, -1.3, by + 0.1, bz, IRON); f.wall(0.075, 0.05, 0.07, 8, -1.3, by + 1.4, bz, IRON); f.wall(0.064, 0.064, 0.02, 8, -1.3, by + 0.9, bz, BRASS); f.tube([-1.1, by + 0.14, bz], [-1.1, by + 0.3, bz], 0.014, BRASS, false, 5); f.tube([-1.1, by + 0.3, bz], [PX - 0.42, 0.54, PZ], 0.014, BRASS, false, 5); smokeAt(K, f, -1.3, by + 1.5, bz, 2); }
  // l'ingénieur très fier, son plan ; le chauffeur et ses bourres de coco
  { const g = folk(K, f, -0.5, 1.38, 0.3, 0x3a3a48, { hat: 'top', beard: [0x3a2a20, 0.02], L: [-0.055, 0.1, 0.01], R: [0.06, 0.19, 0.03] }); g.plate(0.035, 0.05, 0.004, 0, 0.09, 0.019, 0xf1ede4); } { const g = f.sub(-0.72, 1.4, 0.2); g.tube([-0.06, 0, 0], [0, 0.22, -0.02], 0.005, P0.post, false, 3); g.tube([0.06, 0, 0], [0, 0.22, -0.02], 0.005, P0.post, false, 3); g.shell('b', 0.14, 0.11, 0.008, 0, 0.1, 0.01, 0x3e5f86); for (const [a, b, c, d] of [[-0.05, 0.02, 0.05, 0.02], [-0.05, 0.02, 0.0, 0.085], [0.05, 0.02, 0, 0.085]]) g.tube([a, 0.1 + b, 0.016], [c, 0.1 + d, 0.016], 0.002, 0xf4f0e4, false, 3); }
  folk(K, f, -0.68, 0.66, -1.4, 0xe0b04a, { L: [-0.03, 0.08, 0.07], R: [0.03, 0.1, 0.07], work: { s: 1, amp: 0.4, freq: 1.4 } }); nuts(f, -0.62, 0.82, 9, 1510); nuts(f, -0.56, 0.62, 6, 1511);
  for (const [x, z] of [[0.42, 0.66], [1.14, 0.72], [0.36, 1.4]]) gasLamp(f, x, z, 0.34); for (const s of [-1, 1]) gasLamp(up(f, TH), s * 0.79, front(0) - 0.06, 0.2); colors(f, 1.2, -0.5, 1.05, 3);
  cocotier(f, 1.13, -1.0, 0.92, 1541, { lean: 0.06, ry: 0.9, crown: 0.27 }); cocotier(f, -1.16, -0.74, 0.86, 1543, { lean: 0.03, ry: 2.2, crown: 0.26 }); for (const [x, z, s] of [[-1.1, -0.5, 0.12], [1.2, -0.1, 0.11], [0.1, -1.2, 0.12], [1.26, 1.2, 0.1]]) fern(f, x, z, s, Math.round(x * 30)); flowers(f, 1.16, 0.014, 0.5, 6, 0.3, 1520); sitDog(f, 0.92, 1.24, -1.0);

  // derrière : deux conseillers ont trouvé un endroit tranquille pour leur partie de dames ; le fauteuil de rechange, déjà pris par la poule
  { const g = f.sub(-0.3, -1.2, PI); g.cyl(0.06, 0.05, 0.08, 8, 0, 0, 0, P1.carved); g.box(0.11, 0.008, 0.11, 0, 0.08, 0, 0xf1ede4); for (let k = 0; k < 8; k++) g.box(0.026, 0.002, 0.026, -0.039 + (k % 4) * 0.026, 0.088, (k > 3 ? 0.013 : -0.013) + (k % 2 ? 0.026 : -0.013) * 0.5, k % 2 ? 0x3a2a20 : 0xb8463a); for (const s of [-1, 1]) { g.cyl(0.036, 0.032, 0.05, 7, s * 0.13, 0, 0, P1.carved); elder(s < 0 ? K : S, g, s * 0.13, 0, -s * PI / 2, s < 0 ? 0x4f7a5a : 0xd8786c, { sit: true, y: 0.05, L: [-0.03, 0.1, 0.06], R: [0.03, 0.12, 0.08] }); } }
  armchair(S, f, 0.42, 0.34, -1.18, PI - 0.3, cane, 0, () => {}); hen(up(f, 0.055), 0.42, -1.18, 1.2);

  if (!K.far) return;
  const q = new Lean(K.far()); for (let k = 0; k < 4; k++) block(q, k, k * TH, { lod: true }); flight(q, 0, 12, 0, true); corners(q, 0, 2, undefined, true); avenue(q, 0, true); lights(q, 3, undefined, true); banyan(q, 0.04, TOP, ZP - 0.18, 0.82, 5, leaf, { far: true });
  q.shell('b', 1.02, 0.06, 0.4, -0.93, 0, PZ, 0x8f897d); for (const s of [-1, 1]) q.tube([PX + s * 0.13, 0.05, PZ], [PX + s * 0.03, PY, PZ], 0.028, paint, false, 3); q.wall(0.09, 0.09, 0.46, 5, PX - 0.42, 0.06, PZ, IRON); pipe(q.sub(-1.12, 0.68, PI / 2), 0, 0.23, -0.27, 0.27, 0.16, 0.16, 6, 0x4a5a52); q.wall(0.055, 0.065, 1.4, 5, -1.3, 0.3, 0.68, IRON); disc(q.sub(-0.846, 0.68, PI / 2), 0, 0.2, 0, 0.08, 5, 0xff9a4a, true);
  for (const [y, z] of [[CY1, CZ1], [CY0, CZ0]]) { q.add(new THREE.TorusGeometry(CR, 0.018, 3, 7).rotateX(PI / 2), 0, y, z, GREEN); q.wall(0.022, 0.03, y - (z > 1 ? 0 : 0.5), 4, 0, z > 1 ? 0 : 0.5, z, IRON); } for (const s of [-1, 1]) q.tube([s * CR, CY0, CZ0], [s * CR, CY1, CZ1], 0.009, 0x26282c, false, 3);
  [0.14, 0.42, 0.7, 0.97, 1.08, 1.36, 1.64, 1.9].forEach((t, i) => { const [x, y, z] = cable(t); q.shell('bd', 0.13, 0.17, 0.02, x, y - 0.3, z - 0.04, cane); q.shell('bd', 0.06, 0.11, 0.05, x, y - 0.29, z, [0xf1ede4, 0xd8786c, 0xe0b04a, 0x4a3c36, 0x4f7a5a, 0xf1ede4, 0x3e5f86, 0xe0b04a][i]); });
  dot(q, 0, TOP + 0.05, front(3) - 0.21, P1.nightBlue, 0.09, 0xf2eee4); for (const [x, z, c] of [[0.5, 1.22, 0xf1ede4], [0.7, 1.13, 0x3e5f86], [-0.5, 1.38, 0x3a3a48]]) dot(q, x, 0, z, c); for (const [x, z] of [[0.42, 0.66], [1.14, 0.72]]) q.box(0.05, 0.06, 0.05, x, 0.33, z, 0xffd08a, true);
  colors(q, 1.2, -0.5, 1.05, 3); q.shell('b', 0.26, 0.16, 0.15, 0.92, 0, 0.84, 0xf1ede4, false, 0, -0.5); q.shell('b', 0.3, 0.05, 0.19, 0.92, 0.33, 0.84, 0x3f7a64, false, 0, -0.5); dot(q, 0.66, 0, 0.86, 0xf1ede4); cocotier(q, 1.13, -1.0, 0.92, 1541, { far: true, lean: 0.06, ry: 0.9, crown: 0.2 }); cocotier(q, -1.16, -0.74, 0.86, 1543, { far: true, lean: 0.05, ry: 3.0, crown: 0.2 });
}

// ---------- Le Temps des Lagons : échelle un ----------

const VELVET = 0xb8262a, GILT = 0xd8a83a, MK = 0.26, MX = -0.74, MZ = 0.9;
/** Le cordon rouge du musée et ses poteaux dorés, tout autour de la parcelle, ouvert devant l'allée. 830 triangles, 130 avec `lod` */
function cordon(f: Lean, lod = false) {
  const B = 1.38, P: [number, number][] = [[-0.4, B], [-B, B], [-B, 0], [-B, -B], [0, -B], [B, -B], [B, 0], [B, B], [0.4, B]], n = lod ? 2 : 5, seg = lod ? 3 : 6, h = 0.52;
  for (const [x, z] of P) { if (!lod) { f.cup(0.075, 0.085, 0.026, 10, x, 0, z, GILT); f.ball(0.042, x, h + 0.045, z, GILT); } f.wall(lod ? 0.03 : 0.022, 0.024, h, lod ? 3 : 7, x, 0, z, lod ? GILT : 0xb88a2a); }
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], at = (k: number): V3 => { const t = k / n; return [a[0] + (b[0] - a[0]) * t, h - 0.02 - 4 * t * (1 - t) * 0.17, a[1] + (b[1] - a[1]) * t]; }; for (let k = 0; k < n; k++) f.tube(at(k), at(k + 1), lod ? 0.04 : 0.03, VELVET, false, seg); }
}
/** L'étiquette du musée sur son pied, penchée vers le lecteur : le dessin de la plateforme, l'échelle, les lignes du texte. 90 triangles */
function cartel(f: Lean, x: number, z: number, ry: number, scale: number, lod = false) {
  const g = f.sub(x, z, ry), tilt = 0.75, on = (u: number, v: number, e = 0.007): V3 => [u, 0.26 + Math.sin(tilt) * v + Math.cos(tilt) * e, 0.13 - Math.cos(tilt) * v + Math.sin(tilt) * e], bar = (u: number, v: number, w: number, h: number, c: number, e = 0.007, glow = false) => facet(g, [on(u, v, e), on(u + w, v, e), on(u + w, v + h, e), on(u, v + h, e)], c, false, glow);
  g.tube([0, 0, 0], [0, 0.36, 0], lod ? 0.03 : 0.022, 0x8a9096, false, lod ? 3 : 6); bar(-0.27, 0, 0.54, 0.36, 0xfaf8f2, 0.0); facet(g, [on(-0.27, 0.36, 0), on(0.27, 0.36, 0), on(0.27, 0, -0.02), on(-0.27, 0, -0.02)], 0xb8b4aa); if (lod) return;
  bar(-0.24, 0.31, 0.3, 0.026, 0x2a2a32); for (let k = 0; k < 4; k++) bar(-0.24, 0.24 - k * 0.036, 0.22 - (k === 3 ? 0.09 : 0), 0.012, 0x7a7a80); for (let k = 0; k < 4; k++) bar(0.04 + k * 0.024, 0.13 + k * 0.03, 0.19 - k * 0.048, 0.03, k ? 0xcfc4a8 : 0x5a5650); bar(0.115, 0.25, 0.04, 0.03, 0x5f9a3e);
  // « 1 : 1 » sur la vraie, « 1 : 4 » sur sa maquette
  for (const u of [-0.24, ...(scale === 1 ? [-0.12] : [])]) bar(u + 0.02, 0.03, 0.017, 0.07, VELVET); for (const v of [0.045, 0.078]) bar(-0.17, v, 0.014, 0.014, VELVET); if (scale !== 1) { bar(-0.09, 0.03, 0.016, 0.07, VELVET); bar(-0.13, 0.055, 0.056, 0.014, VELVET); bar(-0.13, 0.055, 0.015, 0.045, VELVET); }
}
/** Le pinceau du conservateur, de ses poils `A` au bout de son manche `B`. 130 triangles */
function brush(f: Lean, A: V3, B: V3, k = 1, lod = false) {
  const P = (t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], s = lod ? 4 : 9;
  limb(f, P(0), P(0.07), 0.05 * k, 0.11 * k, 0xf2e6c8, s); limb(f, P(0.07), P(0.19), 0.11 * k, 0.075 * k, 0xe4d2a8, s); limb(f, P(0.19), P(0.29), 0.078 * k, 0.062 * k, 0xc0c4ca, s); limb(f, P(0.29), P(0.5), 0.055 * k, 0.062 * k, 0x9a3a2a, s); limb(f, P(0.5), P(0.97), 0.062 * k, 0.026 * k, 0x9a3a2a, s); limb(f, P(0.97), P(1), 0.026 * k, 0.012 * k, GILT, s); if (!lod) limb(f, P(0.92), P(0.95), 0.033 * k, 0.032 * k, 0xf4efe4, s);
}
/** La maquette de la plateforme, à toute la taille de `f` (3 × 3, à réduire), et la maquette qu'elle contient, `n` fois. 1 200 triangles, puis 200, puis 12 */
function model(f: Lean, n: number, leaf: number, lod = n < 2) {
  f.shell('b', 3, 0.16, 3, 0, 0, 0, 0xf4f2ec); f.shell('bfrl', 2.9, 0.002, 2.9, 0, 0.16, 0, 0x9dba6a); const g = up(f, 0.162);
  if (n < 1) { g.add(new THREE.CylinderGeometry(0.4, 1.2, 0.68, 4, 1, true).rotateY(PI / 4), 0, 0.34, ZP, 0xdcd4c0); return; }
  for (let k = 0; k < 4; k++) if (lod) block(g, k, k * TH, { lod: true }); else { block(g, k, k * TH, { lod: true }); for (const s of [0, 1]) course(g, s ? [W[k], ZP + D[k]] : [-W[k], ZP + D[k]], s ? [W[k], ZP - D[k]] : [W[k], ZP + D[k]], k * TH, TH, 31 + s, k ? CORAL : LAVA, 1, 0.24); }
  flight(g, 0, 12, 0, lod); corners(g, 0, 2, undefined, true); avenue(g, 0, true); banyan(g, 0.02, TOP, ZP - 0.16, 0.96, 5, leaf, { far: lod, roots: 6 }); cordon(g, true); cartel(g, 0.86, 1.06, 0.5, 2, true); brush(g, [0.98, 0.18, 0.16], [1.26, 2.1, -0.76], 1, true);
  const m = g.sub(MX, MZ, 0, MK); model(up(m, 0), n - 1, leaf); if (lod) return;
  // les mêmes visiteurs, aux mêmes places, et le même petit en rouge qui montre le pinceau
  for (const [x, z, c] of VISIT) dot(g, x, 0, z, c, 0.14); dot(g, 0.62, 0, 1.24, 0xd8302a, 0.1);
}
const VISIT: [number, number, number][] = [[-0.2, 0.86, 0x3e5f86], [-0.2, 1.06, 0xe0a03a], [-1.2, 0.56, 0xd8786c], [-0.98, 0.42, 0xf1ede4], [-0.5, 0.56, 0x4f7a5a], [0.1, 1.2, 0xf1ede4], [0.0, 1.34, 0x3e5f86], [0.36, 0.86, 0xe0a03a], [0.5, 0.96, 0x4f7a5a]];
/** Un visiteur et l'audioguide collé à l'oreille */
function visitor(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO = {}, y = 0) { const g = folk(K, f, x, z, ry, c, { y, R: [0.036, y + 0.155, 0.012], ...o }); if (!o.R) g.shell('', 0.012, 0.042, 0.016, 0.028, y + 0.136, 0.012, 0x24242c); return g; }

/**
 * Âge 4, échelle un. Le musée a fait une maquette de la plateforme, si juste qu'on y trouve la maquette, dans laquelle on trouve la
 * maquette. Le conservateur l'époussette au pinceau. Autour de la vraie plateforme, il y a un cordon, une étiquette et un pinceau, grands
 * comme des cocotiers. Tout le monde regarde la petite. Un seul enfant regarde la grande.
 */
function scaleOne(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = up(f, TOP), leaf = [0x4f7f3c, 0x5a8a3a, 0x3f7448][v];
  soil(f, [[0.1, 1.08, 0.4], [0.82, 0.98, 0.34], [1.12, 0.2, 0.22]], P1.coralD, 1600 + v);
  for (let k = 0; k < 4; k++) block(f, k, k * TH, { seed: 31 }); flight(f); corners(f); avenue(f, 1311); lights(f, 4); banyan(T, 0.02, 0, ZP - 0.16, 0.96, 5, leaf, { roots: 12 });
  // ce que tout le monde n'a pas remarqué : le cordon, l'étiquette et le pinceau, à la taille de la plateforme
  cordon(f); cartel(f, 0.86, 1.06, 0.5, 1); { const g = f.sub(0.86, 1.06, 0.5); g.tube([-0.2, 0.53, -0.14], [-0.2, 0.6, 0.0], 0.006, 0x3a3a40, false, 4); g.tube([0.2, 0.53, -0.14], [0.2, 0.6, 0.0], 0.006, 0x3a3a40, false, 4); g.box(0.5, 0.02, 0.03, 0, 0.592, 0.01, 0x3a3a40); g.box(0.48, 0.008, 0.024, 0, 0.586, 0.014, 0xfff0c8, true); } brush(new Lean(K.sway([1.26, 2.1, -0.76], [1, 0, 0], 0.07, 0.8)), [0.98 - 1.26, 0.18 - 2.1, 0.16 + 0.76], [0, 0, 0]); for (let k = 0; k < 9; k++) f.add(new THREE.OctahedronGeometry(0.02 + H(k, 3) * 0.025).scale(1.2, 0.6, 1), 0.98 + (H(k, 1) - 0.5) * 0.14, 0.19 - (k > 4 ? 0.17 : 0), 0.36 + H(k, 2) * 0.14 + (k > 4 ? 0.16 : 0), k % 2 ? 0xb8ac94 : 0x9a8f7a);
  // la maquette sur son socle, et dedans la maquette
  model(f.sub(MX, MZ, 0, MK), 3, leaf);
  // le conservateur l'époussette, au même endroit ; on se penche, on compte les étages, l'un a sorti la loupe pour la plus petite
  { const g = folk(K, f, MX + 0.47, MZ - 0.2, -PI / 2 + 0.2, 0xf4f2ee, { L: [-0.036, 0.09, 0.05], R: [0.03, 0.17, 0.08], work: { s: 1, amp: 0.16, freq: 1.6, tool: (h, q) => brush(h, [q[0] - 0.01, q[1] - 0.075, q[2] + 0.11], [q[0], q[1] + 0.03, q[2] - 0.03], 0.13) } }); g.plate(0.03, 0.04, 0.004, 0, 0.09, 0.019, 0x3e5f86); }
  { const g = visitor(S, f, MX - 0.2, MZ + 0.465, PI, 0x4f7a5a, { L: [-0.03, 0.09, 0.05], R: [0.028, 0.13, 0.09] }); g.add(new THREE.TorusGeometry(0.02, 0.0035, 3, 9), 0.028, 0.155, 0.1, GILT); g.tube([0.028, 0.115, 0.09], [0.028, 0.136, 0.098], 0.004, 0x3a2a20, false, 3); }
  for (const [x, z, r, c, o] of [[-1.22, 0.62, 1.2, 0xd8786c, {}], [-1.24, 0.92, 1.6, 0xf1ede4, { hat: 'brim' }], [-0.98, 0.44, 0.5, 0x3e5f86, {}], [-0.62, 0.44 + 0.02, 0, 0xe0a03a, { long: true }], [-0.92, 1.38 - 0.05, 2.9, 0xe0a03a, { hat: 'brim' }]] as [number, number, number, number, FolkO][]) visitor(K, f, x, z, r, c, { ...o, look: { amp: 0.3, freq: 0.5, phase: x * 9 } });
  { const g = folk(S, f, -0.29, 1.2, -1.0, 0xd8786c, { L: [-0.028, 0.2, 0.01], R: [0.028, 0.2, 0.01] }); kid(S, up(g, 0.15), 0, -0.004, 0, 0x3e5f86, { sit: true, y: 0.03, L: [-0.03, 0.16, 0.05], R: [0.05, 0.2, 0.06] }); }
  // la guide, son parapluie levé, et sa file sur l'escalier ; le gardien sur sa chaise pliante ; le petit en rouge montre le pinceau
  { const g = folk(K, up(f, 0.4), 0.03, 0.27, 0.1, 0x3e5f86, { long: true, L: [-0.05, 0.08, 0.02], R: [0.05, 0.2, 0.02] }); g.tube([0.05, 0.16, 0.02], [0.05, 0.36, 0.02], 0.004, 0x3a3a40, false, 4); g.cone(0.022, 0.13, 6, 0.05, 0.24, 0.02, 0xe0a03a); } for (const [y, z, x, c] of [[0.285, 0.385, -0.05, 0xe0a03a], [0.17, 0.48, 0.05, 0x4f7a5a], [0.057, 0.58, -0.04, 0xf1ede4], [0, 0.74, 0.04, 0xd8786c]]) visitor(S, f, x, z, PI + x * 4, c, { hat: c === 0xf1ede4 ? 'brim' : undefined }, y);
  { const g = f.sub(1.16, 0.62, -0.5); g.box(0.08, 0.008, 0.07, 0, 0.055, 0, 0x5a5e66); g.box(0.08, 0.09, 0.008, 0, 0.06, -0.036, 0x5a5e66); for (const s of [-1, 1]) g.tube([s * 0.034, 0, 0.03], [s * 0.034, 0.06, -0.03], 0.004, 0x9aa3a8, false, 3); folk(S, g, 0, 0, 0, 0x24466e, { sit: true, y: 0.063, hat: 'cap', hatColor: 0x24466e, L: [-0.02, 0.1, 0.045], R: [0.02, 0.1, 0.045] }); }
  kid(K, f, 0.56, 1.3, 1.9, 0xd8302a, { L: [-0.05, 0.1, 0.02], R: [0.04, 0.25, 0.07], look: { amp: 0.4, freq: 0.7 } }); visitor(K, f, 0.44, 1.22, -1.3, 0xf1ede4, { long: true }); for (const [x, z, r, c] of [[0.92, 1.36 - 0.03, PI + 0.3, 0x4f7a5a], [1.06, 1.26, PI + 0.6, 0xe0a03a]]) visitor(K, f, x, z, r, c);
  // en haut, le chef a levé la tête lui aussi : il l'a toujours dit ; un photographe recule trop
  seat(T, 0, -0.08); chief(K, T, -0.08, front(3) - 0.19, 0.9, { sit: true, y: 0.056, L: [-0.034, 0.1, 0.05], R: [0.03, 0.19, 0.035] }); { const g = folk(S, up(f, 2 * TH), 0.46, front(2) - 0.05, PI + 0.6, 0xe0a03a, { hat: 'brim', step: 0.045, L: [-0.018, 0.16, 0.05], R: [0.018, 0.16, 0.05] }); g.box(0.04, 0.026, 0.024, 0, 0.15, 0.055, 0x24242c); }
  for (const [x, z, r] of [[-0.44, 0.62, 0.4], [0.44, 0.62, -0.4], [1.22, -0.6, -1.4], [-1.22, -0.3, 1.4]]) lamp4(f, x, z, r); for (const [x, z] of [[-1.38, 1.38], [-1.38, 0], [-1.38, -1.38], [0, -1.38], [1.38, -1.38], [1.38, 0], [1.38, 1.38], [-0.4, 1.38], [0.4, 1.38]]) f.wall(0.031, 0.031, 0.03, 7, x, 0.44, z, 0xffdc9a, true); for (const s of [-1, 1]) for (const z of [-0.3, 0.26]) f.box(0.05, 0.03, 0.05, s * 0.99, 0, z, 0xffe2a8, true); colors(f, -1.16, -1.12, 1.05, 4);
  cocotier(f, 0.5, -1.12, 0.96, 1641, { lean: 0.03, ry: 1.2, crown: 0.28 }); cocotier(f, -1.16, -0.66, 0.82, 1643, { lean: 0.04, ry: 2.6, crown: 0.25 }); for (const [x, z, s] of [[-1.14, 0.12, 0.11], [0.9, -1.16, 0.12], [-0.3, -1.18, 0.12]]) fern(f, x, z, s, Math.round(x * 30));

  if (!K.far) return;
  const q = new Lean(K.far()); for (let k = 0; k < 4; k++) block(q, k, k * TH, { lod: true }); flight(q, 0, 12, 0, true); corners(q, 0, 2, undefined, true); avenue(q, 0, true); lights(q, 4, undefined, true); banyan(q, 0.02, TOP, ZP - 0.16, 0.96, 5, leaf, { far: true }); cordon(q, true); cartel(q, 0.86, 1.06, 0.5, 1, true);
  { const m = q.sub(MX, MZ, 0, MK); m.shell('b', 3, 0.16, 3, 0, 0, 0, 0xf4f2ec); m.shell('bfrl', 2.9, 0.002, 2.9, 0, 0.16, 0, 0x9dba6a); const g = up(m, 0.162); for (let k = 0; k < 4; k++) block(g, k, k * TH, { lod: true }); banyan(g, 0.02, TOP, ZP - 0.16, 0.96, 5, leaf, { far: true }); g.shell('b', 0.5, 0.3, 0.5, MX, 0, MZ, 0xdcd4c0); }
  for (const [x, z, c] of [[-1.22, 0.62, 0xd8786c], [-1.24, 0.92, 0xf1ede4], [-0.98, 0.44, 0x3e5f86], [-0.92, 1.3, 0xe0a03a], [-0.29, 1.2, 0xd8786c], [0.04, 0.74, 0xd8786c], [0.92, 1.33, 0x4f7a5a], [0.56, 1.3, 0xd8302a], [1.16, 0.6, 0x24466e]]) dot(q, x, 0, z, c, 0.13); dot(q, -0.08, TOP + 0.05, front(3) - 0.19, P1.nightBlue, 0.09, 0xf2eee4); dot(q, 0.03, 0.4, 0.27, 0x3e5f86);
  colors(q, -1.16, -1.12, 1.05, 4); cocotier(q, 0.5, -1.12, 0.96, 1641, { far: true, lean: 0.05, ry: 1.2, crown: 0.2 }); cocotier(q, -1.18, -0.66, 0.82, 1643, { far: true, lean: 0.04, ry: 2.6, crown: 0.2 });
}

// ---------- Les Cités-Récifs : le grand ménage ----------

const GAP = 0.23, rise5 = (k: number) => k * GAP, NEON = P5.neon;
/** Un petit robot de ménage, rond comme un galet, son œil allumé. 46 triangles */
function roller(f: Lean, x: number, y: number, z: number, ry: number) { const g = up(f.sub(x, z, ry), y); g.cup(0.034, 0.042, 0.026, 8, 0, 0.004, 0, P5.shell); g.cup(0.02, 0.03, 0.012, 7, 0, 0.03, 0, P5.shellD); g.box(0.022, 0.008, 0.004, 0, 0.014, 0.039, NEON, 'neon'); g.tube([0, 0.04, 0], [0, 0.066, 0], 0.002, P5.shellD, false, 3); g.box(0.008, 0.008, 0.008, 0, 0.064, 0, P5.neon2, true); }
/** Le balai de la gardienne : un manche, une gerbe de nervures de palmes. 40 triangles */
const palmBroom = (h: Lean, q: V3) => { h.tube([q[0] - 0.01, q[1] + 0.09, q[2] - 0.05], [q[0], q[1] - 0.06, q[2] + 0.06], 0.0055, P0.post, false, 4); for (let k = -2; k <= 2; k++) facet(h, [[q[0] + k * 0.004, q[1] - 0.05, q[2] + 0.055], [q[0] + k * 0.022 - 0.01, q[1] - 0.118, q[2] + 0.11], [q[0] + k * 0.022 + 0.012, q[1] - 0.118, q[2] + 0.11]], k % 2 ? 0xb8a05a : 0xd0bb74, true); h.shell('', 0.022, 0.014, 0.022, q[0], q[1] - 0.06, q[2] + 0.056, 0xb8463a); };

/**
 * Âge 5, le grand ménage. Pour balayer dessous, on a soulevé les quatre gradins, chacun au-dessus de l'autre, l'escalier avec, le banian
 * aussi. La gardienne balaie comme toujours, à la palme. Les robots suivent, ils apprennent. On retrouve tout ce qu'on avait perdu :
 * le caillou, une échasse, un fauteuil de rotin, la petite maquette. Le chef, en haut, n'a pas bougé.
 */
function springClean(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = up(f, TOP + rise5(3)), leaf = [0x4f7f3c, 0x5a8a3a, 0x3f7448][v], glow = [NEON, 0xb09cff, 0x8a94ff][v];
  soil(f, [[0, 1.06, 0.38], [-0.86, 1.0, 0.36], [0.86, 0.96, 0.34]], P5.weave, 1700 + v);
  for (let k = 0; k < 4; k++) {
    const y = k * TH + rise5(k), zf = front(k), zb = ZP - D[k]; block(f, k, y, { seed: 31, under: 1 }); flight(f, k * 3, k * 3 + 3, rise5(k)); if (!k) continue;
    // dessous : le cadre de lumière qui le porte, quatre galets de nacre, et le dessous de la volée de marches
    for (const s of [-1, 1]) { f.box(0.024, 0.01, D[k] * 2 - 0.1, s * (W[k] - 0.05), y - 0.012, ZP, glow, 'neon'); f.box(W[k] * 2 - 0.1, 0.01, 0.024, 0, y - 0.012, s > 0 ? zf - 0.05 : zb + 0.05, glow, 'neon'); for (const t of [-1, 1]) { const x = s * (W[k] - 0.05), z = ZP + t * (D[k] - 0.05); f.cyl(0.045, 0.026, 0.026, 7, x, y - 0.03, z, P5.shell); f.tube([x, y - 0.03, z], [x, y - GAP + 0.004, z], 0.0045, glow, 'neon', 3); } }
    f.shell('t', 0.3, 0.012, 0.15, 0, y - 0.002, zf + 0.073, P0.basalt);
  }
  corners(f, 0, 2, rise5); avenue(f, 1311); lights(f, 5, rise5); banyan(T, 0.02, 0, ZP - 0.1, 1.0, 5, leaf, { roots: 16, hang: 0.62 });
  // en haut : le chef n'a pas bougé, son thé non plus ; il tient quand même sa couronne
  seat(T, 0, -0.1); chief(K, T, -0.1, front(3) - 0.19, 0.15, { sit: true, y: 0.056, L: [-0.034, 0.19, 0.01], R: [0.036, 0.11, 0.06], look: { amp: 0.3, freq: 0.5 } }); half(T, -0.066, 0.115, front(3) - 0.13, 0.9); for (const x of [-0.3, 0.3]) lamp5(T, x, front(3) - 0.06, 0.2);
  // la gardienne et son balai, au bord du premier gradin, le tas de poussière ; les robots en file derrière elle, comme des canetons
  const Y1 = TH, Y2 = 2 * TH + GAP;
  { const x = 0.52, z = front(1) + 0.075; elder(K, f, x, z, PI - 0.5, 0x8a7ab8, { y: Y1, bun: true, skirt: 0xb8463a, apron: 0xf4f0ee, L: [-0.02, Y1 + 0.12, 0.06], R: [0.024, Y1 + 0.09, 0.07], work: { s: 1, amp: 0.34, freq: 1.5, axis: [0, 1, 0], tool: palmBroom } }); for (let k = 0; k < 9; k++) f.add(new THREE.OctahedronGeometry(0.014 + H(k, 5) * 0.016).scale(1.2, 0.6, 1), x - 0.1 + (H(k, 6) - 0.5) * 0.1, Y1 + 0.01, z - 0.12 + (H(k, 7) - 0.5) * 0.08, k % 2 ? 0xc8bca4 : 0xa89c84); for (let k = 0; k < 4; k++) roller(f, x + 0.12 + k * 0.078, Y1, z + (k % 2 ? 0.012 : -0.008), -PI / 2); }
  // ce qu'elle a retrouvé, encore en place sous les gradins : une échasse, le fauteuil de rotin et le chat qui y dormait, les noix
  { const g = up(f, Y1); g.tube([-0.62, 0.014, front(1) - 0.02], [-0.2, 0.014, front(1) + 0.06], 0.0115, P0.bamboo, false, 5); for (const t of [0.2, 0.5, 0.8]) g.tube([-0.62 + 0.42 * t, 0.014, front(1) - 0.02 + 0.08 * t], [-0.62 + 0.42 * (t + 0.08), 0.014, front(1) - 0.02 + 0.08 * (t + 0.08)], 0.0155, t === 0.5 ? P2.lashBlack : P2.lashRed, false, 5); nuts(g, -0.1, front(1) - 0.1, 4, 1710, 0); }
  { armchair(S, f, -0.36, Y2 + 0.34, front(2) + 0.06, 0.5, 0xd0a868, 0, (e) => { e.shell('b', 0.055, 0.028, 0.045, 0, 0.055, 0, 0xc87a3a); e.shell('b', 0.026, 0.024, 0.024, 0.03, 0.07, 0.012, 0xc87a3a); }); }
  // le mécanicien, sur le dos, sous le troisième gradin : on ne voit que ses jambes ; l'aide lui passe le plumeau
  { const g = up(f.sub(0.3, front(2) + 0.02, 0), Y2); for (const s of [-1, 1]) { g.tube([s * 0.02, 0.022, -0.1], [s * 0.026, 0.022, 0.03], 0.014, 0x3e5f86, false, 5); g.shell('b', 0.02, 0.036, 0.018, s * 0.027, 0.006, 0.036, 0x4a3324); } g.shell('b', 0.06, 0.036, 0.1, 0, 0.004, -0.15, P5.algae); const a = folk(S, up(f, Y2), 0.42, front(2) + 0.05, -1.9, P5.weave, { L: [-0.03, 0.1, 0.05], R: [0.034, 0.08, 0.08] }); a.tube([0.034, 0.08, 0.08], [0.036, 0.05, 0.15], 0.004, P0.post, false, 3); a.add(new THREE.OctahedronGeometry(0.022).scale(1, 1, 1.4), 0.036, 0.046, 0.165, 0xe88aa0); }
  // il dort à l'ombre du quatrième gradin depuis on ne sait quand : on balaiera autour ; la poule et ses poussins ont emménagé
  const Y3 = 3 * TH + 2 * GAP;
  { const g = up(f.sub(0.2, front(3) + 0.045, PI / 2 + 0.06), Y3); g.plate(0.11, 0.006, 0.27, 0, 0.0, -0.02, P1.mat); g.shell('b', 0.06, 0.034, 0.1, 0, 0.007, 0, 0xe0a03a); g.shell('b', 0.056, 0.032, 0.05, 0, 0.007, -0.07, 0x3e5f86); for (const s of [-1, 1]) g.shell('b', 0.02, 0.02, 0.07, s * 0.018, 0.007, -0.12, SKIN[0]); g.shell('b', 0.034, 0.034, 0.034, 0, 0.014, 0.07, SKIN[0]); g.shell('b', 0.05, 0.012, 0.044, 0, 0.044, 0.068, 0xe8dcc0); }
  { const g = up(f, Y3); hen(g, -0.24, front(3) + 0.05, 0.4); for (let k = 0; k < 4; k++) g.add(new THREE.OctahedronGeometry(0.0105), -0.3 - k * 0.032, 0.012, front(3) + 0.06 + (k % 2) * 0.02, 0xf0c84a); roller(f, 0.42, Y3, front(3) + 0.05, -PI / 2); }
  // le visiteur arrivé au bout de la deuxième volée : un pied en l'air ; le petit se balance à une racine
  { const g = folk(K, f, 0.03, front(1) + 0.02, PI, 0xe0a03a, { y: Y2 - 0.012, L: [-0.05, Y2 + 0.05, 0.02], R: [0.05, Y2 + 0.19, 0.0], look: { amp: 0.5, freq: 0.6 } }); g.shell('b', 0.05, 0.05, 0.03, 0, Y2 + 0.05, -0.034, 0xb8463a); }
  { const pv: V3 = [-0.5, TOP + rise5(3) + 0.6, 0.1], q = new Lean(K.sway(pv, [0, 0, 1], 0.24, 1.5)); q.tube([0, 0, 0], [0, -1.0, 0], 0.011, 0x8f7a5e, false, 4); const g = up(q, -1.02); kid(S, g, 0, 0.026, 0.3, 0xd8786c, { sit: true, y: 0.02, L: [-0.02, 0.18, -0.02], R: [0.02, 0.18, -0.02] }); g.add(new THREE.OctahedronGeometry(0.026), 0, 0.02, 0, 0x8f7a5e); }

  // devant, à gauche, les objets trouvés : la table de nacre, la petite maquette, le caillou, et ceux qui viennent chercher
  { const g = f.sub(-0.84, 0.94, 0.35); nacreTable(g); model(up(g.sub(-0.16, 0, 0, 0.07), 0.1 / 0.07), 1, leaf); g.add(new THREE.OctahedronGeometry(0.016), 0.02, 0.112, 0.03, 0xfaf6ec); g.box(0.045, 0.006, 0.045, 0.02, 0.1, 0.03, 0x8a7ab8); for (const [x, z, r] of [[0.1, 0.04, 0.4], [0.13, 0.05, 0.2]]) { const h = up(g.sub(x, z, r), 0.1); h.box(0.022, 0.007, 0.05, 0, 0, 0, 0xb08a50); h.shell('bfd', 0.026, 0.009, 0.01, 0, 0.004, 0.006, P0.tapaBrown); } gourd(g, 0.2, 0.1, -0.02, 1.1);
    folk(K, g, 0.02, -0.14, 0, P5.shell, { long: true, L: [-0.04, 0.12, 0.06], R: [0.04, 0.12, 0.06] }); kid(K, g, 0.02, 0.17, PI, 0xd8786c, { L: [-0.06, 0.2, 0.05], R: [0.03, 0.19, 0.07] }); elder(K, g, 0.17, 0.2, PI - 0.3, 0x8a7ab8, { bun: true, skirt: P5.weave, L: [-0.03, 0.1, 0.06], R: [0.03, 0.13, 0.07] }); folk(S, g, -0.16, 0.21, PI, 0x3e5f86, { L: [-0.03, 0.09, 0.05], R: [0.03, 0.09, 0.05] }); }
  // à droite, les sacs de poussière et le drone qui les emporte ; les enfants comptent les gradins
  { const g = f.sub(0.96, 0.92, -0.4); for (const [x, z, r] of [[0, 0, 0.055], [0.11, 0.03, 0.05], [0.05, -0.09, 0.05]]) { g.ball(r, x, r * 0.8, z, P5.weave, false, 1, 0.9, 1); g.cone(r * 0.4, 0.03, 5, x, r * 1.55, z, P5.weave); } g.ball(0.05, 0.03, 0.42, 0.02, P5.weave, false, 1, 0.9, 1); g.tube([0.03, 0.46, 0.02], [0.03, 0.54, 0.02], 0.003, 0x5a5a66, false, 3); g.cyl(0.05, 0.04, 0.02, 8, 0.03, 0.54, 0.02, P5.shell); for (const s of [-1, 1]) for (const t of [-1, 1]) { g.tube([0.03, 0.55, 0.02], [0.03 + s * 0.08, 0.565, 0.02 + t * 0.08], 0.004, P5.shellD, false, 3); g.cyl(0.036, 0.036, 0.004, 8, 0.03 + s * 0.08, 0.568, 0.02 + t * 0.08, glow, 'neon'); } }
  folk(K, f, 0.5, 1.1, PI + 0.3, P5.weave, { L: [-0.03, 0.09, 0.05], R: [0.05, 0.21, 0.04] }); kid(K, f, 0.62, 1.2, PI + 0.4, 0xe0a03a, { L: [-0.05, 0.1, 0.02], R: [0.05, 0.24, 0.05] });
  // derrière : on tape la grande natte du sommet, pendue à une corde ; le petit s'est caché dans ses plis
  { const g = f.sub(0.1, -1.2, PI); for (const s of [-1, 1]) g.wall(0.009, 0.013, 0.34, 5, s * 0.32, 0, 0, P5.shellD); g.tube([-0.32, 0.33, 0], [0.32, 0.33, 0], 0.004, P0.sennit, false, 3); g.box(0.44, 0.27, 0.01, 0, 0.06, 0, P1.mat); for (let k = 0; k < 5; k++) for (const t of [-1, 1]) facet(g, [[-0.19 + k * 0.085, 0.11, t * 0.0065], [-0.13 + k * 0.085, 0.11, t * 0.0065], [-0.16 + k * 0.085, 0.17, t * 0.0065], [-0.19 + k * 0.085, 0.23, t * 0.0065]], k % 2 ? P2.lashRed : 0x8a7ab8, true); folk(K, g, 0.12, 0.16, PI, 0x3e5f86, { L: [-0.04, 0.09, 0.03], R: [0.04, 0.17, 0.05], work: { s: 1, amp: 0.6, freq: 2.6, tool: (h, q) => { h.tube([q[0], q[1], q[2]], [q[0], q[1] + 0.06, q[2] + 0.05], 0.004, P0.post, false, 3); h.shell('', 0.046, 0.046, 0.006, q[0], q[1] + 0.075, q[2] + 0.062, 0xd0bb74); } } }); kid(S, g, -0.23, -0.03, 0.4, 0xd8786c, { L: [-0.02, 0.16, 0.05], R: [0.02, 0.16, 0.05] }); }
  for (const [x, z] of [[-0.42, 0.66], [0.42, 0.66], [1.2, 0.5], [-1.2, 0.36]]) lamp5(f, x, z, 0.3); colors(f, -1.26, -1.02, 1.1, 5); cocotier(f, 1.14, -1.0, 0.92, 1741, { lean: 0.05, ry: 0.9, crown: 0.27 }); cocotier(f, -1.19, -0.44, 0.8, 1743, { lean: 0.02, ry: 2.2, crown: 0.25 }); for (const [x, z, s] of [[-1.1, 0.1, 0.11], [1.22, -0.1, 0.12], [0.1, -1.2, 0.12], [1.28, 1.24, 0.09]]) fern(f, x, z, s, Math.round(x * 30), P5.algae);

  if (!K.far) return;
  const q = new Lean(K.far()); for (let k = 0; k < 4; k++) { const y = k * TH + rise5(k); block(q, k, y, { lod: true }); if (k) { q.shell('t', W[k] * 2 - 0.06, 0.012, D[k] * 2 - 0.06, 0, y - 0.014, ZP, glow, 'neon'); for (const s of [-1, 1]) for (const t of [-1, 1]) q.wall(0.007, 0.007, GAP, 3, s * (W[k] - 0.05), y - GAP, ZP + t * (D[k] - 0.05), glow, 'neon'); } q.shell('b', 0.3, TH * 0.6, 0.14, 0, y, front(k) + 0.07, 0x8f897d); }
  corners(q, 0, 2, rise5, true); avenue(q, 0, true); lights(q, 5, rise5, true); banyan(q, 0.02, TOP + rise5(3), ZP - 0.1, 1.0, 5, leaf, { far: true }); for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3; q.wall(0.012, 0.006, 0.9, 3, Math.cos(a) * 0.42, TOP + rise5(3) - 0.35, ZP - 0.1 + Math.sin(a) * 0.38, 0x8f7a5e); }
  dot(q, -0.1, TOP + rise5(3) + 0.05, front(3) - 0.19, P1.nightBlue, 0.09, 0xf2eee4); dot(q, 0.52, Y1, front(1) + 0.075, 0xb8463a, 0.14, 0xf2eee4); for (let k = 0; k < 4; k++) q.shell('b', 0.06, 0.035, 0.06, 0.64 + k * 0.078, Y1, front(1) + 0.075, P5.shell); q.shell('b', 0.42, 0.1, 0.13, -0.84, 0, 0.94, P5.shell, false, 0, 0.35); for (const [x, z, c] of [[-0.9, 1.12, 0x3e5f86], [-0.72, 1.1, 0x8a7ab8], [-0.86, 0.8, P5.shell], [0.5, 1.1, P5.weave]]) dot(q, x, 0, z, c); dot(q, 0.03, Y2, front(1) + 0.02, 0xe0a03a);
  for (const [x, z] of [[-0.42, 0.66], [0.42, 0.66], [1.2, 0.5], [-1.2, 0.36]]) { q.wall(0.009, 0.014, 0.3, 3, x, 0, z, P5.shellD); q.shell('b', 0.045, 0.045, 0.045, x, 0.3, z, P5.neon2, true); } colors(q, -1.26, -1.02, 1.1, 5); cocotier(q, 1.14, -1.0, 0.92, 1741, { far: true, lean: 0.05, ry: 0.9, crown: 0.2 }); cocotier(q, -1.19, -0.44, 0.8, 1743, { far: true, lean: 0.03, ry: 3.0, crown: 0.2 });
}
/** La table de nacre des objets trouvés, le long de x */
function nacreTable(g: Lean) { g.box(0.5, 0.014, 0.16, 0, 0.086, 0, P5.shell); g.box(0.5, 0.005, 0.006, 0, 0.09, 0.081, NEON, 'neon'); for (const s of [-1, 1]) g.wall(0.02, 0.04, 0.086, 6, s * 0.18, 0, 0, P5.shellD); }

export const MODELS: MahinaMaquettes = { acropolis: { size: 3, ages: { 1: stoneChain, 2: eyeToEye, 3: stairMachine, 4: scaleOne, 5: springClean } } };
