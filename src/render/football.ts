import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { quad, type ModelKit, type V3, PI, SKIN, HAIR } from './frame';
import { Lean, C, LEAF, IRON, H, dk, barrel, dog, horse, ladder } from './maquette';
import { folk } from './barber';
import { lampPost, tree } from './police';
import { ground, paving, tufts } from './stable';
import { TEAM_A, TEAM_B, TEAM_BANNER, TEAM_EMBLEM, TEAM_FLAG, team } from './teamPaint';

/**
 * Le stade de football (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 14g, 25 déc. 2026), âges 3 à 5, de -1,5 à
 * 1,5, l'entrée vers +z. Le match (`shows/football.ts`) se joue par-dessus : la pelouse, ses buts et sa hauteur sont ceux de son
 * `pitch`, les joueurs entrent par le tunnel du fond (-z), et la foule du match agite ses écharpes aux places de `footSeats`,
 * d'où `footSpots` (`shows/common.ts`) tire les siennes : le modèle et le geste ne peuvent plus se quitter.
 * - Âge industriel, la palissade : le stade du dimanche, sa tribune de brique et de bois en fer à cheval. Devant, une simple
 *   palissade, et derrière elle tous ceux qui n'ont pas payé, perchés sur ce qu'ils ont trouvé.
 * - Époque moderne, l'écharpe : le toit de la cathédrale est une écharpe géante aux couleurs du village, dont les deux bouts à
 *   franges pendent de part et d'autre de l'entrée.
 * - Âge futuriste, le ballon ouvert : le stade est un ballon géant qui s'ouvre panneau par panneau, et que l'on regonfle à la
 *   pompe avant chaque match.
 */
const WHITE = 0xf6f4ee, LIT = 0xffe2a0, INK = 0x26262e;

// ---------- l'ovale, ses gradins et sa foule (servent aussi au stade d'athlétisme et au circuit) ----------

/** Aplatissement des ovales : le petit axe (z) vaut `OV` fois le grand (x) */
export const OV = 0.82;
/**
 * Surface tendue sur l'ovale, de l'angle `t0` à `t1` (0 vers +x, PI / 2 vers +z) : le profil (rayon, hauteur) peut changer d'un
 * bout à l'autre (`u` de 0 à 1). Sa face visible est à gauche quand on parcourt le profil de dedans en dehors : le dessus d'une
 * marche ; `back` montre l'autre. `color(j, i)` : la bande j du profil, le pan i
 */
export function loft(f: Lean, n: number, t0: number, t1: number, prof: (u: number) => [number, number][], color: number | ((j: number, i: number) => number | null), glow: Glow = false, back = false, ov = OV, cz = 0) {
  loftOn((r, y, t) => f.w(r * Math.cos(t), y, cz + ov * r * Math.sin(t)), f.p, n, t0, t1, prof, color, glow, back);
}
/** La même surface sur une autre courbe : `at(rayon, hauteur, angle)` donne le point */
export function loftOn(at: (r: number, y: number, t: number) => V3, p: Parts, n: number, t0: number, t1: number, prof: (u: number) => [number, number][], color: number | ((j: number, i: number) => number | null), glow: Glow = false, back = false) {
  const ring = (i: number) => prof(i / n).map(([r, y]) => at(r, y, t0 + ((t1 - t0) * i) / n));
  let a = ring(0);
  for (let i = 0; i < n; i++) {
    const b = ring(i + 1);
    for (let j = 0; j + 1 < a.length; j++) {
      const c = typeof color === 'number' ? color : color(j, i); if (c === null) continue;
      if (back) quad(p, a[j], a[j + 1], b[j + 1], b[j], c, glow); else quad(p, a[j], b[j], b[j + 1], a[j + 1], c, glow);
    }
    a = b;
  }
}
/** Un étage de gradins : premier rayon, hauteur du sol, rangs, profondeur et hauteur d'une marche, angles, places par rang au mètre */
export interface Tier { r: number; y: number; rows: number; dr: number; dy: number; t0: number; t1: number; gap: number }
export interface Seat { x: number; y: number; z: number; ry: number; t: number; tier: number; row: number; i: number }
/** Les places d'un étage, `skip(t, rang)` : là où passe un escalier ou un tunnel */
export function seatsOf(T: Tier, tier: number, skip: (x: number, z: number, row: number) => boolean = () => false, ov = OV, cz = 0): Seat[] {
  const out: Seat[] = [];
  for (let s = 0; s < T.rows; s++) {
    const r = T.r + (s + 0.5) * T.dr, n = Math.round(((T.t1 - T.t0) * r * 0.92) / T.gap);
    for (let i = 0; i < n; i++) {
      const t = T.t0 + ((i + 0.5 + (s % 2) * 0.35 - 0.17) / n) * (T.t1 - T.t0), x = r * Math.cos(t), z = cz + ov * r * Math.sin(t);
      if (!skip(x, z, s)) out.push({ x, y: T.y + (s + 1) * T.dy, z, ry: Math.atan2(-Math.cos(t), -Math.sin(t) / ov), t, tier, row: s, i });
    }
  }
  return out;
}
/** Les marches d'un étage : la contremarche puis le siège, une couleur par bloc */
export function steps(f: Lean, T: Tier, n: number, seat: (row: number, i: number) => number, riser: number, ov = OV, cz = 0) {
  const prof: [number, number][] = [[T.r, 0]]; for (let s = 0; s < T.rows; s++) prof.push([T.r + s * T.dr, T.y + (s + 1) * T.dy], [T.r + (s + 1) * T.dr, T.y + (s + 1) * T.dy]);
  loft(f, n, T.t0, T.t1, () => prof, (j, i) => (j % 2 ? seat((j - 1) / 2, i) : riser), false, false, ov, cz);
}
/**
 * Un spectateur de loin en loin (quatorze triangles) : un buste en pointe, une tête dont le dessus et l'arrière sont les cheveux.
 * `up` : les bras au ciel ; `hat` : une casquette ; une écharpe tendue à bout de bras si `scarf`
 */
export function pawn(g: Lean, x: number, y: number, z: number, ry: number, c: number, h: number, o: { up?: boolean; hat?: number; scarf?: number } = {}) {
  const q = g.sub(x, z, ry), skin = SKIN[Math.floor(H(h, 1) * 4)], hair = o.hat ?? HAIR[Math.floor(H(h, 2) * 4)];
  q.add(new THREE.CylinderGeometry(0.006, 0.036, 0.074, 4, 1, true).rotateY(PI / 4).scale(1.1, 1, 0.75), 0, y + 0.037, 0, c);
  q.shell('tbd', 0.03, 0.03, 0.028, 0, y + 0.062, 0, skin); q.shell('rlbf', 0.0302, 0.0302, 0.0282, 0, y + 0.062, 0, hair);
  if (o.up || o.scarf !== undefined) for (const s of [-1, 1]) q.tube([s * 0.016, y + 0.048, 0], [s * 0.034, y + 0.115, 0.01], 0.007, c, false, 3);
  if (o.scarf !== undefined) q.shell('bt', 0.085, 0.02, 0.005, 0, y + 0.108, 0.01, o.scarf);
}
/** Une place est-elle prise ? `fill` : la part des places tenues */
export const taken = (s: Seat, fill: number, seed: number) => H(s.i * 7 + s.row * 131 + s.tier * 57, seed) <= fill;
/** La foule : les places tenues, par paquets qui se lèvent l'un après l'autre (la ola fait le tour) */
export function crowd(K: ModelKit, f: Lean, seats: Seat[], fill: number, seed: number, draw: (g: Lean, s: Seat, h: number) => void) {
  const packs = new Map<number, Seat[]>();
  for (const s of seats) { if (!taken(s, fill, seed)) continue; const k = Math.floor(s.t / 0.42) * 10 + s.tier; packs.set(k, [...(packs.get(k) ?? []), s]); }
  for (const [, list] of packs) {
    const m = list[Math.floor(list.length / 2)], all = (q: Parts) => { const g = f.on(q, [0, 0, 0]); for (const s of list) draw(g, s, s.i * 7 + s.row * 131 + s.tier * 57); };
    if (K.fan) K.fan(all, f.w(m.x, m.y, m.z), [0, 0, 1], 0, 0.3, -m.t * 1.5, 0.014); else all(f.p);
  }
}

// ---------- les gradins de chaque âge ----------

const L3 = PI - 0.38, R3 = 2 * PI + 0.38;
/** Les étages de gradins de l'âge (repère de `Lean`, 0,012 plus bas que celui du bâtiment) */
const TIERS: Record<number, Tier[]> = {
  3: [{ r: 0.86, y: 0.03, rows: 4, dr: 0.062, dy: 0.04, t0: L3, t1: R3, gap: 0.1 }, { r: 1.13, y: 0.24, rows: 3, dr: 0.065, dy: 0.055, t0: PI * 1.17, t1: PI * 1.83, gap: 0.1 }],
  4: [{ r: 0.9, y: 0.03, rows: 4, dr: 0.052, dy: 0.036, t0: 0, t1: 2 * PI, gap: 0.112 }, { r: 1.13, y: 0.25, rows: 4, dr: 0.058, dy: 0.055, t0: PI - 0.42, t1: 2 * PI + 0.42, gap: 0.112 }],
  5: [{ r: 0.9, y: 0.03, rows: 4, dr: 0.052, dy: 0.036, t0: 0, t1: 2 * PI, gap: 0.112 }, { r: 1.13, y: 0.25, rows: 3, dr: 0.055, dy: 0.055, t0: PI - 0.1, t1: 2 * PI + 0.1, gap: 0.112 }],
};
const ageOf = (age: number) => Math.min(5, Math.max(3, age));
/** Les places tenues, à chaque âge : leur part, et la graine qui les tire */
const FILL: Record<number, [number, number]> = { 3: [0.82, 21], 4: [0.74, 61], 5: [0.88, 81] };
/** Les spectateurs du stade, tunnel des joueurs dégagé : le modèle les assoit, le match lève leurs écharpes (`footSpots`) */
export function footSeats(age: number): Seat[] {
  const a = ageOf(age); return TIERS[a].flatMap((T, k) => seatsOf(T, k, (x, z, row) => k === 0 && Math.abs(x) < 0.13 && z < 0 && row < 3)).filter((s) => taken(s, ...FILL[a]));
}

// ---------- la pelouse ----------

const flat = (f: Lean, w: number, d: number, x: number, y: number, z: number, c: number, glow: Glow = false) => f.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), x, y, z, c, glow);
/** Le terrain du match : bandes tondues, lignes, buts et leurs filets, drapeaux de coin. `lit` : éclairé la nuit par les projecteurs */
function pitch(f: Lean, hx: number, hz: number, a: number, b: number, line: number, lit: Glow, far = false) {
  const n = far ? 5 : 10; for (let k = 0; k < n; k++) flat(f, (2 * hx + 0.06) / n + 0.0005, 2 * hz + 0.06, -hx - 0.03 + ((k + 0.5) * (2 * hx + 0.06)) / n, 0.01, 0, k % 2 ? a : b, lit);
  const L = (w: number, d: number, x: number, z: number) => flat(f, w, d, x, 0.0125, z, line, lit);
  for (const s of [-1, 1]) { L(2 * hx + 0.01, 0.01, 0, s * hz); L(0.01, 2 * hz, s * hx, 0); if (far) continue; L(0.01, 0.4, s * (hx - 0.2), 0); L(0.01, 0.2, s * (hx - 0.08), 0); for (const u of [-1, 1]) { L(0.2, 0.01, s * (hx - 0.1), u * 0.2); L(0.08, 0.01, s * (hx - 0.04), u * 0.1); } }
  L(0.01, 2 * hz, 0, 0); f.add(new THREE.RingGeometry(0.115, 0.125, far ? 10 : 20).rotateX(-PI / 2), 0, 0.0127, 0, line, lit);
  for (const s of [-1, 1]) {
    const x = s * hx; if (far) { f.shell('b', 0.05, 0.075, 0.19, x + s * 0.025, 0.01, 0, 0xe8ecee); continue; }
    for (const u of [-1, 1]) { f.box(0.011, 0.084, 0.011, x, 0.008, u * 0.09, WHITE); f.tube([x, 0.088, u * 0.09], [x + s * 0.055, 0.012, u * 0.09], 0.0025, WHITE, false, 3); f.cyl(0.0025, 0.0025, 0.07, 3, x, 0.008, u * hz, WHITE); f.shell('tb', 0.026, 0.018, 0.003, x + 0.014, 0.06, u * hz, 0xf2c23a); }
    f.box(0.011, 0.011, 0.191, x, 0.084, 0, WHITE); for (let k = 1; k < 6; k++) f.tube([x, 0.088, -0.09 + k * 0.03], [x + s * 0.055, 0.012, -0.09 + k * 0.03], 0.0014, WHITE, false, 3); for (const t of [0.35, 0.7]) f.tube([x + s * 0.055 * t, 0.088 - 0.076 * t, -0.09], [x + s * 0.055 * t, 0.088 - 0.076 * t, 0.09], 0.0014, WHITE, false, 3);
  }
}
/** Le pré autour du terrain, en ovale */
const lawn = (f: Lean, r: number, c: number, seg: number, glow: Glow = false) => f.add(new THREE.CircleGeometry(r, seg).rotateX(-PI / 2).scale(1, 1, OV), 0, 0.002, 0, c, glow);

export function footballModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}

/* ------------------------------------------ Âge industriel : la palissade ------------------------------------------ */

const BRICK = [0xa85a42, 0x9a6248, 0xb0694a], AWNING = [0x6a4a34, 0x4a5a4a, 0x7a3e34];
/** Un mouton qui broute, tourné vers +x local */
function sheep(f: Lean, x: number, z: number, ry: number) {
  const g = f.sub(x, z, ry); g.ball(0.045, 0, 0.062, 0, 0xf2ece0, false, 1.3, 0.95, 0.95, 1); g.box(0.03, 0.026, 0.024, 0.062, 0.036, 0, 0x3a322c, false, -0.5); for (const s of [-1, 1]) for (const t of [-1, 1]) g.shell('tb', 0.01, 0.036, 0.01, t * 0.028, 0, s * 0.018, 0x3a322c);
}
/** L'omnibus à impériale, le long de x, tourné vers +x : sa caisse, ses bancs du dessus */
function omnibus(f: Lean, x: number, z: number, c: number) {
  const g = f.sub(x, z), T = dk(c, 0.75);
  g.shell('b', 0.4, 0.15, 0.17, 0, 0.055, 0, c); g.shell('', 0.46, 0.012, 0.19, 0.01, 0.205, 0, 0xf2e6c8); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) g.shell(s > 0 ? 'rlbdt' : 'rlbft', 0.07, 0.06, 0.004, -0.138 + i * 0.092, 0.125, s * 0.0865, LIT, true); g.shell('tb', 0.4, 0.014, 0.003, 0, 0.1, s * 0.087, 0xf2c84b); }
  for (const [u, r] of [[-0.13, 0.05], [0.14, 0.04]]) for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(r, r, 0.012, 10), u, r, s * 0.096, 0x3a2e28, false, 0, PI / 2); g.add(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.013, 8), u, r, s * 0.0965, 0xf2c84b, false, 0, PI / 2); }
  g.shell('b', 0.36, 0.045, 0.03, 0, 0.217, 0, T); for (const s of [-1, 1]) { g.shell('b', 0.42, 0.008, 0.006, 0, 0.262, s * 0.09, T); for (const u of [-0.2, 0, 0.2]) g.shell('tb', 0.006, 0.046, 0.006, u, 0.217, s * 0.09, T); }
  // l'escalier en colimaçon de l'arrière, le siège du cocher
  for (let i = 0; i < 4; i++) g.shell('b', 0.04, 0.008, 0.06, -0.225, 0.05 + i * 0.04, 0.06 - i * 0.035, T); g.tube([-0.245, 0.06, 0.08], [-0.245, 0.25, -0.08], 0.005, IRON, false, 3); g.shell('b', 0.06, 0.02, 0.12, 0.23, 0.14, 0, T); g.tube([0.2, 0.05, 0], [0.42, 0.07, 0], 0.006, C.wood, false, 4);
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), B = BRICK[v], W = AWNING[v], WOOD = 0xa87a50, [LOW, HIGH] = TIERS[3], rOut = 1.12, top = 0.2;
  ground(f, 0, 0.98, 1.34, 0.36, 0xc4a878, 141, -0.004, 26, 5); lawn(f, 0.875, 0x7fa656, 40); pitch(f, 0.55, 0.36, 0x6aa24c, 0x7eb45c, 0xf2f0e4, false);
  // le fer à cheval : bancs de bois, mur de brique et son chaperon, contreforts
  const bench = (s: number, i: number) => dk(WOOD, 0.86 + ((s * 5 + i * 3) % 4) * 0.07); steps(f, LOW, 36, bench, 0x7a5538);
  steps(f, HIGH, 18, bench, 0x7a5538);
  loft(f, 34, L3, R3, () => [[rOut - 0.01, top], [rOut - 0.01, 0.3], [rOut + 0.05, 0.3]], (j) => (j ? dk(B, 0.72) : dk(B, 0.9)));
  loft(f, 34, L3, R3, () => [[rOut + 0.05, 0.3], [rOut + 0.055, 0]], (_, i) => (i % 2 ? B : dk(B, 0.95)));
  for (const t of [L3, R3]) { const g = f.sub(0.995 * Math.cos(t), 0.995 * OV * Math.sin(t), -Math.atan2(OV * Math.sin(t), Math.cos(t))); g.shell('b', 0.36, 0.3, 0.05, 0.005, 0, 0.012, B); g.shell('b', 0.38, 0.022, 0.07, 0.005, 0.3, 0.012, dk(B, 0.72)); }
  for (let k = 0; k < 30; k++) { const t = L3 + ((k + 0.5) / 30) * (R3 - L3), x = (rOut + 0.06) * Math.cos(t), z = (rOut + 0.06) * OV * Math.sin(t); if (t > HIGH.t0 && t < HIGH.t1) continue; const g = f.sub(x, z, -Math.atan2(OV * Math.sin(t), Math.cos(t))); g.shell('bl', 0.03, 0.22, 0.04, 0, 0, 0, dk(B, 0.82)); }
  // la tribune haute : son mur de brique percé de fenêtres, ses poteaux, son auvent courbe et son lambrequin
  const rb = HIGH.r + HIGH.rows * HIGH.dr, a = HIGH.t0, b = HIGH.t1;
  loft(f, 18, a, b, () => [[rb, 0.4], [rb, 0.56]], dk(B, 0.88)); loft(f, 18, a, b, () => [[rb, 0.56], [rb + 0.03, 0.56], [rb + 0.05, 0]], (_, i) => (i % 2 ? B : dk(B, 0.94)));
  for (const t of [a, b]) { const g = f.sub(((HIGH.r + rb) / 2) * Math.cos(t), ((HIGH.r + rb) / 2) * OV * Math.sin(t), -Math.atan2(OV * Math.sin(t), Math.cos(t))); g.shell('b', rb - HIGH.r + 0.05, 0.5, 0.03, 0.02, 0, 0, dk(B, 0.95)); }
  for (let k = 0; k < 9; k++) { const t = a + ((k + 0.5) / 9) * (b - a), r = rb + 0.044, g = f.sub(r * Math.cos(t), r * OV * Math.sin(t), Math.atan2(Math.cos(t), Math.sin(t) / OV)); g.plate(0.1, 0.14, 0.012, 0, 0.27, 0, dk(B, 0.7)); g.plate(0.074, 0.115, 0.014, 0, 0.282, 0.001, LIT, true); g.shell('bd', 0.035, 0.56, 0.03, 0.14, 0, -0.012, dk(B, 0.82)); }
  const eave = (u: number) => 0.66 + Math.sin(u * PI) * 0.05;
  loft(f, 24, a - 0.05, b + 0.05, (u) => [[1.03, eave(u)], [1.2, eave(u) - 0.03], [1.42, eave(u) - 0.09]], (j, i) => dk(W, (j ? 0.92 : 1.06) - (i % 2) * 0.08)); loft(f, 12, a - 0.05, b + 0.05, (u) => [[1.03, eave(u) - 0.008], [1.42, eave(u) - 0.1]], dk(W, 0.55), false, true);
  loft(f, 24, a - 0.05, b + 0.05, (u) => [[1.03, eave(u) - 0.045], [1.03, eave(u) + 0.004]], (_, i) => (i % 2 ? WHITE : TEAM_A));
  for (let k = 0; k <= 6; k++) { const t = a + (k / 6) * (b - a), e = eave((t - a + 0.05) / (b - a + 0.1)), x = 1.1 * Math.cos(t), z = 1.1 * OV * Math.sin(t); f.shell('tb', 0.02, e - 0.2, 0.02, x, 0.19, z, 0x5a3e2a); if (k < 6) for (const j of [0.25, 0.75]) { const u = t + ((b - a) / 6) * j, r = 1.015; f.ball(0.02, r * Math.cos(u), eave((u - a + 0.05) / (b - a + 0.1)) - 0.062, r * OV * Math.sin(u), LIT, true, 1, 1, 1, 0); } }
  // le tunnel des joueurs
  { const z = -LOW.r * OV; f.shell('bd', 0.24, 0.16, 0.2, 0, 0, z - 0.085, B); f.plate(0.15, 0.115, 0.004, 0, 0, z + 0.0165, 0x2a2220); f.shell('b', 0.27, 0.02, 0.23, 0, 0.16, z - 0.085, dk(B, 0.72)); f.plate(0.05, 0.035, 0.004, 0, 0.12, z + 0.018, LIT, true); }
  // la foule du dimanche : casquettes et chapeaux, chaque camp de son côté
  const COL = [0x5a4a3a, 0x6a6a5a, 0x3a4a5a, 0x8a5a3a, 0xc8b48a, 0x7a3a32], HAT = [0x4a3e34, 0x2e2e34, 0xe0cc98, 0x6a5a44];
  crowd(K, f, footSeats(3), 1, 21, (g, s, h) => { const q = H(h, 5), side = s.x < 0 ? TEAM_A : 0xd8a83a; pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.4, q < 0.26 ? side : COL[Math.floor(H(h, 6) * 6)], h, { up: q > 0.86, hat: H(h, 7) < 0.6 ? HAT[Math.floor(H(h, 8) * 4)] : undefined, scarf: q > 0.8 && q < 0.86 ? side : undefined }); });
  // la palissade de planches, un peu de guingois
  const F = (t: number, r = 1.03): [number, number] => [r * Math.cos(t), r * OV * Math.sin(t)], n = 58, gate = (t: number) => t > 2.32 && t < 2.5;
  for (let k = 0; k < n; k++) { const t = 0.36 + ((k + 0.5) / n) * (PI - 0.72); if (gate(t)) continue; const [x, z] = F(t), g = f.sub(x, z, Math.atan2(Math.cos(t), Math.sin(t) / OV)); g.shell('rlb', 0.0415, 0.165 + H(k, 31) * 0.035, 0.008, 0, 0, 0, dk(0xb89468, 0.82 + H(k, 32) * 0.26), false, (H(k, 33) - 0.5) * 0.07); }
  for (const y of [0.045, 0.125]) for (let k = 0; k < 16; k++) { const t0 = 0.36 + (k / 16) * (PI - 0.72), t1 = t0 + (PI - 0.72) / 16; if (gate((t0 + t1) / 2)) continue; const [x0, z0] = F(t0, 1.018), [x1, z1] = F(t1, 1.018); f.tube([x0, y, z0], [x1, y, z1], 0.007, 0x7a5a3c, false, 3); }
  perched(f, K, v); scoreboard(f, K, B); sheep(f, -0.42, 0.55, 0.3); sheep(f, 0.62, 0.47, 2.6);
  for (const [x, z] of [[-1.38, 0.98], [1.42, 1.36], [-0.2, 1.42]] as [number, number][]) lampPost(f, x, z, 0.38); tufts(f, [[-1.3, -0.85], [1.25, -0.95], [0.9, -1.2], [-0.8, -1.25], [1.36, 0.3], [-1.38, 0.1], [0.3, 1.44]]); tree(f, -1.24, -1.12, 1.5, LEAF); tree(f, 1.22, -1.16, 1.25, dk(LEAF, 0.92));
  for (const s of [-1, 1]) { const t = s < 0 ? a : b, x = 1.16 * Math.cos(t), z = 1.16 * OV * Math.sin(t); f.cyl(0.006, 0.008, 0.36, 5, x, 0.6, z, C.darkwood); const pv = f.w(x, 0.94, z); K.sway(pv, [0, 1, 0], 0.4, 1.1).box(0.17, 0.1, 0.004, 0.09, -0.09, 0, TEAM_FLAG); }
  if (K.far) far3(K.far(), v);
}
/** Ceux qui n'ont pas payé, de gauche à droite : le guichet désert, puis chacun sur ce qu'il a trouvé */
function perched(f: Lean, K: ModelKit, v: number) {
  const N = PI, zf = (x: number) => OV * Math.sqrt(1.03 ** 2 - x * x);
  // le guichet et son employé, qui attend le client ; le portillon entrouvert
  { const g = f.sub(-1.12, 0.9, 0.35); g.shell('b', 0.2, 0.25, 0.16, 0, 0, 0, 0x4f7a5a); g.gable(0.25, 0.21, 0.07, 0, 0.25, 0, 0x8a4a3a); g.plate(0.11, 0.09, 0.004, 0, 0.12, 0.081, LIT, true); g.shell('b', 0.15, 0.012, 0.04, 0, 0.108, 0.095, C.wood); g.plate(0.12, 0.03, 0.005, 0, 0.215, 0.081, WHITE); g.plate(0.034, 0.05, 0.003, 0.005, 0.12, 0.084, 0x6a5a4a); g.plate(0.026, 0.026, 0.004, 0.005, 0.166, 0.085, SKIN[1]); g.plate(0.034, 0.012, 0.005, 0.005, 0.19, 0.085, INK); }
  // le petit au trou de la palissade, son chien au trou d'à côté
  folk(K, f, -0.5, zf(-0.5) + 0.075, N + 0.45, 0xd8a83a, { legs: 0x5a4a3a, hat: 'cap', hatColor: 0x6a5a44, step: 0.03, L: [-0.03, 0.12, 0.06], R: [0.03, 0.12, 0.06] }); dog(f, -0.38, zf(-0.38) + 0.06, PI / 2, 0xe8dcc4);
  // la dame sur son tonneau, en grand chapeau
  { const x = -0.24, z = zf(x) + 0.1; barrel(f, x, 0, z, 0.055, 0.12); const g = folk(K, f, x, z, N, 0xa84a6a, { y: 0.124, skirt: 0xa84a6a, L: [-0.05, 0.29, 0.03], long: true }); g.cyl(0.05, 0.05, 0.006, 9, 0, 0.3, 0, 0xf2e0b8); g.ball(0.018, 0.02, 0.315, 0.01, 0xd8485a, false, 1, 1, 1, 0); }
  // le petit sur les épaules de son père
  { const x = -0.05, z = zf(x) + 0.11, g = folk(K, f, x, z, N, 0x4a6a8a, { step: 0.03, L: [-0.03, 0.17, 0.035], R: [0.03, 0.17, 0.035], hat: 'cap' }); folk({ ...K, fan: undefined }, g, 0, -0.012, 0, 0xe8dcc0, { sit: true, y: 0.186, L: [-0.05, 0.31, 0.02], R: [0.055, 0.32, 0.02], legs: 0x6a4a3a }); }
  // le monsieur sur des échasses
  { const x = 0.16, z = zf(x) + 0.13, h = 0.2, g = folk(K, f, x, z, N, 0x2e2e3a, { y: h, hat: 'top', hatColor: 0x1e1e24, legs: 0x5a5a66, L: [-0.045, h + 0.11, 0.02], R: [0.045, h + 0.11, 0.02], work: { s: 1, amp: 0.05, freq: 0.7 } }); for (const s of [-1, 1]) g.tube([s * 0.05, 0, 0], [s * 0.044, h + 0.14, 0.02], 0.006, C.wood, false, 4); }
  // l'omnibus : il ne repartira qu'au coup de sifflet, l'impériale est pleine
  const x = 0.68, z = 1.12, c = [0xb8382e, 0x2e6a5a, 0x345a9a][v]; omnibus(f, x, z, c);
  const P = [0x6a4a7a, 0xe0cc98, 0x4a5a3a, 0xc8743a, 0x3a4a6a]; for (let i = 0; i < 5; i++) folk(K, f, x - 0.15 + i * 0.075, z - 0.012, N + (H(i, 41) - 0.5) * 0.5, P[i], { sit: true, y: 0.262, hat: (['cap', 'brim', undefined, 'top', 'cap'] as const)[i], hatColor: [0x4a3e34, 0xe0cc98, 0, 0x26262e, 0x7a5a3a][i], ...(i === 2 ? { L: [-0.05, 0.42, 0.02], R: [0.05, 0.42, 0.02] } as const : {}), beard: i === 3 ? [0xe8e4dc, 0.03] : undefined });
  { const g = f.sub(x + 0.52, z, 0, 0.95); horse(g, 0x7a5238, 0x2a2018); folk(K, f, x + 0.24, z, N + 0.6, 0x34445a, { sit: true, y: 0.16, hat: 'top', R: [0.06, 0.26, 0.03] }); }
  // l'échelle contre la palissade et l'agent venu mettre de l'ordre : il s'est assis sur sa selle de vélo pour voir la fin
  { const u = -0.7, w = zf(u); ladder(f.p, f.w(u, 0, w + 0.13), f.w(u, 0.27, w + 0.02), 5, C.wood); folk(K, f, u, w + 0.075, N, 0x9a5a3a, { y: 0.1, step: 0.02, hat: 'brim', hatColor: 0xe0cc98, L: [-0.04, 0.2, 0.05], R: [0.04, 0.2, 0.05] }); }
  { const g = folk(K, f, 0.36, zf(0.36) + 0.4, N + 0.3, 0x2a3a5a, { hat: 'helmet', hatColor: 0x22304a, legs: 0x22304a, beard: [0x5a3a22, 0.016], work: { s: 1, amp: 0.3, freq: 0.8 }, R: [0.05, 0.24, 0.02] }); g.shell('b', 0.057, 0.01, 0.037, 0, 0.08, 0, 0xd8d0c0); }
}
/** Le tableau noir à l'ancienne : on y monte marquer le but à la craie */
function scoreboard(f: Lean, K: ModelKit, brick: number) {
  const g = f.sub(1.24, 0.5, -0.42); for (const s of [-1, 1]) g.shell('b', 0.024, 0.58, 0.024, s * 0.2, 0, 0, C.darkwood); g.shell('b', 0.44, 0.28, 0.02, 0, 0.28, 0, C.darkwood); g.plate(0.4, 0.235, 0.003, 0, 0.302, 0.0115, 0x2c3a30); g.gable(0.5, 0.09, 0.05, 0, 0.56, 0, dk(brick, 0.8));
  for (const [s, c] of [[-1, TEAM_A], [1, 0xd8a83a]]) g.plate(0.13, 0.034, 0.003, s * 0.1, 0.49, 0.014, c); g.plate(0.012, 0.012, 0.003, 0, 0.385, 0.014, WHITE); g.plate(0.012, 0.012, 0.003, 0, 0.42, 0.014, WHITE);
  const seg = (x: number, y: number, w: number, h: number) => g.plate(w, h, 0.003, x, y, 0.014, WHITE); for (const y of [0.345, 0.395, 0.445]) seg(-0.1, y, 0.055, 0.01); seg(-0.077, 0.4, 0.01, 0.05); seg(-0.123, 0.35, 0.01, 0.05); seg(0.1, 0.345, 0.01, 0.11); seg(0.09, 0.435, 0.02, 0.01);
  ladder(f.p, g.w(0.12, 0, 0.16), g.w(0.12, 0.33, 0.03), 6, C.wood); folk(K, g, 0.12, 0.078, PI, 0x7a4a3a, { y: 0.16, step: 0.02, hat: 'cap', legs: 0x4a4a52, R: [0.02, 0.27, 0.035], work: { s: -1, amp: 0.25, freq: 1.6, axis: [0, 0, 1] }, L: [-0.03, 0.3, 0.045] });
}
function far3(q: Parts, v: number) {
  const f = new Lean(q), B = BRICK[v], W = AWNING[v], [LOW, HIGH] = TIERS[3], ROW = [0x8a6a4a, 0x5a4a3a, 0xb09468, 0x6a5a52], rb = HIGH.r + HIGH.rows * HIGH.dr, a = HIGH.t0, b = HIGH.t1;
  lawn(f, 0.875, 0x7fa656, 18); pitch(f, 0.55, 0.36, 0x6aa24c, 0x7eb45c, 0xf2f0e4, false, true); ground(f, 0, 0.98, 1.3, 0.34, 0xc4a878, 141, -0.004, 5, 5);
  loft(f, 16, L3, R3, () => [[LOW.r, 0], [LOW.r, 0.07], [0.985, 0.18], [1.11, 0.28], [1.11, 0.3], [1.17, 0.3], [1.175, 0]], (j, i) => (j === 0 ? 0x7a5538 : j < 3 ? ROW[(j * 3 + i * 5) % 4] : j === 4 ? dk(B, 0.72) : B));
  loft(f, 10, a, b, () => [[HIGH.r, 0.24], [HIGH.r, 0.35], [rb, 0.5], [rb, 0.56], [rb + 0.05, 0.56], [rb + 0.05, 0]], (j, i) => (j === 1 ? ROW[(i * 3) % 4] : j === 0 ? 0x5a4a3a : dk(B, 0.94))); for (let k = 0; k < 5; k++) { const t = a + ((k + 0.5) / 5) * (b - a), r = rb + 0.04, g = f.sub(r * Math.cos(t), r * OV * Math.sin(t), Math.atan2(Math.cos(t), Math.sin(t) / OV)); g.shell('rlbdt', 0.11, 0.115, 0.03, 0, 0.282, 0, LIT, true); }
  loft(f, 12, a - 0.05, b + 0.05, () => [[1.03, 0.65], [1.03, 0.7], [1.42, 0.6]], (j, i) => (j ? dk(W, 1.02 - (i % 2) * 0.08) : i % 2 ? WHITE : TEAM_A)); loft(f, 6, a - 0.05, b + 0.05, () => [[1.03, 0.69], [1.42, 0.59]], dk(W, 0.55), false, true);
  loft(f, 12, 0.36, PI - 0.36, () => [[1.03, 0.18], [1.032, 0]], (_, i) => dk(0xb89468, 0.9 + (i % 2) * 0.14)); f.shell('b', 0.42, 0.2, 0.18, 0.68, 0.03, 1.12, [0xb8382e, 0x2e6a5a, 0x345a9a][v]); f.shell('b', 0.36, 0.1, 0.06, 0.68, 0.23, 1.11, 0x6a5a52); f.shell('b', 0.24, 0.12, 0.05, 1.2, 0.05, 1.12, 0x7a5238); f.shell('b', 0.2, 0.3, 0.16, -1.12, 0, 0.9, 0x4f7a5a, false, 0, 0.35); f.shell('b', 0.44, 0.3, 0.03, 1.24, 0.28, 0.5, 0x3a3a30, false, 0, -0.42);
  for (const [x, z, h, c] of [[-0.7, 0.72, 0.3, 0x9a5a3a], [-0.5, 0.8, 0.2, 0xd8a83a], [-0.24, 0.92, 0.32, 0xa84a6a], [-0.05, 0.95, 0.34, 0x4a6a8a], [0.16, 0.96, 0.4, 0x2e2e3a]]) f.shell('b', 0.05, h, 0.04, x, 0, z, c);
  for (const [x, z, k] of [[-1.24, -1.12, 1.5], [1.22, -1.16, 1.25]]) f.ball(0.13 * k, x, 0.24 * k, z, LEAF, false, 1, 1, 1, 0);
}

/* ------------------------------------------ Époque moderne : l'écharpe ------------------------------------------ */

const AWAY = 0xd8402e, SHELL4 = [0xf2f0ea, 0xe6ecf2, 0xf2e8dc];
/** Pose en bord d'ovale, à l'angle `t` : la face (+z local) vers le dehors */
const rim = (f: Lean, r: number, t: number, cz = 0) => f.sub(r * Math.cos(t), cz + r * OV * Math.sin(t), Math.atan2(Math.cos(t), Math.sin(t) / OV));
/** Les rayures de l'écharpe : deux pans par rayure, une maille sur deux un peu plus sombre */
const knit = (i: number) => team(Math.floor(i / 2) % 2 ? TEAM_B : TEAM_A, i % 2 ? 0.9 : 1.02);
/** Une largeur d'écharpe entre deux points de son pli (avancée, hauteur), dans le repère du bout ; vue des deux côtés */
const scarfW = (h: Lean, a: [number, number], b: [number, number], c: number) => { const at = (q: [number, number], u: number) => h.w(u * 0.4, q[1], q[0]); quad(h.p, at(b, -0.5), at(b, 0.5), at(a, 0.5), at(a, -0.5), c, false, true); };
/** Le repère d'un bout d'écharpe (`s` : -1 à gauche, 1 à droite), tourné vers l'entrée, et le pli par où elle tombe du toit */
function scarfFold(f: Lean, s: number, t: number, n: number) {
  const g = rim(f, 1.225, t).sub(0, 0, (-s * PI) / 2), P: [number, number][] = n > 1 ? [[0, 0.885], [0.07, 0.88], [0.115, 0.835], [0.125, 0.74]] : [[0, 0.885], [0.125, 0.74]];
  for (let i = 0; i < n; i++) scarfW(g, P[i], P[i + 1], knit(i ? 1 : 0)); return g;
}
/** Un bout d'écharpe qui pend du toit : les rayures, l'écusson, les franges, et le vent dedans */
function scarfEnd(f: Lean, K: ModelKit, s: number, t: number) {
  const g = scarfFold(f, s, t, 3), pv = g.w(0, 0.74, 0.125), h = g.on(K.sway(pv, [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.05, 0.9), pv);
  const ys = [0.74, 0.68, 0.62, 0.34, 0.28, 0.22]; for (let i = 0; i < 5; i++) scarfW(h, [0.125, ys[i]], [0.125, ys[i + 1]], i % 2 || i === 2 ? TEAM_A : TEAM_B);
  h.plate(0.24, 0.24, 0.004, 0, 0.36, 0.128, TEAM_EMBLEM); for (let i = 0; i < 9; i++) h.shell('tb', 0.022, 0.085 + (i % 2) * 0.018, 0.006, (i - 4) * 0.045, 0.135 - (i % 2) * 0.018, 0.125, i % 2 ? TEAM_B : TEAM_A);
}
/** Un chiffre de tableau lumineux (sept barres), haut de 0,158, ou une virgule */
const SEGS: [string, number, number, number, number][] = [['a', 0, 0.14, 0.09, 0.018], ['g', 0, 0.07, 0.09, 0.018], ['d', 0, 0, 0.09, 0.018], ['b', 0.036, 0.07, 0.018, 0.088], ['c', 0.036, 0, 0.018, 0.088], ['e', -0.036, 0, 0.018, 0.088], ['f', -0.036, 0.07, 0.018, 0.088]];
const DIGIT: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', ',': 'd' };
function digit(g: Lean, d: string, x: number, y: number, z: number, c: number, glow: Glow) { if (d === ',') g.plate(0.02, 0.026, 0.004, x, y, z, c, glow); else for (const [k, dx, dy, w, h] of SEGS) if (DIGIT[d].includes(k)) g.plate(w, h, 0.004, x + dx, y + dy, z, c, glow); }
/** Un nombre de tableau lumineux, centré */
export function digits(g: Lean, s: string, y: number, z: number, c: number, glow: Glow) {
  const w = (d: string) => (d === ',' ? 0.05 : 0.125); let x = -[...s].reduce((a, d) => a + w(d), 0) / 2; for (const d of s) { digit(g, d, x + w(d) / 2, y, z, c, glow); x += w(d); }
}
/** Le score, 2 à 1, en chiffres lumineux ou à la craie */
function score(g: Lean, y: number, z: number, c: number, glow: Glow, c2 = c) { digit(g, '2', -0.2, y, z, c, glow); digit(g, '1', 0.2, y, z, c2, glow); for (const u of [0.035, 0.095]) g.plate(0.02, 0.02, 0.004, 0, y + u, z, c, glow); }
/** Le buteur de bronze, en plein retourné */
function scorer(f: Lean, x: number, z: number) {
  const g = f.sub(x, z, 0.3), B = 0xb88a4a; g.shell('b', 0.2, 0.1, 0.16, 0, 0, 0, 0xd8d4cc); g.shell('b', 0.23, 0.016, 0.19, 0, 0.1, 0, 0xb8b4ac); g.plate(0.12, 0.04, 0.004, 0, 0.035, 0.081, TEAM_A);
  g.tube([0.045, 0.116, 0], [0.06, 0.24, 0], 0.012, B, false, 5); g.box(0.075, 0.042, 0.05, 0.03, 0.235, 0, B, false, -0.35); g.box(0.034, 0.034, 0.034, 0.09, 0.225, 0, B); g.tube([-0.01, 0.262, -0.012], [-0.07, 0.29, -0.012], 0.013, B, false, 5); g.tube([-0.07, 0.29, -0.012], [-0.06, 0.225, -0.012], 0.01, B, false, 4); g.tube([-0.01, 0.262, 0.014], [-0.035, 0.35, 0.014], 0.013, B, false, 5); g.tube([-0.035, 0.35, 0.014], [-0.01, 0.41, 0.014], 0.01, B, false, 4); for (const s of [-1, 1]) g.tube([0.05, 0.25, s * 0.022], [0.075, 0.2, s * 0.075], 0.009, B, false, 4); g.ball(0.026, 0.01, 0.44, 0.014, B, false, 1, 1, 1, 1);
}
/** L'autocar de l'équipe, le long de x, l'avant vers +x */
function coach(f: Lean, x: number, z: number, ry: number) {
  const g = f.sub(x, z, ry); g.shell('b', 0.44, 0.075, 0.14, 0, 0.028, 0, TEAM_A); g.shell('b', 0.44, 0.075, 0.136, 0, 0.103, 0, 0x2a3642); g.shell('', 0.45, 0.018, 0.146, 0, 0.176, 0, WHITE); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) g.shell(s > 0 ? 'rlbdt' : 'rlbft', 0.07, 0.05, 0.003, -0.166 + i * 0.08, 0.116, s * 0.0695, LIT, true); g.shell('tb', 0.44, 0.016, 0.003, 0, 0.056, s * 0.0712, TEAM_B); for (const u of [-0.14, 0.14]) g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 9), u, 0.03, s * 0.0685, INK, false, 0, PI / 2); }
  g.shell('lbtf', 0.004, 0.06, 0.12, 0.2215, 0.108, 0, 0x9ac4d8); for (const s of [-1, 1]) g.shell('l', 0.006, 0.016, 0.024, 0.222, 0.05, s * 0.045, LIT, true);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = SHELL4[v], [LOW, HIGH] = TIERS[4], rb = HIGH.r + HIGH.rows * HIGH.dr, a = HIGH.t0, b = HIGH.t1, yb = HIGH.y + HIGH.rows * HIGH.dy;
  // le parvis, la pelouse sous les projecteurs, les panneaux lumineux tout autour
  paving(f, -1.44, 1.37, 0.62, 1.47, 14, 5, 0xd6d0c4, 211); lawn(f, 0.9, 0x4e8c40, 40, 'neon'); pitch(f, 0.62, 0.4, 0x45893a, 0x5aa04a, 0xffffff, 'neon');
  loft(f, 40, 0, 2 * PI, () => [[0.885, 0.004], [0.885, 0.044]], (_, i) => (i > 28 && i < 32 ? null : [TEAM_A, TEAM_A, 0xf6f4ee, 0xf2c23a, 0xf2c23a, 0xf6f4ee, AWAY, AWAY][i % 8]));
  // les gradins par blocs de sièges : le village à gauche, les visiteurs à droite
  const seat = (n: number, t0: number, t1: number) => (s: number, i: number) => { const t = t0 + ((i + 0.5) / n) * (t1 - t0), home = Math.cos(t) < 0, blk = Math.floor(i / 3) % 2; return blk ? dk(0xdcdfe2, 1 - (s % 2) * 0.06) : home ? team(TEAM_A, 0.86 - (s % 2) * 0.1) : dk(AWAY, 0.86 - (s % 2) * 0.1); };
  steps(f, LOW, 42, seat(42, LOW.t0, LOW.t1), 0x9aa0a6); loft(f, 42, 0, 2 * PI, () => [[1.107, 0.174], [1.14, 0.174]], 0xb8bcc0); steps(f, HIGH, 27, seat(27, a, b), 0x8a9096);
  loft(f, 20, b - 2 * PI, a, () => [[1.128, 0.174], [1.128, 0.225], [1.142, 0.225], [1.15, 0]], (j) => (j === 0 ? 0xb8bcc0 : S));
  // la coque : le bandeau de verre allumé, les murs de bout, les contreforts et leurs flèches
  loft(f, 27, a, b, () => [[rb, yb], [rb, yb + 0.05], [1.385, yb + 0.05], [1.375, 0.4], [1.372, 0.3], [1.35, 0.12], [1.35, 0]], (j, i) => (j === 3 ? null : j === 5 ? 0x9aa4ae : i % 2 ? S : dk(S, 0.96))); loft(f, 27, a, b, () => [[1.374, 0.4], [1.371, 0.3]], (_, i) => (i % 3 === 1 ? 0xffe8b4 : 0xffdc98), true);
  for (const [t, s] of [[b, 1], [a, -1]]) { const g = rim(f, 1.245, t).sub(0, 0, (-s * PI) / 2); g.shell('b', 0.3, yb + 0.05, 0.05, 0, 0, 0, S); g.plate(0.2, 0.13, 0.004, 0, 0, 0.026, LIT, true); }
  const NB = 11; for (let k = 0; k < NB; k++) {
    const t = a + ((k + 0.5) / NB) * (b - a), g = rim(f, 1.452, t), inn = rim(f, 1.04, t); g.shell('b', 0.034, 0.98, 0.05, 0, 0, 0, S); g.cone(0.026, 0.1, 4, 0, 0.98, 0, S); g.shell('tb', 0.02, 0.1, 0.09, 0, 0.42, -0.06, S);
    const top = g.w(0, 0.96, 0), lip = inn.w(0, 0.89, 0), m = (q: V3): V3 => [q[0], q[1] - 0.012, q[2]]; f.tube(m(top), m(lip), 0.005, 0xb8c0c8, false, 3); g.shell('b', 0.11, 0.045, 0.02, 0, 0.9, -0.05, 0x5a6470); g.shell('rlbtf', 0.096, 0.034, 0.004, 0, 0.905, -0.061, 0xfff4d4, true);
  }
  // le toit : l'écharpe, jetée sur les épaules du stade
  loft(f, 38, a, b, () => [[1.03, 0.8], [1.03, 0.872], [1.22, 0.895], [1.42, 0.862], [1.43, 0.74]], (_, i) => knit(i)); loft(f, 19, a, b, () => [[1.03, 0.8], [1.42, 0.8]], team(TEAM_A, 0.45), false, true);
  scarfEnd(f, K, 1, b); scarfEnd(f, K, -1, a);
  // le tunnel des joueurs, l'écran géant et son score
  { const z = -LOW.r * OV; f.shell('bd', 0.24, 0.13, 0.16, 0, 0, z - 0.065, S); f.plate(0.16, 0.1, 0.004, 0, 0, z + 0.0165, LIT, true); f.plate(0.24, 0.02, 0.004, 0, 0.11, z + 0.0165, TEAM_A); }
  { const g = f.sub(0, -0.98), y = 0.93; for (const s of [-1, 1]) g.shell('tb', 0.03, 0.12, 0.03, s * 0.24, 0.86, 0, 0x5a6470); g.shell('', 0.74, 0.3, 0.05, 0, y, 0, 0x22262e); for (const [s, c] of [[-1, TEAM_A], [1, AWAY]]) g.plate(0.2, 0.05, 0.004, s * 0.22, y + 0.225, 0.026, c);
    score(g, y + 0.03, 0.027, 0xffe08a, true); g.shell('rltbf', 0.6, 0.18, 0.004, 0, y + 0.06, -0.026, TEAM_BANNER); }
  // la foule : chaque camp en couleurs, et un visiteur qui s'est trompé de tribune
  const H1 = [0xf6f4ee, 0x2a3240, 0xf6f4ee, 0xe8c07a];
  crowd(K, f, footSeats(4), 1, 61, (g, s, h) => { const q = H(h, 5), home = s.x < 0, lost = s.tier === 1 && s.row === 1 && s.i === 9; pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.4, lost ? AWAY : q < 0.62 ? (home ? TEAM_A : AWAY) : q < 0.8 ? (home ? TEAM_B : 0xf6f4ee) : H1[Math.floor(H(h, 6) * 4)], h, { up: lost || H(h, 11) > 0.86, hat: H(h, 7) < 0.3 ? (home ? TEAM_B : 0xf6f4ee) : undefined, scarf: H(h, 12) > 0.93 ? (home ? TEAM_B : AWAY) : undefined }); });
  forecourt4(f, K, S);
  if (K.far) far4(K.far(), v);
}
/** Le parvis : les portes, le bronze, l'autocar, la file, la petite dont l'écharpe est aussi longue que celle du stade */
function forecourt4(f: Lean, K: ModelKit, S: number) {
  for (let k = -3; k <= 3; k++) { const g = rim(f, 1.155, PI / 2 - k * 0.17); if (k % 2) { g.shell('bd', 0.05, 0.23, 0.05, 0, 0, 0, S); continue; } g.plate(0.13, 0.13, 0.004, 0, 0, 0, LIT, true); g.plate(0.008, 0.13, 0.006, 0, 0, 0, 0x5a6470); g.shell('d', 0.16, 0.014, 0.08, 0, 0.145, 0.03, TEAM_A); }
  for (const k of [-3.9, -2.9, 2.9, 3.9]) rim(f, 1.156, PI / 2 - k * 0.24).plate(0.09, 0.15, 0.004, 0, 0.045, 0, TEAM_BANNER);
  scorer(f, -0.02, 1.15); coach(f, 0.86, 1.16, -0.14);
  // la petite et son écharpe, dont le chien a pris le bout
  { const g = folk(K, f, -0.34, 1.22, 0.9, 0xf2ead8, { legs: 0x3a4a6a, step: 0.03, hat: 'cone', hatColor: TEAM_A, long: true, R: [0.05, 0.22, 0.03], work: { s: 1, amp: 0.3, freq: 1.1 } }); g.shell('b', 0.05, 0.02, 0.046, 0, 0.133, 0, TEAM_A); const P: V3[] = [[-0.36, 0.14, 1.2], [-0.42, 0.03, 1.18], [-0.52, 0.006, 1.22], [-0.62, 0.006, 1.18], [-0.72, 0.006, 1.23], [-0.8, 0.04, 1.21]];
    for (let i = 0; i < 5; i++) { const [q, r] = [P[i], P[i + 1]], dx = r[0] - q[0], dz = r[2] - q[2], L = Math.hypot(dx, dz), nx = (-dz / L) * 0.018, nz = (dx / L) * 0.018; for (let j = 0; j < 2; j++) { const m = (k: number): V3 => [q[0] + dx * k, q[1] + (r[1] - q[1]) * k, q[2] + dz * k], A = m(j / 2), B = m((j + 1) / 2); quad(f.p, f.w(A[0] - nx, A[1], A[2] - nz), f.w(B[0] - nx, B[1], B[2] - nz), f.w(B[0] + nx, B[1], B[2] + nz), f.w(A[0] + nx, A[1], A[2] + nz), (i * 2 + j) % 2 ? TEAM_B : TEAM_A, false, true); } }
    dog(f, -0.86, 1.21, -0.1, 0xc89058); }
  // la file au portillon, l'agent qui fouille, le marchand de saucisses
  const Q: [number, number, number][] = [[-0.42, 1.0, 3.4], [-0.52, 1.01, 2.2], [-0.62, 1.0, 1.9], [-0.72, 0.96, 1.7], [0.34, 1.05, 2.9], [0.45, 1.1, 3.6]]; Q.forEach(([x, z, r], i) => folk(K, f, x, z, r, [TEAM_A, 0xf2ead8, TEAM_A, 0x4a5a6a, AWAY, 0xf6f4ee][i], { legs: [0x3a4a6a, 0x5a4a3a][i % 2], long: i % 3 === 1, hat: i === 2 || i === 4 ? 'cap' : undefined, hatColor: i === 4 ? AWAY : TEAM_B, ...(i === 0 || i === 5 ? { L: [-0.05, 0.23, 0.02], R: [0.05, 0.23, 0.02] } as const : {}) }));
  { const g = f.sub(-1.14, 1.08, 0.5); g.shell('b', 0.2, 0.1, 0.1, 0, 0.03, 0, 0xf2c23a); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 8), s * 0.07, 0.03, 0.052, INK, false, 0, PI / 2); g.box(0.006, 0.18, 0.006, s * 0.09, 0.13, -0.04, 0xb8c0c8); } for (let i = 0; i < 4; i++) g.shell('b', 0.056, 0.012, 0.15, -0.084 + i * 0.056, 0.3, 0, i % 2 ? WHITE : 0xd8402e); g.tube([-0.05, 0.36, 0], [0.05, 0.36, 0], 0.02, 0xc8603a, false, 6); g.shell('b', 0.11, 0.02, 0.05, 0, 0.312, 0, 0xe8b870); g.plate(0.16, 0.02, 0.003, 0, 0.09, 0.052, LIT, true); folk(K, g, 0, -0.1, 0, WHITE, { hat: 'cap', hatColor: 0xd8402e, work: { s: 1, amp: 0.25, freq: 0.9 }, R: [0.03, 0.15, 0.06] }); folk(K, g, 0.05, 0.16, PI, TEAM_A, { R: [0.03, 0.14, 0.05] }); }
  folk(K, f, 0.58, 1.1, 0.4, 0x3a4048, { hat: 'cap', hatColor: 0x2a2e36, L: [-0.02, 0.12, 0.04], R: [0.02, 0.12, 0.04] }); for (const [x, z] of [[-1.38, 0.9], [1.4, 0.94]] as [number, number][]) { tree(f, x, z, 1.2, LEAF); }
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), S = SHELL4[v], [LOW, HIGH] = TIERS[4], a = HIGH.t0, b = HIGH.t1, mix = (i: number, n: number, t0: number, t1: number, j: number) => { const home = Math.cos(t0 + ((i + 0.5) / n) * (t1 - t0)) < 0; return [home ? team(TEAM_A, 0.8) : dk(AWAY, 0.8), 0xc8ccd0, home ? TEAM_A : AWAY, 0x9aa0a8][(i * 3 + j) % 4]; };
  lawn(f, 0.9, 0x4e8c40, 18, 'neon'); pitch(f, 0.62, 0.4, 0x45893a, 0x5aa04a, 0xffffff, 'neon', true); f.add(new THREE.PlaneGeometry(2.9, 0.82).rotateX(-PI / 2), 0, -0.004, 1.05, 0xc4bfb6);
  loft(f, 20, 0, 2 * PI, () => [[LOW.r, 0.0], [LOW.r, 0.07], [1.0, 0.15], [1.11, 0.23]], (j, i) => (j ? mix(i, 20, 0, 2 * PI, j) : 0x9aa0a6)); loft(f, 9, b - 2 * PI, a, () => [[1.11, 0.225], [1.15, 0]], S);
  loft(f, 14, a, b, () => [[HIGH.r, 0.2], [HIGH.r, 0.36], [1.25, 0.47], [1.362, 0.56], [1.385, 0.52], [1.374, 0.4], [1.371, 0.3], [1.35, 0]], (j, i) => (j === 0 ? 0x8a9096 : j < 3 ? mix(i, 14, a, b, j) : j === 5 ? null : S)); loft(f, 14, a, b, () => [[1.374, 0.4], [1.371, 0.3]], 0xffe0a4, true);
  loft(f, 19, a, b, () => [[1.03, 0.8], [1.03, 0.872], [1.22, 0.895], [1.43, 0.74]], (_, i) => (i % 2 ? TEAM_B : TEAM_A)); loft(f, 8, a, b, () => [[1.03, 0.8], [1.42, 0.8]], team(TEAM_A, 0.45), false, true);
  for (const [t, s] of [[b, 1], [a, -1]]) { const g = rim(f, 1.245, t).sub(0, 0, (-s * PI) / 2); g.shell('b', 0.3, 0.52, 0.05, 0, 0, 0, S); scarfFold(f, s, t, 1); }
  for (let k = 0; k < 11; k += 1) { const g = rim(f, 1.452, a + ((k + 0.5) / 11) * (b - a)); g.shell('b', 0.034, 1.03, 0.05, 0, 0, 0, S); g.shell('rlbtf', 0.1, 0.045, 0.004, 0, 0.9, -0.061, 0xfff4d4, true); }
  f.shell('b', 0.74, 0.3, 0.05, 0, 0.93, -0.98, 0x22262e); for (const [x, w] of [[-0.2, 0.1], [0.2, 0.03]]) f.plate(w, 0.16, 0.004, x, 0.965, -0.953, 0xffe08a, true); for (const s of [-1, 1]) f.plate(0.2, 0.05, 0.004, s * 0.22, 1.155, -0.953, s < 0 ? TEAM_A : AWAY);
  f.shell('b', 0.44, 0.18, 0.14, 0.86, 0, 1.16, TEAM_A, false, 0, -0.14); f.shell('b', 0.2, 0.11, 0.16, -0.02, 0, 1.15, 0xd8d4cc); f.shell('b', 0.1, 0.26, 0.05, 0, 0.11, 1.15, 0xb88a4a); f.shell('b', 0.2, 0.32, 0.12, -1.14, 0, 1.08, 0xf2c23a, false, 0, 0.5); for (const x of [-1.38, 1.4]) f.ball(0.14, x, 0.27, 0.92, LEAF, false, 1, 1, 1, 0); f.shell('b', 0.4, 0.17, 0.06, -0.57, 0, 1.0, TEAM_A);
}

/* ------------------------------------------ Âge futuriste : le ballon ouvert ------------------------------------------ */

const PANEL = [0xf4f6fa, 0xeef2f4, 0xf6f0ea], PENTA = [0x2a3040, 0x33294a, 0x24383e], NEON5 = [0x4ae0ff, 0xff7ad8, 0x7affb0];
/** Les 32 panneaux d'un ballon de rayon 1 : le milieu, les coins dans l'ordre, pentagone ou hexagone */
const FACES = (() => {
  const F = (1 + Math.sqrt(5)) / 2, V: THREE.Vector3[] = []; for (const a of [-1, 1]) for (const b of [-F, F]) V.push(new THREE.Vector3(0, a, b), new THREE.Vector3(a, b, 0), new THREE.Vector3(b, 0, a));
  const near = (i: number, j: number) => i !== j && V[i].distanceTo(V[j]) < 2.1, cut = (i: number, j: number) => V[i].clone().lerp(V[j], 1 / 3), out: { c: THREE.Vector3; v: THREE.Vector3[]; pent: boolean }[] = [];
  const face = (pts: THREE.Vector3[], pent: boolean) => { const c = pts.reduce((s, q) => s.add(q), new THREE.Vector3()).normalize(), u = pts[0].clone().sub(c.clone().multiplyScalar(pts[0].dot(c))).normalize(), w = c.clone().cross(u); out.push({ c, pent, v: pts.map((q) => q.clone().normalize()).sort((a, b) => Math.atan2(a.dot(w), a.dot(u)) - Math.atan2(b.dot(w), b.dot(u))) }); };
  for (let i = 0; i < 12; i++) { face([...Array(12).keys()].filter((j) => near(i, j)).map((j) => cut(i, j)), true); for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (near(i, j) && near(j, k) && near(i, k)) face([cut(i, j), cut(j, i), cut(j, k), cut(k, j), cut(k, i), cut(i, k)], false); }
  return out;
})();
/** Le ballon du stade : ses demi-axes (il est plus court du côté de l'entrée) et la hauteur de son centre ; il s'ouvre vers le haut et l'entrée */
const BALL = { x: 1.43, y: 0.98, z: 1.21, zf: 1.02, cy: 0.24 }, OPEN = new THREE.Vector3(0, 0.62, 0.78).normalize(), RIM = 0.235;
const onBall = (q: THREE.Vector3, k = 1): V3 => [q.x * BALL.x * k, Math.max(0, BALL.cy + q.y * BALL.y * k), q.z * (q.z > 0 ? BALL.zf : BALL.z) * k];
/** Ce qui reste d'un triangle sous la hauteur `h`, en éventail */
function under(f: Lean, t: V3[], h: number, c: number) {
  const out: V3[] = []; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (a[1] <= h) out.push(a); if ((a[1] <= h) !== (b[1] <= h)) { const k = (h - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * k, h, a[2] + (b[2] - a[2]) * k]); } }
  for (let i = 1; i + 1 < out.length; i++) tri(f, out[0], out[i], out[i + 1], c);
}
const tri = (f: Lean, a: V3, b: V3, c: V3, col: number, glow: Glow = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...f.w(...a), ...f.w(...b), ...f.w(...c)]), 3)); f.p.add(g, 0, 0, 0, col, 0, glow); };
/** La coque : les panneaux restés en place au fond, ceux du bord qui se soulèvent, et devant ce qui reste du bas du ballon */
function ballShell(f: Lean, v: number, far: boolean) {
  for (const { c, v: pts, pent } of FACES) {
    const o = c.dot(OPEN), col = pent ? PENTA[v] : PANEL[v], n = pts.length, lift = o > 0.12 ? 0.12 : 0; if (BALL.cy + c.y * BALL.y < -0.4) continue;
    const e = new THREE.Vector3(c.x / BALL.x, c.y / BALL.y, c.z / BALL.z).normalize().multiplyScalar(lift), sh = (q: V3): V3 => [q[0] + e.x, q[1] + e.y, q[2] + e.z], open = o > 0.36, gap = open ? 0 : 0.04;
    const P = pts.map((q) => q.clone().lerp(c, gap)); if (open) { const m = onBall(c); for (let i = 0; i < n; i++) under(f, [m, onBall(P[i]), onBall(P[(i + 1) % n])], RIM, dk(col, 0.96 + (i % 2) * 0.05)); continue; }
    const m = sh(onBall(c)), mi = sh(onBall(c, 0.975));
    for (let i = 0; i < n; i++) {
      const a = sh(onBall(P[i])), b = sh(onBall(P[(i + 1) % n])), ai = sh(onBall(P[i], 0.975)), bi = sh(onBall(P[(i + 1) % n], 0.975)); if (a[1] + b[1] + m[1] < 0.02) continue;
      tri(f, m, a, b, dk(col, 0.96 + (i % 2) * 0.06)); tri(f, mi, bi, ai, pent ? dk(col, 1.3) : dk([0x9cc0f0, 0xe4a8dc, 0x98dcbc][v], 0.94 + (i % 3) * 0.06), pent ? false : 'neon'); if (!far) quad(f.p, f.w(...a), f.w(...ai), f.w(...bi), f.w(...b), NEON5[v], 'neon');
    }
  }
  // le bord du bas, une ligne de lumière, et la promenade derrière
  const at = (t: number, k: number): V3 => { const h = (RIM - BALL.cy) / BALL.y, q = new THREE.Vector3(Math.cos(t) * Math.sqrt(1 - h * h), h, Math.sin(t) * Math.sqrt(1 - h * h)); return onBall(q, k); }, S = far ? 12 : 28;
  for (let i = 0; i < S; i++) { const t0 = -0.3 + (i / S) * (PI + 0.6), t1 = -0.3 + ((i + 1) / S) * (PI + 0.6), a = at(t0, 1), b = at(t1, 1), A = at(t0, 0.985), B = at(t1, 0.985), R = (t: number): V3 => [1.1 * Math.cos(t), 0.174, 1.1 * OV * Math.sin(t)]; quad(f.p, f.w(A[0], RIM, A[2]), f.w(B[0], RIM, B[2]), f.w(b[0], RIM, b[2]), f.w(a[0], RIM, a[2]), NEON5[v], 'neon'); quad(f.p, f.w(...R(t0)), f.w(...R(t1)), f.w(B[0], RIM - 0.03, B[2]), f.w(A[0], RIM - 0.03, A[2]), 0xc4ccda); if (!far) quad(f.p, f.w(A[0], RIM - 0.03, A[2]), f.w(B[0], RIM - 0.03, B[2]), f.w(B[0], RIM, B[2]), f.w(A[0], RIM, A[2]), 0xd8deea); }
}
/** Un panneau de ballon posé à plat : le parvis est le reste du ballon, déplié */
function petal(f: Lean, x: number, z: number, r: number, n: number, ry: number, c: number, neon: number) {
  f.add(new THREE.CircleGeometry(r, n).rotateX(-PI / 2), x, 0.003, z, neon, 'neon', 0, 0, ry); f.add(new THREE.CircleGeometry(r * 0.93, n).rotateX(-PI / 2), x, 0.006, z, c, false, 0, 0, ry);
}
/** Un robot du stade : le corps, la tête à visière ; `R` : sa main droite */
function robot(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: { L?: V3; R?: V3 } = {}) {
  const g = folk({ ...K, fan: undefined }, f, x, z, ry, c, { skin: 0xd8dee8, hair: 0xd8dee8, legs: 0x5a6478, ...o }); g.plate(0.03, 0.014, 0.004, 0, 0.152, 0.017, 0x1a2430); g.cyl(0.002, 0.002, 0.03, 3, 0, 0.182, 0, 0x5a6478); return g;
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), N = NEON5[v], [LOW, HIGH] = TIERS[5], a = HIGH.t0, b = HIGH.t1, SEAT = [0x3a4a72, 0x5a3a72, 0x2a5a5e][v], ORG = 0xf08a3a;
  lawn(f, 0.9, 0x2c6a5a, 40, 'neon'); pitch(f, 0.62, 0.4, 0x2f7a5a, 0x3a8c66, 0xc8fff4, 'neon');
  const seat = (n: number, t0: number, t1: number) => (s: number, i: number) => { const home = Math.cos(t0 + ((i + 0.5) / n) * (t1 - t0)) < 0; return Math.floor(i / 3) % 2 ? dk(SEAT, 1.15 - (s % 2) * 0.12) : home ? team(TEAM_A, 0.85 - (s % 2) * 0.1) : dk(ORG, 0.85 - (s % 2) * 0.1); };
  steps(f, LOW, 42, seat(42, 0, 2 * PI), dk(SEAT, 0.8)); steps(f, HIGH, 22, seat(22, a, b), dk(SEAT, 0.8)); loft(f, 22, a, b, () => [[1.107, 0.174], [1.14, 0.174]], 0xc8d0dc);
  for (const [t, s] of [[b, 1], [a, -1]]) { const g = rim(f, 1.212, t).sub(0, 0, (-s * PI) / 2); g.shell('b', 0.19, 0.44, 0.03, 0, 0, 0, PANEL[v]); g.plate(0.012, 0.4, 0.004, 0, 0.02, 0.016, N, 'neon'); }
  loft(f, 40, 0, 2 * PI, () => [[0.886, 0.004], [0.886, 0.03]], (_, i) => (i > 28 && i < 32 ? null : i % 4 < 2 ? N : ORG), 'neon'); loft(f, 22, a, b, () => [[1.128, 0.225], [1.128, 0.24]], N, 'neon');
  ballShell(f, v, false);
  { const z = -LOW.r * OV; f.shell('bd', 0.24, 0.13, 0.16, 0, 0, z - 0.065, PANEL[v]); f.plate(0.16, 0.1, 0.004, 0, 0, z + 0.0165, N, 'neon'); }
  // le score flotte devant le fond du ballon
  { const g = f.sub(0, -0.94); g.shell('', 0.62, 0.012, 0.012, 0, 0.6, 0, N, 'neon'); g.shell('', 0.62, 0.012, 0.012, 0, 0.86, 0, N, 'neon'); score(g, 0.655, 0, 0xffffff, 'neon'); }
  // et le ballon du match tourne au-dessus, le même que le stade
  { const c: V3 = [0, 0.77, -0.5], q = f.on(K.turn(f.w(...c), [0, 1, 0], 0.5), f.w(...c)); for (const w of FACES) for (let i = 0; i < w.v.length; i++) { const P = (u: THREE.Vector3): V3 => [u.x * 0.1, u.y * 0.1, u.z * 0.1]; tri(q, P(w.c), P(w.v[i]), P(w.v[(i + 1) % w.v.length]), w.pent ? PENTA[v] : 0xffffff, w.pent ? false : 'neon'); } }
  crowd(K, f, footSeats(5), 1, 81, (g, s, h) => { const q = H(h, 5), home = s.x < 0, bot = H(h, 13) < 0.2; pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.4, bot ? 0xd8dee8 : q < 0.6 ? (home ? TEAM_A : ORG) : q < 0.82 ? (home ? TEAM_B : 0xf6f4ee) : [0x8a5ac8, 0x4ac8b8, 0xf6f4ee, 0xe85a8a][Math.floor(H(h, 6) * 4)], h, { up: H(h, 11) > 0.86, hat: bot ? 0x5a6478 : H(h, 7) < 0.25 ? (home ? TEAM_B : ORG) : undefined, scarf: H(h, 12) > 0.94 ? (home ? TEAM_B : ORG) : undefined }); });
  // le parvis : le haut du ballon, déplié par terre
  const z0 = 1.18; petal(f, 0, z0, 0.16, 5, PI / 5, PENTA[v], N); for (const s of [-1, 1]) { petal(f, s * 0.3, z0, 0.185, 6, PI / 6, PANEL[v], N); petal(f, s * 0.63, z0, 0.185, 6, PI / 6, PANEL[v], N); petal(f, s * 0.93, z0, 0.16, 5, s > 0 ? 0 : PI / 5, PENTA[v], N); petal(f, s * 1.23, z0 - 0.02, 0.185, 6, PI / 6, PANEL[v], N); }
  forecourt5(f, K, v);
  if (K.far) far5(K.far(), v);
}
/** Le parvis du futur : d'un côté on regonfle le stade à la pompe, de l'autre un petit a trouvé la valve */
function forecourt5(f: Lean, K: ModelKit, v: number) {
  const N = NEON5[v];
  { const g = f.sub(1.1, 1.22, -0.25); g.shell('b', 0.42, 0.04, 0.13, 0, 0.004, 0, 0x5a6478); g.shell('b', 0.44, 0.012, 0.15, 0, 0.044, 0, 0xc4ccda); g.cup(0.066, 0.072, 0.17, 10, 0, 0.056, 0, TEAM_A); g.cyl(0.074, 0.074, 0.02, 10, 0, 0.226, 0, 0xd8dee8); for (const y of [0.085, 0.18]) g.wall(0.07, 0.0715, 0.014, 10, 0, y, 0, N, 'neon');
    const go = (draw: (h: Lean) => void, x: number) => { const all = (q: Parts) => draw(g.on(q, [0, 0, 0])); if (K.fan) K.fan(all, g.w(x, 0.2, 0), [0, 0, 1], 0, 0.8, 0, 0.075); else all(g.p); };
    go((h) => { h.cyl(0.016, 0.016, 0.2, 6, 0, 0.14, 0, 0xc4ccd8); h.shell('', 0.3, 0.028, 0.028, 0, 0.33, 0, TEAM_B); for (const s of [-1, 1]) h.shell(s > 0 ? 'l' : 'r', 0.05, 0.034, 0.034, s * 0.165, 0.327, 0, 0x3a4660); }, 0);
    // (ils sautent à chaque coup, les mains sur la poignée)
    for (const s of [-1, 1]) go((h) => { const o = { L: [-0.022, 0.285, 0.05] as V3, R: [0.022, 0.285, 0.05] as V3, y: 0.056 }, q = { ...K, fan: undefined }; if (s > 0) robot(K, h, 0.13, -0.05, 0, 0xe85a8a, o); else folk(q, h, -0.13, -0.05, 0, 0xf2c23a, { legs: 0x3a4660, ...o }); }, s * 0.13);
    const P: V3[] = [[0.93, 0.03, 1.2], [0.82, 0.02, 1.13], [0.72, 0.03, 1.02], [0.68, 0.1, 0.84]]; for (let i = 0; i < 3; i++) f.tube(P[i], P[i + 1], 0.02, 0x3a4660, false, 5); }
  // la valve, le petit qui l'a dévissée, et le monsieur dont le chapeau s'envole
  { const x = -0.72, z = 0.9, g = f.sub(x, z, -0.55); g.add(new THREE.CylinderGeometry(0.03, 0.036, 0.09, 7).rotateX(PI / 2), 0, 0.11, 0.01, 0x3a4660); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 7).rotateX(PI / 2), 0, 0.11, 0.065, 0xf2c23a); for (const [u, w] of [[-0.012, 0.1], [0.014, 0.14], [0.0, 0.18]]) g.tube([u, 0.115 + u, 0.09 + w * 0.3], [u * 2.5, 0.13 + u * 2, 0.1 + w], 0.004, 0xffffff, 'neon', 3);
    folk(K, g, -0.085, 0.09, 1.9, 0x4ac8b8, { legs: 0x3a4660, hat: 'cap', hatColor: TEAM_A, L: [-0.02, 0.13, 0.055], R: [0.03, 0.2, 0.05] }); folk(K, g, 0.01, 0.36, PI, 0x8a5ac8, { long: true, step: 0.03, L: [-0.06, 0.2, 0.03], R: [0.04, 0.24, 0.0], legs: 0x2a3040 }); const hat = (q: Parts) => { const h = g.on(q, [0, 0, 0]); h.cyl(0.036, 0.036, 0.005, 8, 0.05, 0.31, 0.42, ORANGE); h.cup(0.019, 0.022, 0.026, 7, 0.05, 0.315, 0.42, ORANGE); }; if (K.fan) K.fan(hat, g.w(0.05, 0.31, 0.42), [1, 0, 0.4], 0.5, 1.2, 0, 0.03); else hat(g.p); }
  // les supporters qui arrivent, le robot qui déchire les billets
  robot(K, f, 0.16, 1.1, 0, 0xf4f6fa, { R: [0.04, 0.14, 0.05] }); [[0.14, 1.22, PI, TEAM_A], [0.02, 1.27, PI - 0.4, 0xf6f4ee], [-0.12, 1.3, PI - 0.6, TEAM_A], [0.42, 1.26, PI + 0.7, ORANGE]].forEach(([x, z, r, c], i) => folk(K, f, x, z, r, c, { legs: [0x3a4660, 0x5a4a6a][i % 2], long: i === 1, step: i > 1 ? 0.03 : undefined, ...(i === 2 ? { L: [-0.05, 0.23, 0.02], R: [0.05, 0.23, 0.02] } as const : {}) }));
}
const ORANGE = 0xf08a3a;
function far5(q: Parts, v: number) {
  const f = new Lean(q), [LOW, HIGH] = TIERS[5], a = HIGH.t0, b = HIGH.t1, SEAT = [0x3a4a72, 0x5a3a72, 0x2a5a5e][v], mix = (i: number, n: number, t0: number, t1: number, j: number) => { const home = Math.cos(t0 + ((i + 0.5) / n) * (t1 - t0)) < 0; return [home ? team(TEAM_A, 0.85) : dk(ORANGE, 0.85), SEAT, home ? TEAM_A : ORANGE, 0xc8d0dc][(i * 3 + j) % 4]; };
  lawn(f, 0.9, 0x2c6a5a, 18, 'neon'); pitch(f, 0.62, 0.4, 0x2f7a5a, 0x3a8c66, 0xc8fff4, 'neon', true); ballShell(f, v, true);
  loft(f, 20, 0, 2 * PI, () => [[LOW.r, 0.0], [LOW.r, 0.07], [1.0, 0.15], [1.11, 0.23]], (j, i) => (j ? mix(i, 20, 0, 2 * PI, j) : dk(SEAT, 0.8))); loft(f, 12, a, b, () => [[HIGH.r, 0.2], [HIGH.r, 0.36], [1.3, 0.5]], (j, i) => (j ? mix(i, 12, a, b, j) : dk(SEAT, 0.8)));
  score(f.sub(0, -0.94), 0.655, 0, 0xffffff, 'neon'); for (const s of [-1, 0, 1]) { f.add(new THREE.CircleGeometry(0.16, 5).rotateX(-PI / 2), s * 0.93, 0.004, 1.18, PENTA[v]); if (s) for (const u of [0.3, 0.63, 1.23]) f.add(new THREE.CircleGeometry(0.18, 6).rotateX(-PI / 2), s * u, 0.004, 1.18, PANEL[v], false, 0, 0, PI / 6); }
  f.shell('b', 0.42, 0.056, 0.13, 1.1, 0, 1.22, 0x9aa4b4, false, 0, -0.25); f.cup(0.066, 0.072, 0.19, 6, 1.1, 0.056, 1.22, TEAM_A); f.shell('b', 0.3, 0.03, 0.03, 1.1, 0.34, 1.22, TEAM_B, false, 0, -0.25); for (const s of [-1, 1]) f.shell('b', 0.05, 0.19, 0.04, 1.1 + s * 0.13, 0.05, 1.18 + s * 0.03, s > 0 ? 0xe85a8a : 0xf2c23a);
}
