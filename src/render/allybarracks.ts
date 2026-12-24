import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk, horse, blob, neonWord } from './maquette';
import { folk, type FolkO } from './barber';
import { hound } from './police';
import { still } from './health';
import { limb } from './fire';
import { facet, loft } from './garrison';
import type { People } from '../world/archipelago';
import { Face, door, merlons } from './models/oriental';
import { pal, troop, AS, isSepti, allyWindows, hipRoof, drumDome, lamp, torch, tree, shrub, twoFlags, type ConcessionKit } from './models/concession';
import { TEAM_A, team } from './teamPaint';

/**
 * La caserne alliée (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 9a, 24 déc. 2026), âges 2 à 5, de -1 à 1,
 * façade vers +z, au style de l'allié. Le fichier porte aussi ce que les trois bâtiments du lot partagent : le soldat de
 * l'allié (`mate`), le nôtre (`ours`), le logis au style de l'allié (`hall`), les anneaux empilés (`stack`).
 * Deux armées qui s'entendent très bien, et c'est là que les ennuis commencent.
 * - Moyen Âge, la surprise : un grand cheval de bois au milieu de la cour. Tout le monde sait qu'ils sont dedans, des nôtres
 *   et des leurs : le cuisinier leur monte la soupe, le linge sèche entre les pattes, un âne est tombé amoureux.
 * - Époque industrielle, après vous : une pyramide humaine pour décrocher un ballon, un des nôtres, un des leurs. L'échelle
 *   est juste à côté : au pied, les deux officiers se cèdent la place depuis ce matin.
 * - Époque moderne, la botte : on en avait commandé une paire, il y avait deux zéros de trop. On loge dedans.
 * - Âge futuriste, le baby-foot : on s'entraîne accroché aux barres, les deux colonels aux poignées.
 */
export const WHITE = 0xf4f2ee, LIT = 0xffe2a0, GOLD = 0xe8b840, RED = 0xd23c34, DARK = 0x2c3036, STEEL = 0xb0b8c0, CREAM = 0xf2ead6;

// ---------- Pièces communes du lot ----------

/** Coiffe d'un soldat de l'allié, posée à la hauteur `y` (le dessus des cheveux) */
export function headgear(g: Lean, y: number, people: People, age: number) {
  const t = troop(people, age);
  if (t.hat === 'turban') { g.ball(0.0275, 0, y + 0.004, -0.001, t.hatC, false, 1, 0.66, 1); g.shell('b', 0.012, 0.014, 0.01, 0, y + 0.004, 0.02, t.sash); }
  else if (t.hat === 'cone') g.cone(0.045, 0.032, 7, 0, y - 0.006, 0, t.hatC);
  else if (t.hat === 'beret') g.shell('b', 0.04, 0.013, 0.04, 0.004, y - 0.002, -0.001, t.hatC, false, -0.12);
  else { g.ball(0.025, 0, y - 0.004, 0, t.hatC, false, 1, 0.8, 1); if (t.neon !== undefined) g.plate(0.03, 0.009, 0.004, 0, y - 0.022, 0.018, t.neon, 'neon'); }
}
export interface MateO extends FolkO { bare?: boolean; body?: number }
/** Un soldat de l'allié : la tunique, la ceinture et la coiffe de son armée (`troop`) ; `bare` : tête nue */
export function mate(K: ModelKit, f: Lean, people: People, age: number, x: number, z: number, ry: number, o: MateO = {}): Lean {
  const t = troop(people, age), g = folk(K, f, x, z, ry, o.body ?? t.coat, { legs: t.legs, hair: 0x2a2220, ...o }), y = o.y ?? 0;
  if (!o.sit) g.shell('tb', 0.058, 0.013, 0.038, 0, y + 0.082, 0, t.sash);
  if (!o.bare && !o.hat) headgear(g, y + (o.sit ? 0.124 : 0.182), people, age);
  return g;
}
/** Un des nôtres : notre couleur, le casque du Moyen Âge, le képi, le béret, le casque clair */
export function ours(K: ModelKit, f: Lean, age: number, x: number, z: number, ry: number, o: MateO = {}): Lean {
  const g = folk(K, f, x, z, ry, o.body ?? TEAM_A, { legs: [0, 0, 0x5a4a3a, 0xd8d0bc, 0x3c4450, 0x4a5260][age], ...(o.bare ? {} : age === 2 ? { hat: 'helmet', hatColor: STEEL } : age === 3 ? { hat: 'cap', hatColor: 0x2a2e40 } : age === 5 ? { hat: 'helmet', hatColor: WHITE } : {}), ...o } as FolkO);
  if (age === 4 && !o.bare && !o.hat) g.shell('b', 0.042, 0.013, 0.042, 0.004, (o.y ?? 0) + (o.sit ? 0.122 : 0.18), -0.001, team(TEAM_A, 0.72), false, -0.14);
  return g;
}
/** Un soldat ou l'autre : `who` 0 le nôtre, 1 le leur */
export const either = (K: ModelKit, f: Lean, people: People, age: number, who: number, x: number, z: number, ry: number, o: MateO = {}) => (who ? mate(K, f, people, age, x, z, ry, o) : ours(K, f, age, x, z, ry, o));
/** De loin, le même : deux blocs à sa couleur */
export const eitherFar = (f: Lean, people: People, age: number, who: number, x: number, z: number, y = 0) => blob(f, x, z, y + 0.03, who ? troop(people, age).coat : TEAM_A);

/** Anneaux empilés le long de y ([y, milieu x, milieu z, demi-largeur x, demi-largeur z]) à `seg` pans ; `c` : la couleur du pan k entre les anneaux i et i + 1. Ouvert en bas, fermé en haut si `lid` */
export function stack(f: Lean, R: [number, number, number, number, number][], seg: number, c: (i: number, k: number) => number, o: { lid?: number; glow?: (i: number, k: number) => Glow } = {}) {
  const at = (i: number, k: number): V3 => { const a = ((k + 0.5) / seg) * PI * 2, r = R[i]; return [r[1] + Math.sin(a) * r[3], r[0], r[2] + Math.cos(a) * r[4]]; };
  for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < seg; k++) facet(f, [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], c(i, k), o.glow?.(i, k) ?? false);
  if (o.lid !== undefined) facet(f, Array.from({ length: seg }, (_, k) => at(R.length - 1, k)), o.lid);
}
/** Dessine `draw` penché de `a` radians autour de l'axe `ax` qui passe par `P` (repère du modèle) */
export function tipped(q: Parts, P: V3, ax: V3, a: number, draw: (t: Parts) => void) {
  const t = new Parts(); draw(t); const m = new THREE.Matrix4().makeTranslation(...P).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...ax), a)).multiply(new THREE.Matrix4().makeTranslation(-P[0], -P[1], -P[2]));
  for (const L of ['body', 'glow'] as const) for (const g of t[L]) { g.applyMatrix4(m); q[L].push(g); }
}
/** Échelle de `a` à `b` (repère de `f`), large de `w` */
export function steps(f: Lean, a: V3, b: V3, n: number, w = 0.05, c = C.wood) {
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, ux = (b[2] - a[2]) / d, uz = -(b[0] - a[0]) / d, h = w / 2;
  for (const s of [-1, 1]) f.tube([a[0] + ux * s * h, a[1], a[2] + uz * s * h], [b[0] + ux * s * h, b[1], b[2] + uz * s * h], 0.006, c, false, 4);
  for (let i = 1; i <= n; i++) { const t = i / (n + 1), m: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; f.tube([m[0] - ux * h, m[1], m[2] - uz * h], [m[0] + ux * h, m[1], m[2] + uz * h], 0.0045, dk(c, 0.85), false, 3); }
}
export interface HallO { floors?: number; door?: number; win?: number[]; side?: number; back?: boolean; dome?: [number, number]; roofH?: number; flat?: boolean }
/**
 * Le logis au style de l'allié, plus léger qu'`allyWing` : murs w × d hauts de `h`, centrés en (x, z), façade vers +z ; les
 * fenêtres `win` (places le long de la façade) à chaque étage, la porte ; corniche, créneaux et coupole chez les Sablais, poutre
 * et toit courbe chez les Jadéens, toit arrondi chez les Septi. Rend le haut du toit
 */
export function hall(p: Parts, people: People, age: number, x: number, z: number, w: number, d: number, h: number, o: HallO = {}): number {
  const f = new Lean(p), c = pal(people, age), or = people === 'orient', fl = o.floors ?? 1, fh = h / fl;
  f.box(w, h, d, x, 0, z, c.wall); f.box(w + 0.024, 0.045, d + 0.024, x, 0, z, age >= 4 ? c.trim : dk(c.trim, 0.9));
  const F = new Face(p, 0, x, z + d / 2 + 0.001), ww = age >= 4 ? 0.12 : 0.08, wh = Math.min(fh * 0.5, 0.16);
  for (let i = 0; i < fl; i++) {
    const y = 0.012 + 0.09 + i * fh; allyWindows(F, (o.win ?? []).filter((u) => i > 0 || o.door === undefined || Math.abs(u - o.door) > 0.12), y, ww, wh, people, age, false);
    for (const s of [-1, 1]) if (o.side) allyWindows(new Face(p, (s * PI) / 2, x + s * (w / 2 + 0.001), z), o.side > 1 ? [-d * 0.22, d * 0.22] : [0], y, ww, wh, people, age, false);
    if (o.back) allyWindows(new Face(p, PI, x, z - d / 2 - 0.001), [-w * 0.3, 0, w * 0.3], y, ww, wh, people, age, false);
    if (i) f.shell('tb', w + 0.012, 0.022, d + 0.012, x, i * fh, z, age <= 3 && !or ? AS.beam : c.trim);
  }
  if (o.door !== undefined) {
    if (or && age <= 3) door(F, o.door, 0.11, 0.19, 'pointed', c.trim, 0x5a3e2a, { step: c.trim });
    else { const g = f.sub(x + o.door, z + d / 2); g.plate(0.17, 0.23, 0.008, 0, 0, 0.004, age >= 4 ? c.trim : AS.redDark); g.plate(0.13, 0.2, 0.004, 0, 0, 0.01, age >= 4 ? c.glass : AS.red, age >= 4); g.plate(0.006, 0.2, 0.003, 0, 0, 0.013, age >= 4 ? c.metal : AS.redDark); g.box(0.2, 0.018, 0.06, 0, 0, 0.03, c.trim); }
  }
  if (or) {
    f.shell('b', w + 0.04, 0.03, d + 0.04, x, h, z, c.trim); f.plate(w - 0.06, 0.035, 0.004, x, h - 0.05, z + d / 2 + 0.002, c.accent); for (let k = 0; k < Math.round(w / 0.16); k++) f.plate(0.05, 0.022, 0.003, x - w / 2 + 0.1 + k * 0.16, h - 0.044, z + d / 2 + 0.005, age >= 4 ? GOLD : 0xf3eee3);
    if (age <= 3) merlons(F, w, h + 0.042, c.wall, age === 2 ? 'step' : 'round', 0.3, 0.07, 0.03);
    else { f.box(w + 0.04, 0.045, 0.02, x, h + 0.03, z + d / 2, c.wall); if (age >= 5) f.shell('tb', w + 0.045, 0.012, d + 0.045, x, h + 0.01, z, c.neon, 'neon'); }
    return o.dome ? drumDome(p, age, x + o.dome[0], h + 0.042, z, o.dome[1]) : h + 0.1;
  }
  f.shell('tb', w + 0.03, 0.045, d + 0.03, x, h - 0.045, z, age <= 3 ? AS.beam : age === 4 ? c.accent : c.trim); f.shell('tb', w + 0.036, 0.01, d + 0.036, x, h - 0.026, z, AS.gold);
  if (age <= 3) for (const u of [-w / 2, ...(w > 1 ? [-w / 6, w / 6] : []), w / 2]) if (o.door === undefined || Math.abs(u - o.door) > 0.12) f.wall(0.019, 0.022, h - 0.05, 6, x + u, 0, z + d / 2 + 0.03, AS.red);
  const rh = o.roofH ?? (age === 4 ? 0.14 : Math.min(0.3, d * 0.5));
  hipRoof(p, w + 0.2, d + 0.2, rh, x, h + 0.012, z, c.roof, 0, { lod: true, rows: 0, hips: age !== 4, ...(age >= 5 ? { glow: 'neon' as Glow, edge: c.neon, t: 0.02 } : {}) });
  return h + rh;
}
/** Le même vu de loin : murs, bande de fenêtres, toit */
export function hallFar(f: Lean, people: People, age: number, x: number, z: number, w: number, d: number, h: number, o: HallO = {}) {
  const c = pal(people, age), or = people === 'orient', fl = o.floors ?? 1, fh = h / fl;
  f.box(w, h, d, x, 0, z, c.wall); for (let i = 0; i < fl; i++) for (const u of o.win ?? []) f.plate(age >= 4 ? 0.12 : 0.08, Math.min(fh * 0.5, 0.16), 0.004, x + u, 0.1 + i * fh, z + d / 2 + 0.002, or || age >= 4 ? c.glass : AS.paper, true);
  if (or) { f.box(w + 0.04, 0.07, d + 0.04, x, h, z, c.trim); if (o.dome) { const r = o.dome[1]; f.wall(r, r, r * 0.5, 6, x + o.dome[0], h + 0.07, z, c.wall); f.ball(r, x + o.dome[0], h + 0.07 + r * 0.5, z, age <= 3 ? 0x2f9e9a : age === 4 ? 0xd9b24a : 0xa8d0da, false, 1, 1.1, 1); } return; }
  const rh = o.roofH ?? (age === 4 ? 0.14 : Math.min(0.3, d * 0.5)); f.gable(w + 0.2, rh, Math.min(d + 0.2, 2 * (1.01 - Math.abs(z))), x, h, z, c.roof);
}
/** De loin, nos deux drapeaux sont dessinés par leurs pièces qui flottent : il ne manque que les mâts */
export function polesFar(f: Lean, x: number, z: number, h: number, gap: number, c: number) { for (const s of [-1, 1]) f.shell('tb', 0.014, h, 0.014, x + (s * gap) / 2, 0, z, c); }
/** Marmite et ce qui mijote dedans */
export function pot(f: Lean, x: number, y: number, z: number, r: number, h: number, c: number, fill: number, glow: Glow = false) { f.wall(r, r * 0.82, h, 8, x, y, z, c); f.cyl(r * 1.08, r * 1.08, h * 0.12, 8, x, y + h * 0.9, z, dk(c, 1.15)); f.cyl(r * 0.9, r * 0.9, 0.004, 8, x, y + h * 1.02, z, fill, glow); }
/** Fil à linge entre deux points et les pièces `cols` qui y sèchent */
export function washing(f: Lean, a: V3, b: V3, cols: number[], sz = 0.05) {
  const g = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); f.tube(a, b, 0.0025, ROPE, false, 3);
  cols.forEach((c, i) => { const t = (i + 0.7) / (cols.length + 0.4), h = sz * (1 + (i % 3) * 0.35); f.box(sz * 0.8, h, 0.005, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - h, a[2] + (b[2] - a[2]) * t, c, false, 0, g); });
}
/** Muret de l'enceinte devant la cour, sa porte au milieu (de `gate` de demi-largeur), au style de l'allié */
export function front(p: Parts, people: People, age: number, gate: number, z = 0.93) {
  const f = new Lean(p), c = pal(people, age), or = people === 'orient', h = age <= 3 ? 0.13 : 0.07;
  for (const s of [-1, 1]) {
    const L = 0.95 - gate, x = s * (gate + L / 2); f.box(L, h, 0.045, x, 0, z, age <= 3 ? c.wall : c.trim); f.box(L + 0.01, 0.014, 0.065, x, h, z, or ? c.trim : age <= 3 ? dk(c.roof, 0.85) : c.accent, age === 5 ? 'neon' : false);
    if (or && age <= 3) for (let k = 0; k < Math.round(L / 0.12); k++) f.shell('b', 0.05, 0.035, 0.045, s * (gate + 0.07 + k * 0.12), h + 0.014, z, c.wall);
    f.box(0.075, h + 0.09, 0.075, s * gate, 0, z, c.trim); f.box(0.09, 0.014, 0.09, s * gate, h + 0.09, z, c.accent);
  }
}

// ---------- Moyen Âge : la surprise ----------

/** Le demi-tour d'un pan de tissu jeté sur le dos du cheval, de z0 à z1, à `r` du milieu (0, y) */
function blanket(g: Lean, y: number, z0: number, z1: number, rx: number, ry: number, c: number, from = 2.0) {
  const n = 8, at = (k: number): [number, number] => { const a = -from + (2 * from * k) / n; return [Math.sin(a) * rx, y + Math.cos(a) * ry]; };
  for (let k = 0; k < n; k++) { const [x0, y0] = at(k), [x1, y1] = at(k + 1); facet(g, [[x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0]], c); }
}
/** Tête et épaules de celui qui regarde par une lucarne (repère : vers +z, le menton à la hauteur `y`) */
function peeper(g: Lean, y: number, people: People, who: number, skin: number, shush = false) {
  const t = troop(people, 2); g.shell('b', 0.06, 0.026, 0.03, 0, y - 0.026, 0.0, who ? t.coat : TEAM_A); g.shell('b', 0.036, 0.036, 0.034, 0, y, 0.006, skin);
  if (who) headgear(g, y + 0.04, people, 2); else g.ball(0.027, 0, y + 0.036, 0.005, STEEL, false, 1, 0.8, 1);
  if (shush) { g.tube([0.034, y - 0.022, 0.012], [0.006, y + 0.008, 0.032], 0.008, TEAM_A, false, 4); g.box(0.008, 0.02, 0.008, 0.002, y + 0.004, 0.03, skin); }
}
function surprise(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 2), S = still(K), PL = [[0xb98a56, 0xa67846], [0xa87e54, 0x966c42], [0xc29a68, 0xae8452]][v], CLOTH = c.flag, WOOL = [0xd8b06a, 0xc8a878, 0xb87850][v];
  // la cour de sable battu, ses ornières ; le logis au fond, sa tour de guet basse
  f.box(1.86, 0.006, 1.44, 0, -0.009, 0.2, c.ground); for (let k = 0; k < 12; k++) f.add(new THREE.PlaneGeometry(0.16, 0.035).rotateX(-PI / 2), -0.8 + H(k, 3) * 1.6, -0.002, -0.3 + H(k, 4) * 1.1, c.ground2, false, 0, 0, H(k, 5) * 0.6);
  hall(p, people, 2, 0, -0.72, 1.62, 0.4, 0.36, { door: -0.52, win: [-0.68, -0.22, 0.1, 0.42, 0.68], side: 1, back: true, dome: [0.52, 0.15] });
  // le grand cheval : le plateau et ses roues pleines, les pattes, le tonneau du ventre en longues planches
  const h = f.sub(0.0, 0.08, 1.18), W = dk(PL[1], 0.72);
  h.box(0.34, 0.045, 1.02, 0, 0.1, 0.02, W); for (const d of [-0.42, 0.44]) { h.tube([-0.24, 0.1, d], [0.24, 0.1, d], 0.016, IRON, false, 5); for (const s of [-1, 1]) { h.add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10).rotateZ(PI / 2), s * 0.215, 0.1, d, PL[0]); h.add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6).rotateZ(PI / 2), s * 0.217, 0.1, d, IRON); } }
  for (const [s, d, e] of [[-1, -0.3, -0.03], [1, -0.3, 0.03], [-1, 0.27, 0.03], [1, 0.27, -0.03]]) { limb(h, [s * 0.1, 0.15, d + e], [s * 0.09, 0.5, d], 0.034, 0.062, PL[1], 6); h.cup(0.045, 0.055, 0.05, 6, s * 0.1, 0.145, d + e, W); }
  loft(h, [[0, 0.6, -0.4, 0.1, 0.11], [0, 0.61, -0.31, 0.168, 0.172], [0, 0.59, -0.05, 0.185, 0.182], [0, 0.6, 0.2, 0.178, 0.18], [0, 0.63, 0.35, 0.115, 0.14]], 10, (_, k) => (k % 2 ? PL[0] : PL[1]));
  // le cou, la tête, les yeux ronds, la crinière de corde, la bride et le gros nœud du cadeau
  limb(h, [0, 0.64, 0.29], [0, 1.02, 0.5], 0.118, 0.072, PL[0], 8); loft(h, [[0, 1.04, 0.4, 0.05, 0.055], [0, 1.045, 0.5, 0.07, 0.08], [0, 1.02, 0.6, 0.062, 0.07], [0, 0.965, 0.75, 0.05, 0.05]], 6, (i, k) => (i === 2 ? dk(PL[0], 0.9) : k % 2 ? PL[0] : PL[1]));
  for (const s of [-1, 1]) { h.add(new THREE.CircleGeometry(0.026, 9).rotateY((s * PI) / 2), s * 0.071, 1.06, 0.535, WHITE); h.add(new THREE.CircleGeometry(0.013, 7).rotateY((s * PI) / 2), s * 0.0725, 1.056, 0.543, DARK); h.add(new THREE.ConeGeometry(0.022, 0.075, 4), s * 0.038, 1.145, 0.47, PL[1], false, -s * 0.2); h.box(0.012, 0.012, 0.006, s * 0.02, 0.975, 0.752, DARK); h.tube([s * 0.066, 1.09, 0.44], [s * 0.056, 0.985, 0.66], 0.007, CLOTH, false, 4); }
  h.shell('f', 0.118, 0.018, 0.02, 0, 0.99, 0.66, CLOTH); h.box(0.07, 0.008, 0.012, 0, 0.945, 0.752, DARK);
  for (let k = 0; k < 8; k++) { const t = k / 7; h.add(new THREE.BoxGeometry(0.034, 0.1, 0.05), 0, 0.77 + t * 0.35, 0.235 + t * 0.2, k % 2 ? ROPE : dk(ROPE, 0.84), false, (H(k, 7) - 0.5) * 0.5, -0.55); } h.box(0.04, 0.05, 0.05, 0, 1.09, 0.53, ROPE);
  for (const s of [-1, 1]) { facet(h, [[s * 0.012, 0.77, 0.47], [s * 0.13, 0.84, 0.48], [s * 0.13, 0.72, 0.48]].reverse() as V3[], RED); facet(h, [[s * 0.012, 0.77, 0.471], [s * 0.13, 0.84, 0.48], [s * 0.13, 0.72, 0.48]] as V3[], RED); h.box(0.03, 0.12, 0.008, s * 0.04, 0.645, 0.462, dk(RED, 0.88), false, s * 0.28); } h.box(0.045, 0.045, 0.03, 0, 0.75, 0.465, dk(RED, 1.1));
  // la queue de corde, le tapis de selle et ses pompons, l'écu des deux armées
  for (const d of [-0.02, 0, 0.02]) h.tube([d, 0.66, -0.4], [d * 2.2, 0.32, -0.54], 0.014, d ? ROPE : dk(ROPE, 0.84), false, 4); blanket(h, 0.592, -0.14, 0.1, 0.191, 0.19, CLOTH); blanket(h, 0.592, -0.17, -0.14, 0.191, 0.19, GOLD); blanket(h, 0.592, 0.1, 0.13, 0.191, 0.19, GOLD);
  h.box(0.1, 0.012, 0.14, 0, 0.782, -0.02, dk(CLOTH, 0.75)); h.box(0.09, 0.05, 0.02, 0, 0.79, -0.08, C.darkwood); h.box(0.07, 0.04, 0.02, 0, 0.79, 0.045, C.darkwood);
  // les lucarnes de ses deux flancs, allumées : ils sont tous là ; « chut », fait le nôtre
  const SK = [0xe8b894, 0xc89870, 0xa87850, 0xf0c8a4];
  for (const s of [-1, 1]) for (const [i, z] of [[0, -0.235], [1, 0.0], [2, 0.225]]) { const g = h.sub(s * 0.178, z, (s * PI) / 2); g.plate(0.1, 0.095, 0.008, 0, 0.558, 0.002, W); g.plate(0.08, 0.076, 0.004, 0, 0.568, 0.008, 0xffce78, true); if (s < 0 || i !== 1) peeper(g, 0.588, people, (i + (s < 0 ? 0 : 1)) % 2, SK[(i + (s < 0 ? 0 : 2)) % 4], s < 0 && i === 2); g.box(0.09, 0.008, 0.035, 0, 0.556, 0.018, W); }
  { const g = h.sub(0, -0.4, PI); g.add(new THREE.CircleGeometry(0.052, 10), 0, 0.625, 0.004, 0xffce78, true); peeper(g, 0.6, people, 0, SK[0]); }
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) h.add(new THREE.PlaneGeometry(0.06, 0.006).rotateY((s * PI) / 2), s * 0.1705, 0.505, -0.26 + k * 0.13, 0xffce78, true, 0, 0, 0);
  // le linge de trois jours entre les pattes, les bottes au frais sur le plateau
  washing(h, [-0.13, 0.42, -0.27], [-0.13, 0.42, 0.25], [WHITE, TEAM_A, CLOTH, WHITE, WOOL, TEAM_A]); for (let k = 0; k < 3; k++) for (const e of [-0.012, 0.012]) { h.box(0.014, 0.036, 0.014, -0.12, 0.145, -0.12 + k * 0.11 + e, DARK); h.box(0.026, 0.013, 0.014, -0.128, 0.145, -0.12 + k * 0.11 + e, DARK); }

  // le cuisinier sur l'échelle, qui monte un bol ; en bas la marmite sur son feu, et la file de ceux qui voudraient bien se cacher aussi
  steps(h, [-0.5, 0, 0.0], [-0.21, 0.55, 0.0], 7, 0.055); { const g = h.sub(-0.385, 0, PI / 2), n = mate(K, g, people, 2, 0, 0, 0, { y: 0.27, body: WHITE, bare: true, apron: CREAM, L: [-0.04, 0.42, 0.06], R: [0.03, 0.44, 0.075], step: 0.02 }); n.cup(0.026, 0.02, 0.034, 7, 0, 0.452, 0, WHITE); n.wall(0.032, 0.018, 0.02, 7, 0.02, 0.44, 0.09, 0x8a5a34); n.cyl(0.028, 0.028, 0.003, 7, 0.02, 0.457, 0.09, 0xe8943a); }
  { const g = f.sub(-0.68, 0.5); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; g.tube([Math.sin(a) * 0.11, 0, Math.cos(a) * 0.11], [0, 0.27, 0], 0.007, C.darkwood, false, 4); } g.tube([0, 0.27, 0], [0, 0.14, 0], 0.003, IRON, false, 3); pot(g, 0, 0.075, 0, 0.062, 0.07, 0x3a3a40, 0xe8943a, true); for (let k = 0; k < 4; k++) g.cone(0.02, 0.06, 5, Math.sin(k * 1.6) * 0.03, 0.006, Math.cos(k * 1.6) * 0.03, k % 2 ? 0xffb84a : 0xff7a2a, true); for (let k = 0; k < 3; k++) g.box(0.11, 0.016, 0.018, 0, 0, 0, C.darkwood, false, 0, k * 1.05); }
  K.smoke(-0.68, 0.24, 0.5, 0);
  { const g = ours(K, f, 2, -0.56, 0.62, -2.4, { bare: true, apron: WHITE, R: [0.03, 0.17, 0.075], work: { s: 1, amp: 0.3, freq: 0.6, tool: (q, m) => q.tube([m[0], m[1] + 0.05, m[2] - 0.02], [m[0] - 0.01, m[1] - 0.05, m[2] + 0.06], 0.005, C.wood, false, 3) } }); void g; }
  [0, 1, 0].forEach((w, k) => { const g = either(k === 1 ? K : S, f, people, 2, w, -0.6 + k * 0.14 - 0.12, 0.13 - k * 0.025, 1.3, { L: [-0.03, 0.13, 0.045], ...(k === 1 ? { look: { amp: 0.6, freq: 0.3 } } : {}) }); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.085, 6).rotateZ(PI / 2), 0, 0.15, -0.036, [WOOL, CLOTH, WHITE][k]); });
  // devant, les deux capitaines regardent ailleurs et sifflotent, les mains dans le dos
  for (const [x, w, r] of [[0.12, 1, 0.5], [0.27, 0, -0.35]]) either(K, f, people, 2, w, x, 0.62, r, { L: [-0.018, 0.09, -0.03], R: [0.018, 0.09, -0.03], look: { amp: 0.7, freq: 0.22, phase: w * 2 }, beard: w ? [0x3a2a20, 0.02] : undefined });
  // l'âne amoureux : le bouquet entre les dents, les yeux au ciel
  { const g = f.sub(0.72, 0.6, 2.25, 1.15); horse(g, 0x9a9490, 0x4a4644); for (const s of [-1, 1]) g.box(0.012, 0.055, 0.01, 0.088, 0.175, s * 0.014, 0x8a8480, false, 0.25); g.box(0.022, 0.024, 0.028, 0.152, 0.134, 0, WHITE, false, -0.35); for (let k = 0; k < 4; k++) { const z = -0.03 + k * 0.02; g.tube([0.165, 0.137, 0], [0.185, 0.17 + (k % 2) * 0.012, z], 0.003, 0x5a9a4a, false, 3); g.box(0.018, 0.018, 0.018, 0.186, 0.165 + (k % 2) * 0.012, z, [0xf27a9a, 0xf2c84a, WHITE, 0xf27a9a][k], false, 0.5); } }
  // les épieux au râtelier, la cible et ses flèches, les tonneaux ; le muret, ses torches
  { const g = f.sub(0.8, 0.02, -0.5); g.box(0.3, 0.014, 0.03, 0, 0.13, 0, C.wood); for (const s of [-1, 1]) g.box(0.02, 0.15, 0.04, s * 0.14, 0, 0, C.darkwood); for (let k = 0; k < 5; k++) { g.tube([-0.1 + k * 0.05, 0, 0.05], [-0.1 + k * 0.05, 0.34, -0.03], 0.0045, 0x6b4a30, false, 3); g.cone(0.01, 0.034, 4, -0.1 + k * 0.05, 0.335, -0.031, STEEL); } }
  { const g = f.sub(-0.86, -0.22, 1.0); g.box(0.02, 0.1, 0.02, 0, 0, 0, C.darkwood); g.add(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 10).rotateX(PI / 2), 0, 0.17, 0, 0xd8c080); [[0.066, WHITE], [0.044, RED], [0.02, WHITE]].forEach(([r, k], i) => g.add(new THREE.CircleGeometry(r, 9), 0, 0.17, 0.0205 + i * 0.001, k)); g.tube([0.05, 0.2, 0.02], [0.08, 0.24, 0.11], 0.003, 0x6b4a30, false, 3); }
  front(p, people, 2, 0.24); for (const s of [-1, 1]) torch(p, s * 0.24, 0.86, 0.26); tree(p, people, -0.84, 0.3, 0.54, 1); tree(p, people, 0.88, -0.3, 0.56, 3); shrub(p, 0.5, 0.85, 0.05, v); shrub(p, -0.42, 0.85, 0.045, v + 1);
  twoFlags(p, K, people, -0.62, 0.82, 0.62, 0.17, c.wood);
}
function surpriseFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 2), PL = [0xb98a56, 0xa87e54, 0xc29a68][v], h = f.sub(0, 0.08, 1.18);
  f.box(1.86, 0.006, 1.44, 0, -0.009, 0.2, c.ground); hallFar(f, people, 2, 0, -0.72, 1.62, 0.4, 0.36, { win: [-0.68, -0.22, 0.1, 0.42, 0.68], dome: [0.52, 0.15] });
  h.box(0.34, 0.05, 1.02, 0, 0.1, 0.02, dk(PL, 0.65)); for (const d of [-0.42, 0.44]) for (const s of [-1, 1]) h.box(0.04, 0.17, 0.17, s * 0.215, 0.015, d, PL); for (const s of [-1, 1]) for (const d of [-0.3, 0.27]) h.shell('tb', 0.085, 0.32, 0.085, s * 0.095, 0.15, d, dk(PL, 0.85));
  loft(h, [[0, 0.6, -0.4, 0.11, 0.12], [0, 0.6, -0.1, 0.18, 0.18], [0, 0.6, 0.35, 0.13, 0.15]], 6, (_, k) => (k % 2 ? PL : dk(PL, 0.9))); limb(h, [0, 0.64, 0.29], [0, 1.04, 0.5], 0.118, 0.075, PL, 5); h.box(0.12, 0.13, 0.34, 0, 0.96, 0.58, PL); limb(h, [0, 0.76, 0.24], [0, 1.12, 0.44], 0.035, 0.03, ROPE, 4); blanket(h, 0.592, -0.17, 0.13, 0.195, 0.194, c.flag); h.box(0.2, 0.07, 0.04, 0, 0.74, 0.47, RED); h.box(0.05, 0.34, 0.05, 0, 0.32, -0.47, ROPE);
  for (const s of [-1, 1]) for (const z of [-0.235, 0, 0.225]) h.box(0.01, 0.075, 0.08, s * 0.184, 0.568, z, 0xffce78, true);
  [[-0.72, 0.13, 0], [-0.58, 0.1, 1], [-0.44, 0.08, 0], [0.12, 0.62, 1], [0.27, 0.62, 0], [-0.56, 0.62, 0]].forEach(([x, z, w]) => eitherFar(f, people, 2, w, x, z)); f.cone(0.05, 0.12, 5, -0.68, 0, 0.5, 0xffa84a, true); { const g = f.sub(0.72, 0.6, 2.25); g.box(0.18, 0.09, 0.06, 0, 0.06, 0, 0x9a9490); g.box(0.07, 0.07, 0.04, 0.12, 0.13, 0, 0x9a9490); }
  for (const s of [-1, 1]) f.box(0.71, 0.14, 0.05, s * 0.595, 0, 0.93, c.wall); polesFar(f, -0.62, 0.82, 0.62, 0.17, c.wood); greenFar(f, people, [[-0.9, 0.3, 0.56], [0.88, -0.3, 0.56]]);
}
/** Les arbres de l'allié, de loin, gardés dans la parcelle : [x, z, hauteur] */
export function greenFar(f: Lean, people: People, at: [number, number, number][]) { for (const [x0, z0, h] of at) { const m = 1 - h * 0.3, x = Math.max(-m, Math.min(m, x0)), z = Math.max(-m, Math.min(m, z0)); f.shell('tb', 0.03, h * 0.9, 0.03, x, 0, z, 0x7a6048); if (people === 'orient' || isSepti()) f.cone(h * 0.3, h * 0.22, 6, x, h * 0.86, z, 0x669a48); else f.cone(h * 0.26, h * 0.6, 6, x, h * 0.4, z, AS.pine); } }

// ---------- Époque industrielle : après vous ----------

/** Où monte la pyramide, et à quelle hauteur est le ballon */
const PYR: [number, number] = [-0.2, -0.16], BALL: V3 = [-0.2, 0.69, -0.24];
function bow(K: ModelKit, f: Lean, people: People, who: number, x: number, z: number, ry: number, phase: number) {
  // penché vers l'autre, le chapeau à la main, l'autre bras qui montre l'échelle
  const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]), n = either(still(K), g, people, 3, who, x, z, ry, { bare: true, L: [-0.05, 0.1, 0.05], R: [0.075, 0.12, 0.045], beard: who ? [0x2a2220, 0.026] : [0xd8d4cc, 0.012, 0.04] }); if (who) headgear(n.sub(-0.055, 0.06), 0.095, people, 3); else { n.box(0.038, 0.018, 0.038, -0.055, 0.09, 0.062, 0x2a2e40); n.box(0.03, 0.006, 0.026, -0.055, 0.094, 0.09, 0x2a2e40); } n.box(0.012, 0.012, 0.004, 0.016, 0.115, 0.019, GOLD); n.box(0.03, 0.008, 0.01, 0, 0.136, 0.014, GOLD); };
  if (K.fan) K.fan(draw, f.w(x, 0.07, z), [Math.cos(ry), 0, -Math.sin(ry)], 0.3, 0.45, phase); else draw(f.p);
}
/** Faisceau de trois fusils */
function rifles(f: Lean, x: number, z: number) { for (let k = 0; k < 3; k++) { const a = k * 2.09; f.tube([x + Math.sin(a) * 0.06, 0, z + Math.cos(a) * 0.06], [x - Math.sin(a) * 0.012, 0.2, z - Math.cos(a) * 0.012], 0.007, 0x5a3e2c, false, 4); f.tube([x - Math.sin(a) * 0.012, 0.2, z - Math.cos(a) * 0.012], [x - Math.sin(a) * 0.03, 0.27, z - Math.cos(a) * 0.03], 0.004, STEEL, false, 3); } }
/** Le ballon de cuir, à quartiers */
function football(f: Lean, x: number, y: number, z: number, r: number, c: number) { f.ball(r, x, y, z, c, false, 1, 1, 1, 1); for (const s of [0, 1]) f.add(new THREE.TorusGeometry(r, r * 0.09, 3, 9).rotateY(s * 1.57 + 0.4), x, y, z, dk(c, 0.55)); }
function pyramid(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 3), S = still(K), H3 = 0.8, zf = -0.36, LEATHER = [0xc8763a, 0xb8643a, 0xd08a4a][v], or = people === 'orient';
  // la cour devenue terrain : la craie, le but entre deux faisceaux de fusils
  f.box(1.86, 0.006, 1.4, 0, -0.009, 0.24, c.ground); const chalk = (x: number, z: number, w: number, d: number) => f.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), x, -0.0015, z, WHITE); chalk(0.1, 0.84, 1.5, 0.012); chalk(-0.64, 0.46, 0.012, 0.76); chalk(0.84, 0.46, 0.012, 0.76); chalk(0.1, 0.46, 0.012, 0.76); f.add(new THREE.RingGeometry(0.13, 0.142, 16).rotateX(-PI / 2), 0.1, -0.0015, 0.46, WHITE);
  // la caserne à deux étages, son horloge, sa cheminée
  const top = hall(p, people, 3, 0, -0.62, 1.64, 0.5, H3, { floors: 2, door: 0.6, win: [-0.68, -0.44, 0.02, 0.3, 0.6], side: 1, back: true, dome: [-0.5, 0.14] });
  f.box(0.07, or ? 0.2 : 0.3, 0.07, 0.72, or ? H3 : H3 - 0.02, -0.72, c.brick); f.box(0.085, 0.02, 0.085, 0.72, or ? H3 + 0.2 : H3 + 0.28, -0.72, c.trim); K.smoke(0.72, or ? H3 + 0.25 : H3 + 0.33, -0.72, 0); void top;
  // la potence du palan, et le ballon coincé dessus
  f.box(0.035, 0.035, 0.24, BALL[0], 0.62, -0.25, C.darkwood); f.tube([BALL[0], 0.5, zf], [BALL[0], 0.63, -0.17], 0.01, C.darkwood, false, 4); f.box(0.09, 0.012, 0.012, BALL[0], 0.655, -0.18, IRON); football(f, BALL[0], BALL[1] + 0.012, BALL[2], 0.042, LEATHER); f.box(0.06, 0.05, 0.04, 0.42, 0.68, -0.32, TEAM_A, false, 0.4); f.tube([0.4, 0.69, -0.31], [0.47, 0.6, -0.29], 0.003, TEAM_A, false, 3);
  // la pyramide : quatre, trois, deux, un, qui tangue ; en bas ça devient rouge
  { const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); let n = 0;
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) { const x = PYR[0] + (k - (3 - r) / 2) * 0.104, y = r * 0.133, w = n++ % 2, m = either(S, g, people, 3, w, x, PYR[1] + (r % 2 ? -0.004 : 0.004), r === 3 ? PI : 0, r === 3 ? { y, L: [-0.045, y + 0.1, 0.03], R: [0.02, y + 0.245, 0.03] } : { y, L: [-0.036, y + 0.155, 0.024], R: [0.036, y + 0.155, 0.024], skin: r === 0 ? [0xe87a60, 0xe89a78, 0xd87058, 0xe89a78][k] : undefined }); if (r === 0) m.box(0.02, 0.008, 0.004, 0, 0.147, 0.017, k === 2 ? DARK : 0x9a3a2a); } };
    if (K.fan) K.fan(draw, f.w(PYR[0], 0, PYR[1]), [0, 0, 1], 0.045, 0.5, 0); else draw(p); }
  // la mouche... et le chien qui tire sur le pantalon du plus rouge
  { const g = f.sub(-0.5, -0.1, 0.25); hound(g, 0, 0, 0, 0xc89a5a); g.box(0.03, 0.012, 0.012, 0.075, 0.075, 0, 0x2a3e6a); }
  // l'échelle qui monte droit au ballon, le nid sur son barreau ; les deux officiers qui se cèdent la place
  steps(f, [0.17, 0, 0.12], [0.0, 0.74, -0.33], 9, 0.085, 0xc89a5e); { const g = f.sub(0.055, -0.185); g.wall(0.032, 0.02, 0.02, 7, 0, 0.5, 0.0, 0x8a6a3a); g.ball(0.018, 0, 0.525, 0, 0x5a8ac8); g.box(0.012, 0.012, 0.012, 0.014, 0.536, 0.006, 0xe8a03a); }
  bow(K, f, people, 0, 0.06, 0.2, 1.45, 0); bow(K, f, people, 1, 0.38, 0.19, -1.45, 2.4);
  // leurs ordonnances attendent : l'un avec le thé, l'autre avec l'ombrelle ; les tasses déjà vides
  { const g = mate(K, f, people, 3, 0.56, 0.02, -0.9, { L: [-0.035, 0.12, 0.055], R: [0.035, 0.12, 0.055] }); g.cyl(0.05, 0.05, 0.006, 8, 0, 0.122, 0.075, GOLD); g.cup(0.02, 0.016, 0.026, 6, 0, 0.128, 0.075, WHITE); for (const s of [-1, 1]) g.cup(0.01, 0.007, 0.012, 5, s * 0.032, 0.128, 0.08, WHITE); }
  { const g = ours(S, f, 3, -0.02, 0.36, 2.9, { R: [0.03, 0.18, 0.03], long: true }); g.tube([0.03, 0.12, 0.03], [0.03, 0.31, 0.045], 0.004, C.darkwood, false, 3); for (let k = 0; k < 6; k++) g.add(new THREE.ConeGeometry(0.1, 0.045, 6, 1, true, (k * PI) / 3, PI / 3), 0.03, 0.325, 0.045, k % 2 ? WHITE : c.flag); }
  // le but : le gardien dort debout contre les fusils, les joueurs assis par terre, l'enfant qui attend son ballon
  rifles(f, 0.86, 0.32); rifles(f, 0.86, 0.6); { const n = ours(S, f, 3, 0.83, 0.46, -PI / 2, { body: 0xe8c84a, L: [-0.05, 0.1, 0.03], R: [0.05, 0.1, 0.03] }); n.box(0.03, 0.028, 0.028, -0.05, 0.085, 0.035, C.wood); n.box(0.03, 0.028, 0.028, 0.05, 0.085, 0.035, C.wood); }
  [[0.42, 0.5, -2.6, 1], [0.54, 0.58, -2.9, 0], [0.4, 0.68, 2.9, 0]].forEach(([x, z, r, w], k) => either(k === 1 ? K : S, f, people, 3, w, x, z, r, { sit: true, y: 0.018, bare: k === 2, L: [-0.03, 0.05, 0.05], R: [0.035, 0.06, 0.03], ...(k === 1 ? { look: { amp: 0.35, freq: 0.25 } } : {}) }));
  f.box(0.24, 0.014, 0.06, -0.42, 0.052, 0.62, C.wood); for (const s of [-1, 1]) f.box(0.016, 0.052, 0.05, -0.42 + s * 0.1, 0, 0.62, C.darkwood); { const g = f.sub(-0.47, 0.62, 2.7, 0.75); mate(S, g, people, 3, 0, 0, 0, { sit: true, y: 0.088, bare: true, body: c.accent, L: [-0.012, 0.165, 0.028], R: [0.012, 0.165, 0.028] }); } { const g = f.sub(-0.37, 0.62, 2.9, 0.75); ours(S, g, 3, 0, 0, 0, { sit: true, y: 0.088, bare: true, L: [-0.012, 0.165, 0.028], R: [0.012, 0.165, 0.028], hair: 0xd8b060 }); }
  // le tableau des points, à égalité ; le tambour et le clairon oubliés dans l'herbe
  { const g = f.sub(-0.78, 0.34, 0.8); for (const s of [-1, 1]) g.box(0.014, 0.24, 0.014, s * 0.09, 0, 0, C.darkwood); g.box(0.24, 0.13, 0.014, 0, 0.12, 0, 0x2e3a34); neonWord(g, '1', -0.055, 0.145, 0.009, 0.9, WHITE, WHITE, false); neonWord(g, '1', 0.055, 0.145, 0.009, 0.9, WHITE, WHITE, false); g.plate(0.05, 0.02, 0.004, -0.055, 0.224, 0.008, TEAM_A); g.plate(0.05, 0.02, 0.004, 0.055, 0.224, 0.008, c.flag); }
  { const g = f.sub(-0.66, 0.72); g.wall(0.055, 0.055, 0.06, 9, 0, 0, 0, TEAM_A); g.cyl(0.058, 0.058, 0.008, 9, 0, 0.06, 0, CREAM); for (const s of [-1, 1]) g.tube([s * 0.01, 0.074, -0.05], [s * 0.03, 0.074, 0.06], 0.004, C.wood, false, 3); }
  // derrière, on fait le mur : des draps noués à la fenêtre, l'un descend, l'autre lui tient déjà les bottes
  { const g = f.sub(0, -0.872, PI); [WHITE, TEAM_A, WHITE, c.flag, WHITE].forEach((k, i) => { g.shell('', 0.034, 0.1, 0.016, (i % 2) * 0.006, 0.47 - i * 0.092, 0.026, k); g.box(0.044, 0.02, 0.026, 0.003, 0.462 - i * 0.092, 0.026, dk(k, 0.9)); }); mate(K, g, people, 3, 0, 0.062, PI, { y: 0.2, bare: true, L: [-0.01, 0.37, 0.034], R: [0.012, 0.34, 0.034], step: 0.02 }); const n = ours(S, g, 3, 0.14, 0.09, -1.2, { bare: true, R: [0.03, 0.12, 0.05], L: [0, 0.165, 0.03] }); for (const d of [0.018, 0.042]) { n.box(0.014, 0.04, 0.014, d, 0.08, 0.055, DARK); n.box(0.014, 0.012, 0.026, d, 0.08, 0.062, DARK); } }
  // le muret, ses lampes, les sacs de sable, les arbres
  front(p, people, 3, 0.24); for (const s of [-1, 1]) lamp(p, people, 3, s * 0.24, 0.86, 0.3); lamp(p, people, 3, 0.9, -0.24, 0.36); tree(p, people, -0.82, -0.2, 0.6, 3); shrub(p, 0.2, -0.3, 0.05, v); shrub(p, 0.84, 0.82, 0.045, v + 2); for (let k = 0; k < 3; k++) f.ball(0.05, -0.62 + k * 0.07 - (k === 2 ? 0.105 : 0), k === 2 ? 0.075 : 0.026, -0.27, [0xd8c8a0, 0xc8b890, 0xe0d2ac][k], false, 1.1, 0.6, 0.8);
  twoFlags(p, K, people, -0.74, 0.84, 0.62, 0.17, c.metal);
}
function pyramidFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 3), or = people === 'orient'; void v; let n = 0;
  f.box(1.86, 0.006, 1.4, 0, -0.009, 0.24, c.ground); f.box(1.5, 0.004, 0.02, 0.1, -0.004, 0.84, WHITE); hallFar(f, people, 3, 0, -0.62, 1.64, 0.5, 0.8, { floors: 2, win: [-0.68, -0.44, 0.02, 0.3, 0.6], dome: [-0.5, 0.14] }); f.box(0.07, 0.3, 0.07, 0.72, or ? 0.8 : 0.82, -0.72, c.brick);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) eitherFar(f, people, 3, n++ % 2, PYR[0] + (k - (3 - r) / 2) * 0.104, PYR[1], r * 0.133); f.box(0.035, 0.035, 0.24, BALL[0], 0.62, -0.25, C.darkwood); f.ball(0.044, BALL[0], 0.7, BALL[2], 0xc8763a); f.tube([0.17, 0, 0.12], [0.0, 0.74, -0.33], 0.025, 0xb8905a, false, 4);
  [[0.09, 0.2, 0], [0.35, 0.19, 1], [0.56, 0.02, 1], [0.83, 0.46, 0]].forEach(([x, z, w]) => eitherFar(f, people, 3, w, x, z)); [[0.42, 0.5, 1], [0.54, 0.58, 0], [0.4, 0.68, 0]].forEach(([x, z, w]) => eitherFar(f, people, 3, w, x, z, -0.02)); f.cone(0.1, 0.05, 6, 0.0, 0.31, 0.34, c.flag); f.box(0.24, 0.24, 0.02, -0.78, 0, 0.34, 0x2e3a34, false, 0, 0.8);
  for (const s of [-1, 1]) f.box(0.71, 0.14, 0.05, s * 0.595, 0, 0.93, c.wall); polesFar(f, -0.74, 0.84, 0.62, 0.17, c.metal); greenFar(f, people, [[-0.9, -0.2, 0.62]]);
}

// ---------- Époque moderne : la botte ----------

/** La botte : anneaux de la semelle au col ([y, milieu x, milieu z, demi-largeur, demi-longueur]), la pointe vers +z local */
const BOOT: [number, number, number, number, number][] = [[0.065, 0, 0.14, 0.185, 0.5], [0.16, 0, 0.14, 0.195, 0.5], [0.25, 0, 0.115, 0.188, 0.46], [0.33, 0, 0.05, 0.17, 0.375], [0.42, 0, -0.03, 0.158, 0.285], [0.54, 0, -0.085, 0.15, 0.22], [0.72, 0, -0.11, 0.158, 0.2], [0.98, 0, -0.12, 0.172, 0.205]];
/** Vers où pointe la botte ; les deux équipes au lacet : qui, dans quelle direction, à quelle distance de la botte */
const TOE = -0.32, PULL: [number, number, number][] = [[0, -1.08, 0.4], [1, 1.1, 0.36]];
/** Le devant de la botte à la hauteur `y` : z de la languette */
const shin = (y: number) => { for (let i = 0; i + 1 < BOOT.length; i++) { const a = BOOT[i], b = BOOT[i + 1]; if (y <= b[0]) { const t = Math.max(0, (y - a[0]) / (b[0] - a[0])); return a[2] + a[4] + (b[2] + b[4] - a[2] - a[4]) * t; } } return 0.085; };
/** Un tireur de lacet, arc-bouté en arrière, tourné vers +z local */
function tugger(K: ModelKit, f: Lean, people: People, who: number, x: number, z: number, ry: number, phase: number) {
  const draw = (q: Parts) => { const g = new Lean(q, f.x0, f.z0, f.ry, f.k, f.base); const n = either(still(K), g, people, 4, who, x, z, ry, { L: [-0.012, 0.115, 0.07], R: [0.012, 0.13, 0.062], step: 0.034 }); void n; };
  const c = Math.cos(f.ry + ry), s = Math.sin(f.ry + ry), P = f.w(x, 0, z), lean = (q: Parts) => tipped(q, P, [c, 0, -s], -0.38, draw);
  if (K.fan) K.fan(lean, P, [c, 0, -s], 0.08, 0.6, phase); else lean(f.p);
}
function boot(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 4), S = still(K), HIDE = [0x8a5532, 0x8a3e36, 0xa8763e][v], SOLE = 0x2a2624, LACE = 0xf0e2b8, or = people === 'orient';
  f.box(1.86, 0.006, 1.86, 0, -0.009, 0, c.ground); for (let k = 0; k < 9; k++) f.add(new THREE.PlaneGeometry(0.3, 0.012).rotateX(-PI / 2), -0.75 + (k % 5) * 0.36, -0.002, k < 5 ? 0.72 : 0.9, c.ground2);
  // la botte : semelle crantée, talon, cuir en grands pans, couture claire, bout ferré, bourrelet du col
  const b = f.sub(0.2, -0.3, TOE);
  stack(b, [[0, 0, 0.14, 0.215, 0.53], [0.07, 0, 0.14, 0.21, 0.525]], 14, () => SOLE, { lid: 0xd8b060 }); for (let k = 0; k < 9; k++) for (const s of [-1, 1]) b.box(0.05, 0.05, 0.045, s * 0.195 * Math.sqrt(Math.max(0.1, 1 - (((k - 4) * 0.1) / 0.55) ** 2)), 0, 0.14 + (k - 4) * 0.105, dk(SOLE, 0.7)); b.box(0.36, 0.05, 0.2, 0, 0.0, -0.3, dk(SOLE, 0.85));
  const front3 = (k: number) => k < 2 || k > 11; stack(b, BOOT, 14, (i, k) => (i < 2 && front3(k) ? dk(HIDE, 0.72) : i >= 3 && (k === 0 || k === 13) ? dk(HIDE, 0.6) : k % 2 ? HIDE : dk(HIDE, 0.94)));
  stack(b, [[0.96, 0, -0.12, 0.196, 0.23], [1.02, 0, -0.12, 0.204, 0.238], [1.05, 0, -0.12, 0.185, 0.22]], 14, (i) => dk(HIDE, i ? 0.8 : 0.66), { lid: c.ground }); b.add(new THREE.TorusGeometry(0.052, 0.012, 4, 8).rotateY(PI / 2), 0, 1.06, -0.35, dk(HIDE, 0.7)); b.box(0.05, 0.36, 0.012, 0, 0.6, -0.325, dk(HIDE, 0.7));
  for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2 + 0.13; b.ball(0.014, Math.sin(a) * 0.208, 0.952 - (k % 2) * 0.012, -0.12 + Math.cos(a) * 0.243, k % 2 ? 0xffd27a : 0xfff0c0, true); }
  // les crochets et les lacets croisés jusqu'en haut
  const Y = [0.36, 0.47, 0.58, 0.69, 0.8, 0.91], eye = (i: number, s: number): V3 => [s * (0.066 + i * 0.003), Y[i], shin(Y[i]) - 0.006 - i * 0.002];
  for (let i = 0; i < Y.length; i++) for (const s of [-1, 1]) { const e = eye(i, s); b.box(0.022, 0.022, 0.014, e[0], e[1] - 0.01, e[2] + 0.004, GOLD); if (i + 1 < Y.length) { const n = eye(i + 1, -s); b.tube([e[0], e[1], e[2] + 0.016], [n[0], n[1], n[2] + (s > 0 ? 0.022 : 0.016)], 0.011, LACE, false, 4); } }
  // les deux équipes, chacune son lacet : la corde part du dernier crochet et passe de main en main
  for (const [who, az, d0] of PULL) {
    const top = b.w(...eye(5, who ? 1 : -1)), T: V3 = [top[0], top[1] - 0.012, top[2]], dir: [number, number] = [Math.sin(az), Math.cos(az)]; const at = (d: number, y: number): V3 => [T[0] + dir[0] * d, y, T[2] + dir[1] * d];
    let a: V3 = [T[0], T[1], T[2]]; const pts: V3[] = [at(d0 - 0.02, 0.17), at(d0 + 0.42, 0.115), at(d0 + 0.48, 0.012)]; pts.forEach((n, i) => { if (i === 0) { const m: V3 = [(a[0] + n[0]) / 2, (a[1] + n[1]) / 2 - 0.035, (a[2] + n[2]) / 2]; f.tube(a, m, 0.011, LACE, false, 4); a = m; } f.tube(a, n, 0.011, LACE, false, 4); a = n; });
    for (let k = 0; k < 3; k++) { const [x, , z] = at(d0 + 0.06 + k * 0.15, 0); tugger(K, f, people, who, x, z, az + PI, who * 1.2 + k * 0.25); }
  }
  // on y habite : la porte dans le talon, les fenêtres au style de l'allié, le balcon de la languette, l'antenne
  { const g = b.sub(0.166, -0.1, PI / 2 + 0.22); g.box(0.15, 0.24, 0.05, 0, 0.0, 0.0, c.trim); g.plate(0.11, 0.2, 0.004, 0, 0.0, 0.026, or || isSepti() ? c.accent : AS.red); g.box(0.012, 0.012, 0.01, 0.036, 0.09, 0.03, GOLD); g.box(0.2, 0.014, 0.12, 0, 0.245, 0.05, c.accent); g.box(0.17, 0.03, 0.09, 0, 0, 0.06, c.trim); g.box(0.03, 0.03, 0.03, 0, 0.21, 0.04, 0xffe2a0, true); }
  for (const [a, y] of [[1.35, 0.44], [2.15, 0.44], [1.35, 0.68], [2.05, 0.68], [-1.35, 0.5], [-2.0, 0.72], [-1.3, 0.74]] as [number, number][]) { const w = b.sub(Math.sin(a) * 0.158, -0.105 + Math.cos(a) * 0.205, Math.atan2(Math.sin(a) / 0.158, Math.cos(a) / 0.205)), F = new Face(p, w.ry, w.X(0, 0.006), w.Z(0, 0.006)); allyWindows(F, [0], y, 0.066, 0.1, people, or ? 3 : isSepti() ? 3 : 3, false); w.box(0.1, 0.012, 0.03, 0, y - 0.026, 0.016, c.trim); if (a > 0 && y > 0.5) w.box(0.08, 0.022, 0.02, 0, y - 0.014, 0.022, [0xe85a6a, 0xf2c84a][a > 2 ? 0 : 1]); }
  { const [tx, , tz] = b.w(0, 0, -0.12), y = 1.06; if (or) drumDome(p, 4, tx, y, tz, 0.15); else { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = b.sub(sx * 0.12, -0.12 + sz * 0.13); w.cyl(0.011, 0.011, 0.12, 5, 0, y, 0, isSepti() ? c.accent : AS.red); } hipRoof(p, 0.46, 0.5, 0.17, tx, y + 0.12, tz, isSepti() ? c.roof : AS.tileG, b.ry, { lod: true, rows: 0 }); } }

  // la chaussette de l'autre pied sèche sur sa perche ; la boîte à chaussures, « 42 » et ses deux zéros de trop, où la jeep s'est rangée
  { const g = f.sub(-0.7, -0.7, 0.2); g.box(0.52, 0.27, 0.34, 0, 0, 0, 0xd8c49a); g.shell('b', 0.44, 0.004, 0.27, 0, 0.27, 0, 0x5a4a3a); for (const s of [-1, 1]) { g.box(0.52, 0.03, 0.03, 0, 0.26, s * 0.155, 0xc8b084); g.box(0.03, 0.03, 0.34, s * 0.245, 0.26, 0, 0xc8b084); } for (let k = 0; k < 6; k++) g.box(0.13, 0.05, 0.1, -0.17 + (k % 3) * 0.17, 0.255, -0.07 + Math.floor(k / 3) * 0.14, WHITE, false, (H(k, 8) - 0.5) * 0.6, k);
    g.plate(0.3, 0.13, 0.004, 0, 0.07, 0.172, WHITE); neonWord(g, '42', -0.075, 0.1, 0.176, 0.85, DARK, DARK, false); neonWord(g, '00', 0.075, 0.1, 0.176, 0.85, RED, RED, false); g.add(new THREE.BoxGeometry(0.54, 0.02, 0.36).rotateX(-1.15), 0, 0.17, -0.25, 0xe4d2aa);
    either(S, g, people, 4, 0, -0.12, 0.03, 0.3, { sit: true, y: 0.3, bare: true, L: [-0.05, 0.36, 0.04] }); either(K, g, people, 4, 1, 0.1, 0.05, -0.3, { sit: true, y: 0.3, L: [-0.03, 0.38, 0.05], R: [0.04, 0.43, 0.05], work: { s: 1, amp: 0.5, freq: 0.7 } }); }
  { const g = f.sub(0.86, -0.5); g.cyl(0.012, 0.016, 0.86, 5, 0, 0, 0, c.metal); g.tube([0, 0.84, 0], [-0.02, 0.84, 0.3], 0.009, c.metal, false, 4); const st = [WHITE, TEAM_A, WHITE, TEAM_A, WHITE, TEAM_A]; for (let k = 0; k < 6; k++) g.shell(k ? 'tb' : 'b', 0.06, 0.062, 0.13, -0.01, 0.77 - k * 0.062, 0.18, st[k]); g.shell('t', 0.06, 0.09, 0.27, -0.01, 0.37, 0.25, WHITE); g.box(0.062, 0.092, 0.07, -0.01, 0.369, 0.36, c.accent); for (const d of [0.14, 0.22]) g.box(0.014, 0.035, 0.014, -0.01, 0.82, d, C.wood); }
  // les cireurs : la grande brosse à deux, la boîte de cirage, le bout qui brille et celui qui s'y recoiffe
  { const [bx, , bz] = b.w(0.27, 0, 0.52), g = f.sub(bx, bz, TOE - PI / 2); f.sub(bx, bz, TOE).box(0.12, 0.09, 0.3, 0.02, 0, -0.02, C.wood);
    const brush = (q: Parts) => { const h = g.on(q, [0, 0, 0]); h.box(0.26, 0.035, 0.1, 0, 0.225, 0.1, 0xb87a44); h.box(0.25, 0.03, 0.09, 0, 0.198, 0.112, DARK); for (const s of [-1, 1]) either(S, h, people, 4, s < 0 ? 0 : 1, s * 0.085, -0.012, 0, { y: 0.09, L: [-0.035, 0.235, 0.07], R: [0.035, 0.235, 0.07] }); };
    if (K.fan) K.fan(brush, f.w(bx, 0.2, bz), [0, 1, 0], 0.16, 0.8, 0); else brush(p); }
  for (const [x, y, z, s] of [[0.06, 0.262, 0.52, 1], [-0.05, 0.22, 0.6, 0.6]] as [number, number, number, number][]) for (const r of [0, PI / 2]) b.add(new THREE.OctahedronGeometry(0.05 * s).scale(0.16, 1, 0.16).rotateZ(r), x, y + 0.012, z, WHITE, 'neon');
  { const g = f.sub(-0.24, 0.52); g.cup(0.12, 0.12, 0.05, 12, 0, 0, 0, c.metal); g.cyl(0.105, 0.105, 0.006, 12, 0, 0.05, 0, dk(HIDE, 0.6)); g.add(new THREE.CylinderGeometry(0.125, 0.125, 0.025, 12).rotateX(1.2), 0.12, 0.115, -0.13, c.accent); g.plate(0.06, 0.02, 0.004, 0, 0.015, 0.119, WHITE); mate(K, g, people, 4, -0.02, 0.05, PI - 0.4, { bare: true, y: 0, R: [0.03, 0.09, 0.07], body: WHITE, apron: HIDE, work: { s: 1, amp: 0.4, freq: 0.9, tool: (h, m) => h.box(0.04, 0.016, 0.03, m[0], m[1] - 0.02, m[2] + 0.01, LACE) } }); }
  // ceux qui attendent toujours leur paire : au garde-à-vous, en chaussettes
  for (let k = 0; k < 4; k++) { const x = 0.42 + k * 0.13, z = 0.78 - k * 0.035, g = either(S, f, people, 4, k % 2, x, z, 0.35, {}); for (const s of [-1, 1]) { g.box(0.023, 0.04, 0.025, s * 0.014, 0, 0, [0xe85a6a, 0xf2c84a, 0x6ab86a, 0xf08a3c][k]); g.box(0.023, 0.014, 0.036, s * 0.014, 0, 0.008, [0xe85a6a, 0xf2c84a, 0x6ab86a, 0xf08a3c][k]); if (k === 2 && s > 0) g.box(0.01, 0.01, 0.01, 0.014, 0.002, 0.028, 0xe8b894); } }
  { const g = ours(K, f, 4, 0.86, 0.42, -0.6, { L: [-0.03, 0.13, 0.06], R: [0.03, 0.17, 0.05], work: { s: 1, amp: 0.3, freq: 0.5 } }); g.box(0.07, 0.09, 0.006, -0.02, 0.11, 0.07, WHITE, false, 0.1); }
  // le muret bas, les lampes, l'arbre
  front(p, people, 4, 0.22, 0.955); for (const s of [-1, 1]) lamp(p, people, 4, s * 0.24, 0.9, 0.34); lamp(p, people, 4, -0.9, -0.32, 0.4); tree(p, people, -0.88, 0.02, 0.5, 1); shrub(p, 0.62, -0.88, 0.055, v); shrub(p, -0.4, -0.9, 0.05, v + 1);
  twoFlags(p, K, people, -0.72, 0.84, 0.66, 0.17, c.metal);
}
function bootFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 4), HIDE = [0x8a5532, 0x8a3e36, 0xa8763e][v], b = f.sub(0.2, -0.3, TOE), or = people === 'orient', LACE = 0xf0e2b8;
  f.box(1.86, 0.006, 1.86, 0, -0.009, 0, c.ground); stack(b, [[0, 0, 0.14, 0.215, 0.53], [0.07, 0, 0.14, 0.21, 0.525]], 8, () => 0x2a2624, { lid: 0xd8b060 }); stack(b, [BOOT[0], BOOT[2], BOOT[4], BOOT[5], [0.98, 0, -0.12, 0.172, 0.205]], 8, (i, k) => (i < 1 && (k === 0 || k === 7) ? dk(HIDE, 0.72) : k % 2 ? HIDE : dk(HIDE, 0.94)), { lid: c.ground }); stack(b, [[0.96, 0, -0.12, 0.2, 0.235], [1.05, 0, -0.12, 0.19, 0.225]], 8, () => dk(HIDE, 0.7), { lid: c.ground });
  for (let i = 0; i < 5; i++) { const y = 0.38 + i * 0.12; b.box(0.13, 0.03, 0.02, 0, y, shin(y) + 0.004, LACE); } for (const [a, y] of [[1.35, 0.44], [2.15, 0.44], [1.35, 0.68], [2.05, 0.68], [-1.35, 0.5], [-1.3, 0.74]] as [number, number][]) b.sub(Math.sin(a) * 0.158, -0.105 + Math.cos(a) * 0.205, a).plate(0.066, 0.1, 0.004, 0, y, 0.008, 0xffe2a0, true);
  { const [x, , z] = b.w(0, 0, -0.12); if (or) { f.wall(0.15, 0.15, 0.08, 6, x, 1.05, z, c.wall); f.ball(0.15, x, 1.13, z, 0xd9b24a, false, 1, 1.1, 1); } else { b.box(0.3, 0.12, 0.32, 0, 1.05, -0.12, c.trim); b.cone(0.33, 0.17, 4, 0, 1.17, -0.12, isSepti() ? c.roof : AS.tileG); } }
  for (const [who, az, d0] of PULL) { const T = b.w(who ? 0.08 : -0.08, 0.91, shin(0.91)), at = (d: number, y: number): V3 => [T[0] + Math.sin(az) * d, y, T[2] + Math.cos(az) * d]; f.tube([T[0], T[1] - 0.012, T[2]], at(d0, 0.16), 0.013, LACE, false, 3); f.tube(at(d0, 0.16), at(d0 + 0.45, 0.1), 0.013, LACE, false, 3); for (let k = 0; k < 3; k++) { const [x, , z] = at(d0 + 0.1 + k * 0.15, 0); eitherFar(f, people, 4, who, x, z); } }
  { const g = f.sub(-0.7, -0.7, 0.2); g.box(0.52, 0.28, 0.34, 0, 0, 0, 0xd8c49a); g.plate(0.3, 0.13, 0.004, 0, 0.07, 0.172, WHITE); g.box(0.4, 0.04, 0.24, 0, 0.28, 0, WHITE); } { const g = f.sub(0.86, -0.5); g.shell('tb', 0.02, 0.84, 0.02, 0, 0, 0, c.metal); g.box(0.06, 0.37, 0.13, -0.01, 0.46, 0.18, TEAM_A); g.box(0.06, 0.09, 0.27, -0.01, 0.37, 0.25, WHITE); }
  { const [x, , z] = b.w(0.29, 0, 0.52); eitherFar(f, people, 4, 0, x - 0.04, z - 0.07, 0.09); eitherFar(f, people, 4, 1, x + 0.05, z + 0.08, 0.09); } f.cyl(0.12, 0.12, 0.05, 7, -0.24, 0, 0.52, c.metal); for (let k = 0; k < 4; k++) eitherFar(f, people, 4, k % 2, 0.42 + k * 0.13, 0.78 - k * 0.035);
  polesFar(f, -0.72, 0.84, 0.66, 0.17, c.metal); greenFar(f, people, [[-0.88, 0.02, 0.5]]);
}

// ---------- Âge futuriste : le baby-foot ----------

/** Les six barres, de gauche à droite : place, équipe (0 nous, 1 eux), nombre de joueurs */
const RODS: [number, number, number][] = [[-0.68, 0, 1], [-0.42, 0, 2], [-0.14, 1, 3], [0.14, 0, 3], [0.42, 1, 2], [0.68, 1, 1]];
const PITCH = 0.16, ROD = 0.4, Z0 = -0.36, Z1 = 0.42;
/** Un joueur pendu à la barre par la taille : l'armure, les bras le long du corps, les pieds joints (repère du pivot : la barre) */
function player(g: Lean, people: People, who: number, x: number, z: number, dizzy = false) {
  const t = troop(people, 5), B = who ? t.coat : TEAM_A, L = who ? t.legs : 0x4a5260, n = g.sub(x, z, who ? -PI / 2 : PI / 2), y = -0.105;
  n.shell('t', 0.05, 0.1, 0.034, 0, y - 0.095, 0, L); n.shell('t', 0.056, 0.026, 0.07, 0, y - 0.112, 0.014, who ? dk(L, 0.8) : WHITE); n.box(0.074, 0.095, 0.05, 0, y, 0, B); for (const s of [-1, 1]) { n.box(0.022, 0.09, 0.03, s * 0.05, y + 0.002, 0, B); n.box(0.022, 0.02, 0.026, s * 0.05, y - 0.018, 0, 0xe8b894); }
  n.box(0.078, 0.024, 0.054, 0, y + 0.03, 0, STEEL); n.shell('tb', 0.042, 0.036, 0.04, 0, y + 0.095, 0, dizzy ? 0x9ac47a : 0xe8b894); n.ball(0.032, 0, y + 0.13, 0, who ? t.hatC : WHITE, false, 1, 0.85, 1); n.plate(0.036, 0.01, 0.004, 0, y + 0.115, 0.024, who ? t.neon ?? GOLD : 0x6ae4ff, 'neon');
}
function babyfoot(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 5), S = still(K), TURF = [0x4aa862, 0x3f9a78, 0x6aa84a][v], CAB = c.wall, W = 1.72, D = Z1 - Z0, zc = (Z0 + Z1) / 2;
  f.box(1.88, 0.006, 1.8, 0, -0.009, 0.03, c.ground);
  // le meuble : quatre pieds, la caisse, le tapis et ses lignes de lumière, les rebords
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(0.08, 0.07, 0.08, sx * 0.76, 0, zc + sz * (D / 2 - 0.02), c.metal);
  f.box(W, PITCH - 0.055, D + 0.1, 0, 0.05, zc, c.trim); for (let k = 0; k < 8; k++) f.add(new THREE.PlaneGeometry(W / 8 - 0.008, D).rotateX(-PI / 2), -W / 2 + (k + 0.5) * (W / 8), PITCH - 0.003, zc, k % 2 ? TURF : dk(TURF, 0.92));
  const line = (x: number, z: number, w: number, d: number) => f.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), x, PITCH, z, WHITE, 'neon'); line(0, zc, 0.012, D); f.add(new THREE.RingGeometry(0.115, 0.128, 18).rotateX(-PI / 2), 0, PITCH, zc, WHITE, 'neon'); for (const s of [-1, 1]) { line(s * 0.72, zc - 0.17, 0.26, 0.01); line(s * 0.72, zc + 0.17, 0.26, 0.01); line(s * 0.595, zc, 0.01, 0.35); }
  for (const z of [Z0 - 0.03, Z1 + 0.03]) { f.box(W + 0.06, 0.13, 0.05, 0, PITCH - 0.03, z, CAB); f.box(W + 0.07, 0.012, 0.055, 0, PITCH + 0.1, z, c.neon, 'neon'); } for (let k = 0; k < 7; k++) f.plate(0.09, 0.05, 0.004, -0.72 + k * 0.24, 0.085, Z1 + 0.056, [TEAM_A, c.accent][k % 2]);
  for (const s of [-1, 1]) { for (const d of [-1, 1]) f.box(0.05, 0.13, D / 2 - 0.12, s * (W / 2 + 0.005), PITCH - 0.03, zc + d * (D / 4 + 0.06), CAB); f.box(0.06, 0.03, 0.3, s * (W / 2 + 0.005), PITCH + 0.12, zc, CAB); f.box(0.02, 0.15, 0.24, s * (W / 2 + 0.03), PITCH - 0.03, zc, DARK); f.box(0.062, 0.016, 0.26, s * (W / 2 + 0.005), PITCH + 0.112, zc, s < 0 ? 0x6ae4ff : c.neon, 'neon'); }
  // les barres et leurs joueurs : chacune bat à son rythme ; celle du colonel allié tourne comme un moulin, ce qui est interdit
  RODS.forEach(([x, who, n], i) => {
    const side = who ? -1 : 1, end = side > 0 ? Z1 + 0.27 : Z0 - 0.24; f.tube([x, ROD, side > 0 ? Z0 - 0.1 : Z1 + 0.12], [x, ROD, end], 0.0125, STEEL, false, 6); f.add(new THREE.CylinderGeometry(0.03, 0.026, 0.1, 8).rotateX(PI / 2), x, ROD, end - side * 0.02, who ? c.flag : TEAM_A); for (const z of [Z0 - 0.03, Z1 + 0.03]) { f.shell('tb', 0.028, ROD - PITCH - 0.1, 0.02, x, PITCH + 0.1, z, CAB); f.box(0.06, 0.05, 0.05, x, ROD - 0.025, z, CAB); }
    const zs = n === 1 ? [zc] : n === 2 ? [zc - 0.17, zc + 0.17] : [zc - 0.24, zc, zc + 0.24], piv: V3 = f.w(x, ROD, 0), mad = i === 4;
    const draw = (q: Parts) => { const h = new Lean(q, f.x0, f.z0, f.ry, f.k, ROD); zs.forEach((z) => player(h, people, who, x, z)); };
    if (mad) { const q = K.turn(piv, [0, 0, 1], -5), h = new Lean(q, f.x0 - piv[0], f.z0 - piv[2], f.ry, f.k, 0); zs.forEach((z) => player(h, people, who, 0, z, true)); }
    else if (K.fan) K.fan(draw, piv, [0, 0, 1], [0.12, 0.35, 0.45, 0.6, 0, 0.2][i], [0.5, 0.35, 0.5, 0.6, 0, 0.45][i], i * 1.7); else draw(p);
  });
  // le ballon, et celui qui s'est décroché : étalé devant le but
  f.ball(0.045, 0.27, PITCH + 0.045, zc + 0.1, 0xfff6d8, true, 1, 1, 1, 1); f.box(0.05, 0.02, 0.012, 0.31, PITCH + 0.03, zc + 0.1, WHITE); { const g = f.sub(-0.55, zc + 0.24, 0.9); g.box(0.075, 0.04, 0.1, 0, PITCH, 0, TEAM_A); g.box(0.05, 0.034, 0.1, 0, PITCH, 0.095, 0x4a5260); g.box(0.04, 0.036, 0.036, 0, PITCH, -0.07, 0xe8b894); g.ball(0.032, 0, PITCH + 0.022, -0.082, WHITE); for (const s of [-1, 1]) g.box(0.02, 0.022, 0.08, s * 0.055, PITCH, -0.06, TEAM_A, false, 0, s * 0.5); }
  // les compteurs à boules, 3 à 3
  for (const [s, k3] of [[-1, 0], [1, 1]]) { const x = s * (W / 2 + 0.005); f.tube([x, 0.38, zc - 0.13], [x, 0.38, zc + 0.13], 0.006, STEEL, false, 4); for (const d of [-0.13, 0.13]) f.shell('b', 0.012, 0.09, 0.012, x, 0.3, zc + d, STEEL); for (let k = 0; k < 6; k++) f.box(0.036, 0.036, 0.028, x, 0.362, zc - 0.1 + k * 0.032 + (k > 2 ? 0.04 : 0), k3 ? c.flag : TEAM_A); }

  // les deux colonels aux poignées, sur leur marchepied : le nôtre devant, le leur au fond, qui fait la roulette
  f.box(0.62, 0.17, 0.14, 0.0, 0, 0.745, c.trim); f.plate(0.6, 0.012, 0.004, 0, 0.13, 0.816, 0x6ae4ff, 'neon'); { const g = f.sub(0.0, 0.75, PI, 1.35); ours(K, g, 5, 0, 0, 0, { y: 0.126, beard: [0xe8e4dc, 0.012, 0.04], L: [-0.1, 0.23, 0.055], R: [0.1, 0.23, 0.055], work: { s: 1, amp: 0.25, freq: 1.4 } }); g.box(0.05, 0.012, 0.012, 0, 0.255, -0.0, GOLD); for (const s of [-1, 1]) g.box(0.022, 0.008, 0.03, s * 0.028, 0.264, 0, GOLD); }
  { const g = f.sub(0.44, -0.67, 0, 1.35); f.box(0.4, 0.17, 0.12, 0.44, 0, -0.68, c.trim); mate(K, g, people, 5, 0, 0, 0, { y: 0.126, L: [-0.03, 0.24, 0.07], R: [0.03, 0.24, 0.07], work: { s: 1, amp: 0.6, freq: 1.6 } }); for (const s of [-1, 1]) g.box(0.022, 0.008, 0.03, s * 0.028, 0.264, 0, GOLD); }
  // l'arbitre sur sa chaise haute, qui siffle et montre le carton rouge ; les remplaçants pendus à leur barre
  { const g = f.sub(0.72, 0.72, -2.5); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.tube([sx * 0.07, 0, sz * 0.06], [sx * 0.045, 0.36, sz * 0.035], 0.008, c.metal, false, 4); for (const y of [0.1, 0.2, 0.3]) g.box(0.11, 0.008, 0.012, 0, y, 0.045, c.metal); g.box(0.11, 0.014, 0.1, 0, 0.36, 0, c.accent); g.box(0.11, 0.09, 0.012, 0, 0.37, -0.045, c.accent); const n = folk(K, g, 0, 0, 0, DARK, { sit: true, y: 0.376, legs: DARK, R: [0.045, 0.53, 0.02], L: [-0.012, 0.47, 0.03], work: { s: 1, amp: 0.25, freq: 1.2, tool: (h, m) => h.box(0.03, 0.042, 0.004, m[0], m[1] + 0.008, m[2], RED, 'neon') } }); n.box(0.012, 0.012, 0.02, 0, 0.468, 0.024, GOLD); for (let k = -1; k < 2; k++) n.plate(0.008, 0.07, 0.004, k * 0.018, 0.388, 0.018, WHITE); }
  { const y = 0.36, z = 0.76; f.tube([-0.86, y, z], [-0.38, y, z], 0.011, STEEL, false, 5); for (const x of [-0.86, -0.38]) f.cyl(0.012, 0.016, y, 5, x, 0, z, c.metal); [0, 1, 0].forEach((w, k) => { const t = troop(people, 5), g = f.sub(-0.75 + k * 0.13, z, w ? 0.2 : -0.2), B = w ? t.coat : TEAM_A; g.box(0.068, 0.085, 0.046, 0, y - 0.05, 0.0, B); g.box(0.046, 0.1, 0.032, 0, y - 0.15, 0, w ? t.legs : 0x4a5260); g.box(0.054, 0.024, 0.06, 0, y - 0.168, 0.012, w ? dk(t.legs, 0.8) : WHITE); g.shell('tb', 0.038, 0.034, 0.038, 0, y + 0.035, 0.0, [0xe8b894, 0xc89870, 0xa87850][k]); g.ball(0.029, 0, y + 0.068, 0, w ? t.hatC : WHITE, false, 1, 0.85, 1); for (const s of [-1, 1]) g.box(0.02, k === 1 ? 0.09 : 0.08, 0.028, s * 0.045, y - (k === 1 ? -0.0 : 0.045), 0, B); }); }

  // devant, deux enfants en jouent un vrai, tout petit, et eux marquent
  { const g = f.sub(0.4, 0.88, 0.25); g.box(0.15, 0.03, 0.09, 0, 0.055, 0, c.accent); g.box(0.13, 0.004, 0.07, 0, 0.084, 0, TURF); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.014, 0.055, 0.014, sx * 0.062, 0, sz * 0.035, c.metal); for (let k = 0; k < 4; k++) g.tube([-0.045 + k * 0.03, 0.1, -0.065], [-0.045 + k * 0.03, 0.1, 0.065], 0.004, STEEL, false, 3); const h = f.sub(0.4, 0.88, 0.25, 0.72); ours(K, h, 5, 0, 0.13, PI, { bare: true, hair: 0xd8b060, L: [-0.035, 0.14, 0.05], R: [0.035, 0.14, 0.05], work: { s: 1, amp: 0.3, freq: 1.5 } }); mate(K, h, people, 5, 0, -0.13, 0, { bare: true, body: c.flag, L: [-0.05, 0.25, 0.01], R: [0.05, 0.25, 0.01], work: { s: 1, amp: 0.3, freq: 1.2 } }); }
  // la caserne au fond : deux étages de dortoirs, leur galerie où l'on regarde le match
  hall(p, people, 5, 0, -0.84, 1.5, 0.24, 0.5, { floors: 2, win: [-0.6, -0.36, -0.12, 0.12, 0.6], side: 1, back: true, dome: [-0.52, 0.12], roofH: 0.2 });
  for (const [x, w, k] of [[-0.6, 1, 0], [-0.46, 0, 1], [-0.32, 0, 0], [-0.16, 1, 1]]) either(k ? K : S, f, people, 5, w, x, -0.62, 0.1, k ? { L: [-0.06, 0.24, 0], R: [0.06, 0.24, 0], work: { s: 1, amp: 0.4, freq: 1.1 } } : { L: [-0.02, 0.15, 0.05], R: [0.02, 0.15, 0.05] }); f.box(0.62, 0.012, 0.012, -0.38, 0.1, -0.56, c.neon, 'neon'); for (const x of [-0.68, -0.38, -0.08]) f.shell('tb', 0.01, 0.1, 0.01, x, 0, -0.56, c.metal);
  for (const s of [-1, 1]) lamp(p, people, 5, s * 0.92, -0.62, 0.5); shrub(p, -0.92, 0.9, 0.05, v); shrub(p, 0.92, 0.9, 0.045, v + 1); tree(p, people, 0.9, -0.86, 0.6, 1);
  twoFlags(p, K, people, -0.82, -0.62, 0.8, 0.16, c.metal);
}
function babyfootFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 5), t = troop(people, 5), TURF = [0x4aa862, 0x3f9a78, 0x6aa84a][v], W = 1.72, D = Z1 - Z0, zc = (Z0 + Z1) / 2;
  f.box(1.88, 0.006, 1.8, 0, -0.009, 0.03, c.ground); f.box(W, PITCH, D + 0.1, 0, 0, zc, TURF); for (const z of [Z0 - 0.03, Z1 + 0.03]) { f.box(W + 0.06, 0.13, 0.05, 0, PITCH - 0.03, z, c.wall); f.box(W + 0.07, 0.014, 0.055, 0, PITCH + 0.1, z, c.neon, 'neon'); } f.box(0.014, 0.004, D, 0, PITCH, zc, WHITE, 'neon'); for (const s of [-1, 1]) f.box(0.05, 0.15, D, s * (W / 2 + 0.005), PITCH - 0.03, zc, s < 0 ? TEAM_A : c.flag);
  RODS.forEach(([x, who, n], i) => { const side = who ? -1 : 1, end = side > 0 ? Z1 + 0.27 : Z0 - 0.24; f.shell('fd', 0.02, 0.02, Math.abs(end - (side > 0 ? Z0 : Z1)) + 0.1, x, ROD - 0.01, (end + (side > 0 ? Z0 - 0.1 : Z1 + 0.1)) / 2, STEEL); f.box(0.05, 0.05, 0.1, x, ROD - 0.025, end - side * 0.02, who ? c.flag : TEAM_A); if (i === 4) return; for (const z of n === 1 ? [zc] : n === 2 ? [zc - 0.17, zc + 0.17] : [zc - 0.24, zc, zc + 0.24]) { f.box(0.05, 0.19, 0.09, x, ROD - 0.2, z, who ? t.coat : TEAM_A); f.box(0.045, 0.06, 0.045, x, ROD - 0.005, z, who ? t.hatC : WHITE); } });
  f.ball(0.045, 0.27, PITCH + 0.045, zc + 0.1, 0xfff6d8, true); f.box(0.62, 0.17, 0.14, 0, 0, 0.745, c.trim); blob(f, 0, 0.75, 0.2, TEAM_A); f.box(0.4, 0.17, 0.12, 0.44, 0, -0.68, c.trim); blob(f, 0.44, -0.67, 0.2, t.coat); f.box(0.11, 0.37, 0.1, 0.72, 0, 0.72, c.accent); blob(f, 0.72, 0.72, 0.38, DARK); [0, 1, 0].forEach((w, k) => eitherFar(f, people, 5, w, -0.75 + k * 0.13, 0.76, 0.18));
  hallFar(f, people, 5, 0, -0.84, 1.5, 0.24, 0.5, { floors: 2, win: [-0.6, -0.36, -0.12, 0.12, 0.6], dome: [-0.52, 0.12], roofH: 0.2 }); for (const [x, w] of [[-0.6, 1], [-0.46, 0], [-0.32, 0], [-0.16, 1]]) eitherFar(f, people, 5, w, x, -0.62); polesFar(f, -0.82, -0.62, 0.8, 0.16, c.metal);
}

export function allyBarracksModel(p: Parts, age: number, people: People, K: ConcessionKit, v = 0) {
  const a = Math.min(5, Math.max(2, age)) - 2; v = ((v % 3) + 3) % 3;
  [surprise, pyramid, boot, babyfoot][a](p, K, people, v); const q = K.far?.(); if (q) [surpriseFar, pyramidFar, bootFar, babyfootFar][a](q, people, v);
}
