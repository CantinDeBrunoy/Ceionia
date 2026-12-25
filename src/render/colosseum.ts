import * as THREE from 'three';
import { Parts } from './parts';
import { quad, type ModelKit, type V3, PI, SKIN, HAIR } from './frame';
import { Lean, H, dk, IRON } from './maquette';
import { folk } from './barber';
import { ground, paving, tufts } from './stable';
import { arenaBout } from './arena';
import { champion } from './champions';
import { crowd, loft, loftOn, pawn, taken, type Seat } from './football';
import { TEAM_EMBLEM, TEAM_FLAG } from './teamPaint';

/**
 * Le Colisée (l'arène de l'Antiquité, 3 × 3) façon maquette (chantier des bâtiments détaillés, lot 14g, 25 déc. 2026), l'entrée
 * vers +z. L'histoire : le Colosse, la statue géante du Soleil qui a donné son nom au Colisée, a quitté son socle pour venir
 * regarder. Accoudé au bord, le menton dans la main. Gardé de l'ancien : les trois étages d'arcades, le vélum de couleur, la loge
 * de pourpre, le quadrige doré. Le combat est où le dit `arenaBout`, la foule du tournoi où le dit `arenaSpots(1)` (partagée avec
 * l'arène mahina : ses rayons et ses hauteurs ne bougent pas, les gradins passent dessous). `bare` : sans les deux pugilistes
 */
const A = 1.4, EZ = 0.8, CZ = -0.06, N = 28, DT = (2 * PI) / N, RIM = 0.755;
const TRAV = [0xe6d8b4, 0xeccfae, 0xdcd6c4], CORN = [0xcdb98e, 0xd2a888, 0xb8b2a0], SAILS = [[0xb8402e, 0xf2ead2, 0xe0b45a], [0x2f6a9a, 0xf2ead2, 0xe0b45a], [0x7a2f6a, 0xf2ead2, 0xd8803a]];
const COL = 0xf6efda, MARB = 0xf6f2e6, DARK = 0x4a3a2c, SAND = 0xe4c88e, PURP = 0x6e2a72, GOLD = 0xe8b83a, BRONZE = 0xd89c3a, SUN = 0xffd76a, LIT = 0xffc878, WOOD = 0x8a5f3e;
/** Un point de l'ovale : angle depuis +x, +z (l'entrée) à PI / 2 */
const X = (r: number, t: number) => r * Math.cos(t), Z = (r: number, t: number) => CZ + EZ * r * Math.sin(t);
/** Le cap du dehors, à l'angle `t` de l'ovale */
const out = (t: number) => Math.atan2(EZ * Math.cos(t), Math.sin(t));
const wrap = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));

// ---------- les gradins ----------

/** Six rangs : au premier les sénateurs en blanc, au dernier le peuple */
const ROWS = 6, seatR = (k: number) => 0.83 + k * 0.0775, seatY = (k: number) => 0.165 + k * 0.078;
/** Le lion évadé, assis au deuxième rang : personne ne veut de la place d'à côté */
const LION = { t: -0.72, k: 1 };
function seats(): Seat[] {
  const all: Seat[] = [];
  for (let k = 0; k < ROWS; k++) { const r = seatR(k), n = Math.round((2 * PI * r * 0.9) / 0.1); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 2 * PI - PI, x = X(r, t), z = Z(r, t); all.push({ x, y: seatY(k), z, ry: Math.atan2(-x, CZ - z), t, tier: k, row: k, i }); } }
  return all.filter((s) => taken(s, [0.92, 0.84, 0.8, 0.74, 0.7, 0.66][s.row] * (s.z > CZ + 0.25 ? 0.36 : 1), 71) && Math.abs(wrap(s.t + PI / 2)) > (s.row < 3 ? 0.24 : -1) && Math.abs(wrap(s.t - PI / 2)) > (s.row > 3 ? 0.2 : -1)
    && !(Math.abs(wrap(s.t - LION.t)) < 0.24 - Math.abs(s.row - LION.k) * 0.06 && Math.abs(s.row - LION.k) <= 2) && !(s.row > 3 && Math.abs(wrap(s.t + 2.4)) < 0.3));
}

/** Un spectateur du fond, en huit triangles : une robe en deux pans, un visage en coin, des cheveux ; vu de devant seulement */
function extra(g: Lean, s: Seat, ry: number, c: number, h: number) {
  const q = g.sub(s.x, s.z, ry), y = s.y, w = (a: number, b: number, d: number) => q.w(a, y + b, d), skin = SKIN[Math.floor(H(h, 1) * 4)], hair = HAIR[Math.floor(H(h, 2) * 4)];
  quad(g.p, w(-0.036, 0, -0.01), w(0, 0, 0.026), w(0, 0.08, 0), w(0, 0.08, 0), c); quad(g.p, w(0, 0, 0.026), w(0.036, 0, -0.01), w(0, 0.08, 0), w(0, 0.08, 0), dk(c, 0.92));
  quad(g.p, w(-0.018, 0.064, 0), w(0, 0.064, 0.018), w(0, 0.092, 0.018), w(-0.018, 0.092, 0), skin); quad(g.p, w(0, 0.064, 0.018), w(0.018, 0.064, 0), w(0.018, 0.092, 0), w(0, 0.092, 0.018), skin); quad(g.p, w(-0.019, 0.093, 0), w(0, 0.093, 0.019), w(0.019, 0.093, 0), w(0, 0.093, -0.019), hair);
}
export function colosseumModel(p: Parts, K: ModelKit, bare = false, v = 0) {
  v = ((v % 3) + 3) % 3; const f = new Lean(p), T = TRAV[v], C = CORN[v], S = SAILS[v];
  facade(f, T, C); cavea(f, T, C); box(f, K);
  crowd(K, f, seats(), 1, 71, (g, s, h) => { const c = s.row === 0 ? 0xfaf8f0 : [0xf2eee2, 0xe8dcc0, 0xb8402e, 0xe0b45a, 0x8a6a9a, 0x6a8ab8, 0xc8783a][Math.floor(H(h, 6) * 7)]; if (s.z < CZ + 0.45 && H(h, 13) > 0.14) extra(g, s, s.ry + (H(h, 9) - 0.5) * 0.4, c, h); else pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.4, c, h, { up: H(h, 11) > 0.84 }); });
  // le sable, les deux pugilistes et l'arbitre
  f.add(new THREE.CircleGeometry(0.72, 28).scale(1, EZ, 1).rotateX(-PI / 2), 0, -0.006, CZ, SAND); for (let k = 0; k < 6; k++) ground(f, -0.5 + H(k, 2), CZ - 0.26 + 0.5 * H(k, 3), 0.05 + 0.04 * H(k, 1), 0.035, dk(SAND, 0.92), 80 + k, -0.004, 7, 2);
  const b = arenaBout(1); if (!bare) for (const s of [0, 1] as const) champion(K, f, 1, s, s ? 0.075 : -0.075, b.y - 0.006, b.cz + (s ? -0.012 : 0.012), s ? -PI / 2 : PI / 2);
  folk(K, f, 0.03, CZ - 0.2, 0.25, 0xf2eee2, { skirt: 0xf2eee2, R: [0.05, 0.2, 0.03], work: { s: 1, amp: 0.3, freq: 0.8, tool: (h, w) => h.tube(w, [w[0] + 0.02, w[1] + 0.08, w[2] + 0.04], 0.004, WOOD, false, 3) } });
  // les étendards du village, au mur d'en haut
  for (const t of [-2.0, -2.85, -0.42, -1.15, 2.75]) { const g = f.sub(X(1.292, t), Z(1.292, t), out(t) + PI); g.plate(0.13, 0.15, 0.006, 0, 0.585, 0, TEAM_FLAG); }
  colossus(f, K); lion(f, K); velarium(f, K, S); gate(f, K, T, C); around(f, K, S);
  if (K.far) far(K.far(), v);
}

/** Trois étages d'arcades : en bas les torches, au milieu les statues, en haut les fenêtres */
function facade(f: Lean, T: number, C: number) {
  const e = 0.018; loft(f, N, 0, 2 * PI, () => [[A + 0.02, -0.004], [A + 0.02, 0.026], [A, 0.026], [A, 0.2], [A + e, 0.2], [A + e, 0.222], [A, 0.222], [A, 0.405], [A + e, 0.405], [A + e, 0.427], [A, 0.427], [A, 0.6], [A + e, 0.6], [A + e, 0.62], [A, 0.62], [A, 0.72], [A + 0.024, 0.735], [A + 0.024, RIM], [A - 0.1, RIM], [A - 0.1, 0.64]], (j) => ([3, 7, 11].includes(j) ? null : j === 0 || j === 1 ? dk(T, 0.82) : [4, 5, 8, 9, 12, 13, 15, 16].includes(j) ? C : j === 17 ? dk(T, 1.06) : j === 18 ? dk(T, 0.9) : T), false, true, EZ, CZ);
  const arch = (g: Lean, w: number, h: number, y: number, z: number, c: number, glow = false) => { const q = (x: number, u: number) => g.w(x, u, z), a = w / 2, k = y + h + w * 0.4; quad(g.p, q(-a, y), q(a, y), q(a, y + h), q(-a, y + h), c, glow); quad(g.p, q(-a, y + h), q(a, y + h), q(a * 0.55, k), q(-a * 0.55, k), c, glow); };
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) * DT, r = A * Math.cos(DT / 2), g = f.sub(X(r, t), Z(r, t), out(t)), L = Math.hypot(X(A, t + DT / 2) - X(A, t - DT / 2), Z(A, t + DT / 2) - Z(A, t - DT / 2)), w = L * 0.52, d = Math.abs(wrap(t - PI / 2));
    if (d > 0.2) { if (d < 2.4) { arch(g, w * 1.28, 0.1, 0.026, 0.003, COL); arch(g, w * 1.28, 0.1, 0.222, 0.003, COL); } arch(g, w, 0.09, 0.026, 0.006, i % 2 ? LIT : DARK, i % 2 === 1); arch(g, w, 0.09, 0.222, 0.006, DARK); arch(g, w * 0.96, 0.08, 0.427, 0.004, i % 3 ? DARK : LIT, i % 3 === 0);
      // la statue du deuxième étage, une plaque et une tête
      if (d < 2.3 && i % 2 === 0) { g.plate(0.03, 0.062, 0.008, 0, 0.226, 0.012, MARB); g.plate(0.02, 0.02, 0.008, 0, 0.29, 0.012, MARB); } if (i % 4 === 1) g.plate(0.045, 0.034, 0.004, 0, 0.65, 0.002, DARK); }
    const a = i * DT; if (Math.abs(wrap(a - PI / 2)) > 0.18) f.sub(X(A, a), Z(A, a), out(a)).shell('tbd', 0.024, 0.575, 0.03, 0, 0.026, 0, COL);
  }
}
/** Le mur de marbre du sable, les six rangs, les bouches d'où sort la foule, les portes des gladiateurs */
function cavea(f: Lean, T: number, C: number) {
  const prof: [number, number][] = [[0.72, -0.006], [0.72, 0.14], [0.79, 0.14]]; for (let k = 0; k < ROWS; k++) prof.push([seatR(k) - 0.039, seatY(k)], [seatR(k) + 0.039, seatY(k)]); prof.push([1.3, seatY(5)], [1.3, RIM]);
  loft(f, 24, 0, 2 * PI, () => prof, (j) => (j === 0 ? MARB : j === 1 ? C : j >= 14 ? dk(T, 0.86) : j < 6 ? (j % 2 ? 0xfaf6ea : dk(MARB, 0.86)) : j < 12 ? (j % 2 ? T : dk(T, 0.84)) : j % 2 ? 0xc89a68 : 0x9a7048), false, false, EZ, CZ);
  for (let i = 0; i < 8; i++) { const t = ((i + 0.5) * PI) / 4, g = f.sub(X(0.985, t), Z(0.985, t), out(t) + PI); g.shell('bd', 0.09, 0.1, 0.05, 0, seatY(2) - 0.03, 0, MARB); g.plate(0.06, 0.075, 0.004, 0, seatY(2) - 0.012, 0.026, DARK); }
  for (const s of [-1, 1]) { const g = f.sub(s * 0.716, CZ, (-s * PI) / 2); g.plate(0.13, 0.13, 0.008, 0, 0, 0, C); g.plate(0.09, 0.1, 0.01, 0, 0, 0, DARK); for (const x of [-0.025, 0, 0.025]) g.plate(0.006, 0.1, 0.012, x, 0, 0, 0x8a8078); }
}
/** La loge de pourpre, au fond : l'empereur lève les yeux vers son nouveau voisin */
function box(f0: Lean, K: ModelKit) {
  const f = f0.sub(0, -0.79); f.shell('b', 0.42, 0.32, 0.26, 0, 0, 0, MARB); f.plate(0.4, 0.12, 0.006, 0, 0.19, 0.133, PURP); for (const y of [0.18, 0.305]) f.plate(0.42, 0.014, 0.01, 0, y, 0.133, GOLD); f.plate(0.09, 0.08, 0.004, 0, 0.21, 0.138, TEAM_EMBLEM);
  for (const x of [-0.18, 0.18]) for (const z of [-0.1, 0.1]) f.wall(0.012, 0.014, 0.25, 6, x, 0.32, z, COL);
  f.shell('', 0.46, 0.014, 0.3, 0, 0.57, 0, GOLD); const q = (x: number, y: number, z: number) => f.w(x, y, z); for (const s of [-1, 1]) quad(f.p, q(s * 0.24, 0.58, 0.16), q(s * 0.24, 0.58, -0.16), q(0, 0.68, -0.16), q(0, 0.68, 0.16), PURP, false, true); for (const z of [0.158, -0.158]) quad(f.p, q(-0.24, 0.58, z), q(0.24, 0.58, z), q(0, 0.68, z), q(0, 0.68, z), dk(PURP, 0.8), false, true);
  for (let i = 0; i < 6; i++) f.add(new THREE.ConeGeometry(0.03, 0.045, 3, 1, true).rotateX(PI), -0.19 + i * 0.076, 0.547, 0.152, i % 2 ? GOLD : PURP); f.ball(0.02, 0, 0.695, 0.15, GOLD, false, 1, 1, 1, 0);
  f.shell('b', 0.09, 0.16, 0.03, 0, 0.32, -0.07, GOLD); { const g = folk(K, f, 0, 0.02, -0.5, PURP, { y: 0.32, skirt: 0xfaf6ea, L: [-0.05, 0.46, 0.03], R: [0.03, 0.5, 0.05] }); g.wall(0.024, 0.024, 0.01, 7, 0, 0.532, 0, GOLD); } folk(K, f, 0.12, 0.05, -0.3, 0xe8a0b0, { y: 0.32, skirt: 0xe8a0b0, long: true }); folk(K, f, -0.12, 0.05, 0.2, 0xfaf6ea, { y: 0.32, skirt: 0xfaf6ea, bald: true });
}
/** Le Colosse : le Soleil de bronze, ses rayons allumés, accoudé au bord derrière la cavea, le menton dans la main */
function colossus(f0: Lean, K: ModelKit) {
  const ry = 0.837, f = f0.sub(-1.13, -1.08, ry), B = BRONZE, D = dk(B, 0.8), E = dk(B, 1.12);
  // la robe à plis, le buste penché, les épaules et le manteau
  loftOn((r, y, t) => f.w(r * Math.cos(t), y, r * Math.sin(t) * 0.8 + Math.max(0, y - 0.45) * 0.22 - 0.03), f.p, 12, 0, 2 * PI, () => [[0.2, 0], [0.165, 0.3], [0.15, 0.56], [0.2, 0.82], [0.225, 0.96], [0.1, 1.06]], (j, i) => (j < 2 ? (i % 2 ? D : B) : j === 2 ? E : j === 4 ? E : B), false, true);
  f.add(new THREE.CylinderGeometry(0.172, 0.172, 0.034, 12, 1, true).scale(1, 1, 0.82), 0, 0.55, -0.005, GOLD);
  const l: [V3, V3, V3] = [[-0.21, 0.97, 0.09], [-0.31, 0.8, 0.27], [0.0, 0.79, 0.34]], r: [V3, V3, V3] = [[0.21, 0.97, 0.09], [0.24, 0.79, 0.31], [0.09, 1.07, 0.27]];
  for (const [a, b, c] of [l, r]) { f.ball(0.078, ...a, E, false, 1, 0.92, 1, 0); f.tube(a, b, 0.052, B, false, 7); f.ball(0.054, ...b, B, false, 1, 1, 1, 0); f.tube(b, c, 0.044, E, false, 7); f.ball(0.054, ...c, E, false, 1.1, 0.8, 1, 0); }
  // la tête, un peu penchée sur la main : le visage, les boucles, les sept rayons
  const h = f.sub(0.03, 0.2, 0.12), y = 1.215; h.wall(0.055, 0.065, 0.1, 7, 0, 1.03, -0.03, B); h.ball(0.125, 0, y, 0, E, false, 0.92, 1.08, 0.96, 1); h.ball(0.128, 0, y + 0.03, -0.028, D, false, 1, 1.02, 0.92, 1);
  for (const s of [-1, 1]) { h.shell('b', 0.034, 0.014, 0.012, s * 0.042, y + 0.012, 0.108, 0x3a2414); h.shell('b', 0.045, 0.012, 0.016, s * 0.043, y + 0.034, 0.105, D, false, s * 0.16); } h.shell('', 0.022, 0.05, 0.03, 0, y - 0.022, 0.108, B); h.shell('', 0.05, 0.01, 0.012, 0, y - 0.05, 0.106, 0x8a4a20);
  for (let i = 0; i < 6; i++) { const a = PI * 0.06 + (i / 5) * PI * 0.88; h.ball(0.038, Math.cos(a) * 0.112, y + 0.012 + Math.sin(a) * 0.1, 0.045, D, false, 1, 1, 1, 0); }
  h.add(new THREE.TorusGeometry(0.128, 0.012, 3, 10, PI), 0, y + 0.03, 0.0, GOLD); for (let i = 0; i < 7; i++) { const a = PI * 0.08 + (i / 6) * PI * 0.84, L = i % 2 ? 0.12 : 0.16, r2 = 0.13 + L / 2; h.add(new THREE.ConeGeometry(0.02, L, 4, 1, true).rotateZ(a - PI / 2), Math.cos(a) * r2, y + 0.03 + Math.sin(a) * r2, 0, SUN, true); }
  // deux pigeons sur son bras, et l'intendant qui lui demande, d'en bas, de regagner son socle
  for (const [x, z, a] of [[-0.19, 0.3, 0.6], [-0.11, 0.33, -0.5]]) { const g = f.sub(x, z, a); g.ball(0.018, 0, 0.855, 0, 0xc8ccd4, false, 0.8, 0.8, 1.4, 0); g.ball(0.01, 0, 0.874, 0.022, 0x7a8494, false, 1, 1, 1, 0); }
  void K;
}
/** Le lion, assis au milieu des places vides, sage comme un sénateur */
function lion(f0: Lean, K: ModelKit) {
  const t = LION.t, r = seatR(LION.k), f = f0.sub(X(r, t), Z(r, t), Math.atan2(-X(r, t), CZ - Z(r, t))), y = seatY(LION.k), c = 0xdca24a, m = 0x8a4a22;
  f.ball(0.05, 0, y + 0.05, -0.012, c, false, 0.9, 1.15, 0.9, 1); f.ball(0.056, 0, y + 0.128, 0.012, m, false, 1.05, 1.05, 0.7, 1); f.ball(0.038, 0, y + 0.128, 0.036, c, false, 1, 1, 1, 0); f.shell('b', 0.03, 0.018, 0.022, 0, y + 0.112, 0.066, 0xf0d8a8); f.shell('b', 0.012, 0.008, 0.01, 0, y + 0.126, 0.074, 0x2a1a14); for (const s of [-1, 1]) { f.shell('b', 0.008, 0.01, 0.006, s * 0.014, y + 0.14, 0.066, 0x2a1a14); f.ball(0.012, s * 0.034, y + 0.17, 0.02, c, false, 1, 1, 1, 0); f.wall(0.012, 0.014, 0.062, 5, s * 0.022, y, 0.034, c); f.shell('b', 0.024, 0.014, 0.03, s * 0.022, y, 0.044, 0xf0d8a8); }
  const pv = f.w(0.04, y + 0.02, -0.03), q = f.on(K.sway(pv, [Math.sin(f.ry), 0, Math.cos(f.ry)], 0.35, 0.7), pv); q.tube([0.04, y + 0.02, -0.03], [0.085, y + 0.05, -0.03], 0.007, c, false, 4); q.tube([0.085, y + 0.05, -0.03], [0.095, y + 0.09, -0.03], 0.007, c, false, 4); q.ball(0.015, 0.096, y + 0.1, -0.03, m, false, 1, 1.2, 1, 0);
}
/** Le vélum : les mâts, les toiles tendues sauf devant le Colosse et l'entrée, un marin à la manœuvre */
function velarium(f: Lean, K: ModelKit, S: number[]) {
  const n = 16, a = (i: number) => (i * 2 * PI) / n + PI / 16, at = (r: number, y: number, t: number) => f.w(X(r, t), y, Z(r, t));
  for (let i = 0; i < n; i++) { const t = a(i); if (Math.abs(wrap(t + 2.4)) < 0.3 || Math.abs(wrap(t - PI / 2)) < 0.25) continue; f.wall(0.008, 0.01, 0.38, 4, X(A + 0.012, t), 0.6, Z(A + 0.012, t), WOOD); f.shell('b', 0.022, 0.022, 0.022, X(A + 0.012, t), 0.976, Z(A + 0.012, t), GOLD); }
  let c = 0; for (let i = 0; i < n; i++) { const t0 = a(i), t1 = a(i + 1), m = (t0 + t1) / 2; if (Math.abs(wrap(m + 2.4)) < 0.55 || Math.abs(wrap(m - PI / 2)) < 0.8) continue;
    const P: [number, number][] = [[A + 0.01, 0.965], [1.27, 0.89], [1.13, 0.87]]; for (let j = 0; j < 2; j++) quad(f.p, at(P[j][0], P[j][1], t0), at(P[j + 1][0], P[j + 1][1], t0), at(P[j + 1][0], P[j + 1][1], t1), at(P[j][0], P[j][1], t1), j ? S[c % 3] : dk(S[c % 3], 0.94), false, true);
    const w = at(1.13, 0.87, t0), x = at(1.13, 0.87, t1), y = at(1.125, 0.835, m); quad(f.p, w, x, y, y, dk(S[c % 3], 0.86), false, true); c++; }
  for (const t of [PI - 0.62]) { const g = f.sub(X(1.35, t), Z(1.35, t), out(t) + PI + (t < 1 ? 1 : -1) * 0.9); folk(K, g, 0, 0, 0, 0x4a7ab0, { y: RIM, legs: 0xc89870, L: [-0.02, RIM + 0.15, 0.07], R: [0.02, RIM + 0.17, 0.07], work: { s: 1, amp: 0.25, freq: 0.9 } }); const m = a(t < 1 ? 0 : 7); f.tube([g.X(0, 0.07), RIM + 0.16, g.Z(0, 0.07)], [X(A, m), 0.95, Z(A, m)], 0.004, 0xe8dcc0, false, 3); }
}
/** La porte triomphale et son quadrige */
function gate(f0: Lean, K: ModelKit, T: number, C: number) {
  const f = f0.sub(0, CZ + EZ * A), W = 0.52; f.shell('b', W, 0.8, 0.13, 0, 0, 0.0, T); const z = 0.066;
  const arch = (w: number, h: number, y: number, x: number, d: number, c: number, glow = false) => { const n = 6; f.plate(w, h, 0.004, x, y, d, c, glow); f.add(new THREE.CircleGeometry(w / 2, n, 0, PI), x, y + h, d + 0.002, c, glow); };
  arch(0.24, 0.25, 0, 0, z, COL); arch(0.18, 0.24, 0, 0, z + 0.004, LIT, true); for (const s of [-1, 1]) f.plate(0.07, 0.2, 0.012, s * 0.05, 0, z + 0.006, WOOD, false, 0, s * 0.5);
  for (const s of [-1, 1]) { f.wall(0.022, 0.026, 0.45, 7, s * 0.19, 0.03, z + 0.03, COL); f.shell('b', 0.066, 0.03, 0.066, s * 0.19, 0, z + 0.03, COL); f.shell('', 0.066, 0.026, 0.066, s * 0.19, 0.475, z + 0.03, C); arch(0.07, 0.1, 0.56, s * 0.17, z, DARK); f.plate(0.03, 0.09, 0.01, s * 0.17, 0.56, z + 0.004, MARB); f.plate(0.022, 0.024, 0.01, s * 0.17, 0.65, z + 0.004, MARB); }
  f.shell('b', W + 0.02, 0.036, 0.16, 0, 0.5, 0.012, C); f.plate(0.17, 0.17, 0.008, 0, 0.56, z, TEAM_EMBLEM); f.shell('b', W + 0.04, 0.036, 0.19, 0, 0.79, 0.0, C);
  // le quadrige : quatre chevaux au galop, le char, l'aurige
  for (let i = 0; i < 4; i++) { const x = -0.105 + i * 0.07, g = f.sub(x, 0.03, (x * 1.6)), y = 0.826, c = i % 2 ? GOLD : BRONZE; g.shell('', 0.034, 0.042, 0.09, 0, y + 0.045, 0, c); g.tube([0, y + 0.075, 0.035], [0, y + 0.13, 0.065], 0.016, c, false, 5); g.shell('', 0.02, 0.024, 0.05, 0, y + 0.122, 0.082, c, false, 0, 0); g.tube([0, y + 0.09, 0.03], [0, y + 0.14, 0.045], 0.01, dk(c, 0.75), false, 3); for (const s of [-1, 1]) { g.tube([s * 0.011, y, -0.045], [s * 0.011, y + 0.05, -0.034], 0.007, c, false, 3); g.tube([s * 0.011, y + 0.05, 0.035], [s * 0.011, y + 0.035 + (s > 0 ? 0.015 : 0), 0.08], 0.007, c, false, 3); } g.tube([0, y + 0.08, -0.045], [0, y + 0.05, -0.08], 0.008, dk(c, 0.75), false, 3); }
  { const y = 0.826; f.shell('b', 0.13, 0.07, 0.06, 0, y + 0.012, -0.065, GOLD); for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 8).rotateZ(PI / 2), s * 0.074, y + 0.035, -0.065, dk(GOLD, 0.8)); f.wall(0.016, 0.034, 0.1, 6, 0, y + 0.07, -0.065, BRONZE); f.ball(0.022, 0, y + 0.188, -0.065, GOLD, false, 1, 1, 1, 0); f.tube([0.018, y + 0.15, -0.06], [0.06, y + 0.21, -0.04], 0.008, BRONZE, false, 4); f.add(new THREE.TorusGeometry(0.02, 0.005, 3, 8), 0.065, y + 0.225, -0.04, SUN, true); f.tube([-0.018, y + 0.14, -0.06], [-0.05, y + 0.1, 0.02], 0.007, BRONZE, false, 4); }
  void K;
}
/** Le parvis : le marchand de petits colosses, la cage ouverte et son gardien, le socle vide, les pins */
function around(f: Lean, K: ModelKit, S: number[]) {
  paving(f, -0.42, 0.42, 1.12, 1.46, 5, 2, 0xd8c8a4, 191); ground(f, -1.12, 1.16, 0.34, 0.28, 0xc8ac78, 192, -0.004, 14, 4); ground(f, 1.12, 1.16, 0.34, 0.28, 0xc8ac78, 193, -0.004, 14, 4);
  for (const s of [-1, 1]) { const g = f.sub(s * 0.36, 1.3); g.wall(0.02, 0.034, 0.13, 6, 0, 0, 0, C2); g.cup(0.05, 0.024, 0.03, 8, 0, 0.13, 0, C2); g.add(new THREE.ConeGeometry(0.036, 0.08, 5, 1, true), 0, 0.195, 0, 0xff9a3a, true); g.tube([s * 0.1, 0, -0.06], [s * 0.1, 0.42, -0.06], 0.007, WOOD, false, 4); g.shell('b', 0.11, 0.17, 0.005, s * 0.1, 0.22, -0.05, TEAM_FLAG); g.shell('b', 0.13, 0.012, 0.012, s * 0.1, 0.39, -0.055, GOLD); }
  // le marchand de souvenirs : des petits colosses d'or, rayons compris
  { const g = f.sub(1.12, 1.16, 0.45); g.shell('b', 0.36, 0.12, 0.13, 0, 0, 0, 0xa8744a); g.shell('b', 0.4, 0.012, 0.16, 0, 0.12, 0, WOOD); for (const x of [-0.18, 0.18]) for (const z of [-0.12, 0.08]) g.shell('tb', 0.014, z > 0 ? 0.33 : 0.39, 0.014, x, 0, z, WOOD); for (let i = 0; i < 6; i++) { const x = -0.175 + i * 0.07, q = (a: number, b: number, c: number) => g.w(a, b, c); quad(g.p, q(x - 0.035, 0.32, 0.13), q(x + 0.035, 0.32, 0.13), q(x + 0.035, 0.4, -0.15), q(x - 0.035, 0.4, -0.15), i % 2 ? S[1] : S[0], false, true); quad(g.p, q(x - 0.035, 0.32, 0.13), q(x + 0.035, 0.32, 0.13), q(x, 0.28, 0.133), q(x, 0.28, 0.133), i % 2 ? S[1] : S[0], false, true); }
    for (let i = 0; i < 4; i++) { const x = -0.12 + i * 0.08; g.wall(0.008, 0.016, 0.045, 5, x, 0.132, 0.02, GOLD); g.shell('b', 0.018, 0.02, 0.018, x, 0.177, 0.02, GOLD); for (const a of [-0.7, 0, 0.7]) g.add(new THREE.ConeGeometry(0.004, 0.024, 3, 1, true).rotateZ(-a), x + Math.sin(a) * 0.022, 0.19 + Math.cos(a) * 0.022, 0.02, SUN); }
    folk(K, g, 0, -0.08, 0, 0x5a8a6a, { skirt: 0xe8dcc0, R: [0.05, 0.22, 0.05], beard: [0x4a3426, 0.03], work: { s: 1, amp: 0.3, freq: 1.1 } }); folk(K, g, -0.1, 0.17, PI, 0xb8402e, { skirt: 0xb8402e, R: [0.03, 0.15, 0.05] }); folk(K, g, 0.04, 0.2, PI - 0.3, 0xf2eee2, { skirt: 0xf2eee2, long: true }); }
  // la cage du lion, porte ouverte, et son gardien qui se gratte la tête
  { const g = f.sub(-1.1, 1.14, -0.35), W = 0.3, Dp = 0.18, y = 0.075; g.shell('', W, 0.02, Dp, 0, y, 0, WOOD); g.shell('b', W + 0.02, 0.02, Dp + 0.02, 0, y + 0.2, 0, WOOD); for (let i = 0; i <= 6; i++) for (const z of i % 6 ? [-Dp / 2] : [-Dp / 2, Dp / 2]) g.shell('tb', 0.009, 0.18, 0.009, -W / 2 + (i * W) / 6, y + 0.02, z, IRON); for (const x of [-W / 2, W / 2]) g.shell('tb', 0.009, 0.18, 0.009, x, y + 0.02, 0, IRON); for (let i = 1; i < 3; i++) g.shell('tb', 0.009, 0.18, 0.009, -W / 2 + (i * W) / 6, y + 0.02, Dp / 2, IRON);
    { const d = g.sub(W / 2, Dp / 2, -1.9); for (let i = 0; i < 4; i++) d.shell('tb', 0.009, 0.17, 0.009, -0.045 * i, y + 0.02, 0, IRON); for (const h of [0.02, 0.17]) d.shell('b', 0.145, 0.012, 0.012, -0.068, y + h, 0, IRON); } for (const x of [-0.1, 0.1]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 8).rotateX(PI / 2), x, 0.045, s * 0.105, WOOD); g.shell('b', 0.07, 0.02, 0.06, -0.06, y + 0.02, 0, 0xe8d08a); g.tube([-0.02, y + 0.03, 0.03], [0.05, y + 0.03, 0.05], 0.007, 0xf6f0e0, false, 4);
    folk(K, g, 0.06, 0.22, PI - 0.3, 0x3f7a8a, { skirt: 0x3f7a8a, R: [0.025, 0.225, 0.01], L: [-0.045, 0.1, 0.03], work: { s: 1, amp: 0.2, freq: 1.5 } }); g.tube([-0.045, 0, 0.27], [-0.03, 0.24, 0.25], 0.005, WOOD, false, 4); }
  // le socle du Colosse, vide : deux empreintes dorées, une pancarte, les traces de ses pas derrière
  { const g = f.sub(1.17, -1.14, 0.7), z = 0.13; g.shell('b', 0.4, 0.05, 0.36, 0, 0, 0, C2); g.shell('b', 0.32, 0.24, 0.28, 0, 0.05, 0, MARB); g.shell('b', 0.37, 0.03, 0.33, 0, 0.29, 0, C2); g.plate(0.2, 0.07, 0.004, 0, 0.15, 0.141, GOLD); for (let i = 0; i < 4; i++) g.plate(0.024, 0.03, 0.004, -0.06 + i * 0.04, 0.17, 0.144, 0x8a5a20); for (const s of [-1, 1]) { g.cyl(0.036, 0.036, 0.006, 8, s * 0.065, 0.32, z - 0.09, BRONZE); g.cyl(0.026, 0.026, 0.006, 7, s * 0.065, 0.32, z - 0.17, BRONZE); } }
  for (const [x, z, a] of [[0.62, -1.32, -1.5], [0.36, -1.4, -1.6], [0.1, -1.33, -1.5], [-0.18, -1.4, -1.6], [-0.46, -1.33, -1.5], [-0.72, -1.36, -1.4]]) { const g = f.sub(x, z, a); g.add(new THREE.CircleGeometry(0.05, 8).rotateX(-PI / 2).scale(0.75, 1, 1.35), 0, -0.004, 0.02, 0x9a8450); }
  // les pins parasols
  for (const [x, z, s] of [[1.38, 0.72, 1], [-1.39, 0.7, 0.9], [1.4, -0.72, 0.85]]) { f.tube([x, 0, z], [x + 0.015, 0.36 * s, z], 0.016 * s, 0x7a5a3e, false, 5); f.ball(0.12 * s, x, 0.4 * s, z, 0x5a8a4a, false, 0.7, 0.5, 1.05, 0); f.ball(0.08 * s, x, 0.45 * s, z, 0x6a9a54, false, 0.8, 0.5, 1, 0); }
  tufts(f, [[-0.66, 1.4], [0.7, 1.4], [1.42, 1.4], [-1.42, 1.38], [-1.42, 0.3], [1.43, 0.2], [-1.43, -0.5]]);
}
const C2 = 0xd8c49a;
/** De loin : l'ovale et ses arcades sombres, la foule en taches, les toiles, la porte, le Colosse et ses rayons */
function far(q: Parts, v: number) {
  const f = new Lean(q), T = TRAV[v], C = CORN[v], S = SAILS[v], n = 20; loft(f, n, 0, 2 * PI, () => [[A + 0.01, -0.004], [A + 0.01, 0.2], [A + 0.01, 0.222], [A + 0.01, 0.41], [A + 0.01, 0.43], [A + 0.01, RIM], [A - 0.1, RIM]], (j) => (j === 1 || j === 3 ? C : T), false, true, EZ, CZ);
  for (let i = 0; i < n; i++) { const t = ((i + 0.5) * 2 * PI) / n, r = (A + 0.01) * Math.cos(PI / n), g = f.sub(X(r, t), Z(r, t), out(t)); if (Math.abs(wrap(t - PI / 2)) < 0.2) continue; for (const [y, h, lit] of [[0.02, 0.14, i % 2], [0.235, 0.14, 0], [0.445, 0.12, i % 3 ? 0 : 1]]) quad(q, g.w(-0.07, y, 0.004), g.w(0.07, y, 0.004), g.w(0.07, y + h, 0.004), g.w(-0.07, y + h, 0.004), lit ? LIT : DARK, !!lit); }
  const P = [0xf2eee2, 0xc88a5a, 0xe0c890, 0xa86a5a, 0xc0a8b0, 0xd8b070]; loft(f, n, 0, 2 * PI, () => [[0.72, -0.006], [0.72, 0.15], [0.98, 0.42], [1.3, RIM]], (j, i) => (j ? P[(i * 5 + j * 2) % 6] : MARB), false, false, EZ, CZ); f.add(new THREE.CircleGeometry(0.72, 16).scale(1, EZ, 1).rotateX(-PI / 2), 0, 0, CZ, SAND);
  for (let i = 0, c = 0; i < 16; i++) { const t0 = (i * PI) / 8 + PI / 16, t1 = t0 + PI / 8, m = (t0 + t1) / 2; if (Math.abs(wrap(m + 2.4)) < 0.55 || Math.abs(wrap(m - PI / 2)) < 0.8) continue; quad(q, f.w(X(A, t0), 0.965, Z(A, t0)), f.w(X(1.13, t0), 0.87, Z(1.13, t0)), f.w(X(1.13, t1), 0.87, Z(1.13, t1)), f.w(X(A, t1), 0.965, Z(A, t1)), S[c++ % 3], false, true); }
  f.shell('b', 0.42, 0.32, 0.26, 0, 0, -0.79, MARB); f.add(new THREE.ConeGeometry(0.32, 0.13, 4, 1, true).rotateY(PI / 4).scale(1, 1, 0.7), 0, 0.63, -0.79, PURP); f.shell('tb', 0.4, 0.26, 0.2, 0, 0.32, -0.8, dk(PURP, 0.7));
  { const g = f.sub(0, CZ + EZ * A); g.shell('b', 0.52, 0.82, 0.13, 0, 0, 0, T); g.plate(0.18, 0.31, 0.004, 0, 0, 0.066, LIT, true); g.plate(0.17, 0.17, 0.004, 0, 0.56, 0.066, TEAM_EMBLEM); g.shell('b', 0.28, 0.12, 0.13, 0, 0.82, 0.02, GOLD); g.shell('b', 0.05, 0.1, 0.05, 0, 0.92, -0.05, BRONZE); }
  { const g = f.sub(-1.13, -1.08, 0.837), B = BRONZE; g.wall(0.21, 0.19, 0.98, 7, 0, 0, 0.02, B); g.ball(0.23, 0, 0.96, 0.09, B, false, 1, 0.4, 0.8, 0); for (const s of [-1, 1]) g.tube([s * 0.21, 0.97, 0.09], [s * 0.27, 0.79, 0.3], 0.055, B, false, 4); g.tube([-0.31, 0.8, 0.29], [0, 0.79, 0.34], 0.05, B, false, 4); g.tube([0.24, 0.79, 0.31], [0.09, 1.07, 0.27], 0.05, B, false, 4); const h = g.sub(0.03, 0.2, 0.12); h.ball(0.135, 0, 1.22, 0, dk(B, 1.1), false, 1, 1.05, 1, 1); for (let i = 0; i < 7; i++) { const a = PI * 0.08 + (i / 6) * PI * 0.84; h.add(new THREE.ConeGeometry(0.024, 0.15, 3, 1, true).rotateZ(a - PI / 2), Math.cos(a) * 0.2, 1.245 + Math.sin(a) * 0.2, 0, SUN, true); } }
  f.shell('b', 0.32, 0.32, 0.28, 1.17, 0, -1.14, MARB, false, 0, 0.7); { const g = f.sub(1.12, 1.16, 0.45); g.shell('b', 0.36, 0.12, 0.13, 0, 0, 0, 0xa8744a); g.shell('b', 0.42, 0.03, 0.28, 0, 0.34, -0.01, S[0]); } f.shell('b', 0.3, 0.26, 0.18, -1.1, 0.03, 1.14, 0x6a5038, false, 0, -0.35); for (const [x, z] of [[1.38, 0.72], [-1.39, 0.7], [1.4, -0.72]]) f.ball(0.12, x, 0.38, z, 0x5a8a4a, false, 0.62, 0.5, 1, 0);
}
