import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, quad, type ModelKit, type V3, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, tiledRoof, mason, CREW, Lean, blob } from './maquette';
import { TEAM_FLAG } from './teamPaint';
import { folk } from './barber';
import { ground } from './stable';
import { at, disc } from './well';
import { hover } from './refinery';
import { cat } from './brickworks';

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
 * - Âge futuriste (lot 14f, 25 déc. 2026), la première leçon de vol : la voiture se monte en montant, sur une rampe en vrille
 *   autour de la tour, le châssis nu en bas, la voiture finie en haut. Là, il y a un plongeoir, et elle n'ose pas. Le moniteur
 *   l'appelle, deux aides tiennent le matelas, une autre a fini dans l'arbre.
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

// ---------- Âge futuriste : la première leçon de vol ----------

const TX = -0.2, TZ = -0.22, R0 = 0.29, R1 = 0.51, Y0 = 0.05, Y1 = 1.2, OUT = 0.88, LAPS = 2;
/** Un point de la rampe : `t` de 0 (en bas) à 1 (le plongeoir), à `r` de l'axe de la tour */
const spire = (t: number, r: number, dy = 0): V3 => { const a = OUT - (1 - t) * LAPS * PI * 2; return [TX + Math.sin(a) * r, Y0 + (Y1 - Y0) * t + dy, TZ + Math.cos(a) * r]; };
/** Dessine `draw` à plat (le nez vers +z), puis le pose en (x, y, z), tourné de `ry`, le nez relevé de `up` */
function posed(f: Lean, x: number, y: number, z: number, ry: number, up: number, k: number, draw: (g: Lean) => void) {
  const q = new Parts(); draw(new Lean(q, 0, 0, 0, 1, 0)); const m = new THREE.Matrix4().compose(new THREE.Vector3(...f.w(x, y, z)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-up, f.ry + ry, 0, 'YXZ')), new THREE.Vector3(k, k, k).multiplyScalar(f.k));
  for (const g of q.body) f.p.body.push(g.applyMatrix4(m)); for (const g of q.glow) f.p.glow.push(g.applyMatrix4(m));
}
/** La voiture en train de naître : 0 le châssis nu, 1 les moteurs et les sièges, 2 la coque brute, 3 à moitié peinte, 4 finie */
function hatch(g: Lean, step: number, c: number, neon: number, driver?: number) {
  if (step >= 4) { hover(g, 0, 0, 0, 0, 1, c, neon, driver); return; }
  const RAW = 0x9aa4b0, D = 0x3a424e, RAIL = step < 2 ? 0xe4e8ec : D;
  for (const s of [-1, 1]) { g.box(0.014, 0.014, 0.28, s * 0.045, 0.008, 0, RAIL); g.add(new THREE.CylinderGeometry(0.02, 0.026, 0.07, 7).rotateX(PI / 2), s * 0.09, 0.026, -0.1, step ? 0xf4f2ee : RAW); } for (const z of [-0.12, 0, 0.12]) g.box(0.1, 0.012, 0.014, 0, 0.009, z, RAIL); if (!step) return;
  if (step === 1) { g.box(0.07, 0.04, 0.06, 0, 0.02, -0.09, 0xd8a848); for (const s of [-1, 1]) { g.box(0.034, 0.014, 0.04, s * 0.022, 0.022, 0.01, c); g.box(0.034, 0.045, 0.012, s * 0.022, 0.03, -0.014, c); } g.add(new THREE.TorusGeometry(0.018, 0.004, 3, 8).rotateX(-0.6), -0.022, 0.06, 0.05, D); return; }
  g.add(new THREE.CylinderGeometry(1, 0.86, 0.022, 9, 1, true).scale(0.085, 1, 0.16), 0, 0.01, 0, D); const half = (a: number, col: number) => g.add(new THREE.SphereGeometry(1, 6, 4, a, PI, 0, PI / 2).scale(0.085, 0.05, 0.16), 0, 0.02, 0, col); half(0, step === 3 ? c : RAW); half(PI, RAW); g.box(0.09, 0.014, 0.1, 0, 0.056, -0.025, 0x2e343e);
}
/** Bras de robot : le socle, deux segments, la pince */
function limbs(g: Lean, a: V3, b: V3, c: V3, col: number, neon: number) { g.tube(a, b, 0.016, 0xf0f2f6, false, 5); g.tube(b, c, 0.012, 0xf0f2f6, false, 5); g.ball(0.022, ...b, col); g.box(0.03, 0.02, 0.03, c[0], c[1] - 0.012, c[2], 0x323a46); g.box(0.012, 0.012, 0.012, c[0], c[1] - 0.024, c[2], neon, 'neon'); }
/** La tour, sa rampe en vrille et son plongeoir */
function perch(f: Lean, n: number, seg: number, TRIM: number, NEON: number, far = false) {
  const HULL = 0xf0f2f6, METAL = 0xc4ccd6, DARK = 0x323a46, GLASS = 0xbfe8f4, g = f.sub(TX, TZ), top = 1.42;
  g.wall(0.17, 0.17, top, seg, 0, 0, 0, GLASS); for (let k = 0; k < 5; k++) g.wall(0.182, 0.182, 0.035, seg, 0, 0.1 + k * 0.3, 0, HULL); if (!far) for (let k = 0; k < 5; k++) for (let i = 0; i < 12; i++) if ((i + k) % 2 && H(k * 7 + i, 951) > 0.16) g.sub(0, 0, (i + 0.5) * (PI / 6)).plate(0.062, k === 4 ? 0.1 : 0.17, 0.006, 0, 0.165 + k * 0.3, 0.1645, WIN, true); if (far) for (let k = 0; k < 4; k++) g.wall(0.176, 0.176, 0.12, seg, 0, 0.18 + k * 0.3, 0, WIN, true);
  // le toit : la vigie, la manche à air
  g.wall(0.27, 0.18, 0.05, seg, 0, top - 0.03, 0, TRIM); g.cyl(0.27, 0.27, 0.02, seg, 0, top + 0.02, 0, HULL); g.wall(0.273, 0.273, 0.012, seg, 0, top + 0.024, 0, NEON, 'neon'); g.wall(0.13, 0.12, 0.11, far ? 7 : 12, 0, top + 0.04, 0, WIN, true); g.add(new THREE.SphereGeometry(0.15, far ? 7 : 12, far ? 2 : 3, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 1), 0, top + 0.15, 0, HULL);
  // la rampe : le tapis, sa jupe, le dessous, la lisse de lumière
  for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, w = (t: number, r: number, dy = 0): V3 => f.w(...spire(t, r, dy)); quad(f.p, w(a, R0), w(b, R0), w(b, R1), w(a, R1), k % 2 && !far ? dk(DARK, 1.12) : DARK, false, true); quad(f.p, w(a, R1, -0.035), w(b, R1, -0.035), w(b, R1), w(a, R1), HULL, false, true); quad(f.p, w(a, R1, 0), w(b, R1, 0), w(b, R1 + 0.004, 0.02), w(a, R1 + 0.004, 0.02), NEON, 'neon', true); if (!far) quad(f.p, w(a, R0, -0.035), w(b, R0, -0.035), w(b, R1, -0.035), w(a, R1, -0.035), METAL, false, true); }
  if (!far) for (let k = 0; k < 11; k++) { const t = (k + 0.6) / 11.2; f.tube(spire(t, 0.16, -0.09), spire(t, R1 - 0.03, -0.035), 0.012, METAL, false, 4); }
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TRIM = [0xf08a2a, 0x3a8ae0, 0xd84a8a][v], NEON = [0x5ae0ff, 0x7affc0, 0xffd85a][v], CARS = [[0xe8483a, 0x3ab07a, 0xf2c23a, 0x3a8ae0], [0x3a8ae0, 0xe8483a, 0x3ab07a, 0xf2c23a], [0x3ab07a, 0xf2c23a, 0x8a5ad8, 0xe8483a]][v];
  const HULL = 0xf0f2f6, METAL = 0xc4ccd6, DARK = 0x323a46, SUN = 0xf2c23a, PAVE = 0xd4dae2, RED = 0xe0483a;
  ground(f, 0.0, 0.05, 0.9, 0.84, PAVE, 961, 0.003, 28, 4); disc(f, TX, 0.009, TZ, 0.62, 26, 0xbcc6d2); disc(f, TX, 0.013, TZ, 0.6, 26, NEON, 0.582, 'neon');

  // --- La tour, la rampe : la voiture se monte en montant ---
  perch(f, 36, 12, TRIM, NEON); const on = (t: number, step: number, c: number) => { const [x, y, z] = spire(t, 0.4); posed(f, x, y + 0.012, z, OUT - (1 - t) * LAPS * PI * 2 + PI / 2, Math.atan2(Y1 - Y0, 0.4 * LAPS * PI * 2), 0.92, (g) => hatch(g, step, c, NEON)); };
  on(0.1, 0, CARS[0]); on(0.27, 1, CARS[1]); on(0.44, 2, CARS[2]); on(0.61, 3, CARS[3]); on(0.79, 4, CARS[1]);
  // le portique de peinture, à cheval sur la rampe ; les bras soudeurs, sur la tour
  { const t = 0.61, a = OUT - (1 - t) * LAPS * PI * 2, y = spire(t, 0)[1], g = f.sub(TX, TZ, a); for (const z of [R0 + 0.005, R1 - 0.005]) g.box(0.03, 0.16, 0.014, 0, y, z, HULL); g.box(0.03, 0.022, R1 - R0 + 0.01, 0, y + 0.16, (R0 + R1) / 2, HULL); g.box(0.034, 0.008, R1 - R0 - 0.04, 0, y + 0.152, (R0 + R1) / 2, CARS[3], 'neon'); }
  { const t = 0.44, a = OUT - (1 - t) * LAPS * PI * 2, y = spire(t, 0)[1], g = f.sub(TX, TZ, a + 0.12); limbs(g, [0, y + 0.2, 0.17], [0, y + 0.26, 0.28], [0, y + 0.1, 0.36], TRIM, 0xffe07a); }
  // en bas, le bras qui pose le châssis sur le tapis (il balance)
  { const g = f.sub(0.44, -0.12, -0.5); g.cup(0.05, 0.065, 0.06, 9, 0, 0, 0, TRIM); const piv = g.w(0, 0.06, 0), q = g.on(K.sway(piv, [0, 1, 0], 0.45, 0.28), piv); limbs(q, [0, 0.06, 0], [-0.02, 0.27, -0.02], [-0.18, 0.2, 0.0], TRIM, NEON); q.box(0.07, 0.014, 0.05, -0.18, 0.158, 0.0, METAL); }
  // le magasin : les caisses de pièces, les moteurs rangés, le mécanicien et son robot
  for (const [x, y, z, c] of [[0.72, 0, -0.2, METAL], [0.86, 0, -0.22, TRIM], [0.79, 0.09, -0.21, HULL]]) f.box(0.12, 0.085, 0.12, x, y, z, c, false, 0, x); for (let k = 0; k < 3; k++) f.add(new THREE.CylinderGeometry(0.024, 0.03, 0.08, 7).rotateX(PI / 2), 0.7 + k * 0.075, 0.03, -0.02, HULL);
  folk(K, f, 0.56, 0.02, -1.9, 0xf28a3c, { hat: 'cap', hatColor: DARK, legs: DARK, L: [-0.03, 0.12, 0.06], R: [0.03, 0.17, 0.05] });

  // --- Le plongeoir : elle n'ose pas ; derrière elle la suivante klaxonne, devant le moniteur l'appelle, dessous le matelas ---
  { const b = f.sub(TX, TZ, OUT), L0 = 0.36, L1 = 0.92, y = Y1; b.box(0.24, 0.022, L1 - L0, 0, y - 0.022, (L0 + L1) / 2, HULL); for (let k = 0; k < 5; k++) b.plate(0.2, 0.004, 0.045, 0, y, L0 + 0.09 + k * 0.1, k % 2 ? SUN : DARK); for (const s of [-1, 1]) b.box(0.01, 0.018, L1 - L0, s * 0.12, y - 0.01, (L0 + L1) / 2, NEON, 'neon'); b.tube([0, y - 0.32, 0.17], [0, y - 0.02, 0.62], 0.018, METAL, false, 5); b.box(0.24, 0.024, 0.02, 0, y - 0.023, L1, RED);
    const at0: V3 = [0, y + 0.006, L1 - 0.09], piv = b.w(...at0), q = b.on(K.sway(piv, [Math.cos(b.ry), 0, -Math.sin(b.ry)], 0.13, 0.42), piv); hover(q, 0, y + 0.012, L1 - 0.08, 0, 1.12, CARS[0], NEON, 0x5a8af0); 
    // ses deux gros yeux ronds (les phares) regardent en bas
    for (const s of [-1, 1]) { q.ball(0.024, s * 0.04, y + 0.062, L1 + 0.072, 0xffffff, false, 1); q.ball(0.012, s * 0.04, y + 0.05, L1 + 0.09, 0x1a1a20); }
    // le moniteur, sur son disque volant, les bras ouverts
    { const m = b.sub(-0.33, 1.06, 2.25), h = 1.12; m.cyl(0.1, 0.085, 0.02, 12, 0, h, 0, HULL); m.wall(0.103, 0.103, 0.01, 12, 0, h + 0.004, 0, NEON, 'neon'); m.cone(0.05, 0.001, 8, 0, h - 0.002, 0, DARK); folk(K, m, 0, 0, 0, TRIM, { y: h + 0.02, legs: DARK, hat: 'cap', hatColor: HULL, L: [-0.09, h + 0.2, 0.04], R: [0.09, h + 0.2, 0.04] }); m.box(0.012, 0.012, 0.02, 0, h + 0.17, 0.026, SUN); } }
  { const g = f.sub(0.56, 0.44, OUT); for (const [y, c, r] of [[0, 0x3a6ad0, 0], [0.075, RED, 0.08]]) { const q = g.sub(0, 0, r); q.box(0.4, 0.07, 0.36, 0, y, 0, c); for (const s of [-1, 1]) q.box(0.404, 0.012, 0.364, 0, y + (s > 0 ? 0.052 : 0.008), 0, HULL); } for (const s of [-1, 1]) folk(K, g, s * 0.26, 0.04, -s * (PI / 2), s > 0 ? 0xe8c83a : 0x5a8af0, { legs: DARK, step: 0.03, hat: 'helmet', hatColor: HULL, L: [-0.035, 0.09, 0.06], R: [0.035, 0.09, 0.06] }); }

  // --- Deux qui savent déjà tournent autour de la tour, un anneau de vapeur derrière elles ---
  { const y = 0.74, R = 0.74, piv = f.w(TX, y, TZ), q = f.on(K.turn(piv, [0, 1, 0], 0.09), piv); [[0.4, CARS[2], 0.1, 0x3ab07a], [3.4, CARS[3], -0.14, 0xe8604a]].forEach(([a, c, dy, d]) => { const x = TX + Math.sin(a) * R, z = TZ + Math.cos(a) * R; posed(q, x, y + dy, z, a + PI / 2, dy, 1.05, (g) => hover(g, 0, 0, 0, 0, 1, c, NEON, d)); for (let k = 1; k < 4; k++) { const b = a - 0.24 - k * 0.12; q.ball(0.022 - k * 0.004, TX + Math.sin(b) * R, y + dy + 0.02, TZ + Math.cos(b) * R, 0xffffff); } }); }
  // --- Une autre a fini dans l'arbre ; en bas, le chat la regarde, l'élève aussi ---
  { const x = 0.76, z = -0.72; f.wall(0.03, 0.045, 0.34, 7, x, 0, z, 0x7a5a3c); for (const [dx, y, dz, r] of [[0, 0.44, 0, 0.17], [0.09, 0.56, -0.05, 0.12], [-0.1, 0.52, -0.06, 0.12]]) f.ball(r, x + dx, y, z + dz, dk(LEAF, 0.95 + H(Math.round(dx * 90) + 20, 971) * 0.25), false, 1, 0.9, 1, r > 0.15 ? 1 : 0); posed(f, x - 0.02, 0.6, z + 0.1, 2.5, -0.75, 1.05, (g) => hover(g, 0, 0, 0, 0, 1, CARS[3], NEON)); cat(f, x + 0.02, 0, z + 0.27, PI - 0.1, 0xe08a3a, true); const h = folk(K, f, x - 0.2, z + 0.26, PI - 0.6, HULL, { legs: 0x5a7ab8, hat: 'helmet', hatColor: CARS[3], L: [-0.045, 0.08, 0.01], R: [0.028, 0.165, 0.03] }); h.plate(0.03, 0.03, 0.003, 0, 0.09, -0.02, RED); }

  // --- Les voitures prêtes sur leurs disques, la famille qui prend la sienne ; les parents des élèves n'osent pas regarder ---
  for (const [x, z, c, a] of [[-0.72, 0.62, CARS[1], 0.5], [-0.34, 0.76, CARS[2], 0.35]]) { disc(f, x, 0.011, z, 0.19, 18, HULL); disc(f, x, 0.015, z, 0.18, 18, NEON, 0.163, 'neon'); hover(f, x, 0.055, z, a, 1.15, c, NEON); }
  folk(K, f, -0.5, 0.55, 0.9, 0x5a8af0, { legs: DARK, R: [0.05, 0.2, 0.05] }); { const h = folk(K, f, -0.52, 0.88, PI - 0.4, HULL, { legs: DARK, hat: 'cap', hatColor: TRIM, R: [0.03, 0.14, 0.07] }); h.box(0.014, 0.014, 0.02, 0.03, 0.15, 0.078, NEON, 'neon'); } folk(K, at(f, -0.6, 0, 0.46, 0.6, 0.72), 0, 0, 0, 0xff7ac0, { skirt: 0xff7ac0, long: true, hair: 0x5a3a22, L: [-0.05, 0.24, 0.03], R: [0.05, 0.24, 0.03] });
  { const g = f.sub(0.14, 0.72, 2.75); g.box(0.4, 0.02, 0.09, 0, 0.055, 0, HULL); for (const s of [-1, 1]) g.box(0.02, 0.055, 0.07, s * 0.15, 0, 0, METAL); folk(K, g, -0.12, 0, 0, 0xe8c83a, { sit: true, y: 0.075, legs: DARK, long: true, hair: 0xc8602a, L: [-0.012, 0.19, 0.03], R: [0.012, 0.19, 0.03] }); folk(K, g, 0.02, 0, 0, 0x3ac0a0, { sit: true, y: 0.075, legs: DARK, L: [-0.034, 0.1, 0.05], R: [0.05, 0.25, 0.03] }); folk(K, g, 0.14, 0, -0.3, 0x8a5ad8, { sit: true, y: 0.075, legs: DARK, hair: 0xe8e4dc, L: [-0.012, 0.19, 0.03], R: [0.012, 0.19, 0.03] }); }
  // les plots, la manche à air, la verdure
  { const x = -0.88, z = -0.82; f.wall(0.008, 0.012, 0.5, 5, x, 0, z, HULL); for (let k = 0; k < 4; k++) f.add(new THREE.CylinderGeometry(0.034 - k * 0.005, 0.039 - k * 0.005, 0.05, 7, 1, true).rotateZ(PI / 2 + 0.25), x - 0.0 + 0.04 + k * 0.047, 0.47 - k * 0.012, z, k % 2 ? HULL : RED); }
  for (const [x, z] of [[-0.93, 0.32], [0.9, 0.14], [0.34, 0.92], [-0.08, 0.94]]) { f.wall(0.014, 0.018, 0.13, 6, x, 0, z, HULL); f.wall(0.019, 0.019, 0.026, 6, x, 0.105, z, NEON, 'neon'); } for (const [x, z, r] of [[-0.9, -0.5, 0.08], [-0.86, -0.38, 0.06], [0.36, -0.88, 0.08], [0.24, -0.93, 0.06], [-0.9, 0.9, 0.07]]) f.ball(r, x, r * 0.6, z, dk(LEAF, 0.95 + H(Math.round(x * 90) + 99, 972) * 0.25), false, 1.1, 0.85, 1);
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), TRIM = [0xf08a2a, 0x3a8ae0, 0xd84a8a][v], NEON = [0x5ae0ff, 0x7affc0, 0xffd85a][v], CARS = [[0xe8483a, 0x3ab07a, 0xf2c23a, 0x3a8ae0], [0x3a8ae0, 0xe8483a, 0x3ab07a, 0xf2c23a], [0x3ab07a, 0xf2c23a, 0x8a5ad8, 0xe8483a]][v], HULL = 0xf0f2f6;
  ground(f, 0.0, 0.05, 0.9, 0.84, 0xd4dae2, 961, 0.004, 12, 4); disc(f, TX, 0.016, TZ, 0.6, 14, NEON, 0.57, 'neon'); perch(f, 24, 8, TRIM, NEON, true);
  for (const [t, c] of [[0.1, 0xb4bcc6], [0.27, CARS[1]], [0.44, 0x9aa4b0], [0.61, CARS[3]], [0.79, CARS[1]]]) { const [x, y, z] = spire(t, 0.4); posed(f, x, y + 0.012, z, OUT - (1 - t) * LAPS * PI * 2 + PI / 2, 0.23, 0.92, (g) => g.box(0.15, 0.06, 0.28, 0, 0, 0, c)); }
  { const b = f.sub(TX, TZ, OUT); b.box(0.24, 0.03, 0.56, 0, Y1 - 0.03, 0.64, HULL); b.box(0.2, 0.012, 0.5, 0, Y1, 0.64, 0xf2c23a); b.cyl(0.1, 0.085, 0.03, 7, -0.33, 1.12, 1.06, HULL); blob(b, -0.33, 1.06, 1.15, TRIM); } { const g = f.sub(0.56, 0.44, OUT); g.box(0.4, 0.075, 0.36, 0, 0, 0, 0x3a6ad0); g.box(0.4, 0.07, 0.36, 0, 0.075, 0, 0xe0483a); for (const s of [-1, 1]) blob(g, s * 0.26, 0.04, 0, s > 0 ? 0xe8c83a : 0x5a8af0); }
  f.box(0.07, 0.36, 0.07, 0.76, 0, -0.72, 0x7a5a3c); f.ball(0.2, 0.76, 0.46, -0.74, LEAF); posed(f, 0.74, 0.6, -0.62, 2.5, -0.75, 1.05, (g) => g.box(0.16, 0.06, 0.3, 0, 0, 0, CARS[3])); for (const [x, z, c, a] of [[-0.72, 0.62, CARS[1], 0.5], [-0.34, 0.76, CARS[2], 0.35]]) { disc(f, x, 0.016, z, 0.19, 9, NEON, 0.15, 'neon'); f.sub(x, z, a).box(0.18, 0.07, 0.35, 0, 0.055, 0, c); }
  f.box(0.26, 0.09, 0.13, 0.79, 0, -0.21, TRIM); for (const [x, z, c] of [[0.56, 0.02, 0xf28a3c], [0.56, -0.46, HULL], [-0.5, 0.55, 0x5a8af0], [-0.52, 0.88, HULL], [0.25, 0.77, 0xe8c83a], [0.12, 0.72, 0x3ac0a0], [0.01, 0.67, 0x8a5ad8]]) blob(f, x, z, 0, c);
}

/** L'usine automobile, de l'âge industriel à l'âge futuriste, et sa version de loin si le kit la prend */
export function carworksModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = age <= 3 ? 3 : age === 4 ? 4 : 5, vv = ((v % 3) + 3) % 3;
  if (a === 5) { age5(p, K, vv); if (K.far) far5(K.far(), vv); return; }
  if (a === 3) age3(p, K, vv); else age4(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
