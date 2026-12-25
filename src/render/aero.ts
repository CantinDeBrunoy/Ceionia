import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, type V3, PI, quad } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, tiledRoof, lantern, Lean, parasol } from './maquette';
import { folk, type FolkO } from './barber';
import { helm } from './fire';
import { still, tuft } from './health';
import { cat } from './lighthouse';
import { at } from './temple';
import { disc } from './well';
import { TEAM_FLAG } from './teamPaint';

/**
 * L'aérodrome (kind `aerodrome`, 3 × 3) façon maquette (chantier des bâtiments détaillés, déc. 2026), âges 3 et 4 (au futur, les tapis : `carpets`), dessiné à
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

// ---------- Âge futuriste : les tapis ----------

/** Couleurs d'un tapis : la bordure, le champ, les losanges, le filet, le liseré de lumière */
type Wool = [number, number, number, number, number];
const GOLD5 = 0xf2c23a, WOOLS: Wool[] = [[0x23325e, 0xc62f3c, 0xf4e6c8, GOLD5, 0xffc44a], [0x7a2440, 0x1f8f96, 0xf4e6c8, GOLD5, 0x6af0e0], [0xd8642a, 0x5a3a94, 0xf6dcb0, GOLD5, 0xff8ad8]];
/** Un point d'un tapis : `t` de 0 (la queue) à 1 (le nez), `w` en travers */
type Rug = (t: number, w: number) => V3;
const RUN: Wool = [0x2c3450, 0x3d4768, 0xf4f0e4, GOLD5, 0x4fe0ff];
/** Bande tissée entre les bords `a` et `b`, qui suit les plis du tapis */
function weft(g: Lean, P: Rug, t0: number, t1: number, n: number, a: (t: number) => number, b: (t: number) => number, lift: number, c: number, glow: boolean | 'neon' = false, both = false) {
  for (let i = 0; i < n; i++) { const u = t0 + ((t1 - t0) * i) / n, q = t0 + ((t1 - t0) * (i + 1)) / n, k = (t: number, w: number): V3 => { const r = P(t, w); return g.w(r[0], r[1] + lift, r[2]); }; quad(g.p, k(u, a(u)), k(u, b(u)), k(q, b(q)), k(q, a(q)), c, glow, both); }
}
/** Tapis de laine : bordure, filet d'or, champ, `m` losanges, franges aux deux bouts ; `lit` : son liseré de lumière */
function rug(g: Lean, P: Rug, W: number, n: number, c: Wool, m: number, o: { lit?: boolean; fringe?: number; far?: boolean } = {}) {
  const h = W / 2, e = 0.06, fix = (w: number) => () => w;
  weft(g, P, 0, 1, n, fix(-h), fix(h), 0, c[0], false, true); weft(g, P, e, 1 - e, n, fix(-h + W * 0.13), fix(h - W * 0.13), o.far ? 0.013 : 0.003, c[1]);
  if (o.lit) for (const s of [-1, 1]) weft(g, P, 0, 1, n, fix(s > 0 ? h : -h - 0.012), fix(s > 0 ? h + 0.012 : -h), 0.001, c[4], 'neon', true);
  const half = 0.5 / m - 0.02;
  for (let k = 0; k < m; k++) { const mid = e + ((1 - 2 * e) * (k + 0.5)) / m, L = half * (1 - 2 * e), d = (R: number) => (t: number) => Math.max(0, 1 - Math.abs(t - mid) / (L * R)) * h * 0.66 * R, j = Math.max(2, Math.round(n / m / 2) * 2); weft(g, P, mid - L, mid + L, j, (t) => -d(1)(t), d(1), o.far ? 0.026 : 0.005, c[2]); if (!o.far) { weft(g, P, mid - L * 0.62, mid + L * 0.62, j, (t) => -d(0.62)(t), d(0.62), 0.007, c[0]); weft(g, P, mid - L * 0.28, mid + L * 0.28, 2, (t) => -d(0.28)(t), d(0.28), 0.009, c[3]); } }
  if (o.far) return;
  for (const s of [-1, 1]) weft(g, P, 0, 1, n, fix(s * h * 0.84 - 0.004 - W * 0.008), fix(s * h * 0.84 + 0.004 + W * 0.008), 0.0045, c[3]);
  const f = o.fringe ?? 9; for (const t of [0, 1]) for (let k = 0; k < f; k++) { const w = -h + (W * (k + 0.5)) / f, A = P(t, w - W * 0.018), B = P(t, w + W * 0.018), Q = P(t ? 0.97 : 0.03, w), D = Math.hypot(A[0] - Q[0], A[1] - Q[1], A[2] - Q[2]) || 1, l = 0.032 / D, z = (R: V3): V3 => [R[0] + (A[0] - Q[0]) * l, Math.max(0.002, R[1] + (A[1] - Q[1]) * l - 0.008), R[2] + (A[2] - Q[2]) * l]; quad(g.p, g.w(...A), g.w(...B), g.w(...z(B)), g.w(...z(A)), c[2], false, true); }
}
/** Tapis roulé, l'axe le long de z local : la tranche en spirale au bout, une ficelle */
function roll(g: Lean, x: number, y: number, z: number, r: number, L: number, c: Wool, seg = 9) {
  g.add(new THREE.CylinderGeometry(r, r, L, seg, 1, true).rotateX(PI / 2), x, y, z, c[1]);
  for (const [k, q] of [[1, 0], [0.7, 2], [0.38, 3]]) g.add(new THREE.CircleGeometry(r * k, seg), x, y, z + L / 2 + 0.001 + (1 - k) * 0.004, c[q]);
  g.add(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.02, seg, 1, true).rotateX(PI / 2), x, y, z + L * 0.32, c[3]);
}
/** Le grand tapis qui décolle : la queue encore sur la piste, le nez déjà haut */
const LIFT: Rug = (t, w) => { const e = Math.min(1, Math.max(0, (t - 0.1) / 0.8)), s = e * e * (3 - 2 * e); return [0.74 - t * 1.46 + s * 0.04, 0.016 + s * 0.37 + Math.sin(t * 15) * 0.013 * (0.3 + t) + Math.max(0, t - 0.92) * 0.6 + w * s * 0.24, 0.75 - w]; };
/** Le vieux biplan : posé sur un tapis, c'est le tapis qui vole */
const OLD: [number, number, number, number] = [-0.3, 0.15, -0.02, 1.15];
const FLAT = (L: number, amp: number, freq: number): Rug => (t, w) => [(t - 0.5) * L, Math.sin(t * freq) * amp, w];

/**
 * Âge futuriste, les tapis : on ne prend plus l'avion, on prend le tapis. La piste est un tapis de couloir encore roulé au bout,
 * le grand rouge y décolle avec ses passagers assis en tailleur. Le hangar range les tapis roulés, on les bat au grand air. Le
 * vieux pilote n'y croit pas : il vole toujours en biplan, mais le biplan est posé sur un tapis
 */
function carpets(K: ModelKit, f: Lean, v: number) {
  const W = WOOLS[v], W2 = WOOLS[(v + 1) % 3], W3 = WOOLS[(v + 2) % 3], N = RUN[4], WALL = [0xf4f2ec, 0xf0ece2, 0xecf0f4][v], ST = still(K);
  // la piste : un tapis de couloir, ses marques tissées, le bout qu'on n'a pas fini de dérouler, ses balises
  const y0 = 0.004; f.box(2.7, 0.006, 0.44, -0.08, 0, 0.75, RUN[0]); f.box(2.7, 0.0075, 0.36, -0.08, 0, 0.75, RUN[1]);
  for (const s of [-1, 1]) f.box(2.7, 0.0085, 0.012, -0.08, 0, 0.75 + s * 0.196, GOLD5); for (let k = 0; k < 9; k++) f.box(0.13, 0.0085, 0.018, -1.02 + k * 0.27, 0, 0.75, RUN[2]); for (const x of [-1.33, 1.14]) for (let k = 0; k < 5; k++) f.box(0.08, 0.0085, 0.026, x, 0, 0.63 + k * 0.06, RUN[2]);
  { const r = f.sub(1.31, 0.75); r.add(new THREE.CylinderGeometry(0.066, 0.066, 0.44, 10, 1, true).rotateX(PI / 2), 0, 0.066, 0, RUN[0]); for (const s of [-1, 1]) for (const [k, c] of [[1, RUN[0]], [0.74, GOLD5], [0.5, RUN[1]], [0.22, GOLD5]]) r.add(new THREE.CircleGeometry(0.066 * k, 10).rotateY(s > 0 ? 0 : PI), 0, 0.066, s * (0.221 + (1 - k) * 0.004), c); }
  for (let k = 0; k < 12; k++) quad(f.p, [-1.43, y0 + f.base, 0.55 + k * 0.035], [-1.43, y0 + f.base, 0.568 + k * 0.035], [-1.465, f.base, 0.568 + k * 0.035], [-1.465, f.base, 0.55 + k * 0.035], RUN[2], false, true);
  for (let k = 0; k <= 9; k++) for (const s of [-1, 1]) f.shell('b', 0.02, 0.022, 0.02, -1.35 + k * 0.28, 0, 0.75 + s * 0.255, N, 'neon');

  // le grand tapis et ses passagers, le commandant aux deux cordons, l'hôtesse debout comme si de rien n'était
  rug(f, LIFT, 0.46, 16, W, 4, { lit: true, fringe: 11 });
  { const seat = (t: number, w: number, c: number, o: FolkO) => { const q = LIFT(t, w); return folk(ST, at(f, q[0], q[1] + 0.004, q[2], 0, 1), 0, 0, -PI / 2, c, { sit: true, y: 0, ...o }); }, a = LIFT(0.88, 0), n1 = LIFT(0.985, 0.19), n2 = LIFT(0.985, -0.19);
    const cap = seat(0.88, 0, 0x22305a, { hat: 'cap', hatColor: 0x22305a, L: [-0.05, 0.07, 0.07], R: [0.05, 0.07, 0.07], beard: [0xe8e4dc, 0.02] }); cap.box(0.03, 0.006, 0.004, 0, 0.16, 0.021, GOLD5); for (const [n, w] of [[n1, -0.05], [n2, 0.05]] as [V3, number][]) f.tube([a[0] - 0.07, a[1] + 0.075, a[2] + w], n, 0.003, GOLD5, false, 3);
    seat(0.7, 0.1, 0xe8e0d0, { hair: 0xe8e4dc, skirt: 0x8a5a9a, L: [-0.02, 0.06, 0.055], R: [0.02, 0.06, 0.055], skin: 0xf0c8a0 }).ball(0.02, 0, 0.055, 0.06, W2[1], false, 1, 1, 1, 0);
    seat(0.7, -0.1, 0x3f7a4a, { hat: 'brim', hatColor: 0xe8dcc0, L: [-0.03, 0.05, 0.06], R: [0.05, 0.19, 0.03] });
    seat(0.53, 0.1, 0xf2f2ee, { hair: 0x2a2420, skin: 0xa87048, L: [-0.045, 0.1, 0.055], R: [0.045, 0.1, 0.055] }).box(0.09, 0.056, 0.003, 0, 0.086, 0.064, 0xf4eedc, false);
    seat(0.53, -0.1, 0xe87a3a, { hair: 0x7a4a28, long: true, L: [-0.06, 0.18, 0.02], R: [0.06, 0.18, 0.02] });
    seat(0.36, 0.1, 0x2a6a9a, { hair: 0xc8743a, L: [-0.02, 0.03, 0.06], R: [0.02, 0.03, 0.06] });
    const h = LIFT(0.3, -0.09); folk(ST, at(f, h[0], h[1], h[2]), 0, 0, -PI / 2 + 0.7, W[1], { hat: 'cap', hatColor: W[1], long: true, hair: 0x2a2420, skirt: 0x22305a, L: [-0.05, 0.12, 0.05], R: [0.05, 0.12, 0.05] }).box(0.1, 0.006, 0.05, 0, 0.112, 0.065, 0xc8d0d8);
    for (const [x, c] of [[-0.018, 0xf2c23a], [0.022, 0xd84a3e]]) { const q = at(f, h[0], h[1], h[2], -PI / 2 + 0.7); q.wall(0.008, 0.007, 0.018, 5, x, 0.118, 0.065, c); }
    // les valises, sanglées à la queue
    for (const [t, w, c, k] of [[0.2, 0.08, 0x8a4a2a, 1], [0.19, -0.02, 0x3a8a8a, 0.8], [0.13, 0.02, GOLD5, 0.7]]) { const q = LIFT(t, w); f.box(0.06 * k, 0.07 * k, 0.09, q[0], q[1] + 0.004, q[2], c); f.box(0.062 * k, 0.006, 0.03, q[0], q[1] + 0.07 * k, q[2], 0x3a3e44); } }

  // le hangar : une voûte blanche, les tapis roulés comme chez le marchand
  { const r = 0.42, L = 0.84, g = f.sub(GX, GZ); g.add(new THREE.CylinderGeometry(r, r, L, 12, 1, true, PI / 2, PI).rotateX(PI / 2), 0, 0, 0, WALL);
    const inn = new THREE.CylinderGeometry(r - 0.016, r - 0.016, L, 12, 1, true, PI / 2, PI).rotateX(PI / 2), ix = Array.from(inn.index!.array); for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } inn.setIndex(ix); g.add(inn, 0, 0, 0, 0xffdca0, true);
    for (const z of [-0.41, 0, 0.42]) g.add(new THREE.TorusGeometry(r + 0.004, 0.011, 3, 12, PI), 0, 0, z, z > 0.3 ? W[4] : 0xb4bcc8, z > 0.3 ? 'neon' : false);
    g.add(new THREE.CircleGeometry(r - 0.006, 12, 0, PI), 0, 0, -L / 2 + 0.06, 0xe8c890, true); g.add(new THREE.CircleGeometry(r - 0.004, 12, 0, PI).rotateY(PI), 0, 0, -L / 2 + 0.002, dk(WALL, 0.94));
    { const b = g.sub(0, -L / 2, PI); for (const [x, w, h] of [[-0.18, 0.12, 0.16], [0, 0.14, 0.24], [0.18, 0.12, 0.16]]) { b.plate(w + 0.02, h + 0.02, 0.006, x, 0.06, 0.002, 0x8a94a2); b.plate(w, h, 0.006, x, 0.07, 0.005, 0xffe2a8, true); } }
    const R = 0.067; for (let j = 0; j < 3; j++) for (let k = 0; k < 5 - j; k++) roll(g, (k - (4 - j) / 2) * R * 2.03, R + j * R * 1.74, 0.0 + H(k + j * 5, 600) * 0.07, R, 0.68, [W, W2, W3, RUN][(k * 2 + j * 3 + 1) % 4], 8);
    // l'enseigne : un tapis roulé, le bout qui pend
    g.box(0.3, 0.09, 0.02, 0, r + 0.012, L / 2 - 0.02, 0x2c3450); weft(g, (t, w) => [w, r + 0.024 + t * 0.066, L / 2 - 0.008], 0, 1, 1, () => -0.13, () => 0.09, 0, W[4], 'neon'); g.add(new THREE.TorusGeometry(0.018, 0.007, 3, 8), 0.1, r + 0.05, L / 2 - 0.004, W[4], false); }

  // le grand air : deux tapis sur la corde, la grand-mère à la tapette, la poussière d'un siècle
  { const g = f.sub(1.12, -0.5); for (const s of [-1, 1]) { g.wall(0.008, 0.011, 0.31, 5, s * 0.3, 0, 0, C.wood); g.box(0.012, 0.012, 0.07, s * 0.3, 0.3, 0, C.wood); } g.tube([-0.3, 0.3, 0], [0.3, 0.3, 0], 0.003, 0xf4f0e4, false, 3);
    for (const [x, c, w] of [[-0.14, W3, 0.22], [0.14, W, 0.2]] as [number, Wool, number][]) { const P: Rug = (t, u) => { const d = (t - 0.5) * 0.44; return [x + u, 0.302 - Math.abs(d), Math.abs(d) < 0.01 ? 0 : -Math.sign(d) * 0.012]; }; rug(g, P, w, 4, c, 2, { fringe: 6 }); }
    const h = folk(K, g, 0.16, 0.13, PI, 0x8a5a9a, { hair: 0xe8e4dc, skirt: 0x5a6a8a, skin: 0xf0c8a0, hat: 'none', L: [-0.045, 0.08, 0.02], R: [0.05, 0.13, 0.06], work: { s: 1, amp: 0.7, freq: 2.4, axis: [1, 0, 0], tool: (d, a) => { d.tube([a[0], a[1], a[2]], [a[0], a[1] + 0.09, a[2] + 0.03], 0.004, C.wood, false, 4); d.add(new THREE.TorusGeometry(0.024, 0.005, 3, 8), a[0], a[1] + 0.11, a[2] + 0.036, C.wood); } } }); h.ball(0.014, 0, 0.175, -0.022, 0xe8e4dc);
    for (let k = 0; k < 5; k++) g.add(new THREE.OctahedronGeometry(0.014 + H(k, 610) * 0.012), 0.06 + H(k, 611) * 0.16, 0.12 + H(k, 612) * 0.16, 0.03 + H(k, 613) * 0.05, 0xe4dcc8, false, k); }

  // le vieux pilote et son biplan, tous deux portés par un tapis
  { const g = at(f, OLD[0], OLD[1], OLD[2], OLD[3]), q = at(g, 0, 0.012, 0, 0); rug(g.sub(0, 0, -PI / 2), FLAT(0.62, 0.014, 11), 0.5, 8, W3, 2, { lit: true, fringe: 9 }); biplane(q, K, 0, 0, 0, [CANVAS, 0xe8e0c8, 0xd8c8a0][v], [DOPE, 0x3a6ab8, 0x3a8a4a][v]);
    const h = folk(ST, at(q, 0, 0.13, -0.045, 0), 0, 0, 0, 0x6a4a34, { sit: true, y: 0, skin: 0xe8b890, L: [0.02, 0.05, 0.035], R: [-0.02, 0.056, 0.038], beard: [0xf4f0e8, 0.026] }); helm(at(h, 0, -0.03, 0), 0, 0x5a3a2a); h.box(0.036, 0.01, 0.006, 0, 0.139, 0.019, 0x9ad0e8); h.tube([0, 0.095, -0.015], [0.03, 0.12, -0.12], 0.007, W[1], false, 4); }

  // le club : la verrière sous son tapis, la terrasse aux coussins, le thé
  { const g = f.sub(-0.04, -1.14), CW = 0.62, CD = 0.3, CH = 0.2; g.shell('b', CW, CH, CD, 0, 0, 0, WALL); for (const [z, r] of [[CD / 2, 0], [-CD / 2, PI]]) { const s = g.sub(0, z, r); s.plate(CW - 0.08, 0.15, 0.006, 0, 0.026, 0.001, 0xffdf9c, true); for (let k = 0; k < 6; k++) s.plate(0.008, 0.15, 0.006, -0.27 + k * 0.108, 0.026, 0.004, 0x8a94a2); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.wall(0.007, 0.007, 0.3, 4, sx * 0.36, 0, sz * 0.2, 0xb4bcc8); rug(g, (t, w) => [(t - 0.5) * 0.8, 0.262 + Math.sin(t * 9.4) * 0.022 + w * 0.1, w], 0.46, 10, W2, 3, { lit: true, fringe: 10 });
    disc(g, -0.17, 0.003, 0.35, 0.15, 12, W[0]); disc(g, -0.17, 0.005, 0.35, 0.125, 12, W[1]); disc(g, -0.17, 0.007, 0.35, 0.07, 12, W[2]); g.cup(0.036, 0.03, 0.036, 8, -0.17, 0.006, 0.35, GOLD5); g.ball(0.014, -0.17, 0.052, 0.35, 0xf4f6f8);
    for (const [a, c, k] of [[0.6, 0x3a6ab8, 0], [2.6, 0xe87a3a, 1], [4.6, 0x3f7a4a, 2]]) { const x = -0.17 + Math.sin(a) * 0.1, z = 0.35 + Math.cos(a) * 0.1; g.ball(0.034, x, 0.012, z, WOOLS[k][1], false, 1, 0.45, 1); folk(ST, g, x, z, a + PI, c, { sit: true, y: 0.02, long: k === 1, L: [-0.03, 0.05, 0.05], R: k === 2 ? [0.05, 0.19, 0.02] : [0.02, 0.08, 0.05] }); }
    parasol(g, 0.2, 0.34, 0.24, 0.1, W[1], 0xf4eedc); g.cyl(0.036, 0.036, 0.006, 8, 0.2, 0.07, 0.34, WHITE); folk(ST, g, 0.27, 0.36, -PI / 2, 0xd84a6a, { sit: true, y: 0.045, hat: 'brim', hatColor: 0xf4eedc }); g.cup(0.03, 0.03, 0.045, 7, 0.27, 0, 0.36, W2[1]);
    g.wall(0.004, 0.005, 0.56, 4, 0.42, 0, -0.1, C.metal); const pv = g.w(0.42, 0.52, -0.1); K.sway(pv, [0, 1, 0], 0.4, 1.1).box(0.12, 0.07, 0.004, 0.06, -0.03, 0, TEAM_FLAG); }

  // la tour de contrôle : un fût blanc, sa cabine en soucoupe
  { const g = f.sub(0.52, -1.24); g.wall(0.04, 0.07, 0.42, 9, 0, 0, 0, WALL); g.add(new THREE.TorusGeometry(0.058, 0.005, 3, 12).rotateX(PI / 2), 0, 0.14, 0, N, 'neon'); g.cup(0.12, 0.05, 0.05, 10, 0, 0.42, 0, WALL); g.wall(0.112, 0.112, 0.075, 10, 0, 0.47, 0, 0x9fe0f0, true); for (let k = 0; k < 10; k++) { const a = ((k + 0.0) / 10) * PI * 2; g.shell('btd', 0.007, 0.075, 0.007, Math.sin(a) * 0.112, 0.47, Math.cos(a) * 0.112, 0x4a5464, false, 0, a); } g.cup(0.06, 0.135, 0.035, 10, 0, 0.545, 0, WALL); g.wall(0.003, 0.004, 0.12, 3, 0, 0.58, 0, 0x8a94a2); g.ball(0.011, 0, 0.7, 0, 0xff4a3a, true); g.plate(0.05, 0.1, 0.006, 0, 0, 0.066, 0x4a5464); }

  // le mât du dirigeable : un fuseau à trois haubans, sa nacelle, ses anneaux (sommet à 1,05, voir airships.ts)
  { const g = f.sub(MX, MZ); g.wall(0.024, 0.055, 1.0, 8, 0, 0, 0, WALL); for (const [y, r] of [[0.25, 0.052], [0.5, 0.044], [0.75, 0.036]]) g.add(new THREE.TorusGeometry(r, 0.006, 3, 12).rotateX(PI / 2), 0, y, 0, N, 'neon'); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; g.tube([0, 0.94, 0], [Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24], 0.0035, 0x8a94a2, false, 3); g.box(0.04, 0.02, 0.04, Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24, 0x8a94a2); }
    g.cyl(0.09, 0.05, 0.03, 10, 0, 0.985, 0, WALL); g.add(new THREE.TorusGeometry(0.088, 0.005, 3, 12).rotateX(PI / 2), 0, 1.045, 0, 0x8a94a2); g.cone(0.03, 0.06, 6, 0, 1.015, 0, W[1]); g.box(0.016, 0.016, 0.016, 0, 1.08, 0, 0xff3a3a, true);
    for (let k = 0; k < 13; k++) g.plate(0.045, 0.005, 0.008, 0, 0.05 + k * 0.07, 0.058 - k * 0.0024, 0x8a94a2);
    g.shell('b', 0.14, 0.11, 0.11, -0.26, 0, 0.06, WALL); g.box(0.16, 0.014, 0.13, -0.26, 0.11, 0.06, W[0]); g.plate(0.05, 0.05, 0.004, -0.225, 0.045, 0.116, 0xffdf9c, true); g.plate(0.036, 0.08, 0.004, -0.295, 0, 0.116, 0x4a5464); g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8).rotateZ(PI / 2), -0.1, 0.05, 0.16, IRON); for (const [x, z] of [[0.2, 0.18], [-0.06, 0.28]]) g.add(new THREE.TorusGeometry(0.035, 0.01, 4, 10).rotateX(PI / 2), x, 0.01, z, 0xcdb98a); }
  folk(K, f, MX - 0.14, MZ + 0.36, PI * 0.8, 0xf28a3c, { hat: 'helmet', hatColor: WHITE, L: [-0.045, 0.1, 0.05], R: [0.05, 0.19, 0.02] });

  // l'aire des montgolfières : un tapis rond, qu'on laisse libre
  for (const [r, y, c, r0] of [[0.4, 0.001, W[0], 0.33], [0.33, 0.002, GOLD5, 0.31], [0.31, 0.003, W[1], 0.1], [0.1, 0.004, W[0], 0]]) disc(f, PX, y, PZ, r, 22, c, r0); for (let k = 0; k < 10; k++) for (const [r0, r1, d, c, y] of [[0.12, 0.3, 0.17, W[2], 0.0045], [0.17, 0.25, 0.09, k % 2 ? W[0] : GOLD5, 0.006]]) { const a = (k / 10) * PI * 2, q = (r: number, e: number): V3 => [f.X(PX, PZ) + Math.sin(a + e) * r, f.base + y, f.Z(PX, PZ) + Math.cos(a + e) * r], m = r0 + (r1 - r0) * 0.6; quad(f.p, q(r0, 0), q(m, -d), q(r1, 0), q(m, d), c, false, true); } disc(f, PX, 0.006, PZ, 0.318, 22, W[4], 0.308, 'neon');
  for (let k = 0; k < 26; k++) { const a = (k / 26) * PI * 2, q = (r: number, d: number): V3 => [f.X(PX, PZ) + Math.sin(a + d) * r, f.base + 0.002, f.Z(PX, PZ) + Math.cos(a + d) * r]; quad(f.p, q(0.4, -0.03), q(0.436, -0.03), q(0.436, 0.03), q(0.4, 0.03), W[2]); }
  for (const [x, z] of [[PX - 0.36, PZ - 0.33], [PX + 0.42, PZ + 0.3]]) for (let k = 0; k < 3; k++) f.ball(0.022, x + (k % 2) * 0.034, 0.012 + Math.floor(k / 2) * 0.024, z, 0xc8b080, false, 1.3, 0.8, 1, 0);

  // l'aspirateur du bout de piste, et son commandant
  { const pv = f.w(0.86, 0, 0.75), g = f.on(K.turn(pv, [0, 1, 0], 0.5), pv), x = 0.86 + 0.11, z = 0.75; g.cup(0.07, 0.074, 0.03, 12, x, 0.01, z, 0x3c4250); g.add(new THREE.TorusGeometry(0.056, 0.005, 3, 12).rotateX(PI / 2), x, 0.042, z, N, 'neon'); cat(g, x, 0.041, z, PI, [0xe89a4a, 0x8a8f9a, 0x3a3436][v], false, 1.15); }
  // l'enfant sur le paillasson, qui se concentre très fort
  { const g = f.sub(0.3, 1.17, -0.3); g.box(0.15, 0.01, 0.1, 0, 0, 0, 0xa87a48); g.plate(0.1, 0.002, 0.05, 0, 0.01, 0, 0x5a3e24); folk(K, at(g, 0, 0.012, 0, PI, 0.78), 0, 0, 0, 0xf2c23a, { sit: true, y: 0, hair: 0x4a3426, L: [-0.05, 0.05, 0.03], R: [0.05, 0.05, 0.03] }); }
  // la manche à air, la corde de velours et ses curieux, les arbres
  { f.wall(0.006, 0.008, 0.44, 5, 1.32, 0, 0.36, 0x9aa3ad); const s = K.sway(f.w(1.32, 0.43, 0.36), [0, 1, 0], 0.5, 0.6); for (let k = 0; k < 4; k++) s.add(new THREE.CylinderGeometry(0.026 - k * 0.004, 0.03 - k * 0.004, 0.045, 7, 1, true).rotateZ(PI / 2), 0.025 + k * 0.045, 0, 0, k % 2 ? WHITE : W[1]); }
  for (let k = 0; k <= 8; k++) { const x = -1.42 + k * 0.355; f.wall(0.006, 0.008, 0.1, 5, x, 0, 1.3, GOLD5); f.ball(0.012, x, 0.106, 1.3, GOLD5, false, 1, 1, 1, 0); if (k < 8) for (const [a, b, ya, yb] of [[0, 0.5, 0.094, 0.052], [0.5, 1, 0.052, 0.094]]) f.tube([x + a * 0.355, ya, 1.3], [x + b * 0.355, yb, 1.3], 0.006, W[1], false, 3); }
  for (const [x, c, o] of [[-0.92, 0xd84a3e, { hat: 'cap', hatColor: 0x2a2a30, R: [0.05, 0.19, 0.03] }], [-0.76, 0x3a6ab8, { long: true, hair: 0xc8743a }], [-0.02, 0x6a4a8a, { hair: 0xe8e4dc, L: [-0.05, 0.19, 0.03], R: [0.05, 0.19, 0.03] }], [0.72, 0x3f7a4a, { hat: 'brim', hatColor: 0xe8dcc0 }]] as [number, number, FolkO][]) folk(K, f, x, 1.4, PI, c, o);
  for (const [x, z, s] of [[-1.36, -1.36, 1.2], [1.36, 1.38, 0.9], [-1.37, -0.22, 1.05]]) { f.wall(0.02 * s, 0.03 * s, 0.2 * s, 5, x, 0, z, C.darkwood); for (const [dx, dy, dz, r, c] of [[0, 0.28, 0, 0.11, LEAF], [0.06, 0.24, 0.04, 0.08, GRASSD], [-0.06, 0.25, -0.02, 0.085, dk(LEAF, 1.1)]]) f.add(new THREE.IcosahedronGeometry(r * s, 0), x + dx * s, dy * s, z + dz * s, c, false, 0, 0, dx * 30 + x); }
  for (const [x, z] of [[-0.42, -0.42], [0.32, -0.55], [0.27, 0.42], [-1.05, 0.3]]) { f.wall(0.005, 0.008, 0.24, 5, x, 0, z, 0x4a5464); f.ball(0.021, x, 0.25, z, 0xffe2a8, true, 1, 1, 1, 0); f.shell('b', 0.036, 0.007, 0.036, x, 0.266, z, 0x4a5464); }
  for (let i = 0; i < 16; i++) { const x = -1.45 + H(i, 50) * 2.9, z = i % 2 ? 1.12 + H(i, 51) * 0.34 : -0.62 + H(i, 51) * 1.0; if ((Math.abs(x - PX) < 0.5 && Math.abs(z - PZ) < 0.5) || (x < -0.4 && z < 0.45 && x > -1.38) || (Math.abs(x - OLD[0]) < 0.4 && z < 0.4)) continue; tuft(f, x, z, i); }
}

/** Version de loin de l'âge futuriste : la piste, le grand tapis, le hangar, le club, la tour, le mât, l'aire, le biplan */
function carpetsFar(q: Parts, v: number) {
  const f = new Lean(q), W = WOOLS[v], W2 = WOOLS[(v + 1) % 3], W3 = WOOLS[(v + 2) % 3], N = RUN[4], WALL = 0xf2f0ea;
  f.box(2.7, 0.007, 0.44, -0.08, 0, 0.75, RUN[1]); f.box(2.4, 0.009, 0.02, -0.08, 0, 0.75, RUN[2]); for (const s of [-1, 1]) f.box(2.7, 0.012, 0.018, -0.08, 0, 0.75 + s * 0.235, N, 'neon'); f.box(0.12, 0.13, 0.44, 1.31, 0, 0.75, RUN[0]);
  rug(f, LIFT, 0.42, 7, W, 3, { lit: true, far: true }); for (const [t, w, c] of [[0.88, 0, 0x22305a], [0.7, 0.1, 0xe8e0d0], [0.7, -0.1, 0x3f7a4a], [0.53, 0.1, 0xf2f2ee], [0.53, -0.1, 0xe87a3a], [0.36, 0.1, 0x2a6a9a]]) { const r = LIFT(t, w); f.shell('b', 0.06, 0.13, 0.06, r[0], r[1], r[2], c); }
  { const g = f.sub(GX, GZ); g.add(new THREE.CylinderGeometry(0.42, 0.42, 0.84, 8, 1, false, PI / 2, PI).rotateX(PI / 2), 0, 0, 0, WALL); g.add(new THREE.CircleGeometry(0.39, 8, 0, PI), 0, 0, 0.43, 0xffdca0, true); for (let j = 0; j < 3; j++) for (let k = 0; k < 5 - j; k++) g.add(new THREE.CircleGeometry(0.066, 6), (k - (4 - j) / 2) * 0.15, 0.074 + j * 0.13, 0.436, [W, W2, W3, RUN][(k * 2 + j * 3 + 1) % 4][1]); g.add(new THREE.TorusGeometry(0.42, 0.014, 3, 8, PI), 0, 0, 0.42, W[4], 'neon'); }
  { const g = f.sub(-0.04, -1.14); g.box(0.62, 0.2, 0.3, 0, 0, 0, WALL); g.plate(0.54, 0.14, 0.006, 0, 0.03, 0.152, 0xffdf9c, true); rug(g, (t, w) => [(t - 0.5) * 0.8, 0.265, w], 0.46, 1, W2, 2, { lit: true, far: true }); }
  { const g = f.sub(0.52, -1.24); g.wall(0.04, 0.07, 0.44, 5, 0, 0, 0, WALL); g.wall(0.115, 0.115, 0.075, 7, 0, 0.47, 0, 0x9fe0f0, true); g.cup(0.06, 0.135, 0.04, 7, 0, 0.545, 0, WALL); g.wall(0.12, 0.05, 0.05, 7, 0, 0.42, 0, WALL); }
  { const g = f.sub(MX, MZ); g.wall(0.024, 0.055, 1.0, 5, 0, 0, 0, WALL); g.cyl(0.09, 0.05, 0.03, 6, 0, 0.985, 0, WALL); for (const y of [0.25, 0.5, 0.75]) g.wall(0.06 - y * 0.02, 0.06 - y * 0.02, 0.014, 5, 0, y, 0, N, 'neon'); g.box(0.15, 0.12, 0.12, -0.26, 0, 0.06, WALL); }
  disc(f, PX, 0.004, PZ, 0.41, 12, W[0]); disc(f, PX, 0.006, PZ, 0.31, 12, W[1]); disc(f, PX, 0.008, PZ, 0.13, 10, W[2]);
  { const g = at(f, OLD[0], OLD[1], OLD[2], OLD[3]); rug(g.sub(0, 0, -PI / 2), FLAT(0.62, 0, 1), 0.5, 1, W3, 1, { lit: true, far: true }); g.box(0.07, 0.07, 0.42, 0, 0.1, 0, CANVAS); for (const y of [0.1, 0.25]) g.box(0.66, 0.012, 0.11, 0, y, 0.07, CANVAS2); g.box(0.22, 0.09, 0.05, 0, 0.12, -0.2, DOPE); }
  { const g = f.sub(1.12, -0.5); for (const [x, c, w] of [[-0.14, W3, 0.22], [0.14, W, 0.2]] as [number, Wool, number][]) g.box(w, 0.22, 0.03, x, 0.08, 0, c[1]); for (const s of [-1, 1]) g.wall(0.01, 0.012, 0.31, 3, s * 0.3, 0, 0, C.wood); }
  f.box(2.84, 0.012, 0.012, 0, 0.07, 1.3, W[1]);
  for (const [x, z, s] of [[-1.35, -1.35, 1.2], [1.36, 1.38, 0.9], [-1.37, -0.22, 1.05]]) { f.wall(0.02 * s, 0.03 * s, 0.2 * s, 3, x, 0, z, C.darkwood); f.add(new THREE.OctahedronGeometry(0.14 * s), x, 0.27 * s, z, LEAF); }
}

export function aeroModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3, f = new Fr(p), modern = age >= 4;
  if (age >= 5) { carpets(K, new Lean(p), vv); if (K.far) carpetsFar(K.far(), vv); return; }
  if (modern) club(K, f, vv); else golden(K, f, vv);
  if (K.far) far(K.far(), modern);
}
