import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, type V3, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, ROPE, IRON, H, dk, tiledRoof, lantern } from './maquette';

/**
 * Le moulin (kind `mill`, 2 × 2) façon maquette (chantier des bâtiments détaillés, déc. 2026), âges 2 et 3, dessiné à la
 * taille de sa parcelle (de -1 à 1, façade vers +z), sans l'agrandissement des anciens moulins.
 * Moyen Âge : le moulin-tour à colombages sur sa butte, sa galerie, son chapeau et ses quatre ailes entoilées qui tournent
 * (`spin`) ; la maison du meunier, le grenier sur ses champignons de pierre, le champ de
 * blé qu'on moissonne, la charrette de grain et son cheval, le puits, la basse-cour.
 * Âge industriel (la minoterie) : le grand moulin de brique à quatre niveaux et son monte-sacs, la salle des machines et sa
 * haute cheminée qui fume, les silos de tôle et leur passerelle, le quai de chargement, le wagon sur sa voie, le haquet de
 * farine et son cheval, le bureau à l'horloge, les becs de gaz
 */
export interface MillKit extends ModelKit {
  spin: (pivot: V3, axis: V3, speed: number) => Parts;
}

const MX = -0.34, MZ = -0.3;
const SACK = 0xe8dcc0, FLOUR = 0xf2ede0, WHEAT = 0xe0bb58, STUBBLE = 0xd8c48a, PATH = 0xc8ad86, HAY = 0xd8b45a;
const BRICK = 0xb0624f, BAND = 0xe4d8c0, SLATE = 0x7d8aa0, ZINC = 0x8a96a2, SOOT = 0x2c2a28;

/** Sac de grain ou de farine, couché ou debout */
function sack(f: Fr, x: number, y: number, z: number, r: number, color = SACK, up = false) {
  f.add(new THREE.IcosahedronGeometry(0.032, 0).scale(up ? 0.9 : 1.25, up ? 1.35 : 0.75, 0.9), x, y + (up ? 0.04 : 0.024), z, color, false, 0, 0, r);
  if (up) f.box(0.02, 0.012, 0.02, x, y + 0.082, z, dk(color, 0.85));
}

/** Cheval de trait, tourné vers +x local */
function horse(f: Fr, coat = 0x8a5a3a) {
  f.box(0.15, 0.07, 0.065, -0.01, 0.075, 0, coat);
  f.box(0.04, 0.07, 0.045, 0.08, 0.11, 0, coat, false, -0.5);
  f.box(0.06, 0.03, 0.035, 0.115, 0.15, 0, coat, false, 0.35);
  f.box(0.02, 0.05, 0.012, 0.075, 0.13, 0, dk(coat, 0.55), false, -0.5);
  for (const s of [-1, 1]) for (const dx of [-0.06, 0.05]) { f.box(0.016, 0.075, 0.016, dx, 0.0, s * 0.022, dk(coat, 0.85)); f.box(0.02, 0.012, 0.02, dx, 0.0, s * 0.022, 0xe8e0d0); }
  f.box(0.012, 0.06, 0.012, -0.09, 0.05, 0, dk(coat, 0.5), false, 0.4);
  f.box(0.07, 0.012, 0.07, 0.0, 0.112, 0, 0x5a3a2a);
}

/** Moissonneur : le bras qui tient la faucille va et vient (personnage animé du kit, à défaut figé) */
function reaper(K: ModelKit, f: Fr, x: number, z: number, ry: number, body: number, phase: number) {
  person(f, x, z, ry, body, { arms: 'one', hat: 'brim', hatColor: 0xd8c080 });
  const g = f.sub(x, z, ry), sh = g.w(-0.037, 0.12, 0);
  const draw = (q: Parts) => {
    const h = g.on(q, [0, 0, 0]);
    h.box(0.016, 0.016, 0.045, -0.037, 0.108, 0.026, body);
    h.box(0.006, 0.006, 0.03, -0.037, 0.11, 0.058, C.darkwood);
    h.add(new THREE.TorusGeometry(0.022, 0.003, 3, 8, PI * 1.2).rotateY(PI / 2), -0.037, 0.11, 0.09, 0xc8ccd2);
  };
  if (K.fan) K.fan(draw, sh, [Math.cos(f.ry + ry), 0, -Math.sin(f.ry + ry)], 0.5, 1.3, phase);
  else draw(f.p);
}

/** Porteur, un sac sur l'épaule */
function carrier(f: Fr, x: number, z: number, ry: number, body: number, hat: 'cap' | 'none' | 'brim' = 'cap', sackC = SACK) {
  person(f, x, z, ry, body, { arms: 'one', hat, hatColor: 0x6a5a48 });
  const g = f.sub(x, z, ry);
  g.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.4, 0.8, 0.9), 0.022, 0.19, 0, sackC);
}

/** Touffes d'herbe et fleurs semées sur la parcelle, hors des zones `skip` */
function tufts(f: Fr, n: number, seed: number, skip: (x: number, z: number) => boolean, flowers: number[]) {
  for (let i = 0; i < n; i++) {
    const x = -0.96 + H(i, seed) * 1.92, z = -0.96 + H(i, seed + 1) * 1.92;
    if (skip(x, z)) continue;
    if (i % 3) f.cone(0.012, 0.04 + H(i, seed + 2) * 0.02, 4, x, 0, z, dk(GRASSD, 0.9 + H(i, seed + 3) * 0.2));
    else f.ball(0.022, x, 0.006, z, GRASS, false, 1, 0.6, 1);
    if (i % 4 === 0) f.box(0.012, 0.012, 0.012, x, 0.04, z, flowers[i % flowers.length]);
  }
}

/** Arbre feuillu (pommier en fruits si `fruit`) */
function tree(f: Fr, x: number, z: number, s: number, seed: number, fruit = 0) {
  f.add(new THREE.CylinderGeometry(0.02 * s, 0.035 * s, 0.22 * s, 6).translate(0, 0.11 * s, 0), x, 0, z, 0x6a4a30);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + seed, r = (0.09 + H(i, seed) * 0.03) * s;
    const px = x + Math.cos(a) * (i ? 0.07 * s : 0), pz = z + Math.sin(a) * (i ? 0.07 * s : 0), py = (0.26 + H(i, seed + 1) * 0.08) * s;
    f.add(new THREE.DodecahedronGeometry(r, 0), px, py, pz, dk(LEAF, 0.85 + H(i, seed + 2) * 0.2));
    if (fruit && i) f.box(0.016, 0.016, 0.016, px + r * 0.6, py, pz + r * 0.3, fruit);
  }
}

/** Le moulin-tour : butte, socle de pierre, tour à colombages, galerie, chapeau tourné face au vent, ailes qui tournent */
function towerMill(K: MillKit, f: Fr, v: number) {
  // la butte herbue et son muret de pierres sèches, le socle de moellons
  f.cyl(0.42, 0.5, 0.05, 14, MX, -0.012, MZ, dk(GRASS, 0.95));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; f.box(0.1, 0.035, 0.05, MX + Math.cos(a) * 0.47, 0, MZ + Math.sin(a) * 0.47, dk(C.darkstone, 0.88 + H(i, 3) * 0.2), false, 0, -a); }
  f.cyl(0.3, 0.33, 0.14, 8, MX, 0.038, MZ, C.darkstone);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 1; j++) { const a = ((i + 0.5) / 8) * PI * 2 + PI / 8; f.box(0.1, 0.05, 0.02, MX + Math.cos(a) * 0.305, 0.08, MZ + Math.sin(a) * 0.305, dk(C.darkstone, 0.86 + H(i, j + 5) * 0.18), false, 0, -a + PI / 2); }
  // la tour octogonale qui s'amincit : torchis crème, poteaux et décharges de bois sombre, deux sablières
  const y0 = 0.178, hT = 0.78, rb = 0.26, rt = 0.2;
  f.cyl(rt, rb, hT, 8, MX, y0, MZ, C.cream);
  const rAt = (y: number) => rb - ((y - y0) / hT) * (rb - rt);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    f.add(new THREE.BoxGeometry(0.022, hT + 0.01, 0.018), MX + Math.cos(a) * ((rb + rt) / 2 + 0.006), y0 + hT / 2, MZ + Math.sin(a) * ((rb + rt) / 2 + 0.006), C.darkwood, false, 0, 0.075, -a);
    if (i % 2) { const b = a + PI / 8, y = y0 + 0.2; f.add(new THREE.BoxGeometry(0.014, 0.22, 0.014), MX + Math.cos(b) * (rAt(y) + 0.008), y, MZ + Math.sin(b) * (rAt(y) + 0.008), C.darkwood, false, 0.6, 0, -b + PI / 2); }
  }
  for (const y of [y0 + 0.3, y0 + 0.58]) f.add(new THREE.CylinderGeometry(rAt(y) + 0.012, rAt(y) + 0.012, 0.024, 8, 1, true), MX, y, MZ, C.darkwood);
  // la porte et son linteau, les fenêtres (allumées la nuit), la lucarne des sacs sous le chapeau
  f.box(0.1, 0.17, 0.02, MX, y0, MZ + rb - 0.004, C.door); f.box(0.13, 0.02, 0.024, MX, y0 + 0.17, MZ + rb - 0.004, C.darkwood);
  for (const [a, y] of [[0.0, 0.48], [PI * 0.55, 0.36], [-PI * 0.6, 0.62], [PI, 0.42]]) {
    const r = rAt(y) + 0.004;
    f.box(0.05, 0.06, 0.012, MX + Math.sin(a) * r, y, MZ + Math.cos(a) * r, C.win, true, 0, a);
    f.box(0.064, 0.012, 0.016, MX + Math.sin(a) * r, y - 0.008, MZ + Math.cos(a) * r, C.darkwood, false, 0, a);
  }
  // la galerie de planches tout autour, ses consoles et son garde-corps
  const gy = 0.3, gr = 0.38;
  f.cyl(gr, gr, 0.018, 12, MX, gy, MZ, C.wood);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + PI / 8, cx = MX + Math.cos(a) * gr, cz = MZ + Math.sin(a) * gr;
    f.box(0.01, 0.07, 0.01, cx, gy + 0.018, cz, C.darkwood);
    if (i % 2 === 0) f.tube([MX + Math.cos(a) * 0.3, 0.19, MZ + Math.sin(a) * 0.3], [MX + Math.cos(a) * (gr - 0.03), gy, MZ + Math.sin(a) * (gr - 0.03)], 0.007, C.darkwood);
  }
  f.add(new THREE.TorusGeometry(gr, 0.006, 3, 16).rotateX(PI / 2), MX, gy + 0.088, MZ, C.darkwood);
  // l'escalier de bois de la butte jusqu'à la porte
  for (let k = 0; k < 3; k++) f.box(0.14, 0.02 + k * 0.022, 0.05, MX, 0.0, MZ + 0.5 - k * 0.05, C.wood);
  // le chapeau, la queue et sa roue, face à la façade (+z). Pas de chapeau qui se tourne face au vent (`vane`) : une pièce
  // à part par moulin, donc un appel de dessin de plus chacun, ce que la qualité Réduite paie
  const g = new Fr(f.p, MX, MZ, 0, 1, 0), cy = f.base + y0 + hT;
  g.cyl(rt + 0.03, rt + 0.03, 0.03, 10, 0, cy, 0, C.darkwood);
  g.cone(rt + 0.06, 0.34, 10, 0, cy + 0.03, 0, 0x8a5a44);
  for (const t of [0.3, 0.62]) g.add(new THREE.CylinderGeometry((rt + 0.06) * (1 - t) + 0.005, (rt + 0.06) * (1 - t) + 0.005, 0.012, 10, 1, true), 0, cy + 0.03 + 0.34 * t, 0, dk(0x8a5a44, 0.78));
  g.ball(0.024, 0, cy + 0.38, 0, C.darkwood);
  g.box(0.012, 0.06, 0.012, 0, cy + 0.38, 0, IRON); g.box(0.06, 0.03, 0.004, 0.03, cy + 0.42, 0, IRON);
  g.box(0.08, 0.08, 0.06, 0, cy + 0.07, rt + 0.03, 0x8a5a44); g.box(0.04, 0.05, 0.004, 0, cy + 0.08, rt + 0.062, C.door);
  // la queue : deux longerons du chapeau au sol, derrière, et sa roue à rayons
  g.tube([0.06, cy + 0.04, -rt], [0.0, 0.07, -0.6], 0.011, C.darkwood);
  g.tube([-0.06, cy + 0.04, -rt], [0.0, 0.07, -0.6], 0.011, C.darkwood);
  g.tube([0, cy - 0.3, -rt - 0.04], [0, 0.18, -0.48], 0.008, C.darkwood);
  g.add(new THREE.TorusGeometry(0.05, 0.008, 4, 10).rotateY(PI / 2), 0, 0.058, -0.6, C.darkwood);
  for (let k = 0; k < 3; k++) g.add(new THREE.BoxGeometry(0.006, 0.1, 0.006), 0, 0.058, -0.6, C.wood, false, 0, (k * PI) / 3);
  // les ailes : arbre qui sort du chapeau, quatre bras, treillis et toiles (une roulée sur les variantes 1)
  const hub: V3 = [MX, cy + 0.12, MZ + rt + 0.11];
  g.add(new THREE.CylinderGeometry(0.03, 0.035, 0.14, 8).rotateX(PI / 2), 0, cy + 0.12, rt + 0.04, C.darkwood);
  const r = K.spin(hub, [0, 0, 1], 0.6);
  r.add(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8).rotateX(PI / 2), 0, 0, 0.01, dk(C.darkwood, 0.85));
  const L = 0.7;
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2 + PI / 4, cloth = !(v === 1 && k % 2);
    r.add(new THREE.BoxGeometry(0.022, L, 0.02).translate(0, L / 2 + 0.02, 0), 0, 0, 0, C.wood, 0, false, a);
    r.add(new THREE.BoxGeometry(0.012, L * 0.74, 0.012).translate(0.13, L * 0.6, 0), 0, 0, 0, C.wood, 0, false, a);
    for (let j = 0; j < 6; j++) r.add(new THREE.BoxGeometry(0.15, 0.008, 0.01).translate(0.066, L * 0.25 + j * L * 0.12, 0.006), 0, 0, 0, C.wood, 0, false, a);
    if (cloth) r.add(new THREE.BoxGeometry(0.12, L * 0.7, 0.005).translate(0.07, L * 0.6, -0.006), 0, 0, 0, 0xf2e8d2, 0, false, a);
    else r.add(new THREE.CylinderGeometry(0.01, 0.01, L * 0.7, 5).translate(0.02, L * 0.6, -0.008), 0, 0, 0, 0xf2e8d2, 0, false, a);
  }
  // la lanterne de la porte
  lantern(f.p, MX + 0.09, f.base + y0 + 0.2, MZ + rb + 0.02);
}

export function windmillModel(p: Parts, age: number, K: MillKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  if (age >= 3) minoterie(p, K, vv); else village(p, K, vv);
  if (K.far) far(K.far(), age);
}

/** Moyen Âge (voir l'en-tête) */
function village(p: Parts, K: MillKit, v: number) {
  const f = new Fr(p);
  towerMill(K, f, v);
  // le chemin de terre de la route (devant) à l'escalier du moulin, et sa branche vers la maison
  for (let i = 0; i < 7; i++) f.box(0.16, 0.004, 0.12, MX + 0.04 + Math.sin(i * 0.7) * 0.03, -0.001, 0.94 - i * 0.1, dk(PATH, 0.92 + H(i, 7) * 0.12), false, 0, i * 0.2);
  for (let i = 0; i < 5; i++) f.box(0.12, 0.004, 0.1, -0.12 + i * 0.12, -0.001, 0.32 - i * 0.03, dk(PATH, 0.9 + H(i, 8) * 0.12), false, 0, i * 0.4);
  // la maison du meunier, derrière à droite : soubassement de pierre, colombages, toit de chaume, cheminée qui fume
  const hx = 0.5, hz = -0.5, W = 0.56, D = 0.36, Hh = 0.3;
  f.box(W, 0.07, D, hx, 0, hz, C.darkstone);
  f.box(W - 0.01, Hh - 0.07, D - 0.01, hx, 0.07, hz, C.cream);
  for (let i = 0; i <= 4; i++) f.box(0.02, Hh - 0.07, 0.012, hx - W / 2 + 0.01 + i * ((W - 0.02) / 4), 0.07, hz + D / 2 + 0.002, C.darkwood);
  f.box(W, 0.018, 0.014, hx, Hh - 0.018, hz + D / 2 + 0.003, C.darkwood); f.box(W, 0.016, 0.014, hx, 0.15, hz + D / 2 + 0.003, C.darkwood);
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.012, 0.13, 0.012), hx + s * 0.2, 0.16, hz + D / 2 + 0.005, C.darkwood, false, s * 0.6);
  f.box(0.08, 0.15, 0.014, hx - 0.06, 0.0, hz + D / 2 + 0.006, C.door);
  for (const x of [hx + 0.1, hx + 0.21]) { f.box(0.06, 0.05, 0.012, x, 0.17, hz + D / 2 + 0.006, C.win, true); f.box(0.07, 0.01, 0.02, x, 0.165, hz + D / 2 + 0.01, C.darkwood); }
  f.box(0.012, 0.06, 0.05, hx - W / 2 - 0.004, 0.17, hz, C.win, true);
  tiledRoof(f.p, hx, f.base + Hh, hz, W, D, 0.2, [C.thatch, 0xc8a868, 0xb0985e][v], C.cream, 0, 4, 0.04);
  f.box(0.07, 0.24, 0.07, hx + 0.18, Hh, hz - 0.06, C.darkstone); f.box(0.085, 0.02, 0.085, hx + 0.18, Hh + 0.24, hz - 0.06, dk(C.darkstone, 0.8));
  K.smoke(...f.w(hx + 0.18, Hh + 0.28, hz - 0.06), 0);
  lantern(f.p, hx - 0.12, f.base + 0.2, hz + D / 2 + 0.03);
  // les ruches de paille contre le mur, le banc, le chat sur le rebord
  for (const x of [hx + 0.24, hx + 0.16]) { f.box(0.06, 0.03, 0.06, x, 0, hz + D / 2 + 0.06, C.wood); f.add(new THREE.SphereGeometry(0.03, 7, 4, 0, PI * 2, 0, PI / 2).scale(1, 1.3, 1), x, 0.03, hz + D / 2 + 0.06, HAY); }
  f.box(0.12, 0.012, 0.035, hx - 0.15, 0.045, hz + D / 2 + 0.04, C.wood); for (const d of [-0.05, 0.05]) f.box(0.01, 0.045, 0.03, hx - 0.15 + d, 0, hz + D / 2 + 0.04, C.darkwood);
  f.box(0.03, 0.02, 0.016, hx + 0.21, 0.205, hz + D / 2 + 0.024, 0x3a3a3e); f.box(0.014, 0.014, 0.014, hx + 0.228, 0.222, hz + D / 2 + 0.024, 0x3a3a3e);
  // le grenier sur ses champignons de pierre, à droite : plancher, planches, toit de bardeaux, échelle
  const gx = 0.78, gz = 0.04;
  for (const [u, w] of [[-0.08, -0.07], [0.08, -0.07], [-0.08, 0.07], [0.08, 0.07]]) { f.cyl(0.012, 0.018, 0.06, 6, gx + u, 0, gz + w, C.darkstone); f.cyl(0.028, 0.026, 0.014, 8, gx + u, 0.06, gz + w, C.darkstone); }
  f.box(0.22, 0.016, 0.2, gx, 0.074, gz, C.darkwood);
  f.box(0.2, 0.15, 0.18, gx, 0.09, gz, 0xb8946c);
  for (let k = 0; k < 5; k++) f.box(0.006, 0.15, 0.184, gx - 0.08 + k * 0.04, 0.09, gz, dk(0xb8946c, 0.8));
  f.box(0.06, 0.1, 0.006, gx - 0.04, 0.1, gz + 0.093, C.door);
  tiledRoof(f.p, gx, f.base + 0.24, gz, 0.2, 0.18, 0.08, 0x9a7a5a, 0xb8946c, PI / 2, 3, 0.03);
  f.tube([gx - 0.04, 0, gz + 0.2], [gx - 0.04, 0.09, gz + 0.1], 0.006, C.wood);
  f.tube([gx - 0.0, 0, gz + 0.2], [gx - 0.0, 0.09, gz + 0.1], 0.006, C.wood);
  // le champ de blé, devant à gauche : rangs debout, chaume, gerbes en moyettes ; deux moissonneurs, la lieuse
  const fx0 = -0.96, fx1 = -0.3, fz0 = 0.26, fz1 = 0.96;
  f.box(fx1 - fx0, 0.004, fz1 - fz0, (fx0 + fx1) / 2, -0.002, (fz0 + fz1) / 2, STUBBLE);
  for (let i = 0; i < 7; i++) { const x = fx0 + 0.04 + i * 0.05; f.box(0.036, 0.06 + H(i, 13) * 0.012, 0.36, x, 0, fz0 + 0.18 + 0.32, dk(WHEAT, 0.9 + H(i, 14) * 0.15)); }
  for (let i = 0; i < 5; i++) f.box(0.012, 0.003, fz1 - fz0 - 0.06, fx0 + 0.42 + i * 0.05, 0.002, (fz0 + fz1) / 2, dk(STUBBLE, 0.85));
  for (const [x, z] of [[-0.5, 0.36], [-0.38, 0.52], [-0.52, 0.66], [-0.4, 0.84]]) for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3 + 0.4; f.add(new THREE.CylinderGeometry(0.008, 0.018, 0.09, 4), x + Math.cos(a) * 0.018, 0.04, z + Math.sin(a) * 0.018, dk(HAY, 0.95), false, Math.cos(a) * 0.3, -Math.sin(a) * 0.3); }
  reaper(K, f, -0.58, 0.46, -PI / 2, 0xe8dcc0, 0); reaper(K, f, -0.6, 0.74, -PI / 2, 0xa8624a, 1.7);
  person(f, -0.46, 0.6, PI * 0.8, 0xc8a070, { arms: 'front', hat: 'none' });
  for (let k = 0; k < 2; k++) f.add(new THREE.CylinderGeometry(0.012, 0.014, 0.09, 5).rotateZ(PI / 2), -0.44, 0.012 + k * 0.024, 0.66, HAY);
  // l'épouvantail au fond du champ
  f.box(0.01, 0.2, 0.01, -0.86, 0, 0.9, C.darkwood); f.box(0.12, 0.01, 0.01, -0.86, 0.15, 0.9, C.darkwood);
  f.box(0.05, 0.06, 0.03, -0.86, 0.12, 0.9, 0x8a6a48); f.ball(0.022, -0.86, 0.2, 0.9, HAY); f.cyl(0.035, 0.035, 0.005, 8, -0.86, 0.218, 0.9, 0xb89458); f.cone(0.02, 0.03, 6, -0.86, 0.222, 0.9, 0xb89458);
  // la charrette de grain qui arrive au moulin, son cheval, le paysan ; les sacs déjà déchargés au pied de l'escalier
  const cart = f.sub(0.02, 0.48, -PI / 2 - 0.25);
  cart.box(0.2, 0.02, 0.13, 0, 0.065, 0, C.wood);
  for (const s of [-1, 1]) { cart.box(0.2, 0.04, 0.008, 0, 0.085, s * 0.062, C.darkwood); cart.add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10).rotateX(PI / 2), -0.02, 0.05, s * 0.074, C.darkwood); for (let k = 0; k < 3; k++) cart.add(new THREE.BoxGeometry(0.006, 0.094, 0.006), -0.02, 0.05, s * 0.074, C.wood, false, (k * PI) / 3); }
  for (const [u, w, r] of [[-0.06, -0.03, 0.2], [-0.06, 0.03, -0.3], [0.0, -0.03, 0.4], [0.0, 0.03, 0.1], [-0.03, 0, 1.0]]) sack(cart, u, u === -0.03 ? 0.13 : 0.085, w, r);
  for (const s of [-1, 1]) cart.box(0.18, 0.008, 0.008, 0.18, 0.08, s * 0.035, C.wood);
  horse(cart.sub(0.24, 0, 0), [0x8a5a3a, 0x6a5a50, 0xb89070][v]);
  person(cart, 0.12, 0.1, PI / 2, 0x7a5a3a, { arms: 'front', hat: 'cone', hatColor: 0x6a4a3a });
  for (const [x, z, r, up] of [[MX + 0.14, 0.26, 0.4, 1], [MX + 0.2, 0.24, -0.2, 1], [MX + 0.17, 0.3, 1.2, 0], [MX - 0.14, 0.28, 0.6, 1]] as [number, number, number, number][]) sack(f, x, z === 0.3 ? 0.065 : 0, z, r, SACK, !!up);
  carrier(f, MX + 0.06, 0.34, PI, 0xf0e8d8, 'none', FLOUR);
  // la meule de rechange appuyée contre la butte, le meunier enfariné qui la regarde
  f.add(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 12).rotateX(PI / 2), MX - 0.34, 0.09, MZ + 0.4, 0xb8b2a6, false, 0.25);
  f.cyl(0.02, 0.02, 0.037, 8, MX - 0.34, 0.08, MZ + 0.4, dk(0xb8b2a6, 0.7));
  person(f, MX - 0.24, MZ + 0.56, -PI * 0.7, 0xf2ece0, { arms: 'down', hat: 'cap', hatColor: 0xf2ece0 });
  // le puits de pierre et son treuil, la basse-cour, le chien
  const wx = 0.62, wz = 0.48;
  f.cyl(0.07, 0.075, 0.07, 10, wx, 0, wz, C.darkstone); f.cyl(0.055, 0.055, 0.072, 10, wx, 0.001, wz, 0x3a4a5a);
  for (const s of [-1, 1]) f.box(0.012, 0.16, 0.012, wx + s * 0.07, 0.06, wz, C.darkwood);
  f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.15, 6).rotateZ(PI / 2), wx, 0.19, wz, C.wood);
  f.box(0.003, 0.08, 0.003, wx, 0.11, wz, ROPE); f.cyl(0.016, 0.013, 0.025, 7, wx, 0.09, wz, C.wood);
  tiledRoof(f.p, wx, f.base + 0.22, wz, 0.18, 0.12, 0.05, 0x9a7a5a, C.darkwood, 0, 2, 0.02);
  for (const [x, z, c] of [[0.36, 0.62, 0xf4f0e8], [0.42, 0.7, 0xb8743a], [0.3, 0.74, 0xf4f0e8], [0.46, 0.58, 0x5a3a2a]] as number[][]) {
    f.box(0.028, 0.022, 0.018, x, 0.012, z, c); f.box(0.01, 0.01, 0.008, x + 0.016, 0.03, z, 0xd84a3e); f.box(0.006, 0.012, 0.004, x, 0, z, 0xe8a83c);
  }
  { const d = f.sub(0.2, 0.7, 0.8); d.box(0.03, 0.03, 0.06, 0, 0.022, 0, 0x8a6a48); d.box(0.022, 0.024, 0.026, 0, 0.044, 0.036, 0x8a6a48); for (const [u, w] of [[-0.01, -0.022], [0.01, -0.022], [-0.01, 0.022], [0.01, 0.022]]) d.box(0.007, 0.022, 0.007, u, 0, w, 0x6a4a30); d.box(0.006, 0.006, 0.03, 0, 0.04, -0.04, 0x8a6a48); }
  // la clôture de plessis le long de la basse-cour et du jardin, le pommier, les haies du fond
  for (let i = 0; i < 9; i++) f.box(0.012, 0.08, 0.012, 0.2 + i * 0.09, 0, 0.96, C.darkwood);
  for (const y of [0.025, 0.055]) f.box(0.74, 0.016, 0.01, 0.56, y, 0.96, dk(C.wood, 0.9));
  for (let i = 0; i < 5; i++) f.box(0.012, 0.08, 0.012, 0.96, 0, 0.56 + i * 0.1, C.darkwood);
  for (const y of [0.025, 0.055]) f.box(0.01, 0.016, 0.4, 0.96, y, 0.76, dk(C.wood, 0.9));
  tree(f, 0.82, 0.78, 1.1, 2, 0xd8382e);
  tree(f, -0.86, -0.86, 1.2, 5);
  for (let i = 0; i < 4; i++) f.add(new THREE.DodecahedronGeometry(0.06 + H(i, 19) * 0.02, 0), 0.06 + i * 0.16, 0.05, -0.94, dk(LEAF, 0.8 + H(i, 20) * 0.2));
  // le carré de choux du meunier
  for (let i = 0; i < 8; i++) f.ball(0.022, 0.2 + (i % 4) * 0.06, 0.012, -0.2 + Math.floor(i / 4) * 0.07, i % 2 ? 0x6fa35a : 0x8fbf6a, false, 1, 0.7, 1);
  tufts(f, 26, 60, (x, z) => Math.hypot(x - MX, z - MZ) < 0.52 || (x < -0.28 && z > 0.24) || (x > 0.2 && z < -0.3) || (Math.abs(x - MX - 0.04) < 0.12 && z > 0.2) || (x > 0.65 && Math.abs(z - 0.04) < 0.14), [0xd8382e, 0xf2e27a, 0xb9a6e6, C.white]);
}

/** Âge industriel (voir l'en-tête) */
function minoterie(p: Parts, K: MillKit, v: number) {
  const f = new Fr(p);
  // la cour pavée et le trottoir de la rue
  f.box(1.92, 0.006, 1.2, 0, -0.002, 0.3, 0xa8a298);
  for (let i = 0; i < 8; i++) f.box(0.08, 0.004, 0.05, -0.92 + H(i, 70) * 1.84, 0.003, -0.24 + H(i, 71) * 1.14, dk(0xa8a298, 0.86 + H(i, 72) * 0.16), false, 0, H(i, 73) * 0.4);
  // le grand moulin : quatre niveaux de brique, bandeaux, fenêtres cintrées, portes de chargement, toit d'ardoise
  const mx = -0.3, mz = -0.42, W = 0.84, D = 0.56, Hm = 0.96;
  f.box(W, Hm, D, mx, 0, mz, BRICK);
  f.box(W + 0.02, 0.06, D + 0.02, mx, 0, mz, dk(C.darkstone, 0.9));
  for (const y of [0.24, 0.48, 0.72]) f.box(W + 0.016, 0.018, D + 0.016, mx, y, mz, BAND);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) f.box(0.03, 0.05, 0.03, mx + s * (W / 2), 0.08 + k * 0.15, mz + D / 2, k % 2 ? BAND : dk(BAND, 0.9));
  for (let lv = 0; lv < 4; lv++) {
    const y = 0.07 + lv * 0.24, h = lv === 3 ? 0.13 : 0.12;
    for (const x of [-0.32, -0.19, 0.19, 0.32]) {
      f.box(0.07, h, 0.014, mx + x, y, mz + D / 2 + 0.002, C.win, true);
      f.box(0.084, 0.022, 0.018, mx + x, y + h, mz + D / 2 + 0.004, BAND);
      f.box(0.08, 0.014, 0.022, mx + x, y - 0.012, mz + D / 2 + 0.006, BAND);
    }
    for (const z of [-0.16, 0.0, 0.16]) f.box(0.014, h, 0.06, mx - W / 2 - 0.002, y, mz + z, C.win, true);
    f.box(0.1, 0.15, 0.014, mx, y - 0.02, mz + D / 2 + 0.004, 0x5a4636);
    f.box(0.012, 0.15, 0.016, mx, y - 0.02, mz + D / 2 + 0.008, dk(0x5a4636, 0.7));
  }
  tiledRoof(f.p, mx, f.base + Hm, mz, W, D, 0.24, [SLATE, 0x6a7488, 0x8a6a5a][v], BRICK, 0, 6, 0.03);
  // la lucarne du monte-sacs, sa potence, la corde et le sac qui se balance en montant
  f.box(0.16, 0.16, 0.14, mx, Hm, mz + D / 2 - 0.07, BRICK); tiledRoof(f.p, mx, f.base + Hm + 0.16, mz + D / 2 - 0.07, 0.14, 0.18, 0.08, SLATE, BRICK, PI / 2, 3, 0.02);
  f.box(0.08, 0.1, 0.006, mx, Hm + 0.02, mz + D / 2 + 0.002, 0x5a4636);
  f.box(0.016, 0.016, 0.18, mx, Hm + 0.13, mz + D / 2 + 0.06, C.darkwood);
  const sw = (K.swing ?? K.sway)(f.w(mx, Hm + 0.13, mz + D / 2 + 0.14), [1, 0, 0], 0.12, 0.7), q = new Fr(sw, 0, 0, 0, 1, 0);
  q.box(0.003, 0.36, 0.003, 0, -0.36, 0, ROPE);
  q.add(new THREE.IcosahedronGeometry(0.034, 0).scale(0.9, 1.4, 0.9), 0, -0.4, 0, SACK);
  // l'enseigne de la minoterie : panneau sombre et lettres dorées
  f.box(0.42, 0.06, 0.012, mx, 0.86, mz + D / 2 + 0.01, 0x2c3e4a);
  for (let k = 0; k < 10; k++) f.box(0.022, 0.026, 0.004, mx - 0.17 + k * 0.038, 0.877, mz + D / 2 + 0.018, C.gold);
  // le quai de chargement couvert le long de la façade : plancher, auvent de zinc sur consoles, sacs, balance, porteurs
  f.box(W - 0.04, 0.08, 0.16, mx, 0, mz + D / 2 + 0.08, dk(C.darkstone, 0.95));
  f.box(W - 0.04, 0.012, 0.17, mx, 0.08, mz + D / 2 + 0.085, C.darkwood);
  f.add(new THREE.BoxGeometry(W - 0.02, 0.012, 0.2), mx, 0.25, mz + D / 2 + 0.1, ZINC, false, 0, 0.3);
  for (const x of [-0.36, 0, 0.36]) f.tube([mx + x, 0.2, mz + D / 2 + 0.004], [mx + x, 0.24, mz + D / 2 + 0.18], 0.006, IRON);
  for (const [x, z, r, up] of [[-0.62, 0.0, 0.2, 1], [-0.57, -0.02, -0.3, 1], [-0.6, 0.03, 1.0, 0], [-0.5, 0.02, 0.4, 1], [-0.1, 0.02, 0.8, 0], [-0.05, 0.0, -0.4, 1], [-0.07, 0.03, 0.1, 0]] as number[][])
    sack(f, x, 0.092 + (up ? 0 : z > 0.02 ? 0.035 : 0), mz + D / 2 + 0.06 + z, r, FLOUR, !!up);
  f.box(0.05, 0.05, 0.04, -0.3, 0.092, mz + D / 2 + 0.1, 0x3c3c40); f.box(0.06, 0.006, 0.05, -0.3, 0.142, mz + D / 2 + 0.1, IRON);
  carrier(f, -0.42, mz + D / 2 + 0.11, PI * 0.5, 0x6a7a8a, 'cap', FLOUR);
  person(f, -0.2, mz + D / 2 + 0.1, PI, 0xf2ece0, { y: 0.092, arms: 'front', hat: 'cap', hatColor: 0xf2ece0 });
  // la salle des machines à droite : brique, hautes baies cintrées, toit de zinc et lanterneau, porte du foyer qui rougeoie
  const ex = 0.46, ez = -0.56, EW = 0.44, ED = 0.36, EH = 0.42;
  f.box(EW, EH, ED, ex, 0, ez, BRICK);
  for (const x of [-0.12, 0.0, 0.12]) { f.box(0.07, 0.24, 0.014, ex + x, 0.08, ez + ED / 2 + 0.002, C.win, true); f.box(0.084, 0.024, 0.018, ex + x, 0.32, ez + ED / 2 + 0.004, BAND); }
  f.box(EW + 0.016, 0.02, ED + 0.016, ex, 0.37, ez, BAND);
  tiledRoof(f.p, ex, f.base + EH, ez, EW, ED, 0.12, ZINC, BRICK, 0, 4, 0.02);
  f.box(0.2, 0.05, 0.1, ex, EH + 0.08, ez, ZINC); f.box(0.18, 0.03, 0.104, ex, EH + 0.07, ez, C.win, true);
  f.box(0.06, 0.07, 0.006, ex + EW / 2 + 0.002, 0.03, ez + 0.08, 0xff8a3a, true, 0, PI / 2);
  // la haute cheminée de brique cerclée de fer, couronnée, qui fume
  const kx = 0.8, kz = -0.84;
  f.box(0.18, 0.14, 0.18, kx, 0, kz, dk(C.darkstone, 0.92));
  f.cyl(0.045, 0.075, 1.5, 10, kx, 0.14, kz, BRICK);
  for (const y of [0.5, 0.85, 1.2]) { const r = 0.075 - ((y - 0.14) / 1.5) * 0.03 + 0.004; f.cyl(r, r, 0.016, 10, kx, y, kz, IRON); }
  f.cyl(0.06, 0.05, 0.05, 10, kx, 1.64, kz, BAND);
  f.cyl(0.04, 0.04, 0.012, 10, kx, 1.69, kz, SOOT);
  K.smoke(...f.w(kx, 1.72, kz), 2);
  // le tas de charbon et le chauffeur à la pelle, la brouette
  f.cone(0.14, 0.1, 7, 0.82, 0, -0.36, SOOT); f.cone(0.07, 0.05, 6, 0.92, 0, -0.26, dk(SOOT, 1.2));
  person(f, 0.72, -0.28, PI * 0.25, 0x5a5a60, { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  f.tube([0.72, 0.1, -0.24], [0.76, 0.02, -0.18], 0.004, C.darkwood); f.box(0.03, 0.006, 0.03, 0.765, 0.012, -0.17, IRON);
  { const b = f.sub(0.58, -0.22, 0.6); b.box(0.07, 0.03, 0.05, 0, 0.03, 0, 0x6a5a4a); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(PI / 2), 0, 0.02, 0.04, IRON); for (const s of [-1, 1]) b.box(0.006, 0.006, 0.08, s * 0.025, 0.04, -0.05, C.darkwood); b.cone(0.03, 0.02, 5, 0, 0.06, 0, SOOT); }
  // les deux silos de tôle rivetée, leurs échelles et la passerelle couverte qui monte au grenier du moulin
  for (const [sx, sz] of [[-0.86, -0.12], [-0.86, 0.12]]) {
    f.cyl(0.1, 0.1, 0.66, 9, sx, 0, sz, 0xb8bcc0);
    for (const y of [0.16, 0.33, 0.5]) f.cyl(0.103, 0.103, 0.01, 9, sx, y, sz, dk(0xb8bcc0, 0.8));
    f.cone(0.11, 0.08, 9, sx, 0.66, sz, dk(0xb8bcc0, 0.85));
    for (let k = 0; k < 9; k++) f.box(0.03, 0.004, 0.004, sx + 0.1, 0.06 + k * 0.07, sz, IRON);
  }
  f.box(0.07, 0.07, 0.38, -0.86, 0.7, 0.0, dk(0xb8bcc0, 0.9));
  f.add(new THREE.BoxGeometry(0.06, 0.06, 0.2), -0.77, 0.78, -0.15, dk(0xb8bcc0, 0.85), false, 0.5);
  // la voie de chemin de fer devant les silos et le wagon couvert qu'on charge
  for (const x of [-0.66, -0.56]) f.box(0.012, 0.012, 1.0, x, 0.006, 0.42, IRON);
  for (let k = 0; k < 10; k++) f.box(0.16, 0.008, 0.03, -0.61, 0, -0.04 + k * 0.1, 0x6a5040);
  { const w = f.sub(-0.61, 0.42, 0);
    w.box(0.15, 0.13, 0.34, 0, 0.05, 0, 0x8a3a2e); w.box(0.16, 0.02, 0.35, 0, 0.18, 0, dk(0x8a3a2e, 0.75));
    for (let k = 0; k < 5; k++) w.box(0.152, 0.13, 0.006, 0, 0.05, -0.14 + k * 0.07, dk(0x8a3a2e, 0.85));
    w.box(0.155, 0.08, 0.1, 0, 0.06, 0, 0x2a2a2e);
    for (const z of [-0.11, 0.11]) for (const s of [-1, 1]) w.add(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 8).rotateZ(PI / 2), s * 0.05, 0.03, z, 0x2a2a2e);
    w.box(0.03, 0.012, 0.06, 0.09, 0.05, 0, C.darkwood); }
  carrier(f, -0.5, 0.42, -PI / 2, 0x4a5a48, 'cap', FLOUR);
  // le haquet de farine et son cheval, sorti de la cour vers la rue ; le charretier
  const dray = f.sub(0.02, 0.5, PI * 0.5);
  dray.box(0.26, 0.02, 0.14, 0, 0.07, 0, C.darkwood);
  for (const s of [-1, 1]) { dray.add(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 12).rotateX(PI / 2), -0.06, 0.055, s * 0.078, 0x3a3030); for (let k = 0; k < 3; k++) dray.add(new THREE.BoxGeometry(0.006, 0.104, 0.006), -0.06, 0.055, s * 0.078, C.wood, false, (k * PI) / 3); }
  for (let k = 0; k < 6; k++) sack(dray, -0.09 + (k % 3) * 0.06, 0.09 + Math.floor(k / 3) * 0.035, k < 3 ? -0.03 : 0.03, k * 0.5, FLOUR);
  dray.box(0.04, 0.05, 0.12, 0.13, 0.09, 0, C.darkwood);
  for (const s of [-1, 1]) dray.box(0.2, 0.008, 0.008, 0.25, 0.08, s * 0.035, C.wood);
  horse(dray.sub(0.32, 0, 0), [0x3a2a24, 0x8a5a3a, 0xc8c0b0][v]);
  person(dray, 0.13, 0, PI / 2, 0x3a4a6a, { y: 0.11, arms: 'front', hat: 'top', hatColor: 0x2a2a30 });
  // le bureau de la minoterie, devant à droite : brique, pignon à horloge, porte vitrée, fenêtres, perron
  const ox = 0.62, oz = 0.36, OW = 0.36, OD = 0.28, OH = 0.26;
  f.box(OW, OH, OD, ox, 0, oz, BRICK);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.box(0.024, 0.04, 0.024, ox + s * OW / 2, 0.02 + k * 0.065, oz + OD / 2, k % 2 ? BAND : dk(BAND, 0.9));
  tiledRoof(f.p, ox, f.base + OH, oz, OW, OD, 0.14, SLATE, BRICK, PI / 2, 4, 0.025);
  f.box(0.06, 0.14, 0.012, ox, 0.03, oz + OD / 2 + 0.002, 0x4a3a30); f.box(0.04, 0.06, 0.004, ox, 0.09, oz + OD / 2 + 0.008, C.win, true);
  for (const x of [-0.11, 0.11]) { f.box(0.06, 0.08, 0.012, ox + x, 0.1, oz + OD / 2 + 0.002, C.win, true); f.box(0.07, 0.012, 0.02, ox + x, 0.094, oz + OD / 2 + 0.006, BAND); }
  for (let k = 0; k < 2; k++) f.box(0.12, 0.015 + k * 0.015, 0.03, ox, 0, oz + OD / 2 + 0.05 - k * 0.025, C.darkstone);
  f.box(0.1, 0.1, 0.1, ox, OH + 0.02, oz + OD / 2 - 0.05, BRICK); f.add(new THREE.ConeGeometry(0.08, 0.08, 4).rotateY(PI / 4), ox, OH + 0.16, oz + OD / 2 - 0.05, SLATE);
  f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 12).rotateX(PI / 2), ox, OH + 0.07, oz + OD / 2 + 0.002, 0xf6f0e0);
  f.box(0.003, 0.024, 0.003, ox, OH + 0.07, oz + OD / 2 + 0.008, SOOT); f.box(0.018, 0.003, 0.003, ox + 0.006, OH + 0.07, oz + OD / 2 + 0.008, SOOT);
  person(f, ox - 0.12, oz + OD / 2 + 0.08, PI * 0.9, 0x2a2e38, { arms: 'front', hat: 'top', hatColor: 0x2a2a30 });
  // la grille de la cour, ses piliers et l'enseigne en arc, les becs de gaz, la bordure fleurie
  for (const s of [-1, 1]) { f.box(0.06, 0.24, 0.06, 0.02 + s * 0.22, 0, 0.92, dk(BRICK, 0.95)); f.box(0.07, 0.02, 0.07, 0.02 + s * 0.22, 0.24, 0.92, BAND); }
  f.add(new THREE.TorusGeometry(0.2, 0.008, 3, 12, PI), 0.02, 0.26, 0.92, IRON);
  f.box(0.2, 0.045, 0.008, 0.02, 0.4, 0.92, 0x2c3e4a); for (let k = 0; k < 6; k++) f.box(0.016, 0.02, 0.004, -0.06 + k * 0.032, 0.41, 0.926, C.gold);
  for (const [x0, x1] of [[-0.96, -0.24], [0.28, 0.96]]) {
    const n = Math.round((x1 - x0) / 0.08);
    for (let k = 0; k <= n; k++) f.box(0.006, 0.12, 0.006, x0 + k * ((x1 - x0) / n), 0, 0.94, IRON);
    for (const y of [0.03, 0.11]) f.box(x1 - x0, 0.008, 0.006, (x0 + x1) / 2, y, 0.94, IRON);
  }
  for (const [x, z] of [[-0.26, 0.84], [0.3, 0.84], [0.18, -0.02]]) { f.cyl(0.008, 0.012, 0.32, 6, x, 0, z, 0x2c3a3a); f.box(0.04, 0.05, 0.04, x, 0.32, z, 0xffe0a0, true); f.cone(0.035, 0.03, 4, x, 0.37, z, 0x2c3a3a); }
  for (let i = 0; i < 8; i++) f.ball(0.018, -0.2 + (i % 4) * 0.045 + (i > 3 ? 0.52 : 0), 0.01, 0.87, [0xd84a3e, 0xf2e27a, 0xe88ab8][i % 3], false, 1, 0.8, 1);
  // les tonneaux d'huile, les caisses, un chat sur le quai, deux pigeons sur le toit
  for (const [x, z] of [[0.24, -0.34], [0.3, -0.32]]) { f.cyl(0.03, 0.03, 0.08, 8, x, 0, z, 0x6a4a3a); for (const y of [0.015, 0.06]) f.cyl(0.031, 0.031, 0.006, 8, x, y, z, IRON); }
  f.box(0.06, 0.05, 0.06, 0.18, 0, 0.1, 0xb89468); f.box(0.05, 0.04, 0.05, 0.19, 0.05, 0.1, dk(0xb89468, 0.9));
  f.box(0.03, 0.02, 0.016, 0.0, 0.092, mz + D / 2 + 0.14, 0xe89a4a);
  for (const x of [-0.5, -0.46]) f.box(0.022, 0.016, 0.014, x, Hm + 0.24, mz, 0x9aa0ac);
}

/** Version de loin : les grands volumes du moulin et de ses voisins, sans les détails (les ailes et le chapeau restent) */
function far(q: Parts, age: number) {
  const f = new Fr(q);
  if (age >= 3) {
    f.box(0.84, 0.96, 0.56, -0.3, 0, -0.42, BRICK); f.gable(0.84, 0.24, 0.56, -0.3, 0.96, -0.42, SLATE);
    f.box(0.44, 0.42, 0.36, 0.46, 0, -0.56, BRICK); f.gable(0.44, 0.12, 0.36, 0.46, 0.42, -0.56, ZINC);
    f.cyl(0.045, 0.075, 1.6, 5, 0.8, 0, -0.84, BRICK);
    f.cyl(0.1, 0.1, 0.72, 6, -0.86, 0, -0.12, 0xb8bcc0); f.cyl(0.1, 0.1, 0.72, 6, -0.86, 0, 0.12, 0xb8bcc0);
    f.box(0.36, 0.26, 0.28, 0.62, 0, 0.36, BRICK); f.gable(0.28, 0.14, 0.36, 0.62, 0.26, 0.36, SLATE);
    f.box(0.15, 0.18, 0.34, -0.61, 0, 0.42, 0x8a3a2e);
    f.box(0.26, 0.12, 0.14, 0.02, 0, 0.5, FLOUR);
    f.box(1.92, 0.006, 1.2, 0, -0.002, 0.3, 0xa8a298);
    return;
  }
  f.cyl(0.42, 0.5, 0.05, 8, MX, -0.012, MZ, GRASS);
  f.cyl(0.3, 0.33, 0.14, 6, MX, 0.038, MZ, C.darkstone);
  f.cyl(0.2, 0.26, 0.78, 6, MX, 0.178, MZ, C.cream);
  f.cyl(0.38, 0.38, 0.02, 6, MX, 0.3, MZ, C.wood);
  f.box(0.56, 0.3, 0.36, 0.5, 0, -0.5, C.cream); f.gable(0.56, 0.2, 0.36, 0.5, 0.3, -0.5, C.thatch);
  f.box(0.2, 0.24, 0.18, 0.78, 0, 0.04, 0xb8946c);
  f.box(0.66, 0.004, 0.7, -0.63, -0.002, 0.61, STUBBLE); f.box(0.36, 0.06, 0.36, -0.79, 0, 0.6, WHEAT);
  f.box(0.3, 0.14, 0.14, 0.04, 0, 0.46, C.wood);
  f.cyl(0.03, 0.04, 0.2, 4, 0.82, 0, 0.78, 0x6a4a30); f.ball(0.16, 0.82, 0.3, 0.78, LEAF);
  f.cyl(0.03, 0.04, 0.2, 4, -0.86, 0, -0.86, 0x6a4a30); f.ball(0.17, -0.86, 0.32, -0.86, LEAF);
}
