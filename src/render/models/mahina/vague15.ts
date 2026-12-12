import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { gliderInto } from '../../glider';
import { Fr, K, P0, P1, P2, P3, P4, P5, bush, cloth, dark, fareRoof, hullRoof, nacreShell, paepae, sand, tapa, tapaFrame, torch, vaa } from './kit';
import { bike, dog, gourds, kid, rolledMats, shellLamp, surfboards } from './vie';
import { flag, gasLamp, modernLamp, seat } from './vague10';

/**
 * Vague 15 des Mahina (noms : `src/civ-mahina/vague15.ts`) : le fare des ailes, le terrain des deltaplanes, à la place de
 * l'aérodrome européen (retour de l'auteur du 12 déc. 2026, n° 7b : « le déblocage donne un aérodrome, pas un bâtiment pour
 * faire du deltaplane » ; variante C de la planche `.claude/civ-polynesiens/planche-aerodrome-mahina.png`, choisie par
 * l'auteur). Au fond, la grande maison des ailes sur son paepae, les deltaplanes rangés dedans ; à droite, la tour de guet
 * d'où l'on lit le vent ; devant, la grève de sable où l'on court, où l'on se pose, et où les enfants font voler leurs
 * cerfs-volants de tapa. L'aire où se posent les deltaplanes de l'aérodrome (`airships.ts`, `PAD`) est à droite de la grève.
 * Industriel : bois sculpté et palmes. Moderne : halle de bois lamellé en coque, tour d'acier, toiles de couleur. Futuriste :
 * coque nacrée, mât de perle et néon violet, ailes de nacre
 */

/** Un deltaplane posé dans le modèle (repère local), à l'échelle des petits personnages des bâtiments */
function wing(F: Fr, u: number, v: number, w: number, ry: number, o: { rx?: number; rz?: number; pilot?: boolean; s?: number; sail?: number } = {}) {
  const [x, z] = F.at(u, w);
  gliderInto(F.p, x, F.y + v, z, F.ry + ry, { rx: o.rx, rz: o.rz, s: o.s ?? 0.62, pilot: o.pilot, sail: o.sail });
}

/** La couleur des voiles : pandanus tressé, puis toiles de couleur, puis nacre */
const SAILS = [[P1.mat], [P1.mat], [P1.mat], [P1.mat, 0xd8b878], [0xe0b04a, 0xd8786c, 0xf4f0e8, P3.paintBlue], [P5.shell, P5.weave, 0xd8d0e8]];
const sailOf = (age: number, k: number) => SAILS[age][k % SAILS[age].length];

/** La manche à air des Mahina : une longue flamme de tapa à dents, au bout d'une perche, qui flotte au vent */
function tapaSock(F: Fr, u: number, w: number, h: number, pole: number) {
  F.cyl(0.006, 0.009, h, 4, u, 0, w, pole);
  for (const k of [0.25, 0.55, 0.85]) F.cyl(0.009, 0.009, 0.008, 4, u, h * k, w, dark(pole, 0.6));
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.01, z], [0, 1, 0], 0.6, 0.9);
  for (let k = 0; k < 5; k++) sw.box(0.05, 0.028 - k * 0.004, 0.004, 0.025 + k * 0.05, -0.03 + k * 0.002, 0, k % 2 ? P0.tapaBrown : P0.tapa);
}

/** Les fanions qui bordent la grève : perche, triangle de tapa (de toile au Moderne, lumineux au Futuriste) */
function pennant(F: Fr, u: number, w: number, c: number, age: number) {
  F.cyl(0.004, 0.005, 0.11, 3, u, 0, w, age >= 5 ? P5.shellD : age >= 4 ? P4.steel : P0.bamboo);
  F.add(new THREE.CircleGeometry(0.022, 3), u + 0.016, 0.09, w, c, Math.PI / 2, age >= 5 ? 'neon' : false);
}

/** Les cerfs-volants de tapa qui montent au-dessus de la grève, leurs fils tenus par les enfants */
function kites(F: Fr, age: number) {
  const cols = age >= 5 ? [P5.neon, P5.neon2, 0xd8d0e8] : age >= 4 ? [0xd8786c, 0xe0b04a, P3.paintBlue] : [P2.lashRed, P0.tapaBrown, P3.paintBlue];
  ([[-0.95, 0.55, 0.95], [-0.35, 0.8, 1.15], [0.25, 0.5, 1.0]] as number[][]).forEach(([u, w, h], i) => {
    const c = cols[i], [x, z] = F.at(u, w - 0.35), sw = K.sway([x, F.y + h, z], [1, 0, 0], 0.15, 0.6 + i * 0.13);
    sw.add(new THREE.CircleGeometry(0.06, 4).scale(0.8, 1.2, 1), 0, 0, 0, c, 0, age >= 5 ? 'neon' : false);
    sw.add(new THREE.CircleGeometry(0.03, 4).scale(0.8, 1.2, 1), 0, 0, 0.002, P0.tapa);
    for (let k = 0; k < 4; k++) sw.box(0.014, 0.01, 0.003, 0, -0.08 - k * 0.04, 0, k % 2 ? P0.tapa : c);
    const dy = h - 0.08, dz = 0.35, L = Math.hypot(dy, dz);
    F.add(new THREE.CylinderGeometry(0.0012, 0.0012, L, 3).translate(0, L / 2, 0), u, 0.08, w, P0.tapa, 0, false, 0, -Math.atan2(dz, dy));
    kid(F, u, w + 0.02, cloth(age, i + 2), Math.PI, 'cheer');
  });
}

/** La maison des ailes : sur son paepae, ouverte sur la grève, les deltaplanes alignés dedans, ceux qu'on répare */
function hall(F: Fr, age: number) {
  const H = F.sub(-0.3, 0, -0.85);
  paepae(H, 0, 0, 1.3, 0.7, 0.06, 3, age >= 5 ? P5.shellD : age >= 4 ? P4.concreteD : P0.basaltL);
  const Y = H.sub(0, 0.06, 0);
  if (age <= 3) {
    // poteaux sculptés, grand toit de palmes aux ligatures rouges et noires, frise de tapa sous l'égout
    // (les poteaux sculptés, deux tons : une seule entaille en anneau, pour tenir le budget avec les ailes)
    for (let k = 0; k <= 3; k++) for (const s of [-1, 1]) { const u = -0.55 + k * (1.1 / 3); Y.cyl(0.016, 0.018, 0.26, 6, u, 0, s * 0.28, P1.carved); Y.cyl(0.019, 0.019, 0.016, 6, u, 0.16, s * 0.28, P1.carvedD); }
    Y.box(1.14, 0.2, 0.012, 0, 0, -0.27, P1.mat);
    for (const h of [0.07, 0.14]) Y.box(1.14, 0.008, 0.014, 0, h, -0.27, dark(P1.mat, 0.8));
    fareRoof(Y, 0, 0.26, 0, 0.8, 0.42, 0.42, { c: P0.thatch, lash: [P2.lashRed, P2.lashBlack], segs: 5 });
    tapa(Y, 0, 0.23, 0.285, 1.15, 0.035);
  } else if (age === 4) {
    // la halle de bois lamellé : ses arcs, la coque blanche du toit, la baie vitrée du fond, la frise de tapa peinte
    for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) Y.add(new THREE.BoxGeometry(0.03, 0.3, 0.03).translate(0, 0.15, 0), -0.55 + k * 0.22, 0, s * 0.28, P4.glulam, 0, false, 0, s * 0.12);
    Y.box(1.12, 0.26, 0.01, 0, 0, -0.27, P4.glass, 0, true);
    for (let k = 0; k <= 4; k++) Y.box(0.01, 0.26, 0.016, -0.56 + k * 0.28, 0, -0.265, P4.glulamD);
    hullRoof(Y, 0, 0.29, 0, 0.8, 0.42, 0.28, P4.concrete, P4.concreteD);
    tapa(Y, 0, 0.255, 0.3, 1.15, 0.035);
    // les panneaux solaires sur le pan arrière
    const [sx, sz] = F.at(-0.3, -1.02);
    K.solar(F.p, sx, F.y + 0.5, sz, 4, 0.14, 0.1);
  } else {
    // la coque nacrée tressée, ouverte devant, sa bande de verre perle et son liseré de néon violet
    nacreShell(Y, 0, 0.0, -0.06, 0.8, 0.34, 0.36, P5.shell);
    Y.box(1.0, 0.24, 0.01, 0, 0.02, 0.27, 0x2a2836);
    for (let k = 0; k <= 4; k++) Y.box(0.016, 0.26, 0.016, -0.5 + k * 0.25, 0.0, 0.28, P5.shellD);
    Y.box(1.02, 0.01, 0.02, 0, 0.27, 0.28, P5.neon, 0, 'neon');
  }
  // les ailes rangées dedans, nez vers la grève ; les pilotes qui en sortent
  for (let k = 0; k < 4; k++) wing(Y, -0.45 + k * 0.3, 0.012, -0.02, 0, { s: 0.36, rx: -0.15, sail: sailOf(age, k) });
  for (let k = 0; k < 3; k++) Y.fig(-0.3 + k * 0.3, 0.2, cloth(age, k), Math.PI, false, 'idle');
  if (age <= 3) for (const s of [-1, 1]) torch(H, s * 0.72, 0.4, 0.32);
  else if (age === 4) for (const s of [-1, 1]) modernLamp(H, s * 0.72, 0.4, 0.34);
  else for (const s of [-1, 1]) shellLamp(H, s * 0.72, 0.4, 0.3);
  // l'atelier, à gauche : une aile en travers sur deux tréteaux, qu'on tend de pandanus (de toile, de nacre), l'ouvrier
  const A = F.sub(-1.05, 0, -0.2);
  for (const s of [-1, 1]) A.box(0.012, 0.06, 0.08, s * 0.16, 0, 0, P0.postD);
  wing(A, 0, 0.06, 0.0, Math.PI / 2, { s: 0.38, sail: sailOf(age, 1) });
  A.fig(0.0, 0.14, cloth(age, 4), Math.PI, false, 'idle');
  if (age <= 3) tapaFrame(F, -1.15, -0.6, 0.6);
  else rolledMats(F, -1.2, -0.55, 0.4, 3);
  gourds(F, -0.85, 0.05, 3, 5);
}

/** La tour de guet : quatre perches liées (des poutres d'acier, un mât de perle), ses paliers, le guetteur, la manche à air */
function tower(F: Fr, age: number) {
  const T = F.sub(0.85, 0, -0.75);
  if (age >= 5) {
    // le mât de perle et son anneau de néon, la nacelle du guetteur
    T.cyl(0.03, 0.05, 0.95, 6, 0, 0, 0, P5.shell);
    for (const y of [0.3, 0.6]) T.cyl(0.045, 0.045, 0.012, 8, 0, y, 0, P5.neon, 'neon');
    nacreShell(T, 0, 0.86, 0, 0.0, 0.13, 0.12, P5.shell, { neon: true });
    T.fig(0.0, 0.0, cloth(age, 3), 0.4, false, 'cheer', 0.9);
    tapaSock(T, -0.12, 0.1, 1.15, P5.shellD);
    return;
  }
  const pole = age >= 4 ? P4.steel : P0.bamboo, deck = age >= 4 ? P4.glulam : P0.bamboo;
  for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) T.add(new THREE.CylinderGeometry(0.009, 0.012, 0.9, 4).translate(0, 0.45, 0), a, 0, b, pole, 0, false, -a * 0.25, b * 0.25);
  for (const y of [0.3, 0.6, 0.86]) T.box(0.2 - y * 0.06, 0.008, 0.2 - y * 0.06, 0, y, 0, deck);
  for (const y of [0.15, 0.45, 0.74]) for (const s of [-1, 1]) T.rod(0.004, 0.24, 0, y, s * 0.1, dark(pole, 0.7), 0, s * 0.5);
  T.box(0.16, 0.05, 0.16, 0, 0.87, 0, age >= 4 ? P4.glulamD : P1.mat);
  if (age >= 4) hullRoof(T, 0, 0.94, 0, 0.0, 0.12, 0.07, P4.concrete, P4.concreteD);
  else fareRoof(T, 0, 0.98, 0, 0.0, 0.12, 0.12, { c: P0.thatch, ridge: false, segs: 4 });
  for (const s of [-1, 1]) T.cyl(0.006, 0.006, 0.1, 3, s * 0.07, 0.88, 0.07, dark(pole, 0.6));
  T.fig(0.0, 0.0, cloth(age, 3), 0.4, false, 'cheer', 0.87);
  for (let k = 0; k < 6; k++) T.box(0.012, 0.004, 0.06, 0.06, 0.04 + k * 0.05, 0.11, P0.post);
  tapaSock(T, -0.1, 0.1, 1.15, pole);
}

function fare(F: Fr, age: number) {
  K.sink(0.012);
  F.box(2.9, 0.006, 2.9, 0, 0, 0, 0x78aa5e);
  // la grève de sable où l'on court et où l'on se pose ; les fanions qui la bordent
  F.box(2.7, 0.006, 0.8, 0, 0.006, 0.6, P0.sand);
  sand(F, 13, 6, 1.1, 0xe2d2a8);
  for (let k = 0; k <= 6; k++) for (const s of [-1, 1]) pennant(F, -1.2 + k * 0.4, 0.6 + s * 0.42, age >= 5 ? (k % 2 ? P5.neon : P5.neon2) : k % 2 ? P0.tapaBrown : P2.lashRed, age);
  hall(F, age);
  tower(F, age);
  kites(F, age);
  // l'aire où se posent les deltaplanes qui volent (ceux de `airships.ts`) : un rond de sable damé cerclé de coquillages
  F.add(new THREE.CircleGeometry(0.32, 12).rotateX(-Math.PI / 2), 0.75, 0.014, 0.05, dark(P0.sand, 0.92));
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; F.sphere(0.016, 0.75 + Math.cos(a) * 0.33, 0.01, 0.05 + Math.sin(a) * 0.33, k % 2 ? P1.nacre : P0.basaltL, 0.6); }
  // sur la grève, un pilote qui soulève son aile face au vent, un autre en l'air
  wing(F, 0.3, 0.012, 0.65, Math.PI, { rx: -0.08, pilot: true, sail: sailOf(age, 2) });
  wing(F, -0.6, 0.85, 0.2, 1.2, { rz: 0.35, pilot: true, sail: sailOf(age, 1) });
  // les pirogues tirées sur le sable (des planches de surf au Moderne), le banc des anciens, les curieux
  if (age <= 3) { vaa(F, 1.15, 0.6, 1.5, 0.36); vaa(F, 1.28, 0.45, 1.6, 0.3); }
  else surfboards(F, 1.2, 0.55, 1.5, 4);
  seat(F, 0.55, -0.28, 0, age >= 5 ? P5.shellD : age >= 4 ? P4.glulam : P0.post, 0.22);
  F.fig(0.5, -0.27, cloth(age, 1), 0, true);
  F.fig(0.62, -0.27, cloth(age, 4), 0, true);
  // la corde (la rambarde) et la foule des curieux, au bord du lot, face à la grève
  const n = 11;
  for (let k = 0; k <= n; k++) F.cyl(0.005, 0.006, 0.07, 3, -1.3 + k * (2.6 / n), 0, 1.33, age >= 4 ? P4.steel : P0.postD);
  F.rod(0.002, 2.6, 0, 0.06, 1.33, age >= 4 ? P4.steel : P0.sennit);
  for (let k = 0; k < 6; k++) F.fig(-1.2 + hash2(k, 1, 8) * 2.4, 1.4, cloth(age, k), Math.PI, false, k % 2 ? 'cheer' : 'idle');
  // les lampes le long de la grève, dès l'Industriel
  for (const u of [-0.9, 0.0, 0.9]) {
    if (age >= 5) shellLamp(F, u, 1.08, 0.24); else if (age === 4) modernLamp(F, u, 1.08, 0.3); else gasLamp(F, u, 1.08, 0.28);
  }
  if (age >= 4) { bike(F, -1.25, 1.1, P3.paintBlue, 0.3); bike(F, -1.15, 1.15, 0xd8786c, 0.2); }
  // les cocotiers, les buissons de tiaré, le drapeau, le chien
  for (const [u, w, h] of [[-1.3, 0.0, 0.6], [1.3, 0.25, 0.55], [1.32, -1.32, 0.55]]) F.palm(u, w, h);
  for (const [u, w] of [[-1.1, 0.25], [1.1, -0.3], [0.2, -0.45]]) bush(F, u, w, 1.1, 0xf4f0e8);
  flag(F, 0.3, -0.35, 0.6, age >= 5 ? P5.shellD : age >= 4 ? P4.steel : P0.bamboo);
  dog(F, 0.0, 0.35, 0.6);
}

export function draw(F: Fr, kind: KindId, age: number, _o: ModelOpts): boolean {
  if (kind !== 'aerodrome' || age < 3) return false;
  fare(F, Math.min(5, age));
  return true;
}
