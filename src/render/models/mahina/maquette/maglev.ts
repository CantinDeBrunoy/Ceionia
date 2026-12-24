import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P2, P4, P5, cloth, dark } from '../kit';
import { canoeHull, cocotier, facet, fern, hen, lash, pig, pod, soil, soup, starRing, up } from '../pieces';
import { NIGHT, kid, lamp5, rope, still } from './frontForge';
import { trackAt, trackFar } from './station';

/**
 * La gare maglev des Mahina (2 × 2) façon maquette (lot 12g, 24 déc. 2026), âge 5 : l'îlot.
 * L'aimant des trains est si fort qu'il a soulevé la gare : un îlot de basalte, son fare, son cocotier et son jardin de taros,
 * amarré aux quatre coins comme une pirogue. Tout ce qui est en fer est venu se coller dessous : les marmites du cuisinier qui ne
 * lâche pas la sienne, un vélo, l'ancre d'un pêcheur (et le pêcheur, dans sa pirogue), le chef de gare par ses souliers ferrés,
 * la tête en bas, qui siffle quand même. On monte par des dalles qui flottent.
 * Voie et quais : `trackAt` de `station.ts`. L'îlot passe au-dessus de la caténaire (plus de 0,7)
 */
const PI = Math.PI, QY = 0.078, CX = -0.1, CZ = -0.44, RX = 0.74, RZ = 0.5, TOP = 1.2;
/** Le profil de l'îlot : [rayon, hauteur], du bord du dessus à la pointe */
const PROF: [number, number][] = [[1, TOP], [1.05, 1.13], [0.93, 1.01], [0.62, 0.87], [0.28, 0.77], [0, 0.72]];

/** Point de l'îlot : l'angle `a` (0 : vers +z), l'anneau `k`, un peu cabossé */
const rock = (a: number, k: number, i: number): V3 => { const [r, y] = PROF[k], j = k === 0 ? 1 : 1 + (H(i, k + 40) - 0.5) * 0.16, q = r * j; return [CX + Math.sin(a) * RX * q, y + (k ? (H(i, k + 50) - 0.5) * 0.05 : 0), CZ + Math.cos(a) * RZ * q]; };
function isle(f: Lean, n: number, cols: number[], vein: number, far = false) {
  const bins = new Map<number, number[]>(), put = (c: number, ...P: V3[]) => { const q = bins.get(c) ?? []; bins.set(c, q); for (const v of P) q.push(...v); }, ring = far ? [0, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
  for (let m = 0; m + 1 < ring.length; m++) for (let i = 0; i < n; i++) { const P = (e: number, k: number) => rock(((i + e) / n) * PI * 2, k, (i + e) % n), a = P(0, ring[m]), b = P(1, ring[m]), c = P(1, ring[m + 1]), d = P(0, ring[m + 1]), s = Math.floor(H(i, m + 60) * cols.length); put(cols[s], a, d, b); if (ring[m + 1] < 5) put(cols[(s + 1) % cols.length], b, d, c); }
  for (const [c, q] of bins) soup(f, q, 0, 0, 0, c);
  if (far) return;
  // les veines d'aimant qui luisent dans la roche
  for (let i = 0; i < n; i += 3) for (let k = 1; k < 4; k++) { const a = rock((i / n) * PI * 2, k, i), b = rock((i / n) * PI * 2, k + 1, i); f.tube(a, b, 0.009, vein, 'neon', 3); }
}
/** La hauteur du dessous de l'îlot, au rayon `r` (1 : le bord) */
const under = (r: number) => { for (let k = 1; k + 1 < PROF.length; k++) { const [r0, y0] = PROF[k], [r1, y1] = PROF[k + 1]; if (r <= r0 && r >= r1) return y1 + ((y0 - y1) * (r - r1)) / (r0 - r1); } return PROF[1][1]; };
const below = (a: number, r: number): V3 => [CX + Math.sin(a) * RX * r, under(r), CZ + Math.cos(a) * RZ * r];

/** Vélo dressé le long de x, posé en y = 0 */
function bike(f: Lean, c: number) {
  const T = (a: V3, b: V3, r = 0.005, k = c) => f.tube(a, b, r, k, false, 3);
  for (const x of [-0.062, 0.062]) { f.add(new THREE.TorusGeometry(0.04, 0.005, 3, 10), x, 0.045, 0, P0.tapaBlack); for (let k = 0; k < 2; k++) f.box(0.074, 0.003, 0.003, x, 0.044, 0, P5.shellD, false, 0.6 + k * 1.57); }
  T([-0.062, 0.045, 0], [-0.03, 0.105, 0]); T([-0.03, 0.105, 0], [0.045, 0.1, 0]); T([0.045, 0.1, 0], [0.0, 0.045, 0]); T([0, 0.045, 0], [-0.062, 0.045, 0]); T([0, 0.045, 0], [-0.034, 0.12, 0]); T([0.062, 0.045, 0], [0.04, 0.13, 0]); T([0.04, 0.13, -0.03], [0.04, 0.13, 0.03], 0.004, P4.steel); f.box(0.035, 0.01, 0.018, -0.036, 0.118, 0, P0.tapaBlack);
}
/** Marmite de fer, son anse */
const pot = (f: Lean, r: number, c = 0x3a3c42) => { f.wall(r, r * 0.86, r * 1.1, 8, 0, 0, 0, c); f.wall(r * 1.1, r * 1.1, r * 0.16, 8, 0, r * 1.0, 0, dark(c, 1.4)); f.add(new THREE.CircleGeometry(r * 0.86, 8).rotateX(PI / 2), 0, 0.001, 0, dark(c, 0.8)); f.add(new THREE.CircleGeometry(r * 0.96, 8).rotateX(-PI / 2), 0, r * 0.98, 0, 0x1c1c20); };
/** Taro du jardin : trois feuilles en cœur sur leurs tiges */
const taro = (f: Lean, x: number, y: number, z: number, s: number, c: number, r: number) => { for (let i = 0; i < 3; i++) { const a = r + i * 2.1, X = x + Math.sin(a) * 0.024 * s, Z = z + Math.cos(a) * 0.024 * s, h = (0.05 + i * 0.012) * s, n = Math.sin(a), k = Math.cos(a), w = 0.022 * s; f.tube([x, y, z], [X, y + h, Z], 0.0025, 0x8a5a4a, false, 3); facet(f, [[X - k * w, y + h + 0.004, Z + n * w], [X - n * w * 0.8, y + h, Z - k * w * 0.8], [X + k * w, y + h + 0.004, Z - n * w], [X + n * w * 2, y + h - 0.016 * s, Z + k * w * 2]].reverse() as V3[], i % 2 ? dark(c, 0.86) : c, true); } };

function islet(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), vio = [P5.neon, 0xb48cff, 0x8c9cff][v], green = [0x6f9e3e, 0x7da844, 0x5c9448][v], roof = [0xc8a25c, 0xb8784a, 0xd8b870][v], bs = [0x6e675f, 0x7e766c, 0x5f5952], ink = [0xd8563a, 0xe0a030, 0x4a78a0, 0x6e9a4a, 0x8a62b8, 0xd87890], q = up(f, QY);
  soil(f, [[-0.1, -0.62, 0.46], [0.62, -0.62, 0.34], [-0.72, -0.6, 0.26]], 0x9a9084, 2101);
  trackAt(f, { bed: 0x6a645c, sleeper: P5.shellD, top: 0x6e6962, side: 0x3e3b39, edge: vio });
  for (let i = 0; i < 11; i++) for (const [z, d] of [[-0.04, 0.3], [0.76, 0.24]]) if ((i + (z > 0 ? 1 : 0)) % 2) f.plate(0.17, 0.002, d, -0.88 + i * 0.176, 0.0785, z, 0x827c74); for (const [z, d] of [[-0.2, 1], [0.88, 1]]) f.plate(1.9 * d, 0.003, 0.02, 0, 0.0785, z, P1.coral);

  // l'îlot : la roche, sa pelouse, son bord de sable, la barrière de corde
  isle(f, 14, bs, vio);
  { const G: number[] = [], S: number[] = [], n = 14; for (let i = 0; i < n; i++) { const a = rock((i / n) * PI * 2, 0, i), b = rock(((i + 1) / n) * PI * 2, 0, (i + 1) % n), m = (P: V3, t: number, h: number): V3 => [CX + (P[0] - CX) * t, TOP + h, CZ + (P[2] - CZ) * t], a1 = m(a, 0.86, 0.014), b1 = m(b, 0.86, 0.014), o: V3 = [CX, TOP + 0.03, CZ]; S.push(...a, ...b, ...b1, ...a, ...b1, ...a1); G.push(...a1, ...b1, ...o); } soup(f, S, 0, 0, 0, P0.sand); soup(f, G, 0, 0, 0, green); }
  const I = up(f, TOP + 0.018), rim = (a: number, r = 0.94): [number, number] => [CX + Math.sin(a) * RX * r, CZ + Math.cos(a) * RZ * r];
  for (let i = 0; i < 13; i++) { const a = 1.95 + (i / 13) * 5.6, b = 1.95 + ((i + 1) / 13) * 5.6, [x, z] = rim(a), [x1, z1] = rim(b); I.wall(0.006, 0.007, 0.075, 4, x, -0.012, z, P1.carved); if (i < 12) rope(I, [x, 0.055, z], [x1, 0.055, z1], 0.014, 0.003, P0.sennit); }
  // son fare : murs tressés allumés, grand toit rond, le compas d'étoiles dressé au faîte
  { const x = -0.26, z = -0.56; pod(I, x, 0, z, 0.3, [[0.13, 0], [0.13, 0.13]], 0xe8d8b4, { segs: 3 }); for (const u of [-0.12, 0.0, 0.12]) I.plate(0.075, 0.09, 0.008, x + u, u ? 0.03 : 0.0, z + 0.13, 0xffe6b0, true); const g = I.sub(x, z, PI); for (const u of [-0.1, 0.1]) g.plate(0.08, 0.07, 0.008, u, 0.035, 0.13, 0xffe6b0, true); pod(I, x, 0.1, z, 0.3, [[0.2, 0], [0.175, 0.055], [0.1, 0.13]], roof, { segs: 3 }); pod(I, x, 0.1, z, 0.3, [[0.1, 0.13], [0.03, 0.165], [0, 0.168]], dark(roof, 0.86), { segs: 3 }); pod(I, x, 0.1, z, 0.3, [[0.203, -0.006], [0.196, 0.012]], P2.lashBlack, { segs: 3 }); I.tube([x - 0.2, 0.268, z], [x + 0.2, 0.268, z], 0.011, P1.carvedD, false, 5); starRing(I, x, 0.37, z, 0.1, { stand: true, c: vio, t: 0.007 }); }
  cocotier(I, 0.26, -0.62, 0.52, 2105, { lean: 0.12, ry: 0.4, leaf: green, crown: 0.21 }); cocotier(I, -0.66, -0.5, 0.36, 2107, { lean: 0.1, ry: 2.8, leaf: green, crown: 0.16 });
  for (let i = 0; i < 8; i++) taro(I, 0.06 + (i % 4) * 0.075, 0, -0.38 + Math.floor(i / 4) * 0.075, 0.9, 0x5f9a44, i * 1.3); pig(I, -0.5, 0.0, -0.36, 0.7, 0x4a3c36, 0.8); hen(I, 0.36, -0.42, 2.2, 0xe8dcc8);
  // ceux d'en haut : le voyageur qui se penche, celle qui étend son linge, le petit qui pêche au bout d'une ligne
  folk(K, I, -0.12, -0.13, 0.1, ink[1], { hat: 'brim', L: [-0.045, 0.1, 0.05], R: [0.045, 0.1, 0.05] }); folk(K, I, -0.3, -0.2, 0.3, ink[4], { long: true, skirt: ink[4], L: [-0.03, 0.2, 0.05], R: [0.035, 0.1, 0.05] });
  { const [x, z] = rim(0.72, 0.9), g = I.sub(x, z, 0.8); kid(K, g, 0, 0, 0, ink[0], { sit: true, y: 0.01, L: [-0.03, 0.09, 0.07], R: [0.03, 0.1, 0.07] }); g.tube([0.0, 0.07, 0.05], [0.02, 0.17, 0.2], 0.004, P0.bamboo, false, 3); g.tube([0.02, 0.17, 0.2], [0.02, -0.46, 0.2], 0.0016, 0xf0e8d8, false, 3); g.add(new THREE.OctahedronGeometry(0.016), 0.02, -0.47, 0.2, ink[1]); }

  // l'aimant, au sol : la bobine, ses anneaux de lumière qui montent, celui du milieu tourne avec ses perles
  const MZ = -0.62; f.cyl(0.4, 0.44, 0.045, 14, CX, 0, MZ, 0x3e3b39); f.cyl(0.27, 0.31, 0.06, 12, CX, 0.045, MZ, 0xa8643a); for (const y of [0.056, 0.076, 0.096]) f.wall(0.312 - (y - 0.045) * 0.6, 0.314 - (y - 0.045) * 0.6, 0.008, 12, CX, y, MZ, dark(0xa8643a, 1.45)); f.add(new THREE.CircleGeometry(0.2, 12).rotateX(-PI / 2), CX, 0.107, MZ, vio, 'neon');
  for (const [y, r] of [[0.22, 0.3], [0.6, 0.17]]) f.add(new THREE.TorusGeometry(r, 0.009, 3, 18).rotateX(PI / 2), CX, y, MZ, vio, 'neon');
  { const pv = f.w(CX, 0.41, MZ), T = f.on(K.turn(pv, [0, 1, 0], 0.9), pv); T.add(new THREE.TorusGeometry(0.235, 0.009, 3, 18).rotateX(PI / 2), CX, 0.41, MZ, vio, 'neon'); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; T.add(new THREE.OctahedronGeometry(0.024), CX + Math.cos(a) * 0.235, 0.41, MZ + Math.sin(a) * 0.235, P1.nacre); } }
  // les amarres : quatre bittes de basalte, les cordes noires et rouges
  for (const [x, z, a] of [[-0.93, -0.32, -1.2], [-0.8, -0.93, -2.3], [0.62, -0.94, 2.5], [0.9, -0.62, 1.75]]) { f.wall(0.03, 0.045, 0.11, 6, x, 0, z, 0x4c4844); f.cyl(0.042, 0.036, 0.024, 6, x, 0.11, z, P5.shellD); const e = rock(a, 1, 3), b: V3 = [x, 0.09, z]; rope(f, b, e, 0.05, 0.0065, 0xc8a878); for (const t of [0.12, 0.84]) lash(f, b, [e[0], e[1] - 0.02, e[2]], t, 0.009); }

  // dessous : ce qui est en fer. Le chef de gare par ses souliers ferrés, la tête en bas : il siffle (il se balance)
  { const a = below(0.34, 0.93), pv = f.w(...a), S = f.on(K.sway(pv, [0.4, 0, 1], 0.16, 1.3), pv); tilted(S, a[0], a[1] + 0.012, a[2] + 0.02, PI, PI, (g) => { folk(still(K), g, 0, 0, 0, NIGHT, { legs: 0x20304a, L: [-0.06, 0.24, 0.03], R: [0.02, 0.172, 0.045] }); for (const s of [-1, 1]) g.box(0.03, 0.02, 0.05, s * 0.016, 0, 0.008, P4.steel); g.box(0.012, 0.012, 0.03, 0.006, 0.168, 0.042, 0xf0c850); }); tilted(f, a[0] + 0.05, 0.62, a[2] + 0.05, 0.4, 0.4, (g) => { g.cup(0.024, 0.023, 0.02, 7, 0, 0, 0, NIGHT); g.box(0.034, 0.005, 0.03, 0, 0, 0.026, 0x20304a); }); }
  // le cuisinier qui ne lâche pas sa marmite ; les autres sont déjà là-haut avec les louches
  { const a = below(-0.24, 0.95); tilted(f, a[0], a[1] + 0.02, a[2] + 0.02, 0, PI - 0.12, (g) => pot(g, 0.062)); const g = up(f, a[1] - 0.34); folk(still(K), g, a[0], a[2] + 0.03, 0.2, 0xf4f0e6, { apron: 0xd8563a, hat: 'top', hatColor: 0xfaf6ee, step: 0.03, L: [-0.05, 0.265, 0.01], R: [0.05, 0.265, 0.01] }); }
  for (const [a, r, s, c] of [[-0.62, 0.9, 0.045, 0x54585e], [-0.02, 0.98, 0.04, 0xa8643a], [0.62, 0.97, 0.036, 0x54585e], [-0.95, 1.0, 0.04, 0x3a3c42]]) { const b = below(a, r); tilted(f, b[0], b[1] + 0.02, b[2] + 0.01, a, PI + a * 0.3, (g) => pot(g, s, c)); }
  for (const [a, r, k] of [[-0.12, 1.02, 0.2], [0.18, 1.0, -0.3], [0.5, 0.86, 0.5], [-0.45, 0.99, 0.1], [0.8, 0.92, -0.4]]) { const b = below(a, r); f.tube(b, [b[0] + k * 0.06, b[1] - 0.1, b[2] + 0.01], 0.004, P4.steel, false, 3); f.ball(0.014, b[0] + k * 0.06, b[1] - 0.105, b[2] + 0.01, P4.steel, false, 1, 0.7, 1); }
  // le vélo, sur la tranche de l'îlot
  { const b = below(1.12, 1.0); tilted(f, b[0] - 0.02, b[1] + 0.04, b[2] + 0.05, 0.75, PI + 0.16, (g) => bike(g, ink[3])); }
  // le pêcheur et son ancre : elle est collée là-haut, la pirogue pend au bout de la chaîne, lui rame encore (elle se balance)
  { const a = below(-1.02, 0.96), pv = f.w(...a), S = f.on(K.sway(pv, [1, 0, 0.5], 0.1, 0.9), pv), g = S.sub(a[0] - 0.06, a[2] + 0.14, 0.5), y = 0.44; tilted(S, a[0], a[1] + 0.03, a[2], 0.5, PI, (h) => { h.tube([0, 0, 0], [0, 0.13, 0], 0.009, 0x3a3c42, false, 4); h.tube([-0.055, 0.045, 0], [0, 0.0, 0], 0.009, 0x3a3c42, false, 4); h.tube([0.055, 0.045, 0], [0, 0.0, 0], 0.009, 0x3a3c42, false, 4); h.tube([-0.03, 0.11, 0], [0.03, 0.11, 0], 0.006, 0x3a3c42, false, 3); }); const h = up(g, y); canoeHull(h, 0, 0, 0, 0.42, 0.05, 0.06, ink[1], { inside: dark(ink[1], 0.5) }); const top: V3 = [a[0], a[1] - 0.1, a[2]]; for (const s of [-1, 1]) { const e = g.w(s * 0.13, y + 0.055, 0); S.tube(top, [e[0] - S.x0, e[1] - S.base, e[2] - S.z0], 0.004, 0x3a3c42, false, 3); } folk(still(K), h, -0.02, 0, PI / 2, ink[2], { sit: true, y: 0.02, hat: 'brim', L: [-0.05, 0.1, 0.06], R: [0.02, 0.15, 0.06] }); h.tube([0.03, 0.15, -0.02], [0.08, -0.04, 0.1], 0.004, P0.bamboo, false, 3); h.box(0.03, 0.05, 0.005, 0.084, -0.08, 0.108, P0.bamboo); }

  // les dalles qui flottent, du quai à l'îlot ; on monte, on hésite, on s'assoit
  const ST: V3[] = [[0.82, 0.16, -0.06], [0.87, 0.28, -0.18], [0.9, 0.4, -0.3], [0.9, 0.52, -0.42], [0.89, 0.64, -0.54], [0.86, 0.76, -0.65], [0.8, 0.88, -0.74], [0.72, 1.0, -0.78], [0.63, 1.11, -0.74]];
  ST.forEach(([x, y, z], i) => { const n = ST[Math.min(ST.length - 1, i + 1)], m = ST[Math.max(0, i - 1)], g = up(f.sub(x, z, Math.atan2(n[0] - m[0], n[2] - m[2])), y); g.box(0.19, 0.022, 0.115, 0, 0, 0, i % 2 ? P5.shell : P1.nacre); g.box(0.15, 0.006, 0.08, 0, -0.007, 0, vio, 'neon'); });
  { const on = (i: number, r: number, c: number, o: Parameters<typeof folk>[6]) => folk(K, up(f, ST[i][1] + 0.022), ST[i][0], ST[i][2], r, c, o); on(1, PI + 0.2, ink[5], { long: true, step: 0.05, L: [-0.06, 0.17, 0.01], R: [0.06, 0.17, 0.01] }); on(3, 0.2, ink[1], { sit: true, y: 0.0, L: [-0.05, 0.02, 0.0], R: [0.05, 0.02, 0.0] }); on(6, -2.6, ink[2], { step: 0.05, hat: 'brim', L: [-0.04, 0.12, 0.05], R: [0.04, 0.2, 0.05] }); }

  // le quai : la mécanicienne dont les clés s'envolent, celui qui a perdu la boucle de sa ceinture ; en face, la caisse « objets en fer »
  { folk(K, q, -0.55, 0.0, 0.3, 0x4a6a78, { apron: 0x2c3a52, L: [-0.03, 0.24, 0.05], R: [0.05, 0.23, 0.04] }); for (const [x, y, z, a] of [[-0.56, 0.42, 0.04, 0.3], [-0.5, 0.53, 0.0, -0.5], [-0.6, 0.6, -0.04, 0.9]]) tilted(q, x, y, z, 0.3, a, (g) => { g.box(0.012, 0.06, 0.006, 0, 0, 0, P4.steel); g.add(new THREE.TorusGeometry(0.012, 0.005, 3, 6), 0, 0.068, 0, P4.steel); }); }
  { const g = folk(K, q, 0.18, 0.02, 0.1, ink[3], { legs: 0xf4ead6, L: [-0.034, 0.075, 0.035], R: [0.034, 0.075, 0.035] }); g.shell('b', 0.062, 0.03, 0.05, 0, 0.0, 0.004, 0x3c3c48); tilted(g, 0.02, 0.3, 0.03, 0.4, 0.5, (h) => { h.add(new THREE.TorusGeometry(0.03, 0.005, 3, 9).rotateX(PI / 2), 0, 0, 0, 0x6a4226); h.box(0.016, 0.014, 0.006, 0, -0.007, 0.03, 0xf0c850); }); }
  folk(K, q, 0.46, -0.06, 2.6, cloth(5, 2), { long: true, L: [-0.03, 0.09, 0.03], R: [0.04, 0.19, 0.05] }); kid(K, q, 0.54, 0.03, 2.9, ink[0], { L: [-0.05, 0.21, 0.03], R: [0.05, 0.21, 0.03] });
  { const g = q.sub(0.3, 0.78, 0.1); g.shell('b', 0.2, 0.09, 0.12, 0, 0, 0, P4.glulam); g.plate(0.17, 0.05, 0.004, 0, 0.02, 0.061, NIGHT); g.add(new THREE.TorusGeometry(0.018, 0.005, 3, 8, PI), 0, 0.045, 0.068, 0xf4f0e6); for (const s of [-1, 1]) g.plate(0.011, 0.018, 0.004, s * 0.018, 0.029, 0.066, 0xf4f0e6); for (let i = 0; i < 5; i++) { const y = 0.13 + i * 0.055, x = Math.sin(i * 2.2) * 0.05; if (i % 2) { g.tube([x, y, 0], [x + 0.03, y + 0.045, 0], 0.0035, P4.steel, false, 3); g.ball(0.01, x + 0.032, y + 0.05, 0, P4.steel); } else tilted(g, x, y, 0, i, 0.7, (h) => { h.add(new THREE.TorusGeometry(0.01, 0.0035, 3, 6), 0, 0.03, 0, 0xf0c850); h.box(0.005, 0.03, 0.004, 0, -0.005, 0, 0xf0c850); }); } folk(K, g, -0.17, 0.0, 0.3, NIGHT, { L: [-0.03, 0.1, 0.04], R: [0.06, 0.18, 0.05] }); folk(K, g, 0.2, 0.0, -PI / 2, ink[4], { long: true, L: [-0.04, 0.13, 0.06], R: [0.04, 0.13, 0.06] }); }
  { const g = q.sub(-0.36, 0.8, PI); g.box(0.26, 0.014, 0.07, 0, 0.055, 0, P5.shell); g.shell('b', 0.1, 0.055, 0.05, 0, 0, 0, 0x4c4844); folk(K, g, -0.06, 0, 0, ink[0], { sit: true, y: 0.069, hat: 'brim', L: [-0.03, 0.12, 0.07], R: [0.03, 0.12, 0.07] }); g.box(0.09, 0.055, 0.003, -0.06, 0.115, 0.08, 0xf6f2e6); folk(K, g, 0.06, 0, 0, ink[5], { sit: true, y: 0.069, long: true }); }
  for (const x of [-0.8, 0.72]) lamp5(q, x, 0.84, 0.28); lamp5(q, -0.86, -0.12, 0.28); for (const [x, z, s] of [[-0.62, -0.9, 0.09], [0.28, -0.9, 0.08], [0.9, -0.88, 0.09], [-0.9, -0.6, 0.08]]) fern(f, x, z, s, 2110 + x * 9, green);

  if (!K.far) return;
  const Q = new Lean(K.far()); trackFar(Q, { bed: 0x6a645c, top: 0x6e6962, edge: vio }); isle(Q, 8, bs, vio, true);
  { const G: number[] = []; for (let i = 0; i < 8; i++) G.push(...rock((i / 8) * PI * 2, 0, i), ...rock(((i + 1) / 8) * PI * 2, 0, (i + 1) % 8), CX, TOP + 0.03, CZ); soup(Q, G, 0, 0, 0, green); }
  const J = up(Q, TOP + 0.018); J.shell('b', 0.5, 0.12, 0.24, -0.26, 0, -0.56, 0xffe6b0, true); pod(J, -0.26, 0.1, -0.56, 0.3, [[0.2, 0], [0.12, 0.12], [0, 0.17]], roof, { segs: 2 }); starRing(J, -0.26, 0.37, -0.56, 0.1, { stand: true, c: vio, t: 0.01, far: true }); cocotier(J, 0.26, -0.62, 0.52, 2105, { lean: 0.12, ry: 0.4, leaf: green, crown: 0.2, far: true }); J.shell('b', 0.3, 0.05, 0.13, 0.17, 0, -0.35, 0x5f9a44);
  for (const [x, z, c] of [[-0.12, -0.13, ink[1]], [-0.3, -0.2, ink[4]]]) J.shell('b', 0.055, 0.19, 0.045, x, 0, z, c);
  Q.cyl(0.38, 0.42, 0.06, 7, CX, 0, MZ, 0x3e3b39); const lum: [number, number, Glow][] = [[0.1, 0.24, 'neon']]; for (const [y, r, g] of lum) Q.add(new THREE.CircleGeometry(r, 7).rotateX(-PI / 2), CX, y, MZ, vio, g); for (const [y, r] of [[0.22, 0.3], [0.6, 0.17]]) Q.add(new THREE.TorusGeometry(r, 0.012, 3, 8).rotateX(PI / 2), CX, y, MZ, vio, 'neon');
  for (const [x, z, a] of [[-0.93, -0.32, -1.2], [0.9, -0.62, 1.75]]) Q.tube([x, 0, z], rock(a, 1, 3), 0.008, 0xc8a878, false, 3); for (const [x, y, z] of ST) Q.box(0.17, 0.026, 0.12, x, y, z, P5.shell);
  { const a = below(-0.24, 0.95); Q.box(0.11, 0.07, 0.11, a[0], a[1] - 0.05, a[2], 0x3a3c42); Q.box(0.055, 0.18, 0.045, a[0], a[1] - 0.3, a[2] + 0.02, 0xf4f0e6); } for (const [x, z, h, c] of [[-0.55, 0, 0.19, 0x4a6a78], [0.18, 0.02, 0.19, ink[3]], [0.46, -0.06, 0.19, cloth(5, 2)], [0.13, 0.78, 0.19, NIGHT], [0.5, 0.78, 0.19, ink[4]], [-0.36, 0.78, 0.13, ink[0]]]) Q.shell('b', 0.055, h, 0.045, x, QY, z, c); Q.shell('b', 0.2, 0.09, 0.12, 0.3, QY, 0.78, P4.glulam);
}

export const MODELS: MahinaMaquettes = { maglev: { size: 2, ages: { 5: islet } } };
