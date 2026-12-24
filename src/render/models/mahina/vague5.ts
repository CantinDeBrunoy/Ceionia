import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { Fr, K, LAMP, P0, P1, P2, P3, P4, WATER, bush, carvedPost, cloth, dark, drum, fareRoof, hullRoof, ironRoof, paepae, sand, shell, stadium, stilts, tapa, torch, umu, vaa } from './kit';
import { PA, kumara, palisade, pataka, terrace, whare } from './pa';
import { bike, breadfruit, canoeOnTrestles, car, coralGarden, dog, flowerBed, gourds as ipu, hammock, kavaBowl, kid, pig, rolledMats, stonePath, surfboards } from './vie';

/**
 * Vague 5 des Mahina : les maisons du chef. La maison du chef aux âges 2 à 4 (la plus belle maison de son âge, jamais la
 * silhouette de la maison) et le lieu du conseil (les vigies du feu, les gardes, l'enclos des bêtes et les explorateurs, à la
 * norme de détail, sont dans `maquette/`) : fale fono rond de l'Antiquité, grande maison ouverte du conseil au pā, fale fono moderne
 * sous son dôme. Toutes en 2 × 2 : origine au centre du lot, façade vers +z, le lot va de -1 à 1. Paires et noms :
 * `src/civ-mahina/vague5.ts`
 */

const OIL = 0xd8b04a;

// ---------- Petites pièces de la vague ----------

/** Bannière aux couleurs du blason sur son mât, qui ondule */
function banner(F: Fr, u: number, w: number, h = 0.6, pole2 = P1.carved) {
  F.cyl(0.01, 0.012, h, 4, u, 0, w, pole2);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.35, 0.7);
  sw.box(0.02, 0.24, 0.08, 0.012, -0.25, 0.04, TEAM_BANNER); sw.box(0.022, 0.012, 0.08, 0.012, -0.03, 0.04, TEAM_B);
}

/** Mât et drapeau de l'île (à partir de la vapeur) */
function flag(F: Fr, u: number, w: number, h = 0.8, pole2 = P3.lime) {
  F.cyl(0.008, 0.011, h, 4, u, 0, w, pole2);
  F.sphere(0.014, u, h, w, OIL);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.5, 0.7);
  sw.box(0.18, 0.11, 0.004, 0.09, -0.11, 0, TEAM_FLAG);
}

/** Réverbère de l'âge de la vapeur : fût noir, lanterne qui luit la nuit, chapeau */
function gasLamp(F: Fr, u: number, w: number, h = 0.34) {
  F.cyl(0.006, 0.01, h, 4, u, 0, w, P2.lashBlack);
  F.box(0.034, 0.045, 0.034, u, h, w, LAMP, 0, true);
  F.add(new THREE.ConeGeometry(0.03, 0.025, 4), u, h + 0.058, w, P2.lashBlack, Math.PI / 4);
}

/** Lampadaire du Moderne : mât d'acier, tête plate */
function modernLamp(F: Fr, u: number, w: number, h = 0.36) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P4.steel);
  F.box(0.05, 0.014, 0.05, u, h, w, LAMP, 0, true);
}

/** Banc de bois peint ou de lattes, son dossier */
function seat(F: Fr, u: number, w: number, ry: number, c: number, len = 0.2) {
  const G = F.sub(u, 0, w, ry);
  G.box(len, 0.012, 0.05, 0, 0.035, 0, c);
  G.box(len, 0.04, 0.008, 0, 0.05, -0.024, c);
  for (const s of [-1, 1]) G.box(0.012, 0.035, 0.04, s * (len / 2 - 0.015), 0, 0, dark(c, 0.7));
}

// ---------- L'enclos des bêtes ----------

// ---------- La maison du chef ----------

/** Panneaux sculptés rouges (poupou) et panneaux tressés (tukutuku) en alternance, le long de l'axe local x */
function poupou(F: Fr, u: number, v: number, w: number, len: number, h: number, ry = 0) {
  const G = F.sub(u, v, w, ry), n = Math.max(2, Math.round(len / 0.08));
  for (let k = 0; k < n; k++) {
    const x = -len / 2 + (k + 0.5) * (len / n), red = k % 2 === 0;
    G.box(len / n - 0.006, h, 0.008, x, 0, 0, red ? PA.red : P0.tapa);
    if (red) { for (let j = 0; j < 2; j++) G.box(0.022, 0.03, 0.012, x, h * (0.26 + j * 0.42), 0.006, PA.redD); G.box(0.012, 0.004, 0.004, x, h * 0.32, 0.014, P1.nacre); }
    else for (let j = 0; j < 3; j++) G.box(len / n - 0.016, 0.006, 0.004, x, h * (0.2 + j * 0.3), 0.006, j % 2 ? P2.lashBlack : P0.tapaBrown);
  }
}

function manor2(F: Fr) {
  const seed = 5200, th = 0.08, th2 = 0.12;
  sand(F, seed, 5, 0.86);
  // la cour basse du chef sur sa terrasse, la clôture de poteaux sculptés reliés d'une corde devant ; au fond, la terrasse
  // haute où se dresse sa maison (pas la petite maison du pā : la plus grande, la plus haute et la plus sculptée)
  terrace(F, 0, -0.3, 1.86, 1.24, th, seed, true);
  for (let i = 0; i < 12; i++) { const x = -0.88 + i * 0.16; if (Math.abs(x) < 0.12) continue; F.cyl(0.011, 0.013, 0.16, 5, x, 0, 0.34, P1.carved); F.box(0.026, 0.03, 0.026, x, 0.16, 0.34, PA.red); }
  for (const s of [-1, 1]) F.rod(0.003, 0.76, s * 0.5, 0.12, 0.34, P0.sennit);
  const T = F.sub(0, th, 0);
  terrace(T, -0.1, -0.62, 1.24, 0.6, th2, seed + 1, true);
  const U = T.sub(0, th2, 0), hx = -0.1, hz = -0.64;
  // la grande maison : un pignon très large et très haut, le porche profond, les panneaux rouges sculptés et tressés
  const top = whare(U, hx, hz, { wd: 1.0, d: 0.56, h: 0.3, porch: 0.18 });
  const fw = hz - 0.28 + 0.38 + 0.006;
  poupou(U, hx - 0.39, 0.012, fw, 0.16, 0.26);
  poupou(U, hx + 0.035, 0.012, fw, 0.1, 0.26);
  poupou(U, hx + 0.395, 0.012, fw, 0.15, 0.26);
  for (const s of [-1, 1]) poupou(U, hx + s * 0.482, 0.012, hz + 0.28 - 0.09, 0.16, 0.26, s * -Math.PI / 2);
  // le grand poteau du faîte, sa tête ; le chef assis sous le porche et son bâton d'orateur
  U.cyl(0.012, 0.014, 0.16, 5, hx, top, hz - 0.18, PA.red);
  U.sphere(0.026, hx, top + 0.18, hz - 0.18, PA.redD, 1.2);
  U.fig(hx - 0.06, hz + 0.18, cloth(2, 1), 0, true);
  U.cyl(0.005, 0.005, 0.28, 3, hx - 0.01, 0, hz + 0.2, P1.carvedD);
  U.sphere(0.012, hx - 0.01, 0.29, hz + 0.2, PA.red);
  U.fig(hx + 0.14, hz + 0.18, cloth(2, 4), 0.2, true);
  // les marches de la terrasse haute entre deux torches ; le four qui fume derrière
  for (const s of [-1, 1]) torch(T, hx + s * 0.22, -0.28, 0.32);
  umu(T, 0.66, -0.72);
  // la cour basse : le pātaka sculpté (les réserves du chef), les femmes qui tressent sur les nattes, les présents
  pataka(T, 0.7, -0.14, -0.3, 1.35);
  for (let k = 0; k < 3; k++) T.box(0.03, 0.04, 0.03, 0.7, 0.04 + k * 0.06, -0.14 + 0.028, k % 2 ? PA.redD : PA.red);
  T.box(0.36, 0.004, 0.16, -0.5, 0.002, -0.08, P1.mat, 0.1);
  T.fig(-0.58, -0.06, cloth(2, 2), 0.3, true); T.fig(-0.42, -0.08, cloth(2, 3), -0.3, true);
  rolledMats(T, 0.3, -0.12, 0.3, 3);
  ipu(T, -0.82, -0.24, 4, seed);
  for (let k = 0; k < 4; k++) T.box(0.14, 0.03, 0.03, 0.34 + (k % 2) * 0.02, k * 0.03, 0.08, P0.postD, 0.1);
  // devant : le haut poteau sculpté (pou) et la bannière du chef, la pirogue du chef sur ses tréteaux, ceux qui apportent
  // des présents
  carvedPost(F, -0.78, 0.5, 0.86, 0.034);
  banner(F, 0.86, 0.36, 0.9);
  kumara(F, 0.5, 0.66, 4, 2, seed);
  canoeOnTrestles(F, -0.4, 0.7, 0.1, 0.44, P1.carved);
  F.box(0.014, 0.12, 0.02, -0.6, 0.06, 0.73, PA.red, 0.1, false, -0.3);
  for (const [x, z, r, k] of [[0.08, 0.6, Math.PI, 1], [0.18, 0.72, Math.PI * 0.9, 3]] as [number, number, number, number][]) { F.fig(x, z, cloth(2, k), r, false, 'run'); F.box(0.05, 0.03, 0.04, x, 0.16, z - 0.03, 0xb87a4a); }
  kid(F, 0.3, 0.46, cloth(2, 3), -1.2, 'run');
  dog(F, 0.0, 0.44, 0.4, 0xc8a070, true);
  F.palm(-0.92, -0.92, 0.8); F.palm(0.92, -0.9, 0.7);
  bush(F, 0.36, 0.92, 1); bush(F, -0.66, 0.92, 1, 0xf4f0e8);
}

function manor3(F: Fr, v: number) {
  // jamais rouille, la couleur des toits des maisons : vert ou bleu de nuit
  const seed = 5300, roof = [P3.paintGreen, P3.paintBlue, dark(P3.paintGreen, 0.82)][v % 3];
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // la maison du chef : un plan en U sur un grand paepae de basalte (pas le corps unique de la maison) ; deux ailes qui
  // avancent, une cour entre elles, et au milieu le pavillon d'entrée à étage, couronné de son toit arrondi et de son mât
  paepae(F, 0, -0.42, 1.5, 0.92, 0.07, seed, P1.coral, false);
  const G = F.sub(0, 0.07, -0.42);
  // le corps du fond
  G.box(0.78, 0.28, 0.3, 0, 0, -0.26, P3.lime);
  G.box(0.8, 0.026, 0.32, 0, 0, -0.26, P3.limeD);
  tapa(G, 0, 0.245, -0.108, 0.74, 0.024);
  ironRoof(G.sub(0, 0.28, -0.26), 0.5, 0.21, 0.22, roof);
  // les deux ailes, leurs toits arrondis tournés vers la cour, leurs fenêtres à volets
  for (const s of [-1, 1]) {
    const W = G.sub(s * 0.5, 0, -0.06, Math.PI / 2);
    W.box(0.68, 0.28, 0.28, 0, 0, 0, P3.lime);
    W.box(0.7, 0.026, 0.3, 0, 0, 0, P3.limeD);
    tapa(W, 0, 0.245, -s * 0.142, 0.64, 0.024, s > 0 ? Math.PI : 0);
    ironRoof(W.sub(0, 0.28, 0), 0.46, 0.2, 0.2, roof);
    for (const x of [-0.2, 0.0, 0.2]) {
      W.box(0.07, 0.12, 0.01, x, 0.08, -s * 0.141, P3.win, 0, true);
      for (const t of [-1, 1]) W.box(0.028, 0.12, 0.006, x + t * 0.05, 0.08, -s * 0.145, roof);
    }
    // le pignon de l'aile sur la façade : fenêtre et frise
    W.box(0.01, 0.12, 0.08, -0.341, 0.08, 0, P3.win, 0, true);
  }
  // la véranda entre les ailes, ses poteaux sculptés et son auvent de tôle
  G.box(0.72, 0.014, 0.2, 0, 0, -0.02, P0.post);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) carvedPost(G.sub(0, 0.014, 0), x, 0.07, 0.25, 0.009, false);
  G.add(new THREE.BoxGeometry(0.76, 0.01, 0.22).translate(0, 0, 0.11), 0, 0.265, -0.11, roof, 0, false, 0, 0.22);
  for (const x of [-0.3, 0.3]) { G.box(0.07, 0.12, 0.01, x, 0.08, -0.109, P3.win, 0, true); }
  G.fig(-0.22, 0.0, cloth(3, 1), 0, true, 'idle', 0.014);
  G.fig(0.24, -0.02, cloth(3, 2), -0.3, true, 'idle', 0.014);
  // le pavillon d'entrée à étage, au milieu : porte sculptée, balcon sur poteaux, fenêtres, toit arrondi, épi et drapeau
  const P = G.sub(0, 0, -0.1);
  P.box(0.24, 0.5, 0.22, 0, 0, 0, P3.lime);
  P.box(0.26, 0.02, 0.24, 0, 0.27, 0, P3.limeD);
  P.box(0.09, 0.18, 0.012, 0, 0, 0.11, P1.carvedD);
  P.box(0.11, 0.02, 0.014, 0, 0.18, 0.112, PA.red);
  for (const t of [-1, 1]) P.box(0.05, 0.12, 0.01, t * 0.065, 0.32, 0.111, P3.win, 0, true);
  P.box(0.3, 0.012, 0.1, 0, 0.28, 0.15, P0.post);
  for (let k = 0; k < 7; k++) P.box(0.006, 0.06, 0.006, -0.14 + k * 0.0467, 0.292, 0.196, P3.lime);
  P.box(0.3, 0.01, 0.01, 0, 0.35, 0.196, P3.limeD);
  ironRoof(P.sub(0, 0.5, 0), 0.03, 0.17, 0.2, roof);
  P.cyl(0.004, 0.006, 0.1, 4, 0, 0.7, 0, P2.lashBlack);
  P.sphere(0.014, 0, 0.8, 0, OIL);
  P.fig(0.06, 0.16, P3.lime, 0, false, 'idle', 0.292);
  // la cour entre les ailes : le dallage de corail, la citerne ronde de chaux, les massifs, le perron et ses vases
  G.box(0.62, 0.004, 0.3, 0, 0, 0.22, P1.coralD);
  G.cyl(0.06, 0.07, 0.05, 8, 0, 0, 0.24, P3.limeD); G.cyl(0.052, 0.052, 0.004, 8, 0, 0.05, 0.24, WATER);
  for (const s of [-1, 1]) { G.sphere(0.04, s * 0.2, 0.02, 0.24, 0x4f8a3e, 0.8); G.sphere(0.012, s * 0.2, 0.055, 0.25, s > 0 ? 0xd8484a : 0xf4f0e8); }
  for (let k = 0; k < 3; k++) F.box(0.3 - k * 0.03, 0.025 * (3 - k), 0.06, 0, 0, -0.42 + 0.46 + 0.03 + (2 - k) * 0.055, k % 2 ? P1.coral : P3.limeD);
  for (const s of [-1, 1]) { F.cyl(0.03, 0.022, 0.06, 6, s * 0.2, 0.07, 0.03, P3.lime); F.sphere(0.034, s * 0.2, 0.15, 0.03, 0xd8484a, 0.8); }
  // le jardin : la grille de chaux et de fer, la porte entre deux piliers et leurs réverbères, l'allée, les massifs
  for (let i = 0; i < 16; i++) { const x = -0.92 + i * 0.123; if (Math.abs(x) < 0.14) continue; F.box(i % 4 === 0 ? 0.04 : 0.012, i % 4 === 0 ? 0.14 : 0.1, i % 4 === 0 ? 0.04 : 0.012, x, 0, 0.94, i % 4 === 0 ? P3.lime : P2.lashBlack); }
  F.box(0.76, 0.01, 0.01, -0.54, 0.08, 0.94, P2.lashBlack); F.box(0.76, 0.01, 0.01, 0.54, 0.08, 0.94, P2.lashBlack);
  for (const s of [-1, 1]) { F.box(0.06, 0.2, 0.06, s * 0.14, 0, 0.94, P3.lime); gasLamp(F, s * 0.14, 0.94, 0.3); }
  F.box(0.2, 0.004, 0.42, 0, 0.012, 0.72, P1.coralD);
  flowerBed(F, -0.5, 0.62, 0.28, 0.1, seed, P3.limeD);
  flowerBed(F, 0.5, 0.62, 0.28, 0.1, seed + 1, P3.limeD);
  // les poteaux gardiens d'autrefois de part et d'autre de l'allée : le chef garde la mémoire des anciens
  for (const s of [-1, 1]) carvedPost(F, s * 0.2, 0.36, 0.4, 0.02);
  // la vie : la charrette de régimes, le visiteur, les enfants, le chien, le linge derrière
  const C = F.sub(0.56, 0, 0.3, -0.5);
  C.box(0.2, 0.05, 0.13, 0, 0.06, 0, P0.post);
  for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 8).rotateX(Math.PI / 2), 0, 0.055, s * 0.075, P0.postD);
  C.rod(0.005, 0.18, 0.17, 0.08, 0.045, P0.post); C.rod(0.005, 0.18, 0.17, 0.08, -0.045, P0.post);
  for (let k = 0; k < 3; k++) C.add(new THREE.CylinderGeometry(0.02, 0.026, 0.07, 6).rotateZ(Math.PI / 2), -0.05 + k * 0.05, 0.13, 0, 0x8fae4a);
  F.fig(0.1, 0.56, cloth(3, 3), Math.PI);
  dog(F, -0.1, 0.5, -0.6);
  for (const [x, z, h] of [[-0.92, -0.9, 0.82], [0.92, 0.2, 0.74]] as [number, number, number][]) F.palm(x, z, h);
  bush(F, -0.86, 0.76, 1.1);
}

/** Les côtes de bois lamellé qui enjambent un toit en coque (même profil que `hullRoof`), à chaque x de `xs` */
function hullRibs(G: Fr, u: number, v: number, w: number, xs: number[], R: number, H: number, c = P4.glulamD) {
  const prof = [[R, 0], [R * 0.9, H * 0.32], [R * 0.58, H * 0.73], [R * 0.2, H * 0.95], [0, H]];
  for (const x of xs) for (const t of [-1, 1]) for (let k = 0; k + 1 < prof.length; k++) {
    const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], dz = t * (r1 - r0), dy = y1 - y0, L = Math.hypot(dz, dy);
    G.add(new THREE.BoxGeometry(0.016, 0.012, L).translate(0, 0.008, L / 2), u + x, v + y0, w + t * (r0 + 0.004), c, 0, false, 0, Math.atan2(-dy, dz));
  }
}

/** Pavillon de la villa : murs de verre entre montants de bois, toit en coque, brise-soleil de lattes sur un flanc */
function pavilion(F: Fr, u: number, w: number, wd: number, d: number, h: number, roofC: number, edge: number, ribs: number) {
  const G = F.sub(u, 0, w);
  G.box(wd, h, d, 0, 0, 0, P4.glass, 0, true);
  const n = Math.max(3, Math.round(wd / 0.1));
  for (let k = 0; k <= n; k++) for (const t of [-1, 1]) G.box(0.014, h, 0.012, -wd / 2 + (k * wd) / n, 0, t * (d / 2 + 0.002), P4.glulamD);
  G.box(wd + 0.02, 0.02, d + 0.02, 0, 0, 0, P4.concreteD);
  for (let k = 0; k < 7; k++) G.box(0.008, h, 0.02, wd / 2 + 0.014, 0, -d / 2 + 0.04 + (k * (d - 0.08)) / 6, P4.glulam);
  const R = d / 2 + 0.08;
  hullRoof(G, 0, h, 0, Math.max(0.02, wd - d), R, 0.2, roofC, edge);
  if (ribs) hullRibs(G, 0, h, 0, Array.from({ length: ribs }, (_, i) => (i - (ribs - 1) / 2) * 0.16), R, 0.2);
}

function manor4(F: Fr) {
  const seed = 5400;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // la villa : trois pavillons sous leurs toits en coque, reliés par des terrasses de bois autour d'un bassin, l'un sur
  // pilotis au-dessus de l'eau (pas la résidence à un seul grand toit : c'est la maison)
  F.box(1.6, 0.02, 0.5, -0.1, 0.012, -0.44, P4.glulamD);
  for (let k = 0; k < 16; k++) F.box(0.004, 0.002, 0.5, -0.88 + k * 0.1, 0.032, -0.44, dark(P4.glulamD, 0.85));
  // le pavillon du séjour, le plus grand, sur son socle de basalte : la maison du chef garde la pierre des anciens
  F.box(0.86, 0.06, 0.46, -0.44, 0.032, -0.5, P0.basalt);
  for (let k = 0; k < 7; k++) F.box(0.11, 0.03, 0.006, -0.8 + k * 0.12, 0.045, -0.268, k % 2 ? P0.basaltL : dark(P0.basalt, 0.85));
  pavilion(F.sub(0, 0.092, 0), -0.44, -0.5, 0.8, 0.38, 0.3, P4.glulam, P4.glulamD, 4);
  pavilion(F.sub(0, 0.032, 0), 0.42, -0.6, 0.4, 0.28, 0.2, P4.concrete, P4.concreteD, 0);
  // le grand motif de tapa sur le mur plein du second pavillon
  const T = F.sub(0.42, 0.032, -0.6 + 0.145);
  T.box(0.3, 0.17, 0.006, 0, 0.02, 0, P0.tapa);
  for (let k = 0; k < 5; k++) for (const [yy, up] of [[0.07, true], [0.14, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.022, 3), -0.12 + k * 0.06, yy, 0.005, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le bassin, sa margelle, les coraux au fond ; le petit pavillon ouvert sur pilotis au bout du bassin
  F.box(0.86, 0.03, 0.46, -0.06, 0.012, 0.2, P4.concrete);
  F.box(0.8, 0.004, 0.4, -0.06, 0.04, 0.2, WATER);
  coralGarden(F.sub(0, 0.03, 0), -0.3, 0.22, 0.12, seed, 5);
  const S = F.sub(0.56, 0, 0.22);
  stilts(S, 0, 0, 0.1, 0.12, 0.1, P4.glulamD, 0.01, 2);
  S.box(0.34, 0.016, 0.28, 0, 0.1, 0, P4.glulam);
  for (const [a, b] of stadium(0.1, 0.12, 1)) S.cyl(0.009, 0.009, 0.18, 4, a, 0.116, b, P4.glulamD);
  hullRoof(S, 0, 0.296, 0, 0.1, 0.17, 0.14, P4.glulam, P4.glulamD);
  hammock(S.sub(0, 0.116, 0), 0, 0, 0, 0.2, 0xd8786c, false);
  // les terrasses de bois qui relient tout, les transats, le parasol
  F.box(0.2, 0.02, 0.36, -0.6, 0.012, -0.08, P4.glulamD);
  F.box(0.3, 0.02, 0.12, 0.3, 0.012, -0.12, P4.glulamD);
  for (const x of [-0.3, -0.12]) { F.box(0.06, 0.02, 0.15, x, 0.032, -0.08, P3.lime); F.add(new THREE.BoxGeometry(0.06, 0.006, 0.07), x, 0.06, -0.15, P3.lime, 0, false, 0, -0.6); }
  F.cyl(0.004, 0.004, 0.24, 4, 0.06, 0.03, -0.12, P4.steel);
  F.add(new THREE.ConeGeometry(0.14, 0.05, 8), 0.06, 0.27, -0.12, 0xd8786c);
  // le carport et ses panneaux solaires, la voiture, les vélos
  const C = F.sub(-0.64, 0, 0.66);
  for (const [a, b] of [[-0.18, -0.14], [0.18, -0.14], [-0.18, 0.14], [0.18, 0.14]] as [number, number][]) C.cyl(0.008, 0.008, 0.2, 4, a, 0, b, P4.steel);
  C.box(0.42, 0.014, 0.34, 0, 0.2, 0, P4.glulamD);
  for (let k = 0; k < 6; k++) C.box(0.016, 0.02, 0.36, -0.19 + k * 0.076, 0.214, 0, P4.glulam);
  { const [x, z] = F.at(-0.64, 0.66); K.solar(F.p, x, 0.236, z, 2, 0.16, 0.12); }
  car(F, -0.64, 0.66, Math.PI / 2, P3.paintBlue);
  bike(F, -0.3, 0.86, 0xd8786c, 0.2);
  // la famille : les enfants dans le bassin, la mère sur le transat, le père au four, le chien ; la pirogue, les planches
  F.fig(-0.1, 0.18, cloth(4, 2), 0.4, false, 'cheer', -0.03);
  F.fig(0.1, 0.26, cloth(4, 4), -2.0, false, 'idle', -0.03);
  F.fig(-0.3, -0.06, cloth(4, 1), Math.PI, true, 'idle', 0.03);
  umu(F, 0.84, -0.1);
  F.fig(0.74, -0.04, cloth(4, 3), 1.2);
  dog(F, 0.22, -0.02, 2.0, 0xc8a070, true);
  vaa(F, 0.3, 0.72, -0.2, 0.36, P3.paintRust);
  surfboards(F, 0.66, -0.94, 0, 3);
  // le jardin : frangipaniers, hibiscus, palmiers, lampadaires, la haie de cordylines du fond
  for (const [x, z, h] of [[-0.92, -0.92, 0.84], [0.92, -0.92, 0.76], [0.92, 0.6, 0.7], [-0.92, 0.2, 0.66]] as [number, number, number][]) F.palm(x, z, h);
  for (const [x, z, c] of [[-0.86, 0.5, 0xf4f0e8], [0.86, 0.32, 0xd8484a], [0.6, 0.6, 0xf0c848]] as [number, number, number][]) bush(F, x, z, 1.2, c);
  for (const x of [-0.2, 0.4]) modernLamp(F, x, 0.5, 0.3);
  for (let i = 0; i < 14; i++) F.add(new THREE.ConeGeometry(0.022, 0.08, 4), -0.86 + i * 0.13, 0.012, -0.96, i % 2 ? 0x6e2c3a : 0x4f8a3e, i);
  stonePath(F, [[-0.4, 0.94], [-0.36, 0.5], [-0.5, 0.06]], seed, P4.concreteD, 0.08);
}

// ---------- Les guetteurs ----------

// ---------- Le poste des gardes ----------

// ---------- La maison des explorateurs ----------

// ---------- Le lieu du conseil ----------

function senate1(F: Fr) {
  const seed = 5900;
  sand(F, seed, 5, 0.86);
  // le fale fono : la longue maison ovale du conseil, ouverte de tous côtés (pas le fare rond à murs de nattes : c'est la
  // maison), son grand toit de palmes sur une rangée de poteaux, sur sa plate-forme de corail à deux gradins. Chaque chef
  // s'assied à son poteau ; au milieu, le bol de kava
  paepae(F, 0, -0.34, 1.6, 1.0, 0.05, seed, P1.coral, true);
  paepae(F.sub(0, 0.05, 0), 0, -0.38, 1.36, 0.78, 0.04, seed + 1, P1.coral, false);
  const G = F.sub(0, 0.09, -0.38), m = 0.6;
  const ring = stadium(m, 0.34, 4);
  for (let k = 1; k < 3; k++) for (const t of [-1, 1]) ring.push([-m / 2 + (k * m) / 3, t * 0.34]);
  for (const [a, b] of ring) G.cyl(0.013, 0.015, 0.24, 5, a, 0, b, P1.carved);
  for (const x of [-0.2, 0.2]) G.cyl(0.02, 0.024, 0.56, 6, x, 0, 0, P1.carvedD);
  G.rod(0.012, 0.5, 0, 0.52, 0, P1.carvedD);
  fareRoof(G, 0, 0.24, 0, m, 0.46, 0.42, { segs: 5 });
  // les stores de nattes roulés sous l'égout, entre les poteaux
  for (const [a, b] of ring) G.add(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 5).rotateZ(Math.PI / 2), a, 0.2, b * 1.04, P1.mat, Math.abs(b) > 0.3 ? 0 : Math.PI / 2);
  // les chefs assis à leurs poteaux, tournés vers le milieu ; le bol de kava et celui qui le sert ; l'orateur debout
  G.box(0.86, 0.004, 0.5, 0, 0.002, 0, P1.mat);
  ring.forEach(([a, b], i) => { if (i % 2) return; const x = a * 0.86, z = b * 0.82; G.fig(x, z, cloth(1, i), Math.atan2(-x, -z), true); });
  kavaBowl(G, 0, 0.02, 0, 1);
  G.fig(0.0, 0.14, cloth(1, 1), Math.PI, true);
  G.fig(0.3, 0.2, cloth(1, 3), -2.4, false, 'cheer');
  G.cyl(0.005, 0.005, 0.32, 3, 0.35, 0, 0.2, P1.carvedD);
  // le malae devant : la place nue bordée de pierres blanches, où l'on se tient avant d'entrer ; les nattes fines pliées
  // qu'on offre ; les tambours
  for (let i = 0; i < 9; i++) F.box(0.05, 0.03, 0.04, -0.8 + i * 0.2, 0, 0.92, P1.coral);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.box(0.04, 0.03, 0.05, s * 0.82, 0, 0.32 + i * 0.2, P1.coral);
  for (let k = 0; k < 4; k++) F.box(0.12, 0.012, 0.08, -0.5 + (k % 2) * 0.02, k * 0.012, 0.56, k % 2 ? P1.mat : dark(P1.mat, 0.88));
  F.fig(-0.36, 0.62, cloth(1, 4), Math.PI, false, 'idle');
  F.fig(-0.22, 0.7, cloth(1, 2), Math.PI * 0.9, false, 'idle');
  F.fig(0.3, 0.6, cloth(1, 3), Math.PI, false, 'idle');
  for (const s of [-1, 1]) drum(F, s * 0.6, 0.3, 0.14);
  // les deux poteaux sculptés du chemin, les torches, l'offrande de cochon et de taros sur sa natte
  for (const s of [-1, 1]) { carvedPost(F, s * 0.18, 0.36, 0.62, 0.026); torch(F, s * 0.34, 0.3, 0.32); }
  F.box(0.22, 0.004, 0.14, 0.48, 0.004, 0.72, P1.mat);
  pig(F, 0.44, 0.72, 0.3, 0x3a2e2a);
  for (let k = 0; k < 4; k++) F.sphere(0.02, 0.54 + (k % 2) * 0.04, 0.02, 0.68 + Math.floor(k / 2) * 0.05, 0x8a6a5a, 1.2);
  // les grands arbres à pain derrière, les palmiers, la haie de cordylines, les enfants qui regardent de loin
  breadfruit(F, -0.88, -0.88, 0.5, 1); breadfruit(F, 0.88, -0.88, 0.48, 2);
  F.palm(-0.92, 0.3, 0.74); F.palm(0.92, 0.4, 0.66);
  for (let i = 0; i < 8; i++) F.add(new THREE.ConeGeometry(0.024, 0.08, 4), -0.9 + i * 0.05, 0, 0.66 - i * 0.02, i % 2 ? 0x6e2c3a : 0x4f8a3e, i);
  dog(F, -0.66, 0.84, 0.6, 0x8a6a4a, true);
  bush(F, 0.0, 0.98, 1, 0xf4f0e8);
}

/**
 * Long abri bas du conseil, sans murs : un seul pan de palmes en rangs de bottes, haut devant (côté place, +z local) et bas
 * derrière, les poteaux rouges sculptés devant, les poteaux bruns derrière, la planche de rive rouge et ses yeux de nacre
 */
function councilShed(F: Fr, u: number, w: number, ry: number, len: number, d: number, hF: number, hB: number, seed: number) {
  const G = F.sub(u, 0, w, ry), a = Math.atan2(hF - hB, d), L = Math.hypot(hF - hB, d), c = P0.thatch;
  const tints = [c, dark(c, 0.86), new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.45).getHex(), dark(c, 0.93)];
  const n = Math.max(2, Math.round(len / 0.26));
  for (let k = 0; k <= n; k++) {
    const x = -len / 2 + 0.03 + (k * (len - 0.06)) / n;
    G.box(0.026, hF, 0.024, x, 0, d / 2, PA.red);
    G.sphere(0.014, x, hF * 0.62, d / 2 + 0.012, PA.redD, 1.2);
    G.cyl(0.01, 0.012, hB, 5, x, 0, -d / 2, P1.carvedD);
  }
  G.add(new THREE.BoxGeometry(len + 0.08, 0.016, L + 0.06).rotateX(-a), 0, (hF + hB) / 2 + 0.01, 0, dark(c, 0.78));
  const ny = Math.cos(a), nz = -Math.sin(a), rows = 2;
  for (let j = 0; j < rows; j++) {
    const t = (j + 0.5) / rows, y = hB + t * (hF - hB) + 0.01, z = -d / 2 + t * d, off = 0.012 + j * 0.003;
    for (let x = -len / 2 - 0.04, i = 0; x < len / 2 + 0.03; i++) {
      const hh = (q: number) => hash2(i, j * 9 + q, seed), bw = Math.min(0.08 + hh(1) * 0.07, len / 2 + 0.04 - x);
      G.add(new THREE.BoxGeometry(bw - 0.005, 0.014, L / rows + 0.035).rotateX(-a), x + bw / 2, y + ny * off, z + nz * off, tints[Math.floor(hh(2) * tints.length)]);
      x += bw;
    }
  }
  // la planche de rive rouge sous l'égout, ses yeux de nacre ; les nattes fines au sol
  G.box(len + 0.08, 0.034, 0.012, 0, hF - 0.03, d / 2 + 0.032, PA.red);
  for (let k = 0; k < 5; k++) G.add(new THREE.CircleGeometry(0.006, 5), -len * 0.4 + k * len * 0.2, hF - 0.013, d / 2 + 0.04, P1.nacre);
  G.box(len - 0.04, 0.005, d - 0.02, 0, 0, 0, P1.mat);
}

function senate2(F: Fr) {
  const seed = 5910, th = 0.08;
  sand(F, seed, 6, 0.86);
  // la terrasse du conseil et sa palissade aux coins ; pas de maison : une place ouverte, le malae, entourée sur trois côtés
  // de longs abris bas sans murs où s'assoient les anciens. Au fond, la tribune de pierre des orateurs ; devant, le très
  // haut poteau sculpté aux bannières qu'on voit de loin
  terrace(F, 0, -0.3, 1.84, 1.3, th, seed, true);
  palisade(F, [[-0.95, -0.4], [-0.95, -0.95], [-0.4, -0.95]], 0.26, 0.11, 5);
  palisade(F, [[0.4, -0.95], [0.95, -0.95], [0.95, -0.4]], 0.26, 0.11, 5);
  const T = F.sub(0, th, 0);
  councilShed(T, 0, -0.74, 0, 1.36, 0.3, 0.3, 0.16, seed);
  for (const s of [-1, 1]) councilShed(T, s * 0.72, -0.18, -s * Math.PI / 2, 0.66, 0.28, 0.27, 0.15, seed + s);
  // le malae : terre battue claire bordée de pierres blanches
  T.box(0.96, 0.004, 0.7, 0, 0, -0.22, P0.sand);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; T.box(0.04, 0.022, 0.035, Math.cos(a) * 0.5, 0, -0.22 + Math.sin(a) * 0.37, P1.coral, a); }
  // la tribune des orateurs : deux gradins de basalte, les marches, le panneau sculpté derrière ; l'orateur debout, son bâton
  T.box(0.44, 0.08, 0.26, 0, 0, -0.44, P0.basalt);
  T.box(0.32, 0.06, 0.18, 0, 0.08, -0.47, P0.basaltL);
  T.box(0.16, 0.04, 0.06, 0, 0, -0.28, P0.basaltL);
  T.box(0.4, 0.024, 0.006, 0, 0.03, -0.308, PA.red);
  for (let k = 0; k < 5; k++) T.add(new THREE.CircleGeometry(0.006, 5), -0.16 + k * 0.08, 0.042, -0.304, P1.nacre);
  poupou(T, 0, 0.14, -0.55, 0.3, 0.22);
  T.fig(0, -0.45, cloth(2, 1), 0, false, 'cheer', 0.14);
  T.cyl(0.005, 0.005, 0.34, 3, 0.05, 0.14, -0.45, P1.carved);
  T.sphere(0.01, 0.05, 0.48, -0.45, PA.red);
  // les anciens assis sous les abris, tournés vers la tribune et la place ; le bol de kava et celui qui le sert
  const elders: [number, number][] = [[-0.4, -0.72], [0.4, -0.72], [-0.68, -0.34], [-0.68, -0.04], [0.68, -0.34], [0.68, -0.04]];
  elders.forEach(([x, z], i) => T.fig(x, z, cloth(2, i), Math.atan2(-x * 0.6, -0.22 - z + (z < -0.6 ? 0.3 : 0)), true));
  kavaBowl(T, 0.2, -0.16, 0, 1);
  T.fig(0.26, -0.08, cloth(2, 5), -2.4, true);
  // le haut poteau des ancêtres : figures empilées, la tête rouge, la vergue et ses deux bannières, les flammes de tapa
  const px = -0.62, pz = 0.16, ph = 1.42;
  carvedPost(T, px, pz, ph, 0.042);
  for (let k = 0; k < 3; k++) { T.sphere(0.05, px, 0.3 + k * 0.32, pz + 0.02, k % 2 ? PA.red : P1.carvedD, 0.9); for (const t of [-1, 1]) T.add(new THREE.CircleGeometry(0.008, 5), px + t * 0.018, 0.32 + k * 0.32, pz + 0.068, P1.nacre); }
  T.sphere(0.05, px, ph + 0.03, pz, PA.red, 1.3);
  T.box(0.4, 0.024, 0.024, px, ph - 0.2, pz, PA.redD);
  for (const t of [-1, 1]) {
    const [x, z] = T.at(px + t * 0.16, pz), sw = K.sway([x, T.y + ph - 0.21, z], [0, 1, 0], 0.35, 0.7);
    sw.box(0.1, 0.32, 0.012, 0, -0.33, 0, t < 0 ? TEAM_BANNER : P0.tapa);
    sw.box(0.102, 0.02, 0.014, 0, -0.06, 0, TEAM_B);
    sw.box(0.102, 0.016, 0.014, 0, -0.24, 0, P0.tapaBlack);
  }
  for (const t of [-1, 1]) { const [x, z] = T.at(px, pz + t * 0.03), sw = K.sway([x, T.y + ph + 0.04, z], [0, 1, 0], 0.5, 0.9); sw.box(0.012, 0.2, 0.03, 0, -0.2, 0, t < 0 ? PA.red : P0.tapa); }
  // de l'autre côté, la bannière du conseil, les tambours qui appellent, les torches de l'entrée
  banner(T, 0.64, 0.18, 0.9);
  for (const s of [-1, 1]) drum(T, s * 0.34, 0.2, 0.13);
  for (const s of [-1, 1]) torch(F, s * 0.2, 0.46, 0.32);
  // ceux qui montent au conseil, les présents de nattes, le chemin ; les palmiers, l'enfant, le chien
  stonePath(F, [[0.0, 0.96], [0.0, 0.4]], seed, P0.basaltL, 0.11);
  for (const [x, z, r, k] of [[-0.1, 0.64, Math.PI, 3], [0.1, 0.74, Math.PI, 4]] as [number, number, number, number][]) F.fig(x, z, cloth(2, k), r);
  for (let k = 0; k < 4; k++) F.box(0.12, 0.012, 0.08, 0.5 + (k % 2) * 0.02, k * 0.012, 0.62, k % 2 ? P1.mat : dark(P1.mat, 0.88));
  F.palm(-0.92, 0.9, 0.74); F.palm(0.92, 0.88, 0.66);
  kid(F, 0.74, 0.84, cloth(2, 3), -2.4, 'idle');
  dog(F, -0.3, 0.58, 0.6, 0xc8a070, true);
}

function senate4(F: Fr) {
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // le fale fono moderne, comme le Parlement d'Apia : la salle ovale vitrée, la colonnade blanche tout autour, le grand dôme
  // en coque de bardeaux de bois comme le toit d'un fale, la lanterne au sommet ; sur son socle de marches
  const y0 = 0.012;
  shell(F, 0, y0, -0.34, 0.24, [[0.7, 0], [0.7, 0.05]], P4.concreteD, { segs: 7, cap: 'top' });
  shell(F, 0, y0 + 0.05, -0.34, 0.24, [[0.62, 0], [0.62, 0.04]], P4.concrete, { segs: 7, cap: 'top' });
  const G = F.sub(0, y0 + 0.09, -0.34);
  shell(G, 0, 0, 0, 0.24, [[0.42, 0], [0.42, 0.28]], P4.glass, { segs: 6, glow: true });
  for (const [a, b] of stadium(0.24, 0.425, 6)) G.box(0.01, 0.28, 0.01, a, 0, b, P4.glulamD);
  for (const [a, b] of stadium(0.24, 0.55, 7)) { G.cyl(0.018, 0.02, 0.3, 6, a, 0, b, P4.concrete); G.cyl(0.026, 0.026, 0.02, 6, a, 0.28, b, P4.concreteD); }
  shell(G, 0, 0.3, 0, 0.24, [[0.6, 0], [0.6, 0.03]], P4.concreteD, { segs: 7 });
  const prof = [[0.64, 0], [0.56, 0.12], [0.42, 0.26], [0.24, 0.36], [0, 0.4]];
  shell(G, 0, 0.33, 0, 0.24, prof, P4.glulam, { segs: 7 });
  // les rangs de bardeaux du dôme, plus sombres
  for (let k = 1; k < prof.length - 1; k++) shell(G, 0, 0.33 + prof[k][1] - 0.012, 0, 0.24, [[prof[k][0] + 0.006, 0], [prof[k][0] - 0.01, 0.016]], dark(P4.glulam, 0.82), { segs: 7 });
  shell(G, 0, 0.33 + 0.06, 0, 0.24, [[0.61, 0], [0.59, 0.016]], dark(P4.glulam, 0.88), { segs: 7 });
  // la lanterne et sa flèche de lumière
  G.cyl(0.08, 0.09, 0.08, 8, 0, 0.72, 0, P4.glass, true);
  shell(G, 0, 0.8, 0, 0, [[0.11, 0], [0.06, 0.05], [0, 0.07]], P4.concrete, { segs: 4 });
  G.cyl(0.006, 0.01, 0.2, 4, 0, 0.86, 0, P4.steel);
  // l'entrée : l'escalier, les deux poteaux sculptés gardés de l'ancienne maison du conseil, le grand panneau de tapa
  for (let k = 0; k < 3; k++) F.box(0.42 - k * 0.06, 0.03 * (3 - k), 0.06, 0, y0, 0.36 + (2 - k) * 0.06 - 0.06, P4.concrete);
  for (const s of [-1, 1]) carvedPost(F.sub(0, y0, 0), s * 0.3, 0.42, 0.56, 0.026);
  const T = G.sub(0, 0, 0.43);
  T.box(0.22, 0.16, 0.006, 0, 0.06, 0, P0.tapa);
  for (let k = 0; k < 4; k++) for (const [yy, up] of [[0.1, true], [0.17, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.02, 3), -0.075 + k * 0.05, yy, 0.005, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le parvis : le bassin en croissant devant, la rangée des drapeaux, le dallage à motifs de tapa, les bancs, les lampadaires
  F.box(1.4, 0.004, 0.5, 0, y0, 0.66, P4.concreteD);
  for (let k = 0; k < 9; k++) F.add(new THREE.CircleGeometry(0.03, 3).rotateX(-Math.PI / 2), -0.56 + k * 0.14, y0 + 0.006, 0.58, k % 2 ? P0.tapaBrown : P0.tapaBlack, k % 2 ? 0 : Math.PI);
  for (const s of [-1, 1]) {
    F.box(0.4, 0.03, 0.2, s * 0.44, y0, 0.76, P4.concrete);
    F.box(0.36, 0.004, 0.16, s * 0.44, y0 + 0.03, 0.76, WATER);
    seat(F, s * 0.44, 0.94, Math.PI, P4.glulam);
    modernLamp(F, s * 0.72, 0.56, 0.34);
  }
  for (const x of [-0.24, 0, 0.24]) flag(F, x, 0.96, 0.7, P4.steel);
  // les élus et les visiteurs, le petit car, les palmiers dans leurs jardinières, les jardins de cordylines
  for (const [x, z, r, k] of [[-0.14, 0.5, 2.8, 1], [0.12, 0.54, -2.6, 2], [0.0, 0.66, 0.2, 3], [-0.5, 0.56, 1.2, 4], [0.56, 0.52, -1.0, 5]] as [number, number, number, number][]) F.fig(x, z, cloth(4, k), r);
  F.fig(0.1, 0.3, cloth(4, 0), Math.PI, false, 'idle', y0 + 0.05);
  car(F, 0.72, -0.86, 0, P3.paintBlue);
  for (const [x, z, h] of [[-0.9, -0.9, 0.8], [-0.9, 0.24, 0.72], [0.9, 0.24, 0.7], [0.9, -0.5, 0.76]] as [number, number, number][]) { F.cyl(0.06, 0.05, 0.05, 7, x, 0, z, P4.concreteD); F.palm(x, z, h); }
  for (let i = 0; i < 10; i++) F.add(new THREE.ConeGeometry(0.022, 0.08, 4), -0.86 + i * 0.05, 0, -0.62 + (i % 2) * 0.04, i % 2 ? 0x6e2c3a : 0x4f8a3e, i);
  bush(F, -0.7, 0.86, 1.1, 0xf4f0e8); bush(F, 0.7, 0.86, 1.1);
  bike(F, -0.36, 0.86, cloth(4, 2), 0.2);
  // (seconde passe) le petit fale du conseil d'autrefois, gardé au jardin, rond et ouvert sous son toit de palmes ; les
  // tentures de tapa entre les colonnes de la façade ; les élus qui discutent sur les marches
  const O = F.sub(-0.66, 0.012, -0.36);
  O.cyl(0.2, 0.22, 0.03, 9, 0, 0, 0, P1.coral);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; O.cyl(0.01, 0.012, 0.16, 5, Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15, P1.carved); }
  fareRoof(O, 0, 0.19, 0, 0, 0.21, 0.2, { segs: 4, fringe: false });
  O.fig(0.0, 0.0, cloth(4, 2), 0.4, true, 'idle', 0.03);
  for (const [a, b] of stadium(0.24, 0.55, 7)) if (b > 0.3) G.box(0.05, 0.18, 0.004, a * 0.93, 0.08, b * 0.93, (Math.round(a * 10) % 2) ? P0.tapaBrown : P0.tapa, Math.atan2(a, b));
  for (const [x, z, r] of [[-0.08, 0.4, 0.5], [0.06, 0.44, -2.4]] as [number, number, number][]) F.fig(x, z, cloth(4, x * 30), r, false, 'idle', y0 + 0.05);
}

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  if (size < 2) return false;
  switch (kind) {
    case 'manor':
      if (age < 2 || age > 4) return false;
      [manor2, (G: Fr) => manor3(G, o.v), manor4][age - 2](F);
      return true;
    case 'senate':
      if (age === 1) senate1(F);
      else if (age === 2) senate2(F);
      else if (age === 4) senate4(F);
      else return false;
      return true;
  }
  return false;
}
