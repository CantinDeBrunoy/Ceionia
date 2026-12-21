import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, tiledRoof, lantern, brazier } from './maquette';
import { TEAM_A, TEAM_B, TEAM_BANNER } from './teamPaint';

/**
 * Le poste des gardes de l'Antiquité (kind `police`, âge 1, 2 × 2) façon maquette (chantier des bâtiments détaillés, déc.
 * 2026), dessiné à la taille de sa parcelle (de -1 à 1, façade vers +z) : la caserne des gardes de nuit, qui veillent aussi
 * sur les incendies. Au fond le corps de garde enduit, son portique et l'inscription, la tour de guet et son feu ; à droite
 * la cellule à barreaux ; devant la cour close d'un muret, son portail gardé, l'aire d'exercice (la recrue qui frappe le
 * poteau, l'instructeur), le râtelier des lances et des boucliers, les seaux de cuir et l'échelle des incendies, l'autel
 * des dieux du foyer, l'enseigne qui flotte, la table des gardes au repos, le cheval à l'abreuvoir
 */
const STUCCO = 0xf0e2c4, DADO = 0xb8483a, TILE = 0xd98a6a, PAVE = 0xd8cdb4, EARTH = 0xcdb592, RED = 0xb8322c, BRONZE = 0xc89a4a;

/** Colonne enduite : base, fût, chapiteau */
function column(f: Fr, x: number, z: number, h: number, r = 0.026) {
  f.box(r * 2.6, 0.02, r * 2.6, x, 0, z, STUCCO);
  f.cyl(r * 0.85, r, h - 0.04, 8, x, 0.02, z, STUCCO);
  f.box(r * 2.6, 0.022, r * 2.6, x, h - 0.022, z, STUCCO);
}

/** Garde debout : tunique rouge, casque de bronze, lance et bouclier rectangulaire */
function guard(f: Fr, x: number, z: number, ry: number, body = RED) {
  person(f, x, z, ry, body, { arms: 'one', hat: 'helmet', hatColor: BRONZE });
  const g = f.sub(x, z, ry);
  g.cyl(0.004, 0.004, 0.3, 4, 0.04, 0, 0.012, C.wood); g.cone(0.009, 0.03, 4, 0.04, 0.3, 0.012, IRON);
  g.box(0.05, 0.09, 0.012, -0.045, 0.05, 0.024, RED); g.box(0.012, 0.012, 0.004, -0.045, 0.095, 0.031, BRONZE);
}

/** La recrue qui frappe le poteau d'exercice : le bras qui tient le glaive de bois va et vient */
function recruit(K: ModelKit, f: Fr, x: number, z: number, ry: number) {
  person(f, x, z, ry, 0xe8dcc0, { arms: 'one', hat: 'helmet', hatColor: BRONZE });
  const g = f.sub(x, z, ry);
  g.box(0.012, 0.075, 0.05, 0.044, 0.05, 0.02, RED);
  const sh = g.w(-0.037, 0.13, 0), draw = (q: Parts) => {
    const h = g.on(q, [0, 0, 0]);
    h.box(0.016, 0.016, 0.05, -0.037, 0.122, 0.03, 0xe8dcc0);
    h.box(0.008, 0.008, 0.07, -0.037, 0.125, 0.085, C.wood);
  };
  if (K.fan) K.fan(draw, sh, [Math.cos(f.ry + ry), 0, -Math.sin(f.ry + ry)], 0.6, 1.8, 0.4);
  else draw(f.p);
}

/** Cheval sellé, tourné vers +x local */
function horse(f: Fr, coat: number) {
  f.box(0.15, 0.07, 0.065, -0.01, 0.075, 0, coat);
  f.box(0.04, 0.07, 0.045, 0.08, 0.11, 0, coat, false, -0.5);
  f.box(0.06, 0.03, 0.035, 0.115, 0.15, 0, coat, false, 0.35);
  f.box(0.02, 0.05, 0.012, 0.075, 0.13, 0, dk(coat, 0.55), false, -0.5);
  for (const s of [-1, 1]) for (const dx of [-0.06, 0.05]) f.box(0.016, 0.075, 0.016, dx, 0, s * 0.022, dk(coat, 0.85));
  f.box(0.012, 0.06, 0.012, -0.09, 0.05, 0, dk(coat, 0.5), false, 0.4);
  f.box(0.06, 0.014, 0.072, -0.01, 0.112, 0, RED);
}

export function guardPostModel(p: Parts, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3, f = new Fr(p);
  // le sol : la cour de terre battue, l'allée dallée du portail au portique, le trottoir de dalles sous le portique
  f.box(1.7, 0.004, 1.12, -0.04, -0.002, 0.3, EARTH);
  for (let i = 0; i < 8; i++) f.box(0.2, 0.005, 0.1, -0.1 + (i % 2) * 0.02, 0, 0.88 - i * 0.1, dk(PAVE, 0.9 + H(i, 3) * 0.14), false, 0, (H(i, 4) - 0.5) * 0.1);
  // le corps de garde, au fond : soubassement rouge, enduit, petites fenêtres hautes, toit de tuiles
  const bx = -0.28, bz = -0.6, W = 1.08, D = 0.56, Hb = 0.38;
  f.box(W, Hb, D, bx, 0, bz, STUCCO);
  f.box(W + 0.006, 0.1, D + 0.006, bx, 0, bz, DADO);
  tiledRoof(f.p, bx, f.base + Hb, bz, W, D, 0.18, [TILE, 0xc87858, 0xe0a07a][vv], STUCCO, 0, 5, 0.04);
  for (const x of [-0.4, -0.12, 0.16]) { f.box(0.06, 0.06, 0.01, bx + x, 0.24, bz + D / 2 + 0.002, C.win, true); f.box(0.07, 0.012, 0.016, bx + x, 0.234, bz + D / 2 + 0.004, STUCCO); }
  f.box(0.12, 0.22, 0.012, bx + 0.02, 0.0, bz + D / 2 + 0.004, C.door); f.box(0.15, 0.02, 0.016, bx + 0.02, 0.22, bz + D / 2 + 0.006, dk(STUCCO, 0.85));
  f.box(0.012, 0.06, 0.06, bx - W / 2 - 0.002, 0.24, bz, C.win, true);
  // l'inscription au-dessus de la porte : plaque rouge à lettres d'or
  f.box(0.3, 0.05, 0.01, bx + 0.02, 0.31, bz + D / 2 + 0.006, RED);
  for (let k = 0; k < 7; k++) f.box(0.022, 0.024, 0.004, bx - 0.1 + k * 0.04, 0.323, bz + D / 2 + 0.012, C.gold);
  // le portique : six colonnes, architrave, toit de tuiles en appentis, dallage
  const pz = bz + D / 2 + 0.18;
  f.box(W, 0.02, 0.2, bx, 0, pz - 0.08, PAVE);
  for (let i = 0; i < 6; i++) column(f, bx - W / 2 + 0.06 + i * ((W - 0.12) / 5), pz, 0.3);
  f.box(W, 0.035, 0.05, bx, 0.3, pz, STUCCO); f.box(W, 0.012, 0.052, bx, 0.322, pz, DADO);
  f.add(new THREE.BoxGeometry(W + 0.04, 0.02, 0.24), bx, 0.355, pz - 0.09, TILE, false, 0, 0.32);
  for (let k = 0; k < 9; k++) f.add(new THREE.BoxGeometry(0.016, 0.014, 0.2), bx - W / 2 + 0.02 + k * ((W - 0.04) / 8), 0.36, pz - 0.06, dk(TILE, 0.85), false, 0, 0.32);
  // deux lanternes pendues sous le portique
  for (const x of [-0.3, 0.3]) lantern(f.p, bx + x, f.base + 0.3, pz - 0.04);
  // la tour de guet, au fond à droite : deux étages, fenêtre allumée, toit pointu, feu de veille sur la terrasse couverte
  const tx = 0.62, tz = -0.62;
  f.box(0.3, 0.6, 0.3, tx, 0, tz, STUCCO); f.box(0.306, 0.1, 0.306, tx, 0, tz, DADO);
  for (const y of [0.3, 0.6]) f.box(0.32, 0.02, 0.32, tx, y, tz, dk(STUCCO, 0.88));
  f.box(0.05, 0.08, 0.01, tx, 0.38, tz + 0.152, C.win, true); f.box(0.01, 0.08, 0.05, tx - 0.152, 0.38, tz, C.win, true);
  f.box(0.07, 0.16, 0.01, tx, 0, tz + 0.152, C.door);
  for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) f.box(0.03, 0.16, 0.03, tx + dx, 0.62, tz + dz, STUCCO);
  f.box(0.32, 0.03, 0.32, tx, 0.62, tz, dk(STUCCO, 0.9));
  f.add(new THREE.ConeGeometry(0.25, 0.14, 4).rotateY(PI / 4), tx, 0.88, tz, TILE);
  f.box(0.32, 0.03, 0.32, tx, 0.78, tz, dk(STUCCO, 0.9));
  { const b = new Fr(f.p, tx, tz, 0, 1, f.base + 0.63); b.cyl(0.04, 0.03, 0.04, 8, 0, 0, 0, IRON); b.cone(0.03, 0.06, 5, 0, 0.04, 0, 0xffb15c, true); b.box(0.05, 0.01, 0.05, 0, 0.04, 0, 0xd8582e, true); }
  person(f, tx + 0.08, tz + 0.1, PI * 0.2, RED, { y: 0.65, arms: 'down', hat: 'helmet', hatColor: BRONZE });
  // la cellule, à droite : moellons, porte de chêne cloutée, fenêtre à barreaux, toit de tuiles
  const cx = 0.7, cz = -0.12;
  f.box(0.3, 0.26, 0.26, cx, 0, cz, C.darkstone);
  for (let i = 0; i < 8; i++) f.box(0.07, 0.04, 0.006, cx - 0.12 + (i % 4) * 0.08 + (Math.floor(i / 4) % 2) * 0.03, 0.04 + Math.floor(i / 4) * 0.1, cz + 0.132, dk(C.darkstone, 0.86 + H(i, 9) * 0.16));
  tiledRoof(f.p, cx, f.base + 0.26, cz, 0.3, 0.26, 0.1, TILE, C.darkstone, PI / 2, 3, 0.03);
  f.box(0.012, 0.18, 0.08, cx - 0.152, 0, cz, 0x5a4030); for (let k = 0; k < 4; k++) f.box(0.014, 0.008, 0.008, cx - 0.158, 0.03 + k * 0.045, cz + 0.02, IRON);
  f.box(0.08, 0.05, 0.006, cx, 0.15, cz + 0.132, 0x2a2622); for (let k = 0; k < 4; k++) f.box(0.006, 0.05, 0.008, cx - 0.03 + k * 0.02, 0.15, cz + 0.136, IRON);
  // l'autel des dieux du foyer contre le portique, sa flamme et ses offrandes
  const ax = bx - 0.42, az = pz + 0.12;
  f.box(0.08, 0.1, 0.06, ax, 0, az, 0xe8dcc8); f.box(0.1, 0.02, 0.08, ax, 0.1, az, 0xe8dcc8);
  f.cone(0.016, 0.04, 5, ax, 0.12, az, 0xffb15c, true);
  for (const d of [-0.035, 0.035]) f.cyl(0.01, 0.012, 0.02, 6, ax + d, 0.12, az, 0xa86a4a);
  // l'enseigne aux couleurs du village, qui flotte au bout de sa hampe devant la porte
  f.cyl(0.006, 0.008, 0.6, 5, bx + 0.2, 0, pz + 0.1, C.wood); f.box(0.012, 0.012, 0.14, bx + 0.2, 0.58, pz + 0.1, C.wood);
  f.ball(0.016, bx + 0.2, 0.61, pz + 0.1, C.gold);
  { const s = K.sway(f.w(bx + 0.2, 0.58, pz + 0.1), [0, 0, 1], 0.16, 0.8); s.box(0.006, 0.15, 0.12, 0, -0.16, 0, TEAM_BANNER); s.box(0.007, 0.014, 0.12, 0, -0.02, 0, TEAM_B); s.box(0.007, 0.03, 0.03, 0, -0.09, 0, TEAM_A); }
  // le râtelier des lances et des boucliers, contre le muret de gauche
  const rx = -0.86, rz = 0.0;
  for (const d of [-0.2, 0.2]) f.box(0.02, 0.24, 0.02, rx, 0, rz + d, C.darkwood);
  f.box(0.02, 0.02, 0.44, rx, 0.22, rz, C.darkwood); f.box(0.06, 0.016, 0.44, rx + 0.02, 0.04, rz, C.darkwood);
  for (let k = 0; k < 6; k++) { f.cyl(0.004, 0.004, 0.34, 4, rx + 0.02, 0.04, rz - 0.18 + k * 0.07, C.wood); f.cone(0.009, 0.035, 4, rx + 0.02, 0.38, rz - 0.18 + k * 0.07, IRON); }
  for (let k = 0; k < 3; k++) { f.box(0.014, 0.12, 0.08, rx + 0.05, 0.05, rz - 0.13 + k * 0.13, RED, false, 0.15); f.ball(0.012, rx + 0.062, 0.11, rz - 0.13 + k * 0.13, BRONZE); }
  // l'aire d'exercice, devant à gauche : poteau, recrue, instructeur au cep de vigne, cible de paille
  const ex = -0.5, ez = 0.42;
  f.box(0.5, 0.004, 0.4, ex, 0.0, ez, dk(EARTH, 1.06));
  f.cyl(0.024, 0.028, 0.2, 7, ex + 0.06, 0, ez - 0.02, 0x8a6a48);
  recruit(K, f, ex - 0.04, ez + 0.06, PI * 0.72);
  person(f, ex - 0.16, ez - 0.1, PI * 0.25, RED, { arms: 'one', hat: 'helmet', hatColor: BRONZE });
  f.tube([ex - 0.12, 0.12, ez - 0.08], [ex - 0.1, 0.02, ez - 0.05], 0.004, 0x6a4a30);
  f.cyl(0.006, 0.006, 0.12, 4, ex + 0.2, 0, ez + 0.12, C.wood); f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10).rotateX(PI / 2), ex + 0.2, 0.15, ez + 0.12, 0xd8c080);
  for (const r of [0.034, 0.018]) f.add(new THREE.CylinderGeometry(r, r, 0.022, 10).rotateX(PI / 2), ex + 0.2, 0.15, ez + 0.12, r > 0.02 ? 0xf2ece0 : RED);
  // contre les incendies : l'échelle appuyée au corps de garde, les seaux de cuir pendus, la grande jarre d'eau
  f.tube([bx + 0.44, 0, pz - 0.04], [bx + 0.46, 0.34, pz - 0.12], 0.005, C.wood); f.tube([bx + 0.5, 0, pz - 0.04], [bx + 0.52, 0.34, pz - 0.12], 0.005, C.wood);
  for (let k = 1; k < 6; k++) f.box(0.06, 0.006, 0.006, bx + 0.48, k * 0.056, pz - 0.04 - k * 0.013, C.wood);
  f.box(0.24, 0.012, 0.012, bx - 0.24, 0.22, pz - 0.02, C.darkwood);
  for (let k = 0; k < 4; k++) f.cyl(0.016, 0.012, 0.035, 6, bx - 0.33 + k * 0.06, 0.17, pz - 0.02, 0x8a5a3a);
  f.cyl(0.05, 0.035, 0.1, 9, bx + 0.6, 0, pz + 0.04, 0xc87858); f.cyl(0.035, 0.05, 0.03, 9, bx + 0.6, 0.1, pz + 0.04, 0xc87858); f.cyl(0.034, 0.034, 0.004, 9, bx + 0.6, 0.126, pz + 0.04, 0x4a6a8a);
  // les gardes au repos : table, banc, dés, coupe ; amphores
  const gx = 0.38, gz = 0.18;
  f.box(0.16, 0.012, 0.09, gx, 0.07, gz, C.wood); for (const d of [-0.06, 0.06]) f.box(0.012, 0.07, 0.07, gx + d, 0, gz, C.darkwood);
  person(f, gx - 0.12, gz, PI / 2, 0xa8624a, { y: -0.04, arms: 'front', hat: 'none' });
  person(f, gx + 0.12, gz, -PI / 2, RED, { y: -0.04, arms: 'front', hat: 'helmet', hatColor: BRONZE });
  for (const d of [-0.012, 0.014]) f.box(0.01, 0.01, 0.01, gx + d, 0.088, gz, C.white);
  f.cyl(0.01, 0.008, 0.02, 6, gx + 0.04, 0.082, gz - 0.02, BRONZE);
  for (const [x, z] of [[0.5, -0.32], [0.56, -0.3], [0.53, -0.36]]) { f.cyl(0.022, 0.012, 0.07, 7, x, 0.012, z, 0xc87858); f.cone(0.022, 0.012, 7, x, 0, z, 0xc87858); f.cyl(0.008, 0.012, 0.02, 6, x, 0.082, z, 0xc87858); }
  // le cheval de l'estafette, attaché près de l'abreuvoir de pierre
  f.box(0.2, 0.05, 0.07, 0.62, 0, 0.44, C.darkstone); f.box(0.18, 0.006, 0.05, 0.62, 0.048, 0.44, 0x4a6a8a);
  horse(f.sub(0.62, 0.58, 0), [0x8a5a3a, 0x3a2a24, 0xc8c0b0][vv]);
  f.box(0.012, 0.12, 0.012, 0.82, 0, 0.58, C.darkwood);
  // le muret de la cour, ses piliers, le portail gardé et ses deux lanternes ; brasero de la cour
  for (const [x0, x1] of [[-0.94, -0.22], [0.06, 0.94]]) { f.box(x1 - x0, 0.1, 0.06, (x0 + x1) / 2, 0, 0.92, STUCCO); f.box(x1 - x0 + 0.01, 0.016, 0.07, (x0 + x1) / 2, 0.1, 0.92, TILE); }
  f.box(0.06, 0.1, 1.4, -0.94, 0, 0.22, STUCCO); f.box(0.07, 0.016, 1.4, -0.94, 0.1, 0.22, TILE);
  for (const x of [-0.22, 0.06]) { f.box(0.08, 0.24, 0.08, x, 0, 0.92, STUCCO); f.box(0.09, 0.02, 0.09, x, 0.24, 0.92, DADO); lantern(f.p, x, f.base + 0.3, 0.92); f.box(0.008, 0.06, 0.008, x, 0.26, 0.92, IRON); }
  guard(f, -0.3, 0.86, 0); guard(f, 0.14, 0.86, 0, [RED, 0xa82a26, 0xc83a30][vv]);
  brazier(f.p, 0.1, 0.42);
  // seconde passe : la pompe à incendie sur sa charrette (deux cylindres de bronze, balancier, tuyau de cuir), le bûcher
  // contre la tour, le chien du poste, la borne milliaire au portail
  { const c = f.sub(0.24, 0.6, -0.3);
    c.box(0.16, 0.016, 0.1, 0, 0.05, 0, C.wood);
    for (const s of [-1, 1]) c.add(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 10).rotateX(PI / 2), -0.02, 0.04, s * 0.056, C.darkwood);
    for (const u of [-0.03, 0.03]) c.cyl(0.016, 0.016, 0.07, 8, u, 0.066, 0, BRONZE);
    c.box(0.006, 0.07, 0.006, 0, 0.066, 0, IRON); c.box(0.16, 0.008, 0.008, 0, 0.14, 0, C.darkwood, false, 0.15);
    c.tube([0.03, 0.1, 0], [0.12, 0.02, 0.05], 0.006, 0x5a3a2a); c.box(0.12, 0.008, 0.008, 0.14, 0.05, 0, C.wood); }
  for (let k = 0; k < 6; k++) f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 5).rotateX(PI / 2), 0.43 + (k % 3) * 0.03, 0.016 + Math.floor(k / 3) * 0.026, -0.44, dk(0x8a6a48, 0.9 + H(k, 40) * 0.2));
  { const d = f.sub(-0.02, 0.62, 2.2); d.box(0.03, 0.03, 0.06, 0, 0.02, 0, 0x6a4a30); d.box(0.022, 0.024, 0.026, 0, 0.042, 0.036, 0x6a4a30); for (const [u, w] of [[-0.01, -0.022], [0.01, -0.022], [-0.01, 0.022], [0.01, 0.022]]) d.box(0.007, 0.02, 0.007, u, 0, w, 0x4a3020); d.box(0.006, 0.006, 0.03, 0, 0.04, -0.04, 0x6a4a30); }
  f.cyl(0.024, 0.028, 0.12, 8, 0.26, 0, 0.98, 0xe8dcc8);
  // le cyprès et le laurier de part et d'autre, les pots de fleurs du portique
  for (const [x, z, s] of [[-0.86, -0.9, 1], [0.9, 0.86, 0.8]] as number[][]) { f.cyl(0.012, 0.016, 0.06, 5, x, 0, z, 0x6a4a30); f.add(new THREE.ConeGeometry(0.06 * s, 0.4 * s, 6), x, 0.04 + 0.2 * s, z, dk(LEAF, 0.75)); }
  for (let i = 0; i < 4; i++) f.add(new THREE.DodecahedronGeometry(0.05, 0), 0.86 - (i % 2) * 0.06, 0.06 + Math.floor(i / 2) * 0.06, 0.28 + (i % 2) * 0.04, dk(LEAF, 0.9 + H(i, 21) * 0.15));
  for (const x of [bx - 0.3, bx + 0.32]) { f.cyl(0.026, 0.018, 0.04, 7, x, 0.02, pz + 0.04, 0xc87858); f.ball(0.026, x, 0.07, pz + 0.04, [0xd84a3e, 0xe88ab8, 0xf2e27a][vv]); }
  for (let i = 0; i < 26; i++) {
    const x = -0.9 + H(i, 30) * 1.8, z = -0.3 + H(i, 31) * 1.15;
    if ((x > -0.76 && x < -0.24 && z > 0.2 && z < 0.64) || Math.abs(x + 0.09) < 0.13 || (x > 0.2 && z < 0.28 && z > 0.06) || (x > 0.5 && z < 0.66 && z > 0.36)) continue;
    if (i % 2) f.cone(0.01, 0.035, 4, x, 0, z, dk(GRASSD, 0.9 + H(i, 32) * 0.2)); else f.ball(0.016, x, 0.004, z, GRASS, false, 1, 0.6, 1);
  }
  if (K.far) far(K.far(), vv);
}

/** Version de loin : corps de garde, portique, tour, cellule, muret, cheval et râtelier en grands volumes */
function far(q: Parts, v: number) {
  const f = new Fr(q), roof = [TILE, 0xc87858, 0xe0a07a][v];
  f.box(1.7, 0.004, 1.12, -0.04, -0.002, 0.3, EARTH);
  f.box(1.08, 0.38, 0.56, -0.28, 0, -0.6, STUCCO); f.gable(1.08, 0.18, 0.56, -0.28, 0.38, -0.6, roof);
  f.box(1.08, 0.33, 0.06, -0.28, 0, -0.14, STUCCO); f.box(1.1, 0.02, 0.24, -0.28, 0.33, -0.22, roof);
  f.box(0.3, 0.8, 0.3, 0.62, 0, -0.62, STUCCO); f.cone(0.25, 0.14, 4, 0.62, 0.8, -0.62, roof);
  f.box(0.3, 0.26, 0.26, 0.7, 0, -0.12, C.darkstone); f.gable(0.26, 0.1, 0.3, 0.7, 0.26, -0.12, roof);
  f.box(0.72, 0.11, 0.06, -0.58, 0, 0.92, STUCCO); f.box(0.88, 0.11, 0.06, 0.5, 0, 0.92, STUCCO); f.box(0.06, 0.11, 1.4, -0.94, 0, 0.22, STUCCO);
  f.box(0.06, 0.3, 0.44, -0.86, 0, 0, RED);
  f.box(0.16, 0.12, 0.07, 0.62, 0, 0.58, 0x8a5a3a);
  f.cone(0.06, 0.44, 4, -0.86, 0.04, -0.9, dk(LEAF, 0.75));
}
