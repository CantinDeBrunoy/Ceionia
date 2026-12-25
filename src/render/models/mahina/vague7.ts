import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { Parts } from '../../parts';
import { hash2 } from '../../../core/rng';
import { TEAM_FLAG } from '../../teamPaint';
import { WALL_E, WALL_N, WALL_S, WALL_W, gateAlongX } from '../../hellBase';
import { NODE_FLIP_X, NODE_FLIP_Z, TOWER_R, TOWER_SHIFT, WALK, rampartNode, type NodeKind } from '../../ramparts';
import { Fr, K, P0, P1, P2, carvedPost, cloth, dark, fareRoof, tapa, torch } from './kit';
import { PA, palisade, terrace } from './pa';

/**
 * Vague 7 des Mahina : les remparts de l'Antiquité et des pā, muraille de basalte à palissade, remblai du pā et leurs portes
 * (l'arcologie, l'institut, la ferme marine, les gares, la tour de garde et la caserne, à la norme de détail, sont dans
 * `maquette/`). Les remparts se raccordent comme les européens (`ramparts.ts`) : même masque des côtés, mêmes chemins de ronde
 * (`WALK`), même soudure aux tours de garde (`TOWER_R`). Origine au centre du lot, façade vers +z. Paires et noms :
 * `src/civ-mahina/vague7.ts`
 */

type V3 = [number, number, number];
const PI = Math.PI;

// ---------- Petites pièces de la vague ----------

/** Pose des triangles en les tournant vers le dehors (n : une direction du dehors) */
function faceOut(pos: number[], a: number[], b: number[], c: number[], n: number[]) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * n[0] + ny * n[1] + nz * n[2] < 0) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c);
}
function geo(pos: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** Un prisme le long de x (de 0 à len), de profil convexe [z, y] : talus, remblais, gradins */
function prismX(len: number, prof: [number, number][]) {
  const pos: number[] = [], m = prof.length, cz = prof.reduce((s, p) => s + p[0], 0) / m, cy = prof.reduce((s, p) => s + p[1], 0) / m;
  for (let i = 0; i < m; i++) {
    const [z0, y0] = prof[i], [z1, y1] = prof[(i + 1) % m], out = [0, (y0 + y1) / 2 - cy, (z0 + z1) / 2 - cz];
    faceOut(pos, [0, y0, z0], [len, y0, z0], [len, y1, z1], out);
    faceOut(pos, [0, y0, z0], [len, y1, z1], [0, y1, z1], out);
    for (const x of [0, len]) faceOut(pos, [x, cy, cz], [x, y0, z0], [x, y1, z1], [x ? 1 : -1, 0, 0]);
  }
  return geo(pos);
}

/** Conque d'appel sur son support */
export function conch(F: Fr, u: number, v: number, w: number, ry = 0) {
  const G = F.sub(u, v, w, ry);
  G.add(new THREE.ConeGeometry(0.02, 0.07, 6).rotateZ(PI / 2), 0, 0.02, 0, P1.nacre);
  G.add(new THREE.ConeGeometry(0.014, 0.03, 5).rotateZ(-PI / 2), -0.044, 0.02, 0, 0xe0b8a0);
  G.box(0.03, 0.006, 0.02, 0.01, 0, 0, P0.postD);
}

/** Un guerrier debout, sa lance plantée à côté de lui */
export function guard(F: Fr, u: number, w: number, ry: number, c: number, h = 0.32, up = 0) {
  F.fig(u, w, c, ry, false, 'idle', up);
  const G = F.sub(u, up, w, ry);
  G.cyl(0.004, 0.004, h, 3, 0.04, 0, 0, P0.post);
  G.add(new THREE.ConeGeometry(0.008, 0.04, 4), 0.04, h + 0.02, 0, P0.basalt);
}

/** Plate-forme de combat (pūwhara) : quatre hauts poteaux, plancher, garde-corps, et un guerrier dessus */
function fightStage(F: Fr, u: number, w: number, h: number, s = 1, who = true) {
  const G = F.sub(u, 0, w), a = 0.07 * s;
  for (const [x, z] of [[-a, -a], [a, -a], [-a, a], [a, a]]) G.cyl(0.009 * s, 0.011 * s, h + 0.09 * s, 4, x, 0, z, P0.postD);
  G.box(a * 2.4, 0.014, a * 2.4, 0, h, 0, P0.post);
  for (const [x, z, r] of [[0, -a * 1.1, 0], [0, a * 1.1, 0], [-a * 1.1, 0, PI / 2], [a * 1.1, 0, PI / 2]] as V3[]) G.box(a * 2.2, 0.008, 0.008, x, h + 0.07 * s, z, P0.postD, r);
  for (const [x, z] of [[-a, a], [a, a]]) G.sphere(0.016 * s, x, h + 0.1 * s, z, PA.red, 1.2);
  G.add(new THREE.BoxGeometry(0.02, h * 1.12, 0.014).translate(0, (h * 1.12) / 2, 0), a + 0.03, 0, 0.0, P0.post, 0, false, 0.33);
  if (who) guard(G, 0, 0, PI / 4, cloth(2, 2), 0.3, h + 0.014);
}

/** La grande porte sculptée rouge du pā (waharoa) : deux montants à figures, le linteau, la tête au-dessus */
function waharoa(F: Fr, u: number, w: number, h: number, half: number) {
  const G = F.sub(u, 0, w);
  for (const s of [-1, 1]) {
    G.box(0.05, h, 0.045, s * half, 0, 0, PA.red);
    for (let k = 0; k < 3; k++) { G.sphere(0.024, s * half, h * (0.25 + k * 0.27), 0.022, PA.redD, 1.1); for (const e of [-1, 1]) G.add(new THREE.CircleGeometry(0.005, 5), s * half + e * 0.009, h * (0.27 + k * 0.27), 0.046, P1.nacre); }
  }
  G.box(half * 2 + 0.08, 0.05, 0.05, 0, h, 0, PA.red);
  for (let k = 0; k < 7; k++) G.add(new THREE.CircleGeometry(0.007, 5), -half + ((k + 0.5) * half * 2) / 7, h + 0.025, 0.026, P1.nacre);
  G.box(0.05, 0.08, 0.035, 0, h + 0.05, 0, PA.redD);
  G.sphere(0.032, 0, h + 0.16, 0, PA.red, 1.2);
  for (const s of [-1, 1]) G.add(new THREE.CircleGeometry(0.007, 5), s * 0.013, h + 0.165, 0.031, P1.nacre);
}

/**
 * La grande pirogue de guerre (waka taua) le long de x, tirée sur ses rouleaux : la longue coque, la proue sculptée rouge, le
 * très haut étambot sculpté qui se dresse à l'arrière, les pagaies rangées
 */
export function warCanoe(F: Fr, u: number, w: number, ry: number, len = 1.2) {
  const G = F.sub(u, 0, w, ry);
  for (let k = 0; k < 4; k++) G.add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 5).rotateX(PI / 2), -len * 0.36 + k * len * 0.24, 0.014, 0, P0.postD);
  G.add(new THREE.CylinderGeometry(0.05, 0.05, len * 0.8, 7).rotateZ(PI / 2).scale(1, 0.7, 1), 0, 0.06, 0, P1.carvedD);
  for (const s of [-1, 1]) G.add(new THREE.ConeGeometry(0.05, len * 0.12, 7).rotateZ(-s * PI / 2).scale(1, 0.7, 1), s * len * 0.46, 0.06, 0, P1.carvedD);
  G.box(len * 0.8, 0.006, 0.06, 0, 0.095, 0, dark(P1.carvedD, 0.6));
  for (const s of [-1, 1]) G.box(len * 0.82, 0.03, 0.008, 0, 0.08, s * 0.036, PA.red);
  for (let k = 0; k < 9; k++) G.add(new THREE.CircleGeometry(0.006, 5), -len * 0.36 + k * len * 0.09, 0.096, 0.041, P1.nacre);
  // la proue : la figure de proue rouge, son visage tourné vers l'avant ; l'étambot : la haute planche ajourée
  G.box(0.1, 0.08, 0.03, len * 0.5, 0.06, 0, PA.red);
  G.sphere(0.03, len * 0.53, 0.14, 0, PA.redD, 1.2);
  for (const s of [-1, 1]) G.add(new THREE.CircleGeometry(0.007, 5), len * 0.555, 0.15, s * 0.012, P1.nacre, PI / 2);
  G.add(new THREE.BoxGeometry(0.05, 0.62, 0.02).translate(0, 0.31, 0), -len * 0.5, 0.07, 0, PA.red, 0, false, 0.18);
  for (let k = 0; k < 4; k++) G.add(new THREE.BoxGeometry(0.03, 0.06, 0.024).translate(0, 0.03, 0), -len * 0.5 - 0.02 - k * 0.022, 0.16 + k * 0.13, 0, k % 2 ? PA.redD : P0.tapaBlack, 0, false, 0.18);
  for (let k = 0; k < 6; k++) { const x = -len * 0.28 + k * len * 0.1; G.add(new THREE.BoxGeometry(0.008, 0.004, 0.2), x, 0.1, 0.0, P0.post, 0.5); }
}

// ---------- Les remparts : la même mécanique de raccord que les européens ----------

/** Miroir d'une géométrie (x → −x, ou z → −z), ses triangles retournés pour rester tournés dehors */
function mirror(g: THREE.BufferGeometry, axis: 'x' | 'z') {
  g.scale(axis === 'x' ? -1 : 1, 1, axis === 'z' ? -1 : 1);
  for (const name of ['position', 'normal', 'color', 'aLight']) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const arr = a.array as Float32Array, n = a.itemSize;
    for (let t = 0; t + 3 * n <= arr.length; t += 3 * n) for (let k = 0; k < n; k++) { const tmp = arr[t + n + k]; arr[t + n + k] = arr[t + 2 * n + k]; arr[t + 2 * n + k] = tmp; }
    a.needsUpdate = true;
  }
  return g;
}
function mirrorAll(q: Parts, axis: 'x' | 'z') { for (const g of q.body) mirror(g, axis); for (const g of q.glow) mirror(g, axis); }

/** Ce qui ondule (bannières, drapeaux) dans un dessin qu'on retournera en miroir ou qu'on tournera */
type Sway = (pv: V3, axis: V3, amp: number, freq: number) => Parts;
function swayKit(map: (pv: V3) => V3, mx: boolean, mz: boolean): { S: Sway; done: () => void } {
  const out: Parts[] = [];
  return {
    S: (pv, axis, amp, freq) => { const m = map([mx ? -pv[0] : pv[0], pv[1], mz ? -pv[2] : pv[2]]), q = K.sway(m, axis, amp, freq); out.push(q); return q; },
    done: () => { for (const q of out) { if (mx) mirrorAll(q, 'x'); if (mz) mirrorAll(q, 'z'); } },
  };
}
/** La bannière du blason d'un rempart, sur son mât (pivot dans le repère du dessin) */
function rampFlag(G: Fr, S: Sway, x: number, y: number, z: number, h: number) {
  G.cyl(0.008, 0.011, h, 4, x, y, z, P1.carved);
  G.sphere(0.016, x, y + h + 0.008, z, PA.red);
  S([x, y + h - 0.02, z], [0, 1, 0], 0.35, 0.9).box(0.17, 0.1, 0.006, 0.095, -0.1, 0, TEAM_FLAG);
}

/** Bras de l'Antiquité, du centre de la case (x = 0) au bord (x = 0,5) : pied de basalte sec, palissade liée, chemin de ronde de perches au dedans (−z) */
function arm1(G: Fr, side: number) {
  const h = (i: number, k: number) => hash2(i, k + side * 7, 71);
  G.box(0.5, 0.17, 0.24, 0.25, 0, 0.03, P0.basalt);
  G.box(0.5, 0.012, 0.25, 0.25, 0.17, 0.03, P0.basaltL);
  for (let i = 0; i < 6; i++) G.box(0.06 + h(i, 1) * 0.03, 0.045 + h(i, 2) * 0.03, 0.012, 0.04 + i * 0.085, 0.02 + (i % 2) * 0.07, 0.152, h(i, 3) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.8));
  for (let i = 0; i < 4; i++) G.box(0.07, 0.04, 0.012, 0.08 + i * 0.12, 0.05 + (i % 2) * 0.06, -0.092, h(i, 4) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.85));
  // la palissade de pieux sur le pied, pointes durcies, deux rangs de ligatures
  for (let i = 0; i < 6; i++) {
    const x = 0.04 + i * 0.084, ph = 0.33 + h(i, 5) * 0.07;
    G.cyl(0.026, 0.03, ph, 5, x, 0.17, 0.07, i % 2 ? P0.post : dark(P0.post, 0.86));
    G.add(new THREE.ConeGeometry(0.026, 0.07, 5).translate(0, 0.035, 0), x, 0.17 + ph, 0.07, i % 3 ? P0.postD : dark(P0.postD, 0.7));
  }
  for (const y of [0.27, 0.43]) for (const z of [0.1, 0.04]) G.rod(0.007, 0.5, 0.25, y, z, P0.sennit);
  // le chemin de ronde : plancher de perches sur deux poteaux, garde-corps
  G.box(0.5, 0.025, 0.17, 0.25, 0.3, -0.155, P0.post);
  for (let i = 0; i < 6; i++) G.box(0.008, 0.026, 0.172, 0.04 + i * 0.085, 0.301, -0.155, P0.postD);
  for (const x of [0.12, 0.38]) G.cyl(0.012, 0.014, 0.3, 4, x, 0, -0.225, P0.postD);
  G.rod(0.006, 0.5, 0.25, 0.43, -0.235, P0.postD);
  for (const x of [0.12, 0.38]) G.box(0.012, 0.12, 0.012, x, 0.325, -0.235, P0.postD);
  // dehors : les pieux de défense plantés en biais
  for (const x of [0.14, 0.36]) G.add(new THREE.ConeGeometry(0.012, 0.2, 4).translate(0, 0.1, 0), x, 0.0, 0.2, P0.postD, 0, false, 0, 0.8);
  // côté est : l'échelle taillée dans un tronc ; côté ouest : une étoffe de tapa pendue à la palissade
  if (side === WALL_E || side === WALL_N) {
    G.add(new THREE.BoxGeometry(0.035, 0.36, 0.02).translate(0, 0.18, 0), 0.25, 0, -0.34, P0.post, 0, false, 0, 0.3);
    for (let i = 0; i < 4; i++) G.box(0.04, 0.012, 0.02, 0.25, 0.06 + i * 0.07, -0.34 + (0.06 + i * 0.07) * 0.31 + 0.012, P0.postD);
  } else {
    G.box(0.13, 0.15, 0.006, 0.3, 0.24, 0.106, P0.tapa);
    tapa(G, 0.3, 0.33, 0.11, 0.13, 0.035);
    tapa(G, 0.3, 0.25, 0.11, 0.13, 0.035, 0, 1);
  }
}

/** Nœud de l'Antiquité : un poteau sculpté en ligne droite ; une tour de basalte et son abri de palmes aux bouts et aux angles */
function node1(G: Fr, k: NodeKind, S: Sway) {
  if (k === 'straight') {
    carvedPost(G, 0, 0, 0.6, 0.05);
    for (let i = 0; i < 2; i++) G.cyl(0.056, 0.056, 0.014, 6, 0, 0.36 + i * 0.05, 0, P0.sennit);
    torch(G, 0, 0.12, 0.4);
    return;
  }
  G.box(0.38, 0.48, 0.38, 0, 0, 0, P0.basalt);
  for (const y of [0.12, 0.24, 0.36]) G.box(0.384, 0.008, 0.384, 0, y, 0, dark(P0.basalt, 0.8));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; G.box(0.07, 0.05, 0.012, Math.sin(a) * 0.192, 0.06 + (i % 3) * 0.12, Math.cos(a) * 0.192, i % 2 ? P0.basaltL : dark(P0.basalt, 0.9), a); }
  G.box(0.42, 0.02, 0.42, 0, 0.48, 0, P0.basaltL);
  for (const [x, z] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) G.cyl(0.012, 0.014, 0.26, 4, x, 0.5, z, P1.carved);
  for (const [x, z, r] of [[0, 0.17, 0], [0, -0.17, 0], [0.17, 0, PI / 2], [-0.17, 0, PI / 2]] as V3[]) G.box(0.34, 0.01, 0.01, x, 0.6, z, P0.postD, r);
  fareRoof(G, 0, 0.76, 0, 0, 0.28, 0.24, { segs: 4, fringe: false, ridge: false });
  conch(G, 0.08, 0.5, 0.06, 0.6);
  torch(G.sub(0, 0, 0), 0.12, 0.22, 0.36);
  G.fig(-0.04, 0.02, cloth(1, 1), 0.4, false, 'idle', 0.5);
  if (k !== 'junction') rampFlag(G, S, -0.15, 1.0, 0.15, 0.24);
}

/**
 * Le remblai des pā en deux gradins, le long de x (de x0 à x0 + len) : talus du bas, banquette herbue, talus du haut, et
 * les touffes d'herbe sur les banquettes (zo : le pied du dehors, zi : le pied du dedans)
 */
function bank(G: Fr, x0: number, len: number, zo: number, zi: number, top: number, seed: number) {
  const m = 0.2;
  G.add(prismX(len, [[zi, 0], [zo, 0], [zo - 0.06, m], [zi + 0.06, m]]), x0, 0, 0, P2.earth);
  G.add(prismX(len, [[zi + 0.11, m], [zo - 0.11, m], [zo - 0.16, top], [zi + 0.15, top]]), x0, 0, 0, dark(P2.earth, 0.9));
  for (const [z, w] of [[zo - 0.085, 0.05], [zi + 0.085, 0.05]]) G.box(len, 0.008, w, x0 + len / 2, m, z, PA.grass);
  G.box(len, 0.008, zo - zi - 0.31, x0 + len / 2, top, (zo + zi) / 2 - 0.02, PA.grass);
  const n = Math.max(2, Math.round(len / 0.1));
  for (let i = 0; i < n; i++) for (const [k, z, y] of [[1, zo - 0.08, m], [2, zi + 0.08, m], [3, zo - 0.03, 0.06]] as V3[]) {
    if (hash2(i, k, seed) < 0.4) continue;
    G.sphere(0.02 + hash2(i, k + 4, seed) * 0.012, x0 + (i + 0.5) * (len / n), y + 0.008, z, hash2(i, k + 8, seed) > 0.5 ? PA.grass : dark(PA.grass, 0.78), 0.55);
  }
}

/** Bras des pā : le remblai de terre herbue, la palissade de pieux au bord du dehors, le fossé ; le guerrier marche sur le remblai */
function arm2(G: Fr, side: number) {
  const top = 0.42, h = (i: number, k: number) => hash2(i, k + side * 5, 73);
  bank(G, 0, 0.5, 0.26, -0.27, top, 73 + side);
  for (let i = 0; i < 3; i++) if (h(i, 1) > 0.4) G.add(new THREE.ConeGeometry(0.009, 0.1, 4).translate(0, 0.05, 0), 0.08 + i * 0.17, 0.2, 0.19, P0.postD, 0, false, 0, 0.5);
  // le chemin de planches au sommet, la palissade au bord du dehors, le fossé et ses pieux
  G.box(0.5, 0.012, 0.09, 0.25, top, -0.02, PA.plank);
  palisade(G.sub(0, top, 0), [[0, 0.075], [0.5, 0.075]], 0.3, 0.05, 7);
  G.box(0.5, 0.008, 0.12, 0.25, 0, 0.33, dark(P2.earth, 0.62));
  for (const x of [0.1, 0.3, 0.45]) G.add(new THREE.ConeGeometry(0.01, 0.12, 4).translate(0, 0.06, 0), x, 0, 0.33, P0.postD, 0, false, 0, 0.3);
  // le dedans : marches de rondins sur le talus, ou la fosse à kūmara sous son petit toit
  if (side === WALL_E || side === WALL_N) for (let k = 0; k < 4; k++) G.add(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5).rotateZ(PI / 2), 0.3, 0.05 + k * 0.1, -0.25 + k * 0.034, P0.postD);
  else { G.box(0.14, 0.03, 0.1, 0.28, 0, -0.34, P0.basalt); G.add(new THREE.BoxGeometry(0.16, 0.012, 0.12).rotateX(0.3), 0.28, 0.05, -0.34, PA.reed); }
}

/** Nœud des pā : un grand pieu à tête rouge en ligne droite ; une plate-forme de combat sur sa butte aux bouts et aux angles */
function node2(G: Fr, k: NodeKind, S: Sway) {
  const top = 0.42;
  if (k === 'straight') {
    G.cyl(0.032, 0.036, top + 0.42, 5, 0, 0, 0.05, P2.palisade);
    G.sphere(0.04, 0, top + 0.46, 0.05, PA.red, 1.2);
    for (const s of [-1, 1]) G.add(new THREE.CircleGeometry(0.008, 5), s * 0.014, top + 0.47, 0.092, P1.nacre);
    G.cyl(0.04, 0.04, 0.016, 5, 0, top + 0.2, 0.05, P0.sennit);
    return;
  }
  terrace(G, 0, -0.02, 0.4, 0.42, top, 61, false);
  G.box(0.36, 0.012, 0.36, 0, top + 0.008, -0.02, PA.plank);
  fightStage(G.sub(0, top, 0), 0, -0.02, 0.34, 1.6);
  palisade(G.sub(0, top, 0), [[-0.2, 0.18], [0.2, 0.18]], 0.22, 0.05, 4);
  if (k !== 'junction') rampFlag(G, S, 0.16, top + 0.5, 0.12, 0.3);
}

const ARM = [arm1, arm1, arm2], NODE = [node1, node1, node2];
const DIRS: number[] = [WALL_N, WALL_E, WALL_S, WALL_W];

/** Le raccord d'un bras à une tour de garde voisine : le mur continue jusqu'à la face de la tour, une porte y est percée */
function towerJoin(a: number, sub: Parts, side: number) {
  const ext = new Parts(), face = 1 - TOWER_R[a], wk = WALK[a];
  ARM[a](new Fr(ext), side);
  for (const k of ['body', 'glow'] as const) for (const g of ext[k]) {
    g.translate(0.5, 0, 0);
    g.computeBoundingBox();
    if (g.boundingBox!.min.x > face + 0.04) { g.dispose(); continue; }
    sub[k].push(g);
  }
  const G = new Fr(sub), dz = a <= 1 ? wk.z : wk.z * 0.5;
  G.box(0.03, 0.26, 0.13, face + 0.012, wk.y - 0.005, dz, 0x24201c);
  for (const s of [-1, 1]) G.box(0.05, 0.28, 0.025, face + 0.01, wk.y - 0.01, dz + s * 0.077, a >= 2 ? PA.red : P1.carved);
  G.box(0.05, 0.03, 0.18, face + 0.01, wk.y + 0.26, dz, a >= 2 ? PA.redD : P1.carvedD);
  G.box(0.14, 0.02, 0.15, face - 0.06, wk.y - 0.02, dz, P0.post);
}

/** Un pan de rempart mahina, selon ses côtés reliés (même masque et mêmes bits que `rampartWall`) */
function rampWall(p: Parts, age: number, mask: number) {
  const a = Math.max(1, Math.min(2, age)), m = mask & 15 ? mask & 15 : WALL_E | WALL_W, towers = (mask >> TOWER_SHIFT) & 15;
  const fz = !!(mask & NODE_FLIP_Z), fx = !!(mask & NODE_FLIP_X);
  const node = new Parts(), sk = swayKit((v) => v, fx, fz);
  NODE[a](new Fr(node), rampartNode(mask), sk.S);
  sk.done();
  if (fx) mirrorAll(node, 'x');
  if (fz) mirrorAll(node, 'z');
  p.body.push(...node.body); p.glow.push(...node.glow);
  for (const bit of DIRS) {
    if (!(m & bit)) continue;
    const sub = new Parts();
    ARM[a](new Fr(sub), bit);
    if (towers & bit) towerJoin(a, sub, bit);
    if ((bit === WALL_E || bit === WALL_W) ? fz : fx) mirrorAll(sub, 'z');
    for (const [list, into] of [[sub.body, p.body], [sub.glow, p.glow]] as const) for (const g of list) {
      if (bit === WALL_E) into.push(g);
      else if (bit === WALL_N) into.push(g.rotateY(PI / 2));
      else if (bit === WALL_W) into.push(mirror(g, 'x'));
      else into.push(mirror(g.rotateY(PI / 2), 'z'));
    }
  }
}

/** Un battant grand ouvert, rabattu vers le dedans (−z) contre le piédroit `s`, hors du passage (|x| < 0,3) */
function leaf(G: Fr, s: number, w: number, h: number, d: number, draw: (L: Fr) => void) {
  const th = -s * (PI / 2), cx = s * (0.3 + d / 2 + 0.006), cz = -0.1 - w / 2;
  draw(G.sub(cx, 0.02, cz, th));
}

/** Porte de l'Antiquité : deux piliers de basalte, la passerelle liée au-dessus (le guetteur y passe), le linteau au tapa */
function gate1(G: Fr, S: Sway) {
  for (const s of [-1, 1]) {
    G.box(0.2, 0.6, 0.3, s * 0.4, 0, 0, P0.basalt);
    for (const y of [0.15, 0.3, 0.45]) G.box(0.204, 0.008, 0.304, s * 0.4, y, 0, dark(P0.basalt, 0.8));
    for (let i = 0; i < 4; i++) G.box(0.06, 0.05, 0.01, s * (0.34 + (i % 2) * 0.1), 0.06 + i * 0.13, 0.152, i % 2 ? P0.basaltL : dark(P0.basalt, 0.88));
    G.box(0.22, 0.02, 0.32, s * 0.4, 0.6, 0, P0.basaltL);
    // les poteaux sculptés du passage, l'abri rond du guetteur sur le pilier
    for (const z of [-0.1, 0.1]) carvedPost(G, s * 0.29, z, 0.78, 0.022, false);
    for (const [x, z] of [[0.34, -0.1], [0.46, -0.1], [0.34, 0.1], [0.46, 0.1]]) G.cyl(0.008, 0.01, 0.18, 4, s * x, 0.8, z, P0.postD);
    fareRoof(G, s * 0.4, 0.98, 0, 0, 0.17, 0.16, { segs: 4, fringe: false, ridge: false });
    torch(G.sub(s * 0.4, 0, 0.17), 0, 0, 0.42);
  }
  // la passerelle de perches au-dessus du passage (le guetteur y marche), son garde-corps, le linteau sculpté et sa frise
  G.box(1.0, 0.025, 0.22, 0, 0.775, 0, P0.post);
  for (let i = 0; i < 10; i++) G.box(0.008, 0.026, 0.222, -0.45 + i * 0.1, 0.776, 0, P0.postD);
  for (const z of [-0.105, 0.105]) G.rod(0.006, 1.0, 0, 0.9, z, P0.postD);
  G.box(0.6, 0.06, 0.05, 0, 0.7, 0.1, P1.carved);
  tapa(G, 0, 0.71, 0.127, 0.56, 0.04);
  G.box(0.6, 0.05, 0.05, 0, 0.7, -0.1, P1.carvedD);
  conch(G, 0.18, 0.8, 0.0, 0.4);
  G.fig(-0.12, 0.02, cloth(1, 2), 0.2, false, 'idle', 0.8);
  rampFlag(G, S, -0.44, 0.8, -0.12, 0.42);
  // les battants de perches liées, ouverts vers le dedans
  for (const s of [-1, 1]) leaf(G, s, 0.27, 0.58, 0.03, (L) => {
    for (let i = 0; i < 6; i++) L.cyl(0.013, 0.014, 0.56 + (i % 2) * 0.03, 4, -0.11 + i * 0.044, 0, 0, P0.post);
    for (const y of [0.12, 0.42]) L.box(0.28, 0.02, 0.034, 0, y, 0, P0.sennit);
  });
  // le seuil, les pierres jetées au pied
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.sphere(0.03, s * (0.33 + i * 0.07), 0.006, 0.21 + (i % 2) * 0.04, i % 2 ? P0.basalt : P0.basaltL, 0.6);
}

/** Porte du pā : deux buttes à palissade, la grande porte rouge sculptée, la plate-forme de combat au-dessus du passage */
function gate2(G: Fr, S: Sway) {
  const top = 0.42;
  for (const s of [-1, 1]) {
    bank(G, s > 0 ? 0.3 : -0.5, 0.2, 0.26, -0.26, top, 80 + s);
    palisade(G.sub(0, top, 0), [[s * 0.31, 0.085], [s * 0.5, 0.085]], 0.3, 0.05, 3);
  }
  // la grande porte : les montants rouges à figures, le linteau, la tête qui regarde le dehors
  waharoa(G, 0, 0.13, 0.84, 0.29);
  for (const s of [-1, 1]) G.box(0.04, 0.86, 0.04, s * 0.29, 0, -0.11, PA.redD);
  // la plate-forme de combat au-dessus du passage : plancher, garde-corps, le guerrier qui guette
  G.box(1.0, 0.025, 0.24, 0, 0.865, 0, PA.plank);
  for (let i = 0; i < 10; i++) G.box(0.008, 0.026, 0.242, -0.45 + i * 0.1, 0.866, 0, PA.plankD);
  G.rod(0.006, 1.0, 0, 0.98, -0.11, P0.postD);
  for (const x of [-0.45, 0.45]) G.cyl(0.006, 0.006, 0.12, 4, x, 0.89, -0.11, P0.postD);
  guard(G, 0.15, -0.04, 0.3, cloth(2, 1), 0.3, 0.89);
  rampFlag(G, S, -0.42, top, -0.05, 0.62);
  // les battants de planches épaisses, ouverts vers le dedans
  for (const s of [-1, 1]) leaf(G, s, 0.27, 0.6, 0.035, (L) => {
    L.box(0.27, 0.6, 0.03, 0, 0, 0, PA.plank);
    for (let i = 0; i < 4; i++) L.box(0.004, 0.6, 0.034, -0.1 + i * 0.066, 0, 0, PA.plankD);
    for (const y of [0.14, 0.44]) L.box(0.27, 0.03, 0.036, 0, y, 0, PA.red);
  });
  G.box(0.5, 0.008, 0.14, 0, 0, 0.34, dark(P2.earth, 0.62));
}

/** La porte de la ville mahina (même rotation et mêmes miroirs que `rampartGate`) ; une tour voisine : une passerelle l'y relie */
function rampGate(p: Parts, age: number, mask: number) {
  const a = Math.max(1, Math.min(2, age)), towers = (mask >> TOWER_SHIFT) & 15, draw = a >= 2 ? gate2 : gate1;
  const join = (sub: Parts, s: number) => {
    const G = new Fr(sub), face = 1 - TOWER_R[a], wk = WALK[a], y = wk.gate - 0.03, x0 = 0.5, x1 = face + 0.02;
    G.box(x1 - x0, 0.03, 0.16, s * (x0 + x1) / 2, y, 0, P0.post);
    for (const z of [-0.08, 0.08]) G.box(x1 - x0, 0.012, 0.012, s * (x0 + x1) / 2, y + 0.14, z, P0.postD);
    G.box(0.03, 0.26, 0.13, s * (face + 0.012), y + 0.03, 0, 0x24201c);
    for (const t of [-1, 1]) G.box(0.05, 0.28, 0.025, s * (face + 0.01), y + 0.025, t * 0.077, a >= 2 ? PA.red : P1.carved);
  };
  if (gateAlongX(mask)) {
    const sub = new Parts(), fz = !!(mask & NODE_FLIP_Z), sk = swayKit((v) => v, false, fz);
    draw(new Fr(sub), sk.S);
    sk.done();
    if (towers & WALL_E) join(sub, 1);
    if (towers & WALL_W) join(sub, -1);
    if (fz) mirrorAll(sub, 'z');
    p.body.push(...sub.body); p.glow.push(...sub.glow);
    return;
  }
  const flip = !(mask & NODE_FLIP_X), sub = new Parts(), sk = swayKit((v) => [-v[2], v[1], v[0]], false, flip);
  draw(new Fr(sub), sk.S);
  sk.done();
  if (towers & WALL_S) join(sub, 1);
  if (towers & WALL_N) join(sub, -1);
  if (flip) mirrorAll(sub, 'z');
  for (const g of sub.body) p.body.push(g.rotateY(-PI / 2));
  for (const g of sub.glow) p.glow.push(g.rotateY(-PI / 2));
}

// ---------- L'aiguillage de la vague ----------

const DRAW: Partial<Record<KindId, Partial<Record<number, (F: Fr, o: ModelOpts) => void>>>> = {
  wall: { 1: (F, o) => rampWall(F.p, 1, o.mask ?? 0), 2: (F, o) => rampWall(F.p, 2, o.mask ?? 0) },
  gate: { 1: (F, o) => rampGate(F.p, 1, o.mask ?? 0), 2: (F, o) => rampGate(F.p, 2, o.mask ?? 0) },
};

/** La taille pour laquelle chaque sorte est dessinée (une ancienne restée plus petite garde le modèle commun recoloré) */
const SIZE: Partial<Record<KindId, number>> = { wall: 1, gate: 1 };

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const d = DRAW[kind]?.[age];
  if (!d || size !== SIZE[kind]) return false;
  d(F, o);
  return true;
}

