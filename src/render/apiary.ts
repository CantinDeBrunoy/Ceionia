import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, quad, type ModelKit, PI } from './frame';
import { Lean, C, GRASS, GRASSD, LEAF, IRON, H, dk, slab, beam, mason, tiledRoof, lantern, brazier, blob, CREW } from './maquette';
import { folk } from './barber';
import { ground, tufts, tilted, backPlate, backWin } from './stable';
import { lampPost } from './police';
import { discWater } from './buildingWater';

/**
 * Le rucher, façon maquette (chantier des bâtiments détaillés, 20 et 24 déc. 2026), âges 1 à 5 : le mur à ruches d'argile du jardin
 * antique (lanternes, lampes d'argile et brasero pour la nuit), l'abri à paniers de paille et la cabane du miel au Moyen Âge, les ruches à cadres et la miellerie de brique de l'âge
 * industriel ; à l'époque moderne la miellerie, son pot géant et le village des ruches ; au futur le grand rayon dont chaque
 * alvéole a sa scène. La Préhistoire garde son modèle (models.ts). Pas de dalle : les ruches sont dans le pré.
 * Le fil des deux derniers âges : l'ours, qui fait la queue avec son pot vide, puis prend son bain de miel, la même dame derrière lui.
 * Une case : de -0,5 à 0,5, façade vers +z
 */
const HONEY = 0xe8a83a, WAX = 0xf2d27a, CLAY = 0xc9a77c, TERRA = 0xd9876c, VEIL = 0xeceae0, STONE = 0xcfcac2;
const FLOWERS = [0xf2e27a, 0xffffff, 0xd88ab8, 0xb9a6e6, 0xf29a6a];

/** Un essaim : abeilles qui tournent autour d'un point (jaune et noir), à la vitesse `speed` */
function swarm(K: ModelKit, x: number, y: number, z: number, n: number, r: number, speed: number, seed: number) {
  const b = K.turn([x, y, z], [0, 1, 0], speed);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39 + seed, d = r * (0.35 + H(i, seed) * 0.65), h = (H(i, seed + 1) - 0.5) * 0.1;
    b.box(0.012, 0.01, 0.01, Math.cos(a) * d, h, Math.sin(a) * d, 0xf0c040);
    b.box(0.004, 0.011, 0.011, Math.cos(a) * d, h, Math.sin(a) * d, 0x2a2018);
  }
}
/** Pré fleuri : touffes d'herbe et fleurs, en évitant le rectangle [x0, x1] × [z0, z1] (les ruches) */
function meadow(p: Parts, seed: number, n: number, avoid: [number, number, number, number][]) {
  for (let i = 0; i < n; i++) {
    const x = -0.44 + H(i, seed) * 0.88, z = -0.44 + H(i, seed + 1) * 0.88;
    if (avoid.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
    if (i % 3) { p.cone(0.01, 0.04, 4, x, 0.012, z, dk(GRASSD, 0.9 + H(i, seed + 2) * 0.2)); p.box(0.014, 0.012, 0.014, x, 0.05, z, FLOWERS[i % 5]); }
    else p.sphere(0.014 + H(i, seed + 3) * 0.01, x, 0.014, z, H(i, seed + 4) < 0.5 ? GRASS : GRASSD, 0, 0.7);
  }
}
/** Touffe de lavande : boule gris-vert, épis violets */
function lavender(p: Parts, x: number, z: number, r = 0.032) {
  p.sphere(r, x, 0.012 + r * 0.6, z, 0x8a9a6a, 0, 0.8);
  for (let k = 0; k < 5; k++) p.cone(0.006, 0.04, 4, x + Math.cos(k * 1.3) * r * 0.6, 0.012 + r * 1.1, z + Math.sin(k * 1.3) * r * 0.6, 0x9a7ad0);
}
/** Arbre fruitier en fleurs (pommier) ou olivier, tronc tordu et boules de feuillage */
function fruitTree(p: Parts, x: number, z: number, h: number, leaf: number, bloom: number | null, seed: number) {
  p.add(new THREE.CylinderGeometry(0.012, 0.02, h * 0.5, 5).translate(0, h * 0.25, 0), x, 0.012, z, C.darkwood, 0, false, 0.15);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + seed, d = i ? 0.05 : 0;
    p.add(new THREE.DodecahedronGeometry(0.05 + H(i, seed) * 0.02, 0), x + 0.03 + Math.cos(a) * d, 0.012 + h * 0.55 + H(i, seed + 1) * 0.05, z + Math.sin(a) * d, dk(leaf, 0.9 + H(i, seed + 2) * 0.15), i);
  }
  if (bloom != null) for (let i = 0; i < 10; i++) { const a = i * 2.2 + seed; p.box(0.012, 0.012, 0.012, x + 0.03 + Math.cos(a) * 0.075, 0.012 + h * 0.58 + H(i, seed + 3) * 0.07, z + Math.sin(a) * 0.065, bloom); }
}
/** Apiculteur : tenue claire, chapeau à large bord et voile */
function keeper(f: Fr, x: number, z: number, ry: number, body: number, arms: 'front' | 'one' | 'down' = 'front') {
  person(f, x, z, ry, body, { arms, hat: 'brim', hatColor: VEIL });
  const g = f.sub(x, z, ry);
  g.box(0.044, 0.04, 0.044, 0, 0.142, 0, VEIL);
}
/** Panier de paille tressée (ruche du Moyen Âge) : dôme cerclé de cordons, trou d'envol ; `cap` : chapeau de paille dessus */
function skep(p: Parts, x: number, y: number, z: number, r: number, ry = 0, cap = false) {
  p.add(new THREE.SphereGeometry(r, 8, 4, 0, PI * 2, 0, PI / 2).scale(1, 1.3, 1), x, y, z, C.thatch);
  for (const h of [0.3, 0.65]) p.add(new THREE.TorusGeometry(r * Math.sqrt(1 - h * h) + 0.002, 0.005, 3, 8).rotateX(PI / 2), x, y + h * r * 1.3, z, dk(C.thatch, 0.78));
  p.box(0.022, 0.012, 0.01, x + Math.sin(ry) * (r - 0.004), y, z + Math.cos(ry) * (r - 0.004), 0x2a2018, ry);
  if (cap) p.cone(r * 1.25, r * 0.9, 7, x, y + r * 1.1, z, dk(C.thatch, 0.92));
}
/** Ruche à cadres : pied, corps, deux hausses, toit à débord, planche d'envol ; tournée de `ry` (entrée vers +z local) */
function hive(p: Parts, x: number, z: number, body: number, ry: number, supers: number, roof = 0x9aa3ad) {
  const f = new Fr(p, x, z, ry), w = 0.105, d = 0.115;
  for (const u of [-0.04, 0.04]) f.box(0.014, 0.045, d - 0.01, u, 0, 0, C.darkwood);
  f.box(w, 0.065, d, 0, 0.045, 0, body);
  for (let k = 0; k < supers; k++) { f.box(w, 0.036, d, 0, 0.11 + k * 0.038, 0, dk(body, 0.93 - k * 0.03)); f.box(w + 0.002, 0.004, d + 0.002, 0, 0.108 + k * 0.038, 0, dk(body, 0.78)); }
  const top = 0.11 + supers * 0.038;
  f.box(w + 0.02, 0.016, d + 0.02, 0, top, 0, roof);
  f.box(0.06, 0.008, 0.006, 0, 0.05, d / 2 + 0.001, 0x2a2018);
  f.box(0.08, 0.006, 0.026, 0, 0.045, d / 2 + 0.013, C.wood);
  for (const s of [-1, 1]) f.box(0.006, 0.01, 0.026, s * (w / 2 + 0.002), 0.09, 0, dk(body, 0.7));
}

/**
 * Antiquité : le mur de terre crue percé de ruches d'argile couchées (trois rangs), sous un auvent de roseaux ; le jardin de
 * thym et de lavande, l'olivier, le bassin aux pierres où boivent les abeilles, la table du miel (rayons, pots, lampe à huile),
 * les amphores, l'apiculteur qui enfume les ruches et le porteur de jarre
 */
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 11, crew = CREW[1], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  for (let i = 0; i < 6; i++) p.cyl(0.05 + H(i, 3 + s0) * 0.04, 0.06 + H(i, 3 + s0) * 0.04, 0.003, 7, -0.3 + H(i, 4 + s0) * 0.6, 0.009, 0.0 + H(i, 5 + s0) * 0.3, dk(0xb39d7a, 0.95));
  meadow(p, 20 + s0, 70, [[-0.42, 0.42, -0.46, -0.16], [0.12, 0.44, -0.12, 0.22]]);
  // le mur à ruches : soubassement de pierre, terre crue en lits, ruches d'argile dont on voit le fond et le trou d'envol
  p.box(0.72, 0.04, 0.16, 0, 0.012, -0.33, STONE);
  p.box(0.7, 0.24, 0.14, 0, 0.052, -0.33, CLAY);
  for (let k = 0; k < 5; k++) p.box(0.702, 0.004, 0.142, 0, 0.07 + k * 0.05, -0.33, dk(CLAY, 0.86));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - (row % 2); i++) {
    const x = -0.24 + i * 0.12 + (row % 2) * 0.06, y = 0.1 + row * 0.075;
    p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 9).rotateX(PI / 2), x, y, -0.255, dk(TERRA, 0.95 + H(i, row) * 0.1));
    p.add(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 9).rotateX(PI / 2), x, y, -0.244, dk(TERRA, 0.8));
    p.box(0.012, 0.008, 0.004, x, y - 0.012, -0.241, 0x2a2018);
  }
  // l'auvent de roseaux sur quatre poteaux
  for (const x of [-0.38, 0.38]) for (const z of [-0.42, -0.2]) p.box(0.02, z < -0.3 ? 0.4 : 0.36, 0.02, x, 0.012, z, C.wood);
  p.add(new THREE.BoxGeometry(0.84, 0.02, 0.3), 0, 0.39, -0.31, C.thatch, 0, false, 0, 0.14);
  for (let k = 0; k < 6; k++) p.add(new THREE.BoxGeometry(0.84, 0.008, 0.014).translate(0, 0.014, -0.12 + k * 0.05), 0, 0.39, -0.31, dk(C.thatch, k % 2 ? 0.84 : 0.94), 0, false, 0, 0.14);
  lantern(p, 0.38, 0.36, -0.19); lantern(p, -0.38, 0.36, -0.19);
  // la nuit : deux lampes d'argile allumées sur le soubassement, de part et d'autre des ruches
  for (const x of [-0.31, 0.31]) { p.add(new THREE.SphereGeometry(0.018, 7, 4).scale(1.5, 0.6, 1), x, 0.058, -0.25, TERRA); p.cone(0.009, 0.028, 4, x + 0.02, 0.062, -0.25, 0xffb15c, true); }
  swarm(K, -0.08, 0.2, -0.18, 10, 0.16, 1.1, 1); swarm(K, 0.16, 0.16, -0.16, 8, 0.12, -0.9, 4);

  // l'apiculteur et son pot à fumée devant le mur ; le porteur de jarre
  keeper(f, 0.04, -0.12, PI, wear(0));
  p.cyl(0.018, 0.022, 0.03, 7, 0.0, 0.08, -0.06, TERRA); K.smoke(0.0, 0.12, -0.06, 0);
  person(f, -0.24, 0.12, 2.4, wear(1), { arms: 'up' });
  p.add(new THREE.SphereGeometry(0.024, 7, 5).scale(1, 1.3, 1), -0.24, 0.225, 0.12, 0xc87a54);

  // la table du miel : plateau sur tréteaux, rayons dorés, pots, lampe à huile ; amphores couchées et debout
  p.box(0.22, 0.012, 0.1, 0.28, 0.08, 0.05, C.wood);
  for (const d of [-0.09, 0.09]) p.box(0.012, 0.07, 0.08, 0.28 + d, 0.012, 0.05, C.darkwood);
  for (let k = 0; k < 3; k++) p.box(0.05, 0.008, 0.035, 0.22 + k * 0.045, 0.094, 0.04 + (k % 2) * 0.02, HONEY, (k - 1) * 0.3);
  for (let k = 0; k < 3; k++) { p.cyl(0.012, 0.014, 0.026, 7, 0.32 + k * 0.028, 0.092, 0.08, TERRA); p.cyl(0.011, 0.011, 0.004, 7, 0.32 + k * 0.028, 0.118, 0.08, WAX); }
  p.box(0.02, 0.008, 0.012, 0.36, 0.092, 0.03, TERRA); p.cone(0.007, 0.02, 4, 0.37, 0.1, 0.03, 0xffb15c, true);
  brazier(p, 0.26, 0.32);
  for (const [x, z, r] of [[0.4, 0.17, 0], [0.34, 0.2, 0.4]]) { p.add(new THREE.SphereGeometry(0.026, 7, 5).scale(1, 1.4, 1), x, 0.05, z, 0xc87a54, r); p.cyl(0.01, 0.014, 0.022, 6, x, 0.084, z, 0xc87a54); }
  p.add(new THREE.SphereGeometry(0.024, 7, 5).scale(1.4, 1, 1), 0.18, 0.034, 0.2, 0xc87a54, 0.6);

  // le jardin : l'olivier, thym et lavande en bordure, le bassin aux pierres, le panier
  fruitTree(p, -0.36, 0.28, 0.36, 0x8aa070, null, 9 + s0);
  for (const [x, z] of [[-0.1, 0.36], [0.02, 0.4], [0.14, 0.36], [-0.42, 0.04], [-0.4, -0.08]]) lavender(p, x, z, 0.028);
  p.cyl(0.05, 0.055, 0.03, 10, -0.12, 0.012, 0.18, STONE); p.cyl(0.043, 0.043, 0.003, 10, -0.12, 0.04, 0.18, 0x7aa8c0);
  for (let k = 0; k < 3; k++) p.sphere(0.008, -0.13 + k * 0.012, 0.044, 0.17 + (k % 2) * 0.014, 0x9d9890);
  p.cyl(0.03, 0.024, 0.03, 8, 0.4, 0.012, -0.08, 0xb8946a); for (let k = 0; k < 3; k++) p.box(0.02, 0.006, 0.014, 0.39 + k * 0.01, 0.044, -0.08, HONEY, k);
  // seconde passe : muret de pierres sèches aux angles de devant, banc de pierre, cyprès, chapeau de paille pendu au poteau
  for (const [x0, s] of [[-0.44, 1], [0.44, -1]]) for (let i = 0; i < 4; i++) p.box(0.05, 0.035 + H(i, 60) * 0.012, 0.04, x0 + s * (0.025 + i * 0.05), 0.012, 0.44, dk(STONE, 0.85 + H(i, s + 61) * 0.15), H(i, 62) * 0.3);
  p.box(0.12, 0.014, 0.04, 0.12, 0.045, 0.2, STONE); for (const d of [-0.045, 0.045]) p.box(0.02, 0.034, 0.034, 0.12 + d, 0.012, 0.2, dk(STONE, 0.85));
  p.cyl(0.01, 0.014, 0.05, 5, 0.42, 0.012, 0.32, C.darkwood); p.add(new THREE.ConeGeometry(0.035, 0.2, 7).translate(0, 0.1, 0), 0.42, 0.05, 0.32, 0x4f7a44);
  p.cyl(0.03, 0.03, 0.004, 9, -0.38, 0.24, -0.185, C.thatch); p.cyl(0.014, 0.016, 0.014, 7, -0.38, 0.244, -0.185, C.thatch);
}

/**
 * Moyen Âge : l'abri à ruches sous son toit de chaume, deux étagères de paniers de paille ; la cabane du miel en pierre (fenêtre,
 * porte, banc où l'on coule la cire en chandelles) ; deux paniers coiffés sur leurs pierres dans le pré, le pommier en fleurs,
 * la clôture de plessis ; l'apiculteur voilé qui porte un panier, le vannier qui en tresse un
 */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 11, crew = CREW[2], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const roofC = [C.thatch, dk(C.thatch, 0.85), 0x8a6a50][v];
  for (let i = 0; i < 5; i++) p.cyl(0.04 + H(i, 3 + s0) * 0.03, 0.05 + H(i, 3 + s0) * 0.03, 0.003, 7, -0.1 + H(i, 4 + s0) * 0.4, 0.009, -0.05 + H(i, 5 + s0) * 0.4, dk(0xb39d7a, 0.95));
  meadow(p, 30 + s0, 60, [[-0.44, 0.3, -0.46, -0.14], [-0.46, -0.1, -0.14, 0.2]]);
  // l'abri : quatre poteaux, mur de planches au fond, deux étagères, huit paniers ; toit de chaume
  const ax = 0.06, az = -0.33;
  for (const x of [ax - 0.24, ax + 0.24]) for (const z of [az - 0.1, az + 0.1]) p.box(0.022, 0.32, 0.022, x, 0.012, z, C.darkwood);
  for (let i = 0; i < 12; i++) p.box(0.04, 0.3, 0.008, ax - 0.22 + i * 0.04, 0.012, az - 0.108, dk(C.wood, 0.85 + H(i, 7) * 0.15));
  for (const y of [0.08, 0.2]) { p.box(0.5, 0.014, 0.12, ax, y, az, C.wood); for (let i = 0; i < 4; i++) skep(p, ax - 0.17 + i * 0.115, y + 0.014, az + 0.01, 0.042); }
  tiledRoof(p, ax, 0.332, az, 0.56, 0.24, 0.13, roofC, C.wood, 0, 4, 0.03);
  swarm(K, ax, 0.18, az + 0.16, 12, 0.18, 1.2, 2);
  // la cabane du miel : moellons, toit de chaume, porte, fenêtre allumée la nuit, banc et chandelles
  const hx = -0.3, hz = 0.02;
  p.box(0.22, 0.17, 0.2, hx, 0.012, hz, STONE);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) p.box(0.05, 0.034, 0.004, hx - 0.075 + i * 0.05 + (k % 2) * 0.025, 0.02 + k * 0.04, hz + 0.101, dk(STONE, 0.86 + H(i, k + 20) * 0.12));
  tiledRoof(p, hx, 0.182, hz, 0.24, 0.22, 0.11, roofC, STONE, PI / 2, 4, 0.025);
  p.box(0.06, 0.11, 0.006, hx + 0.112, 0.012, hz - 0.02, C.door, PI / 2);
  p.box(0.04, 0.035, 0.006, hx, 0.1, hz + 0.103, 0xf2d39a, 0, true); p.box(0.05, 0.008, 0.014, hx, 0.094, hz + 0.108, C.darkwood);
  lantern(p, hx + 0.12, 0.15, hz + 0.05);
  p.box(0.1, 0.01, 0.03, hx + 0.03, 0.045, hz + 0.13, C.wood); for (const s of [-1, 1]) p.box(0.01, 0.035, 0.026, hx + 0.03 + s * 0.04, 0.012, hz + 0.13, C.darkwood);
  for (let k = 0; k < 4; k++) p.cyl(0.005, 0.005, 0.03, 5, hx + 0.0 + k * 0.014, 0.055, hz + 0.13, WAX);
  // les paniers du pré, coiffés de leur chapeau de paille, sur des pierres plates
  for (const [x, z] of [[0.22, 0.08], [0.36, 0.18]]) { p.cyl(0.05, 0.055, 0.03, 7, x, 0.012, z, STONE); skep(p, x, 0.042, z, 0.045, 0, true); }
  swarm(K, 0.3, 0.14, 0.14, 8, 0.12, -1.0, 6);
  // le pommier en fleurs, la lavande, la clôture de plessis devant (un passage au milieu)
  fruitTree(p, 0.38, -0.08, 0.36, LEAF, 0xf6d6e0, 5 + s0);
  for (const [x, z] of [[-0.4, 0.24], [-0.31, 0.26], [0.12, 0.3]]) lavender(p, x, z);
  for (const [x0, x1] of [[-0.44, -0.08], [0.08, 0.44]]) {
    for (let k = 0; k <= 4; k++) p.box(0.014, 0.1, 0.014, x0 + ((x1 - x0) * k) / 4, 0.012, 0.42, C.darkwood);
    for (const y of [0.04, 0.07]) p.box(x1 - x0, 0.016, 0.01, (x0 + x1) / 2, y, 0.42, dk(0xb08a5a, y > 0.05 ? 0.9 : 1));
  }
  // l'apiculteur voilé qui porte un panier, le vannier assis qui en tresse un (son bras bat)
  keeper(f, 0.02, 0.18, PI * 0.85, wear(0));
  skep(p, 0.026, 0.11, 0.235, 0.034);
  p.box(0.06, 0.03, 0.05, -0.12, 0.012, 0.32, C.wood);
  mason(K, f, -0.12, 0.36, PI, wear(1), 0.3, -0.03, crew.hat, crew.hatColor);
  skep(p, -0.12, 0.012, 0.27, 0.03);
  for (let k = 0; k < 3; k++) p.add(new THREE.TorusGeometry(0.02, 0.005, 3, 8).rotateX(PI / 2), -0.04, 0.016 + k * 0.01, 0.36, dk(C.thatch, 0.9));
  // seconde passe : l'échelle contre l'abri, le seau d'eau, les pains de cire, un carré d'herbes, le chat sur le banc
  for (const s of [-1, 1]) beam(p, [ax + 0.3 + s * 0.02, 0.012, az + 0.13], [ax + 0.29 + s * 0.02, 0.3, az + 0.06], 0.007, C.wood);
  for (let k = 1; k <= 5; k++) p.box(0.04, 0.005, 0.005, ax + 0.3 - k * 0.0017, 0.012 + k * 0.05, az + 0.13 - k * 0.012, C.wood);
  p.cyl(0.02, 0.016, 0.03, 7, -0.16, 0.012, 0.06, C.wood); p.cyl(0.018, 0.018, 0.002, 7, -0.16, 0.04, 0.06, 0x7aa8c0);
  for (let k = 0; k < 3; k++) p.box(0.022, 0.014, 0.022, hx - 0.04 + k * 0.026, 0.055, hz + 0.14, WAX);
  p.box(0.12, 0.012, 0.08, -0.06, 0.012, -0.08, dk(0x8a6a4a, 0.9)); for (let i = 0; i < 6; i++) p.sphere(0.012, -0.1 + (i % 3) * 0.04, 0.03, -0.1 + Math.floor(i / 3) * 0.04, i % 2 ? 0x6a9a48 : 0x8ab86a, 0, 0.8);
  p.box(0.022, 0.014, 0.012, hx + 0.06, 0.056, hz + 0.13, 0x3a3a40); p.box(0.01, 0.01, 0.01, hx + 0.074, 0.068, hz + 0.13, 0x3a3a40);
}

/**
 * Âge industriel : la miellerie de brique (porte ouverte, fenêtres allumées, petite cheminée), sous l'auvent l'extracteur dont
 * la manivelle tourne et les tonneaux de miel ; deux rangs de ruches à cadres sur la pelouse, une ouverte, l'apiculteur et son
 * enfumoir ; tournesols contre la clôture blanche, la charrette à bras chargée de pots, le bec de gaz
 */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 11, crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  meadow(p, 40 + s0, 60, [[-0.46, 0.0, -0.46, -0.16], [-0.3, 0.42, -0.12, 0.3]]);
  for (let k = 0; k < 6; k++) p.box(0.05, 0.003, 0.04, -0.06 + k * 0.004, 0.012, -0.12 + k * 0.09, dk(0xb39d7a, 0.9), 0.2);
  // la miellerie : brique, chaînages, toit d'ardoise, cheminée qui fume, porte ouverte, fenêtres
  const mx = -0.24, mz = -0.32, mw = 0.4, md = 0.22;
  p.box(mw + 0.01, 0.02, md + 0.01, mx, 0.012, mz, C.darkstone);
  p.box(mw, 0.2, md, mx, 0.032, mz, C.darkbrick);
  const zf = mz + md / 2 + 0.003;
  for (const s of [-1, 1]) p.box(0.02, 0.2, 0.008, mx + s * (mw / 2 - 0.01), 0.032, zf, C.cream);
  p.box(mw, 0.012, 0.01, mx, 0.226, zf, C.cream);
  tiledRoof(p, mx, 0.232, mz, mw, md, 0.11, C.slate, C.darkbrick, 0, 5, 0.02);
  p.box(0.04, 0.12, 0.04, mx - 0.12, 0.28, mz - 0.04, dk(C.darkbrick, 0.9)); K.smoke(mx - 0.12, 0.4, mz - 0.04, 1);
  p.box(0.07, 0.13, 0.006, mx + 0.06, 0.032, zf + 0.001, 0x3a3028);
  p.box(0.07, 0.13, 0.006, mx + 0.1, 0.032, zf + 0.03, C.door, -1.2);
  for (const x of [mx - 0.12, mx - 0.03]) { p.box(0.05, 0.06, 0.006, x, 0.09, zf + 0.002, 0xffd890, 0, true); p.box(0.06, 0.01, 0.012, x, 0.085, zf + 0.006, C.cream); }
  p.box(0.16, 0.034, 0.006, mx - 0.07, 0.175, zf + 0.004, C.cream); p.add(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 6).rotateX(PI / 2), mx - 0.07, 0.192, zf + 0.009, HONEY);
  // l'auvent à droite : l'extracteur sur ses pieds, sa manivelle qui tourne ; tonneaux de miel et hausses empilées
  const ex = 0.12, ez = -0.33;
  for (const x of [-0.04, 0.3]) for (const z of [-0.42, -0.24]) p.box(0.012, 0.2, 0.012, x, 0.012, z, 0x4a4a52);
  p.add(new THREE.BoxGeometry(0.38, 0.008, 0.22), 0.13, 0.215, -0.33, 0x6a7480, 0, false, 0, -0.1);
  for (const [dx, dz] of [[-0.03, -0.03], [0.03, -0.03], [0, 0.03]]) p.box(0.008, 0.06, 0.008, ex + dx, 0.012, ez + dz, IRON);
  p.cyl(0.05, 0.05, 0.09, 12, ex, 0.07, ez, 0xc8ccd2); p.cyl(0.052, 0.052, 0.006, 12, ex, 0.16, ez, 0x9aa3ad);
  p.box(0.008, 0.008, 0.03, ex, 0.012 + 0.05, ez + 0.06, HONEY);
  const crank = K.turn([ex, 0.17, ez], [0, 1, 0], 0.6);
  crank.box(0.06, 0.008, 0.008, 0.03, 0, 0, IRON); crank.box(0.008, 0.03, 0.008, 0.06, 0.015, 0, C.darkwood);
  for (const [x, z] of [[0.24, -0.38], [0.24, -0.3]]) { p.cyl(0.03, 0.028, 0.07, 9, x, 0.012, z, 0xa8784a); for (const y of [0.03, 0.065]) p.cyl(0.031, 0.031, 0.005, 9, x, y, z, IRON); }
  for (let k = 0; k < 3; k++) p.box(0.1, 0.04, 0.11, 0.0, 0.012 + k * 0.042, -0.39, k % 2 ? C.white : dk(C.white, 0.92));
  person(f, 0.17, -0.26, PI * 0.7, wear(1), { arms: 'front', hat: crew.hat, hatColor: crew.hatColor });

  // les ruches à cadres en deux rangs, couleurs pastel ; une ouverte, sa hausse posée à côté
  const cols = [C.white, 0xf2e6b0, 0xcfe2f0, C.white, 0xd8ecd0, C.white];
  const spots: [number, number][] = [[-0.22, -0.02], [-0.02, -0.02], [0.18, -0.02], [-0.22, 0.2], [-0.02, 0.2], [0.18, 0.2]];
  spots.forEach(([x, z], i) => { if (i !== 4) hive(p, x, z, cols[(i + v) % 6], 0, i % 2 ? 2 : 1); });
  { const [x, z] = spots[4]; hive(p, x, z, cols[(4 + v) % 6], 0, 0, 0xd8d4c8); }
  p.box(0.105, 0.036, 0.115, 0.1, 0.012, 0.3, C.white, 0.3); p.box(0.125, 0.016, 0.135, -0.12, 0.012, 0.34, 0x9aa3ad, -0.2);
  keeper(f, -0.02, 0.34, PI, VEIL, 'front');
  p.box(0.05, 0.045, 0.006, -0.02, 0.105, 0.3, HONEY); p.box(0.056, 0.006, 0.008, -0.02, 0.152, 0.3, C.wood);
  p.cyl(0.014, 0.014, 0.04, 7, 0.07, 0.012, 0.36, C.metal); p.cone(0.014, 0.02, 7, 0.07, 0.052, 0.36, C.metal); K.smoke(0.07, 0.08, 0.36, 0);
  swarm(K, -0.02, 0.22, 0.09, 12, 0.22, 1.2, 3); swarm(K, 0.0, 0.2, 0.28, 8, 0.1, -1.4, 8);

  // tournesols contre la clôture blanche du fond à gauche, la charrette à bras et ses pots, le bec de gaz
  for (let i = 0; i < 7; i++) p.box(0.016, 0.12, 0.016, -0.44 + i * 0.07, 0.012, -0.46, C.white);
  for (const y of [0.05, 0.1]) p.box(0.44, 0.012, 0.01, -0.23, y, -0.46, C.white);
  for (const x of [0.35, 0.42]) { p.box(0.008, 0.24, 0.008, x, 0.012, -0.18, 0x6a9a4a); p.cyl(0.03, 0.03, 0.01, 9, x, 0.25, -0.17, 0xf2c84b, false); p.cyl(0.014, 0.014, 0.012, 7, x, 0.252, -0.166, 0x6a4a2e); }
  const hc = new Fr(p, 0.36, 0.12, -0.4);
  hc.box(0.12, 0.012, 0.09, 0, 0.05, 0, C.wood); for (const s of [-1, 1]) hc.box(0.12, 0.03, 0.006, 0, 0.062, s * 0.045, dk(C.wood, 0.85));
  for (let k = 0; k < 6; k++) { hc.cyl(0.012, 0.012, 0.026, 7, -0.035 + (k % 3) * 0.035, 0.062, -0.018 + Math.floor(k / 3) * 0.036, HONEY); hc.cyl(0.013, 0.013, 0.005, 7, -0.035 + (k % 3) * 0.035, 0.088, -0.018 + Math.floor(k / 3) * 0.036, C.white); }
  for (const s of [-1, 1]) { hc.add(new THREE.TorusGeometry(0.03, 0.005, 4, 10), -0.02, 0.03, s * 0.052, C.darkwood); hc.tube([0.06, 0.055, s * 0.03], [0.13, 0.035, s * 0.03], 0.004, C.darkwood); }
  p.cyl(0.008, 0.012, 0.25, 6, -0.42, 0.012, 0.4, 0x2e3a3a); p.box(0.03, 0.035, 0.03, -0.42, 0.26, 0.4, 0xffe0a0, 0, true); p.cone(0.024, 0.02, 4, -0.42, 0.295, 0.4, 0x2e3a3a);
  for (const [x, z] of [[-0.4, 0.06], [-0.42, 0.18], [0.42, 0.42]]) lavender(p, x, z);
  beam(p, [-0.38, 0.012, -0.14], [-0.38, 0.1, -0.14], 0.01, C.darkwood); p.box(0.06, 0.04, 0.008, -0.38, 0.09, -0.135, C.cream);
  // seconde passe : pots de miel au rebord des fenêtres, banc sous la fenêtre, arrosoir, cadres qui sèchent contre le mur
  for (let k = 0; k < 3; k++) p.cyl(0.008, 0.008, 0.016, 6, mx - 0.14 + k * 0.016, 0.091, zf + 0.012, HONEY);
  p.box(0.12, 0.01, 0.03, mx - 0.07, 0.04, zf + 0.03, C.wood); for (const d of [-0.05, 0.05]) p.box(0.01, 0.03, 0.026, mx - 0.07 + d, 0.012, zf + 0.03, C.darkwood);
  p.cyl(0.016, 0.018, 0.03, 7, -0.3, 0.012, 0.36, 0x6a8a6a); p.add(new THREE.CylinderGeometry(0.003, 0.004, 0.04, 4).rotateZ(-0.9), -0.28, 0.035, 0.36, 0x6a8a6a);
  for (let k = 0; k < 3; k++) { p.box(0.05, 0.06, 0.006, mx + 0.13 + k * 0.012, 0.03, zf + 0.012 + k * 0.006, C.wood, 0, false, 0.12); p.box(0.04, 0.05, 0.004, mx + 0.13 + k * 0.012, 0.035, zf + 0.016 + k * 0.006, HONEY, 0, false, 0.12); }
}

/** Version de loin des âges 1 à 3 : abri ou mur, maison, ruches en blocs, arbre (environ huit fois moins de triangles) */
function far(q: Parts, age: number, v: number) {
  if (age === 1) {
    q.box(0.7, 0.28, 0.14, 0, 0.012, -0.33, CLAY);
    q.add(new THREE.BoxGeometry(0.84, 0.02, 0.3), 0, 0.39, -0.31, C.thatch, 0, false, 0, 0.14);
    for (const x of [-0.38, 0.38]) q.box(0.02, 0.38, 0.02, x, 0.012, -0.2, C.wood);
    q.box(0.22, 0.08, 0.1, 0.28, 0.012, 0.05, C.wood);
    q.cyl(0.012, 0.02, 0.18, 4, -0.36, 0.012, 0.28, C.darkwood); q.sphere(0.09, -0.34, 0.25, 0.28, 0x8aa070);
  } else if (age === 2) {
    const roofC = [C.thatch, dk(C.thatch, 0.85), 0x8a6a50][v];
    q.box(0.5, 0.3, 0.2, 0.06, 0.012, -0.33, C.wood);
    q.gable(0.56, 0.13, 0.26, 0.06, 0.332, -0.33, roofC);
    for (let i = 0; i < 4; i++) q.cone(0.045, 0.06, 5, -0.11 + i * 0.115, 0.1, -0.24, C.thatch);
    q.box(0.22, 0.17, 0.2, -0.3, 0.012, 0.02, STONE); q.gable(0.24, 0.11, 0.24, -0.3, 0.182, 0.02, roofC, PI / 2);
    for (const [x, z] of [[0.22, 0.08], [0.36, 0.18]]) q.cone(0.055, 0.1, 5, x, 0.04, z, C.thatch);
    q.cyl(0.012, 0.02, 0.18, 4, 0.38, 0.012, -0.08, C.darkwood); q.sphere(0.09, 0.4, 0.25, -0.08, LEAF);
    q.box(0.88, 0.07, 0.012, 0, 0.012, 0.42, 0xb08a5a);
  } else {
    q.box(0.4, 0.22, 0.22, -0.24, 0.012, -0.32, C.darkbrick); q.gable(0.4, 0.11, 0.26, -0.24, 0.232, -0.32, C.slate);
    q.box(0.38, 0.008, 0.22, 0.13, 0.21, -0.33, 0x6a7480);
    for (const [x, z] of [[-0.22, -0.02], [-0.02, -0.02], [0.18, -0.02], [-0.22, 0.2], [-0.02, 0.2], [0.18, 0.2]]) q.box(0.12, 0.15, 0.13, x, 0.012, z, C.white);
    q.box(0.12, 0.08, 0.1, 0.36, 0.012, 0.12, HONEY);
  }
}

// ---------- Âges 4 et 5 (24 déc. 2026), en repère économe ----------

const FUR = 0x8f5c38, AMBER = 0xf0a428, INK = 0x2a231c, CREAMY = 0xf4f0e6, LIT = 0xffe2a0;

/**
 * Abeille tournée vers +z local, le corps centré en (x, y, z), longue de 0,1 × `k`. `neon` : une abeille-robot (visière et bout
 * des ailes en lumière) ; `lite` : la même en trois fois moins de triangles, pour les petites
 */
function bee(f0: Lean, x: number, y: number, z: number, ry: number, k: number, o: { neon?: number; lite?: boolean; body?: number; tilt?: number } = {}) {
  const c = o.body ?? 0xf6c23c, wing = o.neon ?? 0xe4f2f6;
  tilted(f0, x, y, z, ry, 0, (g) => {
    const s = (n: number) => n * k, a = o.tilt ?? 0, put = (geo: THREE.BufferGeometry, px: number, py: number, pz: number, col: number, glow: false | true | 'neon' = false, rz = 0, rx = 0) => { geo.scale(k, k, k); geo.rotateX(rx); if (rz) geo.rotateZ(rz); geo.translate(s(px), s(py), s(pz)); if (a) geo.rotateX(a); g.p.add(geo, 0, 0, 0, col, 0, glow); };
    if (o.lite) { put(new THREE.IcosahedronGeometry(0.03, 0).scale(1, 0.95, 1.35), 0, 0, 0, c); put(new THREE.CylinderGeometry(0.031, 0.031, 0.016, 6, 1, true).rotateX(PI / 2), 0, 0, -0.008, INK); put(new THREE.OctahedronGeometry(0.02), 0, 0.004, 0.042, o.neon ? CREAMY : INK); }
    else {
      for (const [z0, z1, r0, r1, col] of [[-0.062, -0.044, 0, 0.014, INK], [-0.044, -0.026, 0.014, 0.03, c], [-0.026, -0.01, 0.03, 0.036, INK], [-0.01, 0.008, 0.036, 0.036, c], [0.008, 0.022, 0.036, 0.031, INK], [0.022, 0.036, 0.031, 0.02, c]]) put(new THREE.CylinderGeometry(r1, r0, z1 - z0, 7, 1, true).rotateX(PI / 2), 0, 0, (z0 + z1) / 2, col);
      put(new THREE.IcosahedronGeometry(0.024, 0), 0, 0.004, 0.05, o.neon ? CREAMY : c); for (const e of [-1, 1]) { put(new THREE.BoxGeometry(0.01, 0.013, 0.01), e * 0.012, 0.01, 0.066, o.neon ?? INK, o.neon ? 'neon' : false); put(new THREE.CylinderGeometry(0.0025, 0.0025, 0.034, 3, 1, true), e * 0.012, 0.036, 0.058, INK, false, -e * 0.35, 0.4); }
    }
    for (const e of [-1, 1]) put(new THREE.OctahedronGeometry(0.036).scale(1, 0.12, 0.55), e * 0.032, 0.044, -0.002, wing, false, e * 0.5);
  });
}
/** Ours debout tourné vers +z local, haut de 0,24 × `k` ; `bath` : plongé jusqu'au ventre (y : la surface), les coudes sur le bord ; `L`, `R` : ses pattes */
function bear(f0: Lean, x: number, y: number, z: number, ry: number, k: number, o: { bath?: boolean; L?: [number, number, number]; R?: [number, number, number]; scarf?: number } = {}): Lean {
  const f = f0.sub(x, z, ry, k), t = y / k + (o.bath ? -0.04 : 0), D = dk(FUR, 0.82), TAN = 0xdcb486;
  if (!o.bath) for (const s of [-1, 1]) { f.wall(0.022, 0.026, 0.06, 6, s * 0.026, t, 0, D); f.shell('b', 0.036, 0.016, 0.05, s * 0.026, t, 0.012, D); }
  f.add(new THREE.IcosahedronGeometry(0.054, 1).scale(1, 1.2, 0.86), 0, t + 0.105, 0, FUR); f.ball(0.04, 0, t + 0.1, 0.018, TAN, false, 0.95, 1.2, 0.8);
  f.add(new THREE.IcosahedronGeometry(0.038, 1), 0, t + 0.195, 0.004, FUR); f.ball(0.018, 0, t + 0.186, 0.038, TAN); f.box(0.014, 0.01, 0.008, 0, t + 0.19, 0.052, INK);
  for (const s of [-1, 1]) { f.ball(0.0135, s * 0.028, t + 0.228, 0, D); f.box(0.007, 0.009, 0.006, s * 0.014, t + 0.202, 0.036, INK); const h = (s < 0 ? o.L : o.R) ?? [s * 0.07, t + 0.07, 0.01]; f.tube([s * 0.044, t + 0.14, 0], [h[0], h[1], h[2]], 0.0165, FUR, false, 6); f.ball(0.02, h[0], h[1], h[2], D); }
  if (!o.bath) f.ball(0.014, 0, t + 0.075, -0.05, D);
  if (o.scarf !== undefined) { f.wall(0.036, 0.04, 0.016, 8, 0, t + 0.152, 0.002, o.scarf); f.shell('b', 0.018, 0.05, 0.008, 0.02, t + 0.11, 0.05, dk(o.scarf, 0.85)); }
  return f;
}
/** Pot de miel plein : verre doré, couvercle ; sans son dessous */
function pot(f: Lean, x: number, y: number, z: number, k = 1, lid = 0xffffff, c = AMBER) { f.wall(0.013 * k, 0.012 * k, 0.024 * k, 6, x, y, z, c); f.cup(0.014 * k, 0.014 * k, 0.007 * k, 6, x, y + 0.024 * k, z, lid); }
/** Plaque en alvéole, plate en haut, tournée vers +z */
const hexPlate = (r: number, d = 0.008) => { const g = new THREE.CylinderGeometry(r, r, d, 6, 1, false, PI / 6).rotateX(PI / 2); g.setIndex(Array.from(g.index!.array).slice(0, 54)); return g; };
/** Bouchon de cire bombé d'une alvéole pleine, sans son fond */
const waxCap = (r: number) => { const g = new THREE.CylinderGeometry(r * 0.72, r, 0.012, 6, 1, false, PI / 6).rotateX(PI / 2); g.setIndex(Array.from(g.index!.array).slice(0, 54)); return g; };
/** Fleur des champs : une tige et sa tête */
function bloom(f: Lean, x: number, z: number, c: number, h = 0.05) { f.add(new THREE.ConeGeometry(0.008, h, 3, 1, true), x, h / 2, z, 0x6a9a48); f.add(new THREE.OctahedronGeometry(0.013).scale(1, 0.7, 1), x, h, z, c); }
/** Ruche de l'école, chacune déguisée en bâtiment ; l'entrée est vers +z local */
function funHive(f0: Lean, x: number, z: number, ry: number, kind: 'tour' | 'maison' | 'château' | 'chalet' | 'église', c: number) {
  const f = f0.sub(x, z, ry), w = 0.1, d = 0.1, n = kind === 'tour' ? 5 : 1; for (const s of [-1, 1]) f.shell('tb', 0.012, 0.03, d, s * 0.036, 0, 0, C.darkwood);
  f.box(w, 0.06, d, 0, 0.03, 0, c); f.plate(0.05, 0.009, 0.004, 0, 0.036, d / 2, INK); f.box(0.07, 0.005, 0.026, 0, 0.03, d / 2 + 0.012, C.wood);
  for (let k = 0; k < n; k++) f.shell('b', w - 0.002, 0.04, d - 0.002, 0, 0.093 + k * 0.043, 0, dk(c, k % 2 ? 1.12 : 0.88)); f.box(w + 0.004, 0.004, d + 0.004, 0, 0.09, 0, dk(c, 0.7));
  const T = 0.093 + n * 0.043;
  if (kind === 'tour') { for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) f.plate(0.013, 0.018, 0.004, -0.033 + i * 0.022, 0.104 + k * 0.043, d / 2, (i + k * 3) % 4 ? LIT : 0x4a6a7a, (i + k * 3) % 4 > 0); f.box(w + 0.016, 0.012, d + 0.016, 0, T, 0, 0x5a6470); f.box(0.03, 0.02, 0.03, -0.02, T + 0.012, -0.01, 0x9aa3ad); f.tube([0.025, T, 0], [0.025, T + 0.075, 0], 0.002, 0xd8dce0, false, 3); f.ball(0.006, 0.025, T + 0.078, 0, 0xff4a3a, true); }
  else if (kind === 'château') { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.wall(0.018, 0.018, T - 0.02, 6, a * 0.048, 0.03, b * 0.048, dk(c, 0.92)); f.wall(0, 0.024, 0.04, 6, a * 0.048, T + 0.01, b * 0.048, 0x6a7ab8); } f.plate(0.024, 0.032, 0.004, 0, 0.096, d / 2, 0x8a5a3a); f.tube([0, T - 0.01, 0], [0, T + 0.07, 0], 0.002, 0xd8dce0, false, 3); quad(f.p, f.w(0, T + 0.07, 0), f.w(0, T + 0.04, 0), f.w(0.036, T + 0.046, 0), f.w(0.036, T + 0.064, 0), 0xf2c23a, false, true); }
  else {
    const rc = kind === 'maison' ? 0xd2603a : kind === 'chalet' ? 0x7a5238 : 0x5a6a86, h = kind === 'chalet' ? 0.038 : 0.052; f.gable(w, h, d, 0, T, 0, c); for (const s of [-1, 1]) f.add(slab(0.14, 0.008, Math.hypot(0.07, h)).translate(0, 0, (s * Math.hypot(0.07, h)) / 2).rotateX(s * Math.atan2(h, 0.05)), 0, T + h + 0.004, 0, dk(rc, s > 0 ? 1 : 0.88));
    f.plate(0.022, 0.03, 0.004, -0.026, 0.094, d / 2, dk(rc, 0.8)); f.plate(0.024, 0.02, 0.004, 0.02, 0.102, d / 2, LIT, true);
    if (kind === 'maison') { f.shell('b', 0.016, 0.04, 0.016, 0.03, T + h * 0.5, -0.02, 0xb86a4a); for (let k = 0; k < 3; k++) f.ball(0.006, 0.011 + k * 0.009, 0.1, d / 2 + 0.005, [0xe85a7a, 0xffffff, 0xf2c23a][k]); }
    if (kind === 'chalet') for (let k = 0; k < 5; k++) f.plate(0.012, 0.016, 0.005, -0.04 + k * 0.02, 0.09, d / 2 + 0.004, 0xf4ead0);
    if (kind === 'église') { f.shell('b', 0.034, 0.1, 0.034, 0, T, 0.028, dk(c, 1.02)); f.wall(0, 0.028, 0.06, 4, 0, T + 0.1, 0.028, rc); f.plate(0.012, 0.02, 0.003, 0, T + 0.066, 0.045, INK); f.ball(0.006, 0, T + 0.165, 0.028, 0xf2c23a); }
  }
}

/** Époque moderne : la miellerie, sa chaîne de mise en pots et le pot géant où l'on vend le miel, même à un ours */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TRIM = [0xf2c23a, 0xe8705a, 0x5aa8d0][v], WOOD = [0xd0985c, 0xb8784a, 0x9a7050][v], STEEL = 0xb8c0c8, WHITE = 0xfaf8f2, ROOF = 0x4c5560;
  ground(f, 0.12, 0.03, 0.36, 0.17, 0xd4c09a, 91, 0.001, 22, 3); ground(f, -0.2, 0.12, 0.26, 0.16, 0xcdb88e, 92, 0.0015, 18, 3);
  // la miellerie : une pièce fermée à gauche, la salle des pots ouverte sur la rue
  const bx = -0.2, bz = -0.335, W = 0.5, D = 0.25, h = 0.268, zf = bz + D / 2;
  f.box(W + 0.02, 0.02, D + 0.02, bx, 0, bz, 0xb8b2a6); f.shell('b', W, h, 0.014, bx, 0.02, bz - D / 2 + 0.007, WHITE); f.shell('b', 0.014, h, D, bx + W / 2 - 0.007, 0.02, bz, WHITE); f.shell('b', 0.17, h, D, bx - W / 2 + 0.085, 0.02, bz, WHITE);
  f.plate(0.31, 0.225, 0.004, bx + 0.08, 0.02, bz - D / 2 + 0.014, LIT, true); f.box(0.33, 0.004, 0.2, bx + 0.08, 0.021, bz + 0.01, 0xd8d4ca); f.box(0.33, 0.03, 0.016, bx + 0.08, h - 0.01, zf - 0.008, WOOD);
  for (let k = 0; k < 8; k++) f.plate(0.012, h - 0.004, 0.007, bx - W / 2 + 0.012 + k * 0.021, 0.022, zf, k % 2 ? WOOD : dk(WOOD, 0.86)); f.plate(0.066, 0.13, 0.012, bx - 0.195, 0.02, zf, 0x4a5a5a); f.plate(0.05, 0.1, 0.014, bx - 0.195, 0.034, zf, LIT, true);
  for (let k = 0; k < 4; k++) f.add(new THREE.BoxGeometry(0.0235, 0.006, 0.07), bx - 0.23 + k * 0.0235, 0.172, zf + 0.034, k % 2 ? WHITE : TRIM, false, 0, 0.42);
  // la chaîne : tapis, pots, trémie d'où coule le miel, l'employée à la charlotte, la cuve d'acier au fond
  f.box(0.31, 0.012, 0.06, bx + 0.08, 0.075, zf - 0.04, 0x3a4248); f.shell('tb', 0.3, 0.055, 0.05, bx + 0.08, 0.02, zf - 0.04, STEEL); for (let k = 0; k < 7; k++) pot(f, bx - 0.05 + k * 0.043, 0.087, zf - 0.04, 1.05, k < 3 ? 0xf6d890 : WHITE, k < 2 ? 0xf0e4c4 : AMBER);
  f.wall(0.034, 0.012, 0.04, 8, bx + 0.035, 0.158, zf - 0.04, STEEL); f.wall(0.034, 0.034, 0.03, 8, bx + 0.035, 0.198, zf - 0.04, STEEL); f.wall(0.003, 0.003, 0.05, 4, bx + 0.035, 0.112, zf - 0.04, AMBER);
  folk(K, f, bx + 0.12, zf - 0.088, 0, WHITE, { y: 0.024, legs: WHITE, hat: 'helmet', hatColor: 0x9ad0e8, L: [-0.03, 0.1, 0.055], work: { s: 1, amp: 0.3, freq: 1.4, tool: (q, a) => pot(q, a[0], a[1], a[2] + 0.012, 0.9) }, R: [0.03, 0.1, 0.055] });
  f.wall(0.045, 0.045, 0.13, 9, bx - 0.02, 0.05, bz - 0.05, STEEL); f.wall(0.02, 0.045, 0.02, 9, bx - 0.02, 0.18, bz - 0.05, dk(STEEL, 1.08)); f.wall(0.046, 0.046, 0.008, 9, bx - 0.02, 0.12, bz - 0.05, AMBER);
  // le toit : un pré où poussent des fleurs, le panneau solaire ; les alvéoles dorées qui grimpent sur la façade
  f.box(W + 0.05, 0.022, D + 0.05, bx, 0.02 + h, bz, ROOF); f.shell('b', W + 0.02, 0.014, D + 0.02, bx, 0.042 + h, bz, 0x7fb052); const ry0 = 0.056 + h;
  for (let k = 0; k < 14; k++) f.add(new THREE.OctahedronGeometry(0.012 + H(k, 90) * 0.008).scale(1, 0.8, 1), bx - 0.22 + H(k, 91) * 0.46, ry0 + 0.004, bz - 0.11 + H(k, 92) * 0.23, [0xf2c84b, 0xffffff, 0xe88ab0, 0x94c264, 0x6a9a48][k % 5]);
  for (const x of [0.06, 0.17]) { f.add(new THREE.BoxGeometry(0.1, 0.006, 0.1), bx + x, ry0 + 0.036, bz - 0.04, 0x2a4a7a, false, 0, 0.42); for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.003, 0.007, 0.101), bx + x + s * 0.018, ry0 + 0.0375, bz - 0.04, 0x9ab8d0, false, 0, 0.42); f.shell('tb', 0.06, 0.045, 0.006, bx + x, ry0, bz - 0.075, STEEL); }
  [[0, 0], [0, 1], [1, 0], [1, 1], [0, 2], [2, 1], [1, 2], [0, 3], [2, 0], [1, 3]].forEach(([i, j], k) => f.add(hexPlate(0.0265, 0.012), bx - 0.125 + i * 0.041, 0.145 + (j + (i % 2) / 2) * 0.047, zf + 0.008, [AMBER, 0xf6cc5a, 0xe08a20][k % 3], k % 3 === 1));
  // la grosse abeille qui se balance sur son mât
  { const x = bx - 0.15, z = bz + 0.02, y = ry0 + 0.16; f.tube([x, ry0, z], [x, y - 0.03, z], 0.006, STEEL, false, 5); f.cup(0.03, 0.036, 0.012, 8, x, ry0, z, STEEL); const piv = f.w(x, y - 0.03, z); bee(f.on(K.sway(piv, [1, 0, 0], 0.13, 0.55), piv), x, y, z, 0.55, 1.75); }
  // le pot géant : verre doré, miel qui déborde, étiquette, la cuillère à miel plantée la tête en l'air
  const jx = 0.27, jz = -0.28, R = 0.155;
  f.cup(R + 0.02, R + 0.026, 0.02, 14, jx, 0, jz, 0xb8b2a6); f.wall(R, R - 0.012, 0.3, 14, jx, 0.02, jz, AMBER, true); f.wall(R - 0.024, R, 0.035, 14, jx, 0.32, jz, 0xf8d27a, true); f.wall(R - 0.018, R - 0.018, 0.022, 14, jx, 0.355, jz, 0xfbe6b4); f.add(new THREE.RingGeometry(R - 0.034, R - 0.018, 14).rotateX(-PI / 2), jx, 0.377, jz, 0xfbe6b4); f.add(new THREE.CircleGeometry(R - 0.032, 14).rotateX(-PI / 2), jx, 0.37, jz, 0xf6b93a, true);
  for (const y of [0.1, 0.21]) f.wall(R + 0.0015, R + 0.0005, 0.006, 14, jx, y, jz, dk(AMBER, 0.82));
  for (const [a, L] of [[0.8, 0.05], [1.02, 0.12], [1.32, 0.07], [-0.62, 0.1], [-0.95, 0.04], [2.6, 0.12], [-2.4, 0.08]]) { const at = (u: number, y: number): [number, number, number] => [jx + Math.sin(a) * u, y, jz + Math.cos(a) * u]; f.tube(at(R - 0.026, 0.38), at(R + 0.001, 0.32), 0.0125, 0xe89018, false, 5); f.tube(at(R + 0.001, 0.322), at(R - 0.002, 0.322 - L), 0.0125, 0xe89018, false, 5); f.ball(0.0155, ...at(R, 0.32 - L), 0xe89018); }
  { const g = f.sub(jx, jz, 0.02); g.shell('bd', 0.13, 0.092, 0.03, 0, 0.226, R - 0.008, WHITE); for (const y of [0.226, 0.31]) g.shell('bd', 0.132, 0.008, 0.032, 0, y, R - 0.008, TRIM); g.add(hexPlate(0.026), -0.03, 0.272, R + 0.01, AMBER); g.add(hexPlate(0.017), 0.028, 0.288, R + 0.01, 0xf6cc5a); g.add(hexPlate(0.017), 0.028, 0.257, R + 0.01, 0xe08a20); }
  { const t = (u: number): [number, number, number] => [jx - 0.03 + 0.09 * u, 0.34 + 0.24 * u, jz - 0.02 * u]; f.tube(t(0), t(0.7), 0.011, C.wood, false, 6); for (let k = 0; k < 5; k++) { const [x, y, z] = t(0.7 + k * 0.085); f.add(new THREE.CylinderGeometry([0.026, 0.034, 0.037, 0.034, 0.024][k], [0.026, 0.034, 0.037, 0.034, 0.024][k], 0.013, 9), x, y, z, k % 2 ? 0xe89018 : dk(C.wood, 1.1), false, -0.36); } const [x, y, z] = t(0.8); f.wall(0.004, 0.004, y - 0.37 - 0.02, 4, x + 0.022, 0.37, z, 0xf0a020); f.add(new THREE.ConeGeometry(0.03, 0.02, 8, 1, true), x + 0.022, 0.378, z, 0xe89018); }
  f.tube([bx + W / 2, 0.2, bz - 0.03], [jx - R + 0.01, 0.17, bz + 0.02], 0.011, STEEL, false, 6);
  // le guichet au pied du pot : la vendeuse, le comptoir, le store rayé, la pyramide de pots
  { const z = jz + R; f.plate(0.17, 0.17, 0.012, jx, 0.02, z - 0.012, 0x5a3a24); for (const s of [-1, 1]) f.shell('tb', 0.01, 0.18, 0.01, jx + s * 0.112, 0, z + 0.115, WHITE); for (let k = 0; k < 7; k++) f.add(new THREE.BoxGeometry(0.036, 0.007, 0.16), jx - 0.108 + k * 0.036, 0.202, z + 0.054, k % 2 ? WHITE : TRIM, false, 0, 0.26); for (let k = 0; k < 7; k++) f.plate(0.036, 0.02, 0.004, jx - 0.108 + k * 0.036, 0.16, z + 0.13, k % 2 ? WHITE : TRIM);
    f.shell('b', 0.23, 0.075, 0.045, jx, 0, z + 0.1, WOOD); f.box(0.246, 0.008, 0.06, jx, 0.075, z + 0.1, 0xf2e6cc); for (let k = 0; k < 3; k++) f.add(hexPlate(0.02), jx - 0.07 + k * 0.07, 0.038, z + 0.126, k === 1 ? 0xf6cc5a : AMBER);
    for (const [x, y] of [[0.05, 0], [0.079, 0], [0.108, 0], [0.0645, 0.031], [0.0935, 0.031], [0.079, 0.062]]) pot(f, jx + x - 0.005, 0.083 + y, z + 0.1, 1.05, TRIM); folk(K, f, jx - 0.03, z + 0.045, 0, TRIM, { legs: 0x4a4a52, apron: WHITE, long: true, hair: 0x7a3a22, L: [-0.045, 0.1, 0.05], R: [0.026, 0.115, 0.066] }); pot(f, jx - 0.004, 0.105, z + 0.112, 1.1); lantern(p, jx - 0.1, 0.185, z + 0.085); }
  // la file : la cliente, l'ours et son pot vide, la dame derrière lui qui regarde l'heure
  { const m = folk(K, f, jx - 0.03, 0.055, PI, 0x8a5ac8, { skirt: 0x5a3a8a, long: true, hair: 0x3a2a20, R: [0.03, 0.115, 0.05], L: [-0.05, 0.08, 0.012] }); m.wall(0.024, 0.018, 0.028, 7, -0.054, 0.05, 0.012, 0xc89a5a); }
  { const g = bear(f, 0.085, 0, 0.1, PI / 2 - 0.15, 0.98, { L: [-0.02, 0.115, 0.07], R: [0.022, 0.115, 0.07], scarf: 0xd2483a }); g.wall(0.022, 0.02, 0.034, 8, 0, 0.112, 0.082, 0xdcecf0); g.wall(0.023, 0.023, 0.006, 8, 0, 0.142, 0.082, 0x9ab0b8); }
  { const m = folk(K, f, -0.06, 0.12, PI / 2 - 0.1, 0xb86a8a, { skirt: 0x6a5a6a, hair: 0xe0dcd6, look: { amp: 0.25, freq: 0.6 }, L: [-0.012, 0.115, 0.045], R: [0.05, 0.072, 0.01] }); m.ball(0.015, 0, 0.187, -0.018, 0xe0dcd6); m.box(0.036, 0.03, 0.016, 0.054, 0.032, 0.01, 0x3a2a3a); m.box(0.01, 0.006, 0.01, -0.012, 0.122, 0.045, 0xf2c23a); }
  // la petite qui monte à l'échelle pour tremper son doigt
  { const a: [number, number, number] = [0.485, 0, -0.17], b: [number, number, number] = [0.428, 0.36, -0.24]; for (const s of [-1, 1]) f.tube([a[0] - s * 0.014, a[1], a[2] + s * 0.018], [b[0] - s * 0.014, b[1], b[2] + s * 0.018], 0.005, C.wood, false, 4); for (let k = 1; k < 8; k++) { const u = k / 8, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u; f.tube([x - 0.014, 0.36 * u, z + 0.018], [x + 0.014, 0.36 * u, z - 0.018], 0.004, C.wood, false, 3); } const q = f.sub(0.462, -0.19, -2.2, 0.76); folk(K, q, 0, 0, 0, 0xe85a4a, { y: 0.3, legs: 0x3a5a8a, hair: 0xd8a04a, long: true, L: [-0.03, 0.42, 0.05], R: [0.012, 0.5, 0.07] }); }
  // le village des ruches, peintes par l'école : la tour, la maison, le château, le chalet, l'église
  funHive(f, -0.42, -0.06, 0.25, 'tour', 0x6fb4dc); funHive(f, -0.43, 0.13, 0.4, 'maison', 0xf2c84b); funHive(f, -0.27, 0.23, 0.25, 'château', 0xf0a0b4); funHive(f, -0.42, 0.34, 0.5, 'chalet', 0x8ccaa0); funHive(f, -0.11, 0.33, 0.1, 'église', 0xf4f0e6);
  // l'apiculteur sur son escabeau, un rayon à la main ; l'enfumoir posé
  { const q = f.sub(-0.295, 0.02, -PI / 2 - 0.25); q.box(0.06, 0.006, 0.05, 0, 0.09, 0, WOOD); q.box(0.06, 0.006, 0.04, 0, 0.045, -0.034, WOOD); for (const s of [-1, 1]) { q.tube([s * 0.028, 0, -0.06], [s * 0.028, 0.092, 0], 0.004, STEEL, false, 3); q.tube([s * 0.028, 0, 0.04], [s * 0.028, 0.092, 0], 0.004, STEEL, false, 3); }
    const m = folk(K, q, 0, 0, 0, VEIL, { y: 0.096, legs: VEIL, hat: 'brim', hatColor: 0xf6e8b8, L: [-0.026, 0.2, 0.058], work: { s: 1, amp: 0.16, freq: 0.7, tool: (g, a) => { g.box(0.066, 0.05, 0.006, a[0] - 0.026, a[1] - 0.05, a[2] + 0.01, AMBER); g.box(0.078, 0.007, 0.009, a[0] - 0.026, a[1], a[2] + 0.01, C.wood); } }, R: [0.026, 0.2, 0.058] }); m.shell('b', 0.044, 0.036, 0.044, 0, 0.167, 0, 0xd8d4c4); }
  f.wall(0.015, 0.015, 0.034, 7, -0.2, 0, 0.09, STEEL); f.wall(0.004, 0.014, 0.02, 7, -0.2, 0.034, 0.09, STEEL); f.box(0.02, 0.026, 0.02, -0.22, 0.006, 0.096, 0x7a4a2e); { const [a, b, c] = f.w(-0.2, 0.06, 0.09); K.smoke(a, b, c, 0); }
  // l'homme à la barbe d'abeilles, raide comme un piquet, et son amie qui le photographie
  { const m = folk(K, f, 0.06, 0.4, 0.75, 0x4a8a7a, { legs: 0x4a4a5a, hair: 0x3a2a20, L: [-0.094, 0.13, 0.004], R: [0.094, 0.13, 0.004] }); m.ball(0.032, 0, 0.12, 0.018, 0x7a4e1c, false, 0.95, 1.35, 0.7); for (let k = 0; k < 16; k++) { const a = H(k, 95) * PI - PI / 2, y = 0.083 + H(k, 96) * 0.082, r = 0.03 * Math.sqrt(Math.max(0.15, 1 - ((y - 0.12) / 0.046) ** 2)); m.add(new THREE.OctahedronGeometry(0.0068).scale(1.3, 0.8, 1), Math.sin(a) * r, y, 0.02 + Math.cos(a) * r * 0.74, k % 3 ? 0xf6c23c : INK); } }
  { const m = folk(K, f, 0.22, 0.44, -PI / 2 - 0.15, 0xe88a3a, { legs: 0x3a5a8a, long: true, hair: 0x2a2024, L: [-0.018, 0.148, 0.055], R: [0.018, 0.148, 0.055] }); m.box(0.036, 0.022, 0.005, 0, 0.142, 0.064, 0x2a2a32); m.box(0.008, 0.008, 0.004, 0, 0.149, 0.068, 0xfff2c0, 'neon'); }
  // deux enfants déguisés en abeilles, qui courent les bras ouverts
  for (const [x, z, ry, ph] of [[0.4, 0.2, -0.5, 0], [0.42, 0.38, 0.1, 1.6]]) { const q = f.sub(x, z, ry, 0.74), draw = (g: Parts) => { const m = q.on(g, [0, 0, 0]); const n = folk({ ...K, fan: undefined }, m, 0, 0, 0, 0xf6c23c, { legs: INK, step: 0.026, hair: INK, L: [-0.09, 0.15, -0.01], R: [0.09, 0.15, -0.01] }); for (const y of [0.078, 0.112]) n.shell('tb', 0.058, 0.014, 0.038, 0, y, 0, INK); for (const s of [-1, 1]) { n.add(new THREE.OctahedronGeometry(0.044).scale(0.9, 1, 0.12), s * 0.034, 0.13, -0.03, 0xe4f2f6, false, s * -0.6); n.tube([s * 0.01, 0.18, 0], [s * 0.02, 0.212, 0.006], 0.0025, INK, false, 3); n.ball(0.007, s * 0.02, 0.214, 0.006, 0xf6c23c); } };
    if (K.fan) K.fan(draw, q.w(0, 0.02, 0), [Math.cos(ry), 0, -Math.sin(ry)], 0.12, 2.2, ph, 0.05); else draw(p); }
  // les fleurs, la lavande, l'abreuvoir aux cailloux, le réverbère ; la chaise devant la porte
  for (let k = 0; k < 26; k++) { const a = H(k, 97), side = k % 3; const [x, z] = side === 0 ? [-0.485 + a * 0.05, -0.18 + H(k, 98) * 0.64] : side === 1 ? [-0.46 + a * 0.92, 0.455 + H(k, 98) * 0.03] : [-0.36 + a * 0.32, 0.4 + H(k, 98) * 0.06]; bloom(f, x, z, FLOWERS[k % 5], 0.036 + H(k, 99) * 0.03); }
  for (const [x, z] of [[-0.47, -0.17], [0.475, -0.02], [0.47, 0.08]]) { f.ball(0.03, x, 0.018, z, 0x8a9a6a, false, 1, 0.8, 1); for (let k = 0; k < 5; k++) f.wall(0, 0.007, 0.05, 3, x + Math.cos(k * 1.3) * 0.018, 0.028, z + Math.sin(k * 1.3) * 0.018, 0x9a7ad8); }
  f.wall(0.044, 0.05, 0.03, 9, 0.26, 0, 0.27, STONE); f.add(new THREE.CircleGeometry(0.04, 9).rotateX(-PI / 2), 0.26, 0.018, 0.27, 0x3f7a88); p.water(discWater(0.041, 9, 0.02), f.X(0.26, 0.27), 0.012 + 0.024, f.Z(0.26, 0.27), 0x6ab4c8); for (let k = 0; k < 4; k++) f.ball(0.009, 0.245 + k * 0.011, 0.026, 0.262 + (k % 2) * 0.018, 0x9d9890); bee(f, 0.264, 0.045, 0.28, 2.2, 0.34, { lite: true });
  lampPost(f, -0.47, 0.455, 0.27, 0x4a545c); tufts(f, [[0.34, 0.46], [-0.02, 0.24], [-0.34, 0.46], [0.47, 0.47]]);
  // au dos : fenêtre haute, bidons de miel, la vigne vierge
  const zr = bz - D / 2; for (const x of [-0.12, 0.08]) backWin(f, bx + x, 0.13, zr, 0.07, 0.05, WOOD); for (let k = 0; k < 9; k++) backPlate(f, 0.012, h - 0.004, bx - W / 2 + 0.03 + k * 0.055, 0.022, zr, k % 2 ? WOOD : dk(WOOD, 0.86)); for (let k = 0; k < 3; k++) { f.wall(0.024, 0.024, 0.06, 8, bx - 0.06 + k * 0.054, 0, zr - 0.026, [AMBER, STEEL, TRIM][k]); f.add(new THREE.CircleGeometry(0.024, 8).rotateX(-PI / 2), bx - 0.06 + k * 0.054, 0.06, zr - 0.026, WHITE); }
  swarm(K, -0.36, 0.26, 0.09, 13, 0.2, 1.1, 5);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), TRIM = [0xf2c23a, 0xe8705a, 0x5aa8d0][v], WOOD = [0xd0985c, 0xb8784a, 0x9a7050][v], bx = -0.2, bz = -0.335;
  f.shell('b', 0.5, 0.268, 0.24, bx, 0.02, bz, 0xfaf8f2); f.box(0.54, 0.022, 0.3, bx, 0.288, bz, 0x4c5560); f.shell('b', 0.52, 0.014, 0.27, bx, 0.31, bz, 0x7fb052); f.plate(0.31, 0.22, 0.01, bx + 0.08, 0.03, bz + 0.12, LIT, true); f.plate(0.17, 0.25, 0.01, bx - 0.165, 0.02, bz + 0.12, WOOD); f.plate(0.31, 0.07, 0.02, bx + 0.08, 0.02, bz + 0.12, 0xb8c0c8); f.plate(0.12, 0.12, 0.014, bx - 0.09, 0.13, bz + 0.12, AMBER);
  for (const x of [0.06, 0.17]) f.add(new THREE.BoxGeometry(0.1, 0.006, 0.1), bx + x, 0.36, bz - 0.04, 0x2a4a7a, false, 0, 0.42); bee(f, bx - 0.15, 0.484, bz + 0.02, 0.55, 1.75, { lite: true }); f.shell('tb', 0.012, 0.13, 0.012, bx - 0.15, 0.324, bz + 0.02, 0xb8c0c8);
  f.wall(0.155, 0.143, 0.3, 10, 0.27, 0.02, -0.28, AMBER, true); f.wall(0.131, 0.155, 0.035, 10, 0.27, 0.32, -0.28, 0xf8d27a, true); f.add(new THREE.CircleGeometry(0.135, 10).rotateX(-PI / 2), 0.27, 0.36, -0.28, 0xf6b93a, true); f.plate(0.15, 0.09, 0.01, 0.27, 0.222, -0.13, 0xfaf8f2); f.tube([0.25, 0.34, -0.28], [0.3, 0.5, -0.29], 0.011, C.wood, false, 4); f.ball(0.04, 0.32, 0.55, -0.3, 0xe89018);
  f.add(new THREE.BoxGeometry(0.25, 0.007, 0.16), 0.27, 0.202, -0.07, TRIM, false, 0, 0.26); f.box(0.24, 0.083, 0.05, 0.27, 0, -0.025, WOOD);
  for (const [x, z, h, c, r] of [[-0.42, -0.06, 0.31, 0x6fb4dc, 0x5a6470], [-0.43, 0.13, 0.14, 0xf2c84b, 0xd2603a], [-0.27, 0.23, 0.14, 0xf0a0b4, 0x6a7ab8], [-0.42, 0.34, 0.14, 0x8ccaa0, 0x7a5238], [-0.11, 0.33, 0.14, 0xf4f0e6, 0x5a6a86]] as const) { f.box(0.1, h, 0.1, x, 0, z, c); f.cone(0.08, 0.05, 4, x, h, z, r); }
  blob(f, 0.24, 0.055, 0, 0x8a5ac8); f.box(0.1, 0.24, 0.09, 0.085, 0, 0.1, FUR); blob(f, -0.06, 0.12, 0, 0xb86a8a); blob(f, -0.295, 0.02, 0.09, VEIL); blob(f, 0.06, 0.4, 0, 0x4a8a7a); blob(f, 0.22, 0.44, 0, 0xe88a3a); for (const z of [0.2, 0.38]) f.box(0.1, 0.12, 0.05, 0.41, 0, z, 0xf6c23c);
}

/** Les colonnes du grand rayon : nombre d'alvéoles, de gauche à droite */
const COMB = [2, 4, 6, 8, 7, 5, 3], CR = 0.078, CH = CR * Math.sqrt(3), CD = 0.105;
/** Repère d'une colonne du rayon (courbé comme un écran autour de la place) et hauteur du centre de l'alvéole (i, j) */
const combAt = (f: Lean, i: number): Lean => { const a = (i - 3) * 0.17, r = 0.69; return f.sub(Math.sin(a) * r, -0.43 + r * (1 - Math.cos(a)), -a); };
const combY = (i: number, j: number) => 0.075 + j * CH + (i % 2 ? CH / 2 : 0);

/** Futur : le rayon géant. Une alvéole, une scène ; l'apiculteur dirige son essaim et l'ours, vieil habitué, prend un bain de miel */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0xff7ad0, 0x5ae0ff, 0x9aff6a][v], WAXC = [0xf4c85a, 0xf6dfa0, 0xeaa648][v], HULL = 0xf4f2ec, GREY = 0xa8b0b8, SOCKET = 0x2c3238;
  // la place : des dalles en alvéoles, trois cernées de lumière
  const hex = (r: number) => new THREE.CircleGeometry(r, 6).rotateX(-PI / 2);
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 4; j++) { const x = i * 0.135, z = -0.06 + j * 0.156 + (i % 2 ? 0.078 : 0); if (z > 0.46 || H(i + 9, j + 40) < 0.2) continue; f.add(hex(0.085), x, 0.001, z, dk([0xe8dcc0, 0xdccba4, 0xf0e8d6][(i + j + 9) % 3], 0.94 + H(i + 5, j) * 0.1)); if ((i * 2 + j * 3 + 12) % 7 === 0) f.add(new THREE.RingGeometry(0.076, 0.082, 6).rotateX(-PI / 2), x, 0.003, z, NEON, 'neon'); }
  // le rayon : parois de cire, fonds de miel qui luisent la nuit, quelques alvéoles habitées
  const LIVE = new Map<string, number>([['3,4', 0x9a4ab8], ['2,3', 0xff6ab0], ['4,3', 0x2a3a7a], ['1,1', 0xbfe8c0], ['5,2', 0xfff0d0], ['2,1', 0xc8ecf4], ['4,1', 0x2f5a6a], ['3,1', 0xffe6b0], ['3,6', 0x9adcf0]]);
  for (let i = 0; i < 7; i++) { const q = combAt(f, i); for (let j = 0; j < COMB[i]; j++) {
    const y = combY(i, j), live = LIVE.get(`${i},${j}`), n = COMB[i], edge = i === 0 || i === 6 || j >= n - 2 || j === 0 || j >= COMB[i - 1] - 1 || j >= COMB[i + 1] - 1, wax = dk(WAXC, 0.86 + (j / 8) * 0.2 + H(i, j + 50) * 0.08), r = CR * 0.86;
    q.add(new THREE.RingGeometry(r, CR * 1.01, 6), 0, y, CD, wax); if (edge) q.add(new THREE.CylinderGeometry(CR, CR, CD, 6, 1, true, PI / 6).rotateX(PI / 2), 0, y, CD / 2, dk(wax, 0.9));
    q.add(new THREE.CircleGeometry(CR * 1.03, 6).rotateY(PI), 0, y, 0, [0xe8a030, 0xf0b440, 0xd88c20][(i * 2 + j) % 3], (i + j) % 3 === 0);
    if (live === undefined) { const full = H(i + 3, j + 60) > 0.3; q.add(waxCap(r), 0, y, full ? CD - 0.012 : CD * 0.45, [0xf4a820, 0xffbe3c, 0xe89218][(i + j * 2) % 3], true); if (!full) q.add(new THREE.CylinderGeometry(r, r, CD * 0.6, 6, 1, true, PI / 6).rotateX(PI / 2).scale(-1, 1, 1), 0, y, CD * 0.7, dk(wax, 0.8)); }
    else { q.add(new THREE.CircleGeometry(r, 6), 0, y, 0.004, live, true); q.add(new THREE.CylinderGeometry(r, r, CD, 6, 1, true, PI / 6).rotateX(PI / 2).scale(-1, 1, 1), 0, y, CD / 2, dk(wax, 0.86)); }
  } }
  const room = (i: number, j: number, draw: (q: Lean, y: number) => void) => draw(combAt(f, i), combY(i, j) - CR * 0.74);
  // la reine sur son trône ; la danse des abeilles sous la boule à facettes ; la dormeuse ; le jardin ; le garde-manger
  room(3, 4, (q, y) => { q.box(0.05, 0.02, 0.04, 0, y, 0.05, 0xd2483a); q.box(0.05, 0.08, 0.01, 0, y, 0.026, 0xd2483a); bee(q, 0, y + 0.055, 0.056, 0, 0.72, { neon: NEON, tilt: -0.5 }); q.wall(0.017, 0.013, 0.014, 5, 0, y + 0.1, 0.066, 0xffd84a); });
  room(2, 3, (q, y) => { bee(q, -0.026, y + 0.034, 0.05, 0.6, 0.55, { lite: true, tilt: -0.7 }); bee(q, 0.03, y + 0.036, 0.055, -0.6, 0.55, { lite: true, tilt: -0.9 }); q.ball(0.015, 0, y + 0.1, 0.05, 0xf4f8ff, 'neon'); });
  room(4, 3, (q, y) => { q.box(0.09, 0.016, 0.05, 0, y, 0.055, HULL); q.box(0.026, 0.012, 0.04, -0.034, y + 0.016, 0.055, 0x9ad0f0); bee(q, 0.004, y + 0.034, 0.055, -PI / 2, 0.62, { lite: true }); q.box(0.05, 0.022, 0.054, 0.02, y + 0.016, 0.055, 0xd86a8a); for (let k = 0; k < 3; k++) q.plate(0.012 + k * 0.003, 0.004, 0.004, -0.03 + k * 0.016, y + 0.066 + k * 0.016, 0.06, 0xfff0a0, 'neon'); });
  room(1, 1, (q, y) => { q.box(0.09, 0.02, 0.05, 0, y, 0.06, 0x7a5a40); for (let k = 0; k < 6; k++) { const x = -0.038 + k * 0.015, h = 0.03 + H(k, 70) * 0.045; q.wall(0.002, 0.003, h, 3, x, y + 0.02, 0.06 + (k % 2) * 0.014, 0x4f9a4a); q.add(new THREE.OctahedronGeometry(0.0125), x, y + 0.02 + h, 0.06 + (k % 2) * 0.014, FLOWERS[k % 5]); } });
  room(5, 2, (q, y) => { for (const [d, n] of [[0, 4], [0.046, 4]]) { q.box(0.11 - (d ? 0 : 0.02), 0.005, 0.045, 0, y + d, 0.055, C.wood); for (let k = 0; k < n; k++) pot(q, -0.033 + k * 0.022, y + d + 0.005, 0.058, 0.82, k % 2 ? NEON : HULL); } });
  // la goûteuse à sa table, l'apiculteur aux manettes, le couvain dans ses berceaux, la lectrice tout en haut
  room(2, 1, (q, y) => { const g = q.sub(0, 0, 0, 0.56); folk(K, g, -0.03, 0.08, 0.4, 0x4a8ad8, { sit: true, y: (y + 0.03) / 0.56, legs: 0x3a3a4a, long: true, hair: 0xa0522d, R: [0.03, (y + 0.06) / 0.56, 0.05] }); q.box(0.03, 0.03, 0.03, -0.017, y, 0.045, HULL); q.box(0.036, 0.004, 0.034, 0.028, y + 0.038, 0.062, HULL); q.box(0.006, 0.038, 0.006, 0.028, y, 0.062, GREY); pot(q, 0.03, y + 0.042, 0.062, 0.8); });
  room(4, 1, (q, y) => { const g = q.sub(-0.02, 0.05, 0.35, 0.58); folk(K, g, 0, 0, 0, VEIL, { y: y / 0.58, legs: VEIL, hat: 'brim', hatColor: 0xf6e8b8, L: [-0.02, (y + 0.058) / 0.58, 0.05], R: [0.03, (y + 0.064) / 0.58, 0.05] }); q.box(0.07, 0.036, 0.02, 0.014, y, 0.086, SOCKET); for (let k = 0; k < 4; k++) q.box(0.008, 0.006, 0.008, -0.012 + k * 0.016, y + 0.036, 0.086, [NEON, 0xffd24a, 0x7aff9a, 0xff6a5a][k], 'neon'); });
  room(3, 1, (q, y) => { for (const [x, yy] of [[-0.028, 0.004], [0.028, 0.004], [0, 0.05]]) { q.add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 7, 1, true, PI / 2, PI).rotateX(PI / 2).rotateZ(PI), x, y + yy + 0.02, 0.06, 0x9ad0f0); q.add(new THREE.CapsuleGeometry(0.011, 0.018, 1, 5).rotateX(PI / 2), x, y + yy + 0.02, 0.06, 0xfdf6e6); for (const s of [-1, 1]) q.box(0.003, 0.004, 0.002, x + s * 0.005, y + yy + 0.021, 0.082, INK); } });
  room(3, 6, (q, y) => { bee(q, 0.01, y + 0.034, 0.06, -0.4, 0.6, { lite: true, tilt: -0.6 }); q.add(new THREE.BoxGeometry(0.03, 0.022, 0.004), -0.018, y + 0.04, 0.092, 0xd2483a, false, 0, -0.6, 0.4); });
  // les maçonnes : l'une pose l'alvéole de plus au sommet, l'autre arrive avec la suivante, la troisième livre un pot
  { const q = combAt(f, 3), y = combY(3, 7) + CH * 0.98; q.add(new THREE.RingGeometry(CR * 0.8, CR * 1.01, 6, 1, 0, PI * 1.35), 0, y, CD, dk(WAXC, 1.12)); q.add(new THREE.CylinderGeometry(CR, CR, CD, 5, 1, true, PI / 6, PI * 1.4).rotateX(PI / 2), 0, y, CD / 2, dk(WAXC, 1.02)); bee(q, 0.075, y + 0.09, CD, -1.9, 0.85, { neon: NEON }); }
  { const q = combAt(f, 5), y = combY(5, 4) + 0.3; bee(q, 0.02, y, 0.1, -1.2, 0.85, { neon: NEON }); q.add(new THREE.RingGeometry(0.03, 0.04, 6), 0.02, y - 0.075, 0.1, WAXC, true); q.add(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 6, 1, true, PI / 6).rotateX(PI / 2), 0.02, y - 0.075, 0.085, dk(WAXC, 0.9)); q.tube([0.02, y - 0.02, 0.09], [0.02, y - 0.04, 0.09], 0.003, SOCKET, false, 3); }
  // le bain de miel : la goulotte qui sort du rayon, la cuve, l'ours, sa serviette, son canard ; la dame de la file lui frotte le dos
  const tx = 0.29, tz = 0.11; { const q = combAt(f, 5), a = q.w(0, combY(5, 0) + 0.12, CD - 0.02); f.tube([a[0], a[1] - 0.012, a[2]], [tx + 0.03, 0.27, tz - 0.075], 0.0105, GREY, false, 6); f.wall(0.017, 0.017, 0.02, 7, tx + 0.03, 0.253, tz - 0.075, NEON, 'neon'); f.wall(0.0075, 0.01, 0.2, 5, tx + 0.03, 0.06, tz - 0.075, 0xf4a820, true); }
  f.wall(0.118, 0.1, 0.075, 14, tx, 0, tz, HULL); f.add(new THREE.RingGeometry(0.104, 0.118, 14).rotateX(-PI / 2), tx, 0.075, tz, HULL); f.wall(0.1, 0.104, 0.02, 14, tx, 0.056, tz, dk(HULL, 0.9)); f.wall(0.1125, 0.111, 0.008, 14, tx, 0.034, tz, NEON, 'neon'); f.add(new THREE.CircleGeometry(0.106, 14).rotateX(-PI / 2), tx, 0.062, tz, 0xf6ae2a, true); f.add(new THREE.RingGeometry(0.016, 0.026, 8).rotateX(-PI / 2), tx + 0.03, 0.064, tz - 0.075, 0xffd87a, true);
  { const g = bear(f, tx - 0.02, 0.062, tz - 0.01, 0.55, 0.95, { bath: true, L: [-0.105, 0.095, 0.02], R: [0.1, 0.095, 0.035] }), t = 0.062 / 0.95 - 0.04; g.box(0.056, 0.016, 0.04, 0, t + 0.226, 0.004, 0xfaf8f2); g.box(0.058, 0.005, 0.042, 0, t + 0.231, 0.004, NEON); g.box(0.034, 0.006, 0.004, 0, t + 0.2, 0.04, 0xb8e078); for (const [a, b] of [[-0.05, 0.03], [0.03, 0.07], [0.06, 0.0]]) g.ball(0.012, a, t + 0.05, b, 0xfff0c0); }
  f.ball(0.016, tx - 0.065, 0.074, tz + 0.05, 0xffe04a, false, 1.2, 0.8, 1); f.ball(0.01, tx - 0.056, 0.092, tz + 0.056, 0xffe04a); f.cone(0.004, 0.012, 3, tx - 0.05, 0.088, tz + 0.066, 0xf28a3c);
  { const m = folk(K, f, tx + 0.155, tz + 0.0, -PI / 2 + 0.15, 0xb86a8a, { skirt: 0x6a5a6a, hair: 0xe0dcd6, L: [-0.05, 0.1, 0.01], work: { s: 1, amp: 0.35, freq: 1.5, tool: (g, a) => { g.tube([a[0], a[1], a[2] - 0.01], [a[0], a[1] + 0.012, a[2] + 0.05], 0.004, C.wood, false, 4); g.box(0.024, 0.012, 0.03, a[0], a[1] + 0.004, a[2] + 0.06, 0xf6e6c0); } }, R: [0.026, 0.115, 0.05] }); m.ball(0.015, 0, 0.187, -0.018, 0xe0dcd6); m.box(0.03, 0.05, 0.02, -0.055, 0.05, 0.012, 0xfaf8f2); }
  // le chef d'orchestre sur son estrade ; au-dessus de lui, l'essaim qui dessine un cœur en tournant
  const ox = -0.2, oz = 0.17; f.add(new THREE.CylinderGeometry(0.075, 0.082, 0.03, 6, 1, true), ox, 0.015, oz, HULL); f.add(hex(0.075).rotateY(PI / 6), ox, 0.031, oz, 0xe8dcc0); f.add(new THREE.CylinderGeometry(0.081, 0.081, 0.006, 6, 1, true), ox, 0.016, oz, NEON, 'neon');
  { const m = folk(K, f, ox, oz, 0.45, 0x2a2a34, { y: 0.031, legs: 0x2a2a34, hat: 'brim', hatColor: 0xf6e8b8, L: [-0.075, 0.2, 0.03], work: { s: 1, amp: 0.4, freq: 1.6, axis: [0, 0, 1], tool: (g, a) => g.tube([a[0], a[1], a[2]], [a[0] + 0.02, a[1] + 0.055, a[2] + 0.02], 0.0025, 0xfaf8f2, 'neon', 3) }, R: [0.07, 0.19, 0.035] }); m.shell('b', 0.04, 0.032, 0.04, 0, 0.102 + 0.001, 0, 0xe8e4d6); m.plate(0.018, 0.05, 0.004, 0, 0.116, 0.018, 0xfaf8f2); for (const s of [-1, 1]) m.box(0.022, 0.06, 0.006, s * 0.014, 0.05, -0.022, 0x2a2a34); }
  { const c: [number, number, number] = [-0.3, 0.66, 0.02], piv = f.w(...c), q = K.turn(piv, [0, 1, 0], 0.32), N = 20; for (let k = 0; k < N; k++) { const t = (k / N) * PI * 2, x = 0.0098 * 16 * Math.sin(t) ** 3, y = 0.0098 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)), z = (k % 2 - 0.5) * 0.012; q.box(0.026, 0.017, 0.018, x, y, z, 0xf6c23c); q.box(0.009, 0.0185, 0.0195, x - 0.003, y - 0.0005, z, INK); q.add(new THREE.OctahedronGeometry(0.014).scale(0.7, 0.2, 1.5), x, y + 0.022, z, NEON, 0, 'neon'); } }
  // les fleurs géantes où les abeilles se posent, les ruches de toutes les couleurs devenues capsules
  for (const [x, z, h, c, k] of [[-0.42, 0.35, 0.25, 0xf48ac0, 1], [-0.29, 0.42, 0.15, 0x9a7ae8, 0.8], [-0.46, 0.2, 0.13, 0xfaf8f2, 0.7]]) { f.tube([x, 0, z], [x + 0.012, h, z], 0.007, 0x5a9a4a, false, 5); f.add(new THREE.OctahedronGeometry(0.04).scale(1, 0.25, 0.45), x + 0.035, h * 0.45, z, 0x6aae54, false, 0.5); for (let n = 0; n < 7; n++) { const a = (n / 7) * PI * 2; f.add(new THREE.OctahedronGeometry(0.036 * k).scale(1.15, 0.22, 0.62), x + 0.012 + Math.cos(a) * 0.045 * k, h + 0.008, z - Math.sin(a) * 0.045 * k, dk(c, n % 2 ? 0.92 : 1.04), false, 0.28, 0, a); } f.cup(0.022 * k, 0.026 * k, 0.014, 7, x + 0.012, h, z, 0xffd84a); f.wall(0.0275 * k, 0.0275 * k, 0.005, 7, x + 0.012, h + 0.002, z, NEON, 'neon'); }
  bee(f, -0.405, 0.315, 0.355, 0.9, 0.85, { neon: NEON, tilt: 0.25 });
  [[-0.46, 0.03, 0xf2c84b], [-0.43, -0.12, 0x6fb4dc], [0.18, 0.43, 0x8ccaa0], [0.32, 0.41, 0xf0a0b4]].forEach(([x, z, c], k) => { const g = f.sub(x, z, k < 2 ? 0.7 : -0.1); g.wall(0.008, 0.012, 0.04, 5, 0, 0, 0, GREY); g.wall(0.048, 0.034, 0.03, 8, 0, 0.036, 0, HULL); g.wall(0.0495, 0.0485, 0.006, 8, 0, 0.066, 0, NEON, 'neon'); g.wall(0.046, 0.048, 0.03, 8, 0, 0.072, 0, c); g.wall(0.026, 0.046, 0.026, 8, 0, 0.102, 0, dk(c, 1.08)); g.cup(0.012, 0.026, 0.012, 8, 0, 0.128, 0, HULL); g.plate(0.026, 0.01, 0.004, 0, 0.076, 0.046, INK); g.box(0.034, 0.004, 0.018, 0, 0.07, 0.056, HULL); });
  // la petite qui bat la mesure, son père et sa tartine tendue sous le pot
  { const q = f.sub(-0.1, 0.35, -0.6, 0.76); folk(K, q, 0, 0, 0, 0xe85a4a, { legs: 0x3a5a8a, hair: 0xd8a04a, long: true, L: [-0.05, 0.19, 0.03], R: [0.05, 0.19, 0.03] }); }
  { const m = folk(K, f, 0.0, 0.385, -0.5, 0x4aa08a, { legs: 0x4a4a5a, hair: 0x2a2024, R: [0.03, 0.115, 0.05] }); m.box(0.036, 0.007, 0.03, 0.03, 0.118, 0.06, 0xe0b070); m.box(0.03, 0.004, 0.024, 0.03, 0.125, 0.06, AMBER); }
  tufts(f, [[0.46, 0.34], [-0.13, 0.46], [0.47, -0.08], [-0.48, 0.44]], 0x7ab050);
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), NEON = [0xff7ad0, 0x5ae0ff, 0x9aff6a][v], WAXC = [0xf4c85a, 0xf6dfa0, 0xeaa648][v], HULL = 0xf4f2ec;
  for (let i = 0; i < 7; i++) { const g = combAt(f, i); for (let j = 0; j < COMB[i]; j++) { const y = combY(i, j); if (j === COMB[i] - 1 || i === 0 || i === 6) g.add(new THREE.CylinderGeometry(CR, CR, CD, 6, 1, true, PI / 6).rotateX(PI / 2), 0, y, CD / 2, dk(WAXC, 0.9)); g.add(new THREE.CircleGeometry(CR, 6), 0, y, CD - 0.004, dk(WAXC, 0.95)); g.add(new THREE.CircleGeometry(CR * 0.84, 6), 0, y, CD, [0xf4a820, 0xffbe3c, 0xe89218][(i + j * 2) % 3], true); g.add(new THREE.CircleGeometry(CR, 6).rotateY(PI), 0, y, 0, [0xe8a030, 0xf0b440, 0xd88c20][(i * 2 + j) % 3]); } }
  f.add(new THREE.CylinderGeometry(0.39, 0.4, 0.006, 6, 1), 0, 0.001, 0.1, 0xe4d6b6); f.wall(0.118, 0.1, 0.075, 9, 0.29, 0, 0.11, HULL); f.add(new THREE.CircleGeometry(0.112, 9).rotateX(-PI / 2), 0.29, 0.07, 0.11, 0xf6ae2a, true); f.box(0.09, 0.17, 0.08, 0.27, 0.06, 0.1, FUR); blob(f, 0.445, 0.11, 0, 0xb86a8a);
  f.cup(0.075, 0.082, 0.03, 6, -0.2, 0, 0.17, HULL); blob(f, -0.2, 0.17, 0.03, 0x2a2a34); f.add(new THREE.RingGeometry(0.1, 0.13, 6), -0.3, 0.67, 0.02, 0xf6c23c); f.add(new THREE.RingGeometry(0.1, 0.13, 6).rotateY(PI), -0.3, 0.67, 0.02, 0xf6c23c);
  for (const [x, z, h, c] of [[-0.42, 0.35, 0.25, 0xf48ac0], [-0.29, 0.42, 0.15, 0x9a7ae8], [-0.44, 0.2, 0.13, 0xfaf8f2]]) { f.shell('tb', 0.014, h, 0.014, x, 0, z, 0x5a9a4a); f.cup(0.07, 0.03, 0.02, 7, x, h, z, c); }
  for (const [x, z, c] of [[-0.45, 0.03, 0xf2c84b], [-0.43, -0.12, 0x6fb4dc], [0.18, 0.43, 0x8ccaa0], [0.32, 0.41, 0xf0a0b4]]) { f.wall(0.048, 0.03, 0.07, 6, x, 0, z, HULL); f.wall(0.02, 0.048, 0.06, 6, x, 0.07, z, c); f.wall(0.05, 0.05, 0.008, 6, x, 0.066, z, NEON, 'neon'); }
  blob(f, 0, 0.385, 0, 0x4aa08a); blob(f, -0.1, 0.35, 0, 0xe85a4a);
}

/** Le rucher des âges 1 à 5 (la Préhistoire garde son modèle) et sa version de loin si le kit la prend */
export function apiaryModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(5, Math.max(1, age)), vv = ((v % 3) + 3) % 3;
  [age1, age2, age3, age4, age5][a - 1](p, K, vv);
  if (!K.far) return;
  const q = K.far(); if (a === 4) far4(q, vv); else if (a === 5) far5(q, vv); else far(q, a, vv);
}
