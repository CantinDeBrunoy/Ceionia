import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, H, dk, blob, barrel } from './maquette';
import { folk } from './barber';
import { facet } from './garrison';
import { type HouseO, Pitch, bar, bench, bush, cat, climber, cloth, flowerBox, patch, pot, washing } from './housekit';

/**
 * La maison de l'âge industriel (1 × 1, kind `house`, âge 3) façon maquette (lot 11, 24 déc. 2026), façade vers +z. Trois sortes,
 * deux façades par sorte :
 * - la brique : 0, le bow-window et sa brique à losanges ; 3, le pignon à redents et son lierre.
 * - la pierre blonde sous son toit mansardé : 1, le balcon de fer et la marquise ; 4, l'atelier d'artiste et sa grande verrière.
 * - la boutique : 2, la devanture sous son store ; 5, le café, ses trois baies cintrées et ses tables.
 *
 * Une sur dix (`scene`) joue une scène, une par sorte, « le progrès, à l'essai » :
 * - la brique, le phonographe : son pavillon sort par la fenêtre, plus gros que la fenêtre. Le chien écoute son maître, la voisine se
 *   bouche les oreilles, le chat du toit chante aussi.
 * - la pierre, le grand-bi : une roue si haute que son cavalier arrive au balcon, le bouquet à la main. Il ne sait pas en descendre.
 * - la boutique, le chapelier : l'enseigne, un haut-de-forme géant, est tombée sur un passant. Le chapelier lui tend le miroir.
 */
const STONE = 0xe8dfcc, WHITE = 0xf4f0e6, SOOT = 0x7a6e64, GOLD = 0xd8a840, WOOD = 0x6a4a34, BRASS = 0xe0ac44, INK = 0x26262c;
/** Ce qui change avec le tirage : la brique ou la pierre, la porte, le store, les volets */
const BRICK = [0xa85a48, 0x8f5046, 0xbc8a5c, 0xb0664a], BLOND = [0xe6dabf, 0xdccbaa, 0xe9dccb, 0xd8d0c0], DOOR = [0x2c4a3e, 0x7a2a2a, 0x2a3f66, 0x5a2a4a];
/** L'ardoise, à peine différente d'une maison à l'autre (posée au début de chaque dessin) */
const SLATES = [0x7f8798, 0x888a8e, 0x74868e, 0x8a8290]; let SLATE = SLATES[0];
const AWNING = [0xd84a3e, 0x3a6ab8, 0x4a9a60, 0xd89030], SHUTTER = [0x6a8a96, 0x5f8a5f, 0x8a9ab8, 0xa8685a];
/** Plancher de l'étage, haut des murs, hauteur du toit, demi-profondeur ; brisis de la mansarde */
const G0 = 0.262, H1 = 0.5, RH = 0.24, HD = 0.25, MAN = 0.19;

interface Home {
  K: ModelKit; f: Lean; o: HouseO; x0: number; x1: number; w: number; cx: number; zc: number; zf: number; r0: number; r1: number;
  kind: number; k: number; side: number; wall: number; door: number; free: (s: number) => boolean; P: Pitch;
}

/** Fenêtre à guillotine, allumée la nuit : cadre blanc, petits bois, appui et linteau, volets persiennés `sh` */
function sash(g: Lean, x: number, y: number, z: number, w = 0.09, hh = 0.13, sh?: number, head = STONE) {
  g.plate(w + 0.02, hh + 0.02, 0.008, x, y - 0.01, z + 0.005, WHITE); g.shell('rlbdt', w, hh, 0.003, x, y, z + 0.0105, C.win, true);
  bar(g, x, y, x, y + hh, 0.006, z + 0.0135, WHITE); bar(g, x - w / 2, y + hh * 0.5, x + w / 2, y + hh * 0.5, 0.009, z + 0.0137, WHITE);
  g.shell('bd', w + 0.044, 0.014, 0.03, x, y - 0.024, z + 0.015, STONE); if (head) { g.plate(w + 0.04, 0.022, 0.012, x, y + hh + 0.009, z + 0.006, head); facet(g, [[x - 0.008, y + hh + 0.006, z + 0.015], [x + 0.008, y + hh + 0.006, z + 0.015], [x + 0.013, y + hh + 0.037, z + 0.015], [x - 0.013, y + hh + 0.037, z + 0.015]], WHITE); }
  if (sh !== undefined) for (const s of [-1, 1]) { const u = x + s * (w * 0.75 + 0.012); g.plate(w * 0.48, hh + 0.012, 0.009, u, y - 0.006, z + 0.008, sh); for (let k = 0; k < 4; k++) bar(g, u - w * 0.18, y + hh * (0.14 + k * 0.24), u + w * 0.18, y + hh * (0.14 + k * 0.24), 0.008, z + 0.014, dk(sh, 0.8)); }
}
/** Porte à panneaux sous son imposte en éventail, ses marches et sa lanterne à gaz (du côté `l`) */
function entry(h: Home, x: number, l: number, fr = WHITE) {
  const g = h.f, z = h.zf, y = 0.045, c = h.door; g.plate(0.15, 0.175, 0.01, x, y, z + 0.006, fr); g.add(new THREE.CircleGeometry(0.075, 9, 0, PI).scale(1, 0.85, 1), x, y + 0.175, z + 0.011, fr);
  g.plate(0.108, 0.165, 0.012, x, y, z + 0.009, c); g.add(new THREE.CircleGeometry(0.053, 9, 0, PI).scale(1, 0.85, 1), x, y + 0.173, z + 0.0135, C.win, true); for (const a of [-0.03, 0, 0.03]) bar(g, x, y + 0.173, x + a * 1.5, y + 0.216 - Math.abs(a) * 0.35, 0.004, z + 0.0155, fr);
  for (const [u, v, a] of [[-0.024, 0.02, 0.05], [0.024, 0.02, 0.05], [-0.024, 0.085, 0.065], [0.024, 0.085, 0.065]]) g.shell('rlbdt', 0.034, a, 0.003, x + u, y + v, z + 0.0155, dk(c, 1.35)); g.shell('rlbdt', 0.012, 0.012, 0.004, x + 0.043, y + 0.075, z + 0.0165, GOLD);
  g.shell('bd', 0.2, 0.02, 0.09, x, 0, z + 0.045, dk(STONE, 0.8)); g.shell('bd', 0.16, 0.022, 0.05, x, 0.02, z + 0.025, STONE); lantern(g, x + l * 0.105, 0.2, z);
}
function lantern(g: Lean, x: number, y: number, z: number) { g.shell('bd', 0.006, 0.006, 0.04, x, y + 0.044, z + 0.02, IRON); g.shell('bt', 0.022, 0.032, 0.022, x, y, z + 0.036, 0xffd080, true); g.add(new THREE.ConeGeometry(0.021, 0.014, 4, 1, true).rotateY(PI / 4), x, y + 0.039, z + 0.036, IRON); g.shell('rlbfd', 0.02, 0.002, 0.02, x, y - 0.002, z + 0.036, IRON); }

/** Des ardoises sur un pan raide, d'une ligne (haut) à l'autre (bas), sans relief : la mansarde */
function slates(f: Lean, s: number, r0: number, r1: number, y1: number, z1: number, y0: number, z0: number, rows: number, seed: number) {
  const at = (u: number, t: number, n = 0): V3 => [u, y1 + (y0 - y1) * t + n * 0.3, z1 + (z0 - z1) * t + s * n], pw = 0.1;
  for (let j = 0; j < rows; j++) for (let i = 0, u = -0.5 + (j % 2 ? pw * 0.5 : 0); i < 12; i++, u += pw) { const a = i ? Math.max(u, r0) : r0, b = u + pw > r1 - 0.02 ? r1 : u + pw; if (b - a > 0.003) { const q = [at(a, (j + 1) / rows), at(b, (j + 1) / rows), at(b, j / rows), at(a, j / rows)]; facet(f, s > 0 ? q : q.reverse(), dk(SLATE, 0.86 + H(i + j * 13, seed + s) * 0.24)); } if (b >= r1) break; }
  for (let j = 1; j < rows; j++) { const q = [at(r0, j / rows + 0.02, 0.002), at(r1, j / rows + 0.02, 0.002), at(r1, j / rows - 0.02, 0.002), at(r0, j / rows - 0.02, 0.002)]; facet(f, s > 0 ? q : q.reverse(), dk(SLATE, 0.68)); }
}
/** Souche de cheminée sur le mur mitoyen, ses mitrons de terre cuite */
function stack(h: Home, lit = true) {
  const f = h.f, x = h.x1 - 0.075, y = H1 + (h.kind === 1 ? 0.33 : 0.32), z = h.zc - 0.03, c = h.kind === 1 ? dk(h.wall, 0.95) : dk(h.wall, 0.88);
  f.shell('tb', 0.095, 0.24, 0.15, x, y - 0.24, z, c); f.box(0.108, 0.014, 0.163, x, y - 0.045, z, dk(c, 0.8)); f.box(0.118, 0.022, 0.172, x, y, z, STONE);
  for (const d of [-0.048, 0, 0.048]) f.wall(0.0125, 0.017, 0.048, 6, x, y + 0.022, z + d, d ? 0xc0704a : 0xd08a60); if (lit) h.K.smoke(x, y + 0.085, z, 0);
}

/** Le gros œuvre : socle, murs, bandeau, corniche, pignons, l'arrière, et le toit */
function shellOf(h: Home) {
  const { f, x0, x1, w, cx, zc, zf, kind, wall, P } = h, d = 0.5, stone = kind === 1, seed = 800 + h.o.v * 9 + h.k;
  f.shell('b', w + 0.014, 0.045, d + 0.014, cx, 0, zc, SOOT); f.shell('tb', w, H1 - 0.045, d, cx, 0.045, zc, wall);
  const F = f.sub(cx, zf, 0), b = f.sub(cx, zc - 0.25, PI), hw = w / 2, face = (g: Lean, u: number, fill: number, n: number) => {
    // la brique : quelques-unes plus claires ou plus cuites ; la pierre : les joints des assises
    if (stone) for (let y = 0.1; y < H1 - 0.03; y += 0.055) g.shell('rlbdt', u, 0.004, 0.003, 0, y, 0.0005, dk(wall, 0.88));
    else for (let r = 0; r < 14; r++) for (let i = 0, m = Math.round(u / 0.062); i < m; i++) if (H(r * 17 + i, seed + n) < fill) g.shell('rlbdt', 0.046, 0.014, 0.003, -u / 2 + ((i + 0.5 + (r % 2 ? 0.25 : -0.2)) * u) / m, 0.06 + r * 0.031, 0.0005, dk(wall, H(i + r * 5, seed + n + 1) > 0.5 ? 1.16 : 0.8));
  };
  face(F, w - 0.06, 0.2, 0); face(b, w - 0.06, 0.12, 3);
  const trim = stone ? 0xf4ecda : STONE; f.shell('', w + 0.012, 0.02, d + 0.024, cx, G0 - 0.012, zc, stone ? trim : dk(wall, 0.72)); f.shell('', w + 0.012, 0.026, d + 0.036, cx, H1 - 0.024, zc, trim);
  for (let i = 0, n = Math.round(w / 0.07); i < n; i++) F.shell('td', 0.018, 0.016, 0.016, -hw + ((i + 0.5) * w) / n, H1 - 0.04, 0.007, trim);
  // l'arrière : deux ou trois fenêtres en haut, une en bas, la porte de la cour, la descente d'eau
  for (const u of w > 0.9 ? [-0.32, 0, 0.32] : [-0.18, 0.18]) sash(b, u, 0.31, 0, 0.076, 0.12, undefined, 0); sash(b, -hw + 0.16, 0.1, 0, 0.08, 0.11, undefined, 0);
  b.plate(0.13, 0.195, 0.008, hw - 0.15, 0.03, 0.004, WHITE); b.plate(0.1, 0.18, 0.012, hw - 0.15, 0.03, 0.006, dk(h.door, 1.3)); b.shell('rlbdt', 0.07, 0.06, 0.003, hw - 0.15, 0.13, 0.013, C.win, true); b.shell('bd', 0.15, 0.028, 0.06, hw - 0.15, 0, 0.03, dk(STONE, 0.8));
  b.tube([0.055, 0.02, 0.012], [0.055, H1 - 0.03, 0.012], 0.008, 0x5a6268, false, 4);
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1, e = f.sub(x, zc, (s * PI) / 2);
    if (stone) facet(e, [[-0.25, H1, 0], [0.25, H1, 0], [0.19, H1 + MAN, 0], [-0.19, H1 + MAN, 0]], dk(SLATE, 0.9)); else facet(e, [[-HD, H1, 0], [HD, H1, 0], [0, H1 + RH, 0]], wall);
    if (!h.free(s)) continue;
    face(e, d - 0.06, 0.13, s + 6); sash(e, 0.02, 0.32, 0, 0.07, 0.11, undefined, 0); if (!stone) { e.add(new THREE.CircleGeometry(0.042, 10), 0, H1 + 0.09, 0.003, STONE); e.add(new THREE.CircleGeometry(0.03, 10), 0, H1 + 0.09, 0.005, C.win, true); bar(e, -0.03, H1 + 0.09, 0.03, H1 + 0.09, 0.005, 0.007, WHITE); bar(e, 0, H1 + 0.06, 0, H1 + 0.12, 0.005, 0.0072, WHITE); }
    // la chaîne d'angle, une pierre longue, une courte
    for (let i = 0; i < 8; i++) { const a = i % 2 ? 0.058 : 0.036, y = 0.05 + i * 0.055 + (i > 3 ? 0.012 : 0); if (y > H1 - 0.06) continue; F.shell('rlbdt', a, 0.042, 0.003, s * (hw - a / 2), y, 0.002, trim); e.shell('rlbdt', 0.094 - a, 0.042, 0.003, -s * (0.25 - (0.094 - a) / 2), y, 0.002, trim); }
  }
  if (!stone) { P.shingles(7, 0.1, SLATE); P.edges(WHITE, dk(WOOD, 0.8)); P.ridge(0xb0664c, WHITE, 0.024); return; }
  // la mansarde : deux brisis raides, le terrasson, sa crête de fer
  const { r0, r1 } = h, R0 = Math.max(r0, x0 - 0.014), R1 = Math.min(r1, x1 + 0.014), y0 = H1 + 0.004, y1 = H1 + MAN;
  for (const s of [1, -1]) { slates(f, s, R0, R1, y1, zc + s * 0.192, y0, zc + s * 0.256, 4, seed); f.shell('b', R1 - R0, 0.014, 0.016, (R0 + R1) / 2, y1 - 0.004, zc + s * 0.194, dk(SLATE, 0.62)); const q: V3[] = [[R0, y1 + 0.004, zc + s * 0.19], [R1, y1 + 0.004, zc + s * 0.19], [R1, y1 + 0.03, zc], [R0, y1 + 0.03, zc]]; facet(f, s > 0 ? q : q.reverse(), dk(SLATE, s > 0 ? 0.98 : 0.9)); }
  for (const s of [-1, 1]) { const x = s < 0 ? R0 : R1, q: V3[] = [[x, y1 + 0.004, zc + s * 0.19], [x, y1 + 0.004, zc - s * 0.19], [x, y1 + 0.03, zc]]; facet(f, q, dk(SLATE, 0.8)); const t: V3[] = [[x, y0, zc + s * 0.256], [x, y0, zc - s * 0.256], [x, y1 + 0.004, zc - s * 0.192], [x, y1 + 0.004, zc + s * 0.192]]; facet(f, t, dk(SLATE, 0.86)); }
}
/** Lucarne de la mansarde : devant de pierre, fenêtre, petit fronton cintré */
function dormer(f: Lean, x: number, zf: number, w = 0.1, pale = 0xf4ecda) {
  const z = zf - 0.01, y = H1 + 0.012; f.shell('bdt', w, 0.125, 0.07, x, y, z - 0.035, pale); f.shell('rlbdt', w * 0.62, 0.08, 0.003, x, y + 0.026, z + 0.002, C.win, true); bar(f, x, y + 0.026, x, y + 0.106, 0.006, z + 0.005, WHITE); bar(f, x - w * 0.31, y + 0.066, x + w * 0.31, y + 0.066, 0.006, z + 0.0052, WHITE);
  f.shell('d', w + 0.02, 0.01, 0.09, x, y + 0.122, z - 0.035, pale); f.add(new THREE.CylinderGeometry(w * 0.58, w * 0.58, 0.09, 8, 1, false, -PI / 2, PI).rotateX(-PI / 2).scale(1, 0.6, 1), x, y + 0.13, z - 0.035, dk(SLATE, 0.8)); f.add(new THREE.CircleGeometry(w * 0.46, 8, 0, PI).scale(1, 0.6, 1), x, y + 0.13, z + 0.0115, pale);
}
/** Garde-corps de fer forgé, de `a` à `b` */
function rail(f: Lean, a: number, b: number, y: number, z: number, deep: number, hh = 0.055) {
  const n = Math.max(3, Math.round((b - a) / 0.045)); for (const t of [0.004, hh]) f.shell('d', b - a, 0.006, 0.006, (a + b) / 2, y + t, z + deep, INK);
  for (let i = 0; i <= n; i++) f.shell('tbd', 0.006, hh, 0.006, a + ((b - a) * i) / n, y, z + deep, INK); for (let i = 0; i < n; i++) f.shell('rlbdt', 0.018, 0.018, 0.002, a + ((b - a) * (i + 0.5)) / n, y + hh * 0.42, z + deep, INK, false, PI / 4);
  for (const x of [a, b]) f.shell('bd', 0.006, 0.006, deep, x, y + hh, z + deep / 2, INK);
}

/** 0, la brique : le bow-window, les losanges de brique claire, le petit porche */
function bow(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s } = h, z = h.zf, x = cx - s * w * 0.2, dx = cx + s * w * 0.24, a = 0.085, b = 0.135, q = 0.062;
  const P: [number, number][] = [[-b, 0.006], [-a, q], [a, q], [b, 0.006]];
  const wrap = (y0: number, y1: number, c: number, out = 0, glow = false, pad = 0) => { for (let i = 0; i < 3; i++) { const A = P[i], B = P[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (B[1] - A[1]) / L, nz = -(B[0] - A[0]) / L, tx = ((B[0] - A[0]) / L) * pad, tz = ((B[1] - A[1]) / L) * pad, o = -out; facet(f, [[x + A[0] + tx + nx * o, y0, z + A[1] + tz + nz * o], [x + B[0] - tx + nx * o, y0, z + B[1] - tz + nz * o], [x + B[0] - tx + nx * o, y1, z + B[1] - tz + nz * o], [x + A[0] + tx + nx * o, y1, z + A[1] + tz + nz * o]], c, glow); } };
  wrap(0, 0.09, h.wall); wrap(0.09, 0.225, WHITE); wrap(0.105, 0.208, C.win, 0.002, true, 0.013); wrap(0.152, 0.16, WHITE, 0.003); bar(f, x, 0.105, x, 0.208, 0.007, z + q + 0.004, WHITE);
  facet(f, [[x - b - 0.012, 0.09, z], [x - a - 0.008, 0.09, z + q + 0.014], [x + a + 0.008, 0.09, z + q + 0.014], [x + b + 0.012, 0.09, z]], STONE); wrap(0.078, 0.09, STONE, 0.012);
  // son toit à trois pans
  const T: V3[] = [[x - b - 0.016, 0.222, z], [x - a - 0.01, 0.222, z + q + 0.018], [x + a + 0.01, 0.222, z + q + 0.018], [x + b + 0.016, 0.222, z]], U: V3[] = [[x - 0.09, 0.282, z], [x - 0.07, 0.282, z + 0.012], [x + 0.07, 0.282, z + 0.012], [x + 0.09, 0.282, z]];
  for (let i = 0; i < 3; i++) facet(f, [T[i], T[i + 1], U[i + 1], U[i]], dk(SLATE, [0.88, 1.04, 0.94][i])); wrap(0.212, 0.224, WHITE, 0.01);
  for (const u of [x, dx]) if (!(scene && u === x)) sash(f, u, 0.325, z, 0.088, 0.12);
  // les losanges
  const m = (x + dx) / 2, pale = 0xe2c89a; for (const y of [0.355, 0.42]) for (const e of [-1, 1]) { bar(f, m - 0.045, y, m, y + e * 0.032, 0.01, z + 0.003, pale); bar(f, m, y + e * 0.032, m + 0.045, y, 0.01, z + 0.003, pale); }
  entry(h, dx, -s); f.shell('d', 0.19, 0.014, 0.085, dx, 0.262, z + 0.044, WHITE); for (const e of [-1, 1]) { f.tube([dx + e * 0.082, 0.205, z + 0.004], [dx + e * 0.082, 0.262, z + 0.07], 0.006, WHITE, false, 4); const r: V3[] = [[dx, 0.325, z + 0.09], [dx + e * 0.105, 0.272, z + 0.09], [dx + e * 0.105, 0.272, z], [dx, 0.325, z]]; facet(f, e > 0 ? r : r.reverse(), dk(SLATE, e > 0 ? 1 : 0.9)); }
  facet(f, [[dx - 0.095, 0.274, z + 0.088], [dx + 0.095, 0.274, z + 0.088], [dx, 0.32, z + 0.088]], WHITE); f.add(new THREE.CircleGeometry(0.012, 6), dx, 0.29, z + 0.0895, AWNING[k]);
  if (!scene) { flowerBox(f, dx, 0.31, z + 0.012, 0.1, k); flowerBox(f, x, 0.31, z + 0.012, 0.1, k + 2); bush(f, cx + s * 0.02, z + 0.04, 0.03); }
}
/** Lucarne à fronton posée dans le toit d'ardoise */
function peak(h: Home, x: number, w = 0.12) {
  const f = h.f, z = h.zf + 0.004, y = H1 + 0.022, t = y + 0.12, a = w / 2; facet(f, [[x - a, y, z], [x + a, y, z], [x + a, t, z], [x, t + 0.055, z], [x - a, t, z]], WHITE); f.shell('rlbdt', w * 0.55, 0.075, 0.003, x, y + 0.03, z + 0.002, C.win, true); bar(f, x, y + 0.03, x, y + 0.105, 0.006, z + 0.005, WHITE);
  for (const s of [-1, 1]) { const q: V3[] = [[x + s * a, y, z], [x + s * a, y, z - 0.15], [x + s * a, t, z - 0.15], [x + s * a, t, z]]; facet(f, s > 0 ? q : q.reverse(), dk(h.wall, 0.95)); const r: V3[] = [[x, t + 0.078, z + 0.022], [x + s * (a + 0.024), t - 0.006, z + 0.022], [x + s * (a + 0.024), t - 0.006, z - 0.15], [x, t + 0.078, z - 0.15]]; facet(f, s > 0 ? r : r.reverse(), dk(SLATE, s > 0 ? 1.02 : 0.9)); const e: V3[] = [[x, t + 0.056, z + 0.0225], [x + s * (a + 0.024), t - 0.026, z + 0.0225], [x + s * (a + 0.024), t - 0.005, z + 0.0225], [x, t + 0.079, z + 0.0225]]; facet(f, s > 0 ? e : e.reverse(), WHITE); }
}
/** 3, la brique : le pignon à redents, la baie de l'étage, le lierre */
function stepped(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s } = h, z = h.zf, x = cx + s * w * 0.13, W = [0.34, 0.25, 0.16, 0.075], c = h.wall;
  f.shell('bd', 0.34, H1 - 0.05, 0.022, x, 0.05, z + 0.011, c); for (let i = 0; i < 4; i++) { const y = H1 + i * 0.066, a = W[i]; f.shell('b', a, 0.066, 0.05, x, y, z - 0.003, c); f.shell('', a + 0.012, 0.012, 0.06, x, y + 0.062, z - 0.003, STONE); }
  // derrière lui, son toit à lui, jusqu'au faîte du grand
  for (const e of [-1, 1]) { const q: V3[] = [[x, H1 + RH + 0.02, z - 0.02], [x + e * 0.17, H1 + 0.03, z - 0.02], [x + e * 0.17, H1 + 0.03, z - 0.16], [x, H1 + RH + 0.02, h.zc - 0.02]]; facet(f, e > 0 ? q : q.reverse(), dk(SLATE, e > 0 ? 1.02 : 0.88)); }
  const zz = z + 0.022; f.add(new THREE.CircleGeometry(0.044, 10), x, H1 + 0.085, zz + 0.002, STONE); f.add(new THREE.CircleGeometry(0.032, 10), x, H1 + 0.085, zz + 0.004, C.win, true); bar(f, x - 0.032, H1 + 0.085, x + 0.032, H1 + 0.085, 0.006, zz + 0.006, WHITE); bar(f, x, H1 + 0.053, x, H1 + 0.117, 0.006, zz + 0.0062, WHITE);
  for (const y of [0.268, 0.285, H1 - 0.02]) f.plate(0.34, 0.009, 0.004, x, y, zz + 0.001, y > 0.4 ? STONE : 0xe2c89a); f.shell('rlbdt', 0.05, 0.022, 0.003, x, H1 + 0.155, zz + 0.002, STONE);
  if (!scene) sash(f, x, 0.315, zz, 0.17, 0.125); else sash(f, x + s * 0.085, 0.315, zz, 0.08, 0.125); if (!scene) for (const e of [-1, 1]) bar(f, x + e * 0.0425, 0.315, x + e * 0.0425, 0.44, 0.005, zz + 0.0138, WHITE);
  const g: Home = { ...h, zf: zz }; entry(g, x, -s); const u = cx - s * w * 0.27; sash(f, u, 0.1, z, 0.09, 0.125); sash(f, u, 0.32, z, 0.085, 0.12); if (w > 0.9) sash(f, cx + s * w * 0.4, 0.1, z, 0.07, 0.12);
  climber(f, x - s * 0.205, 0.02, 0.44, z + 0.004, s * 0.2, k === 2 ? 2 : undefined, 5); climber(f, x - s * 0.21, 0.02, 0.25, z + 0.009, -s * 0.5, undefined, 9);
  if (!scene) { flowerBox(f, x, 0.295, zz + 0.012, 0.19, k); for (const e of [-1, 1]) { f.wall(0.03, 0.022, 0.034, 6, x + e * 0.125, 0, zz + 0.05, dk(STONE, 0.9)); f.cone(0.028, 0.11, 6, x + e * 0.125, 0.032, zz + 0.05, 0x4f8a4a); } }
}
/** 1, la pierre blonde : persiennes, balcon de fer, marquise de verre, trois lucarnes */
function townhouse(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s } = h, z = h.zf, sh = SHUTTER[k], u = w > 0.9 ? 0.32 : 0.235;
  for (const e of [-1, 1]) { sash(f, cx + e * u, 0.085, z, 0.078, 0.135, sh); sash(f, cx + e * u, 0.3, z, 0.078, 0.15, sh); dormer(f, cx + e * u, z); }
  f.plate(0.12, 0.19, 0.008, cx, 0.285, z + 0.005, 0xf4ecda); f.shell('rlbdt', 0.09, 0.175, 0.003, cx, 0.285, z + 0.0105, C.win, true); bar(f, cx, 0.285, cx, 0.46, 0.008, z + 0.0135, WHITE); for (const y of [0.34, 0.4]) bar(f, cx - 0.045, y, cx + 0.045, y, 0.006, z + 0.0137, WHITE);
  f.add(new THREE.CircleGeometry(0.042, 10).scale(1, 0.85, 1), cx, H1 + 0.09, z - 0.018, 0xf4ecda); f.add(new THREE.CircleGeometry(0.03, 10).scale(1, 0.85, 1), cx, H1 + 0.09, z - 0.0165, C.win, true);
  entry(h, cx, s, 0xf4ecda);
  // la marquise en éventail, et le balcon sur ses consoles
  for (let i = 0; i < 5; i++) { const a = cx - 0.115 + i * 0.046, b = a + 0.046, m = (v: number) => 0.012 + 0.09 * Math.sqrt(1 - ((v - cx) / 0.15) ** 2); cloth(f, [[a, 0.25, z + m(a)], [b, 0.25, z + m(b)], [b, 0.27, z + 0.005], [a, 0.27, z + 0.005]], i % 2 ? 0xbcd4dc : 0xa8c4d0, 0.8); facet(f, [[a, 0.238, z + m(a)], [b, 0.238, z + m(b)], [b, 0.252, z + m(b)], [a, 0.252, z + m(a)]], INK); }
  const L = w * 0.42; f.shell('d', L * 2, 0.014, 0.075, cx, 0.272, z + 0.038, 0xf4ecda); rail(f, cx - L, cx + L, 0.286, z, 0.072); for (const e of [-1, 1]) f.shell('d', 0.022, 0.03, 0.04, cx + e * L * 0.78, 0.242, z + 0.02, 0xe2d6bc);
  if (!scene) for (const e of [-1, 1]) { flowerBox(f, cx + e * u, 0.292, z + 0.03, 0.12, k + e + 1, 0x5a7a5a); f.wall(0.026, 0.02, 0.034, 6, cx + e * 0.12, 0, z + 0.05, dk(STONE, 0.85)); f.ball(0.034, cx + e * 0.12, 0.06, z + 0.05, 0x5f9a4a); }
}
/** 4, la pierre blonde : l'atelier d'artiste, sa verrière dans la mansarde */
function studio(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s } = h, z = h.zf, u = w > 0.9 ? 0.32 : 0.235, a = 0.2, x = cx - s * 0.06, y0 = H1 + 0.012, y1 = H1 + MAN + 0.05, dx = cx + s * u;
  // la verrière : la cage de fer, ses carreaux allumés, ses joues d'ardoise
  const at = (e: number, t: number, n = 0): V3 => [e, y0 + (y1 - y0) * t, h.zf + 0.012 - t * 0.075 + n]; facet(f, [at(x - a, 0), at(x + a, 0), at(x + a, 1), at(x - a, 1)], C.win, true);
  for (let i = 0; i <= 5; i++) { const e = x - a + (i * 2 * a) / 5; facet(f, [at(e - 0.005, 0, 0.004), at(e + 0.005, 0, 0.004), at(e + 0.005, 1, 0.004), at(e - 0.005, 1, 0.004)], INK); } for (const t of [0.02, 0.36, 0.68, 0.98]) facet(f, [at(x - a, t - 0.022, 0.005), at(x + a, t - 0.022, 0.005), at(x + a, t + 0.022, 0.005), at(x - a, t + 0.022, 0.005)], INK);
  for (const e of [-1, 1]) { const q: V3[] = [[x + e * a, y0, h.zf + 0.012], [x + e * a, y0, h.zc], [x + e * a, y1, h.zc], [x + e * a, y1, h.zf - 0.063]]; facet(f, e > 0 ? q : q.reverse(), dk(SLATE, 0.92)); } f.shell('b', a * 2 + 0.03, 0.014, 0.2, x, y1, h.zf - 0.155, dk(SLATE, 0.66));
  const free = cx + s * (w / 2 - 0.1); dormer(f, free, z, 0.09);
  // l'étage : trois portes-fenêtres et leurs balconnets
  for (const e of [-1, 0, 1]) { const c = cx + e * u; f.plate(0.1, 0.185, 0.008, c, 0.283, z + 0.005, 0xf4ecda); f.shell('rlbdt', 0.074, 0.165, 0.003, c, 0.288, z + 0.0105, C.win, true); bar(f, c, 0.288, c, 0.453, 0.007, z + 0.0135, WHITE); bar(f, c - 0.037, 0.4, c + 0.037, 0.4, 0.006, z + 0.0137, WHITE); if (e || !scene) { f.shell('d', 0.125, 0.012, 0.045, c, 0.27, z + 0.023, 0xf4ecda); rail(f, c - 0.058, c + 0.058, 0.282, z, 0.042, 0.045); if (e !== s) flowerBox(f, c, 0.286, z + 0.006, 0.08, k + e + 2, 0x5a7a5a); } }
  if (scene) { f.shell('d', 0.17, 0.012, 0.06, cx, 0.27, z + 0.03, 0xf4ecda); rail(f, cx - 0.08, cx + 0.08, 0.282, z, 0.057, 0.045); }
  entry(h, dx, -s, 0xf4ecda); for (const e of [0, -s]) sash(f, cx + e * u, 0.09, z, 0.09, 0.135, undefined, 0xf4ecda);
  // le chevalet et la toile qui sèche devant l'atelier
  if (!scene) { const e = cx - s * 0.12, zz = z + 0.09; for (const q of [-1, 1]) f.tube([e + q * 0.04, 0, zz + 0.02], [e, 0.15, zz - 0.012], 0.005, WOOD, false, 4); f.tube([e, 0, zz - 0.06], [e, 0.15, zz - 0.012], 0.005, WOOD, false, 4); const p = (v: number, y: number): V3 => [e + v, y, zz + 0.016 - (y - 0.05) * 0.2]; facet(f, [p(-0.055, 0.05), p(0.055, 0.05), p(0.055, 0.135), p(-0.055, 0.135)], WHITE); facet(f, [p(0.055, 0.05), p(-0.055, 0.05), p(-0.055, 0.135), p(0.055, 0.135)], 0xc8b088);
    const t = (v: number, y: number): V3 => { const q = p(v, y); q[2] += 0.002; return q; }; facet(f, [t(-0.047, 0.057), t(0.047, 0.057), t(0.047, 0.085), t(-0.047, 0.078)], [0x5f9a4a, 0x3a6ab0, 0xd8a840, 0x4a7a6a][k]); facet(f, [t(-0.047, 0.08), t(0.047, 0.087), t(0.047, 0.128), t(-0.047, 0.128)], [0x8ac4e0, 0xf0b070, 0x8ab8e0, 0xe8a0a0][k]); f.add(new THREE.CircleGeometry(0.01, 7), e + 0.02, 0.112, zz + 0.0075, 0xf6e080); pot(f, e + s * 0.1, zz - 0.03, 1.1, k); }
}
/** Une vitrine garnie, selon le tirage : gâteaux, jouets, livres, bocaux */
function goods(h: Home, x: number, w: number, y: number, z: number) {
  const f = h.f; for (let i = 0; i < 5; i++) { const u = x + ((i - 2) * w) / 5.6, c = [0xd84a3e, 0xf2c23a, 0x3c7fd8, 0x4fa860, 0xe88ac0][(i + h.k) % 5];
    if (h.k === 0) { f.wall(0.016, 0.019, 0.018, 7, u, y, z, i % 2 ? 0xf6e6d0 : 0x8a5030); f.ball(0.011, u, y + 0.022, z, c); } else if (h.k === 1) { f.ball(0.017, u, y + 0.017, z, c); } else if (h.k === 2) f.shell('bd', 0.03, 0.034 + (i % 2) * 0.012, 0.014, u, y, z, c); else { f.wall(0.013, 0.013, 0.03, 6, u, y, z, c); f.wall(0.009, 0.013, 0.008, 6, u, y + 0.03, z, STONE); } }
}
/** Bandeau d'enseigne : des lettres d'or illisibles, une par trait */
function board(f: Lean, x: number, y: number, z: number, w: number, n: number, c: number) { f.shell('bd', w, 0.046, 0.016, x, y, z + 0.008, c); f.shell('d', w + 0.03, 0.01, 0.03, x, y + 0.046, z + 0.015, dk(c, 0.8)); for (let i = 0; i < n; i++) f.shell('rlbdt', 0.018, 0.024, 0.002, x + (i - (n - 1) / 2) * 0.03, y + 0.011, z + 0.0175, GOLD); }
/** 2, la boutique : devanture peinte, store rayé, enseigne pendue */
function shop(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s } = h, z = h.zf, c = h.door, L = w * 0.92, vx = cx - s * w * 0.13, vw = w * 0.52, dx = cx + s * w * 0.31;
  f.shell('bdt', L, 0.2, 0.024, cx, 0.03, z + 0.012, c); f.shell('rlbdt', vw, 0.125, 0.003, vx, 0.075, z + 0.0255, C.win, true); f.shell('d', vw + 0.03, 0.012, 0.04, vx, 0.06, z + 0.03, dk(c, 0.75)); for (let i = 0; i <= 3; i++) bar(f, vx - vw / 2 + (i * vw) / 3, 0.075, vx - vw / 2 + (i * vw) / 3, 0.2, i % 3 ? 0.006 : 0.014, z + 0.0285, dk(c, 1.4)); goods(h, vx, vw, 0.074, z + 0.04);
  f.shell('rlbdt', 0.09, 0.165, 0.003, dx, 0.035, z + 0.0255, dk(c, 1.4)); f.shell('rlbdt', 0.062, 0.095, 0.003, dx, 0.095, z + 0.0275, C.win, true); f.shell('bd', 0.13, 0.026, 0.06, dx, 0, z + 0.05, STONE); for (const e of [-1, 1]) f.shell('bd', 0.03, 0.2, 0.012, cx + e * (L / 2 - 0.015), 0.03, z + 0.03, dk(c, 1.4)); board(f, cx, 0.212, z + 0.016, L, w > 0.9 ? 9 : 7, dk(c, 0.8));
  const n = 7, A = vx - vw / 2 - 0.02, B = (vw + 0.04) / n; for (let i = 0; i < n; i++) { const q = i % 2 ? WHITE : AWNING[k], a = A + i * B, b = a + B, zz = z + (scene ? 0.1 : 0.15); cloth(f, [[a, 0.166, zz], [b, 0.166, zz], [b, 0.21, z + 0.03], [a, 0.21, z + 0.03]], q, 0.65); facet(f, [[a, 0.152, zz], [b, 0.152, zz], [b, 0.166, zz], [a, 0.166, zz]], dk(q, 0.9)); }
  for (const e of [-1, 1]) { const u = cx + e * (w > 0.9 ? 0.29 : 0.21); sash(f, u, 0.325, z, 0.088, 0.12); flowerBox(f, u, 0.31, z + 0.012, 0.11, k + e + 1, WOOD); } peak(h, cx - s * w * 0.02);
  const u = cx + s * w * 0.43; f.shell('bd', 0.007, 0.007, 0.11, u, 0.335, z + 0.055, INK); if (scene) { f.tube([u, 0.335, z + 0.1], [u + 0.012, 0.29, z + 0.104], 0.003, INK, false, 3); return; }
  f.add(new THREE.CylinderGeometry(0.032, 0.032, 0.01, 10).rotateZ(PI / 2), u, 0.29, z + 0.075, AWNING[(k + 1) % 4]); f.add(new THREE.CylinderGeometry(0.017, 0.017, 0.013, 8).rotateZ(PI / 2), u, 0.29, z + 0.075, GOLD); if (w > 0.9 || k % 2) { f.box(0.06, 0.05, 0.05, dx + s * 0.075, 0, z + 0.07, 0xb48a5e, false, 0, 0.2); f.ball(0.022, dx + s * 0.075, 0.055, z + 0.07, AWNING[k]); }
}
/** 5, le café : trois baies cintrées, deux tables et leurs chaises, un tonneau */
function cafe(h: Home, scene: boolean) {
  const { f, cx, w, k } = h, z = h.zf, c = h.door, L = w * 0.92, a = L / 3; f.shell('bdt', L, 0.2, 0.02, cx, 0.03, z + 0.01, c);
  for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * a, r = a * 0.36, hh = i === 1 ? 0.115 : 0.075, y = 0.035 + (i === 1 ? 0 : 0.04); f.shell('rlbdt', r * 2 + 0.02, hh, 0.003, x, y, z + 0.0215, dk(c, 1.45)); f.add(new THREE.CircleGeometry(r + 0.01, 9, 0, PI).scale(1, 0.056 / r, 1), x, 0.15, z + 0.0225, dk(c, 1.45)); f.shell('rlbdt', r * 2 - 0.006, hh, 0.003, x, y + 0.004, z + 0.0235, C.win, true); f.add(new THREE.CircleGeometry(r - 0.003, 9, 0, PI).scale(1, 0.046 / r, 1), x, 0.153, z + 0.025, C.win, true); bar(f, x, y, x, 0.196, 0.006, z + 0.0275, dk(c, 1.45)); bar(f, x - r, 0.152, x + r, 0.152, 0.007, z + 0.0277, dk(c, 1.45)); }
  f.shell('bd', 0.16, 0.026, 0.06, cx, 0, z + 0.05, STONE); board(f, cx, 0.212, z + 0.012, L, w > 0.9 ? 9 : 7, dk(c, 0.8)); for (const e of [-1, 1]) lantern(f, cx + e * a / 2, 0.15, z + 0.018);
  for (const e of w > 0.9 ? [-1, 0, 1] : [-1, 1]) sash(f, cx + e * (w > 0.9 ? 0.31 : 0.2), 0.32, z, 0.085, 0.125, SHUTTER[k]);
  for (const u of [-0.2, 0.16]) { const m = cx + u * w; h.P.flat(1, m - 0.05, m + 0.05, 0.1, 0.22, 0.052, 0.052, WHITE); h.P.flat(1, m - 0.04, m + 0.04, 0.11, 0.21, 0.054, 0.054, C.win, true); h.P.flat(1, m - 0.004, m + 0.004, 0.11, 0.21, 0.056, 0.056, WHITE); }
  if (scene) return;
  for (const e of [-1, 1]) { const x = cx + e * (w * 0.3), zz = z + 0.125; f.cyl(0.036, 0.036, 0.007, 9, x, 0.075, zz, e > 0 ? WHITE : AWNING[k]); f.wall(0.005, 0.005, 0.075, 4, x, 0, zz, INK); f.wall(0.006, 0.024, 0.01, 6, x, 0, zz, INK); f.wall(0.009, 0.007, 0.016, 6, x - 0.012, 0.082, zz + 0.006, WHITE); f.wall(0.004, 0.008, 0.026, 5, x + 0.012, 0.082, zz - 0.006, 0x3a6a4a);
    for (const q of [-1, 1]) { const g = f.sub(x + q * 0.068, zz, q > 0 ? -PI / 2 : PI / 2); g.shell('', 0.034, 0.006, 0.034, 0, 0.045, 0, AWNING[(k + 1) % 4]); for (const u of [-1, 1]) { g.shell('tb', 0.005, 0.1, 0.005, u * 0.014, 0, -0.015, INK); g.shell('tb', 0.005, 0.045, 0.005, u * 0.014, 0, 0.014, INK); } g.shell('b', 0.034, 0.03, 0.005, 0, 0.07, -0.015, AWNING[(k + 1) % 4]); } }
  pot(f, cx - 0.09, z + 0.045, 1, k); pot(f, cx + 0.09, z + 0.045, 1, k + 1);
}
/** La cour de derrière, une sur quatre : le charbon, le potager, la corde à linge, la cabane au fond du jardin */
function yard(h: Home) {
  const b = h.f.sub(h.cx, h.zc - 0.25, PI), q = (h.o.v + h.k) % 4;
  if (q === 0) { b.shell('b', 0.17, 0.1, 0.012, -0.1, 0, 0.018, WOOD); for (const e of [-1, 1]) b.shell('b', 0.012, 0.075, 0.1, -0.1 + e * 0.08, 0, 0.065, WOOD); b.add(new THREE.ConeGeometry(0.07, 0.07, 7, 1, true), -0.1, 0.035, 0.062, 0x33333a); for (let i = 0; i < 4; i++) b.add(new THREE.OctahedronGeometry(0.014, 0), -0.14 + i * 0.035, 0.012, 0.115 + (i % 2) * 0.012, 0x3e3e46); barrel(b, 0.02, 0, 0.05, 0.034, 0.085); }
  else if (q === 1) { patch(b, -0.05, 0.1, 0.24, h.k); pot(b, -0.22, 0.09, 1.1, h.k); }
  else if (q === 2) washing(b, -0.07, 0.12, 0.42, h.k, 0x8a8a8a);
  else { b.shell('b', 0.1, 0.19, 0.09, -0.2, 0, 0.07, 0x9a7048); b.shell('', 0.13, 0.012, 0.125, -0.2, 0.193, 0.072, dk(SLATE, 0.8), false, 0.1); b.plate(0.07, 0.15, 0.008, -0.2, 0.012, 0.118, 0xb48a5e); for (const e of [-1, 1]) b.add(new THREE.CircleGeometry(0.0075, 6), -0.2 + e * 0.006, 0.128, 0.1235, 0x3a2a20); facet(b, [[-0.213, 0.126, 0.1235], [-0.2, 0.108, 0.1235], [-0.187, 0.126, 0.1235]], 0x3a2a20); bench(b, -0.04, 0.05, 0.13); }
}
/** Le devant clos, quand la maison ne donne pas sur la rue : muret, grille de fonte, buis */
function court(h: Home, gx: number) {
  const f = h.f, c = h.kind === 1 ? h.wall : dk(h.wall, 0.95), z = 0.455; f.shell('rlbdf', h.w, 0.004, 0.2, h.cx, 0, h.zf + 0.12, 0xb8b0a0);
  for (const [a, b] of [[h.x0, gx - 0.075], [gx + 0.075, h.x1]]) if (b - a > 0.03) { f.shell('b', b - a, 0.034, 0.024, (a + b) / 2, 0, z, c); f.shell('b', b - a, 0.008, 0.03, (a + b) / 2, 0.034, z, STONE); const n = Math.max(1, Math.round((b - a) / 0.05)); for (let i = 0; i <= n; i++) f.shell('b', 0.006, 0.055, 0.006, a + 0.006 + ((b - a - 0.012) * i) / n, 0.042, z, INK); f.shell('b', b - a, 0.006, 0.006, (a + b) / 2, 0.082, z, INK); }
  for (const e of [-1, 1]) { const x = h.cx + e * h.w * 0.42; if (Math.abs(x - gx) > 0.11) bush(f, x, 0.405, 0.036, e > 0 ? 0x5f9a4a : 0x6aa04e); }
}

/** La brique : le phonographe à la fenêtre, le chien qui écoute, la voisine et le chat */
function scenePhono(h: Home) {
  const f = h.f, s = h.side, z = h.zf, x = h.o.v ? h.cx + s * h.w * 0.13 - s * 0.045 : h.cx - s * h.w * 0.2, y = 0.37, zz = h.o.v ? z + 0.022 : z;
  if (!h.o.v) { f.plate(0.108, 0.14, 0.008, x, 0.315, zz + 0.005, WHITE); f.shell('rlbdt', 0.088, 0.12, 0.003, x, 0.325, zz + 0.0105, C.win, true); f.shell('bd', 0.132, 0.014, 0.03, x, 0.301, zz + 0.015, STONE); }
  // le pavillon : cuivre dehors, rouge dedans, ses pétales
  const R: [number, number, number, number][] = [[0, y + 0.005, zz, 0.014], [0, y + 0.015, zz + 0.06, 0.026], [0, y - 0.005, zz + 0.115, 0.052], [0, y - 0.04, zz + 0.16, 0.1], [0, y - 0.055, zz + 0.172, 0.128]], n = 10, T = [0.05, 0.1, -0.35, -0.62, -0.7];
  const at = (i: number, j: number): V3 => { const [u, yy, d, r] = R[i], a = (j / n) * PI * 2, q = i === 4 && j % 2 ? r * 0.9 : r; return [x + u + Math.cos(a) * q, yy + Math.sin(a) * q * Math.cos(T[i]), d + Math.sin(a) * q * Math.sin(-T[i])]; };
  for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; facet(f, [...q].reverse(), dk(BRASS, 0.86 + (j % 2) * 0.2)); if (i) facet(f, q, dk(0xb83a3a, (j % 2 ? 1 : 0.86) * (0.55 + i * 0.13))); }
  // les notes qui s'envolent
  for (const [u, v, d] of [[-0.17, 0.42, 0.18], [0.165, 0.37, 0.2], [0.12, 0.49, 0.14]]) { const X = x + u, Z = zz + d - 0.03; f.ball(0.014, X, v, Z, INK, false, 1.2, 0.85, 0.7); f.shell('tb', 0.005, 0.055, 0.005, X + 0.013, v, Z, INK); f.shell('', 0.024, 0.01, 0.005, X + 0.024, v + 0.047, Z, INK, false, -0.35); }
  // le chien assis, la tête penchée
  const d = f.sub(x + s * 0.02, 0.45, s > 0 ? PI / 2 + 0.5 : PI / 2 - 0.5, 1.5), W = 0xf4efe4; d.add(new THREE.BoxGeometry(0.032, 0.06, 0.034), -0.004, 0.034, 0, W, false, 0.35); d.add(new THREE.BoxGeometry(0.032, 0.03, 0.03), 0.014, 0.083, 0, W, false, 0, 0.35); d.add(new THREE.BoxGeometry(0.02, 0.014, 0.017), 0.036, 0.08, 0.002, W, false, 0, 0.35); d.box(0.007, 0.008, 0.009, 0.045, 0.08, 0.002, INK);
  for (const e of [-1, 1]) { d.box(0.01, 0.04, 0.01, 0.014, 0, e * 0.01, W); d.shell('', 0.014, 0.022, 0.006, 0.006, 0.07 + (e > 0 ? 0.008 : 0), e * 0.018, 0x3a2a24); } d.wall(0.02, 0.021, 0.007, 6, 0.008, 0.06, 0, 0xc8402e); d.tube([-0.018, 0.01, 0], [-0.045, 0.02, 0.01], 0.005, W, false, 4);
  // la voisine se bouche les oreilles, son panier lâché
  const v = h.o.v ? h.cx - s * h.w * 0.33 : h.cx + s * h.w * 0.02, c = [0x7a5a9a, 0x3a7a8a, 0xa84a5a, 0x5a7a4a][h.k]; const g = folk(h.K, f, v, 0.41, (v < x ? 1 : -1) * 0.5, c, { skirt: dk(c, 0.8), apron: WHITE, hair: 0x8a5a3a, L: [-0.026, 0.158, 0.012], R: [0.026, 0.158, 0.012] }); g.ball(0.015, 0, 0.19, -0.01, 0x8a5a3a); f.wall(0.026, 0.02, 0.026, 7, v - s * 0.07, 0, 0.455, 0xc8a060); for (let i = 0; i < 3; i++) f.ball(0.011, v - s * (0.1 + i * 0.012), 0.009, 0.44 + i * 0.02, 0xd84a3e);
  const u = new Lean(f.p, h.cx - s * h.w * 0.28, h.zc, s > 0 ? PI : 0, 1.05, H1 + RH + 0.036); cat(u, [0x4a4a54, 0x2e2e36]);
}
/** La pierre : le grand-bi à hauteur de balcon, le bouquet, la dame */
function sceneWheel(h: Home) {
  const f = h.f, s = h.side, v1 = h.o.v === 1, x = h.cx + (v1 ? -s * 0.03 : 0), z = 0.395, R = 0.165, y = R + 0.006, W = 0x33343c;
  const hoop = (X: number, Y: number, r: number, n: number) => { f.add(new THREE.TorusGeometry(r, 0.0075, 4, n), X, Y, z, W); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI; bar(f, X - Math.cos(a) * r, Y - Math.sin(a) * r, X + Math.cos(a) * r, Y + Math.sin(a) * r, 0.0035, z, 0xb8bcc4); bar(f.sub(0, 0, 0), X + Math.cos(a) * r, Y + Math.sin(a) * r, X - Math.cos(a) * r, Y - Math.sin(a) * r, 0.0035, z - 0.001, 0xb8bcc4); } f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 7).rotateX(PI / 2), X, Y, z, BRASS); };
  hoop(x, y, R, 20); const bx = x - s * 0.225; hoop(bx, 0.048, 0.042, 10);
  // le cadre qui suit la roue, la fourche, le guidon, la selle
  const S: V3[] = [[x + s * 0.0, y + R + 0.04, z], [x - s * 0.09, y + R * 0.95, z], [x - s * 0.17, y + R * 0.45, z], [bx, 0.05, z]]; S.slice(1).forEach((q, i) => f.tube(S[i], q, 0.0075, 0xb83a34, false, 5)); for (const e of [-1, 1]) f.tube([x, y, z + e * 0.017], [x, y + R + 0.045, z + e * 0.012], 0.005, 0xb83a34, false, 4); f.tube([x + s * 0.02, y + R + 0.055, z - 0.05], [x + s * 0.02, y + R + 0.055, z + 0.05], 0.005, INK, false, 4);
  // le cavalier, tourné vers le balcon, et la dame qui se penche
  const yy = y + R + 0.022, g = folk(h.K, f, x - s * 0.045, z, s * (PI / 2) + (s > 0 ? 0.5 : -0.5), [0x3a5a8a, 0x5a3a5a, 0x3a6a5a, 0x7a4a34][h.k], { sit: true, y: yy, legs: 0x5a5248, hair: 0x4a2a1a, hat: 'top', hatColor: INK, L: s > 0 ? [-0.075, yy + 0.115, 0.03] : [-0.02, yy + 0.05, 0.06], R: s > 0 ? [0.02, yy + 0.05, 0.06] : [0.075, yy + 0.115, 0.03] }); g.shell('b', 0.036, 0.007, 0.006, 0, yy + 0.094, 0.018, 0x4a2a1a);
  const hx = s > 0 ? -0.078 : 0.078; for (let i = 0; i < 5; i++) g.ball(0.0125, hx + (i % 3 - 1) * 0.014, yy + 0.135 + (i > 2 ? 0.014 : 0), 0.032 + (i % 2) * 0.01, [0xe04a5a, 0xf2a6c8, 0xf2d24a][i % 3]); g.cone(0.014, 0.035, 5, hx, yy + 0.1, 0.03, 0x5f9a4a);
  const L = folk(h.K, f, h.cx + s * (v1 ? 0.06 : 0.025), h.zf + 0.034, v1 ? -s * 0.35 : 0, 0xe88aa8, { y: 0.286, skirt: 0xe88aa8, hair: 0xc88a3a, long: true, L: [-0.035, 0.415, 0.045], R: [0.035, 0.415, 0.045] }); L.ball(0.016, 0, 0.476, -0.008, 0xc88a3a);
  // en bas, le concierge et son escabeau trop court
  const cx = h.cx + s * 0.27; folk(h.K, f, cx, 0.42, -s * 0.9, 0x5a6a8a, { legs: 0x3a3a44, hair: 0x8a8078, hat: 'cap', hatColor: 0x2a3a5a, apron: 0x6a8a6a, L: [-0.05, 0.2, 0.02], R: [0.05, 0.2, 0.02] }); for (const e of [-1, 1]) f.tube([cx - s * 0.1 + e * 0.02, 0, 0.45], [cx - s * 0.1 + e * 0.014, 0.1, 0.43], 0.005, WOOD, false, 4); for (const t of [0.035, 0.07, 0.1]) f.shell('', 0.042, 0.006, 0.014, cx - s * 0.1, t, 0.447 - t * 0.2, WOOD);
}
/** La boutique : l'enseigne du chapelier, tombée sur un passant */
function sceneHat(h: Home) {
  const f = h.f, s = h.side, x = h.cx + (h.o.v === 5 ? s * 0.16 : s * 0.12), z = 0.4, y = 0.098, g = f.sub(x, z, 0);
  g.add(new THREE.CylinderGeometry(0.098, 0.08, 0.17, 12), 0, y + 0.09, 0, INK, false, 0.09); g.add(new THREE.CylinderGeometry(0.0835, 0.0815, 0.034, 12, 1, true), 0.0055, y + 0.028, 0, 0xc8302e, false, 0.09); g.add(new THREE.CylinderGeometry(0.128, 0.122, 0.012, 14), 0.008, y + 0.006, 0, 0x32323a, false, 0.09); g.add(new THREE.RingGeometry(0.06, 0.092, 12).rotateX(-PI / 2), -0.0085, y + 0.177, 0, 0x3e3e48, false, 0.09);
  for (const e of [-1, 1]) { g.shell('tb', 0.024, 0.098, 0.026, e * 0.024, 0.006, 0, 0x6a7a9a); g.box(0.026, 0.014, 0.046, e * 0.026, 0, 0.012, 0x4a2a1a); } g.tube([0.115, 0.006, 0.05], [0.2, 0.006, 0.02], 0.005, WOOD, false, 4);
  // l'étiquette, et le bout de chaîne
  g.shell('', 0.044, 0.028, 0.004, -0.045, y + 0.03, 0.088, WHITE); for (const v of [0.038, 0.047]) g.shell('rlbdt', 0.028, 0.004, 0.002, -0.045, y + v, 0.0915, INK); for (let i = 0; i < 4; i++) g.ball(0.007, 0.03 + i * 0.012, y + 0.186 - (i > 2 ? 0.006 : 0), 0.01 * i, 0x8a8a92);
  // le chapelier et son miroir, ses chapeaux en pile à côté
  const v = x - s * 0.215, q = folk(h.K, f, v, z + 0.01, s * (PI / 2) * 0.8, [0x6a2a4a, 0x2a4a6a, 0x3a5a3a, 0x7a4a2a][h.k], { legs: 0x3a3a44, hair: 0x5a3a20, beard: [0x5a3a20, 0.02], L: [-0.045, 0.14, 0.055], R: [0.045, 0.14, 0.055] }); q.add(new THREE.CylinderGeometry(0.04, 0.04, 0.007, 12).rotateX(PI / 2), 0, 0.165, 0.062, BRASS); q.add(new THREE.CircleGeometry(0.033, 12), 0, 0.165, 0.067, 0xd8ecf4); q.shell('', 0.01, 0.035, 0.007, 0, 0.1, 0.062, BRASS); q.shell('b', 0.062, 0.008, 0.04, 0, 0.1, 0, 0xf2d24a);
  for (let i = 0; i < 3; i++) { const c = [0x8a5a34, 0xf0e6d0, 0x4a6a8a][i], u = v - s * 0.095; f.cyl(0.036, 0.036, 0.005, 9, u, i * 0.026, z + 0.03, c); f.cup(0.019, 0.022, 0.024, 8, u, i * 0.026 + 0.004, z + 0.03, c); }
}

/** De loin : les masses, le toit, les fenêtres éclairées, ce qui fait la silhouette de chaque façade */
function far(h: Home, P: Parts) {
  const F = new Lean(P, 0, 0, 0, 1, 0), { cx, w, zc, kind, wall, side: s, k } = h, v = h.o.v, z = h.zf, sc = !!h.o.scene, trim = kind === 1 ? 0xf4ecda : STONE, x0 = Math.max(h.x0, -0.5), x1 = Math.min(h.x1, 0.5);
  F.shell('bt', w, H1, 0.5, cx, 0, zc, wall); F.shell('bd', w, 0.03, 0.02, cx, H1 - 0.03, z + 0.01, trim); F.shell('rlbdt', w, 0.02, 0.003, cx, G0 - 0.012, z + 0.002, kind === 1 ? trim : dk(wall, 0.72));
  const lit = (x: number, y: number, a: number, b: number, d = 0.004) => F.shell('rlbdt', a, b, 0.003, x, y, z + d, C.win, true), frame = (x: number, y: number, a: number, b: number) => { F.shell('rlbdt', a + 0.03, b + 0.03, 0.003, x, y - 0.015, z + 0.002, WHITE); lit(x, y, a, b); }, dr = (x: number, d = 0.005) => F.shell('rlbdt', 0.12, 0.2, 0.003, x, 0.02, z + d, h.door);
  const B = F.sub(cx, zc - 0.25, PI); for (const e of [-1, 1]) B.shell('rlbdt', 0.08, 0.12, 0.003, e * 0.18, 0.31, 0.002, C.win, true); B.shell('rlbdt', 0.11, 0.2, 0.003, w / 2 - 0.15, 0.02, 0.002, dk(h.door, 1.3));
  F.shell('b', 0.1, 0.24, 0.16, x1 - 0.075, H1 + (kind === 1 ? 0.11 : 0.1), zc - 0.03, kind === 1 ? dk(wall, 0.95) : dk(wall, 0.88));
  if (kind === 1) {
    for (const e of [1, -1]) { const q: V3[] = [[x0, H1, zc + e * 0.256], [x1, H1, zc + e * 0.256], [x1, H1 + MAN, zc + e * 0.19], [x0, H1 + MAN, zc + e * 0.19]], t: V3[] = [[x0, H1 + MAN, zc + e * 0.19], [x1, H1 + MAN, zc + e * 0.19], [x1, H1 + MAN + 0.03, zc], [x0, H1 + MAN + 0.03, zc]]; facet(F, e > 0 ? q : q.reverse(), dk(SLATE, 0.97)); facet(F, e > 0 ? t : t.reverse(), dk(SLATE, 0.88)); }
    for (const e of [-1, 1]) facet(F, [[e < 0 ? x0 : x1, H1, zc + e * 0.256], [e < 0 ? x0 : x1, H1, zc - e * 0.256], [e < 0 ? x0 : x1, H1 + MAN, zc - e * 0.19], [e < 0 ? x0 : x1, H1 + MAN + 0.03, zc], [e < 0 ? x0 : x1, H1 + MAN, zc + e * 0.19]], dk(SLATE, 0.86));
  } else { h.P.to(F).plain(SLATE, WHITE, 2); for (const e of [-1, 1]) facet(F.sub(e < 0 ? x0 : x1, zc, (e * PI) / 2), [[-HD, H1, 0], [HD, H1, 0], [0, H1 + RH, 0]], wall); }
  const u = w > 0.9 ? 0.32 : 0.235, peakAt = (x: number, a: number, d: number, y: number, t: number, c: number) => { facet(F, [[x - a, H1, d], [x + a, H1, d], [x + a, y, d], [x, t, d], [x - a, y, d]], c); for (const e of [-1, 1]) { const q: V3[] = [[x, t + 0.02, d + 0.015], [x + e * (a + 0.02), y - 0.005, d + 0.015], [x + e * (a + 0.02), y - 0.005, d - 0.15], [x, t + 0.02, d - 0.18]]; facet(F, e > 0 ? q : q.reverse(), dk(SLATE, e > 0 ? 1.02 : 0.88)); } };
  if (v === 0) { const x = cx - s * w * 0.2, dx = cx + s * w * 0.24; F.shell('bd', 0.24, 0.225, 0.062, x, 0, z + 0.031, WHITE); lit(x, 0.105, 0.18, 0.1, 0.064); F.shell('bd', 0.25, 0.03, 0.075, x, 0.225, z + 0.037, SLATE); for (const e of [x, dx]) if (!sc || e === dx) frame(e, 0.325, 0.085, 0.12); dr(dx); peakAt(x, 0.06, z + 0.004, H1 + 0.142, H1 + 0.197, WHITE); F.shell('d', 0.2, 0.04, 0.085, dx, 0.262, z + 0.044, SLATE); }
  else if (v === 3) { const x = cx + s * w * 0.13, uu = cx - s * w * 0.27; F.shell('bd', 0.34, H1, 0.022, x, 0, z + 0.011, wall); for (let i = 0; i < 3; i++) F.shell('b', 0.34 - i * 0.1, 0.088, 0.05, x, H1 + i * 0.088, z - 0.003, wall); lit(x, 0.315, 0.16, 0.125, 0.024); dr(x, 0.025); frame(uu, 0.1, 0.09, 0.125); frame(uu, 0.32, 0.085, 0.12); F.shell('rlbdt', 0.08, 0.36, 0.003, x - s * 0.21, 0.02, z + 0.006, 0x5f9a4a); }
  else if (v === 1) { for (const e of [-1, 1]) for (const y of [0.085, 0.3]) { F.shell('rlbdt', 0.17, 0.145, 0.003, cx + e * u, y, z + 0.002, SHUTTER[k]); lit(cx + e * u, y, 0.078, 0.14); } lit(cx, 0.3, 0.09, 0.15); dr(cx); F.shell('b', w * 0.84, 0.02, 0.075, cx, 0.27, z + 0.038, trim); cloth(F, [[cx - w * 0.42, 0.29, z + 0.074], [cx + w * 0.42, 0.29, z + 0.074], [cx + w * 0.42, 0.315, z + 0.074], [cx - w * 0.42, 0.315, z + 0.074]], 0x5a5a60); for (const e of [-1, 1]) { F.shell('bd', 0.1, 0.15, 0.08, cx + e * u, H1, z - 0.04, trim); lit(cx + e * u, H1 + 0.035, 0.06, 0.08, 0.002); } }
  else if (v === 4) { for (const e of [-1, 0, 1]) lit(cx + e * u, 0.288, 0.08, 0.165); dr(cx + s * u); for (const e of [0, -s]) lit(cx + e * u, 0.09, 0.09, 0.135); const x = cx - s * 0.06, y1 = H1 + MAN + 0.05; facet(F, [[x - 0.2, H1, z + 0.012], [x + 0.2, H1, z + 0.012], [x + 0.2, y1, z - 0.063], [x - 0.2, y1, z - 0.063]], C.win, true); F.shell('b', 0.43, 0.014, 0.2, x, y1, z - 0.155, dk(SLATE, 0.66)); for (const e of [-1, 1]) { const q: V3[] = [[x + e * 0.2, H1, z + 0.012], [x + e * 0.2, H1, zc], [x + e * 0.2, y1, zc], [x + e * 0.2, y1, z - 0.063]]; facet(F, e > 0 ? q : q.reverse(), dk(SLATE, 0.92)); F.shell('rlbdt', 0.008, 0.24, 0.003, x + e * 0.066, H1 + 0.004, z + 0.014, INK, false); } }
  else { F.shell('bd', w * 0.92, 0.24, 0.024, cx, 0.02, z + 0.012, h.door); for (const e of v === 5 && w > 0.9 ? [-1, 0, 1] : [-1, 1]) frame(cx + e * (w > 0.9 ? 0.3 : 0.205), 0.325, 0.085, 0.12);
    if (v === 2) { const vx = cx - s * w * 0.13, a = w * 0.28; lit(vx, 0.07, w * 0.52, 0.125, 0.026); lit(cx + s * w * 0.31, 0.07, 0.07, 0.12, 0.026); cloth(F, [[vx - a, 0.155, z + (sc ? 0.1 : 0.15)], [vx + a, 0.155, z + (sc ? 0.1 : 0.15)], [vx + a, 0.21, z + 0.03], [vx - a, 0.21, z + 0.03]], AWNING[k], 0.65); peakAt(cx - s * w * 0.02, 0.06, z + 0.004, H1 + 0.142, H1 + 0.197, WHITE); }
    else { for (const e of [-1, 0, 1]) lit(cx + e * w * 0.307, 0.05, w * 0.2, 0.14, 0.026); if (!sc) for (const e of [-1, 1]) { F.shell('bd', 0.07, 0.02, 0.07, cx + e * w * 0.3, 0.065, z + 0.125, e > 0 ? WHITE : AWNING[k]); for (const q of [-1, 1]) F.shell('b', 0.03, 0.09, 0.035, cx + e * w * 0.3 + q * 0.07, 0, z + 0.125, AWNING[(k + 1) % 4]); } } }
  if (sc && kind === 0) { const x = v ? cx + s * w * 0.13 - s * 0.045 : cx - s * w * 0.2; F.add(new THREE.CylinderGeometry(0.02, 0.12, 0.17, 6).rotateX(-PI / 2 + 0.35), x, 0.34, z + 0.1, BRASS); F.box(0.05, 0.12, 0.07, x, 0, 0.45, 0xf4efe4); blob(F, v ? cx - s * w * 0.33 : cx + s * w * 0.02, 0.41, 0, 0x7a5a9a); }
  if (sc && kind === 1) { F.add(new THREE.TorusGeometry(0.162, 0.012, 3, 9), cx, 0.171, 0.395, INK); blob(F, cx - s * 0.05, 0.395, 0.29, 0x3a5a8a); blob(F, cx + s * 0.05, z + 0.034, 0.286, 0xe88aa8); }
  if (sc && kind === 2) { const x = cx + s * (v === 5 ? 0.16 : 0.12); F.add(new THREE.CylinderGeometry(0.098, 0.08, 0.17, 7), x, 0.188, 0.4, INK); F.add(new THREE.CylinderGeometry(0.125, 0.125, 0.014, 7), x, 0.102, 0.4, 0x32323a); F.shell('tb', 0.07, 0.1, 0.03, x, 0, 0.4, 0x6a7a9a); blob(F, x - s * 0.215, 0.41, 0, 0x6a2a4a); }
  if (!h.o.F) F.shell('b', w, 0.06, 0.024, cx, 0, 0.455, kind === 1 ? wall : dk(wall, 0.95));
}

/** La maison de l'âge industriel (`o.v`, de 0 à 5) : le gros œuvre, la façade de sa variante, puis la cour, ou la scène */
export function brickHouse(p: Parts, o: HouseO, x0: number, x1: number, zc: number, rw: number, rcx: number, K: ModelKit) {
  const f = new Lean(p, 0, 0, 0, 1, 0), free = (s: number) => (s < 0 ? !o.L : !o.R), kind = o.v % 3, k = (o.v + (o.L ? 1 : 0) + (o.R ? 2 : 0)) % 4, r0 = rcx - rw / 2, r1 = rcx + rw / 2;
  const P = new Pitch(f, H1, RH, HD, zc, 0.06, r0, r1, free); P.step = true;
  const h: Home = { K, f, o, x0, x1, w: x1 - x0, cx: (x0 + x1) / 2, zc, zf: zc + 0.25, r0, r1, kind, k, side: k % 2 ? 1 : -1, wall: (kind === 1 ? BLOND : BRICK)[k], door: DOOR[(k + (o.v > 2 ? 1 : 0)) % 4], free, P };
  SLATE = SLATES[k]; const { cx, w, side: s } = h, sc = !!o.scene; shellOf(h); stack(h);
  [bow, townhouse, shop, stepped, studio, cafe][o.v](h, sc); if (o.v === 0) peak(h, cx - s * w * 0.2);
  yard(h); if (!o.F) court(h, [cx + s * w * 0.24, cx, cx + s * w * 0.31, cx + s * w * 0.13, cx + s * (w > 0.9 ? 0.32 : 0.235), cx][o.v]);
  if (sc) [scenePhono, sceneWheel, sceneHat][kind](h);
  if (K.far) far(h, K.far());
}
