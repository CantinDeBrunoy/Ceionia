import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, type V3, PI } from './frame';
import { C, IRON, LEAF, ROPE, H, dk, beam, tiledRoof, lantern, brazier, CREW } from './maquette';

/**
 * Le grand port (3 × 3) façon maquette (chantier des bâtiments détaillés, 20 déc. 2026), de -1,5 à 1,5, le quai vers l'eau
 * (+z). Les mesures du quai ne changent pas (les navires de `transports.ts` y accostent) : terre-plein de 0 à 0,02, mur de
 * quai dont la face est en z = 1,5 et qui descend dans le bassin, murs de soutènement sur les trois autres côtés, môle en
 * x = 1,28 qui s'avance de z = 1,5 à 2,85 jusqu'à son feu. Les murs ne sont plus taillés pierre par pierre : des assises et
 * quelques joints suffisent, ce qui laisse les triangles aux terre-pleins.
 * Antiquité : horreum à colonnade, grue à roue de marche, amphores, autel de Neptune. Moyen Âge : grue couverte à roue de
 * marche, entrepôt à colombages, poids public, tonneaux. Âge industriel : entrepôts de brique, douane à l'horloge, grue à
 * vapeur, voie ferrée du quai. Âge moderne : portique à conteneurs, cavalier, capitainerie et son radar. Futur : portique
 * blanc et ses néons, navettes autonomes, portique d'empilage, tour de contrôle
 */
const Y0 = 0.02, JX = 1.28, JZ0 = 1.5, JZ1 = 2.85;
const CONT = [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0xf28a3c, 0x8a5ad8, 0xe8e4dc, 0x2bb5b0];
const NEON = 0x5af0ff;

/** Le terre-plein, son dallage en quinconce (quelques joints), les murs de quai, la margelle, bittes, échelles, le môle */
function quay(p: Parts, ground: number, wall: number, coping: number, rows: number, wood: boolean) {
  const joint = dk(ground, 0.88), wj = dk(wall, 0.84);
  p.box(2.96, 0.02, 2.96, 0, 0, 0, ground);
  for (let k = 1; k < rows; k++) p.box(2.96, 0.003, 0.008, 0, 0.02, -1.48 + (k * 2.96) / rows, joint);
  for (let r = 0; r < rows; r++) for (let k = 1; k < 5; k++) p.box(0.008, 0.003, 2.96 / rows, -1.48 + k * 0.59 + (r % 2 ? 0.3 : 0), 0.02, -1.48 + ((r + 0.5) * 2.96) / rows, joint);
  // le mur de quai : assises horizontales, joints montants décalés ; les trois murs de soutènement
  p.box(2.96, 1.3, 0.1, 0, -1.28, 1.45, wall);
  for (let k = 0; k < 6; k++) p.box(2.962, 0.008, 0.004, 0, -0.06 - k * 0.11, 1.501, wj);
  for (let k = 0; k < 6; k++) for (let i = 0; i < 8; i++) p.box(0.006, 0.11, 0.004, -1.4 + i * 0.37 + (k % 2) * 0.18, -0.17 - k * 0.11, 1.501, wj);
  for (const s of [-1, 1]) { p.box(0.08, 1.3, 2.96, s * 1.44, -1.28, 0, wall); for (let k = 0; k < 4; k++) p.box(0.004, 0.008, 2.962, s * 1.481, -0.08 - k * 0.14, 0, wj); }
  p.box(2.96, 1.3, 0.08, 0, -1.28, -1.44, wall); for (let k = 0; k < 4; k++) p.box(2.962, 0.008, 0.004, 0, -0.08 - k * 0.14, -1.481, wj);
  if (wood) for (let x = -1.35; x <= 1.36; x += 0.3) p.cyl(0.028, 0.028, 0.72, 6, x, -0.68, 1.53, C.darkwood);
  // la margelle et ses joints, les bittes et leur cordage lové, les échelles de fer, l'escalier d'eau
  p.box(2.98, 0.04, 0.15, 0, Y0, 1.425, coping);
  for (let x = -1.3; x <= 1.31; x += 0.26) p.box(0.006, 0.041, 0.152, x, Y0, 1.425, dk(coping, 0.86));
  for (let x = -1.25; x <= 1.0; x += 0.45) {
    p.cyl(0.03, 0.036, 0.06, 7, x, Y0 + 0.04, 1.4, wood ? C.darkwood : 0x3c3c40); p.cyl(0.04, 0.04, 0.012, 7, x, Y0 + 0.1, 1.4, wood ? C.darkwood : 0x3c3c40);
    p.add(new THREE.TorusGeometry(0.036, 0.008, 3, 9).rotateX(PI / 2), x, Y0 + 0.065, 1.4, ROPE);
  }
  for (const x of [-0.78, 0.55]) { for (const s of [-1, 1]) p.box(0.008, 0.6, 0.008, x + s * 0.035, -0.58, 1.515, IRON); for (let k = 0; k < 6; k++) p.box(0.07, 0.008, 0.008, x, -0.55 + k * 0.1, 1.515, IRON); }
  for (let k = 0; k < 6; k++) p.box(0.26, 0.05, 0.07, -0.3, -0.03 - k * 0.07, 1.39 + k * 0.024, dk(coping, 0.95 - k * 0.03));
  // le môle : maçonnerie, dessus, bittes
  p.box(0.3, 1.32, JZ1 - JZ0, JX, -1.3, (JZ0 + JZ1) / 2, wall);
  for (let k = 0; k < 5; k++) p.box(0.304, 0.008, JZ1 - JZ0, JX, -0.06 - k * 0.12, (JZ0 + JZ1) / 2, wj);
  p.box(0.32, 0.03, JZ1 - JZ0, JX, Y0, (JZ0 + JZ1) / 2, coping);
  for (let z = JZ0 + 0.3; z < JZ1 - 0.3; z += 0.42) p.cyl(0.022, 0.028, 0.05, 6, JX - 0.12, Y0 + 0.03, z, wood ? C.darkwood : 0x3c3c40);
}

/** Pile d'amphores debout en rangs */
function amphorae(f: Fr, x: number, z: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const ax = x + (i % 3) * 0.045, az = z + Math.floor(i / 3) * 0.045, c = H(i, seed) > 0.5 ? C.terracotta : 0xc8865a;
    f.ball(0.022, ax, 0.04, az, c, false, 1, 1.5, 1); f.cyl(0.008, 0.012, 0.02, 5, ax, 0.07, az, c);
  }
}
/** Ballot de toile cordé */
function bale(f: Fr, x: number, y: number, z: number, ry: number, c = 0xd8c49a) {
  const g = f.sub(x, z, ry); g.box(0.12, 0.08, 0.09, 0, y, 0, c); g.box(0.124, 0.006, 0.094, 0, y + 0.04, 0, ROPE); g.box(0.006, 0.084, 0.094, 0, y, 0, ROPE);
}
/** Tonneau couché ou debout */
function barrel(f: Fr, x: number, y: number, z: number, lying = false, ry = 0) {
  if (lying) { f.add(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8).rotateZ(PI / 2), x, y + 0.04, z, 0x9a6a44, false, 0, 0, ry); return; }
  f.cyl(0.04, 0.04, 0.1, 8, x, y, z, 0x9a6a44); for (const h of [0.02, 0.08]) f.cyl(0.042, 0.042, 0.006, 8, x, y + h, z, 0x5a4434);
}
/** Caisse de bois */
function crate(f: Fr, x: number, y: number, z: number, s = 0.09, ry = 0) {
  f.box(s, s, s, x, y, z, C.wood, false, 0, ry); f.box(s + 0.004, 0.008, s + 0.004, x, y + s - 0.012, z, C.darkwood, false, 0, ry);
}
/** Conteneur : caisson et ses nervures, couleur `c`, le long de x (ou de z si `rz`) */
function container(f: Fr, x: number, y: number, z: number, c: number, along = 0) {
  const g = f.sub(x, z, along);
  g.box(0.3, 0.11, 0.12, 0, y, 0, c);
  for (let k = 0; k < 4; k++) g.box(0.004, 0.106, 0.122, -0.11 + k * 0.073, y + 0.002, 0, dk(c, 0.84));
  g.box(0.004, 0.1, 0.1, 0.152, y + 0.004, 0, dk(c, 0.7));
}
/** Réverbère : mât, lanterne (gaz, électricité ou néon) */
function lamp(f: Fr, x: number, z: number, h: number, kind: 'gas' | 'mast' | 'neon') {
  if (kind === 'gas') { f.cyl(0.006, 0.01, h, 6, x, 0, z, 0x2e3a3a); f.box(0.028, 0.034, 0.028, x, h, z, 0xffe0a0, true); f.cone(0.024, 0.02, 4, x, h + 0.034, z, 0x2e3a3a); return; }
  f.cyl(0.008, 0.012, h, 6, x, 0, z, kind === 'neon' ? 0xe8eef2 : 0x8a929c);
  f.box(0.1, 0.014, 0.03, x, h, z, kind === 'neon' ? 0xe8eef2 : 0x5a626c); f.box(0.09, 0.006, 0.024, x, h - 0.006, z, kind === 'neon' ? NEON : 0xfff1c9, kind === 'neon' ? 'neon' : true);
}

/** Antiquité */
function antique(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, Y0), crew = CREW[1], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const TRAV = 0xe6dcc6, MARBLE = 0xf0ebe0, BRONZE = 0x9a7a3a, wall = 0xc4a87e;
  quay(p, 0xd6c6a2, wall, TRAV, 10, false);
  // le feu du môle : socle carré, tour ronde, brasier de bronze
  const fz = JZ1 - 0.16;
  f.box(0.3, 0.26, 0.3, JX, 0, fz, TRAV); f.box(0.32, 0.03, 0.32, JX, 0.26, fz, wall);
  f.cyl(0.1, 0.12, 0.34, 10, JX, 0.29, fz, 0xe4d6b8);
  for (let k = 0; k < 4; k++) f.box(0.03, 0.06, 0.006, JX + Math.sin(k * PI / 2) * 0.105, 0.42, fz + Math.cos(k * PI / 2) * 0.105, 0x3a2e28, false, 0, k * PI / 2);
  f.cyl(0.115, 0.115, 0.025, 10, JX, 0.63, fz, wall); f.cyl(0.09, 0.05, 0.04, 8, JX, 0.655, fz, BRONZE);
  f.cone(0.065, 0.14, 6, JX, 0.69, fz, 0xff8a3a, true); f.cone(0.035, 0.09, 5, JX + 0.02, 0.72, fz - 0.01, 0xffe08a, true);
  K.smoke(...f.w(JX, 0.86, fz), 1);
  // l'horreum : enduit ocre, soubassement, portique de colonnes, toit de tuiles, trois portes, l'inscription
  const hx = -0.45, hz = -0.92, stucco = 0xead6b0;
  f.box(1.7, 0.48, 0.7, hx, 0, hz, stucco); f.box(1.72, 0.04, 0.72, hx, 0, hz, wall);
  tiledRoof(p, hx, Y0 + 0.48, hz, 1.76, 0.78, 0.22, C.terracotta, stucco, 0, 5, 0.03);
  f.box(1.8, 0.03, 0.32, hx, 0, hz + 0.5, TRAV);
  for (let k = 0; k < 7; k++) { const x = hx - 0.78 + k * 0.26; f.cyl(0.024, 0.028, 0.43, 8, x, 0.03, hz + 0.6, MARBLE); f.box(0.06, 0.02, 0.06, x, 0.46, hz + 0.6, MARBLE); }
  f.box(1.76, 0.05, 0.08, hx, 0.48, hz + 0.6, TRAV);
  f.add(new THREE.BoxGeometry(1.8, 0.02, 0.28).translate(0, 0, -0.14), hx, 0.53, hz + 0.64, C.terracotta, false, 0, -0.35);
  for (const x of [hx - 0.52, hx, hx + 0.52]) { f.box(0.22, 0.3, 0.014, x, 0, hz + 0.352, 0x6a4a34); f.box(0.004, 0.3, 0.016, x, 0, hz + 0.353, 0x4a3426); f.box(0.26, 0.03, 0.02, x, 0.3, hz + 0.352, TRAV); }
  f.box(0.5, 0.05, 0.006, hx, 0.4, hz + 0.356, 0xc8b48c);
  for (let k = 0; k < 7; k++) f.box(0.04, 0.012, 0.004, hx - 0.18 + k * 0.06, 0.418, hz + 0.36, 0x7a5a3a);
  // le bureau du port : petite maison à toit de tuiles, le scribe à sa table qui compte les amphores
  f.box(0.34, 0.28, 0.3, 1.05, 0, -1.0, stucco); tiledRoof(p, 1.05, Y0 + 0.28, -1.0, 0.38, 0.34, 0.12, C.terracotta, stucco, 0, 3, 0.02);
  f.box(0.08, 0.16, 0.006, 1.0, 0, -0.848, 0x6a4a34); f.box(0.05, 0.05, 0.006, 1.12, 0.14, -0.848, 0xffd890, true);
  f.box(0.16, 0.01, 0.08, 1.02, 0.08, -0.66, C.wood); for (const d of [-0.06, 0.06]) f.box(0.01, 0.08, 0.06, 1.02 + d, 0, -0.66, C.darkwood);
  f.box(0.05, 0.004, 0.04, 1.0, 0.09, -0.66, 0xe8dcb8);
  person(f, 1.02, -0.56, PI, 0xe8dcc0, { arms: 'front' });
  // la grue à roue de marche : bras en A haubanés, roue où marche un homme, filet d'amphores au-dessus du quai
  const gx = 0.55, gz = 0.92;
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.035, 0.98, 0.035), gx + s * 0.13, 0.47, gz - 0.1, C.wood, false, -s * 0.14, 0.32);
  f.box(0.3, 0.035, 0.035, gx, 0.88, gz + 0.06, C.darkwood);
  for (const ry of [0.25, -0.25]) f.box(0.5, 0.035, 0.05, gx, 0, gz - 0.12, C.darkwood, false, 0, ry);
  f.tube([gx, 0.9, gz + 0.06], [gx, 0.3, gz - 0.55], 0.003, 0x5a4636);
  f.tube([gx, 0.88, gz + 0.07], [gx, 0.52, gz + 0.07], 0.003, 0x5a4636);
  f.ball(0.075, gx, 0.45, gz + 0.07, 0x8a7a5a, false, 1, 0.9, 1);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; f.add(new THREE.CylinderGeometry(0.014, 0.006, 0.06, 5), gx + Math.cos(a) * 0.035, 0.44, gz + 0.07 + Math.sin(a) * 0.035, k % 2 ? C.terracotta : 0xc8865a); }
  for (const s of [-1, 1]) f.box(0.03, 0.34, 0.05, gx + s * 0.16, 0, gz - 0.55, C.darkwood);
  const wh = K.turn(f.w(gx, 0.2, gz - 0.55), [1, 0, 0], 0.7);
  wh.add(new THREE.TorusGeometry(0.18, 0.016, 4, 16).rotateY(PI / 2), 0, 0, 0, C.wood);
  wh.add(new THREE.TorusGeometry(0.18, 0.016, 4, 16).rotateY(PI / 2), 0.1, 0, 0, C.wood);
  for (let k = 0; k < 4; k++) wh.add(new THREE.BoxGeometry(0.012, 0.36, 0.012).rotateX((k * PI) / 4), 0.05, 0, 0, C.darkwood);
  person(f, gx, gz - 0.55, PI / 2, wear(2), { y: 0.03, arms: 'front' });
  // amphores, ballots, sacs, l'ancre de pierre, le rouleau de cordage ; le porteur d'amphore, les dockers
  amphorae(f, -0.98, 0.82, 9, 1); amphorae(f, -0.62, 0.92, 6, 2); amphorae(f, 0.1, 0.22, 6, 3); amphorae(f, 1.12, -0.32, 9, 4);
  for (const [x, z, ry, y] of [[0.95, 0.35, 0.2, 0], [1.08, 0.5, -0.3, 0], [1.0, 0.42, 0.1, 0.08]] as number[][]) bale(f, x, y, z, ry);
  for (const [x, z] of [[0.4, -0.25], [0.5, -0.2], [0.45, -0.32]]) f.ball(0.05, x, 0.04, z, 0xc8b08a, false, 1, 0.8, 1);
  f.box(0.12, 0.05, 0.18, -1.22, 0, 1.18, 0x8a8478); f.box(0.04, 0.05, 0.04, -1.22, 0.05, 1.18, 0x6a6458);
  for (const [r, y] of [[0.05, 0.004], [0.035, 0.03]]) f.add(new THREE.TorusGeometry(r, 0.014, 4, 10).rotateX(PI / 2), -1.0, y, 1.2, ROPE);
  person(f, -0.36, 0.98, 0.4, wear(0), { arms: 'up' }); f.ball(0.022, -0.36, 0.22, 0.98, C.terracotta, false, 1, 1.4, 1);
  person(f, 0.24, 0.62, 2.6, wear(1), { arms: 'front' }); bale(f, 0.22, 0.12, 0.6, 2.6);
  // l'étal sous son velum rayé, la marchande ; le char à bœuf chargé de jarres
  const sx = -0.95, sz = 0.2;
  for (const [dx, dz] of [[-0.2, -0.13], [0.2, -0.13], [-0.2, 0.13], [0.2, 0.13]]) f.box(0.014, 0.32, 0.014, sx + dx, 0, sz + dz, C.darkwood);
  for (let k = 0; k < 5; k++) f.add(new THREE.BoxGeometry(0.09, 0.008, 0.32), sx - 0.18 + k * 0.09, 0.33 + (k % 2) * 0.004, sz, k % 2 ? 0xf2e6d0 : 0xb8322c, false, 0.12);
  f.box(0.38, 0.02, 0.18, sx, 0.13, sz - 0.02, C.wood);
  for (const [dx, c] of [[-0.12, 0x6a8aa8], [0, 0xe0902a], [0.12, 0x8a4a8a]] as number[][]) { f.cyl(0.04, 0.03, 0.03, 8, sx + dx, 0.15, sz - 0.02, 0x9a7a52); f.ball(0.03, sx + dx, 0.18, sz - 0.02, c, false, 1, 0.6, 1); }
  person(f, sx, sz - 0.24, 0, 0x8a6a9a);
  { const g = f.sub(-0.2, -0.3, 0.3); g.box(0.24, 0.02, 0.14, 0, 0.07, 0, C.wood); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10).rotateX(PI / 2), -0.04, 0.05, s * 0.078, C.darkwood);
    amphorae(g, -0.08, -0.04, 6, 9); g.box(0.2, 0.01, 0.01, 0.2, 0.08, 0, C.darkwood); ox(g.sub(0.38, 0)); }
  // l'autel de Neptune au pied du môle : la statue au trident, l'autel où brûle l'offrande
  const nx = 0.98, nz = 1.12;
  f.box(0.16, 0.16, 0.16, nx, 0, nz, TRAV); f.box(0.19, 0.025, 0.19, nx, 0.16, nz, MARBLE);
  f.cyl(0.03, 0.04, 0.12, 8, nx, 0.185, nz, MARBLE); f.ball(0.04, nx, 0.33, nz, MARBLE, false, 1, 1.1, 1); f.ball(0.026, nx, 0.39, nz, MARBLE);
  f.box(0.008, 0.26, 0.008, nx + 0.05, 0.2, nz, BRONZE); f.box(0.042, 0.005, 0.005, nx + 0.05, 0.46, nz, BRONZE);
  for (const dx of [-0.018, 0, 0.018]) f.box(0.005, 0.03, 0.005, nx + 0.05 + dx, 0.46, nz, BRONZE);
  f.box(0.1, 0.08, 0.08, nx - 0.18, 0, nz - 0.02, MARBLE); f.cone(0.025, 0.05, 5, nx - 0.18, 0.08, nz - 0.02, 0xff8a3a, true); K.smoke(...f.w(nx - 0.18, 0.14, nz - 0.02), 0);
  // les filets qui sèchent, la barque tirée sur le quai ; les braseros et une lanterne pour la nuit
  for (const x of [-1.25, -0.85]) { for (const s of [-1, 1]) f.box(0.012, 0.26, 0.012, x + s * 0.17, 0, -0.25, C.darkwood); f.box(0.36, 0.012, 0.012, x, 0.26, -0.25, C.darkwood); f.box(0.32, 0.2, 0.006, x, 0.06, -0.25, 0x7a8a6a); }
  f.add(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 8, 1, false, PI / 2, PI).rotateX(PI / 2).rotateZ(PI), 0.2, 0.07, -0.05, 0x8a6040, false, 0, 0, 0.5);
  brazier(p, -0.05, 1.22); brazier(p, 0.75, 0.05); lantern(p, hx - 0.78, Y0 + 0.44, hz + 0.6); lantern(p, hx + 0.78, Y0 + 0.44, hz + 0.6);
  // seconde passe : olivier en jarre, chat, chien, un mendiant assis, des pigeons
  f.cyl(0.05, 0.04, 0.07, 8, -1.3, 0, -0.5, C.terracotta); f.cyl(0.008, 0.012, 0.12, 5, -1.3, 0.07, -0.5, 0x6a5040); f.ball(0.07, -1.3, 0.22, -0.5, 0x8aa070, false, 1, 0.8, 1);
  f.box(0.04, 0.025, 0.018, -0.6, 0, 0.5, 0x3a3030); f.box(0.06, 0.03, 0.025, 0.4, 0, 0.9, 0x9a7a52);
  for (let k = 0; k < 4; k++) f.ball(0.01, -0.1 + k * 0.04, 0.01, 0.4 + (k % 2) * 0.03, 0x9aa0a8);
}

/** Moyen Âge */
function medieval(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, Y0), crew = CREW[2], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const CREAM = 0xf0e2c4, TIMBER = 0x5a4434, roofc = [0x8a5a44, 0x6a6a78, 0xa86a4a][v], stone = 0x9a8a72;
  quay(p, 0xb8a890, stone, C.wood, 12, true);
  // la tour à feu du môle
  const fz = JZ1 - 0.13;
  f.cyl(0.12, 0.14, 0.5, 10, JX, 0, fz, 0xb8ae9c); for (const y of [0.15, 0.32]) f.cyl(0.124, 0.124, 0.01, 10, JX, y, fz, dk(0xb8ae9c, 0.8));
  for (let k = 0; k < 8; k++) f.box(0.04, 0.05, 0.04, JX + Math.cos(k * PI / 4) * 0.12, 0.5, fz + Math.sin(k * PI / 4) * 0.12, 0xb8ae9c);
  f.box(0.04, 0.07, 0.006, JX, 0.25, fz + 0.14, 0x2a2420);
  f.cone(0.06, 0.12, 6, JX, 0.5, fz, 0xff8a3a, true); f.cone(0.03, 0.08, 5, JX + 0.02, 0.53, fz, 0xffe08a, true); K.smoke(...f.w(JX, 0.66, fz), 0);
  // l'entrepôt à colombages : murs crème, pans de bois, encorbellement, lucarne de levage et sa poulie, deux portes
  const wx = -0.5, wz = -0.9;
  f.box(1.5, 0.26, 0.76, wx, 0, wz, stone); f.box(1.56, 0.26, 0.82, wx, 0.26, wz, CREAM);
  for (let k = 0; k <= 10; k++) f.box(0.02, 0.26, 0.006, wx - 0.75 + k * 0.15, 0.26, wz + 0.413, TIMBER);
  for (const y of [0.26, 0.5]) f.box(1.56, 0.02, 0.008, wx, y, wz + 0.414, TIMBER);
  for (let k = 0; k < 10; k++) f.box(0.006, 0.26, 0.006, wx - 0.675 + k * 0.15, 0.26, wz + 0.416, TIMBER, false, (k % 2 ? 0.5 : -0.5));
  tiledRoof(p, wx, Y0 + 0.52, wz, 1.64, 0.86, 0.34, roofc, CREAM, 0, 6, 0.03);
  f.box(0.22, 0.2, 0.16, wx, 0.66, wz + 0.36, CREAM); f.gable(0.26, 0.1, 0.2, wx, 0.86, wz + 0.36, roofc);
  f.box(0.1, 0.14, 0.006, wx, 0.68, wz + 0.442, 0x4a3426); f.box(0.014, 0.014, 0.2, wx, 0.84, wz + 0.5, TIMBER);
  f.tube([wx, 0.84, wz + 0.6], [wx, 0.4, wz + 0.6], 0.003, 0x5a4636);
  K.swing ? K.swing(f.w(wx, 0.4, wz + 0.6), [1, 0, 0], 0.12, 0.7).box(0.07, 0.06, 0.07, 0, -0.07, 0, 0xd9c4a0) : f.box(0.07, 0.06, 0.07, wx, 0.33, wz + 0.6, 0xd9c4a0);
  for (const x of [wx - 0.45, wx + 0.45]) { f.box(0.22, 0.22, 0.012, x, 0, wz + 0.386, C.door); f.box(0.004, 0.22, 0.014, x, 0, wz + 0.387, TIMBER); }
  for (const x of [wx - 0.62, wx - 0.2, wx + 0.2, wx + 0.62]) f.box(0.06, 0.07, 0.006, x, 0.34, wz + 0.418, 0xffd890, true);
  // le poids public : petite halle de pierre à arcades, la balance romaine pendue, le peseur
  const px = 0.95, pz = -0.95;
  f.box(0.48, 0.34, 0.4, px, 0, pz, 0xc8bca4); tiledRoof(p, px, Y0 + 0.34, pz, 0.54, 0.46, 0.16, roofc, 0xc8bca4, PI / 2, 4, 0.02);
  for (const dx of [-0.13, 0.13]) { f.box(0.16, 0.2, 0.006, px + dx, 0, pz + 0.202, 0x3a3028); f.add(new THREE.CylinderGeometry(0.08, 0.08, 0.008, 10, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), px + dx, 0.2, pz + 0.203, 0x3a3028); }
  f.box(0.3, 0.012, 0.012, px, 0.3, pz + 0.3, TIMBER); for (const s of [-1, 1]) f.box(0.012, 0.3, 0.012, px + s * 0.15, 0, pz + 0.3, TIMBER);
  f.tube([px - 0.06, 0.3, pz + 0.3], [px - 0.06, 0.18, pz + 0.3], 0.002, IRON); f.box(0.1, 0.006, 0.006, px - 0.06, 0.18, pz + 0.3, IRON); bale(f, px - 0.09, 0.08, pz + 0.3, 0);
  person(f, px + 0.08, pz + 0.36, PI, wear(1), { arms: 'one' });
  // la grue couverte à roue de marche, au bord du quai : cabane de planches qui pivote, roue intérieure, flèche au-dessus de l'eau
  const cx = 0.45, cz = 1.05;
  f.cyl(0.18, 0.2, 0.05, 10, cx, 0, cz, stone);
  const crane = K.turn(f.w(cx, 0.05, cz), [0, 1, 0], 0.12);
  const cf = new Fr(crane);
  cf.box(0.32, 0.36, 0.3, 0, 0, 0, 0x9a7452); for (let k = 0; k < 6; k++) cf.box(0.004, 0.36, 0.302, -0.15 + k * 0.06, 0, 0, dk(0x9a7452, 0.84));
  cf.gable(0.38, 0.16, 0.36, 0, 0.36, 0, roofc);
  cf.add(new THREE.BoxGeometry(0.05, 0.05, 0.8), 0, 0.56, 0.36, TIMBER, false, 0, -0.45);
  cf.tube([0, 0.73, 0.72], [0, 0.32, 0.72], 0.003, 0x5a4636); cf.box(0.08, 0.06, 0.08, 0, 0.26, 0.72, 0x9a6a44);
  cf.add(new THREE.TorusGeometry(0.15, 0.016, 4, 14).rotateY(PI / 2), 0.17, 0.17, 0, C.wood);
  person(f, cx - 0.32, cz - 0.15, 0.6, wear(0), { arms: 'front' });
  // tonneaux debout et couchés, ballots de laine, sacs, caisses ; le chariot et son cheval
  for (const [x, z] of [[0.05, 0.85], [0.15, 0.95], [0.1, 0.75], [-0.28, 0.85], [-0.36, 0.96]]) barrel(f, x, 0, z);
  for (let k = 0; k < 3; k++) barrel(f, -0.95, k === 2 ? 0.07 : 0, 0.75 + (k % 2) * 0.09 + (k === 2 ? 0.045 : 0), true);
  for (const [x, z, ry] of [[-0.8, 1.0, 0.2], [-0.66, 1.08, -0.3], [-0.72, 1.04, 0]] as number[][]) bale(f, x, ry === 0 ? 0.08 : 0, z, ry, 0xe8e0d0);
  for (const [x, z] of [[0.62, 0.25], [0.74, 0.3], [0.68, 0.2]]) crate(f, x, 0, z, 0.08, H(x * 10, 3));
  { const g = f.sub(-0.2, -0.1, -0.3); g.box(0.26, 0.02, 0.15, 0, 0.08, 0, C.wood); for (const s of [-1, 1]) { g.box(0.26, 0.04, 0.006, 0, 0.1, s * 0.075, C.darkwood); g.add(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 10).rotateX(PI / 2), -0.04, 0.055, s * 0.085, C.darkwood); }
    barrel(g, -0.06, 0.1, 0, true); barrel(g, 0.06, 0.1, 0, true); g.box(0.22, 0.01, 0.01, 0.24, 0.09, 0, C.darkwood);
    const hs = g.sub(0.38, 0), hide = 0x6a4a34; hs.box(0.14, 0.07, 0.06, 0, 0.06, 0, hide); hs.box(0.04, 0.06, 0.05, 0.08, 0.1, 0, hide); hs.box(0.05, 0.03, 0.04, 0.11, 0.12, 0, hide);
    for (const dx of [-0.05, 0.05]) for (const s of [-1, 1]) hs.box(0.016, 0.06, 0.016, dx, 0, s * 0.02, dk(hide, 0.8)); }
  // les poissonnières à leur étal, les filets qui sèchent, la barque retournée
  f.box(0.34, 0.02, 0.16, -1.0, 0.12, 0.25, C.wood); for (const [dx, dz] of [[-0.15, -0.06], [0.15, -0.06], [-0.15, 0.06], [0.15, 0.06]]) f.box(0.014, 0.12, 0.014, -1.0 + dx, 0, 0.25 + dz, C.darkwood);
  for (let k = 0; k < 5; k++) f.ball(0.02, -1.12 + k * 0.055, 0.15, 0.25, k % 2 ? 0xc8d4dc : 0xe8925a, false, 1.6, 0.6, 0.8);
  person(f, -1.0, 0.1, 0, 0x8a4a5a); person(f, -0.82, 0.42, -2.4, wear(3), { arms: 'one' });
  for (const x of [0.6, 1.1]) { for (const s of [-1, 1]) f.box(0.012, 0.28, 0.012, x + s * 0.2, 0, -0.25, C.darkwood); f.box(0.42, 0.012, 0.012, x, 0.28, -0.25, C.darkwood); f.box(0.38, 0.22, 0.006, x, 0.06, -0.25, 0x6a7a5a); }
  f.add(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 8, 1, false, PI / 2, PI).rotateX(PI / 2), 1.1, 0.0, 0.42, 0x8a6040, false, 0, 0, 0.3);
  // les torches le long du quai, une lanterne à la grue ; la croix de pierre des marins, le puits
  for (const x of [-1.1, -0.15, 0.95]) { f.cyl(0.012, 0.014, 0.32, 5, x, 0, 1.3, C.darkwood); f.cone(0.03, 0.06, 5, x, 0.32, 1.3, 0xff8a3a, true); }
  f.box(0.1, 0.06, 0.1, -1.25, 0, -0.45, 0xb8ae9c); f.box(0.03, 0.26, 0.03, -1.25, 0.06, -0.45, 0xb8ae9c); f.box(0.12, 0.03, 0.03, -1.25, 0.24, -0.45, 0xb8ae9c);
  f.cyl(0.08, 0.08, 0.1, 10, 0.25, 0, -0.35, 0x9a8a72); f.cyl(0.066, 0.066, 0.004, 10, 0.25, 0.1, -0.35, 0x5a7a90);
  for (const s of [-1, 1]) f.box(0.012, 0.22, 0.012, 0.25 + s * 0.08, 0.1, -0.35, C.darkwood); f.box(0.18, 0.012, 0.012, 0.25, 0.32, -0.35, C.darkwood);
  // seconde passe : mouettes, chat, sacs de sel, panier
  for (let k = 0; k < 3; k++) f.ball(0.012, 0.3 + k * 0.4, 0.008, 1.32, 0xf2f2ee, false, 1.6, 0.7, 1);
  f.box(0.04, 0.025, 0.018, 0.3, 0, 0.6, 0x3a3030);
  for (const [x, z] of [[0.92, 0.0], [1.0, 0.06]]) f.ball(0.05, x, 0.04, z, 0xe8e4dc, false, 1, 0.8, 1);
}

/** Âge industriel */
function industrial(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, Y0), crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const BRICK = 0xb4685c, BAND = 0xe2d8c4, wall = 0xb8b0a0;
  quay(p, 0xaaa49a, wall, 0xd8d0c0, 12, false);
  // le phare blanc et rouge du môle
  const fz = JZ1 - 0.12;
  f.cyl(0.09, 0.12, 0.7, 12, JX, 0, fz, C.white); for (const y of [0.16, 0.44]) f.cyl(0.11 - y * 0.03, 0.115 - y * 0.03, 0.12, 12, JX, y, fz, 0xd84a3e);
  f.cyl(0.1, 0.1, 0.02, 12, JX, 0.7, fz, 0x2a2a2e); f.cyl(0.06, 0.06, 0.1, 10, JX, 0.72, fz, 0xfff0b0, true); f.cone(0.08, 0.08, 10, JX, 0.82, fz, 0xd84a3e);
  // deux entrepôts de brique : bandeaux, portes de levage et leurs potences, fenêtres cintrées allumées, toits d'ardoise
  for (const [x, n] of [[-0.95, 0], [0.05, 1]] as number[][]) {
    f.box(0.85, 0.56, 0.75, x, 0, -0.95, BRICK);
    for (const y of [0.2, 0.42]) f.box(0.854, 0.016, 0.754, x, y, -0.95, BAND);
    tiledRoof(p, x, Y0 + 0.56, -0.95, 0.85, 0.79, 0.24, C.slate, BRICK, 0, 5, 0.03);
    f.box(0.24, 0.3, 0.012, x, 0, -0.568, 0x3f5a4a); f.box(0.14, 0.12, 0.012, x, 0.36, -0.568, 0x3f5a4a);
    f.box(0.012, 0.012, 0.14, x, 0.52, -0.52, IRON); f.tube([x, 0.52, -0.46], [x, 0.3, -0.46], 0.002, 0x2a2a2a);
    (K.swing ? K.swing(f.w(x, 0.3, -0.46), [1, 0, 0], 0.12, 0.6 + n * 0.2) : null)?.box(0.06, 0.05, 0.06, 0, -0.06, 0, 0xb48a5e);
    for (const s of [-1, 1]) { f.box(0.08, 0.12, 0.006, x + s * 0.28, 0.06, -0.568, 0xffd890, true); f.box(0.08, 0.1, 0.006, x + s * 0.28, 0.3, -0.568, 0xffd890, true); }
    f.box(0.42, 0.06, 0.01, x, 0.47, -0.565, 0x2c3e4a); for (let k = 0; k < 7; k++) f.box(0.03, 0.03, 0.004, x - 0.15 + k * 0.05, 0.485, -0.558, C.gold);
  }
  // la douane : façade crème, fronton et horloge, drapeau, perron
  const dx = 1.05, dz = -1.0;
  f.box(0.5, 0.42, 0.4, dx, 0, dz, 0xe8dcc4); tiledRoof(p, dx, Y0 + 0.42, dz, 0.54, 0.44, 0.16, C.slate, 0xe8dcc4, PI / 2, 4, 0.02);
  f.gable(0.24, 0.08, 0.04, dx, 0.42, dz + 0.21, 0xe8dcc4); f.cyl(0.035, 0.035, 0.01, 12, dx, 0.47, dz + 0.235, C.white, true); f.box(0.004, 0.024, 0.004, dx, 0.47, dz + 0.242, 0x2a2a2a);
  for (const s of [-1, 1]) f.box(0.07, 0.1, 0.006, dx + s * 0.15, 0.22, dz + 0.202, 0xffd890, true);
  f.box(0.1, 0.18, 0.006, dx, 0, dz + 0.202, 0x3f4a5a); f.box(0.24, 0.03, 0.08, dx, 0, dz + 0.24, 0xc8c0b0);
  f.cyl(0.005, 0.005, 0.4, 4, dx + 0.2, 0.58, dz, C.metal); (K.sway([...f.w(dx + 0.2, 0.92, dz)] as V3, [0, 1, 0], 0.45, 1.1)).box(0.12, 0.07, 0.004, 0.06, 0, 0, 0x2c4a8a);
  // la voie ferrée du quai, la locomotive de manœuvre qui fume, deux wagons ; la grue à vapeur qui pivote sur son socle
  for (const z of [0.95, 1.08]) f.box(2.9, 0.01, 0.016, 0, 0.002, z, 0x8a8e96);
  for (let k = 0; k < 20; k++) f.box(0.03, 0.006, 0.2, -1.42 + k * 0.148, 0, 1.015, C.darkwood);
  for (const [x, load] of [[-1.0, 0x2a2826], [-0.62, 0xb48a5e]] as number[][]) { f.box(0.32, 0.14, 0.16, x, 0.03, 1.015, 0x5a3a2e); f.box(0.3, 0.06, 0.14, x, 0.17, 1.015, load); for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 8).rotateZ(PI / 2), x + s * 0.1, 0.025, 1.085, 0x2a2a2e); }
  { const lx = -0.2, lz = 1.015; f.box(0.26, 0.11, 0.13, lx, 0.035, lz, 0x2a3a2e); f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10).rotateZ(PI / 2), lx + 0.03, 0.12, lz, 0x2a2a2e);
    f.box(0.08, 0.12, 0.13, lx - 0.1, 0.12, lz, 0x2a3a2e); f.box(0.1, 0.02, 0.15, lx - 0.1, 0.24, lz, 0x1e1e22); f.cyl(0.018, 0.024, 0.09, 8, lx + 0.1, 0.17, lz, 0x1e1e22); K.smoke(...f.w(lx + 0.1, 0.28, lz), 2);
    for (const d of [-0.08, 0.02, 0.1]) f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 10).rotateZ(PI / 2), lx + d, 0.03, lz + 0.07, 0xb8322c); }
  f.box(0.3, 0.05, 0.3, 0.55, 0, 1.0, 0x3c3c40);
  const cr = new Fr(K.turn(f.w(0.55, 0.05, 1.0), [0, 1, 0], 0.18));
  cr.box(0.24, 0.22, 0.24, 0, 0, 0, 0x2c3e6a); cr.box(0.26, 0.02, 0.26, 0, 0.22, 0, 0x2a2a2e); cr.cyl(0.025, 0.03, 0.18, 6, -0.06, 0.24, -0.06, 0x2a2a2e);
  cr.box(0.06, 0.06, 0.006, 0.06, 0.1, 0.122, 0xffd890, true);
  cr.add(new THREE.BoxGeometry(0.05, 0.05, 0.9), 0, 0.5, 0.4, 0xb8322c, false, 0, -0.55);
  cr.tube([0, 0.86, 0.78], [0, 0.42, 0.78], 0.003, 0x2a2a2e); cr.box(0.08, 0.06, 0.08, 0, 0.36, 0.78, 0x9a6a44);
  K.smoke(...f.w(0.49, 0.48, 0.94), 2);
  // caisses, sacs sur palettes, tonneaux, le tas de charbon et sa pelle, les grumes ; chariot de manutention
  for (const [x, z, r] of [[0.0, 0.45, 0], [-0.14, 0.4, 0.4], [-0.07, 0.56, 1], [-0.9, 0.4, 0.2], [-0.78, 0.52, 0.7]]) crate(f, x, 0, z, 0.1, r);
  crate(f, -0.07, 0.1, 0.47, 0.08, 0.3);
  for (const [x, z] of [[0.3, -0.25], [0.45, -0.22]]) { f.box(0.14, 0.02, 0.12, x, 0, z, 0x8a6448); for (let k = 0; k < 4; k++) f.ball(0.03, x - 0.03 + (k % 2) * 0.06, 0.04 + Math.floor(k / 2) * 0.035, z, 0xd9c4a0, false, 1.2, 0.75, 1); }
  for (const [x, z] of [[-0.5, 0.15], [-0.42, 0.22]]) barrel(f, x, 0, z);
  f.add(new THREE.ConeGeometry(0.2, 0.15, 8), 1.05, 0.075, 0.3, 0x2a2826);
  for (let k = 0; k < 4; k++) f.add(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6).rotateZ(PI / 2), -0.3, 0.022 + (k % 2) * 0.04, -0.2 + Math.floor(k / 2) * 0.05 + (k % 2) * 0.025, 0x9a7452);
  { const g = f.sub(0.7, -0.35, 0.4); g.box(0.16, 0.012, 0.1, 0, 0.04, 0, C.wood); g.box(0.012, 0.12, 0.1, -0.08, 0.04, 0, C.darkwood); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 8).rotateX(PI / 2), 0.04, 0.025, s * 0.055, IRON); crate(g, 0.01, 0.05, 0, 0.07); }
  // les becs de gaz, les dockers, le chef qui pointe sur son registre, un marin qui débarque son sac
  for (const x of [-0.92, 0.0, 0.92]) lamp(f, x, 1.3, 0.34, 'gas'); lamp(f, -0.4, -0.45, 0.34, 'gas');
  person(f, -0.72, 0.85, PI, wear(0), { arms: 'front' }); person(f, 0.3, 1.25, -1.2, wear(1), { arms: 'up' }); f.ball(0.03, 0.3, 0.22, 1.25, 0xd9c4a0, false, 1.2, 0.8, 1);
  person(f, 0.1, 0.3, PI * 0.8, wear(2), { arms: 'front' }); f.box(0.04, 0.05, 0.008, 0.08, 0.1, 0.27, 0xf2eee0);
  person(f, -0.3, 1.25, 0.3, 0x2a3a5a, { hat: 'cap', hatColor: 0xf2f2ee }); f.ball(0.035, -0.26, 0.04, 1.28, 0xd8d0b8, false, 1, 1.3, 1);
  // seconde passe : bancs de la douane, boîte à lettres, mouettes, un fiacre
  f.box(0.14, 0.012, 0.04, 0.78, 0.045, -0.7, C.wood); for (const d of [-0.05, 0.05]) f.box(0.01, 0.045, 0.03, 0.78 + d, 0, -0.7, IRON);
  f.box(0.04, 0.1, 0.03, 1.32, 0, -0.72, 0xb8322c);
  for (let k = 0; k < 3; k++) f.ball(0.012, -1.1 + k * 0.5, 0.008, 1.34, 0xf2f2ee, false, 1.6, 0.7, 1);
}

/** Âge moderne : le port à conteneurs */
function containers(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, Y0), crew = CREW[4], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const BLUE = [0x3c7fd8, 0xe8743a, 0x4fa860][v], wall = 0xb8b0a0;
  quay(p, 0xb8b4ac, wall, 0xd8d0c0, 12, false);
  for (let x = -1.05; x <= 1.06; x += 0.52) f.add(new THREE.TorusGeometry(0.045, 0.02, 5, 10), x, -0.1, 1.525, 0x2a2a2e);
  // le phare moderne : fût blanc, bande, lanterne
  const fz = JZ1 - 0.12;
  f.cyl(0.07, 0.09, 0.66, 10, JX, 0, fz, C.white); f.cyl(0.092, 0.092, 0.1, 10, JX, 0.3, fz, 0x4fa860);
  f.cyl(0.08, 0.08, 0.02, 10, JX, 0.66, fz, 0x2a2a2e); f.cyl(0.05, 0.05, 0.08, 10, JX, 0.68, fz, 0xbff0d0, true); f.cone(0.06, 0.06, 10, JX, 0.76, fz, 0x4fa860);
  // les piles de conteneurs, rangées par blocs, avec leurs allées
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const n = 1 + ((i * 7 + j * 3 + v) % 3);
    for (let k = 0; k < n; k++) container(f, -1.1 + j * 0.34, k * 0.112, -1.28 + i * 0.15 + (i > 1 ? 0.06 : 0), CONT[(i * 5 + j * 3 + k + v) % CONT.length]);
  }
  // le cavalier qui enjambe une pile, son conteneur pendu
  { const sx = 0.32, sz = -1.05;
    for (const s of [-1, 1]) for (const d of [-1, 1]) f.box(0.02, 0.42, 0.02, sx + s * 0.17, 0, sz + d * 0.1, 0xe8b02a);
    for (const s of [-1, 1]) f.box(0.36, 0.03, 0.03, sx, 0.42, sz + s * 0.1, 0xe8b02a);
    f.box(0.08, 0.06, 0.08, sx + 0.12, 0.45, sz, 0xe8b02a); f.box(0.06, 0.04, 0.06, sx + 0.12, 0.46, sz + 0.042, 0x9fc4dc);
    container(f, sx, 0.22, sz, CONT[2]); for (const s of [-1, 1]) for (const d of [-1, 1]) f.cyl(0.02, 0.02, 0.02, 6, sx + s * 0.17, 0, sz + d * 0.1, 0x2a2a2e); }
  // le portique de quai au-dessus de l'eau : quatre jambes, poutre en porte-à-faux, chariot, cabine, conteneur pendu
  const gx0 = -0.62, gx1 = 0.0;
  for (const x of [gx0, gx1]) { for (const z of [0.78, 1.32]) f.box(0.05, 1.1, 0.05, x, 0, z, BLUE); beam(p, f.w(x, 0, 0.78), f.w(x, 0.9, 1.32), 0.016, BLUE); f.box(0.06, 0.06, 0.62, x, 1.08, 1.05, BLUE); }
  f.box(0.04, 0.04, 0.05, gx0 - 0.03, 0, 0.78, 0x2a2a2e);
  for (const x of [gx0, gx1]) f.box(0.07, 0.06, 1.7, x, 1.14, 1.45, BLUE);
  f.box(0.68, 0.06, 0.06, (gx0 + gx1) / 2, 1.14, 0.62, BLUE); f.box(0.68, 0.08, 0.1, (gx0 + gx1) / 2, 1.14, 1.3, BLUE);
  for (const x of [gx0, gx1]) beam(p, f.w(x, 1.2, 0.62), f.w(x, 1.42, 1.05), 0.012, BLUE), beam(p, f.w(x, 1.42, 1.05), f.w(x, 1.2, 2.25), 0.01, BLUE);
  for (const x of [gx0, gx1]) f.box(0.03, 0.24, 0.03, x, 1.18, 1.05, BLUE);
  const tz = 1.9, tx = (gx0 + gx1) / 2;
  f.box(0.66, 0.06, 0.14, tx, 1.08, tz, 0xf2c23a); f.box(0.1, 0.08, 0.1, tx + 0.18, 1.0, tz - 0.1, 0x9fc4dc);
  f.tube([tx, 1.08, tz], [tx, 0.62, tz], 0.003, 0x2a2a2e); f.box(0.32, 0.02, 0.13, tx, 0.62, tz, 0xf2c23a); container(f, tx, 0.5, tz, CONT[(v + 1) % CONT.length]);
  for (const x of [gx0, gx1]) f.box(0.02, 0.02, 0.02, x, 1.2, 2.28, 0xff4a3a, true);
  // la grue mobile qui pivote, les camions qui attendent leur conteneur, le chariot élévateur
  f.box(0.36, 0.06, 0.36, 0.75, 0, 0.6, 0x3c3c40);
  const mc = new Fr(K.turn(f.w(0.75, 0.06, 0.6), [0, 1, 0], 0.22));
  mc.box(0.22, 0.16, 0.22, 0, 0, 0, 0xf2c23a); mc.box(0.1, 0.12, 0.1, 0.06, 0.16, -0.06, 0x9fc4dc);
  mc.add(new THREE.BoxGeometry(0.035, 0.035, 1.0), 0, 0.5, 0.42, 0xf2c23a, false, 0, -0.7); mc.tube([0, 0.86, 0.82], [0, 0.5, 0.82], 0.003, 0x2a2a2e);
  for (const [x, z, c] of [[0.6, -0.15, 0x3a6ab8], [0.25, 0.3, 0xd84a3e], [-0.4, 0.35, 0xf2f2ee]] as number[][]) {
    const g = f.sub(x, z, PI / 2); g.box(0.12, 0.12, 0.12, 0.16, 0, 0, c); g.box(0.124, 0.04, 0.124, 0.16, 0.08, 0, 0x2a3a4a);
    g.box(0.3, 0.03, 0.11, -0.06, 0.03, 0, 0x3c3c40); container(g, -0.06, 0.06, 0, CONT[(x * 10 + 9) & 7]);
    for (const dx of [0.18, -0.02, -0.16]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 8).rotateX(PI / 2), dx, 0.028, s * 0.058, 0x2a2a2e);
  }
  { const g = f.sub(-1.05, 0.55, 0.6); g.box(0.12, 0.08, 0.08, 0, 0.02, 0, 0xf2c23a); g.box(0.008, 0.18, 0.06, 0.07, 0.02, 0, 0x3a3a3e); g.box(0.06, 0.006, 0.06, 0.1, 0.03, 0, 0x3a3a3e); g.box(0.07, 0.06, 0.06, -0.01, 0.1, 0, 0x2a3a4a); crate(g, 0.11, 0.04, 0, 0.06); }
  // la capitainerie : tour blanche, vigie vitrée allumée, radar qui tourne, mât de pavillons
  const hx = 1.12, hz = -0.62;
  f.box(0.34, 0.5, 0.34, hx, 0, hz, 0xf4f2ee); for (const y of [0.16, 0.33]) f.box(0.346, 0.06, 0.346, hx, y, hz, 0x9fc4dc, true);
  f.box(0.4, 0.12, 0.4, hx, 0.5, hz, 0x9fc4dc, true); f.box(0.42, 0.02, 0.42, hx, 0.62, hz, 0x3a6ab8);
  f.cyl(0.008, 0.008, 0.08, 4, hx, 0.64, hz, IRON); new Fr(K.turn(f.w(hx, 0.72, hz), [0, 1, 0], 1.6)).box(0.18, 0.02, 0.02, 0, 0, 0, 0xe8eef2);
  f.box(0.08, 0.14, 0.006, hx - 0.08, 0, hz + 0.172, 0x2a3a4a);
  person(f, hx + 0.06, hz + 0.02, PI, 0x2a3a5a, { y: 0.5, hat: 'none' });
  // la clôture et la guérite, les mâts d'éclairage ; les dockers en gilet, un contrôleur à la tablette
  for (let k = 0; k < 14; k++) f.box(0.006, 0.12, 0.006, -1.42 + k * 0.08, 0, -0.32, 0x8a929c); f.box(1.1, 0.006, 0.006, -0.9, 0.11, -0.32, 0x8a929c);
  f.box(0.12, 0.16, 0.12, -0.25, 0, -0.3, 0xf4f2ee); f.box(0.124, 0.05, 0.124, -0.25, 0.08, -0.3, 0x9fc4dc, true); f.box(0.2, 0.012, 0.012, -0.12, 0.1, -0.3, 0xd84a3e);
  for (const [x, z] of [[-1.3, 0.5], [0.4, -0.2]]) { lamp(f, x, z, 0.9, 'mast'); f.box(0.12, 0.016, 0.03, x, 0.9, z + 0.03, 0xfff1c9, true); }
  for (const x of [-0.92, 0.92]) lamp(f, x, 1.3, 0.34, 'mast');
  for (const [x, z, r, a] of [[-0.25, 1.15, 0, 'front'], [0.32, 0.72, 2.4, 'one'], [-0.7, 0.4, -1.2, 'front'], [1.0, 1.25, PI, 'up']] as [number, number, number, 'front'][]) person(f, x, z, r, wear((x * 10) & 3), { arms: a, hat: 'helmet', hatColor: 0xf2f2ee });
  // seconde passe : plots de béton, cônes, conteneur frigorifique et ses câbles, bouées
  for (let k = 0; k < 5; k++) f.box(0.05, 0.04, 0.05, -1.35 + k * 0.1, 0, 0.12, 0xc8c4bc);
  for (const [x, z] of [[0.15, 0.55], [0.2, 0.62], [0.1, 0.62]]) { f.cone(0.016, 0.05, 6, x, 0, z, 0xf28a3c); f.box(0.03, 0.004, 0.03, x, 0, z, 0x2a2a2e); }
  container(f, -1.15, 0, 0.85, 0xf2f2ee); f.box(0.04, 0.06, 0.004, -1.06, 0.03, 0.912, 0x7af07a, true);
  for (const x of [-1.32, 0.9]) f.add(new THREE.TorusGeometry(0.035, 0.012, 5, 12), x, 0.12, 1.36, 0xd84a3e);
}

/** Futur : le port automatisé */
function automated(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p, 0, 0, 0, 1, Y0), tint = [NEON, 0x7af07a, 0xc08af0][v], W = 0xeef0f2, wall = 0xc4c8cc;
  quay(p, 0xd4d6d8, wall, 0xe8eaec, 12, false);
  for (const z of [0.5, 0.78]) f.box(2.8, 0.004, 0.012, 0, 0.002, z, tint, 'neon');
  f.box(0.012, 0.004, 1.0, 0.45, 0.002, 0.15, tint, 'neon');
  // le feu du môle : fût fin cerclé de lumière
  const fz = JZ1 - 0.12;
  f.cyl(0.04, 0.07, 0.9, 10, JX, 0, fz, W); for (const y of [0.25, 0.5, 0.75]) f.cyl(0.06 - y * 0.03, 0.06 - y * 0.03, 0.014, 10, JX, y, fz, tint, 'neon');
  f.ball(0.05, JX, 0.94, fz, 0xbff0ff, true); f.cyl(0.004, 0.004, 0.12, 4, JX, 0.98, fz, 0x9aa3ad);
  // le parc à conteneurs sous son portique d'empilage automatique, qui roule sur ses deux rails
  for (const x of [-1.35, -0.05]) f.box(0.02, 0.01, 1.1, x, 0, -0.92, 0x9aa3ad);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 1 + ((i * 3 + j * 5 + v) % 3); k++) container(f, -1.18 + j * 0.3, k * 0.112, -1.32 + i * 0.15 + (i > 1 ? 0.06 : 0), CONT[(i * 3 + j * 7 + k) % CONT.length]);
  { const gz = -0.95; for (const x of [-1.35, -0.05]) for (const d of [-1, 1]) f.box(0.03, 0.5, 0.03, x, 0, gz + d * 0.08, W);
    f.box(1.34, 0.04, 0.2, -0.7, 0.5, gz, W); f.box(1.34, 0.012, 0.204, -0.7, 0.5, gz, tint, 'neon');
    f.box(0.12, 0.05, 0.16, -0.5, 0.44, gz, 0x3a3f48); f.tube([-0.5, 0.44, gz], [-0.5, 0.36, gz], 0.003, 0x2a2a2a); container(f, -0.5, 0.25, gz, CONT[1]); }
  // le portique de quai blanc et ses néons, son chariot automatique au-dessus de l'eau
  const gx0 = 0.05, gx1 = 0.62;
  for (const x of [gx0, gx1]) { for (const z of [0.82, 1.32]) f.box(0.05, 1.15, 0.05, x, 0, z, W); f.box(0.06, 0.06, 0.56, x, 1.12, 1.07, W); f.box(0.07, 0.06, 1.75, x, 1.18, 1.5, W); f.box(0.072, 0.012, 1.75, x, 1.24, 1.5, tint, 'neon'); }
  f.box(0.64, 0.06, 0.06, (gx0 + gx1) / 2, 1.18, 0.66, W);
  for (const x of [gx0, gx1]) beam(p, f.w(x, 1.24, 0.66), f.w(x, 1.46, 1.07), 0.012, W), beam(p, f.w(x, 1.46, 1.07), f.w(x, 1.24, 2.3), 0.01, W);
  const tx = (gx0 + gx1) / 2, tz = 1.95;
  f.box(0.6, 0.06, 0.14, tx, 1.12, tz, 0x3a3f48); f.box(0.6, 0.01, 0.144, tx, 1.12, tz, tint, 'neon');
  f.tube([tx, 1.12, tz], [tx, 0.64, tz], 0.003, 0x2a2a2e); f.box(0.32, 0.02, 0.13, tx, 0.64, tz, 0x3a3f48); container(f, tx, 0.52, tz, CONT[(v + 4) % CONT.length]);
  // les navettes autonomes qui portent les conteneurs, sur leurs pistes de lumière
  const agv = (x: number, z: number, ry: number, load: number | null) => {
    const g = f.sub(x, z, ry); g.box(0.34, 0.04, 0.14, 0, 0.012, 0, W); g.box(0.344, 0.008, 0.144, 0, 0.012, 0, tint, 'neon');
    for (const dx of [-0.12, 0.12]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8).rotateX(PI / 2), dx, 0.02, s * 0.066, 0x2a2a2e);
    if (load !== null) container(g, 0, 0.052, 0, load);
  };
  agv(-0.6, 0.5, 0, CONT[3 + v]); agv(0.95, 0.78, 0, CONT[5]); agv(0.3, 0.5, 0, null); agv(0.45, 0.05, PI / 2, CONT[0]);
  // la tour de contrôle : fût blanc, salle vitrée allumée, toit solaire et son anneau de lumière, l'opérateur
  const cx = 1.08, cz = -0.9;
  f.cyl(0.07, 0.09, 0.6, 10, cx, 0, cz, W);
  f.cyl(0.2, 0.12, 0.05, 12, cx, 0.6, cz, W); f.cyl(0.19, 0.19, 0.12, 12, cx, 0.65, cz, 0xbfe8f4, true);
  person(f, cx, cz + 0.06, PI * 0.2, W, { y: 0.65, arms: 'front', hat: 'none' });
  f.cyl(0.21, 0.21, 0.016, 12, cx, 0.77, cz, 0x1f3a6a); f.cyl(0.212, 0.212, 0.006, 12, cx, 0.786, cz, tint, 'neon');
  f.cyl(0.004, 0.004, 0.16, 4, cx, 0.79, cz, 0x9aa3ad); f.box(0.014, 0.014, 0.014, cx, 0.95, cz, 0xff4a3a, true);
  // les drones d'inspection qui tournent au-dessus du parc, le bras robot qui saisit les verrous des conteneurs
  for (const [x, z, sp] of [[-0.6, -0.9, 0.7], [0.35, 1.0, -0.9]] as number[][]) {
    const d = new Fr(K.turn(f.w(x, 0.85, z), [0, 1, 0], sp)); d.box(0.05, 0.014, 0.05, 0.3, 0, 0, 0x3a3f48); d.box(0.016, 0.01, 0.016, 0.3, -0.012, 0, 0xbff0ff, true);
    for (const [u, w] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]]) d.cyl(0.018, 0.018, 0.003, 8, 0.3 + u, 0.012, w, 0x9aa3ad);
  }
  f.cyl(0.05, 0.06, 0.04, 10, 0.95, 0, 0.32, 0x3a3f48);
  const arm = new Fr(K.turn(f.w(0.95, 0.04, 0.32), [0, 1, 0], 0.5));
  arm.cyl(0.035, 0.04, 0.05, 10, 0, 0, 0, 0xf2b21a);
  arm.add(new THREE.BoxGeometry(0.03, 0.2, 0.04).translate(0, 0.1, 0).rotateZ(-0.5), 0, 0.05, 0, 0xf2b21a);
  arm.add(new THREE.BoxGeometry(0.025, 0.16, 0.03).translate(0, 0.08, 0).rotateZ(1.6), 0.1, 0.22, 0, 0xf2b21a);
  arm.box(0.05, 0.03, 0.05, 0.26, 0.19, 0, 0x3a3f48); arm.box(0.02, 0.01, 0.02, 0.26, 0.18, 0, tint, 'neon');
  // l'aire de recharge sous sa canopée solaire, les camions électriques ; un mur végétal, deux techniciens et leur tablette
  for (const x of [-1.3, -0.7]) f.box(0.016, 0.22, 0.016, x, 0, 0.2, 0xc4cad2);
  f.add(new THREE.BoxGeometry(0.68, 0.012, 0.3), -1.0, 0.22, 0.18, 0x1f3a6a, false, 0.1);
  for (const x of [-1.2, -0.8]) { f.box(0.04, 0.1, 0.03, x, 0, 0.05, W); f.box(0.03, 0.03, 0.004, x, 0.06, 0.066, 0x7af07a, 'neon');
    const g = f.sub(x, 0.22, PI / 2); g.box(0.1, 0.1, 0.12, 0.12, 0, 0, W); g.box(0.104, 0.04, 0.124, 0.12, 0.06, 0, 0x2a3a4a); g.box(0.22, 0.03, 0.11, -0.06, 0.03, 0, 0x3a3f48);
    for (const dx of [0.14, -0.12]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 8).rotateX(PI / 2), dx, 0.026, s * 0.058, 0x2a2a2e); }
  f.box(0.6, 0.24, 0.04, 0.95, 0, -0.42, 0x5a8a48); for (let i = 0; i < 12; i++) f.ball(0.03, 0.7 + (i % 6) * 0.1, 0.05 + Math.floor(i / 6) * 0.1, -0.395, LEAF, false, 1, 1, 0.5);
  person(f, 0.2, 0.25, PI * 0.8, W, { arms: 'front', hat: 'helmet', hatColor: tint });
  person(f, -0.2, 1.2, 0.3, 0x3a5a8a, { arms: 'one', hat: 'helmet', hatColor: W });
  for (const x of [-0.92, 0.92]) lamp(f, x, 1.3, 0.36, 'neon'); lamp(f, -0.2, -0.2, 0.5, 'neon');
  // seconde passe : bornes lumineuses le long du quai, bacs plantés, bouées
  for (let k = 0; k < 6; k++) { f.cyl(0.014, 0.014, 0.05, 6, -1.3 + k * 0.48, 0, 1.22, W); f.cyl(0.015, 0.015, 0.01, 6, -1.3 + k * 0.48, 0.05, 1.22, tint, 'neon'); }
  for (const x of [0.75, 1.3]) { f.box(0.12, 0.05, 0.12, x, 0, 0.0, W); f.ball(0.05, x, 0.08, 0.0, LEAF, false, 1, 0.8, 1); }
}

/** Bœuf (repris de maquette.ts pour un char vu de côté) */
function ox(f: Fr) {
  const hide = 0xc8b8a0;
  f.box(0.14, 0.07, 0.07, -0.02, 0.06, 0, hide); f.box(0.05, 0.05, 0.05, 0.08, 0.09, 0, hide);
  for (const s of [-1, 1]) for (const dx of [-0.07, 0.03]) f.box(0.016, 0.05, 0.016, dx, 0.012, s * 0.025, dk(hide, 0.8));
  for (const s of [-1, 1]) f.box(0.006, 0.03, 0.006, 0.08, 0.14, s * 0.025, 0xe8e0c8, false, -s * 0.4);
}

/** Version de loin : terre-plein, murs, môle et son feu, les grandes masses de l'âge */
function far(q: Parts, age: number) {
  const f = new Fr(q, 0, 0, 0, 1, Y0);
  const ground = [0, 0xd6c6a2, 0xb8a890, 0xaaa49a, 0xb8b4ac, 0xd4d6d8][age], wall = [0, 0xc4a87e, 0x9a8a72, 0xb8b0a0, 0xb8b0a0, 0xc4c8cc][age];
  q.box(2.96, 0.02, 2.96, 0, 0, 0, ground);
  q.box(2.96, 1.3, 0.1, 0, -1.28, 1.45, wall);
  for (const s of [-1, 1]) q.box(0.08, 1.3, 2.96, s * 1.44, -1.28, 0, wall);
  q.box(2.96, 1.3, 0.08, 0, -1.28, -1.44, wall);
  q.box(0.3, 1.32, JZ1 - JZ0, JX, -1.3, (JZ0 + JZ1) / 2, wall);
  const fz = JZ1 - 0.13;
  f.cyl(0.1, 0.12, age >= 5 ? 0.9 : 0.7, 6, JX, 0, fz, age === 2 ? 0xb8ae9c : C.white);
  if (age === 1) { f.box(1.7, 0.48, 0.7, -0.45, 0, -0.92, 0xead6b0); f.gable(1.76, 0.22, 0.78, -0.45, 0.48, -0.92, C.terracotta); f.box(0.34, 0.28, 0.3, 1.05, 0, -1.0, 0xead6b0); f.box(0.3, 0.9, 0.3, 0.55, 0, 0.85, C.wood); }
  else if (age === 2) { f.box(1.56, 0.52, 0.82, -0.5, 0, -0.9, 0xf0e2c4); f.gable(1.64, 0.34, 0.86, -0.5, 0.52, -0.9, 0x8a5a44); f.box(0.48, 0.34, 0.4, 0.95, 0, -0.95, 0xc8bca4); f.box(0.32, 0.52, 0.3, 0.45, 0.05, 1.05, 0x9a7452); }
  else if (age === 3) { for (const x of [-0.95, 0.05]) { f.box(0.85, 0.56, 0.75, x, 0, -0.95, 0xb4685c); f.gable(0.85, 0.24, 0.79, x, 0.56, -0.95, C.slate); } f.box(0.5, 0.42, 0.4, 1.05, 0, -1.0, 0xe8dcc4); f.box(0.24, 0.6, 0.24, 0.55, 0.05, 1.0, 0x2c3e6a); f.box(1.2, 0.2, 0.16, -0.6, 0.03, 1.015, 0x5a3a2e); }
  else {
    f.box(1.36, age === 4 ? 0.3 : 0.28, 0.66, -0.6, 0, -1.02, age === 4 ? 0x3c7fd8 : 0xd84a3e);
    const gc = age === 4 ? 0x3c7fd8 : 0xeef0f2, gx0 = age === 4 ? -0.62 : 0.05, gx1 = age === 4 ? 0.0 : 0.62;
    for (const x of [gx0, gx1]) { f.box(0.05, 1.15, 0.55, x, 0, 1.05, gc); f.box(0.07, 0.06, 1.7, x, 1.15, 1.45, gc); }
    f.box(0.36, age === 4 ? 0.62 : 0.78, 0.36, age === 4 ? 1.12 : 1.08, 0, age === 4 ? -0.62 : -0.9, 0xf4f2ee);
  }
}

/** Le grand port (3 × 3), âge 1 à 5, et sa version de loin si le kit la prend */
export function harborModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3, a = Math.max(1, Math.min(5, age));
  [antique, antique, medieval, industrial, containers, automated][a](p, K, vv);
  if (K.far) far(K.far(), a);
}
