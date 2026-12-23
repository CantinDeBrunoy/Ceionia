import * as THREE from 'three';
import { Parts } from './parts';
import { type Fr, person, type ModelKit, type V3, PI, SKIN, HAIR } from './frame';
import { Lean, C, LEAF, IRON, H, dk, mason, slab, tiledRoof, lantern, sitter, dog, flowers, parasol, dormer, blob, neonWord } from './maquette';
import { discWater, rectWater, splashWater, sheetWater, curtainWater, fallWater, waterTint } from './buildingWater';
import { mahinaLook } from './figCiv';
import { TEAM_FLAG } from './teamPaint';

/**
 * Les bains (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 3, 23 déc. 2026), âges 2 à 5, de -1 à 1, façade
 * vers +z. Les thermes de l'Antiquité restent dans models.ts. Partout on suit l'eau : d'où elle vient, qui la chauffe, où elle
 * tombe.
 * - Moyen Âge, les étuves : le puits à balancier, le porteur d'eau, le grand chaudron sur son four, la gouttière de bois sur
 *   chevalets qui mène l'eau chaude aux trois cuves (gardées de l'ancien modèle, comme l'auvent rayé et le linge), la maison à
 *   colombages et son lanternon à vapeur, la lavandière et son battoir, le crieur qui annonce que les bains sont chauds.
 * - Âge industriel, la piscine municipale : la halle de brique à verrière, la chaudière, la pompe et son grand volant qui
 *   tourne, la haute cheminée ; dehors la course du dimanche, le plongeur qui rebondit sur son tremplin, les cabines rayées
 *   (gardées de l'ancien modèle), la leçon de natation à la perche, les tribunes, le marchand de limonade.
 * - Époque moderne, le centre aquatique : la halle vitrée au toit en vague, le bassin à couloirs et son cours d'aquagym, le
 *   toboggan en spirale qui finit dans le lagon, le champignon d'eau des petits, le maître-nageur sur sa chaise haute, la plage
 *   de chaises longues et de parasols, le glacier.
 * - Âge futuriste, le spa à bulles : l'arbre à bulles, un grand mât blanc qui porte des bains ronds sous leurs bulles de verre,
 *   l'eau qui tombe de l'un à l'autre jusqu'aux bassins fumants du pied, la bulle panoramique qui tourne autour du mât, le
 *   pavillon au toit planté, le robot masseur, la sieste aux rondelles de concombre.
 */
const STONE = 0xb8ae9c, PLASTER = 0xf0e4c8, WATER = 0x4fa2c2, DROP = 0xd8f2fa, WHITE = 0xf4f2ee, LIT = 0xffe2a0;

/** Nappe d'eau ronde animée ; `calm` : sans écume au bord (cuve, puits) */
function pool(f: Fr, x: number, y: number, z: number, r: number, seg = 12, color = WATER, calm = false) {
  f.p.water(discWater(r, seg, calm ? 0.03 : 0), f.X(x, z), f.base + y, f.Z(x, z), color, f.ry);
}
/** Nappe d'eau rectangulaire animée */
function basin(f: Fr, x: number, y: number, z: number, w: number, d: number, color = WATER, calm = false) {
  f.p.water(rectWater(w, d, calm ? 0.03 : 0), f.X(x, z), f.base + y, f.Z(x, z), color, f.ry);
}
/** Filet d'eau qui tombe de `y1` à `y0`, large de `w`, et son écume sur la nappe (`edge` : distance au bord de la nappe) */
function fall(f: Fr, x: number, z: number, y1: number, y0: number, w: number, edge = 0.06, foam = 0.035, color = WATER) {
  f.p.water(fallWater(new THREE.CylinderGeometry(w * 0.5, w * 0.7, y1 - y0, 5, 1, true).translate(0, (y0 - y1) / 2, 0), 0, y0 - y1), f.X(x, z), f.base + y1, f.Z(x, z), DROP);
  f.p.water(splashWater(foam, 8), f.X(x, z), f.base + y0 + 0.003, f.Z(x, z), waterTint(color, edge));
}
/** Baigneur dans l'eau (nappe à la hauteur `y`) : épaules, tête, cheveux ou bonnet ; `up` : les bras levés */
function bather(f: Lean, x: number, y: number, z: number, ry: number, o: { cap?: number; up?: boolean; k?: number } = {}) {
  const m = mahinaLook(f.X(x, z), f.Z(x, z), 0xe8b894, undefined, undefined), h = Math.round(x * 50) + Math.round(z * 70) * 3 + Math.round(y * 30);
  const skin = m?.skin ?? SKIN[Math.floor(H(h, 1) * 4)], hair = o.cap ?? m?.hair ?? HAIR[Math.floor(H(h, 2) * 4)], g = f.sub(x, z, ry), k = o.k ?? 1;
  g.shell('b', 0.058 * k, 0.026 * k, 0.036 * k, 0, y - 0.004, 0, skin); g.shell('bt', 0.032 * k, 0.032 * k, 0.032 * k, 0, y + 0.024 * k, 0, skin);
  g.shell('b', 0.035 * k, 0.014 * k, 0.035 * k, 0, y + 0.05 * k, -0.002, hair);
  if (o.up) for (const s of [-1, 1]) g.shell('b', 0.014 * k, 0.05 * k, 0.014 * k, s * 0.036 * k, y + 0.016 * k, 0, skin, false, -s * 0.25);
}
/** Nageur de crawl qui file vers +x local : dos, maillot, bonnet, un bras qui sort de l'eau */
function swimmer(f: Lean, x: number, y: number, z: number, ry: number, cap: number, suit: number) {
  const g = f.sub(x, z, ry), skin = mahinaLook(f.X(x, z), f.Z(x, z), 0xe8b894, undefined, undefined)?.skin ?? SKIN[Math.floor(H(Math.round(x * 90), 4) * 4)];
  g.shell('b', 0.05, 0.012, 0.036, 0, y, 0, skin); g.shell('br', 0.04, 0.011, 0.034, -0.044, y, 0, suit); g.shell('b', 0.03, 0.022, 0.028, 0.042, y, 0, cap);
  g.box(0.05, 0.012, 0.012, 0.05, y + 0.014, 0.022, skin, false, 0.5);
}
/** Quelqu'un couché sur le dos, la tête vers -z local, à la hauteur `y` */
function lying(f: Lean, x: number, z: number, ry: number, y: number, suit: number) {
  const g = f.sub(x, z, ry), m = mahinaLook(f.X(x, z), f.Z(x, z), suit, undefined, undefined), h = Math.round(x * 50) + Math.round(z * 70);
  const skin = m?.skin ?? SKIN[Math.floor(H(h, 1) * 4)], hair = m?.hair ?? HAIR[Math.floor(H(h, 2) * 4)];
  for (const s of [-1, 1]) { g.shell('b', 0.02, 0.02, 0.075, s * 0.014, y, 0.068, skin); g.shell('b', 0.014, 0.014, 0.06, s * 0.037, y, 0.002, skin); }
  g.shell('b', 0.055, 0.026, 0.066, 0, y, 0, suit); g.shell('b', 0.032, 0.03, 0.032, 0, y + 0.004, -0.052, skin); g.shell('b', 0.034, 0.03, 0.012, 0, y + 0.004, -0.07, hair);
}
/** Chaise longue (tête vers -z local), son matelas ; quelqu'un dessus si `suit` */
function lounger(f: Lean, x: number, z: number, ry: number, c: number, frame: number, suit?: number) {
  const g = f.sub(x, z, ry);
  g.box(0.075, 0.01, 0.15, 0, 0.034, 0.03, c); g.add(new THREE.BoxGeometry(0.075, 0.01, 0.07), 0, 0.056, -0.072, c, false, 0, 0.6);
  for (const s of [-1, 1]) for (const d of [-0.04, 0.09]) g.shell('tb', 0.006, 0.034, 0.006, s * 0.032, 0, d, frame);
  if (suit !== undefined) lying(g, 0, 0.008, 0, 0.046, suit);
}
/** Arbre : tronc et deux houppes */
function tree(f: Fr, x: number, z: number, s: number, leaf = LEAF) {
  f.cyl(0.014 * s, 0.02 * s, 0.16 * s, 5, x, 0, z, C.darkwood);
  f.ball(0.11 * s, x, 0.22 * s, z, leaf, false, 1, 0.9, 1); f.ball(0.08 * s, x + 0.05 * s, 0.3 * s, z - 0.03 * s, dk(leaf, 1.08));
}
/** Pavés épars dans le rectangle [x0, x1] × [z0, z1], tons un peu mêlés */
function cobbles(f: Fr, x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, c: number, seed: number) {
  const w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (H(i + j * nx, seed) < 0.16) continue;
    const g = new THREE.PlaneGeometry(w * 0.86, d * 0.8).rotateX(-PI / 2);
    f.add(g, x0 + (i + 0.5 + (j % 2) * 0.3) * w, -0.003, z0 + (j + 0.5) * d, dk(c, 0.88 + H(i + j * nx, seed + 1) * 0.16));
  }
}

/** Cuve de bois cerclée, pleine d'eau chaude qui fume (nappe à `h` + 0,002) */
function tub(f: Lean, K: ModelKit, x: number, z: number, r: number, h: number) {
  f.cyl(r, r * 0.93, h, 14, x, 0, z, C.wood);
  for (const t of [0.18, 0.74]) f.wall(r * 0.97 + t * 0.012 + 0.004, r * 0.96 + t * 0.012, 0.012, 14, x, h * t, z, C.darkwood);
  pool(f, x, h + 0.002, z, r * 0.92, 14);
  f.wall(r * 1.015, r * 1.015, 0.014, 14, x, h - 0.012, z, dk(C.wood, 0.92));
  K.smoke(...f.w(x, h + 0.04, z), 0);
}

/** Moyen Âge : les étuves */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0x8a5a44, C.slate, 0x9a6a50][v], CLOTH = [0xc85a4e, 0x4a7ab0, 0x5a8a5a][v], RED = C.darkwood;
  f.box(1.5, 0.003, 0.62, -0.12, -0.009, 0.22, 0xcdb894); cobbles(f, -0.92, 0.7, -0.12, 0.56, 13, 6, 0xc4b8a4, 31);
  // la maison des étuves : soubassement de pierre, étage à colombages en encorbellement, toit de tuiles
  const bx = -0.3, bz = -0.62, W = 1.14, D = 0.5, zf = bz + D / 2, zu = zf + 0.032, xr = bx + W / 2;
  f.box(W, 0.27, D, bx, 0, bz, STONE);
  for (let k = 0; k < 20; k++) f.add(slab(0.05 + H(k, 11) * 0.03, 0.026, 0.006), bx - W / 2 + 0.05 + H(k, 12) * (W - 0.1), 0.03 + H(k, 13) * 0.2, zf + 0.002, dk(STONE, 0.86 + H(k, 14) * 0.2));
  f.box(W + 0.03, 0.24, D + 0.05, bx, 0.27, bz + 0.005, PLASTER);
  for (let k = 0; k < 14; k++) f.box(0.022, 0.018, 0.04, bx - W / 2 + 0.04 + k * 0.0815, 0.254, zf + 0.016, RED);
  for (const y of [0.27, 0.38, 0.494]) f.plate(W + 0.04, 0.018, 0.008, bx, y, zu, RED);
  for (let k = 0; k < 8; k++) f.plate(0.016, 0.24, 0.008, bx - W / 2 + 0.005 + k * ((W - 0.01) / 7), 0.27, zu, RED);
  for (const [x, s] of [[-0.49, 1], [-0.16, -1], [0.16, 1], [0.49, -1]]) f.add(new THREE.BoxGeometry(0.012, 0.15, 0.006), bx + x, 0.325, zu, RED, false, s * 0.8);
  for (const s of [-1, 1]) for (const z of [-0.24, 0, 0.24]) f.box(0.008, 0.24, 0.016, bx + s * (W / 2 + 0.017), 0.27, bz + z, RED);
  for (const s of [-1, 1]) f.box(0.008, 0.018, D + 0.05, bx + s * (W / 2 + 0.017), 0.38, bz, RED);
  tiledRoof(p, f.X(bx, bz), 0.012 + 0.51, f.Z(bx, bz), W + 0.07, D + 0.1, 0.33, ROOF, PLASTER, 0, 8);
  for (const s of [-1, 1]) { f.box(0.006, 0.24, 0.016, bx + s * (W / 2 + 0.038), 0.52, bz, RED); f.box(0.006, 0.014, 0.34, bx + s * (W / 2 + 0.038), 0.64, bz, RED); }
  for (const x of [-0.36, 0.34]) dormer(f, bx + x, 0.57, zf - 0.005, 0.17, PLASTER, dk(ROOF, 0.9), 0xffd68a);
  // le lanternon à claire-voie sur le faîte, d'où sort la vapeur de la grande salle, et son fanion
  f.box(0.2, 0.09, 0.14, bx, 0.8, bz, dk(RED, 0.7)); for (let k = 0; k < 6; k++) f.box(0.016, 0.09, 0.15, bx - 0.09 + k * 0.036, 0.8, bz, C.wood);
  f.gable(0.25, 0.08, 0.2, bx, 0.89, bz, dk(ROOF, 0.9)); K.smoke(...f.w(bx, 0.95, bz), 0);
  f.cyl(0.004, 0.004, 0.17, 4, bx + 0.12, 0.95, bz, RED); f.box(0.075, 0.05, 0.004, bx + 0.16, 1.065, bz, TEAM_FLAG);
  // la porte cintrée, les fenêtres embuées du bas, celles de l'étage et leurs jardinières, la lanterne
  f.plate(0.13, 0.15, 0.008, bx, 0, zf + 0.002, C.door); f.add(new THREE.CylinderGeometry(0.065, 0.065, 0.008, 9, 1, false, -PI / 2, PI).rotateX(PI / 2), bx, 0.162, zf + 0.002, C.door);
  for (let k = 0; k < 7; k++) { const a = PI * (0.06 + k * 0.147); f.plate(0.026, 0.024, 0.012, bx + Math.cos(a) * 0.082, 0.15 + Math.sin(a) * 0.082 - 0.01, zf + 0.004, dk(STONE, 0.92)); }
  f.box(0.2, 0.016, 0.06, bx, -0.004, zf + 0.035, dk(STONE, 1.05)); lantern(p, f.X(bx + 0.115, zf + 0.03), 0.012 + 0.23, f.Z(bx + 0.115, zf + 0.03));
  for (const x of [-0.42, -0.24, 0.26, 0.44]) { f.plate(0.07, 0.08, 0.006, bx + x, 0.09, zf + 0.002, 0xffc870, true); f.plate(0.005, 0.08, 0.009, bx + x, 0.09, zf + 0.003, RED); f.plate(0.07, 0.005, 0.009, bx + x, 0.128, zf + 0.003, RED); f.plate(0.092, 0.012, 0.018, bx + x, 0.078, zf + 0.006, dk(STONE, 0.86)); }
  for (const x of [-0.325, 0, 0.325]) { f.plate(0.07, 0.076, 0.006, bx + x, 0.4, zu + 0.004, x ? C.win : 0xffd68a, true); f.plate(0.004, 0.076, 0.008, bx + x, 0.4, zu + 0.006, RED); f.box(0.09, 0.024, 0.03, bx + x, 0.375, zu + 0.018, RED); flowers(f, bx + x, 0.404, zu + 0.018, 4, 0.08, 51 + Math.round(x * 10)); }
  for (const x of [-0.36, -0.1, 0.16, 0.4]) { f.box(0.07, 0.08, 0.006, bx + x, 0.36, bz - D / 2 - 0.022, C.win, true); if (x < 0.4) f.box(0.07, 0.07, 0.006, bx + x, 0.1, bz - D / 2 - 0.002, 0xffc870, true); }
  for (let k = 0; k < 8; k++) f.shell('rlbf', 0.016, 0.24, 0.008, bx - W / 2 + 0.005 + k * ((W - 0.01) / 7), 0.27, bz - D / 2 - 0.022, RED); for (const y of [0.27, 0.494]) f.shell('rlbf', W + 0.04, 0.018, 0.008, bx, y, bz - D / 2 - 0.022, RED);
  // l'enseigne à la cuve pendue à sa potence, qui se balance
  f.box(0.012, 0.012, 0.15, xr - 0.03, 0.47, zu + 0.075, IRON);
  {
    const piv = f.w(xr - 0.03, 0.465, zu + 0.12), g = f.on((K.swing ?? K.sway)(piv, [1, 0, 0], 0.12, 0.7), piv);
    g.box(0.01, 0.085, 0.11, xr - 0.03, 0.36, zu + 0.12, [0x2a4a6a, 0x8a2a24, 0x3a5a2a][v]); g.box(0.014, 0.03, 0.06, xr - 0.03, 0.375, zu + 0.12, C.wood);
    for (const d of [-0.016, 0.004, 0.022]) g.box(0.014, 0.02, 0.005, xr - 0.03, 0.41, zu + 0.12 + d, C.white);
  }
  // l'auvent rayé de la façade, le banc de ceux qui attendent leur tour, serviette sur l'épaule
  for (let k = 0; k < 6; k++) f.add(new THREE.BoxGeometry(0.072, 0.008, 0.17), bx - 0.56 + 0.036 + k * 0.072, 0.232, zf + 0.09, k % 2 ? C.white : CLOTH, false, 0, 0.32);
  for (const x of [-0.545, -0.15]) f.plate(0.012, 0.21, 0.012, bx + x, 0, zf + 0.16, RED);
  f.box(0.36, 0.014, 0.06, bx - 0.36, 0.046, zf + 0.05, C.wood); for (const s of [-0.15, 0.15]) f.box(0.014, 0.046, 0.05, bx - 0.36 + s, 0, zf + 0.05, RED);
  for (const [x, c] of [[-0.45, 0xb8443a], [-0.35, 0x3a5a9a], [-0.25, 0x8a7a3a]]) sitter(K, f, bx + x, zf + 0.056, 0, c, { y: 0.06, legs: 0x5a4a3a });
  // la chaufferie : le four de pierre et sa gueule rouge, le chaudron de cuivre qui bout, l'appentis, la haute cheminée
  const ox = 0.62, oz = -0.4;
  f.box(0.5, 0.3, 0.02, 0.66, 0, -0.9, STONE); f.box(0.02, 0.27, 0.34, 0.92, 0, -0.74, STONE);
  for (const x of [0.4, 0.92]) f.box(0.024, 0.27, 0.024, x, 0, -0.56, RED);
  for (let k = 0; k < 6; k++) { const z = -0.9 + k * 0.074; f.add(new THREE.BoxGeometry(0.6, 0.012, 0.082), 0.66, 0.345 - (z + 0.9) * 0.18 + (k % 2) * 0.003, z, dk(ROOF, 0.86 + (k % 2) * 0.1), false, 0, 0.18); }
  f.box(0.13, 0.96, 0.13, 0.84, 0, -0.86, dk(STONE, 0.95)); f.box(0.16, 0.03, 0.16, 0.84, 0.95, -0.86, dk(STONE, 0.8)); K.smoke(...f.w(0.84, 1.03, -0.86), 1);
  f.cyl(0.17, 0.185, 0.15, 10, ox, 0, oz, STONE); f.cyl(0.18, 0.18, 0.02, 10, ox, 0.14, oz, dk(STONE, 0.85));
  f.box(0.1, 0.08, 0.02, ox, 0.012, oz + 0.175, 0x3a2a22); f.box(0.075, 0.055, 0.006, ox, 0.016, oz + 0.187, 0xff8040, true);
  f.cyl(0.15, 0.11, 0.12, 12, ox, 0.16, oz, 0xc8743a); pool(f, ox, 0.282, oz, 0.138, 12, WATER, true); f.add(new THREE.TorusGeometry(0.147, 0.009, 3, 10).rotateX(PI / 2), ox, 0.284, oz, 0xe09050);
  K.smoke(...f.w(ox, 0.32, oz), 0);
  mason(K, f, ox + 0.05, oz + 0.33, PI - 0.15, 0x8a5a3a, 0.4, 0, 'none');
  for (let k = 0; k < 9; k++) f.add(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 6).rotateX(PI / 2), 0.86 + (k % 3) * 0.045 - (k > 5 ? 0 : k > 2 ? 0.01 : 0), 0.024 + Math.floor(k / 3) * 0.041, -0.24, dk(C.wood, 0.75 + H(k, 21) * 0.35));
  // la gouttière de bois sur ses chevalets : du chaudron, elle passe devant la façade et verse dans chaque cuve
  const gz = 0.02, trough = (x0: number, x1: number, y0: number, y1: number) => {
    const L = Math.abs(x1 - x0), a = Math.atan2(y0 - y1, x1 - x0) * -1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    f.add(new THREE.BoxGeometry(L, 0.008, 0.044), cx, cy, gz, C.wood, false, a); for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(L, 0.024, 0.007), cx, cy + 0.01, gz + s * 0.022, dk(C.wood, 0.88), false, a);
    f.p.water(rectWater(L, 0.036, 0.03), f.X(cx, gz), f.base + cy + 0.015, f.Z(cx, gz), 0x6ab4cc, 0, a);
  };
  trough(-0.72, 0.6, 0.2, 0.25);
  f.box(0.044, 0.008, 0.3, 0.6, 0.262, -0.115, C.wood); for (const s of [-1, 1]) f.box(0.007, 0.024, 0.3, 0.6 + s * 0.022, 0.262, -0.115, dk(C.wood, 0.88)); basin(f, 0.6, 0.279, -0.115, 0.036, 0.3, 0x6ab4cc, true);
  for (const x of [-0.42, 0.13, 0.58]) { const h = 0.225 + (x + 0.06) * 0.038 - 0.006; for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.012, h + 0.01, 0.012), x, h / 2, gz + s * 0.03, RED, false, 0, s * -0.14); f.box(0.014, 0.012, 0.08, x, h * 0.6, gz, RED); }
  for (const x of [-0.42, 0.13, 0.58]) lantern(p, f.X(x, gz + 0.06), 0.012 + 0.13, f.Z(x, gz + 0.06));
  // les trois cuves : la tablée qui dîne dans l'eau, le couple, celui qu'on rince à grande eau
  const TUBS: [number, number, number][] = [[-0.66, 0.19, 0.145], [-0.13, 0.24, 0.195], [0.37, 0.185, 0.14]];
  for (const [x, z, r] of TUBS) { tub(f, K, x, z, r, 0.105); const y = 0.225 + (x + 0.06) * 0.038; f.box(0.018, 0.012, 0.03, x, y - 0.006, gz + 0.036, C.darkwood); fall(f, x, gz + 0.052, y - 0.002, 0.108, 0.014, r * 0.92 - (z - gz - 0.052), 0.03); }
  bather(f, -0.72, 0.107, 0.2, 1.2); bather(f, -0.6, 0.107, 0.21, -1.2);
  bather(f, -0.24, 0.107, 0.23, 0.9); bather(f, -0.13, 0.107, 0.33, PI); bather(f, -0.01, 0.107, 0.25, -1.2, { up: true });
  f.box(0.4, 0.01, 0.06, -0.13, 0.118, 0.265, dk(C.wood, 1.1)); f.cyl(0.026, 0.026, 0.005, 8, -0.17, 0.128, 0.265, 0xd8d0c0); f.ball(0.018, -0.17, 0.142, 0.265, 0xb8743a, false, 1.2, 0.7, 1);
  for (const x of [-0.24, -0.06]) { f.cyl(0.01, 0.01, 0.024, 6, x, 0.128, 0.268, 0xc8a070); f.cyl(0.008, 0.008, 0.004, 6, x, 0.152, 0.268, C.white); } f.box(0.03, 0.018, 0.022, -0.11, 0.128, 0.27, 0xf2c84b);
  // les habits laissés sur le tabouret, les savons et la brosse
  f.cyl(0.036, 0.03, 0.05, 7, 0.14, 0, 0.36, C.wood); for (const [y, c, r] of [[0.05, 0x3a5a7a, 0.2], [0.064, 0xb8443a, -0.3], [0.078, C.white, 0.5]]) f.box(0.05, 0.014, 0.04, 0.14, y, 0.36, c, false, 0, r);
  f.box(0.07, 0.018, 0.05, -0.4, 0, 0.38, C.darkwood); for (const [x, c] of [[-0.418, 0xe8d6a0], [-0.396, 0xc8d8a8], [-0.376, 0xf0c8c0]]) f.box(0.016, 0.012, 0.03, x, 0.018, 0.38, c);
  bather(f, 0.37, 0.107, 0.2, 0.2, { up: true });
  f.box(0.07, 0.07, 0.06, 0.55, 0, 0.23, C.wood); person(f, 0.55, 0.23, -PI / 2, 0xa84a5a, { y: 0.07, arms: 'front', legs: 0x8a3a4a });
  f.add(new THREE.CylinderGeometry(0.024, 0.019, 0.04, 8).rotateZ(1.9), 0.455, 0.2, 0.23, C.darkwood); fall(f, 0.425, 0.222, 0.195, 0.115, 0.016, 0.08, 0.022);
  // le puits à balancier, son contrepoids, le seau qui remonte ; le porteur d'eau et sa palanche
  f.cyl(0.075, 0.085, 0.08, 10, 0.8, 0, 0.32, STONE); f.cyl(0.082, 0.082, 0.014, 10, 0.8, 0.072, 0.32, dk(STONE, 0.86)); pool(f, 0.8, 0.088, 0.32, 0.055, 10, 0x3f88a8, true);
  f.box(0.022, 0.34, 0.022, 0.8, 0, 0.08, RED); for (const s of [-1, 1]) f.box(0.01, 0.06, 0.02, 0.8 + s * 0.016, 0.32, 0.08, RED);
  f.tube([0.8, 0.25, -0.12], [0.8, 0.46, 0.33], 0.009, C.wood); f.ball(0.036, 0.8, 0.235, -0.11, dk(STONE, 0.75));
  f.tube([0.8, 0.455, 0.32], [0.8, 0.21, 0.32], 0.0025, 0xcdb98a, false, 3); f.cyl(0.024, 0.019, 0.04, 8, 0.8, 0.17, 0.32, C.wood);
  person(f, 0.63, 0.42, -2.4, 0x7a6a4a, { legs: 0x5a4a3a }); { const g = f.sub(0.63, 0.42, -2.4); g.box(0.26, 0.01, 0.014, 0, 0.142, -0.012, C.darkwood); for (const s of [-1, 1]) { g.box(0.003, 0.07, 0.003, s * 0.12, 0.072, -0.012, 0xcdb98a); g.cyl(0.026, 0.02, 0.04, 8, s * 0.12, 0.034, -0.012, C.wood); } }
  // le linge qui sèche au vent, la lavandière au battoir, son baquet et sa corbeille
  for (const x of [-0.9, -0.34]) f.box(0.016, 0.3, 0.016, x, 0, 0.66, RED); f.box(0.56, 0.005, 0.005, -0.62, 0.285, 0.66, 0xc9b48a);
  { const piv = f.w(-0.62, 0.286, 0.66), g = f.on(K.sway(piv, [1, 0, 0], 0.26, 1.2), piv); for (const [x, w, h, c] of [[-0.82, 0.1, 0.13, C.white], [-0.69, 0.11, 0.1, CLOTH], [-0.55, 0.12, 0.14, C.white], [-0.42, 0.08, 0.1, 0xe8d6a0]]) g.box(w, h, 0.005, x, 0.286 - h, 0.66, c); }
  f.cyl(0.07, 0.06, 0.05, 10, -0.6, 0, 0.84, C.wood); pool(f, -0.6, 0.052, 0.84, 0.062, 10, 0x7ab8cc); f.add(new THREE.BoxGeometry(0.07, 0.006, 0.09), -0.6, 0.07, 0.86, dk(C.wood, 1.1), false, 0, 0.35); f.box(0.05, 0.014, 0.04, -0.6, 0.078, 0.865, C.white);
  mason(K, f, -0.6, 0.94, PI, 0x5a7a9a, 1.9, 0, 'none'); f.cyl(0.04, 0.032, 0.04, 8, -0.75, 0, 0.88, 0xc8a868); for (let k = 0; k < 3; k++) f.ball(0.022, -0.765 + k * 0.016, 0.044, 0.875 + (k % 2) * 0.012, k === 1 ? CLOTH : C.white);
  // le crieur : « les bains sont chauds ! » ; un gamin qui file avec les braies d'un baigneur, des oies ; le carré d'herbes à infuser, le chien au tiède
  person(f, 0.12, 0.8, 0.35, CLOTH, { arms: 'one', hat: 'brim', hatColor: 0x4a3426, legs: 0x3a3a48 }); f.add(new THREE.ConeGeometry(0.022, 0.07, 7).rotateX(-PI / 2), 0.13, 0.17, 0.865, C.gold, false, 0, 0, 0.35);
  person(f, 0.29, 0.86, -0.9, 0x6a8a5a, { arms: 'up', legs: 0x5a4a3a }); { const g = f.sub(0.29, 0.86, -0.9); g.box(0.075, 0.02, 0.03, 0, 0.21, 0, CLOTH); for (const s of [-1, 1]) g.box(0.026, 0.05, 0.02, s * 0.03, 0.165, -0.02, CLOTH, false, s * 0.3); }
  for (const [x, z, r] of [[-0.1, 0.72, 0.4], [-0.18, 0.8, 0.1], [-0.05, 0.86, 0.7]]) { const g = f.sub(x, z, r); g.box(0.05, 0.03, 0.03, 0, 0.014, 0, C.white); g.box(0.01, 0.04, 0.01, 0.026, 0.034, 0, C.white); g.box(0.02, 0.014, 0.014, 0.032, 0.07, 0, C.white); g.box(0.012, 0.006, 0.008, 0.046, 0.072, 0, 0xf2a03c); }
  f.box(0.36, 0.02, 0.24, 0.74, -0.008, 0.76, 0x7a5a40); for (const s of [-1, 1]) { f.box(0.38, 0.026, 0.012, 0.74, -0.004, 0.76 + s * 0.125, RED); f.box(0.012, 0.026, 0.25, 0.74 + s * 0.185, -0.004, 0.76, RED); }
  for (let j = 0; j < 3; j++) for (let k = 0; k < 5; k++) { f.ball(0.024, 0.61 + k * 0.066, 0.028, 0.69 + j * 0.072, [0x6a9a48, 0x8aa86a, 0x5a8a5a][j], false, 1, 1.2, 1); if (j !== 1) f.ball(0.011, 0.61 + k * 0.066, 0.06, 0.69 + j * 0.072, j ? 0xf2e08a : 0xb08ad8); }
  dog(f, 0.44, 0.42, 2.2); for (const [x, z] of [[-0.93, -0.2], [-0.94, 0.0], [0.94, 0.55]]) f.ball(0.05, x, 0.03, z, LEAF, false, 1, 0.8, 1);
  if (K.far) far2(K.far(), ROOF, CLOTH, TUBS);
}
function far2(q: Parts, ROOF: number, CLOTH: number, TUBS: [number, number, number][]) {
  const f = new Lean(q);
  f.box(1.5, 0.003, 0.7, -0.12, -0.009, 0.25, 0xc4b8a4);
  f.box(1.14, 0.27, 0.5, -0.3, 0, -0.62, STONE); f.box(1.17, 0.24, 0.55, -0.3, 0.27, -0.615, PLASTER); f.gable(1.26, 0.34, 0.66, -0.3, 0.51, -0.62, ROOF);
  for (const y of [0.27, 0.38, 0.494]) f.box(1.18, 0.02, 0.006, -0.3, y, -0.338, C.darkwood); for (let k = 0; k < 8; k++) f.box(0.018, 0.24, 0.006, -0.865 + k * 0.1614, 0.27, -0.338, C.darkwood);
  for (const x of [-0.72, -0.54, -0.04, 0.14]) f.box(0.07, 0.08, 0.006, x, 0.09, -0.366, 0xffc870, true); for (const x of [-0.625, -0.3, 0.025]) f.box(0.07, 0.076, 0.006, x, 0.4, -0.334, C.win, true);
  f.box(0.13, 0.2, 0.01, -0.3, 0, -0.366, C.door); f.box(0.2, 0.09, 0.15, -0.3, 0.8, -0.62, C.wood); f.gable(0.25, 0.08, 0.2, -0.3, 0.89, -0.62, dk(ROOF, 0.9));
  for (const x of [-0.66, 0.04]) { f.box(0.09, 0.09, 0.17, x, 0.57, -0.455, PLASTER); f.sub(x, -0.45, PI / 2).gable(0.2, 0.05, 0.12, 0, 0.658, 0, dk(ROOF, 0.9)); }
  f.box(0.52, 0.3, 0.36, 0.66, 0, -0.73, STONE); f.add(new THREE.BoxGeometry(0.6, 0.016, 0.46), 0.66, 0.33, -0.72, ROOF, false, 0, 0.18); f.box(0.14, 0.97, 0.14, 0.84, 0, -0.86, dk(STONE, 0.93));
  f.cyl(0.17, 0.185, 0.16, 8, 0.62, 0, -0.4, STONE); f.cyl(0.15, 0.12, 0.12, 8, 0.62, 0.16, -0.4, 0xc8743a); f.box(0.075, 0.055, 0.006, 0.62, 0.016, -0.212, 0xff8040, true);
  f.box(0.43, 0.012, 0.17, -0.64, 0.232, -0.28, CLOTH); f.box(1.32, 0.03, 0.05, -0.06, 0.21, 0.02, C.wood);
  for (const [x, z, r] of TUBS) { f.cyl(r, r * 0.93, 0.105, 9, x, 0, z, C.wood); pool(f, x, 0.107, z, r * 0.88, 9); f.box(0.05, 0.05, 0.05, x - r * 0.4, 0.1, z, 0xc89870); f.box(0.05, 0.05, 0.05, x + r * 0.4, 0.1, z + 0.02, 0xe8b894); }
  f.cyl(0.08, 0.085, 0.086, 7, 0.8, 0, 0.32, STONE); f.box(0.022, 0.34, 0.022, 0.8, 0, 0.08, C.darkwood);
  f.box(0.52, 0.12, 0.006, -0.62, 0.16, 0.66, C.white); for (const [x, z, c] of [[-0.75, -0.3, 0xb8443a], [-0.6, -0.3, 0x3a5a9a], [0.63, 0.42, 0x7a6a4a], [-0.6, 0.94, 0x5a7a9a], [0.12, 0.8, CLOTH], [0.67, -0.07, 0x8a5a3a]]) blob(f, x, z, 0.06, c);
  f.box(0.38, 0.04, 0.25, 0.74, 0, 0.76, 0x6a8a4a);
}

/** Grande fenêtre cintrée allumée la nuit, ses petits bois et sa clé, sur une façade tournée vers +z */
function archWin(f: Lean, x: number, y: number, z: number, w: number, h: number, frame: number, lit: number) {
  f.box(w, h, 0.006, x, y, z, lit, true); f.add(new THREE.CircleGeometry(w / 2, 8, 0, PI), x, y + h, z + 0.003, lit, true);
  for (const u of [-w / 6, w / 6]) f.box(0.005, h + w * 0.4, 0.008, x + u, y, z + 0.001, frame); f.box(w, 0.005, 0.008, x, y + h * 0.5, z + 0.001, frame); f.box(w, 0.006, 0.008, x, y + h - 0.003, z + 0.001, frame);
  f.add(new THREE.RingGeometry(w / 2, w / 2 + 0.014, 8, 1, 0, PI), x, y + h, z + 0.004, frame); f.box(w + 0.03, 0.012, 0.014, x, y - 0.012, z + 0.004, frame);
}

/** Âge industriel : la piscine municipale */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BRICK = [0xb4685c, 0xa86048, 0xb87a5c][v], TOWN = [0x2f5a8a, 0x3f6a4a, 0x8a3a34][v], STRIPE = [0x3a6ab8, 0x4a8a5a, 0xc85a4e][v], TILE = 0xe4ded2;
  f.box(1.94, 0.004, 1.2, 0, -0.008, 0.36, 0xd0c8ba); for (let k = 1; k < 10; k++) f.box(1.94, 0.005, 0.003, 0, -0.008, -0.24 + k * 0.12, dk(0xd0c8ba, 0.9));
  // la halle des bains : brique, cordons de pierre, grandes baies cintrées, toit d'ardoise coiffé de sa verrière
  const bx = -0.2, bz = -0.64, W = 1.46, D = 0.5, zf = bz + D / 2;
  f.box(W, 0.46, D, bx, 0, bz, BRICK); f.box(W + 0.02, 0.05, D + 0.02, bx, 0, bz, STONE);
  for (const y of [0.33, 0.44]) f.box(W + 0.02, y > 0.4 ? 0.03 : 0.018, D + 0.02, bx, y, bz, C.cream);
  for (let k = 0; k < 26; k++) f.add(slab(0.05, 0.016, 0.004), bx - W / 2 + 0.05 + H(k, 31) * (W - 0.1), 0.07 + Math.floor(H(k, 32) * 15) * 0.024, zf + 0.001, dk(BRICK, 0.86 + H(k, 33) * 0.2));
  tiledRoof(p, f.X(bx, bz), 0.012 + 0.47, f.Z(bx, bz), W + 0.03, D + 0.03, 0.19, C.slate, BRICK, 0, 6);
  f.box(0.98, 0.1, 0.18, bx, 0.6, bz, 0xffe8b8, true); for (let k = 0; k < 11; k++) f.box(0.01, 0.105, 0.19, bx - 0.49 + k * 0.098, 0.6, bz, WHITE); f.gable(1.02, 0.07, 0.23, bx, 0.7, bz, 0x8fb0b8);
  for (const x of [-0.6, -0.4, 0.4, 0.6]) archWin(f, bx + x, 0.09, zf + 0.004, 0.13, 0.16, C.cream, 0xffe2b0);
  for (const x of [-0.55, -0.2, 0.2, 0.55]) f.box(0.12, 0.2, 0.006, bx + x, 0.1, bz - D / 2 - 0.002, C.win, true);
  for (const x of [-0.71, -0.375, 0, 0.375, 0.71]) f.shell('f', 0.05, 0.44, 0.03, bx + x, 0, bz - D / 2 - 0.012, dk(BRICK, 0.92));
  // le corps d'entrée : deux portes, celle des dames et celle des messieurs, le fronton, l'horloge, l'enseigne aux lettres d'or
  f.box(0.5, 0.56, 0.08, bx, 0, zf + 0.03, dk(BRICK, 1.06)); f.box(0.53, 0.03, 0.1, bx, 0.44, zf + 0.032, C.cream); f.gable(0.56, 0.12, 0.13, bx, 0.56, zf + 0.02, C.cream);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) f.plate(0.03 + (k % 2) * 0.014, 0.05, 0.006, bx + s * 0.232, 0.02 + k * 0.055, zf + 0.072, k % 2 ? C.cream : dk(C.cream, 0.92));
  for (const [s, c] of [[-1, 0xc87a9a], [1, TOWN]]) { f.plate(0.1, 0.19, 0.008, bx + s * 0.11, 0, zf + 0.072, c); f.add(new THREE.CircleGeometry(0.05, 8, 0, PI), bx + s * 0.11, 0.19, zf + 0.077, LIT, true); f.plate(0.004, 0.19, 0.01, bx + s * 0.11, 0, zf + 0.073, dk(c, 0.7)); f.box(0.13, 0.014, 0.05, bx + s * 0.11, -0.004, zf + 0.09, STONE); f.ball(0.013, bx + s * 0.11, 0.268, zf + 0.078, c, false, 1, 1, 0.4); }
  f.plate(0.4, 0.05, 0.008, bx, 0.335, zf + 0.074, TOWN); for (let k = 0; k < 8; k++) f.plate(0.026, 0.028, 0.004, bx - 0.154 + k * 0.044, 0.346, zf + 0.08, C.gold);
  f.add(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 14).rotateX(PI / 2), bx, 0.51, zf + 0.074, C.cream); f.add(new THREE.CircleGeometry(0.043, 14), bx, 0.51, zf + 0.082, 0xfff4d8, true); f.plate(0.005, 0.03, 0.003, bx, 0.51, zf + 0.084, 0x2a2a30); f.plate(0.022, 0.005, 0.003, bx + 0.01, 0.508, zf + 0.084, 0x2a2a30);
  f.cyl(0.004, 0.004, 0.16, 4, bx, 0.67, zf + 0.02, IRON); f.plate(0.08, 0.05, 0.004, bx + 0.042, 0.775, zf + 0.02, TEAM_FLAG);
  // la chaufferie : la haute cheminée, la chaudière à la gueule rouge, la pompe et son grand volant, le chauffeur et son charbon
  for (const [y, r] of [[0, 0.088], [0.35, 0.076], [0.7, 0.066]]) f.cyl(r - 0.01, r, 0.36, 10, 0.84, y, -0.84, dk(BRICK, 0.9)); f.cyl(0.074, 0.066, 0.05, 10, 0.84, 1.04, -0.84, C.cream); f.cyl(0.094, 0.1, 0.05, 10, 0.84, 0, -0.84, STONE); K.smoke(...f.w(0.84, 1.13, -0.84), 2);
  f.box(0.4, 0.014, 0.34, 0.75, 0.32, -0.54, 0x6a7078); for (let k = 0; k < 7; k++) f.box(0.012, 0.01, 0.34, 0.58 + k * 0.057, 0.334, -0.54, 0x7a828a); for (const x of [0.58, 0.93]) f.cyl(0.009, 0.009, 0.32, 5, x, 0, -0.39, IRON);
  f.add(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12).rotateX(PI / 2), 0.67, 0.13, -0.52, 0x4a4e56); for (const z of [-0.6, -0.48]) f.add(new THREE.CylinderGeometry(0.094, 0.094, 0.012, 12).rotateX(PI / 2), 0.67, 0.13, z, C.gold);
  f.box(0.07, 0.05, 0.01, 0.67, 0.075, -0.386, 0x2a2a2e); f.box(0.055, 0.036, 0.004, 0.67, 0.082, -0.379, 0xff8040, true); f.cyl(0.02, 0.02, 0.2, 7, 0.67, 0.21, -0.54, IRON); f.cone(0.034, 0.03, 7, 0.67, 0.41, -0.54, IRON);
  f.box(0.1, 0.05, 0.16, 0.87, 0, -0.5, 0x3f5a4a); f.cyl(0.03, 0.03, 0.09, 8, 0.87, 0.05, -0.56, 0x3f5a4a); f.tube([0.87, 0.12, -0.56], [0.87, 0.12, -0.44], 0.006, C.metal); f.tube([0.87, 0.1, -0.6], [0.72, 0.1, -0.62], 0.01, C.metal);
  { const piv = f.w(0.87, 0.12, -0.36), g = f.on(K.turn(piv, [0, 0, 1], 2.1), piv); g.add(new THREE.TorusGeometry(0.098, 0.011, 4, 16), 0.87, 0.12, -0.36, 0xa83a30); for (let k = 0; k < 3; k++) g.add(new THREE.BoxGeometry(0.19, 0.01, 0.008), 0.87, 0.12, -0.36, 0xa83a30, false, (k * PI) / 3); g.add(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8).rotateX(PI / 2), 0.87, 0.12, -0.36, C.gold); }
  for (const [x, z, r] of [[0.66, -0.16, 0.05], [0.71, -0.13, 0.036], [0.62, -0.12, 0.034]]) f.ball(r, x, 0.012, z, 0x2e2e34, false, 1.3, 0.8, 1.1); mason(K, f, 0.76, -0.24, PI + 0.7, 0x5a5a60, 0.6, 0, 'cap', 0x2a2a30);
  // le tuyau qui mène l'eau chaude au bassin
  for (const [a, b] of [[[0.6, 0.02, -0.42], [0.6, 0.02, 0.06]], [[0.6, 0.014, 0.06], [0.6, 0.096, 0.06]], [[0.61, 0.09, 0.06], [0.44, 0.09, 0.06]]] as [V3, V3][]) f.tube(a, b, 0.011, 0xb87a3a);
  f.add(new THREE.TorusGeometry(0.022, 0.005, 3, 8).rotateX(PI / 2), 0.6, 0.112, 0.06, 0xa83a30);
  // le bassin de la course : margelle de pierre et liseré de faïence, lignes de flotteurs, nageurs, plots
  const px = -0.12, pz = 0.27, pw = 1.14, pd = 0.54, y = 0.062;
  for (const s of [-1, 1]) { f.box(pw + 0.12, 0.066, 0.06, px, 0, pz + s * (pd / 2 + 0.03), TILE); f.box(0.06, 0.066, pd, px + s * (pw / 2 + 0.03), 0, pz, TILE); f.box(pw, 0.004, 0.012, px, 0.066, pz + s * (pd / 2 + 0.01), STRIPE); }
  basin(f, px, y - 0.012, pz, pw, pd, 0x52aed0); fall(f, 0.442, 0.06, 0.09, 0.05, 0.02, 0.03, 0.03, 0x52aed0);
  for (let k = 1; k < 4; k++) for (let i = 0; i < 12; i++) f.add(slab(0.07, 0.012, 0.012), px - pw / 2 + 0.06 + i * 0.0925, 0.054, pz - pd / 2 + (k * pd) / 4, (i + k) % 2 ? 0xd84a3e : C.white);
  ([[0.12, 0xd84a3e, 0x2a3a6a], [-0.12, 0xf2c23a, 0x6a2a3a], [0.24, 0x3a6ab8, 0x2a2a30], [-0.02, C.white, 0x3a5a3a]] as number[][]).forEach(([x, cap, suit], k) => { const z = pz - pd / 2 + ((k + 0.5) * pd) / 4; swimmer(f, x, 0.048, z, 0, cap, suit); f.p.water(splashWater(0.035, 8), f.X(x - 0.09, z), f.base + 0.054, f.Z(x - 0.09, z), waterTint(0x52aed0, 0.06)); });
  for (let k = 0; k < 4; k++) { const z = pz - pd / 2 + ((k + 0.5) * pd) / 4; f.box(0.05, 0.03, 0.06, px - pw / 2 - 0.03, 0.066, z, C.white); f.box(0.052, 0.012, 0.03, px - pw / 2 - 0.03, 0.074, z, STRIPE); }
  // le plongeoir de fer : deux plates-formes, l'échelle, le tremplin où rebondit le plongeur, celui qui n'ose pas
  for (const z of [pz - 0.05, pz + 0.05]) for (const x of [0.68, 0.76]) f.box(0.014, 0.5, 0.014, x, 0, z, TOWN); f.box(0.16, 0.014, 0.14, 0.7, 0.48, pz, C.wood); f.box(0.1, 0.012, 0.12, 0.72, 0.25, pz, C.wood);
  for (const z of [-0.065, 0.065]) { f.box(0.15, 0.007, 0.007, 0.7, 0.58, pz + z, WHITE); for (const x of [0.63, 0.77]) f.box(0.006, 0.1, 0.006, x, 0.49, pz + z, WHITE); }
  for (let k = 0; k < 9; k++) f.box(0.006, 0.006, 0.07, 0.77, 0.04 + k * 0.05, pz, WHITE); for (const z of [-0.036, 0.036]) f.box(0.006, 0.5, 0.006, 0.77, 0, pz + z, WHITE);
  person(f, 0.68, pz, -PI / 2, 0x2a3a6a, { y: 0.494, legs: 0xe8b894 }); f.box(0.26, 0.01, 0.07, 0.56, 0.258, pz, dk(C.wood, 1.15));
  { const dx = 0.46, sh = f.w(dx, 0.27, pz), draw = (q: Parts) => person(f.on(q, [0, 0, 0]), dx, pz, -PI / 2, STRIPE, { y: 0.27, arms: 'up', legs: 0xe8b894 }); if (K.fan) K.fan(draw, sh, [0, 0, 1], 0.05, 1.3, 0.2, 0.035); else draw(p); }
  // les cabines rayées et leur baigneur qui en sort, la leçon de natation à la perche, la bouée
  for (let k = 0; k < 6; k++) { const z = -0.2 + k * 0.135, c = k % 2 ? STRIPE : WHITE, d = k % 2 ? WHITE : STRIPE; f.box(0.11, 0.19, 0.12, -0.915, 0, z, c); for (const u of [-0.036, 0.036]) f.box(0.114, 0.19, 0.018, -0.914, 0, z + u, d); f.sub(-0.915, z, PI / 2).gable(0.125, 0.045, 0.135, 0, 0.19, 0, k % 2 ? d : c); f.box(0.004, 0.14, 0.05, -0.858, 0, z, k === 3 ? 0x2a2420 : dk(d, 0.92)); }
  person(f, -0.82, 0.21, PI / 2, STRIPE, { arms: 'one', legs: 0xe8b894 }); f.box(0.05, 0.14, 0.004, -0.845, 0, 0.27, dk(WHITE, 0.92), false, 0, 0.9);
  person(f, -0.42, 0.63, PI - 0.5, 0x2a2a30, { arms: 'front', hat: 'cap', hatColor: TOWN, y: 0.066 }); f.tube([-0.44, 0.19, 0.59], [-0.5, 0.3, 0.42], 0.004, C.wood); f.tube([-0.5, 0.3, 0.42], [-0.5, 0.09, 0.42], 0.0018, 0xcdb98a, false, 3); bather(f, -0.5, 0.05, 0.42, 0.4, { k: 0.85, up: true, cap: 0xf28aa8 }); f.add(new THREE.TorusGeometry(0.034, 0.009, 4, 8).rotateX(PI / 2), -0.5, 0.054, 0.42, 0xc8a070);
  // le starter au pistolet, le chronométreur ; les tribunes de bois et leur public, les ombrelles
  person(f, px - pw / 2 - 0.04, 0.62, 0.4, 0x3a3a48, { arms: 'one', hat: 'top', hatColor: 0x1e1e22, y: 0.0 }); f.box(0.008, 0.03, 0.012, px - pw / 2 - 0.005, 0.205, 0.605, 0x2a2a2e);
  person(f, 0.53, 0.5, -2.2, 0x6a5a48, { arms: 'front', hat: 'brim', hatColor: 0xf0e0b0 }); f.cyl(0.012, 0.012, 0.006, 8, 0.485, 0.125, 0.465, C.gold);
  for (const [z, h] of [[0.74, 0.05], [0.86, 0.11]]) { f.box(0.62, 0.012, 0.075, 0.03, h, z, C.wood); for (const x of [-0.25, 0.03, 0.31]) f.box(0.014, h, 0.06, x, 0, z, C.darkwood); } f.box(0.62, 0.012, 0.012, 0.03, 0.26, 0.93, C.darkwood); for (const x of [-0.27, 0.03, 0.33]) f.box(0.012, 0.26, 0.012, x, 0, 0.93, C.darkwood);
  ([[-0.2, 0.74, 0x8a5a7a, 'brim', 0xf0e0b0], [0.0, 0.74, 0x3a5a7a, 'cap', 0x3a3a3a], [0.12, 0.74, 0xc87a5a, 'brim', 0xe8c8d0], [0.2, 0.86, 0x2a2a30, 'top', 0x1e1e22]] as [number, number, number, 'brim' | 'cap' | 'top', number][]).forEach(([x, z, c, hat, hc], k) => sitter(K, f, x, z, PI, c, { y: z > 0.8 ? 0.122 : 0.062, hat, hatColor: hc, legs: 0x3a3a40, ...(k === 2 ? { toast: 0.7, mug: C.white } : {}) }));
  f.cyl(0.003, 0.003, 0.19, 4, -0.235, 0.12, 0.73, C.darkwood); f.cone(0.075, 0.035, 9, -0.235, 0.3, 0.73, 0xf2d8e0);
  // la charrette du limonadier, les becs de gaz, les fanions tendus, les bacs fleuris
  { const g = f.sub(0.7, 0.8, -0.25); g.box(0.2, 0.07, 0.11, 0, 0.05, 0, TOWN); g.box(0.21, 0.008, 0.12, 0, 0.12, 0, WHITE); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 10).rotateX(PI / 2), -0.03, 0.042, s * 0.06, C.darkwood); for (let k = 0; k < 4; k++) g.cyl(0.01, 0.013, 0.036, 6, -0.07 + k * 0.035, 0.128, 0.02, [0xf2c84b, 0x8ac86a, 0xf28a6a, 0xf2c84b][k]);
    for (const s of [-1, 1]) g.box(0.008, 0.17, 0.008, s * 0.09, 0.12, -0.045, WHITE); for (let k = 0; k < 5; k++) g.add(new THREE.BoxGeometry(0.044, 0.006, 0.14), -0.088 + k * 0.044, 0.29, 0, k % 2 ? WHITE : STRIPE, false, 0, 0.2); person(g, 0, -0.11, 0, WHITE, { arms: 'one', hat: 'brim', hatColor: 0xf0e0b0 }); }
  for (const x of [-0.72, 0.93]) { f.cyl(0.007, 0.011, 0.36, 5, x, 0, 0.88, IRON); f.box(0.04, 0.05, 0.04, x, 0.36, 0.88, LIT, true); f.cone(0.032, 0.03, 4, x, 0.41, 0.88, IRON); }
  { const a: V3 = [0.05, 0.44, zf + 0.08], b: V3 = [0.63, 0.58, pz - 0.065]; let q = a; for (let k = 1; k <= 9; k++) { const t = k / 9, n: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * 0.07, a[2] + (b[2] - a[2]) * t]; f.tube(q, n, 0.0015, 0x3a3a3a, false, 3); if (k < 9) f.add(new THREE.ConeGeometry(0.018, 0.036, 3).rotateZ(PI), n[0], n[1] - 0.018, n[2], [0xd84a3e, WHITE, STRIPE, 0xf2c23a][k % 4]); q = n; } }
  for (const x of [-0.56, 0.18]) { f.box(0.13, 0.045, 0.06, x, 0, zf + 0.06, STONE); flowers(f, x, 0.056, zf + 0.06, 4, 0.12, 71 + Math.round(x * 10)); }
  f.add(new THREE.TorusGeometry(0.034, 0.011, 5, 10).rotateY(PI / 2), -0.855, 0.12, 0.62, 0xd84a3e); f.box(0.01, 0.17, 0.01, -0.868, 0, 0.62, WHITE);
  if (K.far) far3(K.far(), BRICK, TOWN, STRIPE);
}
function far3(q: Parts, BRICK: number, TOWN: number, STRIPE: number) {
  const f = new Lean(q), bx = -0.2, bz = -0.64, zf = -0.39;
  f.box(1.94, 0.004, 1.2, 0, -0.008, 0.36, 0xd0c8ba);
  f.box(1.46, 0.46, 0.5, bx, 0, bz, BRICK); for (const y of [0.33, 0.44]) f.box(1.48, 0.022, 0.52, bx, y, bz, C.cream); f.gable(1.54, 0.2, 0.56, bx, 0.47, bz, C.slate);
  f.box(0.98, 0.1, 0.18, bx, 0.6, bz, 0xffe8b8, true); f.gable(1.02, 0.07, 0.23, bx, 0.7, bz, 0x8fb0b8);
  for (const x of [-0.6, -0.4, 0.4, 0.6]) f.plate(0.13, 0.21, 0.006, bx + x, 0.09, zf + 0.004, 0xffe2b0, true);
  f.box(0.5, 0.56, 0.08, bx, 0, zf + 0.03, dk(BRICK, 1.06)); f.gable(0.56, 0.12, 0.13, bx, 0.56, zf + 0.02, C.cream); f.plate(0.4, 0.05, 0.008, bx, 0.335, zf + 0.074, TOWN); f.plate(0.09, 0.09, 0.006, bx, 0.465, zf + 0.074, 0xfff4d8, true);
  for (const [s, c] of [[-1, 0xc87a9a], [1, TOWN]]) f.plate(0.1, 0.23, 0.008, bx + s * 0.11, 0, zf + 0.072, c);
  f.cyl(0.056, 0.09, 1.08, 7, 0.84, 0, -0.84, dk(BRICK, 0.9)); f.box(0.4, 0.02, 0.34, 0.75, 0.32, -0.54, 0x6a7078); f.box(0.18, 0.2, 0.26, 0.67, 0, -0.52, 0x4a4e56); f.box(0.12, 0.14, 0.2, 0.87, 0, -0.5, 0x3f5a4a);
  for (const s of [-1, 1]) { f.box(1.26, 0.066, 0.06, -0.12, 0, 0.27 + s * 0.3, 0xe4ded2); f.box(0.06, 0.066, 0.54, -0.12 + s * 0.6, 0, 0.27, 0xe4ded2); } basin(f, -0.12, 0.05, 0.27, 1.14, 0.54, 0x52aed0);
  for (let k = 1; k < 4; k++) f.box(1.12, 0.008, 0.012, -0.12, 0.05, k * 0.135, k % 2 ? 0xd84a3e : C.white); for (const [x, z, c] of [[0.14, 0.07, 0xd84a3e], [-0.1, 0.2, 0xf2c23a], [0.26, 0.34, 0x3a6ab8], [0, 0.47, C.white]]) f.box(0.09, 0.02, 0.035, x, 0.05, z, c);
  f.box(0.08, 0.5, 0.1, 0.72, 0, 0.27, dk(TOWN, 1.2)); f.box(0.16, 0.02, 0.14, 0.7, 0.48, 0.27, C.wood); f.box(0.26, 0.012, 0.07, 0.56, 0.256, 0.27, C.wood); blob(f, 0.68, 0.27, 0.54, 0x2a3a6a); blob(f, 0.46, 0.27, 0.32, STRIPE);
  for (let k = 0; k < 6; k++) f.box(0.11, 0.22, 0.13, -0.915, 0, -0.2 + k * 0.135, k % 2 ? STRIPE : WHITE);
  f.box(0.62, 0.06, 0.08, 0.03, 0, 0.74, C.wood); f.box(0.62, 0.12, 0.08, 0.03, 0, 0.86, C.wood); for (const [x, z, y, c] of [[-0.2, 0.74, 0.08, 0x8a5a7a], [0.05, 0.74, 0.08, 0x3a5a7a], [-0.1, 0.86, 0.14, 0x2a2a30], [0.22, 0.86, 0.14, 0x5a6a48], [-0.42, 0.63, 0.06, 0x2a2a30], [0.76, -0.24, 0.06, 0x5a5a60]]) blob(f, x, z, y, c);
  f.box(0.2, 0.13, 0.12, 0.7, 0, 0.8, TOWN); f.box(0.22, 0.012, 0.14, 0.7, 0.29, 0.8, STRIPE); for (const x of [-0.72, 0.93]) { f.box(0.012, 0.36, 0.012, x, 0, 0.88, IRON); f.box(0.04, 0.05, 0.04, x, 0.36, 0.88, LIT, true); }
}

/** Époque moderne : le toit en vague de la halle, hauteur à l'abscisse u (0 à gauche, 1 à droite) */
const wave = (u: number) => 0.47 + Math.sin(u * PI * 1.9 - 0.5) * 0.075 + u * 0.05;
/** Tube du toboggan : la spirale depuis la tour, puis la sortie droite vers le lagon */
function slidePath(): THREE.Vector3[] {
  const pts = [new THREE.Vector3(0.7, 0.745, -0.78)];
  for (let k = 0; k <= 22; k++) { const t = k / 22, a = PI + t * PI * 4.5; pts.push(new THREE.Vector3(0.64 + Math.sin(a) * 0.17, 0.72 - t * 0.53, -0.4 + Math.cos(a) * 0.17)); }
  pts.push(new THREE.Vector3(0.74, 0.16, -0.2), new THREE.Vector3(0.68, 0.13, -0.1));
  return pts;
}

/** Époque moderne : le centre aquatique */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), A = [0x3f8fd8, 0x2aa8a0, 0x7a6ad8][v], B = [0xf2785a, 0xf2c23a, 0xf28aa8][v], SAND = 0xe8dcc4, BLUE = 0x4cb6d8, STEEL = 0xb8bec6;
  f.box(1.94, 0.004, 1.02, 0, -0.008, 0.13, SAND); for (let k = 1; k < 9; k++) f.box(1.94, 0.005, 0.003, 0, -0.008, -0.38 + k * 0.115, dk(SAND, 0.92));
  // la halle : façade vitrée allumée, toit blanc en vague, panneaux solaires, le néon
  const x0 = -0.95, W = 1.24, N = 10, bz = -0.67, D = 0.52, zf = bz + D / 2;
  for (let k = 0; k < N; k++) {
    const u = (k + 0.5) / N, x = x0 + u * W, h = wave(u), s = (wave(u + 0.5 / N) - wave(u - 0.5 / N)) / (W / N);
    f.box(W / N, h, D, x, 0, bz, WHITE); f.plate(W / N - 0.012, 0.19, 0.006, x, 0.03, zf + 0.002, k === 2 ? 0xffe2b0 : k % 3 ? 0x9fd0e0 : 0xffe2b0, true); f.plate(W / N - 0.012, h - 0.29, 0.006, x, 0.24, zf + 0.002, k % 4 === 1 ? 0xffe2b0 : 0x9fd0e0, true);
    f.plate(0.01, h - 0.02, 0.014, x - W / N / 2, 0, zf + 0.006, STEEL);
    f.add(new THREE.BoxGeometry(W / N + 0.01, 0.024, D + 0.17), x, h + 0.008, bz + 0.05, k % 2 ? WHITE : dk(WHITE, 0.96), false, Math.atan(s));
    if (k > 4 && k < 9) f.add(slab(W / N - 0.02, 0.012, 0.2, true), x, h + 0.03, bz - 0.1, 0x2a3f6a, false, Math.atan(s));
    f.shell('rltbf', W / N - 0.02, 0.12, 0.006, x, 0.12, bz - D / 2 - 0.002, 0x9fd0e0, true);
  }
  f.plate(W, 0.022, 0.016, x0 + W / 2, 0.222, zf + 0.008, A); f.shell('rlf', W, 0.022, 0.012, x0 + W / 2, 0.26, bz - D / 2 - 0.004, A); f.shell('f', 0.12, 0.17, 0.02, -0.42, 0, bz - D / 2 - 0.006, A);
  neonWord(f, 'AQUA', -0.6, 0.6, zf + 0.12, 1.7, A, B); for (const x of [-0.8, -0.4]) f.box(0.008, 0.1, 0.008, x, 0.51, zf + 0.115, STEEL);
  f.box(0.24, 0.014, 0.14, -0.8, 0.2, zf + 0.08, A); for (const s of [-1, 1]) f.plate(0.01, 0.2, 0.01, -0.8 + s * 0.105, 0, zf + 0.14, STEEL); f.cyl(0.055, 0.055, 0.17, 10, -0.8, 0, zf + 0.02, 0xffe2b0, true); f.cyl(0.06, 0.06, 0.012, 10, -0.8, 0.17, zf + 0.02, STEEL);
  f.cyl(0.004, 0.004, 0.2, 4, 0.2, 0.55, zf + 0.02, STEEL); f.plate(0.09, 0.056, 0.004, 0.246, 0.69, zf + 0.02, TEAM_FLAG);
  // le bassin à couloirs : margelle, lignes d'eau, plots, nageurs ; l'aquagym dans la moitié du fond, son moniteur qui saute
  const px = -0.37, pz = 0.03, pw = 1.04, pd = 0.5;
  for (const s of [-1, 1]) { f.box(pw + 0.1, 0.05, 0.05, px, 0, pz + s * (pd / 2 + 0.025), WHITE); f.box(0.05, 0.05, pd, px + s * (pw / 2 + 0.025), 0, pz, WHITE); f.box(pw + 0.1, 0.003, 0.012, px, 0.05, pz + s * (pd / 2 + 0.01), A, 'neon'); }
  basin(f, px, 0.04, pz, pw, pd, BLUE);
  for (const z of [0.03, 0.115, 0.2]) for (let i = 0; i < 11; i++) f.add(slab(0.066, 0.01, 0.01), px - pw / 2 + 0.06 + i * 0.092, 0.043, z, z < 0.05 ? (i % 2 ? 0xf2c23a : WHITE) : i % 2 ? A : WHITE);
  swimmer(f, -0.15, 0.04, 0.075, 0, B, 0x2a3a6a); swimmer(f, -0.62, 0.04, 0.16, PI, 0xf2c23a, 0x6a2a3a); swimmer(f, -0.3, 0.04, 0.24, 0, WHITE, 0x2a2a30);
  for (let k = 0; k < 3; k++) { const z = 0.075 + k * 0.084; f.box(0.045, 0.036, 0.055, px - pw / 2 - 0.025, 0.05, z, WHITE); f.box(0.047, 0.008, 0.045, px - pw / 2 - 0.023, 0.086, z, A); }
  for (const [x, z, c] of [[-0.62, -0.1, 0xf28aa8], [-0.44, -0.14, 0xf2c23a], [-0.26, -0.1, WHITE], [-0.08, -0.14, A], [-0.53, -0.03, 0x8ac86a], [-0.17, -0.03, B]]) bather(f, x, 0.042, z, PI, { up: true, cap: c });
  { const mx = -0.35, mz = -0.305, sh = f.w(mx, 0.05, mz), draw = (q: Parts) => person(f.on(q, [0, 0, 0]), mx, mz, 0, B, { y: 0.05, arms: 'up', legs: 0x2a2a30 }); if (K.fan) K.fan(draw, sh, [0, 0, 1], 0.16, 1.5, 0.3, 0.025); else draw(p); }
  f.box(0.05, 0.08, 0.04, -0.48, 0, -0.33, 0x2a2a2e); f.add(new THREE.CircleGeometry(0.016, 8), -0.48, 0.05, -0.309, 0x7a7e86);
  // la tour du toboggan, son escalier, celui qui attend en haut ; le tube en spirale autour de son mât
  const tx = 0.7, tz = -0.84;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.018, 0.94, 0.018, tx + a * 0.085, 0, tz + b * 0.075, STEEL); f.box(0.2, 0.018, 0.18, tx, 0.69, tz, A); f.cone(0.17, 0.12, 4, tx, 0.93, tz, B);
  for (const s of [-1, 1]) f.box(0.006, 0.006, 0.16, tx + s * 0.09, 0.78, tz, WHITE); f.box(0.18, 0.006, 0.006, tx, 0.78, tz - 0.08, WHITE); person(f, tx - 0.03, tz + 0.01, 0.2, B, { y: 0.708, arms: 'up', legs: 0xe8b894 });
  for (let k = 0; k < 13; k++) f.box(0.1, 0.008, 0.04, 0.895, 0.045 + k * 0.0525, -0.3 - k * 0.043, STEEL); for (const s of [-1, 1]) { f.tube([0.895 + s * 0.05, 0.03, -0.28], [0.895 + s * 0.05, 0.7, -0.83], 0.007, A, false, 4); f.tube([0.895 + s * 0.05, 0.11, -0.28], [0.895 + s * 0.05, 0.79, -0.83], 0.004, WHITE, false, 3); }
  person(f, 0.895, -0.5, PI, 0x3fa8c8, { y: 0.29, legs: 0xc89870 }); person(f, 0.895, -0.63, PI, 0xf2c23a, { y: 0.44, legs: 0xe8b894 });
  const path = slidePath(), cut = [0, 6, 12, 18, path.length - 1];
  for (let k = 0; k < 4; k++) f.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.slice(cut[k], cut[k + 1] + 1)), 10, 0.037, 5, false), 0, 0, 0, k % 2 ? B : A);
  f.cyl(0.014, 0.02, 0.76, 7, 0.64, 0, -0.4, WHITE); for (let k = 0; k < 5; k++) { const t = 0.1 + k * 0.2, a = PI + t * PI * 4.5; f.tube([0.64, 0.68 - t * 0.53, -0.4], [0.64 + Math.sin(a) * 0.14, 0.7 - t * 0.53, -0.4 + Math.cos(a) * 0.14], 0.006, STEEL, false, 4); }
  // le lagon des petits : la gerbe au bout du toboggan, le champignon et son rideau d'eau, les bouées
  const lx = 0.62, lz = 0.13, lr = 0.275;
  f.cyl(lr + 0.045, lr + 0.055, 0.036, 20, lx, 0, lz, WHITE); pool(f, lx, 0.038, lz, lr, 20, 0x5cc4dc); f.add(new THREE.TorusGeometry(lr + 0.012, 0.014, 4, 22).rotateX(PI / 2), lx, 0.038, lz, A, 'neon');
  f.p.water(sheetWater(0.05, 0.075, 0.05), f.X(0.675, -0.075), f.base + 0.04, f.Z(0.675, -0.075), DROP, -0.3); f.p.water(splashWater(0.07, 10), f.X(0.665, -0.03), f.base + 0.042, f.Z(0.665, -0.03), waterTint(0x5cc4dc, 0.06));
  for (let k = 0; k < 5; k++) f.p.water(fallWater(new THREE.OctahedronGeometry(0.009, 0), -0.02, 0.02), f.X(0.665 + Math.sin(k * 1.3) * 0.05, -0.03), f.base + 0.075 + (k % 3) * 0.02, f.Z(0, -0.03 + Math.cos(k * 1.3) * 0.045), 0xf2fbff);
  f.cyl(0.016, 0.02, 0.17, 7, 0.55, 0.038, 0.19, WHITE); f.add(new THREE.SphereGeometry(0.088, 12, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 1), 0.55, 0.2, 0.19, B); f.cyl(0.088, 0.086, 0.006, 12, 0.55, 0.196, 0.19, WHITE); for (let k = 0; k < 5; k++) f.ball(0.014, 0.55 + Math.sin(k * 1.26) * 0.052, 0.238, 0.19 + Math.cos(k * 1.26) * 0.052, WHITE, false, 1, 0.5, 1);
  f.p.water(curtainWater(0.084, 0.09, 0.156, 12), f.X(0.55, 0.19), f.base + 0.04, f.Z(0.55, 0.19), DROP);
  bather(f, 0.72, 0.04, 0.2, -1.2, { k: 0.8, up: true }); bather(f, 0.68, 0.04, 0.3, 0.4, { k: 0.8 }); bather(f, 0.47, 0.04, 0.31, 0.9, { k: 0.8, up: true });
  for (const [x, z, c] of [[0.79, 0.1, 0xf2c23a], [0.68, 0.3, 0xf28aa8]]) { f.add(new THREE.TorusGeometry(0.038, 0.014, 5, 10).rotateX(PI / 2), x, 0.046, z, c); } bather(f, 0.79, 0.05, 0.1, -0.6, { k: 0.8 });
  // le maître-nageur sur sa chaise haute, entre les deux bassins ; la douche, la bouée de sauvetage
  const cx = 0.255, cz = -0.2;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.tube([cx + a * 0.045, 0, cz + b * 0.045], [cx + a * 0.03, 0.24, cz + b * 0.03], 0.006, WHITE, false, 4); for (let k = 0; k < 4; k++) f.box(0.074, 0.007, 0.007, cx, 0.045 + k * 0.05, cz + 0.043 - k * 0.003, WHITE);
  f.box(0.085, 0.012, 0.08, cx, 0.24, cz, 0xd84a3e); f.box(0.085, 0.07, 0.01, cx, 0.25, cz - 0.04, 0xd84a3e); sitter(K, f, cx, cz, 0.15, 0xd84a3e, { y: 0.252, legs: 0xe8b894, hat: 'cap', hatColor: WHITE }); f.add(new THREE.TorusGeometry(0.03, 0.01, 5, 10), cx, 0.13, cz + 0.05, 0xf2785a);
  for (const x of [0.24, 0.3]) { f.cyl(0.005, 0.005, 0.24, 4, x, 0, 0.4, STEEL); f.box(0.008, 0.006, 0.04, x, 0.236, 0.416, STEEL); } f.box(0.13, 0.008, 0.08, 0.27, -0.004, 0.42, 0xa8b0b8); f.p.water(curtainWater(0.006, 0.018, 0.22, 5), f.X(0.24, 0.432), f.base + 0.01, f.Z(0.24, 0.432), DROP); person(f, 0.3, 0.45, 2.6, A, { arms: 'one', legs: 0xe8b894 });
  // la plage : chaises longues et parasols, la pelouse et ses serviettes, les enfants au ballon
  ([[-0.86, B], [-0.7, WHITE], [-0.44, A], [-0.28, WHITE], [-0.02, B]] as number[][]).forEach(([x, c], k) => lounger(f, x, 0.46, PI, c, STEEL, k % 2 ? undefined : [0xf2c23a, 0, 0xd84a3e, 0, 0x8a5ac8][k]));
  for (const [x, i] of [[-0.78, 0], [-0.36, 1], [0.07, 0]]) parasol(f, x, 0.53, 0.27, 0.12, i ? A : B, WHITE, 2);
  f.box(0.98, 0.012, 0.3, -0.44, -0.008, 0.8, 0x8fc06a); for (const [x, z, r, c] of [[-0.8, 0.78, 0.3, 0xf2785a], [-0.6, 0.84, -0.2, 0x4fa3e0]]) { f.box(0.09, 0.004, 0.2, x, 0.004, z, c, false, 0, r); for (const d of [-0.05, 0.05]) f.sub(x, z, r).box(0.09, 0.005, 0.014, 0, 0.004, d, WHITE); } lying(f, -0.8, 0.77, 0.3, 0.01, 0x2a3a6a);
  person(f, -0.42, 0.8, PI / 2, 0xf2c23a, { arms: 'up', legs: 0xe8b894 }); person(f, -0.12, 0.78, -PI / 2, 0x3fa8c8, { arms: 'up', legs: 0xc89870 });
  { const d = (q: Parts) => { const g = f.on(q, [0, 0, 0]); g.ball(0.03, -0.27, 0.26, 0.79, WHITE); g.box(0.012, 0.046, 0.046, -0.27, 0.237, 0.79, B); }; if (K.fan) K.fan(d, f.w(-0.27, 0.05, 0.79), [0, 0, 1], 0.55, 0.9, 0, 0.05); else d(p); }
  // le glacier et sa file, le vélo au râtelier, les arbres, les réverbères
  { const g = f.sub(0.68, 0.72, -0.12); g.box(0.24, 0.12, 0.13, 0, 0, 0, WHITE); g.box(0.25, 0.012, 0.15, 0, 0.12, 0, A); for (const a of [-1, 1]) g.box(0.01, 0.15, 0.01, a * 0.11, 0.13, 0.05, STEEL); g.box(0.24, 0.17, 0.01, 0, 0.12, -0.06, WHITE); g.box(0.18, 0.05, 0.006, 0, 0.19, -0.053, 0xffe2b0, true); for (let k = 0; k < 6; k++) g.add(new THREE.BoxGeometry(0.045, 0.008, 0.19), -0.1125 + k * 0.045, 0.285, 0.01, k % 2 ? WHITE : 0xf28aa8, false, 0, 0.22);
    person(g, 0.03, -0.03, 0, 0xf28aa8, { arms: 'one', hat: 'cap', hatColor: WHITE, y: 0.02 }); for (let k = 0; k < 4; k++) g.ball(0.012, -0.09 + k * 0.026, 0.14, 0.03, [0xf2a6c8, 0xf4ecd0, 0x8a5a3a, 0x9ad8b8][k]); g.add(new THREE.ConeGeometry(0.026, 0.08, 7).rotateX(PI), -0.06, 0.35, -0.02, 0xd8a060); g.ball(0.032, -0.06, 0.41, -0.02, 0xf2a6c8); g.ball(0.022, -0.06, 0.445, -0.02, WHITE);
    person(g, -0.02, 0.15, PI, 0x3a6ab8, { legs: 0xe8b894 }); person(g, 0.07, 0.19, PI + 0.4, 0xf2c23a, { arms: 'one', legs: 0xc89870 }); }
  for (let k = 0; k < 3; k++) { const g = f.sub(0.17 + k * 0.08, 0.86, PI / 2 + 0.1), c = [0xd8553c, 0x3c7fd8, 0x4fa860][k]; for (const d of [-0.045, 0.045]) g.add(new THREE.TorusGeometry(0.026, 0.004, 3, 8), d, 0.028, 0, 0x2a2a2e); g.tube([-0.045, 0.028, 0], [0, 0.07, 0], 0.004, c, false, 3); g.tube([0, 0.07, 0], [0.045, 0.028, 0], 0.004, c, false, 3); g.tube([0.045, 0.028, 0], [0.034, 0.088, 0], 0.004, c, false, 3); g.box(0.004, 0.004, 0.044, 0.034, 0.086, 0, 0x2a2a2e); g.box(0.022, 0.005, 0.012, -0.012, 0.08, 0, 0x2a2a2e); }
  tree(f, -0.88, 0.9, 1); tree(f, 0.9, 0.52, 0.9); for (const x of [-0.95, 0.5]) { f.cyl(0.006, 0.008, 0.38, 5, x, 0, x < 0 ? 0.36 : 0.9, STEEL); f.box(0.07, 0.01, 0.03, x + 0.025, 0.38, x < 0 ? 0.36 : 0.9, STEEL); f.box(0.045, 0.006, 0.024, x + 0.032, 0.374, x < 0 ? 0.36 : 0.9, LIT, true); }
  if (K.far) far4(K.far(), A, B, path);
}
function far4(q: Parts, A: number, B: number, path: THREE.Vector3[]) {
  const f = new Lean(q), W = 1.24;
  f.box(1.94, 0.004, 1.02, 0, -0.008, 0.13, 0xe8dcc4); f.box(0.98, 0.012, 0.3, -0.44, -0.008, 0.8, 0x8fc06a);
  for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6, x = -0.95 + u * W, h = wave(u), s = (wave(u + 1 / 12) - wave(u - 1 / 12)) / (W / 6); f.box(W / 6, h, 0.52, x, 0, -0.67, WHITE); f.box(W / 6 - 0.014, h - 0.09, 0.006, x, 0.03, -0.408, k % 2 ? 0x9fd0e0 : 0xffe2b0, true); f.add(new THREE.BoxGeometry(W / 6 + 0.01, 0.024, 0.69), x, h + 0.008, -0.62, WHITE, false, Math.atan(s)); }
  f.box(0.58, 0.1, 0.01, -0.6, 0.56, -0.29, A, 'neon');
  f.box(1.14, 0.05, 0.6, -0.37, 0, 0.03, WHITE); basin(f, -0.37, 0.052, 0.03, 1.04, 0.5, 0x4cb6d8); for (const z of [0.03, 0.115, 0.2]) f.box(1.02, 0.006, 0.01, -0.37, 0.052, z, z < 0.05 ? 0xf2c23a : A);
  f.cyl(0.32, 0.33, 0.036, 12, 0.62, 0, 0.13, WHITE); pool(f, 0.62, 0.038, 0.13, 0.275, 12, 0x5cc4dc); f.cyl(0.02, 0.02, 0.17, 4, 0.55, 0.036, 0.19, WHITE); f.cone(0.09, 0.05, 7, 0.55, 0.2, 0.19, B);
  f.box(0.19, 0.7, 0.17, 0.7, 0, -0.84, 0xb8bec6); f.cone(0.17, 0.12, 4, 0.7, 0.93, -0.84, B); f.box(0.02, 0.24, 0.02, 0.7, 0.7, -0.84, 0xb8bec6); f.add(new THREE.BoxGeometry(0.1, 0.02, 0.86), 0.895, 0.37, -0.56, A, false, 0, 0.885);
  for (let k = 0; k < 2; k++) f.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.slice(k * 12, k ? path.length : 13)), 14, 0.038, 4, false), 0, 0, 0, k ? B : A); f.cyl(0.02, 0.02, 0.7, 4, 0.64, 0, -0.4, WHITE);
  for (const [x, z, c] of [[-0.62, -0.1, 0xf28aa8], [-0.44, -0.14, 0xf2c23a], [-0.26, -0.1, WHITE], [-0.08, -0.14, A]]) f.box(0.05, 0.06, 0.04, x, 0.04, z, c); f.box(0.09, 0.26, 0.09, 0.255, 0, -0.2, WHITE); blob(f, 0.255, -0.2, 0.26, 0xd84a3e); blob(f, -0.35, -0.305, 0.08, B);
  for (const [x, c] of [[-0.86, B], [-0.7, WHITE], [-0.44, A], [-0.28, WHITE], [-0.02, B]]) f.box(0.08, 0.05, 0.2, x, 0, 0.46, c); for (const [x, i] of [[-0.78, 0], [-0.36, 1], [0.07, 0]]) f.cone(0.12, 0.045, 7, x, 0.265, 0.53, i ? A : B);
  f.box(0.24, 0.13, 0.13, 0.68, 0, 0.72, WHITE); f.box(0.27, 0.014, 0.19, 0.68, 0.28, 0.73, 0xf28aa8); f.box(0.24, 0.16, 0.01, 0.68, 0.12, 0.66, WHITE); for (const [x, z, c] of [[-0.42, 0.8, 0xf2c23a], [-0.12, 0.78, 0x3fa8c8], [0.66, 0.88, 0x3a6ab8]]) blob(f, x, z, 0.06, c); f.box(0.24, 0.08, 0.1, 0.26, 0, 0.86, 0x5a6a7a);
  for (const [x, z] of [[-0.88, 0.9], [0.9, 0.52]]) { f.box(0.03, 0.16, 0.03, x, 0, z, C.darkwood); f.ball(0.11, x, 0.23, z, LEAF); }
}

/** Âge futuriste, l'arbre à bulles : les bains portés par le mât, [angle, distance au mât, hauteur, rayon] ; le dernier le couronne */
const PODS: [number, number, number, number][] = [[0.75, 0.42, 0.55, 0.17], [-0.95, 0.44, 0.68, 0.17], [2.3, 0.36, 0.92, 0.15], [-0.2, 0.31, 1.03, 0.15], [-2.0, 0.28, 1.2, 0.14], [0, 0, 1.62, 0.24]];
const TX = -0.05, TZ = -0.42;
const podAt = ([a, d]: [number, number, number, number]): [number, number] => [TX + Math.sin(a) * d, TZ + Math.cos(a) * d];
/** Une palme : ses deux faces seulement */
const leafGeo = () => { const g = new THREE.BoxGeometry(0.034, 0.005, 0.13); g.setIndex(Array.from(g.index!.array).slice(12, 24)); return g; };
/** Palmier en pot de lumière */
function palm(f: Lean, x: number, z: number, h: number, neon: number) {
  f.cyl(0.045, 0.034, 0.05, 9, x, 0, z, WHITE); f.cyl(0.046, 0.046, 0.006, 9, x, 0.044, z, neon, 'neon'); f.tube([x, 0.05, z], [x + 0.02, h, z], 0.01, 0xa8805a);
  for (let k = 0; k < 7; k++) { const a = k * 0.9; f.add(leafGeo().translate(0, 0, 0.062).rotateX(0.42 + (k % 2) * 0.25), x + 0.02, h + 0.004, z, k % 2 ? 0x4a9a6a : 0x5aac74, false, 0, 0, a); }
}

/** Âge futuriste : le spa à bulles */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0][v], NEON2 = [0xf05ab8, 0x7a8aff, 0xffd24a][v], AIR = 0xbfeaff, PEARL = 0xeef0f2, DARK = 0x2a2e38, SPA = 0x3fa8c8, ROBE = 0xf0ece4;
  f.cyl(0.97, 0.97, 0.006, 28, 0, -0.006, 0, 0xd4d8de); for (const r of [0.92, 0.66]) f.add(new THREE.RingGeometry(r, r + 0.01, 28).rotateX(-PI / 2), 0, 0.002, 0, r > 0.8 ? NEON : 0xb8bec8, r > 0.8 ? 'neon' : false);
  // le pavillon courbe : verre allumé, casquette blanche, toit planté, l'enseigne
  for (let k = 0; k < 9; k++) { const a = PI + (k - 4) * 0.2, x = Math.sin(a) * 0.8, z = Math.cos(a) * 0.8, ry = a; f.box(0.166, 0.27, 0.2, x, 0, z, k % 3 === 1 ? 0xb4bcc8 : PEARL, false, 0, ry); f.shell('rltbf', 0.14, 0.17, 0.006, Math.sin(a) * 0.697, 0.05, Math.cos(a) * 0.697, k % 4 === 3 ? 0x9dc4dc : 0xffe2b0, true, 0, ry); f.shell('rltbd', 0.14, 0.17, 0.006, Math.sin(a) * 0.903, 0.05, Math.cos(a) * 0.903, 0x9dc4dc, true, 0, ry); f.box(0.18, 0.02, 0.27, Math.sin(a) * 0.79, 0.27, Math.cos(a) * 0.79, PEARL, false, 0, ry); f.shell('b', 0.15, 0.022, 0.16, Math.sin(a) * 0.81, 0.288, Math.cos(a) * 0.81, 0x58a068, false, 0, ry); f.ball(0.04 + H(k, 81) * 0.02, x, 0.325, z, k % 2 ? 0x4a9a6a : 0x6ab87a, false, 1, 0.8, 1); }
  { const g = f.sub(0.55, -0.6, 0.62); neonWord(g, 'SPA', 0, 0.4, 0, 2.1, NEON2, NEON2); for (const x of [-0.16, 0.16]) g.box(0.01, 0.12, 0.01, x, 0.29, -0.004, DARK); }
  // le grand bassin au pied du mât, les deux petits plus bas où il déborde, la vapeur, les nénuphars de lumière
  const mx = -0.05, mz = -0.12, mr = 0.5, LOW: [number, number, number][] = [[0.5, 0.42, 0.25], [-0.5, 0.5, 0.23]];
  f.cyl(mr + 0.035, mr + 0.05, 0.085, 28, mx, 0, mz, PEARL); pool(f, mx, 0.087, mz, mr, 28, SPA); f.add(new THREE.CylinderGeometry(mr + 0.042, mr + 0.042, 0.01, 28, 1, true), mx, 0.072, mz, NEON, 'neon');
  for (const [x, z, r] of LOW) { f.cyl(r + 0.03, r + 0.04, 0.04, 18, x, 0, z, PEARL); pool(f, x, 0.042, z, r, 18, 0x4cc0d0); f.add(new THREE.CylinderGeometry(r + 0.038, r + 0.038, 0.008, 18, 1, true), x, 0.029, z, NEON2, 'neon'); K.smoke(...f.w(x, 0.08, z), 1); }
  for (const [x, z] of LOW) {
    const ry = Math.atan2(x - mx, z - mz), at = (d: number): [number, number] => [mx + Math.sin(ry) * d, mz + Math.cos(ry) * d], [ax, az] = at(mr + 0.01), [ex, ez] = at(mr + 0.053), [sx, sz] = at(mr + 0.1);
    f.p.water(rectWater(0.15, 0.07, 0.03), f.X(ax, az), f.base + 0.0885, f.Z(ax, az), SPA, ry); f.p.water(sheetWater(0.15, 0.047, 0.03), f.X(ex, ez), f.base + 0.042, f.Z(ex, ez), DROP, ry);
    f.p.water(splashWater(0.045, 8), f.X(sx, sz), f.base + 0.045, f.Z(sx, sz), waterTint(0x4cc0d0, 0.05));
  }
  for (const [x, z] of [[-0.35, -0.2], [0.2, -0.32], [0.02, 0.24]]) { f.cyl(0.03, 0.03, 0.004, 7, x, 0.09, z, 0x4a9a6a); f.cone(0.016, 0.026, 6, x, 0.093, z, 0xffc8e8, 'neon'); } K.smoke(...f.w(0.2, 0.12, 0.05), 1);
  // le mât blanc, son liseré qui monte en vrille, les branches et leurs bains ronds sous leurs bulles
  for (const [y0, y1, r0, r1] of [[0, 0.2, 0.12, 0.07], [0.2, 0.9, 0.07, 0.054], [0.9, 1.54, 0.054, 0.06]]) f.cyl(r1, r0, y1 - y0, 12, TX, y0, TZ, PEARL);
  { let q: V3 | null = null; for (let k = 0; k <= 24; k++) { const t = k / 24, a = t * 13, r = 0.076 - Math.min(t, 0.5) * 0.024, n: V3 = [TX + Math.sin(a) * r, 0.16 + t * 1.34, TZ + Math.cos(a) * r]; if (q) f.tube(q, n, 0.005, NEON, 'neon', 3); q = n; } }
  PODS.forEach((pod, i) => {
    const [, d, y, r] = pod, [x, z] = podAt(pod);
    if (d) { f.tube([TX, y - 0.2, TZ], [x, y - r * 0.62, z], 0.022, PEARL, false, 7); }
    f.add(new THREE.SphereGeometry(r + 0.012, 12, 3, 0, PI * 2, PI / 2, PI / 2).scale(1, 0.72, 1), x, y, z, i % 2 ? PEARL : 0xe0e6ee); f.cup(r + 0.018, r + 0.012, 0.012, 14, x, y - 0.008, z, PEARL); pool(f, x, y + 0.006, z, r - 0.008, 14, SPA);
    f.add(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.007, 14, 1, true), x, y - 0.002, z, i % 2 ? NEON2 : NEON, 'neon');
    for (const a of i === 5 ? [0.3, 1.35, 2.4] : [0.5, 2.07]) f.add(new THREE.TorusGeometry(r + 0.006, 0.0034, 3, 8, PI).rotateY(a), x, y + 0.004, z, AIR, 'neon');
    for (let k = 0; k < (i === 5 ? 3 : 2); k++) { const a = i * 1.7 + k * (i === 5 ? 2.09 : PI), u = r * 0.52; bather(f, x + Math.sin(a) * u, y + 0.008, z + Math.cos(a) * u, a + PI, { up: (i + k) % 4 === 0 }); }
    if (i === 5) K.smoke(...f.w(x, y + 0.08, z), 0);
  });
  f.cyl(0.005, 0.005, 0.32, 4, TX, 1.62, TZ, 0xc8ccd0); f.box(0.09, 0.056, 0.004, TX + 0.046, 1.87, TZ, TEAM_FLAG);
  // l'eau qui tombe de bain en bain jusqu'au grand bassin
  { const [x3, z3] = podAt(PODS[3]), [x1, z1] = podAt(PODS[1]), [x0, z0] = podAt(PODS[0]); fall(f, TX - 0.054, TZ + 0.265, 1.61, 1.038, 0.034, 0.05, 0.04, SPA); fall(f, x3 - 0.01, z3 + 0.172, 1.02, 0.089, 0.034, 0.1, 0.055, SPA); fall(f, x1 + 0.09, z1 + 0.168, 0.67, 0.089, 0.03, 0.1, 0.05, SPA); fall(f, x0 - 0.06, z0 + 0.182, 0.54, 0.089, 0.03, 0.1, 0.05, SPA); }
  // la bulle panoramique qui fait le tour du mât, un couple à bord
  { const piv = f.w(TX, 1.46, TZ), g = f.on(K.turn(piv, [0, 1, 0], 0.22), piv), x = TX + 0.37; g.box(0.3, 0.01, 0.014, TX + 0.17, 1.435, TZ, PEARL); g.cyl(0.078, 0.078, 0.012, 12, TX, 1.43, TZ, DARK); g.add(new THREE.SphereGeometry(0.075, 12, 2, 0, PI * 2, PI / 2, PI / 2).scale(1, 0.7, 1), x, 1.45, TZ, PEARL); g.cyl(0.076, 0.076, 0.006, 12, x, 1.447, TZ, NEON2, 'neon');
    for (const a of [0.5, 2.07]) g.add(new THREE.TorusGeometry(0.078, 0.003, 3, 8, PI).rotateY(a), x, 1.45, TZ, AIR, 'neon'); for (const s of [-1, 1]) { g.box(0.04, 0.04, 0.03, x, 1.452, TZ + s * 0.028, s > 0 ? NEON2 : 0xf2c84b); g.box(0.03, 0.03, 0.03, x, 1.492, TZ + s * 0.028, 0xe8b894); } }
  // les baigneurs des bassins du bas ; la terrasse de droite : le robot masseur et sa cliente, la sieste au concombre
  for (const [x, y, z, a] of [[-0.3, 0.089, 0.16, 2.4], [0.16, 0.089, 0.22, PI], [0.32, 0.089, -0.1, -1.6], [0.44, 0.044, 0.5, 2.6], [0.6, 0.044, 0.36, -1.2], [-0.56, 0.044, 0.44, 1.2], [-0.42, 0.044, 0.58, -2.2]]) bather(f, x, y, z, a, { up: x === 0.6 });
  { const g = f.sub(0.76, -0.08, -0.5); g.box(0.09, 0.05, 0.2, 0, 0, 0, PEARL); g.box(0.1, 0.012, 0.21, 0, 0.05, 0, ROBE); g.box(0.094, 0.006, 0.204, 0, 0.012, 0, NEON, 'neon'); lying(g, 0, 0, 0, 0.062, 0xf28aa8);
    g.cyl(0.03, 0.04, 0.09, 8, -0.1, 0, -0.01, PEARL); g.ball(0.034, -0.1, 0.12, -0.01, PEARL); g.box(0.012, 0.012, 0.044, -0.07, 0.122, -0.01, NEON, 'neon'); g.cyl(0.002, 0.002, 0.03, 4, -0.1, 0.15, -0.01, 0xc8ccd0); g.ball(0.007, -0.1, 0.184, -0.01, NEON2, 'neon');
    const sh = g.w(-0.09, 0.1, -0.01), draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]); for (const s of [-1, 1]) { h.tube([-0.09, 0.1, -0.01 + s * 0.02], [-0.045, 0.14, -0.01 + s * 0.03], 0.007, 0xc8ccd0); h.tube([-0.045, 0.14, -0.01 + s * 0.03], [-0.004, 0.096, -0.01 + s * 0.026], 0.006, 0xc8ccd0); h.ball(0.012, -0.002, 0.092, -0.01 + s * 0.026, ROBE); } }; if (K.fan) K.fan(draw, sh, [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.16, 2.2, 0.5, 0.008); else draw(p); }
  for (const [x, z, r, c] of [[0.42, 0.82, 0.5, ROBE], [0.24, 0.86, 0.2, ROBE]] as number[][]) { const g = f.sub(x, z, r + PI); lounger(g, 0, 0, 0, NEON2, 0xc8ccd0, c); for (const s of [-1, 1]) g.cyl(0.007, 0.007, 0.004, 7, s * 0.009, 0.081, -0.046, 0x8ad86a); }
  // à gauche, le yoga en apesanteur sur ses disques de lumière ; le drone aux serviettes, les palmiers, les bulles de savon
  ([[-0.8, 0.12, 0.1, 0x7a5ad8], [-0.84, -0.14, 0.17, 0x3fa8a0], [-0.66, -0.02, 0.05, 0xf08a5a]] as number[][]).forEach(([x, z, y, c], k) => { f.cyl(0.055, 0.03, 0.014, 10, x, y - 0.02, z, PEARL); f.wall(0.05, 0.05, 0.005, 10, x, y - 0.024, z, NEON, 'neon'); f.add(new THREE.RingGeometry(0.03, 0.045, 10).rotateX(-PI / 2), x, 0.003, z, NEON, 'neon'); const g = f.sub(x, z, 1.2); g.box(0.09, 0.02, 0.05, 0, y - 0.006, 0.012, 0x2a2e38); g.box(0.055, 0.07, 0.035, 0, y + 0.01, -0.006, c); g.box(0.032, 0.032, 0.032, 0, y + 0.086, -0.006, SKIN[k]); g.box(0.034, 0.012, 0.034, 0, y + 0.113, -0.008, HAIR[k]); for (const s of [-1, 1]) g.box(0.016, 0.06, 0.018, s * 0.042, y + 0.066, 0, c, false, -s * 0.5); });
  { const x = 0.7, y = 0.5, z = 0.2; f.box(0.05, 0.016, 0.05, x, y, z, DARK); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.cyl(0.02, 0.02, 0.003, 8, x + a * 0.036, y + 0.016, z + b * 0.036, 0x9aa0a8); for (let k = 0; k < 3; k++) f.box(0.05, 0.012, 0.036, x, y - 0.022 - k * 0.013, z, k === 1 ? NEON2 : ROBE); }
  person(f, 0.02, 0.62, PI - 0.3, ROBE, { legs: 0xe8b894 }); person(f, 0.12, 0.66, PI + 0.4, ROBE, { arms: 'one', legs: 0xc89870 }); person(f, 0.72, 0.62, -1.9, ROBE, { arms: 'front', legs: 0xe8b894 }); f.box(0.06, 0.012, 0.05, 0.66, 0.128, 0.6, NEON2);
  for (const [x, z, h] of [[0.86, 0.36, 0.3], [-0.82, 0.42, 0.34], [-0.22, 0.86, 0.26], [0.78, -0.42, 0.32]]) palm(f, x, z, h, NEON2);
  for (let k = 0; k < 7; k++) f.ball(0.009 + H(k, 91) * 0.013, -0.02 + (H(k, 92) - 0.5) * 0.3, 0.13 + k * 0.045, 0.8 + (H(k, 93) - 0.5) * 0.16, k % 3 ? AIR : 0xffd8f0, 'neon'); f.cyl(0.03, 0.04, 0.06, 9, -0.02, 0, 0.8, PEARL); f.cyl(0.022, 0.022, 0.006, 9, -0.02, 0.06, 0.8, NEON2, 'neon');
  if (K.far) far5(K.far(), NEON, NEON2, LOW);
}
function far5(q: Parts, NEON: number, NEON2: number, LOW: [number, number, number][]) {
  const f = new Lean(q), PEARL = 0xeef0f2;
  f.cyl(0.97, 0.97, 0.006, 14, 0, -0.006, 0, 0xd4d8de);
  for (let k = 0; k < 5; k++) { const a = PI + (k - 2) * 0.36; f.box(0.3, 0.29, 0.22, Math.sin(a) * 0.79, 0, Math.cos(a) * 0.79, PEARL, false, 0, a); f.box(0.26, 0.17, 0.006, Math.sin(a) * 0.676, 0.05, Math.cos(a) * 0.676, 0xffe2b0, true, 0, a); f.box(0.27, 0.04, 0.17, Math.sin(a) * 0.8, 0.29, Math.cos(a) * 0.8, 0x58a068, false, 0, a); }
  f.box(0.5, 0.16, 0.01, 0.55, 0.4, -0.6, NEON2, 'neon', 0, 0.62);
  f.cyl(0.535, 0.55, 0.085, 14, -0.05, 0, -0.12, PEARL); pool(f, -0.05, 0.087, -0.12, 0.5, 14, 0x3fa8c8); for (const [x, z, r] of LOW) { f.cyl(r + 0.03, r + 0.04, 0.04, 10, x, 0, z, PEARL); pool(f, x, 0.042, z, r, 10, 0x4cc0d0); }
  f.cyl(0.055, 0.09, 1.54, 6, TX, 0, TZ, PEARL);
  PODS.forEach((pod, i) => { const [, d, y, r] = pod, [x, z] = podAt(pod); if (d) f.tube([TX, y - 0.2, TZ], [x, y - r * 0.6, z], 0.022, PEARL, false, 4); f.cyl(r + 0.016, r * 0.45, r * 0.72, 9, x, y - r * 0.72, z, PEARL); pool(f, x, y + 0.003, z, r, 9, 0x3fa8c8); f.add(new THREE.CylinderGeometry(r + 0.02, r + 0.018, 0.014, 9, 1, true), x, y - 0.006, z, i % 2 ? NEON2 : NEON, 'neon'); f.box(0.05, 0.06, 0.05, x + r * 0.4, y, z, 0xe8b894); f.box(0.05, 0.06, 0.05, x - r * 0.4, y, z, 0xc89870); });
  f.box(0.008, 0.32, 0.008, TX, 1.62, TZ, 0xc8ccd0);
  for (const [x, z, c] of [[0.02, 0.62, 0xf0ece4], [0.72, 0.62, 0xf0ece4], [-0.8, 0.12, 0x7a5ad8], [-0.84, -0.14, 0x3fa8a0]]) blob(f, x, z, 0.08, c); f.box(0.1, 0.08, 0.21, 0.76, 0, -0.08, PEARL, false, 0, -0.5);
  for (const [x, z, h] of [[0.86, 0.36, 0.3], [-0.82, 0.42, 0.34], [-0.22, 0.86, 0.26], [0.78, -0.42, 0.32]]) { f.box(0.02, h, 0.02, x, 0, z, 0xa8805a); f.cone(0.12, 0.06, 5, x, h - 0.03, z, 0x4a9a6a); }
}

/** Les bains, de l'âge 2 à l'âge 5 (l'Antiquité garde `baths` de models.ts) */
export function bathsModel(p: Parts, age: number, K: ModelKit, v: number) {
  const k = v % 3;
  if (age <= 2) age2(p, K, k); else if (age === 3) age3(p, K, k); else if (age === 4) age4(p, K, k); else age5(p, K, k);
}
