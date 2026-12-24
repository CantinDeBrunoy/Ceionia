import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { P0, P1, P5, cloth, dark } from '../kit';
import { canoeHull, cocotier, facet, fern, frond, hen, pig, soil, soup, starRing, up } from '../pieces';
import { BLACK, NIGHT, kid, lamp5, still } from './frontForge';

/**
 * L'école des Mahina (2 × 2) façon maquette (lot 12f, 24 déc. 2026), âge 5 : le filet d'étoiles.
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

export const MODELS: MahinaMaquettes = { school: { size: 2, ages: { 5: starNet } } };
