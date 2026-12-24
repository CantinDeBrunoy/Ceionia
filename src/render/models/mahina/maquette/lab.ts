import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { P0, P1, P3, P5, cloth, dark } from '../kit';
import { basket, cocotier, facet, fern, gourd, hen, pod, smokeAt, soil, soup, tapaBand, tinRoof, up } from '../pieces';
import { BLACK, BRASS, NIGHT, gasLamp, half, kid, lamp5, still } from './frontForge';
import { pool } from './well';

/**
 * Le laboratoire des Mahina (1 × 1) façon maquette. L'âge 3 (lot 13c, 24 déc. 2026), le mouvement perpétuel, est plus bas.
 * L'âge 5 (lot 12f) : l'arbre à pain.
 * Le fruit de l'arbre à pain a goût de pain : les savants ont fait le reste du chemin. L'arbre donne des baguettes, des
 * croissants et des miches toutes chaudes, dans une grande coque de nacre ouverte, entre deux colonnes d'algues. On récolte à
 * l'échelle, on mesure la croûte, les oiseaux se servent ; le boulanger, assis sur son pétrin, a tout compris. La prochaine
 * expérience pousse déjà sous cloche : un petit arbre à fromage
 */
const PI = Math.PI, CRUST = 0xd89a4a, CRUSTD = 0xb87430, CRUMB = 0xf0d8a4;

/** Baguette pendue : le pain doré, ses entailles claires. 40 triangles */
function baguette(f: Lean, x: number, y: number, z: number, L: number, tilt = 0, ry = 0, r = 0.017) {
  const g = up(f, y).sub(x, z, ry), s = Math.sin(tilt), c = Math.cos(tilt), at = (t: number, o = 0): V3 => [s * t * L + c * o, -c * t * L + s * o, 0];
  g.tube(at(0.1), at(0.9), r, CRUST, false, 6); for (const [a, b] of [[0.1, 0], [0.9, 1]]) { const pos: number[] = []; for (let i = 0; i < 6; i++) { const q = (k: number): V3 => { const w = (k / 6) * PI * 2, o = Math.cos(w) * r, m = at(a, o); return [m[0], m[1], Math.sin(w) * r]; }; const e = at(b); pos.push(...e, ...q(i), ...q(i + 1), ...e, ...q(i + 1), ...q(i)); } soup(g, pos, 0, 0, 0, CRUSTD); }
  for (const t of [0.28, 0.5, 0.72]) { const m = at(t); g.add(new THREE.PlaneGeometry(0.011, 0.034).rotateZ(tilt + 0.7), m[0], m[1], r + 0.0012, CRUMB); g.add(new THREE.PlaneGeometry(0.011, 0.034).rotateZ(-tilt + 0.7).rotateY(PI), m[0], m[1], -r - 0.0012, CRUMB); }
}
/** Croissant : cinq bourrelets en arc */
function croissant(f: Lean, x: number, y: number, z: number, s: number, ry = 0) { const g = up(f, y).sub(x, z, ry, s); for (let k = -2; k <= 2; k++) { const a = k * 0.5; g.add(new THREE.OctahedronGeometry(0.021 - Math.abs(k) * 0.0045).scale(0.8, 1.1, 1), Math.sin(a) * 0.034, -0.02 + (1 - Math.cos(a)) * -0.034 - 0.004, 0, k % 2 ? CRUSTD : CRUST, false, a); } }
/** Miche ronde et sa croix */
function loaf(f: Lean, x: number, y: number, z: number, r: number) { f.ball(r, x, y - r * 0.8, z, CRUST, false, 1, 0.78, 1); f.box(r * 1.1, 0.003, r * 0.24, x, y - r * 0.08, z, CRUMB); f.box(r * 0.24, 0.003, r * 1.1, x, y - r * 0.075, z, CRUMB); }
/** Feuille d'arbre à pain : découpée en doigts, vue des deux côtés. 14 triangles */
function leafB(f: Lean, x: number, y: number, z: number, L: number, ry: number, drop: number, c: number) {
  const g = up(f, y).sub(x, z, ry), at = (u: number, w: number): V3 => [w * L, -drop * u * u * L + 0.0, u * L], A: number[] = [], P: [number, number][] = [[0, 0], [0.22, 0.2], [0.3, 0.09], [0.52, 0.27], [0.58, 0.1], [0.8, 0.17], [1, 0]];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < P.length; i++) { const a = at(P[i][0], 0), b = at(P[i][0], P[i][1] * s), d = at(P[i + 1][0], P[i + 1][1] * s), e = at(P[i + 1][0], 0); for (const t of [[a, b, d], [a, d, e]]) { if (t[0] === a && P[i][1] === 0 && t[1] === b) continue; A.push(...t[0], ...t[1], ...t[2], ...t[0], ...t[2], ...t[1]); } }
  soup(g, A, 0, 0, 0, c);
}
/** Oiseau posé : le corps, la queue, le bec ; il regarde vers +x tourné de `ry` */
function bird(f: Lean, x: number, y: number, z: number, ry: number, c: number) { const g = up(f, y).sub(x, z, ry); g.add(new THREE.OctahedronGeometry(0.018).scale(1.3, 0.9, 0.85), 0, 0.018, 0, c); g.add(new THREE.OctahedronGeometry(0.0115), 0.019, 0.034, 0, c); g.add(new THREE.ConeGeometry(0.005, 0.014, 3).rotateZ(-PI / 2), 0.034, 0.033, 0, 0xe8a030); facet(g, [[-0.018, 0.02, 0.006], [-0.018, 0.02, -0.006], [-0.05, 0.03, -0.009], [-0.05, 0.03, 0.009]], dark(c, 0.7), true); }
/** Moitié de coque ouverte, comme un bénitier : festonnée, nacrée dedans */
function valve(f: Lean, x: number, z: number, ry: number, R: number, H: number, lean: number, c: number, lit: number, n = 8, m = 4) {
  const g = f.sub(x, z, ry), at = (i: number, j: number, o = 0): V3 => { const t = j / m, a = (i / n - 0.5) * 2.5, r = R * (0.42 + 0.58 * Math.sin(t * PI * 0.5)) * (1 + (i % 2 ? 0.05 : -0.02) * t) + o; return [Math.sin(a) * r, t * H * (1 - 0.22 * Math.abs(i / n - 0.5) * 2) * (1 + (i % 2 ? 0.05 : 0) * t), -Math.cos(a) * r - lean * t * t]; }, A: number[] = [], B: number[] = [], I: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); I.push(...a, ...b, ...d, ...b, ...e, ...d); const p = at(i, j, 0.012), q = at(i + 1, j, 0.012), s = at(i, j + 1, 0.012), t = at(i + 1, j + 1, 0.012); (i % 2 ? A : B).push(...p, ...s, ...q, ...q, ...s, ...t); }
  soup(g, A, 0, 0, 0, c); soup(g, B, 0, 0, 0, dark(c, 0.9)); soup(g, I, 0, 0, 0, 0xf6e4e0); for (let i = 0; i < n; i++) g.tube(at(i, m, 0.006), at(i + 1, m, 0.006), 0.0065, lit, 'neon', 3);
}

function breadTree(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x4f8f3e, 0x3e7f4a, 0x6a963a][v], shell = P5.shell, X = -0.03, Z = -0.13;
  soil(f, [[0.02, 0.16, 0.33], [-0.22, 0.24, 0.2], [0.24, 0.1, 0.2]], 0xd6cec8, 2001);
  // la coque ouverte, son socle, le terreau
  pod(f, X, 0, Z, 0, [[0.27, 0], [0.265, 0.03], [0.2, 0.035]], P5.shellD, { segs: 7 }); pod(f, X, 0.012, Z, 0, [[0.272, 0], [0.27, 0.008]], P5.neon, { segs: 7, glow: 'neon' }); f.cyl(0.2, 0.2, 0.02, 12, X, 0.022, Z, 0x5a4634);
  valve(f, X - 0.02, Z + 0.03, 0.45, 0.27, 0.6, 0.1, shell, P5.neon); valve(f, X + 0.03, Z + 0.04, -2.05, 0.25, 0.2, 0.05, shell, P5.neon, 7, 2);
  // l'arbre : le tronc et ses maîtresses branches, le feuillage en doigts, un tuteur gradué
  const T: V3[] = [[X, 0.03, Z], [X + 0.012, 0.2, Z + 0.008], [X - 0.004, 0.4, Z]]; f.tube(T[0], T[1], 0.031, 0x8a7a62, false, 7); f.tube(T[1], T[2], 0.026, 0x9a886e, false, 7); for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.4; f.tube([X, 0.07, Z], [X + Math.sin(a) * 0.075, 0.03, Z + Math.cos(a) * 0.075], 0.011, 0x8a7a62, false, 4); }
  const tips: V3[] = []; for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.35, r = 0.19 + (k % 3) * 0.022, y = 0.6 + (k % 2) * 0.1, m: V3 = [X + Math.sin(a) * r * 0.55, y - 0.075, Z + Math.cos(a) * r * 0.55], e: V3 = [X + Math.sin(a) * r, y, Z + Math.cos(a) * r]; f.tube(T[2], m, 0.0145, 0x9a886e, false, 5); f.tube(m, e, 0.0095, 0x8a7a62, false, 4); tips.push(e); for (let i = 0; i < 4; i++) leafB(f, e[0], e[1] + 0.012 + i * 0.004, e[2], 0.15 + (i % 2) * 0.03, a + (i - 1.5) * 1.25, 0.32 + (i % 2) * 0.2, i % 2 ? leaf : dark(leaf, 0.82)); }
  f.tube(T[2], [X + 0.01, 0.78, Z], 0.015, 0x9a886e, false, 5); for (let i = 0; i < 6; i++) leafB(f, X + 0.01, 0.785 + (i % 2) * 0.012, Z, 0.18, i * 1.05, 0.3 + (i % 2) * 0.12, i % 2 ? dark(leaf, 1.12) : leaf);
  // les fruits : baguettes, croissants, miches, chacun à sa queue
  const hang = (k: number, dy: number): V3 => { const t = tips[k]; f.tube([t[0], t[1], t[2]], [t[0], t[1] - dy, t[2]], 0.0028, 0x5a7a3a, false, 3); return [t[0], t[1] - dy, t[2]]; };
  { const a = hang(0, 0.03); baguette(f, a[0], a[1], a[2], 0.19, 0.06, 0.5); const b = hang(1, 0.03); baguette(f, b[0], b[1], b[2], 0.18, -0.08, 0.8); const c = hang(6, 0.03); baguette(f, c[0], c[1], c[2], 0.19, 0.05, 0.2); const d = hang(3, 0.03); baguette(f, d[0], d[1], d[2], 0.17, 0.05, 2.4); const e = hang(2, 0.045); croissant(f, e[0], e[1], e[2], 1.35, 0.9); const g = hang(5, 0.04); loaf(f, g[0], g[1], g[2], 0.045); const h = hang(4, 0.04); croissant(f, h[0], h[1], h[2], 1.35, 2.6); f.tube([X + 0.09, 0.56, Z + 0.1], [X + 0.09, 0.5, Z + 0.1], 0.0028, 0x5a7a3a, false, 3); loaf(f, X + 0.09, 0.5, Z + 0.1, 0.038); }
  // les lampes qui dorent la croûte, une au-dessus de chaque fruit ; le cordon de lumière au pied de la coque
  for (const k of [0, 1, 3, 4, 5, 6]) { const t = tips[k]; f.add(new THREE.ConeGeometry(0.021, 0.018, 6, 1, true), t[0], t[1] - 0.012, t[2], P5.glulamD); f.add(new THREE.OctahedronGeometry(0.0135), t[0], t[1] - 0.022, t[2], 0xffc870, 'neon'); }
  for (let k = 0; k < 7; k++) { const a = PI + 0.45 - 0.9 + k * 0.3; f.box(0.026, 0.02, 0.012, X + Math.sin(a) * 0.185, 0.045, Z + Math.cos(a) * 0.185, 0xffd8a0, true, 0, a); }
  // derrière : la porte du laboratoire dans la coque, son hublot, la plaque
  { const a = PI + 0.45, g = f.sub(X + Math.sin(a) * 0.15, Z + Math.cos(a) * 0.15, a); g.box(0.1, 0.17, 0.11, 0, 0.03, 0, P5.shell); g.box(0.116, 0.012, 0.126, 0, 0.2, 0, P5.shellD); g.plate(0.064, 0.13, 0.004, 0, 0.036, 0.056, P5.glulam); g.add(new THREE.CircleGeometry(0.018, 8), 0, 0.128, 0.06, 0xffd8a0, true); g.box(0.1, 0.032, 0.05, 0, 0, 0.078, P5.shellD); g.plate(0.08, 0.01, 0.004, 0, 0.178, 0.056, P5.neon, 'neon'); }
  // la baguette que tire un oiseau, à bout de queue (la seule pièce qui bouge)
  { const a: V3 = [X + 0.2, 0.545, Z + 0.17], pv = f.w(...a), S = f.on(K.sway(pv, [0.6, 0, -0.6], 0.2, 1.5), pv); f.tube(tips[1], a, 0.004, 0x5a7a3a, false, 3); baguette(S, a[0], a[1], a[2], 0.17, 0.0, 0.7); bird(S, a[0] + 0.03, a[1] - 0.2, a[2] + 0.028, 2.6, 0xd8483a); }
  bird(f, X - 0.045, 0.784, Z + 0.03, 0.4, 0xe8b83a); bird(f, X + 0.07, 0.772, Z + 0.01, -0.7, 0x5a8ab0);

  // deux colonnes d'algues, leurs bulles, leurs tuyaux jusqu'aux racines
  for (const [x, z, h] of [[-0.4, -0.27, 0.46], [-0.41, -0.12, 0.36]]) { f.cyl(0.046, 0.05, 0.03, 9, x, 0, z, P5.shellD); f.wall(0.037, 0.037, h, 9, x, 0.03, z, 0x7ab85a, 'neon'); for (let k = 0; k < 4; k++) f.add(new THREE.OctahedronGeometry(0.007), x + 0.034, 0.08 + k * h * 0.22, z + 0.018 - (k % 2) * 0.03, 0xe0f4c0, 'neon'); f.wall(0.0385, 0.0385, 0.008, 9, x, 0.03 + h * 0.5, z, P5.shellD); f.cyl(0.042, 0.046, 0.02, 9, x, 0.03 + h, z, P5.shell); f.tube([x + 0.02, h + 0.05, z], [x + 0.1, h * 0.7, z + 0.02], 0.006, P5.shellD, false, 4); f.tube([x + 0.1, h * 0.7, z + 0.02], [x + 0.14, 0.04, z + 0.03], 0.006, P5.shellD, false, 4); }

  // les essais d'avant, rangés sur le bord du socle : le fruit vert, la boule, le petit pain, le croissant, chacun dans sa coupelle allumée
  for (let k = 0; k < 4; k++) { const a = 1.0 + k * 0.3, x = X + Math.sin(a) * 0.31, z = Z + Math.cos(a) * 0.31, g = f.sub(x, z, a); g.cyl(0.013, 0.02, 0.05, 6, 0, 0, 0, P5.shellD); g.cyl(0.033, 0.024, 0.01, 8, 0, 0.05, 0, P5.shell); g.wall(0.0335, 0.0335, 0.004, 8, 0, 0.053, 0, P5.neon, 'neon'); if (k === 0) g.add(new THREE.OctahedronGeometry(0.02), 0, 0.078, 0, 0x8ab84a); else if (k === 1) g.add(new THREE.OctahedronGeometry(0.021), 0, 0.076, 0, 0xb8a848); else if (k === 2) loaf(g, 0, 0.084, 0, 0.022); else croissant(g, 0, 0.088, 0, 0.8); }
  // la récolte : l'échelle, la savante aux ciseaux ; celle qui sonne la croûte, son écran
  { const a: V3 = [0.23, 0, 0.17], b: V3 = [0.13, 0.52, 0.0], at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, b[1] * t, a[2] + (b[2] - a[2]) * t], c = 0.86, s = 0.5; for (const q of [-1, 1]) f.tube([a[0] + q * 0.026 * c, 0, a[2] - q * 0.026 * s], [b[0] + q * 0.022 * c, b[1], b[2] - q * 0.022 * s], 0.0055, P5.glulam, false, 4); for (let i = 1; i < 9; i++) { const q = at(i / 9); f.box(0.05, 0.006, 0.007, q[0], q[1], q[2], P5.glulamD, false, 0, 0.53); } const q = at(0.42); folk(K, up(f, q[1]), q[0] + 0.012, q[2] + 0.022, PI + 0.55, 0xf6f4f0, { step: 0.018, long: true, L: [-0.034, 0.15, 0.045], R: [0.05, 0.215, 0.055], work: { s: 1, amp: 0.2, freq: 1.8, tool: (h, w) => { for (const e of [-1, 1]) h.tube([w[0], w[1], w[2]], [w[0] + e * 0.012, w[1] + 0.045, w[2] + 0.012], 0.0035, 0xb8bcc4, false, 3); } } }); }
  { const g = folk(K, f, 0.35, -0.08, -1.7, 0xf6f4f0, { L: [-0.03, 0.12, 0.055], R: [0.03, 0.135, 0.055] }); baguette(g, -0.08, 0.128, 0.06, 0.17, PI / 2 + 0.06, 0, 0.016); g.box(0.012, 0.012, 0.004, 0.018, 0.118, 0.02, P5.neon, 'neon'); g.box(0.042, 0.01, 0.006, 0, 0.158, 0.019, BLACK); }
  { const g = f.sub(0.41, -0.29, -0.7); g.box(0.12, 0.09, 0.055, 0, 0, 0, P5.shell); g.box(0.13, 0.01, 0.062, 0, 0.09, 0, P5.shellD); g.box(0.11, 0.075, 0.007, 0, 0.115, -0.005, NIGHT); g.tube([0, 0.1, -0.006], [0, 0.12, -0.006], 0.006, P5.shellD, false, 4); const y = 0.152; g.plate(0.06, 0.013, 0.002, 0, y - 0.006, 0.0005, 0xffc870, 'neon'); for (const x of [-0.018, 0, 0.018]) g.plate(0.004, 0.018, 0.002, x, y - 0.008, 0.002, NIGHT, false, 0.6); for (let i = 0; i < 4; i++) g.plate(0.012, 0.004 + i * 0.004, 0.002, -0.033 + i * 0.022, 0.121, 0.0005, 0x9ade7a, 'neon'); }

  // le boulanger, assis sur son pétrin retourné, sa toque de travers ; son panier plein que personne n'achète ; le petit qui lui tend un croissant
  { const g = f.sub(-0.24, 0.28, 0.55); g.box(0.15, 0.055, 0.08, 0, 0, 0, 0xa87a4a); g.box(0.165, 0.01, 0.092, 0, 0.055, 0, 0x8a6238); folk(K, g, 0, 0.004, 0, 0xfaf6ee, { sit: true, y: 0.065, legs: 0x5a6a8a, apron: 0xf0e6d4, beard: [0x3a2a22, 0.012, 0.026], L: [-0.019, 0.165, 0.028], R: [0.019, 0.165, 0.028] }); g.wall(0.021, 0.02, 0.022, 7, 0.004, 0.184, -0.002, 0xffffff); g.ball(0.031, 0.012, 0.215, -0.004, 0xffffff, false, 1, 0.62, 1); }
  { const g = f.sub(-0.4, 0.2, 0.4); basket(g, 0, 0, 0, 0.042, 0xc89a5e, 0xb08850); for (const [x, z, t] of [[-0.012, 0.008, 0.18], [0.012, -0.01, -0.12], [0.004, 0.014, 0.3]]) baguette(g, x + Math.sin(t) * 0.0, 0.15, z, 0.13, t, 0.5, 0.0125); g.box(0.05, 0.034, 0.004, 0.0, 0.012, 0.045, 0xfaf6ea); g.plate(0.03, 0.004, 0.001, 0, 0.026, 0.0475, 0xc83a2a, false, 0.35); }
  { const g = kid(K, f, -0.12, 0.38, -2.2, cloth(5, 1 + v), { L: [-0.03, 0.13, 0.07], R: [0.03, 0.13, 0.07] }); croissant(g, 0, 0.165, 0.085, 1.0, 0); }
  // celui qui a déjà la bouche pleine, les miettes et la poule ; la prochaine expérience sous cloche : l'arbre à fromage
  { const g = kid(still(K), f, 0.16, 0.39, 0.4, cloth(5, 3 + v), { long: true, L: [-0.02, 0.15, 0.04], R: [0.03, 0.14, 0.045] }); baguette(g, -0.05, 0.16, 0.05, 0.13, PI / 2 + 0.25, 0, 0.014); } hen(f, 0.05, 0.42, -0.5, 0xe8dcc8); for (const [x, z] of [[0.09, 0.44], [0.115, 0.425], [0.1, 0.4]]) f.box(0.008, 0.005, 0.008, x, 0, z, CRUMB); baguette(f, 0.02, 0.15, 0.24, 0.17, 0.22, 0.4); // celle qui est tombée, plantée dans le sol
  { const g = f.sub(0.36, 0.26, -0.4); g.cyl(0.062, 0.07, 0.06, 9, 0, 0, 0, P5.shell); g.wall(0.0635, 0.0635, 0.007, 9, 0, 0.044, 0, P5.neon, 'neon'); g.cyl(0.05, 0.05, 0.008, 9, 0, 0.06, 0, 0x5a4634); g.tube([0, 0.066, 0], [0.004, 0.13, 0], 0.006, 0x8a7a62, false, 4); for (let i = 0; i < 4; i++) leafB(g, 0.004, 0.135, 0, 0.05, i * 1.57 + 0.4, 0.3, leaf); for (const [x, z, r] of [[0.03, 0.022, 0.3], [-0.026, 0.026, -0.5]]) { const q = up(g, 0.088).sub(x, z, r); soup(q, [-0.015, 0, 0.012, 0.015, 0, 0.012, 0.015, 0.02, 0.012, -0.015, 0, 0.012, 0.015, 0.02, 0.012, -0.015, 0.02, 0.012, -0.015, 0.02, 0.012, 0.015, 0.02, 0.012, 0, 0.02, -0.016, -0.015, 0, 0.012, -0.015, 0.02, 0.012, 0, 0.02, -0.016, -0.015, 0, 0.012, 0, 0.02, -0.016, 0, 0, -0.016, 0.015, 0, 0.012, 0, 0, -0.016, 0, 0.02, -0.016, 0.015, 0, 0.012, 0, 0.02, -0.016, 0.015, 0.02, 0.012], 0, 0, 0, 0xf4cc50); q.plate(0.006, 0.006, 0.001, 0.004, 0.008, 0.0125, 0xc89a30); q.tube([0, 0.02, 0], [0, 0.036, 0], 0.002, 0x5a7a3a, false, 3); } for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + 0.3, at = (r: number, y: number, o = 0): V3 => [Math.sin(a + o) * r, y, Math.cos(a + o) * r]; g.tube(at(0.052, 0.066), at(0.052, 0.15), 0.0022, 0xe4eef4, false, 3); g.tube(at(0.052, 0.15), at(0.0, 0.195), 0.0022, 0xe4eef4, false, 3); } g.ball(0.009, 0, 0.2, 0, P5.neon2, 'neon'); }
  pool(f, -0.3, 0.004, -0.4, 0.045, 7); fern(f, 0.24, -0.42, 0.08, 2005, leaf); fern(f, -0.14, -0.44, 0.07, 2007, leaf); lamp5(f, 0.45, 0.44, 0.26); lamp5(f, -0.45, 0.4, 0.26);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0, 0.14, 0.38]], 0xd6cec8, 2001); Q.wall(0.26, 0.27, 0.035, 8, X, 0, Z, P5.shellD); Q.add(new THREE.CircleGeometry(0.26, 8).rotateX(-PI / 2), X, 0.035, Z, 0x5a4634);
  valve(Q, X - 0.02, Z + 0.03, 0.45, 0.27, 0.6, 0.1, shell, P5.neon, 4, 2); valve(Q, X + 0.03, Z + 0.04, -2.05, 0.25, 0.2, 0.05, shell, P5.neon, 3, 1); Q.tube([X, 0, Z], [X, 0.6, Z], 0.026, 0x9a886e, false, 4);
  pod(Q, X, 0, Z, 0, [[0.06, 0.55], [0.32, 0.56], [0.24, 0.74], [0, 0.84]], leaf, { segs: 3 }); pod(Q, X, 0, Z, 0.0, [[0.02, 0.6], [0.3, 0.54]], dark(leaf, 0.6), { segs: 3 }); for (const [k, L] of [[0, 0.2], [1, 0.2], [6, 0.2], [3, 0.18], [5, 0.1]]) { const t = tips[k]; Q.tube([t[0], t[1] - 0.03, t[2]], [t[0], t[1] - 0.03 - L, t[2]], 0.02, CRUST, false, 3); }
  for (const [x, z, h] of [[-0.4, -0.27, 0.46], [-0.41, -0.12, 0.36]]) { Q.wall(0.037, 0.037, h, 4, x, 0.03, z, 0x7ab85a, 'neon'); Q.box(0.07, 0.02, 0.07, x, h + 0.03, z, P5.shell); }
  for (const [x, z, y, h, c] of [[0.19, 0.12, 0.22, 0.18, 0xf6f4f0], [0.35, -0.08, 0, 0.19, 0xf6f4f0], [-0.24, 0.28, 0, 0.2, 0xfaf6ee], [-0.12, 0.38, 0, 0.14, cloth(5, 1 + v)], [0.16, 0.39, 0, 0.14, cloth(5, 3 + v)], [0.36, 0.26, 0, 0.17, P5.shell], [0.41, -0.29, 0, 0.18, P5.shellD]]) Q.shell('b', 0.06, h, 0.05, x, y, z, c); Q.tube([0.23, 0, 0.17], [0.13, 0.52, 0.0], 0.012, P5.glulam, false, 3);
}

// ---------- L'Âge des Comptoirs ----------

const HOAR = 0xf2eee4, SKINM = 0xa8744e;
/** Un ancien : `folk` coiffé de blanc, sa barbe (`mahinaLook` noircit tous les cheveux clairs) */
function elder(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO = {}): Lean { const t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07), g = folk(K, f, x, z, ry, c, { ...o, beard: o.beard ?? [HOAR, 0.036] }); g.shell('b', 0.0385, 0.017, 0.0385, 0, t + 0.099, 0, HOAR); g.shell('bf', 0.0385, 0.034, 0.01, 0, t + 0.068, -0.0155, HOAR); return g; }
/** Trait de craie de [x, y] en [x, y] sur un tableau face à +z */
function chalk(f: Lean, pts: [number, number][], z: number, c = 0xf4f0e6, r = 0.0026) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [d, e] = pts[i + 1], L = Math.hypot(d - a, e - b) || 1, nx = (-(e - b) / L) * r, ny = ((d - a) / L) * r; facet(f, [[a - nx, b - ny, z], [d - nx, e - ny, z], [d + nx, e + ny, z], [a + nx, b + ny, z]], c); } }
/**
 * La roue du mouvement perpétuel, dans le plan de l'axe z : bras courbes, une noix au bout de chacun, le cercle, le moyeu.
 * 300 triangles de près (`n` bras), 90 de loin
 */
function wheel(M: Lean, x: number, y: number, z: number, R: number, n: number, rim: number, arm: number, nut: number, far = false) {
  M.add(new THREE.TorusGeometry(R * 0.86, 0.0095, far ? 3 : 4, far ? 10 : 18), x, y, z, rim); M.add(new THREE.CylinderGeometry(0.036, 0.036, 0.05, far ? 5 : 8).rotateX(PI / 2), x, y, z, rim);
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2, q = (r: number, t: number): V3 => [x + Math.cos(a + t) * r, y + Math.sin(a + t) * r, z]; if (far) M.tube(q(0.03, 0), q(R * 0.9, 0.5), 0.011, arm, false, 3); else { M.tube(q(0.03, 0), q(R * 0.5, 0.1), 0.011, arm, false, 4); M.tube(q(R * 0.5, 0.1), q(R * 0.92, 0.52), 0.0095, arm, false, 4); } const m = q(R, 0.6); M.add(new THREE.OctahedronGeometry(far ? 0.036 : 0.033).scale(1, 1.15, 1), m[0], m[1], z, nut, false, a); }
}
/**
 * Âge 3, le mouvement perpétuel. Le savant présente sa roue : des noix au bout de bras courbes, et elle tourne toute seule, sans
 * vapeur ni charbon. La foule applaudit, un monsieur sort déjà sa bourse. Derrière le paravent, le grand-père pédale ; sur le
 * banc, le suivant s'échauffe. Un petit a tout vu
 */
function perpetual(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintBlue, P3.paintGreen, P3.paintRust][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], WX = 0.03, WY = 0.41, WZ = 0.06, RY = 0.32, R = 0.31;
  soil(f, [[0.04, 0.2, 0.36], [0.24, -0.2, 0.24], [-0.2, 0.22, 0.24]], P0.sand, 4801);
  // la maison du savant : la chaux, l'étage, les volets, la lanterne de verre au faîte et sa girouette
  { const g = f.sub(-0.17, -0.31), W = 0.5, D = 0.26, H1 = 0.37; g.shell('b', W + 0.05, 0.03, D + 0.06, 0, 0, 0, 0x8a857c); g.shell('b', W, H1, D, 0, 0.03, 0, P3.lime); g.shell('bt', W + 0.018, 0.02, D + 0.018, 0, 0.21, 0, P3.limeD); tinRoof(g, 0, 0.4, 0, W - 0.24, 0.17, 0.1, roof, { rust: 0.12, segs: 6 }); tapaBand(g, 0, 0.365, D / 2 + 0.003, W - 0.04, 0.026);
    const win = (h: Lean, x: number, y: number, w = 0.066) => { h.plate(w, 0.1, 0.006, x, y, 0.002, P3.win, true); for (const s of [-1, 1]) h.plate(0.026, 0.108, 0.01, x + s * (w / 2 + 0.015), y - 0.004, 0.002, roof); h.plate(w + 0.02, 0.01, 0.014, x, y - 0.012, 0.002, P3.limeD); h.box(0.005, 0.1, 0.003, x, y, 0.008, P3.lime); };
    { const h = g.sub(0, D / 2); for (const x of [-0.17, 0, 0.17]) win(h, x, 0.25); win(h, 0.16, 0.08); h.plate(0.085, 0.15, 0.012, 0.0, 0.03, 0.002, roof); h.box(0.008, 0.008, 0.006, 0.028, 0.1, 0.014, BRASS); h.box(0.12, 0.016, 0.05, 0, 0.012, 0.026, P3.limeD); }
    for (const s of [-1, 1]) { const h = g.sub(s * (W / 2), 0, (s * PI) / 2); win(h, 0, 0.25); win(h, 0, 0.08); } { const h = g.sub(0, -D / 2, PI); for (const x of [-0.14, 0.14]) win(h, x, 0.25); win(h, -0.14, 0.08); h.plate(0.08, 0.14, 0.01, 0.14, 0.03, 0.002, P1.carvedD); }
    g.wall(0.046, 0.05, 0.075, 8, -0.05, 0.485, 0, P3.win, true); for (let k = 0; k < 4; k++) { const a = k * (PI / 2) + 0.4; g.box(0.007, 0.076, 0.007, -0.05 + Math.cos(a) * 0.05, 0.485, Math.sin(a) * 0.05, P3.lime); } g.cone(0.062, 0.05, 8, -0.05, 0.56, 0, roof); g.tube([-0.05, 0.6, 0], [-0.05, 0.67, 0], 0.004, BLACK, false, 3); fishVane(g, -0.05, 0.665);
    g.box(0.045, 0.12, 0.045, 0.14, 0.44, -0.05, 0x9a5a42); g.box(0.056, 0.014, 0.056, 0.14, 0.56, -0.05, dark(0x9a5a42, 0.7)); smokeAt(K, g, 0.14, 0.58, -0.05); }

  // la roue et ses deux chevalets, la poulie qui dépasse derrière, là où personne ne regarde
  { const g = f.sub(WX, WZ, RY); for (const z of [-0.055, 0.055]) { for (const s of [-1, 1]) g.tube([s * 0.13, 0, z * 1.5], [s * 0.008, WY + 0.012, z], 0.013, P1.carved, false, 5); g.box(0.17, 0.014, 0.014, 0, 0.13, z * 1.33, P1.carvedD); g.box(0.045, 0.03, 0.022, 0, WY + 0.002, z, BRASS); } g.add(new THREE.CylinderGeometry(0.013, 0.013, 0.19, 6).rotateX(PI / 2), 0, WY, -0.01, 0x5a5e64); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 9).rotateX(PI / 2), 0, WY, -0.095, BRASS);
    const pv = g.w(0, WY, 0), M = g.on(K.turn(pv, [Math.sin(RY), 0, Math.cos(RY)], 0.09), pv); wheel(M, 0, WY, 0, R, 8, P1.carved, [P3.paintRust, P3.paintRust, P3.paintBlue][v], 0xe8a43a);
    for (let k = 0; k < 5; k++) { const x = -0.2 + k * 0.1; g.box(0.03, 0.02, 0.022, x, 0, 0.17, BRASS); g.box(0.022, 0.018, 0.012, x, 0.006, 0.156, 0xffd890, true); } }

  // derrière le paravent : le grand-père, sa selle, son pédalier et la courroie qui trahit tout
  { const PX = 0.36, PZ = -0.13, g = f.sub(PX, PZ, -0.94); g.tube([0, 0, -0.01], [0, 0.085, -0.01], 0.008, 0x5a5e64, false, 4); g.box(0.045, 0.012, 0.05, 0, 0.085, -0.006, 0x6a4028); g.box(0.09, 0.012, 0.018, 0, 0, -0.03, P1.carvedD); g.box(0.09, 0.012, 0.018, 0, 0, 0.08, P1.carvedD); g.box(0.014, 0.014, 0.12, 0, 0.004, 0.025, P1.carvedD); g.tube([0, 0.01, 0.075], [0, 0.165, 0.07], 0.007, 0x5a5e64, false, 4); g.tube([-0.045, 0.165, 0.066], [0.045, 0.165, 0.066], 0.006, BLACK, false, 4); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.01, 10).rotateZ(PI / 2), 0, 0.05, 0.035, BRASS);
    const q = elder(K, g, 0, 0, 0, P3.lime, { sit: true, y: 0.097, legs: SKINM, L: [-0.04, 0.17, 0.062], R: [0.04, 0.17, 0.062], beard: [HOAR, 0.05] }); for (const s of [-1, 1]) { g.tube([s * 0.02, 0.09, 0.03], [s * 0.022, s > 0 ? 0.105 : 0.075, 0.07], 0.0125, 0x3e4a5e, false, 4); g.tube([s * 0.022, s > 0 ? 0.105 : 0.075, 0.07], [s * 0.022, s > 0 ? 0.075 : 0.025, 0.045], 0.011, SKINM, false, 4); } q.box(0.04, 0.009, 0.04, 0, 0.185, 0, 0xd8483a); for (const [x, y, z] of [[-0.04, 0.24, 0.0], [0.042, 0.235, 0.012], [0.014, 0.26, -0.02], [-0.02, 0.255, 0.02]]) q.box(0.007, 0.014, 0.007, x, y, z, 0xb8dcf0, false, x * 9);
    const a = g.w(0, 0.05, 0.035), h = f.sub(WX, WZ, RY).w(0, WY, -0.095); for (const s of [-1, 1]) f.tube([a[0] - f.x0, a[1] + s * 0.034, a[2] - f.z0], [h[0] - f.x0, h[1] + s * 0.034, h[2] - f.z0], 0.0035, 0x4a3626, false, 3); }
  { const P: [number, number][] = [[0.19, 0.055], [0.265, 0.02], [0.335, 0.06], [0.41, 0.025], [0.48, 0.065]]; for (let i = 0; i < 4; i++) { const [a, b] = P[i], [c, d] = P[i + 1], L = Math.hypot(c - a, d - b), g = f.sub((a + c) / 2, (b + d) / 2, -Math.atan2(d - b, c - a)); g.box(L, 0.165, 0.007, 0, 0.012, 0, P0.tapa); for (const y of [0.012, 0.165]) g.box(L + 0.006, 0.013, 0.012, 0, y, 0, P1.carved); g.box(0.012, 0.19, 0.012, -L / 2, 0, 0, P1.carved); g.plate(L * 0.5, 0.07, 0.002, 0, 0.06, 0.004, [P0.tapaBrown, P1.ochre][i % 2]); } f.box(0.012, 0.19, 0.012, 0.48, 0, 0.065, P1.carved); }
  // le petit qui a tout vu, plié de rire ; la grand-mère et son eau de coco ; la relève s'échauffe sur le banc
  kid(K, f, 0.165, -0.1, 1.75, cloth(3, 3 + v), { L: [-0.004, 0.15, 0.022], R: [0.03, 0.13, 0.085], step: 0.012 });
  { const g = folk(K, f, 0.46, -0.26, -0.75, 0xd8786c, { long: true, L: [-0.02, 0.13, 0.066], R: [0.03, 0.13, 0.064] }); gourd(g, 0, 0.128, 0.07, 0.8); }
  { const g = f.sub(0.33, -0.4, 0.5); g.box(0.2, 0.012, 0.055, 0, 0.042, 0, 0x9a7446); for (const s of [-1, 1]) g.box(0.014, 0.042, 0.045, s * 0.08, 0, 0, P1.carvedD); const q = elder(K, g, 0.035, 0, 0, 0xe0a03a, { sit: true, y: 0.054, L: [-0.07, 0.2, 0], R: [0.075, 0.19, 0.0] }); q.box(0.012, 0.07, 0.052, -0.022, 0.08, 0, 0xfaf6ee); q.box(0.012, 0.07, 0.052, 0.022, 0.08, 0, 0xfaf6ee); half(g, -0.06, 0.054, 0, 1.0); }

  // devant : le savant sur sa caisse, qui salue ; son tableau, où la roue n'a pas de pédalier
  { const g = f.sub(-0.25, 0.2, 0.55); g.box(0.12, 0.05, 0.1, 0, 0, 0, 0xa8824e); g.plate(0.122, 0.007, 0.002, 0, 0.02, 0.05, 0x7a5e3c); const q = folk(K, up(g, 0.05), 0, 0, 0, 0xfaf6ee, { skirt: 0xfaf6ee, L: [-0.085, 0.13, 0.03], R: [0.085, 0.19, 0.0], work: { s: 1, amp: 0.25, freq: 1.2, axis: [0, 0, 1] } }); for (const s of [-1, 1]) { q.box(0.013, 0.012, 0.003, s * 0.0095, 0.158, 0.0175, 0xbfe0ea); q.box(0.013, 0.016, 0.02, s * 0.022, 0.172, -0.002, 0x2a221e); } q.box(0.022, 0.012, 0.004, 0, 0.128, 0.022, 0xd8483a); q.cup(0.021, 0.02, 0.036, 7, -0.085, 0.108, 0.035, 0x2a2a30); q.cyl(0.032, 0.032, 0.005, 8, -0.085, 0.144, 0.035, 0x2a2a30); }
  { const g = f.sub(-0.4, 0.06, 0.6); for (const s of [-1, 1]) g.tube([s * 0.07, 0, 0.02], [s * 0.045, 0.23, -0.005], 0.006, P1.carved, false, 4); g.tube([0, 0, -0.07], [0, 0.22, -0.01], 0.006, P1.carved, false, 4); g.box(0.15, 0.125, 0.008, 0, 0.08, 0.012, 0x26322f); g.box(0.16, 0.008, 0.02, 0, 0.074, 0.014, P1.carved); const c = Array.from({ length: 11 }, (_, k): [number, number] => [Math.cos(k * 0.628) * 0.042 - 0.012, 0.145 + Math.sin(k * 0.628) * 0.042]); chalk(g, c, 0.0175); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; chalk(g, [[-0.012, 0.145], [-0.012 + Math.cos(a + 0.5) * 0.036, 0.145 + Math.sin(a + 0.5) * 0.036]], 0.0175, 0xf2d890); } chalk(g, [[0.045, 0.12], [0.06, 0.145], [0.045, 0.172], [0.036, 0.166]], 0.0175, 0xe88a78); chalk(g, [[0.045, 0.172], [0.05, 0.16]], 0.0175, 0xe88a78); }
  // la foule en demi-cercle : on applaudit, on siffle, on porte un enfant, un monsieur sort sa bourse
  const crowd: [number, number, number, FolkO][] = [
    [-0.12, 0.4, 0.1, { L: [-0.01, 0.13, 0.06], R: [0.014, 0.135, 0.06], work: { s: 1, amp: 0.5, freq: 3.2, axis: [0, 1, 0] } }],
    [0.0, 0.43, -0.1, { long: true, L: [-0.045, 0.215, 0.01], R: [0.045, 0.21, 0.01], step: 0.012 }],
    [0.24, 0.42, -0.5, { L: [-0.012, 0.135, 0.06], R: [0.012, 0.14, 0.06], work: { s: 1, amp: 0.5, freq: 2.8, phase: 1, axis: [0, 1, 0] } }],
    [0.36, 0.34, -0.8, { long: true, L: [-0.012, 0.14, 0.05], R: [0.03, 0.09, 0.03] }],
    [0.42, 0.2, -1.1, { L: [-0.045, 0.21, 0.01], R: [0.045, 0.215, 0.01] }],
  ];
  crowd.forEach(([x, z, ry, o], k) => folk(K, f, x, z, ry + PI, cloth(3, k + v), o));
  kid(K, up(f, 0.12), 0.24, 0.405, -0.5 + PI, cloth(3, 4 + v), { sit: true, y: 0.045, L: [-0.05, 0.12, 0.01], R: [0.05, 0.13, 0.01] });
  { const g = folk(K, f, 0.12, 0.33, PI + 0.1, 0x3a3e4a, { skirt: 0x3a3e4a, L: [-0.035, 0.12, 0.06], R: [0.045, 0.17, 0.05] }); g.cup(0.0215, 0.0195, 0.048, 7, 0, 0.178, 0, 0x22222a); g.cyl(0.034, 0.034, 0.005, 8, 0, 0.176, 0, 0x22222a); g.cup(0.02, 0.012, 0.026, 6, -0.035, 0.112, 0.064, 0x8a5a34); g.add(new THREE.CylinderGeometry(0.012, 0.012, 0.005, 7).rotateX(PI / 2), 0.045, 0.19, 0.055, 0xf0c040, true); }
  kid(K, f, -0.02, 0.31, PI, P1.ochre, { L: [-0.045, 0.2, 0.0], R: [0.02, 0.17, 0.06] });
  // le photographe, la tête sous son drap
  { const g = f.sub(-0.28, 0.42, 2.45), o = 0.09; for (const a of [0.5, 2.6, 4.7]) g.tube([0, 0.12, o], [Math.sin(a) * 0.045, 0, o + Math.cos(a) * 0.045], 0.004, P1.carved, false, 3); g.box(0.05, 0.05, 0.045, 0, 0.12, o, 0x8a5a34); g.add(new THREE.CylinderGeometry(0.014, 0.017, 0.028, 7).rotateX(PI / 2), 0, 0.146, o + 0.034, BRASS); g.shell('b', 0.06, 0.05, 0.075, 0, 0.128, 0.035, 0x22222a); folk(K, g, 0, 0, 0, P3.limeD, { L: [-0.035, 0.115, 0.08], R: [0.06, 0.21, 0.05], step: 0.02 }); g.box(0.05, 0.01, 0.02, 0.06, 0.215, 0.05, BRASS); g.cone(0.018, 0.035, 5, 0.06, 0.225, 0.05, 0xfff2c8, true); }
  // les essais d'avant, cassés, contre le mur ; les noix de rechange, les lampes, l'arbre, la poule
  { const g = f.sub(-0.45, -0.12, 0.9); g.add(new THREE.TorusGeometry(0.06, 0.007, 3, 9, 4.6).rotateX(-0.35), 0, 0.062, 0, P1.carved); for (const a of [0.5, 2.2, 3.6]) g.tube([0, 0.062, 0], [Math.cos(a) * 0.055, 0.062 + Math.sin(a) * 0.052, -Math.sin(a) * 0.018], 0.005, P3.lime, false, 3); g.tube([0.04, 0.004, 0.05], [0.09, 0.004, 0.02], 0.005, P3.lime, false, 3); }
  basket(f, -0.38, 0, 0.32, 0.04, 0xe8a43a); gasLamp(f, -0.45, 0.45, 0.3); gasLamp(f, 0.47, -0.45, 0.28); cocotier(f, -0.44, -0.05, 0.6, 4851, { lean: 0.03, ry: 2.8, leaf, crown: 0.15 }); fern(f, 0.12, -0.44, 0.055, 4852, leaf); fern(f, -0.46, 0.24, 0.05, 4853, leaf); fern(f, 0.47, 0.06, 0.05, 4854, leaf);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0.04, 0.2, 0.36], [0.24, -0.2, 0.22]], P0.sand, 4801);
  { const g = Q.sub(-0.17, -0.31); g.shell('b', 0.5, 0.4, 0.26, 0, 0, 0, P3.lime); tinRoof(g, 0, 0.4, 0, 0.26, 0.17, 0.1, roof, { far: true }); g.wall(0.048, 0.05, 0.075, 5, -0.05, 0.485, 0, P3.win, true); g.cone(0.062, 0.05, 5, -0.05, 0.56, 0, roof); g.box(0.045, 0.12, 0.045, 0.14, 0.44, -0.05, 0x9a5a42); for (const x of [-0.17, 0, 0.17]) g.plate(0.07, 0.1, 0.006, x, 0.25, 0.132, P3.win, true); g.plate(0.07, 0.1, 0.006, 0.16, 0.08, 0.132, P3.win, true); g.plate(0.085, 0.18, 0.006, 0, 0, 0.132, roof); for (const s of [-1, 1]) for (const y of [0.08, 0.25]) g.sub(s * 0.25, 0, (s * PI) / 2).plate(0.07, 0.1, 0.006, 0, y, 0.002, P3.win, true); }
  { const g = Q.sub(WX, WZ, RY); for (const z of [-0.055, 0.055]) for (const s of [-1, 1]) g.tube([s * 0.13, 0, z * 1.5], [s * 0.008, WY, z], 0.014, P1.carved, false, 3); } Q.box(0.3, 0.17, 0.02, 0.335, 0, 0.045, P0.tapa); Q.sub(WX, WZ, RY).box(0.42, 0.018, 0.012, 0, 0.004, 0.16, 0xffd890, true);
  for (const [x, z, c, h] of [[0.36, -0.13, P3.lime, 0.18], [0.46, -0.26, 0xd8786c, 0.14], [0.35, -0.4, 0xe0a03a, 0.13], [-0.25, 0.2, 0xfaf6ee, 0.19], [-0.12, 0.4, cloth(3, v), 0.14], [0, 0.43, cloth(3, 1 + v), 0.14], [0.24, 0.42, cloth(3, 2 + v), 0.2], [0.36, 0.34, cloth(3, 3 + v), 0.14], [0.42, 0.2, cloth(3, 4 + v), 0.14], [0.12, 0.33, 0x3a3e4a, 0.17], [-0.28, 0.42, P3.limeD, 0.14]] as [number, number, number, number][]) { Q.shell('b', 0.055, h, 0.042, x, 0, z, c); Q.shell('b', 0.036, 0.036, 0.036, x, h, z, x === 0.36 && z < 0 || x === 0.35 ? HOAR : 0x2a221e); }
  Q.box(0.15, 0.125, 0.012, -0.4, 0.08, 0.06, 0x26322f, false, 0, 0.6); for (const [x, z] of [[-0.45, 0.45], [0.47, -0.45]]) { Q.tube([x, 0, z], [x, 0.31, z], 0.011, BLACK, false, 3); Q.box(0.042, 0.05, 0.042, x, 0.31, z, 0xffd08a, true); } cocotier(Q, -0.41, -0.05, 0.6, 4851, { lean: 0.01, ry: 2.8, leaf, crown: 0.09, far: true });
}
/** Girouette : un poisson de laiton */
function fishVane(g: Lean, x: number, y: number) { g.add(new THREE.OctahedronGeometry(0.02).scale(1.8, 0.8, 0.3), x, y + 0.012, 0, BRASS); facet(g, [[x - 0.03, y + 0.012, 0], [x - 0.058, y + 0.03, 0], [x - 0.052, y + 0.012, 0], [x - 0.058, y - 0.006, 0]], BRASS, true); }

export const MODELS: MahinaMaquettes = { lab: { size: 1, ages: { 3: perpetual, 5: breadTree } } };
