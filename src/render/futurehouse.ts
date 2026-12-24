import * as THREE from 'three';
import { type Glow, Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H as rnd, dk } from './maquette';
import { folk } from './barber';
import { facet } from './garrison';
import { type HouseO, cloth } from './housekit';

/**
 * La maison de l'âge futuriste (1 × 1, kind `house`, âge 5) façon maquette (lot 11, 24 déc. 2026) : une tour, façade vers +z, dont
 * la hauteur suit le rang `o.tier` dans la ligne d'horizon (0 immeuble bas, 1 tour, 2 grande tour, 3 gratte-ciel et sa flèche).
 * Six silhouettes sur le même socle de boutiques, qui se tiennent par une passerelle quand elles se touchent :
 * - 0, la vague : des balcons ronds plus ou moins larges, plantés. 3, les capsules : des cabines à hublot accrochées à deux fûts.
 * - 1, la torsade : chaque étage tourne un peu plus. 4, les blocs empilés de travers, une terrasse sur chacun.
 * - 2, la cascade : deux ailerons blancs, un jardin suspendu d'où tombe l'eau. 5, l'obélisque de verre dans sa résille blanche.
 *
 * Une sur dix (`scene`) joue une scène, une par sorte, « la ville, en l'air » :
 * - 0 et 3, la réclame : un chat-hologramme géant, sur le toit, attrape les drones de livraison.
 * - 1 et 4, le feu rouge : les voitures volantes attendent, empilées, qu'une grand-mère ait traversé.
 * - 2 et 5, la soucoupe mal garée : un sabot jaune, un robot qui verbalise, deux petits hommes verts qui plaident.
 */
/** Hauteur des tours selon leur rang dans la ligne d'horizon (immeuble bas, tour, grande tour, gratte-ciel) */
export const FUTURE_HOUSE_H = [2.0, 2.7, 3.4, 3.9];
const WHITE = 0xf6f8fa, PALE = 0xbfe0ee, INK = 0x232a38, STEEL = 0x8a929c, LEAF = 0x6fc87a, LEAF2 = 0x4fa860, CYAN = 0x5af0ff, PINK = 0xff5ad8, WARM = 0xfff1c9, RED = 0xff4a3a;
/** Ce qui change avec le tirage : le verre, la coque, le néon, la couleur vive */
const GLASS = [0x3c6478, 0x3e6c6a, 0x465484, 0x5c5078], HULL = [0xf4f6f8, 0xe8e2d8, 0xe0e8f0, 0xf2e8ee], NEON = [CYAN, PINK, 0x7affc0, 0xffd25a], POP = [0xf08a4a, 0x3aa8a8, 0xe86a8a, 0xe8c040];
/** Dessus du socle, hauteur de la passerelle */
const Y0 = 0.23, YB = 1.05;

interface Tower {
  K: ModelKit; f: Lean; o: HouseO; x0: number; x1: number; w: number; cx: number; zc: number; zf: number; H: number; fh: number; tier: number;
  k: number; side: number; glass: number; hull: number; neon: number; pop: number; free: (s: number) => boolean;
}

/** Pan d'un anneau, vu du dehors : de l'angle a0 à a1 (0 sur la rue), du rayon r0 en bas à r1 en haut */
function arc(h: Tower, a0: number, a1: number, r0: number, r1: number, y0: number, y1: number, c: number, glow: Glow = false, F = h.f) {
  const at = (a: number, r: number, y: number): V3 => [h.cx + Math.sin(a) * r, y, h.zc + Math.cos(a) * r]; facet(F, [at(a0, r0, y0), at(a1, r0, y0), at(a1, r1, y1), at(a0, r1, y1)], c, glow);
}
const pane = (g: Lean, x: number, y: number, z: number, w: number, hh: number, c: number = C.win, glow: Glow = true) => g.shell('rlbdt', w, hh, 0.002, x, y, z, c, glow);
/** Petit arbre de terrasse */
function sapling(f: Lean, x: number, y: number, z: number, k = 1, c = LEAF) { f.wall(0.005 * k, 0.007 * k, 0.05 * k, 4, x, y, z, C.wood); f.ball(0.038 * k, x, y + 0.075 * k, z, c, false, 1, 1.05, 1); }
/** Drone de livraison, immobile : rotors, ventre lumineux, colis */
function drone(f: Lean, x: number, y: number, z: number, ry: number, crate = true) {
  const g = new Lean(f.p, x, z, ry, 1, y); g.box(0.05, 0.016, 0.05, 0, 0, 0, INK); g.shell('b', 0.028, 0.006, 0.028, 0, 0.016, 0, CYAN, 'neon'); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.add(new THREE.CircleGeometry(0.022, 7).rotateX(-PI / 2), a * 0.042, 0.02, b * 0.042, 0xe0e4ea); } for (const e of [-1, 1]) g.shell('bt', 0.11, 0.006, 0.008, 0, 0.012, 0, STEEL, false, 0, (e * PI) / 4);
  if (crate) { g.box(0.045, 0.034, 0.04, 0, -0.04, 0, 0xc89a64); g.shell('b', 0.045, 0.001, 0.01, 0, -0.006, 0, 0xe8d0a0); }
}
/** Flèche d'un gratte-ciel : le mât cerclé de néons, le feu rouge */
function mast(h: Tower, y: number, L: number) { const f = h.f; f.cyl(0.07, 0.09, 0.05, 8, h.cx, y, h.zc, WHITE); f.wall(0.008, 0.04, L, 7, h.cx, y + 0.05, h.zc, 0xdfe6ec); for (let i = 0; i < 3; i++) f.cyl(0.062 - i * 0.014, 0.062 - i * 0.014, 0.012, 9, h.cx, y + 0.13 + i * L * 0.22, h.zc, h.neon, 'neon'); f.add(new THREE.OctahedronGeometry(0.018, 0), h.cx, y + L + 0.06, h.zc, RED, 'neon'); }

/** Le socle de boutiques, d'un bord à l'autre : la vitrine, l'auvent, ce qu'on y vend, sa terrasse, son dos */
function podium(h: Tower, scene: boolean) {
  const { f, cx, zc, w, k, side: s, neon, hull } = h, z = h.zf, x0 = h.x0, x1 = h.x1;
  f.shell('b', w, 0.21, 0.5, cx, 0, zc, hull); f.shell('b', w + (h.free(1) ? 0.012 : 0) + (h.free(-1) ? 0.012 : 0), 0.02, 0.6, cx + ((h.free(1) ? 0.006 : 0) - (h.free(-1) ? 0.006 : 0)), 0.21, zc + 0.045, WHITE); f.shell('rlbdt', w, 0.009, 0.002, cx, 0.2155, z + 0.0965, neon, 'neon'); f.shell('rlbdf', w - 0.05, 0.002, 0.46, cx, 0.2305, zc + 0.01, dk(hull, 0.84));
  f.shell('rlbdt', w * 0.94, 0.17, 0.002, cx, 0.02, z + 0.002, INK); const n = w > 0.9 ? 6 : 4, d = cx + s * w * 0.31, v = cx - s * w * 0.13, vw = w * 0.6;
  for (let i = 0; i < n; i++) pane(f, v - vw / 2 + ((i + 0.5) * vw) / n, 0.04, z + 0.004, vw / n - 0.012, 0.135); f.shell('bd', 0.12, 0.165, 0.014, d, 0.02, z + 0.007, WHITE); for (const e of [-1, 1]) pane(f, d + e * 0.024, 0.026, z + 0.0155, 0.042, 0.142); f.shell('bd', 0.12, 0.012, 0.004, d, 0.17, z + 0.016, neon, 'neon');
  // l'enseigne : des signes de néon sur l'auvent
  f.shell('b', 0.2, 0.05, 0.012, v, 0.232, z + 0.07, INK); for (let i = 0; i < 5; i++) { f.shell('rlbdt', 0.02, 0.006 + rnd(i, k) * 0.02, 0.002, v + (i - 2) * 0.035, 0.24, z + 0.0775, neon, 'neon'); f.shell('rlbdt', i % 2 ? 0.008 : 0.022, 0.006, 0.002, v + (i - 2) * 0.035, 0.27, z + 0.0775, neon, 'neon'); }
  if (!scene) {
    if (k === 0) { // le bar à nouilles : comptoir, tabourets, lanternes
      f.shell('b', vw * 0.8, 0.07, 0.035, v, 0, z + 0.075, 0xb84a3a); f.shell('b', vw * 0.86, 0.01, 0.05, v, 0.07, z + 0.075, 0xe8c890); for (let i = 0; i < 4; i++) { const u = v + (i - 1.5) * vw * 0.2; f.wall(0.004, 0.012, 0.04, 5, u, 0, z + 0.13, STEEL); f.cyl(0.018, 0.018, 0.01, 7, u, 0.04, z + 0.13, h.pop); if (i % 2) { f.cup(0.013, 0.008, 0.012, 7, u, 0.08, z + 0.075, WHITE); } f.ball(0.016, u, 0.182, z + 0.075, RED, 'neon', 1, 1.15, 1); }
    } else if (k === 1) { // les distributeurs
      for (let i = 0; i < 3; i++) { const u = v + (i - 1) * vw * 0.27, c = [CYAN, 0xffd25a, PINK][i]; f.shell('b', 0.075, 0.13, 0.05, u, 0, z + 0.045, [0x3a5a8a, 0xe0e4ea, 0xc84a6a][i]); f.shell('rlbdt', 0.045, 0.075, 0.002, u - 0.008, 0.042, z + 0.071, c, 'neon'); for (const y of [0.06, 0.085]) f.shell('rlbdt', 0.045, 0.006, 0.002, u - 0.008, y, z + 0.073, INK); f.shell('rlbdt', 0.045, 0.012, 0.002, u - 0.008, 0.016, z + 0.071, INK); }
    } else if (k === 2) { // la fleuriste : les bacs et la fleur-hologramme
      for (let i = 0; i < 3; i++) { const u = v + (i - 1) * vw * 0.3; f.shell('b', 0.08, 0.034, 0.05, u, 0, z + 0.07, WHITE); for (let j = 0; j < 4; j++) f.add(new THREE.OctahedronGeometry(0.017, 0), u + (j - 1.5) * 0.02, 0.048 + (j % 2) * 0.01, z + 0.07 + (j % 2 ? 0.01 : -0.008), [0xff6a8a, 0xffd25a, 0xb08af0, LEAF][(i + j) % 4]); }
    } else for (let i = 0; i < 2; i++) { // les motos sans roues
      const g = f.sub(v + (i - 0.5) * vw * 0.45, z + 0.085, 0.35); g.ball(0.03, 0, 0.045, 0, [h.pop, WHITE][i], false, 2, 0.7, 0.7); g.box(0.05, 0.012, 0.024, -0.018, 0.062, 0, INK); g.tube([0.04, 0.05, 0], [0.026, 0.09, 0], 0.004, STEEL, false, 3); g.box(0.008, 0.006, 0.05, 0.026, 0.088, 0, INK); g.shell('t', 0.09, 0.006, 0.02, 0, 0.018, 0, h.neon, 'neon'); }
  }
  // la terrasse du socle, à l'arrière et sur les côtés ; le dos : la porte de service, les gaines, les grilles
  for (const e of [-1, 1]) { const u = e < 0 ? x0 : x1; f.shell('b', 0.05, 0.03, 0.2, u - e * 0.045, 0.23, zc - 0.06, dk(hull, 0.92)); for (let i = 0; i < 3; i++) f.ball(0.026 + (i % 2) * 0.006, u - e * 0.045, 0.272, zc - 0.12 + i * 0.06, i % 2 ? LEAF : LEAF2); }
  const b = f.sub(cx, zc - 0.25, PI); b.shell('rlbdt', 0.11, 0.16, 0.002, w * 0.28, 0.01, 0.002, dk(h.glass, 0.8)); b.shell('rlbdt', w, 0.007, 0.002, 0, 0.19, 0.002, neon, 'neon'); for (let i = 0; i < 3; i++) { pane(b, -w * 0.3 + i * w * 0.17, 0.05, 0.003, w * 0.13, 0.1); } b.shell('b', 0.08, 0.07, 0.05, w * 0.05, 0, 0.026, 0xd8dee4); b.add(new THREE.CircleGeometry(0.024, 8), w * 0.05, 0.036, 0.0525, INK); for (const u of [0.1, 0.14]) b.tube([w * u + 0.04, 0, 0.016], [w * u + 0.04, 0.21, 0.016], 0.008, STEEL, false, 5);
  if (!h.o.F) { // le devant clos : la pelouse, les bornes de lumière, la haie
    f.shell('rlbdf', w, 0.002, 0.24, cx, 0.001, z + 0.12, 0x86c878); f.shell('rlbdf', 0.12, 0.002, 0.24, d, 0.003, z + 0.12, 0xdfe4e8); const a = d - s * 0.075, e = s > 0 ? x0 : x1; f.shell('b', Math.abs(a - e) - 0.01, 0.05, 0.034, (a + e) / 2, 0, 0.452, LEAF2); for (const u of [-1, 1]) { f.shell('b', 0.014, 0.05, 0.014, d + u * 0.07, 0, z + 0.17, WHITE); f.shell('b', 0.014, 0.012, 0.014, d + u * 0.07, 0.05, z + 0.17, neon, 'neon'); }
  }
}
/** La passerelle vitrée vers la voisine : chacune en dessine la moitié, jusqu'au bord de sa case */
function bridge(h: Tower, e: number, F = h.f, near = true) {
  const x = e < 0 ? -0.5 : 0.5, L = Math.abs(x - h.cx), m = (x + h.cx) / 2, z = h.zc; F.shell('rl', L, 0.022, 0.104, m, YB, z, INK); F.shell('rltb', L, 0.056, 0.086, m, YB + 0.022, z, 0x8ac8e8, true); F.shell('rlb', L, 0.014, 0.104, m, YB + 0.078, z, WHITE);
  if (near) { for (const d of [1, -1]) { const g = F.sub(m, z, d > 0 ? 0 : PI); g.shell('rlbdt', L, 0.007, 0.002, 0, YB + 0.008, 0.053, h.neon, 'neon'); for (let i = 1; i < 4; i++) g.shell('rlbdt', 0.007, 0.056, 0.002, -L / 2 + (i * L) / 4, YB + 0.022, 0.044, INK); } }
}
/** Le totem de néon, planté sur le socle : une maison sur deux */
function totem(h: Tower) {
  const f = h.f, x = h.cx + h.side * 0.295, z = h.zc + 0.2, L = 0.5 + h.tier * 0.1, c = [CYAN, PINK, 0xb48aff, 0xffb03a][(h.k + h.o.v) % 4]; f.shell('b', 0.018, L, 0.07, x, Y0, z, INK);
  for (const e of [-1, 1]) { const g = f.sub(x, z, (e * PI) / 2); g.shell('rlbdt', 0.054, L - 0.03, 0.002, 0, Y0 + 0.015, 0.0105, c, 'neon'); for (let i = 0, n = Math.floor((L - 0.06) / 0.075); i < n; i++) { const a = rnd(i, h.o.v + 3); g.shell('rlbdt', 0.02 + a * 0.02, 0.01, 0.002, 0, Y0 + 0.04 + i * 0.075, 0.012, INK); g.shell('rlbdt', 0.01, 0.034, 0.002, (a - 0.5) * 0.026, Y0 + 0.046 + i * 0.075, 0.0122, INK); } }
}

/** 0, la vague : des planchers ronds de largeur changeante, plantés, un jardin sur le toit */
function wave(h: Tower, scene: boolean) {
  const { f, cx, zc, H, fh, hull, glass, o, k, tier } = h, r = 0.178, N = (scene ? [10, 9, 8, 7] : [11, 11, 10, 10])[tier], st = (PI * 2) / N; let i = 0;
  for (let y = Y0; y < H - fh * 0.6; y += fh, i++) {
    const R = r + 0.05 + 0.026 * Math.sin(i * 0.7 + o.v + k), top = y + fh; for (let j = 0; j < N; j++) { const a = j * st + 0.1; if ((j + i * 2) % 4) arc(h, a + 0.03, a + st - 0.03, r, r, y + 0.004, top - 0.02, C.win, true); else arc(h, a, a + st, r - 0.001, r - 0.001, y, top - 0.018, glass); }
    f.wall(r - 0.004, r - 0.004, fh, 8, cx, y, zc, dk(glass, 0.8)); f.cyl(R, R - 0.012, 0.018, N, cx, top - 0.018, zc, hull); if (i % 4 === 2) f.wall(R + 0.002, R + 0.002, 0.006, N, cx, top - 0.012, zc, h.neon, 'neon'); else if (i % 2 === 0) f.wall(R - 0.006, R - 0.006, 0.034, N, cx, top, zc, PALE);
    if ((i + k) % 3 === 0) for (let j = 0; j < 3; j++) { const a = j * 2.1 + i * 0.9, X = Math.sin(a) * (R - 0.025), Z = Math.cos(a) * (R - 0.025); f.ball(0.026, cx + X, top + 0.02, zc + Z, j % 2 ? LEAF : LEAF2, false, 1, 0.9, 1); arc(h, a - 0.14, a + 0.1, R + 0.002, R + 0.003, top - 0.075, top + 0.004, dk(LEAF2, 0.92)); }
  }
  const y = Y0 + i * fh, R = r + 0.05; f.cyl(R, R, 0.035, N, cx, y, zc, WHITE); f.wall(R + 0.002, R + 0.002, 0.01, N, cx, y + 0.012, zc, h.neon, 'neon'); if (scene) return y + 0.035; if (h.tier === 3) { for (let j = 0; j < 4; j++) f.ball(0.03, cx + Math.sin(j * 1.6) * 0.15, y + 0.055, zc + Math.cos(j * 1.6) * 0.15, LEAF); mast(h, y + 0.035, 0.72); return y; }
  f.cyl(R - 0.02, R - 0.02, 0.006, 10, cx, y + 0.035, zc, LEAF2); sapling(f, cx - 0.06, y + 0.04, zc - 0.05, 1.7); sapling(f, cx + 0.09, y + 0.04, zc - 0.06, 1.1, LEAF2); f.cyl(0.06, 0.06, 0.012, 9, cx + 0.05, y + 0.036, zc + 0.08, WHITE); f.cyl(0.048, 0.048, 0.002, 9, cx + 0.05, y + 0.048, zc + 0.08, 0x6ad0f0); f.wall(0.004, 0.009, 0.24, 4, cx + 0.14, y + 0.035, zc - 0.02, STEEL); f.add(new THREE.OctahedronGeometry(0.014, 0), cx + 0.14, y + 0.285, zc - 0.02, RED, 'neon'); return y;
}
/** 3, les capsules : deux fûts, quatre cabines par étage, chacune son hublot, un peu de travers */
function pods(h: Tower, scene: boolean) {
  const { f, cx, zc, H, tier, hull, k } = h, fh = (scene ? [0.17, 0.19, 0.245, 0.28] : [0.17, 0.18, 0.205, 0.235])[tier], S = [0xf28a4a, 0x4ab0b0, 0xf2c84a, 0xe07a9a]; let i = 0; const top = H - 0.05;
  for (const [e, q] of [[-1, 0], [1, 0.22]]) { f.shell('b', 0.11, top + 0.14 - q - Y0, 0.11, cx + e * 0.085, Y0, zc - e * 0.05, dk(hull, 0.82)); f.shell('b', 0.13, 0.02, 0.13, cx + e * 0.085, top + 0.14 - q, zc - e * 0.05, WHITE); f.shell('rlbdt', 0.012, 0.1, 0.002, cx + e * 0.085, top + 0.02 - q, zc - e * 0.05 + 0.056, h.neon, 'neon'); }
  for (let y = Y0 + 0.015; y < top - fh * 0.5; y += fh, i++) for (let j = 0; j < 4; j++) {
    const e = j % 2 ? 1 : -1, g = j > 1 ? -1 : 1, a = rnd(i * 4 + j, k + 1), b = rnd(i * 4 + j, k + 2), X = cx + e * (0.098 + b * 0.028), Z = zc + g * (0.095 + a * 0.034), c = a > 0.86 ? S[(i + j + k) % 4] : dk(hull, 0.93 + b * 0.1), ww = 0.168, d = 0.15, hh = fh - 0.022;
    if (a < 0.09 && i) { f.shell('b', ww, 0.014, d, X, y, Z, WHITE); f.ball(0.034, X + e * 0.03, y + 0.036, Z + g * 0.03, LEAF); f.ball(0.026, X - e * 0.03, y + 0.03, Z + g * 0.04, LEAF2); continue; }
    f.shell(g > 0 ? 'd' : 'f', ww, hh, d, X, y, Z, c); const q = f.sub(X, Z, g > 0 ? 0 : PI), t = f.sub(X, Z, (e * PI) / 2); q.add(new THREE.CircleGeometry(0.052, 8), 0, y + hh * 0.52, d / 2 + 0.002, INK); q.add(new THREE.CircleGeometry(0.043, 8), 0, y + hh * 0.52, d / 2 + 0.004, C.win, true); if ((i + j) % 3 === 0) pane(t, 0, y + hh * 0.3, ww / 2 + 0.002, 0.07, hh * 0.42);
  }
  const y = top + 0.16; if (scene) return y; if (tier === 3) { f.wall(0.006, 0.022, 0.72, 6, cx - 0.085, y, zc + 0.05, 0xdfe6ec); for (let j = 0; j < 3; j++) f.cyl(0.05 - j * 0.012, 0.05 - j * 0.012, 0.012, 8, cx - 0.085, y + 0.12 + j * 0.17, zc + 0.05, h.neon, 'neon'); f.add(new THREE.OctahedronGeometry(0.017, 0), cx - 0.085, y + 0.73, zc + 0.05, RED, 'neon'); }
  else { f.wall(0.004, 0.006, 0.2, 4, cx - 0.085, y, zc + 0.05, STEEL); f.add(new THREE.OctahedronGeometry(0.014, 0), cx - 0.085, y + 0.21, zc + 0.05, RED, 'neon'); } f.cup(0.062, 0.02, 0.03, 9, cx + 0.085, y - 0.21, zc - 0.05, 0xe4e8ec); return y;
}
/** 1, la torsade : des étages carrés qui tournent d'autant, du bas jusqu'en haut */
function twist(h: Tower, scene: boolean) {
  const { f, cx, zc, H, fh, hull, glass, k, side: s } = h, n = Math.round((H - Y0) / fh), dir = s; let y = Y0;
  for (let i = 0; i < n; i++, y += fh) {
    const t = i / n, a = 0.41 - t * 0.075, g = f.sub(cx, zc, dir * i * 0.105 + k * 0.2); g.shell('tb', a, fh - 0.024, a, 0, y, 0, glass); g.shell('', a + 0.035, 0.024, a + 0.035, 0, y + fh - 0.024, 0, i % 5 === 3 ? dk(hull, 0.9) : hull);
    for (let j = 0; j < 4; j++) { const q = g.sub(0, 0, (j * PI) / 2); for (let u = 0; u < 4; u++) if (rnd(i * 16 + j * 4 + u, k + 4) > 0.34) pane(q, (u - 1.5) * a * 0.24, y + 0.012, a / 2 + 0.002, a * 0.2, fh - 0.05); if (i % 5 === 3) q.shell('rlbdt', a + 0.035, 0.007, 0.002, 0, y + fh - 0.016, a / 2 + 0.0185, h.neon, 'neon'); }
    if (i % 2 === 1 && i < n - 1) { const c = a / 2 - 0.012, e = i % 4 === 1 ? 1 : -1; g.ball(0.024, c * e, y + fh + 0.012, c, i % 3 ? LEAF : LEAF2, false, 1, 0.8, 1); g.ball(0.024, -c * e, y + fh + 0.012, -c, LEAF2, false, 1, 0.8, 1); }
  }
  if (scene || h.tier < 3) { // l'aire des drones
    f.cyl(0.13, 0.13, 0.016, 12, cx, y, zc, INK); f.add(new THREE.RingGeometry(0.095, 0.11, 14).rotateX(-PI / 2), cx, y + 0.0175, zc, h.neon, 'neon'); for (const e of [-1, 1]) f.shell('rlbdf', 0.014, 0.002, 0.08, cx + e * 0.03, y + 0.0165, zc, WHITE); f.shell('rlbdf', 0.05, 0.002, 0.014, cx, y + 0.0165, zc, WHITE); drone(f, cx + 0.08, y + 0.034, zc + 0.05, 0.5, false);
  } else mast(h, y, 0.74); return y;
}
/** 4, les blocs : chacun sa matière et ses fenêtres, posés de travers, un jardin sur ce qui dépasse */
function blocks(h: Tower, scene: boolean) {
  const { f, cx, zc, H, k, hull } = h, n = Math.max(4, Math.round((H - Y0) / 0.46)), bh = (H - Y0) / n, M = [hull, 0xc88a5c, 0x4a8088, 0xe8e2d4, h.pop, 0x5a6478]; let px = 0, pz = 0;
  for (let i = 0; i < n; i++) {
    const y = Y0 + i * bh, dx = i ? (i % 2 ? 1 : -1) * h.side * (0.03 + rnd(i, k) * 0.03) : 0, dz = i ? (rnd(i, k + 5) - 0.5) * 0.08 : 0, w = 0.42 - (i % 3 === 2 ? 0.04 : 0), d = 0.36, c = M[(i + k) % 6], g = f.sub(cx + dx, zc + dz, 0), fl = Math.max(2, Math.round(bh / 0.155)), r = bh / fl, style = (i + k) % 4;
    g.shell('', w, bh - 0.02, d, 0, y, 0, c); g.shell('', w + 0.014, 0.02, d + 0.014, 0, y + bh - 0.02, 0, WHITE);
    for (const [q, L, D] of [[g, w, d], [g.sub(0, 0, PI), w, d], [g.sub(0, 0, PI / 2), d, w], [g.sub(0, 0, -PI / 2), d, w]] as [Lean, number, number][]) for (let v = 0; v < fl; v++) {
      const yy = y + v * r; if (style === 1) { q.shell('rlbdt', L * 0.9, r * 0.56, 0.002, 0, yy + r * 0.2, D / 2 + 0.001, INK); for (let u = 0; u < 3; u++) pane(q, (u - 1) * L * 0.295, yy + r * 0.24, D / 2 + 0.003, L * 0.275, r * 0.48); }
      else { const m = style === 2 ? 6 : 4; for (let u = 0; u < m; u++) if (style !== 3 || (u + v) % 2 || L < 0.4) pane(q, ((u - (m - 1) / 2) * L * 0.94) / m, yy + r * (style === 2 ? 0.12 : 0.24), D / 2 + 0.002, (L * (style === 2 ? 0.4 : 0.6)) / m, r * (style === 2 ? 0.74 : 0.5)); }
    }
    // la terrasse sur le bloc du dessous, là où il dépasse
    if (i) { const e = dx > px ? -1 : 1, X = cx + px + e * 0.185; f.shell('rlbdf', 0.05, 0.002, 0.3, X, y + 0.001, zc + pz, 0xb48a5e); for (let j = 0; j < 2; j++) f.ball(0.027, X, y + 0.018, zc + pz - 0.1 + j * 0.2, j ? LEAF : LEAF2, false, 1, 0.9, 1); if (i % 2) sapling(f, X, y, zc + pz, 0.9); } px = dx; pz = dz;
  }
  const y = H; if (h.tier === 3 && !scene) { h.cx += px; mast(h, y, 0.68); h.cx -= px; return y; } const X = cx + px; f.shell('rlbdf', 0.32, 0.002, 0.28, X, y + 0.001, zc + pz, LEAF2); sapling(f, X - 0.1, y, zc + pz - 0.06, 1.5); sapling(f, X + 0.02, y, zc + pz - 0.1, 1.1, LEAF2); f.shell('b', 0.1, 0.08, 0.1, X + 0.1, y, zc + pz - 0.05, PALE, true); f.shell('b', 0.11, 0.01, 0.11, X + 0.1, y + 0.08, zc + pz - 0.05, WHITE); f.shell('b', 0.12, 0.012, 0.05, X, y, zc + pz + 0.1, 0xb48a5e); return y;
}
/** 2, la cascade : les deux ailerons blancs, le jardin suspendu, l'eau qui tombe jusqu'au socle */
function cascade(h: Tower, scene: boolean) {
  const { f, cx, zc, H, fh, hull, glass, k, side: s } = h, w = 0.4, d = 0.33, n = Math.round((H - Y0) / fh), r = (H - Y0) / n, m = Math.round(n * 0.55), wx = cx - s * 0.115;
  for (let i = 0; i < n; i++) {
    const y = Y0 + i * r; if (i === m) continue; f.shell('tb', w, r - 0.014, d, cx, y, zc, i % 2 ? glass : dk(glass, 0.88)); f.shell(i === m - 1 || i === n - 1 ? '' : 'rltb', w + 0.014, 0.014, d + 0.014, cx, y + r - 0.014, zc, hull);
    for (const e of [1, -1]) { const g = f.sub(cx, zc, e > 0 ? 0 : PI); for (let u = 0; u < 5; u++) if (rnd(i * 10 + u, k + (e > 0 ? 7 : 8)) > 0.26) pane(g, (u - 2) * w * 0.185, y + 0.016, d / 2 + 0.002, w * 0.155, r - 0.05); }
    if (i % 3 === 1 && Math.abs(i - m) > 1) { const x = cx + s * (0.05 + (i % 2) * 0.05), z = zc + d / 2; f.shell('d', 0.15, 0.012, 0.06, x, y, z + 0.03, WHITE); cloth(f, [[x - 0.074, y + 0.012, z + 0.059], [x + 0.074, y + 0.012, z + 0.059], [x + 0.074, y + 0.05, z + 0.059], [x - 0.074, y + 0.05, z + 0.059]], PALE, 0.86); f.ball(0.018, x + 0.045, y + 0.026, z + 0.032, LEAF); }
  }
  // les ailerons, plus hauts que le toit, taillés en biais
  for (const e of [-1, 1]) { const x = cx + e * (w / 2 + 0.012), t = H + (e === s ? 0.16 : 0.05), a = zc - d / 2 - 0.03, b = zc + d / 2 + 0.03, q = (v: number, y0: number, y1: number, y2: number): V3[] => [[v, y0, b], [v, y0, a], [v, y1, a], [v, y2, b]]; facet(f, q(x + 0.014, Y0, t, t - 0.13), hull); facet(f, q(x - 0.014, Y0, t, t - 0.13).reverse(), dk(hull, 0.92)); facet(f, [[x - 0.014, Y0, b], [x + 0.014, Y0, b], [x + 0.014, t - 0.13, b], [x - 0.014, t - 0.13, b]], WHITE); facet(f, [[x + 0.014, Y0, a], [x - 0.014, Y0, a], [x - 0.014, t, a], [x + 0.014, t, a]], dk(hull, 0.88)); facet(f, [[x - 0.014, t - 0.13, b], [x + 0.014, t - 0.13, b], [x + 0.014, t, a], [x - 0.014, t, a]], WHITE); f.shell('rlbdt', 0.007, t - 0.16 - Y0, 0.002, x, Y0 + 0.015, b + 0.001, h.neon, 'neon'); }
  // le jardin, le bassin, l'eau
  const y = Y0 + m * r; f.shell('b', w + 0.02, 0.012, d + 0.1, cx, y - 0.004, zc + 0.03, LEAF2); f.shell('tb', 0.05, r - 0.012, 0.05, cx + s * 0.08, y, zc - 0.05, dk(hull, 0.9)); sapling(f, cx - s * 0.02, y + 0.006, zc + 0.1, 1); sapling(f, cx + s * 0.13, y + 0.006, zc + 0.11, 1.15, LEAF2); sapling(f, cx - s * 0.14, y + 0.006, zc - 0.05, 0.95); f.ball(0.024, cx + s * 0.05, y + 0.024, zc + 0.17, LEAF); f.shell('b', 0.08, 0.012, 0.15, wx, y + 0.005, zc + 0.14, 0x5ab8e0);
  const z = zc + d / 2 + 0.052; for (let j = 0; j < 3; j++) f.shell('rltbd', 0.022, y + 0.012 - Y0, 0.004, wx + (j - 1) * 0.021, Y0, z + (j % 2) * 0.004, [0x8ad8f4, 0xd8f4fc, 0xa8e4f8][j]); for (let j = 0; j < 3; j++) f.shell('rltbd', 0.022, y + 0.012 - Y0, 0.002, wx + (j - 1) * 0.021, Y0, z - 0.004, 0x8ad8f4); f.cyl(0.075, 0.075, 0.018, 10, wx, Y0, z - 0.012, WHITE); f.cyl(0.063, 0.063, 0.002, 10, wx, Y0 + 0.018, z - 0.012, 0x6ad0f0); for (let j = 0; j < 4; j++) f.add(new THREE.OctahedronGeometry(0.014, 0), wx + (j - 1.5) * 0.019, Y0 + 0.024 + (j % 2) * 0.008, z + 0.004, 0xf0fbff);
  if (h.tier === 3 && !scene) mast(h, H, 0.7); else { for (let j = 0; j < 2; j++) { const x = cx + (j - 0.5) * 0.18; cloth(f, [[x - 0.075, H + 0.02, zc + 0.08], [x + 0.075, H + 0.02, zc + 0.08], [x + 0.075, H + 0.075, zc - 0.04], [x - 0.075, H + 0.075, zc - 0.04]], 0x2f4488, 1.5); } f.shell('b', 0.1, 0.06, 0.07, cx - s * 0.08, H, zc - 0.11, dk(hull, 0.9)); } return H;
}
/** 5, l'obélisque : un fuseau de verre à huit pans, sa résille blanche, sa pointe allumée */
function obelisk(h: Tower, scene: boolean) {
  const { f, cx, zc, H, hull, glass, k } = h, N = 8, st = (PI * 2) / N, lv = Math.round((H - Y0) / 0.3), dh = (H - Y0) / lv, R = (y: number) => { const t = (y - Y0) / (H - Y0); return 0.178 + 0.075 * Math.sin(Math.PI * (0.22 + t * 0.7)) - t * t * 0.03; };
  const P = (j: number, y: number, o = 0): V3 => { const a = (j + 0.5) * st, r = R(y) + o; return [cx + Math.sin(a) * r, y, zc + Math.cos(a) * r]; }, mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < lv; i++) {
    const y = Y0 + i * dh, t = y + dh; for (let j = 0; j < N; j++) {
      facet(f, [P(j, y), P(j + 1, y), P(j + 1, t), P(j, t)], dk(glass, 0.88 + rnd(i * 8 + j, 2) * 0.3)); for (let u = 0; u < 2; u++) if (rnd(i * 16 + j * 2 + u, k + 3) > 0.3) { const a = P(j, y + dh * (u * 0.5 + 0.08), 0.002), b = P(j + 1, y + dh * (u * 0.5 + 0.08), 0.002), c = P(j + 1, y + dh * (u * 0.5 + 0.42), 0.002), d = P(j, y + dh * (u * 0.5 + 0.42), 0.002); facet(f, [mix(a, b, 0.12), mix(a, b, 0.88), mix(d, c, 0.88), mix(d, c, 0.12)], C.win, true); }
      // la résille : une diagonale par pan, dans un sens puis dans l'autre
      const up = (i + j) % 2 === 0;
      const a0 = up ? 0 : 1, a1 = up ? 1 : 0, e = 0.045, p = (u: number, yy: number) => mix(P(j, yy, 0.009), P(j + 1, yy, 0.009), u), q: V3[] = up ? [p(a0, y), p(a0 + e * 2, y), p(a1, t), p(a1 - e * 2, t)] : [p(a0 - e * 2, y), p(a0, y), p(a1 + e * 2, t), p(a1, t)]; facet(f, q, hull);
    }
    if (i % 2 === 1) f.add(new THREE.CylinderGeometry(R(t) + 0.012, R(t) + 0.012, 0.014, N, 1, true).rotateY(st / 2), cx, t, zc, i % 4 === 1 ? h.neon : WHITE, i % 4 === 1 ? 'neon' : false);
  }
  for (let j = 0; j < 8; j++) { const a = (j + 0.5) * st; if (j % 4 !== 3) f.ball(0.03 + (j % 3) * 0.005, cx + Math.sin(a) * 0.245, Y0 + 0.018, zc + Math.cos(a) * 0.22, j % 2 ? LEAF : LEAF2, false, 1, 0.9, 1); }
  for (let i = 1; i < lv; i += 2) for (let j = 0; j < 4; j++) { const y = Y0 + (i + 1) * dh, a = (j * 2 + i) * st, q = R(y) + 0.02; if (i < lv - 1) f.ball(0.024, cx + Math.sin(a) * q, y + 0.018, zc + Math.cos(a) * q, j % 2 ? LEAF : LEAF2, false, 1, 0.8, 1); }
  for (const e of [1, -1]) { const g = f.sub(cx, zc, e > 0 ? h.side * -0.785 : PI + h.side * -0.785), at = (y: number) => R(y) * 0.924 + 0.012, m = Y0 + (H - Y0) * (e > 0 ? 0.36 : 0.62); for (let i = 0; i < lv; i++) { const y = Y0 + i * dh; facet(g, [[-0.022, y, at(y)], [0.022, y, at(y)], [0.022, y + dh, at(y + dh)], [-0.022, y + dh, at(y + dh)]], 0x66707e); } g.shell('d', 0.062, 0.085, 0.04, 0, m, at(m) + 0.018, PALE, true); for (const u of [0, 0.085]) g.shell('d', 0.07, 0.01, 0.048, 0, m + u - 0.005, at(m) + 0.02, h.neon, 'neon'); }
  const r = R(H); f.add(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.024, N).rotateY(st / 2), cx, H, zc, WHITE); if (scene || h.tier < 3) { f.add(new THREE.ConeGeometry(r - 0.012, 0.2, N, 1, true).rotateY(st / 2), cx, H + 0.112, zc, PALE, true); f.add(new THREE.OctahedronGeometry(0.018, 0), cx, H + 0.225, zc, h.neon, 'neon'); return H; } f.add(new THREE.ConeGeometry(r - 0.012, 0.24, N, 1, true).rotateY(st / 2), cx, H + 0.132, zc, PALE, true); f.wall(0.006, 0.02, 0.56, 6, cx, H + 0.2, zc, 0xdfe6ec); for (let j = 0; j < 2; j++) f.cyl(0.04 - j * 0.012, 0.04 - j * 0.012, 0.012, 8, cx, H + 0.36 + j * 0.18, zc, h.neon, 'neon'); f.add(new THREE.OctahedronGeometry(0.017, 0), cx, H + 0.775, zc, RED, 'neon'); return H;
}

/** La réclame : le chat-hologramme sur le toit, une patte sur un drone, l'autre qui vise le suivant */
function sceneCat(h: Tower, y: number) {
  const f = h.f, s = h.side, P = PINK, L = 0xff9cec, S = CYAN, g = new Lean(f.p, h.cx, h.zc, s * 0.25, 1, y), n: Glow = 'neon';
  g.cyl(0.17, 0.19, 0.03, 12, 0, 0, 0, WHITE); g.cyl(0.15, 0.15, 0.004, 12, 0, 0.03, 0, S, n);
  g.ball(0.125, 0, 0.175, -0.03, P, n, 1, 1.18, 0.95, 1); g.ball(0.095, 0, 0.17, 0.045, L, n, 0.85, 1.15, 0.8); g.ball(0.1, 0, 0.375, 0.03, P, n, 1.12, 0.95, 0.95, 1); for (const e of [-1, 1]) { g.add(new THREE.ConeGeometry(0.036, 0.075, 4, 1, true), e * 0.065, 0.48, 0.02, P, n, e * -0.2); g.add(new THREE.ConeGeometry(0.02, 0.045, 4, 1, true), e * 0.065, 0.473, 0.036, L, n, e * -0.2); g.ball(0.03, e * 0.026, 0.348, 0.115, L, n, 1, 0.8, 0.8); g.box(0.022, 0.032, 0.008, e * 0.043, 0.375, 0.121, INK); g.box(0.007, 0.01, 0.004, e * 0.043 + 0.004, 0.392, 0.127, WHITE, n); for (const v of [-0.006, 0.012]) g.tube([e * 0.045, 0.348 + v * 0.5, 0.125], [e * 0.115, 0.35 + v * 1.8, 0.125], 0.0028, WHITE, n, 3); g.ball(0.043, e * 0.075, 0.05, 0.07, P, n, 0.9, 0.7, 1.4); }
  g.add(new THREE.OctahedronGeometry(0.011, 0), 0, 0.363, 0.14, S, n); for (const v of [0.13, 0.19, 0.25]) for (const e of [-1, 1]) g.shell('bt', 0.012, 0.018, 0.09, e * (0.118 - Math.abs(v - 0.18) * 0.25), v, -0.04, S, n); for (const u of [-0.03, 0, 0.03]) g.shell('b', 0.013, 0.012, 0.055, u, 0.464 - Math.abs(u) * 0.25, 0.02, S, n);
  // la queue, la patte qui tient sa prise, celle qui vise
  const q: V3[] = [[-0.09, 0.07, -0.1], [-0.17, 0.09, -0.1], [-0.21, 0.17, -0.06], [-0.185, 0.25, -0.02]]; for (let i = 0; i < 3; i++) g.tube(q[i], q[i + 1], 0.026 - i * 0.003, i % 2 ? S : P, n, 5); g.add(new THREE.OctahedronGeometry(0.026, 0), ...q[3], P, n); g.tube([0.09, 0.25, 0.03], [0.175, 0.29, 0.09], 0.032, P, n, 5); g.tube([0.175, 0.29, 0.09], [0.21, 0.4, 0.12], 0.03, P, n, 5); g.ball(0.045, 0.213, 0.42, 0.125, L, n); g.tube([-0.09, 0.24, 0.04], [-0.12, 0.17, 0.13], 0.032, P, n, 5); g.ball(0.042, -0.12, 0.155, 0.15, L, n);
  const t = s * 0.25, fly = (x: number, v: number, z: number, ry: number) => drone(f, h.cx + x * Math.cos(t) + z * Math.sin(t), y + v, h.zc - x * Math.sin(t) + z * Math.cos(t), ry); fly(0.235, 0.56, 0.1, 0.7); fly(-0.24, 0.47, 0.06, -0.4);
}
/** Le feu rouge en plein ciel : les voitures empilées, la grand-mère sur ses clous */
function sceneLight(h: Tower) {
  const f = h.f, s = h.side, Y = 0.56, z = 0.385, car = (x: number, y: number, c: number, i: number) => {
    const g = new Lean(f.p, x, z + (i % 2) * 0.012, s > 0 ? PI / 2 : -PI / 2, 1, y); g.shell('', 0.092, 0.03, 0.185, 0, 0.012, 0, c); const a = 0.04, b = 0.028, r: V3[] = [[-a, 0.042, 0.06], [a, 0.042, 0.06], [a, 0.042, -0.07], [-a, 0.042, -0.07]], t: V3[] = [[-b, 0.082, 0.018], [b, 0.082, 0.018], [b, 0.082, -0.05], [-b, 0.082, -0.05]]; for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; facet(g, [r[j], r[m], t[m], t[j]], j % 2 ? 0x6a9ab0 : 0x8ac0d4); } facet(g, [t[0], t[1], t[2], t[3]], WHITE);
    g.shell('t', 0.07, 0.008, 0.15, 0, 0.003, 0, CYAN, 'neon'); for (const e of [-1, 1]) { g.shell('rlbdt', 0.022, 0.012, 0.002, e * 0.03, 0.022, 0.0935, WARM, true); g.shell('rlbft', 0.022, 0.012, 0.002, e * 0.03, 0.022, -0.0935, RED, 'neon'); g.box(0.012, 0.016, 0.05, e * 0.05, 0.016, -0.06, dk(c, 0.7)); }
  };
  const cx = h.cx - s * 0.17; car(cx, Y, 0xf2c23a, 0); car(cx - s * 0.02, Y + 0.13, 0xe05a4a, 1); car(cx + s * 0.012, Y + 0.26, 0x4a8ad8, 2); car(cx - s * 0.015, Y + 0.39, 0xf4f4f0, 3); if (h.w > 0.8) car(cx - s * 0.005, Y + 0.52, 0x6ab86a, 4);
  // les clous, posés sur l'air, du balcon jusqu'à l'autre trottoir ; le feu
  const X = h.cx + s * 0.09; for (let i = 0; i < 5; i++) { f.shell('', 0.12, 0.008, 0.028, X, Y - 0.002, 0.27 + i * 0.045, WHITE); f.shell('t', 0.1, 0.004, 0.016, X, Y - 0.006, 0.27 + i * 0.045, CYAN, 'neon'); }
  const q = folk(h.K, f, X, 0.36, 0.15, 0x9a6ab8, { y: Y + 0.006, skirt: 0x6a4a8a, hair: 0xe8e8ec, L: [-0.03, Y + 0.075, 0.055], R: [0.03, Y + 0.075, 0.055] }); q.ball(0.015, 0, Y + 0.198, -0.012, 0xe8e8ec); for (const e of [-1, 1]) { q.tube([e * 0.028, Y + 0.008, 0.075], [e * 0.028, Y + 0.082, 0.05], 0.004, STEEL, false, 3); } q.shell('b', 0.06, 0.006, 0.006, 0, Y + 0.06, 0.056, STEEL); q.ball(0.012, 0, Y + 0.012, 0.08, 0xf2d24a);
  const u = h.cx + s * 0.235; f.shell('', 0.044, 0.12, 0.04, u, Y + 0.09, z, INK); for (let i = 0; i < 3; i++) { const on = i === 2; for (const [g, d] of [[f.sub(u, z, 0), 0.021], [f.sub(u, z, (-s * PI) / 2), 0.023]] as [Lean, number][]) g.add(new THREE.CircleGeometry(on ? 0.0165 : 0.013, 8), 0, Y + 0.112 + i * 0.037, d, on ? RED : [0x2f6a4a, 0x7a6a34][i], on ? 'neon' : false); } f.wall(0.02, 0.008, 0.02, 7, u, Y + 0.07, z, STEEL); f.shell('t', 0.024, 0.006, 0.024, u, Y + 0.062, z, CYAN, 'neon');
}
/** La soucoupe mal garée : son sabot, le robot et son carnet, les deux petits hommes verts */
function sceneSaucer(h: Tower) {
  const f = h.f, s = h.side, x = h.cx - s * 0.13, z = 0.355, y = 0.075, A = 0xc4ccd8, tilt = (g: THREE.BufferGeometry, c: number, glow: Glow = false) => f.add(g.rotateZ(-s * 0.07), x, y, z, c, glow);
  tilt(new THREE.CylinderGeometry(0.055, 0.135, 0.045, 14, 1, true).translate(0, 0.0325, 0), A); tilt(new THREE.CylinderGeometry(0.135, 0.06, 0.03, 14, 1, true).translate(0, -0.005, 0), dk(A, 0.7)); tilt(new THREE.CylinderGeometry(0.137, 0.137, 0.008, 14, 1, true).translate(0, 0.0105, 0), 0x7affc0, 'neon'); tilt(new THREE.SphereGeometry(0.056, 9, 4, 0, PI * 2, 0, PI / 2).translate(0, 0.052, 0), 0x9af0d0, true);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; tilt(new THREE.OctahedronGeometry(0.0085, 0).translate(Math.sin(a) * 0.098, 0.036, Math.cos(a) * 0.098), i % 2 ? 0xffd25a : PINK, 'neon'); } for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.35, X = x + Math.sin(a) * 0.08, Z = z + Math.cos(a) * 0.08; f.tube([x + Math.sin(a) * 0.05, y - 0.008, z + Math.cos(a) * 0.05], [X, 0.006, Z], 0.006, STEEL, false, 4); f.cyl(0.018, 0.02, 0.008, 7, X, 0, Z, STEEL); }
  // le sabot jaune, et le panneau d'interdiction
  const a = 0.35, X = x + Math.sin(a) * 0.08, Z = z + Math.cos(a) * 0.08 + 0.004; f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 3).rotateX(PI / 2), X, 0.03, Z + 0.016, 0xf6c81a); f.shell('', 0.05, 0.026, 0.05, X, 0, Z, 0xf6c81a); f.shell('rlbdt', 0.018, 0.006, 0.002, X, 0.01, Z + 0.026, INK); const u = h.cx + s * 0.3; f.wall(0.0045, 0.0045, 0.2, 5, u, 0, 0.44, STEEL); const g = f.sub(u, 0.44, 0); g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 12).rotateX(PI / 2), 0, 0.225, 0, 0xe03a34); g.add(new THREE.CircleGeometry(0.025, 12), 0, 0.225, 0.0055, 0x2f5ac0); g.shell('rlbdt', 0.05, 0.008, 0.002, 0, 0.221, 0.0062, 0xe03a34, false, 0.78);
  // le robot de la fourrière
  const r = f.sub(h.cx + s * 0.09, 0.43, -s * 0.9); r.wall(0.03, 0.036, 0.016, 8, 0, 0.004, 0, INK); r.shell('t', 0.05, 0.005, 0.05, 0, 0, 0, CYAN, 'neon'); r.wall(0.024, 0.03, 0.075, 8, 0, 0.022, 0, 0x3a5ab8); r.cyl(0.026, 0.024, 0.006, 8, 0, 0.097, 0, WHITE); r.box(0.052, 0.042, 0.044, 0, 0.106, 0, WHITE); r.shell('rlbdt', 0.042, 0.016, 0.002, 0, 0.12, 0.023, INK); for (const e of [-1, 1]) r.shell('rlbdt', 0.008, 0.008, 0.002, e * 0.011, 0.124, 0.0245, CYAN, 'neon'); r.cyl(0.028, 0.028, 0.012, 8, 0, 0.148, 0, 0x2a3f8a); r.shell('', 0.04, 0.004, 0.02, 0, 0.148, 0.03, 0x2a3f8a); r.tube([-0.026, 0.09, 0], [-0.03, 0.075, 0.045], 0.0065, STEEL, false, 4); r.tube([0.026, 0.09, 0], [0.016, 0.08, 0.05], 0.0065, STEEL, false, 4); r.shell('', 0.034, 0.044, 0.004, -0.02, 0.066, 0.052, 0xfff6d8); r.shell('rlbft', 0.022, 0.004, 0.002, -0.02, 0.09, 0.0495, INK);
  // les deux voyageurs
  for (const [i, X, Z] of [[0, h.cx + s * 0.185, 0.36], [1, h.cx + s * 0.2, 0.445]]) { const G = 0x86dc5a, q = folk(h.K, f, X, Z, -s * (1.2 + i * 0.3), [0xd8dce8, 0xf0b84a][i], { skin: G, bald: true, legs: 0x8a90a8, L: i ? [-0.045, 0.2, 0.02] : [-0.03, 0.1, 0.05], R: i ? [0.045, 0.2, 0.02] : [0.05, 0.17, 0.045] }); q.ball(0.027, 0, 0.17, 0, G, false, 1.15, 0.95, 1); for (const e of [-1, 1]) { q.ball(0.0095, e * 0.013, 0.17, 0.023, INK, false, 0.9, 1.4, 0.7); q.tube([e * 0.012, 0.192, 0], [e * 0.022, 0.218, 0], 0.0025, G, false, 3); q.add(new THREE.OctahedronGeometry(0.0065, 0), e * 0.022, 0.221, 0, 0xffd25a, 'neon'); } }
}

/** De loin : le socle, la silhouette de chaque tour, ses étages allumés, la passerelle */
function far(h: Tower, P: Parts, top: number) {
  const F = new Lean(P, 0, 0, 0, 1, 0), { cx, zc, H, w, hull, glass, k, side: s, neon, tier } = h, v = h.o.v, z = h.zf, sc = !!h.o.scene, kind = v % 3, lit = (g: Lean, x: number, y: number, a: number, b: number, d: number) => g.shell('rlbdt', a, b, 0.002, x, y, d, C.win, true);
  F.shell('b', w, 0.23, 0.5, cx, 0, zc, hull); F.shell('rlbdt', w * 0.6, 0.135, 0.002, cx - s * w * 0.13, 0.04, z + 0.003, C.win, true); F.shell('d', w, 0.018, 0.09, cx, 0.212, z + 0.045, WHITE); F.shell('rlbdt', w, 0.01, 0.002, cx, 0.216, z + 0.0915, neon, 'neon'); for (const e of [-1, 1]) if (!h.free(e)) { const x = e * 0.5, L = Math.abs(x - cx); F.shell('rlb', L, 0.022, 0.104, (x + cx) / 2, YB + 0.07, zc, WHITE); F.shell('rltb', L, 0.07, 0.09, (x + cx) / 2, YB, zc, 0x8ac8e8, true); }
  const n = sc ? 5 : 7, spike = (y: number, L: number) => { if (tier === 3 && !(sc && kind !== 1)) F.wall(0.008, 0.04, L, 4, cx, y, zc, 0xdfe6ec); };
  if (v === 0) { const r = 0.178, st = (PI * 2) / 7; F.cyl(r, r, H - Y0, 7, cx, Y0, zc, glass); for (let i = 0; i < n; i++) { const y = Y0 + ((i + 1) * (H - Y0)) / n, R = r + 0.05 + 0.026 * Math.sin(i * 1.9 + v + k); F.wall(r, R, 0.045, 7, cx, y - 0.045, zc, i % 3 === 2 ? LEAF : hull); for (let j = 0; j < 7; j += 2) arc(h, (j + (i % 2)) * st + 0.08, (j + 1 + (i % 2)) * st - 0.08, r + 0.02, r + 0.02, y - (H - Y0) / n + 0.04, y - 0.06, C.win, true, F); } if (!sc) F.add(new THREE.CircleGeometry(r + 0.05, 7).rotateX(-PI / 2), cx, H + 0.002, zc, LEAF2); spike(H, 0.75); }
  else if (v === 3) { for (const [e, q] of [[-1, 0], [1, 0.22]]) F.shell('b', 0.11, H + 0.09 - q - Y0, 0.11, cx + e * 0.085, Y0, zc - e * 0.05, dk(hull, 0.82)); const m = sc ? 5 : 6, fh = (H - Y0) / m; for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) { const e = (i + j) % 2 ? 1 : -1, g = j ? -1 : 1, Z = zc + g * 0.095, X = cx + e * 0.05; F.shell('b', 0.33, fh * 0.86, 0.15, X, Y0 + i * fh, Z, (i * 2 + j) % 5 === 2 ? POP[k] : hull); lit(F.sub(X, Z, g > 0 ? 0 : PI), 0, Y0 + i * fh + fh * 0.26, 0.22, fh * 0.34, 0.077); } spike(H + 0.1, 0.7); }
  else if (v === 1) { const m = sc ? 5 : 8, fh = (H - Y0) / m; for (let i = 0; i < m; i++) { const a = 0.42 - (i / m) * 0.075, g = F.sub(cx, zc, s * i * ((H - Y0) / h.fh / m) * 0.105 + k * 0.2); g.shell('tb', a, fh, a, 0, Y0 + i * fh, 0, i % 2 ? glass : dk(glass, 0.86)); g.shell('b', a + 0.035, 0.035, a + 0.035, 0, Y0 + (i + 1) * fh - 0.035, 0, hull); for (let j = 0; j < 4; j++) if (j !== (i % 4)) lit(g.sub(0, 0, (j * PI) / 2), 0, Y0 + i * fh + fh * 0.2, a * 0.84, fh * 0.5, a / 2 + 0.002); } spike(H, 0.78); }
  else if (v === 4) { const m = Math.max(4, Math.round((H - Y0) / 0.46)), bh = (H - Y0) / m, M = [hull, 0xc88a5c, 0x4a8088, 0xe8e2d4, h.pop, 0x5a6478]; for (let i = 0; i < m; i++) { const dx = i ? (i % 2 ? 1 : -1) * s * (0.03 + rnd(i, k) * 0.03) : 0, g = F.sub(cx + dx, zc + (i ? (rnd(i, k + 5) - 0.5) * 0.08 : 0), 0), y = Y0 + i * bh; g.shell('b', 0.42, bh, 0.36, 0, y, 0, M[(i + k) % 6]); for (const q of sc ? [0.3] : [0.2, 0.6]) { lit(g, 0, y + bh * q, 0.36, bh * 0.22, 0.182); lit(g.sub(0, 0, PI), 0, y + bh * q, 0.36, bh * 0.22, 0.182); } } spike(H, 0.7); }
  else if (v === 2) { const m = Y0 + (H - Y0) * 0.55, W = cx - s * 0.115; F.shell('b', 0.4, m - Y0 - 0.02, 0.33, cx, Y0, zc, glass); F.shell('', 0.4, H - m - 0.13, 0.33, cx, m + 0.13, zc, glass); F.shell('b', 0.42, 0.02, 0.43, cx, m - 0.02, zc + 0.03, LEAF2); F.ball(0.06, cx + s * 0.08, m + 0.06, zc + 0.08, LEAF); F.shell('tb', 0.06, 0.13, 0.06, cx, m, zc - 0.05, hull); for (const e of [-1, 1]) { F.shell('b', 0.028, H + (e === s ? 0.09 : 0) - Y0, 0.39, cx + e * 0.212, Y0, zc, hull); const g = F.sub(cx, zc, e > 0 ? 0 : PI); for (let i = 0; i < 8; i++) { const y = Y0 + ((i + 0.3) * (H - Y0)) / 8; if (Math.abs(y + 0.08 - m - 0.06) > 0.14) lit(g, 0, y, 0.36, 0.09, 0.167); } } F.shell('bdt', 0.064, m - Y0, 0.008, W, Y0, zc + 0.217, 0xb8e8f8); spike(H, 0.74); }
  else { const m = 6, R = (y: number) => { const t = (y - Y0) / (H - Y0); return 0.178 + 0.075 * Math.sin(Math.PI * (0.22 + t * 0.7)) - t * t * 0.03; }, st = PI / 3; for (let i = 0; i < m; i++) { const y = Y0 + (i * (H - Y0)) / m, t = Y0 + ((i + 1) * (H - Y0)) / m; for (let j = 0; j < 6; j++) { const a = j * st - st / 2; arc(h, a, a + st, R(y), R(t), y, t, (i + j) % 2 ? glass : dk(glass, 0.82), false, F); if ((i + j) % 2) arc(h, a + 0.2, a + st - 0.2, R(y + 0.1) + 0.006, R(t - 0.1) + 0.006, y + 0.1, t - 0.1, C.win, true, F); } if (i && !(sc && i % 2)) F.add(new THREE.CylinderGeometry(R(y) + 0.01, R(y) + 0.01, 0.03, 6, 1, true).rotateY(st / 2), cx, y, zc, i % 2 ? neon : hull, i % 2 ? 'neon' : false); } F.add(new THREE.ConeGeometry(R(H), 0.22, 6, 1, true).rotateY(st / 2), cx, H + 0.11, zc, PALE, true); spike(H + 0.2, 0.58); }
  if (!sc) return;
  if (kind === 0) { const g = new Lean(P, cx, zc, s * 0.25, 1, top); g.wall(0.1, 0.13, 0.27, 6, 0, 0.03, -0.02, PINK, 'neon'); g.ball(0.105, 0, 0.375, 0.03, PINK, 'neon'); for (const e of [-1, 1]) g.add(new THREE.ConeGeometry(0.036, 0.075, 3, 1, true), e * 0.065, 0.48, 0.02, PINK, 'neon'); }
  if (kind === 1) { const x = cx - s * 0.17; for (let i = 0; i < 4; i++) F.shell('b', 0.185, 0.07, 0.09, x, 0.56 + i * 0.13, 0.385, [0xf2c23a, 0xe05a4a, 0x4a8ad8, 0xf4f4f0][i]); F.shell('b', 0.12, 0.008, 0.21, cx + s * 0.09, 0.556, 0.36, WHITE); F.shell('b', 0.07, 0.15, 0.05, cx + s * 0.09, 0.565, 0.36, 0x9a6ab8); F.shell('b', 0.044, 0.12, 0.04, cx + s * 0.235, 0.65, 0.385, RED, 'neon'); }
  if (kind === 2) { const x = cx - s * 0.13; F.wall(0.055, 0.135, 0.045, 7, x, 0.09, 0.355, 0xc4ccd8); F.wall(0.135, 0.05, 0.05, 7, x, 0.04, 0.355, 0x8a92a0); F.cone(0.055, 0.05, 5, x, 0.13, 0.355, 0x9af0d0); F.shell('b', 0.05, 0.15, 0.05, cx + s * 0.09, 0, 0.43, 0x3a5ab8); F.shell('b', 0.05, 0.17, 0.05, cx + s * 0.19, 0, 0.4, 0x86dc5a); }
}

/** La tour de l'âge futuriste (`o.v`, de 0 à 5), haute selon `o.tier` */
export function futureHouse(p: Parts, o: HouseO, K: ModelKit) {
  const x0 = -0.36 - (o.L ? 0.14 : 0), x1 = 0.36 + (o.R ? 0.14 : 0), tier = o.tier ?? 1, k = (o.v + (o.L ? 1 : 0) + (o.R ? 2 : 0)) % 4, f = new Lean(p, 0, 0, 0, 1, 0), zc = -0.04, sc = !!o.scene;
  // (nuancée d'une maison à l'autre : pas de rangées de clones à la même hauteur)
  const h: Tower = { K, f, o, x0, x1, w: x1 - x0, cx: (x0 + x1) / 2, zc, zf: zc + 0.25, H: FUTURE_HOUSE_H[tier] + ((o.v >> 1) % 3) * 0.12, fh: [0.155, 0.165, 0.19, 0.22][tier], tier, k, side: k % 2 ? 1 : -1, glass: GLASS[k], hull: HULL[k], neon: NEON[(k + (o.v > 2 ? 1 : 0)) % 4], pop: POP[k], free: (s) => (s < 0 ? !o.L : !o.R) };
  podium(h, sc && o.v % 3 === 2); for (const e of [-1, 1]) if (!h.free(e)) bridge(h, e); if (k % 2 && !(sc && o.v % 3 === 1)) totem(h);
  const top = [wave, twist, cascade, pods, blocks, obelisk][o.v](h, sc && o.v % 3 === 0); if (sc) { if (o.v % 3 === 0) sceneCat(h, top); else if (o.v % 3 === 1) sceneLight(h); else sceneSaucer(h); }
  if (K.far) far(h, K.far(), top);
}
