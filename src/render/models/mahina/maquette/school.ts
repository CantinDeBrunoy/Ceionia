import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, neonWord } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { limb } from '../../../fire';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { adze, basket, canoeHull, carvedPost, chips, clawSail, cocoLamp, cocotier, facet, fern, frond, gourd, hen, hullRoof, lash, nuts, paepae, palmRoof, pig, posts, smokeAt, soil, soup, starRing, stone, tapaBand, tinRoof, torch, up, vaa } from '../pieces';
import { BLACK, BRASS, NIGHT, gasLamp, half, kid, lamp4, lamp5, rope, still } from './frontForge';

/**
 * L'école des Mahina (2 × 2) façon maquette : une histoire par âge, sur qui apprend à qui. Les âges 0 à 4 (lot 13c, 24 déc.
 * 2026) sont plus bas, chacun avec la sienne. L'âge 5 (lot 12f) : le filet d'étoiles.
 * Le ciel de la leçon est un filet tendu entre trois mâts, une étoile allumée à chaque nœud. Une élève a décroché l'étoile du
 * nord pour lire : dans la cour, toute la classe navigue de travers dans ses petites coques à ressort. Un garçon monté raccrocher
 * une étoile s'est pris dans les mailles. Les classes sont sous les gradins, un arc de bois lamellé planté de taros.
 * Le coin (0,64 ; -0,8) reste libre : `schoolSignParts` y plante l'enseigne de toutes les écoles
 */
const PI = Math.PI, WOODL = 0xd0a472, WOODD = 0xa87c50, GOLD = 0xffdc70;

/** Bande en arc autour de (0, CZ), de l'angle a0 à a1 (0 : vers +z), entre deux points [rayon, hauteur] ; `both` : vue des deux côtés */
const CZ = 0.04;
function arc(f: Lean, a0: number, a1: number, n: number, p: [number, number], q: [number, number], c: number, o: { c2?: number; glow?: boolean | 'neon' } = {}) {
  const A: number[] = [], B: number[] = [], at = (a: number, [r, y]: [number, number]): V3 => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];
  for (let k = 0; k < n; k++) { const a = a0 + ((a1 - a0) * k) / n, b = a0 + ((a1 - a0) * (k + 1)) / n; (o.c2 !== undefined && k % 2 ? B : A).push(...at(a, p), ...at(b, q), ...at(b, p), ...at(a, p), ...at(a, q), ...at(b, q)); }
  soup(f, A, 0, 0, 0, c, o.glow ?? false); soup(f, B, 0, 0, 0, o.c2 ?? c, o.glow ?? false);
}
/** Étoile à cinq branches, à plat ou de face, épaisse ; allumée */
function star(f: Lean, x: number, y: number, z: number, r: number, tilt = 0, c = GOLD, ry = 0) {
  const pos: number[] = [], P = Array.from({ length: 10 }, (_, i): V3 => { const a = (i / 10) * PI * 2 + PI / 2, q = i % 2 ? r * 0.45 : r; return [Math.cos(a) * q, Math.sin(a) * q, 0]; });
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const a = P[i], b = P[(i + 1) % 10], t: V3 = [0, 0, s * r * 0.34]; pos.push(...t, ...(s > 0 ? a : b), ...(s > 0 ? b : a)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.add(g, x, y, z, c, 'neon', 0, tilt, ry);
}

function starNet(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], wood = [WOODL, 0xc8946a, 0xd8b484][v], woodD = [WOODD, 0x9a6a4a, 0xb08c5c][v], net = [0x3a4a7a, 0x4a3a72, 0x2e5a70][v];
  soil(f, [[0, 0.1, 0.72], [-0.5, 0.6, 0.34], [0.5, 0.62, 0.34]], 0xd8ccb8, 1801);

  // l'arc : les classes dessous, trois gradins dessus ; ouvert vers la rue
  const A0 = 1.5, A1 = PI * 2 - 1.5, N = 15, lv: [number, number][] = [[0.5, 0], [0.5, 0.1], [0.62, 0.1], [0.62, 0.2], [0.74, 0.2], [0.74, 0.3], [0.9, 0.3]];
  for (let i = 0; i + 1 < lv.length; i++) arc(f, A0, A1, N, lv[i], lv[i + 1], i % 2 ? wood : woodD, i % 2 ? { c2: dark(wood, 0.92) } : {});
  arc(f, A1, A0, N, [0.9, 0], [0.9, 0.3], P5.shell); arc(f, A1, A0, N, [0.915, 0.262], [0.93, 0.31], woodD); arc(f, A0, A1, N, [0.88, 0.312], [0.93, 0.312], wood); arc(f, A1, A0, N, [0.907, 0.03], [0.907, 0.046], P5.neon, { glow: 'neon' });
  // les baies du dos, éclairées, entre des côtes de bois ; les portes des deux bouts
  for (let k = 0; k < N; k++) { const a = A0 + ((k + 0.5) / N) * (A1 - A0), g = f.sub(Math.sin(a) * 0.9 * 0.99, CZ + Math.cos(a) * 0.9 * 0.99, a); if (k % 5 === 2) { g.plate(0.11, 0.21, 0.012, 0, 0, 0.004, wood); g.plate(0.085, 0.185, 0.016, 0, 0, 0.004, P5.pearlGlass, true); } else { g.plate(0.2, 0.13, 0.012, 0, 0.09, 0.004, wood); for (const s of [-1, 1]) g.plate(0.085, 0.105, 0.016, s * 0.046, 0.102, 0.004, k % 3 ? P5.pearlGlass : 0xffe0a8, true); } const b = A0 + (k / N) * (A1 - A0); f.tube([Math.sin(b) * 0.925, 0, CZ + Math.cos(b) * 0.925], [Math.sin(b) * 0.915, 0.31, CZ + Math.cos(b) * 0.915], 0.011, woodD, false, 4); }
  for (const s of [-1, 1]) { const a = s > 0 ? A0 : A1, S = Math.sin(a), C = Math.cos(a), at = (r: number, y: number): V3 => [S * r, y, CZ + C * r], F: V3[] = [at(0.5, 0), at(0.9, 0), at(0.9, 0.3), at(0.74, 0.3), at(0.74, 0.2), at(0.62, 0.2), at(0.62, 0.1), at(0.5, 0.1)]; for (const [i, j, k, l] of [[0, 1, 1, 7], [7, 1, 2, 6], [6, 2, 3, 5], [5, 3, 3, 4]]) { facet(f, [F[i], F[j], F[k], F[l]].filter((q, n2, L) => L.indexOf(q) === n2), P5.shell, true); } const g = f.sub(S * 0.8, CZ + C * 0.8, a - s * PI / 2); g.plate(0.13, 0.225, 0.014, 0, 0, 0.004, wood); g.plate(0.1, 0.2, 0.018, 0, 0, 0.004, 0xffe0a8, true); }
  // les bacs de taros le long du parapet, l'allée d'escaliers au milieu
  for (let k = 0; k < 11; k++) { const a = A0 + 0.16 + (k / 10) * (A1 - A0 - 0.32); if (Math.abs(a - PI) < 0.1) continue; const g = up(f.sub(Math.sin(a) * 0.845, CZ + Math.cos(a) * 0.845, a), 0.3); g.shell('b', 0.13, 0.03, 0.045, 0, 0, 0, woodD); for (const [x, h, r] of [[-0.035, 0.075, 0.6], [0.0, 0.1, 2.6], [0.04, 0.07, 4.4]]) { const X = x + Math.sin(r) * 0.022, Z = Math.cos(r) * 0.022, c = Math.cos(r), n = Math.sin(r); g.tube([x, 0.03, 0], [X, h, Z], 0.003, 0x8a5a4a, false, 3); facet(g, [[X - n * 0.018, h + 0.005, Z - c * 0.018], [X + c * 0.027, h + 0.003, Z - n * 0.027], [X + n * 0.052, h - 0.02, Z + c * 0.052], [X - c * 0.027, h + 0.003, Z + n * 0.027]], k % 2 ? leaf : dark(leaf, 0.86), true); } }
  for (let i = 0; i < 6; i++) f.box(0.15, 0.05 * (i + 1), 0.06, 0, 0, CZ - 0.47 - i * 0.06, i % 2 ? 0xe4c79c : wood);

  // le filet : trois mâts courbes, les mailles, une étoile aux nœuds ; au nord il en manque une
  const M: V3[] = [[-0.86, 1.2, 0.34], [0.86, 1.14, 0.3], [-0.06, 1.36, -0.9]], foot: V3[] = [[-0.93, 0, 0.5], [0.93, 0, 0.46], [-0.16, 0, -0.95]];
  M.forEach((m, i) => { const b = foot[i], at = (t: number): V3 => [b[0] + (m[0] - b[0]) * t + (b[0] * 0.09) * Math.sin(t * PI), m[1] * t, b[2] + (m[2] - b[2]) * t + (b[2] * 0.06) * Math.sin(t * PI)]; for (let k = 0; k < 5; k++) f.tube(at(Math.max(0, k / 5 - 0.01)), at((k + 1) / 5), 0.022 - k * 0.0025, k % 2 ? woodD : wood, false, 6); f.cyl(0.04, 0.05, 0.02, 7, b[0], 0, b[2], P5.shell); f.ball(0.022, m[0], m[1] + 0.012, m[2], P5.neon2, true); });
  const G = 6, node = (i: number, j: number): V3 => { const k = G - i - j, u = i / G, w = j / G, t = k / G, sag = 0.44 * (u * w + w * t + t * u) * 1.5 + 0.35 * u * w * t; return [M[0][0] * u + M[1][0] * w + M[2][0] * t, M[0][1] * u + M[1][1] * w + M[2][1] * t - sag, M[0][2] * u + M[1][2] * w + M[2][2] * t + (u * w - t * 0.12 * (u + w)) * -0.15]; };
  for (let i = 0; i <= G; i++) for (let j = 0; i + j <= G; j++) for (const [a, b] of [[1, 0], [0, 1], [1, -1]]) { if (i + a + j + b > G || j + b < 0) continue; const edge = (i === 0 && a === 0) || (j === 0 && b === 0) || i + j === G; f.tube(node(i, j), node(i + a, j + b), edge ? 0.0065 : 0.0036, net, false, 3); }
  const no = node(1, 1); // la place de l'étoile du nord : le nœud vide, sa ficelle qui pend
  for (let i = 0; i <= G; i++) for (let j = 0; i + j <= G; j++) { if ((i === 1 && j === 1) || i === G || j === G || i + j === 0) continue; const q = node(i, j), big = (i * 3 + j * 5) % 4 === 0; star(f, q[0], q[1], q[2], big ? 0.05 : 0.032, -0.75, big ? GOLD : 0xfff0c8, (i - j) * 0.3); }
  f.tube(no, [no[0] + 0.01, no[1] - 0.12, no[2]], 0.0025, 0xe8dcc0, false, 3); f.add(new THREE.TorusGeometry(0.045, 0.004, 3, 9).rotateX(PI / 2 - 0.6), no[0], no[1], no[2], 0xd8482a);

  // celui qui s'est pris dans les mailles, la tête en bas, son étoile à la main
  { const q = node(3, 2), g = up(f, q[1] - 0.1); const h = g.sub(q[0], q[2], 0.5); h.box(0.055, 0.07, 0.036, 0, 0.0, 0, cloth(5, 3)); h.box(0.032, 0.034, 0.032, 0, -0.036, 0, 0xa8744e); h.box(0.035, 0.013, 0.035, 0, -0.048, 0, 0x2a221e); for (const s of [-1, 1]) { h.tube([s * 0.014, 0.07, 0], [s * 0.045, 0.125, s * 0.03], 0.012, 0x3c3c48, false, 4); h.tube([s * 0.03, 0.012, 0], [s * 0.06, -0.06, 0.02], 0.01, 0xa8744e, false, 4); } star(h, 0.07, -0.085, 0.024, 0.036, 0.2); }

  // l'élève et l'étoile du nord : assise tout en haut, elle lit à sa lumière
  { const a = PI + 0.5, g = f.sub(Math.sin(a) * 0.76, CZ + Math.cos(a) * 0.76, a + PI); folk(K, g, 0, 0.05, 0, 0xe0705a, { sit: true, y: 0.2, long: true, L: [-0.032, 0.27, 0.055], R: [0.032, 0.27, 0.055] }); g.box(0.075, 0.004, 0.05, 0, 0.262, 0.118, 0xfaf6ea, false, 0); g.box(0.004, 0.006, 0.05, 0, 0.264, 0.118, 0xc84a3a); star(g, 0.1, 0.3, 0.09, 0.1, -0.35, 0xfff4b0, 0.5); }
  // les autres au balcon : on écoute, on dort, on regarde ailleurs
  for (const [a, r, y, c, o] of [[1.85, 0.6, 0.1, 0, 0], [2.3, 0.72, 0.2, 2, 1], [PI - 0.5, 0.6, 0.1, 4, 2], [PI + 1.0, 0.72, 0.2, 1, 0], [PI + 1.35, 0.6, 0.1, 3, 1]]) { const g = f.sub(Math.sin(a) * r, CZ + Math.cos(a) * r, a + PI), y0 = y / 0.74; if (o === 2) { g.box(0.12, 0.036, 0.042, 0, y, 0.0, cloth(5, c)); g.box(0.028, 0.028, 0.028, 0.076, y + 0.002, 0, 0xa8744e); g.box(0.03, 0.012, 0.03, 0.082, y + 0.022, 0, 0x2a221e); continue; } kid(K, g, 0, 0.03, 0, cloth(5, c), { sit: true, y: y0, long: c % 2 === 0, L: [-0.034, y0 + 0.08, 0.05], R: o ? [0.04, y0 + 0.2, 0.03] : [0.034, y0 + 0.08, 0.05] }); }

  // la cour-compas : le plancher, l'anneau et ses maisons d'étoiles ; les coques à ressort, chacune son cap
  f.cyl(0.46, 0.47, 0.014, 18, 0, 0, CZ + 0.02, 0xe0c090); starRing(f, 0, 0.018, CZ + 0.02, 0.4, { t: 0.0075 });
  const boat = (q: Lean, x: number, z: number, ry: number, c: number, i: number, KK: ModelKit) => { const g = q.sub(x, z, ry); for (let k = 0; k < 3; k++) g.add(new THREE.TorusGeometry(0.022, 0.0045, 3, 7).rotateX(PI / 2 + (k % 2 ? 0.25 : -0.25)), 0, 0.022 + k * 0.014, 0, 0x8a909c); const h = up(g, 0.058); canoeHull(h, 0, 0, 0, 0.26, 0.036, 0.036, c, { inside: dark(c, 0.55) }); kid(KK, h, -0.03, 0, PI / 2, cloth(5, i), { sit: true, y: 0.012, long: i % 2 === 0, L: [-0.055, 0.1, 0.045], R: [0.03, 0.14, 0.055] }); h.tube([-0.02, 0.12, 0.0], [0.04, 0.0, 0.07], 0.004, P0.bamboo, false, 3); h.box(0.026, 0.004, 0.018, 0.043, -0.008, 0.074, P0.bamboo); };
  boat(f, -0.24, -0.06, 0.7, 0xd8643a, 0, K); boat(f, 0.23, -0.12, -2.3, 0x4a78a0, 1, K); boat(f, 0.05, 0.22, 2.7, 0xe0b04a, 4, K);
  { const pv = f.w(-0.24, 0.02, 0.26), S = f.on(K.sway(pv, [0.6, 0, 0.8], 0.2, 1.1), pv); boat(S, -0.24, 0.26, -0.9, 0x8a6ab0, 3, still(K)); }
  // le maître : sa longue baguette montre le trou dans le ciel, sa carte est à l'envers
  { const g = folk(K, f, 0.27, 0.32, PI - 0.55, NIGHT, { beard: [0xe8e4dc, 0.04], hair: 0xe8e4dc, skirt: 0xf0e6d4, L: [-0.05, 0.11, 0.05], R: [0.045, 0.205, 0.04] }); const e = f.w(no[0] + 0.03, no[1] - 0.05, no[2] + 0.06), b = g.w(0.045, 0.205, 0.04); f.tube([b[0] - f.x0, b[1] - f.base, b[2] - f.z0], [b[0] + (e[0] - b[0]) * 0.62 - f.x0, b[1] + (e[1] - b[1]) * 0.62 - f.base, b[2] + (e[2] - b[2]) * 0.62 - f.z0], 0.0048, P0.bamboo, false, 4); g.box(0.09, 0.07, 0.004, -0.06, 0.08, 0.062, 0xf0e2bc); for (const [x, y] of [[-0.085, 0.13], [-0.05, 0.1], [-0.035, 0.135]]) g.plate(0.012, 0.01, 0.001, x, y, 0.0645, 0x4a7a4a); }

  // devant : le retardataire et sa tartine, la poule qui a mangé le devoir, les cartables et les sandales, la conque de la récré
  { const g = kid(K, f, 0.62, 0.76, -2.5, cloth(5, 0), { step: 0.055, L: [-0.05, 0.1, 0.055], R: [0.03, 0.15, 0.055] }); g.box(0.042, 0.05, 0.026, 0, 0.09, -0.032, 0xd8643a); g.box(0.036, 0.028, 0.007, 0.022, 0.148, 0.06, 0xd8a860); } pig(f, 0.77, -0.004, 0.87, 2.35);
  hen(f, -0.52, 0.78, 0.6, 0xe8dcc8); f.box(0.05, 0.003, 0.036, -0.48, 0, 0.75, 0xfaf6ea, false, 0, 0.4); facet(f, [[-0.468, 0.034, 0.77], [-0.45, 0.044, 0.765], [-0.448, 0.026, 0.768]], 0xfaf6ea, true);
  for (let i = 0; i < 6; i++) { const x = -0.3 + i * 0.09, z = 0.6 + Math.abs(i - 2.5) * -0.012; for (const s of [-1, 1]) f.box(0.013, 0.006, 0.032, x + s * 0.011 + (i === 4 ? s * 0.02 : 0), 0, z + (i === 4 ? s * 0.02 : 0), [0xc84a3a, 0x4a78a0, 0xe0b04a, 0x5f8a4a, 0x8a6ab0, 0xd8643a][i], false, 0, i === 4 ? s * 0.9 : 0.05 * s); }
  { const g = f.sub(-0.64, 0.66, 0.5); g.box(0.26, 0.012, 0.07, 0, 0.1, 0, wood); for (const s of [-1, 1]) g.box(0.016, 0.1, 0.06, s * 0.11, 0, 0, woodD); for (let i = 0; i < 4; i++) { const x = -0.09 + i * 0.06; g.box(0.044, 0.052, 0.034, x, 0.112, 0, [0x4a78a0, 0xd8643a, 0x5f8a4a, 0x8a6ab0][i], false, i === 3 ? 0.25 : 0); g.plate(0.034, 0.02, 0.003, x, 0.132, 0.018, dark([0x4a78a0, 0xd8643a, 0x5f8a4a, 0x8a6ab0][i], 0.75)); } }
  { const g = f.sub(-0.86, 0.72, 0.4); for (const s of [-1, 1]) g.tube([s * 0.075, 0, 0], [s * 0.05, 0.27, 0], 0.009, wood, false, 5); g.tube([-0.07, 0.265, 0], [0.07, 0.265, 0], 0.009, woodD, false, 5); g.tube([-0.05, 0.255, 0], [-0.045, 0.19, 0], 0.003, P0.sennit, false, 3); g.tube([0.05, 0.255, 0], [0.045, 0.19, 0], 0.003, P0.sennit, false, 3); g.add(new THREE.CylinderGeometry(0.026, 0.022, 0.13, 7).rotateZ(PI / 2), 0, 0.175, 0, 0x8a5a34); g.box(0.09, 0.006, 0.014, 0, 0.148, 0.018, BLACK); }
  // le tableau de sable : les îles en coquillages, deux petits qui y ajoutent la leur
  { const g = f.sub(0.38, 0.62, -0.25); g.box(0.24, 0.022, 0.17, 0, 0, 0, woodD); g.plate(0.21, 0.004, 0.14, 0, 0.02, 0, 0x4a7a92); for (const [x, z, s] of [[-0.06, 0.03, 0.02], [0.0, -0.035, 0.026], [0.065, 0.025, 0.018], [0.03, 0.045, 0.012]]) { g.cyl(s * 0.7, s, 0.007, 6, x, 0.023, z, P0.sand); g.cone(s * 0.45, s * 0.6, 4, x, 0.03, z, leaf); } kid(K, g, -0.02, 0.15, PI, cloth(5, 2), { sit: true, y: 0.02, L: [-0.03, 0.05, 0.07], R: [0.03, 0.06, 0.09] }); }

  // les arbres et les lampes ; le coin de l'enseigne reste libre
  cocotier(f, -0.86, -0.84, 0.72, 1805, { lean: 0.06, ry: 0.8, leaf, crown: 0.2 }); fern(f, -0.95, -0.4, 0.09, 1807, leaf); fern(f, 0.94, -0.3, 0.09, 1809, leaf); fern(f, 0.88, 0.72, 0.08, 1811, leaf); frond(f, 0.44, 0.012, 0.9, 0.2, 0.7);
  lamp5(f, -0.42, 0.9, 0.32); lamp5(f, 0.2, 0.9, 0.32);

  if (!K.far) return;
  const Q = new Lean(K.far()), n = 7; soil(Q, [[0, 0.12, 0.74]], 0xd8ccb8, 1801);
  arc(Q, A0, A1, n, [0.5, 0.0], [0.62, 0.16], woodD); arc(Q, A0, A1, n, [0.62, 0.16], [0.9, 0.31], wood); arc(Q, A1, A0, n, [0.9, 0], [0.9, 0.31], P5.shell); arc(Q, A1, A0, n, [0.91, 0.1], [0.91, 0.21], 0xffe0a8, { glow: true }); arc(Q, A0, A1, n, [0.84, 0.34], [0.86, 0.4], leaf); arc(Q, A1, A0, n, [0.86, 0.3], [0.84, 0.38], leaf);
  for (const a of [A0, A1]) { const S = Math.sin(a), C = Math.cos(a), at = (r: number, y: number): V3 => [S * r, y, CZ + C * r]; facet(Q, [at(0.5, 0), at(0.9, 0), at(0.9, 0.31), at(0.62, 0.16)], P5.shell, true); }
  M.forEach((m, i) => Q.tube(foot[i], m, 0.022, wood, false, 3));
  { const E: [number, number][] = [[0, 0], [2, 0], [4, 0], [6, 0], [4, 2], [2, 4], [0, 6], [0, 4], [0, 2], [2, 2]]; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0], [1, 9], [8, 9], [2, 4], [9, 4], [9, 5], [7, 5]]) Q.tube(node(...E[i]), node(...E[j]), 0.007, net, false, 3); for (const [i, j] of [[2, 0], [4, 0], [4, 2], [2, 4], [0, 4], [0, 2], [2, 2]]) { const q = node(i, j); Q.add(new THREE.OctahedronGeometry(0.044).scale(1, 0.6, 1), q[0], q[1], q[2], GOLD, 'neon'); } const q = node(3, 2); Q.box(0.055, 0.16, 0.045, q[0], q[1] - 0.12, q[2], cloth(5, 3)); }
  Q.cyl(0.46, 0.47, 0.014, 9, 0, 0, CZ + 0.02, 0xe0c090); for (const [x, z, ry, c] of [[-0.24, -0.06, 0.7, 0xd8643a], [0.23, -0.12, -2.3, 0x4a78a0], [0.05, 0.22, 2.7, 0xe0b04a]]) { const g = Q.sub(x, z, ry); g.shell('b', 0.24, 0.05, 0.06, 0, 0.03, 0, c); g.shell('b', 0.045, 0.11, 0.04, -0.03, 0.08, 0, dark(c, 0.8)); }
  Q.shell('b', 0.06, 0.2, 0.05, 0.27, 0, 0.32, NIGHT); { const a = PI + 0.5, g = Q.sub(Math.sin(a) * 0.74, CZ + Math.cos(a) * 0.74, a + PI); g.box(0.055, 0.14, 0.05, 0, 0.21, 0.04, 0xe0705a); g.add(new THREE.OctahedronGeometry(0.075), 0.1, 0.3, 0.09, 0xfff4b0, 'neon'); }
  Q.shell('b', 0.05, 0.14, 0.04, 0.62, 0, 0.76, cloth(5, 0)); Q.shell('b', 0.26, 0.15, 0.06, -0.64, 0, 0.66, 0x6a7a8a, false, 0, 0.5); cocotier(Q, -0.84, -0.8, 0.72, 1805, { lean: 0.02, ry: 0.8, leaf, crown: 0.16, far: true });
  // l'enseigne de toutes les écoles (`schoolSignParts`), reprise de loin
  Q.wall(0.05, 0.06, 0.95, 4, 0.64, 0, -0.8, P1.carved); Q.cone(0.07, 0.1, 4, 0.64, 0.95, -0.8, 0x2e4668); Q.box(0.22, 0.136, 0.012, 0.78, 0.71, -0.8, 0x2f6fb5);
}

// ---------- Les anciens, les étoiles et les petits, communs aux cinq premiers âges ----------

const HOAR = 0xf2eee4, SKIN = 0xa8744e, BARK = 0x8a745a;
/** Un ancien : `folk` coiffé de blanc, barbu ; `bun` : une ancienne, son chignon blanc */
function old(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO & { bun?: boolean } = {}): Lean {
  const t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07), g = folk(K, f, x, z, ry, c, { ...o, beard: o.bun ? undefined : o.beard ?? [HOAR, 0.034] });
  g.shell('b', 0.0385, 0.017, 0.0385, 0, t + 0.099, 0, HOAR); g.shell('bf', 0.0385, 0.034, 0.01, 0, t + 0.068, -0.0155, HOAR);
  if (o.bun) g.add(new THREE.OctahedronGeometry(0.0165), 0, t + 0.122, -0.013, HOAR);
  return g;
}
/** Deux yeux ronds à la hauteur `y`, en avant de `z` ; `night` : ils brillent dans le noir */
function eyes(g: Lean, y: number, z = 0.0165, s = 1, night = false) { for (const e of [-1, 1]) { g.plate(0.0115 * s, 0.0135 * s, 0.002, e * 0.0085 * s, y, z, 0xffffff, night); g.plate(0.005 * s, 0.007 * s, 0.002, e * 0.0075 * s, y + 0.002 * s, z + 0.0014, BLACK); } }
/** Deux jambes d'enfant qui pendent, et leurs pieds */
function legs(f: Lean, x: number, y: number, z: number, ry: number, c = SKIN, kick = 0.03) { const g = up(f.sub(x, z, ry), y); for (const s of [-1, 1]) { const k: V3 = [s * 0.022, -0.055, 0.03]; g.tube([s * 0.018, 0.02, 0], k, 0.0125, c, false, 5); g.tube(k, [s * 0.024, -0.115, 0.03 + s * kick], 0.0115, c, false, 5); g.box(0.019, 0.013, 0.032, s * 0.024, -0.124, 0.04 + s * kick, dark(c, 0.92)); } }
/** De loin : un habitant en un bloc et sa tête */
const dot = (q: Lean, x: number, y: number, z: number, c: number, h = 0.13, hair = 0x3a2a22) => { q.shell('b', 0.055, h, 0.042, x, y, z, c); q.shell('b', 0.036, 0.04, 0.036, x, y + h, z, hair); };
/** Petit poisson couché le long de x */
function fish(f: Lean, x: number, y: number, z: number, ry: number, s: number, c: number) { const g = up(f.sub(x, z, ry, s), y); g.add(new THREE.OctahedronGeometry(0.024).scale(1.7, 0.75, 0.5), 0, 0, 0, c); facet(g, [[-0.034, 0, 0], [-0.062, 0.018, 0], [-0.056, 0, 0], [-0.062, -0.018, 0]], dark(c, 0.8), true); }

/**
 * Âge 0, un élève, onze maîtres. Tous les anciens sont venus, chacun avec sa leçon, penchés sur le seul élève présent. Les
 * autres enfants sont cachés dans le grand banian : des jambes pendent du feuillage, des yeux brillent dans le tronc creux, un
 * buisson s'en va sur la pointe des pieds. Une grand-mère chatouille un pied qui dépasse ; la suite du programme fait la queue
 */
function oneChild(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5e8f42, 0x4f8a4c, 0x7a9a3e][v], X = -0.3, Z = -0.36, CX = 0.2, CZ0 = 0.4, hide = [P0.tapa, P1.ochre, P0.tapaBrown, 0xc89a5a, 0x9a6a44];
  soil(f, [[CX, CZ0, 0.42], [X, Z + 0.06, 0.4], [0.62, 0.02, 0.24]], 0xd2b98c, 4301);
  // le banian : cinq troncs soudés, les contreforts, le creux et ses quatre yeux, les racines qui tombent
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.35, S = Math.sin(a), C = Math.cos(a); limb(f, [X + S * 0.17, -0.01, Z + C * 0.17], [X + S * 0.075, 0.24, Z + C * 0.075], 0.04, 0.05, k % 2 ? BARK : dark(BARK, 0.86), 5); limb(f, [X + S * 0.075, 0.23, Z + C * 0.075], [X + S * 0.24, 0.8, Z + C * 0.22], 0.05, 0.026, k % 2 ? BARK : dark(BARK, 0.9), 5); }
  f.wall(0.085, 0.1, 0.62, 7, X, 0, Z, dark(BARK, 0.78));
  { const g = f.sub(X + 0.075, Z + 0.112, 0.55); g.add(new THREE.CircleGeometry(0.075, 9).scale(0.82, 1.5, 1), 0, 0.16, 0.022, 0x1e1712); g.add(new THREE.TorusGeometry(0.077, 0.013, 3, 9).scale(0.84, 1.5, 1), 0, 0.16, 0.02, dark(BARK, 1.1)); eyes(g, 0.17, 0.024, 1.25, true); const h = g.sub(0.012, 0); eyes(h, 0.1, 0.024, 1.05, true); for (const s of [-1, 1]) g.box(0.022, 0.012, 0.014, s * 0.05, 0.075, 0.028, SKIN); }
  for (let k = 0; k < 13; k++) { const a = k * 0.61 + 0.2, r = 0.33 + (k % 3) * 0.09, x = X + Math.sin(a) * r, z = Z + Math.cos(a) * r * 0.86; if (z > 0.0 || Math.max(Math.abs(x), Math.abs(z)) > 0.94) continue; f.tube([x, 0, z], [x + 0.02 * Math.sin(k), 0.78, z], 0.0085 + (k % 3) * 0.003, k % 2 ? 0x7a6650 : 0x94806a, false, 4); }
  const B: [number, number, number, number][] = [[0, 0.98, 0, 0.4]]; for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.25; B.push([Math.sin(a) * 0.39, 0.84 + (k % 3) * 0.05, Math.cos(a) * 0.33, 0.26 + (k % 2) * 0.035]); }
  B.forEach(([x, y, z, r], k) => f.add(new THREE.IcosahedronGeometry(r, 1).scale(1.08, 0.6, 1), X + x, y, Z + z, k % 3 === 1 ? dark(leaf, 0.86) : k % 3 === 2 ? dark(leaf, 1.1) : leaf, false, 0, 0, k * 1.3));
  for (const [x, y, z, r] of [[-0.16, 1.17, 0.02, 0.13], [0.16, 1.15, -0.16, 0.14], [-0.44, 0.98, 0.16, 0.12], [0.4, 0.98, 0.16, 0.12], [0.02, 1.02, 0.36, 0.11]]) f.add(new THREE.IcosahedronGeometry(r, 0).scale(1.1, 0.62, 1), X + x, y, Z + z, dark(leaf, 1.16), false, 0, 0, x * 20);
  // les cachés : trois paires de jambes, une tête sous une touffe, celui qui fait la racine, le panier, le buisson
  legs(f, X + 0.33, 0.745, Z + 0.42, 0.5); legs(f, X - 0.2, 0.735, Z + 0.47, -0.2, 0x9a6a44, 0.018); legs(f, X + 0.55, 0.755, Z + 0.1, 1.2, 0xb47e58);
  { const g = up(f.sub(X + 0.1, Z + 0.15, 0.62, 1.3), 0.925); g.box(0.034, 0.034, 0.034, 0, 0, 0, SKIN); g.box(0.037, 0.013, 0.037, 0, 0.031, 0, 0x2a221e); eyes(g, 0.012, 0.0175, 1.1, true); for (let k = 0; k < 4; k++) g.add(new THREE.ConeGeometry(0.011, 0.055, 3), Math.cos(k * 1.6) * 0.012, 0.062, Math.sin(k * 1.6) * 0.012, leaf, false, Math.cos(k * 1.6) * -0.5); for (const s of [-1, 1]) g.box(0.016, 0.014, 0.018, s * 0.05, -0.004, 0.014, SKIN); }
  { const g = f.sub(X - 0.42, Z + 0.3, 0.5, 0.74); folk(K, g, 0, 0, 0, 0x8a745a, { L: [-0.03, 0.235, 0], R: [0.03, 0.235, 0] }); for (const s of [-1, 1]) g.tube([s * 0.03, 0.22, 0], [s * 0.024, 0.4, 0], 0.005, 0x94806a, false, 3); }
  { const g = f.sub(-0.76, 0.52, 0.5); for (const s of [-1, 1]) g.box(0.017, 0.014, 0.03, s * 0.017, 0, 0.014, SKIN); g.wall(0.044, 0.062, 0.1, 8, 0, 0.014, 0, P1.mat); g.add(new THREE.CircleGeometry(0.044, 8).rotateX(-PI / 2), 0, 0.114, 0, dark(P1.mat, 0.85)); g.wall(0.0535, 0.0555, 0.018, 8, 0, 0.055, 0, dark(P1.mat, 0.7)); g.plate(0.05, 0.018, 0.004, 0, 0.056, 0.05, 0x1e1712); eyes(g, 0.058, 0.053, 0.95, true); }
  // et des yeux un peu partout dans les feuilles
  for (const [x, y, z, a] of [[0.33, 0.9, 0.5, 0.65], [-0.1, 0.87, 0.6, 0.1], [0.62, 0.9, 0.04, 1.1]]) { const g = up(f.sub(X + x, Z + z, a), y); g.plate(0.075, 0.034, 0.006, 0, -0.008, 0, 0x2a3a1c); eyes(g, 0, 0.004, 1.35, true); }
  { const g = f.sub(0.8, 0.52, 0.7); for (const s of [-1, 1]) { g.tube([s * 0.018, 0.075, 0], [s * 0.02, 0.012, s * 0.032], 0.0115, SKIN, false, 4); g.box(0.018, 0.012, 0.03, s * 0.02, 0, s * 0.032 + 0.01, SKIN); } for (const [x, y, z, r] of [[0, 0.12, 0, 0.07], [0.035, 0.1, 0.03, 0.045], [-0.04, 0.105, -0.015, 0.046]]) g.add(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.95, 1), x, y, z, leaf, false, 0, 0, r * 40); eyes(g, 0.125, 0.071, 1.1, true); g.box(0.012, 0.012, 0.012, 0.03, 0.18, 0, P1.nacre); }

  // l'élève, tout seul sur sa natte, chargé de tout ce qu'on lui a déjà appris ; les nattes vides des autres
  for (const [x, z, r] of [[-0.12, 0.05, 0.3], [-0.075, -0.1, 0.9], [0.05, -0.12, -0.2], [0.13, -0.03, 0.4], [-0.02, 0.14, 0.1], [0.12, 0.1, -0.5]]) f.sub(CX + x, CZ0 + z, r).plate(0.072, 0.005, 0.055, 0, 0, 0, dark(P1.mat, 0.94));
  { const g = kid(K, f, CX, CZ0, 0.62, P0.tapa, { sit: true, y: 0.014, L: [-0.042, 0.075, 0.045], R: [0.042, 0.08, 0.045] }); g.plate(0.11, 0.008, 0.1, 0, 0, 0.01, P1.ochre); eyes(g, 0.108, 0.0165, 1.25); basket(g, 0, 0.14, 0, 0.034, 0x8a5a3a); fish(g, 0.005, 0.185, 0.004, 0.7, 1.1, 0x8fa8b8); gourd(g, 0.012, 0.19, -0.012, 0.8); fish(g, -0.044, 0.088, 0.055, 1.2, 0.9, 0xd8a04a); adze(g, 0.055, 0.08, 0.05, 0.5, P0.basalt, 0.8); }
  // les onze maîtres, chacun sa leçon tendue vers lui ; un trou devant, pour qu'on voie l'élève
  const R = 0.265, lesson: ((g: Lean) => void)[] = [
    (g) => { g.tube([0.03, 0.1, 0.05], [0.0, 0.2, 0.1], 0.004, P0.postD, false, 3); star(g, 0.0, 0.215, 0.104, 0.034, -0.2, P1.nacre); },
    (g) => fish(g, 0, 0.125, 0.082, 0.2, 1.7, 0x6f93a8),
    (g) => { g.add(new THREE.TorusGeometry(0.03, 0.0075, 4, 8, 4.1).rotateZ(2.6), 0, 0.15, 0.085, P1.nacre); g.tube([0.029, 0.15, 0.085], [0.029, 0.225, 0.085], 0.0075, P1.nacre, false, 4); lash(g, [0.029, 0.2, 0.085], [0.029, 0.225, 0.085], 0.6, 0.008, [P0.sennit, P0.sennit]); },
    (g) => { const b = up(g, 0.155).sub(0, 0.08, -PI / 2); b.add(new THREE.OctahedronGeometry(0.02).scale(1.4, 0.8, 0.8), 0, 0, 0, 0xf4f2ec); b.add(new THREE.ConeGeometry(0.005, 0.022, 3).rotateZ(-PI / 2), 0.036, 0.004, 0, 0xe0a030); for (const s of [-1, 1]) facet(b, [[0.012, 0.008, 0], [-0.014, 0.008, 0], [-0.03, 0.038, s * 0.07], [0.004, 0.034, s * 0.05]], 0x3a3a42, true); },
    (g) => { for (const x of [-0.035, 0, 0.035]) g.box(0.005, 0.1, 0.004, x, 0.1, 0.08, P0.bamboo, false, x * 4); for (const y of [0.11, 0.15, 0.19]) g.box(0.1, 0.005, 0.004, 0, y, 0.083, P0.bamboo, false, (y - 0.15) * 3); for (const [x, y] of [[-0.03, 0.155], [0.02, 0.115], [0.034, 0.185]]) g.box(0.012, 0.012, 0.006, x, y, 0.085, P1.nacre); },
    (g) => { g.wall(0.034, 0.028, 0.07, 7, 0, 0.0, 0.085, 0x6a4a32); g.add(new THREE.CircleGeometry(0.034, 7).rotateX(-PI / 2), 0, 0.07, 0.085, P0.tapa); g.wall(0.0355, 0.0355, 0.008, 7, 0, 0.056, 0.085, P1.ochre); },
    (g) => { g.tube([0, 0.1, 0.075], [0.004, 0.2, 0.08], 0.005, 0x7a5a4a, false, 4); g.add(new THREE.OctahedronGeometry(0.019).scale(0.9, 1.2, 0.9), 0, 0.09, 0.075, 0x8a6248); facet(g, [[0.004, 0.24, 0.055], [-0.04, 0.2, 0.085], [0.004, 0.15, 0.115], [0.048, 0.2, 0.085]], leaf, true); },
    (g) => { g.add(new THREE.ConeGeometry(0.026, 0.09, 6, 1, true).rotateX(-PI / 2), 0, 0.158, 0.075, 0xe8c8a8); g.add(new THREE.CircleGeometry(0.024, 6), 0, 0.158, 0.1175, 0xb86a5a); },
    (g) => gourd(g, 0, 0.115, 0.075, 1.5),
    (g) => { for (const s of [-1, 1]) g.tube([s * 0.045, 0.14, 0.08], [-s * 0.045, 0.175, 0.08], 0.0022, P0.tapa, false, 3); for (const y of [0.14, 0.175]) g.tube([-0.045, y, 0.08], [0.045, y, 0.08], 0.0022, P0.tapa, false, 3); g.tube([0, 0.13, 0.08], [0, 0.185, 0.08], 0.0022, P0.tapa, false, 3); },
    (g) => { g.tube([0.036, 0.03, 0.05], [0.036, 0.24, 0.07], 0.0055, P0.post, false, 4); g.box(0.028, 0.075, 0.006, 0.036, 0.2, 0.068, P0.bamboo); },
  ];
  const T: [number, boolean][] = [[1.32, false], [1.84, false], [2.32, false], [2.8, false], [3.28, false], [3.76, false], [4.26, false], [4.76, true], [5.3, true], [5.86, true], [6.4, true]];
  T.forEach(([a, sit], i) => {
    const r = R + (i % 2) * 0.028 + (sit ? 0.02 : 0), x = CX + Math.sin(a) * r, z = CZ0 + Math.cos(a) * r, y = sit ? 0.045 : 0, dy = sit ? -0.012 : 0;
    const drum = i === 5, O: FolkO & { bun?: boolean } = { sit, y, bun: i % 4 === 1, legs: hide[(i + 2) % 5], beard: [HOAR, 0.03 + (i % 3) * 0.014], L: [-0.03, 0.128 + dy, 0.068], R: [0.03, 0.128 + dy, 0.068] };
    if (drum) { O.L = [-0.02, 0.085, 0.07]; O.work = { s: 1, amp: 0.35, freq: 2.4 }; O.R = [0.022, 0.1, 0.075]; } if (i === 7) { O.L = [-0.018, 0.155, 0.045]; O.R = [0.018, 0.155, 0.045]; }
    if (sit) stone(f, x, -0.004, z, 0.036, i % 2 ? P0.basalt : P0.basaltL, 4310 + i, 0.9);
    const g = old(K, f, x, z, a + PI, hide[i % 5], O); if (sit) lesson[i](up(g, i === 7 ? -0.006 : 0.0)); else lesson[i](g);
  });
  // la suite du programme : une pirogue sur la tête, le cochon sous le bras, un requin à deux
  { const g = old(K, f, 0.66, 0.06, -1.05, hide[1], { L: [-0.045, 0.2, 0.01], R: [0.045, 0.2, 0.01] }); canoeHull(g, 0, 0.184, 0, 0.42, 0.042, 0.05, 0x8a6a4a, { ry: PI / 2 }); }
  { const g = old(K, f, 0.8, -0.13, -0.85, hide[2], { bun: true, L: [-0.035, 0.1, 0.05], R: [0.035, 0.1, 0.05] }); pig(g, -0.005, 0.085, 0.052, 0.1, 0x4a3c36, 0.8); }
  { const a = f.sub(0.79, -0.4, 1.35); for (const s of [-1, 1]) old(still(K), a, s * 0.13, 0, s > 0 ? -0.5 : 0.5, hide[s > 0 ? 3 : 0], { L: [-0.03, 0.11, 0.05], R: [0.03, 0.11, 0.05] }); const g = up(a, 0.125); g.add(new THREE.OctahedronGeometry(0.05).scale(2.9, 0.75, 0.7), 0, 0, 0.055, 0x7c8890); facet(g, [[-0.01, 0.03, 0.055], [0.03, 0.03, 0.055], [-0.018, 0.085, 0.055]], 0x667078, true); facet(g, [[-0.13, 0, 0.055], [-0.195, 0.06, 0.055], [-0.165, 0, 0.055], [-0.185, -0.035, 0.055]], 0x667078, true); }
  // la grand-mère a trouvé : elle chatouille un pied avec une palme au bout d'une perche
  { const g = old(K, f, 0.4, -0.12, -2.35, hide[4], { bun: true, L: [-0.02, 0.15, 0.06], R: [0.035, 0.185, 0.055], work: { s: 1, amp: 0.12, freq: 2.2, tool: (h, w) => { const t: V3 = [w[0] - 0.01, w[1] + 0.385, w[2] + 0.1]; h.tube(w, t, 0.004, P0.bamboo, false, 4); facet(h, [t, [t[0] - 0.022, t[1] + 0.045, t[2]], [t[0], t[1] + 0.1, t[2] + 0.01], [t[0] + 0.022, t[1] + 0.045, t[2]]], 0x8ab050, true); } } }); g.box(0.012, 0.01, 0.012, 0.02, 0.17, 0.004, 0xd8503a); }
  // le douzième dort contre une racine ; le feu, les torches, le cochon qui, lui, écoute, les savates du retard
  { const g = old(K, f, X - 0.12, Z + 0.32, 0.2, hide[3], { sit: true, y: 0.03, L: [-0.02, 0.05, 0.03], R: [0.02, 0.05, 0.03] }); stone(g, 0, -0.01, -0.03, 0.04, P0.basaltL, 4330); }
  { const g = f.sub(-0.36, 0.42); for (let k = 0; k < 7; k++) { const a = k * 0.9; stone(g, Math.cos(a) * 0.062, -0.004, Math.sin(a) * 0.062, 0.019, k % 2 ? P0.basalt : P0.basaltL, 4340 + k); } for (const a of [0.3, 1.5, 2.6]) g.tube([Math.cos(a) * 0.045, 0.008, Math.sin(a) * 0.045], [-Math.cos(a) * 0.045, 0.02, -Math.sin(a) * 0.045], 0.0075, 0x5a4636, false, 4); g.cone(0.03, 0.085, 5, 0, 0.012, 0, P0.fire, true); g.cone(0.019, 0.055, 4, 0.018, 0.012, 0.012, 0xffd08a, true); smokeAt(K, g, 0, 0.1, 0); }
  torch(f, -0.12, 0, 0.72, 0.3); torch(f, 0.62, 0, 0.72, 0.3); torch(f, -0.86, 0, 0.12, 0.3); pig(f, -0.12, 0, 0.5, -0.1); hen(f, -0.55, 0.72, 0.4);
  fern(f, -0.9, -0.72, 0.09, 4351, leaf); fern(f, 0.3, -0.62, 0.08, 4352, leaf); fern(f, 0.88, 0.8, 0.08, 4353, leaf); fern(f, -0.9, 0.78, 0.07, 4354, leaf); nuts(f, 0.42, -0.62, 6, 3); chips(f, CX, CZ0, 0.2, 10, P1.nacre, 4355, 0.011); frond(f, -0.62, 0.0, 0.84, 0.2, 0.5);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[CX, CZ0, 0.42]], 0xd2b98c, 4301); Q.wall(0.13, 0.17, 0.75, 6, X, 0, Z, BARK);
  B.forEach(([x, y, z, r], k) => Q.add(new THREE.IcosahedronGeometry(r * 1.04, 0).scale(1.08, 0.62, 1), X + x, y, Z + z, k % 2 ? dark(leaf, 0.88) : leaf, false, 0, 0, k * 1.3));
  for (const [x, z] of [[0.33, 0.42], [-0.2, 0.47], [0.55, 0.1]]) Q.shell('t', 0.05, 0.14, 0.03, X + x, 0.62, Z + z, SKIN); for (const [x, z] of [[-0.4, 0.1], [0.42, -0.1], [0.1, -0.42]]) Q.tube([X + x, 0, Z + z], [X + x, 0.8, Z + z], 0.014, BARK, false, 3);
  T.forEach(([a, sit], i) => dot(Q, CX + Math.sin(a) * R, 0, CZ0 + Math.cos(a) * R, hide[i % 5], sit ? 0.1 : 0.14, HOAR)); dot(Q, CX, 0, CZ0, P0.tapa, 0.09); Q.shell('b', 0.06, 0.05, 0.06, CX, 0.13, CZ0, 0x8a5a3a);
  dot(Q, 0.66, 0, 0.06, hide[1], 0.14, HOAR); Q.sub(0.66, 0.06, -1.05).box(0.07, 0.04, 0.42, 0, 0.2, 0, 0x8a6a4a); dot(Q, 0.8, 0, -0.13, hide[2], 0.14, HOAR); Q.shell('b', 0.09, 0.08, 0.3, 0.8, 0.06, -0.4, 0x7c8890); dot(Q, 0.4, 0, -0.12, hide[4], 0.14, HOAR);
  Q.cone(0.04, 0.09, 4, -0.36, 0, 0.42, P0.fire, true); for (const [x, z] of [[-0.12, 0.72], [0.62, 0.72], [-0.86, 0.12]]) { Q.tube([x, 0, z], [x, 0.3, z], 0.01, P0.bamboo, false, 3); Q.cone(0.018, 0.06, 3, x, 0.3, z, P0.fire, true); }
  farSign(Q);
}
/** L'enseigne de toutes les écoles (`schoolSignParts`), reprise de loin */
function farSign(Q: Lean) { Q.wall(0.05, 0.06, 0.95, 4, 0.64, 0, -0.8, P1.carved); Q.cone(0.07, 0.1, 4, 0.64, 0.95, -0.8, 0x2e4668); Q.box(0.22, 0.136, 0.012, 0.78, 0.71, -0.8, 0x2f6fb5); }

/**
 * Âge 1, la mer à sec. On apprend la houle sans se mouiller : la classe secoue une immense toile bleue, la pirogue est posée
 * sur la crête (quatre costauds la portent, on voit leurs jambes sous l'ourlet). Le maître ferme les yeux et sent la vague dans
 * son dos, l'apprenti est vert. Un enfant fait le soleil, un autre la frégate, un autre court avec l'île
 */
function drySea(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], blue = [0x2c5078, 0x3a4a7c, 0x2e5a6c][v], foam = 0xf0e8d4, X0 = -0.8, X1 = 0.7, Z0 = -0.22, Z1 = 0.6, W = 6.1, ph = 0.95;
  const hgt = (x: number, z: number) => 0.075 + 0.215 * Math.pow(0.5 + 0.5 * Math.sin(W * x + 1.1 * z + ph), 1.7) + 0.012 * Math.sin(11 * z + 3 * x);
  soil(f, [[-0.05, 0.2, 0.78], [-0.5, -0.6, 0.36], [0.5, 0.74, 0.24]], P0.sand, 4401);
  // la toile : des laizes de tapa teintes, du bleu profond des creux à l'écume des crêtes ; dessous, son envers sombre
  const NX = 18, NZ = 7, tone: number[][] = [[], [], [], []], back: number[] = [], at = (i: number, j: number): V3 => { const x = X0 + ((X1 - X0) * i) / NX, z = Z0 + ((Z1 - Z0) * j) / NZ, e = j === 0 || j === NZ ? Math.sin(i * 2.1) * 0.012 : 0; return [x, hgt(x, z), z + e]; };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1), m = (a[1] + d[1]) / 2, T = tone[m > 0.262 ? 3 : m > 0.17 ? 2 : (i + j) % 2 ? 1 : 0]; T.push(...a, ...c, ...b, ...b, ...c, ...d); back.push(...a, ...b, ...c, ...b, ...d, ...c); }
  [dark(blue, 0.8), blue, dark(blue, 1.35), foam].forEach((c, k) => soup(f, tone[k], 0, 0, 0, c)); soup(f, back, 0, -0.004, 0, dark(blue, 0.5));
  for (let i = 0; i < NX; i++) { const a = at(i, NZ), b = at(i + 1, NZ); f.tube(a, b, 0.0055, i % 2 ? P0.tapaBrown : foam, false, 3); } for (let j = 0; j < NZ; j++) f.tube(at(NX, j), at(NX, j + 1), 0.0055, j % 2 ? P0.tapaBrown : foam, false, 3);
  // des poissons cousus dans les creux
  for (const [x, z, r] of [[-0.42, 0.42, 0.3], [-0.34, 0.1, -0.4], [0.5, 0.36, 0.2], [0.58, 0.02, 2.8]]) { const y = hgt(x, z) + 0.012, g = up(f.sub(x, z, r), y); facet(g, [[-0.045, 0, 0], [0, 0.004, 0.022], [0.04, 0, 0], [0, 0.004, -0.022]], P0.tapa); facet(g, [[-0.04, 0.001, 0], [-0.07, 0, 0.018], [-0.07, 0, -0.018]].reverse() as V3[], P1.ochre); }

  // la crête au milieu : les porteurs dessous, la pirogue dessus, elle tangue
  const xc = (PI / 2 - ph) / W, zc = 0.2, yc = hgt(xc, zc);
  for (const [x, z] of [[xc - 0.12, 0.5], [xc + 0.1, 0.5], [xc - 0.02, 0.36], [xc - 0.05, 0.02]]) { const g = f.sub(x, z, PI / 2 * (x > xc ? 1 : -1), Math.min(1, (hgt(x, z) - 0.012) / 0.272)); for (const s of [-1, 1]) { g.tube([s * 0.016, 0.1, 0], [s * 0.018, 0.0, s * 0.02], 0.0135, SKIN, false, 4); g.box(0.019, 0.011, 0.032, s * 0.018, 0, s * 0.02 + 0.008, SKIN); } g.shell('b', 0.06, 0.05, 0.045, 0, 0.09, 0, P1.ochre); g.shell('bt', 0.056, 0.1, 0.038, 0, 0.14, 0, SKIN); for (const s of [-1, 1]) g.tube([s * 0.036, 0.19, 0], [s * 0.05, 0.27, 0.01], 0.012, SKIN, false, 4); }
  { const pv = f.w(xc, yc - 0.06, zc), S = f.on(K.sway(pv, [0, 0, 1], 0.17, 1.0), pv), KK = still(K), y = yc - 0.012, g = up(S.sub(xc, zc, 0.06), y);
    vaa(g, 0, 0, 0, 0.62, { c: 0x8a5f40, paddle: false }); clawSail(g, -0.075, 0.06, -0.012, 0.5, { c: P0.tapa, ry: 0.18, open: 0.56 }); tapaBand(g, 0.03, 0.4, 0.02, 0.17, 0.036, { kind: 'losanges', ry: 0.18 });
    old(KK, g, -0.185, 0, PI / 2, P0.tapa, { sit: true, y: 0.035, beard: [HOAR, 0.055], L: [-0.055, 0.06, 0.005], R: [0.055, 0.06, 0.005] });
    { const h = folk(KK, g, 0.085, 0.004, 0.25, P1.ochre, { sit: true, y: 0.035, L: [-0.03, 0.075, 0.055], R: [0.03, 0.075, 0.055] }); h.box(0.0345, 0.03, 0.0345, 0, 0.118, 0.001, 0x9ab868); h.box(0.012, 0.008, 0.006, 0, 0.12, 0.018, 0x3a4a2a); h.tube([0, 0.12, 0.022], [0.004, 0.02, 0.07], 0.004, 0xb8d088, false, 3); }
    folk(KK, g, 0.215, 0, PI / 2, P0.tapaBrown, { sit: true, y: 0.045, L: [-0.012, 0.145, 0.036], R: [0.03, 0.125, 0.09] });
    g.sub(0.02, 0.23, 0).box(0.03, 0.02, 0.02, 0, 0.02, 0, 0xc8a878); }
  // ceux qui tiennent la toile : on saute aux crêtes, on s'accroupit aux creux
  const hold: [number, number, number, number, number][] = []; for (let k = 0; k < 6; k++) { const x = X0 + 0.08 + k * 0.268; hold.push([x, Z0 - 0.05, 0, k, k % 2]); } for (const x of [-0.7, -0.47, 0.26, 0.46, 0.66]) hold.push([x, Z1 + 0.055, PI, Math.round(x * 9) + 9, 1]); for (const z of [0.04, 0.4]) { hold.push([X0 - 0.055, z, PI / 2, Math.round(z * 9), 0]); hold.push([X1 + 0.055, z, -PI / 2, Math.round(z * 9) + 1, 1]); }
  for (const [x, z, ry, c, young] of hold) {
    const hy = hgt(Math.max(X0, Math.min(X1, x)), Math.max(Z0, Math.min(Z1, z))), s = young ? 0.74 : 1, y = Math.max(0, hy - 0.215 * s) / s, crouch = hy < 0.12, hand = hy / s, w = 0.05 / s;
    const g = f.sub(x, z, ry, s); folk(K, g, 0, 0, 0, cloth(1, c), { y: crouch ? 0.03 : y, sit: crouch, long: c % 3 === 0, step: y > 0.02 ? 0.03 : undefined, L: [-0.045, hand, w], R: [0.045, hand, w] });
  }

  // le soleil sur son escabeau, la frégate au bout de sa perche, l'embrun, le vent, et l'île qui court au large
  { const g = f.sub(-0.72, -0.44, 0.5); g.box(0.1, 0.09, 0.08, 0, 0, 0, P0.post); g.box(0.115, 0.012, 0.095, 0, 0.09, 0, P0.postD); kid(K, up(g, 0.102), 0, 0, 0, P1.ochre, { L: [-0.02, 0.2, 0.03], R: [0.02, 0.15, 0.035] }); g.tube([0, 0.18, 0.02], [0.01, 0.66, 0.03], 0.0075, P0.bamboo, false, 4); const y = 0.72, z = 0.036; g.add(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 12).rotateX(PI / 2), 0.01, y, z, 0xf0b840, true); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, q = (r: number, t: number): V3 => [0.01 + Math.cos(a + t) * r, y + Math.sin(a + t) * r, z]; facet(g, [q(0.108, -0.2), q(0.185, 0), q(0.108, 0.2)], k % 2 ? 0xf0b840 : 0xd87a2c, true); } const h = up(g, y - 0.018); eyes(h, 0.012, z + 0.007, 2); h.box(0.034, 0.007, 0.004, 0.01, -0.026, z + 0.008, 0x9a4a22); for (const s of [-1, 1]) h.box(0.02, 0.007, 0.004, 0.01 + s * 0.024, -0.021, z + 0.008, 0x9a4a22, false, s * 0.6); }
  { const g = kid(K, f, 0.42, -0.42, -0.5, P0.tapaBrown, { L: [-0.012, 0.15, 0.05], R: [0.03, 0.12, 0.04] }), w = g.w(0, 0.14, 0.045), A: V3 = [w[0], w[1], w[2]], E: V3 = [0.27, 0.74, -0.02]; f.tube(A, E, 0.0045, P0.bamboo, false, 4); const S = f.on(K.sway(f.w(...E), [0.3, 0, 1], 0.3, 1.7), f.w(...E)), b = up(S.sub(E[0], E[2], 2.6), E[1] - 0.09); b.tube([0, 0.09, 0], [0, 0.012, 0], 0.002, P0.sennit, false, 3); b.add(new THREE.OctahedronGeometry(0.026).scale(1.9, 0.6, 0.7), 0, 0, 0, 0x2e2c34); b.add(new THREE.ConeGeometry(0.006, 0.035, 3).rotateZ(-PI / 2), 0.062, 0.002, 0, 0xe0a030); b.add(new THREE.OctahedronGeometry(0.012), 0.024, -0.012, 0, 0xc83a2a); for (const s of [-1, 1]) { facet(b, [[0.022, 0.004, 0], [-0.016, 0.004, 0], [-0.004, 0.036, s * 0.075], [0.026, 0.034, s * 0.07]], 0x2e2c34, true); facet(b, [[0.026, 0.034, s * 0.07], [-0.004, 0.036, s * 0.075], [-0.05, 0.012, s * 0.16]], 0x45424e, true); facet(b, [[-0.035, 0, s * 0.004], [-0.09, 0.006, s * 0.028], [-0.045, 0, 0]], 0x2e2c34, true); } }
  { const g = f.sub(0.14, -0.41, 0.25); for (const s of [-1, 1]) g.tube([s * 0.035, 0, -0.03], [s * 0.028, 0.2, 0.0], 0.006, P0.postD, false, 4); for (const y of [0.05, 0.1, 0.15, 0.198]) g.box(0.075, 0.008, 0.016, 0, y, -0.03 + y * 0.15, P0.post); kid(K, up(g, 0.205), 0, -0.002, 0, P1.mat, { long: true, L: [-0.028, 0.16, 0.07], R: [0.028, 0.16, 0.07] }); const b = up(g, 0.33); b.wall(0.03, 0.02, 0.026, 7, 0, -0.012, 0.075, 0x6a4a2a); for (let k = 0; k < 6; k++) b.add(new THREE.OctahedronGeometry(0.0085), Math.sin(k * 2.4) * 0.03, 0.006 - k * 0.018, 0.105 + k * 0.022, 0xd8e4ea); }
  { const g = kid(K, f, X0 - 0.075, 0.23, PI / 2, cloth(1, 1), { L: [-0.03, 0.15, 0.05], R: [0.03, 0.16, 0.05], work: { s: 1, amp: 0.4, freq: 1.8, axis: [0, 1, 0], tool: (h, w) => { h.tube(w, [w[0], w[1] + 0.05, w[2] + 0.02], 0.005, P0.postD, false, 3); facet(h, [[w[0], w[1] + 0.03, w[2] + 0.02], [w[0] - 0.075, w[1] + 0.12, w[2] + 0.03], [w[0], w[1] + 0.21, w[2] + 0.035], [w[0] + 0.075, w[1] + 0.12, w[2] + 0.03]], 0x8aa84a, true); } } }); g.box(0.012, 0.01, 0.01, 0, 0.142, 0.018, 0xc87a6a); }
  { const g = kid(K, f, 0.82, 0.68, -0.6, P1.ochre, { step: 0.055, L: [-0.05, 0.19, 0.0], R: [0.05, 0.19, 0.0] }), h = up(g, 0.196); h.cyl(0.085, 0.07, 0.014, 9, 0, 0, 0, P1.mat); h.cone(0.07, 0.04, 8, 0, 0.012, 0, P0.sand); cocotier(h, 0.005, 0, 0.24, 4411, { lean: 0.05, crown: 0.11, leaf }); h.box(0.022, 0.02, 0.02, -0.035, 0.03, 0.02, P0.thatch); }

  // derrière, le magasin des mers : calme plat, houle, tempête, nuit, en rouleaux ; la natte d'ombre et ses nattes
  { const g = f.sub(-0.42, -0.72); paepae(g, 0, 0, 0.78, 0.36, 0.05, 4421, { top: P1.coralD }); const h = up(g, 0.05); posts(h, 0, 0, 0, 0.42, 0.15, 0.27, { n: 2, c: P0.post }); palmRoof(h, 0, 0.26, 0, 0.4, 0.22, 0.2, { rows: 4, segs: 5 }); tapaBand(h, 0, 0.24, 0.158, 0.42, 0.028);
    h.box(0.5, 0.012, 0.03, 0, 0.055, 0.02, P0.postD); h.box(0.5, 0.012, 0.03, 0, 0.055, -0.07, P0.postD); [0x7ea0b4, blue, 0x4a4e58, 0x1c2236].forEach((c, k) => { const x = -0.18 + k * 0.12; h.tube([x, 0.098, 0.14], [x, 0.098, -0.12], 0.034, c, false, 7); h.add(new THREE.CircleGeometry(0.034, 7), x, 0.098, 0.141, dark(c, 1.25)); h.add(new THREE.CircleGeometry(0.013, 5), x, 0.098, 0.1425, foam); }); for (const [x, y] of [[0.165, 0.118], [0.195, 0.105], [0.18, 0.082]]) h.box(0.006, 0.006, 0.003, x, y, 0.143, 0xfff0c8, true); }
  // celle qui répare la mer, à l'aiguille ; le petit qui nage sur le sable, la mère qui le tire par le pied ; la poule sous la vague
  { const g = old(K, f, 0.2, -0.72, 0.3, P1.ochre, { bun: true, sit: true, y: 0.03, L: [-0.03, 0.065, 0.06], R: [0.03, 0.09, 0.05], work: { s: 1, amp: 0.4, freq: 1.4 } }); stone(g, 0, -0.012, -0.01, 0.038, P0.basaltL, 4430); facet(g, [[-0.09, 0.052, 0.02], [-0.11, 0.006, 0.13], [0.1, 0.006, 0.14], [0.08, 0.052, 0.02]], blue); facet(g, [[-0.03, 0.036, 0.065], [-0.02, 0.018, 0.11], [0.035, 0.022, 0.1], [0.02, 0.04, 0.055]], P0.tapa); }
  { const g = f.sub(-0.13, 0.84, 1.75, 0.74); g.box(0.055, 0.034, 0.08, 0, 0.012, 0, SKIN); g.box(0.058, 0.036, 0.034, 0, 0.012, -0.05, P1.ochre); g.box(0.032, 0.032, 0.032, 0, 0.034, 0.062, SKIN); g.box(0.035, 0.013, 0.035, 0, 0.062, 0.06, 0x2a221e); for (const s of [-1, 1]) { g.tube([s * 0.028, 0.03, 0.03], [s * 0.095, 0.01, 0.075], 0.011, SKIN, false, 4); g.tube([s * 0.014, 0.024, -0.065], [s * 0.03, s > 0 ? 0.075 : 0.012, -0.14], 0.012, SKIN, false, 4); } }
  folk(K, f, -0.3, 0.86, 1.5, P0.tapaBrown, { long: true, L: [-0.012, 0.075, 0.062], R: [0.018, 0.08, 0.06] }); hen(f, 0.12, 0.64, -1.2, 0xe8dcc8);
  // la calebasse, les pagaies, les torches, les arbres
  gourd(f, 0.4, -0.002, -0.82, 1.6); gourd(f, 0.46, -0.002, -0.76, 1.1, 0x9a6a34); torch(f, -0.9, 0, 0.78, 0.3); torch(f, 0.52, 0, 0.86, 0.3); torch(f, -0.02, 0, -0.52, 0.32); torch(f, -0.86, 0, -0.5, 0.3);
  cocotier(f, -0.82, -0.84, 0.78, 4441, { lean: 0.03, ry: 2.4, leaf, crown: 0.2 }); cocotier(f, 0.9, -0.5, 0.56, 4442, { lean: 0.04, ry: 0.4, leaf, crown: 0.19 }); fern(f, 0.3, -0.9, 0.08, 4443, leaf); fern(f, 0.92, -0.2, 0.07, 4444, leaf);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[-0.05, 0.2, 0.78]], P0.sand, 4401);
  { const n = 12, A: number[] = [], B: number[] = [], C: number[] = [], U: number[] = [], q = (i: number, z: number): V3 => { const x = X0 + ((X1 - X0) * i) / n; return [x, hgt(x, z), z]; }; for (let i = 0; i < n; i++) { const a = q(i, Z0), b = q(i + 1, Z0), c = q(i, Z1), d = q(i + 1, Z1), m = (a[1] + d[1]) / 2; (m > 0.215 ? C : m > 0.15 ? B : A).push(...a, ...c, ...b, ...b, ...c, ...d); U.push(...a, ...b, ...c, ...b, ...d, ...c); } soup(Q, A, 0, 0, 0, dark(blue, 0.85)); soup(Q, B, 0, 0, 0, dark(blue, 1.3)); soup(Q, C, 0, 0, 0, foam); soup(Q, U, 0, -0.004, 0, dark(blue, 0.5)); }
  for (const [x, z, , c, young] of hold) dot(Q, x, 0, z, cloth(1, c), young ? 0.11 : 0.15); { const g = Q.sub(-0.72, -0.44, 0.5); g.box(0.1, 0.24, 0.07, 0, 0, 0, P1.ochre); g.tube([0, 0.2, 0.02], [0.01, 0.66, 0.03], 0.01, P0.bamboo, false, 3); g.add(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 8).rotateX(PI / 2), 0.01, 0.72, 0.036, 0xf0b840, true); }
  { const g = up(Q.sub(-0.42, -0.72), 0); paepae(g, 0, 0, 0.78, 0.36, 0.05, 1, { far: true, top: P1.coralD }); g.box(0.5, 0.1, 0.2, 0, 0.05, 0, blue); palmRoof(g, 0, 0.31, 0, 0.4, 0.22, 0.2, { far: true }); }
  dot(Q, 0.82, 0, 0.68, P1.ochre, 0.1); Q.cone(0.08, 0.06, 5, 0.82, 0.14, 0.68, P0.sand); cocotier(up(Q, 0.18), 0.82, 0.68, 0.2, 4411, { lean: 0.05, crown: 0.1, leaf, far: true }); cocotier(Q, -0.84, -0.84, 0.78, 4441, { lean: 0.03, ry: 2.4, leaf, crown: 0.15, far: true });
  for (const [x, z] of [[-0.9, 0.78], [0.52, 0.86], [0, -0.5]]) { Q.tube([x, 0, z], [x, 0.3, z], 0.01, P0.bamboo, false, 3); Q.cone(0.018, 0.06, 3, x, 0.3, z, P0.fire, true); }
  farSign(Q);
}

/** Le grand hameçon de Māui, dessiné par les mâts : [place, hauteur] de chaque étoile, de la hampe à la pointe */
const HOOK: [number, number, number][] = [[0.44, 1.2, -0.3], [0.3, 0.94, -0.12], [0.2, 0.7, 0.1], [0.02, 0.5, 0.26], [-0.24, 0.42, 0.34], [-0.5, 0.56, 0.3], [-0.6, 0.84, 0.08]];
/**
 * Âge 2, le ciel vivant. À la maison du savoir, les élèves sont les étoiles : chacun en haut de son mât, sa lampe au poing, et
 * leurs places dessinent le grand hameçon. Une étoile s'est endormie, une autre a quitté son panier pour goûter, une autre file
 * le long d'une corde : l'étoile filante. L'oncle, drapé de blanc sur le faîte, fait la lune ; le soleil dort, ce n'est pas son heure
 */
function livingSky(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], thatch = [P0.thatch, 0xb08a58, 0xa89a6a][v], LASH = [P2.lashBlack, P2.lashRed, P2.lashBlack], GX = -0.42, GZ = -0.62;
  soil(f, [[0.12, 0.2, 0.66], [-0.45, 0.35, 0.36], [0.55, 0.62, 0.3]], P0.sand, 4501);
  // la maison du savoir : terrasse, poteaux gardiens, toit lié de noir et de rouge ; dedans, les cordes à nœuds et le tambour
  paepae(f, GX, GZ, 0.94, 0.56, 0.07, 4502, { top: P1.coralD }); { const g = up(f.sub(GX, GZ), 0.07);
    posts(g, 0, 0, 0, 0.42, 0.19, 0.24, { n: 3, c: P1.carved, t: 0.013, skip: (a, b) => b > 0.15 && Math.abs(a) < 0.16 }); palmRoof(g, 0, 0.23, 0, 0.42, 0.28, 0.26, { c: thatch, lash: LASH, segs: 6 }); tapaBand(g, 0, 0.205, 0.197, 0.42, 0.032, { kind: 'losanges' });
    for (const s of [-1, 1]) carvedPost(g, s * 0.13, 0, 0.225, 0.205, 0.018, { face: true }); g.plate(0.36, 0.004, 0.2, 0, 0.001, 0, P1.mat); g.shell('b', 0.42, 0.17, 0.012, 0, 0, -0.185, P1.carvedD); for (let k = 0; k < 6; k++) { const x = -0.17 + k * 0.05; g.tube([x, 0.165, -0.174], [x + 0.004, 0.05, -0.17], 0.0028, P0.sennit, false, 3); for (const y of [0.075, 0.105, 0.135]) g.box(0.009, 0.007, 0.007, x + 0.002, y + (k % 2) * 0.01, -0.172, k % 2 ? P2.lashRed : P0.sennit); }
    g.wall(0.044, 0.036, 0.1, 8, 0.16, 0, 0.04, P1.carved); g.add(new THREE.CircleGeometry(0.044, 8).rotateX(-PI / 2), 0.16, 0.1, 0.04, P0.tapa); cocoLamp(g, -0.05, 0.13, 0.12, 0.09); cocoLamp(g, 0.06, 0.13, 0.12, 0.09); }
  // la lune : l'oncle assis sur le faîte, tout en blanc, son grand disque de tapa ; un petit nuage lui passe devant
  { const y = 0.585, g = up(f.sub(GX + 0.04, GZ + 0.02, 0.45), y); folk(K, g, 0, 0, 0, 0xf6f2e6, { sit: true, y: 0.012, skirt: 0xf6f2e6, L: [-0.075, 0.16, 0.05], R: [0.075, 0.16, 0.05] }); g.box(0.09, 0.05, 0.05, 0, 0.02, 0, 0xf6f2e6); g.add(new THREE.CylinderGeometry(0.115, 0.115, 0.014, 14).rotateX(PI / 2), 0, 0.23, -0.012, 0xfff2cc, true); for (const [x, yy, r] of [[-0.055, 0.27, 0.017], [0.06, 0.285, 0.012], [0.07, 0.2, 0.015]]) g.add(new THREE.CircleGeometry(r, 7), x, yy, -0.0035, 0xe8d8a0, true); }

  // les étoiles : le mât, ses entailles, le panier, l'élève et sa lampe ; la corde qui dessine l'hameçon
  HOOK.forEach(([x, h, z], i) => {
    f.tube([x, 0, z], [x, h - 0.02, z], 0.0125, i % 2 ? P0.post : dark(P0.post, 0.86), false, 6); for (let k = 1; k * 0.13 < h - 0.06; k++) f.box(0.05, 0.007, 0.01, x, k * 0.13, z, P0.postD, false, 0, i + k * 1.57); lash(f, [x, h - 0.12, z], [x, h - 0.03, z], 0.6, 0.013);
    for (const a of [0.6, 2.7, 4.8]) stone(f, x + Math.cos(a) * 0.034, -0.005, z + Math.sin(a) * 0.034, 0.022, i % 2 ? P0.basalt : P0.basaltL, 4510 + i * 3 + Math.round(a));
    const g = up(f.sub(x, z, 0.62), h); g.cup(0.056, 0.036, 0.044, 8, 0, -0.03, 0, P1.mat); g.wall(0.059, 0.057, 0.011, 8, 0, 0.008, 0, P2.lashRed);
    if (i === 3) { star(g, 0.05, -0.05, 0.05, 0.03, 0, 0xd8c890, 0); return; } // l'étoile est partie goûter : sa petite lampe éteinte
    if (i === 4) { kid(K, g, 0, 0, 0.3, cloth(2, i), { sit: true, y: 0, L: [-0.03, 0.035, 0.05], R: [0.05, 0.02, 0.05] }); star(g, 0.055, -0.035, 0.066, 0.05, -0.3); return; } // celle-ci dort, la lampe pend
    const q = kid(K, g, 0, 0, i === 5 ? 1.2 : 0, cloth(2, i), { sit: true, y: 0.006, long: i % 2 === 0, L: i === 5 ? [-0.02, 0.09, 0.09] : [-0.035, 0.1, 0.05], R: [0.04, 0.21, 0.012] }); star(q, 0.042, 0.262, 0.016, i === 0 ? 0.088 : 0.074, 0, i % 2 ? 0xfff0c0 : GOLD);
    if (i === 5) q.tube([-0.03, 0.09, 0.05], [0.0, 0.05, 0.36], 0.0038, P0.bamboo, false, 3); // son voisin la secoue du bout d'un roseau
  });
  for (let i = 0; i + 1 < HOOK.length; i++) { const [a, h, b] = HOOK[i], [c, k, d] = HOOK[i + 1]; rope(f, [a, h - 0.05, b], [c, k - 0.05, d], 0.035, 0.0045, i % 2 ? P2.lashRed : P0.sennit); }
  // l'étoile filante : la corde, l'enfant pendu à sa poignée, sa traîne ; en bas la toile qui le reçoit
  { const A: V3 = [HOOK[0][0], 1.16, HOOK[0][2]], E: V3 = [0.72, 0.1, 0.84], q = (t: number): V3 => [A[0] + (E[0] - A[0]) * t, A[1] + (E[1] - A[1]) * t - Math.sin(t * PI) * 0.03, A[2] + (E[2] - A[2]) * t]; f.tube(A, q(0.5), 0.004, P0.sennit, false, 3); f.tube(q(0.5), E, 0.004, P0.sennit, false, 3); f.tube([E[0], 0, E[2]], [E[0], 0.16, E[2]], 0.014, P0.postD, false, 5);
    const m = q(0.5), pv = f.w(...m), S = f.on(K.sway(pv, [1, 0, -0.25], 0.22, 1.5), pv), g = up(S.sub(m[0], m[2], 0.24, 0.8), m[1] - 0.205); folk(still(K), g, 0, 0, 0, P2.lashRed, { L: [-0.02, 0.235, 0.0], R: [0.045, 0.16, 0.075], step: 0.05 }); g.tube([-0.045, 0.245, 0], [0.01, 0.245, 0], 0.007, P0.postD, false, 4); star(g, 0.05, 0.17, 0.115, 0.082, 0, 0xfff4b0);
    for (const [s, c, l] of [[-0.02, 0xfff0d0, 0.3], [0.0, GOLD, 0.38], [0.02, 0xf0a040, 0.27]]) facet(g, [[s - 0.012, 0.13, -0.02], [s + 0.012, 0.13, -0.02], [s * 2.4 + 0.006, 0.17 + l * 0.72, -l], [s * 2.4 - 0.006, 0.17 + l * 0.72, -l]], c, true, 'neon');
    for (const s of [-1, 1]) folk(K, f, 0.62 + s * 0.13, 0.66 - s * 0.06, s > 0 ? -1.15 : 2.0, cloth(2, s + 2), { step: 0.03, L: [-0.045, 0.11, 0.06], R: [0.045, 0.11, 0.06] }); facet(f, [[0.55, 0.11, 0.64], [0.6, 0.11, 0.76], [0.7, 0.11, 0.66], [0.65, 0.11, 0.55]].map(([a, b, c]): V3 => [a, b, c]), P0.tapa, true); }

  // dessous : la classe couchée sur sa natte, le nez en l'air ; le vieux maître et sa longue baguette ; un bras qui montre, un qui ronfle
  { const g = f.sub(0.2, 0.5, 0.2); g.plate(0.4, 0.008, 0.26, 0, 0, 0, P1.mat); g.plate(0.4, 0.0095, 0.02, 0, 0, 0.11, P2.lashRed); g.plate(0.4, 0.0095, 0.02, 0, 0, -0.11, P2.lashRed); for (let i = 0; i < 4; i++) { const h = g.sub(-0.145 + i * 0.097, 0.0, (i - 1.5) * 0.06, 0.86); h.box(0.056, 0.036, 0.075, 0, 0.009, -0.03, i % 2 ? SKIN : cloth(2, i)); h.box(0.058, 0.037, 0.04, 0, 0.009, 0.02, cloth(2, i + 1)); for (const s of [-1, 1]) h.box(0.02, 0.022, 0.07, s * 0.015, 0.009, 0.072, SKIN); h.box(0.033, 0.033, 0.034, 0, 0.022, -0.085, SKIN); h.box(0.036, 0.034, 0.014, 0, 0.022, -0.106, 0x2a221e); eyes(h.sub(0, 0), 0.0, 0.0); if (i === 1) { h.tube([0.032, 0.03, -0.05], [0.05, 0.13, -0.04], 0.0105, SKIN, false, 4); h.box(0.016, 0.022, 0.016, 0.05, 0.125, -0.04, SKIN); } else h.tube([0.032, 0.035, -0.055], [i === 3 ? 0.012 : 0.044, i === 3 ? 0.052 : 0.02, 0.0], 0.0105, SKIN, false, 4); } }
  { const g = old(K, f, -0.07, 0.6, 0.55, P1.nightBlue, { skirt: P0.tapa, beard: [HOAR, 0.055], L: [-0.045, 0.1, 0.04], R: [0.045, 0.2, 0.03] }); const b = g.w(0.045, 0.2, 0.03), a: V3 = [b[0] - f.x0, b[1] - f.base, b[2] - f.z0], e = HOOK[4]; f.tube(a, [a[0] + (e[0] - a[0]) * 0.86, a[1] + (e[1] - 0.02 - a[1]) * 0.86, a[2] + (e[2] + 0.06 - a[2]) * 0.86], 0.0045, P0.bamboo, false, 4); }
  // celle qui goûte, sa lampe posée à côté du four ; le soleil qui dort, son disque sur le ventre ; le chien qui hurle à la lune
  { const g = f.sub(-0.68, 0.62, 0.4); for (let k = 0; k < 8; k++) { const a = k * 0.785; stone(g, Math.cos(a) * 0.075, -0.004, Math.sin(a) * 0.075, 0.021, k % 2 ? P0.basalt : P0.basaltL, 4540 + k); } g.cone(0.028, 0.075, 5, 0, 0.012, 0, P0.fire, true); g.cone(0.018, 0.05, 4, 0.017, 0.012, 0.01, 0xffd08a, true); smokeAt(K, g, 0, 0.09, 0); for (const a of [0.4, 2.0]) { g.tube([Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075], [Math.cos(a) * 0.03, 0.085, Math.sin(a) * 0.03], 0.003, P0.bamboo, false, 3); fish(g, Math.cos(a) * 0.028, 0.09, Math.sin(a) * 0.028, a + 1.5, 0.8, 0xb07a3a); } kid(K, g, 0.14, 0.02, -1.4, P2.lashRed, { sit: true, y: 0.02, L: [-0.012, 0.09, 0.055], R: [0.016, 0.095, 0.055] }); fish(g, 0.09, 0.08, 0.025, 1.7, 0.7, 0xb07a3a); star(g, 0.17, 0.05, 0.11, 0.06, -1.0, 0xfff0c0, 0.4); }
  { const g = f.sub(-0.86, 0.12, 1.2); g.box(0.075, 0.055, 0.13, 0, 0.004, 0, SKIN); g.box(0.078, 0.057, 0.05, 0, 0.004, 0.07, P1.ochre); g.box(0.034, 0.034, 0.034, 0, 0.02, -0.085, SKIN); g.box(0.037, 0.035, 0.013, 0, 0.02, -0.107, 0x2a221e); for (const s of [-1, 1]) g.box(0.022, 0.024, 0.08, s * 0.02, 0.004, 0.13, SKIN); g.add(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 11), 0.004, 0.085, 0.012, 0xf0b840); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2, q = (r: number, t: number): V3 => [0.004 + Math.cos(a + t) * r, 0.085, 0.012 + Math.sin(a + t) * r]; facet(g, [q(0.077, 0.2), q(0.125, 0), q(0.077, -0.2)], k % 2 ? 0xf0b840 : 0xd87a2c, true); } for (const s of [-1, 1]) g.tube([s * 0.044, 0.045, -0.05], [s * 0.045, 0.094, 0.0], 0.0125, SKIN, false, 4); }
  { const g = f.sub(-0.02, -0.18, 2.6), c = 0xb08a5a; g.box(0.045, 0.045, 0.04, -0.012, 0.0, 0, c); limb(g, [-0.004, 0.03, 0], [0.026, 0.085, 0], 0.018, 0.013, c, 5); limb(g, [0.02, 0.082, 0], [0.042, 0.125, 0], 0.013, 0.006, c, 4); for (const s of [-1, 1]) { g.tube([0.024, 0.045, s * 0.012], [0.03, 0, s * 0.013], 0.006, dark(c, 0.8), false, 4); g.box(0.006, 0.014, 0.008, 0.012, 0.085, s * 0.012, dark(c, 0.7), false, 0.6); } g.tube([-0.03, 0.01, 0], [-0.07, 0.016, 0.016], 0.005, c, false, 3); }
  hen(f, 0.36, 0.02, 1.0); torch(f, -0.08, 0, -0.32, 0.3); torch(f, -0.8, 0, -0.28, 0.3); torch(f, 0.32, 0, 0.8, 0.26); cocotier(f, -0.86, -0.12, 0.62, 4551, { lean: 0.05, ry: 2.6, leaf, crown: 0.2 }); cocotier(f, 0.88, -0.38, 0.7, 4552, { lean: 0.04, ry: 0.3, leaf, crown: 0.2 }); fern(f, 0.3, -0.72, 0.08, 4553, leaf); fern(f, 0.92, 0.3, 0.08, 4554, leaf); frond(f, -0.34, 0.0, 0.88, 0.2, -0.4);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0.12, 0.2, 0.66]], P0.sand, 4501); paepae(Q, GX, GZ, 0.94, 0.56, 0.07, 1, { far: true, top: P1.coralD }); Q.box(0.6, 0.23, 0.3, GX, 0.07, GZ, P1.carvedD); palmRoof(Q, GX, 0.3, GZ, 0.42, 0.28, 0.26, { c: thatch, far: true }); { const g = up(Q.sub(GX + 0.04, GZ + 0.02, 0.45), 0.585); g.box(0.09, 0.14, 0.06, 0, 0, 0, 0xf6f2e6); g.add(new THREE.CylinderGeometry(0.12, 0.12, 0.014, 8).rotateX(PI / 2), 0, 0.23, -0.012, 0xfff2cc, true); }
  HOOK.forEach(([x, h, z], i) => { Q.tube([x, 0, z], [x, h, z], 0.014, P0.post, false, 4); Q.wall(0.056, 0.036, 0.044, 5, x, h - 0.03, z, P1.mat); if (i === 3) return; Q.shell('b', 0.05, 0.1, 0.045, x, h, z, cloth(2, i), false, 0, 0.62); Q.add(new THREE.OctahedronGeometry(0.056).scale(1, 1, 0.5), x + 0.02, h + (i === 4 ? -0.03 : 0.17), z + 0.03, GOLD, 'neon', 0, 0, 0.62); }); for (let i = 0; i + 1 < HOOK.length; i++) { const [a, h, b] = HOOK[i], [c, k, d] = HOOK[i + 1]; Q.tube([a, h - 0.05, b], [c, k - 0.05, d], 0.007, P0.sennit, false, 3); } Q.tube([HOOK[0][0], 1.16, HOOK[0][2]], [0.72, 0.1, 0.84], 0.006, P0.sennit, false, 3);
  Q.box(0.38, 0.045, 0.2, 0.2, 0, 0.5, P2.lashRed, false, 0, 0.2); dot(Q, -0.07, 0, 0.6, P1.nightBlue, 0.14, HOAR); dot(Q, 0.49, 0, 0.72, cloth(2, 1)); dot(Q, 0.75, 0, 0.6, cloth(2, 3)); Q.wall(0.09, 0.09, 0.09, 7, -0.86, 0, 0.12, 0xf0b840); Q.cone(0.03, 0.08, 4, -0.68, 0, 0.62, P0.fire, true); for (const [x, z] of [[-0.08, -0.32], [-0.8, -0.28], [0.32, 0.8]]) { Q.tube([x, 0, z], [x, 0.29, z], 0.01, P0.bamboo, false, 3); Q.cone(0.018, 0.06, 3, x, 0.28, z, P0.fire, true); } cocotier(Q, -0.84, -0.12, 0.62, 4551, { lean: 0.01, ry: 2.6, leaf, crown: 0.135, far: true }); cocotier(Q, 0.84, -0.38, 0.7, 4552, { lean: 0.01, ry: 0.3, leaf, crown: 0.135, far: true });
  farSign(Q);
}

/** Trait de craie le long de points [x, y] d'un tableau face à +z */
function chalk(f: Lean, pts: [number, number][], z: number, c = 0xf4f0e6, r = 0.0032) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [d, e] = pts[i + 1], L = Math.hypot(d - a, e - b) || 1, nx = (-(e - b) / L) * r, ny = ((d - a) / L) * r; facet(f, [[a - nx, b - ny, z], [d - nx, e - ny, z], [d + nx, e + ny, z], [a + nx, b + ny, z]], c); } }
/**
 * Âge 3, au tableau, les vieux. L'écriture est arrivée : ce sont les anciens qui vont en classe, les genoux aux oreilles derrière
 * des pupitres trop petits, et ils y sont insupportables. La maîtresse a sept ans, elle est montée sur des caisses. À la grille, les
 * petits-enfants attendent la sortie, le goûter à la main ; les autres se tordent de rire sur le toit
 */
function eldersClass(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintGreen, P3.paintBlue, P3.paintRust][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], SLATE = 0x26322f, HX = -0.22, HZ = -0.68, W = 1.34, FZ = HZ + 0.17;
  soil(f, [[-0.1, 0.06, 0.72], [0.4, 0.62, 0.42], [-0.5, 0.6, 0.36]], P0.sand, 4601);
  // l'école : le mur de chaux est tout entier un tableau, entre deux poteaux sculptés ; la frise, le toit de tôle, les fenêtres des bouts
  paepae(f, HX, HZ + 0.02, W + 0.14, 0.52, 0.05, 4602, { body: 0x8a857c, top: P1.coral, step: false }); { const g = up(f.sub(HX, HZ), 0.05);
    g.shell('bt', W, 0.42, 0.34, 0, 0, 0, P3.lime); g.shell('bf', W + 0.02, 0.04, 0.36, 0, 0, 0, P3.limeD); tinRoof(g, 0, 0.42, 0, W - 0.32, 0.245, 0.2, roof, { rust: 0.13 }); tapaBand(g, 0, 0.375, 0.174, W - 0.06, 0.034);
    g.plate(1.06, 0.3, 0.012, 0.0, 0.055, 0.17, SLATE); for (const y of [0.05, 0.352]) g.plate(1.12, 0.016, 0.026, 0, y, 0.17, P1.carved); for (const s of [-1, 1]) carvedPost(g, s * 0.55, 0, 0.2, 0.37, 0.016, { top: false }); g.box(0.9, 0.008, 0.03, 0, 0.044, 0.19, P1.carved); for (const [x, c] of [[-0.3, 0xf4f0e6], [-0.26, 0xe0705a], [0.2, 0xf2c84b]]) g.box(0.026, 0.008, 0.009, x, 0.052, 0.196, c, false, 0, 0.3); g.box(0.05, 0.024, 0.026, 0.3, 0.052, 0.192, 0xd8a860);
    for (const x of [-0.36, 0, 0.36]) { g.tube([x, 0.4, 0.17], [x, 0.395, 0.215], 0.004, BLACK, false, 3); g.box(0.026, 0.034, 0.026, x, 0.36, 0.215, P3.win, true); g.cone(0.024, 0.016, 4, x, 0.394, 0.215, BLACK); }
    for (const s of [-1, 1]) { const h = g.sub(s * (W / 2), 0, (s * PI) / 2); h.plate(0.12, 0.17, 0.008, 0, 0.12, 0.002, P3.win, true); for (const e of [-1, 1]) h.plate(0.05, 0.18, 0.012, e * 0.09, 0.115, 0.002, roof); h.plate(0.14, 0.012, 0.018, 0, 0.105, 0.002, P3.limeD); }
    { const h = g.sub(0, -0.17, PI); h.plate(0.13, 0.25, 0.014, 0.4, 0, 0.002, P1.carvedD); for (const x of [-0.42, -0.14, 0.14]) { h.plate(0.12, 0.17, 0.008, x, 0.12, 0.002, P3.win, true); for (const e of [-1, 1]) h.plate(0.05, 0.18, 0.012, x + e * 0.09, 0.115, 0.002, roof); } }
    // la leçon : a, e, i, o, u ; et tout ce que les élèves ont ajouté pendant que la maîtresse avait le dos tourné
    const z = 0.1835; neonWord(up(g, 0.225), 'AEIOU', -0.12, 0, z, 1.25, 0xf4f0e6, 0xf2d890, false); chalk(g, [[-0.4, 0.212], [0.17, 0.216]], z, 0xc8d0c8);
    chalk(g, [[-0.46, 0.1], [-0.42, 0.13], [-0.37, 0.135], [-0.33, 0.112], [-0.37, 0.088], [-0.42, 0.09], [-0.5, 0.135], [-0.5, 0.075], [-0.46, 0.1]], z, 0x9ac0d8); chalk(g, [[-0.2, 0.105], [-0.17, 0.085], [-0.05, 0.085], [-0.02, 0.105], [-0.2, 0.105]], z); chalk(g, [[-0.1, 0.105], [-0.13, 0.17], [-0.045, 0.165], [-0.1, 0.105]], z, 0xf2d890);
    chalk(g, [[0.33, 0.24], [0.28, 0.285], [0.29, 0.315], [0.315, 0.32], [0.33, 0.3], [0.345, 0.32], [0.37, 0.315], [0.38, 0.285], [0.33, 0.24]], z, 0xe88a78); // un cœur, et la maîtresse en bonhomme, avec de très grands yeux
    chalk(g, [[0.42, 0.075], [0.45, 0.11], [0.48, 0.075]], z); chalk(g, [[0.45, 0.11], [0.45, 0.155]], z); chalk(g, [[0.41, 0.15], [0.45, 0.14], [0.49, 0.165]], z); chalk(g, [[0.425, 0.16], [0.425, 0.205], [0.475, 0.205], [0.475, 0.16], [0.425, 0.16]], z); for (const s of [-1, 1]) g.plate(0.012, 0.012, 0.001, 0.45 + s * 0.012, 0.18, z, 0xf2d890); chalk(g, [[0.405, 0.2], [0.425, 0.205]], z); chalk(g, [[0.475, 0.205], [0.495, 0.2]], z);
    // les petits-enfants sur le toit : trois têtes derrière le faîte, un qui a glissé
    for (const [x, r] of [[-0.24, 0.3], [-0.12, 0.1], [0.3, 0.5]]) { const h = up(g.sub(x, 0.0, r + 0.3, 0.86), 0.7); h.box(0.055, 0.05, 0.035, 0, 0, -0.012, cloth(3, x * 20)); h.box(0.033, 0.034, 0.033, 0, 0.05, -0.008, SKIN); h.box(0.036, 0.013, 0.036, 0, 0.081, -0.008, 0x2a221e); h.box(0.018, 0.009, 0.003, 0, 0.056, 0.009, 0xfaf6ee); for (const s of [-1, 1]) h.tube([s * 0.03, 0.04, -0.005], [s * 0.05, 0.018, 0.035], 0.0105, SKIN, false, 4); }
    { const h = up(g.sub(0.02, 0.15, 0.2), 0.545); kid(K, h, 0, 0, 0, 0xe0b04a, { sit: true, y: 0.02, L: [-0.02, 0.06, 0.05], R: [0.07, 0.16, 0.0] }); } }

  // la maîtresse sur ses caisses, la baguette sur la lettre
  { const g = f.sub(0.28, FZ + 0.12, -0.15); g.box(0.12, 0.06, 0.1, 0, 0, 0, 0x9a7a52); g.box(0.1, 0.055, 0.085, 0.006, 0.06, 0, 0xb08a5a, false, 0, 0.2); for (const y of [0.012, 0.036]) g.plate(0.122, 0.006, 0.002, 0, y, 0.05, 0x7a5e3c); const h = kid(K, up(g, 0.115), 0, 0, 0, 0xd8483a, { long: true, skirt: 0xd8483a, hair: 0x2a221e, L: [-0.075, 0.2, -0.03], R: [0.052, 0.075, 0.02] }); for (const s of [-1, 1]) { h.box(0.016, 0.034, 0.014, s * 0.025, 0.145, -0.008, 0x2a221e); h.box(0.018, 0.009, 0.016, s * 0.025, 0.17, -0.008, P3.lime); } eyes(h, 0.15, 0.0165, 1.0); h.box(0.016, 0.005, 0.003, 0, 0.143, 0.0165, 0x7a3a2a); const b = h.w(-0.075, 0.2, -0.03); f.tube([b[0] - f.x0, b[1] - f.base, b[2] - f.z0], [HX + 0.1, 0.36, FZ + 0.03], 0.004, P0.bamboo, false, 4); }

  // les élèves : dix anciens, dix bêtises ; la moitié a tourné le dos au tableau
  const desk = (g: Lean, k: number) => { g.box(0.12, 0.01, 0.065, 0, 0.075, 0.1, [0xb08a5a, 0x9a7446][k % 2]); for (const s of [-1, 1]) g.box(0.008, 0.075, 0.05, s * 0.05, 0, 0.1, 0x6a4c30); g.box(0.06, 0.045, 0.05, 0, 0, 0, 0x7a5a3a); g.box(0.045, 0.004, 0.034, 0.01, 0.085, 0.1, SLATE, false, 0, 0.1); };
  const knees = (g: Lean, c: number, out = 0.038) => { for (const s of [-1, 1]) { g.tube([s * 0.018, 0.052, 0.01], [s * out, 0.118, 0.052], 0.0125, c, false, 4); g.tube([s * out, 0.118, 0.052], [s * out * 0.98, 0.0, 0.062], 0.0115, SKIN, false, 4); g.box(0.019, 0.012, 0.032, s * out * 0.98, 0, 0.072, SKIN); } };
  type Pupil = [number, number, number, FolkO & { bun?: boolean }, ((g: Lean) => void)?];
  const S = (L: V3, R: V3, o: FolkO & { bun?: boolean } = {}): FolkO & { bun?: boolean } => ({ sit: true, y: 0.045, skirt: undefined, L, R, ...o });
  const class3: Pupil[] = [
    [-0.72, -0.22, PI, S([-0.03, 0.09, 0.09], [0.012, 0.098, 0.085], { bun: true })], // la bonne élève
    [-0.42, -0.2, PI, S([-0.03, 0.09, 0.09], [0.045, 0.235, 0.01], { work: { s: 1, amp: 0.3, freq: 2.6, axis: [0, 0, 1] } })], // moi, moi, moi
    [-0.12, -0.2, 2.3, S([-0.03, 0.09, 0.09], [0.03, 0.1, 0.09])], // il copie sur la voisine
    [0.16, -0.18, PI, S([-0.045, 0.1, 0.075], [0.03, 0.09, 0.09], { bun: true }), (g) => g.box(0.06, 0.05, 0.004, -0.03, 0.09, 0.075, 0x8a4a3a, false, 0, -0.7)], // elle cache sa copie
    [-0.68, 0.1, 0.5, S([-0.035, 0.14, 0.09], [0.02, 0.15, 0.03]), (g) => { g.tube([-0.035, 0.13, 0.09], [-0.035, 0.155, 0.092], 0.004, P0.postD, false, 3); for (const s of [-1, 1]) { g.tube([-0.035, 0.155, 0.092], [-0.035 + s * 0.014, 0.178, 0.092], 0.003, P0.postD, false, 3); g.tube([-0.035 + s * 0.014, 0.178, 0.092], [0.02, 0.158, 0.036], 0.0016, 0x8a3a2a, false, 3); } }], // le lance-pierre
    [-0.36, 0.13, PI, S([-0.03, 0.092, 0.085], [0.03, 0.092, 0.085]), (g) => { for (const [x, y] of [[0.03, 0.2], [0.055, 0.225], [0.085, 0.255]]) g.box(0.014 + y * 0.03, 0.004, 0.003, x, y, 0.03, 0xfaf6ee, false, 0.0); }], // il dort sur son ardoise
    [0.02, 0.14, -0.35, S([-0.03, 0.09, 0.08], [0.034, 0.12, 0.075], { work: { s: 1, amp: 0.3, freq: 1.6 } }), (g) => { pig(g, -0.01, 0.086, 0.1, 0.3, 0x4a3c36, 0.7); }], // il est venu avec son cochon
    [0.3, 0.12, 0.62, S([-0.07, 0.1, 0.06], [0.02, 0.15, 0.045], { bun: true }), (g) => { g.box(0.03, 0.014, 0.016, 0.02, 0.152, 0.055, 0xd8a860); }], // elle goûte en cachette
  ];
  class3.forEach(([x, z, ry, o, more], k) => { const g = f.sub(x, z, ry); desk(f.sub(x, z, PI), k); const c = [P3.lime, P3.paintBlue, 0xd8786c, 0xe0b04a, P3.paintGreen][k % 5]; const q = old(K, g, 0, 0, 0, c, { ...o, legs: SKIN }); knees(q, [0x24466e, 0x5a4a3a, 0x7a3f22][k % 3], Math.abs(ry - PI) < 0.01 ? 0.044 : 0.04); more?.(q); });
  // les amoureux du fond, main dans la main sur le même banc ; celui qui est au coin ; la boulette en vol et sa cible
  { const g = f.sub(-0.28, 0.4, 0.3); g.box(0.22, 0.045, 0.05, 0, 0, 0, 0x7a5a3a); for (const s of [-1, 1]) { const q = old(K, g, s * 0.047, 0, -s * 0.3, s > 0 ? 0xd8786c : P3.paintBlue, { sit: true, y: 0.045, bun: s > 0, legs: SKIN, L: s > 0 ? [-0.03, 0.075, 0.05] : [-0.03, 0.08, 0.04], R: s > 0 ? [0.03, 0.08, 0.04] : [0.03, 0.075, 0.05] }); knees(q, 0x5a4a3a, 0.03); } for (const s of [-1, 1]) g.add(new THREE.OctahedronGeometry(0.014), s * 0.0085, 0.232, 0, 0xe0503a); g.add(new THREE.ConeGeometry(0.0185, 0.026, 4).rotateX(PI), 0, 0.217, 0, 0xe0503a); }
  { const g = old(K, f, HX + W / 2 + 0.05, FZ + 0.03, PI + 0.3, P3.paintGreen, { L: [-0.02, 0.187, -0.012], R: [0.02, 0.187, -0.012], step: 0.004 }); g.box(0.07, 0.012, 0.012, 0, 0.2, -0.01, SKIN); }
  for (const [x, y, z] of [[-0.5, 0.24, 0.3], [-0.36, 0.0, 0.02], [0.1, 0.0, -0.05], [-0.02, 0.0, 0.32], [-0.55, 0.0, -0.05]]) f.add(new THREE.OctahedronGeometry(0.011), x, y + 0.008, z, 0xfaf6ea, false, 0.4, 0, x * 9);

  // la sortie : le muret de chaux, son portail, les petits-enfants qui attendent, le goûter à la main
  for (const [a, b] of [[-0.94, 0.12], [0.56, 0.94]]) { const w = b - a, m = (a + b) / 2; f.box(w, 0.055, 0.03, m, 0, 0.84, P3.lime); f.box(w, 0.012, 0.042, m, 0.055, 0.84, P3.limeD); } for (const x of [0.12, 0.56]) { f.box(0.055, 0.16, 0.055, x, 0, 0.84, P3.lime); f.box(0.068, 0.014, 0.068, x, 0.16, 0.84, P3.limeD); f.cone(0.03, 0.03, 4, x, 0.174, 0.84, roof); } for (const s of [-1, 1]) { const g = f.sub(0.34 + s * 0.185, 0.835, s > 0 ? 2.2 : 0.95); for (let k = 0; k < 4; k++) g.box(0.007, 0.11, 0.007, 0.03 + k * 0.034 - 0.02, 0.01, 0, roof); for (const y of [0.03, 0.1]) g.box(0.13, 0.008, 0.008, 0.055, y, 0, roof); }
  [[0.2, 0.7, -2.5], [0.32, 0.68, PI], [0.44, 0.7, 2.7], [0.55, 0.64, 2.4]].forEach(([x, z, ry], k) => { const g = kid(K, f, x, z, ry, cloth(3, k + 1), { long: k % 2 === 0, L: k === 1 ? [-0.02, 0.12, 0.055] : [-0.035, 0.095, 0.05], R: k === 2 ? [0.045, 0.225, 0.01] : [0.02, 0.12, 0.055] }); if (k === 0) basket(g, 0, 0.055, 0.075, 0.035, 0xe0a030); if (k === 1) { g.box(0.034, 0.024, 0.03, 0, 0.115, 0.07, 0x8aa84a); g.box(0.036, 0.006, 0.01, 0, 0.128, 0.07, P0.sennit); } if (k === 3) half(g, 0.0, 0.112, 0.07, 1.2); });
  // le premier sorti : son cartable au dos, sa petite-fille lui mouche le nez
  { const g = old(K, f, 0.68, 0.36, 0.5, 0xe0b04a, { L: [-0.045, 0.085, 0.03], R: [0.045, 0.085, 0.03] }); g.box(0.06, 0.065, 0.03, 0, 0.075, -0.034, 0x8a5a34); g.box(0.062, 0.028, 0.034, 0, 0.115, -0.035, 0xa86e42); const h = kid(K, up(f, 0.055), 0.715, 0.435, 0.5 + PI, P3.paintBlue, { long: true, L: [-0.035, 0.09, 0.04], R: [0.012, 0.17, 0.062] }); h.box(0.03, 0.026, 0.008, 0.012, 0.168, 0.07, 0xfaf6ea); f.box(0.09, 0.055, 0.08, 0.715, 0, 0.44, 0x9a7a52, false, 0, 0.5); }
  // la cloche : un ancien se pend à la corde pour sortir plus tôt ; la lampe à gaz, les arbres, les savates, la poule
  { const g = f.sub(-0.88, 0.36, 0.35); for (const s of [-1, 1]) g.tube([s * 0.07, 0, 0], [s * 0.055, 0.44, 0], 0.011, P1.carved, false, 5); g.box(0.17, 0.018, 0.022, 0, 0.435, 0, P1.carvedD); facet(g, [[-0.11, 0.455, 0.06], [0.11, 0.455, 0.06], [0.08, 0.51, 0], [-0.08, 0.51, 0]], roof, true); facet(g, [[0.11, 0.455, -0.06], [-0.11, 0.455, -0.06], [-0.08, 0.51, 0], [0.08, 0.51, 0]], dark(roof, 0.86), true); const pv = g.w(0, 0.43, 0), T = g.on(K.sway(pv, [Math.sin(0.35), 0, Math.cos(0.35)], 0.42, 2.2), pv); T.wall(0.018, 0.034, 0.05, 8, 0, 0.365, 0, BRASS); T.wall(0.036, 0.04, 0.012, 8, 0, 0.355, 0, dark(BRASS, 0.8)); T.box(0.012, 0.02, 0.012, 0, 0.342, 0, 0x5a4a30); const q = old(K, g, 0.02, 0.055, PI, P3.lime, { L: [-0.012, 0.225, 0.02], R: [0.012, 0.245, 0.02], step: 0.03, y: 0.035 }); q.tube([0, 0.13, 0.024], [0.01, 0.34, 0.05], 0.0035, P0.sennit, false, 3); }
  gasLamp(f, 0.74, 0.7); gasLamp(f, -0.9, -0.3); cocotier(f, 0.88, -0.16, 0.7, 4651, { lean: 0.05, ry: 0.5, leaf, crown: 0.2 }); cocotier(f, -0.9, 0.74, 0.58, 4652, { lean: 0.03, ry: 2.6, leaf, crown: 0.17 }); hen(f, 0.5, 0.3, 2.4); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) f.box(0.014, 0.006, 0.034, 0.42 + i * 0.07 + s * 0.012, 0, -0.33 + (i % 2) * 0.012, [0x8a5a34, 0x24466e, 0xb0683a, 0x4f7a5a, 0x5a4a3a][i], false, 0, 0.1 * s); fern(f, 0.44, -0.92, 0.08, 4653, leaf); fern(f, 0.92, 0.5, 0.07, 4654, leaf); fern(f, -0.94, -0.92, 0.07, 4655, leaf);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[-0.1, 0.06, 0.72], [0.4, 0.62, 0.42]], P0.sand, 4601); paepae(Q, HX, HZ + 0.02, W + 0.14, 0.52, 0.05, 1, { far: true, top: P1.coral }); { const g = up(Q.sub(HX, HZ), 0.05); g.shell('bt', W, 0.42, 0.34, 0, 0, 0, P3.lime); g.plate(1.1, 0.31, 0.014, 0, 0.05, 0.17, SLATE); g.plate(W, 0.034, 0.008, 0, 0.375, 0.172, P0.tapaBrown); tinRoof(g, 0, 0.42, 0, W - 0.32, 0.245, 0.2, roof, { far: true }); for (let i = 0; i < 5; i++) g.plate(0.05, 0.09, 0.002, -0.345 + i * 0.1125, 0.23, 0.185, i % 2 ? 0xf2d890 : 0xf4f0e6); for (const s of [-1, 1]) g.sub(s * (W / 2), 0, (s * PI) / 2).plate(0.12, 0.17, 0.008, 0, 0.12, 0.002, P3.win, true); for (const x of [-0.42, -0.14, 0.14]) g.sub(0, -0.17, PI).plate(0.12, 0.17, 0.008, x, 0.12, 0.002, P3.win, true); for (const x of [-0.24, -0.12, 0.3]) dot(g, x, 0.56, -0.02, cloth(3, x * 20), 0.08); }
  class3.forEach(([x, z], k) => { dot(Q, x, 0, z, [P3.lime, P3.paintBlue, 0xd8786c, 0xe0b04a, P3.paintGreen][k % 5], 0.125, HOAR); Q.shell('b', 0.12, 0.08, 0.06, x, 0, z - 0.1, 0xa07c50); }); Q.box(0.12, 0.115, 0.1, 0.28, 0, FZ + 0.12, 0xa8824e); dot(up(Q, 0.115), 0.28, 0, FZ + 0.12, 0xd8483a, 0.11); dot(Q, -0.33, 0, 0.4, P3.paintBlue, 0.125, HOAR); dot(Q, -0.23, 0, 0.4, 0xd8786c, 0.125, HOAR);
  for (const [a, b] of [[-0.94, 0.12], [0.56, 0.94]]) Q.box(b - a, 0.065, 0.034, (a + b) / 2, 0, 0.84, P3.lime); for (const x of [0.12, 0.56]) Q.box(0.06, 0.18, 0.06, x, 0, 0.84, P3.lime); for (const [x, z, k] of [[0.2, 0.7, 1], [0.32, 0.68, 2], [0.44, 0.7, 3], [0.55, 0.64, 4]]) dot(Q, x, 0, z, cloth(3, k), 0.1); dot(Q, 0.68, 0, 0.36, 0xe0b04a, 0.14, HOAR);
  { const g = Q.sub(-0.88, 0.36, 0.35); g.box(0.15, 0.03, 0.05, 0, 0.44, 0, roof); for (const s of [-1, 1]) g.tube([s * 0.07, 0, 0], [s * 0.055, 0.44, 0], 0.012, P1.carved, false, 3); } for (const [x, z] of [[0.74, 0.7], [-0.9, -0.3]]) { Q.tube([x, 0, z], [x, 0.33, z], 0.012, BLACK, false, 3); Q.box(0.042, 0.06, 0.042, x, 0.33, z, 0xffd08a, true); } cocotier(Q, 0.84, -0.16, 0.7, 4651, { lean: 0.02, ry: 0.5, leaf, crown: 0.15, far: true });
  farSign(Q);
}

/**
 * Âge 4, la bibliothèque des anciens. Une étagère géante, et dans chaque case un grand-père ou une grand-mère : un ancien vaut tous
 * les livres, alors on les emprunte. Un étudiant descend l'échelle une grand-mère sur le dos, un autre rapporte la sienne en
 * retard, la bibliothécaire tamponne une main et réclame le silence ; en haut, personne ne l'écoute
 */
function elderLibrary(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), wood = [P4.glulam, 0xb98a5c, 0xd8b484][v], woodD = dark(wood, 0.76), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], lawn = 0x86b064, LITBACK = 0xd89a4c, NX = 5, NY = 3, CW = 0.285, CH = 0.3, SX = -0.23, SZ = -0.72, D = 0.27, Y0 = 0.05, FZ = SZ + D / 2, W = NX * CW, X0 = SX - W / 2, CUSH = [0xd8786c, P3.paintBlue, 0xe0a03a, P3.paintGreen, 0xb88ab0];
  // la pelouse, l'allée de béton clair, le socle
  soil(f, [[0.0, 0.18, 0.78], [0.42, 0.5, 0.5], [-0.42, 0.5, 0.44]], lawn, 4701); f.plate(1.56, 0.012, 0.3, SX + 0.03, 0, FZ + 0.13, P4.concrete); f.plate(0.26, 0.011, 0.98, 0.3, 0, 0.4, P4.concrete); f.shell('b', W + 0.08, Y0, D + 0.06, SX, 0, SZ, P4.concreteD);
  // l'étagère : montants, planches, fond éclairé de chaque case, l'étiquette au bord
  for (let i = 0; i <= NX; i++) f.shell('bt', 0.022, NY * CH, D, X0 + i * CW, Y0, SZ, i === 0 || i === NX ? woodD : wood); for (let j = 0; j <= NY; j++) f.shell(j ? '' : 'b', W + 0.022, 0.02, D + 0.012, SX, Y0 + j * CH - 0.01, SZ + 0.006, j % 2 ? woodD : wood); f.shell('bt', W, NY * CH, 0.014, SX, Y0, SZ - D / 2 + 0.007, dark(wood, 0.55));
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const x = X0 + (i + 0.5) * CW, y = Y0 + j * CH; f.plate(CW - 0.05, CH - 0.05, 0.004, x, y + 0.02, SZ - D / 2 + 0.014, LITBACK, true); f.plate(0.062, 0.016, 0.003, x, y - 0.007, FZ + 0.012, 0xfaf6ea); f.plate(0.03, 0.004, 0.001, x - 0.008, y - 0.001, FZ + 0.0155, P1.nightBlue); }
  { const y = Y0 + NY * CH; hullRoof(f, SX, y + 0.022, SZ + 0.02, W - 0.38, 0.235, 0.17, { edge: P4.concreteD }); for (const x of [-0.42, 0, 0.42]) { const q = (t: number): V3 => [SX + x, y + 0.03 + Math.sin(t * PI) * 0.18, SZ + 0.02 - Math.cos(t * PI) * 0.243]; for (let k = 0; k < 6; k++) f.tube(q(k / 6), q((k + 1) / 6), 0.0095, wood, false, 4); } }
  { const g = f.sub(SX, SZ - D / 2, PI); tapaBand(g, 0, 0.4, 0.004, W - 0.1, 0.2, { kind: 'losanges' }); g.plate(0.15, 0.24, 0.012, -0.5, Y0, 0.002, P4.glass, true); for (let k = 0; k < 7; k++) g.box(0.014, 0.9, 0.022, -0.66 + k * 0.22, Y0, 0.012, wood); }

  // les volumes : chacun sa case, son coussin et sa manie ; deux cases vides, un carton « emprunté »
  type Tome = [number, number, FolkO & { bun?: boolean }, ((g: Lean) => void)?, number?];
  const sit = (L: V3, R: V3, o: FolkO & { bun?: boolean } = {}): FolkO & { bun?: boolean } => ({ sit: true, y: 0.03, L, R, ...o }), tomes: Tome[] = [
    [0, 0, sit([-0.03, 0.08, 0.06], [0.03, 0.08, 0.06], { bun: true }), (g) => { facet(g, [[-0.05, 0.07, 0.05], [-0.085, 0.004, 0.1], [0.085, 0.004, 0.105], [0.05, 0.07, 0.05]], P1.mat); facet(g, [[-0.03, 0.045, 0.078], [-0.04, 0.02, 0.098], [0.04, 0.02, 0.1], [0.03, 0.045, 0.078]], P0.tapaBrown); }], // elle tresse
    [1, 0, sit([-0.02, 0.1, 0.05], [0.03, 0.09, 0.055], { beard: [HOAR, 0.055] }), (g) => { g.box(0.08, 0.055, 0.005, 0.002, 0.09, 0.066, 0xf2ead4); }], // il lit le journal
    [2, 0, sit([-0.05, 0.075, 0.03], [0.05, 0.075, 0.03])], // celui qui s'ennuie : personne ne l'emprunte
    [4, 0, sit([-0.026, 0.1, 0.05], [0.032, 0.085, 0.05], { bun: true, work: { s: 1, amp: 0.35, freq: 2.0 } }), (g) => { g.wall(0.024, 0.02, 0.03, 7, 0.0, 0.05, 0.075, 0x6a4a2a); }],
    [0, 1, sit([-0.035, 0.105, 0.05], [0.05, 0.19, 0.02], { beard: [HOAR, 0.045], work: { s: 1, amp: 0.3, freq: 1.3, axis: [0, 0, 1] } })], // le conteur, bras au ciel
    [1, 1, sit([-0.05, 0.14, 0.025], [0.03, 0.08, 0.05], { bun: true })], // elle tape au mur : moins fort
    [3, 1, sit([-0.045, 0.085, 0.045], [0.02, 0.08, 0.055]), (g) => { g.box(0.075, 0.022, 0.03, 0.0, 0.062, 0.06, 0xb8743a); g.tube([-0.035, 0.075, 0.062], [-0.105, 0.1, 0.06], 0.006, 0x8a5a34, false, 4); }], // le ukulélé
    [4, 1, sit([-0.03, 0.1, 0.06], [0.03, 0.1, 0.06], { bun: true }), (g) => { g.tube([0.0, 0.09, 0.085], [0.006, -0.36, 0.1], 0.0022, P0.sennit, false, 3); basket(g, 0.006, -0.4, 0.1, 0.03, 0xe0a030, 0xb08850); }], // elle descend des gâteaux au panier
    [0, 2, sit([-0.03, 0.09, 0.05], [0.03, 0.09, 0.05], { beard: [HOAR, 0.07] }), (g) => { g.box(0.03, 0.006, 0.012, 0, 0.13, 0.018, 0x3a3a44); }],
    [2, 2, sit([-0.03, 0.09, 0.055], [0.03, 0.09, 0.055], { bun: true }), (g) => { for (const s of [-1, 1]) g.tube([s * 0.03, 0.09, 0.055], [-s * 0.012, 0.112, 0.075], 0.0025, 0xc8ccd2, false, 3); facet(g, [[-0.022, 0.1, 0.068], [-0.026, -0.12, 0.096], [0.026, -0.12, 0.096], [0.022, 0.1, 0.068]], 0xd8483a, true); for (const y of [0.05, 0.0, -0.05]) facet(g, [[-0.0235, y, 0.0765 - y * 0.12], [-0.024, y - 0.02, 0.079 - y * 0.12], [0.024, y - 0.02, 0.079 - y * 0.12], [0.0235, y, 0.0765 - y * 0.12]], 0xfaf6ea); }], // l'écharpe pend jusqu'à l'étage d'en dessous
    [4, 2, sit([-0.03, 0.09, 0.055], [0.045, 0.12, 0.055]), (g) => { for (const [x, y, z, c] of [[0.05, 0.13, 0.06, 0xf4f2ec], [-0.07, 0.0, 0.06, 0xe8e0d0]]) { const b = up(g, y).sub(x, z, -0.6, 0.8); b.add(new THREE.OctahedronGeometry(0.018).scale(1.3, 0.9, 0.85), 0, 0.018, 0, c); b.add(new THREE.OctahedronGeometry(0.0115), 0.019, 0.034, 0, c); b.add(new THREE.ConeGeometry(0.005, 0.014, 3).rotateZ(-PI / 2), 0.034, 0.033, 0, 0xe8a030); } }],
  ];
  tomes.forEach(([i, j, o, more], k) => { const g = up(f.sub(X0 + (i + 0.5) * CW, SZ + 0.045), Y0 + j * CH + 0.01); g.box(0.15, 0.03, 0.13, 0, 0, -0.02, CUSH[k % 5]); const c = [P3.lime, 0xd8786c, P3.paintBlue, 0xe0a03a, P3.paintGreen][(k * 2 + 1) % 5], q = old(K, g, 0, 0, 0, c, { ...o, legs: 0x5a4a3a }); more?.(q); });
  // deux voisins qui jouent aux dames d'une case à l'autre… et celui qui dort en travers de la sienne
  { const g = up(f.sub(X0 + 1.5 * CW, SZ + 0.05), Y0 + 2 * CH + 0.01); g.box(0.22, 0.03, 0.1, 0, 0, 0, CUSH[1]); g.box(0.13, 0.042, 0.06, 0.01, 0.03, 0, 0xe0a03a); g.box(0.034, 0.034, 0.034, -0.075, 0.034, 0, SKIN); g.box(0.015, 0.038, 0.038, -0.093, 0.033, 0, HOAR); g.box(0.03, 0.012, 0.034, -0.058, 0.03, 0.008, HOAR); for (const s of [-1, 1]) g.box(0.06, 0.022, 0.022, 0.1, 0.03, s * 0.015, SKIN); for (const [x, y] of [[-0.05, 0.1], [-0.03, 0.125], [0.0, 0.155]]) g.box(0.012 + y * 0.05, 0.005, 0.004, x, y, 0.02, 0xfaf6ea); }
  for (const [i, j] of [[3, 0], [2, 1], [3, 2]]) { const g = up(f.sub(X0 + (i + 0.5) * CW, SZ + 0.045), Y0 + j * CH + 0.01); g.box(0.15, 0.03, 0.13, 0, 0, -0.02, CUSH[(i + j) % 5]); facet(g, [[-0.045, 0.03, 0.03], [0.045, 0.03, 0.03], [0.045, 0.085, 0.0], [-0.045, 0.085, 0.0]], 0xfaf6ea, true); chalk(up(g, 0.0).sub(0, 0), [[-0.02, 0.058], [-0.005, 0.045], [0.022, 0.072]], 0.0215, 0xd8483a, 0.004); }

  // l'échelle sur son rail, l'étudiant qui descend, la grand-mère sur le dos ; elle montre le chemin
  { const lx = X0 + 2.5 * CW, a: V3 = [lx, 0.012, FZ + 0.27], b: V3 = [lx, Y0 + 2.9 * CH, FZ + 0.03], at = (t: number): V3 => [lx, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; f.tube([X0, Y0 + 2.86 * CH, FZ + 0.025], [X0 + W, Y0 + 2.86 * CH, FZ + 0.025], 0.006, P4.steel, false, 4); for (const s of [-1, 1]) f.tube([lx + s * 0.042, a[1], a[2]], [lx + s * 0.038, b[1], b[2]], 0.0075, woodD, false, 4); for (let k = 1; k < 13; k++) { const q = at(k / 13); f.box(0.08, 0.008, 0.012, q[0], q[1], q[2], wood); }
    const q = at(0.4), g = up(f, q[1]); const h = folk(K, g, lx, q[2] + 0.03, PI, P3.paintBlue, { step: 0.02, L: [-0.036, 0.19, 0.03], R: [0.036, 0.17, 0.035] }); void h; old(still(K), up(f.sub(lx, q[2] + 0.085, PI), q[1] + 0.052), 0, 0, 0, 0xd8786c, { bun: true, sit: true, y: 0.02, legs: 0x5a4a3a, L: [-0.02, 0.105, 0.05], R: [0.09, 0.12, 0.05] }); }
  // le comptoir : la bibliothécaire, un doigt sur la bouche, tamponne ; la file, chacun son volume ; la grand-mère rendue en retard
  { const g = f.sub(0.62, -0.18, -0.35); g.box(0.36, 0.1, 0.11, 0, 0, 0, wood); g.box(0.39, 0.014, 0.135, 0, 0.1, 0, P4.concrete); tapaBand(g, 0, 0.03, 0.0565, 0.33, 0.04); const q = folk(K, g, -0.03, -0.1, 0, 0x5a3a6a, { long: true, hair: 0x2a221e, L: [-0.004, 0.155, 0.026], R: [0.04, 0.135, 0.09], work: { s: 1, amp: 0.3, freq: 1.8, tool: (h, w) => { h.box(0.016, 0.026, 0.016, w[0], w[1] - 0.026, w[2] + 0.004, 0x3a2a22); } } }); for (const s of [-1, 1]) q.box(0.013, 0.011, 0.003, s * 0.009, 0.156, 0.0175, 0x2a2a30); g.box(0.075, 0.055, 0.006, 0.12, 0.116, -0.02, P4.solar); g.plate(0.064, 0.042, 0.002, 0.12, 0.123, -0.016, 0xbfd4ea, true); g.box(0.03, 0.03, 0.03, -0.15, 0.114, 0.01, 0xd8483a);
    const e = old(K, g, 0.02, 0.105, PI, P3.lime, { L: [-0.02, 0.122, 0.055], R: [0.045, 0.08, 0.02] }); void e; folk(K, g, 0.09, 0.14, PI - 0.4, P3.paintGreen, { L: [-0.03, 0.09, 0.05], R: [0.045, 0.09, 0.01] }); }
  { const g = f.sub(0.54, 0.24, -2.75); g.box(0.09, 0.012, 0.15, 0, 0.034, 0.12, P4.steel); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 7).rotateZ(PI / 2), s * 0.036, 0.02, 0.17, BLACK); g.tube([s * 0.036, 0.04, 0.05], [s * 0.034, 0.17, 0.045], 0.005, P4.steel, false, 4); } g.box(0.075, 0.006, 0.006, 0, 0.17, 0.045, P4.steel); old(still(K), up(g, 0.045), 0, 0.105, 0, P3.paintGreen, { bun: true, sit: true, y: 0.025, legs: 0x5a4a3a, L: [-0.03, 0.075, 0.03], R: [0.035, 0.18, 0.05] }); folk(K, g, 0, -0.02, 0, 0xe0a03a, { step: 0.055, L: [-0.034, 0.165, 0.065], R: [0.034, 0.165, 0.065] }); for (const [x, y, z] of [[-0.045, 0.2, 0.02], [0.05, 0.205, 0.0]]) g.box(0.006, 0.013, 0.006, x, y, z, 0xa8d0e8, false, 0.4); }
  // la lecture : trois ronds sur la pelouse, un ancien au milieu ; les jumelles sortent de la photocopieuse
  const read = (x: number, z: number, n: number, a0: number, c: number, o: FolkO & { bun?: boolean }, more?: (g: Lean) => void) => { const g = f.sub(x, z, 0.6); g.cup(0.066, 0.07, 0.04, 9, 0, 0, 0, P4.glulamD); const q = old(K, g, 0, 0, 0, c, { sit: true, y: 0.04, legs: 0x5a4a3a, ...o }); more?.(q); for (let i = 0; i < n; i++) { const a = a0 + i * (4.1 / n), r = 0.17 + (i % 2) * 0.03; folk(K, g, Math.sin(a) * r, Math.cos(a) * r, a + PI, cloth(4, i + Math.round(x * 9)), { sit: true, y: 0.012, long: i % 2 === 0, legs: 0x3e4a5e, L: [-0.03, 0.05, 0.045], R: i === 1 ? [0.045, 0.19, 0.01] : [0.03, 0.05, 0.045] }); } };
  read(-0.55, 0.32, 5, -1.7, P1.nightBlue, { beard: [HOAR, 0.05], L: [-0.11, 0.15, 0.03], R: [0.11, 0.17, 0.03] }); read(0.02, 0.62, 4, -1.4, 0xd8786c, { bun: true, L: [-0.03, 0.08, 0.05], R: [0.03, 0.08, 0.05] }, (g) => { g.box(0.09, 0.05, 0.006, 0, 0.07, 0.06, 0xb88ab0); });
  { const g = f.sub(-0.68, -0.28, 0.5); g.box(0.17, 0.12, 0.12, 0, 0, 0, P4.concrete); g.box(0.18, 0.012, 0.13, 0, 0.12, 0, P4.concreteD); g.plate(0.15, 0.006, 0.1, 0, 0.128, 0, 0xc8f0d8, 'neon'); g.plate(0.05, 0.02, 0.004, 0.05, 0.085, 0.06, 0x7ade8a, true); g.box(0.06, 0.012, 0.09, -0.11, 0.05, 0, P4.steel); }
  for (const [x, z, y] of [[-0.68, -0.28, 0.132], [-0.86, -0.16, 0], [-0.78, -0.08, 0]]) old(K, up(f, y), x, z, 0.6, 0xe0a03a, y ? { bun: true, sit: true, y: 0.004, legs: 0x24466e, L: [-0.03, 0.08, 0.04], R: [0.04, 0.17, 0.04] } : { bun: true, L: [-0.04, 0.075, 0.02], R: [0.04, 0.17, 0.05] });

  // le jardin : lampadaires, cocotiers, le vélo d'un étudiant et son porte-bagages déjà pris, la poule
  lamp4(f, 0.93, 0.62, -1.2); lamp4(f, 0.46, 0.86, PI - 0.4); lamp4(f, -0.92, 0.64, 0.9); cocotier(f, 0.88, -0.48, 0.62, 4751, { lean: 0.03, ry: 0.6, leaf, crown: 0.18 }); cocotier(f, -0.88, 0.86, 0.5, 4752, { lean: 0.03, ry: 2.6, leaf, crown: 0.16 }); hen(f, 0.24, 0.3, -0.5, 0xe8dcc8); fern(f, 0.92, 0.1, 0.08, 4753, leaf); fern(f, -0.4, 0.88, 0.08, 4754, leaf);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0.0, 0.18, 0.78], [0.42, 0.5, 0.5], [-0.42, 0.5, 0.44]], lawn, 4701); Q.plate(0.26, 0.011, 0.98, 0.3, 0, 0.4, P4.concrete); Q.shell('b', W + 0.08, Y0, D + 0.06, SX, 0, SZ, P4.concreteD); Q.shell('bt', W, NY * CH, 0.014, SX, Y0, SZ - D / 2 + 0.007, dark(wood, 0.55)); for (let i = 0; i <= NX; i++) Q.shell('bt', 0.026, NY * CH, D, X0 + i * CW, Y0, SZ, wood); for (let j = 0; j <= NY; j++) Q.shell('', W + 0.022, 0.024, D + 0.012, SX, Y0 + j * CH - 0.012, SZ + 0.006, j % 2 ? woodD : wood);
  for (let j = 0; j < NY; j++) Q.plate(W - 0.04, CH - 0.05, 0.004, SX, Y0 + j * CH + 0.02, SZ - D / 2 + 0.016, LITBACK, true); hullRoof(Q, SX, Y0 + NY * CH + 0.01, SZ + 0.02, W - 0.38, 0.235, 0.17, { far: true }); Q.sub(SX, SZ - D / 2, PI).plate(W - 0.1, 0.2, 0.006, 0, 0.4, 0.004, P0.tapaBrown); tomes.forEach(([i, j], k) => dot(Q, X0 + (i + 0.5) * CW, Y0 + j * CH + 0.01, SZ + 0.05, [P3.lime, 0xd8786c, P3.paintBlue, 0xe0a03a, P3.paintGreen][(k * 2 + 1) % 5], 0.12, HOAR));
  { const lx = X0 + 2.5 * CW; for (const s of [-1, 1]) Q.tube([lx + s * 0.04, 0, FZ + 0.27], [lx + s * 0.04, Y0 + 2.9 * CH, FZ + 0.03], 0.009, woodD, false, 3); Q.shell('b', 0.07, 0.2, 0.1, lx, 0.38, FZ + 0.2, P3.paintBlue); Q.shell('b', 0.04, 0.05, 0.04, lx, 0.56, FZ + 0.23, HOAR); } Q.box(0.36, 0.114, 0.12, 0.62, 0, -0.18, wood, false, 0, -0.35); for (const [x, z, c, h] of [[0.62, -0.28, 0x5a3a6a, 0], [0.58, -0.07, P3.lime, 1], [0.54, 0.24, 0xe0a03a, 0], [0.5, 0.14, P3.paintGreen, 1], [-0.55, 0.32, P1.nightBlue, 1], [0.02, 0.62, 0xd8786c, 1], [-0.86, -0.16, 0xe0a03a, 1], [-0.78, -0.08, 0xe0a03a, 1], [-0.72, 0.36, P3.lime, 0], [-0.52, 0.14, P3.paintBlue, 0], [-0.16, 0.62, 0xd8786c, 0], [0.02, 0.44, P3.paintGreen, 0]]) dot(Q, x, 0, z, c, 0.13, h ? HOAR : 0x2a221e); Q.box(0.17, 0.13, 0.12, -0.68, 0, -0.28, P4.concrete, false, 0, 0.5);
  for (const [x, z] of [[0.93, 0.62], [0.46, 0.86], [-0.92, 0.64]]) { Q.tube([x, 0, z], [x, 0.36, z], 0.01, P4.glulam, false, 3); Q.box(0.05, 0.014, 0.05, x, 0.36, z, 0xffe2a8, true); } cocotier(Q, 0.84, -0.48, 0.62, 4751, { lean: 0.01, ry: 0.6, leaf, crown: 0.13, far: true });
  farSign(Q);
}

export const MODELS: MahinaMaquettes = { school: { size: 2, ages: { 0: oneChild, 1: drySea, 2: livingSky, 3: eldersClass, 4: elderLibrary, 5: starNet } } };
