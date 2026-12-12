import * as THREE from 'three';
import type { Parts } from '../parts';
import { Fr } from './mahina/kit';
import { lairFlag, P } from './pirate';
import { sunBanner, sunDisc, S } from './septi';

/** Les aides de `models.ts` dont la cloche a besoin (personnages, cocotiers, pavés) */
export interface BellKit {
  figure(p: Parts, x: number, z: number, body: number, ry?: number): void;
  palmTree(p: Parts, x: number, z: number, h: number): void;
  cobbles(p: Parts, x0: number, z0: number, x1: number, z1: number, color: number, y: number, seed: number): void;
}

/** Un cordage (ou une vergue) d'un point à un autre, en coordonnées du modèle */
export function rod(r: number, a: [number, number, number], b: [number, number, number], seg = 3) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg).translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(a[0], a[1], a[2]);
}

const BRONZE = 0xb48a3a, BRONZE_D = 0x8a6628, BRONZE_L = 0xd2a850;

/**
 * La cloche du repaire (docs/histoire-pirates-mahina.md, décision 4) : le trophée de la guerre aux Écumeurs, à la place de
 * l'obélisque de la victoire, même effet. La grande cloche de bronze de la Grande Épave pend sous un portique de deux mâts et
 * de leur vergue. Les bannières des Septi au soleil flottent aux mâts, le pavillon de l'Arête et du Grappin est jeté à terre
 * près du butin rendu (des coffres, des filets, des perles), un canon pris pointe vers le sol. Des cocotiers, une plaque,
 * des visiteurs, un enfant qui sonne la cloche. Par âge : le pont de planches et les cordages (Médiéval), le socle de pierre
 * et les bandes de fer (Industriel), la dalle, les lampes et la chaîne (Moderne), le métal pâle et l'anneau de lumière
 * (Futuriste). Lot de 2 × 2, mêmes conventions que les autres modèles (≈ ±0,75 autour du centre, façade vers +z)
 */
export function reaversBell(p: Parts, age: number, K: BellKit) {
  const a = Math.max(2, Math.min(5, age)), F = new Fr(p);
  const ground = a === 2 ? P.plank : a === 3 ? 0xc8bca4 : a === 4 ? P.concrete : 0xd8dcd8;
  // le sol : le pont de planches (ses lattes), les dalles, la dalle de béton, le métal pâle
  p.box(1.44, 0.012, 1.44, 0, 0.002, 0, a === 2 ? P.plankD : 0x9a9488);
  if (a === 2) for (let i = 0; i < 9; i++) p.box(0.15, 0.008, 1.36, -0.64 + i * 0.16, 0.014, 0, i % 2 ? P.plank : P.plankL);
  else K.cobbles(p, -0.68, -0.68, 0.68, 0.68, ground, 0.012, 5);
  // le socle : un pont surélevé, puis deux degrés de pierre, puis de béton
  const top = a === 2 ? 0.06 : 0.11;
  if (a === 2) { p.box(0.86, 0.046, 0.62, 0, 0.014, -0.06, P.plankD); for (const s of [-1, 1]) p.box(0.04, 0.05, 0.62, s * 0.43, 0.014, -0.06, P.tar2); }
  else { p.box(0.94, 0.05, 0.7, 0, 0.012, -0.06, a >= 4 ? P.concreteD : P.stoneD); p.box(0.82, 0.05, 0.58, 0, 0.062, -0.06, a >= 4 ? P.concrete : P.stone); }
  // le portique : deux mâts, leurs pieds cerclés, la vergue et sa traverse, les haubans
  const MH = 1.06, mx = 0.34;
  for (const s of [-1, 1]) {
    p.cyl(0.032, 0.042, MH, 7, s * mx, top, -0.06, a >= 5 ? 0x9aa4a8 : P.tar2);
    p.cyl(0.05, 0.055, 0.08, 7, s * mx, top, -0.06, a >= 3 ? P.iron : P.plankD);
    if (a >= 3) for (const y of [0.35, 0.7]) p.cyl(0.037, 0.037, 0.02, 7, s * mx, top + y, -0.06, P.iron);
    // les haubans, du haut du mât au sol, devant et derrière
    for (const dz of [-0.36, 0.3]) {
      p.add(rod(0.005, [s * mx, top + MH - 0.05, -0.06], [s * (mx + 0.14), 0.02, -0.06 + dz]), 0, 0, 0, P.rope);
    }
    // les bannières des Septi, sous la vergue
    sunBanner(F.sub(s * (mx + 0.02), 0, 0.05), 0, 0, top + 0.78, 0, 0.9);
    // les lanternes (huile, ampoule, néon)
    if (a >= 5) p.box(0.04, 0.06, 0.04, s * mx, top + MH - 0.18, 0.0, P.neon, 0, 'neon');
    else { p.box(0.05, 0.06, 0.05, s * mx, top + MH - 0.2, -0.0, a >= 4 ? P.lamp : P.flame, 0, true); p.box(0.065, 0.012, 0.065, s * mx, top + MH - 0.14, 0, P.iron); }
  }
  p.box(0.92, 0.05, 0.06, 0, top + MH - 0.06, -0.06, a >= 5 ? 0x9aa4a8 : P.tar);
  p.box(0.72, 0.03, 0.04, 0, top + MH - 0.2, -0.06, a >= 5 ? 0x9aa4a8 : P.tar2);
  for (const s of [-1, 1]) p.sphere(0.03, s * 0.47, top + MH - 0.035, -0.06, a >= 5 ? P.neon : P.gold);
  // la cloche : la chaîne, l'anse, le corps évasé, la lèvre, le bandeau gravé, le battant et sa corde
  const by = top + 0.42, BH = 0.3;
  p.box(0.012, top + MH - 0.2 - (by + BH + 0.05), 0.012, 0, by + BH + 0.05, -0.06, P.iron);
  p.add(new THREE.TorusGeometry(0.04, 0.012, 4, 8), 0, by + BH + 0.045, -0.06, BRONZE_D);
  p.add(new THREE.LatheGeometry([[0, BH], [0.06, BH], [0.095, BH - 0.04], [0.11, BH * 0.45], [0.15, 0.04], [0.175, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 12), 0, by, -0.06, BRONZE);
  p.add(new THREE.TorusGeometry(0.17, 0.016, 4, 14).rotateX(Math.PI / 2), 0, by + 0.008, -0.06, BRONZE_D);
  p.add(new THREE.CylinderGeometry(0.103, 0.11, 0.03, 12, 1, true), 0, by + BH * 0.55, -0.06, BRONZE_L);
  sunDisc(F, 0, by + BH * 0.32, -0.06 + 0.13, 0.05, S.turmericD, 0, 0.003);
  p.sphere(0.03, 0, by - 0.05, -0.06, BRONZE_D);
  p.box(0.006, 0.36, 0.006, 0.02, by - 0.36, 0.02, P.rope);
  if (a >= 5) p.add(new THREE.TorusGeometry(0.26, 0.01, 4, 24).rotateX(Math.PI / 2), 0, by + 0.12, -0.06, P.neon, 0, 'neon');
  // le butin rendu, à gauche : des coffres ouverts et leurs perles, des tonneaux, un filet replié
  for (const [x, z, r] of [[-0.5, 0.36, 0.3], [-0.36, 0.48, -0.2]] as [number, number, number][]) {
    p.box(0.16, 0.09, 0.11, x, 0.012, z, P.red, r);
    p.box(0.15, 0.05, 0.1, x, 0.1, z, P.gold, r);
    for (let k = 0; k < 4; k++) p.sphere(0.013, x - 0.04 + k * 0.027, 0.15, z, S.coral);
  }
  for (let k = 0; k < 2; k++) p.cyl(0.05, 0.045, 0.13, 7, -0.6, 0.012, 0.12 + k * 0.12, P.plankD);
  p.add(new THREE.IcosahedronGeometry(0.09, 0).scale(1.3, 0.35, 1), -0.62, 0.03, 0.5, P.rope);
  // le pavillon des Écumeurs, jeté à terre sur sa hampe brisée
  lairFlag(p, -0.66, 0.012, -0.5, 0.2, 0.8, 0.6);
  p.add(new THREE.CylinderGeometry(0.012, 0.014, 0.34, 5).rotateZ(Math.PI / 2 - 0.08), -0.48, 0.03, -0.56, P.plankD, 0.4);
  // le canon pris, à droite, la gueule vers le sol
  p.box(0.18, 0.07, 0.24, 0.52, 0.012, 0.34, a >= 3 ? P.iron : P.plankD, -0.5);
  p.add(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 7).rotateX(Math.PI / 2 + 0.45), 0.52, 0.16, 0.36, 0x3a3a3a, -0.5);
  for (let k = 0; k < 3; k++) p.sphere(0.035, 0.66 - k * 0.07, 0.04, 0.12, 0x2e2e2e);
  // la plaque, devant, sur sa pierre
  p.box(0.22, 0.12, 0.08, 0.2, 0.012, 0.52, a >= 4 ? P.concreteD : P.stoneD);
  p.box(0.17, 0.07, 0.006, 0.2, 0.04, 0.562, a >= 5 ? P.neon : P.gold, 0, a >= 5 ? 'neon' : false);
  // la chaîne qui borde le socle (Moderne et après)
  if (a >= 4) for (const s of [-1, 1]) for (const z of [-0.42, 0.3]) { p.cyl(0.02, 0.022, 0.16, 6, s * 0.56, 0.012, z, P.iron); }
  // les cocotiers aux quatre coins, les visiteurs : un enfant tire la corde, des Septi et des Mahina regardent
  for (const [x, z, h] of [[-0.66, -0.66, 0.62], [0.66, -0.62, 0.55], [0.68, 0.64, 0.5]] as [number, number, number][]) K.palmTree(p, x, z, h);
  K.figure(p, 0.06, 0.1, S.turmeric, Math.PI);
  K.figure(p, -0.2, 0.62, S.ochre, 0.3);
  K.figure(p, 0.42, 0.62, 0x2b3a5e, -0.4);
  K.figure(p, 0.0, 0.7, 0xe8e0cc, Math.PI * 0.1);
}
