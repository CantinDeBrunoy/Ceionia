import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, cocotier, facet, fern, hen, hullRoof, lash, pod, soil, soup, tapaBand, tinRoof, up } from '../pieces';
import { BLACK, BRASS, COPPER, LIT, NIGHT, disc, gasLamp, kid, lamp4, lamp5, nut, still } from './frontForge';
import { dot, elder } from './temple';
import { foam, pool, spout } from './well';

/**
 * La gare des Mahina (2 × 2) façon maquette : une gare raconte un départ (âges 3 et 4 : lot 13k, 25 déc. 2026).
 * - Âge 3, la machine marche aux larmes : la locomotive a soif, tout le quai pleure à grands jets dans une gouttière de bambou
 *   qui remplit le château d'eau. Le chef de gare veille au rendement : un violon, et une montagne d'oignons.
 * - Âge 4, la pirogue sur l'épaule : il part à la course, on l'appelle, il se retourne. Tout le monde est à plat ventre, ce qui
 *   dépassait est coupé à la même hauteur (`SWEEP`), et un ancien finit son thé dessous.
 *
 * Âge 5 (lot 12g, 24 déc. 2026), la grande vitesse : le grand moulinet.
 * Le train passe si vite que son souffle fait tourner un moulinet géant en palmes, le jouet des enfants, et c'est lui qui éclaire
 * la gare. Le vent va vers +x : sur le quai tout s'envole, un voyageur flotte à l'horizontale au bout de son poteau, une mère
 * tient son petit par le pied. En face, une grand-mère finit son tressage, pas un cheveu ne bouge.
 * La voie et les quais (`trackAt`, partagés avec la gare maglev) sont à la place que le chemin de fer attend : voir station.ts de
 * `src/render`. Rien au-dessus de la voie sous la caténaire (y de 0,4 à 0,68), ni aux quatre pieds de ses portiques (x = ±0,97)
 */
const PI = Math.PI;

/** La voie à quai (axe en z = 0,34, dessus des rails à 0,046 du sol) et les deux quais (dessus à 0,09), leur bord de lumière (peint si `glow: false`) */
export function trackAt(f: Lean, o: { bed: number; sleeper: number; top: number; side: number; edge: number; glow?: Glow }) {
  const glow = o.glow ?? 'neon';
  f.box(1.96, 0.012, 0.36, 0, -0.008, 0.34, o.bed);
  for (let x = -0.95; x <= 0.96; x += 0.1) f.shell('b', 0.04, 0.016, 0.24, x, -0.002, 0.34, o.sleeper);
  for (const z of [0.28, 0.4]) f.shell('brl', 1.96, 0.02, 0.014, 0, 0.014, z, P4.steel);
  if (glow) f.shell('brlfd', 1.96, 0.004, 0.014, 0, 0.012, 0.34, o.edge, glow);
  for (const [z, d] of [[-0.03, 0.38], [0.74, 0.32]]) { f.shell('bt', 1.94, 0.07, d - 0.012, 0, 0, z, o.side); f.shell('b', 1.94, 0.014, d, 0, 0.064, z, o.top); }
  for (const z of [0.142, 0.598]) f.shell('brl', 1.94, 0.006, 0.02, 0, 0.076, z, o.edge, glow);
}
/** Le même, vu de loin */
export function trackFar(f: Lean, o: { bed: number; top: number; edge: number; glow?: Glow }) {
  f.box(1.96, 0.012, 0.36, 0, -0.002, 0.34, o.bed); for (const z of [0.28, 0.4]) f.shell('brlfd', 1.96, 0.02, 0.016, 0, 0.012, z, P4.steel);
  for (const [z, d, e] of [[-0.03, 0.38, 0.142], [0.74, 0.32, 0.598]]) { f.shell('b', 1.94, 0.078, d, 0, 0, z, o.top); f.shell('brlfd', 1.94, 0.008, 0.024, 0, 0.074, e, o.edge, o.glow ?? 'neon'); }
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

// ---------- Âge 3 : la machine marche aux larmes ----------

const TEAR = 0x4f9ac8;
/** La gouttière de bambou, le long du quai : ce qu'elle suit, de gauche à droite, en pente vers le baquet */
const GUTTER = { a: [-0.92, 0.215, 0.1] as V3, b: [0.4, 0.15, 0.1] as V3 }, gutterY = (x: number) => GUTTER.a[1] + ((x - GUTTER.a[0]) / (GUTTER.b[0] - GUTTER.a[0])) * (GUTTER.b[1] - GUTTER.a[1]);
/** Quelqu'un qui pleure à grands jets dans la gouttière : `y` le quai ou la marche, tourné vers +z ; `big` : des jets doubles */
function crying(K: ModelKit, f: Lean, x: number, y: number, z: number, c: number, o: Parameters<typeof folk>[6] & { big?: boolean } = {}): Lean {
  const g = folk(K, f, x, z, 0, c, { ...o, y }), eye = y + (o.sit ? 0.107 : 0.165);
  for (const s of [-1, 1]) spout(g, [s * 0.009, eye, 0.018], [s * 0.034, gutterY(x + s * 0.034) + 0.004, GUTTER.a[2] - z], o.big ? 0.085 : 0.05, o.big ? 0.01 : 0.0075, 4, 3);
  return g;
}

function runsOnTears(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), q = up(f, QY), roof = [P3.paintBlue, P3.paintRust, P3.paintGreen][v], gay = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], bam = P0.bamboo;
  soil(f, [[-0.3, -0.62, 0.5], [0.5, -0.66, 0.44]], 0xd8c8a0, 1921); trackAt(f, { bed: 0xa39a8e, sleeper: P0.postD, top: P1.coral, side: P0.basaltL, edge: P3.lime, glow: false }); for (let i = 0; i < 9; i++) for (const [z, d] of [[-0.03, 0.37], [0.74, 0.31]]) f.plate(0.006, 0.001, d, -0.86 + i * 0.215, 0.0785, z, P1.coralD);

  // la petite gare de chaux, son toit de tôle, son horloge, ses volets, sa bande de tapa
  { const g = f.sub(-0.4, -0.7), D = 0.19; g.box(1.08, 0.05, 0.46, 0, 0, 0, P0.basaltL); g.shell('b', 1.0, 0.32, 0.38, 0, 0.05, 0, P3.lime); for (const x of [-0.4, -0.22, 0.22, 0.4]) { g.plate(0.085, 0.15, 0.006, x, 0.14, D + 0.003, LIT, true); g.box(0.085, 0.006, 0.008, x, 0.212, D + 0.006, P3.lime); for (const s of [-1, 1]) g.box(0.034, 0.16, 0.012, x + s * 0.061, 0.135, D + 0.006, roof); }
    g.box(0.15, 0.24, 0.016, 0, 0.05, D + 0.004, P1.carvedD); g.plate(0.11, 0.09, 0.004, 0, 0.18, D + 0.013, LIT, true); tapaBand(g, 0, 0.335, D + 0.006, 0.98, 0.036); tinRoof(g, 0, 0.37, 0, 0.62, 0.25, 0.17, roof, { segs: 5 });
    { const h = g.sub(0, 0.21); h.box(0.17, 0.13, 0.03, 0, 0.4, 0, P3.lime); h.add(new THREE.ConeGeometry(0.12, 0.06, 4).rotateY(PI / 4), 0, 0.56, 0, roof); disc(h, 0, 0.465, 0.017, 0.05, 12, 0xf6f0e0, 'neon'); h.box(0.005, 0.036, 0.004, 0, 0.465, 0.02, BLACK); h.box(0.026, 0.005, 0.004, 0.012, 0.463, 0.02, BLACK); }
    { const b = g.sub(0, 0, PI); for (const x of [-0.36, -0.12, 0.12, 0.36]) b.plate(0.1, 0.14, 0.006, x, 0.14, D + 0.003, LIT, true); tapaBand(b, 0, 0.335, D + 0.006, 0.98, 0.036); } }

  // le château d'eau, la grue qui abreuve la locomotive, la grande larme peinte, le niveau qui monte
  { const g = f.sub(0.64, -0.62), Y = 0.44, R = 0.205; for (const x of [-1, 1]) for (const z of [-1, 1]) g.tube([x * 0.17, 0, z * 0.17], [x * 0.13, Y, z * 0.13], 0.017, P0.postD, false, 5); for (const [a, b] of [[[-0.16, 0.05, 0.16], [0.14, 0.38, 0.14]], [[0.16, 0.05, 0.16], [-0.14, 0.38, 0.14]], [[-0.16, 0.05, -0.16], [-0.14, 0.38, 0.14]], [[0.16, 0.05, 0.16], [0.14, 0.38, -0.14]]] as [V3, V3][]) g.tube(a, b, 0.006, P0.post, false, 3);
    g.cyl(R + 0.03, R + 0.03, 0.022, 12, 0, Y, 0, P0.post); g.wall(R, R, 0.3, 14, 0, Y + 0.02, 0, 0x8a6a48); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2; g.box(0.006, 0.3, 0.006, Math.cos(a) * R, Y + 0.02, Math.sin(a) * R, 0x6a4e34); } for (const y of [0.05, 0.16, 0.27]) g.wall(R + 0.006, R + 0.006, 0.014, 14, 0, Y + y, 0, BLACK);
    pool(g, 0, Y + 0.31, 0, R - 0.008, 12, TEAR); for (let k = 0; k < 4; k++) { const a = k * (PI / 2) + 0.6; g.tube([Math.cos(a) * (R - 0.02), Y + 0.3, Math.sin(a) * (R - 0.02)], [Math.cos(a) * (R - 0.02), Y + 0.42, Math.sin(a) * (R - 0.02)], 0.007, P0.postD, false, 3); } g.cone(R + 0.05, 0.13, 12, 0, Y + 0.41, 0, gay); g.ball(0.02, 0, Y + 0.545, 0, BRASS);
    // la larme, devant et sur le côté : c'est l'enseigne
    for (const a of [0.45, 0.45 + PI]) { const h = up(g.sub(0, 0, a), Y + 0.06), P: V3[] = [[0, 0.21, 0], [-0.03, 0.14, 0], [-0.058, 0.075, 0], [-0.05, 0.03, 0], [0, 0.006, 0], [0.05, 0.03, 0], [0.058, 0.075, 0], [0.03, 0.14, 0]]; facet(h, P.map(([x, y]): V3 => [x * 1.28, y * 1.05 - 0.004, R + 0.009]), 0xf6f0e0, false, 'neon'); facet(h, P.map(([x, y]): V3 => [x, y, R + 0.014]), TEAR, false, 'neon'); facet(h, [[-0.034, 0.1, R + 0.017], [-0.036, 0.06, R + 0.017], [-0.02, 0.04, R + 0.017], [-0.024, 0.09, R + 0.017]], 0xe8f4fa, false, 'neon'); }
    // la grue : le bras au-dessus de la voie, plus haut que les trains, la manche de cuir, la goutte
    g.tube([-0.06, Y + 0.06, 0.18], [-0.06, Y + 0.12, 0.93], 0.018, BLACK, false, 6); g.tube([-0.06, Y + 0.32, 0.18], [-0.06, Y + 0.13, 0.66], 0.005, BLACK, false, 3); g.wall(0.022, 0.03, 0.05, 6, -0.06, Y + 0.055, 0.93, 0x6a4a34); g.ball(0.014, -0.06, Y + 0.02, 0.93, TEAR, 'neon', 0.8, 1.3, 0.8);
    // le tuyau qui monte du baquet
    g.tube([-0.12, 0.13, 0.52], [-0.24, 0.06, 0.34], 0.013, COPPER, false, 5); g.tube([-0.24, 0.06, 0.34], [-0.24, Y + 0.36, 0.1], 0.013, COPPER, false, 5); g.tube([-0.24, Y + 0.36, 0.1], [-0.12, Y + 0.33, 0.06], 0.013, COPPER, false, 5); }

  // la gouttière sur ses fourches, le baquet au bout, la pompe à bras et ses deux pompiers
  { const { a, b } = GUTTER; for (const s of [-1, 1]) facet(f, [[a[0], a[1] + 0.012, a[2] + s * 0.026], [b[0] + 0.06, b[1] + 0.012, b[2] + s * 0.026], [b[0] + 0.06, b[1] - 0.012, b[2]], [a[0], a[1] - 0.012, a[2]]], s > 0 ? bam : dark(bam, 0.85), true); facet(f, [[a[0], a[1] + 0.001, a[2] + 0.018], [b[0] + 0.05, b[1] + 0.001, b[2] + 0.018], [b[0] + 0.05, b[1] + 0.001, b[2] - 0.018], [a[0], a[1] + 0.001, a[2] - 0.018]], TEAR, true); for (let k = 0; k < 5; k++) { const x = -0.84 + k * 0.29, y = gutterY(x); for (const s of [-1, 1]) f.tube([x, QY, a[2] + s * 0.012], [x, y + 0.014, a[2] + s * 0.03], 0.0055, P0.postD, false, 3); lash(f, [x - 0.01, y - 0.006, a[2]], [x + 0.01, y - 0.006, a[2]], 0.5, 0.012, [BLACK], 0.012); }
    spout(f, [b[0] + 0.05, b[1] + 0.002, b[2]], [0.515, QY + 0.07, 0.08], 0.006, 0.014, 4, 4); q.wall(0.09, 0.078, 0.07, 10, 0.53, 0, 0.06, 0x8a6a48); q.wall(0.0925, 0.088, 0.012, 10, 0.53, 0.05, 0.06, BLACK); pool(q, 0.53, 0.058, 0.06, 0.084, 9, TEAR); foam(q, 0.515, 0.0585, 0.08, 0.03, TEAR);
    const X = 0.62, Z = -0.1; q.box(0.06, 0.09, 0.05, X, 0, Z, COPPER); q.wall(0.012, 0.012, 0.13, 6, X, 0, Z, BRASS); const pv = q.w(X, 0.135, Z), P = q.on(K.sway(pv, [0, 0, 1], 0.3, 3.2), pv); P.tube([X - 0.17, 0.135, Z], [X + 0.17, 0.135, Z], 0.007, P0.postD, false, 4); for (const s of [-1, 1]) P.tube([X + s * 0.17, 0.135, Z - 0.035], [X + s * 0.17, 0.135, Z + 0.035], 0.006, BRASS, false, 4);
    for (const s of [-1, 1]) folk(S, q, X + s * 0.22, Z, -s * PI / 2, cloth(3, s > 0 ? 3 : 1), { hat: 'cap', hatColor: BLACK, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] }); }

  // tout le quai pleure : devant, ceux qui n'en peuvent plus ; derrière, sur la marche des adieux, la famille
  q.box(0.98, 0.045, 0.08, -0.4, 0, -0.17, P0.post); q.plate(0.98, 0.002, 0.07, -0.4, 0.045, -0.17, 0xb89468); const y1 = QY, y2 = QY + 0.047, hanky = 0xfaf6ea;
  crying(S, f, -0.8, y2, -0.17, cloth(3, 0)); crying(S, f, -0.64, y2, -0.17, 0x2e2c3a, { long: true, skirt: 0x2e2c3a, big: true, hair: 0xe8e4dc, L: [-0.05, y2 + 0.18, 0.03] }); crying(S, f, -0.46, y2, -0.17, cloth(3, 2), { long: true }); crying(S, f, -0.3, y2, -0.17, cloth(3, 1), { hat: 'cap', hatColor: gay }); crying(S, f, -0.1, y2, -0.17, cloth(3, 4), { beard: [0xe8e2d4, 0.045], big: true });
  crying(S, f, -0.72, y1, -0.05, cloth(3, 3), { L: [-0.05, y1 + 0.2, 0.02] }); crying(S, f, -0.54, y1, -0.05, cloth(3, 4), { long: true, skirt: roof, R: [0.055, y1 + 0.2, 0.02] }); crying(S, f, -0.36, y1, -0.05, cloth(3, 0), { L: [-0.05, y1 + 0.09, 0.05], big: true }); crying(S, f, -0.18, y1, -0.05, cloth(3, 2), { long: true, skirt: 0xf1ede4 });
  for (const [x, y, z] of [[-0.69, y2 + 0.18, -0.14], [-0.77, y1 + 0.2, -0.03], [-0.485, y1 + 0.2, -0.03]]) facet(f, [[x, y + 0.012, z], [x + 0.02, y + 0.07, z + 0.01], [x - 0.035, y + 0.06, z - 0.005], [x - 0.03, y + 0.02, z + 0.012]], hanky, true);
  // le petit pleure de bon cœur, assis dans sa valise ; le voyageur venu de loin, lui, verse des larmes de crocodile
  { const g = q.sub(-0.9, -0.03, 0.2); g.box(0.1, 0.035, 0.07, 0, 0, 0, 0x8a5a34); crying(S, f, -0.9, y1 + 0.03, -0.03, cloth(3, 1), { sit: true }); }
crocodile(f, 0.04, y2, -0.17);
  // celui qui n'y arrive pas : l'aide du chef lui tient un oignon sous le nez
  { const g = folk(S, f, 0.24, -0.05, 0.3, cloth(3, 0), { y: y1, L: [-0.045, y1 + 0.03, 0.02], R: [0.045, y1 + 0.03, 0.02] }); void g; const h = folk(K, f, 0.34, 0.0, -1.9, roof, { y: y1, hat: 'cap', hatColor: BLACK, L: [-0.04, y1 + 0.06, 0.03], R: [0.025, y1 + 0.15, 0.06], work: { s: 1, amp: 0.25, freq: 2 } }); onion(h, 0.025, y1 + 0.15, 0.068, 1.1); }

  // en face, le chef de gare veille au rendement : le violon, et la montagne d'oignons
  { const g = folk(K, q, -0.62, 0.72, PI - 0.2, 0x2e2c3a, { hat: 'top', hatColor: 0x2e2c3a, L: [-0.045, 0.13, 0.055], R: [0.03, 0.14, 0.06], work: { s: 1, amp: 0.35, freq: 2.6, axis: [0, 1, 0], tool: (h, a) => h.tube([a[0] + 0.03, a[1], a[2] - 0.01], [a[0] - 0.09, a[1] + 0.012, a[2] + 0.03], 0.0035, 0xe0c890, false, 3) } }); g.box(0.03, 0.012, 0.045, -0.024, 0.134, 0.045, 0xa8502a, false, 0, 0.4); g.box(0.022, 0.012, 0.028, -0.034, 0.134, 0.075, 0x8a3a1e, false, 0, 0.4); g.box(0.008, 0.008, 0.05, -0.05, 0.138, 0.108, BLACK, false, 0, 0.4); }
  { const g = q.sub(-0.02, 0.76), n = [7, 5, 3, 1]; n.forEach((m, j) => { for (let i = 0; i < m; i++) for (let r = 0; r < Math.max(1, 3 - j); r++) onion(g, (i - (m - 1) / 2) * 0.047 + (r % 2) * 0.02, j * 0.036, (r - (Math.max(1, 3 - j) - 1) / 2) * 0.044, 1, (i + j + r) % 4 === 1 ? 0xa84a6a : 0xd89a4e); }); }
  { const g = q.sub(0.3, 0.76, PI); g.box(0.16, 0.012, 0.09, 0, 0.075, 0, P0.post); for (const s of [-1, 1]) g.box(0.012, 0.075, 0.08, s * 0.065, 0, 0, P0.postD); for (const [x, z] of [[-0.03, 0.01], [-0.045, -0.015], [0.05, 0.02]]) g.cyl(0.015, 0.015, 0.006, 6, x, 0.087, z, 0xf6ece0); folk(K, q, 0.3, 0.85, PI, 0xf6f0e4, { apron: gay, hat: 'cap', hatColor: 0xffffff, L: [-0.03, 0.095, 0.06], R: [0.03, 0.13, 0.055], work: { s: 1, amp: 0.45, freq: 5, tool: (h, a) => h.box(0.006, 0.022, 0.05, a[0], a[1] - 0.02, a[2] + 0.02, 0xd0d4d8) } }); const h = q.sub(0.3, 0.85, PI); h.box(0.038, 0.014, 0.012, 0, 0.158, 0.018, BLACK); for (const s of [-1, 1]) h.box(0.011, 0.008, 0.004, s * 0.009, 0.161, 0.025, 0xbfe0ea); }
  { const g = folk(K, q, 0.6, 0.7, PI + 0.3, roof, { hat: 'cap', hatColor: BLACK, beard: [0x3a2e28, 0.02, 0.04], L: [-0.03, 0.15, 0.06], R: [0.06, 0.2, 0.03], work: { s: 1, amp: 0.5, freq: 2.2 } }); g.add(new THREE.CylinderGeometry(0.03, 0.008, 0.06, 7, 1, true).rotateX(PI / 2), -0.012, 0.155, 0.08, BRASS); g.add(new THREE.CylinderGeometry(0.029, 0.007, 0.06, 7, 1, true).rotateX(PI / 2).scale(1, 1, -1), -0.012, 0.155, 0.08, dark(BRASS, 0.7)); }
  // le tableau du chef : la courbe des larmes monte
  { const g = q.sub(0.82, 0.8, PI + 0.55); for (const s of [-1, 1]) g.tube([s * 0.06, 0, 0], [s * 0.05, 0.22, -0.01], 0.006, P0.postD, false, 3); for (const s of [0, PI]) { const h = up(g.sub(0, 0, s), 0); h.box(0.15, 0.11, 0.006, 0, 0.1, 0.004, 0x2e3a34); for (let k = 0; k < 4; k++) h.box(0.02, 0.018 + k * 0.02, 0.003, -0.048 + k * 0.032, 0.112, 0.009, TEAR, 'neon'); } }

  // les petits font naviguer leurs bateaux de papier dans la flaque ; la poule a mis ses palmes
  f.add(new THREE.CircleGeometry(0.15, 11).rotateX(-PI / 2).scale(1.3, 1, 0.7), 0.27, 0.014, -0.42, 0xb8a888); pool(f, 0.27, 0.016, -0.42, 0.125, 10, TEAR, 0.05); for (const [x, z, a, c] of [[0.22, -0.4, 0.4, 0xf6f2e6], [0.32, -0.45, 1.4, gay]]) { const g = f.sub(x, z, a); facet(g, [[-0.03, 0.035, 0], [0, 0.018, 0.012], [0.03, 0.035, 0], [0.014, 0.017, 0], [-0.014, 0.017, 0]], c, true); facet(g, [[-0.014, 0.024, 0], [0.014, 0.024, 0], [0, 0.058, 0]], c, true); }
  kid(K, f, 0.1, -0.44, 1.3, cloth(3, 2), { sit: true, y: 0.012, R: [0.03, 0.07, 0.06] }); kid(S, f, 0.42, -0.36, -1.6, cloth(3, 0), { L: [-0.03, 0.08, 0.05], R: [0.03, 0.08, 0.05] }); hen(f, 0.26, -0.28, 2.6, 0xf0e8d8);
  for (const x of [-0.95, 0.95]) gasLamp(q, x, -0.17, 0.3); gasLamp(q, -0.92, 0.85, 0.28); cocotier(f, 0.2, -0.93, 0.7, 1923, { lean: 0.02, ry: 0.3, crown: 0.16 }); for (const [x, z, s] of [[0.94, -0.92, 0.08], [-0.95, -0.94, 0.07], [0.95, -0.4, 0.06]]) fern(f, x, z, s, 1925 + x * 10);

  if (!K.far) return;
  const Q = new Lean(K.far()), u = up(Q, QY); trackFar(Q, { bed: 0xa39a8e, top: P1.coral, edge: P3.lime, glow: false }); { const g = Q.sub(-0.4, -0.7); g.shell('b', 1.0, 0.37, 0.38, 0, 0, 0, P3.lime); for (const x of [-0.31, 0.31]) g.plate(0.26, 0.15, 0.006, x, 0.14, 0.194, LIT, true); g.plate(0.15, 0.24, 0.006, 0, 0.05, 0.194, P1.carvedD); tinRoof(g, 0, 0.37, 0, 0.62, 0.25, 0.17, roof, { far: true }); g.shell('b', 0.17, 0.16, 0.03, 0, 0.4, 0.21, P3.lime); g.plate(0.08, 0.08, 0.004, 0, 0.43, 0.227, 0xf6f0e0, 'neon'); }
  { const g = Q.sub(0.64, -0.62); for (const x of [-1, 1]) for (const z of [-1, 1]) g.tube([x * 0.17, 0, z * 0.17], [x * 0.13, 0.44, z * 0.13], 0.017, P0.postD, false, 3); g.wall(0.205, 0.205, 0.32, 8, 0, 0.44, 0, 0x8a6a48); g.wall(0.21, 0.21, 0.02, 8, 0, 0.6, 0, BLACK); g.cone(0.255, 0.13, 8, 0, 0.85, 0, gay); g.tube([-0.06, 0.5, 0.18], [-0.06, 0.56, 0.93], 0.018, BLACK, false, 3); g.shell('b', 0.05, 0.05, 0.05, -0.06, 0.49, 0.93, 0x6a4a34); for (const a of [0.45, 0.45 + PI]) { const h = up(g.sub(0, 0, a), 0.5); facet(h, [[0, 0.21, 0.216], [-0.058, 0.075, 0.216], [-0.03, 0.01, 0.216], [0.03, 0.01, 0.216], [0.058, 0.075, 0.216]], TEAR, false, 'neon'); } g.tube([-0.24, 0.06, 0.34], [-0.24, 0.8, 0.1], 0.013, COPPER, false, 3); }
  Q.tube([-0.92, 0.215, 0.1], [0.46, 0.15, 0.1], 0.02, bam, false, 4); for (const [x, y, z, c] of [[-0.8, y2, -0.17, 0], [-0.64, y2, -0.17, -1], [-0.46, y2, -0.17, 2], [-0.3, y2, -0.17, 1], [-0.1, y2, -0.17, 4], [-0.72, y1, -0.05, 3], [-0.54, y1, -0.05, 4], [-0.36, y1, -0.05, 0], [-0.18, y1, -0.05, 2], [0.04, y2, -0.17, -2]]) { dot(Q, x, y, z, c === -1 ? 0x2e2c3a : c === -2 ? 0x2e3a4e : cloth(3, c), 0.14, c === -2 ? 0x5f9440 : undefined); facet(Q, [[x, y + 0.16, z + 0.02], [x - 0.012, y + 0.21, z + 0.07], [x - 0.012, 0.2, 0.1], [x + 0.012, 0.2, 0.1], [x + 0.012, y + 0.21, z + 0.07]], 0xa8d4ea, true); }
  for (const [x, z, c] of [[0.24, -0.05, cloth(3, 0)], [0.34, 0, roof], [0.4, -0.1, cloth(3, 1)], [0.84, -0.1, cloth(3, 3)], [-0.62, 0.72, 0x2e2c3a], [0.3, 0.85, 0xf6f0e4], [0.6, 0.7, roof]]) dot(u, x, 0, z, c); u.cone(0.17, 0.15, 5, -0.02, 0, 0.76, 0xd89a4e); u.shell('b', 0.18, 0.07, 0.17, 0.53, 0, 0.06, 0x8a6a48); u.box(0.16, 0.012, 0.09, 0.3, 0.075, 0.76, P0.post); Q.add(new THREE.CircleGeometry(0.14, 7).rotateX(-PI / 2), 0.27, 0.014, -0.42, TEAR); cocotier(Q, 0.2, -0.88, 0.7, 1923, { lean: 0.02, ry: 0.3, crown: 0.11, far: true });
}
/** Le voyageur venu de loin : un crocodile en redingote, haut-de-forme et petite valise, qui pleure plus fort que tout le monde */
function crocodile(f: Lean, x: number, y: number, z: number) {
  const g = f.sub(x, z), c = 0x5f9440, l = 0xb8c878, suit = 0x2e3a4e, e = y + 0.178;
  for (const s of [-1, 1]) { g.box(0.022, 0.07, 0.03, s * 0.016, y, 0, 0x4a4a52); g.tube([s * 0.036, y + 0.135, 0], [s * 0.03, y + 0.1, 0.05], 0.012, suit, false, 4); g.box(0.018, 0.018, 0.018, s * 0.03, y + 0.09, 0.052, c); g.box(0.014, 0.016, 0.016, s * 0.013, e - 0.004, 0.004, c); g.box(0.008, 0.008, 0.004, s * 0.013, e, 0.0135, 0xf8ec60); }
  g.shell('b', 0.064, 0.078, 0.042, 0, y + 0.068, 0, suit); g.box(0.022, 0.06, 0.004, 0, y + 0.08, 0.0215, 0xf6f0e4); g.shell('b', 0.036, 0.028, 0.036, 0, y + 0.146, 0, c); g.shell('b', 0.032, 0.014, 0.085, 0, y + 0.158, 0.052, c); g.box(0.028, 0.009, 0.074, 0, y + 0.143, 0.046, l); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(0.004, 0.007, 0.006, s * 0.013, y + 0.151, 0.034 + i * 0.022, 0xffffff);
  g.cyl(0.032, 0.032, 0.005, 8, 0, y + 0.182, -0.008, BLACK); g.wall(0.021, 0.02, 0.042, 7, 0, y + 0.186, -0.008, BLACK); g.add(new THREE.CircleGeometry(0.021, 7).rotateX(-PI / 2), 0, y + 0.228, -0.008, BLACK);
  g.tube([0, y + 0.08, -0.018], [0.03, y + 0.022, -0.07], 0.019, c, false, 5); g.tube([0.03, y + 0.022, -0.07], [0.1, y + 0.01, -0.09], 0.012, c, false, 4); g.box(0.055, 0.04, 0.022, 0.062, y + 0.03, 0.05, 0x7a4a2a);
  for (const s of [-1, 1]) spout(g, [s * 0.016, e, 0.014], [s * 0.044, gutterY(x + s * 0.044) + 0.004, GUTTER.a[2] - z], 0.11, 0.011, 5, 4);
}
/** Oignon : sa boule, sa queue */
function onion(f: Lean, x: number, y: number, z: number, s = 1, c = 0xd89a4e) { f.add(new THREE.OctahedronGeometry(0.024 * s).scale(1, 0.86, 1), x, y + 0.019 * s, z, c, false, 0, 0, x * 40 + y * 9); f.cone(0.005 * s, 0.014 * s, 3, x, y + 0.036 * s, z, 0xe8d8a0); }

// ---------- Âge 4 : la pirogue sur l'épaule ----------

/** Le coureur : sa place, sa taille ; la coque de sa pirogue passe à la hauteur `SWEEP`, sur un rayon `REACH` */
const RUNNER = { x: 0.33, z: -0.41, k: 1.25 }, SWEEP = 0.168, REACH = 0.57;
/** Quelqu'un à plat ventre, la tête vers +x tourné de `ry`, les mains sur la nuque ou devant */
const flat = (K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number, o: Parameters<typeof folk>[6] = {}) => tilted(f, x, y + 0.02, z, ry, -PI / 2, (h) => { folk(still(K), h, 0, -0.09, PI / 2, c, { L: [-0.03, 0.175, -0.018], R: [0.03, 0.175, -0.018], ...o }); });

function canoeOnShoulder(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), q = up(f, QY), red = [0xc83a2a, 0xe08a2a, 0x2f6a9a][v], sun = [0xf0b83a, 0x3a78a8, 0xe8584a][v], wood = P4.glulam, C = RUNNER;
  soil(f, [[C.x, C.z, 0.6]], 0xd8cdb0, 1931); f.box(1.4, 0.014, 0.76, 0.27, -0.004, -0.6, 0xd4cdbf); for (let i = 0; i < 6; i++) f.plate(0.004, 0.001, 0.74, -0.3 + i * 0.22, 0.0105, -0.6, 0xb8b0a0); for (const z of [-0.4, -0.64, -0.86]) f.plate(1.38, 0.001, 0.004, 0.27, 0.0105, z, 0xb8b0a0);
  trackAt(f, { bed: 0xb0a898, sleeper: 0xb8b4ac, top: P4.concreteD, side: P4.concrete, edge: 0xf2c84b, glow: false }); for (const [z, a, b] of [[0.1, -0.95, 0.95], [0.64, -0.95, 0.95]]) for (let i = 0; i < 24; i++) f.plate(0.05, 0.0015, 0.012, a + 0.02 + (i * (b - a)) / 24, 0.0785, z, 0xf0ece0);

  // la gare, à gauche, hors de portée : le verre, les lattes, la coque blanche, l'horloge, l'auvent du quai
  { const g = f.sub(-0.66, -0.68); g.box(0.64, 0.04, 0.5, 0, 0, 0, P4.concreteD); g.shell('b', 0.56, 0.3, 0.4, 0, 0.04, -0.01, P4.concrete); g.plate(0.5, 0.2, 0.006, 0, 0.08, 0.193, P4.glass, true); for (let k = 0; k <= 7; k++) g.box(0.014, 0.28, 0.022, -0.252 + k * 0.072, 0.04, 0.2, k % 2 ? wood : P4.glulamD); { const h = g.sub(0.283, 0, PI / 2); h.plate(0.28, 0.18, 0.006, 0, 0.08, 0, P4.glass, true); for (let k = 0; k < 5; k++) h.box(0.012, 0.22, 0.016, -0.14 + k * 0.07, 0.06, 0.004, wood); } { const h = g.sub(0, 0, PI); h.plate(0.44, 0.13, 0.006, 0, 0.14, 0.213, P4.glass, true); tapaBand(h, 0, 0.09, 0.214, 0.52, 0.036); }
    hullRoof(g, 0, 0.35, 0, 0.22, 0.27, 0.14, { c: P4.concrete, segs: 5 }); disc(g, 0, 0.37, 0.272, 0.05, 12, 0xfaf6ea, 'neon'); g.box(0.005, 0.034, 0.004, 0, 0.372, 0.275, NIGHT); g.box(0.026, 0.005, 0.004, 0.012, 0.368, 0.275, NIGHT); }
  for (let k = 0; k < 3; k++) { const x = -0.9 + k * 0.27; q.tube([x, 0, -0.16], [x, 0.24, -0.15], 0.011, P4.glulamD, false, 5); q.tube([x, 0.24, -0.15], [x, 0.29, 0.06], 0.009, wood, false, 4); q.tube([x, 0.2, -0.15], [x, 0.27, -0.24], 0.008, wood, false, 4); } for (let k = 0; k < 9; k++) { const z = -0.25 + k * 0.042; q.box(0.68, 0.01, 0.026, -0.64, 0.268 + Math.abs(z + 0.13) * 0.14, z, k % 2 ? wood : P4.glulamD); }

  // les bornes basses de la place et la rampe de l'auvent : la nuit, on voit encore passer la pirogue
  for (const [x, z] of [[-0.2, -0.95], [0.1, -0.95], [0.5, -0.95], [0.93, -0.72], [0.93, -0.5], [-0.24, -0.26], [0.94, -0.24]]) { f.box(0.026, 0.045, 0.026, x, 0.01, z, P4.concrete); f.box(0.028, 0.012, 0.028, x, 0.055, z, 0xffe0a0, 'neon'); } q.box(0.62, 0.008, 0.012, -0.64, 0.252, -0.14, 0xffe0a0, 'neon');

  // le grand gaillard, sa pagaie, sa longue pirogue ; il se retourne, on l'appelle des deux côtés
  { const pv = f.w(C.x, 0, C.z), T = f.on(K.sway(pv, [0, 1, 0], 1.35, 0.75), pv), g = T.sub(C.x, C.z, -0.95), h = up(g, SWEEP); folk(S, g.sub(0, 0, 0, C.k), 0, 0, 0, sun, { step: 0.045, hat: 'brim', legs: P4.solar, L: [-0.052, 0.17, 0.012], R: [0.05, 0.1, 0.055] }); g.tube([0.075, 0.02, 0.09], [0.06, 0.3, 0.05], 0.006, wood, false, 4); facet(g, [[0.062, 0.27, 0.05], [0.092, 0.33, 0.042], [0.06, 0.4, 0.035], [0.03, 0.33, 0.042]], red, true);
    canoeHull(h, -0.074, 0, 0, REACH * 2, 0.066, 0.076, red, { ry: -PI / 2, inside: dark(red, 0.72) }); for (const s of [-1, 1]) h.box(0.004, 0.012, 0.62, -0.074 + s * 0.064, 0.056, 0, 0xfff0d0, 'neon'); for (const z of [-0.3, -0.1, 0.12, 0.3]) h.box(0.11, 0.007, 0.028, -0.074, 0.064, z, wood); for (const s of [-1, 1]) { h.box(0.02, 0.05, 0.034, -0.074, 0.1, s * (REACH - 0.03), P1.nacre); h.ball(0.014, -0.074, 0.162, s * (REACH - 0.025), s > 0 ? 0x3ab86a : 0xf04a3a, 'neon'); }
    // le petit s'est assis au bout, c'est son meilleur manège ; le parasol du marchand est parti avec la proue
    folk(S, h, -0.074, -0.4, 0, 0xf6f0e4, { y: 0.066, sit: true, L: [-0.06, 0.18, 0.01], R: [0.06, 0.18, 0.01] }); { const [x, z] = [-0.074, 0.45]; h.tube([x, 0.02, z], [x + 0.05, 0.27, z], 0.006, wood, false, 4); const P = up(h.sub(x + 0.05, z), 0.235); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, b = ((k + 1) / 8) * PI * 2; facet(P, [[0, 0.06, 0], [Math.cos(b) * 0.13, 0, Math.sin(b) * 0.13], [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13]], k % 2 ? 0xf6f0e4 : sun, true); } }
    // la guirlande de la fête, arrachée au passage
    { const A: V3 = [-0.068, 0.05, -REACH + 0.06], at = (t: number): V3 => [A[0] + Math.sin(t * 2.4) * 0.06 + 0.02, A[1] - t * 0.06, A[2] + 0.05 + t * 0.3]; for (let k = 0; k < 6; k++) { const a = at(k / 6), b = at((k + 1) / 6); h.tube(a, b, 0.0025, NIGHT, false, 3); facet(h, [a, b, [(a[0] + b[0]) / 2 + 0.006, a[1] - 0.05, (a[2] + b[2]) / 2]], [red, sun, 0x4a9a62, 0xf0b83a][k % 4], true); } } }

  // tout le monde à plat ventre, sur la place et sur le quai
  flat(K, f, 0.62, 0.01, -0.62, 2.6, cloth(4, 0)); flat(K, f, 0.02, 0.01, -0.66, 0.4, cloth(4, 2), { long: true }); flat(K, f, 0.42, 0.01, -0.84, 0.1, cloth(4, 1)); flat(K, f, -0.06, 0.01, -0.34, 1.4, cloth(4, 3), { hat: 'cap' }); flat(K, q, 0.12, 0, -0.1, 0.1, cloth(4, 4)); flat(K, q, 0.42, 0, -0.06, -0.3, cloth(4, 1), { long: true }); flat(K, q, 0.62, 0, -0.15, 2.9, 0x2c3a5e); flat(K, q, 0.16, 0, 0.04, 3.0, 0xf6f0e4);
  // le serveur à plat, son plateau tient toujours ; le landau, dont le bébé redemande ; le photographe, qui ne raterait ça pour rien
  { flat(K, f, 0.24, 0.01, -0.62, 1.0, 0xf6f0e4, { apron: NIGHT, R: [0.075, 0.2, -0.03] }); const g = f.sub(0.24, -0.62, 1.0); g.cyl(0.05, 0.044, 0.008, 9, 0.14, 0.07, 0.085, P4.steel); for (const [x, z, c] of [[0.12, 0.07, sun], [0.16, 0.08, red], [0.14, 0.11, 0x8ab84a]]) g.cup(0.012, 0.009, 0.026, 5, x, 0.078, z, c); }
  { const g = f.sub(0.8, -0.44, -1.0); g.box(0.075, 0.045, 0.12, 0, 0.032, 0, 0x3e5f86); g.box(0.065, 0.004, 0.1, 0, 0.0745, 0, 0xf6f0e4); for (const s of [-1, 1]) for (const z of [-0.045, 0.045]) g.add(new THREE.TorusGeometry(0.018, 0.005, 3, 8).rotateY(PI / 2), s * 0.04, 0.02, z, BLACK); g.box(0.03, 0.028, 0.028, 0, 0.077, -0.02, 0xb8825a); g.box(0.032, 0.009, 0.03, 0, 0.105, -0.02, 0x2a221e); for (const s of [-1, 1]) g.tube([s * 0.018, 0.08, -0.01], [s * 0.04, 0.118, 0.0], 0.0065, 0xf6f0e4, false, 3); g.tube([0, 0.07, 0.06], [0, 0.12, 0.11], 0.005, P4.steel, false, 3); }
  flat(K, q, 0.84, 0, -0.06, 2.75, cloth(4, 2), { hat: 'cap', L: [-0.02, 0.17, 0.045], R: [0.02, 0.17, 0.045] }); { const g = q.sub(0.84, -0.06, 2.75); g.box(0.022, 0.026, 0.036, 0.13, 0.03, 0, BLACK); g.add(new THREE.CylinderGeometry(0.011, 0.011, 0.024, 7).rotateZ(PI / 2), 0.15, 0.044, 0, P4.steel); }
  // le chef de gare siffle, couché ; le chien, les pattes sur les yeux ; la poule n'est pas concernée
  hen(f, 0.6, -0.36, 0.8, 0xf4ead8); { const g = f.sub(0.12, -0.5, 0.7); g.box(0.034, 0.026, 0.09, 0, 0.01, 0, 0xc8905a); g.box(0.03, 0.024, 0.03, 0, 0.01, 0.06, 0xb87e4a); for (const s of [-1, 1]) g.box(0.01, 0.01, 0.045, s * 0.013, 0.028, 0.072, 0xc8905a); g.tube([0, 0.028, -0.045], [0.02, 0.03, -0.085], 0.006, 0xb87e4a, false, 3); }
  // l'ancien finit son thé, juste dessous : ça passe
  { const g = f.sub(0.55, -0.2, -0.6); g.box(0.24, 0.005, 0.18, 0.02, 0.01, 0.01, P1.mat); for (const s of [-1, 1]) g.box(0.016, 0.001, 0.18, 0.02 + s * 0.09, 0.0155, 0.01, P0.tapaBrown); elder(K, g, -0.02, -0.02, 0, 0x8a4a34, { sit: true, y: 0.016, bald: true, beard: [0xf0ece2, 0.05], L: [-0.03, 0.05, 0.045], R: [0.03, 0.095, 0.05], work: { s: 1, amp: 0.25, freq: 0.9 } }); g.cyl(0.04, 0.036, 0.01, 8, 0.07, 0.036, 0.03, wood); g.wall(0.008, 0.012, 0.022, 5, 0.07, 0.014, 0.03, P4.glulamD); g.ball(0.017, 0.07, 0.06, 0.03, 0x3e5f86, false, 1, 0.85, 1); g.tube([0.085, 0.058, 0.03], [0.1, 0.07, 0.03], 0.004, 0x3e5f86, false, 3); }

  // tout ce qui dépassait est coupé à la même hauteur : les buis, le réverbère, l'enseigne, le parasol
  const cut = SWEEP - 0.012; for (const [x, z, s] of [[0.04, -0.86, 1], [0.24, -0.93, 1.1], [0.66, -0.88, 1]]) { f.shell('b', 0.09 * s, 0.05, 0.09 * s, x, 0.01, z, P4.concrete); f.wall(0.058 * s, 0.05 * s, cut - 0.06, 7, x, 0.06, z, 0x5a8a3c); f.add(new THREE.CircleGeometry(0.058 * s, 7).rotateX(-PI / 2), x, cut, z, 0x9ac46a); }
  for (const [x, z, a] of [[0.13, -0.78, 0.5], [0.34, -0.95, 1.9], [0.76, -0.8, 2.6]]) { const g = f.sub(x, z, a); g.add(new THREE.SphereGeometry(0.052, 7, 3, 0, PI * 2, 0, PI / 2).rotateZ(-1.9), 0, 0.04, 0, 0x5a8a3c); g.add(new THREE.CircleGeometry(0.052, 7).rotateY(-PI / 2).rotateZ(-0.33), -0.001, 0.04, 0, 0x9ac46a); }
  f.wall(0.01, 0.013, cut, 5, 0.84, 0.01, -0.6, wood); f.add(new THREE.CircleGeometry(0.01, 5).rotateX(-PI / 2), 0.84, cut + 0.01, -0.6, 0xf0dcb0); f.tube([0.9, 0.018, -0.52], [0.78, 0.018, -0.34], 0.009, wood, false, 5); f.box(0.022, 0.018, 0.07, 0.775, 0.012, -0.31, P4.concrete, false, 0, -0.6); f.box(0.018, 0.004, 0.05, 0.768, 0.024, -0.3, 0xffe6b0, 'neon', 0, -0.6);
  { const g = f.sub(0.86, -0.32, -0.9); g.shell('b', 0.2, 0.08, 0.1, 0, 0.02, 0, sun); g.box(0.21, 0.01, 0.11, 0, 0.1, 0, 0xf6f0e4); for (let k = 0; k < 8; k++) nut(g, -0.075 + (k % 4) * 0.05, 0.11, -0.025 + (k > 3 ? 0.05 : 0), 0.95, [0xf0903a, 0xe84a3a, 0xf0c83a, 0x8ab84a][k % 4]); for (const s of [-1, 1]) g.add(new THREE.TorusGeometry(0.028, 0.006, 3, 8), s * 0.06, 0.03, 0.056, BLACK); g.wall(0.006, 0.006, 0.045, 4, 0.085, 0.11, -0.04, wood); flat(K, f, 0.93, 0.0, -0.14, 1.9, 0x4f7a5a); }

  // ceux qui l'appellent : la mère, à la porte de la gare, un sandwich oublié à la main ; les copains, sur le quai d'en face
  { const g = folk(K, f, -0.41, -0.33, 1.3, cloth(4, 2), { y: 0.0, long: true, skirt: 0xf1ede4, L: [-0.03, 0.155, 0.04], R: [0.05, 0.22, 0.03], work: { s: 1, amp: 0.4, freq: 2.8 } }); g.box(0.05, 0.02, 0.024, 0.05, 0.222, 0.035, 0xe8c88a); g.box(0.052, 0.005, 0.026, 0.05, 0.23, 0.035, 0x6aa84a); }
  { const g = folk(K, q, 0.36, 0.72, PI, cloth(4, 1), { L: [-0.05, 0.21, 0.03], R: [0.05, 0.21, 0.03], work: { s: -1, amp: 0.5, freq: 3.4 } }); void g; folk(K, q, 0.5, 0.74, PI + 0.2, cloth(4, 3), { hat: 'brim', L: [-0.03, 0.15, 0.03], R: [0.05, 0.2, 0.04], work: { s: 1, amp: 0.5, freq: 3 } }); }
  // sur le banc d'en face, on suit ça comme un match
  { const g = q.sub(-0.18, 0.78, PI); g.box(0.5, 0.012, 0.09, 0, 0.055, 0, wood); for (const s of [-1, 1]) g.box(0.02, 0.055, 0.08, s * 0.2, 0, 0, P4.glulamD); g.box(0.5, 0.05, 0.01, 0, 0.1, -0.05, wood); for (let k = 0; k < 4; k++) folk(K, g, -0.18 + k * 0.12, 0.0, 0, cloth(4, k), { y: 0.067, sit: true, long: k === 1, hat: k === 2 ? 'cap' : undefined, look: { amp: 0.75, freq: 0.75, phase: k * 0.12 }, R: k === 0 ? [0.03, 0.14, 0.04] : undefined }); }
  // le guichet des vélos, les valises jetées, ceux qui montent par l'autre bout ; les lampes et la verdure
  for (const [x, z, a, c] of [[-0.02, 0.02, 0.4, 0x8a5a34], [0.78, 0.02, -0.6, 0x3e5f86]]) { const g = q.sub(x, z, a); g.box(0.07, 0.028, 0.05, 0, 0, 0, c); g.box(0.02, 0.008, 0.008, 0, 0.028, 0, dark(c, 0.6)); } folk(S, q, -0.62, -0.04, 0.4, cloth(4, 3), { step: 0.03, R: [0.05, 0.05, 0.03] }); folk(S, q, -0.78, 0.02, 0.2, cloth(4, 0), { long: true, skirt: sun }); { const g = q.sub(-0.57, -0.02, 0.4); g.box(0.06, 0.045, 0.024, 0.02, 0, 0, red); }
  { const g = q.sub(0.74, 0.82, PI); g.box(0.16, 0.2, 0.05, 0, 0, 0, P4.concrete); g.plate(0.12, 0.09, 0.004, 0, 0.09, 0.026, 0xffb84a, 'neon'); g.box(0.17, 0.012, 0.06, 0, 0.2, 0, wood); { const b = g.sub(0, 0, PI); b.plate(0.12, 0.13, 0.004, 0, 0.04, 0.026, red); disc(b, 0, 0.11, 0.029, 0.034, 9, 0xf6f0e4); } } for (const [x, z, r] of [[-0.8, 0.84, PI], [-0.4, -0.97, 0]]) lamp4(z > 0 ? q : f, x, z, r, 0.32); cocotier(f, 0.92, -0.92, 0.62, 1935, { lean: 0.03, ry: 0.6, crown: 0.16 }); for (const [x, z, s] of [[-0.95, -0.36, 0.06], [-0.28, -0.95, 0.07]]) fern(f, x, z, s, 1937 + x * 10);

  if (!K.far) return;
  const Q = new Lean(K.far()), u = up(Q, QY); trackFar(Q, { bed: 0xb0a898, top: P4.concreteD, edge: 0xf2c84b, glow: false }); Q.plate(1.4, 0.012, 0.76, 0.27, 0, -0.6, 0xd4cdbf); { const g = Q.sub(-0.66, -0.68); g.shell('b', 0.56, 0.34, 0.4, 0, 0, -0.01, P4.concrete); g.plate(0.5, 0.2, 0.006, 0, 0.08, 0.196, P4.glass, true); for (const x of [-0.25, 0, 0.25]) g.plate(0.03, 0.3, 0.01, x, 0.03, 0.2, wood); hullRoof(g, 0, 0.35, 0, 0.22, 0.27, 0.14, { c: P4.concrete, far: true }); g.plate(0.08, 0.08, 0.004, 0, 0.35, 0.272, 0xfaf6ea, 'neon'); } u.box(0.68, 0.014, 0.34, -0.64, 0.275, -0.09, wood); for (const x of [-0.9, -0.36]) u.tube([x, 0, -0.16], [x, 0.27, -0.15], 0.012, P4.glulamD, false, 3);
  // (le coureur et sa pirogue tournent : la pièce animée reste dessinée de loin, rien à refaire ici)
  Q.shell('b', 0.08, 0.09, 0.12, 0.8, 0.02, -0.44, 0x3e5f86, false, 0, -1.0); for (const [x, z, a, c] of [[0.24, -0.62, 1, 0], [0.62, -0.62, 2.6, 0], [0.02, -0.66, 0.4, 2], [0.42, -0.84, 0.1, 1], [-0.06, -0.34, 1.4, 3]]) Q.shell('b', 0.17, 0.035, 0.055, x, 0.01, z, cloth(4, c), false, 0, a); for (const [x, z, a, c] of [[0.12, -0.1, 0.1, 4], [0.42, -0.06, -0.3, 1], [0.62, -0.15, 2.9, 0], [0.16, 0.04, 3, 0]]) u.shell('b', 0.17, 0.035, 0.055, x, 0, z, cloth(4, c), false, 0, a); for (const [x, z] of [[0.04, -0.86], [0.24, -0.93], [0.66, -0.88]]) Q.shell('b', 0.1, cut, 0.1, x, 0, z, 0x7aa850);
  Q.shell('b', 0.2, 0.1, 0.1, 0.86, 0.01, -0.32, sun, false, 0, -0.9); Q.shell('b', 0.07, 0.12, 0.07, 0.55, 0.01, -0.2, 0x8a4a34); dot(Q, -0.41, 0, -0.33, cloth(4, 2)); for (const [x, z, c] of [[0.36, 0.72, 1], [0.5, 0.74, 3], [-0.62, -0.04, 3], [-0.78, 0.02, 0]]) dot(u, x, 0, z, cloth(4, c)); u.shell('b', 0.48, 0.13, 0.05, -0.18, 0.05, 0.77, cloth(4, 1)); u.shell('b', 0.16, 0.2, 0.05, 0.74, 0, 0.82, P4.concrete); cocotier(Q, 0.88, -0.88, 0.62, 1935, { lean: 0.03, ry: 0.6, crown: 0.1, far: true });
}

export const MODELS: MahinaMaquettes = { station: { size: 2, ages: { 3: runsOnTears, 4: canoeOnShoulder, 5: pinwheels } } };
