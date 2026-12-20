import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, beam, mason, tiledRoof, lantern, brazier, CREW } from './maquette';

/**
 * Le rucher, façon maquette (chantier des bâtiments détaillés, 20 déc. 2026), âges 1 à 3 : le mur à ruches d'argile du jardin
 * antique (lanternes, lampes d'argile et brasero pour la nuit), l'abri à paniers de paille et la cabane du miel au Moyen Âge, les ruches à cadres et la miellerie de brique de l'âge
 * industriel. La Préhistoire et l'âge moderne gardent leur modèle (models.ts). Pas de dalle : les ruches sont dans le pré.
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

/** Version de loin : abri ou mur, maison, ruches en blocs, arbre (environ huit fois moins de triangles) */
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

/** Le rucher des âges 1 à 3 (la Préhistoire et les âges suivants gardent leur modèle) et sa version de loin si le kit la prend */
export function apiaryModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(3, Math.max(1, age)), vv = ((v % 3) + 3) % 3;
  if (a === 1) age1(p, K, vv); else if (a === 2) age2(p, K, vv); else age3(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
