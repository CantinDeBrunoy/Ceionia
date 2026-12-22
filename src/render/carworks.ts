import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, tiledRoof, mason, CREW } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * L'usine automobile (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 1a, 22 déc. 2026), de -1 à 1, façade
 * vers +z. Au fond la grande halle, devant la cour où sortent les voitures neuves, à droite la piste d'essai où une voiture
 * tourne (l'âme de l'ancien modèle, gardée).
 * - Âge industriel : halle de brique aux toits en dents de scie vitrés, la grande porte d'où l'on pousse une voiture finie,
 *   la chaîne allumée au fond, la haute cheminée, les bureaux à toit d'ardoise et leur horloge, les voitures noires rangées,
 *   le mécanicien couché sous une auto, les clients en haut-de-forme, le cocher dont le cheval se cabre devant la piste.
 * - Âge moderne : grande halle blanche à bandeau bleu et sheds vitrés, les robots soudeurs derrière la vitre, le camion
 *   porte-voitures qu'on charge, le pavillon d'exposition vitré et sa voiture qui tourne sur son plateau, le parking des
 *   voitures de toutes les couleurs, les drapeaux du village.
 * L'âge futuriste garde l'usine de voitures volantes (models.ts)
 */
const BRICK = 0xa85e50, BAND = 0xe2d8c4, COBBLE = 0x9a948a, ASPH = 0x5d6169, STEEL = 0x5d6878, WIN = 0xffd890;

/** Petite voiture, le long de x local (capot vers +x) : `old` à capote haute et roues fines, sinon basse et vitrée */
function auto(f: Fr, x: number, z: number, ry: number, color: number, old: boolean, y = 0) {
  // (un peu plus grande que nature dans son repère : à côté des habitants, elle garde sa taille de voiture)
  const g = f.sub(x, z, ry, 1.3);
  if (old) {
    g.box(0.15, 0.035, 0.07, 0, y + 0.03, 0, color); g.box(0.05, 0.035, 0.06, 0.05, y + 0.065, 0, color);
    g.box(0.07, 0.006, 0.072, -0.02, y + 0.135, 0, dk(color, 0.7));
    for (const s of [-1, 1]) g.box(0.006, 0.07, 0.006, -0.05, y + 0.065, s * 0.032, IRON);
    g.box(0.006, 0.04, 0.06, 0.012, y + 0.08, 0, 0xbfd8e4);
    for (const u of [-0.05, 0.05]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 8).rotateX(PI / 2), u, y + 0.026, s * 0.04, 0x1e1e22);
    g.box(0.006, 0.012, 0.012, 0.078, y + 0.07, 0.022, 0xffe8a0, true);
  } else {
    g.box(0.17, 0.04, 0.08, 0, y + 0.018, 0, color);
    g.box(0.08, 0.032, 0.072, -0.01, y + 0.058, 0, 0x3a4a5a); g.box(0.07, 0.006, 0.074, -0.01, y + 0.09, 0, color);
    for (const u of [-0.055, 0.055]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 6).rotateX(PI / 2), u, y + 0.02, s * 0.038, 0x1e1e22);
    g.box(0.004, 0.01, 0.06, 0.086, y + 0.035, 0, 0xfff2c8, true);
  }
}
/** Bec de gaz sur sa colonne de fonte */
function gasLamp(f: Fr, x: number, z: number) {
  f.cyl(0.006, 0.01, 0.26, 6, x, 0, z, 0x2e3a3a); f.box(0.028, 0.032, 0.028, x, 0.26, z, 0xffe0a0, true); f.cone(0.024, 0.02, 4, x, 0.292, z, 0x2e3a3a);
}
/** La piste d'essai : anneau, bordure, la voiture qui tourne */
function track(f: Fr, K: ModelKit, x: number, z: number, r: number, ground: number, car: number, old: boolean) {
  f.add(new THREE.RingGeometry(r - 0.07, r + 0.07, 28).rotateX(-PI / 2), x, 0.003, z, ground);
  f.add(new THREE.RingGeometry(r - 0.004, r + 0.004, 28).rotateX(-PI / 2), x, 0.005, z, C.white);
  for (const s of [-1, 1]) f.add(new THREE.RingGeometry(r + s * 0.07 - 0.006, r + s * 0.07 + 0.006, 28).rotateX(-PI / 2), x, 0.006, z, s > 0 ? 0xd84a3e : C.white);
  const T = K.turn(f.w(x, 0, z), [0, 1, 0], 0.12), t = f.on(T, f.w(x, 0, z));
  auto(t, x + r, z, -PI / 2, car, old);
  person(t, x + r - 0.004, z + 0.012, 0, 0x2a2a30, { y: old ? 0.05 : 0.03, hat: old ? 'cap' : 'helmet', hatColor: old ? 0x6a5a48 : 0xf2f2ee });
}

/** Âge industriel : la manufacture de brique */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const CARS = [[0x1e1e22, 0x3a2a24, 0x1e2a24, 0x2a2a3e], [0x1e1e22, 0x4a1e1e, 0x2a2a3e, 0x1e2a24], [0x2a2a3e, 0x1e1e22, 0x3a3a2a, 0x4a1e1e]][v];
  // la cour pavée devant la halle, la terre battue ailleurs
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) f.box(0.13, 0.005, 0.12, -0.6 + i * 0.132, -0.002, -0.12 + j * 0.124, dk(COBBLE, 0.86 + H(i, j + 5) * 0.16));
  // la halle : murs de brique, pilastres, fenêtres cintrées allumées, toits en dents de scie vitrés
  const hx = -0.15, hz = -0.56, W = 1.5, D = 0.66, HH = 0.32;
  f.box(W, HH, D, hx, 0, hz, BRICK);
  for (let k = 0; k <= 10; k++) f.box(0.03, HH, 0.012, hx - W / 2 + 0.015 + k * (W - 0.03) / 10, 0, hz + D / 2, dk(BRICK, 0.86));
  for (let k = 0; k < 10; k++) {
    const x = hx - W / 2 + 0.075 + k * (W - 0.03) / 10 + 0.015;
    if (Math.abs(x - hx) < 0.18) continue;
    f.box(0.07, 0.13, 0.006, x, 0.07, hz + D / 2 + 0.002, WIN, true);
    f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 8, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), x, 0.2, hz + D / 2 + 0.003, BAND);
  }
  f.box(W + 0.012, 0.02, D + 0.012, hx, HH - 0.04, hz, BAND);
  for (let i = 0; i < 6; i++) {
    const x = hx - W / 2 + (i + 0.5) * (W / 6);
    f.add(new THREE.BoxGeometry(W / 6 + 0.01, 0.012, D + 0.02).translate(0, 0.05, 0), x, HH, hz, C.slate, false, 0.5);
    f.box(0.01, 0.1, D, x + W / 12 - 0.004, HH, hz, 0xc8e0ee, true);
  }
  // la grande porte : la chaîne allumée au fond, une caisse sur ses tréteaux, la voiture finie qu'on pousse dehors
  f.box(0.3, 0.22, 0.006, hx, 0, hz + D / 2 + 0.002, 0x2a2420);
  f.box(0.26, 0.18, 0.006, hx, 0.01, hz + D / 2 - 0.12, 0xffe0a0, true);
  f.box(0.34, 0.03, 0.02, hx, 0.22, hz + D / 2 + 0.008, BAND);
  f.box(0.42, 0.06, 0.012, hx, 0.25, hz + D / 2 + 0.012, 0x2c3e4a); for (let k = 0; k < 9; k++) f.box(0.026, 0.03, 0.004, hx - 0.16 + k * 0.04, 0.265, hz + D / 2 + 0.02, C.gold);
  for (const s of [-1, 1]) f.box(0.02, 0.04, 0.05, hx + s * 0.05, 0, hz + D / 2 - 0.06, C.darkwood);
  f.box(0.13, 0.03, 0.06, hx, 0.04, hz + D / 2 - 0.06, dk(CARS[1], 1.2));
  auto(f, hx, hz + D / 2 + 0.16, PI / 2, CARS[0], true);
  person(f, hx - 0.03, hz + D / 2 + 0.06, 0, wear(0), { arms: 'front', hat: crew.hat, hatColor: crew.hatColor });
  person(f, hx + 0.04, hz + D / 2 + 0.05, 0, wear(1), { arms: 'front', hat: crew.hat, hatColor: crew.hatColor });
  // la haute cheminée cerclée de fer, la chaufferie, le tas de charbon
  const cx = 0.82, cz = -0.82;
  f.box(0.14, 0.1, 0.14, cx, 0, cz, dk(BRICK, 0.9));
  f.cyl(0.04, 0.06, 1.0, 10, cx, 0.1, cz, BRICK);
  for (const y of [0.4, 0.7, 0.95]) f.cyl(0.054 - y * 0.014, 0.054 - y * 0.014, 0.014, 10, cx, y, cz, IRON);
  f.cyl(0.05, 0.045, 0.04, 10, cx, 1.1, cz, dk(BRICK, 0.8));
  K.smoke(...f.w(cx, 1.16, cz), 2);
  f.box(0.22, 0.18, 0.2, 0.8, 0, -0.52, dk(BRICK, 0.95)); f.add(new THREE.BoxGeometry(0.24, 0.012, 0.22), 0.8, 0.18, -0.52, C.slate, false, 0, 0.15);
  f.box(0.05, 0.05, 0.006, 0.76, 0.03, -0.418, 0xff7a2a, true);
  f.cone(0.1, 0.08, 7, 0.86, 0, -0.32, 0x2e2a28);
  // les bureaux, à gauche : deux étages de brique claire, toit d'ardoise, fenêtres allumées, l'horloge, le perron
  const ox = -0.72, oz = 0.16, OW = 0.4, OD = 0.3;
  f.box(OW, 0.34, OD, ox, 0, oz, 0xd8c8a8);
  f.box(OW + 0.01, 0.016, OD + 0.01, ox, 0.17, oz, BAND);
  for (const y of [0.06, 0.21]) for (const d of [-0.13, 0, 0.13]) if (!(y < 0.1 && d === 0)) { f.box(0.05, 0.08, 0.006, ox + d, y, oz + OD / 2 + 0.002, WIN, true); f.box(0.06, 0.01, 0.01, ox + d, y - 0.01, oz + OD / 2 + 0.005, BAND); }
  f.box(0.07, 0.12, 0.008, ox, 0, oz + OD / 2 + 0.002, C.door);
  for (let k = 0; k < 2; k++) f.box(0.12 - k * 0.03, 0.016, 0.05 - k * 0.02, ox, k * 0.016, oz + OD / 2 + 0.03 - k * 0.01, C.darkstone);
  tiledRoof(p, ox, 0.34 + 0.012, oz, OW + 0.02, OD + 0.02, 0.14, C.slate, 0xd8c8a8, 0, 5, 0.02);
  f.add(new THREE.CircleGeometry(0.03, 12), ox, 0.39, oz + 0.07, C.white); f.add(new THREE.RingGeometry(0.03, 0.036, 12), ox, 0.39, oz + 0.071, 0x3c3c40);
  f.box(0.002, 0.022, 0.003, ox, 0.39, oz + 0.073, 0x1e1e22); f.box(0.016, 0.002, 0.003, ox + 0.007, 0.39, oz + 0.073, 0x1e1e22);
  // les voitures neuves rangées dans la cour, le mécanicien couché sous l'une d'elles, le vendeur et ses clients
  for (let k = 0; k < 4; k++) auto(f, -0.42 + k * 0.13, 0.12, PI / 2, CARS[k], true);
  { const g = f.sub(-0.29, 0.22, 0); for (const s of [-1, 1]) g.box(0.016, 0.014, 0.07, s * 0.012, 0, 0.0, 0x3a3a48); g.box(0.05, 0.016, 0.03, 0, 0, 0.05, 0x4a5a6a); }
  person(f, 0.03, 0.34, -PI * 0.7, 0x2a2a30, { hat: 'top', hatColor: 0x1e1e22 });
  person(f, 0.09, 0.4, -PI * 0.8, 0x6a3a5a, { hat: 'brim', hatColor: 0xe8dcc0 });
  person(f, -0.06, 0.32, PI * 0.6, 0x3a3a48, { arms: 'out', hat: 'brim', hatColor: 0x2a2420 });
  // la piste d'essai en cendrée, la voiture d'essai qui tourne ; le cocher et son cheval qui se cabre au bord
  track(f, K, 0.5, 0.48, 0.34, 0x8a7a6a, [0x6a1e1e, 0x1e3a24, 0x2a2a3e][v], true);
  { const g = f.sub(0.02, 0.74, 0.3), hide = 0x6a4a36;
    g.add(new THREE.BoxGeometry(0.13, 0.06, 0.055), 0.0, 0.1, 0, hide, false, 0.55);
    g.add(new THREE.BoxGeometry(0.035, 0.07, 0.04), 0.06, 0.17, 0, hide, false, 0.9); g.box(0.045, 0.022, 0.03, 0.09, 0.2, 0, hide);
    for (const s of [-1, 1]) { g.box(0.014, 0.07, 0.014, -0.05, 0, s * 0.018, dk(hide, 0.8)); g.add(new THREE.BoxGeometry(0.012, 0.06, 0.012), 0.06, 0.13, s * 0.018, dk(hide, 0.8), false, 1.1); }
    g.box(0.16, 0.02, 0.1, -0.18, 0.05, 0, C.wood);
    for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.008, 10).rotateX(PI / 2), -0.18, 0.045, s * 0.055, C.darkwood); g.box(0.12, 0.006, 0.006, -0.06, 0.07, s * 0.03, C.wood); }
    person(g, -0.2, 0, -PI / 2, 0x3a3a30, { y: 0.07, arms: 'up', hat: 'top', hatColor: 0x2a2420 }); }
  // la grille d'entrée et ses piliers, les becs de gaz, l'enseigne sur la rue
  for (const x of [-0.95, -0.62, -0.32]) { f.box(0.06, 0.2, 0.06, x, 0, 0.94, BRICK); f.box(0.07, 0.016, 0.07, x, 0.2, 0.94, BAND); }
  for (const [x0, x1] of [[-0.95, -0.65]]) for (let x = x0 + 0.03; x < x1; x += 0.04) f.box(0.006, 0.15, 0.006, x, 0, 0.94, IRON);
  f.box(0.3, 0.008, 0.008, -0.8, 0.13, 0.94, IRON);
  f.box(0.26, 0.06, 0.012, -0.47, 0.22, 0.94, 0x2c3e4a); for (let k = 0; k < 6; k++) f.box(0.024, 0.028, 0.004, -0.55 + k * 0.032, 0.236, 0.948, C.gold);
  gasLamp(f, -0.15, 0.6); gasLamp(f, 0.12, -0.12);
  // seconde passe : pneus empilés, caisses de pièces, bidons d'essence, l'apprenti qui lime à l'établi, fleurs au pied des bureaux
  for (let k = 0; k < 4; k++) f.add(new THREE.TorusGeometry(0.03, 0.012, 4, 10).rotateX(PI / 2), 0.36, 0.014 + k * 0.024, -0.12, 0x1e1e22);
  for (const [x, z, r] of [[0.48, -0.14, 0], [0.56, -0.08, 0.4], [0.52, -0.12, 0.2]]) f.box(0.07, 0.06, 0.07, x, x === 0.52 ? 0.06 : 0, z, 0xb48a5e, false, 0, r);
  for (const x of [0.66, 0.71]) { f.box(0.035, 0.06, 0.025, x, 0, -0.1, 0xd84a3e); f.box(0.01, 0.012, 0.01, x, 0.06, -0.1, IRON); }
  f.box(0.16, 0.012, 0.06, 0.24, 0.07, -0.12, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.07, 0.05, 0.24 + s * 0.07, 0, -0.12, C.darkwood);
  mason(K, f, 0.24, -0.04, PI, wear(2), 0.8, 0, crew.hat, crew.hatColor);
  for (let i = 0; i < 10; i++) { const x = ox - 0.18 + i * 0.04; f.cone(0.012, 0.03, 4, x, 0, oz + 0.2, GRASSD); f.box(0.012, 0.012, 0.012, x, 0.03, oz + 0.2, [0xd88ab8, 0xf2e27a, 0xd84a3e][i % 3]); }
  for (let i = 0; i < 12; i++) { const a = H(i, 50) * PI * 2, r = 0.88 + H(i, 51) * 0.08, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 0.95 || Math.abs(z) > 0.95 || z < 0) continue; f.cone(0.02, 0.045, 4, x, 0, z, i % 2 ? GRASS : GRASSD); }
}

/** Âge moderne : la grande usine blanche */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), body = [0x3a5a8a, 0x5a5a60, 0x3a5a8a, 0x4a6a8a];
  const BLUE = [0x3a6ab8, 0xd84a3e, 0x2ab0b0][v], CARS = [0xd84a3e, 0x3a6ab8, 0xf2c23a, 0xf4f2ee, 0x4fa860, 0x2a2a30, 0xc8ccd2];
  // le parvis et la cour : enrobé, places peintes, allée claire vers le pavillon
  f.box(1.84, 0.005, 0.5, 0, -0.002, 0.0, 0x8a8e94);
  for (let k = 0; k < 9; k++) f.box(0.006, 0.006, 0.18, -0.9 + k * 0.11, 0.001, 0.76, C.white);
  f.box(0.94, 0.005, 0.2, -0.5, -0.002, 0.76, 0x8a8e94);
  // la halle : murs blancs, bandeau de couleur, sheds vitrés, locaux techniques, le logo
  const hx = -0.12, hz = -0.6, W = 1.62, D = 0.66, HH = 0.4;
  f.box(W, HH, D, hx, 0, hz, 0xeceef0);
  f.box(W + 0.004, 0.06, D + 0.004, hx, HH - 0.12, hz, BLUE);
  f.box(W + 0.02, 0.03, D + 0.02, hx, HH, hz, 0xd8dde2);
  for (let k = 0; k < 7; k++) { const x = hx - W / 2 + 0.12 + k * 0.23; f.add(new THREE.BoxGeometry(0.14, 0.012, D - 0.1), x, HH + 0.06, hz, 0xd8dde2, false, 0.6); f.box(0.008, 0.07, D - 0.1, x + 0.06, HH + 0.03, hz, 0xc8e0ee, true); }
  for (const [x, z] of [[0.4, -0.78], [0.56, -0.78]]) { f.box(0.1, 0.06, 0.08, x, HH + 0.03, z, 0xb8bcc2); f.cyl(0.03, 0.03, 0.01, 8, x, HH + 0.09, z, 0x5d6168); }
  f.add(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 16).rotateX(PI / 2), hx - 0.5, 0.2, hz + D / 2 + 0.01, C.white); f.box(0.1, 0.03, 0.006, hx - 0.5, 0.185, hz + D / 2 + 0.018, BLUE);
  // la grande baie vitrée : l'atelier allumé, deux robots soudeurs orange autour d'une caisse, les étincelles
  const bx = 0.2, bz = hz + D / 2;
  f.box(0.5, 0.26, 0.006, bx, 0.02, bz + 0.003, 0xbfe0ee, true);
  for (let k = 0; k <= 5; k++) f.box(0.01, 0.28, 0.012, bx - 0.25 + k * 0.1, 0, bz + 0.006, 0x8a8f96);
  f.box(0.5, 0.012, 0.014, bx, 0.15, bz + 0.006, 0x8a8f96);
  { const g = f.sub(bx, bz - 0.1, 0);
    g.box(0.17, 0.05, 0.07, 0, 0.03, 0, 0xc8ccd2); g.box(0.07, 0.03, 0.065, -0.01, 0.08, 0, 0x9aa3ad);
    for (const s of [-1, 1]) {
      g.cyl(0.025, 0.03, 0.03, 8, s * 0.15, 0, 0, 0x3a3f48);
      g.add(new THREE.BoxGeometry(0.022, 0.12, 0.022).translate(0, 0.06, 0), s * 0.15, 0.03, 0, 0xf28a3c, false, s * 0.5);
      g.add(new THREE.BoxGeometry(0.016, 0.09, 0.016).translate(0, 0.045, 0), s * 0.09, 0.13, 0, 0xf28a3c, false, s * 1.6);
      g.box(0.012, 0.012, 0.012, s * 0.05, 0.1, 0, 0xfff2a0, 'neon');
    } }
  // la porte de la chaîne et sa voiture qui sort, le contrôleur au gilet
  f.box(0.26, 0.24, 0.006, -0.28, 0, bz + 0.003, 0x3a4048);
  auto(f, -0.28, bz + 0.12, PI / 2, CARS[(v + 4) % 7], false);
  person(f, -0.16, bz + 0.14, -PI / 2, 0xf28a3c, { arms: 'front', hat: 'cap', hatColor: BLUE });
  // le camion porte-voitures qu'on charge, à droite de la cour : tracteur, remorque à deux étages, quatre voitures
  { const g = f.sub(0.46, -0.08, 0);
    g.box(0.12, 0.1, 0.12, 0.28, 0.04, 0, 0xf4f2ee); g.box(0.04, 0.05, 0.124, 0.32, 0.09, 0, 0x3a4a5a); g.box(0.12, 0.03, 0.124, 0.28, 0.14, 0, BLUE);
    for (const u of [0.26, 0.1, -0.08, -0.22]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 8).rotateX(PI / 2), u, 0.026, s * 0.055, 0x1e1e22);
    g.box(0.48, 0.012, 0.12, -0.05, 0.05, 0, STEEL); g.box(0.48, 0.01, 0.12, -0.05, 0.15, 0, STEEL);
    for (const u of [-0.28, -0.05, 0.18]) for (const s of [-1, 1]) g.box(0.01, 0.1, 0.01, u, 0.05, s * 0.055, 0x8a8f96);
    for (let k = 0; k < 2; k++) { auto(g, -0.17 + k * 0.2, 0, 0, CARS[(k + v + 1) % 7], false, 0.048); auto(g, -0.17 + k * 0.2, 0, 0, CARS[(k + v + 3) % 7], false, 0.124); }
    g.add(new THREE.BoxGeometry(0.16, 0.01, 0.1), -0.36, 0.04, 0, STEEL, false, 0.35); }
  person(f, 0.12, 0.0, PI / 2, body[0], { arms: 'one', hat: 'cap', hatColor: BLUE });
  // le pavillon d'exposition, devant à gauche : murs de verre allumés, toit blanc en débord, la voiture qui tourne sur son plateau
  const sx = -0.6, sz = 0.3, SW = 0.56, SD = 0.34;
  f.box(SW, 0.012, SD, sx, 0, sz, 0xd8dde2);
  f.box(SW - 0.02, 0.2, SD - 0.02, sx, 0.012, sz, 0xcfeaf4, true);
  for (let k = 0; k <= 6; k++) f.box(0.008, 0.2, 0.008, sx - SW / 2 + 0.01 + k * (SW - 0.02) / 6, 0.012, sz + SD / 2 - 0.006, 0xd8dde2);
  f.box(SW + 0.08, 0.025, SD + 0.06, sx, 0.212, sz + 0.02, C.white); f.box(SW + 0.082, 0.008, SD + 0.062, sx, 0.226, sz + 0.02, BLUE);
  f.box(0.24, 0.04, 0.008, sx, 0.24, sz + SD / 2 + 0.04, BLUE); for (let k = 0; k < 6; k++) f.box(0.024, 0.02, 0.004, sx - 0.085 + k * 0.034, 0.25, sz + SD / 2 + 0.046, C.white, true);
  f.cyl(0.09, 0.09, 0.012, 14, sx - 0.1, 0.012, sz, 0xb8bcc2);
  { const T = K.turn(f.w(sx - 0.1, 0.024, sz), [0, 1, 0], 0.15), t = f.on(T, f.w(sx - 0.1, 0.024, sz)); auto(t, sx - 0.1, sz, 0.3, CARS[v * 2 % 7], false, 0.012); }
  auto(f, sx + 0.14, sz - 0.04, -0.4, CARS[(v + 2) % 7], false, 0.012);
  person(f, sx + 0.14, sz + 0.08, PI * 0.8, 0x2a2a30, { y: 0.012, hat: 'none' }); person(f, sx + 0.06, sz + 0.1, PI * 0.9, 0x8a4a9a, { y: 0.012, hat: 'none' });
  // les mâts aux couleurs du village, le totem de la marque
  for (let k = 0; k < 3; k++) {
    const x = -0.16 + k * 0.07, z = 0.42;
    f.cyl(0.004, 0.005, 0.5, 4, x, 0, z, 0xc4cad2);
    const fp = f.w(x, 0.47, z), fl = f.on(K.sway(fp, [0, 1, 0], 0.3, 0.7 + k * 0.1), fp);
    fl.box(0.07, 0.045, 0.004, x + 0.037, 0.43, z, TEAM_FLAG);
  }
  f.box(0.06, 0.34, 0.03, -0.28, 0, 0.44, 0xf4f6f8); f.box(0.062, 0.06, 0.032, -0.28, 0.26, 0.44, BLUE); f.box(0.04, 0.04, 0.004, -0.28, 0.27, 0.457, C.white, true);
  // le parking des voitures neuves de toutes les couleurs, devant
  for (let k = 0; k < 7; k++) auto(f, -0.88 + k * 0.11, 0.76, PI / 2, CARS[(k * 3 + v) % 7], false);
  // la piste d'essai en enrobé, la voiture jaune qui tourne
  track(f, K, 0.52, 0.5, 0.34, ASPH, [0xf2c23a, 0xd84a3e, 0xf4f2ee][v], false);
  // seconde passe : lampadaires, haie et arbres d'alignement, abri à vélos, palettes de pièces, le chariot élévateur
  for (const [x, z] of [[-0.95, 0.5], [0.06, 0.88], [0.93, -0.1]]) { f.cyl(0.005, 0.007, 0.36, 5, x, 0, z, 0x8a8f96); f.box(0.06, 0.012, 0.024, x - 0.02, 0.36, z, 0x5d6168); f.box(0.05, 0.004, 0.02, x - 0.02, 0.355, z, 0xfff2c8, true); }
  for (let i = 0; i < 9; i++) f.add(new THREE.DodecahedronGeometry(0.04 + H(i, 9) * 0.015, 0), 0.91, 0.035, -0.9 + i * 0.09, dk(LEAF, 0.85 + H(i, 10) * 0.2));
  for (const z of [-0.36, 0.06]) { f.cyl(0.008, 0.01, 0.1, 5, 0.95, 0, z, 0x6a4a30); f.ball(0.07, 0.95, 0.14, z, dk(LEAF, 0.95), false, 1, 1.1, 1); }
  for (const [x, z] of [[-0.86, -0.1], [-0.78, -0.12]]) { f.box(0.07, 0.014, 0.07, x, 0, z, 0xc8a060); f.box(0.06, 0.05, 0.06, x, 0.014, z, 0x9aa3ad); }
  { const g = f.sub(-0.66, -0.12, 0.4);
    g.box(0.09, 0.05, 0.06, 0, 0.02, 0, 0xf2c23a); g.box(0.04, 0.05, 0.06, -0.02, 0.07, 0, 0x2a2a30);
    for (const s of [-1, 1]) g.box(0.006, 0.12, 0.006, 0.05, 0.0, s * 0.02, 0x3a3f48);
    for (const s of [-1, 1]) g.box(0.05, 0.004, 0.01, 0.075, 0.03, s * 0.02, 0x3a3f48); }
  person(f, -0.58, -0.04, -PI / 2, body[1], { arms: 'down', hat: 'cap', hatColor: BLUE });
  for (let k = 0; k < 3; k++) f.add(new THREE.TorusGeometry(0.02, 0.003, 3, 8, PI), 0.08 + k * 0.03, 0.012, 0.9, 0x8a8f96, false, 0, 0, PI / 2);
}

/** Version de loin : la halle, la cheminée ou les sheds, les bureaux ou le pavillon, la piste et ses voitures */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q);
  f.add(new THREE.RingGeometry(0.27, 0.41, 12).rotateX(-PI / 2), age === 3 ? 0.5 : 0.52, 0.003, age === 3 ? 0.48 : 0.5, age === 3 ? 0x8a7a6a : ASPH);
  if (age === 3) {
    f.box(1.5, 0.32, 0.66, -0.15, 0, -0.56, BRICK);
    for (let i = 0; i < 3; i++) f.add(new THREE.BoxGeometry(0.5, 0.012, 0.68).translate(0, 0.05, 0), -0.65 + i * 0.5, 0.32, -0.56, C.slate, false, 0.25);
    f.box(0.3, 0.22, 0.01, -0.15, 0, -0.22, 0x2a2420);
    f.cyl(0.04, 0.06, 1.14, 5, 0.82, 0, -0.82, BRICK);
    f.box(0.4, 0.34, 0.3, -0.72, 0, 0.16, 0xd8c8a8); f.gable(0.42, 0.14, 0.32, -0.72, 0.34, 0.16, C.slate);
    f.box(0.5, 0.06, 0.08, -0.23, 0, 0.12, 0x1e1e22);
    f.box(0.22, 0.18, 0.2, 0.8, 0, -0.52, dk(BRICK, 0.95));
  } else {
    const blue = [0x3a6ab8, 0xd84a3e, 0x2ab0b0][v];
    f.box(1.62, 0.4, 0.66, -0.12, 0, -0.6, 0xeceef0); f.box(1.63, 0.06, 0.67, -0.12, 0.28, -0.6, blue);
    f.box(0.5, 0.26, 0.01, 0.2, 0.02, -0.26, 0xbfe0ee, true);
    f.box(0.56, 0.22, 0.34, -0.6, 0, 0.3, 0xcfeaf4); f.box(0.64, 0.03, 0.4, -0.6, 0.212, 0.32, C.white);
    f.box(0.6, 0.2, 0.13, 0.46, 0, -0.08, 0xf4f2ee);
    f.box(0.76, 0.05, 0.08, -0.55, 0, 0.76, 0xd84a3e);
  }
}

/** L'usine automobile de l'âge industriel ou de l'âge moderne, et sa version de loin si le kit la prend */
export function carworksModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = age <= 3 ? 3 : 4, vv = ((v % 3) + 3) % 3;
  if (a === 3) age3(p, K, vv); else age4(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
