import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type Fr, person, type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, LEAF, IRON, ROPE, H, dk, slab, tiledRoof, lantern, brazier, sitter, horse, barrel, dog, flowers, dormer, blob, neonWord } from './maquette';
import { TEAM_FLAG, TEAM_BANNER, TEAM_EMBLEM } from './teamPaint';

/**
 * La police (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 4, 23 déc. 2026), âges 2 à 5, de -1 à 1, façade vers
 * +z. Le poste des gardes de l'Antiquité a son fichier (`guardpost.ts`). À chaque âge, une façon de tenir quelqu'un à l'œil.
 * - Moyen Âge, la maison du guet : la salle des gardes sous ses arcades (la partie de dés, celui qui dort), la tour-prison et
 *   sa cloche du couvre-feu, le prisonnier qui descend le long de ses draps noués vers le chien qui l'attend, le pilori
 *   (gardé de l'ancien modèle) et les gamins aux tomates, la charrette-cage, la ronde qui part, les chaînes de la rue.
 * - Âge industriel, le poste de police : la brique, le toit brisé et la tour d'angle au grand fanal bleu, la cour où les
 *   bagnards rayés tournent en rond derrière leur grille, le fourgon qui débarque ses cambrioleurs enchaînés, la photographie
 *   judiciaire et son éclair, le détective qui suit des pas jusqu'à un tonneau, les agents à bicyclette.
 * - Époque moderne, le commissariat : la salle de commandement et son mur d'écrans, l'hélicoptère prêt à partir sur le toit, la
 *   tour de contrôle, la station de lavage, le dressage des chiens, le radar au bord de la route, la camionnette à beignets.
 * - Âge futuriste, la centrale de sécurité : le grand œil porté par deux lames courbes, qui regarde à gauche et à droite, la
 *   maquette lumineuse du village, les perchoirs des motos volantes, les bulles où flottent les voleurs.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, NAVY = 0x2c3e6a, DNAVY = 0x1e2a48, BLUE = 0x4a9aff, STEEL = 0xb8bec6, GLASS = 0x9fc4dc;

// ---------- Pièces partagées avec les pompiers et le laboratoire ----------

/** Pavés épars dans le rectangle [x0, x1] × [z0, z1], tons un peu mêlés */
export function cobbles(f: Fr, x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, c: number, seed: number, skip = 0.16) {
  const w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (H(i + j * nx, seed) < skip) continue;
    f.add(new THREE.PlaneGeometry(w * 0.86, d * 0.8).rotateX(-PI / 2), Math.min(x0 + (i + 0.5 + (j % 2) * 0.3) * w, x1 - w * 0.4), -0.003, z0 + (j + 0.5) * d, dk(c, 0.88 + H(i + j * nx, seed + 1) * 0.16));
  }
}
/** Arbre : tronc et deux houppes */
export function tree(f: Fr, x: number, z: number, s: number, leaf = LEAF) {
  f.cyl(0.014 * s, 0.02 * s, 0.16 * s, 5, x, 0, z, C.darkwood);
  f.ball(0.11 * s, x, 0.22 * s, z, leaf, false, 1, 0.9, 1); f.ball(0.08 * s, x + 0.05 * s, 0.3 * s, z - 0.03 * s, dk(leaf, 1.08));
}
/** Pierres (ou briques) un peu plus sombres ou plus claires, semées sur une façade plane tournée vers +z */
export function specks(f: Fr, x0: number, x1: number, y0: number, y1: number, z: number, n: number, c: number, seed: number, w = 0.055, h = 0.026) {
  for (let k = 0; k < n; k++) f.add(slab(w * (0.7 + H(k, seed) * 0.5), h, 0.004), x0 + w * 0.6 + H(k, seed + 1) * (x1 - x0 - w * 1.2), y0 + Math.round(H(k, seed + 2) * ((y1 - y0) / (h * 1.25))) * h * 1.25, z, dk(c, 0.85 + H(k, seed + 3) * 0.23));
}
/** Mur percé de `n` arches en plein cintre de rayon `r`, piles de largeur `pw`, naissance des arcs à `spring`, face vers +z */
export function arcade(f: Fr, x: number, y: number, z: number, n: number, r: number, pw: number, spring: number, h: number, d: number, color: number) {
  const W = n * 2 * r + (n + 1) * pw, s = new THREE.Shape(); s.moveTo(-W / 2, 0);
  for (let i = 0; i < n; i++) {
    const a = -W / 2 + pw + i * (2 * r + pw); s.lineTo(a, 0); s.lineTo(a, spring);
    for (let k = 1; k < 6; k++) { const t = PI - (k * PI) / 6; s.lineTo(a + r + Math.cos(t) * r, spring + Math.sin(t) * r); }
    s.lineTo(a + 2 * r, spring); s.lineTo(a + 2 * r, 0);
  }
  s.lineTo(W / 2, 0); s.lineTo(W / 2, h); s.lineTo(-W / 2, h);
  f.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), x, y, z, color);
}
/** Roue pleine, l'essieu le long de x local ; `out` : le côté du flanc visible */
export function wheel(f: Fr, x: number, y: number, z: number, r: number, out: number, tyre = 0x26262a, hub = 0xc4cad2, w = 0.024) {
  f.add(new THREE.CylinderGeometry(r, r, w, 8, 1, true).rotateZ(PI / 2), x, y, z, tyre);
  f.add(new THREE.CircleGeometry(r, 8).rotateY((out * PI) / 2), x + (out * w) / 2, y, z, tyre);
  f.add(new THREE.CircleGeometry(r * 0.6, 6).rotateY((out * PI) / 2), x + out * (w / 2 + 0.002), y, z, hub);
}
/** Bicyclette appuyée, roulant vers +x local */
export function bicycle(f: Fr, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry);
  for (const d of [-0.045, 0.045]) g.add(new THREE.TorusGeometry(0.027, 0.004, 3, 8), d, 0.03, 0, 0x2a2a2e);
  for (const [a, b] of [[[-0.045, 0.03, 0], [-0.005, 0.072, 0]], [[-0.005, 0.072, 0], [0.036, 0.068, 0]], [[-0.012, 0.03, 0], [0.034, 0.066, 0]], [[0.045, 0.03, 0], [0.032, 0.092, 0]]] as [V3, V3][]) g.tube(a, b, 0.004, c, false, 3);
  g.box(0.004, 0.004, 0.046, 0.032, 0.09, 0, 0x2a2a2e); g.box(0.024, 0.006, 0.012, -0.01, 0.08, 0, 0x2a2a2e);
}
/** Réverbère : fût, lanterne ou crosse allumée */
export function lampPost(f: Lean, x: number, z: number, h: number, c = IRON, lit = LIT, glow: Glow = true) {
  f.cyl(0.007, 0.011, h, 5, x, 0, z, c); f.box(0.036, 0.046, 0.036, x, h, z, lit, glow); f.cone(0.03, 0.028, 4, x, h + 0.046, z, c);
}
/** Marque au sol ou sur un mur : un rectangle plat tourné vers le ciel */
export function mark(f: Fr, x: number, z: number, w: number, d: number, c: number, y = -0.002, ry = 0, glow: Glow = false) {
  f.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), x, y, z, c, glow, 0, 0, ry);
}
/** Chien debout tourné vers +x local, la queue levée */
export function hound(f: Fr, x: number, z: number, ry: number, coat = 0x8a5a34, y = 0) {
  const g = f.sub(x, z, ry), d = dk(coat, 0.6);
  g.box(0.075, 0.03, 0.028, 0, y + 0.036, 0, coat); g.box(0.034, 0.03, 0.026, 0.046, y + 0.056, 0, coat); g.box(0.022, 0.016, 0.016, 0.07, y + 0.058, 0, d);
  for (const s of [-1, 1]) { g.box(0.008, 0.016, 0.006, 0.038, y + 0.084, s * 0.009, d); for (const u of [-0.03, 0.028]) g.box(0.009, 0.038, 0.009, u, y, s * 0.009, coat); }
  g.box(0.032, 0.008, 0.008, -0.048, y + 0.058, 0, d, false, -0.6);
}

// ---------- Moyen Âge : la maison du guet ----------

/** Hallebarde plantée debout */
function halberd(f: Lean, x: number, y: number, z: number, h = 0.34) {
  f.cyl(0.004, 0.004, h, 4, x, y, z, C.wood); f.box(0.034, 0.038, 0.004, x + 0.008, y + h - 0.02, z, 0xb8bcc2); f.cone(0.007, 0.045, 4, x, y + h, z, 0xb8bcc2);
}
/** Homme du guet : chapel de fer, tabard au blason, hallebarde */
function watchman(f: Lean, x: number, z: number, ry: number, coat: number, o: { y?: number; pole?: boolean; arms?: 'down' | 'up' | 'out' | 'one' | 'front' } = {}) {
  person(f, x, z, ry, coat, { y: o.y, arms: o.arms ?? 'down', hat: 'brim', hatColor: 0x9aa0a8, legs: 0x5a4a3a });
  const g = f.sub(x, z, ry), y = o.y ?? 0; g.shell('rltbd', 0.044, 0.062, 0.004, 0, y + 0.068, 0.0195, TEAM_EMBLEM);
  if (o.pole !== false) halberd(g, 0.042, y, 0.014);
}
/** Volet à chevrons (blason du guet), ouvert contre le mur */
function shutter(f: Lean, x: number, y: number, z: number, h: number, c: number) {
  f.plate(0.04, h, 0.006, x, y, z, c); for (const u of [0.28, 0.72]) for (const s of [-1, 1]) f.add(slab(0.024, 0.009, 0.004), x + s * 0.0095, y + h * u, z + 0.005, WHITE, false, s * 0.75);
}
/** Fenêtre à barreaux sur une paroi tournée de `ry` */
function barred(f: Lean, x: number, y: number, z: number, w: number, h: number, ry: number, lit: number, n = 3) {
  const g = f.sub(x, z, ry); g.plate(w, h, 0.006, 0, y, 0.002, lit, true); g.plate(w + 0.024, 0.012, 0.014, 0, y - 0.012, 0.004, 0xd8cfbe); g.plate(w + 0.024, 0.014, 0.012, 0, y + h, 0.004, 0xd8cfbe);
  for (let k = 0; k < n; k++) g.plate(0.005, h, 0.006, -w / 2 + ((k + 0.5) * w) / n, y, 0.006, 0x2a2a30);
}
/** Le banc du pilori : le condamné, la tête et les mains prises dans la planche */
function pillory(f: Lean, x: number, z: number, ry: number) {
  const g = f.sub(x, z, ry), y = 0.06;
  g.cyl(0.14, 0.16, y, 8, 0, 0, 0, 0x9c9284); for (const s of [-1, 1]) g.box(0.02, 0.25, 0.02, s * 0.1, y, 0, C.darkwood);
  person(g, 0, 0, 0, 0x9a8458, { y, legs: 0x6a5a44, hair: 0x8a4a24 });
  g.box(0.22, 0.05, 0.014, 0, y + 0.138, 0.0, C.wood); g.box(0.23, 0.01, 0.018, 0, y + 0.188, 0, C.darkwood);
  for (const s of [-1, 1]) g.box(0.018, 0.018, 0.022, s * 0.065, y + 0.155, 0.006, 0xe8b894);
  for (const [dx, dy] of [[-0.045, 0.17], [0.04, 0.148], [0.08, 0.18]]) g.ball(0.011, dx, y + dy, 0.008, 0xd83a2a, false, 1, 1, 0.5);
}
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), COAT = [0x3a5a8a, 0x9a3a34, 0x3f6a4a][v], ROOF = [C.slate, 0x8a5a44, 0x6f8078][v], ST = 0xbdb3a2, DS = dk(ST, 0.84), TRIM = 0xd8cfbe, WASH = 0xeadfc8, WOOD = C.darkwood;
  f.box(1.84, 0.003, 1.18, 0, -0.009, 0.34, 0xcdb894); cobbles(f, -0.9, 0.9, -0.26, 0.92, 13, 8, 0xc4b8a4, 31);
  // le logis : derrière, la pierre ; devant, la salle des gardes ouverte sous trois arches ; l'étage chaulé, le grand toit
  const bx = -0.36, bz = -0.605, W = 1.08, zf = -0.33;
  f.shell('bt', W, 0.32, 0.3, bx, 0, -0.73, ST); specks(f, bx - W / 2, bx + W / 2, 0.04, 0.3, -0.578, 14, ST, 11);
  f.box(W, 0.018, 0.26, bx, 0, -0.45, DS); arcade(f, bx, 0, -0.355, 3, 0.135, 0.0675, 0.15, 0.32, 0.05, ST); f.shell('bt', 0.05, 0.32, 0.2, bx - W / 2 + 0.025, 0, -0.48, ST);
  for (let i = 0; i < 3; i++) { const x = bx - 0.3375 + i * 0.3375; for (let k = 0; k < 7; k++) { const a = PI * (0.08 + k * 0.14); f.plate(0.03, 0.028, 0.012, x + Math.cos(a) * 0.15, 0.15 + Math.sin(a) * 0.15 - 0.012, zf + 0.002, dk(TRIM, 0.94 + (k % 2) * 0.08), false, a - PI / 2); } }
  f.box(W + 0.05, 0.022, 0.6, bx, 0.315, bz, TRIM); f.shell('b', W + 0.02, 0.25, 0.57, bx, 0.335, bz, WASH);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) f.plate(0.05 + (k % 2) * 0.02, 0.04, 0.006, bx + s * (W / 2 - 0.012), 0.338 + k * 0.041, bz + 0.287, k % 2 ? TRIM : DS);
  tiledRoof(p, f.X(bx, bz), 0.012 + 0.585, f.Z(bx, bz), W + 0.05, 0.62, 0.4, ROOF, WASH, 0, 8);
  for (const x of [-0.27, 0.27]) dormer(f, bx + x, 0.65, zf + 0.0, 0.2, WASH, dk(ROOF, 0.9), 0xffd68a);
  for (const x of [-0.36, 0, 0.36]) {
    f.plate(0.08, 0.11, 0.006, bx + x, 0.41, bz + 0.287, x ? 0xffd68a : C.win, true); f.plate(0.006, 0.11, 0.01, bx + x, 0.41, bz + 0.288, TRIM); f.plate(0.08, 0.006, 0.01, bx + x, 0.47, bz + 0.288, TRIM); f.plate(0.11, 0.014, 0.024, bx + x, 0.396, bz + 0.29, TRIM); f.plate(0.1, 0.014, 0.014, bx + x, 0.52, bz + 0.29, TRIM);
    for (const s of [-1, 1]) shutter(f, bx + x + s * 0.066, 0.41, bz + 0.288, 0.11, COAT);
    f.shell('rltbf', 0.07, 0.1, 0.006, bx + x, 0.41, bz - 0.287, C.win, true); f.shell('rltbf', 0.06, 0.09, 0.006, bx + x, 0.13, -0.882, 0xffc870, true);
  }
  f.box(0.12, 1.04, 0.09, -0.72, 0, -0.9, DS); f.box(0.16, 0.3, 0.05, -0.72, 0, -0.9, dk(DS, 0.94)); f.box(0.14, 0.022, 0.11, -0.72, 1.04, -0.9, TRIM); for (const s of [-1, 1]) f.cyl(0.018, 0.022, 0.05, 6, -0.72 + s * 0.032, 1.06, -0.9, C.terracotta); K.smoke(...f.w(-0.72, 1.12, -0.9), 0);
  // la salle des gardes : la porte, les clés au mur, le râtelier, la table de dés, celui qui dort sur ses bras
  f.plate(0.12, 0.2, 0.01, bx, 0.018, -0.578, C.door); for (const y of [0.06, 0.15]) f.plate(0.12, 0.01, 0.014, bx, y, -0.577, IRON); f.plate(0.14, 0.09, 0.006, bx - 0.36, 0.14, -0.577, WOOD); for (let k = 0; k < 5; k++) f.plate(0.008, 0.03, 0.006, bx - 0.41 + k * 0.025, 0.165 - (k % 2) * 0.012, -0.573, C.gold);
  f.box(0.24, 0.012, 0.016, bx + 0.33, 0.2, -0.566, WOOD); for (let k = 0; k < 4; k++) halberd(f, bx + 0.24 + k * 0.058, 0.018, -0.552, 0.26);
  for (const x of [-0.169, 0.169]) lantern(p, f.X(bx + x, -0.44), 0.012 + 0.295, f.Z(bx + x, -0.44));
  f.box(0.24, 0.012, 0.11, bx - 0.02, 0.084, -0.44, C.wood); for (const s of [-1, 1]) f.box(0.014, 0.07, 0.09, bx - 0.02 + s * 0.09, 0.016, -0.44, WOOD);
  for (const [dx, dz] of [[0.0, 0.01], [0.02, -0.014]]) f.box(0.01, 0.01, 0.01, bx - 0.02 + dx, 0.096, -0.44 + dz, WHITE, false, 0, dx * 30); f.cyl(0.008, 0.008, 0.02, 5, bx - 0.02, 0.096, -0.47, WHITE); f.cone(0.005, 0.014, 4, bx - 0.02, 0.116, -0.47, 0xffb15c, true);
  sitter(K, f, bx - 0.19, -0.44, PI / 2, COAT, { y: 0.07, table: true, toast: 0.3, legs: 0x5a4a3a }); sitter(K, f, bx + 0.15, -0.44, -PI / 2, dk(COAT, 1.2), { y: 0.07, table: true, legs: 0x5a4a3a, hat: 'brim', hatColor: 0x9aa0a8 });
  { const g = f.sub(bx + 0.03, -0.53, 0); g.box(0.055, 0.05, 0.04, 0, 0.08, 0, COAT); g.box(0.032, 0.03, 0.034, 0.004, 0.1, 0.05, 0x8a5a30); for (const s of [-1, 1]) g.box(0.016, 0.014, 0.06, s * 0.034, 0.098, 0.045, COAT); }
  for (const [x, c] of [[bx - 0.19, 0], [bx + 0.15, 1]]) f.box(0.05, 0.06, 0.05, x, 0.012, -0.44, c ? WOOD : C.wood);
  // la tour-prison : fruit de pierre, corbeaux, créneaux, la cloche du couvre-feu et son sonneur
  const tx = 0.55, tz = -0.56, R = 0.235, at = (a: number, r: number): [number, number] => [tx + Math.sin(a) * r, tz + Math.cos(a) * r];
  f.wall(R * 0.97, R * 1.04, 0.86, 14, tx, 0, tz, ST); f.wall(R * 1.05, R * 1.22, 0.1, 14, tx, 0, tz, DS); f.wall(R * 1.03, R * 1.03, 0.022, 14, tx, 0.44, tz, TRIM);
  for (let k = 0; k < 34; k++) { const a = -1.7 + H(k, 21) * 3.9; f.add(slab(0.05, 0.026, 0.006), ...((q: [number, number]): V3 => [q[0], 0.13 + Math.floor(H(k, 22) * 21) * 0.033, q[1]])(at(a, R * 1.012)), dk(ST, 0.84 + H(k, 23) * 0.24), false, 0, 0, a); }
  for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * PI, [x, z] = at(a, R + 0.014); f.shell('bd', 0.03, 0.05, 0.04, x, 0.83, z, TRIM, false, 0, a); }
  f.cup(R + 0.045, R + 0.04, 0.05, 14, tx, 0.875, tz, ST); for (let k = 0; k < 9; k++) { const a = (k / 9) * 2 * PI + 0.2, [x, z] = at(a, R + 0.022); f.shell('b', 0.09, 0.075, 0.04, x, 0.925, z, k % 2 ? ST : dk(ST, 1.06), false, 0, a); }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.shell('tb', 0.02, 0.26, 0.02, tx + a * 0.1, 0.92, tz + b * 0.1, WOOD); f.box(0.24, 0.02, 0.24, tx, 1.17, tz, WOOD); f.add(new THREE.ConeGeometry(0.21, 0.17, 4).rotateY(PI / 4), tx, 1.275, tz, ROOF); f.ball(0.014, tx, 1.37, tz, C.gold);
  { const piv = f.w(tx, 1.16, tz), g = f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.3, 0.45), piv); g.cyl(0.02, 0.05, 0.075, 9, tx, 1.07, tz, 0xc89a4a); g.cyl(0.056, 0.056, 0.012, 9, tx, 1.062, tz, 0xb0843a); g.ball(0.012, tx, 1.052, tz, IRON); g.box(0.05, 0.02, 0.02, tx, 1.142, tz, WOOD); }
  person(f, tx + 0.02, tz + 0.17, -2.9, COAT, { y: 0.92, arms: 'up', legs: 0x5a4a3a }); f.tube([tx + 0.0, 1.12, tz + 0.16], [tx, 1.16, tz + 0.02], 0.003, ROPE, false, 3);
  // la porte ferrée et sa bannière, les cachots ; l'évasion : la fenêtre aux barreaux tordus, les draps noués, le chien
  { const [x, z] = at(-0.12, R * 1.06), g = f.sub(x, z, -0.12); g.box(0.15, 0.2, 0.06, 0, 0, -0.02, TRIM); g.plate(0.1, 0.165, 0.008, 0, 0.012, 0.012, C.door); for (const y of [0.05, 0.12]) g.plate(0.1, 0.01, 0.01, 0, y, 0.014, IRON); g.plate(0.03, 0.026, 0.008, 0, 0.135, 0.014, 0xffc870, true); g.box(0.18, 0.02, 0.09, 0, -0.004, 0.05, DS); g.box(0.15, 0.012, 0.012, 0, 0.415, 0.0, WOOD); g.box(0.12, 0.19, 0.004, 0, 0.225, 0.006, TEAM_BANNER); lantern(p, g.X(0.1, 0.03), 0.012 + 0.17, g.Z(0.1, 0.03)); }
  for (const [a, y] of [[-0.75, 0.5], [0.45, 0.3], [0.42, 0.62], [2.4, 0.4], [3.6, 0.6], [-1.6, 0.62]]) { const [x, z] = at(a, R * 1.0); barred(f, x, y, z, 0.06, 0.075, a, 0xffb860); }
  { const a = 1.02, [x, z] = at(a, R), [cx, cz] = at(a, R + 0.05), [dx, dz] = at(a, 0.43); f.sub(x, z, a).plate(0.075, 0.095, 0.006, 0, 0.6, 0.003, 0x3a2e24); for (const s of [-1, 1]) f.sub(x, z, a).plate(0.006, 0.095, 0.006, s * 0.022, 0.6, 0.008, IRON, false, s * -0.25);
    for (let k = 0; k < 7; k++) { const [ux, uz] = at(a, R + 0.022 + (k % 2) * 0.006); f.box(0.026 + (k % 2) * 0.01, 0.075, 0.008, ux, 0.53 - k * 0.07, uz, k % 2 ? 0xe8d8b8 : WHITE, false, (k % 2 ? 1 : -1) * 0.12, a); }
    person(f, cx, cz, a + PI, 0x9a8458, { y: 0.27, arms: 'up', legs: 0x7a6a50, hair: 0x5a3a20 }); hound(f, dx, dz + 0.1, 2.6, 0x7a4a2c); watchman(f, 0.74, -0.08, 2.6, COAT, { pole: false, arms: 'out' }); }
  // le pilori et ses gamins, le panier de tomates
  pillory(f, -0.6, 0.26, 0.35);
  for (const [x, z, ry, c, ph] of [[-0.44, 0.58, PI + 0.55, 0xb8743a, 0], [-0.72, 0.62, PI - 0.3, 0x5a7a4a, 1.7]]) { const d = (q: Parts) => { const g = f.on(q, [0, 0, 0]).sub(x, z, ry, 0.74); person(g, 0, 0, 0, c, { arms: 'one', legs: 0x6a5a44 }); g.ball(0.013, 0.037, 0.22, 0.006, 0xd83a2a); }; if (K.fan) K.fan(d, f.w(x, 0, z), [Math.cos(ry), 0, -Math.sin(ry)], 0.2, 0.8, ph, 0.012); else d(p); }
  f.cyl(0.04, 0.03, 0.035, 8, -0.58, 0, 0.66, 0xb8935a); for (let k = 0; k < 4; k++) f.ball(0.015, -0.58 + Math.cos(k * 1.6) * 0.018, 0.04, 0.66 + Math.sin(k * 1.6) * 0.018, 0xd83a2a); for (const [x, z] of [[-0.5, 0.36], [-0.68, 0.42], [-0.43, 0.3]]) f.ball(0.013, x, 0.0, z, 0xc83428, false, 1.4, 0.4, 1.2);
  // la ronde de nuit qui part, deux par deux, le sergent et sa lanterne devant
  for (const [x, z] of [[-0.02, 0.1], [0.12, 0.1], [-0.02, 0.27], [0.12, 0.27]]) watchman(f, x, z, 0, COAT);
  watchman(f, 0.05, 0.48, 0, dk(COAT, 0.8), { pole: false, arms: 'one' }); f.box(0.004, 0.05, 0.004, 0.087, 0.2, 0.49, WOOD); f.box(0.1, 0.004, 0.004, 0.13, 0.245, 0.49, WOOD); lantern(p, f.X(0.17, 0.49), 0.012 + 0.225, f.Z(0.17, 0.49));
  // la charrette-cage qui ramène un voleur, son cheval, le valet
  { const g = f.sub(0.72, 0.34, PI + 0.12); g.box(0.26, 0.02, 0.17, 0, 0.075, 0, C.wood); g.box(0.27, 0.016, 0.18, 0, 0.255, 0, WOOD); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) g.shell('tb', 0.007, 0.165, 0.007, -0.12 + k * 0.048, 0.092, s * 0.08, IRON); for (const s of [-1, 1]) for (const z of [-0.04, 0, 0.04]) g.shell('tb', 0.007, 0.165, 0.007, s * 0.122, 0.092, z, IRON);
    for (const s of [-1, 1]) { const w = g.sub(-0.02, s * 0.1, PI / 2); wheel(w, 0, 0.07, 0, 0.07, -s, WOOD, C.wood, 0.018); g.tube([0.12, 0.085, s * 0.05], [0.4, 0.1, s * 0.045], 0.005, C.wood); }
    person(g, 0, 0.0, 0.4, 0x8a4a4a, { y: 0.094, arms: 'front', hat: 'none', legs: 0x4a4038 }); horse(g.sub(0.32, 0), 0x8a6a4a); person(g, 0.44, -0.09, PI / 2, 0x7a6a4a, { arms: 'front', hat: 'cone', hatColor: 0x5a6a3a }); }
  // la niche et son dogue, le brasero, la réserve de bois, le tonneau, l'avis au poteau
  { const g = f.sub(-0.82, -0.1, 0.5); g.box(0.12, 0.085, 0.13, 0, 0, 0, C.wood); g.sub(0, 0, PI / 2).gable(0.16, 0.05, 0.15, 0, 0.085, 0, ROOF); g.plate(0.055, 0.06, 0.006, 0, 0, 0.066, 0x2a2018); dog(g, 0.03, 0.15, -0.6, 0x6a4a34); } brazier(p, f.X(0.3, -0.08), f.Z(0.3, -0.08));
  barrel(f, 0.33, 0, -0.27, 0.04, 0.09); f.box(0.016, 0.24, 0.016, -0.2, 0, 0.74, WOOD); f.plate(0.1, 0.09, 0.01, -0.2, 0.14, 0.75, C.wood); f.plate(0.07, 0.07, 0.006, -0.2, 0.15, 0.756, 0xf0e4c0); f.plate(0.03, 0.03, 0.004, -0.2, 0.175, 0.76, 0x6a5040); f.plate(0.05, 0.008, 0.004, -0.2, 0.158, 0.76, 0x8a2a24);
  // les bornes et les chaînes qui ferment la rue la nuit, ouvertes au milieu
  for (const [a, n] of [[-0.93, 3], [0.33, 3]]) for (let k = 0; k < n; k++) { const x = a + k * 0.3; f.cyl(0.026, 0.034, 0.1, 7, x, 0, 0.93, DS); f.ball(0.026, x, 0.105, 0.93, TRIM, false, 1, 0.7, 1); if (k) for (const [u, w] of [[0, 1], [1, 2]]) { const y = (t: number) => (t === 1 ? 0.035 : 0.08); f.tube([x - 0.3 + 0.026 + u * 0.124, y(u), 0.93], [x - 0.3 + 0.026 + w * 0.124, y(w), 0.93], 0.0055, IRON, false, 4); } }
  if (K.far) far2(K.far(), COAT, ROOF, ST);
}
function far2(q: Parts, COAT: number, ROOF: number, ST: number) {
  const f = new Lean(q), bx = -0.36, bz = -0.605, W = 1.08, DS = dk(ST, 0.84);
  f.box(1.84, 0.004, 1.18, 0, -0.009, 0.34, 0xc4b498); f.box(W, 0.32, 0.3, bx, 0, -0.73, ST); for (let k = 0; k < 4; k++) f.box(0.075, 0.24, 0.05, bx - 0.5 + k * 0.335, 0, -0.355, ST); f.box(W, 0.09, 0.05, bx, 0.235, -0.355, ST);
  for (const x of [-0.17, 0.17]) f.box(0.05, 0.05, 0.05, bx + x, 0.22, -0.44, 0xffc070, true); f.box(W + 0.04, 0.27, 0.58, bx, 0.32, bz, 0xeadfc8); f.gable(W + 0.12, 0.42, 0.67, bx, 0.585, bz, ROOF);
  for (const x of [-0.36, 0, 0.36]) { f.plate(0.18, 0.11, 0.006, bx + x, 0.41, bz + 0.291, COAT); f.plate(0.08, 0.11, 0.006, bx + x, 0.41, bz + 0.296, 0xffd68a, true); } for (const x of [-0.27, 0.27]) f.box(0.12, 0.13, 0.18, bx + x, 0.63, -0.43, 0xeadfc8); f.box(0.12, 1.06, 0.09, -0.72, 0, -0.9, DS);
  f.cyl(0.228, 0.245, 0.88, 9, 0.55, 0, -0.56, ST); f.cyl(0.28, 0.275, 0.05, 9, 0.55, 0.875, -0.56, ST); for (let k = 0; k < 6; k++) { const a = k * 1.047; f.box(0.13, 0.075, 0.05, 0.55 + Math.sin(a) * 0.25, 0.92, -0.56 + Math.cos(a) * 0.25, ST, false, 0, a); }
  for (const s of [-1, 1]) f.box(0.02, 0.26, 0.2, 0.55 + s * 0.1, 0.92, -0.56, C.darkwood); f.add(new THREE.ConeGeometry(0.21, 0.19, 4).rotateY(PI / 4), 0.55, 1.275, -0.56, ROOF); f.box(0.12, 0.19, 0.01, 0.52, 0.225, -0.3, TEAM_BANNER); f.box(0.13, 0.19, 0.05, 0.52, 0, -0.32, C.door);
  f.cyl(0.14, 0.16, 0.06, 6, -0.6, 0, 0.26, DS); f.box(0.22, 0.2, 0.02, -0.6, 0.06, 0.26, C.wood); f.box(0.27, 0.19, 0.17, 0.72, 0.07, 0.34, IRON); f.box(0.18, 0.12, 0.06, 0.4, 0.05, 0.3, 0x8a6a4a); f.box(0.13, 0.12, 0.14, -0.82, 0, -0.1, C.wood);
  for (const [x, z, c] of [[-0.02, 0.1, COAT], [0.12, 0.1, COAT], [-0.02, 0.27, COAT], [0.12, 0.27, COAT], [0.05, 0.48, COAT], [-0.6, 0.26, 0x9a8458], [0.74, -0.08, COAT], [-0.55, -0.44, COAT], [-0.2, -0.44, COAT]]) blob(f, x, z, 0.06, c); blob(f, 0.57, -0.39, 0.94, COAT);
  f.box(0.05, 0.42, 0.012, 0.775, 0.14, -0.43, 0xe8e0d0, false, 0, 1.02); for (const x of [-0.93, -0.63, -0.33, 0.33, 0.63, 0.93]) f.box(0.05, 0.12, 0.05, x, 0, 0.93, DS);
}

// ---------- Âge industriel : le poste de police ----------

/** Bagnard au costume rayé, son boulet au pied si `ball` */
function convict(f: Lean, x: number, z: number, ry: number, ball = false) {
  person(f, x, z, ry, 0xf0ece0, { legs: 0xf0ece0, hair: 0xe8e4d8 });
  const g = f.sub(x, z, ry); for (const y of [0.084, 0.112]) g.shell('tb', 0.057, 0.011, 0.037, 0, y, 0, 0x2e2e36); for (const y of [0.05, 0.022]) g.shell('tb', 0.05, 0.01, 0.024, 0, y, 0, 0x2e2e36); g.shell('tb', 0.036, 0.007, 0.036, 0, 0.176, 0, 0x2e2e36);
  if (ball) g.ball(0.017, 0.03, 0.014, -0.045, 0x26262a);
}
/** Cambrioleur : maillot rayé, casquette, loup noir */
function burglar(f: Lean, x: number, z: number, ry: number, c: number, o: { y?: number; arms?: 'down' | 'up' | 'front' } = {}) {
  person(f, x, z, ry, 0xe8e4da, { y: o.y, arms: o.arms, hat: 'cap', hatColor: c, legs: 0x3a3a40 });
  const g = f.sub(x, z, ry), y = o.y ?? 0; for (const h of [0.082, 0.108]) g.shell('tb', 0.057, 0.012, 0.037, 0, y + h, 0, c); g.shell('tb', 0.034, 0.009, 0.034, 0, y + 0.158, 0.001, 0x1e1e22);
}
/** Agent en tenue bleue, képi ou casquette */
function agent(f: Fr, x: number, z: number, ry: number, o: { y?: number; arms?: 'down' | 'up' | 'out' | 'one' | 'front'; coat?: number; modern?: boolean } = {}) {
  person(f, x, z, ry, o.coat ?? NAVY, { y: o.y, arms: o.arms, hat: 'cap', hatColor: DNAVY, legs: DNAVY });
  const g = f.sub(x, z, ry) as Lean, y = o.y ?? 0; if (o.modern) g.plate(0.05, 0.012, 0.004, 0, y + 0.115, 0.019, WHITE); else { g.shell('tb', 0.057, 0.008, 0.037, 0, y + 0.078, 0, 0x1a1a20); g.plate(0.012, 0.01, 0.004, 0, y + 0.077, 0.019, C.gold); }
}
/** Fenêtre de brique : linteau et appui de pierre, petits bois ; `bars` : barreaux */
function sash(f: Lean, x: number, y: number, z: number, w: number, h: number, lit: number, trim: number, bars = false) {
  f.plate(w, h, 0.005, x, y, z + 0.002, lit, true); f.plate(w + 0.03, 0.02, 0.012, x, y + h, z + 0.003, trim); f.plate(w + 0.03, 0.013, 0.018, x, y - 0.013, z + 0.004, trim);
  if (bars) for (let k = 0; k < 3; k++) f.plate(0.005, h, 0.008, x + (k - 1) * w * 0.3, y, z + 0.005, IRON); else { f.plate(0.005, h, 0.007, x, y, z + 0.003, trim); f.plate(w, 0.005, 0.007, x, y + h * 0.55, z + 0.003, trim); }
}
/** Toit brisé : trois rangs d'ardoises qui rentrent, le dessus de zinc */
function mansard(f: Lean, x: number, y: number, z: number, w: number, d: number, h: number, c: number) {
  for (let k = 0; k < 3; k++) { const a = 1 - k * 0.046, b = a - 0.054, s = Math.SQRT1_2; f.add(new THREE.CylinderGeometry(s * b, s * a, h / 3, 4, 1, k < 2).rotateY(PI / 4).scale(w, 1, d), x, y + h / 6 + (k * h) / 3, z, dk(c, 0.92 + (k % 2) * 0.12)); }
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BRICK = [0xb4685c, 0xa86048, 0xb87a5c][v], ROOF = [0x7a88a0, 0x5f6a72, 0x6a7a6a][v], DOOR = [0x2c4a8a, 0x2a5a4a, 0x6a2a34][v], TRIM = C.cream, ST = 0xb8ae9c, PAV = 0xc0b9ad;
  f.box(1.9, 0.004, 1.3, 0, -0.008, 0.3, PAV); for (let k = 1; k < 10; k++) f.box(1.9, 0.005, 0.003, 0, -0.008, -0.35 + k * 0.13, dk(PAV, 0.88)); for (let k = 0; k < 24; k++) mark(f, -0.88 + (k % 6) * 0.32 + (Math.floor(k / 6) % 2) * 0.16, -0.155 + Math.floor(k / 6) * 0.26, 0.003, 0.13, dk(PAV, 0.88));
  // le poste : deux étages de brique, cordons de pierre, toit brisé, cheminées
  const bx = -0.34, bz = -0.62, W = 1.1, D = 0.5, zf = bz + D / 2;
  f.shell('bt', W, 0.6, D, bx, 0, bz, BRICK); f.box(W + 0.02, 0.05, D + 0.02, bx, 0, bz, ST); for (const [y, h] of [[0.295, 0.02], [0.58, 0.035]]) f.box(W + 0.03, h, D + 0.03, bx, y, bz, TRIM); specks(f, bx - W / 2, bx + W / 2, 0.06, 0.56, zf + 0.001, 22, BRICK, 31, 0.045, 0.016);
  mansard(f, bx, 0.615, bz, W + 0.03, D + 0.03, 0.22, ROOF); for (const s of [-1, 1]) f.box(W * 0.82, 0.03, 0.006, bx, 0.834, bz + s * D * 0.41, IRON);
  for (const x of [-0.42, 0.1]) { f.box(0.1, 0.36, 0.08, bx + x, 0.66, bz - 0.12, dk(BRICK, 0.9)); f.box(0.12, 0.02, 0.1, bx + x, 1.02, bz - 0.12, TRIM); f.cyl(0.018, 0.022, 0.045, 6, bx + x, 1.04, bz - 0.12, C.terracotta); } K.smoke(...f.w(bx - 0.42, 1.1, bz - 0.12), 1);
  for (const x of [-0.44, -0.24, 0.2]) sash(f, bx + x, 0.1, zf, 0.09, 0.13, x < 0 ? 0xffe2b0 : 0xffd68a, TRIM, true); for (const x of [-0.44, -0.24, 0, 0.2]) sash(f, bx + x, 0.37, zf, 0.085, 0.14, x === -0.24 ? C.win : 0xffe2b0, TRIM);
  for (const x of [-0.34, 0.1]) { f.shell('b', 0.1, 0.11, 0.1, bx + x, 0.65, zf - 0.025, TRIM); f.add(new THREE.CylinderGeometry(0.056, 0.056, 0.115, 7, 1, false, -PI / 2, PI).rotateX(-PI / 2), bx + x, 0.758, zf - 0.02, dk(ROOF, 0.86)); f.add(new THREE.CircleGeometry(0.033, 8), bx + x, 0.715, zf + 0.027, 0xffe2b0, true); }
  for (const x of [-0.4, -0.13, 0.14, 0.4]) for (const y of [0.1, 0.37]) { f.shell('rltbf', 0.09, 0.13, 0.005, bx + x, y, bz - D / 2 - 0.002, C.win, true); f.shell('rlbf', 0.12, 0.018, 0.012, bx + x, y + 0.13, bz - D / 2 - 0.004, TRIM); }
  for (const z of [-0.12, 0.12]) for (const y of [0.1, 0.37]) { const g = f.sub(bx - W / 2, bz + z, -PI / 2); sash(g, 0, y, 0, 0.085, 0.13, 0xffe2b0, TRIM, y < 0.2); }
  // la porte bleue, son perron, l'enseigne peinte, les deux globes bleus
  f.box(0.25, 0.3, 0.05, bx, 0, zf + 0.02, TRIM); f.plate(0.15, 0.2, 0.008, bx, 0.03, zf + 0.047, DOOR); f.plate(0.005, 0.2, 0.01, bx, 0.03, zf + 0.048, DNAVY); f.add(new THREE.CircleGeometry(0.072, 8, 0, PI), bx, 0.232, zf + 0.053, 0xffe2b0, true); for (const s of [-1, 1]) f.plate(0.05, 0.06, 0.006, bx + s * 0.037, 0.13, zf + 0.05, dk(DOOR, 1.25));
  f.box(0.3, 0.015, 0.12, bx, 0, zf + 0.09, ST); f.box(0.25, 0.015, 0.08, bx, 0.015, zf + 0.075, ST); f.box(0.52, 0.085, 0.02, bx, 0.322, zf + 0.012, DNAVY); f.box(0.54, 0.012, 0.03, bx, 0.405, zf + 0.012, C.gold); neonWord(f, 'POLICE', bx, 0.336, zf + 0.024, 0.78, 0xf4e8c8, 0xf4e8c8, false);
  for (const s of [-1, 1]) { f.box(0.008, 0.008, 0.05, bx + s * 0.16, 0.26, zf + 0.025, IRON); f.ball(0.026, bx + s * 0.16, 0.232, zf + 0.055, BLUE, 'neon', 1, 1, 1, 1); }
  // la tour d'angle à huit pans et son grand fanal bleu
  const tx = 0.24, tz = -0.38, t = f.sub(tx, tz, PI / 8);
  t.wall(0.145, 0.145, 0.84, 8, 0, 0, 0, dk(BRICK, 1.06)); t.wall(0.16, 0.165, 0.05, 8, 0, 0, 0, ST); for (const y of [0.295, 0.58, 0.82]) t.cyl(0.162, 0.155, 0.03, 8, 0, y, 0, TRIM);
  for (let k = -1; k < 3; k++) { const a = (k * PI) / 4, [x, z] = [tx + Math.sin(a) * 0.134, tz + Math.cos(a) * 0.134]; for (const y of [0.1, 0.37, 0.65]) { const g = f.sub(x, z, a); g.plate(0.055, y > 0.6 ? 0.1 : 0.14, 0.005, 0, y, 0.002, (k + Math.round(y * 9)) % 3 ? 0xffe2b0 : C.win, true); g.plate(0.075, 0.014, 0.01, 0, y + (y > 0.6 ? 0.1 : 0.14), 0.003, TRIM); g.plate(0.004, y > 0.6 ? 0.1 : 0.14, 0.007, 0, y, 0.003, TRIM); } }
  t.cyl(0.115, 0.115, 0.17, 8, 0, 0.85, 0, BLUE, 'neon'); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; t.shell('tb', 0.012, 0.17, 0.012, Math.sin(a) * 0.116, 0.85, Math.cos(a) * 0.116, IRON, false, 0, a); } t.wall(0.12, 0.12, 0.012, 8, 0, 0.93, 0, IRON);
  t.cyl(0.15, 0.15, 0.02, 8, 0, 1.02, 0, IRON); t.wall(0.05, 0.15, 0.09, 8, 0, 1.04, 0, ROOF); t.cone(0.05, 0.16, 8, 0, 1.13, 0, ROOF); f.ball(0.014, tx, 1.3, tz, C.gold); f.cyl(0.003, 0.003, 0.1, 4, tx, 1.3, tz, IRON);
  for (const s of [-1, 1]) f.box(0.01, 0.05, 0.01, bx + s * 0.4, 0.835, bz, IRON); f.tube([-0.8, 0.62, zf + 0.0], [-0.84, 0.98, zf + 0.12], 0.005, C.wood); f.plate(0.13, 0.085, 0.004, -0.775, 0.88, zf + 0.118, TEAM_FLAG);
  // la cour des bagnards : mur de fond, grilles, mirador ; ils tournent en rond, le gardien compte les tours
  const cx = 0.68, cz = -0.48;
  f.box(0.56, 0.3, 0.035, cx - 0.005, 0, -0.92, dk(BRICK, 0.94)); f.box(0.58, 0.02, 0.055, cx - 0.005, 0.3, -0.92, TRIM); for (let k = 0; k < 9; k++) f.wall(0, 0.008, 0.035, 3, 0.43 + k * 0.062, 0.32, -0.92, IRON); f.box(0.56, 0.005, 0.8, cx, -0.007, cz - 0.03, 0xcdb590);
  for (const [x, z] of [[0.41, -0.09], [0.95, -0.09], [0.95, -0.92]]) { f.box(0.055, 0.32, 0.055, x, 0, z, BRICK); f.box(0.07, 0.02, 0.07, x, 0.32, z, TRIM); }
  f.box(0.5, 0.05, 0.03, cx, 0, -0.09, ST); f.box(0.03, 0.05, 0.78, 0.95, 0, -0.5, ST); for (const y of [0.24, 0.07]) { f.box(0.5, 0.008, 0.008, cx, y, -0.09, IRON); f.box(0.008, 0.008, 0.78, 0.95, y, -0.5, IRON); }
  for (let k = 0; k < 8; k++) f.shell('tb', 0.006, 0.23, 0.006, 0.47 + k * 0.06, 0.05, -0.09, IRON); for (let k = 0; k < 12; k++) f.shell('tb', 0.006, 0.23, 0.006, 0.95, 0.05, -0.15 - k * 0.064, IRON);
  { const piv = f.w(cx, 0, cz), g = f.on(K.turn(piv, [0, 1, 0], 0.34), piv); for (let k = 0; k < 4; k++) { const a = (k / 4) * 2 * PI; convict(g, cx + Math.sin(a) * 0.17, cz + Math.cos(a) * 0.17, a + PI / 2, k % 2 === 0); } }
  f.add(new THREE.RingGeometry(0.145, 0.195, 14).rotateX(-PI / 2), cx, 0.0, cz, 0xb89c74); agent(f, cx, cz, 0.6, { arms: 'one' });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.shell('tb', 0.014, 0.42, 0.014, 0.85 + a * 0.055, 0, -0.81 + b * 0.055, C.darkwood); f.box(0.16, 0.014, 0.16, 0.85, 0.42, -0.81, C.wood); f.box(0.16, 0.06, 0.008, 0.85, 0.434, -0.735, C.wood); f.box(0.008, 0.06, 0.15, 0.775, 0.434, -0.81, C.wood); f.box(0.008, 0.06, 0.15, 0.925, 0.434, -0.81, C.wood); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.shell('tb', 0.01, 0.24, 0.01, 0.85 + a * 0.07, 0.434, -0.81 + b * 0.07, C.darkwood); f.add(new THREE.ConeGeometry(0.15, 0.09, 4).rotateY(PI / 4), 0.85, 0.72, -0.81, ROOF); agent(f, 0.85, -0.81, -0.5, { y: 0.434, arms: 'front' }); f.tube([0.84, 0.545, -0.75], [0.79, 0.58, -0.66], 0.004, 0x3a2e28);
  // le fourgon cellulaire et son cheval ; les cambrioleurs enchaînés vont du marchepied à la porte
  { const g = f.sub(0.42, 0.36, 0.06), y0 = 0.08; g.box(0.31, 0.02, 0.17, 0, y0 - 0.02, 0, 0x5a4030); g.box(0.29, 0.17, 0.17, 0, y0, 0, DOOR); g.box(0.31, 0.014, 0.19, 0, y0 + 0.17, 0, DNAVY); g.box(0.292, 0.014, 0.174, 0, y0 + 0.022, 0, C.gold);
    for (const s of [-1, 1]) { const h = g.sub(0, s * 0.086, s > 0 ? 0 : PI); for (const x of [-0.09, 0, 0.09]) { h.plate(0.05, 0.04, 0.004, x, y0 + 0.112, 0, 0xffd68a, true); for (const d of [-0.012, 0.012]) h.plate(0.005, 0.04, 0.006, x + d, y0 + 0.112, 0.001, IRON); } h.plate(0.2, 0.034, 0.004, 0, y0 + 0.056, 0, 0xf4e8c8); for (let k = 0; k < 6; k++) h.plate(0.016, 0.018, 0.003, -0.066 + k * 0.026, y0 + 0.064, 0.003, DNAVY);
      for (const [x, r] of [[-0.09, 0.07], [0.12, 0.055]]) wheel(g.sub(x, s * 0.1, -PI / 2), 0, r, 0, r, s, 0x2e2a2c, 0xa83a30, 0.014); g.tube([0.15, 0.09, s * 0.05], [0.46, 0.1, s * 0.045], 0.005, C.wood); }
    g.box(0.05, 0.02, 0.14, 0.175, y0 + 0.06, 0, 0x3a2a20); sitter(K, g, 0.17, 0.0, PI / 2, NAVY, { y: y0 + 0.08, hat: 'cap', hatColor: DNAVY, legs: DNAVY }); g.box(0.05, 0.01, 0.15, 0.2, y0 + 0.0, 0, 0x3a2a20); g.ball(0.02, 0.05, y0 + 0.2, 0, BLUE, 'neon'); horse(g.sub(0.38, 0), 0x5a3e2e);
    g.shell('b', 0.006, 0.15, 0.08, -0.185, y0 + 0.006, 0.09, DOOR, false, 0, -0.5); g.plate(0.12, 0.14, 0.004, -0.148, y0 + 0.01, 0, 0x1a1a20, false, 0, -PI / 2); g.box(0.05, 0.01, 0.12, -0.18, 0.04, 0, IRON); }
  const gang: [number, number, number, number][] = [[0.16, 0.3, -2.0, 0x8a2a24], [0.02, 0.2, -2.1, 0x2c3e6a], [-0.13, 0.08, -2.2, 0x3a5a3a]]; for (const [x, z, r, c] of gang) burglar(f, x, z, r, c, { arms: 'front' }); for (let k = 0; k < 2; k++) f.tube([gang[k][0] - 0.05, 0.12, gang[k][1] - 0.03], [gang[k + 1][0] + 0.04, 0.12, gang[k + 1][1] + 0.03], 0.004, IRON, false, 3); f.ball(0.045, 0.27, 0.0, 0.53, 0xd8c8a0, false, 1, 1.1, 1); f.box(0.02, 0.02, 0.02, 0.27, 0.05, 0.53, ROPE);
  agent(f, 0.02, 0.36, -2.4, { arms: 'one' }); f.box(0.008, 0.05, 0.008, 0.045, 0.2, 0.33, 0x3a2e28);
  // la photographie judiciaire : le suspect devant la toise, l'appareil et son voile noir, l'éclair de magnésium
  f.box(0.2, 0.28, 0.012, -0.72, 0, -0.2, 0xe8e0cc); f.box(0.22, 0.014, 0.018, -0.72, 0.28, -0.2, C.darkwood); for (let k = 0; k < 6; k++) f.plate(k % 2 ? 0.06 : 0.2, 0.004, 0.003, -0.72 + (k % 2 ? -0.07 : 0), 0.05 + k * 0.038, -0.192, 0x4a4a50); burglar(f, -0.72, -0.15, 0, 0x5a4a6a); f.box(0.06, 0.036, 0.004, -0.72, 0.085, -0.12, 0x26262c); for (let k = 0; k < 4; k++) f.plate(0.007, 0.014, 0.002, -0.738 + k * 0.012, 0.096, -0.117, WHITE);
  for (const [dx, dz] of [[0, -0.05], [-0.045, 0.04], [0.045, 0.04]]) f.tube([-0.72 + dx, 0, 0.12 + dz], [-0.72, 0.13, 0.12], 0.0045, C.wood, false, 4); f.box(0.055, 0.055, 0.06, -0.72, 0.13, 0.11, 0x6a4630); f.add(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 7).rotateX(PI / 2), -0.72, 0.158, 0.068, C.gold);
  person(f, -0.72, 0.21, PI, 0x3a3a44, { arms: 'down', legs: 0x4a4a52 }); f.box(0.07, 0.075, 0.09, -0.72, 0.12, 0.18, 0x222228); f.box(0.074, 0.05, 0.05, -0.72, 0.085, 0.2, 0x222228); person(f, -0.58, 0.08, PI + 0.2, 0x5a6a5a, { arms: 'one', hat: 'brim', hatColor: 0x3a3a40 }); f.box(0.004, 0.06, 0.004, -0.617, 0.2, 0.072, IRON); f.box(0.07, 0.008, 0.02, -0.617, 0.258, 0.072, IRON); for (let k = 0; k < 3; k++) f.ball(0.02 - k * 0.004, -0.635 + k * 0.022, 0.275 + (k % 2) * 0.014, 0.072, 0xfff4d8, true); K.smoke(...f.w(-0.617, 0.3, 0.072), 0);
  // le détective et sa loupe, les pas qui mènent au tonneau d'où dépasse une casquette
  for (let k = 0; k < 9; k++) mark(f, -0.12 - k * 0.062, 0.78 + Math.sin(k * 0.7) * 0.05 + (k % 2 ? 0.016 : -0.016), 0.032, 0.015, 0x6a6258, 0.0005, 0.2); barrel(f, -0.8, 0, 0.72, 0.055, 0.12); f.box(0.034, 0.026, 0.034, -0.8, 0.12, 0.72, 0xe8b894); f.box(0.036, 0.008, 0.036, -0.8, 0.132, 0.721, 0x1e1e22); f.box(0.042, 0.016, 0.042, -0.8, 0.146, 0.72, 0x6a3a2a); f.box(0.034, 0.005, 0.03, -0.785, 0.146, 0.745, 0x6a3a2a); f.cyl(0.058, 0.058, 0.01, 8, -0.8, 0.178, 0.72, C.darkwood);
  { const d = (q: Parts) => { const g = f.on(q, [0, 0, 0]).sub(-0.42, 0.84, -PI / 2 + 0.15); person(g, 0, 0, 0, 0x9a7a4a, { arms: 'front', hat: 'brim', hatColor: 0x7a5a34, legs: 0x5a4a38 }); g.box(0.075, 0.04, 0.045, 0, 0.055, 0, 0x9a7a4a); g.add(new THREE.TorusGeometry(0.022, 0.004, 3, 9), 0.028, 0.125, 0.11, C.gold); g.add(new THREE.CircleGeometry(0.019, 8), 0.028, 0.125, 0.11, 0xcfe8f4); g.tube([0.028, 0.125, 0.07], [0.028, 0.125, 0.09], 0.005, C.darkwood); }; if (K.fan) K.fan(d, f.w(-0.42, 0, 0.84), [0, 0, 1], 0.09, 0.35, 0, 0); else d(p); }
  // les agents à bicyclette et leurs pèlerines, les réverbères, le tableau des avis, les bacs fleuris
  bicycle(f, 0.15, 0.76, 0.12, 0x26262c); person(f, 0.32, 0.74, -0.5, NAVY, { hat: 'cap', hatColor: DNAVY, legs: DNAVY }); f.sub(0.32, 0.74, -0.5).add(new THREE.CylinderGeometry(0.03, 0.062, 0.09, 7), 0, 0.103, 0, NAVY); f.sub(0.0, 0.74, 1.2).add(new THREE.CylinderGeometry(0.03, 0.062, 0.09, 7), 0, 0.103, 0, NAVY); person(f, 0.0, 0.74, 1.2, NAVY, { hat: 'cap', hatColor: DNAVY, legs: DNAVY });
  for (const [x, z] of [[-0.93, 0.36], [0.62, 0.86]]) lampPost(f, x, z, 0.36); f.box(0.13, 0.12, 0.01, bx + 0.3, 0.09, zf + 0.012, C.darkwood); for (const [dx, dy, c] of [[-0.035, 0.05, 0xf2ead2], [0.03, 0.055, 0xe8dcc0], [-0.03, 0.01, 0xe8dcc0], [0.034, 0.008, 0xf2ead2]]) f.plate(0.045, 0.042, 0.004, bx + 0.3 + dx, 0.09 + dy, zf + 0.018, c);
  for (const x of [-0.17, 0.17]) { f.box(0.07, 0.05, 0.07, bx + x * 1.2, 0, zf + 0.1, ST); flowers(f, bx + x * 1.2, 0.06, zf + 0.1, 3, 0.06, 61 + Math.round(x * 9)); }
  if (K.far) far3(K.far(), BRICK, ROOF, DOOR);
}
function far3(q: Parts, BRICK: number, ROOF: number, DOOR: number) {
  const f = new Lean(q), bx = -0.34, bz = -0.62, zf = -0.37, tx = 0.24, tz = -0.38;
  f.box(1.9, 0.004, 1.3, 0, -0.008, 0.3, 0xbdb6aa); f.box(1.1, 0.6, 0.5, bx, 0, bz, BRICK); for (const y of [0.295, 0.58]) f.box(1.13, 0.03, 0.53, bx, y, bz, C.cream);
  f.add(new THREE.CylinderGeometry(Math.SQRT1_2 * 0.84, Math.SQRT1_2, 0.22, 4).rotateY(PI / 4).scale(1.13, 1, 0.53), bx, 0.725, bz, ROOF); for (const x of [-0.42, 0.1]) f.box(0.1, 0.4, 0.08, bx + x, 0.66, bz - 0.12, dk(BRICK, 0.9));
  for (const x of [-0.44, -0.24, 0.2]) { f.plate(0.09, 0.13, 0.005, bx + x, 0.1, zf + 0.003, 0xffe2b0, true); f.plate(0.09, 0.14, 0.005, bx + x, 0.37, zf + 0.003, 0xffe2b0, true); } f.box(0.25, 0.3, 0.05, bx, 0, zf + 0.02, C.cream); f.plate(0.15, 0.22, 0.008, bx, 0.03, zf + 0.047, DOOR); f.box(0.52, 0.085, 0.02, bx, 0.322, zf + 0.012, DNAVY); f.plate(0.42, 0.03, 0.004, bx, 0.35, zf + 0.024, 0xf4e8c8); for (const s of [-1, 1]) f.box(0.05, 0.05, 0.05, bx + s * 0.16, 0.21, zf + 0.055, BLUE, 'neon');
  for (const x of [-0.34, 0.1]) f.box(0.1, 0.15, 0.1, bx + x, 0.655, zf - 0.025, C.cream);
  f.wall(0.145, 0.145, 0.84, 8, tx, 0, tz, dk(BRICK, 1.06)); f.cyl(0.16, 0.16, 0.03, 8, tx, 0.82, tz, C.cream); f.wall(0.115, 0.115, 0.17, 8, tx, 0.85, tz, BLUE, 'neon'); f.cone(0.15, 0.27, 8, tx, 1.02, tz, ROOF); for (const y of [0.1, 0.37, 0.65]) f.box(0.06, 0.12, 0.006, tx, y, tz + 0.145, 0xffe2b0, true);
  f.box(0.56, 0.32, 0.035, 0.675, 0, -0.92, dk(BRICK, 0.94)); f.box(0.5, 0.05, 0.03, 0.68, 0, -0.09, 0xb8ae9c); f.box(0.03, 0.05, 0.78, 0.95, 0, -0.5, 0xb8ae9c); f.box(0.5, 0.014, 0.01, 0.68, 0.24, -0.09, IRON); f.box(0.01, 0.014, 0.78, 0.95, 0.24, -0.5, IRON); for (const [x, z] of [[0.41, -0.09], [0.95, -0.09], [0.95, -0.92]]) f.box(0.055, 0.34, 0.055, x, 0, z, BRICK);
  blob(f, 0.68, -0.48, 0.06, NAVY); f.box(0.14, 0.42, 0.14, 0.85, 0, -0.81, C.darkwood); f.cone(0.15, 0.09, 4, 0.85, 0.67, -0.81, ROOF); blob(f, 0.85, -0.81, 0.5, NAVY);
  f.box(0.3, 0.2, 0.18, 0.46, 0.06, 0.36, DOOR); f.box(0.16, 0.1, 0.06, 0.84, 0.06, 0.34, 0x5a3e2e); f.box(0.2, 0.28, 0.012, -0.72, 0, -0.2, 0xe8e0cc); f.cyl(0.055, 0.05, 0.15, 6, -0.8, 0, 0.72, C.darkwood);
  for (const [x, z, c] of [[0.16, 0.3, 0x8a2a24], [0.02, 0.2, 0x2c3e6a], [-0.13, 0.08, 0x3a5a3a], [-0.72, -0.15, 0x5a4a6a], [-0.72, 0.2, 0x26262c], [0.32, 0.74, NAVY], [0, 0.74, NAVY]]) blob(f, x, z, 0.06, c); for (const [x, z] of [[-0.93, 0.36], [0.62, 0.86]]) { f.box(0.014, 0.36, 0.014, x, 0, z, IRON); f.box(0.04, 0.05, 0.04, x, 0.36, z, LIT, true); }
}

// ---------- Époque moderne : le commissariat ----------

/** Voiture de patrouille, l'avant vers +z local : caisse blanche, portières bleues, vitres, rampe de feux ; `foam` : couverte de mousse */
function patrolCar(f: Lean, x: number, z: number, ry: number, blue: number, foam = false) {
  const g = f.sub(x, z, ry);
  g.shell('b', 0.15, 0.05, 0.3, 0, 0.032, 0, WHITE); g.shell('b', 0.146, 0.012, 0.29, 0, 0.082, 0, WHITE); g.shell('btfd', 0.154, 0.03, 0.15, 0, 0.042, -0.01, blue);
  g.shell('bt', 0.128, 0.044, 0.15, 0, 0.094, -0.025, 0x3a5068); g.shell('b', 0.132, 0.01, 0.13, 0, 0.138, -0.028, WHITE); g.plate(0.13, 0.03, 0.004, 0, 0.034, 0.15, 0x3c3c40);
  for (const s of [-1, 1]) { for (const u of [-0.09, 0.09]) wheel(g, s * 0.066, 0.034, u, 0.034, s); g.plate(0.03, 0.014, 0.004, s * 0.055, 0.06, 0.151, 0xfff1c9, true); g.shell('rltbf', 0.03, 0.012, 0.004, s * 0.055, 0.06, -0.151, 0xff4a3a, true); g.shell('b', 0.05, 0.014, 0.024, s * 0.03, 0.148, -0.02, s < 0 ? 0xff4a4a : BLUE, 'neon'); }
  if (foam) for (let k = 0; k < 7; k++) g.ball(0.02 + H(k, 41) * 0.018, (H(k, 42) - 0.5) * 0.15, 0.075 + H(k, 43) * 0.075, (H(k, 44) - 0.5) * 0.26, k % 3 ? WHITE : 0xdceefa);
}
/** Écran allumé d'une salle de commandement : la carte, les caméras */
function screen(f: Lean, x: number, y: number, z: number, w: number, h: number, c: number, k: number) {
  f.plate(w, h, 0.006, x, y, z, 0x1a2434); f.plate(w - 0.012, h - 0.012, 0.002, x, y + 0.006, z + 0.004, c, 'neon');
  if (k % 2) for (let i = 0; i < 3; i++) f.shell('rltbd', 0.008, 0.012 + H(i, k) * 0.02, 0.002, x - w * 0.3 + i * w * 0.28, y + 0.012, z + 0.006, 0xf4f8ff, 'neon'); else { f.plate(w - 0.02, 0.004, 0.002, x, y + h * 0.5, z + 0.006, 0x1a2434); f.plate(0.004, h - 0.016, 0.002, x + w * 0.1, y + 0.008, z + 0.006, 0x1a2434); }
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), B = [0x2c5ab8, 0x1f7a8c, 0x4a4ab0][v], W = 0xeceae6, PAV = 0xcfccc4, ROAD = 0x6f747a;
  f.box(1.9, 0.004, 0.62, 0, -0.008, -0.02, PAV); for (let k = 1; k < 5; k++) f.box(1.9, 0.005, 0.003, 0, -0.008, -0.33 + k * 0.125, dk(PAV, 0.9)); f.box(1.06, 0.005, 0.64, 0.42, -0.008, 0.61, ROAD); f.box(0.95, 0.004, 0.66, -0.47, -0.008, 0.62, 0x8fc06a);
  // le rez-de-chaussée : la salle de commandement ouverte derrière ses vitres, le mur d'écrans, le hall
  const x0 = -0.92, zb = -0.9, zf = -0.42;
  f.shell('bt', 1.12, 0.26, 0.03, -0.36, 0, zb + 0.015, W); f.shell('bt', 0.03, 0.26, 0.48, x0 + 0.015, 0, -0.66, W); f.box(1.12, 0.012, 0.48, -0.36, 0, -0.66, 0x9aa4b0); f.shell('b', 0.02, 0.26, 0.48, -0.2, 0, -0.66, W);
  f.plate(0.69, 0.24, 0.006, -0.56, 0.012, zb + 0.034, 0xcfe0ec, true); screen(f, -0.56, 0.09, zb + 0.04, 0.24, 0.13, 0x4ac8f0, 2); for (const [x, y, k, c] of [[-0.78, 0.16, 1, 0x6ae0a0], [-0.78, 0.09, 4, 0xf0b04a], [-0.34, 0.16, 6, 0x4a9aff], [-0.34, 0.09, 3, 0xf06a6a]]) screen(f, x, y, zb + 0.04, 0.13, 0.062, c, k); f.shell('bfdrl', 0.6, 0.004, 0.02, -0.56, 0.255, -0.6, 0xe8f4ff, true);
  for (const [z, n] of [[-0.72, 2], [-0.57, 3]]) for (let k = 0; k < n; k++) { const x = -0.56 + (k - (n - 1) / 2) * 0.19; f.box(0.13, 0.008, 0.05, x, 0.07, z, WHITE); f.box(0.008, 0.06, 0.04, x, 0.012, z, STEEL); f.shell('b', 0.05, 0.032, 0.005, x, 0.085, z - 0.01, 0x1e2430); if (n === 2 ? k : k !== 1) sitter(K, f, x, z + 0.065, PI, k % 2 ? NAVY : 0x4a78b8, { y: 0.06, table: true, legs: DNAVY }); }
  f.box(1.12, 0.012, 0.012, -0.36, 0.012, zf, STEEL); for (let k = 0; k < 6; k++) f.shell('tb', 0.012, 0.25, 0.012, x0 + 0.02 + k * 0.139, 0.012, zf, STEEL);
  // le hall : la porte vitrée, le guichet, l'auvent bleu
  f.plate(0.36, 0.24, 0.006, 0.0, 0.012, -0.6, 0xffe8c0, true); f.box(0.24, 0.09, 0.05, 0.02, 0.012, -0.53, B); person(f, 0.04, -0.57, 0, NAVY, { y: 0.03, hat: 'none', legs: DNAVY }); for (const x of [-0.18, -0.07, 0.07, 0.18]) f.shell('tb', 0.01, 0.25, 0.01, x, 0.012, zf, STEEL); f.box(0.34, 0.018, 0.2, 0, 0.225, -0.26, B); for (const s of [-1, 1]) f.cyl(0.007, 0.007, 0.225, 5, s * 0.15, 0, -0.18, STEEL); f.box(0.3, 0.012, 0.14, 0, -0.002, -0.32, 0xb8b4ac);
  // l'étage en surplomb : bandeau de fenêtres, liseré bleu, damier, l'enseigne
  f.box(1.18, 0.29, 0.62, -0.35, 0.26, -0.61, W); f.box(1.19, 0.05, 0.63, -0.35, 0.5, -0.61, B); f.box(1.21, 0.014, 0.65, -0.35, 0.55, -0.61, 0xd8d6d0);
  for (let k = 0; k < 9; k++) { const x = -0.875 + k * 0.131; f.plate(0.118, 0.1, 0.006, x, 0.35, -0.298, (k * 5) % 7 > 2 ? 0xffe2b0 : GLASS, true); f.plate(0.012, 0.1, 0.014, x + 0.0655, 0.35, -0.297, STEEL); } for (let k = 0; k < 18; k++) f.shell('rltbd', 0.033, 0.018, 0.005, -0.914 + k * 0.0665, 0.29 + (k % 2) * 0.018, -0.297, B);
  for (let k = 0; k < 7; k++) { f.shell('rltbf', 0.12, 0.1, 0.006, -0.83 + k * 0.16, 0.35, -0.922, k % 3 ? GLASS : 0xffe2b0, true); if (k % 2) f.shell('rltbf', 0.1, 0.08, 0.006, -0.83 + k * 0.16, 0.1, -0.902, GLASS, true); } for (let k = 0; k < 4; k++) f.sub(-0.942, -0.61, -PI / 2).plate(0.12, 0.1, 0.006, -0.22 + k * 0.147, 0.35, 0.002, k % 2 ? 0xffe2b0 : GLASS, true);
  neonWord(f, 'POLICE', -0.5, 0.585, -0.32, 1.35, 0x6ab4ff, 0x6ab4ff); f.box(0.74, 0.012, 0.012, -0.5, 0.57, -0.322, STEEL);
  // l'hélistation du toit : l'hélicoptère, ses pales qui tournent, l'agent aux bâtons lumineux
  const hx = -0.07, hz = -0.65, hy = 0.6;
  f.cyl(0.25, 0.22, 0.036, 18, hx, 0.564, hz, 0x5a626c); f.add(new THREE.RingGeometry(0.2, 0.22, 18).rotateX(-PI / 2), hx, hy + 0.002, hz, 0xf2c23a); for (const s of [-1, 1]) mark(f, hx + s * 0.05, hz + 0.1, 0.018, 0.1, WHITE, hy + 0.002); mark(f, hx, hz + 0.1, 0.09, 0.018, WHITE, hy + 0.002); for (let k = 0; k < 6; k++) { const a = k * 1.047; f.box(0.014, 0.01, 0.014, hx + Math.sin(a) * 0.235, hy, hz + Math.cos(a) * 0.235, 0x7affb0, 'neon'); }
  { const g = f.sub(hx - 0.02, hz - 0.03, -0.35), y = hy + 0.035; g.ball(0.075, 0.05, y + 0.06, 0, B, false, 1.35, 0.85, 0.85, 1); g.add(new THREE.SphereGeometry(0.066, 7, 5, 0, PI).rotateY(PI / 2).scale(1.05, 0.8, 1), 0.105, y + 0.07, 0, 0xa8d4ec, true); g.box(0.2, 0.024, 0.024, -0.13, y + 0.07, 0, WHITE); g.box(0.1, 0.02, 0.1, 0.0, y + 0.05, 0, WHITE); g.box(0.03, 0.09, 0.008, -0.235, y + 0.06, 0, B); g.box(0.03, 0.006, 0.09, -0.21, y + 0.085, 0, WHITE); g.add(new THREE.CircleGeometry(0.036, 7), -0.24, y + 0.12, 0.008, 0xc8d0d8); g.box(0.06, 0.03, 0.05, 0.0, y + 0.115, 0, dk(B, 0.8)); g.cyl(0.008, 0.008, 0.03, 5, 0.01, y + 0.14, 0, IRON); g.box(0.012, 0.012, 0.012, -0.03, y + 0.145, 0, 0xff4a3a, 'neon');
    for (const s of [-1, 1]) { g.box(0.17, 0.007, 0.007, 0.03, y - 0.034, s * 0.05, IRON); for (const x of [-0.02, 0.08]) g.tube([x, y - 0.03, s * 0.05], [x, y + 0.02, s * 0.035], 0.004, IRON, false, 3); }
    const piv = g.w(0.01, y + 0.172, 0), r = g.on(K.turn(piv, [0, 1, 0], 5), piv); r.box(0.44, 0.005, 0.022, 0.01, y + 0.17, 0, 0x2a2e36); r.box(0.022, 0.005, 0.44, 0.01, y + 0.17, 0, 0x2a2e36); r.box(0.03, 0.014, 0.03, 0.01, y + 0.165, 0, IRON); for (const s of [-1, 1]) { r.box(0.03, 0.006, 0.023, 0.01 + s * 0.205, y + 0.17, 0, 0xf2c23a); r.box(0.023, 0.006, 0.03, 0.01, y + 0.17, s * 0.205, 0xf2c23a); } }
  { const px = 0.2, pz = -0.5, d = (q: Parts) => { const g = f.on(q, [0, 0, 0]); person(g, px, pz, -1.7, 0xf2c23a, { y: 0.564, arms: 'up', hat: 'helmet', hatColor: WHITE, legs: DNAVY }); const h = g.sub(px, pz, -1.7); for (const s of [-1, 1]) h.box(0.008, 0.05, 0.008, s * 0.037, 0.77, 0, 0xff7a3a); }; if (K.fan) K.fan(d, f.w(px, 0.564, pz), [0, 0, 1], 0.12, 0.9, 0, 0); else d(p); }
  f.box(0.13, 0.05, 0.1, -0.78, 0.564, -0.78, STEEL); f.cyl(0.036, 0.036, 0.01, 7, -0.78, 0.614, -0.78, 0x5a626c); f.box(0.2, 0.012, 0.12, -0.52, 0.575, -0.76, 0x2a3f6a, false, 0, 0);
  // la tour de contrôle : fût bleu, vigie vitrée, parabole, mât d'antennes
  const cx = 0.38, cz = -0.68;
  f.box(0.24, 0.86, 0.26, cx, 0, cz, W); f.plate(0.09, 0.78, 0.008, cx, 0.03, cz + 0.13, B); for (let k = 0; k < 5; k++) f.plate(0.05, 0.07, 0.006, cx, 0.1 + k * 0.145, cz + 0.137, k % 2 ? GLASS : 0xffe2b0, true); for (let k = 0; k < 4; k++) f.sub(cx + 0.12, cz, PI / 2).plate(0.12, 0.05, 0.005, 0, 0.12 + k * 0.18, 0.002, k % 3 ? 0xffe2b0 : GLASS, true);
  f.cyl(0.2, 0.15, 0.05, 12, cx, 0.86, cz, W); f.wall(0.21, 0.19, 0.12, 12, cx, 0.91, cz, 0xbfe4f4, true); for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI; f.shell('tb', 0.008, 0.12, 0.008, cx + Math.sin(a) * 0.203, 0.91, cz + Math.cos(a) * 0.203, STEEL, false, 0, a); } f.cyl(0.23, 0.23, 0.03, 12, cx, 1.03, cz, B); f.cyl(0.12, 0.2, 0.03, 12, cx, 1.06, cz, W);
  f.cyl(0.007, 0.012, 0.26, 5, cx + 0.05, 1.08, cz - 0.05, STEEL); for (let k = 0; k < 3; k++) f.box(0.07 - k * 0.016, 0.006, 0.006, cx + 0.05, 1.15 + k * 0.06, cz - 0.05, STEEL); f.box(0.016, 0.016, 0.016, cx + 0.05, 1.335, cz - 0.05, 0xff4a3a, 'neon'); f.add(new THREE.CylinderGeometry(0.06, 0.015, 0.026, 10).rotateX(0.9), cx - 0.08, 1.13, cz + 0.03, WHITE); f.cyl(0.006, 0.006, 0.06, 4, cx - 0.08, 1.08, cz + 0.01, STEEL);
  // la station de lavage : le portique, la brosse qui tourne, la voiture pleine de mousse, l'agent à l'éponge
  { const wx = 0.76, wz = -0.5; f.box(0.3, 0.006, 0.6, wx, -0.006, wz, 0xa8b4bc); for (const s of [-1, 1]) { f.box(0.03, 0.27, 0.1, wx + s * 0.13, 0, wz, B); f.box(0.032, 0.02, 0.102, wx + s * 0.13, 0.2, wz, WHITE); } f.box(0.3, 0.05, 0.12, wx, 0.27, wz, WHITE); f.plate(0.2, 0.02, 0.004, wx, 0.285, wz + 0.061, 0x6ae0f0, 'neon'); patrolCar(f, wx, wz + 0.03, 0, B, true);
    const y = 0.2, piv = f.w(wx, y, wz + 0.01), g = f.on(K.turn(piv, [1, 0, 0], 3.2), piv); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 5).rotateZ(PI / 2), wx, y, wz + 0.01, STEEL); for (let k = 0; k < 7; k++) g.add(new THREE.BoxGeometry(0.21, 0.085, 0.007), wx, y, wz + 0.01, k % 2 ? 0xf05a6a : 0x4a9aff, false, 0, (k * PI) / 7);
    person(f, wx - 0.15, wz + 0.25, 1.4, 0x4a78b8, { arms: 'front', legs: DNAVY }); f.box(0.03, 0.02, 0.02, wx - 0.08, 0.115, wz + 0.26, 0xf2c23a); f.cyl(0.03, 0.024, 0.045, 8, wx - 0.17, 0, wz + 0.36, 0xd84a3e); for (const [x, z, r] of [[wx - 0.09, wz + 0.33, 0.02], [wx + 0.04, wz + 0.28, 0.026], [wx + 0.1, wz + 0.24, 0.018]]) f.ball(r, x, 0.004, z, WHITE, false, 1.3, 0.5, 1.2); }
  // le parc : deux voitures, le suspect qu'on mène au poste
  for (let k = 0; k < 4; k++) mark(f, 0.03 + k * 0.2, 0.46, 0.01, 0.32, WHITE, -0.001); patrolCar(f, 0.13, 0.46, 0, B); patrolCar(f, 0.33, 0.45, 0, B); f.shell('b', 0.006, 0.05, 0.08, 0.01, 0.04, 0.46, B, false, 0, -0.9);
  burglar(f, -0.05, 0.2, PI, 0x2e2e36, { arms: 'down' }); agent(f, -0.13, 0.21, PI, { modern: true }); agent(f, 0.03, 0.21, PI, { modern: true }); f.box(0.04, 0.012, 0.012, -0.05, 0.07, 0.224, STEEL);
  // le radar au bord de la route, la moto
  agent(f, 0.02, 0.88, 1.25, { modern: true, arms: 'front' }); { const g = f.sub(0.02, 0.88, 1.25); g.box(0.026, 0.026, 0.05, 0, 0.125, 0.085, 0x2a2a30); g.plate(0.018, 0.018, 0.003, 0, 0.129, 0.111, 0xff5a4a, 'neon'); g.box(0.02, 0.03, 0.012, 0, 0.1, 0.075, 0x2a2a30); }
  { const g = f.sub(-0.16, 0.9, 0.2); for (const s of [-0.062, 0.062]) g.add(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 9).rotateX(PI / 2), s, 0.032, 0, 0x26262a); g.box(0.11, 0.036, 0.03, 0, 0.036, 0, WHITE); g.box(0.05, 0.016, 0.034, -0.02, 0.072, 0, 0x26262a); g.box(0.04, 0.03, 0.034, 0.03, 0.068, 0, B); g.box(0.008, 0.04, 0.05, 0.056, 0.09, 0, 0x8ac0dc, false, 0.4); g.box(0.012, 0.014, 0.012, -0.062, 0.085, 0, BLUE, 'neon'); }
  // la camionnette à beignets et ses deux habitués
  { const g = f.sub(0.76, 0.64, -0.5), PK = 0xf28aa8; g.shell('b', 0.34, 0.16, 0.16, 0, 0.04, 0, WHITE); g.box(0.345, 0.045, 0.165, 0, 0.05, 0, PK); g.box(0.36, 0.012, 0.18, 0, 0.2, 0, PK); g.plate(0.2, 0.07, 0.004, -0.02, 0.115, 0.081, 0xffe2a0, true); g.box(0.22, 0.008, 0.05, -0.02, 0.108, 0.1, WHITE); for (let k = 0; k < 5; k++) g.add(slab(0.044, 0.006, 0.07, true), -0.108 + k * 0.044, 0.198, 0.112, k % 2 ? WHITE : PK, false, 0, 0.35); g.plate(0.05, 0.05, 0.004, 0.13, 0.12, 0.081, 0x6a8aa0); for (const x of [-0.11, 0.11]) g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.17, 9).rotateX(PI / 2), x, 0.036, 0, 0x26262a);
    person(g, -0.03, 0.02, 0, PK, { y: 0.045, hat: 'cap', hatColor: WHITE, arms: 'down' }); g.add(new THREE.TorusGeometry(0.065, 0.03, 5, 10), 0.0, 0.31, 0, 0xd8a060); g.add(new THREE.TorusGeometry(0.065, 0.025, 5, 10), 0.0, 0.31, 0.014, PK); for (let k = 0; k < 7; k++) { const a = k * 0.9; g.plate(0.014, 0.006, 0.006, Math.cos(a) * 0.066, 0.308 + Math.sin(a) * 0.066, 0.036, [WHITE, 0x6ac8f0, 0xf2e04a][k % 3], false, a * 2); }
    agent(g, -0.08, 0.24, PI + 0.4, { modern: true, arms: 'one' }); agent(g, 0.06, 0.25, PI - 0.5, { modern: true, arms: 'front' }); g.add(new THREE.TorusGeometry(0.014, 0.007, 4, 8), -0.043, 0.215, 0.24, PK); g.cyl(0.009, 0.007, 0.026, 6, 0.045, 0.12, 0.185, WHITE); }
  // le terrain des chiens : la haie, le cerceau, le tunnel ; le chien qui saute, l'homme au gros costume et son chien accroché à la manche
  for (const [x, z, w, d] of [[-0.47, 0.3, 0.95, 0.02], [-0.47, 0.94, 0.95, 0.02], [-0.94, 0.62, 0.02, 0.64]]) f.box(w, 0.05, d, x, 0, z, 0x5a9a4a); for (const x of [-0.7, -0.5]) f.box(0.012, 0.13, 0.012, x, 0, 0.45, WHITE); for (const y of [0.04, 0.08]) for (let k = 0; k < 4; k++) f.box(0.048, 0.01, 0.01, -0.672 + k * 0.048, y, 0.45, k % 2 ? 0xd84a3e : WHITE);
  { const x = -0.6, z = 0.45, d = (q: Parts) => hound(f.on(q, [0, 0, 0]), x, z, -PI / 2, 0x4a3a2c, 0.1); if (K.fan) K.fan(d, f.w(x, 0.1, z), [1, 0, 0], 0.28, 0.6, 0, 0.05); else d(p); } person(f, -0.42, 0.42, -PI / 2, NAVY, { arms: 'one', hat: 'cap', hatColor: DNAVY, legs: 0x4a4a40 });
  f.box(0.012, 0.1, 0.012, -0.83, 0, 0.45, STEEL); f.add(new THREE.TorusGeometry(0.06, 0.009, 5, 12), -0.83, 0.16, 0.45, 0xf2c23a); { const g = f.sub(-0.76, 0.8, 0.15); for (let k = 0; k < 4; k++) g.add(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 6, 1, true, 0, PI).rotateZ(PI / 2), -0.075 + k * 0.05, 0.0, 0, k % 2 ? 0xf2c23a : 0x3a7ac8); }
  { const g = f.sub(-0.36, 0.74, -0.5), PAD = 0xb89a64; for (const s of [-1, 1]) g.box(0.036, 0.075, 0.04, s * 0.024, 0, 0, PAD); g.box(0.092, 0.085, 0.066, 0, 0.07, 0, PAD); g.box(0.034, 0.034, 0.034, 0, 0.155, 0, SKIN[0]); g.box(0.038, 0.016, 0.038, 0, 0.18, 0, 0x3a3a40); g.box(0.09, 0.04, 0.04, 0.085, 0.112, 0, dk(PAD, 0.92), false, 0.1); g.box(0.04, 0.07, 0.04, -0.062, 0.07, 0, PAD); const d = (q: Parts) => hound(g.on(q, [0, 0, 0]), 0.2, 0, PI, 0x7a4a2c, 0.055); if (K.fan) K.fan(d, g.w(0.135, 0.115, 0), [Math.sin(-0.5), 0, Math.cos(-0.5)], 0.22, 1.6, 0.8, 0); else d(p); }
  // le mât, les bacs, les bornes, les lampadaires
  f.cyl(0.006, 0.008, 0.62, 5, 0.23, 0, -0.2, STEEL); f.box(0.12, 0.075, 0.004, 0.292, 0.53, -0.2, TEAM_FLAG); for (const x of [-0.72, -0.42]) { f.box(0.2, 0.05, 0.07, x, 0, -0.26, W); flowers(f, x, 0.062, -0.26, 2, 0.16, 71 + Math.round(x * 10)); f.box(0.18, 0.02, 0.05, x, 0.045, -0.26, 0x5a9a4a); }
  for (const [x, z] of [[-0.02, 0.62], [0.94, 0.26]]) { f.cyl(0.006, 0.009, 0.38, 5, x, 0, z, STEEL); f.box(0.09, 0.01, 0.03, x + (x > 0.5 ? -0.03 : 0.03), 0.38, z, STEEL); f.shell('rlfdt', 0.07, 0.006, 0.024, x + (x > 0.5 ? -0.035 : 0.035), 0.374, z, LIT, true); f.box(0.06, 0.012, 0.024, x + (x > 0.5 ? -0.035 : 0.035), 0.368, z, LIT, true); } tree(f, -0.87, 0.14, 0.95);
  if (K.far) far4(K.far(), B);
}
function far4(q: Parts, B: number) {
  const f = new Lean(q), W = 0xeceae6;
  f.box(1.9, 0.004, 0.62, 0, -0.008, -0.02, 0xcfccc4); f.box(1.06, 0.005, 0.64, 0.42, -0.008, 0.61, 0x6f747a); f.box(0.95, 0.004, 0.66, -0.47, -0.008, 0.62, 0x8fc06a);
  f.box(1.12, 0.26, 0.2, -0.36, 0, -0.8, 0x2a3448); f.plate(0.6, 0.13, 0.004, -0.56, 0.09, -0.697, 0x4ac8f0, 'neon'); f.plate(0.36, 0.24, 0.006, 0, 0.012, -0.6, 0xffe8c0, true); for (const x of [-0.91, -0.2, 0.19]) f.box(0.02, 0.26, 0.48, x, 0, -0.66, W); f.box(0.34, 0.018, 0.2, 0, 0.225, -0.26, B);
  f.box(1.18, 0.29, 0.62, -0.35, 0.26, -0.61, W); f.box(1.2, 0.055, 0.64, -0.35, 0.5, -0.61, B); f.plate(1.14, 0.1, 0.006, -0.35, 0.35, -0.298, 0xffe2b0, true); f.box(1.14, 0.1, 0.006, -0.35, 0.35, -0.922, GLASS, true); f.box(0.72, 0.1, 0.01, -0.5, 0.585, -0.32, 0x6ab4ff, 'neon');
  f.cyl(0.25, 0.22, 0.036, 10, -0.07, 0.564, -0.65, 0x5a626c); { const g = f.sub(-0.09, -0.68, -0.35); g.box(0.2, 0.1, 0.12, 0.06, 0.64, 0, B); g.box(0.2, 0.026, 0.026, -0.13, 0.7, 0, WHITE); g.box(0.03, 0.09, 0.01, -0.235, 0.69, 0, B); }
  f.box(0.24, 0.86, 0.26, 0.38, 0, -0.68, W); f.plate(0.09, 0.78, 0.008, 0.38, 0.03, -0.55, B); f.wall(0.21, 0.15, 0.17, 8, 0.38, 0.86, -0.68, 0xbfe4f4, true); f.cyl(0.16, 0.23, 0.06, 8, 0.38, 1.03, -0.68, B); f.box(0.014, 0.26, 0.014, 0.43, 1.08, -0.73, STEEL);
  f.box(0.3, 0.05, 0.12, 0.76, 0.27, -0.5, WHITE); for (const s of [-1, 1]) f.box(0.03, 0.27, 0.1, 0.76 + s * 0.13, 0, -0.5, B); for (const [x, z] of [[0.76, -0.47], [0.13, 0.46], [0.33, 0.45]]) { f.box(0.15, 0.06, 0.3, x, 0.03, z, WHITE); f.box(0.154, 0.03, 0.15, x, 0.042, z, B); f.box(0.13, 0.05, 0.15, x, 0.09, z - 0.02, 0x3a5068); f.box(0.1, 0.014, 0.024, x, 0.14, z - 0.02, BLUE, 'neon'); }
  { const g = f.sub(0.76, 0.64, -0.5); g.box(0.34, 0.17, 0.16, 0, 0.02, 0, WHITE); g.box(0.36, 0.03, 0.18, 0, 0.19, 0, 0xf28aa8); g.plate(0.2, 0.07, 0.004, -0.02, 0.11, 0.081, 0xffe2a0, true); g.add(new THREE.TorusGeometry(0.065, 0.028, 4, 8), 0, 0.31, 0, 0xf28aa8); blob(g, -0.08, 0.24, 0.06, NAVY); blob(g, 0.06, 0.25, 0.06, NAVY); }
  for (const [x, z, w, d] of [[-0.47, 0.3, 0.95, 0.02], [-0.47, 0.94, 0.95, 0.02], [-0.94, 0.62, 0.02, 0.64]]) f.box(w, 0.05, d, x, 0, z, 0x5a9a4a); f.box(0.2, 0.09, 0.014, -0.6, 0, 0.45, 0xd84a3e); f.box(0.2, 0.05, 0.1, -0.76, 0, 0.8, 0xf2c23a);
  for (const [x, z, c] of [[-0.42, 0.42, NAVY], [-0.36, 0.74, 0xb89a64], [-0.05, 0.2, 0xe8e4da], [-0.13, 0.21, NAVY], [0.03, 0.21, NAVY], [0.02, 0.88, NAVY], [0.6, -0.25, 0x4a78b8]]) blob(f, x, z, 0.06, c); f.box(0.03, 0.15, 0.03, -0.87, 0, 0.14, C.darkwood); f.ball(0.11, -0.87, 0.22, 0.14, LEAF); f.box(0.012, 0.62, 0.012, 0.23, 0, -0.2, STEEL);
}

// ---------- Âge futuriste : la centrale de sécurité ----------

/** Moto volante, l'avant vers +x local, son pilote si `rider` */
function hoverBike(f: Lean, x: number, y: number, z: number, ry: number, neon: number, rider = false) {
  const g = f.sub(x, z, ry); g.box(0.15, 0.028, 0.034, 0, y + 0.012, 0, WHITE); g.box(0.05, 0.022, 0.04, 0.055, y + 0.034, 0, 0x2e3a58); g.box(0.05, 0.012, 0.03, -0.025, y + 0.04, 0, 0x26262a); g.box(0.12, 0.005, 0.044, 0, y + 0.004, 0, neon, 'neon'); g.box(0.012, 0.012, 0.016, 0.078, y + 0.02, 0, 0xfff4d8, 'neon'); g.box(0.008, 0.026, 0.05, 0.035, y + 0.054, 0, 0x8ac0dc, false, 0.5);
  if (rider) { g.box(0.036, 0.07, 0.05, -0.02, y + 0.05, 0, NAVY, false, -0.15); g.ball(0.022, -0.006, y + 0.142, 0, WHITE); g.box(0.012, 0.012, 0.03, 0.012, y + 0.136, 0, neon); }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0x4aa8ff, 0x7a8aff, 0x5af0d8][v], RED = 0xff4a5a, HULL = 0xe8ecf2, DARK = 0x2a3044, DECK = 0x7a8498;
  f.cyl(0.97, 0.97, 0.006, 6, 0, -0.006, 0, DECK); f.add(new THREE.RingGeometry(0.925, 0.945, 6, 1).rotateX(-PI / 2).rotateY(PI / 6 + PI / 3), 0, 0.002, 0, NEON, 'neon'); for (let k = 0; k < 3; k++) f.box(1.6, 0.003, 0.006, 0, -0.001, 0, dk(DECK, 0.86), false, 0, (k * PI) / 3);
  // les deux lames courbes qui portent l'œil
  const ex = 0, ez = -0.42, EY = 1.72, bend = (t: number): [number, number] => [0.36 + Math.sin(t * PI * 0.86) * 0.17 - t * 0.12, t * 1.82];
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
    const [r0, y0] = bend(k / 9), [r1, y1] = bend((k + 1) / 9), a = Math.atan2(r1 - r0, y1 - y0), L = Math.hypot(r1 - r0, y1 - y0) + 0.012, w = 0.3 - k * 0.022;
    f.add(new THREE.BoxGeometry(0.07 - k * 0.003, L, w), ex + s * (r0 + r1) / 2, (y0 + y1) / 2, ez, k % 4 === 3 ? DARK : HULL, false, -s * a); f.add(slab(0.012, L, 0.006), ex + s * ((r0 + r1) / 2), (y0 + y1) / 2, ez + w / 2 + 0.003, NEON, 'neon', -s * a);
    if (k % 2 === 0 && k < 7) for (const d of [-1, 1]) f.add(new THREE.BoxGeometry(0.006, 0.05, w * 0.6), ex + s * ((r0 + r1) / 2 + d * 0.037), (y0 + y1) / 2, ez, 0xffe2b0, true, -s * a);
  }
  for (const s of [-1, 1]) { f.add(new THREE.ConeGeometry(0.03, 0.22, 4).scale(1, 1, 2), ex + s * 0.27, 1.92, ez, HULL, false, s * 0.32); f.box(0.014, 0.014, 0.014, ex + s * 0.235, 2.03, ez, RED, 'neon'); f.tube([ex + s * 0.31, EY, ez], [ex + s * 0.2, EY, ez], 0.026, DARK, false, 7); }
  // l'œil : il regarde lentement à gauche, puis à droite ; son iris de lumière, ses paupières
  { const piv = f.w(ex, EY, ez), g = f.on((K.swing ?? K.sway)(piv, [0, 1, 0], 0.62, 0.09), piv), z = ez;
    g.ball(0.215, ex, EY, z, HULL, false, 1, 1, 1, 2); g.add(new THREE.CylinderGeometry(0.135, 0.15, 0.03, 16).rotateX(PI / 2), ex, EY, z + 0.168, DARK); g.add(new THREE.RingGeometry(0.075, 0.125, 16), ex, EY, z + 0.186, NEON, 'neon'); g.add(new THREE.CircleGeometry(0.072, 12), ex, EY, z + 0.187, 0x10141e); g.add(new THREE.CircleGeometry(0.03, 10), ex, EY, z + 0.19, RED, 'neon'); for (const [a, l] of [[-0.6, 1.1], [2.5, 1.1]]) g.add(new THREE.RingGeometry(0.132, 0.144, 6, 1, a, l), ex, EY, z + 0.188, RED, 'neon');
    g.add(new THREE.TorusGeometry(0.217, 0.007, 3, 20).rotateX(PI / 2), ex, EY + 0.0, z, DARK); g.box(0.04, 0.03, 0.09, ex, EY + 0.205, z, DARK); }
  f.add(new THREE.TorusGeometry(0.285, 0.008, 3, 24).rotateX(PI / 2 - 0.3), ex, EY, ez, NEON, 'neon');
  // la rotonde de commandement au pied : bandeau vitré, toit-terrasse, la maquette lumineuse du village et ses trois opérateurs
  f.cyl(0.42, 0.44, 0.05, 16, ex, 0, ez, DARK); f.wall(0.4, 0.4, 0.15, 16, ex, 0.05, ez, 0xffe8c0, true); for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * PI; f.shell('tb', 0.014, 0.15, 0.014, ex + Math.sin(a) * 0.402, 0.05, ez + Math.cos(a) * 0.402, HULL, false, 0, a); } f.cyl(0.44, 0.43, 0.05, 16, ex, 0.2, ez, HULL); f.wall(0.445, 0.445, 0.012, 16, ex, 0.21, ez, NEON, 'neon');
  { const g = f.sub(ex, ez + 0.41), sx = 0; g.box(0.2, 0.2, 0.05, sx, 0, 0, HULL); g.plate(0.12, 0.17, 0.006, sx, 0, 0.026, DARK); g.plate(0.006, 0.17, 0.008, sx, 0, 0.027, NEON, 'neon'); g.box(0.26, 0.012, 0.12, sx, -0.004, 0.07, HULL); g.box(0.22, 0.012, 0.012, sx, 0.2, 0.03, NEON, 'neon'); }
  f.cyl(0.19, 0.16, 0.04, 14, ex, 0.25, ez, DARK); f.wall(0.194, 0.194, 0.008, 14, ex, 0.28, ez, NEON, 'neon'); for (let k = 0; k < 17; k++) { const i = k % 5, j = Math.floor(k / 5), x = ex - 0.1 + i * 0.05, z = ez - 0.08 + j * 0.052, h = 0.02 + H(k, 51) * 0.05 + (k === 7 ? 0.07 : 0); f.box(0.026, h, 0.026, x, 0.292, z, k === 11 ? RED : k % 3 ? NEON : 0xbfe4ff, 'neon'); }
  for (const [a, c] of [[0.9, NAVY], [-0.8, NAVY], [2.9, 0xe8ecf2]]) person(f, ex + Math.sin(a) * 0.27, ez + Math.cos(a) * 0.27, a + PI, c, { y: 0.25, arms: a > 2 ? 'one' : 'front', hat: 'cap', hatColor: DNAVY, legs: DNAVY });
  { const g = f.sub(-0.5, 0.0, 0.42); neonWord(g, 'POLICE', 0, 0.3, 0, 1.15, NEON, NEON); for (const s of [-1, 1]) g.box(0.012, 0.3, 0.012, s * 0.28, 0, 0, DARK); g.box(0.62, 0.01, 0.02, 0, 0.285, 0, DARK); }
  // les perchoirs des motos volantes, à gauche et à droite des lames
  for (const [s, y, a, on] of [[-1, 0.62, 0.35, 1], [1, 0.86, -0.3, 0], [-1, 1.14, -0.15, 0], [1, 0.46, 0.4, 1]]) { const [r] = bend(y / 1.82), x = ex + s * (r + 0.19); f.box(0.2, 0.018, 0.05, ex + s * (r + 0.09), y - 0.022, ez, DARK); f.cyl(0.12, 0.09, 0.024, 10, x, y - 0.02, ez, HULL); f.wall(0.123, 0.123, 0.007, 10, x, y - 0.008, ez, NEON, 'neon'); hoverBike(f, x, y + 0.012, ez, s > 0 ? a : PI + a, NEON, !!on); }
  // les bulles où flottent les voleurs, l'un d'eux la tête en bas ; le robot gardien
  ([[0.5, 0.26, 0, 0x2e2e36], [0.72, 0.08, 1, 0x8a2a3a], [0.79, -0.2, 2, 0x3a5a3a]] as number[][]).forEach(([x, z, k, c]) => {
    f.cyl(0.085, 0.1, 0.03, 12, x, 0, z, DARK); f.wall(0.095, 0.095, 0.008, 12, x, 0.02, z, RED, 'neon'); f.cyl(0.085, 0.075, 0.024, 12, x, 0.33, z, HULL); f.wall(0.087, 0.087, 0.007, 12, x, 0.332, z, RED, 'neon'); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; f.tube([x + Math.sin(a) * 0.082, 0.03, z + Math.cos(a) * 0.082], [x + Math.sin(a) * 0.082, 0.33, z + Math.cos(a) * 0.082], 0.0022, 0xff9aa4, 'neon', 3); }
    f.shell('b', 0.012, 0.36, 0.03, x + 0.0, 0, z - 0.1, DARK);
    const d = (q: Parts) => { const h = f.on(q, [0, 0, 0]); if (k !== 1) burglar(h, x, z, 0.5 + k * 0.4, c, { y: 0.08, arms: k ? 'up' : 'down' }); else { const u = new Parts(), w = new Lean(u, 0, 0, 0, 1, 0); burglar(w, 0, 0, 0.6, c, { arms: 'up' }); for (const g of u.body) { g.rotateZ(PI); g.translate(f.X(x, z), 0.012 + 0.285, f.Z(x, z)); q.body.push(g); } } }; if (K.fan) K.fan(d, f.w(x, 0.18, z), [0, 0, 1], 0.14, 0.22, k * 2, 0.022); else d(p);
  });
  { const g = f.sub(0.56, 0.02, 0.4); g.cyl(0.03, 0.042, 0.05, 8, 0, 0, 0, DARK); g.box(0.07, 0.08, 0.05, 0, 0.055, 0, HULL); g.ball(0.034, 0, 0.162, 0, HULL); g.box(0.05, 0.012, 0.012, 0, 0.158, 0.028, RED, 'neon'); for (const s of [-1, 1]) g.box(0.016, 0.07, 0.02, s * 0.046, 0.06, 0, DARK); g.plate(0.03, 0.02, 0.004, 0, 0.1, 0.026, NEON, 'neon'); }
  // l'intercepteur sur son aire, devant ; les pilotes qui montent
  { const g = f.sub(0.34, 0.66, -0.45), y = 0.05; g.cyl(0.24, 0.25, 0.016, 14, 0, -0.004, 0, 0x4a5268); g.add(new THREE.RingGeometry(0.205, 0.22, 14).rotateX(-PI / 2), 0, 0.014, 0, NEON, 'neon'); g.box(0.15, 0.05, 0.26, 0, y, -0.02, 0x2c4a8a); g.add(new THREE.CylinderGeometry(0.02, 0.106, 0.12, 4, 1).rotateY(PI / 4).rotateX(PI / 2).scale(1, 0.34, 1), 0, y + 0.025, 0.168, HULL); g.box(0.11, 0.04, 0.12, 0, y + 0.05, -0.01, 0x8ac0dc); g.box(0.116, 0.008, 0.1, 0, y + 0.09, -0.02, HULL); g.box(0.09, 0.014, 0.024, 0, y + 0.098, -0.03, BLUE, 'neon'); for (const s of [-1, 1]) { g.box(0.09, 0.014, 0.13, s * 0.115, y + 0.015, -0.05, HULL, false, s * 0.15); g.box(0.012, 0.075, 0.07, s * 0.15, y + 0.02, -0.09, 0x2c4a8a); g.box(0.034, 0.006, 0.2, s * 0.05, y - 0.012, -0.01, NEON, 'neon'); g.add(new THREE.CylinderGeometry(0.024, 0.02, 0.05, 8).rotateX(PI / 2), s * 0.045, y + 0.025, -0.165, DARK); g.add(new THREE.CircleGeometry(0.017, 8).rotateY(PI), s * 0.045, y + 0.025, -0.192, 0xffb45a, 'neon'); g.shell('rltbf', 0.02, 0.05, 0.004, s * 0.12, y + 0.0, 0.1, HULL); }
    agent(g, -0.2, 0.08, PI / 2, { modern: true, arms: 'one' }); }
  // la patrouille aux chiens-robots, la dame et son chat perché sur le mât, les drones qui tournent autour de l'œil
  for (const [x, z, r] of [[-0.18, 0.44, 0.5], [-0.42, 0.62, 0.9]]) { const g = f.sub(x, z, r); g.box(0.08, 0.03, 0.032, 0, 0.042, 0, HULL); g.box(0.03, 0.03, 0.03, 0.052, 0.062, 0, DARK); g.box(0.004, 0.01, 0.022, 0.068, 0.072, 0, NEON, 'neon'); g.box(0.05, 0.004, 0.034, 0, 0.056, 0, NEON, 'neon'); for (const s of [-1, 1]) for (const u of [-0.03, 0.03]) { g.box(0.008, 0.028, 0.008, u, 0.02, s * 0.018, DARK, false, 0.5); g.box(0.008, 0.026, 0.008, u, 0, s * 0.018, DARK, false, -0.4); } } agent(f, -0.3, 0.42, 0.6, { modern: true, arms: 'one' });
  { const x = -0.64, z = 0.5; f.cyl(0.007, 0.01, 0.46, 5, x, 0, z, HULL); f.box(0.12, 0.012, 0.03, x + 0.04, 0.46, z, HULL); f.box(0.09, 0.006, 0.024, x + 0.05, 0.454, z, NEON, 'neon'); f.box(0.044, 0.022, 0.02, x + 0.05, 0.472, z, 0xe89a4a); f.box(0.02, 0.02, 0.018, x + 0.078, 0.488, z, 0xe89a4a); for (const s of [-1, 1]) f.box(0.005, 0.008, 0.005, x + 0.08, 0.507, z + s * 0.006, 0xe89a4a); f.box(0.006, 0.034, 0.006, x + 0.028, 0.48, z, 0xe89a4a, false, 0.4); person(f, x + 0.02, z + 0.13, PI, 0xc85aa8, { arms: 'up', hair: 0xe8e4dc, legs: 0xc85aa8 }); f.box(0.07, 0.05, 0.05, x + 0.02, 0.03, z + 0.13, 0xc85aa8); }
  { const piv = f.w(ex, 1.38, ez), g = f.on(K.turn(piv, [0, 1, 0], 0.4), piv); for (let k = 0; k < 3; k++) { const a = k * 2.094, x = ex + Math.sin(a) * 0.45, z = ez + Math.cos(a) * 0.45, y = 1.34 + k * 0.05, h = g.sub(x, z, a + PI / 2); h.box(0.05, 0.02, 0.05, 0, y, 0, HULL); h.box(0.02, 0.012, 0.02, 0, y - 0.01, 0.012, k % 2 ? RED : BLUE, 'neon'); for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) h.cyl(0.02, 0.02, 0.004, 7, u * 0.036, y + 0.02, w * 0.036, 0x4a5268); } }
  for (const [x, z] of [[-0.74, 0.18], [0.1, 0.88], [0.86, 0.3]]) { f.cyl(0.05, 0.04, 0.05, 6, x, 0, z, HULL); f.ball(0.055, x, 0.09, z, 0x4a9a7a, false, 1, 0.9, 1); f.wall(0.051, 0.051, 0.006, 6, x, 0.036, z, NEON, 'neon'); }
  if (K.far) far5(K.far(), NEON, bend);
}
function far5(q: Parts, NEON: number, bend: (t: number) => [number, number]) {
  const f = new Lean(q), ez = -0.42, HULL = 0xe8ecf2, DARK = 0x2a3044, RED = 0xff4a5a;
  f.cyl(0.97, 0.97, 0.006, 6, 0, -0.006, 0, 0x7a8498);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const [r0, y0] = bend(k / 4), [r1, y1] = bend((k + 1) / 4), a = Math.atan2(r1 - r0, y1 - y0), L = Math.hypot(r1 - r0, y1 - y0) + 0.02, w = 0.29 - k * 0.05; f.add(new THREE.BoxGeometry(0.066, L, w), s * (r0 + r1) / 2, (y0 + y1) / 2, ez, HULL, false, -s * a); f.add(slab(0.016, L, 0.006), s * (r0 + r1) / 2, (y0 + y1) / 2, ez + w / 2 + 0.003, NEON, 'neon', -s * a); }
  for (const s of [-1, 1]) f.box(0.05, 0.2, 0.07, s * 0.27, 1.82, ez, HULL, false, s * 0.32);
  f.cyl(0.42, 0.44, 0.05, 10, 0, 0, ez, DARK); f.wall(0.4, 0.4, 0.15, 10, 0, 0.05, ez, 0xffe8c0, true); f.cyl(0.44, 0.43, 0.05, 10, 0, 0.2, ez, HULL); f.box(0.24, 0.05, 0.2, 0, 0.29, ez, NEON, 'neon'); f.box(0.2, 0.2, 0.05, 0, 0, 0, HULL); f.sub(-0.5, 0, 0.42).box(0.6, 0.09, 0.012, 0, 0.3, 0, NEON, 'neon');
  for (const [s, y] of [[-1, 0.62], [1, 0.86], [-1, 1.14], [1, 0.46]]) { const [r] = bend(y / 1.82); f.box(0.3, 0.024, 0.16, s * (r + 0.15), y - 0.02, ez, HULL); f.box(0.15, 0.06, 0.05, s * (r + 0.19), y + 0.01, ez, NAVY); }
  for (const [x, z] of [[0.5, 0.26], [0.72, 0.08], [0.79, -0.2]]) { f.box(0.16, 0.03, 0.16, x, 0, z, DARK); f.box(0.15, 0.024, 0.15, x, 0.33, z, RED, 'neon'); }
  { const g = f.sub(0.34, 0.66, -0.45); g.cyl(0.24, 0.25, 0.016, 8, 0, -0.004, 0, 0x4a5268); g.box(0.15, 0.06, 0.36, 0, 0.05, 0.02, 0x2c4a8a); g.box(0.3, 0.02, 0.12, 0, 0.07, -0.06, HULL); g.box(0.11, 0.05, 0.12, 0, 0.1, -0.01, 0x8ac0dc); }
  for (const [x, z, c] of [[-0.3, 0.42, NAVY], [-0.62, 0.63, 0xc85aa8], [0.56, 0.02, HULL]]) blob(f, x, z, 0.06, c); f.box(0.014, 0.46, 0.014, -0.64, 0, 0.5, HULL); for (const [x, z] of [[-0.18, 0.44], [-0.42, 0.62]]) f.box(0.08, 0.07, 0.04, x, 0, z, HULL);
}

/** La police, de l'âge 2 à l'âge 5 (l'Antiquité : `guardPostModel`) */
export function policeModel(p: Parts, age: number, K: ModelKit, v: number) {
  [age2, age3, age4, age5][Math.max(2, Math.min(5, age)) - 2](p, K, v % 3);
}
