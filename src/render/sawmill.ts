import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, tubeW, person, type ModelKit, type V3, PI } from './frame';
import { TEAM_FLAG } from './teamPaint';
import { C, GRASS, GRASSD, LEAF, IRON, ROPE, H, dk, beam, mason, tiledRoof, ox, lantern, brazier, CREW } from './maquette';

/**
 * La scierie, façon maquette (chantier des bâtiments détaillés, 20 déc. 2026), âges 1 à 3 : la fosse des scieurs de long
 * sous l'appentis (Antiquité), la scie à cadre menée par un manège à bœuf (Moyen Âge), la scierie à vapeur et sa scie
 * circulaire (âge industriel). La Préhistoire et l'âge moderne gardent leur modèle (models.ts). Une case : de -0,5 à 0,5,
 * façade vers +z
 */
const BARK = 0x7a5636, BARKD = 0x664630, END = 0xd8b88a, PLANK = 0xe8c890, DUSTW = 0xe0c48a, EARTH = 0xb39d7a, PIT = 0x4a3a2a;
const ROOFS2 = [0x9a5a44, 0x8a6a50, C.slate];

/** Grume couchée le long de x local (tournée de `ry`), centre à la hauteur y : écorce et bouts sciés clairs */
function log(p: Parts, x: number, y: number, z: number, r: number, len: number, ry: number, seed: number, seg = 7) {
  p.add(new THREE.CylinderGeometry(r, r * 1.04, len, seg).rotateZ(PI / 2), x, y, z, dk(H(seed, 1) < 0.5 ? BARK : BARKD, 0.92 + H(seed, 2) * 0.16), ry);
  for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.004, seg).rotateZ(PI / 2), x + Math.cos(ry) * s * len / 2, y, z - Math.sin(ry) * s * len / 2, END, ry);
}
/** Pile de grumes en pyramide, le long de x local tourné de `ry` */
function logPile(p: Parts, x: number, z: number, rows: number, len: number, ry: number, r: number, seed: number, seg = 7) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let row = 0; row < rows; row++) for (let i = 0; i < rows - row; i++) {
    const u = (i - (rows - row - 1) / 2) * r * 2.05, y = 0.012 + r + row * r * 1.75;
    log(p, x + s * u, y, z + c * u, r * (0.92 + H(i + row * 7, seed) * 0.14), len - H(i, seed + row) * 0.03, ry, seed + i + row * 11, seg);
  }
}
/** Pile de planches sur leurs cales (des lattes en travers entre chaque lit, pour que l'air passe), le long de x local */
function stickered(p: Parts, x: number, z: number, layers: number, L: number, W: number, ry: number, seed: number) {
  const f = new Fr(p, x, z, ry), n = 3, bw = W / n - 0.004;
  for (const u of [-L * 0.4, 0, L * 0.4]) f.box(0.018, 0.016, W + 0.01, u, 0, 0, dk(C.darkwood, 0.9));
  for (let k = 0; k < layers; k++) {
    const y = 0.016 + k * 0.022;
    for (let i = 0; i < n; i++) f.box(L - H(i, seed + k) * 0.02, 0.012, bw, (H(i, seed + k + 9) - 0.5) * 0.01, y, -W / 2 + bw / 2 + 0.002 + i * (bw + 0.004), dk(PLANK, 0.88 + H(i + k * 3, seed) * 0.14));
    if (k < layers - 1) for (const u of [-L * 0.4, 0, L * 0.4]) f.box(0.01, 0.008, W + 0.006, u, y + 0.012, 0, dk(C.wood, 0.85));
  }
}
/** Chevalet de charpentier (deux pieds en A et une traverse), le long de z local */
function trestle(f: Fr, x: number, z: number, h = 0.07) {
  for (const s of [-1, 1]) for (const d of [-1, 1]) f.tube([x + d * 0.022, 0, z + s * 0.035], [x, h, z + s * 0.035], 0.004, C.darkwood);
  f.box(0.016, 0.012, 0.09, x, h, z, C.wood);
}
/** Sapin de lisière : tronc et trois étages de cônes */
function conifer(p: Parts, x: number, z: number, h: number, seed: number) {
  p.cyl(0.012, 0.016, h * 0.3, 5, x, 0.012, z, C.darkwood);
  for (let k = 0; k < 3; k++) p.cone(h * (0.2 - k * 0.045), h * 0.42, 7, x, 0.012 + h * (0.18 + k * 0.22), z, dk(k % 2 ? 0x4f7a44 : 0x5f8a4c, 0.94 + H(k, seed) * 0.1));
}
/** Souche, sa hache plantée */
function stumpAxe(p: Parts, x: number, z: number, axe = true) {
  p.cyl(0.042, 0.05, 0.05, 8, x, 0.012, z, BARK); p.cyl(0.038, 0.038, 0.004, 8, x, 0.062, z, END);
  if (axe) { p.add(new THREE.BoxGeometry(0.008, 0.1, 0.008).translate(0, 0.05, 0), x + 0.01, 0.062, z, C.darkwood, 0, false, 0.5); p.box(0.03, 0.022, 0.006, x + 0.004, 0.058, z, IRON, 0, false, 0.5); }
}
/** Sol : terre battue (disque à partir du Moyen Âge), taches de sciure, copeaux, touffes d'herbe au bord */
function ground(p: Parts, seed: number, disc: number | null) {
  if (disc != null) p.cyl(0.46, 0.47, 0.012, 16, 0, 0, 0, disc);
  for (let i = 0; i < 8; i++) {
    const a = H(i, seed) * PI * 2, d = H(i, seed + 1) * 0.34;
    p.cyl(0.04 + H(i, seed + 2) * 0.05, 0.05 + H(i, seed + 2) * 0.05, 0.003, 7, Math.cos(a) * d, 0.009, Math.sin(a) * d, i % 3 ? dk(DUSTW, 0.92 + H(i, seed + 3) * 0.1) : dk(EARTH, 0.9));
  }
  for (let i = 0; i < 26; i++) p.box(0.014, 0.004, 0.008, -0.42 + H(i, seed + 4) * 0.84, 0.013, -0.2 + H(i, seed + 5) * 0.62, dk(END, 0.9 + H(i, seed + 6) * 0.15), H(i, seed + 7) * 3);
  for (let i = 0; i < 12; i++) {
    const a = H(i, seed + 8) * PI * 2, d = 0.44 + H(i, seed + 9) * 0.03;
    if (Math.sin(a) < -0.2) continue;
    p.sphere(0.012 + H(i, seed + 10) * 0.012, Math.cos(a) * d, 0.012, Math.sin(a) * d, H(i, seed + 11) < 0.5 ? GRASS : GRASSD, 0, 0.7);
  }
}
/** Disque (roue, volant) d'axe `axis` centré sur l'origine des pièces `q` */
function disc(q: Parts, r: number, t: number, axis: V3, color: number, seg = 14, at: V3 = [0, 0, 0]) {
  const g = new THREE.CylinderGeometry(r, r, t, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...axis).normalize()));
  q.add(g, at[0], at[1], at[2], color);
}
/** Pièce qui va et vient (scie) : balancement régulier du kit, à défaut celui du vent */
function rock(K: ModelKit, pivot: V3, axis: V3, amp: number, freq: number) { return (K.swing ?? K.sway)(pivot, axis, amp, freq); }

/**
 * Antiquité : l'appentis de tuiles et son mur de planches où pendent les scies, la fosse des scieurs de long (l'un debout sur
 * la grume, l'autre dans la fosse, la grande scie qui va et vient), la pile de grumes, le bœuf qui en traîne une, le
 * charpentier qui équarrit une poutre à l'herminette
 */
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 13, crew = CREW[1], wear = (i: number) => crew.body[i % crew.body.length];
  ground(p, 21 + s0, null);
  // l'appentis : quatre poteaux, toit de tuiles, mur de planches au fond, outils pendus
  for (const [x, z] of [[-0.42, -0.42], [-0.02, -0.42], [-0.42, -0.2], [-0.02, -0.2]]) p.box(0.022, 0.2, 0.022, x, 0.012, z, C.darkwood);
  tiledRoof(p, -0.22, 0.212, -0.31, 0.46, 0.3, 0.09, C.terracotta, C.wood, 0, 4);
  for (let i = 0; i < 10; i++) p.box(0.04, 0.2, 0.008, -0.4 + i * 0.042, 0.012, -0.428, dk(C.wood, 0.86 + H(i, 3 + s0) * 0.16));
  p.box(0.2, 0.012, 0.004, -0.28, 0.15, -0.422, dk(IRON, 1.3)); for (let i = 0; i < 9; i++) p.box(0.006, 0.008, 0.004, -0.37 + i * 0.022, 0.142, -0.42, dk(IRON, 1.3));
  for (const s of [-1, 1]) p.box(0.012, 0.03, 0.012, -0.28 + s * 0.11, 0.144, -0.42, C.wood);
  p.box(0.006, 0.08, 0.006, -0.1, 0.08, -0.42, C.darkwood); p.box(0.026, 0.02, 0.006, -0.094, 0.15, -0.42, IRON);
  stickered(p, -0.28, -0.3, 4, 0.24, 0.12, 0, 30 + s0);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) p.add(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 5).rotateX(PI / 2), -0.08 + i * 0.03 + k * 0.015, 0.026 + k * 0.026, -0.36, dk(BARK, 0.9 + H(i, k) * 0.2));
  lantern(p, -0.02, 0.2, -0.186);

  // la fosse des scieurs de long : trou bordé de planches et de terre remuée, deux traverses, la grume dessus
  const px = 0.17, pz = -0.19;
  p.box(0.34, 0.002, 0.12, px, 0.008, pz, PIT);
  for (const s of [-1, 1]) { p.box(0.36, 0.01, 0.012, px, 0.006, pz + s * 0.066, C.darkwood); p.box(0.38, 0.016, 0.03, px, 0.004, pz + s * 0.09, dk(EARTH, 0.85)); }
  for (const x of [px - 0.12, px + 0.1]) p.box(0.026, 0.026, 0.2, x, 0.012, pz, C.darkwood);
  log(p, px - 0.04, 0.083, pz, 0.045, 0.3, 0, 40 + s0);
  // le trait de scie et les deux moitiés qui s'écartent au bout déjà scié
  p.box(0.1, 0.004, 0.004, px + 0.05, 0.129, pz, 0x3a2a1e);
  for (const s of [-1, 1]) p.box(0.1, 0.08, 0.04, px + 0.16, 0.044, pz + s * 0.022, dk(PLANK, 0.92));
  // le scieur du haut debout sur la grume, celui d'en bas dans la fosse ; la grande scie qui va et vient entre eux
  person(f, px + 0.11, pz, -PI / 2, wear(0), { y: 0.128, arms: 'front' });
  person(f, px + 0.0, pz, PI / 2, wear(1), { y: -0.05, arms: 'up' });
  const saw = rock(K, [px + 0.06, 0.09, pz], [0, 0, 1], 0.09, 1.1);
  saw.box(0.034, 0.3, 0.005, 0, -0.14, 0, 0xc8ccd2);
  saw.box(0.006, 0.006, 0.07, 0, 0.16, 0, C.wood); saw.box(0.006, 0.006, 0.05, 0, -0.15, 0, C.wood);

  // la pile de grumes à droite, et le bœuf qui en amène une, traînée sur le sol, son bouvier à côté
  logPile(p, 0.34, 0.08, 3, 0.26, PI / 2, 0.034, 50 + s0);
  const oxf = new Fr(p, 0.06, 0.33, PI); ox(oxf);
  log(p, 0.28, 0.046, 0.33, 0.034, 0.22, 0, 60 + s0);
  tubeW(p, [0.155, 0.07, 0.33], [0.17, 0.05, 0.33], 0.004, ROPE, false, 4);
  person(f, 0.04, 0.42, -PI / 2, wear(2), { arms: 'one' });
  p.box(0.004, 0.12, 0.004, 0.0, 0.1, 0.42, C.darkwood, 0, false, 0.6);

  // le charpentier qui équarrit une poutre posée sur deux chevalets ; copeaux en tas
  trestle(f, -0.33, 0.12); trestle(f, -0.13, 0.12);
  p.box(0.3, 0.04, 0.042, -0.23, 0.082, 0.12, dk(PLANK, 0.95));
  log(p, -0.12, 0.102, 0.12, 0.022, 0.08, 0, 70 + s0, 6);
  mason(K, f, -0.22, 0.2, PI, wear(1), 0.4);
  for (let i = 0; i < 10; i++) p.box(0.016, 0.004, 0.01, -0.3 + H(i, 80) * 0.16, 0.014, 0.16 + H(i, 81) * 0.06, END, H(i, 82) * 3);

  // seconde passe : la meule à aiguiser et sa manivelle, le billot et la hache, le brasero, l'amphore, le seau, un sapin
  p.box(0.012, 0.06, 0.05, -0.04, 0.012, 0.0, C.darkwood); p.box(0.012, 0.06, 0.05, 0.02, 0.012, 0.0, C.darkwood);
  disc(p, 0.035, 0.016, [1, 0, 0], 0xb8ae9a, 12, [-0.01, 0.085, 0.0]);
  p.box(0.07, 0.006, 0.006, -0.01, 0.083, 0.0, IRON);
  stumpAxe(p, -0.4, 0.34);
  brazier(p, -0.06, 0.32);
  p.add(new THREE.SphereGeometry(0.026, 7, 5).scale(1, 1.4, 1), -0.44, 0.05, -0.08, 0xc87a54); p.cyl(0.01, 0.014, 0.02, 6, -0.44, 0.08, -0.08, 0xc87a54);
  p.cyl(0.02, 0.016, 0.03, 7, 0.06, 0.012, -0.08, C.wood); p.cyl(0.018, 0.018, 0.002, 7, 0.06, 0.04, -0.08, 0x7aa8c0);
  conifer(p, 0.42, -0.42, 0.34, 7 + s0);
  for (let i = 0; i < 3; i++) p.add(new THREE.DodecahedronGeometry(0.03 + H(i, 90 + s0) * 0.015, 0), 0.43 - i * 0.04, 0.03, -0.12 - i * 0.07, i % 2 ? LEAF : GRASSD, i);
  // lanières d'écorce en tas, rouleau de corde, panier de coins, la grume qu'on écorce au pied de la pile
  for (let k = 0; k < 6; k++) p.box(0.09, 0.004, 0.018, 0.16 + H(k, 95) * 0.05, 0.014 + k * 0.003, 0.13 + H(k, 96) * 0.04, k % 2 ? BARK : BARKD, H(k, 97) * 2);
  p.add(new THREE.TorusGeometry(0.02, 0.006, 4, 10).rotateX(PI / 2), -0.44, 0.018, 0.22, ROPE);
  p.cyl(0.026, 0.02, 0.03, 8, -0.36, 0.012, -0.06, 0xb8946a); for (let i = 0; i < 4; i++) p.box(0.008, 0.02, 0.014, -0.37 + i * 0.008, 0.04, -0.06, END, i);
  log(p, 0.18, 0.045, 0.06, 0.032, 0.2, 0.25, 98 + s0);
  for (let i = 0; i < 3; i++) p.box(0.04, 0.002, 0.066, 0.13 + i * 0.05, 0.078 - i * 0.004, 0.06 - (0.13 + i * 0.05 - 0.18) * 0.25, END, 0.25);
}

/**
 * Moyen Âge : l'atelier à colombages au fond (fenêtres à volets, enseigne), la halle ouverte où la scie à cadre attaque une
 * grume sur son chariot, le manège où tourne un bœuf, l'arbre de transmission au-dessus du sol qui mène la manivelle de la scie,
 * les planches qui sèchent, la pile de grumes, le charpentier à son chevalet
 */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 13, crew = CREW[2], wear = (i: number) => crew.body[i % crew.body.length];
  const hat = crew.hat, roof = ROOFS2[v];
  ground(p, 31 + s0, EARTH);
  // l'atelier : soubassement de pierre, murs crème, pans de bois, toit de tuiles (de bardeaux ou d'ardoise selon la case)
  const wx = -0.17, wz = -0.33, ww = 0.52, wd = 0.22, wh = 0.2;
  p.box(ww + 0.01, 0.03, wd + 0.01, wx, 0.012, wz, C.darkstone);
  p.box(ww, wh - 0.03, wd, wx, 0.042, wz, C.cream);
  const zf = wz + wd / 2 + 0.003;
  for (let i = 0; i <= 4; i++) p.box(0.014, wh - 0.03, 0.006, wx - ww / 2 + 0.007 + i * ((ww - 0.014) / 4), 0.042, zf, C.darkwood);
  for (const y of [0.04, 0.12, wh + 0.004]) p.box(ww, 0.012, 0.006, wx, y, zf, C.darkwood);
  for (const i of [0, 3]) { const x0 = wx - ww / 2 + 0.014 + i * ((ww - 0.014) / 4); beam(p, [x0, 0.13, zf], [x0 + 0.115, 0.2, zf], 0.01, C.darkwood); }
  for (const s of [-1, 1]) p.box(0.006, wh - 0.03, 0.014, wx + s * (ww / 2 + 0.002), 0.042, wz, C.darkwood);
  tiledRoof(p, wx, 0.212, wz, ww, wd, 0.13, roof, C.cream, 0, 5);
  p.box(0.07, 0.13, 0.008, -0.05, 0.012, zf + 0.002, C.door); p.box(0.012, 0.012, 0.004, -0.03, 0.07, zf + 0.007, IRON);
  for (const x of [-0.33, -0.19]) {
    p.box(0.046, 0.046, 0.006, x, 0.07, zf + 0.002, 0xf2d39a, 0, true);
    for (const s of [-1, 1]) p.box(0.022, 0.05, 0.006, x + s * 0.036, 0.068, zf + 0.004, dk(roof, 1.1));
    p.box(0.06, 0.008, 0.02, x, 0.064, zf + 0.01, C.darkwood);
  }
  p.box(0.09, 0.035, 0.006, -0.05, 0.158, zf + 0.004, C.wood); p.box(0.06, 0.008, 0.004, -0.05, 0.172, zf + 0.008, IRON);
  for (let i = 0; i < 6; i++) p.box(0.004, 0.006, 0.004, -0.075 + i * 0.01, 0.166, zf + 0.008, IRON);

  // la halle ouverte de la scie : quatre poteaux, toit sur l'atelier
  const hx = -0.24, hz = -0.02;
  for (const [x, z] of [[-0.42, -0.15], [-0.06, -0.15], [-0.42, 0.11], [-0.06, 0.11]]) p.box(0.02, 0.22, 0.02, x, 0.012, z, C.darkwood);
  for (const s of [-1, 1]) beam(p, [-0.06, 0.15, hz + s * 0.13], [-0.06 - 0.05, 0.22, hz + s * 0.13], 0.008, C.darkwood);
  tiledRoof(p, hx, 0.232, hz, 0.42, 0.3, 0.09, roof, C.wood, 0, 4);
  // le chemin du chariot : deux longrines, le chariot et sa grume
  for (const s of [-1, 1]) p.box(0.48, 0.014, 0.016, -0.22, 0.012, hz + s * 0.035, C.darkwood);
  p.box(0.22, 0.014, 0.09, -0.3, 0.026, hz, C.wood);
  log(p, -0.29, 0.082, hz, 0.042, 0.28, 0, 40 + s0);
  for (let k = 0; k < 3; k++) p.box(0.12, 0.004, 0.08 - k * 0.012, -0.1 + k * 0.004, 0.13 + k * 0.006 - 0.05, hz, dk(PLANK, 0.95 - k * 0.04));
  // la scie à cadre : deux montants, le chapeau, le cadre et sa lame qui vont et viennent
  const sx = -0.12;
  for (const s of [-1, 1]) p.box(0.018, 0.24, 0.018, sx, 0.012, hz + s * 0.07, C.darkwood);
  p.box(0.03, 0.02, 0.16, sx, 0.252, hz, C.darkwood);
  const sash = rock(K, [sx, 0.24, hz], [0, 0, 1], 0.06, 1.6);
  for (const s of [-1, 1]) sash.box(0.012, 0.2, 0.012, 0, -0.2, s * 0.05, C.wood);
  for (const y of [-0.02, -0.2]) sash.box(0.012, 0.012, 0.11, 0, y, 0, C.wood);
  sash.box(0.016, 0.18, 0.003, 0, -0.2, 0, dk(IRON, 1.5));
  // l'arbre de transmission au-dessus du sol, du manège à la manivelle de la scie, sur un chevalet ; la manivelle tourne
  const G: V3 = [0.27, 0.2, 0.25], M: V3 = [sx + 0.04, 0.2, hz + 0.1];
  tubeW(p, G, M, 0.01, C.darkwood, false, 6);
  const mid: V3 = [(G[0] + M[0]) / 2, 0.2, (G[2] + M[2]) / 2];
  for (const s of [-1, 1]) tubeW(p, [mid[0] + s * 0.03, 0.012, mid[2] - s * 0.015], [mid[0], 0.2, mid[2]], 0.007, C.darkwood, false, 4);
  const ax: V3 = [G[0] - M[0], 0, G[2] - M[2]], crank = K.turn(M, ax, 0.5);
  disc(crank, 0.045, 0.014, ax, C.wood, 10);
  crank.box(0.008, 0.008, 0.04, 0, 0.03, 0, IRON);
  tubeW(p, [M[0], 0.17, M[2]], [sx, 0.06, hz + 0.05], 0.005, C.darkwood, false, 4);

  // le manège : piste foulée, poteau, la grande roue dentée en haut, le bras et le bœuf qui tourne
  p.cyl(0.19, 0.2, 0.004, 16, G[0], 0.012, G[2], dk(EARTH, 0.82));
  p.cyl(0.11, 0.11, 0.005, 12, G[0], 0.012, G[2], dk(EARTH, 1.02));
  p.cyl(0.022, 0.026, 0.22, 7, G[0], 0.012, G[2], C.darkwood);
  const gin = K.turn([G[0], 0.012, G[2]], [0, 1, 0], 0.07);
  gin.add(new THREE.TorusGeometry(0.085, 0.01, 4, 16).rotateX(PI / 2), 0, 0.2, 0, C.wood);
  for (let k = 0; k < 4; k++) gin.box(0.17, 0.01, 0.012, 0, 0.196, 0, C.darkwood, (k * PI) / 4);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2; gin.box(0.01, 0.014, 0.01, Math.cos(a) * 0.085, 0.208, -Math.sin(a) * 0.085, C.darkwood, a); }
  gin.box(0.18, 0.014, 0.014, 0.09, 0.1, 0, C.wood);
  beam(gin, [0, 0.19, 0], [0.12, 0.105, 0], 0.008, C.darkwood);
  ox(new Fr(gin, 0.17, 0, PI / 2, 1, 0));
  // le bouvier qui le mène, sa badine
  person(f, 0.45, 0.06, -2.3, wear(2), { arms: 'one', hat, hatColor: crew.hatColor });
  p.box(0.004, 0.1, 0.004, 0.43, 0.15, 0.08, C.darkwood, 0, false, -0.7);

  // le scieur qui pousse le chariot, les planches qui sèchent, le charpentier à son chevalet
  person(f, -0.36, 0.08, PI * 0.9, wear(0), { arms: 'front', hat, hatColor: crew.hatColor });
  stickered(p, -0.31, 0.3, 5, 0.24, 0.13, 0, 50 + s0);
  trestle(f, -0.06, 0.32); trestle(f, 0.1, 0.32);
  p.box(0.24, 0.03, 0.04, 0.02, 0.082, 0.32, dk(PLANK, 0.95));
  mason(K, f, 0.02, 0.41, PI, wear(3), 0.2, 0, hat, crew.hatColor);
  logPile(p, 0.27, -0.3, 3, 0.3, 0, 0.034, 60 + s0);

  // seconde passe : la lanterne de la halle, le tonneau de pluie à l'angle, les copeaux en tas, la scie de long au mur
  lantern(p, -0.06, 0.2, 0.124);
  p.cyl(0.03, 0.028, 0.07, 9, 0.13, 0.012, -0.2, C.wood); for (const y of [0.025, 0.06]) p.cyl(0.031, 0.031, 0.006, 9, 0.13, y, -0.2, IRON);
  p.cyl(0.026, 0.026, 0.002, 9, 0.13, 0.083, -0.2, 0x6a90a8);
  p.cone(0.05, 0.04, 8, -0.06, 0.012, 0.18, DUSTW);
  stumpAxe(p, 0.44, 0.42, false);
  // jardinières aux fenêtres, le banc près de la porte, une roue de charrette contre le mur, le bois de chauffe sous l'avant-toit
  for (const x of [-0.33, -0.19]) { p.box(0.05, 0.014, 0.016, x, 0.05, zf + 0.012, C.wood); for (let i = 0; i < 3; i++) p.sphere(0.009, x - 0.015 + i * 0.015, 0.068, zf + 0.012, i % 2 ? 0xe86a6a : 0xf2d24a); }
  p.box(0.08, 0.01, 0.024, 0.04, 0.04, zf + 0.02, C.wood); for (const s of [-1, 1]) p.box(0.008, 0.03, 0.02, 0.04 + s * 0.032, 0.012, zf + 0.02, C.darkwood);
  p.add(new THREE.TorusGeometry(0.045, 0.006, 4, 12), 0.1, 0.06, zf + 0.01, C.darkwood, 0, false, 0, 0.25);
  for (let k = 0; k < 3; k++) p.box(0.006, 0.09, 0.006, 0.1, 0.06, zf + 0.012, C.darkwood, 0, false, k * PI / 3);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) p.add(new THREE.CylinderGeometry(0.013, 0.013, 0.08, 5).rotateZ(PI / 2), -0.458, 0.026 + k * 0.024, -0.38 + i * 0.028 + (k % 2) * 0.012, dk(BARK, 0.9 + H(i, k + 5) * 0.2));
  for (let i = 0; i < 3; i++) p.add(new THREE.DodecahedronGeometry(0.03 + H(i, 90 + s0) * 0.015, 0), -0.45 + i * 0.03, 0.03, 0.18 + i * 0.06, i % 2 ? LEAF : GRASSD, i);
}

/**
 * Âge industriel : la halle de brique et son lanterneau, la haute cheminée qui fume, la chaudière et le volant de la machine à
 * vapeur, la courroie jusqu'à la scie circulaire, le chariot de grume sur ses rails, le parc à bois et ses piles couvertes,
 * le bec de gaz
 */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 13, crew = CREW[3], wear = (i: number) => crew.body[i % crew.body.length];
  const hat = crew.hat;
  ground(p, 41 + s0, dk(EARTH, 0.92));
  // la halle : soubassement, brique, pilastres, fenêtres cintrées, grande porte, toit d'ardoise et lanterneau vitré
  const wx = -0.14, wz = -0.33, ww = 0.58, wd = 0.22, wh = 0.24;
  p.box(ww + 0.01, 0.025, wd + 0.01, wx, 0.012, wz, C.darkstone);
  p.box(ww, wh - 0.025, wd, wx, 0.037, wz, C.darkbrick);
  const zf = wz + wd / 2 + 0.003;
  for (let i = 0; i <= 4; i++) p.box(0.022, wh - 0.025, 0.008, wx - ww / 2 + 0.011 + i * ((ww - 0.022) / 4), 0.037, zf, dk(C.darkbrick, 0.86));
  p.box(ww + 0.006, 0.014, 0.012, wx, wh, zf, C.cream);
  for (const i of [0, 3]) {
    const x = wx - ww / 2 + 0.011 + (i + 0.5) * ((ww - 0.022) / 4);
    p.box(0.05, 0.075, 0.006, x, 0.07, zf + 0.002, 0xffd890, 0, true);
    p.add(new THREE.CylinderGeometry(0.025, 0.025, 0.006, 8, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), x, 0.145, zf + 0.002, 0xffd890, PI / 2, true);
    p.box(0.06, 0.01, 0.01, x, 0.062, zf + 0.006, C.cream);
  }
  p.box(0.13, 0.17, 0.006, wx, 0.037, zf + 0.001, 0x3a3028);
  p.box(0.15, 0.016, 0.01, wx, 0.205, zf + 0.004, C.cream);
  tiledRoof(p, wx, wh + 0.012, wz, ww, wd, 0.12, C.slate, C.darkbrick, 0, 5, 0.02);
  p.box(0.3, 0.04, 0.05, wx, wh + 0.012 + 0.11, wz, dk(C.slate, 0.9));
  p.box(0.28, 0.022, 0.052, wx, wh + 0.012 + 0.118, wz, 0xffd890, 0, true);
  p.gable(0.32, 0.035, 0.07, wx, wh + 0.012 + 0.15, wz, C.slate);
  // la cheminée : socle carré, fût de brique qui s'affine, couronne ; la fumée
  const cx = 0.32, cz = -0.38;
  p.box(0.1, 0.12, 0.1, cx, 0.012, cz, C.darkbrick);
  p.cyl(0.032, 0.046, 0.5, 8, cx, 0.132, cz, dk(C.darkbrick, 0.92));
  for (const y of [0.5, 0.6]) p.cyl(0.04, 0.04, 0.02, 8, cx, y, cz, dk(C.darkbrick, 0.75));
  K.smoke(cx, 0.64, cz, 2);
  // la chaudière sous son auvent de tôle, la porte du foyer rougeoie ; la machine, son volant qui tourne
  for (const [x, z] of [[0.2, -0.26], [0.44, -0.26], [0.2, -0.08], [0.44, -0.08]]) p.box(0.012, 0.2, 0.012, x, 0.012, z, 0x4a4a52);
  p.add(new THREE.BoxGeometry(0.28, 0.01, 0.22), 0.32, 0.215, -0.17, 0x6a7480, 0, false, 0, -0.12);
  for (let k = 0; k < 7; k++) p.add(new THREE.BoxGeometry(0.004, 0.012, 0.22), 0.2 + k * 0.04, 0.222, -0.17, 0x5d6878, 0, false, 0, -0.12);
  p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 12).rotateZ(PI / 2), 0.34, 0.08, -0.2, 0x3c3c42);
  for (const x of [0.28, 0.34, 0.4]) p.add(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 12).rotateZ(PI / 2), x, 0.08, -0.2, 0xb08a4a);
  p.box(0.05, 0.03, 0.05, 0.34, 0.012, -0.2, 0x5a4a40);
  p.box(0.004, 0.03, 0.03, 0.43, 0.065, -0.2, 0xff7a3a, 0, true);
  p.cyl(0.012, 0.012, 0.05, 6, 0.3, 0.13, -0.2, 0x3c3c42); p.cyl(0.006, 0.006, 0.02, 5, 0.37, 0.13, -0.2, 0xb08a4a);
  K.smoke(0.3, 0.2, -0.2, 1);
  const fw: V3 = [0.2, 0.1, -0.02];
  p.box(0.05, 0.03, 0.08, 0.2, 0.012, -0.02, 0x4a4a52);
  const wheel = K.turn(fw, [1, 0, 0], -0.6);
  wheel.add(new THREE.TorusGeometry(0.065, 0.01, 4, 16).rotateY(PI / 2), 0, 0, 0, 0x3c3c42);
  for (let k = 0; k < 3; k++) wheel.add(new THREE.BoxGeometry(0.008, 0.13, 0.008).rotateX((k * PI) / 3), 0, 0, 0, 0x4a4a52);
  // la courroie jusqu'à la poulie de la scie
  const sp: V3 = [0.03, 0.08, 0.12];
  for (const s of [-1, 1]) tubeW(p, [fw[0] - 0.01, fw[1] + s * 0.062, fw[2]], [sp[0], sp[1] + s * 0.02, sp[2]], 0.004, 0x5a3a2a, false, 4);
  // le banc de scie, la lame circulaire qui tourne, le tas de sciure ; les rails et le chariot de grume
  p.box(0.08, 0.07, 0.16, 0.03, 0.012, 0.12, 0x5a5a60);
  p.box(0.1, 0.008, 0.18, 0.02, 0.082, 0.12, dk(C.wood, 0.9));
  const blade = K.turn([-0.012, 0.1, 0.12], [1, 0, 0], 2);
  disc(blade, 0.05, 0.003, [1, 0, 0], 0xc8ccd2, 16);
  for (let k = 0; k < 8; k++) blade.add(new THREE.BoxGeometry(0.004, 0.012, 0.012).rotateX((k * PI) / 4).translate(0, Math.cos((k * PI) / 4) * 0.05, Math.sin((k * PI) / 4) * 0.05), 0, 0, 0, 0xa8acb2);
  disc(p, 0.022, 0.012, [1, 0, 0], 0x3c3c42, 10, [sp[0] + 0.03, sp[1], sp[2]]);
  p.cone(0.06, 0.05, 8, 0.12, 0.012, 0.2, DUSTW);
  for (let z = -0.12; z <= 0.44; z += 0.05) p.box(0.1, 0.008, 0.018, -0.07, 0.012, z, C.darkwood);
  for (const s of [-1, 1]) p.box(0.008, 0.01, 0.58, -0.07 + s * 0.032, 0.02, 0.16, 0x6a6a70);
  p.box(0.08, 0.02, 0.2, -0.07, 0.03, 0.3, 0x5a4a3c);
  for (const dz of [-0.07, 0.07]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 8).rotateZ(PI / 2), -0.07 + s * 0.032, 0.03, 0.3 + dz, 0x2a2a2e);
  log(p, -0.07, 0.094, 0.26, 0.044, 0.3, PI / 2, 40 + s0);
  for (const s of [-1, 1]) p.box(0.012, 0.03, 0.012, -0.07 + s * 0.05, 0.05, 0.36, IRON);

  // le parc à bois : deux piles de planches sous leur petit toit, la pile de grumes, le bec de gaz
  for (const z of [0.14, 0.34]) {
    stickered(p, 0.32, z, 5, 0.2, 0.12, 0, 50 + s0 + Math.round(z * 10));
    p.add(new THREE.BoxGeometry(0.24, 0.008, 0.15), 0.32, 0.15, z, dk(C.wood, 0.8), 0, false, 0, -0.08);
  }
  logPile(p, -0.3, 0.28, 3, 0.26, 0, 0.034, 60 + s0);
  p.cyl(0.008, 0.012, 0.25, 6, 0.13, 0.012, 0.42, 0x2e3a3a);
  p.box(0.03, 0.035, 0.03, 0.13, 0.26, 0.42, 0xffe0a0, 0, true); p.cone(0.024, 0.02, 4, 0.13, 0.295, 0.42, 0x2e3a3a);

  // les ouvriers : le scieur au banc, celui qui pousse le chariot, celui qui emporte une planche, le chauffeur
  person(f, 0.1, 0.12, -PI / 2, wear(0), { arms: 'front', hat, hatColor: crew.hatColor });
  person(f, -0.07, 0.45, PI, wear(1), { arms: 'front', hat, hatColor: crew.hatColor });
  person(f, 0.18, 0.3, PI * 0.5, wear(2), { arms: 'up', hat, hatColor: crew.hatColor });
  p.box(0.22, 0.008, 0.026, 0.18, 0.205, 0.3, PLANK);
  mason(K, f, 0.42, 0.0, PI, wear(3), 0.6, 0, hat, crew.hatColor);

  // seconde passe : tonneaux d'huile, caisse, sacs de sciure, la cloche de la pause, un sapin
  for (const [x, z] of [[-0.44, -0.12], [-0.4, -0.06]]) { p.cyl(0.024, 0.024, 0.06, 9, x, 0.012, z, 0x5a6a48); p.cyl(0.025, 0.025, 0.005, 9, x, 0.05, z, IRON); }
  p.box(0.06, 0.05, 0.05, -0.44, 0.012, 0.04, C.wood);
  for (let i = 0; i < 3; i++) p.sphere(0.024, 0.06 + i * 0.03, 0.03, -0.12 + (i % 2) * 0.01, 0xd8c8a0, 0, 0.8);
  p.box(0.008, 0.1, 0.008, -0.44, 0.22, -0.2, C.darkwood); p.cone(0.014, 0.02, 6, -0.44, 0.3, -0.2, 0xb08a4a);
  // l'enseigne peinte au-dessus de la porte et sa lampe, la charrette à bras chargée de planches, la brouette de sciure
  p.box(0.2, 0.034, 0.006, wx, 0.215, zf + 0.008, C.cream); p.box(0.16, 0.012, 0.004, wx, 0.226, zf + 0.012, 0x3a4a6a);
  p.box(0.004, 0.02, 0.03, wx, 0.19, zf + 0.02, IRON); p.box(0.024, 0.016, 0.016, wx, 0.175, zf + 0.034, 0xffe0a0, 0, true);
  const hc = new Fr(p, 0.33, -0.01, 0.15);
  hc.box(0.16, 0.012, 0.08, 0, 0.05, 0, C.wood); for (let k = 0; k < 3; k++) hc.box(0.18, 0.01, 0.07, 0.01, 0.062 + k * 0.011, 0, dk(PLANK, 0.94 + (k % 2) * 0.06));
  for (const s of [-1, 1]) { hc.add(new THREE.TorusGeometry(0.034, 0.006, 4, 10), -0.02, 0.034, s * 0.045, C.darkwood); hc.tube([0.08, 0.055, s * 0.03], [0.16, 0.03, s * 0.03], 0.004, C.darkwood); }
  p.box(0.06, 0.03, 0.05, -0.2, 0.03, 0.12, 0x6a6a70, 0.3); p.cone(0.026, 0.022, 6, -0.2, 0.06, 0.12, DUSTW);
  p.add(new THREE.TorusGeometry(0.016, 0.004, 4, 8), -0.24, 0.028, 0.12 + 0.012, 0x2a2a2e, 0.3);
  for (const s of [-1, 1]) tubeW(p, [-0.18 + s * 0.02, 0.04, 0.13], [-0.14 + s * 0.02, 0.03, 0.15], 0.003, C.darkwood, false, 4);
}

const SHEET4 = [0x8a9aa6, 0x9aa88e, 0xa89a86], TRIM4 = [0x2f5f9a, 0x3a7a4a, 0xb8502e];
const YEL = 0xf2c23a, ASPH = 0x6a6e74, GRAVEL = 0xb8b2a6, LIT = 0xfff1c9;
/** Chariot élévateur, fourches vers +x local, une charge de planches cerclées sur les fourches */
function forklift(f: Fr, x: number, z: number, ry: number, body: number, load: boolean, wear: number, hat: number) {
  const g = f.sub(x, z, ry);
  g.box(0.1, 0.05, 0.08, 0, 0.018, 0, body); g.box(0.035, 0.04, 0.07, -0.045, 0.068, 0, dk(body, 0.7));
  for (const u of [-0.032, 0.032]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 8).rotateX(PI / 2), u, 0.018, s * 0.042, 0x1e1e22);
  for (const s of [-1, 1]) { g.box(0.006, 0.13, 0.006, -0.02, 0.068, s * 0.032, IRON); g.box(0.006, 0.17, 0.008, 0.056, 0.02, s * 0.025, 0x3a3a40); }
  g.box(0.075, 0.006, 0.075, -0.02, 0.198, 0, IRON);
  for (const s of [-1, 1]) g.box(0.07, 0.005, 0.012, 0.094, 0.03, s * 0.022, 0x3a3a40);
  person(g, -0.01, 0, PI / 2, wear, { y: 0.035, arms: 'front', hat: 'helmet', hatColor: hat });
  if (load) {
    for (let k = 0; k < 4; k++) g.box(0.08, 0.012, 0.09, 0.1, 0.036 + k * 0.013, 0, dk(PLANK, 0.9 + (k % 2) * 0.08));
    for (const u of [0.07, 0.13]) g.box(0.004, 0.056, 0.094, u, 0.034, 0, 0x2a2a2e);
  }
}
/** Ballot de planches cerclé (le long de x local) sur ses deux cales */
function bundle(f: Fr, x: number, z: number, ry: number, L: number, layers: number, y = 0, color = PLANK) {
  const g = f.sub(x, z, ry);
  for (const u of [-L * 0.35, L * 0.35]) g.box(0.016, 0.014, 0.1, u, y, 0, dk(C.darkwood, 0.9));
  for (let k = 0; k < layers; k++) g.box(L, 0.014, 0.09, 0, y + 0.014 + k * 0.015, 0, dk(color, 0.88 + H(k, Math.round(x * 40)) * 0.14));
  for (const u of [-L * 0.3, L * 0.3]) g.box(0.004, layers * 0.015 + 0.002, 0.094, u, y + 0.013, 0, 0x2a2a2e);
}
/** Mât d'éclairage : projecteurs doubles en haut */
function floodMast(f: Fr, x: number, z: number, h: number, ry: number, pole = 0x6a707a, lamp = 0xf2f6fa) {
  f.cyl(0.008, 0.012, h, 6, x, 0, z, pole);
  for (const s of [-1, 1]) f.box(0.04, 0.026, 0.018, x + s * 0.024, h - 0.01, z, lamp, true, 0, ry);
  f.box(0.08, 0.006, 0.01, x, h + 0.016, z, pole, false, 0, ry);
}

/**
 * Âge moderne, la scierie mécanique : la grande halle de tôle ouverte sur le devant, où la scie à ruban attaque la grume
 * sur son chariot ; le tapis qui sort les planches jusqu'à l'empileur ; le silo à sciure et son cyclone, relié à la halle
 * par la gaine d'aspiration ; le parc à grumes et la chargeuse jaune qui en soulève une ; le grumier qui livre, le chariot
 * élévateur qui emporte les ballots cerclés, le bungalow du chef de parc et son réverbère
 */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 13, crew = CREW[4], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const sheet = SHEET4[v], trim = TRIM4[v], hat = crew.hatColor;
  ground(p, 51 + s0, GRAVEL);
  // l'aire bétonnée de la halle et de l'empileur, la voie d'asphalte des engins (bandes jaunes)
  f.box(0.6, 0.004, 0.62, -0.18, 0, -0.14, 0xc4c0b8);
  f.box(0.18, 0.004, 0.86, 0.06, 0.001, 0.02, ASPH);
  for (let i = 0; i < 6; i++) f.box(0.006, 0.002, 0.06, 0.06, 0.006, -0.34 + i * 0.15, YEL);
  // la halle : poteaux d'acier, bardage nervuré sur trois côtés, toit à un pan, bandes translucides allumées la nuit
  const hx = -0.2, hz = -0.24, W = 0.54, D = 0.4, HH = 0.26;
  for (const x of [hx - W / 2, hx + W / 2]) for (const z of [hz - D / 2, hz + D / 2]) f.box(0.016, HH, 0.016, x, 0, z, trim);
  f.box(W, HH - 0.01, 0.008, hx, 0, hz - D / 2, sheet);
  for (const s of [-1, 1]) f.box(0.008, HH - 0.01, D, hx + s * W / 2, 0, hz, sheet);
  for (let i = 0; i < 9; i++) f.box(0.006, HH - 0.01, 0.004, hx - W / 2 + 0.03 + i * 0.06, 0, hz - D / 2 + 0.006, dk(sheet, 0.86));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) f.box(0.004, HH - 0.01, 0.006, hx + s * (W / 2 + 0.006), 0, hz - D / 2 + 0.03 + i * 0.066, dk(sheet, 0.86));
  // (le bandeau de couleur et l'enseigne sous l'égout)
  f.box(W + 0.02, 0.03, 0.012, hx, HH - 0.03, hz + D / 2, trim);
  f.box(0.22, 0.022, 0.004, hx - 0.1, HH - 0.026, hz + D / 2 + 0.008, C.white);
  for (let i = 0; i < 7; i++) f.box(0.018, 0.012, 0.003, hx - 0.19 + i * 0.026, HH - 0.021, hz + D / 2 + 0.011, trim);
  f.add(new THREE.BoxGeometry(W + 0.06, 0.012, D + 0.08), hx, HH + 0.03, hz, dk(sheet, 0.78), false, 0, -0.14);
  for (let i = 0; i < 8; i++) f.add(new THREE.BoxGeometry(0.006, 0.008, D + 0.08), hx - W / 2 + 0.04 + i * 0.065, HH + 0.04, hz, dk(sheet, 0.66), false, 0, -0.14);
  for (const x of [hx - 0.12, hx + 0.12]) f.add(new THREE.BoxGeometry(0.07, 0.004, D + 0.02), x, HH + 0.042, hz, 0xd8eef8, true, 0, -0.14);
  // dans la halle : la scie à ruban (deux grands volants l'un sur l'autre, le haut tourne), le chariot de grume sur ses rails
  const bx = hx + 0.1, bz = hz + 0.02;
  f.box(0.06, 0.04, 0.12, bx, 0, bz, 0x3c4650);
  f.box(0.03, 0.2, 0.05, bx + 0.02, 0.04, bz - 0.04, trim);
  f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14).rotateX(PI / 2), bx - 0.01, 0.1, bz - 0.04, 0x5a5a60);
  const wh = K.turn(f.w(bx - 0.01, 0.22, bz - 0.04), [0, 0, 1], 1.6), w = f.on(wh, f.w(bx - 0.01, 0.22, bz - 0.04));
  w.add(new THREE.TorusGeometry(0.05, 0.008, 4, 14), bx - 0.01, 0.22, bz - 0.04, 0x5a5a60);
  for (let k = 0; k < 3; k++) w.box(0.006, 0.1, 0.006, bx - 0.01, 0.17, bz - 0.04, 0x3c4650, false, (k * PI) / 3);
  f.box(0.004, 0.12, 0.004, bx - 0.06, 0.1, bz - 0.04, 0xd8dce2);
  for (const s of [-1, 1]) f.box(W - 0.06, 0.008, 0.008, hx - 0.02, 0.004, bz + s * 0.05, 0x5a5a60);
  f.box(0.2, 0.03, 0.1, hx - 0.12, 0.012, bz, 0x4a5a6a);
  for (const s of [-1, 1]) f.box(0.012, 0.05, 0.012, hx - 0.12 + s * 0.08, 0.04, bz + 0.05, YEL);
  log(p, f.X(hx - 0.12, bz), 0.012 + 0.09, f.Z(hx - 0.12, bz), 0.044, 0.28, 0, 40 + s0);
  person(f, hx - 0.02, bz + 0.13, PI * 0.85, wear(0), { arms: 'front', hat: 'helmet', hatColor: hat });
  // le poste du scieur, sa cabine vitrée allumée au fond à gauche ; les néons sous le toit
  f.box(0.1, 0.12, 0.09, hx - 0.2, 0, hz - 0.12, 0xd8dce2); f.box(0.09, 0.05, 0.004, hx - 0.2, 0.06, hz - 0.074, 0xbfe0f0, true);
  for (const x of [hx - 0.12, hx + 0.08]) f.box(0.1, 0.006, 0.012, x, HH - 0.02, hz, LIT, true);
  // le tapis des planches : de la halle à l'empileur, rouleaux, planches qui défilent
  const cz0 = hz + D / 2, cz1 = 0.18, cx = bx - 0.03;
  f.box(0.07, 0.008, cz1 - cz0, cx, 0.06, (cz0 + cz1) / 2, 0x3a3a40);
  for (let z = cz0 + 0.02; z < cz1; z += 0.03) f.add(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 5).rotateZ(PI / 2), cx, 0.072, z, 0x8a9096);
  for (const z of [cz0 + 0.04, cz1 - 0.04]) for (const s of [-1, 1]) f.box(0.008, 0.06, 0.008, cx + s * 0.03, 0, z, 0x4a4a52);
  for (let i = 0; i < 3; i++) f.box(0.05, 0.008, 0.07, cx, 0.08, cz0 + 0.06 + i * 0.07, dk(PLANK, 0.92 + i * 0.03));
  // l'empileur : le ballot qui monte, son ouvrier ; les ballots finis, cerclés, alignés
  bundle(f, cx - 0.06, 0.26, PI / 2, 0.2, 5);
  person(f, cx + 0.06, 0.24, -PI / 2, wear(1), { arms: 'front', hat: 'helmet', hatColor: hat });
  bundle(f, -0.43, 0.1, PI / 2, 0.2, 6); bundle(f, -0.33, 0.1, PI / 2, 0.2, 5); bundle(f, -0.43, 0.1, PI / 2, 0.2, 4, 0.104);
  // le silo à sciure : quatre pieds, la cuve et son fond conique, l'échelle à crinoline, le cyclone au sommet, la gaine
  const sx = 0.34, sz = -0.34;
  for (const [dx, dz] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) f.box(0.012, 0.16, 0.012, sx + dx, 0, sz + dz, 0x6a707a);
  f.add(new THREE.ConeGeometry(0.075, 0.08, 10).rotateX(PI), sx, 0.16, sz, 0xb8bcc2);
  f.cyl(0.075, 0.075, 0.24, 12, sx, 0.2, sz, 0xc8ccd2);
  for (const y of [0.26, 0.34, 0.42]) f.cyl(0.077, 0.077, 0.006, 12, sx, y, sz, 0x9aa0a8);
  f.cyl(0.05, 0.075, 0.03, 12, sx, 0.44, sz, 0xb8bcc2);
  f.cyl(0.026, 0.026, 0.06, 8, sx, 0.47, sz, 0xc8ccd2); f.add(new THREE.ConeGeometry(0.026, 0.05, 8).rotateX(PI), sx, 0.47, sz, 0xb8bcc2);
  f.cyl(0.012, 0.012, 0.03, 6, sx, 0.53, sz, 0x9aa0a8);
  for (let i = 0; i < 6; i++) f.box(0.03, 0.004, 0.004, sx - 0.088, 0.2 + i * 0.045, sz, 0x6a707a);
  for (const s of [-1, 1]) f.box(0.004, 0.28, 0.004, sx - 0.088, 0.18, sz + s * 0.014, 0x6a707a);
  f.tube([sx - 0.02, 0.54, sz], [hx + W / 2 - 0.04, HH + 0.07, hz - 0.08], 0.014, 0x9aa0a8, false, 6);
  f.box(0.11, 0.06, 0.1, sx, 0, sz + 0.0, 0x6a8a5a); f.cone(0.05, 0.03, 7, sx, 0.06, sz, DUSTW);
  // le parc à grumes : deux piles, la chargeuse jaune et sa pince qui balance une grume
  logPile(p, 0.34, -0.06, 4, 0.3, 0, 0.03, 60 + s0, 6);
  logPile(p, 0.36, 0.16, 3, 0.26, 0, 0.03, 70 + s0, 5);
  const lx = 0.18, lz = 0.36, L = f.sub(lx, lz, PI / 2 + 0.3);
  L.box(0.12, 0.04, 0.09, 0, 0.022, 0, YEL); L.box(0.05, 0.06, 0.07, -0.03, 0.062, 0, YEL);
  L.box(0.044, 0.044, 0.064, -0.03, 0.07, 0.0, 0x9fc4dc, true);
  for (const u of [-0.04, 0.04]) for (const s of [-1, 1]) L.add(new THREE.CylinderGeometry(0.025, 0.025, 0.018, 8).rotateX(PI / 2), u, 0.024, s * 0.05, 0x1e1e22);
  L.tube([0.04, 0.07, 0], [0.13, 0.2, 0], 0.01, dk(YEL, 0.9)); L.tube([0.13, 0.2, 0], [0.2, 0.18, 0], 0.008, dk(YEL, 0.9));
  const gp = L.w(0.2, 0.18, 0), grab = K.swing ? K.swing(gp, [Math.cos(L.ry), 0, -Math.sin(L.ry)], 0.12, 0.5) : f.p;
  const G = L.on(grab, gp);
  G.box(0.01, 0.05, 0.01, 0.2, 0.13, 0, IRON);
  for (const s of [-1, 1]) G.box(0.006, 0.05, 0.03, 0.2 + s * 0.02, 0.09, 0, IRON, false, s * 0.3);
  G.add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 7).rotateX(PI / 2), 0.2, 0.09, 0, BARK);
  for (const s of [-1, 1]) G.add(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 7).rotateX(PI / 2), 0.2, 0.09, s * 0.1, END);
  // le bûcheron qui tronçonne une grume au sol, la tronçonneuse
  log(p, 0.36, 0.04, 0.34, 0.028, 0.2, 0.2, 80 + s0);
  mason(K, f, 0.37, 0.42, PI, wear(2), 0.3, 0, 'helmet', hat);
  // le chariot élévateur qui emporte un ballot, le chef de parc qui fait signe
  forklift(f, -0.16, 0.38, 0.4, YEL, true, wear(3), hat);
  person(f, -0.02, 0.44, -2.6, 0xf28a3c, { arms: 'out', hat: 'helmet', hatColor: C.white });
  // le bungalow du chef de parc : préfabriqué blanc, fenêtre allumée, marche, climatiseur ; le réverbère et le mât des projecteurs
  const ox = -0.36, oz = 0.36;
  f.box(0.2, 0.11, 0.11, ox, 0.01, oz, 0xeceae4); f.box(0.21, 0.012, 0.12, ox, 0.12, oz, 0x6a707a);
  for (const x of [ox - 0.09, ox + 0.09]) f.box(0.02, 0.01, 0.11, x, 0, oz, 0x6a707a);
  f.box(0.06, 0.04, 0.004, ox + 0.04, 0.06, oz + 0.056, 0xffe8b0, true); f.box(0.03, 0.08, 0.004, ox - 0.05, 0.012, oz + 0.056, 0x5a6a7a);
  f.box(0.04, 0.012, 0.03, ox - 0.05, 0, oz + 0.07, 0x9a9690);
  f.box(0.03, 0.03, 0.02, ox + 0.08, 0.07, oz - 0.065, 0xd8dce2);
  floodMast(f, 0.48, -0.1, 0.42, -PI / 2);
  // seconde passe : palettes, extincteur, benne à chutes, barrières, la pause café sur le banc, l'oiseau sur la pile, un sapin
  for (let k = 0; k < 4; k++) f.box(0.09, 0.012, 0.09, 0.2, k * 0.014, -0.42, k % 2 ? 0xc8a070 : 0xb8905e);
  f.box(0.012, 0.03, 0.012, 0.12, 0, -0.4, 0xd84a3e);
  const B = f.sub(-0.08, -0.43, 0); B.box(0.12, 0.05, 0.06, 0, 0, 0, 0x3a7a4a); for (let i = 0; i < 4; i++) B.box(0.05, 0.008, 0.014, -0.03 + i * 0.02, 0.05, (H(i, 3) - 0.5) * 0.04, PLANK, false, 0, H(i, 4));
  for (let i = 0; i < 3; i++) f.box(0.04, 0.03, 0.008, 0.16 + i * 0.045, 0, 0.18, i % 2 ? C.white : 0xd84a3e);
  f.box(0.07, 0.01, 0.024, -0.2, 0.034, 0.18, C.wood); for (const s of [-1, 1]) f.box(0.006, 0.034, 0.02, -0.2 + s * 0.028, 0, 0.18, IRON);
  person(f, -0.21, 0.2, PI, 0x3a5a8a, { y: -0.03, arms: 'front', hat: 'helmet', hatColor: hat, legs: 0x3a3a48 });
  f.cyl(0.006, 0.006, 0.02, 5, -0.17, 0.044, 0.18, 0xd84a3e);
  f.ball(0.008, 0.34, 0.175, 0.16, 0x4a3a30); f.ball(0.005, 0.346, 0.183, 0.16, 0x4a3a30);
  conifer(p, -0.44, -0.43, 0.3, 9 + s0);
  for (let i = 0; i < 3; i++) p.add(new THREE.DodecahedronGeometry(0.026 + H(i, 91 + s0) * 0.012, 0), 0.44 - i * 0.035, 0.026, 0.44 - i * 0.02, i % 2 ? LEAF : GRASSD, i);
}

const NEON5 = [0x5ae0f0, 0x7af0b0, 0xf0b85a], CLT = 0xe6cfa0, WHITE5 = 0xf2f4f6;
/**
 * Âge futuriste, la scierie robotisée : la halle blanche à voûte vitrée et panneaux solaires où le bras robot guide la
 * grume sous la découpe laser ; les panneaux de bois lamellé qui en sortent, empilés et étiquetés ; la tour de séchage
 * bardée de lames de bois, son anneau de lumière ; la pépinière sous verre où l'on replante ; le grumier électrique sans
 * cabine, le drone qui emporte une planche, l'ingénieure à sa tablette
 */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 13, neon = NEON5[v];
  ground(p, 61 + s0, null);
  // le parvis clair, ses liserés de lumière, l'allée des engins
  f.box(0.92, 0.004, 0.6, -0.02, 0, -0.18, 0xdfe4e8);
  for (const s of [-1, 1]) f.box(0.92, 0.003, 0.008, -0.02, 0.004, -0.18 + s * 0.3, neon, 'neon');
  f.box(0.16, 0.004, 0.38, 0.06, 0.001, 0.29, 0xc4cad0);
  // la halle : socle, voûte vitrée allumée, nervures blanches, panneaux solaires sur le côté, la grande baie
  const hx = -0.2, hz = -0.24, W = 0.56, D = 0.38;
  f.box(W, 0.05, D, hx, 0, hz, WHITE5);
  f.add(new THREE.CylinderGeometry(D / 2, D / 2, W, 14, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 1.15, 1), hx, 0.05, hz, 0xcfeaf4, true);
  for (let i = 0; i < 6; i++) f.add(new THREE.TorusGeometry(D / 2 + 0.004, 0.006, 3, 10, PI).rotateY(PI / 2).scale(1, 1.15, 1), hx - W / 2 + 0.02 + i * (W - 0.04) / 5, 0.05, hz, WHITE5);
  for (let i = 0; i < 4; i++) f.add(new THREE.BoxGeometry(0.12, 0.006, 0.09), hx - 0.2 + i * 0.13, 0.05 + D * 0.5, hz - 0.1, 0x2a3a5a, false, 0, 0.75);
  f.box(W + 0.004, 0.012, 0.012, hx, 0.05, hz + D / 2, neon, 'neon');
  // dans la halle : le portique, le bras robot qui balance sa tête au-dessus de la grume, le trait du laser
  const gx = hx + 0.02, gz = hz + 0.02;
  for (const s of [-1, 1]) f.box(0.016, 0.22, 0.016, gx + s * 0.18, 0.05, gz - 0.1, WHITE5);
  f.box(0.38, 0.02, 0.02, gx, 0.27, gz - 0.1, WHITE5);
  f.box(0.3, 0.03, 0.08, gx - 0.02, 0.05, gz + 0.02, 0x8a96a2);
  log(p, f.X(gx - 0.02, gz + 0.02), 0.012 + 0.12, f.Z(gx - 0.02, gz + 0.02), 0.04, 0.26, 0, 50 + s0);
  f.box(0.003, 0.004, 0.09, gx + 0.04, 0.166, gz + 0.02, 0xff3a5a, 'neon');
  const arm = (K.swing ?? K.sway)(f.w(gx + 0.04, 0.27, gz - 0.1), [1, 0, 0], 0.3, 0.4), A = f.on(arm, f.w(gx + 0.04, 0.27, gz - 0.1));
  A.box(0.03, 0.03, 0.03, gx + 0.04, 0.24, gz - 0.1, 0x8a96a2);
  A.box(0.018, 0.08, 0.018, gx + 0.04, 0.17, gz - 0.1, WHITE5);
  A.box(0.026, 0.02, 0.05, gx + 0.04, 0.18, gz - 0.06, WHITE5);
  A.box(0.012, 0.014, 0.012, gx + 0.04, 0.18, gz - 0.03, neon, 'neon');
  A.box(0.006, 0.006, 0.006, gx + 0.04, 0.168, gz - 0.03, 0xff3a5a, 'neon');
  // la baie : le panneau lamellé qui sort sur ses rouleaux
  f.box(0.08, 0.03, 0.26, gx + 0.1, 0.03, hz + D / 2 + 0.12, 0x8a96a2);
  for (let i = 0; i < 3; i++) f.box(0.07, 0.024, 0.07, gx + 0.1, 0.06, hz + D / 2 + 0.03 + i * 0.08, dk(CLT, 0.95 + i * 0.03));
  // les panneaux lamellés empilés, leurs étiquettes lumineuses, et le robot porteur qui en emporte un
  for (const [x, z, n] of [[-0.42, 0.14, 5], [-0.42, 0.32, 4], [-0.26, 0.14, 3]] as [number, number, number][]) {
    for (let k = 0; k < n; k++) f.box(0.13, 0.026, 0.14, x, 0.006 + k * 0.028, z, dk(CLT, 0.9 + (k % 2) * 0.08));
    for (let k = 0; k < n; k++) f.box(0.13, 0.003, 0.142, x, 0.006 + k * 0.028 + 0.013, z, dk(CLT, 0.78));
    f.box(0.03, 0.016, 0.003, x, 0.02, z + 0.072, neon, 'neon');
  }
  { const g = f.sub(-0.18, 0.36, 0.5); g.box(0.08, 0.03, 0.1, 0, 0.01, 0, WHITE5); g.box(0.084, 0.006, 0.104, 0, 0.012, 0, neon, 'neon'); g.box(0.12, 0.026, 0.12, 0, 0.04, 0, CLT);
    for (const u of [-0.03, 0.03]) for (const s of [-1, 1]) g.cyl(0.012, 0.012, 0.01, 6, u, 0, s * 0.05, 0x2a2a2e); }
  // la tour de séchage : fût bardé de lames de bois verticales, anneaux de lumière, couronne et antenne (la silhouette)
  const tx = 0.34, tz = -0.34;
  f.cyl(0.09, 0.1, 0.04, 10, tx, 0, tz, WHITE5);
  f.cyl(0.075, 0.085, 0.5, 10, tx, 0.04, tz, 0x7a6a5a);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2, r = 0.085 - 0.006; f.box(0.012, 0.48, 0.008, tx + Math.cos(a) * r, 0.05, tz - Math.sin(a) * r, k % 2 ? CLT : dk(CLT, 0.85), false, 0, a + PI / 2); }
  for (const y of [0.2, 0.38]) f.add(new THREE.TorusGeometry(0.086, 0.006, 3, 16).rotateX(PI / 2), tx, y, tz, neon, 'neon');
  f.cyl(0.095, 0.08, 0.04, 10, tx, 0.54, tz, WHITE5);
  f.cyl(0.004, 0.006, 0.12, 4, tx, 0.58, tz, 0xc4cad2); f.ball(0.01, tx, 0.7, tz, 0xff4a3a, true);
  f.box(0.04, 0.1, 0.004, tx, 0.06, tz + 0.09, 0xcfeaf4, true);
  // la pépinière : dôme de verre, rangs de plants, la lumière de croissance
  const nx = 0.3, nz = 0.0;
  f.cyl(0.13, 0.13, 0.02, 14, nx, 0, nz, WHITE5);
  f.add(new THREE.SphereGeometry(0.13, 12, 5, 0, PI * 2, 0, PI / 2).scale(1, 0.8, 1), nx, 0.02, nz, 0xcfeaf4, true);
  for (let i = 0; i < 4; i++) f.add(new THREE.TorusGeometry(0.13, 0.004, 3, 10, PI).rotateY((i * PI) / 4).scale(1, 0.8, 1), nx, 0.02, nz, WHITE5);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) f.cone(0.016, 0.05, 5, nx - 0.06 + i * 0.06, 0.02, nz - 0.06 + j * 0.06, dk(0x4f8a44, 0.9 + H(i, j) * 0.2));
  // devant : les jeunes arbres replantés en rangs, leurs tuteurs, et le jardinier qui en plante un
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 0.2 + i * 0.08, z = 0.3 + j * 0.1; f.cyl(0.003, 0.004, 0.05, 3, x, 0, z, C.darkwood); f.cone(0.02, 0.06, 5, x, 0.03, z, dk(0x5f8a4c, 0.9 + H(i, j + 3) * 0.2)); }
  person(f, 0.44, 0.24, PI * 1.2, 0x7ab06a, { arms: 'front', hat: 'brim', hatColor: 0xe8d8a8 });
  // le grumier électrique sans cabine, chargé, ses bandes de lumière
  { const g = f.sub(0.06, 0.3, PI / 2);
    g.box(0.3, 0.03, 0.1, 0, 0.02, 0, WHITE5); g.box(0.302, 0.006, 0.102, 0, 0.034, 0, neon, 'neon');
    g.add(new THREE.CapsuleGeometry(0.04, 0.03, 3, 8).rotateZ(PI / 2), 0.17, 0.06, 0, WHITE5); g.box(0.004, 0.02, 0.07, 0.212, 0.06, 0, 0xbff0ff, true);
    for (const u of [-0.1, 0.0, 0.14]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8).rotateX(PI / 2), u, 0.02, s * 0.052, 0x2a2a2e);
    for (const u of [-0.12, 0.08]) for (const s of [-1, 1]) g.box(0.008, 0.09, 0.008, u, 0.05, s * 0.046, 0x8a96a2);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - k; i++) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 7).rotateZ(PI / 2), -0.02, 0.072 + k * 0.038, (i - (2 - k) / 2) * 0.045, dk(BARK, 0.9 + H(i, k) * 0.15)); }
  // le drone qui emporte une planche en tournant au-dessus du parc
  const dr = K.turn(f.w(-0.05, 0.42, 0.0), [0, 1, 0], 0.25), d = f.on(dr, f.w(-0.05, 0.42, 0.0));
  d.box(0.05, 0.014, 0.05, 0.22, 0.42, 0, 0x3a3f48); d.box(0.016, 0.01, 0.016, 0.22, 0.41, 0, neon, 'neon');
  for (const [u, w] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]]) d.cyl(0.018, 0.018, 0.003, 8, 0.22 + u, 0.43, w, 0x9aa3ad);
  d.box(0.004, 0.05, 0.004, 0.22, 0.36, 0, 0x2a2a2e); d.box(0.14, 0.01, 0.04, 0.22, 0.35, 0, CLT);
  // l'ingénieure et sa tablette qui luit, le technicien au pied de la tour, la borne de recharge, les bancs, les bornes lumineuses
  person(f, 0.02, 0.06, PI * 0.9, WHITE5, { arms: 'front', hat: 'helmet', hatColor: neon });
  f.box(0.03, 0.004, 0.022, 0.02, 0.13, 0.1, 0xbff0ff, 'neon');
  mason(K, f, 0.2, -0.24, -PI / 2, 0xeef0f2, 0.6, 0, 'helmet', neon);
  f.box(0.03, 0.09, 0.02, -0.04, 0, 0.42, WHITE5); f.box(0.02, 0.02, 0.003, -0.04, 0.06, 0.431, neon, 'neon');
  f.tube([-0.04, 0.03, 0.42], [0.0, 0.02, 0.38], 0.004, 0x2a2a2e);
  for (const x of [-0.46, 0.46]) { f.cyl(0.008, 0.01, 0.06, 6, x, 0, 0.46, WHITE5); f.cyl(0.009, 0.009, 0.008, 6, x, 0.06, 0.46, neon, 'neon'); }
  f.add(new THREE.TorusGeometry(0.07, 0.012, 3, 10, PI).rotateX(PI / 2), -0.3, 0.035, 0.47, WHITE5);
  f.box(0.012, 0.16, 0.012, -0.48, 0, -0.06, WHITE5); f.box(0.07, 0.04, 0.004, -0.48, 0.12, -0.03, neon, 'neon', 0, PI / 2);
  for (let i = 0; i < 3; i++) p.add(new THREE.DodecahedronGeometry(0.028 + H(i, 93 + s0) * 0.012, 0), 0.46 - i * 0.03, 0.026, -0.12 - i * 0.05, i % 2 ? LEAF : GRASSD, i);
  // seconde passe : les grumes qui attendent derrière la halle, le mât aux couleurs du village, l'enseigne de lumière au-dessus
  // de la baie, la pause sur le banc (le thermos), les caisses de plants, le panneau de bois lamellé qu'on vérifie, l'oiseau
  logPile(p, 0.13, -0.43, 3, 0.22, 0, 0.026, 70 + s0, 6);
  f.cyl(0.005, 0.007, 0.36, 5, -0.47, 0, -0.44, WHITE5); f.box(0.004, 0.06, 0.1, -0.47, 0.29, -0.39, TEAM_FLAG);
  f.box(0.16, 0.04, 0.006, gx + 0.1, 0.33, hz + D / 2 - 0.02, 0x2a3040); f.box(0.13, 0.016, 0.004, gx + 0.1, 0.342, hz + D / 2 - 0.016, neon, 'neon');
  f.cyl(0.006, 0.006, 0.02, 5, -0.26, 0.04, 0.475, 0x8a96a2);
  person(f, -0.34, 0.47, 0, 0x6a88a8, { y: -0.03, arms: 'front', hat: 'none', legs: 0x3a3a48 });
  for (let i = 0; i < 2; i++) { f.box(0.06, 0.03, 0.05, 0.16 + i * 0.07, 0, 0.47, 0xc8a070); for (let k = 0; k < 3; k++) f.cone(0.012, 0.04, 4, 0.14 + i * 0.07 + k * 0.02, 0.03, 0.47, 0x5f8a4c); }
  { const g = f.sub(-0.26, 0.32, -0.3); g.box(0.1, 0.008, 0.12, 0, 0.0, 0, CLT); for (const s of [-1, 1]) g.box(0.01, 0.03, 0.1, s * 0.04, -0.02, 0, 0x8a96a2); }
  person(f, -0.24, 0.42, PI * 0.95, 0x3a5a8a, { arms: 'front', hat: 'helmet', hatColor: neon });
  f.ball(0.008, 0.36, 0.588, -0.34, 0x4a3a30); f.ball(0.005, 0.366, 0.596, -0.34, 0x4a3a30);
}

/** Version de loin : les mêmes masses en pièces simples (environ six fois moins de triangles) */
function far(q: Parts, age: number, v: number) {
  const roof = age === 1 ? C.terracotta : age === 2 ? ROOFS2[v] : C.slate;
  if (age === 2 || age === 3) q.cyl(0.46, 0.47, 0.012, 12, 0, 0, 0, age === 2 ? EARTH : dk(EARTH, 0.92));
  else if (age === 1) for (const [x, z, r] of [[0.1, -0.1, 0.2], [-0.2, 0.2, 0.15], [0.25, 0.25, 0.14]]) q.cyl(r, r, 0.004, 8, x, 0.008, z, DUSTW);
  const pile = (x: number, z: number, len: number, ry: number) => { q.box(len, 0.08, 0.2, x, 0.012, z, BARK, ry); q.box(len * 0.9, 0.05, 0.12, x, 0.092, z, BARKD, ry); };
  if (age === 1) {
    q.box(0.42, 0.2, 0.02, -0.22, 0.012, -0.42, C.wood);
    q.gable(0.46, 0.09, 0.3, -0.22, 0.212, -0.31, roof);
    for (const x of [-0.42, -0.02]) q.box(0.02, 0.2, 0.02, x, 0.012, -0.2, C.darkwood);
    q.box(0.34, 0.004, 0.12, 0.17, 0.01, -0.19, PIT);
    q.add(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 5).rotateZ(PI / 2), 0.13, 0.083, -0.19, BARK);
    pile(0.34, 0.08, 0.26, PI / 2);
    q.box(0.14, 0.08, 0.07, 0.06, 0.03, 0.33, 0xc8b8a0);
    q.box(0.3, 0.07, 0.05, -0.23, 0.06, 0.12, PLANK);
  } else if (age === 2) {
    q.box(0.52, 0.2, 0.22, -0.17, 0.012, -0.33, C.cream);
    q.gable(0.52, 0.13, 0.26, -0.17, 0.212, -0.33, roof);
    q.gable(0.42, 0.09, 0.3, -0.24, 0.232, -0.02, roof);
    for (const x of [-0.42, -0.06]) q.box(0.02, 0.22, 0.02, x, 0.012, 0.11, C.darkwood);
    q.cyl(0.2, 0.2, 0.004, 10, 0.27, 0.012, 0.25, dk(EARTH, 0.82));
    q.cyl(0.03, 0.03, 0.22, 5, 0.27, 0.012, 0.25, C.darkwood); q.cyl(0.09, 0.09, 0.02, 10, 0.27, 0.19, 0.25, C.wood);
    q.box(0.14, 0.08, 0.07, 0.27, 0.03, 0.08, 0xc8b8a0, PI / 2);
    q.box(0.26, 0.11, 0.13, -0.31, 0.012, 0.3, PLANK);
    pile(0.27, -0.3, 0.3, 0);
  } else if (age === 4) {
    q.cyl(0.46, 0.47, 0.012, 12, 0, 0, 0, GRAVEL);
    q.box(0.6, 0.004, 0.62, -0.18, 0.012, -0.14, 0xc4c0b8);
    q.box(0.54, 0.25, 0.4, -0.2, 0.012, -0.24, SHEET4[v]);
    q.add(new THREE.BoxGeometry(0.6, 0.012, 0.48), -0.2, 0.3, -0.24, dk(SHEET4[v], 0.78), 0, false, 0, -0.14);
    q.box(0.56, 0.03, 0.012, -0.2, 0.242, -0.04, TRIM4[v]);
    q.cyl(0.075, 0.075, 0.32, 6, 0.34, 0.16, -0.34, 0xc8ccd2); q.box(0.1, 0.16, 0.1, 0.34, 0.012, -0.34, 0x6a707a);
    q.box(0.3, 0.1, 0.2, 0.35, 0.012, -0.06, BARK); q.box(0.26, 0.08, 0.14, 0.36, 0.012, 0.16, BARKD);
    q.box(0.2, 0.08, 0.1, -0.38, 0.012, 0.1, PLANK);
    q.box(0.2, 0.12, 0.11, -0.36, 0.012, 0.36, 0xeceae4);
    q.box(0.12, 0.08, 0.09, 0.18, 0.012, 0.36, YEL, PI / 2 + 0.3);
    q.box(0.08, 0.06, 0.12, -0.16, 0.012, 0.38, YEL, 0.4);
  } else if (age === 5) {
    q.box(0.92, 0.004, 0.6, -0.02, 0.012, -0.18, 0xdfe4e8);
    q.box(0.56, 0.05, 0.38, -0.2, 0.012, -0.24, WHITE5);
    q.add(new THREE.CylinderGeometry(0.19, 0.19, 0.56, 6, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 1.15, 1), -0.2, 0.062, -0.24, 0xcfeaf4, 0, true);
    q.cyl(0.08, 0.09, 0.58, 6, 0.34, 0.012, -0.34, dk(CLT, 0.9)); q.cyl(0.09, 0.09, 0.03, 6, 0.34, 0.55, -0.34, WHITE5);
    q.add(new THREE.SphereGeometry(0.13, 6, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.8, 1), 0.3, 0.032, 0, 0xcfeaf4, 0, true);
    q.box(0.13, 0.12, 0.32, -0.42, 0.012, 0.23, CLT); q.box(0.13, 0.08, 0.14, -0.26, 0.012, 0.14, CLT);
    q.box(0.1, 0.1, 0.3, 0.06, 0.012, 0.3, WHITE5);
    q.box(0.3, 0.04, 0.18, 0.32, 0.012, 0.35, 0x5f8a4c);
  } else {
    q.box(0.58, 0.24, 0.22, -0.14, 0.012, -0.33, C.darkbrick);
    q.gable(0.58, 0.12, 0.26, -0.14, 0.252, -0.33, roof);
    q.box(0.3, 0.05, 0.05, -0.14, 0.36, -0.33, 0xffd890, 0, true);
    q.box(0.1, 0.12, 0.1, 0.32, 0.012, -0.38, C.darkbrick); q.cyl(0.034, 0.046, 0.5, 6, 0.32, 0.132, -0.38, C.darkbrick);
    q.box(0.28, 0.01, 0.22, 0.32, 0.21, -0.17, 0x6a7480);
    q.add(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 6).rotateZ(PI / 2), 0.34, 0.08, -0.2, 0x3c3c42);
    q.box(0.1, 0.08, 0.18, 0.03, 0.012, 0.12, 0x5a5a60);
    q.box(0.08, 0.02, 0.58, -0.07, 0.012, 0.16, C.darkwood);
    for (const z of [0.14, 0.34]) { q.box(0.2, 0.12, 0.12, 0.32, 0.012, z, PLANK); q.box(0.24, 0.01, 0.15, 0.32, 0.15, z, dk(C.wood, 0.8)); }
    pile(-0.3, 0.28, 0.26, 0);
    q.box(0.03, 0.035, 0.03, 0.13, 0.26, 0.42, 0xffe0a0, 0, true); q.box(0.012, 0.25, 0.012, 0.13, 0.012, 0.42, 0x2e3a3a);
  }
}

/** La scierie des âges 1 à 5 (la Préhistoire garde son abri de bûcheron) et sa version de loin si le kit la prend */
export function sawmillModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(5, Math.max(1, age)), vv = ((v % 3) + 3) % 3;
  if (a === 1) age1(p, K, vv); else if (a === 2) age2(p, K, vv); else if (a === 3) age3(p, K, vv); else if (a === 4) age4(p, K, vv); else age5(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
