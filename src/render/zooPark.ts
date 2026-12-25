import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, SKIN, HAIR } from './frame';
import { C, Lean, H, dk } from './maquette';
import { folk } from './barber';
import { mark, lampPost } from './police';
import { limb, pebble, up } from './fire';
import { ground, tilted, tufts } from './stable';
import { boulder, still } from './health';
import { at, cloud, disc } from './well';
import { discWater, ringWater, sheetWater, splashWater, rectWater } from './buildingWater';

/**
 * Le zoo (3 × 3) façon maquette (lot 14i, 25 déc. 2026), âges moderne et futuriste, de -1,5 à 1,5, vers +z.
 * Plus une seule cage pour les bêtes : quatre paysages ouverts, de l'eau et des rochers entre eux. Ce sont les visiteurs qu'on
 * enferme. Moderne, le petit train à barreaux fait le tour au-dessus des paysages, et les singes, assis sur leurs gradins, le
 * regardent passer en mangeant du maïs soufflé. Futuriste, les visiteurs rampent dans un tube de lumière et courent dans une
 * roue géante, un hamster les chronomètre.
 * Les bêtes sont des acteurs animés (`ZooView`, `zoo.ts`) posés aux places de `ZOO_RESIDENTS`, les mêmes aux deux âges : les
 * paysages gardent donc leur coin (la savane à droite au fond, les ours à gauche au fond, le marais à gauche, la plage devant
 * à droite), et rien ne se pose sur ces places.
 */
export interface ZooResident { kind: 'elephant' | 'giraffe' | 'bear' | 'croc' | 'turtle' | 'lizard'; coat: number; size: number; y: number; spots: [number, number][]; face: number }
export const ZOO_FLOOR = 0.014;
/** Où se tient chaque bête : ses places, son cap, sa taille */
export const ZOO_RESIDENTS: ZooResident[] = [
  // la savane (fond à droite) : l'éléphante et son petit près du point d'eau, les girafes dans le coin, plus hautes que le train
  { kind: 'elephant', coat: 0, size: 1.05, y: ZOO_FLOOR, spots: [[1.0, -0.5], [1.14, -0.36], [0.88, -0.4]], face: 0.7 },
  { kind: 'elephant', coat: 2, size: 0.65, y: ZOO_FLOOR, spots: [[1.32, -0.24], [1.3, -0.12], [1.18, -0.1]], face: -0.5 },
  { kind: 'giraffe', coat: 0, size: 1.15, y: ZOO_FLOOR, spots: [[1.2, -1.14], [1.3, -0.96], [1.06, -1.24]], face: 0.3 },
  { kind: 'giraffe', coat: 1, size: 0.85, y: ZOO_FLOOR, spots: [[0.8, -1.3], [0.72, -1.18]], face: 0.9 },
  // le marais (à gauche) : les crocodiles gardent les chapeaux tombés du ciel
  { kind: 'croc', coat: 0, size: 0.85, y: ZOO_FLOOR, spots: [[-1.12, 0.36], [-1.06, 0.46]], face: 0.9 },
  { kind: 'croc', coat: 1, size: 0.75, y: ZOO_FLOOR, spots: [[-1.16, 0.96], [-1.06, 0.92]], face: 2.1 },
  // les ours (fond à gauche), au pied de leur montagne
  { kind: 'bear', coat: 0, size: 1.0, y: ZOO_FLOOR, spots: [[-0.24, -1.22], [-0.12, -1.12], [-0.28, -1.06]], face: 0.4 },
  { kind: 'bear', coat: 1, size: 0.7, y: ZOO_FLOOR, spots: [[-1.24, -0.3], [-1.12, -0.18]], face: 0.9 },
  // la plage (devant à droite) : les tortues au bord du lagon, les lézards au soleil sur leur pierre
  { kind: 'turtle', coat: 0, size: 1.5, y: ZOO_FLOOR, spots: [[1.02, 1.12], [1.12, 1.0]], face: 0.5 },
  { kind: 'turtle', coat: 1, size: 1.15, y: ZOO_FLOOR, spots: [[0.82, 1.16], [0.74, 1.06]], face: -1.0 },
  { kind: 'lizard', coat: 0, size: 1.3, y: ZOO_FLOOR + 0.075, spots: [[1.26, 0.52]], face: 1.4 },
  { kind: 'lizard', coat: 1, size: 1.2, y: ZOO_FLOOR + 0.075, spots: [[1.3, 0.66]], face: 0.4 },
];

const CREAM = 0xf4ecd8, INK = 0x26262e, STEEL = 0x8a96a2, SAND = 0xe6c67e, BEACH = 0xf4e0a8, MARSH = 0x5f7f42, ROCK = 0xa8a49c, SNOW = 0xf8fafc, WATER = 0x3f8fc0, SWAMP = 0x4f8f72, WARM = 0xffd890, TRUNK = 0x8a6242, RED = 0xd8443a;
const pour = (f: Lean, g: THREE.BufferGeometry, x: number, y: number, z: number, c = WATER) => f.p.water(g, f.X(x, z), f.base + y * f.k, f.Z(x, z), c, f.ry);

// ---------- Les paysages ----------

/** Acacia parasol : deux branches, deux couronnes plates */
function acacia(f: Lean, x: number, z: number, h: number, c: number) {
  f.tube([x, 0, z], [x - 0.02, h * 0.62, z], 0.018, TRUNK, false, 5); f.tube([x - 0.02, h * 0.6, z], [x - 0.1, h, z + 0.02], 0.011, TRUNK, false, 4); f.tube([x - 0.02, h * 0.6, z], [x + 0.08, h * 0.86, z - 0.02], 0.011, TRUNK, false, 4);
  f.add(new THREE.CylinderGeometry(0.13, 0.19, 0.055, 8).rotateY(x), x - 0.09, h + 0.02, z + 0.02, c); f.add(new THREE.CylinderGeometry(0.1, 0.14, 0.045, 7).rotateY(z), x + 0.09, h * 0.88, z - 0.02, dk(c, 0.88));
}
/** Baobab : le gros tronc, ses bras courts, ses touffes */
function baobab(f: Lean, x: number, z: number, k: number, c: number) {
  const g = f.sub(x, z, 0.4, k); g.wall(0.075, 0.125, 0.34, 8, 0, 0, 0, 0xb08a6a); g.wall(0.05, 0.075, 0.05, 8, 0, 0.34, 0, 0xb08a6a);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2, r = 0.13 + (i % 2) * 0.03, q: V3 = [Math.sin(a) * r, 0.46 + (i % 3) * 0.03, Math.cos(a) * r]; limb(g, [Math.sin(a) * 0.04, 0.35, Math.cos(a) * 0.04], q, 0.03, 0.012, 0xa07a5c, 4); g.ball(0.068, q[0], q[1] + 0.02, q[2], dk(c, 0.92 + (i % 3) * 0.08), false, 1.25, 0.6, 1.15); }
}
/** Palmier penché, ses noix */
function palm(f: Lean, x: number, z: number, h: number, ry: number, c: number) {
  const g = f.sub(x, z, ry), t: V3 = [0.09 * h, h, 0]; g.tube([0, 0, 0], [0.02 * h, h * 0.52, 0], 0.016, 0xa8845a, false, 5); g.tube([0.02 * h, h * 0.5, 0], t, 0.012, 0xb8946a, false, 5);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; g.add(new THREE.OctahedronGeometry(0.075, 0).scale(1, 0.12, 0.3).translate(0.068, 0, 0).rotateZ(-0.36 - (i % 2) * 0.18), t[0], t[1], 0, dk(c, 0.88 + (i % 3) * 0.12), false, 0, 0, a); } for (const s of [-1, 1]) g.ball(0.017, t[0] + s * 0.016, h - 0.022, 0.012, 0x7a5230);
}
/** Roseaux, quenouilles brunes */
function reeds(f: Lean, x: number, z: number, n: number) { for (let i = 0; i < n; i++) { const u = x + (H(i, 41) - 0.5) * 0.12, w = z + (H(i, 43) - 0.5) * 0.1, h = 0.13 + H(i, 47) * 0.09; f.wall(0, 0.007, h, 3, u, 0, w, i % 2 ? 0x6a9a48 : 0x86b058); if (i % 3 === 0) f.wall(0.008, 0.008, 0.035, 4, u + 0.012, h * 0.72, w, 0x7a4a28); } }
/** Le tas de chapeaux des crocodiles : canotiers, casquettes, un haut-de-forme */
function hats(f: Lean, x: number, z: number) {
  const g = f.sub(x, z, 0.3); ([[0, 0, 0, 0xf2d890, 0], [0.075, 0, 0.03, 0x3a6ab8, 0], [-0.06, 0, 0.05, 0xf28aa8, 0], [0.01, 0, 0.08, 0xf4f0e6, 0], [0.02, 0.034, 0.03, RED, 0.2], [-0.025, 0.036, 0.02, 0x4fa860, -0.25], [0.0, 0.07, 0.03, INK, 0.1]] as number[][]).forEach(([u, y, w, c, a], i) => tilted(g, u, y, w, i, a, (q) => { q.cup(0.04, 0.04, 0.006, 7, 0, 0, 0, c); q.cup(i === 6 ? 0.023 : 0.02, 0.023, i === 6 ? 0.05 : 0.026, 7, 0, 0.004, 0, c); q.wall(0.024, 0.025, 0.007, 7, 0, 0.007, 0, i % 2 ? CREAM : INK); }));
}

// ---------- Époque moderne : la cage aux visiteurs ----------

/** Le rail : son rayon, sa hauteur */
const RAIL = 0.95, TOP = 0.42;
/** Une barre de cage ou un membre fin, à trois pans */
const rod = (g: Lean, a: V3, b: V3, r: number, c: number) => g.tube(a, b, r, c, false, 3);
/** Visiteur en cage, tourné vers +z local de `ry`, les mains où l'on veut */
function rider(g0: Lean, x: number, z: number, ry: number, body: number, L: V3, R: V3, i: number, hat?: number) {
  const g = g0.sub(x, z, ry), sk = SKIN[i % 4]; g.shell('tb', 0.044, 0.05, 0.026, 0, 0, 0, [0x3c4a6a, 0x6a5242, 0x3c3c48][i % 3]); g.shell('b', 0.055, 0.068, 0.036, 0, 0.05, 0, body); g.shell('tb', 0.034, 0.034, 0.034, 0, 0.118, 0, sk); g.shell('b', 0.037, 0.014, 0.037, 0, 0.15, 0, hat ?? HAIR[(i * 3) % 4]);
  g.tube([-0.03, 0.105, 0], L, 0.01, sk, false, 3); g.tube([0.03, 0.105, 0], R, 0.01, sk, false, 3);
}
/** Un wagon-cage : le plancher, douze barreaux, le toit à bord clair, sa lanterne */
function coach(g: Lean, c: number) {
  const y = 0.03, h = 0.25, a = 0.142, b = 0.082; g.box(0.3, 0.035, 0.18, 0, 0, 0, c); g.box(0.32, 0.022, 0.2, 0, y + h, 0, c); g.shell('bt', 0.322, 0.01, 0.202, 0, y + h - 0.006, 0, WARM, 'neon');
  for (const s of [-1, 1]) { for (const u of [-1, -0.5, 0, 0.5, 1]) rod(g, [u * a, y, s * b], [u * a, y + h, s * b], 0.0055, 0x3a3e48); rod(g, [s * a, y, 0], [s * a, y + h, 0], 0.0055, 0x3a3e48); } g.shell('b', 0.03, 0.022, 0.03, 0, y + h - 0.03, 0, WARM, 'neon');
}
/** La locomotive du petit train, conduite par un singe en casquette */
function loco(g: Lean, c: number) {
  g.box(0.32, 0.04, 0.15, 0, 0, 0, INK); g.add(new THREE.CylinderGeometry(0.055, 0.055, 0.19, 8).rotateZ(PI / 2), 0.06, 0.105, 0, c); g.add(new THREE.CylinderGeometry(0.057, 0.057, 0.02, 8, 1, true).rotateZ(PI / 2), 0.09, 0.105, 0, C.gold); g.wall(0.028, 0.016, 0.075, 6, 0.115, 0.15, 0, INK); g.ball(0.018, 0.03, 0.17, 0, C.gold);
  g.add(new THREE.CircleGeometry(0.024, 7).rotateY(PI / 2), 0.157, 0.105, 0, WARM, 'neon'); g.shell('b', 0.12, 0.09, 0.15, -0.095, 0.04, 0, c); for (const s of [-1, 1]) rod(g, [-0.04, 0.13, s * 0.065], [-0.04, 0.25, s * 0.065], 0.007, c); g.shell('b', 0.01, 0.12, 0.14, -0.15, 0.13, 0, c); g.box(0.15, 0.018, 0.17, -0.095, 0.25, 0, CREAM);
  g.ball(0.034, -0.095, 0.17, 0, FUR[0]); g.shell('l', 0.012, 0.03, 0.036, -0.064, 0.152, 0, FACE); g.shell('b', 0.05, 0.018, 0.05, -0.09, 0.196, 0, 0x2a4a8a);
}
const FUR = [0x7a4e2e, 0x5f3a22, 0x9a6838, 0x4a3a34], FACE = 0xe4b88c;
/** Singe assis (ou debout), tourné vers +z : le ventre clair, les oreilles rondes, la queue ; les mains où l'on veut (`null` : pas de bras) */
function monkey(f: Lean, x: number, y: number, z: number, ry: number, k: number, i: number, L: V3 | null, R: V3 | null, o: { hat?: number; laugh?: boolean; stand?: boolean } = {}): Lean {
  const g = at(f, x, y, z, ry, k), c = FUR[i % 4], b = o.stand ? 0.05 : 0; g.ball(0.044, 0, b + 0.05, 0, c, false, 0.95, 1.25, 0.82); g.ball(0.032, 0, b + 0.046, 0.016, FACE, false, 0.9, 1.15, 0.8); g.ball(0.04, 0, b + 0.128, 0.004, c, false, 1, 0.95, 0.95, 1);
  for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 6).rotateX(PI / 2), s * 0.042, b + 0.13, 0, c); g.add(new THREE.CircleGeometry(0.011, 6), s * 0.042, b + 0.13, 0.006, FACE); g.plate(0.008, 0.012, 0.003, s * 0.012, b + 0.129, 0.043, INK);
    if (o.stand) g.tube([s * 0.022, 0, 0], [s * 0.02, b + 0.02, 0], 0.012, c, false, 4); else { g.tube([s * 0.024, 0.02, 0.01], [s * 0.044, 0.03, 0.062], 0.014, c, false, 4); g.tube([s * 0.044, 0.032, 0.06], [s * 0.034, -0.03, 0.07], 0.011, c, false, 4); g.shell('d', 0.018, 0.01, 0.034, s * 0.034, -0.036, 0.08, FACE); } }
  g.ball(0.024, 0, b + 0.116, 0.03, FACE, false, 1.15, 0.8, 0.7); g.plate(o.laugh ? 0.026 : 0.018, o.laugh ? 0.014 : 0.004, 0.003, 0, b + (o.laugh ? 0.101 : 0.106), 0.0465, 0x7a2a24);
  if (L) { g.tube([-0.034, b + 0.09, 0], L, 0.0115, c, false, 4); g.ball(0.013, ...L, FACE); } if (R) { g.tube([0.034, b + 0.09, 0], R, 0.0115, c, false, 4); g.ball(0.013, ...R, FACE); }
  g.tube([0, b + 0.02, -0.03], [0.03, b + 0.0, -0.075], 0.007, c, false, 3); g.tube([0.03, b, -0.075], [0.05, b + 0.05, -0.09], 0.007, c, false, 3); if (o.hat !== undefined) { g.shell('b', 0.05, 0.02, 0.05, 0, b + 0.16, 0.002, o.hat); g.shell('b', 0.042, 0.006, 0.026, 0, b + 0.162, 0.036, dk(o.hat, 0.8)); }
  return g;
}
/** Le seau de maïs soufflé, rayé, qui déborde */
function popcorn(f: Lean, x: number, y: number, z: number, k: number) { const g = at(f, x, y, z, 0, k); for (let i = 0; i < 8; i++) g.add(new THREE.CylinderGeometry(0.042, 0.031, 0.075, 1, 1, true, (i * PI) / 4, PI / 4), 0, 0.0375, 0, i % 2 ? RED : 0xfaf6ee); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.026 : 0; g.ball(0.017, Math.sin(a) * r, 0.079 + (i ? 0 : 0.012), Math.cos(a) * r, i % 2 ? 0xfff0b8 : 0xffe08a); } }

/** La montagne des ours, sa neige, le surplomb d'où tombe la cascade : le train passe derrière l'eau */
function mountain(f: Lean, fine: boolean) {
  const n = fine ? 7 : 4, P = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: number, a: number) => f.add(new THREE.CylinderGeometry(r0, r1, h, n, 1, true).translate(0, h / 2, 0), x, y, z, c, false, 0, 0, a);
  P(0.31, 0.44, 0.7, -1.05, 0, -1.05, ROCK, 0.3); P(0.2, 0.31, 0.36, -1.05, 0.7, -1.05, dk(ROCK, 1.07), 0.3); P(0.09, 0.225, 0.2, -1.05, 1.03, -1.05, SNOW, 0.3); P(0, 0.09, 0.1, -1.05, 1.23, -1.05, SNOW, 0.3); P(0.12, 0.27, 0.42, -1.22, 0, -0.66, dk(ROCK, 0.9), 0.9); P(0, 0.145, 0.17, -1.22, 0.4, -0.66, SNOW, 0.9); P(0.12, 0.27, 0.5, -0.68, 0, -1.22, dk(ROCK, 1.08), 0.1); P(0, 0.145, 0.17, -0.68, 0.48, -1.22, SNOW, 0.1);
  // le surplomb, au-dessus du rail
  const s = f.sub(-0.72, -0.72, PI / 4); s.add(new THREE.DodecahedronGeometry(0.2, 0).scale(1.15, 0.62, 1.75), 0, 0.93, -0.03, dk(ROCK, 1.04)); if (!fine) return; for (const [u, w, r] of [[-0.12, 0.2, 0.06], [0.13, 0.22, 0.055], [-0.14, 0.02, 0.07], [0.16, 0.0, 0.075]]) boulder(s, u, 1.04, w, r, dk(ROCK, 0.96)); for (const [u, h, w, r] of [[-0.1, 0.8, -0.86, 0.05], [0.12, 0.5, -0.9, 0.04]]) { s.add(new THREE.CircleGeometry(r + 0.012, 8).rotateY(PI), u, h, w + 0.02 + (0.8 - h) * -0.12, 0x6a4a34); s.add(new THREE.CircleGeometry(r, 8).rotateY(PI), u, h, w + 0.015 + (0.8 - h) * -0.12, WARM, true); }
}
/** Le pictogramme de la maison : un visiteur derrière les barreaux */
function caged(g: Lean, x: number, y: number, z: number, k: number, bars = true) {
  g.add(new THREE.CircleGeometry(0.02 * k, 8), x, y + 0.075 * k, z, INK); g.add(new THREE.PlaneGeometry(0.044 * k, 0.05 * k), x, y + 0.026 * k, z, INK); for (const s of [-1, 1]) g.add(new THREE.PlaneGeometry(0.011 * k, 0.05 * k), x + s * 0.034 * k, y + 0.042 * k, z, INK, false, s * -0.5);
  if (bars) for (let i = -2; i < 3; i++) g.add(new THREE.PlaneGeometry(0.007 * k, 0.12 * k), x + i * 0.024 * k, y + 0.045 * k, z + 0.002, STEEL);
}
/** Le bureau de la gare et son quai à la hauteur du train, l'escalier sur le côté */
const DECK = { x: -0.06, z: 1.2, y: 0.39 };
function station(f: Lean, c: number, fine: boolean) {
  const { x, z, y } = DECK; f.shell('b', 0.5, 0.36, 0.2, x, 0, z, CREAM); f.box(0.6, 0.03, 0.27, x, 0.36, z, c); if (!fine) { f.box(0.28, 0.2, 0.18, x + 0.4, 0, z, dk(CREAM, 0.9)); f.box(0.46, 0.17, 0.02, x, 0.62, z + 0.12, CREAM); return; }
  for (let k = 0; k < 6; k++) f.shell('bl', 0.07, 0.334 - k * 0.056, 0.17, x + 0.335 + k * 0.07, 0, z, k % 2 ? 0xe2d6bc : 0xd6c8aa); for (const s of [-1, 1]) { f.tube([x + 0.3, y + 0.12, z + s * 0.09], [x + 0.72, 0.13, z + s * 0.09], 0.007, c, false, 4); f.tube([x + 0.72, 0, z + s * 0.09], [x + 0.72, 0.14, z + s * 0.09], 0.007, c, false, 4); }
  // le garde-corps, côté parvis et au bout
  f.tube([x - 0.29, y + 0.12, z + 0.12], [x + 0.29, y + 0.12, z + 0.12], 0.007, c, false, 4); f.tube([x - 0.29, y + 0.12, z + 0.12], [x - 0.29, y + 0.12, z - 0.12], 0.007, c, false, 4); for (let k = 0; k < 6; k++) f.tube([x - 0.29 + k * 0.116, y, z + 0.12], [x - 0.29 + k * 0.116, y + 0.12, z + 0.12], 0.005, c, false, 3);
  // le guichet allumé, la porte, les bandes de couleur ; l'enseigne aux ampoules, un visiteur derrière les barreaux
  const q = z + 0.1; f.plate(0.16, 0.13, 0.006, x - 0.12, 0.14, q, c); f.plate(0.13, 0.1, 0.008, x - 0.12, 0.155, q, WARM, true); f.box(0.18, 0.012, 0.05, x - 0.12, 0.13, q + 0.02, 0xb98a5a); f.plate(0.1, 0.22, 0.008, x + 0.13, 0, q, 0x7a5238); f.ball(0.009, x + 0.165, 0.11, q + 0.01, C.gold); f.shell('b', 0.51, 0.03, 0.21, x, 0, z, dk(c, 0.8));
  for (const s of [-1, 1]) f.box(0.018, 0.42, 0.018, x + s * 0.21, y, z + 0.12, INK); f.box(0.48, 0.19, 0.022, x, y + 0.24, z + 0.12, c); f.plate(0.45, 0.16, 0.004, x, y + 0.255, z + 0.132, CREAM); f.shell('f', 0.45, 0.16, 0.004, x, y + 0.255, z + 0.108, CREAM); caged(f, x, y + 0.275, z + 0.137, 1.05); { const b = f.sub(x, z + 0.104, PI); for (const u of [-0.13, 0, 0.13]) { b.add(new THREE.CircleGeometry(0.04, 8), u, y + 0.335, 0, FUR[0]); for (const e of [-1, 1]) b.add(new THREE.CircleGeometry(0.016, 6), u + e * 0.042, y + 0.34, -0.001, FUR[0]); b.add(new THREE.CircleGeometry(0.026, 7), u, y + 0.327, 0.002, FACE); } }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.add(new THREE.PlaneGeometry(0.03, 0.014), x + s * (0.14 + (i === 1 ? 0.012 : 0)), y + 0.312 + i * 0.022, z + 0.137, 0xf2c23a, false, s * (i - 1) * 0.7); for (let i = 0; i < 9; i++) for (const w of [0, 1]) f.ball(0.008, x - 0.22 + i * 0.055, y + 0.247 + w * 0.176, z + 0.136, WARM, 'neon');
}
/** Hauteur de l'île des singes : ils voient par-dessus le train */
const ISLE = 0.23;
/** La douve, l'île des singes, les quatre paysages et leurs sols ; `n` : la finesse */
function lands(f: Lean, n: number) {
  const fine = n > 8, e = 2.6; ground(f, 0.99, -0.84, 0.48, 0.62, SAND, 3, -0.004, n, e); ground(f, -0.98, 0.62, 0.49, 0.6, MARSH, 5, -0.004, n, e); ground(f, 0.98, 0.84, 0.49, 0.62, BEACH, 7, -0.005, n, e); ground(f, -0.86, -0.9, 0.62, 0.58, 0xb8bca8, 9, -0.005, n, e);
  pour(f, ringWater(0.42, 0.63, fine ? 20 : 10), 0, 0.012, 0); f.wall(0.63, 0.66, 0.018, fine ? 20 : 10, 0, 0, 0, 0xc8c0b0); f.wall(0.36, 0.43, ISLE, fine ? 12 : 7, 0, 0, 0, 0xb4a488); disc(f, 0, ISLE, 0, 0.36, fine ? 12 : 7, 0x8ab04e);
}
/** Le rail du petit train et ses poteaux */
function rail(f: Lean, seg: number, posts: number) { f.add(new THREE.TorusGeometry(RAIL, 0.026, seg > 20 ? 4 : 3, seg).rotateX(PI / 2), 0, TOP - 0.03, 0, 0xc8443a); for (let k = 0; k < posts; k++) { const a = ((k + 0.5) / posts) * PI * 2, x = Math.sin(a) * RAIL, z = Math.cos(a) * RAIL; if (x + z < -1.2) continue; f.wall(0.016, 0.026, TOP - 0.05, 5, x, 0, z, CREAM); f.ball(0.022, x * 1.035, TOP - 0.075, z * 1.035, WARM, 'neon'); } }

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), c = [RED, 0x2f7ab8, 0x3a9a6a][v], gc = [0x7aa24a, 0x8aa844, 0x6a9a52][v]; lands(f, 22); mountain(f, true);
  // la cascade tombe du surplomb dans la douve
  { const s = f.sub(-0.72, -0.72, PI / 4); pour(s, rectWater(0.17, 0.42, 0.02), 0, 1.052, 0.13); pour(s, sheetWater(0.19, 1.03, 0.14), 0, 0.02, 0.335); pour(s, splashWater(0.15, 9), 0, 0.02, 0.47); for (const [u, w, r] of [[-0.19, 0.42, 0.06], [0.2, 0.4, 0.07], [0.28, 0.3, 0.045]]) boulder(s, u, 0.02, w, r, ROCK); }
  // la maison des ours : une porte ronde, une fenêtre allumée, la boîte aux lettres d'où dépasse un poisson ; deux sapins
  { const g = f.sub(-0.72, -0.98, 0.35); g.add(new THREE.CircleGeometry(0.085, 9), 0.06, 0.07, 0.075, 0x6a4a34); g.add(new THREE.CircleGeometry(0.068, 9), 0.06, 0.066, 0.079, 0xb8503a); g.ball(0.009, 0.1, 0.07, 0.084, C.gold); g.add(new THREE.CircleGeometry(0.036, 8), 0.06, 0.225, 0.045, 0x6a4a34); g.add(new THREE.CircleGeometry(0.026, 8), 0.06, 0.225, 0.049, WARM, true); }
  f.box(0.012, 0.1, 0.012, -0.5, 0, -0.84, TRUNK); f.box(0.075, 0.04, 0.045, -0.5, 0.1, -0.84, c); f.tube([-0.46, 0.122, -0.84], [-0.4, 0.14, -0.83], 0.012, 0x7ab0d0, false, 4); for (const [x, z, h] of [[-1.39, -0.38, 0.5], [-0.06, -1.38, 0.44], [-0.46, -1.39, 0.34]]) { f.wall(0.014, 0.018, 0.08, 5, x, 0, z, TRUNK); for (let k = 0; k < 3; k++) f.wall(0, 0.1 - k * 0.024, h * 0.42, 6, x, 0.06 + k * h * 0.24, z, k % 2 ? 0x3f7a4c : 0x35683f); }
  // la savane : le baobab, les acacias, le point d'eau, la termitière
  baobab(f, 1.27, -0.66, 1.0, gc); acacia(f, 0.5, -1.3, 0.5, gc); acacia(f, 1.24, -1.32, 0.66, dk(gc, 1.08)); disc(f, 0.76, 0.001, -0.78, 0.17, 10, dk(SAND, 0.8)); pour(f, discWater(0.14, 10), 0.76, 0.006, -0.78); f.wall(0.01, 0.045, 0.13, 6, 1.0, 0, -0.9, 0xb87a4a); f.wall(0.008, 0.032, 0.08, 5, 1.05, 0, -0.87, 0xb87a4a); for (const [x, z, r] of [[0.94, -0.72, 0.035], [0.6, -0.9, 0.05], [1.42, -0.98, 0.05]]) boulder(f, x, 0.01, z, r, 0xc89a6a); tufts(f, [[0.66, -0.62], [1.1, -0.72], [1.42, -0.42], [0.94, -1.42]], 0xc8a848);
  // le marais : l'eau verte, les nénuphars, les roseaux, le vieux tronc et le tas de chapeaux
  pour(f, discWater(0.25, 11), -1.1, 0.005, 0.66, SWAMP); pour(f, discWater(0.15, 9), -0.84, 0.0045, 0.9, SWAMP); for (const [x, z, r] of [[-1.2, 0.6, 0.05], [-1.02, 0.78, 0.042], [-0.84, 0.95, 0.045], [-1.0, 0.56, 0.035]]) { f.add(new THREE.CircleGeometry(r, 8, 0.4, 5.6).rotateX(-PI / 2), x, 0.012, z, 0x7ab04a); if (r > 0.043) f.wall(0.022, 0.006, 0.02, 6, x, 0.012, z, 0xf28ab8); }
  reeds(f, -1.38, 0.74, 7); reeds(f, -0.72, 1.06, 5); reeds(f, -1.36, 0.22, 6); f.tube([-0.8, 0.03, 0.36], [-0.62, 0.05, 0.62], 0.032, 0x7a6a4a, false, 6); f.tube([-0.7, 0.05, 0.5], [-0.72, 0.15, 0.5], 0.01, 0x7a6a4a, false, 4); hats(f, -1.3, 1.2); mark(f, -1.3, 1.22, 0.2, 0.2, 0x7a9a50, -0.002, 0.4);
  // la plage : le lagon, le palmier, la pierre chaude des lézards sur leurs serviettes, le petit parasol
  pour(f, discWater(0.2, 11), 0.74, 0.004, 0.86, 0x46b4c8); palm(f, 1.36, 0.26, 0.6, 2.6, gc); palm(f, 1.34, 1.32, 0.36, 2.2, gc); f.add(new THREE.DodecahedronGeometry(0.17, 0).scale(1, 0.42, 1.15), 1.28, 0.008, 0.59, 0xc8b496); mark(f, 1.26, 0.52, 0.17, 0.075, 0x3aa8d8, 0.079, 0.17); mark(f, 1.3, 0.66, 0.075, 0.16, 0xf28a3c, 0.0795, 0.2);
  f.wall(0.004, 0.004, 0.26, 4, 1.38, 0.03, 0.52, CREAM); for (let i = 0; i < 6; i++) f.add(new THREE.ConeGeometry(0.11, 0.05, 1, 1, true, (i * PI) / 3, PI / 3), 1.38, 0.3, 0.52, i % 2 ? RED : CREAM); f.wall(0.034, 0.03, 0.05, 7, 1.0, 0, 0.72, 0xf2c23a); f.ball(0.032, 1.14, 0.03, 1.28, 0xf28aa8); 
  // le petit train : la locomotive, trois cages, sept visiteurs
  rail(f, 40, 9);
  { const piv: V3 = [0, 0.012, 0], T = f.on(K.turn(piv, [0, 1, 0], 0.016), piv), car = (a: number) => up(T.sub(Math.sin(a) * RAIL, Math.cos(a) * RAIL, a), TOP + 0.01), a0 = 0.36, d = 0.35; loco(car(a0 + d * 3), c); for (let k = 0; k < 3; k++) { const g = car(a0 + k * d); coach(g, [c, 0xf2b83a, c][k]); g.box(0.07, 0.014, 0.03, 0.17, 0.01, 0, INK); }
    const A = up(car(a0 + d * 2), 0.036), B = up(car(a0 + d), 0.036), D = up(car(a0), 0.036), Y = 0.1;
    rider(A, 0.07, 0.03, 0.1, 0x3a6ab8, [-0.035, 0.13, 0.05], [0.035, 0.13, 0.05], 0, 0xf2d890); rider(A, -0.07, 0.02, -0.2, 0xf28aa8, [-0.05, Y, 0.09], [0.03, Y + 0.02, 0.1], 1); rider(B, 0.075, -0.01, PI - 0.3, 0x4fa860, [-0.034, 0.15, 0.05], [0.034, 0.15, 0.05], 2); rider(B, -0.02, 0.03, 0.1, 0xf4f0e6, [-0.06, 0.17, 0.0], [0.06, 0.17, 0.0], 3); rider(B, -0.1, 0.02, 0, 0xb45ad8, [-0.034, 0.1, 0.055], [0.034, 0.12, 0.055], 4, 0xd8443a); rider(D, 0.06, 0.03, -0.1, 0xf28a3c, [-0.035, 0.12, 0.05], [0.035, 0.1, 0.05], 5); rider(D, -0.06, 0.02, 0.2, 0x3aa8a0, [-0.035, 0.14, 0.05], [0.07, 0.1, 0.09], 6); }
  // l'île des singes : les gradins, le seau de maïs soufflé, la troupe qui regarde passer les cages
  { const g = f.sub(0, 0, PI / 4), y = ISLE, k = 1.5; g.box(0.62, 0.07, 0.13, 0, y, 0.11, 0xb98a5a); g.box(0.62, 0.155, 0.13, 0, y, -0.02, 0xa87a4c); g.shell('b', 0.63, 0.012, 0.14, 0, y + 0.07, 0.11, c); g.shell('b', 0.63, 0.012, 0.14, 0, y + 0.155, -0.02, c);
    monkey(g, -0.215, y + 0.085, 0.09, 0.15, k, 1, [-0.05, 0.05, 0.05], [0.06, 0.17, 0.08], { laugh: true }); popcorn(g, 0.105, y + 0.082, 0.12, 1.55); monkey(g, 0.235, y + 0.085, 0.09, -0.2, k, 2, [-0.03, 0.06, 0.05], [0.03, 0.055, 0.055], { laugh: true });
    { const m = monkey(g, -0.02, y + 0.085, 0.09, 0, k * 1.08, 0, [-0.04, 0.04, 0.055], null), piv = m.w(0.034, 0.09, 0), a = m.on(K.sway(piv, [Math.cos(m.ry), 0, -Math.sin(m.ry)], 0.42, 0.55), piv); a.tube([0.034, 0.09, 0], [0.036, 0.085, 0.072], 0.0115, FUR[0], false, 4); a.ball(0.013, 0.036, 0.085, 0.072, FACE); a.ball(0.013, 0.034, 0.1, 0.078, 0xfff0b8); }
    // au second rang : les jumelles, le petit qui lance du maïs aux visiteurs, l'ancien qui prend une photo
    { const m = monkey(g, -0.12, y + 0.17, -0.04, 0.1, k * 0.95, 3, [-0.022, 0.125, 0.062], [0.022, 0.125, 0.062]); for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.012, 0.009, 0.04, 6).rotateX(PI / 2), s * 0.013, 0.132, 0.062, INK); monkey(g, 0.2, y + 0.17, -0.04, -0.1, k * 0.72, 2, [-0.06, 0.16, 0.03], [0.05, 0.19, 0.0], { laugh: true }); const q = monkey(g, 0.05, y + 0.17, -0.04, 0, k * 0.95, 1, [-0.026, 0.1, 0.06], [0.026, 0.1, 0.06], { hat: c }); q.box(0.045, 0.028, 0.02, 0, 0.1, 0.066, INK); q.add(new THREE.CircleGeometry(0.01, 7), 0, 0.114, 0.077, 0x9ad0e8); for (const [x, h, z] of [[0.22, 0.55, 0.16], [0.28, 0.47, 0.25], [0.16, 0.5, 0.29]]) g.ball(0.011, x, h, z, 0xfff0b8); }
    // l'arbre aux bananes, le pneu, et la pancarte : ne pas nourrir les visiteurs
    limb(g, [0.24, y, -0.2], [0.22, y + 0.42, -0.22], 0.04, 0.024, TRUNK, 6); for (const [x, h, z, r] of [[0.22, 0.74, -0.22, 0.14], [0.08, 0.69, -0.24, 0.1], [0.34, 0.67, -0.16, 0.1]]) g.ball(r, x, h, z, dk(gc, 0.9 + r), false, 1.2, 0.66, 1, 0); for (const [x, z] of [[0.08, -0.17], [0.3, -0.09]]) for (let i = 0; i < 3; i++) g.tube([x + i * 0.014 - 0.014, 0.65, z], [x + (i - 1) * 0.024, 0.6, z + 0.012], 0.008, 0xf6d23a, false, 4);
    const q = g.sub(-0.29, 0.2, -0.15); q.box(0.012, 0.2, 0.012, 0, y - 0.06, 0, TRUNK); q.box(0.13, 0.1, 0.01, 0, y + 0.13, 0.008, CREAM); caged(q, -0.026, y + 0.145, 0.0145, 0.62, false); for (let i = 0; i < 2; i++) q.add(new THREE.PlaneGeometry(0.022, 0.012), 0.022 + i * 0.013, y + 0.178 + i * 0.012, 0.0145, 0xe8b820, false, 0.5 + i * 0.7); q.add(new THREE.PlaneGeometry(0.13, 0.013), 0, y + 0.18, 0.0165, RED, false, 0.62); }
  // la gare : le chef est un singe, il attend les prochains ; sur l'escalier et devant, la file. Le petit a compris, il tire son père
  ground(f, 0, 1.36, 0.9, 0.14, 0xe9dfc2, 13, -0.003, 22, 5); station(f, c, true); monkey(f, DECK.x - 0.2, DECK.y, 1.17, PI - 0.5, 1.45, 0, [-0.07, 0.15, 0.03], [0.05, 0.12, 0.05], { hat: 0x2a4a8a, stand: true });
  { folk(S, at(f, DECK.x + 0.06, DECK.y, 1.17), 0, 0, PI + 0.3, 0xf2c23a, { hat: 'brim', hatColor: 0xf4ecd8, L: [-0.03, 0.14, 0.04], R: [0.03, 0.14, 0.04], legs: 0x7a6a4a }).box(0.036, 0.022, 0.018, 0, 0.13, 0.046, INK); folk(S, at(f, DECK.x + 0.4, 0.276, 1.2), 0, 0, -PI / 2, 0xf28aa8, { long: true, step: 0.02, skirt: 0x7a5aa8 }); folk(S, at(f, DECK.x + 0.62, 0.11, 1.2), 0, 0, -PI / 2, 0x3a6ab8, { step: 0.024, hat: 'cap', hatColor: c });
    folk(K, f, 0.86, 1.3, -1.9, 0x5a8a5a, { legs: 0x4a5a7a, L: [-0.05, 0.12, 0.03], R: [0.075, 0.085, -0.01], look: { amp: 0.4, freq: 0.7 } }); folk(K, f.sub(0.97, 1.34, 1.2, 0.72), 0, 0, 0, 0xf2583a, { step: 0.034, L: [-0.05, 0.09, -0.09], R: [0.06, 0.13, 0.04], work: { s: 1, amp: 0.6, freq: 2.4 } }); f.tube([0.98, 0.09, 1.33], [1.0, 0.33, 1.36], 0.002, 0xf4f0e6, false, 3); f.ball(0.042, 1.0, 0.37, 1.36, 0xf2c23a, false, 1, 1.15, 1, 1); }
  // la carriole du marchand de glaces, son parasol, une gourmande
  { const g = f.sub(-0.62, 1.32, 0.15); g.box(0.2, 0.1, 0.11, 0, 0.03, 0, 0xfaf6ee); g.shell('b', 0.21, 0.02, 0.12, 0, 0.13, 0, 0xf28aa8); for (let i = 0; i < 5; i++) g.plate(0.02, 0.08, 0.004, -0.08 + i * 0.04, 0.04, 0.055, i % 2 ? 0x7ac8d8 : 0xf28aa8); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 8).rotateX(PI / 2), 0, 0.035, s * 0.062, INK); g.wall(0.005, 0.005, 0.24, 4, -0.07, 0.15, 0, CREAM); for (let i = 0; i < 8; i++) g.add(new THREE.ConeGeometry(0.17, 0.07, 1, 1, true, (i * PI) / 4, PI / 4), -0.02, 0.41, 0, i % 2 ? 0xf28aa8 : 0xfaf6ee);
    g.wall(0.03, 0.004, 0.07, 6, 0.075, 0.15, 0.01, 0xd8a058); g.ball(0.032, 0.075, 0.235, 0.01, 0xffc8d8); g.ball(0.024, 0.075, 0.272, 0.01, 0x9ae0c8); folk(K, g, -0.02, -0.12, 0, 0xfaf6ee, { apron: 0xf28aa8, hat: 'cap', hatColor: 0xfaf6ee, R: [0.045, 0.14, 0.07], L: [-0.045, 0.12, 0.06], work: { s: 1, amp: 0.4, freq: 1.4 } }); folk(K, g, 0.17, 0.08, -2.2, 0x7ac8d8, { skirt: 0xf2c23a, long: true, R: [0.03, 0.15, 0.04], L: [-0.04, 0.11, 0.03] }); }
  // les rives, les lanternes
  for (let k = 0; k < 11; k++) { const a = 0.3 + (k / 11) * PI * 2 + H(k, 3) * 0.2; pebble(f, Math.sin(a) * 0.68, 0.01, Math.cos(a) * 0.68, 0.03 + H(k, 5) * 0.025, k % 2 ? ROCK : 0xc0b8a8); } tufts(f, [[0.36, 0.72], [-0.3, 0.74], [-0.76, 0.1], [0.76, 0.02], [0.02, -0.78], [0.3, -0.72]], 0x739a50); for (const [x, z] of [[0.62, 1.45], [-0.38, 1.45], [0.5, -0.98], [0.14, -0.82]]) lampPost(f, x, z, 0.3, INK, WARM);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), c = [RED, 0x2f7ab8, 0x3a9a6a][v], gc = [0x7aa24a, 0x8aa844, 0x6a9a52][v]; lands(f, 8); mountain(f, false); rail(f, 12, 0); station(f, c, false); const s = f.sub(-0.72, -0.72, PI / 4); pour(s, sheetWater(0.19, 1.03, 0.14), 0, 0.02, 0.335);
  pour(f, discWater(0.25, 6), -1.1, 0.005, 0.66, SWAMP); pour(f, discWater(0.2, 6), 0.74, 0.004, 0.86, 0x46b4c8); f.wall(0.06, 0.11, 0.42, 5, 1.27, 0, -0.66, 0xb08a6a); f.ball(0.17, 1.27, 0.47, -0.66, gc, false, 1.2, 0.5, 1.1); for (const [x, z, h] of [[0.5, -1.3, 0.5], [1.24, -1.32, 0.66], [1.33, 0.26, 0.6]]) { f.box(0.03, h, 0.03, x, 0, z, TRUNK); f.ball(0.17, x, h, z, gc, false, 1.1, 0.3, 1); } for (const [x, z, h] of [[-1.39, -0.38, 0.5], [-0.06, -1.38, 0.44]]) f.wall(0, 0.1, h, 3, x, 0.05, z, 0x3f7a4c);
  const g = f.sub(0, 0, PI / 4); g.shell('b', 0.62, 0.07, 0.13, 0, ISLE, 0.11, 0xb98a5a); g.shell('b', 0.62, 0.155, 0.13, 0, ISLE, -0.02, c); for (const [x, y, z, i] of [[-0.215, 0.31, 0.09, 1], [-0.02, 0.31, 0.09, 0], [0.235, 0.31, 0.09, 2], [-0.12, 0.39, -0.04, 3], [0.05, 0.39, -0.04, 1]]) g.shell('bd', 0.1, 0.23, 0.08, x, y, z, FUR[i]); g.shell('b', 0.09, 0.12, 0.09, 0.105, 0.31, 0.12, RED); g.shell('bt', 0.05, 0.4, 0.05, 0.22, ISLE, -0.21, TRUNK); g.ball(0.18, 0.2, 0.71, -0.22, gc, false, 1.3, 0.6, 1);
  f.box(0.2, 0.14, 0.12, -0.62, 0, 1.32, 0xf28aa8); f.wall(0, 0.17, 0.08, 4, -0.64, 0.37, 1.32, 0xfaf6ee); f.add(new THREE.PlaneGeometry(0.13, 0.1), DECK.x - 0.12, 0.2, DECK.z + 0.104, WARM, true);
}

// ---------- Âge futuriste : la roue ----------

/** Le tube des visiteurs, dans le repère de la roue : on y entre devant à gauche, il fait le tour par derrière et lâche son monde dans l'enclos, à droite. Rien devant la roue */
const TUBE = 0.1, PATH: V3[] = [[-0.9, 0.1, 0.89], [-0.91, 0.4, 0.88], [-1.03, 0.62, 0.5], [-1.04, 0.74, -0.04], [-0.84, 0.88, -0.6], [-0.32, 0.99, -0.95], [0.32, 0.99, -0.95], [0.84, 0.87, -0.6], [1.04, 0.7, -0.1], [0.98, 0.49, 0.28], [0.74, 0.34, 0.4]];
const path = (w: Lean) => new THREE.CatmullRomCurve3(PATH.map((q) => new THREE.Vector3(...w.w(...q))));
/** Verre du tube : on n'en dessine que le fond, vu de l'intérieur (la face avant laisse voir qui rampe) */
function glassTube(p: Parts, cu: THREE.Curve<THREE.Vector3>, n: number, seg: number) {
  const g = new THREE.TubeGeometry(cu, n, TUBE, seg), ix = Array.from(g.index!.array); for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.deleteAttribute('normal'); g.computeVertexNormals(); p.add(g, 0, 0, 0, 0x5ea4c4, 0, 'neon');
  const T = cu.getPoints(22).slice(3).map((q) => q.add(new THREE.Vector3(-0.012, TUBE * 0.93, 0.03))); p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(T), 22, 0.0055, 3), 0, 0, 0, 0xffffff, 0, 'neon');
}
/** Dessine dans le tube au point `t` : +x vers l'avant de la marche, +y vers le haut */
function along(p: Parts, cu: THREE.Curve<THREE.Vector3>, t: number, draw: (g: Lean) => void) {
  const X = cu.getTangentAt(t), P = cu.getPointAt(t), Z = X.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), m = new THREE.Matrix4().makeBasis(X, Z.clone().cross(X), Z).setPosition(P), q = new Parts(); draw(new Lean(q, 0, 0, 0, 1, 0));
  for (const g of q.body) p.body.push(g.applyMatrix4(m)); for (const g of q.glow) p.glow.push(g.applyMatrix4(m));
}
/** Visiteur à quatre pattes, vers +x */
function crawler(g: Lean, body: number, i: number) {
  const y = -0.086, sk = SKIN[i % 4], lg = [0x3c4a6a, 0x6a5242, 0x3c3c48][i % 3]; g.shell('', 0.085, 0.034, 0.05, 0, y + 0.048, 0, body, false, 0.12); g.shell('b', 0.034, 0.036, 0.034, 0.062, y + 0.066, 0, sk); g.shell('b', 0.036, 0.013, 0.037, 0.06, y + 0.1, 0, HAIR[(i * 3) % 4]);
  for (const s of [-1, 1]) { rod(g, [0.032, y + 0.055, s * 0.02], [0.045 + s * 0.022, y + 0.004, s * 0.024], 0.01, sk); rod(g, [-0.036, y + 0.05, s * 0.016], [-0.045 - s * 0.022, y + 0.008, s * 0.018], 0.012, lg); }
}
/** La roue : son repère fait face au coin avant droit ; milieu, rayon, demi-largeur */
const WHEEL = { y: 0.64, r: 0.53, d: 0.13 };
function wheelParts(g: Lean, N: number, c: number, seg: number) {
  const { r, d } = WHEEL; for (const s of [-1, 1]) { g.add(new THREE.RingGeometry(r - 0.05, r, seg), 0, 0, s * d, c); g.add(new THREE.RingGeometry(r - 0.05, r, seg).rotateY(PI), 0, 0, s * d - 0.002, dk(c, 0.85)); } g.add(new THREE.RingGeometry(r, r + 0.014, seg), 0, 0, d + 0.002, N, 'neon');
  for (let k = 0; k < seg; k++) { const a = (k / seg) * PI * 2; g.shell('fd', 0.045, 0.016, d * 2, Math.sin(a) * (r - 0.02), -Math.cos(a) * (r - 0.02) - 0.008, 0, k % 2 ? 0xf2f4f6 : 0xc8d2dc, false, a); } for (let k = 0; k < 3; k++) g.add(new THREE.BoxGeometry(0.03, (r - 0.03) * 2, 0.016), 0, 0, -d - 0.012, 0xdfe5ec, false, (k * PI) / 3 + 0.3); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8).rotateX(PI / 2), 0, 0, -d, N, 'neon');
}
/** Le grand hamster, assis, tourné vers +z : les bajoues pleines, une graine dans une main, le chronomètre dans l'autre */
function hamster(f: Lean, x: number, y: number, z: number, ry: number, k: number, coat: number, N: number, big: boolean) {
  const g = at(f, x, y, z, ry, k), W = 0xfdf6ea, d = big ? 1 : 0; g.ball(0.15, 0, 0.14, 0, coat, false, 1.05, 1.02, 0.95, d); g.ball(0.12, 0, 0.125, 0.052, W, false, 0.92, 1, 0.92, d); g.ball(0.118, 0, 0.315, 0.02, coat, false, 1.08, 0.92, 0.95, d); g.ball(0.05, 0, 0.29, 0.105, W, false, 1.1, 0.85, 0.9, 0);
  for (const s of [-1, 1]) { g.ball(0.058, s * 0.082, 0.275, 0.068, W, false, 1, 0.95, 1, 0); g.ball(0.04, s * 0.086, 0.415, 0, dk(coat, 0.8), false, 1, 1.1, 0.5, 0); g.ball(0.024, s * 0.086, 0.415, 0.014, 0xf4a8b0, false, 1, 1.1, 0.5, 0); g.ball(0.018, s * 0.048, 0.342, 0.112, INK); g.ball(0.006, s * 0.044, 0.35, 0.127, 0xffffff, 'neon'); g.ball(0.034, s * 0.075, 0.018, 0.13, 0xf4b8b8, false, 0.8, 0.5, 1.3, 0); }
  g.ball(0.014, 0, 0.312, 0.148, 0xf0808e); g.plate(0.02, 0.018, 0.004, 0, 0.262, 0.146, 0xffffff); for (const [s, h] of [[-1, 0.19], [1, 0.2]]) { limb(g, [s * 0.13, 0.215, 0.03], [s * 0.075, h, 0.15], 0.036, 0.026, coat, 5); g.ball(0.026, s * 0.07, h, 0.158, 0xf4b8b8); }
  if (big) { g.add(new THREE.OctahedronGeometry(0.05, 0).scale(0.6, 1.25, 0.4), -0.06, 0.222, 0.182, INK, false, 0.3); g.add(new THREE.OctahedronGeometry(0.05, 0).scale(0.24, 1.28, 0.42), -0.06, 0.222, 0.183, W, false, 0.3); const h = 0.215; g.add(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 10).rotateX(PI / 2), 0.075, h, 0.19, C.gold); g.add(new THREE.CircleGeometry(0.042, 10), 0.075, h, 0.2025, N, 'neon'); g.box(0.016, 0.02, 0.016, 0.075, h + 0.05, 0.19, C.gold); g.tube([0.075, h, 0.204], [0.075, h + 0.032, 0.204], 0.004, INK, false, 3); g.tube([0.075, h, 0.204], [0.098, h - 0.01, 0.204], 0.004, INK, false, 3); }
  else { g.box(0.15, 0.2, 0.014, 0.05, 0.13, 0.19, 0xb98a5a, false, 0.1); g.box(0.12, 0.16, 0.006, 0.05, 0.146, 0.2, 0xffffff, false, 0.1); }
}
/** Arbre à lumière : un fût clair, deux parasols de feuilles bordés de néon */
function lightTree(f: Lean, x: number, z: number, h: number, c: number, N: number) {
  f.wall(0.012, 0.024, h, 6, x, 0, z, 0xf2ece0); f.tube([x, h * 0.55, z], [x + 0.11, h * 0.78, z + 0.03], 0.009, 0xf2ece0, false, 4); for (const [u, r, w] of [[0, 0.17, 0], [-0.22 * h, 0.1, 0.11]]) { f.add(new THREE.ConeGeometry(r, r * 0.42, 9), x + w, h + u + r * 0.2, z + w * 0.3, c); f.add(new THREE.RingGeometry(r * 0.86, r * 1.02, 9).rotateX(PI / 2), x + w, h + u - 0.002, z + w * 0.3, N, 'neon'); f.add(new THREE.RingGeometry(r, r * 1.07, 9).rotateX(-PI / 2), x + w, h + u, z + w * 0.3, N, 'neon'); }
}
/** Les sols de l'âge futuriste : quatre paysages, la douve, l'enclos des visiteurs et ses copeaux */
function lands5(f: Lean, n: number) {
  const fine = n > 8, e = 2.6, m = fine ? 24 : 10; ground(f, 1.03, -0.96, 0.44, 0.5, SAND, 3, -0.004, n, e); ground(f, -1.03, 0.66, 0.44, 0.62, MARSH, 5, -0.004, n, e); ground(f, 1.03, 0.94, 0.45, 0.52, BEACH, 7, -0.005, n, e); ground(f, -0.86, -0.92, 0.6, 0.56, 0xe4eef4, 9, -0.005, n, e);
  pour(f, ringWater(0.79, 0.93, m), 0, 0.01, 0); f.wall(0.79, 0.79, 0.02, m, 0, 0, 0, 0xf2f4f6); disc(f, 0, 0.02, 0, 0.79, m, 0xf0d8a4); disc(f, 0, 0.0215, 0, 0.79, m, 0xffffff, 0.76); f.wall(0.955, 0.97, 0.014, m, 0, 0, 0, 0xf2f4f6);
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), N = [0x46e0ff, 0xff7ad0, 0x7affb0][v], M = [0xff8ad8, 0x5ae0ff, 0xffd24a][v], c = [0xe84a5e, 0x8a6af0, 0x3ab8a8][v], gc = [0x6ab86a, 0x8ac05a, 0x5ab090][v], w = f.sub(0, 0, PI / 4), y0 = 0.02; lands5(f, 22);
  for (let k = 0; k < 26; k++) { const a = H(k, 21) * PI * 2, r = 0.2 + H(k, 23) * 0.52; f.add(new THREE.PlaneGeometry(0.05, 0.016).rotateX(-PI / 2), Math.sin(a) * r, 0.0225 + k * 0.0002, Math.cos(a) * r, k % 3 ? 0xe0bc7c : 0xfaecc8, false, 0, 0, a * 5); }
  // la roue tourne ; un visiteur a cessé de courir, il fait le tour avec elle
  { const piv = w.w(0, WHEEL.y, 0), g = w.on(K.turn(piv, [Math.SQRT1_2, 0, Math.SQRT1_2], -0.09), piv), q = up(g, WHEEL.y); wheelParts(q, N, c, 22);
    const a = 2.2, sx = Math.sin(a) * 0.45, sy = -Math.cos(a) * 0.45, P = (u: number, h: number): [number, number] => [sx + Math.cos(a) * u - Math.sin(a) * h, sy + Math.sin(a) * u + Math.cos(a) * h], bx = (W: number, h: number, d: number, u: number, e: number, col: number) => { const [x, y] = P(u, e); q.shell('', W, h, d, x, y, 0, col, false, a); }; bx(0.07, 0.035, 0.055, 0, 0.0, 0xf2c23a); bx(0.034, 0.034, 0.034, 0.056, 0.002, SKIN[0]); bx(0.012, 0.036, 0.036, 0.078, 0.002, HAIR[0]); for (const s of [-1, 1]) { const A = P(0.03, 0.02), B = P(0.05, 0.02), D = P(-0.03, 0.02), E = P(-0.1, 0.012); q.tube([A[0], A[1], s * 0.026], [B[0], B[1], s * 0.08], 0.01, 0xf2c23a, false, 4); q.tube([D[0], D[1], s * 0.014], [E[0], E[1], s * 0.045], 0.011, 0x3c4a6a, false, 4); } }
  for (const s of [-1, 1]) { w.tube([s * 0.4, y0, -0.24], [0, WHEEL.y, -0.19], 0.018, 0xf2f4f6, false, 5); w.box(0.12, 0.02, 0.08, s * 0.4, y0, -0.24, 0xc8d2dc); } w.add(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 6).rotateX(PI / 2), 0, WHEEL.y, -0.18, 0x8a96a2);
  // ceux qui courent encore : la sportive, le monsieur et sa mallette, l'ado qui se filme, celui qui n'en peut plus
  { const run = (x: number, body: number, k: number, o: Parameters<typeof folk>[6]) => { const Y = WHEEL.y - Math.sqrt(0.488 ** 2 - x * x); return folk(K, at(w, x, Y, (k % 2 ? 1 : -1) * 0.045), 0, 0, PI / 2, body, o); }; run(0.24, 0xf2583a, 0, { step: 0.036, long: true, L: [-0.045, 0.12, 0.05], R: [0.045, 0.1, -0.04], work: { s: 1, amp: 0.8, freq: 3.4 } }); const b = run(0.09, 0x4a5a7a, 1, { step: 0.036, beard: [0x8a5a30, 0.02], L: [-0.045, 0.13, 0.045], R: [0.05, 0.075, -0.05], work: { s: -1, amp: 0.7, freq: 3.2, phase: 1 } }); b.box(0.02, 0.045, 0.06, 0.05, 0.028, -0.05, 0x7a4a28);
    run(-0.06, 0x3aa8d8, 2, { step: 0.03, hat: 'cap', hatColor: M, R: [0.035, 0.18, 0.06], L: [-0.045, 0.1, -0.03], work: { s: -1, amp: 0.7, freq: 3.6, phase: 2 } }); run(-0.23, 0x8a5ad8, 3, { step: 0.03, L: [-0.04, 0.2, 0.05], R: [0.04, 0.2, 0.05], work: { s: 1, amp: 0.5, freq: 2.2 } }); }
  // le grand hamster sur son coussin les chronomètre, le petit tient le carnet
  { const ry = PI / 2 - 0.45; w.cup(0.2, 0.21, 0.05, 10, -0.46, y0, 0.4, M); w.wall(0.213, 0.213, 0.012, 10, -0.46, y0 + 0.02, 0.4, C.gold); hamster(w, -0.46, y0 + 0.045, 0.4, ry, 1.16, [0xe89a4a, 0xd8a868, 0xc88a5a][v], N, true); hamster(w, -0.16, y0, 0.6, ry + 0.2, 0.48, 0xb8a08a, N, false); }
  // la bouteille et sa bille, la gamelle de frites, un sandwich ; on se sert avec les mains
  { const b = w.sub(0.62, -0.3, 0); b.tube([0.07, y0, -0.1], [0.07, 0.78, -0.1], 0.012, 0x8a96a2, false, 5); for (const h of [0.46, 0.66]) b.tube([0.07, h, -0.1], [0, h, -0.06], 0.01, 0x8a96a2, false, 4); b.cyl(0.075, 0.075, 0.2, 10, 0, 0.44, 0, [0xff9a3a, 0x7ae0a0, 0xff7ab0][v], 'neon'); b.wall(0.075, 0.075, 0.12, 10, 0, 0.64, 0, 0xd8f0f8, 'neon'); b.cyl(0.08, 0.08, 0.02, 10, 0, 0.76, 0, c); b.cyl(0.05, 0.03, 0.06, 8, 0, 0.38, 0, c); b.tube([0, 0.38, 0], [0.0, 0.26, 0.09], 0.013, 0xc8d2dc, false, 5); b.ball(0.015, 0.0, 0.255, 0.094, 0xf2f4f6);
    folk(S, at(b, -0.01, y0, 0.15), 0, 0, PI, 0x4fa860, { L: [-0.04, 0.14, 0.05], R: [0.04, 0.14, 0.05] }); folk(K, at(b, 0.1, y0, 0.2), 0, 0, PI - 0.4, 0xf28aa8, { long: true, skirt: 0x7a5aa8, look: { amp: 0.3, freq: 0.8 } });
    const g = w.sub(0.16, 0.58); g.wall(0.125, 0.105, 0.055, 12, 0, y0, 0, c); disc(g, 0, y0 + 0.055, 0, 0.125, 12, dk(c, 1.2), 0.1); disc(g, 0, y0 + 0.04, 0, 0.1, 10, 0xd8a040); for (let k = 0; k < 13; k++) { const a = k * 2.4, r = 0.016 * Math.sqrt(k); g.box(0.014, 0.075, 0.014, Math.sin(a) * r, y0 + 0.035, Math.cos(a) * r, k % 2 ? 0xffd860 : 0xf2b83a, false, (H(k, 9) - 0.5) * 1.1, a); } g.cyl(0.036, 0.036, 0.012, 8, 0.05, y0 + 0.055, 0.05, 0xd89a4a); g.cyl(0.039, 0.039, 0.01, 8, 0.05, y0 + 0.067, 0.05, 0x6ab04a); g.ball(0.037, 0.05, y0 + 0.077, 0.05, 0xe0a050, false, 1, 0.65, 1, 0);
    folk(K, g.sub(0.1, -0.15, -0.5), 0, 0, 0, 0xf4f0e6, { y: y0, hat: 'cap', hatColor: 0x3a6ab8, L: [-0.03, 0.13, 0.05], R: [0.03, 0.17, 0.04], work: { s: 1, amp: 0.4, freq: 2 } }); folk(K, g.sub(-0.08, -0.16, 0.45), 0, 0, 0, 0x3a6ab8, { y: y0, L: [-0.03, 0.15, 0.04], R: [0.05, 0.09, 0.07], work: { s: 1, amp: 0.5, freq: 1.7, phase: 1 } }); }
  // le tube de lumière et ses bagues ; dedans, les visiteurs à quatre pattes ; au bout, l'un tombe dans les copeaux, l'autre s'y est assis
  const cu = path(w); glassTube(p, cu, 36, 7); for (let k = 0; k < 13; k++) along(p, cu, 0.13 + k * 0.0705, (g) => { g.add(new THREE.CylinderGeometry(TUBE + 0.008, TUBE + 0.008, 0.03, 9, 1, true).rotateZ(PI / 2), 0, 0, 0, k % 2 ? 0xf2f4f6 : N, k % 2 ? false : 'neon'); });
  [[0.2, 0xf2583a], [0.3, 0x4fa860], [0.42, 0xf2c23a], [0.56, 0x3a6ab8], [0.69, 0xf28aa8], [0.86, 0xb45ad8]].forEach(([t, b], i) => { const P = cu.getPointAt(t), piv: V3 = [P.x, P.y, P.z]; K.fan?.((q) => along(q, cu, t, (g) => crawler(g, b, i)), piv, [0, 1, 0], 0.13, 2.2, i * 1.3, 0.004); });
  for (const t of [0.28, 0.44, 0.62, 0.76]) { const P = cu.getPointAt(t); f.wall(0.014, 0.022, P.y - 0.11, 5, P.x, 0, P.z, 0xf2f4f6); }
  along(p, cu, 1, (g) => g.add(new THREE.CylinderGeometry(0.13, TUBE, 0.05, 10, 1, true).rotateZ(-PI / 2), 0.015, 0, 0, M, 'neon')); tilted(w, 0.52, 0.13, 0.47, -PI / 2 + 0.5, 0.45, (g) => { folk(S, g, 0, 0, 0, 0x3aa8a0, { L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03], legs: 0x6a5242, step: 0.04 }); }); folk(K, w, 0.4, 0.62, -0.3, 0xf28a3c, { y: y0 + 0.004, sit: true, look: { amp: 0.5, freq: 1.6 } });
  // l'entrée : le tube avale le visiteur suivant, son chapeau reste en bas
  { const [x, , z] = w.w(...PATH[0]); f.wall(0.12, 0.104, 0.05, 10, x, 0.06, z, c); f.wall(0.107, 0.107, 0.03, 10, x, 0.11, z, M, 'neon');
    folk(S, at(f, x, 0.2, z), 0, 0, 0.4, 0xf28a3c, { L: [-0.03, 0.2, 0.0], R: [0.03, 0.2, 0.0], legs: 0x3c4a6a }); f.cyl(0.036, 0.036, 0.006, 8, x + 0.16, 0, z + 0.05, 0xf2d890); f.cyl(0.02, 0.022, 0.024, 7, x + 0.16, 0.005, z + 0.05, 0xf2d890); f.cyl(0.13, 0.14, 0.016, 12, x, 0, z, 0xf2f4f6); for (const s of [-1, 1]) f.wall(0.01, 0.01, 0.07, 4, x + s * 0.1, 0.01, z, 0x8a96a2);
    ground(f, 0.02, 1.36, 0.74, 0.13, 0xdfe5ec, 13, -0.003, 20, 5); for (let k = 0; k < 4; k++) f.add(new THREE.CircleGeometry(0.03, 3).rotateX(-PI / 2), 0.56 - k * 0.1, 0.001, 1.4, N, 'neon', 0, 0, PI);
    { const b = f.sub(-0.34, 1.34, 0.2); b.box(0.03, 0.34, 0.03, 0, 0, 0, 0xf2f4f6); b.box(0.26, 0.2, 0.024, 0, 0.3, 0.01, 0x2a3044); b.shell('', 0.28, 0.014, 0.034, 0, 0.5, 0.01, N, 'neon'); b.add(new THREE.RingGeometry(0.062, 0.076, 16), 0, 0.4, 0.024, M, 'neon'); b.add(new THREE.CircleGeometry(0.014, 7), 0.012, 0.424, 0.025, 0xffffff, 'neon'); for (const [u, h, a] of [[0, 0.396, -0.25], [0.02, 0.372, 0.6], [-0.018, 0.37, -0.7], [0.026, 0.402, 0.9]]) b.add(new THREE.PlaneGeometry(0.01, 0.036), u, h, 0.025, 0xffffff, 'neon', a); }
    folk(K, f, 0.24, 1.38, -PI / 2, 0x5a8a5a, { L: [-0.05, 0.09, 0], R: [0.04, 0.17, 0.03], look: { amp: 0.4, freq: 0.6 } }); folk(K, f, 0.38, 1.38, -PI / 2, 0xf4f0e6, { skirt: 0xd84a6a, long: true, look: { amp: 0.3, freq: 0.9 } }); folk(K, f.sub(0.53, 1.38, -PI / 2, 0.72), 0, 0, 0, 0xf2c23a, { L: [-0.05, 0.16, 0.03], R: [0.05, 0.16, 0.03], work: { s: 1, amp: 0.6, freq: 2.6 } }); }
  // chaque paysage a son ciel. La plage : un petit soleil au-dessus des lézards ; le lagon, les palmiers
  f.ball(0.07, 1.32, 0.62, 0.62, 0xffb830, 'neon', 1, 1, 1, 1); f.add(new THREE.RingGeometry(0.1, 0.115, 16).rotateX(-0.6), 1.32, 0.62, 0.62, 0xffe08a, 'neon'); f.wall(0.03, 0.045, 0.018, 8, 1.32, 0.7, 0.62, 0xf2f4f6);
  pour(f, discWater(0.17, 11), 0.86, 0.004, 0.94, 0x46b4c8); palm(f, 1.33, 1.24, 0.46, 2.6, gc); palm(f, 0.72, 1.4, 0.34, 0.6, gc); f.add(new THREE.DodecahedronGeometry(0.17, 0).scale(1, 0.42, 1.15), 1.28, 0.008, 0.59, 0xc8b496); mark(f, 1.26, 0.52, 0.17, 0.075, 0x3aa8d8, 0.079, 0.17); mark(f, 1.3, 0.66, 0.075, 0.16, 0xf28a3c, 0.0795, 0.2); for (const [x, z, k] of [[1.1, 0.76, 0], [0.98, 1.3, 1], [1.36, 0.88, 2]]) for (let i = 0; i < 3; i++) f.wall(0.004, 0.012, 0.05 + i * 0.016, 4, x + (i - 1) * 0.022, 0, z + (i % 2) * 0.02, [0xff7aa8, 0xffa03a, M][k], 'neon');
  // les ours : un nuage qui neige, l'igloo allumé, les sapins blancs, la glissade de glace
  cloud(f, -1.12, 0.98, -1.12, 1.35, 7); f.wall(0.05, 0.07, 0.025, 8, -1.12, 1.13, -1.12, 0xc8d2dc); for (let k = 0; k < 14; k++) f.ball(0.009, -1.12 + (H(k, 3) - 0.5) * 0.42, 0.3 + H(k, 5) * 0.55, -1.12 + (H(k, 7) - 0.5) * 0.42, 0xffffff, 'neon');
  { const g = f.sub(-1.04, -1.04, PI / 4 + 0.35); g.add(new THREE.SphereGeometry(0.2, 9, 4, 0, PI * 2, 0, PI / 2), 0, 0, 0, SNOW); g.add(new THREE.TorusGeometry(0.2, 0.004, 3, 14).rotateX(PI / 2), 0, 0.012, 0, 0xb8d4e4); g.add(new THREE.CylinderGeometry(0.085, 0.085, 0.13, 9, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), 0, 0, 0.21, 0xe8f0f6); g.add(new THREE.CircleGeometry(0.062, 9, 0, PI), 0, 0, 0.277, WARM, true); g.add(new THREE.RingGeometry(0.062, 0.074, 9, 1, 0, PI), 0, 0, 0.278, N, 'neon'); }
  for (const [x, z, h] of [[-1.38, -0.62, 0.46], [-0.64, -1.38, 0.5], [-1.38, -1.38, 0.36]]) { f.wall(0.014, 0.018, 0.08, 5, x, 0, z, TRUNK); for (let k = 0; k < 3; k++) f.wall(0, 0.1 - k * 0.024, h * 0.42, 6, x, 0.06 + k * h * 0.24, z, k % 2 ? SNOW : 0x5a9a8a); } for (const [x, z, r] of [[-0.62, -0.94, 0.08], [-0.94, -0.62, 0.06], [-0.1, -1.36, 0.07]]) f.add(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.7, 1), x, 0.02, z, 0xc8e4f2);
  // le marais : sa pluie, ses lotus de lumière, le tas de chapeaux
  cloud(f, -1.14, 0.74, 0.66, 1.15, 5, 0xb8c4d0); f.wall(0.05, 0.07, 0.025, 8, -1.14, 0.86, 0.66, 0xc8d2dc); for (let k = 0; k < 11; k++) { const x = -1.14 + (H(k, 13) - 0.5) * 0.36, z = 0.66 + (H(k, 17) - 0.5) * 0.3, h = 0.1 + H(k, 19) * 0.45; f.tube([x, h, z], [x - 0.01, h + 0.08, z], 0.0035, 0x9adcf4, 'neon', 3); }
  pour(f, discWater(0.24, 11), -1.12, 0.005, 0.66, SWAMP); for (const [x, z, r] of [[-1.2, 0.6, 0.06], [-1.04, 0.76, 0.05], [-1.02, 0.56, 0.04]]) { f.add(new THREE.CircleGeometry(r, 8, 0.4, 5.6).rotateX(-PI / 2), x, 0.012, z, 0x7ab04a); if (r > 0.045) { f.wall(0.036, 0.01, 0.026, 7, x, 0.013, z, M, 'neon'); f.wall(0.02, 0.008, 0.036, 6, x, 0.013, z, 0xfff0f8, 'neon'); } } reeds(f, -1.38, 0.84, 6); reeds(f, -1.36, 0.22, 6); reeds(f, -0.86, 1.14, 5); hats(f, -1.26, 1.26);
  // la savane : les arbres à lumière, le point d'eau, la termitière
  lightTree(f, 1.3, -0.72, 0.46, gc, N); lightTree(f, 0.62, -1.3, 0.4, dk(gc, 1.1), M); lightTree(f, 1.28, -1.3, 0.72, gc, N); disc(f, 0.98, 0.001, -0.84, 0.16, 10, dk(SAND, 0.8)); pour(f, discWater(0.13, 10), 0.98, 0.006, -0.84); f.wall(0.01, 0.045, 0.13, 6, 1.18, 0, -0.76, 0xb87a4a); tufts(f, [[0.84, -1.02], [1.42, -1.02], [1.12, -0.62]], 0xc8a848);
  for (let k = 0; k < 9; k++) { const a = 0.55 + (k / 9) * PI * 2; pebble(f, Math.sin(a) * 1.0, 0.01, Math.cos(a) * 1.0, 0.03 + H(k, 5) * 0.022, k % 2 ? ROCK : 0xc0b8a8); }
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), gc = [0x6ab86a, 0x8ac05a, 0x5ab090][v], w = f.sub(0, 0, PI / 4); lands5(f, 8);
  q.add(new THREE.TubeGeometry(path(w), 14, TUBE * 0.9, 4), 0, 0, 0, 0x6ab0d0, 0, 'neon'); for (const s of [-1, 1]) w.tube([s * 0.4, 0, -0.24], [0, WHEEL.y, -0.19], 0.02, 0xf2f4f6, false, 3);
  { const g = w.sub(-0.46, 0.4, PI / 2 - 0.45, 1.16); g.ball(0.15, 0, 0.18, 0, [0xe89a4a, 0xd8a868, 0xc88a5a][v]); g.ball(0.12, 0, 0.35, 0.02, [0xe89a4a, 0xd8a868, 0xc88a5a][v]); g.ball(0.11, 0, 0.17, 0.06, 0xfdf6ea); } { const g = w.sub(0.62, -0.3); g.wall(0.075, 0.075, 0.34, 6, 0, 0.42, 0, [0xff9a3a, 0x7ae0a0, 0xff7ab0][v], 'neon'); g.box(0.02, 0.76, 0.02, 0.07, 0, -0.1, 0x8a96a2); } w.cup(0.12, 0.1, 0.07, 6, 0.16, 0.02, 0.58, 0xf2b83a);
  f.box(0.26, 0.2, 0.03, -0.34, 0.3, 1.35, 0x2a3044); f.ball(0.08, 1.32, 0.62, 0.62, 0xffb830, 'neon'); f.add(new THREE.SphereGeometry(0.2, 6, 2, 0, PI * 2, 0, PI / 2), -1.04, 0, -1.04, SNOW); f.ball(0.24, -1.12, 1.0, -1.12, 0xfafcff, false, 1.2, 0.6, 1); f.ball(0.2, -1.14, 0.75, 0.66, 0xb8c4d0, false, 1.2, 0.6, 1);
  for (const [x, z, h] of [[1.3, -0.72, 0.46], [0.62, -1.3, 0.4], [1.28, -1.3, 0.72]]) { f.wall(0.014, 0.02, h, 3, x, 0, z, 0xf2ece0); f.wall(0, 0.16, 0.08, 6, x, h, z, gc); } for (const [x, z, h] of [[-1.38, -0.62, 0.46], [-0.64, -1.38, 0.5]]) f.wall(0, 0.1, h, 4, x, 0.04, z, 0x5a9a8a); f.wall(0, 0.15, 0.1, 5, 1.3, 0.44, 1.24, gc); pour(f, discWater(0.24, 6), -1.12, 0.005, 0.66, SWAMP); pour(f, discWater(0.17, 6), 0.86, 0.004, 0.94, 0x46b4c8); f.box(0.14, 0.05, 0.1, -1.26, 0, 1.26, 0x5a4a5a);
}

export function zooModel(p: Parts, age: number, K: ModelKit, v: number) { const w = v % 3, q = K.far?.(); if (age >= 5) { age5(p, K, w); if (q) far5(q, w); return; } age4(p, K, w); if (q) far4(q, w); }
