import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { H, Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { flames, limb } from '../../../fire';
import { P0, P1, P2, P3, P4, P5, dark } from '../kit';
import { basket, canoeHull, clawSail, cocotier, facet, fern, gourd, hen, pig, pod, smokeAt, soil, soup, stone, torch, up } from '../pieces';
import { kid, lamp4, lamp5, rope, still } from './frontForge';
import { chief } from './manor';
import { dot, elder, garland, sitDog, slabs, tern } from './temple';

/**
 * La résidence du grand chef des Mahina (2 × 2) façon maquette, de -1 à 1, âges 2 à 5 (lot 13m, 25 déc. 2026). Le monument du
 * village, gardé d'âge en âge : toujours les trois gradins de basalte bordés de corail (`tiers`), l'escalier au milieu, les deux
 * grands poteaux rouges (`redPost`), le très haut toit à cornes (`steep`), et deux gardes à la porte qui ne rient jamais
 * (`guard`). Le chef, puis le roi, sont aimés : on sourit des visiteurs, des gardes et des objets, jamais du titre.
 * - Âge 2, ils ne riront pas (`tickle`) : tout le village essaie de faire rire les deux gardes, une plume immense à cinq.
 * - Âge 3, la lumière du roi (`kingsLight`) : son palais a l'électricité avant ceux d'Europe, les rois de passage n'en reviennent pas.
 * - Âge 4, sous verre (`underGlass`) : le musée a mis toute la maison en vitrine. Personne n'a prévenu la cuisinière, elle y habite encore.
 * - Âge 5, parti en voyage (`goneSailing`) : la maison est montée sur une pirogue de nacre. Un des deux gardes rit, enfin.
 */
const PI = Math.PI, RED = 0xa8382a, GOLD = 0xe8b040, BROWN = 0xa87850, WHITE = 0xf6f0e4, LIT = 0xffcf8a;

// ---------- Ce qui reste d'un âge à l'autre ----------

/** Les trois gradins : largeur, profondeur ; tous centrés en (0, CZ), hauts de TH. Le dessus du dernier : TOP */
const TIERS: [number, number][] = [[1.72, 1.26], [1.38, 0.98], [1.04, 0.72]], TH = 0.085, TOP = TH * 3, CZ = -0.28;
/** Les gradins, leurs pierres, leur bord de corail, l'escalier du milieu. 420 triangles, 40 de loin */
function tiers(f: Lean, seed: number, o: { body?: number; edge?: number; far?: boolean } = {}) {
  const body = o.body ?? P0.basalt, edge = o.edge ?? P1.coral;
  TIERS.forEach(([w, d], i) => {
    const y = i * TH, F = CZ + d / 2;
    f.shell('bt', w, TH, d, 0, y, CZ, i % 2 ? dark(body, 1.12) : body);
    if (o.far) { f.shell('bfdrl', w, TH, d, 0, y, CZ, edge); return; }
    f.shell('b', w + 0.02, 0.014, d + 0.02, 0, y + TH - 0.012, CZ, edge); f.shell('bfdrl', w - 0.05, 0.001, d - 0.05, 0, y + TH + 0.0015, CZ, dark(edge, 0.9));
    const rank = (g: Lean, len: number, out: number, k0: number) => { const n = Math.round(len / 0.115); for (let k = 0; k < n; k++) { const h = 0.034 + H(k + k0, seed + i) * 0.03, u = -len / 2 + ((k + 0.5) * len) / n; g.shell('rlbdt', len / n - 0.014, h, 0.01, u, 0.004 + H(k + k0, seed + 9) * 0.01 + y, out, dark(body, k % 2 ? 1.4 : 0.76)); } };
    rank(f.sub(0, CZ), w, d / 2, 0); for (const s of [-1, 1]) rank(f.sub(0, CZ, (s * PI) / 2), d, w / 2, 20 * (s + 2));
    f.shell('bd', 0.26, TH * 0.52, 0.07, 0, y, F + 0.035, dark(edge, 1.06)); for (const s of [-1, 1]) f.shell('bd', 0.035, TH * 0.95, 0.09, s * 0.15, y, F + 0.045, dark(body, 1.5));
  });
}
/** Le grand poteau rouge : fût gravé de trois rangs de dents claires, tête de gardien sobre, touffe de plumes. 90 triangles, 10 de loin */
function redPost(f: Lean, x: number, z: number, h: number, far = false, plume = GOLD) {
  if (far) { f.wall(0.026, 0.034, h, 4, x, 0, z, RED); return; }
  const g = f.sub(x, z, 0.12 * Math.sign(-x)); g.wall(0.026, 0.034, h, 6, 0, 0, 0, RED); g.wall(0.042, 0.046, 0.03, 6, 0, 0, 0, P0.basaltL);
  for (const t of [0.2, 0.46, 0.7]) { g.wall(0.034, 0.034, 0.014, 6, 0, h * t, 0, dark(RED, 0.55)); for (const s of [-1, 0, 1]) facet(g, [[s * 0.018 - 0.009, h * t + 0.02, 0.033 - Math.abs(s) * 0.006], [s * 0.018 + 0.009, h * t + 0.02, 0.033 - Math.abs(s) * 0.006], [s * 0.018, h * t + 0.05, 0.032 - Math.abs(s) * 0.006]], WHITE); }
  g.shell('b', 0.062, 0.07, 0.056, 0, h, 0, dark(RED, 0.82)); g.plate(0.07, 0.014, 0.012, 0, h + 0.05, 0.03, dark(RED, 0.55)); for (const s of [-1, 1]) g.plate(0.015, 0.012, 0.004, s * 0.016, h + 0.034, 0.029, P1.nacre); g.plate(0.03, 0.007, 0.004, 0, h + 0.014, 0.029, WHITE);
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.32; facet(g, [[0, h + 0.07, 0], [Math.sin(a) * 0.05 - 0.01, h + 0.07 + Math.cos(a) * 0.07, 0], [Math.sin(a) * 0.075, h + 0.07 + Math.cos(a) * 0.11, 0]], k % 2 ? WHITE : plume, true); }
}
/** Le toit : demi-largeur et demi-profondeur à l'égout, demi-longueur du faîte, hauteur, ce que le faîte remonte aux deux bouts */
interface Steep { W: number; D: number; R: number; h: number; s: number }
const ROOF: Steep = { W: 0.37, D: 0.255, R: 0.2, h: 0.62, s: 0.07 };
const point = (o: Steep, side: number, t: number, u: number): V3 => { const w = o.R + (o.W - o.R) * Math.pow(1 - t, 1.5), d = o.D * Math.pow(1 - t, 1.25), e = side % 2 ? 1 : u; const y = o.h * t + o.s * t * t * e * e; return side === 0 ? [u * w, y, d] : side === 1 ? [w, y, -u * d] : side === 2 ? [-u * w, y, -d] : [-w, y, u * d]; };
const tri = (q: number[], a: V3, b: V3, c: V3) => { q.push(...a, ...b, ...c); };
/**
 * Le très haut toit à cornes, faîtage en selle : en bottes de palmes, ou en feuilles de tôle (`tin` : sa couleur). Centre (0, z),
 * égout en y. 420 triangles, 24 de loin
 */
function steep(f: Lean, y: number, z: number, o: Steep, k: { c?: number; tin?: number; seed?: number; far?: boolean } = {}) {
  const g = up(f.sub(0, z), y), c = k.tin ?? k.c ?? P0.thatch, seed = k.seed ?? 5;
  if (k.far) { const A: number[] = [], B: number[] = []; for (let s = 0; s < 4; s++) for (let j = 0; j < 2; j++) for (let i = 0; i < (s % 2 ? 1 : 2); i++) { const n = s % 2 ? 1 : 2, u0 = -1 + (2 * i) / n, u1 = u0 + 2 / n, P = (t: number, u: number) => point(o, s, t, u), T = s % 2 ? B : A; tri(T, P(j / 2, u0), P(j / 2, u1), P(j / 2 + 0.5, u0)); tri(T, P(j / 2, u1), P(j / 2 + 0.5, u1), P(j / 2 + 0.5, u0)); } soup(g, A, 0, 0, 0, c); soup(g, B, 0, 0, 0, dark(c, 0.86)); for (const e of [-1, 1]) { const x = e * o.R, y = o.h + o.s; facet(g, [[x - e * 0.03, y - 0.03, 0], [x + e * 0.07, y + 0.03, 0], [x + e * 0.09, y + 0.15, 0], [x + e * 0.03, y + 0.06, 0]], RED, true); } return; }
  const cols = k.tin ? [c, dark(c, 0.84), dark(c, 1.1)] : [c, dark(c, 0.86), new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.55).getHex(), dark(c, 0.95)], T: number[][] = cols.map(() => []), lip: number[] = [], under: number[] = [], rows = k.tin ? 4 : 7;
  for (let s = 0; s < 4; s++) {
    const n = k.tin ? (s % 2 ? 5 : 9) : s % 2 ? 4 : 6, N: V3 = s === 0 ? [0, 0, 1] : s === 1 ? [1, 0, 0] : s === 2 ? [0, 0, -1] : [-1, 0, 0];
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const r = (q: number) => H(i * 7 + q + s * 31, seed + j * 5), u0 = -1 + (2 * i) / n, u1 = u0 + 2 / n, t0 = j / rows, t1 = (j + 1) / rows, out = k.tin ? 0.002 : 0.014 + r(1) * 0.012, drop = k.tin ? 0 : 0.008 + r(2) * 0.018;
      const L = (t: number, u: number, e: number, d: number): V3 => { const q = point(o, s, t, u); if (!k.tin && Math.abs(u) > 0.99) { q[0] += N[2] * Math.sign(u) * 0.006; q[2] -= N[0] * Math.sign(u) * 0.006; } return [q[0] + N[0] * e, q[1] - d, q[2] + N[2] * e]; }, a = L(t0, u0, out, drop), b = L(t0, u1, out, drop), p = L(t1, u0, 0.001, 0), q = L(t1, u1, 0.001, 0), W = T[k.tin ? (r(4) < 0.06 ? 2 : i % 2) : Math.floor(r(3) * cols.length)];
      tri(W, a, b, p); tri(W, b, q, p); if (!j) { const a2: V3 = [a[0], a[1] - 0.02 - r(5) * 0.012, a[2]], b2: V3 = [b[0], b[1] - 0.02 - r(6) * 0.012, b[2]]; tri(lip, a2, b2, a); tri(lip, b2, b, a); const m: V3 = [0, 0.02, 0]; tri(under, m, b, a); }
    }
  }
  // (un fond sombre dessous et une natte sur chaque arête : on ne voit pas le ciel entre deux bottes)
  if (!k.tin) { const D: number[] = []; for (let s = 0; s < 4; s++) for (const [a, b, m] of [[0, 0.35, 1], [0.35, 0.7, 2], [0.7, 1, 4]]) for (let i = 0; i < (s % 2 ? 1 : m); i++) { const n = s % 2 ? 1 : m, u = -1 + (2 * i) / n, w = u + 2 / n, P = (t: number, u: number) => point(o, s, t, u); tri(D, P(a, u), P(a, w), P(b, u)); tri(D, P(a, w), P(b, w), P(b, u)); } soup(g, D, 0, -0.004, 0, dark(c, 0.55)); }
  for (const s of [0, 2]) for (const e of [-1, 1]) for (let j = 0; j < 4; j++) g.tube(point(o, s, j / 4, e), point(o, s, (j + 1) / 4, e), 0.017 - j * 0.001, dark(c, k.tin ? 0.62 : j % 2 ? 0.74 : 0.84), false, 5);
  T.forEach((q, i) => soup(g, q, 0, 0, 0, cols[i])); soup(g, lip, 0, 0, 0, dark(c, 0.6)); soup(g, under, 0, 0, 0, dark(c, 0.42));
  // le faîte en selle, ses ligatures noires et rouges, les deux cornes et leurs cordons de nacre
  const n = 5, F = (u: number): V3 => point(o, 0, 1, u); for (let i = 0; i < n; i++) g.tube(F(-1 + (2 * i) / n), F(-1 + (2 * i + 2) / n), 0.021, dark(c, 0.72), false, 6);
  for (let i = 0; i < 9; i++) { const a = F(-0.96 + i * 0.24), b = F(-0.9 + i * 0.24); g.tube(a, b, 0.0245, [P2.lashRed, P2.lashBlack, GOLD][i % 3], false, 6); }
  for (const e of [-1, 1]) { const a = F(e), q: V3 = [a[0] + e * 0.06, a[1] + 0.045, 0], t: V3 = [a[0] + e * 0.085, a[1] + 0.13, 0]; limb(g, [a[0] - e * 0.03, a[1] - 0.004, 0], q, 0.022, 0.017, RED, 5); limb(g, q, t, 0.017, 0.004, RED, 5); for (let i = 0; i < 4; i++) g.add(new THREE.OctahedronGeometry(0.0125), q[0] - e * 0.004, q[1] - 0.026 - i * 0.03, 0.004, P1.nacre); g.add(new THREE.OctahedronGeometry(0.014), t[0], t[1], 0, P1.nacre); }
}
/** Le corps de la maison : murs noirs tressés de rouge et de jours qui laissent passer la lumière, poteaux sculptés, la porte allumée, les fenêtres de côté. (0, z) le centre, `h` sous le toit */
function walls(f: Lean, y: number, z: number, h: number, lamp: Glow = true, far = false) {
  const g = up(f.sub(0, z), y), w = 0.54, d = 0.34;
  g.shell('tb', w, h, d, 0, 0, 0, 0x2c2622); if (far) { g.plate(0.12, h * 0.9, 0.008, 0, 0, d / 2, LIT, lamp); for (let s = 0; s < 4; s++) { const q = g.sub(0, 0, (s * PI) / 2), L = s % 2 ? d : w; for (const e of [-1, 1]) q.plate(L * 0.2, h * 0.3, 0.008, e * L * 0.33, h * 0.4, (s % 2 ? w : d) / 2, LIT, lamp); } return; }
  for (let s = 0; s < 4; s++) { const q = g.sub(0, 0, (s * PI) / 2), L = s % 2 ? d : w, o = (s % 2 ? w : d) / 2 + 0.004, n = s % 2 ? 4 : 6, A: number[] = [], B: number[] = [];
    for (let k = 0; k < n; k++) { const u = -L / 2 + ((k + 0.5) * L) / n; if (Math.abs(u) < 0.075 && s !== 2) continue; const m = h * 0.5, a = L / n / 2 - 0.008; for (const [yy, T] of [[m - h * 0.2, k % 2 ? A : B], [m + h * 0.2, k % 2 ? B : A]] as [number, number[]][]) { tri(T, [u - a, yy, o], [u, yy - h * 0.18, o], [u + a, yy, o]); tri(T, [u - a, yy, o], [u + a, yy, o], [u, yy + h * 0.18, o]); } }
    soup(q, A, 0, 0, 0, RED); soup(q, B, 0, 0, 0, LIT, lamp);
    if (s !== 2) { q.plate(0.13, h - 0.004, 0.012, 0, 0, o, RED); q.plate(0.095, h - 0.026, 0.018, 0, 0, o, LIT, lamp); if (s) { q.plate(0.13, 0.05, 0.02, 0, 0, o, RED); q.plate(0.012, h, 0.022, 0, 0, o, RED); } }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.wall(0.017, 0.02, h + 0.02, 6, (a * w) / 2, 0, (b * d) / 2, RED); for (const a of [-1, 1]) g.wall(0.012, 0.014, h + 0.03, 5, a * 0.3, 0, 0.215, P1.carved);
}
/** La cuisinière de la résidence, la même d'âge en âge : le chignon blanc, la robe orange, le tablier. 110 triangles */
const cook = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: NonNullable<Parameters<typeof folk>[6]> = {}): Lean => elder(K, f, x, z, ry, 0xe08a2a, { bun: true, skirt: o.sit ? undefined : 0xe08a2a, apron: WHITE, ...o });
/** Sa marmite sur trois pierres, la soupe, la louche ; `r` : son rayon */
function pot(f: Lean, x: number, z: number, r: number, soupC = 0xe8a848) { for (let k = 0; k < 3; k++) stone(f, x + Math.sin(k * 2.1) * r * 0.9, 0, z + Math.cos(k * 2.1) * r * 0.9, r * 0.45, P0.basaltL, k + 3); flames(f, x, 0.004, z, r * 5, 3, 4); f.wall(r * 1.06, r * 0.7, r * 0.5, 8, x, r * 0.55, z, 0x2e2a28); f.wall(r, r * 1.06, r * 0.45, 8, x, r * 1.05, z, 0x3a3634); f.add(new THREE.CircleGeometry(r * 0.98, 8).rotateX(-PI / 2), x, r * 1.4, z, soupC); f.tube([x + r * 0.3, r * 1.35, z], [x + r * 1.1, r * 2.5, z - r * 0.4], 0.0045, P0.bamboo, false, 3); }
/** L'humeur d'un garde : de marbre, à bout (une goutte), ou il rit */
type Mood = 'stone' | 'sweat' | 'laugh';
/** Le visage carré d'un garde, et son casque à crête. `t` : le bas de la tête */
function guardHead(g: Lean, t: number, mood: Mood, helmet = true, skin = BROWN) {
  g.shell('tb', 0.038, 0.042, 0.038, 0, t, 0, skin); g.shell('b', 0.02, 0.012, 0.012, 0, t + 0.014, 0.022, dark(skin, 0.88)); const Z = 0.0196;
  for (const s of [-1, 1]) { if (mood === 'laugh') { for (const e of [-1, 1]) facet(g, [[s * 0.0095 + e * 0.006, t + 0.022, Z], [s * 0.0095 + e * 0.006, t + 0.0255, Z], [s * 0.0095, t + 0.0305, Z], [s * 0.0095, t + 0.027, Z]], 0x141418, true); } else { g.plate(0.0095, 0.008, 0.002, s * 0.0095, t + 0.021, Z, 0xffffff); g.plate(0.0045, 0.006, 0.002, s * 0.0095, t + 0.0215, Z + 0.001, 0x141418); } g.plate(0.013, 0.0045, 0.004, s * 0.0095, t + 0.031, Z, 0x141418, false, mood === 'laugh' ? 0 : s * 0.25); }
  if (mood === 'laugh') { g.plate(0.024, 0.0125, 0.003, 0, t + 0.0005, Z, 0x7a1a1a); g.plate(0.022, 0.004, 0.004, 0, t + 0.009, Z, 0xffffff); } else g.plate(0.02, 0.0035, 0.003, 0, t + 0.006, Z, 0x3a1a14);
  if (mood === 'sweat') g.add(new THREE.OctahedronGeometry(0.0065).scale(0.8, 1.4, 0.8), 0.021, t + 0.026, 0.017, 0xbfe0f4);
  if (!helmet) return; g.shell('b', 0.044, 0.014, 0.044, 0, t + 0.036, -0.001, GOLD);
  const C: V3[] = [[0, t + 0.042, 0.034], [0, t + 0.07, 0.03], [0, t + 0.084, 0.006], [0, t + 0.074, -0.022], [0, t + 0.04, -0.036]]; for (const s of [-1, 1]) facet(g, (s < 0 ? C : [...C].reverse()).map(([, a, b]): V3 => [s * 0.009, a, b]), RED); for (let k = 0; k < 4; k++) facet(g, [[-0.009, C[k][1], C[k][2]], [0.009, C[k][1], C[k][2]], [0.009, C[k + 1][1], C[k + 1][2]], [-0.009, C[k + 1][1], C[k + 1][2]]], GOLD, true);
}
/** La cape de plumes, dans le dos et sur les épaules : rouge, bordée d'or. 24 triangles */
function cape(g: Lean, t: number, len: number, c = RED) {
  const A: V3[] = [[-0.044, t, 0.012], [-0.03, t + 0.004, -0.024], [0.03, t + 0.004, -0.024], [0.044, t, 0.012]], B: V3[] = [[-0.07, t - len, 0.006], [-0.048, t - len, -0.05], [0.048, t - len, -0.05], [0.07, t - len, 0.006]], M = (k: number, u: number): V3 => [0, 1, 2].map((i) => A[k][i] + (B[k][i] - A[k][i]) * u) as V3;
  for (let k = 0; k < 3; k++) { facet(g, [M(k, 0), M(k, 0.8), M(k + 1, 0.8), M(k + 1, 0)], c, true); facet(g, [M(k, 0.8), M(k, 1), M(k + 1, 1), M(k + 1, 0.8)], GOLD, true); }
}
/**
 * Un des deux gardes, plus large que tout le monde : casque à crête, cape de plumes, bras croisés, et la bouche toute droite.
 * `arms: 'free'` : on lui dessine les bras à part. 170 triangles
 */
function guard(f: Lean, x: number, y: number, z: number, ry: number, o: { mood?: Mood; arms?: 'crossed' | 'free'; k?: number; spear?: boolean; wrap?: number; kick?: boolean } = {}): Lean {
  const g = up(f, y).sub(x, z, ry, o.k ?? 1.42), t = 0.066;
  for (const s of [-1, 1]) if (o.kick) { limb(g, [s * 0.02, 0.05, 0], [s * 0.055, 0.02 + s * 0.012, 0.035 + s * 0.03], 0.015, 0.0125, BROWN, 5); g.box(0.024, 0.03, 0.014, s * 0.057, 0.008 + s * 0.012, 0.042 + s * 0.03, dark(BROWN, 0.8)); } else { g.shell('tb', 0.025, 0.05, 0.027, s * 0.018, 0, 0, BROWN); g.shell('b', 0.028, 0.01, 0.036, s * 0.018, 0, 0.005, dark(BROWN, 0.8)); }
  g.shell('b', 0.074, 0.036, 0.046, 0, 0.036, 0, o.wrap ?? P0.tapa); g.plate(0.03, 0.048, 0.006, 0, 0.022, 0.024, P0.tapaBrown); g.shell('b', 0.078, 0.07, 0.044, 0, t, 0, BROWN); cape(g, t + 0.074, 0.115);
  if (o.arms !== 'free') { g.shell('', 0.094, 0.021, 0.024, 0, t + 0.032, 0.03, dark(BROWN, 1.08)); g.shell('', 0.034, 0.018, 0.02, -0.02, t + 0.044, 0.034, dark(BROWN, 0.94)); for (const s of [-1, 1]) g.shell('b', 0.024, 0.046, 0.03, s * 0.05, t + 0.022, 0.006, BROWN); }
  facet(g, [[-0.022, t + 0.066, 0.0235], [0, t + 0.05, 0.0245], [0.022, t + 0.066, 0.0235]], P1.nacre); guardHead(g, t + 0.07, o.mood ?? 'stone');
  if (o.spear !== false) { g.tube([0.074, 0, 0.012], [0.07, 0.27, 0.0], 0.005, P1.carvedD, false, 4); g.cone(0.012, 0.05, 4, 0.07, 0.262, 0, P0.basaltL); g.wall(0.009, 0.013, 0.02, 5, 0.07, 0.24, 0.001, GOLD); }
  return g;
}

// ---------- L'Âge des Grands Voyages : ils ne riront pas ----------

/** La plume : du talon (porté) à la pointe (sous le nez), elle monte de plus en plus. `t` de 0 à 1 */
const quill = (t: number): V3 => [-0.74 + 0.555 * t, 0.175 + 0.275 * Math.pow(t, 2), 0.9 - 0.815 * t];
function plume(q: Lean, c: number) {
  const n = 14, dir = [0.555, -0.815], l = Math.hypot(dir[0], dir[1]), nx = -dir[1] / l, nz = dir[0] / l, W = (t: number) => 0.105 * Math.pow(Math.sin(PI * Math.min(1, 0.1 + t * 0.92)), 0.7) + 0.004;
  for (let k = 0; k < n; k++) q.tube(quill(k / n), quill((k + 1) / n), 0.0085 * (1 - k / n) + 0.003, WHITE, false, 4);
  const at = (t: number, s: number, w: number, d: number): V3 => { const a = quill(Math.min(1, t)); return [a[0] + nx * s * w, a[1] + w * 0.3 + d, a[2] + nz * s * w]; };
  for (const s of [-1, 1]) for (let k = 1; k < n; k++) { const a = k / n, b = (k + 1) / n, gap = k % 4 === 3 ? 0.012 : 0.0, col = k < 3 ? WHITE : k > 11 ? dark(c, 0.5) : k === 9 || k === 10 ? GOLD : k % 2 ? c : dark(c, 0.88), wa = W(a), wb = W(b); facet(q, [at(a, s, 0, 0), at(b - gap, s, 0, 0), at(Math.min(1, b + 0.05) - gap, s, wb, 0), at(a + 0.05, s, wa, 0)], col, true); }
}
/** Un cochon debout, au garde-à-vous, le casque et la cape d'un vrai garde. 110 triangles */
function pigGuard(f: Lean, x: number, y: number, z: number, ry: number, c = 0xd89a8a) {
  const g = up(f, y).sub(x, z, ry, 1.3), t = 0.03; for (const s of [-1, 1]) { g.shell('tb', 0.02, 0.034, 0.022, s * 0.018, 0, 0, dark(c, 0.8)); g.shell('', 0.018, 0.05, 0.02, s * 0.046, t + 0.02, 0.012, dark(c, 0.92)); }
  g.add(new THREE.OctahedronGeometry(0.05, 1).scale(0.86, 1, 0.8), 0, t + 0.046, 0, c); cape(g, t + 0.086, 0.11); g.shell('', 0.05, 0.042, 0.042, 0, t + 0.08, 0.006, c); g.wall(0.014, 0.016, 0.001, 6, 0, t + 0.09, 0.03, c); g.box(0.024, 0.018, 0.018, 0, t + 0.086, 0.034, dark(c, 0.84)); for (const s of [-1, 1]) { g.plate(0.004, 0.006, 0.002, s * 0.005, t + 0.091, 0.044, 0x5a2a24); g.plate(0.006, 0.008, 0.002, s * 0.014, t + 0.107, 0.028, 0x141418); facet(g, [[s * 0.016, t + 0.118, 0.012], [s * 0.034, t + 0.112, 0.014], [s * 0.03, t + 0.138, 0.012]], dark(c, 0.76), true); }
  g.shell('b', 0.046, 0.012, 0.046, 0, t + 0.12, -0.004, GOLD); facet(g, [[0, t + 0.126, 0.03], [0, t + 0.156, 0.02], [0, t + 0.164, -0.004], [0, t + 0.15, -0.028], [0, t + 0.122, -0.034]], RED, true);
  g.tube([0.06, 0, 0.012], [0.058, 0.22, 0.0], 0.005, P1.carvedD, false, 4); g.cone(0.011, 0.045, 4, 0.058, 0.214, 0, P0.basaltL);
}
/** Couché de rire : sur le dos, les genoux levés, les mains sur le ventre. 60 triangles */
function rolling(f: Lean, x: number, z: number, ry: number, c: number, kick = 0.05) {
  const g = f.sub(x, z, ry); g.shell('b', 0.058, 0.04, 0.09, 0, 0, 0, BROWN); g.shell('b', 0.061, 0.043, 0.04, 0, 0, 0.034, c); g.shell('b', 0.034, 0.034, 0.034, 0, 0.004, -0.064, BROWN); g.shell('b', 0.037, 0.035, 0.014, 0, 0.004, -0.08, 0x1e1a1a); g.shell('b', 0.014, 0.004, 0.012, 0, 0.036, -0.062, 0x7a1a1a);
  for (const s of [-1, 1]) { g.tube([s * 0.016, 0.03, 0.05], [s * 0.02, 0.075, 0.07 + s * 0.01], 0.012, BROWN, false, 4); g.tube([s * 0.02, 0.075, 0.07 + s * 0.01], [s * 0.026, 0.05 + s * kick, 0.12], 0.01, BROWN, false, 4); g.tube([s * 0.034, 0.03, -0.03], [s * 0.014, 0.046, 0.004], 0.009, BROWN, false, 3); }
}
/** Trois enfants l'un sur l'autre sous une seule cape : un garde vraiment très grand. 130 triangles */
function tallGuard(f: Lean, x: number, z: number, ry: number) {
  const g = f.sub(x, z, ry, 1.05); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) g.shell('tb', 0.014, 0.05, 0.016, (k - 1) * 0.032 + s * 0.009, 0, (k % 2) * 0.03 - 0.01, BROWN);
  g.wall(0.046, 0.076, 0.17, 7, 0, 0.034, 0, RED); g.wall(0.078, 0.08, 0.02, 7, 0, 0.026, 0, GOLD); g.wall(0.034, 0.047, 0.15, 7, 0.008, 0.2, 0, dark(RED, 0.9)); g.wall(0.048, 0.049, 0.014, 7, 0.004, 0.196, 0, GOLD);
  facet(g, [[-0.03, 0.105, 0.066], [0.03, 0.105, 0.066], [0.022, 0.165, 0.058], [-0.022, 0.165, 0.058]], 0x3a1210); g.shell('', 0.034, 0.034, 0.03, 0.0, 0.118, 0.054, BROWN); g.shell('b', 0.037, 0.013, 0.034, 0, 0.147, 0.053, 0x1e1a1a); for (const s of [-1, 1]) { g.plate(0.009, 0.009, 0.002, s * 0.0085, 0.132, 0.07, 0xffffff); g.plate(0.004, 0.006, 0.002, s * 0.0085, 0.133, 0.0715, 0x141418); } g.shell('', 0.05, 0.014, 0.014, 0.03, 0.235, 0.05, BROWN);
  const h = up(g.sub(0.012, 0.004, 0, 1.12), 0.31); guardHead(h, 0, 'stone', true, BROWN); limb(g, [-0.03, 0.31, 0], [-0.085, 0.27, 0.05], 0.011, 0.009, BROWN, 4); g.tube([-0.09, 0, 0.06], [-0.084, 0.5, 0.04], 0.005, P1.carvedD, false, 4); g.cone(0.012, 0.045, 4, -0.084, 0.49, 0.04, P0.basaltL);
}
/** La lucarne du grand chef, au milieu du toit : le volet de palmes levé sur sa perche, et lui, qui n'en peut plus */
function dormer(f: Lean, K: ModelKit, y: number, z: number, straw: number) {
  const g = up(f.sub(0, z), y); g.shell('bd', 0.2, 0.012, 0.12, 0, 0, 0.0, RED); for (const s of [-1, 1]) g.shell('b', 0.018, 0.16, 0.1, s * 0.09, 0, -0.02, RED); g.plate(0.17, 0.16, 0.004, 0, 0.005, -0.04, LIT, true); g.plate(0.17, 0.006, 0.1, 0, 0.004, 0.0, LIT, true); for (const s of [-1, 1]) { g.cup(0.015, 0.01, 0.014, 5, s * 0.115, 0.006, 0.07, 0x5a3a22); g.cone(0.014, 0.05, 5, s * 0.115, 0.018, 0.07, 0xffb050, true); } facet(g, [[-0.13, 0.17, -0.09], [-0.13, 0.215, 0.09], [0.13, 0.215, 0.09], [0.13, 0.17, -0.09]], straw, true); facet(g, [[-0.13, 0.215, 0.09], [-0.13, 0.195, 0.092], [0.13, 0.195, 0.092], [0.13, 0.215, 0.09]], dark(straw, 0.62), true);
  for (const s of [-1, 1]) g.tube([s * 0.09, 0.012, 0.05], [s * 0.11, 0.208, 0.082], 0.005, P1.carvedD, false, 3);
  chief(K, g, 0, 0.004, 0.25, { y: -0.055, L: [-0.018, 0.084, 0.036], R: [0.02, 0.078, 0.038] }).plate(0.018, 0.01, 0.004, 0, 0.09, 0.027, 0x7a1a1a);
}

function tickle(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), seed = 5100, straw = [0xbfa26a, 0xb09058, 0xc8ac78][v], C = [0xc8342a, 0xd8602a, 0x2a6a9a][v];
  soil(f, [[0, 0.62, 0.34], [-0.5, 0.66, 0.3], [0.52, 0.64, 0.3], [-0.05, 0.86, 0.2]], P2.earth, seed); slabs(f, -0.12, 0.12, 0.44, 0.99, 2, 6, 0.012, [P1.coral, P1.coralD, 0xcfc6b0], seed);
  tiers(f, seed); const T = up(f, TOP), G = 0.045; walls(T, 0, CZ - 0.05, 0.2); steep(T, 0.19, CZ - 0.05, ROOF, { c: straw, seed }); for (const s of [-1, 1]) redPost(f, s * 0.235, 0.46, 0.4, false, C);
  dormer(T, K, 0.37, CZ + 0.11, straw);
  // les deux gardes, la plume sous le nez du premier (elle chatouille : `sway`), et le troisième, qui a un drôle de nez
  guard(T, -0.17, 0, G, -0.2, { mood: 'sweat', spear: false }); guard(T, 0.17, 0, G, 0.15); pigGuard(T, 0.4, 0, G - 0.03, 0.2, [0xd89a8a, 0xc88878, 0x6a5048][v]);
  { const P = quill(0), S = K.sway(P, [0, 1, 0], 0.045, 0.9); plume(f.on(S, P), C); }
  // les cinq porteurs, à bout de bras, le dernier sur la pointe des pieds sur une pierre ; et celle qui commande : à gauche !
  [[0.03, 0, 0xc8a070], [0.17, 0, 0x7a3f22], [0.31, 0, 0xe9dcc0], [0.44, 0.02, 0x8e3a24], [0.57, 0.055, 0xb0683a]].forEach(([t, y, c], k) => { const q = quill(t), e = k % 2 ? 0.034 : -0.034, X = q[0] + 0.826 * e, Z = q[2] + 0.563 * e, h = q[1] - 0.012; if (y > 0) stone(f, X, 0, Z, 0.05 + y * 0.3, P0.basaltL, seed + k, y * 14); folk(K, f, X, Z, 2.54, c, { y, L: [-0.018, h, 0.03], R: [0.018, h, 0.016], step: k % 2 ? 0.022 : undefined }); });
  folk(K, f, -0.36, 0.86, -2.5, 0xd8b070, { long: true, L: [-0.05, 0.19, 0.03], R: [0.034, 0.16, 0.045], work: { s: -1, amp: 0.5, freq: 0.9, axis: [0, 0, 1] } });
  // les autres essais : l'homme à l'envers, un visage peint sur le ventre ; le très grand garde ; la grand-mère et ses deux noix
  { const g = f.sub(0.7, 0.62, 0.45); for (const s of [-1, 1]) { limb(g, [s * 0.034, 0.11, 0], [s * 0.05, 0.004, 0.01], 0.012, 0.011, BROWN, 4); g.tube([s * 0.014, 0.17, 0], [s * 0.05, 0.25, s * 0.03], 0.0125, BROWN, false, 4); } g.shell('', 0.056, 0.075, 0.036, 0, 0.1, 0, BROWN); g.shell('', 0.058, 0.032, 0.038, 0, 0.165, 0, 0xe9dcc0); g.shell('', 0.034, 0.036, 0.034, 0, 0.06, 0, BROWN); g.shell('', 0.037, 0.014, 0.037, 0, 0.05, 0, 0x1e1a1a); for (const s of [-1, 1]) g.plate(0.011, 0.012, 0.002, s * 0.013, 0.145, 0.019, 0xffffff); for (const s of [-1, 1]) g.plate(0.005, 0.007, 0.002, s * 0.011, 0.146, 0.0205, 0x141418); facet(g, [[-0.018, 0.13, 0.0195], [0, 0.112, 0.0195], [0.018, 0.13, 0.0195]], 0xc8342a); }
  tallGuard(f, 0.38, 0.52, 0.35); { const g = elder(K, f, 0.56, 0.84, 2.9, 0xb8583a, { bun: true, L: [-0.05, 0.17, 0.02], R: [0.05, 0.11, 0.03], work: { s: 1, amp: 0.7, freq: 1.4, axis: [0, 0, 1] } }); for (let k = 0; k < 6; k++) { const a = k * 1.05; facet(g, [[Math.sin(a) * 0.03, 0.085, Math.cos(a) * 0.026], [Math.sin(a + 0.6) * 0.03, 0.085, Math.cos(a + 0.6) * 0.026], [Math.sin(a + 0.3) * 0.062, 0.02, Math.cos(a + 0.3) * 0.06]], k % 2 ? 0x7fa64a : 0x5e8f3e, true); } g.add(new THREE.OctahedronGeometry(0.03), 0, 0.225, 0, 0x6a4a2a); }
  // ceux que les autres essais ont eus : ils n'en peuvent plus. Le chien, lui, regarde la plume
  rolling(f, 0.33, 0.82, 0.9, 0x7a3f22); rolling(f, 0.02, 0.8, -1.9, 0xc8a070, 0.03); rolling(f, 0.24, 0.95, 2.4, 0xb0683a, 0.02); kid(K, f, 0.8, 0.82, -2.4, 0xe9dcc0, { L: [-0.02, 0.09, 0.04], R: [0.05, 0.14, 0.03] }); sitDog(f, -0.52, 0.52, 0.9);
  // sur les gradins, on a apporté à manger : l'affaire dure depuis le matin
  { const g = up(f, TH); for (const [x, c, a] of [[0.58, 0xd8b070, 0.15], [0.68, 0x8e3a24, -0.3], [0.78, 0xe9dcc0, 0.1]]) folk(K, g, x, 0.29, a, c, { sit: true, y: 0.004, L: [-0.03, 0.05, 0.05], R: [0.024, 0.09, 0.05] }); basket(g, 0.49, 0, 0.28, 0.035, 0xe0a040); gourd(g, -0.44, 0, 0.28, 1.3); basket(g, -0.56, 0, 0.27, 0.036, 0x9aa84a); hen(g, -0.68, 0.24, 0.6); }
  // derrière, la cuisinière : elle fait sa soupe pour tout ce monde, la petite épluche, le cochon attend
  { const g = up(f, TH * 2), z = CZ - 0.42; pot(g, 0.12, z, 0.05); smokeAt(K, g, 0.12, 0.1, z, 1); cook(K, g, 0.02, z - 0.01, 1.7, { R: [0.02, 0.1, 0.06], L: [-0.03, 0.09, 0.05], work: { s: 1, amp: 0.35, freq: 0.8, axis: [0, 1, 0] } }); kid(K, g, 0.28, z - 0.01, -1.4, 0xb8583a, { sit: true, y: 0.02, L: [-0.012, 0.06, 0.05], R: [0.016, 0.07, 0.05] }); basket(g, 0.37, 0, z, 0.032, 0x9aa84a); for (const [x, c] of [[-0.14, 0xb0783a], [-0.2, 0x9a6a3a]]) gourd(g, x, 0, z, 1.5, c); pig(up(f, TH), -0.3, 0, CZ - 0.56, 0.4, 0x5a463e, 0.95); }
  // la nuit : les vasques de feu aux coins du deuxième gradin, les torches de la cour
  for (const s of [-1, 1]) { const x = s * 0.6, z = 0.13, y = TH * 2; f.wall(0.064, 0.028, 0.06, 7, x, y, z, P0.basaltL); f.add(new THREE.CircleGeometry(0.06, 7).rotateX(-PI / 2), x, y + 0.055, z, 0xff7a30, true); flames(f, x, y + 0.054, z, 0.95, 5, 2 + s); torch(f, s * 0.93, 0, 0.42, 0.3); }
  torch(f, -0.93, 0, 0.93, 0.28); torch(f, 0.94, 0, 0.94, 0.28); cocotier(f, 0.78, -0.78, 0.86, seed + v, { lean: 0.02, crown: 0.19 }); cocotier(f, -0.78, -0.78, 0.74, seed + 7 + v, { lean: 0.02, crown: 0.19 }); garland(f, [-0.235, 0.5, 0.46], [0.235, 0.5, 0.46], 0.07, 9);
  for (const [x, z, k] of [[-0.93, 0.1, 0], [0.94, 0.02, 1], [0.93, -0.36, 2], [-0.93, -0.4, 3]]) fern(f, x, z, 0.08, seed + k);
  if (!K.far) return;
  const h = new Lean(K.far()), t = up(h, TOP); h.add(new THREE.CircleGeometry(0.95, 9).rotateX(-PI / 2).scale(1, 1, 0.42), 0, 0.006, 0.6, P2.earth); tiers(h, seed, { far: true }); walls(t, 0, CZ - 0.05, 0.2, true, true); steep(t, 0.19, CZ - 0.05, ROOF, { c: straw, far: true }); for (const s of [-1, 1]) { redPost(h, s * 0.235, 0.46, 0.5, true); dot(t, s * 0.17, 0, G, RED, 0.2, GOLD); h.cone(0.05, 0.14, 4, s * 0.6, TH * 2 + 0.04, 0.13, 0xff9a3a, true); }
  t.plate(0.17, 0.15, 0.01, 0, 0.37, CZ + 0.12, LIT, true); dot(t, 0.4, 0, G, 0xd89a8a, 0.16, GOLD); [0.05, 0.2, 0.34, 0.48].forEach((k, i) => { const q = quill(k); dot(h, q[0], 0, q[2], [0xc8a070, 0x7a3f22, 0xe9dcc0, 0x8e3a24][i], Math.max(0.1, q[1] - 0.05)); }); dot(h, 0.62, 0, 0.5, RED, 0.34, GOLD); dot(h, 0.31, 0, 0.72, BROWN); dot(h, 0.52, 0, 0.86, 0xb8583a);
  cocotier(h, 0.78, -0.78, 0.86, seed + v, { lean: 0.02, crown: 0.19, far: true }); cocotier(h, -0.78, -0.78, 0.74, seed + 7 + v, { lean: 0.02, crown: 0.19, far: true });
}

// ---------- L'Industriel : la lumière du roi ----------

const BULB = 0xffe9b0, BRASS = 0xd0a444, INK = 0x24242a;
/** Une guirlande d'ampoules, son fil, de `a` à `b`. 10 triangles par ampoule */
function bulbs(f: Lean, a: V3, b: V3, sag: number, n: number, r = 0.0145) {
  const P = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < 4; k++) f.tube(P(k / 4), P((k + 1) / 4), 0.0028, INK, false, 3);
  for (let k = 0; k < n; k++) { const q = P((k + 0.5) / n); f.add(new THREE.OctahedronGeometry(r).scale(1, 1.25, 1), q[0], q[1] - r * 1.1, q[2], BULB, true); }
}
const ROOF3: Steep = { W: 0.47, D: 0.31, R: 0.25, h: 0.46, s: 0.06 };
/** Le palais : deux étages de chaux et leurs galeries, sous le même toit à cornes, en tôle. Centre (0, z). 900 triangles, 60 de loin */
function palace(f: Lean, y: number, z: number, roof: number, seed: number, far = false) {
  const g = up(f.sub(0, z), y), h0 = 0.17, h1 = 0.155; g.shell('tb', 0.7, h0, 0.38, 0, 0, 0, P3.lime); g.shell('tb', 0.66, h1 + 0.02, 0.34, 0, h0 + 0.014, 0, P3.lime); g.shell('', 0.88, 0.016, 0.56, 0, h0, 0, far ? P3.limeD : P0.post);
  if (far) { for (const q of [0, h0 + 0.02]) for (const x of [-0.24, 0, 0.24]) g.plate(0.08, 0.11, 0.006, x, q + 0.03, q ? 0.172 : 0.192, LIT, true); g.sub(0, 0, PI / 2).plate(0.2, 0.1, 0.006, 0, 0.04, 0.352, LIT, true); steep(f, y + h0 + h1 + 0.016, z, ROOF3, { tin: roof, far: true }); return; }
  for (let s = 0; s < 4; s++) { const q = g.sub(0, 0, (s * PI) / 2), side = s % 2, xs = side ? [-0.1, 0.1] : [-0.27, -0.14, 0.14, 0.27]; for (const [y0, o] of [[0, side ? 0.352 : 0.192], [h0 + 0.018, side ? 0.332 : 0.172]]) { for (const x of xs) { q.plate(0.052, 0.1, 0.006, x, y0 + 0.03, o, LIT, true); if (!s) q.plate(0.056, 0.005, 0.01, x, y0 + 0.08, o, P3.lime); for (const e of [-1, 1]) q.plate(0.02, 0.104, 0.009, x + e * 0.037, y0 + 0.028, o, dark(roof, 1.05)); } if (!side) { q.plate(0.09, 0.135, 0.008, 0, y0, o, dark(roof, 0.8)); q.plate(0.064, 0.122, 0.012, 0, y0, o, LIT, true); } }
    const L = side ? 0.56 : 0.88, o = side ? 0.43 : 0.27, n = side ? 3 : 6; for (let k = 0; k < n; k++) { const x = -L / 2 + 0.01 + (k * (L - 0.02)) / (n - 1); if (side && (k === 0 || k === n - 1)) continue; q.wall(0.0095, 0.011, h0, 5, x, 0, o, WHITE); q.wall(0.0085, 0.0095, h1, 5, x, h0 + 0.014, o, WHITE); }
    q.plate(L - 0.02, 0.007, 0.01, 0, h0 + 0.066, o, WHITE); const m = side ? 9 : 15; if (s !== 2) for (let k = 0; k < m; k++) q.plate(0.007, 0.05, 0.004, -L / 2 + ((k + 0.5) * L) / m, h0 + 0.016, o, WHITE); q.plate(L - 0.02, 0.016, 0.006, 0, h0 - 0.012, o, dark(roof, 0.8)); }
  steep(f, y + h0 + h1 + 0.016, z, ROOF3, { tin: roof, seed });
}
/** Un roi de passage : le manteau d'hermine, la couronne ; un cinquième plus grand que nature. 130 triangles */
function royal(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: NonNullable<Parameters<typeof folk>[6]> & { fat?: boolean } = {}): Lean {
  const g = folk(K, f.sub(x, z, ry, 1.18), 0, 0, 0, c, { legs: WHITE, beard: [0xc8a070, 0.016, 0.03], ...o }), t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07); g.shell('b', 0.0335, 0.035, 0.0335, 0, t + 0.0695, 0, 0xf0c8a4); g.shell('b', 0.037, 0.03, 0.02, 0, t + 0.072, -0.012, 0xc8a070); for (const s of [-1, 1]) { g.plate(0.005, 0.007, 0.002, s * 0.008, t + 0.09, 0.0168, INK); const h = (s < 0 ? o.L : o.R) ?? [s * 0.042, t - 0.006, 0.004]; g.shell('', 0.019, 0.019, 0.02, h[0], h[1] - 0.0095, h[2], WHITE); } if (o.fat) g.shell('b', 0.074, 0.05, 0.062, 0, t + 0.002, 0.006, c); g.plate(0.012, 0.07, 0.004, 0, t, o.fat ? 0.038 : 0.019, GOLD);
  const A: V3[] = [[-0.042, t + 0.07, 0.016], [-0.032, t + 0.074, -0.026], [0.032, t + 0.074, -0.026], [0.042, t + 0.07, 0.016]], B: V3[] = [[-0.07, t - 0.06, 0.004], [-0.054, t - 0.066, -0.07], [0.054, t - 0.066, -0.07], [0.07, t - 0.06, 0.004]], M = (k: number, u: number): V3 => [0, 1, 2].map((i) => A[k][i] + (B[k][i] - A[k][i]) * u) as V3;
  for (let k = 0; k < 3; k++) { facet(g, [M(k, 0.2), M(k, 0.84), M(k + 1, 0.84), M(k + 1, 0.2)], 0xa82a3a, true); for (const [a, b] of [[0, 0.2], [0.84, 1]]) facet(g, [M(k, a), M(k, b), M(k + 1, b), M(k + 1, a)], WHITE, true); } for (let k = 0; k < 5; k++) { const u = k / 4; g.box(0.006, 0.012, 0.004, -0.05 + u * 0.1, t - 0.06, -0.071, INK); }
  g.wall(0.0225, 0.019, 0.014, 7, 0, t + 0.11, 0, GOLD); for (let k = 0; k < 6; k++) { const a = k * 1.047; facet(g, [[Math.sin(a - 0.4) * 0.022, t + 0.122, Math.cos(a - 0.4) * 0.022], [Math.sin(a + 0.4) * 0.022, t + 0.122, Math.cos(a + 0.4) * 0.022], [Math.sin(a) * 0.026, t + 0.147, Math.cos(a) * 0.026]], GOLD, true); } g.add(new THREE.OctahedronGeometry(0.009), 0, t + 0.126, 0, 0xa82a3a); return g;
}
/** Un bougeoir à la main, sa petite flamme */
const candle = (h: Lean, [x, y, z]: V3) => { h.wall(0.018, 0.012, 0.005, 6, x, y + 0.004, z, BRASS); h.wall(0.0055, 0.0055, 0.034, 5, x, y + 0.008, z, WHITE); h.cone(0.006, 0.018, 4, x, y + 0.042, z, 0xffa040, true); };

function kingsLight(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), seed = 5300, roof = [P3.paintRust, 0x2f6a58, 0x35598a][v], Z = CZ - 0.02;
  soil(f, [[0, 0.68, 0.3], [-0.5, 0.7, 0.3], [0.55, 0.7, 0.32]], 0xc8b48c, seed); slabs(f, -0.13, 0.13, 0.44, 0.99, 2, 6, 0.012, [P1.coral, P1.coralD, 0xcfc6b0], seed);
  tiers(f, seed); const T = up(f, TOP); palace(T, 0, Z, roof, seed); for (const s of [-1, 1]) redPost(f, s * 0.235, 0.46, 0.4);
  // la lumière : du bout des cornes aux deux poteaux, sous l'égout, et un globe sur chaque poteau
  const top = TOP + 0.341 + ROOF3.h + ROOF3.s; for (const s of [-1, 1]) { f.wall(0.02, 0.012, 0.03, 6, s * 0.235, 0.46, 0.46, BRASS); f.add(new THREE.IcosahedronGeometry(0.055, 1), s * 0.235, 0.54, 0.46, BULB, true); bulbs(f, [s * 0.32, top + 0.08, Z], [s * 0.235, 0.55, 0.46], 0.05, 8); bulbs(f, [s * 0.32, top + 0.08, Z], [s * 0.88, 0.5, 0.08], 0.08, 8); f.wall(0.008, 0.012, 0.5, 5, s * 0.88, 0, 0.08, P0.post); }
  { const y = TOP + 0.322, W = ROOF3.W - 0.01, D = ROOF3.D; bulbs(f, [-W, y, Z + D], [W, y, Z + D], 0, 9, 0.0125); bulbs(f, [-W, y, Z - D], [W, y, Z - D], 0, 7, 0.0125); for (const s of [-1, 1]) bulbs(f, [s * W, y, Z + D], [s * W, y, Z - D], 0, 4, 0.0125); }
  // les deux gardes, une ampoule au bout de la lance : ils n'ont toujours pas ri
  for (const s of [-1, 1]) { const g = guard(T, s * 0.13, 0, 0.045, s * 0.12, { wrap: 0x24466e }); g.wall(0.008, 0.01, 0.014, 5, 0.07, 0.262, 0, BRASS); g.add(new THREE.IcosahedronGeometry(0.023, 0), 0.07, 0.296, 0, BULB, true); }
  // la machine à vapeur : la chaudière, la cheminée, le volant qui tourne, la courroie, la dynamo de cuivre
  const E = f.sub(0.7, 0.62, -0.12); E.box(0.42, 0.03, 0.2, 0, 0, 0, 0x8a5a4a); { const g = up(E, 0.09); g.add(new THREE.CylinderGeometry(0.066, 0.066, 0.24, 9, 1, true).rotateZ(PI / 2), -0.06, 0.02, -0.02, 0x2f5a48); for (const x of [-0.18, 0.06]) { g.add(new THREE.CircleGeometry(0.066, 9).rotateY(x < 0 ? -PI / 2 : PI / 2), x, 0.02, -0.02, 0x24463a); } for (const x of [-0.13, -0.03]) g.add(new THREE.CylinderGeometry(0.0685, 0.0685, 0.012, 9, 1, true).rotateZ(PI / 2), x, 0.02, -0.02, BRASS); g.wall(0.024, 0.028, 0.2, 7, -0.14, 0.07, -0.02, INK); g.wall(0.036, 0.026, 0.03, 7, -0.14, 0.27, -0.02, BRASS); g.wall(0.02, 0.026, 0.03, 6, -0.03, 0.08, -0.02, BRASS); g.add(new THREE.CircleGeometry(0.03, 7).rotateY(-PI / 2), -0.182, 0.012, -0.02, 0xff8a3a, true); for (const x of [-0.14, 0.02]) g.box(0.03, 0.05, 0.1, x, -0.06, -0.02, INK); smokeAt(K, g, -0.14, 0.32, -0.02, 1); }
  { const c = E.w(0.0, 0.12, 0.08), W = K.turn(c, [Math.sin(E.ry), 0, Math.cos(E.ry)], -3.4), h = E.on(W, c); h.add(new THREE.TorusGeometry(0.1, 0.011, 4, 14), 0, 0.12, 0.08, 0xa8382a); for (let k = 0; k < 3; k++) { const a = (k * PI) / 3; h.tube([Math.cos(a) * 0.1, 0.12 + Math.sin(a) * 0.1, 0.08], [-Math.cos(a) * 0.1, 0.12 - Math.sin(a) * 0.1, 0.08], 0.006, BRASS, false, 4); } }
  { const g = up(E, 0.03); g.box(0.09, 0.03, 0.09, 0.15, 0, 0.05, INK); g.add(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 9).rotateX(PI / 2), 0.15, 0.065, 0.045, 0xc8743a); g.add(new THREE.CylinderGeometry(0.046, 0.046, 0.014, 9).rotateX(PI / 2), 0.15, 0.065, 0.045, BRASS); g.tube([0.0, 0.19, 0.086], [0.15, 0.108, 0.086], 0.004, 0x6a4a32, false, 3); g.tube([0.0, -0.01, 0.086], [0.15, 0.024, 0.086], 0.004, 0x6a4a32, false, 3); }
  folk(K, E, 0.12, 0.24, 2.6, 0x5a6a48, { hat: 'cap', L: [-0.02, 0.08, 0.06], R: [0.02, 0.12, 0.05], step: 0.02 }); E.tube([0.1, 0.1, 0.2], [0.13, 0.06, 0.1], 0.004, P0.post, false, 3);
  // le roi : la main sur le grand interrupteur, tout tranquille, il a l'habitude
  { const g = f.sub(0.33, 0.64, 0.15); g.box(0.17, 0.2, 0.024, 0, 0, -0.03, 0x6a4a32); g.shell('bd', 0.14, 0.13, 0.014, 0, 0.055, -0.015, WHITE); for (const s of [-1, 1]) { g.box(0.014, 0.018, 0.016, s * 0.03, 0.08, -0.002, BRASS); g.tube([s * 0.03, 0.09, 0.004], [s * 0.03, 0.15, 0.036], 0.0055, 0xc8743a, false, 4); } g.tube([-0.036, 0.152, 0.038], [0.036, 0.152, 0.038], 0.009, INK, false, 5); g.add(new THREE.OctahedronGeometry(0.014), 0, 0.225, -0.03, 0xff5a3a, true); chief(K, f, 0.26, 0.78, 2.55, { L: [-0.03, 0.15, 0.052] }); f.tube([0.4, 0.02, 0.62], [0.56, 0.05, 0.6], 0.005, INK, false, 3); f.tube([0.27, 0.02, 0.6], [0.26, 0.03, 0.47], 0.005, INK, false, 3); }
  // les rois de passage : l'un, son bougeoir à la main, n'en revient pas ; l'autre, sur les épaules de son valet, cherche la flamme à la loupe
  { const g = royal(K, f, -0.04, 0.82, 2.7, 0x35598a, { fat: true, R: [0.05, 0.12, 0.05], L: [-0.055, 0.19, 0.02] }); candle(g, [0.05, 0.12, 0.05]); g.plate(0.012, 0.012, 0.003, 0, 0.143, 0.027, 0x5a1a1a); }
  { const x = -0.4, z = 0.62, L: V3 = [x + 0.1, 0.4, z - 0.02]; f.wall(0.009, 0.014, 0.46, 5, x + 0.1, 0, z - 0.09, INK); f.tube([x + 0.1, 0.46, z - 0.09], [x + 0.1, 0.46, z - 0.02], 0.006, INK, false, 4); f.wall(0.012, 0.01, 0.024, 5, L[0], L[1] + 0.03, L[2], BRASS); f.add(new THREE.IcosahedronGeometry(0.038, 0), L[0], L[1], L[2], BULB, true); folk(K, f, x - 0.02, z, 1.5, 0x6a3a4a, { legs: WHITE, L: [-0.03, 0.17, 0.02], R: [0.03, 0.17, 0.02], step: 0.024 }); const g = royal(K, f, x - 0.02, z, 1.5, 0x6a4a8a, { sit: true, y: 0.18, R: [0.014, 0.265, 0.062] }); g.add(new THREE.TorusGeometry(0.017, 0.003, 3, 9), 0.014, 0.292, 0.072, BRASS); g.add(new THREE.CircleGeometry(0.016, 9), 0.014, 0.292, 0.072, 0xd8ecf4); }
  // le troisième souffle dessus, de toutes ses forces ; son valet, avec l'éteignoir de la chapelle, vise le globe du poteau
  { const x = -0.7, z = 0.8; f.wall(0.008, 0.02, 0.17, 5, x, 0, z, BRASS); f.add(new THREE.IcosahedronGeometry(0.036, 0), x, 0.205, z, BULB, true); const g = royal(K, f, x - 0.1, z + 0.06, 2.15, 0x3a6a4a, { L: [-0.04, 0.08, 0.02], R: [0.04, 0.08, 0.02] }); for (const s of [-1, 1]) g.add(new THREE.OctahedronGeometry(0.0125), s * 0.014, 0.148, 0.017, 0xe08a7a); g.wall(0.005, 0.003, 0.008, 5, 0, 0.142, 0.022, 0x8a2a2a); for (const s of [-1, 0, 1]) g.tube([s * 0.004, 0.15 + s * 0.006, 0.034], [s * 0.012, 0.155 + s * 0.012, 0.062], 0.002, WHITE, false, 3); }
  { folk(K, f, -0.22, 0.7, 2.9, 0xc8b070, { legs: WHITE, L: [-0.02, 0.17, 0.05], R: [0.02, 0.13, 0.05], step: 0.026, hat: 'top' }); const a: V3 = [-0.24, 0.1, 0.68], b: V3 = [-0.26, 0.66, 0.47]; f.tube(a, b, 0.0055, P0.post, false, 4); f.tube(b, [-0.24, 0.68, 0.46], 0.005, BRASS, false, 3); f.cone(0.03, 0.055, 6, -0.238, 0.615, 0.46, BRASS); }
  // le marchand de bougies, assis sur son stock : ruiné
  { const g = f.sub(-0.62, 0.5, 0.35); g.box(0.12, 0.07, 0.09, 0, 0, 0, P0.post); g.box(0.1, 0.06, 0.08, 0.13, 0, 0.0, dark(P0.post, 0.85)); for (let k = 0; k < 6; k++) g.wall(0.0065, 0.0065, 0.045, 5, 0.095 + (k % 3) * 0.028, 0.055, -0.016 + Math.floor(k / 3) * 0.03, WHITE); elder(K, g, 0, 0.012, 0, 0x6a5a4a, { sit: true, y: 0.07, L: [-0.018, 0.16, 0.026], R: [0.018, 0.16, 0.026] }); for (const [a, b] of [[-0.05, 0.1], [0.0, 0.14], [0.04, 0.1]]) g.tube([a, 0.006, b], [a + 0.03, 0.006, b + 0.012], 0.006, WHITE, false, 4); }
  // le coq croit qu'il fait jour, la cuisinière fait son œuf sur une ampoule, les enfants jouent aux ombres
  { const g = up(f.sub(0.06, Z), TOP + 0.341 + ROOF3.h + 0.008); hen(g, 0, 0, 0.4, 0xc8503a); g.add(new THREE.ConeGeometry(0.018, 0.05, 4), -0.03, 0.06, 0.01, 0x24463a, false, 0, 0, 0.6); }
  { const g = up(f, TH * 2), z = CZ - 0.42; g.wall(0.02, 0.028, 0.04, 6, 0.1, 0, z, BRASS); g.add(new THREE.IcosahedronGeometry(0.046, 0), 0.1, 0.075, z, BULB, true); g.cup(0.052, 0.044, 0.014, 8, 0.1, 0.118, z, INK); g.add(new THREE.CircleGeometry(0.034, 7).rotateX(-PI / 2), 0.1, 0.134, z, 0xffffff); g.add(new THREE.OctahedronGeometry(0.013), 0.104, 0.136, z, 0xf2a83a); g.tube([0.06, 0.126, z], [0.0, 0.13, z], 0.005, INK, false, 4); cook(K, g, -0.05, z - 0.004, 1.6, { R: [0.012, 0.13, 0.05] }); kid(K, g, -0.26, z, 1.5, 0xd8602a, { L: [-0.012, 0.13, 0.05], R: [0.012, 0.13, 0.05] }); }
  cocotier(f, 0.78, -0.78, 0.84, seed + v, { lean: 0.02, crown: 0.19 }); cocotier(f, -0.78, -0.78, 0.72, seed + 7 + v, { lean: 0.02, crown: 0.18 });
  if (!K.far) return;
  const h = new Lean(K.far()), t = up(h, TOP); h.add(new THREE.CircleGeometry(0.95, 9).rotateX(-PI / 2).scale(1, 1, 0.42), 0, 0.006, 0.6, 0xc8b48c); tiers(h, seed, { far: true }); palace(t, 0, Z, roof, seed, true);
  for (const s of [-1, 1]) { redPost(h, s * 0.235, 0.46, 0.47, true); h.add(new THREE.OctahedronGeometry(0.06), s * 0.235, 0.54, 0.46, BULB, true); dot(t, s * 0.13, 0, 0.045, RED, 0.2, GOLD); for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4; h.add(new THREE.OctahedronGeometry(0.022), s * (0.32 - 0.085 * u), top + 0.08 + (0.47 - top) * u - 0.2 * u * (1 - u), Z + (0.46 - Z) * u, BULB, true); h.add(new THREE.OctahedronGeometry(0.02), s * (0.32 + 0.56 * u), top + 0.08 + (0.42 - top) * u - 0.3 * u * (1 - u), Z + (0.08 - Z) * u, BULB, true); } }
  { const e = h.sub(0.7, 0.62, -0.12); e.shell('b', 0.26, 0.13, 0.12, -0.06, 0.04, -0.02, 0x2f5a48); e.wall(0.03, 0.03, 0.22, 4, -0.14, 0.16, -0.02, INK); } for (const [x, z, c, y] of [[0.26, 0.78, P1.nightBlue, 0.14], [-0.04, 0.82, 0x35598a, 0.17], [-0.42, 0.62, 0x6a4a8a, 0.32], [-0.8, 0.86, 0x3a6a4a, 0.17], [-0.62, 0.5, 0x6a5a4a, 0.16]]) dot(h, x, 0, z, c, y); h.add(new THREE.OctahedronGeometry(0.036), -0.7, 0.2, 0.8, BULB, true); h.add(new THREE.OctahedronGeometry(0.036), -0.3, 0.4, 0.6, BULB, true);
  cocotier(h, 0.78, -0.78, 0.84, seed + v, { lean: 0.02, crown: 0.19, far: true }); cocotier(h, -0.78, -0.78, 0.72, seed + 7 + v, { lean: 0.02, crown: 0.18, far: true });
}

// ---------- Le Moderne : sous verre ----------

/** La vitrine : ses demi-côtés, son centre, son bas et son haut. La vieille maison tient dedans avec ses cornes */
const CASE = { w: 0.64, d: 0.45, z: CZ, y0: TH * 2, y1: 1.37 };
const PANE = 0xd6e8ee, FOG = 0xa8c4ce, FINGER = 0x4a6a78;
/** Un reflet en biais sur un carreau tourné vers +z : du bas `x` au haut, large de `w` */
const glint = (g: Lean, x: number, z: number, w: number, y0: number, y1: number, k = 0.24) => facet(g, [[x, y0, z], [x + w, y0, z], [x + w + (y1 - y0) * k, y1, z], [x + (y1 - y0) * k, y1, z]], PANE, true);
/** Ce que les écoliers ont dessiné du doigt dans la buée : des traits d'un point à l'autre, un rond */
const finger = (g: Lean, pts: [number, number][], z: number, c = FINGER) => { for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * 0.005, ny = ((b[0] - a[0]) / l) * 0.005; facet(g, [[a[0] + nx, a[1] + ny, z], [a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z]], c); } };
const ringOn = (g: Lean, x: number, y: number, z: number, r: number, c = FINGER) => g.add(new THREE.RingGeometry(r - 0.009, r, 12), x, y, z, c);
/** Un visiteur du musée : chemise de couleur, l'audioguide sur les oreilles si `ears` */
function visitor(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: NonNullable<Parameters<typeof folk>[6]> & { ears?: boolean } = {}) { const g = folk(K, f, x, z, ry, c, o), t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07); if (o.ears) { for (const s of [-1, 1]) g.box(0.01, 0.02, 0.018, s * 0.021, t + 0.078, 0, 0xe04a3a); g.shell('b', 0.044, 0.006, 0.01, 0, t + 0.113, 0, 0xe04a3a); } return g; }

function underGlass(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), seed = 5500, straw = [0xa8926a, 0x9c8660, 0xb09a72][v], C = CASE, wood = [P4.glulam, 0xb8865a, 0xd0a878][v];
  slabs(f, -0.95, 0.95, 0.4, 0.97, 9, 3, 0.01, [P4.concrete, P4.concreteD, 0xdcd6ca], seed); tiers(f, seed); for (const s of [-1, 1]) redPost(f, s * 0.235, 0.46, 0.4);
  // la vieille maison, telle quelle, un peu passée, sur son dernier gradin
  const T = up(f, TOP); walls(T, 0, CZ - 0.05, 0.2); steep(T, 0.19, CZ - 0.05, ROOF, { c: straw, seed: 5100 });
  // la vitrine : le socle de bois, les montants d'acier, le chapeau et ses projecteurs, les reflets
  { const g = f.sub(0, C.z), h = C.y1 - C.y0, w = C.w, d = C.d; for (const s of [-1, 1]) { g.box(w * 2 + 0.05, 0.045, 0.035, 0, C.y0, s * d, wood); g.box(0.035, 0.045, d * 2 - 0.03, s * w, C.y0, 0, wood); g.box(w * 2 + 0.07, 0.05, 0.05, 0, C.y1, s * d, wood); g.box(0.05, 0.05, d * 2, s * w, C.y1, 0, wood); for (const e of [-1, 1]) { g.shell('tb', 0.02, h, 0.02, s * w, C.y0, e * d, P4.steel); for (const [a, b] of [[-1, 0], [0, -1]]) facet(g, [[s * (w + a * 0.012), C.y0 + 0.05, e * (d + b * 0.012)], [s * (w + a * 0.05), C.y0 + 0.05, e * (d + b * 0.05)], [s * (w + a * 0.034), C.y1, e * (d + b * 0.034)], [s * (w + a * 0.012), C.y1, e * (d + b * 0.012)]], PANE, true); } }
    // un filet de lumière sous le chapeau et sur le socle : la nuit, la vitrine se découpe
    for (const s of [-1, 1]) for (const [y, t] of [[C.y1 - 0.014, 0.014], [C.y0 + 0.045, 0.01]]) { g.shell('b', w * 2 - 0.03, t, 0.01, 0, y, s * (d + 0.004), 0xffe2a8, true); g.shell('b', 0.01, t, d * 2 - 0.03, s * (w + 0.004), y, 0, 0xffe2a8, true); }
    for (const s of [-1, 1]) for (const x of [-0.42, 0, 0.42]) { g.box(0.05, 0.03, 0.045, x, C.y1 - 0.028, s * (d - 0.02), 0x2e3238); g.box(0.038, 0.008, 0.034, x, C.y1 - 0.035, s * (d - 0.022), 0xffe2a8, true); }
    glint(g, -0.56, d, 0.07, 0.36, 1.12); glint(g, -0.43, d, 0.022, 0.36, 1.12); glint(g, 0.2, d, 0.05, 0.86, 1.3); glint(g, 0.29, d, 0.016, 0.86, 1.3); const q = g.sub(0, 0, PI / 2); glint(q, -0.3, w, 0.07, 0.34, 1.1); glint(q, -0.17, w, 0.02, 0.34, 1.1); glint(q, 0.12, w, 0.045, 0.7, 1.2); const r = g.sub(0, 0, PI); glint(r, -0.1, d, 0.06, 0.5, 1.2); }
  // la cuisinière, que personne n'a prévenue : sa soupe sur le gradin, sa buée sur le carreau, où elle essuie un rond pour voir
  const FZ = C.z + C.d; { const g = up(f, C.y0), x = 0.375; pot(g, 0.53, FZ - 0.075, 0.042); smokeAt(K, g, 0.53, 0.1, FZ - 0.09, 1); cook(K, g.sub(x, FZ - 0.05, 0.1, 1.18), 0, 0, 0, { L: [-0.05, 0.165, 0.03], R: [0.03, 0.09, 0.045], work: { s: -1, amp: 0.35, freq: 1.3, axis: [0, 0, 1] } });
    const y0 = C.y0 + 0.045, S = new THREE.Shape([[0.1, y0], [0.62, y0], [0.62, 0.84], [0.585, 0.87], [0.54, 0.86], [0.505, 0.83], [0.47, 0.87], [0.41, 0.885], [0.36, 0.86], [0.33, 0.81], [0.29, 0.815], [0.24, 0.79], [0.215, 0.73], [0.17, 0.7], [0.145, 0.64], [0.11, 0.6]].map(([a, b]) => new THREE.Vector2(a, b))), hole = new THREE.Path(); hole.absarc(x + 0.03, C.y0 + 0.215, 0.084, 0, PI * 2, true); S.holes.push(hole); f.add(new THREE.ShapeGeometry(S, 5), 0, 0, FZ, FOG, 'neon');
    // les dessins : la bouille, la pirogue, la maison, le poisson ; le cœur est d'elle, de l'autre côté
    const z = FZ + 0.004; ringOn(f, 0.2, 0.56, z, 0.052); for (const s of [-1, 1]) finger(f, [[0.2 + s * 0.018, 0.585], [0.2 + s * 0.018, 0.568]], z); finger(f, [[0.176, 0.552], [0.19, 0.538], [0.21, 0.538], [0.224, 0.552]], z); finger(f, [[0.4, 0.73], [0.42, 0.705], [0.49, 0.705], [0.515, 0.73], [0.4, 0.73]], z); finger(f, [[0.455, 0.73], [0.455, 0.81], [0.5, 0.75]], z); finger(f, [[0.27, 0.64], [0.27, 0.58], [0.34, 0.58], [0.34, 0.64], [0.305, 0.69], [0.27, 0.64]], z);
    finger(f, [[0.46, 0.6], [0.485, 0.625], [0.52, 0.61], [0.545, 0.58], [0.545, 0.64], [0.52, 0.605], [0.485, 0.585], [0.46, 0.6]], z); finger(f, [[0.545, 0.41], [0.515, 0.45], [0.527, 0.472], [0.545, 0.455], [0.563, 0.472], [0.575, 0.45], [0.545, 0.41]], z, 0xb84a5a); }
  // les écoliers : l'une sur le dos de l'autre, un sur son cartable, les cartables en tas ; la maîtresse compte, il en manque un
  { const g = up(f, TH), Y = 0xf2c030, z = 0.285; folk(K, g.sub(0.44, z, PI, 0.74), 0, 0, 0, 0x3a6a9a, { L: [-0.034, 0.14, 0.02], R: [0.034, 0.14, 0.02], hat: 'cap', hatColor: Y }); kid(K, up(g, 0.125), 0.44, z, PI, 0xd8503a, { sit: true, y: 0.02, R: [0.02, 0.19, 0.06], L: [-0.03, 0.1, 0.05] }); g.box(0.09, 0.05, 0.05, 0.57, 0, z - 0.01, 0xc8503a); kid(K, g, 0.57, z, PI, 0x4a8a5a, { y: 0.05, L: [-0.012, 0.21, 0.03], R: [0.04, 0.08, 0.02] }); kid(K, g, 0.31, z, PI, 0x8a5aa0, { R: [0.03, 0.18, 0.04], L: [-0.03, 0.18, 0.04] }); for (const [x, c] of [[0.69, 0x3a6a9a], [0.75, 0xe0a030], [0.72, 0x4a8a5a]] as [number, number][]) g.box(0.05, 0.055, 0.03, x, c === 0x4a8a5a ? 0.055 : 0, z + 0.005, c); }
  { const g = folk(K, f, 0.66, 0.62, -2.6, 0xb84a6a, { long: true, L: [-0.02, 0.12, 0.05], R: [0.05, 0.21, 0.01], skirt: 0x3a3a5a }); g.tube([0.05, 0.21, 0.01], [0.055, 0.34, 0.0], 0.004, P0.bamboo, false, 3); facet(g, [[0.055, 0.34, 0], [0.12, 0.315, 0], [0.055, 0.29, 0]], 0xf2c030, true); } [[0.5, 0.56, 0x4a8a5a], [0.42, 0.66, 0xe0a030], [0.52, 0.74, 0xd8503a], [0.36, 0.78, 0x3a6a9a]].forEach(([x, z, c], k) => { const g = kid(K, f, x, z, [2.9, 2.6, 2.3, 0.4][k], c, k === 3 ? { L: [-0.05, 0.19, 0.0], R: [0.05, 0.19, 0.0] } : {}); g.shell('b', 0.04, 0.016, 0.04, 0, 0.181, 0, 0xf2c030); });
  // les deux gardes : même casque, même cape, un badge ; on se prend en photo avec eux, le bras autour du cou
  for (const s of [-1, 1]) { const g = guard(up(f, TH), s * 0.215, 0, 0.285, s * 0.1, { wrap: 0x2c3a52 }); g.plate(0.022, 0.028, 0.004, -0.018, 0.088, 0.025, WHITE); g.plate(0.012, 0.01, 0.005, -0.018, 0.1, 0.0255, 0x3a6a9a); }
  visitor(K, up(f, TH), -0.335, 0.29, 0.25, 0xe86a4a, { hat: 'brim', L: [-0.05, 0.19, 0.02], R: [0.07, 0.12, 0.0] }); { const g = visitor(K, f, -0.38, 0.64, 2.9, 0x4a9a8a, { L: [-0.012, 0.15, 0.05], R: [0.012, 0.15, 0.05] }); g.box(0.034, 0.024, 0.014, 0, 0.142, 0.056, 0x2a2a30); g.box(0.012, 0.012, 0.01, 0, 0.148, 0.064, 0x8ab0c8); }
  // le cordon rouge, l'étiquette, l'ancien qui a le nez sur le carreau, ceux qui écoutent l'audioguide tournés du mauvais côté
  { const P: [number, number][] = [[-0.86, 0.5], [-0.62, 0.5], [-0.4, 0.46]]; P.forEach(([x, z], k) => { f.wall(0.007, 0.007, 0.13, 5, x, 0, z, BRASS); f.wall(0.02, 0.026, 0.01, 6, x, 0, z, BRASS); f.add(new THREE.OctahedronGeometry(0.012), x, 0.136, z, BRASS); if (k) { const [a, b] = P[k - 1]; rope(f, [a, 0.118, b], [x, 0.118, z], 0.04, 0.006, 0xb82a3a); } }); const g = f.sub(-0.16, 0.7, 0.25); g.wall(0.008, 0.008, 0.13, 5, 0, 0, 0, P4.steel); g.add(new THREE.BoxGeometry(0.15, 0.006, 0.1).rotateX(0.7), 0, 0.15, 0, WHITE); for (let k = 0; k < 4; k++) g.add(new THREE.PlaneGeometry([0.1, 0.12, 0.11, 0.06][k], 0.007).rotateX(-0.87), k === 3 ? -0.025 : 0, 0.178 - k * 0.0145, -0.026 + k * 0.0175, k ? 0x6a6a72 : 0xb82a3a); }
  elder(K, up(f, TH), -0.52, 0.255, PI, 0x7a8a5a, { L: [-0.05, 0.15, 0.03], R: [0.05, 0.15, 0.03] }); visitor(K, f, -0.62, 0.72, 0.5, 0xe0a030, { ears: true, L: [-0.02, 0.09, 0.05], R: [0.044, 0.15, 0.0] }); visitor(K, f, -0.76, 0.68, -0.3, 0x6a5aa0, { ears: true, long: true, L: [-0.044, 0.15, 0.0] });
  // le guichet, un bénitier de bois lamellé, et celle qui s'y ennuie ; le lampadaire, le banc
  { const g = f.sub(0.82, 0.78, -0.5); g.shell('b', 0.17, 0.12, 0.12, 0, 0, 0, wood); g.box(0.19, 0.012, 0.14, 0, 0.12, 0.0, P4.concrete); for (const s of [-1, 1]) g.wall(0.007, 0.007, 0.15, 5, s * 0.085, 0.13, -0.05, P4.steel); pod(g, 0, 0.27, -0.005, 0.1, [[0.09, 0], [0.075, 0.03], [0, 0.05]], wood, { segs: 4 }); folk(K, g, 0, -0.03, 0, 0xb84a6a, { long: true, y: 0.055, L: [-0.018, 0.142, 0.03], R: [0.034, 0.075, 0.045] }); g.plate(0.11, 0.035, 0.006, 0, 0.05, 0.06, 0xffe2a8, true); g.box(0.03, 0.03, 0.02, 0.06, 0.132, 0.04, 0xe04a3a); }
  // le chef est venu revoir sa maison : il prend son billet comme tout le monde
  chief(K, f, 0.63, 0.9, 1.25, { L: [-0.03, 0.08, 0.03], R: [0.03, 0.12, 0.05] }).plate(0.03, 0.018, 0.002, 0.03, 0.13, 0.052, 0xf2c030);
  lamp4(f, -0.93, 0.62, 2.2, 0.4); lamp4(f, 0.93, 0.44, -2.4, 0.4);
  // derrière, côté cour : elle habite toujours là. Sa porte percée dans le verre, le paillasson, les savates, la boîte aux lettres, le linge
  { const g = up(f.sub(0, C.z - C.d, PI), C.y0); g.box(0.16, 0.25, 0.016, 0.1, 0, 0.004, RED); g.plate(0.13, 0.23, 0.01, 0.1, 0.005, 0.012, 0x3a7a6a); g.plate(0.06, 0.06, 0.012, 0.1, 0.14, 0.014, LIT, true); g.add(new THREE.OctahedronGeometry(0.009), 0.145, 0.11, 0.022, BRASS); for (const s of [-1, 1]) g.box(0.016, 0.01, 0.034, 0.1 + s * 0.014, 0.0, 0.036, 0xd8602a); g.box(0.07, 0.05, 0.04, -0.06, 0.12, 0.012, 0xf2c030); g.box(0.05, 0.004, 0.03, -0.06, 0.15, 0.024, WHITE, false, 0.3); for (const [x, c] of [[-0.24, 0x5f8f3e], [-0.33, 0xd8503a], [-0.42, 0x5f8f3e]] as [number, number][]) { g.wall(0.028, 0.02, 0.035, 6, x, 0, 0.0, 0xb8683e); g.add(new THREE.OctahedronGeometry(0.03), x, 0.055, 0.0, c); } }
  { const a: V3 = [0.62, 0.62, C.z - C.d]; f.tube(a, [0.83, 0.62, -0.78], 0.003, WHITE, false, 3); [[0.68, 0xe08a2a, 0.13], [0.76, WHITE, 0.09]].forEach(([x, c, h]) => { const z = C.z - C.d - (x - 0.62) * 0.238; facet(f, [[x - 0.032, 0.62, z], [x + 0.032, 0.62, z - 0.015], [x + 0.04, 0.62 - h, z - 0.015], [x - 0.04, 0.62 - h, z]], c, true); }); }
  cocotier(f, 0.8, -0.8, 0.84, seed + v, { lean: 0.02, crown: 0.18 }); cocotier(f, -0.8, -0.8, 0.74, seed + 7 + v, { lean: 0.02, crown: 0.17 });
  if (!K.far) return;
  const h = new Lean(K.far()), t = up(h, TOP), g = h.sub(0, C.z); h.shell('bfdrl', 1.9, 0.01, 0.57, 0, 0, 0.685, P4.concrete); tiers(h, seed, { far: true }); walls(t, 0, CZ - 0.05, 0.2, true, true); steep(t, 0.19, CZ - 0.05, ROOF, { c: straw, far: true });
  for (const s of [-1, 1]) { g.shell('b', C.w * 2 + 0.07, 0.05, 0.05, 0, C.y1, s * C.d, wood); g.shell('b', 0.05, 0.05, C.d * 2, s * C.w, C.y1, 0, wood); for (const e of [-1, 1]) g.shell('tb', 0.03, C.y1 - C.y0, 0.03, s * C.w, C.y0, e * C.d, PANE); redPost(h, s * 0.235, 0.46, 0.47, true); dot(up(h, TH), s * 0.215, 0, 0.285, RED, 0.2, GOLD); }
  glint(g, -0.56, C.d, 0.09, 0.36, 1.12); glint(g.sub(0, 0, PI / 2), -0.3, C.w, 0.09, 0.34, 1.1); facet(h, [[0.1, C.y0, FZ], [0.62, C.y0, FZ], [0.62, 0.8, FZ], [0.3, 0.8, FZ], [0.1, 0.6, FZ]], FOG, false, 'neon'); for (const s of [-1, 1]) { g.shell('b', C.w * 2, 0.016, 0.012, 0, C.y1 - 0.016, s * C.d, 0xffe2a8, true); g.shell('b', 0.012, 0.016, C.d * 2, s * C.w, C.y1 - 0.016, 0, 0xffe2a8, true); } { const q = h.sub(0.82, 0.78, -0.5); q.shell('b', 0.17, 0.12, 0.12, 0, 0, 0, wood); q.shell('b', 0.24, 0.05, 0.16, 0, 0.27, 0, wood); }
  for (const [x, z, c, y] of [[0.44, 0.285, 0xd8503a, 0.24], [0.57, 0.285, 0x4a8a5a, 0.2], [0.31, 0.285, 0x8a5aa0, 0.18], [0.66, 0.62, 0xb84a6a, 0.14], [0.46, 0.62, 0xe0a030, 0.1], [0.48, 0.74, 0xd8503a, 0.1], [-0.38, 0.64, 0x4a9a8a, 0.14], [-0.69, 0.7, 0x6a5aa0, 0.14]]) dot(h, x, 0, z, c, y);
  cocotier(h, 0.8, -0.8, 0.84, seed + v, { lean: 0.02, crown: 0.18, far: true }); cocotier(h, -0.8, -0.8, 0.74, seed + 7 + v, { lean: 0.02, crown: 0.17, far: true });
}

// ---------- Les Cités-Récifs : parti en voyage ----------

/** La pirogue de nacre en l'air : le dessous des coques, le pont, le centre ; la maison y est posée, un peu plus petite */
const SHIP = { y: 0.6, deck: 0.735, z: -0.2 }, ROOF5: Steep = { W: 0.33, D: 0.22, R: 0.18, h: 0.5, s: 0.06 };
/** La vieille maison et sa pirogue double. 1 500 triangles, 260 de loin */
function flyingHouse(f: Lean, straw: number, sail: number, far = false) {
  const g = f.sub(0, SHIP.z), D = up(g, SHIP.deck); for (const s of [-1, 1]) { canoeHull(g, 0, SHIP.y, s * 0.2, 1.72, 0.1, 0.13, P5.shell, { inside: P5.shellD, sheer: 0.13, far }); if (!far) for (const e of [-1, 1]) facet(g, [[-0.5, SHIP.y + 0.085, s * 0.2 + e * 0.09], [0.5, SHIP.y + 0.085, s * 0.2 + e * 0.09], [0.5, SHIP.y + 0.1, s * 0.2 + e * 0.096], [-0.5, SHIP.y + 0.1, s * 0.2 + e * 0.096]], P5.neon, true, 'neon'); }
  if (!far) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; D.add(new THREE.OctahedronGeometry(0.013), s * (0.25 + 0.27 * t), 0.76 - 0.17 * t - 0.2 * t * (1 - t), 0.0, 0xfff0d8, true); }
  g.box(1.0, 0.018, 0.5, 0, SHIP.deck - 0.018, 0, P5.weave); const k = up(D, 0); walls(k, 0, -0.02, 0.15, true, far); steep(k, 0.145, -0.02, ROOF5, { c: straw, seed: 5100, far });
  // les deux voiles en pince de crabe, gonflées, leurs haubans
  for (const s of [-1, 1]) { const x = s < 0 ? -0.84 : 0.4; D.wall(0.012, 0.016, 0.1, far ? 4 : 6, x, -0.02, 0, P5.shellD); clawSail(D, x, 0.06, 0, 0.92, { c: WHITE, c2: far ? P5.shellD : WHITE, spar: P5.shell, open: 0.5, ry: -0.1, far }); if (!far) { const q = up(D.sub(x, 0, -0.1), 0.06), h = 0.92, L = (t: number): V3 => [-0.12 * h * Math.sin(t * PI * 0.8), h * t, 0], R = (t: number): V3 => [0.5 * h * Math.pow(t, 0.8), h * 0.86 * Math.pow(t, 1.35), 0], M = (t: number): V3 => { const a = L(t), b = R(t); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h * 0.12 * t * t, h * 0.07 * Math.sin(t * PI * 0.7)]; }; for (const dz of [-0.007, 0.007]) for (const [A, B] of [[L, M], [M, R]]) facet(q, [A(0.36), B(0.36), B(0.7), A(0.7)].map(([a, b, c]): V3 => [a, b, c + dz]), sail, true, 'neon'); } if (far) { const q = up(D.sub(x, 0, -0.1), 0.06); facet(q, [[-0.08, 0.33, 0.02], [0.2, 0.2, 0.05], [0.35, 0.49, 0.05], [-0.11, 0.64, 0.02]], sail, true, 'neon'); continue; } rope(D, [x + 0.02, 0.86, 0], [s < 0 ? -0.46 : 0.86, 0.12, 0.2], 0, 0.0028, WHITE); }
  if (far) return;
  // ce qui la porte : quatre anneaux de lumière sous les coques, les lattes du pont, la rambarde de corde
  for (const x of [-0.42, 0.42]) for (const s of [-1, 1]) { g.add(new THREE.TorusGeometry(0.075, 0.007, 3, 12).rotateX(PI / 2), x, SHIP.y - 0.045, s * 0.2, P5.neon, 'neon'); g.add(new THREE.CircleGeometry(0.048, 9).rotateX(PI / 2), x, SHIP.y - 0.04, s * 0.2, 0xe8dcff, 'neon'); g.wall(0.02, 0.05, 0.05, 7, x, SHIP.y - 0.035, s * 0.2, P5.shellD); }
  for (let i = 0; i < 9; i++) D.shell('bfdrl', 0.006, 0.001, 0.5, -0.44 + i * 0.11, 0.001, 0, dark(P5.weave, 0.7)); for (const x of [-0.49, -0.25, 0.25, 0.49]) D.wall(0.006, 0.008, 0.08, 4, x, 0, 0.24, P5.shellD); rope(D, [-0.49, 0.074, 0.24], [-0.25, 0.074, 0.24], 0.012); rope(D, [0.25, 0.074, 0.24], [0.49, 0.074, 0.24], 0.012);
}

function goneSailing(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), seed = 5700, straw = [0xb09868, 0xa48c5e, 0xbca476][v], sail = [0xc8402e, 0xe09a30, 0x3a7aa0][v], S = still(K);
  slabs(f, -0.95, 0.95, 0.4, 0.97, 9, 3, 0.01, [P5.shell, P5.shellD, 0xe8dce0], seed); tiers(f, seed); for (const s of [-1, 1]) redPost(f, s * 0.235, 0.46, 0.4); flyingHouse(f, straw, sail);
  // la place vide : le sol plus clair, les quatre trous des poteaux, le paillasson, le chat qui n'a pas été prévenu, l'écriteau
  { const g = up(f, TOP), z = CZ - 0.05; g.shell('bfdrl', 0.62, 0.002, 0.42, 0, 0.002, z, WHITE); for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(new THREE.CircleGeometry(0.024, 7).rotateX(-PI / 2), a * 0.27, 0.006, z + b * 0.17, 0x3a332c); g.box(0.15, 0.008, 0.07, 0, 0, z + 0.25, 0xa8643a); g.add(new THREE.TorusGeometry(0.42, 0.007, 3, 18).scale(1, 0.72, 1).rotateX(PI / 2), 0, 0.006, CZ, P5.neon, 'neon'); sitDog(g, 0.17, z + 0.2, 0.5, 0xd8903a);
    const q = g.sub(-0.34, 0.03, 0.2); q.wall(0.007, 0.009, 0.14, 5, 0, 0, 0, P5.shellD); q.box(0.17, 0.095, 0.012, 0, 0.12, 0, WHITE); facet(q, [[-0.05, 0.15, 0.008], [0.03, 0.15, 0.008], [0.045, 0.165, 0.008], [-0.065, 0.165, 0.008]], RED); facet(q, [[-0.01, 0.168, 0.008], [0.03, 0.168, 0.008], [0.0, 0.205, 0.008]], RED); q.plate(0.02, 0.006, 0.004, 0.06, 0.175, 0.006, RED); facet(q, [[0.066, 0.168, 0.0085], [0.08, 0.178, 0.0085], [0.066, 0.188, 0.0085]], RED); }
  // les deux gardes retiennent la corde : l'un a planté ses talons, l'autre s'envole avec, et il rit, enfin
  const D = SHIP.deck, A: V3 = [-0.36, D + 0.01, SHIP.z + 0.24], G1: V3 = [-0.66, 0.2, 0.74], G2: V3 = [-0.53, 0.58, 0.4];
  { f.tube(A, G2, 0.006, P0.sennit, false, 4); f.tube(G2, G1, 0.006, P0.sennit, false, 4); f.tube(G1, [-0.74, 0.02, 0.9], 0.006, P0.sennit, false, 4); for (let k = 0; k < 7; k++) { const a = k * 0.9; f.tube([-0.77 + Math.cos(a) * 0.05, 0.016 + k * 0.002, 0.92 + Math.sin(a) * 0.04], [-0.77 + Math.cos(a + 0.9) * 0.05, 0.018 + k * 0.002, 0.92 + Math.sin(a + 0.9) * 0.04], 0.006, P0.sennit, false, 3); } }
  { const g = guard(f, -0.695, 0.008, 0.84, 2.8, { arms: 'free', mood: 'sweat', spear: false, wrap: 0x3a3a6a }); for (const s of [-1, 1]) limb(g, [s * 0.044, 0.125, 0.006], [s * 0.008, 0.135, 0.075], 0.014, 0.011, BROWN, 5); for (const s of [-1, 1]) stone(f, -0.665 + s * 0.045, 0, 0.765, 0.026, P0.basaltL, 9 + s); }
  { const draw = (q: Parts) => { const g0 = f.on(q, [0, 0, 0]), g = guard(g0, -0.565, 0.3, 0.43, 0.8, { arms: 'free', mood: 'laugh', spear: false, wrap: 0x3a3a6a, kick: true }); limb(g, [0.044, 0.125, 0.006], [0.036, 0.2, 0.0], 0.014, 0.011, BROWN, 5); limb(g, [-0.044, 0.125, 0.006], [-0.095, 0.17, 0.03], 0.014, 0.011, BROWN, 5); }; if (K.fan) K.fan(draw, f.w(G2[0], G2[1] + 0.05, G2[2]), [1, 0, 0], 0.1, 0.5, 0); else draw(p); }
  // les visiteurs arrivent, le billet à la main : trop tard. L'échelle de corde, celui qui y est monté quand même
  { const a: V3 = [0.36, D, SHIP.z + 0.26], n = 7; for (const s of [-1, 1]) f.tube([a[0] + s * 0.032, a[1], a[2]], [a[0] + s * 0.032, 0.27, a[2] + 0.04], 0.004, P0.sennit, false, 3); for (let k = 0; k < n; k++) f.tube([a[0] - 0.032, 0.3 + k * 0.062, a[2] + 0.038 - k * 0.005], [a[0] + 0.032, 0.3 + k * 0.062, a[2] + 0.038 - k * 0.005], 0.0045, P5.shell, false, 3); const g = folk(K, f, a[0], a[2] + 0.075, PI, 0xe86a4a, { y: 0.36, L: [-0.03, 0.54, 0.045], R: [0.055, 0.42, 0.0], hat: 'brim', step: 0.02 }); g.box(0.075, 0.05, 0.028, 0.06, 0.362, 0.0, 0x7a4a32); }
  const T = (g: Lean, h: V3) => { g.plate(0.03, 0.018, 0.002, h[0], h[1] + 0.012, h[2] + 0.004, 0xf2c030); };
  ([[0.12, 0.66, 2.9, 0x4a9a8a, 1], [0.36, 0.72, 2.7, 0x8a5aa0, 0], [0.55, 0.6, 2.8, 0xe0a030, 1], [0.7, 0.76, 2.6, 0xb84a6a, 0], [0.02, 0.86, 3.1, 0x3a6a9a, 0]] as [number, number, number, number, number][]).forEach(([x, z, r, c, bag], k) => { const h: V3 = [0.05, 0.19, 0.03], g = folk(K, f, x, z, r, c, { long: k % 2 === 1, R: h, L: [-0.044, 0.07, 0.01], work: k === 0 || k === 3 ? { s: 1, amp: 0.35, freq: 1.1, axis: [0, 0, 1], tool: T } : undefined }); if (k !== 0 && k !== 3) T(g, h); if (bag) { g.box(0.024, 0.06, 0.075, -0.052, 0.004, 0.0, [0xc8503a, 0, 0x3a6a5a][k] || 0x3a6a5a); } });
  kid(K, f, 0.24, 0.82, 2.8, 0xd8503a, { L: [-0.05, 0.19, 0.0], R: [0.05, 0.19, 0.0] }); { const g = up(f, TH); folk(K, g, 0.52, 0.29, 0.2, 0x7a8a5a, { sit: true, y: 0.004, L: [-0.012, 0.1, 0.05], R: [0.012, 0.1, 0.05] }); g.box(0.07, 0.05, 0.03, 0.62, 0, 0.29, 0x7a4a32); }
  // la borne aux billets, son œil allumé, sa file de tickets
  { const g = f.sub(0.84, 0.84, -0.5); g.wall(0.045, 0.06, 0.15, 8, 0, 0, 0, P5.shell); g.add(new THREE.OctahedronGeometry(0.05, 1).scale(1, 0.6, 1), 0, 0.15, 0, P5.shell); g.plate(0.05, 0.035, 0.004, 0, 0.09, 0.052, P5.neon, 'neon'); for (let k = 0; k < 4; k++) facet(g, [[-0.014, 0.075 - k * 0.018, 0.056 + k * 0.008], [0.014, 0.075 - k * 0.018, 0.056 + k * 0.008], [0.014, 0.06 - k * 0.018, 0.063 + k * 0.008], [-0.014, 0.06 - k * 0.018, 0.063 + k * 0.008]], k % 2 ? 0xf2c030 : WHITE, true); }
  // à bord : le chef à la barre, tranquille ; la cuisinière étend le linge à l'arrière et salue ; le groupe du guide, ravi, fait le tour du monde
  { const g = up(f.sub(0, SHIP.z), D); g.tube([0.52, 0.14, 0.02], [0.8, -0.1, 0.0], 0.008, P5.shellD, false, 4); g.add(new THREE.BoxGeometry(0.1, 0.012, 0.05).rotateZ(-0.7), 0.83, -0.13, 0, P5.shellD); cook(S, g, -0.42, 0.13, 0.5, { L: [-0.05, 0.19, 0.02], R: [0.03, 0.1, 0.04] }); chief(S, g, 0.44, 0.1, 0.7, { R: [0.04, 0.13, 0.03] }); for (const [x, c, r] of [[-0.22, 0xd8503a, 0.2], [-0.12, 0x4a8a5a, -0.2], [0.17, 0xe0a030, 0.3]] as [number, number, number][]) kid(S, g, x, 0.2, r, c, { L: [-0.05, 0.19, 0], R: [0.05, 0.17, 0.02] }); }
  { const g = up(f.sub(0, SHIP.z), D), a: V3 = [-0.5, 0.2, 0.2], P = f.w(-0.66, D + 0.19, SHIP.z + 0.2); g.wall(0.006, 0.008, 0.21, 4, -0.5, 0, 0.2, P5.shellD); g.wall(0.006, 0.008, 0.14, 4, -0.82, 0.06, 0.2, P5.shellD); g.tube(a, [-0.82, 0.195, 0.2], 0.0028, WHITE, false, 3); const q = K.sway(P, [1, 0, 0], 0.22, 0.9), h = up(f.on(q, P).sub(0, SHIP.z), D); for (const [x, c, l, w] of [[-0.56, 0xe08a2a, 0.12, 0.035], [-0.645, WHITE, 0.08, 0.035], [-0.73, RED, 0.1, 0.03], [-0.79, GOLD, 0.05, 0.018]] as number[][]) facet(h, [[x - w, 0.197, 0.2], [x + w, 0.197, 0.2], [x + w * 1.15, 0.197 - l, 0.206], [x - w * 1.15, 0.197 - l, 0.206]], c, true); }
  // les proues sculptées ; sous les coques, la lance et la sandale que le garde qui vole a laissées ; la grand-mère qui tricote en attendant le retour
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = e * 0.85, y = SHIP.y + 0.255, z = SHIP.z + s * 0.2; f.box(0.03, 0.075, 0.03, x, y, z, RED, false, -e * 0.3); f.add(new THREE.OctahedronGeometry(0.017), x + e * 0.026, y + 0.088, z, GOLD); }
  f.tube([-0.86, 0.012, 0.4], [-0.58, 0.012, 0.54], 0.007, P1.carvedD, false, 4); f.add(new THREE.ConeGeometry(0.017, 0.07, 4).rotateX(PI / 2), -0.55, 0.014, 0.555, P0.basaltL, false, 0, 0, 1.1); f.box(0.03, 0.01, 0.055, -0.5, 0.012, 0.48, dark(BROWN, 0.7), false, 0, 0.6);
  { const g = up(f, TH); g.box(0.09, 0.03, 0.05, 0.76, 0, 0.285, P5.shell); elder(K, g, 0.76, 0.285, 0.2, 0x5a8a7a, { bun: true, sit: true, y: 0.03, L: [-0.014, 0.09, 0.055], R: [0.014, 0.09, 0.055], work: { s: 1, amp: 0.2, freq: 2.2 } }); facet(g, [[0.735, 0.085, 0.345], [0.785, 0.085, 0.335], [0.8, 0.004, 0.385], [0.745, 0.004, 0.395]], 0xd8503a, true); g.add(new THREE.OctahedronGeometry(0.022), 0.84, 0.02, 0.32, 0xd8503a); }
  // les sternes l'accompagnent, un lampadaire de nacre de chaque côté
  tern(f, 0.62, 1.32, 0.28, 0.6, true, 1.1); tern(f, -0.2, 1.46, 0.3, 0.2, true, 0.9); tern(f, 0.95, 1.05, 0.1, 1.0, true, 0.9); lamp5(f, -0.93, 0.5, 0.32); lamp5(f, 0.93, 0.46, 0.32);
  cocotier(f, 0.81, -0.81, 0.5, seed + v, { lean: 0.02, crown: 0.16 }); cocotier(f, -0.81, -0.81, 0.44, seed + 7 + v, { lean: 0.02, crown: 0.16 });
  if (!K.far) return;
  const h = new Lean(K.far()); h.shell('bfdrl', 1.9, 0.01, 0.57, 0, 0, 0.685, P5.shellD); tiers(h, seed, { far: true }); flyingHouse(h, straw, sail, true); for (const s of [-1, 1]) redPost(h, s * 0.235, 0.46, 0.47, true); h.shell('bfdrl', 0.62, 0.002, 0.42, 0, TOP + 0.004, CZ - 0.05, WHITE); for (const x of [-0.42, 0.42]) h.add(new THREE.CircleGeometry(0.1, 6).rotateX(-PI / 2).scale(1, 1, 2.6), x, SHIP.y - 0.05, SHIP.z, P5.neon, 'neon');
  h.tube(A, G1, 0.008, P0.sennit, false, 3); dot(h, -0.69, 0, 0.83, RED, 0.22, GOLD); dot(h, -0.565, 0.32, 0.43, RED, 0.22, GOLD); for (const [x, z, c] of [[0.12, 0.66, 0x4a9a8a], [0.36, 0.72, 0x8a5aa0], [0.55, 0.6, 0xe0a030], [0.7, 0.76, 0xb84a6a], [0.02, 0.86, 0x3a6a9a]]) dot(h, x, 0, z, c); dot(h, 0.36, 0.36, 0.13, 0xe86a4a);
  cocotier(h, 0.81, -0.81, 0.5, seed + v, { lean: 0.02, crown: 0.16, far: true }); cocotier(h, -0.81, -0.81, 0.44, seed + 7 + v, { lean: 0.02, crown: 0.16, far: true });
}

export const MODELS: MahinaMaquettes = { landmark: { size: 2, ages: { 2: tickle, 3: kingsLight, 4: underGlass, 5: goneSailing } } };
