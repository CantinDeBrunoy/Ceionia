import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, LEAF, IRON, H, dk, mason, CREW } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * L'aéroport (4 × 4) façon maquette (chantier des bâtiments détaillés, lot 2, 22 déc. 2026), de -2 à 2, façade vers +z.
 * L'avion du jeu (`transports.ts`, `flightPlan`) garde son trajet : il attend à son poste (0,6 ; -0,45), nez vers +x, roule
 * le long de z = -0,45 jusqu'à la voie x = 1,72, descend jusqu'à la piste (axe z = 1,12, 0,8 de large), décolle vers -x,
 * revient se poser vers -x, dégage par la voie x = -0,6 et regagne son poste. Ces bandes restent libres ; l'avion mesure
 * environ 1,45 de long et 1,2 d'envergure (ses ailes, à son poste, vont de z = -1,03 à 0,13).
 * - Époque moderne : l'aérogare vitrée au toit en vagues, le petit avion régional à hélices garé au poste 1 où l'on monte
 *   par l'escalier, ses bagages qu'on charge, le camion-citerne ; la passerelle repliée du poste 2 ; le hangar voûté où l'on
 *   révise un avion d'affaires ; la tour de contrôle ; le radar qui tourne ; la caserne des pompiers et son engin ; le dépôt
 *   de carburant ; la manche à air, les feux de piste et de voie de circulation.
 * - Âge futuriste, l'aéroport hypersonique : l'aérogare sous sa grande aile blanche, l'avion hypersonique en flèche garé au
 *   poste 1 et son tube d'embarquement, la tour fine à disque, le dôme de maintenance, la sphère des capteurs et son anneau
 *   qui tourne, les sphères d'hydrogène, les robots à bagages, les navettes autonomes, les drones de piste.
 */
const ASPH = 0x4f535a, TAXI = 0x5d6169, APRON = 0xb8b4ac, YEL = 0xf2c23a, WHITE = 0xf4f2ee, GLASS = 0x6a8aa8, LIT = 0xffe2a0;
const NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0];
/** couleur de la compagnie (bande des avions, enseigne) selon la variante */
const CO = [0x2f6fb0, 0xd84a3e, 0x2f8a5a];
const RZ = 1.12;

/** La piste, ses marques et ses feux ; les deux voies de circulation ; l'aire de trafic et ses lignes */
function field(f: Fr, fut: boolean, ne: number) {
  const run = fut ? 0x3e434c : ASPH, mark = fut ? 0xe8f4ff : WHITE;
  f.box(3.96, 0.01, 0.8, 0, -0.008, RZ, run);
  for (let x = -1.32; x <= 1.33; x += 0.22) f.box(0.13, 0.002, 0.016, x, 0.002, RZ, mark);
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 8; k++) f.box(0.16, 0.002, 0.03, sx * 1.74, 0.002, RZ - 0.26 + k * 0.074, mark);
    for (const dz of [-0.2, 0.2]) f.box(0.2, 0.002, 0.07, sx * 1.36, 0.002, RZ + dz, mark);
    for (const dz of [-0.12, 0.12]) f.box(0.1, 0.002, 0.04, sx * 1.1, 0.002, RZ + dz, mark);
    f.box(0.022, 0.002, 0.78, sx * 1.9, 0.002, RZ, mark);
    // les feux de fin de piste (vert à l'entrée, rouge à la sortie) et les rampes d'approche
    for (let k = 0; k < 7; k++) f.box(0.018, 0.012, 0.018, sx * 1.93, 0.0, RZ - 0.3 + k * 0.1, fut ? ne : sx > 0 ? 0x3aff7a : 0xff4a3a, fut ? 'neon' : true);
    // les traces de gomme des atterrissages
    if (!fut) for (let k = 0; k < 4; k++) f.box(0.42 - k * 0.07, 0.002, 0.04, sx * (1.1 - k * 0.14), 0.0025, RZ + (k % 2 ? 0.05 : -0.05), dk(run, 0.8));
  }
  for (const z of [RZ - 0.37, RZ + 0.37]) f.box(3.8, 0.002, 0.012, 0, 0.002, z, mark);
  for (let x = -1.8; x <= 1.81; x += 0.3) for (const z of [RZ - 0.42, RZ + 0.42]) {
    if (fut) f.box(0.05, 0.004, 0.012, x, 0.0, z, ne, 'neon');
    else { f.box(0.006, 0.02, 0.006, x, 0, z, 0x8a8f96); f.box(0.018, 0.012, 0.018, x, 0.02, z, 0xfff1c9, true); }
  }
  for (let x = -1.7; x <= 1.71; x += 0.17) f.box(0.012, 0.004, 0.012, x, 0.002, RZ, 0xfff8e8, true);
  // les feux de pente d'approche, au bord de la piste
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) f.box(0.03, 0.03, 0.02, sx * 1.4 + k * 0.04 * sx, 0, RZ + sx * 0.48, k < 2 ? 0xff5a4a : WHITE, true);
  // les voies de circulation : axe jaune (ou lumineux), feux bleus, barres d'arrêt
  for (const x of [-0.6, 1.72]) {
    f.box(0.22, 0.01, 1.2, x, -0.008, 0.12, fut ? 0x474c55 : TAXI);
    f.box(0.012, 0.002, 1.2, x, 0.002, 0.12, fut ? ne : YEL, fut ? 'neon' : false);
    for (let z = -0.4; z < 0.7; z += 0.18) for (const s of [-1, 1]) f.box(0.014, 0.012, 0.014, x + s * 0.12, 0, z, fut ? 0x6ab0ff : 0x4a8aff, fut ? 'neon' : true);
    for (const d of [0, 0.03]) f.box(0.22, 0.002, 0.01, x, 0.002, 0.6 + d, YEL);
    for (let k = 0; k < 5; k++) f.box(0.014, 0.008, 0.014, x - 0.08 + k * 0.04, 0, 0.64, 0xffd84a, true);
  }
  // l'aire de trafic, ses joints, la ligne de circulation et les lignes de guidage des postes
  f.box(3.96, 0.01, 1.46, 0, -0.008, -0.6, fut ? 0xd8dde2 : APRON);
  for (let x = -1.8; x < 1.9; x += 0.36) f.box(0.004, 0.002, 1.46, x, 0.002, -0.6, dk(fut ? 0xd8dde2 : APRON, 0.9));
  for (let z = -1.2; z < 0.1; z += 0.36) f.box(3.96, 0.002, 0.004, 0, 0.002, z, dk(fut ? 0xd8dde2 : APRON, 0.9));
  f.box(2.32, 0.002, 0.012, 0.56, 0.002, -0.45, fut ? ne : YEL, fut ? 'neon' : false);
  f.box(0.012, 0.002, 0.7, -1.5, 0.002, -0.85, YEL); f.box(0.3, 0.002, 0.012, -1.5, 0.002, -1.2, YEL);
  f.box(0.012, 0.002, 0.5, 0.15, 0.002, -0.95, YEL);
}

/** Avion régional à hélices, nez vers +x local : fuselage, ailes hautes, moteurs, hélices, empennage en T, bande de couleur */
function turboprop(f: Fr, co: number) {
  f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.6, 10).rotateZ(PI / 2), 0, 0.09, 0, WHITE);
  f.add(new THREE.SphereGeometry(0.045, 10, 5).scale(1.7, 0.95, 1), 0.3, 0.088, 0, WHITE);
  f.add(new THREE.CylinderGeometry(0.045, 0.014, 0.22, 10).rotateZ(PI / 2 + 0.1), -0.4, 0.1, 0, WHITE);
  f.add(new THREE.CylinderGeometry(0.046, 0.046, 0.6, 10, 1, true).rotateZ(PI / 2).scale(1, 0.25, 1), 0, 0.085, 0, co);
  f.box(0.05, 0.02, 0.06, 0.32, 0.105, 0, 0x2a3a4a);
  for (let k = 0; k < 8; k++) f.box(0.018, 0.014, 0.004, -0.2 + k * 0.05, 0.1, 0.046, 0x3a4a5a);
  f.box(0.1, 0.012, 0.86, 0.04, 0.136, 0, WHITE);
  for (const s of [-1, 1]) {
    f.add(new THREE.CylinderGeometry(0.024, 0.02, 0.14, 8).rotateZ(PI / 2), 0.08, 0.118, s * 0.18, WHITE);
    f.cyl(0.006, 0.006, 0.01, 6, 0.15, 0.112, s * 0.18, IRON);
    f.box(0.004, 0.13, 0.016, 0.158, 0.054, s * 0.18, 0x2a2a2e, false, 0, 0); f.box(0.004, 0.016, 0.13, 0.158, 0.112, s * 0.18, 0x2a2a2e);
    f.box(0.06, 0.004, 0.02, 0.04, 0.142, s * 0.41, co);
  }
  f.box(0.08, 0.12, 0.008, -0.46, 0.12, 0, WHITE); f.box(0.08, 0.008, 0.26, -0.48, 0.24, 0, WHITE);
  f.box(0.06, 0.05, 0.01, -0.47, 0.16, 0, co);
  for (const [x, z] of [[0.24, 0], [0.04, -0.06], [0.04, 0.06]]) { f.box(0.006, 0.05, 0.006, x, 0.0, z, IRON); f.cyl(0.014, 0.014, 0.01, 6, x, 0.0, z, 0x2a2a2e); }
}

/** Avion hypersonique, nez vers +x local : fuselage effilé, nez en aiguille, aile delta, deux dérives, tuyères lumineuses */
function hyperjet(f: Fr, ne: number) {
  f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 10).rotateZ(PI / 2).scale(1, 0.8, 1), -0.05, 0.11, 0, WHITE);
  f.add(new THREE.ConeGeometry(0.05, 0.4, 10).rotateZ(-PI / 2).scale(1, 0.8, 1), 0.45, 0.11, 0, WHITE);
  f.box(0.12, 0.022, 0.05, 0.3, 0.135, 0, 0x2a3040);
  const g = new THREE.BufferGeometry(), wing = [0.3, 0, 0, -0.34, 0, 0.42, -0.34, 0, -0.42];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...wing, wing[0], wing[1], wing[2], wing[6], wing[7], wing[8], wing[3], wing[4], wing[5]], 3));
  f.add(g, 0, 0.09, 0, 0xe8ecf0);
  for (const s of [-1, 1]) { f.box(0.14, 0.006, 0.012, -0.28, 0.09, s * 0.4, ne, 'neon'); f.box(0.12, 0.12, 0.008, -0.27, 0.13, s * 0.08, WHITE, false, 0, 0); f.box(0.1, 0.006, 0.01, -0.27, 0.25, s * 0.08, ne, 'neon'); }
  for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 8).rotateZ(PI / 2), -0.36, 0.08, s * 0.06, 0xc8ced6); f.cyl(0.026, 0.026, 0.004, 8, -0.42, 0.08, s * 0.06, ne, 'neon'); }
  f.box(0.62, 0.004, 0.102, -0.05, 0.11, 0, ne, 'neon');
  for (const [x, z] of [[0.36, 0], [-0.1, -0.08], [-0.1, 0.08]]) { f.box(0.006, 0.06, 0.006, x, 0, z, IRON); f.cyl(0.014, 0.014, 0.01, 6, x, 0, z, 0x2a2a2e); }
}

/** Passerelle télescopique de (x0, z0) (rotonde contre l'aérogare) à (x1, z1) (cabine), à la hauteur y */
function jetBridge(f: Fr, x0: number, z0: number, x1: number, z1: number, y: number, body: number, band: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
  f.cyl(0.06, 0.06, y + 0.06, 10, x0, 0, z0, 0xd8dde2);
  for (let k = 0; k < 3; k++) {
    const a = 0.05 + (k * (L - 0.1)) / 3, b = a + (L - 0.1) / 3 + 0.01, m = (a + b) / 2, w = 0.086 - k * 0.006;
    f.box(w, w * 0.9, b - a, x0 + Math.sin(ry) * m, y, z0 + Math.cos(ry) * m, k % 2 ? dk(body, 0.92) : body, false, 0, ry);
    f.box(w + 0.002, 0.014, b - a - 0.02, x0 + Math.sin(ry) * m, y + w * 0.5, z0 + Math.cos(ry) * m, 0x9fd0e4, true, 0, ry);
  }
  const lx = x0 + Math.sin(ry) * L * 0.72, lz = z0 + Math.cos(ry) * L * 0.72;
  f.box(0.02, y, 0.02, lx, 0, lz, 0x6a7280); f.box(0.1, 0.03, 0.04, lx, 0, lz, 0x3c3c40, false, 0, ry);
  f.box(0.1, 0.1, 0.07, x1, y - 0.01, z1, body, false, 0, ry); f.box(0.104, 0.02, 0.074, x1, y + 0.07, z1, band, false, 0, ry);
}
/** Petit véhicule d'aire (caisse, cabine vitrée, quatre roues), nez vers +x local */
function vehicle(f: Fr, x: number, z: number, ry: number, c: number, l = 0.14, w = 0.08, h = 0.05) {
  const g = f.sub(x, z, ry);
  g.box(l, h, w, 0, 0.012, 0, c); g.box(l * 0.35, h * 0.8, w * 0.92, l * 0.28, 0.012 + h, 0, 0x9fc4dc);
  for (const dx of [-l * 0.32, l * 0.32]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 8).rotateX(PI / 2), dx, 0.016, s * (w / 2 + 0.004), 0x2a2a2e);
}
/** Tracteur à bagages et son train de chariots, vers +x local */
function baggageTrain(f: Fr, x: number, z: number, ry: number, cols: number[], robot = false) {
  const g = f.sub(x, z, ry);
  if (robot) { g.box(0.07, 0.04, 0.06, 0.1, 0.012, 0, WHITE); g.box(0.072, 0.004, 0.062, 0.1, 0.05, 0, NEON[1], 'neon'); }
  else { g.box(0.07, 0.04, 0.06, 0.1, 0.012, 0, YEL); g.box(0.03, 0.04, 0.05, 0.08, 0.05, 0, 0x2a2a30); }
  cols.forEach((c, k) => {
    const cx = -k * 0.09;
    g.box(0.075, 0.012, 0.06, cx, 0.02, 0, 0x8a8f96);
    g.box(0.06, 0.04, 0.05, cx, 0.032, 0, c);
    for (const s of [-1, 1]) g.cyl(0.012, 0.012, 0.006, 6, cx + s * 0.025, 0.0, 0.03, 0x2a2a2e);
  });
}
/** Arbre feuillu */
function tree(f: Fr, x: number, z: number, s: number) {
  f.cyl(0.014 * s, 0.02 * s, 0.16 * s, 5, x, 0, z, C.darkwood);
  f.ball(0.11 * s, x, 0.22 * s, z, LEAF, false, 1, 0.9, 1);
  f.ball(0.08 * s, x + 0.05 * s, 0.3 * s, z - 0.03 * s, dk(LEAF, 1.08));
}

/** Époque moderne */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), co = CO[v], crew = CREW[4];
  field(f, false, 0);
  // l'aérogare : socle, façade vitrée allumée et ses montants, toit en vagues, enseigne, salle d'embarquement
  const tx = -0.86, tz = -1.64, TW = 2.2, TD = 0.56, TH = 0.36, zf = tz + TD / 2;
  f.box(TW, TH, TD, tx, 0, tz, 0xe8eaee);
  f.box(TW - 0.08, 0.25, 0.006, tx, 0.04, zf + 0.002, GLASS, true);
  for (let k = 0; k <= 20; k++) f.box(0.012, 0.26, 0.014, tx - TW / 2 + 0.04 + k * (TW - 0.08) / 20, 0.035, zf + 0.006, 0xd8dde2);
  f.box(TW, 0.012, 0.02, tx, 0.17, zf + 0.008, 0xd8dde2);
  for (let k = 0; k < 6; k++) f.add(new THREE.BoxGeometry(0.4, 0.024, TD + 0.12), tx - TW / 2 + 0.2 + k * 0.36, TH + 0.03, tz + 0.02, 0xf4f2ee, false, k % 2 ? 0.08 : -0.08);
  f.box(0.8, 0.06, 0.02, tx + 0.2, TH - 0.05, zf + 0.012, co); for (let k = 0; k < 10; k++) f.box(0.05, 0.03, 0.006, tx - 0.12 + k * 0.07, TH - 0.035, zf + 0.022, WHITE, true);
  // la file des voyageurs qui montent dans le bus de piste, devant l'aérogare
  for (let k = 0; k < 5; k++) { person(f, -0.98 + k * 0.07, -1.3, PI / 2, [0x3a6ab8, 0xd8786c, 0x4fa860, 0x2a2a2e, 0xf2c23a][k], { hat: 'none' }); if (k % 2) f.box(0.035, 0.05, 0.022, -0.98 + k * 0.07, 0, -1.26, [0xd84a3e, 0x3c3c40][k % 4 === 1 ? 0 : 1]); }
  // les drapeaux devant l'aérogare (immobiles), aux couleurs du joueur et de la compagnie
  for (const [x, c] of [[-1.9, TEAM_FLAG], [-1.8, co], [-1.7, TEAM_FLAG]] as [number, number][]) { f.cyl(0.005, 0.007, 0.4, 5, x, 0, zf + 0.06, 0x9aa3ad); f.box(0.004, 0.07, 0.11, x, 0.31, zf + 0.115, c); }
  // le poste 1 : l'avion régional garé nez vers l'aérogare, l'escalier, les voyageurs qui y montent, l'hôtesse
  const ax = -1.48, az = -0.72;
  turboprop(f.sub(ax, az, PI / 2), co);
  const st = f.sub(ax + 0.08, az - 0.2, PI / 2);
  st.box(0.06, 0.03, 0.18, 0, 0.012, 0.02, 0xe8eaee); for (let k = 0; k < 5; k++) st.box(0.05, 0.006, 0.02, 0, 0.03 + k * 0.016, -0.04 + k * 0.02, 0x8a8f96);
  for (const s of [-1, 1]) st.tube([s * 0.028, 0.04, -0.06], [s * 0.028, 0.12, 0.05], 0.003, 0x8a8f96, false, 4);
  person(f, ax + 0.13, az - 0.26, PI, 0x1e2a48, { hat: 'cap', hatColor: 0x1e2a48, arms: 'one' });
  for (const [x, z, c, b] of [[-1.38, -0.98, 0x8a5a8a, 0xd84a3e], [-1.34, -1.08, 0x3a4a6a, 0x3c3c40], [-1.3, -1.18, 0x4fa860, null], [-1.26, -1.26, 0xf2c23a, 0x3a6ab8]] as [number, number, number, number | null][]) {
    person(f, x, z, PI * 0.9, c, { hat: 'none' }); if (b !== null) f.box(0.035, 0.05, 0.022, x + 0.04, 0, z, b);
  }
  // ses bagages : le tracteur et ses chariots, le bagagiste qui charge la soute ; le camion-citerne et son tuyau
  baggageTrain(f, -1.7, -0.98, PI / 2, [0xd84a3e, 0x3c7fd8, 0xf2c23a]);
  mason(K, f, -1.6, -0.66, -PI / 2, crew.body[v % 4], 0.3, 0, 'helmet', YEL);
  f.box(0.08, 0.05, 0.06, -1.62, 0.04, -0.6, 0x6a4a2a);
  const ft = f.sub(-1.1, -0.42, PI / 2);
  ft.box(0.1, 0.07, 0.28, 0, 0.012, 0, 0xd84a3e); ft.box(0.09, 0.05, 0.08, 0, 0.08, 0.11, 0x9fc4dc);
  ft.add(new THREE.CylinderGeometry(0.044, 0.044, 0.18, 10).rotateX(PI / 2), 0, 0.12, -0.04, 0xe8eaee);
  for (const z of [-0.09, 0.09]) for (const s of [-1, 1]) ft.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateZ(PI / 2), s * 0.052, 0.022, z, 0x2a2a2e);
  f.tube([-1.16, 0.05, -0.42], [-1.32, 0.12, -0.56], 0.005, 0x2a2a2e, false, 4);
  // le poste 2 : la passerelle repliée, le groupe électrique, le camion du traiteur qui attend, les cônes
  jetBridge(f, 0.15, -1.38, 0.1, -1.1, 0.15, 0xd8dde2, co);
  vehicle(f, 0.36, -1.15, 0, 0x6a7280, 0.1, 0.07, 0.05);
  const ct = f.sub(-0.2, -1.12, 0);
  ct.box(0.18, 0.05, 0.09, 0, 0.012, 0, WHITE); ct.box(0.05, 0.05, 0.08, 0.1, 0.012, 0, 0x9fc4dc);
  for (const s of [-1, 1]) ct.tube([-0.06, 0.06, s * 0.03], [0.04, 0.14, -s * 0.03], 0.004, 0x8a8f96, false, 4);
  ct.box(0.15, 0.08, 0.09, -0.01, 0.15, 0, WHITE); ct.box(0.15, 0.02, 0.092, -0.01, 0.2, 0, co);
  for (const [x, z] of [[-0.3, -0.25], [0.2, -0.25], [1.4, -0.9], [-0.9, -0.2]]) { f.cone(0.014, 0.04, 6, x, 0, z, 0xf28a3c); f.box(0.018, 0.006, 0.006, x, 0.02, z, WHITE); }
  // les numéros des portes, lumineux
  for (const [x, n] of [[-1.48, 1], [0.15, 2]]) { f.box(0.08, 0.05, 0.01, x, 0.26, zf + 0.012, 0x2a3440); for (let k = 0; k < n; k++) f.box(0.012, 0.034, 0.012, x - 0.01 * (n - 1) + k * 0.02, 0.268, zf + 0.018, LIT, true); }

  // le hangar voûté et l'avion d'affaires qu'on révise, son nez dehors ; le mécanicien, la servante d'outils
  const hx = 0.86, hz = -1.62, HW = 0.78, HD = 0.6, R = HW / 2, hf = hz + HD / 2;
  f.box(HW, 0.12, HD, hx, 0, hz, 0xc4ccd4);
  f.add(new THREE.CylinderGeometry(R, R, HD, 14, 1, true, -PI / 2, PI).rotateX(-PI / 2).scale(1, 0.75, 1), hx, 0.12, hz, 0xb8c2cc);
  f.add(new THREE.CircleGeometry(R, 14, 0, PI).scale(1, 0.75, 1), hx, 0.12, hz - HD / 2 - 0.001, 0xc4ccd4, false, 0, 0, PI);
  for (let k = 0; k < 5; k++) f.add(new THREE.TorusGeometry(R + 0.005, 0.006, 3, 14, PI).scale(1, 0.75, 1), hx, 0.12, hz - HD / 2 + 0.05 + k * (HD - 0.1) / 4, 0x8a96a2);
  f.add(new THREE.CircleGeometry(R - 0.03, 14, 0, PI).scale(1, 0.75, 1), hx, 0.12, hf + 0.001, 0x2a3038);
  f.box(HW - 0.06, 0.12, 0.004, hx, 0, hf + 0.001, 0x2a3038);
  for (let k = 0; k < 7; k++) f.box(0.012, 0.3, 0.004, hx - 0.33 + k * 0.11, 0, hf + 0.004, YEL);
  f.box(0.3, 0.05, 0.01, hx, 0.4, hf - 0.02, co); for (let k = 0; k < 5; k++) f.box(0.03, 0.022, 0.004, hx - 0.09 + k * 0.045, 0.414, hf - 0.012, WHITE, true);
  const bj = f.sub(hx, hf + 0.06, -PI / 2, 0.7);
  bj.add(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 10).rotateZ(PI / 2), 0, 0.08, 0, WHITE); bj.add(new THREE.SphereGeometry(0.04, 10, 5).scale(1.8, 1, 1), 0.2, 0.08, 0, WHITE);
  bj.box(0.08, 0.008, 0.6, -0.02, 0.06, 0, WHITE); bj.box(0.06, 0.1, 0.006, -0.22, 0.1, 0, co); bj.box(0.05, 0.006, 0.2, -0.24, 0.2, 0, WHITE);
  for (const s of [-1, 1]) bj.add(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8).rotateZ(PI / 2), -0.15, 0.11, s * 0.06, 0xc8ccd2);
  mason(K, f, hx + 0.18, hf + 0.16, PI + 0.5, crew.body[(v + 1) % 4], 0.7, 0, 'cap', 0x2a2a30);
  f.box(0.06, 0.07, 0.04, hx - 0.26, 0, hf + 0.1, 0xd84a3e); f.box(0.064, 0.008, 0.044, hx - 0.26, 0.07, hf + 0.1, 0x3a3a40);

  // la tour de contrôle : socle vitré, fût cannelé, étage technique, vigie aux vitres inclinées, toit, radôme, antennes
  const TX = 1.72, TZ = -1.62, TY = 1.8;
  f.box(0.36, 0.2, 0.34, TX, 0, TZ, 0xd8d6d0); f.box(0.34, 0.1, 0.006, TX, 0.05, TZ + 0.172, GLASS, true);
  f.box(0.38, 0.02, 0.36, TX, 0.2, TZ, 0xc8c6c0);
  f.cyl(0.08, 0.1, TY - 0.2, 10, TX, 0.2, TZ, 0xe4e2dc);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; f.box(0.012, TY - 0.2, 0.012, TX + Math.sin(a) * 0.088, 0.2, TZ + Math.cos(a) * 0.088, 0xd0cec8); }
  for (let y = 0.4; y < TY - 0.1; y += 0.16) f.box(0.022, 0.05, 0.012, TX, y, TZ + 0.096, GLASS, true);
  f.cyl(0.15, 0.1, 0.08, 10, TX, TY - 0.1, TZ, 0xd8d6d0); f.cyl(0.16, 0.16, 0.06, 10, TX, TY - 0.02, TZ, 0xc8c6c0);
  f.add(new THREE.CylinderGeometry(0.22, 0.17, 0.15, 10, 1, true), TX, TY + 0.04, TZ, 0x9fd0e4, true);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; f.box(0.008, 0.155, 0.008, TX + Math.sin(a) * 0.195, TY + 0.04, TZ + Math.cos(a) * 0.195, 0x3a4048); }
  f.cyl(0.24, 0.23, 0.035, 10, TX, TY + 0.19, TZ, 0x5d6878);
  f.ball(0.06, TX + 0.08, TY + 0.27, TZ - 0.06, 0xf4f2ee, false, 1, 1, 1, 1);
  f.cyl(0.006, 0.006, 0.28, 4, TX - 0.06, TY + 0.225, TZ, 0x9aa3ad); f.box(0.022, 0.022, 0.022, TX - 0.06, TY + 0.5, TZ, 0xff4a3a, true);
  person(f, TX - 0.05, TZ + 0.1, 0.4, WHITE, { y: TY + 0.04, hat: 'none', arms: 'front' });

  // le radar sur son pylône, qui tourne ; l'antenne d'alignement ; la manche à air
  const RX = 1.1, RZr = 0.38;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.add(new THREE.BoxGeometry(0.012, 0.5, 0.012).translate(0, 0.25, 0), RX + dx * 0.05, 0, RZr + dz * 0.05, 0x8a8f96, false, dz * 0.06, -dx * 0.06);
  for (const y of [0.15, 0.32]) f.box(0.1, 0.008, 0.1, RX, y, RZr, 0x8a8f96);
  f.box(0.08, 0.03, 0.08, RX, 0.5, RZr, 0x5d6878);
  const rp = f.w(RX, 0.54, RZr), radar = f.on(K.turn(rp, [0, 1, 0], 0.25), rp);
  radar.add(new THREE.BoxGeometry(0.3, 0.07, 0.012).translate(0, 0.05, 0), RX, 0.54, RZr + 0.02, 0xe4e2dc, false, 0, -0.25);
  radar.box(0.03, 0.04, 0.03, RX, 0.54, RZr, 0x3c3c40);
  for (let k = 0; k < 6; k++) f.box(0.012, 0.08, 0.012, 1.5 + k * 0.05, 0, 0.6, 0xd84a3e);
  f.box(0.3, 0.01, 0.012, 1.62, 0.08, 0.6, 0xd84a3e);
  f.cyl(0.006, 0.006, 0.4, 4, -0.05, 0, 0.62, 0x9aa3ad);
  const sock = f.on(K.sway(f.w(-0.05, 0.39, 0.62), [0, 1, 0], 0.5, 0.4), f.w(-0.05, 0.39, 0.62));
  for (let k = 0; k < 4; k++) sock.add(new THREE.CylinderGeometry(0.026 - k * 0.004, 0.022 - k * 0.004, 0.035, 6).rotateZ(PI / 2), -0.02 + k * 0.035, 0.39, 0.62, k % 2 ? WHITE : 0xf28a3c);
  // la caserne des pompiers : deux portes, l'engin sorti, la gyrophare, le pompier
  f.box(0.46, 0.22, 0.28, 0.38, 0, 0.36, 0xe8e4dc); f.box(0.48, 0.03, 0.3, 0.38, 0.22, 0.36, 0xd84a3e);
  for (const x of [0.28, 0.48]) f.box(0.15, 0.15, 0.006, x, 0, 0.503, 0x6a7a8a);
  f.box(0.04, 0.03, 0.04, 0.38, 0.25, 0.36, 0xff4a3a, true);
  const fe = f.sub(0.28, 0.6, 0);
  fe.box(0.12, 0.08, 0.22, 0, 0.012, 0, 0xd84a3e); fe.box(0.11, 0.05, 0.06, 0, 0.09, 0.07, 0x9fc4dc); fe.box(0.03, 0.03, 0.12, 0, 0.1, -0.04, 0xc8ccd2);
  for (const z of [-0.07, 0.07]) for (const s of [-1, 1]) fe.add(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 8).rotateZ(PI / 2), s * 0.062, 0.024, z, 0x2a2a2e);
  person(f, 0.44, 0.6, -PI / 2, 0xd8a84a, { hat: 'helmet', hatColor: 0xd84a3e });
  // le dépôt de carburant, sa cuvette et ses tuyaux
  f.box(0.62, 0.03, 0.4, -1.6, 0, 0.42, 0xa8a49c);
  for (const [x, z] of [[-1.76, 0.36], [-1.52, 0.36], [-1.64, 0.52], [-1.4, 0.52]]) { f.cyl(0.09, 0.09, 0.14, 12, x, 0.03, z, 0xe8eaee); f.cyl(0.092, 0.092, 0.012, 12, x, 0.17, z, 0xd84a3e); }
  f.box(0.5, 0.012, 0.02, -1.58, 0.03, 0.62, 0x8a8f96);
  for (let k = 0; k < 6; k++) f.box(0.006, 0.05, 0.006, -1.9 + k * 0.12, 0, 0.66, 0x9aa3ad);
  f.box(0.62, 0.006, 0.004, -1.6, 0.04, 0.66, 0x9aa3ad);
  // les abords : arbres, la voiture d'accompagnement « suivez-moi », le bus des voyageurs, le placeur
  for (const [x, z] of [[-1.92, -0.2], [1.9, 0.38], [-0.4, 0.5]]) tree(f, x, z, 0.85);
  vehicle(f, 1.9, -1.05, PI / 2, YEL, 0.12, 0.07, 0.04); f.box(0.05, 0.014, 0.03, 1.9, 0.11, -1.05, 0xff8a2a, true);
  vehicle(f, -0.6, -1.18, 0, WHITE, 0.32, 0.09, 0.08); f.box(0.32, 0.03, 0.092, -0.6, 0.05, -1.18, 0x9fc4dc); f.box(0.32, 0.012, 0.092, -0.6, 0.012, -1.18, co);
  person(f, 1.3, -0.95, -PI / 2, 0xf28a3c, { hat: 'helmet', hatColor: WHITE, arms: 'out' });
  for (const s of [-1, 1]) f.box(0.012, 0.05, 0.012, 1.3, 0.11, -0.95 + s * 0.12, 0xff6a2a, true);
  for (let k = 0; k < 5; k++) f.box(0.006, 0.05 + H(k, v) * 0.03, 0.006, -0.36 + k * 0.03, 0, -1.3, 0x6a7280);
}

/** Âge futuriste : l'aéroport hypersonique */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), ne = NEON[v], ne2 = NEON[(v + 1) % 3], PEARL = 0xe8ecf0, DARK = 0x2a3040;
  field(f, true, ne);
  // l'aérogare sous sa grande aile blanche : le hall de verre sombre allumé, l'aile, ses mâts, le liseré, le toit planté
  const tx = -0.86, tz = -1.64, TW = 2.2, TD = 0.5, TH = 0.3, zf = tz + TD / 2;
  f.box(TW, TH, TD, tx, 0, tz, DARK);
  f.box(TW - 0.06, 0.24, 0.006, tx, 0.03, zf + 0.002, 0x7aa8c8, true);
  for (let k = 0; k <= 16; k++) f.box(0.008, 0.25, 0.008, tx - TW / 2 + 0.03 + k * (TW - 0.06) / 16, 0.025, zf + 0.005, WHITE);
  f.add(new THREE.CylinderGeometry(0.9, 0.9, TW + 0.2, 16, 1, false, PI / 2 - 0.55, 1.1).rotateZ(PI / 2).scale(1, 0.4, 1), tx, TH - 0.28, tz + 0.06, WHITE);
  f.add(new THREE.TorusGeometry(0.9, 0.008, 3, 12, 1.1).rotateZ(PI / 2 - 0.55).rotateY(PI / 2).scale(1, 0.4, 1), tx + TW / 2 + 0.1, TH - 0.28, tz + 0.06, ne, 'neon');
  f.box(TW + 0.2, 0.006, 0.006, tx, TH - 0.28 + 0.4 * 0.9 * Math.cos(0.55), tz + 0.06 + 0.9 * Math.sin(0.55), ne, 'neon');
  for (const x of [tx - 0.9, tx - 0.3, tx + 0.3, tx + 0.9]) f.tube([x, 0, zf + 0.12], [x, TH + 0.04, zf + 0.04], 0.012, PEARL, false, 6);
  for (let k = 0; k < 10; k++) f.ball(0.04, tx - 0.9 + k * 0.2, TH + 0.08, tz - 0.12 + (k % 2) * 0.08, k % 3 ? LEAF : 0x5a8a3a, false, 1, 0.5, 1);
  f.box(0.9, 0.07, 0.012, tx + 0.3, TH - 0.06, zf + 0.012, DARK); f.box(0.84, 0.03, 0.004, tx + 0.3, TH - 0.04, zf + 0.02, ne, 'neon');
  for (let k = 0; k < 4; k++) person(f, -0.95 + k * 0.07, -1.3, PI / 2, [0x8a5ad8, WHITE, 0xd84a8a, 0x3a6ab8][k], { hat: 'none' });
  for (const [x, c] of [[-1.9, TEAM_FLAG], [-1.8, ne], [-1.7, TEAM_FLAG]] as [number, number][]) { f.cyl(0.005, 0.007, 0.42, 5, x, 0, zf + 0.16, 0xc4cad2); if (c === TEAM_FLAG) f.box(0.004, 0.07, 0.11, x, 0.33, zf + 0.215, c); else f.box(0.012, 0.1, 0.012, x, 0.32, zf + 0.16, c, 'neon'); }
  // le poste 1 : l'avion hypersonique garé, le tube d'embarquement vitré, le robot à bagages, la technicienne
  const ax = -1.42, az = -0.62;
  hyperjet(f.sub(ax, az, PI / 2), ne);
  const L0 = -1.39, L1 = az - 0.34;
  f.box(0.08, 0.08, L0 - L1 + 0.0, ax + 0.1, 0.1, (L0 + L1) / 2, 0x9fd0e4, true); f.box(0.084, 0.012, L0 - L1, ax + 0.1, 0.18, (L0 + L1) / 2, WHITE);
  f.box(0.084, 0.004, L0 - L1, ax + 0.1, 0.1, (L0 + L1) / 2, ne, 'neon');
  for (const z of [-1.2, -1.04]) f.cyl(0.012, 0.012, 0.1, 6, ax + 0.1, 0, z, PEARL);
  baggageTrain(f, -1.78, -0.9, PI / 2, [0x3a4250, 0x3a4250], true);
  mason(K, f, -1.7, -0.6, -PI / 2, WHITE, 0.5, 0, 'none');
  // le poste 2 : la passerelle repliée, le robot de servitude, les bornes
  jetBridge(f, 0.15, -1.38, 0.1, -1.1, 0.15, PEARL, ne);
  f.box(0.1, 0.04, 0.08, 0.36, 0.012, -1.15, WHITE); f.box(0.1, 0.004, 0.08, 0.36, 0.055, -1.15, ne2, 'neon');
  for (const x of [-0.3, 0.2, -0.9]) { f.cyl(0.012, 0.014, 0.06, 6, x, 0, -0.25, WHITE); f.cyl(0.013, 0.013, 0.01, 6, x, 0.06, -0.25, ne, 'neon'); }
  // le dôme de maintenance, sa baie ouverte, sa lumière, le bras robot
  const hx = 0.86, hz = -1.62;
  f.add(new THREE.SphereGeometry(0.42, 16, 8, PI / 2 + 0.55, PI * 2 - 1.1, 0, PI / 2).scale(1, 0.75, 0.8), hx, 0, hz, WHITE);
  f.box(0.5, 0.3, 0.006, hx, 0, hz, 0x1e2430); f.box(0.46, 0.004, 0.3, hx, 0.002, hz + 0.16, 0x3a4250);
  for (const s of [-1, 1]) f.box(0.012, 0.26, 0.012, hx + s * 0.22, 0, hz + 0.17, PEARL);
  f.add(new THREE.TorusGeometry(0.42, 0.006, 3, 24, PI * 2 - 1.1).rotateX(PI / 2).rotateY(-(PI / 2 + 0.55) + PI).scale(1, 1, 0.8), hx, 0.08, hz, ne, 'neon');
  f.box(0.44, 0.008, 0.004, hx, 0.24, hz + 0.17, ne, 'neon');
  const yj = f.sub(hx - 0.05, hz + 0.14, 0, 0.6); hyperjet(yj, ne2);
  f.box(0.36, 0.01, 0.2, hx, 0.0, hz + 0.44, 0x3a4250); for (const s of [-1, 1]) f.box(0.36, 0.004, 0.006, hx, 0.012, hz + 0.44 + s * 0.1, ne2, 'neon');
  const rb = f.w(hx + 0.24, 0.16, hz + 0.44), rarm = f.on((K.swing ?? K.sway)(rb, [0, 1, 0], 0.6, 0.3), rb);
  f.cyl(0.04, 0.05, 0.16, 8, hx + 0.24, 0, hz + 0.44, PEARL);
  rarm.box(0.026, 0.026, 0.2, hx + 0.24, 0.16, hz + 0.53, WHITE); rarm.ball(0.018, hx + 0.24, 0.17, hz + 0.44, ne, 'neon'); rarm.box(0.05, 0.03, 0.04, hx + 0.24, 0.14, hz + 0.63, DARK);
  // la tour fine : le fût blanc, ses anneaux, la vigie en disque allumée, le mât et son feu
  const TX = 1.7, TZ = -1.6, TY = 1.9;
  f.cyl(0.14, 0.18, 0.12, 8, TX, 0, TZ, PEARL);
  f.cyl(0.05, 0.07, TY, 8, TX, 0.12, TZ, WHITE);
  for (const y of [0.5, 0.9, 1.3, 1.7]) f.add(new THREE.TorusGeometry(0.065, 0.006, 3, 10).rotateX(PI / 2), TX, y, TZ, ne, 'neon');
  f.cyl(0.26, 0.12, 0.08, 14, TX, TY, TZ, WHITE);
  f.add(new THREE.CylinderGeometry(0.25, 0.26, 0.08, 14, 1, true), TX, TY + 0.08, TZ, 0x7ad8f0, true);
  f.cyl(0.2, 0.26, 0.04, 14, TX, TY + 0.16, TZ, WHITE);
  f.add(new THREE.TorusGeometry(0.262, 0.006, 3, 20).rotateX(PI / 2), TX, TY + 0.08, TZ, ne2, 'neon');
  f.cyl(0.004, 0.006, 0.3, 4, TX, TY + 0.2, TZ, 0x9aa3ad); f.box(0.02, 0.02, 0.02, TX, TY + 0.5, TZ, 0xff4a5a, true);
  // la sphère des capteurs sur son pylône, l'anneau qui tourne autour
  const RX = 1.1, RZr = 0.38;
  f.cyl(0.02, 0.04, 0.4, 6, RX, 0, RZr, PEARL);
  f.ball(0.09, RX, 0.48, RZr, WHITE, false, 1, 1, 1, 1);
  const rp = f.w(RX, 0.48, RZr), ring = f.on(K.turn(rp, [0, 1, 0], 0.4), rp);
  ring.add(new THREE.TorusGeometry(0.14, 0.008, 3, 16).rotateX(PI / 2 - 0.4), RX, 0.48, RZr, ne, 'neon');
  ring.box(0.03, 0.03, 0.03, RX + 0.14, 0.48, RZr, DARK);
  // les sphères d'hydrogène, leur cuvette et leurs tuyaux
  f.box(0.62, 0.02, 0.4, -1.6, 0, 0.42, 0xc8ced6);
  for (const [x, z] of [[-1.72, 0.42], [-1.46, 0.42]]) { f.ball(0.12, x, 0.17, z, WHITE, false, 1, 1, 1, 1); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; f.box(0.012, 0.1, 0.012, x + Math.cos(a) * 0.08, 0.02, z + Math.sin(a) * 0.08, 0xc4cad2); } f.add(new THREE.TorusGeometry(0.12, 0.005, 3, 16).rotateX(PI / 2), x, 0.17, z, ne2, 'neon'); }
  f.tube([-1.72, 0.06, 0.58], [-1.3, 0.06, 0.58], 0.008, 0xc4cad2, false, 5);
  // la station des secours : l'abri à toit plat, le drone pompier posé, le véhicule autonome
  f.box(0.46, 0.18, 0.28, 0.38, 0, 0.36, PEARL); f.box(0.48, 0.02, 0.3, 0.38, 0.18, 0.36, WHITE); f.box(0.48, 0.006, 0.006, 0.38, 0.19, 0.51, 0xff4a5a, 'neon');
  for (const x of [0.28, 0.48]) f.box(0.15, 0.13, 0.006, x, 0, 0.503, 0x1e2430);
  f.box(0.12, 0.02, 0.12, 0.38, 0.2, 0.36, 0xd84a3e); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.cyl(0.03, 0.03, 0.004, 8, 0.38 + a * 0.07, 0.225, 0.36 + b * 0.07, 0xff6a5a, 'neon');
  vehicle(f, 0.28, 0.62, PI / 2, 0xd84a3e, 0.2, 0.1, 0.06); f.box(0.1, 0.006, 0.1, 0.28, 0.072, 0.62, 0xff6a5a, 'neon');
  // les navettes autonomes et leur arrêt, la passagère, les drones de piste, les arbres
  for (const x of [-0.7, -0.38]) { vehicle(f, x, -1.18, 0, WHITE, 0.22, 0.09, 0.07); f.box(0.22, 0.03, 0.092, x, 0.05, -1.18, 0x7aa8c8, true); f.box(0.22, 0.006, 0.092, x, 0.03, -1.18, ne, 'neon'); }
  person(f, -0.54, -1.32, 0, 0xd8a84a, { hat: 'none' }); f.box(0.035, 0.05, 0.022, -0.5, 0, -1.32, 0x3a6ab8);
  const dp = f.w(0.5, 0.7, 0.3), dr = f.on(K.turn(dp, [0, 1, 0], 0.3), dp);
  dr.box(0.06, 0.02, 0.06, 0.5 + 0.6, 0.7, 0.3, WHITE); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dr.cyl(0.018, 0.018, 0.003, 8, 1.1 + a * 0.035, 0.715, 0.3 + b * 0.035, ne2, 'neon');
  for (const [x, z] of [[-1.92, -0.2], [1.9, 0.38], [-0.4, 0.5]]) { f.cyl(0.05, 0.05, 0.05, 8, x, 0, z, WHITE); tree(f, x, z, 0.8); }
  vehicle(f, 1.9, -1.05, PI / 2, WHITE, 0.12, 0.07, 0.04); f.box(0.12, 0.006, 0.072, 1.9, 0.095, -1.05, ne, 'neon');
  person(f, 1.3, -0.95, -PI / 2, WHITE, { hat: 'none', arms: 'out' }); for (const s of [-1, 1]) f.box(0.012, 0.05, 0.012, 1.3, 0.11, -0.95 + s * 0.12, ne, 'neon');
  // seconde passe : le taxi volant posé sur son aire et son pilote, les robots de servitude autour de l'avion, la file à
  // l'arrêt des navettes, les bacs plantés devant l'aérogare, les bornes lumineuses du poste 1
  const vx = 1.32, vz = -1.24;
  f.cyl(0.17, 0.17, 0.008, 16, vx, 0, vz, 0x3a4250); f.add(new THREE.TorusGeometry(0.15, 0.006, 3, 20).rotateX(PI / 2), vx, 0.01, vz, ne2, 'neon');
  f.ball(0.05, vx, 0.07, vz, WHITE, false, 1.4, 0.8, 1, 1); f.ball(0.035, vx + 0.04, 0.085, vz, 0x2a3040, false, 1, 0.8, 1);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.box(0.1, 0.006, 0.012, vx + a * 0.05, 0.1, vz + b * 0.05, PEARL, false, 0, PI / 4 * a * b); f.cyl(0.04, 0.04, 0.004, 10, vx + a * 0.09, 0.11, vz + b * 0.09, ne, 'neon'); }
  for (const s of [-1, 1]) f.box(0.16, 0.006, 0.008, vx, 0.012, vz + s * 0.035, 0x9aa3ad);
  person(f, vx - 0.12, vz + 0.1, PI / 2, WHITE, { hat: 'cap', hatColor: dk(ne, 0.6) });
  for (const [x, z] of [[-1.2, -0.86], [-1.62, -0.36], [-1.2, -0.3]]) { f.box(0.05, 0.04, 0.05, x, 0.012, z, WHITE); f.box(0.04, 0.004, 0.04, x, 0.052, z, ne2, 'neon'); for (const s of [-1, 1]) f.cyl(0.01, 0.01, 0.006, 6, x + s * 0.02, 0, z, 0x2a2a2e); }
  for (const [x, z] of [[-1.82, -0.28], [-1.02, -0.28], [-1.82, -1.04], [-1.02, -1.04]]) { f.cyl(0.012, 0.014, 0.06, 6, x, 0, z, WHITE); f.cyl(0.013, 0.013, 0.01, 6, x, 0.06, z, ne, 'neon'); }
  for (let k = 0; k < 6; k++) { const x = -1.85 + k * 0.38; f.box(0.1, 0.05, 0.08, x, 0, -1.34, WHITE); f.ball(0.05, x, 0.09, -1.34, LEAF, false, 1, 0.8, 1); }
  f.box(0.26, 0.01, 0.12, -0.54, 0.2, -1.3, WHITE); f.box(0.26, 0.004, 0.006, -0.54, 0.205, -1.24, ne, 'neon'); for (const x of [-0.66, -0.42]) f.box(0.01, 0.19, 0.01, x, 0, -1.34, PEARL);
}

/** Version de loin : la piste, l'aire, les grandes masses */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q), fut = age >= 5, ne = NEON[v];
  f.box(3.96, 0.01, 0.8, 0, -0.008, RZ, fut ? 0x3e434c : ASPH); f.box(3.6, 0.002, 0.03, 0, 0.002, RZ, fut ? ne : WHITE, fut ? 'neon' : false);
  for (const x of [-0.6, 1.72]) f.box(0.22, 0.01, 1.2, x, -0.008, 0.12, fut ? 0x474c55 : TAXI);
  f.box(3.96, 0.01, 1.46, 0, -0.008, -0.6, fut ? 0xd8dde2 : APRON);
  if (!fut) {
    f.box(2.2, 0.36, 0.56, -0.86, 0, -1.64, 0xe8eaee); f.box(2.12, 0.25, 0.01, -0.86, 0.04, -1.355, GLASS, true); f.box(2.2, 0.03, 0.68, -0.86, 0.36, -1.62, 0xf4f2ee);
    f.box(0.6, 0.1, 0.86, -1.48, 0.04, -0.72, WHITE); f.box(0.1, 0.01, 0.86, -1.44, 0.14, -0.72, WHITE);
    f.box(0.78, 0.4, 0.6, 0.86, 0, -1.62, 0xb8c2cc);
    f.cyl(0.09, 0.09, 1.8, 6, 1.72, 0, -1.62, 0xe4e2dc); f.cyl(0.2, 0.2, 0.2, 6, 1.72, 1.8, -1.62, 0x9fd0e4, true);
    f.box(0.46, 0.25, 0.28, 0.38, 0, 0.36, 0xd84a3e);
    f.cyl(0.24, 0.24, 0.17, 6, -1.6, 0, 0.44, 0xe8eaee);
  } else {
    f.box(2.2, 0.3, 0.5, -0.86, 0, -1.64, 0x2a3040); f.box(2.14, 0.24, 0.01, -0.86, 0.03, -1.385, 0x7aa8c8, true); f.box(2.26, 0.06, 0.8, -0.86, 0.32, -1.6, WHITE);
    f.box(0.8, 0.1, 0.84, -1.42, 0.06, -0.62, 0xe8ecf0);
    f.ball(0.42, 0.86, 0, -1.62, WHITE, false, 1, 0.75, 0.8);
    f.cyl(0.06, 0.06, 1.9, 4, 1.7, 0, -1.6, WHITE); f.cyl(0.26, 0.26, 0.2, 6, 1.7, 1.9, -1.6, 0x7ad8f0, true);
    f.box(0.46, 0.2, 0.28, 0.38, 0, 0.36, PEARL_FAR);
    for (const x of [-1.72, -1.46]) f.ball(0.12, x, 0.17, 0.42, WHITE);
  }
}
const PEARL_FAR = 0xe8ecf0;

/** L'aéroport (4 × 4) des âges 4 et 5 et sa version de loin si le kit la prend */
export function airportModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = age >= 5 ? 5 : 4, vv = ((v % 3) + 3) % 3;
  if (a === 4) age4(p, K, vv); else age5(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
