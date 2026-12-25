import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, SKIN, HAIR } from './frame';
import { Lean, C, IRON, ROPE, H, dk, blob, neonWord } from './maquette';
import { folk } from './barber';
import { cobbles, hound, lampPost, wheel } from './police';
import { flames, limb, sign, up } from './fire';
import { ground, rails, tufts } from './stable';
import { Oval, arenaBout, drawChampion } from './arena';
import { mahinaLook } from './figCiv';
import { TEAM_EMBLEM, TEAM_FLAG } from './teamPaint';

/**
 * L'arène (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 3, 24 déc. 2026), âges 2 à 5, de -1,46 à 1,46, l'entrée
 * vers +z (le Colisée est dans `colosseum.ts` ; `arena.ts` appelle l'un ou l'autre). Le tournoi (`shows/tourney.ts`) se joue par-dessus :
 * les champions du modèle sont ceux de `drawChampion`, l'aire de combat est où le dit `arenaBout` (dont le `y` est la hauteur
 * du sol dans le repère du bâtiment, 0,012 de plus que celui de `Lean`), les gradins sont où le dit `arenaSpots`. Avec `bare`, le
 * modèle se dessine sans ses deux champions
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, GOLD = 0xe8b83a, DARK = 0x6a4a30, INK = 0x26262e;

/** Géométries de `src` tournées de `ry`, agrandies de `s`, posées en `at` dans `dst` */
function pour(src: Parts, dst: Parts, at: V3, ry: number, s: number) {
  for (const k of ['body', 'glow'] as const) for (const g of src[k]) { g.scale(s, s, s).rotateY(ry).translate(...at); dst[k].push(g); }
}
/**
 * L'un des deux champions de l'âge (`drawChampion`, le même que celui du tournoi), les pieds en (x, y, z). Ses bras et sa masse
 * frappent (`fan` : sans coût de plus) ; à cheval, il galope sur place. Sa scie, un disque, ne tourne qu'au tournoi
 */
export function champion(K: ModelKit, f: Lean, age: number, side: 0 | 1, x: number, y: number, z: number, ry: number, s = 1) {
  const got: { p: Parts; pv: V3; ax: V3; amp: number; freq: number; spin: boolean }[] = [], body = new Parts();
  const mk = (spin: boolean) => (pv: V3, ax: V3, amp: number, freq: number) => { const p = new Parts(); got.push({ p, pv, ax, amp, freq, spin }); return p; };
  drawChampion(body, age, { sway: mk(false), swing: mk(false), turn: (pv, ax, sp) => mk(true)(pv, ax, sp, 0), smoke: () => {} }, side);
  const c = Math.cos(ry), n = Math.sin(ry), at = f.w(x, y, z), rot = (q: V3): V3 => [q[0] * c + q[2] * n, q[1], -q[0] * n + q[2] * c];
  if (age === 2 && !got.length && K.fan) { pour({ body: [], glow: body.glow } as unknown as Parts, f.p, at, ry, s); K.fan((q) => pour({ body: body.body, glow: [] } as unknown as Parts, q, at, ry, s), at, rot([1, 0, 0]), 0.09, 0.9, side * 2.2, 0.018); return; }
  pour(body, f.p, at, ry, s);
  for (const g of got) {
    const r = rot(g.pv), pv: V3 = [at[0] + r[0] * s, at[1] + r[1] * s, at[2] + r[2] * s], ax = rot(g.ax);
    if (g.spin) { pour(g.p, f.p, pv, ry, s); continue; }
    if (K.fan) { pour({ body: [], glow: g.p.glow } as unknown as Parts, f.p, pv, ry, s); K.fan((q) => pour({ body: g.p.body, glow: [] } as unknown as Parts, q, pv, ry, s), pv, ax, g.amp * 1.3, g.freq, side * 1.7 + g.pv[0] * 20); }
    else pour(g.p, f.p, pv, ry, s);
  }
}
/** Spectateur des gradins, le siège à la hauteur `y` : buste, tête, cheveux, les bras au ciel si `hands`, un robot si `hat` vaut -2 ; la ola passe */
function fan(K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number, hands = false, hat = -1) {
  const m = mahinaLook(f.X(x, z), f.Z(x, z), c, undefined, undefined), h = Math.round(x * 90) + Math.round(z * 70) * 3, skin = hat === -2 ? STEEL : m?.skin ?? SKIN[Math.floor(H(h, 1) * 4)], hair = m?.hair ?? HAIR[Math.floor(H(h, 2) * 4)];
  const draw = (q: Parts) => {
    const g = f.on(q, [0, 0, 0]).sub(x, z, ry); g.shell('b', 0.05, 0.062, 0.032, 0, y, 0, m?.torso ?? c); g.shell('tb', 0.03, 0.032, 0.03, 0, y + 0.062, 0, skin); g.shell('b', 0.033, 0.013, 0.033, 0, y + 0.09, 0, hat === -2 ? JOINT : hat >= 0 && !m ? hat : hair); if (hat === -2) g.plate(0.028, 0.012, 0.004, 0, y + 0.072, 0.0165, 0x1a2430);
    if (hat >= 0 && !m) g.add(new THREE.CircleGeometry(0.028, 6).rotateX(-PI / 2), 0, y + 0.0925, 0, hat);
    if (hands) for (const s of [-1, 1]) g.tube([s * 0.028, y + 0.055, 0], [s * 0.046, y + 0.125, 0.012], 0.0085, skin, false, 3);
  };
  if (K.fan) K.fan(draw, f.w(x, y, z), [Math.cos(f.ry + ry), 0, -Math.sin(f.ry + ry)], 0.05, 0.3, -f.X(x, z) * 3, 0.016); else draw(f.p);
}
/** Rang de `n` spectateurs de x0 à x1, tournés vers +z local ; quelques places vides */
function row(K: ModelKit, f: Lean, x0: number, x1: number, y: number, z: number, n: number, cols: number[], seed: number, skip = 0.12, hats: number[] = []) {
  for (let i = 0; i < n; i++) if (H(i, seed) > skip) fan(K, f, x0 + ((x1 - x0) * i) / Math.max(1, n - 1), y, z, (H(i, seed + 3) - 0.5) * 0.3, cols[Math.floor(H(i, seed + 1) * cols.length)], H(i, seed + 2) > 0.74, hats.length && H(i, seed + 4) > 0.3 ? hats[Math.floor(H(i, seed + 5) * hats.length)] : -1);
}
/** Toile rayée en pans de `w` de large, penchée de `tilt`, son bord festonné devant */
function awning(f: Lean, n: number, w: number, d: number, y: number, tilt: number, a: number, b: number) {
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w, c = i % 2 ? b : a, g = new THREE.BoxGeometry(w, 0.008, d), ix = Array.from(g.index!.array); g.setIndex(ix.slice(12)); f.add(g.rotateX(tilt), x, y, 0, c); f.add(new THREE.CircleGeometry(w * 0.5, 5, PI, PI).scale(1, 0.6, 1), x, y - Math.sin(tilt) * d * 0.5, Math.cos(tilt) * d * 0.5 + 0.004, c); }
}

export function championsModel(p: Parts, age: number, K: ModelKit, bare = false, v = 0) {
  v = ((v % 3) + 3) % 3;
  if (age <= 2) age2(p, K, v, bare); else if (age === 3) age3(p, K, v, bare); else if (age === 4) age4(p, K, v, bare); else age5(p, K, v, bare);
}

/* ------------------------------------------- Moyen Âge : le champ de joute ------------------------------------------- */
function age2(p: Parts, K: ModelKit, v: number, bare: boolean) {
  const f = new Lean(p), WOOD = 0x9a6e4a, RED = 0xb8302a, BLUE = 0x2a4a9a, CREAM = 0xf2ead2, YEL = 0xf2c23a, A = [RED, 0x3a7a4a, 0x6a3a86][v], B = [CREAM, YEL, CREAM][v], cz = arenaBout(2).cz;
  ground(f, 0, cz, 1.12, 0.44, 0xd2b886, 31, -0.0035, 30, 7); ground(f, 0, 0.86, 1.3, 0.56, 0xb8a478, 33, -0.0045, 26, 4); cobbles(f, -0.26, 0.26, 0.44, 1.42, 4, 8, 0xb0a288, 35, 0.25);
  for (let k = 0; k < 14; k++) ground(f, -0.9 + H(k, 41) * 1.8, cz + (k % 2 ? 1 : -1) * (0.1 + H(k, 42) * 0.12), 0.04 + H(k, 43) * 0.05, 0.02, 0xb89c6c, 50 + k, -0.002, 6, 2);
  // la lice : sa barrière tendue de toile, une planche défoncée par le dernier tombé
  for (let i = 0; i < 10; i++) if (i !== 6) f.box(0.17, 0.09, 0.014, -0.765 + i * 0.17, 0.02, cz, i % 2 ? B : A); f.box(1.74, 0.016, 0.026, 0, 0.11, cz, DARK); for (let i = 0; i <= 5; i++) { const x = -0.85 + i * 0.34; f.shell('b', 0.024, 0.13, 0.024, x, 0, cz, DARK); f.ball(0.017, x, 0.14, cz, i % 2 ? B : YEL); }
  if (!bare) { champion(K, f, 2, 0, -0.4, 0, arenaBout(2).lanes[0], PI / 2); champion(K, f, 2, 1, 0.42, 0, arenaBout(2).lanes[1], -PI / 2); }
  grand(f, K, A, B, WOOD); for (const s of [-1, 1]) bench(f, K, s, s < 0 ? BLUE : RED, s < 0 ? YEL : CREAM, WOOD); gate(f, K, A, B);
  camp(f, K, BLUE, YEL, RED, CREAM); yard(f, K, WOOD, RED, BLUE); behind(f, K, WOOD);
  tufts(f, [[-1.42, 0.5], [1.4, 0.62], [-0.5, 1.4], [0.6, 1.42], [-1.4, -0.62], [1.42, -0.7], [-0.75, 0.42], [0.8, 0.4]]);
  if (K.far) far2(K.far(), A, B, WOOD);
}

/** La grande tribune : trois gradins, la toile rayée, la loge royale coiffée d'une couronne géante */
function grand(f0: Lean, K: ModelKit, A: number, B: number, WOOD: number) {
  const f = f0.sub(0, -1.025), COL = [0xb8302a, 0x2a4a9a, 0x3a7a4a, 0xf2ead2, 0x8a5a9a, 0xe8b83a, 0x7a5a3a, 0xc8783a];
  f.box(1.84, 0.08, 0.74, 0, 0, 0, WOOD); f.box(1.84, 0.08, 0.5, 0, 0.08, -0.12, dk(WOOD, 0.9)); f.box(1.84, 0.08, 0.26, 0, 0.16, -0.24, WOOD);
  for (let i = 0; i < 9; i++) { const x = -0.816 + i * 0.204; f.plate(0.196, 0.07, 0.006, x, 0.004, 0.373, i % 2 ? B : A); f.plate(0.05, 0.05, 0.005, x, 0.015, 0.378, [0xf2c23a, 0x2a4a9a, 0xb8302a][i % 3]); f.plate(0.014, 0.05, 0.003, x, 0.015, 0.382, i % 2 ? A : B); }
  for (const x of [-0.9, -0.46, 0.46, 0.9]) for (const z of [0.35, -0.36]) f.shell('tb', 0.022, z > 0 ? 0.5 : 0.62, 0.022, x, 0, z, DARK);
  for (const s of [-1, 1]) awning(up(f, 0.57).sub(s * 0.62, 0), 4, 0.155, 0.8, 0, 0.155, s > 0 ? A : B, s > 0 ? B : A);
  row(K, f, -0.84, -0.4, 0.085, 0.25, 5, COL, 11); row(K, f, 0.4, 0.84, 0.085, 0.25, 5, COL, 12); row(K, f, -0.84, -0.36, 0.165, 0.01, 5, COL, 13); row(K, f, 0.36, 0.84, 0.165, 0.01, 5, COL, 14); row(K, f, -0.84, 0.84, 0.245, -0.23, 10, COL, 15);
  // la loge : quatre colonnes dorées, le tapis, la couronne géante et son velours pour toit
  f.box(0.56, 0.02, 0.42, 0, 0.08, 0.13, 0x8a2440); for (const s of [-1, 1]) { for (const z of [0.33, -0.06]) f.wall(0.014, 0.014, 0.44, 6, s * 0.29, 0.1, z, GOLD); f.plate(0.1, 0.24, 0.006, s * 0.235, 0.28, 0.345, s < 0 ? 0x2a4a9a : 0xb8302a); f.add(new THREE.CircleGeometry(0.05, 3, PI / 2, PI * 2), s * 0.235, 0.27, 0.346, s < 0 ? 0x2a4a9a : 0xb8302a); f.plate(0.034, 0.1, 0.004, s * 0.235, 0.35, 0.351, 0xf2c23a); }
  const cy = 0.54, z = 0.13; f.cyl(0.33, 0.33, 0.012, 14, 0, cy - 0.012, z, 0x8a2440); f.wall(0.34, 0.33, 0.1, 14, 0, cy, z, GOLD); for (const y of [0.0, 0.085]) f.wall(0.35, 0.35, 0.014, 14, 0, cy + y, z, dk(GOLD, 0.8)); f.add(new THREE.SphereGeometry(0.31, 12, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1), 0, cy + 0.08, z, A === 0xb8302a ? 0x8a2440 : dk(A, 0.8));
  for (let k = 0; k < 10; k++) { const a = (k * PI) / 5, x = Math.sin(a) * 0.345, w = z + Math.cos(a) * 0.345; f.add(new THREE.ConeGeometry(0.055, 0.15, 4, 1, true).scale(1, 1, 0.35).rotateY(a), x, cy + 0.17, w, GOLD); f.ball(0.02, x, cy + 0.255, w, k % 2 ? 0xd8384a : 0x4a8ae0); f.sub(x, w, a).box(0.036, 0.036, 0.012, 0, cy + 0.03, 0.0, k % 2 ? 0x4a8ae0 : 0xd8384a); }
  f.ball(0.036, 0, cy + 0.29, z, GOLD); f.box(0.012, 0.07, 0.012, 0, cy + 0.31, z, GOLD); f.box(0.045, 0.012, 0.012, 0, cy + 0.345, z, GOLD);
  // le roi et sa cuisse de dinde, la reine qui se cache les yeux, le bouffon qui singe le roi, la princesse et son mouchoir
  for (const s of [-1, 1]) { f.box(0.09, 0.05, 0.07, s * 0.09, 0.1, 0.07, 0x7a4a2a); f.box(0.09, 0.15, 0.016, s * 0.09, 0.15, 0.03, 0x7a4a2a); f.ball(0.014, s * 0.09, 0.31, 0.03, GOLD); }
  { const g = folk(K, f, -0.09, 0.075, 0, 0x2a3a8a, { y: 0.15, sit: true, legs: 0x5a2a3a, beard: [0x8a5a30, 0.035], L: [-0.05, 0.2, 0.05], R: [0.05, 0.28, 0.05], work: { s: 1, amp: 0.4, freq: 0.7, axis: [1, 0, 0], tool: (h, w) => { h.tube([w[0], w[1], w[2]], [w[0], w[1] + 0.03, w[2] + 0.02], 0.005, 0xf0e8d0, false, 4); h.ball(0.02, w[0], w[1] + 0.045, w[2] + 0.03, 0xa8582a, false, 1, 1.3, 1); } } }); g.wall(0.024, 0.02, 0.022, 6, 0, 0.268, 0, GOLD); }
  { const g = folk(K, f, 0.09, 0.075, 0, 0xa83a6a, { y: 0.15, sit: true, skirt: 0xa83a6a, hair: 0xd8b060, long: true, L: [-0.014, 0.252, 0.024], R: [0.014, 0.252, 0.024] }); g.wall(0.022, 0.018, 0.02, 6, 0, 0.268, 0, GOLD); }
  { const g = folk(K, f, -0.2, 0.25, 0.5, 0xb8302a, { y: 0.1, legs: 0x3a7a4a, L: [-0.05, 0.2, 0.02], R: [0.05, 0.27, 0.03] }); for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.014, 0.06, 4).rotateZ(-s * 1.1), s * 0.03, 0.305, 0, s < 0 ? 0xf2c23a : 0x3a7a4a); g.ball(0.008, s * 0.058, 0.292, 0, GOLD); } }
  { const g = folk(K, f, 0.19, 0.27, -0.2, 0xf0a0c0, { y: 0.1, skirt: 0xf0a0c0, hair: 0xe8c86a, long: true, L: [-0.04, 0.2, 0.03], R: [0.06, 0.26, 0.05], work: { s: 1, amp: 0.6, freq: 1.1, axis: [0, 0, 1], tool: (h, w) => h.box(0.036, 0.04, 0.004, w[0] + 0.012, w[1] - 0.03, w[2] + 0.006, WHITE) } }); g.add(new THREE.ConeGeometry(0.022, 0.09, 6, 1, true), 0, 0.33, -0.006, 0xd87aa0, false, 0, -0.3); }
  hound(f, 0.0, 0.28, 0.3, 0xe0d0b0, 0.1); for (const x of [-0.9, -0.46, 0.46, 0.9]) lantern(f, x, 0.4, 0.46, 0.36);
  for (const x of [-0.46, 0.46]) { f.tube([x, 0.5, 0.36], [x, 0.86, 0.36], 0.006, DARK, false, 4); f.box(0.15, 0.085, 0.005, x + 0.078, 0.77, 0.36, x < 0 ? TEAM_FLAG : A); }
}

/** Lanterne au bout d'une potence, devant la toile (en dessous, on ne la verrait pas de haut) ; le poteau est en `z0` */
function lantern(f: Lean, x: number, y: number, z: number, z0: number) { f.shell('', 0.044, 0.056, 0.044, x, y, z, LIT, true); f.shell('b', 0.054, 0.012, 0.054, x, y + 0.056, z, IRON); f.shell('fd', 0.01, 0.01, z - z0 + 0.01, x, y + 0.075, (z + z0) / 2, IRON); }
/** Tribune de côté, celle d'un camp : ses supporters, le ventre peint, la main géante de bois, le tambour */
function bench(f0: Lean, K: ModelKit, s: number, c: number, d: number, WOOD: number) {
  const f = f0.sub(s * 1.24, -0.12, (-s * PI) / 2);
  f.box(0.84, 0.07, 0.36, 0, 0, 0, WOOD); f.box(0.84, 0.07, 0.18, 0, 0.07, -0.09, dk(WOOD, 0.9)); f.plate(0.84, 0.058, 0.006, 0, 0.004, 0.18, c); for (let k = 0; k < 5; k++) f.add(new THREE.CircleGeometry(0.03, 3, PI / 2, PI * 2).rotateZ(PI), -0.34 + k * 0.17, 0.036, 0.188, d);
  for (const x of [-0.4, 0.4]) for (const z of [0.165, -0.165]) f.shell('tb', 0.02, z > 0 ? 0.4 : 0.48, 0.02, x, 0, z, DARK); awning(up(f, 0.45), 6, 0.146, 0.4, 0, 0.2, c, d);
  for (const x of [-0.4, 0.4]) lantern(f, x, 0.29, 0.27, 0.175); const cols = [c, d, c, dk(c, 1.25)]; row(K, f, -0.33, 0.33, 0.145, -0.09, 6, cols, 30 + s, 0); for (const x of [-0.33, 0.02, 0.33]) fan(K, f, x, 0.075, 0.09, 0, cols[Math.round(x * 3 + 1)], x > 0);
  // au premier rang : le torse nu au ventre peint et la main géante de bois
  { const g = folk(K, f, -0.16, 0.12, 0, 0xe8b894, { y: 0.07, legs: 0x5a4a3a, bald: true, L: [-0.065, 0.25, 0.02], R: [0.065, 0.25, 0.02] }); g.ball(0.036, 0, 0.165, 0.012, 0xe8b894, false, 1.05, 0.95, 0.9); g.plate(0.024, 0.036, 0.003, 0, 0.15, 0.043, c); g.plate(0.036, 0.01, 0.003, 0, 0.163, 0.044, c); }
  folk(K, f, 0.18, 0.12, 0, d, { y: 0.07, legs: 0x4a4038, hat: 'cone', hatColor: c, L: [-0.05, 0.17, 0.03], R: [0.05, 0.25, 0.02], work: { s: 1, amp: 0.45, freq: 1.2, phase: s, axis: [0, 0, 1], tool: (h, w) => { h.box(0.07, 0.07, 0.014, w[0], w[1] + 0.01, w[2], c); h.box(0.02, 0.075, 0.014, w[0] - 0.02, w[1] + 0.08, w[2], c); h.box(0.026, 0.02, 0.014, w[0] + 0.044, w[1] + 0.03, w[2], c); h.plate(0.03, 0.03, 0.003, w[0], w[1] + 0.03, w[2] + 0.008, d); } } });
  { const g = f.sub(0.49, 0.1, -0.5); folk(K, g, 0, 0, 0, d, { legs: c, L: [-0.05, 0.13, 0.05], R: [0.05, 0.15, 0.05], work: { s: 1, amp: 0.5, freq: 1.6, axis: [1, 0, 0], tool: (h, w) => h.tube(w, [w[0] - 0.02, w[1] - 0.02, w[2] + 0.06], 0.005, 0xf0e4c8, false, 4) } }); g.cup(0.05, 0.05, 0.05, 8, 0, 0.06, 0.1, c); for (const y of [0.06, 0.102]) g.wall(0.052, 0.052, 0.008, 8, 0, y, 0.1, d); g.add(new THREE.CircleGeometry(0.046, 8).rotateX(-PI / 2), 0, 0.111, 0.1, 0xf0e4c8); }
}

/** L'entrée : deux lances géantes croisées, l'écu du village à leur croisée, les palissades, les deux trompettes */
function gate(f: Lean, K: ModelKit, A: number, B: number) {
  const z = 0.56;
  for (const s of [-1, 1]) {
    const a: V3 = [s * 0.36, 0, z + s * 0.012], b: V3 = [-s * 0.34, 1.0, z + s * 0.012], at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2]], ang = Math.atan2(-(b[0] - a[0]), 1);
    for (let k = 0; k < 8; k++) f.tube(at(k / 8), at((k + 1) / 8), 0.026 - k * 0.0016, k % 2 ? B : A, false, 6); f.add(new THREE.CylinderGeometry(0.075, 0.03, 0.07, 8, 1, true).rotateZ(ang), ...at(0.16), 0xb8bec6); f.add(new THREE.CylinderGeometry(0.03, 0.075, 0.02, 8).rotateZ(ang), ...at(0.2), 0x9aa2ac); f.add(new THREE.ConeGeometry(0.026, 0.09, 6).rotateZ(ang), ...at(1.04), 0xd8dce2);
    { const q = at(0.9); f.box(0.17, 0.07, 0.005, q[0] - s * 0.1, q[1] - 0.05, q[2], s < 0 ? 0x2a4a9a : 0xb8302a, false, 0); f.add(new THREE.CircleGeometry(0.04, 3), q[0] - s * 0.2, q[1] - 0.015, q[2] + 0.003, s < 0 ? 0x2a4a9a : 0xb8302a, false, s > 0 ? PI : 0); }
    // l'estrade du trompette, la bannière à son instrument
    f.box(0.13, 0.11, 0.13, s * 0.52, 0, 0.56, 0x8a6040); f.plate(0.13, 0.08, 0.005, s * 0.52, 0.015, 0.626, s < 0 ? 0x2a4a9a : 0xb8302a);
    folk(K, f, s * 0.52, 0.56, s * 0.15, s < 0 ? 0x2a4a9a : 0xb8302a, { y: 0.11, legs: s < 0 ? 0xf2c23a : 0xf2ead2, hat: 'cap', hatColor: s < 0 ? 0xf2c23a : 0xf2ead2, L: [-0.02, 0.26, 0.05], R: [0.016, 0.265, 0.07], work: { s: 1, amp: 0.12, freq: 0.6, phase: s, axis: [1, 0, 0], tool: (h) => { h.tube([0, 0.268, 0.02], [0, 0.29, 0.19], 0.0055, GOLD, false, 4); h.add(new THREE.ConeGeometry(0.022, 0.04, 6, 1, true).rotateX(-PI / 2), 0, 0.293, 0.2, GOLD); h.box(0.004, 0.075, 0.07, 0, 0.205, 0.12, s < 0 ? 0xf2c23a : 0xf2ead2); } } });
    rails(f, s * 0.62, 0.52, s * 1.2, 0.46, 0x8a6040, 4, 0.17, [0.06, 0.13], 0.022);
  }
  f.box(0.15, 0.15, 0.03, 0, 0.44, z, DARK); f.plate(0.13, 0.13, 0.006, 0, 0.45, z + 0.016, TEAM_EMBLEM); f.shell('f', 0.13, 0.13, 0.006, 0, 0.45, z - 0.018, TEAM_EMBLEM);
  for (const s of [-1, 1]) { f.shell('tb', 0.016, 0.28, 0.016, s * 0.2, 0, 0.66, DARK); f.cup(0.022, 0.012, 0.03, 6, s * 0.2, 0.28, 0.66, IRON); flames(f, s * 0.2, 0.305, 0.66, 0.4, 2, 3 + s); }
}

/** Pavillon rond d'un jouteur : la toile rayée, la porte, la boule dorée */
function tent(f: Lean, x: number, z: number, r: number, h: number, a: number, b: number, door: number) {
  const n = 10, d = (2 * PI) / n;
  for (let k = 0; k < n; k++) { const c = k % 2 ? a : b; f.add(new THREE.CylinderGeometry(r, r, h, 1, 1, true, k * d, d).translate(0, h / 2, 0), x, 0, z, c); f.add(new THREE.ConeGeometry(r * 1.13, h * 1.05, 1, 1, true, k * d, d).translate(0, h * 0.525, 0), x, h, z, k % 2 ? b : a); f.sub(x + Math.sin((k + 0.5) * d) * r * 1.08, z + Math.cos((k + 0.5) * d) * r * 1.08, (k + 0.5) * d).add(new THREE.CircleGeometry(r * 0.33, 4, PI, PI).scale(1, 0.55, 1), 0, h + 0.004, 0, c); }
  const g = f.sub(x, z, door); g.add(new THREE.CircleGeometry(r * 0.42, 3, PI / 2, PI * 2).scale(1, 1.5, 1), 0, h * 0.45, r * 1.0, 0x3a2a20); g.ball(0.018, 0, h * 2.08, 0, GOLD); g.tube([0, h * 2.05, 0], [0, h * 2.05 + 0.13, 0], 0.004, DARK, false, 3); g.box(0.11, 0.045, 0.004, 0.056, h * 2.05 + 0.08, 0, a);
}

/** Les pavillons des deux jouteurs : celui dont le heaume est coincé, celui que le forgeron redresse sans le déshabiller */
function camp(f: Lean, K: ModelKit, BLUE: number, YEL: number, RED: number, CREAM: number) {
  const MAIL = 0xaeb4bc;
  tent(f, -1.18, 1.12, 0.2, 0.18, BLUE, YEL, 0.7); tent(f, 1.18, 1.12, 0.2, 0.18, RED, CREAM, -0.7);
  // à gauche, le chevalier au heaume coincé : un écuyer tire la tête, l'autre tient les pieds
  { const g = f.sub(-0.78, 1.0, 0.25), y = 0.09; g.box(0.075, 0.05, 0.12, 0, y, 0, MAIL, false, 0, PI / 2); g.box(0.05, 0.052, 0.074, 0.0, y - 0.001, 0, BLUE); g.box(0.09, 0.03, 0.02, -0.1, y + 0.01, 0.018, MAIL); g.box(0.09, 0.03, 0.02, -0.1, y + 0.01, -0.018, MAIL); g.add(new THREE.CylinderGeometry(0.03, 0.034, 0.07, 7).rotateZ(-PI / 2), 0.1, y + 0.025, 0, 0xc8ced6); g.box(0.006, 0.012, 0.05, 0.118, y + 0.03, 0, INK); g.add(new THREE.ConeGeometry(0.014, 0.06, 4).rotateZ(-PI / 2), 0.165, y + 0.025, 0, YEL); g.tube([0.0, y + 0.04, 0.03], [0.05, y + 0.1, 0.09], 0.011, MAIL, false, 4);
    folk(K, g, 0.235, 0, -PI / 2, 0x6a8a4a, { legs: 0x7a3a3a, step: 0.05, L: [-0.028, 0.115, 0.075], R: [0.028, 0.115, 0.075], hair: 0xc8602a }); folk(K, g, -0.215, 0, PI / 2, 0xd8a03a, { legs: 0x3a5a9a, step: -0.05, L: [-0.02, 0.1, 0.07], R: [0.02, 0.1, 0.07] }); }
  // à droite, le forgeron cabosse l'armure pendant que le chevalier la porte encore ; l'enclume, le brasero
  { const g = f.sub(0.82, 0.94, -0.35); g.cup(0.036, 0.04, 0.06, 6, 0, 0, 0, 0x7a5636); g.box(0.08, 0.02, 0.036, 0, 0.06, 0, IRON); g.add(new THREE.ConeGeometry(0.014, 0.04, 4).rotateZ(-PI / 2), 0.058, 0.072, 0, IRON);
    { const k = g.sub(-0.09, 0, 0); for (const s of [-1, 1]) k.shell('tb', 0.024, 0.07, 0.026, s * 0.016, 0, 0, MAIL); k.add(new THREE.BoxGeometry(0.06, 0.08, 0.044), 0.012, 0.1, 0, MAIL, false, -0.6); k.box(0.05, 0.02, 0.05, 0.02, 0.085, 0, RED, false, -0.6); k.add(new THREE.CylinderGeometry(0.026, 0.03, 0.05, 7).rotateZ(-1.2), 0.07, 0.135, 0, 0xc8ced6); k.box(0.036, 0.007, 0.05, 0.077, 0.132, 0, INK, false, -1.2); k.tube([0.02, 0.13, 0.02], [0.085, 0.09, 0.03], 0.01, MAIL, false, 4); }
    folk(K, g, 0.02, -0.12, 0.1, 0x8a5a3a, { legs: 0x4a4038, apron: 0x5a4030, bald: true, beard: [0x2a2a2e, 0.03], L: [-0.05, 0.11, 0.06], R: [0.03, 0.2, 0.06], work: { s: 1, amp: 0.7, freq: 1.3, axis: [1, 0, 0], tool: (h, w) => { h.tube(w, [w[0] - 0.02, w[1] + 0.03, w[2] + 0.07], 0.005, C.wood, false, 4); h.box(0.03, 0.03, 0.05, w[0] - 0.022, w[1] + 0.018, w[2] + 0.07, IRON); } } });
    g.cup(0.04, 0.026, 0.04, 7, 0.17, 0.05, -0.02, IRON); for (const a of [0, 2.1, 4.2]) g.tube([0.17 + Math.cos(a) * 0.036, 0, -0.02 + Math.sin(a) * 0.036], [0.17 + Math.cos(a) * 0.02, 0.055, -0.02 + Math.sin(a) * 0.02], 0.005, IRON, false, 3); flames(g, 0.17, 0.08, -0.02, 0.45, 3, 5); K.smoke(...g.w(0.17, 0.2, -0.02), 0); }
  // les râteliers de lances
  for (const s of [-1, 1]) { const g = f.sub(s * 1.33, 0.72, -s * 0.2), c = s < 0 ? BLUE : RED, d = s < 0 ? YEL : CREAM; for (const x of [-0.07, 0.07]) g.shell('tb', 0.014, 0.16, 0.014, x, 0, 0, DARK); g.box(0.17, 0.014, 0.02, 0, 0.15, 0, DARK); for (let k = 0; k < 3; k++) { const x = -0.05 + k * 0.05; g.tube([x, 0, 0.05], [x, 0.4, -0.03], 0.0055, k % 2 ? d : c, false, 4); g.wall(0.006, 0.02, 0.02, 5, x, 0.07, 0.036, 0xb8bec6); } }
}

/** Le pré : la quintaine qui a mis l'écuyer à terre, la joute des petits à dos de cochon et de chien, le sanglier à la broche */
function yard(f: Lean, K: ModelKit, WOOD: number, RED: number, BLUE: number) {
  // la quintaine tourne, le sac au bout du bras ; l'écuyer voit des étoiles, son cheval de bois a perdu une roue
  { const g = f.sub(-0.42, 0.95, 0); g.cup(0.03, 0.04, 0.03, 6, 0, 0, 0, DARK); g.wall(0.012, 0.014, 0.23, 5, 0, 0.02, 0, DARK); const pv = g.w(0, 0.25, 0), t = g.on(K.turn(pv, [0, 1, 0], 0.55), pv); t.box(0.34, 0.018, 0.02, 0, 0.245, 0, WOOD); t.box(0.055, 0.1, 0.045, 0, 0.25, 0, 0xc8a870); t.ball(0.026, 0, 0.375, 0, 0xd8b880); t.cone(0.03, 0.04, 6, 0, 0.39, 0, 0xb8bec6); t.box(0.08, 0.1, 0.012, 0.15, 0.2, 0.012, RED); t.box(0.02, 0.1, 0.014, 0.15, 0.2, 0.012, WHITE); t.tube([-0.16, 0.245, 0], [-0.16, 0.17, 0], 0.003, ROPE, false, 3); t.ball(0.034, -0.16, 0.14, 0, 0xc8a870, false, 1, 1.25, 1);
    const e = f.sub(-0.24, 1.12, 0.9); e.box(0.055, 0.034, 0.075, 0, 0.004, 0, 0x4a7a7a); e.box(0.032, 0.032, 0.032, 0, 0.006, 0.054, SKIN[0]); e.box(0.034, 0.034, 0.012, 0, 0.006, 0.074, 0xd8b060); for (const s of [-1, 1]) { e.tube([s * 0.014, 0.02, -0.036], [s * 0.03, 0.06, -0.08], 0.011, 0x7a3a3a, false, 4); e.tube([s * 0.03, 0.02, 0.03], [s * 0.08, 0.008, 0.05], 0.01, SKIN[0], false, 4); }
    for (let k = 0; k < 4; k++) { const a = k * 1.57; e.add(new THREE.OctahedronGeometry(0.011, 0), Math.cos(a) * 0.045, 0.085, 0.06 + Math.sin(a) * 0.03, 0xffe05a, true); } }
  // les deux petits en tournoi, cuillères de bois et marmites sur la tête
  { const g = f.sub(0.42, 1.12, 0.12), pig = 0xeaa8a0, kid = (x: number, ry: number, y: number, c: number) => { const k = folk(K, up(g, y).sub(x, 0, ry, 0.72), 0, 0, 0, c, { y: 0, sit: true, legs: 0x5a4a3a, bald: true, L: [-0.045, 0.08, 0.03], R: [0.045, 0.085, 0.03], work: { s: 1, amp: 0.2, freq: 1.5, phase: x * 9, axis: [1, 0, 0], tool: (h, w) => { h.tube([w[0], w[1], w[2] - 0.05], [w[0] - 0.02, w[1] + 0.02, w[2] + 0.17], 0.006, 0xd8b888, false, 4); h.ball(0.02, w[0] - 0.022, w[1] + 0.022, w[2] + 0.18, 0xd8b888, false, 0.8, 0.5, 1.2); } } }); k.cup(0.028, 0.024, 0.03, 7, 0, 0.112, 0, IRON); };
    { const a = g.sub(-0.13, 0, PI / 2); a.ball(0.045, 0, 0.066, 0, pig, false, 0.85, 0.8, 1.35); a.box(0.044, 0.04, 0.04, 0, 0.056, 0.06, pig); a.box(0.024, 0.02, 0.014, 0, 0.062, 0.082, dk(pig, 0.85)); for (const s of [-1, 1]) { a.add(new THREE.ConeGeometry(0.011, 0.02, 3), s * 0.016, 0.104, 0.058, dk(pig, 0.85)); for (const z of [-0.036, 0.032]) a.shell('tb', 0.014, 0.04, 0.014, s * 0.02, 0, z, dk(pig, 0.9)); } a.tube([0, 0.075, -0.055], [0.012, 0.095, -0.07], 0.004, pig, false, 3); }
    kid(-0.13, PI / 2, 0.095, BLUE); hound(g, 0.13, 0.02, PI, 0xb8885a); kid(0.145, -PI / 2, 0.08, RED); }
  // la broche : le sanglier, le cuisinier qui tourne, le gros client déjà attablé sur un tonneau
  { const g = f.sub(0.62, 0.68, 0); for (const s of [-1, 1]) for (const d of [-1, 1]) g.tube([s * 0.11, 0, d * 0.03], [s * 0.11, 0.13, -d * 0.01], 0.006, DARK, false, 3); g.tube([-0.15, 0.115, 0], [0.13, 0.115, 0], 0.005, IRON, false, 4); g.ball(0.04, 0, 0.115, 0, 0x9a5228, false, 1.6, 0.9, 0.9); g.ball(0.026, 0.068, 0.118, 0, 0x8a4622); g.ball(0.01, 0.094, 0.11, 0, 0xd8384a); for (const [x, z] of [[-0.03, 0.02], [0.03, 0.02], [-0.03, -0.02], [0.03, -0.02]]) g.tube([x, 0.1, z], [x * 1.4, 0.07, z * 1.2], 0.006, 0x8a4622, false, 3); flames(g, 0, 0, 0, 0.32, 3, 7); K.smoke(...g.w(0, 0.18, 0), 3); }
  // l'arbre aux écus, ceux des battus la tête en bas
  { const g = f.sub(-0.86, 0.68, 0.2); limb(g, [0, 0, 0], [0.01, 0.3, 0], 0.024, 0.014, 0x7a5636, 5); for (const [a, b] of [[[0.004, 0.17, 0], [0.12, 0.28, 0]], [[0.006, 0.2, 0], [-0.11, 0.31, 0]]] as [V3, V3][]) limb(g, a, b, 0.012, 0.007, 0x7a5636, 4); for (const [x, y, c, d, u] of [[0.1, 0.17, BLUE, 0xf2c23a, 1], [-0.1, 0.2, 0x3a7a4a, WHITE, -1], [0.012, 0.09, RED, WHITE, 1], [0.02, 0.24, 0x8a5a9a, 0xf2c23a, -1]]) { g.add(new THREE.CircleGeometry(0.042, 5, u > 0 ? PI / 2 : -PI / 2, PI * 2).scale(0.85, 1.1, 1), x, y, 0.024, c); g.plate(0.014, 0.07, 0.003, x, y - 0.035, 0.026, d); if (u < 0) for (const s of [-1, 1]) g.plate(0.085, 0.008, 0.003, x, y - 0.004, 0.03, INK, false, s * 0.7); } }
}

/** Derrière la tribune : le voleur qui pêche les bourses, celui qui regarde par un trou, la cabane au cœur et sa file */
function behind(f: Lean, K: ModelKit, WOOD: number) {
  for (let k = 0; k < 15; k++) f.shell('tbf', 0.118, 0.27, 0.01, -0.854 + k * 0.122, 0, -1.402, dk(WOOD, 0.8 + H(k, 61) * 0.25)); f.shell('f', 1.84, 0.02, 0.016, 0, 0.22, -1.41, DARK);
  { const g = folk(K, f, 0.42, -1.435, 0.1, 0x3a3a40, { legs: 0x2a2a2e, hat: 'cone', hatColor: 0x2a2a2e, L: [-0.03, 0.13, 0.03], R: [0.045, 0.19, 0.02], work: { s: 1, amp: 0.18, freq: 0.5, axis: [1, 0, 0], tool: (h, w) => { h.tube(w, [w[0] + 0.02, w[1] + 0.13, w[2] + 0.12], 0.004, C.wood, false, 3); } } }); g.ball(0.018, -0.07, 0.02, 0.02, 0xb8443a); g.ball(0.018, -0.095, 0.02, 0.0, 0x3a7a4a); }
  { const g = f.sub(-0.32, -1.434, 0); g.box(0.09, 0.05, 0.05, 0, 0, 0, 0x7a5636); folk(K, g, 0, 0, 0, 0xc87a5a, { y: 0.05, legs: 0x4a4038, L: [-0.04, 0.2, 0.03], R: [0.04, 0.2, 0.03] }); }
  { const g = f.sub(-1.2, -1.02, PI * 0.75); g.box(0.15, 0.27, 0.14, 0, 0, 0, WOOD); g.shell('b', 0.19, 0.014, 0.19, 0, 0.275, 0, 0x7a5636, false, 0.14); g.plate(0.1, 0.21, 0.006, 0, 0.01, 0.07, dk(WOOD, 0.8)); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.012, 6), s * 0.009, 0.178, 0.078, INK); g.add(new THREE.CircleGeometry(0.019, 3, -PI / 2, PI * 2), 0, 0.168, 0.0785, INK);
    { const k = g.sub(0.0, 0.17, PI); folk(K, k, 0, 0, 0, 0x8a5a9a, { legs: 0x4a4038, L: [-0.01, 0.075, 0.03], R: [0.01, 0.075, 0.03] }); folk(K, k, 0.02, -0.12, 0, 0xaeb4bc, { legs: 0xaeb4bc, hat: 'helmet', hatColor: 0xc8ced6, L: [-0.01, 0.075, 0.03], R: [0.01, 0.075, 0.03] }); } }
  for (const [x, z] of [[1.12, -1.2], [1.23, -1.14]]) { f.cup(0.05, 0.046, 0.1, 7, x, 0, z, 0x9a6a44); for (const y of [0.014, 0.08]) f.wall(0.0525, 0.0525, 0.007, 7, x, y, z, IRON); }
  { const g = folk(K, f, 1.2, -0.98, 0.6, 0x9a4a30, { y: 0.012, sit: true, legs: 0x4a4038, beard: [0x8a5a30, 0.05, 0.036], bald: true, L: [-0.05, 0.08, 0.04], R: [0.04, 0.12, 0.05] }); g.cup(0.016, 0.014, 0.03, 6, 0.04, 0.12, 0.055, 0x8a6a4a); }
}

function far2(q: Parts, A: number, B: number, WOOD: number) {
  const f = new Lean(q), cz = arenaBout(2).cz, pop = [0xb8302a, 0x2a4a9a, 0x3a7a4a, 0xf2ead2, 0x8a5a9a, 0xe8b83a];
  ground(f, 0, cz, 1.12, 0.44, 0xd2b886, 31, -0.0025, 14, 7); ground(f, 0, 0.86, 1.3, 0.56, 0xb8a478, 33, -0.0035, 12, 4); for (let i = 0; i < 5; i++) f.box(0.34, 0.11, 0.02, -0.68 + i * 0.34, 0.01, cz, i % 2 ? B : A);
  const g = f.sub(0, -1.03); g.box(1.84, 0.08, 0.74, 0, 0, 0, WOOD); g.box(1.84, 0.08, 0.5, 0, 0.08, -0.12, WOOD); g.box(1.84, 0.08, 0.26, 0, 0.16, -0.24, WOOD); g.plate(1.84, 0.07, 0.006, 0, 0.004, 0.373, A); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.add(new THREE.BoxGeometry(0.155, 0.01, 0.8).rotateX(0.155), s * 0.62 + (k - 1.5) * 0.155, 0.57, 0, (k + (s > 0 ? 0 : 1)) % 2 ? B : A);
  for (let k = 0; k < 9; k++) g.box(0.12, 0.08, 0.04, -0.8 + k * 0.2, 0.24, -0.23, pop[k % 6]); for (const x of [-0.75, -0.5, 0.5, 0.75]) g.box(0.12, 0.08, 0.04, x, 0.09, 0.25, pop[Math.round(x * 4 + 3) % 6]);
  g.cyl(0.35, 0.33, 0.12, 10, 0, 0.54, 0.13, GOLD); g.add(new THREE.SphereGeometry(0.31, 8, 2, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1), 0, 0.62, 0.13, 0x8a2440); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; g.add(new THREE.ConeGeometry(0.06, 0.16, 3), Math.sin(a) * 0.34, 0.72, 0.13 + Math.cos(a) * 0.34, GOLD); } for (const s of [-1, 1]) g.box(0.03, 0.44, 0.03, s * 0.29, 0.1, 0.33, GOLD); blob(g, -0.09, 0.075, 0.12, 0x2a3a8a); blob(g, 0.09, 0.075, 0.12, 0xa83a6a);
  for (const s of [-1, 1]) { const b = f.sub(s * 1.25, -0.12, (-s * PI) / 2), c = s < 0 ? 0x2a4a9a : 0xb8302a, d = s < 0 ? 0xf2c23a : 0xf2ead2; b.box(0.84, 0.1, 0.36, 0, 0, 0, WOOD); for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(0.146, 0.01, 0.4).rotateX(0.2), (k - 2.5) * 0.146, 0.45, 0, k % 2 ? d : c); for (const x of [-0.4, 0.4]) b.box(0.02, 0.45, 0.02, x, 0, 0.16, DARK); for (let k = 0; k < 4; k++) b.box(0.1, 0.09, 0.04, -0.3 + k * 0.2, 0.13, -0.05, k % 2 ? d : c);
    limb(f, [s * 0.36, 0, 0.56], [-s * 0.36, 1.04, 0.56], 0.028, 0.012, s > 0 ? A : B, 5); f.box(0.17, 0.07, 0.01, -s * 0.38, 0.85, 0.56, s < 0 ? 0x2a4a9a : 0xb8302a); f.box(0.13, 0.11, 0.13, s * 0.52, 0, 0.56, 0x8a6040); blob(f, s * 0.52, 0.56, 0.13, c); f.box(0.6, 0.02, 0.02, s * 0.9, 0.12, 0.49, WOOD);
    f.cup(0.2, 0.2, 0.18, 7, s * 1.18, 0, 1.12, c); f.cone(0.226, 0.19, 7, s * 1.18, 0.18, 1.12, d); }
  f.box(0.14, 0.14, 0.03, 0, 0.44, 0.56, TEAM_EMBLEM); [[-0.78, 1.0, 0xaeb4bc], [-0.55, 0.95, 0x6a8a4a], [0.73, 0.94, 0xaeb4bc], [0.84, 0.84, 0x8a5a3a], [0.3, 1.12, 0x2a4a9a], [0.55, 1.12, 0xb8302a]].forEach(([x, z, c]) => blob(f, x, z, 0.04, c)); f.box(0.13, 0.08, 0.07, 0.62, 0.08, 0.68, 0x9a5228); f.box(0.16, 0.27, 0.15, -1.2, 0, -1.02, WOOD);
}

/* ------------------------------------------- Âge industriel : l'arène de lutte ------------------------------------------- */
/** Colosse de plâtre peint, haut de `h`, en maillot rayé, les bras au ciel : la moustache, le crâne qui luit, les bottines */
function colossus(f0: Lean, x: number, z: number, h: number, ry: number, c: number, d: number, bald: boolean) {
  const f = f0.sub(x, z, ry, h), SK = 0xe8bc98;
  f.box(0.42, 0.05, 0.3, 0, 0, 0, 0xc8bca8); for (const s of [-1, 1]) { limb(f, [s * 0.12, 0.05, 0.02], [s * 0.08, 0.3, 0], 0.052, 0.07, SK, 7); f.wall(0.058, 0.056, 0.07, 7, s * 0.118, 0.05, 0.018, 0x3a2a24); f.box(0.09, 0.03, 0.13, s * 0.122, 0.05, 0.05, 0x3a2a24); }
  // le maillot : des anneaux de deux couleurs, évasés vers les épaules
  for (let k = 0; k < 6; k++) { const r = (t: number) => 0.125 + t * t * 0.05; f.add(new THREE.CylinderGeometry(r((k + 1) / 6), r(k / 6), 0.056, 9, 1, true).scale(1, 1, 0.72), 0, 0.31 + k * 0.056, 0, k % 2 ? d : c); } f.add(new THREE.CylinderGeometry(0.125, 0.09, 0.05, 9, 1, true).scale(1, 1, 0.72), 0, 0.275, 0, c); f.add(new THREE.ConeGeometry(0.175, 0.06, 9, 1, true).scale(1, 1, 0.72), 0, 0.645, 0, SK);
  f.ball(0.075, 0, 0.72, 0.02, SK, false, 0.9, 1.05, 0.95, 1); for (const s of [-1, 1]) { f.box(0.018, 0.022, 0.012, s * 0.028, 0.73, 0.083, INK); f.box(0.04, 0.012, 0.014, s * 0.03, 0.765, 0.08, 0x3a2418, false, -s * 0.25); f.add(new THREE.ConeGeometry(0.02, 0.085, 4).rotateZ(-s * 1.35), s * 0.04, 0.7, 0.09, 0x3a2418); f.ball(0.02, s * 0.07, 0.725, 0.01, SK); } f.ball(0.017, 0, 0.72, 0.098, 0xe0a080); if (!bald) f.ball(0.07, 0, 0.765, -0.005, 0x3a2418, false, 0.98, 0.6, 1);
  for (const s of [-1, 1]) { limb(f, [s * 0.15, 0.6, 0], [s * 0.25, 0.76, 0.02], 0.055, 0.046, SK, 7); f.ball(0.056, s * 0.2, 0.7, 0.012, SK); limb(f, [s * 0.25, 0.75, 0.02], [s * 0.2, 0.96, 0.03], 0.046, 0.034, SK, 7); f.box(0.07, 0.06, 0.075, s * 0.2, 0.945, 0.03, SK); }
}
/** Haltère de fonte dans la main : deux boules et sa barre, le long de x */
function dumbbell(f: Lean, x: number, y: number, z: number, L: number, r: number) { f.tube([x - L / 2, y, z], [x + L / 2, y, z], r * 0.2, IRON, false, 4); for (const s of [-1, 1]) f.ball(r, x + (s * L) / 2, y, z, INK, false, 1, 1, 1); }
/** Maillot de lutteur qui sèche, large de `s` */
function leotard(f: Lean, x: number, y: number, z: number, s: number, c: number, d: number) { for (let k = 0; k < 4; k++) f.box(s * (k > 2 ? 0.5 : 1), s * 0.3, 0.005, x, y - s * 0.3 * (k + 1), z, k % 2 ? d : c); }

function age3(p: Parts, K: ModelKit, v: number, bare: boolean) {
  const f = new Lean(p), b = arenaBout(3), rz = b.cz, FL = b.y - 0.012, BRICK = [0xa5523a, 0x9a5c4a, 0xb0683e][v], DBR = dk(BRICK, 0.76), STONE = 0xd0c4b0, FER = [0x2f4a3c, 0x2c3e5a, 0x4a2c30][v], C1 = [0xc8302a, 0x2a4a9a, 0x3a7a4a][v], C2 = 0xf2ead2, WOOD = 0x8a6040;
  const X = 1.24, Z0 = -1.24, Z1 = 0.8, D = Z1 - Z0, zc = (Z0 + Z1) / 2, W = 0.4, R = X - 0.02, ky = 0.44;
  ground(f, 0, 1.1, 1.42, 0.35, 0xb0a898, 71, -0.004, 22, 7); cobbles(f, -1.36, 1.36, 0.84, 1.42, 17, 5, 0x9a9488, 73, 0.3); f.add(new THREE.PlaneGeometry(2 * X - 0.06, D - 0.06).rotateX(-PI / 2), 0, 0.002, zc, 0x8a6e52);
  // la halle de brique : pilastres, socle et corniche de pierre, baies cintrées ; la façade reste basse, on voit le ring par-dessus
  for (const s of [-1, 1]) {
    f.box(0.05, W, D, s * (X - 0.025), 0, zc, BRICK); f.box(0.065, 0.04, D + 0.02, s * (X - 0.022), W - 0.02, zc, STONE); const g = f.sub(s * X, zc, (s * PI) / 2);
    for (let i = 0; i < 8; i++) g.plate(0.05, W - 0.02, 0.02, -D / 2 + 0.05 + (i * (D - 0.1)) / 7, 0, 0.01, DBR); for (let i = 0; i < 7; i++) { const x = -D / 2 + 0.19 + (i * (D - 0.38)) / 6; g.plate(0.11, 0.14, 0.004, x, 0.12, 0.003, LIT, true); g.add(new THREE.CircleGeometry(0.055, 5, 0, PI), x, 0.26, 0.005, LIT, true); g.plate(0.14, 0.018, 0.02, x, 0.1, 0.008, STONE); g.plate(0.008, 0.19, 0.006, x, 0.12, 0.006, FER); }
    f.box(X - 0.2, 0.3, 0.05, (s * (X + 0.2)) / 2, 0, Z1 - 0.025, BRICK); f.box(X - 0.19, 0.03, 0.07, (s * (X + 0.2)) / 2, 0.29, Z1 - 0.022, STONE); for (const x of [0.24, 0.72, 1.2]) f.plate(0.06, 0.29, 0.02, s * x, 0, Z1 + 0.01, DBR);
  }
  f.box(2 * X, W, 0.05, 0, 0, Z0 + 0.025, BRICK); f.shell('b', 2 * X, 0.03, 0.06, 0, W, Z0 + 0.025, STONE);
  // le pignon du fond, son grand ventilateur qui tourne, l'horloge des reprises
  for (const s of [0, PI]) f.add(new THREE.CircleGeometry(R, 14, 0, PI).scale(1, ky, 1).rotateY(s), 0, W + 0.02, Z0 + (s ? 0.008 : 0.045), s ? BRICK : dk(BRICK, 0.9));
  { f.add(new THREE.CircleGeometry(0.17, 12).rotateY(PI), 0, 0.68, Z0 + 0.002, INK); f.add(new THREE.CircleGeometry(0.17, 12), 0, 0.68, Z0 + 0.052, INK); f.add(new THREE.TorusGeometry(0.175, 0.018, 4, 12), 0, 0.68, Z0 + 0.06, FER); f.add(new THREE.TorusGeometry(0.175, 0.018, 4, 12), 0, 0.68, Z0 - 0.004, FER); const pv = f.w(0, 0.68, Z0 + 0.075), t = f.on(K.turn(pv, [0, 0, 1], 0.9), pv); for (let k = 0; k < 5; k++) t.add(new THREE.PlaneGeometry(0.075, 0.14).rotateY(0.5).translate(0, 0.085, 0), 0, 0.68, Z0 + 0.075, 0xb8a078, false, k * 1.257); t.ball(0.028, 0, 0.68, Z0 + 0.08, GOLD); }
  for (const s of [-1, 1]) { f.add(new THREE.CircleGeometry(0.075, 10), s * 0.42, 0.62, Z0 + 0.052, s < 0 ? 0xfff0c8 : 0x2a3a30, s < 0); f.add(new THREE.RingGeometry(0.072, 0.088, 10), s * 0.42, 0.62, Z0 + 0.054, GOLD); } f.plate(0.008, 0.055, 0.004, -0.42, 0.62, Z0 + 0.055, INK); f.plate(0.04, 0.008, 0.004, -0.4, 0.617, Z0 + 0.055, INK); f.plate(0.05, 0.012, 0.004, 0.42, 0.63, Z0 + 0.055, C2); f.plate(0.05, 0.012, 0.004, 0.42, 0.6, Z0 + 0.055, C2);
  // la charpente de fonte, ouverte au milieu, et ses deux pans de verre
  for (const z of [-0.72, -0.2, 0.32, 0.77]) { f.add(new THREE.TorusGeometry(R, 0.015, 3, 12, PI).scale(1, ky, 1), 0, W + 0.01, z, FER); }
  for (const s of [-1, 1]) { for (const inside of [false, true]) f.add(new THREE.CylinderGeometry(R, R, D - 0.05, 3, 1, true, s > 0 ? PI / 2 : (3 * PI) / 2 - 0.66, 0.66).rotateX(PI / 2).scale(inside ? -0.992 : 1, ky, 1), 0, W + 0.01, zc, inside ? 0x9cc4d0 : 0xa8ccd8, true); for (const a of [0.24, 0.66, 1.1]) f.box(0.016, 0.016, D - 0.02, s * R * Math.cos(a), W + 0.002 + ky * R * Math.sin(a), zc, FER); } f.box(0.022, 0.022, D - 0.02, 0, W + ky * R, zc, FER);
  // le ring : l'estrade juponnée, la toile, les poteaux et leurs cordes
  f.box(0.64, FL - 0.006, 0.64, 0, 0, rz, C1); for (let k = 0; k < 5; k++) for (const s of [0, 1, 2, 3]) f.sub(0, rz, (s * PI) / 2).add(new THREE.CircleGeometry(0.056, 4, PI, PI), -0.248 + k * 0.124, FL - 0.006, 0.322, GOLD); f.box(0.62, 0.006, 0.62, 0, FL - 0.006, rz, 0xe8dab8);
  for (const a of [-1, 1]) for (const c of [-1, 1]) { f.shell('b', 0.026, 0.17, 0.026, a * 0.28, FL, rz + c * 0.28, IRON); f.ball(0.02, a * 0.28, FL + 0.18, rz + c * 0.28, a * c > 0 ? 0xc8302a : 0x2a4a9a); } for (const y of [0.07, 0.125]) for (const s of [-1, 1]) { f.shell('rl', 0.56, 0.008, 0.008, 0, FL + y, rz + s * 0.28, C2); f.shell('fd', 0.008, 0.008, 0.56, s * 0.28, FL + y, rz, C2); }
  if (!bare) { champion(K, f, 3, 0, -0.072, FL, rz + 0.012, PI / 2); champion(K, f, 3, 1, 0.072, FL, rz - 0.012, -PI / 2); }
  hall(f, K, rz, FL, FER, WOOD); front(f, K, Z1, C1, C2, FER, STONE); street(f, K, C1, C2, WOOD); court(f, K, Z0, C1, C2, WOOD, BRICK, DBR);
  if (K.far) far3(K.far(), BRICK, DBR, FER, C1, C2, WOOD, X, Z0, Z1, W, R, ky, rz, FL);
}

/** La salle : les trois tribunes de paris, les lampes à gaz et l'arbitre qui y pend, la grand-mère au parapluie, celui qui vole dans le public */
function hall(f: Lean, K: ModelKit, rz: number, FL: number, FER: number, WOOD: number) {
  const COL = [0x3a3a48, 0x6a4a3a, 0x7a3a2a, 0x2a3a5a, 0xd8d0c0, 0x4a5a3a, 0x8a7a9a], HATS = [0x26262a, 0x3a2a20, 0x5a5a62];
  const stand = (g: Lean, w: number, n: number, seed: number) => { g.box(w, 0.055, 0.6, 0, 0, 0, WOOD); g.box(w, 0.06, 0.4, 0, 0.055, -0.1, dk(WOOD, 0.88)); g.box(w, 0.06, 0.2, 0, 0.115, -0.2, WOOD); for (let k = 0; k < 3; k++) row(K, g, -w / 2 + 0.07, w / 2 - 0.07, 0.058 + k * 0.06, 0.2 - k * 0.2, n, COL, seed + k * 7, 0.08, HATS); };
  for (const s of [-1, 1]) stand(f.sub(s * 0.88, rz - 0.05, (-s * PI) / 2), 0.9, 5, 50 + s * 5); stand(f.sub(0, -0.9), 1.0, 6, 70);
  // la croix de fonte et ses quatre becs de gaz ; l'arbitre a fini là-haut
  const y = 0.8; for (const s of [-1, 1]) f.tube([s * 0.24, y, rz], [s * 0.24, 0.93, rz], 0.004, IRON, false, 3); f.box(0.54, 0.014, 0.014, 0, y, rz, FER); f.box(0.014, 0.014, 0.54, 0, y, rz, FER); for (const [x, z] of [[-0.26, 0], [0.26, 0], [0, -0.26], [0, 0.26]]) { f.add(new THREE.ConeGeometry(0.05, 0.03, 6, 1, true), x, y - 0.015, rz + z, FER); f.ball(0.024, x, y - 0.04, rz + z, 0xfff0c0, true); }
  { const pv = f.w(0.13, y, rz), a = f.on((K.swing ?? K.sway)(pv, [0, 0, 1], 0.3, 0.45), pv).sub(0.13, rz, 0.5), h = y - 0.125; for (const s of [-1, 1]) { a.tube([s * 0.026, h + 0.03, 0], [s * 0.02, y + 0.006, 0], 0.01, 0xf4f2ee, false, 4); a.box(0.02, 0.02, 0.022, s * 0.02, y - 0.002, 0, SKIN[2]); a.tube([s * 0.014, h - 0.035, 0], [s * 0.03, h - 0.1, 0.012 * s], 0.012, 0x2a2a30, false, 4); } a.shell('', 0.055, 0.07, 0.035, 0, h - 0.035, 0, 0xf4f2ee); a.box(0.024, 0.01, 0.006, 0, h + 0.02, 0.019, INK); a.box(0.032, 0.034, 0.032, 0, h + 0.036, 0.006, SKIN[2]); a.box(0.035, 0.012, 0.035, 0, h + 0.07, 0.005, 0x8a8a90); }
  // la grand-mère règle son compte au lutteur par-dessus les cordes, son petit chien mord le jupon du ring
  { const g = folk(K, f, 0.4, rz + 0.16, -PI / 2 - 0.2, 0x5a4a6a, { y: 0.045, skirt: 0x4a3a5a, hair: 0xe0dce4, L: [-0.05, 0.13, 0.05], R: [0.045, 0.24, 0.04], work: { s: 1, amp: 0.75, freq: 1.4, axis: [1, 0, 0], tool: (h, w) => { h.tube(w, [w[0], w[1] + 0.05, w[2] + 0.13], 0.005, C.darkwood, false, 3); h.add(new THREE.ConeGeometry(0.016, 0.09, 5, 1, true).rotateX(PI / 2 - 0.37 + PI), w[0], w[1] + 0.03, w[2] + 0.08, 0x3a2a4a); } } }); g.ball(0.016, 0, 0.255, -0.014, 0xe0dce4); f.box(0.09, 0.045, 0.09, 0.4, 0, rz + 0.16, WOOD); }
  // le vaincu a traversé les cordes, la tête la première dans le deuxième rang
  { const g = up(f, 0.3).sub(-0.56, rz + 0.02, -PI / 2 + 0.2); g.add(new THREE.BoxGeometry(0.06, 0.05, 0.1), 0, 0, 0, 0x7a4aa0, false, 0, 0.35); g.box(0.032, 0.032, 0.032, 0, -0.045, 0.075, SKIN[1]); for (const s of [-1, 1]) { g.tube([s * 0.016, 0.02, -0.045], [s * 0.04, 0.085, -0.12], 0.013, SKIN[1], false, 4); g.box(0.022, 0.022, 0.034, s * 0.041, 0.08, -0.126, 0x3a2a24); g.tube([s * 0.032, -0.015, 0.04], [s * 0.075, -0.01, 0.1], 0.011, SKIN[1], false, 4); } }
  // au pied du ring : le soigneur et son éponge, le chronométreur devant la cloche
  { folk(K, f, -0.4, rz + 0.36, 2.4, 0xd8d0c0, { legs: 0x4a4038, hat: 'cap', hatColor: 0x6a5a4a, L: [-0.05, 0.13, 0.04], R: [0.05, 0.16, 0.05], work: { s: 1, amp: 0.4, freq: 1, axis: [1, 0, 0], tool: (h, w) => h.box(0.036, 0.026, 0.03, w[0], w[1], w[2] + 0.01, 0xe8c86a) } }); f.cup(0.032, 0.026, 0.045, 7, -0.48, 0, rz + 0.34, 0x9aa2ac); }
  { f.box(0.18, 0.075, 0.07, 0.12, 0, 0.3, WOOD); const g = folk(K, f, 0.12, 0.38, PI, 0x2a2a34, { y: 0.045, sit: true, legs: 0x2a2a34, hat: 'top', L: [-0.05, 0.12, 0.05], R: [0.05, 0.15, 0.06], work: { s: 1, amp: 0.5, freq: 0.9, axis: [1, 0, 0], tool: (h, w) => h.tube(w, [w[0], w[1] - 0.01, w[2] + 0.04], 0.004, C.wood, false, 3) } }); void g; f.add(new THREE.SphereGeometry(0.03, 7, 3, 0, PI * 2, 0, PI / 2), 0.08, 0.077, 0.3, GOLD); f.box(0.08, 0.045, 0.06, 0.12, 0, 0.38, dk(WOOD, 0.8)); }
}

/** La façade : la porte entre deux colosses qui portent, d'une boule à l'autre, l'haltère géant et l'enseigne qui y pend */
function front(f: Lean, K: ModelKit, Z1: number, C1: number, C2: number, FER: number, STONE: number) {
  const z = Z1 + 0.115, y = 0.735;
  for (const s of [-1, 1]) colossus(f, s * 0.42, z, 0.74, 0, s < 0 ? C1 : 0x2a3a5a, C2, s > 0);
  f.add(new THREE.CylinderGeometry(0.018, 0.018, 2.0, 7, 1, true).rotateZ(PI / 2), 0, y, z + 0.022, 0x8a929a); for (const s of [-1, 1]) { f.add(new THREE.IcosahedronGeometry(0.19, 1), s * 1.05, y, z + 0.022, 0x2c2c34); f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8).rotateZ(PI / 2), s * 0.865, y, z + 0.022, 0x8a929a); const t = sign(f), u = s * 1.05, w = z + 0.022; t.box(0.016, 0.09, 0.006, u - 0.07, y - 0.045, w + 0.18, GOLD); for (const [dx, dz] of [[-0.018, 0.192], [0.05, 0.186]]) { t.box(0.054, 0.09, 0.006, u + dx, y - 0.045, w + dz, GOLD); t.box(0.02, 0.055, 0.007, u + dx, y - 0.0275, w + dz + 0.002, 0x2c2c34); } }
  // l'enseigne pendue à la barre : deux lutteurs découpés, les ampoules autour
  for (const s of [-1, 1]) f.tube([s * 0.16, y, z + 0.022], [s * 0.16, 0.62, z + 0.022], 0.004, IRON, false, 3); f.box(0.46, 0.17, 0.02, 0, 0.45, z + 0.022, C1); f.plate(0.43, 0.14, 0.004, 0, 0.465, z + 0.034, 0x2a2a30); for (let k = 0; k < 9; k++) for (const u of [0.458, 0.612]) f.plate(0.014, 0.014, 0.008, -0.2 + k * 0.05, u - 0.004, z + 0.035, LIT, true);
  for (const s of [-1, 1]) { const g = f.sub(s * 0.052, z + 0.037); g.plate(0.03, 0.045, 0.004, 0, 0.51, 0, GOLD, false, s * 0.45); g.add(new THREE.CircleGeometry(0.016, 6), -s * 0.02, 0.57, 0.003, GOLD); g.plate(0.05, 0.012, 0.004, -s * 0.03, 0.535, 0, GOLD, false, s * 0.3); for (const u of [0, 0.03]) g.plate(0.012, 0.045, 0.004, s * (0.008 + u), 0.472, 0, GOLD, false, s * (0.2 + u * 9)); }
  f.shell('b', 0.4, 0.07, 0.05, 0, 0.23, Z1 - 0.025, STONE); f.plate(0.34, 0.23, 0.006, 0, 0, Z1 - 0.03, LIT, true); for (const s of [-1, 1]) f.box(0.1, 0.22, 0.012, s * 0.155, 0, Z1 + 0.02, FER, false, 0, s * 0.9); f.shell('b', 0.24, 0.006, 0.5, 0, 0, Z1 + 0.27, C1);
  // les affiches : le champion masqué, le vieux costaud, la dame à la moustache
  for (const [x, c, m] of [[-0.98, 0xf2c23a, 0], [-0.7, 0xe8e0c8, 1], [0.72, 0xe8c8b0, 2], [0.98, 0x8ac0c8, 0]]) { f.plate(0.14, 0.19, 0.006, x, 0.06, Z1 + 0.003, 0xf4ecd8); f.plate(0.12, 0.13, 0.004, x, 0.105, Z1 + 0.007, c); f.plate(0.1, 0.018, 0.004, x, 0.075, Z1 + 0.007, C1); f.plate(0.07, 0.05, 0.004, x, 0.108, Z1 + 0.01, m === 2 ? 0xa83a6a : 0x2a3a5a); f.add(new THREE.CircleGeometry(0.026, 7), x, 0.182, Z1 + 0.013, m ? 0xe8b894 : 0xc8302a); if (m) f.plate(0.036, 0.009, 0.003, x, 0.172, Z1 + 0.013, 0x3a2418); else f.plate(0.03, 0.01, 0.003, x, 0.182, Z1 + 0.013, WHITE); }
}

/** La rue : le costaud et la petite fille au même poids, le bookmaker, la maman du champion, les saucisses volées */
function street(f: Lean, K: ModelKit, C1: number, C2: number, WOOD: number) {
  // le costaud n'arrive pas à soulever son poids ; la petite s'en va avec le même sous le bras
  { const g = f.sub(-1.12, 1.17, 0.35); folk(K, g, 0, 0, 0, C1, { legs: SKIN[0], skin: 0xe88a70, bald: true, beard: [0x3a2418, 0.012, 0.046], step: 0.04, L: [-0.09, 0.075, 0.05], R: [0.09, 0.075, 0.05] }); g.tube([-0.12, 0.066, 0.05], [0.12, 0.066, 0.05], 0.006, 0x8a929a, false, 4); for (const s of [-1, 1]) { g.ball(0.052, s * 0.155, 0.052, 0.05, INK); g.plate(0.045, 0.018, 0.004, s * 0.155, 0.046, 0.094, GOLD); } g.shell('b', 0.42, 0.012, 0.2, 0, -0.004, 0.02, 0x8a3a3a);
    const k = f.sub(-0.84, 1.33, 1.2, 0.74); folk(K, k, 0, 0, 0, 0xf0a0b8, { skirt: 0xe07a9a, hair: 0xd8b060, long: true, step: 0.03, L: [-0.05, 0.12, 0.03], R: [0.04, 0.23, 0.02] }); dumbbell(k, 0.04, 0.255, 0.02, 0.19, 0.046); }
  // le bookmaker sur sa caisse, son ardoise, les billets au bout des bras
  { const g = f.sub(-0.52, 1.2, 0.2); g.box(0.13, 0.07, 0.09, 0, 0, 0, WOOD); const b = folk(K, g, 0, 0, 0, 0xc8a040, { y: 0.07, legs: 0x4a4a58, hat: 'top', hatColor: 0x5a5a62, beard: [0x8a5a30, 0.02], L: [-0.05, 0.19, 0.03], R: [0.05, 0.29, 0.02], work: { s: 1, amp: 0.3, freq: 1.1, axis: [0, 0, 1], tool: (h, w) => h.box(0.036, 0.02, 0.004, w[0] + 0.01, w[1] + 0.004, w[2] + 0.012, 0xa8c890) } }); b.box(0.055, 0.008, 0.008, 0, 0.18, 0.019, 0x7a2a2a);
    g.box(0.15, 0.17, 0.012, -0.13, 0.05, -0.03, 0x2a3a30); g.box(0.166, 0.012, 0.018, -0.13, 0.215, -0.03, WOOD); for (let k = 0; k < 4; k++) g.plate(0.07 + H(k, 77) * 0.045, 0.01, 0.003, -0.14, 0.08 + k * 0.034, -0.023, C2); for (const s of [-1, 1]) g.tube([-0.13 + s * 0.06, 0.05, -0.03], [-0.13 + s * 0.07, 0, -0.03], 0.005, WOOD, false, 3);
    for (const [x, z, c, a] of [[-0.1, 0.14, 0x6a3a2a, PI - 0.3], [0.09, 0.15, 0x3a4a5a, PI + 0.4]]) folk(K, g, x, z, a, c, { legs: 0x3a3430, hat: 'cap', hatColor: dk(c, 0.7), L: [-0.045, 0.12, 0.03], R: [0.05, 0.2, 0.05] }); }
  // le champion invaincu, sa ceinture d'or, et sa toute petite maman qui lui noue l'écharpe
  { const g = f.sub(0.3, 1.24, -0.5); const h = g.sub(0, 0, 0, 1.45); folk(K, h, 0, 0, 0, 0x7a4aa0, { legs: SKIN[0], bald: true, beard: [0x3a2418, 0.012, 0.044], L: [-0.055, 0.075, 0.02], R: [0.055, 0.075, 0.02] }); h.box(0.062, 0.022, 0.044, 0, 0.066, 0, GOLD); h.box(0.05, 0.02, 0.046, 0, 0.134, 0, C1); g.box(0.07, 0.07, 0.06, 0, 0, 0.115, WOOD); folk(K, g, 0, 0.115, PI, 0x4a4a5a, { y: 0.07, skirt: 0x3a3a4a, hair: 0xe0dce4, L: [-0.022, 0.21, 0.07], R: [0.022, 0.21, 0.07] }); }
  // la voiture du saucissier, et le chien qui file avec tout le chapelet
  { const g = f.sub(0.76, 1.19, -0.12); g.box(0.24, 0.09, 0.11, 0, 0.05, 0, C1); g.box(0.26, 0.012, 0.13, 0, 0.14, 0, C2); for (const s of [-1, 1]) wheel(g, s * 0.13, 0.045, 0.02, 0.045, s, IRON, GOLD, 0.012); g.cup(0.04, 0.034, 0.05, 7, -0.06, 0.15, 0, 0x9aa2ac); K.smoke(...g.w(-0.06, 0.24, 0), 3); for (let k = 0; k < 3; k++) g.box(0.014, 0.012, 0.05, 0.03 + k * 0.026, 0.152, 0, 0xc86a3a); g.shell('tb', 0.008, 0.16, 0.008, 0.09, 0.15, -0.03, IRON); g.add(new THREE.ConeGeometry(0.15, 0.06, 6, 1, true), 0.09, 0.32, -0.03, C2); folk(K, g, 0.0, -0.13, 0, 0xf0ece4, { legs: 0x3a3a40, apron: WHITE, hat: 'cap', hatColor: WHITE, L: [-0.06, 0.19, 0.03], R: [0.06, 0.2, 0.03] });
    hound(f, 1.2, 1.36, 2.9, 0xb8885a); let q: V3 = [1.12, 0.06, 1.34]; for (let k = 0; k < 6; k++) { const n: V3 = [1.12 - (k + 1) * 0.03, k > 3 ? 0.012 : 0.045 - k * 0.01, 1.34 + (k % 2 ? 0.012 : -0.016) + k * 0.006]; f.tube(q, n, 0.0095, 0xc86a3a, false, 4); q = n; } }
  for (const s of [-1, 1]) lampPost(f, s * 1.36, 0.98, 0.36, 0x2a3a30);
}

/** Dehors, derrière et sur le toit : la chaudière, les maillots qui sèchent, la grosse lessive, les resquilleurs et l'agent */
function court(f: Lean, K: ModelKit, Z0: number, C1: number, C2: number, WOOD: number, BRICK: number, DBR: number) {
  f.box(0.13, 1.18, 0.12, 0.98, 0, Z0 - 0.06, BRICK); for (const y of [0.5, 0.85, 1.12]) f.box(0.15, 0.03, 0.14, 0.98, y, Z0 - 0.06, DBR); K.smoke(...f.w(0.98, 1.22, Z0 - 0.06), 2);
  const z = Z0 - 0.13; for (const x of [-1.18, 0.1]) f.shell('tb', 0.016, 0.36, 0.016, x, 0, z, WOOD); f.tube([-1.18, 0.35, z], [0.1, 0.35, z], 0.003, ROPE, false, 3); leotard(f, -0.98, 0.35, z, 0.2, C1, C2); leotard(f, -0.72, 0.35, z, 0.11, 0x2a3a5a, C2); leotard(f, -0.52, 0.35, z, 0.055, C1, C2); leotard(f, -0.36, 0.35, z, 0.15, 0x7a4aa0, C2);
  { const g = f.sub(-0.12, z + 0.03, PI); g.cup(0.07, 0.056, 0.06, 8, 0, 0, 0.05, WOOD); g.add(new THREE.CircleGeometry(0.064, 8).rotateX(-PI / 2), 0, 0.058, 0.05, WHITE); }
  { const g = folk(K, f, 0.42, Z0 - 0.075, PI, SKIN[1], { y: 0.055, sit: true, legs: 0x7a4aa0, bald: true, skin: SKIN[1], L: [-0.03, 0.09, 0.05], R: [0.02, 0.165, 0.032] }); g.box(0.03, 0.03, 0.012, 0.01, 0.15, 0.024, 0xb83a3a); f.box(0.12, 0.055, 0.09, 0.42, 0, Z0 - 0.075, WOOD); }
  // sur la verrière : les gamins à plat ventre, l'agent qui monte à l'échelle
  { const top = (x: number) => 0.413 + 0.44 * Math.sqrt(1.22 * 1.22 - x * x); for (const [z1, c, a] of [[0.05, 0x6a8a4a, 0], [0.2, 0xd88a3a, 0.02], [-0.42, 0x5a7ab8, -0.015]]) { const at = (x: number, e: number, h: number): V3 => [x, top(x) + h, z1 + a * (x - 0.95) * 12 + e]; f.tube(at(1.02, 0, 0.018), at(0.95, 0, 0.026), 0.024, c, false, 6); f.box(0.03, 0.032, 0.03, 0.925, top(0.925) + 0.018, z1, SKIN[0]); f.box(0.034, 0.012, 0.034, 0.927, top(0.925) + 0.05, z1, 0x5a4a3a); for (const u of [-1, 1]) { f.tube(at(1.015, u * 0.012, 0.014), at(1.09, u * 0.02, 0.014), 0.011, 0x3a3a48, false, 4); f.tube(at(0.965, u * 0.024, 0.02), at(0.9, u * 0.034, 0.012), 0.008, SKIN[0], false, 3); } } }
  { const x = 1.262; for (const s of [-1, 1]) f.tube([x + 0.12, 0, -0.18 + s * 0.03], [x - 0.06, 0.62, -0.18 + s * 0.03], 0.006, WOOD, false, 4); for (let k = 0; k < 7; k++) f.shell('fd', 0.007, 0.007, 0.06, x + 0.1 - k * 0.0245, 0.07 + k * 0.085, -0.18, WOOD); const g = folk(K, f, x + 0.085, -0.18, -PI / 2, 0x24365a, { y: 0.24, legs: 0x1e2a44, step: 0.03, hat: 'helmet', hatColor: 0x24365a, L: [-0.03, 0.44, 0.05], R: [0.03, 0.5, 0.06], beard: [0x5a4a3a, 0.012, 0.04] }); g.ball(0.007, 0, 0.462, 0, GOLD); }
}

function far3(q: Parts, BRICK: number, DBR: number, FER: number, C1: number, C2: number, WOOD: number, X: number, Z0: number, Z1: number, W: number, R: number, ky: number, rz: number, FL: number) {
  const f = new Lean(q), D = Z1 - Z0, zc = (Z0 + Z1) / 2, COL = [0x3a3a48, 0x6a4a3a, 0x7a3a2a, 0x2a3a5a, 0xd8d0c0];
  ground(f, 0, 1.1, 1.42, 0.35, 0xb0a898, 71, -0.003, 12, 7); f.add(new THREE.PlaneGeometry(2 * X - 0.06, D - 0.06).rotateX(-PI / 2), 0, 0.002, zc, 0x8a6e52); for (const s of [-1, 1]) { f.box(0.05, W, D, s * (X - 0.025), 0, zc, BRICK); f.sub(s * X, zc, (s * PI) / 2).plate(D - 0.3, 0.17, 0.005, 0, 0.12, 0.002, LIT, true); f.box(X - 0.2, 0.3, 0.05, (s * (X + 0.2)) / 2, 0, Z1 - 0.025, BRICK); f.add(new THREE.CylinderGeometry(R, R, D - 0.05, 2, 1, true, s > 0 ? PI / 2 : (3 * PI) / 2 - 0.66, 0.66).rotateX(PI / 2).scale(1, ky, 1), 0, W + 0.01, zc, 0xa8ccd8, true); f.plate(0.5, 0.18, 0.005, s * 0.85, 0.06, Z1 + 0.003, 0xf4ecd8); }
  f.box(2 * X, W, 0.05, 0, 0, Z0 + 0.025, BRICK); for (const s of [0, PI]) f.add(new THREE.CircleGeometry(R, 9, 0, PI).scale(1, ky, 1).rotateY(s), 0, W, Z0 + (s ? 0.008 : 0.045), BRICK); for (const z of [-0.2, 0.77]) f.add(new THREE.TorusGeometry(R, 0.018, 3, 8, PI).scale(1, ky, 1), 0, W + 0.01, z, FER);
  const st = (g: Lean, w: number) => { for (let k = 0; k < 3; k++) { g.box(w, 0.06, 0.6 - k * 0.2, 0, k * 0.058, -k * 0.1, WOOD); for (let j = 0; j < 3; j++) g.box(0.17, 0.08, 0.04, (j - 1) * w * 0.32, 0.058 + k * 0.06, 0.2 - k * 0.2, COL[(j * 2 + k) % 5]); } }; for (const s of [-1, 1]) st(f.sub(s * 0.88, rz - 0.05, (-s * PI) / 2), 0.9); st(f.sub(0, -0.9), 1.0);
  f.box(0.64, FL, 0.64, 0, 0, rz, C1); f.box(0.6, 0.004, 0.6, 0, FL, rz, 0xe8dab8); f.box(0.54, 0.02, 0.02, 0, 0.78, rz, LIT, true); f.box(0.02, 0.02, 0.54, 0, 0.78, rz, LIT, true);
  for (const s of [-1, 1]) { const x = s * 0.42, z = Z1 + 0.115; for (const d of [-1, 1]) { f.box(0.07, 0.22, 0.08, x + d * 0.07, 0, z, 0xe8bc98); limb(f, [x + d * 0.11, 0.44, z], [x + d * 0.15, 0.72, z + 0.02], 0.04, 0.03, 0xe8bc98, 4); } f.box(0.22, 0.26, 0.15, x, 0.2, z, s < 0 ? C1 : 0x2a3a5a); f.box(0.225, 0.05, 0.155, x, 0.3, z, C2); f.box(0.11, 0.12, 0.11, x, 0.47, z, 0xe8bc98); f.add(new THREE.IcosahedronGeometry(0.19, 0), s * 1.05, 0.735, z + 0.02, 0x2c2c34); }
  f.box(2.0, 0.034, 0.034, 0, 0.718, Z1 + 0.137, 0x8a929a); f.box(0.46, 0.17, 0.02, 0, 0.45, Z1 + 0.137, C1); f.plate(0.42, 0.13, 0.004, 0, 0.47, Z1 + 0.149, LIT, true); f.plate(0.34, 0.23, 0.006, 0, 0, Z1 + 0.002, LIT, true);
  f.box(0.13, 1.18, 0.12, 0.98, 0, Z0 - 0.06, BRICK); f.box(0.15, 0.04, 0.14, 0.98, 1.12, Z0 - 0.06, DBR); [[-1.12, 1.17, C1], [-0.84, 1.33, 0xf0a0b8], [-0.52, 1.2, 0xc8a040], [-0.6, 1.36, 0x6a3a2a], [0.3, 1.24, 0x7a4aa0], [0.76, 1.08, 0xf0ece4], [0.4, rz + 0.16, 0x5a4a6a]].forEach(([x, z, c]) => blob(f, x, z, 0.04, c)); f.box(0.26, 0.15, 0.13, 0.76, 0, 1.19, C1); f.box(0.8, 0.14, 0.01, -0.68, 0.2, Z0 - 0.13, C1);
}

/* ------------------------------------------- Époque moderne : le palais de la boxe ------------------------------------------- */
/** Gant de boxe géant, le poing vers +x (`d` = 1) ou -x : le poing, le pouce, le poignet lacé */
function glove(f: Lean, x: number, y: number, z: number, r: number, d: number, c: number, cuff = WHITE, detail = 1) {
  f.add(new THREE.IcosahedronGeometry(r, detail).scale(1.12, 1, 0.92), x, y, z, c); f.add(new THREE.IcosahedronGeometry(r * 0.42, detail ? 1 : 0).scale(1.5, 0.85, 0.9), x + d * r * 0.1, y + r * 0.42, z + r * 0.78, dk(c, 1.12), false, d * 0.15); f.add(new THREE.CylinderGeometry(r * 0.72, r * 0.62, r * 0.75, 8).rotateZ((-d * PI) / 2), x - d * r * 1.2, y, z, cuff); f.add(new THREE.CylinderGeometry(r * 0.75, r * 0.75, r * 0.16, 8, 1, true).rotateZ(PI / 2), x - d * r * 1.38, y, z, c);
}
/** Plaque d'or d'une ceinture de champion, sur une façade tournée vers +z : le bord festonné, l'émail, les pierres qui luisent */
function plaque(f: Lean, y: number, r: number, c: number, gems: number, n = 14) {
  const s = new THREE.Shape(); for (let k = 0; k < n * 2; k++) { const a = (k / n) * PI, d = r * (k % 2 ? 0.93 : 1.04); if (k) s.lineTo(Math.sin(a) * d * 1.32, Math.cos(a) * d); else s.moveTo(0, d); }
  f.add(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), 0, y, 0, GOLD); f.add(new THREE.CircleGeometry(r * 0.84, 16).scale(1.32, 1, 1), 0, y, 0.032, dk(GOLD, 0.72)); f.add(new THREE.CircleGeometry(r * 0.78, 16).scale(1.32, 1, 1), 0, y, 0.035, c);
  for (let k = 0; k < gems; k++) { const a = ((k + 0.5) / gems) * PI * 2; f.add(new THREE.CircleGeometry(r * 0.055, 5), Math.sin(a) * r * 0.91 * 1.32, y + Math.cos(a) * r * 0.91, 0.036, k % 2 ? 0xff5a5a : 0x7ae0ff, 'neon'); }
}

function age4(p: Parts, K: ModelKit, v: number, bare: boolean) {
  const f = new Lean(p), b = arenaBout(4), cz = b.cz, FL = b.y - 0.012, N = 28, A = 1.34, o = new Oval(f, cz, 0.8, N), T = 2 * PI, LEATHER = [0x24242c, 0x5a2420, 0x1f3050][v], RED = 0xd8352e, BLUE = 0x2a5ab8, YEL = 0xf2c23a, ENAMEL = [0xc02a34, 0x1f6a5a, 0x7a2a8a][v], h = 0.4, fz = cz + A * 0.8;
  f.add(new THREE.PlaneGeometry(2.86, 0.62).rotateX(-PI / 2), 0, -0.003, 1.13, 0xc8c6c0); cobbles(f, -1.4, 1.4, 0.84, 1.43, 14, 4, 0xb4b2ac, 81, 0.3);
  // la ceinture : le cuir, ses surpiqûres d'or, ses rivets, les trous et l'ardillon au dos
  o.band(A, h, 0, LEATHER); for (const y of [0.035, h - 0.05]) o.band(A + 0.006, 0.014, y, GOLD); o.band(A + 0.012, 0.03, h - 0.02, dk(LEATHER, 1.5)); o.flat(1.07, A + 0.012, h + 0.01, dk(LEATHER, 1.35)); o.band(1.07, 0.09, h - 0.08, 0x8a8e96, false, true);
  for (let k = 0; k < 28; k++) { const t = ((k + 0.5) * T) / 28; if (Math.abs(Math.sin(t)) < 0.42) continue; f.sub(o.x(A + 0.004, t), o.z(A + 0.004, t), o.ry(t)).add(new THREE.CircleGeometry(0.02, 5), 0, k % 2 ? 0.1 : h - 0.12, 0.008, GOLD); }
  // les quatre petites plaques : une étoile, des pierres ; la grande, au-dessus de la porte, « KO » entre deux gants
  for (const t of [0.92, 1.62, -0.92, -1.62]) { const g = f.sub(o.x(A, t), o.z(A, t), o.ry(t)); plaque(g, 0.2, 0.135, t > 0 ? BLUE : RED, 6, 9); g.add(star5(0.07), 0, 0.2, 0.04, GOLD); }
  { const g = f.sub(0, fz - 0.012); plaque(g, 0.3, 0.3, ENAMEL, 14, 18); neonWord(sign(g), 'KO', 0, 0.3, 0.05, 2.9, 0xffe24a, 0xffe24a); for (const s of [-1, 1]) glove(g, s * 0.3, 0.33, 0.05, 0.046, -s, s < 0 ? RED : BLUE, WHITE, 0); g.plate(0.36, 0.2, 0.02, 0, 0, 0.035, dk(GOLD, 0.8)); g.plate(0.3, 0.17, 0.006, 0, 0, 0.054, 0xd8f0ff, true); for (const x of [-0.075, 0, 0.075]) g.plate(0.008, 0.17, 0.006, x, 0, 0.058, 0x5a6068); for (const s of [-1, 1]) g.add(star5(0.036), s * 0.19, 0.18, 0.042, GOLD); }
  f.shell('b', 0.3, 0.006, 0.46, 0, 0, fz + 0.28, RED);
  // au dos, le bout de la ceinture passe dans la boucle et dépasse
  { const g = f.sub(0, cz - A * 0.8, PI); g.box(0.5, h * 0.8, 0.03, 0.05, h * 0.1, 0.012, dk(LEATHER, 1.4)); g.add(new THREE.CircleGeometry(h * 0.4, 8, -PI / 2, PI), 0.3, h * 0.5, 0.028, dk(LEATHER, 1.4)); for (let k = 0; k < 4; k++) g.add(new THREE.CircleGeometry(0.016, 6), 0.02 + k * 0.1, h * 0.5, 0.031, INK); for (const [w, u, x, y] of [[0.3, 0.035, -0.2, h * 0.02], [0.3, 0.035, -0.2, h * 0.9], [0.035, h * 0.92, -0.335, h * 0.03], [0.035, h * 0.92, -0.065, h * 0.03]]) g.box(w, u, 0.045, x, y + 0.002, 0.03, GOLD); g.box(0.22, 0.024, 0.03, -0.17, h * 0.47, 0.055, dk(GOLD, 1.12)); }
  // les gradins de couleur en huit travées, le parquet, le ring bleu et ses trois cordes
  for (let s = 0; s < 8; s++) for (const [r0, y0, r1, y1, c] of [[0.58, 0.04, 0.8, 0.16, RED], [0.8, 0.16, 1.07, 0.315, BLUE]]) o.slope(r0, y0, r1, y1, s % 2 ? dk(c, 0.82) : c, false, (s * PI) / 4, PI / 4, 4); o.band(0.58, 0.04, 0, 0xb8bcc0, false, true); o.flat(0, 0.58, 0.003, 0x34343e);
  f.box(0.52, FL - 0.006, 0.52, 0, 0, cz, 0x1a1a22); for (const s of [0, 1, 2, 3]) f.sub(0, cz, (s * PI) / 2).plate(0.48, 0.012, 0.004, 0, 0.02, 0.26, s % 2 ? RED : BLUE, 'neon'); f.box(0.5, 0.006, 0.5, 0, FL - 0.006, cz, 0x4a86d0); f.add(star5(0.085).rotateX(-PI / 2), 0, FL + 0.0015, cz, WHITE);
  for (const x of [-1, 1]) for (const z of [-1, 1]) f.shell('b', 0.028, 0.13, 0.028, x * 0.235, FL, cz + z * 0.235, x * z < 0 ? WHITE : x < 0 ? RED : BLUE); [RED, WHITE, BLUE].forEach((c, i) => { for (const s of [-1, 1]) { f.shell('rl', 0.47, 0.007, 0.007, 0, FL + 0.108 - i * 0.034, cz + s * 0.235, c); f.shell('fd', 0.007, 0.007, 0.47, s * 0.235, FL + 0.108 - i * 0.034, cz, c); } });
  if (!bare) { champion(K, f, 4, 0, -0.065, FL, cz + 0.012, PI / 2); champion(K, f, 4, 1, 0.065, FL, cz - 0.012, -PI / 2); folk(K, f, 0.04, cz - 0.16, 0.2, 0xf4f4f0, { y: FL, legs: 0x2a2a30, L: [-0.07, FL + 0.13, 0.03], R: [0.07, FL + 0.13, 0.03] }); }
  crowd4(f, K, o, cz, RED, BLUE, YEL); rim(f, K, o, A, h, RED, BLUE, YEL); plaza(f, K, fz, RED, BLUE, YEL, ENAMEL); corners(f, K, RED, BLUE, YEL);
  if (K.far) far4(K.far(), LEATHER, ENAMEL, RED, BLUE, YEL, A, h, FL);
}
/** Étoile à cinq branches, face vers +z */
function star5(r: number) { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 5) * PI, d = k % 2 ? r * 0.44 : r; if (k) s.lineTo(Math.sin(a) * d, Math.cos(a) * d); else s.moveTo(0, d); } return new THREE.ShapeGeometry(s); }

/** Le public en quatre rangs, celui qui dort malgré le vacarme, les deux qui se battent pour de bon, les juges et leurs notes */
function crowd4(f: Lean, K: ModelKit, o: Oval, cz: number, RED: number, BLUE: number, YEL: number) {
  const COL = [RED, BLUE, YEL, WHITE, 0x3a3a44, 0x4fa860, 0xe87a3c, 0x8a3a8a];
  for (const [r, y, n, sd] of [[0.64, 0.065, 13, 41], [0.76, 0.13, 15, 42], [0.88, 0.2, 17, 43], [1.0, 0.27, 19, 44]]) for (let i = 0; i < n; i++) { if (H(i, sd) < 0.1) continue; const t = ((i + 0.5 * (sd % 2)) / n) * PI * 2, c = COL[Math.floor(H(i, sd + 1) * 8)]; fan(K, f, o.x(r, t), y, o.z(r, t), o.ry(t) + PI, c, H(i, sd + 2) > 0.74, H(i, sd + 3) > 0.86 ? (o.x(r, t) < 0 ? RED : BLUE) : -1); }
  for (let k = 0; k < 3; k++) { const x = -0.15 + k * 0.15; f.box(0.13, 0.05, 0.05, x, 0, cz + 0.35, WHITE); fan(K, f, x, 0.03, cz + 0.4, PI, 0x2a2a30); f.sub(x, cz + 0.36, PI + (k - 1) * 0.1).box(0.05, 0.042, 0.004, 0, 0.058, 0.01, k === 1 ? 0xf2c23a : 0xffffff); }
  { const g = up(f, 0.0).sub(-0.36, cz - 0.02, PI / 2); folk(K, g, 0, 0, 0, RED, { legs: 0x2a2a30, hat: 'cap', hatColor: RED, L: [-0.04, 0.18, 0.03], R: [0.06, 0.18, 0.05], work: { s: 1, amp: 0.7, freq: 1.5, axis: [1, 0, 0], tool: (h, w) => h.box(0.06, 0.07, 0.006, w[0], w[1] - 0.05, w[2] + 0.01, WHITE) } }); f.cup(0.03, 0.025, 0.04, 7, -0.37, 0, cz + 0.12, 0xc8d0d8); f.box(0.05, 0.05, 0.05, -0.33, 0, cz + 0.2, 0x8a6a4a); }
  { const g = f.sub(0.37, cz + 0.06, -PI / 2); folk(K, g, 0, 0, 0, 0xf2c23a, { legs: 0xf2c23a, bald: true, beard: [0x3a2418, 0.012, 0.044], L: [-0.045, 0.21, 0], R: [0.045, 0.21, 0] }); g.box(0.13, 0.09, 0.006, 0, 0.205, 0.004, WHITE); g.plate(0.03, 0.06, 0.003, 0, 0.22, 0.008, INK); }
}

/** Le bord de la ceinture : les deux gants géants qui se cognent devant l'écran, les projecteurs, les caméras, le drapeau */
function rim(f: Lean, K: ModelKit, o: Oval, A: number, h: number, RED: number, BLUE: number, YEL: number) {
  for (let k = 0; k < 8; k++) { const t = ((k + 0.5) * PI) / 4, g = f.sub(o.x(1.1, t), o.z(1.1, t), o.ry(t) + PI); g.box(0.09, 0.05, 0.03, 0, h + 0.045, 0, 0x3a3a42, false, 0); g.plate(0.075, 0.036, 0.006, 0, h + 0.052, 0.016, 0xfff4d0, 'neon'); for (const s of [-1, 1]) g.shell('tb', 0.008, 0.05, 0.008, s * 0.03, h, 0, 0x3a3a42); }
  // l'écran et le score, au fond
  { const z = o.z(1.2, PI); for (const s of [-1, 1]) f.box(0.04, 0.3, 0.04, s * 0.32, h, z - 0.03, 0x4a4e58); f.box(0.86, 0.36, 0.05, 0, h + 0.2, z - 0.03, 0x1a1a22); f.plate(0.8, 0.3, 0.006, 0, h + 0.23, z - 0.002, 0x22306a, 'neon'); for (const [s, c] of [[-1, 0xff5a4a], [1, 0x4ae8ff]]) { f.plate(0.3, 0.022, 0.006, s * 0.22, h + 0.485, z + 0.002, 0x3a3a5a, 'neon'); f.plate(s < 0 ? 0.24 : 0.11, 0.022, 0.006, s * (s < 0 ? 0.25 : 0.315), h + 0.485, z + 0.006, c, 'neon'); f.plate(0.05, 0.1, 0.006, s * 0.09, h + 0.27, z + 0.004, c, 'neon'); f.plate(0.034, 0.034, 0.006, s * 0.09, h + 0.38, z + 0.004, c, 'neon'); f.plate(0.06, 0.02, 0.006, s * 0.05, h + 0.33, z + 0.004, c, 'neon'); } f.shell('rlbtf', 0.8, 0.28, 0.006, 0, h + 0.24, z - 0.058, RED); f.add(star5(0.1).rotateY(PI), 0, h + 0.38, z - 0.063, YEL); }
  // les deux gants sur leurs bras à ciseaux : ils frappent ensemble (`fan`, un temps commun)
  for (const s of [-1, 1]) { const t = PI - s * 0.52, x = o.x(1.2, t), z = o.z(1.2, t), y = h + 0.36, c = s < 0 ? RED : BLUE; f.box(0.16, 0.06, 0.14, x + s * 0.1, h, z, 0x3a3a42); f.box(0.05, 0.3, 0.05, x + s * 0.14, h + 0.05, z, 0x8a929a); const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); for (let k = 0; k < 3; k++) for (const u of [-1, 1]) g.tube([x + s * (0.14 - k * 0.055), y - u * 0.04, z], [x + s * (0.085 - k * 0.055), y + u * 0.04, z], 0.007, 0xc8d0d8, false, 4); glove(g, x - s * 0.14, y, z, 0.125, -s, c); }; if (K.fan) K.fan(draw, f.w(x + s * 0.14, h + 0.05, z), [0, 0, 1], s * 0.13, 0.7, 0); else draw(f.p); }
  for (const s of [-1, 1]) { const t = s * 0.75, x = o.x(1.2, t), z = o.z(1.2, t); folk(K, f, x, z, PI + t * 0.7, 0x3a3a44, { y: h + 0.01, legs: 0x3a4a6a, hat: 'cap', hatColor: s < 0 ? RED : BLUE, L: [-0.03, h + 0.15, 0.05], R: [0.03, h + 0.15, 0.05] }); f.sub(x, z, PI + t * 0.7).box(0.04, 0.04, 0.09, 0, h + 0.145, 0.06, 0x26262e); }
  { const x = o.x(1.22, 1.45), z = o.z(1.22, 1.45); f.tube([x, h, z], [x, h + 0.42, z], 0.006, 0xc8d0d8, false, 4); f.box(0.17, 0.1, 0.005, x + 0.086, h + 0.31, z, TEAM_FLAG); }
}

/** Le parvis : le nez à nez des champions et leur promoteur, la pesée derrière la serviette, les fans, le vendeur de mains en mousse */
function plaza(f: Lean, K: ModelKit, fz: number, RED: number, BLUE: number, YEL: number, ENAMEL: number) {
  // le nez à nez : aucun ne veut cligner des yeux ; le promoteur, ses cheveux au plafond, tend le micro
  { const g = f.sub(-0.42, 1.21, 0.15); g.box(0.3, 0.03, 0.17, 0, 0, 0, 0x2a2a34); g.plate(0.3, 0.008, 0.004, 0, 0.012, 0.086, YEL, 'neon'); for (const s of [-1, 1]) { const k = folk(K, g, s * 0.035, 0, (-s * PI) / 2, s < 0 ? RED : BLUE, { y: 0.03, legs: SKIN[s < 0 ? 1 : 2], skin: SKIN[s < 0 ? 1 : 2], bald: s < 0, hair: 0xd8b060, L: [-0.06, 0.11, 0.012], R: [0.06, 0.11, 0.012] }); k.box(0.06, 0.03, 0.04, 0, 0.09, 0, s < 0 ? RED : BLUE); for (const u of [-1, 1]) k.ball(0.02, u * 0.06, 0.11, 0.012, s < 0 ? RED : BLUE); }
    const d = folk(K, g, 0, -0.055, 0, 0x6a2a8a, { y: 0.03, legs: 0x4a1a6a, hair: 0xe0dce4, L: [-0.06, 0.2, 0.05], R: [0.05, 0.21, 0.05] }); d.shell('b', 0.046, 0.055, 0.04, 0, 0.205, -0.002, 0xe0dce4); d.box(0.012, 0.012, 0.03, 0.05, 0.215, 0.065, INK); }
  // la pesée : le grand maigre se cache derrière la serviette, tout nu sur la balance, le juge ajuste ses lunettes
  { const g = f.sub(0.42, 1.22, -0.12); g.box(0.09, 0.02, 0.09, 0, 0, 0, 0x8a929a); g.box(0.016, 0.2, 0.016, 0, 0, -0.05, 0x8a929a); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 9).rotateX(PI / 2), 0, 0.225, -0.05, WHITE); folk(K, g, 0, 0, 0, SKIN[2], { y: 0.02, legs: SKIN[2], skin: SKIN[2], hair: 0xc8602a, L: [-0.014, 0.17, 0.03], R: [0.014, 0.17, 0.03] }); g.box(0.15, 0.11, 0.006, 0, 0.045, 0.045, WHITE); g.plate(0.15, 0.014, 0.002, 0, 0.06, 0.05, 0x7ac0e0); for (const s of [-1, 1]) folk(K, g, s * 0.12, 0.045, -s * 0.5, s < 0 ? 0x2a2a34 : ENAMEL, { legs: 0x2a2a34, L: s > 0 ? [-0.045, 0.145, 0.0] : undefined, R: s < 0 ? [0.045, 0.145, 0.0] : undefined }); folk(K, g, -0.02, 0.17, PI, 0xe8e4dc, { legs: 0x4a4a56, bald: true, hair: 0x8a8a90, L: [-0.014, 0.16, 0.03], R: [0.04, 0.13, 0.05] }); }
  // l'entrée : le videur, le petit et sa main en mousse plus grande que lui
  { folk(K, f, 0.2, fz + 0.13, 0.2, 0x26262e, { legs: 0x26262e, bald: true, L: [-0.02, 0.1, 0.03], R: [0.02, 0.1, 0.03] }); folk(K, f, -0.06, fz + 0.3, PI, RED, { legs: 0x3a4a6a, hat: 'cap', hatColor: RED, step: 0.03, L: [-0.055, 0.08, 0.02], R: [0.05, 0.1, 0.03] }); const c = f.sub(0.05, fz + 0.31, PI, 0.72); folk(K, c, 0, 0, 0, YEL, { legs: 0x3a4a6a, L: [-0.045, 0.1, 0.02], R: [0.05, 0.2, 0.02] }); foam(c, 0.05, 0.19, 0.02, 1.5, BLUE); }
  { const g = f.sub(0.84, 1.23, -0.25); g.box(0.2, 0.1, 0.09, 0, 0, 0, BLUE); g.box(0.22, 0.012, 0.11, 0, 0.1, 0, WHITE); for (const s of [-1, 1]) g.shell('tb', 0.012, 0.22, 0.012, s * 0.1, 0.1, -0.03, 0xc8d0d8); for (let k = 0; k < 4; k++) g.shell('b', 0.06, 0.014, 0.16, -0.09 + k * 0.06, 0.32, 0.01, k % 2 ? WHITE : RED); for (const [x, c] of [[-0.06, RED], [0, YEL], [0.06, 0x4fa860]]) foam(g, x, 0.115, 0, 0.8, c); folk(K, g, 0.0, -0.09, 0, 0xe87a3c, { legs: 0x3a4a6a, hat: 'cap', hatColor: YEL, L: [-0.05, 0.13, 0.03], R: [0.06, 0.25, 0.02] }); foam(g, 0.06, 0.25, -0.07, 0.9, RED); }
}
/** Main en mousse, l'index levé */
function foam(f: Lean, x: number, y: number, z: number, s: number, c: number) { f.box(0.05 * s, 0.05 * s, 0.014 * s, x, y, z, c); f.box(0.015 * s, 0.055 * s, 0.014 * s, x - 0.012 * s, y + 0.05 * s, z, c); f.box(0.016 * s, 0.018 * s, 0.014 * s, x + 0.032 * s, y + 0.016 * s, z, c); }

/** Les quatre coins : la petite et le sac de frappe où s'accroche l'entraîneur, le kangourou contre la grand-mère, les marches, le car */
function corners(f: Lean, K: ModelKit, RED: number, BLUE: number, YEL: number) {
  // devant à gauche : le portique ; à chaque coup de la petite, le gros entraîneur s'envole avec le sac
  { const g = f.sub(-1.16, 1.16, 0.45); for (const s of [-1, 1]) for (const d of [-1, 1]) g.tube([s * 0.2, 0, d * 0.09], [s * 0.17, 0.46, 0], 0.009, 0x5a6068, false, 4); g.tube([-0.19, 0.46, 0], [0.19, 0.46, 0], 0.01, 0x5a6068, false, 4);
    const pv = g.w(0, 0.46, 0), a = g.on((K.swing ?? K.sway)(pv, [Math.sin(0.45), 0, Math.cos(0.45)], 0.32, 0.5), pv); a.tube([0, 0.46, 0], [0, 0.35, 0], 0.004, IRON, false, 3); a.cyl(0.042, 0.042, 0.2, 8, 0, 0.15, 0, RED); for (const y of [0.18, 0.3]) a.wall(0.0435, 0.0435, 0.012, 8, 0, y, 0, WHITE);
    { const k: ModelKit = { sway: K.sway, turn: K.turn, smoke: K.smoke }, e = folk(k, a, -0.075, 0, PI / 2, 0x8a8e96, { y: 0.12, legs: 0x4a4e58, bald: true, step: 0.035, L: [-0.045, 0.27, 0.07], R: [0.045, 0.25, 0.07] }); e.ball(0.034, 0, 0.205, 0.008, 0x8a8e96, false, 1, 0.9, 0.8); }
    const c = g.sub(0.125, 0, -PI / 2, 0.8); folk(K, c, 0, 0, 0, 0xf06aa0, { legs: 0x3a3a48, hair: 0x3a2418, long: true, step: 0.035, L: [-0.03, 0.14, 0.06], R: [0.03, 0.15, 0.05], work: { s: 1, amp: 0.5, freq: 1, axis: [1, 0, 0], tool: (h, w) => h.ball(0.024, w[0], w[1], w[2] + 0.012, BLUE) } }); c.ball(0.024, -0.03, 0.14, 0.07, BLUE); for (const s of [-1, 1]) c.box(0.014, 0.05, 0.014, s * 0.026, 0.13, -0.012, 0x3a2418); }
  // devant à droite : le kangourou de cirque a trouvé à qui parler
  { const g = f.sub(1.16, 1.12, -0.2), R = 0xb87a4a; g.add(new THREE.CircleGeometry(0.2, 12).rotateX(-PI / 2), 0, 0.0025, 0, 0xe8dcc0); g.add(new THREE.RingGeometry(0.185, 0.2, 12).rotateX(-PI / 2), 0, 0.004, 0, RED);
    { const k = g.sub(-0.085, -0.03, PI / 2); limb(k, [0, 0.055, -0.03], [0, 0.17, 0.015], 0.046, 0.026, R, 6); k.ball(0.03, 0, 0.055, -0.035, R, false, 1.5, 1.2, 1.3); limb(k, [0, 0.04, -0.06], [0, 0.012, -0.17], 0.02, 0.006, R, 5); k.box(0.028, 0.03, 0.05, 0, 0.19, 0.035, R); k.box(0.018, 0.018, 0.02, 0, 0.188, 0.066, dk(R, 0.7)); for (const s of [-1, 1]) { k.shell('b', 0.012, 0.045, 0.008, s * 0.012, 0.215, 0.016, R, false, -s * 0.2); k.box(0.02, 0.012, 0.075, s * 0.032, 0, 0.0, dk(R, 0.85)); k.tube([s * 0.02, 0.14, 0.02], [s * 0.03, 0.12, 0.07], 0.007, R, false, 4); k.ball(0.022, s * 0.03, 0.125, 0.08, YEL); } }
    folk(K, g, 0.09, 0.02, -PI / 2, 0x7a9ac8, { skirt: 0x5a6a9a, hair: 0xe8e4ec, L: [-0.03, 0.14, 0.06], R: [0.05, 0.2, 0.0], work: { s: 1, amp: 0.8, freq: 1.2, axis: [1, 0, 0], tool: (h, w) => { h.tube(w, [w[0], w[1] - 0.045, w[2] + 0.01], 0.003, INK, false, 3); h.box(0.05, 0.04, 0.022, w[0], w[1] - 0.085, w[2] + 0.01, 0x8a2a3a); } } }).ball(0.017, 0, 0.19, -0.012, 0xe8e4ec); }
  // au fond à gauche : les marches, le boxeur en survêtement les bras au ciel, les gamins derrière lui
  { const g = f.sub(-1.17, -1.12, 0.7); for (let k = 0; k < 4; k++) g.box(0.36, 0.045, 0.32 - k * 0.07, 0, k * 0.045, -k * 0.035, k % 2 ? 0xc8c4bc : 0xd8d4cc); folk(K, g, 0, -0.1, 0, 0x9a9ea8, { y: 0.18, legs: 0x9a9ea8, hat: 'cap', hatColor: 0x3a3a44, L: [-0.06, 0.38, 0], R: [0.06, 0.38, 0] }); for (const [x, z, y, c] of [[-0.1, 0.02, 0.09, YEL], [0.09, 0.1, 0.045, 0x4fa860]]) { const k = up(g, y).sub(x, z, PI, 0.72); folk(K, k, 0, 0, 0, c, { legs: 0x3a4a6a, step: 0.045, L: [-0.05, 0.22, 0.02], R: [0.05, 0.22, 0.02] }); } }
  // au fond à droite : le car de la télévision, sa parabole
  { const g = f.sub(1.16, -1.13, -0.75); g.box(0.36, 0.17, 0.16, 0, 0.035, 0, WHITE); g.plate(0.36, 0.03, 0.004, 0, 0.09, 0.08, RED); g.box(0.09, 0.075, 0.164, 0.14, 0.115, 0, 0x7ab0c8); for (const x of [-0.11, 0.11]) for (const s of [-1, 1]) g.sub(x, s * 0.082, (s * PI) / 2 - PI / 2).add(new THREE.CircleGeometry(0.036, 8), 0, 0.036, 0.003, INK); g.shell('b', 0.02, 0.06, 0.02, -0.08, 0.205, 0, 0x8a929a); g.add(new THREE.SphereGeometry(0.085, 8, 3, 0, PI * 2, 0, 1.0).rotateX(PI - 0.9), -0.08, 0.35, 0.03, 0xd8dce2); g.add(new THREE.SphereGeometry(0.083, 8, 3, 0, PI * 2, 0, 1.0).scale(-1, 1, 1).rotateX(PI - 0.9), -0.08, 0.35, 0.03, 0xb8bcc4); g.plate(0.09, 0.05, 0.004, -0.08, 0.13, 0.081, 0xffe2a0, true); }
}

function far4(q: Parts, LEATHER: number, ENAMEL: number, RED: number, BLUE: number, YEL: number, A: number, h: number, FL: number) {
  const f = new Lean(q), cz = arenaBout(4).cz, o = new Oval(f, cz, 0.8, 18), COL = [RED, BLUE, YEL, WHITE, 0x3a3a44, 0x4fa860], fz = cz + A * 0.8;
  f.add(new THREE.PlaneGeometry(2.86, 0.62).rotateX(-PI / 2), 0, -0.002, 1.13, 0xc8c6c0); o.band(A, h, 0, LEATHER); o.band(A + 0.008, 0.02, 0.035, GOLD); o.band(A + 0.008, 0.02, h - 0.05, GOLD); o.flat(1.07, A + 0.012, h + 0.005, dk(LEATHER, 1.35)); o.slope(0.58, 0.04, 0.8, 0.16, RED); o.slope(0.8, 0.16, 1.07, 0.315, BLUE); o.band(1.07, h - 0.31, 0.31, 0x8a8e96, false, true); o.flat(0, 0.6, 0.003, 0x34343e);
  for (let k = 0; k < 20; k++) { const r = k % 2 ? 0.74 : 0.95, t = (k / 20) * PI * 2; f.sub(o.x(r, t), o.z(r, t), o.ry(t)).box(0.1, 0.07, 0.04, 0, k % 2 ? 0.12 : 0.23, 0, COL[k % 6]); }
  f.box(0.52, FL, 0.52, 0, 0, cz, 0x4a86d0); for (const s of [-1, 1]) { f.box(0.47, 0.012, 0.012, 0, FL + 0.1, cz + s * 0.235, RED); f.box(0.012, 0.012, 0.47, s * 0.235, FL + 0.1, cz, BLUE); }
  for (const t of [0.92, 1.62, -0.92, -1.62]) { const g = f.sub(o.x(A, t), o.z(A, t), o.ry(t)); g.add(new THREE.CircleGeometry(0.15, 8).scale(1.3, 1, 1), 0, 0.2, 0.03, GOLD); g.add(new THREE.CircleGeometry(0.1, 8).scale(1.3, 1, 1), 0, 0.2, 0.035, t > 0 ? BLUE : RED); }
  { const g = f.sub(0, fz); g.add(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 14).rotateX(PI / 2).scale(1.32, 1, 1), 0, 0.3, 0.01, GOLD); g.add(new THREE.CircleGeometry(0.24, 12).scale(1.32, 1, 1), 0, 0.3, 0.034, ENAMEL); neonWord(sign(g), 'KO', 0, 0.3, 0.04, 2.9, 0xffe24a, 0xffe24a); g.plate(0.3, 0.17, 0.02, 0, 0, 0.04, 0xd8f0ff, true); } f.box(0.3, 0.006, 0.46, 0, 0, fz + 0.28, RED);
  { const z = o.z(1.2, PI); f.box(0.86, 0.36, 0.05, 0, h + 0.2, z - 0.03, 0x1a1a22); f.plate(0.8, 0.3, 0.006, 0, h + 0.23, z, 0x22306a, 'neon'); for (const [s, c] of [[-1, 0xff5a4a], [1, 0x4ae8ff]]) f.plate(0.06, 0.15, 0.006, s * 0.09, h + 0.27, z + 0.004, c, 'neon'); for (const s of [-1, 1]) { const t = PI - s * 0.52, x = o.x(1.2, t), w = o.z(1.2, t); f.box(0.05, 0.36, 0.05, x + s * 0.14, h, w, 0x8a929a); glove(f, x - s * 0.14, h + 0.36, w, 0.125, -s, s < 0 ? RED : BLUE, WHITE, 0); } }
  [[-0.42, 1.21, RED], [-0.36, 1.21, BLUE], [-0.4, 1.15, 0x6a2a8a], [0.42, 1.22, WHITE], [0.3, 1.25, 0x2a2a34], [0.54, 1.25, ENAMEL], [1.26, 1.14, 0x7a9ac8], [1.08, 1.1, 0xb87a4a], [-1.0, 1.1, 0xf06aa0], [0.84, 1.14, 0xe87a3c]].forEach(([x, z, c]) => blob(f, x, z, 0.04, c)); f.box(0.2, 0.32, 0.1, 0.84, 0, 1.23, BLUE); f.sub(-1.17, -1.12, 0.7).box(0.36, 0.16, 0.24, 0, 0, 0, 0xd0ccc4); blob(f, -1.23, -1.2, 0.17, 0x9a9ea8); f.sub(1.16, -1.13, -0.75).box(0.36, 0.2, 0.16, 0, 0, 0, WHITE);
}

/* ------------------------------------------- Futuriste : l'arène des robots ------------------------------------------- */
const STEEL = 0xc8d0d8, JOINT = 0x3a3e4a, DESK = 0x5a6680, T5 = 2 * PI;
/** Phalange : un bloc de `w` × `d`, du point `a` au point `b` ([vers le dehors, hauteur]) d'un repère tourné vers le dehors */
function phal(f: Lean, a: [number, number], b: [number, number], w: number, d: number, c: number, cut = 0.03) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); f.add(new THREE.BoxGeometry(w, L - cut * 2, d), 0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, c, false, 0, Math.atan2(b[0] - a[0], b[1] - a[1]));
}
/** Les articulations d'un doigt haut de `h` et recourbé de `k`, puis sa pointe */
const joints = (h: number, k: number): [number, number][] => [[0.0, 0.26], [0.13, 0.26 + 0.44 * h], [0.09, 0.26 + 0.8 * h], [-0.1 * k, 0.26 + 1.04 * h], [-0.33 * k, 0.26 + 1.05 * h]];
/** Bout du doigt : la dernière phalange, son coussinet de caoutchouc, l'ongle verni de `nail` (à moitié seulement si `half`) */
function tip(f: Lean, j: [number, number][], w: number, c: number, nail: number, half = false) {
  const a = j[3], b = j[4], mid = (a[0] + b[0]) / 2 - 0.02, n = (z0: number, z1: number, k: number) => f.box(w * 0.6, 0.014, Math.abs(z1 - z0), 0, a[1] + 0.066, (z0 + z1) / 2, k);
  phal(f, a, b, w * 0.92, 0.13, c, 0.02); phal(f, [a[0] - 0.08, a[1] - 0.07], [b[0] + 0.01, b[1] - 0.07], w * 0.7, 0.03, JOINT, 0.01); n(b[0] - 0.035, half ? mid : a[0] - 0.08, nail); if (half) n(mid, a[0] - 0.08, 0xe8e4dc);
}
/** Petit robot : `c` le corps, `eye` son regard qui luit ; assis si `sit`, une antenne ; les mains vont où disent `L` et `R` */
function bot(f0: Lean, x: number, z: number, ry: number, c: number, eye: number, o: { y?: number; sit?: boolean; L?: V3; R?: V3 } = {}) {
  const f = up(f0, o.y ?? 0).sub(x, z, ry), h = o.sit ? 0.02 : 0.065;
  for (const s of [-1, 1]) { if (o.sit) f.box(0.018, 0.018, 0.06, s * 0.018, h, 0.03, JOINT); else f.shell('t', 0.02, 0.066, 0.026, s * 0.018, 0, 0, JOINT); f.tube([s * 0.036, h + 0.065, 0], (s < 0 ? o.L : o.R) ?? [s * 0.052, h + 0.005, 0.012], 0.008, JOINT, false, 3); }
  f.box(0.064, 0.075, 0.046, 0, h, 0, c); f.plate(0.03, 0.02, 0.003, 0, h + 0.03, 0.0235, STEEL); f.box(0.05, 0.036, 0.042, 0, h + 0.084, 0, STEEL); f.plate(0.036, 0.013, 0.004, 0, h + 0.096, 0.0215, eye, 'neon'); f.shell('tb', 0.004, 0.028, 0.004, 0.014, h + 0.12, 0, JOINT); f.ball(0.007, 0.014, h + 0.152, 0, eye, 'neon'); return f;
}
/** Les cinq doigts : l'angle, la hauteur, le recourbé, la largeur, l'ongle (0 nu, 1 verni, 2 à moitié) ; l'index tapote */
const FINGERS: [number, number, number, number, 0 | 1 | 2][] = [[-1.2, 0.62, 1.1, 0.23, 1], [PI + 1.05, 0.98, 1, 0.2, 1], [PI + 0.44, 1.14, 1, 0.21, 1], [PI - 0.18, 1.05, 1, 0.2, 2], [PI - 0.78, 0.8, 1, 0.17, 0]];

function age5(p: Parts, K: ModelKit, v: number, bare: boolean) {
  const f = new Lean(p), b = arenaBout(5), cz = b.cz, FL = b.y - 0.012, o = new Oval(f, cz, 0.86, 24), T = T5, SHELL = [0xe8ecf0, 0x4a5f8a, 0xf0b63a][v], TRIM = [0xf07a3a, 0xe8ecf0, 0x3a3e4a][v], N1 = [0xff8a3a, 0x4ae8ff, 0xff5a6a][v], N2 = [0x4ae8ff, 0xffb84a, 0x4ae8ff][v], NAIL = [0xff3a7a, 0xff5aa0, 0x9a4ae8][v];
  // le bitume crevé : les dalles soulevées par la main, les fissures d'où sort la lumière
  ground(f, 0, cz, 1.36, 1.3, 0x5c6270, 91, -0.004, 30, 6); f.add(new THREE.PlaneGeometry(2.84, 0.66).rotateX(-PI / 2), 0, -0.0025, 1.12, 0x6c7280);
  for (let k = 0; k < 15; k++) { const t = 0.62 + (k / 14) * (T - 1.24), r = 1.03 + H(k, 92) * 0.12, g = f.sub(o.x(r, t), o.z(r, t), o.ry(t)); g.add(new THREE.BoxGeometry(0.2 + H(k, 93) * 0.1, 0.03, 0.15 + H(k, 94) * 0.06), 0, 0.045, 0, k % 2 ? 0x7a8090 : 0x6c7280, false, (H(k, 95) - 0.5) * 0.4, 0.45 + H(k, 96) * 0.3); if (k % 2) g.add(new THREE.CircleGeometry(0.14, 3).scale(0.16, 1, 1).rotateX(-PI / 2), 0.1, 0.003, 0.14, N1, 'neon', 0, 0, (H(k, 97) - 0.5) * 0.9); }
  // la paume : ses plaques, son liseré, la fosse cerclée de lumière, les gradins
  for (let k = 0; k < 8; k++) f.add(new THREE.CylinderGeometry(1.27, 1.12, 0.36, 3, 1, true, (k * PI) / 4 + 0.012, PI / 4 - 0.024).translate(0, 0.18, 0).scale(1, 1, 0.86), 0, 0.27, cz, k % 2 ? SHELL : dk(SHELL, 0.9));
  f.add(new THREE.CylinderGeometry(1.1, 0.9, 0.3, 24, 1, true).translate(0, 0.15, 0).scale(1, 1, 0.86), 0, 0, cz, JOINT); o.band(1.125, 0.022, 0.255, N1, 'neon'); o.band(1.278, 0.03, 0.62, TRIM); o.flat(1.2, 1.278, 0.648, TRIM); o.band(1.2, 0.03, 0.62, dk(SHELL, 0.8), false, true);
  o.flat(0, 0.66, FL, 0x667084); for (const [r, c] of [[0.6, N1], [0.36, N2]]) f.add(new THREE.RingGeometry(r - 0.012, r, 24).rotateX(-PI / 2).scale(1, 1, 0.86), 0, FL + 0.002, cz, c, 'neon'); f.add(new THREE.PlaneGeometry(0.014, 0.98).rotateX(-PI / 2), 0, FL + 0.002, cz, STEEL); o.band(0.66, 0.34 - FL, FL, 0x5c657a, false, true); o.band(0.655, 0.016, 0.3, N2, 'neon', true); o.band(0.655, 0.012, 0.12, N1, 'neon', true);
  for (let k = 0; k < 8; k++) o.slope(0.66, 0.329, 1.2, 0.625, k % 2 ? 0x4a5468 : 0x5a6680, false, (k * PI) / 4, PI / 4, 3); for (const r of [0.875, 1.045]) f.add(new THREE.RingGeometry(r - 0.007, r + 0.007, 24).rotateX(-PI / 2).scale(1, 1, 0.86), 0, 0.335 + (r - 0.66) * 0.548, cz, r < 1 ? N2 : N1, 'neon');
  if (!bare) { champion(K, f, 5, 0, -0.16, FL - 0.018, cz + 0.02, PI / 2, 1.1); champion(K, f, 5, 1, 0.16, FL - 0.018, cz - 0.02, -PI / 2, 1.1); }
  const COL = [0xf07a3a, 0x4a8ae0, 0xe8ecf0, 0x9a4ae8, 0x4fc88a, 0xf2c23a]; for (const [r, y, n, sd] of [[0.73, 0.367, 15, 101], [0.8, 0.406, 16, 102], [0.96, 0.493, 20, 103], [1.13, 0.587, 22, 104]]) for (let i = 0; i < n; i++) { if (H(i, sd) < 0.14) continue; const t = ((i + 0.5 * (sd % 2)) / n) * T; fan(K, f, o.x(r, t), y, o.z(r, t), o.ry(t) + PI, COL[Math.floor(H(i, sd + 1) * 6)], H(i, sd + 2) > 0.76, H(i, sd + 3) > 0.66 ? -2 : -1); }
  fingers(f, K, o, SHELL, TRIM, NAIL, N1); palm(f, K, o, SHELL, N1, N2); portal(f, K, SHELL, N1, N2); fair(f, K, N1, N2);
  if (K.far) far5(K.far(), SHELL, TRIM, NAIL, N1, N2, FL);
}

/** La main géante : ses doigts, la bague, le pansement, la manucure en cours et son flacon à la bonne taille */
function fingers(f0: Lean, K: ModelKit, o: Oval, SHELL: number, TRIM: number, NAIL: number, N1: number) {
  FINGERS.forEach(([t, h, k, w, nail], i) => {
    const f = f0.sub(o.x(1.24, t), o.z(1.24, t), o.ry(t)), j = joints(h, k), col = nail ? NAIL : 0xe8e4dc;
    for (let n = 0; n < 3; n++) { const e = n > 1; phal(f, j[n], j[n + 1], w, 0.15, SHELL); phal(f, [j[n][0] + 0.06, j[n][1] + 0.05], [j[n + 1][0] + (e ? 0.02 : 0.06), j[n + 1][1] + (e ? 0.02 : -0.05)], w * 0.6, 0.06, TRIM); }
    for (let n = 1; n < 4; n++) { f.add(new THREE.CylinderGeometry(0.066, 0.066, w * 1.08, 8).rotateZ(PI / 2), 0, j[n][1], j[n][0], JOINT); for (const s of [-1, 1]) f.sub(s * w * 0.545, j[n][0], (s * PI) / 2).add(new THREE.CircleGeometry(0.026, 6), 0, j[n][1], 0.002, N1, 'neon'); }
    f.tube([0, j[1][1] - 0.13, j[1][0] - 0.09], [0, j[2][1] - 0.1, j[2][0] - 0.1], 0.013, STEEL, false, 5);
    if (i === 1) { const pv = f.w(0, j[3][1], j[3][0]); tip(f.on((K.swing ?? K.sway)(pv, [Math.cos(f.ry), 0, -Math.sin(f.ry)], 0.16, 0.9), pv), j, w, SHELL, col); } else tip(f, j, w, SHELL, col, nail === 2);
    if (i === 3) { f.box(w * 1.14, 0.045, 0.18, 0, j[1][1] + 0.12, j[1][0] - 0.02, GOLD); for (const [z, r] of [[0.09, 0.05], [-0.12, 0.036]]) f.add(new THREE.OctahedronGeometry(r), 0, j[1][1] + 0.14, j[1][0] + z, 0x7ae8ff, 'neon'); }
    if (i === 4) { f.box(w * 1.08, 0.1, 0.17, 0, j[1][1] + 0.08, j[1][0] - 0.014, 0xe8b894); f.box(w * 0.5, 0.06, 0.18, 0, j[1][1] + 0.1, j[1][0] - 0.014, 0xf4ead8); }
  });
  // la manucure : le peintre sur sa plateforme volante, au rouleau, un ongle à moitié fait
  { const [t, h, k] = FINGERS[3], j = joints(h, k), g = up(f0.sub(o.x(1.24, t), o.z(1.24, t), o.ry(t)), j[4][1]).sub(0.2, j[4][0] - 0.02, -PI / 2); g.cyl(0.075, 0.05, 0.022, 8, 0, 0, 0, STEEL); g.wall(0.045, 0.02, 0.02, 8, 0, -0.02, 0, 0x4ae8ff, 'neon'); g.cup(0.022, 0.02, 0.034, 6, -0.045, 0.022, 0.02, NAIL);
    folk(K, g, 0, 0, 0, 0xf4f4f0, { y: 0.022, legs: 0xf4f4f0, hat: 'cap', hatColor: 0xf2c23a, L: [-0.05, 0.12, 0.03], R: [0.035, 0.15, 0.06], work: { s: 1, amp: 0.35, freq: 0.7, axis: [1, 0, 0], tool: (q, w) => { q.tube(w, [w[0], w[1] - 0.03, w[2] + 0.08], 0.0045, STEEL, false, 3); q.add(new THREE.CylinderGeometry(0.016, 0.016, 0.06, 6).rotateZ(PI / 2), w[0], w[1] - 0.034, w[2] + 0.085, NAIL); } } }); }
  // le flacon de vernis ; son bouchon, posé à côté, sert de tabouret à un robot
  { const g = f0.sub(1.19, -1.1, 0.6); g.cyl(0.13, 0.15, 0.2, 8, 0, 0, 0, NAIL); g.cyl(0.06, 0.13, 0.05, 8, 0, 0.2, 0, dk(NAIL, 0.85)); g.cyl(0.055, 0.055, 0.04, 8, 0, 0.25, 0, 0xf4eef2); g.plate(0.11, 0.07, 0.006, 0, 0.05, 0.146, WHITE); g.add(new THREE.CircleGeometry(0.024, 6), 0, 0.085, 0.153, NAIL); g.cyl(0.05, 0.06, 0.13, 8, -0.2, 0, 0.12, INK); bot(g, -0.2, 0.12, 0.2, 0x4a8ae0, 0x4ae8ff, { y: 0.13, sit: true, L: [-0.02, 0.05, 0.05], R: [0.02, 0.05, 0.05] }); }
}

/** Le devant de la paume : ses lignes, qu'une voyante lit à sa boule, les hublots, la trappe ouverte et son mécanicien */
function palm(f: Lean, K: ModelKit, o: Oval, SHELL: number, N1: number, N2: number) {
  const R = (y: number) => 1.125 + (y - 0.27) * 0.417, at = (t: number, y: number): V3 => [o.x(R(y), t), y, o.z(R(y), t)], on = (t: number, y: number) => f.sub(o.x(R(y), t), o.z(R(y), t), o.ry(t)), TILT = 0.39;
  // les lignes de la main : cœur, tête, vie
  for (const l of [[[0.36, 0.54], [0.55, 0.5], [0.8, 0.51], [1.05, 0.56]], [[0.36, 0.45], [0.6, 0.42], [0.85, 0.43], [1.12, 0.38]], [[0.4, 0.39], [0.56, 0.35], [0.7, 0.3]]] as [number, number][][]) for (let k = 0; k + 1 < l.length; k++) f.tube(at(...l[k]), at(...l[k + 1]), 0.009, N1, 'neon', 4);
  for (let k = 0; k < 16; k++) { const t = 1.32 + (k / 15) * (T5 - 2.64); on(t, 0.5).add(new THREE.CircleGeometry(0.026, 6).rotateX(TILT), 0, 0.5, 0.012, k % 3 ? LIT : N2, k % 3 ? true : 'neon'); }
  { const g = on(-0.3, 0.47); g.add(new THREE.PlaneGeometry(0.2, 0.17).rotateX(TILT), 0, 0.47, 0.012, INK); g.add(new THREE.PlaneGeometry(0.18, 0.15).rotateX(TILT), 0, 0.47, 0.015, TEAM_EMBLEM); }
  // la trappe : les câbles à l'air, l'échelle, le mécanicien et sa lampe à souder
  { const t = -0.66, g = on(t, 0.42); g.add(new THREE.PlaneGeometry(0.2, 0.2).rotateX(TILT), 0, 0.42, 0.012, 0x1a1e2a); g.box(0.2, 0.2, 0.014, -0.19, 0.31, 0.06, dk(SHELL, 0.85), false, 0, 0.9); for (const [x, c] of [[-0.05, 0xd8384a], [0, 0xf2c23a], [0.05, N2]]) { g.tube([x, 0.5, 0.045], [x * 1.4, 0.4, 0.075], 0.007, c, false, 3); g.tube([x * 1.4, 0.4, 0.075], [x * 0.6, 0.35, 0.0], 0.007, c, false, 3); }
    for (const s of [-1, 1]) g.tube([0.02 + s * 0.04, 0, 0.2], [0.02 + s * 0.04, 0.36, 0.04], 0.006, STEEL, false, 3); for (let k = 0; k < 4; k++) g.shell('rl', 0.08, 0.008, 0.008, 0.02, 0.06 + k * 0.08, 0.172 - k * 0.0355, STEEL);
    folk(K, g, 0.02, 0.15, PI, 0xf07a3a, { y: 0.19, legs: 0x3a4a6a, hat: 'helmet', hatColor: 0xf2c23a, L: [-0.03, 0.3, 0.04], R: [0.035, 0.33, 0.05], work: { s: 1, amp: 0.18, freq: 1.7, axis: [1, 0, 0], tool: (q, w) => q.tube(w, [w[0], w[1] + 0.02, w[2] + 0.05], 0.007, JOINT, false, 4) } }); g.add(new THREE.OctahedronGeometry(0.024), -0.015, 0.37, 0.05, 0x9ae8ff, 'neon'); }
  // la voyante : sa table ronde, sa boule, le fiancé inquiet ; de la baguette elle montre la ligne de vie, très longue
  { const g = f.sub(0.64, 1.0, 0.35); g.cup(0.05, 0.075, 0.075, 8, 0, 0, 0, 0x6a2a8a); g.add(new THREE.CircleGeometry(0.052, 8).rotateX(-PI / 2), 0, 0.0755, 0, 0x8a3aa8); g.ball(0.028, 0, 0.105, 0, 0xb87aff, 'neon', 1, 1, 1, 1); const b = bot(g, 0.02, -0.1, 0.2, 0x8a3aa8, 0xffe24a, { y: 0.02, L: [-0.03, 0.09, 0.07], R: [0.075, 0.2, -0.03] }); b.add(new THREE.ConeGeometry(0.05, 0.05, 6, 1, true), 0, 0.195, 0, 0xf2c23a); b.tube([0.075, 0.2, -0.03], [0.1, 0.27, -0.06], 0.004, GOLD, false, 3);
    folk(K, g, -0.03, 0.12, PI, 0x4fa8c8, { legs: 0x3a3e5a, hair: 0x3a2418, L: [-0.014, 0.165, 0.032], R: [0.014, 0.165, 0.032] }); }
}

/** L'entrée, sous la paume : le sas, « VS » en néon entre les deux camps, le tapis roulant, les drapeaux */
function portal(f: Lean, K: ModelKit, SHELL: number, N1: number, N2: number) {
  const z = 1.0; f.box(0.5, 0.25, 0.3, 0, 0, z - 0.15, SHELL); f.box(0.56, 0.036, 0.34, 0, 0.25, z - 0.14, JOINT); f.plate(0.24, 0.2, 0.006, 0, 0, z + 0.001, 0xbfe8f8, true); f.plate(0.012, 0.2, 0.008, 0, 0, z + 0.004, JOINT); f.plate(0.27, 0.014, 0.012, 0, 0.2, z + 0.002, N1, 'neon');
  for (const s of [-1, 1]) { f.plate(0.014, 0.21, 0.012, s * 0.13, 0, z + 0.002, N1, 'neon'); f.plate(0.07, 0.13, 0.006, s * 0.195, 0.05, z + 0.001, s < 0 ? 0xd84a2a : 0x2a6ad8); f.plate(0.03, 0.05, 0.004, s * 0.195, 0.07, z + 0.006, WHITE); f.plate(0.024, 0.024, 0.004, s * 0.195, 0.125, z + 0.006, WHITE); }
  f.box(0.34, 0.15, 0.03, 0, 0.286, z - 0.02, 0x1a1e2a); neonWord(sign(f), 'VS', 0, 0.318, z + 0.002, 1.1, 0xff6a4a, N2); for (const s of [-1, 1]) f.add(new THREE.ConeGeometry(0.03, 0.06, 3).rotateZ((-s * PI) / 2), s * 0.125, 0.36, z + 0.002, s < 0 ? 0xff6a4a : N2, 'neon');
  f.box(0.24, 0.012, 0.42, 0, 0, z + 0.21, 0x2a2e3a); for (let k = 0; k < 5; k++) f.add(new THREE.ConeGeometry(0.05, 0.03, 3).scale(1, 1, 0.12).rotateX(-PI / 2), 0, 0.0135, z + 0.05 + k * 0.08, N2, 'neon');
  for (const s of [-1, 1]) { f.box(0.014, 0.05, 0.42, s * 0.127, 0, z + 0.21, STEEL); f.tube([s * 0.24, 0.286, z - 0.12], [s * 0.24, 0.62, z - 0.12], 0.006, STEEL, false, 4); f.box(0.16, 0.09, 0.005, s * 0.24 + 0.083, 0.52, z - 0.12, s < 0 ? TEAM_FLAG : N1); }
  folk(K, f, 0.02, z + 0.1, PI, 0x9a4ae8, { y: 0.012, legs: 0x3a3e5a, hair: 0x4ae8c8, L: [-0.05, 0.12, 0.02], R: [0.05, 0.12, 0.02] }); bot(f, -0.03, z + 0.28, PI, 0x4fc88a, 0xffe24a, { y: 0.012, R: [0.07, 0.2, 0.01] });
}

/** Le parvis : le bar à huile, l'inscription du grille-pain de la grand-mère, le vaincu dans sa brouette, les robots en charge */
function fair(f: Lean, K: ModelKit, N1: number, N2: number) {
  // le bar à huile : le barman à quatre bras, deux clients, celui qui a trop bu
  { const g = f.sub(-1.06, 1.06, 0.4); g.box(0.44, 0.1, 0.1, 0, 0, 0, 0x3a4a6a); g.box(0.48, 0.014, 0.13, 0, 0.1, 0.004, STEEL); g.plate(0.44, 0.014, 0.004, 0, 0.03, 0.052, N1, 'neon'); for (const s of [-1, 1]) g.shell('tb', 0.014, 0.24, 0.014, s * 0.21, 0.1, -0.1, STEEL); g.box(0.5, 0.05, 0.05, 0, 0.34, -0.1, 0x1a1e2a); g.add(new THREE.ConeGeometry(0.042, 0.075, 6), 0, 0.455, -0.07, 0xf2b83a, 'neon'); g.ball(0.044, 0, 0.415, -0.07, 0xf2b83a, 'neon', 1, 0.9, 0.7);
    const m = bot(g, 0, -0.1, 0, 0xf07a3a, 0xffe24a, { y: 0.02, L: [-0.09, 0.13, 0.06], R: [0.09, 0.13, 0.06] }); for (const s of [-1, 1]) { m.tube([s * 0.034, 0.12, 0], [s * 0.08, 0.2, 0.03], 0.008, JOINT, false, 3); m.cup(0.014, 0.012, 0.028, 5, s * 0.08, 0.2, 0.034, s < 0 ? 0xf2b83a : 0x2a2a30); } for (const [x, c] of [[-0.17, 0xf2b83a], [-0.05, 0x2a2a30], [0.1, 0xf2b83a]]) g.cup(0.014, 0.012, 0.03, 5, x, 0.114, 0.02, c);
    for (const [x, c, e] of [[-0.12, 0x4a8ae0, N2], [0.03, 0x9a4ae8, 0xffe24a]]) { g.cyl(0.026, 0.03, 0.055, 6, x, 0, 0.13, JOINT); bot(g, x, 0.13, PI, c, e, { y: 0.055, sit: true, L: [-0.03, 0.09, 0.07], R: [0.04, 0.08, 0.06] }); }
    const d = g.sub(0.2, 0.17, 0.5); d.box(0.046, 0.036, 0.075, 0, 0.012, 0, 0x4fc88a); d.box(0.042, 0.036, 0.036, 0, 0.012, 0.066, STEEL); d.plate(0.03, 0.008, 0.003, 0, 0.026, 0.085, 0xff5a5a, 'neon'); for (const s of [-1, 1]) { d.tube([s * 0.014, 0.03, -0.036], [s * 0.03, 0.07, -0.06], 0.008, JOINT, false, 3); d.tube([s * 0.024, 0.03, 0.02], [s * 0.07, 0.006, 0.04], 0.007, JOINT, false, 3); } d.add(new THREE.CircleGeometry(0.075, 8).scale(1.2, 0.8, 1).rotateX(-PI / 2), 0.05, 0.003, 0.08, 0x1a1a20); }
  // les inscriptions : la grand-mère et son grille-pain, puis le vieil aspirateur couvert de médailles
  { const g = f.sub(0.98, 1.05, -0.35); g.box(0.26, 0.1, 0.09, 0, 0, -0.06, DESK); g.box(0.29, 0.014, 0.12, 0, 0.1, -0.06, JOINT); g.plate(0.2, 0.05, 0.004, 0, 0.025, -0.013, N2, 'neon'); bot(g, 0.03, -0.16, 0, 0xe8ecf0, 0x4ae8ff, { L: [-0.03, 0.12, 0.06], R: [0.04, 0.12, 0.06] }); g.box(0.05, 0.036, 0.006, -0.08, 0.13, -0.06, N2, 'neon');
    folk(K, g, -0.05, 0.1, PI, 0xd87aa0, { skirt: 0x8a5a9a, hair: 0xe8e4ec, L: [-0.05, 0.12, 0.03], R: [0.05, 0.12, 0.05] }).ball(0.017, 0, 0.19, -0.012, 0xe8e4ec);
    const t = g.sub(0.07, 0.09, 0.2); t.box(0.09, 0.062, 0.055, 0, 0.032, 0, 0xd8dce2); t.shell('b', 0.06, 0.03, 0.012, 0, 0.09, 0, 0xc88a4a); t.plate(0.04, 0.007, 0.003, 0, 0.046, 0.029, INK); for (const s of [-1, 1]) { t.plate(0.014, 0.016, 0.004, s * 0.018, 0.062, 0.0285, 0xff5a4a, 'neon'); t.box(0.02, 0.034, 0.02, s * 0.028, 0, 0, JOINT); t.tube([s * 0.045, 0.07, 0], [s * 0.075, 0.09, 0.03], 0.007, JOINT, false, 3); t.ball(0.022, s * 0.078, 0.095, 0.036, 0xd8352e); }
    const a = g.sub(0.27, 0.12, 0.3); a.add(new THREE.CylinderGeometry(0.046, 0.046, 0.13, 8).rotateX(PI / 2), 0, 0.058, 0, 0xb8443a); a.tube([0, 0.075, 0.06], [0.02, 0.15, 0.09], 0.011, JOINT, false, 4); a.tube([0.02, 0.15, 0.09], [0.05, 0.02, 0.16], 0.009, STEEL, false, 4); a.box(0.07, 0.016, 0.03, 0.05, 0.002, 0.165, JOINT); for (let k = 0; k < 3; k++) { a.plate(0.01, 0.016, 0.003, -0.022 + k * 0.022, 0.066, 0.068, k === 1 ? 0x4a8ae0 : 0xd8352e); a.add(new THREE.CircleGeometry(0.011, 6), -0.022 + k * 0.022, 0.056, 0.072, GOLD); } for (const s of [-1, 1]) { a.sub(s * 0.046, -0.03, (s * PI) / 2).add(new THREE.CircleGeometry(0.028, 7), 0, 0.03, 0.003, INK); a.ball(0.011, s * 0.018, 0.1, 0.05, 0xffe24a, 'neon'); } }
  // le vaincu rentre en pièces dans la brouette, il lève encore le pouce ; le chien de fer garde une de ses jambes
  { const g = f.sub(0.42, 1.27, -0.5), R = 0xd84a2a; g.add(new THREE.CylinderGeometry(0.075, 0.05, 0.06, 4, 1, false, PI / 4).scale(1.3, 1, 1), 0, 0.075, 0, 0x4fc88a); wheel(g, 0.13, 0.036, 0, 0.036, 1, INK, STEEL, 0.016); for (const s of [-1, 1]) g.tube([0.12, 0.045, s * 0.03], [-0.15, 0.1, s * 0.036], 0.006, STEEL, false, 3); g.box(0.07, 0.05, 0.05, 0.02, 0.09, 0.012, R, false, 0.5); g.box(0.022, 0.07, 0.022, 0.06, 0.095, -0.02, JOINT, false, -0.7); g.box(0.05, 0.036, 0.042, -0.026, 0.115, 0, STEEL, false, 0.2, 0.3); g.sub(-0.026, 0, 0.3).plate(0.036, 0.01, 0.003, 0, 0.13, 0.023, 0xffe24a, 'neon', 0.2);
    g.tube([0.03, 0.12, 0.03], [0.045, 0.18, 0.045], 0.008, JOINT, false, 4); g.box(0.022, 0.022, 0.022, 0.045, 0.176, 0.045, R); g.box(0.008, 0.022, 0.008, 0.04, 0.196, 0.045, R); folk(K, g, -0.2, 0, PI / 2, 0xf2c23a, { legs: 0x4a5a7a, hair: 0xc8602a, step: 0.03, L: [-0.036, 0.1, 0.05], R: [0.036, 0.1, 0.05] });
    const d = f.sub(0.68, 1.36, -2.0); d.box(0.034, 0.036, 0.075, 0, 0.032, 0, STEEL); d.box(0.032, 0.032, 0.034, 0, 0.058, 0.05, 0x4a8ae0); d.plate(0.022, 0.009, 0.003, 0, 0.074, 0.068, N2, 'neon'); for (const s of [-1, 1]) for (const z of [-0.028, 0.028]) d.shell('tb', 0.01, 0.034, 0.012, s * 0.014, 0, z, JOINT); d.tube([0, 0.06, -0.036], [0.008, 0.1, -0.05], 0.004, JOINT, false, 3); d.tube([-0.055, 0.056, 0.074], [0.05, 0.058, 0.074], 0.011, R, false, 5); d.box(0.022, 0.026, 0.04, 0.06, 0.046, 0.076, JOINT); }
  // derrière : les robots en charge ; le dernier a débranché son voisin pour prendre sa place
  { const g = f.sub(-1.13, -1.12, PI * 1.25); g.box(0.42, 0.2, 0.06, 0, 0, -0.05, 0x4a5468); g.box(0.44, 0.02, 0.09, 0, 0.2, -0.05, JOINT); for (let k = 0; k < 3; k++) { const x = -0.14 + k * 0.14, on = k !== 1; g.plate(0.07, 0.05, 0.004, x, 0.13, -0.018, on ? 0x4fe88a : 0xff4a4a, 'neon'); bot(g, x, 0.05, on ? 0 : 0.3, [0x4a8ae0, 0xf07a3a, 0x9a4ae8][k], on ? 0x4fe88a : 0x3a2a2a, { sit: k === 1, L: k === 2 ? [-0.1, 0.1, 0.02] : undefined }); if (on) g.tube([x + 0.02, 0.13, -0.02], [x + 0.02, 0.1, 0.03], 0.004, INK, false, 3); } }
  // les cônes du chantier, que personne n'a rangés
  for (const [x, z] of [[-0.36, 0.98], [0.86, 0.9], [-0.72, 1.36]]) { f.box(0.05, 0.008, 0.05, x, 0, z, 0xf07a3a); f.add(new THREE.ConeGeometry(0.02, 0.07, 6, 1, true), x, 0.043, z, 0xf07a3a); f.wall(0.012, 0.0155, 0.018, 6, x, 0.034, z, WHITE); }
}

function far5(q: Parts, SHELL: number, TRIM: number, NAIL: number, N1: number, N2: number, FL: number) {
  const f = new Lean(q), cz = arenaBout(5).cz, o = new Oval(f, cz, 0.86, 16), COL = [0xf07a3a, 0x4a8ae0, 0xe8ecf0, 0x9a4ae8, 0x4fc88a, 0xf2c23a], cup = (rt: number, rb: number, h: number, y: number, c: number) => f.add(new THREE.CylinderGeometry(rt, rb, h, 16, 1, true, PI / 16).translate(0, h / 2, 0).scale(1, 1, 0.86), 0, y, cz, c);
  ground(f, 0, cz, 1.36, 1.3, 0x5c6270, 91, -0.003, 14, 6); f.add(new THREE.PlaneGeometry(2.84, 0.66).rotateX(-PI / 2), 0, -0.002, 1.12, 0x6c7280); cup(1.27, 1.12, 0.38, 0.27, SHELL); cup(1.1, 0.9, 0.3, 0, JOINT);
  o.band(1.14, 0.03, 0.25, N1, 'neon'); o.flat(1.18, 1.278, 0.65, TRIM); o.flat(0, 0.67, FL, 0x667084); o.band(0.66, 0.34, 0, 0x5c657a, false, true); o.band(0.65, 0.025, 0.29, N2, 'neon', true); o.slope(0.66, 0.329, 1.2, 0.64, 0x5a6680);
  for (let k = 0; k < 20; k++) { const r = k % 2 ? 0.8 : 1.06, t = (k / 20) * PI * 2; f.sub(o.x(r, t), o.z(r, t), o.ry(t)).box(0.1, 0.09, 0.04, 0, k % 2 ? 0.4 : 0.54, 0, COL[k % 6]); }
  for (const y of [0.52, 0.42]) for (const t of [0.5, 0.75, 1.0]) f.sub(o.x(1.14 + (y - 0.27) * 0.417, t), o.z(1.14 + (y - 0.27) * 0.417, t), o.ry(t)).plate(0.26, 0.018, 0.004, 0, y, 0, N1, 'neon');
  FINGERS.forEach(([t, h, k, w, nail], i) => { const g = f.sub(o.x(1.24, t), o.z(1.24, t), o.ry(t)), j = joints(h, k); for (let n = 0; n < (i === 1 ? 3 : 4); n++) phal(g, j[n], j[n + 1], w, 0.15, n % 2 ? dk(SHELL, 0.85) : SHELL, 0.005); if (i !== 1) g.box(w * 0.6, 0.02, 0.17, 0, j[3][1] + 0.066, (j[3][0] + j[4][0]) / 2 - 0.04, nail ? NAIL : 0xe8e4dc); });
  f.box(0.5, 0.27, 0.3, 0, 0, 0.85, SHELL); f.plate(0.24, 0.2, 0.006, 0, 0, 1.002, 0xbfe8f8, true); f.box(0.34, 0.15, 0.03, 0, 0.27, 0.98, 0x1a1e2a); neonWord(sign(f), 'VS', 0, 0.306, 1.002, 1.1, 0xff6a4a, N2); f.box(0.24, 0.012, 0.42, 0, 0, 1.21, 0x2a2e3a);
  f.sub(1.19, -1.1).cyl(0.13, 0.15, 0.24, 7, 0, 0, 0, NAIL); f.sub(-1.06, 1.06, 0.4).box(0.44, 0.11, 0.1, 0, 0, 0, 0x3a4a6a); f.sub(-1.06, 1.06, 0.4).box(0.46, 0.05, 0.05, 0, 0.34, -0.1, N1, 'neon'); f.sub(0.98, 1.05, -0.35).box(0.27, 0.11, 0.1, 0, 0, -0.06, DESK); f.sub(-1.13, -1.12, PI * 1.25).box(0.42, 0.21, 0.08, 0, 0, -0.05, 0x4a5468);
  [[-1.1, 0.93, 0xf07a3a], [-1.12, 1.23, 0x4a8ae0], [-0.98, 1.17, 0x9a4ae8], [0.94, 1.18, 0xd87aa0], [0.3, 1.2, 0xf2c23a], [0.02, 1.12, 0x9a4ae8], [0.42, 1.27, 0x4fc88a], [1.06, 0.95, 0xe8ecf0]].forEach(([x, z, c]) => blob(f, x, z, 0.02, c));
}
