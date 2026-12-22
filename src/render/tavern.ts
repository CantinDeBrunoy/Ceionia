import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, LEAF, IRON, H, dk, mason, tiledRoof, lantern, sitter, horse, barrel, dog } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * La taverne (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 3, 23 déc. 2026), âges 2 à 5, de -0,5 à 0,5,
 * façade vers +z. On y boit, on y chante et on y refait le monde : partout une terrasse pleine, quelqu'un qui sert et
 * quelqu'un qui trinque.
 * - Moyen Âge, la taverne : l'auberge à colombages à étage en encorbellement, son enseigne à la chope qui se balance (gardée
 *   de l'ancien modèle), l'appentis où le brasseur remue la cuve sur le feu, les tonneaux, la tablée qui trinque,
 *   l'aubergiste au pichet, la servante, le cheval du voyageur à la barre d'attache, son abreuvoir, le chien.
 * - Âge industriel, la brasserie : la maison de brique à toit d'ardoise et lucarnes, la devanture vitrée peinte et ses
 *   lettres d'or, le store rayé (gardé de l'ancien modèle), les guéridons de marbre, le garçon au tablier blanc, le haquet
 *   du brasseur et son cheval, le livreur qui fait rouler un fût vers la trappe de la cave, la colonne d'affiches, le
 *   réverbère à gaz.
 * - Époque moderne, le café : l'immeuble blanc au toit-terrasse, la vitrine et son comptoir à percolateur, l'enseigne au
 *   néon, les parasols et la guirlande de lampions (gardés de l'ancien modèle), l'ardoise du menu, le scooter et le vélo, le
 *   serveur au plateau.
 * - Âge futuriste, le bar à hologrammes : le pavillon courbe de verre et de blanc, le comptoir rond et son robot barman, la
 *   danseuse holographique qui tourne sur son socle, les tabourets suspendus à anneaux de lumière, la marmite qui fume (gardée
 *   de l'ancien modèle), le drone livreur, la terrasse du toit.
 */
const STONE = 0xb8ae9c, PLASTER = 0xf0e4c8, BEER = 0xe8b040, FOAM = 0xf8f4e8, PATH = 0xcdb08a, COBBLE = 0xa8a090;
const MUGS = [0xc8a070, 0x9a7a5a, 0xb8b0a0];

/** Fleurs en touffe (jardinière, massif) */
function flowers(f: Fr, x: number, y: number, z: number, n: number, w: number, seed: number) {
  const cols = [0xd84a3e, 0xf2c84b, 0xf2a6c8, 0xb07ad8, 0xffffff];
  for (let k = 0; k < n; k++) f.ball(0.014, x - w / 2 + (k + 0.5) * (w / n), y, z + (H(k, seed) - 0.5) * 0.012, cols[Math.floor(H(k, seed + 1) * 5)]);
}
/** Table à tréteaux et ses deux bancs, le long de x local */
function trestleTable(f: Fr, x: number, z: number, L: number) {
  f.box(L, 0.012, 0.09, x, 0.07, z, C.wood);
  for (const s of [-1, 1]) {
    f.box(0.012, 0.07, 0.07, x + s * (L / 2 - 0.03), 0, z, C.darkwood);
    f.box(L, 0.01, 0.035, x, 0.042, z + s * 0.085, C.darkwood);
    for (const d of [-1, 1]) f.box(0.01, 0.042, 0.03, x + d * (L / 2 - 0.03), 0, z + s * 0.085, C.darkwood);
  }
}
/** Chope (bière et mousse) posée sur une table */
function mug(f: Fr, x: number, y: number, z: number, c: number) {
  f.cyl(0.011, 0.011, 0.026, 6, x, y, z, c); f.cyl(0.009, 0.009, 0.004, 6, x, y + 0.026, z, FOAM);
}
/** Guéridon rond sur un pied (dessus, fût, pied) ; `top` : la couleur du plateau */
function bistro(f: Fr, x: number, z: number, top: number, foot: number, h = 0.07, r = 0.04) {
  f.cyl(r, r, 0.008, 10, x, h, z, top); f.cyl(0.005, 0.005, h, 5, x, 0, z, foot); f.cyl(0.02, 0.024, 0.006, 8, x, 0, z, foot);
}
/** Chaise (assise, dossier, pieds), tournée de ry : on s'y assoit vers +z local */
function chair(f: Fr, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry);
  g.box(0.04, 0.006, 0.04, 0, 0.045, 0, c); g.box(0.04, 0.05, 0.006, 0, 0.05, -0.018, c);
  for (const s of [-1, 1]) for (const d of [-1, 1]) g.box(0.005, 0.045, 0.005, s * 0.016, 0, d * 0.016, dk(c, 0.75));
}
/** Parasol : mât et toile à huit pans (deux couleurs) */
function parasol(f: Fr, x: number, z: number, h: number, r: number, a: number, b: number) {
  f.cyl(0.004, 0.004, h, 4, x, 0, z, 0xe8e4dc);
  for (let k = 0; k < 8; k++) {
    const g = new THREE.ConeGeometry(r, r * 0.35, 8, 1, true, (k * PI) / 4, PI / 4);
    f.add(g, x, h + r * 0.17, z, k % 2 ? a : b);
  }
}
/** Guirlande de lampions entre deux points (le fil, puis `n` lampions allumés la nuit) */
function garland(f: Fr, a: [number, number, number], b: [number, number, number], n: number, seed: number, sag = 0.04) {
  const cols = [0xff6a4a, 0xffd24a, 0x7ae0ff, 0xff8ad8, 0x9aff7a];
  let prev = a;
  for (let k = 1; k <= n + 1; k++) {
    const t = k / (n + 1), y = a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag;
    const pt: [number, number, number] = [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
    f.tube(prev, pt, 0.0015, 0x3a3a3a, false, 3);
    if (k <= n) f.ball(0.012, pt[0], pt[1] - 0.014, pt[2], cols[Math.floor(H(k, seed) * 5)], true);
    prev = pt;
  }
}

/** Moyen Âge : la taverne à colombages */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), ROOF = [0x8a5a44, 0x9a6a50, C.slate][v], SHUT = [0x3f6a4a, 0x8a3a34, 0x3a5a8a][v];
  // la terre battue de la terrasse, le chemin de cailloux vers la porte, quelques dalles
  f.box(0.62, 0.003, 0.36, -0.12, -0.009, 0.25, PATH);
  for (let k = 0; k < 7; k++) f.box(0.05 + H(k, 3) * 0.02, 0.006, 0.04, -0.02 + (H(k, 4) - 0.5) * 0.06, -0.007, 0.08 + k * 0.06, dk(COBBLE, 0.9 + H(k, 5) * 0.15));
  // l'auberge : rez-de-chaussée de pierre, étage en encorbellement, pans de bois
  const bx = -0.14, bz = -0.24, W = 0.6, D = 0.4;
  f.box(W, 0.2, D, bx, 0, bz, STONE);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.box(0.05 - (k % 2) * 0.015, 0.045, 0.006, bx + s * (W / 2 - 0.025 + (k % 2) * 0.008), 0.005 + k * 0.05, bz + D / 2 + 0.002, dk(STONE, 0.86));
  f.box(W + 0.02, 0.2, D + 0.04, bx, 0.2, bz + 0.02, PLASTER);
  for (let k = 0; k < 9; k++) f.box(0.02, 0.018, 0.04, bx - W / 2 + 0.03 + k * 0.068, 0.184, bz + D / 2 + 0.02, C.darkwood);
  const zf = bz + D / 2 + 0.042, xr = bx + W / 2 + 0.012;
  for (const y of [0.2, 0.385]) { f.box(W + 0.03, 0.018, 0.008, bx, y, zf, C.darkwood); f.box(0.008, 0.018, D + 0.05, xr, y, bz + 0.02, C.darkwood); }
  for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) f.box(0.016, 0.2, 0.008, bx + x, 0.2, zf, C.darkwood);
  for (const z of [-0.2, 0, 0.2]) f.box(0.008, 0.2, 0.016, xr, 0.2, bz + 0.02 + z, C.darkwood);
  for (const [x, s] of [[-0.225, 1], [0.225, -1]]) f.add(new THREE.BoxGeometry(0.012, 0.21, 0.006), bx + x, 0.3, zf, C.darkwood, false, s * 0.62);
  for (const z of [-0.1, 0.1]) f.add(new THREE.BoxGeometry(0.006, 0.21, 0.012), xr, 0.3, bz + 0.02 + z, C.darkwood, false, 0, z > 0 ? 0.62 : -0.62);
  tiledRoof(p, f.X(bx, bz + 0.02), 0.012 + 0.4, f.Z(bx, bz + 0.02), W + 0.08, D + 0.12, 0.26, ROOF, PLASTER, 0, 5);
  // la lucarne de l'étage des chambres, la cheminée qui fume
  f.box(0.1, 0.08, 0.1, bx + 0.12, 0.47, bz + 0.12, PLASTER); f.box(0.05, 0.05, 0.004, bx + 0.12, 0.48, bz + 0.172, 0xffd68a, true);
  f.gable(0.12, 0.05, 0.12, bx + 0.12, 0.55, bz + 0.12, ROOF);
  f.box(0.08, 0.36, 0.08, bx - 0.2, 0.36, bz - 0.06, STONE); f.box(0.1, 0.02, 0.1, bx - 0.2, 0.72, bz - 0.06, dk(STONE, 0.8));
  K.smoke(...f.w(bx - 0.2, 0.78, bz - 0.06), 0);
  // la porte cintrée et sa lanterne, les fenêtres du bas (vitraux allumés et volets), celles de l'étage et leurs jardinières
  const zd = bz + D / 2 + 0.002;
  f.box(0.1, 0.15, 0.006, 0, 0, zd, C.door); f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 8, 1, false, -PI / 2, PI).rotateX(PI / 2), 0, 0.162, zd, C.door);
  for (let k = 0; k < 5; k++) { const a = PI * (0.1 + k * 0.2); f.box(0.024, 0.022, 0.01, Math.cos(a) * 0.065, 0.15 + Math.sin(a) * 0.065, zd + 0.002, dk(STONE, 0.9)); }
  lantern(p, f.X(0.075, zd + 0.03), 0.012 + 0.2, f.Z(0.075, zd + 0.03));
  for (const x of [-0.36, -0.2]) {
    f.box(0.08, 0.09, 0.006, x, 0.06, zd, 0xffc870, true); f.box(0.004, 0.09, 0.008, x, 0.06, zd + 0.002, C.darkwood); f.box(0.08, 0.004, 0.008, x, 0.104, zd + 0.002, C.darkwood);
    for (const s of [-1, 1]) f.box(0.042, 0.095, 0.006, x + s * 0.064, 0.058, zd + 0.004, SHUT);
    f.box(0.1, 0.014, 0.02, x, 0.05, zd + 0.008, dk(STONE, 0.85));
  }
  for (const x of [-0.36, -0.14, 0.08]) {
    f.box(0.07, 0.08, 0.006, bx + x + 0.14, 0.26, zf + 0.004, x === -0.14 ? 0xffd68a : C.win, x === -0.14);
    f.box(0.004, 0.08, 0.008, bx + x + 0.14, 0.26, zf + 0.006, C.darkwood);
    f.box(0.09, 0.022, 0.03, bx + x + 0.14, 0.24, zf + 0.018, C.darkwood); flowers(f, bx + x + 0.14, 0.266, zf + 0.018, 4, 0.08, 7 + x * 10);
  }
  // l'enseigne à la chope pendue à sa potence, qui se balance
  f.box(0.012, 0.012, 0.16, 0.12, 0.36, zf + 0.08, IRON); f.add(new THREE.BoxGeometry(0.008, 0.08, 0.008), 0.12, 0.33, zf + 0.03, IRON, false, 0, 0.75);
  {
    const piv = f.w(0.12, 0.355, zf + 0.14), q = (K.swing ?? K.sway)(piv, [Math.cos(f.ry), 0, -Math.sin(f.ry)], 0.12, 0.7), g = f.on(q, piv);
    for (const s of [-1, 1]) g.box(0.003, 0.03, 0.003, 0.12, 0.325, zf + 0.14 + s * 0.04, IRON);
    g.box(0.012, 0.09, 0.11, 0.12, 0.235, zf + 0.14, [0x8a2a24, 0x2a4a6a, 0x3a5a2a][v]);
    g.box(0.016, 0.07, 0.09, 0.12, 0.245, zf + 0.14, dk(C.wood, 0.7));
    g.box(0.02, 0.045, 0.03, 0.12, 0.256, zf + 0.135, C.gold); g.box(0.02, 0.02, 0.008, 0.12, 0.268, zf + 0.16, C.gold);
  }
  // l'appentis du brasseur : mur, poteaux, toit à un pan ; la cuve de cuivre sur son feu, le brasseur qui remue
  const ax = 0.33;
  f.box(0.3, 0.3, 0.02, ax, 0, -0.43, PLASTER); f.box(0.02, 0.3, 0.36, 0.475, 0, -0.26, PLASTER);
  for (const x of [0.2, 0.465]) f.box(0.022, 0.24, 0.022, x, 0, -0.08, C.darkwood);
  f.box(0.3, 0.02, 0.022, ax, 0.24, -0.08, C.darkwood);
  f.add(new THREE.BoxGeometry(0.34, 0.016, 0.42), ax, 0.3, -0.25, ROOF, false, 0, -0.2);
  for (let k = 0; k < 5; k++) f.add(new THREE.BoxGeometry(0.34, 0.006, 0.07), ax, 0.315 - k * 0.012, -0.42 + k * 0.08, dk(ROOF, 0.88 + (k % 2) * 0.1), false, 0, -0.2);
  f.cyl(0.08, 0.085, 0.05, 8, ax - 0.03, 0, -0.26, STONE);
  f.box(0.05, 0.03, 0.004, ax - 0.03, 0.008, -0.178, 0xff8040, true);
  f.cyl(0.065, 0.05, 0.08, 10, ax - 0.03, 0.05, -0.26, 0xc87a4a); f.cyl(0.058, 0.058, 0.004, 10, ax - 0.03, 0.128, -0.26, 0xb88a3a);
  K.smoke(...f.w(ax - 0.03, 0.16, -0.26), 1);
  {
    // le brasseur et son fourquet : le bras qui remue bat la mesure (personnage animé du kit)
    mason(K, f, ax + 0.08, -0.2, -PI / 2 - 0.4, 0xd8c8a8, 0.3, 0, 'none');
  }
  // les tonneaux : deux couchés sur leur chantier, un debout, la pile contre l'appentis
  for (const z of [-0.36, -0.29]) { f.box(0.012, 0.02, 0.012, 0.36, 0, z, C.darkwood); f.box(0.012, 0.02, 0.012, 0.44, 0, z, C.darkwood); }
  barrel(f, 0.4, 0.02, -0.325, 0.032, 0.1, 0x9a6a44, true);
  barrel(f, 0.42, 0, 0.0, 0.04, 0.1); barrel(f, 0.33, 0, 0.03, 0.04, 0.1, 0x8a5a3a);
  barrel(f, 0.375, 0.1, 0.015, 0.034, 0.08, 0xa87a50);
  // la terrasse : la tablée sous la fenêtre, les buveurs qui trinquent, les chopes
  trestleTable(f, -0.26, 0.2, 0.28);
  sitter(K, f, -0.34, 0.115, 0, 0x8a3a3a, { y: 0.052, table: true, legs: 0x4a3426 });
  sitter(K, f, -0.2, 0.115, 0, 0x5a7a3a, { y: 0.052, toast: 0.2, legs: 0x5a4a3a, mug: MUGS[v] });
  sitter(K, f, -0.3, 0.29, PI, 0x3a5a7a, { y: 0.052, toast: 1.6, hat: 'brim', hatColor: 0x6a4a2a, mug: MUGS[(v + 1) % 3] });
  sitter(K, f, -0.16, 0.29, PI, 0xb87a3a, { y: 0.052, table: true, legs: 0x3a3a48 });
  for (const [x, z] of [[-0.36, 0.19], [-0.22, 0.21], [-0.12, 0.19]]) mug(f, x, 0.082, z, MUGS[v]);
  f.cyl(0.014, 0.018, 0.04, 7, -0.27, 0.082, 0.205, 0xc8b8a0); f.box(0.06, 0.004, 0.04, -0.3, 0.082, 0.19, 0xd8c490);
  f.box(0.03, 0.02, 0.03, -0.24, 0.082, 0.18, 0xc87a3a);
  // le tonneau-table et les deux buveurs debout ; l'aubergiste au tablier, son pichet ; la servante et son plateau
  barrel(f, 0.08, 0, 0.32, 0.04, 0.09); f.cyl(0.055, 0.055, 0.008, 9, 0.08, 0.09, 0.32, C.wood);
  mug(f, 0.07, 0.098, 0.31, MUGS[v]); mug(f, 0.095, 0.098, 0.33, MUGS[(v + 2) % 3]);
  person(f, 0.0, 0.33, PI / 2, 0x6a4a7a, { hat: 'cone', hatColor: 0xb84a3a, arms: 'front' });
  person(f, 0.16, 0.32, -PI / 2, 0x4a6a8a, { arms: 'one', legs: 0x5a4a3a });
  person(f, 0.04, 0.06, 0.15, 0x6a5a48, { arms: 'front' }); f.box(0.045, 0.06, 0.004, 0.042, 0.03, 0.08, C.white);
  f.cyl(0.012, 0.015, 0.03, 6, 0.04, 0.115, 0.125, 0xb8b0a0);
  person(f, -0.07, 0.2, -0.6, 0xa84a5a, { arms: 'up', legs: 0x8a3a4a });
  f.cyl(0.035, 0.035, 0.006, 8, -0.106, 0.205, 0.2, C.darkwood); mug(f, -0.115, 0.21, 0.19, MUGS[v]); mug(f, -0.095, 0.21, 0.21, MUGS[v]);
  // la barre d'attache, le cheval sellé, l'abreuvoir et la botte de foin
  for (const z of [0.12, 0.42]) f.box(0.016, 0.1, 0.016, 0.44, 0, z, C.darkwood);
  f.box(0.012, 0.012, 0.32, 0.44, 0.09, 0.27, C.darkwood);
  horse(f.sub(0.34, 0.28, PI / 2 + 0.15), [0x6a4430, 0x3a2a20, 0xb8a080][v], 0x2a2018, 0x8a3a2a);
  f.box(0.2, 0.04, 0.06, 0.3, 0, 0.46, C.darkwood); f.box(0.18, 0.004, 0.045, 0.3, 0.036, 0.46, 0x6a9ab8);
  f.box(0.07, 0.05, 0.05, 0.44, 0, 0.0 + 0.1, 0xd8c070, false, 0, 0.3);
  // le chien sous la table, les poules, la lanterne sur son poteau au coin de la terrasse, un massif fleuri
  dog(f, -0.27, 0.36, 0.3);
  for (const [x, z, r] of [[-0.44, 0.06, 0.5], [-0.4, 0.0, -1]]) { const g = f.sub(x, z, r); g.box(0.03, 0.025, 0.02, 0, 0.01, 0, C.white); g.box(0.014, 0.018, 0.014, 0.018, 0.03, 0, C.white); g.box(0.006, 0.01, 0.004, 0.02, 0.048, 0, 0xd8483a); }
  f.box(0.014, 0.3, 0.014, -0.46, 0, 0.44, C.darkwood); f.box(0.06, 0.01, 0.01, -0.44, 0.29, 0.44, C.darkwood);
  lantern(p, f.X(-0.415, 0.44), 0.012 + 0.285, f.Z(-0.415, 0.44));
  for (let k = 0; k < 4; k++) f.ball(0.035, -0.46 + k * 0.012, 0.02, 0.22 + k * 0.05, k % 2 ? LEAF : dk(LEAF, 1.15), false, 1, 0.7, 1);
  flowers(f, -0.45, 0.05, 0.3, 4, 0.06, 41);
  if (K.far) far2(K.far(), ROOF);
}
function far2(q: Parts, ROOF: number) {
  const f = new Fr(q);
  f.box(0.62, 0.4, 0.42, -0.14, 0, -0.23, PLASTER); f.gable(0.68, 0.26, 0.54, -0.14, 0.4, -0.22, ROOF);
  for (const x of [-0.36, -0.2]) f.box(0.08, 0.09, 0.01, x, 0.06, -0.035, 0xffc870, true);
  f.box(0.08, 0.36, 0.08, -0.34, 0.36, -0.3, STONE);
  f.box(0.3, 0.3, 0.36, 0.33, 0, -0.26, PLASTER);
  f.box(0.28, 0.08, 0.26, -0.26, 0, 0.2, C.darkwood);
  f.box(0.04, 0.12, 0.28, 0.34, 0, 0.28, 0x6a4430);
}

/** Âge industriel : la brasserie de brique */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), PAINT = [0x2f5a44, 0x7a2a2a, 0x2a3a6a][v], BRICK = [0xb4685c, 0xa86048, 0xbf7a62][v], AWN = [0xc85a4e, 0x3f7a5a, 0x3a5a9a][v];
  // le trottoir pavé, sa bordure, la chaussée de terre devant
  f.box(0.98, 0.006, 0.5, 0, -0.006, 0.18, 0xb8b0a4);
  for (let k = 0; k < 12; k++) f.box(0.002, 0.007, 0.48, -0.46 + k * 0.08, -0.006, 0.18, dk(0xb8b0a4, 0.88));
  f.box(0.98, 0.016, 0.02, 0, -0.008, 0.43, 0x9a948a);
  // la maison de brique : deux niveaux, cordons, mansarde d'ardoise à lucarnes, souches de cheminée
  const bx = -0.11, bz = -0.27, W = 0.7, D = 0.4, zf = bz + D / 2;
  f.box(W, 0.48, D, bx, 0, bz, BRICK);
  for (const y of [0.22, 0.46]) f.box(W + 0.012, 0.022, D + 0.012, bx, y, bz, C.cream);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) f.box(0.035, 0.03, 0.006, bx + s * (W / 2 - 0.018), 0.24 + k * 0.04 - (k > 5 ? 0 : 0), zf + 0.002, k % 2 ? C.cream : dk(C.cream, 0.9));
  tiledRoof(p, f.X(bx, bz), 0.012 + 0.48, f.Z(bx, bz), W + 0.04, D + 0.04, 0.2, C.slate, BRICK, 0, 5);
  for (const x of [-0.18, 0.06]) {
    f.box(0.08, 0.09, 0.08, bx + x, 0.5, zf - 0.02, C.slate); f.box(0.05, 0.06, 0.004, bx + x, 0.51, zf + 0.022, 0xffd68a, true);
    f.gable(0.1, 0.04, 0.1, bx + x, 0.59, zf - 0.02, dk(C.slate, 0.85));
  }
  for (const x of [bx - 0.28, bx + 0.28]) { f.box(0.07, 0.2, 0.07, x, 0.5, bz - 0.04, C.darkbrick); f.box(0.08, 0.016, 0.08, x, 0.7, bz - 0.04, C.cream); }
  K.smoke(...f.w(bx + 0.28, 0.74, bz - 0.04), 0);
  // la devanture peinte : vitrines allumées et leurs petits bois, porte au milieu, bandeau à lettres d'or
  f.box(W - 0.02, 0.22, 0.016, bx, 0, zf + 0.006, PAINT);
  for (const x of [-0.22, 0.22]) {
    f.box(0.22, 0.15, 0.006, bx + x, 0.03, zf + 0.016, 0xffd890, true);
    for (const u of [-0.055, 0, 0.055]) f.box(0.006, 0.15, 0.008, bx + x + u, 0.03, zf + 0.018, PAINT);
    f.box(0.22, 0.006, 0.008, bx + x, 0.12, zf + 0.018, PAINT);
  }
  f.box(0.1, 0.18, 0.006, bx, 0, zf + 0.016, dk(PAINT, 0.7)); f.box(0.07, 0.1, 0.004, bx, 0.06, zf + 0.02, 0xffd890, true);
  f.box(W - 0.04, 0.04, 0.008, bx, 0.18, zf + 0.018, dk(PAINT, 0.8));
  for (let k = 0; k < 9; k++) f.box(0.026, 0.024, 0.004, bx - 0.2 + k * 0.05, 0.188, zf + 0.024, C.gold);
  // l'étage : hautes fenêtres à balconnet de fonte, l'une allumée
  for (const x of [-0.24, 0, 0.24]) {
    f.box(0.08, 0.15, 0.006, bx + x, 0.26, zf + 0.002, x === 0 ? 0xffd68a : C.win, x === 0);
    f.box(0.1, 0.018, 0.012, bx + x, 0.41, zf + 0.004, C.cream); f.box(0.09, 0.008, 0.012, bx + x, 0.25, zf + 0.004, C.cream);
    f.box(0.1, 0.006, 0.035, bx + x, 0.25, zf + 0.022, IRON); f.box(0.1, 0.006, 0.004, bx + x, 0.3, zf + 0.038, IRON);
    for (let k = 0; k < 5; k++) f.box(0.004, 0.05, 0.004, bx + x - 0.045 + k * 0.0225, 0.252, zf + 0.038, IRON);
  }
  // le store rayé de la terrasse et son lambrequin festonné
  for (let k = 0; k < 8; k++) {
    f.add(new THREE.BoxGeometry(0.084, 0.008, 0.16), bx - 0.294 + k * 0.084, 0.215, zf + 0.085, k % 2 ? C.white : AWN, false, 0, 0.42);
    for (const t of [-0.021, 0.021]) f.add(new THREE.ConeGeometry(0.02, 0.03, 3).rotateZ(PI), bx - 0.294 + k * 0.084 + t, 0.165, zf + 0.158, k % 2 ? C.white : AWN);
  }
  // les guéridons de marbre, les chaises de bistrot, les clients (haut-de-forme, canotier), les bocks
  for (const [x, z] of [[-0.34, 0.14], [-0.13, 0.25], [0.08, 0.14]]) bistro(f, x, z, 0xf2efe8, IRON, 0.07, 0.042);
  chair(f, -0.4, 0.1, 0.9, 0x6a4430); chair(f, -0.28, 0.2, PI + 0.8, 0x6a4430); chair(f, 0.14, 0.1, -0.9, 0x6a4430);
  sitter(K, f, -0.4, 0.1, 0.9, 0x2a2a30, { y: 0.051, toast: 0.5, hat: 'top', hatColor: 0x1e1e22, legs: 0x3a3a40, mug: 0xf0e8c0 });
  sitter(K, f, -0.28, 0.2, PI + 0.8, 0x8a5a7a, { y: 0.051, table: true, legs: 0x5a3a4a, hat: 'brim', hatColor: 0xf0e0b0 });
  sitter(K, f, 0.14, 0.1, -0.9, 0x5a6a48, { y: 0.051, toast: 1.9, hat: 'brim', hatColor: 0xe8d8a0, mug: 0xf0e8c0 });
  for (const [x, z] of [[-0.33, 0.13], [-0.35, 0.155], [-0.12, 0.24], [0.07, 0.13]]) { f.cyl(0.009, 0.007, 0.03, 6, x, 0.078, z, BEER); f.cyl(0.009, 0.009, 0.006, 6, x, 0.108, z, FOAM); }
  f.box(0.04, 0.003, 0.03, -0.14, 0.078, 0.26, C.white);
  // le garçon au long tablier blanc, son plateau levé ; l'ardoise du plat du jour
  person(f, -0.02, 0.27, -2.4, 0x1e1e22, { arms: 'one', legs: 0x1e1e22, hair: 0x2a2a2e });
  f.box(0.05, 0.08, 0.004, -0.02 + 0.016, 0.005, 0.27 - 0.016, C.white, false, 0, -2.4);
  f.cyl(0.035, 0.035, 0.005, 8, -0.05, 0.21, 0.26, 0xb8b8c0); for (const dx of [-0.012, 0.012]) { f.cyl(0.008, 0.006, 0.025, 6, -0.05 + dx, 0.215, 0.26, BEER); f.cyl(0.008, 0.008, 0.005, 6, -0.05 + dx, 0.24, 0.26, FOAM); }
  f.add(new THREE.BoxGeometry(0.07, 0.1, 0.006), 0.2, 0.06, zf + 0.06, 0x2a3030, false, 0, 0.18); f.box(0.05, 0.004, 0.004, 0.2, 0.08, zf + 0.07, C.white);
  // la trappe de la cave ouverte, le livreur qui y pousse un fût ; le haquet et son cheval de trait
  f.box(0.1, 0.004, 0.08, 0.32, -0.004, 0.08, 0x2a2420); f.add(new THREE.BoxGeometry(0.1, 0.004, 0.08), 0.32, 0.04, 0.03, C.darkwood, false, 0, -1.2);
  barrel(f, 0.34, 0, 0.16, 0.032, 0.09, 0x9a6a44, true);
  mason(K, f, 0.38, 0.22, PI + 0.6, [0x5a6a48, 0x6a5a48, 0x4a5a6a][v], 0.9, 0, 'cap', 0x3a3a3a);
  const wx = 0.39, wz = -0.12;
  f.box(0.14, 0.012, 0.26, wx, 0.07, wz, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.03, 0.26, wx + s * 0.065, 0.082, wz, C.darkwood);
  for (const z of [-0.08, 0.08]) for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10).rotateZ(PI / 2), wx + s * 0.078, 0.045, wz + z, dk(C.wood, 0.75));
  for (const [z, y] of [[-0.08, 0.082], [0.0, 0.082], [0.08, 0.082], [-0.04, 0.145], [0.04, 0.145]]) for (const s of [-1, 1]) barrel(f, wx + s * 0.032, y, wz + z - 0.02, 0.026, 0.07, 0xa87a50, true);
  horse(f.sub(wx, wz + 0.26, -PI / 2 + PI), 0x8a5a3a, 0xe8dcc0);
  f.tube([wx - 0.04, 0.08, wz + 0.13], [wx - 0.03, 0.1, wz + 0.22], 0.004, C.darkwood); f.tube([wx + 0.04, 0.08, wz + 0.13], [wx + 0.03, 0.1, wz + 0.22], 0.004, C.darkwood);
  // la colonne d'affiches, le réverbère à gaz, le chat sur l'appui de fenêtre, les bacs de lauriers
  f.cyl(0.05, 0.055, 0.24, 10, -0.43, 0, 0.36, 0x3f6a4a); f.cyl(0.058, 0.058, 0.02, 10, -0.43, 0.24, 0.36, 0x3f6a4a);
  f.add(new THREE.SphereGeometry(0.05, 10, 4, 0, PI * 2, 0, PI / 2), -0.43, 0.26, 0.36, 0x3f6a4a); f.cyl(0.006, 0.01, 0.03, 5, -0.43, 0.3, 0.36, C.gold);
  for (let k = 0; k < 3; k++) f.add(new THREE.CylinderGeometry(0.052, 0.052, 0.1, 10, 1, true, k * 1.2 - 0.4, 0.9), -0.43, 0.12, 0.36, [0xf2e0a0, 0xe8a07a, 0xc8d8e8][k]);
  f.cyl(0.007, 0.01, 0.34, 5, 0.47, 0, 0.4, IRON); f.box(0.04, 0.05, 0.04, 0.47, 0.34, 0.4, 0xffe2a0, true); f.cone(0.03, 0.03, 4, 0.47, 0.39, 0.4, IRON);
  f.box(0.03, 0.018, 0.016, bx + 0.24, 0.252, zf + 0.025, 0x3a3a3a); f.box(0.014, 0.014, 0.012, bx + 0.255, 0.27, zf + 0.025, 0x3a3a3a);
  for (const x of [-0.46, 0.22]) { f.box(0.05, 0.05, 0.05, x, 0, zf + 0.04, 0x8a6a4a); f.ball(0.04, x, 0.09, zf + 0.04, LEAF, false, 1, 1.2, 1); }
  if (K.far) far3(K.far(), BRICK, AWN);
}
function far3(q: Parts, BRICK: number, AWN: number) {
  const f = new Fr(q);
  f.box(0.7, 0.48, 0.4, -0.11, 0, -0.27, BRICK); f.gable(0.74, 0.2, 0.44, -0.11, 0.48, -0.27, C.slate);
  f.box(0.66, 0.14, 0.01, -0.11, 0.03, -0.06, 0xffd890, true);
  f.add(new THREE.BoxGeometry(0.68, 0.01, 0.16), -0.11, 0.21, 0.015, AWN, false, 0, 0.42);
  f.box(0.14, 0.12, 0.26, 0.39, 0, -0.12, C.wood); f.box(0.1, 0.24, 0.1, -0.43, 0, 0.36, 0x3f6a4a);
}

/** Époque moderne : le café au pied de l'immeuble blanc */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), WALL = [0xf2ece0, 0xf0dccb, 0xe4ecec][v], TRIM = dk(WALL, 0.86), PA = [0x3f7a5a, 0xc85a4e, 0x2f5a9a][v], PB = 0xf4ecd8;
  // le trottoir de dalles et la bordure
  f.box(0.98, 0.006, 0.56, 0, -0.006, 0.2, 0xc8c4bc);
  for (let k = 0; k < 7; k++) f.box(0.96, 0.007, 0.002, 0, -0.006, -0.06 + k * 0.08, dk(0xc8c4bc, 0.9));
  f.box(0.98, 0.016, 0.02, 0, -0.008, 0.48, 0xa8a49c);
  // l'immeuble : rez-de-chaussée vitré, deux étages à balcons, toit-terrasse et sa corniche
  const bx = -0.06, bz = -0.28, W = 0.8, D = 0.4, zf = bz + D / 2;
  f.box(W, 0.72, D, bx, 0, bz, WALL);
  for (const y of [0.25, 0.48]) f.box(W + 0.012, 0.02, D + 0.012, bx, y, bz, TRIM);
  f.box(W + 0.03, 0.03, D + 0.03, bx, 0.72, bz, dk(WALL, 0.7));
  f.box(W - 0.02, 0.2, 0.006, bx, 0.025, zf + 0.002, 0x6a8aa0, true);
  for (let k = 0; k < 6; k++) f.box(0.014, 0.22, 0.014, bx - W / 2 + 0.02 + k * 0.152, 0.02, zf + 0.006, 0x2a2a2e);
  f.box(W - 0.02, 0.012, 0.014, bx, 0.22, zf + 0.006, 0x2a2a2e);
  // le comptoir dedans : le percolateur, les tasses, la serveuse derrière
  f.box(0.3, 0.07, 0.06, bx + 0.12, 0, zf - 0.06, 0x8a5a3a); f.box(0.32, 0.008, 0.07, bx + 0.12, 0.07, zf - 0.06, 0xe8e4dc);
  f.box(0.08, 0.06, 0.04, bx + 0.2, 0.078, zf - 0.07, 0xc8ccd0); f.box(0.07, 0.008, 0.03, bx + 0.2, 0.138, zf - 0.07, 0xc87a3a);
  person(f, bx + 0.04, zf - 0.12, 0, 0x2a2a2e, { arms: 'front' });
  // l'enseigne au néon et ses lettres
  f.box(0.36, 0.05, 0.012, bx - 0.18, 0.258, zf + 0.008, 0x2a2a30);
  for (let k = 0; k < 4; k++) f.box(0.05, 0.03, 0.006, bx - 0.27 + k * 0.06, 0.268, zf + 0.016, [0xff5a8a, 0xffe08a, 0xffe08a, 0xff5a8a][k], 'neon');
  // les étages : porte-fenêtre et balcon filant, jardinières fleuries, un linge qui sèche
  for (const y of [0.29, 0.52]) {
    for (const x of [-0.28, -0.04, 0.2]) { f.box(0.1, 0.15, 0.006, bx + x, y, zf + 0.002, (H(x * 9, y * 9) > 0.5) ? 0xffe2a0 : C.win, H(x * 9, y * 9) > 0.5); f.box(0.12, 0.012, 0.01, bx + x, y + 0.15, zf + 0.004, TRIM); }
    f.box(W - 0.08, 0.008, 0.06, bx, y - 0.008, zf + 0.03, TRIM);
    f.box(W - 0.08, 0.004, 0.004, bx, y + 0.06, zf + 0.06, 0x2a2a2e);
    for (let k = 0; k < 11; k++) f.box(0.003, 0.06, 0.003, bx - W / 2 + 0.05 + k * 0.07, y, zf + 0.06, 0x2a2a2e);
    for (const x of [-0.16, 0.08]) { f.box(0.06, 0.025, 0.025, bx + x, y, zf + 0.04, C.terracotta); flowers(f, bx + x, y + 0.03, zf + 0.04, 3, 0.05, Math.round(y * 100 + x * 10)); }
  }
  f.box(0.002, 0.002, 0.002, 0, 0, 0, WALL);
  f.tube([bx + 0.15, 0.6, zf + 0.06], [bx + 0.33, 0.6, zf + 0.06], 0.002, 0xe8e8e8, false, 3);
  for (const [x, c] of [[0.19, 0xff8a8a], [0.25, 0x8ac8ff], [0.3, 0xffffff]] as number[][]) f.box(0.03, 0.04, 0.003, bx + x, 0.56, zf + 0.06, c);
  // le toit-terrasse : le garde-corps, la treille et ses bacs, l'antenne, la souche de cheminée
  f.box(W, 0.04, 0.008, bx, 0.75, zf - 0.004, dk(WALL, 0.85));
  for (const x of [-0.25, 0.1]) { f.box(0.1, 0.04, 0.05, bx + x, 0.75, bz, 0x8a6a4a); f.ball(0.045, bx + x, 0.82, bz, LEAF, false, 1.2, 0.8, 1); }
  f.box(0.06, 0.12, 0.06, bx + 0.3, 0.75, bz - 0.1, dk(WALL, 0.9)); f.tube([bx - 0.3, 0.75, bz - 0.12], [bx - 0.3, 0.92, bz - 0.12], 0.004, IRON, false, 3);
  f.box(0.12, 0.004, 0.004, bx - 0.3, 0.9, bz - 0.12, IRON);
  // le store de la terrasse
  for (let k = 0; k < 9; k++) f.add(new THREE.BoxGeometry(0.087, 0.008, 0.15), bx - 0.348 + k * 0.087, 0.23, zf + 0.08, k % 2 ? PB : PA, false, 0, 0.36);
  // la terrasse : guéridons, chaises, parasols, les clients, les tasses ; la guirlande de lampions entre deux mâts
  const tables: [number, number, number][] = [[-0.34, 0.22, 0], [-0.08, 0.32, 1], [0.22, 0.22, 2]];
  for (const [x, z, i] of tables) {
    bistro(f, x, z, 0xf4f2ee, 0x3a3a40, 0.07, 0.045);
    parasol(f, x, z, 0.24, 0.12, i === 1 ? PB : PA, i === 1 ? PA : PB);
  }
  chair(f, -0.4, 0.17, 0.8, 0x3a6a8a); chair(f, -0.28, 0.17, -0.8, 0x3a6a8a); chair(f, -0.14, 0.4, PI - 0.6, 0x3a6a8a); chair(f, 0.28, 0.27, -PI + 0.8, 0x3a6a8a);
  sitter(K, f, -0.4, 0.17, 0.8, 0xd84a6a, { y: 0.051, toast: 0.4, legs: 0x2a3a5a, mug: C.white });
  sitter(K, f, -0.28, 0.17, -0.8, 0x4a8ac8, { y: 0.051, table: true, legs: 0x3a3a40 });
  sitter(K, f, -0.14, 0.4, PI - 0.6, 0xf2c84b, { y: 0.051, table: true, legs: 0x4a6a3a });
  sitter(K, f, 0.28, 0.27, -PI + 0.8, 0x6a4a8a, { y: 0.051, toast: 1.7, legs: 0x2a2a30, mug: C.white });
  f.box(0.05, 0.003, 0.035, -0.08, 0.078, 0.31, 0xe8e4d8); f.box(0.002, 0.003, 0.03, -0.08, 0.08, 0.31, 0x2a2a2e);
  for (const [x, z] of [[-0.35, 0.21], [-0.32, 0.24], [-0.07, 0.33], [0.21, 0.23], [0.24, 0.21]]) { f.cyl(0.008, 0.006, 0.012, 6, x, 0.078, z, C.white); f.cyl(0.012, 0.012, 0.002, 7, x, 0.078, z, C.white); }
  f.box(0.012, 0.3, 0.012, -0.47, 0, 0.46, 0x3a3a40); f.box(0.012, 0.3, 0.012, 0.47, 0, 0.46, 0x3a3a40);
  garland(f, [-0.47, 0.3, 0.46], [0.47, 0.3, 0.46], 9, 17 + v);
  // le serveur au plateau, l'ardoise du menu, le scooter, le vélo, les bacs d'oliviers
  person(f, 0.06, 0.18, 2.2, 0xf4f2ee, { arms: 'one', legs: 0x1e1e22, hair: 0x2a2a2e });
  f.cyl(0.032, 0.032, 0.004, 8, 0.03, 0.21, 0.19, 0xc8ccd0); f.cyl(0.008, 0.006, 0.012, 6, 0.03, 0.214, 0.19, C.white);
  f.add(new THREE.BoxGeometry(0.07, 0.11, 0.005), 0.42, 0.055, 0.12, 0x2a3030, false, 0.18, 0, -0.5); f.box(0.07, 0.004, 0.006, 0.42, 0.11, 0.12, C.wood, false, 0, -0.5);
  { const g = f.sub(-0.3, 0.42, 0.1);
    for (const dx of [-0.06, 0.06]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(PI / 2), dx, 0.022, 0, 0x2a2a2e);
    g.box(0.12, 0.03, 0.04, 0.0, 0.025, 0, [0x8ad0c8, 0xf2c84b, 0xd84a3e][v]); g.box(0.05, 0.035, 0.04, -0.04, 0.05, 0, [0x8ad0c8, 0xf2c84b, 0xd84a3e][v]);
    g.box(0.016, 0.08, 0.016, 0.055, 0.03, 0, 0x8a8a8a, false, -0.3); g.box(0.008, 0.008, 0.07, 0.07, 0.11, 0, 0x2a2a2e); g.box(0.05, 0.012, 0.03, -0.035, 0.088, 0, 0x5a3a2a); }
  { const g = f.sub(0.4, -0.02, PI / 2 - 0.1);
    for (const dx of [-0.045, 0.045]) g.add(new THREE.TorusGeometry(0.026, 0.003, 4, 10), dx, 0.028, 0, 0x2a2a2e);
    g.tube([-0.045, 0.028, 0], [0.0, 0.07, 0], 0.003, 0x3a8a6a); g.tube([0.0, 0.07, 0], [0.045, 0.028, 0], 0.003, 0x3a8a6a); g.tube([-0.01, 0.028, 0], [0.04, 0.07, 0], 0.003, 0x3a8a6a);
    g.box(0.02, 0.004, 0.01, -0.005, 0.08, 0, 0x2a2a2e); g.box(0.004, 0.004, 0.04, 0.04, 0.082, 0, 0x2a2a2e); }
  for (const x of [-0.44, 0.44]) { f.box(0.06, 0.06, 0.06, x, 0, zf + 0.06, 0x8a7a6a); f.cyl(0.004, 0.006, 0.06, 4, x, 0.06, zf + 0.06, C.darkwood); f.ball(0.045, x, 0.14, zf + 0.06, 0x7a9a5a, false, 1, 1.1, 1); }
  dog(f, 0.1, 0.42, -0.4, 0xe8d8b8);
  if (K.far) far4(K.far(), WALL, PA);
}
function far4(q: Parts, WALL: number, PA: number) {
  const f = new Fr(q);
  f.box(0.8, 0.74, 0.4, -0.06, 0, -0.28, WALL); f.box(0.78, 0.2, 0.01, -0.06, 0.025, -0.075, 0x6a8aa0, true);
  for (const y of [0.29, 0.52]) f.box(0.72, 0.15, 0.01, -0.06, y, -0.075, C.win);
  f.add(new THREE.BoxGeometry(0.78, 0.01, 0.15), -0.06, 0.23, 0.005, PA, false, 0, 0.36);
  for (const x of [-0.34, -0.08, 0.22]) f.cone(0.12, 0.05, 6, x, 0.24, x === -0.08 ? 0.32 : 0.22, PA);
}

/** Âge futuriste : le bar à hologrammes */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0][v], NEON2 = [0xf05ab8, 0x7a8aff, 0xffd24a][v], WHITE = 0xeef0f2, GLASS = 0x7aa0c0, DARK = 0x2a2e38;
  // le parvis clair, ses joints lumineux
  f.cyl(0.47, 0.47, 0.006, 24, 0, -0.006, 0.02, 0xd8dce2);
  f.add(new THREE.TorusGeometry(0.42, 0.004, 3, 32).rotateX(PI / 2), 0, 0.001, 0.02, NEON, 'neon');
  // le pavillon courbe au fond : socle, mur de verre allumé, toit en dalle débordante, enseigne, la terrasse du toit
  const R = 0.36, PZ = -0.1, t0 = PI * 0.62, tl = PI * 0.76;
  f.add(new THREE.CylinderGeometry(R, R, 0.3, 18, 1, false, t0, tl), 0, 0.15, PZ, WHITE);
  f.add(new THREE.CylinderGeometry(R + 0.005, R + 0.005, 0.18, 18, 1, true, t0 + 0.2, tl - 0.4), 0, 0.12, PZ, GLASS, true);
  f.add(new THREE.CylinderGeometry(R + 0.06, R + 0.04, 0.03, 20, 1, false, t0 - 0.12, tl + 0.24), 0, 0.315, PZ, WHITE);
  f.add(new THREE.CylinderGeometry(R + 0.062, R + 0.062, 0.006, 20, 1, true, t0 - 0.12, tl + 0.24), 0, 0.3, PZ, NEON, 'neon');
  for (let k = 0; k < 7; k++) { const a = t0 + 0.12 + k * ((tl - 0.24) / 6); f.box(0.012, 0.3, 0.012, Math.sin(a) * (R + 0.01), 0, PZ + Math.cos(a) * (R + 0.01), DARK); }
  // dans la vitrine : rayonnages allumés de bouteilles
  for (let k = 0; k < 8; k++) { const a = t0 + 0.3 + k * 0.25; f.box(0.02, 0.05, 0.012, Math.sin(a) * (R - 0.03), 0.06 + (k % 2) * 0.07, PZ + Math.cos(a) * (R - 0.03), [NEON, NEON2, 0xffd890][k % 3], true); }
  // la terrasse du toit : garde-corps de verre, banquette, deux clients, le petit arbre
  f.add(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.05, 20, 1, true, t0 - 0.08, tl + 0.16), 0, 0.355, PZ, 0xb8d8e8);
  for (const [x, z, ry] of [[-0.12, -0.3, 0.3], [0.1, -0.31, -0.3]] as number[][]) { f.box(0.1, 0.03, 0.05, x, 0.33, z, NEON2); sitter(K, f, x, z + 0.005, ry, [0xf05ab8, 0x5a7ad8][x < 0 ? 0 : 1], { y: 0.36, table: false }); }
  f.cyl(0.03, 0.035, 0.05, 8, 0.22, 0.33, -0.24, DARK); f.ball(0.06, 0.22, 0.43, -0.24, 0x5aa86a, false, 1, 1.1, 1);
  // l'enseigne verticale lumineuse
  f.box(0.04, 0.34, 0.06, -0.28, 0.33, -0.2, DARK);
  for (let k = 0; k < 5; k++) f.box(0.006, 0.05, 0.04, -0.258, 0.35 + k * 0.062, -0.2, k % 2 ? NEON : NEON2, 'neon');
  // le comptoir rond, ses néons, le robot barman et ses bras, les verres
  const cx = 0, cz = 0.1;
  f.add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 20, 1, true), cx, 0.04, cz, WHITE);
  f.add(new THREE.TorusGeometry(0.2, 0.025, 3, 24).rotateX(PI / 2), cx, 0.085, cz, 0xe8ecf0);
  f.add(new THREE.TorusGeometry(0.205, 0.004, 3, 24).rotateX(PI / 2), cx, 0.02, cz, NEON, 'neon');
  f.cyl(0.035, 0.05, 0.1, 8, cx, 0, cz, DARK); f.ball(0.035, cx, 0.13, cz, WHITE, false, 1, 0.9, 1); f.box(0.04, 0.01, 0.006, cx, 0.13, cz + 0.032, NEON, 'neon');
  for (const s of [-1, 1]) { f.tube([cx + s * 0.03, 0.1, cz], [cx + s * 0.08, 0.1, cz + 0.06], 0.006, 0xc8ccd0); f.tube([cx + s * 0.08, 0.1, cz + 0.06], [cx + s * 0.1, 0.13, cz + 0.11], 0.005, 0xc8ccd0); }
  f.cyl(0.008, 0.006, 0.03, 6, cx + 0.1, 0.13, cz + 0.115, NEON2, true);
  for (let k = 0; k < 7; k++) { const a = -1.5 + k * 0.5; f.cyl(0.007, 0.005, 0.025, 6, cx + Math.sin(a) * 0.2, 0.1, cz + Math.cos(a) * 0.2, [NEON, NEON2, 0xffd890][k % 3], true); }
  // les tabourets suspendus (assise et anneau de lumière), les clients
  const seats: [number, number, number][] = [[-1.2, 0x5a7ad8, 0.2], [-0.4, 0xf2c84b, 1.3], [0.4, 0xd84a6a, 0.8], [1.2, 0x7ad8a8, 2.1]];
  for (const [a, c, ph] of seats) {
    const x = cx + Math.sin(a) * 0.27, z = cz + Math.cos(a) * 0.27;
    f.cyl(0.026, 0.026, 0.01, 10, x, 0.046, z, DARK); f.add(new THREE.TorusGeometry(0.028, 0.003, 3, 12).rotateX(PI / 2), x, 0.035, z, NEON, 'neon');
    sitter(K, f, x, z, a + PI, c, a === -0.4 ? { y: 0.056, table: true } : { y: 0.056, toast: ph, mug: NEON2 });
  }
  // la danseuse holographique qui tourne sur son socle, à droite
  const hx = 0.38, hz = 0.38;
  f.cyl(0.07, 0.08, 0.03, 12, hx, 0, hz, DARK); f.add(new THREE.TorusGeometry(0.07, 0.005, 3, 16).rotateX(PI / 2), hx, 0.03, hz, NEON2, 'neon');
  {
    const piv = f.w(hx, 0.03, hz), q = K.turn(piv, [0, 1, 0], 0.9), g = f.on(q, piv);
    g.cyl(0.03, 0.03, 0.008, 8, hx, 0.03, hz, DARK); g.box(0.05, 0.004, 0.012, hx, 0.036, hz, NEON2);
    g.box(0.02, 0.09, 0.022, hx - 0.012, 0.03, hz, NEON2, 'neon', 0.2); g.box(0.02, 0.09, 0.022, hx + 0.014, 0.03, hz, NEON2, 'neon', -0.35);
    g.cone(0.045, 0.06, 7, hx, 0.09, hz, NEON2, 'neon'); g.box(0.04, 0.06, 0.025, hx, 0.12, hz, NEON2, 'neon');
    g.box(0.03, 0.03, 0.03, hx, 0.185, hz, NEON2, 'neon'); g.box(0.07, 0.012, 0.012, hx + 0.03, 0.2, hz, NEON2, 'neon', 0.6);
    g.box(0.06, 0.012, 0.012, hx - 0.03, 0.16, hz, NEON2, 'neon', -0.3);
  }
  f.cone(0.08, 0.22, 10, hx, 0.03, hz, dk(NEON2, 0.5), true);
  // la marmite des nouilles qui fume, sur son réchaud, à gauche ; le robot qui y puise
  f.box(0.08, 0.08, 0.14, -0.37, 0, 0.0, WHITE); f.box(0.08, 0.004, 0.14, -0.37, 0.08, 0.0, DARK);
  f.cyl(0.032, 0.028, 0.045, 8, -0.37, 0.084, -0.03, 0xc8ccd0); K.smoke(...f.w(-0.37, 0.14, -0.03), 1);
  f.add(new THREE.TorusGeometry(0.033, 0.004, 3, 10).rotateX(PI / 2), -0.37, 0.088, -0.03, 0xff6a3a, true);
  for (let k = 0; k < 3; k++) f.cyl(0.012, 0.008, 0.012, 6, -0.36 + (k - 1) * 0.022, 0.084, 0.04, 0xf4ecd8);
  person(f, -0.45, 0.0, PI / 2, 0x4a5a7a, { arms: 'front', hat: 'cap', hatColor: NEON });
  // les gens debout qui attendent, le drone livreur, les bornes lumineuses, les plantes
  person(f, -0.24, 0.42, 2.6, 0x7a5ad8, { arms: 'one', legs: 0x2a2e38 });
  { const dx = 0.3, dy = 0.42, dz = 0.12;
    f.box(0.05, 0.016, 0.05, dx, dy, dz, DARK); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.box(0.03, 0.004, 0.006, dx + a * 0.035, dy + 0.012, dz + b * 0.035, 0xc8ccd0); f.cyl(0.018, 0.018, 0.002, 8, dx + a * 0.035, dy + 0.018, dz + b * 0.035, 0x9aa0a8); }
    f.box(0.03, 0.03, 0.03, dx, dy - 0.034, dz, NEON, true); f.box(0.002, 0.02, 0.002, dx, dy - 0.004, dz, 0x9aa0a8); }
  for (const a of [0.75, 5.5]) { const x = Math.sin(a) * 0.45, z = 0.02 + Math.cos(a) * 0.45; if (Math.abs(x) < 0.5 && Math.abs(z) < 0.5) { f.cyl(0.012, 0.014, 0.08, 6, x, 0, z, DARK); f.cyl(0.013, 0.013, 0.014, 6, x, 0.08, z, NEON, 'neon'); } }
  for (const [x, z] of [[0.42, -0.1], [-0.44, 0.26]]) { f.cyl(0.035, 0.03, 0.05, 8, x, 0, z, WHITE); f.cone(0.04, 0.12, 6, x, 0.05, z, 0x4a9a6a); }
  // le petit fanion aux couleurs du village sur le toit
  f.cyl(0.003, 0.003, 0.14, 4, 0.36, 0.33, -0.05, 0xc8ccd0); f.box(0.004, 0.035, 0.05, 0.36, 0.43, -0.025, TEAM_FLAG);
  if (K.far) far5(K.far(), WHITE, NEON, NEON2);
}
function far5(q: Parts, WHITE: number, NEON: number, NEON2: number) {
  const f = new Fr(q), R = 0.36, PZ = -0.1, t0 = PI * 0.62, tl = PI * 0.76;
  f.add(new THREE.CylinderGeometry(R + 0.04, R, 0.33, 10, 1, false, t0, tl), 0, 0.165, PZ, WHITE);
  f.add(new THREE.CylinderGeometry(R + 0.006, R + 0.006, 0.16, 10, 1, true, t0 + 0.2, tl - 0.4), 0, 0.12, PZ, 0x7aa0c0, true);
  f.cyl(0.2, 0.2, 0.09, 10, 0, 0, 0.1, WHITE); f.cyl(0.07, 0.08, 0.2, 6, 0.38, 0, 0.38, NEON2, true);
  f.box(0.04, 0.34, 0.06, -0.28, 0.33, -0.2, NEON, true);
}

/** La taverne façon maquette, de l'âge 2 à l'âge 5 */
export function tavernModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 2) age2(p, K, v); else if (age === 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}
