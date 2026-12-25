import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, PI } from './frame';
import { Lean, C, IRON, H, dk, slab, lantern, blob, horse, barrel } from './maquette';
import { bicycle, cobbles, hound, lampPost, mark, specks, tree } from './police';
import { flames, pebble, sash } from './fire';
import { dirt, mansard, still, tuft } from './health';
import { folk, type FolkO } from './barber';
import { rectWater } from './buildingWater';
import { TEAM_FLAG } from './teamPaint';
import { POMPEI, CLAY, LAMP, TILES, pantiles, slope, amphora, cypress, lampion, roman, draped } from './antique';

/**
 * L'atelier façon maquette (chantier des bâtiments détaillés, lot 14c, 25 déc. 2026), kind `workshop`, âges 1 à 3, 2 × 2, de
 * -1 à 1, façade vers +z. Le tailleur de silex est dans `toolmaker.ts`, les bureaux et la tour dans `office.ts`.
 * - Antiquité, l'atelier de poterie : la commande du siècle. Une amphore plus haute que la maison, dont le peintre finit la
 *   frise à figures noires du haut de son échafaud ; un potier est resté coincé dedans et dépasse du col. Autour, ce que
 *   l'ancien modèle avait déjà : la maison de terre et son auvent aux étagères, le four en ruche, la fosse d'argile, le tour.
 * - Moyen Âge, la forge : une épée plantée dans l'enclume, « un sou l'essai ». Un chevalier s'arc-boute, un autre a renoncé, la
 *   file attend, et le petit écuyer passe en dernier. Derrière, le grand toit d'ardoises, le foyer et le forgeron qui bat.
 * - Industriel, l'usine : la sortie des ouvriers, filmée par une caméra à manivelle. Un moustachu s'arrête et salue l'objectif.
 *   Derrière la grille, les sheds vitrés, la grande cheminée, les bureaux et leur horloge, le château d'eau, le wagon.
 */
const WATER = 0x4fa2c2;
/** Nappe d'eau calme (bac, auge, baquet) */
const pool = (f: Lean, x: number, y: number, z: number, w: number, d: number, c = WATER) => f.p.water(rectWater(w, d, 0.03), f.X(x, z), f.base + y, f.Z(x, z), c, f.ry);

// ---------- Antiquité : l'atelier de poterie ----------

const INK = 0x2e2620, BUFF = 0xd9803f;
/** Le profil de l'amphore géante : rayon et hauteur de chaque anneau, et la couleur de la bande qui monte jusqu'au suivant */
const GIANT: [number, number, number][] = [
  [0.085, 0.045, INK], [0.055, 0.075, INK], [0.1, 0.13, BUFF], [0.152, 0.2, INK], [0.172, 0.235, BUFF], [0.196, 0.3, BUFF], [0.206, 0.37, BUFF], [0.203, 0.425, INK], [0.194, 0.462, BUFF],
  [0.158, 0.53, BUFF], [0.095, 0.585, INK], [0.076, 0.61, BUFF], [0.072, 0.67, INK], [0.078, 0.7, INK], [0.108, 0.725, INK], [0.108, 0.745, INK],
];
/** Le rayon de l'amphore à la hauteur `y` */
function girth(y: number) { for (let i = 1; i < GIANT.length; i++) if (GIANT[i][1] >= y) { const [a, b] = [GIANT[i - 1], GIANT[i]], t = (y - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * t; } return 0.1; }
/** Figure noire de la frise, vue de profil, posée à la hauteur `y` sur la panse, à l'angle `a` : 0 le coureur, 1 le guerrier, 2 le cheval */
function figure(f: Lean, a: number, y: number, kind: number, c = INK) {
  const r = girth(y + 0.05) + 0.004, g = new Lean(f.p, f.X(Math.sin(a) * r, Math.cos(a) * r), f.Z(Math.sin(a) * r, Math.cos(a) * r), f.ry + a, 1.12, f.base + y), q = (w: number, h: number, x: number, u: number, rz = 0) => g.plate(w, h, 0.004, x, u, 0, c, false, rz);
  if (kind === 2) { q(0.07, 0.026, 0, 0.042); q(0.016, 0.042, 0.036, 0.056, -0.5); q(0.032, 0.014, 0.056, 0.088, -0.3); q(0.008, 0.046, -0.028, 0, 0.12); q(0.008, 0.046, -0.014, 0, -0.12); q(0.008, 0.04, 0.026, 0.004, -0.5); q(0.008, 0.044, 0.02, 0, 0.1); q(0.008, 0.05, -0.036, 0.02, -0.4); return; }
  q(0.022, 0.038, 0, 0.044, -0.1); q(0.018, 0.018, 0.006, 0.084); q(0.01, 0.05, -0.012, 0, kind ? 0.1 : 0.55); q(0.01, 0.05, 0.012, 0, -0.35);
  if (kind) { g.add(new THREE.CircleGeometry(0.021, 8), 0.014, 0.058, 0.0045, 0xf0e2c4); g.add(new THREE.CircleGeometry(0.009, 6), 0.014, 0.058, 0.0055, POMPEI); q(0.004, 0.104, 0.034, 0, -0.06); q(0.03, 0.008, 0, 0.1, 0.3); }
  else { q(0.034, 0.008, 0.02, 0.072, 0.3); q(0.034, 0.008, -0.02, 0.05, 0.4); }
}
/** Cercle en relief sur une paroi ronde : la tranche et le dessus, de `r` vers le dedans sur `w` */
function hoop(f: Lean, r: number, w: number, h: number, seg: number, y: number, c: number) { f.wall(r, r, h, seg, 0, y, 0, c); f.add(new THREE.RingGeometry(r - w, r, seg).rotateX(-PI / 2), 0, y + h, 0, dk(c, 1.1), false, 0, 0, PI / 2); }
/** L'amphore géante sur son plateau de bois */
function giant(f: Lean, seg: number) {
  f.cup(0.15, 0.155, 0.03, 12, 0, 0, 0, C.wood); f.wall(0.157, 0.16, 0.01, 12, 0, 0.01, 0, C.darkwood);
  for (let i = 0; i + 1 < GIANT.length; i++) { const [r0, y0, c] = GIANT[i], [r1, y1] = GIANT[i + 1]; f.wall(r1, r0, y1 - y0, seg, 0, y0, 0, c); }
  f.wall(0.085, 0.085, 0.016, seg, 0, 0.03, 0, INK);
  f.add(new THREE.RingGeometry(0.074, 0.108, seg).rotateX(-PI / 2), 0, 0.745, 0, INK); f.add(new THREE.CircleGeometry(0.076, seg).rotateX(-PI / 2), 0, 0.735, 0, 0x4a2e20);
}

function pottery(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), Q = still(K), MUD = [0xe3bd8a, 0xdcb090, 0xe8c79a][v], ROOF = TILES[v], TUNIC = [0x4a7a9a, 0x8a9a4a, 0xa85a3a][v], RAW = 0xdcb48c;
  for (const [x, z, r] of [[-0.62, 0.36, 0.2], [-0.3, 0.02, 0.17], [0.08, 0.36, 0.24], [0.3, 0.02, 0.17], [0.62, -0.1, 0.2], [0.58, 0.6, 0.16], [-0.15, 0.62, 0.14], [0.05, 0.86, 0.12], [-0.7, 0.7, 0.13]]) dirt(f, x, z, r, 0xcfa87c);
  for (const [x, z, r] of [[-0.62, 0.4, 0.14], [-0.28, 0.06, 0.1], [0.12, 0.24, 0.1]]) dirt(f.on(p, [0, -0.002, 0]), x, z, r, 0xb8805a);
  // la maison : soubassement de moellons, murs de terre crue, briques qui se devinent, toit de tuiles
  const bx = -0.38, bz = -0.66, W = 1.04, D = 0.46, h = 0.36, zf = bz + D / 2;
  f.box(W + 0.02, 0.06, D + 0.02, bx, 0, bz, 0xb8ac98); f.shell('bt', W, h - 0.06, D, bx, 0.06, bz, MUD);
  specks(f, bx - W / 2 + 0.02, bx + W / 2 - 0.02, 0.09, 0.3, zf + 0.001, 12, dk(MUD, 0.94), 21, 0.075, 0.026); specks(f.sub(bx + W / 2, bz, PI / 2), -D / 2, D / 2, 0.09, 0.3, 0.001, 8, dk(MUD, 0.94), 23, 0.075, 0.026); specks(f.sub(bx, bz - D / 2, PI), -W / 2, W / 2, 0.09, 0.3, 0.001, 10, dk(MUD, 0.94), 27, 0.075, 0.026);
  pantiles(f, bx, h, bz, W, D, 0.19, ROOF, MUD, { ov: 0.05, side: 0.05, n: 17 });
  f.plate(0.12, 0.22, 0.006, bx + 0.36, 0.0, zf, 0x5a4030); f.plate(0.1, 0.2, 0.008, bx + 0.36, 0.0, zf + 0.001, LAMP, true); f.box(0.16, 0.022, 0.03, bx + 0.36, 0.22, zf, C.darkwood);
  { const g = f.sub(bx + W / 2, bz, PI / 2); g.plate(0.09, 0.08, 0.006, 0.02, 0.2, 0.001, LAMP, true); for (const u of [-0.02, 0.02]) g.plate(0.006, 0.08, 0.009, 0.02 + u, 0.2, 0.002, C.darkwood); g.plate(0.12, 0.014, 0.018, 0.02, 0.28, 0.004, C.darkwood); }
  { const g = f.sub(bx, bz - D / 2, PI); for (const u of [-0.3, 0.05, 0.36]) { g.plate(0.08, 0.07, 0.006, u, 0.21, 0.001, LAMP, true); g.plate(0.006, 0.07, 0.009, u, 0.21, 0.002, C.darkwood); g.plate(0.11, 0.014, 0.018, u, 0.28, 0.004, C.darkwood); } for (let k = 0; k < 7; k++) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 5).rotateZ(PI / 2), -0.28 + (k % 2) * 0.01, 0.018 + Math.floor(k / 3) * 0.032, 0.05 + (k % 3) * 0.036 + Math.floor(k / 3) * 0.016, dk(C.wood, 0.85 + H(k, 3) * 0.2)); amphora(g, 0.2, 0, 0.06, 0.13, CLAY, 0.4); amphora(g, 0.28, 0, 0.07, 0.11, dk(CLAY, 0.9), 1.2); }
  // l'auvent de tuiles sur ses poteaux, les étagères pleines de pots crus et de vases peints
  slope(f, bx - 0.1, 0.298, zf - 0.01, W - 0.18, 0.27, 0.07, dk(ROOF, 1.05), 14); for (const x of [-0.93, -0.5, -0.09]) { f.box(0.026, 0.226, 0.026, x, 0, zf + 0.23, C.darkwood); f.box(0.05, 0.02, 0.03, x, 0.2, zf + 0.23, C.darkwood); } f.box(0.88, 0.02, 0.026, -0.5, 0.216, zf + 0.23, C.darkwood);
  for (const y of [0.07, 0.165]) { f.box(0.6, 0.01, 0.06, -0.6, y, zf + 0.034, C.wood); for (let k = 0; k < 8; k++) { const x = -0.865 + k * 0.075, n = (k * 5 + Math.round(y * 90)) % 4, c = [CLAY, RAW, INK, BUFF][n]; if (k % 3 === 2) { f.wall(0.024, 0.014, 0.03, 6, x, y + 0.01, zf + 0.034, c); } else { f.wall(0.022, 0.014, 0.026, 6, x, y + 0.01, zf + 0.034, c); f.wall(0.01, 0.022, 0.018, 6, x, y + 0.036, zf + 0.034, dk(c, 1.12)); f.wall(0.014, 0.01, 0.01, 6, x, y + 0.054, zf + 0.034, c); } } }
  for (const x of [-0.89, -0.31]) f.box(0.014, 0.19, 0.05, x, 0, zf + 0.034, C.darkwood); lantern(p, f.X(-0.3, 0), 0.012 + 0.21, f.Z(0, zf + 0.2)); lantern(p, f.X(-0.72, 0), 0.012 + 0.21, f.Z(0, zf + 0.2));
  // le potier à son tour, sous le bord de l'auvent : le pot monte entre ses mains
  { const x = -0.3, z = 0.02; f.cup(0.03, 0.036, 0.05, 7, x, 0, z, C.darkwood); const q = K.turn(f.w(x, 0.05, z), [0, 1, 0], 0.7), g = f.on(q, f.w(x, 0.05, z)); g.cyl(0.062, 0.062, 0.012, 9, x, 0.05, z, C.wood); g.wall(0.034, 0.02, 0.04, 7, x, 0.062, z, RAW); g.wall(0.022, 0.034, 0.03, 7, x, 0.102, z, dk(RAW, 1.05)); g.box(0.012, 0.012, 0.02, x + 0.045, 0.062, z, CLAY);
    f.box(0.07, 0.05, 0.05, x - 0.105, 0, z, C.wood); roman(Q, f, x - 0.1, z, PI / 2, TUNIC, { sit: true, y: 0.052, L: [-0.036, 0.1, 0.075], R: [0.036, 0.1, 0.075], hair: 0x4a3426 }); f.cup(0.036, 0.03, 0.036, 8, x + 0.02, 0, z + 0.115, 0x9a6a44); f.add(new THREE.CircleGeometry(0.031, 8).rotateX(-PI / 2), x + 0.02, 0.034, z + 0.115, 0xb0886a); }
  // le four en ruche : brique, gueule rouge, regard, cheminée ; le chauffeur et sa bûche, le bois
  { const g = f.sub(0.62, -0.56), BR = [0xb8644a, 0xae5a44, 0xc07050][v], prof: [number, number][] = [[0.3, 0], [0.295, 0.15], [0.265, 0.28], [0.19, 0.4], [0.085, 0.47]];
    for (let i = 0; i < 4; i++) g.wall(prof[i + 1][0], prof[i][0], prof[i + 1][1] - prof[i][1], 12, 0, prof[i][1], 0, dk(BR, 1 + (i % 2) * 0.05)); for (const [y, r] of [[0.13, 0.309], [0.262, 0.284]]) hoop(g, r, 0.05, 0.024, 12, y, dk(BR, 0.8));
    g.wall(0.065, 0.085, 0.13, 8, 0, 0.465, 0, dk(BR, 0.85)); hoop(g, 0.08, 0.03, 0.022, 8, 0.585, dk(BR, 0.7)); g.add(new THREE.CircleGeometry(0.066, 8).rotateX(-PI / 2), 0, 0.6, 0, 0xff9a4a, true); K.smoke(...g.w(0, 0.64, 0), 1);
    for (const [a, y] of [[0.62, 0.2], [-0.55, 0.21], [2.2, 0.2], [-1.9, 0.2]]) { const q = g.sub(Math.sin(a) * 0.284, Math.cos(a) * 0.284, a); q.plate(0.04, 0.036, 0.006, 0, y, 0, 0xff8a3a, true); }
    const m = g.sub(0, 0.31); m.box(0.24, 0.17, 0.12, 0, 0, 0, dk(BR, 0.94)); m.add(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8, 1, false, -PI / 2, PI).rotateX(PI / 2), 0, 0.17, 0, dk(BR, 0.9)); m.plate(0.13, 0.1, 0.006, 0, 0, 0.061, 0x3a1a10); m.plate(0.105, 0.085, 0.008, 0, 0, 0.062, 0xff7a2a, true); m.add(new THREE.CircleGeometry(0.052, 7, 0, PI), 0, 0.085, 0.0665, 0xff7a2a, true); for (const [x, s] of [[-0.02, 0.05], [0.025, 0.07]]) m.wall(0, 0.018, s, 4, x, 0.004, 0.072, 0xffd070, true);
    roman(K, f, 0.62, -0.01, PI, 0x8a5a3a, { bald: true, skirt: undefined, R: [0.03, 0.115, 0.05], L: [-0.03, 0.1, 0.06], work: { s: 1, amp: 0.3, freq: 0.7, tool: (q, m2) => q.add(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 5).rotateX(PI / 2), m2[0] - 0.02, m2[1], m2[2] + 0.03, 0x8a6a48) } });
    for (let k = 0; k < 9; k++) f.add(new THREE.CylinderGeometry(0.019, 0.019, 0.2, 5).rotateX(PI / 2), 0.83 + (k % 4) * 0.037 + (k > 3 ? 0.018 : 0) + (k > 6 ? 0.018 : 0), 0.018 + (k > 3 ? 0.033 : 0) + (k > 6 ? 0.033 : 0), 0.0 - H(k, 5) * 0.02, dk(C.wood, 0.8 + H(k, 4) * 0.25)); }
  // la commande du siècle, sur son plateau : frise de cavaliers, de guerriers et de coureurs, dents de loup, méandres, anses
  { const g = f.sub(0.16, 0.24); giant(g, 14);
    for (let k = 0; k < 8; k++) figure(g, 0.62 + (k * PI) / 4, 0.306, [2, 1, 2, 0][k % 4], k === 7 ? 0x9a5c34 : INK); // (la dernière n'est encore qu'une esquisse)
    for (let k = 0; k < 14; k++) { const a = ((k + 0.5) * PI * 2) / 14, q = g.sub(Math.sin(a) * 0.127, Math.cos(a) * 0.127, a); q.add(new THREE.CircleGeometry(0.03, 3).rotateZ(PI / 2).scale(0.55, 1.1, 1), 0, 0.162, 0.006, INK, false, 0, 0.64); }
    for (let k = 0; k < 14; k++) { const a = ((k + 0.5) * PI * 2) / 14; for (const [y, w, u] of [[0.25, 0.034, 0.014], [0.478, 0.032, 0.012]]) { const r = girth(y + 0.006) * 0.975 + 0.003, q = g.sub(Math.sin(a) * r, Math.cos(a) * r, a); q.plate(w, u, 0.004, (k % 2) * 0.004, y, 0, k % 2 ? POMPEI : INK); } }
    for (let k = 0; k < 7; k++) { const a = ((k + 0.5) * PI * 2) / 7, q = g.sub(Math.sin(a) * 0.128, Math.cos(a) * 0.128, a); q.add(new THREE.CircleGeometry(0.03, 4).scale(0.5, 1.15, 1), 0, 0.558, 0.004, INK, false, 0, -0.85); }
    for (const s of [-1, 1]) { const q = g.sub(0, 0, -0.55); q.tube([s * 0.075, 0.665, 0], [s * 0.15, 0.655, 0], 0.013, INK); q.tube([s * 0.15, 0.66, 0], [s * 0.168, 0.6, 0], 0.013, INK); q.tube([s * 0.168, 0.605, 0], [s * 0.158, 0.52, 0], 0.013, INK); }
    // le potier coincé : la tête, les épaules et deux bras qui appellent
    folk(K, g, 0, 0, 0.5, TUNIC, { y: 0.66, legs: 0xc89870, skirt: 0x4a2e20, L: [-0.07, 0.855, 0.02], R: [0.07, 0.85, 0.03], hair: 0x2a2a2e, work: { s: 1, amp: 0.5, freq: 1.3, axis: [0, 0, 1] } }); }
  // l'échafaud : deux tréteaux, un plancher, l'échelle ; le peintre et son pinceau, ses godets ; en bas la patronne qui s'inquiète
  { const g = f.sub(-0.14, 0.44, PI + 0.6), y = 0.27; for (const s of [-1, 1]) for (const d of [-1, 1]) g.tube([s * 0.07 + s * 0.02, 0, d * 0.075], [s * 0.07, y, d * 0.05], 0.009, C.darkwood, false, 4); for (const s of [-1, 1]) g.box(0.018, 0.012, 0.15, s * 0.075, 0.12, 0, C.wood); g.box(0.22, 0.014, 0.17, 0, y, 0, C.wood); for (const u of [-0.045, 0.02]) g.box(0.005, 0.015, 0.17, u, y + 0.0005, 0, dk(C.wood, 0.75));
    for (const s of [-1, 1]) g.tube([0.2, 0, s * 0.032], [0.115, y + 0.06, s * 0.032], 0.007, C.wood, false, 4); for (let k = 1; k < 6; k++) g.box(0.007, 0.007, 0.064, 0.2 - k * 0.0155, k * 0.055, 0, C.wood);
    draped(K, g, -0.005, 0.0, -PI / 2, [0xe8d8b8, 0xd8c8b0, 0xe8dcc8][v], POMPEI, { y: y + 0.014, hair: 0xd8d4cc, beard: [0xd8d4cc, 0.03], skirt: 0xe8d8b8, R: [0.03, 0.4, 0.07], L: [-0.05, 0.36, 0.03], work: { s: 1, amp: 0.22, freq: 1.1, tool: (q, m) => { q.box(0.005, 0.005, 0.05, m[0], m[1] + 0.004, m[2] + 0.025, C.darkwood); q.box(0.009, 0.009, 0.014, m[0], m[1] + 0.002, m[2] + 0.055, INK); } } });
    for (const [x, z, c] of [[0.07, -0.055, POMPEI], [0.075, 0.05, INK]]) g.cup(0.016, 0.012, 0.02, 6, x, y + 0.014, z, c); lampion(g, 0.03, y + 0.014, 0.066); }
  draped(Q, f, 0.12, 0.76, PI - 0.05, [0xb8485a, 0x7a5a9a, 0x3a7a7a][v], 0xf0e0b8, { long: true, hair: 0x3a2a22, L: [-0.028, 0.215, 0.028], R: [0.028, 0.215, 0.028] });
  // la fosse d'argile : on la foule aux pieds, tenu à sa corde ; la motte, la bêche, les bacs où la barbotine décante
  f.cyl(0.15, 0.155, 0.022, 10, -0.64, 0, 0.42, 0x9a6a48); f.add(new THREE.CircleGeometry(0.132, 10).rotateX(-PI / 2), -0.64, 0.024, 0.42, 0xa85c3a); for (let k = 0; k < 5; k++) pebble(f, -0.7 + H(k, 61) * 0.14, 0.026, 0.36 + H(k, 62) * 0.13, 0.016, 0x8a4a30, 0.5);
  roman(K, f, -0.62, 0.43, 0.7, 0xb89a5a, { y: -0.01, step: 0.022, R: [0.04, 0.2, 0.03], L: [-0.05, 0.12, 0.05], hair: 0x8a5a30 }); f.tube([-0.8, 0, 0.3], [-0.8, 0.3, 0.3], 0.01, C.darkwood, false, 5); f.tube([-0.8, 0.29, 0.3], [-0.45, 0.27, 0.56], 0.004, 0xcdb98a, false, 4); f.tube([-0.45, 0, 0.56], [-0.45, 0.28, 0.56], 0.01, C.darkwood, false, 5);
  f.add(new THREE.DodecahedronGeometry(0.1, 0).scale(1.15, 0.72, 1), -0.86, 0.045, 0.56, 0xb06a48, false, 0, 0, 0.6); f.add(new THREE.DodecahedronGeometry(0.06, 0).scale(1, 0.7, 1), -0.76, 0.025, 0.64, 0xa05e40); f.tube([-0.85, 0.08, 0.52], [-0.8, 0.27, 0.47], 0.006, C.wood); f.box(0.04, 0.05, 0.007, -0.862, 0.06, 0.53, IRON, false, -0.25);
  for (const [x, z, c] of [[-0.64, 0.74, 0xb08868], [-0.44, 0.76, WATER]] as number[][]) { f.box(0.18, 0.045, 0.13, x, 0, z, 0xc8a078); f.box(0.15, 0.002, 0.1, x, 0.0452, z, 0x7a5a44); pool(f, x, 0.049, z, 0.15, 0.1, c); }
  // ce qui sèche au soleil : planches de pots crus ; le tas de tessons
  for (const [x, z, a] of [[-0.12, -0.18, 0.05], [0.28, -0.14, -0.1]]) { const g = f.sub(x, z, a); for (const u of [-0.12, 0.12]) g.box(0.05, 0.03, 0.05, u, 0, 0, 0xb8ac98); g.box(0.32, 0.012, 0.075, 0, 0.03, 0, C.wood); for (let k = 0; k < 6; k++) { const u = -0.13 + k * 0.052, c = dk(RAW, 0.94 + H(k, 71) * 0.12); if (k % 2) f.p.cyl(0.022, 0.012, 0.024, 6, g.X(u, 0), 0.054, g.Z(u, 0), c); else { g.wall(0.021, 0.012, 0.03, 6, u, 0.042, 0, c); g.wall(0.009, 0.021, 0.02, 6, u, 0.072, 0, c); } } }
  for (let k = 0; k < 9; k++) f.add(new THREE.TetrahedronGeometry(0.03, 0).scale(1.3, 0.45, 1), 0.93 - H(k, 81) * 0.13, 0.008 + (k % 3) * 0.014, 0.22 + H(k, 82) * 0.13, [CLAY, INK, BUFF][k % 3], false, 0.2, 0, k * 1.7);
  // l'étal au bord de la rue, sous son velum : les beaux vases, la marchande, le client et sa toute petite coupe
  { const g = f.sub(0.68, 0.68, -0.12), CL = [0x3a6a9a, POMPEI, 0x5a7a3a][v]; g.box(0.4, 0.016, 0.13, 0, 0.09, 0.04, C.wood); for (const s of [-1, 1]) g.box(0.02, 0.09, 0.11, s * 0.17, 0, 0.04, C.darkwood); g.plate(0.36, 0.05, 0.004, 0, 0.04, 0.106, CL);
    for (const s of [-1, 1]) { g.wall(0.008, 0.008, 0.33, 5, s * 0.2, 0, -0.11, C.darkwood); g.wall(0.008, 0.008, 0.27, 5, s * 0.2, 0, 0.12, C.darkwood); } for (let k = 0; k < 6; k++) g.add(new THREE.BoxGeometry(0.0735, 0.007, 0.285), -0.184 + k * 0.0735, 0.306, 0.005, k % 2 ? 0xf6ecd8 : CL, false, 0, 0.23); for (let k = 0; k < 6; k++) g.plate(0.0735, 0.028, 0.004, -0.184 + k * 0.0735, 0.246, 0.144, k % 2 ? 0xf6ecd8 : CL);
    for (const [u, h2, c] of [[-0.15, 0.1, INK], [-0.075, 0.075, BUFF], [0.0, 0.11, CLAY], [0.08, 0.07, INK], [0.15, 0.095, BUFF]] as number[][]) amphora(g, u, 0.106, 0.035, h2, c, u * 9); draped(Q, g, 0.02, -0.06, 0, 0xd8a03a, 0x8a3a5a, { long: true, R: [0.04, 0.16, 0.05] });
    roman(Q, g, -0.05, 0.24, PI, 0xf0e6d0, { R: [0.03, 0.17, 0.05], hair: 0x5a4030 }); g.cup(0.012, 0.007, 0.012, 6, -0.08, 0.175, 0.19, INK); lantern(p, g.X(0.12, 0.1), 0.012 + 0.24, g.Z(0.12, 0.1)); }
  // la lisière : jarres au bord du chemin, cyprès, touffes
  amphora(f, 0.94, 0, 0.5, 0.2, CLAY, 0.4); amphora(f, 0.9, 0, 0.86, 0.15, dk(CLAY, 0.92), 1.1); amphora(f, -0.16, 0, 0.9, 0.14, CLAY, 0.2); cypress(f, -0.92, -0.2, 0.34); cypress(f, 0.93, -0.9, 0.42);
  for (const [x, z, k] of [[-0.9, 0.9, 1], [-0.3, 0.92, 2], [0.34, 0.92, 3], [0.94, 0.7, 4], [-0.94, 0.12, 5], [0.24, -0.86, 6], [0.4, 0.62, 7]]) tuft(f, x, z, k);
  if (K.far) farPottery(K.far(), v, MUD, ROOF, RAW, TUNIC);
}
function farPottery(q: Parts, v: number, MUD: number, ROOF: number, RAW: number, TUNIC: number) {
  const f = new Lean(q); for (const [x, z, r] of [[-0.62, 0.4, 0.24], [-0.2, 0.1, 0.2], [0.14, 0.4, 0.24], [0.6, 0, 0.2]]) dirt(f, x, z, r, 0xcfa87c);
  f.shell('bt', 1.04, 0.36, 0.46, -0.38, 0, -0.66, MUD); f.gable(1.14, 0.21, 0.56, -0.38, 0.35, -0.66, ROOF); f.add(new THREE.BoxGeometry(0.86, 0.016, 0.29), -0.48, 0.3, -0.31, dk(ROOF, 1.05), false, 0, 0.32); for (const x of [-0.93, -0.09]) f.box(0.03, 0.25, 0.03, x, 0, -0.2, C.darkwood); f.box(0.6, 0.1, 0.05, -0.6, 0.07, -0.39, CLAY);
  f.plate(0.1, 0.2, 0.008, -0.02, 0, -0.43, LAMP, true);
  const BR = [0xb8644a, 0xae5a44, 0xc07050][v]; f.wall(0.27, 0.3, 0.27, 8, 0.62, 0, -0.56, BR); f.wall(0.08, 0.27, 0.2, 8, 0.62, 0.27, -0.56, dk(BR, 1.05)); f.cup(0.07, 0.08, 0.13, 6, 0.62, 0.47, -0.56, dk(BR, 0.8)); f.box(0.24, 0.26, 0.12, 0.62, 0, -0.25, dk(BR, 0.92)); f.plate(0.1, 0.12, 0.008, 0.62, 0, -0.188, 0xff7a2a, true); f.box(0.16, 0.1, 0.2, 0.9, 0, 0, C.wood);
  const g = f.sub(0.16, 0.24); for (const [r1, r0, y0, h, c] of [[0.17, 0.07, 0.04, 0.2, BUFF], [0.206, 0.17, 0.23, 0.08, BUFF], [0.204, 0.206, 0.31, 0.11, INK], [0.095, 0.2, 0.42, 0.165, BUFF], [0.1, 0.075, 0.585, 0.16, INK]]) g.wall(r1, r0, h, 9, 0, y0, 0, c); for (let k = 0; k < 9; k++) { const a = (k * PI * 2) / 9, s = g.sub(Math.sin(a) * 0.2, Math.cos(a) * 0.2, a); s.plate(0.05, 0.07, 0.004, 0, 0.33, 0, BUFF); } g.add(new THREE.CircleGeometry(0.098, 9).rotateX(-PI / 2), 0, 0.735, 0, INK); blob(g, 0, 0, 0.7, TUNIC);
  f.box(0.2, 0.02, 0.2, -0.14, 0.27, 0.44, C.wood); f.box(0.14, 0.27, 0.14, -0.14, 0, 0.44, C.darkwood); blob(f, -0.14, 0.44, 0.29, 0xe8d8b8); blob(f, 0.12, 0.76, 0.03, 0xb8485a); blob(f, -0.4, 0.02, 0.03, TUNIC); blob(f, 0.62, -0.01, 0.03, 0x8a5a3a);
  f.cyl(0.15, 0.15, 0.022, 7, -0.64, 0, 0.42, 0xa85c3a); blob(f, -0.62, 0.43, 0.03, 0xb89a5a); f.ball(0.1, -0.86, 0.04, 0.56, 0xb06a48); f.box(0.36, 0.045, 0.13, -0.54, 0, 0.75, 0xc8a078); for (const [x, z] of [[-0.12, -0.18], [0.28, -0.14]]) f.box(0.32, 0.08, 0.06, x, 0, z, RAW);
  { const s = f.sub(0.68, 0.68, -0.12), CL = [0x3a6a9a, POMPEI, 0x5a7a3a][v]; s.box(0.4, 0.1, 0.13, 0, 0, 0.04, C.wood); s.box(0.34, 0.07, 0.05, 0, 0.1, 0.035, CLAY); for (let k = 0; k < 6; k++) s.add(new THREE.BoxGeometry(0.0735, 0.007, 0.285), -0.184 + k * 0.0735, 0.306, 0.005, k % 2 ? 0xf6ecd8 : CL, false, 0, 0.23); blob(s, -0.05, 0.24, 0.03, 0xf0e6d0); }
  for (const [x, z, h] of [[0.94, 0.5, 0.2], [0.9, 0.86, 0.15]]) f.wall(h * 0.12, h * 0.22, h, 5, x, 0, z, CLAY); for (const [x, z, h] of [[-0.92, -0.2, 0.38], [0.93, -0.9, 0.46]]) f.wall(0, 0.055, h, 5, x, 0, z, 0x5a8450);
}

// ---------- Moyen Âge : la forge et l'épée dans l'enclume ----------

const STONE = 0xb4aa98, EMBER = 0xff7a2a, STEEL = 0xc4ccd6, GOLD = 0xe8b84a, LEATHER = 0x6a4630;
/** Grand toit d'ardoises à deux pans, faîtage le long de x : pignons, rangs qui se recouvrent, ardoises d'un autre gris, rives, faîtière */
export function slates(f: Lean, x: number, y: number, z: number, w: number, d: number, h: number, c: number, wall: number, seed: number) {
  const hd = d / 2, ov = 0.08, a = Math.atan2(h, hd), L = Math.hypot(h, hd) + ov, W = w + 0.13, n = 9, rh = L / n;
  f.gable(w, h, d, x, y, z, wall);
  for (const s of [0, 1]) {
    const g = f.sub(x, z, s * PI), put = (q: THREE.BufferGeometry, u: number, v2: number, t: number, col: number) => g.add(q.translate(u, v2, t).rotateX(a), 0, y + h, 0, col);
    put(new THREE.BoxGeometry(W, 0.02, L), 0, 0.01, L / 2, dk(c, 0.78));
    for (let r = 0; r < n; r++) {
      put(slab(W, 0.012, rh * 0.99), 0, 0.026, (r + 0.5) * rh, dk(c, 0.95 + H(r, seed) * 0.08));
      for (let k = 0; k < 8 - (r % 2); k++) if (H(k + r * 8, seed + s) > 0.42) put(new THREE.PlaneGeometry((W / 8) * 0.94, rh * 0.86).rotateX(-PI / 2), -W / 2 + (k + 0.5 + (r % 2) * 0.5) * (W / 8), 0.0335, (r + 0.5) * rh, dk(c, 0.76 + H(k + r * 8, seed + 5) * 0.42));
    }
    for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.016, 0.044, L), e * (W / 2 - 0.004), -0.004, L / 2, C.darkwood);
  }
  g6(f, x, y + h + 0.03, z, W + 0.01, dk(c, 0.68));
}
/** Faîtière : un boudin à six pans le long de x */
function g6(f: Lean, x: number, y: number, z: number, w: number, c: number) { f.add(new THREE.CylinderGeometry(0.024, 0.024, w, 6).rotateZ(PI / 2), x, y, z, c); }
/** Enclume posée à la hauteur `y`, la bigorne vers +x */
function anvil(f: Lean, x: number, y: number, z: number, c = 0x5a5e68) {
  f.box(0.07, 0.016, 0.05, x, y, z, dk(c, 0.85)); f.shell('bt', 0.034, 0.026, 0.032, x, y + 0.016, z, dk(c, 0.9)); f.box(0.096, 0.026, 0.044, x - 0.008, y + 0.042, z, c); f.add(new THREE.ConeGeometry(0.019, 0.06, 5).rotateZ(-PI / 2), x + 0.069, y + 0.055, z, c);
}
/** L'épée plantée : lame, garde, poignée, pommeau ; un fil de lumière sur la lame la nuit */
function sword(f: Lean, x: number, y: number, z: number, h: number) {
  f.box(0.022, h, 0.007, x, y, z, STEEL); f.plate(0.007, h, 0.002, x, y, z + 0.0035, 0xe8f2ff, true); f.box(0.09, 0.013, 0.014, x, y + h, z, GOLD); f.wall(0.007, 0.007, 0.042, 5, x, y + h + 0.012, z, 0x8a2a2a); f.ball(0.012, x, y + h + 0.062, z, GOLD);
}
/** La place du foyer dans la parcelle : la lueur de nuit que pose `main.ts` tombe dessus */
export const HEARTH: [number, number] = [-0.58, -0.3];

function smithy(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), Q = still(K), SL = [0x7f8798, 0x8a8290, 0x76888c][v], WALL = [0xbeb4a2, 0xc4b498, 0xb4b0a8][v], CL = [0xb84a3a, 0x3a6a9a, 0x5a8a4a][v];
  const bx = 0.32, bz = -0.48, W = 1.06, D = 0.7, h = 0.4, zf = bz + D / 2;
  for (const [x, z, r] of [[-0.5, -0.1, 0.26], [-0.62, -0.42, 0.24], [-0.16, 0.1, 0.18], [0.2, 0.4, 0.24], [0.5, 0.2, 0.2], [-0.56, 0.5, 0.22], [0.1, 0.8, 0.17], [0.74, 0.3, 0.18]]) dirt(f, x, z, r, 0xbfa27c);
  cobbles(f, 0.0, 0.44, 0.24, 0.62, 5, 5, 0xc8bca6, 7, 0.2);
  // la maison : gros murs de pierre, chaînes d'angle, grand toit d'ardoises, porte et fenêtres
  f.shell('bt', W, h, D, bx, 0, bz, WALL); f.box(W + 0.03, 0.05, D + 0.03, bx, 0, bz, dk(WALL, 0.86));
  specks(f, bx - W / 2 + 0.02, bx + W / 2 - 0.02, 0.06, 0.34, zf + 0.001, 20, WALL, 41, 0.085, 0.036); { const g = f.sub(bx + W / 2, bz, PI / 2); specks(g, -D / 2, D / 2, 0.06, 0.36, 0.001, 14, WALL, 43, 0.085, 0.036); specks(g, -0.16, 0.16, 0.42, 0.62, 0.001, 5, WALL, 44, 0.08, 0.036); } specks(f.sub(bx, bz - D / 2, PI), -W / 2, W / 2, 0.06, 0.34, 0.001, 18, WALL, 47, 0.085, 0.036);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.box(k % 2 ? 0.06 : 0.09, 0.06, 0.03, bx + s * (W / 2 + 0.006 - (k % 2 ? 0.03 : 0.045)), 0.06 + k * 0.085, zf - 0.007, dk(WALL, 1.1));
  slates(f, bx, h, bz, W, D, 0.6, SL, WALL, 11 + v);
  { const x = 0.34; f.plate(0.2, 0.27, 0.014, x, 0, zf, dk(WALL, 0.78)); f.plate(0.15, 0.235, 0.018, x, 0, zf, LAMP, true); f.box(0.075, 0.23, 0.012, x - 0.105, 0, zf + 0.04, 0x7a5434, false, 0); for (const y of [0.05, 0.16]) f.box(0.077, 0.014, 0.016, x - 0.105, y, zf + 0.04, IRON); f.box(0.24, 0.03, 0.03, x, 0.255, zf + 0.004, C.darkwood); f.box(0.2, 0.02, 0.09, x, 0, zf + 0.045, STONE); }
  for (const x of [0.0, 0.68]) { f.plate(0.12, 0.12, 0.012, x, 0.15, zf, C.darkwood); f.plate(0.096, 0.098, 0.016, x, 0.161, zf, LAMP, true); f.plate(0.008, 0.098, 0.019, x, 0.161, zf, C.darkwood); f.plate(0.096, 0.008, 0.019, x, 0.206, zf, C.darkwood); for (const s of [-1, 1]) f.plate(0.05, 0.124, 0.014, x + s * 0.088, 0.148, zf, CL); }
  { const g = f.sub(bx + W / 2, bz, PI / 2); g.plate(0.11, 0.12, 0.012, 0, 0.44, 0, C.darkwood); g.plate(0.086, 0.098, 0.016, 0, 0.451, 0, LAMP, true); g.plate(0.008, 0.098, 0.019, 0, 0.451, 0, C.darkwood); g.box(0.02, 0.02, 0.14, 0, 0.72, 0.05, C.darkwood); g.tube([0, 0.72, 0.1], [0, 0.6, 0.1], 0.003, 0xcdb98a, false, 3); }
  { const g = f.sub(bx, bz - D / 2, PI); for (const u of [-0.28, 0.24]) { g.plate(0.11, 0.11, 0.012, u, 0.16, 0, C.darkwood); g.plate(0.086, 0.088, 0.016, u, 0.171, 0, LAMP, true); g.plate(0.008, 0.088, 0.019, u, 0.171, 0, C.darkwood); } for (let k = 0; k < 11; k++) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 5).rotateZ(PI / 2), 0.0 + H(k, 8) * 0.03, 0.02 + Math.floor(k / 3) * 0.036, 0.03 + (k % 3) * 0.044 + (Math.floor(k / 3) % 2) * 0.02, dk(C.wood, 0.8 + H(k, 4) * 0.25)); }
  // la façade d'un armurier : écus et lames accrochés, l'enseigne au fer à cheval
  for (const [x, c, c2] of [[0.505, CL, GOLD], [0.175, GOLD, CL]] as number[][]) { f.add(new THREE.CircleGeometry(0.036, 8), x, 0.2, zf + 0.012, c); f.add(new THREE.CircleGeometry(0.022, 8), x, 0.2, zf + 0.014, c2); f.add(new THREE.CircleGeometry(0.009, 6), x, 0.2, zf + 0.016, IRON); }
  { const x = 0.86, y = 0.31; f.box(0.012, 0.012, 0.17, x - 0.01, y, zf + 0.085, IRON); f.add(new THREE.TorusGeometry(0.036, 0.009, 4, 8, PI * 1.45).rotateZ(-PI * 0.225 + PI), x - 0.01, y - 0.055, zf + 0.15, GOLD); f.wall(0.003, 0.003, 0.02, 3, x - 0.01, y - 0.02, zf + 0.15, IRON); }
  // le foyer sous l'appentis de planches : la hotte, la cheminée qui le traverse, les braises
  ((f: Lean) => { const x = -0.58, z = -0.58; f.box(0.38, 0.16, 0.3, x, 0, z, 0x8a8478); f.box(0.41, 0.022, 0.33, x, 0.16, z, 0x9a9486); specks(f, x - 0.18, x + 0.18, 0.02, 0.13, z + 0.151, 7, 0x8a8478, 51, 0.08, 0.034);
    f.box(0.28, 0.02, 0.22, x, 0.176, z + 0.02, 0x3a2a24); f.box(0.25, 0.022, 0.19, x, 0.178, z + 0.02, EMBER, true); flames(f, x, 0.196, z + 0.01, 0.95, 4, 2); for (let k = 0; k < 5; k++) pebble(f, x - 0.1 + H(k, 91) * 0.2, 0.204, z + 0.06 + H(k, 92) * 0.05, 0.018, k % 2 ? 0x3a3230 : 0x5a3a2a);
    f.plate(0.34, 0.24, 0.01, x, 0.18, z - 0.14, 0x4a3228); f.plate(0.22, 0.17, 0.012, x, 0.18, z - 0.138, 0xc8481e, true); for (const s of [-1, 1]) f.box(0.05, 0.25, 0.26, x + s * 0.17, 0.18, z - 0.01, 0x8a8478);
    f.add(new THREE.CylinderGeometry(0.115, 0.285, 0.18, 4, 1, true).rotateY(PI / 4), x, 0.51, z, 0x9a9486); f.box(0.42, 0.022, 0.42, x, 0.41, z, dk(STONE, 0.8));
    f.shell('b', 0.163, 0.62, 0.163, x, 0.58, z, STONE); for (const y of [0.74, 0.96]) f.box(0.176, 0.02, 0.176, x, y, z, dk(STONE, 0.84)); specks(f, x - 0.08, x + 0.08, 0.6, 1.16, z + 0.082, 7, STONE, 57, 0.06, 0.034); specks(f.sub(x + 0.081, z, PI / 2), -0.08, 0.08, 0.6, 1.16, 0.001, 7, STONE, 58, 0.06, 0.034); f.box(0.2, 0.034, 0.2, x, 1.2, z, dk(STONE, 0.74)); f.box(0.11, 0.012, 0.11, x, 1.23, z, 0x3a2420, true); K.smoke(...f.w(x, 1.26, z), 1);
    const rz = 0.13, ry0 = 0.53; for (let k = 0; k < 6; k++) { const zz = -0.83 + k * 0.1, cut = zz > z - 0.11 && zz < z + 0.11; if (cut) { f.add(new THREE.BoxGeometry(0.25, 0.016, 0.096), -0.36, ry0 + 0.028, zz, dk(C.wood, 0.94 + H(k, 9) * 0.14), false, rz); f.add(new THREE.BoxGeometry(0.31, 0.016, 0.096), -0.83, ry0 - 0.034, zz, dk(C.wood, 0.94 + H(k, 8) * 0.14), false, rz); } else f.add(new THREE.BoxGeometry(0.76, 0.016, 0.096), -0.605, ry0 - 0.003 + (k % 2) * 0.004, zz, dk(C.wood, 0.9 + H(k, 7) * 0.2), false, rz); }
    for (const zz of [-0.84, -0.31]) { f.add(new THREE.BoxGeometry(0.74, 0.034, 0.03), -0.6, ry0 - 0.028, zz, C.darkwood, false, rz); f.box(0.036, 0.45, 0.036, -0.93, 0, zz, C.darkwood); f.tube([-0.93, 0.33, zz], [-0.82, 0.465, zz], 0.012, C.darkwood, false, 4); } for (const [a, b] of [[-0.86, -0.4], [-0.42, -0.78], [-0.84, -0.76]]) pebble(f, a, ry0 + 0.03 + (a + 0.6) * 0.13, b, 0.03, STONE, 0.7);
    for (let k = 0; k < 6; k++) f.box(0.11, 0.3 + H(k, 3) * 0.03, 0.012, -0.9 + k * 0.118, 0, -0.85, dk(C.wood, 0.8 + H(k, 6) * 0.2)); lantern(p, f.X(-0.36, 0), 0.5, f.Z(0, -0.31)); })(f.sub(0, 0.16));
  // le grand soufflet et l'apprenti qui le tire
  ((f: Lean) => { const x = -0.85, z = -0.56; for (const s of [-1, 1]) f.box(0.018, 0.13, 0.018, x + s * 0.045, 0, z, C.darkwood); f.box(0.1, 0.014, 0.2, x, 0.13, z, C.wood); f.shell('tb', 0.084, 0.034, 0.17, x, 0.144, z, LEATHER); f.tube([x + 0.04, 0.15, z - 0.02], [-0.72, 0.19, z - 0.02], 0.012, IRON);
    const piv = f.w(x, 0.17, z - 0.1), draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); g.shell('tb', 0.09, 0.03, 0.18, x, 0.17, z, dk(LEATHER, 1.15)); g.box(0.1, 0.014, 0.21, x, 0.2, z, C.wood); g.box(0.012, 0.012, 0.08, x, 0.204, z + 0.14, C.darkwood); }; if (K.fan) K.fan(draw, piv, [Math.cos(f.ry), 0, -Math.sin(f.ry)], 0.13, 0.55, 0); else draw(p);
    folk(Q, f, x, -0.31, PI, 0x8a7a4a, { L: [-0.02, 0.17, 0.06], R: [0.02, 0.17, 0.06], legs: 0x5a4a3a, apron: LEATHER }); })(f.sub(0, 0.16));
  // le forgeron : l'enclume sur son billot, le fer rouge, le marteau qui bat, les étincelles ; le bac de trempe, le râtelier
  { const x = -0.44, z = 0.04; f.cup(0.05, 0.056, 0.06, 7, x, 0, z, 0x7a5a3c); anvil(f, x, 0.06, z, 0x5a5e68); f.box(0.1, 0.01, 0.014, x - 0.02, 0.128, z, EMBER, true); for (let k = 0; k < 6; k++) f.add(new THREE.TetrahedronGeometry(0.007, 0), x + Math.sin(k * 2.1) * (0.05 + H(k, 5) * 0.05), 0.15 + H(k, 6) * 0.07, z + Math.cos(k * 2.1) * 0.05, 0xffd070, true);
    folk(K, f, x + 0.02, z - 0.115, 0, 0xd8c8a8, { apron: LEATHER, bald: true, beard: [0x7a3a1e, 0.04, 0.036], legs: 0x4a3a30, L: [-0.05, 0.13, 0.095], R: [0.03, 0.2, 0.07], work: { s: 1, amp: 0.75, freq: 1.15, tool: (q, m) => { q.box(0.009, 0.009, 0.09, m[0], m[1] - 0.004, m[2] + 0.02, C.wood); q.box(0.03, 0.036, 0.026, m[0], m[1] - 0.018, m[2] + 0.07, 0x4a4e58); } } });
    f.box(0.24, 0.07, 0.11, -0.79, 0, 0.1, C.darkwood); f.box(0.2, 0.002, 0.074, -0.79, 0.0702, 0.1, 0x3a2e26); pool(f, -0.79, 0.075, 0.1, 0.2, 0.074); f.tube([-0.86, 0.05, 0.1], [-0.93, 0.19, 0.13], 0.007, IRON, false, 4);
    for (const s of [-1, 1]) f.box(0.016, 0.17, 0.016, -0.2 + s * 0.0, 0, -0.18 + s * 0.09, C.darkwood); f.box(0.016, 0.014, 0.2, -0.2, 0.15, -0.18, C.darkwood); for (let k = 0; k < 4; k++) { f.box(0.007, 0.13, 0.014, -0.188, 0.03, -0.245 + k * 0.042, k % 2 ? STEEL : 0x9aa2ac); f.box(0.009, 0.008, 0.032, -0.188, 0.15, -0.245 + k * 0.042, GOLD); } }
  // l'épée dans l'enclume : les marches de pierre, le chevalier qui s'arc-boute, celui qui vient d'échouer
  { const g = f.sub(0.2, 0.42, 0.12, 1.12); g.cup(0.17, 0.185, 0.035, 8, 0, 0, 0, STONE); g.cup(0.105, 0.115, 0.04, 8, 0, 0.035, 0, dk(STONE, 1.1)); anvil(g, 0.012, 0.075, 0, 0x4e525c); sword(g, 0, 0.143, 0, 0.12); for (const [x, z] of [[-0.12, 0.1], [0.12, 0.11]]) lampion(g, x, 0.035, z);
    const k = folk(K, g, -0.02, -0.095, 0.2, STEEL, { y: 0.075, legs: 0x9aa4b0, hat: 'helmet', hatColor: STEEL, L: [-0.012, 0.225, 0.095], R: [0.03, 0.218, 0.09], hair: 0x5a3a22, work: { s: 1, amp: 0.12, freq: 2.2, axis: [0, 0, 1] } }); k.shell('f', 0.06, 0.11, 0.008, 0, 0.09, -0.024, CL); k.wall(0.004, 0.012, 0.045, 5, 0, 0.285, -0.012, CL); }
  { const g = f.sub(-0.08, 0.6, 0.7); const k = folk(Q, g, 0, 0, 0, 0xa8b0bc, { sit: true, y: 0.012, legs: 0x8a94a0, L: [-0.05, 0.03, -0.05], R: [0.03, 0.125, 0.012], hair: 0xc89a4a }); k.plate(0.03, 0.05, 0.004, 0, 0.034, 0.02, GOLD); g.ball(0.026, 0.09, 0.018, 0.07, 0xa8b0bc, false, 1, 0.8, 1); }
  // la file des candidats : le gros baron, le moine, l'archer, et le petit écuyer que personne ne regarde
  { const z = 0.25; const b = folk(Q, f, 0.46, z + 0.02, -PI / 2, 0x8a3a6a, { legs: 0x4a3a5a, L: [-0.05, 0.12, 0.02], R: [0.05, 0.12, 0.02], beard: [0xa8582a, 0.045, 0.036] }); b.ball(0.036, 0, 0.1, 0.012, 0x8a3a6a, false, 1, 0.9, 1); b.wall(0.024, 0.02, 0.022, 6, 0, 0.18, 0, GOLD);
    folk(Q, f, 0.6, z, -PI / 2, 0x7a5a3e, { skirt: 0x7a5a3e, bald: true, L: [-0.012, 0.13, 0.035], R: [0.012, 0.13, 0.035] }).wall(0.022, 0.03, 0.02, 7, 0, 0.128, 0, 0x6a4c34);
    const a = folk(Q, f, 0.73, z + 0.01, -PI / 2, 0x5a7a4a, { legs: 0x4a4030, hat: 'cap', hatColor: 0x4a6a3a, R: [0.045, 0.1, 0.03] }); a.tube([0.05, 0.01, 0.05], [0.05, 0.2, 0.05], 0.004, C.wood, false, 4); a.box(0.026, 0.08, 0.02, -0.01, 0.075, -0.028, LEATHER);
    const g = f.sub(0.86, z + 0.02, -PI / 2, 0.68); folk(Q, g, 0, 0, 0, 0xe8d8b0, { legs: CL, hair: 0xe0b050, R: [0.045, 0.17, 0.03] }); g.box(0.008, 0.13, 0.008, 0.045, 0.16, 0.034, C.wood); g.box(0.034, 0.008, 0.008, 0.045, 0.19, 0.034, C.wood); }
  // « un sou l'essai » : la forgeronne, sa table, le coffret qui se remplit
  { const x = 0.5, z = 0.03; f.box(0.17, 0.012, 0.08, x, 0.085, z + 0.05, C.wood); for (const s of [-1, 1]) f.box(0.014, 0.085, 0.06, x + s * 0.068, 0, z + 0.05, C.darkwood); f.box(0.05, 0.026, 0.036, x + 0.04, 0.097, z + 0.05, 0x6a4a2e); f.box(0.042, 0.006, 0.028, x + 0.04, 0.122, z + 0.05, GOLD); lampion(f, x - 0.055, 0.097, z + 0.05); folk(Q, f, x, z - 0.025, 0, 0x4a7a8a, { skirt: 0x4a7a8a, apron: 0xeee4d0, long: true, hair: 0x9a4a22, L: [-0.02, 0.115, 0.06] }); }
  // le cheval à ferrer, son maréchal assis, le poteau, les fers neufs
  { const g = f.sub(-0.52, 0.5, 0.35, 1.55); horse(g, [0x8a5a38, 0xc8b8a0, 0x5a4a44][v], [0x2a2018, 0xf0e6d4, 0x1e1a18][v]); g.tube([0.14, 0.13, 0], [0.24, 0.1, 0.03], 0.0025, 0xcdb98a, false, 3); g.wall(0.009, 0.01, 0.12, 5, 0.24, 0, 0.03, C.darkwood); const k = f.sub(-0.63, 0.68, -0.2); k.box(0.05, 0.045, 0.05, 0, 0, 0, C.wood); folk(K, k, 0, 0, PI - 0.1, 0x9a8a6a, { sit: true, y: 0.045, apron: LEATHER, legs: 0x4a3a30, hat: 'cap', hatColor: 0x5a4a3a, L: [-0.02, 0.07, 0.07], R: [0.03, 0.11, 0.06], work: { s: 1, amp: 0.45, freq: 1.7, phase: 1, tool: (q, m) => { q.box(0.007, 0.007, 0.05, m[0], m[1] - 0.003, m[2] + 0.012, C.wood); q.box(0.02, 0.022, 0.016, m[0], m[1] - 0.01, m[2] + 0.04, 0x4a4e58); } } });
    f.box(0.1, 0.05, 0.07, -0.4, 0, 0.74, C.wood); for (const [a, b] of [[-0.42, 0.73], [-0.385, 0.75]]) f.add(new THREE.TorusGeometry(0.018, 0.005, 3, 7, PI * 1.4).rotateX(-PI / 2), a, 0.055, b, 0x8a92a0); }
  // la lisière : tas de charbon, roue à ferrer, tonneau, arbre, touffes
  for (const [x, z, r] of [[-0.62, -0.72, 0.1], [-0.76, -0.7, 0.07], [-0.5, -0.7, 0.06]]) f.add(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.7, 1), x - 0.0, r * 0.3, z - 0.1, 0x3a3638, false, 0, 0, z * 9);
  { const g = f.sub(bx + W / 2 + 0.03, bz + 0.12, PI / 2); g.add(new THREE.TorusGeometry(0.095, 0.012, 4, 10), 0, 0.1, 0.006, C.darkwood, false, 0, -0.12); for (let k = 0; k < 3; k++) g.box(0.012, 0.18, 0.01, Math.sin(k * 1.047) * -0.09, 0.1 - Math.cos(k * 1.047) * 0.09, 0.004, C.wood, false, -k * 1.047); barrel(g, -0.22, 0, 0.05, 0.05, 0.11); g.p.water(rectWater(0.055, 0.055, 0.02), g.X(-0.22, 0.05), 0.012 + 0.118, g.Z(-0.22, 0.05), WATER); }
  tree(f, -0.9, 0.32, 1.05, 0x7a9a4a); for (const [x, z, k] of [[-0.94, 0.8, 1], [-0.2, 0.92, 2], [0.5, 0.9, 3], [0.92, 0.78, 4], [0.66, 0.6, 5], [-0.94, 0.5, 6], [0.95, -0.2, 7]]) tuft(f, x, z, k);
  hound(f, 0.62, 0.7, 2.6, 0x9a7a54);
  // le banc de ceux qui ont renoncé : l'un se frotte la main, l'autre s'est endormi sous son heaume
  { const g = f.sub(0.12, 0.84, PI - 0.1); g.box(0.26, 0.012, 0.055, 0, 0.044, 0, C.wood); for (const u of [-0.1, 0.1]) g.box(0.014, 0.044, 0.05, u, 0, 0, C.darkwood); folk(Q, g, -0.065, 0, 0.1, 0x8a94a0, { sit: true, y: 0.056, legs: 0x7a8490, hair: 0x3a2a20, L: [-0.012, 0.115, 0.055], R: [0.012, 0.12, 0.055] }).box(0.026, 0.022, 0.026, 0, 0.108, 0.058, 0xf6f0e2); const k = folk(Q, g, 0.065, 0, -0.15, CL, { sit: true, y: 0.056, legs: 0x7a8490, hat: 'helmet', hatColor: STEEL }); k.wall(0.024, 0.024, 0.032, 6, 0, 0.138, 0.001, STEEL); k.wall(0.003, 0.01, 0.036, 4, 0, 0.19, -0.004, GOLD); f.add(new THREE.CircleGeometry(0.045, 8), 0.34, 0.05, 0.86, GOLD, false, 0, -0.35); f.add(new THREE.CircleGeometry(0.026, 8), 0.34, 0.051, 0.863, CL, false, 0, -0.35); f.tube([0.34, 0, 0.83], [0.34, 0.09, 0.835], 0.007, C.wood, false, 4); }
  if (K.far) farSmithy(K.far(), v, SL, WALL, CL);
}
function farSmithy(q: Parts, v: number, SL: number, WALL: number, CL: number) {
  const f = new Lean(q); for (const [x, z, r] of [[-0.5, -0.1, 0.26], [0.2, 0.42, 0.26], [-0.56, 0.52, 0.22], [0.62, 0.26, 0.24]]) dirt(f, x, z, r, 0xbfa27c);
  f.shell('bt', 1.06, 0.4, 0.7, 0.32, 0, -0.48, WALL); { const hd = 0.35, h = 0.6, a = Math.atan2(h, hd), L = Math.hypot(h, hd) + 0.08; f.gable(1.06, h, 0.7, 0.32, 0.4, -0.48, WALL); for (const s of [0, 1]) for (let r = 0; r < 3; r++) f.sub(0.32, -0.48, s * PI).add(slab(1.19, 0.03, L / 3).translate(0, 0.02, ((r + 0.5) * L) / 3).rotateX(a), 0, 1, 0, dk(SL, 0.95 + r * 0.05)); }
  f.plate(0.15, 0.235, 0.018, 0.34, 0, -0.13, LAMP, true); for (const x of [0.0, 0.68]) { f.plate(0.22, 0.12, 0.012, x, 0.15, -0.13, CL); f.plate(0.096, 0.098, 0.016, x, 0.161, -0.13, LAMP, true); }
  const l = f.sub(0, 0.16); l.box(0.38, 0.17, 0.3, -0.58, 0, -0.58, 0x8a8478); l.box(0.25, 0.02, 0.2, -0.58, 0.17, -0.56, EMBER, true); l.wall(0, 0.05, 0.18, 4, -0.58, 0.19, -0.56, 0xffa84a, true); l.box(0.36, 0.22, 0.04, -0.58, 0.18, -0.72, 0x4a3228); l.add(new THREE.CylinderGeometry(0.115, 0.285, 0.18, 4, 1, true).rotateY(PI / 4), -0.58, 0.51, -0.58, 0x9a9486); l.shell('b', 0.17, 0.65, 0.17, -0.58, 0.58, -0.58, STONE);
  l.add(new THREE.BoxGeometry(0.76, 0.02, 0.56), -0.605, 0.53, -0.58, C.wood, false, 0.13); for (const z of [-0.84, -0.31]) l.box(0.04, 0.45, 0.04, -0.93, 0, z, C.darkwood); l.box(0.7, 0.32, 0.014, -0.6, 0, -0.85, dk(C.wood, 0.85));
  f.box(0.1, 0.13, 0.08, -0.46, 0, -0.09, 0x4e525c); blob(f, -0.44, -0.205, 0.04, 0xd8c8a8); blob(f, -0.85, -0.31, 0.03, 0x8a7a4a); f.box(0.24, 0.07, 0.11, -0.79, 0, 0.1, C.darkwood); f.box(0.12, 0.17, 0.2, -0.85, 0, -0.56, LEATHER);
  f.cup(0.19, 0.2, 0.04, 6, 0.2, 0, 0.42, STONE); f.box(0.12, 0.12, 0.09, 0.2, 0.04, 0.42, 0x4e525c); f.box(0.024, 0.14, 0.01, 0.2, 0.16, 0.42, STEEL); f.plate(0.012, 0.14, 0.002, 0.2, 0.16, 0.426, 0xe8f2ff, true); f.box(0.1, 0.02, 0.016, 0.2, 0.29, 0.42, GOLD); blob(f, 0.17, 0.32, 0.11, STEEL); blob(f, -0.08, 0.6, 0.01, 0xa8b0bc);
  for (const [x, c] of [[0.46, 0x8a3a6a], [0.6, 0x7a5a3e], [0.73, 0x5a7a4a]]) blob(f, x, 0.26, 0.04, c); blob(f, 0.5, 0.0, 0.04, 0x4a7a8a); f.box(0.17, 0.09, 0.08, 0.5, 0, 0.08, C.wood);
  { const g = f.sub(-0.52, 0.5, 0.35), c = [0x8a5a38, 0xc8b8a0, 0x5a4a44][v]; g.box(0.23, 0.1, 0.08, -0.01, 0.11, 0, c); g.box(0.06, 0.13, 0.05, 0.12, 0.16, 0, c); g.box(0.1, 0.045, 0.045, 0.17, 0.24, 0, c); for (const d of [-0.09, 0.08]) g.box(0.03, 0.11, 0.06, d, 0, 0, dk(c, 0.8)); } blob(f, -0.63, 0.68, 0.01, 0x9a8a6a);
  f.wall(0.016, 0.02, 0.16, 4, -0.9, 0, 0.32, C.darkwood); f.ball(0.13, -0.89, 0.25, 0.32, 0x7a9a4a);
}

// ---------- Industriel : la sortie des usines ----------

const BRICK3 = [0xb4583c, 0xa85a48, 0xbc6a44], CREAM = 0xf0e2c4, ZINC = 0x7a828e, GLASS = 0xffdca0;
/** Roue dentée face à +z : la jante, les dents, les bras */
function cog(f: Lean, x: number, y: number, z: number, r: number, c: number) {
  f.add(new THREE.TorusGeometry(r, r * 0.17, 4, 12), x, y, z, c); for (let k = 0; k < 10; k++) { const a = (k * PI) / 5; f.add(new THREE.BoxGeometry(r * 0.26, r * 0.32, r * 0.3), x - Math.sin(a) * r * 1.2, y + Math.cos(a) * r * 1.2, z, c, false, a); }
  for (const a of [0, PI / 2]) f.add(new THREE.BoxGeometry(r * 0.16, r * 1.9, r * 0.16), x, y, z, c, false, a); f.add(new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 0.34, 7).rotateX(PI / 2), x, y, z, GOLD);
}
/** Ouvrière : jupe longue, tablier, chignon ou chapeau */
const workGirl = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, sk: number, o: FolkO = {}) => folk(K, f, x, z, ry, c, { skirt: sk, apron: 0xf0e8da, ...o });

function factory(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), Q = still(K), BR = BRICK3[v], hx = 0.2, hz = -0.5, W = 1.0, D = 0.62, h = 0.4, zf = hz + D / 2, tw = W / 4, th = 0.2, GX = 0.05;
  cobbles(f, -0.92, 0.7, -0.16, 0.2, 11, 4, 0xb8b0a4, 5, 0.12); cobbles(f, -0.32, 0.44, 0.28, 0.8, 6, 6, 0xc4b8a4, 9, 0.24); for (const [x, z, r] of [[-0.55, 0.5, 0.2], [0.6, 0.62, 0.18], [0.02, 0.9, 0.14]]) dirt(f, x, z, r, 0xc0a888);
  // la halle : brique, chaînages clairs, quatre sheds vitrés qui s'allument
  f.shell('bt', W, h, D, hx, 0, hz, BR); f.box(W + 0.03, 0.05, D + 0.03, hx, 0, hz, 0x9a9084); f.box(W + 0.03, 0.024, D + 0.03, hx, h - 0.03, hz, CREAM);
  specks(f, hx - W / 2, hx + W / 2, 0.06, 0.34, zf + 0.001, 22, BR, 61, 0.06, 0.022); specks(f.sub(hx + W / 2, hz, PI / 2), -D / 2, D / 2, 0.06, 0.34, 0.001, 12, BR, 63, 0.06, 0.022); specks(f.sub(hx, hz - D / 2, PI), -W / 2, W / 2, 0.06, 0.34, 0.001, 18, BR, 65, 0.06, 0.022);
  for (let i = 0; i < 4; i++) {
    const x0 = hx - W / 2 + i * tw, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(tw, 0); s.lineTo(tw, th); s.closePath();
    f.add(new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false }).translate(0, 0, -D / 2), x0, h, hz, BR); const a = Math.atan2(th, tw), L = Math.hypot(th, tw) + 0.035;
    f.add(new THREE.BoxGeometry(L, 0.016, D + 0.05), x0 + tw / 2 - 0.012, h + th / 2 + 0.004, hz, ZINC, false, a); for (const u of [-0.2, 0, 0.2]) f.add(slab(L, 0.008, 0.012, true), x0 + tw / 2 - 0.015, h + th / 2 + 0.015, hz + u, dk(ZINC, 1.16), false, a);
    const g = f.sub(x0 + tw, hz, PI / 2); g.plate(D - 0.05, th - 0.04, 0.008, 0, h + 0.012, 0, GLASS, true); for (let k = 0; k < 6; k++) g.plate(0.01, th - 0.03, 0.013, -0.27 + k * 0.108, h + 0.008, 0, 0x4a525c); g.plate(D - 0.05, 0.009, 0.013, 0, h + 0.09, 0, 0x4a525c);
    f.add(new THREE.CircleGeometry(0.034, 10), x0 + tw * 0.7, h + 0.055, zf + 0.004, CREAM); f.add(new THREE.CircleGeometry(0.025, 10), x0 + tw * 0.7, h + 0.055, zf + 0.006, GLASS, true);
    const b = f.sub(hx, hz - D / 2, PI); b.plate(0.13, 0.17, 0.01, hx - x0 - tw / 2, 0.12, 0, CREAM); b.plate(0.1, 0.145, 0.014, hx - x0 - tw / 2, 0.132, 0, GLASS, true); b.plate(0.008, 0.145, 0.017, hx - x0 - tw / 2, 0.132, 0, 0x4a525c); b.plate(0.1, 0.008, 0.017, hx - x0 - tw / 2, 0.2, 0, 0x4a525c);
    if (i !== 1) { const x = x0 + tw / 2; f.plate(0.13, 0.15, 0.01, x, 0.12, zf, CREAM); f.add(new THREE.CircleGeometry(0.065, 8, 0, PI), x, 0.27, zf + 0.01, CREAM); f.plate(0.1, 0.14, 0.014, x, 0.132, zf, GLASS, true); f.add(new THREE.CircleGeometry(0.05, 8, 0, PI), x, 0.272, zf + 0.014, GLASS, true); for (const u of [-0.018, 0.018]) f.plate(0.007, 0.17, 0.017, x + u, 0.132, zf, 0x4a525c); f.plate(0.1, 0.007, 0.017, x, 0.2, zf, 0x4a525c); }
  }
  for (let i = 0; i < 5; i++) f.plate(0.044, h - 0.03, 0.022, hx - W / 2 + i * tw + (i === 0 ? 0.022 : i === 4 ? -0.022 : 0), 0, zf, CREAM);
  { const x = hx - W / 2 + tw * 1.5; f.plate(0.19, 0.27, 0.012, x, 0, zf, 0x4a3a34); f.plate(0.165, 0.25, 0.016, x, 0, zf, GLASS, true); f.box(0.09, 0.25, 0.012, x - 0.045, 0, zf + 0.026, 0x3a5a5a); for (const y of [0.06, 0.18]) f.box(0.092, 0.012, 0.016, x - 0.045, y, zf + 0.026, dk(0x3a5a5a, 0.75)); f.box(0.26, 0.012, 0.014, x - 0.01, 0.268, zf + 0.026, IRON); f.add(new THREE.BoxGeometry(0.27, 0.01, 0.12), x, 0.315, zf + 0.055, ZINC, false, 0, 0.22); for (const s of [-1, 1]) f.tube([x + s * 0.12, 0.23, zf + 0.01], [x + s * 0.12, 0.3, zf + 0.1], 0.005, IRON, false, 4); }
  // le palan de façade et sa caisse qui se balance
  { const x = 0.45; f.box(0.02, 0.02, 0.2, x, h - 0.02, zf + 0.1, IRON); f.tube([x, 0.28, zf + 0.01], [x, h - 0.02, zf + 0.13], 0.006, IRON, false, 4); const piv = f.w(x, h - 0.02, zf + 0.17), g = f.on(K.sway(piv, [0, 0, 1], 0.09, 0.6), piv); g.wall(0.003, 0.003, 0.13, 3, x, h - 0.15, zf + 0.17, 0x3a3a3e); g.box(0.09, 0.075, 0.08, x, h - 0.225, zf + 0.17, 0xb88a54); for (const s of [-1, 1]) g.box(0.012, 0.078, 0.083, x + s * 0.03, h - 0.2265, zf + 0.17, 0x8a6238); }
  // les bureaux : crème, deux étages, toit d'ardoise, l'horloge qui marque six heures
  { const x = -0.64, z = -0.47, w = 0.5, d = 0.52, H2 = 0.56, z1 = z + d / 2, ST = [0xf0e0bc, 0xe8d0b0, 0xe4dcc4][v]; f.shell('bt', w, H2, d, x, 0, z, ST); f.box(w + 0.03, 0.06, d + 0.03, x, 0, z, 0x9a9084); f.box(w + 0.03, 0.018, d + 0.03, x, 0.3, z, CREAM); f.box(w + 0.06, 0.03, d + 0.06, x, H2 - 0.02, z, CREAM); mansard(f, w + 0.04, 0.17, d + 0.04, 0.09, x, H2 + 0.01, z, 0x5e6878);
    for (const y of [0.1, 0.36]) for (const u of [-0.16, 0, 0.16]) { if (!u && y < 0.2) continue; sash(f, x + u, y, z1, 0.075, 0.13, GLASS, 0x8a6a50); }
    f.plate(0.12, 0.2, 0.014, x, 0.03, z1, CREAM); f.plate(0.09, 0.175, 0.018, x, 0.03, z1, 0x3a5a4a); f.plate(0.05, 0.05, 0.021, x, 0.13, z1, GLASS, true); f.box(0.15, 0.03, 0.08, x, 0, z1 + 0.04, 0xb8b0a4);
    for (const [g, us] of [[f.sub(x - w / 2, z, -PI / 2), [-0.13, 0.13]], [f.sub(x, z - d / 2, PI), [-0.13, 0.13]]] as [Lean, number[]][]) for (const u of us) for (const y of [0.1, 0.36]) sash(g, u, y, 0, 0.075, 0.13, GLASS, 0x8a6a50);
    f.box(0.18, 0.15, 0.1, x, H2 + 0.01, z1 - 0.03, ST); f.sub(x, z1 - 0.03, 0).gable(0.12, 0.0, 0.1, 0, H2 + 0.16, 0, CREAM); f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.11, 10, 1, false, -PI / 2, PI).rotateX(PI / 2), x, H2 + 0.155, z1 - 0.03, CREAM); f.add(new THREE.CircleGeometry(0.068, 14), x, H2 + 0.12, z1 + 0.0215 + 0.006, 0x4a3a34); f.add(new THREE.CircleGeometry(0.058, 14), x, H2 + 0.12, z1 + 0.03, 0xfff4d8, true); f.box(0.007, 0.046, 0.004, x, H2 + 0.12, z1 + 0.032, 0x2a2a30); f.box(0.008, 0.032, 0.004, x, H2 + 0.088, z1 + 0.032, 0x2a2a30);
    for (const s of [-1, 1]) f.box(0.05, 0.14, 0.05, x + s * 0.15, H2 + 0.12, z - 0.12, BR); f.wall(0.005, 0.007, 0.22, 4, x, H2 + 0.24, z1 - 0.04, 0xe8e4dc); f.box(0.1, 0.055, 0.004, x + 0.052, H2 + 0.4, z1 - 0.04, TEAM_FLAG); }
  // la grande cheminée, son panache ; le château d'eau
  { const x = 0.85, z = -0.82; f.box(0.22, 0.2, 0.22, x, 0, z, BR); f.box(0.24, 0.026, 0.24, x, 0.2, z, CREAM); f.wall(0.054, 0.086, 1.36, 10, x, 0.226, z, dk(BR, 0.96)); for (const [y, r] of [[0.5, 0.083], [0.9, 0.0735], [1.24, 0.065]]) f.wall(r, r + 0.001, 0.035, 10, x, y, z, CREAM); f.cup(0.074, 0.058, 0.05, 10, x, 1.56, z, dk(BR, 0.8)); f.add(new THREE.CircleGeometry(0.05, 8).rotateX(-PI / 2), x, 1.612, z, 0x2a2422); K.smoke(...f.w(x, 1.66, z), 2);
    const tx = 0.85, tz = -0.42; for (const a of [-1, 1]) for (const b of [-1, 1]) f.tube([tx + a * 0.085, 0, tz + b * 0.085], [tx + a * 0.065, 0.44, tz + b * 0.065], 0.009, IRON, false, 4); for (const b of [-1, 1]) { f.tube([tx - 0.08, 0.08, tz + b * 0.08], [tx + 0.07, 0.38, tz + b * 0.068], 0.004, IRON, false, 3); f.tube([tx + 0.08, 0.08, tz + b * 0.08], [tx - 0.07, 0.38, tz + b * 0.068], 0.004, IRON, false, 3); } f.cyl(0.112, 0.112, 0.02, 10, tx, 0.44, tz, C.darkwood); f.wall(0.104, 0.104, 0.16, 10, tx, 0.46, tz, 0x8a6240); for (const y of [0.49, 0.575]) f.wall(0.107, 0.107, 0.012, 10, tx, y, tz, IRON); f.wall(0, 0.125, 0.09, 10, tx, 0.615, tz, ZINC); f.tube([tx, 0.45, tz], [tx, 0, tz], 0.012, IRON); }
  // le mur d'enceinte, sa grille, le portail ouvert et sa roue dentée qui tourne
  { const z = 0.24; for (const [a, b] of [[-0.97, GX - 0.29], [GX + 0.29, 0.7]]) { const w = b - a, n = Math.round(w / 0.075); f.box(w, 0.11, 0.05, (a + b) / 2, 0, z, BR); f.box(w, 0.018, 0.066, (a + b) / 2, 0.11, z, CREAM); for (let k = 0; k <= n; k++) f.wall(0.0, 0.005, 0.1, 3, a + 0.02 + (k * (w - 0.04)) / n, 0.128, z, 0x2e4440); f.box(w, 0.007, 0.007, (a + b) / 2, 0.185, z, 0x2e4440); }
    for (const s of [-1, 1]) { const x = GX + s * 0.27; f.box(0.09, 0.33, 0.09, x, 0, z, BR); f.box(0.104, 0.05, 0.104, x, 0, z, 0x9a9084); f.box(0.11, 0.024, 0.11, x, 0.33, z, CREAM); f.box(0.042, 0.05, 0.042, x, 0.354, z, GLASS, true); f.cone(0.038, 0.03, 4, x, 0.404, z, IRON);
      const g = f.sub(x - s * 0.04, z - 0.04, s > 0 ? PI / 2 + 0.25 : PI / 2 - 0.25); for (let k = 0; k < 6; k++) g.wall(0.0045, 0.0045, 0.22 + k * 0.008, 3, 0.02 + k * 0.034, 0.015, 0, 0x2e4440); for (const y of [0.03, 0.2]) g.box(0.2, 0.01, 0.009, 0.105, y, 0, 0x2e4440); }
    let q: [number, number, number] = [GX - 0.23, 0.33, z]; for (let k = 1; k <= 6; k++) { const a = PI - (k * PI) / 6, n: [number, number, number] = [GX + Math.cos(a) * 0.23, 0.33 + Math.sin(a) * 0.12, z]; f.tube(q, n, 0.009, 0x2e4440, false, 4); q = n; }
    const piv = f.w(GX, 0.49, z), g = f.on(K.turn(piv, [Math.sin(f.ry), 0, Math.cos(f.ry)], 0.35), piv); cog(g, GX, 0.49, z, 0.058, 0xb8763a); }
  // l'opérateur et sa caméra à manivelle, la caisse, l'assistant qui fait signe d'avancer
  { const g = f.sub(0.06, 0.86, PI + 0.06); for (const a of [0.5, 2.6, 4.7]) g.tube([Math.sin(a) * 0.055, 0, Math.cos(a) * 0.055], [0, 0.135, 0], 0.006, C.wood, false, 4); g.box(0.056, 0.07, 0.075, 0, 0.133, 0, 0xa8743e); g.box(0.058, 0.007, 0.077, 0, 0.165, 0, GOLD); g.add(new THREE.CylinderGeometry(0.016, 0.019, 0.034, 8).rotateX(PI / 2), 0, 0.17, 0.053, 0x2a2a2e); g.add(new THREE.CircleGeometry(0.011, 8), 0, 0.17, 0.0708, 0x9ad0e8); g.box(0.034, 0.05, 0.03, 0, 0.203, -0.01, 0x7a5230);
    folk(K, g, -0.012, -0.085, 0, 0x4a4a56, { legs: 0x3a3a42, hat: 'brim', hatColor: 0x2a2a30, beard: [0x3a2a20, 0.012], hair: 0x3a2a20, L: [-0.028, 0.165, 0.04], R: [0.034, 0.165, 0.075], work: { s: 1, amp: 0.3, freq: 1.8, tool: (q, m) => { q.box(0.012, 0.005, 0.005, m[0] - 0.004, m[1] + 0.004, m[2] + 0.006, IRON); } } });
    f.box(0.09, 0.055, 0.06, 0.2, 0, 0.92, 0x7a4a2c); f.box(0.092, 0.01, 0.062, 0.2, 0.03, 0.92, GOLD); folk(Q, f, -0.12, 0.86, PI - 0.3, 0xc8b08a, { legs: 0x5a4a3a, hat: 'cap', hatColor: 0x8a6a48, L: [-0.06, 0.235, 0.02], R: [0.03, 0.15, 0.06] }); }
  // la sortie : on se sépare à droite et à gauche, un moustachu s'est planté devant l'objectif et salue
  workGirl(Q, f, 0.0, 0.33, 0.1, 0xc87a8a, 0x5a5a72, { hair: 0x6a3a22, hat: 'brim', hatColor: 0xe8d8a8 }); folk(Q, f, 0.13, 0.32, 0.1, 0x5a6a7a, { step: 0.02, hat: 'cap', hatColor: 0x3a3a42 }); workGirl(Q, f, 0.17, 0.44, 0.5, 0x7a9ab0, 0x7a4a3a, { hair: 0x2e2622, R: [0.035, 0.12, 0.04] });
  folk(K, f, 0.05, 0.54, 0.02, 0xe8e0d0, { legs: 0x4a4a5a, apron: 0x3a4a6a, hair: 0x4a2e1c, beard: [0x4a2e1c, 0.01, 0.036], R: [0.05, 0.225, 0.02], L: [-0.045, 0.14, -0.004], work: { s: 1, amp: 0.28, freq: 1.2, axis: [0, 0, 1], tool: (q, m) => { q.shell('b', 0.038, 0.018, 0.038, m[0], m[1] + 0.01, m[2], 0x3a3a42); } } });
  workGirl(Q, f, -0.09, 0.45, -0.5, 0xd8b04a, 0x4a6a5a, { hair: 0x8a5a2a, L: [-0.03, 0.125, 0.05] }); workGirl(Q, f, -0.2, 0.42, -0.8, 0x8a5a8a, 0x5a4a4a, { hair: 0x2e2622, hat: 'brim', hatColor: 0xb84a4a }); folk(Q, f, 0.3, 0.46, 0.9, 0x6a5a4a, { step: 0.022, hat: 'cap', hatColor: 0x5a4a3a }); workGirl(Q, f, 0.42, 0.56, 0.9, 0x5a8a8a, 0x8a4a4a, { hair: 0x6a3a22 }); folk(Q, f, 0.47, 0.49, 0.9, 0x4a5a72, { step: 0.02, legs: 0x3a3a42, hat: 'brim', hatColor: 0x3a3230 });
  { const g = f.sub(-0.38, 0.52, PI + 0.55); bicycle(g, 0, 0, 0, 0x3a6a5a); folk(Q, g, -0.005, 0, PI / 2, 0xb85a3a, { y: 0.082, sit: true, legs: 0x3a3a42, hat: 'cap', hatColor: 0x4a4038, L: [-0.02, 0.115, 0.04], R: [0.02, 0.115, 0.04] }); }
  { const g = f.sub(-0.56, 0.7, -1.9, 0.72); folk(Q, g, 0, 0, 0, 0x9a8a5a, { step: 0.035, hat: 'cap', hatColor: 0x5a5a62, L: [-0.06, 0.2, 0.02] }); } hound(f, 0.27, 0.66, 2.5, 0xe8dcc8);
  // la cour et les quais : caisses, fûts, chariot ; la voie et le wagon de charbon
  for (const [x, y, z, s] of [[-0.72, 0, 0.06, 0.11], [-0.6, 0, 0.1, 0.09], [-0.7, 0.11, 0.06, 0.08], [-0.86, 0, 0.1, 0.08]]) { f.box(s, s, s, x, y, z, 0xb88a54, false, 0, x * 3); f.box(s + 0.004, 0.012, s + 0.004, x, y + s * 0.7, z, 0x8a6238, false, 0, x * 3); } for (const [x, z] of [[-0.44, 0.1], [-0.35, 0.13]]) barrel(f, x, 0, z, 0.036, 0.09, 0x7a8a94);
  { const x = 0.85; for (const s of [-1, 1]) f.box(0.012, 0.012, 1.1, x + s * 0.045, 0.004, 0.4, 0x8a8e96); for (let k = 0; k < 11; k++) f.box(0.16, 0.01, 0.036, x, 0, -0.1 + k * 0.1, 0x6a4c34); const z = 0.22, R = [0x9a3a30, 0x3a5a7a, 0x4a6a4a][v]; f.shell('t', 0.15, 0.1, 0.28, x, 0.055, z, R); f.box(0.13, 0.02, 0.26, x, 0.13, z, 0x2e2c30); for (let k = 0; k < 5; k++) f.add(new THREE.DodecahedronGeometry(0.036, 0), x - 0.03 + (k % 2) * 0.06, 0.155, z - 0.09 + k * 0.045, 0x34323a, false, 0, 0, k); for (const u of [-0.1, 0, 0.1]) for (const s of [-1, 1]) f.shell('tb', 0.006, 0.1, 0.014, x + s * 0.077, 0.055, z + u, IRON); for (const s of [-1, 1]) for (const u of [-0.09, 0.09]) f.add(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 8).rotateZ(PI / 2), x + s * 0.05, 0.042, z + u, 0x2a2a2e); f.box(0.17, 0.09, 0.03, x, 0, 0.93, C.darkwood); for (const s of [-1, 1]) f.box(0.03, 0.05, 0.012, x + s * 0.05, 0.05, 0.912, 0xd84a3a); }
  lampPost(f, -0.62, 0.36, 0.3, 0x2e4440); lampPost(f, 0.62, 0.36, 0.3, 0x2e4440); for (const [x, z, k] of [[-0.92, 0.9, 1], [-0.3, 0.93, 2], [0.5, 0.92, 3], [0.68, 0.8, 4], [-0.93, 0.45, 5], [-0.8, 0.62, 6]]) tuft(f, x, z, k);
  if (K.far) farFactory(K.far(), v, BR);
}
function farFactory(q: Parts, v: number, BR: number) {
  const f = new Lean(q), hx = 0.2, hz = -0.5, W = 1.0, D = 0.62, h = 0.4, zf = hz + D / 2, tw = 0.25, th = 0.2, GX = 0.05; mark(f, -0.1, 0.02, 1.6, 0.34, 0xb0a89c); mark(f, 0.05, 0.54, 0.7, 0.5, 0xb8ae9a);
  f.shell('bt', W, h, D, hx, 0, hz, BR); for (let i = 0; i < 4; i++) { const x0 = hx - W / 2 + i * tw, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(tw, 0); s.lineTo(tw, th); s.closePath(); f.add(new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false }).translate(0, 0, -D / 2), x0, h, hz, BR); f.add(new THREE.BoxGeometry(0.35, 0.016, D + 0.05), x0 + tw / 2 - 0.012, h + th / 2 + 0.004, hz, ZINC, false, Math.atan2(th, tw)); f.sub(x0 + tw, hz, PI / 2).plate(D - 0.05, th - 0.04, 0.008, 0, h + 0.012, 0, GLASS, true); if (i !== 1) f.plate(0.1, 0.19, 0.014, x0 + tw / 2, 0.132, zf, GLASS, true); else f.plate(0.165, 0.25, 0.016, x0 + tw / 2, 0, zf, GLASS, true); }
  { const x = -0.64, z = -0.47, ST = [0xf0e0bc, 0xe8d0b0, 0xe4dcc4][v]; f.shell('bt', 0.5, 0.56, 0.52, x, 0, z, ST); mansard(f, 0.56, 0.18, 0.58, 0.1, x, 0.55, z, 0x5e6878); for (const y of [0.1, 0.36]) for (const u of [-0.16, 0.16]) f.plate(0.075, 0.13, 0.008, x + u, y, z + 0.26, GLASS, true); f.box(0.18, 0.2, 0.1, x, 0.57, z + 0.23, ST); f.add(new THREE.CircleGeometry(0.06, 8), x, 0.68, z + 0.285, 0xfff4d8, true); }
  f.box(0.22, 0.22, 0.22, 0.85, 0, -0.82, BR); f.cup(0.06, 0.086, 1.4, 7, 0.85, 0.22, -0.82, dk(BR, 0.96)); for (const [y, r] of [[0.5, 0.086], [1.2, 0.07]]) f.wall(r, r, 0.04, 7, 0.85, y, -0.82, CREAM); f.cyl(0.105, 0.105, 0.18, 7, 0.85, 0.44, -0.42, 0x8a6240); f.wall(0, 0.125, 0.09, 7, 0.85, 0.62, -0.42, ZINC); f.shell('tb', 0.15, 0.44, 0.15, 0.85, 0, -0.42, IRON);
  for (const [a, b] of [[-0.97, GX - 0.29], [GX + 0.29, 0.7]]) f.box(b - a, 0.14, 0.05, (a + b) / 2, 0, 0.24, BR); for (const s of [-1, 1]) { f.box(0.09, 0.35, 0.09, GX + s * 0.27, 0, 0.24, BR); f.box(0.042, 0.06, 0.042, GX + s * 0.27, 0.35, 0.24, GLASS, true); } f.box(0.46, 0.02, 0.02, GX, 0.42, 0.24, 0x2e4440); f.add(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 8).rotateX(PI / 2), GX, 0.49, 0.24, 0xb8763a);
  for (const [x, z, c] of [[0.0, 0.33, 0xc87a8a], [0.15, 0.4, 0x5a6a7a], [0.05, 0.54, 0xe8e0d0], [-0.12, 0.44, 0xd8b04a], [0.3, 0.46, 0x6a5a4a], [0.45, 0.53, 0x5a8a8a], [-0.38, 0.52, 0xb85a3a], [0.05, 0.94, 0x4a4a56]]) blob(f, x, z, 0.03, c); f.box(0.06, 0.2, 0.07, 0.06, 0, 0.86, 0xa8743e);
  f.box(0.1, 0.008, 1.1, 0.85, 0, 0.4, 0x7a6a5a); f.box(0.15, 0.13, 0.28, 0.85, 0.03, 0.22, [0x9a3a30, 0x3a5a7a, 0x4a6a4a][v]); f.box(0.22, 0.12, 0.12, -0.68, 0, 0.07, 0xb88a54);
}

export function workshopModel(p: Parts, age: number, K: ModelKit, v: number) { [pottery, smithy, factory][age - 1](p, K, v % 3); }
