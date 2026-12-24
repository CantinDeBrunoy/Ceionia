import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import type { Parts } from '../../parts';
import { hash2 } from '../../../core/rng';
import { WALL_E, WALL_N, WALL_S, WALL_W } from '../../hellBase';
import { discWater, splashWater } from '../../buildingWater';
import { commonSchoolModel } from '../../commonschool';
import { Fr, K, P0, P1, P2, P3, TARO, cloth, cocos, dark, fareRoof, ironRoof, paepae, sand, tapa } from './kit';
import { PA } from './pa';
import { gourds, hen, kavaBowl, kid } from './vie';
import { draw as drawV6 } from './vague6';

/**
 * Vague 8 des Mahina : les décorations et les finitions. La torche de frondes, la torche de bambou et la lampe de bancoulier
 * (lampe), la palissade de bambou, le muret de basalte et la clôture de roseaux du pā (clôture, qui se raccordent par leur
 * masque comme les européennes), la pierre dressée, le poteau sculpté et la sculpture de pierre (statue, des gardiens sobres,
 * jamais grimaçants), le bassin d'eau douce repris de l'étang des jardins jadéens, sans pont en arc (mare), et notre aile de
 * l'école commune (le même modèle aux trois âges, la moitié de l'allié garde son style). La relecture du commun reprend
 * aussi le paepae des ancêtres (vague 6) pour le cimetière des pā. Origine au centre de la case,
 * façade vers +z. Paires et noms : `src/civ-mahina/vague8.ts`
 */

const PI = Math.PI;
const GRASS = 0x6f9a48, FERN = 0x4f8a3e, NUT = 0x6a4a30, POOL = 0x4f8fa8, MOSS = 0x6f8a4a, LICHEN = 0xa8b07a;

// ---------- Petites pièces de la vague ----------

/** Une perche droite d'un point à un autre (repère local) */
function pole(F: Fr, a: [number, number, number], b: [number, number, number], r: number, c: number, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Touffe d'herbe : trois brins en éventail */
function grass(F: Fr, u: number, w: number, h = 0.05, c = GRASS) {
  for (let k = 0; k < 3; k++) F.add(new THREE.ConeGeometry(0.006, h, 3).translate(0, h / 2, 0), u + (k - 1) * 0.007, 0, w, c, k, false, (k - 1) * 0.35);
}

/** Cordyline (tī) : tige grêle et bouquet de feuilles rouges ou vertes, en étoile */
function ti(F: Fr, u: number, w: number, h = 0.14, red = true) {
  F.cyl(0.004, 0.005, h, 3, u, 0, w, 0x6a5a48);
  for (let k = 0; k < 5; k++) F.add(new THREE.ConeGeometry(0.011, 0.055, 3).translate(0, 0.027, 0), u, h - 0.01, w, k % 2 ? (red ? 0x7a2a3a : 0x4f8a3e) : (red ? 0x9a3a48 : 0x5fa84a), k * 1.26, false, 0.7);
}

/** Fougère : cinq frondes qui retombent en couronne */
function fern(F: Fr, u: number, w: number, s = 1, seed = 1) {
  for (let k = 0; k < 5; k++) F.add(new THREE.BoxGeometry(0.018 * s, 0.003, 0.07 * s).translate(0, 0, 0.035 * s), u, 0.01, w, k % 2 ? FERN : dark(FERN, 1.15), k * 1.26 + seed, false, 0, -0.5);
}

/** Feuille de taro en cœur sur sa tige */
function taro(F: Fr, u: number, w: number, h: number, a: number) {
  F.cyl(0.003, 0.004, h, 3, u, 0, w, 0x6a8a4a);
  F.add(new THREE.ConeGeometry(0.034, 0.02, 5).rotateX(0.55), u, h, w, hash2(Math.round(u * 100), Math.round(w * 100), 3) > 0.5 ? TARO : dark(TARO, 0.85), a);
}

/** Galet ou bloc de pierre arrondi (dodécaèdre aplati) */
function stone(F: Fr, u: number, v: number, w: number, r: number, c: number, seed: number, sy = 0.7) {
  F.add(new THREE.DodecahedronGeometry(r, 0).scale(1.15, sy, 1), u, v + r * sy * 0.6, w, c, seed * 1.3);
}

/** Feuille de bananier posée au sol, ses offrandes : un poisson, des fruits de l'arbre à pain, une noix */
function offering(F: Fr, u: number, w: number, ry: number) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.PlaneGeometry(0.11, 0.05).rotateX(-PI / 2), 0, 0.004, 0, 0x5a9a3e);
  G.add(new THREE.IcosahedronGeometry(1, 0).scale(0.02, 0.008, 0.008), -0.02, 0.012, 0, 0x8a9aa8);
  G.add(new THREE.ConeGeometry(0.008, 0.014, 3).rotateZ(PI / 2), -0.045, 0.012, 0, 0x7a8a98);
  G.sphere(0.013, 0.022, 0.01, -0.008, 0x8aa83a);
  G.sphere(0.011, 0.034, 0.01, 0.01, COCO2);
}
const COCO2 = 0x6a4a2a;

/** Les bras d'une clôture : direction (dx, dz) de chaque côté relié à une voisine */
function arms(mask: number): [number, number][] {
  const out: [number, number][] = [];
  if (mask & WALL_N) out.push([0, -1]);
  if (mask & WALL_E) out.push([1, 0]);
  if (mask & WALL_S) out.push([0, 1]);
  if (mask & WALL_W) out.push([-1, 0]);
  return out;
}
/** Le repère d'un bras : x le long du bras depuis le centre, z sur le côté */
const armFr = (F: Fr, dx: number, dz: number) => F.sub(0, 0, 0, Math.atan2(-dz, dx));

// ---------- Lampes ----------

/** Torche : un gros fagot de frondes sèches lié de sennit, planté dans un tas de basalte ; la petite torche, le pêcheur assis */
function lamp0(F: Fr) {
  sand(F, 8001, 2, 0.2);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.3; stone(F, Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06, 0.026 + (i % 3) * 0.005, i % 3 ? P0.basalt : P0.basaltL, i); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 1.1; stone(F, Math.cos(a) * 0.028, 0.03, Math.sin(a) * 0.028, 0.02, P1.coral, i + 9); }
  // le manche, puis le fagot qui s'évase, ses trois ligatures, les pointes des frondes qui s'écartent, la flamme
  F.cyl(0.015, 0.02, 0.38, 5, 0, 0.02, 0, P0.post);
  F.cyl(0.05, 0.026, 0.24, 7, 0, 0.36, 0, P0.thatchD);
  F.cyl(0.04, 0.04, 0.07, 7, 0, 0.36, 0, dark(P0.thatchD, 0.9));
  for (const y of [0.39, 0.46, 0.53]) F.cyl(0.032 + (y - 0.36) * 0.09, 0.032 + (y - 0.36) * 0.09, 0.01, 7, 0, y, 0, P0.sennit);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2; F.add(new THREE.ConeGeometry(0.01, 0.08, 3).translate(0, 0.04, 0), Math.cos(a) * 0.04, 0.58, Math.sin(a) * 0.04, k % 2 ? P0.thatch : P0.thatchL, a, false, Math.cos(a) * 0.55, -Math.sin(a) * 0.55); }
  F.flame(0, 0.62, 0, 1.4);
  // la petite torche plantée à côté, penchée
  F.add(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 4).translate(0, 0.12, 0), 0.15, 0, 0.08, P0.post, 0, false, -0.18);
  F.add(new THREE.CylinderGeometry(0.02, 0.012, 0.08, 5).translate(0, 0.04, 0), 0.193, 0.235, 0.08, P0.thatchD, 0, false, -0.18);
  F.flame(0.21, 0.33, 0.08, 0.6);
  // les fagots de rechange, liés, et les noix
  for (let k = 0; k < 3; k++) { F.rod(0.016, 0.2, -0.12, 0.016 + (k === 2 ? 0.026 : 0), -0.13 + (k % 2) * 0.034 + (k === 2 ? 0.017 : 0), k % 2 ? P0.thatchD : P0.thatch, 0.4); }
  for (const t of [-0.06, 0.04]) F.cyl(0.018, 0.018, 0.008, 6, -0.12 + Math.cos(0.4) * t, 0.012, -0.13 - Math.sin(0.4) * t + 0.017, P0.sennit);
  cocos(F, 0.14, -0.12, 5);
  // le pêcheur assis sur son rondin, sa nasse, son filet
  F.rod(0.022, 0.2, -0.1, 0.022, 0.15, P0.postD, -0.3);
  F.fig(-0.1, 0.13, cloth(0, 2), PI * 0.85, true);
  F.add(new THREE.CylinderGeometry(0.028, 0.016, 0.07, 7, 1, true).rotateZ(PI / 2), 0.08, 0.03, 0.2, P0.bamboo, 0.5);
  for (const g of [-0.04, 0.04]) grass(F, 0.18 + g, -0.2 + g, 0.06);
  grass(F, -0.22, 0.02); grass(F, 0.02, -0.22);
}

/** Torche de bambou : un gros bambou à nœuds, coupé en coupe d'huile, lié de sennit, sur sa marche de basalte ; tapa, tī */
function lamp1(F: Fr) {
  sand(F, 8101, 2, 0.2);
  paepae(F, 0, -0.02, 0.24, 0.22, 0.05, 8101, P1.coral, true);
  // le bambou : cinq entre-nœuds, leurs nœuds plus sombres, la coupe d'huile et sa mèche
  for (let k = 0; k < 5; k++) {
    F.cyl(0.021, 0.022, 0.095, 6, 0, 0.06 + k * 0.096, -0.02, k % 2 ? P0.bamboo : dark(P0.bamboo, 1.06));
    F.cyl(0.024, 0.024, 0.008, 6, 0, 0.06 + k * 0.096, -0.02, dark(P0.bamboo, 0.75));
  }
  F.cyl(0.03, 0.022, 0.05, 6, 0, 0.54, -0.02, dark(P0.bamboo, 0.85));
  F.cyl(0.026, 0.026, 0.004, 6, 0, 0.588, -0.02, 0x3a2a1a);
  F.flame(0, 0.6, -0.02, 1.15);
  // les ligatures de sennit en losanges, et la bande de tapa nouée qui flotte
  for (const y of [0.2, 0.38]) {
    F.cyl(0.025, 0.025, 0.012, 6, 0, y, -0.02, P0.sennit);
    for (let k = 0; k < 4; k++) F.box(0.006, 0.034, 0.004, Math.cos(k * PI / 2) * 0.024, y - 0.012, -0.02 + Math.sin(k * PI / 2) * 0.024, P0.tapaBrown, -k * PI / 2 + PI / 2, false, 0.6);
  }
  const [x, z] = F.at(0.022, -0.02), sw = K.sway([x, F.y + 0.39, z], [0, 0, 1], 0.2, 0.7);
  sw.box(0.024, 0.13, 0.003, 0.012, -0.13, 0, P0.tapa, F.ry);
  for (let k = 0; k < 3; k++) sw.add(new THREE.CircleGeometry(0.008, 3), 0.012, -0.03 - k * 0.04, 0.002, k % 2 ? P0.tapaBlack : P0.tapaBrown, F.ry, false, PI / 2);
  // la petite torche à côté, la jarre d'huile, la noix de coco ouverte
  F.add(new THREE.CylinderGeometry(0.012, 0.013, 0.3, 5).translate(0, 0.15, 0), 0.19, 0, 0.12, P0.bamboo, 0, false, -0.1);
  F.cyl(0.016, 0.014, 0.03, 5, 0.22, 0.29, 0.12, dark(P0.bamboo, 0.85));
  F.flame(0.222, 0.32, 0.12, 0.6);
  gourds(F, -0.16, 0.14, 2, 4);
  F.cyl(0.02, 0.012, 0.016, 6, 0.05, 0.05, 0.08, COCO2);
  // les tī rouges, la fougère, les touffes
  ti(F, -0.18, -0.14, 0.15); ti(F, 0.16, -0.15, 0.12, false); fern(F, -0.2, 0.0, 1, 2);
  grass(F, 0.24, -0.02); grass(F, 0.04, 0.24); grass(F, -0.24, 0.2);
  kid(F, 0.12, 0.24, cloth(1, 3), -2.6, 'idle');
}

/** Lampe de bancoulier : poteau du pā peint en rouge, sa potence, la lampe de pierre qui se balance ; noix enfilées qui brûlent */
function lamp2(F: Fr) {
  sand(F, 8201, 2, 0.2);
  // le socle de basalte, le poteau rouge à entailles noires, sa tête sobre aux points de nacre
  F.box(0.12, 0.04, 0.12, -0.04, 0, -0.02, P0.basalt); F.box(0.1, 0.01, 0.1, -0.04, 0.04, -0.02, P0.basaltL);
  F.box(0.044, 0.46, 0.044, -0.04, 0.05, -0.02, PA.red);
  for (let k = 0; k < 6; k++) F.box(0.048, 0.01, 0.048, -0.04, 0.1 + k * 0.06, -0.02, k % 2 ? P2.lashBlack : PA.redD, k % 2 ? 0 : PI / 4);
  F.box(0.06, 0.05, 0.06, -0.04, 0.51, -0.02, PA.redD);
  for (const s of [-1, 1]) F.add(new THREE.CircleGeometry(0.008, 6), -0.04 + s * 0.014, 0.54, 0.011, P1.nacre);
  F.add(new THREE.ConeGeometry(0.036, 0.05, 4).rotateY(PI / 4), -0.04, 0.585, -0.02, PA.red);
  // la potence : un bras liée de noir et de rouge et sa jambe de force
  F.box(0.2, 0.018, 0.018, 0.05, 0.47, -0.02, PA.plank);
  for (let k = 0; k < 4; k++) F.box(0.012, 0.022, 0.022, 0.02 + k * 0.035, 0.468, -0.02, k % 2 ? P2.lashRed : P2.lashBlack);
  pole(F, [-0.02, 0.33, -0.02], [0.08, 0.47, -0.02], 0.006, PA.plankD);
  // la lampe de pierre (poho) qui pend à trois cordes, l'huile, la flamme
  const [x, z] = F.at(0.13, -0.02), l = K.sway([x, F.y + 0.46, z], [0, 0, 1], 0.07, 0.5);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2; l.add(new THREE.CylinderGeometry(0.0015, 0.0015, 0.11, 3).translate(0, -0.055, 0), Math.cos(a) * 0.012, 0, Math.sin(a) * 0.012, P0.sennit, 0, false, Math.cos(a) * 0.2, Math.sin(a) * 0.2); }
  l.add(new THREE.CylinderGeometry(0.036, 0.022, 0.032, 7), 0, -0.126, 0, P0.basaltL);
  l.add(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 7), 0, -0.109, 0, 0xffc870, 0, true);
  K.flame(x, F.y + 0.36, z, 0.55);
  // l'ihoiho : des noix de bancoulier enfilées sur une nervure de palme, plantée dans une pierre, qui brûlent par le haut
  stone(F, 0.12, 0, 0.14, 0.03, P0.basalt, 7);
  F.cyl(0.002, 0.002, 0.3, 3, 0.12, 0.02, 0.14, P0.sennit);
  for (let k = 0; k < 9; k++) F.sphere(0.011, 0.12, 0.05 + k * 0.028, 0.14, k % 2 ? NUT : dark(NUT, 0.8));
  F.flame(0.12, 0.31, 0.14, 0.45);
  // le mortier de basalte et les noix, la calebasse, le panier tressé
  F.cyl(0.04, 0.032, 0.036, 7, -0.15, 0, 0.13, P0.basalt); F.cyl(0.032, 0.032, 0.004, 7, -0.15, 0.034, 0.13, 0x3a3634);
  for (let k = 0; k < 4; k++) F.sphere(0.009, -0.15 + Math.cos(k * 1.6) * 0.014, 0.04, 0.13 + Math.sin(k * 1.6) * 0.014, NUT);
  pole(F, [-0.18, 0.036, 0.13], [-0.12, 0.1, 0.11], 0.006, P0.basaltL);
  F.cyl(0.035, 0.028, 0.04, 8, -0.17, 0, -0.14, P1.mat);
  for (let k = 0; k < 5; k++) F.sphere(0.01, -0.17 + Math.cos(k * 1.3) * 0.016, 0.044, -0.14 + Math.sin(k * 1.3) * 0.016, NUT);
  gourds(F, 0.16, -0.13, 1, 7);
  // le feuillage du bancoulier, pâle, au-dessus de la case voisine ; les touffes
  ti(F, 0.22, 0.02, 0.13); fern(F, -0.22, 0.02, 0.9, 4);
  grass(F, 0.04, 0.22); grass(F, -0.06, -0.2);
  F.fig(0.04, 0.2, cloth(2, 1), PI * 0.9, false, 'idle');
}

// ---------- Clôtures ----------

/** Palissade de bambou : des cannes inégales liées à deux traverses de sennit, un pieu plus gros au nœud, une calebasse */
function fence0(F: Fr, list: [number, number][], v: number) {
  F.cyl(0.024, 0.028, 0.3, 6, 0, 0, 0, P0.post);
  F.cyl(0.026, 0.026, 0.012, 6, 0, 0.22, 0, P0.sennit);
  F.sphere(0.024, 0, 0.31, 0, COCO2);
  list.forEach(([dx, dz], j) => {
    const A = armFr(F, dx, dz);
    for (let i = 0; i < 9; i++) {
      const u = 0.05 + i * 0.054, h = 0.22 + hash2(i, j, 81) * 0.08, s = (i % 2 ? 1 : -1) * 0.006;
      A.cyl(0.013, 0.014, h, 5, u, 0, s, i % 3 ? P0.bamboo : dark(P0.bamboo, 1.08));
      A.cyl(0.013, 0.013, 0.006, 5, u, h * 0.45, s, dark(P0.bamboo, 0.72));
    }
    for (const y of [0.06, 0.16]) {
      A.rod(0.006, 0.5, 0.25, y, 0.018, dark(P0.bamboo, 0.92));
      for (let i = 0; i < 9; i += 2) A.box(0.012, 0.016, 0.03, 0.05 + i * 0.054, y - 0.008, 0.008, P0.sennit);
    }
    grass(A, 0.15, 0.05); grass(A, 0.38, -0.05, 0.06);
    if ((j + v) % 2 === 0) fern(A, 0.3, 0.06, 0.8, j);
  });
  // la calebasse pendue au pieu, le tī au pied
  const [dx, dz] = list[0], A = armFr(F, dx, dz);
  A.sphere(0.022, 0.03, 0.16, 0.032, 0xc8a050, 1.2); A.cyl(0.002, 0.002, 0.05, 3, 0.03, 0.18, 0.032, P0.sennit);
  ti(A, 0.12, -0.06, 0.13, v % 2 === 0);
}

/** Muret de basalte : blocs ronds de pierre sèche en deux assises, couvertine de dalles de corail blanc ; fougères, mousse */
function fence1(F: Fr, list: [number, number][], v: number) {
  stone(F, 0, 0, 0, 0.07, P0.basalt, 3, 1); stone(F, 0, 0.09, 0, 0.06, P0.basaltL, 4, 1);
  F.box(0.11, 0.024, 0.11, 0, 0.18, 0, P1.coral, 0.3); F.box(0.06, 0.04, 0.06, 0, 0.204, 0, P1.coralD, 0.8);
  list.forEach(([dx, dz], j) => {
    const A = armFr(F, dx, dz);
    // le cœur du mur (qu'on ne voit qu'entre les blocs), deux assises de gros blocs ronds
    A.box(0.5, 0.15, 0.07, 0.25, 0, 0, dark(P0.basalt, 0.7));
    for (let i = 0; i < 5; i++) stone(A, 0.05 + i * 0.1, -0.01, (hash2(i, j, 5) - 0.5) * 0.016, 0.06, hash2(i, j, 6) > 0.4 ? P0.basalt : dark(P0.basalt, 0.85), i + j * 7, 0.95);
    for (let i = 0; i < 4; i++) stone(A, 0.1 + i * 0.1, 0.07, (hash2(i, j, 4) - 0.5) * 0.012, 0.052, hash2(i, j, 7) > 0.5 ? P0.basaltL : P0.basalt, i + j * 7 + 20, 0.9);
    for (let i = 0; i < 6; i++) A.box(0.08, 0.02, 0.09, 0.05 + i * 0.08, 0.152, 0, hash2(i, j, 8) > 0.5 ? P1.coral : P1.coralD, (hash2(i, j, 9) - 0.5) * 0.25);
    for (let i = 0; i < 3; i++) A.sphere(0.016, 0.1 + i * 0.15, 0.04 + i * 0.03, (i % 2 ? 1 : -1) * 0.05, MOSS, 0.5);
    fern(A, 0.24, 0.08, 0.9, j); grass(A, 0.4, -0.07); grass(A, 0.1, 0.07);
  });
  const [dx, dz] = list[v % list.length], A = armFr(F, dx, dz);
  ti(A, 0.32, -0.08, 0.15, true);
}

/** Clôture de roseaux du pā : pieux à tête rouge, panneaux de roseaux serrés, lattes liées de noir et de rouge ; lin, buttes */
function fence2(F: Fr, list: [number, number][], v: number) {
  // le pieu du nœud : plus haut, peint en rouge, sa tête sobre
  F.box(0.04, 0.3, 0.04, 0, 0, 0, PA.plank); F.box(0.046, 0.06, 0.046, 0, 0.24, 0, PA.red);
  F.add(new THREE.ConeGeometry(0.03, 0.05, 4).rotateY(PI / 4), 0, 0.3, 0, PA.redD);
  for (const s of [-1, 1]) F.add(new THREE.CircleGeometry(0.006, 5), s * 0.011, 0.27, 0.024, P1.nacre);
  list.forEach(([dx, dz], j) => {
    const A = armFr(F, dx, dz);
    for (const u of [0.25, 0.48]) { A.box(0.03, 0.24, 0.03, u, 0, 0, PA.plank); A.box(0.034, 0.03, 0.034, u, 0.22, 0, PA.red); A.add(new THREE.ConeGeometry(0.022, 0.03, 4).rotateY(PI / 4), u, 0.25, 0, PA.redD); }
    // les roseaux : un panneau, ses tiges en relief des deux côtés, leurs têtes qui dépassent
    A.box(0.46, 0.18, 0.016, 0.25, 0.012, 0, PA.reed);
    for (let i = 0; i < 11; i++) {
      const u = 0.04 + i * 0.042, h = 0.19 + hash2(i, j, 31) * 0.03;
      A.box(0.008, h, 0.024, u, 0.008, 0, i % 2 ? PA.reedD : dark(PA.reed, 1.08));
      A.add(new THREE.ConeGeometry(0.006, 0.03, 3).translate(0, 0.015, 0), u, h + 0.008, 0, 0xc8b480, i);
    }
    // les deux lattes de part et d'autre, liées en motifs noirs et rouges (les ligatures passent à travers le panneau)
    for (const y of [0.06, 0.15]) {
      for (const s of [-1, 1]) A.box(0.46, 0.012, 0.008, 0.25, y, s * 0.016, PA.plankD);
      for (let i = 0; i < 6; i++) A.box(0.014, 0.018, 0.042, 0.05 + i * 0.08, y - 0.003, 0, (i + j) % 2 ? P2.lashRed : P2.lashBlack);
    }
    grass(A, 0.12, 0.05, 0.06); grass(A, 0.36, -0.05);
  });
  // le lin (harakeke) au pied, ses longues feuilles, et les buttes de patates douces
  const [dx, dz] = list[v % list.length], A = armFr(F, dx, dz);
  for (let k = 0; k < 7; k++) A.add(new THREE.BoxGeometry(0.012, 0.16, 0.004).translate(0, 0.08, 0), 0.14, 0, 0.08, k % 2 ? 0x4a7a3e : 0x5a8a44, k * 0.9, false, (k - 3) * 0.12);
  for (let k = 0; k < 2; k++) { A.sphere(0.04, 0.3 + k * 0.1, -0.005, -0.085, P2.earth, 0.5); A.add(new THREE.ConeGeometry(0.02, 0.03, 4), 0.3 + k * 0.1, 0.03, -0.085, 0x5a8a3e); }
}

// ---------- Statues ----------

/** Pierre dressée : un grand bloc de basalte usé, son lichen, son collier de feuilles, le cercle de galets blancs, l'offrande */
function statue0(F: Fr, v: number) {
  sand(F, 8301 + v, 2, 0.2);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; stone(F, Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17, 0.018, i % 4 ? P0.tapa : P1.coralD, i); }
  // la pierre : effilée à quatre faces, un peu penchée, ses taches de lichen
  // (le haut usé, arrondi et de biais : pas une pointe d'obélisque)
  F.add(new THREE.CylinderGeometry(0.05, 0.08, 0.48, 5).translate(0, 0.24, 0).scale(1, 1, 0.7), 0, 0, -0.02, P0.basalt, 0.4);
  F.add(new THREE.DodecahedronGeometry(0.052, 0).scale(1, 0.75, 0.7), 0.006, 0.49, -0.02, P0.basalt, 0.4, false, 0.25);
  F.add(new THREE.DodecahedronGeometry(0.03, 0).scale(1, 0.5, 0.8), -0.014, 0.52, -0.02, P0.basaltL, 0.9);
  // la mousse et le lichen collés au pied et sur la face, le collier de feuilles qu'on y a noué
  for (let k = 0; k < 5; k++) { const a = 0.4 + k * 1.25; F.sphere(0.018, Math.cos(a) * 0.07, 0.012 + (k % 2) * 0.02, -0.02 + Math.sin(a) * 0.05, k % 2 ? LICHEN : MOSS, 0.45); }
  F.add(new THREE.TorusGeometry(0.058, 0.008, 3, 10).rotateX(PI / 2).scale(1, 1, 0.75), 0, 0.33, -0.02, 0x5a9a3e, 0.4);
  for (let k = 0; k < 5; k++) { const a = k * 1.25; F.sphere(0.009, Math.cos(a) * 0.058, 0.326, -0.02 + Math.sin(a) * 0.044, k % 2 ? 0xf2e8c8 : 0xd8484a); }
  // la petite pierre couchée, l'offrande, les tī et les fougères
  stone(F, 0.12, 0, 0.08, 0.04, P0.basaltL, 2, 0.6);
  offering(F, -0.04, 0.12, 0.3);
  ti(F, -0.2, -0.12, 0.16); ti(F, 0.2, -0.14, 0.13, false); fern(F, -0.22, 0.12, 1, 3); fern(F, 0.24, 0.04, 0.8, 1);
  grass(F, 0.08, -0.22); grass(F, -0.12, 0.24);
  F.fig(0.18, 0.22, cloth(0, v + 1), -PI * 0.8, true);
}

/** Poteau sculpté (pou) : sur son petit paepae, bandes de chevrons, tapa nouée, tête de gardien sobre ; kava et fleurs */
function statue1(F: Fr, v: number) {
  sand(F, 8401 + v, 2, 0.2);
  paepae(F, 0, -0.03, 0.3, 0.26, 0.06, 8401, P1.coral, true);
  const y0 = 0.07, h = 0.46;
  F.cyl(0.03, 0.034, h, 8, 0, y0, -0.03, P1.carved);
  // les bandes sculptées : anneaux sombres et dents en chevrons, alternés
  for (let k = 0; k < 5; k++) {
    const y = y0 + 0.04 + k * 0.075;
    F.cyl(0.036, 0.036, 0.012, 8, 0, y, -0.03, P1.carvedD);
    for (let i = 0; i < 4; i++) F.add(new THREE.CircleGeometry(0.012, 3), Math.sin(i * PI / 2) * 0.033, y + 0.034, -0.03 + Math.cos(i * PI / 2) * 0.033, (i + k) % 2 ? P1.carvedD : P1.ochre, i * PI / 2, false, k % 2 ? PI / 2 : -PI / 2);
  }
  // la bande de tapa nouée, l'ocre au pied
  F.cyl(0.036, 0.036, 0.04, 8, 0, y0 + 0.17, -0.03, P0.tapa);
  for (let i = 0; i < 6; i++) F.add(new THREE.CircleGeometry(0.008, 3), Math.sin(i * PI / 3) * 0.037, y0 + 0.19, -0.03 + Math.cos(i * PI / 3) * 0.037, i % 2 ? P0.tapaBrown : P0.tapaBlack, i * PI / 3, false, PI / 2);
  F.cyl(0.037, 0.037, 0.03, 8, 0, y0, -0.03, P1.ochre);
  // la tête du gardien : un bloc sobre, le front plat, deux yeux de nacre, la crête de bois
  const yh = y0 + h;
  F.box(0.07, 0.08, 0.06, 0, yh, -0.03, P1.carved);
  F.box(0.074, 0.012, 0.064, 0, yh + 0.056, -0.03, P1.carvedD);
  for (const s of [-1, 1]) { F.add(new THREE.CircleGeometry(0.011, 6), s * 0.018, yh + 0.04, 0.0005, P1.nacre); F.add(new THREE.CircleGeometry(0.004, 5), s * 0.018, yh + 0.04, 0.001, P0.tapaBlack); }
  F.box(0.03, 0.008, 0.004, 0, yh + 0.016, 0.001, P1.carvedD);
  F.add(new THREE.ConeGeometry(0.03, 0.06, 4).rotateY(PI / 4).scale(1, 1, 0.6), 0, yh + 0.08, -0.03, P1.carvedD);
  // l'offrande du bol à kava, les fleurs de tiaré, le gardien du lieu assis
  kavaBowl(F, 0.16, 0.16, 0, 1);
  for (let k = 0; k < 4; k++) F.sphere(0.01, -0.06 + k * 0.03, 0.07, 0.07, k % 2 ? 0xf6f0e0 : 0xf2d870);
  ti(F, -0.2, -0.16, 0.17); ti(F, 0.2, -0.16, 0.15, false); fern(F, -0.22, 0.16, 0.9, 2);
  grass(F, 0.24, 0.02); grass(F, -0.04, 0.24);
  F.fig(-0.14, 0.2, cloth(1, v + 2), PI * 0.75, true);
}

/** Sculpture de pierre : un gardien assis, massif et sobre, sur deux gradins de basalte ; deux poteaux rouges, la palissade basse */
function statue2(F: Fr, v: number) {
  sand(F, 8501 + v, 2, 0.2);
  F.box(0.36, 0.04, 0.3, 0, 0, -0.04, P0.basalt); F.box(0.34, 0.008, 0.28, 0, 0.04, -0.04, P0.basaltL);
  F.box(0.24, 0.05, 0.2, 0, 0.048, -0.06, P0.basalt); F.box(0.22, 0.008, 0.18, 0, 0.098, -0.06, P0.basaltL);
  for (let i = 0; i < 4; i++) F.box(0.07, 0.025, 0.004, -0.12 + i * 0.08, 0.008, 0.111, hash2(i, 1, 85) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.85));
  // le gardien : jambes repliées, corps trapu, mains posées sur le ventre, grosse tête au front plat ; usé, lisse, sobre
  const S = 0x5a5650, SD = 0x46423e, y = 0.106, z = -0.06;
  F.box(0.15, 0.04, 0.1, 0, y, z + 0.01, SD);
  F.box(0.12, 0.12, 0.08, 0, y + 0.04, z, S);
  for (const s of [-1, 1]) { F.box(0.024, 0.07, 0.03, s * 0.07, y + 0.07, z + 0.02, SD, 0, false, s * 0.2); F.box(0.05, 0.022, 0.022, s * 0.026, y + 0.07, z + 0.045, S); }
  F.box(0.15, 0.12, 0.11, 0, y + 0.16, z, S);
  F.box(0.152, 0.018, 0.112, 0, y + 0.25, z, SD);
  for (const s of [-1, 1]) { F.box(0.034, 0.018, 0.006, s * 0.036, y + 0.21, z + 0.055, SD); F.add(new THREE.CircleGeometry(0.008, 6), s * 0.036, y + 0.215, z + 0.059, P1.nacre); }
  F.box(0.024, 0.03, 0.01, 0, y + 0.18, z + 0.058, SD); F.box(0.06, 0.008, 0.006, 0, y + 0.172 - 0.01, z + 0.057, SD);
  F.box(0.12, 0.02, 0.09, 0, y + 0.28, z, S);
  for (let k = 0; k < 3; k++) F.sphere(0.016, -0.06 + k * 0.06, 0.006, 0.1, k % 2 ? LICHEN : MOSS, 0.4);
  // les deux poteaux rouges du pā qui l'encadrent, la palissade basse derrière, les fleurs et l'offrande
  for (const s of [-1, 1]) {
    F.box(0.034, 0.36, 0.034, s * 0.19, 0, 0.06, PA.red);
    for (let k = 0; k < 4; k++) F.box(0.038, 0.01, 0.038, s * 0.19, 0.07 + k * 0.07, 0.06, k % 2 ? P2.lashBlack : PA.redD);
    F.box(0.044, 0.04, 0.044, s * 0.19, 0.34, 0.06, PA.redD); F.add(new THREE.ConeGeometry(0.03, 0.04, 4).rotateY(PI / 4), s * 0.19, 0.38, 0.06, PA.red);
  }
  for (let i = 0; i < 9; i++) { const x = -0.2 + i * 0.05, h = 0.16 + (i % 2) * 0.03; F.box(0.02, h, 0.02, x, 0, -0.22, PA.plank); F.add(new THREE.ConeGeometry(0.014, 0.03, 4).rotateY(PI / 4), x, h, -0.22, PA.plankD); }
  F.rod(0.005, 0.44, 0, 0.1, -0.205, P2.lashBlack);
  offering(F, 0.06, 0.15, -0.2);
  for (let k = 0; k < 5; k++) F.sphere(0.01, -0.12 + k * 0.025, 0.05, 0.08, k % 2 ? 0xf6f0e0 : 0xd8484a);
  ti(F, -0.24, -0.06, 0.15); ti(F, 0.24, -0.08, 0.14, false); fern(F, -0.24, 0.18, 0.9, 1);
  grass(F, 0.22, 0.22); hen(F, 0.16, 0.24, 2.2);
  F.fig(-0.12, 0.24, cloth(2, v), PI * 0.9, false);
}

// ---------- La mare ----------

/**
 * Bassin d'eau douce (repris de l'étang des jardins jadéens, sans pont en arc) : une eau de forme libre cerclée de blocs de
 * basalte, des dalles de corail où l'on s'assied, le bambou qui amène l'eau sur ses fourches et sa chute, les taros et les
 * joncs du bord, des poissons, le petit poteau gardien de la source, celle qui remplit ses calebasses
 */
function pond1(F: Fr, v: number) {
  const seed = 8601 + (v % 3), rx = 0.3, rz = 0.24, cz = 0.02;
  F.add(new THREE.CircleGeometry(1, 11).rotateX(-PI / 2).scale(rx + 0.1, 1, rz + 0.1), 0, 0.003, cz, GRASS);
  F.add(new THREE.CircleGeometry(1, 11).rotateX(-PI / 2).scale(rx + 0.03, 1, rz + 0.03), 0, 0.007, cz, 0x4a3e30);
  const [wx, wz] = F.at(0, cz);
  F.p.water(discWater(1, 11).scale(rx, 1, rz), wx, F.y + 0.012, wz, POOL, F.ry);
  // la margelle : des blocs de basalte tout autour, sauf devant où trois dalles de corail descendent à l'eau
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    if (Math.abs(a - PI / 2) < 0.45) continue;
    stone(F, Math.cos(a) * (rx + 0.04), 0, cz + Math.sin(a) * (rz + 0.04), 0.03 + hash2(i, 1, seed) * 0.012, hash2(i, 2, seed) > 0.5 ? P0.basalt : P0.basaltL, i, 0.65);
  }
  for (let k = 0; k < 3; k++) F.box(0.09, 0.016, 0.06, (k - 1) * 0.09, 0.004 + (k === 1 ? 0.004 : 0), cz + rz + 0.03, k === 1 ? P1.coral : P1.coralD, (k - 1) * 0.3);
  // le bambou sur ses fourches, depuis le fond, et la chute dans le bassin
  for (const [u, h] of [[-0.06, 0.2], [-0.16, 0.24]] as [number, number][]) { F.cyl(0.006, 0.007, h, 4, u, 0, -0.33, P0.post); for (const s of [-1, 1]) pole(F, [u, h - 0.01, -0.33], [u + s * 0.015, h + 0.03, -0.33], 0.004, P0.post); }
  pole(F, [-0.3, 0.28, -0.36], [0.02, 0.19, -0.33], 0.011, P0.bamboo, 5);
  for (const t of [0.2, 0.55]) F.cyl(0.013, 0.013, 0.008, 5, -0.3 + 0.32 * t, 0.28 - 0.09 * t - 0.004, -0.36 + 0.03 * t, dark(P0.bamboo, 0.75));
  const [fx, fz] = F.at(0.04, -0.3);
  F.p.water(splashWater(0.04, 8), fx, F.y + 0.014, fz, POOL, F.ry);
  F.add(new THREE.CylinderGeometry(0.004, 0.006, 0.17, 4).translate(0, 0.085, 0), 0.035, 0.016, -0.32, 0xb8dce4, 0, true);
  // le poteau gardien de la source, sobre, et son tī rouge
  F.cyl(0.016, 0.018, 0.26, 6, -0.36, 0, -0.26, P1.carved);
  for (let k = 0; k < 3; k++) F.cyl(0.019, 0.019, 0.01, 6, -0.36, 0.06 + k * 0.06, -0.26, P1.carvedD);
  F.box(0.03, 0.032, 0.03, -0.36, 0.26, -0.26, P1.carvedD); for (const s of [-1, 1]) F.add(new THREE.CircleGeometry(0.005, 5), -0.36 + s * 0.008, 0.28, -0.244, P1.nacre);
  ti(F, -0.38, -0.12, 0.16);
  // les taros du bord droit, les joncs du bord gauche
  for (let k = 0; k < 6; k++) taro(F, 0.28 + (k % 3) * 0.05, cz - 0.12 + Math.floor(k / 3) * 0.08 + (k % 2) * 0.02, 0.05 + hash2(k, 4, seed) * 0.03, k * 1.4);
  for (let k = 0; k < 9; k++) { const u = -0.32 + (k % 3) * 0.02, w = cz + 0.04 + Math.floor(k / 3) * 0.03; F.add(new THREE.ConeGeometry(0.004, 0.14 + hash2(k, 5, seed) * 0.05, 3).translate(0, 0.07, 0), u, 0, w, k % 2 ? 0x7a9a4a : 0x9aa858, k, false, (k % 3 - 1) * 0.2); }
  // des nénuphars et des poissons dans l'eau
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.6, u = Math.cos(a) * rx * 0.55, w = cz + Math.sin(a) * rz * 0.55; F.add(new THREE.CircleGeometry(0.028, 7).rotateX(-PI / 2), u, 0.016, w, k % 2 ? 0x4f8f3a : 0x6aa848, a); if (k % 2 === 0) F.sphere(0.01, u, 0.022, w, 0xf6f2ea, 0.6); }
  for (const [u, w, a] of [[0.06, 0.04, 0.5], [-0.1, -0.02, 2.4]] as [number, number, number][]) F.add(new THREE.IcosahedronGeometry(1, 0).scale(0.012, 0.004, 0.022), u, 0.014, w, 0x6a7a8a, a);
  // celle qui remplit ses calebasses, assise sur la dalle, et ses calebasses
  F.fig(0.0, cz + rz + 0.06, cloth(1, v + 2), PI, true, 'idle', -0.05);
  gourds(F, 0.14, cz + rz + 0.08, 2, seed);
  grass(F, 0.36, 0.28); grass(F, -0.3, 0.32); grass(F, 0.38, -0.3);
}

// ---------- Notre aile de l'école commune ----------

/**
 * Notre côté de l'école commune (l'Industriel, le Moderne et le Futuriste : le même modèle repris) : l'aile de chaux de corail
 * à deux niveaux sur son socle de basalte, toit de tôle peinte arrondi aux deux bouts, véranda à poteaux sculptés, volets
 * peints, frise de tapa entre les étages ; à côté, le fale ouvert des leçons (l'Industriel, plus tard la cour a ses jeux),
 * le compas d'étoiles de pierres dans la cour, un cocotier. L'aile de l'allié, le porche commun et la cour restent les leurs
 */
function ourSide(p: Parts, age: number) {
  const F = new Fr(p, -0.54, 0, -0.62), w = 0.72, d = 0.6, fh = 0.26, h = 2 * fh + 0.04;
  // le socle de basalte, les murs de chaux, leur soubassement
  F.box(w + 0.06, 0.05, d + 0.06, 0, 0, 0, P0.basalt);
  F.box(w + 0.04, 0.008, d + 0.04, 0, 0.05, 0, P0.basaltL);
  F.box(w, h - 0.05, d, 0, 0.05, 0, P3.lime);
  F.box(w + 0.006, 0.04, d + 0.006, 0, 0.05, 0, P3.limeD);
  // les fenêtres et leurs volets peints, sur la façade et les pignons ; la porte sculptée
  const front = d / 2 + 0.002;
  for (let f = 0; f < 2; f++) {
    const y = 0.1 + f * fh;
    // (des plans, pas des boîtes : six fois moins lourds)
    const pane = (u: number, z: number, ry: number) => {
      F.add(new THREE.PlaneGeometry(0.07, 0.12).translate(0, 0.06, 0), u, y, z, P3.win, ry, true);
      const [c, sn] = [Math.cos(ry), Math.sin(ry)], at = (du: number, dz: number): [number, number] => [u + du * c + dz * sn, z - du * sn + dz * c];
      for (const k of [-1, 0, 1]) { const [x2, z2] = at(k * 0.05, 0.003); F.add(new THREE.PlaneGeometry(k ? 0.026 : 0.006, 0.12).translate(0, 0.06, 0), x2, y, z2, k ? P3.paintGreen : P3.lime, ry); }
      const [x3, z3] = at(0, 0.008); F.box(0.09, 0.012, 0.016, x3, y - 0.012, z3, P3.limeD, ry);
    };
    for (const u of [-0.25, -0.08, 0.27, ...(f ? [0.1] : [])]) pane(u, front, 0);
    for (const s of [-1, 1]) for (const zz of [-0.12, 0.12]) pane(s * (w / 2 + 0.002), zz, s * PI / 2);
  }
  tapa(F, 0, 0.32, front + 0.004, w - 0.02, 0.03);
  F.box(0.12, 0.2, 0.006, 0.15, 0.05, front, P1.carvedD);
  F.box(0.15, 0.02, 0.02, 0.15, 0.25, front + 0.006, P1.carved);
  for (const s of [-1, 1]) F.box(0.016, 0.2, 0.016, 0.15 + s * 0.07, 0.05, front + 0.006, P1.carved);
  // la véranda du rez-de-chaussée : plancher, poteaux sculptés, auvent de tôle qui penche, son lambrequin de bois
  F.box(w + 0.02, 0.02, 0.1, 0, 0.05, front + 0.05, PA.plank);
  for (let i = 0; i < 5; i++) {
    const u = -0.33 + i * 0.165;
    F.cyl(0.011, 0.012, 0.2, 6, u, 0.07, front + 0.09, P1.carved);
    for (const y of [0.12, 0.2]) F.cyl(0.014, 0.014, 0.008, 6, u, y, front + 0.09, P1.carvedD);
  }
  F.add(new THREE.BoxGeometry(w + 0.04, 0.012, 0.14).rotateX(0.22), 0, 0.29, front + 0.06, P3.paintBlue);
  for (let i = 0; i < 9; i++) F.add(new THREE.PlaneGeometry(0.008, 0.14).rotateX(-PI / 2 + 0.22), -0.34 + i * 0.085, 0.298, front + 0.06, dark(P3.paintBlue, 0.8));
  for (let i = 0; i < 14; i++) F.add(new THREE.ConeGeometry(0.012, 0.02, 3).rotateX(PI), -0.35 + i * 0.054, 0.26, front + 0.128, P3.lime);
  // le toit de tôle peinte arrondi aux deux bouts, ses nervures ; une cheminée de corail
  ironRoof(F.sub(0, h, 0), Math.max(0.02, w + 0.06 - 2 * (d / 2 + 0.06)), d / 2 + 0.06, 0.24, P3.paintBlue);
  F.box(0.06, 0.12, 0.06, 0.22, h + 0.1, -0.12, P1.coral); F.box(0.074, 0.016, 0.074, 0.22, h + 0.22, -0.12, P1.coralD);
  // le fale ouvert des leçons (à l'Industriel : au Moderne et au Futuriste, la cour a ses jeux à cet endroit) et ses élèves
  const G = new Fr(p, -0.73, 0, 0.15);
  if (age <= 3) {
    G.box(0.36, 0.03, 0.44, 0, 0, 0, P1.coral);
    for (const [a, b] of [[-0.14, -0.18], [0.14, -0.18], [-0.14, 0.18], [0.14, 0.18]] as [number, number][]) G.cyl(0.01, 0.012, 0.2, 5, a, 0.03, b, P1.carved);
    fareRoof(G, 0, 0.22, 0, 0.12, 0.2, 0.16, { ry: PI / 2, segs: 4 });
    for (let k = 0; k < 3; k++) G.fig(-0.06 + k * 0.06, 0.06, cloth(3, k + 1), PI, true, 'idle', -0.04);
    G.fig(0, -0.12, P3.paintBlue, 0);
  }
  // le compas d'étoiles de pierres blanches dans la cour, le cocotier, le tambour de la récréation
  const S = new Fr(p, -0.6, 0, 0.56);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; S.box(0.018, 0.014, 0.018, Math.cos(a) * 0.1, 0, Math.sin(a) * 0.08, k % 5 ? P0.tapa : P1.coralD, a); }
  S.sphere(0.016, 0, 0.004, 0, P0.basaltL, 0.6);
  S.palm(-0.26, 0.08, 0.62);
  if (age <= 3) for (const x of [-0.36, -0.3]) S.cyl(0.02, 0.016, 0.06, 6, x, 0, -0.08, P1.carved);
}

// ---------- L'aiguillage de la vague ----------

export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const v = o.v ?? 0;
  switch (kind) {
    case 'lamp':
      if (age > 2) return false;
      [lamp0, lamp1, lamp2][age](F);
      return true;
    case 'fence': {
      if (age > 2) return false;
      const list = arms((o.mask ?? 0) || WALL_E | WALL_W);
      [fence0, fence1, fence2][age](F, list, v);
      return true;
    }
    case 'statue':
      if (age > 2) return false;
      [statue0, statue1, statue2][age](F, v);
      return true;
    case 'pond':
      if (age !== 1) return false;
      pond1(F, v);
      return true;
    case 'cemetery':
      // (relecture du commun : la chapelle et ses croix européennes n'ont rien à faire aux pā, avant les missions de
      // l'Industriel ; le paepae des ancêtres de l'Antiquité reste celui des pā)
      return age === 2 && drawV6(F, kind, 1, o, size);
    case 'commonSchool': {
      const z = K.zone?.();
      if (age < 3 || size < 2 || !z) return false;
      K.sink(0.012);
      commonSchoolModel(F.p, age, z.ally, { ...z.kit, ourSide }, v);
      return true;
    }
  }
  return false;
}
