import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, dk, flowers, blob } from './maquette';
import { folk } from './barber';
import { tree, lampPost } from './police';
import { lying, still } from './health';
import { up } from './fire';
import { TOWN, TOWN5, OLIVE, OLIVED, KHAKI, CREAM, WHITE, LIT, GOLD, STEEL, RED, DARK, SUIT, soldier, trooper, mast, strip, facet, scute, boss, archway, shutters } from './garrison';
import { TEAM_FLAG, TEAM_EMBLEM, TEAM_A } from './teamPaint';

/**
 * La station radar (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8b, 24 déc. 2026), âges 4 et 5, de -1 à 1,
 * façade vers +z.
 * - Époque moderne, l'étendoir : la grande antenne tourne au vent toute la journée, alors la garnison y a mis son linge à
 *   sécher. Les caleçons font le tour du ciel, et dans la salle ouverte, sur l'écran, l'ennemi a la forme d'un caleçon.
 * - Âge futuriste, la chouette : ses yeux sont deux paraboles et sa tête fait le tour complet. Elle a repéré une souris, et
 *   toute la garnison la cherche sur la pointe des pieds.
 */

// ---------- Époque moderne : l'étendoir ----------

const AX = 0.36, AZ = -0.3, AY = 0.86, RH = 0.36;
/** Linge pendu au point (x, y, z), à plat dans le sens `ry` : 0 chaussettes, 1 caleçon long, 2 chemise, 3 caleçon à pois, 4 serviette */
function cloth(f: Lean, x: number, y0: number, z: number, ry: number, kind: number, c: number, k = 1) {
  const g = f.sub(x, z, ry, k), t = 0.007, y = y0 / k;
  if (kind === 0) for (const s of [-1, 1]) { g.box(0.024, 0.07, t, s * 0.02, y - 0.07, 0, c); g.box(0.04, 0.02, t, s * 0.02 + 0.008, y - 0.088, 0, RED); }
  else if (kind === 1) { g.box(0.084, 0.04, t, 0, y - 0.04, 0, c); for (const s of [-1, 1]) { g.box(0.034, 0.115, t, s * 0.025, y - 0.15, 0, c, false, s * 0.05); g.box(0.038, 0.012, t + 0.002, s * 0.03, y - 0.155, 0, dk(c, 0.82)); } g.box(0.086, 0.01, t + 0.002, 0, y - 0.01, 0, dk(c, 0.82)); }
  else if (kind === 2) { g.box(0.075, 0.1, t, 0, y - 0.1, 0, c); for (const s of [-1, 1]) g.box(0.024, 0.08, t, s * 0.052, y - 0.084, 0, c, false, s * 0.3); g.box(0.008, 0.09, t + 0.002, 0, y - 0.1, 0, dk(c, 0.8)); }
  else if (kind === 3) { g.box(0.09, 0.045, t, 0, y - 0.045, 0, c); for (const s of [-1, 1]) g.box(0.043, 0.035, t, s * 0.025, y - 0.075, 0, c); for (const [a, b] of [[-0.026, -0.026], [0.024, -0.02], [0.004, -0.05]]) g.box(0.013, 0.013, t + 0.003, a, y + b, 0, RED); }
  else { g.box(0.085, 0.11, t, 0, y - 0.11, 0, c); for (const e of [0.022, 0.082]) g.box(0.086, 0.012, t + 0.002, 0, y - 0.112 + e, 0, WHITE); }
}
/** L'antenne : sa nappe à damier rouge et blanc, creusée vers +z, son treillis, son cornet ; puis les cordes et le linge */
function dish(a: Lean, y: number, full: boolean) {
  const n = full ? 8 : 6, m = 3, P = (i: number, j: number): V3 => { const u = (i / n) * 2 - 1, w = ((j / m) * 2 - 1) * Math.sqrt(1 - 0.62 * u * u); return [0.56 * u, y + 0.17 + 0.18 * w, -0.05 + 0.17 * u * u + 0.07 * w * w]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; facet(a, q, (i + j) % 2 ? RED : WHITE); facet(a, q.map(([x, h, z]): V3 => [x, h, z - 0.008]).reverse(), (i + j) % 2 ? dk(RED, 0.72) : 0xb8b4aa); }
  if (!full) return;
  for (const u of [-0.36, 0, 0.36]) { const z = -0.075 + 0.17 * (u / 0.56) ** 2; a.tube([u, y + 0.02, z + 0.03], [u, y + 0.32, z + 0.03], 0.008, STEEL, false, 4); a.tube([u, y + 0.17, z], [0, y + 0.05, -0.13], 0.007, STEEL, false, 4); } a.tube([-0.46, y + 0.17, 0.02], [0, y + 0.17, -0.09], 0.007, STEEL, false, 4); a.tube([0.46, y + 0.17, 0.02], [0, y + 0.17, -0.09], 0.007, STEEL, false, 4);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN[v], S = still(K);
  f.box(1.86, 0.006, 1.0, 0, -0.009, 0.46, T.ground); for (const [x, z, a] of [[-0.3, 0.86, 0.2], [0.24, 0.52, -0.3], [-0.78, 0.4, 0.5]]) strip(f, x, z, 0.16, 0.012, dk(T.ground, 0.9), a);
  // le local : à gauche la salle des écrans, sa toile de toit roulée pour l'été, à droite la porte et les bureaux sous l'antenne
  const w = 1.24, D = 0.56, g = f.sub(0, AZ), zf = D / 2, HB = 0.5; g.box(w + 0.03, 0.026, D + 0.03, 0, 0, 0, 0xb0a890); g.box(0.52, RH, D, 0.36, 0, 0, T.wall); g.box(0.56, 0.03, D + 0.05, 0.37, RH, 0, T.roof); g.box(0.48, 0.01, D - 0.04, 0.37, RH + 0.03, 0, dk(T.roof, 1.16));
  g.box(0.73, HB, 0.03, -0.255, 0, -zf + 0.015, T.wall); g.box(0.75, 0.022, 0.05, -0.265, HB, -zf + 0.015, T.roof); g.box(0.03, RH, D, -w / 2 + 0.015, 0, 0, T.wall); g.box(0.05, 0.022, D + 0.02, -w / 2 + 0.015, RH, 0, T.roof); g.add(new THREE.CylinderGeometry(0.034, 0.034, D - 0.06, 8).rotateX(PI / 2), -w / 2 + 0.015, RH + 0.052, 0.01, CREAM); for (const z of [-0.16, 0.16]) g.box(0.074, 0.074, 0.014, -w / 2 + 0.015, RH + 0.016, z, C.darkwood);
  // l'écran rond et sa tache en forme de caleçon, le faisceau qui balaie ; les opérateurs et leurs pupitres, le lieutenant qui montre
  { const z = -zf + 0.042, x = -0.25, y = 0.27; g.plate(0.68, 0.46, 0.012, x - 0.005, 0.026, z - 0.012, 0x35433c); g.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 18).rotateX(PI / 2), x, y, z + 0.006, DARK); g.add(new THREE.CircleGeometry(0.185, 18), x, y, z + 0.017, 0x14643a, 'neon'); for (const r of [0.065, 0.125]) g.add(new THREE.RingGeometry(r, r + 0.004, 16), x, y, z + 0.0185, 0x6aff9a, 'neon');
    { const q = g.sub(x - 0.085, z + 0.02), e = 0xe8ffe8; q.plate(0.13, 0.05, 0.003, 0, y + 0.075, 0, e, 'neon'); for (const s of [-1, 1]) q.plate(0.05, 0.06, 0.003, s * 0.04, y + 0.016, 0, e, 'neon'); }
    const pv = g.w(x, y, z + 0.022), r = g.on(K.turn(pv, [0, 0, 1], -0.25), pv); r.box(0.008, 0.18, 0.003, x, y, z + 0.022, 0x9affb8, 'neon'); r.add(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 6).rotateX(PI / 2), x, y, z + 0.024, DARK);
    for (const s of [-1, 1]) { g.plate(0.08, 0.1, 0.006, x + s * 0.27, 0.2, z, DARK); for (let k = 0; k < 6; k++) g.plate(0.014, 0.014, 0.004, x + s * 0.27 - 0.022 + (k % 3) * 0.022, 0.22 + Math.floor(k / 3) * 0.035, z + 0.006, [0xff5a4a, 0x5aff8a, 0xffd24a][(k + (s > 0 ? 1 : 0)) % 3], 'neon'); }
    for (const q of [-0.17, 0.12]) { const h = g.sub(x + q, 0.03); h.box(0.17, 0.085, 0.06, 0, 0.026, -0.06, OLIVED); h.box(0.17, 0.008, 0.08, 0, 0.111, -0.055, STEEL); h.box(0.07, 0.05, 0.03, 0, 0.119, -0.075, DARK); h.plate(0.054, 0.036, 0.003, 0, 0.126, -0.059, 0x6aff9a, 'neon'); h.cyl(0.03, 0.03, 0.05, 7, 0, 0.026, 0.05, STEEL); const n = soldier(S, h, 0, 0.05, PI, { sit: true, y: 0.076, beret: false, L: [-0.034, 0.13, 0.06], R: q > 0 ? [0.06, 0.25, 0.01] : [0.034, 0.13, 0.06] }); n.box(0.052, 0.01, 0.014, 0, 0.196, 0, DARK); for (const s of [-1, 1]) n.box(0.012, 0.024, 0.022, s * 0.024, 0.168, 0, DARK); }
    { const n = soldier(S, g, -0.06, -0.1, -2.3, { y: 0.026, L: [-0.03, 0.12, 0.03], R: [0.05, 0.2, 0.08] }); n.box(0.03, 0.01, 0.01, 0, 0.169, 0.022, 0x4a3426); } for (const s of [-1, 1]) g.box(0.05, 0.02, 0.03, x + s * 0.27, 0.4, z + 0.012, 0xfff4d0, true); }
  // la porte, les fenêtres, l'écusson ; les autres faces, l'échelle du toit
  { const z = zf; g.plate(0.11, 0.21, 0.01, 0.24, 0.026, z, T.roof); g.plate(0.06, 0.05, 0.004, 0.24, 0.16, z + 0.01, LIT, true); g.box(0.2, 0.016, 0.1, 0.24, 0.25, z + 0.04, T.roof); g.box(0.16, 0.026, 0.09, 0.24, 0, z + 0.05, 0xb0a890); shutters(g, 0.47, 0.13, z, 0.08, 0.12, T.roof); }
  { const q = g.sub(0, -zf, PI); shutters(q, -0.23, 0.14, 0, 0.09, 0.13, T.roof); q.plate(0.27, 0.27, 0.006, 0.26, 0.13, 0, CREAM); q.plate(0.24, 0.24, 0.004, 0.26, 0.145, 0.005, TEAM_EMBLEM); for (const s of [-1, 1]) q.box(0.008, RH + 0.12, 0.008, -0.47 + s * 0.035, 0, 0.03, STEEL); for (let k = 0; k < 9; k++) q.box(0.07, 0.007, 0.007, -0.47, 0.03 + k * 0.045, 0.03, STEEL); } for (const s of [-1, 1]) { const q = g.sub((s * w) / 2, 0, (s * PI) / 2); if (s > 0) for (const x of [-0.12, 0.12]) shutters(q, x, 0.14, 0, 0.08, 0.12, T.roof); else { q.plate(0.18, 0.18, 0.006, 0, 0.1, 0, CREAM); q.plate(0.16, 0.16, 0.004, 0, 0.11, 0.005, TEAM_EMBLEM); } }
  // la tour en treillis, sa couronne ; l'antenne qui tourne, ses cordes et tout le linge de la garnison
  { const y0 = RH + 0.04, y1 = AY - 0.05; for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.tube([AX + sx * 0.13, y0, AZ + sz * 0.13], [AX + sx * 0.06, y1, AZ + sz * 0.06], 0.012, OLIVED, false, 5); for (let k = 0; k < 4; k++) { const a = (k * PI) / 2, q = f.sub(AX, AZ, a); for (const [b, h] of [[y0 + 0.02, 0.18], [y0 + 0.2, 0.19]]) { const r0 = 0.13 - ((b - y0) / (y1 - y0)) * 0.07, r1 = 0.13 - ((b + h - y0) / (y1 - y0)) * 0.07; q.tube([-r0, b, r0], [r1, b + h, r1], 0.006, OLIVED, false, 3); q.tube([r0, b, r0], [-r1, b + h, r1], 0.006, OLIVED, false, 3); } }
    f.cyl(0.12, 0.1, 0.03, 10, AX, y1, AZ, STEEL); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3; f.box(0.016, 0.014, 0.016, AX + Math.sin(a) * 0.112, y1 + 0.028, AZ + Math.cos(a) * 0.112, 0xffd24a, true); }
    const pv = f.w(AX, AY, AZ), a = f.on(K.turn(pv, [0, 1, 0], 0.07), pv).sub(AX, AZ), y = AY; a.cyl(0.05, 0.07, 0.06, 9, 0, y - 0.02, 0, OLIVED); a.box(0.09, 0.05, 0.42, 0, y + 0.02, -0.06, OLIVED); a.box(0.13, 0.09, 0.08, 0, y + 0.0, -0.28, DARK); dish(a, y + 0.02, true); a.tube([0, y + 0.05, 0.12], [0, y + 0.12, 0.44], 0.011, STEEL); a.box(0.06, 0.05, 0.05, 0, y + 0.11, 0.43, OLIVED); a.ball(0.012, 0, y + 0.4, 0.0, 0xff4a3a, true);
    const E: V3[] = [[-0.55, y + 0.13, 0.14], [0, y + 0.12, 0.46], [0.55, y + 0.13, 0.14], [0, y + 0.06, -0.33]], L: [number, number, number][][] = [[[0.24, 1, 0xe85a4a], [0.52, 0, WHITE], [0.77, 3, WHITE]], [[0.22, 2, TEAM_A as number], [0.48, 3, 0xf4e08a], [0.76, 1, CREAM]], [[0.26, 4, 0x7ab0d0], [0.55, 0, 0xf4e08a], [0.8, 2, WHITE]], [[0.2, 1, 0xf0b0c0], [0.46, 2, KHAKI], [0.74, 4, 0x8ac08a]]];
    for (let k = 0; k < 4; k++) { const A = E[k], B = E[(k + 1) % 4], ry = -Math.atan2(B[2] - A[2], B[0] - A[0]), at = (t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - 0.03 * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t]; for (let i = 0; i < 2; i++) a.tube(at(i / 2), at((i + 1) / 2), 0.0035, WHITE, false, 3); for (const [t, kind, c] of L[k]) { const q = at(t); cloth(a, q[0], q[1], q[2], ry, kind, c, 1.3); } } }
  // l'étendeur sur son grand escabeau, qui attrape le linge au passage, son panier au pied
  { const h = f.sub(0.68, 0.17, -0.45), H = 0.52; for (const s of [-1, 1]) for (const e of [-1, 1]) h.tube([s * 0.075, 0, e * 0.1], [s * 0.035, H, e * 0.014], 0.008, C.wood, false, 4); for (let k = 1; k < 7; k++) h.box(0.14 - k * 0.011, 0.008, 0.026, 0, k * 0.074, 0.1 - k * 0.0122, C.wood); h.box(0.09, 0.012, 0.06, 0, H, 0, C.wood); soldier(K, h, 0, 0, PI, { y: H + 0.012, L: [-0.05, H + 0.24, 0.03], R: [0.05, H + 0.24, 0.03], work: { s: 1, amp: 0.3, freq: 0.7, tool: (z, a) => cloth(z, a[0], a[1], a[2], 0, 3, WHITE) } }); basket(f, 0.52, 0.27, 0); }
  // la cour : le baquet et sa mousse, la montagne de linge, celui qui court avec son panier, une chaussette sur la figure
  { const q = f.sub(-0.58, 0.46, 0.35); q.cup(0.13, 0.11, 0.1, 12, 0, 0, 0, C.wood); for (const y of [0.02, 0.075]) q.wall(0.126 + y * 0.06, 0.124 + y * 0.06, 0.012, 12, 0, y, 0, STEEL); q.cyl(0.118, 0.118, 0.004, 12, 0, 0.1, 0, 0x9ad4ea); for (let k = 0; k < 8; k++) q.ball(0.026 + (k % 3) * 0.008, Math.sin(k * 0.8) * 0.07, 0.108, Math.cos(k * 0.8) * 0.07, WHITE); q.box(0.09, 0.13, 0.012, 0.0, 0.07, 0.06, dk(C.wood, 1.2)); for (let k = 0; k < 4; k++) q.box(0.07, 0.006, 0.006, 0, 0.13 + k * 0.016, 0.068, STEEL);
    soldier(K, q, 0.0, 0.19, PI, { beret: false, body: WHITE, L: [-0.03, 0.13, 0.09], R: [0.03, 0.14, 0.1], work: { s: 1, amp: 0.35, freq: 1.4 } }); }
  { const q = f.sub(-0.24, 0.62); for (const [x, y, z, r, c] of [[0, 0.03, 0, 0.09, WHITE], [0.07, 0.025, 0.04, 0.06, 0x7ab0d0], [-0.06, 0.03, 0.04, 0.06, 0xe85a4a], [0.01, 0.09, 0.01, 0.06, CREAM], [-0.02, 0.05, -0.06, 0.06, TEAM_A as number]]) q.ball(r, x, y, z, c, false, 1, 0.6, 1); cloth(q, 0.09, 0.11, 0.09, 0.4, 3, WHITE); }
  { const n = soldier(S, f, 0.16, 0.66, 1.2, { step: 0.035, L: [-0.042, 0.13, 0.07], R: [0.042, 0.13, 0.07] }); basket(n, 0, 0.085, 0.1); n.box(0.02, 0.05, 0.006, 0.004, 0.13, 0.03, WHITE); n.box(0.03, 0.014, 0.006, 0.012, 0.125, 0.03, WHITE); n.box(0.022, 0.01, 0.007, 0.004, 0.17, 0.03, RED); }
  // le colonel en caleçon, qui attend son pantalon ; le groupe électrogène, la lisière
  { const n = folk(S, f, 0.6, 0.6, -0.5, OLIVE, { legs: 0xe8b894, L: [-0.045, 0.11, 0.02], R: [0.045, 0.11, 0.02], hair: 0xd8d4cc }); n.box(0.066, 0.036, 0.044, 0, 0.05, 0, WHITE); for (const [x, y] of [[-0.018, 0.056], [0.012, 0.068], [0.022, 0.054]]) n.box(0.01, 0.01, 0.003, x, y, 0.023, RED); n.box(0.052, 0.014, 0.05, 0, 0.18, 0.004, OLIVED); n.box(0.05, 0.005, 0.03, 0, 0.18, 0.036, DARK); n.box(0.032, 0.01, 0.01, 0, 0.143, 0.022, 0xd8d4cc); for (const s of [-1, 1]) n.box(0.024, 0.01, 0.024, s * 0.04, 0.126, 0, GOLD); n.box(0.03, 0.014, 0.004, 0.012, 0.1, 0.018, GOLD); }
  { const q = f.sub(-0.8, -0.3, -0.35); q.box(0.16, 0.13, 0.1, 0, 0.02, 0, OLIVE); q.box(0.17, 0.012, 0.11, 0, 0.15, 0, OLIVED); for (let k = 0; k < 4; k++) q.plate(0.09, 0.008, 0.004, -0.02, 0.05 + k * 0.022, 0.05, DARK); q.ball(0.011, 0.055, 0.12, 0.052, 0x5aff8a, 'neon'); q.cyl(0.012, 0.012, 0.06, 6, -0.05, 0.16, 0, DARK); f.tube([-0.74, 0.03, -0.32], [-0.62, 0.03, -0.36], 0.008, DARK, false, 4); }
  mast(f, -0.9, 0.12, 0.7); lampPost(f, 0.93, 0.8, 0.34, OLIVED); lampPost(f, -0.93, 0.82, 0.34, OLIVED); tree(f, 0.84, -0.66, 0.95); tree(f, -0.84, -0.7, 0.8); for (const [x, L, k] of [[-0.5, 0.5, 4], [0.5, 0.56, 9]]) { f.box(L, 0.06, 0.05, x, 0, 0.955, 0x6f9450); flowers(f, x, 0.07, 0.955, 6, L - 0.08, k); }
}
/** Panier d'osier débordant de linge */
function basket(g: Lean, x: number, z: number, y: number) { g.cyl(0.055, 0.042, 0.045, 8, x, y, z, 0xc89a5a); g.ball(0.036, x - 0.016, y + 0.05, z, WHITE, false, 1, 0.7, 1); g.ball(0.03, x + 0.024, y + 0.05, z + 0.01, 0xe85a4a, false, 1, 0.7, 1); }
function far4(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN[v], w = 1.24, D = 0.56, g = f.sub(0, AZ), zf = D / 2; f.box(1.86, 0.006, 1.0, 0, -0.009, 0.46, T.ground);
  g.box(w, 0.026, D, 0, 0, 0, 0xb0a890); g.box(0.52, RH, D, 0.36, 0, 0, T.wall); g.box(0.56, 0.036, D + 0.05, 0.37, RH, 0, T.roof); g.box(0.73, 0.52, 0.03, -0.255, 0, -zf + 0.015, T.wall); g.box(0.03, RH, D, -w / 2 + 0.015, 0, 0, T.wall); g.box(0.07, 0.07, D - 0.06, -w / 2 + 0.015, RH, 0, CREAM); g.plate(0.68, 0.46, 0.01, -0.255, 0.026, -zf + 0.03, 0x35433c); g.add(new THREE.CircleGeometry(0.19, 12), -0.25, 0.27, -zf + 0.05, 0x14643a, 'neon'); g.plate(0.13, 0.11, 0.004, -0.335, 0.285, -zf + 0.056, 0xe8ffe8, 'neon'); for (const x of [-0.42, -0.13]) { g.box(0.17, 0.12, 0.08, x, 0.02, -0.03, OLIVED); up(g, 0.03).box(0.07, 0.17, 0.05, x, 0, 0.08, OLIVE); } g.plate(0.11, 0.21, 0.01, 0.24, 0.026, zf, T.roof); g.plate(0.08, 0.12, 0.006, 0.47, 0.13, zf, LIT, true);
  { const k = g.sub(0, -zf, PI); k.plate(0.09, 0.13, 0.006, -0.23, 0.14, 0, LIT, true); k.plate(0.24, 0.24, 0.006, 0.26, 0.145, 0, TEAM_EMBLEM); const e = g.sub(w / 2, 0, PI / 2); for (const x of [-0.12, 0.12]) e.plate(0.08, 0.12, 0.006, x, 0.14, 0, LIT, true); const o = g.sub(-w / 2, 0, -PI / 2); o.plate(0.16, 0.16, 0.006, 0, 0.11, 0, TEAM_EMBLEM); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.tube([AX + sx * 0.13, RH + 0.03, AZ + sz * 0.13], [AX + sx * 0.06, AY - 0.05, AZ + sz * 0.06], 0.014, OLIVED, false, 3); f.cyl(0.12, 0.1, 0.03, 6, AX, AY - 0.05, AZ, STEEL); f.box(0.09, 0.52, 0.03, 0.68, 0, 0.17, C.wood); f.box(0.06, 0.2, 0.05, 0.68, 0.52, 0.17, OLIVE);
  f.cyl(0.13, 0.11, 0.12, 7, -0.58, 0, 0.46, C.wood); f.cyl(0.11, 0.11, 0.02, 7, -0.58, 0.12, 0.46, WHITE); blob(f, -0.52, 0.64, 0.05, WHITE); f.ball(0.1, -0.24, 0.05, 0.62, CREAM); blob(f, 0.16, 0.66, 0.05, OLIVE); blob(f, 0.6, 0.6, 0.05, OLIVE); f.box(0.16, 0.16, 0.1, -0.8, 0, -0.3, OLIVE); f.box(0.012, 0.72, 0.012, -0.9, 0, 0.12, 0xe4e2da); f.box(0.24, 0.14, 0.006, -0.773, 0.57, 0.12, TEAM_FLAG);
  for (const [x, L] of [[-0.5, 0.5], [0.5, 0.56]]) f.box(L, 0.08, 0.05, x, 0, 0.955, 0x6f9450); for (const [x, z, k] of [[0.84, -0.66, 0.95], [-0.84, -0.7, 0.8]]) { f.box(0.03, 0.14, 0.03, x, 0, z, C.darkwood); f.ball(0.12 * k, x, 0.24 * k, z, LEAF); }
}

// ---------- Âge futuriste : la chouette ----------

const HZ = -0.22, HY = 0.74, PLUME = [0x9c7450, 0x6c86a4, 0xc08c48];
/** Pot à facettes : `prof` (rayon, hauteur) du bas vers le haut, autour de l'axe (x, z) ; `c` : la couleur du pan k du rang i (0 vers la façade). Rend les quatre coins d'un pan */
function vase(f: Lean, x: number, z: number, prof: [number, number][], seg: number, c: (i: number, k: number) => number): (i: number, k: number) => V3[] {
  const at = (i: number, k: number): V3 => { const a = ((k - 0.5) / seg) * PI * 2; return [x + Math.sin(a) * prof[i][0], prof[i][1], z + Math.cos(a) * prof[i][0]]; }, pan = (i: number, k: number) => [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
  for (let i = 0; i + 1 < prof.length; i++) for (let k = 0; k < seg; k++) facet(f, pan(i, k), c(i, k)); const n = prof.length - 1; if (prof[n][0] > 0.01) facet(f, Array.from({ length: seg }, (_, k) => at(n, k)), c(n - 1, seg / 2)); return pan;
}
const TRUNK: [number, number][] = [[0.27, 0.03], [0.36, 0.14], [0.41, 0.3], [0.4, 0.46], [0.34, 0.62], [0.27, 0.73]];
const SKULL: [number, number][] = [[0.25, 0.75], [0.33, 0.83], [0.355, 0.97], [0.31, 1.1], [0.19, 1.19]];
/** Le visage : deux paraboles pour les yeux, le bec, les aigrettes ; dessiné dans le repère de la tête */
function face(h: Lean, c: number, T: (typeof TOWN5)[0], seg: number, full: boolean) {
  for (const s of [-1, 1]) { const g = h.sub(s * 0.148, 0.3, s * 0.3), y = 0.98, R = 0.165; g.add(new THREE.CylinderGeometry(R + 0.012, R - 0.03, 0.05, seg).rotateX(PI / 2), 0, y, 0.0, T.joint); for (let k = 0; k < seg; k++) { const a = (k / seg) * PI * 2, b = ((k + 1) / seg) * PI * 2; facet(g, [[Math.sin(a) * R, y + Math.cos(a) * R, 0.055], [0, y, 0.028], [Math.sin(b) * R, y + Math.cos(b) * R, 0.055]], k % 2 ? T.hull : WHITE); }
    g.add(new THREE.RingGeometry(R - 0.004, R + 0.014, seg), 0, y, 0.057, T.neon, 'neon'); g.add(new THREE.CircleGeometry(0.074, 12), 0, y, 0.05, T.neon, 'neon'); g.ball(0.04, 0, y, 0.075, DARK, false, 1, 1, 0.7, full ? 1 : 0); if (full) { g.ball(0.011, s * -0.012 + 0.01, y + 0.02, 0.1, WHITE); for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3; g.tube([Math.sin(a) * R * 0.95, y + Math.cos(a) * R * 0.95, 0.055], [0, y, 0.09], 0.005, STEEL, false, 3); } }
    h.add(new THREE.ConeGeometry(0.06, 0.2, 5), s * 0.2, 1.23, 0.0, c, false, -s * 0.38); h.ball(0.013, s * 0.236, 1.33, 0.0, T.neon, 'neon'); g.box(0.2, 0.032, 0.09, 0, y + R - 0.03, 0.03, dk(c, 0.6), false, s * 0.3); }
  h.add(new THREE.ConeGeometry(0.055, 0.17, 5).rotateX(PI - 0.4), 0, 0.875, 0.4, GOLD);
}
/** Une plume en pointe posée sur le pan `q` */
function feather(f: Lean, q: V3[], c: number) {
  const m = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], [a, b, d, e] = q, u = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = u.cross(new THREE.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2])).normalize().multiplyScalar(0.012), o = (p: V3): V3 => [p[0] + n.x, p[1] + n.y, p[2] + n.z];
  facet(f, [o(m(a, b, 0.5)), o(m(b, d, 0.45)), o(m(d, e, 0.14)), o(m(d, e, 0.86)), o(m(e, a, 0.55))], c);
}
/** Les ailes repliées : trois rangs de grandes plumes de métal, du côté `s` */
function wing(d: Lean, s: number, c: number, rows: number) {
  for (let r = 0; r < rows; r++) for (let k = 0; k < 4 - (r > 1 ? 1 : 0); k++) { const y1 = 0.62 - r * 0.13, h = 0.24, a = s * (1.05 + k * 0.32 + r * 0.06), R = (y: number) => (y > 0.46 ? 0.4 - (y - 0.46) * 0.36 : y > 0.3 ? 0.41 : 0.41 - (0.3 - y) * 0.36) + 0.045 - r * 0.012, P = (b: number, y: number, o = 0): V3 => [Math.sin(b) * (R(y) + o), y, HZ + Math.cos(b) * (R(y) + o)], q: V3[] = [P(a - 0.17, y1), P(a - 0.17, y1 - h * 0.7), P(a, y1 - h, 0.012), P(a + 0.17, y1 - h * 0.7), P(a + 0.17, y1)]; facet(d, q, r % 2 ? dk(c, 1.22 - (k % 2) * 0.12) : dk(c, 0.62 + (k % 2) * 0.1)); facet(d, [...q].reverse(), dk(c, 0.5)); }
}
/** Petit de la chouette : une boule, deux yeux qui luisent, le casque d'écoute à nos couleurs */
function owlet(f: Lean, x: number, y: number, z: number, ry: number, c: number, T: (typeof TOWN5)[0]) {
  const g = f.sub(x, z, ry); g.ball(0.066, 0, y + 0.066, 0, c, false, 1, 1.12, 1, 1); g.ball(0.046, 0, y + 0.05, 0.03, T.hull, false, 0.9, 1, 0.8, 1); for (const s of [-1, 1]) { g.add(new THREE.CircleGeometry(0.027, 9), s * 0.027, y + 0.096, 0.064, T.hull, false, 0, 0, s * 0.25); g.add(new THREE.CircleGeometry(0.019, 9), s * 0.027, y + 0.096, 0.067, T.neon, 'neon', 0, 0, s * 0.25); g.ball(0.008, s * 0.027, y + 0.096, 0.07, DARK); g.cyl(0, 0.014, 0.04, 4, s * 0.036, y + 0.128, 0, c); g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 8).rotateZ(PI / 2), s * 0.07, y + 0.085, 0, TEAM_A); } g.add(new THREE.TorusGeometry(0.072, 0.006, 3, 8, PI), 0, y + 0.085, 0, DARK); g.add(new THREE.ConeGeometry(0.01, 0.026, 4).rotateX(PI - 0.3), 0, y + 0.08, 0.074, GOLD);
}
/** La souris, son drapeau à la main ; `glow` : son image sur la table */
function mouse(f: Lean, x: number, y: number, z: number, ry: number, k: number, lit = 0) {
  const g = f.sub(x, z, ry, k), c = lit || 0x9a96a0, e = lit ? ('neon' as const) : false, t = y / k; g.ball(0.03, 0, t + 0.03, 0, c, e, 0.9, 1, 1.3); g.ball(0.02, 0, t + 0.052, 0.036, c, e, 0.9, 0.9, 1.2); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 7).rotateX(PI / 2), s * 0.018, t + 0.076, 0.028, lit || 0xe8a8b8, e); g.tube([0, t + 0.02, -0.036], [0.02, t + 0.03, -0.09], 0.004, lit || 0xe8a8b8, e, 3); if (!lit) { g.ball(0.006, 0, t + 0.052, 0.062, DARK); }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN5[v], S = still(K), c = PLUME[v];
  f.box(1.86, 0.006, 0.56, 0, -0.009, 0.67, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.4, T.neon, 'neon'); for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) strip(f, x, 0.67, 0.005, 0.54, dk(T.ground, 0.88)); f.cyl(0.6, 0.63, 0.026, 20, 0, 0, HZ, T.paint); f.wall(0.632, 0.632, 0.008, 20, 0, 0.005, HZ, T.neon, 'neon');
  // le corps : le dos de plumes, le ventre clair et ses rangs de fenêtres en écailles, la porte entre les pattes
  const belly = (k: number, seg = 14) => k <= 2 || k >= seg - 2, pan = vase(f, 0, HZ, TRUNK, 14, (i, k) => (belly(k) ? T.hull : (i + k) % 2 ? dk(c, 1.12) : dk(c, 0.84)));
  for (let i = 1; i < 4; i++) for (const k of [12, 13, 0, 1, 2]) { if (i === 1 && k === 0) continue; const [at, n] = scute(f, pan(i, k), 0.014, 0.76, dk(T.hull, 0.95)); boss(f, at, n, 0.046, 9, T.joint); boss(f, at, n, 0.036, 9, (i * 3 + k + v) % 5 ? LIT : 0x7ac0d0, true, 0.005); }
  for (let i = 1; i < 5; i++) for (let k = 4; k < 11; k++) if (i > 3 || k < 6 || k > 8 || (i + k) % 2) feather(f, pan(i, k), dk(c, (i + k) % 2 ? 0.62 : 1.3));
  for (const i of [1, 2, 3]) for (const k of [6, 7, 8]) { if ((i + k) % 2) continue; const [at, n] = scute(f, pan(i, k), 0.012, 0.7, dk(c, 1.12)); boss(f, at, n, 0.044, 9, T.joint); boss(f, at, n, 0.034, 9, LIT, true, 0.005); }
  { const g = f.sub(0, HZ + 0.35); g.box(0.18, 0.24, 0.09, 0, 0.0, 0.02, T.joint); g.add(archway(0.068, 0.13), 0, 0.026, 0.067, 0xffe6b0, true); g.plate(0.004, 0.19, 0.004, 0, 0.026, 0.067, T.joint); for (const s of [-1, 1]) g.plate(0.012, 0.15, 0.008, s * 0.08, 0.026, 0.065, T.neon, 'neon'); g.box(0.18, 0.01, 0.2, 0, 0.018, 0.16, T.joint); for (const s of [-1, 1]) { const q = g.sub(s * 0.19, 0.0); q.ball(0.085, 0, 0.09, 0.0, T.hull, false, 0.9, 1.1, 0.9, 1); for (const u of [-1, 0, 1]) { q.tube([u * 0.03, 0.055, 0.06], [u * 0.055, 0.042, 0.17], 0.02, GOLD, false, 6); q.add(new THREE.ConeGeometry(0.016, 0.05, 5).rotateX(PI / 2 + 0.35), u * 0.058, 0.036, 0.19, DARK); } } }
  for (const s of [-1, 1]) wing(f, s, c, 3); for (let k = 0; k < 3; k++) { const a = PI + (k - 1) * 0.24; f.add(new THREE.BoxGeometry(0.1, 0.34, 0.016), Math.sin(a) * 0.43, 0.2, HZ + Math.cos(a) * 0.43, dk(c, 0.7 + (k % 2) * 0.14), false, 0, 0.35, 0); }
  // la tête, qui fait le tour complet : le col de lumière, les deux paraboles, les aigrettes
  f.wall(0.262, 0.262, 0.02, 14, 0, HY - 0.01, HZ, T.neon, 'neon');
  { const pv = f.w(0, HY, HZ), h = f.on(K.turn(pv, [0, 1, 0], 0.05), pv).sub(0, HZ); const q = vase(h, 0, 0, SKULL, 12, (i, k) => (i < 2 && (k <= 1 || k === 11) ? T.hull : (i + k) % 2 ? dk(c, 1.15) : dk(c, 0.9))); for (let i = 0; i < 3; i++) for (let k = 3; k < 10; k++) if ((i + k) % 2) feather(h, q(i, k), dk(c, i % 2 ? 1.35 : 0.65)); face(h, c, T, 14, true); }
  // la table qui montre la souris, les guetteurs penchés dessus ; la vraie souris, derrière eux, et le chasseur au filet
  { const g = f.sub(-0.52, 0.62); g.cyl(0.13, 0.1, 0.09, 12, 0, 0, 0, T.hull); g.wall(0.132, 0.132, 0.008, 12, 0, 0.078, 0, T.neon, 'neon'); g.add(new THREE.CircleGeometry(0.118, 14).rotateX(-PI / 2), 0, 0.0915, 0, T.joint); for (const r of [0.05, 0.095]) g.add(new THREE.RingGeometry(r, r + 0.005, 14).rotateX(-PI / 2), 0, 0.093, 0, T.neon, 'neon'); mouse(g, 0, 0.097, 0, 0.7, 1.35, T.neon); for (const [x, z, a, h] of [[-0.21, 0.02, PI / 2, 0], [0.02, -0.2, 0, 1], [0.06, 0.2, PI + 0.2, 2]] as [number, number, number, number][]) trooper(S, g, x, z, a, h === 0 ? { L: [-0.03, 0.12, 0.07], R: [0.03, 0.12, 0.07] } : h === 1 ? { L: [-0.022, 0.16, 0.03], R: [0.022, 0.16, 0.03] } : { L: [-0.03, 0.12, 0.06], R: [0.03, 0.19, 0.07] }); }
  { mouse(f, 0.08, 0, 0.84, 1.75, 1.5); f.tube([0.1, 0.05, 0.8], [0.1, 0.17, 0.8], 0.003, DARK, false, 3); f.box(0.05, 0.032, 0.004, 0.125, 0.135, 0.8, WHITE); const e = f.sub(0.24, 0.85, 0.4); facet(e, [[-0.05, 0, -0.03], [0.05, 0, 0], [-0.05, 0, 0.03]].reverse() as V3[], 0xf2c83a); facet(e, [[-0.05, 0.045, -0.03], [-0.05, 0.045, 0.03], [0.05, 0.045, 0]], 0xf8d860); for (const [a, b] of [[[-0.05, 0.03], [0.05, 0]], [[0.05, 0], [-0.05, -0.03]], [[-0.05, -0.03], [-0.05, 0.03]]]) facet(e, [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 0.045, b[1]], [a[0], 0.045, a[1]]], 0xe8b830);
    const n = trooper(K, f, -0.17, 0.84, PI / 2 + 0.05, { step: 0.03, L: [-0.03, 0.17, 0.06], R: [0.03, 0.2, 0.05], work: { s: 1, amp: 0.25, freq: 0.5, axis: [1, 0, 0], tool: (q, a) => { q.tube([a[0], a[1] - 0.03, a[2] - 0.03], [a[0], a[1] + 0.08, a[2] + 0.12], 0.005, C.wood, false, 4); q.add(new THREE.TorusGeometry(0.036, 0.005, 3, 9), a[0], a[1] + 0.1, a[2] + 0.15, STEEL, false, 0, 0.9); q.add(new THREE.ConeGeometry(0.034, 0.08, 8, 1, true).rotateX(-0.7), a[0], a[1] + 0.13, a[2] + 0.12, 0xdfe8ea); } } }); void n; }
  // le nid et ses trois petits radars, chacun regarde ailleurs
  { const g = f.sub(0.6, 0.66); g.cyl(0.19, 0.14, 0.05, 12, 0, 0, 0, 0x8a6a44); for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2, b = a + 0.62; g.tube([Math.sin(a) * 0.19, 0.05 + (k % 3) * 0.012, Math.cos(a) * 0.19], [Math.sin(b) * 0.19, 0.075 - (k % 2) * 0.03, Math.cos(b) * 0.19], 0.012, [0x9a7850, 0x7a5a38, 0xb08c5c][k % 3], false, 4); } owlet(g, -0.075, 0.045, 0.02, -0.5, c, T); owlet(g, 0.08, 0.045, 0.03, 0.75, dk(c, 1.15), T); owlet(g, 0.0, 0.05, -0.08, 0.15, dk(c, 0.88), T); }
  // le veilleur de nuit, qui dort le jour ; la lisière
  { const g = f.sub(-0.8, 0.0, 0.5); g.box(0.24, 0.03, 0.1, 0, 0.03, 0, T.hull); for (const s of [-1, 1]) g.box(0.016, 0.03, 0.09, s * 0.1, 0, 0, T.joint); lying(g, 0, 0.06, 0, 0, TEAM_A); g.box(0.02, 0.012, 0.03, -0.088, 0.094, 0.0, DARK); }
  mastNeon(f, -0.84, -0.42, T); for (const x of [-0.9, 0.9]) { f.cyl(0.02, 0.026, 0.2, 7, x, 0, 0.46, T.hull); f.wall(0.021, 0.021, 0.03, 7, x, 0.15, 0.46, T.neon, 'neon'); f.ball(0.024, x, 0.2, 0.46, T.joint, false, 1, 0.5, 1); }
  f.box(0.34, 0.05, 0.07, 0.36, 0, 0.93, T.hull); f.box(0.342, 0.008, 0.072, 0.36, 0.034, 0.93, T.neon, 'neon'); for (let k = 0; k < 4; k++) f.ball(0.036, 0.24 + k * 0.08, 0.066, 0.93, [0x6aa85a, 0x7ab868][k % 2], false, 1, 0.8, 1); tree(f, 0.86, -0.1, 0.8, 0x7ab868); tree(f, 0.7, -0.8, 1, 0x6aa85a); tree(f, -0.66, -0.84, 0.7, 0x7ab868);
}
function mastNeon(f: Lean, x: number, z: number, T: (typeof TOWN5)[0]) { f.cyl(0.05, 0.06, 0.02, 8, x, 0, z, T.joint); f.cyl(0.007, 0.009, 0.78, 6, x, 0, z, T.hull); f.ball(0.015, x, 0.79, z, T.neon, 'neon'); f.box(0.24, 0.14, 0.005, x + 0.127, 0.63, z, TEAM_FLAG); }
function far5(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN5[v], c = PLUME[v]; f.box(1.86, 0.006, 0.56, 0, -0.009, 0.67, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.4, T.neon, 'neon'); f.cyl(0.6, 0.63, 0.026, 10, 0, 0, HZ, T.paint);
  const pan = vase(f, 0, HZ, [TRUNK[0], TRUNK[2], TRUNK[3], TRUNK[5]], 10, (_, k) => (k <= 1 || k === 9 ? T.hull : c)); for (const i of [0, 1, 2]) for (const k of [9, 0, 1]) { if (i === 0 && k === 0) continue; const [at, n] = scute(f, pan(i, k), 0.004, 0.6, dk(T.hull, 0.86)); boss(f, at, n, 0.045, 6, LIT, true, 0.004); } f.box(0.16, 0.24, 0.08, 0, 0, HZ + 0.36, T.joint); f.plate(0.13, 0.2, 0.01, 0, 0.02, HZ + 0.4, 0xffe6b0, true); for (const s of [-1, 1]) { f.box(0.12, 0.06, 0.16, s * 0.19, 0.02, HZ + 0.46, GOLD); wing(f, s, c, 1); }
  f.cyl(0.13, 0.1, 0.09, 7, -0.52, 0, 0.62, T.hull); f.box(0.06, 0.08, 0.08, -0.52, 0.09, 0.62, T.neon, 'neon'); for (const [x, z] of [[-0.73, 0.64], [-0.5, 0.42], [-0.46, 0.82], [-0.17, 0.84]]) blob(f, x, z, 0.05, SUIT); f.box(0.06, 0.09, 0.1, 0.08, 0, 0.84, 0x9a96a0); f.box(0.09, 0.045, 0.06, 0.24, 0, 0.85, 0xf2c83a); f.cyl(0.19, 0.14, 0.07, 8, 0.6, 0, 0.66, 0x8a6a44); for (const [x, z] of [[0.525, 0.68], [0.68, 0.69], [0.6, 0.58]]) f.ball(0.07, x, 0.12, z, c); f.box(0.24, 0.08, 0.1, -0.8, 0, 0, TEAM_A);
  f.box(0.014, 0.78, 0.014, -0.84, 0, -0.42, T.hull); f.box(0.24, 0.14, 0.006, -0.713, 0.63, -0.42, TEAM_FLAG); f.box(0.34, 0.08, 0.07, 0.36, 0, 0.93, 0x6aa85a); for (const [x, z, k] of [[0.86, -0.1, 0.8], [0.7, -0.8, 1], [-0.66, -0.84, 0.7]]) { f.box(0.03, 0.14 * k, 0.03, x, 0, z, C.darkwood); f.ball(0.12 * k, x, 0.24 * k, z, 0x7ab868); }
}

/** La station radar, âges 4 et 5, et sa version de loin si le kit la prend */
export function radarStationModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  if (age >= 5) age5(p, K, vv); else age4(p, K, vv);
  if (K.far) (age >= 5 ? far5 : far4)(K.far(), vv);
}
