import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, ROPE, H, dk, tiledRoof, mason, lantern, brazier, ox, CREW } from './maquette';
import { TEAM_FLAG, TEAM_A } from './teamPaint';

/**
 * Le comptoir (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 1b, 22 déc. 2026), de -1 à 1, façade vers +z.
 * Notre maison de commerce chez le peuple allié : on y vend nos matériaux contre de l'or. Au fond l'entrepôt, devant la table
 * du changeur, sa balance et ses piles d'or (l'âme de l'ancien modèle), à droite les marchandises et l'attelage qui les livre,
 * le mât à notre pavillon.
 * - Moyen Âge : l'entrepôt à colombages sur arcades de pierre, la poutre de levage d'où pend un ballot, la grande romaine
 *   qui pèse un sac, la charrette à bœuf qu'on décharge, le coffre ferré et son garde.
 * - Âge industriel : l'entrepôt de brique, son clocheton à horloge, la potence de fonte et sa caisse, le bureau du changeur
 *   sous sa marquise, le coffre-fort, le fardier et son cheval, le tonnelier, le poteau du télégraphe.
 * - Âge moderne : l'immeuble de négoce vitré, le tableau lumineux des cours, l'enseigne qui tourne, le fourgon blindé qu'on
 *   charge de lingots, le parc à conteneurs et son portique.
 * - Âge futuriste : la bourse d'échanges, sa verrière courbe et sa tour, le globe de lumière qui tourne sur la place, la
 *   chambre forte de verre et ses lingots, les écrans qui flottent, le drone cargo, la capsule de livraison.
 */
const GOLD = 0xe8c66a, GOLD2 = 0xf2d27a, SACK = 0xd9c4a0, STAVE = 0x8a5a3a, CRATE = 0xb48a5e, LIT = 0xffd890;
const CLOTH = [0xc84a3a, 0x3a7aa8, 0xe8b84a, 0x6a9a5a];
const AWN = [[0x2f5f9a, GOLD2], [0x9a3a3a, 0xf2e8d0], [0x3a7a4a, 0xf2e8d0]];

/** Sac de grain ou d'épices, noué */
function sack(f: Fr, x: number, z: number, c = SACK, y = 0) { f.ball(0.05, x, y + 0.04, z, c, false, 1, 0.8, 1); f.box(0.024, 0.016, 0.024, x, y + 0.074, z, dk(c, 0.8)); }
/** Tonneau debout, cerclé */
function barrel(f: Fr, x: number, z: number, c = STAVE, y = 0) {
  f.cyl(0.04, 0.04, 0.1, 8, x, y, z, c);
  for (const h of [0.014, 0.08]) f.cyl(0.043, 0.043, 0.008, 8, x, y + h, z, 0x4a3a2c);
}
/** Caisse clouée (couvercle plus sombre) */
function crate(f: Fr, x: number, y: number, z: number, s = 0.09, ry = 0, c = CRATE) {
  f.box(s, s * 0.8, s, x, y, z, c, false, 0, ry);
  f.box(s + 0.004, 0.01, s + 0.004, x, y + s * 0.8 - 0.006, z, dk(c, 0.78), false, 0, ry);
}
/** Amphore ou jarre d'huile */
function amphora(f: Fr, x: number, z: number, c: number) {
  f.cyl(0.028, 0.02, 0.08, 7, x, 0, z, c); f.ball(0.036, x, 0.07, z, c); f.cyl(0.011, 0.016, 0.035, 6, x, 0.1, z, dk(c, 0.85));
}
/** Piles de pièces d'or sur un plateau (hauteurs variées) */
function coins(f: Fr, x: number, y: number, z: number, seed: number) {
  for (const [dx, dz, n] of [[0, 0, 4], [0.04, 0.03, 6], [0.07, -0.02, 3], [0.03, -0.04, 2]] as [number, number, number][])
    for (let k = 0; k < n; k++) f.cyl(0.014, 0.014, 0.006, 7, x + dx, y + k * 0.0065, z + dz, (k + seed) % 2 ? GOLD2 : GOLD);
}
/** La balance du changeur : pied, fléau, deux plateaux (en or ou en laiton) */
function scales(f: Fr, x: number, y: number, z: number, c = GOLD) {
  f.cyl(0.004, 0.008, 0.1, 5, x, y, z, c); f.box(0.12, 0.006, 0.006, x, y + 0.1, z, c);
  for (const s of [-1, 1]) { f.box(0.002, 0.04, 0.002, x + s * 0.056, y + 0.06, z, 0x6a5a3a); f.cyl(0.024, 0.018, 0.006, 8, x + s * 0.056, y + 0.056, z, c); }
}
/** Mât et pavillon à nos couleurs (immobile : une pièce qui flotte coûte au processeur à chaque image) */
function flagMast(f: Fr, x: number, z: number, h: number, pole: number) {
  f.cyl(0.01, 0.014, h, 6, x, 0, z, pole); f.ball(0.016, x, h + 0.01, z, GOLD);
  f.box(0.004, 0.13, 0.22, x, h - 0.15, z + 0.11, TEAM_FLAG);
}
/** Cheval de trait, tourné vers +x local */
function horse(f: Fr, hide: number) {
  f.box(0.13, 0.06, 0.055, 0, 0.06, 0, hide); f.box(0.035, 0.06, 0.04, 0.075, 0.09, 0, hide); f.box(0.05, 0.025, 0.032, 0.1, 0.13, 0, hide);
  f.box(0.012, 0.05, 0.034, 0.065, 0.12, 0, dk(hide, 0.6));
  for (const dx of [-0.05, 0.05]) for (const s of [-1, 1]) f.box(0.014, 0.06, 0.014, dx, 0, s * 0.018, dk(hide, 0.8));
  f.box(0.01, 0.04, 0.012, -0.07, 0.07, 0, dk(hide, 0.5));
}
/** Pavés d'une cour, de (x0, z0) à (x1, z1), en dalles de taille `s` aux teintes un peu différentes */
function paving(f: Fr, x0: number, z0: number, x1: number, z1: number, s: number, c: number, seed: number) {
  const nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) f.box(s - 0.008, 0.006, s - 0.008, x0 + (i + 0.5) * s, -0.004, z0 + (j + 0.5) * s, dk(c, 0.88 + H(i + seed, j) * 0.14));
}
/** Touffes d'herbe et buissons du bord de parcelle (devant et sur les côtés seulement) */
function edge(f: Fr, seed: number) {
  for (let i = 0; i < 14; i++) {
    const a = H(i, seed) * PI * 2, r = 0.9 + H(i, seed + 1) * 0.06, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) > 0.96 || Math.abs(z) > 0.96 || z < -0.3) continue;
    f.cone(0.02, 0.045, 4, x, 0, z, i % 2 ? GRASS : GRASSD);
  }
}

/** Moyen Âge : le comptoir à colombages */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[2], wear = (i: number) => crew.body[(i + v) % crew.body.length], [A1, A2] = AWN[v];
  const ROOF = [0x9a5a44, 0x8a6a50, C.slate][v];
  // la cour pavée devant l'entrepôt, la terre battue ailleurs
  paving(f, -0.96, -0.36, 0.32, 0.6, 0.16, 0xb8a890, 3 + v);
  for (let i = 0; i < 6; i++) f.cyl(0.08 + H(i, 7) * 0.06, 0.1 + H(i, 7) * 0.06, 0.003, 7, 0.4 + H(i, 8) * 0.5, -0.008, -0.2 + H(i, 9) * 1.0, dk(C.dirt, 0.92 + H(i, 10) * 0.1));
  // l'entrepôt : arcades de pierre au rez-de-chaussée, étage crème à pans de bois, toit de tuiles
  const wx = -0.32, wz = -0.66, W = 1.3, D = 0.56, G = 0.18, HH = 0.44, zf = wz + D / 2;
  f.box(W, G, D, wx, 0, wz, C.darkstone);
  f.box(W, HH - G, D, wx, G, wz, C.cream);
  for (let i = 0; i < 4; i++) {
    const x = wx - W / 2 + 0.16 + i * 0.33;
    f.box(0.2, 0.12, 0.006, x, 0, zf + 0.002, 0x3a3028);
    f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.006, 8, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), x, 0.12, zf + 0.002, 0x3a3028, false, PI / 2);
    f.add(new THREE.TorusGeometry(0.105, 0.012, 3, 8, PI), x, 0.12, zf + 0.004, dk(C.darkstone, 0.85));
  }
  for (let i = 0; i <= 8; i++) f.box(0.016, HH - G, 0.008, wx - W / 2 + 0.008 + i * (W - 0.016) / 8, G, zf + 0.002, C.darkwood);
  for (const y of [G, G + 0.12, HH - 0.008]) f.box(W, 0.014, 0.008, wx, y, zf + 0.002, C.darkwood);
  for (let i = 0; i < 8; i += 2) { const x0 = wx - W / 2 + 0.008 + i * (W - 0.016) / 8; f.tube([x0, G + 0.13, zf + 0.004], [x0 + (W - 0.016) / 8, HH - 0.01, zf + 0.004], 0.005, C.darkwood, false, 4); }
  for (const i of [1, 2, 5, 6]) { const x = wx - W / 2 + 0.008 + (i + 0.5) * (W - 0.016) / 8; f.box(0.05, 0.06, 0.006, x, G + 0.03, zf + 0.004, LIT, true); for (const s of [-1, 1]) f.box(0.024, 0.064, 0.006, x + s * 0.04, G + 0.028, zf + 0.006, dk(ROOF, 1.1)); }
  tiledRoof(p, f.X(wx, wz), 0.012 + HH, f.Z(wx, wz), W + 0.04, D + 0.04, 0.3, ROOF, C.cream, 0, 6);
  // la porte de levage à l'étage, la poutre qui sort sous l'égout, la corde et le ballot qui balance ; le commis qui le guide
  const hx = 0.12;
  f.box(0.08, 0.13, 0.008, hx, G + 0.05, zf + 0.004, C.door);
  f.box(0.024, 0.024, 0.2, hx, HH - 0.01, zf + 0.09, C.darkwood);
  f.cyl(0.016, 0.016, 0.03, 8, hx, HH - 0.02, zf + 0.17, C.wood);
  const hp = f.w(hx, HH - 0.02, zf + 0.17), sw = (K.swing ?? K.sway)(hp, [1, 0, 0], 0.08, 0.4), b = f.on(sw, hp);
  b.box(0.003, 0.2, 0.003, hx, HH - 0.22, zf + 0.17, ROPE);
  b.box(0.1, 0.07, 0.08, hx, HH - 0.3, zf + 0.17, 0xc8b08a); for (const s of [-1, 1]) b.box(0.104, 0.008, 0.084, hx, HH - 0.28 + s * 0.02, zf + 0.17, ROPE);
  person(f, hx, zf + 0.012, 0, wear(0), { y: G + 0.05, arms: 'front', hat: crew.hat, hatColor: crew.hatColor });
  // la table du changeur sous son auvent rayé : la balance, l'or, le registre, le changeur et son client
  const tx = -0.5, tz = 0.12;
  f.box(0.46, 0.1, 0.2, tx, 0, tz, C.wood); f.box(0.48, 0.014, 0.22, tx, 0.1, tz, dk(C.wood, 0.85));
  scales(f, tx - 0.12, 0.114, tz);
  coins(f, tx + 0.04, 0.114, tz - 0.02, v);
  f.box(0.08, 0.005, 0.06, tx - 0.02, 0.114, tz + 0.05, 0xf4ecd8, false, 0, 0.2); f.box(0.003, 0.007, 0.06, tx - 0.02, 0.116, tz + 0.05, 0x8a6a4a, false, 0, 0.2);
  f.ball(0.024, tx + 0.17, 0.13, tz + 0.04, 0x8a5a3a, false, 1, 0.8, 1);
  for (const s of [-1, 1]) { f.box(0.018, 0.32, 0.018, tx + s * 0.28, 0, tz - 0.14, C.darkwood); f.box(0.018, 0.26, 0.018, tx + s * 0.28, 0, tz + 0.18, C.darkwood); }
  const tilt = Math.atan2(0.07, 0.32), len = Math.hypot(0.07, 0.32);
  for (let i = 0; i < 8; i++) { const x = tx - 0.28 + (i + 0.5) * 0.07, c = i % 2 ? A2 : A1; f.add(new THREE.BoxGeometry(0.07, 0.01, len + 0.03), x, 0.29, tz + 0.02, c, false, 0, tilt); f.box(0.07, 0.03, 0.008, x, 0.225, tz + 0.19, c); }
  person(f, tx - 0.02, tz - 0.17, 0, 0x6a3a5a, { arms: 'front', hat: 'brim', hatColor: 0x3a2a3a });
  person(f, tx + 0.06, tz + 0.2, PI, 0x4a7a8a, { arms: 'one', hat: 'none' });
  sack(f, tx + 0.12, tz + 0.26, SACK);
  // le coffre ferré ouvert plein d'or, le garde et sa hallebarde, le brasero
  const cx = tx - 0.38, cz = tz - 0.06;
  f.box(0.1, 0.06, 0.07, cx, 0, cz, 0x6a4a34); for (const s of [-1, 1]) f.box(0.006, 0.062, 0.074, cx + s * 0.035, 0, cz, IRON);
  f.box(0.09, 0.01, 0.06, cx, 0.058, cz, GOLD, true); f.box(0.1, 0.06, 0.008, cx, 0.06, cz - 0.04, 0x6a4a34, false, 0.0);
  person(f, cx - 0.04, cz + 0.12, 0.3, 0x5a6a7a, { arms: 'one', hat: 'helmet', hatColor: 0x9aa3ad });
  f.box(0.006, 0.3, 0.006, cx - 0.004, 0, cz + 0.12, C.darkwood); f.box(0.03, 0.03, 0.004, cx - 0.004, 0.29, cz + 0.12, 0xc8ccd2);
  brazier(p, f.X(-0.8, 0.42), f.Z(-0.8, 0.42));
  // la grande romaine sur son trépied : le sac pesé qui balance, le peseur
  const rx = 0.2, rz = 0.22;
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.3; f.tube([rx + Math.cos(a) * 0.12, 0, rz + Math.sin(a) * 0.12], [rx, 0.38, rz], 0.007, C.darkwood, false, 4); }
  f.box(0.2, 0.01, 0.01, rx + 0.04, 0.34, rz, IRON); f.ball(0.016, rx + 0.12, 0.33, rz, IRON);
  const wp = f.w(rx - 0.05, 0.34, rz), wg = (K.swing ?? K.sway)(wp, [0, 0, 1], 0.06, 0.7), w = f.on(wg, wp);
  w.box(0.003, 0.12, 0.003, rx - 0.05, 0.22, rz, ROPE); sack(w, rx - 0.05, rz, 0xc8a870, 0.13);
  person(f, rx + 0.14, rz + 0.08, -PI * 0.7, wear(1), { arms: 'up', hat: crew.hat, hatColor: crew.hatColor });
  // les marchandises : sacs, tonneaux, caisses, jarres d'huile de l'allié, rouleaux d'étoffe
  for (const [x, z] of [[0.48, -0.2], [0.58, -0.16], [0.52, -0.08]]) sack(f, x, z);
  barrel(f, 0.72, -0.24); barrel(f, 0.82, -0.18, 0x6a4a34); barrel(f, 0.76, -0.1); barrel(f, 0.78, -0.18, STAVE, 0.1);
  crate(f, 0.88, 0, 0.06, 0.1, 0.2); crate(f, 0.88, 0.08, 0.06, 0.08, -0.1);
  for (const [x, z, c] of [[0.42, 0.06, 0xc87a4a], [0.5, 0.1, 0xb86a3a], [0.44, 0.15, 0xd88a5a]] as [number, number, number][]) amphora(f, x, z, c);
  for (let i = 0; i < 3; i++) f.add(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 7).rotateZ(PI / 2), 0.66, 0.026 + (i === 2 ? 0.045 : 0), 0.02 + (i === 2 ? 0.026 : i * 0.052), CLOTH[(i + v) % 4]);
  // la charrette à bœuf qu'on décharge, son bouvier, le porteur qui emporte un sac sur l'épaule
  const cart = f.sub(0.5, 0.6, 0);
  cart.box(0.26, 0.02, 0.15, 0, 0.07, 0, C.wood); for (const s of [-1, 1]) cart.box(0.26, 0.05, 0.01, 0, 0.09, s * 0.075, dk(C.wood, 0.85));
  for (const s of [-1, 1]) cart.add(new THREE.TorusGeometry(0.055, 0.008, 4, 10), 0, 0.06, s * 0.085, C.darkwood);
  for (const s of [-1, 1]) cart.tube([0.13, 0.08, s * 0.03], [0.3, 0.1, s * 0.03], 0.005, C.darkwood);
  sack(cart, -0.06, 0, SACK, 0.09); sack(cart, 0.04, 0.02, 0xc8a870, 0.09); barrel(cart, 0.0, -0.04, STAVE, 0.09);
  ox(f.sub(0.86, 0.6, 0));
  person(f, 0.86, 0.76, PI / 2, wear(2), { arms: 'one', hat: crew.hat, hatColor: crew.hatColor });
  person(f, 0.36, 0.44, -PI / 2, wear(3), { arms: 'up', hat: 'none' }); f.ball(0.04, 0.36, 0.22, 0.44, SACK, false, 1.3, 0.7, 0.9);
  // le mât à notre pavillon, l'enseigne à nos couleurs, les lanternes
  flagMast(f, 0.6, -0.72, 0.95, C.darkwood);
  f.box(0.2, 0.08, 0.008, -0.2, G - 0.06, zf + 0.012, TEAM_A); f.ball(0.02, -0.2, G - 0.02, zf + 0.02, GOLD);
  lantern(p, ...f.w(tx + 0.28, 0.25, tz + 0.18)); lantern(p, ...f.w(-0.92, G + 0.02, zf + 0.04));
  // seconde passe : le chat sur le tonneau, la brouette, les poules, le banc, les fleurs au pied du mur, les tas de paille
  f.box(0.03, 0.02, 0.016, 0.78, 0.21, -0.18, 0xe89a4a); f.box(0.014, 0.016, 0.014, 0.795, 0.225, -0.18, 0xe89a4a);
  { const g = f.sub(-0.1, 0.38, 0.5); g.box(0.1, 0.03, 0.07, 0, 0.03, 0, C.wood); g.add(new THREE.TorusGeometry(0.022, 0.006, 4, 8), 0.06, 0.022, 0, C.darkwood); for (const s of [-1, 1]) g.tube([-0.04, 0.04, s * 0.03], [-0.12, 0.06, s * 0.03], 0.004, C.darkwood); }
  for (let i = 0; i < 3; i++) { const x = -0.16 + i * 0.07, z = 0.62 + H(i, 3) * 0.06; f.ball(0.016, x, 0.022, z, i % 2 ? 0xf2ece0 : 0xb8703a, false, 1.2, 0.9, 0.9); f.box(0.008, 0.008, 0.008, x + 0.016, 0.04, z, 0xd84a3e); }
  f.box(0.24, 0.016, 0.06, -0.62, 0.05, zf + 0.06, C.wood); for (const s of [-1, 1]) f.box(0.016, 0.05, 0.05, -0.62 + s * 0.1, 0, zf + 0.06, C.darkwood);
  for (let i = 0; i < 12; i++) { const x = wx - W / 2 + 0.05 + i * 0.03; if (x > -0.7) break; f.cone(0.012, 0.03, 4, x, 0, zf + 0.025, GRASSD); f.box(0.01, 0.01, 0.01, x, 0.03, zf + 0.025, [0xe86a6a, 0xf2d24a, 0xd88ab8][i % 3]); }
  f.cone(0.08, 0.06, 7, 0.9, 0, 0.36, 0xdcc080);
  edge(f, 31 + v);
}

/** Âge industriel : le comptoir de brique */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length], [A1, A2] = AWN[v];
  const BRICK = [0xb4685c, 0xa86048, 0xb87a5c][v], BAND = 0xe2d8c4;
  paving(f, -0.96, -0.36, 0.96, 0.6, 0.16, 0xa8a39a, 11 + v);
  // l'entrepôt : brique, pilastres, deux rangs de fenêtres cintrées, corniche claire, toit d'ardoise, grande porte verte
  const wx = -0.3, wz = -0.68, W = 1.34, D = 0.56, HH = 0.5, zf = wz + D / 2;
  f.box(W, HH, D, wx, 0, wz, BRICK);
  for (let i = 0; i <= 6; i++) f.box(0.03, HH, 0.012, wx - W / 2 + 0.015 + i * (W - 0.03) / 6, 0, zf + 0.002, dk(BRICK, 0.86));
  for (const y of [0.22, HH - 0.02]) f.box(W + 0.01, 0.018, 0.016, wx, y, zf + 0.004, BAND);
  for (let i = 0; i < 6; i++) {
    const x = wx - W / 2 + 0.015 + (i + 0.5) * (W - 0.03) / 6;
    for (const y of [0.06, 0.3]) { if (y < 0.1 && (i === 2 || i === 3)) continue; f.box(0.07, 0.1, 0.006, x, y, zf + 0.004, LIT, true); f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 8, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), x, y + 0.1, zf + 0.005, BAND, false, PI / 2); }
  }
  f.box(0.3, 0.2, 0.01, wx, 0, zf + 0.004, 0x3f5a4a); for (let i = 0; i < 4; i++) f.box(0.3, 0.006, 0.014, wx, 0.03 + i * 0.05, zf + 0.008, dk(0x3f5a4a, 0.8));
  tiledRoof(p, f.X(wx, wz), 0.012 + HH, f.Z(wx, wz), W + 0.04, D + 0.04, 0.24, C.slate, BRICK, 0, 6, 0.02);
  // l'enseigne peinte à nos couleurs, lettres d'or ; le clocheton à horloge sur le faîte
  f.box(0.5, 0.06, 0.012, wx, 0.235, zf + 0.012, TEAM_A); for (let k = 0; k < 9; k++) f.box(0.03, 0.026, 0.004, wx - 0.17 + k * 0.042, 0.252, zf + 0.02, GOLD);
  const ty = HH + 0.2;
  f.box(0.14, 0.16, 0.14, wx, ty, wz, BAND); f.box(0.15, 0.016, 0.15, wx, ty + 0.16, wz, C.slate);
  f.cyl(0.0, 0.1, 0.12, 4, wx, ty + 0.176, wz, C.slate); f.cyl(0.004, 0.004, 0.08, 4, wx, ty + 0.29, wz, IRON);
  f.add(new THREE.CircleGeometry(0.045, 12), wx, ty + 0.08, wz + 0.072, C.white); f.add(new THREE.RingGeometry(0.045, 0.052, 12), wx, ty + 0.08, wz + 0.073, GOLD);
  f.box(0.003, 0.034, 0.003, wx, ty + 0.09, wz + 0.075, 0x1e1e22); f.box(0.024, 0.003, 0.003, wx + 0.01, ty + 0.08, wz + 0.075, 0x1e1e22);
  // la potence de fonte à l'angle, la chaîne et la caisse qui balance, le commis à la porte du grenier
  const gx = 0.26;
  f.box(0.07, 0.1, 0.008, gx, 0.3, zf + 0.004, 0x3f5a4a);
  f.box(0.02, 0.02, 0.24, gx, HH - 0.04, zf + 0.12, 0x2a2a2e); f.tube([gx, 0.3, zf + 0.004], [gx, HH - 0.04, zf + 0.2], 0.006, 0x2a2a2e);
  const hp = f.w(gx, HH - 0.05, zf + 0.22), sw = (K.swing ?? K.sway)(hp, [1, 0, 0], 0.07, 0.4), b = f.on(sw, hp);
  b.box(0.004, 0.22, 0.004, gx, HH - 0.27, zf + 0.22, 0x2a2a2e); crate(b, gx, HH - 0.35, zf + 0.22, 0.1, 0, 0x8a6a4a);
  person(f, gx, zf + 0.014, 0, wear(0), { y: 0.3, arms: 'front', hat: crew.hat, hatColor: crew.hatColor });
  // le bureau du changeur sous sa marquise de verre et de fonte : le comptoir, la balance de précision, l'or, le coffre-fort
  const tx = -0.52, tz = 0.12;
  f.box(0.46, 0.1, 0.18, tx, 0, tz, 0x6a4a34); f.box(0.48, 0.012, 0.2, tx, 0.1, tz, 0x3a6a4a);
  scales(f, tx - 0.12, 0.112, tz, 0xd8b060); coins(f, tx + 0.04, 0.112, tz - 0.02, v + 1);
  f.box(0.08, 0.005, 0.06, tx - 0.02, 0.112, tz + 0.05, 0xf4ecd8, false, 0, -0.2); f.cyl(0.008, 0.01, 0.02, 6, tx + 0.16, 0.112, tz + 0.05, 0x2a2a2e);
  for (const s of [-1, 1]) { f.cyl(0.01, 0.012, 0.3, 6, tx + s * 0.27, 0, tz + 0.18, 0x2a2a2e); f.box(0.012, 0.3, 0.012, tx + s * 0.27, 0, tz - 0.14, 0x2a2a2e); }
  f.add(new THREE.BoxGeometry(0.6, 0.008, 0.38), tx, 0.3, tz + 0.02, 0xbfd8e4, false, 0, Math.atan2(0.05, 0.36));
  for (let i = 0; i < 6; i++) f.add(new THREE.BoxGeometry(0.008, 0.012, 0.38), tx - 0.27 + i * 0.108, 0.302, tz + 0.02, 0x2a2a2e, false, 0, Math.atan2(0.05, 0.36));
  for (let i = 0; i < 8; i++) f.box(0.07, 0.026, 0.006, tx - 0.28 + (i + 0.5) * 0.07, 0.25, tz + 0.21, i % 2 ? A2 : A1);
  person(f, tx - 0.02, tz - 0.16, 0, 0x2a2a30, { arms: 'front', hat: 'top', hatColor: 0x1e1e22 });
  person(f, tx + 0.08, tz + 0.2, PI, 0x6a3a5a, { arms: 'one', hat: 'brim', hatColor: 0xe8dcc0 });
  person(f, tx - 0.1, tz + 0.24, PI * 0.9, 0x4a7a8a, { hat: 'none' });
  const sx = tx - 0.38, sz = tz - 0.08;
  f.box(0.1, 0.13, 0.09, sx, 0, sz, 0x2a2a2e); f.box(0.08, 0.1, 0.004, sx, 0.016, sz + 0.046, 0x3a3a40);
  f.cyl(0.014, 0.014, 0.006, 8, sx, 0.06, sz + 0.05, GOLD); f.box(0.1, 0.01, 0.09, sx, 0.13, sz, GOLD);
  // les marchandises : caisses de thé à nos marques, sacs de café, tonneaux, balles de coton cerclées, sur le quai de pesée
  f.box(0.5, 0.03, 0.34, 0.64, 0, -0.18, 0x8a8478); f.box(0.52, 0.006, 0.36, 0.64, 0.03, -0.18, 0x6a6458);
  for (const [x, z, y] of [[0.48, -0.28, 0], [0.58, -0.28, 0], [0.53, -0.28, 0.08], [0.5, -0.16, 0]] as [number, number, number][]) crate(f, x, 0.036 + y, z, 0.09, 0, 0xc8a070);
  for (const [x, z] of [[0.72, -0.08], [0.82, -0.1], [0.77, -0.02]]) sack(f, x, z, 0x9a7a5a, 0.036);
  barrel(f, 0.78, -0.28, STAVE, 0.036); barrel(f, 0.86, -0.22, 0x5a6a48, 0.036);
  for (let i = 0; i < 2; i++) { f.box(0.1, 0.09, 0.08, 0.86, 0.036 + i * 0.09, -0.36, 0xf2ece0); for (const s of [-1, 1]) f.box(0.104, 0.006, 0.084, 0.86, 0.06 + i * 0.09 + s * 0.02, -0.36, IRON); }
  // la bascule : plateau de fonte, colonne et fléau, le peseur en gilet
  f.box(0.16, 0.012, 0.14, 0.4, 0, 0.12, 0x3a3f48); f.box(0.02, 0.2, 0.02, 0.48, 0, 0.12, 0x2a2a2e); f.box(0.1, 0.008, 0.008, 0.48, 0.2, 0.12, 0xd8b060);
  sack(f, 0.38, 0.12, SACK, 0.012); sack(f, 0.42, 0.14, 0xc8a870, 0.06);
  person(f, 0.54, 0.16, -PI / 2, wear(1), { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  // le fardier tiré par un cheval, le charretier, la caisse qu'on descend
  const cart = f.sub(0.5, 0.62, 0);
  cart.box(0.3, 0.02, 0.15, 0, 0.08, 0, 0x6a4a34); for (const s of [-1, 1]) cart.box(0.3, 0.04, 0.01, 0, 0.1, s * 0.075, 0x5a3a2a);
  for (const u of [-0.1, 0.1]) for (const s of [-1, 1]) cart.add(new THREE.TorusGeometry(0.05, 0.007, 4, 10), u, 0.05, s * 0.085, 0x2a2a2e);
  for (const s of [-1, 1]) cart.tube([0.15, 0.09, s * 0.035], [0.3, 0.1, s * 0.035], 0.005, 0x5a3a2a);
  crate(cart, -0.06, 0.1, 0, 0.09); crate(cart, 0.05, 0.1, 0.02, 0.08, 0.3, 0xc8a070); barrel(cart, 0.08, -0.04, STAVE, 0.1);
  horse(f.sub(0.86, 0.62, 0), [0x6a4a36, 0x3a2a24, 0xa87a54][v]);
  person(f, 0.62, 0.78, PI * 0.6, 0x3a3a30, { arms: 'one', hat: 'brim', hatColor: 0x2a2420 });
  // le tonnelier qui cercle un tonneau, ses douelles ; le poteau du télégraphe et ses fils ; les becs de gaz
  barrel(f, -0.12, 0.44, 0xa8784a); mason(K, f, -0.12, 0.54, PI, wear(2), 0.5, 0, crew.hat, crew.hatColor);
  for (let k = 0; k < 5; k++) f.box(0.012, 0.1, 0.006, -0.24 + k * 0.014, 0, 0.4, dk(0xa8784a, 0.9), false, 0.15);
  f.cyl(0.012, 0.016, 0.9, 6, 0.92, 0, 0.3, C.darkwood); f.box(0.16, 0.014, 0.014, 0.92, 0.82, 0.3, C.darkwood);
  for (const s of [-1, 1]) f.cyl(0.006, 0.006, 0.014, 5, 0.92 + s * 0.06, 0.834, 0.3, 0xd8e8f0);
  for (const [x, z] of [[-0.2, 0.62], [0.2, -0.24]]) { f.cyl(0.006, 0.01, 0.28, 6, x, 0, z, 0x2e3a3a); f.box(0.03, 0.035, 0.03, x, 0.28, z, 0xffe0a0, true); f.cone(0.024, 0.02, 4, x, 0.315, z, 0x2e3a3a); }
  flagMast(f, 0.62, -0.74, 1.0, 0x9aa3ad);
  // seconde passe : le chien, l'affiche des cours, le banc de fonte, les bacs à fleurs, le cireur de chaussures
  f.box(0.05, 0.026, 0.018, -0.36, 0.03, 0.42, 0x8a6a4a); f.box(0.02, 0.022, 0.018, -0.33, 0.05, 0.42, 0x8a6a4a); for (const dx of [-0.02, 0.02]) f.box(0.008, 0.03, 0.014, -0.36 + dx, 0, 0.42, 0x6a4a34);
  f.box(0.1, 0.13, 0.006, -0.86, 0.08, zf + 0.006, 0xf2ece0); for (let k = 0; k < 4; k++) f.box(0.07, 0.006, 0.003, -0.86, 0.12 + k * 0.022, zf + 0.01, 0x3a3a40);
  f.box(0.22, 0.014, 0.05, -0.62, 0.05, 0.5, C.wood); f.box(0.22, 0.05, 0.008, -0.62, 0.064, 0.476, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.05, 0.05, -0.62 + s * 0.1, 0, 0.5, 0x2a2a2e);
  for (const x of [-0.9, 0.0]) { f.box(0.12, 0.04, 0.05, x, 0, zf + 0.04, 0x8a8478); for (let k = 0; k < 4; k++) f.ball(0.016, x - 0.045 + k * 0.03, 0.05, zf + 0.04, [0xe86a6a, 0xf2d24a, LEAF, 0xd88ab8][k]); }
  edge(f, 41 + v);
}

/** Âge moderne : la maison de négoce */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[4], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const GLASS = [0x6a8aa8, 0x5a8a8a, 0x7a8aa0][v], WALL = 0xe8e6e0, CONT = [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0xe8e4dc, 0xf28a3c];
  // le parvis dallé, la voie de l'entrepôt en enrobé et ses lignes
  paving(f, -0.98, -0.3, 0.2, 0.62, 0.15, 0xc4c6c8, 21 + v);
  f.box(0.76, 0.004, 1.3, 0.6, -0.002, 0.3, 0x6a6e74); for (let i = 0; i < 5; i++) f.box(0.006, 0.002, 0.08, 0.6, 0.003, -0.2 + i * 0.22, 0xf2f2ee);
  // l'immeuble de négoce : deux étages, bandeaux vitrés allumés, montants, auvent, acrotère, enseigne lumineuse à nos couleurs
  const wx = -0.4, wz = -0.62, W = 1.12, D = 0.6, HH = 0.56, zf = wz + D / 2;
  f.box(W, HH, D, wx, 0, wz, WALL);
  for (const y of [0.04, 0.29]) f.box(W - 0.04, 0.2, 0.012, wx, y, zf + 0.002, GLASS);
  for (const y of [0.29]) for (let i = 0; i < 8; i++) if (H(i, 61 + v) < 0.7) f.box(0.11, 0.15, 0.004, wx - W / 2 + 0.08 + i * 0.137, y + 0.025, zf + 0.01, 0xfff1c9, true);
  for (let i = 0; i <= 8; i++) f.box(0.012, HH - 0.06, 0.018, wx - W / 2 + 0.02 + i * (W - 0.04) / 8, 0.03, zf + 0.008, 0x8a9098);
  f.box(W + 0.04, 0.04, D + 0.04, wx, HH, wz, 0xc8c8c4);
  f.box(0.5, 0.012, 0.14, wx - 0.2, 0.25, zf + 0.07, 0xc8c8c4);
  f.box(0.62, 0.08, 0.02, wx, HH + 0.04, zf + 0.02, 0x1f2a3a); f.box(0.56, 0.04, 0.006, wx, HH + 0.06, zf + 0.032, TEAM_A, 'neon');
  for (const [x, z] of [[wx - 0.32, wz - 0.1], [wx + 0.26, wz]]) { f.box(0.14, 0.07, 0.12, x, HH + 0.04, z, 0xd8dce2); f.cyl(0.035, 0.035, 0.006, 8, x, HH + 0.11, z, 0x3a3f48); }
  f.cyl(0.006, 0.006, 0.24, 4, wx + 0.46, HH + 0.04, wz - 0.18, 0x9aa3ad); f.ball(0.012, wx + 0.46, HH + 0.28, wz - 0.18, 0xff4a3a, true);
  // le bureau de change au rez-de-chaussée : le tableau des cours qui s'allume, le guichet et sa balance d'or en vitrine
  f.box(0.3, 0.16, 0.006, wx - 0.2, 0.06, zf + 0.012, 0x1f2a3a);
  for (let r = 0; r < 4; r++) { f.box(0.12, 0.016, 0.004, wx - 0.26, 0.08 + r * 0.032, zf + 0.016, 0xf2c23a, 'neon'); f.box(0.06, 0.016, 0.004, wx - 0.12, 0.08 + r * 0.032, zf + 0.016, r % 2 ? 0x5ae07a : 0xf05a5a, 'neon'); }
  f.box(0.28, 0.09, 0.14, wx + 0.22, 0, zf + 0.1, 0x2e3440); f.box(0.3, 0.012, 0.16, wx + 0.22, 0.09, zf + 0.1, 0x4a5260);
  scales(f, wx + 0.14, 0.102, zf + 0.1); coins(f, wx + 0.26, 0.102, zf + 0.1, v);
  person(f, wx + 0.22, zf + 0.0, 0, 0x2a3a5a, { arms: 'front', hat: 'none' });
  person(f, wx + 0.26, zf + 0.24, PI, 0xd84a8a, { arms: 'one', hat: 'none' });
  // le fourgon blindé devant le perron : les convoyeurs qui chargent la caisse de lingots
  const van = f.sub(-0.4, 0.36, 0);
  van.box(0.32, 0.12, 0.14, 0, 0.03, 0, 0x5a6a6a); van.box(0.1, 0.08, 0.13, 0.19, 0.03, 0, 0x5a6a6a); van.box(0.006, 0.05, 0.11, 0.241, 0.07, 0, 0x2a3a4a);
  van.box(0.3, 0.02, 0.142, 0, 0.12, 0, 0x4a5858); van.box(0.08, 0.03, 0.004, 0.02, 0.08, 0.072, 0xf2c23a);
  for (const u of [-0.1, 0.17]) for (const s of [-1, 1]) van.add(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 8).rotateX(PI / 2), u, 0.03, s * 0.068, 0x1e1e22);
  van.box(0.006, 0.1, 0.12, -0.163, 0.04, 0, 0x2a2a2e);
  person(f, -0.62, 0.36, PI / 2, 0x3a4a5a, { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 }); person(f, -0.7, 0.36, PI / 2, 0x3a4a5a, { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  f.box(0.1, 0.04, 0.06, -0.66, 0.115, 0.36, 0x3a3f48); f.box(0.06, 0.01, 0.04, -0.66, 0.155, 0.36, GOLD, true);
  // l'enseigne qui tourne en haut de son mât : la pièce d'or
  f.cyl(0.012, 0.016, 0.5, 6, 0.1, 0, 0.5, 0x9aa3ad);
  const sp = f.w(0.1, 0.56, 0.5), sg = K.turn(sp, [0, 1, 0], 0.4), s = f.on(sg, sp);
  s.add(new THREE.CylinderGeometry(0.08, 0.08, 0.016, 14).rotateX(PI / 2), 0.1, 0.56, 0.5, GOLD, true);
  s.add(new THREE.TorusGeometry(0.08, 0.008, 3, 14), 0.1, 0.56, 0.5, 0xb8902a);
  // le parc à conteneurs, le petit portique et le conteneur qui balance au bout des câbles, le cariste
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2 - i; k++) f.box(0.34, 0.12, 0.14, 0.72, k * 0.122, -0.72 + i * 0.16, CONT[(i * 3 + k + v) % 6]);
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < 8; j++) f.box(0.004, 0.11, 0.004, 0.57 + j * 0.043, k * 0.122 + 0.005, -0.72 + i * 0.16 + 0.072, dk(CONT[(i * 3 + k + v) % 6], 0.8));
  for (const s2 of [-1, 1]) for (const z of [-0.36, 0.06]) f.box(0.03, 0.52, 0.03, 0.6 + s2 * 0.3, 0, z, 0xf2c23a);
  for (const s2 of [-1, 1]) f.box(0.03, 0.04, 0.46, 0.6 + s2 * 0.3, 0.52, -0.15, 0xf2c23a);
  f.box(0.64, 0.05, 0.05, 0.6, 0.52, -0.15, 0xf2c23a); f.box(0.08, 0.05, 0.07, 0.6, 0.48, -0.15, 0xd84a3e);
  const cp = f.w(0.6, 0.48, -0.15), cg = (K.swing ?? K.sway)(cp, [1, 0, 0], 0.05, 0.3), c = f.on(cg, cp);
  for (const d of [-0.1, 0.1]) c.box(0.003, 0.16, 0.003, 0.6 + d, 0.32, -0.15, 0x2a2a2e);
  c.box(0.3, 0.11, 0.13, 0.6, 0.21, -0.15, CONT[(v + 4) % 6]);
  // le chariot élévateur et sa palette, le camion de livraison, le pointeur à sa tablette
  { const g = f.sub(0.5, 0.3, PI); g.box(0.1, 0.06, 0.12, 0, 0.02, 0, 0xf2b21a); g.box(0.06, 0.05, 0.08, 0.02, 0.08, 0, 0x3a3a3e); for (const u of [-0.035, 0.035]) for (const s2 of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 8).rotateX(PI / 2), u, 0.02, s2 * 0.058, 0x1e1e22);
    g.box(0.012, 0.18, 0.08, 0.06, 0.02, 0, 0x3a3a3e); for (const s2 of [-1, 1]) g.box(0.08, 0.006, 0.014, 0.1, 0.03, s2 * 0.025, 0x3a3a3e); crate(g, 0.1, 0.036, 0, 0.08, 0, 0x3c7fd8);
    person(g, 0.0, 0, PI / 2, wear(0), { y: 0.04, arms: 'front', hat: 'helmet', hatColor: crew.hatColor }); }
  { const g = f.sub(0.66, 0.74, PI / 2); g.box(0.12, 0.1, 0.13, 0.16, 0.03, 0, 0xf4f4f0); g.box(0.006, 0.05, 0.11, 0.221, 0.07, 0, 0x2a3a4a); g.box(0.3, 0.16, 0.14, -0.08, 0.03, 0, 0xe8e4dc);
    g.box(0.2, 0.06, 0.004, -0.08, 0.09, 0.072, TEAM_A); for (const u of [-0.16, 0.0, 0.16]) for (const s2 of [-1, 1]) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 8).rotateX(PI / 2), u, 0.026, s2 * 0.064, 0x1e1e22);
    g.box(0.004, 0.012, 0.03, 0.223, 0.05, 0.04, 0xfff2c8, true); }
  person(f, 0.36, 0.56, -PI / 2, wear(1), { arms: 'front', hat: 'helmet', hatColor: crew.hatColor }); f.box(0.02, 0.026, 0.004, 0.33, 0.12, 0.56, 0xbff0ff, true);
  mason(K, f, 0.86, 0.12, -PI / 2, wear(2), 0.4, 0, 'helmet', crew.hatColor); crate(f, 0.78, 0, 0.12, 0.09, 0.2);
  // les drapeaux : le nôtre, celui de l'allié ; le réverbère, les bancs, les bacs plantés, les passants
  flagMast(f, -0.9, 0.1, 0.8, 0xc8ccd2); f.cyl(0.008, 0.012, 0.8, 6, -0.9, 0, -0.06, 0xc8ccd2); f.box(0.004, 0.11, 0.18, -0.9, 0.64, 0.03 - 0.12, 0x2aa8a0);
  for (const [x, z] of [[-0.06, 0.2], [-0.92, 0.56]]) { f.cyl(0.008, 0.012, 0.36, 6, x, 0, z, 0x4a5058); f.box(0.06, 0.012, 0.03, x + 0.02, 0.36, z, 0x4a5058); f.box(0.04, 0.01, 0.024, x + 0.04, 0.35, z, 0xfff2c8, true); }
  for (const x of [-0.74, -0.18]) { f.box(0.14, 0.06, 0.1, x, 0, 0.58, 0x9a9690); f.ball(0.06, x, 0.1, 0.58, dk(LEAF, 0.9 + H(Math.round(x * 10), 3) * 0.2), false, 1.1, 0.8, 0.8); }
  f.box(0.2, 0.014, 0.05, -0.46, 0.05, 0.6, C.wood); for (const s2 of [-1, 1]) f.box(0.014, 0.05, 0.05, -0.46 + s2 * 0.08, 0, 0.6, 0x4a5058);
  person(f, -0.46, 0.6, PI, 0x7a4a9a, { y: -0.03, arms: 'front', hat: 'none', legs: 0x3a3a48 });
  person(f, -0.1, 0.78, -PI * 0.6, 0x2a8a8a, { hat: 'none' }); person(f, -0.2, 0.84, PI * 0.4, 0xd8a84a, { hat: 'none' });
  // seconde passe : l'abribus et son affiche lumineuse, le taxi qui attend, les bornes, le kiosque à journaux
  for (const s2 of [-1, 1]) f.box(0.008, 0.18, 0.008, -0.06 + s2 * 0.12, 0, 0.9, 0x4a5058); f.box(0.28, 0.01, 0.1, -0.06, 0.18, 0.88, 0x9fc4dc); f.box(0.06, 0.12, 0.006, 0.05, 0.04, 0.9, 0xfff1c9, true);
  f.box(0.2, 0.012, 0.04, -0.08, 0.05, 0.88, 0x4a5058);
  { const g = f.sub(-0.66, 0.84, 0); g.box(0.22, 0.05, 0.1, 0, 0.02, 0, 0xf2c23a); g.box(0.12, 0.04, 0.094, -0.01, 0.07, 0, 0x2a3a4a); g.box(0.04, 0.012, 0.02, -0.01, 0.11, 0, 0xfff2c8, true);
    for (const u of [-0.07, 0.07]) for (const s2 of [-1, 1]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(PI / 2), u, 0.022, s2 * 0.05, 0x1e1e22); }
  for (const x of [-0.92, -0.8, -0.38, -0.26]) f.cyl(0.01, 0.012, 0.05, 6, x, 0, 0.7, 0x4a5058);
  f.box(0.1, 0.12, 0.08, 0.22, 0, 0.7, 0x3a6a4a); f.box(0.12, 0.012, 0.1, 0.22, 0.12, 0.7, 0x2a4a3a); f.box(0.08, 0.04, 0.004, 0.22, 0.06, 0.741, 0xf4ecd8);
  edge(f, 51 + v);
}

/** Âge futuriste : la bourse d'échanges */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0][v], WHITE = 0xf2f4f6, GL = 0xcfeaf4;
  // la place claire et ses liserés, la pelouse sur les côtés
  f.box(1.9, 0.006, 1.2, 0, -0.004, 0.0, 0xdfe4e8);
  for (const s of [-1, 1]) f.box(1.86, 0.004, 0.01, 0, 0.002, 0.18 + s * 0.42, NEON, 'neon');
  f.add(new THREE.RingGeometry(0.3, 0.32, 28).rotateX(-PI / 2), 0.1, 0.004, 0.24, NEON, 'neon');
  for (const x of [-0.8, 0.8]) f.box(0.3, 0.01, 0.32, x, 0, 0.78, 0x7ab06a);
  // la bourse : socle blanc, verrière en quart de cylindre allumée, nervures, toit-jardin, enseigne à nos couleurs
  const wx = -0.25, wz = -0.62, W = 1.2, D = 0.5;
  f.box(W, 0.06, D, wx, 0, wz, WHITE);
  f.add(new THREE.CylinderGeometry(D, D, W, 14, 1, false, 0, PI / 2).rotateZ(PI / 2).scale(1, 0.9, 1).translate(0, 0, -D / 2), wx, 0.06, wz, GL, true);
  for (let i = 0; i < 7; i++) f.add(new THREE.TorusGeometry(D, 0.008, 3, 8, PI / 2).rotateY(-PI / 2).scale(1, 0.9, 1).translate(0, 0, -D / 2), wx - W / 2 + 0.02 + i * (W - 0.04) / 6, 0.06, wz, WHITE);
  f.box(W, 0.45, 0.04, wx, 0.06, wz - D / 2 + 0.02, WHITE);
  for (let i = 0; i < 5; i++) f.ball(0.05, wx - 0.5 + i * 0.25, 0.53, wz - 0.22, dk(LEAF, 0.85 + H(i, 9) * 0.2), false, 1.4, 0.6, 1);
  f.box(W + 0.004, 0.014, 0.014, wx, 0.06, wz + D / 2, NEON, 'neon');
  f.box(0.5, 0.06, 0.012, wx, 0.08, wz + D / 2 + 0.01, 0x1f2a3a); f.box(0.44, 0.03, 0.004, wx, 0.095, wz + D / 2 + 0.018, TEAM_A, 'neon');
  // dans la verrière : les traders à leurs pupitres (écrans qui luisent)
  for (let i = 0; i < 4; i++) { const x = wx - 0.42 + i * 0.28; f.box(0.1, 0.05, 0.05, x, 0.06, wz - 0.05, WHITE); f.box(0.08, 0.04, 0.004, x, 0.11, wz - 0.07, NEON, 'neon'); person(f, x, wz + 0.0, PI, [0x3a4a6a, 0x6a3a5a, 0x2a6a6a, 0x5a5a60][i], { y: 0.06, hat: 'none' }); }
  // la tour de la bourse à droite : fût de verre, anneaux, le grand écran circulaire en haut, le feu de la flèche
  const tx = 0.62, tz = -0.68;
  f.cyl(0.13, 0.15, 0.06, 10, tx, 0, tz, WHITE);
  f.cyl(0.1, 0.12, 0.9, 10, tx, 0.06, tz, 0x5a8aa8);
  for (let k = 0; k < 6; k++) f.cyl(0.112 - k * 0.003, 0.112 - k * 0.003, 0.012, 10, tx, 0.18 + k * 0.14, tz, WHITE);
  for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) f.box(0.04, 0.06, 0.004, tx + Math.sin(j * 0.7 - 0.7) * 0.108, 0.24 + k * 0.14, tz + Math.cos(j * 0.7 - 0.7) * 0.108, 0xfff1c9, true, 0, j * 0.7 - 0.7);
  f.add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16, 1, true), tx, 1.0, tz, NEON, 'neon');
  f.cyl(0.165, 0.165, 0.09, 10, tx, 0.955, tz, 0x1f2a3a);
  f.cyl(0.006, 0.02, 0.28, 5, tx, 1.05, tz, 0xc4cad2); f.ball(0.016, tx, 1.33, tz, 0xff4a3a, true);
  // le globe de lumière qui tourne sur son socle au milieu de la place
  f.cyl(0.08, 0.1, 0.1, 12, 0.1, 0, 0.24, 0x2f4a66); f.cyl(0.075, 0.075, 0.006, 12, 0.1, 0.1, 0.24, NEON, 'neon');
  const gp = f.w(0.1, 0.3, 0.24), gg = K.turn(gp, [0, 1, 0], 0.25), g = f.on(gg, gp);
  g.ball(0.15, 0.1, 0.3, 0.24, 0x3a7ac0, true, 1, 1, 1, 1);
  for (let k = 0; k < 3; k++) g.add(new THREE.TorusGeometry(0.18, 0.006, 3, 18).rotateX(PI / 2 + (k - 1) * 0.5), 0.1, 0.3, 0.24, GOLD, true);
  for (const [dx, dy, dz] of [[0.06, 0.06, 0.12], [-0.09, -0.02, 0.1], [0.11, -0.07, -0.07]]) g.ball(0.045, 0.1 + dx, 0.3 + dy, 0.24 + dz, 0x7ab86a, false, 1.4, 0.7, 1);
  // la chambre forte de verre et ses lingots d'or empilés, le robot gardien
  const vx = -0.72, vz = 0.12;
  f.box(0.26, 0.02, 0.22, vx, 0, vz, WHITE);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 3 - (k % 2); i++) f.box(0.06, 0.026, 0.03, vx - 0.06 + i * 0.065 + (k % 2) * 0.03, 0.02 + Math.floor(k / 2) * 0.028, vz - 0.04 + (k % 2) * 0.04, k % 2 ? GOLD2 : GOLD, k < 2);
  f.box(0.24, 0.16, 0.2, vx, 0.02, vz, GL, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(0.012, 0.17, 0.012, vx + sx * 0.12, 0.02, vz + sz * 0.1, WHITE);
  f.box(0.26, 0.012, 0.22, vx, 0.19, vz, WHITE); f.box(0.24, 0.004, 0.2, vx, 0.2, vz, NEON, 'neon');
  { const r = f.sub(-0.48, 0.18, -0.6); r.cyl(0.03, 0.035, 0.1, 8, 0, 0, 0, WHITE); r.ball(0.03, 0, 0.13, 0, WHITE); r.box(0.04, 0.012, 0.004, 0, 0.13, 0.026, NEON, 'neon'); }
  // les écrans des cours qui flottent sur leurs mâts
  for (const [x, z, ry] of [[-0.34, 0.06, 0.4], [0.5, 0.06, -0.4]] as [number, number, number][]) {
    f.cyl(0.006, 0.008, 0.26, 5, x, 0, z, WHITE);
    f.box(0.18, 0.1, 0.006, x, 0.26, z, 0x1f2a3a, false, 0, ry);
    for (let r = 0; r < 3; r++) f.box(0.14, 0.012, 0.003, x + Math.sin(ry) * 0.005, 0.28 + r * 0.025, z + Math.cos(ry) * 0.005, r === 1 ? 0xf05a5a : NEON, 'neon', 0, ry);
  }
  // la capsule de livraison posée, ses caisses ; le drone cargo qui fait sa ronde avec un conteneur
  { const c = f.sub(0.66, 0.36, PI / 2); c.add(new THREE.CapsuleGeometry(0.07, 0.2, 3, 8).rotateZ(PI / 2), 0, 0.08, 0, WHITE); c.box(0.22, 0.05, 0.142, 0, 0.08, 0, 0x2a3a4a); c.box(0.32, 0.006, 0.144, 0, 0.03, 0, NEON, 'neon');
    for (const u of [-0.1, 0.1]) for (const s of [-1, 1]) c.add(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 8).rotateX(PI / 2), u, 0.024, s * 0.07, 0x2a2a2e); }
  for (const [x, z] of [[0.86, 0.12], [0.86, 0.24], [0.86, 0.18]]) crate(f, x, x === 0.86 && z === 0.18 ? 0.08 : 0, z, 0.08, 0, 0xdde8f0);
  const dp = f.w(0.1, 0.7, 0.0), dg = K.turn(dp, [0, 1, 0], 0.2), d = f.on(dg, dp);
  d.box(0.1, 0.02, 0.1, 0.65, 0.7, 0, 0x3a3f48); d.box(0.03, 0.012, 0.03, 0.65, 0.69, 0, NEON, 'neon');
  for (const [u, w] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) d.cyl(0.03, 0.03, 0.004, 8, 0.65 + u, 0.72, w, 0x9aa3ad);
  d.box(0.004, 0.06, 0.004, 0.65, 0.63, 0, 0x2a2a2e); d.box(0.16, 0.07, 0.08, 0.65, 0.56, 0, [0xd84a3e, 0x3c7fd8, 0xf2c23a][v]);
  // les passants, l'agente de change et sa tablette, le technicien, nos drapeaux, les bancs courbes, les arbres en bac
  flagMast(f, -0.92, -0.2, 0.9, WHITE);
  for (const [x, z, c, ry] of [[-0.1, 0.62, 0xd84a8a, PI], [0.0, 0.66, 0x3a5a8a, -2.6], [0.36, 0.56, 0xf2c23a, 0.6], [-0.5, 0.48, 0x7a4a9a, PI / 2], [0.3, 0.06, 0x2a8a8a, -PI / 2]] as [number, number, number, number][]) person(f, x, z, ry, c, { hat: 'none' });
  person(f, -0.42, 0.24, PI * 0.8, WHITE, { arms: 'front', hat: 'none' }); f.box(0.03, 0.004, 0.022, -0.43, 0.115, 0.28, 0xbff0ff, 'neon');
  mason(K, f, 0.34, -0.24, -PI / 2, 0xeef0f2, 0.3, 0, 'helmet', NEON);
  for (const x of [-0.24, 0.44]) { f.add(new THREE.TorusGeometry(0.1, 0.014, 3, 10, PI).rotateX(PI / 2), x, 0.035, 0.9, WHITE); f.cyl(0.01, 0.01, 0.03, 5, x, 0, 0.9, 0xc4cad2); }
  for (const [x, z] of [[-0.9, 0.56], [0.92, 0.56], [-0.92, 0.88]]) { f.cyl(0.07, 0.07, 0.04, 8, x, 0, z, WHITE); f.cyl(0.01, 0.014, 0.12, 5, x, 0.04, z, 0x6a4a30); f.ball(0.08, x, 0.2, z, dk(LEAF, 0.9 + H(Math.round(x * 10), Math.round(z * 10)) * 0.2), false, 1, 1.1, 1); }
  for (const x of [-0.6, -0.2, 0.4, 0.7]) { f.cyl(0.008, 0.01, 0.06, 6, x, 0, 0.38, WHITE); f.cyl(0.009, 0.009, 0.008, 6, x, 0.06, 0.38, NEON, 'neon'); }
  // seconde passe : la terrasse du café et ses parasols, le distributeur, la fontaine de lumière, le chien du gardien
  for (const [x, z] of [[-0.62, 0.66], [-0.4, 0.74]]) { f.cyl(0.04, 0.04, 0.006, 8, x, 0.06, z, WHITE); f.cyl(0.006, 0.006, 0.06, 4, x, 0, z, 0xc4cad2); f.cyl(0.004, 0.004, 0.14, 4, x, 0.06, z, 0xc4cad2); f.cone(0.09, 0.04, 8, x, 0.18, z, x < -0.5 ? NEON : WHITE);
    person(f, x + 0.06, z, -PI / 2, [0x6a88a8, 0xd8a84a][Math.round(-x * 5) % 2], { y: -0.03, arms: 'front', hat: 'none' }); }
  f.box(0.06, 0.14, 0.05, -0.82, 0, 0.36, WHITE); f.box(0.05, 0.08, 0.004, -0.82, 0.04, 0.386, NEON, 'neon');
  f.cyl(0.12, 0.13, 0.03, 12, 0.66, 0, 0.72, WHITE); f.cyl(0.11, 0.11, 0.004, 12, 0.66, 0.03, 0.72, 0x6ab0d8, true);
  for (let k = 0; k < 5; k++) f.cyl(0.006, 0.006, 0.06 + (k % 2) * 0.04, 4, 0.66 + Math.cos(k * 1.25) * 0.06, 0.03, 0.72 + Math.sin(k * 1.25) * 0.06, 0xbff0ff, 'neon');
  f.box(0.04, 0.022, 0.016, -0.6, 0.0, 0.1, 0xe8e0d0); f.box(0.018, 0.02, 0.016, -0.58, 0.02, 0.1, 0xe8e0d0);
}

/** Version de loin : les grandes masses (même silhouette, mêmes couleurs) */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q);
  if (age === 2) {
    f.box(1.32, 0.006, 0.8, -0.3, -0.004, 0.1, 0xb8a890);
    f.box(1.3, 0.18, 0.56, -0.32, 0, -0.66, C.darkstone); f.box(1.3, 0.26, 0.56, -0.32, 0.18, -0.66, C.cream);
    f.gable(1.34, 0.3, 0.6, -0.32, 0.44, -0.66, [0x9a5a44, 0x8a6a50, C.slate][v]);
    f.box(0.56, 0.02, 0.36, -0.5, 0.28, 0.14, AWN[v][0]); f.box(0.46, 0.11, 0.2, -0.5, 0, 0.12, C.wood);
    f.box(0.5, 0.1, 0.3, 0.66, 0, -0.14, STAVE); f.box(0.26, 0.1, 0.15, 0.5, 0.04, 0.6, C.wood); f.box(0.14, 0.08, 0.07, 0.86, 0.02, 0.6, 0xc8b8a0);
    f.cyl(0.012, 0.014, 0.95, 4, 0.6, 0, -0.72, C.darkwood); f.box(0.004, 0.13, 0.22, 0.6, 0.8, -0.61, TEAM_FLAG);
  } else if (age === 3) {
    f.box(1.92, 0.006, 0.92, 0, -0.004, 0.14, 0xa8a39a);
    f.box(1.34, 0.5, 0.56, -0.3, 0, -0.68, [0xb4685c, 0xa86048, 0xb87a5c][v]);
    f.gable(1.38, 0.24, 0.6, -0.3, 0.5, -0.68, C.slate); f.box(0.14, 0.16, 0.14, -0.3, 0.7, -0.68, 0xe2d8c4); f.cyl(0, 0.1, 0.12, 4, -0.3, 0.86, -0.68, C.slate);
    f.box(0.6, 0.01, 0.38, -0.52, 0.3, 0.14, 0xbfd8e4); f.box(0.46, 0.11, 0.18, -0.52, 0, 0.12, 0x6a4a34);
    f.box(0.5, 0.14, 0.34, 0.64, 0, -0.18, 0xc8a070); f.box(0.3, 0.1, 0.15, 0.5, 0.04, 0.62, 0x6a4a34); f.box(0.13, 0.08, 0.06, 0.86, 0.02, 0.62, 0x6a4a36);
    f.cyl(0.012, 0.014, 0.9, 4, 0.92, 0, 0.3, C.darkwood);
    f.cyl(0.012, 0.014, 1.0, 4, 0.62, 0, -0.74, 0x9aa3ad); f.box(0.004, 0.13, 0.22, 0.62, 0.85, -0.63, TEAM_FLAG);
  } else if (age === 4) {
    f.box(1.2, 0.006, 0.92, -0.39, -0.004, 0.16, 0xc4c6c8); f.box(0.76, 0.004, 1.3, 0.6, -0.002, 0.3, 0x6a6e74);
    f.box(1.12, 0.56, 0.6, -0.4, 0, -0.62, 0xe8e6e0); f.box(1.08, 0.46, 0.006, -0.4, 0.04, -0.318, [0x6a8aa8, 0x5a8a8a, 0x7a8aa0][v]);
    f.box(0.62, 0.08, 0.02, -0.4, 0.6, -0.3, TEAM_A, 'neon');
    f.box(0.34, 0.24, 0.3, 0.72, 0, -0.64, 0xd84a3e); f.box(0.64, 0.05, 0.5, 0.6, 0.52, -0.15, 0xf2c23a);
    for (const s of [-1, 1]) f.box(0.03, 0.52, 0.03, 0.6 + s * 0.3, 0, 0.06, 0xf2c23a);
    f.box(0.42, 0.15, 0.14, 0.66, 0.03, 0.74, 0xe8e4dc, false, 0, PI / 2); f.box(0.4, 0.15, 0.15, -0.4, 0.03, 0.36, 0x5a6a6a);
    f.cyl(0.012, 0.016, 0.5, 4, 0.1, 0, 0.5, 0x9aa3ad); f.box(0.16, 0.16, 0.016, 0.1, 0.48, 0.5, GOLD, true);
  } else {
    f.box(1.9, 0.006, 1.2, 0, -0.004, 0, 0xdfe4e8);
    f.box(1.2, 0.06, 0.5, -0.25, 0, -0.62, 0xf2f4f6);
    f.add(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 5, 1, false, 0, PI / 2).rotateZ(PI / 2).scale(1, 0.9, 1).translate(0, 0, -0.25), -0.25, 0.06, -0.62, 0xcfeaf4, true);
    f.cyl(0.11, 0.13, 0.96, 6, 0.62, 0, -0.68, 0x5a8aa8); f.cyl(0.17, 0.17, 0.09, 8, 0.62, 0.955, -0.68, [0x5ae0f0, 0xf05ab8, 0x7af0b0][v], 'neon');
    f.ball(0.13, 0.1, 0.26, 0.24, 0x2a6aa8, 'neon'); f.cyl(0.08, 0.1, 0.06, 6, 0.1, 0, 0.24, 0x2f4a66);
    f.box(0.26, 0.2, 0.22, -0.72, 0, 0.12, 0xcfeaf4);
    f.box(0.32, 0.14, 0.14, 0.66, 0.02, 0.36, 0xf2f4f6, false, 0, PI / 2);
  }
}

/** Le comptoir des âges 2 à 5 et sa version de loin si le kit la prend */
export function tradepostModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(5, Math.max(2, age)), vv = ((v % 3) + 3) % 3;
  if (a === 2) age2(p, K, vv); else if (a === 3) age3(p, K, vv); else if (a === 4) age4(p, K, vv); else age5(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
