import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_FLAG } from '../../teamPaint';
import { WALL_E, WALL_N } from '../../hellBase';
import { WALK, type NodeKind } from '../../ramparts';
import { Fr, K, P0, P1, P2, P4, WATER, cloth, dark, hullRoof, tapa } from './kit';
import { flowerBed, kid } from './vie';
import { GRASS, LEAF2, RAMP, type Sway, butterfly, leaf, modernLamp, palm, pole, rampGate, rampWall, seat } from './vague10';

/**
 * Vague 13 des Mahina : « le commun encore recoloré » (décision de l'auteur du 11 déc. 2026 : on le redessine avant d'ouvrir
 * le peuple). Ce qui gardait, recoloré, le dessin européen faute d'être jugé criard : il en reste les remparts et la
 * statue du Moderne. Mêmes emprises, mêmes raccords (les remparts, ceux de `ramparts.ts`), seuls les dessins changent. Le
 * reste est dans `maquette/`.
 * Le Moderne : béton blanc, côtes de bois lamellé dressées (Tjibaou), toits en coque, brise-soleil, grands motifs de tapa.
 * Origine au centre du lot, façade vers +z. Paires et noms : `src/civ-mahina/vague13.ts`
 */

type V3 = [number, number, number];
const PI = Math.PI;
const CONC = 0xd8d4cc, TIRE = 0x26241f;

// ---------- Petites pièces de la vague ----------

/** Une latte de A à B : un fût ouvert, sans bouts (deux fois moins lourd que `pole`) */
function lath(F: Fr, a: V3, b: V3, r: number, c: number, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Une latte plate de bois lamellé de A à B, sa largeur couchée le long de la tangente d'un cercle (angle a, 0 : vers +z) */
function slat(F: Fr, a: V3, b: V3, wd: number, ang: number, c: number) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.BoxGeometry(wd, len, 0.01).translate(0, len / 2, 0).rotateY(ang);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/**
 * Côtes de bois lamellé dressées en arc (les cases du Centre Tjibaou) : n lattes courbes autour de (u, w), de l'angle a0 à
 * a1 (0 : vers +z), qui se resserrent en haut à des hauteurs inégales, et deux ceintures de lattes couchées
 */
function staves(F: Fr, u: number, w: number, r: number, h: number, a0: number, a1: number, n: number, c = P4.glulam, belts = true) {
  const at = (k: number, f: number, y: number): V3 => { const a = a0 + ((a1 - a0) * k) / Math.max(1, n - 1); return [u + Math.sin(a) * r * f, y, w + Math.cos(a) * r * f]; };
  for (let k = 0; k < n; k++) {
    const top = h * (0.86 + 0.14 * (((k * 7) % 5) / 4)), col = k % 2 ? c : dark(c, 0.86);
    const a = a0 + ((a1 - a0) * k) / Math.max(1, n - 1);
    slat(F, at(k, 1, 0), at(k, 0.97, h * 0.6), 0.034, a, col);
    slat(F, at(k, 0.97, h * 0.6), at(k, 0.74, top), 0.026, a, col);
  }
  if (belts) for (const [f, y] of [[1.0, h * 0.24], [0.97, h * 0.52]]) for (let k = 0; k + 1 < n; k++) lath(F, at(k, f, y), at(k + 1, f, y), 0.005, P4.glulamD, 3);
}

/** Grand motif de tapa sur une façade : des rangs de dents brunes et noires sur crème, décalés (le long de x, face +z) */
function tapaPanel(F: Fr, u: number, v: number, w: number, len: number, h: number, ry = 0) {
  const rows = Math.max(2, Math.round(h / 0.036));
  for (let r = 0; r < rows; r++) tapa(F, u, v + r * (h / rows), w, len, h / rows, ry, r);
}

/** Lames verticales de brise-soleil devant une façade (le long de x, à w) */
function fins(F: Fr, u: number, v: number, w: number, len: number, h: number, n: number, c = P4.glulam, ry = 0) {
  const G = F.sub(u, v, w, ry);
  for (let k = 0; k < n; k++) G.box(0.012, h, 0.04, -len / 2 + ((k + 0.5) * len) / n, 0, 0, k % 2 ? c : dark(c, 0.9));
}

/** Mât d'acier et drapeau de l'île qui ondule (remparts et ambassade du Moderne) */
function steelFlag(G: Fr, S: Sway | null, x: number, y: number, z: number, h: number, c = TEAM_FLAG) {
  G.cyl(0.006, 0.009, h, 4, x, y, z, P4.steel);
  G.sphere(0.012, x, y + h + 0.006, z, P4.steel);
  if (S) { S([x, y + h - 0.02, z], [0, 1, 0], 0.35, 0.9).box(0.16, 0.09, 0.005, 0.09, -0.09, 0, c); return; }
  const [px, pz] = G.at(x, z), sw = K.sway([px, G.y + y + h - 0.02, pz], [0, 1, 0], 0.4, 0.8);
  sw.box(0.16, 0.09, 0.005, 0.09, -0.09, 0, c);
}

/** Pile de pneus */
export function tires(F: Fr, u: number, w: number, n = 3) {
  for (let k = 0; k < n; k++) F.add(new THREE.TorusGeometry(0.026, 0.011, 4, 8).rotateX(PI / 2), u, 0.012 + k * 0.022, w, TIRE);
}

/** Dents de tapa peintes en ceinture autour d'un fût rond de rayon r */
function tapaRing(F: Fr, u: number, v: number, w: number, r: number, n = 16, s = 0.014) {
  F.cyl(r + 0.002, r + 0.002, s * 2.2, n, u, v - s * 1.1, w, P0.tapa);
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; F.add(new THREE.CircleGeometry(s, 3).rotateZ(k % 2 ? PI / 2 : -PI / 2).rotateY(a), u + Math.sin(a) * (r + 0.004), v, w + Math.cos(a) * (r + 0.004), k % 2 ? P0.tapaBrown : P0.tapaBlack); }
}

/** Haie de cordylines rouges et vertes au pied d'un mur (une rangée de touffes) */
function cordylines(F: Fr, u: number, w: number, len: number, seed: number, ry = 0) {
  const G = F.sub(u, 0, w, ry), n = Math.max(2, Math.round(len / 0.07));
  for (let k = 0; k < n; k++) { const x = -len / 2 + ((k + 0.5) * len) / n, h = 0.07 + hash2(k, 1, seed) * 0.05; G.add(new THREE.ConeGeometry(0.03, h, 4, 1, true).rotateX(PI).translate(0, h / 2, 0), x, 0, 0, k % 2 ? 0x8a2a3a : LEAF2, k); }
}

// ---------- Les remparts du Moderne (wall, gate) ----------

/**
 * Bras du Moderne, du centre (x = 0) au bord (x = 0,5) : socle de basalte, mur de panneaux de béton blanc à grand motif de
 * tapa coulé au dehors (+z), joints, couvertine, lames de bois lamellé dressées en crête ; au dedans la passerelle de
 * lattes sur consoles d'acier (WALK : y 0,52, z −0,13) et son garde-corps
 */
function arm4(G: Fr, side: number) {
  const wk = WALK[4];
  G.box(0.5, 0.08, 0.24, 0.25, 0, 0, P0.basalt);
  G.box(0.5, 0.01, 0.25, 0.25, 0.08, 0, P0.basaltL);
  G.box(0.5, wk.y - 0.08, 0.1, 0.25, 0.08, 0, P4.concrete);
  for (const x of [0.17, 0.34]) G.box(0.008, wk.y - 0.08, 0.104, x, 0.08, 0, P4.concreteD);
  tapaPanel(G, 0.25, 0.2, 0.052, 0.46, 0.15);
  G.box(0.5, 0.012, 0.004, 0.25, 0.36, 0.051, P1.nightBlue);
  G.box(0.5, 0.02, 0.13, 0.25, wk.y, 0, P4.concreteD);
  for (let k = 0; k < 7; k++) G.box(0.014, 0.13 + (k % 2) * 0.04, 0.03, 0.035 + k * 0.072, wk.y + 0.02, 0.03, k % 2 ? P4.glulam : P4.glulamD);
  G.box(0.5, 0.012, 0.012, 0.25, wk.y + 0.12, 0.03, P4.glulamD);
  // la passerelle de lattes au dedans, ses consoles, son garde-corps de lisses
  G.box(0.5, 0.02, 0.16, 0.25, wk.y - 0.02, wk.z, P4.glulam);
  for (let k = 0; k < 5; k++) G.box(0.004, 0.021, 0.16, 0.05 + k * 0.1, wk.y - 0.02, wk.z, P4.glulamD);
  for (const x of [0.12, 0.38]) { G.box(0.03, 0.03, 0.12, x, wk.y - 0.05, wk.z + 0.02, P4.steel); G.box(0.012, 0.14, 0.012, x, wk.y, wk.z - 0.07, P4.steel); }
  for (const y of [0.585, 0.65]) G.box(0.5, 0.01, 0.01, 0.25, y, wk.z - 0.07, P4.steel);
  // au pied du dehors : les cordylines ; au dedans : l'escalier d'acier (est, nord) ou un banc de lattes et un lampadaire
  cordylines(G, 0.25, 0.15, 0.4, 401 + side);
  if (side === WALL_E || side === WALL_N) for (let k = 0; k < 5; k++) G.box(0.1, 0.012, 0.05, 0.32, 0.1 * (k + 1), wk.z - 0.24 + k * 0.05, P4.steel);
  else { G.box(0.2, 0.012, 0.06, 0.25, 0.06, -0.2, P4.glulam); for (const s of [-1, 1]) G.box(0.012, 0.06, 0.05, 0.25 + s * 0.08, 0, -0.2, P4.steel); modernLamp(G, 0.42, -0.22, 0.3); }
}

/** Nœud du Moderne : un pilier de béton et son lampadaire en ligne droite ; aux bouts et aux angles, une tour ronde de béton dans ses côtes de bois dressées, le toit en coque, le projecteur, la sentinelle, le drapeau */
function node4(G: Fr, k: NodeKind, S: Sway) {
  if (k === 'straight') {
    G.box(0.24, 0.08, 0.26, 0, 0, 0, P0.basalt);
    G.box(0.18, 0.62, 0.2, 0, 0.08, 0, P4.concrete);
    tapaPanel(G, 0, 0.3, 0.102, 0.16, 0.12);
    G.box(0.22, 0.02, 0.24, 0, 0.7, 0, P4.concreteD);
    modernLamp(G.sub(0, 0.72, 0), 0, 0, 0.14);
    return;
  }
  const r = 0.17;
  G.cyl(r + 0.04, r + 0.05, 0.08, 10, 0, 0, 0, P0.basalt);
  G.cyl(r, r, 0.82, 10, 0, 0.08, 0, P4.concrete);
  G.cyl(r + 0.004, r + 0.004, 0.05, 10, 0, 0.44, 0, P1.nightBlue); tapaRing(G, 0, 0.62, 0, r + 0.002, 14, 0.016);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; G.box(0.06, 0.016, 0.01, Math.sin(a) * (r + 0.002), 0.3, Math.cos(a) * (r + 0.002), 0x1a1a1e, a); }
  staves(G, 0, 0, r + 0.05, 1.08, 0, PI * 2 * (9 / 10), 10, P4.glulam, false);
  // la plate-forme, sa lisse, le toit en coque sur quatre poteaux, le projecteur, la sentinelle, le drapeau
  G.cyl(r + 0.05, r + 0.05, 0.03, 10, 0, 0.9, 0, P4.concreteD);
  G.add(new THREE.TorusGeometry(r + 0.04, 0.004, 3, 10).rotateX(PI / 2), 0, 1.0, 0, P4.steel);
  for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) G.box(0.016, 0.22, 0.016, x, 0.93, z, P4.glulamD);
  hullRoof(G, 0, 1.15, 0, 0.0, 0.22, 0.12, P4.glulam, P4.glulamD);
  G.box(0.03, 0.05, 0.03, 0, 0.93, 0.12, P4.steel); G.add(new THREE.BoxGeometry(0.1, 0.07, 0.06), 0, 1.0, 0.14, P4.steel, 0, false, 0, 0.5); G.add(new THREE.BoxGeometry(0.08, 0.05, 0.01), 0, 0.99, 0.175, 0xfff0b0, 0, true, 0, 0.5);
  G.fig(0.08, 0.06, P1.nightBlue, 0.4, false, 'idle', 0.93);
  steelFlag(G, S, -0.14, 0.93, -0.1, 0.4);
}

/** Porte du Moderne : deux piles de béton à motifs de tapa et lames dressées, la passerelle de lattes sous un toit en coque (WALK : 1,01), les battants de lattes ouverts, la guérite au toit papillon, les plots */
function gate4(G: Fr, S: Sway) {
  const top = WALK[4].gate;
  for (const s of [-1, 1]) {
    G.box(0.24, 0.08, 0.26, s * 0.4, 0, 0, P0.basalt);
    G.box(0.2, top - 0.1, 0.22, s * 0.4, 0.08, 0, P4.concrete);
    tapaPanel(G, s * 0.4, 0.3, 0.112, 0.18, 0.18);
    G.box(0.204, 0.03, 0.224, s * 0.4, 0.6, 0, P1.nightBlue);
    fins(G, s * 0.4, 0.66, 0.12, 0.18, 0.24, 5);
    G.box(0.02, 0.02, 0.012, s * 0.32, 0.5, 0.12, 0x5ae08a, 0, true);
  }
  // le linteau de béton, la passerelle de lattes, ses lisses, le toit en coque sur poteaux, la sentinelle, le drapeau
  G.box(0.6, 0.1, 0.22, 0, top - 0.12, 0, P4.concrete);
  tapa(G, 0, top - 0.08, 0.112, 0.58, 0.04);
  G.box(1.0, 0.02, 0.3, 0, top - 0.02, 0, P4.glulam);
  for (const z of [-0.14, 0.14]) G.box(0.96, 0.01, 0.01, 0, top + 0.1, z, P4.steel);
  for (const [x, z] of [[-0.44, -0.12], [0.44, -0.12], [-0.44, 0.12], [0.44, 0.12]]) G.box(0.018, 0.22, 0.018, x, top, z, P4.glulamD);
  hullRoof(G, 0, top + 0.22, 0, 0.6, 0.2, 0.1, P4.glulam, P4.glulamD);
  G.fig(0.14, 0.04, P1.nightBlue, 0.3, false, 'idle', top);
  steelFlag(G, S, -0.3, top, -0.1, 0.44);
  // les battants de lattes de bois lamellé, ouverts vers le dedans
  for (const s of [-1, 1]) leaf(G, s, 0.27, 0.03, (L) => {
    L.box(0.27, 0.62, 0.02, 0, 0, 0, P4.steel);
    for (let i = 0; i < 6; i++) L.box(0.03, 0.6, 0.026, -0.11 + i * 0.044, 0.01, 0, i % 2 ? P4.glulam : P4.glulamD);
  });
  // la guérite vitrée au toit papillon, les plots, le dallage
  G.box(0.15, 0.24, 0.14, -0.41, 0, 0.32, P4.concrete);
  G.box(0.12, 0.08, 0.006, -0.41, 0.12, 0.392, P4.glass, 0, true);
  butterfly(G, -0.41, 0.25, 0.32, 0.2, 0.18, 0.03);
  for (const [x, z] of [[-0.28, 0.24], [0.28, 0.24], [0.28, -0.24], [-0.28, -0.24]]) { G.cyl(0.02, 0.022, 0.08, 6, x, 0, z, P4.concrete); G.cyl(0.021, 0.021, 0.014, 6, x, 0.05, z, P1.nightBlue); }
  G.box(0.56, 0.006, 0.6, 0, 0, 0, P4.concreteD);
}

// ---------- La sculpture du Moderne (statue) ----------

/** Moderne : la grande sculpture de bois lamellé et de basalte, une proue de pirogue stylisée qui se relève comme une vague, sur son socle de béton à frise de tapa, le bassin, les bancs, les promeneurs */
function statue4(F: Fr, v: number) {
  const seed = 15000 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.box(0.76, 0.006, 0.76, 0, 0.012, 0, CONC);
  for (let k = 0; k < 6; k++) F.box(0.004, 0.002, 0.76, -0.3 + k * 0.12, 0.018, 0, dark(CONC, 0.86));
  // le bassin bas devant, son eau
  F.box(0.5, 0.03, 0.16, 0, 0.012, 0.22, P0.basalt); F.box(0.46, 0.006, 0.12, 0, 0.04, 0.22, WATER);
  // le socle de béton blanc, sa frise de tapa, la plaque
  F.box(0.4, 0.14, 0.28, 0, 0.018, -0.08, P4.concrete);
  tapa(F, 0, 0.1, 0.062, 0.38, 0.03);
  F.box(0.12, 0.04, 0.004, 0, 0.04, 0.062, P4.steel);
  // la proue : la quille de basalte, puis les lattes de bois lamellé qui montent en courbe et se recourbent en crête
  F.add(new THREE.CapsuleGeometry(0.04, 0.26, 2, 6).rotateX(PI / 2).scale(1, 0.6, 1), 0, 0.18, -0.08, P0.basalt);
  const pts: V3[] = [[0, 0.18, 0.06], [0, 0.32, 0.12], [0, 0.48, 0.12], [0, 0.62, 0.06], [0, 0.72, -0.04], [0, 0.74, -0.14], [0, 0.68, -0.2]];
  for (const dx of [-0.045, -0.015, 0.015, 0.045]) for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], k = Math.abs(dx) > 0.03 ? 0.92 : 1;
    pole(F, [dx, a[1] * k + 0.0, a[2] - 0.08], [dx, b[1] * k, b[2] - 0.08], 0.012, (i + (dx > 0 ? 1 : 0)) % 2 ? P4.glulam : P4.glulamD);
  }
  for (let i = 1; i < pts.length - 1; i += 2) F.rod(0.006, 0.11, 0, pts[i][1], pts[i][2] - 0.08, P2.lashBlack);
  F.add(new THREE.TorusGeometry(0.06, 0.006, 3, 10), 0, 0.74, -0.22, P4.steel);
  // les bancs, les lampadaires, les promeneurs, l'enfant, les cordylines, le cocotier
  for (const x of [-0.32, 0.32]) { seat(F, x, 0.38, PI, P4.glulam, 0.18); modernLamp(F, x * 1.3, 0.18, 0.34); }
  F.fig(-0.32, 0.4, cloth(4, 1), PI, true); F.fig(0.16, 0.4, cloth(4, 4), PI * 0.9); kid(F, 0.24, 0.34, cloth(4, 2), 2.6, 'cheer');
  cordylines(F, -0.34, -0.38, 0.24, seed); flowerBed(F, 0.34, -0.36, 0.16, 0.14, seed);
  palm(F, 0.4, -0.12, 0.56);
}

// ---------- L'aiguillage de la vague ----------

RAMP[4] = { arm: arm4, node: node4, gate: gate4, jamb: P4.concreteD, lintel: P1.nightBlue, deck: P4.glulam, rail: P4.steel, glow: false };

const DRAW: Partial<Record<KindId, Partial<Record<number, (F: Fr, o: ModelOpts) => void>>>> = {
  wall: { 4: (F, o) => rampWall(F.p, o.mask ?? 0, 4) },
  gate: { 4: (F, o) => rampGate(F.p, o.mask ?? 0, 4) },
  statue: { 4: (F, o) => statue4(F, o.v % 3) },
};

/** La taille pour laquelle chaque sorte est dessinée (une ancienne restée plus petite garde le modèle commun recoloré) */
const SIZE: Partial<Record<KindId, number>> = {
  wall: 1, gate: 1, statue: 1,
};

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const d = DRAW[kind]?.[age];
  if (!d || size !== SIZE[kind]) return false;
  d(F, o);
  return true;
}
