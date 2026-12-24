import * as THREE from 'three';
import { Parts } from './parts';
import { type V3, PI } from './frame';
import { Lean, C, IRON, H, dk, horse, blob } from './maquette';
import { hound } from './police';
import { still } from './health';
import { facet } from './garrison';
import type { People } from '../world/archipelago';
import { Face } from './models/oriental';
import { pal, troop, lamp, torch, tree, shrub, twoFlags, crossSign, type ConcessionKit } from './models/concession';
import { mate, ours, either, eitherFar, headgear, hall, hallFar, front, steps, pot, polesFar, greenFar, tipped, WHITE, GOLD, RED, DARK, STEEL, CREAM } from './allybarracks';
import { TEAM_A, team, isTeam, teamShade } from './teamPaint';

/**
 * L'hôpital allié (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 9a, 24 déc. 2026), âges 2 à 5, de -1 à 1,
 * façade vers +z, au style de l'allié. Les médecins des deux peuples s'y entendent à merveille, et nos blessés vont bien : trop
 * bien, parfois. Aucune blessure n'est grave, une bande sur la tête suffit à dire où l'on est.
 * - Moyen Âge, le grand lit : il n'y avait plus qu'un lit, on l'a fait grand comme la cour. Quand l'un se retourne, tout le
 *   monde se retourne, et le dernier tombe.
 * - Époque industrielle, le fortifiant : une goutte, pas une cuillère. Le plus petit des blessés porte l'ambulance à bout de
 *   bras, cheval et cocher compris.
 * - Époque moderne, le jeu du chirurgien : on s'entraîne sur un jeu géant. Un chat dans la gorge, des papillons dans le
 *   ventre, des fourmis dans les jambes : on a touché le bord, le nez s'allume, tout le monde saute.
 * - Âge futuriste, le distributeur de guéris : un globe de capsules, un soldat guéri dans chacune. On met une pièce, on tourne.
 */
/** `dk` qui sait aussi foncer les couleurs du blason */
const shade = (c: number, k: number) => (isTeam(c) ? teamShade(c, k) : dk(c, k));
const NURSE = 0xf6f2ea, SKINS = [0xe8b894, 0xc89870, 0xf0c8a4, 0xa87850];
/** Infirmier ou médecin : la blouse, le tablier et la petite croix ; `who` 0 le nôtre, 1 le leur (sa coiffe) */
function medic(K: ConcessionKit | ReturnType<typeof still>, f: Lean, people: People, age: number, who: number, x: number, z: number, ry: number, o: Parameters<typeof mate>[7] = {}): Lean {
  const g = either(K as ConcessionKit, f, people, age, who, x, z, ry, { body: NURSE, legs: age >= 4 ? 0xdfe6e8 : 0x8a7a68, ...(who ? {} : { bare: true, hat: undefined }), ...o }), y = (o.y ?? 0) + (o.sit ? 0.012 : 0.07);
  if (!who) { g.shell('b', 0.042, 0.02, 0.042, 0, y + 0.106, 0, WHITE); g.plate(0.014, 0.005, 0.003, 0, y + 0.113, 0.0215, RED); g.plate(0.005, 0.014, 0.003, 0, y + 0.1085, 0.0215, RED); }
  g.plate(0.022, 0.008, 0.003, 0, y + 0.047, 0.0215, RED); g.plate(0.008, 0.022, 0.003, 0, y + 0.04, 0.0215, RED); return g;
}
/** Un blessé : la bande autour de la tête, sans coiffe */
function hurt(K: ConcessionKit | ReturnType<typeof still>, f: Lean, people: People, age: number, who: number, x: number, z: number, ry: number, o: Parameters<typeof mate>[7] = {}): Lean {
  const g = either(K as ConcessionKit, f, people, age, who, x, z, ry, { bare: true, ...o }), y = (o.y ?? 0) + (o.sit ? 0.012 : 0.07); g.shell('tb', 0.043, 0.015, 0.043, 0, y + 0.088, 0, WHITE); g.box(0.014, 0.014, 0.012, -0.018, y + 0.094, -0.024, WHITE, false, 0.6); return g;
}
/** La croix sur sa plaque, au mur */
const sign = (p: Parts, x: number, y: number, z: number, s: number, lit = false) => crossSign(new Face(p, 0, x, z), 0, y, s, 0.004, lit);

// ---------- Moyen Âge : le grand lit ----------

/** Le lit : ses bords, le haut du matelas, le nombre de dormeurs et leur pas */
const BL = -0.72, BR = 0.5, BZ = -0.3, BF = 0.46, BY = 0.24, NS = 10, DX = (BR - BL) / NS;
/** L'édredon en pièces : une bosse par dormeur ; `cols` : ses étoffes */
function quilt(f: Lean, cols: number[], step: number) {
  const n = NS * step, Z = [BZ + 0.2, 0.06, 0.26, BF + 0.012], hy = (i: number, r: number) => { const t = (i % step) / step, up = step === 1 ? 0.045 : Math.sin(t * PI) * [0.075, 0.07, 0.05, 0.045][r]; return BY + 0.022 + up; };
  const at = (i: number, r: number): V3 => [BL - 0.012 + ((BR - BL + 0.024) * i) / n, hy(i, r), Z[r]], hem = (i: number): V3 => [BL - 0.012 + ((BR - BL + 0.024) * i) / n, 0.1 + (i % 2) * 0.012, BF + 0.03];
  for (let i = 0; i < n; i++) { const s = Math.floor(i / step); for (let r = 0; r < 3; r++) facet(f, [at(i, r + 1), at(i + 1, r + 1), at(i + 1, r), at(i, r)], shade(cols[(s * 2 + r * 3 + (s % 3)) % cols.length], i % 2 ? 0.94 : 1)); facet(f, [hem(i), hem(i + 1), at(i + 1, 3), at(i, 3)], shade(cols[(s * 2 + 9 + (s % 3)) % cols.length], 0.9)); }
  for (const [x, e] of [[BL - 0.014, -1], [BR + 0.014, 1]]) { const q: V3[] = [[x, 0.13, BF + 0.012], [x, 0.13, Z[0]], [x, BY + 0.024, Z[0]], [x, BY + 0.024, BF + 0.012]]; facet(f, e > 0 ? q : q.reverse(), cols[e > 0 ? 1 : 0]); }
}
/** Le bois du lit : la tête sculptée, les colonnes et leurs chandelles, le matelas, le traversin */
function bedstead(f: Lean, c: ReturnType<typeof pal>, far: boolean) {
  const W = 0x8a5a34, w = BR - BL, x = (BL + BR) / 2; f.box(w, 0.08, BF - BZ, x, 0.1, (BZ + BF) / 2, W); f.box(w - 0.02, 0.07, BF - BZ - 0.02, x, 0.175, (BZ + BF) / 2, CREAM); f.box(w + 0.04, 0.42, 0.045, x, 0.06, BZ - 0.03, W);
  facet(f, [[BL + 0.2, 0.48, BZ - 0.007], [BR - 0.2, 0.48, BZ - 0.007], [x + 0.2, 0.6, BZ - 0.007], [x - 0.2, 0.6, BZ - 0.007]], W); facet(f, [[BR - 0.2, 0.48, BZ - 0.05], [BL + 0.2, 0.48, BZ - 0.05], [x - 0.2, 0.6, BZ - 0.05], [x + 0.2, 0.6, BZ - 0.05]], dk(W, 0.8));
  for (const [px, pz, h] of [[BL - 0.02, BZ - 0.03, 0.56], [BR + 0.02, BZ - 0.03, 0.56], [BL - 0.02, BF + 0.0, 0.3], [BR + 0.02, BF + 0.0, 0.3]]) { f.box(0.055, h, 0.055, px, 0, pz, dk(W, 0.85)); if (far) continue; f.cup(0.036, 0.022, 0.03, 6, px, h, pz, c.accent); f.cyl(0.012, 0.012, 0.04, 5, px, h + 0.03, pz, WHITE); f.cone(0.012, 0.034, 5, px, h + 0.07, pz, 0xffb84a, true); }
  if (far) return; f.plate(0.16, 0.16, 0.012, x, 0.38, BZ - 0.004, WHITE); f.plate(0.11, 0.035, 0.006, x, 0.4425, BZ + 0.004, RED); f.plate(0.035, 0.11, 0.006, x, 0.405, BZ + 0.004, RED); for (const u of [-0.42, -0.24, 0.24, 0.42]) { f.plate(0.11, 0.1, 0.008, x + u, 0.355, BZ - 0.005, dk(W, 1.3)); for (const e of [-1, 1]) f.plate(0.038, 0.076, 0.004, x + u + e * 0.022, 0.367, BZ + 0.0005, 0xffdf9a, true); }
}
function bed(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 2), S = still(K), F = c.flag, cols = [TEAM_A, F, CREAM, GOLD, team(TEAM_A, 0.75), dk(F, 0.75), [0xd8a0a8, 0x9ab86a, 0xc8a878][v]];
  f.box(1.86, 0.006, 1.5, 0, -0.009, 0.17, c.ground); hall(p, people, 2, 0, -0.74, 1.6, 0.36, 0.4, { door: 0.66, win: [-0.68, -0.42, -0.16, 0.1, 0.36], side: 1, back: true, dome: [-0.5, 0.13] }); sign(p, 0.66, 0.31, -0.555, 0.09); K.smoke(0.4, 0.62, -0.8, 1); f.box(0.07, people === 'orient' ? 0.22 : 0.26, 0.07, 0.4, 0.38, -0.8, c.brick);
  bedstead(f, c, false); f.add(new THREE.CylinderGeometry(0.04, 0.04, BR - BL - 0.05, 7).rotateZ(PI / 2), (BL + BR) / 2, 0.275, BZ + 0.075, WHITE); f.box(BR - BL, 0.02, 0.06, (BL + BR) / 2, 0.268, BZ + 0.185, WHITE); quilt(f, cols, 2);
  // les dormeurs, tous sur le même côté : un des nôtres, un des leurs, chacun son bonnet ; ils se retournent ensemble
  for (let k = 0; k < NS - 1; k++) {
    const x = BL + DX * (k + 0.5), z = BZ + 0.12, who = k % 2, sk = SKINS[Math.floor(H(k, 3) * 4)], cap = who ? F : TEAM_A;
    const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]).sub(x, z); g.box(0.04, 0.042, 0.04, 0, 0.296, 0, sk); g.shell('b', 0.044, 0.02, 0.044, 0, 0.33, -0.004, cap); g.add(new THREE.ConeGeometry(0.02, 0.07, 5).rotateZ(0.9), -0.026, 0.36, -0.008, cap); g.box(0.016, 0.016, 0.016, -0.056, 0.366, -0.008, WHITE); g.box(0.003, 0.004, 0.012, 0.021, 0.322, 0.008, DARK); g.box(0.012, 0.01, 0.01, 0.024, 0.31, 0, dk(sk, 0.92)); if (k % 3 === 0) g.box(0.012, 0.007, 0.026, 0.021, 0.303, 0, 0x5a3a26); if (k % 4 === 2) g.shell('tb', 0.0445, 0.012, 0.0445, 0, 0.32, 0, WHITE); };
    if (K.fan) K.fan(draw, f.w(x, 0.29, z), [0, 0, 1], 0.32, 0.11, 0); else draw(p);
    f.box(0.07, 0.03, 0.05, x, BY + 0.03, BZ + 0.165, who ? CREAM : 0xdfe8f0);
  }
  // le dernier, qui tombe avec un bout d'édredon ; sur les oreillers en tas, celui d'avant dort déjà
  tipped(p, f.w(0.6, 0.2, 0.08), [0, 0, 1], -2.05, (t) => { const g = new Lean(t); ours(S, g, 2, 0.6, 0.08, PI / 2, { y: 0.14, body: CREAM, legs: CREAM, bare: true, L: [-0.07, 0.31, 0.02], R: [0.07, 0.31, 0.02], step: 0.03 }); }); facet(f, [[0.51, 0.265, 0.16], [0.51, 0.265, 0.0], [0.66, 0.2, 0.02], [0.66, 0.18, 0.15]], F); facet(f, [[0.66, 0.18, 0.15], [0.66, 0.2, 0.02], [0.51, 0.265, 0.0], [0.51, 0.265, 0.16]], dk(F, 0.8));
  for (let k = 0; k < 5; k++) f.box(0.15, 0.045, 0.1, 0.74 + (k % 2) * 0.07 - 0.03, k < 3 ? 0 : 0.045, 0.0 + (k % 3) * 0.1, k % 2 ? 0xdfe8f0 : WHITE, false, 0, k * 0.6); { const g = f.sub(0.76, 0.12, -0.7); g.box(0.13, 0.045, 0.07, 0, 0.09, 0, CREAM); g.box(0.09, 0.034, 0.05, 0.1, 0.09, 0, CREAM); g.box(0.038, 0.038, 0.038, -0.085, 0.1, 0, SKINS[1]); g.shell('b', 0.02, 0.042, 0.042, -0.105, 0.1, 0, F); }
  // les pantoufles rangées au pied du lit ; le chat qui a pris trois places
  for (let k = 0; k < NS; k++) for (const s of [-1, 1]) f.box(0.02, 0.014, 0.038, BL + DX * (k + 0.5) + s * 0.014, 0, BF + 0.1 + H(k, 6) * 0.02, k % 2 ? F : TEAM_A, false, 0, k === 6 ? s * 0.5 : 0); { const g = f.sub(-0.3, 0.3, 0.4); g.ball(0.042, 0, BY + 0.095, 0, 0xe08a3c, false, 1.5, 0.75, 1); g.ball(0.024, 0.06, BY + 0.11, 0.012, 0xe08a3c); for (const s of [-1, 1]) g.cone(0.008, 0.016, 3, 0.06, BY + 0.126, 0.012 + s * 0.014, 0xc8702a); g.tube([-0.055, BY + 0.085, 0.01], [-0.02, BY + 0.085, 0.05], 0.009, 0xc8702a, false, 4); }
  // le clairon du réveil : deux infirmiers, un de chaque armée, l'arrêtent juste à temps
  { const g = f.sub(0.02, 0.75, 0.35); const n = ours(K, g, 2, 0, 0, 0, { R: [0.02, 0.175, 0.055], L: [-0.03, 0.11, 0.04], work: { s: 1, amp: 0.15, freq: 0.6 } }); n.add(new THREE.CylinderGeometry(0.024, 0.005, 0.1, 7, 1, false).rotateX(PI / 2), 0, 0.166, 0.082, GOLD); n.box(0.008, 0.03, 0.05, 0, 0.145, 0.06, GOLD); medic(K, g, people, 2, 1, -0.13, 0.05, 1.7, { R: [0.02, 0.17, 0.08], L: [-0.03, 0.13, 0.08], step: 0.025 }); medic(K, g, people, 2, 0, 0.13, 0.02, -1.6, { L: [-0.02, 0.17, 0.08], R: [0.03, 0.12, 0.08], step: 0.025 }); }
  // à gauche, ceux qui voudraient encore une place : l'oreiller sous le bras, la chandelle à la main ; l'échelle pour monter
  steps(f, [-0.88, 0, 0.18], [-0.735, 0.28, 0.18], 3, 0.09); [[-0.86, 0.38, 0], [-0.8, 0.54, 1], [-0.66, 0.66, 0]].forEach(([x, z, w], k) => { const g = hurt(k === 1 ? K : S, f, people, 2, w, x, z, PI - 0.6 - k * 0.35, { body: CREAM, legs: CREAM, R: [0.04, 0.13, 0.05], ...(k === 1 ? { look: { amp: 0.5, freq: 0.3 } } : {}) }); g.box(0.075, 0.05, 0.03, -0.055, 0.075, 0, [0xdfe8f0, WHITE, 0xf0e0c8][k]); g.cyl(0.007, 0.007, 0.026, 5, 0.04, 0.135, 0.056, WHITE); g.cone(0.008, 0.022, 4, 0.04, 0.161, 0.056, 0xffb84a, true); });
  // le chauffe-lit au long manche, la marmite de tisane
  { const g = medic(K, f, people, 2, 1, -0.4, 0.7, 0.3, { R: [0.03, 0.12, 0.06], L: [-0.02, 0.1, 0.05] }); g.tube([0.04, 0.13, 0.02], [-0.01, 0.05, 0.22], 0.006, C.wood, false, 4); g.cyl(0.042, 0.036, 0.018, 8, -0.014, 0.034, 0.25, 0xc87a3a); } pot(f, 0.44, 0.045, 0.74, 0.05, 0.055, 0x3a3a40, 0x9ac86a); for (let k = 0; k < 3; k++) f.cone(0.018, 0.05, 5, 0.44 + Math.sin(k * 2.1) * 0.022, 0, 0.74 + Math.cos(k * 2.1) * 0.022, k ? 0xff7a2a : 0xffb84a, true);
  front(p, people, 2, 0.24, 0.94); for (const s of [-1, 1]) torch(p, s * 0.24, 0.88, 0.26); tree(p, people, -0.84, -0.36, 0.56, 1); tree(p, people, 0.84, -0.34, 0.52, 3); shrub(p, 0.86, 0.84, 0.045, v); twoFlags(p, K, people, -0.82, 0.86, 0.62, 0.16, c.wood);
}
function bedFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 2), F = c.flag, cols = [TEAM_A, F, CREAM, GOLD, team(TEAM_A, 0.75), dk(F, 0.75), [0xd8a0a8, 0x9ab86a, 0xc8a878][v]];
  f.box(1.86, 0.006, 1.5, 0, -0.009, 0.17, c.ground); hallFar(f, people, 2, 0, -0.74, 1.6, 0.36, 0.4, { win: [-0.68, -0.42, 0.36], dome: [-0.5, 0.13] }); bedstead(f, c, true); f.box(BR - BL, 0.05, 0.12, (BL + BR) / 2, 0.24, BZ + 0.08, WHITE); quilt(f, cols, 1); f.plate(0.16, 0.16, 0.012, (BL + BR) / 2, 0.38, BZ - 0.004, WHITE); f.plate(0.11, 0.035, 0.006, (BL + BR) / 2, 0.4425, BZ + 0.004, RED); f.plate(0.035, 0.11, 0.006, (BL + BR) / 2, 0.405, BZ + 0.004, RED);
  for (let k = 0; k < NS - 1; k++) { const x = BL + DX * (k + 0.5); f.shell('b', 0.042, 0.04, 0.04, x, 0.295, BZ + 0.12, SKINS[k % 4]); f.shell('b', 0.05, 0.03, 0.046, x - 0.008, 0.333, BZ + 0.115, k % 2 ? F : TEAM_A); } f.box(0.26, 0.09, 0.26, 0.76, 0, 0.1, WHITE); f.box(0.2, 0.05, 0.06, 0.64, 0.14, 0.08, CREAM);
  [[-0.86, 0.38], [-0.8, 0.54], [-0.66, 0.66]].forEach(([x, z]) => blob(f, x, z, 0.03, CREAM)); eitherFar(f, people, 2, 0, 0.02, 0.75); blob(f, -0.09, 0.84, 0.03, NURSE); blob(f, 0.15, 0.73, 0.03, NURSE); blob(f, -0.4, 0.7, 0.03, NURSE); f.box(0.09, 0.09, 0.09, 0.44, 0, 0.74, 0x3a3a40); for (const s of [-1, 1]) f.box(0.71, 0.14, 0.05, s * 0.595, 0, 0.94, c.wall); polesFar(f, -0.82, 0.86, 0.62, 0.16, c.wood); greenFar(f, people, [[-0.84, -0.36, 0.56], [0.84, -0.34, 0.52]]);
}

// ---------- Époque industrielle : le fortifiant ----------

const TONIC = 0x8ada4a;
/** L'ambulance attelée, l'avant vers +x, posée à la hauteur `y` */
function ambulance(g: Lean, y: number, people: People, S: ReturnType<typeof still> | null, far: boolean) {
  const X = -0.16; g.box(0.46, 0.04, 0.24, X, y + 0.06, 0, team(TEAM_A, 0.8)); g.box(0.42, 0.22, 0.23, X - 0.01, y + 0.1, 0, WHITE); g.box(0.46, 0.022, 0.27, X - 0.01, y + 0.32, 0, team(TEAM_A, 0.9)); for (const s of [-1, 1]) { const h = g.sub(X - 0.05, s * 0.1155, s > 0 ? 0 : PI); h.plate(0.13, 0.042, 0.006, 0, y + 0.189, 0.002, RED); h.plate(0.042, 0.13, 0.006, 0, y + 0.145, 0.002, RED); }
  if (far) { for (const x of [-0.32, 0.02]) g.box(0.15, 0.15, 0.29, x, y - 0.01, 0, 0x4a2e22); g.box(0.3, 0.12, 0.09, 0.36, y + 0.06, 0, 0x8a5a3a); g.box(0.12, 0.1, 0.06, 0.53, y + 0.18, 0, 0x8a5a3a); for (const x of [0.25, 0.45]) g.box(0.03, 0.1, 0.07, x, y - 0.04, 0, 0x6a4a2a); g.box(0.08, 0.12, 0.09, 0.12, y + 0.16, 0, team(TEAM_A, 0.7)); return; }
  for (const x of [-0.32, 0.02]) { g.tube([x, y + 0.065, -0.13], [x, y + 0.065, 0.13], 0.011, IRON, false, 4); for (const s of [-1, 1]) { const h = g.sub(x, s * 0.135); h.add(new THREE.TorusGeometry(0.075, 0.011, 4, 10), 0, y + 0.065, 0, 0x4a2e22); for (let k = 0; k < 3; k++) h.box(0.14, 0.01, 0.01, 0, y + 0.06, 0, C.wood, false, (k * PI) / 3 + x); h.add(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6).rotateX(PI / 2), 0, y + 0.065, 0, RED); } }
  // deux têtes à la lucarne, le cocher cramponné, le cheval les pattes dans le vide
  g.plate(0.1, 0.08, 0.004, X + 0.12, y + 0.18, 0.117, DARK); for (const s of [-1, 1]) { g.box(0.03, 0.032, 0.02, X + 0.12 + s * 0.022, y + 0.185, 0.122, SKINS[s > 0 ? 0 : 1]); g.box(0.034, 0.014, 0.022, X + 0.12 + s * 0.022, y + 0.214, 0.122, s > 0 ? WHITE : 0x2a2220); }
  g.box(0.09, 0.05, 0.2, 0.1, y + 0.1, 0, team(TEAM_A, 0.9)); const n = ours(S!, g, 3, 0.1, 0, PI / 2, { sit: true, y: y + 0.15, body: 0x4a3a34, hat: 'top', hatColor: 0x2a2a2e, L: [-0.055, y + 0.17, 0.03], R: [0.055, y + 0.17, 0.03] }); void n;
  for (const s of [-1, 1]) { g.shell('b', 0.026, 0.036, 0.026, 0.066, y + 0.235, s * 0.128, 0xffd27a, true); g.box(0.034, 0.008, 0.034, 0.066, y + 0.271, s * 0.128, IRON); }
  const h = g.sub(0.38, 0, 0, 1.55); horse(new Lean(h.p, h.x0, h.z0, h.ry, h.k, h.base + y - 0.01), [0x8a5a3a, 0xa8a4a0, 0x4a3a34][0], 0x2a2018); for (const s of [-1, 1]) { g.tube([0.06, y + 0.09, s * 0.07], [0.46, y + 0.13, s * 0.06], 0.007, C.wood, false, 4); g.tube([0.12, y + 0.23, s * 0.03], [0.55, y + 0.21, s * 0.02], 0.003, 0x3a2a20, false, 3); } void people;
}
function tonic(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 3), S = still(K), F = c.flag, or = people === 'orient';
  f.box(1.86, 0.006, 1.46, 0, -0.009, 0.2, c.ground); for (let k = 0; k < 14; k++) f.add(new THREE.PlaneGeometry(0.17, 0.12).rotateX(-PI / 2), -0.78 + (k % 7) * 0.26, -0.002, k < 7 ? 0.0 : 0.62, c.ground2);
  hall(p, people, 3, 0, -0.68, 1.64, 0.42, 0.72, { floors: 2, door: 0.1, win: [-0.68, -0.4, 0.1, 0.42, 0.68], side: 1, back: true, dome: [0.1, 0.15] }); sign(p, 0.1, 0.43, -0.46, 0.13); { const y = or ? 0.7 : 0.84; f.box(0.07, 0.2, 0.07, -0.6, y, -0.76, c.brick); f.box(0.085, 0.018, 0.085, -0.6, y + 0.2, -0.76, c.trim); K.smoke(-0.6, y + 0.24, -0.76, 0); }
  // celui qui n'a pas trouvé la porte : son trou dans le mur, les briques devant
  { const g = f.sub(-0.52, -0.467); g.plate(0.09, 0.12, 0.004, 0, 0.09, 0.002, 0x2a2420); g.plate(0.2, 0.04, 0.004, 0, 0.165, 0.002, 0x2a2420); g.plate(0.055, 0.06, 0.004, 0, 0.21, 0.002, 0x2a2420); for (const s of [-1, 1]) g.plate(0.035, 0.1, 0.004, s * 0.027, 0, 0.002, 0x2a2420); for (let k = 0; k < 7; k++) g.box(0.045, 0.026, 0.03, (H(k, 2) - 0.5) * 0.26, k > 4 ? 0.024 : 0, 0.05 + H(k, 3) * 0.1, k % 2 ? c.wall : dk(c.wall, 0.85), false, 0, k); }
  // le plus petit des blessés, sur la margelle, et l'ambulance à bout de bras ; le sol se fend
  f.cup(0.17, 0.19, 0.07, 10, -0.08, 0, 0.16, c.trim); f.cyl(0.16, 0.16, 0.006, 10, -0.08, 0.07, 0.16, c.ground2); for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.3; f.add(new THREE.BoxGeometry(0.13, 0.004, 0.012), -0.08 + Math.sin(a) * 0.25, -0.002, 0.16 + Math.cos(a) * 0.25, dk(c.ground, 0.55), false, 0, 0, a - PI / 2 + (k % 2) * 0.4); }
  { const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]).sub(-0.08, 0.16, -0.12); const n = hurt(S, g, people, 3, 0, 0, 0, 0.4, { y: 0.07, L: [-0.06, 0.29, 0], R: [0.06, 0.29, 0], hair: 0xd8b060 }); n.box(0.02, 0.006, 0.004, 0, 0.214, 0.0185, 0x9a3a2a); ambulance(g, 0.305, people, S, false); }; if (K.fan) K.fan(draw, f.w(-0.08, 0.07, 0.16), [0, 0, 1], 0.045, 0.35, 0); else draw(p); }
  // la table et la bonbonne : une goutte ! L'infirmier montre la cuillère, le médecin allié se tient la tête
  { const g = f.sub(0.46, 0.38, 0.35); g.box(0.26, 0.016, 0.13, 0, 0.1, 0, C.wood); for (const x of [-0.11, 0.11]) g.box(0.018, 0.1, 0.1, x, 0, 0, C.darkwood); g.wall(0.052, 0.056, 0.09, 8, 0.05, 0.116, 0, TONIC, true); g.wall(0.02, 0.052, 0.04, 8, 0.05, 0.206, 0, dk(TONIC, 0.8)); g.wall(0.018, 0.018, 0.04, 6, 0.05, 0.246, 0, dk(TONIC, 0.7)); g.cyl(0.02, 0.018, 0.022, 6, 0.05, 0.282, 0, 0xc89a62); g.plate(0.06, 0.05, 0.004, 0.05, 0.135, 0.054, CREAM); g.tube([0.03, 0.165, 0.058], [0.045, 0.15, 0.058], 0.006, DARK, false, 3); g.tube([0.045, 0.15, 0.058], [0.068, 0.176, 0.058], 0.006, DARK, false, 3); g.box(0.03, 0.02, 0.03, -0.07, 0.116, 0.02, WHITE);
    const n = medic(K, g, people, 3, 0, -0.02, -0.14, 0, { R: [0.035, 0.22, 0.04], L: [-0.045, 0.09, 0.04], work: { s: 1, amp: 0.45, freq: 1.3, tool: (h, m) => { h.tube([m[0], m[1] - 0.01, m[2]], [m[0], m[1] + 0.07, m[2]], 0.0035, STEEL, false, 3); h.ball(0.014, m[0], m[1] + 0.08, m[2], TONIC, false, 1, 0.6, 1); } } }); void n; }
  medic(K, f, people, 3, 1, 0.16, 0.42, -1.9, { bare: true, L: [-0.026, 0.165, 0.012], R: [0.026, 0.165, 0.012], beard: [0x2a2220, 0.026], look: { amp: 0.5, freq: 0.5 } });
  // la file de ceux qui en veulent aussi : une cuillère, une louche, un seau, un tonneau
  [[0.7, 0.56, 0], [0.55, 0.66, 1], [0.38, 0.73, 0], [0.18, 0.76, 1]].forEach(([x, z, w], k) => { const g = hurt(k % 2 ? K : S, f, people, 3, w, x, z, [-2.7, 0.9, 1.2, 1.4][k], { R: [0.035, 0.15, 0.06], L: k > 1 ? [-0.035, 0.15, 0.06] : undefined, ...(k % 2 ? { look: { amp: 0.4, freq: 0.4, phase: k } } : {}) }); if (k < 2) { g.tube([0.035, 0.14, 0.06], [0.035, 0.2 + k * 0.03, 0.07], 0.004, STEEL, false, 3); g.cup(0.014 + k * 0.012, 0.01 + k * 0.008, 0.012 + k * 0.012, 6, 0.035, 0.2 + k * 0.03, 0.075, STEEL); } else if (k === 2) { g.cup(0.036, 0.028, 0.05, 7, 0, 0.13, 0.075, STEEL); } else { g.cyl(0.05, 0.05, 0.1, 8, 0, 0.12, 0.09, 0x9a6a3e); for (const y of [0.14, 0.2]) g.wall(0.052, 0.052, 0.01, 8, 0, y, 0.09, IRON); } });
  // le chien a léché la cuillère : il rapporte le bâton
  { const g = f.sub(-0.5, 0.66, 0.35, 1.1); hound(g, 0, 0, -PI / 2, 0xc89a5a); g.tube([-0.3, 0.115, 0.1], [0.34, 0.125, 0.1], 0.036, 0x7a5636, false, 7); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.034, 7).rotateY((s * PI) / 2), s > 0 ? 0.341 : -0.301, s > 0 ? 0.125 : 0.115, 0.1, 0xd8b07a); g.tube([0.12, 0.14, 0.1], [0.2, 0.24, 0.08], 0.014, 0x7a5636, false, 4); for (const [x, y, z] of [[0.22, 0.27, 0.07], [0.17, 0.25, 0.13], [0.36, 0.2, 0.12]]) g.ball(0.05, x, y, z, 0x6a9a48, false, 1, 0.8, 1); }
  // les pompes d'une main, la jambe dans le plâtre, un allié assis dessus qui lit le journal
  { const g = f.sub(-0.68, 0.26, 0.5); const draw = (q: Parts) => { const t = g.on(q, [0, 0, 0]), P = t.w(-0.09, 0.02, 0); tipped(q, P, [Math.sin(g.ry), 0, Math.cos(g.ry)], -1.32, (u) => { const m = new Lean(u, t.x0, t.z0, t.ry, t.k, t.base); const n = hurt(S, m, people, 3, 0, -0.09, 0, PI / 2, { y: 0.02, L: [-0.05, 0.12, 0.0], R: [0.03, 0.13, 0.09] }); n.box(0.03, 0.075, 0.032, 0.014, 0.018, 0, WHITE); }); mate(S, t, people, 3, -0.0, 0, 0.2, { sit: true, y: 0.085, L: [-0.03, 0.15, 0.05], R: [0.03, 0.15, 0.05] }); t.box(0.09, 0.06, 0.004, 0.01, 0.13, 0.062, CREAM); }; if (K.fan) K.fan(draw, g.w(-0.11, 0.02, 0), [Math.sin(g.ry), 0, Math.cos(g.ry)], 0.09, 0.7, 0); else draw(p); }
  front(p, people, 3, 0.24, 0.95); for (const s of [-1, 1]) lamp(p, people, 3, s * 0.26, 0.9, 0.3); lamp(p, people, 3, 0.9, -0.2, 0.4); tree(p, people, 0.84, 0.1, 0.54, 3); tree(p, people, -0.84, -0.22, 0.6, 1); shrub(p, 0.4, -0.38, 0.05, v); shrub(p, -0.2, -0.38, 0.045, v + 1); twoFlags(p, K, people, -0.8, 0.88, 0.62, 0.16, c.metal); void F;
}
function tonicFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 3); void v; f.box(1.86, 0.006, 1.46, 0, -0.009, 0.2, c.ground); hallFar(f, people, 3, 0, -0.68, 1.64, 0.42, 0.72, { floors: 2, win: [-0.68, -0.4, 0.1, 0.42, 0.68], dome: [0.1, 0.15] }); f.plate(0.13, 0.13, 0.01, 0.1, 0.36, -0.462, WHITE); f.plate(0.09, 0.03, 0.014, 0.1, 0.41, -0.462, RED); f.plate(0.03, 0.09, 0.014, 0.1, 0.38, -0.462, RED);
  f.cup(0.17, 0.19, 0.07, 7, -0.08, 0, 0.16, c.trim); eitherFar(f, people, 3, 0, -0.08, 0.16, 0.08); f.box(0.13, 0.1, 0.03, -0.08, 0.2, 0.16, TEAM_A); ambulance(f.sub(-0.08, 0.16, -0.12), 0.305, people, null, true); { const g = f.sub(0.46, 0.38, 0.35); g.box(0.26, 0.11, 0.12, 0, 0, 0, C.wood); g.cyl(0.05, 0.055, 0.1, 6, 0.05, 0.11, 0, TONIC, true); blob(g, -0.02, -0.14, 0.03, NURSE); } blob(f, 0.16, 0.42, 0.03, NURSE);
  [[0.7, 0.56, 0], [0.55, 0.66, 1], [0.38, 0.73, 0], [0.18, 0.76, 1]].forEach(([x, z, w]) => eitherFar(f, people, 3, w, x, z)); { const g = f.sub(-0.5, 0.66, 0.35, 1.1); g.box(0.07, 0.09, 0.15, 0, 0.03, 0, 0xc89a5a); g.tube([-0.3, 0.115, 0.1], [0.34, 0.125, 0.1], 0.036, 0x7a5636, false, 4); g.ball(0.07, 0.24, 0.24, 0.09, 0x6a9a48); } f.box(0.2, 0.07, 0.07, -0.68, 0.02, 0.26, TEAM_A, false, 0, 0.5); eitherFar(f, people, 3, 1, -0.68, 0.26, 0.06);
  for (const s of [-1, 1]) f.box(0.71, 0.14, 0.05, s * 0.595, 0, 0.95, c.wall); polesFar(f, -0.8, 0.88, 0.62, 0.16, c.metal); greenFar(f, people, [[0.84, 0.1, 0.54], [-0.84, -0.22, 0.6]]);
}

// ---------- Époque moderne : le jeu du chirurgien ----------

/** Le plateau : ses bords, sa pente du devant (z0, y0) au fond (z1, y1) ; `on` : le point à `u` de côté, `s` de pente, `h` au-dessus */
const PL = -0.8, PR = 0.66, PZ0 = 0.34, PY0 = 0.12, PZ1 = -0.44, PY1 = 0.5, SL = Math.hypot(PZ1 - PZ0, PY1 - PY0), NY = (PZ0 - PZ1) / SL, NZ = (PY1 - PY0) / SL;
const on = (u: number, s: number, h = 0): V3 => [u, PY0 + s * NZ + h * NY, PZ0 - s * NY + h * NZ];
/** Une forme plate posée sur le plateau : ses points (u, s) dans le sens direct */
const flat = (f: Lean, pts: [number, number][], c: number, h: number, glow: boolean | 'neon' = false) => facet(f, pts.map(([u, s]) => on(u, s, h)), c, glow);
const round = (f: Lean, u: number, s: number, ru: number, rs: number, c: number, h: number, n = 10, glow: boolean | 'neon' = false) => flat(f, Array.from({ length: n }, (_, k): [number, number] => [u + Math.cos((k / n) * PI * 2) * ru, s + Math.sin((k / n) * PI * 2) * rs]), c, h, glow);
/** Un trou du jeu : le bord de métal, le fond sombre */
const pit = (f: Lean, u: number, s: number, ru: number, rs: number, n = 10) => { round(f, u, s, ru + 0.014, rs + 0.014, STEEL, 0.007, n); round(f, u, s, ru, rs, 0x5a3a34, 0.009, n); };
/** Un cœur */
const heart = (f: Lean, u: number, s: number, r: number, h: number) => { round(f, u - r * 0.5, s + r * 0.35, r * 0.6, r * 0.6, RED, h, 7); round(f, u + r * 0.5, s + r * 0.35, r * 0.6, r * 0.6, RED, h, 7); flat(f, [[u, s - r], [u + r * 1.03, s + r * 0.15], [u, s + r * 0.6], [u - r * 1.03, s + r * 0.15]], RED, h + 0.001); };
/** Le bonhomme du plateau : allongé, la tête à gauche, le nez rouge */
function patient(f: Lean, sk: number, far: boolean) {
  const M = 0.42, d = dk(sk, 0.9); // l'axe du corps, en pente
  flat(f, [[-0.4, M - 0.045], [-0.32, M - 0.045], [-0.32, M + 0.045], [-0.4, M + 0.045]], d, 0.004); flat(f, [[-0.34, M - 0.16], [-0.24, M - 0.19], [0.1, M - 0.15], [0.1, M + 0.15], [-0.24, M + 0.19], [-0.34, M + 0.16]], sk, 0.0045);
  flat(f, [[-0.3, M + 0.12], [-0.22, M + 0.17], [-0.36, M + 0.36], [-0.44, M + 0.33]], d, 0.0042); round(f, -0.41, M + 0.36, 0.05, 0.045, sk, 0.0046, 8); flat(f, [[-0.24, M - 0.19], [-0.2, M - 0.13], [0.0, M - 0.3], [-0.05, M - 0.34]], d, 0.0042); round(f, 0.0, M - 0.335, 0.045, 0.045, sk, 0.0046, 8);
  flat(f, [[0.22, M + 0.02], [0.52, M + 0.05], [0.52, M + 0.14], [0.22, M + 0.15]], sk, 0.0042); flat(f, [[0.22, M - 0.15], [0.52, M - 0.14], [0.52, M - 0.05], [0.22, M - 0.02]], sk, 0.0042); round(f, 0.55, M + 0.11, 0.036, 0.075, sk, 0.0046, 8); round(f, 0.55, M - 0.08, 0.036, 0.075, sk, 0.0046, 8);
  flat(f, [[0.06, M - 0.155], [0.26, M - 0.165], [0.28, M - 0.01], [0.19, M], [0.28, M + 0.01], [0.26, M + 0.165], [0.06, M + 0.155]], WHITE, 0.006); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) flat(f, [[0.08 + k * 0.065, M + s * 0.085 - 0.012], [0.105 + k * 0.065, M + s * 0.085 - 0.012], [0.105 + k * 0.065, M + s * 0.085 + 0.012], [0.08 + k * 0.065, M + s * 0.085 + 0.012]], RED, 0.0075);
  round(f, -0.53, M, 0.155, 0.15, sk, 0.005, 12); for (const s of [-1, 1]) round(f, -0.52, M + s * 0.158, 0.035, 0.024, d, 0.0048, 7); for (const s of [-1, 1]) { round(f, -0.58, M + s * 0.055, 0.03, 0.026, WHITE, 0.0065, 8); round(f, -0.572, M + s * 0.055, 0.012, 0.012, DARK, 0.008, 6); } round(f, -0.44, M, 0.02, 0.045, 0x8a3a34, 0.0065, 8); for (const s of [-1, 0, 1]) { const a = on(-0.67, M + s * 0.03, 0.006), b = on(-0.72, M + s * 0.055, 0.03); f.tube(a, b, 0.008, 0x5a3a26, false, 3); }
  { const [x, y, z] = on(-0.512, M, 0.03); f.ball(far ? 0.045 : 0.042, x, y, z, 0xff3a2a, 'neon', 1, 1, 1, 1); }
}
function operation(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 4), S = still(K), F = c.flag, BG = [0xf2c84a, 0x7ac0d8, 0xf0a878][v], M = 0.42;
  f.box(1.86, 0.006, 1.86, 0, -0.009, 0, c.ground); for (let k = 0; k < 12; k++) f.add(new THREE.PlaneGeometry(0.2, 0.012).rotateX(-PI / 2), -0.8 + (k % 6) * 0.32, -0.002, k < 6 ? 0.62 : 0.86, c.ground2); hall(p, people, 4, 0.02, -0.75, 1.6, 0.34, 0.56, { floors: 2, door: 0.7, win: [-0.66, -0.38, -0.1, 0.18, 0.46], side: 1, back: true, roofH: 0.13, dome: [-0.56, 0.12] }); sign(p, 0.7, 0.33, -0.578, 0.13, true);
  // la boîte du jeu, sa pente, son cadre ; le bonhomme et ce qu'il a
  facet(f, [on(PL, 0), on(PR, 0), on(PR, SL), on(PL, SL)], BG); f.box(PR - PL, PY0, 0.02, (PL + PR) / 2, 0, PZ0 - 0.01, RED); for (const [x, e] of [[PL, -1], [PR, 1]]) { const q: V3[] = [[x, 0, PZ0], [x, 0, PZ1], [x, PY1, PZ1], [x, PY0, PZ0]]; facet(f, e > 0 ? q : [...q].reverse(), dk(RED, 0.92)); } facet(f, [[PR, 0, PZ1], [PL, 0, PZ1], [PL, PY1, PZ1], [PR, PY1, PZ1]], dk(RED, 0.8)); for (const [a, b] of [[on(PL, 0, 0.006), on(PR, 0, 0.006)], [on(PL, SL, 0.006), on(PR, SL, 0.006)], [on(PL, 0, 0.006), on(PL, SL, 0.006)], [on(PR, 0, 0.006), on(PR, SL, 0.006)]] as [V3, V3][]) f.tube(a, b, 0.016, RED, false, 5); for (let k = 0; k < 9; k++) f.add(new THREE.CircleGeometry(0.018, 6), PL + 0.1 + k * 0.158, 0.06, PZ0 + 0.002, k % 2 ? 0xffe2a0 : WHITE, true);
  patient(f, SKINS[0], false);
  // un chat dans la gorge, des papillons dans le ventre, le cœur sur la main, des fourmis dans les jambes, une araignée au plafond
  pit(f, -0.355, M, 0.04, 0.05, 8); { const [x, y, z] = on(-0.355, M, 0.012), g = f.sub(x, z); g.ball(0.028, 0, y + 0.012, 0, 0xe08a3c); for (const s of [-1, 1]) { g.cone(0.01, 0.02, 3, s * 0.015, y + 0.032, 0, 0xc8702a); g.box(0.006, 0.006, 0.004, s * 0.011, y + 0.014, 0.027, DARK); } }
  pit(f, -0.08, M - 0.01, 0.105, 0.085, 12); [[-0.13, M + 0.02, 0xf27a9a], [-0.03, M - 0.04, 0x6ab8e8], [-0.05, M + 0.045, 0xf2e25a]].forEach(([u, s, k], i) => { for (const e of [-1, 1]) flat(f, e > 0 ? [[u, s - 0.008], [u + 0.032, s - 0.022], [u + 0.036, s + 0.024], [u, s + 0.008]] : [[u, s + 0.008], [u - 0.036, s + 0.024], [u - 0.032, s - 0.022], [u, s - 0.008]], k, 0.014 + i * 0.004); });
  heart(f, -0.41, M + 0.36, 0.042, 0.014); { const [x, y, z] = on(-0.62, M + 0.1, 0.012); f.ball(0.016, x, y, z, DARK); for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; f.tube([x, y, z], [x + Math.cos(a) * 0.036, y - 0.004, z + Math.sin(a) * 0.036], 0.003, DARK, false, 3); } }
  pit(f, 0.38, M + 0.1, 0.034, 0.03, 8); for (let k = 0; k < 9; k++) { const u = 0.4 + Math.min(k, 5) * 0.024 + (k > 5 ? 0.06 : 0), s = M + 0.1 - k * 0.028; const [x, y, z] = on(u - (k > 4 ? (k - 4) * 0.03 : 0), s, 0.012); f.box(0.02, 0.011, 0.012, x, y, z, 0x2a1a16, false, 0, k * 0.4); }
  pit(f, 0.4, M - 0.095, 0.075, 0.026, 8); { const a = on(0.35, M - 0.095, 0.014), b = on(0.45, M - 0.095, 0.014); f.tube(a, b, 0.009, WHITE, false, 5); for (const q of [a, b]) for (const s of [-1, 1]) f.ball(0.013, q[0], q[1] + s * 0.004, q[2] + s * 0.01, WHITE); }
  // la pince géante, tenue à deux, un chirurgien de chaque peuple ; elle a touché le bord : ça grésille
  const tip = on(-0.03, M - 0.085, 0.02), T: V3 = [-0.32, 0.5, 0.56]; { for (const s of [-1, 1]) { const m: V3 = [tip[0] * 0.45 + T[0] * 0.55 + s * 0.055, tip[1] * 0.45 + T[1] * 0.55 + 0.03 - s * 0.012, tip[2] * 0.45 + T[2] * 0.55 + s * 0.03]; f.tube([tip[0] + s * 0.018, tip[1], tip[2] + s * 0.01], m, 0.014, STEEL, false, 5); f.tube(m, T, 0.017, STEEL, false, 5); } f.ball(0.034, T[0], T[1], T[2], RED); let a: V3 = T; for (const b of [[-0.5, 0.3, 0.64], [-0.5, 0.012, 0.62], [-0.1, 0.012, 0.44], [0.0, 0.05, 0.335]] as V3[]) { f.tube(a, b, 0.007, DARK, false, 4); a = b; } }
  for (let k = 0; k < 5; k++) { const a = k * 1.26, m: V3 = [tip[0] + Math.cos(a) * 0.05, tip[1] + 0.03 + (k % 2) * 0.02, tip[2] + Math.sin(a) * 0.04], e: V3 = [tip[0] + Math.cos(a + 0.35) * 0.1, tip[1] + 0.05 + (k % 2) * 0.03, tip[2] + Math.sin(a + 0.35) * 0.08]; f.tube([tip[0], tip[1] + 0.01, tip[2]], m, 0.006, 0xfff06a, 'neon', 3); f.tube(m, e, 0.004, 0xfff06a, 'neon', 3); }
  { f.box(0.34, 0.26, 0.17, -0.32, 0, 0.58, c.trim); f.plate(0.3, 0.012, 0.004, -0.32, 0.2, 0.668, RED); for (let k = 0; k < 2; k++) f.box(0.08, 0.09 * (2 - k), 0.12, -0.11 + k * 0.08, 0, 0.58, dk(c.trim, 0.9)); for (const [x, w, a] of [[-0.42, 0, 2.2], [-0.21, 1, -2.2]]) { const g = medic(K, f, people, 4, w, x, 0.6, a, { y: 0.26, body: 0x8ac8b8, L: [-0.02, 0.46, 0.08], R: [0.03, 0.47, 0.08], step: 0.02 }); g.box(0.04, 0.018, 0.006, 0, 0.42, 0.02, 0xbfe6dc); } }
  // autour, tout le monde saute, les médecins comme les blessés ; les ampoules du cadre
  [[0.12, 0.5, 0, 0], [0.3, 0.56, 1, 1.1], [0.48, 0.48, 0, 2.2], [0.56, 0.74, 1, 0.6]].forEach(([x, z, w, ph], k) => { const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); (k % 2 ? hurt : medic)(S, g, people, 4, w, x, z, PI + (k - 1) * 0.25, { y: 0.03, L: [-0.065, 0.24, 0.0], R: [0.065, 0.24, 0.0], step: 0.03 }); }; if (K.fan) K.fan(draw, f.w(x, 0, z), [0, 0, 1], 0.05, 0.9, ph, 0.05); else draw(p); });
  for (let k = 0; k < 8; k++) f.shell('b', 0.024, 0.024, 0.02, PL + 0.1 + k * 0.18, PY1 + 0.012, PZ1, k % 2 ? 0xffe2a0 : 0xffb84a, true); for (const x of [PL, PR]) for (let k = 0; k < 4; k++) { const [, y, z] = on(x, 0.15 + k * 0.19, 0.012); f.shell('b', 0.022, 0.022, 0.022, x, y, z, k % 2 ? 0xffe2a0 : 0xffb84a, true); }
  // celui qui tire la carte suivante, le paquet ; la soucoupe de lait pour faire sortir le chat ; l'endormeur, endormi
  { const g = f.sub(0.82, 0.5, -0.5); for (let k = 0; k < 4; k++) g.box(0.13, 0.014, 0.18, 0, k * 0.014, 0, k % 2 ? WHITE : RED, false, 0, (H(k, 4) - 0.5) * 0.3); g.add(new THREE.CircleGeometry(0.035, 7).rotateX(-PI / 2), 0, 0.058, 0, RED); } { const g = ours(K, f, 4, 0.8, 0.24, -2.2, { L: [-0.035, 0.13, 0.06], R: [0.035, 0.13, 0.06], look: { amp: 0.3, freq: 0.5 } }); g.box(0.09, 0.12, 0.004, 0, 0.09, 0.075, WHITE); g.box(0.03, 0.03, 0.006, 0, 0.14, 0.076, RED); }
  { const g = mate(K, f, people, 4, -0.78, 0.44, 2.7, { R: [0.03, 0.12, 0.08], work: { s: 1, amp: 0.25, freq: 0.6, tool: (h, m) => { h.cyl(0.026, 0.018, 0.01, 8, m[0], m[1] + 0.006, m[2] + 0.02, WHITE); h.cyl(0.02, 0.02, 0.003, 8, m[0], m[1] + 0.016, m[2] + 0.02, CREAM); } } }); void g; }
  { const g = f.sub(-0.1, 0.8, 0.3); g.box(0.09, 0.05, 0.08, 0, 0, 0, C.wood); medic(S, g, people, 4, 1, 0, 0, 0, { sit: true, y: 0.05, bare: true, L: [-0.03, 0.09, 0.03], R: [0.03, 0.09, 0.03] }); g.cyl(0.024, 0.024, 0.13, 7, 0.1, 0, 0.0, 0x4a9ad8); g.cone(0.024, 0.02, 7, 0.1, 0.13, 0, STEEL); g.tube([0.1, 0.15, 0], [0.02, 0.15, 0.03], 0.005, DARK, false, 4); g.ball(0.016, 0.0, 0.142, 0.028, 0x3a4a5a); }
  front(p, people, 4, 0.22, 0.96); lamp(p, people, 4, -0.9, 0.2, 0.42); lamp(p, people, 4, 0.9, -0.1, 0.42); tree(p, people, -0.84, -0.5, 0.62, 1); shrub(p, 0.88, -0.4, 0.05, v + 2); shrub(p, 0.4, 0.88, 0.045, v); shrub(p, -0.88, 0.62, 0.05, v + 1); twoFlags(p, K, people, -0.78, 0.84, 0.62, 0.16, c.metal); void F;
}
function operationFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 4), BG = [0xf2c84a, 0x7ac0d8, 0xf0a878][v], M = 0.42; f.box(1.86, 0.006, 1.86, 0, -0.009, 0, c.ground); hallFar(f, people, 4, 0.02, -0.75, 1.6, 0.34, 0.56, { floors: 2, win: [-0.66, -0.38, -0.1, 0.18, 0.46], roofH: 0.13, dome: [-0.56, 0.12] });
  facet(f, [on(PL, 0), on(PR, 0), on(PR, SL), on(PL, SL)], BG); f.box(PR - PL + 0.02, PY0 + 0.01, 0.02, (PL + PR) / 2, 0, PZ0, RED); for (const [x, e] of [[PL, -1], [PR, 1]]) { const g: V3[] = [[x, 0, PZ0], [x, 0, PZ1], [x, PY1, PZ1], [x, PY0, PZ0]]; facet(f, e > 0 ? g : [...g].reverse(), dk(RED, 0.92)); } facet(f, [[PR, 0, PZ1], [PL, 0, PZ1], [PL, PY1, PZ1], [PR, PY1, PZ1]], dk(RED, 0.8)); patient(f, SKINS[0], true); round(f, -0.08, M - 0.01, 0.11, 0.09, 0x5a3a34, 0.009, 8); round(f, 0.4, M - 0.095, 0.08, 0.03, 0x5a3a34, 0.009, 6); heart(f, -0.41, M + 0.36, 0.046, 0.014);
  const tip = on(-0.02, M - 0.085, 0.02), T: V3 = [-0.32, 0.5, 0.56]; for (const s of [-1, 1]) f.tube([tip[0] + s * 0.03, tip[1], tip[2] + s * 0.02], T, 0.017, STEEL, false, 3); f.box(0.34, 0.26, 0.17, -0.32, 0, 0.58, c.trim); blob(f, -0.42, 0.6, 0.29, 0x8ac8b8); blob(f, -0.21, 0.6, 0.29, 0x8ac8b8); [[0.12, 0.5, 0], [0.3, 0.56, 1], [0.48, 0.48, 0], [0.56, 0.74, 1], [0.8, 0.24, 0], [-0.78, 0.44, 1], [-0.1, 0.8, 1]].forEach(([x, z, w], k) => (k === 0 || k === 2 || k === 6 ? blob(f, x, z, 0.03, NURSE) : eitherFar(f, people, 4, w, x, z))); f.box(0.13, 0.055, 0.18, 0.82, 0, 0.5, RED, false, 0, -0.5);
  for (const s of [-1, 1]) f.box(0.73, 0.07, 0.05, s * 0.585, 0, 0.96, c.trim); polesFar(f, -0.78, 0.84, 0.62, 0.16, c.metal); greenFar(f, people, [[-0.84, -0.5, 0.62]]);
}

// ---------- Âge futuriste : le distributeur de guéris ----------

const GX = -0.12, GZ = -0.08, GR = 0.42, GY = 0.9;
/** Une capsule : la coque de couleur, le soldat guéri qui dépasse, prêt à sortir */
function capsule(g: Lean, people: People, who: number, y: number, r: number, c: number, wave: boolean) {
  const t = troop(people, 5); g.wall(r, r * 0.5, r * 0.8, 7, 0, y - r * 0.8, 0, c); g.add(new THREE.CircleGeometry(r * 0.99, 7).rotateX(-PI / 2), 0, y - 0.004, 0, shade(c, 0.85)); g.add(new THREE.CircleGeometry(r * 0.62, 6).rotateX(-PI / 2), 0, y - 0.001, 0, 0xffe6b0, true);
  g.shell('b', 0.056, 0.035, 0.036, 0, y, 0, who ? t.coat : TEAM_A); g.shell('b', 0.036, 0.034, 0.034, 0, y + 0.036, 0, SKINS[Math.floor(H(Math.round(y * 90), Math.round(g.x0 * 70)) * 4)]); if (who) headgear(g, y + 0.074, people, 5); else g.shell('b', 0.042, 0.02, 0.042, 0, y + 0.066, 0, WHITE); if (wave) g.tube([0.028, y + 0.02, 0], [0.05, y + 0.08, 0.01], 0.008, who ? t.coat : TEAM_A, false, 4);
}
/** Le globe : le verre retourné, on n'en voit que le fond ; ses reflets, son capuchon */
function globe(f: Lean, seg: number, rows: number, G: number, far: boolean) {
  const at = (i: number, k: number): V3 => { const e = -1.15 + (i / rows) * 2.5, a = (k / seg) * PI * 2; return [GX + Math.sin(a) * Math.cos(e) * GR, GY + Math.sin(e) * GR, GZ + Math.cos(a) * Math.cos(e) * GR]; };
  for (let i = 0; i < rows; i++) for (let k = 0; k < seg; k++) facet(f, [at(i, k + 1), at(i, k), at(i + 1, k), at(i + 1, k + 1)], dk(G, 1.02 - 0.07 * (k % 2) + 0.015 * i));
  const s = (a: number, w: number, e0: number, e1: number) => { const u = (d: number, e: number): V3 => [GX + Math.sin(a + d) * Math.cos(e) * GR * 1.01, GY + Math.sin(e) * GR * 1.01, GZ + Math.cos(a + d) * Math.cos(e) * GR * 1.01]; facet(f, [u(-w, e0), u(w, e0), u(w * 0.7, e1), u(-w * 0.7, e1)], WHITE); }; s(0.1, 0.07, 0.35, 0.75); if (!far) { s(0.1, 0.05, 0.8, 0.98); s(0.34, 0.03, 0.4, 0.7); }
}
/** Le pied rouge : l'embase, le fût, la bague, le capuchon */
function machine(f: Lean, R: number, n: number, neon: number) {
  f.cup(0.42, 0.46, 0.07, n, GX, 0, GZ, dk(R, 0.8)); f.wall(0.31, 0.4, 0.1, n, GX, 0.07, GZ, R); f.wall(0.25, 0.31, 0.28, n, GX, 0.17, GZ, R); f.wall(0.34, 0.25, 0.09, n, GX, 0.45, GZ, dk(R, 0.92)); f.cyl(0.35, 0.35, 0.03, n, GX, 0.54, GZ, STEEL); f.wall(0.355, 0.355, 0.012, n, GX, 0.549, GZ, neon, 'neon'); f.wall(0.12, 0.22, 0.06, n, GX, GY + GR * 0.92, GZ, R); f.cyl(0.12, 0.12, 0.02, n, GX, GY + GR * 0.92 + 0.05, GZ, dk(R, 1.1));
}
const LAYERS: [number, number, number][] = [[-0.27, 0.19, 6], [-0.12, 0.3, 10], [0.03, 0.31, 10], [0.15, 0.17, 5]];
function vending(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 5), S = still(K), F = c.flag, N = c.neon, R = [0xd8362c, 0xe07a2c, 0xc42c5a][v], G = [0xbfe0ee, 0xc8e8e0, 0xd4dcf0][v], cols = [TEAM_A, F, GOLD, 0x5ab86a, 0xf08ab0]; let n: Lean;
  f.box(1.86, 0.006, 1.86, 0, -0.009, 0, c.ground); f.add(new THREE.RingGeometry(0.58, 0.6, 24).rotateX(-PI / 2), GX, -0.001, GZ, N, 'neon'); hall(p, people, 5, 0.04, -0.78, 1.6, 0.28, 0.44, { win: [-0.66, -0.4, 0.44], door: 0.7, side: 1, back: true, dome: [0.44, 0.11], roofH: 0.18 }); sign(p, 0.7, 0.3, -0.638, 0.12, true);
  machine(f, R, 14, N); globe(f, 14, 7, G, false); LAYERS.forEach(([y, r, m], i) => { for (let k = 0; k < m; k++) { const a = ((k + (i % 2) * 0.5) / m) * PI * 2; capsule(f.sub(GX + Math.sin(a) * r, GZ + Math.cos(a) * r, a), people, (k + i) % 2, GY + y, 0.078, cols[(k * 2 + i) % 5], (k + i) % 3 === 0); } });
  // la trappe du haut : on y verse les nouveaux, un blessé sur le toboggan, deux brancardiers sur l'escalier du fond
  { const y = GY + GR * 0.92 + 0.07, g = f.sub(GX, GZ, -2.5); g.add(new THREE.BoxGeometry(0.13, 0.012, 0.36), 0, y + 0.06, 0.2, STEEL, false, 0, -0.28); for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(0.012, 0.045, 0.36), s * 0.065, y + 0.075, 0.2, N, 'neon', 0, -0.28); hurt(K, g, people, 5, 0, 0, 0.16, PI, { sit: true, y: y + 0.05, L: [-0.06, y + 0.2, 0], R: [0.06, y + 0.2, 0], look: { amp: 0.5, freq: 0.5 } }); g.box(0.2, 0.02, 0.2, 0, y + 0.1, 0.46, c.trim); g.cyl(0.03, 0.04, y + 0.1, 7, 0, 0, 0.46, c.metal); medic(S, g, people, 5, 1, 0, 0.45, PI, { y: y + 0.12, L: [-0.03, y + 0.22, 0.07], R: [0.03, y + 0.22, 0.07] }); for (let k = 0; k < 7; k++) g.box(0.12, 0.012, 0.012, 0, 0.12 + k * 0.17, 0.505, STEEL); for (const s of [-1, 1]) g.box(0.012, y + 0.1, 0.012, s * 0.06, 0, 0.505, STEEL); }
  // la façade du distributeur : la fente, la poignée qui tourne, la goulotte et son volet
  { const g = f.sub(GX, GZ, 0.42); g.box(0.24, 0.2, 0.05, 0, 0.27, 0.27, STEEL); g.plate(0.2, 0.16, 0.004, 0, 0.29, 0.297, dk(STEEL, 0.75)); g.box(0.012, 0.045, 0.01, 0.075, 0.4, 0.298, N, 'neon'); const P = g.w(-0.015, 0.36, 0.31), t = K.turn(P, [Math.sin(g.ry), 0, Math.cos(g.ry)], -0.9), h = new Lean(t, 0, 0, g.ry); h.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10).rotateX(PI / 2), 0, 0, 0, WHITE); h.box(0.15, 0.032, 0.03, 0, -0.016, 0.02, GOLD); h.box(0.03, 0.032, 0.034, 0.066, -0.016, 0.022, RED);
    g.box(0.2, 0.15, 0.1, 0, 0.07, 0.36, STEEL); g.plate(0.15, 0.11, 0.004, 0, 0.085, 0.411, DARK); g.add(new THREE.BoxGeometry(0.15, 0.012, 0.1), 0, 0.205, 0.44, R, false, 0, -0.5); g.box(0.2, 0.02, 0.12, 0, 0.04, 0.45, STEEL);
    // la capsule du jour vient de s'ouvrir : guéri !
    const q = g.sub(0.02, 0.62); q.wall(0.09, 0.05, 0.07, 8, 0, 0, 0, F); q.cyl(0.086, 0.086, 0.006, 8, 0, 0.055, 0, dk(F, 0.7)); { const w = q.sub(0.2, 0.03, 0.6); w.add(new THREE.SphereGeometry(0.09, 8, 3, 0, PI * 2, 0, PI / 2).rotateZ(-1.9), 0, 0.05, 0, G); }
    const jump = (r: Parts) => { ours(S, q.on(r, [0, 0, 0]), 5, 0, 0, 0, { y: 0.07, L: [-0.065, 0.28, 0], R: [0.065, 0.28, 0] }); }; if (K.fan) K.fan(jump, q.w(0, 0.07, 0), [0, 0, 1], 0.05, 0.8, 0, 0.05); else jump(p); for (let k = 0; k < 7; k++) q.box(0.014, 0.014, 0.006, Math.sin(k * 0.9) * 0.14, 0.24 + (k % 3) * 0.045, Math.cos(k * 0.9) * 0.08, cols[k % 5], 'neon', k); }
  // notre colonel n'a plus de monnaie : les poches retournées ; le médecin allié lui tend une pièce
  { const g = f.sub(0.52, 0.42, -0.5); n = ours(K, g, 5, 0, 0, 0, { beard: [0xe8e4dc, 0.012, 0.04], L: [-0.06, 0.09, 0.03], R: [0.06, 0.09, 0.03], look: { amp: 0.4, freq: 0.5 } }); for (const s of [-1, 1]) { n.box(0.022, 0.03, 0.012, s * 0.042, 0.05, 0.016, WHITE, false, s * 0.4); n.box(0.022, 0.008, 0.03, s * 0.028, 0.142, 0, GOLD); } medic(K, g, people, 5, 1, 0.18, 0.06, -1.7, { R: [0.03, 0.14, 0.08], work: { s: 1, amp: 0.2, freq: 0.7, tool: (h, m) => h.add(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 9).rotateX(PI / 2), m[0], m[1] + 0.02, m[2], GOLD) } }); }
  // le mode d'emploi : une pièce, une flèche, un guéri ; la croix blanche sur le pied
  { const g = f.sub(0.2, 0.86, 0.35); for (const e of [-1, 1]) g.box(0.012, 0.09, 0.012, e * 0.1, 0, 0, c.metal); g.box(0.27, 0.13, 0.014, 0, 0.07, 0, 0x0e3a44); g.add(new THREE.CircleGeometry(0.03, 9), -0.08, 0.135, 0.009, GOLD, true); g.plate(0.04, 0.012, 0.003, -0.012, 0.129, 0.009, N, 'neon'); facet(g, [[0.008, 0.112, 0.0095], [0.032, 0.135, 0.0095], [0.008, 0.158, 0.0095]], N, 'neon'); g.plate(0.034, 0.045, 0.003, 0.083, 0.09, 0.009, WHITE, 'neon'); g.plate(0.024, 0.024, 0.003, 0.083, 0.142, 0.009, WHITE, 'neon'); for (const e of [-1, 1]) g.box(0.01, 0.04, 0.004, 0.083 + e * 0.026, 0.128, 0.009, WHITE, 'neon', e * -0.5); }
  for (const a of [1.35, -0.55]) { const g = f.sub(GX, GZ, a), t = (c: number, z: number, w: number, h: number) => g.add(new THREE.PlaneGeometry(w, h).rotateX(-0.21), 0, 0.31, z, c); g.add(new THREE.CircleGeometry(0.085, 12).rotateX(-0.21), 0, 0.31, 0.29, WHITE, true); t(RED, 0.296, 0.115, 0.036); t(RED, 0.297, 0.036, 0.115); }
  // les doubles : « encore lui ! » On les échange ; un canard, tiré par erreur
  { const g = f.sub(0.64, 0.76, -0.35); for (const k of [0, 1]) { const m = g.sub(-0.09 + k * 0.1, -0.03); ours(k ? K : S, m, 5, 0, 0, 0, { hair: 0xc8502a, bare: true, L: [-0.03, 0.08, 0.02], R: [0.05, 0.2, 0.02], skin: SKINS[2] }); m.box(0.03, 0.008, 0.01, 0, 0.142, 0.022, 0xc8502a); } mate(K, g, people, 5, 0.14, 0.02, -1.4, { L: [-0.026, 0.165, 0.012], R: [0.05, 0.12, 0.05], look: { amp: 0.4, freq: 0.6 } }); }
  { const g = f.sub(-0.34, 0.76, 0.5); hurt(K, g, people, 5, 1, 0, 0, 0, { L: [-0.03, 0.12, 0.06], R: [0.03, 0.12, 0.06], look: { amp: 0.3, freq: 0.4 } }); g.box(0.05, 0.03, 0.034, 0, 0.12, 0.075, 0xf2c84a); g.box(0.028, 0.028, 0.026, 0, 0.146, 0.088, 0xf2c84a); g.box(0.018, 0.008, 0.014, 0, 0.152, 0.106, 0xf08a3c); }
  // la file des blessés, leur pièce à la main ; les capsules vides en tas, un petit robot qui les empile
  [[-0.6, 0.5, 0], [-0.7, 0.36, 1], [-0.79, 0.2, 0]].forEach(([x, z, w], k) => { const g = hurt(k === 1 ? K : S, f, people, 5, w, x, z, 0.7 - k * 0.1, { R: [0.035, 0.14, 0.06], ...(k === 1 ? { look: { amp: 0.4, freq: 0.3 } } : {}) }); g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 7).rotateX(PI / 2), 0.035, 0.158, 0.064, GOLD); if (k === 2) g.box(0.03, 0.06, 0.034, 0.014, 0, 0, WHITE); });
  { const g = f.sub(0.76, -0.16); [[0, 0], [0.16, 0.02], [0.07, 0.15]].forEach(([x, z], k) => { for (let j = 0; j < 3 - k; j++) g.wall(0.075, 0.045, 0.06, 7, x, j * 0.05, z, cols[(k + j) % 5]); g.cyl(0.07, 0.07, 0.004, 7, x, (2 - k) * 0.05 + 0.05, z, shade(cols[(2 + k) % 5], 0.6)); }); }
  for (const [x, z] of [[-0.9, -0.36], [0.92, 0.2]]) lamp(p, people, 5, x, z, 0.46); tree(p, people, 0.86, -0.42, 0.5, 1); shrub(p, -0.88, 0.86, 0.05, v); shrub(p, 0.44, 0.9, 0.045, v + 1); twoFlags(p, K, people, -0.82, 0.7, 0.7, 0.16, c.metal); void n;
}
function vendingFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 5), F = c.flag, R = [0xd8362c, 0xe07a2c, 0xc42c5a][v], G = [0xbfe0ee, 0xc8e8e0, 0xd4dcf0][v], cols = [TEAM_A, F, GOLD, 0x5ab86a, 0xf08ab0]; f.box(1.86, 0.006, 1.86, 0, -0.009, 0, c.ground); hallFar(f, people, 5, 0.04, -0.78, 1.6, 0.28, 0.44, { win: [-0.66, -0.4, 0.44], dome: [0.44, 0.11], roofH: 0.18 });
  machine(f, R, 8, c.neon); globe(f, 9, 5, G, true); LAYERS.forEach(([y, r, m], i) => { for (let k = 0; k < m; k++) { const a = ((k + (i % 2) * 0.5) / m) * PI * 2, x = GX + Math.sin(a) * r, z = GZ + Math.cos(a) * r; f.shell('b', 0.12, 0.07, 0.12, x, GY + y - 0.07, z, cols[(k * 2 + i) % 5], false, 0, a); if (i) f.shell('b', 0.05, 0.08, 0.045, x, GY + y, z, k % 2 ? WHITE : SKINS[0], false, 0, a); } });
  { const g = f.sub(GX, GZ, 0.42); g.box(0.24, 0.2, 0.05, 0, 0.27, 0.27, STEEL); g.box(0.13, 0.13, 0.03, -0.015, 0.295, 0.3, WHITE); g.box(0.2, 0.15, 0.12, 0, 0.05, 0.36, STEEL); g.cyl(0.09, 0.05, 0.07, 6, 0.02, 0, 0.62, F); eitherFar(g, people, 5, 0, 0.02, 0.62, 0.07); } { const g = f.sub(GX, GZ, 1.35); g.box(0.12, 0.12, 0.05, 0, 0.25, 0.27, WHITE); g.box(0.09, 0.03, 0.05, 0, 0.295, 0.275, RED); g.box(0.03, 0.09, 0.05, 0, 0.265, 0.276, RED); } f.box(0.27, 0.13, 0.02, 0.2, 0.07, 0.86, 0x0e3a44, false, 0, 0.35); { const y = GY + GR * 0.92 + 0.07, g = f.sub(GX, GZ, -2.5); g.box(0.2, 0.02, 0.2, 0, y + 0.1, 0.46, c.trim); g.shell('b', 0.1, y + 0.1, 0.03, 0, 0, 0.48, STEEL); blob(g, 0, 0.45, y + 0.13, NURSE); g.box(0.13, 0.03, 0.3, 0, y + 0.05, 0.2, STEEL); }
  [[0.52, 0.42, 0], [0.56, 0.7, 0], [0.66, 0.76, 0], [0.78, 0.82, 1], [-0.34, 0.76, 1], [-0.6, 0.5, 0], [-0.7, 0.36, 1], [-0.79, 0.2, 0]].forEach(([x, z, w]) => eitherFar(f, people, 5, w, x, z)); blob(f, 0.7, 0.56, 0.03, NURSE); f.box(0.28, 0.12, 0.2, 0.82, 0, -0.1, cols[2]); polesFar(f, -0.82, 0.7, 0.7, 0.16, c.metal); greenFar(f, people, [[0.86, -0.42, 0.5]]);
}

export function allyHospitalModel(p: Parts, age: number, people: People, K: ConcessionKit, v = 0) {
  const a = Math.min(5, Math.max(2, age)) - 2; v = ((v % 3) + 3) % 3;
  [bed, tonic, operation, vending][a](p, K, people, v); const q = K.far?.(); if (q) [bedFar, tonicFar, operationFar, vendingFar][a](q, people, v);
}
