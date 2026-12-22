import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, mason, CREW } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * L'héliport (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 2, 22 déc. 2026), de -1 à 1, façade vers +z.
 * Les deux aires où se posent les hélicoptères du jeu restent où elles étaient (`HELIPADS` de models.ts : x = ±0,45,
 * z = 0,35, dessus à 0,06) : rien ne les encombre, les gens se tiennent au bord.
 * - Époque moderne : une petite compagnie d'hélicoptères. Au fond, le hangar voûté de tôle, porte ouverte : on y sort un
 *   hélicoptère dont le mécanicien, monté sur son escabeau, révise le rotor ; les pales attendent sur leurs tréteaux. À
 *   gauche, le salon des passagers vitré, sa terrasse sur le toit, et la vigie dont le phare tourne au-dessus de tout. Sur
 *   l'aire de service, le camion d'avitaillement et le chariot des pompiers ; devant, le pilote qui mène deux passagers à
 *   leur appareil, le placeur aux bâtons orange, la manche à air, la haie et les réverbères.
 * - Âge futuriste, le droneport : la ruche, haute tour hexagonale où dorment les drones dans leurs alvéoles allumées, son
 *   anneau de lumière et le drone qui tourne autour ; le pavillon de verre au toit planté et son tableau des envols ; le bras
 *   robot qui change les batteries, leur râtelier ; le tapis roulant lumineux qui mène aux aires de recharge.
 */
const CONC = 0xc4c0b8, ASPH = 0x55595f, PADC = 0x4f535a, YEL = 0xf2c23a, WHITE = 0xf4f2ee, GLASS = 0x6a8aa8, LIT = 0xffe2a0;
/** les couleurs de la compagnie selon la variante */
const CO = [0xd84a3e, 0x2f6fb0, 0xe8862e];
const NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0];
const PADS: [number, number][] = [[-0.45, 0.35], [0.45, 0.35]];

/** Hélicoptère posé (nez vers +x local) : cabine, vitrage, poutre de queue, dérive, patins ; `blades` : ses pales montées */
function heli(f: Fr, color: number, blades = true) {
  f.ball(0.075, 0, 0.09, 0, color, false, 1.35, 0.85, 0.85, 1);
  f.ball(0.06, 0.05, 0.1, 0, 0x2a3a4a, false, 0.9, 0.8, 0.95);
  f.box(0.2, 0.026, 0.026, -0.17, 0.1, 0, color);
  f.box(0.04, 0.07, 0.008, -0.26, 0.11, 0, color);
  f.box(0.05, 0.006, 0.05, -0.26, 0.15, 0.0, WHITE);
  for (const s of [-1, 1]) { f.box(0.2, 0.008, 0.008, 0, 0.012, s * 0.05, IRON); for (const x of [-0.05, 0.05]) f.box(0.006, 0.03, 0.006, x, 0.016, s * 0.046, IRON); }
  f.cyl(0.012, 0.016, 0.03, 6, 0, 0.16, 0, IRON);
  if (blades) for (const a of [0.4, 0.4 + PI / 2]) f.box(0.42, 0.004, 0.022, 0, 0.19, 0, 0x3a3e44, false, 0, a);
}
/** Banc de jardin (assise et dossier), tourné de ry */
function bench(f: Fr, x: number, z: number, ry: number, c = C.wood) {
  const g = f.sub(x, z, ry);
  g.box(0.14, 0.012, 0.045, 0, 0.04, 0, c); g.box(0.14, 0.04, 0.008, 0, 0.055, -0.02, c);
  for (const s of [-1, 1]) g.box(0.01, 0.04, 0.04, s * 0.06, 0, 0, IRON);
}
/** Réverbère moderne : mât, crosse, lampe allumée la nuit */
function lamp(f: Fr, x: number, z: number, ry: number, h = 0.36, pole = 0x5d6878, light = LIT) {
  f.cyl(0.006, 0.008, h, 5, x, 0, z, pole);
  const g = f.sub(x, z, ry);
  g.box(0.008, 0.008, 0.06, 0, h - 0.004, 0.025, pole);
  g.box(0.03, 0.012, 0.04, 0, h - 0.016, 0.05, light, true);
}
/** Valise à roulettes et sa poignée */
function suitcase(f: Fr, x: number, z: number, c: number, ry = 0) {
  f.box(0.035, 0.05, 0.022, x, 0, z, c, false, 0, ry); f.box(0.004, 0.035, 0.004, x, 0.05, z, IRON, false, 0, ry);
}
/** Arbuste rond dans son bac */
function planter(f: Fr, x: number, z: number, c = 0x8a8f96, leaf = LEAF) {
  f.box(0.1, 0.05, 0.1, x, 0, z, c); f.ball(0.06, x, 0.1, z, leaf, false, 1, 0.85, 1);
}

/** Les aires (le dessus à 0,06 au-dessus du sol, comme avant) : moderne, socle, anneau jaune, H et feux verts */
function padsModern(f: Fr, v: number) {
  PADS.forEach(([x, z], i) => {
    f.cyl(0.37, 0.39, 0.034, 16, x, 0, z, 0x8a8f96);
    f.cyl(0.345, 0.345, 0.006, 16, x, 0.034, z, PADC);
    f.add(new THREE.TorusGeometry(0.29, 0.013, 3, 20).rotateX(PI / 2), x, 0.042, z, YEL);
    for (const s of [-1, 1]) f.box(0.036, 0.004, 0.24, x + s * 0.075, 0.04, z, WHITE);
    f.box(0.15, 0.004, 0.036, x, 0.04, z, WHITE);
    // le numéro de l'aire et la marque du poids maximal
    for (let k = 0; k <= i; k++) f.box(0.012, 0.004, 0.05, x - 0.21 + k * 0.022, 0.04, z, WHITE);
    f.box(0.05, 0.004, 0.012, x + 0.21, 0.04, z, CO[v]);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + 0.2; f.box(0.02, 0.012, 0.02, x + Math.cos(a) * 0.36, 0.03, z + Math.sin(a) * 0.36, 0x3aff7a, true); }
    // les marches du côté du salon
    f.box(0.12, 0.012, 0.05, x, 0, z - 0.4, 0x9a9ea4); f.box(0.12, 0.012, 0.03, x, 0.012, z - 0.39, 0x9a9ea4);
  });
}

/** Époque moderne : l'héliport d'une petite compagnie */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), co = CO[v], crew = CREW[4];
  // le sol : la dalle de béton et ses joints sous les aires, l'aire de service d'asphalte, l'allée des passagers
  f.box(1.94, 0.006, 0.86, 0, -0.006, 0.36, CONC);
  for (const x of [-0.97, -0.485, 0, 0.485]) f.box(0.004, 0.002, 0.86, x + 0.2425, 0, 0.36, dk(CONC, 0.88));
  f.box(1.94, 0.006, 0.3, 0, -0.006, -0.22, ASPH);
  f.box(1.9, 0.002, 0.01, 0, 0, -0.08, YEL);
  for (let k = 0; k < 6; k++) f.box(0.06, 0.002, 0.012, -0.62 + k * 0.05, 0, -0.2, WHITE);
  padsModern(f, v);

  // le hangar voûté : murs de tôle nervurée, voûte, porte ouverte et ses vantaux repoussés, l'intérieur éclairé
  const hx = 0.5, hz = -0.66, W = 0.84, D = 0.58, HW = 0.26, R = W / 2, zf = hz + D / 2;
  f.box(W, HW, D, hx, 0, hz, 0xd8dce2);
  for (let k = 0; k <= 10; k++) for (const s of [-1, 1]) f.box(0.006, HW, 0.008, hx + s * (W / 2 + 0.002), 0, hz - D / 2 + 0.03 + k * (D - 0.06) / 10, 0xc4c8ce, false, 0, PI / 2);
  f.add(new THREE.CylinderGeometry(R, R, D, 12, 1, true, -PI / 2, PI).rotateX(-PI / 2).scale(1, 0.55, 1), hx, HW, hz, 0x8a96a2);
  for (const z of [zf, hz - D / 2]) f.add(new THREE.CircleGeometry(R, 12, 0, PI).scale(1, 0.55, 1), hx, HW, z + (z === zf ? 0.001 : -0.001), 0xc8ccd2, false, 0, 0, z === zf ? 0 : PI);
  for (let k = 0; k < 4; k++) f.add(new THREE.TorusGeometry(R + 0.004, 0.006, 3, 12, PI).scale(1, 0.55, 1), hx, HW, hz - D / 2 + 0.06 + k * (D - 0.12) / 3, 0x6a7682);
  f.box(0.56, 0.22, 0.006, hx, 0, zf + 0.002, 0x2a3038);
  f.box(0.5, 0.01, 0.004, hx, 0.18, zf + 0.004, LIT, true);
  for (const s of [-1, 1]) { f.box(0.16, 0.24, 0.012, hx + s * 0.35, 0, zf + 0.012, 0xb8c0c8); for (let k = 0; k < 4; k++) f.box(0.004, 0.24, 0.004, hx + s * 0.35 - 0.06 + k * 0.04, 0, zf + 0.02, 0x9aa3ad); }
  f.box(0.3, 0.05, 0.008, hx, HW + 0.1, zf + 0.004, co); for (let k = 0; k < 5; k++) f.box(0.03, 0.022, 0.004, hx - 0.09 + k * 0.045, HW + 0.114, zf + 0.009, WHITE, true);
  // l'hélicoptère qu'on sort du hangar, sans ses pales : le mécanicien sur l'escabeau révise la tête du rotor
  const hk = f.sub(hx - 0.05, zf + 0.1, -PI / 2);
  heli(hk, co, false);
  f.box(0.06, 0.04, 0.05, hx - 0.05, 0.08, zf + 0.04, 0x8a8f96);
  for (const s of [-1, 1]) f.tube([hx + 0.08 + s * 0.03, 0, zf + 0.14], [hx + 0.08, 0.13, zf + 0.12], 0.004, YEL, false, 4);
  f.box(0.06, 0.008, 0.03, hx + 0.08, 0.13, zf + 0.12, YEL);
  mason(K, f, hx + 0.08, zf + 0.12, -PI / 2 - 0.3, crew.body[(1 + v) % 4], 0.3, 0.138, 'cap', 0x2a3a5a);
  // les pales sur leurs tréteaux, la servante d'outils, le moteur sur son chariot, la roue de rechange
  for (const x of [hx - 0.3, hx + 0.32]) { for (const s of [-1, 1]) f.box(0.006, 0.06, 0.04, x, 0, zf + 0.26 + s * 0.06, IRON); }
  for (let k = 0; k < 2; k++) f.box(0.66, 0.004, 0.026, hx, 0.06 + k * 0.006, zf + 0.26 + (k - 0.5) * 0.034, 0x3a3e44);
  f.box(0.06, 0.07, 0.04, hx + 0.36, 0, zf + 0.1, 0xd84a3e); f.box(0.064, 0.008, 0.044, hx + 0.36, 0.07, zf + 0.1, 0x3a3a40);
  f.box(0.08, 0.04, 0.05, hx - 0.36, 0.02, zf + 0.08, 0x6a7080); f.cyl(0.02, 0.02, 0.06, 8, hx - 0.36, 0.06, zf + 0.08, 0x9aa3ad);
  f.add(new THREE.TorusGeometry(0.02, 0.008, 4, 8), hx + 0.42, 0.028, zf + 0.2, 0x2a2a2e);

  // le salon des passagers : vitré, la porte, l'enseigne, la terrasse sur le toit
  const sx = -0.52, sz = -0.66, SW = 0.8, SD = 0.52, SH = 0.24, sf = sz + SD / 2;
  f.box(SW, SH, SD, sx, 0, sz, WHITE);
  f.box(SW - 0.06, 0.17, 0.006, sx, 0.03, sf + 0.002, GLASS, true);
  for (let k = 0; k <= 6; k++) f.box(0.012, 0.18, 0.01, sx - SW / 2 + 0.03 + k * (SW - 0.06) / 6, 0.025, sf + 0.004, 0xd8dde2);
  f.box(0.1, 0.15, 0.01, sx + 0.14, 0, sf + 0.006, 0x3a4a5a);
  f.box(SW + 0.04, 0.02, SD + 0.04, sx, SH, sz, 0x5d6878);
  f.box(0.26, 0.04, 0.008, sx + 0.14, 0.18, sf + 0.008, co); f.box(0.2, 0.016, 0.004, sx + 0.14, 0.192, sf + 0.013, WHITE, true);
  // les clients au salon, derrière la vitre
  for (const [x, c] of [[-0.74, 0x3a6ab8], [-0.6, 0xd8786c]] as [number, number][]) person(f, x, sf - 0.05, 0.3, c, { hat: 'none' });
  // la terrasse : garde-corps de verre, parasol, table et deux convives
  for (const s of [-1, 1]) f.box(SW, 0.05, 0.006, sx, SH + 0.02, sz + s * (SD / 2), 0xbfe0ee);
  f.box(0.006, 0.05, SD, sx + SW / 2, SH + 0.02, sz, 0xbfe0ee);
  f.cyl(0.005, 0.005, 0.14, 4, sx + 0.1, SH + 0.02, sz + 0.06, 0x8a8f96); f.cone(0.13, 0.05, 8, sx + 0.1, SH + 0.15, sz + 0.06, co);
  f.cyl(0.04, 0.04, 0.006, 8, sx + 0.1, SH + 0.07, sz + 0.06, WHITE);
  person(f, sx + 0.02, sz + 0.08, PI / 2, 0x4fa860, { y: SH + 0.02, hat: 'none' }); person(f, sx + 0.19, sz + 0.04, -PI / 2, 0xf2c23a, { y: SH + 0.02, hat: 'brim', hatColor: WHITE });
  // la vigie : fût, cabine vitrée en surplomb (allumée la nuit), toit, antenne, et le phare qui tourne
  const vx = -0.82, vz = -0.8, VY = 0.62;
  f.box(0.13, VY, 0.13, vx, 0, vz, 0xe8e6e0);
  for (let y = 0.3; y < VY - 0.05; y += 0.1) f.box(0.03, 0.05, 0.004, vx, y, vz + 0.067, GLASS, true);
  f.cyl(0.13, 0.09, 0.04, 8, vx, VY, vz, 0xd8d6d0);
  f.add(new THREE.CylinderGeometry(0.15, 0.12, 0.1, 8, 1, true), vx, VY + 0.09, vz, 0x9fd0e4, true);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + PI / 8; f.box(0.008, 0.1, 0.008, vx + Math.sin(a) * 0.135, VY + 0.04, vz + Math.cos(a) * 0.135, 0x3a4048); }
  f.cyl(0.17, 0.16, 0.025, 8, vx, VY + 0.14, vz, 0x5d6878);
  f.cyl(0.004, 0.004, 0.16, 4, vx + 0.08, VY + 0.165, vz, 0x9aa3ad); f.box(0.014, 0.014, 0.014, vx + 0.08, VY + 0.32, vz, 0xff4a3a, true);
  f.cyl(0.02, 0.025, 0.04, 6, vx, VY + 0.165, vz, 0x3a3e44);
  const bp = f.w(vx, VY + 0.21, vz), beacon = f.on(K.turn(bp, [0, 1, 0], 0.5), bp);
  beacon.box(0.05, 0.03, 0.026, vx, VY + 0.2, vz + 0.012, 0x3aff7a, true); beacon.box(0.05, 0.03, 0.026, vx, VY + 0.2, vz - 0.012, WHITE, true);
  // le mât au pavillon du village sur le toit du salon (immobile)
  f.cyl(0.006, 0.008, 0.3, 5, sx + 0.33, SH + 0.02, sz - 0.2, 0x9aa3ad); f.box(0.004, 0.08, 0.13, sx + 0.33, SH + 0.24, sz - 0.135, TEAM_FLAG);

  // l'aire de service : le camion d'avitaillement, son tuyau et son chauffeur ; le chariot des pompiers ; les fûts
  const tk = f.sub(-0.06, -0.24, 0);
  tk.box(0.1, 0.07, 0.26, 0, 0.012, 0, 0xd84a3e); tk.box(0.09, 0.05, 0.08, 0, 0.08, 0.1, 0x9fc4dc);
  tk.add(new THREE.CylinderGeometry(0.042, 0.042, 0.17, 10).rotateX(PI / 2), 0, 0.12, -0.05, 0xe8eaee);
  for (const z of [-0.08, 0.08]) for (const s of [-1, 1]) tk.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateZ(PI / 2), s * 0.052, 0.022, z, 0x2a2a2e);
  f.tube([0.0, 0.06, -0.3], [0.12, 0.004, -0.14], 0.005, 0x2a2a2e, false, 4); f.tube([0.12, 0.004, -0.14], [0.2, 0.01, 0.0], 0.005, 0x2a2a2e, false, 4);
  person(f, 0.06, -0.34, PI / 2, crew.body[v % 4], { hat: 'helmet', hatColor: YEL, arms: 'front' });
  f.box(0.06, 0.05, 0.1, -0.3, 0, -0.3, 0xd84a3e); f.cyl(0.02, 0.02, 0.07, 8, -0.3, 0.05, -0.32, 0xd84a3e); f.cyl(0.024, 0.024, 0.012, 8, -0.32, 0.02, -0.26, 0x2a2a2e);
  for (const [x, z, c] of [[0.24, -0.4, 0x3a6ab8], [0.3, -0.38, 0x3a6ab8], [0.27, -0.32, 0xd84a3e]] as [number, number, number][]) { f.cyl(0.022, 0.022, 0.06, 8, x, 0, z, c); f.cyl(0.023, 0.023, 0.005, 8, x, 0.03, z, dk(c, 0.7)); }

  // sur les aires : le pilote mène deux passagers à leur appareil ; le placeur aux bâtons orange ; le chien du pilote
  person(f, -0.22, -0.02, 0.4, WHITE, { hat: 'cap', hatColor: 0x1e2a48, legs: 0x1e2a48, arms: 'one' });
  person(f, -0.34, -0.06, 0.6, 0x8a5a8a, { hat: 'none', arms: 'front' }); suitcase(f, -0.39, -0.02, 0xd84a3e, 0.6);
  person(f, -0.45, -0.1, 0.5, 0x3a4a6a, { hat: 'top', hatColor: 0x2a2a30 }); suitcase(f, -0.5, -0.06, 0x3c3c40, 0.5);
  f.box(0.05, 0.026, 0.018, -0.15, 0.02, 0.04, 0xc8a070); f.box(0.02, 0.02, 0.018, -0.12, 0.04, 0.04, 0xc8a070); f.box(0.01, 0.01, 0.01, -0.175, 0.04, 0.04, 0xc8a070);
  person(f, 0.86, 0.38, -PI / 2, 0xf28a3c, { hat: 'helmet', hatColor: WHITE, arms: 'out' });
  for (const s of [-1, 1]) f.box(0.012, 0.05, 0.012, 0.86, 0.11, 0.38 + s * 0.12, 0xff6a2a, true);
  // les cônes, la ligne d'attente et le panneau « attendre ici »
  for (const [x, z] of [[-0.06, 0.1], [0.06, 0.1], [-0.06, 0.6], [0.06, 0.6]]) { f.cone(0.016, 0.045, 6, x, 0, z, 0xf28a3c); f.box(0.02, 0.006, 0.006, x, 0.024, z, WHITE); }
  f.box(0.006, 0.1, 0.006, 0.0, 0, -0.04, 0x8a8f96); f.box(0.07, 0.05, 0.006, 0.0, 0.1, -0.04, YEL); f.box(0.05, 0.012, 0.004, 0.0, 0.118, -0.036, 0x2a2a2e);

  // la lisière : la haie coupée à l'entrée, les réverbères, la manche à air, le banc de la famille qui regarde, des fleurs
  for (const [x0, x1] of [[-0.98, -0.16], [0.16, 0.7]]) f.box(x1 - x0, 0.06, 0.07, (x0 + x1) / 2, 0, 0.93, GRASSD);
  for (let k = 0; k < 7; k++) f.ball(0.02, -0.9 + k * 0.12, 0.065, 0.93, [0xd84a3e, 0xf2c23a, 0xf4f2ee][k % 3], false, 1, 0.7, 1);
  for (const x of [-0.96, 0.14]) lamp(f, x, 0.8, PI / 2);
  f.cyl(0.006, 0.006, 0.44, 4, 0.9, 0, 0.88, 0x9aa3ad);
  const sock = f.on(K.sway(f.w(0.9, 0.43, 0.88), [0, 1, 0], 0.5, 0.4), f.w(0.9, 0.43, 0.88));
  for (let k = 0; k < 4; k++) sock.add(new THREE.CylinderGeometry(0.024 - k * 0.004, 0.02 - k * 0.004, 0.032, 6).rotateZ(PI / 2), 0.87 - k * 0.032, 0.43, 0.88, k % 2 ? WHITE : 0xf28a3c);
  bench(f, 0.36, 0.84, 0);
  person(f, 0.32, 0.86, 0, 0x6a88a8, { y: -0.03, hat: 'none' }); person(f, 0.41, 0.86, 0, 0xd8a84a, { y: -0.03, hat: 'none', arms: 'up' });
  for (const [x, z] of [[-0.94, 0.7], [0.95, 0.66]]) f.cone(0.022, 0.05, 4, x, 0, z, GRASS);
  // le panneau d'entrée de la compagnie, au bout de l'allée
  for (const s of [-1, 1]) f.box(0.008, 0.16, 0.008, s * 0.1, 0, 0.98, 0x5d6878);
  f.box(0.22, 0.06, 0.01, 0, 0.14, 0.98, co); f.ball(0.02, -0.07, 0.17, 0.986, WHITE, true); f.box(0.1, 0.014, 0.004, 0.03, 0.17, 0.986, WHITE, true);
}

/** Âge futuriste : le droneport */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), ne = NEON[v], ne2 = NEON[(v + 1) % 3], PEARL = 0xe8ecf0, SMOKE = 0x5a7896;
  // le sol : la dalle claire et ses joints lumineux, l'aire des robots
  f.box(1.94, 0.006, 1.94, 0, -0.006, 0, 0xdfe4e8);
  for (const z of [-0.12, 0.78]) f.box(1.9, 0.002, 0.008, 0, 0, z, ne, 'neon');
  // les aires de recharge : socle hexagonal blanc, anneau de lumière, bobines de recharge, la croix d'approche
  PADS.forEach(([x, z], i) => {
    f.cyl(0.38, 0.38, 0.03, 6, x, 0, z, WHITE);
    f.cyl(0.34, 0.34, 0.008, 18, x, 0.03, z, 0x3a4250);
    f.add(new THREE.TorusGeometry(0.3, 0.01, 3, 24).rotateX(PI / 2), x, 0.04, z, ne, 'neon');
    f.add(new THREE.TorusGeometry(0.12, 0.006, 3, 16).rotateX(PI / 2), x, 0.04, z, ne2, 'neon');
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; f.box(0.05, 0.006, 0.05, x + Math.cos(a) * 0.22, 0.038, z + Math.sin(a) * 0.22, 0x9aa3ad, false, 0, a); f.box(0.02, 0.004, 0.02, x + Math.cos(a) * 0.22, 0.042, z + Math.sin(a) * 0.22, ne, 'neon'); }
    for (let k = 0; k <= i; k++) f.box(0.012, 0.004, 0.05, x - 0.03 + k * 0.024, 0.04, z, WHITE, true);
  });
  // le tapis roulant lumineux du pavillon aux aires, et ses voyageurs
  f.box(0.16, 0.012, 0.66, -0.0, 0, -0.04, 0x3a4250);
  for (const s of [-1, 1]) f.box(0.006, 0.03, 0.66, s * 0.08, 0.01, -0.04, ne, 'neon');
  for (let k = 0; k < 8; k++) f.box(0.14, 0.002, 0.006, 0, 0.012, -0.34 + k * 0.08, 0x5a6270);
  person(f, -0.03, -0.1, 0, 0x8a5ad8, { y: 0.012, hat: 'none' }); suitcase(f, 0.02, -0.08, 0xf2f4f6);
  person(f, 0.02, 0.16, 0, 0xd8a84a, { y: 0.012, hat: 'none', arms: 'one' });

  // la ruche : la tour hexagonale aux alvéoles allumées, ses anneaux, sa couronne, l'antenne
  const rx = 0.56, rz = -0.58, RH = 1.06, RR = 0.27;
  f.cyl(RR + 0.05, RR + 0.07, 0.06, 6, rx, 0, rz, 0xc8ced6);
  f.cyl(RR, RR, RH, 6, rx, 0.06, rz, PEARL);
  for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2 + PI / 6, y = 0.18 + r * 0.14, h = H(r * 7 + k, v + 3);
    if (Math.sin(a) < -0.6 && Math.cos(a) < 0.3) continue;
    f.box(0.15, 0.08, 0.006, rx + Math.sin(a) * RR * 0.87, y, rz + Math.cos(a) * RR * 0.87, h < 0.25 ? 0x2a3040 : h < 0.55 ? ne : LIT, h < 0.25 ? false : h < 0.55 ? 'neon' : true, 0, a);
  }
  for (const y of [0.13, 0.97]) f.add(new THREE.TorusGeometry(RR * 0.98, 0.008, 3, 6).rotateX(PI / 2).rotateY(PI / 6), rx, y, rz, ne, 'neon');
  f.cyl(RR + 0.04, RR, 0.06, 6, rx, 0.06 + RH, rz, WHITE);
  f.cyl(0.12, 0.16, 0.08, 6, rx, 0.12 + RH, rz, 0xc8ced6);
  f.cyl(0.004, 0.006, 0.26, 4, rx, 0.2 + RH, rz, 0x9aa3ad); f.box(0.016, 0.016, 0.016, rx, 0.46 + RH, rz, 0xff4a5a, true);
  // la baie d'envol, au pied, ouverte vers les aires, et un drone qui en sort
  f.box(0.2, 0.12, 0.006, rx - 0.1, 0.06, rz + RR * 0.9, 0x1e2430);
  f.box(0.2, 0.006, 0.006, rx - 0.1, 0.18, rz + RR * 0.9 + 0.004, ne, 'neon');
  // le drone qui tourne autour de la ruche
  const dp = f.w(rx, 0.9, rz), dr = f.on(K.turn(dp, [0, 1, 0], 0.45), dp);
  dr.box(0.06, 0.02, 0.06, rx + 0.42, 0.9, rz, WHITE);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { dr.box(0.05, 0.004, 0.006, rx + 0.42 + dx * 0.035, 0.915, rz + dz * 0.035, 0x5a6270, false, 0, PI / 4 * dx * dz); dr.cyl(0.018, 0.018, 0.003, 8, rx + 0.42 + dx * 0.035, 0.92, rz + dz * 0.035, ne, 'neon'); }
  dr.box(0.03, 0.03, 0.03, rx + 0.42, 0.87, rz, 0xd8a84a);

  // le pavillon des voyageurs : verre sombre, toit courbe planté, le tableau des envols, l'entrée
  const px = -0.46, pz = -0.62, PW = 0.92, PD = 0.5, PH = 0.26, pf = pz + PD / 2;
  f.box(PW, PH, PD, px, 0, pz, SMOKE);
  f.box(PW - 0.04, 0.2, 0.006, px, 0.03, pf + 0.002, 0x7aa8c8, true);
  for (let k = 0; k <= 8; k++) f.box(0.008, 0.21, 0.008, px - PW / 2 + 0.02 + k * (PW - 0.04) / 8, 0.025, pf + 0.005, WHITE);
  f.add(new THREE.CylinderGeometry(0.4, 0.4, PW + 0.06, 10, 1, false, PI / 2 - 0.7, 1.4).rotateZ(PI / 2).scale(1, 0.35, 1), px, PH - 0.1, pz, WHITE);
  for (let k = 0; k < 9; k++) f.ball(0.035, px - 0.4 + k * 0.1, PH + 0.035, pz - 0.04 + (k % 2) * 0.08, k % 3 ? LEAF : 0x5a8a3a, false, 1, 0.6, 1);
  f.box(PW + 0.06, 0.006, 0.006, px, PH + 0.0, pf + 0.03, ne, 'neon');
  f.box(0.12, 0.17, 0.008, px + 0.4, 0, pf + 0.006, 0x2a3040); f.box(0.13, 0.006, 0.004, px + 0.4, 0.17, pf + 0.01, ne, 'neon');
  // le tableau des envols, en lumière, sur son pied
  f.box(0.01, 0.12, 0.01, px + 0.1, 0, pf + 0.12, 0xc4cad2);
  f.box(0.24, 0.12, 0.008, px + 0.1, 0.12, pf + 0.12, 0x1e2430);
  for (let k = 0; k < 4; k++) f.box(0.2, 0.012, 0.004, px + 0.1, 0.14 + k * 0.024, pf + 0.126, [ne, LIT, ne2, LIT][k], 'neon');
  // l'enseigne au-dessus du pavillon, et le mât au pavillon du village
  f.box(0.34, 0.07, 0.01, px - 0.2, PH + 0.06, pf - 0.03, 0x1e2430); f.box(0.3, 0.03, 0.004, px - 0.2, PH + 0.08, pf - 0.024, ne, 'neon');
  f.cyl(0.006, 0.008, 0.36, 5, -0.94, 0, -0.32, 0xc4cad2); f.box(0.004, 0.08, 0.13, -0.94, 0.28, -0.255, TEAM_FLAG);
  // les voyageurs devant le pavillon
  person(f, -0.7, -0.24, 0.3, 0x3a6ab8, { hat: 'none' }); suitcase(f, -0.66, -0.2, 0xd84a3e);
  person(f, -0.3, -0.26, -0.4, 0xf2f4f6, { hat: 'none', arms: 'front' });

  // le bras robot qui change les batteries, le râtelier des batteries pleines, le technicien
  const ax = 0.12, az = -0.24;
  f.cyl(0.05, 0.06, 0.05, 8, ax, 0, az, 0xc8ced6); f.cyl(0.025, 0.03, 0.14, 8, ax, 0.05, az, WHITE);
  const ap = f.w(ax, 0.19, az), arm = f.on((K.swing ?? K.sway)(ap, [0, 1, 0], 0.7, 0.35), ap);
  arm.box(0.03, 0.03, 0.2, ax, 0.18, az + 0.09, WHITE); arm.ball(0.02, ax, 0.195, az, ne, 'neon');
  arm.box(0.024, 0.08, 0.024, ax, 0.11, az + 0.19, WHITE); arm.box(0.06, 0.03, 0.05, ax, 0.08, az + 0.19, 0x3a4250); arm.box(0.05, 0.006, 0.04, ax, 0.112, az + 0.19, ne, 'neon');
  for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { f.box(0.05, 0.025, 0.04, 0.28 + k * 0.06, 0.02 + r * 0.04, -0.22, 0x3a4250); f.box(0.008, 0.012, 0.042, 0.3 + k * 0.06, 0.026 + r * 0.04, -0.22, k === 2 && r ? 0xff4a5a : ne, 'neon'); }
  f.box(0.2, 0.004, 0.06, 0.34, 0.1, -0.22, 0xc4cad2);
  mason(K, f, 0.3, -0.12, PI, 0xf2f4f6, 0.6, 0, 'none');

  // la lisière : bacs plantés, bornes lumineuses, bancs courbes, l'enfant au petit drone et sa mère
  for (const [x, z] of [[-0.94, 0.9], [0.94, 0.9], [-0.94, 0.0], [0.94, 0.05]]) planter(f, x, z, WHITE, LEAF);
  for (const x of [-0.7, -0.3, 0.3, 0.7]) { f.cyl(0.012, 0.014, 0.07, 6, x, 0, 0.88, WHITE); f.cyl(0.013, 0.013, 0.012, 6, x, 0.07, 0.88, ne, 'neon'); }
  for (const x of [-0.5, 0.5]) { f.add(new THREE.TorusGeometry(0.1, 0.018, 3, 8, PI).rotateX(-PI / 2), x, 0.04, 0.96, WHITE); }
  person(f, 0.12, 0.88, PI, 0xd84a8a, { hat: 'none', arms: 'up' });
  f.box(0.03, 0.008, 0.03, 0.12, 0.3, 0.84, WHITE); f.box(0.014, 0.004, 0.014, 0.12, 0.31, 0.84, ne2, 'neon');
  person(f, 0.22, 0.92, PI + 0.4, 0x4fa860, { hat: 'none' });
  // la borne d'appel et le robot porteur de bagages qui attend au bord de l'aire
  f.box(0.05, 0.12, 0.04, -0.06, 0, 0.76, WHITE); f.box(0.04, 0.04, 0.004, -0.06, 0.07, 0.781, ne, 'neon');
  f.box(0.08, 0.05, 0.1, 0.92, 0.012, 0.36, 0xc8ced6); f.box(0.07, 0.006, 0.09, 0.92, 0.062, 0.36, ne, 'neon'); suitcase(f, 0.92, 0.36, 0x3a6ab8);
  for (const z of [0.31, 0.41]) f.cyl(0.016, 0.016, 0.012, 8, 0.92, 0, z, 0x2a2a2e);
  // seconde passe : les chevrons du tapis, la technicienne à la tablette au bord de l'aire, le drone de livraison qui se
  // pose sur le râtelier, le distributeur, les chariots à bagages, le chien robot et son maître sur le banc
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) f.box(0.05, 0.002, 0.008, s * 0.018, 0.014, 0.08 + k * 0.06, ne, 'neon', 0, s * 0.7);
  person(f, 0.86, 0.7, -2.4, WHITE, { hat: 'none', arms: 'front', legs: 0x3a4250 }); f.box(0.04, 0.03, 0.004, 0.83, 0.115, 0.67, ne, 'neon', 0, -2.4);
  const dz = f.sub(0.34, -0.22, 0.3);
  dz.box(0.07, 0.024, 0.07, 0, 0.2, 0, WHITE); dz.box(0.04, 0.03, 0.04, 0, 0.17, 0, 0xd8a84a);
  for (const [dx, dd] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dz.cyl(0.02, 0.02, 0.003, 8, dx * 0.042, 0.226, dd * 0.042, ne2, 'neon');
  f.box(0.08, 0.16, 0.06, -0.22, 0, -0.33, 0x2a3040); f.box(0.06, 0.08, 0.004, -0.22, 0.06, -0.298, ne2, 'neon'); f.box(0.07, 0.012, 0.062, -0.22, 0.16, -0.33, WHITE);
  for (let k = 0; k < 2; k++) { const x = -0.88 + k * 0.08; f.box(0.06, 0.006, 0.1, x, 0.03, -0.12, 0xc4cad2); f.box(0.006, 0.06, 0.1, x - 0.03, 0.03, -0.12, 0xc4cad2); suitcase(f, x, -0.13, [0x3a6ab8, 0xf2c23a][k]); suitcase(f, x + 0.012, -0.09, 0xd84a3e); }
  bench(f, 0.7, 0.96, PI, WHITE); person(f, 0.72, 0.95, PI, 0x6a88a8, { y: -0.03, hat: 'none', arms: 'front' });
  f.box(0.05, 0.03, 0.022, 0.6, 0.03, 0.8, 0xc8ced6); f.box(0.022, 0.024, 0.02, 0.63, 0.05, 0.8, 0xc8ced6); f.box(0.008, 0.008, 0.004, 0.642, 0.06, 0.8, ne, 'neon');
  for (const [x, z] of [[0.58, 0.8], [0.62, 0.8]]) for (const s of [-1, 1]) f.box(0.006, 0.03, 0.006, x, 0, z + s * 0.008, 0x8a8f96);
}

/** Version de loin : les grandes masses */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q);
  if (age === 4) {
    f.box(1.94, 0.006, 1.2, 0, -0.006, 0.2, CONC);
    for (const [x, z] of PADS) { f.cyl(0.38, 0.39, 0.04, 8, x, 0, z, PADC); f.box(0.16, 0.004, 0.16, x, 0.04, z, YEL); }
    f.box(0.84, 0.26, 0.58, 0.5, 0, -0.66, 0xd8dce2); f.box(0.84, 0.16, 0.58, 0.5, 0.26, -0.66, 0x8a96a2); f.box(0.56, 0.22, 0.01, 0.5, 0, -0.37, 0x2a3038);
    f.box(0.8, 0.25, 0.52, -0.52, 0, -0.66, WHITE); f.box(0.74, 0.17, 0.01, -0.52, 0.03, -0.4, GLASS, true);
    f.box(0.13, 0.62, 0.13, -0.82, 0, -0.8, 0xe8e6e0); f.box(0.28, 0.12, 0.28, -0.82, 0.62, -0.8, 0x9fd0e4, true);
    f.box(0.1, 0.12, 0.26, -0.06, 0, -0.24, 0xd84a3e); f.box(0.3, 0.06, 0.01, 0.5, 0.36, -0.36, CO[v]);
    f.box(1.6, 0.06, 0.07, -0.1, 0, 0.93, GRASSD);
  } else {
    f.box(1.94, 0.006, 1.94, 0, -0.006, 0, 0xdfe4e8);
    for (const [x, z] of PADS) { f.cyl(0.38, 0.38, 0.03, 6, x, 0, z, WHITE); f.cyl(0.3, 0.3, 0.012, 6, x, 0.03, z, NEON[v], 'neon'); }
    f.cyl(0.27, 0.27, 1.12, 6, 0.56, 0, -0.58, 0xe8ecf0); f.cyl(0.29, 0.29, 0.04, 6, 0.56, 0.95, -0.58, NEON[v], 'neon'); f.cyl(0.12, 0.31, 0.14, 6, 0.56, 1.12, -0.58, WHITE);
    f.box(0.92, 0.26, 0.5, -0.46, 0, -0.62, 0x5a7896); f.box(0.88, 0.2, 0.01, -0.46, 0.03, -0.37, 0x7aa8c8, true); f.box(0.98, 0.05, 0.56, -0.46, 0.26, -0.62, WHITE);
  }
}

/** L'héliport des âges 4 et 5 et sa version de loin si le kit la prend */
export function heliportModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = age >= 5 ? 5 : 4, vv = ((v % 3) + 3) % 3;
  if (a === 4) age4(p, K, vv); else age5(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
