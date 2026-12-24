import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { limb } from '../../../fire';
import { discWater, fallWater, splashRing } from '../../../buildingWater';
import { TEAM_FLAG } from '../../../teamPaint';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, chips, cocoLamp, cocotier, facet, fern, gourd, hen, pig, smokeAt, soil, soup, stone, torch, up } from '../pieces';
import { gasLamp, kid, lamp4, lamp5, rope, still } from './frontForge';
import { envoy, flag } from './concord';
import { dot, elder, sitDog, slabs } from './temple';

/**
 * Le trilithe de la victoire des Mahina (2 × 2) façon maquette (lot 13e, 24 déc. 2026), âges 2 à 5, de -1 à 1. Toujours les deux
 * mêmes pierres de corail et le même linteau, toujours un peu de travers, sur sa cale de galets : c'est ce que le village en
 * fait qui change.
 * - Âge 2, la pose du linteau : deux équipes, chacune tire de son côté, les peuples mêlés, et dix personnes disent « un peu à
 *   gauche ». On l'a laissé comme ça.
 * - Âge 3, le pantalon du dimanche : le trilithe a deux jambes. Pour l'anniversaire de la victoire on lui a cousu un pantalon.
 * - Âge 4, le match des anciens : deux perches de plus, et le monument fait des poteaux de rugby.
 * - Âge 5, la course par-dessus : un ruban d'eau enjambe le trilithe, les pirogues y courent dessus, et dessous, la tête en bas.
 * L'avenue passe dessous, d'avant en arrière : rien au sol pour |x| sous 0,23, de z = -1 à 1
 */
const PI = Math.PI;
const STONE = [0xcfc6b0, 0xbdb6a4, 0xd8ccb0], LICHEN = [0xa2a47a, 0xbcb284, 0xa8a294];
/** Le trilithe : place des deux pierres (±PX, TZ), dessous du linteau au milieu, sa pente */
const PX = 0.37, TZ = -0.1, LY = 0.888, TILT = 0.085;
/** Dessous (`t` = 0) et dessus (`t` = 1) du linteau, à l'abscisse x */
const slant = (x: number, t = 0) => LY - x * TILT + t * 0.155;
const quad = (o: number[], a: V3, b: V3, c: V3, d: V3) => { o.push(...a, ...b, ...c, ...a, ...c, ...d); };

/** Les trois pierres, taillées à grands pans, le lichen, la cale de galets sous le bout qui lève. 330 triangles, 60 de loin */
function trilith(f: Lean, v: number, o: { far?: boolean; bare?: boolean; clean?: boolean } = {}) {
  const c = STONE[v], T: number[][] = [[], [], []], n = o.far ? 1 : 4, tint = [c, dark(c, 0.88), dark(c, 1.09)];
  // le contour d'une pierre : un rectangle aux coins abattus, 8 points (de loin 4)
  const ring = (w: number, d: number, k: number): [number, number][] => (o.far ? [[w, d], [-w, d], [-w, -d], [w, -d]] : [[w, d * 0.7], [w * 0.72, d], [-w * 0.72, d], [-w, d * 0.7], [-w, -d * 0.7], [-w * 0.72, -d], [w * 0.72, -d], [w, -d * 0.7]].map(([a, b], i) => [a * (0.95 + H(k * 9 + i, 31) * 0.05), b * (0.95 + H(k * 9 + i, 37) * 0.05)]));
  const m = o.far ? 4 : 8;
  if (!o.bare) for (const s of [-1, 1]) {
    const R = Array.from({ length: n + 1 }, (_, j) => { const t = j / n; return ring(0.122 - 0.012 * t, 0.17 - 0.03 * t, j + (s > 0 ? 7 : 0)).map(([a, b]): V3 => [s * PX + a, t * 0.857, TZ + b]); });
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const e = (i + 1) % m; quad(T[o.far ? 0 : Math.floor(H(j * 8 + i, 41 + s) * 3)], R[j][i], R[j + 1][i], R[j + 1][e], R[j][e]); }
    for (let i = 1; i + 1 < m; i++) T[2].push(...R[n][0], ...R[n][i + 1], ...R[n][i]);
  }
  { const xs = o.far ? [-0.54, 0.54] : [-0.54, -0.28, 0, 0.27, 0.54], R = xs.map((x, j) => ring(0.0775, 0.135, j + 20).map(([a, b]): V3 => [x, slant(x, 0.5) + a, TZ + b]));
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < m; i++) { const e = (i + 1) % m; quad(T[o.far ? 2 : Math.floor(H(j * 8 + i, 51) * 3)], R[j][i], R[j][e], R[j + 1][e], R[j + 1][i]); }
    for (const [r, s] of [[R[0], -1], [R[R.length - 1], 1]] as [V3[], number][]) for (let i = 1; i + 1 < m; i++) T[1].push(...(s > 0 ? [...r[0], ...r[i], ...r[i + 1]] : [...r[0], ...r[i + 1], ...r[i]])); }
  T.forEach((t, i) => { if (t.length) soup(f, t, 0, 0, 0, tint[i]); });
  // la cale : trois galets plats sous le bout gauche, qui n'ont plus bougé depuis
  for (let i = 0; i < 2; i++) f.box(0.13 - i * 0.03, 0.03, 0.17 - i * 0.03, -PX + 0.005 * i, 0.857 + i * 0.03, TZ + 0.01, [0x7e7870, 0x958e82][i], false, -TILT * 0.4);
  if (o.far || o.clean) return;
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, y = 0.12 + H(i, 61) * 0.6, w = 0.02 + H(i, 62) * 0.03, x = s * PX + (H(i, 63) - 0.5) * 0.12, z = TZ + 0.172 - 0.03 * (y / 0.86); facet(f, [[x - w, y, z], [x - w * 0.3, y - w, z], [x + w, y - w * 0.4, z], [x + w * 0.5, y + w, z]], LICHEN[i % 3], true); }
}
/** L'avenue sous le trilithe */
const avenue = (f: Lean, cols: number[], seed: number, n = 13) => slabs(f, -0.215, 0.215, -0.98, 0.98, 3, n, 0.005, cols, seed);
/** Bille de bois à cinq pans et ses coupes. 16 triangles */
const stick = (f: Lean, a: V3, b: V3, r: number, c: number, along: 'x' | 'z') => { f.tube(a, b, r, c, false, 5); for (const s of [0, 1]) { const g = new THREE.CircleGeometry(r * 0.98, 5); if (along === 'x') g.rotateY(s ? PI / 2 : -PI / 2); else if (!s) g.rotateY(PI); const e = s ? b : a, k = s ? 0.0006 : -0.0006; f.add(g, e[0] + (along === 'x' ? k : 0), e[1], e[2] + (along === 'z' ? k : 0), 0xd8b88a); } };

// ---------- Âge 2 : la pose du linteau ----------

/** Pile de rondins croisés, de haut `n` rangs, qui a porté la pierre jusqu'en haut. 32 triangles par rang */
function crib(f: Lean, x: number, z: number, n: number, far = false) {
  const r = 0.034, L = 0.15; if (far) { f.shell('bt', L * 1.7, n * r * 2, L * 1.7, x, 0, z, 0x7c6448); f.box(L * 1.7, 0.01, L * 1.7, x, n * r * 2, z, 0xa8885e); return; }
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const y = r + k * r * 2, w = L + H(k * 2 + s, 71) * 0.02, c = [0x8a7458, 0x7c6448, 0x967e60][(k + s + 1) % 3]; if (k % 2) stick(f, [x - w, y, z + s * 0.098], [x + w, y, z + s * 0.098], r, c, 'x'); else stick(f, [x + s * 0.098, y, z - w], [x + s * 0.098, y, z + w], r, c, 'z'); }
  f.box(0.26, 0.014, 0.26, x, n * r * 2, z, P0.bamboo);
}
/** Une équipe qui tire sur sa corde, les trois peuples mêlés ; `s` : son côté */
function haulers(K: ModelKit, f: Lean, s: number, n: number) {
  const a: V3 = [s * 0.5, slant(s * 0.5, 0.5), TZ + 0.14], b: V3 = [s * 0.66, 0.2, 0.3], e: V3 = [s * 0.9, 0.12, 0.94]; f.tube(a, b, 0.008, P0.sennit, false, 5); f.tube(b, e, 0.008, P0.sennit, false, 5);
  for (let i = 0; i < 3; i++) f.box(0.013, 0.168, 0.284, s * (0.475 + i * 0.018), slant(s * 0.5) - 0.006, TZ, i % 2 ? dark(P0.sennit, 0.8) : P0.sennit, false, -TILT);
  const ry = Math.atan2(b[0] - e[0], b[2] - e[2]);
  for (let i = 0; i < n; i++) { const t = 0.1 + (i / n) * 0.92, x = b[0] + (e[0] - b[0]) * t + s * 0.03, z = b[2] + (e[2] - b[2]) * t, y = b[1] + (e[1] - b[1]) * t, w = (i * 2 + (s > 0 ? 1 : 0)) % 3, L: V3 = [-s * 0.03 - 0.012, y + 0.008, 0.05], R: V3 = [-s * 0.03 + 0.012, y - 0.004, 0.036]; if (w === 0) folk(K, f, x, z, ry, cloth(2, i + s + 2), { step: 0.03, L, R }); else envoy(f, x, z, ry, w, { L, R }); }
  // le bout de la corde, lové, et un petit qui tire aussi
  f.add(new THREE.TorusGeometry(0.04, 0.009, 3, 8).rotateX(PI / 2), s * 0.93, 0.01, 0.86, P0.sennit);
}
function layingStone(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], sand = [P0.sand, 0xdcd0b4, 0xeadfc4][v];
  soil(up(f, 0.009), [[-0.62, 0.5, 0.42], [0.62, 0.5, 0.42], [-0.6, -0.42, 0.4], [0.6, -0.42, 0.4]], sand, 2310); avenue(f, [0x8f897c, 0xa29b8c, P1.coralD], 2311); trilith(f, v);
  for (const s of [-1, 1]) crib(f, s * 0.7, TZ, 12); haulers(K, f, -1, 4); haulers(K, f, 1, 4);
  // là-haut : deux leviers de chaque côté, la petite qui pose la cale, le maître d'œuvre couché l'œil sur son bol d'eau, son fil à plomb
  { const y = 0.832; for (const s of [-1, 1]) { const x = s * 0.78; f.tube([s * 0.9, y + (s < 0 ? 0.06 : 0.17), TZ + 0.03], [s * 0.5, slant(s * 0.5) + 0.004, TZ + 0.05], 0.009, P0.postD, false, 5); envoy(f, x, TZ + 0.0, -s * PI / 2, s < 0 ? 1 : 2, { y, L: [-0.02 * s, y + 0.1, 0.03], R: [0.03 * s, y + (s < 0 ? 0.08 : 0.14), 0.03] }); } const g = f.sub(-0.6, TZ + 0.09, PI / 2 + 0.3, 0.74); folk(K, g, 0, 0, 0, 0xe8c050, { long: true, sit: true, y: y / 0.74, L: [-0.012, y / 0.74 + 0.07, 0.13], R: [0.02, y / 0.74 + 0.07, 0.12] }); }
  { const x = 0.06, y = slant(x, 1), g = f.sub(x, TZ); folk(K, g, 0.12, -0.02, -PI / 2, P2.lashRed, { sit: true, y: y - 0.012, L: [0.02, y + 0.05, 0.075], R: [0.06, y + 0.03, 0.05] }); g.cup(0.04, 0.026, 0.03, 8, 0, y - 0.004, 0, 0x5e4430); g.add(discWater(0.036, 8, 0.02), 0, y + 0.018, 0, 0x7fa0a8); g.tube([0.19, y - 0.02, 0.13], [0.19, y - 0.02, 0.2], 0.005, P0.post, false, 3); g.tube([0.19, y - 0.02, 0.2], [0.19, 0.36, 0.2], 0.0025, P0.tapa, false, 3); g.add(new THREE.OctahedronGeometry(0.024).scale(1, 1.4, 1), 0.19, 0.34, 0.2, 0x5a3a22); }
  // en bas, dix personnes disent « un peu à gauche », chacune montre la sienne
  ([[-0.34, 0.36, -1, 0], [-0.47, 0.5, 1, 1], [-0.33, 0.6, -1, 2], [-0.46, 0.76, -1, 0], [-0.31, 0.86, 1, 1], [0.35, 0.34, 1, 2], [0.48, 0.48, -1, 0], [0.33, 0.62, 1, 1], [0.46, 0.75, 1, 0], [0.32, 0.88, -1, 2]] as [number, number, number, number][]).forEach(([x, z, s, w], i) => {
    const ry = PI + (H(i, 81) - 0.5) * 0.5, arm: V3 = [s * 0.1, 0.17 + H(i, 82) * 0.05, 0.03], o = s < 0 ? { L: arm } : { R: arm }; if (w === 0) { if (i === 3) elder(K, f, x, z, ry, P0.tapa, { ...o }); else folk(K, f, x, z, ry, cloth(2, i), { ...o, long: i === 0 }); } else envoy(f, x, z, ry, w, o);
  });
  kid(K, f, -0.28, 0.74, PI - 0.2, 0xe8c050, { L: [-0.08, 0.2, 0.03], R: [0.08, 0.2, 0.03] }); sitDog(f, 0.3, 0.46, PI, 0xb8865a);
  // les bannières des trois peuples, la nôtre d'abord, et celle du village ; les boucliers et les lances, rangés pour de bon
  { const Q: [number, number, number][] = [[-0.93, -0.32, 0], [0.93, -0.32, 1], [-0.93, 0.18, 2]]; for (const [x, z, w] of Q) { f.wall(0.009, 0.013, 1.02, 5, x, 0, z, [P1.carved, 0xf2ece0, 0x3f7a55][w]); flag(f, x, 0.9, z, w === 1 ? PI - 0.3 : -0.3, w, 1.15); } f.wall(0.009, 0.013, 1.02, 5, 0.93, 0, 0.18, P1.carved); const pv = f.w(0.93, 0.98, 0.18), S = f.on(K.sway(pv, [0, 1, 0], 0.4, 1.0), pv); S.shell('', 0.006, 0.2, 0.11, 0.93, 0.78, 0.24, TEAM_FLAG); }
  { const g = f.sub(0.5, -0.86, -0.12); for (const s of [-1, 1]) g.wall(0.011, 0.013, 0.2, 4, s * 0.17, 0, 0, P0.postD); g.box(0.38, 0.016, 0.02, 0, 0.18, 0, P0.postD); for (let i = 0; i < 6; i++) { const x = -0.14 + i * 0.056; g.tube([x, 0, 0.05], [x + 0.01, 0.38, -0.03], 0.006, [0x7a4a34, 0xf2ece0, 0x3f7a55][i % 3], false, 3); g.add(new THREE.ConeGeometry(0.014, 0.05, 4), x + 0.011, 0.4, -0.034, [P0.basalt, 0xb8bcc0, 0xc8a040][i % 3]); } }
  // le four du chantier et le repas qui attend, le traîneau qui a porté la pierre, un cochon dessus
  { const x = -0.6, z = -0.78; f.add(new THREE.IcosahedronGeometry(0.1, 0).scale(1.2, 0.45, 1), x, 0, z, 0x7a5e42); for (let i = 0; i < 8; i++) { const a = i * 0.785; stone(f, x + Math.cos(a) * 0.13, 0, z + Math.sin(a) * 0.12, 0.026, i % 2 ? P0.basalt : P0.basaltL, i); } for (let i = 0; i < 4; i++) facet(f, [[x - 0.1 + i * 0.05, 0.045, z - 0.06], [x - 0.08 + i * 0.05, 0.05, z + 0.08], [x - 0.04 + i * 0.05, 0.044, z - 0.02]], i % 2 ? leaf : dark(leaf, 0.8), true); smokeAt(K, f, x, 0.08, z); folk(K, f, x + 0.22, z, -PI / 2, cloth(2, 1), { long: true, L: [-0.03, 0.1, 0.07], R: [0.04, 0.09, 0.07] }); basket(f, x - 0.22, 0, z + 0.05, 0.042, 0x9a6a5a); basket(f, x - 0.2, 0, z - 0.06, 0.036, 0xe8b84a); gourd(f, x + 0.12, 0, z - 0.14, 1.3); }
  { const g = f.sub(0.52, -0.5, 0.25); for (const s of [-1, 1]) stick(g, [-0.2, 0.035, s * 0.07], [0.22, 0.035, s * 0.07], 0.024, 0x967e60, 'x'); for (const u of [-0.12, 0.02, 0.15]) stick(g, [u, 0.072, -0.1], [u, 0.072, 0.1], 0.014, 0x7c6448, 'z'); pig(g, 0.02, 0.086, 0, 0.3, 0x5a4a40, 1.1); rope(g, [-0.2, 0.05, 0.07], [-0.32, 0.004, 0.02], 0, 0.006); rope(g, [-0.2, 0.05, -0.07], [-0.32, 0.004, 0.02], 0, 0.006); }
  chips(f, -0.62, 0.06, 0.12, 6, STONE[v], 91); chips(f, 0.5, 0.12, 0.12, 5, STONE[v], 92);
  // la nuit : des torches tout le long, des lampes sous le linteau et sur les piles, deux grands feux au pied des pierres
  for (const [x, z] of [[-0.6, 0.2], [0.6, 0.2], [0.34, -0.42], [-0.42, -0.42]]) { f.cup(0.055, 0.03, 0.05, 7, x, 0.02, z, 0x4a3f38); for (let i = 0; i < 3; i++) stone(f, x + Math.cos(i * 2.1) * 0.045, 0, z + Math.sin(i * 2.1) * 0.045, 0.022, P0.basaltL, i); for (let i = 0; i < 3; i++) f.add(new THREE.OctahedronGeometry(0.026 - i * 0.004).scale(0.9, 1.9, 0.9), x + Math.cos(i * 2.1) * 0.018, 0.1 + i * 0.012, z + Math.sin(i * 2.1) * 0.018, i % 2 ? 0xffd070 : P0.fire, 'neon'); }
  for (const s of [-1, 1]) { for (const z of [0.24, 0.96, -0.62, -0.94]) torch(f, s * 0.265, 0, z, 0.26); torch(f, s * 0.86, 0.832, TZ - 0.1, 0.16); for (const x of [0.12, 0.215]) cocoLamp(f, s * x, slant(s * x) - 0.1, TZ + 0.1, 0.1); }
  fern(f, -0.95, 0.62, 0.07, 3, 0x5e8f3e); fern(f, 0.96, 0.6, 0.07, 5, 0x9a3a42); fern(f, 0.92, -0.62, 0.08, 7, 0x5e8f3e); fern(f, -0.3, -0.42, 0.05, 8, 0x5e8f3e);
  cocotier(f, -0.86, -0.86, 0.86, 2391, { lean: 0.03, ry: 2.6, leaf, crown: 0.19 }); cocotier(f, 0.88, -0.86, 0.78, 2392, { lean: 0.03, ry: 0.4, leaf, crown: 0.18 });

  if (!K.far) return;
  const q = new Lean(K.far()); soil(up(q, 0.009), [[-0.57, 0.45, 0.36], [0.57, 0.45, 0.36], [-0.56, -0.4, 0.35], [0.56, -0.4, 0.35]], sand, 2310); q.box(0.43, 0.006, 1.96, 0, 0, 0, 0x9a9486); trilith(q, v, { far: true }); for (const s of [-1, 1]) { crib(q, s * 0.7, TZ, 12, true); q.tube([s * 0.5, slant(s * 0.5, 0.5), TZ + 0.14], [s * 0.66, 0.2, 0.3], 0.008, P0.sennit, false, 3); q.tube([s * 0.66, 0.2, 0.3], [s * 0.9, 0.12, 0.94], 0.008, P0.sennit, false, 3); for (let i = 0; i < 4; i++) dot(q, s * (0.72 + i * 0.06), 0, 0.36 + i * 0.15, [0x8a5a3a, 0xf0e6d0, 0x3f7a55][(i * 2 + (s > 0 ? 1 : 0)) % 3]); dot(q, s * 0.78, 0.84, TZ, s < 0 ? 0xf0e6d0 : 0x3f7a55); for (let i = 0; i < 4; i++) dot(q, s * (0.33 + (i % 2) * 0.13), 0, 0.36 + i * 0.16, [cloth(2, i), 0xf0e6d0, 0x3f7a55][i % 3]); for (const z of [0.24, 0.96, -0.62]) { q.tube([s * 0.265, 0, z], [s * 0.265, 0.26, z], 0.01, P0.bamboo, false, 3); q.cone(0.022, 0.06, 4, s * 0.265, 0.26, z, P0.fire, 'neon'); } q.wall(0.01, 0.013, 1.0, 3, s * 0.93, 0, 0.18, P1.carved); q.wall(0.01, 0.013, 1.0, 3, s * 0.93, 0, -0.32, P1.carved); }
  for (const [x, z] of [[-0.6, 0.2], [0.6, 0.2], [0.34, -0.42], [-0.42, -0.42]]) q.add(new THREE.OctahedronGeometry(0.04).scale(1, 1.6, 1), x, 0.07, z, P0.fire, 'neon');
  dot(q, 0.18, slant(0.18, 1), TZ, P2.lashRed, 0.09); flag(q, -0.93, 0.9, -0.32, -0.3, 0, 1.15); flag(q, 0.93, 0.9, -0.32, PI - 0.3, 1, 1.15); flag(q, -0.93, 0.9, 0.18, -0.3, 2, 1.15); q.shell('', 0.008, 0.2, 0.11, 0.93, 0.78, 0.24, TEAM_FLAG); q.add(new THREE.OctahedronGeometry(0.13).scale(1, 0.4, 1), -0.6, 0, -0.78, 0x7a5e42);
  cocotier(q, -0.82, -0.84, 0.86, 2391, { far: true, lean: 0, crown: 0.14 }); cocotier(q, 0.84, -0.84, 0.78, 2392, { far: true, lean: 0, crown: 0.13 });
}

// ---------- Âge 3 : le pantalon du dimanche ----------

/** Une bande de tissu rayé, de bas en haut : `a b` le bas, `c d` le haut (dans le même tour), `n` rayures */
function striped(T: number[][], a: V3, b: V3, c: V3, d: V3, n: number) { const L = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; for (let i = 0; i < n; i++) quad(T[i % 2], L(a, b, i / n), L(a, b, (i + 1) / n), L(d, c, (i + 1) / n), L(d, c, i / n)); }
/** Le pantalon : deux jambes, la gauche repassée, l'ourlet de la droite trop court ; la culotte et la ceinture autour du linteau, deux poches derrière */
function trousers(f: Lean, cols: [number, number], far = false) {
  const T: number[][] = [[], []], n = far ? 5 : 7, D = 0.186;
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? 0.075 : 0.15, i0 = 0.236, o0 = 0.528, i1 = 0.238, o1 = 0.505, xs = (i: number, o: number) => (s < 0 ? [-o, -i] : [i, o]), [l0, r0] = xs(i0, o0), [l1, r1] = xs(i1, o1), y1 = 0.74, B = D + 0.008;
    // (le genou fait un pli : la jambe rentre un peu, puis repart)
    const ym = 0.42, dm = D - 0.012, lm = (l0 + l1) / 2 + (s < 0 ? 0.012 : 0), rm = (r0 + r1) / 2 - (s > 0 ? 0.012 : 0), P = (x: number, y: number, z: number): V3 => [x, y, TZ + z];
    for (const [ya, la, ra, da, yb, lb, rb, db] of far ? [[y0, l0, r0, B, y1, l1, r1, D]] : [[y0, l0, r0, B, ym, lm, rm, dm], [ym, lm, rm, dm, y1, l1, r1, D]]) { striped(T, P(la, ya, da), P(ra, ya, da), P(rb, yb, db), P(lb, yb, db), n); striped(T, P(ra, ya, -da), P(la, ya, -da), P(lb, yb, -db), P(rb, yb, -db), n); striped(T, P(ra, ya, da), P(ra, ya, -da), P(rb, yb, -db), P(rb, yb, db), n + (far ? 0 : 2)); striped(T, P(la, ya, -da), P(la, ya, da), P(lb, yb, db), P(lb, yb, -db), n + (far ? 0 : 2)); }
  }
  // la culotte : devant, derrière, les côtés, jusqu'au dessus du linteau, et l'entrejambe qui passe au-dessus de l'avenue
  const top = (x: number) => slant(x) + 0.1, W = 0.553, w0 = 0.505, Z = (z: number) => TZ + z, m = far ? 15 : 25;
  striped(T, [-w0, 0.74, Z(D)], [w0, 0.74, Z(D)], [W, top(W), Z(D)], [-W, top(-W), Z(D)], m); striped(T, [w0, 0.74, Z(-D)], [-w0, 0.74, Z(-D)], [-W, top(-W), Z(-D)], [W, top(W), Z(-D)], m); striped(T, [w0, 0.74, Z(D)], [w0, 0.74, Z(-D)], [W, top(W), Z(-D)], [W, top(W), Z(D)], far ? 5 : 9); striped(T, [-w0, 0.74, Z(-D)], [-w0, 0.74, Z(D)], [-W, top(-W), Z(D)], [-W, top(-W), Z(-D)], far ? 5 : 9);
  striped(T, [-0.238, 0.739, Z(-D)], [0.238, 0.739, Z(-D)], [0.238, 0.739, Z(D)], [-0.238, 0.739, Z(D)], far ? 1 : 11);
  soup(f, T[0], 0, 0, 0, cols[0]); soup(f, T[1], 0, 0, 0, cols[1]);
  // la ceinture de cuir, sa boucle d'or
  const Bt: number[] = [], b0 = (x: number, z: number): V3 => [x, top(x) - 0.002, Z(z)], b1 = (x: number, z: number): V3 => [x, top(x) + 0.062, Z(z)], E = 0.562, G = D + 0.009; for (const [a, c] of [[[-E, G], [E, G]], [[E, G], [E, -G]], [[E, -G], [-E, -G]], [[-E, -G], [-E, G]]]) { quad(Bt, b0(a[0], a[1]), b0(c[0], c[1]), b1(c[0], c[1]), b1(a[0], a[1])); quad(Bt, b0(c[0], c[1]), b0(a[0], a[1]), b1(a[0], a[1]), b1(c[0], c[1])); } soup(f, Bt, 0, 0, 0, 0x5a3420);
  { const q: number[] = [], h = 0.036; quad(q, [-E, top(-E) + h, Z(G)], [E, top(E) + h, Z(G)], [E, top(E) + h, Z(-G)], [-E, top(-E) + h, Z(-G)]); soup(f, q, 0, 0, 0, dark(cols[0], 0.6)); }
  f.box(0.13, 0.08, 0.012, 0, top(0) - 0.01, Z(G + 0.004), 0xd8a83a, false, -TILT); if (far) return; f.box(0.085, 0.044, 0.004, 0, top(0) + 0.008, Z(G + 0.011), 0x5a3420, false, -TILT); f.box(0.012, 0.05, 0.006, 0.01, top(0) + 0.006, Z(G + 0.014), 0xf0d080, false, -TILT);
  for (const z of [G, -G]) for (const x of [-0.42, -0.2, 0.2, 0.42]) f.box(0.028, 0.084, 0.008, x, top(x) - 0.012, Z(z), cols[0], false, -TILT);
  // la braguette et ses boutons, le pli au fer de la jambe gauche, les faux plis de la droite
  f.tube([0.012, 0.745, Z(D + 0.002)], [0.012, top(0) - 0.01, Z(D + 0.002)], 0.004, dark(cols[0], 0.6), false, 3); for (let i = 0; i < 3; i++) f.add(new THREE.CircleGeometry(0.011, 6), -0.012, 0.79 + i * 0.055, Z(D + 0.004), 0xf0e0b8);
  f.tube([-0.382, 0.08, Z(D + 0.01)], [-0.375, 0.42, Z(D - 0.01)], 0.004, 0xfaf6ea, false, 3); f.tube([-0.375, 0.42, Z(D - 0.01)], [-0.371, 0.72, Z(D + 0.001)], 0.004, 0xfaf6ea, false, 3); for (let i = 0; i < 7; i++) { const y = 0.24 + i * 0.065, s = i % 2 ? 1 : -1; f.tube([0.37 + s * 0.128, y, Z(D - 0.006)], [0.37 + s * 0.02, y + 0.045, Z(D - 0.004)], 0.007, dark(cols[0], 0.62), false, 3); }
  // les ourlets, et derrière deux poches, un mouchoir, une pièce au genou
  f.shell('bt', 0.298, 0.022, 0.392, -0.382, 0.076, TZ, dark(cols[0], 0.8));
  for (const s of [-1, 1]) { const x = s * 0.36; f.box(0.19, 0.15, 0.008, x, 0.68, Z(-D - 0.004), dark(cols[0], 0.86)); f.box(0.2, 0.034, 0.01, x, 0.81, Z(-D - 0.005), cols[1]); f.add(new THREE.CircleGeometry(0.012, 6).rotateY(PI), x, 0.826, Z(-D - 0.0115), 0xd8a83a); } facet(f, [[0.3, 0.82, Z(-D - 0.012)], [0.29, 0.92, Z(-D - 0.014)], [0.35, 0.88, Z(-D - 0.018)], [0.4, 0.93, Z(-D - 0.014)], [0.42, 0.82, Z(-D - 0.012)]], 0xd8503a, true);
  { const y = 0.33; f.box(0.13, 0.13, 0.006, 0.37, y, Z(-D + 0.002), 0xe0a03a, false, 0.12); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) f.tube([0.32 + i * 0.033, y + 0.065 + s * 0.052, Z(-D - 0.004)], [0.325 + i * 0.033, y + 0.065 + s * 0.076, Z(-D - 0.004)], 0.003, 0xfaf6ea, false, 3); }
}
/** Un soulier du dimanche, la pointe vers +z : semelle, empeigne ronde, talon, lacets */
function shoe(f: Lean, x: number, c: number, far = false) {
  const z = TZ, w = 0.262; f.box(w, 0.026, 0.62, x, 0, z + 0.1, 0x2a1c14); if (far) { f.shell('b', w * 0.94, 0.09, 0.56, x, 0.026, z + 0.1, c); return; }
  f.shell('b', w * 0.95, 0.075, 0.36, x, 0.026, z - 0.02, c); f.add(new THREE.SphereGeometry(1, 10, 4, 0, PI * 2, 0, PI / 2).scale(w * 0.485, 0.105, 0.22), x, 0.026, z + 0.19, dark(c, 1.12)); f.box(w, 0.03, 0.12, x, 0.0, z - 0.15, 0x2a1c14);
  f.add(new THREE.BoxGeometry(0.1, 0.012, 0.15).rotateX(0.32), x, 0.115, z + 0.2, dark(c, 0.8)); for (let i = 0; i < 3; i++) f.tube([x - 0.055, 0.112 + i * 0.014, z + 0.27 - i * 0.045], [x + 0.055, 0.12 + i * 0.014, z + 0.25 - i * 0.045], 0.006, 0xf0e0b8, false, 3);
  for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.03, 0.006, 3, 7).rotateZ(s * 0.5), x + s * 0.035, 0.165, z + 0.16, 0xf0e0b8, false, 0, -0.9); f.add(new THREE.OctahedronGeometry(0.02).scale(1.6, 0.3, 0.8), x - 0.05, 0.12, z + 0.32, dark(c, 1.9));
}
/** Un pantalon du même tissu pour quelqu'un : deux jambes rayées par-dessus celles de `folk` */
const breeches = (g: Lean, cols: [number, number], y = 0) => { for (const s of [-1, 1]) { g.shell('t', 0.031, 0.074, 0.043, s * 0.0158, y + 0.004, 0, cols[0]); g.box(0.01, 0.074, 0.0445, s * 0.0158, y + 0.004, 0, cols[1]); } };

function sundayBest(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], cols = ([[0x34557e, 0xf0e6d0], [0x9a4a32, 0xf0e2c0], [0x46705a, 0xf2ead2]] as [number, number][])[v], coat = [0x6a3a22, 0x2e2622, 0x8a4a2a][v], S = still(K);
  soil(up(f, 0.009), [[-0.62, 0.5, 0.42], [0.62, 0.5, 0.42], [-0.6, -0.46, 0.4], [0.6, -0.46, 0.4]], [0xe2d6b8, 0xd8ccb0, 0xe8dcc0][v], 2320); avenue(f, [P3.lime, P3.limeD, 0xc8c0ae], 2321); trilith(f, v, { clean: true });
  trousers(f, cols); for (const s of [-1, 1]) shoe(f, s * 0.376, coat);
  // la chaussette de la jambe trop courte
  f.shell('bt', 0.262, 0.06, 0.35, 0.376, 0.095, TZ, 0xd8503a); f.shell('bt', 0.265, 0.018, 0.353, 0.376, 0.115, TZ, 0xf6f0e2);
  // le fer à vapeur, grand comme un homme, pendu à sa potence ; deux hommes tiennent la corde sur le linteau, un troisième le guide
  { const y = slant(-PX, 1); for (const s of [-1, 1]) f.tube([-PX + s * 0.09, y - 0.01, TZ], [-PX, y + 0.2, TZ + 0.02], 0.009, P3.iron, false, 4); f.tube([-PX, y + 0.2, TZ - 0.12], [-PX, y + 0.2, TZ + 0.34], 0.011, P3.iron, false, 5); f.add(new THREE.TorusGeometry(0.026, 0.007, 3, 9).rotateY(PI / 2), -PX, y + 0.18, TZ + 0.32, 0x2a2826); f.tube([-PX, y + 0.2, TZ - 0.12], [-PX + 0.02, y + 0.09, TZ - 0.07], 0.005, P0.sennit, false, 3);
    const pv = f.w(-PX, y + 0.16, TZ + 0.32), q = f.on(K.sway(pv, [0, 0, 1], 0.075, 1.1), pv), X = -PX, Y = 0.44, Z = TZ + 0.215; q.tube([X, y + 0.16, TZ + 0.32], [X, Y + 0.17, Z + 0.05], 0.005, P0.sennit, false, 3);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.16); sh.lineTo(-0.06, 0.05); sh.lineTo(-0.07, -0.11); sh.lineTo(0.07, -0.11); sh.lineTo(0.06, 0.05); q.add(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), X, Y, Z - 0.012, 0xc8ccd0); q.add(new THREE.ExtrudeGeometry(sh, { depth: 0.055, bevelEnabled: false }).scale(0.86, 0.86, 1), X, Y, Z + 0.008, 0x3a3634); for (const e of [-1, 1]) q.tube([X, Y + (e > 0 ? 0.07 : -0.08), Z + 0.06], [X, Y + (e > 0 ? 0.05 : -0.06), Z + 0.12], 0.007, 0xb8683e, false, 4); q.tube([X, Y - 0.08, Z + 0.122], [X, Y + 0.075, Z + 0.122], 0.013, 0x8a5a3a, false, 6); q.tube([X + 0.03, Y - 0.05, Z + 0.06], [X + 0.05, Y - 0.05, Z + 0.13], 0.012, 0xb8683e, false, 5); q.add(new THREE.CircleGeometry(0.02, 6), X - 0.03, Y - 0.06, Z + 0.065, 0xffa850, 'neon');
    smokeAt(K, f, X + 0.06, Y + 0.02, Z + 0.17); folk(K, f, -0.27, TZ, -PI / 2, cloth(3, 1), { y: slant(-0.27, 1), L: [0.02, y + 0.1, 0.09], R: [0.04, y + 0.08, 0.07] }); folk(K, f, -0.15, TZ, -PI / 2, cloth(3, 3), { y: slant(-0.15, 1), L: [0.02, slant(-0.15, 1) + 0.12, 0.07], R: [0.05, slant(-0.15, 1) + 0.09, 0.05] }); rope(f, [-0.35, y + 0.095, TZ - 0.03], [-0.1, slant(-0.1, 1) + 0.09, TZ - 0.03], 0.01, 0.005);
    const w = folk(K, f, -0.64, 0.26, 1.05, cloth(3, 2), { y: 0.26, L: [-0.02, 0.4, 0.11], R: [0.03, 0.42, 0.12] }); breeches(w, cols, 0.26); f.box(0.13, 0.014, 0.13, -0.64, 0.246, 0.26, P0.bamboo); for (const a of [-1, 1]) for (const b of [-1, 1]) f.tube([-0.64 + a * 0.08, 0, 0.26 + b * 0.08], [-0.64 + a * 0.05, 0.25, 0.26 + b * 0.05], 0.007, P0.postD, false, 4); }
  // l'ourlet de la droite : une bobine grande comme un tabouret, la couturière et son aiguille longue comme le bras, celle qui tient les épingles
  { f.wall(0.045, 0.045, 0.1, 9, 0.64, 0.018, 0.2, 0xd8503a); for (const y of [0, 0.116]) f.cyl(0.06, 0.06, 0.018, 9, 0.64, y, 0.2, 0xd8b88a); f.tube([0.6, 0.07, 0.18], [0.53, 0.155, 0.09], 0.0035, 0xd8503a, false, 3); f.tube([0.53, 0.155, 0.09], [0.45, 0.16, 0.095], 0.0035, 0xd8503a, false, 3); for (let i = 0; i < 6; i++) f.tube([0.26 + i * 0.043, 0.158, TZ + 0.196], [0.275 + i * 0.043, 0.18, TZ + 0.196], 0.004, 0xd8503a, false, 3);
    folk(K, f, 0.6, 0.32, -2.2, cloth(3, 2), { long: true, sit: true, y: 0.06, skirt: P3.lime, L: [-0.03, 0.13, 0.08], R: [0.02, 0.16, 0.1] }); f.cyl(0.045, 0.045, 0.06, 7, 0.6, 0, 0.32, P0.bamboo); f.tube([0.55, 0.15, 0.255], [0.48, 0.17, 0.12], 0.0045, 0xd8dce0, false, 4); elder(K, f, 0.72, -0.02, -PI / 2, cloth(3, 4), { bun: true, skirt: P3.lime, L: [0.02, 0.12, 0.07], R: [0.04, 0.17, 0.08] }); f.box(0.03, 0.024, 0.03, 0.645, 0.12, -0.02, 0xd8503a); }
  // le mètre ruban du tailleur, monté à l'échelle, qui dit que c'est la jambe qui est trop longue
  { const x = 0.6; for (const s of [-1, 1]) f.tube([0.78, 0, -0.2 + s * 0.045], [x, 0.7, -0.2 + s * 0.035], 0.008, P0.bamboo, false, 4); for (let i = 1; i < 8; i++) { const t = i / 8; f.tube([0.78 - 0.18 * t, 0.7 * t, -0.245], [0.78 - 0.18 * t, 0.7 * t, -0.155], 0.006, P0.postD, false, 3); } folk(K, f, 0.71, -0.2, -PI / 2, P3.lime, { y: 0.34, apron: 0x3a3634, L: [0.0, 0.47, 0.1], R: [0.03, 0.5, 0.1] }); f.box(0.004, 0.5, 0.026, 0.533, 0.17, -0.2, 0xf2c84a); for (let i = 0; i < 9; i++) f.box(0.006, 0.004, i % 2 ? 0.012 : 0.022, 0.534, 0.2 + i * 0.05, -0.2, 0x2a2622); }
  // les cireurs du soulier gauche, la machine à coudre et le coupon qui n'en finit pas
  { const c = kid(K, f, -0.56, 0.2, 1.9, 0xe0b04a, { sit: false, L: [0.0, 0.13, 0.08], R: [0.03, 0.13, 0.08] }); c.box(0.07, 0.006, 0.05, 0.015, 0.125, 0.095, 0xf2c84a); f.cyl(0.026, 0.026, 0.024, 7, -0.55, 0, 0.32, 0x2a2622); }
  { const g = f.sub(-0.72, 0.68, 0.5); g.box(0.3, 0.014, 0.16, 0, 0.13, 0, 0x8a5a3a); for (const a of [-1, 1]) { g.box(0.012, 0.13, 0.13, a * 0.12, 0, 0, 0x2a2826); } g.box(0.2, 0.012, 0.07, 0, 0.03, 0.01, 0x2a2826); g.box(0.15, 0.012, 0.05, 0.0, 0.144, 0, 0x2a2826); g.box(0.026, 0.07, 0.036, 0.055, 0.15, 0, 0x2a2826); g.box(0.13, 0.026, 0.032, 0.005, 0.2, 0, 0x2a2826); g.box(0.022, 0.055, 0.026, -0.052, 0.16, 0, 0xd8a83a); g.add(new THREE.TorusGeometry(0.03, 0.006, 3, 9).rotateY(PI / 2), 0.082, 0.195, 0, 0xd8a83a); folk(S, g, -0.02, -0.15, 0, cloth(3, 4), { long: true, sit: true, y: 0.075, skirt: P3.lime, L: [-0.05, 0.155, 0.1], R: [0.03, 0.155, 0.1] }); g.box(0.07, 0.075, 0.06, -0.02, 0, -0.17, P0.bamboo);
    const T: number[][] = [[], []], q = (t: number): V3 => [-0.06 - t * 0.02, 0.15 - 0.147 * Math.min(1, t * 2.2), 0.05 + t * 0.26]; for (let i = 0; i < 4; i++) { const a = q(i / 4), b = q((i + 1) / 4); for (let k = 0; k < 5; k++) { const u = -0.07 + k * 0.028, w = u + 0.028; quad(T[k % 2], [a[0] + u, a[1] + 0.004, a[2]], [b[0] + u, b[1] + 0.004, b[2]], [b[0] + w, b[1] + 0.004, b[2]], [a[0] + w, a[1] + 0.004, a[2]]); } } soup(g, T[0], 0, 0, 0, cols[0]); soup(g, T[1], 0, 0, 0, cols[1]); }
  // il restait du tissu : la famille du maire, le petit et le chien sont habillés dans les chutes
  { const D = [[0.42, 0.62, 0], [0.54, 0.7, 1], [0.66, 0.66, 2]] as [number, number, number][]; for (const [x, z, i] of D) { if (i === 1) folk(K, f, x, z, PI + 0.2, P3.lime, { long: true, skirt: cols[0], R: [0.06, 0.2, 0.03] }); else breeches(folk(K, f, x, z, PI + 0.3 - i * 0.1, i ? cloth(3, 0) : 0x2a2826, { hat: 'brim', L: i ? [-0.03, 0.18, 0.05] : undefined }), cols); } const c = kid(K, f, 0.48, 0.52, PI, P3.lime, { L: [-0.05, 0.19, 0.04], R: [0.05, 0.19, 0.04] }); breeches(c, cols); sitDog(f, 0.7, 0.52, PI + 0.5, 0xe0cda8); f.add(new THREE.CylinderGeometry(0.017, 0.0245, 0.045, 5, 1, true).rotateX(0.25), 0.7, 0.044, 0.515, cols[0]); const h = f.sub(0.32, 0.86, 0.6); hen(h, 0, 0, 0); }
  // derrière : les pièces de tissu du marchand, la fanfare qui répète
  { const g = f.sub(-0.62, -0.66, 0.3); for (let i = 0; i < 5; i++) { const u = -0.12 + (i % 3) * 0.075 + (i > 2 ? 0.037 : 0), y = i > 2 ? 0.1 : 0.036; stick(g, [u, y, -0.13], [u, y, 0.13], 0.036, [cols[0], cols[1], 0xd8786c, P3.paintGreen, 0xe0b04a][i], 'z'); } folk(K, g, 0.18, 0.04, -PI / 2, cloth(3, 1), { hat: 'brim', R: [0.05, 0.1, 0.06] }); }
  { const g = f.sub(0.58, -0.68, PI); [0, 1, 2].forEach((i) => { const x = -0.14 + i * 0.14, m = folk(K, g, x, 0, i * 0.2 - 0.2, 0x34557e, { L: [-0.02, i === 1 ? 0.1 : 0.17, 0.06], R: [0.02, i === 1 ? 0.1 : 0.17, 0.07], hat: 'brim' }); if (i === 1) { m.add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 9).rotateX(PI / 2), 0, 0.1, 0.075, 0xd8503a); m.add(new THREE.CircleGeometry(0.046, 9), 0, 0.1, 0.1005, 0xfaf6ea); } else { m.tube([0, 0.175, 0.04], [0, 0.18, 0.11], 0.006, 0xd8a83a, false, 4); m.add(new THREE.CylinderGeometry(0.008, 0.028, 0.035, 7, 1, true).rotateX(-PI / 2), 0, 0.18, 0.125, 0xd8a83a); } }); }
  // les lampions de l'anniversaire, les réverbères le long de l'avenue, les drapeaux
  for (const s of [-1, 1]) { for (const z of [0.32, 0.94, -0.5, -0.94]) gasLamp(f, s * 0.275, z, 0.3); for (const z of [s < 0 ? 0.44 : 0.12, -0.6]) { f.wall(0.009, 0.013, 0.86, 5, s * 0.92, 0, z, P3.lime); const a: V3 = [s * 0.56, slant(s * 0.56) + 0.13, TZ + (z > 0 ? 0.2 : -0.2)], b: V3 = [s * 0.92, 0.84, z]; rope(f, a, b, 0.09, 0.003, 0x2a2622); for (let i = 0; i < 4; i++) { const t = (i + 0.6) / 4.4, y = a[1] + (b[1] - a[1]) * t - 0.36 * t * (1 - t) * 0.5 - 0.035; f.add(new THREE.OctahedronGeometry(0.024).scale(1, 1.15, 1), a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t, [0xffd890, 0xff9a70, 0xffe8b8][i % 3], 'neon'); } } }
  { const pv = f.w(0.92, 0.86, 0.12), q = f.on(K.sway(pv, [0, 1, 0], 0.4, 1.0), pv); q.shell('', 0.14, 0.085, 0.005, 0.85, 0.88, 0.12, TEAM_FLAG); f.tube([0.92, 0.84, 0.12], [0.92, 0.98, 0.12], 0.007, P3.lime, false, 4); f.tube([-0.92, 0.84, 0.44], [-0.92, 0.98, 0.44], 0.007, P3.lime, false, 4); flag(f, -0.92, 0.89, 0.44, 0.1, 0, 0.66); }
  for (const [x, z, s, c] of [[-0.94, 0.12, 0.07, 0xd8786c], [0.95, 0.4, 0.07, 0xd8786c], [-0.3, -0.72, 0.05, 0x5e8f3e], [0.92, 0.9, 0.07, 0x5e8f3e], [-0.9, 0.92, 0.07, 0x5e8f3e]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c);
  cocotier(f, -0.86, -0.88, 0.9, 2393, { lean: 0.03, ry: 2.6, leaf, crown: 0.19 }); cocotier(f, 0.88, -0.88, 0.8, 2394, { lean: 0.03, ry: 0.4, leaf, crown: 0.18 });

  if (!K.far) return;
  const q = new Lean(K.far()); soil(up(q, 0.009), [[-0.56, 0.45, 0.35], [0.56, 0.45, 0.35], [-0.56, -0.42, 0.34], [0.56, -0.42, 0.34]], [0xe2d6b8, 0xd8ccb0, 0xe8dcc0][v], 2320); q.box(0.43, 0.006, 1.96, 0, 0, 0, P3.limeD); trilith(q, v, { far: true, bare: true }); trousers(q, cols, true); for (const s of [-1, 1]) { shoe(q, s * 0.376, coat, true); for (const z of [0.32, 0.94, -0.94]) { q.wall(0.01, 0.014, 0.3, 3, s * 0.275, 0, z, 0x2a2826); q.shell('b', 0.042, 0.05, 0.042, s * 0.275, 0.3, z, 0xffd08a, true); } for (const z of [s < 0 ? 0.44 : 0.12, -0.6]) q.wall(0.01, 0.013, z > 0 ? 0.97 : 0.86, 3, s * 0.92, 0, z, P3.lime); for (const z of [s < 0 ? 0.44 : 0.12, -0.6]) for (let i = 0; i < 2; i++) { const t = 0.35 + i * 0.35; q.add(new THREE.OctahedronGeometry(0.03), s * (0.56 + 0.36 * t), 0.86, TZ + (z - TZ) * t, 0xffd890, 'neon'); } }
  q.shell('b', 0.262, 0.05, 0.35, 0.376, 0.105, TZ, 0xd8503a); q.box(0.13, 0.26, 0.09, -PX, 0.34, TZ + 0.25, 0x4a4644); q.box(0.14, 0.014, 0.14, -0.64, 0.246, 0.26, P0.bamboo); dot(q, -0.64, 0.26, 0.26, cloth(3, 2)); dot(q, 0.6, 0, 0.32, cloth(3, 2), 0.11); dot(q, 0.72, 0, -0.02, cloth(3, 4)); dot(q, 0.71, 0.34, -0.2, P3.lime); for (const [x, z, c] of [[0.42, 0.62, 0x2a2826], [0.54, 0.7, P3.lime], [0.66, 0.66, 0xe8e0d0]]) dot(q, x, 0, z, c); q.box(0.3, 0.14, 0.16, -0.72, 0, 0.68, 0x8a5a3a, false, 0, 0.5); dot(q, -0.8, 0, 0.55, cloth(3, 4), 0.12); q.box(0.26, 0.12, 0.26, -0.62, 0, -0.66, cols[0], false, 0, 0.3); for (const x of [0.44, 0.58, 0.72]) dot(q, x, 0, -0.68, 0x34557e); for (const x of [-0.27, -0.15]) dot(q, x, slant(x, 1), TZ, cloth(3, 1)); q.shell('', 0.14, 0.085, 0.008, 0.85, 0.88, 0.12, TEAM_FLAG);
  cocotier(q, -0.82, -0.84, 0.9, 2393, { far: true, lean: 0, crown: 0.14 }); cocotier(q, 0.84, -0.84, 0.8, 2394, { far: true, lean: 0, crown: 0.13 });
}

// ---------- Âge 4 : le match des anciens ----------

const OURS = 0x24466e, THEIRS = 0xe0a83a, HOAR = 0xf2eee4;
/** Un ancien dans la mêlée, le dos à plat, la tête en avant vers +z local. 62 triangles */
function bent(f: Lean, x: number, z: number, ry: number, c: number, seed: number, y = 0) {
  const g = up(f.sub(x, z, ry), y), sk = [0x9a6a44, 0xb07a50, 0x8a5a3a][seed % 3]; for (const s of [-1, 1]) { g.tube([s * 0.015, 0.078, -0.04], [s * 0.017, 0.03, -0.05 - (s > 0 ? 0.02 : 0)], 0.012, 0xf4f0e6, false, 4); g.tube([s * 0.017, 0.034, -0.05 - (s > 0 ? 0.02 : 0)], [s * 0.018, 0, -0.075 - (s > 0 ? 0.02 : 0)], 0.009, sk, false, 4); g.tube([s * 0.026, 0.1, 0.03], [s * 0.062, 0.094, 0.052], 0.009, c, false, 4); }
  limb(g, [0, 0.082, -0.05], [0, 0.104, 0.042], 0.029, 0.03, c, 5); limb(g, [0, 0.09, -0.018], [0, 0.097, 0.01], 0.0325, 0.0335, 0xf4f0e6, 5); g.shell('', 0.032, 0.03, 0.034, 0, 0.078, 0.062, sk); g.shell('b', 0.036, 0.016, 0.037, 0, 0.1, 0.059, HOAR);
}
/** Canne accrochée par sa crosse */
const cane = (f: Lean, x: number, z: number, h: number, c: number) => { f.tube([x, h - 0.012, z], [x, h - 0.15, z + 0.012], 0.0048, c, false, 4); f.add(new THREE.TorusGeometry(0.013, 0.0048, 3, 6, PI).rotateY(PI / 2), x, h - 0.012, z - 0.013, c); };
/** Le ballon ovale. 36 triangles */
const oval = (f: Lean, x: number, y: number, z: number, s = 1) => { f.add(new THREE.SphereGeometry(0.036 * s, 6, 3).rotateZ(PI / 2).scale(1.5, 1, 1), x, y, z, 0xb0623a, false, 0.5, 0, 0.4); f.add(new THREE.CylinderGeometry(0.0345 * s, 0.0345 * s, 0.012 * s, 6, 1, true).rotateZ(PI / 2), x, y, z, 0xfaf6ea, false, 0.5, 0, 0.4); };

function oldBoys(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), gr = ([[0x86a850, 0x769a44], [0x7ea456, 0x6e964a], [0x93a94e, 0x839b42]] as [number, number][])[v], glu = P4.glulam;
  // le terrain tondu en bandes, ses lignes à la chaux ; la ligne de but passe entre les deux pierres
  const G: number[][] = [[], []], W: number[] = [], flat = (o: number[], x0: number, x1: number, z0: number, z1: number, y: number) => quad(o, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
  for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-0.97, -0.225] : [0.225, 0.97]; for (let i = 0; i < 8; i++) flat(G[(i + (s > 0 ? 1 : 0)) % 2], a, b, -0.97 + i * 0.2425, -0.97 + (i + 1) * 0.2425, 0.004); for (const z of [-0.93, TZ - 0.006, 0.42, 0.93]) flat(W, s < 0 ? -0.94 : 0.225, s < 0 ? -0.225 : 0.94, z, z + 0.013, 0.007); flat(W, s < 0 ? -0.94 : 0.927, s < 0 ? -0.927 : 0.94, -0.93, 0.943, 0.007); }
  soup(f, G[0], 0, 0, 0, gr[0]); soup(f, G[1], 0, 0, 0, gr[1]); soup(f, W, 0, 0, 0, 0xfaf6ea); avenue(f, [P4.concrete, P4.concreteD, 0xdcd8d0], 2341); trilith(f, v);
  // les deux perches posées sur les vieilles pierres, une bague de couleur à chaque mètre, et les protections au pied
  for (const s of [-1, 1]) { const x = s * PX, y = slant(x, 1); f.wall(0.024, 0.028, 1.74 - y, 8, x, y - 0.01, TZ, 0xf6f2ea); f.cup(0.05, 0.056, 0.03, 8, x, y - 0.012, TZ, P4.steel); for (let i = 0; i < 3; i++) f.wall(0.0275, 0.028, 0.05, 8, x, 1.26 + i * 0.19, TZ, i % 2 ? THEIRS : OURS); f.ball(0.028, x, 1.745, TZ, 0xd8a83a); f.shell('b', 0.268, 0.3, 0.372, s * 0.372, 0.004, TZ, s < 0 ? OURS : THEIRS); for (const h of [0.05, 0.22]) f.shell('bt', 0.272, 0.02, 0.376, s * 0.372, h, TZ, 0xf4f0e6); }
  // la mêlée des grands-pères : trois contre trois et leurs pousseurs ; la petite arbitre regarde dessous
  { const g = f.sub(-0.6, 0.24, 0.12); for (const s of [-1, 1]) { for (let i = -1; i < 2; i++) bent(g, s * 0.075, i * 0.066, -s * PI / 2, s < 0 ? OURS : THEIRS, i + 1); for (const i of [-1, 1]) bent(g, s * 0.185, i * 0.034, -s * PI / 2, s < 0 ? OURS : THEIRS, i + 2); } oval(g, -0.02, 0.03, 0.12, 0.8); elder(K, g, 0.0, 0.2, PI, OURS, { legs: 0xf4f0e6, L: [-0.03, 0.09, 0.07], R: [0.03, 0.09, 0.07] }); const c = kid(K, f, -0.36, 0.42, -2.3, 0x2a2826, { L: [-0.02, 0.16, 0.05], R: [0.07, 0.21, 0.0] }); c.add(new THREE.OctahedronGeometry(0.01), -0.012, 0.165, 0.054, 0xd8dce0); }
  // le ballon va et vient par-dessus le linteau : un ancien de chaque côté le renvoie, personne ne veut perdre
  { const pv: V3 = f.w(0, 0.24, -0.05), q = f.on(K.sway(pv, [0.9, 0, -0.43], 0.66, 1.25), pv); oval(q, 0, 1.44, -0.05, 1.25); elder(K, f, 0.37, 0.72, PI + 0.4, OURS, { legs: 0xf4f0e6, step: 0.055, L: [-0.09, 0.17, 0.02], R: [0.09, 0.15, -0.02] }); elder(K, f, -0.37, -0.76, 0.4, THEIRS, { legs: 0xf4f0e6, step: 0.055, L: [-0.09, 0.17, 0.02], R: [0.09, 0.15, -0.02], beard: [HOAR, 0.05] }); }
  // celui qui file à l'essai, sa petite-fille derrière avec l'écharpe : il va prendre froid ; un adversaire suit au pas
  { const g = f.sub(0.62, 0.2, 2.5); const e = elder(K, g, 0, 0.12, 0, THEIRS, { legs: 0xf4f0e6, step: 0.05, L: [0.0, 0.11, 0.05], R: [0.035, 0.12, 0.045] }); oval(e, 0.02, 0.115, 0.045, 0.75); folk(K, g, 0.02, -0.08, 0, 0xd8786c, { long: true, step: 0.045, L: [-0.05, 0.19, 0.07], R: [0.05, 0.19, 0.07] }); for (let i = 0; i < 4; i++) g.box(0.026, 0.012, 0.03, -0.04 + i * 0.03, 0.185 - Math.abs(i - 1.5) * 0.008, 0.0 + (i % 2) * 0.008, i % 2 ? 0xf4f0e6 : 0xd8503a); elder(K, g, -0.12, -0.2, 0.2, OURS, { legs: 0xf4f0e6, step: 0.02, R: [0.05, 0.08, 0.05] }); }
  // avant d'entrer, chacun a laissé sa canne et son chapeau
  { const g = f.sub(0.72, 0.66, -0.5); for (const s of [-1, 1]) g.box(0.016, 0.2, 0.05, s * 0.17, 0, 0, glu); g.tube([-0.17, 0.19, 0], [0.17, 0.19, 0], 0.009, glu, false, 5); for (let i = 0; i < 7; i++) cane(g, -0.138 + i * 0.046, 0.012, 0.21, [0x6a4a2a, 0x8a5a3a, 0x3a2a20, 0xa07850][i % 4]); g.box(0.34, 0.012, 0.07, 0, 0.03, 0, glu); for (const [x, c] of [[-0.11, 0xe0cda0], [0.0, 0xd8c090], [0.11, 0xe8d8b0]]) { g.cyl(0.042, 0.042, 0.006, 9, x, 0.042, 0, c); g.cyl(0.02, 0.024, 0.026, 7, x, 0.046, 0, c); g.wall(0.0245, 0.0245, 0.008, 7, x, 0.048, 0, 0x5a3420); } }
  // le banc de touche : on souffle, une couverture sur les genoux, un petit masse les épaules ; le seau et la grosse éponge
  { const g = f.sub(0.87, -0.4, -PI / 2); g.box(0.36, 0.016, 0.09, 0, 0.055, 0, glu); for (const s of [-1, 1]) { g.box(0.016, 0.055, 0.08, s * 0.15, 0, 0, P4.glulamD); g.tube([s * 0.17, 0, -0.07], [s * 0.17, 0.26, -0.07], 0.008, P4.glulamD, false, 4); g.tube([s * 0.17, 0.26, -0.07], [s * 0.17, 0.3, 0.09], 0.008, P4.glulamD, false, 4); } facet(g, [[-0.19, 0.265, -0.08], [-0.19, 0.31, 0.11], [0.19, 0.31, 0.11], [0.19, 0.265, -0.08]], P4.concrete, true); [-0.1, 0.0, 0.1].forEach((x, i) => { elder(still(K), g, x, 0, 0, i === 1 ? THEIRS : OURS, { sit: true, y: 0.072, bun: i === 2 }); g.box(0.075, 0.012, 0.075, x, 0.092, 0.045, [0xd8786c, P3.paintGreen, 0xe8e0d0][i]); }); kid(K, g, 0.0, -0.1, 0, 0xe0b04a, { y: 0.07, L: [-0.03, 0.22, 0.09], R: [0.03, 0.22, 0.09] }); }
  { const c = kid(K, f, -0.42, 0.62, -2.4, 0xd8786c, { step: 0.03, L: [-0.05, 0.08, 0.03], R: [0.05, 0.2, 0.05] }); c.cup(0.03, 0.024, 0.04, 7, -0.055, 0.03, 0.035, P4.steel); c.box(0.06, 0.04, 0.045, 0.05, 0.205, 0.055, 0xf0c848); }
  // la tribune : les petits-enfants font plus de bruit que le match
  { const g = f.sub(0.6, -0.74, 0.0); for (let i = 0; i < 3; i++) { g.box(0.5, 0.014, 0.09, 0, 0.06 + i * 0.07, 0.09 - i * 0.09, glu); for (const s of [-1, 0, 1]) g.box(0.016, 0.06 + i * 0.07, 0.016, s * 0.22, 0, 0.09 - i * 0.09, P4.glulamD); }
    ([[-0.18, 0, 0], [-0.05, 0, 1], [0.12, 0, 2], [-0.12, 1, 3], [0.03, 1, 4], [0.18, 1, 5], [-0.04, 2, 1]] as [number, number, number][]).forEach(([x, i, c]) => { const y = 0.074 + i * 0.07, z = 0.09 - i * 0.09, hi = c % 2; const o = hi ? { L: [-0.05, y / 0.86 + 0.18, 0.02] as V3, R: [0.05, y / 0.86 + 0.18, 0.02] as V3 } : {}; const e = folk(still(K), g.sub(x, z, 0, 0.86), 0, 0, 0, cloth(4, c), { sit: true, y: y / 0.86, long: c % 3 === 0, ...o }); if (hi) for (let k = 0; k < 4; k++) e.box(0.026, 0.02, 0.004, -0.039 + k * 0.026, y / 0.86 + 0.172, 0.022, [OURS, 0xf4f0e6, THEIRS, 0xf4f0e6][(k + c) % 4]); }); }
  // le tableau : tant de victoires pour nous, tant pour eux, et le petit qui ajoute un bâton n'arrange rien
  { const g = f.sub(-0.8, -0.25, 0.66, 0.84); for (const s of [-1, 1]) { g.box(0.022, 0.56, 0.022, s * 0.25, 0, -0.012, P4.glulamD); g.tube([s * 0.25, 0.4, -0.02], [s * 0.25, 0, -0.16], 0.009, P4.glulamD, false, 4); } g.box(0.56, 0.3, 0.016, 0, 0.25, 0, 0x2c4438); g.box(0.6, 0.022, 0.028, 0, 0.55, 0, glu); g.box(0.6, 0.022, 0.028, 0, 0.236, 0, glu); for (const [k, c] of [[0, OURS], [1, THEIRS]]) { const y = 0.42 - k * 0.14; g.plate(0.07, 0.08, 0.006, -0.225, y, 0.011, c); for (let i = 0; i < 3; i++) { const x = -0.14 + i * 0.135; for (let j = 0; j < 4; j++) g.plate(0.007, 0.082, 0.003, x + j * 0.022, y, 0.0095, 0xfaf6ea); facet(g, [[x - 0.014, y + 0.014, 0.0115], [x - 0.014, y + 0.024, 0.0115], [x + 0.08, y + 0.068, 0.0115], [x + 0.08, y + 0.058, 0.0115]], 0xfaf6ea, true); } } for (const s of [-1, 1]) g.tube([0.24 + s * 0.035, 0, 0.13], [0.24 + s * 0.03, 0.34, 0.03], 0.007, glu, false, 4); for (let i = 1; i < 5; i++) g.tube([0.206, i * 0.068, 0.13 - i * 0.02], [0.274, i * 0.068, 0.13 - i * 0.02], 0.005, glu, false, 3); kid(K, g, 0.24, 0.085, PI, 0xd8786c, { y: 0.27, L: [-0.02, 0.4, 0.04], R: [0.02, 0.47, 0.05] }); g.box(0.22, 0.014, 0.05, 0, 0.575, 0.03, 0xfff0d0, true); }
  // la coupe : le bol à kava de la paix, ses rubans aux deux couleurs, et les oranges de la mi-temps
  { const g = f.sub(-0.74, 0.76, 0.5); g.box(0.28, 0.014, 0.13, 0, 0.12, 0, glu); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.014, 0.12, 0.014, a * 0.12, 0, b * 0.05, P4.glulamD); g.wall(0.056, 0.03, 0.045, 9, -0.06, 0.16, 0, 0x7a5236); g.add(new THREE.CircleGeometry(0.052, 9).rotateX(-PI / 2), -0.06, 0.198, 0, 0xb8a078); g.cyl(0.018, 0.03, 0.028, 7, -0.06, 0.134, 0, 0x5e3e28); for (const s of [-1, 1]) facet(g, [[-0.06 + s * 0.054, 0.2, 0.012], [-0.06 + s * 0.064, 0.09, 0.075], [-0.06 + s * 0.04, 0.09, 0.075], [-0.06 + s * 0.034, 0.2, 0.03]], s < 0 ? OURS : THEIRS, true); for (let i = 0; i < 6; i++) g.add(new THREE.OctahedronGeometry(0.015), 0.04 + (i % 3) * 0.032, 0.148, -0.02 + Math.floor(i / 3) * 0.036, i % 2 ? 0xe88a2a : 0xf0a040); elder(K, g, 0.03, -0.12, 0, cloth(4, 2), { bun: true, skirt: P3.lime, L: [-0.03, 0.16, 0.07], R: [0.04, 0.16, 0.08] }); }
  // sur le linteau, les deux juges de but, chacun son drapeau, jamais du même avis
  for (const [x, s, up1] of [[-0.12, -1, 0], [0.13, 1, 1]]) { const y = slant(x, 1) - 0.008, c = kid(K, f, x, TZ + 0.1, 0.2 * s, s < 0 ? OURS : THEIRS, { sit: true, y: y / 0.74, R: up1 ? [0.045, y / 0.74 + 0.17, 0.02] : [0.06, y / 0.74 + 0.02, 0.05] }), k = y / 0.74; if (up1) { c.tube([0.045, k + 0.16, 0.02], [0.05, k + 0.29, 0.02], 0.005, glu, false, 3); c.shell('', 0.08, 0.055, 0.005, 0.09, k + 0.23, 0.02, 0xd8503a); } else { c.tube([0.05, k + 0.02, 0.05], [0.15, k - 0.02, 0.06], 0.005, glu, false, 3); c.shell('', 0.05, 0.06, 0.005, 0.15, k - 0.06, 0.06, 0xd8503a); } }
  // la nuit : deux mâts de stade au fond, les lampes de l'avenue, le bas du linteau ; le drapeau du village
  for (const s of [-1, 1]) { f.wall(0.013, 0.02, 1.16, 6, s * 0.93, 0, -0.93, P4.steel); const g = up(f.sub(s * 0.93, -0.93, -s * 0.62), 1.12); g.box(0.2, 0.13, 0.024, 0, 0, 0, 0x4a5058); for (let i = 0; i < 6; i++) g.box(0.052, 0.05, 0.01, -0.062 + (i % 3) * 0.062, 0.01 + Math.floor(i / 3) * 0.06, 0.016, 0xfff4d8, 'neon'); for (const z of [0.36, 0.94, -0.5]) lamp4(f, s * 0.27, z, -s * PI / 2, 0.34); f.box(0.2, 0.01, 0.02, s * 0.12, slant(s * 0.12) - 0.012, TZ + 0.1, 0xffe0a8, true, -TILT); }
  { f.wall(0.008, 0.011, 0.72, 5, -0.93, 0, 0.36, P4.steel); const pv = f.w(-0.93, 0.68, 0.36), q = f.on(K.sway(pv, [0, 1, 0], 0.4, 1.0), pv); q.shell('', 0.15, 0.1, 0.005, -0.85, 0.6, 0.36, TEAM_FLAG); } sitDog(f, -0.86, 0.5, 2.4, 0xb8865a); cocotier(f, -0.78, -0.8, 0.8, 2394, { lean: 0.03, ry: 2.6, crown: 0.18 });

  if (!K.far) return;
  const q = new Lean(K.far()); soup(q, G[0], 0, 0, 0, gr[0]); soup(q, G[1], 0, 0, 0, gr[1]); soup(q, W, 0, 0, 0, 0xfaf6ea); q.box(0.43, 0.006, 1.96, 0, 0, 0, P4.concreteD); trilith(q, v, { far: true });
  for (const s of [-1, 1]) { const x = s * PX, y = slant(x, 1); q.wall(0.026, 0.03, 1.76 - y, 5, x, y - 0.02, TZ, 0xf6f2ea); q.wall(0.031, 0.031, 0.06, 5, x, 1.3, TZ, s < 0 ? OURS : THEIRS); q.shell('b', 0.268, 0.3, 0.372, s * 0.372, 0.004, TZ, s < 0 ? OURS : THEIRS); q.wall(0.014, 0.02, 1.16, 3, s * 0.93, 0, -0.93, P4.steel); q.box(0.2, 0.13, 0.03, s * 0.93, 1.12, -0.93, 0xfff4d8, 'neon', 0, -s * 0.62); for (const z of [0.36, 0.94]) { q.wall(0.01, 0.01, 0.32, 3, s * 0.27, 0, z, glu); q.box(0.03, 0.014, 0.07, s * 0.27, 0.32, z, 0xffe0a8, true); } for (const i of [-1, 1]) q.shell('b', 0.2, 0.07, 0.06, -0.6 + s * 0.12, 0.05, 0.24 + i * 0.045, s < 0 ? OURS : THEIRS); }
  dot(q, 0.37, 0, 0.72, OURS, 0.14, HOAR); dot(q, -0.37, 0, -0.76, THEIRS, 0.14, HOAR); dot(q, 0.69, 0, 0.1, THEIRS, 0.14, HOAR); dot(q, 0.57, 0, 0.26, 0xd8786c); dot(q, 0.6, 0, 0.42, OURS, 0.14, HOAR); dot(q, -0.36, 0, 0.42, 0x2a2826, 0.1); q.box(0.34, 0.17, 0.05, 0.72, 0, 0.66, glu, false, 0, -0.5); q.box(0.1, 0.07, 0.36, 0.87, 0, -0.4, glu); for (const z of [-0.1, 0, 0.1]) dot(q, 0.87, 0.07, -0.4 + z, z ? OURS : THEIRS, 0.08, HOAR); q.box(0.5, 0.07, 0.1, 0.6, 0, -0.65, glu); q.box(0.5, 0.14, 0.1, 0.6, 0, -0.74, glu); q.box(0.5, 0.21, 0.1, 0.6, 0, -0.83, glu); for (const [x, i, c] of [[-0.18, 0, 0], [-0.03, 0, 1], [0.12, 0, 2], [-0.12, 1, 3], [0.05, 1, 4], [0.18, 1, 5], [0.0, 2, 1]]) dot(q, 0.6 + x, 0.07 + i * 0.07, -0.65 - i * 0.09, cloth(4, c), 0.08);
  { const g = q.sub(-0.8, -0.25, 0.66, 0.84); g.box(0.56, 0.32, 0.02, 0, 0.24, 0, 0x2c4438); for (const s of [-1, 1]) g.box(0.022, 0.24, 0.022, s * 0.25, 0, 0, P4.glulamD); for (const [y, c] of [[0.42, OURS], [0.28, THEIRS]]) { g.plate(0.07, 0.08, 0.008, -0.225, y, 0.011, c); g.plate(0.34, 0.06, 0.006, 0.05, y, 0.011, 0xc8d0c4); } } cocotier(q, -0.8, -0.82, 0.8, 2394, { far: true, lean: 0, crown: 0.14 }); q.box(0.28, 0.14, 0.13, -0.74, 0, 0.76, glu, false, 0, 0.5); dot(q, -0.78, 0, 0.64, cloth(4, 2), 0.14, HOAR); q.wall(0.01, 0.01, 0.72, 3, -0.93, 0, 0.36, P4.steel); q.shell('', 0.15, 0.1, 0.008, -0.85, 0.6, 0.36, TEAM_FLAG);
}

// ---------- Âge 5 : la course par-dessus ----------

/** L'arche d'eau : ses deux jambes droites jusqu'à YC, puis le demi-cercle de rayon RA ; `s` : la longueur depuis le sommet, `h` : la hauteur au-dessus de l'eau (vers le dehors) */
const RA = 0.79, YC = 0.8, WR = 0.15;
const arch = (s: number, h: number, w: number): V3 => { const q = (RA * PI) / 2, a = Math.max(-PI / 2, Math.min(PI / 2, s / RA)), d = Math.max(0, Math.abs(s) - q), r = RA + h; return [Math.sin(a) * r, YC + Math.cos(a) * r - d, w]; };
/** Un pavé couché sur l'arche, du bas `h0` au haut `h1`, sans son dessous ; `u` : 1 dessus, -1 dessous (la tête en bas) */
function onArch(o: number[], s: number, w: number, L: number, W: number, h0: number, h1: number, u: number, top = 1) {
  const P = (a: number, b: number, h: number): V3 => arch(s + a * L * (h === h1 ? top : 1) / 2, u * h, w + b * W * (h === h1 ? top : 1) / 2), A = [P(-1, 1, h0), P(1, 1, h0), P(1, -1, h0), P(-1, -1, h0)], B = [P(-1, 1, h1), P(1, 1, h1), P(1, -1, h1), P(-1, -1, h1)];
  const add = (a: V3, b: V3, c: V3, d: V3) => (u > 0 ? quad(o, a, b, c, d) : quad(o, d, c, b, a)); for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; add(A[i], A[e], B[e], B[i]); } add(B[0], B[1], B[2], B[3]);
}
/** Une pirogue de course et ses pagayeurs, sur l'arche ou dessous. 230 triangles, 50 de loin */
function racer(f: Lean, s: number, w: number, u: number, c: number, shirt: number, far = false) {
  const len = 0.4, H1: number[] = [], H2: number[] = [], B: number[] = [], S: number[] = [], D: number[] = [], P: number[] = [], st = far ? [-1, 0, 1] : [-1, -0.6, 0, 0.6, 1];
  const R = st.map((t): V3[] => { const q = Math.pow(1 - t * t, 0.6) * 0.036, a = s + (t * len) / 2, k = 0.012 + 0.03 * t * t * t * t; return [arch(a, u * (0.036 + k), w - q), arch(a, u * 0.004, w), arch(a, u * (0.036 + k), w + q)]; }), add = (o: number[], a: V3, b: V3, d: V3, e: V3) => (u > 0 ? quad(o, a, b, d, e) : quad(o, e, d, b, a));
  for (let i = 0; i + 1 < R.length; i++) { add(H1, R[i][1], R[i + 1][1], R[i + 1][2], R[i][2]); add(H1, R[i][0], R[i + 1][0], R[i + 1][1], R[i][1]); add(H2, R[i][2], R[i + 1][2], R[i + 1][0], R[i][0]); }
  soup(f, H1, 0, 0, 0, c); soup(f, H2, 0, 0, 0, dark(c, 0.6));
  for (const t of far ? [-0.06, 0.07] : [-0.1, 0, 0.1]) { onArch(B, s + t, w, 0.036, 0.05, 0.03, 0.092, u, 0.9); onArch(S, s + t + 0.008, w, 0.03, 0.03, 0.092, 0.122, u); onArch(D, s + t + 0.004, w, 0.036, 0.034, 0.12, 0.132, u, 0.86); if (!far) { const a = arch(s + t + 0.03, u * 0.105, w + 0.028), b = arch(s + t + 0.055, u * 0.004, w + 0.056), e = arch(s + t, u * 0.085, w + 0.024); f.tube(a, b, 0.0045, P5.shellD, false, 3); f.tube(e, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], 0.007, shirt, false, 3); onArch(P, s + t + 0.052, w + 0.054, 0.008, 0.022, 0.002, 0.034, u); } }
  soup(f, B, 0, 0, 0, shirt); soup(f, S, 0, 0, 0, 0x9a6a44); soup(f, D, 0, 0, 0, 0x2a221e); if (P.length) soup(f, P, 0, 0, 0, P5.neon2);
  // (le balancier, du côté du bord)
  if (!far) { const k = w > 0 ? -1 : 1; f.tube(arch(s - 0.12, u * 0.012, w + k * 0.075), arch(s, u * 0.012, w + k * 0.075), 0.007, P5.shell, false, 4); f.tube(arch(s, u * 0.012, w + k * 0.075), arch(s + 0.12, u * 0.012, w + k * 0.075), 0.007, P5.shell, false, 4); for (const t of [-0.07, 0.07]) f.tube(arch(s + t, u * 0.045, w), arch(s + t, u * 0.014, w + k * 0.075), 0.004, P5.shellD, false, 3); }
}
/** Le ruban d'eau, ses deux faces, ses bords d'écume et ses deux fils de lumière */
function waterArch(f: Lean, far = false) {
  const q = (RA * PI) / 2, n = far ? 8 : 16, S = [-q - YC, ...(far ? [] : [-q - YC / 2]), ...Array.from({ length: n + 1 }, (_, i) => -q + (i / n) * 2 * q), ...(far ? [] : [q + YC / 2]), q + YC], O: number[] = [], E: number[] = [];
  for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1]; quad(O, arch(a, 0, WR), arch(b, 0, WR), arch(b, 0, -WR), arch(a, 0, -WR)); quad(O, arch(a, -0.028, -WR), arch(b, -0.028, -WR), arch(b, -0.028, WR), arch(a, -0.028, WR)); quad(E, arch(a, -0.028, WR), arch(b, -0.028, WR), arch(b, 0, WR), arch(a, 0, WR)); quad(E, arch(b, -0.028, -WR), arch(a, -0.028, -WR), arch(a, 0, -WR), arch(b, 0, -WR)); if (!far) for (const w of [-1, 1]) f.tube(arch(a, -0.014, w * (WR + 0.006)), arch(b, -0.014, w * (WR + 0.006)), 0.0065, P5.neon, 'neon', 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O.map((x) => x * f.k), 3)); f.p.water(fallWater(g, YC + RA + 0.02, 0), f.X(0, 0), f.base, f.Z(0, 0), 0x7f9fdc, f.ry); soup(f, E, 0, 0, 0, 0xdfe6fa, far ? 'neon' : false);
}
/** Un supporter sur les mains, pour voir la course du dessous à l'endroit. 70 triangles */
function upside(f: Lean, x: number, z: number, ry: number, c: number, seed: number, k = 1) {
  const g = f.sub(x, z, ry, k * 1.12), sk = [0x9a6a44, 0xb07a50, 0x8a5a3a][seed % 3]; for (const s of [-1, 1]) { g.tube([s * 0.03, 0.09, 0], [s * 0.056, 0.0, 0.014], 0.0095, sk, false, 4); const e: V3 = seed % 2 ? [s * 0.018, 0.236, s * 0.03] : [s * 0.05, 0.232, 0]; g.tube([s * 0.014, 0.155, 0], e, 0.0125, 0x4a4660, false, 4); g.box(0.022, 0.012, 0.036, e[0], e[1], e[2] + 0.009, sk); }
  g.shell('', 0.055, 0.075, 0.035, 0, 0.084, 0, c); g.shell('', 0.032, 0.034, 0.032, 0, 0.05, 0.002, sk); g.shell('', 0.036, 0.014, 0.036, 0, 0.038, 0.001, 0x2a221e); if (seed % 3 === 0) g.shell('b', 0.03, 0.03, 0.012, 0, 0.012, -0.012, 0x2a221e);
}
/** Grand parapluie de nacre et ceux qui s'abritent dessous */
const brolly = (f: Lean, x: number, z: number, h: number, r: number, c: number) => { f.wall(0.0055, 0.0055, h, 4, x, 0, z, P5.shellD); f.add(new THREE.ConeGeometry(r, r * 0.42, 8, 1, true), x, h + r * 0.1, z, c); f.add(new THREE.ConeGeometry(r * 0.99, r * 0.4, 8, 1, true).scale(-1, 1, 1), x, h + r * 0.095, z, dark(c, 0.7)); };

function overTheTop(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), sand = [0xe8e2da, 0xdcd6d6, 0xece4d0][v], A = [P5.neon, 0xc88ab8, 0x7a8ae0][v], B = 0xe8b04a, RY = -0.12, g = f.sub(0, TZ, RY);
  soil(up(f, 0.009), [[-0.6, 0.5, 0.42], [0.62, 0.5, 0.42], [-0.6, -0.46, 0.42], [0.6, -0.46, 0.42]], sand, 2350); avenue(f, [P5.shell, P5.shellD, P5.weave], 2351); for (const s of [-1, 1]) f.box(0.012, 0.006, 1.94, s * 0.222, 0.004, 0, P5.neon, 'neon'); trilith(f, v);
  waterArch(g);
  // les deux bassins : la course sort de l'un et rentre dans l'autre
  for (const s of [-1, 1]) { g.wall(0.175, 0.185, 0.06, 14, s * RA, 0, 0, P5.shell); g.add(new THREE.RingGeometry(0.158, 0.176, 14).rotateX(-PI / 2), s * RA, 0.0605, 0, P5.shellD); g.p.water(discWater(0.16, 14), g.X(s * RA, 0), 0.045, g.Z(s * RA, 0), 0x7f9fdc, g.ry); g.p.water(splashRing(0.09, 0.05, 10), g.X(s * RA, 0), 0.05, g.Z(s * RA, 0), 0xc8d4f4, g.ry); for (let i = 0; i < 4; i++) g.ball(0.013, s * RA + Math.cos(i * 1.57 + 0.78) * 0.182, 0.05, Math.sin(i * 1.57 + 0.78) * 0.182, P5.neon2, true); }
  // la course : deux pirogues dessus, deux dessous, coude à coude ; la porte d'arrivée au sommet
  { const pv = g.w(0, YC, 0), ax: V3 = [Math.sin(RY), 0, Math.cos(RY)], a = g.on(K.sway(pv, ax, 0.07, 0.8), pv), b = g.on(K.sway(pv, ax, -0.07, 0.95), pv); racer(a, -0.18, 0.055, 1, P5.shell, A); racer(a, 0.42, -0.06, 1, 0xf0d9a8, B); racer(b, -0.42, 0.055, -1, 0xf0d9a8, B); racer(b, -1.0, 0.03, -1, P5.shell, A); }
  { const m = g.sub(0, 0, 0); m.add(new THREE.TorusGeometry(0.225, 0.009, 4, 18).rotateY(PI / 2), 0, YC + RA + 0.01, 0, P5.neon2, 'neon'); for (let i = 0; i < 5; i++) { const t = 0.5 + i * 0.53; m.add(new THREE.OctahedronGeometry(0.018), 0, YC + RA + 0.01 + Math.sin(t) * 0.25, Math.cos(t) * 0.25, i % 2 ? P5.neon : P5.neon2, 'neon'); } }
  // celui qui est tombé du dessous s'est retrouvé assis sur le linteau, sa pagaie à la main ; il regarde passer les autres
  { const x = 0.24, y = slant(x, 1) - 0.01; folk(K, f, x, TZ, -0.5, B, { sit: true, y, L: [-0.06, y + 0.14, 0.02], R: [0.05, y + 0.03, 0.05] }); f.tube([0.3, y + 0.02, TZ + 0.06], [0.44, y - 0.0, TZ + 0.02], 0.005, P5.shellD, false, 3); f.box(0.05, 0.006, 0.026, 0.46, y - 0.012, TZ + 0.015, P5.neon2); f.p.water(discWater(0.075, 8, 0.03), x, slant(x, 1) + 0.004, TZ + 0.03, 0x9fb4e0, 0, -TILT); }
  // les supporters du dessous sont sur les mains, il faut bien ; le petit s'entraîne, l'ancien se penche
  upside(f, -0.36, 0.42, PI + 0.4, A, 0); upside(f, -0.5, 0.5, PI + 0.2, B, 1); upside(f, -0.34, 0.62, PI - 0.2, 0xe8e0ee, 2); upside(f, -0.62, 0.36, PI + 0.6, 0x8a7ab8, 3, 0.74); { const e = f.sub(-0.52, 0.68, PI - 0.1); bent(e, 0, 0, 0.2, 0x8a7ab8, 1); e.tube([0.07, 0.09, 0.07], [0.07, 0.0, 0.09], 0.005, P5.shellD, false, 3); } sitDog(f, -0.32, 0.8, PI + 0.3, 0xd8c4b0);
  // ceux du dessus lèvent la tête, un drapeau à la main
  ([[0.34, 0.42, A, 1], [0.46, 0.5, B, 0], [0.35, 0.58, P5.weave, 1]] as [number, number, number, number][]).forEach(([x, z, c, k], i) => { const e = folk(K, f, x, z, PI + 0.2 - i * 0.2, c, { long: i === 1, L: [-0.05, 0.21, 0.02], R: k ? [0.05, 0.21, 0.02] : undefined }); if (k) { e.tube([0.05, 0.2, 0.02], [0.056, 0.32, 0.02], 0.004, P5.shellD, false, 3); e.shell('', 0.08, 0.05, 0.005, 0.096, 0.265, 0.02, i ? B : A); } });
  // il goutte du dessous : deux grands parapluies, un pique-nique au sec
  { const h = f.sub(0.68, 0.62, 0.3); brolly(h, 0, 0, 0.27, 0.17, A); h.add(new THREE.CircleGeometry(0.17, 10).rotateX(-PI / 2), 0, 0.006, 0, P5.weave); folk(K, h, -0.1, -0.02, PI / 2, P5.shell, { sit: true, y: 0.01, long: true, R: [0.03, 0.05, 0.07] }); folk(K, h, 0.1, 0.02, -PI / 2, cloth(5, 2), { sit: true, y: 0.01, L: [-0.03, 0.05, 0.07] }); basket(h, 0.02, 0.006, 0.09, 0.034, 0xe8b84a, P5.weave); h.cyl(0.05, 0.05, 0.02, 9, 0, 0.006, 0, P5.shell); for (let i = 0; i < 3; i++) h.add(new THREE.OctahedronGeometry(0.014), Math.cos(i * 2.1) * 0.025, 0.036, Math.sin(i * 2.1) * 0.025, [0xe8b84a, 0xd8786c, 0x9ab05a][i]); }
  { brolly(f, -0.62, -0.44, 0.24, 0.11, B); elder(K, f, -0.64, -0.41, 0.5, P5.weave, { R: [0.03, 0.12, 0.04] }); kid(K, f, -0.55, -0.4, 0.2, A, { L: [-0.05, 0.2, 0.03] }); }
  // le jury dans sa coque de nacre, les pirogues qui attendent leur tour, la voile solaire
  { const h = f.sub(0.64, -0.68, -0.2); h.wall(0.03, 0.05, 0.2, 7, 0, 0, 0, P5.shellD); h.cyl(0.2, 0.14, 0.035, 12, 0, 0.2, 0, P5.shell); h.add(new THREE.TorusGeometry(0.2, 0.007, 3, 14).rotateX(PI / 2), 0, 0.235, 0, P5.neon, 'neon'); for (const [x, c] of [[-0.09, 0x8a7ab8], [0, P5.shell], [0.09, P5.weave]]) { const e = folk(still(K), h, x, 0.02, 0, c, { sit: true, y: 0.255, R: [0.03, 0.37, 0.05] }); e.cyl(0.024, 0.024, 0.005, 8, 0.03, 0.375, 0.055, x ? P5.neon2 : A, 'neon'); } h.box(0.28, 0.03, 0.05, 0, 0.235, 0.02, P5.shellD); h.box(0.3, 0.03, 0.04, 0, 0.235, 0.12, P5.shell); { const sh = (k: number) => new THREE.SphereGeometry(0.2 * k, 10, 5, PI, PI, 0, PI / 2).scale(1, 1.25, 1); h.add(sh(1), 0, 0.235, 0, P5.shell); h.add(sh(0.975).scale(-1, 1, 1), 0, 0.235, 0, P5.pearlGlass, true); h.add(new THREE.TorusGeometry(0.198, 0.007, 3, 12, PI).scale(1, 1.25, 1), 0, 0.235, 0.002, P5.neon, 'neon'); } }
  { const h = f.sub(-0.62, -0.74, 0.25); for (const s of [-1, 1]) { h.box(0.02, 0.2, 0.14, s * 0.14, 0, 0, P5.shellD); } for (let i = 0; i < 2; i++) canoeHull(h, 0, 0.06 + i * 0.1, i * 0.02, 0.46, 0.036, 0.045, i ? A : 0xf0d9a8, { inside: 0x6a6478 }); folk(K, h, 0.02, 0.15, PI, cloth(5, 2), { L: [-0.04, 0.17, 0.06], R: [0.04, 0.17, 0.06] }); }
  f.wall(0.008, 0.012, 0.95, 5, 0.94, 0, -0.42, P5.shellD); { const pv = f.w(0.94, 0.92, -0.42), q = f.on(K.sway(pv, [0, 1, 0], 0.4, 1.0), pv); q.shell('', 0.16, 0.105, 0.005, 0.855, 0.82, -0.42, TEAM_FLAG); }
  // les perles le long de l'avenue, la lumière sous le linteau, les jardins d'algues, un vieux cocotier
  for (const s of [-1, 1]) { for (const z of [0.3, 0.92, -0.5, -0.92]) lamp5(f, s * 0.27, z, 0.26); f.box(0.2, 0.01, 0.02, s * 0.12, slant(s * 0.12) - 0.012, TZ + 0.1, P5.neon2, true, -TILT); for (const z of [-0.2, 0.2]) f.box(0.12, 0.018, 0.022, s * PX, 0, TZ + z, P5.neon2, 'neon'); }
  for (const [x, z, s, c] of [[-0.9, 0.62, 0.09, P5.algae], [-0.82, 0.8, 0.07, 0x8a7ab8], [0.88, 0.88, 0.08, P5.algae], [0.9, 0.42, 0.06, 0x8a7ab8], [-0.9, -0.52, 0.07, P5.algae], [0.3, -0.72, 0.06, P5.algae], [0.36, 0.9, 0.05, 0x8a7ab8]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c);
  cocotier(f, -0.9, -0.9, 0.8, 2395, { lean: 0.03, ry: 2.6, crown: 0.18 });

  if (!K.far) return;
  const q = new Lean(K.far()), qg = q.sub(0, TZ, RY); soil(up(q, 0.009), [[-0.56, 0.46, 0.35], [0.56, 0.46, 0.35], [-0.56, -0.42, 0.35], [0.56, -0.42, 0.35]], sand, 2350); q.box(0.43, 0.006, 1.96, 0, 0, 0, P5.shellD); trilith(q, v, { far: true }); waterArch(qg, true);
  for (const s of [-1, 1]) { qg.wall(0.175, 0.185, 0.06, 9, s * RA, 0, 0, P5.shell); qg.p.water(discWater(0.17, 9), qg.X(s * RA, 0), 0.05, qg.Z(s * RA, 0), 0x7f9fdc, qg.ry); for (const z of [0.3, 0.92, -0.92]) { q.wall(0.008, 0.01, 0.26, 3, s * 0.27, 0, z, P5.shellD); q.add(new THREE.OctahedronGeometry(0.028), s * 0.27, 0.28, z, P5.neon2, 'neon'); } }
  racer(qg, -0.18, 0.055, 1, P5.shell, A, true); racer(qg, 0.42, -0.06, 1, 0xf0d9a8, B, true); racer(qg, -0.42, 0.055, -1, 0xf0d9a8, B, true); racer(qg, -1.0, 0.03, -1, P5.shell, A, true); qg.add(new THREE.TorusGeometry(0.225, 0.011, 3, 10).rotateY(PI / 2), 0, YC + RA + 0.01, 0, P5.neon2, 'neon');
  for (const [x, z, c] of [[-0.36, 0.42, A], [-0.5, 0.5, B], [-0.34, 0.62, 0xe8e0ee], [0.34, 0.42, A], [0.46, 0.5, B], [0.35, 0.58, P5.weave], [-0.64, -0.41, P5.weave]]) dot(q, x, 0, z, c); dot(q, 0.24, slant(0.24, 1), TZ, B, 0.08); q.wall(0.006, 0.006, 0.27, 3, 0.68, 0, 0.62, P5.shellD); q.add(new THREE.ConeGeometry(0.17, 0.07, 8), 0.68, 0.29, 0.62, A); q.add(new THREE.ConeGeometry(0.11, 0.05, 6), -0.62, 0.25, -0.44, B); q.wall(0.03, 0.05, 0.2, 4, 0.64, 0, -0.68, P5.shellD); q.cyl(0.2, 0.14, 0.035, 8, 0.64, 0.2, -0.68, P5.shell); for (const k of [1, -1]) q.add(new THREE.SphereGeometry(0.2, 6, 3, PI, PI, 0, PI / 2).scale(k, 1.25, 1).rotateY(-0.2), 0.64, 0.235, -0.68, k > 0 ? P5.shell : P5.pearlGlass); for (const s of [-1, 1]) dot(q, 0.64 + s * 0.07, 0.24, -0.62, s < 0 ? 0x8a7ab8 : P5.weave, 0.08); canoeHull(q, -0.62, 0.1, -0.74, 0.46, 0.036, 0.05, A, { ry: 0.25, far: true });
  q.wall(0.01, 0.012, 0.95, 3, 0.94, 0, -0.42, P5.shellD); q.shell('', 0.16, 0.105, 0.008, 0.855, 0.82, -0.42, TEAM_FLAG); cocotier(q, -0.84, -0.84, 0.8, 2395, { far: true, lean: 0, crown: 0.13 });
}

export const MODELS: MahinaMaquettes = { triumph: { size: 2, ages: { 2: layingStone, 3: sundayBest, 4: oldBoys, 5: overTheTop } } };
