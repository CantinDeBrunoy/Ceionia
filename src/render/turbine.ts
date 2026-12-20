import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, type V3, PI } from './frame';
import { GRASS, GRASSD, LEAF, H, dk } from './maquette';

/**
 * L'éolienne (kind `mill`, 2 × 2) façon maquette (chantier des bâtiments détaillés, 20 déc. 2026), âges 4 et 5, dessinée à la
 * taille de sa parcelle (de -1 à 1, façade vers +z), sans l'agrandissement des anciens moulins.
 * Âge moderne : la grande éolienne au milieu d'un champ de blé à moitié moissonné, le poste électrique clôturé, l'aire de
 * grutage où attendent une pale de rechange, la camionnette et les techniciens, le chemin des promeneurs et son panneau.
 * Âge futuriste (l'« éolienne géante ») : plus haute, cerclée de lumière, au milieu de panneaux solaires où paissent les
 * moutons, des batteries en conteneurs, une navette électrique à sa borne. La nacelle se tourne face au vent (`vane`), le
 * rotor tourne devant (`spin`)
 */
export interface TurbineKit extends ModelKit {
  vane: (x: number, z: number, face: number) => Parts;
  spin: (pivot: V3, axis: V3, speed: number) => Parts;
}

const WHITE = 0xf4f4f0, PALE = 0xd8dce2, STEEL = 0x8a8f96, DARK = 0x3a3f48, GRAVEL = 0xbcb6aa, CONCRETE = 0xc8c4bc;
const WHEAT = 0xe2bd5c, STUBBLE = 0xd8c48a, VIS = 0xf28a3c, VIS2 = 0xf2c84b;
const TX = -0.38, TZ = -0.36;

/** Pale : pied rond, profil qui s'amincit et se vrille un peu, bout coloré ; dessinée vers +y depuis le moyeu, tournée de `a` */
function blade(r: Parts, len: number, root: number, tip: number, a: number) {
  r.add(new THREE.CylinderGeometry(root * 0.7, root * 0.75, len * 0.1, 8).translate(0, len * 0.08, 0).rotateZ(a), 0, 0, 0, WHITE);
  r.add(new THREE.CylinderGeometry(root * 0.25, root, len * 0.78, 4).scale(1, 1, 0.28).rotateY(0.35).translate(0, len * 0.52, 0).rotateZ(a), 0, 0, 0, WHITE);
  r.add(new THREE.CylinderGeometry(root * 0.15, root * 0.25, len * 0.1, 4).scale(1, 1, 0.28).rotateY(0.35).translate(0, len * 0.96, 0).rotateZ(a), 0, 0, 0, tip);
}

/** La camionnette du technicien (ou la navette électrique du futur), tournée de `ry`, avant vers +z local */
function van(f: Fr, x: number, z: number, ry: number, body: number, stripe: number, future: boolean) {
  const g = f.sub(x, z, ry);
  for (const [u, w] of [[-0.05, -0.08], [0.05, -0.08], [-0.05, 0.08], [0.05, 0.08]]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.016, 8).rotateZ(PI / 2), u, 0.02, w, 0x2a2a2e);
  if (future) {
    g.add(new THREE.CapsuleGeometry(0.055, 0.13, 3, 8).rotateX(PI / 2).scale(1, 0.75, 1), 0, 0.072, 0, body);
    g.box(0.1, 0.035, 0.12, 0, 0.088, 0.02, 0x2a3a4a);
    g.box(0.112, 0.008, 0.2, 0, 0.04, 0, stripe, 'neon');
    return;
  }
  g.box(0.11, 0.1, 0.15, 0, 0.022, -0.03, body);
  g.box(0.11, 0.07, 0.07, 0, 0.022, 0.08, body);
  g.box(0.1, 0.035, 0.004, 0, 0.06, 0.117, 0x2a3a4a);
  for (const s of [-1, 1]) { g.box(0.004, 0.03, 0.05, s * 0.056, 0.062, 0.08, 0x2a3a4a); g.box(0.004, 0.018, 0.15, s * 0.056, 0.05, -0.03, stripe); g.box(0.018, 0.01, 0.004, s * 0.035, 0.04, 0.117, 0xfff1c9, true); }
  g.box(0.1, 0.008, 0.13, 0, 0.122, -0.03, STEEL);
  g.box(0.012, 0.012, 0.12, 0.035, 0.13, -0.03, 0xf2a83a);
}

/** Pale de rechange couchée sur deux chevalets, le long de x */
function spareBlade(f: Fr, x: number, z: number, len: number, tip: number) {
  for (const u of [-len * 0.3, len * 0.25]) { f.box(0.012, 0.06, 0.08, x + u, 0, z, 0x6a6a70); f.box(0.06, 0.012, 0.08, x + u, 0.06, z, 0x6a6a70); }
  f.add(new THREE.CylinderGeometry(0.035, 0.04, len * 0.12, 8).rotateZ(PI / 2), x - len * 0.44, 0.1, z, WHITE);
  f.add(new THREE.CylinderGeometry(0.012, 0.05, len * 0.8, 4).scale(1, 1, 0.3).rotateY(0.3).rotateZ(PI / 2), x + len * 0.02, 0.1, z, WHITE);
  f.add(new THREE.CylinderGeometry(0.007, 0.012, len * 0.1, 4).scale(1, 1, 0.3).rotateZ(PI / 2), x + len * 0.47, 0.1, z, tip);
}

/** Haie de lisière : boules de feuillage le long d'un segment */
function hedge(f: Fr, x0: number, z0: number, x1: number, z1: number, seed: number) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.09));
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = 0.05 + H(i, seed) * 0.025;
    f.add(new THREE.DodecahedronGeometry(r, 0), x0 + (x1 - x0) * t, r * 0.8, z0 + (z1 - z0) * t, dk(i % 3 ? LEAF : GRASSD, 0.85 + H(i, seed + 1) * 0.2));
    if (i % 4 === 1) f.box(0.012, 0.012, 0.012, x0 + (x1 - x0) * t + 0.03, r * 1.4, z0 + (z1 - z0) * t + 0.04, 0xd8382e);
  }
}

/** Mouton qui paît */
function sheep(f: Fr, x: number, z: number, ry: number) {
  const g = f.sub(x, z, ry);
  g.add(new THREE.IcosahedronGeometry(0.04, 0).scale(1, 0.75, 1.35), 0, 0.05, 0, 0xf2efe6);
  g.box(0.025, 0.025, 0.035, 0, 0.03, 0.06, 0x3c3530);
  for (const [u, w] of [[-0.02, -0.03], [0.02, -0.03], [-0.02, 0.03], [0.02, 0.03]]) g.box(0.008, 0.03, 0.008, u, 0, w, 0x3c3530);
}

/** Manche à air sur son mât : la manche orange et blanche se balance au vent ; seconde passe : panneau de danger au pied du mât */
function windsock(K: TurbineKit, f: Fr, x: number, z: number) {
  f.cyl(0.005, 0.007, 0.32, 5, x, 0, z, PALE);
  const [px, py, pz] = f.w(x, 0.31, z), s = K.sway([px, py, pz], [0, 0, 1], 0.18, 0.6);
  for (let k = 0; k < 4; k++) s.add(new THREE.CylinderGeometry(0.018 - k * 0.003, 0.021 - k * 0.003, 0.03, 8).rotateZ(PI / 2), 0.016 + k * 0.03, 0, 0, k % 2 ? 0xf4f4f0 : 0xf27a2a);
}
function dangerSign(f: Fr, x: number, z: number) {
  f.box(0.008, 0.08, 0.008, x, 0, z, STEEL);
  f.add(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 3).rotateX(PI / 2), x, 0.09, z + 0.006, 0xf2c23a);
  f.box(0.004, 0.018, 0.005, x, 0.082, z + 0.009, 0x2a2a2e);
}

/** Le mât, la nacelle (tournée face au vent), le rotor ; `h` : hauteur du moyeu, `len` : longueur des pales */
function tower(p: Parts, K: TurbineKit, f: Fr, h: number, len: number, future: boolean, seed: number) {
  // la fondation : couronne de terre, socle de béton, embase
  f.cyl(0.3, 0.32, 0.006, 12, TX, -0.004, TZ, dk(0xa89a80, 0.95));
  f.cyl(0.21, 0.23, 0.03, 12, TX, 0, TZ, CONCRETE);
  f.cyl(0.15, 0.16, 0.05, 12, TX, 0.03, TZ, 0xd2cec6);
  const rb = future ? 0.09 : 0.11, rt = future ? 0.042 : 0.055, top = h - 0.1;
  f.cyl(rt, rb, top - 0.08, 12, TX, 0.08, TZ, future ? 0xeef2f6 : WHITE);
  // brides du mât, bande verte du pied (anneaux de lumière au futur)
  const rAt = (y: number) => rb - ((y - 0.08) / (top - 0.08)) * (rb - rt);
  if (future) for (const y of [0.4, 0.8, 1.2, 1.6, 2.0]) { if (y < top - 0.1) f.cyl(rAt(y) + 0.004, rAt(y) + 0.004, 0.014, 12, TX, y, TZ, 0x5ae0f0, 'neon'); }
  else {
    f.cyl(rb + 0.002, rb + 0.002, 0.05, 12, TX, 0.08, TZ, 0x6fa85a); f.cyl(rAt(0.13) + 0.002, rAt(0.13) + 0.002, 0.03, 12, TX, 0.13, TZ, 0x9ccf92);
    for (const y of [0.72, 1.36]) f.cyl(rAt(y) + 0.004, rAt(y) + 0.004, 0.016, 12, TX, y, TZ, PALE);
  }
  // la porte du pied, son palier et l'escalier de fer
  f.box(0.06, 0.11, 0.012, TX, 0.11, TZ + rAt(0.11) - 0.002, DARK);
  f.box(0.13, 0.008, 0.09, TX, 0.1, TZ + rb + 0.04, STEEL);
  for (const s of [-1, 1]) f.box(0.004, 0.05, 0.09, TX + s * 0.065, 0.108, TZ + rb + 0.04, PALE);
  for (let k = 0; k < 4; k++) f.box(0.07, 0.006, 0.03, TX, 0.02 + k * 0.022, TZ + rb + 0.1 + k * -0.006 + (3 - k) * 0.028, STEEL);
  f.box(0.012, 0.012, 0.012, TX + 0.04, 0.2, TZ + rAt(0.2), 0xfff1c9, true);
  // la nacelle et le moyeu se tournent face au vent ; un technicien attaché marche dessus (âge moderne)
  const hd = K.vane(TX, TZ, 0), g = new Fr(hd, TX, TZ, 0, 1, 0);
  if (future) {
    g.add(new THREE.CapsuleGeometry(0.075, 0.26, 4, 10).rotateX(PI / 2), 0, h, -0.04, 0xeef2f6);
    g.box(0.02, 0.012, 0.3, 0, h - 0.07, -0.04, 0x5ae0f0, 'neon');
    g.box(0.11, 0.008, 0.16, 0, h + 0.075, -0.06, 0x2a3a5a);
  } else {
    g.box(0.15, 0.15, 0.4, 0, h - 0.075, -0.04, WHITE);
    g.box(0.152, 0.018, 0.402, 0, h - 0.01, -0.04, PALE);
    g.box(0.06, 0.03, 0.1, 0, h + 0.075, -0.16, 0xc4cad2);
    g.cyl(0.005, 0.005, 0.08, 4, 0, h + 0.075, -0.22, 0x9aa3ad);
    g.box(0.04, 0.02, 0.04, 0.025, h + 0.15, -0.22, 0x9aa3ad);
    g.box(0.006, 0.02, 0.3, 0.05, h + 0.075, -0.04, 0xf2c23a);
    person(g, -0.03, 0.02, 0.3, VIS, { y: h + 0.075, arms: 'one', hat: 'helmet', hatColor: WHITE });
  }
  // le feu de balisage qui clignote la nuit, sur la nacelle (dans le corps : au sommet du mât)
  f.box(0.018, 0.018, 0.018, TX, top + 0.004, TZ - rt - 0.004, 0xff3a3a, true);
  const r = K.spin([TX, h, TZ + 0.2], [0, 0, 1], future ? 1.0 : 1.3);
  r.add(new THREE.ConeGeometry(0.07, 0.15, 12).rotateX(PI / 2), 0, 0, 0.05, future ? 0xeef2f6 : WHITE);
  r.add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12).rotateX(PI / 2), 0, 0, -0.03, PALE);
  for (let k = 0; k < 3; k++) blade(r, len, 0.06, future ? 0x3c8fe0 : 0xd84a3e, (k * PI * 2) / 3 + seed);
}

/** Âge moderne : éolienne, champ de blé moissonné à moitié et presse à balles, poste électrique, aire de grutage, promeneurs */
function modern(p: Parts, K: TurbineKit, v: number) {
  const f = new Fr(p);
  tower(p, K, f, 1.98, 0.98, false, v * 0.4);
  // le champ, devant à droite : blé debout en sillons, puis chaume, balles rondes, tracteur et presse
  const fx0 = 0.12, fx1 = 0.96, fz0 = 0.06, fz1 = 0.96;
  f.box(fx1 - fx0, 0.004, fz1 - fz0, (fx0 + fx1) / 2, -0.002, (fz0 + fz1) / 2, STUBBLE);
  for (let i = 0; i < 9; i++) { const z = fz0 + 0.04 + i * 0.05; f.box(0.4, 0.055 + H(i, 3) * 0.01, 0.034, fx0 + 0.22, 0, z, dk(WHEAT, 0.92 + H(i, 4) * 0.14)); }
  for (let i = 0; i < 6; i++) f.box(0.36, 0.003, 0.012, fx0 + 0.62, 0.002, fz0 + 0.06 + i * 0.07, dk(STUBBLE, 0.86));
  for (const [x, z] of [[0.66, 0.2], [0.82, 0.34], [0.7, 0.52], [0.86, 0.66]]) { f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10).rotateZ(PI / 2), x, 0.05, z, 0xd8b45a); f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.082, 10).rotateZ(PI / 2), x, 0.05, z, 0xc89e48); }
  {
    const t = f.sub(0.68, 0.82, -PI / 2);
    t.box(0.08, 0.06, 0.13, 0, 0.03, 0, 0xd8382e); t.box(0.075, 0.07, 0.06, 0, 0.09, -0.02, 0x2a3a4a); t.box(0.08, 0.008, 0.07, 0, 0.16, -0.02, 0xd8382e);
    for (const s of [-1, 1]) { t.add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10).rotateZ(PI / 2), s * 0.055, 0.045, -0.04, 0x2a2a2e); t.add(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 8).rotateZ(PI / 2), s * 0.045, 0.025, 0.05, 0x2a2a2e); }
    t.cyl(0.006, 0.006, 0.06, 5, 0.03, 0.09, 0.04, DARK);
    person(t, 0, -0.02, 0, 0x3a5a8a, { y: 0.03, arms: 'front', hat: 'cap', hatColor: 0x2a6a3a });
    t.box(0.12, 0.09, 0.12, 0, 0.02, -0.2, 0x4fa860); t.box(0.124, 0.01, 0.124, 0, 0.11, -0.2, dk(0x4fa860, 0.8));
    for (const s of [-1, 1]) t.add(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 8).rotateZ(PI / 2), s * 0.065, 0.028, -0.2, 0x2a2a2e);
  }
  // le poste électrique, devant à gauche : gravier, clôture, transformateur à ailettes, isolateurs, cabine, lampe
  const sx = -0.66, sz = 0.6;
  f.box(0.5, 0.006, 0.42, sx, -0.002, sz, GRAVEL);
  for (let i = 0; i <= 6; i++) { const x = sx - 0.25 + i * (0.5 / 6); for (const z of [sz - 0.21, sz + 0.21]) if (!(z > sz && i === 3)) f.box(0.008, 0.11, 0.008, x, 0, z, STEEL); }
  for (const z of [sz - 0.21, sz + 0.21]) for (const y of [0.04, 0.1]) f.box(0.5, 0.005, 0.004, sx, y, z, PALE);
  for (const x of [sx - 0.25, sx + 0.25]) for (const y of [0.04, 0.1]) f.box(0.004, 0.005, 0.42, x, y, sz, PALE);
  f.box(0.14, 0.12, 0.1, sx - 0.08, 0, sz - 0.06, 0x7a8a7a); f.box(0.15, 0.012, 0.11, sx - 0.08, 0.12, sz - 0.06, dk(0x7a8a7a, 0.8));
  for (let k = 0; k < 6; k++) f.box(0.004, 0.09, 0.03, sx - 0.14 + k * 0.024, 0.015, sz - 0.12, dk(0x7a8a7a, 0.85));
  for (let k = 0; k < 3; k++) { f.cyl(0.008, 0.01, 0.06, 6, sx - 0.12 + k * 0.04, 0.132, sz - 0.04, 0xa86a4a); for (const y of [0.15, 0.17]) f.cyl(0.014, 0.014, 0.006, 8, sx - 0.12 + k * 0.04, y, sz - 0.04, 0xa86a4a); }
  f.box(0.14, 0.13, 0.12, sx + 0.12, 0, sz + 0.05, 0xd8dcd4); f.box(0.16, 0.012, 0.14, sx + 0.12, 0.13, sz + 0.05, STEEL);
  f.box(0.05, 0.09, 0.004, sx + 0.12, 0, sz + 0.112, 0x6a7a8a); f.box(0.025, 0.025, 0.004, sx + 0.17, 0.07, sz + 0.112, 0xf2c23a);
  for (let k = 0; k < 4; k++) f.box(0.004, 0.04, 0.02, sx + 0.191, 0.04, sz + 0.01 + k * 0.025, 0xa8aeb6);
  f.cyl(0.006, 0.008, 0.26, 5, sx + 0.22, 0, sz + 0.18, DARK); f.box(0.03, 0.02, 0.05, sx + 0.22, 0.25, sz + 0.16, DARK); f.box(0.02, 0.006, 0.03, sx + 0.22, 0.244, sz + 0.15, 0xfff1c9, true);
  // le câble enterré du mât au poste : une saignée de terre
  f.box(0.05, 0.004, 0.62, -0.52, -0.001, 0.0, 0x8a7a68, false, 0, 0.28);
  // l'aire de grutage, derrière à droite : la pale de rechange, la camionnette, les techniciens, les caisses
  f.box(0.7, 0.006, 0.6, 0.5, -0.002, -0.55, GRAVEL);
  for (let i = 0; i < 10; i++) f.box(0.03, 0.006, 0.02, 0.18 + H(i, 9) * 0.64, 0.002, -0.82 + H(i, 10) * 0.52, dk(GRAVEL, 0.85), false, 0, H(i, 11) * 3);
  spareBlade(f, 0.48, -0.74, 0.86, 0xd84a3e);
  van(f, 0.66, -0.4, PI * 0.85, 0xf4f4f0, 0x2c7a5a, false);
  person(f, 0.5, -0.4, PI * 0.6, VIS, { arms: 'front', hat: 'helmet', hatColor: WHITE });
  f.box(0.05, 0.04, 0.035, 0.46, 0, -0.38, 0x2c6ad8);
  person(f, TX + 0.08, TZ + 0.24, PI * 1.1, VIS2, { arms: 'one', hat: 'helmet', hatColor: VIS });
  for (const [x, z, c] of [[0.24, -0.4, 0x5a6a48], [0.3, -0.42, 0x2c6ad8], [0.27, -0.36, 0x5a6a48]] as [number, number, number][]) f.box(0.05, 0.05, 0.05, x, z === -0.36 ? 0.05 : 0, z, c);
  windsock(K, f, 0.82, -0.84); dangerSign(f, TX - 0.12, TZ + 0.2);
  f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10).rotateX(PI / 2), 0.3, 0.05, -0.62, 0x9a7a52);
  f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.052, 10).rotateX(PI / 2), 0.3, 0.05, -0.62, 0x2a2a2e);
  // le chemin des promeneurs, de la route au pied du mât : panneau, banc, une promeneuse et son chien, un réverbère
  for (let i = 0; i < 9; i++) f.box(0.11, 0.004, 0.11, -0.1 + Math.sin(i * 0.5) * 0.03, -0.001, 0.94 - i * 0.1, dk(0xcfc6b4, 0.9 + H(i, 12) * 0.12), false, 0, i * 0.3);
  f.box(0.014, 0.12, 0.014, -0.24, 0, 0.5, DARK); f.box(0.014, 0.12, 0.014, -0.16, 0, 0.5, DARK);
  f.box(0.11, 0.07, 0.012, -0.2, 0.1, 0.5, 0x2c6a5a); f.box(0.09, 0.05, 0.004, -0.2, 0.11, 0.507, 0xe8e4d8);
  for (let k = 0; k < 3; k++) f.box(0.06, 0.004, 0.004, -0.2, 0.125 + k * 0.012, 0.51, 0x4a5a6a);
  f.box(0.13, 0.012, 0.04, 0.02, 0.04, 0.64, 0x8a5a3a); f.box(0.13, 0.04, 0.008, 0.02, 0.05, 0.62, 0x8a5a3a);
  for (const d of [-0.05, 0.05]) f.box(0.01, 0.04, 0.04, 0.02 + d, 0, 0.64, DARK);
  person(f, 0.0, 0.64, PI, 0x8a4a6a, { y: -0.03, arms: 'front', hat: 'none' });
  person(f, -0.06, 0.82, PI * 0.95, 0x3a7a9a, { arms: 'one', hat: 'brim', hatColor: 0xe8dcc0 });
  { const d = f.sub(-0.02, 0.74, PI * 0.9); d.box(0.025, 0.025, 0.05, 0, 0.02, 0, 0x8a6a48); d.box(0.018, 0.02, 0.022, 0, 0.04, 0.03, 0x8a6a48); for (const [u, w] of [[-0.008, -0.018], [0.008, -0.018], [-0.008, 0.018], [0.008, 0.018]]) d.box(0.006, 0.02, 0.006, u, 0, w, 0x6a4a30); }
  f.cyl(0.006, 0.009, 0.3, 6, -0.22, 0, 0.88, DARK); f.box(0.04, 0.012, 0.012, -0.2, 0.3, 0.88, DARK); f.box(0.03, 0.02, 0.03, -0.18, 0.28, 0.88, 0xffe0a0, true);
  // lisière : haie au fond et à gauche, coquelicots, un chêne, moutons au pied du mât
  hedge(f, -0.9, -0.9, 0.0, -0.9, 21); hedge(f, -0.9, -0.8, -0.9, 0.3, 22);
  f.add(new THREE.CylinderGeometry(0.025, 0.04, 0.22, 6).translate(0, 0.11, 0), 0.04, 0, -0.08, 0x6a4a30);
  for (let i = 0; i < 6; i++) { const a = i * 1.1; f.add(new THREE.DodecahedronGeometry(0.1 + H(i, 31) * 0.04, 0), 0.04 + Math.cos(a) * (i ? 0.09 : 0), 0.3 + H(i, 32) * 0.08, -0.08 + Math.sin(a) * (i ? 0.08 : 0), dk(LEAF, 0.85 + H(i, 33) * 0.2)); }
  for (const [x, z, ry] of [[-0.72, -0.12, 0.6], [-0.6, 0.12, -0.4], [-0.1, -0.7, 2.2]]) sheep(f, x, z, ry);
  for (let i = 0; i < 40; i++) {
    const x = -0.95 + H(i, 40) * 1.06, z = -0.95 + H(i, 41) * 1.9;
    if ((Math.hypot(x - TX, z - TZ) < 0.34) || (x > -0.92 && x < -0.4 && z > 0.38 && z < 0.82) || (Math.abs(x + 0.1) < 0.1 && z > 0.3)) continue;
    if (i % 3) f.cone(0.012, 0.045, 4, x, 0, z, dk(GRASSD, 0.9 + H(i, 42) * 0.2)); else f.ball(0.02, x, 0.006, z, GRASS, false, 1, 0.6, 1);
    if (i % 5 === 0) f.box(0.012, 0.012, 0.012, x, 0.045, z, 0xd8382e);
  }
}

/** Âge futuriste : éolienne géante cerclée de lumière, panneaux solaires et moutons, batteries en conteneurs, navette à sa borne */
function future(p: Parts, K: TurbineKit, v: number) {
  const f = new Fr(p);
  tower(p, K, f, 2.36, 1.16, true, v * 0.4);
  // les panneaux solaires en rangs inclinés, devant à droite, et les moutons qui paissent dessous
  for (let i = 0; i < 5; i++) {
    const z = 0.14 + i * 0.17;
    for (const x of [0.26, 0.5, 0.74]) {
      for (const u of [-0.08, 0.08]) f.box(0.01, 0.06, 0.01, x + u, 0, z + 0.03, STEEL);
      f.add(new THREE.BoxGeometry(0.22, 0.008, 0.1), x, 0.07, z, 0x1f3a6a, false, 0, -0.5);
      f.add(new THREE.BoxGeometry(0.004, 0.009, 0.1), x, 0.072, z, 0x8ab0d8, false, 0, -0.5);
    }
  }
  for (const [x, z, ry] of [[0.38, 0.22, 0.6], [0.62, 0.56, -2], [0.3, 0.72, 2.4], [0.86, 0.38, 1]]) sheep(f, x, z, ry);
  // les batteries : trois conteneurs blancs à bande verte et voyants, le transformateur, la clôture de verre
  const sx = -0.62, sz = 0.6;
  f.box(0.56, 0.006, 0.44, sx, -0.002, sz, 0xd0d2d4);
  for (let k = 0; k < 3; k++) {
    const z = sz - 0.14 + k * 0.13;
    f.box(0.34, 0.1, 0.1, sx - 0.04, 0, z, 0xeef0f2); f.box(0.342, 0.014, 0.102, sx - 0.04, 0.06, z, 0x4fc87a, 'neon');
    for (let j = 0; j < 4; j++) f.box(0.012, 0.012, 0.004, sx - 0.16 + j * 0.08, 0.03, z + 0.051, j % 2 ? 0x5ae0f0 : 0x7af07a, 'neon');
    f.box(0.03, 0.02, 0.06, sx - 0.04, 0.1, z, 0xc4cad2);
  }
  f.box(0.1, 0.12, 0.1, sx + 0.2, 0, sz - 0.1, 0xc4cad2); f.box(0.11, 0.01, 0.11, sx + 0.2, 0.12, sz - 0.1, STEEL);
  for (const z of [sz - 0.22, sz + 0.22]) f.box(0.56, 0.06, 0.006, sx, 0, z, 0xa8d8e8);
  // le câble enterré, l'aire de service : pale de rechange, navette électrique à sa borne, technicien
  f.box(0.04, 0.004, 0.62, -0.5, -0.001, 0.0, 0x5ae0f0, 'neon', 0, 0.3);
  f.box(0.7, 0.006, 0.6, 0.5, -0.002, -0.55, 0xd0d2d4);
  for (let i = 0; i < 4; i++) f.box(0.01, 0.004, 0.26, 0.24 + i * 0.16, 0.002, -0.55, 0x8ad8f0, 'neon');
  spareBlade(f, 0.48, -0.76, 1.0, 0x3c8fe0);
  van(f, 0.64, -0.42, PI * 0.85, 0xeef2f6, 0x5ae0f0, true);
  f.box(0.04, 0.12, 0.03, 0.8, 0, -0.32, 0xeef0f2); f.box(0.03, 0.03, 0.004, 0.8, 0.07, -0.304, 0x7af07a, 'neon');
  person(f, 0.48, -0.42, PI * 0.6, 0xeef0f2, { arms: 'front', hat: 'helmet', hatColor: 0x5ae0f0 });
  person(f, TX + 0.08, TZ + 0.24, PI * 1.1, 0x3a5a8a, { arms: 'one', hat: 'helmet', hatColor: WHITE });
  windsock(K, f, 0.82, -0.84); dangerSign(f, TX - 0.12, TZ + 0.2);
  // le belvédère des promeneurs : allée claire balisée de bornes lumineuses, plate-forme à garde-corps de verre, banc
  for (let i = 0; i < 9; i++) f.box(0.1, 0.004, 0.1, -0.1, -0.001, 0.94 - i * 0.1, 0xe4e2dc);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { f.cyl(0.01, 0.01, 0.04, 6, -0.1 + s * 0.08, 0, 0.9 - i * 0.2, DARK); f.cyl(0.011, 0.011, 0.008, 6, -0.1 + s * 0.08, 0.04, 0.9 - i * 0.2, 0xbff0ff, 'neon'); }
  f.box(0.3, 0.02, 0.2, 0.02, 0, 0.66, 0xd8dade); f.box(0.3, 0.07, 0.004, 0.02, 0.02, 0.76, 0xa8d8e8);
  f.box(0.13, 0.012, 0.04, 0.02, 0.06, 0.62, 0xeef0f2);
  person(f, 0.0, 0.62, PI, 0x8a4a9a, { y: -0.01, arms: 'front', hat: 'none' });
  person(f, -0.08, 0.84, PI * 0.95, 0x2a8a8a, { arms: 'one', hat: 'none' });
  // lisière : haie, arbre, fleurs
  hedge(f, -0.9, -0.9, 0.0, -0.9, 21); hedge(f, -0.9, -0.8, -0.9, 0.3, 22);
  f.add(new THREE.CylinderGeometry(0.025, 0.04, 0.22, 6).translate(0, 0.11, 0), 0.04, 0, -0.08, 0x6a4a30);
  for (let i = 0; i < 5; i++) { const a = i * 1.3; f.add(new THREE.DodecahedronGeometry(0.1 + H(i, 31) * 0.04, 0), 0.04 + Math.cos(a) * (i ? 0.09 : 0), 0.3 + H(i, 32) * 0.08, -0.08 + Math.sin(a) * (i ? 0.08 : 0), dk(LEAF, 0.85 + H(i, 33) * 0.2)); }
  for (const [x, z, ry] of [[-0.72, -0.12, 0.6], [-0.1, -0.7, 2.2]]) sheep(f, x, z, ry);
  for (let i = 0; i < 30; i++) {
    const x = -0.95 + H(i, 40) * 1.06, z = -0.95 + H(i, 41) * 1.9;
    if ((Math.hypot(x - TX, z - TZ) < 0.34) || (x > -0.92 && x < -0.34 && z > 0.36 && z < 0.84) || (Math.abs(x + 0.1) < 0.1 && z > 0.3)) continue;
    if (i % 3) f.cone(0.012, 0.045, 4, x, 0, z, dk(GRASSD, 0.9 + H(i, 42) * 0.2)); else f.box(0.012, 0.012, 0.012, x, 0.03, z, [0xd88ab8, 0xf2e27a, 0xb9a6e6][i % 3]);
  }
}

/** Version de loin : fondation, mât, champ ou panneaux, poste ou batteries, aire et camionnette (le rotor et la nacelle restent) */
function far(q: Parts, age: number) {
  const f = new Fr(q), fut = age >= 5, h = fut ? 2.36 : 1.98;
  f.cyl(0.21, 0.23, 0.08, 8, TX, 0, TZ, CONCRETE);
  f.cyl(fut ? 0.042 : 0.055, fut ? 0.09 : 0.11, h - 0.18, 6, TX, 0.08, TZ, WHITE);
  if (fut) f.box(0.76, 0.06, 0.84, 0.5, 0.03, 0.5, 0x1f3a6a); else { f.box(0.84, 0.004, 0.9, 0.54, -0.002, 0.51, STUBBLE); f.box(0.4, 0.06, 0.44, 0.34, 0, 0.27, WHEAT); }
  f.box(0.5, 0.12, 0.42, fut ? -0.62 : -0.66, 0, 0.6, fut ? 0xeef0f2 : 0xb8bcb4);
  f.box(0.7, 0.006, 0.6, 0.5, -0.002, -0.55, GRAVEL);
  f.box(0.8, 0.04, 0.06, 0.48, 0.07, -0.74, WHITE);
  f.box(0.12, 0.12, 0.2, 0.64, 0, -0.42, WHITE);
  f.box(0.95, 0.12, 0.1, -0.47, 0, -0.95, LEAF); f.box(0.1, 0.12, 1.1, -0.95, 0, -0.3, LEAF);
  f.cyl(0.02, 0.03, 0.2, 4, 0.04, 0, -0.08, 0x6a4a30); f.ball(0.16, 0.04, 0.32, -0.08, LEAF);
}

/** L'éolienne des âges 4 (moderne) et 5 (géante du futur), sur 2 × 2 */
export function turbineModel(p: Parts, age: number, K: TurbineKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  if (age >= 5) future(p, K, vv); else modern(p, K, vv);
  if (K.far) far(K.far(), age);
}
