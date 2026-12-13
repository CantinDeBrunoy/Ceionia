import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { Fr, K, LAMP, P0, P1, P2, P3, P4, P5, bush, cloth, cocos, dark, hullRoof, ironRoof, nacreShell, sand, stadium, stilts, tapa, tapaFrame, torch, umu } from './kit';
import { car, clothesLine, coralGarden, gourds, kavaBowl, rolledMats, shellLamp, waterTank, bike, dog } from './vie';
import { PA, palisade, whare } from './pa';
import { GRASS, barrel, crate, flag, gasLamp, limeBlock, limeWall, modernLamp, pole, sacks, seat, shadeSail, starRing, veranda } from './vague10';
import { concreteBlock, container, glassBand, tires } from './vague13';
import { conch, warCanoe } from './vague7';
import { draw as drawV7 } from './vague7';
import { draw as drawV10 } from './vague10';

/**
 * Vague 16 des Mahina (paires : `src/civ-mahina/vague16.ts`) : la tête de pont de l'île de guerre, celle des Écumeurs
 * dans l'histoire des pirates (bug B8 de l'essai pirates, variante A de la planche choisie par l'auteur le 13 déc. 2026 :
 * « comme le village »). Le camp prend les matières du village à chaque âge : le pā de terre, de pieux et de roseaux aux
 * Grands Voyages, la chaux de corail et la tôle peinte à la Vapeur, le béton blanc en coque et le bois lamellé aux Lagons,
 * la nacre et le néon violet aux Cités-Récifs. Des murs bas arrondis, jamais de bastions en étoile. Les soldats en vareuse
 * bleu de nuit, comme ceux de la caserne du village ; les guerriers du pā en pagne rouge. Origine au centre du lot,
 * façade vers +z, 1 = une case
 */

type V3 = [number, number, number];
const PI = Math.PI;
const SKIN = 0x8e5e40, TIRE = 0x26241f, GUNMETAL = 0x3a3a3e, CAMP = 0xc8b48a, REDX = 0xc8302a;

// ---------- Les pièces du camp, à chaque âge ----------

/** Le sol : l'herbe du lot, la terre battue du camp (la dalle de nacre aux Cités-Récifs), quelques taches de sable */
function ground(F: Fr, half: number, a: number, seed: number) {
  K.sink(0.012);
  F.box(half * 2 - 0.04, 0.012, half * 2 - 0.04, 0, 0, 0, GRASS);
  F.box(half * 2 - 0.3, 0.004, half * 2 - 0.3, 0, 0.012, 0, a >= 5 ? P5.shellD : a >= 4 ? 0xd8d2c4 : CAMP);
  if (a >= 5) for (let k = 0; k < Math.round(half * 4); k++) F.box(half * 2 - 0.32, 0.002, 0.006, 0, 0.016, -half + 0.2 + k * 0.5, dark(P5.shellD, 0.92));
  else sand(F.sub(0, 0.012, 0), seed, Math.round(half * 4), half * 0.8, a >= 4 ? 0xcfc8b8 : dark(CAMP, 0.92));
}

/** La couleur d'un combattant : pagne rouge ou brun du pā, puis vareuse bleu de nuit, l'officier en blanc */
const coat = (a: number, i: number) => (a <= 2 ? (i % 2 ? P2.lashRed : P0.tapaBrown) : i % 7 === 3 ? P3.lime : P1.nightBlue);

/** Un soldat debout et son arme à l'épaule : la lance du pā, le fusil à baïonnette, le bâton de lumière des Cités-Récifs */
function soldier(F: Fr, u: number, w: number, ry: number, a: number, i = 0, pose: 'idle' | 'cheer' | 'run' = 'idle', up = 0) {
  F.fig(u, w, coat(a, i), ry, false, pose, up);
  const G = F.sub(u, up, w, ry);
  if (a <= 2) { G.cyl(0.004, 0.004, 0.32, 3, 0.04, 0, 0, P0.post); G.add(new THREE.ConeGeometry(0.008, 0.04, 4), 0.04, 0.34, 0, P0.basalt); return; }
  if (a >= 5) { G.cyl(0.004, 0.004, 0.2, 3, 0.035, 0.04, 0, P5.shellD); G.sphere(0.01, 0.035, 0.25, 0, P5.neon, 1, 'neon'); return; }
  G.cyl(0.0035, 0.0035, 0.2, 3, 0.035, 0.03, 0, a >= 4 ? GUNMETAL : P1.carvedD);
  G.cyl(0.0015, 0.0015, 0.045, 3, 0.035, 0.23, 0, P4.steel);
}

/** Des rangs de soldats à l'exercice, tournés vers `ry` */
function drill(F: Fr, u: number, w: number, ry: number, rows: number, cols: number, a: number, gap = 0.13) {
  const G = F.sub(u, 0, w, ry);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) soldier(G, (c - (cols - 1) / 2) * gap, (r - (rows - 1) / 2) * gap, 0, a, r * cols + c + 1);
  // l'officier face aux rangs
  G.fig(0, -((rows - 1) / 2) * gap - 0.2, a <= 2 ? P0.tapaBlack : P3.lime, PI);
}

/** Le canon, sa bouche vers +z : de bronze sur affût de bois sculpté, puis d'acier à bouclier, puis la coque à néon */
function gun(F: Fr, u: number, w: number, ry: number, a: number, s = 1) {
  const G = F.sub(u, 0, w, ry);
  if (a >= 5) {
    G.cyl(0.07 * s, 0.09 * s, 0.05 * s, 8, 0, 0, 0, P5.shellD);
    G.sphere(0.07 * s, 0, 0.07 * s, -0.01 * s, P5.shell, 0.7);
    G.add(new THREE.CylinderGeometry(0.018 * s, 0.026 * s, 0.24 * s, 7).rotateX(PI / 2 - 0.2), 0, 0.1 * s, 0.1 * s, P5.shell);
    for (const t of [0.06, 0.13]) G.add(new THREE.TorusGeometry(0.028 * s, 0.004 * s, 3, 8).rotateX(-0.2), 0, 0.1 * s + t * 0.2 * s, 0.03 * s + t * s, P5.neon, 0, 'neon');
    G.sphere(0.014 * s, 0, 0.13 * s, 0.22 * s, P5.neon2, 1, 'neon');
    return;
  }
  if (a >= 4) {
    for (const t of [-1, 1]) G.add(new THREE.BoxGeometry(0.012 * s, 0.012 * s, 0.2 * s).translate(0, 0, -0.1 * s), t * 0.03 * s, 0.03 * s, 0, P4.steel, t * 0.25);
    for (const t of [-1, 1]) G.add(new THREE.CylinderGeometry(0.034 * s, 0.034 * s, 0.022 * s, 8).rotateZ(PI / 2), t * 0.06 * s, 0.034 * s, 0.01 * s, TIRE);
    G.box(0.14 * s, 0.09 * s, 0.01 * s, 0, 0.04 * s, 0.04 * s, P4.steel);
    G.add(new THREE.CylinderGeometry(0.011 * s, 0.014 * s, 0.3 * s, 6).rotateX(PI / 2 - 0.15), 0, 0.075 * s, 0.1 * s, GUNMETAL);
    G.box(0.05 * s, 0.04 * s, 0.07 * s, 0, 0.05 * s, 0.0, dark(P4.steel, 0.8));
    return;
  }
  for (const t of [-1, 1]) {
    G.box(0.014 * s, 0.05 * s, 0.15 * s, t * 0.034 * s, 0.02 * s, 0, P1.carvedD);
    G.add(new THREE.CylinderGeometry(0.042 * s, 0.042 * s, 0.012 * s, 8).rotateZ(PI / 2), t * 0.052 * s, 0.042 * s, 0.035 * s, P0.postD);
    G.add(new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.016 * s, 5).rotateZ(PI / 2), t * 0.06 * s, 0.042 * s, 0.035 * s, P2.lashRed);
  }
  G.add(new THREE.CylinderGeometry(0.017 * s, 0.026 * s, 0.24 * s, 7).rotateX(PI / 2 - 0.1), 0, 0.085 * s, 0.05 * s, 0x7a5a2e);
  G.sphere(0.022 * s, 0, 0.082 * s, -0.07 * s, 0x7a5a2e);
  G.add(new THREE.TorusGeometry(0.02 * s, 0.004 * s, 3, 8).rotateX(-0.1), 0, 0.097 * s, 0.16 * s, 0x9a7a3e);
}

/** Les munitions au pied d'une pièce : la pyramide de boulets, les caisses d'obus peintes, les cellules qui luisent */
function shot(F: Fr, u: number, w: number, a: number) {
  if (a >= 5) { for (let k = 0; k < 3; k++) { F.cyl(0.02, 0.02, 0.06, 6, u + k * 0.05, 0, w, P5.shellD); F.sphere(0.012, u + k * 0.05, 0.068, w, P5.neon, 1, 'neon'); } return; }
  if (a >= 4) { for (let k = 0; k < 3; k++) crate(F, u + (k % 2) * 0.07, w + Math.floor(k / 2) * 0.07, 0.055, 0.2, P3.paintGreen); return; }
  for (const [x, y, z] of [[0, 0, 0], [0.04, 0, 0], [0.02, 0, 0.035], [0.02, 0.03, 0.012]] as V3[]) F.sphere(0.02, u + x, 0.02 + y, w + z, P2.lashBlack, 1);
}

/** Un mur bas du camp le long d'un chemin de points : palissade du pā, chaux de corail, béton et sacs, lamelles de nacre */
function ward(F: Fr, pts: [number, number][], a: number, h = 0.12) {
  if (a <= 2) { palisade(F, pts, h * 2.2, 0.05, 7); return; }
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    if (a === 3) { limeWall(F, [x0, z0], [x1, z1], h, i === 0 || i === pts.length - 2); continue; }
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), G = F.sub((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-dz, dx));
    if (a === 4) {
      G.box(len + 0.01, h, 0.05, 0, 0, 0, P4.concrete);
      G.add(new THREE.CylinderGeometry(0.026, 0.026, len + 0.01, 5).rotateZ(PI / 2).scale(1, 0.55, 1), 0, h, 0, P4.concreteD);
      // la rangée de sacs de sable posés dessus, un sur deux
      if (i % 2 === 0) for (let k = 0; k < Math.max(1, Math.round(len / 0.08)); k++) G.add(new THREE.CylinderGeometry(0.018, 0.02, 0.07, 5).rotateZ(PI / 2).scale(1, 0.6, 1), -len / 2 + 0.04 + k * 0.08, h + 0.014, 0, k % 2 ? 0xb8a878 : 0xa8986a);
      continue;
    }
    const n = Math.max(2, Math.round(len / 0.06));
    for (let k = 0; k < n; k++) G.box(len / n - 0.008, h * (1.05 + ((k + i) % 3) * 0.12), 0.024, -len / 2 + ((k + 0.5) * len) / n, 0, 0, k % 2 ? P5.shell : P5.weave);
    G.box(len, 0.008, 0.028, 0, h * 0.9, 0, P5.neon, 0, 'neon');
  }
}

/** Les points d'un arc de cercle (centre u, w ; de l'angle a0 à a1, 0 : vers +z) */
function arc(u: number, w: number, r: number, a0: number, a1: number, n: number): [number, number][] {
  return Array.from({ length: n + 1 }, (_, k) => { const t = a0 + ((a1 - a0) * k) / n; return [u + Math.sin(t) * r, w + Math.cos(t) * r] as [number, number]; });
}

/**
 * Un bâtiment du camp, à la matière du village, façade vers +z (wd ≥ d) : la maison à pignon du pā, la chaux de corail et
 * sa tôle peinte, le béton blanc et son toit en coque, la coque nacrée sur pilotis. Rend la hauteur du faîte
 */
function hall(F: Fr, u: number, w: number, wd: number, d: number, h: number, a: number, roof: number, o: { floors?: number; door?: boolean; ry?: number } = {}) {
  const G = F.sub(u, 0, w, o.ry ?? 0), m = Math.max(0, wd - d);
  if (a <= 2) return whare(G, 0, 0, { wd: d, d: wd, h, porch: 0.08, ry: PI / 2, roof: roof });
  if (a === 3) {
    const T = limeBlock(G, 0, 0, wd, d, h, { shutter: roof, wins: winsAt(wd), door: o.door === false ? undefined : 0, floors: o.floors });
    ironRoof(T, m + 0.04, d / 2 + 0.05, 0.16, roof);
    return 0.05 + h + 0.16;
  }
  if (a === 4) {
    const T = concreteBlock(G, 0, 0, wd, d, h, { floors: o.floors, door: o.door === false ? undefined : 0 });
    hullRoof(T, 0, 0, 0, m + 0.02, d / 2 + 0.06, 0.14, roof, dark(roof, 0.85));
    return 0.04 + h + 0.16;
  }
  stilts(G, 0, 0, m, d * 0.36, 0.1, P5.shellD, 0.012);
  nacreShell(G, 0, 0.09, 0, m, d / 2, h, roof);
  if (o.door !== false) { G.box(0.1, h * 0.5, 0.01, 0, 0.1, d / 2 + 0.004, P5.neon2, 0, true); G.box(0.12, 0.012, 0.12, 0, 0.09, d / 2 + 0.06, P5.shellD); }
  return 0.09 + h;
}

/** Les fenêtres d'une façade de chaux, une tous les 24 cm environ */
function winsAt(wd: number) { const n = Math.max(1, Math.round(wd / 0.24)); return Array.from({ length: n }, (_, k) => -wd / 2 + ((k + 0.5) * wd) / n); }

/** La lampe du camp : torche de bambou, réverbère, lampadaire d'acier, lanterne de nacre */
function lamp(F: Fr, u: number, w: number, a: number, h = 0.3) {
  if (a <= 2) torch(F, u, w, h * 0.9); else if (a === 3) gasLamp(F, u, w, h); else if (a === 4) modernLamp(F, u, w, h); else shellLamp(F, u, w, h * 0.85);
}

/** Le mât des couleurs de l'île, à la matière de l'âge (bannière de tapa au pā) */
function colors(F: Fr, u: number, w: number, a: number, h = 0.8) {
  flag(F, u, w, h, a >= 5 ? P5.shellD : a >= 4 ? P4.steel : a >= 3 ? P3.lime : P1.carved);
  if (a <= 2) for (const y of [0.2, 0.5]) F.cyl(0.013, 0.013, 0.012, 5, u, y, w, P2.lashRed);
}

/** Le panneau des soins : la croix rouge sur fond de tapa, de béton, de nacre (qui luit) */
function careSign(F: Fr, u: number, v: number, w: number, s: number, a: number, ry = 0) {
  const G = F.sub(u, v, w, ry);
  G.box(s, s, 0.008, 0, 0, 0, a >= 5 ? P5.shell : a >= 4 ? P4.concrete : P0.tapa);
  G.box(s * 0.6, s * 0.2, 0.004, 0, s * 0.4, 0.006, REDX, 0, a >= 5);
  G.box(s * 0.2, s * 0.6, 0.004, 0, s * 0.2, 0.006, REDX, 0, a >= 5);
}

/** Un blessé couché sur sa natte, son brancard, sa couverture (le long de x) */
function patient(F: Fr, u: number, w: number, ry: number, a: number, i = 0) {
  const G = F.sub(u, 0, w, ry);
  if (a >= 4) { for (const t of [-1, 1]) for (const s of [-1, 1]) G.box(0.006, 0.05, 0.006, s * 0.08, 0, t * 0.03, a >= 5 ? P5.shellD : P4.steel); G.box(0.2, 0.01, 0.075, 0, 0.05, 0, a >= 5 ? P5.weave : 0xe8e4dc); }
  else { G.box(0.2, 0.008, 0.075, 0, 0.004, 0, P1.mat); for (const t of [-1, 1]) G.rod(0.004, 0.26, 0, 0.01, t * 0.04, P0.bamboo); }
  const y = a >= 4 ? 0.06 : 0.012;
  G.box(0.13, 0.024, 0.055, 0.02, y, 0, [P0.tapa, P3.paintBlue, 0xd8786c, P5.weave][(i + a) % 4]);
  G.sphere(0.018, -0.07, y + 0.015, 0, SKIN);
}

/** Un soignant debout (tapa clair, blouse blanche, tenue de nacre) */
const medic = (F: Fr, u: number, w: number, ry: number, a: number) => F.fig(u, w, a >= 5 ? P5.shell : a >= 3 ? 0xf4f0e8 : P0.tapa, ry);

/** Le petit bric-à-brac d'un camp : paniers et calebasses, caisses et tonneaux, conteneurs, capsules nacrées */
function stores(F: Fr, u: number, w: number, a: number, seed: number) {
  if (a <= 2) { gourds(F, u, w, 3, seed); K.wickerBasket(F.p, ...F.at(u + 0.1, w + 0.02), 0.6); cocos(F, u - 0.08, w + 0.06, 5); return; }
  if (a === 3) { crate(F, u, w, 0.06, 0.2); crate(F, u + 0.07, w + 0.01, 0.05, -0.3, P3.paintGreen); barrel(F, u - 0.07, w + 0.03); sacks(F, u + 0.02, w + 0.09, 3); return; }
  if (a === 4) { container(F, u, 0, w, [P3.paintBlue, P3.paintRust, P3.paintGreen][seed % 3], 0.1); crate(F, u - 0.18, w + 0.04, 0.055, 0.3, P4.glulam); return; }
  for (let k = 0; k < 3; k++) { F.sphere(0.035, u + k * 0.07, 0.03, w + (k % 2) * 0.04, k % 2 ? P5.shell : P5.weave, 0.8); F.box(0.03, 0.004, 0.004, u + k * 0.07, 0.054, w + (k % 2) * 0.04 + 0.03, P5.neon, 0, 'neon'); }
}

// ---------- La tour (1 × 1) ----------

/** Aux Lagons, la tour de béton en coque : son fût, sa bande de vitres, la vigie ronde, le projecteur, les sacs au pied */
function tower4(F: Fr) {
  ground(F, 0.5, 4, 1601);
  F.cyl(0.13, 0.15, 0.05, 10, 0, 0.012, -0.04, P0.basalt);
  F.cyl(0.085, 0.11, 0.72, 8, 0, 0.06, -0.04, P4.concrete);
  for (const y of [0.24, 0.5]) F.cyl(0.098, 0.098, 0.014, 8, 0, y, -0.04, P4.concreteD);
  F.box(0.03, 0.14, 0.01, 0, 0.3, 0.06, P4.glass, 0, true);
  F.box(0.07, 0.16, 0.012, 0, 0.06, 0.07, P4.glulamD);
  // la vigie : plancher, vitres en bandeau, toit en coque, le projecteur sur son pied
  F.cyl(0.16, 0.16, 0.02, 10, 0, 0.78, -0.04, P4.concreteD);
  F.cyl(0.14, 0.14, 0.09, 10, 0, 0.8, -0.04, P4.glass, true);
  for (let k = 0; k < 6; k++) { const t = (k / 6) * PI * 2; F.box(0.012, 0.09, 0.012, Math.sin(t) * 0.14, 0.8, -0.04 + Math.cos(t) * 0.14, P4.steel); }
  hullRoof(F, 0, 0.89, -0.04, 0, 0.17, 0.09, P4.concrete, P4.concreteD);
  const L = F.sub(0.0, 0.99, -0.04, 0.4);
  L.cyl(0.006, 0.006, 0.05, 4, 0, 0, 0, P4.steel);
  L.add(new THREE.CylinderGeometry(0.03, 0.022, 0.05, 7).rotateX(PI / 2 - 0.3), 0, 0.06, 0, GUNMETAL);
  L.add(new THREE.CircleGeometry(0.026, 7).rotateX(-0.3), 0, 0.068, 0.026, LAMP, 0, true);
  F.fig(0.06, 0.0, P1.nightBlue, 0.4, false, 'idle', 0.8);
  // l'échelle d'acier, le mât, la ceinture de sacs de sable, la sentinelle, le cocotier
  for (const s of [-1, 1]) F.box(0.006, 0.7, 0.006, -0.1 + s * 0.02, 0.06, 0.03, P4.steel);
  for (let k = 0; k < 9; k++) F.box(0.04, 0.005, 0.005, -0.1, 0.1 + k * 0.075, 0.03, P4.steel);
  ward(F, arc(0, -0.04, 0.36, -PI * 0.75, PI * 0.25, 5), 4, 0.07);
  soldier(F, 0.22, 0.3, 0.3, 4, 1);
  colors(F, -0.3, 0.3, 4, 0.62);
  F.palm(0.36, -0.36, 0.5);
  tires(F, 0.32, 0.12, 2);
}

// ---------- L'infirmerie de campagne (2 × 2) ----------

function infirmary(F: Fr, a: number) {
  const seed = 1620 + a;
  ground(F, 1, a, seed);
  const roof = a <= 2 ? PA.reed : a === 3 ? P3.paintGreen : a === 4 ? P4.concrete : P5.shell;
  // la grande salle des soins au fond, son panneau
  const top = hall(F, -0.2, -0.5, 1.2, 0.5, a <= 2 ? 0.2 : 0.28, a, roof);
  careSign(F, -0.2, a <= 2 ? 0.2 : 0.2, -0.24, 0.1, a);
  if (a >= 4) careSign(F, -0.2, top + 0.02, -0.5, 0.16, a, 0);
  // l'abri des blessés : auvent de nattes sur perches, de tôle sur poteaux, voile tendue, coque ouverte
  const S = F.sub(0.15, 0, 0.32);
  if (a <= 2) {
    for (const [x, z] of [[-0.4, -0.18], [0.4, -0.18], [-0.4, 0.18], [0.4, 0.18]]) S.cyl(0.008, 0.01, 0.22, 4, x, 0, z, P0.post);
    S.box(0.9, 0.012, 0.44, 0, 0.22, 0, P1.mat);
    for (let k = 0; k < 6; k++) S.box(0.004, 0.014, 0.44, -0.4 + k * 0.16, 0.222, 0, P0.sennit);
  } else if (a === 3) {
    for (const [x, z] of [[-0.4, -0.18], [0.4, -0.18], [-0.4, 0.18], [0.4, 0.18]]) S.box(0.018, 0.22, 0.018, x, 0, z, P1.carved);
    ironRoof(S.sub(0, 0.22, 0), 0.5, 0.26, 0.1, P3.paintRust);
  } else if (a === 4) {
    for (const x of [-0.4, 0.4]) S.box(0.014, 0.24, 0.3, x, 0, 0, P4.glulam);
    hullRoof(S, 0, 0.24, 0, 0.5, 0.25, 0.08, P4.glulam, P4.glulamD);
  } else shadeSail(S, 0, 0, 0.9, 0.44, 0.24);
  for (let k = 0; k < 3; k++) patient(S, -0.28 + k * 0.28, 0, PI / 2, a, k);
  medic(S, -0.14, 0.1, PI, a); medic(S, 0.14, -0.1, 0.5, a);
  // l'arrivée d'un brancard porté, devant ; le soin du jour : séchoir d'herbes, marmite, citerne, capsule de soin
  F.fig(-0.62, 0.62, coat(a, 1), 0.3); F.fig(-0.36, 0.72, coat(a, 2), 0.3);
  patient(F, -0.49, 0.67, 0.3 + PI / 2, a, 3);
  if (a <= 2) { tapaFrame(F, 0.72, -0.62, 0.4); umu(F, 0.6, -0.2); gourds(F, 0.82, -0.2, 4, seed); }
  else if (a === 3) { waterTank(F, 0.72, -0.62, P3.paintGreen, 0.9); barrel(F, 0.62, -0.25); F.box(0.14, 0.06, 0.08, 0.82, 0.012, -0.24, P1.carved); }
  else if (a === 4) { car(F, 0.72, -0.35, PI / 2, 0xf4f0e8); careSign(F, 0.72, 0.16, -0.25, 0.06, 4, 0); }
  else { F.cyl(0.12, 0.12, 0.014, 12, 0.7, 0.012, -0.4, P5.shell); starRing(F, 0.7, 0.03, -0.4, 0.12, 0.005); const H = F.sub(0.7, 0.09, -0.4); H.sphere(0.07, 0, 0, 0, P5.shell, 0.45); H.add(new THREE.TorusGeometry(0.07, 0.005, 3, 10).rotateX(PI / 2), 0, -0.01, 0, P5.neon, 0, 'neon'); }
  // le mur bas, les lampes, les couleurs, les cocotiers, les fleurs
  ward(F, [[-0.95, 0.94], [-0.2, 0.94]], a, 0.09);
  ward(F, [[0.3, 0.94], [0.95, 0.94]], a, 0.09);
  for (const x of [-0.25, 0.35]) lamp(F, x, 0.84, a, 0.28);
  colors(F, -0.86, -0.06, a, 0.66);
  for (const [u, w, h] of [[-0.88, -0.88, 0.6], [0.9, 0.56, 0.52]] as V3[]) F.palm(u, w, h);
  bush(F, 0.55, 0.75, 1, a >= 5 ? 0xf4f0e8 : 0xd8484a); bush(F, -0.62, 0.3, 0.9, 0xf4f0e8);
  stores(F, -0.82, 0.32, a, seed);
}

// ---------- La forge du front (2 × 2) ----------

function forge(F: Fr, a: number) {
  const seed = 1640 + a;
  ground(F, 1, a, seed);
  // la halle ouverte : poteaux sculptés et tôle (poutres d'acier et coque lamellée, voile de nacre)
  const S = F.sub(-0.15, 0, -0.35);
  const posts: [number, number][] = [[-0.5, -0.3], [0, -0.3], [0.5, -0.3], [-0.5, 0.3], [0, 0.3], [0.5, 0.3]];
  for (const [x, z] of posts) S.box(0.026, 0.34, 0.026, x, 0, z, a >= 5 ? P5.shellD : a >= 4 ? P4.steel : P1.carved);
  if (a === 3) ironRoof(S.sub(0, 0.34, 0), 0.6, 0.38, 0.16, P3.paintRust);
  else if (a === 4) hullRoof(S, 0, 0.34, 0, 0.6, 0.38, 0.12, P4.glulam, P4.glulamD);
  else { shadeSail(S, 0, 0, 1.1, 0.7, 0.36); starRing(S, 0, 0.37, 0, 0.18, 0.004); }
  // le four : de corail et de basalte (de béton, la cuve nacrée), sa bouche qui rougeoie, sa cheminée qui fume
  const O = S.sub(-0.3, 0, -0.12);
  O.box(0.26, 0.22, 0.2, 0, 0, 0, a >= 5 ? P5.weave : a >= 4 ? P4.concreteD : P1.coralD);
  O.box(0.1, 0.07, 0.01, 0, 0.04, 0.101, P0.fire, 0, true);
  O.cyl(0.04, 0.05, 0.5, 6, 0.06, 0.22, -0.04, a >= 5 ? P5.shellD : a >= 4 ? P4.steel : P0.basalt);
  O.smoke(0.06, 0.74, -0.04, 1);
  O.flame(0, 0.06, 0.1, 0.5);
  // l'enclume, le forgeron au marteau, son aide au soufflet, la cuve de trempe
  const A = S.sub(0.0, 0, 0.05);
  A.box(0.05, 0.05, 0.04, 0, 0, 0, P0.postD); A.box(0.09, 0.03, 0.04, 0, 0.05, 0, GUNMETAL); A.box(0.03, 0.012, 0.03, 0.055, 0.065, 0, GUNMETAL);
  A.fig(0.0, 0.11, a >= 5 ? P5.weave : P0.tapaBrown, PI, false, 'cheer'); A.fig(-0.16, 0.0, coat(a, 2), PI / 2);
  barrel(S, 0.14, 0.12, a >= 4 ? P4.steel : P0.post);
  // ce qu'elle fait : fûts de canons couchés (obus, cellules), roues d'affût, le canon fini qui attend devant
  const W = S.sub(0.3, 0, 0);
  if (a === 3) {
    for (let k = 0; k < 3; k++) W.add(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 6).rotateZ(PI / 2), 0, 0.02 + k * 0.034, -0.1 + (k % 2) * 0.012, 0x7a5a2e);
    for (let k = 0; k < 2; k++) W.add(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 8).rotateX(PI / 2.4), 0.12, 0.04, 0.1 + k * 0.05, P0.postD);
  } else if (a === 4) {
    for (let k = 0; k < 6; k++) W.cyl(0.012, 0.012, 0.06, 6, -0.06 + (k % 3) * 0.03, 0, -0.1 + Math.floor(k / 3) * 0.03, 0xa88a4a);
    tires(W, 0.12, 0.1, 3);
  } else for (let k = 0; k < 4; k++) { W.cyl(0.016, 0.016, 0.07, 6, -0.04 + k * 0.04, 0, -0.08, P5.shellD); W.sphere(0.01, -0.04 + k * 0.04, 0.08, -0.08, P5.neon, 1, 'neon'); }
  gun(F, 0.55, 0.5, 0.4, a, 1);
  soldier(F, 0.75, 0.3, -0.4, a, 4);
  // le tas de charbon, le chariot, le râtelier, les lampes, le mur, les cocotiers
  if (a <= 3) { for (let k = 0; k < 5; k++) F.sphere(0.04 + (k % 2) * 0.01, -0.72 + (k % 3) * 0.04, 0.02, 0.35 + Math.floor(k / 3) * 0.05, 0x2e2a28, 0.6); }
  else stores(F, -0.7, 0.35, a, seed);
  if (a === 3) { const C = F.sub(-0.25, 0, 0.45, 0.3); C.box(0.24, 0.05, 0.12, 0, 0.05, 0, P0.post); for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 8).rotateX(PI / 2), 0, 0.05, s * 0.07, P0.postD); C.rod(0.006, 0.2, 0.2, 0.07, 0, P0.postD, 0, 0.3); }
  else if (a === 4) car(F, -0.25, 0.5, 0.3, P3.paintGreen);
  ward(F, [[-0.95, 0.94], [0.2, 0.94]], a, 0.09);
  for (const x of [-0.9, 0.9]) lamp(F, x, 0.84, a, 0.28);
  colors(F, 0.88, -0.88, a, 0.66);
  for (const [u, w, h] of [[-0.88, -0.88, 0.58], [0.9, 0.86, 0.48]] as V3[]) F.palm(u, w, h);
}

// ---------- Le fort (6 × 6) ----------

/** Une tour ronde de l'enceinte : sa pièce sur la terrasse, la sentinelle, le drapeau d'angle */
function bastion(F: Fr, u: number, w: number, a: number, aim: number, i: number) {
  const G = F.sub(u, 0, w), r = 0.36, h = a >= 5 ? 0.3 : 0.26;
  if (a === 3) {
    G.cyl(r + 0.04, r + 0.06, 0.06, 12, 0, 0, 0, P0.basalt);
    G.cyl(r, r + 0.02, h, 12, 0, 0.06, 0, P3.lime);
    G.cyl(r + 0.02, r + 0.02, 0.05, 12, 0, 0.06 + h, 0, P3.limeD);
    tapa(G, 0, 0.06 + h - 0.05, r + 0.004, 0.4, 0.03);
  } else if (a === 4) {
    G.cyl(r, r + 0.04, h + 0.05, 12, 0, 0, 0, P4.concrete);
    G.cyl(r + 0.02, r + 0.02, 0.03, 12, 0, h + 0.05, 0, P4.concreteD);
    for (let k = 0; k < 8; k++) { const t = (k / 8) * PI * 2; G.add(new THREE.CylinderGeometry(0.02, 0.022, 0.08, 5).rotateZ(PI / 2).scale(1, 0.6, 1), Math.sin(t) * (r - 0.03), h + 0.09, Math.cos(t) * (r - 0.03), k % 2 ? 0xb8a878 : 0xa8986a, t + PI / 2); }
  } else {
    G.cyl(r * 0.8, r, h, 10, 0, 0, 0, P5.weave);
    G.cyl(r + 0.01, r + 0.01, 0.012, 10, 0, h * 0.6, 0, P5.neon, 'neon');
    G.cyl(r, r, 0.03, 10, 0, h, 0, P5.shell);
  }
  const top = (a === 3 ? 0.06 + h + 0.05 : a === 4 ? h + 0.08 : h + 0.03);
  gun(G.sub(0, top, 0), 0, 0, aim, a, 1.3);
  soldier(G, 0.18, -0.12, aim + PI, a, i, 'idle', top);
  if (i % 2 === 0) colors(G.sub(0, top, 0), -0.2, -0.12, a, 0.5);
}

function fort(F: Fr, a: number) {
  const seed = 1660 + a;
  ground(F, 3, a, seed);
  // l'enceinte : un stade arrondi de murs bas, ses quatre tours rondes, la porte au sud (+z)
  const M = 2.2, R = 1.95, ring = stadium(M, R, 6).map(([x, z]) => [x, z] as [number, number]);
  ring.push(ring[0]);
  // (la porte coupe le côté droit du sud : on laisse un vide de 0,6 au milieu)
  const rest: [number, number][][] = [[]];
  for (let k = 0; k + 1 < ring.length; k++) {
    const [x0, z0] = ring[k], [x1, z1] = ring[k + 1];
    if (z0 > R - 0.01 && z1 > R - 0.01) { // le côté sud, de +M/2 à −M/2 : on y ouvre la porte
      rest[rest.length - 1].push([x0, z0], [0.3, R]); rest.push([[-0.3, R], [x1, z1]]); continue;
    }
    const cur = rest[rest.length - 1];
    if (!cur.length) cur.push([x0, z0]);
    cur.push([x1, z1]);
  }
  for (const seg of rest) if (seg.length > 1) ward(F, seg, a, a <= 3 ? 0.2 : 0.18);
  // la porte : piliers de chaux et fronton de tôle, portique de béton, arche de nacre
  const P = F.sub(0, 0, R);
  if (a === 3) {
    for (const s of [-1, 1]) { P.box(0.14, 0.46, 0.14, s * 0.37, 0, 0, P3.lime); P.box(0.16, 0.02, 0.16, s * 0.37, 0.46, 0, P3.limeD); }
    P.box(0.88, 0.1, 0.12, 0, 0.4, 0, P3.lime); tapa(P, 0, 0.42, 0.064, 0.8, 0.04);
    ironRoof(P.sub(0, 0.5, 0), 0.6, 0.1, 0.1, P3.paintRust);
  } else if (a === 4) {
    for (const s of [-1, 1]) P.box(0.14, 0.42, 0.18, s * 0.37, 0, 0, P4.concrete);
    P.box(0.9, 0.08, 0.22, 0, 0.42, 0, P4.concreteD); glassBand(P, 0, 0.3, 0.1, 0.6, 0.06, 0, false);
    P.box(0.012, 0.3, 0.012, -0.2, 0, 0.04, P4.steel); P.box(0.3, 0.012, 0.012, -0.05, 0.12, 0.04, 0xe0b04a, 0.3);
  } else {
    for (const s of [-1, 1]) P.cyl(0.05, 0.07, 0.5, 6, s * 0.37, 0, 0, P5.shellD);
    P.add(new THREE.TorusGeometry(0.37, 0.03, 4, 12, PI), 0, 0.5, 0, P5.shell);
    P.add(new THREE.TorusGeometry(0.37, 0.008, 3, 12, PI), 0, 0.5, 0.03, P5.neon, 0, 'neon');
  }
  for (const s of [-1, 1]) soldier(P, s * 0.5, 0.18, 0, a, s + 2);
  // les quatre tours, leurs pièces tournées vers le dehors
  ([[1, -1], [-1, -1], [1, 1], [-1, 1]] as [number, number][]).forEach(([sx, sz], i) => bastion(F, sx * (M / 2 + R * 0.72), sz * R * 0.72, a, Math.atan2(sx, sz), i));
  // dans la cour : la grande maison du commandement au fond, deux longues casernes de côté, la poudrière
  const roof = a === 3 ? P3.paintGreen : a === 4 ? P4.concrete : P5.shell;
  hall(F, 0, -1.2, 1.4, 0.5, 0.36, a, roof, { floors: a <= 3 ? 2 : 1 });
  if (a === 3) veranda(F, 0, -0.95, 1.4, 0.14, 0.2, P3.paintRust, 7);
  hall(F, -1.55, -0.1, 1.0, 0.36, 0.24, a, a === 3 ? P3.paintRust : roof, { ry: PI / 2 });
  hall(F, 1.55, -0.1, 1.0, 0.36, 0.24, a, a === 3 ? P3.paintRust : roof, { ry: -PI / 2 });
  const Q = F.sub(1.3, 0, 1.05);
  if (a === 3) { Q.box(0.3, 0.16, 0.24, 0, 0, 0, P0.basalt); ironRoof(Q.sub(0, 0.16, 0), 0.08, 0.15, 0.08, P3.paintRust); Q.box(0.08, 0.12, 0.01, 0, 0, 0.121, P1.carvedD); }
  else if (a === 4) { Q.sphere(0.2, 0, 0, 0, P2.earth, 0.5); Q.box(0.1, 0.1, 0.04, 0, 0, 0.17, P4.concreteD); }
  else { Q.sphere(0.18, 0, 0, 0, P5.shellD, 0.55); Q.box(0.08, 0.06, 0.01, 0, 0.01, 0.17, P5.neon2, 0, true); }
  // la place d'armes : le grand mât, les rangs à l'exercice, le tambour, les canons de parade
  F.cyl(0.1, 0.12, 0.05, 8, 0, 0.012, 0.05, a >= 5 ? P5.shell : a >= 4 ? P4.concreteD : P3.limeD);
  colors(F, 0, 0.05, a, 1.3);
  drill(F, -0.5, 0.7, PI, 3, 4, a);
  drill(F, 0.6, 0.7, PI, 3, 3, a);
  if (a === 3) F.cyl(0.03, 0.03, 0.05, 7, 0.25, 0.1, 0.2, P0.tapa); else if (a >= 5) starRing(F, 0, 0.03, 0.05, 0.4, 0.006);
  for (const s of [-1, 1]) gun(F, s * 0.7, -0.6, 0, a, 1.1);
  // la vie du fort : citerne, linge, caisses, chevaux ou jeeps, lampes, cocotiers
  if (a === 3) waterTank(F, -1.25, -1.05, P3.paintGreen, 1.1); else if (a === 4) waterTank(F, -1.25, -1.05, P4.concreteD, 1.1); else coralGarden(F, -1.25, -1.05, 0.14, seed, 6);
  clothesLine(F, 1.0, -0.7, 0, 0.36, [P1.nightBlue, P3.lime, P1.nightBlue, P3.lime]);
  stores(F, -1.2, 1.1, a, seed);
  stores(F, 1.25, 0.55, a, seed + 1);
  if (a === 4) { car(F, -0.9, 1.4, 0.2, P3.paintGreen); car(F, -0.6, 1.45, 0.1, P1.nightBlue); }
  for (const [u, w] of [[-0.9, 0.05], [0.9, 0.05], [-0.5, 1.6], [0.5, 1.6], [0, -0.8]] as [number, number][]) lamp(F, u, w, a, 0.32);
  for (const [u, w, h] of [[-0.45, -1.55, 0.72], [0.55, -1.6, 0.66], [-2.7, 2.6, 0.7], [2.7, 2.5, 0.62], [-2.6, -2.7, 0.66], [2.75, -2.6, 0.7], [-1.0, 2.6, 0.55], [1.2, 2.65, 0.6]] as V3[]) F.palm(u, w, h);
  // dehors : le chemin de la porte, les buissons, une pirogue ou un canot tiré
  F.box(0.5, 0.004, 0.8, 0, 0.014, 2.5, a >= 5 ? P5.shell : a >= 4 ? 0xd8d2c4 : dark(CAMP, 0.9));
  for (const [u, w] of [[-1.8, 2.5], [2.0, 2.2], [-2.6, 0.2], [2.6, -0.4]] as [number, number][]) bush(F, u, w, 1.2, a >= 5 ? 0xf4f0e8 : 0xd8484a);
  if (a <= 3) warCanoe(F, -2.2, -2.6, 0.2, 0.9);
}

// ---------- La batterie côtière (2 × 2) ----------

function battery(F: Fr, a: number) {
  const seed = 1680 + a;
  ground(F, 1, a, seed);
  // le parapet en arc tourné vers la mer (+z), ses deux pièces, leurs servants
  ward(F, arc(0, -0.1, 0.82, -PI * 0.42, PI * 0.42, 6), a, 0.14);
  if (a === 4) for (const s of [-1, 1]) F.sphere(0.24, s * 0.45, 0.0, 0.48, P2.earth, 0.35);
  for (const s of [-1, 1]) {
    const x = s * 0.36;
    if (a === 3) F.cyl(0.24, 0.26, 0.03, 10, x, 0.012, 0.28, P1.coralD);
    else if (a === 4) F.cyl(0.24, 0.24, 0.02, 10, x, 0.012, 0.28, P4.concreteD);
    else { F.cyl(0.24, 0.24, 0.02, 10, x, 0.012, 0.28, P5.shell); starRing(F, x, 0.034, 0.28, 0.22, 0.004); }
    gun(F, x, 0.28, s * 0.15, a, 1.25);
    soldier(F, x - 0.12, 0.08, PI * 0.1, a, 1 + s);
    soldier(F, x + 0.14, 0.1, -0.3, a, 3 + s, 'cheer');
    shot(F, x + s * 0.18, 0.1, a);
  }
  // la poudrière enterrée au fond, son tertre d'herbe, sa porte basse ; l'officier à la longue-vue
  const Q = F.sub(0, 0, -0.62);
  Q.sphere(0.36, 0, -0.04, 0, 0x6f8f4a, 0.45);
  Q.box(0.22, 0.14, 0.08, 0, 0, 0.29, a >= 5 ? P5.shellD : a >= 4 ? P4.concrete : P0.basalt);
  Q.box(0.1, 0.1, 0.01, 0, 0, 0.335, a >= 5 ? P5.neon2 : P1.carvedD, 0, a >= 5);
  F.fig(0.0, -0.1, a <= 2 ? P0.tapaBlack : P3.lime, 0);
  F.add(new THREE.CylinderGeometry(0.006, 0.009, 0.08, 5).rotateX(PI / 2 - 0.2), 0.02, 0.22, -0.04, a >= 5 ? P5.shellD : P2.lashBlack);
  // le télémètre, le guetteur sur son mât, les lampes, les couleurs, les cocotiers penchés
  if (a >= 4) { F.cyl(0.006, 0.008, 0.2, 4, -0.7, 0.012, -0.3, P4.steel); F.box(0.14, 0.03, 0.03, -0.7, 0.21, -0.3, a >= 5 ? P5.shell : GUNMETAL); if (a >= 5) F.sphere(0.012, -0.63, 0.225, -0.3, P5.neon, 1, 'neon'); }
  else { F.cyl(0.008, 0.01, 0.3, 4, -0.7, 0.012, -0.3, P1.carved); conch(F, -0.7, 0.3, -0.3, 0.4); }
  stores(F, 0.62, -0.62, a, seed);
  for (const x of [-0.88, 0.88]) lamp(F, x, -0.1, a, 0.28);
  colors(F, 0.82, -0.3, a, 0.66);
  for (const [u, w, h] of [[-0.88, -0.88, 0.56], [0.86, 0.88, 0.48], [-0.9, 0.86, 0.5]] as V3[]) F.palm(u, w, h);
}

// ---------- La caserne de la garnison (2 × 2) ----------

function garrison(F: Fr, a: number) {
  const seed = 1700 + a;
  ground(F, 1, a, seed);
  const roof = a === 4 ? P4.concrete : P5.weave;
  hall(F, 0.0, -0.58, 1.5, 0.46, 0.4, a, roof, { floors: 2 });
  if (a === 4) { for (let k = 0; k < 7; k++) F.box(0.012, 0.4, 0.04, -0.66 + k * 0.22, 0.06, -0.33, P4.glulam); }
  else { for (const s of [-1, 1]) F.add(new THREE.TorusGeometry(0.09, 0.006, 3, 10), s * 0.5, 0.36, -0.34, P5.neon, 0, 'neon'); }
  // la cour d'exercice : les rangs, l'officier, le clairon ; le parcours (le mur à franchir, les pneus, les haies de néon)
  drill(F, -0.3, 0.35, PI, 3, 4, a, 0.12);
  if (a === 4) {
    F.box(0.04, 0.2, 0.3, 0.6, 0.012, 0.15, P4.glulam); F.box(0.05, 0.01, 0.31, 0.6, 0.21, 0.15, P4.glulamD);
    for (let k = 0; k < 3; k++) tires(F, 0.45 + k * 0.08, 0.5 - k * 0.07, 1);
    F.fig(0.66, 0.3, P1.nightBlue, -PI / 2, false, 'run');
    car(F, 0.7, -0.15, PI / 2, P3.paintGreen);
  } else {
    for (let k = 0; k < 3; k++) { const z = 0.05 + k * 0.18; for (const s of [-1, 1]) F.box(0.012, 0.08, 0.012, 0.6 + s * 0.08, 0.012, z, P5.shellD); F.box(0.17, 0.008, 0.008, 0.6, 0.09, z, P5.neon, 0, 'neon'); }
    F.fig(0.6, 0.12, P1.nightBlue, PI / 2, false, 'run');
    const H = F.sub(0.72, 0.03, -0.18, 0.3); H.sphere(0.09, 0, 0.02, 0, P1.nightBlue, 0.4); H.add(new THREE.TorusGeometry(0.1, 0.005, 3, 12).rotateX(PI / 2), 0, 0.0, 0, P5.neon, 0, 'neon');
  }
  // le banc sous l'arbre, le linge, les lampes, le mur, les couleurs, les cocotiers
  seat(F, -0.78, -0.1, PI / 2, a >= 5 ? P5.shell : P4.glulam, 0.2); F.fig(-0.76, -0.06, P1.nightBlue, PI / 2, true);
  clothesLine(F, 0.55, -0.92, 0, 0.36, [P1.nightBlue, P3.lime, P1.nightBlue, 0xe0b04a]);
  ward(F, [[-0.95, 0.94], [-0.15, 0.94]], a, 0.09); ward(F, [[0.25, 0.94], [0.95, 0.94]], a, 0.09);
  for (const x of [-0.2, 0.3]) lamp(F, x, 0.86, a, 0.3);
  colors(F, -0.62, 0.05, a, 0.8);
  for (const [u, w, h] of [[-0.9, -0.9, 0.62], [0.9, -0.55, 0.55], [-0.9, 0.6, 0.5]] as V3[]) F.palm(u, w, h);
}

// ---------- L'hôpital militaire (2 × 2) ----------

function hospital(F: Fr, a: number) {
  const seed = 1720 + a;
  ground(F, 1, a, seed);
  const top = hall(F, -0.15, -0.55, 1.3, 0.5, 0.42, a, a === 4 ? P4.concrete : P5.shell, { floors: 2 });
  careSign(F, -0.15, top + 0.01, -0.55, 0.2, a);
  careSign(F, -0.15, 0.36, -0.29, 0.1, a);
  if (a === 4) { veranda(F, -0.15, -0.3, 1.3, 0.12, 0.18, P4.glulam, 6, 0.04); solarAt4(F, 0.25, top - 0.06, -0.55); }
  // la tente (l'aile de soins) et ses lits, les soignants ; l'ambulance (la capsule qui flotte)
  const S = F.sub(-0.35, 0, 0.3);
  if (a === 4) { for (const x of [-0.35, 0.35]) S.box(0.014, 0.22, 0.36, x, 0, 0, P4.glulam); hullRoof(S, 0, 0.22, 0, 0.4, 0.22, 0.08, 0xe8e4dc, P4.concreteD); }
  else shadeSail(S, 0, 0, 0.78, 0.4, 0.24);
  for (let k = 0; k < 3; k++) patient(S, -0.24 + k * 0.24, 0, PI / 2, a, k);
  medic(S, 0.0, 0.16, PI, a); medic(S, 0.32, -0.05, -0.6, a);
  if (a === 4) { car(F, 0.6, 0.45, PI / 2, 0xf4f0e8); careSign(F, 0.6, 0.15, 0.62, 0.05, 4, 0); }
  else { const H = F.sub(0.6, 0.1, 0.45); H.add(new THREE.CapsuleGeometry(0.05, 0.14, 2, 6).rotateZ(PI / 2).scale(1, 0.6, 1), 0, 0, 0, P5.shell); careSign(H, 0, 0.02, 0.032, 0.04, 5); H.add(new THREE.TorusGeometry(0.11, 0.005, 3, 12).rotateX(PI / 2).scale(1.1, 1, 0.6), 0, -0.04, 0, P5.neon, 0, 'neon'); }
  // l'aire où se pose l'hélicoptère sanitaire, le jardin des convalescents, les bancs, les lampes, le mur, les cocotiers
  F.cyl(0.2, 0.2, 0.01, 12, 0.6, 0.012, -0.05, a >= 5 ? P5.shell : P4.concreteD);
  
  F.add(new THREE.PlaneGeometry(0.2, 0.06).rotateX(-PI / 2), 0.6, 0.024, -0.05, REDX); F.add(new THREE.PlaneGeometry(0.06, 0.2).rotateX(-PI / 2), 0.6, 0.025, -0.05, REDX);
  seat(F, -0.8, 0.75, 0, a >= 5 ? P5.shell : P4.glulam); F.fig(-0.84, 0.74, 0xe8e4dc, 0, true); F.fig(-0.74, 0.74, P1.nightBlue, 0, true);
  bush(F, -0.55, 0.8, 1, 0xd8484a); bush(F, 0.2, 0.8, 1, 0xf4f0e8);
  ward(F, [[-0.95, 0.94], [0.0, 0.94]], a, 0.08); ward(F, [[0.35, 0.94], [0.95, 0.94]], a, 0.08);
  for (const x of [0.05, 0.3]) lamp(F, x, 0.86, a, 0.28);
  colors(F, 0.88, -0.88, a, 0.7);
  for (const [u, w, h] of [[-0.9, -0.9, 0.62], [0.9, 0.85, 0.5], [-0.92, 0.2, 0.52]] as V3[]) F.palm(u, w, h);
}
function solarAt4(F: Fr, u: number, v: number, w: number) { const [x, z] = F.at(u, w); K.solar(F.p, x, F.y + v, z, 3, 0.14, 0.1); }

// ---------- Le foyer du soldat (2 × 2) ----------

function club(F: Fr, a: number) {
  const seed = 1740 + a;
  ground(F, 1, a, seed);
  // le fale du kava : grande coque ouverte sur poteaux (voile de nacre), les soldats assis en rond autour du bol
  const S = F.sub(-0.25, 0, -0.3);
  if (a === 4) {
    for (let k = 0; k < 8; k++) { const t = (k / 8) * PI * 2; S.box(0.022, 0.26, 0.022, Math.sin(t) * 0.5, 0, Math.cos(t) * 0.36, P4.glulam); }
    S.cyl(0.56, 0.56, 0.02, 12, 0, 0.012, 0, P4.glulamD);
    hullRoof(S, 0, 0.26, 0, 0.3, 0.42, 0.18, P4.glulam, P4.glulamD);
  } else { S.cyl(0.56, 0.56, 0.02, 12, 0, 0.012, 0, P5.shell); shadeSail(S, 0, 0, 1.0, 0.76, 0.3); starRing(S, 0, 0.04, 0, 0.5, 0.005); }
  kavaBowl(S, 0, 0, 0, a);
  for (let k = 0; k < 6; k++) { const t = (k / 6) * PI * 2 + 0.3; S.fig(Math.sin(t) * 0.22, Math.cos(t) * 0.18, k % 3 ? P1.nightBlue : cloth(a, k), t + PI, true, 'idle', 0.03); }
  // le musicien et son ukulélé, au bord du fale
  S.fig(0.44, 0.22, P1.nightBlue, -2.2, true, 'idle', 0.03); S.box(0.06, 0.02, 0.03, 0.4, 0.13, 0.24, P1.carved, 0.6);
  // le comptoir, ses tabourets, les guirlandes de lampes
  const B = F.sub(0.6, 0, -0.55);
  B.box(0.4, 0.1, 0.1, 0, 0, 0, a >= 5 ? P5.weave : P4.glulam); B.box(0.42, 0.012, 0.12, 0, 0.1, 0, a >= 5 ? P5.shell : P4.glulamD);
  for (let k = 0; k < 3; k++) { B.cyl(0.004, 0.006, 0.06, 4, -0.12 + k * 0.12, 0, 0.1, P4.steel); B.cyl(0.018, 0.018, 0.008, 6, -0.12 + k * 0.12, 0.06, 0.1, a >= 5 ? P5.neon : 0xd8786c, a >= 5 ? 'neon' : false); }
  B.fig(0.0, -0.1, cloth(a, 2), 0); B.fig(0.12, 0.17, P1.nightBlue, PI, true, 'idle', 0.0);
  for (let k = 0; k < 9; k++) F.sphere(0.012, -0.5 + k * 0.17, 0.34 + Math.sin(k * 0.9) * 0.02, 0.32, a >= 5 ? (k % 2 ? P5.neon : P5.neon2) : [LAMP, 0xd8786c, 0xe0b04a][k % 3], 1, a >= 5 ? 'neon' : true);
  for (const x of [-0.6, 0.8]) F.cyl(0.006, 0.008, 0.34, 4, x, 0.012, 0.32, a >= 5 ? P5.shellD : P4.steel);
  // le sable du volley, son filet, le ballon, les joueurs ; le hamac ; les vélos
  F.box(0.9, 0.006, 0.42, 0.1, 0.014, 0.62, P0.sand);
  for (const s of [-1, 1]) F.cyl(0.006, 0.006, 0.24, 4, 0.1, 0.012, 0.62 + s * 0.2, a >= 5 ? P5.shellD : P4.steel);
  F.box(0.004, 0.08, 0.4, 0.1, 0.15, 0.62, 0xf4f0e8);
  F.sphere(0.018, 0.0, 0.32, 0.55, a >= 5 ? P5.neon2 : 0xe0b04a, 1, a >= 5 ? 'neon' : false);
  F.fig(-0.15, 0.6, P1.nightBlue, PI / 2, false, 'cheer'); F.fig(0.35, 0.7, P3.lime, -PI / 2, false, 'run');
  if (a === 4) { bike(F, -0.85, 0.3, P3.paintBlue, 0.2); bike(F, -0.82, 0.42, 0xd8786c, 0.1); } else stores(F, -0.85, 0.35, a, seed);
  dog(F, 0.6, 0.2, 2.2);
  ward(F, [[-0.95, 0.94], [0.95, 0.94]], a, 0.07);
  colors(F, -0.88, -0.88, a, 0.66);
  for (const [u, w, h] of [[0.9, -0.15, 0.6], [-0.9, 0.0, 0.55], [0.92, 0.9, 0.5]] as V3[]) F.palm(u, w, h);
}

// ---------- La maison de la garnison (1 × 1, douze variantes) ----------

const HOUSE_ROOFS = [P3.paintBlue, 0xd8786c, P3.paintGreen, 0xe0b04a, P4.concrete, P4.glulam];
function house(F: Fr, a: number, v: number) {
  const seed = 1760 + v, flip = v % 2 ? -1 : 1, roof = a >= 5 ? [P5.shell, P5.weave, 0xe8dcf0][v % 3] : HOUSE_ROOFS[v % HOUSE_ROOFS.length];
  ground(F, 0.5, a, seed);
  if (a === 4) {
    const T = concreteBlock(F, 0.02 * flip, -0.12, 0.5, 0.34, 0.24, { door: 0.1 * flip, frieze: v % 3 !== 1 });
    hullRoof(T, 0, 0, 0, 0.16, 0.22, 0.12, roof, dark(roof, 0.82));
    F.box(0.5, 0.012, 0.12, 0.02 * flip, 0.04, 0.12, P4.glulam);
    for (const s of [-1, 1]) F.box(0.012, 0.18, 0.012, 0.02 * flip + s * 0.23, 0.05, 0.17, P4.glulamD);
    F.box(0.52, 0.01, 0.14, 0.02 * flip, 0.23, 0.13, dark(roof, 0.9));
  } else {
    stilts(F, 0.0, -0.1, 0.16, 0.13, 0.1, P5.shellD, 0.01);
    nacreShell(F, 0.0, 0.09, -0.1, 0.16, 0.19, 0.22, roof);
    F.box(0.08, 0.12, 0.01, 0.0, 0.1, 0.09, P5.neon2, 0, true);
    F.box(0.14, 0.01, 0.12, 0.0, 0.09, 0.16, P5.shellD);
  }
  // la vie du soldat chez lui : le linge à sécher, le vélo, le banc, la pirogue ou la planche, les fleurs, l'enfant
  const k = v % 4;
  if (k === 0) clothesLine(F, -0.2 * flip, 0.32, 0, 0.26, [P1.nightBlue, P3.lime, 0xd8786c]);
  else if (k === 1) { bike(F, 0.3 * flip, 0.3, [P3.paintBlue, 0xd8786c][v % 2], 0.3); seat(F, -0.24 * flip, 0.3, 0, a >= 5 ? P5.shell : P4.glulam, 0.16); }
  else if (k === 2) { F.fig(-0.25 * flip, 0.3, P1.nightBlue, 0.5); F.fig(-0.15 * flip, 0.34, cloth(a, v), -2.4); }
  else rolledMats(F, 0.28 * flip, 0.3, 0.3, 2);
  bush(F, 0.36 * flip, -0.36, 0.9, v % 3 ? 0xd8484a : 0xf4f0e8);
  if (v % 3 !== 2) F.palm(-0.36 * flip, -0.34, 0.5 + (v % 4) * 0.04);
  lamp(F, 0.38 * flip, 0.38, a, 0.24);
}

// ---------- L'héliport (2 × 2) ----------

/** L'hélicoptère posé, nez vers +x : la cabine bleu de nuit et sa frise, la bulle, la queue, les patins, le rotor qui tourne */
function heli(F: Fr, u: number, w: number, ry: number, a: number) {
  const G = F.sub(u, 0.012, w, ry);
  if (a >= 5) {
    // la coque nacrée sans pales : un anneau de lumière qui tourne au-dessus
    G.add(new THREE.CapsuleGeometry(0.07, 0.18, 2, 8).rotateZ(PI / 2).scale(1, 0.6, 0.9), 0, 0.08, 0, P5.shell);
    G.add(new THREE.SphereGeometry(0.06, 7, 3, 0, PI * 2, 0, PI / 2).scale(1.3, 0.7, 1), 0.06, 0.1, 0, P5.pearlGlass, 0, true);
    G.box(0.2, 0.006, 0.006, -0.22, 0.08, 0, P5.shellD);
    G.box(0.04, 0.05, 0.006, -0.32, 0.08, 0, P5.shell);
    for (const s of [-1, 1]) G.box(0.22, 0.008, 0.01, 0, 0.012, s * 0.06, P5.shellD);
    const [x, z] = F.at(u, w), R = K.turn?.([x, F.y + 0.2, z], [0, 1, 0], 0.4);
    const T = R ?? G.p;
    T.add(new THREE.TorusGeometry(0.2, 0.006, 3, 14).rotateX(PI / 2), R ? 0 : x, R ? 0 : F.y + 0.2, R ? 0 : z, P5.neon, 0, 'neon');
    for (let k = 0; k < 3; k++) T.box(0.2, 0.004, 0.012, R ? 0 : x, R ? 0 : F.y + 0.2, R ? 0 : z, P5.shell, (k / 3) * PI);
    return;
  }
  G.add(new THREE.CapsuleGeometry(0.06, 0.12, 2, 7).rotateZ(PI / 2).scale(1, 0.85, 0.8), 0, 0.09, 0, P1.nightBlue);
  G.box(0.2, 0.012, 0.1, -0.01, 0.07, 0, P0.tapa);
  G.add(new THREE.SphereGeometry(0.055, 7, 4, 0, PI * 2, 0, PI / 2).scale(1.2, 0.9, 0.9).rotateZ(-PI / 2), 0.08, 0.09, 0, P4.glass, 0, true);
  G.add(new THREE.CylinderGeometry(0.012, 0.022, 0.24, 5).rotateZ(PI / 2), -0.2, 0.11, 0, P1.nightBlue);
  G.box(0.03, 0.06, 0.006, -0.32, 0.12, 0, P1.nightBlue);
  G.add(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 6).rotateX(PI / 2), -0.32, 0.15, 0.01, P4.steel);
  for (const s of [-1, 1]) { G.box(0.24, 0.008, 0.01, 0, 0.0, s * 0.06, P4.steel); for (const x of [-0.06, 0.06]) G.box(0.008, 0.04, 0.008, x, 0.0, s * 0.055, P4.steel); }
  G.cyl(0.008, 0.01, 0.05, 4, 0, 0.15, 0, GUNMETAL);
  const [x, z] = F.at(u, w), R = K.turn?.([x, F.y + 0.21, z], [0, 1, 0], 0.15);
  for (let k = 0; k < 4; k++) (R ?? G.p).box(0.44, 0.004, 0.02, R ? 0 : x, R ? 0 : F.y + 0.21, R ? 0 : z, GUNMETAL, (k / 4) * PI);
}

/** La manche à air : une flamme de tapa (de toile rayée, de nacre) au bout d'une perche, qui flotte */
function windsock(F: Fr, u: number, w: number, h: number, a: number) {
  F.cyl(0.006, 0.009, h, 4, u, 0, w, a >= 5 ? P5.shellD : P4.steel);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.01, z], [0, 1, 0], 0.6, 0.9);
  for (let k = 0; k < 4; k++) sw.box(0.05, 0.03 - k * 0.005, 0.03 - k * 0.005, 0.025 + k * 0.05, -0.01, 0, a >= 5 ? (k % 2 ? P5.neon : P5.shell) : k % 2 ? 0xf4f0e8 : 0xd8786c, 0, a >= 5 && k % 2 ? 'neon' : false);
}

function heliport(F: Fr, a: number) {
  const seed = 1780 + a;
  ground(F, 1, a, seed);
  // l'aire : la dalle ronde, son cercle de tapa (de lumière), le grand H
  const pad = a >= 5 ? P5.shell : P4.concreteD;
  F.cyl(0.58, 0.6, 0.02, 16, 0.18, 0.012, 0.12, pad);
  if (a >= 5) starRing(F, 0.18, 0.036, 0.12, 0.54, 0.008);
  else for (let k = 0; k < 16; k++) { const t = (k / 16) * PI * 2; F.box(0.06, 0.004, 0.02, 0.18 + Math.sin(t) * 0.52, 0.032, 0.12 + Math.cos(t) * 0.52, k % 2 ? P0.tapaBrown : 0xe0b04a, t); }
  const hc = a >= 5 ? P5.neon2 : 0xf4f0e8;
  for (const s of [-1, 1]) F.box(0.05, 0.004, 0.3, 0.18 + s * 0.1, 0.032, 0.12, hc, 0, a >= 5);
  F.box(0.2, 0.004, 0.05, 0.18, 0.032, 0.12, hc, 0, a >= 5);
  heli(F.sub(0, 0.02, 0), 0.18, 0.12, 0.3, a);
  // la tour de contrôle (la petite coque) au fond, le mécanicien, le pilote, les fûts, la manche à air, la lampe de piste
  const top = hall(F, -0.62, -0.6, 0.5, 0.36, 0.26, a, a >= 5 ? P5.weave : P4.concrete);
  if (a === 4) { F.box(0.2, 0.12, 0.2, -0.62, top - 0.02, -0.6, P4.glass, 0, true); hullRoof(F, -0.62, top + 0.1, -0.6, 0.0, 0.14, 0.06, P4.concrete, P4.concreteD); }
  else { nacreShell(F, -0.62, top + 0.02, -0.6, 0.0, 0.12, 0.1, P5.shell); }
  F.fig(0.45, 0.3, P1.nightBlue, -1.2); F.fig(-0.1, 0.4, a >= 5 ? P5.weave : 0xe0b04a, 0.8);
  if (a === 4) { for (let k = 0; k < 4; k++) barrel(F, 0.7 + (k % 2) * 0.06, -0.72 + Math.floor(k / 2) * 0.06, P3.paintRust); tires(F, 0.86, -0.4, 2); }
  else stores(F, 0.62, -0.7, a, seed);
  windsock(F, 0.88, 0.88, 0.46, a);
  for (const [u, w] of [[-0.42, 0.62], [0.78, 0.62], [0.78, -0.42], [-0.42, -0.4]] as [number, number][]) F.sphere(0.016, u, 0.02, w, a >= 5 ? P5.neon : 0xe0b04a, 1, a >= 5 ? 'neon' : true);
  ward(F, [[-0.95, 0.94], [0.95, 0.94]], a, 0.06);
  colors(F, -0.88, 0.2, a, 0.66);
  for (const [u, w, h] of [[-0.9, -0.1, 0.55], [-0.9, 0.86, 0.5], [0.9, -0.92, 0.55]] as V3[]) F.palm(u, w, h);
}

// ---------- La station radar (2 × 2) ----------

function radar(F: Fr, a: number) {
  const seed = 1800 + a;
  ground(F, 1, a, seed);
  // la salle des écrans, ses opérateurs à la fenêtre
  hall(F, -0.45, 0.3, 0.7, 0.4, 0.28, a, a >= 5 ? P5.weave : P4.concrete);
  F.fig(-0.6, 0.62, P1.nightBlue, 0.2); F.fig(-0.3, 0.64, P3.lime, -0.3);
  // le pylône : quatre jambes de treillis (un fût de lamelles nacrées), la plate-forme, l'antenne qui tourne
  const cx = 0.35, cz = -0.3, H = 0.9;
  if (a === 4) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pole(F, [cx + sx * 0.16, 0.012, cz + sz * 0.16], [cx + sx * 0.06, H, cz + sz * 0.06], 0.008, P4.steel);
    for (const y of [0.3, 0.6]) { const r = 0.16 - (y / H) * 0.1; for (const [sx, sz, ry] of [[0, -1, 0], [0, 1, 0], [-1, 0, PI / 2], [1, 0, PI / 2]]) F.box(r * 2, 0.006, 0.006, cx + sx * r, y, cz + sz * r, P4.steel, ry); }
  } else {
    F.cyl(0.05, 0.1, H, 8, cx, 0.012, cz, P5.weave);
    for (let k = 0; k < 6; k++) { const t = (k / 6) * PI * 2; pole(F, [cx + Math.sin(t) * 0.11, 0.012, cz + Math.cos(t) * 0.11], [cx + Math.sin(t) * 0.055, H, cz + Math.cos(t) * 0.055], 0.006, k % 2 ? P5.shell : P5.shellD); }
    for (const y of [0.3, 0.6]) F.cyl(0.1 - y * 0.06, 0.1 - y * 0.06, 0.01, 8, cx, y, cz, P5.neon, 'neon');
  }
  F.cyl(0.13, 0.13, 0.02, 8, cx, H, cz, a >= 5 ? P5.shell : P4.concreteD);
  const [x, z] = F.at(cx, cz), Rt = K.turn?.([x, F.y + H + 0.02, z], [0, 1, 0], 0.25), T = Rt ?? F.p, o: V3 = Rt ? [0, 0, 0] : [x, F.y + H + 0.02, z];
  T.add(new THREE.CylinderGeometry(0.02, 0.03, 0.08, 6).translate(0, 0.04, 0), o[0], o[1], o[2], a >= 5 ? P5.shellD : GUNMETAL);
  if (a === 4) {
    // l'antenne en barre ajourée et son contrepoids
    T.add(new THREE.BoxGeometry(0.42, 0.1, 0.012).translate(0, 0.14, 0.03), o[0], o[1], o[2], P4.steel);
    for (let k = 0; k < 6; k++) T.add(new THREE.BoxGeometry(0.006, 0.1, 0.03).translate(-0.18 + k * 0.072, 0.14, 0.03), o[0], o[1], o[2], 0xf4f0e8);
    T.add(new THREE.BoxGeometry(0.06, 0.04, 0.04).translate(0, 0.1, -0.05), o[0], o[1], o[2], GUNMETAL);
  } else {
    T.add(new THREE.SphereGeometry(0.16, 8, 3, 0, PI * 2, 0, PI / 3).rotateX(-PI / 2).translate(0, 0.14, 0.12), o[0], o[1], o[2], P5.shell);
    T.add(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 4).rotateX(PI / 2).translate(0, 0.14, 0.12), o[0], o[1], o[2], P5.shellD);
    T.add(new THREE.IcosahedronGeometry(0.018, 0).translate(0, 0.14, 0.2), o[0], o[1], o[2], P5.neon, 0, 'neon');
  }
  F.sphere(0.012, cx, H + 0.22, cz, a >= 5 ? P5.neon2 : 0xd8302a, 1, true);
  // le groupe électrogène (la voile solaire), les câbles, le grillage, la sentinelle, les lampes
  if (a === 4) { const G = F.sub(0.7, 0, 0.45, 0.2); G.box(0.2, 0.1, 0.12, 0, 0, 0, P3.paintGreen); G.box(0.21, 0.012, 0.13, 0, 0.1, 0, dark(P3.paintGreen, 0.8)); G.cyl(0.008, 0.008, 0.08, 4, 0.06, 0.1, 0, P4.steel); G.smoke(0.06, 0.2, 0, 2); }
  else { F.cyl(0.008, 0.011, 0.4, 4, 0.7, 0.012, 0.45, P5.shellD); F.add(new THREE.PlaneGeometry(0.2, 0.26), 0.7, 0.3, 0.45, P4.solar, 0.4); }
  for (let k = 0; k < 9; k++) F.box(0.008, 0.2, 0.008, -0.95 + k * 0.237, 0.012, -0.94, a >= 5 ? P5.shellD : P4.steel);
  F.box(1.9, 0.004, 0.004, 0, 0.17, -0.94, a >= 5 ? P5.neon : P4.steel, 0, a >= 5 ? 'neon' : false);
  F.box(1.9, 0.12, 0.002, 0, 0.04, -0.94, a >= 5 ? P5.weave : 0x9aa3a8);
  soldier(F, 0.0, 0.7, 0.2, a, 1);
  ward(F, [[-0.95, 0.94], [0.95, 0.94]], a, 0.06);
  for (const x of [-0.05, 0.9]) lamp(F, x, 0.1, a, 0.3);
  colors(F, -0.88, -0.55, a, 0.66);
  for (const [u, w, h] of [[-0.9, -0.2, 0.6], [0.9, 0.88, 0.5]] as V3[]) F.palm(u, w, h);
}

// ---------- L'aiguillage ----------

export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const a = Math.min(5, age);
  switch (kind) {
    case 'frontTower':
      // (la tour de guet du village aux Grands Voyages, à la Vapeur et aux Cités-Récifs ; la sienne aux Lagons)
      if (a === 4) { tower4(F); return true; }
      return a === 2 ? drawV7(F, 'watchtower', 2, o, 1) : drawV10(F, 'watchtower', a, o, 1);
    case 'frontInfirmary': if (a < 2) return false; infirmary(F, a); return true;
    case 'frontForge': if (a < 3) return false; forge(F, a); return true;
    case 'fort': if (a < 3 || size !== 6) return false; fort(F, a); return true;
    case 'battery': if (a < 3) return false; battery(F, a); return true;
    case 'garrison': if (a < 4) return false; garrison(F, a); return true;
    case 'milHospital': if (a < 4) return false; hospital(F, a); return true;
    case 'soldierClub': if (a < 4) return false; club(F, a); return true;
    case 'garrisonHouse': if (a < 4) return false; house(F, a, o.v ?? 0); return true;
    case 'milHeliport': if (a < 4) return false; heliport(F, a); return true;
    case 'radar': if (a < 4) return false; radar(F, a); return true;
  }
  return false;
}
