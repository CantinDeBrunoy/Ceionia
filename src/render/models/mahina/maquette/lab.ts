import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { P5, cloth, dark } from '../kit';
import { basket, facet, fern, hen, pod, soil, soup, up } from '../pieces';
import { BLACK, NIGHT, kid, lamp5, still } from './frontForge';
import { pool } from './well';

/**
 * Le laboratoire des Mahina (1 × 1) façon maquette (lot 12f, 24 déc. 2026), âge 5 : l'arbre à pain.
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

export const MODELS: MahinaMaquettes = { lab: { size: 1, ages: { 5: breadTree } } };
