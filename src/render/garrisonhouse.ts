import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, blob } from './maquette';
import { type FolkO, folk } from './barber';
import { hound } from './police';
import { CREAM, DARK, GOLD, KHAKI, LIT, OLIVE, OLIVED, RED, STEEL, TOWN, WHITE, facet, mast, shutters, soldier } from './garrison';
import { BLOOM, Pitch, bar, bench, bush, cloth, flowerBox, patch, pot, washing } from './housekit';
import { bike, boards, glassRail, lounger, pane, parasol, trough } from './modernhouse';
import { TEAM_A, TEAM_EMBLEM } from './teamPaint';
import { beastHouse } from './beasthouse';

/**
 * La maison de la garnison (1 × 1, kind `garrisonHouse`, âges 4 et 5) façon maquette (lot 11, 24 déc. 2026), façade vers +z. Le
 * logement d'un sous-officier et de sa famille : ce que l'armée avait en trop, devenu une jolie maison. L'âge futuriste est dans
 * `beasthouse.ts`. Époque moderne, six façades, simples neuf fois sur dix :
 * - 0, la demi-lune de tôle vue de face ; 3, la même en long, ses lucarnes et sa véranda.
 * - 1, le pavillon à véranda ; 4, la vigie, une tour de guet devenue chambre.
 * - 2, le bunker au toit d'herbe ; 5, les deux conteneurs, l'un en travers de l'autre.
 *
 * Une sur dix (`scene`) joue une scène, une par sorte, « le règlement, à la maison » :
 * - 0 et 3, l'appel : le sergent passe en revue ses nains de jardin. L'un d'eux tourne le dos.
 * - 1 et 4, le barbecue : au lance-flammes. Les saucisses, la haie et l'invité sont bien cuits.
 * - 2 et 5, la balançoire : pendue au canon du char, papa pousse.
 */
const TIN = 0xc4cac8, CONC = 0xcdc4b0, POP = [0xd8643a, 0x3a8a98, 0xe0a830, 0xb84a5a], FIRE = 0xff8a2a, FIRE2 = 0xffd84a, SKIN = 0xf0c8a0;

interface Home { K: ModelKit; f: Lean; v: number; k: number; side: number; wall: number; roof: number; pop: number }

/** Voûte de tôle le long de z : le plein, puis ses côtes ; naissance à `y`, `S` pans */
function vault(g: Lean, r: number, L: number, y: number, c: number, ribs: number, S = 9) {
  const band = (R: number, a: number, b: number, k: number) => { for (let j = 0; j < S; j++) { const t0 = -PI / 2 + (j * PI) / S, t1 = t0 + PI / S, at = (t: number, z: number): V3 => [Math.sin(t) * R, y + Math.cos(t) * R, z]; facet(g, [at(t0, b), at(t1, b), at(t1, a), at(t0, a)], dk(c, k * (0.96 + 0.08 * Math.sin(((j + 0.5) * PI) / S)))); } };
  band(r, -L / 2, L / 2, 0.86); for (let i = 0; i < ribs; i++) { const z = -L / 2 + ((i + 0.5) * L) / ribs, w = (L / ribs) * 0.3; band(r + 0.006, z - w, z + w, 1.04); }
}
/** Demi-disque et son mur, qui ferme une voûte (face vers +z local) */
function gable(g: Lean, r: number, y: number, z: number, c: number, rim: number, S = 9) {
  const at = (t: number, R: number, d: number): V3 => [Math.sin(t) * R, y + Math.cos(t) * R, z + d], q: V3[] = []; for (let j = 0; j <= S; j++) q.push(at(PI / 2 - (j * PI) / S, r, 0)); facet(g, q, c); g.shell('rlbdt', r * 2, y, 0.002, 0, 0, z - 0.001, c);
  for (let j = 0; j < S; j++) { const a = -PI / 2 + (j * PI) / S, b = a + PI / S; facet(g, [at(a, r - 0.012, 0.014), at(b, r - 0.012, 0.014), at(b, r + 0.012, 0.014), at(a, r + 0.012, 0.014)], rim); facet(g, [at(a, r + 0.012, 0.014), at(b, r + 0.012, 0.014), at(b, r + 0.012, -0.012), at(a, r + 0.012, -0.012)], rim); }
}
/** Porte de famille : le vantail de couleur, son jour, la marche, l'applique, l'écu de la maison ; `l` : le côté de la poignée */
function door(g: Lean, x: number, z: number, c: number, l = 1, y = 0) {
  g.plate(0.116, 0.2, 0.008, x, y, z + 0.004, CREAM); g.shell('rlbdt', 0.094, 0.186, 0.003, x, y, z + 0.0095, c); g.shell('rlbdt', 0.058, 0.06, 0.002, x, y + 0.105, z + 0.0115, LIT, true); bar(g, x, y + 0.105, x, y + 0.165, 0.005, z + 0.0135, c); g.ball(0.007, x + l * 0.036, y + 0.08, z + 0.014, GOLD);
  g.shell('bd', 0.14, 0.014, 0.05, x, 0, z + 0.028, dk(CONC, 0.88)); g.shell('bd', 0.016, 0.028, 0.016, x + l * 0.078, y + 0.15, z + 0.008, 0xffe8b0, true); g.shell('b', 0.036, 0.034, 0.006, x + l * 0.084, y + 0.095, z + 0.004, TEAM_EMBLEM);
}
/** Marquise de toile rayée sur deux potelets */
function awning(g: Lean, x: number, y: number, z: number, w: number, d: number, c: number) {
  const n = 6; for (let i = 0; i < n; i++) { const a = x - w / 2 + (i * w) / n, b = a + w / n; cloth(g, [[a, y - 0.03, z + d], [b, y - 0.03, z + d], [b, y, z], [a, y, z]], i % 2 ? WHITE : c, 0.7); cloth(g, [[a, y - 0.048, z + d], [b, y - 0.048, z + d], [b, y - 0.03, z + d], [a, y - 0.03, z + d]], i % 2 ? dk(WHITE, 0.9) : dk(c, 0.9), 0.7); } for (const e of [-1, 1]) g.wall(0.005, 0.005, y - 0.03, 5, x + e * (w / 2 - 0.008), 0, z + d - 0.008, WHITE);
}

/** 0, la demi-lune : la grande arche de tôle face à la rue */
function halfMoon(h: Home, scene: boolean) {
  const { f, wall, roof, pop, k, side: s } = h, r = 0.255, y = 0.08, L = 0.5, z = 0.08, g = f.sub(0, z - L / 2, 0);
  f.shell('tb', r * 2 + 0.02, y, L - 0.02, 0, 0, z - L / 2, dk(wall, 0.86)); vault(g, r, L, y, roof, 9); gable(g, r, y, L / 2, wall, WHITE); gable(g.sub(0, 0, PI), r, y, L / 2, dk(wall, 0.95), WHITE);
  door(f, 0, z, pop, s); for (const e of [-1, 1]) { shutters(f, e * 0.143, 0.085, z + 0.004, 0.058, 0.09, dk(roof, 0.8)); flowerBox(f, e * 0.143, 0.05, z + 0.022, 0.1, k + e, C.wood); } awning(f, 0, 0.225, z + 0.004, 0.17, 0.085, pop);
  g.add(new THREE.CircleGeometry(0.036, 10), 0, 0.272, L / 2 + 0.003, CREAM); g.add(new THREE.CircleGeometry(0.028, 10), 0, 0.272, L / 2 + 0.005, LIT, true); bar(g, -0.028, 0.272, 0.028, 0.272, 0.005, L / 2 + 0.007, CREAM); bar(g, 0, 0.244, 0, 0.3, 0.005, L / 2 + 0.007, CREAM);
  // les châssis des flancs, le poêle, le dos
  for (const e of [-1, 1]) for (const u of [-0.12, 0.1]) { const q = g.sub(0, u, (e * PI) / 2); q.shell('bd', 0.11, 0.1, 0.09, 0, 0.14, r - 0.035, CREAM); q.shell('b', 0.13, 0.012, 0.13, 0, 0.24, r - 0.05, dk(roof, 0.8)); pane(q, 0, 0.158, r + 0.008, 0.08, 0.066, 2, 0, WHITE); }
  g.wall(0.015, 0.015, 0.16, 6, s * 0.1, y + r - 0.03, -0.1, 0x6a7076); g.cyl(0.024, 0.024, 0.01, 7, s * 0.1, y + r + 0.135, -0.1, 0x4a5056); g.cone(0.026, 0.02, 7, s * 0.1, y + r + 0.15, -0.1, 0x4a5056); h.K.smoke(...g.w(s * 0.1, y + r + 0.18, -0.1), 0.4);
  const b = g.sub(0, 0, PI); shutters(b, 0.08, 0.1, L / 2 + 0.003, 0.08, 0.1, dk(roof, 0.8)); b.plate(0.09, 0.17, 0.008, -0.09, 0, L / 2 + 0.005, OLIVED); b.wall(0.03, 0.03, 0.09, 8, 0.19, 0.012, L / 2 + 0.05, WHITE); b.ball(0.03, 0.19, 0.102, L / 2 + 0.05, WHITE, false, 1, 0.4, 1);
  if (!scene) { bench(f, -s * 0.19, z + 0.055, 0.13, C.wood); pot(f, s * 0.1, z + 0.06, 1, BLOOM[k]); pot(f, s * 0.24, z + 0.05, 1.3, BLOOM[k + 1]); }
}
/** 3, la demi-lune en long : deux lucarnes et une véranda vitrée au milieu */
function longMoon(h: Home, scene: boolean) {
  const { f, wall, roof, pop, k, side: s } = h, r = 0.21, y = 0.1, L = 0.8, zc = -0.15, g = f.sub(0, zc, PI / 2), z = zc + r;
  f.shell('tb', L - 0.02, y, r * 2 + 0.016, 0, 0, zc, dk(wall, 0.9)); vault(g, r, L, y, roof, 13); gable(g, r, y, L / 2, wall, WHITE); gable(g.sub(0, 0, PI), r, y, L / 2, wall, WHITE);
  for (const e of [-1, 1]) { const x = e * 0.25; f.shell('bd', 0.17, 0.2, 0.12, x, 0.05, z - 0.045, wall); f.shell('b', 0.2, 0.014, 0.17, x, 0.25, z - 0.055, WHITE); shutters(f, x, 0.1, z + 0.016, 0.08, 0.105, pop); flowerBox(f, x, 0.058, z + 0.034, 0.12, k + e, C.wood); const q = g.sub(0, 0, e > 0 ? 0 : PI); shutters(q, 0, 0.12, L / 2 + 0.003, 0.08, 0.1, pop); q.shell('b', 0.07, 0.065, 0.006, 0, 0.245, L / 2 + 0.003, TEAM_EMBLEM); }
  // la véranda : son pignon vitré, son toit
  const w = 0.2, d = 0.13, t = 0.235, zv = z + d - 0.04; f.shell('bdt', w, t, d + 0.05, 0, 0, z + d / 2 - 0.065, CREAM); facet(f, [[-w / 2, t, zv], [w / 2, t, zv], [0, t + 0.075, zv]], CREAM); facet(f, [[-0.05, t + 0.008, zv + 0.002], [0.05, t + 0.008, zv + 0.002], [0, t + 0.048, zv + 0.002]], LIT, true); door(f, 0, zv, pop, s); for (const e of [-1, 1]) f.shell('rlbdt', 0.03, 0.14, 0.002, e * 0.08, 0.05, zv + 0.002, LIT, true);
  for (const e of [-1, 1]) { const q: V3[] = [[0, t + 0.092, zv + 0.02], [e * 0.122, t - 0.006, zv + 0.02], [e * 0.122, t - 0.006, z - 0.12], [0, t + 0.092, z - 0.12]], n: V3[] = [[0, t + 0.074, zv + 0.0202], [e * 0.122, t - 0.024, zv + 0.0202], [e * 0.122, t - 0.006, zv + 0.0202], [0, t + 0.092, zv + 0.0202]], u: V3[] = [[0, t + 0.074, zv + 0.02], [e * 0.122, t - 0.024, zv + 0.02], [e * 0.122, t - 0.024, z - 0.1], [0, t + 0.074, z - 0.1]]; facet(f, e > 0 ? q : q.reverse(), dk(roof, e > 0 ? 1.08 : 0.92)); facet(f, e > 0 ? n : n.reverse(), WHITE); facet(f, e > 0 ? u.reverse() : u, dk(CREAM, 0.8)); const j = f.sub(e * w / 2, z + 0.04, (e * PI) / 2); pane(j, 0, 0.06, 0.001, 0.07, 0.14, 1, 0, WHITE); }
  // les évents du faîte, le dos et sa citerne
  for (const u of [-0.24, 0.24]) { f.cyl(0.03, 0.03, 0.02, 8, u, y + r - 0.004, zc, dk(roof, 0.8)); f.ball(0.034, u, y + r + 0.022, zc, TIN, false, 1, 0.6, 1); } const b = f.sub(0, zc, PI); for (const e of [-1, 1]) { b.shell('bd', 0.13, 0.15, 0.1, e * 0.2, 0.08, r - 0.035, wall); b.shell('b', 0.15, 0.012, 0.13, e * 0.2, 0.23, r - 0.04, WHITE); pane(b, e * 0.2, 0.11, r + 0.014, 0.08, 0.08, 2, 0, WHITE); }
  b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8).rotateZ(PI / 2), 0, 0.07, r + 0.055, TIN); for (const e of [-1, 1]) b.shell('b', 0.016, 0.05, 0.08, e * 0.05, 0, r + 0.055, OLIVED);
  if (!scene) { pot(f, -0.13, zv + 0.02, 1.1, BLOOM[k]); pot(f, 0.13, zv + 0.02, 1.1, BLOOM[k]); }
}
/** 1, le pavillon : sa véranda de bois tout du long, sa cheminée */
function bungalow(h: Home, scene: boolean) {
  const { f, wall, roof, pop, side: s } = h, w = 0.62, zc = -0.17, hd = 0.17, z = zc + hd, H0 = 0.25, P = new Pitch(f, H0, 0.17, hd, zc, 0.05, -w / 2 - 0.035, w / 2 + 0.035, () => true, 0.022);
  f.shell('tb', w, H0, hd * 2, 0, 0, zc, wall); f.shell('td', w + 0.012, 0.035, hd * 2 + 0.012, 0, 0, zc, dk(CONC, 0.85)); P.shingles(5, 0.1, roof); P.edges(WHITE, dk(WHITE, 0.8)); P.ridge(dk(roof, 0.85), WHITE, 0.02);
  for (const e of [-1, 1]) { const g = f.sub((e * w) / 2, zc, (e * PI) / 2); facet(g, [[-hd, H0, 0], [hd, H0, 0], [0, H0 + 0.17, 0]], wall); shutters(g, 0, 0.09, 0.003, 0.08, 0.1, pop); g.add(new THREE.CircleGeometry(0.026, 8), 0, 0.32, 0.003, LIT, true); }
  // la véranda : le plancher, les poteaux, la rambarde, l'auvent
  const d = 0.125, zv = z + d; f.shell('bd', w + 0.02, 0.035, d, 0, 0, z + d / 2, 0xb48a5e); for (let i = 0; i < 6; i++) f.shell('rlbdf', w + 0.02, 0.001, 0.003, 0, 0.0355, z + 0.02 + i * 0.022, 0x8a6644); const a: V3[] = [[-w / 2 - 0.035, 0.212, zv + 0.012], [w / 2 + 0.035, 0.212, zv + 0.012], [w / 2 + 0.035, 0.258, z], [-w / 2 - 0.035, 0.258, z]]; facet(f, a, dk(roof, 1.1)); facet(f, a.map((q) => [q[0], q[1] - 0.012, q[2]] as V3).reverse(), dk(WHITE, 0.8)); f.shell('bd', w + 0.07, 0.014, 0.008, 0, 0.2, zv + 0.009, WHITE);
  for (const u of [-0.31, -0.105, 0.105, 0.31]) f.shell('tb', 0.014, 0.172, 0.014, u, 0.035, zv - 0.008, WHITE); for (const e of [-1, 1]) { for (const y of [0.06, 0.1]) f.shell('bd', 0.2, 0.008, 0.008, e * 0.207, y, zv - 0.008, WHITE); for (let i = 0; i < 4; i++) f.shell('tbd', 0.007, 0.045, 0.006, e * (0.145 + i * 0.041), 0.057, zv - 0.008, WHITE); }
  f.shell('bd', 0.16, 0.018, 0.045, 0, 0, zv + 0.02, dk(CONC, 0.9)); door(f, 0, z, pop, s, 0.03); for (const e of [-1, 1]) shutters(f, e * 0.2, 0.085, z + 0.003, 0.085, 0.1, pop);
  // la lucarne, sa fenêtre et son toit
  const D = z - 0.02, a0 = 0.056, y0 = 0.285, y1 = 0.35, ya = 0.392; facet(f, [[-a0, y0 - 0.03, D], [a0, y0 - 0.03, D], [a0, y1, D], [0, ya, D], [-a0, y1, D]], wall); pane(f, 0, y0 + 0.004, D - 0.004, 0.064, 0.056, 2, 0, WHITE); flowerBox(f, 0, y0 - 0.03, D + 0.016, 0.09, h.k, C.wood);
  for (const e of [-1, 1]) for (const [q, c] of [[[[e * a0, y0 - 0.03, D], [e * a0, y0 - 0.03, D - 0.1], [e * a0, y1, D - 0.1], [e * a0, y1, D]], dk(wall, 0.95)], [[[0, ya + 0.02, D + 0.018], [e * 0.078, y1 - 0.004, D + 0.018], [e * 0.078, y1 - 0.004, D - 0.12], [0, ya + 0.02, D - 0.12]], dk(roof, e > 0 ? 1.04 : 0.9)], [[[0, ya + 0.002, D + 0.0184], [e * 0.078, y1 - 0.022, D + 0.0184], [e * 0.078, y1 - 0.004, D + 0.0184], [0, ya + 0.02, D + 0.0184]], WHITE]] as [V3[], number][]) facet(f, e > 0 ? q : q.reverse(), c);
  // la cheminée, le dos
  f.shell('b', 0.06, 0.16, 0.06, -s * 0.17, H0 + 0.08, zc - 0.05, 0xb86a4a); f.shell('b', 0.072, 0.014, 0.072, -s * 0.17, H0 + 0.24, zc - 0.05, 0x8a4a34); f.wall(0.014, 0.017, 0.03, 6, -s * 0.17, H0 + 0.254, zc - 0.05, 0xc8785a); h.K.smoke(...f.w(-s * 0.17, H0 + 0.3, zc - 0.05), 0.4); const b = f.sub(0, zc - hd, PI); shutters(b, 0.17, 0.09, 0.003, 0.08, 0.1, pop); b.plate(0.095, 0.18, 0.008, -0.03, 0.02, 0.005, OLIVED); pane(b, -0.2, 0.12, 0, 0.07, 0.07, 2, 0, WHITE);
  if (!scene) { bench(f, s * 0.2, z + 0.045, 0.12, 0x9a7048); f.ball(0.019, -s * 0.14, 0.05, z + 0.04, 0xe8e0d0); f.shell('b', 0.04, 0.05, 0.04, -s * 0.25, 0.035, z + 0.05, C.wood); f.cup(0.012, 0.009, 0.018, 6, -s * 0.25, 0.085, z + 0.05, pop); }
}
/** 4, la vigie : la tour de guet et sa chambre de bois, la maison basse et sa terrasse */
function lookout(h: Home, scene: boolean) {
  const { f, wall, roof, pop, k, side: s } = h, z = 0.02, tx = -s * 0.19, lx = s * 0.13, a = 0.11, y = 0.33;
  // la maison basse, son toit-terrasse
  f.shell('tb', 0.4, 0.23, 0.36, lx, 0, z - 0.18, wall); f.shell('b', 0.42, 0.022, 0.38, lx, 0.23, z - 0.18, WHITE); f.shell('rlbdf', 0.36, 0.002, 0.32, lx, 0.2525, z - 0.18, 0xb48a5e); door(f, lx - s * 0.1, z, pop, -s); shutters(f, lx + s * 0.075, 0.085, z + 0.003, 0.09, 0.1, dk(roof, 0.8)); flowerBox(f, lx + s * 0.075, 0.048, z + 0.02, 0.12, k, C.wood); for (const u of [lx - 0.19, lx + 0.19]) f.shell('tb', 0.008, 0.055, 0.008, u, 0.252, z - 0.01, WHITE); for (const t of [0.03, 0.055]) { f.shell('b', 0.38, 0.007, 0.007, lx, 0.252 + t, z - 0.01, WHITE); f.shell('b', 0.007, 0.007, 0.34, lx + s * 0.19, 0.252 + t, z - 0.18, WHITE); }
  parasol(f, lx + s * 0.07, z - 0.13, 0.253, pop, 0.15, 0.085); lounger(f, lx + s * 0.02, z - 0.1, 0.253, -s * 0.5, WHITE); trough(f, lx + s * 0.05, z - 0.32, 0.2, k, 0.252, C.wood);
  // la tour : le fût, la chambre plus large, sa galerie et son toit en pointe
  const zt = z - 0.13; f.shell('tb', a * 2, y, a * 2, tx, 0, zt, dk(wall, 0.94)); f.shell('', 0.3, 0.02, 0.3, tx, y, zt, C.wood); for (const e of [-1, 1]) for (const d of [-1, 1]) f.tube([tx + e * 0.1, y - 0.07, zt + d * 0.1], [tx + e * 0.14, y, zt + d * 0.14], 0.006, C.darkwood, false, 4);
  for (let i = 0; i < 4; i++) { const g = f.sub(tx, zt, (i * PI) / 2); boards(g, -0.1, 0.1, y + 0.02, y + 0.17, 0.1, 0xc09060, 60 + i); g.shell('rlbdt', 0.15, 0.07, 0.002, 0, y + 0.07, 0.102, LIT, true); for (const u of [-0.025, 0.025]) bar(g, u, y + 0.07, u, y + 0.14, 0.006, 0.104, CREAM); g.shell('bd', 0.17, 0.008, 0.012, 0, y + 0.062, 0.105, CREAM); for (const t of [0.028, 0.055]) g.shell('tb', 0.28, 0.006, 0.006, 0, y + 0.02 + t, 0.14, WHITE); g.shell('tb', 0.008, 0.06, 0.008, 0.14, y + 0.02, 0.14, WHITE); facet(g, [[-0.15, y + 0.165, 0.15], [0.15, y + 0.165, 0.15], [0, y + 0.285, 0]], dk(roof, [1.05, 0.96, 0.9, 1][i])); facet(g, [[-0.15, y + 0.165, 0.15], [0, y + 0.165, 0], [0.15, y + 0.165, 0.15]], dk(WHITE, 0.75)); }
  f.ball(0.014, tx, y + 0.292, zt, GOLD); shutters(f, tx, 0.17, zt + a + 0.003, 0.07, 0.085, pop); f.shell('b', 0.07, 0.065, 0.006, tx, 0.07, zt + a + 0.003, TEAM_EMBLEM); const t = f.sub(tx - s * a, zt, (-s * PI) / 2); for (const u of [-0.024, 0.024]) t.shell('tbd', 0.006, y, 0.008, u, 0, 0.012, C.darkwood); for (let i = 0; i < 8; i++) t.shell('bd', 0.05, 0.006, 0.008, 0, 0.03 + i * 0.038, 0.012, C.wood);
  const b = f.sub(lx, z - 0.36, PI); shutters(b, 0.09, 0.085, 0.003, 0.08, 0.1, dk(roof, 0.8)); b.plate(0.095, 0.18, 0.008, -0.08, 0, 0.005, OLIVED); if (!scene) { pot(f, lx - s * 0.005, z + 0.045, 1.1, BLOOM[k]); f.shell('b', 0.1, 0.02, 0.03, tx, 0.0, zt + a + 0.03, C.wood); for (let i = 0; i < 4; i++) f.ball(0.014, tx - 0.036 + i * 0.024, 0.028, zt + a + 0.03, BLOOM[(i + k) % 6]); }
}
/** 2, le bunker : les bouts ronds, les meurtrières fleuries, le pré et son pommier sur le toit */
function pillbox(h: Home, scene: boolean) {
  const { f, wall, pop, k, side: s } = h, w = 0.4, r = 0.17, zc = -0.13, z = zc + r, t = 0.23, c = dk(wall, 0.96), cap = (R: number, y: number, hh: number, col: number, top: number | null) => {
    for (const e of [-1, 1]) for (let j = 0; j < 6; j++) { const a = (e * j * PI) / 6, b = (e * (j + 1) * PI) / 6, q: V3[] = [[(e * w) / 2 + Math.sin(a) * R, y, zc + Math.cos(a) * R], [(e * w) / 2 + Math.sin(b) * R, y, zc + Math.cos(b) * R]], u = q.map((p) => [p[0], y + hh, p[2]] as V3), o = [q[0], q[1], u[1], u[0]]; facet(f, e > 0 ? o : o.reverse(), dk(col, 0.95 + (j % 2) * 0.06)); if (top !== null) { const v: V3[] = [[(e * w) / 2, y + hh, zc], u[0], u[1]]; facet(f, e > 0 ? v : v.reverse(), top); } }
    f.shell('rltb', w, hh, R * 2, 0, y, zc, col); if (top !== null) f.shell('rlbdf', w, 0.001, R * 2, 0, y + hh - 0.001, zc, top);
  };
  cap(r, 0, t, c, null); cap(r + 0.022, t, 0.032, WHITE, WHITE); cap(r + 0.004, t + 0.032, 0.012, 0x6c9a4c, 0x82b45a);
  // les meurtrières, leurs visières de béton et leurs fleurs ; la porte d'acier
  door(f, 0, z, pop, s); f.shell('bd', 0.17, 0.02, 0.07, 0, 0.205, z + 0.035, WHITE); for (const e of [-1, 1]) { const x = e * 0.155; f.plate(0.15, 0.075, 0.008, x, 0.108, z + 0.002, dk(c, 0.72)); f.shell('rlbdt', 0.13, 0.055, 0.002, x, 0.118, z + 0.008, LIT, true); for (const u of [-0.022, 0.022]) bar(f, x + u, 0.118, x + u, 0.173, 0.006, z + 0.01, DARK); f.shell('bd', 0.17, 0.014, 0.05, x, 0.184, z + 0.025, WHITE); flowerBox(f, x, 0.074, z + 0.018, 0.14, k + e, dk(CONC, 0.85)); const g = f.sub((e * w) / 2, zc, (e * PI) / 2); g.shell('rlbdt', 0.075, 0.05, 0.002, 0, 0.12, r + 0.001, LIT, true); g.shell('bd', 0.1, 0.014, 0.05, 0, 0.18, r + 0.02, WHITE); }
  // le toit : le pommier, le transat, les pâquerettes, le tuyau coudé, l'échelle
  const y = t + 0.044, x = -s * 0.16; f.tube([x, y, zc - 0.02], [x + 0.01, y + 0.1, zc - 0.02], 0.012, C.darkwood); f.ball(0.085, x + 0.01, y + 0.15, zc - 0.02, 0x6a9e4a, false, 1.1, 0.9, 1.05, 1); f.ball(0.055, x - 0.05, y + 0.12, zc + 0.02, 0x7ab058); for (const [a, b, d] of [[0.06, 0.13, 0.05], [-0.02, 0.12, 0.075], [-0.07, 0.16, 0.05], [0.03, 0.2, 0.05]]) f.add(new THREE.OctahedronGeometry(0.013, 0), x + a, y + b, zc + d, 0xd83a34);
  if (!scene) { parasol(f, s * 0.15, zc + 0.01, y, pop, 0.15, 0.09); lounger(f, s * 0.1, zc + 0.05, y, -s * 0.4, WHITE); } for (let i = 0; i < 7; i++) f.add(new THREE.OctahedronGeometry(0.009, 0), (H(i, 71) - 0.5) * 0.5, y + 0.006, zc + (H(i, 72) - 0.5) * 0.26, [WHITE, 0xf2d24a][i % 2]); f.wall(0.014, 0.014, 0.12, 6, s * 0.28, y, zc - 0.05, OLIVED); f.tube([s * 0.28, y + 0.115, zc - 0.05], [s * 0.28 + s * 0.05, y + 0.115, zc - 0.05], 0.014, OLIVED, false, 6);
  const b = f.sub(0, zc - r, PI); for (const u of [-0.028, 0.028]) b.shell('tb', 0.007, t + 0.09, 0.007, 0.05 + u, 0, 0.034, STEEL); for (let i = 0; i < 7; i++) b.shell('b', 0.056, 0.006, 0.006, 0.05, 0.03 + i * 0.038, 0.034, STEEL); for (const u of [-0.12, 0.16]) { b.shell('rlbdt', 0.1, 0.05, 0.002, u, 0.12, 0.001, LIT, true); b.shell('bd', 0.12, 0.014, 0.04, u, 0.18, 0.02, WHITE); } b.shell('b', 0.07, 0.06, 0.04, -0.02, 0, 0.02, OLIVE);
}
/** 5, les conteneurs : celui du bas en long, celui du haut en travers, au-dessus de l'entrée */
function boxes(h: Home, scene: boolean) {
  const { f, roof, pop, k, side: s } = h, zc = -0.17, w = 0.76, d = 0.29, t = 0.21, z = zc + d / 2, ux = s * 0.17;
  const crate = (g: Lean, L: number, D: number, y: number, c: number) => { g.shell('b', L, t, D, 0, y, 0, c); for (const e of [-1, 1]) { const q = g.sub(0, 0, e > 0 ? 0 : PI), n = Math.round(L / 0.042); for (let i = 0; i < n; i++) q.shell('rlbdt', (L / n) * 0.45, t - 0.04, 0.002, -L / 2 + ((i + 0.5) * L) / n, y + 0.02, D / 2 + 0.0015, dk(c, 0.84)); for (const v of [0, t - 0.018]) q.plate(L + 0.006, 0.018, 0.005, 0, y + v, D / 2 + 0.002, dk(c, 0.92)); for (const u of [-1, 1]) { q.plate(0.018, t, 0.006, u * (L / 2 - 0.007), y, D / 2 + 0.002, dk(c, 0.92)); } } };
  crate(f.sub(0, zc), w, d, 0.012, roof); f.shell('b', w - 0.04, 0.012, d - 0.03, 0, 0, zc, dk(CONC, 0.7)); const u = f.sub(ux, zc + 0.05, PI / 2), y = t + 0.016, L = 0.5; crate(u, L, 0.27, y, pop);
  // le bas : la grande baie, la porte sous le porche ; les battants d'origine au bout
  pane(f, -s * 0.18, 0.05, z + 0.002, 0.26, 0.14, 3, 0, WHITE); door(f, ux, z, WHITE, s, 0.012); f.shell('rlbdt', 0.07, 0.11, 0.002, ux - s * 0.095, 0.07, z + 0.004, LIT, true); for (const [e, c] of [[s, roof], [-s, roof]]) { const g = f.sub((e * w) / 2, zc, (e * PI) / 2); for (const v of [-0.065, 0.065]) { g.plate(0.122, t - 0.03, 0.004, v, 0.026, 0.002, dk(c, 1.08)); for (const q of [-0.03, 0.03]) g.shell('tbd', 0.005, t - 0.03, 0.006, v + q, 0.026, 0.007, STEEL); } }
  // le haut : le bout vitré sur la rue, les potelets, les lettres au pochoir
  const g = f.sub(ux, zc + 0.05 + L / 2); pane(g, 0, y + 0.03, 0.002, 0.22, 0.15, 2, 0.62, WHITE); for (const e of [-1, 1]) f.wall(0.007, 0.007, t + 0.016, 5, ux + e * 0.12, 0, zc + 0.05 + L / 2 - 0.02, WHITE); const q = f.sub(ux + s * 0.1375, zc + 0.05, (s * PI) / 2); pane(q, s * 0.06, y + 0.06, 0.002, 0.13, 0.09, 2, 0, WHITE); q.shell('b', 0.075, 0.07, 0.006, -s * 0.12, y + 0.07, 0.003, TEAM_EMBLEM); const b = f.sub(ux, zc + 0.05 - L / 2, PI); pane(b, 0, y + 0.06, 0.002, 0.12, 0.09, 2, 0, WHITE); const B = f.sub(0, zc - d / 2, PI); pane(B, s * 0.2, 0.07, 0.002, 0.14, 0.09, 2, 0, WHITE); B.plate(0.09, 0.17, 0.008, -s * 0.05, 0.012, 0.005, OLIVED);
  // la terrasse : le plancher, le verre, le parasol, les bacs ; sur le haut, les panneaux du mess
  const tx = -s * 0.17, tw = 0.4; f.shell('b', tw, 0.01, d - 0.02, tx, t + 0.014, zc, 0xb48a5e); for (let i = 0; i < 5; i++) f.shell('rlbdf', tw, 0.001, 0.003, tx, t + 0.0245, zc - 0.1 + i * 0.05, 0x8a6644); glassRail(f, tx - tw / 2 + 0.01, tx + tw / 2 - 0.02, t + 0.024, zc, d / 2 - 0.02); if (!scene) { parasol(f, tx - s * 0.04, zc, t + 0.024, WHITE, 0.17, 0.095); lounger(f, tx - s * 0.1, zc + 0.03, t + 0.024, s * 0.5, pop); lounger(f, tx + s * 0.02, zc + 0.04, t + 0.024, s * 0.3, pop); } trough(f, tx, zc - 0.11, 0.3, k, t + 0.024, C.wood); f.shell('b', 0.22, 0.01, 0.42, ux, y + t, zc + 0.05, WHITE); trough(f, ux, zc + 0.23, 0.2, k + 1, y + t + 0.008, C.wood); f.shell('b', 0.09, 0.05, 0.07, ux, y + t + 0.01, zc - 0.05, TIN); f.add(new THREE.CircleGeometry(0.024, 8).rotateX(-PI / 2), ux, y + t + 0.0615, zc - 0.05, DARK);
}

/** Le jardin : la clôture et son portillon, l'allée, le mât, la boîte aux lettres, un coin à chacun */
function garden(h: Home, scene: boolean) {
  const { f, v, k, side: s, pop } = h, dx = [0, 0, 0, 0, s * 0.03, s * 0.17][v % 6], z = 0.455, type = [0, 0, 2, 1, 0, 1][v % 6];
  for (let i = 0; i < (scene ? 2 : 4); i++) f.shell('b', 0.09 - (i % 2) * 0.012, 0.007, 0.05, dx + (i % 2) * 0.006, 0, 0.43 - i * 0.064, dk(0xd8ccb0, 0.92 + (i % 3) * 0.07));
  for (const e of [-1, 1]) { const a = dx + e * 0.075, b = e * 0.465, w = Math.abs(b - a), c = (a + b) / 2;
    if (type === 0) { const n = Math.round(w / 0.042); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; facet(f, [[u - 0.009, 0, z], [u + 0.009, 0, z], [u + 0.009, 0.062, z], [u, 0.076, z], [u - 0.009, 0.062, z]], WHITE); facet(f, [[u + 0.009, 0, z - 0.004], [u - 0.009, 0, z - 0.004], [u - 0.009, 0.062, z - 0.004], [u, 0.076, z - 0.004], [u + 0.009, 0.062, z - 0.004]], dk(WHITE, 0.86)); } for (const y of [0.018, 0.045]) f.shell('b', w, 0.008, 0.004, c, y, z - 0.004, WHITE); }
    else if (type === 1) { f.shell('b', w, 0.06, 0.042, c, 0, z - 0.012, 0x5a9048); for (let i = 0; i < 3; i++) f.ball(0.025, a + (b - a) * (0.18 + i * 0.32), 0.056, z - 0.012, 0x6ca456); }
    else for (let r = 0; r < 2; r++) for (let i = 0, n = Math.round(w / 0.075) - r; i < n; i++) f.shell('b', 0.068, 0.026, 0.044, a + ((b - a) / Math.round(w / 0.075)) * (i + 0.5 + r * 0.5), r * 0.025, z - 0.012, dk(KHAKI, 0.94 + ((i + r) % 3) * 0.08)); if (type === 2) for (let i = 0; i < 3; i++) f.add(new THREE.OctahedronGeometry(0.017, 0), a + (b - a) * (0.25 + i * 0.25), 0.062, z - 0.012, BLOOM[(i + k) % 6]);
    f.shell('b', 0.03, 0.055, 0.32, e * 0.455, 0, 0.25, dk(0x5a9048, e > 0 ? 1 : 0.92)); }
  const m = dx - s * 0.1; f.wall(0.005, 0.005, 0.075, 4, m, 0, z - 0.035, STEEL); f.shell('', 0.036, 0.03, 0.05, m, 0.075, z - 0.035, pop); mast(f, -s * 0.435, 0.08, 0.44, s * 0.14, 0.085);
  // au fond : l'arbre et la cabane, le potager, le linge à l'uniforme
  const tx = s * 0.38; f.tube([tx, 0, -0.42], [tx + 0.01, 0.15, -0.42], 0.013, C.darkwood); f.ball(0.085, tx, 0.21, -0.41, 0x6fa85a, false, 1, 0.95, 1); f.ball(0.06, tx + 0.045, 0.27, -0.44, 0x82ba68); if (v % 6 !== 5) patch(f, -s * 0.22, -0.42, 0.26, k);
  if (scene) return; const x = s * 0.29, g = 0.31;
  if (k === 0) { washing(f, x, g, 0.24, k, C.darkwood); cloth(f, [[x - 0.03, 0.13, g + 0.002], [x + 0.025, 0.13, g + 0.002], [x + 0.03, 0.234, g + 0.002], [x - 0.035, 0.234, g + 0.002]], OLIVE, 0.86); } else if (k === 1) { bike(f, x, g, -0.3, pop); bush(f, x + s * 0.09, g + 0.04, 0.036); } else if (k === 2) { // le salon de jardin
    f.cyl(0.05, 0.05, 0.008, 9, x, 0.062, g, WHITE); f.wall(0.006, 0.006, 0.062, 4, x, 0, g, WHITE); for (const e of [-1, 1]) { f.shell('b', 0.034, 0.03, 0.034, x + e * 0.085, 0, g, WHITE); f.shell('b', 0.005, 0.05, 0.034, x + e * 0.1, 0.03, g, WHITE); } f.cup(0.012, 0.009, 0.018, 6, x, 0.07, g, pop);
  } else { // le bac à sable et ses jouets
    f.shell('b', 0.17, 0.02, 0.13, x, 0, g, C.wood); f.shell('rlbdf', 0.15, 0.002, 0.11, x, 0.0195, g, 0xf0dca0); f.wall(0.012, 0.018, 0.03, 6, x - 0.03, 0.02, g, 0xe8d090); f.cup(0.016, 0.012, 0.024, 6, x + 0.035, 0.021, g + 0.02, 0xd84a3e); f.ball(0.02, x + s * 0.11, 0.02, g + 0.05, pop, false, 1, 1, 1, 1);
  }
  bush(f, -s * 0.3, 0.27, 0.042, 0x6aa04e); bush(f, -s * 0.24, 0.3, 0.032, 0x82b45e); for (let i = 0; i < 4; i++) f.add(new THREE.OctahedronGeometry(0.012, 0), -s * (0.37 - i * 0.045), 0.02, 0.405, BLOOM[(i + k) % 6]);
}

/** L'appel : neuf nains au garde-à-vous, un dixième qui tourne le dos, et le sergent hors de lui */
function sceneRoll(h: Home) {
  const { K, f, side: s } = h, gnome = (x: number, z: number, ry: number, i: number) => {
    const g = f.sub(x, z, ry), c = [0x3a6ab0, 0x4a8a4a, 0xb05a3a][i % 3]; g.wall(0.014, 0.024, 0.045, 6, 0, 0.004, 0, c); for (const e of [-1, 1]) g.shell('b', 0.016, 0.01, 0.024, e * 0.011, 0, 0.012, DARK); g.wall(0.0175, 0.022, 0.006, 6, 0, 0.022, 0, DARK); g.ball(0.0165, 0, 0.056, 0, SKIN); g.add(new THREE.OctahedronGeometry(0.0165, 0).scale(1, 1.5, 0.7), 0, 0.042, 0.011, WHITE); g.add(new THREE.OctahedronGeometry(0.0055, 0), 0, 0.057, 0.0165, 0xe89a80); g.add(new THREE.ConeGeometry(0.0205, 0.058, 6, 1, true), 0, 0.092, -0.001, TEAM_A);
    g.tube([0.018, 0.042, 0], [0.03, 0.048, 0.008], 0.005, c, false, 3); g.tube([0.03, 0.048, 0.008], [0.016, 0.066, 0.012], 0.005, c, false, 3); g.tube([-0.024, 0.004, 0.008], [-0.026, 0.1, -0.008], 0.0032, C.wood, false, 3); g.shell('', 0.016, 0.02, 0.004, -0.026, 0.095, -0.008, STEEL);
  };
  const ry = -s * 0.75; for (let i = 0; i < 10; i++) { const r = Math.floor(i / 5), u = s * (0.035 + (i % 5) * 0.079 + r * 0.02), z = 0.37 - r * 0.085; gnome(u, z, i === 3 ? ry + PI : ry, i); }
  const g = soldier(K, f, -s * 0.17, 0.35, s * 1.25, { L: [-0.05, 0.1, 0.03], R: [0.045, 0.155, 0.075], step: 0.018 }); g.ball(0.011, 0, 0.142, 0.027, 0xe0604a); g.ball(0.009, 0, 0.128, 0.022, DARK); g.shell('', 0.05, 0.004, 0.034, -0.055, 0.09, 0.045, 0xfff6d8); for (let i = 0; i < 3; i++) g.shell('bd', 0.006, 0.02, 0.004, (i - 1) * 0.02, 0.225 + (i === 1 ? 0.008 : 0), 0, RED, false, (1 - i) * 0.5); hound(f, -s * 0.3, 0.4, s > 0 ? 0.1 : PI - 0.1, 0xc89058);
}
/** Le barbecue : le lance-flammes du règlement, et tout ce qu'il a cuit */
function sceneGrill(h: Home) {
  const { K, f, side: s } = h, gx = s * 0.09, z = 0.34, Y = 0.1;
  f.wall(0.055, 0.03, 0.035, 8, gx, Y - 0.035, z, DARK); f.add(new THREE.CircleGeometry(0.053, 8).rotateX(-PI / 2), gx, Y - 0.004, z, FIRE, 'neon'); for (let i = 0; i < 3; i++) { const a = i * 2.09; f.tube([gx + Math.sin(a) * 0.03, Y - 0.03, z + Math.cos(a) * 0.03], [gx + Math.sin(a) * 0.05, 0, z + Math.cos(a) * 0.05], 0.004, STEEL, false, 3); } for (let i = 0; i < 4; i++) f.add(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 5).rotateX(PI / 2), gx + (i - 1.5) * 0.022, Y + 0.004, z, 0x1e1a18);
  // le cuisinier, ses bouteilles, sa flamme qui va jusqu'à la haie
  const q = soldier(K, f, -s * 0.24, z, (s * PI) / 2, { apron: WHITE, beret: false, L: [-0.02, 0.11, 0.075], R: [0.03, 0.1, 0.05] }); q.wall(0.02, 0.018, 0.024, 7, 0, 0.18, 0, WHITE); q.ball(0.026, 0, 0.212, 0, WHITE, false, 1, 0.6, 1); for (const e of [-1, 1]) { q.cyl(0.015, 0.015, 0.075, 6, e * 0.017, 0.07, -0.035, 0xc84a34); q.ball(0.014, e * 0.017, 0.146, -0.035, 0xc84a34); } q.tube([0.03, 0.1, 0.05], [0, 0.112, 0.13], 0.008, DARK, false, 5); q.tube([-0.02, 0.08, -0.03], [0.03, 0.095, 0.05], 0.004, DARK, false, 3);
  const tongue = (a: number, L: number, r: number, y: number, c: number) => f.add(new THREE.ConeGeometry(r, L, 7, 1, true).rotateZ((s * PI) / 2), a + (s * L) / 2, y, z, c, 'neon'); tongue(-s * 0.105, 0.36, 0.04, 0.125, FIRE); tongue(-s * 0.105, 0.24, 0.026, 0.128, FIRE2); for (const [u, r, y] of [[0.04, 0.03, 0.15], [0.12, 0.036, 0.16], [0.19, 0.024, 0.145]]) { f.add(new THREE.ConeGeometry(r, r * 3, 5, 1, true), s * u, y + r, z, FIRE, 'neon'); f.add(new THREE.ConeGeometry(r * 0.55, r * 2, 5, 1, true), s * u, y + r * 0.7, z + 0.012, FIRE2, 'neon'); }
  // l'invité, bien cuit, son assiette à la main ; la voisine et son seau ; la haie noircie
  const n = folk(K, f, s * 0.31, z - 0.02, -s * 1.1, 0x3a3634, { skin: 0x4a4038, hair: 0x201c1a, legs: 0x3a5a8a, L: [-0.04, 0.09, 0.05], R: [0.04, 0.09, 0.05] }); n.cyl(0.032, 0.026, 0.006, 9, 0, 0.09, 0.06, WHITE); for (const e of [-1, 1]) n.ball(0.0075, e * 0.01, 0.166, 0.017, WHITE); for (let i = 0; i < 3; i++) n.tube([(i - 1) * 0.012, 0.185, 0], [(i - 1) * 0.022, 0.215, 0], 0.003, 0x201c1a, false, 3); f.ball(0.026, s * 0.31, 0.25, z - 0.03, 0x8a8684); f.ball(0.018, s * 0.335, 0.285, z - 0.04, 0xa8a4a0);
  f.shell('b', 0.036, 0.05, 0.13, s * 0.455, 0.008, z, 0x2a2420); for (const d of [-0.04, 0.03]) { f.add(new THREE.ConeGeometry(0.016, 0.05, 5, 1, true), s * 0.455, 0.08, z + d, FIRE, 'neon'); }
  const m = folk(K, f, s * 0.2, 0.2, s * 0.9, 0x6a9ac8, { skirt: 0x4a6a98, hair: 0xb86a3a, L: [-0.035, 0.1, 0.06], R: [0.035, 0.1, 0.06] }); m.wall(0.028, 0.02, 0.045, 7, 0, 0.085, 0.075, 0xd84a3e); m.add(new THREE.CircleGeometry(0.026, 7).rotateX(-PI / 2), 0, 0.124, 0.075, 0x7ac0e0);
}
/** La balançoire : le char de papa, le canon levé, les cordes, un enfant dessus et l'autre qui attend */
function sceneSwing(h: Home) {
  const { K, f, side: s } = h, t = f.sub(-s * 0.17, 0.32, (s * PI) / 2), c = OLIVE;
  for (const e of [-1, 1]) { const q: V3[] = [[e * 0.087, 0.004, 0.11], [e * 0.087, 0.004, -0.12], [e * 0.087, 0.036, -0.152], [e * 0.087, 0.066, -0.14], [e * 0.087, 0.066, 0.13], [e * 0.087, 0.046, 0.152]]; facet(t, e > 0 ? q : q.reverse(), 0x34363a); t.shell('', 0.044, 0.056, 0.27, e * 0.064, 0.008, -0.005, 0x3c3f44); for (let i = 0; i < 4; i++) t.add(new THREE.CircleGeometry(0.021, 7).rotateY((e * PI) / 2), e * 0.0885, 0.034, -0.09 + i * 0.06, i % 2 ? STEEL : dk(STEEL, 0.8)); t.shell('b', 0.056, 0.008, 0.3, e * 0.064, 0.066, 0, c); }
  t.shell('b', 0.09, 0.05, 0.25, 0, 0.03, -0.01, dk(c, 0.85)); t.shell('b', 0.15, 0.03, 0.2, 0, 0.072, -0.035, c); facet(t, [[-0.075, 0.05, 0.14], [0.075, 0.05, 0.14], [0.075, 0.102, 0.065], [-0.075, 0.102, 0.065]], dk(c, 1.12)); t.cup(0.05, 0.066, 0.05, 8, 0, 0.102, -0.03, dk(c, 1.06)); t.cyl(0.026, 0.026, 0.01, 8, 0.008, 0.152, -0.045, dk(c, 0.8)); for (const e of [-1, 1]) t.sub(e * 0.06, -0.03, (e * PI) / 2).shell('b', 0.04, 0.036, 0.006, 0, 0.108, 0, TEAM_EMBLEM);
  // le canon, la guirlande de fanions, les cordes, la planche
  const A: V3 = [0, 0.13, 0.02], B: V3 = [0, 0.31, 0.37], at = (u: number): V3 => [0, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u]; t.tube(A, B, 0.013, c, false, 7); t.tube(at(0.93), at(1.04), 0.018, dk(c, 0.8), false, 7); const S = at(0.8), sy = 0.08, dx = -s * 0.05;
  for (const e of [-1, 1]) t.tube(at(0.8 + e * 0.085), [dx, sy, S[2] + e * 0.03], 0.0028, 0xe8d8b0, false, 3); t.shell('', 0.032, 0.007, 0.076, dx, sy - 0.006, S[2], C.wood);
  const x = s * (S[2] - 0.17), kid = (g: Lean, body: number, o: FolkO) => folk(K, g, 0, 0, 0, body, o); kid(t.sub(dx, S[2], (-s * PI) / 2, 0.8), 0xe8b43a, { y: sy / 0.8, sit: true, legs: 0x4a6ab0, hair: 0xb86a3a, L: [-0.038, sy / 0.8 + 0.1, 0.004], R: [0.038, sy / 0.8 + 0.1, 0.004] });
  soldier(K, f, x, 0.2, 0, { L: [-0.025, 0.12, 0.06], R: [0.025, 0.12, 0.06], step: 0.016 }); kid(f.sub(x + s * 0.14, 0.35, -s * 1.1, 0.78), 0xd8607a, { skirt: 0xb84a68, hair: 0x5a3a24, L: [-0.05, 0.19, 0.01], R: [0.05, 0.19, 0.01] });
  // le chat dans la tourelle, le linge sur l'antenne
  t.ball(0.018, 0.008, 0.172, -0.045, 0xe8963a); for (const e of [-1, 1]) t.add(new THREE.ConeGeometry(0.007, 0.016, 3, 1, true), 0.008 + e * 0.01, 0.19, -0.045, 0xe8963a); t.tube([-0.05, 0.1, -0.11], [-0.05, 0.3, -0.13], 0.0025, DARK, false, 3); t.shell('', 0.004, 0.034, 0.05, -0.05, 0.262, -0.101, TEAM_A);
}

/** De loin, époque moderne : le volume de chaque maison, ses fenêtres allumées, sa haie */
function far4(h: Home, P: Parts, scene: boolean) {
  const F = new Lean(P, 0, 0, 0, 1, 0), { wall, roof, pop, v, side: s } = h, lit = (g: Lean, x: number, y: number, z: number, w: number, hh: number) => g.shell('rlbdt', w, hh, 0.002, x, y, z, LIT, true), dor = (g: Lean, x: number, z: number) => g.shell('rlbdt', 0.1, 0.19, 0.002, x, 0, z, pop);
  if (v === 0 || v === 3) { const a = v === 0, r = a ? 0.255 : 0.21, L = a ? 0.5 : 0.8, zc = a ? -0.17 : -0.15, y = a ? 0.08 : 0.1, g = F.sub(0, zc, a ? 0 : PI / 2), q = g.sub(0, 0, PI); g.shell('tb', r * 2, y, L, 0, 0, 0, dk(wall, 0.9)); vault(g, r, L, y, roof, 0, 6); for (const u of [g, q]) { const p: V3[] = []; for (let j = 0; j <= 6; j++) p.push([Math.sin(PI / 2 - (j * PI) / 6) * r, y + Math.cos(PI / 2 - (j * PI) / 6) * r, L / 2]); facet(u, p, wall); lit(u, a ? -0.14 : 0, 0.1, L / 2 + 0.002, 0.09, 0.09); if (a) lit(u, 0.14, 0.1, L / 2 + 0.002, 0.09, 0.09); } if (a) dor(F, 0, 0.084); else { F.shell('bd', 0.2, 0.26, 0.16, 0, 0, 0.07, CREAM); dor(F, 0, 0.152); for (const e of [-1, 1]) { F.shell('b', 0.18, 0.2, 0.42, e * 0.25, 0.05, zc, wall); lit(F, e * 0.25, 0.1, 0.062, 0.12, 0.1); lit(F.sub(0, zc, PI), e * 0.25, 0.1, 0.212, 0.12, 0.1); } } }
  else if (v === 1) { F.shell('tb', 0.62, 0.25, 0.34, 0, 0, -0.17, wall); const Q = new Pitch(F, 0.25, 0.17, 0.17, -0.17, 0.05, -0.345, 0.345, () => true, 0.022); Q.plain(roof, WHITE, 2); for (const e of [-1, 1]) facet(F.sub(e * 0.31, -0.17, (e * PI) / 2), [[-0.17, 0.25, 0], [0.17, 0.25, 0], [0, 0.42, 0]], wall); const a: V3[] = [[-0.345, 0.21, 0.137], [0.345, 0.21, 0.137], [0.345, 0.25, 0], [-0.345, 0.25, 0]]; facet(F, a, dk(roof, 1.1)); facet(F, [...a].reverse(), dk(WHITE, 0.8)); F.shell('bd', 0.64, 0.035, 0.125, 0, 0, 0.0625, 0xb48a5e); for (const e of [-1, 1]) { lit(F, e * 0.2, 0.08, 0.002, 0.12, 0.1); lit(F.sub(0, -0.34, PI), e * 0.18, 0.09, 0.002, 0.1, 0.1); F.shell('tb', 0.016, 0.16, 0.016, e * 0.3, 0.035, 0.117, WHITE); } dor(F, 0, 0.002); F.shell('b', 0.13, 0.11, 0.12, 0, 0.27, -0.08, wall); lit(F, 0, 0.29, -0.019, 0.07, 0.06); F.shell('b', 0.06, 0.18, 0.06, -s * 0.17, 0.33, -0.22, 0xb86a4a); }
  else if (v === 4) { const tx = -s * 0.19, lx = s * 0.13; F.shell('b', 0.41, 0.25, 0.37, lx, 0, -0.16, wall); F.shell('tb', 0.22, 0.33, 0.22, tx, 0, -0.11, dk(wall, 0.94)); F.shell('', 0.3, 0.05, 0.3, tx, 0.33, -0.11, C.wood); F.shell('tb', 0.2, 0.13, 0.2, tx, 0.37, -0.11, 0xc09060); for (let i = 0; i < 4; i++) { const g = F.sub(tx, -0.11, (i * PI) / 2); lit(g, 0, 0.4, 0.102, 0.15, 0.07); facet(g, [[-0.15, 0.495, 0.15], [0.15, 0.495, 0.15], [0, 0.615, 0]], dk(roof, [1.05, 0.96, 0.9, 1][i])); } dor(F, lx - s * 0.1, 0.027); lit(F, lx + s * 0.075, 0.09, 0.027, 0.12, 0.1); lit(F.sub(lx, -0.345, PI), 0, 0.09, 0.002, 0.2, 0.1); lit(F, tx, 0.17, 0.002, 0.08, 0.08); F.cone(0.09, 0.05, 5, lx + s * 0.07, 0.4, -0.11, pop); }
  else if (v === 2) { for (const [R, y, hh, c] of [[0.17, 0, 0.23, wall], [0.192, 0.23, 0.045, WHITE]]) { F.shell('rltb', 0.4, hh, R * 2, 0, y, -0.13, c); for (const e of [-1, 1]) for (let j = 0; j < 4; j++) { const a = (e * j * PI) / 4, b = (e * (j + 1) * PI) / 4, q: V3[] = [[e * 0.2 + Math.sin(a) * R, y, -0.13 + Math.cos(a) * R], [e * 0.2 + Math.sin(b) * R, y, -0.13 + Math.cos(b) * R]], o: V3[] = [q[0], q[1], [q[1][0], y + hh, q[1][2]], [q[0][0], y + hh, q[0][2]]]; facet(F, e > 0 ? o : o.reverse(), c); if (y) { const u: V3[] = [[e * 0.2, 0.275, -0.13], o[3], o[2]]; facet(F, e > 0 ? u : u.reverse(), 0x82b45a); } } } F.shell('rlbdf', 0.4, 0.002, 0.384, 0, 0.274, -0.13, 0x82b45a); dor(F, 0, 0.043); for (const e of [-1, 1]) { lit(F, e * 0.155, 0.115, 0.042, 0.13, 0.055); lit(F.sub(0, -0.3, PI), e * 0.15, 0.115, 0.002, 0.13, 0.055); } F.shell('tb', 0.02, 0.1, 0.02, -s * 0.16, 0.27, -0.15, C.darkwood); F.ball(0.1, -s * 0.16, 0.42, -0.14, 0x6a9e4a); }
  else { const ux = s * 0.17; F.shell('b', 0.76, 0.222, 0.29, 0, 0, -0.17, roof); F.shell('', 0.27, 0.21, 0.5, ux, 0.226, -0.12, pop); F.shell('rlbdf', 0.4, 0.002, 0.27, -s * 0.17, 0.222, -0.17, 0xb48a5e); lit(F, -s * 0.18, 0.05, -0.022, 0.26, 0.14); lit(F, ux, 0.256, 0.132, 0.22, 0.15); lit(F.sub(0, -0.315, PI), s * 0.2, 0.07, 0.002, 0.14, 0.09); lit(F.sub(ux, -0.37, PI), 0, 0.29, 0.002, 0.12, 0.09); lit(F.sub(ux + s * 0.135, -0.12, (s * PI) / 2), 0, 0.29, 0.002, 0.2, 0.09); F.shell('rlbdt', 0.1, 0.19, 0.002, ux, 0, -0.022, WHITE); if (!scene) F.cone(0.095, 0.05, 5, -s * 0.21, 0.42, -0.17, WHITE); for (const e of [-1, 1]) F.shell('tb', 0.016, 0.226, 0.016, ux + e * 0.12, 0, 0.11, WHITE); }
  for (const e of [-1, 1]) { F.shell('b', 0.03, 0.055, 0.32, e * 0.455, 0, 0.25, 0x5a9048); F.shell('b', 0.36, 0.055, 0.02, e * 0.285, 0, 0.445, [WHITE, 0x5a9048, KHAKI][[0, 0, 2, 1, 0, 1][v]]); } F.ball(0.1, s * 0.38, 0.2, -0.41, 0x6fa85a); const mz = 0.08, mx = -s * 0.435; F.shell('tb', 0.012, 0.46, 0.012, mx, 0, mz, 0xe4e2da); F.shell('', 0.14, 0.09, 0.006, mx + s * 0.08, 0.36, mz, TEAM_A);
  if (!scene) return;
  if (v % 3 === 0) { for (let i = 0; i < 4; i++) { F.shell('bd', 0.05, 0.06, 0.12, s * (0.05 + i * 0.1), 0, 0.33, [0x3a6ab0, 0x4a8a4a, 0xb05a3a][i % 3]); F.shell('bd', 0.04, 0.05, 0.11, s * (0.05 + i * 0.1), 0.06, 0.33, TEAM_A); } blob(F, -s * 0.17, 0.35, 0.05, OLIVE); }
  else if (v % 3 === 1) { blob(F, -s * 0.24, 0.34, 0.05, OLIVE); blob(F, s * 0.31, 0.32, 0.05, 0x3a3634); F.add(new THREE.ConeGeometry(0.05, 0.4, 4, 1, true).rotateZ((s * PI) / 2), s * 0.09, 0.13, 0.34, FIRE, 'neon'); F.shell('b', 0.08, 0.1, 0.08, s * 0.09, 0, 0.34, DARK); }
  else { const t = F.sub(-s * 0.17, 0.32, (s * PI) / 2); t.shell('b', 0.17, 0.09, 0.29, 0, 0.01, 0, OLIVE); t.shell('b', 0.1, 0.055, 0.1, 0, 0.1, -0.03, dk(OLIVE, 1.1)); t.tube([0, 0.13, 0.02], [0, 0.31, 0.37], 0.016, OLIVE, false, 3); blob(F, s * 0.18, 0.33, 0.07, 0xe8b43a); blob(F, s * 0.18, 0.2, 0.05, OLIVE); }
}

/** La maison de la garnison. `v` va de 0 à 11 : six façades, chacune en deux couleurs */
export function garrisonHouseModel(p: Parts, age: number, K: ModelKit, v: number, scene = false) {
  if (age >= 5) { beastHouse(p, K, v, scene); return; }
  const n = ((Math.round(v) % 12) + 12) % 12, alt = n > 5 ? 1 : 0, T = TOWN[([0, 1, 2, 1, 2, 0][n % 6] + alt) % 3], k = (n + alt * 2) % 4, f = new Lean(p, 0, 0, 0, 1, 0);
  const h: Home = { K, f, v: n % 6, k, side: k % 2 ? 1 : -1, wall: T.wall, roof: T.roof, pop: POP[k] };
  [halfMoon, bungalow, pillbox, longMoon, lookout, boxes][h.v](h, scene); garden(h, scene); if (scene) [sceneRoll, sceneGrill, sceneSwing][h.v % 3](h);
  if (K.far) far4(h, K.far(), scene);
}
