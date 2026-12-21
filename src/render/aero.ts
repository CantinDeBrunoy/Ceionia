import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, tiledRoof, lantern } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * L'aérodrome (kind `aerodrome`, 3 × 3) façon maquette (chantier des bâtiments détaillés, déc. 2026), âges 3 et 4, dessiné à
 * la taille de sa parcelle (de -1,5 à 1,5, façade vers +z). Le mât d'amarrage (0,95 ; -0,95, sommet à 1,05) et l'aire des
 * montgolfières (autour de 0,75 ; 0,05) restent où `airships.ts` pose le dirigeable et les ballons : leurs deux nacelles
 * se posent sur l'aire, qu'on laisse libre.
 * Âge industriel : la piste d'herbe tondue et le biplan qui roule, hélice qui tourne, le hangar de bois à voûte et le
 * second biplan qu'on répare, le club-house à colombages et sa terrasse, la petite tribune pavoisée, la charrette à gaz des
 * ballons, les curieux derrière la barrière, l'automobile.
 * Âge moderne (l'aéro-club) : la piste goudronnée et ses balises lumineuses, l'avion de tourisme qui roule, le hangar de
 * tôle, la petite tour de contrôle, le club-house à toit plat, la pompe à essence et le camion-citerne, le planeur sur sa
 * remorque, le parking
 */
const RW0 = 0.5, RW1 = 1.0, MX = 0.95, MZ = -0.95, PX = 0.75, PZ = 0.05, GX = -0.85, GZ = -0.85;
const CANVAS = 0xe0d0a8, CANVAS2 = 0xc8b890, DOPE = 0xd84a3e, ASPH = 0x5d6169, WHITE = 0xf4f4f0;

/** Biplan de toile, nez vers +z local ; `prop` : l'hélice qui tourne (sinon figée) */
function biplane(f: Fr, K: ModelKit | null, x: number, z: number, ry: number, body: number, trim: number) {
  const g = f.sub(x, z, ry);
  g.box(0.07, 0.07, 0.42, 0, 0.09, 0, body); g.box(0.05, 0.035, 0.09, 0, 0.16, -0.01, 0x5a4a3a);
  g.box(0.075, 0.075, 0.05, 0, 0.088, 0.19, dk(body, 0.85));
  for (const y of [0.09, 0.24]) { g.box(0.66, 0.012, 0.11, 0, y, 0.07, CANVAS2); g.box(0.67, 0.006, 0.02, 0, y + 0.004, 0.02, trim); }
  for (const s of [-1, 1]) for (const dz of [0.03, 0.11]) g.box(0.008, 0.14, 0.008, s * 0.26, 0.1, dz, 0x5a4a3a);
  for (const s of [-1, 1]) g.box(0.008, 0.08, 0.008, s * 0.05, 0.16, 0.08, 0x5a4a3a);
  g.box(0.22, 0.01, 0.07, 0, 0.11, -0.2, CANVAS2); g.box(0.01, 0.09, 0.08, 0, 0.11, -0.2, trim);
  for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 10).rotateZ(PI / 2), s * 0.06, 0.032, 0.12, 0x2a2a2e); g.tube([s * 0.06, 0.032, 0.12], [s * 0.02, 0.09, 0.1], 0.004, 0x5a4a3a); }
  g.box(0.012, 0.012, 0.04, 0, 0.03, -0.2, 0x5a4a3a);
  const pv = g.w(0, 0.09, 0.225);
  const draw = (q: Parts, rel: boolean) => { const h = rel ? new Fr(q, 0, 0, g.ry, 1, 0) : g; h.box(0.22, 0.022, 0.008, 0, rel ? -0.011 : 0.079, rel ? 0 : 0.225, 0x6a4a34); h.ball(0.016, 0, rel ? 0 : 0.09, rel ? 0.004 : 0.229, 0x9aa3ad); };
  if (K) draw(K.turn(pv, [Math.sin(g.ry), 0, Math.cos(g.ry)], 3), true); else draw(f.p, false);
}

/** Avion de tourisme à aile haute, nez vers +z local */
function cessna(f: Fr, K: ModelKit | null, x: number, z: number, ry: number, trim: number) {
  const g = f.sub(x, z, ry);
  g.box(0.08, 0.08, 0.36, 0, 0.07, 0, WHITE); g.box(0.07, 0.06, 0.08, 0, 0.07, 0.19, WHITE);
  g.box(0.072, 0.05, 0.12, 0, 0.14, 0.05, 0x7ab0c8);
  g.box(0.7, 0.014, 0.11, 0, 0.19, 0.05, WHITE); for (const s of [-1, 1]) g.box(0.06, 0.016, 0.112, s * 0.33, 0.19, 0.05, trim);
  for (const s of [-1, 1]) g.tube([s * 0.04, 0.09, 0.06], [s * 0.2, 0.19, 0.05], 0.005, 0xc4cad2);
  g.box(0.082, 0.014, 0.37, 0, 0.09, 0, trim);
  g.box(0.22, 0.01, 0.07, 0, 0.1, -0.2, WHITE); g.add(new THREE.BoxGeometry(0.01, 0.1, 0.08), 0, 0.12, -0.19, trim, false, 0, -0.3);
  for (const [u, w] of [[-0.07, 0.04], [0.07, 0.04], [0, 0.19]]) { g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 10).rotateZ(PI / 2), u, 0.022, w, 0x2a2a2e); g.box(0.008, 0.04, 0.008, u * 0.7, 0.03, w, 0xc4cad2); }
  const pv = g.w(0, 0.07, 0.235);
  const draw = (q: Parts, rel: boolean) => { const h = rel ? new Fr(q, 0, 0, g.ry, 1, 0) : g; h.box(0.18, 0.016, 0.006, 0, rel ? -0.008 : 0.062, rel ? 0 : 0.235, 0x2a2a2e); h.ball(0.016, 0, rel ? 0 : 0.07, rel ? 0.006 : 0.24, 0xd8d8d8); };
  if (K) draw(K.turn(pv, [Math.sin(g.ry), 0, Math.cos(g.ry)], 3), true); else draw(f.p, false);
}

/** Manche à air sur son mât, qui se balance */
function windsock(K: ModelKit, f: Fr, x: number, z: number, h: number) {
  f.cyl(0.006, 0.008, h, 5, x, 0, z, 0x9aa3ad);
  const s = K.sway(f.w(x, h - 0.01, z), [0, 1, 0], 0.5, 0.6);
  for (let k = 0; k < 4; k++) s.add(new THREE.CylinderGeometry(0.026 - k * 0.004, 0.03 - k * 0.004, 0.045, 8, 1, true).rotateZ(PI / 2), 0.025 + k * 0.045, 0, 0, k % 2 ? WHITE : 0xf28a3c);
}

/** Petit arbre feuillu */
function tree(f: Fr, x: number, z: number, s: number, seed: number) {
  f.add(new THREE.CylinderGeometry(0.02 * s, 0.032 * s, 0.2 * s, 6).translate(0, 0.1 * s, 0), x, 0, z, 0x6a4a30);
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + seed; f.add(new THREE.DodecahedronGeometry((0.09 + H(i, seed) * 0.03) * s, 0), x + Math.cos(a) * (i ? 0.06 * s : 0), (0.25 + H(i, seed + 1) * 0.07) * s, z + Math.sin(a) * (i ? 0.06 * s : 0), dk(LEAF, 0.85 + H(i, seed + 2) * 0.2)); }
}

/** Le mât d'amarrage du dirigeable : quatre montants en treillis, plate-forme, cône, échelle ; le treuil au pied */
function mast(f: Fr, modern: boolean) {
  const col = modern ? 0xd8dde2 : 0x5a5a62, top = 1.0;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.tube([MX + dx * 0.09, 0, MZ + dz * 0.09], [MX + dx * 0.04, top, MZ + dz * 0.04], 0.007, col, false, 4);
  for (let k = 1; k < 6; k++) { const t = k / 6, r = 0.09 - t * 0.05; for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as number[][][]) f.tube([MX + a[0] * r, t * top, MZ + a[1] * r], [MX + b[0] * r, t * top, MZ + b[1] * r], 0.004, col, false, 3); }
  for (let k = 0; k < 5; k++) { const y0 = (k / 6) * top, y1 = ((k + 1) / 6) * top, r0 = 0.09 - (k / 6) * 0.05, r1 = 0.09 - ((k + 1) / 6) * 0.05; f.tube([MX - r0, y0, MZ + r0], [MX + r1, y1, MZ + r1], 0.003, col, false, 3); }
  f.box(0.16, 0.016, 0.16, MX, top, MZ, col);
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) f.box(dz ? 0.16 : 0.006, 0.05, dx ? 0.16 : 0.006, MX + dx * 0.08, top + 0.016, MZ + dz * 0.08, col);
  f.cone(0.03, 0.06, 6, MX, top + 0.016, MZ, modern ? DOPE : C.gold);
  f.box(0.016, 0.016, 0.016, MX, top + 0.08, MZ, 0xff3a3a, true);
  for (let k = 0; k < 14; k++) f.box(0.05, 0.004, 0.004, MX, 0.06 + k * 0.068, MZ + 0.075 - (k * 0.068 / top) * 0.04, col);
  // le treuil et sa cabane au pied du mât, les cordes d'amarrage lovées
  f.box(0.16, 0.12, 0.12, MX - 0.26, 0, MZ + 0.06, modern ? 0xe8eaee : 0x8a6a48);
  if (modern) f.box(0.17, 0.014, 0.13, MX - 0.26, 0.12, MZ + 0.06, 0x5a5d62); else tiledRoof(f.p, MX - 0.26, f.base + 0.12, MZ + 0.06, 0.16, 0.12, 0.06, 0x8a5a44, 0x8a6a48, 0, 2, 0.02);
  f.box(0.04, 0.08, 0.006, MX - 0.26, 0, MZ + 0.122, 0x4a3a30); f.box(0.03, 0.03, 0.006, MX - 0.21, 0.07, MZ + 0.122, C.win, true);
  f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8).rotateZ(PI / 2), MX - 0.1, 0.05, MZ + 0.16, IRON);
  for (const [x, z] of [[MX + 0.2, MZ + 0.18], [MX - 0.06, MZ + 0.28]]) f.add(new THREE.TorusGeometry(0.035, 0.01, 4, 10).rotateX(PI / 2), x, 0.01, z, 0xcdb98a);
}

/** L'aire des montgolfières : le rond de terre battue (les ballons sont posés par airships.ts), les sacs de lest */
function balloonField(f: Fr, modern: boolean) {
  f.cyl(0.4, 0.4, 0.006, 20, PX, -0.002, PZ, modern ? 0xb8c4a8 : 0xcdb890);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2; f.box(0.03, 0.02, 0.03, PX + Math.cos(a) * 0.4, 0, PZ + Math.sin(a) * 0.4, k % 2 ? WHITE : (modern ? 0xf28a3c : DOPE)); }
  for (const [x, z] of [[PX - 0.3, PZ - 0.2], [PX + 0.32, PZ + 0.22], [PX - 0.06, PZ + 0.34]]) for (let k = 0; k < 3; k++) f.ball(0.018, x + (k % 2) * 0.03, 0.012 + Math.floor(k / 2) * 0.02, z, 0xc8b080, false, 1.3, 0.8, 1);
}

/** Âge industriel (voir l'en-tête) */
function golden(K: ModelKit, f: Fr, v: number) {
  // la piste d'herbe tondue en bandes, ses bornes blanches, le seuil peint
  f.box(2.94, 0.004, RW1 - RW0, 0, -0.001, (RW0 + RW1) / 2, 0x86c272);
  for (let k = 0; k < 10; k++) f.box(0.294, 0.005, RW1 - RW0, -1.32 + k * 0.294, -0.001, (RW0 + RW1) / 2, k % 2 ? 0x82be6e : 0x76b262);
  for (let k = 0; k <= 10; k++) for (const z of [RW0 - 0.02, RW1 + 0.02]) f.box(0.05, 0.03, 0.03, -1.4 + k * 0.28, 0, z, WHITE);
  for (let k = 0; k < 5; k++) f.box(0.03, 0.005, 0.07, 1.3, 0.001, RW0 + 0.07 + k * 0.09, WHITE);
  // le biplan qui roule sur la piste, son pilote ; le mécanicien qui donne le départ au drapeau
  biplane(f, K, -0.2, 0.75, PI / 2, [CANVAS, 0xe8e0c8, 0xd8c8a0][v], [DOPE, 0x3a6ab8, 0x3a8a4a][v]);
  person(f, -0.21, 0.75, PI / 2, 0x6a4a34, { y: 0.07, arms: 'down', hat: 'cap', hatColor: 0x5a3a2a });
  person(f, 0.24, 0.58, -PI / 2, 0x3a4a6a, { arms: 'up', hat: 'cap', hatColor: 0x2a2a30 });
  f.box(0.004, 0.04, 0.03, 0.276, 0.22, 0.58, DOPE);
  // le hangar de bois à voûte, ses arcs, son pignon de planches, l'enseigne ; le second biplan qu'on répare devant
  const hw = 0.9, hr = 0.42;
  f.add(new THREE.CylinderGeometry(hr, hr, hw, 14, 1, true, -PI / 2, PI).rotateZ(PI / 2).rotateY(PI / 2), GX, 0, GZ, 0x8a6448);
  for (let k = 0; k <= 4; k++) f.add(new THREE.TorusGeometry(hr + 0.006, 0.012, 3, 14, PI), GX, 0, GZ - hw / 2 + k * (hw / 4), 0x5a4232);
  f.add(new THREE.CircleGeometry(hr - 0.01, 14, 0, PI), GX, 0, GZ - hw / 2 + 0.002, 0x6a4c36);
  f.add(new THREE.CircleGeometry(hr - 0.04, 14, 0, PI), GX, 0, GZ + hw / 2 - 0.004, 0x2a2622);
  for (const s of [-1, 1]) f.box(0.08, 0.36, 0.02, GX + s * 0.38, 0, GZ + hw / 2 + 0.04, 0x8a6448, false, 0, s * 0.6);
  f.box(0.34, 0.06, 0.012, GX, 0.44, GZ + hw / 2 + 0.002, 0x2c3e4a); for (let k = 0; k < 4; k++) f.box(0.03, 0.03, 0.004, GX - 0.09 + k * 0.06, 0.455, GZ + hw / 2 + 0.008, C.gold);
  biplane(f, null, GX + 0.02, GZ + 0.66, PI, 0xd8c8a0, DOPE);
  person(f, GX + 0.2, GZ + 0.78, -PI * 0.6, 0x5a6a7a, { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  person(f, GX - 0.16, GZ + 0.86, PI * 0.8, 0x5a6a7a, { arms: 'up', hat: 'none' });
  f.tube([GX - 0.14, 0, GZ + 0.78], [GX - 0.1, 0.2, GZ + 0.72], 0.004, C.wood); f.tube([GX - 0.08, 0, GZ + 0.8], [GX - 0.05, 0.2, GZ + 0.73], 0.004, C.wood);
  f.box(0.16, 0.012, 0.07, GX + 0.32, 0.07, GZ + 0.56, C.wood); for (const d of [-0.07, 0.07]) f.box(0.012, 0.07, 0.06, GX + 0.32 + d, 0, GZ + 0.56, C.darkwood);
  for (let k = 0; k < 3; k++) f.box(0.03, 0.02, 0.02, GX + 0.27 + k * 0.05, 0.082, GZ + 0.56, [IRON, DOPE, 0x8a6a48][k]);
  for (const [x, z] of [[GX + 0.42, GZ + 0.36], [GX + 0.47, GZ + 0.33], [GX + 0.44, GZ + 0.42]]) { f.cyl(0.026, 0.026, 0.07, 8, x, 0, z, 0xb83a32); f.cyl(0.027, 0.027, 0.006, 8, x, 0.05, z, 0x3c3c40); }
  // le club-house à colombages, sa terrasse, ses tables sous les parasols, son drapeau, ses lanternes
  const cx = -0.06, cz = -1.12, CW = 0.6, CD = 0.32, CH = 0.26;
  f.box(CW, 0.08, CD, cx, 0, cz, C.darkstone); f.box(CW - 0.01, CH - 0.08, CD - 0.01, cx, 0.08, cz, C.cream);
  for (let i = 0; i <= 5; i++) f.box(0.018, CH - 0.08, 0.012, cx - CW / 2 + 0.01 + i * ((CW - 0.02) / 5), 0.08, cz + CD / 2 + 0.002, C.darkwood);
  f.box(CW, 0.016, 0.014, cx, CH - 0.016, cz + CD / 2 + 0.003, C.darkwood);
  for (const x of [-0.18, 0.06, 0.18]) { f.box(0.07, 0.08, 0.012, cx + x, 0.12, cz + CD / 2 + 0.006, C.win, true); }
  f.box(0.08, 0.16, 0.014, cx - 0.06, 0.0, cz + CD / 2 + 0.006, C.door);
  tiledRoof(f.p, cx, f.base + CH, cz, CW, CD, 0.15, [0xb8644a, 0x9a6a5a, 0x8e9bb4][v], C.cream, 0, 4, 0.035);
  f.box(0.06, 0.16, 0.06, cx + 0.2, CH, cz - 0.04, C.darkstone);
  f.box(CW + 0.1, 0.02, 0.24, cx, 0, cz + CD / 2 + 0.12, C.wood);
  for (let k = 0; k < 8; k++) f.box(0.006, 0.05, 0.006, cx - CW / 2 - 0.04 + k * ((CW + 0.08) / 7), 0.02, cz + CD / 2 + 0.24, C.white);
  f.box(CW + 0.1, 0.006, 0.006, cx, 0.07, cz + CD / 2 + 0.24, C.white);
  for (const [x, c] of [[-0.2, DOPE], [0.12, 0xf2c23a]] as number[][]) {
    f.cyl(0.04, 0.04, 0.006, 8, cx + x, 0.08, cz + CD / 2 + 0.12, C.white); f.cyl(0.005, 0.005, 0.06, 4, cx + x, 0.02, cz + CD / 2 + 0.12, 0x3c3c40);
    f.cyl(0.003, 0.003, 0.18, 3, cx + x, 0.08, cz + CD / 2 + 0.12, 0x3c3c40); f.cone(0.08, 0.04, 8, cx + x, 0.25, cz + CD / 2 + 0.12, c);
    person(f, cx + x - 0.06, cz + CD / 2 + 0.12, PI / 2, [0x8a4a6a, 0x3a6ab8][x < 0 ? 0 : 1], { y: -0.03, arms: 'front', hat: x < 0 ? 'brim' : 'top', hatColor: x < 0 ? 0xe8dcc0 : 0x2a2a30 });
  }
  for (const x of [-0.24, 0.24]) lantern(f.p, cx + x, f.base + 0.22, cz + CD / 2 + 0.03);
  f.cyl(0.004, 0.005, 0.56, 4, cx + 0.38, 0, cz, C.metal);
  K.sway(f.w(cx + 0.38, 0.54, cz), [0, 1, 0], 0.4, 1.1).box(0.12, 0.07, 0.004, 0.06, -0.03, 0, TEAM_FLAG);
  // la petite tribune pavoisée au bord de la piste : gradins de bois, auvent rayé, spectateurs
  const tx = 0.02, tz = 0.3;
  for (let k = 0; k < 3; k++) f.box(0.5, 0.03 + k * 0.04, 0.07, tx, 0, tz - k * 0.07, C.wood);
  for (const s of [-1, 1]) for (const z of [tz + 0.03, tz - 0.17]) f.box(0.012, 0.26, 0.012, tx + s * 0.24, 0, z, C.darkwood);
  for (let k = 0; k < 6; k++) f.add(new THREE.BoxGeometry(0.084, 0.008, 0.24), tx - 0.21 + k * 0.084, 0.27, tz - 0.07, k % 2 ? WHITE : DOPE, false, 0, 0.2);
  for (let k = 0; k < 9; k++) f.box(0.02, 0.025, 0.004, tx - 0.24 + k * 0.06, 0.24, tz + 0.04, [DOPE, WHITE, 0x3a6ab8][k % 3]);
  for (const [dx, row, c] of [[-0.16, 0, 0x8a4a6a], [-0.02, 0, 0x3a6ab8], [0.12, 0, 0xf2c23a], [-0.1, 1, 0x4a6a3a], [0.06, 1, 0x6a4a8a], [0.18, 2, 0xd84a3e]] as number[][])
    person(f, tx + dx, tz - row * 0.07, 0, c, { y: 0.03 + row * 0.04 - 0.04, arms: row ? 'down' : 'up', hat: row % 2 ? 'top' : 'brim', hatColor: row % 2 ? 0x2a2a30 : 0xe8dcc0 });
  // la charrette à gaz des ballons, près de l'aire : cuve, tuyau, cheval ; les aéronautes
  { const c = f.sub(PX - 0.5, PZ - 0.3, PI * 0.2);
    c.box(0.18, 0.02, 0.12, 0, 0.06, 0, C.wood); c.add(new THREE.CapsuleGeometry(0.045, 0.1, 3, 8).rotateZ(PI / 2), 0, 0.12, 0, 0x8a96a2);
    for (const s of [-1, 1]) c.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10).rotateX(PI / 2), -0.02, 0.045, s * 0.068, C.darkwood);
    c.tube([0.08, 0.12, 0], [0.3, 0.01, 0.12], 0.007, 0x5a3a2a); }
  person(f, PX - 0.2, PZ - 0.36, 0.4, 0x6a4a34, { arms: 'front', hat: 'cap', hatColor: 0x5a3a2a });
  person(f, PX + 0.1, PZ + 0.44, PI, 0x3a4a6a, { arms: 'one', hat: 'top', hatColor: 0x2a2a30 });
  // le chemin de gravier du club-house à la piste, ses deux réverbères à gaz
  f.box(0.12, 0.004, 0.6, -0.36, 0.001, -0.42, 0xd8c8a4, false, 0, 0.35);
  for (const [x, z] of [[-0.48, -0.3], [-0.26, -0.62]]) { f.cyl(0.006, 0.009, 0.3, 5, x, 0, z, 0x2a2a30); f.box(0.03, 0.04, 0.03, x, 0.3, z, 0xffd98a, true); f.cone(0.024, 0.02, 4, x, 0.34, z, 0x2a2a30); }
  mast(f, false); balloonField(f, false);
  person(f, MX - 0.12, MZ + 0.32, PI * 0.8, 0x3a4a6a, { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  windsock(K, f, 1.32, 0.3, 0.44);
  // la barrière blanche, les curieux, l'automobile et la bicyclette, les arbres
  for (let k = 0; k <= 12; k++) f.box(0.012, 0.07, 0.012, -1.44 + k * 0.24, 0, 1.3, WHITE);
  for (const y of [0.03, 0.06]) f.box(2.9, 0.01, 0.01, 0, y, 1.3, WHITE);
  for (const [x, c, hat] of [[-0.9, 0x8a4a6a, 'brim'], [-0.74, 0x3a6ab8, 'top'], [-0.1, 0xf2c23a, 'brim'], [0.06, 0x6a4a8a, 'cap'], [0.66, 0x4a6a3a, 'top']] as [number, number, 'brim' | 'top' | 'cap'][])
    person(f, x, 1.38, PI, c, { arms: x > 0.5 ? 'up' : 'down', hat, hatColor: hat === 'top' ? 0x2a2a30 : 0xe8dcc0 });
  { const a = f.sub(1.0, 1.4, PI / 2); a.box(0.12, 0.05, 0.22, 0, 0.03, 0, 0x2a4a3a); a.box(0.11, 0.06, 0.1, 0, 0.08, -0.03, 0x2a4a3a); a.box(0.12, 0.01, 0.12, 0, 0.14, -0.03, 0x2a2a2e);
    for (const z of [-0.07, 0.08]) for (const s of [-1, 1]) a.add(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 10).rotateZ(PI / 2), s * 0.065, 0.03, z, 0x2a2a2e);
    for (const s of [-1, 1]) a.box(0.02, 0.02, 0.006, s * 0.04, 0.05, 0.113, 0xfff1c9, true); }
  for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.025, 0.004, 3, 8).rotateY(PI / 2), 0.36, 0.028, 1.4 + s * 0.035, 0x3c3c40);
  tree(f, -1.36, -1.36, 1.2, 1); tree(f, 1.36, 1.38, 1, 3); tree(f, -1.36, -0.2, 1.1, 5);
  tufts(f, 0x9fd88a);
}

/** Touffes et fleurs hors piste, hors des bâtiments */
function tufts(f: Fr, flower: number) {
  for (let i = 0; i < 40; i++) {
    const x = -1.45 + H(i, 50) * 2.9, z = -1.45 + H(i, 51) * 1.9;
    if ((x < -0.35 && z < -0.35) || (Math.abs(x - PX) < 0.5 && Math.abs(z - PZ) < 0.5) || (x > 0.6 && z < -0.6) || (Math.abs(x + 0.06) < 0.45 && z < -0.75) || (Math.abs(x + 0.62) < 0.3 && z > -0.05)) continue;
    if (i % 3) f.cone(0.012, 0.04, 4, x, 0, z, dk(GRASSD, 0.9 + H(i, 52) * 0.2)); else f.ball(0.02, x, 0.006, z, GRASS, false, 1, 0.6, 1);
    if (i % 5 === 0) f.box(0.012, 0.012, 0.012, x, 0.04, z, i % 2 ? 0xd8382e : flower);
  }
}

/** Âge moderne (voir l'en-tête) */
function club(K: ModelKit, f: Fr, v: number) {
  // la piste goudronnée, ses marques, ses balises lumineuses ; l'herbe tondue des bas-côtés
  f.box(2.94, 0.004, RW1 - RW0, 0, -0.001, (RW0 + RW1) / 2, 0x8ec47e);
  f.box(2.8, 0.006, 0.3, 0, 0, (RW0 + RW1) / 2, ASPH);
  for (let k = 0; k < 11; k++) f.box(0.12, 0.004, 0.016, -1.25 + k * 0.25, 0.005, (RW0 + RW1) / 2, WHITE);
  for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) f.box(0.07, 0.004, 0.025, sx * 1.3, 0.005, RW0 + 0.15 + k * 0.05, WHITE);
  for (let k = 0; k <= 10; k++) for (const z of [RW0 + 0.08, RW1 - 0.08]) { f.cyl(0.008, 0.01, 0.025, 6, -1.4 + k * 0.28, 0, z, 0x6a6a70); f.box(0.014, 0.012, 0.014, -1.4 + k * 0.28, 0.024, z, k % 5 ? 0xfff1c9 : 0x7aff8a, true); }
  // le taxiway jusqu'au hangar
  f.box(0.22, 0.006, 0.9, -0.6, 0, 0.02, ASPH, false, 0, 0.5);
  // l'avion de tourisme qui roule, son pilote ; l'agent de piste et ses palettes
  cessna(f, K, -0.1, 0.75, PI / 2, [0xd84a3e, 0x3a6ab8, 0x2a8a6a][v]);
  person(f, -0.06, 0.75, PI / 2, 0x3a4a6a, { y: 0.08, arms: 'down', hat: 'none' });
  person(f, 0.3, 0.56, -PI / 2, 0xf28a3c, { arms: 'out', hat: 'cap', hatColor: 0xf2c84b });
  // le hangar de tôle ondulée, ses portes ouvertes, l'avion rentré, l'établi, les fûts
  const hw = 0.9, hr = 0.42;
  f.add(new THREE.CylinderGeometry(hr, hr, hw, 14, 1, true, -PI / 2, PI).rotateZ(PI / 2).rotateY(PI / 2), GX, 0, GZ, 0xb8c2cc);
  for (let k = 0; k <= 8; k++) f.add(new THREE.TorusGeometry(hr + 0.004, 0.006, 3, 14, PI), GX, 0, GZ - hw / 2 + k * (hw / 8), 0x9aa6b2);
  f.add(new THREE.CircleGeometry(hr - 0.01, 14, 0, PI), GX, 0, GZ - hw / 2 + 0.002, 0x9aa6b2);
  f.add(new THREE.CircleGeometry(hr - 0.04, 14, 0, PI), GX, 0, GZ + hw / 2 - 0.004, 0x3a3e44);
  f.box(0.12, 0.3, 0.02, GX + 0.38, 0, GZ + hw / 2 + 0.02, 0xa8b2bc); f.box(0.12, 0.3, 0.02, GX - 0.38, 0, GZ + hw / 2 + 0.02, 0xa8b2bc);
  f.box(0.36, 0.06, 0.012, GX, 0.44, GZ + hw / 2 + 0.002, 0x2a5a8a); for (let k = 0; k < 6; k++) f.box(0.03, 0.03, 0.004, GX - 0.13 + k * 0.052, 0.455, GZ + hw / 2 + 0.008, WHITE);
  for (const s of [-1, 1]) f.box(0.04, 0.02, 0.03, GX + s * 0.2, 0.42, GZ + hw / 2 + 0.02, 0xfff1c9, true);
  cessna(f, null, GX, GZ + 0.2, PI, 0xf2c23a);
  person(f, GX + 0.22, GZ + 0.7, -PI * 0.6, 0x3a5a8a, { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  f.box(0.16, 0.012, 0.07, GX + 0.32, 0.07, GZ + 0.56, 0x8a8f96); for (const d of [-0.07, 0.07]) f.box(0.012, 0.07, 0.06, GX + 0.32 + d, 0, GZ + 0.56, 0x5a5d62);
  f.box(0.06, 0.1, 0.05, GX + 0.44, 0, GZ + 0.56, DOPE);
  // la petite tour de contrôle : fût de béton, cabine vitrée allumée, balcon, antenne, gyrophare
  const ox = 0.5, oz = -1.2;
  f.box(0.16, 0.5, 0.16, ox, 0, oz, 0xe8eaee); for (let k = 0; k < 3; k++) f.box(0.04, 0.06, 0.006, ox, 0.12 + k * 0.13, oz + 0.082, C.win, true);
  f.box(0.24, 0.014, 0.24, ox, 0.5, oz, 0x5a5d62);
  f.box(0.22, 0.12, 0.22, ox, 0.514, oz, 0x7ab8d8, true);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.012, 0.12, 0.012, ox + dx * 0.105, 0.514, oz + dz * 0.105, 0x3a3e44);
  f.box(0.26, 0.02, 0.26, ox, 0.634, oz, 0x3a3e44);
  f.cyl(0.003, 0.003, 0.16, 3, ox + 0.08, 0.654, oz - 0.08, 0x9aa3ad); f.box(0.02, 0.02, 0.02, ox - 0.06, 0.654, oz + 0.06, 0xff9a2a, true);
  person(f, ox, oz + 0.02, PI, 0x3a4a6a, { y: 0.514, arms: 'front', hat: 'none' });
  // le club-house à toit plat, sa grande baie, sa terrasse de bois et ses parasols
  const cx = -0.04, cz = -1.14, CW = 0.62, CD = 0.32, CH = 0.22;
  f.box(CW, CH, CD, cx, 0, cz, [0xf0f0ec, 0xe8e2d4, 0xdfe6ea][v]);
  f.box(CW + 0.04, 0.03, CD + 0.04, cx, CH, cz, 0x5a5d62);
  f.box(CW - 0.12, 0.14, 0.012, cx + 0.04, 0.04, cz + CD / 2 + 0.002, 0x9fc4dc, true);
  for (let k = 0; k <= 5; k++) f.box(0.008, 0.14, 0.016, cx - 0.21 + k * 0.1, 0.04, cz + CD / 2 + 0.004, 0x3a3e44);
  f.box(0.3, 0.04, 0.012, cx - 0.1, CH - 0.05, cz + CD / 2 + 0.006, 0x2a5a8a);
  f.box(CW + 0.1, 0.016, 0.22, cx, 0, cz + CD / 2 + 0.11, 0xb08968);
  for (const [x, c] of [[-0.2, 0xf2c23a], [0.14, 0x3a8ad8]] as number[][]) {
    f.cyl(0.035, 0.035, 0.006, 8, cx + x, 0.07, cz + CD / 2 + 0.12, WHITE); f.cyl(0.004, 0.004, 0.06, 4, cx + x, 0.016, cz + CD / 2 + 0.12, 0x3c3c40);
    f.cyl(0.003, 0.003, 0.18, 3, cx + x, 0.07, cz + CD / 2 + 0.12, 0x3c3c40); f.cone(0.08, 0.035, 8, cx + x, 0.24, cz + CD / 2 + 0.12, c);
    person(f, cx + x - 0.06, cz + CD / 2 + 0.12, PI / 2, x < 0 ? 0xd84a3e : 0x2a8a8a, { y: -0.03, arms: 'front', hat: 'none' });
  }
  f.cyl(0.004, 0.005, 0.56, 4, cx + 0.38, 0, cz, C.metal);
  K.sway(f.w(cx + 0.38, 0.54, cz), [0, 1, 0], 0.4, 1.1).box(0.12, 0.07, 0.004, 0.06, -0.03, 0, TEAM_FLAG);
  for (const x of [-0.3, 0.3]) { f.cyl(0.005, 0.007, 0.26, 5, cx + x, 0, cz + CD / 2 + 0.26, 0x3a3e44); f.box(0.03, 0.02, 0.03, cx + x, 0.26, cz + CD / 2 + 0.26, 0xfff1c9, true); }
  // la pompe à essence et le camion-citerne, le planeur sur sa remorque, le parking
  f.box(0.06, 0.12, 0.04, -0.62, 0, 0.2, DOPE); f.box(0.05, 0.03, 0.006, -0.62, 0.08, 0.222, 0xe8f2f6, true); f.box(0.1, 0.01, 0.08, -0.62, 0.13, 0.2, 0xe8eaee);
  { const t = f.sub(-0.36, 0.22, PI / 2); t.box(0.1, 0.1, 0.1, 0, 0.03, 0.13, 0xf2f2f0); t.box(0.09, 0.04, 0.004, 0, 0.09, 0.181, 0x2a3a4a);
    t.add(new THREE.CapsuleGeometry(0.05, 0.16, 3, 8).rotateX(PI / 2), 0, 0.085, -0.04, 0xe8eaee); t.box(0.1, 0.016, 0.24, 0, 0.03, -0.04, 0x5a5d62); t.box(0.102, 0.016, 0.24, 0, 0.09, -0.04, 0xd84a3e);
    for (const z of [-0.12, 0.0, 0.13]) for (const s of [-1, 1]) t.add(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 10).rotateZ(PI / 2), s * 0.056, 0.026, z, 0x1e1e22); }
  { const g = f.sub(-1.1, 0.12, 0); g.box(0.05, 0.012, 0.36, 0, 0.04, 0, 0x8a8f96); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 8).rotateZ(PI / 2), s * 0.05, 0.024, 0, 0x1e1e22);
    g.box(0.05, 0.05, 0.32, 0, 0.06, 0, WHITE); g.box(0.9, 0.008, 0.06, 0, 0.1, 0.02, WHITE); g.box(0.01, 0.07, 0.05, 0, 0.1, -0.15, WHITE); g.box(0.012, 0.03, 0.052, 0, 0.14, -0.15, DOPE); }
  for (let k = 0; k < 4; k++) f.box(0.006, 0.004, 0.16, 0.3 + k * 0.14, 0.003, -0.5, WHITE);
  for (const [x, c] of [[0.37, 0x3a6ab8], [0.65, 0xd8d8d8]] as number[][]) { const a = f.sub(x, -0.5, 0); a.box(0.1, 0.05, 0.2, 0, 0.022, 0, c); a.box(0.088, 0.04, 0.11, 0, 0.07, -0.01, 0x9fc4dc); for (const z of [-0.07, 0.07]) for (const s of [-1, 1]) a.add(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 8).rotateZ(PI / 2), s * 0.05, 0.022, z, 0x1e1e22); }
  // l'allée du club-house à la piste, ses bornes lumineuses
  f.box(0.1, 0.005, 0.5, -0.32, 0.001, -0.5, 0xc8c4bc, false, 0, 0.3);
  for (const [x, z] of [[-0.42, -0.36], [-0.24, -0.66], [-0.22, -0.36]]) { f.cyl(0.01, 0.01, 0.05, 6, x, 0, z, 0x3a3e44); f.box(0.016, 0.01, 0.016, x, 0.05, z, 0xfff1c9, true); }
  mast(f, true); balloonField(f, true);
  person(f, MX - 0.12, MZ + 0.32, PI * 0.8, 0xf28a3c, { arms: 'front', hat: 'helmet', hatColor: WHITE });
  windsock(K, f, 1.32, 0.3, 0.44);
  // la clôture grillagée, les curieux et leurs vélos, les arbres
  for (let k = 0; k <= 12; k++) f.box(0.008, 0.1, 0.008, -1.44 + k * 0.24, 0, 1.3, 0x8a8f96);
  f.box(2.9, 0.08, 0.003, 0, 0.015, 1.3, 0xb8c0c8);
  for (const [x, c] of [[-0.9, 0xd84a3e], [-0.76, 0x3a6ab8], [0.1, 0xf2c23a], [0.66, 0x6a4a8a]] as number[][]) person(f, x, 1.38, PI, c, { arms: x > 0.5 ? 'up' : 'down', hat: x < -0.8 ? 'cap' : 'none', hatColor: 0x2a2a30 });
  for (const x of [0.3, 0.38]) for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.025, 0.004, 3, 8).rotateY(PI / 2), x, 0.028, 1.4 + s * 0.035, 0x3c3c40);
  tree(f, -1.36, -1.36, 1.2, 1); tree(f, 1.36, 1.38, 1, 3); tree(f, -1.36, -0.2, 1.1, 5);
  tufts(f, 0xf2e27a);
}

/** Version de loin : piste, hangar, mât, club-house, tribune ou tour, aire des ballons */
function far(q: Parts, modern: boolean) {
  const f = new Fr(q);
  f.box(2.94, 0.004, RW1 - RW0, 0, -0.001, (RW0 + RW1) / 2, modern ? ASPH : 0x80bc6c);
  f.box(0.84, 0.36, 0.9, GX, 0, GZ, modern ? 0xb8c2cc : 0x8a6448);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.tube([MX + dx * 0.09, 0, MZ + dz * 0.09], [MX + dx * 0.04, 1.0, MZ + dz * 0.04], 0.01, modern ? 0xd8dde2 : 0x5a5a62, false, 3);
  f.box(0.16, 0.03, 0.16, MX, 1.0, MZ, modern ? 0xd8dde2 : 0x5a5a62);
  f.box(0.6, 0.26, 0.32, -0.05, 0, -1.13, modern ? 0xf0f0ec : C.cream);
  if (modern) { f.box(0.16, 0.5, 0.16, 0.5, 0, -1.2, 0xe8eaee); f.box(0.24, 0.14, 0.24, 0.5, 0.5, -1.2, 0x7ab8d8); }
  else { f.gable(0.6, 0.15, 0.32, -0.05, 0.26, -1.13, 0xb8644a); f.box(0.5, 0.2, 0.2, -0.62, 0, 0.1, C.wood); }
  f.cyl(0.4, 0.4, 0.006, 8, PX, -0.002, PZ, modern ? 0xb8c4a8 : 0xcdb890);
  f.box(0.7, 0.1, 0.4, modern ? -0.1 : -0.2, 0, 0.75, WHITE);
  f.box(2.9, 0.07, 0.02, 0, 0, 1.3, WHITE);
}

export function aeroModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3, f = new Fr(p), modern = age >= 4;
  if (modern) club(K, f, vv); else golden(K, f, vv);
  if (K.far) far(K.far(), modern);
}
