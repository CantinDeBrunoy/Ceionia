import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import { tubeW, type ModelKit, type V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { P0, P1, P2, P3, cloth, dark } from '../kit';
import { adze, bark, basket, canoeHull, carvedPost, chips, clawSail, cocoLamp, coconutCrab, cocotier, facet, fern, frond, gourd, hen, lash, log, nuts, paepae, palmRoof, pig, posts, smokeAt, soil, soup, stone, stump, tapaBand, tinRoof, torch, up } from '../pieces';

/**
 * Le bois des Mahina (1 × 1) façon maquette (lot 12a, 24 déc. 2026), âges 0 à 3. Le lieu donne des planches et des coques :
 * partout un tronc entre d'un côté, une pirogue sort de l'autre.
 * - Les Premiers Rivages : on tire à la corde le cocotier qu'on abat, droit sur la hutte où dort un collègue (ses pieds
 *   dépassent) ; devant, une bille devient pirogue, creusée à la braise. Un crabe de cocotier s'en va avec l'herminette.
 * - Le Temps des Chefferies : la course de grimpe dans les deux grands cocotiers, la natte tendue pour les noix (il y en a une
 *   qui la manque), le tronc fendu au coin, la pirogue cousue sur ses chevalets.
 * - L'Âge des Grands Voyages : la grande pirogue double halée sur ses rouleaux au rythme du tambour, sa voile déjà dressée, un
 *   cochon noir embarqué le premier ; derrière, la longue maison des coques.
 * - L'Âge de la Vapeur : une seule ligne sur rails, le tronc, la grande lame, la pirogue peinte. On chauffe aux bourres de coco,
 *   et la machine berce le hamac du contremaître.
 */
const PI = Math.PI, BARK = 0x8a7458, CUT = 0xd8b88a, EARTH = 0xb89a72, CHIP = 0xe0c494;
/** Corde de fibre d'un point à un autre, en coordonnées du modèle (celles que rend `Lean.w`) */
const rope = (p: Parts, a: V3, b: V3, r = 0.0032, c: number = P0.sennit) => tubeW(p, a, b, r, c, false, 3);
const child = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO) => folk(K, f.sub(x, z, ry, 0.74), 0, 0, 0, c, o);
/** Ce que tient un bras qui travaille : l'herminette, le maillet, le pinceau */
const TOOL = {
  adze: (blade: number = P0.basalt) => (h: Lean, a: V3) => { h.tube([a[0], a[1] - 0.012, a[2] - 0.008], [a[0], a[1] + 0.03, a[2] + 0.052], 0.0042, P0.post, false, 4); h.box(0.016, 0.034, 0.012, a[0], a[1] + 0.004, a[2] + 0.052, blade); },
  mallet: (h: Lean, a: V3) => { h.tube([a[0], a[1], a[2]], [a[0], a[1] + 0.05, a[2] + 0.03], 0.0045, P0.post, false, 4); h.box(0.026, 0.026, 0.044, a[0], a[1] + 0.042, a[2] + 0.034, P1.carved); },
};

// ---------- Les Premiers Rivages ----------

function shores(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x6f9a3c, 0x548a4a][v], th = [P0.thatch, P0.thatchL, dark(P0.thatch, 0.9)][v];
  soil(f, [[-0.3, -0.22, 0.18], [0.02, 0.18, 0.26], [0.3, 0.02, 0.18], [-0.28, 0.28, 0.17]], EARTH, 11);
  // le cocotier qu'on abat : entaillé au pied, il penche déjà au-dessus de la hutte
  const T = up(f.sub(-0.4, -0.3), 0), L = 0.36, h = 0.82, on = (t: number): V3 => [-0.4 + L * t * t, h * t, -0.3];
  cocotier(f, -0.4, -0.3, h, 5, { lean: L, ry: 0, leaf, crown: 0.21 });
  T.wall(0.017, 0.02, 0.022, 6, 0.003, 0.075, 0, CUT); T.box(0.03, 0.016, 0.05, -0.018, 0.078, 0, dark(BARK, 0.45));
  chips(f, -0.33, -0.2, 0.12, 16, CHIP, 21);
  // la hutte de palmes jusqu'au sol, les pieds du dormeur sur sa natte, et le gamin qui court prévenir
  const hx = 0.13, hz = -0.27;
  palmRoof(f, hx, 0.012, hz, 0.12, 0.17, 0.25, { c: th, rows: 4, ridge: false });
  facet(f, [[hx - 0.058, 0.002, hz + 0.206], [hx + 0.058, 0.002, hz + 0.206], [hx + 0.02, 0.145, hz + 0.106], [hx - 0.02, 0.145, hz + 0.106]], 0x2e241a);
  f.tube([hx - 0.075, 0, hz + 0.21], [hx + 0.018, 0.17, hz + 0.1], 0.006, P0.postD, false, 4); f.tube([hx + 0.075, 0, hz + 0.21], [hx - 0.018, 0.17, hz + 0.1], 0.006, P0.postD, false, 4);
  f.box(0.1, 0.005, 0.12, hx, 0, hz + 0.245, P1.mat);
  for (const s of [-1, 1]) { f.box(0.02, 0.02, 0.09, hx + s * 0.017, 0.006, hz + 0.235, 0xa8744e); f.box(0.02, 0.03, 0.016, hx + s * 0.018, 0.008, hz + 0.283, 0xb47e58, false, s * -0.2); }
  child(K, f, 0.0, -0.02, 2.3, cloth(0, 2), { step: 0.04, L: [-0.05, 0.19, 0.02], work: { s: 1, amp: 0.5, freq: 1.6, axis: [0, 0, 1] }, R: [0.05, 0.2, 0.02] });
  // la corde nouée sous les palmes, les deux qui tirent, arc-boutés ; sa queue lovée par terre
  const top = on(0.88), k = Math.atan2(top[0] - 0.36, top[2] + 0.06);
  const A = folk(K, f, 0.33, -0.1, k, cloth(0, 1), { step: 0.05, L: [-0.014, 0.128, 0.062], R: [0.014, 0.118, 0.05] }), B = folk(K, f, 0.42, 0.03, k, cloth(0, 3 + v), { step: 0.05, L: [-0.014, 0.12, 0.058], R: [0.014, 0.108, 0.046] });
  const a = A.w(0, 0.124, 0.058), b = B.w(0, 0.114, 0.052), end = B.w(0.02, 0.0, -0.05);
  rope(p, f.w(...top), a); rope(p, a, b); rope(p, b, end); lash(f, on(0.84), on(0.94), 0.5, 0.017, [P0.sennit, P0.sennit]);
  f.add(new THREE.TorusGeometry(0.026, 0.006, 3, 8).rotateX(PI / 2), 0.44, 0.004, 0.12, P0.sennit);
  // l'abatteur au pied du tronc
  folk(K, f, -0.35, -0.19, PI + 0.45, cloth(0, 4), { step: 0.03, L: [-0.02, 0.12, 0.05], R: [0.02, 0.15, 0.05], work: { s: 1, amp: 0.55, freq: 1.3, tool: TOOL.adze() } });
  // la bille qui devient pirogue : brute à gauche, taillée à droite, creusée à la braise, sur ses cales
  const z = 0.2;
  for (const u of [-0.26, 0.06]) log(f, [u, 0.014, z - 0.08], [u, 0.014, z + 0.08], 0.014, dark(BARK, 0.8));
  canoeHull(f, -0.02, 0.026, z, 0.78, 0.062, 0.062, 0xa8824f, { inside: 0x241a14, sheer: 0.03 });
  f.tube([-0.43, 0.066, z], [-0.21, 0.066, z], 0.052, BARK, false, 8); f.add(new THREE.CircleGeometry(0.052, 8).rotateY(PI / 2), -0.2095, 0.066, z, CUT); f.add(new THREE.CircleGeometry(0.052, 8).rotateY(-PI / 2), -0.4305, 0.066, z, CUT);
  f.add(new THREE.CircleGeometry(0.028, 7).rotateY(-PI / 2), -0.4315, 0.066, z, dark(CUT, 0.82));
  for (let i = 0; i < 9; i++) f.add(new THREE.OctahedronGeometry(0.013).scale(1, 0.55, 1), -0.13 + i * 0.034, 0.081 + (i % 2) * 0.003, z + (H(i, 3) - 0.5) * 0.05, i % 3 ? 0xf0642a : 0x3a2a22, i % 3 > 0, 0, 0, i);
  for (const [u, s] of [[-0.09, 1], [0.0, 1.3], [0.08, 0.9]]) f.cone(0.012 * s, 0.045 * s, 5, u, 0.084, z + 0.004, P0.fire, true);
  smokeAt(K, f, 0, 0.16, z, 1);
  // celle qui évente la braise d'une palme, celui qui gratte le charbon à l'herminette, l'enfant qui apporte une pierre chaude
  folk(K, f, -0.08, z - 0.115, 0.15, cloth(0, 0), { L: [-0.03, 0.1, 0.045], R: [0.03, 0.12, 0.06], long: true, work: { s: 1, amp: 0.4, freq: 2.2, tool: (q, c) => facet(q, [[c[0], c[1], c[2]], [c[0] + 0.04, c[1] + 0.004, c[2] + 0.05], [c[0], c[1] + 0.006, c[2] + 0.085], [c[0] - 0.04, c[1] + 0.004, c[2] + 0.05]], leaf, true) } });
  folk(K, f, 0.24, z + 0.125, PI + 0.25, cloth(0, 2 + v), { L: [-0.02, 0.1, 0.05], R: [0.02, 0.13, 0.05], step: 0.02, work: { s: 1, amp: 0.45, freq: 1.5, phase: 1, tool: TOOL.adze(0xe8e0d0) } });
  chips(f, 0.12, 0.35, 0.15, 20, CHIP, 31); chips(f, -0.05, 0.3, 0.1, 6, 0x3a2e28, 33);
  // le foyer des pierres chaudes, la pince de bois
  for (let i = 0; i < 7; i++) { const q = i * 0.9; stone(f, -0.33 + Math.cos(q) * 0.052, 0, 0.36 + Math.sin(q) * 0.046, 0.017, i % 2 ? P0.basaltL : P0.basalt, i); }
  for (const [u, w, s] of [[0, 0, 1], [0.014, 0.01, 0.7], [-0.012, 0.006, 0.6]]) f.cone(0.02 * s, 0.07 * s, 5, -0.33 + u, 0.004, 0.36 + w, s < 1 ? 0xffd08a : P0.fire, true);
  f.tube([-0.31, 0.03, 0.37], [-0.2, 0.01, 0.42], 0.004, P0.bamboo, false, 3); f.tube([-0.31, 0.034, 0.38], [-0.2, 0.012, 0.425], 0.004, P0.bamboo, false, 3);
  // le crabe de cocotier, l'herminette dans les pinces, et le planchettes fendues de l'abri
  coconutCrab(f, 0.08, 0.43, 0.6); adze(f, 0.115, 0.036, 0.465, -0.7);
  for (let i = 0; i < 4; i++) f.box(0.2, 0.012, 0.034, 0.38 + (i % 2) * 0.006, i * 0.0125, 0.21, i % 2 ? CUT : dark(CUT, 0.88), false, 0, PI / 2 - 0.1 + i * 0.05);
  // la lisière : souches, palmes coupées, fougères, noix, calebasses
  stump(f, 0.4, -0.38, 0.03, 0.05); stump(f, -0.12, -0.42, 0.026, 0.04);
  for (let i = 0; i < 4; i++) frond(f, -0.42 + i * 0.012, i * 0.007, -0.02 + i * 0.022, 0.26, 1.2 + i * 0.35, i % 2 ? 0x7a8a3e : leaf);
  fern(f, 0.27, -0.44, 0.08, 1); fern(f, -0.45, 0.13, 0.07, 2); fern(f, 0.47, 0.3, 0.06, 3); nuts(f, 0.4, 0.42, 7, 4);
  basket(f, -0.18, 0, 0.44, 0.032, 0x6a4a2a);
  torch(f, 0.46, 0, -0.17, 0.22);
  // la seconde passe : l'écorce de la bille, les coups d'herminette, les liens de la hutte, les poules, les calebasses, les perches
  bark(f, [-0.43, 0.066, z], [-0.21, 0.066, z], 0.052, 4);
  for (let i = 0; i < 9; i++) f.add(new THREE.CircleGeometry(0.013, 3), -0.12 + i * 0.042, 0.052 + (i % 3) * 0.007, z + 0.0585 - Math.abs(i - 4) * 0.0022, i % 2 ? CUT : 0xc09a62, false, i, -0.25);
  for (const s of [-1, 1]) for (const d of [-1, 1]) f.tube([hx + s * 0.05, 0.268, hz], [hx + s * (0.05 + 0.13 * (d > 0 ? 1 : 0.5)), 0.09, hz + 0.115 * (d > 0 ? 0.55 : 1.25)], 0.0045, P0.post, false, 3);
  f.tube([hx - 0.09, 0.275, hz], [hx + 0.09, 0.275, hz], 0.008, P0.postD, false, 4);
  hen(f, -0.16, 0.36, 0.5); hen(f, -0.22, 0.31, 2.6, 0xe8dcc8); hen(f, 0.0, 0.05, -0.8, 0x4a3a30);
  gourd(f, hx - 0.12, 0, hz + 0.2, 1); gourd(f, hx - 0.15, 0, hz + 0.16, 0.75, 0x9a6a30);
  for (let i = 0; i < 6; i++) f.tube([-0.2 + i * 0.012, 0, -0.44 + (i % 2) * 0.02], [-0.16 - i * 0.004, 0.42 + (i % 3) * 0.03, -0.42], 0.006, i % 2 ? P0.bamboo : P0.post, false, 4);
  lash(f, [-0.17, 0.2, -0.43], [-0.17, 0.4, -0.42], 0.5, 0.019, [P0.sennit, P0.sennit]);
  log(f, [-0.47, 0.03, -0.12], [-0.44, 0.03, 0.12], 0.03); bark(f, [-0.47, 0.03, -0.12], [-0.44, 0.03, 0.12], 0.03, 3);
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0, 0.1, 0.36]], EARTH, 11); cocotier(q, -0.4, -0.3, h, 5, { lean: L, ry: 0, leaf, crown: 0.2, far: true });
  palmRoof(q, hx, 0.012, hz, 0.12, 0.19, 0.25, { c: th, far: true }); canoeHull(q, -0.02, 0.02, z, 0.78, 0.066, 0.07, 0xa8824f, { inside: 0x5a2a1a, far: true });
  q.tube([-0.43, 0.066, z], [-0.21, 0.066, z], 0.052, BARK, false, 5); q.box(0.2, 0.01, 0.04, 0, 0.08, z, 0xf0642a, true);
  for (const [u, w] of [[0.34, -0.06], [0.17, 0.08], [-0.08, 0.08]]) q.box(0.05, 0.17, 0.04, u, 0, w, 0x9a6a44);
}

// ---------- Le Temps des Chefferies ----------

function chiefdoms(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], th = [P1.thatch, dark(P1.thatch, 0.9), P1.thatchL][v];
  soil(f, [[0.2, 0.02, 0.22], [-0.22, 0.12, 0.2], [0.05, 0.34, 0.22], [0.3, -0.3, 0.14]], EARTH, 41);
  // les deux grands cocotiers et la course : le premier touche presque aux noix, le second a pris du retard
  const trees: [number, number, number, number, number, number][] = [[0.07, -0.3, 1.02, 0.07, 0.2, 7], [0.32, -0.23, 0.94, 0.08, 2.2, 9]];
  for (const [x, z, h, L, ry, s] of trees) cocotier(f, x, z, h, s, { lean: L, ry, leaf, crown: 0.22 });
  [[0, 0.62, 1], [1, 0.36, 3]].forEach(([i, t, c]) => {
    const [x, z, h, L, ry] = trees[i], g = f.sub(x, z, ry), u = L * t * t, th0 = 0.6 - ry, r = 0.052, y = h * t;
    // il grimpe du côté du regard, une corde passée autour du tronc et de ses chevilles
    const X = g.X(u, 0), Z = g.Z(u, 0), F = f.sub(X + Math.sin(0.6) * r, Z + Math.cos(0.6) * r, 0); void th0;
    folk(K, F, 0, 0, PI + 0.6, cloth(1, c + v), { y, sit: true, L: [-0.012, y + 0.12, 0.05], R: [0.014, y + 0.09, 0.052], work: { s: 1, amp: 0.45, freq: 1.4 + i * 0.5, phase: i } });
    f.sub(X, Z).add(new THREE.TorusGeometry(0.03, 0.004, 3, 7).rotateX(PI / 2 - 0.2), 0, y - 0.03, 0.01, P0.sennit);
  });
  // la natte tendue pour les noix, ceux qui la tiennent, celle qui est tombée à côté : sur la tête du passant
  const m1: V3 = [0.03, 0, 0.0], m2: V3 = [0.34, 0, 0.06], d = Math.atan2(m2[0] - m1[0], m2[2] - m1[2]);
  const A = folk(K, f, m1[0], m1[2], d, cloth(1, 2), { step: 0.03, L: [-0.05, 0.12, 0.055], R: [0.05, 0.12, 0.055] }), B = folk(K, f, m2[0], m2[2], d + PI, cloth(1, 4 + v), { step: 0.03, L: [-0.05, 0.12, 0.055], R: [0.05, 0.12, 0.055] });
  const Q = [A.w(-0.05, 0.12, 0.06), A.w(0.05, 0.12, 0.06), B.w(-0.05, 0.12, 0.06), B.w(0.05, 0.12, 0.06)], c: V3 = [(Q[0][0] + Q[2][0]) / 2, 0.095, (Q[0][2] + Q[2][2]) / 2], w0 = new Lean(p, 0, 0, 0, 1, 0);
  for (let i = 0; i < 4; i++) facet(w0, [Q[i], Q[(i + 1) % 4], c], i % 2 ? P0.tapa : dark(P0.tapa, 0.92), true);
  for (const [u, w] of [[0, 0], [0.02, 0.014], [-0.022, 0.008]]) f.add(new THREE.OctahedronGeometry(0.0175), c[0] + u, 0.098, c[2] + w, u ? 0x6a4a2a : 0x8a7a3e);
  const O = folk(K, f, 0.41, -0.06, -0.5, cloth(1, 3), { L: [-0.035, 0.19, 0.012], R: [0.035, 0.19, 0.012] }); O.add(new THREE.OctahedronGeometry(0.02), 0.004, 0.2, 0, 0x6a4a2a);
  nuts(f, 0.44, 0.17, 9, 2); nuts(f, 0.22, 0.17, 3, 6);
  // l'abri sur son paepae : la cordière et ses rouleaux de fibre, les outils pendus, les lampes
  const bx = -0.27, bz = -0.27, y = 0.05;
  paepae(f, bx, bz, 0.42, 0.38, y, 43, { step: 0.12 });
  const g = up(f, y + 0.012);
  for (const [a, b] of [[-0.13, -0.11], [0.13, -0.11], [-0.13, 0.12], [0.13, 0.12]]) carvedPost(g, bx + a, 0, bz + b, 0.2, 0.011, { top: false });
  palmRoof(g, bx, 0.2, bz, 0.16, 0.17, 0.2, { c: th, rows: 4 });
  g.shell('b', 0.28, 0.12, 0.012, bx, 0, bz - 0.12, P1.mat); tapaBand(g, bx, 0.175, bz + 0.135, 0.27, 0.026);
  for (const u of [-0.09, 0.09]) cocoLamp(g, bx + u, 0.125, bz + 0.135, 0.05);
  folk(K, g, bx + 0.05, bz + 0.11, 0.35, cloth(1, 1), { sit: true, y: 0.03, long: true, L: [-0.02, 0.07, 0.055], R: [0.025, 0.075, 0.05], work: { s: 1, amp: 0.3, freq: 1.7 } });
  for (let i = 0; i < 3; i++) g.add(new THREE.TorusGeometry(0.024, 0.008, 3, 8).rotateX(PI / 2), bx - 0.09, 0.008 + i * 0.014, bz + 0.12, i % 2 ? dark(P0.sennit, 0.85) : P0.sennit);
  // le tronc fendu au coin : la fente s'ouvre, les coins de basalte, le maillet, les planches déjà levées
  const t0: V3 = [-0.45, 0.036, 0.07], t1: V3 = [-0.1, 0.036, 0.13];
  log(f, t0, t1, 0.034); const S = f.sub(-0.275, 0.1, -Math.atan2(0.06, 0.35));
  facet(S, [[-0.172, 0.0605, 0.002], [0.172, 0.0605, 0.016], [0.172, 0.0605, -0.014]], 0x3a2a1e); S.box(0.32, 0.004, 0.01, 0.01, 0.056, 0.014, CUT);
  for (const u of [-0.02, 0.05, 0.12]) S.box(0.014, 0.03, 0.016, u, 0.05, 0, P0.basaltL, false, 0.1);
  folk(K, f, -0.34, 0.2, PI - 0.5, cloth(1, 0), { step: 0.025, L: [-0.02, 0.11, 0.045], R: [0.022, 0.14, 0.05], work: { s: 1, amp: 0.6, freq: 1.2, tool: TOOL.mallet } });
  for (let i = 0; i < 5; i++) f.box(0.26, 0.011, 0.04, -0.32 + (i % 2) * 0.01, i * 0.012, 0.4 + (i % 3) * 0.004, i % 2 ? CUT : dark(CUT, 0.88), false, 0, 0.12 - i * 0.03);
  chips(f, -0.2, 0.2, 0.16, 20, CHIP, 47);
  // la pirogue cousue sur ses chevalets : la coque creusée, le bordé rapporté, la couture de fibre, les deux couseurs
  const cz = 0.32, cx = 0.15;
  for (const u of [-0.17, 0.17]) for (const s of [-1, 1]) f.tube([cx + u, 0, cz + s * 0.06], [cx + u, 0.075, cz - s * 0.045], 0.006, P0.postD, false, 4);
  canoeHull(f, cx, 0.05, cz, 0.62, 0.05, 0.055, P1.carved, { sheer: 0.02 });
  for (const s of [-1, 1]) {
    const E = (t: number): V3 => [cx + t * 0.25, 0.103 + 0.012 * t * t, cz + s * 0.05 * Math.pow(1 - t * t * 0.66, 0.62)];
    for (let i = 0; i < 4; i++) { const a = E(-1 + i / 2), b = E(-0.5 + i / 2), up1 = (q: V3): V3 => [q[0], q[1] + 0.028, q[2] + s * 0.003]; facet(f, [a, b, up1(b), up1(a)], CUT, true); }
    for (let i = 0; i < 9; i++) { const a = E(-0.88 + i * 0.22); f.tube([a[0] - 0.008, a[1] - 0.012, a[2] + s * 0.004], [a[0] + 0.008, a[1] + 0.012, a[2] + s * 0.005], 0.0034, i % 2 ? P1.tapaBlack : P1.tapaBrown, false, 3); }
  }
  folk(K, f, 0.2, 0.44, PI + 0.1, cloth(1, 3 + v), { L: [-0.025, 0.12, 0.05], R: [0.028, 0.125, 0.055], work: { s: 1, amp: 0.35, freq: 1.8, tool: (h, q) => h.tube(q, [q[0] + 0.03, q[1] + 0.05, q[2] + 0.01], 0.002, P0.sennit, false, 3) } });
  folk(K, f, 0.02, 0.215, 0.1, cloth(1, 1), { L: [-0.025, 0.12, 0.05], R: [0.028, 0.12, 0.055], hat: 'none', work: { s: -1, amp: 0.3, freq: 1.5, phase: 2 } });
  // la lisière : le balancier qui attend, le gamin qui boit à la noix, la torche, les fougères
  f.tube([-0.12, 0.012, 0.455], [0.2, 0.012, 0.47], 0.011, P0.bamboo, false, 5);
  child(K, f, 0.42, 0.33, -0.5, cloth(1, 2), { L: [-0.012, 0.165, 0.03], R: [0.014, 0.165, 0.03] }).add(new THREE.OctahedronGeometry(0.018), 0, 0.172, 0.034, 0x8a7a3e);
  torch(f, -0.45, 0, 0.0, 0.26); stump(f, -0.02, -0.4, 0.032, 0.05); fern(f, 0.45, -0.42, 0.08, 5); fern(f, -0.46, 0.28, 0.06, 6); fern(f, 0.28, -0.43, 0.06, 8);
  for (let i = 0; i < 3; i++) frond(f, 0.0 + i * 0.02, i * 0.006, -0.2 + i * 0.03, 0.22, 0.3 + i * 0.5, i % 2 ? 0x7a8a3e : leaf);
  basket(f, 0.33, 0, 0.19, 0.03, 0x6a4a2a);
  // la seconde passe : l'écorce, les fanions de tapa de la course à mi-hauteur, les planches contre l'abri, les poules, les calebasses
  bark(f, t0, t1, 0.034, 4);
  for (const [i, t] of [[0, 0.42], [1, 0.62]]) { const [x, z, h, L, ry] = trees[i], G = f.sub(x, z, ry), u = L * t * t; G.wall(0.03, 0.03, 0.02, 6, u, h * t, 0, i ? P1.ochre : P0.tapa); f.sub(G.X(u, 0), G.Z(u, 0)).tube([0.02, h * t + 0.01, 0.02], [0.03, h * t - 0.06, 0.03], 0.006, i ? P1.ochre : P0.tapa, false, 3); }
  for (let i = 0; i < 5; i++) g.tube([bx - 0.2, 0, bz - 0.06 + i * 0.03], [bx - 0.15, 0.21 - (i % 2) * 0.02, bz - 0.06 + i * 0.026], 0.0085, i % 2 ? CUT : P0.bamboo, false, 4);
  hen(f, -0.06, 0.03, 0.4); hen(f, 0.0, -0.08, 2.4, 0xe8dcc8); hen(f, -0.02, 0.44, 3.4, 0x4a3a30);
  gourd(g, bx + 0.17, 0, bz + 0.05); gourd(g, bx + 0.17, 0, bz - 0.01, 0.75, 0x9a6a30);
  for (const u of [-0.06, 0, 0.06]) g.tube([bx + u, 0.17, bz + 0.138], [bx + u, 0.1, bz + 0.138], 0.005, u ? P0.sennit : dark(P0.sennit, 0.8), false, 3);
  for (let i = 0; i < 4; i++) stone(f, -0.47 + (i % 2) * 0.02, 0, 0.37 + i * 0.03, 0.016, i % 2 ? P0.basalt : P0.basaltL, i + 3);
  pig(f, 0.42, 0, -0.38, 2.6, 0x3a302c, 0.8);
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0.05, 0.1, 0.36]], EARTH, 41); for (const [x, z, h, L, ry, s] of trees) cocotier(q, x, z, h, s, { lean: L, ry, leaf, crown: 0.19, far: true });
  paepae(q, bx, bz, 0.42, 0.38, y, 43, { far: true }); palmRoof(q, bx, y + 0.21, bz, 0.16, 0.19, 0.2, { c: th, far: true }); q.shell('bt', 0.24, 0.17, 0.2, bx, y, bz, dark(P1.mat, 0.7));
  q.tube(t0, t1, 0.034, BARK, false, 5); canoeHull(q, cx, 0.05, cz, 0.62, 0.055, 0.08, P1.carved, { far: true });
  for (const [u, w] of [[0.03, 0], [0.34, 0.06], [0.2, 0.44], [-0.34, 0.2]]) q.box(0.05, 0.17, 0.04, u, 0, w, 0x9a6a44);
}

// ---------- L'Âge des Grands Voyages ----------

/** Poupe haute sculptée, en bois rouge sombre semé de nacre, à l'arrière (vers -x) d'une coque */
function sternPost(f: Lean, x: number, y: number, z: number, h: number, c: number) {
  const P = (t: number): V3 => [x - Math.sin(t * 1.5) * h * 0.42, y + h * t, z];
  for (let i = 0; i < 4; i++) f.tube(P(i / 4), P((i + 1) / 4), 0.015 - i * 0.0025, i % 2 ? dark(c, 0.8) : c, false, 5);
  f.add(new THREE.TorusGeometry(0.02, 0.0075, 3, 7, 5), P(1)[0] + 0.018, P(1)[1] + 0.006, z, c);
  for (const t of [0.3, 0.55, 0.8]) f.add(new THREE.OctahedronGeometry(0.006), P(t)[0] + 0.002, P(t)[1], z + 0.012, P1.nacre);
}

function voyages(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), th = [P2.thatch, dark(P2.thatch, 0.88), P2.thatchL][v], sail = [P2.sail, 0xe4d6b4, 0xc8a878][v], red = P2.lashRed, L2 = [P2.lashBlack, P2.lashRed];
  soil(f, [[-0.05, 0.16, 0.3], [0.32, 0.18, 0.18], [-0.32, -0.12, 0.17], [0.1, -0.1, 0.16]], EARTH, 61);
  // la longue maison des coques, au fond : poteaux sculptés, frise, faîte lié de noir et de rouge
  const bx = 0.08, bz = -0.3, y = 0.04;
  paepae(f, bx, bz, 0.74, 0.32, y, 63, { step: false });
  const g = up(f, y + 0.012);
  for (const a of [-0.24, -0.08, 0.08, 0.24]) for (const b of [-0.1, 0.1]) carvedPost(g, bx + a, 0, bz + b, 0.19, 0.011, { top: false });
  palmRoof(g, bx, 0.19, bz, 0.46, 0.165, 0.24, { c: th, rows: 5, lash: L2 });
  tapaBand(g, bx, 0.165, bz + 0.115, 0.5, 0.026, { kind: 'losanges' });
  for (const s of [-1, 1]) carvedPost(g, bx + s * 0.33, 0, bz + 0.12, 0.26, 0.014, { c: red, face: true });
  for (const u of [-0.16, 0.16]) cocoLamp(g, bx + u, 0.115, bz + 0.12, 0.05);
  // le tronc qui entre à gauche, à moitié creusé, et l'homme debout dedans
  const t: V3[] = [[-0.47, 0.07, -0.2], [-0.02, 0.07, -0.26]];
  log(f, t[0], t[1], 0.05, BARK); const S = f.sub(-0.3, -0.2225, Math.atan2(0.06, 0.45)); S.box(0.24, 0.005, 0.062, 0, 0.115, 0, CUT); S.box(0.2, 0.003, 0.042, 0, 0.12, 0, 0x4a3424);
  for (const u of [-0.42, -0.2]) f.box(0.03, 0.026, 0.13, u, 0, -0.2 - (u + 0.47) * 0.13, P0.postD);
  folk(K, f, -0.24, -0.225, -PI / 2 + 0.1, cloth(2, 1), { y: 0.118, step: 0.03, L: [-0.018, 0.22, 0.045], R: [0.02, 0.25, 0.05], work: { s: 1, amp: 0.55, freq: 1.4, tool: TOOL.adze() } });
  chips(f, -0.34, -0.09, 0.13, 18, CHIP, 67);
  // la grande pirogue double sur ses rouleaux : deux coques à bordé clair, le pont, l'abri, les poupes sculptées
  const X = -0.08, Z = 0.17, W = 0.075, len = 0.72, D = up(f, 0.03);
  for (let i = 0; i < 6; i++) log(f, [-0.36 + i * 0.125, 0.0145, Z - 0.15], [-0.36 + i * 0.125, 0.0145, Z + 0.15], 0.0145, i % 2 ? dark(BARK, 0.85) : BARK);
  for (const s of [-1, 1]) {
    canoeHull(D, X, 0, Z + s * W, len, 0.04, 0.062, P1.carved, { sheer: 0.05, inside: 0x3a2a20 });
    for (let i = 0; i < 7; i++) D.add(new THREE.CircleGeometry(0.011, 4), X - 0.2 + i * 0.066, 0.045, Z + s * W + 0.041 - Math.abs(i - 3) * 0.0012, i % 2 ? P0.tapa : red);
    sternPost(D, X - len / 2 + 0.03, 0.08, Z + s * W, 0.2, red);
    D.tube([X + len / 2 - 0.03, 0.09, Z + s * W], [X + len / 2 + 0.03, 0.15, Z + s * W], 0.011, red, false, 5);
  }
  for (let i = 0; i < 7; i++) D.box(0.052, 0.008, 0.2, X - 0.17 + i * 0.056, 0.073, Z, i % 2 ? CUT : dark(CUT, 0.9));
  for (const u of [-0.21, 0.19]) { D.tube([X + u, 0.082, Z - 0.13], [X + u, 0.082, Z + 0.13], 0.007, P0.postD, false, 4); for (const s of [-1, 1]) lash(D, [X + u, 0.082, Z + s * W - 0.02], [X + u, 0.082, Z + s * W + 0.02], 0.5, 0.008); }
  palmRoof(D, X - 0.13, 0.12, Z, 0.05, 0.062, 0.05, { c: th, rows: 2, ridge: false, segs: 4 }); posts(D, X - 0.13, 0.08, Z, 0.05, 0.045, 0.045, { n: 2, t: 0.004 });
  // la voile en pince de crabe déjà dressée, ses haubans
  const mx = X + 0.13; D.wall(0.007, 0.011, 0.5, 6, mx, 0.08, Z, P0.post); clawSail(D, mx + 0.005, 0.13, Z + 0.012, 0.58, { c: sail, c2: dark(sail, 0.9), spar: P1.carved, ry: 0.18 });
  for (const [a, b] of [[X - 0.2, Z - 0.1], [X - 0.2, Z + 0.1], [X + 0.3, Z]]) rope(p, D.w(mx, 0.55, Z), D.w(a, 0.085, b), 0.0022);
  // les haleurs et leur corde, le tambour qui donne la cadence, le cochon embarqué le premier
  const k = -PI / 2 - 0.05, bow = D.w(X + len / 2 + 0.01, 0.12, Z), H1 = folk(K, f, 0.36, 0.14, k, cloth(2, 1 + v), { step: 0.055, L: [-0.014, 0.12, 0.06], R: [0.014, 0.112, 0.045] }), H2 = folk(K, f, 0.455, 0.2, k, cloth(2, 4), { step: 0.055, L: [-0.014, 0.118, 0.06], R: [0.014, 0.11, 0.045] });
  const a = H1.w(0, 0.117, 0.055), b = H2.w(0, 0.115, 0.055); rope(p, bow, a, 0.004); rope(p, a, b, 0.004); rope(p, b, H2.w(0.02, 0.01, -0.03), 0.004);
  pig(D, X + 0.26, 0.09, Z + W, 0, 0x3a302c, 0.85);
  folk(K, D, X + 0.045, Z + 0.03, PI / 2 + 0.3, cloth(2, 2), { y: 0.081, L: [-0.012, 0.27, 0.06], R: [0.02, 0.25, 0.055], work: { s: 1, amp: 0.3, freq: 1.1 } });
  const dx = 0.13, dz = 0.4; f.wall(0.034, 0.028, 0.1, 8, dx, 0, dz, P1.carved); f.add(new THREE.CircleGeometry(0.036, 8).rotateX(-PI / 2), dx, 0.101, dz, P0.tapa); f.wall(0.0355, 0.0355, 0.012, 8, dx, 0.088, dz, red);
  folk(K, f, dx - 0.07, dz + 0.02, PI / 2 + 0.2, cloth(2, 3), { hat: 'cone', L: [-0.03, 0.13, 0.055], R: [0.03, 0.15, 0.05], work: { s: 1, amp: 0.6, freq: 2.4, tool: (h, q) => h.tube(q, [q[0], q[1] - 0.004, q[2] + 0.05], 0.004, P0.post, false, 3) } });
  // le sculpteur à la poupe, la torche, les deux qui poussent, les planches et la lisière
  folk(K, f, -0.43, 0.37, PI - 0.25, cloth(2, 0), { L: [-0.02, 0.17, 0.05], R: [0.022, 0.16, 0.055], work: { s: 1, amp: 0.35, freq: 2, tool: TOOL.mallet } });
  for (let i = 0; i < 5; i++) f.box(0.24, 0.011, 0.036, -0.24 + (i % 2) * 0.012, i * 0.012, 0.43, i % 2 ? CUT : dark(CUT, 0.88), false, 0, i * 0.03 - 0.05);
  child(K, f, 0.33, 0.4, -2.4, cloth(2, 1), { L: [-0.05, 0.2, 0.0], R: [0.05, 0.2, 0.0], step: 0.03 });
  torch(f, 0.46, 0, 0.42, 0.26); torch(f, -0.47, 0, 0.1, 0.24); fern(f, 0.47, -0.08, 0.07, 3); fern(f, -0.44, -0.4, 0.09, 4); stump(f, -0.36, -0.42, 0.034, 0.045);
  chips(f, 0.05, 0.36, 0.1, 8, CHIP, 69);
  // la seconde passe : les chevrons noués du faîte, l'écorce, les vivres du voyage sur le pont, les pagaies, les poules, la natte aux outils
  bark(f, t[0], t[1], 0.05, 5);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.tube([bx - 0.2 + i * 0.1, 0.42, bz + 0.03], [bx - 0.2 + i * 0.1 + s * 0.045, 0.335, bz + 0.1], 0.004, i % 2 ? red : P2.lashBlack, false, 3);
  basket(D, X + 0.13, 0.081, Z - 0.07, 0.022, 0x6f9a3c); gourd(D, X - 0.03, 0.081, Z - 0.07, 0.8); gourd(D, X, 0.081, Z - 0.075, 0.65, 0x9a6a30); nuts(D, X + 0.2, Z - 0.03, 5, 3, 0.081);
  for (let i = 0; i < 4; i++) { const u = X - 0.24 + i * 0.012; D.tube([u, 0.09, Z + 0.11 + i * 0.006], [u + 0.2, 0.095, Z + 0.105 + i * 0.006], 0.003, P0.bamboo, false, 3); D.box(0.04, 0.003, 0.016, u + 0.21, 0.094, Z + 0.105 + i * 0.006, P0.bamboo); }
  f.box(0.16, 0.004, 0.09, -0.02, 0, 0.44, P1.mat); f.box(0.16, 0.0045, 0.01, -0.02, 0, 0.44, P0.tapaBrown); for (let i = 0; i < 3; i++) adze(f, -0.06 + i * 0.05, 0.005, 0.44, PI / 2 + 0.1, i % 2 ? 0xe8e0d0 : P0.basalt, 0.9);
  hen(f, 0.24, 0.31, 1); hen(f, 0.2, 0.35, 2.8, 0xe8dcc8); hen(f, 0.4, -0.02, 0.4, 0x4a3a30);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.add(new THREE.OctahedronGeometry(0.007), bx + s * 0.33, 0.1 + i * 0.07, bz + 0.137, P1.nacre);
  log(f, [0.44, 0.03, -0.44], [0.47, 0.03, -0.14], 0.03); log(f, [0.485, 0.085, -0.42], [0.47, 0.03, -0.14], 0.012, P0.bamboo, P0.bamboo);
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0, 0.14, 0.36]], EARTH, 61); paepae(q, bx, bz, 0.74, 0.32, y, 63, { far: true }); q.shell('bt', 0.5, 0.17, 0.18, bx, y, bz, dark(P1.carved, 0.7)); palmRoof(q, bx, y + 0.2, bz, 0.46, 0.185, 0.24, { c: th, far: true });
  for (const s of [-1, 1]) { canoeHull(q, X, 0.03, Z + s * W, len, 0.045, 0.07, P1.carved, { sheer: 0.05, far: true }); q.tube([X - len / 2 + 0.03, 0.1, Z + s * W], [X - len / 2 - 0.04, 0.3, Z + s * W], 0.014, red, false, 3); }
  q.box(0.4, 0.012, 0.2, X, 0.1, Z, CUT); clawSail(q, X + 0.135, 0.16, Z, 0.58, { c: sail, ry: 0.18, far: true }); q.tube(t[0], t[1], 0.05, BARK, false, 5);
  for (const [u, w] of [[0.37, 0.14], [0.45, 0.2], [0.06, 0.42], [-0.43, 0.37]]) q.box(0.05, 0.17, 0.04, u, 0, w, 0x9a6a44);
}

// ---------- L'Âge de la Vapeur ----------

function steam(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], hull = [P3.paintBlue, 0xc8923a, P3.paintGreen][v], black = P2.lashBlack;
  soil(f, [[-0.1, 0.2, 0.34], [0.26, 0.24, 0.22], [0.3, -0.2, 0.2], [-0.32, -0.12, 0.16]], 0xb8a078, 81);
  // la halle : toit de tôle peinte sur poteaux sculptés, frise, et dessous la machine
  const bx = -0.06, bz = -0.24, y = 0.03;
  paepae(f, bx, bz, 0.62, 0.4, y, 83, { top: P1.coral, step: false });
  const g = up(f, y + 0.012);
  for (const a of [-0.22, 0, 0.22]) for (const b of [-0.13, 0.15]) carvedPost(g, bx + a, 0, bz + b, 0.29, 0.012, { c: P3.lime, top: false });
  tinRoof(g, bx, 0.29, bz, 0.34, 0.21, 0.17, roof); tapaBand(g, bx, 0.255, bz + 0.165, 0.46, 0.032);
  g.shell('b', 0.46, 0.2, 0.012, bx, 0, bz - 0.135, P3.lime); for (const u of [-0.12, 0.12]) g.plate(0.07, 0.09, 0.006, bx + u, 0.07, bz - 0.126, P3.win, true);
  // le cylindre et sa bielle, le grand volant peint, la courroie jusqu'à la lame
  const R = 0.12, wx = 0.1, wy = 0.17, wz = 0.0;
  g.box(0.14, 0.05, 0.1, bx - 0.06, 0, bz + 0.07, P0.basalt); g.tube([bx - 0.12, 0.085, bz + 0.07], [bx + 0.02, 0.085, bz + 0.07], 0.032, P3.paintGreen, false, 8); g.tube([bx + 0.02, 0.085, bz + 0.07], [wx - 0.02, 0.13, -0.05], 0.006, P3.iron, false, 4);
  for (const s of [-1, 1]) f.tube([wx + s * 0.06, 0, wz - 0.03], [wx, wy, wz - 0.03], 0.009, black, false, 4);
  const piv = f.w(wx, wy, wz), t = f.on(K.turn(piv, [0, 0, 1], -0.5), piv);
  t.add(new THREE.TorusGeometry(R, 0.011, 4, 16), wx, wy, wz, P3.paintRust); for (let i = 0; i < 3; i++) t.add(new THREE.BoxGeometry(R * 2, 0.012, 0.008).rotateZ((i * PI) / 3), wx, wy, wz, P3.iron); t.box(0.014, 0.014, 0.05, wx + 0.05, wy - 0.007, wz + 0.02, 0xc8a040);
  // la ligne sur rails : le tronc sur son chariot, la lame, les planches, la pirogue peinte
  const z = 0.2, sx = -0.1, sy = 0.075, rb = 0.105;
  for (const s of [-1, 1]) f.box(0.96, 0.008, 0.008, 0, 0.008, z + s * 0.045, P3.iron); for (let i = 0; i < 12; i++) f.box(0.026, 0.008, 0.13, -0.45 + i * 0.082, 0, z, dark(BARK, i % 2 ? 0.7 : 0.8));
  f.box(0.3, 0.014, 0.08, -0.31, 0.032, z, P3.ironRust); for (const u of [-0.42, -0.2]) { for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 8).rotateX(PI / 2), u, 0.028, z + s * 0.045, black); f.box(0.012, 0.02, 0.09, u, 0.046, z, P0.postD); }
  log(f, [-0.48, 0.1, z], [-0.115, 0.1, z], 0.046); f.box(0.09, 0.094, 0.005, -0.15, 0.054, z, dark(CUT, 0.6));
  f.box(0.04, 0.03, 0.08, sx + 0.02, 0, z - 0.06, black); f.tube([sx, sy, z - 0.02], [sx, sy, z - 0.2], 0.007, P3.iron, false, 5); f.tube([sx, sy, wz - 0.012], [sx, sy, wz + 0.014], 0.03, black, false, 8);
  for (const s of [-1, 1]) f.tube([sx, sy + s * 0.029, wz], [wx, wy + s * (R - 0.004), wz], 0.004, 0x3a2e26, false, 3);
  const pb = f.w(sx, sy + 0.025, z), bl = f.on(K.turn(pb, [0, 0, 1], -1.1), pb), pos: number[] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2, b = ((i + 0.55) / 18) * PI * 2, e = ((i + 1) / 18) * PI * 2; for (const s of [1, -1]) { const P = (q: number, r: number) => [Math.cos(q) * r, Math.sin(q) * r, s * 0.002]; const A = P(a, rb), B = P(b, rb * 0.9), C = P(e, rb * 0.9); if (s > 0) pos.push(0, 0, s * 0.002, ...A, ...B, 0, 0, s * 0.002, ...B, ...C); else pos.push(0, 0, s * 0.002, ...B, ...A, 0, 0, s * 0.002, ...C, ...B); } }
  soup(bl, pos, sx, sy + 0.025, z, 0xd4dade); bl.add(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 7).rotateX(PI / 2), sx, sy + 0.025, z, P3.paintRust);
  for (const s of [-1, 1]) f.box(0.16, 0.055, 0.012, 0.04, 0.054, z + s * 0.026, CUT, false, 0, -s * 0.16);
  f.add(new THREE.ConeGeometry(0.06, 0.05, 7, 1, true), -0.06, 0.025, z + 0.13, 0xe8d4a8); chips(f, -0.04, z + 0.12, 0.12, 16, 0xe8d4a8, 85);
  const c = up(f, 0.03); c.box(0.26, 0.012, 0.07, 0.31, 0, z, P3.ironRust); for (const u of [0.22, 0.4]) { c.box(0.014, 0.026, 0.08, u, 0.012, z, P0.postD); for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 8).rotateX(PI / 2), u, 0.028, z + s * 0.045, black); }
  canoeHull(c, 0.3, 0.03, z, 0.37, 0.042, 0.055, hull, { sheer: 0.045, inside: P3.lime }); for (const s of [-1, 1]) c.tube([0.2, 0.074, z + s * 0.0385], [0.4, 0.074, z + s * 0.0385], 0.005, P3.lime, false, 4);
  // la chaudière au foyer de bourres de coco, la haute cheminée de corail
  const kx = 0.37, kz = -0.24; f.box(0.16, 0.03, 0.3, kx, 0, kz, P0.basalt); f.add(new THREE.CylinderGeometry(0.066, 0.066, 0.26, 9).rotateX(PI / 2), kx, 0.095, kz, dark(P3.paintGreen, 0.75));
  for (const u of [-0.08, 0.04]) f.add(new THREE.CylinderGeometry(0.069, 0.069, 0.012, 9, 1, true).rotateX(PI / 2), kx, 0.095, kz + u, 0xc8a040);
  f.plate(0.07, 0.056, 0.01, kx, 0.05, kz + 0.134, black); f.plate(0.05, 0.034, 0.008, kx, 0.058, kz + 0.139, 0xff8a3a, true); f.cyl(0.016, 0.02, 0.05, 6, kx, 0.155, kz, 0xc8a040);
  let ty = 0; for (const [r1, r0, h, col] of [[0.05, 0.06, 0.28, P1.coral], [0.042, 0.049, 0.28, P3.lime], [0.036, 0.041, 0.2, P1.coral]]) { f.wall(r1, r0, h, 8, kx + 0.03, ty, kz - 0.18, col); ty += h; f.wall(r1 + 0.007, r1 + 0.007, 0.016, 8, kx + 0.03, ty - 0.012, kz - 0.18, P1.coralD); }
  f.add(new THREE.CircleGeometry(0.035, 8).rotateX(-PI / 2), kx + 0.03, ty - 0.006, kz - 0.18, 0x2a2420); smokeAt(K, f, kx + 0.03, ty + 0.03, kz - 0.18, 2);
  for (let i = 0; i < 12; i++) f.add(new THREE.OctahedronGeometry(0.02).scale(1.1, 0.7, 0.9), 0.45 + (i % 3) * 0.012 - 0.01, 0.01 + Math.floor(i / 5) * 0.018, -0.08 + (i % 5) * 0.026, i % 2 ? 0x9a6a3a : 0x7a5230, false, i, 0, i);
  folk(K, f, 0.36, -0.01, PI + 0.1, cloth(3, 1), { step: 0.03, L: [-0.02, 0.1, 0.06], R: [0.03, 0.11, 0.05], work: { s: 1, amp: 0.4, freq: 1.1, tool: (h, q) => { h.tube(q, [q[0] - 0.02, q[1] - 0.02, q[2] + 0.07], 0.004, P0.post, false, 3); h.box(0.03, 0.006, 0.036, q[0] - 0.022, q[1] - 0.026, q[2] + 0.08, P3.iron); } } });
  // le hamac du contremaître, que la bielle berce, entre deux poteaux de la halle
  const ha: V3 = [bx - 0.005, 0.26, bz + 0.185], hb: V3 = [bx - 0.235, 0.26, bz + 0.185], hm = f.w((ha[0] + hb[0]) / 2, 0.265, ha[2]), ax = Math.atan2(hb[2] - ha[2], hb[0] - ha[0]);
  cocotier(f, -0.41, -0.33, 0.8, 12, { lean: 0.09, ry: 0, crown: 0.2 });
  f.tube([wx - 0.02, wy + 0.03, wz - 0.03], [(ha[0] + hb[0]) / 2 + 0.06, 0.17, ha[2]], 0.0035, P3.iron, false, 3); for (const q of [ha, hb]) f.tube(q, [q[0], 0.262, bz + 0.15], 0.004, P0.sennit, false, 3);
  const hs = f.on(K.sway(hm, [Math.cos(ax), 0, Math.sin(ax)], 0.32, 0.5), hm), HH = hs.sub((ha[0] + hb[0]) / 2, (ha[2] + hb[2]) / 2, -ax), LL = Math.hypot(ha[0] - hb[0], ha[2] - hb[2]) / 2;
  for (let i = 0; i < 4; i++) { const U = (q: number): V3[] => { const e = 1 - q * q; return [[q * LL, 0.26 - e * 0.08, -0.034 * e], [q * LL, 0.26 - e * 0.1, 0], [q * LL, 0.26 - e * 0.08, 0.034 * e]]; }, a = U(-1 + i / 2), b = U(-0.5 + i / 2); facet(HH, [a[0], b[0], b[1], a[1]], i % 2 ? P0.tapa : P1.ochre, true); facet(HH, [a[1], b[1], b[2], a[2]], i % 2 ? P1.ochre : P0.tapa, true); }
  HH.box(0.07, 0.036, 0.046, 0.0, 0.17, 0, cloth(3, 0)); HH.box(0.032, 0.03, 0.032, 0.05, 0.184, 0, 0xa8744e); HH.cyl(0.032, 0.032, 0.005, 7, 0.054, 0.213, 0, P1.mat); HH.cyl(0.015, 0.018, 0.016, 6, 0.054, 0.217, 0, P1.mat); HH.box(0.064, 0.024, 0.036, -0.058, 0.18, 0, P1.nightBlue); HH.box(0.014, 0.05, 0.016, 0.014, 0.12, 0.038, 0xa8744e);
  // le scieur qui pousse, le graisseur, le peintre de la pirogue, les piles de planches, le bec de gaz
  folk(K, f, -0.39, 0.33, PI - 0.35, cloth(3, 2), { step: 0.045, hat: 'brim', L: [-0.02, 0.13, 0.06], R: [0.02, 0.12, 0.062] });
  folk(K, f, 0.27, 0.335, PI + 0.15, cloth(3, 0), { apron: 0x8a7458, hat: 'brim', L: [-0.04, 0.09, 0.03], R: [0.022, 0.12, 0.055], work: { s: 1, amp: 0.4, freq: 1.3, axis: [0, 1, 0], tool: (h, q) => { h.tube(q, [q[0], q[1], q[2] + 0.034], 0.003, P0.post, false, 3); h.box(0.018, 0.012, 0.014, q[0], q[1] - 0.006, q[2] + 0.04, hull); } } });
  f.cyl(0.018, 0.015, 0.026, 7, 0.35, 0, 0.33, P3.iron); f.add(new THREE.CircleGeometry(0.015, 7).rotateX(-PI / 2), 0.35, 0.027, 0.33, hull);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) f.box(0.2, 0.012, 0.046, 0.02 + (i % 2) * 0.006, 0.012 + i * 0.0145, 0.39 + j * 0.052, i % 2 ? CUT : dark(CUT, 0.87)); for (const u of [-0.05, 0.09]) f.box(0.016, 0.012, 0.11, u, 0, 0.416, P0.postD);
  f.wall(0.007, 0.011, 0.27, 5, 0.455, 0, 0.42, black); f.box(0.034, 0.042, 0.034, 0.455, 0.27, 0.42, 0xffd08a, true); f.cone(0.03, 0.026, 4, 0.455, 0.312, 0.42, black);
  for (const u of [-0.12, 0.12]) { g.box(0.022, 0.026, 0.022, bx + u, 0.215, bz + 0.17, 0xffd08a, true); }
  for (let i = 0; i < 3; i++) log(f, [-0.47, 0.035 + (i > 1 ? 0.058 : 0), 0.41 + (i % 2) * 0.066 + (i > 1 ? 0.033 : 0)], [-0.17, 0.035 + (i > 1 ? 0.058 : 0), 0.4 + (i % 2) * 0.066 + (i > 1 ? 0.033 : 0)], 0.032, i % 2 ? dark(BARK, 0.88) : BARK);
  fern(f, -0.43, -0.42, 0.08, 7); fern(f, 0.2, -0.45, 0.06, 9); f.wall(0.03, 0.026, 0.06, 8, -0.4, 0, -0.27, P1.carved); f.add(new THREE.CircleGeometry(0.028, 8).rotateX(-PI / 2), -0.4, 0.054, -0.27, 0x5f7f98);
  // la seconde passe : l'écorce, le tuyau de vapeur, la cloche, les scies pendues, les bidons d'huile de coco, les poules dans la sciure
  bark(f, [-0.46, 0.1, z], [-0.2, 0.1, z], 0.046, 4); f.tube([kx, 0.19, kz], [kx, 0.23, kz], 0.008, 0xc8a040, false, 5); f.tube([kx, 0.225, kz], [bx + 0.24, 0.225, kz + 0.06], 0.008, 0xc8a040, false, 5);
  g.tube([bx + 0.22, 0.24, bz + 0.15], [bx + 0.29, 0.24, bz + 0.15], 0.005, black, false, 4); g.cyl(0.008, 0.02, 0.026, 7, bx + 0.28, 0.206, bz + 0.15, 0xc8a040);
  for (const u of [-0.16, 0.0, 0.14]) g.add(new THREE.CircleGeometry(0.036, 10), bx + u, 0.165, bz - 0.12, 0xb8bec4);
  for (const [u, w, c1] of [[-0.42, -0.06, P3.paintBlue], [-0.46, -0.02, P3.paintRust], [-0.41, -0.005, P3.paintGreen]]) { f.cyl(0.021, 0.021, 0.056, 8, u, 0, w, c1); f.wall(0.0222, 0.0222, 0.006, 8, u, 0.026, w, dark(c1, 0.6)); }
  hen(f, -0.1, 0.32, 0.4); hen(f, 0.17, 0.32, 2.7, 0xe8dcc8); hen(f, -0.36, 0.08, 1.4, 0x4a3a30);
  for (let i = 0; i < 4; i++) f.tube([0.18 + i * 0.022, 0.03, bz - 0.17], [0.2 + i * 0.016, 0.3, bz - 0.14], 0.008, i % 2 ? CUT : dark(CUT, 0.86), false, 4);
  f.sub(-0.12, 0.465, 0.1).box(0.09, 0.012, 0.026, 0, 0.03, 0, P0.post); for (const u of [-0.15, -0.09]) f.box(0.008, 0.03, 0.022, u, 0, 0.465, P0.postD); adze(f, -0.12, 0.043, 0.465, 0.3, P3.iron, 0.8);
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0, 0.14, 0.38]], 0xb8a078, 81); paepae(q, bx, bz, 0.62, 0.4, y, 83, { far: true, top: P1.coral }); q.shell('bt', 0.4, 0.28, 0.24, bx, y, bz, dark(P3.lime, 0.55)); tinRoof(q, bx, y + 0.3, bz, 0.34, 0.22, 0.17, roof, { far: true });
  q.wall(0.036, 0.06, 0.76, 5, kx + 0.03, 0, kz - 0.18, P1.coral); q.box(0.13, 0.16, 0.27, kx, 0, kz, dark(P3.paintGreen, 0.75)); q.plate(0.06, 0.04, 0.01, kx, 0.05, kz + 0.14, 0xff8a3a, true);
  q.box(0.96, 0.02, 0.12, 0, 0, z, 0x6a5a48); q.tube([-0.48, 0.1, z], [-0.115, 0.1, z], 0.046, BARK, false, 5); canoeHull(q, 0.3, 0.05, z, 0.37, 0.045, 0.06, hull, { far: true, inside: P3.lime }); q.box(0.2, 0.09, 0.1, 0.02, 0, 0.416, CUT);
  q.add(new THREE.CircleGeometry(0.1, 7), sx, 0.1, z + 0.003, 0xd4dade); q.add(new THREE.TorusGeometry(R, 0.012, 3, 7), wx, wy, wz, P3.paintRust); cocotier(q, -0.41, -0.33, 0.8, 12, { lean: 0.09, ry: 0, crown: 0.18, far: true });
}

export const MODELS: MahinaMaquettes = { lumber: { size: 1, ages: { 0: shores, 1: chiefdoms, 2: voyages, 3: steam } } };
