import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, IRON, H, dk, barrel, sitter, horse, flowers, blob, neonWord } from './maquette';
import { discWater, splashRing, splashWater, rectWater, fallWater, waterTint } from './buildingWater';
import { bicycle, lampPost } from './police';
import { folk, type FolkO } from './barber';
import { limb, sign } from './fire';
import { tuft } from './health';
import { sector } from './senate';
import { TEAM_A, TEAM_B, TEAM_BANNER, TEAM_FLAG } from './teamPaint';

/**
 * Le monument de la concorde (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 6b, 24 déc. 2026), âges 2 à 5, de -1
 * à 1. Toujours les trois piliers sous un même anneau d'or, un par peuple, aux couleurs de l'ancien modèle : le nôtre, colonne
 * de pierre claire à notre blason (au fond), celui des Sablais, fût blanc à bandeaux turquoise et bulbe d'or (à droite), celui
 * des Jadéens, laqué de rouge sous ses toits verts (à gauche). Sous l'anneau, à chaque âge, une façon de faire la paix.
 * - Moyen Âge, le jour du traité : les trois chefs signent un parchemin si long qu'une chèvre en mange déjà l'autre bout, les
 *   soldats enterrent leurs armes (l'un d'eux n'arrive pas à lâcher la sienne), les tentes des délégations, le lâcher de colombes.
 * - Âge industriel, le manège de la paix : sous l'anneau tournent les chevaux, les chameaux et les dragons, montés par des
 *   ministres en haut-de-forme ; le discours qui endort tout le monde, le photographe sous son voile, la fanfare, les ballons.
 * - Époque moderne, la fontaine : l'anneau laisse tomber un rideau de pluie, la grande colombe de papier plié s'y pose ; les
 *   trois jardins, les enfants trempés, la photo de groupe où tout le monde ferme les yeux.
 * - Âge futuriste, les trois mains : trois bras de lumière empilent leurs mains sous l'anneau qui flotte et tourne ; le robot
 *   interprète traduit « je t'aime » par « poisson » et fume des oreilles.
 */
const STONE = 0xe8e0cf, PALE = 0xf4efe4, TURQ = 0x2aa8a0, LACQ = 0xc0392e, JADE = 0x2f7a5a, GOLD = C.gold, WHITE = 0xf4f2ee, LIT = 0xffd27a, WATER = 0x4a9ac4, SAND = 0xf8f6f0;
/** Rayon du cercle des piliers ; où ils se dressent : le nôtre au fond, les Sablais à droite, les Jadéens à gauche */
const R = 0.52, SPOT: [number, number][] = [PI, PI / 3, -PI / 3].map((a) => [Math.sin(a) * R, Math.cos(a) * R]);

// ---------- Pièces des quatre âges ----------

/** Pavage rond : des couronnes de dalles, `n` dalles par couronne, quelques-unes manquantes */
function roundPaving(f: Lean, rs: number[], ns: number[], c: number, seed: number, skip = 0.06, y = 0) {
  ns.forEach((n, i) => { for (let k = 0; k < n; k++) if (H(k + i * 40, seed) > skip) { const a = (k / n) * PI * 2 + i * 0.3, d = 0.006 / rs[i]; f.add(sector(rs[i] + 0.004, rs[i + 1] - 0.004, 0, 0, a + d, a + (PI * 2) / n - d, n > 14 ? 1 : 2, 't'), 0, y, 0, dk(c, 0.9 + H(k + i * 40, seed + 1) * 0.15)); } });
}
/** Ruban plat (parchemin, tapis) qui suit les points `pts`, large de `w`, vu des deux côtés */
function ribbon(f: Lean, pts: V3[], w: number, c: number) {
  const side = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1; return [(-dz / L) * w * 0.5, (dx / L) * w * 0.5]; });
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], [s, t] = [side[i], side[i + 1]]; quad(f.p, f.w(a[0] + s[0], a[1], a[2] + s[1]), f.w(b[0] + t[0], b[1], b[2] + t[1]), f.w(b[0] - t[0], b[1], b[2] - t[1]), f.w(a[0] - s[0], a[1], a[2] - s[1]), c, false, true); }
}
/** Colombe : posée, ou en vol les ailes ouvertes (`fly`) */
function dove(f: Lean, x: number, y: number, z: number, ry: number, fly = false, k = 1) {
  const g = f.sub(x, z, ry, k), Y = y / k;
  g.add(new THREE.OctahedronGeometry(0.02, 0).scale(0.8, 0.75, 1.5), 0, Y + 0.014, 0, 0xffffff); g.box(0.014, 0.014, 0.014, 0, Y + 0.02, 0.026, 0xffffff); g.plate(0.005, 0.004, 0.01, 0, Y + 0.024, 0.036, 0xf2a03a); g.box(0.018, 0.003, 0.022, 0, Y + 0.014, -0.034, 0xe8ecf0);
  if (fly) for (const s of [-1, 1]) g.box(0.05, 0.003, 0.024, s * 0.034, Y + 0.022, 0, 0xffffff, false, s * 0.5);
}
/** Habitant d'un des trois peuples (0 : nous, 1 : les Sablais, 2 : les Jadéens), sa tenue et sa coiffe */
function guest(K: ModelKit, f: Lean, x: number, z: number, ry: number, who: number, o: FolkO & { noble?: boolean; hatless?: boolean } = {}): Lean {
  const body = [TEAM_A, TURQ, LACQ][who], g = folk(K, f, x, z, ry, body, { skirt: o.noble ? [TEAM_B, 0xf4ecd8, 0x8a2a24][who] : undefined, legs: [0x4a4640, 0xf0e8d8, 0x3a2a2a][who], hair: [0x6a4a2a, 0x2a2420, 0x1e1a1a][who], ...o }), t = (o.y ?? 0) + (o.sit ? 0.112 : 0.17);
  if (o.hatless) return g;
  if (who === 0 && o.noble) { g.wall(0.021, 0.018, 0.016, 6, 0, t + 0.012, 0, GOLD); g.shell('bf', 0.06, 0.1, 0.014, 0, t - 0.13, -0.022, 0x8a2a3a); }
  else if (who === 1) { g.ball(0.0225, 0, t + 0.012, 0, SAND, false, 1, 0.68, 1); if (o.noble) g.box(0.008, 0.014, 0.006, 0, t + 0.012, 0.021, GOLD); }
  else if (who === 2) g.cone(o.noble ? 0.034 : 0.042, 0.026, 8, 0, t + 0.004, 0, o.noble ? 0x2a2226 : 0xe0c890);
  return g;
}
/** Le chapiteau rond d'or, fait d'une portion d'anneau : l'anneau de la concorde, à la hauteur `y` */
function ring(f: Lean, y: number, seg = 30, r0 = R - 0.05, r1 = R + 0.05, h = 0.045, c = GOLD) {
  f.add(sector(r0, r1, 0, h, 0, PI * 2, seg, 'toi'), 0, y, 0, c); f.add(sector(r1, r1 + 0.012, 0, 0.012, 0, PI * 2, seg, 'to'), 0, y, 0, dk(c, 0.86)); f.add(sector(r1, r1 + 0.012, 0, 0.01, 0, PI * 2, seg, 'to'), 0, y + h - 0.01, 0, dk(c, 1.06));
}
/** Petit toit retroussé des Jadéens */
function pagoda(f: Lean, x: number, y: number, z: number, r: number, h = 0.05) {
  f.add(new THREE.ConeGeometry(r, h, 4).rotateY(PI / 4), x, y + h / 2, z, JADE); f.add(new THREE.ConeGeometry(r * 0.62, h * 0.9, 4).rotateY(PI / 4), x, y + h * 0.75, z, dk(JADE, 1.15));
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(0.012, 0.02, 0.012, x + s * r * 0.69, y - 0.002, z + t * r * 0.69, GOLD);
}
/** Les trois piliers jusqu'à la hauteur `h` de l'anneau, et ce qui les coiffe */
function pillars(f: Lean, h: number, age: number) {
  { // le nôtre : pierre claire, notre blason
    const [x, z] = SPOT[0]; f.box(0.2, 0.04, 0.2, x, 0, z, dk(STONE, 0.94)); f.box(0.16, 0.05, 0.16, x, 0.04, z, PALE);
    if (age === 2) { f.wall(0.036, 0.036, h - 0.14, 8, x, 0.09, z, STONE); for (const s of [-1, 1]) for (const t of [-1, 1]) f.wall(0.014, 0.014, h - 0.14, 5, x + s * 0.034, 0.09, z + t * 0.034, PALE); }
    else f.wall(0.044, 0.052, h - 0.14, 10, x, 0.09, z, PALE);
    for (const y of [0.09, h * 0.52]) f.cyl(0.062, 0.062, 0.02, 8, x, y, z, STONE);
    f.wall(0.075, 0.046, 0.05, 8, x, h - 0.055, z, STONE); if (age === 3) for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; f.box(0.014, 0.034, 0.008, x + Math.sin(a) * 0.066, h - 0.055, z + Math.cos(a) * 0.066, PALE, false, 0, a); }
    f.box(0.15, 0.03, 0.15, x, h + 0.045, z, PALE); for (const s of [-1, 1]) for (const t of [-1, 1]) f.cone(0.016, 0.06, 4, x + s * 0.058, h + 0.075, z + t * 0.058, STONE);
    f.wall(0.0, 0.055, 0.2, 8, x, h + 0.075, z, STONE); f.ball(0.02, x, h + 0.285, z, GOLD);
    for (const s of [-1, 1]) { f.box(0.1, 0.17, 0.004, x, h * 0.55, z + s * 0.066, TEAM_BANNER); f.box(0.11, 0.008, 0.01, x, h * 0.55 + 0.17, z + s * 0.066, GOLD); }
  }
  { // celui des Sablais : blanc à bandeaux turquoise, balcon ajouré, bulbe d'or
    const [x, z] = SPOT[1]; f.cyl(0.105, 0.115, 0.04, 8, x, 0, z, 0xe8dcc0); f.cyl(0.085, 0.095, 0.05, 8, x, 0.04, z, PALE); f.wall(0.05, 0.058, h - 0.09, 8, x, 0.09, z, SAND);
    for (const t of [0.24, 0.5, 0.76]) { const y = 0.09 + (h - 0.09) * t, r = 0.0615 - t * 0.008; f.wall(r, r, 0.034, 8, x, y, z, TURQ); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4 + PI / 8, g = f.sub(x + Math.sin(a) * r * 0.93, z + Math.cos(a) * r * 0.93, a); g.add(new THREE.CircleGeometry(0.009, 4), 0, y + 0.017, 0.003, GOLD); } }
    f.wall(0.088, 0.05, 0.045, 8, x, h - 0.05, z, SAND); f.cyl(0.064, 0.064, 0.05, 8, x, h + 0.045, z, SAND); for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + 0.4; f.sub(x, z, a).plate(0.024, 0.034, 0.004, 0, h + 0.05, 0.062, TURQ); }
    f.add(new THREE.LatheGeometry([[0.05, 0], [0.075, 0.035], [0.072, 0.065], [0.04, 0.105], [0.012, 0.135], [0, 0.17]].map(([a, b]) => new THREE.Vector2(a, b)), 8), x, h + 0.095, z, GOLD); f.ball(0.012, x, h + 0.275, z, GOLD);
  }
  { // celui des Jadéens : laqué de rouge, bagues d'or, deux toits verts, lanternes
    const [x, z] = SPOT[2]; f.box(0.19, 0.04, 0.19, x, 0, z, 0x6a5a4c); f.box(0.15, 0.05, 0.15, x, 0.04, z, 0x7a6a5a); f.wall(0.046, 0.048, h - 0.05, 9, x, 0.09, z, LACQ);
    for (const y of [0.09, h * 0.5 - 0.02, h - 0.03]) f.cyl(0.056, 0.056, 0.02, 8, x, y, z, GOLD);
    pagoda(f, x, h * 0.5, z, 0.14, 0.055); f.box(0.09, 0.05, 0.09, x, h + 0.045, z, LACQ); pagoda(f, x, h + 0.095, z, 0.135, 0.06); f.box(0.05, 0.03, 0.05, x, h + 0.15, z, LACQ); pagoda(f, x, h + 0.18, z, 0.085, 0.05); f.cone(0.012, 0.055, 5, x, h + 0.235, z, GOLD);
    for (const s of [-1, 1]) for (const y of [h * 0.5]) { f.box(0.003, 0.02, 0.003, x + s * 0.09, y - 0.018, z + s * 0.09, IRON); f.ball(0.02, x + s * 0.09, y - 0.036, z + s * 0.09, 0xff7a4a, age === 5 ? 'neon' : true, 1, 1.15, 1); }
  }
}
/** Les mêmes, de loin */
function farPillars(f: Lean, h: number, seg = 14) {
  const [a, b, c] = SPOT;
  f.box(0.18, 0.09, 0.18, a[0], 0, a[1], PALE); f.wall(0.05, 0.055, h - 0.05, 5, a[0], 0.09, a[1], PALE); f.wall(0, 0.07, 0.24, 5, a[0], h + 0.045, a[1], STONE); f.box(0.1, 0.17, 0.12, a[0], h * 0.55, a[1], TEAM_BANNER);
  f.wall(0.09, 0.11, 0.09, 6, b[0], 0, b[1], PALE); f.wall(0.055, 0.058, h - 0.03, 6, b[0], 0.09, b[1], SAND); for (const t of [0.24, 0.5, 0.76]) f.wall(0.062, 0.062, 0.034, 5, b[0], 0.09 + (h - 0.09) * t, b[1], TURQ); f.ball(0.075, b[0], h + 0.13, b[1], GOLD, false, 1, 1.3, 1);
  f.box(0.16, 0.09, 0.16, c[0], 0, c[1], 0x7a6a5a); f.wall(0.047, 0.048, h, 5, c[0], 0.09, c[1], LACQ); for (const [y, r] of [[h * 0.5, 0.14], [h + 0.095, 0.135], [h + 0.18, 0.085]]) f.add(new THREE.ConeGeometry(r, 0.07, 4).rotateY(PI / 4), c[0], y + 0.035, c[1], JADE);
  f.add(sector(R - 0.05, R + 0.06, 0, 0.045, 0, PI * 2, seg, 'toi'), 0, h, 0, GOLD);
}
/** Mât et drapeau d'un peuple */
function mast(f: Lean, x: number, z: number, h: number, c: number, s = 1) { f.wall(0.005, 0.007, h, 5, x, 0, z, 0xc4cad2); f.ball(0.01, x, h, z, GOLD); f.box(0.13, 0.08, 0.004, x + s * 0.068, h - 0.095, z, c); if (c === TURQ) f.box(0.04, 0.04, 0.006, x + s * 0.068, h - 0.075, z, GOLD, false, 0.785); if (c === LACQ) f.box(0.036, 0.036, 0.006, x + s * 0.068, h - 0.073, z, 0xf2d060); }

// ---------- Moyen Âge : le jour du traité ----------

/** Chèvre (tournée vers +x local), la tête basse */
function goat(f: Lean, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry), d = dk(c, 0.7);
  g.shell('', 0.09, 0.045, 0.042, 0, 0.045, 0, c); g.box(0.03, 0.05, 0.024, 0.05, 0.05, 0, c, false, -0.9); g.box(0.042, 0.026, 0.024, 0.082, 0.055, 0, c, false, -0.35); g.box(0.008, 0.024, 0.01, 0.09, 0.036, 0, WHITE);
  for (const s of [-1, 1]) { g.box(0.007, 0.034, 0.007, 0.062, 0.08, s * 0.009, 0x6a5a48, false, 0.7); for (const u of [-0.034, 0.03]) g.shell('tb', 0.011, 0.047, 0.011, u, 0, s * 0.014, d); }
  g.box(0.02, 0.012, 0.012, -0.05, 0.085, 0, d, false, -0.5);
}
/** Chameau (tourné vers +x local), sa selle et ses pompons */
function camel(f: Lean, x: number, z: number, ry: number, coat = 0xd0a468) {
  const g = f.sub(x, z, ry);
  g.shell('', 0.14, 0.058, 0.055, 0, 0.085, 0, coat); g.ball(0.036, -0.012, 0.148, 0, dk(coat, 0.94), false, 1.1, 1, 0.8); g.shell('b', 0.075, 0.016, 0.062, -0.012, 0.128, 0, TURQ);
  g.tube([0.06, 0.115, 0], [0.105, 0.105, 0], 0.016, coat, false, 5); g.tube([0.1, 0.1, 0], [0.122, 0.185, 0], 0.014, coat, false, 5); g.box(0.05, 0.026, 0.026, 0.138, 0.18, 0, coat); g.box(0.008, 0.012, 0.028, 0.13, 0.166, 0, LACQ);
  for (const s of [-1, 1]) for (const u of [-0.052, 0.05]) g.shell('tb', 0.015, 0.087, 0.015, u, 0, s * 0.018, dk(coat, 0.86)); g.box(0.008, 0.05, 0.008, -0.074, 0.075, 0, dk(coat, 0.7));
}
/** Tente d'une délégation, ouverte vers +z local : pans rayés de deux couleurs */
function tent(f: Lean, x: number, z: number, ry: number, a: number, b: number, w = 0.3, h = 0.24) {
  const g = f.sub(x, z, ry), n = 5; for (let k = 0; k < n; k++) { const z0 = 0.14 - (k * 0.28) / n, z1 = 0.14 - ((k + 1) * 0.28) / n; for (const s of [-1, 1]) quad(f.p, g.w(0, h, z0), g.w((s * w) / 2, 0.06, z0), g.w((s * w) / 2, 0.06, z1), g.w(0, h, z1), k % 2 ? a : b, false, true); }
  for (const s of [-1, 1]) { quad(f.p, g.w((s * w) / 2, 0.06, 0.14), g.w((s * w) / 2, 0, 0.14), g.w((s * w) / 2, 0, -0.14), g.w((s * w) / 2, 0.06, -0.14), a, false, true); g.tube([(s * w) / 2, 0.06, 0.14], [s * (w / 2 + 0.06), 0, 0.2], 0.0025, 0xcdb98a, false, 3); }
  quad(f.p, g.w(0, h, -0.14), g.w(-w / 2, 0, -0.14), g.w(w / 2, 0, -0.14), g.w(0, h, -0.14), dk(b, 0.9), false, true); g.wall(0.006, 0.006, h + 0.04, 4, 0, 0, 0.14, C.darkwood); g.ball(0.012, 0, h + 0.05, 0.14, GOLD);
}
const SCROLL: V3[] = [[0.0, 0.106, -0.07], [0, 0.106, 0.078], [0, 0.003, 0.088], [0.01, 0.003, 0.2], [0.05, 0.004, 0.34], [0.15, 0.004, 0.47], [0.3, 0.004, 0.55], [0.44, 0.012, 0.585], [0.53, 0.05, 0.59]];
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p, 0, -0.06), h = 0.74, CLOTH = [0x7a2a3a, 0x2f4a7a, 0x3f6a4a][v], PAV = [0xc8baa0, 0xbcb4a4, 0xccb898][v], PARCH = 0xf6ecc8;
  f.add(new THREE.CircleGeometry(0.76, 22).rotateX(-PI / 2), 0, -0.003, 0, 0xb09a78); roundPaving(f, [0.24, 0.41, 0.58, 0.76], [9, 13, 17], PAV, 31, 0.1, 0.002); f.cyl(0.24, 0.255, 0.018, 16, 0, 0, 0, dk(PAV, 1.06));
  for (let k = 0; k < 7; k++) f.add(new THREE.PlaneGeometry(0.12, 0.075).rotateX(-PI / 2), (k % 2 ? 0.066 : -0.066) + (H(k, 3) - 0.5) * 0.02, -0.002, 0.8 + (k >> 1) * 0.082, dk(PAV, 0.9 + H(k, 4) * 0.16), false, 0, 0, (H(k, 5) - 0.5) * 0.2);
  pillars(f, h, 2); ring(f, h);
  // l'anneau est un lustre : ses bougies, ses trois chaînes, la couronne de lierre
  for (let k = 0; k < 12; k++) { const a = (k * PI) / 6 + 0.26, x = Math.sin(a) * R, z = Math.cos(a) * R; f.wall(0.009, 0.01, 0.04, 5, x, h + 0.045, z, WHITE); f.wall(0, 0.009, 0.026, 4, x, h + 0.085, z, 0xffb84a, true); if (k % 2) f.ball(0.022, Math.sin(a) * (R + 0.056), h + 0.012, Math.cos(a) * (R + 0.056), LEAF, false, 1.2, 1.3, 0.7); }
  // la table du traité et son parchemin sans fin, ses lignes, ses trois sceaux ; l'encrier, les chandelles
  f.box(0.34, 0.012, 0.15, 0, 0.09, 0, C.wood); f.shell('tb', 0.35, 0.075, 0.156, 0, 0.018, 0, CLOTH); f.shell('b', 0.352, 0.012, 0.158, 0, 0.092, 0, CLOTH); f.shell('tb', 0.354, 0.008, 0.16, 0, 0.024, 0, GOLD);
  ribbon(f, SCROLL, 0.082, PARCH);
  for (let i = 0; i < 8; i++) { if (i === 1) continue; const a = SCROLL[i], b = SCROLL[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), ry = Math.atan2(b[0] - a[0], b[2] - a[2]), tilt = -Math.atan2(b[1] - a[1], L); for (const t of [0.2, 0.5, 0.8]) f.add(new THREE.PlaneGeometry(0.056 - ((i + t * 10) % 3) * 0.008, 0.008).rotateX(-PI / 2 + tilt), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.002, a[2] + (b[2] - a[2]) * t, 0x6a5a48, false, 0, 0, ry); }
  for (const [x, c] of [[-0.022, TEAM_A], [0, TURQ], [0.022, LACQ]]) f.cyl(0.009, 0.009, 0.004, 7, x, 0.107, 0.06, c);
  for (const s of [-1, 1]) { f.cyl(0.012, 0.016, 0.01, 6, s * 0.12, 0.104, 0.03, GOLD); f.wall(0.005, 0.005, 0.045, 4, s * 0.12, 0.114, 0.03, WHITE); f.wall(0, 0.008, 0.022, 4, s * 0.12, 0.159, 0.03, 0xffc24a, true); }
  // les trois chefs : le nôtre signe, le Sablais attend son tour la plume en main, le Jadéen compte les clauses
  const quill = (q: Lean, o: V3) => q.tube([o[0], o[1], o[2]], [o[0] + 0.012, o[1] + 0.055, o[2] - 0.015], 0.003, 0xffffff, false, 3);
  guest(K, f, 0, -0.13, 0, 0, { noble: true, y: 0.018, beard: [0x8a5a30, 0.035], L: [-0.035, 0.115, 0.05], R: [0.012, 0.118, 0.07], work: { s: 1, amp: 0.1, freq: 2, tool: quill } });
  guest(K, f, 0.24, 0.02, -PI / 2 - 0.3, 1, { noble: true, beard: [0x2a2420, 0.03], R: [0.05, 0.19, 0.04], work: { s: 1, amp: 0.2, freq: 0.9, phase: 1, tool: quill } });
  guest(K, f, -0.24, 0.02, PI / 2 + 0.2, 2, { noble: true, L: [-0.02, 0.14, 0.055], R: [0.01, 0.15, 0.06], beard: [0x2a2226, 0.05, 0.012] });
  // la chèvre qui mange l'article trois, le scribe qui se prend la tête, l'encre renversée
  goat(f, 0.645, 0.58, PI + 0.1, 0xe8dcc8); folk(K, f, 0.46, 0.42, 0.7, 0x5a4636, { skirt: 0x5a4636, hair: 0x7a5a3a, L: [-0.03, 0.2, 0.012], R: [0.03, 0.2, 0.012] }); f.add(new THREE.CircleGeometry(0.03, 7).rotateX(-PI / 2), 0.37, 0.002, 0.4, 0x2a2a3a); f.cyl(0.01, 0.012, 0.018, 6, 0.36, 0, 0.375, 0x3a3a48);
  // le trou où l'on enterre les armes : épées, casque, boucliers ; celui qui en jette, celui qui creuse, celui qui ne peut pas
  {
    const g = f.sub(-0.5, 0.66); g.add(new THREE.CircleGeometry(0.115, 9).rotateX(-PI / 2), 0, 0.001, 0, 0x5a4432); g.add(sector(0.105, 0.15, 0, 0.022, 0, PI * 2, 9, 'toi'), 0, 0, 0, 0x8a6a48);
    for (const [x, z, a, t] of [[-0.03, 0.02, 0.35, 0.2], [0.04, -0.02, -0.5, 1.4], [0.0, 0.05, 0.1, 2.4]]) { const q = g.sub(x, z, t); q.box(0.012, 0.11, 0.004, 0, 0.0, 0, 0xc8ccd4, false, a); q.box(0.044, 0.009, 0.009, -Math.sin(a) * 0.1, 0.1, 0, GOLD, false, a); q.box(0.009, 0.034, 0.009, -Math.sin(a) * 0.104, 0.105, 0, C.darkwood, false, a); }
    for (const [x, z, c] of [[-0.06, -0.05, TEAM_A], [0.06, 0.05, TURQ], [0.05, -0.07, LACQ]]) { g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 8).rotateX(0.5), x, 0.022, z, c); g.ball(0.01, x, 0.03, z, GOLD); }
    guest(K, g, -0.19, -0.02, PI / 2, 2, { L: [-0.03, 0.13, 0.055], R: [0.03, 0.13, 0.055], work: { s: 1, amp: 0.35, freq: 0.9, tool: (q) => { q.box(0.012, 0.1, 0.004, 0.02, 0.1, 0.075, 0xc8ccd4, false, 0.4); } } });
    guest(K, g, 0.02, -0.2, 0.2, 1, { L: [-0.03, 0.12, 0.05], R: [0.03, 0.14, 0.05] }).tube([-0.04, 0.15, 0.03], [0.04, 0.02, 0.11], 0.005, C.wood, false, 4);
    const w = guest(K, g, -0.1, 0.19, 2.4, 0, { L: [0.012, 0.115, 0.036], R: [-0.012, 0.135, 0.036], hatless: true }); w.box(0.014, 0.14, 0.005, 0, 0.055, 0.03, 0xdfe4ea); w.box(0.046, 0.01, 0.01, 0, 0.19, 0.03, GOLD); w.ball(0.024, 0, 0.176, 0, 0x9aa3ad, false, 1, 0.8, 1); w.ball(0.005, 0.01, 0.152, 0.018, 0x7ac8ff);
  }
  // les tentes des trois délégations et leurs montures : le chameau et le cheval se reniflent
  tent(f, -0.72, -0.52, 0.75, LACQ, 0xf0d8a8); tent(f, 0.62, -0.62, -0.75, TURQ, SAND, 0.34, 0.2); tent(f, 0.02, -0.78, 0.12, TEAM_A, TEAM_B, 0.3, 0.24);
  {
    const g = f.sub(0.78, -0.12); for (const s of [-1, 1]) { g.box(0.17, 0.05, 0.016, 0, 0, s * 0.05, dk(STONE, 0.86)); g.box(0.016, 0.05, 0.09, s * 0.077, 0, 0, dk(STONE, 0.86)); } f.p.water(rectWater(0.145, 0.09, 0.03), g.X(0, 0), g.base + 0.038, g.Z(0, 0), WATER, 0);
    g.box(0.03, 0.15, 0.03, 0.1, 0, 0, STONE); g.box(0.012, 0.012, 0.05, 0.085, 0.1, 0, IRON); f.p.water(fallWater(new THREE.CylinderGeometry(0.006, 0.008, 0.064, 5, 1, true).translate(0, 0.032, 0), 0.064, 0), g.X(0.068, 0), g.base + 0.038, g.Z(0.068, 0), 0xd8f2ff); f.p.water(splashWater(0.024, 7), g.X(0.068, 0), g.base + 0.041, g.Z(0.068, 0), waterTint(WATER, 0.05));
    camel(g, -0.02, -0.2, -PI / 2); horse(g.sub(-0.02, 0.17, PI / 2), 0x8a5a34, 0x2a2018, TEAM_A);
  }
  // le tonneau de la paix : un des nôtres et un Sablais trinquent, un Jadéen roule un second fût ; le coq
  barrel(f, 0.8, 0, 0.4, 0.05, 0.1); sitter(K, f, 0.8, 0.29, 0, 0x8a6a3a, { y: 0.05, legs: 0x4a4640, toast: 0.4 }); sitter(K, f, 0.8, 0.51, PI, TURQ, { y: 0.05, legs: 0xf0e8d8, toast: 1.6, hat: 'none', hair: SAND }); for (const z of [0.29, 0.515]) f.cyl(0.03, 0.034, 0.05, 7, 0.8, 0, z, C.wood);
  // trois musiques à la fois : notre tambourin, la longue flûte des Jadéens
  guest(K, f, 0.17, 0.72, 0.5, 0, { L: [-0.03, 0.2, 0.03], R: [0.02, 0.19, 0.05], work: { s: 1, amp: 0.4, freq: 1.8 } }).add(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 9).rotateX(PI / 2 - 0.3), -0.03, 0.215, 0.036, 0xf0dcb0); guest(K, f, 0.33, 0.76, -0.2, 2, { L: [0.012, 0.155, 0.045], R: [0.06, 0.14, 0.05] }).tube([-0.01, 0.16, 0.03], [0.1, 0.13, 0.06], 0.005, 0xd8c070, false, 4);
  // le lâcher de colombes : la cage ouverte, l'enfant, celles qui tournent au-dessus de l'anneau, celles qui se posent
  { const g = f.sub(-0.74, 0.06, 0.4); g.box(0.12, 0.012, 0.09, 0, 0.05, 0, C.wood); for (const [x, z] of [[-0.05, -0.036], [0.05, -0.036], [-0.05, 0.036], [0.05, 0.036]]) g.box(0.006, 0.09, 0.006, x, 0.06, z, C.wood); g.box(0.12, 0.01, 0.09, 0, 0.15, 0, C.wood); g.box(0.1, 0.05, 0.07, 0, 0, 0, C.darkwood); for (let k = 0; k < 5; k++) g.box(0.003, 0.09, 0.003, -0.04 + k * 0.02, 0.06, -0.036, 0xcdb98a); dove(g, 0.0, 0.062, 0, 0.6); dove(g, 0.03, 0.16, 0, 1.4); folk(K, g, 0.13, 0.04, -1.2, 0xd89a4a, { L: [-0.03, 0.22, 0.03], R: [0.03, 0.22, 0.03], legs: 0x5a4a3a }); }
  { const piv = f.w(0, 0.95, 0), g = f.on(K.turn(piv, [0, 1, 0], 0.045), piv); for (const [a, r, y] of [[0, 0.42, 1.06], [2.2, 0.34, 1.14], [4.1, 0.46, 0.98]]) dove(g, Math.sin(a) * r, y, Math.cos(a) * r, a + PI / 2, true, 1.3); }
  for (const a of [0.1, -0.35, 2.2]) dove(f, Math.sin(a) * (R + 0.02), h + 0.047, Math.cos(a) * (R + 0.02), a + 0.5);
  // les torches de l'allée, les fleurs jetées, l'herbe
  for (const s of [-1, 1]) { f.wall(0.007, 0.009, 0.26, 4, s * 0.2, 0, 0.9, C.darkwood); f.wall(0.018, 0.01, 0.03, 6, s * 0.2, 0.25, 0.9, IRON); f.wall(0, 0.017, 0.06, 5, s * 0.2, 0.275, 0.9, 0xffa03a, true); }
  for (let k = 0; k < 9; k++) f.ball(0.01, (H(k, 61) - 0.5) * 0.3, 0.004, 0.76 + H(k, 62) * 0.2, [0xf2a6c8, 0xffffff, 0xf2c84b][k % 3]);
  for (const [x, z, k] of [[-0.86, 0.3, 1], [0.88, 0.75, 2], [0.36, -0.86, 3], [-0.36, -0.84, 4], [-0.86, 0.84, 5]]) tuft(f, x, z, k);
  if (K.far) far2(K.far(), h, CLOTH);
}
function far2(q: Parts, h: number, CLOTH: number) {
  const f = new Lean(q, 0, -0.06); f.cyl(0.76, 0.76, 0.014, 14, 0, -0.012, 0, 0xbca888); farPillars(f, h);
  f.box(0.35, 0.09, 0.156, 0, 0.014, 0, CLOTH); f.box(0.08, 0.1, 0.16, 0, 0.008, 0, 0xf6ecc8); ribbon(f, SCROLL.filter((_, i) => i > 1 && i % 2 === 0), 0.08, 0xf6ecc8);
  for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + 0.26; f.wall(0, 0.016, 0.07, 3, Math.sin(a) * R, h + 0.045, Math.cos(a) * R, 0xffb84a, true); }
  for (const [x, z, c] of [[0, -0.13, TEAM_A], [0.24, 0.02, TURQ], [-0.24, 0.02, LACQ], [0.46, 0.42, 0x5a4636], [-0.69, 0.64, LACQ], [-0.48, 0.46, TURQ], [-0.6, 0.85, TEAM_A], [0.8, 0.28, 0x8a6a3a], [0.8, 0.52, TURQ], [0.17, 0.72, TEAM_A], [0.33, 0.76, LACQ]]) blob(f, x, z, 0.03, c);
  f.box(0.13, 0.08, 0.05, 0.64, 0, 0.58, 0xe8dcc8); f.cyl(0.14, 0.15, 0.02, 7, -0.5, 0, 0.66, 0x6a5038); for (const [x, z, a, b] of [[-0.72, -0.52, LACQ, 0.75], [0.62, -0.62, TURQ, -0.75], [0.02, -0.78, TEAM_A, 0.12]] as [number, number, number, number][]) f.sub(x, z, b + PI / 2).gable(0.28, 0.23, 0.32, 0, 0, 0, a);
  for (const [z, r, c] of [[-0.32, -PI / 2, 0xc89a5c], [0.05, PI / 2, 0x8a5a34]]) { const g = f.sub(0.76, z, r); g.box(0.14, 0.13, 0.05, 0, 0, 0, c); g.box(0.04, 0.1, 0.03, 0.1, 0.1, 0, c); } f.box(0.17, 0.05, 0.11, 0.78, 0, -0.12, dk(STONE, 0.86));
  for (const s of [-1, 1]) f.wall(0, 0.02, 0.08, 3, s * 0.2, 0.26, 0.9, 0xffa03a, true);
}

// ---------- Âge industriel : le manège de la paix ----------

/** Monture du manège, tournée vers +x local (0 cheval de bois au galop, 1 chameau, 2 dragon des Jadéens) : peu de faces, elle reste dessinée de loin */
function mount(g: Lean, y: number, kind: number, c: number) {
  if (kind === 2) {
    g.shell('l', 0.06, 0.036, 0.034, -0.055, y + 0.05, 0, c, false, 0.5); g.shell('b', 0.075, 0.044, 0.04, 0, y + 0.06, 0, c); g.shell('b', 0.045, 0.06, 0.034, 0.052, y + 0.07, 0, c, false, -0.5); g.shell('l', 0.055, 0.034, 0.036, 0.088, y + 0.118, 0, dk(c, 1.1)); g.shell('lt', 0.03, 0.01, 0.028, 0.1, y + 0.106, 0, GOLD);
    g.shell('b', 0.008, 0.026, 0.03, 0.07, y + 0.148, 0, GOLD, false, 0.5); g.shell('b', 0.012, 0.026, 0.01, -0.086, y + 0.085, 0, GOLD, false, 0.7); for (const x of [-0.03, 0.026]) g.shell('tb', 0.014, 0.03, 0.044, x, y + 0.03, 0, dk(c, 0.8)); return;
  }
  const h = kind ? 0.02 : 0; g.shell('', 0.1, 0.044, 0.04, 0, y + 0.055, 0, c); g.shell('tb', 0.026, 0.07 + h, 0.026, 0.054, y + 0.075, 0, c, false, kind ? -0.15 : -0.5); g.shell('', 0.05, 0.024, 0.024, 0.084, y + 0.124 + h, 0, c, false, kind ? 0 : -0.4);
  if (kind) g.wall(0, 0.034, 0.04, 5, -0.018, y + 0.095, 0, dk(c, 0.92)); else g.shell('b', 0.01, 0.05, 0.008, 0.042, y + 0.09, 0, GOLD, false, -0.5);
  for (const [x, a] of [[0.05, kind ? 0 : -0.9], [-0.05, kind ? 0 : 0.8]]) g.shell('t', 0.013, 0.05, 0.034, x, y + 0.012, 0, dk(c, 0.85), false, a); g.shell('b', 0.01, 0.046, 0.01, -0.056, y + 0.052, 0, kind ? TURQ : GOLD, false, 0.6);
}
/** Cavalier du manège (figé) : buste, tête, les bras à la barre ou au ciel ; un haut-de-forme, ou la coiffe de son peuple */
function rider(g: Lean, y: number, who: number, o: { top?: boolean; up?: boolean } = {}) {
  const c = [0x2a3048, TURQ, 0xd8a03a][who]; g.shell('b', 0.036, 0.062, 0.05, 0, y, 0, c); g.shell('b', 0.03, 0.03, 0.03, 0, y + 0.066, 0, [0xf0c8a4, 0xc89870, 0xe8b894][who]); g.shell('t', 0.02, 0.045, 0.066, 0.006, y - 0.03, 0, [0x4a4a58, 0xf0e8d8, 0x6a2a24][who]);
  if (o.up) for (const s of [-1, 1]) g.shell('b', 0.013, 0.05, 0.013, 0.004, y + 0.045, s * 0.034, c); else g.shell('l', 0.045, 0.014, 0.066, 0.024, y + 0.034, 0, c);
  if (o.top) { g.shell('b', 0.052, 0.005, 0.052, 0, y + 0.096, 0, 0x26262c); g.shell('b', 0.034, 0.042, 0.034, 0, y + 0.1, 0, 0x26262c); } else if (who === 1) g.shell('b', 0.036, 0.02, 0.036, 0, y + 0.092, 0, SAND); else if (who === 2) g.wall(0, 0.036, 0.026, 7, 0, y + 0.09, 0, 0xe0c890); else g.shell('b', 0.032, 0.012, 0.032, 0, y + 0.094, 0, 0x8a5a30);
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p, 0, -0.08), h = 0.76, PINK = [0xb8443a, 0x2f5a8a, 0x3f7a5a][v], GRAVEL = 0xe6d8b8, COAT = 0x2e3040;
  f.add(new THREE.CircleGeometry(0.82, 26).rotateX(-PI / 2), 0, -0.003, 0, GRAVEL); f.add(sector(0.6, 0.63, 0, 0.012, 0, PI * 2, 20, 'to'), 0, -0.003, 0, dk(STONE, 0.9)); f.box(0.36, 0.004, 0.32, 0, -0.008, 0.9, GRAVEL);
  pillars(f, h, 3); ring(f, h);
  // l'anneau : globes de gaz, frise de fanions aux couleurs des trois peuples
  for (let k = 0; k < 9; k++) { const a = (k * PI * 2) / 9 + 0.35, x = Math.sin(a) * R, z = Math.cos(a) * R; f.wall(0.006, 0.01, 0.03, 5, x, h + 0.045, z, GOLD); f.ball(0.024, x, h + 0.095, z, 0xfff0c0, true); }
  for (let k = 0; k < 24; k++) { const a = ((k + 0.5) * PI) / 12, g = f.sub(Math.sin(a) * (R + 0.066), Math.cos(a) * (R + 0.066), a); g.add(new THREE.CircleGeometry(0.036, 3, -PI / 2).scale(0.9, 1, 1), 0, h - 0.012, 0, [TEAM_A, TURQ, LACQ][k % 3]); }
  // le manège : le plancher rayé, l'orgue au milieu, et dessus la colombe
  f.wall(0.4, 0.42, 0.024, 20, 0, 0, 0, dk(C.wood, 0.9));
  {
    f.add(sector(0.1, 0.4, 0, 0.014, 0, PI * 2, 20, 'to'), 0, 0.024, 0, C.wood); for (let k = 0; k < 12; k++) f.add(sector(0.33, 0.392, 0, 0, (k * PI) / 6, ((k + 1) * PI) / 6, 2, 't'), 0, 0.0395, 0, k % 2 ? 0xf4ecd8 : PINK);
    f.wall(0.1, 0.12, 0.2, 9, 0, 0.038, 0, PINK); for (let k = 0; k < 9; k++) { const a = ((k + 0.5) * PI * 2) / 9, q = f.sub(Math.sin(a) * 0.103, Math.cos(a) * 0.103, a); q.plate(0.044, 0.12, 0.004, 0, 0.075, 0, k % 3 ? 0xcfe4ee : 0xffe2a0, k % 3 === 0); q.box(0.012, 0.21, 0.01, 0.036, 0.036, 0, GOLD); }
    f.wall(0.135, 0.105, 0.03, 9, 0, 0.236, 0, GOLD); f.add(new THREE.ConeGeometry(0.135, 0.07, 9), 0, 0.3, 0, 0xf4ecd8); f.wall(0.012, 0.02, h - 0.3, 6, 0, 0.32, 0, GOLD); f.ball(0.036, 0, h + 0.05, 0, GOLD); dove(f, 0, h + 0.085, 0, 0.5, true, 2.6);
    const piv = f.w(0, 0.024, 0), g = f.on(K.turn(piv, [0, 1, 0], 0.05), piv); // (seules les montures tournent : une pièce animée reste dessinée de loin)
    for (let k = 0; k < 6; k++) { const a = (k * PI) / 3, y = 0.05 + (k % 2) * 0.026, q = g.sub(Math.sin(a) * 0.245, Math.cos(a) * 0.245, a + PI); q.wall(0.005, 0.005, 0.34, 3, 0, 0.038, 0, GOLD); mount(q, y, k % 3, [0xf4f0e6, 0xd8b078, LACQ, 0x8a5a34, 0xc89a60, JADE][k]); rider(q.sub(-0.01, 0), y + 0.105, [0, 2, 0, 1, 0, 2][k], { top: k % 2 === 0, up: k % 3 === 1 }); }
  }
  // les rayons dorés, de l'anneau au mât 
  for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + 0.2; f.tube([Math.sin(a) * 0.03, h + 0.03, Math.cos(a) * 0.03], [Math.sin(a) * (R - 0.05), h + 0.02, Math.cos(a) * (R - 0.05)], 0.006, dk(GOLD, 0.92), false, 4); }
  // le discours : la tribune drapée, le ministre et son rouleau de feuilles, l'auditoire qui dort, un enfant qui bâille
  {
    const g = f.sub(-0.62, 0.62, 2.36); g.box(0.2, 0.07, 0.16, 0, 0, 0, C.wood); g.shell('tb', 0.206, 0.05, 0.166, 0, 0.014, 0, TEAM_A); g.box(0.08, 0.1, 0.05, 0, 0.07, 0.05, C.darkwood); g.box(0.09, 0.006, 0.066, 0, 0.17, 0.05, WHITE); g.shell('bd', 0.07, 0.09, 0.003, 0, 0.085, 0.077, WHITE);
    folk(K, g, 0, -0.02, 0, COAT, { y: 0.07, hat: 'top', beard: [0xe8e4dc, 0.035], L: [-0.03, 0.18, 0.05], R: [0.05, 0.26, 0.04], work: { s: 1, amp: 0.35, freq: 0.7 } });
    for (const [x, z, c] of [[-0.12, 0.3, 0x8a5a7a], [0.0, 0.31, 0x5a6a48], [0.11, 0.29, 0xb88a4a]]) { folk(K, g, x, z, PI, c, { sit: true, y: 0.055, hatColor: 0x3a3a44, hat: x ? 'brim' : 'cap', L: [-0.025, 0.08, 0.04], R: [0.025, 0.08, 0.04] }); }
    g.box(0.34, 0.012, 0.055, 0, 0.043, 0.305, C.wood); for (const s of [-1, 1]) g.box(0.012, 0.043, 0.05, s * 0.14, 0, 0.305, IRON); for (let k = 0; k < 3; k++) g.box(0.02 - k * 0.003, 0.005, 0.003, 0.02 + k * 0.018, 0.27 + k * 0.03, 0.3, 0x5a7ac8, false, 0);
  }
  // le photographe sous son voile, la poire en main, l'éclair au magnésium
  { const g = f.sub(0.58, 0.68, PI + 0.55); for (const [x, z] of [[-0.035, -0.02], [0.035, -0.02], [0, 0.05]]) g.tube([x * 0.3, 0.13, 0], [x, 0, z], 0.004, C.darkwood, false, 3); g.box(0.055, 0.055, 0.05, 0, 0.13, 0, 0x6a4a34); g.box(0.035, 0.035, 0.03, 0, 0.14, 0.036, 0x2a2a2e); folk(K, g, 0, -0.085, 0, 0x4a4640, { L: [-0.055, 0.2, 0.03], legs: 0x6a6458 }); g.shell('b', 0.07, 0.07, 0.1, 0, 0.13, -0.055, 0x26262c); g.box(0.045, 0.008, 0.012, -0.055, 0.205, 0.03, IRON); g.ball(0.026, -0.055, 0.23, 0.03, 0xfff6d8, true); }
  // la fanfare des trois peuples, au fond : grosse caisse, tuba, gong ; le marchand de ballons et sa cliente
  {
    const g = f.sub(-0.68, -0.34, 1.0); folk(K, g, 0, 0, 0, TEAM_A, { hat: 'cap', L: [-0.045, 0.13, 0.045], R: [0.05, 0.15, 0.05], work: { s: 1, amp: 0.5, freq: 1.6 } }); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 9).rotateX(PI / 2), 0, 0.11, 0.07, LACQ); g.add(new THREE.CircleGeometry(0.044, 9), 0, 0.11, 0.0935, WHITE);
    folk(K, g, 0.15, 0.03, -0.1, TEAM_A, { hat: 'cap', L: [-0.02, 0.13, 0.045], R: [0.025, 0.14, 0.045] }); g.add(new THREE.TorusGeometry(0.034, 0.012, 4, 8), 0.15, 0.125, 0.085, GOLD); g.wall(0.038, 0.01, 0.06, 7, 0.17, 0.16, 0.08, GOLD);
    guest(K, g, -0.17, 0.02, 0.2, 2, { L: [-0.03, 0.12, 0.05], R: [0.03, 0.14, 0.055], work: { s: 1, amp: 0.4, freq: 0.8, phase: 1 } }); for (const s of [-1, 1]) g.box(0.01, 0.17, 0.01, -0.165 + s * 0.05, 0, 0.11, C.darkwood); g.box(0.12, 0.01, 0.012, -0.165, 0.17, 0.11, C.darkwood); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 9).rotateX(PI / 2), -0.165, 0.11, 0.11, GOLD);
  }
  { const g = f.sub(0.76, 0.12, -1.0); folk(K, g, 0, 0, 0, 0xd8a03a, { hat: 'brim', beard: [0x4a3426, 0.02], R: [0.035, 0.2, 0.03] }); for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.028 + k * 0.007, y = 0.36 + H(k, 81) * 0.09, x = 0.035 + Math.sin(a) * r, z = 0.03 + Math.cos(a) * r; g.tube([0.035, 0.2, 0.03], [x, y, z], 0.0012, 0x5a5a60, false, 3); g.ball(0.028, x, y + 0.02, z, [LACQ, TURQ, 0xf2c84b, 0xf2a6c8, 0x5a8ad8, 0x7cc46a, 0xf28a3c][k], false, 1, 1.15, 1); } folk(K, g, 0.02, 0.2, PI, 0xf2a6c8, { skirt: 0xf2a6c8, long: true, L: [-0.02, 0.2, 0.04], R: [0.02, 0.2, 0.04] }); }
  // l'ambassadeur qui a trop tourné, vert, contre son pilier ; son chapeau par terre ; le caissier dans sa guérite
  folk(K, f, 0.36, 0.44, 1.9, COAT, { skin: 0xb8cc8a, bald: true, L: [-0.012, 0.11, 0.04], R: [0.05, 0.19, 0.045] }); f.add(new THREE.CylinderGeometry(0.02, 0.019, 0.04, 7).rotateZ(1.35), 0.3, 0.02, 0.56, 0x26262c); f.cyl(0.03, 0.03, 0.005, 8, 0.33, 0.0, 0.56, 0x26262c);
  { const g = f.sub(0.68, -0.5, -0.7); g.wall(0.09, 0.09, 0.2, 8, 0, 0, 0, PINK); g.wall(0.094, 0.094, 0.02, 8, 0, 0.09, 0, GOLD); g.plate(0.07, 0.07, 0.006, 0, 0.115, 0.086, LIT, true); g.box(0.09, 0.008, 0.03, 0, 0.108, 0.1, C.wood); for (let k = 0; k < 8; k++) g.add(sector(0, 0.125, 0, 0, (k * PI) / 4, ((k + 1) * PI) / 4, 1, 't'), 0, 0.205, 0, k % 2 ? WHITE : PINK); g.wall(0, 0.125, 0.08, 8, 0, 0.2, 0, PINK); g.ball(0.016, 0, 0.285, 0, GOLD); neonWord(sign(g), '1 F', 0, 0.06, 0.093, 0.34, WHITE, WHITE, false); }
  // réverbères, bancs, massifs aux couleurs des trois peuples, trois mâts
  for (const s of [-1, 1]) { lampPost(f, s * 0.26, 0.92, 0.3, 0x2e3632, 0xffe2a0); if (s < 0) { f.cyl(0.075, 0.085, 0.03, 8, -0.42, 0, 0.92, 0x7a9a58); flowers(f, -0.42, 0.036, 0.92, 4, 0.1, 39); } }
  { // la fontaine publique de fonte verte, son dôme et son filet d'eau ; deux colombes y boivent
    const g = f.sub(0.86, 0.5), FONTE = 0x3a6a54; g.cyl(0.07, 0.08, 0.03, 8, 0, 0, 0, STONE); g.wall(0.056, 0.03, 0.05, 8, 0, 0.03, 0, FONTE); f.p.water(discWater(0.05, 8, 0.03), g.X(0, 0), g.base + 0.074, g.Z(0, 0), WATER, 0); f.p.water(fallWater(new THREE.CylinderGeometry(0.006, 0.01, 0.1, 5, 1, true).translate(0, 0.05, 0), 0.1, 0), g.X(0, 0), g.base + 0.075, g.Z(0, 0), 0xd8f2ff); f.p.water(splashWater(0.03, 7), g.X(0, 0), g.base + 0.078, g.Z(0, 0), waterTint(WATER, 0.05));
    for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + 0.4; g.box(0.01, 0.1, 0.01, Math.sin(a) * 0.045, 0.08, Math.cos(a) * 0.045, FONTE); } g.cyl(0.058, 0.06, 0.012, 8, 0, 0.18, 0, FONTE); g.cone(0.054, 0.05, 8, 0, 0.192, 0, FONTE); g.ball(0.01, 0, 0.248, 0, GOLD); dove(g, 0.05, 0.08, 0.02, -1.6); dove(g, 0.02, 0.0, 0.11, 2.8);
  }
  mast(f, 0, -0.84, 0.62, TEAM_FLAG); mast(f, 0.4, -0.78, 0.56, TURQ); mast(f, -0.4, -0.78, 0.56, LACQ, -1);
  if (K.far) far3(K.far(), h, PINK);
}
function far3(q: Parts, h: number, PINK: number) {
  const f = new Lean(q, 0, -0.08); f.cyl(0.82, 0.82, 0.014, 14, 0, -0.012, 0, 0xe6d8b8); farPillars(f, h, 16); f.cyl(0.41, 0.42, 0.038, 12, 0, 0, 0, dk(C.wood, 0.9)); f.wall(0.1, 0.12, 0.2, 6, 0, 0.038, 0, PINK); f.wall(0, 0.13, 0.09, 6, 0, 0.24, 0, 0xf4ecd8); f.wall(0.018, 0.018, h - 0.28, 3, 0, 0.3, 0, GOLD); f.box(0.24, 0.02, 0.06, 0, h + 0.11, 0, 0xffffff);
  for (let k = 0; k < 9; k++) { const a = (k * PI * 2) / 9 + 0.35; f.shell('b', 0.036, 0.04, 0.036, Math.sin(a) * R, h + 0.07, Math.cos(a) * R, 0xfff0c0, true); }
  f.box(0.2, 0.07, 0.16, -0.62, 0, 0.62, TEAM_A); blob(f, -0.62, 0.62, 0.09, 0x2e3040); for (const [x, z, c] of [[-0.33, 0.48, 0x8a5a7a], [-0.42, 0.4, 0x5a6a48], [-0.5, 0.3, 0xb88a4a], [0.62, 0.74, 0x4a4640], [0.76, 0.12, 0xd8a03a], [0.6, 0.02, 0xf2a6c8], [0.36, 0.44, 0x2e3040], [-0.68, -0.34, TEAM_A], [-0.58, -0.45, TEAM_A], [-0.78, -0.2, LACQ]]) blob(f, x, z, 0.03, c);
  f.ball(0.075, 0.76, 0.42, 0.12, LACQ); f.ball(0.06, 0.82, 0.38, 0.16, TURQ); f.box(0.06, 0.06, 0.07, 0.58, 0.13, 0.68, 0x3a2a24); f.wall(0.09, 0.09, 0.2, 6, 0.68, 0, -0.5, PINK); f.wall(0, 0.125, 0.09, 6, 0.68, 0.2, -0.5, PINK);
  for (const s of [-1, 1]) { f.wall(0.008, 0.01, 0.3, 3, s * 0.26, 0, 0.92, 0x2e3632); f.box(0.036, 0.05, 0.036, s * 0.26, 0.3, 0.92, 0xffe2a0, true); if (s < 0) f.cyl(0.075, 0.085, 0.045, 6, -0.42, 0, 0.92, 0x8a9a58); } f.wall(0.06, 0.06, 0.19, 5, 0.86, 0, 0.5, 0x3a6a54); f.wall(0, 0.06, 0.06, 5, 0.86, 0.19, 0.5, 0x3a6a54);
  for (const [x, z, y, c, s] of [[0, -0.84, 0.62, TEAM_FLAG, 1], [0.4, -0.78, 0.56, TURQ, 1], [-0.4, -0.78, 0.56, LACQ, -1]]) { f.wall(0.007, 0.007, y, 3, x, 0, z, 0xc4cad2); f.box(0.13, 0.08, 0.005, x + s * 0.068, y - 0.095, z, c); }
}

// ---------- Époque moderne : la fontaine ----------

/** La colombe de papier plié, d'envergure `k` × 0,64, le bec vers +z local ; deux blancs pour les plis */
function origami(f: Lean, x: number, y: number, z: number, ry: number, k: number, a = 0xffffff, b = 0xdfe6ee, glow: Glow = false) {
  const g = f.sub(x, z, ry, k), Y = y / k, P = (u: number, w: number, t: number) => g.w(u, Y + w, t), t3 = (q: V3, r: V3, s: V3, c: number) => quad(f.p, q, r, s, s, c, glow, true);
  t3(P(0, 0.12, 0.17), P(0, 0.085, 0.27), P(0, 0.06, 0.15), 0xf2b84a);
  for (const s of [-1, 1]) {
    t3(P(0, 0.12, 0.17), P(0, 0.06, 0.15), P(s * 0.03, 0.05, 0.1), a); t3(P(0, 0.12, 0.17), P(s * 0.03, 0.05, 0.1), P(0, 0.07, 0.06), b); t3(P(0, -0.03, 0.02), P(s * 0.03, 0.05, 0.1), P(0, 0.06, 0.15), b);
    t3(P(0, -0.03, 0.02), P(s * 0.03, 0.05, 0.1), P(s * 0.035, 0.045, -0.08), a); t3(P(0, -0.03, 0.02), P(s * 0.035, 0.045, -0.08), P(0, 0.03, -0.24), b); t3(P(s * 0.035, 0.045, -0.08), P(s * 0.09, 0.075, -0.25), P(0, 0.03, -0.24), a);
    quad(f.p, P(s * 0.02, 0.055, 0.11), P(s * 0.17, 0.2, 0.09), P(s * 0.17, 0.17, -0.05), P(s * 0.02, 0.05, -0.08), a, glow, true); t3(P(s * 0.17, 0.2, 0.09), P(s * 0.33, 0.17, -0.1), P(s * 0.17, 0.17, -0.05), b);
  }
}
/** Palmier : tronc courbe et six palmes */
function palm(f: Lean, x: number, z: number, h: number, seed: number) {
  const l = 0.04 * (seed % 2 ? 1 : -1); limb(f, [x, 0, z], [x + l * 0.4, h * 0.55, z], 0.016, 0.012, 0xa8805a, 5); limb(f, [x + l * 0.4, h * 0.55, z], [x + l, h, z], 0.012, 0.01, 0xb48c64, 5);
  for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2 + seed, g = f.sub(x + l, z, a), c = k % 2 ? 0x5f9a4a : 0x72ac58; quad(f.p, g.w(0, h, 0), g.w(0.035, h + 0.035, 0.075), g.w(0, h + 0.03, 0.09), g.w(-0.035, h + 0.035, 0.075), c, false, true); quad(f.p, g.w(-0.035, h + 0.035, 0.075), g.w(0.035, h + 0.035, 0.075), g.w(0, h - 0.045, 0.17), g.w(0, h - 0.045, 0.17), dk(c, 0.92), false, true); }
}
/** Touffe de bambous */
function bamboo(f: Lean, x: number, z: number, h: number, n: number) {
  for (let k = 0; k < n; k++) { const u = x + (H(k, 91) - 0.5) * 0.12, w = z + (H(k, 92) - 0.5) * 0.1, y = h * (0.75 + H(k, 93) * 0.4), a = (H(k, 94) - 0.5) * 0.16; f.tube([u, 0, w], [u + a, y, w], 0.007, k % 2 ? 0x8ab85a : 0x6fa04a, false, 5); f.add(new THREE.OctahedronGeometry(0.045, 0).scale(1.1, 0.5, 0.8), u + a, y, w, k % 2 ? 0x7cb050 : 0x5f9a48, false, 0.3 - a); f.add(new THREE.OctahedronGeometry(0.034, 0).scale(1.2, 0.5, 0.7), u + a * 0.7 + 0.02, y * 0.72, w + 0.02, 0x86b85c, false, -0.4); }
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p, 0, -0.08), h = 0.74, SLAB = [0xe4ded2, 0xdcd8d2, 0xe8dcc8][v], ACC = [0xf2b84a, 0x4aa8d8, 0xe8705a][v], RIM = 0xf4f2ee;
  f.add(new THREE.CircleGeometry(0.84, 28).rotateX(-PI / 2), 0, -0.003, 0, dk(SLAB, 0.84)); roundPaving(f, [0.46, 0.66, 0.84], [20, 26], SLAB, 51, 0, 0.002); f.box(0.4, 0.005, 0.24, 0, -0.007, 0.92, SLAB);
  pillars(f, h, 4); ring(f, h, 30, R - 0.045, R + 0.05, 0.05);
  // les projecteurs sous l'anneau et dans la margelle ; le bassin, son rideau de pluie, percé d'une porte devant et d'une derrière
  f.add(sector(0.4, 0.45, 0, 0.034, 0, PI * 2, 24, 'toi'), 0, 0, 0, RIM); f.p.water(discWater(0.405, 24, 0), f.X(0, 0), f.base + 0.022, f.Z(0, 0), WATER, 0);
  const rc = 0.36; f.add(sector(rc - 0.012, R - 0.04, 0, 0.022, 0, PI * 2, 24, 'ti'), 0, h + 0.008, 0, GOLD); f.add(sector(rc - 0.004, rc + 0.008, 0, 0.008, 0, PI * 2, 24, 'to'), 0, h - 0.002, 0, 0xcff4ff, true);
  for (const [a, w] of [[0.36, 2.4], [PI + 0.38, 2.42]]) { const g = new THREE.CylinderGeometry(rc, rc, h - 0.024, Math.round(w * 5), 1, true, a, w).translate(0, (h - 0.024) / 2, 0); f.p.water(fallWater(g, h, 0), f.X(0, 0), f.base + 0.024, f.Z(0, 0), 0xcfeaf4); }
  f.p.water(splashRing(rc, 0.035, 22), f.X(0, 0), f.base + 0.026, f.Z(0, 0), waterTint(WATER, 0.04));
  for (let k = 0; k < 12; k++) { const a = (k * PI) / 6 + 0.26; f.sub(Math.sin(a) * 0.452, Math.cos(a) * 0.452, a).plate(0.03, 0.014, 0.004, 0, 0.012, 0, 0xbfe8ff, true); }
  // la grande colombe de papier plié, posée sur trois câbles au milieu de l'anneau
  for (let k = 0; k < 3; k++) { const a = PI + (k * PI * 2) / 3; f.tube([Math.sin(a) * (R - 0.04), h + 0.045, Math.cos(a) * (R - 0.04)], [Math.sin(a) * 0.02, h + 0.17, Math.cos(a) * 0.02], 0.004, 0x9aa3ad, false, 3); } origami(f, 0, h + 0.2, 0, 0.35, 1.5);
  // sous la pluie : l'enfant au ciré qui saute, celui qui traverse les bras ouverts, le monsieur au parapluie retourné
  folk(K, f, 0.02, 0.17, 0.2, 0xf2c23a, { y: 0.022, hat: 'cone', hatColor: 0xf2c23a, L: [-0.08, 0.2, 0.02], R: [0.08, 0.2, 0.02], work: { s: 1, amp: 0.4, freq: 1.8 } });
  { const g = folk(K, f, 0.1, 0.56, 0.5, 0x4a5a78, { L: [-0.055, 0.11, 0.02], R: [0.04, 0.2, 0.03], legs: 0x3a4a68 }); g.tube([0.04, 0.2, 0.03], [0.045, 0.31, 0.035], 0.003, IRON, false, 3); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3, b = a + PI / 3; quad(p, g.w(0.045, 0.3, 0.035), g.w(0.045 + Math.sin(a) * 0.06, 0.345, 0.035 + Math.cos(a) * 0.06), g.w(0.045 + Math.sin(b) * 0.06, 0.345, 0.035 + Math.cos(b) * 0.06), g.w(0.045, 0.3, 0.035), 0x2a2a34, false, true); } g.add(new THREE.CircleGeometry(0.06, 8).rotateX(-PI / 2), 0, 0.003, 0, 0x9ac4d8); }
  folk(K, f, -0.17, 0.5, 2.8, 0xe8705a, { legs: 0xe8b894, L: [-0.05, 0.21, 0.03], R: [0.05, 0.21, 0.03], work: { s: -1, amp: 0.4, freq: 1.6, phase: 1.5 } });
  // les trois jardins, un derrière chaque pilier : chêne et rosiers, palmiers et cactus, bambous et pierres du jardin sec
  const bed = (a: number, w: number, c: number) => { f.add(sector(0.7, 0.9, 0, 0.034, a - w, a + w, 8, 'toic'), 0, 0, 0, RIM); f.add(sector(0.715, 0.885, 0, 0.004, a - w + 0.02, a + w - 0.02, 8, 't'), 0, 0.033, 0, c); }, at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];
  bed(PI, 0.42, 0x7aa855); { const [x, z] = at(PI, 0.8); f.wall(0.016, 0.024, 0.18, 5, x, 0.034, z, 0x7a5a42); f.ball(0.13, x, 0.29, z, 0x6fa04a, false, 1.1, 0.85, 1); f.ball(0.09, x + 0.08, 0.35, z, 0x82b45a); f.ball(0.08, x - 0.1, 0.3, z + 0.02, 0x64943f); for (const s of [-1, 1]) for (const t of [0.17, 0.3]) { const [u, w] = at(PI + s * t, 0.78); f.ball(0.03, u, 0.055, w, 0x5f9a48); f.ball(0.013, u, 0.085, w + 0.01, 0xd84a5e); } }
  bed(PI / 3, 0.42, 0xe4c88a); { const [x, z] = at(PI / 3 + 0.22, 0.8), [u, w] = at(PI / 3 - 0.24, 0.8); palm(f, x, z, 0.42, 1); palm(f, u, w, 0.32, 2); const [cx, cz] = at(PI / 3, 0.8); f.cyl(0.016, 0.018, 0.12, 6, cx, 0.03, cz, 0x5a9a5a); f.box(0.04, 0.012, 0.014, cx + 0.022, 0.08, cz, 0x5a9a5a); f.box(0.013, 0.04, 0.014, cx + 0.04, 0.08, cz, 0x5a9a5a); f.ball(0.01, cx, 0.155, cz, 0xf28ac8); }
  bed(-PI / 3, 0.42, 0xd8d2c4); { const [x, z] = at(-PI / 3 - 0.24, 0.8); bamboo(f, x, z, 0.36, 6); for (const [d, r, s] of [[0.02, 0.78, 0.045], [0.12, 0.82, 0.03], [0.24, 0.79, 0.036]]) { const [u, w] = at(-PI / 3 + d, r); f.ball(s, u, 0.045, w, 0x8a8c90, false, 1, 0.9, 1); } for (let k = 0; k < 3; k++) f.add(sector(0.735 + k * 0.045, 0.741 + k * 0.045, 0, 0, -PI / 3 - 0.05, -PI / 3 + 0.36, 5, 't'), 0, 0.038, 0, 0xb8b0a0); const [u, w] = at(-PI / 3 + 0.33, 0.8); f.box(0.03, 0.05, 0.03, u, 0.036, w, 0x9a9a98); f.box(0.024, 0.024, 0.024, u, 0.086, w, LIT, true); f.add(new THREE.ConeGeometry(0.036, 0.03, 4).rotateY(PI / 4), u, 0.125, w, 0x8a8a88); }
  // la photo de groupe : les trois délégations, le trépied, la photographe qui compte ; un seul a les yeux ouverts, le chien
  {
    const g = f.sub(-0.5, 0.66, 2.2); for (const [x, z, w, o] of [[-0.15, 0, 0, { R: [0.05, 0.2, 0.03] }], [-0.05, 0.02, 1, { noble: true }], [0.05, 0, 2, {}], [0.15, 0.02, 0, { hatless: true, L: [-0.05, 0.21, 0.03] }]] as [number, number, number, FolkO][]) guest(K, g, x, z, 0.1 - x, w, { ...o, sit: false });
    for (const [x, w] of [[-0.09, 2], [0.02, 1], [0.11, 0]]) guest(K, g, x, 0.13, 0, w, { sit: true, y: 0.018, hatless: w === 0 });
    folk(K, g, 0.02, 0.42, PI, ACC, { L: [-0.02, 0.15, 0.05], R: [0.05, 0.22, 0.03], legs: 0x3a4a6a, long: true, work: { s: 1, amp: 0.3, freq: 1 } }); g.box(0.03, 0.02, 0.016, 0.0, 0.142, 0.36, 0x26262a); for (const [x, z] of [[-0.025, 0.37], [0.025, 0.37], [0, 0.33]]) g.tube([0, 0.142, 0.36], [x, 0, z], 0.003, IRON, false, 3);
  }
  // le banc courbe et ses amoureux, le vélo, la vendeuse de glaces ; les lampadaires, les trois mâts
  { const a = 0.62; f.add(sector(0.74, 0.79, 0, 0.014, a - 0.2, a + 0.2, 5, 'toi'), 0, 0.042, 0, C.wood); for (const s of [-0.16, 0.16]) { const [x, z] = at(a + s, 0.765); f.box(0.02, 0.042, 0.03, x, 0, z, 0x8a8f96, false, 0, a + s); } for (const [s, w] of [[-0.045, 1], [0.045, 2]]) { const [x, z] = at(a + s, 0.765); guest(K, f, x, z, a + PI - s * 5, w, { sit: true, y: 0.056, hatless: true, long: w === 2 }); } }
  bicycle(f, 0.84, 0.66, 0.6, ACC); for (const s of [-1, 1]) lampPost(f, s * 0.26, 0.93, 0.34, 0x8a9098, 0xfff1c9);
  mast(f, -0.13, -0.86, 0.72, TURQ); mast(f, 0.02, -0.88, 0.78, TEAM_FLAG); mast(f, 0.17, -0.86, 0.72, LACQ);
  if (K.far) far4(K.far(), h, SLAB, ACC);
}
function far4(q: Parts, h: number, SLAB: number, ACC: number) {
  const f = new Lean(q, 0, -0.08); f.cyl(0.84, 0.84, 0.014, 16, 0, -0.012, 0, SLAB); farPillars(f, h, 16);
  f.add(sector(0.4, 0.45, 0, 0.034, 0, PI * 2, 12, 'toi'), 0, 0, 0, 0xf4f2ee); f.p.water(discWater(0.405, 12, 0), 0, f.base + 0.024, -0.08, WATER, 0); for (const [a, w] of [[0.36, 2.4], [PI + 0.38, 2.42]]) f.p.water(fallWater(new THREE.CylinderGeometry(0.36, 0.36, h, 5, 1, true, a, w).translate(0, h / 2, 0), h, 0), 0, f.base + 0.024, -0.08, 0xcfeaf4);
  origami(f, 0, h + 0.2, 0, 0.35, 1.5); for (const [a, c] of [[PI, 0x7aa855], [PI / 3, 0xe4c88a], [-PI / 3, 0xd8d2c4]]) f.add(sector(0.7, 0.9, 0, 0.036, a - 0.42, a + 0.42, 4, 'to'), 0, 0, 0, c);
  f.ball(0.16, 0, 0.29, -0.8, 0x6fa04a, false, 1.1, 0.85, 1); for (const [d, y, s] of [[0.22, 0.42, 1], [-0.24, 0.32, 0.8]]) { const x = Math.sin(PI / 3 + d) * 0.8, z = Math.cos(PI / 3 + d) * 0.8; f.wall(0.012, 0.015, y, 3, x, 0, z, 0xa8805a); f.wall(0, 0.12 * s, 0.08, 5, x, y - 0.03, z, 0x5f9a4a); } f.ball(0.11, -0.8, 0.28, 0.2, 0x72a84e, false, 0.8, 1.6, 0.8);
  for (const [x, z, c] of [[0.02, 0.17, 0xf2c23a], [0.1, 0.56, 0x4a5a78], [-0.17, 0.5, 0xe8705a], [-0.38, 0.78, TEAM_A], [-0.45, 0.7, TURQ], [-0.54, 0.62, LACQ], [-0.6, 0.55, TEAM_A], [-0.15, 0.42, ACC], [0.42, 0.65, TURQ], [0.49, 0.6, LACQ]]) blob(f, x, z, 0.03, c);
  for (const s of [-1, 1]) { f.wall(0.008, 0.01, 0.34, 3, s * 0.26, 0, 0.93, 0x8a9098); f.box(0.036, 0.05, 0.036, s * 0.26, 0.34, 0.93, 0xfff1c9, true); }
  for (const [x, y, c] of [[-0.13, 0.72, TURQ], [0.02, 0.78, TEAM_FLAG], [0.17, 0.72, LACQ]]) { f.wall(0.007, 0.007, y, 3, x, 0, -0.87, 0xc4cad2); f.box(0.13, 0.08, 0.005, x + 0.068, y - 0.095, -0.87, c); }
}

// ---------- Âge futuriste : les trois mains ----------

/** Une main ouverte à plat, le bras qui monte de (`a`) jusqu'à elle, tournée de `ry` autour du centre, à la hauteur `y` */
function hand(f: Lean, ry: number, y: number, c: number, cuff: number) {
  const g = f.sub(0, 0, ry), N: Glow = 'neon';
  limb(g, [0, 0.03, 0.43], [0, y - 0.01, 0.115], 0.05, 0.03, dk(c, 0.62), 7); g.tube([0, y - 0.004, 0.13], [0, y + 0.004, 0.08], 0.031, c, N, 7);
  for (const t of [0.12, 0.34, 0.56, 0.78]) { const z = 0.43 - 0.315 * t, yy = 0.03 + (y - 0.04) * t, r = 0.052 - 0.02 * t; g.add(new THREE.TorusGeometry(r, 0.0045, 3, 9).rotateX(PI / 2 - Math.atan2(0.315, y - 0.04)), 0, yy, z, t > 0.7 ? cuff : c, N); }
  g.box(0.088, 0.03, 0.095, 0, y - 0.012, 0.035, c, N); for (let k = 0; k < 4; k++) g.box(0.018, 0.022, 0.075 - Math.abs(k - 1.5) * 0.012, -0.033 + k * 0.022, y - 0.01, -0.05, c, N); g.box(0.045, 0.02, 0.02, 0.06, y - 0.01, 0.035, c, N, 0, -0.6);
}
/** Bulle de traduction : un cadre de lumière et ce qu'on croit entendre (cœur ou poisson) */
function bubble(f: Lean, x: number, y: number, z: number, ry: number, what: 'coeur' | 'poisson', c: number) {
  const g = f.sub(x, z, ry); g.box(0.15, 0.1, 0.006, 0, y, 0, 0x22304a); for (const s of [-1, 1]) { g.box(0.15, 0.006, 0.01, 0, y + (s > 0 ? 0.097 : -0.003), 0, c, 'neon'); g.box(0.006, 0.106, 0.01, s * 0.075, y - 0.003, 0, c, 'neon'); } g.box(0.02, 0.02, 0.008, -0.04, y - 0.012, 0, c, 'neon', 0.785);
  if (what === 'coeur') { for (const s of [-1, 1]) g.box(0.03, 0.045, 0.012, s * 0.011, y + 0.03, 0.002, 0xff4a8a, 'neon', s * 0.785); } else { g.add(new THREE.OctahedronGeometry(0.03, 0).scale(1.3, 0.75, 0.3), 0.01, y + 0.05, 0.004, 0x4ae0ff, 'neon'); g.box(0.022, 0.032, 0.012, -0.036, y + 0.034, 0.002, 0x4ae0ff, 'neon'); }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p, 0, -0.06), h = 0.78, BLUE = 0x5a9aff, TEAL = 0x2ae8d0, ROSE = 0xff5a5a, FLOOR = [0xe4e8f0, 0xdce8ec, 0xe8e4f0][v], ACC = [0xff4ad8, 0x4affb0, 0xffd24a][v], N: Glow = 'neon', INK = 0x26304a;
  // la place blanche et ses trois veines de lumière qui partent des piliers vers le milieu
  f.cyl(0.84, 0.86, 0.012, 30, 0, -0.012, 0, FLOOR); roundPaving(f, [0.5, 0.66, 0.83], [18, 24], dk(FLOOR, 0.95), 71, 0, 0.0015); f.add(sector(0.485, 0.497, 0, 0, 0, PI * 2, 30, 't'), 0, 0.003, 0, ACC, N); f.add(sector(0.8, 0.812, 0, 0, 0, PI * 2, 30, 't'), 0, 0.004, 0, ACC, N);
  [BLUE, TEAL, ROSE].forEach((c, k) => { const a = [PI, PI / 3, -PI / 3][k], g = f.sub(0, 0, a); g.box(0.022, 0.003, 0.2, 0, 0.001, 0.34, c, N); g.cyl(0.062, 0.075, 0.03, 8, 0, 0, 0.43, WHITE); });
  // les trois piliers en morceaux qui flottent : pierre, blanc et turquoise, laque rouge, chacun sa lumière entre les tambours
  {
    const [x, z] = SPOT[0]; f.box(0.2, 0.05, 0.2, x, 0, z, PALE); for (let k = 0; k < 4; k++) { const y = 0.075 + k * 0.17; f.cyl(0.058 - k * 0.002, 0.058, 0.135, 9, x, y, z, k % 2 ? STONE : PALE); f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.035, 7, 1, true), x, y - 0.0175, z, BLUE, N); } f.box(0.16, 0.035, 0.16, x, h - 0.012, z, PALE); f.wall(0, 0.055, 0.14, 8, x, h + 0.04, z, STONE); f.ball(0.02, x, h + 0.19, z, BLUE, N); for (const s of [-1, 1]) { f.box(0.1, 0.17, 0.004, x, 0.38, z + s * 0.064, TEAM_BANNER); f.box(0.11, 0.008, 0.01, x, 0.55, z + s * 0.064, BLUE, N); }
  }
  {
    const [x, z] = SPOT[1]; f.cyl(0.1, 0.11, 0.05, 8, x, 0, z, PALE); for (let k = 0; k < 4; k++) { const y = 0.075 + k * 0.17; f.cyl(0.055, 0.055, 0.135, 8, x, y, z, SAND); f.wall(0.0585, 0.0585, 0.03, 8, x, y + 0.05, z, TURQ); f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.035, 7, 1, true), x, y - 0.0175, z, TEAL, N); }
    f.wall(0.085, 0.06, 0.03, 8, x, h - 0.01, z, SAND); f.add(new THREE.LatheGeometry([[0.05, 0], [0.075, 0.035], [0.072, 0.065], [0.04, 0.105], [0.012, 0.135], [0, 0.17]].map(([a, b]) => new THREE.Vector2(a, b)), 8), x, h + 0.03, z, GOLD);
  }
  {
    const [x, z] = SPOT[2]; f.box(0.18, 0.05, 0.18, x, 0, z, 0x6a5a54); for (let k = 0; k < 4; k++) { const y = 0.075 + k * 0.17; f.cyl(0.05, 0.05, 0.135, 9, x, y, z, LACQ); f.add(new THREE.CylinderGeometry(0.034, 0.034, 0.035, 7, 1, true), x, y - 0.0175, z, ROSE, N); } pagoda(f, x, 0.375, z, 0.13, 0.05); pagoda(f, x, h - 0.02, z, 0.13, 0.06); pagoda(f, x, h + 0.06, z, 0.085, 0.05); for (const s of [-1, 1]) f.ball(0.018, x + s * 0.09, 0.35, z + s * 0.09, 0xff7a4a, N, 1, 1.15, 1);
  }
  // l'anneau d'or flotte au-dessus et tourne, ses runes de lumière ; il attrape trois rayons
  {
    const y = h + 0.24, piv = f.w(0, y, 0), g = f.on(K.turn(piv, [0, 1, 0], 0.03), piv); g.add(sector(R - 0.05, R + 0.05, 0, 0.05, 0, PI * 2, 30, 'toi'), 0, y, 0, GOLD); g.add(sector(R - 0.05, R + 0.05, 0, 0, 0, PI * 2, 30, 't').rotateX(PI), 0, y, 0, dk(GOLD, 0.8));
    for (let k = 0; k < 18; k++) { const a = (k * PI) / 9, q = g.sub(Math.sin(a) * (R + 0.049), Math.cos(a) * (R + 0.049), a); q.plate([0.05, 0.024, 0.036][k % 3], 0.01, 0.004, 0, y + [0.02, 0.012, 0.028][k % 3], 0.002, [BLUE, TEAL, ROSE][k % 3], N); if (k % 3 === 0) q.plate(0.008, 0.03, 0.004, 0.02, y + 0.01, 0.002, BLUE, N); } g.add(sector(R - 0.008, R + 0.008, 0, 0, 0, PI * 2, 30, 't'), 0, y + 0.052, 0, 0xfff2b8, N);
    SPOT.forEach(([x, z], k) => f.wall(0.004, 0.012, y - h - 0.05 - (k ? 0.1 : 0.12), 4, x, h + (k ? 0.13 : 0.16), z, [BLUE, TEAL, ROSE][k], N));
  }
  // le bassin rond sous les mains, et le filet d'eau qui en coule
  f.add(sector(0.2, 0.23, 0, 0.022, 0, PI * 2, 18, 'toi'), 0, 0.002, 0, WHITE); f.add(sector(0.228, 0.238, 0, 0, 0, PI * 2, 18, 't'), 0, 0.0245, 0, ACC, N); f.p.water(discWater(0.2, 18, 0), f.X(0, 0), f.base + 0.016, f.Z(0, 0), WATER, 0);
  { const y = 0.4; f.p.water(fallWater(new THREE.CylinderGeometry(0.012, 0.022, y, 7, 1, true).translate(0, y / 2, 0), y, 0), f.X(0, 0), f.base + 0.02, f.Z(0, 0), 0xd8f2ff); f.p.water(splashWater(0.09, 10), f.X(0, 0), f.base + 0.02, f.Z(0, 0), waterTint(WATER, 0.05)); }
  // les trois bras de lumière et leurs mains empilées ; une vraie colombe s'est posée dessus
  hand(f, PI, 0.44, BLUE, WHITE); hand(f, PI / 3, 0.478, TEAL, GOLD); hand(f, -PI / 3, 0.516, ROSE, GOLD); dove(f, 0, 0.525, 0.02, 0.5, false, 1.6);
  // dessous, un enfant de chaque peuple et un petit robot font pareil, à leur hauteur
  for (const [a, w] of [[2.2, 1], [-2.0, 2], [0.0, 0]]) { const x = Math.sin(a) * 0.1, z = 0.66 + Math.cos(a) * 0.1; guest(K, f, x, z, a + PI, w, { R: [0.0, 0.13, 0.085], hatless: w === 0 }); }
  { const g = f.sub(-0.1, 0.71, 2.0); g.ball(0.036, 0, 0.05, 0, WHITE, false, 1, 0.9, 1, 1); g.box(0.045, 0.034, 0.04, 0, 0.085, 0, WHITE); g.plate(0.034, 0.016, 0.004, 0, 0.094, 0.021, INK); for (const s of [-1, 1]) g.plate(0.007, 0.008, 0.003, s * 0.008, 0.098, 0.0235, TEAL, N); g.tube([0.03, 0.06, 0.02], [0.0, 0.13, 0.09], 0.006, 0xb8c0cc, false, 4); g.wall(0.02, 0.028, 0.02, 7, 0, 0, 0, INK); }
  // l'interprète en panne : elle dit « je t'aime », il entend « poisson » et lui en tend un ; le robot traducteur fume
  {
    const g = f.sub(0.56, 0.58, 0.5); guest(K, g, -0.17, 0, PI / 2 - 0.3, 1, { noble: true, long: true, L: [-0.012, 0.125, 0.045], R: [0.02, 0.13, 0.05] }); bubble(g, -0.17, 0.27, 0, 0.0, 'coeur', TEAL);
    const m = guest(K, g, 0.17, 0, -PI / 2 + 0.3, 2, { L: [-0.02, 0.13, 0.065], R: [0.02, 0.13, 0.065] }); m.add(new THREE.OctahedronGeometry(0.026, 0).scale(1.7, 0.8, 0.5), 0, 0.152, 0.075, 0x8ac4d8); m.box(0.014, 0.026, 0.008, 0.044, 0.14, 0.075, 0x6aa4b8); bubble(g, 0.17, 0.27, 0, 0.0, 'poisson', ROSE);
    g.wall(0.03, 0.045, 0.09, 8, 0, 0, -0.02, WHITE); g.wall(0.033, 0.033, 0.01, 8, 0, 0.06, -0.02, ACC, N); g.box(0.06, 0.045, 0.045, 0, 0.1, -0.02, WHITE); g.plate(0.05, 0.026, 0.004, 0, 0.11, 0.003, INK); for (const s of [-1, 1]) { g.box(0.012, 0.003, 0.004, s * 0.012, 0.121, 0.006, ROSE, N, 0.785); g.box(0.012, 0.003, 0.004, s * 0.012, 0.121, 0.006, ROSE, N, -0.785); g.wall(0.007, 0.007, 0.022, 5, s * 0.032, 0.118, -0.02, 0xb8c0cc); } K.smoke(...g.w(0, 0.19, -0.02), 0); for (const [x, y, a] of [[0.05, 0.16, 0.6], [-0.05, 0.17, -0.7]]) g.box(0.004, 0.03, 0.004, x, y, -0.02, 0xffe24a, N, a);
  }
  // les îlots suspendus : un chêne, un palmier, un bambou, chacun sur son rocher qui flotte ; le jardinier sur son disque
  for (const [a, k] of [[PI + 0.62, 0], [PI / 3 + 0.62, 1], [-PI / 3 - 0.62, 2]]) {
    const x = Math.sin(a) * 0.76, z = Math.cos(a) * 0.76, y = 0.2 + k * 0.05, g = new Lean(p, f.X(x, z), f.Z(x, z), 0, 1, f.base + y); g.add(new THREE.ConeGeometry(0.1, 0.13, 7).rotateX(PI), 0, -0.065, 0, 0x8a8290); g.wall(0.1, 0.1, 0.018, 7, 0, 0, 0, [0x7aa855, 0xe4c88a, 0x9ab87a][k]); g.add(new THREE.CircleGeometry(0.1, 7, PI / 2).rotateX(-PI / 2), 0, 0.018, 0, [0x86b45e, 0xecd49a, 0xa8c488][k]); g.add(new THREE.TorusGeometry(0.075, 0.005, 3, 10).rotateX(PI / 2), 0, -0.09, 0, [BLUE, TEAL, ROSE][k], N);
    if (k === 0) { g.wall(0.01, 0.016, 0.1, 5, 0, 0.018, 0, 0x7a5a42); g.ball(0.08, 0, 0.17, 0, 0x6fa04a); g.ball(0.055, 0.05, 0.21, 0, 0x82b45a); } else if (k === 1) palm(g, 0, 0, 0.26, 1); else bamboo(g, 0, 0, 0.24, 4);
  }
  // les réverbères-goutte de l'entrée, le banc de lumière, l'enfant sur sa planche volante
  for (const s of [-1, 1]) { f.tube([s * 0.24, 0, 0.92], [s * 0.24, 0.26, 0.92], 0.007, WHITE, false, 5); f.tube([s * 0.24, 0.26, 0.92], [s * 0.19, 0.32, 0.92], 0.007, WHITE, false, 5); f.ball(0.026, s * 0.18, 0.3, 0.92, 0xfff2c8, N, 1, 1.4, 1); }
  { const g = f.sub(-0.62, 0.58, 0.9); g.box(0.15, 0.01, 0.05, 0, 0.05, 0, ACC, N); g.box(0.17, 0.014, 0.058, 0, 0.056, 0, INK); folk(K, g, 0, 0, PI / 2, 0xf2c84b, { y: 0.07, legs: 0x3a4a6a, step: 0.035, L: [-0.09, 0.2, 0.01], R: [0.09, 0.2, -0.01], hat: 'helmet', hatColor: WHITE, look: { amp: 0.4, freq: 0.6 } }); }
  mast(f, 0, -0.84, 0.6, TEAM_FLAG);
  if (K.far) far5(K.far(), h, FLOOR, ACC);
}
function far5(q: Parts, h: number, FLOOR: number, ACC: number) {
  const f = new Lean(q, 0, -0.06), N: Glow = 'neon', L = [0x5a9aff, 0x2ae8d0, 0xff5a5a]; f.cyl(0.84, 0.86, 0.012, 16, 0, -0.012, 0, FLOOR); f.add(sector(0.8, 0.82, 0, 0, 0, PI * 2, 16, 't'), 0, 0.003, 0, ACC, N);
  SPOT.forEach(([x, z], k) => { f.box(0.18, 0.05, 0.18, x, 0, z, [PALE, PALE, 0x6a5a54][k]); for (let i = 0; i < 4; i++) { f.cyl(0.055, 0.055, 0.135, 5, x, 0.075 + i * 0.17, z, [PALE, i % 2 ? SAND : TURQ, LACQ][k]); f.box(0.05, 0.035, 0.05, x, 0.04 + i * 0.17, z, L[k], N); } });
  f.wall(0, 0.07, 0.18, 5, SPOT[0][0], h, SPOT[0][1], STONE); f.box(0.1, 0.17, 0.13, SPOT[0][0], 0.38, SPOT[0][1], TEAM_BANNER); f.ball(0.075, SPOT[1][0], h + 0.09, SPOT[1][1], GOLD, false, 1, 1.3, 1); for (const [y, r] of [[0.375, 0.13], [h - 0.02, 0.13], [h + 0.06, 0.085]]) f.add(new THREE.ConeGeometry(r, 0.06, 4).rotateY(PI / 4), SPOT[2][0], y + 0.03, SPOT[2][1], JADE);
  L.forEach((c, k) => { const g = f.sub(0, 0, [PI, PI / 3, -PI / 3][k]), y = 0.44 + k * 0.038; limb(g, [0, 0.03, 0.43], [0, y, 0.1], 0.05, 0.03, dk(c, 0.7), 4); g.box(0.088, 0.03, 0.17, 0, y - 0.012, 0, c, N); });
  for (const [a, k] of [[PI + 0.62, 0], [PI / 3 + 0.62, 1], [-PI / 3 - 0.62, 2]]) { const x = Math.sin(a) * 0.76, z = Math.cos(a) * 0.76, y = 0.2 + k * 0.05; f.add(new THREE.ConeGeometry(0.1, 0.13, 5).rotateX(PI), x, y - 0.065, z, 0x8a8290); f.ball(0.09, x, y + 0.17, z, 0x72a84e, false, 0.9, k === 1 ? 0.5 : 1, 0.9); f.wall(0.01, 0.014, 0.15, 3, x, y, z, 0x8a6a4a); }
  for (const [x, z, c] of [[0.08, 0.6, TURQ], [-0.09, 0.62, LACQ], [0, 0.76, TEAM_A], [0.41, 0.66, TURQ], [0.71, 0.5, LACQ], [-0.62, 0.58, 0xf2c84b]]) blob(f, x, z, 0.03, c); f.box(0.06, 0.14, 0.05, 0.56, 0, 0.57, WHITE); f.box(0.15, 0.1, 0.01, 0.41, 0.27, 0.66, L[1], N); f.box(0.15, 0.1, 0.01, 0.71, 0.27, 0.5, L[2], N);
  for (const s of [-1, 1]) { f.wall(0.008, 0.008, 0.3, 3, s * 0.24, 0, 0.92, WHITE); f.ball(0.03, s * 0.2, 0.3, 0.92, 0xfff2c8, N); }
}
export function concordModel(p: Parts, age: number, K: ModelKit, v: number) { [age2, age3, age4, age5][Math.max(2, Math.min(5, age)) - 2](p, K, v % 3); }
