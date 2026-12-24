import * as THREE from 'three';
import { type Glow, Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk } from './maquette';
import { type FolkO, folk } from './barber';
import { DARK, GOLD, LIT, STEEL, SUIT, TOWN5, WHITE, facet, mast } from './garrison';
import { BLOOM, bar, cloth } from './housekit';
import { TEAM_A, TEAM_EMBLEM } from './teamPaint';

/**
 * La maison de la garnison à l'âge futuriste (1 × 1, kind `garrisonHouse`, âge 5) façon maquette (lot 11, 24 déc. 2026), façade
 * vers +z. Les grands bâtiments de la garnison sont de grosses bêtes de métal : les maisons sont les petites, qui portent déjà
 * la leur sur le dos. Six façades, simples neuf fois sur dix :
 * - les coquilles : 0, l'escargot ; 3, le bernard-l'ermite.
 * - les ailes : 1, la coccinelle, ses points sont des hublots ; 4, le bourdon et ses quatre ailes de verre.
 * - les piquants : 2, le hérisson, une lumière au bout de chacun ; 5, le poisson-globe, on entre par la bouche.
 *
 * Une sur dix (`scene`) joue une scène, une par sorte, « une maison qui vit sa vie » :
 * - les coquilles, la salade : elle a fini le potager du voisin.
 * - les ailes, le départ : la maison s'envole à l'heure du bureau, le sergent pendu au paillasson.
 * - les piquants, le ballon perdu : tout ce qui tombe chez elle y reste, le ballon, la pizza, le courrier.
 */
const RED = [0xe2483a, 0xf08a2e, 0x3a9ab4, 0xf0c234], LEAFS = [0x5ab87a, 0x7ad08a], PALE = 0xc4e8f2;

interface Beast { K: ModelKit; f: Lean; g: Lean; v: number; k: number; side: number; hull: number; paint: number; joint: number; neon: number; scene: boolean }
/** Œuf posé en (x, y, z), de demi-axes a, b, c */
interface Egg { x: number; y: number; z: number; a: number; b: number; c: number }
type Turn = (p: V3) => V3;

/** Point de l'œuf : `t` autour (0 sur la rue), `e` en hauteur (0 à l'équateur), `o` au-dessus de la coque */
const on = (E: Egg, t: number, e: number, o = 0): V3 => [E.x + (E.a + o) * Math.cos(e) * Math.sin(t), E.y + (E.b + o) * Math.sin(e), E.z + (E.c + o) * Math.cos(e) * Math.cos(t)];
/** Coque de l'œuf entre e0 et e1, à facettes ; `lit` : la case porte une fenêtre ; `turn` : où poser le tout */
function egg(g: Lean, E: Egg, e0: number, e1: number, rows: number, cols: number, col: (i: number, j: number) => number, lit?: (i: number, j: number) => boolean, turn: Turn = (p) => p) {
  const dt = (PI * 2) / cols, de = (e1 - e0) / rows, q = (t0: number, t1: number, a: number, b: number, o: number) => { const r = [on(E, t0, a, o), on(E, t1, a, o)]; if (b < PI / 2 - 0.01) r.push(on(E, t1, b, o), on(E, t0, b, o)); else r.push(on(E, t0, b, o)); return a < -PI / 2 + 0.01 ? [r[0], ...r.slice(2)].map(turn) : r.map(turn); };
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = e0 + i * de, t = (j - 0.5) * dt; facet(g, q(t, t + dt, a, a + de, 0), col(i, j)); if (lit?.(i, j)) { facet(g, q(t + dt * 0.12, t + dt * 0.88, a + de * 0.14, a + de * 0.84, 0.0025), DARK); facet(g, q(t + dt * 0.2, t + dt * 0.8, a + de * 0.24, a + de * 0.74, 0.004), LIT, true); } }
}
/** Direction de la coque en un point : dehors, à droite, en haut */
function frame(E: Egg, t: number, e: number): [V3, V3, V3] {
  const n = new THREE.Vector3((Math.cos(e) * Math.sin(t)) / E.a, Math.sin(e) / E.b, (Math.cos(e) * Math.cos(t)) / E.c).normalize(), r = new THREE.Vector3(n.z, 0, -n.x).normalize(), u = n.clone().cross(r); return [n, r, u].map((v) => [v.x, v.y, v.z] as V3) as [V3, V3, V3];
}
/** Pastille ronde plaquée sur l'œuf, à `n` pans */
function spot(g: Lean, E: Egg, t: number, e: number, r: number, n: number, o: number, c: number, glow: Glow = false, turn: Turn = (p) => p) {
  const P = on(E, t, e), [N, R, U] = frame(E, t, e), q: V3[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + PI / n, x = Math.cos(a) * r, y = Math.sin(a) * r; q.push([0, 1, 2].map((d) => P[d] + N[d] * o + R[d] * x + U[d] * y) as V3); } facet(g, q.map(turn), c, glow);
}
/** Piquant à trois faces, sa pointe allumée */
function quill(g: Lean, E: Egg, t: number, e: number, L: number, r: number, c: number, tip: number) {
  const P = on(E, t, e, -0.004), [N, R, U] = frame(E, t, e), at = (i: number, l: number, k: number): V3 => { const a = (i * PI * 2) / 3 + PI / 2; return [0, 1, 2].map((d) => P[d] + N[d] * l + (R[d] * Math.cos(a) + U[d] * Math.sin(a)) * r * k) as V3; };
  for (let i = 0; i < 3; i++) { facet(g, [at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, L * 0.68, 0.34), at(i, L * 0.68, 0.34)], dk(c, 0.86 + i * 0.12)); facet(g, [at(i, L * 0.68, 0.34), at(i + 1, L * 0.68, 0.34), at(0, L, 0)], tip, 'neon'); }
}
/** Le socle de métal qui suit l'œuf au sol, et son liseré */
function skirt(g: Lean, E: Egg, h: number, c: number, neon: number, cols = 14) {
  for (let j = 0; j < cols; j++) { const a = (j / cols) * PI * 2, b = ((j + 1) / cols) * PI * 2, p = (t: number, y: number, o: number): V3 => [E.x + (E.a + o) * Math.sin(t), y, E.z + (E.c + o) * Math.cos(t)]; facet(g, [p(a, 0, 0.014), p(b, 0, 0.014), p(b, h, 0.008), p(a, h, 0.008)], c); facet(g, [p(a, h, 0.008), p(b, h, 0.008), p(b, h, -0.03), p(a, h, -0.03)], c); facet(g, [p(a, h * 0.45, 0.0125), p(b, h * 0.45, 0.0125), p(b, h * 0.45 + 0.009, 0.0123), p(a, h * 0.45 + 0.009, 0.0123)], neon, 'neon'); }
}
/** L'entrée : un sas arrondi qui sort de la coque, de `z0` à `z1`, sa porte de verre, sa marche, l'écu */
function porch(h: Beast, x: number, z0: number, z1: number, ht = 0.2, l = h.side) {
  const g = h.g, w = 0.13, r = w / 2, y = ht - r, S = 5, d = z1 - z0, m = (z0 + z1) / 2, at = (i: number, R: number, z: number): V3 => { const a = -PI / 2 + (i * PI) / S; return [x + Math.sin(a) * R, y + Math.cos(a) * R, z]; };
  g.shell('tbdf', w, y, d, x, 0, m, h.hull); for (let i = 0; i < S; i++) { facet(g, [at(i, r, z1), at(i + 1, r, z1), at(i + 1, r, z0), at(i, r, z0)], dk(h.hull, 0.94 + 0.03 * i)); facet(g, [at(i, r - 0.011, z1 + 0.001), at(i + 1, r - 0.011, z1 + 0.001), at(i + 1, r, z1 + 0.001), at(i, r, z1 + 0.001)], h.neon, 'neon'); }
  const q: V3[] = [[x - r, 0, z1], [x + r, 0, z1]]; for (let i = S; i >= 0; i--) q.push(at(i, r, z1)); facet(g, q, h.joint); for (const e of [-1, 1]) { const o: V3[] = [[x + e * 0.003, 0.012, z1 + 0.002], [x + e * 0.045, 0.012, z1 + 0.002], [x + e * 0.045, y, z1 + 0.002], [x + e * 0.03, y + 0.036, z1 + 0.002], [x + e * 0.003, y + 0.046, z1 + 0.002]]; facet(g, e > 0 ? o : o.reverse(), LIT, true); }
  g.shell('bd', 0.16, 0.012, 0.05, x, 0, z1 + 0.025, STEEL); g.shell('b', 0.036, 0.034, 0.006, x + l * 0.094, 0.1, z1 - 0.012, TEAM_EMBLEM); g.shell('b', 0.02, 0.12, 0.012, x + l * 0.094, 0, z1 - 0.02, h.joint);
}
/** Œil de bête : le globe, la prunelle allumée qui regarde vers (dx, dz) */
function eye(g: Lean, x: number, y: number, z: number, r: number, ry: number, c: number) { g.ball(r, x, y, z, WHITE, false, 1, 1, 1, 1); const q = g.sub(x, z, ry); q.add(new THREE.CircleGeometry(r * 0.66, 9), 0, y, r * 0.93, c, 'neon'); q.add(new THREE.CircleGeometry(r * 0.36, 8), 0, y, r * 0.93 + 0.002, DARK); q.add(new THREE.CircleGeometry(r * 0.13, 5), r * 0.16, y + r * 0.18, r * 0.93 + 0.004, WHITE, true); }
/** Fanion à nos couleurs, sur la coque */
function pennant(g: Lean, x: number, y: number, z: number, s: number) { g.wall(0.0035, 0.005, 0.13, 4, x, y, z, WHITE); g.shell('', 0.075, 0.045, 0.004, x + s * 0.041, y + 0.08, z, TEAM_A); g.ball(0.008, x, y + 0.134, z, GOLD); }

/** 0, l'escargot : la coquille en colimaçon, sa spirale de néon, la tête qui dépasse au bout */
function snail(h: Beast) {
  const { g, side: s, hull, paint, joint, neon } = h, zc = -0.12, R = 0.23, cx = -s * 0.06, cy = 0.285, D = 0.15, N = 14, E: Egg = { x: 0, y: 0, z: zc, a: 0.37, b: 0.09, c: 0.14 };
  egg(g, E, 0, PI / 2, 2, 14, (i) => dk(hull, 0.9 + i * 0.08)); skirt(g, E, 0.022, joint, neon);
  const at = (a: number, r: number, z: number): V3 => [cx + Math.sin(a) * r, cy + Math.cos(a) * r, zc + z], bulge = (r: number) => D + 0.055 * (1 - r / R);
  for (let j = 0; j < N; j++) { const a = (j / N) * PI * 2, b = ((j + 1) / N) * PI * 2, c = j % 2 ? paint : dk(paint, 1.14); facet(g, [at(a, R, D), at(b, R, D), at(b, R, -D), at(a, R, -D)], c); for (const e of [1, -1]) { const q: V3[] = [at(0, 0, e * bulge(0)), at(b, R, e * D), at(a, R, e * D)]; facet(g, e > 0 ? q : q.reverse(), dk(hull, 0.93 + (j % 2) * 0.07)); }
    const y = cy + Math.cos(a + 0.2) * R; if (y > 0.2) for (const z of [-0.066, 0.066]) { const w = 0.15, m = (a + b) / 2, p = (o: number, v: number, u: number) => at(m + o * w, R * 0.976 + v, z + u); facet(g, [p(-1, 0.002, 0.045), p(1, 0.002, 0.045), p(1, 0.002, -0.045), p(-1, 0.002, -0.045)], joint); facet(g, [p(-0.78, 0.004, 0.036), p(0.78, 0.004, 0.036), p(0.78, 0.004, -0.036), p(-0.78, 0.004, -0.036)], LIT, true); } }
  const n = 26, sp = (i: number): [number, number] => [PI + s * (i / n) * 4.6 * PI * -1, R * (0.94 - 0.84 * (i / n))]; for (const e of [1, -1]) for (let i = 0; i < n; i++) { const [a, r] = sp(i), [b, q] = sp(i + 1), t = 0.02 * (1 - i / n) + 0.007, o = (A: number, rr: number) => at(A, Math.max(0.001, rr), e * (bulge(rr) + 0.003)), v = [o(a, r), o(b, q), o(b, q - t), o(a, r - t)]; facet(g, e * s > 0 ? v : v.reverse(), i % 9 === 8 ? hull : e > 0 ? paint : dk(paint, 0.9)); const l = [o(a, r - t), o(b, q - t), o(b, q - t - 0.006), o(a, r - t - 0.006)]; facet(g, e * s > 0 ? l : l.reverse(), neon, 'neon'); }
  // le cou, le collier, la tête et ses cornes
  g.tube([s * 0.25, 0.04, zc], [s * 0.36, 0.19, zc], 0.056, hull, false, 8); g.add(new THREE.TorusGeometry(0.058, 0.012, 5, 10).rotateX(PI / 2).rotateZ(-s * 0.63), s * 0.318, 0.135, zc, TEAM_A); g.ball(0.068, s * 0.375, 0.225, zc, hull, false, 1.1, 0.95, 1, 1); for (const e of [-1, 1]) { g.tube([s * 0.375, 0.26, zc + e * 0.03], [s * 0.385, 0.345, zc + e * 0.052], 0.0085, joint, false, 5); eye(g, s * 0.387, 0.362, zc + e * 0.056, 0.026, s * 0.75, neon); } const q = g.sub(s * 0.375, zc, s * 0.85); q.shell('rlbdt', 0.04, 0.006, 0.002, 0, 0.2, 0.0725, DARK, false, 0.12); for (const e of [-1, 1]) q.ball(0.012, e * 0.034, 0.212, 0.063, 0xf0a0a8);
  porch(h, cx, 0.02, 0.12); pennant(g, cx - s * 0.05, cy + R - 0.006, zc, -s);
}
/** 3, le bernard-l'ermite : la coquille à étages, la bête qui passe la tête et les pinces */
function hermit(h: Beast) {
  const { g, side: s, hull, paint, neon, k } = h, zc = -0.13, cx = -s * 0.1, red = RED[k], W: Egg[] = []; let r = 0.235, x = cx, y = 0.1, z = zc; for (let i = 0; i < 5; i++) { W.push({ x, y, z, a: r, b: r * 0.62, c: r }); y += r * 0.56; x -= s * r * 0.1; z -= r * 0.06; r *= 0.7; }
  W.forEach((E, i) => { const n = 13 - i * 2; egg(g, E, -0.5, i === 4 ? PI / 2 : 1.05, 3, n, (a, j) => (a === 2 ? dk(paint, 0.86) : (j + i) % 2 ? paint : hull), i < 3 ? (a, j) => a === 1 && (j + i) % 2 === 1 && !(i === 0 && (j < 2 || j === 12)) : undefined); if (i) g.wall(E.a * 0.99, E.a * 1.03, 0.008, n, E.x, E.y - E.b * 0.42, E.z, neon, 'neon'); }); g.cone(0.022, 0.06, 6, W[4].x, W[4].y + W[4].b - 0.004, W[4].z, WHITE);
  // la bête : le corps, les yeux au bout de leurs tiges, les deux pinces, les pattes
  const bx = s * 0.23, bz = 0.02; g.ball(0.095, bx, 0.09, bz, red, false, 1.05, 0.85, 1, 1); g.add(new THREE.TorusGeometry(0.083, 0.011, 4, 10).rotateY(s * 0.6), bx - s * 0.02, 0.1, bz - 0.03, TEAM_A); for (const e of [-1, 1]) { const u = bx + s * 0.02 + e * 0.032; g.tube([u, 0.15, bz + 0.02], [u + e * 0.008, 0.235, bz + 0.035], 0.008, dk(red, 0.8), false, 5); eye(g, u + e * 0.008, 0.252, bz + 0.038, 0.026, s * 0.35, neon); g.tube([u + e * 0.012, 0.15, bz + 0.05], [u + e * 0.075, 0.235, bz + 0.09], 0.003, dk(red, 0.75), false, 3); }
  const j = g.sub(bx, bz, s * 0.4); j.shell('rlbdt', 0.045, 0.007, 0.002, 0, 0.075, 0.0955, DARK); const claw = (X: number, Z: number, ry: number, K: number, Y: number) => { const c = new Lean(g.p, X, Z, ry, K, g.base + Y); c.ball(0.05, 0, 0.05, 0, red, false, 1.15, 0.9, 0.7, 1); for (const e of [-1, 1]) for (const d of [1, -1]) { const q: V3[] = [[e * 0.012, 0.075, d * 0.022], [e * 0.058, 0.06, d * 0.018], [e * 0.052, 0.13, d * 0.012], [e * 0.008, 0.158, d * 0.008]], o: V3[] = [[e * 0.058, 0.06, 0.018], [e * 0.058, 0.06, -0.018], [e * 0.052, 0.13, -0.012], [e * 0.052, 0.13, 0.012]], i: V3[] = [[e * 0.012, 0.075, 0.022], [e * 0.012, 0.075, -0.022], [e * 0.008, 0.158, -0.008], [e * 0.008, 0.158, 0.008]]; facet(c, e * d > 0 ? q : q.reverse(), dk(red, d > 0 ? 1.12 : 0.9)); if (d > 0) { facet(c, e > 0 ? o : o.reverse(), dk(red, 0.95)); facet(c, e > 0 ? i.reverse() : i, 0xf6e0c8); } } };
  g.tube([bx + s * 0.07, 0.08, bz + 0.03], [s * 0.385, 0.09, 0.1], 0.02, dk(red, 0.85), false, 6); claw(s * 0.39, 0.115, s * 0.25, 1, 0.07); g.tube([bx - s * 0.04, 0.07, bz + 0.07], [s * 0.15, 0.06, 0.15], 0.018, dk(red, 0.85), false, 6); claw(s * 0.145, 0.16, -s * 0.1, 0.72, 0.03); for (const [a, b] of [[0.42, -0.04], [0.44, -0.12], [0.4, -0.2]]) { g.tube([s * 0.26, 0.07, b + 0.02], [s * (a - 0.04), 0.11, b], 0.011, red, false, 5); g.tube([s * (a - 0.04), 0.11, b], [s * a, 0, b + 0.01], 0.009, dk(red, 0.8), false, 5); }
  porch(h, cx, 0.03, 0.14, 0.19, -s);
}
/** 1, la coccinelle : la coque rouge à points, chaque point est un hublot ; `open` : les élytres ouverts */
function ladybird(h: Beast) {
  const { g, side: s, joint, neon, k } = h, red = RED[k], E: Egg = { x: 0, y: 0.05, z: -0.13, a: 0.275, b: 0.285, c: 0.27 }, open = h.scene; skirt(g, E, 0.05, joint, neon, 16);
  const SP: [number, number, number][] = [[0.62, 0.42, 0.06], [1.15, 0.86, 0.052], [1.62, 0.32, 0.06], [2.15, 0.78, 0.055], [2.66, 0.34, 0.056], [0.42, 1.02, 0.042]];
  if (open) { egg(g, { ...E, a: 0.2, b: 0.2, c: 0.23 }, 0, PI / 2, 3, 12, (i) => dk(joint, 1.15 + i * 0.15), (i, j) => i === 0 && j % 2 === 1); g.shell('b', 0.36, 0.03, 0.42, 0, 0.03, E.z, joint); }
  for (const e of [-1, 1]) {
    // une élytre : la demi-coque, tournée autour de son épaule quand la bête s'envole
    const a = open ? e * 0.95 : 0, py = E.y + E.b * 0.8, turn: Turn = (p) => { const x = p[0], y = p[1] - py; return [x * Math.cos(a) - y * Math.sin(a), py + x * Math.sin(a) + y * Math.cos(a), p[2] - (open ? 0.02 : 0)]; }, n = 8, dt = PI / n, R = 5;
    for (let i = 0; i < R; i++) for (let j = 0; j < n; j++) { const t0 = e > 0 ? j * dt : -(j + 1) * dt, e0 = (i * PI) / 2 / R, e1 = e0 + PI / 2 / R, q = [on(E, t0, e0), on(E, t0 + dt, e0), ...(i < R - 1 ? [on(E, t0 + dt, e1)] : []), on(E, t0, e1)].map(turn); facet(g, q, dk(red, 0.92 + i * 0.035)); if (open) facet(g, [...q].reverse(), dk(red, 0.6)); }
    for (const [t, l, r] of SP) { spot(g, E, e * t, l, r, 10, 0.003, DARK, false, turn); spot(g, E, e * t, l, r * 0.72, 10, 0.0045, LIT, true, turn); }
    if (open) { const w = (x: number, y: number, z: number): V3 => [e * x, y, z]; cloth(g, e > 0 ? [w(0.05, 0.25, -0.05), w(0.4, 0.26, -0.12), w(0.47, 0.25, -0.2), w(0.42, 0.24, -0.3), w(0.06, 0.24, -0.2)].reverse() : [w(0.05, 0.25, -0.05), w(0.4, 0.26, -0.12), w(0.47, 0.25, -0.2), w(0.42, 0.24, -0.3), w(0.06, 0.24, -0.2)], PALE, 0.86); }
    for (const [z, d] of [[-0.02, 0.05], [-0.13, 0], [-0.24, -0.05]]) { g.tube([e * 0.2, 0.05, z], [e * 0.325, open ? 0.02 : 0.07, z + d], 0.011, joint, false, 5); g.tube([e * 0.325, open ? 0.02 : 0.07, z + d], [e * 0.35, open ? -0.05 : 0, z + d * 1.3], 0.009, joint, false, 5); }
  }
  if (!open) { const q = (e: number, x: number, sg: number): V3 => [x, E.y + (E.b + 0.003) * Math.sin(e), E.z + sg * (E.c + 0.003) * Math.cos(e)]; for (const sg of [1, -1]) for (let i = 0; i < 6; i++) { const a = (i * PI) / 12, b = a + PI / 12, r = [q(a, -0.008, sg), q(a, 0.008, sg), q(b, 0.008, sg), q(b, -0.008, sg)]; facet(g, sg > 0 ? r : r.reverse(), DARK); } pennant(g, 0, E.y + E.b - 0.004, E.z, s); }
  // la tête, qui sert d'entrée
  const T: Egg = { x: 0, y: 0.05, z: 0.09, a: 0.16, b: 0.215, c: 0.1 }; egg(g, T, 0, PI / 2, 4, 12, (i) => dk(joint, 0.9 + i * 0.12)); skirt(g, T, 0.05, joint, neon, 10); for (const e of [-1, 1]) { eye(g, e * 0.092, 0.205, 0.145, 0.036, e * 0.35, neon); g.tube([e * 0.045, 0.25, 0.09], [e * 0.1, 0.35, 0.13], 0.0055, joint, false, 4); g.ball(0.015, e * 0.102, 0.358, 0.132, neon, 'neon'); } porch(h, 0, 0.1, 0.2, 0.185, s);
}
/** 4, le bourdon : les rayures, le col de fourrure blanche, les ailes de verre */
function bumble(h: Beast) {
  const { g, side: s, joint, neon, k } = h, yel = [0xf2c234, 0xf0a030, 0xf2d86a, 0xf0b848][k], open = h.scene, c: V3 = [0, 0.25, -0.12], B: Egg = { x: 0, y: 0, z: 0, a: 0.235, b: 0.31, c: 0.215 }, turn: Turn = (p) => [c[0] + p[0], c[1] - p[2], c[2] + p[1]];
  egg(g, B, -PI / 2, PI / 2, 9, 14, (i) => (i % 2 ? dk(DARK, 1.05) : yel), (i, j) => i % 2 === 0 && i > 1 && i < 7 && [3, 4, 10, 11].includes(j), turn); for (let i = 0; i < 13; i++) { const a = -PI * 0.68 + (i / 12) * PI * 1.36; g.ball(0.05 + (i % 2) * 0.006, Math.sin(a) * 0.175, 0.25 + Math.cos(a) * 0.16, 0.055 + (i % 2) * 0.012, dk(WHITE, 1 - (i % 2) * 0.05)); }
  g.add(new THREE.ConeGeometry(0.03, 0.09, 6).rotateX(-PI / 2), 0, 0.25, -0.455, STEEL); if (!open) g.shell('b', 0.24, 0.07, 0.3, 0, 0, -0.12, joint);
  // les ailes
  for (const e of [-1, 1]) for (const [y0, z0, L, up, bk] of open ? [[0.44, -0.06, 0.4, 0.1, 0.02], [0.42, -0.17, 0.3, 0.02, -0.12]] : [[0.44, -0.08, 0.26, 0.2, -0.1], [0.42, -0.18, 0.2, 0.13, -0.16]]) {
    const w = 0.075, at = (u: number, v: number): V3 => [e * (0.05 + u * L), y0 + u * up, z0 + u * bk + v * w], q = [at(0, 0.25), at(0.35, 0.85), at(0.75, 0.95), at(1, 0.35), at(0.95, -0.5), at(0.6, -0.95), at(0.2, -0.6), at(0, -0.2)]; cloth(g, e > 0 ? q : [...q].reverse(), PALE, 0.88); g.tube(q[0], q[2], 0.004, neon, 'neon', 3); g.tube(q[2], q[3], 0.004, neon, 'neon', 3); g.tube(at(0, 0), at(0.9, -0.1), 0.0045, joint, false, 3); }
  // la tête : les gros yeux à facettes, les antennes, le sourire ; les pattes
  g.ball(0.115, 0, 0.27, 0.145, DARK, false, 1.05, 0.95, 0.7, 1); for (const e of [-1, 1]) { eye(g, e * 0.062, 0.3, 0.2, 0.038, e * 0.3, neon); g.tube([e * 0.035, 0.36, 0.15], [e * 0.08, 0.44, 0.2], 0.0055, joint, false, 4); g.ball(0.015, e * 0.082, 0.448, 0.202, neon, 'neon'); for (const z of [-0.02, -0.13, -0.24]) { g.tube([e * 0.15, 0.12, z], [e * 0.25, open ? 0.06 : 0.09, z], 0.012, DARK, false, 5); g.tube([e * 0.25, open ? 0.06 : 0.09, z], [e * 0.265, open ? -0.03 : 0, z + 0.015], 0.009, DARK, false, 5); } } g.shell('rlbdt', 0.05, 0.007, 0.002, 0, 0.238, 0.2225, WHITE);
  porch(h, 0, 0.05, 0.19, 0.185, s); if (!open) pennant(g, 0, 0.46, -0.13, s);
}
/** 2, le hérisson : les piquants à pointe allumée, le museau clair, la porte au milieu du flanc */
function hedgehog(h: Beast) {
  const { g, side: s, hull, joint, neon, paint } = h, E: Egg = { x: -s * 0.05, y: 0.04, z: -0.13, a: 0.31, b: 0.3, c: 0.235 }, N = 16, brown = dk(paint, 0.82); skirt(g, E, 0.04, joint, neon, 16);
  egg(g, E, 0, PI / 2, 4, N, (i, j) => dk(brown, 0.9 + ((i + j) % 2) * 0.1), (i, j) => i === 0 && [2, 14, 6, 8, 10].includes(j)); const nose = (t: number) => Math.cos(t - (s * PI) / 2);
  for (let r = 0; r < 6; r++) { const e = 0.2 + r * 0.235, n = [17, 16, 14, 11, 8, 4][r]; for (let i = 0; i < n; i++) { const t = ((i + (r % 2) * 0.5) / n) * PI * 2 - PI; if (r < 2 && (Math.abs(t) < 0.5 || r === 0) && !(r === 1 && Math.abs(t) >= 0.5)) continue; if (r < 4 && nose(t) > 0.72) continue; quill(g, E, t, e + (H(i, r + 3) - 0.5) * 0.08, 0.095 + H(i, r) * 0.03, 0.026, r % 2 ? 0xe8d8b8 : dk(paint, 1.1), neon); } }
  // la tête : le museau, la truffe, l'œil, l'oreille, l'écharpe ; les pattes
  const x = s * 0.25, T: Egg = { x, y: 0.12, z: -0.11, a: 0.13, b: 0.125, c: 0.13 }; egg(g, T, -PI / 3, PI / 2, 4, 12, (i) => dk(hull, 0.92 + i * 0.03)); g.add(new THREE.CylinderGeometry(0.018, 0.075, 0.11, 9, 1, true).rotateZ((-s * PI) / 2), s * 0.4, 0.105, -0.11, hull); g.ball(0.026, s * 0.462, 0.108, -0.11, DARK, false, 1, 1, 1, 1); for (const e of [-1, 1]) { eye(g, s * 0.325, 0.175, -0.11 + e * 0.075, 0.026, e > 0 ? s * 0.6 : PI - s * 0.6, neon); g.ball(0.032, s * 0.24, 0.24, -0.11 + e * 0.07, dk(hull, 0.9), false, 0.6, 1, 1); for (const u of [-0.25, 0.17]) g.ball(0.038, u, 0.018, -0.13 + e * 0.2, dk(hull, 0.82), false, 1.2, 0.7, 1); } g.add(new THREE.TorusGeometry(0.118, 0.014, 5, 12).rotateY(PI / 2), s * 0.19, 0.12, -0.11, TEAM_A);
  porch(h, -s * 0.05, 0.03, 0.15, 0.2, -s);
}
/** 5, le poisson-globe : la boule sur son pied, les gros yeux, la bouche ronde en haut des marches */
function puffer(h: Beast) {
  const { g, side: s, hull, joint, neon, k } = h, E: Egg = { x: 0, y: 0.34, z: -0.13, a: 0.225, b: 0.205, c: 0.225 }, col = [0xf0b83a, 0x4ab0b0, 0xf08a5a, 0x7a8ad0][k], N = 14;
  g.cup(0.09, 0.15, 0.1, 10, 0, 0, -0.13, joint); g.wall(0.135, 0.14, 0.012, 10, 0, 0.03, -0.13, neon, 'neon'); g.wall(0.075, 0.09, 0.06, 10, 0, 0.1, -0.13, hull); egg(g, E, -PI / 2, PI / 2, 8, N, (i, j) => (i < 3 ? dk(WHITE, 0.9 + i * 0.04) : dk(col, 0.88 + i * 0.03 + (j % 2) * 0.05)), (i, j) => i === 4 && [3, 4, 5, 9, 10, 11, 7].includes(j));
  for (let r = 0; r < 5; r++) { const e = -0.62 + r * 0.42, n = [8, 11, 11, 9, 5][r]; for (let i = 0; i < n; i++) { const t = ((i + (r % 2) * 0.5) / n) * PI * 2 - PI; if (Math.abs(t) < [0.6, 1.0, 1.15, 0.5, 0][r]) continue; quill(g, E, t, e, 0.055 + H(i, r) * 0.014, 0.015, r < 2 ? WHITE : dk(col, 1.15), neon); } } quill(g, E, 0, 1.5, 0.06, 0.016, dk(col, 1.15), neon);
  // les yeux, la bouche ouverte, les nageoires
  for (const e of [-1, 1]) { eye(g, e * 0.125, 0.43, 0.035, 0.05, e * 0.45, neon); const w = (x: number, y: number, z: number): V3 => [e * x, y, z], q = [w(0.215, 0.36, -0.09), w(0.32, 0.42, -0.13), w(0.345, 0.35, -0.16), w(0.315, 0.28, -0.15), w(0.215, 0.31, -0.13)]; cloth(g, e > 0 ? q.reverse() : q, dk(col, 1.2), 0.85); } for (const [y, u] of [[0.42, 1], [0.24, -1]]) cloth(g, [[0, 0.34, -0.34], [0, y + u * 0.02, -0.47], [0, 0.34 + u * 0.03, -0.42]], dk(col, 1.15), 0.9); cloth(g, [[0, 0.53, -0.08], [0, 0.6, -0.17], [0, 0.57, -0.26], [0, 0.48, -0.26]], dk(col, 1.2), 0.9);
  const z = 0.092, y = 0.275; g.add(new THREE.CylinderGeometry(0.07, 0.085, 0.05, 11, 1, true).rotateX(PI / 2), 0, y, z - 0.015, dk(col, 1.1)); g.add(new THREE.TorusGeometry(0.066, 0.017, 5, 12), 0, y, z + 0.012, 0xf09a9a); g.add(new THREE.CircleGeometry(0.06, 11), 0, y, z + 0.008, LIT, true); bar(g, 0, y - 0.055, 0, y + 0.055, 0.006, z + 0.011, DARK); g.shell('b', 0.036, 0.034, 0.006, s * 0.115, y - 0.03, z - 0.01, TEAM_EMBLEM);
  // les marches, leur rampe allumée
  for (let i = 0; i < 6; i++) g.shell('bd', 0.12, 0.016, 0.052, 0, 0.196 - i * 0.034, z + 0.045 + i * 0.044, i ? dk(hull, 0.98 - (i % 2) * 0.06) : hull); for (const e of [-1, 1]) { cloth(g, [[e * 0.061, 0.0, z + 0.03], [e * 0.061, 0.0, z + 0.27], [e * 0.061, 0.03, z + 0.29], [e * 0.061, 0.212, z + 0.05], [e * 0.061, 0.212, z + 0.02]], dk(hull, 0.85), 0.9); g.tube([e * 0.062, 0.27, z + 0.05], [e * 0.062, 0.09, z + 0.28], 0.0045, neon, 'neon', 4); g.tube([e * 0.062, 0.02, z + 0.28], [e * 0.062, 0.09, z + 0.28], 0.004, STEEL, false, 3); }
}

/** Salade : le cœur, ses feuilles ; `eaten` : il n'en reste que le trognon */
function salad(f: Lean, x: number, z: number, k = 1, eaten = false, y = 0) { if (eaten) { f.wall(0.012 * k, 0.015 * k, 0.018 * k, 5, x, y, z, 0xd8e8b0); f.add(new THREE.CircleGeometry(0.012 * k, 5).rotateX(-PI / 2), x, y + 0.0185 * k, z, 0xeef4d0); return; } f.wall(0.045 * k, 0.018 * k, 0.03 * k, 7, x, y + 0.002, z, 0x8ed05a); f.add(new THREE.CylinderGeometry(0.044 * k, 0.017 * k, 0.03 * k, 7, 1, true).scale(-1, 1, 1), x, y + 0.017 * k, z, 0x74b84a); f.ball(0.028 * k, x, y + 0.028 * k, z, 0xb4e47a); }
/** Le jardin : les bornes et leurs panneaux de verre, l'allée, le mât, l'arbre rond, un coin à chacun */
function garden(h: Beast) {
  const { f, v, k, side: s, neon, joint, scene } = h, dx = [-s * 0.06, 0, -s * 0.05, -s * 0.1, 0, 0][v], z = 0.455, front = v === 5 ? 1 : scene ? 2 : 4;
  for (let i = 0; i < front; i++) f.shell('b', 0.1, 0.007, 0.046, dx, 0, 0.432 - i * 0.058, dk(0xdfe6ea, 0.93 + (i % 2) * 0.07)); for (const e of [-1, 1]) { const a = dx + e * 0.08, b = e * 0.465, w = Math.abs(b - a), n = 3; for (let i = 0; i < n; i++) { const u = a + ((b - a) * (i + 0.5)) / n; cloth(f, [[u - w / n / 2 + 0.01, 0.008, z], [u + w / n / 2 - 0.01, 0.008, z], [u + w / n / 2 - 0.01, 0.055, z], [u - w / n / 2 + 0.01, 0.055, z]], PALE, 0.88); } for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.shell('b', 0.014, 0.062, 0.014, u, 0, z, joint); f.shell('b', 0.016, 0.009, 0.016, u, 0.062, z, neon, 'neon'); }
    f.shell('b', 0.034, 0.03, 0.3, e * 0.455, 0, 0.26, joint); for (let i = 0; i < 4; i++) f.ball(0.026, e * 0.455, 0.042, 0.15 + i * 0.073, LEAFS[i % 2]); }
  mast(f, -s * 0.435, 0.07, 0.42, s * 0.13, 0.08, 0.02, WHITE); const tx = -s * 0.36; f.wall(0.011, 0.015, 0.13, 6, tx, 0, -0.43, 0xe8ecee); f.ball(0.082, tx, 0.19, -0.42, LEAFS[0], false, 1, 1, 1, 1); f.add(new THREE.TorusGeometry(0.086, 0.004, 3, 14).rotateX(PI / 2), tx, 0.18, -0.42, neon, 'neon'); f.shell('b', 0.22, 0.045, 0.06, s * 0.12, 0, -0.455, joint); f.shell('b', 0.222, 0.006, 0.062, s * 0.12, 0.03, -0.455, neon, 'neon'); for (let i = 0; i < 4; i++) f.ball(0.02, s * 0.12 - 0.08 + i * 0.053, 0.055, -0.455, LEAFS[(i + 1) % 2]);
  if (scene) return; const x = s * 0.27, g = 0.33;
  if (k === 0) { // le scooter sans roues
    const q = f.sub(x, g, 0.4); q.ball(0.034, 0, 0.055, 0, RED[(v + 1) % 4], false, 2, 0.7, 0.7); q.shell('b', 0.055, 0.014, 0.028, -0.022, 0.074, 0, DARK); q.tube([0.046, 0.06, 0], [0.03, 0.11, 0], 0.0045, STEEL, false, 3); q.shell('', 0.008, 0.007, 0.06, 0.03, 0.108, 0, DARK); q.shell('t', 0.1, 0.006, 0.024, 0, 0.018, 0, neon, 'neon');
  } else if (k === 1) { // le chien-robot et sa niche
    f.shell('b', 0.09, 0.05, 0.08, x + s * 0.04, 0, g - 0.03, h.hull); f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 9, 1, false, -PI / 2, PI).rotateX(-PI / 2), x + s * 0.04, 0.05, g - 0.03, h.paint); f.add(new THREE.CircleGeometry(0.026, 8), x + s * 0.04, 0.042, g + 0.011, DARK); const q = f.sub(x - s * 0.06, g + 0.03, -s * 0.5); q.shell('b', 0.03, 0.026, 0.06, 0, 0.022, 0, WHITE); q.shell('', 0.03, 0.026, 0.028, 0, 0.044, 0.036, WHITE); q.shell('rlbdt', 0.022, 0.008, 0.002, 0, 0.055, 0.051, neon, 'neon'); for (const e of [-1, 1]) { q.shell('b', 0.008, 0.022, 0.01, e * 0.01, 0, 0.02, STEEL); q.shell('b', 0.008, 0.022, 0.01, e * 0.01, 0, -0.02, STEEL); q.shell('b', 0.008, 0.016, 0.006, e * 0.011, 0.07, 0.03, DARK); } q.tube([0, 0.045, -0.03], [0, 0.075, -0.045], 0.003, DARK, false, 3);
  } else if (k === 2) { // la table basse et ses poufs
    f.cyl(0.05, 0.05, 0.008, 10, x, 0.045, g, WHITE); f.wall(0.008, 0.022, 0.045, 6, x, 0, g, joint); f.add(new THREE.TorusGeometry(0.05, 0.003, 3, 12).rotateX(PI / 2), x, 0.048, g, neon, 'neon'); for (const e of [-1, 1]) f.ball(0.03, x + e * 0.088, 0.02, g, RED[(k + v) % 4], false, 1, 0.7, 1); f.cup(0.011, 0.008, 0.018, 6, x, 0.053, g, h.paint);
  } else for (let i = 0; i < 3; i++) { const a = x + (i - 1) * 0.07, b = g + (i % 2) * 0.05; f.wall(0.01, 0.014, 0.04 + i * 0.012, 6, a, 0, b, 0xf0ece0); f.add(new THREE.SphereGeometry(0.034, 8, 3, 0, PI * 2, 0, PI / 2), a, 0.036 + i * 0.012, b, neon, 'neon'); } // les lampes champignons
  for (let i = 0; i < 4; i++) { const u = -s * (0.26 + i * 0.042); f.tube([u, 0, 0.36], [u, 0.03 + (i % 2) * 0.012, 0.36], 0.003, LEAFS[0], false, 3); f.add(new THREE.OctahedronGeometry(0.015, 0), u, 0.042 + (i % 2) * 0.012, 0.36, BLOOM[(i + k) % 6]); }
}

const someone = (h: Beast, x: number, z: number, ry: number, k: number, body: number, o: FolkO) => folk(h.K, h.f.sub(x, z, ry, k), 0, 0, 0, body, { ...o, y: (o.y ?? 0) / k });
/** La salade : le potager du voisin, presque fini ; la feuille qui dépasse encore de la bouche */
function sceneSalad(h: Beast) {
  const { f, g, side: s, neon, v } = h; f.shell('b', 0.6, 0.012, 0.13, s * 0.12, 0, 0.36, 0x8a6446); for (let i = 0; i < 8; i++) { const u = s * (0.39 - (i % 4) * 0.075 - Math.floor(i / 4) * 0.01), z = 0.33 + Math.floor(i / 4) * 0.06; salad(f, u, z, 0.95, true, 0.012); } salad(f, -s * 0.12, 0.335, 1, false, 0.012); salad(f, -s * 0.13, 0.395, 1, true, 0.012);
  const leaf = (q: Lean, x: number, y: number, z: number, L: number) => { const at = (a: number, b: number, d: number): V3 => [x + a, y + b, z + d]; cloth(q, [at(0, 0.004, 0), at(L * 0.3, -L * 0.42, 0.012), at(L * 0.75, -L * 0.5, 0.02), at(L * 1.05, -L * 0.2, 0.02), at(L * 0.95, L * 0.25, 0.012), at(L * 0.45, L * 0.3, 0)], 0x8ed05a, 0.85); q.tube(at(0, 0, 0.002), at(L * 0.95, -L * 0.08, 0.022), 0.0045, 0xd8f0b0, false, 3); };
  if (v === 0) { const q = g.sub(s * 0.41, -0.07, -s * 0.2); leaf(q, 0, 0.205, 0.01, 0.14); leaf(q.sub(0, 0, PI * 0.8), 0, 0.2, 0, 0.09); } else { salad(f, s * 0.4, 0.13, 1.35, false, 0.215); salad(f, s * 0.145, 0.165, 1, false, 0.13); leaf(g.sub(s * 0.27, 0.125, 0.2), -0.03, 0.08, 0, 0.09); }
  // le voisin, sa bêche ; les traces qui le renseignent
  const q = someone(h, -s * 0.28, 0.34, s * 0.75, 1, 0x4a7ab0, { hat: 'brim', hatColor: 0xe8cc7a, beard: [WHITE, 0.03], L: [-0.05, 0.2, 0.02], R: [0.05, 0.2, 0.02], legs: 0x6a5a48 }); q.tube([0.055, 0.02, 0.03], [0.05, 0.27, 0.02], 0.004, C.wood, false, 4); q.shell('', 0.036, 0.045, 0.005, 0.0565, 0.0, 0.031, STEEL); for (let i = 0; i < 4; i++) f.shell('rlbdf', 0.05, 0.001, 0.045, s * (0.3 + (i % 2) * 0.02), 0.003, 0.27 - i * 0.052, neon, 'neon');
}
/** Le départ : la maison en l'air, le sergent pendu au paillasson, la famille et la gamelle oubliée en bas */
function sceneLift(h: Beast, up: number) {
  const { f, side: s, neon, joint, hull } = h, z = h.v === 1 ? 0.235 : 0.225; f.cup(0.2, 0.225, 0.022, 14, 0, 0, -0.13, joint); f.cyl(0.17, 0.17, 0.006, 14, 0, 0.022, -0.13, dk(hull, 0.8)); f.add(new THREE.TorusGeometry(0.19, 0.005, 3, 16).rotateX(PI / 2), 0, 0.024, -0.13, neon, 'neon'); for (const [a, b] of [[-0.09, -0.05], [0.08, -0.16], [0.02, -0.02]]) { f.tube([a, 0.028, b], [a + 0.015, 0.09, b + 0.01], 0.006, [0xe2483a, 0xf0c234, 0x3a9ab4][Math.round(a * 50 + 10) % 3], false, 4); f.add(new THREE.OctahedronGeometry(0.012, 0), a + 0.016, 0.097, b + 0.011, LIT, true); }
  // lui
  const q = folk(h.K, f, 0, z + 0.03, PI, SUIT, { y: up - 0.215, legs: 0x8ab0d8, L: [-0.034, up + 0.004, 0.018], R: [0.034, up + 0.004, 0.018], step: 0.03 }); q.shell('b', 0.042, 0.013, 0.042, 0.004, up - 0.215 + 0.178, -0.001, TEAM_A, false, -0.14); f.shell('', 0.12, 0.008, 0.06, 0, up - 0.004, z + 0.008, 0xb48a5e);
  // eux : elle lui tend sa gamelle, le petit fait au revoir ; la boîte aux lettres
  const w = someone(h, s * 0.17, 0.36, -s * 2.0, 1, 0xe08a9a, { skirt: 0xb85a72, hair: 0x5a3a24, L: [-0.02, 0.2, 0.05], R: [0.02, 0.2, 0.05] }); w.shell('', 0.045, 0.03, 0.03, 0, 0.205, 0.055, 0x3a9ab4); w.shell('', 0.03, 0.006, 0.006, 0, 0.243, 0.055, DARK); someone(h, -s * 0.15, 0.38, s * 2.4, 0.72, 0xf0c234, { legs: 0x4a6ab0, L: [-0.05, 0.13, 0.02], R: [0.05, 0.22, 0.01] });
}
/** Le ballon perdu : tout ce qui s'est piqué sur la maison, et ceux qui le réclament */
function sceneStuck(h: Beast) {
  const { f, g, side: s, neon, v } = h, E: Egg = v === 2 ? { x: -s * 0.05, y: 0.04, z: -0.13, a: 0.31, b: 0.3, c: 0.235 } : { x: 0, y: 0.34, z: -0.13, a: 0.225, b: 0.205, c: 0.225 }, at = (t: number, e: number, o = 0.075) => on(E, t, e, o);
  let p = at(v === 2 ? -s * 0.35 : s * 0.55, v === 2 ? 0.98 : 0.95, 0.07); g.ball(0.05, ...p, WHITE, false, 1, 1, 1, 1); for (const [a, b] of [[0.2, 0.3], [1.3, 0.1], [-0.9, 0.5], [0.3, -0.7], [0.6, 1.3], [2.6, 0.4]]) spot(g, { x: p[0], y: p[1], z: p[2], a: 0.047, b: 0.047, c: 0.047 }, a, b, 0.016, 5, 0.002, DARK);
  p = at(v === 2 ? -s * 1.15 : -s * 0.75, v === 2 ? 0.75 : 0.9, 0.06); const z = g.sub(p[0], p[2], v === 2 ? -s * 0.9 : -s * 0.5); z.add(new THREE.CylinderGeometry(0.056, 0.056, 0.008, 12).rotateX(0.75), 0, p[1], 0, 0xe0a850); z.add(new THREE.CircleGeometry(0.047, 12).rotateX(0.75 - PI / 2), 0, p[1] + 0.0045, 0.0042, 0xe8603a); for (const [a, b] of [[0.018, 0.012], [-0.02, 0.016], [0.002, -0.022], [-0.024, -0.014], [0.028, -0.014]]) z.add(new THREE.CircleGeometry(0.0095, 6).rotateX(0.75 - PI / 2), a, p[1] + 0.0065 - b * 0.68 * -1, 0.0062 - b * 0.73, 0xf6e2a0);
  p = at(v === 2 ? s * 0.4 : PI, v === 2 ? 1.2 : 1.0, 0.07); g.shell('', 0.075, 0.06, 0.065, p[0], p[1] - 0.03, p[2], 0xc89a64, false, 0.3, 0.5); g.shell('', 0.077, 0.061, 0.012, p[0], p[1] - 0.0305, p[2], 0xe8d0a0, false, 0.3, 0.5);
  p = at(v === 2 ? -s * 2.3 : 0.15, v === 2 ? 0.9 : 1.35, 0.1); g.ball(0.05, p[0], p[1] + 0.13, p[2], RED[2], false, 1, 1.15, 1, 1); g.tube([p[0], p[1] - 0.03, p[2]], [p[0], p[1] + 0.075, p[2]], 0.002, WHITE, false, 3); for (const [t, e, c] of [[-s * 0.72, 0.42, WHITE], [s * 0.75, 0.7, 0xf6e8c0]] as [number, number, number][]) { p = at(t, e, 0.055); g.shell('', 0.044, 0.03, 0.004, p[0], p[1], p[2], c, false, 0.25, t * 0.8); }
  // les enfants, le facteur-robot
  const x = v === 2 ? -s * 0.26 : -s * 0.2; someone(h, x, 0.34, PI - s * 0.4, 0.78, 0x3a9ab4, { legs: 0x4a4a5a, L: [-0.05, 0.215, 0.015], R: [0.05, 0.215, 0.015] }); someone(h, x - s * 0.12, 0.38, PI - s * 0.8, 0.78, 0xe2708a, { skirt: 0xb84a68, long: true, L: [-0.035, 0.09, 0.03], R: [0.05, 0.215, 0.015] });
  const r = f.sub(s * 0.24, 0.35, PI + s * 0.5); r.wall(0.032, 0.04, 0.016, 8, 0, 0.006, 0, DARK); r.shell('t', 0.05, 0.005, 0.05, 0, 0.001, 0, neon, 'neon'); r.wall(0.026, 0.032, 0.08, 8, 0, 0.022, 0, 0xf0c234); r.shell('', 0.054, 0.044, 0.046, 0, 0.108, 0, WHITE); r.shell('rlbdt', 0.044, 0.016, 0.002, 0, 0.122, 0.024, DARK); for (const e of [-1, 1]) r.shell('rlbdt', 0.009, 0.009, 0.002, e * 0.012, 0.1255, 0.0255, neon, 'neon'); r.cyl(0.029, 0.029, 0.012, 8, 0, 0.152, 0, 0x3a5a9a); r.shell('', 0.05, 0.045, 0.026, 0, 0.045, -0.044, 0x8a5a34); r.tube([0.028, 0.095, 0], [0.034, 0.168, 0.014], 0.0065, STEEL, false, 4); r.tube([-0.028, 0.09, 0], [-0.036, 0.055, 0.03], 0.0065, STEEL, false, 4);
}

/** De loin : la silhouette de chaque bête, ses yeux, ses fenêtres */
function far(h: Beast, P: Parts, up: number) {
  const F = new Lean(P, 0, 0, 0, 1, 0), G = new Lean(P, 0, 0, 0, 1, up), { v, k, side: s, hull, paint, joint, neon, scene } = h, eyes = (x: number, y: number, z: number, d: number, r: number, ry = 0) => { const q = G.sub(x, z, ry); for (const e of [-1, 1]) { q.add(new THREE.OctahedronGeometry(r * 1.1, 0), e * d, y, 0, WHITE); q.shell('rlbdt', r, r, 0.002, e * d, y - r / 2, r + 0.001, neon, 'neon'); } }, body = (x: number, z: number, y: number, c: number) => { F.shell('bd', 0.062, 0.12, 0.05, x, y, z, c); F.shell('bd', 0.036, 0.045, 0.034, x, y + 0.12, z, 0xc89870); }, dor = (x: number, z: number) => { G.shell('bd', 0.13, 0.19, 0.1, x, 0, z - 0.05, hull); G.shell('rlbdt', 0.085, 0.15, 0.002, x, 0.012, z + 0.001, LIT, true); };
  if (v === 0) { const cx = -s * 0.06, cy = 0.285, R = 0.23, N = 8, at = (a: number, r: number, z: number): V3 => [cx + Math.sin(a) * r, cy + Math.cos(a) * r, -0.12 + z]; for (let j = 0; j < N; j++) { const a = (j / N) * PI * 2, b = ((j + 1) / N) * PI * 2; facet(G, [at(a, R, 0.15), at(b, R, 0.15), at(b, R, -0.15), at(a, R, -0.15)], j % 2 ? paint : dk(paint, 1.14)); for (const e of [1, -1]) { const q: V3[] = [at(0, 0, e * 0.2), at(b, R, e * 0.15), at(a, R, e * 0.15)]; facet(G, e > 0 ? q : q.reverse(), dk(hull, 0.94 + (j % 2) * 0.06)); } } for (const e of [1, -1]) for (const [r, z, c] of [[0.155, 0.172, paint], [0.11, 0.18, hull], [0.055, 0.195, paint]]) { const q: V3[] = []; for (let j = 0; j < 7; j++) q.push(at((-j / 7) * PI * 2, r, e * z)); facet(G, e > 0 ? q : q.reverse(), c); } G.shell('b', 0.66, 0.07, 0.24, 0, 0, -0.12, hull); G.shell('b', 0.1, 0.2, 0.1, s * 0.36, 0.07, -0.12, hull); eyes(s * 0.38, 0.36, -0.12, 0.05, 0.028, s * 0.75); dor(cx, 0.12); }
  else if (v === 3) { let r = 0.235, x = -s * 0.1, y = 0, z = -0.13; for (let i = 0; i < 4; i++) { G.wall(r * 0.62, r, r * 0.9, 6, x, y, z, i % 2 ? hull : paint); y += r * 0.78; x -= s * r * 0.1; z -= r * 0.06; r *= 0.72; } G.cone(r, r * 2, 6, x, y, z, paint); for (const e of [-1, 1]) G.sub(-s * 0.1, -0.13, e * 0.9).shell('rlbdt', 0.09, 0.07, 0.002, 0, 0.08, 0.205, LIT, true); G.ball(0.1, s * 0.23, 0.09, 0.02, RED[k], false, 1, 0.9, 1); eyes(s * 0.25, 0.25, 0.05, 0.035, 0.028, s * 0.3); G.shell('b', 0.1, 0.15, 0.05, s * 0.39, 0.08, 0.115, RED[k]); G.shell('b', 0.075, 0.11, 0.04, s * 0.145, 0.03, 0.16, RED[k]); dor(-s * 0.1, 0.14); }
  else if (v === 1) { const E: Egg = { x: 0, y: 0, z: -0.13, a: 0.28, b: 0.335, c: 0.275 }, n = 9; if (scene) { G.ball(0.23, 0, 0.12, -0.13, joint, false, 0.95, 1, 1.05); for (const e of [-1, 1]) { const q: V3[] = [[e * 0.03, 0.3, 0.05], [e * 0.3, 0.52, 0.02], [e * 0.42, 0.42, -0.14], [e * 0.3, 0.5, -0.32], [e * 0.03, 0.3, -0.34]]; cloth(G, e > 0 ? q : q.reverse(), RED[k], 0.7); } } else { egg(G, E, 0, PI / 2, 3, n, (i) => dk(RED[k], 0.94 + i * 0.05)); for (const t of [0.7, 1.7, 2.7]) for (const e of [-1, 1]) spot(G, E, e * t, 0.5, 0.055, 4, 0.02, LIT, true); } G.ball(0.15, 0, 0.12, 0.1, joint, false, 1.05, 1.1, 0.7); eyes(0, 0.205, 0.15, 0.09, 0.036); dor(0, 0.2); }
  else if (v === 4) { const B: Egg = { x: 0, y: 0, z: 0, a: 0.235, b: 0.31, c: 0.215 }, yel = [0xf2c234, 0xf0a030, 0xf2d86a, 0xf0b848][k]; egg(G, B, -PI / 2, PI / 2, 5, scene ? 6 : 8, (i) => (i % 2 ? DARK : yel), undefined, (p) => [p[0], 0.25 - p[2], -0.12 + p[1]]); for (const e of [-1, 1]) { const o = scene ? 0.1 : 0.2, L = scene ? 0.42 : 0.3, q: V3[] = [[e * 0.05, 0.44, -0.05], [e * L, 0.44 + o, -0.05], [e * L, 0.44 + o, -0.24], [e * 0.05, 0.43, -0.2]]; cloth(G, e > 0 ? q : q.reverse(), PALE, 0.88); G.sub(e * 0.225, -0.13, (e * PI) / 2).shell('rlbdt', 0.2, 0.06, 0.002, 0, 0.22, 0.014, LIT, true); } if (!scene) G.shell('b', 0.24, 0.07, 0.3, 0, 0, -0.12, joint); G.ball(0.11, 0, 0.27, 0.14, DARK); eyes(0, 0.3, 0.2, 0.062, 0.038); dor(0, 0.19); }
  else { const E: Egg = v === 2 ? { x: -s * 0.05, y: 0, z: -0.13, a: 0.32, b: 0.35, c: 0.245 } : { x: 0, y: 0.34, z: -0.13, a: 0.23, b: 0.21, c: 0.23 }, col = v === 2 ? dk(paint, 0.82) : [0xf0b83a, 0x4ab0b0, 0xf08a5a, 0x7a8ad0][k], n = scene ? 6 : 8; if (v === 2) egg(G, E, 0, PI / 2, 2, n, (i, j) => dk(col, 0.92 + ((i + j) % 2) * 0.12)); else { egg(G, E, -PI / 2, PI / 2, 4, 7, (i) => (i < 1 ? WHITE : dk(col, 0.92 + i * 0.05))); G.shell('tb', 0.17, 0.17, 0.17, 0, 0, -0.13, joint); }
    for (let i = 0; i < (scene ? 8 : 12); i++) { const t = (i / (scene ? 8 : 12)) * PI * 2 + 0.3, e = i % 2 ? 1.0 : 0.55, q = on(E, t, e, 0.09), r = on(E, t + 0.16, e, -0.01), u = on(E, t - 0.16, e, -0.01); if (v === 2 && Math.sin(t) * s > 0.75) continue; facet(G, [u, r, q], v === 2 ? 0xe8d8b8 : dk(col, 1.15)); facet(G, [r, u, q], v === 2 ? 0xe8d8b8 : dk(col, 1.15)); }
    for (const e of [-1, 1]) spot(G, E, e * 0.95, v === 2 ? 0.25 : -0.05, 0.05, 4, 0.02, LIT, true); if (v === 2) { G.ball(0.13, s * 0.26, 0.12, -0.11, hull); G.shell('', 0.12, 0.06, 0.07, s * 0.4, 0.075, -0.11, hull); eyes(s * 0.32, 0.18, -0.04, 0.0, 0.026, s * 0.6); dor(-s * 0.05, 0.15); } else { eyes(0, 0.43, 0.035, 0.125, 0.05); G.shell('bd', 0.12, 0.13, 0.12, 0, 0.21, 0.05, 0xf09a9a); G.shell('rlbdt', 0.09, 0.1, 0.002, 0, 0.225, 0.111, LIT, true); facet(G, [[-0.06, 0, 0.38], [0.06, 0, 0.38], [0.06, 0.21, 0.11], [-0.06, 0.21, 0.11]], hull); } }
  for (const e of [-1, 1]) { F.shell('b', 0.034, 0.055, 0.3, e * 0.455, 0, 0.26, LEAFS[0]); F.shell('bd', 0.36, 0.055, 0.012, e * 0.285, 0, 0.455, PALE); } F.ball(0.1, -s * 0.36, 0.17, -0.42, LEAFS[0]); F.shell('tbd', 0.012, 0.45, 0.012, -s * 0.435, 0, 0.07, WHITE); F.shell('tb', 0.13, 0.08, 0.006, -s * 0.36, 0.35, 0.07, TEAM_A);
  if (!scene) return; if (v % 3 === 0) { F.shell('b', 0.6, 0.02, 0.13, s * 0.12, 0, 0.36, 0x8a6446); body(-s * 0.28, 0.34, 0.05, 0x4a7ab0); F.add(new THREE.OctahedronGeometry(0.055, 0), v ? s * 0.4 : s * 0.42, v ? 0.26 : 0.2, v ? 0.13 : -0.06, 0x8ed05a); } else if (v % 3 === 1) { F.cup(0.2, 0.22, 0.03, 6, 0, 0, -0.13, joint); body(0, 0.26, up - 0.15, SUIT); body(s * 0.17, 0.36, 0.05, 0xe08a9a); body(-s * 0.15, 0.38, 0.0, 0xf0c234); } else { body(-s * 0.24, 0.34, 0.02, 0x3a9ab4); body(s * 0.24, 0.35, 0.03, 0xf0c234); F.ball(0.055, -s * 0.12, v === 2 ? 0.37 : 0.56, 0.02, WHITE); }
}

/** La maison-bête de la garnison (`v` de 0 à 11 : six bêtes, chacune en deux couleurs) */
export function beastHouse(p: Parts, K: ModelKit, v: number, scene = false) {
  const n = ((Math.round(v) % 12) + 12) % 12, alt = n > 5 ? 1 : 0, k = (n + alt * 2) % 4, T = TOWN5[([0, 1, 2, 1, 2, 0][n % 6] + alt) % 3], kind = (n % 6) % 3, up = scene && kind === 1 ? 0.27 : 0;
  const h: Beast = { K, f: new Lean(p, 0, 0, 0, 1, 0), g: new Lean(p, 0, 0, 0, 1, up), v: n % 6, k, side: k % 2 ? 1 : -1, hull: T.hull, paint: T.paint, joint: T.joint, neon: T.neon, scene };
  [snail, ladybird, hedgehog, hermit, bumble, puffer][h.v](h); garden(h); if (scene) { if (kind === 0) sceneSalad(h); else if (kind === 1) sceneLift(h, up); else sceneStuck(h); } if (K.far) far(h, K.far(), up);
}
