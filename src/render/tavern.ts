import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, quad, type ModelKit, PI } from './frame';
import { C, LEAF, IRON, H, dk, mason, slab, tiledRoof, lantern, sitter, horse, barrel, dog } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * La taverne (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 3, 23 déc. 2026), âges 2 à 5, de -0,5 à 0,5,
 * façade vers +z. On y boit, on y chante et on y refait le monde : partout une terrasse pleine, quelqu'un qui sert et
 * quelqu'un qui trinque.
 * - Moyen Âge, la taverne : l'auberge à colombages à étage en encorbellement, son enseigne à la chope qui se balance (gardée
 *   de l'ancien modèle), l'appentis où le brasseur remue la cuve sur le feu, les tonneaux, la tablée qui trinque, le
 *   ménestrel et son luth, l'aubergiste au pichet, la servante, le cheval du voyageur à l'abreuvoir, le chien.
 * - Âge industriel, la brasserie : la maison de brique à toit d'ardoise et lucarnes, la devanture vitrée peinte et ses
 *   lettres d'or, la chope peinte sur le pignon, le store rayé (gardé de l'ancien modèle), les guéridons de marbre, le garçon
 *   au tablier blanc, le haquet du brasseur et son cheval, le livreur qui roule un fût vers la trappe de la cave, la colonne
 *   d'affiches, le réverbère à gaz.
 * - Époque moderne, le café : l'immeuble blanc au toit-terrasse et ses lettres au néon, la vitrine, les parasols et la
 *   guirlande de lampions (gardés de l'ancien modèle), le triporteur du glacier, l'ardoise du menu, le scooter et le vélo, le
 *   serveur au plateau.
 * - Âge futuriste, le bar à hologrammes : la petite tour de verre aux étages décalés (la ligne d'horizon de l'âge), sa chope
 *   holographique géante qui tourne sur le toit, le bar du toit, le comptoir rond et son robot barman, la danseuse
 *   holographique, les tabourets à anneaux de lumière, la marmite qui fume (gardée de l'ancien modèle), le drone livreur.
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

/** Lucarne : joues, fenêtre, petit toit à deux pans au faîtage perpendiculaire à la façade ; `z` : sa face avant */
function dormer(f: Fr, x: number, y: number, z: number, L: number, wall: number, roof: number, win: number) {
  f.box(0.09, 0.09, L, x, y, z - L / 2, wall); f.box(0.052, 0.056, 0.004, x, y + 0.02, z + 0.002, win, true);
  f.box(0.004, 0.056, 0.006, x, y + 0.02, z + 0.003, dk(wall, 0.55));
  f.sub(x, z - L / 2 + 0.006, PI / 2).gable(L + 0.03, 0.05, 0.12, 0, y + 0.088, 0, roof);
}
/** Serveur au plateau levé : `load` dessine ce qu'il porte, dans son repère (le plateau est en x = 0,037, y = 0,216) */
function waiter(f: Fr, x: number, z: number, ry: number, body: number, legs: number, tray: number, load: (g: Fr) => void) {
  const g = f.sub(x, z, ry);
  person(g, 0, 0, 0, body, { arms: 'one', legs, hair: 0x2a2a2e });
  g.box(0.05, 0.085, 0.004, 0, 0.012, 0.02, C.white);
  g.cyl(0.036, 0.036, 0.005, 8, 0.037, 0.212, 0, tray); load(g);
}

/** De loin : un client réduit à deux blocs, le buste et la tête */
function blob(f: Fr, x: number, z: number, y: number, c: number) { f.box(0.075, 0.09, 0.05, x, y, z, c); f.box(0.034, 0.045, 0.034, x, y + 0.09, z, 0xc89870); }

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
  tiledRoof(p, f.X(bx, bz + 0.02), 0.012 + 0.4, f.Z(bx, bz + 0.02), W + 0.08, D + 0.12, 0.26, ROOF, PLASTER, 0, 7);
  // le colombage des pignons, les deux lucarnes des chambres, les fenêtres de derrière, la cheminée qui fume
  for (const s of [-1, 1]) { const x = bx + s * (W / 2 + 0.042); f.box(0.006, 0.2, 0.016, x, 0.41, bz + 0.02, C.darkwood); f.box(0.006, 0.014, 0.3, x, 0.5, bz + 0.02, C.darkwood); f.box(0.006, 0.05, 0.05, x, 0.43, bz - 0.06, 0xffd68a, true); }
  for (const x of [-0.1, 0.13]) dormer(f, bx + x, 0.47, -0.04, 0.13, PLASTER, dk(ROOF, 0.92), 0xffd68a);
  for (const [x, y] of [[-0.18, 0.26], [0.02, 0.26], [0.2, 0.26], [-0.08, 0.07]]) { f.box(0.07, 0.08, 0.006, bx + x, y, bz - D / 2 - 0.002, y > 0.2 ? C.win : 0xffc870, true); f.box(0.09, 0.012, 0.012, bx + x, y - 0.012, bz - D / 2 - 0.004, C.darkwood); }
  f.box(0.08, 0.36, 0.08, bx - 0.2, 0.36, bz - 0.06, STONE); f.box(0.1, 0.02, 0.1, bx - 0.2, 0.72, bz - 0.06, dk(STONE, 0.8));
  K.smoke(...f.w(bx - 0.2, 0.78, bz - 0.06), 0);
  // le bûcher contre le mur de gauche
  for (const [z, y] of [[-0.36, 0], [-0.31, 0], [-0.26, 0], [-0.335, 0.036], [-0.285, 0.036]]) f.add(new THREE.CylinderGeometry(0.021, 0.021, 0.05, 6).rotateZ(PI / 2), -0.468, y + 0.021, z, dk(C.wood, 0.8 + H(z * 90, 8) * 0.3));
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
  f.box(0.3, 0.32, 0.02, ax, 0, -0.43, PLASTER); f.box(0.02, 0.25, 0.36, 0.475, 0, -0.26, PLASTER);
  // le haut du mur de côté suit la pente du toit
  for (const x of [0.485, 0.465]) quad(p, f.w(x, 0.25, -0.44), f.w(x, 0.25, -0.08), f.w(x, 0.258, -0.08), f.w(x, 0.33, -0.44), PLASTER, false, true);
  for (const x of [0.2, 0.465]) f.box(0.022, 0.24, 0.022, x, 0, -0.08, C.darkwood);
  f.box(0.3, 0.02, 0.022, ax, 0.24, -0.08, C.darkwood);
  f.add(new THREE.BoxGeometry(0.34, 0.016, 0.43), ax, 0.3, -0.25, ROOF, false, 0, 0.2);
  for (let k = 0; k < 6; k++) { const z = -0.425 + k * 0.071; f.add(new THREE.BoxGeometry(0.345, 0.007, 0.076), ax, 0.311 - (z + 0.25) * 0.2 + (k % 2) * 0.002, z, dk(ROOF, 0.86 + (k % 2) * 0.1), false, 0, 0.2); }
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
  // le ménestrel, tourné vers la tablée, son luth contre lui
  { const g = f.sub(-0.03, 0.385, -PI / 2 - 0.5);
    person(g, 0, 0, 0, 0x6a4a7a, { hat: 'cone', hatColor: 0xb84a3a, arms: 'front', legs: 0xb84a3a });
    g.ball(0.026, 0.004, 0.1, 0.042, 0xb8783a, false, 1, 1.15, 0.6); g.tube([0.012, 0.12, 0.05], [0.07, 0.165, 0.05], 0.004, C.darkwood, false, 4); }
  person(f, 0.16, 0.32, -PI / 2, 0x4a6a8a, { arms: 'one', legs: 0x5a4a3a });
  person(f, 0.04, 0.06, 0.15, 0x6a5a48, { arms: 'front' }); f.box(0.045, 0.06, 0.004, 0.042, 0.03, 0.08, C.white);
  f.cyl(0.012, 0.015, 0.03, 6, 0.04, 0.115, 0.125, 0xb8b0a0);
  person(f, -0.07, 0.2, -0.6, 0xa84a5a, { arms: 'up', legs: 0x8a3a4a });
  f.cyl(0.035, 0.035, 0.006, 8, -0.106, 0.205, 0.2, C.darkwood); mug(f, -0.115, 0.21, 0.19, MUGS[v]); mug(f, -0.095, 0.21, 0.21, MUGS[v]);
  // la barre d'attache, le cheval sellé, l'abreuvoir et la botte de foin
  for (const z of [0.12, 0.42]) f.box(0.016, 0.1, 0.016, 0.44, 0, z, C.darkwood);
  f.box(0.012, 0.012, 0.32, 0.44, 0.09, 0.27, C.darkwood);
  horse(f.sub(0.33, 0.27, -PI / 2 - 0.12), [0x6a4430, 0x3a2a20, 0xb8a080][v], 0x2a2018, 0x8a3a2a);
  f.box(0.2, 0.04, 0.06, 0.3, 0, 0.46, C.darkwood); f.box(0.18, 0.004, 0.045, 0.3, 0.036, 0.46, 0x6a9ab8);
  f.box(0.07, 0.05, 0.05, 0.44, 0, 0.0 + 0.1, 0xd8c070, false, 0, 0.3);
  // le chien sous la table, les poules, la lanterne sur son poteau au coin de la terrasse, un massif fleuri
  dog(f, -0.27, 0.36, 0.3);
  for (const [x, z, r] of [[-0.44, 0.06, 0.5], [-0.4, 0.0, -1]]) { const g = f.sub(x, z, r); g.box(0.03, 0.025, 0.02, 0, 0.01, 0, C.white); g.box(0.014, 0.018, 0.014, 0.018, 0.03, 0, C.white); g.box(0.006, 0.01, 0.004, 0.02, 0.048, 0, 0xd8483a); }
  f.box(0.014, 0.3, 0.014, -0.46, 0, 0.44, C.darkwood); f.box(0.06, 0.01, 0.01, -0.44, 0.29, 0.44, C.darkwood);
  lantern(p, f.X(-0.415, 0.44), 0.012 + 0.285, f.Z(-0.415, 0.44));
  for (let k = 0; k < 4; k++) f.ball(0.035, -0.46 + k * 0.012, 0.02, 0.22 + k * 0.05, k % 2 ? LEAF : dk(LEAF, 1.15), false, 1, 0.7, 1);
  flowers(f, -0.45, 0.05, 0.3, 4, 0.06, 41);
  if (K.far) far2(K.far(), ROOF, SHUT);
}
function far2(q: Parts, ROOF: number, SHUT: number) {
  const f = new Fr(q);
  f.box(0.62, 0.003, 0.36, -0.12, -0.009, 0.25, PATH);
  f.box(0.6, 0.2, 0.4, -0.14, 0, -0.24, STONE); f.box(0.62, 0.2, 0.44, -0.14, 0.2, -0.22, PLASTER); f.gable(0.72, 0.27, 0.56, -0.14, 0.4, -0.22, ROOF);
  for (const y of [0.195, 0.385]) f.box(0.63, 0.02, 0.45, -0.14, y, -0.22, C.darkwood);
  for (const x of [-0.44, -0.29, -0.14, 0.01, 0.16]) f.box(0.016, 0.2, 0.006, x, 0.2, 0.002, C.darkwood);
  for (const x of [-0.36, -0.2]) { f.box(0.17, 0.095, 0.004, x, 0.058, -0.037, SHUT); f.box(0.08, 0.09, 0.006, x, 0.06, -0.035, 0xffc870, true); }
  f.box(0.1, 0.19, 0.01, 0, 0, -0.038, C.door); f.box(0.09, 0.36, 0.09, -0.34, 0.37, -0.3, STONE);
  for (const x of [-0.24, -0.01]) { f.box(0.09, 0.09, 0.12, x, 0.47, -0.1, PLASTER); f.box(0.052, 0.056, 0.004, x, 0.49, -0.038, 0xffd68a, true); f.sub(x, -0.1, PI / 2).gable(0.15, 0.05, 0.12, 0, 0.558, 0, dk(ROOF, 0.92)); }
  f.box(0.28, 0.25, 0.36, 0.345, 0, -0.26, PLASTER); f.add(new THREE.BoxGeometry(0.34, 0.03, 0.43), 0.33, 0.3, -0.25, ROOF, false, 0, 0.2);
  f.box(0.28, 0.08, 0.2, -0.26, 0, 0.2, C.darkwood); for (const [x, z, c] of [[-0.34, 0.12, 0x8a3a3a], [-0.2, 0.12, 0x5a7a3a], [-0.3, 0.29, 0x3a5a7a], [-0.16, 0.29, 0xb87a3a], [0.16, 0.32, 0x4a6a8a]]) blob(f, x, z, 0.06, c);
  f.box(0.08, 0.09, 0.08, 0.08, 0, 0.32, 0x9a6a44); f.box(0.13, 0.1, 0.08, 0.38, 0, 0.01, 0x9a6a44); f.box(0.055, 0.09, 0.2, 0.33, 0.05, 0.28, 0x6a4430);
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
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) f.box(0.035, 0.03, 0.006, bx + s * (W / 2 - 0.018), 0.24 + k * 0.04, zf + 0.002, k % 2 ? C.cream : dk(C.cream, 0.9));
  tiledRoof(p, f.X(bx, bz), 0.012 + 0.48, f.Z(bx, bz), W + 0.04, D + 0.04, 0.2, C.slate, BRICK, 0, 7);
  for (const x of [-0.2, 0, 0.2]) dormer(f, bx + x, 0.49, zf + 0.02, 0.11, C.cream, dk(C.slate, 0.85), C.win);
  for (const x of [bx - 0.28, bx + 0.28]) {
    f.box(0.07, 0.2, 0.07, x, 0.5, bz - 0.04, C.darkbrick); f.box(0.08, 0.016, 0.08, x, 0.7, bz - 0.04, C.cream);
    for (const z of [-0.018, 0.018]) f.cyl(0.011, 0.014, 0.035, 6, x, 0.716, bz - 0.04 + z, C.terracotta);
  }
  // la chope peinte sur le pignon, au-dessus du haquet, et son nom ; derrière et à gauche, les fenêtres et la porte de service
  const xr = bx + W / 2;
  f.box(0.004, 0.19, 0.3, xr + 0.001, 0.255, bz, C.cream); f.box(0.005, 0.172, 0.282, xr + 0.001, 0.264, bz, PAINT);
  f.box(0.006, 0.075, 0.06, xr + 0.001, 0.275, bz + 0.07, BEER); f.box(0.007, 0.024, 0.07, xr + 0.001, 0.345, bz + 0.07, FOAM);
  for (const [h, d, y, z] of [[0.008, 0.028, 0.33, 0.026], [0.008, 0.028, 0.29, 0.026], [0.048, 0.008, 0.29, 0.014]]) f.box(0.006, h, d, xr + 0.001, y, bz + z, BEER);
  for (let k = 0; k < 5; k++) f.box(0.006, 0.026, 0.016, xr + 0.001, 0.372, bz - 0.02 - k * 0.026, C.gold);
  for (let k = 0; k < 4; k++) f.box(0.006, 0.008, 0.09 - (k % 2) * 0.03, xr + 0.001, 0.29 + k * 0.018, bz - 0.075, C.cream);
  for (const x of [-0.22, 0, 0.22]) { f.box(0.08, 0.14, 0.006, bx + x, 0.27, bz - D / 2 - 0.002, C.win, true); f.box(0.1, 0.014, 0.012, bx + x, 0.41, bz - D / 2 - 0.004, C.cream); }
  for (const x of [-0.2, -0.04]) f.box(0.08, 0.09, 0.006, bx + x, 0.07, bz - D / 2 - 0.002, C.win, true);
  f.box(0.08, 0.16, 0.006, bx + 0.12, 0, bz - D / 2 - 0.002, C.door); for (const z of [-0.09, 0.09]) f.box(0.006, 0.14, 0.08, bx - W / 2 - 0.002, 0.27, bz + z, C.win, true);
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
    f.box(0.08, 0.15, 0.006, bx + x, 0.26, zf + 0.002, C.win, true);
    f.box(0.004, 0.15, 0.008, bx + x, 0.26, zf + 0.004, C.cream); f.box(0.1, 0.018, 0.012, bx + x, 0.41, zf + 0.004, C.cream); f.box(0.09, 0.008, 0.012, bx + x, 0.25, zf + 0.004, C.cream);
    f.box(0.1, 0.006, 0.035, bx + x, 0.25, zf + 0.022, IRON); f.box(0.1, 0.006, 0.004, bx + x, 0.3, zf + 0.038, IRON);
    for (let k = 0; k < 5; k++) f.box(0.004, 0.05, 0.004, bx + x - 0.045 + k * 0.0225, 0.252, zf + 0.038, IRON);
  }
  // le store rayé de la terrasse et son lambrequin festonné
  for (let k = 0; k < 8; k++) {
    f.add(new THREE.BoxGeometry(0.084, 0.008, 0.16), bx - 0.294 + k * 0.084, 0.215, zf + 0.085, k % 2 ? C.white : AWN, false, 0, 0.42);
    for (const t of [-0.021, 0.021]) f.add(new THREE.ConeGeometry(0.02, 0.03, 3).rotateZ(PI), bx - 0.294 + k * 0.084 + t, 0.165, zf + 0.158, k % 2 ? C.white : AWN);
  }
  // les guéridons de marbre, les chaises de bistrot, les clients (haut-de-forme, canotier), les bocks
  for (const [x, z] of [[-0.33, 0.2], [-0.13, 0.31], [0.05, 0.2]]) bistro(f, x, z, 0xf2efe8, IRON, 0.07, 0.042);
  chair(f, -0.39, 0.16, 0.9, 0x6a4430); chair(f, -0.27, 0.26, PI + 0.8, 0x6a4430); chair(f, 0.11, 0.16, -0.9, 0x6a4430); chair(f, -0.18, 0.35, PI - 0.9, 0x6a4430);
  sitter(K, f, -0.39, 0.16, 0.9, 0x2a2a30, { y: 0.051, toast: 0.5, hat: 'top', hatColor: 0x1e1e22, legs: 0x3a3a40, mug: 0xf0e8c0 });
  sitter(K, f, -0.27, 0.26, PI + 0.8, 0x8a5a7a, { y: 0.051, table: true, legs: 0x5a3a4a, hat: 'brim', hatColor: 0xf0e0b0 });
  sitter(K, f, 0.11, 0.16, -0.9, 0x5a6a48, { y: 0.051, toast: 1.9, hat: 'brim', hatColor: 0xe8d8a0, mug: 0xf0e8c0 });
  for (const [x, z] of [[-0.32, 0.19], [-0.34, 0.215], [-0.12, 0.3], [0.04, 0.19]]) { f.cyl(0.009, 0.007, 0.03, 6, x, 0.078, z, BEER); f.cyl(0.009, 0.009, 0.006, 6, x, 0.108, z, FOAM); }
  // le journal oublié sur le guéridon, le garçon au long tablier blanc et son plateau, l'ardoise du plat du jour
  f.box(0.04, 0.003, 0.03, -0.14, 0.078, 0.32, C.white);
  waiter(f, -0.02, 0.33, -2.4, 0x1e1e22, 0x1e1e22, 0xb8b8c0, (g) => { for (const dx of [-0.013, 0.013]) { g.cyl(0.008, 0.006, 0.025, 6, 0.037 + dx, 0.217, 0, BEER); g.cyl(0.008, 0.008, 0.005, 6, 0.037 + dx, 0.242, 0, FOAM); } });
  f.add(new THREE.BoxGeometry(0.07, 0.1, 0.006), 0.17, 0.05, 0.38, 0x2a3030, false, 0, -0.18); f.box(0.076, 0.008, 0.008, 0.17, 0.098, 0.371, C.wood);
  for (let k = 0; k < 3; k++) f.box(0.05 - (k % 2) * 0.016, 0.004, 0.003, 0.17, 0.034 + k * 0.018, 0.387 - k * 0.0033, C.white);
  // la trappe de la cave ouverte, le livreur qui y pousse un fût ; le haquet et son cheval de trait
  f.box(0.1, 0.004, 0.07, 0.23, -0.003, 0.01, 0x2a2420); f.add(new THREE.BoxGeometry(0.1, 0.005, 0.07), 0.23, 0.034, -0.032, C.darkwood, false, 0, 1.35);
  barrel(f, 0.23, 0, 0.085, 0.032, 0.09, 0x9a6a44, true);
  person(f, 0.23, 0.165, PI, [0x5a6a48, 0x6a5a48, 0x4a5a6a][v], { arms: 'front', hat: 'cap', hatColor: 0x3a3a3a });
  const wx = 0.395, wz = -0.12;
  f.box(0.14, 0.012, 0.26, wx, 0.07, wz, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.03, 0.26, wx + s * 0.065, 0.082, wz, C.darkwood);
  for (const z of [-0.08, 0.08]) for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10).rotateZ(PI / 2), wx + s * 0.078, 0.045, wz + z, dk(C.wood, 0.75));
  for (const [z, y] of [[-0.08, 0.082], [0.0, 0.082], [0.08, 0.082], [-0.04, 0.145], [0.04, 0.145]]) for (const s of [-1, 1]) barrel(f, wx + s * 0.032, y, wz + z - 0.02, 0.026, 0.07, 0xa87a50, true);
  horse(f.sub(wx, wz + 0.27, -PI / 2), 0x8a5a3a, 0xe8dcc0);
  f.tube([wx - 0.04, 0.08, wz + 0.13], [wx - 0.03, 0.1, wz + 0.22], 0.004, C.darkwood); f.tube([wx + 0.04, 0.08, wz + 0.13], [wx + 0.03, 0.1, wz + 0.22], 0.004, C.darkwood);
  // la colonne d'affiches, le réverbère à gaz, le chat sur l'appui de fenêtre, les bacs de lauriers
  f.cyl(0.05, 0.055, 0.24, 10, -0.43, 0, 0.36, 0x3f6a4a); f.cyl(0.058, 0.058, 0.02, 10, -0.43, 0.24, 0.36, 0x3f6a4a);
  f.add(new THREE.SphereGeometry(0.05, 10, 4, 0, PI * 2, 0, PI / 2), -0.43, 0.26, 0.36, 0x3f6a4a); f.cyl(0.006, 0.01, 0.03, 5, -0.43, 0.3, 0.36, C.gold);
  for (let k = 0; k < 3; k++) f.add(new THREE.CylinderGeometry(0.052, 0.052, 0.1, 10, 1, true, k * 1.2 - 0.4, 0.9), -0.43, 0.12, 0.36, [0xf2e0a0, 0xe8a07a, 0xc8d8e8][k]);
  f.cyl(0.007, 0.01, 0.34, 5, -0.465, 0, 0.23, IRON); f.box(0.04, 0.05, 0.04, -0.465, 0.34, 0.23, 0xffe2a0, true); f.cone(0.03, 0.03, 4, -0.465, 0.39, 0.23, IRON);
  f.box(0.03, 0.018, 0.016, bx + 0.24, 0.256, zf + 0.025, 0x3a3a3a); f.box(0.014, 0.014, 0.012, bx + 0.255, 0.274, zf + 0.025, 0x3a3a3a);
  f.box(0.05, 0.05, 0.05, -0.46, 0, zf + 0.04, 0x8a6a4a); f.ball(0.04, -0.46, 0.09, zf + 0.04, LEAF, false, 1, 1.2, 1);
  if (K.far) far3(K.far(), BRICK, AWN, PAINT);
}
function far3(q: Parts, BRICK: number, AWN: number, PAINT: number) {
  const f = new Fr(q);
  f.box(0.98, 0.006, 0.5, 0, -0.006, 0.18, 0xb8b0a4);
  f.box(0.7, 0.48, 0.4, -0.11, 0, -0.27, BRICK); f.gable(0.79, 0.21, 0.48, -0.11, 0.48, -0.27, C.slate);
  for (const y of [0.22, 0.46]) f.box(0.712, 0.022, 0.412, -0.11, y, -0.27, C.cream);
  for (const x of [-0.24, 0, 0.24]) f.box(0.08, 0.15, 0.006, x - 0.11, 0.26, -0.068, C.win, true);
  for (const x of [-0.2, 0, 0.2]) { f.box(0.09, 0.09, 0.1, x - 0.11, 0.49, -0.1, C.cream); f.box(0.052, 0.056, 0.004, x - 0.11, 0.51, -0.048, C.win, true); f.sub(x - 0.11, -0.1, PI / 2).gable(0.14, 0.05, 0.12, 0, 0.578, 0, dk(C.slate, 0.85)); }
  for (const x of [-0.39, 0.17]) f.box(0.075, 0.22, 0.075, x, 0.5, -0.31, C.darkbrick);
  f.box(0.68, 0.22, 0.012, -0.11, 0, -0.066, PAINT); for (const x of [-0.33, 0.11]) f.box(0.22, 0.15, 0.008, x, 0.03, -0.058, 0xffd890, true);
  for (let k = 0; k < 8; k++) f.add(new THREE.BoxGeometry(0.084, 0.01, 0.16), -0.404 + k * 0.084, 0.21, 0.015, k % 2 ? C.white : AWN, false, 0, 0.42);
  f.box(0.005, 0.172, 0.282, 0.241, 0.264, -0.27, PAINT); f.box(0.008, 0.09, 0.06, 0.241, 0.28, -0.2, BEER);
  for (const [x, z] of [[-0.33, 0.2], [-0.13, 0.31], [0.05, 0.2]]) f.box(0.075, 0.075, 0.075, x, 0, z, 0xe8e4dc);
  for (const [x, z, c] of [[-0.39, 0.15, 0x2a2a30], [-0.27, 0.27, 0x8a5a7a], [0.12, 0.15, 0x5a6a48], [-0.02, 0.34, 0x1e1e22], [0.23, 0.17, 0x5a6a48]]) blob(f, x, z, 0.06, c);
  f.box(0.14, 0.12, 0.26, 0.395, 0.03, -0.12, 0x9a6f4a); f.box(0.055, 0.09, 0.2, 0.395, 0.05, 0.16, 0x8a5a3a);
  f.cyl(0.055, 0.055, 0.29, 6, -0.43, 0, 0.36, 0x3f6a4a); f.box(0.012, 0.34, 0.012, -0.465, 0, 0.23, IRON); f.box(0.04, 0.05, 0.04, -0.465, 0.34, 0.23, 0xffe2a0, true);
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
  f.box(W - 0.02, 0.2, 0.006, bx, 0.025, zf + 0.002, 0xffdca0, true);
  for (let k = 0; k < 6; k++) f.box(0.014, 0.22, 0.014, bx - W / 2 + 0.02 + k * 0.152, 0.02, zf + 0.006, 0x2a2a2e);
  f.box(W - 0.02, 0.012, 0.014, bx, 0.22, zf + 0.006, 0x2a2a2e);
  // dans la vitrine, les gâteaux sur leurs présentoirs et le percolateur, en ombres sur la lumière
  for (const x of [-0.3, -0.18, 0.02]) { f.cyl(0.03, 0.03, 0.005, 8, bx + x, 0.07, zf + 0.012, C.white); f.cyl(0.022, 0.024, 0.022, 8, bx + x, 0.075, zf + 0.012, [0xd84a6a, 0x8a5a3a, 0xf2c84b][Math.round((x + 0.3) * 6) % 3]); f.box(0.006, 0.05, 0.006, bx + x, 0.02, zf + 0.012, 0x8a8a90); }
  f.box(0.09, 0.07, 0.03, bx + 0.24, 0.06, zf + 0.012, 0xb8bcc2); f.box(0.08, 0.012, 0.03, bx + 0.24, 0.13, zf + 0.012, 0xc87a3a); f.box(0.12, 0.06, 0.03, bx + 0.24, 0, zf + 0.012, 0x6a4430);
  // les étages : porte-fenêtre et balcon filant, jardinières fleuries, un linge qui sèche
  for (const y of [0.29, 0.52]) {
    for (const x of [-0.28, -0.04, 0.2]) { f.box(0.1, 0.15, 0.006, bx + x, y, zf + 0.002, C.win, true); f.box(0.005, 0.15, 0.008, bx + x, y, zf + 0.004, C.white); f.box(0.12, 0.012, 0.01, bx + x, y + 0.15, zf + 0.004, TRIM); }
    f.box(W - 0.08, 0.008, 0.06, bx, y - 0.008, zf + 0.03, TRIM);
    f.box(W - 0.08, 0.004, 0.004, bx, y + 0.06, zf + 0.06, 0x2a2a2e);
    for (let k = 0; k < 11; k++) f.box(0.003, 0.06, 0.003, bx - W / 2 + 0.05 + k * 0.07, y, zf + 0.06, 0x2a2a2e);
    for (const x of [-0.16, 0.08]) { f.box(0.06, 0.025, 0.025, bx + x, y, zf + 0.04, C.terracotta); flowers(f, bx + x, y + 0.03, zf + 0.04, 3, 0.05, Math.round(y * 100 + x * 10)); }
  }
  f.tube([bx + 0.15, 0.6, zf + 0.06], [bx + 0.33, 0.6, zf + 0.06], 0.002, 0xe8e8e8, false, 3);
  for (const [x, c] of [[0.19, 0xff8a8a], [0.25, 0x8ac8ff], [0.3, 0xffffff]] as number[][]) f.box(0.03, 0.04, 0.003, bx + x, 0.56, zf + 0.06, c);
  // les côtés et l'arrière : fenêtres à appui, la descente d'eau, le bloc de climatisation, la porte de service
  for (const y of [0.3, 0.53]) {
    for (const s of [-1, 1]) for (const z of [-0.1, 0.09]) { const x = bx + s * (W / 2 + 0.002); f.box(0.006, 0.13, 0.08, x, y, bz + z, C.win, true); f.box(0.016, 0.01, 0.1, x, y - 0.01, bz + z, TRIM); f.box(0.008, 0.13, 0.004, x, y, bz + z, C.white); }
    for (const x of [-0.26, 0, 0.26]) { f.box(0.09, 0.13, 0.006, bx + x, y, bz - D / 2 - 0.002, C.win, true); f.box(0.11, 0.01, 0.014, bx + x, y - 0.01, bz - D / 2 - 0.004, TRIM); }
  }
  f.box(0.012, 0.72, 0.012, bx + W / 2 + 0.006, 0, bz + 0.175, dk(WALL, 0.7)); f.box(0.03, 0.05, 0.07, bx + W / 2 + 0.018, 0.15, bz - 0.12, 0xd8dade); f.box(0.002, 0.036, 0.05, bx + W / 2 + 0.034, 0.157, bz - 0.12, 0x5a5e66);
  f.box(0.08, 0.17, 0.006, bx + 0.1, 0, bz - D / 2 - 0.002, 0x5a6a72);
  // la vitrine tourne au coin de la rue
  f.box(0.006, 0.17, 0.17, bx + W / 2 + 0.002, 0.03, bz + 0.07, 0xffdca0, true); for (const z of [-0.015, 0.07, 0.155]) f.box(0.012, 0.19, 0.01, bx + W / 2 + 0.004, 0.02, bz + z, 0x2a2a2e); f.box(0.014, 0.012, 0.18, bx + W / 2 + 0.004, 0.2, bz + 0.07, 0x2a2a2e);
  // le toit-terrasse : le gravier, l'acrotère, les bacs, la chaise longue, la verrière allumée, l'antenne, la souche de cheminée
  f.box(W - 0.02, 0.006, D - 0.02, bx, 0.75, bz, 0x8e8c8a);
  for (const s of [-1, 1]) { f.box(W + 0.01, 0.036, 0.012, bx, 0.75, bz + s * (D / 2), dk(WALL, 0.85)); f.box(0.012, 0.036, D, bx + s * (W / 2), 0.75, bz, dk(WALL, 0.85)); }
  for (const x of [-0.32, 0.31]) { f.box(0.09, 0.04, 0.05, bx + x, 0.75, bz + 0.12, 0x8a6a4a); f.ball(0.042, bx + x, 0.815, bz + 0.12, LEAF, false, 1.2, 0.8, 1); }
  f.box(0.14, 0.03, 0.1, bx - 0.05, 0.756, bz - 0.08, dk(WALL, 0.8)); f.box(0.12, 0.006, 0.08, bx - 0.05, 0.786, bz - 0.08, 0x9ac0d0, true);
  f.box(0.05, 0.012, 0.09, bx + 0.14, 0.768, bz - 0.02, PA); f.add(new THREE.BoxGeometry(0.05, 0.012, 0.06), bx + 0.14, 0.794, bz - 0.085, PA, false, 0, 0.9);
  f.box(0.06, 0.12, 0.06, bx + 0.3, 0.75, bz - 0.1, dk(WALL, 0.9)); f.tube([bx - 0.3, 0.75, bz - 0.12], [bx - 0.3, 0.92, bz - 0.12], 0.004, IRON, false, 3);
  f.box(0.12, 0.004, 0.004, bx - 0.3, 0.9, bz - 0.12, IRON);
  // les lettres au néon, « CAFÉ », sur leur châssis au bord du toit
  {
    const lz = zf + 0.002, ly = 0.8, N1 = [0xff5a8a, 0x5ae0f0, 0xffb04a][v], N2 = 0xffe08a;
    f.box(0.4, 0.006, 0.006, bx, ly - 0.008, lz, 0x2a2a30); for (const x of [-0.18, -0.06, 0.06, 0.18]) f.box(0.006, 0.05, 0.006, bx + x, 0.75, lz - 0.004, 0x2a2a30);
    // [lettre, x, y, largeur, hauteur] dans une grille de 0,06 × 0,08
    const bars: [number, number, number, number, number][] = [[0, 0.005, 0.04, 0.01, 0.08], [0, 0.03, 0.075, 0.05, 0.01], [0, 0.03, 0.005, 0.05, 0.01],
      [1, 0.005, 0.04, 0.01, 0.08], [1, 0.055, 0.04, 0.01, 0.08], [1, 0.03, 0.075, 0.05, 0.01], [1, 0.03, 0.04, 0.05, 0.01],
      [2, 0.005, 0.04, 0.01, 0.08], [2, 0.03, 0.075, 0.05, 0.01], [2, 0.026, 0.04, 0.04, 0.01],
      [3, 0.005, 0.04, 0.01, 0.08], [3, 0.03, 0.075, 0.05, 0.01], [3, 0.026, 0.04, 0.04, 0.01], [3, 0.03, 0.005, 0.05, 0.01], [3, 0.034, 0.095, 0.022, 0.01]];
    for (const [l, x, y, w, h] of bars) f.box(w, h, 0.01, bx - 0.19 + l * 0.105 + x, ly + y - h / 2, lz, l % 2 ? N2 : N1, 'neon');
  }
  // le store de la terrasse
  for (let k = 0; k < 9; k++) f.add(new THREE.BoxGeometry(0.087, 0.008, 0.15), bx - 0.348 + k * 0.087, 0.23, zf + 0.08, k % 2 ? PB : PA, false, 0, 0.36);
  // la terrasse : guéridons, chaises, parasols, les clients, les tasses ; la guirlande de lampions entre deux mâts
  const tables: [number, number, number][] = [[-0.34, 0.2, 0], [-0.09, 0.3, 1], [0.18, 0.17, 2]];
  for (const [x, z, i] of tables) {
    bistro(f, x, z, 0xf4f2ee, 0x3a3a40, 0.07, 0.045);
    parasol(f, x, z, 0.24, 0.12, i === 1 ? PB : PA, i === 1 ? PA : PB);
  }
  chair(f, -0.4, 0.15, 0.8, 0x3a6a8a); chair(f, -0.27, 0.26, -PI + 0.8, 0x3a6a8a); chair(f, -0.15, 0.38, PI - 0.6, 0x3a6a8a); chair(f, 0.24, 0.22, -PI + 0.8, 0x3a6a8a);
  sitter(K, f, -0.4, 0.15, 0.8, 0xd84a6a, { y: 0.051, toast: 0.4, legs: 0x2a3a5a, mug: C.white });
  sitter(K, f, -0.27, 0.26, -PI + 0.8, 0x4a8ac8, { y: 0.051, table: true, legs: 0x3a3a40 });
  sitter(K, f, -0.15, 0.38, PI - 0.6, 0xf2c84b, { y: 0.051, table: true, legs: 0x4a6a3a });
  sitter(K, f, 0.24, 0.22, -PI + 0.8, 0x6a4a8a, { y: 0.051, toast: 1.7, legs: 0x2a2a30, mug: C.white });
  f.box(0.05, 0.003, 0.035, -0.08, 0.078, 0.29, 0xe8e4d8); f.box(0.002, 0.003, 0.03, -0.08, 0.08, 0.29, 0x2a2a2e);
  for (const [x, z] of [[-0.35, 0.19], [-0.32, 0.22], [-0.1, 0.32], [0.17, 0.18], [0.2, 0.16]]) { f.cyl(0.008, 0.006, 0.012, 6, x, 0.078, z, C.white); f.cyl(0.012, 0.012, 0.002, 7, x, 0.078, z, C.white); }
  f.box(0.012, 0.3, 0.012, -0.47, 0, 0.46, 0x3a3a40); f.box(0.012, 0.3, 0.012, 0.47, 0, 0.46, 0x3a3a40);
  garland(f, [-0.47, 0.3, 0.46], [0.47, 0.3, 0.46], 9, 17 + v);
  // le serveur au plateau, l'ardoise du menu, le scooter, le vélo, les bacs d'oliviers
  waiter(f, 0.07, 0.3, 0.5, 0x2a2a2e, 0x1e1e22, 0xc8ccd0, (g) => { for (const dx of [-0.013, 0.013]) g.cyl(0.008, 0.006, 0.012, 6, 0.037 + dx, 0.217, 0, C.white); });
  f.add(new THREE.BoxGeometry(0.07, 0.11, 0.005), 0.1, 0.055, 0.43, 0x2a3030, false, 0, -0.18, 0.2); for (let k = 0; k < 3; k++) f.box(0.046 - (k % 2) * 0.014, 0.004, 0.003, 0.101, 0.04 + k * 0.02, 0.437 - k * 0.0036, C.white, false, 0, 0.2);
  // le triporteur du glacier au bout de la terrasse, ses cornets et son petit parasol, la glacière derrière lui
  { const g = f.sub(0.385, 0.36, -0.35), IC = [0xf2a6c8, 0x8ad0c8, 0xf2c84b][v];
    g.box(0.11, 0.06, 0.07, 0, 0.022, 0, IC); g.box(0.115, 0.008, 0.075, 0, 0.082, 0, C.white); g.box(0.112, 0.016, 0.004, 0, 0.045, 0.035, C.white);
    for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 9).rotateX(PI / 2), s * 0.03, 0.024, 0.04, 0x2a2a2e);
    for (let k = 0; k < 3; k++) g.ball(0.011, -0.03 + k * 0.024, 0.098, 0.01, [0xf2a6c8, 0xf4ecd0, 0x8a5a3a][k]);
    parasol(g, 0.03, -0.01, 0.23, 0.075, C.white, IC); person(g, -0.005, -0.075, 0, C.white, { arms: 'front', hat: 'cap', hatColor: IC, legs: 0x3a5a8a }); }
  { const g = f.sub(-0.36, 0.42, 0.1);
    for (const dx of [-0.06, 0.06]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(PI / 2), dx, 0.022, 0, 0x2a2a2e);
    g.box(0.12, 0.03, 0.04, 0.0, 0.025, 0, [0x8ad0c8, 0xf2c84b, 0xd84a3e][v]); g.box(0.05, 0.035, 0.04, -0.04, 0.05, 0, [0x8ad0c8, 0xf2c84b, 0xd84a3e][v]);
    g.box(0.016, 0.08, 0.016, 0.055, 0.03, 0, 0x8a8a8a, false, -0.3); g.box(0.008, 0.008, 0.07, 0.07, 0.11, 0, 0x2a2a2e); g.box(0.05, 0.012, 0.03, -0.035, 0.088, 0, 0x5a3a2a); }
  { const g = f.sub(0.4, -0.02, PI / 2 - 0.1);
    for (const dx of [-0.045, 0.045]) g.add(new THREE.TorusGeometry(0.026, 0.003, 4, 10), dx, 0.028, 0, 0x2a2a2e);
    g.tube([-0.045, 0.028, 0], [0.0, 0.07, 0], 0.003, 0x3a8a6a); g.tube([0.0, 0.07, 0], [0.045, 0.028, 0], 0.003, 0x3a8a6a); g.tube([-0.01, 0.028, 0], [0.04, 0.07, 0], 0.003, 0x3a8a6a);
    g.box(0.02, 0.004, 0.01, -0.005, 0.08, 0, 0x2a2a2e); g.box(0.004, 0.004, 0.04, 0.04, 0.082, 0, 0x2a2a2e); }
  for (const x of [-0.44, 0.44]) { f.box(0.06, 0.06, 0.06, x, 0, zf + 0.06, 0x8a7a6a); f.cyl(0.004, 0.006, 0.06, 4, x, 0.06, zf + 0.06, C.darkwood); f.ball(0.045, x, 0.14, zf + 0.06, 0x7a9a5a, false, 1, 1.1, 1); }
  dog(f, -0.02, 0.42, -0.4, 0xe8d8b8);
  if (K.far) far4(K.far(), WALL, PA, PB);
}
function far4(q: Parts, WALL: number, PA: number, PB: number) {
  const f = new Fr(q);
  f.box(0.98, 0.006, 0.56, 0, -0.006, 0.2, 0xc8c4bc);
  f.box(0.8, 0.74, 0.4, -0.06, 0, -0.28, WALL); f.box(0.83, 0.05, 0.43, -0.06, 0.73, -0.28, dk(WALL, 0.75)); f.box(0.77, 0.004, 0.37, -0.06, 0.78, -0.28, 0x8e8c8a);
  f.box(0.78, 0.2, 0.01, -0.06, 0.025, -0.078, 0xffdca0, true); for (let k = 0; k < 4; k++) f.box(0.05, 0.08, 0.012, -0.223 + k * 0.105, 0.8, -0.078, k % 2 ? 0xffe08a : 0xff5a8a, 'neon');
  for (const y of [0.29, 0.52]) {
    for (const x of [-0.34, -0.1, 0.14]) f.box(0.1, 0.15, 0.006, x, y, -0.078, C.win, true);
    for (const z of [-0.38, -0.19]) f.box(0.006, 0.13, 0.08, 0.342, y + 0.01, z, C.win, true);
    f.box(0.72, 0.012, 0.06, -0.06, y - 0.01, -0.05, dk(WALL, 0.86)); f.box(0.72, 0.006, 0.006, -0.06, y + 0.06, -0.02, 0x2a2a2e);
  }
  for (let k = 0; k < 9; k++) f.add(new THREE.BoxGeometry(0.087, 0.01, 0.15), -0.408 + k * 0.087, 0.23, 0, k % 2 ? PB : PA, false, 0, 0.36);
  for (const [x, z, i] of [[-0.34, 0.2, 0], [-0.09, 0.3, 1], [0.18, 0.17, 0]]) for (let k = 0; k < 8; k++) f.add(new THREE.ConeGeometry(0.12, 0.042, 3, 1, true, (k * PI) / 4, PI / 4), x, 0.261, z, (k + i) % 2 ? PA : PB);
  for (const [x, z, c] of [[-0.4, 0.15, 0xd84a6a], [-0.27, 0.26, 0x4a8ac8], [-0.15, 0.38, 0xf2c84b], [0.24, 0.22, 0x6a4a8a], [0.07, 0.3, 0x2a2a2e]]) blob(f, x, z, 0.06, c);
  f.box(0.12, 0.09, 0.08, 0.385, 0, 0.36, C.white); f.box(0.006, 0.14, 0.006, 0.415, 0.09, 0.35, C.white); f.cone(0.075, 0.03, 6, 0.415, 0.23, 0.35, PB); f.box(0.12, 0.08, 0.04, -0.36, 0.01, 0.42, 0x5a5a60);
  for (const x of [-0.44, 0.44]) { f.box(0.06, 0.06, 0.06, x, 0, -0.02, 0x8a7a6a); f.ball(0.045, x, 0.14, -0.02, 0x7a9a5a); }
}

/** Âge futuriste : les étages de la tour, [décalage x, décalage z, rayon], du bas vers le haut */
const LOOPS: [number, number, number][] = [[0.02, 0, 0.2], [-0.02, 0.012, 0.205], [-0.03, -0.01, 0.195], [0.012, -0.012, 0.19], [0.03, 0.006, 0.18]];
const TZ = -0.22, L0 = 0.27, LH = 0.2, TOP = L0 + LOOPS.length * LH;
/** Âge futuriste : le bar à hologrammes */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0][v], NEON2 = [0xf05ab8, 0x7a8aff, 0xffd24a][v], WHITE = 0xeef0f2, GLASS = 0x35506c, LIT = 0x9dc4dc, DARK = 0x2a2e38;
  const ring = (r: number, h: number, x: number, y: number, z: number, c: number) => f.add(new THREE.CylinderGeometry(r, r, h, 20, 1, true), x, y, z, c, 'neon');
  // le parvis clair, son anneau lumineux et ses joints
  f.cyl(0.47, 0.47, 0.006, 24, 0, -0.006, 0.02, 0xd8dce2);
  f.add(new THREE.RingGeometry(0.415, 0.424, 32).rotateX(-PI / 2), 0, 0.002, 0.02, NEON, 'neon');
  for (let k = 0; k < 6; k++) { const a = -1.25 + k * 0.5; f.add(new THREE.PlaneGeometry(0.004, 0.13).rotateX(-PI / 2), Math.sin(a) * 0.35, 0.002, 0.02 + Math.cos(a) * 0.35, 0xa8aeb8, false, 0, 0, a); }
  // la salle du bas : le tambour de verre allumé, ses montants, les rayonnages de bouteilles, la porte, l'auvent à liseré
  f.cyl(0.23, 0.235, 0.24, 18, 0, 0, TZ, WHITE);
  f.add(new THREE.CylinderGeometry(0.235, 0.235, 0.17, 18, 1, true), 0, 0.12, TZ, 0xffd8a8, true);
  for (let k = 0; k < 12; k++) { const a = (k * PI) / 6 + 0.26; f.add(slab(0.01, 0.24, 0.014, true), Math.sin(a) * 0.236, 0.12, TZ + Math.cos(a) * 0.236, DARK, false, 0, 0, a); }
  for (const a of [-1.05, -0.5, 0.5, 1.05]) { f.box(0.09, 0.006, 0.016, Math.sin(a) * 0.236, 0.1, TZ + Math.cos(a) * 0.236, DARK, false, 0, a); for (let k = 0; k < 4; k++) { const b = a - 0.13 + k * 0.087; f.add(slab(0.013, 0.036, 0.01), Math.sin(b) * 0.24, 0.124, TZ + Math.cos(b) * 0.24, [NEON, NEON2, 0x7ad8a8, 0xffb04a][k], 'neon', 0, 0, b); } }
  f.box(0.1, 0.19, 0.012, 0, 0, TZ + 0.232, DARK); f.box(0.003, 0.17, 0.014, 0, 0.01, TZ + 0.233, NEON, 'neon');
  f.cyl(0.29, 0.275, 0.022, 20, 0, 0.24, TZ, WHITE); ring(0.291, 0.007, 0, 0.247, TZ, NEON);
  // les étages décalés : verre sombre, panneaux qui s'allument chacun à son heure, dalle blanche à liseré, balcons plantés
  LOOPS.forEach(([dx, dz, r], i) => {
    const y = L0 + i * LH, z = TZ + dz;
    f.add(new THREE.CylinderGeometry(r, r, LH - 0.02, 18, 1, true), dx, y + LH / 2 - 0.01, z, GLASS);
    for (let k = 0; k < 9; k++) if (H(k + i * 9, 61 + v) > 0.3) f.add(new THREE.CylinderGeometry(r + 0.003, r + 0.003, 0.12, 3, 1, true, k * 0.698 + 0.06, 0.58), dx, y + 0.09, z, H(k, i + 70) > 0.8 ? NEON2 : LIT, true);
    for (let k = 0; k < 9; k++) f.add(slab(0.007, LH - 0.02, 0.008), dx + Math.sin(k * 0.698) * (r + 0.003), y + LH / 2 - 0.01, z + Math.cos(k * 0.698) * (r + 0.003), WHITE, false, 0, 0, k * 0.698);
    f.cyl(r + 0.032, r + 0.024, 0.02, 20, dx, y + LH - 0.02, z, WHITE); ring(r + 0.033, 0.006, dx, y + LH - 0.012, z, i % 2 ? NEON2 : NEON);
    if (i < 4) { const a = [0.9, -0.7, 0.3, -1.1][i]; for (let k = 0; k < 3; k++) f.ball(0.02, dx + Math.sin(a + k * 0.14) * (r + 0.018), y + 0.012, z + Math.cos(a + k * 0.14) * (r + 0.018), k % 2 ? 0x5aa86a : 0x4a9a6a, false, 1, 0.9, 1); }
  });
  // le bar du toit : garde-corps, banquettes, deux clients, l'arbre en pot, le petit fanion aux couleurs du village
  const [tx, tdz] = LOOPS[LOOPS.length - 1], tz = TZ + tdz;
  for (let k = 0; k < 8; k++) f.box(0.004, 0.045, 0.004, tx + Math.sin(k * PI / 4) * 0.2, TOP, tz + Math.cos(k * PI / 4) * 0.2, 0xc8ccd0);
  ring(0.202, 0.006, tx, TOP + 0.046, tz, NEON);
  for (const [x, z, ry] of [[-0.09, 0.09, 2.2], [0.1, 0.08, -2.4]] as number[][]) { f.box(0.07, 0.03, 0.05, tx + x, TOP, tz + z, NEON2, false, 0, ry); sitter(K, f, tx + x, tz + z, ry, x < 0 ? 0xf2c84b : 0x5a7ad8, x < 0 ? { y: TOP + 0.03, toast: 0.9, mug: NEON } : { y: TOP + 0.03 }); }
  f.cyl(0.024, 0.028, 0.04, 8, tx - 0.13, TOP, tz - 0.09, DARK); f.ball(0.04, tx - 0.13, TOP + 0.07, tz - 0.09, 0x5aa86a, false, 1, 1.1, 1);
  f.cyl(0.003, 0.003, 0.14, 4, tx + 0.13, TOP, tz - 0.11, 0xc8ccd0); f.box(0.004, 0.035, 0.055, tx + 0.13, TOP + 0.1, tz - 0.08, TEAM_FLAG);
  // la chope holographique géante : le projecteur, ses rayons, la chope qui tourne lentement au-dessus de la ville
  f.cyl(0.035, 0.05, 0.03, 10, tx, TOP, tz, DARK); ring(0.036, 0.006, tx, TOP + 0.032, tz, NEON);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; f.tube([tx + Math.sin(a) * 0.02, TOP + 0.03, tz + Math.cos(a) * 0.02], [tx + Math.sin(a) * 0.075, TOP + 0.13, tz + Math.cos(a) * 0.075], 0.0018, NEON, 'neon', 3); }
  {
    const y = TOP + 0.14, piv = f.w(tx, y, tz), g = f.on(K.turn(piv, [0, 1, 0], 0.45), piv);
    g.cyl(0.05, 0.03, 0.012, 8, tx, y - 0.012, tz, DARK);
    g.cyl(0.08, 0.074, 0.15, 10, tx, y, tz, 0xffb63a, 'neon');
    for (const u of [0.012, 0.128]) g.add(new THREE.CylinderGeometry(0.084, 0.084, 0.01, 10, 1, true), tx, y + u, tz, NEON, 'neon');
    for (const [dx, dz, r] of [[0, 0, 0.062], [0.045, 0.02, 0.036], [-0.04, 0.03, 0.036], [-0.01, -0.045, 0.036]]) g.ball(r, tx + dx, y + 0.16, tz + dz, 0xc4cad6, 'neon', 1, 0.6, 1);
    g.add(new THREE.TorusGeometry(0.045, 0.012, 4, 8, PI).rotateZ(-PI / 2), tx + 0.078, y + 0.076, tz, NEON, 'neon');
  }
  // l'enseigne verticale au flanc de la tour
  f.box(0.03, 0.72, 0.07, 0.262, 0.32, TZ + 0.1, DARK); for (const y of [0.4, 0.94]) f.box(0.09, 0.012, 0.012, 0.215, y, TZ + 0.1, DARK);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) f.add(new THREE.PlaneGeometry(0.05, 0.07), 0.262 + s * 0.0165, 0.38 + k * 0.096, TZ + 0.1, k % 2 ? NEON : NEON2, 'neon', 0, 0, (s * PI) / 2);
  // le comptoir rond, ses liserés, le robot barman qui secoue son shaker, les verres
  const cx = 0, cz = 0.25, CR = 0.13;
  f.add(new THREE.CylinderGeometry(CR, CR * 0.94, 0.08, 20, 1, true), cx, 0.04, cz, WHITE);
  f.add(new THREE.TorusGeometry(CR, 0.024, 4, 20).rotateX(PI / 2).scale(1, 0.45, 1), cx, 0.086, cz, 0xf6f8fa);
  ring(CR + 0.003, 0.007, cx, 0.02, cz, NEON); ring(CR + 0.004, 0.007, cx, 0.062, cz, NEON2);
  f.cyl(0.03, 0.045, 0.1, 8, cx, 0, cz, DARK); f.ball(0.034, cx, 0.135, cz, WHITE, false, 1, 0.9, 1); f.box(0.04, 0.012, 0.008, cx, 0.13, cz + 0.029, NEON, 'neon');
  f.cyl(0.002, 0.002, 0.03, 4, cx, 0.16, cz, 0xc8ccd0); f.ball(0.006, cx, 0.193, cz, NEON2, 'neon');
  f.tube([cx + 0.03, 0.095, cz], [cx + 0.075, 0.1, cz + 0.045], 0.007, 0xc8ccd0); f.tube([cx + 0.075, 0.1, cz + 0.045], [cx + 0.085, 0.115, cz + 0.085], 0.006, 0xc8ccd0);
  {
    const sh = f.w(cx - 0.034, 0.1, cz), draw = (q: Parts) => { const h = f.on(q, [0, 0, 0]); h.tube([cx - 0.034, 0.1, cz], [cx - 0.06, 0.14, cz + 0.05], 0.007, 0xc8ccd0); h.cyl(0.012, 0.009, 0.034, 7, cx - 0.062, 0.138, cz + 0.055, 0xe8ecf0); h.cyl(0.006, 0.01, 0.01, 7, cx - 0.062, 0.172, cz + 0.055, NEON2); };
    if (K.fan) K.fan(draw, sh, [1, 0, 0], 0.5, 2.6, 0.4); else draw(p);
  }
  for (let k = 0; k < 6; k++) { const a = -1.7 + k * 0.68; f.cyl(0.008, 0.005, 0.026, 6, cx + Math.sin(a) * CR, 0.096, cz + Math.cos(a) * CR, [NEON, NEON2, 0xffd890][k % 3], 'neon'); }
  // les tabourets à anneau de lumière, les clients
  const seats: [number, number, number][] = [[-1.45, 0x5a7ad8, 0.2], [-0.5, 0xf2c84b, 1.3], [0.42, 0xd84a6a, 0.8], [1.4, 0x7ad8a8, 2.1]];
  for (const [a, c, ph] of seats) {
    const x = cx + Math.sin(a) * 0.2, z = cz + Math.cos(a) * 0.2;
    f.cyl(0.026, 0.026, 0.01, 10, x, 0.046, z, DARK); f.cyl(0.004, 0.012, 0.046, 5, x, 0, z, 0xc8ccd0); f.add(new THREE.CylinderGeometry(0.028, 0.028, 0.006, 10, 1, true), x, 0.043, z, NEON, 'neon');
    sitter(K, f, x, z, a + PI, c, a === -0.5 ? { y: 0.056, table: true } : { y: 0.056, toast: ph, mug: NEON2 });
  }
  // la danseuse holographique qui tourne sur son socle, à droite, entre ses rayons
  const hx = 0.37, hz = 0.27;
  f.cyl(0.06, 0.07, 0.03, 12, hx, 0, hz, DARK); ring(0.061, 0.007, hx, 0.028, hz, NEON2); ring(0.06, 0.005, hx, 0.3, hz, NEON2);
  for (let k = 0; k < 5; k++) { const a = k * 1.257; f.tube([hx + Math.sin(a) * 0.06, 0.03, hz + Math.cos(a) * 0.06], [hx + Math.sin(a) * 0.06, 0.3, hz + Math.cos(a) * 0.06], 0.0014, NEON2, 'neon', 3); }
  {
    const piv = f.w(hx, 0.03, hz), g = f.on(K.turn(piv, [0, 1, 0], 0.9), piv);
    g.cyl(0.02, 0.02, 0.006, 6, hx, 0.03, hz, DARK); g.tube([hx, 0.035, hz], [hx - 0.004, 0.115, hz], 0.007, NEON, 'neon', 4); g.tube([hx, 0.115, hz], [hx + 0.036, 0.085, hz + 0.014], 0.006, NEON, 'neon', 4); g.tube([hx + 0.036, 0.085, hz + 0.014], [hx + 0.008, 0.07, hz + 0.006], 0.005, NEON, 'neon', 4);
    g.cone(0.042, 0.045, 8, hx, 0.105, hz, NEON2, 'neon'); g.cyl(0.018, 0.011, 0.05, 6, hx, 0.14, hz, NEON2, 'neon'); g.ball(0.017, hx, 0.212, hz, NEON, 'neon'); g.ball(0.009, hx, 0.234, hz - 0.004, NEON2, 'neon');
    g.tube([hx - 0.016, 0.185, hz], [hx - 0.034, 0.23, hz + 0.004], 0.0045, NEON, 'neon', 4); g.tube([hx - 0.034, 0.23, hz + 0.004], [hx - 0.006, 0.262, hz], 0.004, NEON, 'neon', 4);
    g.tube([hx + 0.016, 0.185, hz], [hx + 0.052, 0.2, hz + 0.008], 0.0045, NEON, 'neon', 4);
  }
  // la marmite des nouilles qui fume, sous son petit toit, à gauche ; le cuisinier, les bols
  f.box(0.08, 0.08, 0.15, -0.36, 0, 0.1, WHITE); f.box(0.09, 0.006, 0.16, -0.36, 0.08, 0.1, DARK); f.box(0.003, 0.03, 0.13, -0.319, 0.03, 0.1, NEON2, 'neon');
  f.cyl(0.032, 0.028, 0.045, 8, -0.365, 0.086, 0.065, 0xc8ccd0); K.smoke(...f.w(-0.365, 0.15, 0.065), 1);
  f.add(new THREE.TorusGeometry(0.033, 0.004, 3, 10).rotateX(PI / 2), -0.365, 0.09, 0.065, 0xff6a3a, 'neon');
  for (let k = 0; k < 3; k++) f.cyl(0.013, 0.008, 0.013, 6, -0.345, 0.086, 0.115 + k * 0.026, 0xf4ecd8);
  for (const z of [0.03, 0.17]) f.cyl(0.003, 0.003, 0.2, 4, -0.4, 0.08, z, 0xc8ccd0);
  f.add(new THREE.BoxGeometry(0.13, 0.007, 0.18), -0.365, 0.285, 0.1, WHITE, false, -0.14); f.box(0.004, 0.012, 0.18, -0.3, 0.268, 0.1, NEON, 'neon');
  person(f, -0.44, 0.09, PI / 2, 0x4a5a7a, { arms: 'front', hat: 'cap', hatColor: NEON });
  // celle qui attend son bol, le couple qui arrive, le drone livreur, les bornes, les plantes
  person(f, -0.25, 0.13, -PI / 2, 0x7a5ad8, { arms: 'one', legs: 0x2a2e38 });
  person(f, -0.3, 0.36, 2.2, 0xd8dce2, { legs: 0x3a5a8a }); person(f, -0.23, 0.39, 2.4, 0xf08a5a, { arms: 'one', legs: 0x2a2e38 });
  { const dx = -0.4, dy = 0.46, dz = 0.2;
    f.box(0.05, 0.016, 0.05, dx, dy, dz, DARK); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.box(0.03, 0.004, 0.006, dx + a * 0.035, dy + 0.012, dz + b * 0.035, 0xc8ccd0); f.cyl(0.018, 0.018, 0.002, 8, dx + a * 0.035, dy + 0.018, dz + b * 0.035, 0x9aa0a8); }
    f.box(0.036, 0.034, 0.036, dx, dy - 0.04, dz, 0xe8c08a); f.box(0.037, 0.008, 0.037, dx, dy - 0.026, dz, NEON, 'neon'); f.box(0.002, 0.012, 0.002, dx, dy - 0.006, dz, 0x9aa0a8); }
  for (const x of [-0.13, 0.13]) { f.cyl(0.01, 0.012, 0.07, 6, x, 0, 0.462, DARK); f.cyl(0.011, 0.011, 0.014, 6, x, 0.07, 0.462, NEON, 'neon'); }
  for (const [x, z] of [[0.4, 0.0], [-0.41, 0.24], [0.33, -0.12]]) { f.cyl(0.032, 0.026, 0.045, 8, x, 0, z, WHITE); f.ball(0.04, x, 0.085, z, 0x4a9a6a, false, 1, 1.2, 1); f.ball(0.026, x + 0.012, 0.128, z, 0x5aa86a); }
  if (K.far) far5(K.far(), WHITE, GLASS, LIT, NEON, NEON2);
}
function far5(q: Parts, WHITE: number, GLASS: number, LIT: number, NEON: number, NEON2: number) {
  const f = new Fr(q);
  f.cyl(0.47, 0.47, 0.006, 12, 0, -0.006, 0.02, 0xd8dce2);
  f.cyl(0.235, 0.235, 0.24, 9, 0, 0, TZ, WHITE); f.add(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 9, 1, true), 0, 0.12, TZ, 0xffd8a8, true);
  f.cyl(0.29, 0.28, 0.024, 10, 0, 0.24, TZ, WHITE);
  LOOPS.forEach(([dx, dz, r], i) => {
    const y = L0 + i * LH;
    f.add(new THREE.CylinderGeometry(r, r, LH, 10, 1, true), dx, y + LH / 2, TZ + dz, GLASS);
    f.add(new THREE.CylinderGeometry(r + 0.005, r + 0.005, 0.1, 5, 1, true, i * 1.7, 3.2), dx, y + 0.09, TZ + dz, LIT, true);
    f.cyl(r + 0.032, r + 0.026, 0.02, 10, dx, y + LH - 0.02, TZ + dz, WHITE);
  });
  f.box(0.03, 0.72, 0.07, 0.262, 0.32, TZ + 0.1, NEON2, 'neon');
  f.cyl(0.15, 0.12, 0.09, 9, 0, 0, 0.25, WHITE); f.cyl(0.07, 0.07, 0.03, 6, 0.37, 0, 0.27, 0x2a2e38); f.cyl(0.02, 0.05, 0.12, 5, LOOPS[4][0], TOP, TZ, 0x2a2e38);
  f.box(0.1, 0.09, 0.16, -0.36, 0, 0.1, WHITE); f.box(0.13, 0.012, 0.18, -0.365, 0.28, 0.1, WHITE); f.box(0.004, 0.014, 0.18, -0.3, 0.268, 0.1, NEON, 'neon');
  for (const [x, z, c] of [[-0.2, 0.27, 0x5a7ad8], [-0.1, 0.43, 0xf2c84b], [0.08, 0.43, 0xd84a6a], [0.2, 0.28, 0x7ad8a8], [-0.25, 0.13, 0x7a5ad8]]) blob(f, x, z, 0.06, c);
}

/** La taverne façon maquette, de l'âge 2 à l'âge 5 */
export function tavernModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 2) age2(p, K, v); else if (age === 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}
