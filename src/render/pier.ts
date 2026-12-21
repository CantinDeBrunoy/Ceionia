import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, IRON, LEAF, ROPE, H, dk, tiledRoof, lantern, brazier, CREW } from './maquette';

/**
 * La jetée de pêche (1 × 1) façon maquette (chantier des bâtiments détaillés, 20 déc. 2026), de l'Antiquité au futur ; le
 * radeau de la Préhistoire garde `pier` de models.ts. La façade (+z) donne sur l'eau : le platelage sur pilotis (0,3 de large,
 * de z = 0,02 à 0,78) ne change pas, et ses deux places de pêcheurs restent libres (`DECK_SPOTS` d'agents.ts : (-0,03 ; 0,66)
 * et (0,06 ; 0,46)). La berge (z < 0) porte la scène de l'âge.
 * Antiquité : cabane enduite à tuiles, barque à l'œil peint, pots à poulpes, garum. Moyen Âge : cabane à colombages et chaume,
 * fumoir à harengs, tonneaux de saumure. Âge industriel : halle de brique, glacière, chalutier à vapeur. Âge moderne : chambre
 * froide, chalutier et ses tangons, criée. Futur : laboratoire, cages flottantes, drone nourrisseur, bateau autonome
 */
const W = 0.3, Z0 = 0.02, Z1 = 0.78;

/** Le platelage sur pilotis, ses traverses, la bitte et l'échelle, la lanterne du bout */
function deck(p: Parts, plank: number, post: number, light: 'flame' | 'lamp' | 'neon', neon = 0x5af0ff) {
  for (let z = Z0, k = 0; z < Z1; z += 0.075, k++) p.box(W, 0.025, 0.065, 0, 0, z + 0.03, k % 3 === 1 ? dk(plank, 0.9) : plank);
  for (const z of [0.15, 0.45, 0.74]) { for (const sx of [-1, 1]) p.cyl(0.02, 0.022, 0.62, 6, sx * (W / 2 - 0.01), -0.56, z, post); p.box(W, 0.02, 0.02, 0, -0.04, z, post); }
  p.cyl(0.022, 0.026, 0.05, 6, -W / 2 + 0.035, 0.025, 0.72, post);
  for (const s of [-1, 1]) p.box(0.008, 0.2, 0.008, W / 2 - 0.02 + s * 0.03, -0.17, 0.79, post);
  for (let k = 0; k < 4; k++) p.box(0.06, 0.006, 0.008, W / 2 - 0.02, -0.15 + k * 0.05, 0.79, post);
  p.cyl(0.01, 0.012, 0.26, 5, W / 2 - 0.03, 0.025, 0.74, post);
  if (light === 'flame') lantern(p, W / 2 - 0.03, 0.3, 0.74);
  else { p.box(0.05, 0.012, 0.05, W / 2 - 0.03, 0.28, 0.74, post); p.box(0.04, 0.02, 0.04, W / 2 - 0.03, 0.262, 0.74, light === 'neon' ? neon : 0xfff1c9, 0, light === 'neon' ? 'neon' : true); }
  // les poteaux d'amarrage côté bateau et leur cordage
  for (const z of [0.38, 0.62]) { p.cyl(0.016, 0.018, 0.12, 6, -W / 2 - 0.02, -0.02, z, post); p.add(new THREE.TorusGeometry(0.018, 0.004, 3, 8).rotateX(PI / 2), -W / 2 - 0.02, 0.07, z, ROPE); }
}
/** Poisson couché (sur un étal, dans une caisse) */
function fish(f: Fr, x: number, y: number, z: number, c: number, ry = 0) {
  f.add(new THREE.IcosahedronGeometry(0.02, 0).scale(1.5, 0.45, 0.6), x, y, z, c, false, 0, 0, ry);
}
/** Poisson pendu, tête en haut */
function hung(f: Fr, x: number, y: number, z: number, c: number) {
  f.add(new THREE.IcosahedronGeometry(0.022, 0).scale(0.4, 1.4, 0.8), x, y, z, c);
}
/** Caisse de poissons (bois ou plastique), ses poissons et sa glace */
function fishCrate(f: Fr, x: number, y: number, z: number, c: number, ry = 0, ice = false) {
  const g = f.sub(x, z, ry); g.box(0.07, 0.03, 0.05, 0, y, 0, c); g.box(0.064, 0.004, 0.044, 0, y + 0.028, 0, ice ? 0xe8f4f8 : 0x6a5a48);
  for (let k = 0; k < 3; k++) fish(g, -0.02 + k * 0.02, y + 0.034, (k % 2 - 0.5) * 0.012, k === 1 ? 0xe8925a : 0xc8d4dc, 0.3);
}
/** Barque (coque ronde), tournée le long de z, `eye` : l'œil peint des barques antiques */
function boat(f: Fr, x: number, z: number, hull: number, inner: number, len = 0.22, eye = false) {
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.06, 0.035, len), x, 0.005, z, hull);
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.046, 0.012, len * 0.82), x, 0.03, z, inner);
  for (const dz of [-0.05, 0.06]) f.box(0.09, 0.008, 0.02, x, 0.034, z + dz, C.darkwood);
  if (eye) for (const s of [-1, 1]) f.box(0.004, 0.014, 0.022, x + s * 0.05, 0.03, z + len * 0.72, C.white);
  for (const s of [-1, 1]) f.box(0.006, 0.006, 0.2, x + s * 0.06, 0.04, z + 0.02, C.wood, false, 0, s * 0.3);
}
/** Nasse d'osier ou casier */
function trap(f: Fr, x: number, z: number, c = 0xb8945a) { f.cyl(0.024, 0.028, 0.045, 7, x, 0, z, c); f.cyl(0.01, 0.024, 0.012, 7, x, 0.045, z, dk(c, 0.75)); }
/** Filet qui sèche entre deux perches */
function net(f: Fr, x: number, z: number, len: number, ry: number, post: number, mesh = 0x8a7a5a) {
  const g = f.sub(x, z, ry);
  for (const s of [-1, 1]) g.box(0.01, 0.24, 0.01, s * len / 2, 0, 0, post);
  g.box(len, 0.008, 0.008, 0, 0.24, 0, post); g.box(len - 0.02, 0.16, 0.004, 0, 0.07, 0, mesh);
  for (let k = 0; k < 4; k++) g.box(0.012, 0.012, 0.012, -len / 2 + 0.05 + k * ((len - 0.1) / 3), 0.235, 0.006, k % 2 ? 0xf2c94c : 0xe8553c);
}

/** Antiquité : le ponton de pêche */
function antique(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, 0), crew = CREW[1], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const STUCCO = [0xead6b0, 0xe2c8a0, 0xf0e0c4][v], TERRA = 0xc8865a;
  deck(p, C.wood, C.darkwood, 'flame');
  // la cabane : soubassement de pierre, enduit, toit de tuiles, porte, petite fenêtre allumée, le banc devant
  const hz = -0.26;
  f.box(0.36, 0.03, 0.28, -0.04, 0, hz, 0xb8ae9c); f.box(0.32, 0.22, 0.24, -0.04, 0.03, hz, STUCCO);
  tiledRoof(p, -0.04, 0.25, hz, 0.38, 0.3, 0.12, C.terracotta, STUCCO, 0, 3, 0.02);
  f.box(0.07, 0.14, 0.008, -0.1, 0.03, hz + 0.122, 0x6a4a34); f.box(0.05, 0.04, 0.008, 0.05, 0.14, hz + 0.122, 0xffd890, true);
  f.box(0.12, 0.012, 0.04, 0.05, 0.05, hz + 0.16, C.wood); for (const d of [-0.04, 0.04]) f.box(0.012, 0.05, 0.03, 0.05 + d, 0, hz + 0.16, C.darkwood);
  // l'auvent de roseaux sur deux poteaux, les pots à poulpes enfilés sur leur corde, les amphores de garum
  for (const z of [-0.38, -0.12]) f.box(0.014, 0.26, 0.014, 0.36, 0, z, C.darkwood);
  f.add(new THREE.BoxGeometry(0.16, 0.012, 0.32), 0.3, 0.26, -0.25, C.thatch, false, 0.2);
  for (let k = 0; k < 5; k++) { f.ball(0.018, 0.32, 0.03, -0.4 + k * 0.045, TERRA, false, 1, 1.3, 1); f.cyl(0.006, 0.009, 0.012, 5, 0.32, 0.05, -0.4 + k * 0.045, TERRA); }
  f.tube([0.32, 0.06, -0.42], [0.32, 0.06, -0.2], 0.002, ROPE);
  for (const [x, z] of [[0.22, -0.02], [0.27, 0.02], [0.24, -0.08]]) { f.ball(0.022, x, 0.04, z, TERRA, false, 1, 1.5, 1); f.cyl(0.008, 0.012, 0.02, 5, x, 0.07, z, TERRA); }
  // la barque à l'œil peint amarrée le long du ponton, ses rames ; les nasses, le panier de poissons
  boat(f, -0.3, 0.56, 0x3a6a8a, 0xb08968, 0.2, true);
  f.tube([-W / 2 - 0.02, 0.07, 0.38], [-0.3, 0.04, 0.42], 0.002, ROPE);
  trap(f, -0.08, 0.04); trap(f, -0.13, 0.08);
  f.cyl(0.032, 0.026, 0.035, 7, 0.08, 0.025, 0.24, 0x9a7a4a); for (let k = 0; k < 3; k++) fish(f, 0.07 + k * 0.01, 0.064, 0.24, [0xc8d4dc, 0xe8925a, 0x9ab0c0][k], k);
  // le pêcheur assis qui ravaude son filet, l'autre qui jette l'épervier depuis la berge ; le filet qui sèche ; le brasero
  person(f, -0.34, -0.02, PI * 0.25, wear(0), { arms: 'front' }); f.box(0.12, 0.004, 0.08, -0.3, 0.04, 0.03, 0x8a7a5a);
  person(f, 0.36, 0.1, PI * 0.9, wear(1), { arms: 'up' });
  net(f, -0.36, -0.36, 0.22, PI / 2, C.darkwood);
  brazier(p, 0.16, 0.08);
  // seconde passe : l'ancre de pierre, un chat, des mouettes, un muret de galets
  f.box(0.06, 0.03, 0.08, -0.2, 0, 0.12, 0x8a8478); f.box(0.02, 0.03, 0.02, -0.2, 0.03, 0.12, 0x6a6458);
  f.box(0.04, 0.025, 0.018, 0.0, 0, 0.06, 0x3a3030);
  for (let k = 0; k < 2; k++) f.ball(0.012, 0.1 + k * 0.08, 0.32, 0.62 + k * 0.1, 0xf2f2ee, false, 1.6, 0.6, 1);
  for (let i = 0; i < 6; i++) f.ball(0.022, -0.45 + i * 0.05, 0.01, 0.12 + H(i, 4) * 0.02, dk(0xb8ae9c, 0.9 + H(i, 5) * 0.15), false, 1, 0.7, 1);
}

/** Moyen Âge : la pêcherie */
function medieval(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, 0), crew = CREW[2], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const CREAM = 0xf0e2c4, TIMBER = 0x5a4434, roof = [C.thatch, 0x8a6a4a, 0x9a8a6a][v];
  deck(p, C.wood, C.darkwood, 'flame');
  // la cabane à colombages et son toit de chaume épais, la porte, le volet, la lanterne
  const hx = -0.12, hz = -0.28;
  f.box(0.34, 0.03, 0.26, hx, 0, hz, 0x9a8a72); f.box(0.3, 0.22, 0.22, hx, 0.03, hz, CREAM);
  for (let k = 0; k <= 4; k++) f.box(0.016, 0.22, 0.006, hx - 0.15 + k * 0.075, 0.03, hz + 0.112, TIMBER);
  f.box(0.3, 0.016, 0.006, hx, 0.14, hz + 0.112, TIMBER); f.box(0.006, 0.2, 0.006, hx - 0.075, 0.04, hz + 0.113, TIMBER, false, 0.6);
  f.gable(0.38, 0.17, 0.3, hx, 0.25, hz, roof); f.box(0.39, 0.02, 0.02, hx, 0.415, hz, dk(roof, 0.75));
  f.box(0.07, 0.15, 0.008, hx + 0.06, 0.03, hz + 0.114, C.door); f.box(0.05, 0.04, 0.006, hx - 0.04, 0.15, hz + 0.114, 0xffd890, true);
  lantern(p, hx + 0.12, 0.2, hz + 0.13);
  // le fumoir à harengs : petite tour de pierre, porte ouverte sur les poissons pendus, la fumée
  const sx = 0.3, sz = -0.3;
  f.box(0.16, 0.3, 0.16, sx, 0, sz, 0xa89c88); f.cone(0.12, 0.1, 4, sx, 0.3, sz, 0x6a5a48); f.cyl(0.02, 0.02, 0.06, 5, sx, 0.38, sz, 0x6a5a48);
  f.box(0.07, 0.12, 0.006, sx, 0.02, sz + 0.082, 0x2a2018); for (let k = 0; k < 3; k++) hung(f, sx - 0.02 + k * 0.02, 0.1, sz + 0.086, 0xc8a46a);
  f.box(0.05, 0.03, 0.006, sx, 0.02, sz + 0.084, 0xff8a3a, true); K.smoke(...f.w(sx, 0.44, sz), 0);
  // la claie où sèchent les harengs, les tonneaux de saumure, les sacs de sel, la table où l'on vide le poisson
  for (const x of [0.2, 0.42]) f.box(0.012, 0.22, 0.012, x, 0, -0.06, C.darkwood); f.box(0.24, 0.008, 0.008, 0.31, 0.22, -0.06, C.darkwood);
  for (let k = 0; k < 6; k++) hung(f, 0.22 + k * 0.035, 0.18, -0.06, k % 2 ? 0xc8d4dc : 0xb8c4cc);
  for (const [x, z] of [[-0.38, -0.1], [-0.4, 0.0], [-0.32, -0.04]]) { f.cyl(0.035, 0.035, 0.08, 8, x, 0, z, 0x9a6a44); f.cyl(0.037, 0.037, 0.006, 8, x, 0.06, z, 0x5a4434); }
  f.cyl(0.033, 0.033, 0.006, 8, -0.38, 0.08, -0.1, 0xd8d0c0);
  for (const [x, z] of [[-0.42, 0.1], [-0.36, 0.13]]) f.ball(0.035, x, 0.025, z, 0xf2f0ea, false, 1, 0.75, 1);
  f.box(0.16, 0.01, 0.08, 0.02, 0.08, 0.02, C.wood); for (const d of [-0.06, 0.06]) f.box(0.01, 0.08, 0.06, 0.02 + d, 0, 0.02, C.darkwood);
  for (let k = 0; k < 3; k++) fish(f, -0.02 + k * 0.04, 0.094, 0.02, 0xc8d4dc, 0.2);
  person(f, 0.02, -0.06, 0, 0x8a4a5a, { arms: 'front' });
  // la barque amarrée et son filet, le pêcheur qui monte un panier de l'échelle ; le chat qui guette
  boat(f, -0.3, 0.56, 0x6a4a34, 0x9a7452, 0.22);
  for (let k = 0; k < 3; k++) f.box(0.05, 0.006, 0.06, -0.3, 0.04 + k * 0.004, 0.5 + k * 0.02, 0x7a8a6a);
  person(f, 0.1, 0.24, PI, wear(0), { y: 0.025, arms: 'front' }); f.cyl(0.03, 0.025, 0.03, 7, 0.1, 0.14, 0.2, 0x9a7a4a);
  f.box(0.04, 0.025, 0.018, -0.06, 0.025, 0.12, 0x3a3030);
  // seconde passe : rames contre le mur, nasses, un tas de coquilles, le pieu de la berge et sa corde
  for (const z of [-0.36, -0.3]) f.add(new THREE.BoxGeometry(0.008, 0.3, 0.008).translate(0, 0.15, 0), hx - 0.17, 0.03, hz + z + 0.24, C.wood, false, 0, 0.2);
  trap(f, 0.42, 0.12); trap(f, 0.45, 0.05);
  for (let k = 0; k < 5; k++) f.ball(0.012, -0.2 + (k % 3) * 0.02, 0.006, 0.1 + Math.floor(k / 3) * 0.02, 0xe8e0d0, false, 1, 0.5, 1);
  person(f, -0.42, -0.4, PI * 0.3, wear(2), { arms: 'one' });
}

/** Âge industriel : le port de pêche */
function industrial(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, 0), crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const BRICK = 0xb4685c, OIL = 0xf2c23a;
  deck(p, 0xa89a88, C.darkwood, 'lamp');
  // la halle au poisson de brique : bandeau, grande porte, fenêtres allumées, toit d'ardoise, cheminée qui fume
  const hx = -0.12, hz = -0.28;
  f.box(0.42, 0.3, 0.26, hx, 0, hz, BRICK); f.box(0.424, 0.014, 0.264, hx, 0.2, hz, 0xe2d8c4);
  tiledRoof(p, hx, 0.3, hz, 0.46, 0.3, 0.12, C.slate, BRICK, 0, 3, 0.02);
  f.box(0.12, 0.17, 0.008, hx - 0.06, 0, hz + 0.132, 0x3f5a4a); f.box(0.06, 0.07, 0.006, hx + 0.12, 0.08, hz + 0.132, 0xffd890, true);
  f.box(0.24, 0.04, 0.006, hx, 0.24, hz + 0.134, 0x2c3e4a); for (let k = 0; k < 5; k++) f.box(0.024, 0.02, 0.004, hx - 0.08 + k * 0.04, 0.25, hz + 0.138, C.gold);
  f.cyl(0.028, 0.034, 0.24, 7, hx + 0.14, 0.36, hz - 0.06, 0x8a4a3c); K.smoke(...f.w(hx + 0.14, 0.62, hz - 0.06), 2);
  // la glacière blanche, ses pains de glace, la brouette ; les caisses de poisson sur la glace
  f.box(0.16, 0.18, 0.16, 0.34, 0, -0.32, 0xf2efe6); f.box(0.18, 0.02, 0.18, 0.34, 0.18, -0.32, 0x5a626c); f.box(0.06, 0.12, 0.006, 0.34, 0, -0.238, 0x7a8a9a);
  for (let k = 0; k < 3; k++) f.box(0.05, 0.03, 0.04, 0.3 + (k % 2) * 0.06, k === 2 ? 0.03 : 0, -0.18 + (k === 2 ? 0.0 : 0), 0xe0f0f6);
  { const g = f.sub(0.38, -0.06, 0.5); g.box(0.1, 0.04, 0.07, 0, 0.03, 0, 0x6a7a8a); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(PI / 2), 0.06, 0.02, 0, IRON); for (const s of [-1, 1]) g.box(0.1, 0.006, 0.006, -0.08, 0.05, s * 0.03, C.darkwood); fishCrate(g, 0, 0.07, 0, C.wood, 0, true); }
  for (const [x, z, y] of [[0.02, 0.06, 0], [0.1, 0.06, 0], [0.06, 0.06, 0.034], [0.06, 0.24, 0.025]]) fishCrate(f, x, y, z, C.wood, 0.1, true);
  // le chalutier à vapeur amarré : coque sombre, pont, timonerie, cheminée qui fume, mât et filet
  const bx = -W / 2 - 0.13, bz = 0.62, hull = [0x2f4f6f, 0x3a3a40, 0x5a2a2a][v];
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.085, 0.05, 0.25), bx, 0, bz, hull);
  f.box(0.13, 0.012, 0.36, bx, 0.035, bz, C.wood); f.box(0.135, 0.014, 0.37, bx, 0.03, bz, C.white);
  f.box(0.09, 0.09, 0.08, bx, 0.045, bz - 0.06, 0xf2efe6); f.box(0.092, 0.03, 0.082, bx, 0.1, bz - 0.06, C.win, true); f.box(0.1, 0.012, 0.09, bx, 0.135, bz - 0.06, hull);
  f.cyl(0.014, 0.016, 0.09, 6, bx, 0.135, bz - 0.12, 0x2a2a2e); f.cyl(0.017, 0.017, 0.014, 6, bx, 0.2, bz - 0.12, 0xd84a3e); K.smoke(...f.w(bx, 0.26, bz - 0.12), 1);
  f.cyl(0.006, 0.007, 0.3, 5, bx, 0.04, bz + 0.08, C.darkwood);
  f.add(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4).rotateX(PI / 2 - 0.5), bx, 0.27, bz + 0.15, C.darkwood);
  for (let k = 0; k < 5; k++) f.add(new THREE.BoxGeometry(0.003, 0.12, 0.002), bx - 0.024 + k * 0.012, 0.17, bz + 0.22, 0x8a7a5a, false, (k - 2) * 0.1);
  f.tube([-W / 2 - 0.02, 0.07, 0.38], [bx + 0.06, 0.04, bz - 0.15], 0.002, ROPE);
  // les pêcheurs en ciré, celui qui ravaude, les becs de gaz ; le panneau du port, la cloche de brume
  person(f, 0.2, 0.18, PI * 0.8, OIL, { arms: 'front', hat: 'brim', hatColor: OIL });
  person(f, -0.38, -0.02, PI * 0.3, wear(0), { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 }); net(f, -0.36, -0.36, 0.22, PI / 2, C.darkwood, 0x5a6a5a);
  person(f, 0.44, 0.12, -PI * 0.6, OIL, { arms: 'one', hat: 'brim', hatColor: OIL });
  f.cyl(0.006, 0.01, 0.3, 6, 0.2, 0, 0.0, 0x2e3a3a); f.box(0.028, 0.034, 0.028, 0.2, 0.3, 0.0, 0xffe0a0, true); f.cone(0.024, 0.02, 4, 0.2, 0.334, 0.0, 0x2e3a3a);
  f.box(0.012, 0.18, 0.012, -0.24, 0, 0.12, IRON); f.box(0.07, 0.012, 0.012, -0.21, 0.18, 0.12, IRON); f.cone(0.02, 0.03, 7, -0.18, 0.14, 0.12, C.gold);
  // seconde passe : tonneaux d'huile, casiers à homards empilés, bouées de liège
  for (const [x, z] of [[-0.42, 0.12], [-0.36, 0.15]]) { f.cyl(0.03, 0.03, 0.08, 8, x, 0, z, 0x3a4a3a); f.cyl(0.032, 0.032, 0.006, 8, x, 0.04, z, IRON); }
  for (let k = 0; k < 3; k++) f.box(0.07, 0.04, 0.05, 0.42, k * 0.04, -0.14, 0x8a6a48);
  for (let k = 0; k < 3; k++) f.add(new THREE.TorusGeometry(0.02, 0.008, 4, 8).rotateX(PI / 2), -0.3, 0.008 + k * 0.012, 0.22, 0xc8a46a);
}

/** Âge moderne : le port de pêche */
function modern(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, 0), crew = CREW[4], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const stripe = [0x3c7fd8, 0x2bb5b0, 0xd84a3e][v];
  deck(p, 0xd9d2c4, 0x5a626c, 'lamp');
  // la chambre froide : caisson blanc, bande de couleur, porte roulante, groupe froid, panneau solaire, enseigne au poisson
  const hx = -0.1, hz = -0.29;
  f.box(0.42, 0.24, 0.24, hx, 0, hz, C.white); f.box(0.424, 0.04, 0.244, hx, 0.17, hz, stripe);
  f.box(0.46, 0.02, 0.28, hx, 0.24, hz, 0xe0e0dc);
  f.box(0.14, 0.16, 0.008, hx - 0.08, 0, hz + 0.122, 0xc8ccd0); for (let k = 0; k < 6; k++) f.box(0.14, 0.003, 0.009, hx - 0.08, 0.02 + k * 0.025, hz + 0.123, 0xa8acb0);
  f.box(0.06, 0.06, 0.006, hx + 0.1, 0.08, hz + 0.122, 0xbfe0f0, true);
  f.box(0.1, 0.07, 0.06, hx + 0.13, 0.26, hz - 0.04, 0x9aa3ad); f.cyl(0.026, 0.026, 0.006, 10, hx + 0.13, 0.33, hz - 0.04, 0x5a626c);
  f.add(new THREE.BoxGeometry(0.14, 0.006, 0.1), hx - 0.08, 0.28, hz - 0.03, 0x1f3a6a, false, 0, 0.3);
  f.box(0.012, 0.012, 0.05, hx - 0.2, 0.2, hz + 0.14, IRON); f.box(0.008, 0.07, 0.07, hx - 0.2, 0.12, hz + 0.165, 0x2a5a8a); f.add(new THREE.IcosahedronGeometry(0.02, 0).scale(0.3, 0.6, 1.2), hx - 0.2, 0.155, hz + 0.165, 0xf28a3c);
  // la criée : caisses bleues sur palettes, le chariot élévateur, la balance ; l'acheteuse et le mareyeur
  for (const [x, z] of [[0.28, -0.08], [0.36, -0.08]]) { f.box(0.09, 0.016, 0.07, x, 0, z, 0x9a7452); for (let k = 0; k < 2; k++) fishCrate(f, x, 0.016 + k * 0.03, z, 0x3c7fd8, 0, true); }
  { const g = f.sub(0.33, -0.3, PI / 2); g.box(0.12, 0.07, 0.07, 0, 0.02, 0, 0xf2c23a); g.box(0.008, 0.16, 0.05, 0.065, 0.02, 0, 0x3a3a3e); g.box(0.05, 0.004, 0.05, 0.09, 0.03, 0, 0x3a3a3e);
    g.box(0.06, 0.05, 0.06, -0.01, 0.09, 0, 0x2a3a4a); for (const dx of [-0.04, 0.04]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 8).rotateX(PI / 2), dx, 0.018, s * 0.036, 0x2a2a2e); }
  f.box(0.06, 0.07, 0.05, 0.16, 0, 0.12, 0xe8eef2); f.box(0.05, 0.004, 0.04, 0.16, 0.07, 0.12, 0x9aa3ad);
  person(f, 0.24, 0.05, -PI * 0.7, 0x8a4a9a, { hat: 'none' }); person(f, 0.4, 0.08, PI * 0.9, wear(0), { arms: 'front', hat: 'cap', hatColor: stripe });
  // le chalutier amarré : coque rouge, timonerie, mât, tangons repliés, portique arrière, bouées
  const bx = -W / 2 - 0.13, bz = 0.62;
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.085, 0.05, 0.25), bx, 0, bz, 0xc8443a);
  f.box(0.13, 0.012, 0.36, bx, 0.035, bz, 0xd9d2c4); f.box(0.135, 0.014, 0.37, bx, 0.03, bz, C.white);
  f.box(0.09, 0.1, 0.09, bx, 0.045, bz - 0.06, 0xf2efe6); f.box(0.092, 0.03, 0.092, bx, 0.11, bz - 0.06, C.win, true); f.box(0.1, 0.012, 0.1, bx, 0.145, bz - 0.06, 0xc8443a);
  f.cyl(0.004, 0.004, 0.2, 4, bx, 0.155, bz - 0.06, C.metal); f.box(0.05, 0.006, 0.006, bx, 0.3, bz - 0.06, C.metal);
  new Fr(K.turn(f.w(bx, 0.33, bz - 0.06), [0, 1, 0], 1.4)).box(0.06, 0.008, 0.012, 0, 0, 0, 0xe8eef2);
  for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.004, 0.004, 0.26).translate(0, 0.13, 0), bx + s * 0.04, 0.04, bz + 0.04, 0x9aa3ad, false, -s * 0.3);
  for (const s of [-1, 1]) f.box(0.008, 0.12, 0.008, bx + s * 0.05, 0.04, bz + 0.17, 0x9aa3ad); f.box(0.11, 0.008, 0.008, bx, 0.16, bz + 0.17, 0x9aa3ad);
  for (const dz of [0.02, 0.09]) fishCrate(f, bx, 0.04, bz + dz, 0x3c7fd8, 0.2, true);
  f.tube([-W / 2 - 0.02, 0.07, 0.38], [bx + 0.06, 0.04, bz - 0.15], 0.002, 0xe8e4d8);
  // le pêcheur qui débarque une caisse, le râtelier de kayaks, le vélo ; la bouée de sauvetage
  person(f, 0.1, 0.24, PI, wear(1), { y: 0.025, arms: 'front', hat: 'cap', hatColor: 0x2a2a30 }); fishCrate(f, 0.1, 0.14, 0.2, 0x3c7fd8);
  for (const z of [-0.06, 0.1]) for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.01, 0.16, 0.01).translate(0, 0.08, 0), -0.4 + s * 0.04, 0, z, C.darkwood, false, -s * 0.2);
  for (const [y, c] of [[0.08, 0xf28a3c], [0.13, 0xf2c94c]] as [number, number][]) { f.box(0.1, 0.008, 0.008, -0.4, y - 0.008, 0.02, C.darkwood); f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.028, 0.016, 0.15), -0.4, y + 0.01, 0.02, c); }
  f.add(new THREE.TorusGeometry(0.04, 0.012, 6, 12), -0.25, 0.1, -0.165, C.red);
  // seconde passe : glacière, seau, casiers empilés, un banc et un pêcheur à la ligne au bout de la berge
  f.box(0.06, 0.05, 0.05, 0.12, 0.025, 0.56, C.white); f.box(0.062, 0.014, 0.052, 0.12, 0.075, 0.56, 0x3c7fd8);
  f.cyl(0.02, 0.016, 0.04, 7, -0.1, 0.025, 0.3, 0xf2c94c);
  for (let k = 0; k < 3; k++) f.box(0.07, 0.035, 0.05, -0.42, k * 0.035, -0.3, k % 2 ? 0xf28a3c : 0x2a5a8a);
  f.box(0.14, 0.012, 0.04, 0.18, 0.05, -0.12, C.wood); for (const d of [-0.05, 0.05]) f.box(0.01, 0.05, 0.03, 0.18 + d, 0, -0.12, IRON);
}

/** Futur : le port aquacole */
function future(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, 0), tint = [0x5af0ff, 0x7af07a, 0xc08af0][v], Wh = 0xeef0f2;
  deck(p, 0xe2e4e6, 0xc4cad2, 'neon', tint);
  f.box(0.008, 0.004, Z1 - Z0, W / 2 - 0.01, 0.026, (Z0 + Z1) / 2, tint, 'neon'); f.box(0.008, 0.004, Z1 - Z0, -W / 2 + 0.01, 0.026, (Z0 + Z1) / 2, tint, 'neon');
  // le laboratoire : capsule blanche arrondie, baie vitrée allumée, toit planté, anneau de lumière
  const hx = -0.12, hz = -0.28;
  f.box(0.38, 0.2, 0.24, hx, 0, hz, Wh); for (const s of [-1, 1]) f.cyl(0.12, 0.12, 0.2, 10, hx + s * 0.19, 0, hz, Wh);
  f.box(0.3, 0.08, 0.006, hx, 0.08, hz + 0.122, 0xbfe8f4, true); f.box(0.07, 0.15, 0.006, hx - 0.12, 0, hz + 0.122, 0x2a3a4a);
  f.box(0.4, 0.03, 0.26, hx, 0.2, hz, 0x5a8a48); for (let i = 0; i < 6; i++) f.ball(0.03, hx - 0.15 + i * 0.06, 0.24, hz + (i % 2 - 0.5) * 0.08, i % 2 ? LEAF : 0x7aba5a, false, 1, 0.8, 1);
  f.box(0.62, 0.006, 0.006, hx, 0.195, hz + 0.124, tint, 'neon');
  // les cages à poissons qui flottent au large, leurs filets et leurs bouées lumineuses ; le drone nourrisseur qui tourne
  for (const [x, z] of [[0.38, 0.78], [0.38, 1.08]] as [number, number][]) {
    f.add(new THREE.TorusGeometry(0.13, 0.012, 4, 18).rotateX(PI / 2), x, 0.01, z, Wh);
    f.add(new THREE.CylinderGeometry(0.125, 0.11, 0.05, 14, 1, true), x, -0.02, z, 0x2bb5b0);
    for (let k = 0; k < 4; k++) f.ball(0.014, x + Math.cos(k * 1.57) * 0.13, 0.025, z + Math.sin(k * 1.57) * 0.13, tint, 'neon');
  }
  const dr = new Fr(K.turn(f.w(0.38, 0.32, 0.93), [0, 1, 0], 0.6));
  dr.box(0.06, 0.016, 0.06, 0.12, 0, 0, 0x3a3f48); dr.cyl(0.02, 0.014, 0.03, 6, 0.12, -0.03, 0, Wh); dr.box(0.014, 0.008, 0.014, 0.12, -0.034, 0, tint, 'neon');
  for (const [u, w] of [[-0.035, -0.035], [0.035, -0.035], [-0.035, 0.035], [0.035, 0.035]]) dr.cyl(0.02, 0.02, 0.003, 8, 0.12 + u, 0.014, w, 0x9aa3ad);
  // le bateau autonome amarré : coque blanche, bande lumineuse, capteurs, sans timonier
  const bx = -W / 2 - 0.13, bz = 0.62;
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.08, 0.045, 0.24), bx, 0, bz, Wh);
  f.box(0.12, 0.012, 0.34, bx, 0.032, bz, 0xd8dce2); f.box(0.125, 0.008, 0.35, bx, 0.028, bz, tint, 'neon');
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.04, 0.03, 0.06), bx, 0.07, bz - 0.06, 0x2a3a4a);
  f.cyl(0.004, 0.004, 0.1, 4, bx, 0.09, bz - 0.06, 0x9aa3ad); f.ball(0.012, bx, 0.19, bz - 0.06, tint, 'neon');
  for (const dz of [0.04, 0.12]) f.box(0.07, 0.03, 0.05, bx, 0.04, bz + dz, 0x2bb5b0);
  // le silo d'aliment et sa borne, les panneaux solaires, la technicienne et sa tablette, l'écran des capteurs
  f.cyl(0.05, 0.05, 0.22, 10, 0.34, 0, -0.3, Wh); f.cone(0.05, 0.05, 10, 0.34, 0.22, -0.3, 0xd8dce2); f.cyl(0.052, 0.052, 0.008, 10, 0.34, 0.12, -0.3, tint, 'neon');
  f.tube([0.34, 0.2, -0.25], [0.2, 0.06, 0.04], 0.008, 0xc4cad2);
  for (const z of [-0.06, 0.06]) { f.add(new THREE.BoxGeometry(0.14, 0.006, 0.09), 0.34, 0.06, z, 0x1f3a6a, false, 0, 0.35); f.box(0.008, 0.05, 0.008, 0.34, 0, z, 0xc4cad2); }
  person(f, 0.12, 0.12, PI * 0.8, Wh, { arms: 'front', hat: 'helmet', hatColor: tint }); f.box(0.03, 0.022, 0.004, 0.1, 0.1, 0.09, 0x2a3a4a); f.box(0.024, 0.016, 0.005, 0.1, 0.1, 0.088, tint, 'neon');
  f.box(0.012, 0.14, 0.012, -0.36, 0, 0.0, Wh); f.box(0.1, 0.06, 0.008, -0.36, 0.14, 0.0, 0x1a2a3a); f.box(0.08, 0.04, 0.009, -0.36, 0.15, 0.0, tint, 'neon');
  // seconde passe : bornes lumineuses, bacs plantés, bouées de capteurs au large, un visiteur
  for (const x of [-0.44, -0.2]) { f.cyl(0.012, 0.012, 0.05, 6, x, 0, 0.12, Wh); f.cyl(0.013, 0.013, 0.008, 6, x, 0.05, 0.12, tint, 'neon'); }
  for (const x of [-0.42, 0.44]) { f.box(0.08, 0.04, 0.08, x, 0, -0.44, Wh); f.ball(0.04, x, 0.07, -0.44, LEAF, false, 1, 0.8, 1); }
  for (const [x, z] of [[0.05, 1.05], [-0.2, 0.95]]) { f.cyl(0.016, 0.022, 0.04, 6, x, -0.01, z, 0xf2c94c); f.ball(0.008, x, 0.04, z, tint, 'neon'); }
  person(f, -0.26, -0.04, PI * 0.2, 0x8a4a9a, { hat: 'none' });
}

/** Version de loin : platelage, cabane, bateau, les grandes masses */
function far(q: Parts, age: number) {
  const f = new Fr(q, 0, 0, 0, 1, 0);
  const plank = age >= 4 ? 0xd9d2c4 : age === 3 ? 0xa89a88 : C.wood;
  f.box(W, 0.025, Z1 - Z0, 0, 0, (Z0 + Z1) / 2, plank);
  const wall = [0, 0xead6b0, 0xf0e2c4, 0xb4685c, C.white, 0xeef0f2][age], roof = [0, C.terracotta, C.thatch, C.slate, 0xe0e0dc, 0x5a8a48][age];
  f.box(age === 3 || age === 4 ? 0.42 : 0.34, 0.24, 0.24, -0.1, 0, -0.28, wall);
  if (age <= 3) f.gable(0.42, 0.15, 0.3, -0.1, 0.24, -0.28, roof); else f.box(0.44, 0.03, 0.26, -0.1, 0.22, -0.28, roof);
  if (age === 2) f.box(0.16, 0.3, 0.16, 0.3, 0, -0.3, 0xa89c88);
  if (age === 3) f.box(0.16, 0.18, 0.16, 0.34, 0, -0.32, 0xf2efe6);
  if (age === 5) f.cyl(0.05, 0.05, 0.26, 6, 0.34, 0, -0.3, 0xeef0f2);
  const hull = [0, 0x3a6a8a, 0x6a4a34, 0x2f4f6f, 0xc8443a, 0xeef0f2][age];
  f.box(0.12, 0.05, age >= 3 ? 0.44 : 0.36, -W / 2 - 0.13, 0, age >= 3 ? 0.62 : 0.56, hull);
  if (age >= 3) f.box(0.09, 0.1, 0.09, -W / 2 - 0.13, 0.05, 0.56, 0xf2efe6);
}

/** La jetée de pêche, âges 1 à 5, et sa version de loin si le kit la prend */
export function pierModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3, a = Math.max(1, Math.min(5, age));
  [antique, antique, medieval, industrial, modern, future][a](p, K, vv);
  if (K.far) far(K.far(), a);
}
