import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P4, P5, cloth, dark } from '../kit';
import { basket, cocotier, facet, fern, hen, pod, soil, soup, up } from '../pieces';
import { NIGHT, kid, lamp5, still } from './frontForge';

/**
 * La gare à grande vitesse des Mahina (2 × 2) façon maquette (lot 12g, 24 déc. 2026), âge 5 : le grand moulinet.
 * Le train passe si vite que son souffle fait tourner un moulinet géant en palmes, le jouet des enfants, et c'est lui qui éclaire
 * la gare. Le vent va vers +x : sur le quai tout s'envole, un voyageur flotte à l'horizontale au bout de son poteau, une mère
 * tient son petit par le pied. En face, une grand-mère finit son tressage, pas un cheveu ne bouge.
 * La voie et les quais (`trackAt`, partagés avec la gare maglev) sont à la place que le chemin de fer attend : voir station.ts de
 * `src/render`. Rien au-dessus de la voie sous la caténaire (y de 0,4 à 0,68), ni aux quatre pieds de ses portiques (x = ±0,97)
 */
const PI = Math.PI;

/** La voie à quai (axe en z = 0,34, dessus des rails à 0,046 du sol) et les deux quais (dessus à 0,09), leur bord de lumière */
export function trackAt(f: Lean, o: { bed: number; sleeper: number; top: number; side: number; edge: number }) {
  f.box(1.96, 0.012, 0.36, 0, -0.008, 0.34, o.bed);
  for (let x = -0.95; x <= 0.96; x += 0.1) f.shell('b', 0.04, 0.016, 0.24, x, -0.002, 0.34, o.sleeper);
  for (const z of [0.28, 0.4]) f.shell('brl', 1.96, 0.02, 0.014, 0, 0.014, z, P4.steel);
  f.shell('brlfd', 1.96, 0.004, 0.014, 0, 0.012, 0.34, o.edge, 'neon');
  for (const [z, d] of [[-0.03, 0.38], [0.74, 0.32]]) { f.shell('bt', 1.94, 0.07, d - 0.012, 0, 0, z, o.side); f.shell('b', 1.94, 0.014, d, 0, 0.064, z, o.top); }
  for (const z of [0.142, 0.598]) f.shell('brl', 1.94, 0.006, 0.02, 0, 0.076, z, o.edge, 'neon');
}
/** Le même, vu de loin */
export function trackFar(f: Lean, o: { bed: number; top: number; edge: number }) {
  f.box(1.96, 0.012, 0.36, 0, -0.002, 0.34, o.bed); for (const z of [0.28, 0.4]) f.shell('brlfd', 1.96, 0.02, 0.016, 0, 0.012, z, P4.steel);
  for (const [z, d, e] of [[-0.03, 0.38, 0.142], [0.74, 0.32, 0.598]]) { f.shell('b', 1.94, 0.078, d, 0, 0, z, o.top); f.shell('brlfd', 1.94, 0.008, 0.024, 0, 0.074, e, o.edge, 'neon'); }
}

const QY = 0.078, STRAW = 0xe2be6c;

/**
 * Moulinet de palmes face à +z, centré : quatre ailes pliées sur leur nervure, le nœud tressé au milieu. `r` : son rayon.
 * `far` : huit triangles par aile. Vu des deux côtés
 */
function pinwheel(f: Lean, x: number, y: number, z: number, r: number, c: number, c2: number, o: { a?: number; far?: boolean; small?: boolean } = {}) {
  const A: number[] = [], B: number[] = [], S: number[] = [], N: number[] = [], w = r * 0.34, dbl = (pos: number[], P: V3[]) => { for (let i = 1; i + 1 < P.length; i++) pos.push(...P[0], ...P[i], ...P[i + 1], ...P[0], ...P[i + 1], ...P[i]); };
  for (let k = 0; k < 4; k++) {
    const a = (o.a ?? 0) + (k * PI) / 2, C = Math.cos(a), n = Math.sin(a), at = (u: number, v: number, d: number): V3 => [u * C - v * n, u * n + v * C, d];
    // l'aile : la nervure (v = 0,4 w) en avant, un pan clair au vent, un pan sombre derrière, le bout coupé en biais
    const P0a = at(r * 0.06, -w * 0.32, 0), P0b = at(r * 0.06, w * 0.32, 0), M0 = at(r * 0.12, 0, r * 0.05), T0 = at(r * 0.8, -w * 0.62, -r * 0.06), T1 = at(r, w * 0.05, r * 0.07), T2 = at(r * 0.9, w * 0.62, -r * 0.02);
    dbl(A, [P0a, T0, T1, M0]); dbl(B, [M0, T1, T2, P0b]);
    if (o.small) continue;
    // les folioles qui dépassent du bord de fuite, une grande palme pliée
    if (!o.far) for (let i = 0; i < 7; i++) { const t0 = 0.2 + i * 0.11, e = (t: number, out: number): V3 => at(r * (0.06 + 0.84 * t + out * 0.5), w * (0.32 + 0.3 * t) + r * out, -r * 0.02 - out * r * 0.25); dbl(i % 2 ? A : B, [e(t0, -0.01), e(t0 + 0.12, -0.01), e(t0 + 0.13, 0.085)]); }
    // la bande de paille aux deux tiers, le bout de lumière
    const L = (p: V3, q: V3, t: number, d: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t + d];
    for (const s of [-1, 1]) for (const [t0, t1, X] of [[0.62, 0.72, S], [0.3, 0.35, S], [0.965, 1.0, N]] as [number, number, number[]][]) { const d = s * r * 0.012, q = [L(P0a, T0, t0, d), L(P0a, T0, t1, d), L(M0, T1, t1, d), L(M0, T1, t0, d)], q2 = [L(M0, T1, t0, d), L(M0, T1, t1, d), L(P0b, T2, t1, d), L(P0b, T2, t0, d)]; for (const g of [q, q2]) { const G = s > 0 ? g : [...g].reverse(); X.push(...G[0], ...G[1], ...G[2], ...G[0], ...G[2], ...G[3]); } }
  }
  soup(f, A, x, y, z, c); soup(f, B, x, y, z, dark(c, 0.74)); if (S.length) soup(f, S, x, y, z, c2, true); if (N.length) soup(f, N, x, y, z, P5.neon2, 'neon');
  // le nœud tressé : quatre brins qui se croisent
  const m = r * 0.1; if (o.small) { f.box(m * 1.9, m * 1.9, m * 1.4, x, y - m * 0.95, z, c2, false, PI / 4); return; }
  for (let i = 0; i < 4; i++) f.box(m * 1.02, m * 1.02, m * 2.2, x + (i % 2 ? 0.5 : -0.5) * m, y - m + (i > 1 ? m : 0), z, (i % 2) === (i > 1 ? 1 : 0) ? c2 : c);
}
/** Chapeau tressé qui vole, penché */
const hat = (f: Lean, x: number, y: number, z: number, rz: number, c: number, band = P1.tapaBlack) => tilted(f, x, y, z, x * 9, rz, (g) => { g.cyl(0.036, 0.036, 0.005, 8, 0, 0, 0, c); g.wall(0.018, 0.021, 0.02, 7, 0, 0.005, 0, c); g.wall(0.0215, 0.022, 0.006, 7, 0, 0.005, 0, band); g.add(new THREE.CircleGeometry(0.018, 7).rotateX(-PI / 2), 0, 0.025, 0, c); });
/** Feuille de journal prise dans le vent */
const sheet = (f: Lean, x: number, y: number, z: number, s: number, a: number) => { const g = up(f.sub(x, z, a), y); facet(g, [[-0.03 * s, 0, 0], [0, 0.012 * s, 0.01], [0, 0.05 * s, 0.03 * s], [-0.034 * s, 0.036 * s, 0.022 * s]], 0xf6f2e6, true); facet(g, [[0, 0.012 * s, 0.01], [0.034 * s, -0.006 * s, 0.0], [0.032 * s, 0.036 * s, 0.026 * s], [0, 0.05 * s, 0.03 * s]], 0xdcd6c6, true); };

function pinwheels(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x72ab3c, 0x5fa24a, 0x8cb438][v], straw = [STRAW, 0xe8a85c, 0xe6cf8a][v], gay = [0xd8563a, 0xe0a030, 0x7a62b8, 0x4a78a0, 0xd87890], q = up(f, QY);
  soil(f, [[-0.25, -0.62, 0.44], [0.45, -0.66, 0.4]], 0xd8c8a4, 1901);
  trackAt(f, { bed: 0xa89a84, sleeper: 0xb08a5c, top: straw, side: P0.basaltL, edge: P5.neon });
  // les nattes du quai : un chevron plus clair tous les deux pas
  for (let i = 0; i < 10; i++) for (const [z, d] of [[-0.03, 0.34], [0.75, 0.26]]) if ((i + (z > 0 ? 1 : 0)) % 2) f.plate(0.18, 0.002, d, -0.87 + i * 0.194, 0.0785, z, dark(straw, 0.88));

  // la halle : une longue nasse de palmes tressées sous le moulinet, ses baies allumées, ses bacs de verdure
  const HX = 0.24, HZ = -0.62;
  f.shell('b', 1.36, 0.03, 0.5, HX, 0, HZ, P0.basalt);
  pod(f, HX, 0.03, HZ, 0.92, [[0.2, 0], [0.215, 0.06], [0.215, 0.17]], 0xf0dcb0, { segs: 4 });
  for (let k = 0; k < 6; k++) f.plate(0.1, 0.105, 0.006, HX - 0.4 + k * 0.16, 0.055, HZ + 0.216, k === 2 ? 0xfff0c8 : P5.pearlGlass, true);
  pod(f, HX, 0.2, HZ, 0.92, [[0.27, -0.02], [0.255, 0.03], [0.18, 0.09]], leaf, { segs: 4 }); pod(f, HX, 0.2, HZ, 0.92, [[0.18, 0.09], [0.09, 0.125], [0, 0.135]], dark(leaf, 0.86), { segs: 4 });
  for (const [r, y] of [[0.262, 0.0], [0.2, 0.08]]) pod(f, HX, 0.2, HZ, 0.92, [[r + 0.008, y], [r + 0.003, y + 0.014]], straw, { segs: 4 });
  for (let k = 0; k < 6; k++) f.box(0.012, 0.012, 0.42, HX - 0.46 + k * 0.184, 0.318 - 0.02, HZ, straw);
  f.shell('b', 0.22, 0.02, 0.1, HX - 0.08, 0.0, HZ + 0.3, P1.coral);
  { const g = f.sub(HX, HZ, PI); for (const k of [0, 1, 3, 4]) g.plate(0.12, 0.1, 0.006, -0.36 + k * 0.18, 0.06, 0.216, P5.pearlGlass, true); g.plate(0.15, 0.155, 0.012, 0, 0.03, 0.216, P4.glulam); g.plate(0.12, 0.135, 0.016, 0, 0.03, 0.216, 0xfff0c8, true); g.shell('b', 0.3, 0.02, 0.14, 0, 0, 0.3, P1.coral); for (const s of [-1, 1]) { g.shell('b', 0.12, 0.05, 0.06, s * 0.27, 0.0, 0.3, P1.coralD); for (let i = 0; i < 3; i++) g.add(new THREE.OctahedronGeometry(0.028), s * 0.27 + (i - 1) * 0.036, 0.068, 0.3, [gay[4], leaf, gay[1]][i]); } }
  // sur le toit : trois lanterneaux allumés, l'enseigne (un petit train de lumière entre deux traits de vent)
  for (const x of [-0.12, 0.14, 0.62]) { f.shell('b', 0.11, 0.03, 0.09, x, 0.318, HZ, straw); f.plate(0.09, 0.005, 0.07, x, 0.346, HZ, 0xfff0c8, true); }
  { const g = up(f.sub(0.4, HZ + 0.06), 0.3); for (const s of [-1, 1]) g.tube([s * 0.13, 0, 0], [s * 0.13, 0.1, 0], 0.006, P4.glulamD, false, 4); g.box(0.36, 0.16, 0.022, 0, 0.09, 0, NIGHT); for (const s of [-1, 1]) { const h = g.sub(0, 0, s > 0 ? 0 : PI); h.plate(0.2, 0.05, 0.004, 0.04 * s, 0.145, 0.012, P5.neon2, 'neon'); facet(h, [[0.14 * s, 0.145, 0.014], [0.17 * s, 0.145, 0.014], [0.14 * s, 0.195, 0.014]] as V3[], P5.neon2, true, 'neon'); for (let i = 0; i < 3; i++) h.plate(0.034, 0.02, 0.003, 0.04 * s + (i - 1) * 0.055, 0.165, 0.0155, NIGHT); h.plate(0.24, 0.008, 0.004, 0.02 * s, 0.122, 0.012, P5.neon, 'neon'); for (const y of [0.155, 0.18, 0.205]) h.plate(0.05, 0.006, 0.004, -0.115 * s, y, 0.012, P5.neon, 'neon'); } }

  // le grand moulinet : le chevalet, l'axe, la courroie jusqu'à la dynamo, sa guirlande de perles
  const WX = -0.3, WY = 1.04, WZ = -0.44, R = 0.62;
  for (const s of [-1, 1]) { f.tube([WX + s * 0.3, 0, WZ - 0.12], [WX, WY, WZ - 0.08], 0.021, P4.glulam, false, 6); f.tube([WX + s * 0.2, 0, WZ - 0.44], [WX, WY, WZ - 0.13], 0.017, P4.glulamD, false, 5); }
  for (const t of [0.28, 0.58]) f.tube([WX - 0.3 * (1 - t), WY * t, WZ - 0.12 + 0.04 * t], [WX + 0.3 * (1 - t), WY * t, WZ - 0.12 + 0.04 * t], 0.011, P4.glulamD, false, 4);
  f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 7).rotateX(PI / 2), WX, WY, WZ - 0.09, P1.carved);
  { const pv = f.w(WX, WY, WZ), T = f.on(K.turn(pv, [0, 0, 1], -0.9), pv); pinwheel(T, WX, WY, WZ + 0.02, R, leaf, straw, { a: 0.35 }); T.ball(0.045, WX, WY, WZ + 0.09, P5.neon2, true); }
  { const D: V3 = [WX - 0.4, 0.09, WZ - 0.4]; f.shell('b', 0.17, 0.05, 0.13, D[0], 0, D[2], P0.basaltL); f.add(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 8).rotateX(PI / 2), D[0], 0.1, D[2], P5.shellD); f.add(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 8).rotateX(PI / 2), D[0], 0.1, D[2], P5.neon, 'neon'); for (const s of [-1, 1]) f.tube([D[0] + s * 0.03, 0.12, D[2]], [WX + s * 0.026, WY - 0.01, WZ - 0.1], 0.0045, P0.tapaBlack, false, 3); }

  // la guirlande qu'il allume, du moyeu au bout du quai
  { const a: V3 = [WX + 0.02, WY - 0.02, WZ - 0.1], b: V3 = [0.88, 0.36, -0.36], at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * 0.09, a[2] + (b[2] - a[2]) * t]; f.tube([b[0], 0, b[2]], [b[0], b[1] + 0.01, b[2]], 0.008, P4.glulamD, false, 4); for (let k = 0; k < 6; k++) f.tube(at(k / 6), at((k + 1) / 6), 0.003, P0.tapaBlack, false, 3); for (let k = 1; k < 12; k++) { const [x, y, z] = at(k / 12); f.add(new THREE.OctahedronGeometry(0.017), x, y - 0.014, z, k % 3 ? P5.neon2 : P5.neon, k % 3 ? true : 'neon'); } }

  // les petits moulinets, en rang sur leurs perches, tout le long du quai
  for (let k = 0; k < 6; k++) { const x = -0.88 + k * 0.33, h = 0.36 + (k % 2) * 0.06; if (k === 3) continue; q.tube([x, 0, -0.2], [x + 0.03, h, -0.2], 0.006, P0.bamboo, false, 4); pinwheel(q, x + 0.03, h, -0.185, 0.082, gay[k % 5], straw, { small: true, a: k * 0.7 }); const X = x + 0.024, Y = h - 0.09, Z = -0.2; for (const [a, b, y0, y1, z0, z1] of [[0, 0.09, 0, 0.012, 0, 0.02], [0.09, 0.18, 0.012, -0.004, 0.02, -0.012], [0.18, 0.27, -0.004, 0.014, -0.012, 0.014]]) facet(q, [[X + a, Y + y0, Z + z0], [X + b, Y + y1, Z + z1], [X + b, Y + y1 + 0.034 - b * 0.06, Z + z1], [X + a, Y + y0 + 0.034 - a * 0.06, Z + z0]], a === 0.09 ? 0xfaf0d0 : gay[(k + 2) % 5], true); }

  // le quai dans le vent. L'homme à l'horizontale : seules ses mains tiennent encore au poteau (il ondule comme un drapeau)
  { const X = -0.66, Y = 0.26, Z = 0.05; q.wall(0.012, 0.014, 0.36, 6, X, 0, Z, P1.carved); q.cone(0.022, 0.03, 5, X, 0.36, Z, P1.carvedD); const pv = q.w(X, Y, Z), S = q.on(K.sway(pv, [0.3, 0.2, 1], 0.12, 2.6), pv); tilted(S, X + 0.268, Y - 0.012, Z, 0, PI / 2 - 0.04, (g) => { folk(still(K), g, 0, 0, 0, gay[0], { legs: 0xf0e6d0, step: 0.05, L: [-0.012, 0.262, 0.004], R: [0.014, 0.262, 0.004] }); }); tilted(S, X + 0.53, Y - 0.002, Z, 0, PI / 2 + 0.03, (g) => { folk(still(K), g, 0, 0, 0, 0xf0c24a, { legs: 0x4a78a0, long: true, step: 0.05, L: [-0.014, 0.262, 0.01], R: [0.016, 0.262, -0.01] }); }); // (sa femme le tient par les chevilles)
   facet(S, [[X + 0.12, Y + 0.02, Z - 0.004], [X + 0.21, Y + 0.05, Z - 0.02], [X + 0.27, Y + 0.02, Z + 0.01], [X + 0.18, Y - 0.005, Z + 0.004]], dark(gay[0], 0.8), true); }
  // la mère qui tient son petit par le pied : son moulinet à la main, il a décollé
  { const g = folk(K, q, 0.08, -0.03, 0.7, gay[2], { skirt: gay[2], long: true, L: [-0.04, 0.2, 0.05], R: [0.035, 0.215, 0.055] }), a = g.w(0.0, 0.225, 0.058), X = a[0] - f.x0, Y = a[1] - q.base, Z = a[2] - f.z0, pv = q.w(X, Y, Z), S = q.on(K.sway(pv, [0.2, 0.4, 1], 0.2, 1.7), pv); tilted(S, X, Y, Z, 0.2, -0.95, (h) => { const c = h.sub(0, 0, 0, 0.8); folk(still(K), c, 0, 0, 0, 0xf0c24a, { step: 0.04, L: [-0.06, 0.2, 0.02], R: [0.03, 0.27, 0.02] }); c.tube([0.03, 0.27, 0.02], [0.05, 0.38, 0.02], 0.004, P0.bamboo, false, 3); pinwheel(c, 0.05, 0.385, 0.03, 0.09, 0xd8563a, 0xfaf0d0, { small: true, a: 0.4 }); }); }
  // le chef de gare, la casquette partie, le drapeau raide ; celui qui court après son chapeau ; les valises qui s'ouvrent
  { const g = folk(K, q, 0.36, 0.06, 0.2, NIGHT, { L: [-0.05, 0.15, 0.05], R: [0.055, 0.21, 0.02] }); g.tube([0.055, 0.18, 0.02], [0.06, 0.32, 0.02], 0.004, P0.bamboo, false, 3); const a = g.w(0.06, 0.32, 0.02), X = a[0] - f.x0, Y = a[1] - q.base, Z = a[2] - f.z0; facet(q, [[X, Y, Z], [X, Y - 0.05, Z], [X + 0.05, Y - 0.04, Z + 0.012], [X + 0.11, Y - 0.05, Z - 0.008], [X + 0.11, Y - 0.004, Z - 0.008], [X + 0.05, Y + 0.006, Z + 0.012]], leaf, true); hat(q, 0.5, 0.25, 0.06, -0.7, NIGHT, P5.neon2); }
  tilted(q, 0.5, 0, -0.11, PI / 2 - 0.1, 0, (g) => { folk(K, g, 0, 0, 0, cloth(5, 1), { step: 0.07, L: [-0.03, 0.2, 0.09], R: [0.035, 0.22, 0.1] }); }); hat(q, 0.65, 0.27, -0.1, -0.9, straw);
  { const g = up(q.sub(0.21, 0.09, 0.3), 0); g.box(0.075, 0.05, 0.026, 0, 0, 0, 0x8a5a34); g.box(0.075, 0.05, 0.008, 0.0, 0.046, -0.015, 0x6a4226); for (const [x, y, z, c] of [[0.05, 0.08, 0.0, 0xf6f2e6], [0.12, 0.13, -0.02, gay[4]], [0.2, 0.11, 0.0, gay[3]]]) facet(g, [[x, y, z], [x + 0.05, y - 0.015, z + 0.01], [x + 0.055, y + 0.035, z], [x + 0.005, y + 0.045, z - 0.01]], c, true); }
  for (const [x, y, z, s, a] of [[-0.3, 0.42, -0.06, 1.1, 0.4], [-0.1, 0.53, -0.14, 0.9, 1.3], [0.16, 0.47, -0.12, 1.2, -0.5], [0.36, 0.4, -0.02, 0.9, 0.9]]) sheet(q, x, y, z, s, a);
  hat(q, -0.34, 0.42, 0.04, 0.6, gay[3]); hat(q, 0.3, 0.38, -0.12, -0.4, 0xf0e6d0, gay[0]);
  tilted(q, 0.56, 0.41, -0.05, 0, 2.6, (g) => hen(g, 0, 0, 0, 0xf4ead8));
  // au bout du quai, un malin : son filet à la main, son étal de chapeaux trouvés
  { const g = folk(K, q, 0.72, 0.0, -PI / 2 + 0.3, 0x4f7a5a, { apron: straw, hat: 'brim', L: [-0.04, 0.16, 0.06], R: [0.04, 0.18, 0.06] }); g.tube([-0.05, 0.14, 0.06], [0.07, 0.31, 0.07], 0.005, P0.bamboo, false, 4); g.add(new THREE.TorusGeometry(0.052, 0.004, 3, 9).rotateY(0.3), 0.1, 0.355, 0.075, P0.bamboo); g.add(new THREE.ConeGeometry(0.05, 0.12, 7, 1, true).rotateX(PI / 2 + PI), 0.1, 0.355, 0.012, 0xd8d2c0); }
  { const g = q.sub(0.83, -0.13, -0.2); for (const s of [-1, 1]) g.tube([s * 0.1, 0, 0], [s * 0.1, 0.24, 0], 0.006, P0.postD, false, 4); for (const y of [0.09, 0.17, 0.24]) g.tube([-0.11, y, 0], [0.11, y, 0], 0.005, P0.post, false, 4); for (let i = 0; i < 6; i++) hat(up(g, 0), -0.065 + (i % 3) * 0.065, 0.075 + (i > 2 ? 0.09 : 0), 0.022, 1.2 + (i % 2) * 0.2, [straw, gay[0], 0xf0e6d0, gay[3], straw, gay[4]][i]); }

  // en face, la grand-mère : sa natte, son chapeau droit, sa bougie qui ne tremble pas ; à côté, ceux qui remontent le vent
  { const g = q.sub(-0.26, 0.76, 0.25); g.plate(0.36, 0.004, 0.2, 0, 0, 0, 0xc8503a); for (const s of [-1, 1]) g.plate(0.03, 0.001, 0.2, s * 0.15, 0.0035, 0, 0xf0dcb0); folk(K, g, 0, -0.02, 0, 0xf4efe2, { sit: true, y: 0.006, skirt: 0x7a62b8, hair: 0xe8e4dc, long: true, hat: 'brim', L: [-0.03, 0.075, 0.075], R: [0.03, 0.08, 0.075], work: { s: 1, amp: 0.25, freq: 2.2, axis: [0, 1, 0] } }); g.add(new THREE.CircleGeometry(0.05, 9).rotateX(-PI / 2 + 0.25), 0.0, 0.07, 0.095, straw); for (let i = 0; i < 4; i++) g.tube([-0.04 + i * 0.026, 0.066, 0.13], [-0.07 + i * 0.05, 0.01, 0.17], 0.0025, leaf, false, 3); basket(g, -0.12, 0.004, 0.03, 0.03, leaf); g.wall(0.012, 0.014, 0.03, 6, 0.12, 0.004, 0.04, P5.shell); g.cone(0.009, 0.026, 4, 0.12, 0.034, 0.04, 0xffc860, 'neon'); g.box(0.05, 0.008, 0.034, 0.1, 0.004, -0.05, P5.shell); }
  for (const [x, z, c, a] of [[0.32, 0.77, 3, 0.62], [0.48, 0.73, 1, 0.7]]) tilted(q, x, 0, z, 0, a, (g) => { folk(K, g, 0, 0, -PI / 2, cloth(5, c), { step: 0.05, L: [-0.03, 0.19, 0.05], R: [0.03, 0.2, 0.05] }); });
  { const g = q.sub(0.1, 0.84, PI); g.box(0.2, 0.012, 0.05, 0, 0.045, 0, P4.glulam); for (const s of [-1, 1]) g.shell('b', 0.02, 0.046, 0.045, s * 0.08, 0, 0, P4.glulamD); }
  // le marchand de moulinets, au bout du quai d'en face : c'est son meilleur jour
  { const g = q.sub(0.86, 0.72, -0.5); g.shell('b', 0.17, 0.07, 0.07, 0, 0, 0, P4.glulam); g.plate(0.16, 0.05, 0.004, 0, 0.01, 0.036, gay[2]); for (let i = 0; i < 5; i++) { const x = -0.07 + i * 0.035, h = 0.2 + (i % 2) * 0.05; g.tube([x, 0.07, 0], [x, h, 0], 0.003, P0.bamboo, false, 3); pinwheel(g, x, h, 0.012, 0.04, gay[(i * 2) % 5], straw, { small: true, a: i }); } }
  folk(K, q, 0.8, 0.8, 0.3, 0x4f7a5a, { apron: 0xf0e2c4, L: [-0.05, 0.22, 0.04], R: [0.05, 0.22, 0.04] });
  kid(K, q, -0.58, 0.8, 0.5, gay[1], { L: [-0.04, 0.1, 0.05], R: [0.04, 0.2, 0.05] }); { const g = q.sub(-0.58, 0.8, 0.5, 0.74); g.tube([0.04, 0.17, 0.05], [0.05, 0.3, 0.05], 0.005, P0.bamboo, false, 3); pinwheel(g, 0.05, 0.31, 0.065, 0.085, 0x7a62b8, straw, { small: true, a: 0.2 }); }

  // le vent couche les cocotiers et les fougères ; les lampes du moulinet
  cocotier(f, 0.5, -0.9, 0.66, 1907, { lean: 0.3, ry: 0.05, leaf: dark(leaf, 0.9), crown: 0.2 });
  for (const [x, z, s] of [[-0.7, -0.92, 0.08], [0.0, -0.93, 0.09], [0.92, -0.42, 0.08], [-0.93, -0.36, 0.07]]) fern(f, x, z, s, 1909 + x * 10, leaf);
  for (const [x, z] of [[-0.86, 0.86], [0.66, 0.86]]) lamp5(q, x, z, 0.28);

  if (!K.far) return;
  const Q = new Lean(K.far()), u = up(Q, QY); trackFar(Q, { bed: 0xa89a84, top: straw, edge: P5.neon });
  Q.shell('b', 1.3, 0.2, 0.4, HX, 0, HZ, 0xf0dcb0); Q.plate(0.9, 0.1, 0.006, HX, 0.055, HZ + 0.2, P5.pearlGlass, true); pod(Q, HX, 0.19, HZ, 0.92, [[0.27, 0], [0.18, 0.1], [0, 0.145]], leaf, { segs: 2 });
  Q.box(0.36, 0.16, 0.022, 0.4, 0.39, HZ + 0.06, NIGHT); Q.plate(0.22, 0.05, 0.004, 0.44, 0.445, HZ + 0.072, P5.neon2, 'neon');
  for (const s of [-1, 1]) Q.tube([WX + s * 0.3, 0, WZ - 0.12], [WX, WY, WZ - 0.08], 0.021, P4.glulam, false, 3); Q.tube([WX, 0, WZ - 0.42], [WX, WY, WZ - 0.13], 0.018, P4.glulamD, false, 3);
  for (let k = 0; k < 6; k++) { const x = -0.85 + k * 0.33; if (k !== 3) u.add(new THREE.CircleGeometry(0.06, 4), x, 0.36 + (k % 2) * 0.06, -0.185, gay[k % 5]); }
  for (const [x, z, h, c] of [[0.08, -0.03, 0.19, gay[2]], [0.36, 0.06, 0.19, NIGHT], [0.5, -0.1, 0.19, cloth(5, 1)], [0.72, 0, 0.2, 0x4f7a5a], [0.32, 0.77, 0.17, cloth(5, 3)], [0.48, 0.73, 0.17, cloth(5, 1)], [0.8, 0.8, 0.2, 0x4f7a5a], [-0.58, 0.8, 0.14, gay[1]]]) u.shell('b', 0.055, h, 0.045, x, 0, z, c);
  u.shell('b', 0.34, 0.006, 0.2, -0.26, 0, 0.76, 0xc8503a, false, 0, 0.25); u.shell('b', 0.06, 0.12, 0.08, -0.26, 0.006, 0.76, 0xf4efe2); u.cone(0.04, 0.03, 5, -0.26, 0.125, 0.75, straw); u.shell('b', 0.22, 0.2, 0.03, 0.83, 0, -0.13, straw);
  cocotier(Q, 0.55, -0.8, 0.7, 1907, { lean: 0.18, ry: 0.1, leaf, crown: 0.16, far: true });
}

export const MODELS: MahinaMaquettes = { station: { size: 2, ages: { 5: pinwheels } } };
