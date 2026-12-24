import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { discWater, fallWater, rectWater } from '../../../buildingWater';
import { P0, P1, P2, P3, cloth, dark } from '../kit';
import { basket, cocoLamp, cocotier, fern, gourd, hen, nuts, palmRoof, pig, soil, soup, stone, tapaBand, tinRoof, torch, up } from '../pieces';
import { gasLamp, kid } from './frontForge';
import { post } from './workshop';

/**
 * Les champs des Mahina (1 × 1) façon maquette (lot 13b, 24 déc. 2026), âges 0 à 3. Un village en a des dizaines : le champ passe
 * d'abord, il se lit de loin à son dessin et à ses couleurs. La petite scène change avec la teinte (`v`), et aucune ne se répète
 * d'un champ au suivant. Plafond : 4 000 triangles de près, 250 de loin
 * - Les Premiers Rivages, les ignames : les rangs montent, de la butte nue à la haute quille de feuillage.
 * - Le Temps des Marae, les taros : des bassins en damier, chacun à son moment, l'eau qui arrive par un tronc creusé.
 * - Les Grands Voyages, les terrasses : un escalier de cultures en courbes, une couleur par marche, l'eau qui descend.
 * - La Vapeur, la coprah : les demi-noix blanches et brunes sèchent en frise de tapa, le toit de tôle roule sur ses rails.
 */
const PI = Math.PI, COPRA_IN = 0xf6f0e2, SHELL = 0x5a3a22;

// ---------- Les plantes : des feuilles rangées par couleur, une seule soupe par teinte ----------

export class Leaves {
  private by = new Map<number, number[]>();
  /** Polygone convexe, vu du côté où ses points tournent à l'envers des aiguilles */
  poly(c: number, ...p: V3[]) { const q = this.by.get(c) ?? []; this.by.set(c, q); for (let i = 1; i + 1 < p.length; i++) q.push(...p[0], ...p[i], ...p[i + 1]); }
  /** Feuille en losange : part de `b` dans la direction `a` (dans le plan x-z), longue de `l`, large de `w`, retombe de `drop`, bombée de `lift`. 2 triangles */
  leaf(c: number, b: V3, a: number, l: number, w: number, drop: number, lift = 0) {
    const u = Math.cos(a), v = Math.sin(a), m: V3 = [b[0] + u * l * 0.45, b[1] - drop * 0.35 + lift, b[2] + v * l * 0.45], h = w / 2;
    this.poly(c, b, [m[0] - v * h, m[1], m[2] + u * h], [b[0] + u * l, b[1] - drop, b[2] + v * l], [m[0] + v * h, m[1], m[2] - u * h]);
  }
  /** Tige à trois pans, de `a` à `b`. 6 triangles */
  stem(c: number, a: V3, b: V3, r: number) { const p = (o: V3, k: number): V3 => [o[0] + Math.cos(k * 2.094) * r, o[1], o[2] - Math.sin(k * 2.094) * r]; for (let k = 0; k < 3; k++) this.poly(c, p(a, k), p(a, k + 1), p(b, k + 1), p(b, k)); }
  /** Butte de terre à `n` pans */
  mound(c: number, x: number, y: number, z: number, r: number, h: number, n = 6) { for (let k = 0; k < n; k++) { const a = -(k / n) * PI * 2, b = -((k + 1) / n) * PI * 2; this.poly(k % 2 ? c : dark(c, 0.92), [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x, y + h, z]); } }
  flush(f: Lean) { for (const [c, q] of this.by) soup(f, q, 0, 0, 0, c); }
}
/** Un taro : `n` grandes feuilles en cœur au bout de leur tige rouge. 4 triangles par feuille */
function taro(L: Leaves, x: number, y: number, z: number, h: number, n: number, seed: number, c: number, c2: number, stalk = 0x9a5a52) {
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + H(k, seed) * 1.4, r = h * 0.42, e = h * (0.8 + H(k, seed + 1) * 0.35), s = h * 0.95, u = Math.cos(a), v = Math.sin(a), T: V3 = [x + u * r, y + e, z + v * r]; L.poly(stalk, [x - v * 0.004, y, z + u * 0.004], [x + v * 0.004, y, z - u * 0.004], T); L.poly(stalk, [x + v * 0.004, y, z - u * 0.004], [x - v * 0.004, y, z + u * 0.004], T); L.leaf(k % 2 ? c2 : c, [T[0] - u * s * 0.28, T[1] + s * 0.04, T[2] - v * s * 0.28], a, s, s * 0.72, s * 0.34, s * 0.06); }
}
/** Une touffe au ras du sol : `n` feuilles en rosette */
function tuft(L: Leaves, x: number, y: number, z: number, l: number, n: number, seed: number, c: number, c2: number, rise = 0.5) { for (let k = 0; k < n; k++) L.leaf(k % 2 ? c2 : c, [x, y + 0.006, z], (k / n) * PI * 2 + H(k, seed) * 0.9, l * (0.8 + H(k, seed + 3) * 0.4), l * 0.42, -l * rise * 0.3, l * rise); }

// ---------- Les Premiers Rivages : les ignames ----------

/** Une igname sur sa perche : des rangs de feuilles qui se recouvrent, en quille. `h` : sa hauteur */
function quill(L: Leaves, x: number, z: number, h: number, seed: number, c: number, c2: number) {
  L.stem(P0.bamboo, [x, 0.02, z], [x + 0.006, h + 0.05, z], 0.005); const n = Math.max(3, Math.round(h / 0.036));
  for (let j = 0; j < n; j++) { const t = j / (n - 0.4), R = 0.034 + 0.036 * Math.sin(PI * (0.18 + t * 0.78)) * Math.min(1, h * 6), y = 0.05 + t * (h - 0.02); for (let k = 0; k < 5; k++) L.leaf((j + k) % 3 ? c : c2, [x + 0.003, y + 0.022, z], k * 1.2566 + j * 0.63 + H(k + j * 5, seed) * 0.4, R, 0.052, 0.034, 0.006); }
}
const RIDGE = [0.3, 0.15, -0.01, -0.18, -0.35];

function yams(p: Parts, K: ModelKit, v: number) {
  const g = new Lean(p), L = new Leaves(), earth = [0x7e5a3c, 0x6e5038, 0x8a6442][v], c = [0x5f9a3e, 0x4f8a3e, 0x74a23c][v], c2 = [0x86b84e, 0x74a848, 0xa0be50][v];
  soil(g, [[-0.1, -0.08, 0.4], [-0.16, 0.12, 0.34], [0.16, -0.16, 0.32]], dark(earth, 0.92), 1341 + v); soil(up(g, 0.004), [[0.08, 0.4, 0.13], [-0.24, 0.41, 0.12], [0.38, 0.12, 0.11], [0.38, 0.32, 0.12]], 0xc4a67c, 1351 + v);
  // cinq rangs, cinq moments : la butte nue, la première pousse, la perche, puis les quilles
  RIDGE.forEach((z, j) => { for (let i = 0; i < 5; i++) { const x = -0.41 + i * 0.158 + (j % 2) * 0.03, s = i + j * 7 + v, h = [0, 0, 0.12, 0.23, 0.33][j] * (0.88 + H(s, 5) * 0.24); L.mound(earth, x, 0, z, 0.068, j ? 0.045 : 0.055); if (j === 1) tuft(L, x, 0.036, z, 0.045, 4, s, c2, c, 0.7); if (h) quill(L, x, z, h, s, c, c2); } });
  // l'abri de palmes au bout des rangs, les ignames rangées par taille sur sa claie
  { const S = g.sub(0.36, -0.3, -0.12); for (const a of [-1, 1]) for (const b of [-1, 1]) L.stem(P0.postD, S.w(a * 0.075, 0, b * 0.07), S.w(a * 0.075, 0.19, b * 0.07), 0.008); palmRoof(S, 0, 0.17, 0, 0.07, 0.11, 0.12, { rows: 3, segs: 4, ry: PI / 2, c: [P0.thatch, P0.thatchL, dark(P0.thatch, 0.9)][v] }); S.box(0.15, 0.01, 0.13, 0, 0.055, 0, P0.bamboo); for (let k = 0; k < 5; k++) yam(S, -0.055 + k * 0.027, 0.075, 0, 0.03 + k * 0.007, 0.011, PI / 2, k % 2 ? 0x8a5a3a : 0x9c6a44); cocoLamp(S, 0.0, 0.1, 0.085, 0.07); }
  // la petite scène, une par teinte
  if (v === 0) { // une igname si longue qu'il faut être deux
    yam(g, -0.14, 0.19, 0.418, 0.18, 0.024, 0.09, 0x7e5a40); yam(g, 0.12, 0.194, 0.418, 0.19, 0.027, -0.08, 0x86624a); for (let k = 0; k < 9; k++) L.leaf(0xb88a5c, [-0.27 + k * 0.063, 0.19, 0.415 + (k % 2 ? 0.02 : -0.02)], k % 2 ? 1.6 : -1.6, 0.022, 0.006, 0.014);
    for (const [x, k] of [[-0.2, 0], [0.17, 2]]) folk(K, g, x, 0.415, PI / 2, cloth(0, k), { step: 0.035, L: [-0.028, 0.19, 0.015], R: [0.028, 0.19, 0.015] });
  } else if (v === 1) { // la jardinière au bâton à fouir, le petit à califourchon sur la butte
    folk(K, g, 0.0, 0.42, PI - 0.3, cloth(0, 1), { long: true, L: [-0.02, 0.13, 0.05], R: [0.02, 0.1, 0.05], work: { s: 1, amp: 0.22, freq: 1.5, tool: (h, w) => h.tube([w[0], w[1] + 0.07, w[2]], [w[0], 0.0, w[2] + 0.03], 0.005, P0.post, false, 4) } }); kid(K, g, -0.24, 0.42, 0.7, cloth(0, 3), { L: [-0.05, 0.13, 0.02], R: [0.05, 0.13, 0.02] }); basket(g, 0.13, 0, 0.42, 0.032, 0x8a5a3a);
  } else { // on noue la plus haute, debout sur une bille de bois ; la truie noire attend que ça tombe
    g.wall(0.04, 0.042, 0.075, 7, 0.38, 0, 0.02, 0x8a7458); g.add(new THREE.CircleGeometry(0.04, 7).rotateX(-PI / 2), 0.38, 0.075, 0.02, 0xd8b88a); folk(K, g, 0.375, 0.02, -PI / 2 - 0.5, cloth(0, 2), { y: 0.075, L: [-0.025, 0.22, 0.05], R: [0.025, 0.2, 0.06] }); pig(g, 0.12, 0, 0.42, 2.7, 0x3a302c, 1); folk(K, g, -0.24, 0.42, 1.2, cloth(0, 0), { step: 0.03, L: [-0.03, 0.09, 0.06], R: [0.03, 0.09, 0.06] }); basket(g, -0.18, 0.075, 0.44, 0.03, 0x9c6a44);
  }
  hen(g, 0.4, 0.2, 2.4, 0xa8603a); torch(g, 0.45, 0, 0.4, 0.2); gourd(g, 0.3, 0, 0.4, 0.9); gourd(g, 0.34, 0, 0.43, 0.7, 0xc89048); fern(g, -0.46, 0.44, 0.05, 3); fern(g, 0.46, -0.44, 0.05, 5); L.flush(g);
  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[-0.06, -0.03, 0.37]], dark(earth, 0.92), 1341); RIDGE.forEach((z, j) => { if (j < 2) Q.shell('b', 0.74, 0.03, 0.08, -0.08, 0, z, earth); else for (let i = 0; i < 5; i++) Q.cone(0.06, [0.17, 0.28, 0.38][j - 2], 4, -0.41 + i * 0.158 + (j % 2) * 0.03, 0, z, i % 2 ? c : c2); });
  palmRoof(Q, 0.36, 0.17, -0.3, 0.07, 0.11, 0.12, { ry: PI / 2, far: true }); if (!v) Q.box(0.58, 0.04, 0.04, -0.02, 0.17, 0.415, 0x8a5a3a); for (const x of [-0.2, 0.17]) Q.shell('b', 0.05, 0.17, 0.04, x, 0, 0.415, cloth(0, 1));
}
/** Igname, manioc ou patate : un fuseau couché, de demi-longueur `l`, tourné de `ry` */
function yam(f: Lean, x: number, y: number, z: number, l: number, r: number, ry: number, c: number) { f.add(new THREE.SphereGeometry(1, 6, 5).rotateZ(PI / 2).scale(l, r, r), x, y, z, c, false, 0, 0, ry); }

// ---------- Le Temps des Marae : les taros ----------

/** Les bassins : les coupes de chaque rang en x, et ce qu'on y voit (0 : l'eau nue, 1 : repiqué, 2 : à mi-hauteur, 3 : haut) */
const ZS = [-0.47, -0.2, 0.07, 0.34], XS = [[-0.47, -0.14, 0.13, 0.47], [-0.47, -0.2, 0.17, 0.47], [-0.47, -0.12, 0.2, 0.47]], STAGE = [[3, 0, 3], [1, 3, 0], [2, 1, 2]];

/** Une diguette de terre en talus, d'un point à l'autre, son dessus d'herbe. 10 triangles */
function bund(L: Leaves, x0: number, z0: number, x1: number, z1: number, c: number, top: number) {
  const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l, p = (e: number, s: number, y: number): V3 => { const w = y ? 0.017 : 0.034; return [(e ? x1 : x0) + nx * s * w, y, (e ? z1 : z0) + nz * s * w]; }, h = 0.046;
  L.poly(top, p(0, 1, h), p(1, 1, h), p(1, -1, h), p(0, -1, h)); L.poly(c, p(0, 1, 0), p(1, 1, 0), p(1, 1, h), p(0, 1, h)); L.poly(dark(c, 0.9), p(1, -1, 0), p(0, -1, 0), p(0, -1, h), p(1, -1, h)); L.poly(c, p(1, 1, 0), p(1, -1, 0), p(1, -1, h), p(1, 1, h)); L.poly(dark(c, 0.9), p(0, -1, 0), p(0, 1, 0), p(0, 1, h), p(0, -1, h));
}

function taros(p: Parts, K: ModelKit, v: number) {
  const g = new Lean(p), L = new Leaves(), bank = [0x8a7450, 0x7c6a4a, 0x96805a][v], c = [0x3f8a44, 0x4f8a3e, 0x3a7e4c][v], c2 = [0x6cae54, 0x86b04c, 0x62a864][v], dye = [0x6a4a6e, 0x5a4468, 0x7a4a62][v], sod = [0x86a04a, 0x7a9444, 0x94a854][v], turn = (i: number, j: number) => STAGE[(j + v) % 3][i];
  g.shell('b', 0.97, 0.014, 0.84, 0, 0, -0.065, 0x4c4034);
  // les diguettes : elles ne s'alignent pas d'un rang à l'autre
  for (let j = 0; j < 4; j++) bund(L, -0.49, ZS[j], 0.49, ZS[j], bank, sod); XS.forEach((q, j) => q.forEach((x) => bund(L, x, ZS[j] + 0.012, x, ZS[j + 1] - 0.012, dark(bank, 0.94), sod)));
  for (let k = 0; k < 16; k++) { const j = k % 4, x = -0.47 + H(k, 41 + v) * 0.94; tuft(L, x, 0.03, ZS[j] + (H(k, 47) - 0.5) * 0.04, 0.026, 3, k, sod, dark(sod, 1.15), 0.9); }
  for (let k = 0; k < 13; k++) { const j = k % 4; stone(g, -0.46 + H(k, 31 + v) * 0.92, 0.022, ZS[j] + (H(k, 37) - 0.5) * 0.03, 0.017, k % 3 ? P0.basaltL : P0.basalt, k); }
  // l'eau de chaque bassin et ses taros, du repiqué au plus haut ; un bassin de taros violets
  XS.forEach((q, j) => { for (let i = 0; i < 3; i++) { const w = q[i + 1] - q[i] - 0.04, d = 0.226, x = (q[i] + q[i + 1]) / 2, z = (ZS[j] + ZS[j + 1]) / 2, s = turn(i, j), vio = s === 3 && i === 1; g.p.water(rectWater(w, d, 0.06), g.X(x, z), g.base + 0.026, g.Z(x, z), 0x6f9aac, g.ry); if (!s) continue;
    const nx = Math.round(w / [0, 0.066, 0.086, 0.1][s]), nz = s === 1 ? 3 : 2; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const X = x - w / 2 + ((a + 0.5) * w) / nx + (b % 2 ? 0.012 : -0.012), Z = z - d / 2 + ((b + 0.5) * d) / nz, e = a + b * 7 + i * 31 + j * 57; if (s === 1) tuft(L, X, 0.024, Z, 0.032, 3, e, c2, c2, 1.1); else taro(L, X, 0.022, Z, s === 3 ? 0.115 : 0.078, s === 3 ? 5 : 4, e, vio ? dye : c, vio ? dark(dye, 1.3) : c2); } } });
  // l'eau arrive de la montagne par un tronc creusé, tombe sur ses pierres, passe d'un bassin à l'autre
  { const T = g.sub(-0.4, -0.4, 0); for (const [x, h] of [[-0.05, 0.15], [0.05, 0.13]]) { T.tube([x, 0.02, -0.045], [x, h + 0.03, 0.015], 0.007, P0.postD, false, 4); T.tube([x, 0.02, 0.045], [x, h + 0.03, -0.015], 0.007, P0.postD, false, 4); } T.box(0.24, 0.012, 0.052, -0.0, 0.142, 0, P0.post, false, -0.12); for (const s of [-1, 1]) T.box(0.24, 0.028, 0.01, -0.0, 0.15, s * 0.026, dark(P0.post, 0.86), false, -0.12); T.p.water(rectWater(0.23, 0.04), T.X(0, 0), T.base + 0.166, T.Z(0, 0), 0x86b0c0, T.ry, -0.12); T.p.water(fallWater(new THREE.PlaneGeometry(0.042, 0.125).rotateY(PI / 2), 0.0625, -0.0625), T.X(0.123, 0), T.base + 0.09, T.Z(0.123, 0), 0xb8d4dc, T.ry); for (const [x, z, r] of [[0.15, 0.03, 0.026], [0.16, -0.03, 0.022], [0.11, 0.045, 0.018]]) stone(g, -0.4 + x, 0.012, -0.4 + z, r, P0.basaltL, x * 90); }
  for (const [x, z] of [[0.05, -0.2], [-0.3, 0.07], [0.32, -0.2], [0.05, 0.07], [0.32, 0.34]]) { g.shell('b', 0.045, 0.004, 0.05, x, 0.0445, z, 0x86b0c0); stone(g, x + 0.034, 0.03, z, 0.014, P0.basalt, x * 50); }
  // le chemin de devant, la butte de paille, la lisière
  soil(up(g, 0.005), [[-0.2, 0.42, 0.12], [0.16, 0.43, 0.12]], 0xb89a6c, 1361 + v); torch(g, -0.45, 0, 0.43, 0.2); fern(g, 0.45, 0.44, 0.05, 7); gourd(g, 0.38, 0, 0.42, 0.9);
  // la petite scène, une par teinte
  const wade = (x: number, z: number, ry: number, k: number, up2 = false) => folk(K, g, x, z, ry, cloth(1, k), { y: 0.0, L: [-0.03, up2 ? 0.1 : 0.07, 0.07], R: [0.03, 0.09, 0.07], work: up2 ? { s: 1, amp: 0.35, freq: 1.3 } : undefined });
  if (v === 0) { wade(0.0, -0.32, 0.6, 1, true); const h = kid(K, g, 0.0, 0.42, 1.3, cloth(1, 0), { L: [-0.012, 0.15, 0.04], R: [0.012, 0.13, 0.04], step: 0.03 }); h.tube([0, 0.11, 0.045], [0.0, 0.215, 0.03], 0.0035, 0x9a5a52, false, 3); const N = new Leaves(); N.leaf(c2, [0, 0.21, -0.1], PI / 2, 0.24, 0.17, 0.02, 0.03); N.flush(h); hen(g, -0.14, 0.43, 1.4, 0xe8dcc8); hen(g, -0.21, 0.42, 1.5, 0xa8603a); }
  else if (v === 1) { wade(0.3, -0.07, -0.8, 3, true); folk(K, g, -0.08, 0.42, PI / 2, cloth(1, 2), { step: 0.04, L: [-0.05, 0.17, 0.0], R: [0.03, 0.17, 0.02] }); g.tube([-0.24, 0.175, 0.42], [0.08, 0.175, 0.42], 0.0055, P0.bamboo, false, 4); for (const x of [-0.22, 0.06]) { g.tube([x, 0.175, 0.42], [x, 0.1, 0.42], 0.002, P0.sennit, false, 3); basket(g, x, 0.055, 0.42, 0.034, 0x7a5a4a); tuft(L, x, 0.09, 0.42, 0.045, 4, 3, c, c2, 0.9); } }
  else { wade(-0.3, 0.2, 0.9, 0, true); folk(K, g, 0.02, 0.42, PI, cloth(1, 4), { sit: true, y: 0.02, L: [-0.05, 0.1, 0.04], R: [0.05, 0.1, 0.04] }); { const D = g.sub(0.16, 0.43, 2.4); D.shell('b', 0.075, 0.034, 0.034, 0, 0.03, 0, 0xc8a070); D.box(0.034, 0.032, 0.03, 0.046, 0.052, 0, 0xc8a070); for (const s of [-1, 1]) for (const t of [-0.028, 0.028]) D.shell('tb', 0.01, 0.032, 0.01, t, 0, s * 0.011, 0xc8a070); D.tube([-0.036, 0.055, 0], [-0.064, 0.085, 0], 0.005, 0xc8a070, false, 3); } }
  L.flush(g);
  if (!K.far) return;
  const Q = new Lean(K.far()); Q.shell('b', 0.98, 0.035, 0.86, 0, 0, -0.065, sod); XS.forEach((q, j) => { for (let i = 0; i < 3; i++) { const w = q[i + 1] - q[i] - 0.04, x = (q[i] + q[i + 1]) / 2, z = (ZS[j] + ZS[j + 1]) / 2, s = turn(i, j); if (s < 2) Q.shell('bfdrl', w, 0.003, 0.226, x, 0.036, z, s ? 0x86a87c : 0x6f9aac); else Q.shell('b', w - 0.01, s === 3 ? 0.11 : 0.06, 0.21, x, 0.02, z, s === 3 && i === 1 ? dye : s === 3 ? c : c2); } }); Q.box(0.24, 0.035, 0.05, -0.4, 0.142, -0.4, P0.post); post(Q, 0, 0.42, cloth(1, 0));
}

// ---------- Les Grands Voyages : les terrasses ----------

/** Le coin d'où montent les terrasses, leur bord (du bas vers le haut) et leur hauteur */
const CX = -0.475, CZ = -0.475, RIM = [0.88, 0.71, 0.54, 0.37, 0.2], TOP = [0.055, 0.125, 0.205, 0.295, 0.395], FLOW = 0.62, STAIR = 1.08;
const pol = (r: number, a: number, y: number): V3 => [CX + Math.cos(a) * r, y, CZ + Math.sin(a) * r];

const CUT = [0x7a746a, 0x6a6660, 0x857d6e, 0x716a5c];
/** L'escalier de terre : le dessus de chaque marche, son mur de pierres, les deux coupes du fond et de la gauche */
function steps(L: Leaves, tops: number[], wall: number[], n: number, rows: number, seed: number) {
  RIM.forEach((R, k) => { const y = TOP[k], y0 = k ? TOP[k - 1] : 0, r = RIM[k + 1] ?? 0, m = Math.max(3, Math.round(n * (0.4 + R * 0.7)));
    for (let i = 0; i < m; i++) { const a = (i / m) * PI / 2, b = ((i + 1) / m) * PI / 2; if (r) L.poly(tops[k], pol(r, a, y), pol(r, b, y), pol(R, b, y), pol(R, a, y)); else L.poly(tops[k], pol(0, 0, y), pol(R, b, y), pol(R, a, y)); for (let q = 0; q < rows; q++) { const u = y0 + ((y - y0) * q) / rows, w = y0 + ((y - y0) * (q + 1)) / rows, o = rows > 1 && q % 2 ? 0.5 / m * PI / 2 : 0, A = Math.min(PI / 2, a + o), B = Math.min(PI / 2, b + o); L.poly(wall[Math.floor(H(i + q * 17, seed + k) * wall.length)], pol(R, A, u), pol(R, A, w), pol(R, B, w), pol(R, B, u)); if (o && !i) L.poly(wall[0], pol(R, 0, u), pol(R, 0, w), pol(R, o, w), pol(R, o, u)); } }
    // les deux coupes, bâties en pierres sèches plus claires : elles se voient de la rue d'en face
    const hs = rows > 1 ? Math.max(1, Math.round(y / 0.066)) : 1, bs = rows > 1 ? 2 : 1;
    for (let q = 0; q < hs; q++) { const u = (y * q) / hs, w = (y * (q + 1)) / hs; for (let e = 0; e < bs + (q % 2 && bs > 1 ? 1 : 0); e++) { const o = q % 2 && bs > 1 ? 0.5 : 0, t0 = Math.max(0, (e - o) / bs), t1 = Math.min(1, (e + 1 - o) / bs), A = r + (R - r) * t0, B = r + (R - r) * t1, c = (n1: number) => CUT[Math.floor(H(n1 + e * 5 + q * 11 + k * 23, seed + 4) * CUT.length)]; L.poly(c(0), pol(A, 0, u), pol(A, 0, w), pol(B, 0, w), pol(B, 0, u)); L.poly(c(3), pol(B, PI / 2, u), pol(B, PI / 2, w), pol(A, PI / 2, w), pol(A, PI / 2, u)); } }
    if (rows > 1) for (let e = 0; e < 3; e++) { const m1 = r + (R - r) * (0.2 + e * 0.3), g2 = e % 2 ? 0x5e8f3e : 0x74a044; for (const a of [0, PI / 2]) { const b = pol(m1, a, y + 0.004), d = a ? PI : -PI / 2; for (let j = 0; j < 2; j++) L.leaf(g2, [b[0], b[1] - j * 0.03, b[2]], d + (H(e + j, k + a) - 0.5) * 1.2, 0.03, 0.036, 0.05, 0.006); } }
  });
}
/** Les places d'un rang de cultures sur une marche, hors du ruisseau et de l'escalier */
function along(r: number, gap: number, put: (x: number, z: number, i: number, a: number) => void) { const n = Math.round((r * (PI / 2 - 0.1)) / gap); for (let i = 0; i <= n; i++) { const a = 0.05 + (i / n) * (PI / 2 - 0.1); if (Math.abs(a - FLOW) * r < 0.044 || Math.abs(a - STAIR) * r < 0.046) continue; const [x, , z] = pol(r, a, 0); put(x, z, i, a); } }

function terraces(p: Parts, K: ModelKit, v: number) {
  const g = new Lean(p), L = new Leaves(), earth = [0x86643f, 0x7a5a3c, 0x927048][v], stones = [P0.basalt, P0.basaltL, 0x7a746a, 0x5a5650], gold = [0xe0b03a, 0xd8a83a, 0xe8bc4e][v], vio = [0x7e4a7c, 0x8a4a6c, 0x6e4a86][v];
  steps(L, [earth, 0x5c6a5a, dark(earth, 0.9), earth, 0x6a8a48], stones, 14, 2, 1371 + v); soil(g, [[0.28, 0.28, 0.2], [0.36, 0.0, 0.12], [0.0, 0.36, 0.13]], 0xb8986a, 1381 + v);
  // une couleur par marche : le curcuma doré, le taro vert dans l'eau, la patate douce violette, la canne à sucre, les cordylines rouges
  for (const r of [0.76, 0.83]) along(r, 0.078, (x, z, i) => tuft(L, x, TOP[0], z, 0.056, 5, i + r * 90, gold, dark(gold, 1.12), 0.9));
  along(0.625, 0.088, (x, z, i) => taro(L, x, TOP[1], z, 0.09, 5, i, 0x3f8a44, 0x66a850));
  for (const r of [0.41, 0.49]) along(r, 0.07, (x, z, i) => { L.mound(0x6e4e36, x, TOP[2], z, 0.032, 0.018, 4); tuft(L, x, TOP[2] + 0.012, z, 0.042, 4, i + r * 70, vio, dark(vio, 1.25), 0.5); });
  for (const r of [0.25, 0.32]) along(r, 0.058, (x, z, i) => { const h = 0.15 + H(i, 9 + r * 50) * 0.05, y = TOP[3]; L.stem(i % 2 ? 0xc0a848 : 0xa8b04c, [x, y, z], [x + (H(i, 3) - 0.5) * 0.02, y + h, z], 0.007); for (let k = 0; k < 4; k++) L.leaf(k % 2 ? 0xa8c84e : 0x8ab446, [x, y + h * (0.72 + k * 0.09), z], k * 1.75 + i, 0.075, 0.016, 0.03, 0.03); });
  for (const [r, a] of [[0.15, 0.12], [0.16, 1.45], [0.05, 0.8]]) { const [x, , z] = pol(r, a, 0), y = TOP[4]; L.stem(0x7a5a3a, [x, y, z], [x, y + 0.07, z], 0.006); for (let j = 0; j < 2; j++) for (let k = 0; k < 5; k++) L.leaf(k % 2 ? 0xb8343c : 0xd05048, [x, y + 0.05 + j * 0.03, z], k * 1.2566 + j * 0.6, 0.06, 0.022, 0.012 - j * 0.02, 0.022); }
  // la source en haut, le ruisseau qui traverse chaque marche et tombe à la suivante, la mare du bas
  { const [x, , z] = pol(0.115, FLOW + 0.1, 0); g.p.water(discWater(0.052, 9), g.X(x, z), g.base + TOP[4] + 0.006, g.Z(x, z), 0x7fb0c4, g.ry); for (let k = 0; k < 7; k++) stone(g, x + Math.cos(k * 0.9 + 1.6) * 0.058, TOP[4] - 0.004, z + Math.sin(k * 0.9 + 1.6) * 0.058, 0.016, k % 2 ? P0.basalt : P0.basaltL, k);
    RIM.forEach((R, k) => { const r = RIM[k + 1] ?? 0.12, y = TOP[k], m = (R + r) / 2, y0 = k ? TOP[k - 1] : 0, [a, , b] = pol(m, FLOW, 0), [u, , w] = pol(R + 0.006, FLOW, 0); g.p.water(rectWater(R - r + 0.012, 0.046, 0.02), g.X(a, b), g.base + y + 0.004, g.Z(a, b), 0x7fb0c4, g.ry - FLOW); g.p.water(fallWater(new THREE.PlaneGeometry(0.046, y - y0), (y - y0) / 2, -(y - y0) / 2), g.X(u, w), g.base + (y + y0) / 2 + 0.003, g.Z(u, w), 0xc4dce2, g.ry + PI / 2 - FLOW); for (const s of [-1, 1]) for (const t of [0.25, 0.75]) { const [q, , e] = pol(r + (R - r) * t, FLOW, 0); stone(g, q - Math.sin(FLOW) * s * 0.031, y - 0.004, e + Math.cos(FLOW) * s * 0.031, 0.011, P0.basaltL, k * 5 + s + t * 3); } });
    const [q, , e] = pol(0.955, FLOW, 0); g.p.water(discWater(0.075, 10), g.X(q, e), g.base + 0.006, g.Z(q, e), 0x7fb0c4, g.ry); for (let k = 0; k < 6; k++) stone(g, q + Math.cos(k * 0.75 - 0.9) * 0.082, -0.004, e + Math.sin(k * 0.75 - 0.9) * 0.082, 0.018, k % 2 ? P0.basalt : 0x7a746a, k + 9); }
  // l'escalier de pierres plates
  RIM.forEach((R, k) => { const y0 = k ? TOP[k - 1] : 0, d = TOP[k] - y0; for (const t of [1, 2]) { const [x, , z] = pol(R + 0.052 - t * 0.022, STAIR, 0); g.sub(x, z, PI / 2 - STAIR).shell('b', 0.078, (d * t) / 3, 0.04, 0, y0, 0, t % 2 ? 0x8a8478 : P0.basaltL); } });
  // le grenier sur son pied, au pignon rouge, ses paniers dessous
  { const S = g.sub(0.39, 0.4, -0.75, 0.86); S.wall(0.022, 0.028, 0.13, 6, 0, 0, 0, P1.carvedD); S.wall(0.05, 0.03, 0.02, 6, 0, 0.11, 0, P2.lashBlack); S.box(0.17, 0.012, 0.13, 0, 0.13, 0, P0.postD); S.box(0.14, 0.075, 0.1, 0, 0.142, 0, P1.carved); S.gable(0.19, 0.085, 0.16, 0, 0.21, 0, [P0.thatch, P0.thatchL, dark(P0.thatch, 0.9)][v]); for (const s of [-1, 1]) { S.tube([s * 0.098, 0.208, -0.082], [s * 0.098, 0.3, 0], 0.007, P2.lashRed, false, 4); S.tube([s * 0.098, 0.208, 0.082], [s * 0.098, 0.3, 0], 0.007, P2.lashRed, false, 4); } { const q = S.sub(0, 0, PI / 2); q.plate(0.04, 0.05, 0.005, 0, 0.155, 0.072, 0xffd890, true); tapaBand(q, 0, 0.143, 0.073, 0.1, 0.012); } basket(S, 0.05, 0, 0.1, 0.03, vio); basket(S, -0.03, 0, 0.11, 0.03, gold); }
  torch(g, 0.46, 0, 0.12, 0.22); torch(g, -0.2, 0, 0.47, 0.22); { const [x, , z] = pol(0.05, 1.5, 0); torch(up(g, TOP[4]), x, 0, z + 0.02, 0.15); }
  // la petite scène, une par teinte
  const on = (r: number, a: number, k: number) => { const [x, , z] = pol(r, a, 0); return [x, z, TOP[k]] as V3; };
  if (v === 0) { // la patate a échappé au jardinier : elle dévale l'escalier, on l'attend en bas la jupe tendue
    const [x, z, y] = on(0.45, STAIR, 2); folk(K, g, x, z, PI / 2 - STAIR, cloth(2, 1), { y, L: [-0.06, y + 0.21, 0.02], R: [0.06, y + 0.21, 0.02] }); for (const [r, h, c] of [[0.68, 0.24, vio], [0.8, 0.16, dark(vio, 1.2)]] as const) { const [u, , w] = pol(r, STAIR, 0); yam(g, u, h, w, 0.036, 0.022, r * 7, c); } const [a, , b] = pol(1.0, STAIR, 0); folk(K, g, a, b, PI * 1.5 - STAIR, cloth(2, 3), { long: true, skirt: 0xb0683a, step: 0.03, L: [-0.05, 0.09, 0.07], R: [0.05, 0.09, 0.07] });
  } else if (v === 1) { // la chaîne : un panier passe de marche en marche
    [[0.455, 2], [0.625, 1], [0.795, 0]].forEach(([r, k], i) => { const [x, z, y] = on(r, STAIR, k); folk(K, g, x, z, PI / 2 - STAIR + (i % 2 ? PI : 0), cloth(2, i), { y, L: [-0.04, y + 0.12, 0.05], R: [0.04, y + 0.12, 0.05] }); }); const [x, , z] = pol(0.54, STAIR, 0); basket(g, x, 0.27, z, 0.028, vio); const [u, , w] = pol(0.99, STAIR, 0); folk(K, g, u, w, 0.9, cloth(2, 4), { step: 0.03, L: [-0.03, 0.2, 0.0], R: [0.03, 0.2, 0.0] }); basket(g, u, 0.2, w, 0.034, gold);
  } else { // le petit laisse filer sa pirogue d'écorce de chute en chute, le grand-père surveille l'eau, pas le travail
    const [x, z, y] = on(0.79, FLOW - 0.13, 0); kid(K, g, x, z, 0.9, cloth(2, 0), { y, L: [-0.05, y + 0.15, 0.03], R: [0.04, y + 0.14, 0.05] }); const [a, , b] = pol(0.64, FLOW, 0); g.sub(a, b, -FLOW).box(0.05, 0.012, 0.02, 0, TOP[1] + 0.004, 0, P0.post); g.sub(a, b, -FLOW).plate(0.004, 0.04, 0.026, 0, TOP[1] + 0.015, 0, P2.sail); const [u, w, h] = on(0.45, 1.3, 2); folk(K, g, u, w, 0.8, cloth(2, 2), { y: h, hair: 0xe8e4dc, L: [-0.02, h + 0.12, 0.05], R: [0.03, h + 0.1, 0.06], work: { s: 1, amp: 0.3, freq: 1.1, tool: (q, e) => q.tube([e[0], e[1] + 0.06, e[2]], [e[0], h, e[2] + 0.03], 0.005, P0.post, false, 4) } }); gourd(g, 0.2, 0, 0.46, 1);
  }
  L.flush(g);
  if (!K.far) return;
  const Q = new Lean(K.far()), M = new Leaves(); steps(M, [gold, 0x4f9048, vio, 0x9abc4a, 0x6a8a48], [P0.basaltL, P0.basalt], 4, 1, 1371); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI / 2 + 0.05, b = a + PI / 6 - 0.08; M.poly(0x9abc4a, pol(0.34, a, TOP[3]), pol(0.33, a, TOP[3] + 0.16), pol(0.33, b, TOP[3] + 0.16), pol(0.34, b, TOP[3])); M.poly(0xa8c84e, pol(0.24, a, TOP[3] + 0.16), pol(0.24, b, TOP[3] + 0.16), pol(0.33, b, TOP[3] + 0.16), pol(0.33, a, TOP[3] + 0.16)); M.poly(0x8ab446, pol(0.24, b, TOP[3]), pol(0.24, b, TOP[3] + 0.16), pol(0.24, a, TOP[3] + 0.16), pol(0.24, a, TOP[3])); } M.flush(Q);
  { const S = Q.sub(0.39, 0.4, -0.75, 0.86); S.shell('b', 0.05, 0.13, 0.05, 0, 0, 0, P1.carvedD); S.shell('b', 0.15, 0.09, 0.11, 0, 0.13, 0, P1.carved); S.gable(0.19, 0.085, 0.16, 0, 0.21, 0, P2.lashRed); } { const [x, , z] = pol(1.0, STAIR, 0); post(Q, x, z, cloth(2, 3)); }
}

// ---------- La Vapeur : la coprah ----------

/** Les trois cocotiers du bord : x, hauteur, hasard */
const GROVE = [[-0.32, 0.72, 1], [0.0, 0.84, 4], [0.33, 0.7, 7]];

function copra(p: Parts, K: ModelKit, v: number) {
  const g = new Lean(p), L = new Leaves(), roof = [P3.paintGreen, P3.paintRust, P3.paintBlue][v], wood = [0x7a5c42, 0x6e543e, 0x866a4c][v], Y = 0.11, NX = 18, NZ = 8, S = 0.0485, X0 = -0.412, Z0 = -0.158, RX = [-0.3, 0.3, -0.3][v];
  soil(g, [[-0.14, 0.08, 0.4], [0.18, 0.1, 0.38], [0, -0.3, 0.3]], 0xc0a47c, 1391 + v);
  // la claie sur ses pieds, ses planches, les rails du toit
  g.box(0.9, 0.014, 0.44, 0, Y - 0.014, 0.01, wood); for (let k = 1; k < 7; k++) g.plate(0.9, 0.002, 0.005, 0, Y, -0.21 + k * 0.063 - 0.002, dark(wood, 0.72)); for (const x of [-0.42, -0.14, 0.14, 0.42]) for (const z of [-0.18, 0.2]) g.shell('tb', 0.02, Y - 0.014, 0.02, x, 0, z, P0.basaltL); for (const z of [-0.225, 0.245]) { g.box(0.97, 0.014, 0.014, 0, Y, z, P3.iron); }
  // la frise : des triangles de noix fraîches, blanches, sur un fond de noix sèches et brunes, un liseré de part et d'autre
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { if (v === 0 && i > 14 && j > 3 && i + j > 19) continue; const t = Math.abs((i % 6) - 2.5) - 0.5, w = j > 0 && j < NZ - 1 && j >= 1 + t * 2.4, x = X0 + i * S, z = Z0 + j * S, y = Y + 0.017, c = w ? COPRA_IN : [0x9a6236, 0x8a5630][(i + j) % 2], r = 0.0212, a0 = H(i + j * 19, 5); const q: V3[] = Array.from({ length: 5 }, (_, k): V3 => { const a = a0 - (k / 5) * PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }); L.poly(c, ...q); for (let k = 0; k < 5; k++) { const A = q[k], B = q[(k + 1) % 5]; if (A[0] + A[2] * 1.3 + B[0] + B[2] * 1.3 > 2 * (x + z * 1.3)) L.poly(SHELL, A, [A[0], Y + 0.001, A[2]], [B[0], Y + 0.001, B[2]], B); } }
  // le toit de tôle sur ses quatre roues, poussé au bout de ses rails : au premier nuage, on le tire
  { const R = g.sub(RX, 0.01); for (const x of [-0.13, 0.13]) { for (const z of [-0.235, 0.235]) { R.shell('tb', 0.016, 0.2, 0.016, x, Y + 0.02, z, wood); R.add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 7).rotateX(PI / 2), x, Y + 0.03, z, P3.ironRust); } R.box(0.014, 0.014, 0.48, x, Y + 0.205, 0, wood); } for (const z of [-0.235, 0.235]) R.box(0.28, 0.014, 0.014, 0, Y + 0.045, z, wood); tinRoof(R, 0, Y + 0.22, 0, 0.24, 0.2, 0.11, roof, { ry: PI / 2, segs: 5 }); gasLampHook(R, 0, Y + 0.13, 0.25); }
  // les cocotiers en ligne, chacun son panier au pied, les noix à fendre et l'épieu
  GROVE.forEach(([x, h, s]) => { cocotier(g, x, -0.39, h, s, { lean: 0.06, ry: -PI / 2, crown: 0.2 }); L.mound(0x9a7e58, x, -0.004, -0.39, 0.06, 0.02, 6); }); nuts(g, -0.38, 0.36, 10, 2 + v); g.tube([-0.27, 0, 0.4], [-0.25, 0.13, 0.39], 0.006, P3.iron, false, 4); nuts(g, 0.18, -0.38, 5, 6); gasLamp(g, 0.46, 0.42, 0.24);
  { const C = g.sub(0.3, 0.37, 0.15); for (const [x, y] of [[-0.05, 0], [0.05, 0], [0, 0.07]]) { C.ball(0.042, x, y + 0.032, 0, y ? dark(P3.copra, 1.1) : P3.copra, false, 1.05, 0.85, 0.85); C.cone(0.014, 0.022, 4, x, y + 0.062, 0, P0.sennit); } }
  folk(K, g, -0.24, 0.32, 0.1, cloth(3, 1), { L: [-0.02, 0.14, 0.06], R: [0.02, 0.14, 0.06], work: { s: 1, amp: 0.3, freq: 1.7 } });
  // la petite scène, une par teinte
  if (v === 0) { kid(K, g, 0.385, 0.08, -2.3, cloth(3, 2), { y: Y, sit: true, L: [-0.015, Y + 0.095, 0.04], R: [0.05, Y + 0.05, 0.04] }); for (const [x, z] of [[0.33, 0.13], [0.42, 0.17], [0.3, 0.19]]) L.poly(SHELL, [x - 0.012, Y + 0.004, z + 0.01], [x + 0.014, Y + 0.004, z + 0.006], [x, Y + 0.004, z - 0.014]); hen(up(g, Y), 0.28, 0.13, 0.4, 0xe8dcc8); } // il manque un coin à la frise : on sait qui l'a mangé
  else if (v === 1) folk(K, g, 0.02, 0.34, PI, cloth(3, 3), { skirt: 0xb0683a, long: true, L: [-0.03, 0.13, 0.05], R: [0.03, 0.12, 0.08], work: { s: 1, amp: 0.35, freq: 1.2, tool: (h, w) => { h.tube([w[0], w[1] + 0.02, w[2] - 0.04], [w[0], Y + 0.03, w[2] + 0.12], 0.0045, P0.bamboo, false, 3); h.box(0.07, 0.014, 0.01, w[0], Y + 0.022, w[2] + 0.12, P0.post); } } });
  else { folk(K, g, -0.08, 0.32, -PI / 2, cloth(3, 0), { step: 0.05, L: [-0.03, 0.15, 0.08], R: [0.03, 0.15, 0.08] }); hen(up(g, Y + 0.018), 0.24, 0.02, 2, 0xa8603a); }
  L.flush(g);
  if (!K.far) return;
  const Q = new Lean(K.far()), M = new Leaves(); Q.shell('b', 0.9, Y, 0.44, 0, 0, 0.01, 0x8a5630); for (let k = 0; k < 3; k++) { const x = X0 + S * 2.5 + k * S * 6; M.poly(COPRA_IN, [x - 0.13, Y + 0.004, 0.17], [x + 0.13, Y + 0.004, 0.17], [x, Y + 0.004, -0.13]); } M.flush(Q); tinRoof(Q, RX, Y + 0.22, 0.01, 0.24, 0.2, 0.11, roof, { ry: PI / 2, far: true }); for (const z of [-0.235, 0.235]) Q.shell('tb', 0.27, 0.05, 0.014, RX, Y + 0.17, z, wood);
  GROVE.forEach(([x, h, s]) => cocotier(Q, x, -0.39, h, s, { lean: 0.06, ry: -PI / 2, crown: 0.15, far: true })); post(Q, -0.24, 0.32, cloth(3, 1)); Q.shell('b', 0.16, 0.09, 0.08, 0.3, 0, 0.37, P3.copra);
}
/** La lanterne pendue au bord du toit */
function gasLampHook(f: Lean, x: number, y: number, z: number) { f.box(0.026, 0.034, 0.026, x, y, z, 0xffd890, true); f.cone(0.026, 0.02, 4, x, y + 0.034, z, 0x2a2624); f.tube([x, y + 0.05, z], [x, y + 0.09, z - 0.01], 0.002, 0x2a2624, false, 3); }

export const MODELS: MahinaMaquettes = { farm: { size: 1, cap: 4000, ages: { 0: yams, 1: taros, 2: terraces, 3: copra } } };
