import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, blob } from './maquette';
import { folk } from './barber';
import { facet } from './garrison';
import { type HouseO, BLOOM, Pitch, bar, climber, cloth, flowerBox, patch, pot, washing } from './housekit';

/**
 * La maison de l'Antiquité (1 × 1, kind `house`, âge 1) façon maquette (lot 11, 24 déc. 2026), façade vers +z. Trois sortes, deux
 * façades par sorte, chacune sa silhouette :
 * - domus, un rez-de-chaussée sous son toit de tuiles : 0, le porche à deux colonnes et son fronton ; 3, la galerie à trois arches.
 * - taberna, un étage de plus : 1, la boutique sous son balcon de bois ; 4, les deux grandes arches et la loge à colonnes.
 * - maison blanche à terrasse : 2, la treille et le bougainvillier ; 5, la chambre haute et son vélum rayé.
 *
 * Une sur dix (`scene`) joue une scène, une par sorte, « les célébrités du quartier » :
 * - domus, « Attention au chien » : le molosse de la mosaïque a fait grimper le visiteur à la colonne, le vrai chien tient dans la main.
 * - taberna, le philosophe : il habite une jarre devant la boutique, un roi vient lui offrir tout ce qu'il veut, il lui fait signe de
 *   s'ôter de son soleil.
 * - maison blanche, le premier vol : le fils a volé trop près du soleil, il a fini tête en bas dans la jarre de la terrasse.
 */
const TILE = 0xd98c68, STONE = 0xd8d0c0, WHITE = 0xf6f1e6, DARK = 0x3a2c24, WOOD = 0x7a5640, IVORY = 0xf4ead2, SKIN = 0xd8a47c;
/** Ce qui change avec le tirage : l'enduit par sorte, le soubassement peint, la porte et les volets */
const WALL = [[0xf2e2c0, 0xe9bd90, 0xf0d49a, 0xe6b09a], [0xf2dcae, 0xe8b488, 0xf4e8d0, 0xdcc090], [0xfaf6ee, 0xf6f0e4, 0xfaf4e6, 0xf4f2ee]];
const BASE = [0xa8443a, 0x3f7280, 0xc08034, 0x7a4a5a], TRIM = [0x3a6ab8, 0x2e8f9a, 0x4a8a5a, 0x5a5aa8], DOOR = [0x8a4632, 0x3f6a72, 0x6a5a34, 0x7a3a3a];
const BOUGAIN = [0xd8459a, 0xe878b8, 0xc83a8a, 0xe0603a];
/** Haut des murs par sorte, hauteur du toit, demi-profondeur */
const TOP = [0.3, 0.46, 0.3], RH = 0.14, HD = 0.25;

interface Home {
  K: ModelKit; f: Lean; o: HouseO; x0: number; x1: number; w: number; cx: number; zc: number; zf: number; r0: number; r1: number;
  kind: number; H: number; k: number; side: number; wall: number; base: number; trim: number; free: (s: number) => boolean; P: Pitch;
}

/** Fenêtre haute, allumée la nuit : cadre de pierre, barreaux ou volets peints `sh` */
function win(g: Lean, x: number, y: number, z: number, w: number, hh: number, sh?: number, fr = STONE) {
  g.plate(w + 0.02, hh + 0.018, 0.008, x, y - 0.009, z + 0.005, fr); g.shell('rlbdt', w, hh, 0.004, x, y, z + 0.0105, DARK, true);
  if (sh === undefined) for (const d of [-0.2, 0.2]) bar(g, x + d * w, y, x + d * w, y + hh, 0.005, z + 0.0145, 0x2a2a2e);
  else for (const s of [-1, 1]) { const u = x + s * (w * 0.75 + 0.012); g.plate(w * 0.5, hh + 0.01, 0.01, u, y - 0.005, z + 0.008, sh); for (const d of [0.3, 0.66]) bar(g, u - w * 0.2, y + hh * d, u + w * 0.2, y + hh * d, 0.006, z + 0.0145, dk(sh, 0.8)); }
  g.shell('bd', w + 0.032, 0.012, 0.024, x, y - 0.019, z + 0.012, fr);
}
/** Porte à deux battants cloutés, son cadre, son imposte éclairée et sa marche */
function gate(h: Home, x: number, c: number, fr = WHITE, z = h.zf) {
  const g = h.f, y = 0.04, hh = 0.165; g.plate(0.15, hh + 0.046, 0.01, x, y, z + 0.006, fr); g.plate(0.112, hh, 0.012, x, y, z + 0.009, c);
  g.shell('rlbdt', 0.112, 0.022, 0.004, x, y + hh + 0.008, z + 0.0125, DARK, true); bar(g, x, y, x, y + hh, 0.005, z + 0.0165, dk(c, 0.6));
  for (let k = 0; k < 6; k++) g.shell('rlbdt', 0.01, 0.01, 0.004, x + (k % 2 ? 0.028 : -0.028), y + 0.03 + Math.floor(k / 2) * 0.05, z + 0.0165, C.gold);
  g.shell('bd', 0.18, 0.024, 0.07, x, 0, z + 0.035, STONE);
}
/** Lampe à huile au mur, sa flamme allumée */
function lamp(f: Lean, x: number, y: number, z: number) { f.shell('d', 0.008, 0.008, 0.034, x, y, z + 0.017, 0x5a4a3a); f.wall(0.013, 0.007, 0.012, 6, x, y + 0.006, z + 0.034, 0xb8783a); f.add(new THREE.OctahedronGeometry(0.009, 0).scale(0.8, 1.5, 0.8), x, y + 0.026, z + 0.034, 0xffc070, true); }
/** Colombe posée, tournée vers `ry` */
function dove(f: Lean, x: number, y: number, z: number, ry: number) { const g = f.sub(x, z, ry); g.ball(0.016, 0, y + 0.012, 0, WHITE, false, 1.5, 0.85, 0.85); g.ball(0.01, 0.02, y + 0.027, 0, 0xffffff); g.add(new THREE.ConeGeometry(0.004, 0.01, 4, 1, true).rotateZ(-PI / 2), 0.032, y + 0.027, 0, 0xe8a030); g.shell('b', 0.024, 0.004, 0.014, -0.03, y + 0.012, 0, 0xdcd6c8); }
/** Colonne enduite, le bas peint */
function column(f: Lean, x: number, z: number, y0: number, y1: number, r: number, paint: number) {
  const m = y0 + (y1 - y0) * 0.36; f.wall(r * 1.06, r * 1.12, m - y0, 7, x, y0, z, paint); f.wall(r * 0.9, r, y1 - m - 0.014, 7, x, m, z, WHITE);
  f.shell('', r * 2.9, 0.016, r * 2.9, x, y1 - 0.016, z, WHITE); f.shell('b', r * 2.9, 0.012, r * 2.9, x, y0, z, STONE);
}
/** Amphore debout */
function amphora(f: Lean, x: number, z: number, k = 1, c = TILE, y = 0) {
  f.wall(0.024 * k, 0.009 * k, 0.045 * k, 6, x, y, z, c); f.wall(0.009 * k, 0.024 * k, 0.022 * k, 6, x, y + 0.045 * k, z, dk(c, 0.92)); f.wall(0.013 * k, 0.008 * k, 0.02 * k, 6, x, y + 0.067 * k, z, c);
}
/** Arche : l'écoinçon, de la ligne `y1` jusqu'au cintre de rayon `r` né en `y0` ; `n` pans */
function arch(f: Lean, x: number, r: number, y0: number, y1: number, z: number, c: number, n = 6) {
  for (let i = 0; i < n; i++) { const a = PI - (i / n) * PI, b = PI - ((i + 1) / n) * PI, ax = x + Math.cos(a) * r, bx = x + Math.cos(b) * r; facet(f, [[ax, y0 + Math.sin(a) * r, z], [bx, y0 + Math.sin(b) * r, z], [bx, y1, z], [ax, y1, z]], c); }
}
/** Petit pan de tuiles et ses files, d'un bord (haut) à l'autre (bas) : `a`, `b` les coins du haut, `d`, `e` ceux du bas */
function pan(f: Lean, a: V3, b: V3, d: V3, e: V3, n: number, up = 0.014) {
  const m = (p: V3, q: V3, t: number, dy = 0): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + dy, p[2] + (q[2] - p[2]) * t]; facet(f, [d, e, b, a], dk(TILE, 0.88)); facet(f, [a, b, e, d], dk(TILE, 0.55));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = 0.24 / n, c = dk(TILE, 0.9 + H(i, 61) * 0.2); facet(f, [m(d, e, t - w), m(d, e, t, up), m(a, b, t, up), m(a, b, t - w)], c); facet(f, [m(d, e, t, up), m(d, e, t + w), m(a, b, t + w), m(a, b, t, up)], dk(c, 0.92)); }
}
/** Olivier au tronc tordu */
function olive(f: Lean, x: number, z: number, k = 1) {
  f.tube([x, 0, z], [x + 0.012 * k, 0.07 * k, z], 0.011 * k, 0x7a6350, false, 5); f.tube([x + 0.012 * k, 0.065 * k, z], [x - 0.012 * k, 0.12 * k, z], 0.009 * k, 0x7a6350, false, 4);
  for (const [u, y, d, r] of [[-0.03, 0.14, 0.01, 0.042], [0.032, 0.15, -0.01, 0.045], [0, 0.185, 0, 0.038]]) f.ball(r * k, x + u * k, y * k, z + d * k, dk(0x92ad74, 0.9 + r * 2), false, 1.1, 0.8, 1);
}
function cypress(f: Lean, x: number, z: number, k = 1) { f.wall(0.008, 0.01, 0.04, 4, x, 0, z, 0x6a5040); f.cone(0.038 * k, 0.16 * k, 6, x, 0.03, z, 0x4f7f4a); f.cone(0.03 * k, 0.17 * k, 6, x, 0.11 * k, z, 0x5b8d52); }

/** Le gros œuvre : socle, murs, soubassement peint, pignons, l'arrière, et le toit ou la terrasse */
function shellOf(h: Home) {
  const { f, x0, x1, w, cx, zc, zf, kind, wall, base, P } = h, T = h.H, d = 0.5, seed = 700 + h.o.v * 9 + h.k;
  f.shell('b', w + 0.014, 0.04, d + 0.014, cx, 0, zc, STONE); f.shell(kind === 2 ? 'b' : 'tb', w, T - 0.04, d, cx, 0.04, zc, wall);
  // une plaque d'enduit tombée : la brique dessous
  const worn = (g: Lean, x: number, y: number, n: number) => { facet(g, Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 7) * PI * 2, r = 0.034 * (0.7 + H(i, seed + n) * 0.5); return [x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 0.8, 0.0025]; }), 0xc08a68); for (const [u, v] of [[-0.016, -0.012], [0.012, -0.01], [-0.004, 0.006]]) bar(g, x + u - 0.01, y + v, x + u + 0.01, y + v, 0.009, 0.004, 0xd8a07c); };
  const band = (g: Lean, x: number, u: number) => { g.plate(u, 0.064, 0.005, x, 0.04, 0.0015, base); g.plate(u, 0.007, 0.005, x, 0.11, 0.0015, dk(base, 0.82)); };
  const F = f.sub(cx, zf, 0), b = f.sub(cx, zc - 0.25, PI), hw = w / 2; band(F, 0, w); band(b, 0, w);
  if (kind < 2) { F.plate(w, 0.026, 0.006, 0, T - 0.052, 0.002, 0xd8a452); for (let i = 0, n = Math.round(w / 0.05); i < n; i++) F.shell('rlbdt', 0.026, 0.008, 0.003, -hw + ((i + 0.5) * w) / n, T - 0.047 + (i % 2) * 0.01, 0.007, dk(base, 0.86)); }
  win(b, 0.02, T * 0.6, 0, 0.055, 0.06, h.trim); win(b, -hw + 0.13, 0.15, 0, 0.05, 0.06); worn(b, 0.0, 0.14, 3);
  b.plate(0.12, 0.185, 0.008, hw - 0.14, 0.03, 0.004, WHITE); b.plate(0.094, 0.17, 0.012, hw - 0.14, 0.03, 0.006, DOOR[(h.k + 1) % 4]); b.shell('bd', 0.14, 0.022, 0.05, hw - 0.14, 0, 0.026, STONE);
  for (const s of [-1, 1]) {
    // (le pignon se voit au-dessus d'une voisine plus basse : dessiné même accolé)
    const x = s < 0 ? x0 : x1, e = f.sub(x, zc, (s * PI) / 2);
    if (kind < 2) facet(e, [[-HD, T, 0], [HD, T, 0], [0, T + RH, 0]], wall); else { const q: V3[] = [[x, T, zc - 0.25], [x, T, zc], [x, T + 0.075, zc], [x, T + 0.175, zc - 0.25]]; facet(f, s < 0 ? q : q.reverse(), wall); }
    if (!h.free(s)) continue;
    band(e, 0, d); win(e, 0.03, T * 0.55, 0, 0.055, 0.065, kind ? h.trim : undefined); worn(e, -0.13, 0.17, s + 5);
    if (kind < 2) { e.add(new THREE.CircleGeometry(0.03, 8), 0, T + 0.05, 0.003, WHITE); e.add(new THREE.CircleGeometry(0.02, 8), 0, T + 0.05, 0.005, DARK, true); for (const z of [zf - 0.012, zc - 0.238]) f.shell('tb' + (s > 0 ? 'l' : 'r') + (z > zc ? 'd' : 'f'), 0.034, T - 0.04, 0.034, x - s * 0.01, 0.04, z + (z > zc ? 0.002 : -0.002), WHITE); }
  }
  if (kind < 2) { P.tiles(4, TILE, IVORY); P.edges(dk(TILE, 0.7), dk(WOOD, 0.9)); P.ridge(TILE, dk(TILE, 0.7), 0.034); return; }
  // la terrasse : dallage, parapet, le grenier sous son appentis de tuiles
  f.shell('rlbdf', w, 0.004, 0.24, cx, T, zc + 0.125, 0xead9b8); f.shell('b', w, 0.045, 0.028, cx, T, zf - 0.014, wall); for (const s of [-1, 1]) if (h.free(s)) f.shell('b', 0.028, 0.045, 0.23, (s < 0 ? x0 : x1) - s * 0.014, T, zc + 0.11, wall);
  f.plate(w, 0.085, 0.004, cx, T, zc - 0.001, wall); b.plate(w, 0.175, 0.004, 0, T - 0.001, -0.003, wall); for (const u of [-0.2, 0.2]) b.shell('rlbdt', 0.03, 0.04, 0.003, u, T + 0.08, 0.002, DARK, true);
  for (let i = 0; i < 3; i++) f.shell('bd', 0.02, 0.016, 0.03, cx + (i - 1) * w * 0.36, T - 0.02, zf + 0.012, TILE);
  P.tiles(3, TILE, IVORY); P.edges(dk(TILE, 0.7), dk(WOOD, 0.9)); P.ridge(TILE, dk(TILE, 0.7), 0.034);
}
/** Le conduit de l'âtre et son chapeau de tuiles */
function flue(h: Home, x: number) {
  const f = h.f, y = h.H + RH + 0.1, z = h.zc - 0.07; f.shell('tb', 0.07, 0.17, 0.07, x, y - 0.17, z, h.wall); f.shell('', 0.092, 0.014, 0.092, x, y, z, TILE);
  for (const s of [-1, 1]) f.shell('b', 0.014, 0.02, 0.07, x + s * 0.026, y + 0.014, z, dk(h.wall, 0.9)); f.add(new THREE.ConeGeometry(0.066, 0.03, 4, 1, true).rotateY(PI / 4), x, y + 0.049, z, dk(TILE, 0.92)); h.K.smoke(x, y + 0.075, z, 0);
}

/** 0, le porche : deux colonnes et leur fronton, un petit toit qui rentre dans le grand */
function porch(h: Home, x: number) {
  const f = h.f, z = h.zf, z1 = z + 0.135, y = 0.3, a = 0.17, top = 0.41;
  f.shell('b', 0.33, 0.022, 0.16, x, 0, z + 0.08, STONE); for (const s of [-1, 1]) column(f, x + s * 0.12, z + 0.11, 0.022, 0.268, 0.0165, h.base);
  f.shell('t', 0.31, 0.032, 0.13, x, 0.268, z + 0.065, WHITE); f.plate(0.31, 0.01, 0.004, x, 0.279, z + 0.131, h.trim);
  facet(f, [[x - a + 0.012, y, z1 - 0.006], [x + a - 0.012, y, z1 - 0.006], [x, top - 0.006, z1 - 0.006]], h.base); f.add(new THREE.CircleGeometry(0.026, 9), x, y + 0.038, z1 - 0.004, C.gold); for (const s of [-1, 1]) facet(f, [[x + s * 0.06, y + 0.014, z1 - 0.004], [x + s * 0.06 + 0.02, y + 0.014, z1 - 0.004], [x + s * 0.06 + 0.01, y + 0.04, z1 - 0.004]], IVORY);
  for (const s of [-1, 1]) {
    const A: V3 = [x, top + 0.02, z1 + 0.014], B: V3 = [x, top + 0.02, h.zc + 0.05], D: V3 = [x + s * (a + 0.02), y + 0.004, z1 + 0.014], E: V3 = [x + s * (a + 0.02), y + 0.004, h.zc + 0.05]; if (s > 0) pan(f, A, B, D, E, 5); else pan(f, B, A, E, D, 5);
    const r: V3[] = [[x, top - 0.012, z1 + 0.015], [D[0], y - 0.014, D[2] + 0.001], [D[0], y + 0.016, D[2] + 0.001], [x, top + 0.032, z1 + 0.015]]; facet(f, s > 0 ? r : r.reverse(), WHITE);
  }
  f.tube([x, top + 0.028, z1 + 0.014], [x, top + 0.028, h.zc + 0.05], 0.014, dk(TILE, 0.8), false, 5); f.ball(0.02, x, top + 0.052, z1, C.gold, false, 0.9, 1.2, 0.6);
}
/** 3, la galerie : trois arches sur leurs colonnes, sous un auvent de tuiles, le mur du fond peint */
function gallery(h: Home, x: number) {
  const f = h.f, z = h.zf, zz = z + 0.105, a = 0.074, n = 3, L = n * a; f.shell('b', L * 2 + 0.05, 0.022, 0.14, x, 0, z + 0.07, STONE); f.plate(L * 2, 0.2, 0.004, x, 0.03, z + 0.004, h.base);
  for (let i = 0; i <= n; i++) column(f, x - L + i * 2 * a, zz, 0.022, 0.15, 0.0125, h.trim);
  for (let i = 0; i < n; i++) { const u = x - L + (2 * i + 1) * a; arch(f, u, a - 0.012, 0.15, 0.232, zz + 0.012, WHITE); for (const s of [-1, 1]) { const q = u + s * (a - 0.006); facet(f, [[q - 0.006, 0.15, zz + 0.012], [q + 0.006, 0.15, zz + 0.012], [q + 0.006, 0.232, zz + 0.012], [q - 0.006, 0.232, zz + 0.012]], WHITE); } if (i !== 1) win(f, u, 0.1, z + 0.004, 0.045, 0.06, undefined, IVORY); }
  for (const s of [-1, 1]) f.shell(s > 0 ? 'lbdf' : 'rbdf', 0.02, 0.085, 0.105, x + s * (L - 0.01), 0.15, z + 0.06, WHITE);
  pan(f, [x - L - 0.03, 0.272, z + 0.03], [x + L + 0.03, 0.272, z + 0.03], [x - L - 0.03, 0.236, z + 0.145], [x + L + 0.03, 0.236, z + 0.145], 9, 0.013);
}
/** Les marchandises, selon le tirage : pains, étoffes, jarres d'olives, fruits */
function wares(h: Home, x: number, w: number, y: number, z: number) {
  const f = h.f; for (let i = 0; i < 4; i++) {
    const u = x + ((i - 1.5) * w) / 4.4;
    if (h.k === 0) f.cyl(0.024, 0.026, 0.02, 7, u, y, z, i % 2 ? 0xd8a058 : 0xc88a44);
    else if (h.k === 1) f.add(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6).rotateX(PI / 2), u, y + 0.018, z, [0x9a3a6a, 0x3a5a9a, 0xd8b860, 0xb8483a][i]);
    else if (h.k === 2) { f.wall(0.02, 0.026, 0.026, 7, u, y, z, i % 2 ? TILE : 0xb8705a); f.add(new THREE.CircleGeometry(0.019, 7).rotateX(-PI / 2), u, y + 0.024, z, i % 2 ? 0x6a7a3a : 0x4a3a4a); }
    else f.ball(0.022, u, y + 0.016, z, [0xd8502e, 0x8aa84a, 0xe8b040, 0x7a3a6a][i], false, 1, 0.9, 1);
  }
}
/** Toile rayée tendue de la façade à la rue */
function awning(f: Lean, x: number, w: number, y1: number, y0: number, z0: number, z1: number, c: number, n = 7) {
  for (let k = 0; k < n; k++) { const a = x - w / 2 + (k * w) / n, b = a + w / n, q = k % 2 ? IVORY : c; cloth(f, [[a, y0, z1], [b, y0, z1], [b, y1, z0], [a, y1, z0]], q, 0.65); facet(f, [[a, y0 - 0.018, z1], [b, y0 - 0.018, z1], [b, y0, z1], [a, y0, z1]], dk(q, 0.9)); }
}
/** 1, la boutique : comptoir de marbre, étagère d'amphores, toile, balcon de bois fleuri */
function shop(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s } = h, z = h.zf, x = cx - s * w * 0.14, bw = Math.min(w * 0.52, 0.44), dx = cx + s * w * 0.33;
  f.shell('rlbdt', bw, 0.19, 0.004, x, 0.05, z + 0.006, DARK, true); f.shell('bd', bw * 0.9, 0.09, 0.07, x, 0.03, z + 0.04, 0xece6da); f.shell('d', bw * 0.94, 0.014, 0.084, x, 0.12, z + 0.044, 0xfaf6ee); f.plate(bw * 0.9, 0.05, 0.003, x, 0.05, z + 0.076, h.base);
  for (let i = 0; i < 3; i++) amphora(f, x - bw * 0.3 + i * bw * 0.3, z + 0.014, 0.75, i % 2 ? TILE : 0xc8a070, 0.165); f.shell('bd', bw * 0.86, 0.008, 0.03, x, 0.158, z + 0.014, WOOD); wares(h, x, bw, 0.134, z + 0.045);
  for (const e of [-1, 1]) f.shell('bd', 0.018, 0.2, 0.05, x + e * (bw / 2 + 0.01), 0.04, z + 0.026, h.trim); awning(f, x, bw + 0.05, 0.25, 0.2, z + 0.01, z + (scene ? 0.08 : 0.135), h.base);
  gate(h, dx, DOOR[k]);
  // le balcon : poutres, plancher, garde-corps en croisillons, jardinières
  const L = w * 0.86, y = 0.278, zz = z + 0.085, n = w > 0.9 ? 6 : 5; f.shell('d', L, 0.013, 0.09, cx, y, z + 0.045, WOOD); f.shell('bd', L, 0.011, 0.012, cx, y + 0.072, zz, WOOD);
  for (let i = 0; i <= n; i++) { const u = cx - L / 2 + 0.006 + (i * (L - 0.012)) / n; f.shell('tb', 0.011, 0.062, 0.011, u, y + 0.012, zz, WOOD); f.shell('td', 0.014, 0.016, 0.09, u, y - 0.016, z + 0.045, dk(WOOD, 0.8)); if (i === n) continue; const e = u + (L - 0.012) / n; bar(f, u, y + 0.014, e, y + 0.07, 0.007, zz + 0.002, dk(WOOD, 1.1)); bar(f, e, y + 0.014, u, y + 0.07, 0.007, zz + 0.003, dk(WOOD, 1.1)); }
  for (const e of [-1, 1]) { win(f, cx + e * w * 0.27, 0.33, z, 0.06, 0.075, h.trim); flowerBox(f, cx + e * w * 0.22, y + 0.082, zz - 0.02, 0.15, k + (e > 0 ? 2 : 0), dk(TILE, 0.8)); }
}
/** 4, les deux grandes arches, et au-dessus la loge à colonnes où pend une étoffe */
function loggia(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s } = h, z = h.zf, r = Math.min(w * 0.18, 0.15);
  for (const e of [-1, 1]) {
    const x = cx + e * w * 0.235, sh = e !== s; f.plate(r * 2 + 0.05, 0.21, 0.008, x, 0.035, z + 0.004, IVORY);
    f.shell('rlbdt', r * 2, 0.1, 0.004, x, 0.035, z + 0.009, sh ? DARK : 0x5a4030, sh); f.add(new THREE.CircleGeometry(r, 9, 0, PI).scale(1, 0.095 / r, 1), x, 0.135, z + 0.011, DARK, true);
    for (const u of [0, 1, 2, 3, 4]) { const a = PI * (0.1 + u * 0.2); f.add(new THREE.PlaneGeometry(0.018, 0.026).rotateZ(a - PI / 2), x + Math.cos(a) * (r + 0.005), 0.135 + Math.sin(a) * 0.105, z + 0.0125, u % 2 ? h.base : 0xc89a72); }
    if (!sh) { f.plate(0.12, 0.135, 0.01, x, 0.035, z + 0.01, DOOR[k]); bar(f, x, 0.035, x, 0.17, 0.005, z + 0.0165, dk(DOOR[k], 0.6)); for (let i = 0; i < 4; i++) f.shell('rlbdt', 0.01, 0.01, 0.004, x + (i % 2 ? 0.03 : -0.03), 0.075 + (i > 1 ? 0.05 : 0), z + 0.016, C.gold); f.shell('bd', 0.2, 0.024, 0.07, x, 0, z + 0.035, STONE); if (!scene) { pot(f, x - 0.13, z + 0.05, 1.2, k); pot(f, x + 0.13, z + 0.05, 1.2, k + 1); } }
    else { f.shell('d', r * 1.9, 0.014, 0.1, x, 0.075, z + 0.055, WOOD); for (const u of [-1, 1]) f.shell('tb', 0.014, 0.075, 0.014, x + u * r * 0.8, 0, z + 0.09, dk(WOOD, 0.8)); wares(h, x, r * 1.8, 0.089, z + 0.06); if (!scene) for (const u of [-0.06, 0.05]) amphora(f, x + u, z + 0.14, 1.1, u < 0 ? TILE : 0xc8a070); }
  }
  // la loge : le fond peint, le garde-corps ajouré, les colonnettes
  const L = w * 0.84, y = 0.262, n = w > 0.9 ? 7 : 5; f.shell('d', L + 0.03, 0.016, 0.055, cx, y, z + 0.027, WHITE); f.plate(L, 0.13, 0.003, cx, y + 0.016, z + 0.0015, dk(h.base, 0.95)); f.shell('d', L + 0.02, 0.014, 0.05, cx, y + 0.052, z + 0.027, WHITE);
  for (let i = 0; i <= n; i++) { const u = cx - L / 2 + (i * L) / n; f.wall(0.0085, 0.0095, 0.085, 6, u, y + 0.066, z + 0.034, WHITE); f.shell('d', 0.026, 0.012, 0.026, u, y + 0.145, z + 0.034, IVORY); f.shell('tbd', 0.02, 0.036, 0.014, u, y + 0.016, z + 0.034, WHITE); if (i < n) { const e = u + L / n; bar(f, u, y + 0.018, e, y + 0.05, 0.007, z + 0.04, WHITE); bar(f, e, y + 0.018, u, y + 0.05, 0.007, z + 0.041, WHITE); } }
  for (const e of [-1, 1]) f.shell('rlbdt', 0.075, 0.09, 0.003, cx + e * w * 0.24, y + 0.05, z + 0.005, DARK, true);
  const u = cx + s * w * 0.06, q = h.trim; cloth(f, [[u - 0.06, y - 0.045, z + 0.062], [u + 0.06, y - 0.045, z + 0.062], [u + 0.06, y + 0.068, z + 0.055], [u - 0.06, y + 0.068, z + 0.055]], q); bar(f, u - 0.06, y - 0.022, u + 0.06, y - 0.022, 0.014, z + 0.0625, C.gold);
}
/** L'escalier de dehors, sur un côté libre */
function stair(h: Home) {
  const s = h.free(h.side) ? h.side : h.free(-h.side) ? -h.side : 0; if (!s) return;
  for (let k = 0; k < 6; k++) h.f.shell(s > 0 ? 'lb' : 'rb', 0.075, 0.05 * (k + 1), 0.05, (s > 0 ? h.x1 : h.x0) + s * 0.0375, 0, h.zf - 0.03 - k * 0.05, dk(h.wall, k % 2 ? 0.97 : 1));
}
/** 2 et 5, la façade blanche : porte et volets de couleur, bougainvillier, pots et banc */
function whiteFront(h: Home) {
  const { f, cx, w, k, side: s } = h, z = h.zf, x = cx + s * w * 0.2, u = cx - s * w * 0.2, up = h.o.v === 5, c = h.trim;
  if (up) { f.plate(0.15, 0.13, 0.01, x, 0.04, z + 0.004, dk(c, 0.82)); f.add(new THREE.CircleGeometry(0.075, 9, 0, PI), x, 0.17, z + 0.009, dk(c, 0.82)); f.plate(0.112, 0.13, 0.012, x, 0.04, z + 0.006, c); f.add(new THREE.CircleGeometry(0.056, 9, 0, PI), x, 0.17, z + 0.0125, DARK, true); bar(f, x, 0.04, x, 0.17, 0.005, z + 0.013, dk(c, 0.7)); f.shell('bd', 0.18, 0.024, 0.07, x, 0, z + 0.035, STONE); }
  else { gate(h, x, c, dk(h.wall, 0.94)); pan(f, [x - 0.105, 0.292, z + 0.012], [x + 0.105, 0.292, z + 0.012], [x - 0.105, 0.25, z + 0.11], [x + 0.105, 0.25, z + 0.11], 4, 0.013); for (const e of [-1, 1]) f.tube([x + e * 0.08, 0.2, z + 0.004], [x + e * 0.08, 0.258, z + 0.09], 0.006, WOOD, false, 4); }
  win(f, u, 0.15, z, 0.07, 0.085, c, dk(h.wall, 0.94)); flowerBox(f, u, 0.118, z + 0.008, 0.12, k + 1, TILE); if (w > 0.9) win(f, x + s * 0.2, 0.16, z, 0.05, 0.07, c, dk(h.wall, 0.94));
  // le bougainvillier, de la porte au parapet, et ses grappes qui retombent
  const b = x + s * 0.115, m = BOUGAIN[k]; f.tube([b, 0, z + 0.014], [b - s * 0.02, 0.3, z + 0.014], 0.007, 0x6a5038, false, 4);
  for (let i = 0; i < 6; i++) f.ball(0.03 + (i % 3) * 0.006, b - s * (0.01 + i * 0.012) + Math.sin(i * 2.3) * 0.02, 0.13 + i * 0.036, z + 0.02, i % 3 === 1 ? 0x5f9a4a : dk(m, 0.9 + (i % 2) * 0.15), false, 1, 0.8, 0.7);
  f.shell('bd', 0.15, 0.036, 0.05, u - s * 0.03, 0, z + 0.03, STONE); pot(f, u + s * 0.09, z + 0.045, 1.25, k); pot(f, x - s * 0.13, z + 0.045, 1, k + 3);
}
/** 2, la treille de la terrasse, sa vigne et sa table basse */
function pergola(h: Home) {
  const { f, cx, w } = h, T = h.H, a = w * 0.36, z0 = h.zc + 0.045, z1 = h.zf - 0.03, y = T + 0.18;
  for (const s of [-1, 1]) { for (const z of [z0, z1]) f.shell('tb', 0.013, 0.18, 0.013, cx + s * a, T, z, WOOD); f.shell('', 0.013, 0.013, z1 - z0 + 0.05, cx + s * a, y, (z0 + z1) / 2, WOOD); }
  for (let k = 0; k < 5; k++) f.shell('b', a * 2 + 0.05, 0.01, 0.011, cx, y + 0.013, z0 + (k * (z1 - z0)) / 4, dk(WOOD, 1.1));
  for (let k = 0; k < 8; k++) f.ball(0.034 + (k % 3) * 0.005, cx - a + 0.02 + (k * (2 * a - 0.04)) / 7, y + 0.026, (z0 + z1) / 2 + Math.sin(k * 1.9) * 0.06, k % 2 ? 0x74a04e : 0x5f8f42, false, 1.1, 0.45, 1);
  for (let k = 0; k < 4; k++) f.add(new THREE.ConeGeometry(0.012, 0.034, 5, 1, true).rotateX(PI), cx - a * 0.75 + k * a * 0.5, y - 0.012, z1 - 0.01 - (k % 2) * 0.05, 0x7a3a86);
  f.cyl(0.036, 0.03, 0.03, 7, cx, T + 0.004, (z0 + z1) / 2, WOOD); amphora(f, cx + 0.01, (z0 + z1) / 2, 0.5, TILE, T + 0.034); for (const s of [-1, 1]) f.shell('b', 0.05, 0.022, 0.07, cx + s * 0.09, T + 0.004, (z0 + z1) / 2, BLOOM[(h.k + (s > 0 ? 0 : 5)) % 6]);
}
/** 5, la chambre haute sous son toit en pointe, et le vélum rayé */
function upper(h: Home, scene: boolean) {
  const { f, cx, w, side: s, trim } = h, T = h.H, x = cx - s * (w / 2 - 0.15), z = h.zc - 0.02, y = T + 0.25;
  f.shell('tb', 0.25, 0.25, 0.26, x, T, z, h.wall); win(f, x, T + 0.1, z + 0.13, 0.06, 0.08, trim, dk(h.wall, 0.94)); const b = f.sub(x, z, PI), e = f.sub(x + s * 0.125, z, (s * PI) / 2); win(b, 0, T + 0.13, 0.13, 0.05, 0.06, trim, dk(h.wall, 0.94)); e.plate(0.08, 0.15, 0.01, 0.05, T, 0.004, trim);
  const A: V3 = [x, y + 0.095, z], q = 0.155; for (let i = 0; i < 4; i++) { const g = f.sub(x, z, (i * PI) / 2); pan(g, [-0.004, y + 0.095, 0], [0.004, y + 0.095, 0], [-q, y - 0.004, q], [q, y - 0.004, q], 5, 0.012); } f.ball(0.018, x, A[1] + 0.016, z, C.gold);
  if (scene) return;
  const u = cx + s * w * 0.2, L = w * 0.42, z1 = h.zf - 0.02; for (const e of [-1, 1]) f.tube([u + e * L * 0.47, T, z1], [u + e * L * 0.47, T + 0.135, z1], 0.006, WOOD, false, 4);
  awning(f, u, L, T + 0.17, T + 0.135, h.zc + 0.02, z1, trim, 7); f.shell('b', 0.15, 0.03, 0.055, u, T + 0.004, h.zc + 0.1, IVORY); f.ball(0.02, u - 0.055, T + 0.045, h.zc + 0.1, h.base, false, 0.8, 0.7, 1.1); pot(f.sub(u + 0.11, h.zc + 0.17), 0, 0, 1); 
}
/** La cour de derrière, une sur quatre : l'olivier dans son muret, les herbes, la corde à linge, le four à pain */
function yard(h: Home) {
  const b = h.f.sub(h.cx, h.zc - 0.25, PI), q = (h.o.v + h.k) % 4;
  if (q === 0) { olive(b, -0.04, 0.09, 1.05); b.shell('b', 0.24, 0.035, 0.018, -0.04, 0, 0.15, STONE); amphora(b, 0.09, 0.05); }
  else if (q === 1) { patch(b, -0.04, 0.1, 0.26, h.k); pot(b, -0.22, 0.08, 1, h.k); }
  else if (q === 2) washing(b, -0.07, 0.12, 0.42, h.k, WOOD);
  else { b.add(new THREE.SphereGeometry(0.07, 8, 3, 0, PI * 2, 0, PI / 2), -0.08, 0.02, 0.08, 0xe0b090); b.shell('b', 0.16, 0.022, 0.15, -0.08, 0, 0.08, STONE); b.shell('rlbdt', 0.045, 0.04, 0.003, -0.08, 0.025, 0.148, 0x3a2018, true); amphora(b, 0.06, 0.06, 1.1); }
}
/** Le devant clos, quand la maison ne donne pas sur la rue */
function court(h: Home, gx: number) {
  const f = h.f, c = h.kind === 2 ? h.wall : STONE; f.shell('rlbdf', h.w, 0.004, 0.2, h.cx, 0, h.zf + 0.12, 0xdcc9a0);
  for (const [a, b] of [[h.x0, gx - 0.075], [gx + 0.075, h.x1]]) if (b - a > 0.02) { f.shell('b', b - a, 0.06, 0.026, (a + b) / 2, 0, 0.445, c); f.shell('b', b - a + 0.01, 0.012, 0.038, (a + b) / 2, 0.06, 0.445, h.kind === 2 ? h.trim : TILE); }
  const x = h.cx - Math.sign(gx - h.cx || h.side) * h.w * 0.37; if (h.k % 2) cypress(f, x, 0.39, 1.05); else olive(f, x, 0.39, 0.95);
}

/** Petit chien assis qui aboie, tourné vers +x */
function pup(d: Lean, c: number) {
  d.add(new THREE.BoxGeometry(0.03, 0.055, 0.032), -0.004, 0.032, 0, c, false, 0.35); d.box(0.03, 0.028, 0.03, 0.012, 0.062, 0, c); d.box(0.018, 0.013, 0.016, 0.032, 0.066, 0, IVORY); d.box(0.007, 0.007, 0.008, 0.043, 0.076, 0, 0x1c1410);
  for (const s of [-1, 1]) { d.box(0.01, 0.036, 0.01, 0.014, 0, s * 0.01, c); d.cone(0.008, 0.02, 4, 0.006, 0.088, s * 0.011, dk(c, 0.7)); } d.tube([-0.018, 0.012, 0], [-0.045, 0.04, 0], 0.005, c, false, 4); d.wall(0.02, 0.02, 0.008, 6, 0.008, 0.055, 0, 0xc8402e);
}
/** Domus : la mosaïque du molosse, le visiteur en haut de la colonne, et le vrai chien */
function sceneDog(h: Home, x: number, cz: number, cols: number[]) {
  const f = h.f, s = h.side, z0 = 0.35, z1 = 0.495, G = (y: number, P: [number, number][], c: number) => facet(f, P.map(([u, v]): V3 => [x + u * s, y, (z0 + z1) / 2 - v]), c), O = (P: [number, number][]) => (s > 0 ? P : [...P].reverse());
  G(0.0245, O([[-0.17, -0.0725], [0.17, -0.0725], [0.17, 0.0725], [-0.17, 0.0725]]), 0x2c2826); G(0.026, O([[-0.16, -0.063], [0.16, -0.063], [0.16, 0.063], [-0.16, 0.063]]), IVORY); f.shell('tb', 0.34, 0.024, 0.145, x, 0, (z0 + z1) / 2, STONE);
  // le molosse : corps, pattes, queue, gueule ouverte, crocs et collier rouge
  const K = 0x2c2826; for (const P of [[[-0.09, -0.012], [0.03, -0.018], [0.05, 0.032], [-0.08, 0.022]], [[0.02, 0.0], [0.07, 0.006], [0.085, 0.055], [0.04, 0.05]], [[0.06, 0.028], [0.135, 0.032], [0.13, 0.046], [0.085, 0.058], [0.055, 0.05]], [[0.06, 0.008], [0.12, 0.004], [0.122, 0.014], [0.07, 0.026]], [[-0.13, 0.05], [-0.09, 0.008], [-0.075, 0.018], [-0.12, 0.058]],
    [[-0.09, -0.055], [-0.07, -0.055], [-0.055, 0.0], [-0.085, 0.0]], [[-0.055, -0.055], [-0.037, -0.055], [-0.045, 0.0], [-0.068, 0.0]], [[0.01, -0.055], [0.028, -0.055], [0.03, 0.0], [0.005, 0.0]], [[0.045, -0.055], [0.064, -0.055], [0.055, 0.005], [0.03, 0.0]]] as [number, number][][]) G(0.0275, O(P), K);
  G(0.029, O([[0.045, 0.006], [0.058, 0.004], [0.068, 0.034], [0.05, 0.036]]), 0xc8402e); G(0.029, O([[0.08, 0.022], [0.12, 0.012], [0.128, 0.034]]), 0xd8503e);
  // les visiteurs, chacun sa colonne ; le paquet lâché
  cols.forEach((c, i) => { const y = i ? 0.085 : 0.115; folk(h.K, f, c, cz + 0.046, PI + 0.25 * (c > x ? 1 : -1), i ? 0xe8b040 : 0x5a7ab8, { sit: true, y, legs: SKIN, hair: i ? 0xc8a050 : 0x3a2a20, L: [-0.018, y + 0.088, 0.052], R: [0.018, y + 0.076, 0.052] }); });
  const e = Math.sign(cols[0] - x); pup(f.sub(cols[0] + e * 0.1, cz + 0.045, e > 0 ? PI + 0.2 : -0.2, 1.1), 0xe8d8b8); f.box(0.06, 0.035, 0.045, x + e * 0.225, 0, 0.44, 0xc8a878, false, 0, 0.5); f.box(0.062, 0.036, 0.01, x + e * 0.225, 0, 0.44, 0xc8402e, false, 0, 0.5);
}
/** Taberna : le philosophe dans sa jarre, et le roi qui lui cache le soleil */
function scenePhilosopher(h: Home) {
  const f = h.f, s = -h.side, x = h.cx - s * 0.16, z = 0.4, c = TILE, R = 0.088; let u = -0.11;
  for (const [l, a, b, k] of [[0.05, 0.035, 0.07, 0.86], [0.06, 0.07, R, 0.95], [0.08, R, R, 1], [0.05, R, 0.066, 0.95], [0.022, 0.078, 0.078, 0.88]]) { f.add(new THREE.CylinderGeometry(b, a, l, 9, 1, true).rotateZ(-s * (PI / 2)), x + s * (u + l / 2), R, z, dk(c, k)); u += l; }
  f.add(new THREE.CircleGeometry(0.076, 9).rotateY(s * (PI / 2)), x + s * (u - 0.004), R, z, DARK, true); f.add(new THREE.CircleGeometry(0.035, 9).rotateY(-s * (PI / 2)), x - s * 0.11, R, z, dk(c, 0.8)); f.add(new THREE.CylinderGeometry(R + 0.002, R + 0.002, 0.014, 9, 1, true).rotateZ(PI / 2), x + s * 0.02, R, z, 0x8a4a34);
  for (const e of [-1, 1]) f.box(0.03, 0.022, 0.03, x + s * 0.03, 0, z + e * 0.075, STONE);
  const g = folk(h.K, f, x + s * (u + 0.022), z, s * (PI / 2), SKIN, { sit: true, y: 0.03, skirt: 0xb8a080, skin: SKIN, hair: 0xe0dcd4, bald: true, beard: [0xe8e4dc, 0.075, 0.034], L: [-0.03, 0.05, 0.05], R: [0.07, 0.15, 0.05] }); g.box(0.03, 0.03, 0.008, 0.078, 0.145, 0.055, SKIN);
  // le roi : cuirasse et casque d'or, panache et manteau rouges, son ombre sur le philosophe
  const kx = x + s * (u + 0.17), q = folk(h.K, f, kx, z - 0.005, -s * (PI / 2), 0xe0b040, { skirt: 0xc83a34, hat: 'helmet', hatColor: 0xe8c050, L: [-0.062, 0.1, 0.02], R: [0.062, 0.11, 0.035] });
  q.shell('b', 0.072, 0.125, 0.012, 0, 0.02, -0.03, 0xc83a34); q.shell('b', 0.012, 0.03, 0.062, 0, 0.196, -0.008, 0xd84a3e); q.tube([-0.062, 0, 0.024], [-0.062, 0.25, 0.024], 0.0045, WOOD, false, 4); q.cone(0.009, 0.03, 4, -0.062, 0.25, 0.024, 0xd4dae0);
  const E = (y: number, x1: number, r: number, k: number) => f.add(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2).scale(1.7, 1, 0.8), x1, y, z, k); E(0.004, x + s * (u + 0.07), 0.06, 0x8a7a5a);
}
/** Maison blanche : le fils tombé du ciel dans la jarre, ses ailes en l'air, le père qui n'ose pas regarder */
function sceneWings(h: Home) {
  const f = h.f, s = h.side, T = h.H, x = h.cx + s * (h.o.v === 5 ? 0.13 : 0), z = h.zf - 0.09, y = T + 0.085;
  f.wall(0.056, 0.034, 0.06, 8, x, T + 0.004, z, TILE); f.wall(0.044, 0.056, 0.022, 8, x, T + 0.064, z, dk(TILE, 0.9)); f.wall(0.05, 0.05, 0.012, 8, x, T + 0.084, z, TILE);
  f.box(0.055, 0.05, 0.036, x, y, z, 0xe8b040); f.shell('', 0.057, 0.012, 0.038, x, y + 0.044, z, 0x8a5a34);
  for (const e of [-1, 1]) {
    f.tube([x + e * 0.014, y + 0.05, z], [x + e * 0.03, y + 0.1, z + 0.02 * e], 0.0125, SKIN, false, 5); f.tube([x + e * 0.03, y + 0.1, z + 0.02 * e], [x + e * 0.05, y + 0.15, z - 0.01 * e], 0.0115, SKIN, false, 5); f.box(0.018, 0.012, 0.036, x + e * 0.052, y + 0.15, z - 0.01 * e + 0.008, 0x8a5a34);
    // l'aile : cinq longues plumes en éventail, puis les courtes
    for (let k = 0; k < 6; k++) { const a = 0.12 + k * 0.23, L = 0.24 - k * 0.014, P = (r: number, t: number, d: number): V3 => [x + e * (0.03 + Math.cos(a + t) * r), y + 0.015 + Math.sin(a + t) * r, z - 0.02 - k * 0.004 + d]; const q = [P(0.02, 0, 0), P(L * 0.8, -0.13, 0.008), P(L, 0, 0), P(L * 0.8, 0.13, -0.004)]; cloth(f, e > 0 ? q : q.reverse(), k % 2 ? WHITE : 0xffffff, 0.84); if (k < 5) { const w = [P(0.02, 0, 0.01), P(L * 0.42, -0.12, 0.016), P(L * 0.5, 0.05, 0.01), P(L * 0.42, 0.14, 0.008)]; facet(f, e > 0 ? w : w.reverse(), 0xe8c06a); } }
  }
  // les plumes perdues, sur la terrasse et devant la porte
  for (let k = 0; k < 7; k++) { const a = H(k, 91) * 6.28, on = k < 3, u = on ? x + (H(k, 92) - 0.5) * 0.3 : h.cx + (H(k, 93) - 0.5) * h.w * 0.8, v = on ? z + 0.045 : h.zf + 0.06 + H(k, 94) * 0.16; f.add(new THREE.CircleGeometry(0.02, 4).scale(1, 1, 0.36).rotateX(-PI / 2).scale(1, 1, 0.36), u, on ? T + 0.008 : 0.028, v, 0xffffff, false, 0, a); }
  const px = x - s * 0.17 * (h.o.v === 5 ? -1 : 1), p = folk(h.K, f, Math.max(h.x0 + 0.06, Math.min(h.x1 - 0.06, px)), z + 0.005, (px < x ? 1 : -1) * 0.9, 0x5a7ab8, { y: T + 0.004, skirt: 0x5a7ab8, skin: SKIN, hair: 0xe0dcd4, beard: [0xe8e4dc, 0.05, 0.03], L: [-0.012, T + 0.172, 0.03], R: [0.014, T + 0.168, 0.032] }); p.shell('b', 0.06, 0.012, 0.04, 0, T + 0.078, 0, C.gold);
}

/** De loin : les masses, le toit, la porte et les fenêtres éclairées, ce qui fait la silhouette de chaque façade */
function far(h: Home, P: Parts) {
  const F = new Lean(P, 0, 0, 0, 1, 0), { cx, w, zc, x0, x1, kind, wall, base, trim, side: s } = h, T = h.H, v = h.o.v, z = h.zf, sc = !!h.o.scene;
  F.shell('b' + (kind < 2 ? 't' : ''), w, T, 0.5, cx, 0, zc, wall); F.shell('rlbdt', w, 0.07, 0.003, cx, 0.03, z + 0.002, base);
  for (const e of [-1, 1]) { const x = e < 0 ? x0 : x1; if (kind < 2) facet(F.sub(x, zc, (e * PI) / 2), [[-HD, T, 0], [HD, T, 0], [0, T + RH, 0]], wall); }
  if (kind === 2) { F.shell('bt', w, 0.1, 0.25, cx, T, zc - 0.125, wall); F.shell('b', w, 0.045, 0.028, cx, T, z - 0.014, wall); }
  h.P.to(F).plain(TILE, dk(TILE, 0.7), 2);
  const lit = (x: number, y: number, a: number, b: number, d = 0.004) => F.shell('rlbdt', a, b, 0.003, x, y, z + d, DARK, true), door = (x: number, c: number) => F.shell('rlbdt', 0.12, 0.18, 0.003, x, 0.02, z + 0.005, c);
  const B = F.sub(cx, zc - 0.25, PI); B.shell('rlbdt', 0.06, 0.07, 0.003, 0, T * 0.6, 0.002, DARK, true); B.shell('rlbdt', 0.1, 0.18, 0.003, w / 2 - 0.14, 0.02, 0.002, DOOR[h.k]);
  if (kind < 2) F.shell('b', 0.075, 0.17, 0.075, h.x1 - 0.11, T + RH - 0.06, zc - 0.07, wall);
  const slab = (x: number, a: number, y1: number, y0: number, z1: number, c: number) => cloth(F, [[x - a, y0, z1], [x + a, y0, z1], [x + a, y1, z], [x - a, y1, z]], c, 0.6);
  if (v === 0) {
    const z1 = z + 0.14; for (const e of [-1, 1]) { F.shell('tb', 0.03, 0.27, 0.03, cx + e * 0.12, 0, z + 0.11, WHITE); const q: V3[] = [[cx, 0.43, z1], [cx + e * 0.19, 0.3, z1], [cx + e * 0.19, 0.3, zc + 0.05], [cx, 0.43, zc + 0.05]]; facet(F, e > 0 ? q : q.reverse(), dk(TILE, e > 0 ? 1 : 0.92)); }
    F.shell('td', 0.31, 0.03, 0.13, cx, 0.27, z + 0.065, WHITE); facet(F, [[cx - 0.17, 0.3, z1 - 0.004], [cx + 0.17, 0.3, z1 - 0.004], [cx, 0.42, z1 - 0.004]], base); door(cx, DOOR[h.k]); for (const e of [-1, 1]) lit(cx + e * w * 0.36, 0.15, 0.055, 0.07);
  } else if (v === 3) { slab(cx, 0.25, 0.275, 0.236, z + 0.145, TILE); for (let i = 0; i < 4; i++) F.shell('tb', 0.024, 0.236, 0.024, cx - 0.222 + i * 0.148, 0, z + 0.105, WHITE); door(cx, DOOR[h.k]); for (const e of [-1, 1]) lit(cx + e * 0.148, 0.1, 0.05, 0.06, 0.005); }
  else if (v === 1) { const x = cx - s * w * 0.14, bw = Math.min(w * 0.52, 0.44); lit(x, 0.05, bw, 0.18); F.shell('b', bw * 0.9, 0.13, 0.08, x, 0, z + 0.04, 0xf0eade); slab(x, bw / 2 + 0.02, 0.25, 0.2, z + (sc ? 0.08 : 0.135), base); door(cx + s * w * 0.33, DOOR[h.k]); F.shell('d', w * 0.86, 0.07, 0.085, cx, 0.278, z + 0.042, WOOD); for (const e of [-1, 1]) lit(cx + e * w * 0.27, 0.35, 0.07, 0.06); }
  else if (v === 4) { for (const e of [-1, 1]) lit(cx + e * w * 0.235, 0.03, Math.min(w * 0.3, 0.26), 0.18); F.shell('b', Math.min(w * 0.34, 0.28), 0.1, 0.1, cx - s * w * 0.235, 0, z + 0.055, WOOD); F.shell('rlbdt', w * 0.84, 0.13, 0.003, cx, 0.28, z + 0.003, dk(base, 0.95)); F.shell('d', w * 0.86, 0.055, 0.05, cx, 0.262, z + 0.027, WHITE); for (let i = 0; i < 5; i++) F.shell('tbd', 0.02, 0.09, 0.01, cx - w * 0.42 + i * w * 0.21, 0.317, z + 0.034, WHITE); }
  else { const x = cx + s * w * 0.2; door(x, trim); lit(cx - s * w * 0.2, 0.14, 0.08, 0.085); for (const e of [-1, 1]) F.shell('rlbdt', 0.035, 0.09, 0.003, cx - s * w * 0.2 + e * 0.06, 0.14, z + 0.004, trim); F.box(0.055, 0.1, 0.035, x + s * 0.105, 0.11, z + 0.018, BOUGAIN[h.k]); F.box(0.07, 0.08, 0.04, x + s * 0.085, 0.2, z + 0.02, dk(BOUGAIN[h.k], 1.1));
    const q = h.free(s) ? s : h.free(-s) ? -s : 0; if (q) for (let k = 0; k < 3; k++) F.shell(q > 0 ? 'lb' : 'rb', 0.075, 0.1 * (k + 1), 0.1, (q > 0 ? x1 : x0) + q * 0.0375, 0, z - 0.055 - k * 0.1, wall);
    if (v === 2 && !sc) { for (const e of [-1, 1]) F.shell('tbd', 0.016, 0.18, 0.016, cx + e * w * 0.36, T, z - 0.03, WOOD); F.shell('', w * 0.76, 0.03, 0.18, cx, T + 0.18, zc + 0.13, 0x6a9a48); }
    if (v === 5) { const u = cx - s * (w / 2 - 0.15), g = zc - 0.02; F.shell('tb', 0.25, 0.25, 0.26, u, T, g, wall); F.add(new THREE.ConeGeometry(0.215, 0.1, 4, 1, true).rotateY(PI / 4), u, T + 0.295, g, TILE); F.shell('rlbdt', 0.07, 0.08, 0.003, u, T + 0.1, g + 0.132, DARK, true); if (!sc) cloth(F, [[cx + s * w * 0.2 - w * 0.21, T + 0.135, z - 0.02], [cx + s * w * 0.2 + w * 0.21, T + 0.135, z - 0.02], [cx + s * w * 0.2 + w * 0.21, T + 0.17, zc + 0.02], [cx + s * w * 0.2 - w * 0.21, T + 0.17, zc + 0.02]], trim); }
  }
  if (sc && kind === 0) { F.shell('rlbdf', 0.34, 0.026, 0.145, cx, 0, 0.42, IVORY); F.shell('rlbdf', 0.2, 0.029, 0.06, cx, 0, 0.42, 0x2c2826); F.box(0.05, 0.1, 0.05, cx + s * (v ? 0.222 : 0.12), 0.12, z + (v ? 0.15 : 0.155), 0x5a7ab8); }
  if (sc && kind === 1) { F.add(new THREE.CylinderGeometry(0.088, 0.06, 0.24, 6).rotateZ(s * (PI / 2)), cx + s * 0.16, 0.088, 0.4, TILE); blob(F, cx - s * 0.02, 0.4, 0, SKIN); blob(F, cx - s * 0.16, 0.4, 0.06, 0xc83a34); }
  if (sc && kind === 2) { const x = cx + s * (v === 5 ? 0.13 : 0); F.box(0.09, 0.09, 0.09, x, T, z - 0.09, TILE); for (const e of [-1, 1]) cloth(F, [[x + e * 0.03, T + 0.1, z - 0.11], [x + e * 0.24, T + 0.12, z - 0.11], [x + e * 0.17, T + 0.27, z - 0.12], [x + e * 0.05, T + 0.32, z - 0.13]], WHITE); }
  if (!h.o.F) F.shell('b', w, 0.07, 0.03, cx, 0, 0.445, kind === 2 ? wall : STONE);
}

/** La maison de l'Antiquité (`o.v`, de 0 à 5) : le gros œuvre, la façade de sa variante, puis la cour, ou la scène */
export function antiqueHouse(p: Parts, o: HouseO, x0: number, x1: number, zc: number, rw: number, rcx: number, K: ModelKit) {
  const f = new Lean(p, 0, 0, 0, 1, 0), free = (s: number) => (s < 0 ? !o.L : !o.R), kind = o.v % 3, k = (o.v + (o.L ? 1 : 0) + (o.R ? 2 : 0)) % 4, T = TOP[kind], r0 = rcx - rw / 2, r1 = rcx + rw / 2;
  const P = kind < 2 ? new Pitch(f, T, RH, HD, zc, 0.07, r0, r1, free) : new Pitch(f, T + 0.075, 0.1, 0.25, zc - 0.25, 0.035, r0, r1, free); P.step = true; if (kind === 2) P.sides = [1];
  const h: Home = { K, f, o, x0, x1, w: x1 - x0, cx: (x0 + x1) / 2, zc, zf: zc + 0.25, r0, r1, kind, H: T, k, side: k % 2 ? 1 : -1, wall: WALL[kind][k], base: kind === 2 ? TRIM[k] : BASE[k], trim: TRIM[(k + (kind ? 0 : 1)) % 4], free, P };
  const { cx, w, side: s, zf } = h, sc = !!o.scene; shellOf(h); if (kind < 2) flue(h, x1 - 0.11);
  let gx = cx;
  if (o.v === 0) { gate(h, cx, DOOR[k]); porch(h, cx); for (const e of [-1, 1]) { win(f, cx + e * w * 0.36, 0.15, zf, 0.05, 0.07); if (!sc) { amphora(f, cx + e * 0.2, zf + 0.05, 1.1, e > 0 ? TILE : 0xc8a070); pot(f, cx + e * w * 0.42, zf + 0.045, 1.15, k); } } }
  else if (o.v === 3) { gate(h, cx, DOOR[k], WHITE, zf + 0.003); gallery(h, cx); if (!sc) climber(f, cx + s * (w / 2 - 0.045), 0.02, 0.24, zf + 0.004, -s, k); if (!sc) { pot(f, cx - s * (w / 2 - 0.05), zf + 0.05, 1.3, k + 2); amphora(f, cx - 0.148, zf + 0.05, 0.9, TILE, 0.022); } }
  else if (o.v === 1) { shop(h, sc); gx = cx + s * w * 0.33; if (!sc) amphora(f, cx + s * w * 0.2, zf + 0.05, 1.15); }
  else if (o.v === 4) { loggia(h, sc); gx = cx + s * w * 0.235; }
  else { whiteFront(h); stair(h); gx = cx + s * w * 0.2; if (o.v === 5) upper(h, sc); else if (!sc) pergola(h); }
  lamp(f, o.v === 4 ? cx : gx - s * (o.v === 0 ? 0.095 : 0.1), 0.2, zf); if (!sc && kind < 2 && k !== 2) for (const [u, r] of [[-0.12, 0.3], [-0.06, 2.6]].slice(k ? 0 : 1)) dove(f, cx + u, T + RH + 0.036, zc, r);
  yard(h); if (!o.F) court(h, gx);
  if (sc) { if (kind === 0) sceneDog(h, cx, zf + (o.v ? 0.105 : 0.11), o.v ? [cx + s * 0.222, cx - s * 0.222] : [cx + s * 0.12]); else if (kind === 1) scenePhilosopher(h); else sceneWings(h); }
  if (K.far) far(h, K.far());
}
