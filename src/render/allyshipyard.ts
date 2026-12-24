import * as THREE from 'three';
import { Parts } from './parts';
import { type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk, blob, neonWord } from './maquette';
import { folk } from './barber';
import { hound } from './police';
import { still } from './health';
import { limb } from './fire';
import { facet, loft } from './garrison';
import type { People } from '../world/archipelago';
import { pal, lamp, torch, tree, shrub, twoFlags, type ConcessionKit } from './models/concession';
import { mate, ours, either, eitherFar, hall, hallFar, steps, pot, polesFar, greenFar, WHITE, GOLD, RED, DARK, STEEL, CREAM } from './allybarracks';
import { TEAM_A, TEAM_EMBLEM, team } from './teamPaint';

/**
 * Le chantier naval allié (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 9a, 24 déc. 2026), âges 2 à 5, de -1
 * à 1, au style de l'allié. La cale reste celle de l'ancien modèle : le long de z en x = `SX`, on lance vers la mer, du côté
 * +z, où sont les bittes. Deux chantiers qui travaillent ensemble, chacun à son idée.
 * - Moyen Âge, les deux avants : chaque équipe est partie de son bout. Le navire a deux proues, deux capitaines, et pas
 *   d'arrière. Personne ne sait où mettre le gouvernail.
 * - Époque industrielle, la course aux cheminées : une à nous, une à eux, toujours plus haute. On en apporte encore deux.
 * - Époque moderne, le navire en bouteille : il est superbe. Reste à le sortir.
 * - Âge futuriste, le navire à coller : une maquette géante, ses pièces en grappes, le tube de colle, et deux collés.
 */
const SX = -0.28, WOOD = 0xb98a56, SEA = 0x3a86b0;

// ---------- Pièces communes ----------

/** La cour, la cale (longrines, traverses, tins), le bord du quai et ses bittes : exactement où ils étaient */
function slip(f: Lean, people: People, age: number, far = false) {
  const c = pal(people, age), rail = age <= 2 ? C.darkwood : age === 3 ? 0x6a6660 : c.trim;
  f.box(1.86, 0.006, 1.86, 0, -0.009, 0, c.ground); for (const s of [-1, 1]) f.box(0.06, 0.05, 1.82, SX + s * 0.16, 0, -0.05, rail); for (const [x, w] of [[-0.77, 0.4], [0.44, 0.98]]) f.box(w, 0.018, 0.09, x, -0.004, 0.945, age <= 3 ? (people === 'orient' ? 0xd8c7a2 : 0xa8a49a) : c.trim);
  if (far) return;
  for (let i = 0; i < 9; i++) f.box(0.5, 0.03, 0.05, SX, 0, -0.9 + i * 0.22, age <= 3 ? dk(C.wood, 0.85) : c.metal); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) f.box(0.06, 0.06, 0.06, SX + s * 0.1, 0.05, -0.55 + i * 0.32, age <= 3 ? dk(C.wood, 0.75) : 0x6a6e74);
  for (const x of [-0.75, 0.18]) { f.wall(0.035, 0.03, 0.07, 6, x, 0, 0.9, 0x3a3a3e); f.cyl(0.042, 0.042, 0.014, 6, x, 0.07, 0.9, age === 5 ? c.neon : 0x3a3a3e, age === 5 ? 'neon' : false); f.add(new THREE.TorusGeometry(0.045, 0.011, 3, 8).rotateX(PI / 2), x + (x < 0 ? 0.13 : -0.12), 0.012, 0.9, 0xc8b080); }
}
type St = [number, number, number, number]; // [z, demi-largeur au plat-bord, bas, haut]
/** Une coque posée sur la cale, station par station vers +z : trois virures par bord (`c` : station, virure, bord), le pont et le dedans du pavois */
export function hull(f: Lean, S: St[], c: (i: number, row: number, e: number) => number, deck: number, drop = 0.03, x = SX) {
  const pt = ([z, w, a, b]: St, k: number, e: number): V3 => { const h = b - a; return k === 0 ? [x, a, z] : k === 1 ? [x + e * w * 0.62, a + h * 0.16, z] : k === 2 ? [x + e * w * 0.94, a + h * 0.56, z] : [x + e * w, b, z]; };
  for (let i = 0; i + 1 < S.length; i++) {
    const A = S[i], B = S[i + 1]; for (const e of [-1, 1]) { for (let k = 0; k < 3; k++) { const q = [pt(B, k, e), pt(A, k, e), pt(A, k + 1, e), pt(B, k + 1, e)]; facet(f, e > 0 ? q : [q[1], q[0], q[3], q[2]], c(i, k, e)); }
      if (drop > 0.01) { const q: V3[] = [[x + e * A[1] * 0.97, A[3] - drop, A[0]], [x + e * B[1] * 0.97, B[3] - drop, B[0]], [x + e * B[1], B[3], B[0]], [x + e * A[1], A[3], A[0]]]; facet(f, e > 0 ? q : [q[1], q[0], q[3], q[2]], dk(deck, 0.8)); } }
    facet(f, [[x - B[1] * 0.97, B[3] - drop, B[0]], [x + B[1] * 0.97, B[3] - drop, B[0]], [x + A[1] * 0.97, A[3] - drop, A[0]], [x - A[1] * 0.97, A[3] - drop, A[0]]], deck);
  }
}
/** Le bout carré d'une coque (vers -z si `s` < 0) */
function transom(f: Lean, [z, w, a, b]: St, s: number, c: number) { const h = b - a, P: [number, number][] = [[0, a], [w * 0.62, a + h * 0.16], [w * 0.94, a + h * 0.56], [w, b], [-w, b], [-w * 0.94, a + h * 0.56], [-w * 0.62, a + h * 0.16]], q = P.map(([u, y]): V3 => [SX + u, y, z]); facet(f, s > 0 ? q : q.reverse(), c); }

// ---------- Moyen Âge : les deux avants ----------

const TWIN: St[] = [[-0.82, 0.014, 0.32, 0.66], [-0.71, 0.075, 0.2, 0.55], [-0.55, 0.16, 0.13, 0.44], [-0.32, 0.208, 0.11, 0.37], [-0.09, 0.216, 0.11, 0.35], [0.14, 0.208, 0.11, 0.37], [0.37, 0.16, 0.13, 0.44], [0.53, 0.075, 0.2, 0.55], [0.64, 0.014, 0.32, 0.66]];
/** Une voile gonflée vers `s` (±z) : trois ris, la rayure ou les lattes */
function sail(f: Lean, x: number, y: number, z: number, s: number, w: number, h: number, a: number, b: number, bat: boolean) {
  const at = (t: number, u: number): V3 => [x + u * w * (0.5 - 0.04 * t), y + h * t, z + s * (0.05 + Math.sin(t * PI) * 0.1) * (1 - 0.35 * Math.abs(u) * 2 * 0.5)], T = [0, 0.34, 0.67, 1];
  for (let i = 0; i < 3; i++) for (const [u0, u1] of [[-1, 0], [0, 1]]) { const q = [at(T[i], u0), at(T[i], u1), at(T[i + 1], u1), at(T[i + 1], u0)], k = i === 1 ? b : a; facet(f, q, k); facet(f, [...q].reverse(), dk(k, 0.86)); }
  for (const t of bat ? T : [0, 1]) f.tube(at(t, -1.06), at(t, 1.06), t === 1 ? 0.011 : 0.006, C.darkwood, false, 4);
}
/** Notre figure de proue : un coq, le bec au vent (repère : l'avant vers +z) */
function rooster(g: Lean, y: number) {
  limb(g, [0, y - 0.16, -0.05], [0, y + 0.06, 0.05], 0.05, 0.04, TEAM_A, 6); g.ball(0.052, 0, y + 0.09, 0.06, WHITE, false, 1, 1, 1.1); g.add(new THREE.ConeGeometry(0.022, 0.07, 5).rotateX(PI / 2), 0, y + 0.085, 0.14, GOLD); for (let k = 0; k < 3; k++) g.box(0.014, 0.05 - Math.abs(k - 1) * 0.014, 0.03, 0, y + 0.13, 0.025 + k * 0.032, RED); g.box(0.012, 0.045, 0.022, 0, y + 0.025, 0.115, RED); for (const s of [-1, 1]) g.box(0.006, 0.016, 0.016, s * 0.049, y + 0.095, 0.085, DARK);
}
/** La leur : un faucon chez les Sablais, un dragon à moustaches ailleurs */
function beast(g: Lean, people: People, y: number, c: number) {
  if (people === 'orient') { limb(g, [0, y - 0.16, -0.05], [0, y + 0.06, 0.04], 0.052, 0.045, c, 6); g.ball(0.056, 0, y + 0.09, 0.05, 0xe8d0a0, false, 1, 0.95, 1.15); g.add(new THREE.ConeGeometry(0.026, 0.07, 5).rotateX(2.1), 0, y + 0.072, 0.125, GOLD); g.ball(0.05, 0, y + 0.115, 0.036, dk(c, 0.85), false, 1.02, 0.7, 1.1); for (const s of [-1, 1]) { g.box(0.006, 0.02, 0.02, s * 0.054, y + 0.092, 0.075, DARK); g.box(0.014, 0.12, 0.09, s * 0.055, y - 0.08, -0.03, GOLD, false, -s * 0.25); } return; }
  limb(g, [0, y - 0.16, -0.05], [0, y + 0.05, 0.02], 0.05, 0.04, c, 6); g.box(0.09, 0.075, 0.1, 0, y + 0.05, 0.03, c); g.box(0.072, 0.034, 0.09, 0, y + 0.072, 0.115, c); g.box(0.062, 0.018, 0.08, 0, y + 0.034, 0.11, dk(c, 0.75)); for (const s of [-1, 1]) { g.box(0.018, 0.02, 0.014, s * 0.03, y + 0.125, 0.07, WHITE); g.tube([s * 0.03, y + 0.12, 0.0], [s * 0.055, y + 0.2, -0.06], 0.009, GOLD, false, 4); g.tube([s * 0.03, y + 0.085, 0.155], [s * 0.1, y + 0.05, 0.13], 0.0045, GOLD, false, 3); g.box(0.008, 0.014, 0.008, s * 0.022, y + 0.05, 0.145, WHITE); }
}
function twin(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 2), S = still(K), W = [WOOD, 0xa87e54, 0xc29a68][v], or = people === 'orient', F = c.flag;
  slip(f, people, 2); hall(p, people, 2, 0.56, -0.7, 0.66, 0.42, 0.34, { door: 0.12, win: [-0.18], side: 1, back: true, roofH: 0.22, dome: [-0.14, 0.1] }); f.plate(0.2, 0.2, 0.006, 0.42, 0, -0.485, dk(C.wood, 0.7)); f.box(0.06, 0.2, 0.06, 0.8, 0.32, -0.8, c.brick); 
  // la coque : à partir du milieu, chacun ses planches ; la jointure tient par des planches de travers et une corde
  hull(f, TWIN, (i, k) => (k === 2 ? (i >= 4 ? TEAM_A : F) : dk(W, (k ? 1 : 0.8) * (i % 2 ? 0.95 : 1) * (i >= 4 ? 1 : 0.82))), dk(W, 1.12), 0.05);
  for (const e of [-1, 1]) { const g = f.sub(SX + e * 0.212, -0.09, (e * PI) / 2); for (const [y, r] of [[0.15, 0.3], [0.225, -0.25], [0.295, 0.2]]) { g.box(0.19, 0.032, 0.014, 0, y, y < 0.2 ? -0.03 : -0.002, 0xd8b07a, false, r); for (const s of [-1, 1]) g.box(0.01, 0.01, 0.008, s * 0.075, y + 0.012 + s * r * 0.075, y < 0.2 ? -0.02 : 0.008, IRON); } }
  // les deux étraves et leurs figures ; un mât chacun, chacun sa voile, gonflée de son côté
  rooster(f.sub(SX, 0.64), 0.74); beast(f.sub(SX, -0.82, PI), people, 0.74, F);
  for (const [z, s] of [[0.13, 1], [-0.33, -1]]) { f.cyl(0.013, 0.018, 0.86, 6, SX, 0.3, z, dk(W, 0.7)); sail(f, SX, 0.6, z, s, 0.46, 0.44, s > 0 ? WHITE : or ? CREAM : 0xd8883a, s > 0 ? TEAM_A : F, s < 0 && !or); f.tube([SX, 1.12, z], [SX, 0.62, z + s * 0.44], 0.003, ROPE, false, 3); f.box(0.004, 0.05, 0.11, SX, 1.1, z + s * 0.06, s > 0 ? TEAM_A : F); }
  // les rames : la moitié tire en avant, l'autre moitié en avant aussi
  for (const e of [-1, 1]) for (const [z, s] of [[0.2, -1], [0.06, -1], [-0.26, 1], [-0.4, 1]]) { f.tube([SX + e * 0.15, 0.37, z], [SX + e * 0.4, 0.21, z + s * 0.1], 0.0065, W, false, 4); f.box(0.034, 0.006, 0.07, SX + e * 0.41, 0.2, z + s * 0.105, W, false, -e * 0.5); }
  for (const [z, y] of [[0.5, 0.56], [-0.68, 0.56], [0.13, 0.52], [-0.33, 0.52]]) { const e = Math.abs(z) > 0.4 ? 0 : 0.03; f.box(0.03, 0.036, 0.03, SX + e, y - (e ? 0 : 0.03), z, 0xffd27a, true); f.box(0.036, 0.008, 0.036, SX + e, y + 0.036 - (e ? 0 : 0.03), z, DARK); }
  // l'équipage : deux capitaines, deux « en avant », et le barreur, assis au milieu
  { const g = ours(K, f, 2, SX, 0.43, 0, { y: 0.45, bare: true, beard: [0xd8d4cc, 0.02], R: [0.02, 0.63, 0.1], work: { s: 1, amp: 0.12, freq: 0.5 }, hair: 0xd8d4cc }); g.box(0.075, 0.02, 0.03, 0, 0.632, 0, DARK); g.box(0.04, 0.022, 0.03, 0, 0.648, 0, DARK); }
  { const g = mate(K, f, people, 2, SX, -0.61, PI, { y: 0.45, beard: [0x2a2220, 0.02], R: [0.02, 0.63, 0.1], work: { s: 1, amp: 0.12, freq: 0.5, phase: 2 } }); g.tube([-0.03, 0.605, 0.03], [-0.02, 0.615, 0.12], 0.009, GOLD, false, 5); }
  { const g = f.sub(SX, -0.1, PI / 2); g.add(new THREE.TorusGeometry(0.055, 0.007, 3, 9), 0, 0.42, 0.1, C.darkwood); for (let k = 0; k < 3; k++) g.box(0.13, 0.007, 0.007, 0, 0.4165, 0.1, C.darkwood, false, (k * PI) / 3); ours(K, g, 2, 0, 0.03, 0, { sit: true, y: 0.33, bare: true, L: [-0.012, 0.415, 0.03], R: [0.012, 0.415, 0.03], look: { amp: 1.1, freq: 0.35 } }); }
  // à quai : le même plan, tenu dans les deux sens par les deux maîtres charpentiers
  { const g = f.sub(0.24, 0.2, 0.55); ours(K, g, 2, -0.1, 0, PI / 2, { body: 0xb8804a, bare: true, L: [-0.03, 0.13, 0.06], R: [0.03, 0.13, 0.06], look: { amp: 0.4, freq: 0.6 } }); mate(K, g, people, 2, 0.1, 0, -PI / 2, { L: [-0.03, 0.13, 0.06], R: [0.03, 0.13, 0.06], apron: 0x8a5a34, look: { amp: 0.4, freq: 0.5, phase: 1 } }); g.add(new THREE.BoxGeometry(0.1, 0.006, 0.15), 0, 0.125, 0, CREAM); g.box(0.06, 0.003, 0.018, 0, 0.129, 0, 0x5a6a8a); for (const s of [-1, 1]) g.cone(0.012, 0.012, 3, s * 0.035, 0.129, 0, 0x5a6a8a); }
  // le gouvernail dont personne ne sait que faire : l'un le porte vers l'avant, l'autre aussi
  { const g = f.sub(0.38, 0.62, 0.3); g.box(0.3, 0.13, 0.018, 0, 0.2, 0, 0xc89a5e); g.box(0.09, 0.05, 0.018, 0.1, 0.33, 0, 0xc89a5e); g.box(0.4, 0.018, 0.026, 0.05, 0.38, 0, C.darkwood); for (const x of [-0.08, 0.04]) g.box(0.02, 0.135, 0.024, x, 0.198, 0, IRON); ours(K, g, 2, -0.1, 0.0, -PI / 2, { L: [-0.045, 0.2, 0], R: [0.045, 0.2, 0], step: 0.03 }); mate(K, g, people, 2, 0.1, 0.0, PI / 2, { L: [-0.045, 0.2, 0], R: [0.045, 0.2, 0], step: 0.03 }); }
  // deux marraines, deux bouteilles
  { const g = folk(K, f, -0.08, 0.84, -0.9, 0xd8577a, { skirt: 0xd8577a, long: true, hair: 0x8a5a34, hat: 'brim', hatColor: CREAM, R: [0.03, 0.21, 0.05], work: { s: 1, amp: 0.4, freq: 0.7, tool: (h, m) => { h.cyl(0.011, 0.011, 0.04, 6, m[0], m[1], m[2], 0x3f7a4a); h.cyl(0.004, 0.006, 0.018, 5, m[0], m[1] + 0.04, m[2], 0x3f7a4a); } } }); void g; }
  // la scie de long, les tréteaux, les troncs, la marmite de brai et le chat dans les cordages
  { const g = f.sub(0.72, 0.2, 0.15); for (const x of [-0.13, 0.13]) for (const s of [-1, 1]) g.tube([x, 0, s * 0.05], [x, 0.13, -s * 0.03], 0.009, C.darkwood, false, 4); g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.36, 7).rotateZ(PI / 2), 0, 0.15, 0, W); const cut = (q: Parts) => { const h = g.on(q, [0, 0, 0]); h.add(new THREE.BoxGeometry(0.008, 0.045, 0.24), 0.02, 0.165, 0, STEEL); }; if (K.fan) K.fan(cut, g.w(0, 1.6, 0), [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.02, 1.1, 0); else cut(p); either(K, g, people, 2, 0, 0.02, 0.17, PI, { body: 0xb8804a, L: [-0.012, 0.17, 0.045], R: [0.012, 0.17, 0.045] }); either(K, g, people, 2, 1, 0.02, -0.17, 0, { L: [-0.012, 0.17, 0.045], R: [0.012, 0.17, 0.045] }); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) f.add(new THREE.CylinderGeometry(0.032, 0.032, 0.4, 6).rotateZ(PI / 2), 0.68, 0.03 + r * 0.054, 0.76 + i * 0.066 + r * 0.033, i % 2 ? 0x9a7350 : 0x8a6440);
  pot(f, 0.18, 0.05, -0.32, 0.05, 0.06, 0x2a2a2e, 0x1a1a1e); for (let k = 0; k < 3; k++) f.cone(0.02, 0.055, 5, 0.18 + Math.sin(k * 2.1) * 0.022, 0, -0.32 + Math.cos(k * 2.1) * 0.022, k ? 0xff7a2a : 0xffb84a, true); K.smoke(0.18, 0.16, -0.32, 0); mate(S, f, people, 2, 0.3, -0.3, -1.4, { bare: true, R: [0.03, 0.14, 0.07] });
  steps(f, [0.12, 0, -0.06], [-0.05, 0.36, -0.08], 5, 0.06); steps(f, [-0.7, 0, -0.2], [-0.5, 0.37, -0.2], 5, 0.06); either(S, f, people, 2, 1, -0.72, -0.5, PI / 2, { body: 0xb8804a, R: [0.03, 0.2, 0.06] }); ours(K, f, 2, -0.72, 0.05, PI / 2, { bare: true, body: 0xb8804a, R: [0.03, 0.17, 0.07], work: { s: 1, amp: 0.6, freq: 1.4, tool: (h, m) => { h.tube([m[0], m[1] - 0.01, m[2]], [m[0], m[1] + 0.06, m[2] + 0.02], 0.004, C.wood, false, 3); h.box(0.014, 0.018, 0.036, m[0], m[1] + 0.055, m[2] + 0.02, IRON); } } });
  for (const [x, z] of [[-0.62, 0.72], [0.14, -0.62]]) torch(p, x, z, 0.3); tree(p, people, -0.84, -0.76, 0.56, 1); tree(p, people, 0.84, -0.3, 0.52, 3); shrub(p, 0.9, 0.46, 0.05, v); shrub(p, -0.88, 0.76, 0.045, v + 1);
  twoFlags(p, K, people, -0.82, 0.36, 0.66, 0.16, c.wood);
}
function twinFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 2), W = [WOOD, 0xa87e54, 0xc29a68][v], or = people === 'orient';
  slip(f, people, 2, true); hallFar(f, people, 2, 0.56, -0.7, 0.66, 0.42, 0.34, { win: [-0.18, 0.12], roofH: 0.22, dome: [-0.14, 0.1] });
  hull(f, [0, 2, 4, 6, 8].map((i) => TWIN[i]), (i, k) => (k === 2 ? (i >= 2 ? TEAM_A : c.flag) : dk(W, k ? 1 : 0.8)), dk(W, 1.12), 0);
  for (const [z, s] of [[0.13, 1], [-0.33, -1]]) { f.shell('tb', 0.028, 0.84, 0.028, SX, 0.3, z, dk(W, 0.7)); f.box(0.46, 0.44, 0.05, SX, 0.6, z + s * 0.1, s > 0 ? WHITE : or ? CREAM : 0xd8883a); f.box(0.47, 0.15, 0.056, SX, 0.75, z + s * 0.1, s > 0 ? TEAM_A : c.flag); }
  f.box(0.09, 0.26, 0.12, SX, 0.58, 0.69, WHITE); f.box(0.09, 0.26, 0.12, SX, 0.58, -0.87, c.flag); eitherFar(f, people, 2, 0, SX, 0.4, 0.4); eitherFar(f, people, 2, 1, SX, -0.58, 0.4); { const g = f.sub(0.38, 0.62, 0.3); g.box(0.34, 0.16, 0.03, 0, 0.2, 0, 0xc89a5e); }
  [[0.15, 0.25, 0], [0.33, 0.15, 1], [0.28, 0.65, 0], [0.48, 0.59, 1], [0.74, 0.36, 0], [0.7, 0.03, 1], [-0.08, 0.84, 0]].forEach(([x, z, w]) => eitherFar(f, people, 2, w, x, z)); f.box(0.4, 0.14, 0.18, 0.68, 0, 0.82, 0x8a6440); f.box(0.36, 0.07, 0.07, 0.72, 0.11, 0.2, W); polesFar(f, -0.82, 0.36, 0.66, 0.16, c.wood); greenFar(f, people, [[-0.84, -0.76, 0.56], [0.84, -0.3, 0.52]]);
}

// ---------- Époque industrielle : la course aux cheminées ----------

const IRONCLAD: St[] = [[-0.82, 0.1, 0.2, 0.4], [-0.68, 0.175, 0.13, 0.385], [-0.4, 0.212, 0.11, 0.37], [0, 0.215, 0.11, 0.365], [0.3, 0.19, 0.11, 0.37], [0.5, 0.115, 0.12, 0.39], [0.68, 0.012, 0.13, 0.42]];
/** Les neuf cheminées, de l'avant vers l'arrière : place, hauteur */
const STACKS = Array.from({ length: 9 }, (_, k): [number, number] => [0.3 - k * 0.118, 0.2 + k * 0.058 + k * k * 0.0035]);
/** Une cheminée debout, à nos couleurs ou aux leurs, sa bague et son couronnement */
function funnel(g: Lean, x: number, y: number, z: number, h: number, a: number, b: number, r = 0.05, n = 8) { g.wall(r, r * 1.08, h, n, x, y, z, a); g.wall(r * 1.05, r * 1.06, h * 0.13, n, x, y + h * 0.68, z, b); g.cup(r * 1.2, r * 1.04, 0.022, n, x, y + h - 0.012, z, dk(a, 0.7)); g.cyl(r * 1.02, r * 1.02, 0.004, n, x, y + h + 0.009, z, 0x1c1c20); }
function race(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 3), S = still(K), HULL = [0x3e444c, 0x4a4238, 0x38464a][v], F = c.flag, B2 = people === 'orient' ? WHITE : GOLD;
  slip(f, people, 3); hall(p, people, 3, 0.56, -0.7, 0.66, 0.42, 0.42, { door: 0.14, win: [-0.18], side: 1, back: true, roofH: 0.22, dome: [-0.14, 0.1] });
  // le cuirassé : carène rouge, bordé noir et ses rivets, l'éperon ; le ber plie sous le poids
  hull(f, IRONCLAD, (_, k) => (k < 2 ? (k ? 0xa83e32 : 0x8a3228) : HULL), 0x9a7a54, 0.02); transom(f, IRONCLAD[0], -1, HULL); f.add(new THREE.ConeGeometry(0.035, 0.16, 6).rotateX(PI / 2), SX, 0.17, 0.72, GOLD); for (const e of [-1, 1]) { for (let k = 0; k < 7; k++) f.add(new THREE.CircleGeometry(0.014, 6).rotateY((e * PI) / 2), SX + e * 0.2175, 0.33, -0.44 + k * 0.1, 0xffe2a0, true); f.add(new THREE.BoxGeometry(0.006, 0.012, 0.86), SX + e * 0.214, 0.29, -0.1, GOLD); }
  { const g = f.sub(SX, -0.86, 0, 1); for (let k = 0; k < 3; k++) g.add(new THREE.BoxGeometry(0.03, 0.09, 0.008), Math.sin(k * 2.09) * 0.04, 0.22 + Math.cos(k * 2.09) * 0.04, 0, GOLD, false, -k * 2.09); g.ball(0.018, 0, 0.22, 0, GOLD); }
  // les neuf cheminées : une à nous, une à eux ; plus la place de rien
  STACKS.forEach(([z, h], k) => funnel(f, SX, 0.35, z, h, k % 2 ? F : TEAM_A, k % 2 ? B2 : WHITE, 0.05 + k * 0.0012)); K.smoke(SX, 0.4 + STACKS[8][1], STACKS[8][0], 2); for (const k of [5, 2]) K.smoke(SX, 0.4 + STACKS[k][1], STACKS[k][0], 0);
  // le capitaine, sa chaise et l'unique canon, sur ce qui reste du pont
  { const g = f.sub(SX, 0.45); g.box(0.05, 0.05, 0.045, 0, 0.36, 0, C.wood); ours(K, g, 3, 0, 0, 0, { sit: true, y: 0.41, beard: [0xd8d4cc, 0.026], L: [-0.03, 0.46, 0.05], R: [0.03, 0.46, 0.05] }); g.add(new THREE.CylinderGeometry(0.01, 0.014, 0.12, 6).rotateX(PI / 2 - 0.15), 0, 0.46, 0.08, 0x2a2a2e); }
  // la petite de devant sert de fumoir : le coq y tient ses saucisses ; un ramoneur sort de la sixième
  { const g = f.sub(SX + 0.13, 0.3, -PI / 2); mate(K, g, people, 3, 0, 0, 0, { y: 0.35, bare: true, body: WHITE, apron: WHITE, R: [0.03, 0.51, 0.05], L: [-0.03, 0.48, 0.05] }); g.tube([0.02, 0.5, 0.03], [0.02, 0.66, 0.15], 0.004, C.wood, false, 3); for (let k = 0; k < 4; k++) g.box(0.012, 0.034, 0.012, 0.02 + (k - 1.5) * 0.02, 0.6 + (k % 2) * 0.004, 0.14, 0xb84a34); g.box(0.075, 0.003, 0.003, 0.02, 0.638, 0.14, ROPE); }
  { const [z, h] = STACKS[4], y = 0.35 + h; const n = ours(K, f, 3, SX, z, 0.7, { y: y - 0.09, body: 0x2a2a2e, skin: 0x5a4a42, legs: 0x2a2a2e, bare: true, R: [0.04, y + 0.12, 0.02], work: { s: 1, amp: 0.4, freq: 0.9, tool: (h2, m) => { h2.tube([m[0], m[1] - 0.05, m[2]], [m[0], m[1] + 0.09, m[2]], 0.003, C.darkwood, false, 3); h2.ball(0.03, m[0], m[1] + 0.1, m[2], 0x1c1c20, false, 1, 0.6, 1); } } }); for (const s of [-1, 1]) n.box(0.008, 0.008, 0.004, s * 0.008, y + 0.055, 0.018, WHITE); }
  // on en apporte encore deux, au pas de course : la leur est plus longue, la nôtre aura une rallonge
  for (const [x, z, ry, w, L] of [[0.44, 0.34, 0.35, 1, 0.62], [0.42, 0.66, 0.2, 0, 0.5]] as [number, number, number, number, number][]) { const g = f.sub(x, z, ry), a = w ? F : TEAM_A, b = w ? B2 : WHITE; g.add(new THREE.CylinderGeometry(0.05, 0.05, L, 8).rotateZ(PI / 2), 0, 0.245, 0, a); g.add(new THREE.CylinderGeometry(0.053, 0.053, 0.07, 8, 1, true).rotateZ(PI / 2), -L * 0.24, 0.245, 0, b); g.add(new THREE.CylinderGeometry(0.06, 0.06, 0.022, 8).rotateZ(PI / 2), -L / 2, 0.245, 0, dk(a, 0.7)); g.add(new THREE.CircleGeometry(0.046, 8).rotateY(PI / 2), L / 2 + 0.001, 0.245, 0, 0x1c1c20); for (let k = 0; k < 3; k++) either(k === 1 ? S : K, g, people, 3, w, -L / 2 + 0.1 + (k * (L - 0.2)) / 2, 0.012, -PI / 2, { L: [-0.045, 0.2, 0], R: [0.045, 0.2, 0], step: 0.034, bare: true }); }
  { const g = f.sub(0.78, 0.7, -0.4); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8).rotateZ(PI / 2), 0, 0.052, 0, WHITE); g.add(new THREE.CylinderGeometry(0.053, 0.053, 0.03, 8).rotateZ(PI / 2), 0, 0.052, 0, TEAM_A); }
  // le tableau des points au mur de l'atelier, les deux ingénieurs qui mesurent, bras levés
  { const g = f.sub(0.38, -0.482); g.plate(0.26, 0.15, 0.012, 0, 0.12, 0.006, 0x2e3a34); neonWord(g, '5', -0.06, 0.135, 0.014, 1, WHITE, WHITE, false); neonWord(g, '4', 0.06, 0.135, 0.014, 1, WHITE, WHITE, false); g.plate(0.07, 0.022, 0.004, -0.06, 0.238, 0.014, TEAM_A); g.plate(0.07, 0.022, 0.004, 0.06, 0.238, 0.014, F); }
  { const g = f.sub(0.18, -0.12, -PI / 2); for (const [x, w, y] of [[-0.07, 0, 0.12], [0.07, 1, 0]] as const) { if (y) g.box(0.08, y, 0.07, x, 0, 0, C.wood); either(K, g, people, 3, w, x, 0, 0, { y, bare: !w, L: [-0.02, y + 0.24, 0.02], R: [0.05, y + 0.1, 0.03], hair: 0x8a8a8a }); g.tube([x - 0.02, y + 0.12, 0.02], [x - 0.02, y + 0.42, 0.02], 0.004, w ? F : TEAM_A, false, 3); } }
  // la forge à rivets, les tôles, le riveteur sur son échafaud, le chien noir de suie
  { const g = f.sub(0.82, 0.1); g.box(0.12, 0.09, 0.12, 0, 0, 0, 0x4a4a50); g.box(0.09, 0.02, 0.09, 0, 0.09, 0, 0xff7a2a, true); g.box(0.14, 0.02, 0.03, 0, 0.16, -0.05, 0x3a3a3e); for (const s of [-1, 1]) g.box(0.014, 0.08, 0.014, s * 0.055, 0.09, -0.05, 0x3a3a3e); mate(K, g, people, 3, -0.14, 0.02, PI / 2, { apron: 0x6a4a34, R: [0.03, 0.14, 0.07], work: { s: 1, amp: 0.6, freq: 1.5, tool: (h, m) => { h.tube([m[0], m[1] - 0.01, m[2]], [m[0], m[1] + 0.06, m[2] + 0.02], 0.004, C.wood, false, 3); h.box(0.016, 0.02, 0.04, m[0], m[1] + 0.055, m[2] + 0.02, IRON); } } }); }
  for (let k = 0; k < 4; k++) f.box(0.26, 0.014, 0.18, 0.8, k * 0.016, -0.24, k % 2 ? HULL : dk(HULL, 1.2), false, 0, 0.08 * (k % 2)); hound(f, 0.1, 0.82, 0.6, 0x3a3634);
  for (const z of [-0.5, 0.0]) f.box(0.012, 0.3, 0.012, -0.62, 0, z, C.wood); f.box(0.12, 0.014, 0.62, -0.58, 0.18, -0.25, 0xb08968); ours(K, f, 3, -0.58, -0.2, PI / 2, { y: 0.19, body: 0x8a6a4a, bare: true, R: [0.03, 0.33, 0.06], work: { s: 1, amp: 0.5, freq: 1.7 } });
  lamp(p, people, 3, -0.64, 0.72, 0.36); lamp(p, people, 3, 0.9, 0.42, 0.36); tree(p, people, -0.84, -0.76, 0.56, 1); shrub(p, -0.9, 0.74, 0.05, v); shrub(p, 0.14, -0.88, 0.05, v + 1); twoFlags(p, K, people, -0.82, 0.36, 0.7, 0.16, c.metal);
}
function raceFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 3), HULL = [0x3e444c, 0x4a4238, 0x38464a][v], F = c.flag, B2 = people === 'orient' ? WHITE : GOLD;
  slip(f, people, 3, true); hallFar(f, people, 3, 0.56, -0.7, 0.66, 0.42, 0.42, { win: [-0.18, 0.14], roofH: 0.22, dome: [-0.14, 0.1] }); hull(f, [0, 1, 3, 5, 6].map((i) => IRONCLAD[i]), (_, k) => (k < 2 ? 0xa03a2e : HULL), 0x9a7a54, 0); transom(f, IRONCLAD[0], -1, HULL);
  STACKS.forEach(([z, h], k) => { f.wall(0.054, 0.056, h, 5, SX, 0.36, z, k % 2 ? F : TEAM_A); f.cyl(0.062, 0.058, 0.026, 5, SX, 0.36 + h, z, 0x1c1c20); if (k > 1) f.wall(0.058, 0.059, h * 0.13, 5, SX, 0.36 + h * 0.68, z, k % 2 ? B2 : WHITE); }); eitherFar(f, people, 3, 0, SX, 0.45, 0.36);
  for (const [x, z, ry, w, L] of [[0.44, 0.34, 0.35, 1, 0.62], [0.42, 0.66, 0.2, 0, 0.5]] as [number, number, number, number, number][]) { const g = f.sub(x, z, ry); g.add(new THREE.CylinderGeometry(0.052, 0.052, L, 5).rotateZ(PI / 2), 0, 0.245, 0, w ? F : TEAM_A); for (let k = 0; k < 3; k++) eitherFar(g, people, 3, w, -L / 2 + 0.1 + (k * (L - 0.2)) / 2, 0.012); }
  f.box(0.26, 0.16, 0.02, 0.38, 0.12, -0.476, 0x2e3a34); f.box(0.12, 0.11, 0.12, 0.82, 0, 0.1, 0x4a4a50); f.box(0.1, 0.01, 0.1, 0.82, 0.11, 0.1, 0xff7a2a, true); [[0.18, -0.19, 0], [0.18, -0.05, 1], [0.68, 0.12, 1]].forEach(([x, z, w]) => eitherFar(f, people, 3, w, x, z)); f.box(0.26, 0.06, 0.18, 0.8, 0, -0.24, HULL); polesFar(f, -0.82, 0.36, 0.7, 0.16, c.metal); greenFar(f, people, [[-0.84, -0.76, 0.56]]);
}

// ---------- Époque moderne : le navire en bouteille ----------

/** Profil de la bouteille couchée le long de z : [z, rayon] ; son axe est à `BY` du sol */
const FLASK: [number, number][] = [[-0.94, 0.3], [-0.9, 0.355], [0.12, 0.36], [0.26, 0.325], [0.37, 0.24], [0.45, 0.15], [0.53, 0.112], [0.72, 0.104]], BY = 0.47, LEVEL = 0.25;
/** La bouteille : le verre est retourné, on n'en voit que le fond ; l'eau peinte du bas, les cercles et les reflets se voient de partout */
function flask(f: Lean, seg: number, G: number, far: boolean) {
  const at = (i: number, k: number): V3 => { const a = (k / seg) * PI * 2, [z, r] = FLASK[i]; return [SX + Math.sin(a) * r, BY - Math.cos(a) * r, z]; }, low = Math.round(seg * 0.14);
  for (let i = 0; i + 1 < FLASK.length; i++) for (let k = 0; k < seg; k++) {
    const sea = i < 3 && (k < low || k >= seg - low), q = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
    if (sea) facet(f, q, k % 2 ? SEA : dk(SEA, 0.9)); else if (i >= 6) facet(f, q, dk(G, k % 2 ? 0.86 : 0.8)); else facet(f, [...q].reverse(), dk(G, 1.06 - 0.1 * (k % 2) - (k > seg / 2 ? 0.05 : 0)));
  }
  facet(f, Array.from({ length: seg }, (_, k) => at(0, k)), dk(G, 0.96));
  for (const [i, t] of [[1, 0.013], [2, 0.006], [5, 0.007]] as [number, number][]) f.add(new THREE.TorusGeometry(FLASK[i][1], t, 3, seg), SX, BY, FLASK[i][0], dk(G, i === 1 ? 0.7 : 1.12), i === 1 ? false : 'neon'); f.add(new THREE.TorusGeometry(0.112, 0.026, 5, seg), SX, BY, 0.74, dk(G, 0.72));
  // les reflets : deux longues virgules claires sur l'épaule de droite, une à gauche
  const strip = (a: number, w: number, z0: number, z1: number) => { const r = 0.366, u = (d: number, z: number): V3 => [SX + Math.sin(a + d) * r, BY + Math.cos(a + d) * r, z]; facet(f, [u(-w, z1), u(w, z1), u(w, z0), u(-w, z0)], WHITE); };
  strip(0.62, 0.05, -0.74, 0.02); strip(0.62, 0.05, 0.06, 0.12); if (!far) { strip(0.82, 0.018, -0.6, -0.12); strip(-0.8, 0.04, -0.7, 0.0); }
}
const GREY: St[] = [[-0.78, 0.09, 0.23, 0.35], [-0.6, 0.13, 0.22, 0.345], [-0.25, 0.14, 0.22, 0.34], [0.0, 0.1, 0.22, 0.36], [0.17, 0.01, 0.24, 0.39]];
/** Le destroyer gris, dans sa bouteille */
function destroyer(f: Lean, K: ConcessionKit | null) {
  const G = 0x9aa2aa; hull(f, GREY, (_, k) => (k === 2 ? G : 0x8a3228), 0x7a8288, 0); transom(f, GREY[0], -1, dk(G, 0.9)); f.box(0.16, 0.09, 0.3, SX, 0.345, -0.34, 0xb0b8be); f.box(0.13, 0.08, 0.14, SX, 0.435, -0.28, 0xb8c0c6); f.box(0.135, 0.028, 0.145, SX, 0.465, -0.28, 0xffe2a0, true); f.box(0.012, 0.2, 0.012, SX, 0.51, -0.32, dk(G, 0.8)); f.box(0.12, 0.01, 0.01, SX, 0.64, -0.32, dk(G, 0.8));
  if (!K) return;
  f.box(0.07, 0.04, 0.012, SX, 0.69, -0.32, WHITE); f.wall(0.034, 0.042, 0.1, 7, SX, 0.435, -0.44, dk(G, 0.8)); f.cyl(0.038, 0.038, 0.02, 7, SX, 0.53, -0.44, TEAM_A); for (const [z, s] of [[-0.05, 1], [-0.62, -1]]) { f.cyl(0.042, 0.05, 0.04, 7, SX, 0.345, z, dk(G, 0.88)); for (const e of [-1, 1]) f.tube([SX + e * 0.014, 0.372, z], [SX + e * 0.014, 0.39, z + s * 0.13], 0.007, dk(G, 0.6), false, 4); }
  for (const e of [-1, 1]) for (let k = 0; k < 5; k++) f.add(new THREE.PlaneGeometry(0.026, 0.026).rotateY((e * PI) / 2), SX + e * 0.082, 0.392, -0.45 + k * 0.055, 0xffe2a0, true);
  for (let k = 0; k < 5; k++) f.box(0.006, 0.03, 0.006, SX + 0.128, 0.34, -0.58 + k * 0.08, WHITE);
}
function bottle(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 4), S = still(K), G = [0xbfe2d8, 0xc8e0ea, 0xd2e4c4][v], F = c.flag; let n: Lean;
  slip(f, people, 4); hall(p, people, 4, 0.58, -0.72, 0.62, 0.4, 0.36, { door: 0.12, win: [-0.16], side: 1, back: true, roofH: 0.12, dome: [-0.14, 0.1] });
  // la bouteille calée sur la cale, sa mer peinte et ses crêtes, le navire dedans
  flask(f, 14, G, false); { const w = Math.sqrt(0.355 ** 2 - (BY - LEVEL) ** 2); f.add(new THREE.PlaneGeometry(w * 2, 1.04).rotateX(-PI / 2), SX, LEVEL, -0.39, SEA); f.add(new THREE.CircleGeometry(w * 0.98, 8, PI, PI).rotateX(-PI / 2), SX, LEVEL, 0.125, SEA); for (let k = 0; k < 9; k++) f.add(new THREE.BoxGeometry(0.06, 0.008, 0.012), SX + (k % 2 ? 1 : -1) * (0.17 + H(k, 2) * 0.07), LEVEL + 0.002, -0.84 + k * 0.115, WHITE, false, 0, 0, 0.3); }
  for (const z of [-0.66, 0.0]) for (const s of [-1, 1]) f.box(0.09, 0.15, 0.12, SX + s * 0.23, 0.03, z, 0xd8a43c, false, s * 0.5); destroyer(f, K);
  // l'équipage : le nez contre la vitre, les bras au ciel, le capitaine qui salue
  either(S, f, people, 4, 1, SX + 0.09, -0.12, PI / 2, { y: 0.345, L: [-0.05, 0.5, 0.05], R: [0.05, 0.5, 0.05] }); either(K, f, people, 4, 0, SX + 0.09, -0.53, PI / 2, { y: 0.345, L: [-0.05, 0.53, 0.03], R: [0.05, 0.53, 0.03], work: { s: 1, amp: 0.5, freq: 1.2 } }); ours(K, f, 4, SX + 0.02, 0.05, 0.5, { y: 0.35, body: WHITE, beard: [0xd8d4cc, 0.02], R: [0.028, 0.49, 0.02] });
  // celui qui a tenté le goulot : il est resté coincé au ventre ; on tire, un des nôtres, un des leurs
  { const g = f.sub(SX, 0.77); g.ball(0.075, 0, BY, 0.0, TEAM_A, false, 1, 0.95, 0.8); g.box(0.044, 0.044, 0.04, 0, BY - 0.01, 0.075, 0xe87a60); g.box(0.046, 0.014, 0.042, 0, BY + 0.03, 0.074, team(TEAM_A, 0.7)); g.box(0.012, 0.012, 0.006, 0, BY + 0.0, 0.097, DARK); for (const s of [-1, 1]) { g.tube([s * 0.05, BY + 0.01, 0.03], [s * 0.13, BY - 0.055, 0.1], 0.013, TEAM_A, false, 5); g.box(0.024, 0.024, 0.024, s * 0.137, BY - 0.075, 0.108, 0xe8b894); }
    for (const s of [-1, 1]) { g.box(0.12, 0.24, 0.12, s * 0.21, 0, 0.12, 0xd8a43c); either(K, g, people, 4, s > 0 ? 1 : 0, s * 0.205, 0.12, (-s * PI) / 2, { y: 0.24, L: [-0.012, BY - 0.075, 0.06], R: [0.012, BY - 0.06, 0.06], step: 0.03 }); } }
  // le beurre : le grand pot, la brosse, et celui qui beurre le goulot
  { const g = f.sub(0.1, 0.64, -1.9); g.box(0.1, 0.16, 0.1, 0, 0, 0, C.wood); n = mate(K, g, people, 4, 0, 0, 0, { y: 0.16, apron: WHITE, R: [0.03, 0.32, 0.08], work: { s: 1, amp: 0.35, freq: 1, tool: (h, m) => { h.tube([m[0], m[1], m[2] - 0.02], [m[0], m[1] + 0.05, m[2] + 0.1], 0.005, C.wood, false, 3); h.box(0.05, 0.03, 0.02, m[0], m[1] + 0.04, m[2] + 0.105, 0xf6e08a); } } }); void n; } pot(f, 0.24, 0, 0.76, 0.06, 0.09, c.metal, 0xf6e08a); f.ball(0.04, 0.24, 0.1, 0.76, 0xf6e08a, false, 1, 0.7, 1);
  // le bouchon, grand comme une table ; dessus, le chef et ses deux mesures : le goulot, la coque
  { const g = f.sub(0.52, 0.76, 0.5); g.cyl(0.115, 0.1, 0.15, 10, 0, 0, 0, 0xc89a62); g.cyl(0.09, 0.09, 0.004, 10, 0, 0.15, 0, 0xd8b07a); for (let k = 0; k < 6; k++) g.box(0.018, 0.012, 0.006, Math.sin(k * 1.05) * 0.106, 0.04 + (k % 3) * 0.035, Math.cos(k * 1.05) * 0.106, 0x9a6e42, false, 0, k * 1.05); ours(K, g, 4, 0, 0, 0.3, { y: 0.152, L: [-0.02, 0.28, 0.05], R: [0.05, 0.25, 0.03], body: 0x3a4a6a, look: { amp: 0.4, freq: 0.4 } }); g.box(0.045, 0.004, 0.006, -0.02, 0.29, 0.055, GOLD); }
  { const g = f.sub(0.76, 0.6, -0.3); ours(S, g, 4, -0.14, 0, PI / 2, { L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] }); mate(K, g, people, 4, 0.14, 0, -PI / 2, { L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05], look: { amp: 0.4, freq: 0.5 } }); g.box(0.2, 0.018, 0.003, 0, 0.12, 0, 0xf2c84a); for (let k = 0; k < 6; k++) g.box(0.003, 0.008, 0.004, -0.08 + k * 0.032, 0.128, 0, DARK); }
  // la solution rapide : une masse. On le retient, et le souffleur de verre fait rempart de son corps
  { const g = f.sub(0.4, 0.12, -PI / 2 - 0.1); ours(K, g, 4, 0, 0, 0, { L: [-0.01, 0.2, 0.0], R: [0.02, 0.21, 0.0], step: 0.034, work: { s: 1, amp: 0.3, freq: 0.7, tool: (h, m) => { h.tube([m[0], m[1] - 0.04, m[2] + 0.02], [m[0], m[1] + 0.13, m[2] - 0.06], 0.006, C.wood, false, 4); h.box(0.1, 0.055, 0.055, m[0], m[1] + 0.12, m[2] - 0.065, 0x4a4e54); } } }); mate(K, g, people, 4, 0, -0.12, 0, { L: [-0.03, 0.1, 0.09], R: [0.03, 0.1, 0.09], step: 0.03 }); mate(S, g, people, 4, 0, -0.23, 0, { L: [-0.03, 0.1, 0.09], R: [0.03, 0.1, 0.09], step: 0.03 }); }
  n = mate(K, f, people, 4, 0.16, 0.1, PI / 2, { bare: true, body: CREAM, apron: 0x8a5a34, L: [-0.1, 0.17, 0.0], R: [0.1, 0.17, 0.0], beard: [0x2a2220, 0.02], look: { amp: 0.3, freq: 1.2 } }); void n;
  // ses essais d'avant, sur l'étagère : le canard, la barque, le vélo ; le four qui rougeoie
  { const g = f.sub(0.52, -0.42); g.box(0.44, 0.09, 0.08, 0, 0, 0, C.wood); [[-0.15, 0.05], [0, 0.056], [0.15, 0.05]].forEach(([x, r], k) => { for (let j = 0; j < 7; j++) { const a0 = (j / 7) * PI * 2, a1 = ((j + 1) / 7) * PI * 2, P = (a: number, y: number, q: number): V3 => [x + Math.sin(a) * q, y, Math.cos(a) * q * 0.8]; facet(g, [P(a1, 0.09, r), P(a0, 0.09, r), P(a0, 0.18, r), P(a1, 0.18, r)], G); facet(g, [P(a1, 0.18, r), P(a0, 0.18, r), P(a0, 0.215, r * 0.35), P(a1, 0.215, r * 0.35)], dk(G, 0.9)); } g.wall(r * 0.35, r * 0.38, 0.03, 6, x, 0.212, 0, dk(G, 0.75)); g.cyl(r * 0.34, r * 0.34, 0.016, 6, x, 0.24, 0, 0xc89a62); if (k === 0) { g.box(0.03, 0.02, 0.022, x, 0.092, 0, 0xf2c84a); g.box(0.016, 0.018, 0.016, x + 0.012, 0.11, 0, 0xf2c84a); g.box(0.01, 0.006, 0.01, x + 0.024, 0.115, 0, 0xf08a3c); } else if (k === 1) { g.box(0.05, 0.018, 0.024, x, 0.092, 0, WOOD); g.box(0.003, 0.06, 0.003, x, 0.11, 0, DARK); g.box(0.026, 0.036, 0.003, x + 0.015, 0.124, 0, WHITE); } else for (const s of [-1, 1]) g.add(new THREE.TorusGeometry(0.013, 0.003, 3, 6), x + s * 0.017, 0.107, 0, RED); }); }
  { const g = f.sub(0.86, 0.0, -PI / 2); g.box(0.2, 0.2, 0.14, 0, 0, 0, c.brick); g.plate(0.1, 0.07, 0.006, 0, 0.06, 0.072, 0xff8a2a, true); g.box(0.22, 0.02, 0.16, 0, 0.2, 0, dk(c.brick, 0.8)); g.cyl(0.025, 0.035, 0.26, 6, 0.04, 0.22, 0, 0x4a4e54); } K.smoke(0.86, 0.52, 0.04, 0);
  // l'étiquette au goulot, les projecteurs, l'échelle
  { const g = f.sub(SX + 0.115, 0.62, PI / 2 - 0.3); g.box(0.085, 0.1, 0.006, 0, BY - 0.17, 0.02, CREAM, false, 0.12); g.plate(0.026, 0.026, 0.004, -0.016, BY - 0.125, 0.024, TEAM_A); g.plate(0.026, 0.026, 0.004, 0.022, BY - 0.12, 0.024, F); g.tube([0, BY - 0.07, 0.02], [0, BY + 0.0, 0.0], 0.003, ROPE, false, 3); }
  steps(f, [-0.86, 0, -0.42], [-0.6, 0.62, -0.42], 7, 0.07, c.metal); n = ours(K, f, 4, -0.735, -0.42, PI / 2, { y: 0.24, R: [0.03, 0.42, 0.06], work: { s: 1, amp: 0.3, freq: 1.1, tool: (h, m) => h.box(0.03, 0.05, 0.012, m[0], m[1], m[2] + 0.01, 0xf2c84a) } });
  for (const [x, z] of [[-0.7, 0.62], [0.16, -0.72]]) { f.cyl(0.008, 0.01, 0.5, 4, x, 0, z, c.metal); f.box(0.07, 0.05, 0.03, x, 0.49, z, 0xfff0c0, true); } lamp(p, people, 4, 0.92, 0.34, 0.4); tree(p, people, -0.84, -0.8, 0.52, 1); shrub(p, -0.9, 0.76, 0.05, v); shrub(p, 0.92, 0.84, 0.045, v + 1); twoFlags(p, K, people, -0.84, 0.3, 0.72, 0.16, c.metal);
}
function bottleFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 4), G = [0xbfe2d8, 0xc8e0ea, 0xd2e4c4][v]; slip(f, people, 4, true); hallFar(f, people, 4, 0.58, -0.72, 0.62, 0.4, 0.36, { win: [-0.16, 0.12], roofH: 0.12, dome: [-0.14, 0.1] });
  flask(f, 8, G, true); f.box(0.5, 0.004, 1.02, SX, LEVEL - 0.002, -0.39, SEA); destroyer(f, null); f.ball(0.075, SX, BY, 0.77, TEAM_A); f.box(0.045, 0.05, 0.045, SX, BY - 0.01, 0.84, 0xe87a60); for (const s of [-1, 1]) { f.box(0.12, 0.24, 0.12, SX + s * 0.21, 0, 0.89, 0xd8a43c); eitherFar(f, people, 4, s > 0 ? 1 : 0, SX + s * 0.2, 0.89, 0.24); }
  f.cyl(0.115, 0.1, 0.15, 7, 0.52, 0, 0.76, 0xc89a62); eitherFar(f, people, 4, 0, 0.52, 0.76, 0.15); [[0.1, 0.64, 1], [0.4, 0.12, 0], [0.52, 0.12, 1], [0.63, 0.12, 1], [0.16, 0.1, 1], [0.63, 0.56, 0], [0.89, 0.64, 1]].forEach(([x, z, w]) => eitherFar(f, people, 4, w, x, z)); f.box(0.1, 0.06, 0.06, 0.45, 0.25, 0.12, 0x4a4e54); f.cyl(0.06, 0.06, 0.1, 6, 0.24, 0, 0.76, 0xf6e08a); f.box(0.44, 0.18, 0.08, 0.52, 0, -0.42, G); f.box(0.14, 0.22, 0.2, 0.86, 0, 0, c.brick); polesFar(f, -0.84, 0.3, 0.72, 0.16, c.metal); greenFar(f, people, [[-0.84, -0.8, 0.52]]);
}

// ---------- Âge futuriste : le navire à coller ----------

const GLUE = 0xf6c832, KITC = 0x8fb4cc;
const BOW: St[] = [[-0.06, 0.2, 0.11, 0.4], [0.2, 0.185, 0.11, 0.41], [0.44, 0.11, 0.12, 0.44], [0.66, 0.012, 0.16, 0.48]], STERN: St[] = [[-0.86, 0.15, 0.16, 0.37], [-0.6, 0.19, 0.11, 0.375], [-0.24, 0.2, 0.11, 0.39]];
/** Une grappe de pièces : le cadre, les barres, et `parts` accrochées à leur place */
function sprue(g: Lean, w: number, h: number, c: number, bars: number[], tag: string) {
  const r = 0.011; for (const y of [0, h]) g.tube([-w / 2, y + 0.02, 0], [w / 2, y + 0.02, 0], r, c, false, 5); for (const x of [-w / 2, ...bars, w / 2]) g.tube([x, 0.02, 0], [x, h + 0.02, 0], r, c, false, 5); g.plate(0.07, 0.05, 0.01, -w / 2 + 0.06, h + 0.03, 0, c); neonWord(g, tag, -w / 2 + 0.06, h + 0.036, 0.006, 0.42, DARK, DARK, false);
}
function kitShip(p: Parts, K: ConcessionKit, people: People, v: number) {
  const f = new Lean(p), c = pal(people, 5), S = still(K), PL = [0xf0f2f4, 0xe4ecf2, 0xf2eee6][v], F = c.flag, N = c.neon; let n: Lean;
  slip(f, people, 5); hall(p, people, 5, 0.58, -0.74, 0.62, 0.36, 0.36, { door: 0.12, win: [-0.16], side: 1, back: true, roofH: 0.16, dome: [-0.14, 0.1] });
  // la coque en deux moitiés, la fente qui bâille et les fils de colle entre les deux
  const hc = (i: number, k: number) => (k === 0 ? 0xb03c34 : k === 1 ? 0xc84a40 : i % 2 ? PL : dk(PL, 0.97)); hull(f, BOW, hc, dk(PL, 0.86), 0); hull(f, STERN, hc, dk(PL, 0.86), 0); transom(f, STERN[0], -1, dk(PL, 0.8)); transom(f, STERN[2], 1, 0x3a4450); transom(f, BOW[0], -1, 0x3a4450);
  for (const [u, y] of [[0.19, 0.36], [0.17, 0.24], [0.08, 0.15], [-0.06, 0.39], [0.1, 0.39], [-0.18, 0.3]]) { const m: V3 = [SX + u, y - 0.03, -0.15]; f.tube([SX + u, y, -0.24], m, 0.012, GLUE, false, 4); f.tube(m, [SX + u, y, -0.06], 0.012, GLUE, false, 4); } f.ball(0.03, SX + 0.19, 0.2, -0.24, GLUE, false, 0.6, 1.5, 1); f.ball(0.024, SX + 0.2, 0.3, -0.06, GLUE, false, 0.6, 1.6, 1); f.cyl(0.1, 0.11, 0.008, 9, SX + 0.24, 0, -0.16, GLUE);
  for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6).rotateX(PI / 2), SX + s * 0.11, 0.27, -0.08, PL); f.add(new THREE.CircleGeometry(0.02, 6), SX + s * 0.11, 0.27, -0.236, 0x10141a); }
  for (const e of [-1, 1]) { f.tube([SX + e * 0.194, 0.33, 0.18], [SX + e * 0.12, 0.35, 0.43], 0.006, N, 'neon', 4); f.tube([SX + e * 0.198, 0.32, -0.25], [SX + e * 0.187, 0.31, -0.6], 0.006, N, 'neon', 4); }
  // ce qui est déjà collé : la passerelle un peu de travers, une tourelle à l'envers, le mât ; l'autocollant plein de plis
  { const g = f.sub(SX, 0.1, 0.16); g.box(0.24, 0.1, 0.22, 0, 0.4, 0, PL); g.box(0.2, 0.09, 0.16, 0, 0.5, -0.02, PL); g.box(0.205, 0.032, 0.165, 0, 0.535, -0.02, c.glass, true); g.box(0.21, 0.012, 0.17, 0, 0.588, -0.02, N, 'neon'); g.cyl(0.012, 0.02, 0.24, 5, 0, 0.6, -0.05, PL); g.ball(0.036, 0, 0.86, -0.05, WHITE); g.box(0.16, 0.012, 0.012, 0, 0.72, -0.05, PL, false, 0.2); g.box(0.25, 0.012, 0.012, 0, 0.398, 0.115, GLUE); }
  { const g = f.sub(SX, 0.36, 0.5); g.cup(0.05, 0.03, 0.05, 7, 0, 0.44, 0, KITC); g.tube([0, 0.475, 0], [0, 0.45, 0.16], 0.01, KITC, false, 5); g.ball(0.022, 0.03, 0.44, 0.04, GLUE); }
  { const g = f.sub(SX + 0.196, 0.08, PI / 2 - 0.04); g.box(0.15, 0.13, 0.006, 0, 0.24, 0.004, WHITE, false, 0.22); g.box(0.1, 0.05, 0.004, -0.005, 0.272, 0.009, TEAM_EMBLEM, false, 0.22); }
  // l'arrière : la piste de l'hélicoptère, l'hélicoptère collé par le nez, un matelot qui montre à un autre que ça ne va pas
  { const g = f.sub(SX, -0.56); g.add(new THREE.RingGeometry(0.1, 0.115, 14).rotateX(-PI / 2), 0, 0.378, 0, N, 'neon'); g.cyl(0.05, 0.055, 0.006, 8, 0.02, 0.376, 0.02, GLUE); g.add(new THREE.CapsuleGeometry(0.038, 0.06, 2, 6).rotateX(0.35), 0.02, 0.44, 0.02, F); g.add(new THREE.BoxGeometry(0.018, 0.13, 0.018), 0.02, 0.54, 0.055, F, false, 0, 0.35); g.box(0.07, 0.012, 0.03, 0.02, 0.6, 0.078, F); g.box(0.05, 0.03, 0.03, 0.02, 0.405, -0.02, c.glass); g.add(new THREE.BoxGeometry(0.02, 0.22, 0.008), 0.02, 0.44, 0.088, DARK, false, 0, 0.35); g.add(new THREE.BoxGeometry(0.22, 0.02, 0.008), 0.02, 0.44, 0.088, DARK, false, 0, 0.35); }
  ours(K, f, 5, SX + 0.1, -0.38, PI + 0.5, { y: 0.378, R: [0.03, 0.54, 0.06], look: { amp: 0.4, freq: 0.7 } }); mate(S, f, people, 5, SX - 0.05, -0.33, PI, { y: 0.38, L: [-0.05, 0.56, -0.01], R: [0.05, 0.56, -0.01] });
  // la grappe n° 7 : l'hélice, l'ancre, le radar, la tourelle, et trois marins qui attendent qu'on les détache
  { const g = f.sub(0.56, -0.17, 0.42); sprue(g, 0.72, 0.52, KITC, [-0.12, 0.13], '7'); for (const s of [-1, 1]) g.tube([s * 0.3, 0.5, 0], [s * 0.3, 0, -0.16], 0.009, c.metal, false, 4);
    for (let k = 0; k < 4; k++) g.add(new THREE.BoxGeometry(0.04, 0.09, 0.012), -0.24 + Math.sin(k * 1.57) * 0.045, 0.42 + Math.cos(k * 1.57) * 0.045, 0, KITC, false, -k * 1.57); g.ball(0.022, -0.24, 0.42, 0, KITC);
    g.box(0.02, 0.15, 0.014, -0.24, 0.09, 0, KITC); g.add(new THREE.TorusGeometry(0.06, 0.011, 3, 7, PI).rotateZ(PI), -0.24, 0.155, 0, KITC); g.box(0.08, 0.014, 0.014, -0.24, 0.2, 0, KITC); g.tube([-0.36, 0.17, 0], [-0.3, 0.16, 0], 0.006, KITC, false, 3); g.tube([-0.36, 0.42, 0], [-0.29, 0.42, 0], 0.006, KITC, false, 3);
    g.cup(0.075, 0.02, 0.04, 8, 0.245, 0.34, 0, KITC); g.box(0.012, 0.07, 0.012, 0.245, 0.38, 0, KITC); g.cyl(0.05, 0.06, 0.05, 7, 0.245, 0.13, 0, KITC); g.tube([0.245, 0.16, 0], [0.245, 0.17, 0.12], 0.01, KITC, false, 4);
    for (let k = 0; k < 2; k++) { const y = 0.05 + k * 0.26, who = k; either(k ? K : S, g, people, 5, who, 0.005, 0, 0, { y, L: [-0.115, y + 0.13, 0], R: [0.12, y + 0.13, 0], look: k ? { amp: 0.6, freq: 0.5 } : undefined }); } }
  { const g = mate(K, f, people, 5, 0.46, 0.06, 2.8, { apron: 0x3a4a5a, L: [-0.012, 0.19, 0.06], R: [0.012, 0.19, 0.06], work: { s: 1, amp: 0.2, freq: 1.2 } }); g.tube([0.004, 0.17, 0.05], [0.0, 0.27, 0.13], 0.008, RED, false, 4); g.tube([0.02, 0.17, 0.05], [0.016, 0.27, 0.13], 0.008, RED, false, 4); g.box(0.03, 0.02, 0.05, 0.008, 0.265, 0.145, STEEL); }
  // le grand tube de colle jaune et ceux qui sautent dessus ; la flaque
  { const g = f.sub(0.62, 0.7, -0.5); facet(g, [[0.24, 0.005, 0.12], [0.24, 0.005, -0.12], [0.24, 0.03, -0.12], [0.24, 0.03, 0.12]], dk(GLUE, 0.8)); loft(new Lean(p, g.x0, g.z0, g.ry + PI / 2), [[0, 0.07, -0.16, 0.062, 0.062], [0, 0.075, -0.13, 0.085, 0.072], [0, 0.062, 0.05, 0.105, 0.058], [0, 0.016, 0.26, 0.125, 0.012]], 8, (i, k) => (i === 1 && k % 8 < 4 ? GLUE : dk(GLUE, 0.92))); g.box(0.1, 0.05, 0.006, -0.02, 0.05, 0.095, RED, false, 0, 0.06);
    g.add(new THREE.CylinderGeometry(0.03, 0.05, 0.07, 7).rotateZ(PI / 2), -0.19, 0.07, 0, WHITE); g.add(new THREE.CylinderGeometry(0.012, 0.026, 0.08, 6).rotateZ(PI / 2), -0.26, 0.07, 0, RED); g.cyl(0.13, 0.14, 0.008, 10, -0.4, 0, 0.03, GLUE); g.cyl(0.06, 0.065, 0.008, 8, -0.3, 0, -0.06, GLUE); g.tube([-0.29, 0.068, 0], [-0.33, 0.01, 0.01], 0.016, GLUE, false, 5);
    const jump = (who: number, x: number, ph: number) => { const draw = (q: Parts) => either(S, g.on(q, [0, 0, 0]), people, 5, who, x, 0, who ? 0.6 : -0.4, { y: 0.13, L: [-0.06, 0.32, 0], R: [0.06, 0.32, 0] }); if (K.fan) K.fan(draw, g.w(x, 0, 0), [0, 0, 1], 0.02, 1.2, ph, 0.05); else draw(p); }; jump(0, -0.06, 0); jump(1, 0.08, 1.6); }
  // les deux collés par la main : chacun tire de son côté, un pied contre l'autre
  { const g = f.sub(0.1, 0.62, 0.2); either(K, g, people, 5, 0, -0.105, 0, PI / 2, { L: [-0.05, 0.14, -0.05], R: [0.012, 0.13, 0.1], step: 0.04, look: { amp: 0.3, freq: 0.9 } }); either(K, g, people, 5, 1, 0.105, 0, -PI / 2, { R: [0.05, 0.14, -0.05], L: [-0.012, 0.13, 0.1], step: 0.04, look: { amp: 0.3, freq: 0.8, phase: 1 } }); g.ball(0.026, 0, 0.13, 0, GLUE, false, 1.3, 1, 1); for (const s of [-1, 1]) g.tube([s * 0.012, 0.115, 0], [s * 0.02, 0.05, 0.004], 0.006, GLUE, false, 4); g.cyl(0.05, 0.055, 0.007, 8, -0.02, 0, 0.02, GLUE); }
  // la notice en lumière : la flèche va d'un point d'interrogation à l'autre ; l'ingénieure la tourne dans tous les sens
  { const g = f.sub(-0.68, 0.6, 0.5); g.cyl(0.045, 0.055, 0.03, 8, 0, 0, 0, c.metal); g.box(0.24, 0.2, 0.006, 0, 0.16, 0, 0x1e4a66); for (const [w, h, x, y] of [[0.25, 0.008, 0, 0.36], [0.25, 0.008, 0, 0.155], [0.1, 0.012, -0.01, 0.25]]) g.box(w, h, 0.01, x, y, 0, N, 'neon'); g.plate(0.05, 0.05, 0.006, -0.08, 0.27, 0.004, WHITE, 'neon'); g.plate(0.05, 0.03, 0.006, 0.075, 0.2, 0.004, WHITE, 'neon'); n = folk(K, g, 0.17, 0.09, -2.2, WHITE, { long: true, hair: 0x6a3a2a, legs: 0x3a4a5a, R: [0.03, 0.2, 0.0], look: { amp: 0.4, freq: 0.6 } }); }
  // le couvercle de la boîte, posé par terre : le navire, tel qu'il devrait être
  { const g = f.sub(0.79, 0.24, 0.42); g.box(0.34, 0.035, 0.24, 0, 0, 0, TEAM_A); const top = (w: number, d: number, x: number, z: number, y: number, k: number) => g.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), x, y, z, k); top(0.31, 0.21, 0, 0, 0.0365, 0x9ad4ea); top(0.31, 0.07, 0, 0.07, 0.038, SEA); top(0.2, 0.035, 0, 0.028, 0.0395, WHITE); top(0.2, 0.02, 0, 0.05, 0.0395, 0xc84a40); top(0.08, 0.04, 0.01, -0.01, 0.0395, WHITE); top(0.008, 0.05, 0.01, -0.055, 0.0395, WHITE); top(0.05, 0.03, 0.12, -0.075, 0.0395, F); top(0.05, 0.03, -0.12, -0.075, 0.0395, TEAM_A); }
  // le peintre et ses petits pots : la ligne de flottaison ondule
  { const g = f.sub(0.02, 0.26, -PI / 2); mate(K, g, people, 5, 0, 0, 0, { bare: true, body: CREAM, R: [0.03, 0.2, 0.06], work: { s: 1, amp: 0.3, freq: 0.8, tool: (h, m) => { h.tube([m[0], m[1] - 0.05, m[2] - 0.02], [m[0], m[1] + 0.05, m[2] + 0.06], 0.006, C.wood, false, 4); h.box(0.022, 0.03, 0.022, m[0], m[1] + 0.045, m[2] + 0.066, RED); } } }); [RED, TEAM_A, F, GOLD].forEach((k, i) => { g.cyl(0.028, 0.026, 0.036, 7, 0.08 + (i % 2) * 0.062, 0, -0.03 - Math.floor(i / 2) * 0.062, WHITE); g.cyl(0.024, 0.024, 0.004, 7, 0.08 + (i % 2) * 0.062, 0.036, -0.03 - Math.floor(i / 2) * 0.062, k); }); }
  // la pièce en trop, que le nôtre regarde sans comprendre ; le bout de grappe vidé, par terre
  { const g = f.sub(0.84, 0.46, -0.6); ours(K, g, 5, 0, 0, 0, { bare: true, L: [-0.01, 0.15, 0.06], R: [0.03, 0.2, 0.0], look: { amp: 0.5, freq: 0.4 } }); g.add(new THREE.TorusGeometry(0.035, 0.01, 3, 7, PI * 1.4), -0.005, 0.175, 0.075, KITC); g.box(0.012, 0.05, 0.012, -0.005, 0.1, 0.075, KITC); }
  { const g = f.sub(-0.8, -0.3, 0.2); const flat = (a: V3, b: V3) => g.tube(a, b, 0.009, KITC, false, 4); flat([-0.1, 0.01, -0.16], [0.1, 0.01, -0.16]); flat([-0.1, 0.01, 0.16], [0.1, 0.01, 0.16]); flat([-0.1, 0.01, -0.16], [-0.1, 0.01, 0.16]); flat([0.1, 0.01, -0.16], [0.1, 0.01, 0.16]); flat([-0.1, 0.01, 0.02], [-0.04, 0.01, 0.02]); mate(S, g, people, 5, 0, 0.0, 1.4, { sit: true, y: 0.018, bare: true }); }
  for (const [x, z] of [[0.14, -0.62], [0.93, -0.44]]) lamp(p, people, 5, x, z, 0.44); tree(p, people, -0.84, -0.8, 0.52, 1); shrub(p, -0.9, 0.78, 0.05, v); shrub(p, 0.93, 0.9, 0.045, v + 1); twoFlags(p, K, people, -0.84, 0.3, 0.76, 0.16, c.metal); void n;
}
function kitShipFar(q: Parts, people: People, v: number) {
  const f = new Lean(q), c = pal(people, 5), PL = [0xf0f2f4, 0xe4ecf2, 0xf2eee6][v]; slip(f, people, 5, true); hallFar(f, people, 5, 0.58, -0.74, 0.62, 0.36, 0.36, { win: [-0.16, 0.12], roofH: 0.16, dome: [-0.14, 0.1] });
  const hc = (_: number, k: number) => (k < 2 ? 0xbc443a : PL); hull(f, BOW, hc, dk(PL, 0.86), 0); hull(f, [STERN[0], STERN[2]], hc, dk(PL, 0.86), 0); transom(f, STERN[0], -1, dk(PL, 0.8)); transom(f, STERN[2], 1, 0x3a4450); transom(f, BOW[0], -1, 0x3a4450); f.box(0.36, 0.05, 0.2, SX, 0.3, -0.15, GLUE); f.box(0.05, 0.14, 0.2, SX + 0.17, 0.18, -0.15, GLUE); for (const e of [-1, 1]) f.box(0.01, 0.012, 0.3, SX + e * 0.198, 0.32, -0.42, c.neon, 'neon');
  { const g = f.sub(SX, 0.1, 0.16); g.box(0.24, 0.1, 0.22, 0, 0.4, 0, PL); g.box(0.2, 0.09, 0.16, 0, 0.5, -0.02, c.glass, true); g.box(0.21, 0.014, 0.17, 0, 0.59, -0.02, c.neon, 'neon'); g.shell('tb', 0.03, 0.24, 0.03, 0, 0.6, -0.05, PL); g.ball(0.04, 0, 0.86, -0.05, WHITE); }
  { const g = f.sub(0.56, -0.17, 0.42); for (const y of [0.02, 0.54]) g.box(0.74, 0.022, 0.022, 0, y - 0.01, 0, KITC); for (const x of [-0.36, -0.12, 0.13, 0.36]) g.shell('tb', 0.022, 0.52, 0.022, x, 0.02, 0, KITC); g.box(0.13, 0.13, 0.02, -0.24, 0.355, 0, KITC); g.box(0.1, 0.14, 0.02, -0.24, 0.1, 0, KITC); g.box(0.13, 0.06, 0.06, 0.245, 0.34, 0, KITC); g.box(0.1, 0.06, 0.1, 0.245, 0.13, 0, KITC); eitherFar(g, people, 5, 0, 0.005, 0, 0.02); eitherFar(g, people, 5, 1, 0.005, 0, 0.27); }
  { const g = f.sub(0.62, 0.7, -0.5); g.box(0.4, 0.1, 0.2, 0.05, 0.01, 0, GLUE); g.box(0.12, 0.05, 0.05, -0.22, 0.05, 0, RED); g.box(0.24, 0.01, 0.24, -0.4, 0, 0.03, GLUE); eitherFar(g, people, 5, 0, -0.06, 0, 0.12); eitherFar(g, people, 5, 1, 0.08, 0, 0.12); } { const g = f.sub(0.1, 0.62, 0.2); eitherFar(g, people, 5, 0, -0.105, 0); eitherFar(g, people, 5, 1, 0.105, 0); g.box(0.08, 0.05, 0.05, 0, 0.1, 0, GLUE); }
  { const g = f.sub(-0.68, 0.6, 0.5); g.box(0.24, 0.2, 0.02, 0, 0.16, 0, 0x1e4a66); g.box(0.12, 0.05, 0.026, 0, 0.23, 0, c.neon, 'neon'); blob(g, 0.17, 0.09, 0, WHITE); } { const g = f.sub(0.79, 0.24, 0.42); g.box(0.34, 0.035, 0.24, 0, 0, 0, TEAM_A); g.box(0.3, 0.004, 0.2, 0, 0.035, 0, 0x9ad4ea); } eitherFar(f, people, 5, 1, 0.46, 0.06); eitherFar(f, people, 5, 0, 0.84, 0.46); blob(f, 0.02, 0.26, 0, CREAM); polesFar(f, -0.84, 0.3, 0.76, 0.16, c.metal); greenFar(f, people, [[-0.84, -0.8, 0.52]]);
}

export function allyShipyardModel(p: Parts, age: number, people: People, K: ConcessionKit, v = 0) {
  const a = Math.min(5, Math.max(2, age)) - 2; v = ((v % 3) + 3) % 3;
  [twin, race, bottle, kitShip][a](p, K, people, v); const q = K.far?.(); if (q) [twinFar, raceFar, bottleFar, kitShipFar][a](q, people, v);
}
