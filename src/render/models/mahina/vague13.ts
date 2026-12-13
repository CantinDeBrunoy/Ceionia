import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_FLAG } from '../../teamPaint';
import { WALL_E, WALL_N } from '../../hellBase';
import { WALK, type NodeKind } from '../../ramparts';
import { Fr, K, LEAF, P0, P1, P2, P3, P4, P5, WATER, bush, carvedPost, cloth, dark, hullRoof, ironRoof, nacreShell, shell, solarSail, stadium, stilts, tapa, taroPatch, torch, vaa } from './kit';
import { bench, bike, car, canoeOnTrestles, clothesLine, coralGarden, dog, flowerBed, gourds, hen, kavaBowl, kid, pig, rolledMats, shellLamp, stonePath, surfboards } from './vie';
import { PA, doubleCanoe, palisade, pataka, terrace, whare } from './pa';
import { spar } from '../civShips';
import { bollard, gull, headland, pile, quayGround } from './vague4';
import {
  BARS, GRASS, LEAF2, OIL, RAMP, type Sway, banner, barrel, bigSail, butterfly, chimney, crate, dronePad, flag, gasLamp, leaf, lightPost, limeBlock, limeWall,
  modernLamp, palm, plumeria, pole, rampGate, rampWall, sacks, seat, shadeSail, sign, slatRoof, starRing, stool, treeFern, vault,
} from './vague10';

/**
 * Vague 13 des Mahina : « le commun encore recoloré » (décision de l'auteur du 11 déc. 2026 : on le redessine avant d'ouvrir
 * le peuple). Ce qui gardait, recoloré, le dessin européen faute d'être jugé criard : l'usine automobile et la raffinerie
 * (âges 3 à 5), la concorde (2 à 5), la mine du Médiéval, le port, le phare et les remparts du Moderne, la tour de
 * l'ambassade (4), la caserne du Futuriste, le refuge et le château d'eau (4 et 5), la statue du Moderne. Mêmes emprises,
 * mêmes raccords (le port garde le plan de la vague 4, les remparts ceux de `ramparts.ts`), seuls les dessins changent.
 * Le Moderne : béton blanc, côtes de bois lamellé dressées (Tjibaou), toits en coque, brise-soleil, grands motifs de tapa.
 * Le Futuriste : nacre, verre perle, voiles, néon violet, jamais la pile de coques de la maison. Origine au centre du lot,
 * façade vers +z. Paires et noms : `src/civ-mahina/vague13.ts`
 */

type V3 = [number, number, number];
const PI = Math.PI;
const CONC = 0xd8d4cc, DIRT = 0xc8b898, TIRE = 0x26241f, ALGAE_GLOW = 0x8ad070;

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

/** Bande de vitres bleu de nuit qui luit et sa traverse d'acier (le long de x, face +z) */
export function glassBand(F: Fr, u: number, v: number, w: number, len: number, h: number, ry = 0, mull = true) {
  const G = F.sub(u, v, w, ry);
  G.box(len, h, 0.008, 0, 0, 0, P4.glass, 0, true);
  G.box(len + 0.01, 0.01, 0.014, 0, h, 0, P4.steel);
  if (mull) for (let k = 1; k < Math.round(len / 0.12); k++) G.box(0.006, h, 0.012, -len / 2 + k * 0.12, 0, 0, P4.steel);
}

/** Panneaux solaires du kit, posés dans le repère */
function solarAt(F: Fr, u: number, v: number, w: number, n: number, wd = 0.14, d = 0.1) { const [x, z] = F.at(u, w); K.solar(F.p, x, F.y + v, z, n, wd, d); }

/** Corps de béton blanc du Moderne sur son socle de basalte : bandeau du pied, bandes de vitres, frise de tapa sous l'acrotère. Rend le repère du dessus */
export function concreteBlock(F: Fr, u: number, w: number, wd: number, d: number, h: number, o: { floors?: number; frieze?: boolean; door?: number; side?: boolean } = {}) {
  const G = F.sub(u, 0, w), fl = o.floors ?? 1, fh = h / fl;
  G.box(wd + 0.04, 0.04, d + 0.04, 0, 0, 0, P0.basalt);
  G.box(wd, h, d, 0, 0.04, 0, P4.concrete);
  for (let f = 0; f < fl; f++) {
    glassBand(G, 0, 0.04 + f * fh + fh * 0.3, d / 2 + 0.002, wd - 0.08, fh * 0.42);
    if (o.side) for (const s of [-1, 1]) glassBand(G.sub(0, 0, 0, s * PI / 2), 0, 0.04 + f * fh + fh * 0.3, wd / 2 + 0.002, d - 0.08, fh * 0.42);
    if (f) G.box(wd + 0.012, 0.014, d + 0.012, 0, 0.04 + f * fh, 0, P4.concreteD);
  }
  if (o.frieze !== false) tapa(G, 0, 0.04 + h - 0.045, d / 2 + 0.004, wd - 0.03, 0.03);
  G.box(wd + 0.016, 0.02, d + 0.016, 0, 0.04 + h, 0, P4.concreteD);
  if (o.door !== undefined) { G.box(0.12, 0.17, 0.012, o.door, 0.04, d / 2 + 0.006, P4.glass, 0, true); G.box(0.16, 0.012, 0.05, o.door, 0.21, d / 2 + 0.025, P4.glulamD); }
  return G.sub(0, 0.04 + h + 0.02, 0);
}

/** Mât d'acier et drapeau de l'île qui ondule (remparts et ambassade du Moderne) */
function steelFlag(G: Fr, S: Sway | null, x: number, y: number, z: number, h: number, c = TEAM_FLAG) {
  G.cyl(0.006, 0.009, h, 4, x, y, z, P4.steel);
  G.sphere(0.012, x, y + h + 0.006, z, P4.steel);
  if (S) { S([x, y + h - 0.02, z], [0, 1, 0], 0.35, 0.9).box(0.16, 0.09, 0.005, 0.09, -0.09, 0, c); return; }
  const [px, pz] = G.at(x, z), sw = K.sway([px, G.y + y + h - 0.02, pz], [0, 1, 0], 0.4, 0.8);
  sw.box(0.16, 0.09, 0.005, 0.09, -0.09, 0, c);
}

/** Taches d'huile sombres sur le sol d'une cour (jamais un disque plein) */
function oilStains(F: Fr, seed: number, n: number, half: number, y = 0.019) {
  for (let i = 0; i < n; i++) { const h = (k: number) => hash2(i, k, seed); F.add(new THREE.CircleGeometry(0.03 + h(1) * 0.04, 6).rotateX(-PI / 2).scale(1.4, 1, 0.8), (h(2) * 2 - 1) * half, y, (h(3) * 2 - 1) * half * 0.5 + half * 0.4, 0x5a4e40, h(4) * 3); }
}

/** Pile de pneus */
export function tires(F: Fr, u: number, w: number, n = 3) {
  for (let k = 0; k < n; k++) F.add(new THREE.TorusGeometry(0.026, 0.011, 4, 8).rotateX(PI / 2), u, 0.012 + k * 0.022, w, TIRE);
}

/** Conteneur de tôle à nervures (le long de x), ses portes au bout */
export function container(F: Fr, u: number, v: number, w: number, c: number, ry = 0, len = 0.26) {
  const G = F.sub(u, v, w, ry);
  G.box(len, 0.1, 0.1, 0, 0, 0, c);
  G.box(len + 0.004, 0.012, 0.104, 0, 0.07, 0, dark(c, 0.8));
  G.add(new THREE.PlaneGeometry(0.09, 0.09).rotateY(PI / 2), len / 2 + 0.002, 0.05, 0, dark(c, 0.7));
}

/** Citerne ronde peinte, ses cerclages, son toit en cône bas, l'échelle (Industriel, Moderne) */
function tank(F: Fr, u: number, w: number, r: number, h: number, c: number, ring = dark(c, 0.7), roof = dark(c, 0.9)) {
  F.cyl(r, r, h, 12, u, 0, w, c);
  for (const f of [0.33, 0.66]) F.cyl(r + 0.004, r + 0.004, 0.01, 12, u, h * f, w, ring);
  F.add(new THREE.ConeGeometry(r + 0.01, r * 0.35, 12).translate(0, r * 0.175, 0), u, h, w, roof);
  for (let k = 0; k < 3; k++) F.box(0.004, 0.004, 0.03, u + r + 0.012, 0.06 + (k * h) / 3, w, BARS);
  for (const s of [-1, 1]) F.box(0.004, h, 0.004, u + r + 0.012, 0, w + s * 0.014, BARS);
}

/** Voie ferrée légère le long de x : deux rails, des traverses espacées */
function track(F: Fr, x0: number, x1: number, w: number) {
  const len = x1 - x0, u = (x0 + x1) / 2;
  for (let k = 0; k <= Math.round(len / 0.14); k++) F.box(0.02, 0.008, 0.1, x0 + k * 0.14, 0.012, w, P0.postD);
  for (const s of [-1, 1]) F.box(len, 0.01, 0.008, u, 0.02, w + s * 0.035, P3.iron);
}

/** Dents de tapa peintes en ceinture autour d'un fût rond de rayon r */
function tapaRing(F: Fr, u: number, v: number, w: number, r: number, n = 16, s = 0.014) {
  F.cyl(r + 0.002, r + 0.002, s * 2.2, n, u, v - s * 1.1, w, P0.tapa);
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; F.add(new THREE.CircleGeometry(s, 3).rotateZ(k % 2 ? PI / 2 : -PI / 2).rotateY(a), u + Math.sin(a) * (r + 0.004), v, w + Math.cos(a) * (r + 0.004), k % 2 ? P0.tapaBrown : P0.tapaBlack); }
}

/** Voiture volante du Futuriste : coque nacrée en goutte, verrière perle, quatre rotors carénés au liseré de néon */
function skyCar(F: Fr, u: number, v: number, w: number, ry: number, c: number) {
  const G = F.sub(u, v, w, ry);
  G.add(new THREE.CapsuleGeometry(0.035, 0.09, 1, 6).rotateZ(PI / 2).scale(1, 0.62, 1), 0, 0.03, 0, c);
  G.add(new THREE.SphereGeometry(0.03, 5, 2, 0, PI * 2, 0, PI / 2).scale(1.4, 0.8, 0.9), 0.012, 0.046, 0, P5.pearlGlass);
  G.box(0.03, 0.006, 0.07, -0.05, 0.03, 0, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) G.add(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 6, 1, true), s * 0.065, 0.035, t * 0.055, P5.shellD);
  for (const t of [-1, 1]) G.box(0.15, 0.004, 0.006, 0, 0.026, t * 0.055, P5.neon, 0, 'neon');
}

/** Un coup de rivière qui tombe d'une falaise de basalte dans sa vasque (les refuges), et ses rochers */
function cascade(F: Fr, u: number, w: number, h: number, seed: number) {
  // la falaise : des blocs de basalte entassés, plus petits en haut, la mousse et les fougères dans les creux
  for (let i = 0; i < 9; i++) {
    const t = (k: number) => hash2(i, k, seed), row = i < 4 ? 0 : i < 7 ? 1 : 2, s = 0.17 - row * 0.035 + t(1) * 0.04;
    const x = u + (row === 0 ? -0.24 + (i % 4) * 0.16 : row === 1 ? -0.16 + ((i - 4) % 3) * 0.16 : -0.08 + ((i - 7) % 2) * 0.16);
    F.add(new THREE.DodecahedronGeometry(s, 0).scale(1, 1.3, 0.8), x, s * 0.9 + row * h * 0.34, w - 0.02 - row * 0.02, t(4) > 0.45 ? P0.basalt : P0.basaltL, t(5) * 3);
  }
  for (let i = 0; i < 4; i++) F.sphere(0.04, u - 0.2 + i * 0.13, h * (0.45 + (i % 2) * 0.35), w + 0.06, i % 2 ? LEAF2 : LEAF, 0.6);
  F.box(0.08, h - 0.04, 0.012, u, 0.05, w + 0.13, 0xcfe4ec, 0, true);
  F.box(0.05, h * 0.6, 0.014, u + 0.012, 0.05, w + 0.132, 0xf4f8fa, 0, true);
  F.cyl(0.26, 0.28, 0.04, 10, u, 0.012, w + 0.3, P0.basaltL); F.cyl(0.23, 0.23, 0.006, 10, u, 0.05, w + 0.3, WATER);
  for (let i = 0; i < 4; i++) F.sphere(0.024, u - 0.06 + i * 0.04, 0.055, w + 0.15, 0xf4f8fa, 0.5);
}

/** Haie de cordylines rouges et vertes au pied d'un mur (une rangée de touffes) */
function cordylines(F: Fr, u: number, w: number, len: number, seed: number, ry = 0) {
  const G = F.sub(u, 0, w, ry), n = Math.max(2, Math.round(len / 0.07));
  for (let k = 0; k < n; k++) { const x = -len / 2 + ((k + 0.5) * len) / n, h = 0.07 + hash2(k, 1, seed) * 0.05; G.add(new THREE.ConeGeometry(0.03, h, 4, 1, true).rotateX(PI).translate(0, h / 2, 0), x, 0, 0, k % 2 ? 0x8a2a3a : LEAF2, k); }
}

/** Claie du pā : plancher sur quatre poteaux, nattes et paniers rangés dessous, petit toit de palmes en appentis */
function granaryRack(F: Fr, u: number, w: number) {
  const G = F.sub(u, 0, w);
  for (const [a, b] of [[-0.08, -0.05], [0.08, -0.05], [-0.08, 0.05], [0.08, 0.05]]) G.box(0.016, 0.2, 0.016, a, 0, b, P0.postD);
  G.box(0.2, 0.012, 0.14, 0, 0.1, 0, PA.plank);
  G.add(new THREE.BoxGeometry(0.24, 0.012, 0.18), 0, 0.22, 0, P0.thatch, 0, false, 0.25);
  rolledMats(G, -0.02, 0.0, 0, 2); gourds(G.sub(0, 0.112, 0), 0.04, 0, 2, 3);
}

// ---------- L'usine automobile (carworks) ----------

/** Industriel : l'atelier des automobiles, longue halle de chaux sous un toit de tôle rouille arrondi, grandes portes peintes ouvertes, la forge au toit vert, la cour de corail et les voitures de l'époque, la pompe à essence */
function carworks3(F: Fr, v: number) {
  const seed = 13300 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.76, 0.006, 0.9, 0, 0.012, 0.42, DIRT);
  for (let k = 0; k < 8; k++) F.box(1.7, 0.002, 0.004, 0, 0.018, 0.0 + k * 0.11, dark(DIRT, 0.88));
  // la halle : chaux sur basalte, fenêtres à volets bleus, frise de tapa, toit de tôle arrondi aux deux bouts
  const T = limeBlock(F, -0.2, -0.5, 1.34, 0.66, 0.4, { shutter: P3.paintBlue, wins: [-0.56, -0.42, 0.42, 0.56], side: 1 });
  oilStains(F, seed, 5, 0.8);
  ironRoof(T, 0.56, 0.42, 0.32, P3.paintRust);
  // les lanterneaux vitrés du faîte, pour la lumière de l'atelier
  for (const x of [-0.3, 0, 0.3]) { T.box(0.12, 0.05, 0.1, x, 0.27, 0, P3.lime); T.box(0.1, 0.035, 0.104, x, 0.275, 0, P3.win, 0, true); T.box(0.14, 0.01, 0.12, x, 0.32, 0, P3.iron); }
  // les deux grandes portes ouvertes sur l'atelier sombre, leurs battants peints rabattus, la voiture qu'on monte dedans
  for (const x of [-0.42, 0.02]) {
    F.box(0.3, 0.3, 0.012, x, 0.05, -0.164, 0x2a2622);
    for (const s of [-1, 1]) { F.box(0.15, 0.3, 0.014, x + s * 0.23, 0.05, -0.158, P3.paintGreen); F.box(0.15, 0.02, 0.016, x + s * 0.23, 0.2, -0.157, P3.lime); F.add(new THREE.BoxGeometry(0.2, 0.016, 0.016).rotateZ(s * 1.0), x + s * 0.23, 0.2, -0.156, P3.lime); }
    F.box(0.34, 0.03, 0.02, x, 0.36, -0.162, P3.limeD);
  }
  car(F, -0.42, -0.26, 0.2, P3.paintBlue);
  F.fig(-0.3, -0.22, cloth(3, 3), -2.2); F.fig(-0.52, -0.3, cloth(3, 1), 1.0, true);
  sign(F, -0.2, 0.34, -0.15, 0.4, P3.paintBlue);
  // la forge et la peinture, à droite : chaux, toit de tôle verte, cheminée qui fume, l'appentis des pneus
  const R = limeBlock(F, 0.66, -0.52, 0.5, 0.56, 0.3, { shutter: P3.paintGreen, wins: [-0.12, 0.12], door: 0 });
  ironRoof(R, 0.1, 0.34, 0.24, P3.paintGreen);
  chimney(F, 0.82, 0.5, -0.62, 0.22, 1);
  for (const x of [0.46, 0.86]) F.box(0.018, 0.22, 0.018, x, 0.012, -0.12, P0.post);
  F.add(new THREE.BoxGeometry(0.46, 0.01, 0.2).translate(0, 0, 0.1), 0.66, 0.24, -0.24, P3.ironRust, 0, false, 0, 0.25);
  tires(F, 0.5, -0.16, 4); tires(F, 0.8, -0.18, 2);
  // la cour : voitures neuves alignées, l'une le capot ouvert, le mécanicien couché dessous, les outils
  car(F, -0.36, 0.32, PI / 2, P3.paintRust); car(F, 0.02, 0.34, PI / 2, 0xe8dcc0);
  F.box(0.1, 0.004, 0.06, 0.02, 0.1, 0.25, 0xe8dcc0, 0, false, 0.9);
  F.fig(0.12, 0.38, cloth(3, 0), 1.6, true); F.fig(0.36, 0.2, cloth(3, 2), -2.4);
  crate(F, 0.32, 0.48, 0.07); crate(F, 0.4, 0.5, 0.05, 0.4);
  for (const [x, z] of [[-0.86, -0.06], [-0.8, -0.04], [-0.84, 0.04]] as number[][]) barrel(F, x, z, P3.paintRust);
  // la pompe à essence rouge, son globe, le client qui fait le plein
  F.box(0.06, 0.18, 0.05, 0.62, 0.012, 0.3, P3.paintRust); F.sphere(0.026, 0.62, 0.22, 0.3, 0xfff0d8, 1); F.box(0.07, 0.01, 0.06, 0.62, 0.19, 0.3, P3.lime);
  pole(F, [0.6, 0.12, 0.33], [0.54, 0.08, 0.42], 0.004, BARS, 3);
  car(F, 0.48, 0.5, -0.4, P3.paintGreen); F.fig(0.6, 0.44, cloth(3, 4), -1.2);
  // le mur bas de chaux et son portail, les réverbères, les cocotiers, le frangipanier, les passants, le chien
  limeWall(F, [-0.94, 0.94], [-0.3, 0.94], 0.08); limeWall(F, [0.3, 0.94], [0.94, 0.94], 0.08);
  for (const x of [-0.3, 0.3]) gasLamp(F, x, 0.84, 0.32);
  palm(F, -0.88, 0.62, 0.64); palm(F, 0.9, 0.12, 0.58);
  bush(F, -0.88, -0.86, 1.1, 0xf4f0e8); bush(F, 0.12, -0.86, 0.9, 0xd8484a);
  F.fig(-0.1, 0.78, cloth(3, 1), 0.4); kid(F, 0.05, 0.72, cloth(3, 2), 2.4, 'cheer');
  hen(F, -0.16, 0.66, 1.2); hen(F, -0.6, 0.62, 2.6, 0xe8e0d0);
}

/** Moderne : la halle de béton blanc sous un grand toit en coque de bois lamellé, son mur de tapa, le pavillon d'exposition vitré dans ses côtes dressées, le parking sous les lattes et ses panneaux, la piste d'essai */
function carworks4(F: Fr, v: number) {
  const seed = 13400 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.8, 0.006, 1.0, 0, 0.012, 0.2, CONC);
  for (let k = 0; k < 6; k++) F.box(0.004, 0.002, 1.0, -0.75 + k * 0.3, 0.018, 0.2, dark(CONC, 0.86));
  // la halle : béton, bandes de vitres, grand motif de tapa sur le pignon, toit en coque de lattes
  const T = concreteBlock(F, -0.3, -0.52, 1.2, 0.68, 0.36, { door: 0.42 });
  hullRoof(T, 0, 0, 0, 0.62, 0.42, 0.26, P4.glulam, P4.glulamD);
  for (let k = 0; k < 7; k++) T.add(new THREE.TorusGeometry(0.4, 0.006, 3, 8, PI).scale(1, 0.62, 1).rotateY(PI / 2), -0.36 + k * 0.12, 0.005, 0, P4.glulamD);
  tapaPanel(F, -0.9 - 0.012, 0.12, -0.52, 0.5, 0.22, -PI / 2);
  // les portes roulantes de la chaîne, rayées, et la voiture qui sort
  for (const x of [-0.66, -0.3]) { F.box(0.26, 0.22, 0.012, x, 0.04, -0.174, P4.steel); for (let k = 0; k < 6; k++) F.box(0.26, 0.004, 0.014, x, 0.06 + k * 0.035, -0.172, dark(P4.steel, 0.78)); F.box(0.3, 0.016, 0.06, x, 0.26, -0.16, P1.nightBlue); }
  car(F, -0.3, -0.04, 0.1, 0xf4f0e8); F.fig(-0.16, -0.06, cloth(4, 5), -2.2);
  // le pavillon d'exposition : verre rond, côtes de bois lamellé dressées tout autour, la voiture sur son plateau
  const X = 0.56, Z = -0.4;
  F.cyl(0.26, 0.28, 0.03, 12, X, 0.012, Z, P0.basalt);
  F.cyl(0.22, 0.22, 0.2, 12, X, 0.04, Z, P4.glass, true);
  F.cyl(0.24, 0.24, 0.02, 12, X, 0.24, Z, P4.concreteD);
  staves(F, X, Z, 0.26, 0.62, -PI * 0.85, PI * 0.35, 9);
  F.cyl(0.1, 0.1, 0.012, 10, X, 0.042, Z, P4.steel); car(F.sub(0, 0.04, 0), X, Z, 0.8, 0xe0a03a);
  // le parking sous les lattes, ses panneaux solaires, les voitures neuves
  slatRoof(F, 0.42, 0.26, 0.34, 0.9, 0.38, 0.06);
  for (const x of [0.02, 0.42, 0.82]) for (const z of [0.18, 0.5]) F.box(0.02, 0.26, 0.02, x, 0.012, z, P4.glulamD);
  solarAt(F, 0.42, 0.33, 0.34, 4, 0.18, 0.12);
  for (const [x, c] of [[0.12, P1.nightBlue], [0.72, P3.paintGreen]] as number[][]) car(F, x, 0.34, PI / 2, c);
  F.fig(0.42, 0.3, cloth(4, 4), PI / 2);
  // la piste d'essai en anneau, sa voiture qui roule, la tribune du contremaître
  const pts = stadium(0.7, 0.16, 6);
  for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length]; if (i % 2 === 0) F.box(Math.hypot(c - a, d - b), 0.002, 0.012, (a + c) / 2 - 0.42, 0.02, (b + d) / 2 + 0.74, P0.tapa, Math.atan2(-(d - b), c - a)); }
  car(F, -0.1, 0.6, 0, P3.paintRust);
  F.fig(-0.6, 0.56, cloth(4, 1), 0.4); F.fig(-0.66, 0.6, cloth(4, 0), 0.1);
  // les lampadaires, les cocotiers, les massifs de cordylines, la clôture de lattes, le drapeau, les ouvriers à vélo
  for (const x of [-0.9, 0.0, 0.9]) modernLamp(F, x, 0.92, 0.34);
  palm(F, -0.92, 0.3, 0.66); palm(F, 0.92, -0.9, 0.6); palm(F, 0.12, -0.92, 0.56);
  cordylines(F, -0.5, 0.95, 0.8, seed); cordylines(F, 0.55, 0.95, 0.7, seed + 1);
  bush(F, 0.82, 0.86, 1, 0xf4f0e8);
  flag(F, -0.88, -0.02, 0.66, P4.steel);
  F.fig(0.22, 0.74, cloth(4, 2), 2.6); kid(F, 0.7, 0.78, cloth(4, 3), -2.0, 'cheer');
}

/** Futuriste : l'usine des voitures volantes, la voûte tressée de la chaîne, la coque nacrée des bureaux sur pilotis, l'aire d'envol cerclée de néon et ses voitures qui montent, la grande voile */
function carworks5(F: Fr, v: number) {
  const seed = 13500 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P5.shellD);
  for (let k = 0; k < 7; k++) F.box(1.9, 0.002, 0.006, 0, 0.014, -0.8 + k * 0.26, dark(P5.shellD, 0.92));
  // la voûte de la chaîne, son portail de lumière, les capsules qui en sortent
  vault(F, -0.36, -0.5, 1.0, 0.36, 0.44);
  F.box(0.04, 0.3, 0.5, -0.88, 0.012, -0.5, P5.pearlGlass, 0, true);
  F.box(0.3, 0.24, 0.012, -0.36, 0.012, -0.14, P5.neon2, 0, true);
  for (const x of [-0.6, -0.12]) { F.box(0.1, 0.02, 0.3, x, 0.012, -0.5, P5.shell); }
  skyCar(F, -0.36, 0.03, -0.06, 0.2, P5.shell);
  F.fig(-0.2, -0.04, cloth(5, 1), -2.0); F.fig(-0.56, -0.02, cloth(5, 3), 1.4);
  // les bureaux : coque nacrée sur pilotis, sa passerelle, son jardin d'algues
  stilts(F, 0.58, -0.56, 0.3, 0.2, 0.14, P5.shellD, 0.012);
  nacreShell(F, 0.58, 0.14, -0.56, 0.3, 0.24, 0.26);
  F.box(0.12, 0.014, 0.34, 0.58, 0.13, -0.2, P5.weave);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) F.sphere(0.022, 0.38 + k * 0.1, 0.03 + r * 0.02, -0.9 + r * 0.05, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7);
  // l'aire d'envol, ses voitures qui montent dans l'anneau d'étoiles
  dronePad(F, 0.42, 0.42, 0.34, [], P1.nightBlue);
  skyCar(F, 0.36, 0.05, 0.4, -0.6, 0xe0a03a);
  skyCar(F, 0.5, 0.44, 0.48, 0.4, P1.nightBlue); starRing(F, 0.5, 0.42, 0.48, 0.12, 0.004);
  skyCar(F, 0.2, 0.8, 0.2, 1.2, 0xd8786c);
  skyCar(F, -0.4, 0.62, 0.5, 2.2, P5.shell);
  F.fig(0.16, 0.5, cloth(5, 2), 0.8); F.fig(0.62, 0.7, cloth(5, 4), -2.6); F.fig(-0.5, 0.3, cloth(5, 0), PI); kid(F, -0.62, 0.36, cloth(5, 3), 2.8, 'cheer');
  // les berceaux de recharge où attendent les voitures finies, leurs bornes de lumière
  for (let k = 0; k < 3; k++) {
    const x = -0.68 + k * 0.2, z = 0.16;
    F.cyl(0.08, 0.09, 0.02, 8, x, 0.012, z, P5.shell); F.add(new THREE.TorusGeometry(0.08, 0.004, 3, 10).rotateX(PI / 2), x, 0.034, z, P5.neon, 0, 'neon');
    skyCar(F, x, 0.03, z, PI / 2, [P5.shell, 0xd8786c, P5.weave][k]);
    F.box(0.016, 0.12, 0.016, x + 0.08, 0.012, z - 0.06, P5.shellD); F.box(0.022, 0.022, 0.006, x + 0.08, 0.1, z - 0.05, P5.neon2, 0, 'neon');
  }
  // le bras d'assemblage à la porte de la voûte : socle, deux segments, la pince qui luit
  const A = F.sub(-0.06, 0.012, -0.22);
  A.cyl(0.04, 0.05, 0.04, 8, 0, 0, 0, P1.nightBlue); pole(A, [0, 0.04, 0], [0.04, 0.22, 0.03], 0.016, P5.shell); A.sphere(0.022, 0.04, 0.22, 0.03, P1.nightBlue);
  pole(A, [0.04, 0.22, 0.03], [-0.1, 0.17, 0.12], 0.012, P5.shell); A.box(0.03, 0.02, 0.03, -0.1, 0.15, 0.12, P5.neon, 0, 'neon');
  // les gradins d'algues au bord gauche, la rigole de lumière qui les arrose
  for (let r = 0; r < 3; r++) { F.box(0.08, 0.03 + r * 0.025, 0.46, -0.93 + r * 0.0, 0.012, 0.12, r ? P5.shell : P5.weave); }
  for (let k = 0; k < 6; k++) F.sphere(0.024, -0.93, 0.07 + (k % 2) * 0.02, -0.08 + k * 0.08, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7);
  F.box(0.006, 0.004, 0.46, -0.885, 0.06, 0.12, P5.neon, 0, 'neon');
  // la grande voile en pince de crabe, la voile tendue sur le banc, les lanternes, les coraux, les gens
  bigSail(F, -0.82, 0.02, 0.6, 0.9, 0.5, 0.4);
  shadeSail(F, -0.36, 0.56, 0.4, 0.26, 0.24);
  seat(F, -0.36, 0.56, 0, P5.shell, 0.24); F.fig(-0.4, 0.54, cloth(5, 0), 0, true); F.fig(-0.3, 0.54, cloth(5, 2), 0, true);
  for (const [x, z] of [[-0.9, 0.9], [0.0, 0.92], [0.9, 0.0], [0.9, -0.9]] as number[][]) shellLamp(F, x, z, 0.3);
  coralGarden(F, 0.86, 0.86, 0.1, seed, 6); coralGarden(F, -0.06, -0.9, 0.08, seed + 1, 5);
  palm(F, 0.12, 0.88, 0.6); palm(F, -0.92, -0.06, 0.56);
  solarSail(F, 0.92, 0.012, -0.24, 0.42, -0.6);
}

// ---------- La raffinerie (refinery) ----------

/** Une colonne de distillation : fût de tôle, plates-formes cerclées, échelle, la ceinture de tapa peinte, le chapeau */
function column(F: Fr, u: number, w: number, r: number, h: number, c: number, tapaAt = 0.62) {
  F.cyl(r, r * 1.08, h, 10, u, 0, w, c);
  for (const f of [0.35, 0.7]) { F.cyl(r + 0.05, r + 0.05, 0.012, 10, u, h * f, w, dark(c, 0.7)); F.add(new THREE.TorusGeometry(r + 0.05, 0.003, 3, 10).rotateX(PI / 2), u, h * f + 0.06, w, BARS); }
  if (tapaAt) tapaRing(F, u, h * tapaAt + 0.03, w, r, 14, 0.016);
  for (const s of [-1, 1]) F.box(0.004, h, 0.004, u + r + 0.012, 0, w + s * 0.014, BARS);
  for (let k = 0; k < Math.round(h / 0.16); k++) F.box(0.004, 0.004, 0.03, u + r + 0.012, 0.06 + k * 0.16, w, BARS);
  F.add(new THREE.ConeGeometry(r * 1.05, r * 0.6, 10).translate(0, r * 0.3, 0), u, h, w, dark(c, 0.85));
}

/** Industriel : la raffinerie de chaux et de tôle peinte, ses colonnes ceinturées de tapa, ses citernes vertes et rouille, la haute cheminée de chaux, les wagons-citernes, les tonneaux, le mur et son portail */
function refinery3(F: Fr, v: number) {
  const seed = 13600 + v;
  F.box(2.96, 0.012, 2.96, 0, 0, 0, GRASS);
  F.box(2.7, 0.006, 2.5, 0, 0.012, -0.1, DIRT);
  oilStains(F, seed, 8, 1.2);
  // la maison des chaudières : chaux sur basalte, toit de tôle rouille arrondi, la haute cheminée de chaux à bandes de tapa
  const T = limeBlock(F, -0.8, -0.95, 0.9, 0.6, 0.38, { shutter: P3.paintGreen, wins: [-0.3, -0.15, 0.15, 0.3], side: 2, door: 0 });
  ironRoof(T, 0.3, 0.34, 0.26, P3.paintRust);
  F.box(0.2, 0.1, 0.2, -1.2, 0.012, -1.1, P0.basalt);
  F.add(new THREE.CylinderGeometry(0.06, 0.09, 1.5, 8).translate(0, 0.75, 0), -1.2, 0.11, -1.1, P3.lime);
  for (const y of [0.5, 1.0, 1.4]) F.cyl(0.08 - y * 0.018, 0.08 - y * 0.018, 0.04, 8, -1.2, 0.11 + y, -1.1, y === 1.0 ? P1.nightBlue : P3.limeD);
  tapaRing(F, -1.2, 0.11 + 1.2, -1.1, 0.065, 12, 0.012);
  F.smoke(-1.2, 1.66, -1.1, 2);
  // les colonnes de distillation et leur passerelle
  column(F, 0.1, -0.9, 0.1, 1.2, P3.iron); column(F, 0.42, -1.0, 0.08, 0.92, P3.ironRust, 0.5); column(F, 0.12, -0.5, 0.07, 0.8, P3.paintGreen, 0);
  pole(F, [0.1, 0.84, -0.9], [0.42, 0.84, -1.0], 0.012, BARS);
  F.flame(0.1, 1.32, -0.9, 0.5); F.smoke(0.42, 1.0, -1.0, 0);
  // les citernes peintes, leurs cerclages, leurs frises
  for (const [x, z, r, h, c] of [[0.95, -0.95, 0.3, 0.36, P3.paintGreen], [1.05, -0.2, 0.26, 0.3, P3.lime], [0.92, 0.48, 0.24, 0.32, P3.paintRust]] as number[][]) {
    tank(F, x, z, r, h, c, dark(c, 0.7), x > 1 ? P3.paintGreen : P3.iron);
    tapaRing(F, x, h * 0.5, z, r, 18, 0.018);
  }
  // la tuyauterie entre les colonnes, les citernes et la chaudière, sur ses chevalets
  for (const [a, b] of [[[0.1, 0.22, -0.9], [0.95, 0.22, -0.95]], [[0.42, 0.3, -1.0], [1.05, 0.3, -0.2]], [[-0.4, 0.26, -0.95], [0.1, 0.26, -0.9]], [[0.12, 0.18, -0.5], [0.92, 0.18, 0.48]]] as V3[][]) {
    pole(F, a, b, 0.016, P3.iron);
    for (let k = 1; k < 3; k++) { const t = k / 3, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; F.box(0.02, a[1], 0.02, x, 0, z, P0.postD); }
  }
  // la voie ferrée et ses wagons-citernes, le quai de chargement
  track(F, -1.4, 0.6, 0.12);
  for (const x of [-1.0, -0.6, -0.2]) { F.box(0.32, 0.03, 0.1, x, 0.02, 0.12, P3.iron); F.add(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 8).rotateZ(PI / 2), x, 0.11, 0.12, x === -0.6 ? P3.paintRust : 0x2a2826); F.cyl(0.02, 0.02, 0.03, 6, x, 0.17, 0.12, BARS); }
  F.box(0.6, 0.08, 0.16, -0.4, 0.012, -0.12, P1.coralD);
  // les tonneaux d'huile, les sacs de coprah, les ouvriers, le commis
  for (let i = 0; i < 4; i++) barrel(F, -1.3 + (i % 2) * 0.07, -0.3 + Math.floor(i / 2) * 0.07, i % 2 ? P3.paintRust : P3.paintBlue);
  barrel(F, -1.16, -0.26, P3.paintRust, true);
  sacks(F, 0.4, 0.2, 5); sacks(F, 0.5, 0.3, 4, 0.4);
  for (const [x, z, k, r] of [[-0.7, -0.08, 0, 0.2], [-0.2, -0.1, 1, -1.0], [0.6, -0.6, 2, 2.4], [0.3, 0.4, 3, PI], [-1.1, -0.48, 4, 0.8]] as number[][]) F.fig(x, z, cloth(3, k), r);
  F.fig(0.8, 0.05, cloth(3, 1), 1.4, false, 'run');
  // le mur de chaux, son portail et ses réverbères, la guérite, les cocotiers et les arbres à pain
  limeWall(F, [-1.42, 1.42], [-0.3, 1.42], 0.1); limeWall(F, [0.3, 1.42], [1.42, 1.42], 0.1);
  for (const x of [-0.3, 0.3]) gasLamp(F, x, 1.3, 0.36);
  const G = limeBlock(F, 0.62, 1.12, 0.2, 0.18, 0.18, { shutter: P3.paintGreen, wins: [0], frieze: false });
  ironRoof(G, 0.02, 0.14, 0.1, P3.paintGreen);
  car(F, 0.0, 0.9, PI / 2, 0x2a2826); F.fig(0.14, 0.94, cloth(3, 2), -1.6);
  for (const [x, z, h] of [[-1.3, 1.1, 0.7], [1.32, 1.1, 0.62], [1.32, -0.62, 0.66], [-1.32, 0.5, 0.6]] as number[][]) palm(F, x, z, h);
  bush(F, -0.9, 1.1, 1.1, 0xf4f0e8); bush(F, 1.0, 1.2, 1.1);
}

/** Moderne : les citernes blanches à grands motifs de tapa, les colonnes d'acier, la salle de contrôle sous un toit en coque et ses côtes dressées, la torchère, les camions-citernes, les panneaux solaires */
function refinery4(F: Fr, v: number) {
  const seed = 13700 + v;
  F.box(2.96, 0.012, 2.96, 0, 0, 0, GRASS);
  F.box(2.7, 0.006, 2.6, 0, 0.012, -0.08, CONC);
  for (let k = 0; k < 9; k++) F.box(2.6, 0.002, 0.004, 0, 0.018, -1.3 + k * 0.3, dark(CONC, 0.86));
  // les grandes citernes blanches, leurs bandes de tapa, leurs cuvettes de rétention
  for (const [x, z, r] of [[0.75, -0.85, 0.36], [0.75, 0.0, 0.3], [-0.2, -1.0, 0.28]] as number[][]) {
    F.box(r * 2 + 0.16, 0.05, r * 2 + 0.16, x, 0.012, z, P4.concreteD);
    tank(F, x, z, r, 0.4, P4.concrete, P4.concreteD, P4.concreteD);
    tapaRing(F, x, 0.22, z, r, 18, 0.026);
  }
  // les colonnes d'acier et leurs passerelles, la torchère qui brûle
  column(F, -0.62, -0.92, 0.1, 1.3, P4.steel, 0.4); column(F, -0.34, -0.66, 0.08, 1.0, P4.steel, 0); column(F, -0.86, -0.56, 0.07, 0.86, P1.nightBlue, 0.7);
  pole(F, [-0.62, 0.9, -0.92], [-0.34, 0.9, -0.66], 0.012, P4.steel);
  F.cyl(0.03, 0.04, 1.6, 6, 1.3, 0.012, -1.3, P4.steel); for (const y of [0.5, 1.0]) for (const a of [0, 2.1, 4.2]) pole(F, [1.3, y, -1.3], [1.3 + Math.sin(a) * 0.14, 0.012, -1.3 + Math.cos(a) * 0.14], 0.004, P4.steel, 3);
  F.flame(1.3, 1.64, -1.3, 1.2); F.smoke(1.3, 1.85, -1.3, 2);
  // la tuyauterie sur son râtelier d'acier
  for (let k = 0; k < 5; k++) { const x = -0.9 + k * 0.4; F.box(0.02, 0.3, 0.02, x, 0.012, -0.32, P4.steel); F.box(0.2, 0.02, 0.02, x, 0.3, -0.32, P4.steel); }
  for (const [z, c] of [[-0.36, P4.steel], [-0.32, 0xe0b04a], [-0.28, P4.steel]] as number[][]) pole(F, [-1.0, 0.33, z], [1.0, 0.33, z], 0.014, c);
  pole(F, [0.45, 0.33, -0.3], [0.45, 0.25, 0.0], 0.014, P4.steel); pole(F, [-0.2, 0.33, -0.34], [-0.2, 0.25, -0.72], 0.014, P4.steel);
  // la salle de contrôle : béton, vitres, toit en coque de lattes, côtes dressées au pignon, panneaux solaires sur l'auvent
  const T = concreteBlock(F, -0.62, 0.3, 0.9, 0.5, 0.3, { door: 0.2, side: true });
  hullRoof(T, 0, 0, 0, 0.42, 0.32, 0.2, P4.glulam, P4.glulamD);
  staves(F, -1.1, 0.3, 0.3, 0.6, -PI * 0.85, -PI * 0.15, 7);
  tapaPanel(F, -0.62, 0.06, 0.556, 0.5, 0.1);
  slatRoof(F, -0.62, 0.32, 0.68, 0.9, 0.24, 0.04); for (const x of [-1.02, -0.22]) F.box(0.02, 0.32, 0.02, x, 0.012, 0.78, P4.glulamD);
  solarAt(F, -0.62, 0.38, 0.68, 4, 0.18, 0.12);
  // les camions-citernes au poste de chargement, les ouvriers, le portail, les lampadaires
  for (const [x, c] of [[0.3, 0xf4f0e8], [0.75, P1.nightBlue]] as number[][]) {
    const G = F.sub(x, 0.012, 0.78, PI / 2);
    G.box(0.1, 0.09, 0.1, 0.2, 0.02, 0, c); G.box(0.02, 0.04, 0.09, 0.25, 0.06, 0, P4.glass, 0, true);
    G.add(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8).rotateZ(PI / 2), -0.02, 0.08, 0, P4.concrete); tapaRing(G.sub(0, 0, 0, PI / 2), 0, 0.09, -0.02, 0.05, 10, 0.012);
    for (const s of [-1, 1]) for (const t of [-0.1, 0.06, 0.2]) G.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 6).rotateX(PI / 2), t, 0.02, s * 0.052, TIRE);
  }
  F.box(1.0, 0.2, 0.02, 0.52, 0.012, 0.6, P4.steel); F.box(0.02, 0.24, 0.02, 0.02, 0.012, 0.6, P4.steel); F.box(1.02, 0.02, 0.24, 0.52, 0.22, 0.72, P4.glulam);
  for (const [x, z, k, r] of [[0.1, 0.62, 0, PI], [0.5, 0.5, 1, 0.3], [-0.1, -0.1, 2, -1.2], [1.1, -0.5, 3, 2.0], [-1.1, -0.2, 4, 0.6]] as number[][]) { F.fig(x, z, cloth(4, k), r); F.sphere(0.018, x, 0.2, z, 0xe0b04a, 0.6); }
  for (const x of [-1.2, -0.2, 0.9]) modernLamp(F, x, 1.2, 0.4);
  F.box(2.6, 0.08, 0.03, 0, 0.012, 1.42, P4.concreteD); for (let k = 0; k < 14; k++) F.box(0.012, 0.18, 0.012, -1.3 + k * 0.2, 0.09, 1.42, P4.steel);
  for (const [x, z, h] of [[-1.32, 1.1, 0.72], [1.32, 1.12, 0.66], [-1.32, -1.3, 0.6], [1.32, 0.6, 0.6]] as number[][]) palm(F, x, z, h);
  cordylines(F, -0.7, 1.28, 1.0, seed); cordylines(F, 0.7, 1.28, 1.0, seed + 1);
  car(F, 1.0, 1.0, 0.1, 0xd8786c); bike(F, -0.2, 1.0, P3.paintBlue, 0.4);
}

/** Futuriste : la raffinerie d'algues, les tubes de verre perle où pousse le vert qui luit, les bassins en piste, les cuves-lentilles de nacre, la tour des bioréacteurs cerclée de néon, la grande voile */
function refinery5(F: Fr, v: number) {
  const seed = 13800 + v;
  F.box(2.96, 0.012, 2.96, 0, 0, 0, P5.shellD);
  for (let k = 0; k < 10; k++) F.box(2.9, 0.002, 0.006, 0, 0.014, -1.35 + k * 0.3, dark(P5.shellD, 0.92));
  // les bassins en piste, leur eau verte, leur roue à aubes de nacre
  for (const [x, z] of [[-0.7, 0.55], [-0.7, 1.05]] as number[][]) {
    shell(F, x, 0.012, z, 0.9, [[0.18, 0], [0.18, 0.04]], P5.shell, { segs: 5 });
    shell(F, x, 0.046, z, 0.9, [[0.16, 0], [0, 0]], P5.algae, { segs: 5, glow: true });
    F.box(0.9, 0.04, 0.02, x, 0.012, z, P5.shell);
    F.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8).rotateX(PI / 2), x + 0.45, 0.06, z + 0.09, P5.weave);
  }
  // les rangs de tubes de verre perle, l'algue qui luit dedans, leurs berceaux de nacre
  for (let r = 0; r < 4; r++) {
    const z = -0.12 - r * 0.16;
    for (const x of [-1.1, -0.3]) for (const y of [0.08, 0.17]) {
      F.add(new THREE.CylinderGeometry(0.03, 0.03, 0.66, 6).rotateZ(PI / 2), x + 0.33, y, z, P5.pearlGlass, 0, false);
      F.add(new THREE.CylinderGeometry(0.018, 0.018, 0.64, 5).rotateZ(PI / 2), x + 0.33, y, z, ALGAE_GLOW, 0, true);
    }
    for (const x of [-1.1, -0.77, -0.44, -0.3, 0.03, 0.36]) F.box(0.016, 0.2, 0.05, x, 0.012, z, P5.shellD);
  }
  // la tour des bioréacteurs : fûts de verre perle, rangs d'algues, anneaux de néon, couronne de côtes, voile
  const X = 0.72, Z = -0.82;
  F.cyl(0.36, 0.38, 0.06, 12, X, 0.012, Z, P5.shell);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * PI * 2, x = X + Math.sin(a) * 0.2, z = Z + Math.cos(a) * 0.2, h = 0.8 + (k % 2) * 0.3;
    F.cyl(0.07, 0.07, h, 8, x, 0.07, z, P5.pearlGlass);
    F.cyl(0.05, 0.05, h - 0.06, 6, x, 0.1, z, ALGAE_GLOW, true);
    F.cyl(0.08, 0.08, 0.03, 8, x, 0.07 + h, z, P5.shellD);
    for (const f of [0.35, 0.7]) F.add(new THREE.TorusGeometry(0.074, 0.004, 3, 10).rotateX(PI / 2), x, 0.07 + h * f, z, P5.neon, 0, 'neon');
  }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; spar(F, [X + Math.sin(a) * 0.34, 0.07, Z + Math.cos(a) * 0.34], [X + Math.sin(a) * 0.12, 1.4, Z + Math.cos(a) * 0.12], 0.008, k % 2 ? P5.shell : P5.weave, 4); }
  starRing(F, X, 1.1, Z, 0.18, 0.006); starRing(F, X, 1.42, Z, 0.1, 0.004);
  F.sphere(0.04, X, 1.46, Z, P5.neon2, 1, 'neon');
  // les cuves-lentilles de nacre sur leurs pilotis, le carburant d'algues qui y dort
  for (const [x, z, R] of [[1.1, 0.1, 0.26], [0.6, 0.3, 0.22], [1.1, 0.7, 0.22]] as number[][]) {
    stilts(F, x, z, 0, R * 0.8, 0.1, P5.shellD, 0.012, 3);
    nacreShell(F, x, 0.1, z, 0, R, R * 1.0, P5.shell, { neon: x > 1 });
  }
  pole(F, [0.72, 0.2, -0.5], [1.1, 0.2, 0.1], 0.014, P5.weave); pole(F, [1.1, 0.2, 0.1], [1.1, 0.2, 0.7], 0.014, P5.weave); pole(F, [0.0, 0.14, -0.6], [0.5, 0.2, -0.82], 0.014, P5.weave);
  // le pavillon des chimistes : coque basse, verre perle, voile tendue, banc
  stilts(F, -0.6, -1.05, 0.4, 0.2, 0.08, P5.shellD, 0.012);
  nacreShell(F, -0.6, 0.08, -1.05, 0.4, 0.24, 0.22, P5.weave);
  bigSail(F, -1.25, 0.012, -0.9, 1.0, 0.56, 0.5);
  shadeSail(F, 0.0, 1.0, 0.5, 0.36, 0.26);
  seat(F, 0.0, 1.0, PI, P5.shell, 0.26);
  // le quai des citernes volantes, les drones, les gens, les lanternes, les coraux, les cocotiers
  dronePad(F, 0.3, 1.1, 0.22, [[-0.06, 0.0], [0.08, 0.06]], P1.nightBlue);
  skyCar(F, 0.0, 0.7, -0.2, 0.8, P5.shell);
  for (const [x, z, k, r, sit] of [[-0.3, 0.3, 0, PI * 0.8, 0], [0.2, -0.2, 1, -1.2, 0], [0.9, -0.3, 2, 0.4, 0], [-0.9, -0.6, 3, 2.2, 0], [0.06, 1.04, 4, PI, 1], [-0.06, 1.04, 0, PI, 1]] as number[][]) F.fig(x, z, cloth(5, k), r, !!sit);
  for (const [x, z] of [[-1.35, 1.35], [0.0, 1.38], [1.35, 1.35], [1.35, -0.4], [-1.35, -0.3]] as number[][]) shellLamp(F, x, z, 0.32);
  coralGarden(F, 1.3, -1.3, 0.12, seed, 7); coralGarden(F, -0.1, -1.36, 0.1, seed + 1, 6);
  palm(F, -1.35, 0.1, 0.64); palm(F, 1.36, 1.0, 0.6); palm(F, 1.36, -1.0, 0.66);
}

// ---------- La concorde (concord) ----------

/** Médiéval (pā) : le cercle de la paix, sur sa terrasse, huit poteaux sculptés liés d'une corde de fibre, la pierre au bol de kava au milieu, les deux chefs qui se font face, les pirogues des deux peuples */
function concord2(F: Fr, v: number) {
  const seed = 13900 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, PA.grass);
  terrace(F, 0, -0.08, 1.4, 1.3, 0.08, seed);
  const T = F.sub(0, 0.08, 0);
  // le cercle de poteaux sculptés, la corde liée de noir et de rouge qui les joint, les nœuds de tapa
  const R = 0.44, Z = -0.12;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + PI / 8; carvedPost(T, Math.sin(a) * R, Z + Math.cos(a) * R, 0.38 + (k % 2) * 0.06, 0.02, k % 2 === 1); }
  for (let k = 0; k < 8; k++) { const a0 = (k / 8) * PI * 2 + PI / 8, a1 = ((k + 1) / 8) * PI * 2 + PI / 8; pole(T, [Math.sin(a0) * R, 0.3, Z + Math.cos(a0) * R], [Math.sin(a1) * R, 0.27, Z + Math.cos(a1) * R], 0.006, k % 2 ? P2.lashRed : P2.lashBlack, 3); }
  // la grande pierre plate, le bol de kava, les deux chefs debout qui échangent la coupe, l'assemblée assise
  T.cyl(0.14, 0.16, 0.05, 8, 0, 0, Z, P0.basalt); T.cyl(0.13, 0.13, 0.008, 8, 0, 0.05, Z, P0.basaltL);
  kavaBowl(T.sub(0, 0.05, 0), 0, Z, 0, 2);
  T.fig(-0.12, Z + 0.02, P2.lashRed, PI / 2); T.fig(0.12, Z + 0.02, P1.nightBlue, -PI / 2);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2 + 0.3; T.fig(Math.sin(a) * 0.3, Z + Math.cos(a) * 0.3, cloth(2, k), a + PI, true); }
  // les deux pagaies plantées en croix devant la pierre, les présents : nattes, cocos, gourdes
  for (const s of [-1, 1]) { T.add(new THREE.BoxGeometry(0.012, 0.34, 0.006).translate(0, 0.17, 0), s * 0.02, 0, Z + 0.22, P1.carved, 0, false, s * 0.4); T.add(new THREE.BoxGeometry(0.04, 0.1, 0.006).translate(0, 0.05, 0), s * 0.02 + s * 0.13 * 0.39, 0.24, Z + 0.22, P1.carvedD, 0, false, s * 0.4); }
  rolledMats(T, -0.3, 0.38, 0.3, 3); gourds(T, 0.26, 0.4, 3, seed);
  // la grande maison des hôtes au fond, les bannières des deux peuples, la palissade des angles, les torches
  whare(T, -0.42, -0.5, { wd: 0.4, d: 0.3, h: 0.14, porch: 0.07 });
  granaryRack(T, 0.48, -0.5);
  for (const [x, z, c] of [[-0.62, 0.36, P2.lashRed], [0.62, 0.36, P1.nightBlue], [-0.62, -0.1, P0.tapa], [0.62, -0.1, P1.ochre]] as number[][]) banner(T, x, z, 0.46, c);
  palisade(T, [[-0.66, -0.1], [-0.66, -0.64], [-0.1, -0.64]], 0.16, 0.08, 5);
  for (const x of [-0.22, 0.22]) torch(T, x, 0.56, 0.28);
  // au pied de la terrasse : les pirogues doubles des visiteurs tirées sur le sable, les rameurs, les enfants
  F.box(1.9, 0.006, 0.34, 0, 0.012, 0.8, P0.sand);
  doubleCanoe(F, -0.5, 0.82, 0.1, 0.62, { sail: true });
  vaa(F, 0.5, 0.84, -0.12, 0.4, P1.carved);
  F.fig(0.1, 0.78, cloth(2, 1), 2.6); kid(F, 0.24, 0.7, cloth(2, 2), -2.2, 'cheer');
  palm(F, -0.9, 0.5, 0.62); palm(F, 0.9, 0.55, 0.58); palm(F, 0.9, -0.9, 0.56);
  bush(F, -0.88, -0.88, 1); bush(F, 0.78, 0.2, 0.8, 0xf4f0e8);
}

/** Industriel : le kiosque de la concorde, toit de tôle arrondi sur huit poteaux sculptés, socle de basalte, l'anneau de bronze tenu par deux mains, les massifs, les bancs, les réverbères */
function concord3(F: Fr, v: number) {
  const seed = 14000 + v, BR = 0x4e7a64;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // l'allée de corail en croix, le rond de dalles
  F.box(0.3, 0.006, 1.9, 0, 0.012, 0, P1.coralD); F.box(1.9, 0.006, 0.3, 0, 0.012, 0, P1.coralD);
  F.cyl(0.62, 0.62, 0.008, 16, 0, 0.012, 0, P1.coral);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; F.box(0.6, 0.002, 0.006, Math.sin(a) * 0.3, 0.021, Math.cos(a) * 0.3, dark(P1.coral, 0.88), a + PI / 2); }
  // le socle de basalte en deux marches, le kiosque : huit poteaux, la frise de tapa, le toit de tôle rond et sa pointe
  F.cyl(0.46, 0.48, 0.05, 10, 0, 0.012, 0, P0.basalt); F.cyl(0.4, 0.42, 0.05, 10, 0, 0.06, 0, P0.basaltL);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + PI / 8; lightPost(F.sub(0, 0.11, 0), Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0.44, 0.014); }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; tapa(F.sub(0, 0, 0), Math.sin(a) * 0.36, 0.5, Math.cos(a) * 0.36, 0.28, 0.03, a, k); }
  ironRoof(F.sub(0, 0.56, 0), 0.0, 0.48, 0.3, P3.paintRust);
  F.cyl(0.004, 0.006, 0.16, 4, 0, 0.86, 0, BARS); F.sphere(0.018, 0, 1.02, 0, OIL);
  // la garde-corps de fer ouvragé entre les poteaux, sauf devant
  for (let k = 1; k < 8; k++) { const a = (k / 8) * PI * 2; F.box(0.24, 0.006, 0.006, Math.sin(a) * 0.36, 0.2, Math.cos(a) * 0.36, BARS, a + PI / 2); }
  // au milieu : le socle de chaux, les deux mains de bronze qui tiennent l'anneau, les colliers de fleurs
  F.box(0.16, 0.16, 0.16, 0, 0.11, 0, P3.lime); F.box(0.19, 0.02, 0.19, 0, 0.27, 0, P3.limeD);
  F.add(new THREE.TorusGeometry(0.1, 0.014, 4, 14), 0, 0.42, 0, BR);
  for (const s of [-1, 1]) { F.add(new THREE.BoxGeometry(0.04, 0.12, 0.03).translate(0, 0.06, 0), s * 0.08, 0.29, 0, BR, 0, false, -s * 0.5); F.box(0.036, 0.03, 0.04, s * 0.11, 0.38, 0, 0x3a5c4c); }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; F.sphere(0.012, Math.sin(a) * 0.1, 0.3, Math.cos(a) * 0.1, k % 2 ? 0xf2d870 : 0xd8384a); }
  // les massifs aux quatre coins, les bancs, les réverbères, les drapeaux, les promeneurs, le marchand de glaces
  for (const [x, z] of [[-0.66, -0.66], [0.66, -0.66], [-0.66, 0.66], [0.66, 0.66]] as number[][]) { F.box(0.34, 0.03, 0.34, x, 0.012, z, P0.basaltL); F.box(0.3, 0.012, 0.3, x, 0.03, z, 0x5a4434); bush(F, x - 0.06, z - 0.05, 0.9, x > 0 ? 0xd8484a : 0xf4f0e8); cordylines(F, x + 0.04, z + 0.1, 0.24, seed + x * 7 + z); }
  for (const [x, z, r] of [[-0.48, 0.3, PI / 2], [0.48, 0.3, -PI / 2], [-0.48, -0.3, PI / 2], [0.48, -0.3, -PI / 2]] as number[][]) bench(F, x, z, r);
  for (const [x, z] of [[-0.24, 0.72], [0.24, 0.72], [-0.24, -0.72], [0.24, -0.72]] as number[][]) gasLamp(F, x, z, 0.36);
  for (const x of [-0.9, 0.9]) flag(F, x, 0.2, 0.7, P3.lime);
  F.fig(-0.5, 0.36, cloth(3, 1), PI / 2, true); F.fig(0.5, -0.26, cloth(3, 3), -PI / 2, true);
  F.fig(0.1, 0.5, cloth(3, 2), PI); F.fig(0.18, 0.52, cloth(3, 0), -2.8); kid(F, -0.1, 0.6, cloth(3, 4), 0.4, 'cheer');
  F.box(0.1, 0.08, 0.06, 0.4, 0.012, 0.82, P3.paintBlue); F.box(0.12, 0.012, 0.08, 0.4, 0.13, 0.82, 0xf4f0e8); F.cyl(0.004, 0.004, 0.12, 3, 0.4, 0.012, 0.82, BARS); F.fig(0.52, 0.82, cloth(3, 1), -PI / 2);
  plumeria(F, -0.88, 0.88, 0.32, seed);
  palm(F, -0.9, -0.3, 0.6); palm(F, 0.9, 0.36, 0.62);
}

/** Moderne : la couronne de côtes de bois lamellé dressées en cercle autour de l'anneau de béton blanc, le miroir d'eau, le dallage à motifs de tapa, l'allée des drapeaux des peuples */
function concord4(F: Fr, v: number) {
  const seed = 14100 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.6, 0.006, 1.6, 0, 0.012, 0, CONC);
  // le dallage : des bandes de dents de tapa couchées dans le béton, sur leur fond crème
  for (const z of [0.65, -0.65]) F.box(1.5, 0.002, 0.13, 0, 0.0175, z, P0.tapa);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) F.add(new THREE.CircleGeometry(0.03, 3).rotateX(-PI / 2).rotateY(k % 2 ? 0 : PI), -0.7 + k * 0.105, 0.0195, r < 2 ? 0.62 + r * 0.06 : -0.62 - (r - 2) * 0.06, k % 2 ? P0.tapaBrown : P0.tapaBlack);
  // le miroir d'eau rond, sa margelle de basalte
  F.cyl(0.46, 0.46, 0.03, 16, 0, 0.012, 0, P0.basalt); F.cyl(0.42, 0.42, 0.006, 16, 0, 0.04, 0, WATER);
  // l'anneau de béton blanc debout sur son socle, sa face intérieure de tapa
  F.box(0.12, 0.08, 0.08, 0, 0.04, 0, P0.basaltL);
  F.add(new THREE.TorusGeometry(0.22, 0.035, 5, 16), 0, 0.34, 0, P4.concrete);
  F.add(new THREE.TorusGeometry(0.188, 0.006, 3, 16), 0, 0.34, 0, P0.tapaBrown);
  // la couronne de côtes dressées tout autour, ouverte devant
  staves(F, 0, 0, 0.62, 0.9, -PI * 0.78, PI * 0.78, 14);
  // l'allée des drapeaux, les bancs de lattes, les lampadaires, les gens, les cocotiers, les cordylines
  const C = [TEAM_FLAG, P1.nightBlue, P3.paintRust, 0xe0b04a, P3.paintGreen, 0xf4f0e8];
  for (let k = 0; k < 6; k++) steelFlag(F, null, -0.75 + k * 0.3, 0, 0.86, 0.5, C[k]);
  for (const [x, z, r] of [[-0.6, 0.4, PI * 0.25], [0.6, 0.4, -PI * 0.25]] as number[][]) seat(F, x, z, r, P4.glulam, 0.22);
  for (const [x, z] of [[-0.82, -0.82], [0.82, -0.82], [-0.82, 0.5], [0.82, 0.5]] as number[][]) modernLamp(F, x, z, 0.38);
  F.fig(-0.56, 0.42, cloth(4, 1), PI * 0.25, true); F.fig(0.1, 0.56, cloth(4, 2), PI); F.fig(0.2, 0.5, cloth(4, 3), -2.6); F.fig(-0.3, -0.5, cloth(4, 0), 0.5);
  kid(F, 0.0, 0.5, cloth(4, 4), 0.2, 'cheer'); kid(F, -0.12, 0.48, cloth(4, 5), 0.6, 'run');
  palm(F, -0.9, -0.3, 0.64); palm(F, 0.9, -0.3, 0.6); palm(F, -0.9, 0.9, 0.56);
  cordylines(F, -0.4, -0.86, 0.6, seed); cordylines(F, 0.4, -0.86, 0.6, seed + 1);
  flowerBed(F, 0.82, 0.86, 0.22, 0.14, seed);
}

/** Futuriste : l'anneau de nacre qui flotte au-dessus du bassin cerclé de néon, les pétales-lentilles autour, le compas d'étoiles au sol, les voiles tendues */
function concord5(F: Fr, v: number) {
  const seed = 14200 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P5.shellD);
  for (let k = 0; k < 7; k++) F.box(1.9, 0.002, 0.006, 0, 0.014, -0.8 + k * 0.26, dark(P5.shellD, 0.92));
  // le bassin rond, son liseré de néon, le compas d'étoiles au fond
  F.cyl(0.6, 0.62, 0.04, 16, 0, 0.012, 0, P5.shell); F.cyl(0.56, 0.56, 0.006, 16, 0, 0.05, 0, WATER);
  starRing(F, 0, 0.056, 0, 0.56, 0.006); starRing(F, 0, 0.057, 0, 0.3, 0.004);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; F.box(0.26, 0.002, 0.008, Math.sin(a) * 0.43, 0.056, Math.cos(a) * 0.43, P5.neon2, a + PI / 2, true); }
  // l'anneau de nacre qui flotte, sa bande de tressage, l'étoile qu'il entoure
  F.add(new THREE.TorusGeometry(0.28, 0.04, 6, 20), 0, 0.62, 0, P5.shell);
  F.add(new THREE.TorusGeometry(0.28, 0.042, 3, 20).scale(1, 1, 0.4), 0, 0.62, 0, P5.weave);
  F.add(new THREE.TorusGeometry(0.33, 0.005, 3, 20), 0, 0.62, 0, P5.neon, 0, 'neon');
  F.add(new THREE.OctahedronGeometry(0.06, 0), 0, 0.62, 0, P5.neon2, 0, 'neon');
  // les six pétales-lentilles de nacre dressés autour du bassin
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + PI / 6, G = F.sub(Math.sin(a) * 0.74, 0.012, Math.cos(a) * 0.74, a); G.add(new THREE.SphereGeometry(0.12, 6, 4).scale(0.5, 1.8, 0.16), 0, 0.2, 0, k % 2 ? P5.shell : P5.weave); G.box(0.006, 0.3, 0.02, 0, 0.06, 0.02, P5.neon, 0, 'neon'); }
  // les voiles tendues sur les bancs, les lanternes, les gens, les coraux
  for (const s of [-1, 1]) { shadeSail(F, s * 0.7, 0.72, 0.36, 0.26, 0.24); seat(F, s * 0.7, 0.72, PI, P5.shell, 0.24); F.fig(s * 0.66, 0.74, cloth(5, s + 1), PI, true); }
  for (const [x, z] of [[-0.88, -0.88], [0.88, -0.88], [-0.88, 0.2], [0.88, 0.2]] as number[][]) shellLamp(F, x, z, 0.32);
  F.fig(0.0, 0.76, cloth(5, 0), PI); F.fig(0.14, 0.72, cloth(5, 3), -2.7); kid(F, -0.14, 0.7, cloth(5, 4), 2.6, 'cheer');
  F.fig(-0.4, -0.8, cloth(5, 2), 0.3);
  coralGarden(F, 0.86, -0.4, 0.1, seed, 6); coralGarden(F, -0.86, -0.4, 0.1, seed + 1, 6);
  palm(F, 0.9, 0.9, 0.6); palm(F, -0.92, 0.9, 0.56);
  solarSail(F, 0.0, 0.012, -0.92, 0.5, 0);
}

// ---------- La mine du Médiéval (mine) ----------

/** Médiéval (pā) : la grotte aux herminettes, la falaise de basalte et sa bouche étayée de perches liées, les tailleurs sur leurs pierres, les meules et l'auge, le râtelier des lames, la maison du pā et le pātaka */
function mine2(F: Fr, v: number) {
  const seed = 14300 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, PA.grass);
  // la falaise : des blocs de basalte entassés au fond, l'herbe et les fougères dessus
  for (let i = 0; i < 12; i++) {
    const t = (k: number) => hash2(i, k, seed), x = -0.9 + (i % 6) * 0.34 + t(1) * 0.08, row = Math.floor(i / 6);
    F.add(new THREE.DodecahedronGeometry(0.22 + t(2) * 0.1, 0).scale(1, 1.1 - row * 0.3, 0.8), x, 0.12 + row * 0.28, -0.82 + row * 0.08, t(3) > 0.5 ? P0.basalt : dark(P0.basalt, 0.86), t(4) * 3);
  }
  for (let k = 0; k < 6; k++) F.sphere(0.07, -0.8 + k * 0.32, 0.62, -0.78, k % 2 ? PA.grass : LEAF, 0.6);
  treeFern(F.sub(0, 0.5, 0), -0.6, -0.84, 0.3, seed); treeFern(F.sub(0, 0.5, 0), 0.6, -0.8, 0.28, seed + 1);
  // la bouche de la grotte, ses deux poteaux et son linteau liés de noir et de rouge, le poteau gardien
  F.box(0.34, 0.32, 0.06, -0.1, 0.012, -0.5, 0x1a1816);
  for (const s of [-1, 1]) { F.cyl(0.022, 0.026, 0.36, 6, -0.1 + s * 0.19, 0.012, -0.46, P0.post); for (const y of [0.1, 0.24]) F.cyl(0.028, 0.028, 0.02, 6, -0.1 + s * 0.19, y, -0.46, y > 0.2 ? P2.lashRed : P2.lashBlack); }
  F.rod(0.024, 0.48, -0.1, 0.37, -0.46, P1.carved); tapa(F, -0.1, 0.34, -0.43, 0.4, 0.03);
  carvedPost(F, 0.18, -0.36, 0.44, 0.02, true);
  F.flame(-0.1, 0.16, -0.5, 0.6); torch(F, -0.36, -0.38, 0.3);
  // le chemin de rondins qui sort de la grotte, le panier plein qu'on porte
  for (let k = 0; k < 6; k++) F.rod(0.016, 0.24, -0.1, 0.016, -0.36 + k * 0.08, k % 2 ? P0.post : P0.postD);
  F.fig(-0.06, -0.2, cloth(2, 2), 0.1, false, 'run'); K.wickerBasket(F.p, ...F.at(-0.02, -0.16), 0x3a3836, 0.8);
  // l'atelier des tailleurs sous un abri de palmes : les pierres de frappe, les éclats, les ébauches
  for (const [x, z] of [[0.36, -0.2], [0.7, -0.24], [0.36, 0.12], [0.7, 0.1]] as number[][]) F.box(0.016, 0.24, 0.016, x, 0.012, z, P0.postD);
  F.add(new THREE.BoxGeometry(0.46, 0.014, 0.44).translate(0, 0, 0), 0.53, 0.25, -0.05, P0.thatch, 0, false, 0, 0.12);
  for (const [x, z, k, r] of [[0.44, -0.1, 0, 0.4], [0.62, -0.06, 1, -0.6], [0.52, 0.06, 3, PI]] as number[][]) { F.box(0.05, 0.04, 0.04, x + Math.sin(r) * 0.05, 0.012, z + Math.cos(r) * 0.05, P0.basaltL); F.fig(x, z, cloth(2, k), r, true); }
  for (let k = 0; k < 18; k++) { const t = (j: number) => hash2(k, j, seed + 2); F.add(new THREE.TetrahedronGeometry(0.012 + t(1) * 0.01, 0), 0.36 + t(2) * 0.4, 0.014, -0.22 + t(3) * 0.4, t(4) > 0.5 ? P0.basalt : 0x2a2826, t(5) * 6); }
  // les meules de grès et l'auge où l'on polit les lames, les polisseurs
  for (const [x, z] of [[-0.6, 0.1], [-0.42, 0.2]] as number[][]) { F.box(0.16, 0.05, 0.1, x, 0.012, z, 0xa89a7a); F.box(0.1, 0.004, 0.04, x, 0.062, z, dark(0xa89a7a, 0.8)); F.fig(x, z + 0.1, cloth(2, x > -0.5 ? 1 : 4), PI, true); }
  F.box(0.24, 0.05, 0.08, -0.52, 0.012, -0.08, P0.post); F.box(0.2, 0.004, 0.05, -0.52, 0.062, -0.08, WATER);
  // le râtelier des herminettes finies, leurs manches ligaturés
  for (const s of [-1, 1]) F.box(0.014, 0.2, 0.014, -0.82 + s * 0.12, 0.012, -0.24, P0.postD);
  F.rod(0.008, 0.28, -0.82, 0.18, -0.24, P0.post); F.rod(0.008, 0.28, -0.82, 0.1, -0.24, P0.post);
  for (let k = 0; k < 6; k++) { const x = -0.92 + k * 0.04; F.box(0.008, 0.1, 0.008, x, 0.1, -0.22, k % 2 ? P1.carved : P2.lashRed); F.box(0.02, 0.03, 0.012, x, 0.08, -0.21, P0.basalt); }
  // la maison du pā sur sa terrasse, le pātaka des lames, la palissade et sa porte, les gens
  terrace(F, -0.5, 0.58, 0.7, 0.5, 0.06, seed);
  whare(F.sub(0, 0.06, 0), -0.5, 0.58, { wd: 0.4, d: 0.28, h: 0.13, porch: 0.07 });
  pataka(F, 0.34, 0.56, -0.3, 0.85);
  palisade(F, [[0.92, -0.4], [0.92, 0.92], [0.1, 0.92]], 0.16, 0.06, 6);
  F.fig(0.1, 0.4, cloth(2, 3), -2.6); F.fig(0.0, 0.52, cloth(2, 0), 0.6); kid(F, 0.6, 0.32, cloth(2, 1), 1.2, 'cheer');
  pig(F, 0.7, 0.72, 2.0); hen(F, -0.86, 0.86, 0.4);
  gourds(F, 0.52, 0.32, 3, seed); rolledMats(F, 0.82, -0.36, PI / 2, 2);
  F.smoke(0.64, 0.3, 0.4, 1); F.flame(0.64, 0.02, 0.4, 0.6);
  palm(F, 0.9, -0.66, 0.56);
}

// ---------- Le port du Moderne (harbor) ----------

/** Moderne : le port à conteneurs, quai de béton, portique bleu de nuit à bande de tapa sur ses rails, piles de conteneurs, le terminal sous son toit en coque et ses côtes, la jetée et son feu (plan du port de la vague 4) */
function harbor4(F: Fr, v: number) {
  const seed = 540 + v, y0 = 0.02;
  quayGround(F, CONC, P4.concreteD, P4.concrete, seed);
  // la margelle de béton, les défenses de pneus noirs, les bittes, l'échelle
  F.box(2.98, 0.04, 0.14, 0, y0, 1.43, P4.concrete);
  F.box(2.98, 0.01, 0.01, 0, y0 + 0.04, 1.5, 0xe0b04a);
  for (let x = -1.25; x <= 0.9; x += 0.45) bollard(F, x, 1.4, y0 + 0.04);
  for (let x = -1.1; x <= 0.9; x += 0.4) F.add(new THREE.TorusGeometry(0.03, 0.012, 4, 8), x, -0.06, 1.52, TIRE);
  for (let k = 0; k < 6; k++) F.box(0.06, 0.006, 0.01, 0.25, -0.2 + k * 0.04, 1.505, 0x2a2c30);
  // la jetée de béton sur pieux, ses garde-corps, son feu vert au bout
  const jx = 1.28, jz0 = 1.5, jz1 = 2.85;
  F.box(0.32, 0.03, jz1 - jz0, jx, y0 - 0.01, (jz0 + jz1) / 2, P4.concreteD);
  for (let z = jz0 + 0.1; z < jz1; z += 0.34) for (const s of [-1, 1]) pile(F, jx + s * 0.14, z, y0, P4.concreteD, 0.018);
  for (const s of [-1, 1]) F.box(0.006, 0.006, jz1 - jz0, jx + s * 0.155, y0 + 0.09, (jz0 + jz1) / 2, P4.steel);
  for (let z = jz0 + 0.05; z < jz1; z += 0.3) for (const s of [-1, 1]) F.box(0.006, 0.07, 0.006, jx + s * 0.155, y0 + 0.02, z, P4.steel);
  F.cyl(0.04, 0.05, 0.26, 6, jx, y0 + 0.02, jz1 - 0.1, P4.concrete); tapaRing(F, jx, y0 + 0.2, jz1 - 0.1, 0.042, 10, 0.012);
  F.cyl(0.03, 0.03, 0.05, 6, jx, y0 + 0.28, jz1 - 0.1, 0x6ad08a, true);
  for (let z = jz0 + 0.3; z < jz1 - 0.2; z += 0.5) modernLamp(F.sub(0, y0 + 0.02, 0), jx - 0.12, z, 0.3);
  // le portique à conteneurs sur ses rails : quatre jambes bleu de nuit, poutre, flèche au-dessus de l'eau, cabine, le conteneur qui monte
  for (const s of [-1, 1]) F.box(2.0, 0.008, 0.01, -0.3, y0, 1.0 + s * 0.24, P4.steel);
  const G = F.sub(-0.45, y0, 1.0);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { G.box(0.05, 0.9, 0.05, s * 0.22, 0, t * 0.24, P1.nightBlue); G.box(0.08, 0.04, 0.08, s * 0.22, 0, t * 0.24, 0x2a2c30); }
  for (const t of [-1, 1]) pole(G, [-0.22, 0.1, t * 0.24], [0.22, 0.6, t * 0.24], 0.008, P1.nightBlue);
  for (const s of [-1, 1]) G.box(0.06, 0.06, 0.54, s * 0.22, 0.9, 0, P1.nightBlue);
  G.box(0.5, 0.08, 1.8, 0, 0.96, 0.6, P4.concrete);
  tapa(G.sub(0, 0, 0, PI / 2), 0, 0.97, 0.252, 1.7, 0.06);
  tapa(G.sub(0, 0, 0, -PI / 2), 0, 0.97, 0.252, 1.7, 0.06);
  for (const t of [-1, 1]) pole(G, [0.0, 1.32, -0.1], [t * 0.2, 1.04, t > 0 ? 1.4 : -0.2], 0.005, BARS, 3);
  G.box(0.08, 0.3, 0.08, 0, 1.04, -0.1, P1.nightBlue);
  G.box(0.14, 0.08, 0.12, 0.12, 0.86, 0.9, P4.concrete); G.box(0.02, 0.06, 0.1, 0.19, 0.87, 0.9, P4.glass, 0, true);
  G.box(0.12, 0.02, 0.16, 0, 0.92, 1.3, 0x3a3c40);
  for (const s of [-1, 1]) spar(G, [s * 0.04, 0.92, 1.3], [s * 0.04, 0.5, 1.3], 0.002, BARS, 3);
  container(G, 0, 0.4, 1.3, 0xe0b04a, PI / 2);
  // les piles de conteneurs aux couleurs du port, les cavaliers qui les portent
  const CC = [P3.paintRust, P1.nightBlue, P3.paintGreen, 0xe0b04a, P4.concrete, P3.paintBlue, 0xd8786c];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const n = 1 + Math.floor(hash2(i, j, seed) * 3); for (let h = 0; h < n; h++) container(F, 0.0 + i * 0.3, y0 + h * 0.1, -0.05 + j * 0.13, CC[(i * 3 + j + h) % CC.length]); }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) container(F, -1.15 + i * 0.3, y0, 0.42 + j * 0.13, CC[(i + j * 2 + 3) % CC.length]);
  const S = F.sub(0.15, y0, 0.48);
  for (const s of [-1, 1]) for (const t of [-1, 1]) S.box(0.016, 0.26, 0.016, s * 0.14, 0, t * 0.07, P4.concrete);
  for (const t of [-1, 1]) S.box(0.3, 0.03, 0.02, 0, 0.26, t * 0.07, 0xe0b04a);
  S.box(0.06, 0.05, 0.08, 0.1, 0.27, 0, P4.glass, 0, true);
  container(S, 0, 0.1, 0, P3.paintRust);
  // le terminal : béton blanc, vitres, grand motif de tapa, toit en coque de lattes, côtes dressées au pignon, la tour de contrôle
  const E = concreteBlock(F, -0.6, -0.95, 1.2, 0.5, 0.32, { door: 0.3, side: true });
  hullRoof(E, 0, 0, 0, 0.68, 0.32, 0.22, P4.glulam, P4.glulamD);
  tapaPanel(F, -0.85, 0.06, -0.694, 0.5, 0.1);
  staves(F, -1.24, -0.95, 0.32, 0.62, -PI * 0.92, -PI * 0.08, 8);
  F.box(0.16, 0.6, 0.16, 0.2, y0, -1.1, P4.concrete); F.box(0.24, 0.12, 0.24, 0.2, y0 + 0.6, -1.1, P4.glass, 0, true); F.box(0.28, 0.02, 0.28, 0.2, y0 + 0.72, -1.1, P4.concreteD);
  hullRoof(F, 0.2, y0 + 0.74, -1.1, 0.0, 0.16, 0.08, P4.glulam, P4.glulamD);
  F.cyl(0.004, 0.004, 0.2, 3, 0.26, y0 + 0.8, -1.12, P4.steel); F.box(0.08, 0.01, 0.02, 0.26, y0 + 0.96, -1.12, P4.steel);
  // le hangar des marchandises, son toit à un pan de lattes et ses panneaux solaires
  const H = concreteBlock(F, 0.95, -0.9, 0.7, 0.6, 0.3, { frieze: true });
  slatRoof(H, 0, 0, 0, 0.74, 0.64, 0.08);
  solarAt(H, 0, 0.1, 0.0, 4, 0.14, 0.1);
  for (const x of [-0.18, 0.18]) { F.box(0.24, 0.2, 0.012, 0.95 + x, y0 + 0.04, -0.594, P4.steel); for (let k = 0; k < 5; k++) F.box(0.24, 0.004, 0.014, 0.95 + x, y0 + 0.06 + k * 0.035, -0.592, dark(P4.steel, 0.78)); }
  // le camion qui attend son conteneur, les dockers aux casques jaunes, les voitures, les vélos
  const Tr = F.sub(-0.4, y0, 0.25, 0);
  Tr.box(0.1, 0.09, 0.1, 0.2, 0.02, 0, 0xf4f0e8); Tr.box(0.02, 0.04, 0.09, 0.25, 0.06, 0, P4.glass, 0, true); Tr.box(0.3, 0.02, 0.1, -0.02, 0.03, 0, 0x3a3c40);
  container(Tr, -0.02, 0.05, 0, P3.paintGreen);
  for (const s of [-1, 1]) for (const t of [-0.1, 0.06, 0.2]) Tr.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 6).rotateX(PI / 2), t, 0.02, s * 0.052, TIRE);
  const Q = F.sub(0, y0, 0);
  for (const [x, z, k, r] of [[-0.7, 1.25, 0, PI], [-0.1, 1.2, 1, 0.3], [0.5, 1.25, 2, -0.7], [-0.9, 0.2, 3, 0.8], [0.7, -0.5, 4, 0.2]] as number[][]) { Q.fig(x, z, cloth(4, k), r); Q.sphere(0.018, x, 0.2, z, 0xe0b04a, 0.6); }
  Q.fig(-0.3, -0.6, cloth(4, 2), 0.2); Q.fig(-0.2, -0.62, cloth(4, 5), -0.4);
  car(Q, -1.2, -0.3, 0, P1.nightBlue);
  for (const x of [-1.1, -0.1, 0.9]) modernLamp(Q, x, 0.78, 0.36);
  // les cocotiers, les cordylines, le drapeau du port, les mouettes
  F.sub(0, y0, 0).palm(-1.32, -0.5, 0.66); F.sub(0, y0, 0).palm(1.34, 0.25, 0.7);
  cordylines(Q, -0.6, -0.62, 0.8, seed);
  flag(Q, 1.32, -1.3, 0.8, P4.steel);
  gull(Q, jx - 0.12, 0.08, jz0 + 0.3, 1.1); gull(Q, 0.3, 1.2, 2.0, 0.4, true); gull(Q, -0.45, 1.0, 1.4, 2.0);
}

// ---------- Le phare du Moderne (lighthouse) ----------

/** Moderne : la tour de béton blanc à bandes bleu de nuit et dents de tapa, les côtes de bois lamellé dressées autour de son pied, la lanterne sous un petit toit en coque, le radar, la maison du gardien au toit papillon */
function lighthouse4(F: Fr, v: number) {
  const seed = 740 + v, X = -0.2, Z = -0.15;
  headland(F, X, Z, 0xc9c2ae, seed);
  // le socle de basalte, la tour à huit pans qui s'affine, ses bandes, ses hublots
  F.cyl(0.26, 0.3, 0.16, 8, X, 0, Z, P0.basalt);
  const base = 0.16, h = 1.5, r0 = 0.18, r1 = 0.11;
  F.add(new THREE.CylinderGeometry(r1, r0, h - base, 8).translate(0, (h - base) / 2, 0), X, base, Z, P4.concrete);
  for (const f of [0.3, 0.62]) { const y = base + (h - base) * f, r = r0 + (r1 - r0) * f; F.cyl(r + 0.003, r + 0.003 + 0.005, 0.07, 8, X, y, Z, P1.nightBlue); tapaRing(F, X, y + 0.035, Z, r + 0.004, 12, 0.012); }
  for (const [y, a] of [[0.5, 0.3], [0.85, -0.4], [1.2, 0.2]]) { const rr = r0 + (r1 - r0) * ((y - base) / (h - base)); F.cyl(0.018, 0.018, 0.01, 6, X + Math.sin(a) * rr, y, Z + Math.cos(a) * rr, P4.glass, true); }
  F.box(0.08, 0.13, 0.02, X, 0.16, Z + r0 - 0.005, P4.glulamD); F.box(0.14, 0.03, 0.1, X, 0.13, Z + r0 + 0.04, P0.basaltL);
  // les côtes dressées autour du pied de la tour, ouvertes vers la porte
  staves(F, X, Z, 0.3, 0.72, PI * 0.25, PI * 1.75, 10);
  // la galerie d'acier, sa rambarde, la lanterne vitrée, le petit toit en coque de lattes, le paratonnerre
  const top = h;
  F.cyl(0.17, 0.12, 0.04, 10, X, top, Z, P4.concreteD);
  F.add(new THREE.TorusGeometry(0.16, 0.005, 3, 14).rotateX(PI / 2), X, top + 0.12, Z, P4.steel);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; F.box(0.005, 0.08, 0.005, X + Math.sin(a) * 0.16, top + 0.04, Z + Math.cos(a) * 0.16, P4.steel); }
  F.cyl(0.09, 0.09, 0.16, 10, X, top + 0.04, Z, P4.glass, true);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; F.box(0.008, 0.16, 0.008, X + Math.sin(a) * 0.092, top + 0.04, Z + Math.cos(a) * 0.092, P4.steel); }
  F.cyl(0.035, 0.035, 0.08, 8, X, top + 0.08, Z, 0xfff0c8, true);
  hullRoof(F, X, top + 0.21, Z, 0.0, 0.12, 0.1, P4.glulam, P4.glulamD);
  F.cyl(0.003, 0.003, 0.14, 3, X, top + 0.3, Z, P4.steel);
  K.beam?.(X, top + 0.12, Z, 0xfff0c8, 0.09);
  // le radar qui tourne sur son mât, l'antenne, les panneaux solaires
  F.cyl(0.006, 0.009, 0.5, 4, 0.3, 0, -0.6, P4.steel); F.box(0.2, 0.02, 0.03, 0.3, 0.5, -0.6, P4.steel); F.box(0.04, 0.03, 0.04, 0.3, 0.48, -0.6, P4.concrete);
  solarAt(F, 0.6, 0.0, -0.7, 3, 0.14, 0.1);
  // la maison du gardien : béton blanc, toit papillon de lattes, véranda, frise de tapa
  const Gx = 0.5, Gz = 0.4;
  F.box(0.62, 0.04, 0.46, Gx, 0, Gz, P0.basaltL);
  F.box(0.5, 0.22, 0.3, Gx, 0.04, Gz - 0.05, P4.concrete);
  glassBand(F, Gx, 0.1, Gz + 0.102, 0.4, 0.1);
  tapa(F, Gx, 0.22, Gz + 0.104, 0.46, 0.024);
  butterfly(F, Gx, 0.27, Gz - 0.02, 0.58, 0.44, 0.06);
  for (const x of [-0.24, 0.24]) F.box(0.02, 0.24, 0.02, Gx + x, 0.04, Gz + 0.16, P4.glulamD);
  F.box(0.54, 0.012, 0.14, Gx, 0.04, Gz + 0.12, P4.glulam);
  seat(F.sub(0, 0.052, 0), Gx - 0.12, Gz + 0.12, 0, P4.glulam, 0.16); F.fig(Gx - 0.14, Gz + 0.14, cloth(4, 1), 0, true, 'idle', 0.052);
  // la jeep, le chien, la pirogue sur ses tréteaux, les planches, le jardin, le linge
  car(F, 0.85, 0.85, PI * 0.6, 0x6a7a5a); dog(F, 0.3, 0.72, 0.6);
  canoeOnTrestles(F, -0.65, 0.55, PI / 2, 0.34, P1.nightBlue); surfboards(F, -0.6, 0.9, 0, 3);
  for (let r = 0; r < 3; r++) { F.box(0.42, 0.012, 0.05, 0.4, 0.016, -0.32 + r * 0.1, P2.earth); for (let k = 0; k < 6; k++) F.sphere(0.018, 0.22 + k * 0.07, 0.04, -0.32 + r * 0.1, r === 1 ? 0x4a7a3a : LEAF, 0.8); }
  clothesLine(F, 0.8, 0.0, PI / 2, 0.24);
  F.fig(0.25, -0.05, cloth(4, 3), -0.8); kid(F, 0.1, 0.5, cloth(4, 2), 1.0, 'run');
  modernLamp(F, 0.15, 0.25, 0.3);
  // le pique-nique sous le parasol de pandanus, la glacière, le mât des pavillons de signaux
  F.cyl(0.004, 0.004, 0.24, 3, -0.36, 0.0, 0.0, P4.glulamD); F.add(new THREE.ConeGeometry(0.13, 0.06, 7), -0.36, 0.26, 0.0, P0.thatch);
  F.box(0.14, 0.008, 0.08, -0.36, 0.06, 0.0, P4.glulam); for (const s of [-1, 1]) F.box(0.012, 0.06, 0.06, -0.36 + s * 0.05, 0.0, 0.0, P4.glulamD);
  F.fig(-0.36, 0.08, cloth(4, 2), PI, true); F.fig(-0.36, -0.08, cloth(4, 4), 0, true); F.box(0.05, 0.035, 0.03, -0.26, 0.0, 0.06, P1.nightBlue);
  F.cyl(0.005, 0.007, 0.5, 4, 0.75, 0.0, -0.3, P4.steel); F.box(0.16, 0.005, 0.005, 0.75, 0.42, -0.3, P4.steel);
  for (let k = 0; k < 4; k++) F.box(0.004, 0.03, 0.04, 0.69 + (k % 2) * 0.12, 0.38 - Math.floor(k / 2) * 0.05, -0.32, [P1.nightBlue, 0xd8484a, 0xe0b04a, 0xf4f0e8][k]);
  F.palm(0.85, -0.85, 0.66); bush(F, 0.82, 0.3, 0.9, 0xf4f0e8);
  gull(F, -0.62, 0.03, -0.62, 1); gull(F, 0.2, 1.3, -0.5, 0.8, true);
  for (let k = 0; k < 7; k++) F.add(new THREE.PlaneGeometry(0.07, 0.05).rotateX(-PI / 2), X + 0.06 + k * 0.08, 0.021, Z + 0.3 + k * 0.012, k % 2 ? P4.concrete : P4.concreteD, 0.2 * (k % 3));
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

// ---------- La tour de l'ambassade du Moderne (embassy) ----------

/** Moderne : la tour fine de béton blanc à lames de bois et bandes de vitres, couronnée d'un toit en coque comme un fale, la salle des assemblées ovale au pied, l'allée des drapeaux des peuples, le miroir d'eau */
function embassy4(F: Fr, v: number) {
  const seed = 14400 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.7, 0.006, 1.4, 0, 0.012, 0.1, CONC);
  F.box(1.5, 0.002, 0.13, 0, 0.0175, 0.63, P0.tapa);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 14; k++) F.add(new THREE.CircleGeometry(0.03, 3).rotateX(-PI / 2).rotateY(k % 2 ? 0 : PI), -0.7 + k * 0.105, 0.0195, 0.6 + r * 0.06, k % 2 ? P0.tapaBrown : P0.tapaBlack);
  // la tour : socle, six étages de vitres, lames de bois lamellé sur la façade, motif de tapa au pied, couronne en coque
  const X = -0.36, Z = -0.42, W = 0.5, D = 0.36, H = 1.5;
  F.box(W + 0.08, 0.05, D + 0.08, X, 0.012, Z, P0.basalt);
  F.box(W, H, D, X, 0.06, Z, P4.concrete);
  for (let f = 0; f < 7; f++) { const y = 0.26 + f * 0.18; glassBand(F, X, y, Z + D / 2 + 0.002, W - 0.06, 0.09); for (const s of [-1, 1]) glassBand(F.sub(X, 0, Z, s * PI / 2), 0, y, W / 2 + 0.002, D - 0.06, 0.09, 0, false); }
  fins(F, X, 0.26, Z + D / 2 + 0.03, W, H - 0.24, 10);
  tapaPanel(F, X, 0.07, Z + D / 2 + 0.004, W - 0.1, 0.15);
  F.box(W + 0.03, 0.03, D + 0.03, X, H + 0.06, Z, P4.concreteD);
  hullRoof(F, X, H + 0.09, Z, 0.2, 0.28, 0.24, P4.glulam, P4.glulamD);
  for (let k = 0; k < 5; k++) F.add(new THREE.TorusGeometry(0.27, 0.006, 3, 8, PI).scale(1, 0.85, 1).rotateY(PI / 2), X - 0.1 + k * 0.05, H + 0.095, Z, P4.glulamD);
  F.cyl(0.004, 0.004, 0.3, 3, X + 0.1, H + 0.3, Z, P4.steel); F.sphere(0.01, X + 0.1, H + 0.6, Z, 0xff6a5a, 1);
  F.box(0.12, 0.2, 0.012, X, 0.06, Z + D / 2 + 0.006, P4.glass, 0, true); F.box(0.3, 0.012, 0.12, X, 0.27, Z + D / 2 + 0.06, P4.glulamD);
  // la salle des assemblées : mur ovale de verre sur béton, grand toit en coque de lattes, les côtes dressées à l'entrée
  const AX = 0.48, AZ = -0.28;
  shell(F, AX, 0.012, AZ, 0.22, [[0.3, 0], [0.3, 0.05]], P4.concrete, { segs: 5 });
  shell(F, AX, 0.062, AZ, 0.22, [[0.28, 0], [0.28, 0.16]], P4.glass, { segs: 5, glow: true });
  hullRoof(F, AX, 0.22, AZ, 0.22, 0.36, 0.24, P4.glulam, P4.glulamD);
  staves(F, AX, AZ, 0.42, 0.6, PI * 0.2, PI * 0.8, 6);
  // l'allée des drapeaux des peuples, le miroir d'eau, les bancs, les lampadaires
  const C = [TEAM_FLAG, P1.nightBlue, P3.paintRust, 0xe0b04a, P3.paintGreen, 0xf4f0e8, 0xd8786c];
  for (let k = 0; k < 7; k++) steelFlag(F, null, -0.72 + k * 0.24, 0.012, 0.36, 0.56, C[k]);
  F.box(0.6, 0.03, 0.24, 0.3, 0.012, 0.08, P0.basalt); F.box(0.56, 0.006, 0.2, 0.3, 0.04, 0.08, WATER);
  for (const x of [-0.8, 0.8]) modernLamp(F, x, 0.1, 0.38);
  for (const [x, r] of [[-0.12, PI], [0.72, PI]] as number[][]) seat(F, x, 0.82, r, P4.glulam, 0.2);
  // la voiture officielle et son chauffeur, les délégations, les gardes, le jardin
  car(F, -0.6, 0.72, PI / 2, 0x2a2826); F.fig(-0.46, 0.78, cloth(4, 5), -1.2);
  for (const [x, z, k, r, sit] of [[-0.24, 0.0, 0, 0.3, 0], [-0.14, 0.06, 1, -2.4, 0], [0.1, 0.5, 2, PI, 0], [0.22, 0.52, 3, -2.8, 0], [0.64, 0.3, 4, 0.6, 0], [-0.14, 0.86, 2, PI, 1]] as number[][]) F.fig(x, z, cloth(4, k), r, !!sit);
  for (const s of [-1, 1]) F.fig(X + s * 0.14, Z + D / 2 + 0.12, P1.nightBlue, 0);
  palm(F, -0.92, -0.9, 0.66); palm(F, 0.92, 0.6, 0.62); palm(F, 0.9, -0.88, 0.58);
  cordylines(F, -0.5, 0.94, 0.8, seed); cordylines(F, 0.5, 0.94, 0.8, seed + 1);
  bush(F, -0.84, 0.24, 1, 0xf4f0e8); bush(F, -0.84, 0.4, 0.9);
}

// ---------- La base de défense du Futuriste (barracks) ----------

/** Futuriste : la base de défense, le hangar en voûte tressée et son portail de lumière, le quartier en coque basse sur pilotis, le mât de veille à la nacelle-lentille et sa voile, l'anneau d'exercice cerclé de néon, l'aire des aéroglisseurs */
function barracks5(F: Fr, v: number) {
  const seed = 14500 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P5.shellD);
  for (let k = 0; k < 7; k++) F.box(1.9, 0.002, 0.006, 0, 0.014, -0.8 + k * 0.26, dark(P5.shellD, 0.92));
  // le hangar : la voûte tressée, son portail, l'aéroglisseur qui en sort
  vault(F, -0.42, -0.52, 0.9, 0.36, 0.4);
  F.box(0.3, 0.22, 0.012, -0.42, 0.012, -0.16, P5.neon2, 0, true);
  for (const s of [-1, 1]) F.box(0.05, 0.3, 0.04, -0.42 + s * 0.2, 0.012, -0.16, P5.shell);
  const H = F.sub(-0.42, 0.03, 0.04, 0.1);
  H.add(new THREE.CapsuleGeometry(0.06, 0.16, 2, 6).rotateZ(PI / 2).scale(1, 0.5, 1.1), 0, 0.03, 0, P1.nightBlue);
  H.add(new THREE.SphereGeometry(0.04, 6, 3, 0, PI * 2, 0, PI / 2).scale(1.2, 0.8, 1), 0.04, 0.05, 0, P5.pearlGlass);
  H.add(new THREE.TorusGeometry(0.12, 0.006, 3, 14).rotateX(PI / 2).scale(1.2, 1, 0.8), 0, 0.0, 0, P5.neon, 0, 'neon');
  // le quartier des gardes : coque basse et longue sur pilotis, verre perle, voile tendue, la passerelle
  stilts(F, 0.5, -0.62, 0.5, 0.2, 0.12, P5.shellD, 0.012);
  nacreShell(F, 0.5, 0.12, -0.62, 0.5, 0.22, 0.2, P5.weave);
  F.box(0.12, 0.014, 0.3, 0.5, 0.11, -0.28, P5.shell);
  // le mât de veille : fût effilé de lamelles, la nacelle-lentille, la voile, l'anneau d'étoiles
  F.cyl(0.05, 0.08, 1.1, 8, 0.82, 0.012, 0.2, P5.weave);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; pole(F, [0.82 + Math.sin(a) * 0.085, 0.012, 0.2 + Math.cos(a) * 0.085], [0.82 + Math.sin(a) * 0.055, 1.1, 0.2 + Math.cos(a) * 0.055], 0.007, k % 2 ? P5.shell : P5.shellD); }
  nacreShell(F, 0.82, 1.1, 0.2, 0, 0.16, 0.1, P5.shell);
  starRing(F, 0.82, 1.24, 0.2, 0.14, 0.005); F.sphere(0.02, 0.82, 1.28, 0.2, P5.neon2, 1, 'neon');
  F.fig(0.86, 0.26, P1.nightBlue, 0.6, false, 'idle', 1.17);
  bigSail(F, 0.74, 0.3, 0.12, 0.6, 0.32, -2.4);
  // l'anneau d'exercice : piste cerclée de néon, les gardes en rang, leur chef, les cerceaux de néon
  F.cyl(0.36, 0.36, 0.014, 14, -0.24, 0.012, 0.5, P5.shell); starRing(F, -0.24, 0.03, 0.5, 0.34, 0.006);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) F.fig(-0.4 + i * 0.12, 0.42 + j * 0.1, P1.nightBlue, PI / 2);
  F.fig(-0.02, 0.52, P5.shell, -PI / 2);
  for (const x of [-0.6, 0.12]) { F.add(new THREE.TorusGeometry(0.06, 0.005, 3, 10), x, 0.1, 0.84, P5.neon, 0, 'neon'); F.box(0.008, 0.04, 0.008, x, 0.012, 0.84, P5.shellD); }
  // le mur de lamelles de nacre au fond, son liseré, les deux pylônes du bouclier aux bouts
  for (let k = 0; k < 18; k++) F.box(0.03, 0.16 + (k % 3) * 0.03, 0.02, -0.86 + k * 0.1, 0.012, -0.94, k % 2 ? P5.shell : P5.weave);
  F.box(1.76, 0.008, 0.024, -0.01, 0.16, -0.94, P5.neon, 0, 'neon');
  for (const x of [-0.94, 0.94]) {
    F.cyl(0.03, 0.045, 0.72, 6, x, 0.012, -0.94, P5.shellD);
    for (const y of [0.3, 0.52, 0.7]) F.add(new THREE.TorusGeometry(0.05, 0.005, 3, 10).rotateX(PI / 2), x, y, -0.94, P5.neon, 0, 'neon');
    F.sphere(0.035, x, 0.76, -0.94, P5.neon2, 1, 'neon');
  }
  // le parcours d'exercice : les haies de lumière, le mur à grimper et ses prises, les gardes qui s'entraînent
  for (let k = 0; k < 3; k++) { const z = -0.18 + k * 0.16; for (const s of [-1, 1]) F.box(0.012, 0.08, 0.012, 0.3 + s * 0.08, 0.012, z, P5.shellD); F.box(0.17, 0.008, 0.008, 0.3, 0.09, z, P5.neon, 0, 'neon'); }
  F.box(0.04, 0.26, 0.2, 0.08, 0.012, 0.0, P5.weave); for (let k = 0; k < 6; k++) F.sphere(0.008, 0.102, 0.05 + (k % 3) * 0.07, -0.06 + Math.floor(k / 3) * 0.1, k % 2 ? 0xe0a03a : P1.nightBlue, 1);
  F.fig(0.3, 0.06, P1.nightBlue, PI / 2, false, 'run'); F.fig(0.14, 0.06, P1.nightBlue, -PI / 2);
  // les gardes à la porte du hangar, le banc sous la voile où l'on se repose
  for (const x of [-0.66, -0.18]) F.fig(x, -0.1, P1.nightBlue, 0);
  shadeSail(F, 0.4, 0.4, 0.3, 0.2, 0.22); seat(F, 0.4, 0.4, PI, P5.shell, 0.22); F.fig(0.36, 0.42, P1.nightBlue, PI, true); F.fig(0.46, 0.42, cloth(5, 1), PI, true);
  // l'aire des drones de veille, les bornes, les lanternes, le drapeau, les coraux
  dronePad(F, 0.48, 0.72, 0.2, [[-0.05, 0.0], [0.07, 0.05]], P1.nightBlue);
  for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.92, 0.92]] as number[][]) shellLamp(F, x, z, 0.32);
  flag(F, -0.9, 0.2, 0.72, P5.shellD);
  coralGarden(F, -0.86, -0.08, 0.08, seed, 5); coralGarden(F, 0.18, -0.92, 0.08, seed + 1, 5);
  palm(F, 0.06, -0.9, 0.56);
}

// ---------- Le refuge (alpine) ----------

/** Moderne : la station de la vallée, chalet de béton et de lattes au toit papillon, sa terrasse sur la cascade, la gare du téléphérique et sa cabine qui monte à la crête, les fougères arborescentes, les randonneurs */
function alpine4(F: Fr, v: number) {
  const seed = 14600 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  cascade(F, 0.6, -0.78, 0.7, seed);
  // la crête : la falaise de basalte au fond à gauche, son pylône d'acier et la gare d'arrivée
  for (let i = 0; i < 6; i++) { const t = (k: number) => hash2(i, k, seed + 3); F.add(new THREE.DodecahedronGeometry(0.2 + t(1) * 0.08, 0).scale(1, 1.4, 0.9), -0.85 + t(2) * 0.4, 0.2, -0.85 + t(3) * 0.1, t(4) > 0.5 ? P0.basalt : P0.basaltL, t(5) * 3); }
  F.box(0.24, 0.14, 0.2, -0.72, 0.5, -0.86, P4.concrete); slatRoof(F, -0.72, 0.66, -0.86, 0.3, 0.24, 0.04);
  // le chalet : béton blanc, bande de vitres, frise de tapa, toit papillon de lattes, panneaux solaires
  const T = concreteBlock(F, -0.2, -0.22, 0.8, 0.44, 0.28, { door: -0.2 });
  butterfly(F, -0.2, T.y + 0.02, -0.22, 0.9, 0.52, 0.08);
  solarAt(F, -0.38, T.y + 0.07, -0.3, 2, 0.14, 0.1);
  chimney(F, 0.1, T.y, -0.3, 0.12, 0);
  // la terrasse de lattes devant, les parasols de pandanus, les tables, ceux qui boivent un café
  F.box(0.86, 0.03, 0.3, -0.2, 0.012, 0.16, P4.glulam);
  for (let k = 0; k < 7; k++) F.box(0.004, 0.031, 0.3, -0.56 + k * 0.12, 0.012, 0.16, P4.glulamD);
  for (const x of [-0.46, -0.06]) { F.cyl(0.004, 0.004, 0.24, 3, x, 0.04, 0.18, P4.glulamD); F.add(new THREE.ConeGeometry(0.12, 0.06, 7), x, 0.3, 0.18, P0.thatch); F.cyl(0.04, 0.04, 0.01, 6, x, 0.1, 0.18, P4.concrete); F.fig(x - 0.07, 0.2, cloth(4, x > -0.3 ? 1 : 3), PI / 2, true, 'idle', 0.04); F.fig(x + 0.07, 0.16, cloth(4, 2), -PI / 2, true, 'idle', 0.04); }
  // la gare du téléphérique : quai de béton, pylône d'acier, le câble jusqu'à la crête, la cabine qui monte
  F.box(0.3, 0.08, 0.24, 0.62, 0.012, 0.3, P4.concrete);
  F.box(0.04, 0.5, 0.04, 0.62, 0.09, 0.2, P4.steel); F.box(0.2, 0.03, 0.04, 0.62, 0.58, 0.2, P4.steel);
  F.cyl(0.04, 0.04, 0.02, 8, 0.62, 0.6, 0.2, P1.nightBlue);
  for (const dx of [-0.03, 0.03]) pole(F, [0.62 + dx, 0.6, 0.2], [-0.72 + dx, 0.66, -0.86], 0.003, BARS, 3);
  const CX = 0.0, CY = 0.6, CZ = -0.3;
  F.box(0.004, 0.06, 0.004, CX, CY - 0.02, CZ, BARS);
  F.box(0.1, 0.08, 0.08, CX, CY - 0.1, CZ, P1.nightBlue); F.box(0.104, 0.04, 0.084, CX, CY - 0.08, CZ, P4.glass, 0, true);
  F.box(0.1, 0.07, 0.08, 0.62, 0.1, 0.32, 0xf4f0e8); F.box(0.104, 0.035, 0.084, 0.62, 0.13, 0.32, P4.glass, 0, true);
  // le sentier de pierres, le poteau des sentiers, les randonneurs, la jeep, les fougères et les gingembres
  stonePath(F, [[-0.2, 0.36], [0.1, 0.56], [0.4, 0.72], [0.62, 0.92]], seed);
  carvedPost(F, 0.3, 0.42, 0.42, 0.016, true);
  for (const [y, a, c] of [[0.36, 0.6, P3.paintGreen], [0.3, -0.7, P4.concrete], [0.24, 2.2, P3.paintRust]] as V3[]) F.add(new THREE.BoxGeometry(0.14, 0.032, 0.008).translate(0.07, 0, 0), 0.3, y, 0.42, c, a);
  for (const [x, z, k, r] of [[0.12, 0.6, 0, -2.4], [0.24, 0.7, 2, -2.6], [0.66, 0.46, 4, 2.8]] as number[][]) { F.fig(x, z, cloth(4, k), r); F.box(0.05, 0.07, 0.035, x - Math.sin(r) * 0.03, 0.1, z - Math.cos(r) * 0.03, k ? P3.paintRust : P1.nightBlue, r); }
  car(F, -0.62, 0.66, 0.3, 0x6a7a5a);
  treeFern(F, 0.92, -0.3, 0.44, 1); treeFern(F, -0.9, -0.3, 0.4, 2); treeFern(F, 0.9, 0.6, 0.38, 3);
  for (const [x, z] of [[0.24, -0.6], [-0.86, 0.3], [0.92, 0.1]]) bush(F, x, z, 0.8, 0xd8384a);
  palm(F, -0.88, 0.88, 0.64); modernLamp(F, 0.36, 0.2, 0.3);
}

/** Futuriste : la station des crêtes, la coque nacrée sur pilotis au-dessus de la vasque, la nacelle-capsule qui file sur son câble de lumière, la voile, les marcheurs, les fougères */
function alpine5(F: Fr, v: number) {
  const seed = 14700 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  cascade(F, 0.55, -0.8, 0.74, seed);
  for (let i = 0; i < 6; i++) { const t = (k: number) => hash2(i, k, seed + 3); F.add(new THREE.DodecahedronGeometry(0.2 + t(1) * 0.08, 0).scale(1, 1.5, 0.9), -0.85 + t(2) * 0.4, 0.22, -0.85 + t(3) * 0.1, t(4) > 0.5 ? P0.basalt : P0.basaltL, t(5) * 3); }
  // la gare d'arrivée de la crête : petite lentille de nacre et son anneau
  nacreShell(F, -0.72, 0.56, -0.84, 0.1, 0.14, 0.12, P5.shell);
  starRing(F, -0.72, 0.72, -0.84, 0.12, 0.004);
  // la station : coque nacrée longue sur pilotis, verre perle, terrasse de nacre, voile tendue
  stilts(F, -0.18, -0.18, 0.5, 0.22, 0.16, P5.shellD, 0.012);
  nacreShell(F, -0.18, 0.16, -0.18, 0.5, 0.26, 0.26, P5.shell);
  F.box(0.8, 0.02, 0.26, -0.18, 0.15, 0.2, P5.weave);
  for (let k = 0; k < 6; k++) F.box(0.004, 0.021, 0.26, -0.5 + k * 0.13, 0.15, 0.2, P5.shellD);
  F.box(0.8, 0.008, 0.008, -0.18, 0.24, 0.33, P5.neon, 0, 'neon');
  for (const x of [-0.5, 0.1]) { stool(F.sub(0, 0.17, 0), x - 0.06, 0.2); F.fig(x, 0.22, cloth(5, x > 0 ? 1 : 3), PI, true, 'idle', 0.17); }
  shadeSail(F.sub(0, 0.17, 0), -0.2, 0.2, 0.4, 0.2, 0.2);
  // le câble de lumière, ses deux mâts de nacre, la capsule qui file
  F.cyl(0.02, 0.03, 0.66, 6, 0.62, 0.012, 0.3, P5.shellD); F.sphere(0.03, 0.62, 0.68, 0.3, P5.neon2, 1, 'neon');
  pole(F, [0.62, 0.66, 0.3], [-0.72, 0.68, -0.84], 0.004, P5.neon);
  F.add(new THREE.CapsuleGeometry(0.04, 0.06, 2, 6).rotateZ(PI / 2), 0.0, 0.56, -0.24, P5.shell); F.box(0.08, 0.03, 0.084, 0.0, 0.55, -0.24, P5.pearlGlass, 0, true);
  F.box(0.004, 0.06, 0.004, 0.0, 0.6, -0.24, P5.shellD);
  F.cyl(0.14, 0.16, 0.04, 10, 0.62, 0.012, 0.3, P5.shell); starRing(F, 0.62, 0.06, 0.3, 0.14, 0.004);
  // les marcheurs, le sentier lumineux, le poteau des sentiers, le drone, les fougères
  for (let k = 0; k < 7; k++) F.box(0.08, 0.01, 0.05, 0.1 + k * 0.08, 0.014, 0.5 + k * 0.06, k % 2 ? P5.shell : P5.weave, -0.6);
  for (const [x, z, k, r] of [[0.2, 0.6, 0, -2.4], [0.36, 0.7, 2, -2.6], [0.72, 0.5, 4, 2.6]] as number[][]) { F.fig(x, z, cloth(5, k), r); F.box(0.05, 0.07, 0.035, x - Math.sin(r) * 0.03, 0.1, z - Math.cos(r) * 0.03, k ? P5.weave : P1.nightBlue, r); }
  carvedPost(F, 0.3, 0.42, 0.42, 0.016, true); starRing(F, 0.3, 0.46, 0.42, 0.04, 0.003);
  F.box(0.05, 0.01, 0.05, -0.5, 0.86, 0.5, P5.shellD); for (const s of [-1, 1]) for (const t of [-1, 1]) F.cyl(0.012, 0.012, 0.003, 8, -0.5 + s * 0.03, 0.87, 0.5 + t * 0.03, P5.neon, 'neon');
  treeFern(F, 0.92, -0.3, 0.44, 1); treeFern(F, -0.9, -0.3, 0.4, 2); treeFern(F, 0.9, 0.62, 0.38, 3); treeFern(F, -0.4, 0.76, 0.36, 4);
  for (const [x, z] of [[-0.86, 0.3], [0.92, 0.1]] as number[][]) bush(F, x, z, 0.8, 0xd8384a);
  for (const [x, z] of [[-0.9, 0.9], [0.92, 0.92]] as number[][]) shellLamp(F, x, z, 0.3);
  solarSail(F, -0.88, 0.012, 0.0, 0.44, 0.8);
}

// ---------- Le château d'eau (watertower) ----------

/** Moderne : la coupe de béton blanc sur son fût dans ses côtes de bois dressées, la ceinture de tapa, le petit toit en coque, la pompe au toit papillon, la fontaine où l'on remplit les bidons */
function watertower4(F: Fr, v: number) {
  const seed = 14800 + v, X = 0, Z = -0.08;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.box(0.5, 0.006, 0.5, X, 0.012, Z, CONC);
  // le fût et ses côtes dressées, la coupe, sa ceinture de tapa, le toit en coque, l'antenne
  F.cyl(0.06, 0.08, 0.6, 8, X, 0.012, Z, P4.concrete);
  staves(F, X, Z, 0.14, 0.58, 0, PI * 2 * (7 / 8), 8, P4.glulam, false);
  shell(F, X, 0.56, Z, 0, [[0.06, 0], [0.22, 0.14], [0.25, 0.28], [0.24, 0.34]], P4.concrete, { segs: 6, cap: 'top' });
  tapaRing(F, X, 0.79, Z, 0.25, 22, 0.02);
  F.cyl(0.25, 0.25, 0.02, 12, X, 0.71, Z, P1.nightBlue);
  hullRoof(F, X, 0.9, Z, 0.0, 0.2, 0.1, P4.glulam, P4.glulamD);
  F.cyl(0.003, 0.003, 0.16, 3, X + 0.06, 0.98, Z, P4.steel); F.sphere(0.008, X + 0.06, 1.14, Z, 0xff6a5a, 1);
  for (let k = 0; k < 9; k++) F.box(0.04, 0.004, 0.004, X, 0.08 + k * 0.06, Z + 0.09, P4.steel);
  // la petite maison de la pompe, son toit papillon, ses panneaux, le tuyau
  F.box(0.22, 0.16, 0.18, -0.3, 0.012, -0.32, P4.concrete);
  tapa(F, -0.3, 0.13, -0.228, 0.2, 0.024);
  butterfly(F, -0.3, 0.18, -0.32, 0.28, 0.24, 0.04);
  solarAt(F, 0.3, 0.012, -0.36, 2, 0.12, 0.08);
  pole(F, [-0.19, 0.06, -0.32], [X - 0.06, 0.06, Z], 0.01, P4.steel);
  // la fontaine du village : la borne, le bac, ceux qui remplissent leurs bidons, le vélo
  F.box(0.06, 0.16, 0.06, 0.24, 0.012, 0.22, P4.concrete); F.box(0.02, 0.02, 0.04, 0.24, 0.13, 0.26, P4.steel);
  F.box(0.2, 0.04, 0.1, 0.24, 0.012, 0.32, P4.concreteD); F.box(0.18, 0.004, 0.08, 0.24, 0.052, 0.32, WATER);
  for (const [x, c] of [[0.16, 0xe0b04a], [0.32, P1.nightBlue], [0.38, 0xe0b04a]] as number[][]) F.box(0.04, 0.06, 0.03, x, 0.012, 0.42, c);
  F.fig(0.12, 0.3, cloth(4, 1), PI / 2); F.fig(0.36, 0.22, cloth(4, 2), -2.4); kid(F, 0.0, 0.36, cloth(4, 3), 0.6, 'cheer');
  bike(F, -0.3, 0.3, P3.paintBlue, 0.4);
  // le jardin de taros au pied, les cordylines, le cocotier, le lampadaire
  taroPatch(F, -0.3, 0.12, 0.22, 0.16, seed);
  cordylines(F, 0.0, 0.44, 0.4, seed);
  palm(F, 0.4, -0.38, 0.58); modernLamp(F, -0.42, 0.42, 0.3);
}

/** Futuriste : le réservoir suspendu, la lentille de nacre tenue par trois côtes courbes au-dessus d'un bassin cerclé de néon, les gouttes qui luisent, le jardin d'algues */
function watertower5(F: Fr, v: number) {
  const seed = 14900 + v, X = 0, Z = -0.06;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, P5.shellD);
  F.cyl(0.32, 0.34, 0.04, 14, X, 0.012, Z, P5.shell); F.cyl(0.29, 0.29, 0.006, 14, X, 0.05, Z, WATER); starRing(F, X, 0.056, Z, 0.29, 0.005);
  // les trois côtes courbes qui montent du bassin et tiennent la lentille
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2 + PI / 6, p = (r: number, y: number): V3 => [X + Math.sin(a) * r, y, Z + Math.cos(a) * r];
    pole(F, p(0.3, 0.05), p(0.33, 0.35), 0.018, P5.shell); pole(F, p(0.33, 0.35), p(0.28, 0.62), 0.016, P5.shell); pole(F, p(0.28, 0.62), p(0.18, 0.78), 0.014, P5.weave);
    F.box(0.006, 0.3, 0.014, X + Math.sin(a) * 0.335, 0.2, Z + Math.cos(a) * 0.335, P5.neon, a, 'neon');
  }
  nacreShell(F, X, 0.72, Z, 0, 0.26, 0.24, P5.shell);
  F.cyl(0.004, 0.004, 0.14, 3, X, 0.96, Z, P5.shellD); F.sphere(0.016, X, 1.1, Z, P5.neon2, 1, 'neon');
  // la colonne d'eau qui descend, les gouttes de lumière
  F.cyl(0.02, 0.02, 0.66, 6, X, 0.056, Z, P5.pearlGlass, true);
  for (let k = 0; k < 5; k++) F.sphere(0.01, X + 0.04 * Math.sin(k * 2.3), 0.1 + k * 0.12, Z + 0.04 * Math.cos(k * 2.3), P5.neon2, 1, 'neon');
  // les jardins d'algues en gradins, les gens, la borne, les lanternes, le cocotier
  for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) F.sphere(0.022, -0.36 + k * 0.08, 0.03 + r * 0.02, 0.36 + r * 0.06, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7);
  F.box(0.05, 0.14, 0.05, 0.3, 0.012, 0.3, P5.shell); F.box(0.04, 0.01, 0.01, 0.3, 0.12, 0.33, P5.neon, 0, 'neon');
  F.fig(0.2, 0.36, cloth(5, 1), 2.4); kid(F, 0.36, 0.4, cloth(5, 3), -2.6, 'cheer'); F.fig(-0.2, 0.3, cloth(5, 2), 0.6);
  for (const [x, z] of [[-0.44, -0.08], [0.4, -0.4]] as number[][]) shellLamp(F, x, z, 0.28);
  coralGarden(F, -0.38, 0.12, 0.06, seed, 4);
  // le pavillon de la pompe : petite lentille sur pilotis, sa conduite de lumière vers le bassin
  stilts(F, -0.32, -0.36, 0.06, 0.08, 0.06, P5.shellD, 0.008, 2);
  nacreShell(F, -0.32, 0.06, -0.36, 0.06, 0.1, 0.1, P5.weave, { neon: false });
  F.box(0.05, 0.05, 0.006, -0.32, 0.08, -0.26, P5.pearlGlass, 0, true);
  lath(F, [-0.24, 0.06, -0.3], [-0.16, 0.06, -0.22], 0.01, P5.pearlGlass);
  // les gradins d'algues derrière le bassin, en arc, les enfants assis sur la margelle, le banc et sa voile
  for (let k = 0; k < 7; k++) { const a = PI + (k - 3) * 0.32; F.sphere(0.024, X + Math.sin(a) * 0.4, 0.03 + (k % 2) * 0.015, Z + Math.cos(a) * 0.4, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7); }
  kid(F, 0.12, 0.24, cloth(5, 0), PI, 'idle'); kid(F, -0.1, 0.25, cloth(5, 4), PI * 0.9, 'cheer');
  F.sub(0, 0.05, 0).fig(0.26, 0.14, cloth(5, 3), -2.4, true);
  F.box(0.14, 0.012, 0.04, 0.0, 0.05, 0.42, P5.shell); F.fig(0.0, 0.44, cloth(5, 1), PI, true);
  palm(F, 0.42, 0.06, 0.56);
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
  carworks: { 3: (F, o) => carworks3(F, o.v % 3), 4: (F, o) => carworks4(F, o.v % 3), 5: (F, o) => carworks5(F, o.v % 3) },
  refinery: { 3: (F, o) => refinery3(F, o.v % 3), 4: (F, o) => refinery4(F, o.v % 3), 5: (F, o) => refinery5(F, o.v % 3) },
  concord: { 2: (F, o) => concord2(F, o.v % 3), 3: (F, o) => concord3(F, o.v % 3), 4: (F, o) => concord4(F, o.v % 3), 5: (F, o) => concord5(F, o.v % 3) },
  mine: { 2: (F, o) => mine2(F, o.v % 3) },
  harbor: { 4: (F, o) => harbor4(F, o.v % 3) },
  lighthouse: { 4: (F, o) => lighthouse4(F, o.v % 3) },
  wall: { 4: (F, o) => rampWall(F.p, o.mask ?? 0, 4) },
  gate: { 4: (F, o) => rampGate(F.p, o.mask ?? 0, 4) },
  embassy: { 4: (F, o) => embassy4(F, o.v % 3) },
  barracks: { 5: (F, o) => barracks5(F, o.v % 3) },
  alpine: { 4: (F, o) => alpine4(F, o.v % 3), 5: (F, o) => alpine5(F, o.v % 3) },
  watertower: { 4: (F, o) => watertower4(F, o.v % 3), 5: (F, o) => watertower5(F, o.v % 3) },
  statue: { 4: (F, o) => statue4(F, o.v % 3) },
};

/** La taille pour laquelle chaque sorte est dessinée (une ancienne restée plus petite garde le modèle commun recoloré) */
const SIZE: Partial<Record<KindId, number>> = {
  carworks: 2, refinery: 3, concord: 2, mine: 2, harbor: 3, lighthouse: 2, wall: 1, gate: 1, embassy: 2, barracks: 2, alpine: 2, watertower: 1, statue: 1,
};

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const d = DRAW[kind]?.[age];
  if (!d || size !== SIZE[kind]) return false;
  d(F, o);
  return true;
}
