import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, IRON, ROPE, H, dk, slab, lantern, blob, flowers, neonWord } from './maquette';
import { folk, type FolkO } from './barber';
import { ground, tufts, tilted, water } from './stable';
import { still, boulder } from './health';
import { flames, limb, sign } from './fire';
import { discWater, fallWater, sheetWater, splashWater, waterTint } from './buildingWater';

/**
 * Le puits (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 7, 24 déc. 2026), âges 0 à 5, de -0,5 à 0,5, façade
 * vers +z. Partout on vient chercher de l'eau, et ce n'est pas l'eau qui occupe le monde. Un village compte des dizaines de
 * puits : plafond de 3 000 triangles de près, 250 de loin, une seule pièce qui bouge, pas de fumée.
 * - Préhistoire, la source et sa bascule : le petit a chargé le contrepoids d'une trop grosse pierre et monté dessus, le père
 *   pend à la corde au-dessus de la mare.
 * - Antiquité, la vérité au fond du puits : le philosophe y est descendu la tête la première, ses disciples tiennent la corde.
 * - Moyen Âge, le prince grenouille : la princesse se penche, les autres grenouilles font la queue, chacune sa couronne.
 * - Âge industriel, l'arroseur arrosé : la pompe de fonte, le tuyau, le garnement et l'opérateur qui tourne la manivelle.
 * - Époque moderne, le robinet magique : il flotte au-dessus du bassin, un plombier cherche d'où vient l'eau.
 * - Âge futuriste, le filet à nuages : un filet à papillons géant, son nuage qui pleut dans le bassin, un autre tenu en laisse.
 */
const WATER = 0x3f88a8, POOL = 0x4fa2c2, JET = 0xd8f2ff, GOLD = 0xf0c040, WHITE = 0xf4f2ee, STEEL = 0xb8bec6;

// ---------- Petites pièces ----------

/** Repère posé en (x, y, z), tourné et agrandi */
export const at = (f: Lean, x: number, y: number, z: number, ry = 0, k = 1) => new Lean(f.p, f.X(x, z), f.Z(x, z), f.ry + ry, f.k * k, f.base + y * f.k);
/** Paroi ronde vue du dedans (l'intérieur d'une margelle, d'une vasque) */
export function inside(f: Lean, rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, c: number) {
  f.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, true).translate(0, h / 2, 0).scale(-1, 1, 1), x, y, z, c);
}
/** Nappe d'eau ronde et calme */
export function pool(f: Lean, x: number, y: number, z: number, r: number, seg = 10, c = WATER) { f.p.water(discWater(r * f.k, seg, 0.03), f.X(x, z), f.base + y * f.k, f.Z(x, z), c, f.ry); }
/** Filet d'eau de `a` à `b`, en cloche de `up` : ce qui sort d'un bec, d'un tuyau */
export function jet(f: Lean, a: V3, b: V3, up: number, r = 0.006, foam = 0, n = 5) {
  const A = new THREE.Vector3(...f.w(...a)), B = new THREE.Vector3(...f.w(...b)).sub(A), top = Math.max(0, B.y) + up * f.k;
  const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(B.x * 0.5, top * 2 - B.y * 0.5, B.z * 0.5), B), n, r * f.k, 4);
  g.computeBoundingBox(); f.p.water(fallWater(g, g.boundingBox!.max.y + 0.01, g.boundingBox!.min.y), A.x, A.y, A.z, JET);
  if (foam) f.p.water(splashWater(foam, 7), A.x + B.x, A.y + B.y + 0.004, A.z + B.z, waterTint(POOL, 0.05));
}
/** Rond à plat, tourné vers le ciel ; `r0` : percé */
export function disc(f: Lean, x: number, y: number, z: number, r: number, seg: number, c: number, r0 = 0, glow: boolean | 'neon' = false) {
  f.add((r0 ? new THREE.RingGeometry(r0, r, seg) : new THREE.CircleGeometry(r, seg)).rotateX(-PI / 2), x, y, z, c, glow);
}
/** Margelle ronde de pierres : le mur et ses pierres semées, le dedans sombre, les pierres du bord */
function curb(f: Lean, r: number, w: number, h: number, c: number, seed: number, n = 12, stones = 22) {
  f.wall(r, r * 1.05, h, n, 0, 0, 0, c); inside(f, r - w, r - w, h, n, 0, 0, 0, dk(c, 0.62));
  for (let k = 0; k < stones; k++) { const a = (k / stones) * PI * 2 + H(k, seed) * 0.2, y = 0.03 + (k % 3) * ((h - 0.03) / 3); f.add(slab(0.05 + H(k, seed + 1) * 0.02, 0.03, 0.008), Math.sin(a) * r * 1.02, y + 0.008, Math.cos(a) * r * 1.02, dk(c, 0.8 + H(k, seed + 2) * 0.34), false, 0, 0, a); }
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * PI * 2; f.shell('b', (PI * 2 * r) / n * 0.99, 0.026, w + 0.024, Math.sin(a) * (r - w / 2 + 0.004), h, Math.cos(a) * (r - w / 2 + 0.004), dk(c, 1.02 + (H(k, seed + 3) - 0.5) * 0.16), false, 0, a); }
}
/** Dalles en couronne, de rayon `r`, `n` pierres de `w` × `d`, quelques-unes manquantes */
export function ring(f: Lean, r: number, n: number, w: number, d: number, c: number, seed: number, miss = 0.12, y = 0.003) {
  for (let k = 0; k < n; k++) { if (H(k, seed) < miss) continue; const a = ((k + 0.5) / n) * PI * 2; f.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), Math.sin(a) * r, y, Math.cos(a) * r, dk(c, 0.88 + H(k, seed + 1) * 0.2), false, 0, 0, a); }
}
/** Personnage penché en avant de `tilt`, au pied en (x, y, z), tourné vers (dx, dz) ; `extra` : ce qu'il porte */
function stoop(K: ModelKit, f: Lean, x: number, y: number, z: number, dx: number, dz: number, tilt: number, body: number, o: FolkO = {}, extra?: (g: Lean) => void) {
  tilted(f, x, y, z, Math.atan2(-dz, dx), -tilt, (g) => { const q = folk(still(K), g, 0, 0, PI / 2, body, o); extra?.(q); });
}
/** Couronne à cinq pointes */
function crown(f: Lean, x: number, y: number, z: number, r: number, c = GOLD) {
  f.wall(r * 1.12, r, r * 0.8, 5, x, y, z, c);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; f.add(new THREE.ConeGeometry(r * 0.42, r * 1.1, 3, 1, true), x + Math.sin(a) * r * 0.9, y + r * 1.2, z + Math.cos(a) * r * 0.9, c); }
}
/** Grenouille assise, tournée vers +z local, sa couronne si elle se croit prince */
function frog(f0: Lean, x: number, y: number, z: number, ry: number, k: number, c = 0x6cb03c, king = true) {
  const f = at(f0, x, y, z, ry, k);
  f.add(new THREE.OctahedronGeometry(0.03).scale(0.95, 0.75, 1.1).rotateX(-0.35), 0, 0.022, 0, c); f.shell('b', 0.036, 0.02, 0.028, 0, 0.032, 0.014, dk(c, 1.12)); f.plate(0.034, 0.004, 0.003, 0, 0.038, 0.028, 0x3a5a24);
  for (const s of [-1, 1]) { f.shell('bd', 0.013, 0.013, 0.012, s * 0.012, 0.05, 0.016, 0xf6f2d8); f.plate(0.006, 0.007, 0.002, s * 0.012, 0.053, 0.0225, 0x20241c); f.add(new THREE.OctahedronGeometry(0.018).scale(0.6, 0.7, 1.2), s * 0.028, 0.012, -0.002, dk(c, 0.86)); }
  if (king) crown(f, 0, 0.058, 0.006, 0.013);
}

// ---------- Préhistoire : la source et sa bascule ----------

/** Petit mammouth qui boit, tourné vers +z local */
export function calf(f0: Lean, x: number, z: number, ry: number, c = 0x94684a) {
  const f = f0.sub(x, z, ry, 1.18), d = dk(c, 0.72);
  f.ball(0.054, 0, 0.08, -0.012, c, false, 1, 0.95, 1.2); f.ball(0.042, 0, 0.124, 0.064, dk(c, 1.16)); f.ball(0.026, 0, 0.165, 0.052, d); f.ball(0.024, 0, 0.13, -0.026, d, false, 1.3, 0.8, 1.6);
  for (const s of [-1, 1]) { for (const u of [-0.046, 0.026]) f.shell('tb', 0.03, 0.05, 0.03, s * 0.026, 0, u, d); f.add(new THREE.CircleGeometry(0.028, 5).rotateY(s * 0.5), s * 0.05, 0.12, 0.07, d); f.add(new THREE.CircleGeometry(0.028, 5).rotateY(PI + s * 0.5), s * 0.05, 0.12, 0.068, d); f.plate(0.009, 0.01, 0.004, s * 0.018, 0.128, 0.098, 0x20160e); f.tube([s * 0.022, 0.1, 0.094], [s * 0.034, 0.078, 0.126], 0.0065, 0xfaf2dc, false, 4); f.tube([s * 0.034, 0.078, 0.126], [s * 0.022, 0.094, 0.158], 0.005, 0xfaf2dc, false, 4); }
  f.tube([0, 0.112, 0.092], [0, 0.066, 0.13], 0.0145, c, false, 5); f.tube([0, 0.068, 0.128], [0, 0.02, 0.17], 0.011, d, false, 5);
}
function age0(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), HIDE = [0xb07a4c, 0x8f5f42, 0xc89058][v], ST = [0xa8a296, 0xb4a48e, 0x98a09c][v], BARK = 0x7a5c40, EARTH = 0xa88c66, SK = 0xd8a882;
  // (de la terre piétinée par taches, plus humide près de l'eau : jamais un disque plat)
  for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.1, r = 0.27 + H(k, 226) * 0.05; ground(f, -0.02 + Math.sin(a) * r, 0.01 + Math.cos(a) * r, 0.1 + H(k, 227) * 0.035, 0.09 + H(k, 228) * 0.035, dk(EARTH, 0.8 + H(k, 229) * 0.24), 221 + k, 0.0005 * k, 9, 2); }
  // la mare et ses pierres, la source qui tombe du rocher
  pool(f, -0.06, 0.018, 0.04, 0.2, 11, POOL);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2 + 0.2, r = 0.208 + H(k, 223) * 0.02; if (k === 10 || k === 5) continue; boulder(f, -0.06 + Math.sin(a) * r, 0.016, 0.04 + Math.cos(a) * r, 0.034 + H(k, 224) * 0.02, dk(ST, 0.86 + H(k, 225) * 0.26)); }
  for (const [x, y, z, r, k] of [[-0.2, 0.06, -0.24, 0.1, 0.9], [-0.05, 0.05, -0.27, 0.095, 1], [-0.15, 0.17, -0.27, 0.085, 1.08], [-0.05, 0.14, -0.31, 0.06, 0.95], [-0.27, 0.03, -0.12, 0.06, 1.04]]) boulder(f, x, y, z, r, dk(ST, k), 0.9);
  f.p.water(sheetWater(0.05, 0.2, 0.05), f.X(-0.12, -0.185), f.base + 0.02, f.Z(-0.12, -0.185), JET, 0.1); f.p.water(splashWater(0.055, 8), f.X(-0.115, -0.13), f.base + 0.022, f.Z(-0.115, -0.13), waterTint(POOL, 0.06)); f.ball(0.03, -0.2, 0.245, -0.26, LEAF, false, 1.4, 0.6, 1); f.ball(0.022, -0.05, 0.2, -0.3, dk(LEAF, 1.15), false, 1.3, 0.7, 1);
  // la bascule : la fourche, la perche ; le père pendu à la corde de l'outre, le petit à cheval sur la pierre
  for (const s of [-1, 1]) limb(f, [0.19, 0, s * 0.1], [0.19, 0.385, -s * 0.02], 0.016, 0.01, BARK, 5); f.add(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6), 0.19, 0.335, 0, ROPE);
  { const piv = f.w(0.19, 0.36, 0), g = f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.13, 0.35), piv), Y = (x: number) => 0.36 - (x - 0.19) * 0.5;
    limb(g, [0.43, Y(0.43), 0], [-0.12, Y(-0.12), 0], 0.017, 0.009, C.wood, 6); g.tube([-0.1, Y(-0.1), 0], [-0.1, 0.3, 0], 0.005, ROPE, false, 3);
    folk(still(K), g, -0.1, 0, 0.5, HIDE, { y: 0.105, legs: SK, skin: SK, hair: 0x4a2e1c, beard: [0x4a2e1c, 0.034, 0.036], step: 0.03, L: [-0.006, 0.315, 0.002], R: [0.008, 0.34, 0] });
    boulder(g, 0.4, Y(0.4) - 0.05, 0, 0.078, dk(ST, 0.9)); for (const s of [-1, 1]) g.tube([0.37, Y(0.37) + 0.014, s * 0.01], [0.385, Y(0.4) - 0.09, s * 0.062], 0.005, ROPE, false, 3);
    folk(still(K), at(g, 0.36, Y(0.36) - 0.028, 0, -PI / 2, 0.8), 0, 0, 0, dk(HIDE, 1.2), { y: 0.05, sit: true, legs: 0xe8b894, skin: 0xe8b894, hair: 0xb8683a, L: [-0.06, 0.19, 0.02], R: [0.06, 0.2, 0.01] }); }
  // le mammouth qui boit, la mère qui a tout vu, sa calebasse sur la tête
  calf(f, -0.32, 0.27, 2.25); { const g = folk(K, f, 0.24, 0.3, -2.3, HIDE, { skirt: dk(HIDE, 0.85), skin: 0xc89870, hair: 0x2a2018, long: true, L: [-0.045, 0.2, 0.004], R: [0.03, 0.15, 0.06], work: { s: 1, amp: 0.35, freq: 1.3 } }); g.ball(0.032, 0, 0.212, 0, 0xd89a4a, false, 1, 0.85, 1); g.wall(0.012, 0.01, 0.02, 5, 0, 0.234, 0, 0xc0843a); }
  // la grande sœur en apporte une autre
  { const g = at(f, 0.38, 0, -0.14, 0.35, 0.86); folk(K, g, 0, 0, 0, dk(HIDE, 1.1), { step: 0.028, skirt: undefined, legs: 0xe8b894, skin: 0xe8b894, hair: 0x7a3f22, long: true, L: [-0.04, 0.2, 0.004], R: [0.04, 0.2, 0.004] }); boulder(g, 0, 0.235, 0, 0.056, dk(ST, 1.08)); }
  // roseaux et massettes, calebasses, la torche
  for (const [x, z, n] of [[-0.37, 0.02, 5], [0.04, 0.33, 3], [0.08, -0.33, 4]]) for (let k = 0; k < n; k++) { const h = 0.11 + H(k, n) * 0.07, a = x + (k - n / 2) * 0.016, b = z + H(k, n + 4) * 0.03; f.add(new THREE.ConeGeometry(0.008, h, 3, 1, true).translate(0, h / 2, 0), a, 0, b, dk(0x86a850, 0.8 + H(k, 3) * 0.4), false, (k - n / 2) * -0.07); if (k % 2) f.wall(0.007, 0.007, 0.026, 4, a - 0.004, h * 0.9, b, 0x7a4a2a); }
  for (const [x, z, k] of [[0.38, 0.22, 1], [0.34, 0.16, 0.8]]) { f.ball(0.03 * k, x, 0.02, z, 0xd89a4a, false, 1, 0.9, 1); f.wall(0.008, 0.012, 0.03, 5, x, 0.04 * k, z, 0xc0843a); }
  limb(f, [0.24, 0, -0.34], [0.23, 0.27, -0.33], 0.012, 0.016, BARK, 5); flames(f, 0.23, 0.26, -0.33, 0.42, 3, 2);
}
function far0(q: Parts, v: number) {
  const f = new Lean(q), HIDE = [0xb07a4c, 0x8f5f42, 0xc89058][v], ST = [0xa8a296, 0xb4a48e, 0x98a09c][v];
  disc(f, 0, 0.001, 0, 0.42, 9, 0x9a7e5a); f.cup(0.235, 0.25, 0.045, 9, -0.06, 0, 0.04, ST); disc(f, -0.06, 0.047, 0.04, 0.19, 9, POOL);
  f.ball(0.12, -0.15, 0.07, -0.25, ST); f.ball(0.09, -0.12, 0.17, -0.28, dk(ST, 1.1)); f.plate(0.05, 0.2, 0.004, -0.12, 0.03, -0.16, JET); for (const s of [-1, 1]) f.tube([0.19, 0, s * 0.1], [0.19, 0.38, 0], 0.015, 0x7a5c40, false, 3);
  f.ball(0.07, -0.32, 0.08, 0.27, 0x8a6244, false, 1, 1, 1.2); blob(f, 0.24, 0.3, 0, HIDE); f.box(0.03, 0.05, 0.03, 0.23, 0.25, -0.33, 0xffb15c, true); f.tube([0.23, 0, -0.33], [0.23, 0.26, -0.33], 0.014, 0x7a5c40, false, 3); blob(f, 0.38, -0.14, -0.02, dk(HIDE, 1.1));
}

// ---------- Antiquité : la vérité au fond du puits ----------

/** Amphore posée, ses deux anses */
function amphora(f: Lean, x: number, y: number, z: number, k = 1, c: number = C.terracotta) {
  f.wall(0.013 * k, 0.027 * k, 0.026 * k, 6, x, y + 0.04 * k, z, c); f.wall(0.027 * k, 0.009 * k, 0.042 * k, 6, x, y, z, dk(c, 0.92)); f.wall(0.014 * k, 0.01 * k, 0.024 * k, 6, x, y + 0.064 * k, z, dk(c, 1.08));
}
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), MARB = 0xf0e7d6, SAND = 0xd9ccb2, BAND = [0xb8473a, 0x3a6a9a, 0x4a8a6a][v], TILE = [0xc8694a, 0xb8583c, 0xd08058][v], TOGA = 0xf8f4ea, SK = 0xe8b894;
  f.cup(0.43, 0.44, 0.012, 16, 0, 0, 0, SAND); ring(f, 0.365, 15, 0.135, 0.1, dk(SAND, 1.06), 231, 0.05, 0.0145); f.cup(0.265, 0.275, 0.042, 14, 0, 0, 0, dk(MARB, 0.95));
  // la margelle de marbre : sa frise peinte, ses guirlandes, son bord mouluré
  const R = 0.19; f.wall(R, R * 1.03, 0.14, 14, 0, 0.042, 0, MARB); inside(f, 0.152, 0.152, 0.15, 14, 0, 0.042, 0, dk(MARB, 0.6)); f.wall(R + 0.006, R + 0.007, 0.034, 14, 0, 0.1, 0, BAND);
  for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * PI * 2, r = (R + 0.0085) * 0.975; f.sub(0, 0, a).add(new THREE.PlaneGeometry(0.02, 0.016), 0, 0.117, r + 0.001, k % 2 ? GOLD : MARB); }
  f.wall(R + 0.018, R + 0.012, 0.026, 14, 0, 0.172, 0, dk(MARB, 1.02)); disc(f, 0, 0.198, 0, R + 0.018, 14, dk(MARB, 1.04), 0.152); pool(f, 0, 0.135, 0, 0.152, 12);
  // les deux colonnes, la poutre où le mot est peint, le fronton et sa chouette
  for (const s of [-1, 1]) { f.box(0.074, 0.02, 0.074, s * 0.25, 0.012, 0, dk(MARB, 0.94)); f.wall(0.021, 0.028, 0.4, 8, s * 0.25, 0.032, 0, MARB); f.wall(0.034, 0.02, 0.018, 8, s * 0.25, 0.43, 0, MARB); f.box(0.076, 0.014, 0.076, s * 0.25, 0.446, 0, MARB); f.wall(0.0275, 0.029, 0.03, 8, s * 0.25, 0.07, 0, BAND); }
  f.box(0.6, 0.058, 0.076, 0, 0.46, 0, MARB); for (const b of [0, PI]) neonLine(f.sub(0, 0, b), 'VERITAS', 0.468, 0.0385, 0.5, BAND);
  f.box(0.64, 0.014, 0.1, 0, 0.518, 0, dk(MARB, 1.03)); f.sub(0, 0, PI / 2).gable(0.076, 0.1, 0.6, 0, 0.532, 0, BAND);
  { const a = Math.atan2(0.1, 0.3), L = 0.345; for (const s of [-1, 1]) { f.add(new THREE.BoxGeometry(L, 0.016, 0.13), s * 0.158, 0.59, 0, TILE, false, -s * a); for (let k = 0; k < 5; k++) f.add(new THREE.BoxGeometry(0.012, 0.01, 0.134), s * (0.03 + k * 0.066), 0.644 - (0.03 + k * 0.066) * (1 / 3) + 0.006, 0, dk(TILE, 0.82), false, -s * a); f.ball(0.018, s * 0.312, 0.55, 0, GOLD); } }
  { const g = at(f, 0, 0.645, 0, 0.35); g.ball(0.032, 0, 0.032, 0, 0xc8a878, false, 0.9, 1.1, 0.8); g.shell('b', 0.05, 0.034, 0.036, 0, 0.052, 0.002, 0xb8946a); for (const s of [-1, 1]) { g.plate(0.018, 0.018, 0.003, s * 0.0125, 0.06, 0.021, 0xf8f0d8); g.plate(0.008, 0.009, 0.003, s * 0.0125, 0.064, 0.023, 0x20180e); g.add(new THREE.ConeGeometry(0.007, 0.018, 3), s * 0.019, 0.094, 0, 0xb8946a); } g.add(new THREE.ConeGeometry(0.005, 0.012, 3).rotateX(PI / 2), 0, 0.06, 0.026, 0xe0903a); }
  // la poulie, sa corde et le seau posé au bord
  f.add(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 8).rotateX(PI / 2), 0, 0.435, 0, C.wood); f.tube([0.02, 0.43, 0], [0.09, 0.25, -0.14], 0.004, ROPE, false, 3); f.cyl(0.032, 0.025, 0.045, 7, 0.09, 0.2, -0.145, C.wood); f.wall(0.033, 0.032, 0.008, 7, 0.09, 0.225, -0.145, 0xb8863a);
  // le philosophe, la tête en bas : la toge a glissé, le caleçon à pois, les jambes qui battent l'air
  const A = 0.42; { const g = f.sub(Math.sin(A) * 0.172, Math.cos(A) * 0.172, A);
    g.shell('b', 0.12, 0.022, 0.085, 0, 0.196, -0.014, TOGA); g.shell('b', 0.09, 0.03, 0.05, 0.012, 0.208, -0.03, dk(TOGA, 0.94)); g.shell('b', 0.09, 0.012, 0.074, 0, 0.217, -0.002, ROPE);
    g.shell('b', 0.086, 0.08, 0.066, 0, 0.226, 0, 0xf8eef0); for (const [a, b] of [[-0.027, 0.238], [0.0, 0.258], [0.027, 0.238], [-0.027, 0.278], [0.027, 0.28]]) for (const d of [0, PI]) g.add(new THREE.PlaneGeometry(0.0145, 0.0145).rotateZ(0.78).rotateY(d), a, b + 0.008, d ? -0.0345 : 0.0345, 0xd8483a);
    for (const s of [-1, 1]) { const draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]); h.tube([s * 0.022, 0.3, 0], [s * 0.05, 0.362, 0.034], 0.0165, SK, false, 5); h.tube([s * 0.05, 0.36, 0.034], [s * 0.062, 0.432, 0.012], 0.0135, SK, false, 5); h.box(0.026, 0.014, 0.056, s * 0.063, 0.43, 0.022, 0x8a5a34); }; if (K.fan) K.fan(draw, g.w(s * 0.022, 0.3, 0), [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.4, 1.25, s > 0 ? 0 : PI); else draw(p); } }
  // la corde de sûreté et le disciple arc-bouté ; celui qui note tout sur sa tablette ; la matrone qui attend son tour
  f.tube([Math.sin(A) * 0.2, 0.216, Math.cos(A) * 0.2], [Math.sin(A) * 0.31, 0.13, Math.cos(A) * 0.31], 0.004, ROPE, false, 3);
  stoop(K, f, Math.sin(A) * 0.345, 0.014, Math.cos(A) * 0.345, -Math.sin(A), -Math.cos(A), -0.34, 0xd8b070, { step: 0.03, legs: SK, skin: SK, hair: 0x5a3a24, L: [-0.016, 0.118, 0.066], R: [0.016, 0.128, 0.06] }, (g) => { g.wall(0.032, 0.036, 0.026, 6, 0, 0.056, 0, 0xd8b070); });
  { const a = -0.72, g = folk(K, f, Math.sin(a) * 0.275, Math.cos(a) * 0.275, a, TOGA, { y: 0.054, sit: true, skirt: TOGA, skin: 0xc89870, hair: 0x2a2018, L: [-0.018, 0.09, 0.052], R: [0.02, 0.112, 0.05], work: { s: 1, amp: 0.14, freq: 2.2, tool: (h) => h.tube([0.02, 0.112, 0.05], [0.012, 0.092, 0.062], 0.0022, 0x5a3a20, false, 3) } }); g.add(new THREE.BoxGeometry(0.05, 0.006, 0.038).rotateX(0.3), 0, 0.09, 0.062, 0xb8843a); g.wall(0.0285, 0.0285, 0.006, 6, 0, 0.172, 0, 0x6a9a48); }
  { const g = folk(K, f, 0.37, 0.1, -1.75, BAND, { y: 0.012, skirt: dk(BAND, 0.86), skin: 0xf0c8a4, hair: 0x3a2418, long: true, L: [-0.05, 0.1, -0.006], R: [0.036, 0.222, 0.004] }); amphora(g, 0, 0.196, 0, 0.95); }
  // les amphores qui attendent aussi, le trépied à feu, l'olivier en pot
  amphora(f, -0.36, 0.014, 0.12, 1.2); amphora(f, -0.375, 0.014, 0.05, 1.1, dk(C.terracotta, 0.88)); amphora(f, -0.36, 0.014, -0.02, 1.25);
  { const g = f.sub(0.3, -0.26); for (let k = 0; k < 3; k++) g.tube([Math.sin(k * 2.1) * 0.03, 0.01, Math.cos(k * 2.1) * 0.03], [Math.sin(k * 2.1) * 0.02, 0.13, Math.cos(k * 2.1) * 0.02], 0.004, 0x8a6a34, false, 3); g.cyl(0.036, 0.018, 0.022, 7, 0, 0.125, 0, 0xb8863a); flames(g, 0, 0.145, 0, 0.4, 3, 1); }
  { const g = f.sub(-0.25, -0.28); g.cup(0.044, 0.034, 0.06, 7, 0, 0.01, 0, TILE); limb(g, [0, 0.06, 0], [0.012, 0.16, 0], 0.01, 0.007, 0x7a6a50, 4); g.ball(0.056, 0.012, 0.2, 0, 0x8a9f68, false, 1, 0.9, 1); g.ball(0.038, -0.03, 0.17, 0.02, 0x9ab076); }
}
/** Mot peint, centré, réduit à ses faces vues */
export function neonLine(f: Lean, word: string, y: number, z: number, s: number, c: number) { neonWord(sign(f), word, 0, y, z, s, c, c, false); }
function far1(q: Parts, v: number) {
  const f = new Lean(q), MARB = 0xf0e7d6, BAND = [0xb8473a, 0x3a6a9a, 0x4a8a6a][v], TILE = [0xc8694a, 0xb8583c, 0xd08058][v];
  disc(f, 0, 0.012, 0, 0.43, 10, 0xd9ccb2); f.cup(0.21, 0.27, 0.198, 9, 0, 0, 0, MARB); disc(f, 0, 0.2, 0, 0.15, 9, WATER); for (const s of [-1, 1]) f.wall(0.024, 0.03, 0.44, 5, s * 0.25, 0.02, 0, MARB);
  f.box(0.62, 0.072, 0.08, 0, 0.46, 0, MARB); f.sub(0, 0, PI / 2).gable(0.076, 0.1, 0.6, 0, 0.532, 0, BAND); for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.345, 0.018, 0.13), s * 0.158, 0.59, 0, TILE, false, -s * 0.32); f.box(0.05, 0.08, 0.04, 0, 0.645, 0, 0xb8946a);
  f.box(0.08, 0.14, 0.06, 0.07, 0.2, 0.157, 0xf4d8dc); blob(f, 0.14, 0.32, 0, 0xd8b070); blob(f, 0.37, 0.1, 0, BAND); f.box(0.08, 0.1, 0.2, -0.365, 0, 0.05, C.terracotta); f.box(0.04, 0.06, 0.04, 0.3, 0.14, -0.26, 0xffb15c, true);
}

// ---------- Moyen Âge : le prince grenouille ----------

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ST = 0xb9b0a0, OAK = 0x6e4f38, ROOF = [0x6f7d94, 0x9a5a42, 0x5f7f78][v], GOWN = [0xe07a9a, 0x8a6ac8, 0x4a9ab8][v];
  ground(f, 0, 0, 0.44, 0.44, 0xb5a184, 211, 0, 14, 2); ring(f, 0.27, 11, 0.13, 0.085, 0xc6bdab, 212); ring(f, 0.375, 15, 0.135, 0.09, 0xbab09c, 213, 0.2);
  f.cup(0.235, 0.25, 0.028, 12, 0, 0, 0, dk(ST, 0.86)); curb(f, 0.2, 0.042, 0.145, ST, 214); pool(f, 0, 0.1, 0, 0.162, 12);
  // les deux montants, le toit pointu à trois étages d'ardoises, le treuil et sa manivelle
  for (const s of [-1, 1]) { f.shell('tb', 0.036, 0.45, 0.042, s * 0.225, 0.02, 0, OAK); f.add(new THREE.BoxGeometry(0.018, 0.13, 0.02), s * 0.18, 0.405, 0, OAK, false, s * 0.75); f.shell('b', 0.05, 0.02, 0.056, s * 0.225, 0.17, 0, dk(OAK, 0.85)); }
  f.box(0.5, 0.034, 0.036, 0, 0.44, 0, dk(OAK, 1.12)); for (const s of [-1, 1]) f.box(0.03, 0.026, 0.4, s * 0.2, 0.448, 0, OAK);
  for (const [r0, r1, h, y, c] of [[0.19, 0.292, 0.1, 0.455, 0.84], [0.095, 0.208, 0.14, 0.54, 1], [0.008, 0.112, 0.17, 0.662, 1.12]]) f.wall(r0, r1, h, 8, 0, y, 0, dk(ROOF, c));
  for (let k = 0; k < 24; k++) {
    // quelques ardoises plus claires ou plus sombres, à plat sur leur pan
    const t = k % 3, i = Math.floor(H(k, 215) * 8), a = ((i + 0.5) / 8) * PI * 2, u = 0.2 + H(k, 216) * 0.6, [r0, r1, h, y] = [[0.19, 0.292, 0.1, 0.455], [0.095, 0.208, 0.14, 0.54], [0.008, 0.112, 0.17, 0.662]][t], r = (r1 + (r0 - r1) * u) * 0.924, s = (H(k, 217) - 0.5) * r * 0.45, tilt = Math.atan2(h, (r1 - r0) * 0.924);
    f.sub(0, 0, a).add(new THREE.PlaneGeometry(0.036, 0.034).rotateX(-PI / 2).translate(0, 0.0025, 0).rotateX(tilt), s, y + h * u, r, dk(ROOF, [0.84, 1, 1.12][t] * (k % 2 ? 0.84 : 1.18)));
  }
  f.ball(0.016, 0, 0.84, 0, GOLD);
  f.tube([-0.255, 0.345, 0], [0.3, 0.345, 0], 0.017, C.wood, false, 6); f.add(new THREE.CylinderGeometry(0.026, 0.026, 0.09, 7).rotateZ(PI / 2), 0, 0.345, 0, ROPE); f.tube([0.3, 0.345, 0], [0.3, 0.285, 0.012], 0.008, IRON, false, 4); f.tube([0.295, 0.285, 0.012], [0.345, 0.285, 0.012], 0.009, C.wood, false, 5);
  // le seau qui remonte, plein d'autres candidats
  { const piv = f.w(0, 0.345, 0), b = at(f.on(K.sway(piv, [0, 0, 1], 0.09, 0.5), piv), 0, 0, 0); b.tube([0, 0.255, 0], [0, 0.345, 0], 0.005, ROPE, false, 3); for (const s of [-1, 1]) b.tube([s * 0.036, 0.215, 0], [0, 0.262, 0], 0.003, IRON, false, 3); b.cyl(0.042, 0.032, 0.06, 8, 0, 0.16, 0, C.wood); b.wall(0.043, 0.041, 0.009, 8, 0, 0.196, 0, IRON); b.wall(0.037, 0.036, 0.008, 8, 0, 0.17, 0, IRON); frog(b, 0.004, 0.212, 0.006, 0.4, 0.8); }
  // la princesse qui se penche, le prince grenouille sur la margelle et sa balle d'or
  const A = -0.62, px = Math.sin(A), pz = Math.cos(A);
  frog(f, px * 0.182, 0.17, pz * 0.182, A, 1.35); f.ball(0.02, Math.sin(A + 0.42) * 0.182, 0.188, Math.cos(A + 0.42) * 0.182, GOLD, false, 1, 1, 1, 1);
  stoop(K, f, px * 0.335, 0.004, pz * 0.335, -px, -pz, 0.42, GOWN, { skirt: GOWN, long: true, hair: 0xe0b050, skin: 0xf0c8a4, L: [-0.028, 0.105, 0.062], R: [0.028, 0.105, 0.062] }, (g) => { g.add(new THREE.ConeGeometry(0.024, 0.1, 6, 1, true).rotateX(-0.5), 0, 0.222, -0.026, dk(GOWN, 1.25)); for (const b of [0, PI]) g.add(new THREE.PlaneGeometry(0.026, 0.1).rotateY(b).rotateX(0.2), 0, 0.216, -0.06, 0xf8f0f4); });
  // la servante à la manivelle, sur sa pierre
  f.box(0.09, 0.045, 0.09, 0.335, 0, 0.09, dk(ST, 0.9)); folk(K, f, 0.335, 0.085, PI, 0x7a8a6a, { y: 0.045, skirt: 0x6a4a3a, apron: 0xf0e8d8, hat: 'cap', hatColor: 0xf0e8d8, L: [-0.03, 0.2, 0.05], R: [0.012, 0.22, 0.062], work: { s: 1, amp: 0.3, freq: 0.8 } });
  // la file des grenouilles, chacune sa couronne
  for (const [x, z, r, k, c] of [[-0.02, 0.31, -2.5, 0.95, 0x7ab844], [0.06, 0.365, -2.0, 0.85, 0x5a9e3a], [0.15, 0.4, -1.75, 0.95, 0x8ab04a], [0.245, 0.4, -1.6, 0.8, 0x6cb03c]]) frog(f, x, 0.003, z, r, k, c);
  lantern(p, f.X(-0.2, 0.19), 0.012 + 0.415, f.Z(-0.2, 0.19));
  // au dos : l'auge et son canard, le seau posé, le lierre du montant
  { const g = f.sub(-0.1, -0.35, 0.28); g.shell('b', 0.2, 0.06, 0.09, 0, 0, 0, dk(ST, 0.95)); water(g, 0, 0.0615, 0, 0.17, 0.062); g.add(new THREE.OctahedronGeometry(0.026).scale(1.3, 0.7, 0.8), 0.03, 0.07, 0, 0xf4f2ee); g.box(0.016, 0.03, 0.016, 0.056, 0.072, 0, 0xf4f2ee); g.box(0.014, 0.006, 0.012, 0.069, 0.088, 0, 0xf0a03a); }
  // le chevalier éconduit, son bouquet fané à la main
  { const g = folk(K, f, -0.355, -0.06, 1.9, 0x9aa2ac, { legs: 0x7a828c, hat: 'helmet', hatColor: 0xb4bcc4, L: [-0.05, 0.075, 0.012], R: [0.03, 0.105, 0.05] }); g.cone(0.007, 0.05, 4, 0, 0.19, -0.008, [0xd8483a, 0xf0c040, 0xd8483a][v]); g.tube([0.03, 0.1, 0.055], [0.034, 0.066, 0.09], 0.004, 0x7a9a4a, false, 3); for (const [a, b, c] of [[0.026, 0.058, 0xb85a6a], [0.044, 0.062, 0xc8a04a]]) g.add(new THREE.OctahedronGeometry(0.013), a, b, 0.096, c); }
  tufts(f, [[0.4, -0.2], [-0.42, -0.2], [0.24, -0.4]]);
}
function far2(q: Parts, v: number) {
  const f = new Lean(q), ST = 0xb9b0a0, ROOF = [0x6f7d94, 0x9a5a42, 0x5f7f78][v], GOWN = [0xe07a9a, 0x8a6ac8, 0x4a9ab8][v];
  f.add(new THREE.CircleGeometry(0.42, 9).rotateX(-PI / 2), 0, 0.002, 0, 0xbcae96); f.cup(0.21, 0.22, 0.17, 8, 0, 0, 0, ST); f.add(new THREE.CircleGeometry(0.16, 8).rotateX(-PI / 2), 0, 0.172, 0, WATER);
  for (const s of [-1, 1]) f.shell('tb', 0.04, 0.45, 0.045, s * 0.225, 0.02, 0, 0x6e4f38); f.wall(0.15, 0.29, 0.13, 8, 0, 0.455, 0, dk(ROOF, 0.9)); f.wall(0, 0.16, 0.26, 8, 0, 0.58, 0, dk(ROOF, 1.08));
  blob(f, -0.2, 0.27, 0, GOWN); blob(f, 0.335, 0.085, 0.04, 0x7a8a6a); f.box(0.024, 0.03, 0.024, -0.2, 0.385, 0.19, 0xffc070, true);
}

// ---------- Âge industriel : l'arroseur arrosé ----------

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), IR = [0x2f5a48, 0x7a2e30, 0x2c4668][v], GILT = 0xd8a848, ST = 0xb4aca0, BLACK = 0x2a2a2e, HOSE = 0x5a6a3a, BRASS = 0xe0b050;
  f.cup(0.435, 0.445, 0.014, 16, 0, 0, 0, dk(ST, 0.86)); ring(f, 0.385, 17, 0.125, 0.075, ST, 241, 0.06, 0.0165); ring(f, 0.295, 13, 0.125, 0.085, dk(ST, 1.06), 242, 0.06, 0.0165); f.cup(0.2, 0.21, 0.034, 8, 0, 0, -0.07, dk(ST, 0.96));
  // la pompe : socle, fût cannelé cerclé de laiton, tête à godrons, et son bec de gaz tout en haut
  const pz = -0.07; f.cup(0.1, 0.115, 0.075, 8, 0, 0, pz, ST); f.wall(0.05, 0.078, 0.05, 8, 0, 0.075, pz, IR); f.wall(0.036, 0.046, 0.34, 8, 0, 0.12, pz, IR);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; f.sub(0, pz, a).plate(0.01, 0.24, 0.004, 0, 0.16, 0.0405, dk(IR, 1.35)); }
  for (const [y, r] of [[0.13, 0.052], [0.41, 0.044]]) f.wall(r, r, 0.016, 8, 0, y, pz, GILT); f.wall(0.058, 0.038, 0.05, 8, 0, 0.45, pz, IR); f.wall(0.062, 0.062, 0.014, 8, 0, 0.498, pz, GILT); f.wall(0.014, 0.06, 0.045, 8, 0, 0.51, pz, IR);
  f.cyl(0.01, 0.012, 0.07, 6, 0, 0.55, pz, IR); f.cyl(0.03, 0.022, 0.012, 6, 0, 0.615, pz, GILT); f.wall(0.047, 0.03, 0.078, 6, 0, 0.627, pz, 0xffe2a0, true); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + PI / 6; f.tube([Math.sin(a) * 0.03, 0.627, pz + Math.cos(a) * 0.03], [Math.sin(a) * 0.047, 0.705, pz + Math.cos(a) * 0.047], 0.003, IR, false, 3); } f.wall(0.012, 0.056, 0.034, 6, 0, 0.704, pz, IR); f.ball(0.013, 0, 0.752, pz, GILT);
  // le bec de droite, qui emplit l'auge de pierre et son seau ; le bec de devant, où le tuyau est vissé
  f.tube([0.03, 0.3, pz], [0.125, 0.3, pz], 0.013, IR, false, 6); f.wall(0.013, 0.016, 0.03, 6, 0.125, 0.268, pz, GILT); f.shell('b', 0.17, 0.085, 0.12, 0.185, 0, pz, dk(ST, 1.04)); for (const s of [-1, 1]) { f.shell('b', 0.17, 0.018, 0.02, 0.185, 0.085, pz + s * 0.05, dk(ST, 1.12)); f.shell('b', 0.02, 0.018, 0.12, 0.185 + s * 0.075, 0.085, pz, dk(ST, 1.12)); } water(f, 0.185, 0.093, pz, 0.13, 0.08); jet(f, [0.125, 0.27, pz], [0.127, 0.095, pz], 0, 0.0075, 0.035, 2);
  f.tube([0, 0.3, pz + 0.03], [0, 0.3, pz + 0.1], 0.013, IR, false, 6); f.ball(0.022, 0, 0.3, pz + 0.045, GILT); f.wall(0.015, 0.013, 0.026, 6, 0, 0.27, pz + 0.1, GILT);
  // le balancier et le costaud au maillot rayé
  { const piv = f.w(-0.03, 0.44, pz), g = f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.2, 0.75), piv); g.tube([0.02, 0.45, pz], [-0.1, 0.425, pz], 0.0095, BLACK, false, 5); g.tube([-0.1, 0.426, pz], [-0.215, 0.275, pz], 0.008, BLACK, false, 5); g.tube([-0.215, 0.275, pz - 0.034], [-0.215, 0.275, pz + 0.034], 0.0105, C.wood, false, 6); }
  { const g = folk(K, f, -0.29, pz, PI / 2, WHITE, { y: 0.014, step: 0.026, legs: 0x3a3a48, hat: 'cap', hatColor: BLACK, beard: [0x3a2418, 0.01, 0.04], L: [-0.02, 0.242, 0.062], R: [0.02, 0.242, 0.062], work: { s: 1, amp: 0.22, freq: 0.75 } }); for (let k = 0; k < 3; k++) g.shell('tb', 0.0565, 0.009, 0.0365, 0, 0.092 + k * 0.022, 0, [0xc8403a, 0x3a5a9a, 0xc8403a][v]); }
  // le tuyau, du bec au jardinier, en passant sous le pied du garnement
  { const path: V3[] = [[0, 0.272, 0.03], [0.012, 0.1, 0.05], [0.03, 0.025, 0.09], [0.12, 0.022, 0.15], [0.2, 0.022, 0.235], [0.16, 0.022, 0.33], [0.03, 0.022, 0.36], [-0.08, 0.022, 0.32], [-0.13, 0.05, 0.27], [-0.155, 0.12, 0.235]]; const c = new THREE.CatmullRomCurve3(path.map((q) => new THREE.Vector3(...q))); f.add(new THREE.TubeGeometry(c, 22, 0.008, 4), 0, 0, 0, HOSE); }
  // le jardinier qui regarde dans la lance : le jet en pleine figure, le chapeau qui danse au bout
  { const ry = 1.9, g = folk(K, f, -0.225, 0.26, ry, 0x5a7ab0, { y: 0.014, legs: 0x5a4a3a, apron: 0x7a9a5a, skin: 0xf0c8a4, beard: [0x8a8a86, 0.02], L: [-0.012, 0.122, 0.066], R: [0.064, 0.21, 0.01], work: { s: 1, amp: 0.5, freq: 2.2, axis: [0, 0, 1] } }); g.tube([-0.004, 0.108, 0.078], [-0.002, 0.148, 0.046], 0.0075, BRASS, false, 5); jet(g, [-0.002, 0.148, 0.046], [0, 0.172, 0.018], 0.0, 0.008, 0, 2); jet(g, [0, 0.176, 0.016], [0, 0.3, 0.004], 0, 0.009, 0, 2); for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.4; jet(g, [0, 0.205 + k * 0.015, 0.012], [Math.sin(a) * 0.075, 0.1 + (k % 2) * 0.04, 0.02 + Math.cos(a) * 0.075], 0.05, 0.0035, 0, 3); }
    g.add(new THREE.CylinderGeometry(0.042, 0.042, 0.005, 9).rotateZ(0.25), 0, 0.306, 0.004, 0xe8c878); g.add(new THREE.CylinderGeometry(0.018, 0.022, 0.026, 7, 1).rotateZ(0.25), -0.004, 0.32, 0.004, 0xe8c878); g.add(new THREE.CylinderGeometry(0.0225, 0.0235, 0.008, 7, 1, true).rotateZ(0.25), -0.001, 0.312, 0.004, 0xb8403a); }
  // le garnement qui vient de lever le pied, plié de rire
  { const g = at(f, 0.225, 0.014, 0.31, -PI / 2 + 0.2, 0.82); folk(K, g, 0, 0, 0, 0xa8683a, { step: 0.034, legs: 0x4a4a58, hair: 0xc8602a, hat: 'cap', hatColor: 0x6a5a48, skin: 0xf0c8a4, L: [-0.018, 0.098, 0.036], R: [0.022, 0.13, 0.062], work: { s: 1, amp: 0.3, freq: 3 } }); }
  // l'opérateur et son cinématographe
  { const g = f.sub(0.345, 0.1, -1.25); for (const [a, b] of [[-0.036, 0.05], [0.036, 0.05], [0, 0.125]]) g.tube([a, 0.014, b], [0, 0.128, 0.082], 0.004, C.wood, false, 3); g.box(0.044, 0.05, 0.05, 0, 0.126, 0.082, 0xa8683a); g.add(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 7).rotateX(PI / 2), 0, 0.152, 0.116, BRASS); g.box(0.034, 0.03, 0.034, 0, 0.176, 0.08, 0x8a5230);
    folk(K, g, 0, 0, 0, 0x3a3a44, { y: 0.014, legs: 0x2c2c34, hat: 'top', hatColor: 0x26262c, beard: [0x2a2420, 0.012, 0.04], L: [-0.03, 0.12, 0.056], R: [0.036, 0.142, 0.07], work: { s: 1, amp: 0.2, freq: 2.4, tool: (h) => h.tube([0.024, 0.15, 0.08], [0.036, 0.142, 0.075], 0.003, BRASS, false, 3) } }); }
  // le massif qu'on arrosait, au dos, et sa petite grille
  f.cup(0.105, 0.11, 0.03, 10, -0.02, 0, -0.32, 0x7a5a40); flowers(f, -0.02, 0.05, -0.32, 5, 0.17, 243); flowers(f, -0.02, 0.05, -0.37, 3, 0.1, 245); f.ball(0.03, -0.02, 0.05, -0.3, LEAF, false, 2, 0.7, 1); for (let k = 0; k < 7; k++) { const a = PI + (k - 3) * 0.42; f.cyl(0.003, 0.003, 0.06, 3, -0.02 + Math.sin(a) * 0.115, 0, -0.32 + Math.cos(a) * 0.115, BLACK); }
}
function far3(q: Parts, v: number) {
  const f = new Lean(q), IR = [0x2f5a48, 0x7a2e30, 0x2c4668][v], ST = 0xb4aca0, pz = -0.07;
  disc(f, 0, 0.013, 0, 0.435, 10, dk(ST, 0.92)); f.cup(0.1, 0.16, 0.06, 7, 0, 0, pz, ST); f.wall(0.045, 0.06, 0.45, 6, 0, 0.06, pz, IR); f.wall(0.016, 0.062, 0.07, 5, 0, 0.51, pz, IR); f.wall(0.016, 0.016, 0.06, 3, 0, 0.57, pz, IR); f.wall(0.047, 0.03, 0.08, 6, 0, 0.625, pz, 0xffe2a0, true); f.wall(0, 0.058, 0.05, 6, 0, 0.704, pz, IR);
  f.box(0.17, 0.1, 0.12, 0.185, 0, pz, ST); f.plate(0.13, 0.002, 0.08, 0.185, 0.1, pz, POOL); blob(f, -0.29, pz, 0, WHITE); blob(f, -0.225, 0.26, 0, 0x5a7ab0); f.wall(0.005, 0.03, 0.1, 3, -0.225, 0.2, 0.26, 0xb8dcea); f.box(0.07, 0.025, 0.07, -0.225, 0.3, 0.26, 0xe8c878); blob(f, 0.225, 0.31, -0.02, 0xa8683a); blob(f, 0.345, 0.1, 0, 0x3a3a44); f.cup(0.105, 0.11, 0.05, 6, -0.02, 0, -0.32, LEAF);
}

// ---------- Époque moderne : le robinet magique ----------

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), CONC = 0xd8d4ca, TILE = [0x3a8ab8, 0x2f9a8a, 0x5a6ac8][v], CHR = 0xd6dee4, CAP = [0xd8403a, 0x3a7ad8, 0xe89a2a][v], BLUE = 0x3a5a9a;
  f.cup(0.45, 0.455, 0.01, 18, 0, 0, 0, dk(CONC, 0.9)); for (let k = 0; k < 18; k += 2) { const a = ((k + 0.5) / 18) * PI * 2; f.sub(0, 0, a).add(new THREE.PlaneGeometry(0.125, 0.09).rotateX(-PI / 2), 0, 0.0115, 0.392, k % 4 ? TILE : dk(TILE, 1.3)); }
  // le bassin rond, sa mosaïque, ses feux sous l'eau
  const R = 0.32; f.wall(R, R * 1.02, 0.075, 18, 0, 0, 0, CONC); inside(f, R - 0.04, R - 0.04, 0.075, 18, 0, 0, 0, TILE); disc(f, 0, 0.075, 0, R, 18, dk(CONC, 1.06), R - 0.04); f.p.water(discWater(R - 0.04, 16), 0, f.base + 0.052, 0, POOL);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + 0.3; disc(f, Math.sin(a) * 0.22, 0.0535, Math.cos(a) * 0.22, 0.018, 6, 0xfff0b8, 0, true); }
  // le robinet qui ne tient à rien : la colonne d'eau, le bec, le corps, la croix et le petit qui en fait un manège
  const g = f.sub(0, 0, -0.42), Y = 0.6; f.p.water(fallWater(new THREE.CylinderGeometry(0.034, 0.05, 0.43, 9, 1, true).translate(0, 0.215, 0), 0.43, 0), 0, f.base + 0.052, 0, JET); f.p.water(splashWater(0.13, 12), 0, f.base + 0.0545, 0, waterTint(POOL, 0.2)); f.p.water(fallWater(new THREE.CylinderGeometry(0.1, 0.055, 0.045, 10, 1, true).translate(0, 0.0225, 0), 0, 0.045), 0, f.base + 0.052, 0, JET); for (let k = 0; k < 7; k++) { const a = k * 0.9; f.p.water(fallWater(new THREE.OctahedronGeometry(0.009), 0.01, -0.01), Math.sin(a) * 0.11, f.base + 0.1 + (k % 3) * 0.02, Math.cos(a) * 0.11, JET); }
  g.wall(0.054, 0.05, 0.026, 10, 0, 0.478, 0, dk(CHR, 0.72)); g.wall(0.05, 0.047, 0.09, 10, 0, 0.504, 0, CHR); g.ball(0.055, 0, Y, 0, dk(CHR, 1.04), false, 1, 1, 1, 1); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 10, 1, true).rotateZ(PI / 2), -0.13, Y, 0, CHR); g.add(new THREE.CylinderGeometry(0.066, 0.066, 0.03, 10).rotateZ(PI / 2), -0.262, Y, 0, dk(CHR, 0.86)); g.add(new THREE.CircleGeometry(0.045, 10).rotateY(-PI / 2), -0.279, Y, 0, 0x2a3038);
  g.cyl(0.05, 0.062, 0.07, 10, -0.13, Y + 0.035, 0, dk(CHR, 0.94)); g.wall(0.02, 0.05, 0.03, 10, -0.13, Y + 0.105, 0, CHR); g.cyl(0.0125, 0.014, 0.05, 6, -0.13, Y + 0.12, 0, dk(CHR, 0.8));
  { const piv = g.w(-0.13, Y + 0.17, 0), h = g.on(K.turn(piv, [0, 1, 0], 0.12), piv); for (const a of [0, PI / 2]) { h.add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.18, 5, 1, true).rotateZ(PI / 2).rotateY(a), -0.13, Y + 0.17, 0, CHR); for (const s of [-1, 1]) h.ball(0.024, -0.13 + Math.cos(a) * s * 0.094, Y + 0.17, Math.sin(a) * s * 0.094, dk(CHR, 1.03)); } h.cyl(0.03, 0.034, 0.024, 8, -0.13, Y + 0.164, 0, CAP);
    folk(still(K), at(h, -0.13, Y + 0.138, 0, 0.4, 0.82), 0, 0, 0, 0xf2b83a, { y: 0.058, sit: true, legs: 0x3a5a9a, hair: 0x8a4a2a, skin: 0xf0c8a4, L: [-0.085, 0.155, 0.0], R: [0.085, 0.16, 0.0] }); }
  // le plombier sur son échelle, la lampe dans le tuyau vide
  { const lx = (t: number) => -0.425 + t * 0.115; for (const s of [-1, 1]) g.tube([lx(0), 0.01, s * 0.03], [lx(1), 0.58, s * 0.026], 0.0055, 0xe8a83a, false, 4); for (let k = 1; k < 9; k++) { const t = k / 9; g.tube([lx(t), 0.01 + t * 0.57, -0.03], [lx(t), 0.01 + t * 0.57, 0.03], 0.004, 0xe8a83a, false, 3); }
    const h = folk(K, g, -0.392, 0, PI / 2, BLUE, { y: 0.43, legs: BLUE, hat: 'cap', hatColor: CAP, skin: 0xe8b894, beard: [0x3a2a20, 0.012, 0.038], L: [-0.03, 0.515, 0.055], R: [0.03, 0.585, 0.07], work: { s: 1, amp: 0.1, freq: 0.7, tool: (q) => { q.add(new THREE.CylinderGeometry(0.008, 0.006, 0.03, 6).rotateX(PI / 2), 0.03, 0.585, 0.088, 0x2a2a2e); } } }); h.box(0.05, 0.022, 0.012, 0, 0.485, -0.024, C.wood); h.tube([0.018, 0.49, -0.03], [0.022, 0.53, -0.032], 0.004, STEEL, false, 3); }
  // la boîte à outils, la mère qui rappelle son petit
  { const h = f.sub(-0.38, -0.2, 0.5); h.box(0.08, 0.036, 0.04, 0, 0.012, 0, CAP); h.box(0.05, 0.006, 0.008, 0, 0.056, 0, 0x2a2a2e); }
  folk(K, f, -0.3, 0.27, 2.6, 0xd86a8a, { y: 0.012, skirt: 0xf0e8d8, long: true, hair: 0x3a2418, skin: 0xe8b894, L: [-0.045, 0.2, 0.03], R: [0.045, 0.205, 0.03], work: { s: 1, amp: 0.4, freq: 1.8 } });
  // les touristes : celui qui fait semblant de tenir le robinet, celle qui prend la photo
  { const h = folk(K, f, 0.115, 0.37, -0.35, 0x5aa86a, { y: 0.012, legs: 0xd8c8a0, hat: 'brim', hatColor: 0xf0e0b0, skin: 0xf0c8a4, L: [-0.05, 0.09, 0.01], R: [0.05, 0.225, 0.005] }); h.box(0.022, 0.018, 0.012, 0, 0.094, 0.024, 0x2a2a2e); }
  { const h = folk(K, f, 0.4, 0.2, -1.0, 0xf2f0ea, { y: 0.012, legs: 0x4a6a9a, hair: 0xc8843a, long: true, skin: 0xc89870, step: 0.02, L: [-0.014, 0.152, 0.062], R: [0.014, 0.152, 0.062] }); h.box(0.022, 0.036, 0.004, 0, 0.142, 0.074, 0x20242c); h.plate(0.018, 0.03, 0.001, 0, 0.145, 0.0715, 0xbfe8ff, true, 0, PI); h.box(0.045, 0.05, 0.022, 0, 0.09, -0.03, CAP); }
  // le canard du bassin, un pigeon sur le bec, le banc et les bornes
  { const h = at(f, 0.16, 0.05, -0.14, 0.9); h.ball(0.032, 0, 0.014, 0, 0xf6cc3a, false, 1, 0.7, 1.25); h.ball(0.02, 0, 0.044, 0.022, 0xf6cc3a); h.add(new THREE.ConeGeometry(0.009, 0.018, 4).rotateX(PI / 2), 0, 0.042, 0.047, 0xf08a2a); }
  { const h = at(g, 0.005, Y + 0.05, 0, 0.9); h.add(new THREE.OctahedronGeometry(0.018).scale(0.8, 0.8, 1.4), 0, 0.014, 0, 0x8a94a4); h.box(0.012, 0.014, 0.012, 0, 0.022, 0.016, 0x5a7a8a); }
  { const h = f.sub(0.12, -0.4, PI - 0.3); h.box(0.17, 0.012, 0.055, 0, 0.05, 0, C.wood); h.add(new THREE.BoxGeometry(0.17, 0.034, 0.008), 0, 0.09, -0.028, C.wood); for (const s of [-1, 1]) h.box(0.012, 0.05, 0.05, s * 0.06, 0.01, 0, 0x4a4e56); }
  for (const [x, z] of [[-0.12, 0.42], [0.39, -0.17], [-0.3, -0.31]]) { f.cyl(0.011, 0.013, 0.07, 5, x, 0.01, z, 0x4a4e56); f.cyl(0.0135, 0.0135, 0.018, 5, x, 0.08, z, 0xfff0c0, true); }
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), CONC = 0xd8d4ca, TILE = [0x3a8ab8, 0x2f9a8a, 0x5a6ac8][v], CHR = 0xd6dee4, g = f.sub(0, 0, -0.42), Y = 0.6;
  disc(f, 0, 0.01, 0, 0.45, 10, dk(TILE, 1.1)); f.cup(0.32, 0.33, 0.07, 11, 0, 0, 0, CONC); disc(f, 0, 0.072, 0, 0.28, 11, POOL); f.wall(0.036, 0.055, 0.44, 5, 0, 0.06, 0, JET);
  g.wall(0.05, 0.05, 0.14, 7, 0, 0.48, 0, CHR); g.add(new THREE.CylinderGeometry(0.052, 0.052, 0.32, 7).rotateZ(PI / 2), -0.11, Y, 0, CHR); g.wall(0.014, 0.062, 0.13, 7, -0.13, Y + 0.03, 0, dk(CHR, 0.92)); g.box(0.02, 0.57, 0.06, -0.38, 0.01, 0, 0xe8a83a); blob(g, -0.392, 0, 0.43, 0x3a5a9a);
  blob(f, -0.3, 0.27, 0, 0xd86a8a); blob(f, 0.115, 0.37, 0, 0x5aa86a); blob(f, 0.4, 0.2, 0, 0xf2f0ea); f.box(0.05, 0.04, 0.06, 0.16, 0.06, -0.14, 0xf6cc3a);
}

// ---------- Âge futuriste : le filet à nuages ----------

/** Nuage de `n` boules autour de (x, y, z) */
export function cloud(f: Lean, x: number, y: number, z: number, k: number, n: number, c = 0xfafcff) {
  for (const [a, b, d, r] of ([[0, 0.02, 0, 0.13], [0.13, -0.01, 0.03, 0.085], [-0.13, -0.005, -0.02, 0.092], [0.03, -0.02, 0.11, 0.08], [-0.04, 0.01, -0.11, 0.085], [-0.07, 0.07, 0.03, 0.075], [0.08, 0.075, -0.03, 0.065]] as number[][]).slice(0, n)) f.ball(r * k, x + a * k, y + b * k, z + d * k, b < 0 ? dk(c, 0.95) : c, false, 1.12, 0.78, 1);
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), HULL = 0xf2f4f6, NEON = [0x3ae0ff, 0x7affc0, 0xff8ad8][v], GREY = 0xc8d0d8, DARK = 0x3a424e;
  f.cup(0.435, 0.445, 0.012, 18, 0, 0, 0, 0xd4dae0); disc(f, 0, 0.0135, 0, 0.42, 18, NEON, 0.41, 'neon'); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2; f.sub(0, 0, a).add(new THREE.PlaneGeometry(0.004, 0.13).rotateX(-PI / 2), 0, 0.013, 0.34, 0xb4bec8); }
  // le bassin où il pleut, son anneau de lumière
  f.wall(0.25, 0.27, 0.07, 16, 0, 0, 0, HULL); inside(f, 0.215, 0.215, 0.07, 16, 0, 0, 0, dk(HULL, 0.7)); disc(f, 0, 0.07, 0, 0.25, 16, HULL, 0.215); disc(f, 0, 0.0715, 0, 0.236, 16, NEON, 0.226, 'neon'); f.p.water(discWater(0.215, 14), 0, f.base + 0.05, 0, POOL);
  // le filet à papillons géant : le manche de bois clair, le cerceau de lumière, les mailles ; dedans, le nuage qui pleut
  const HY = 0.94, HR = 0.225, wood = [0xe0b070, 0xd89a6a, 0xc8a878][v]; const c = new THREE.CatmullRomCurve3([[-0.3, 0, -0.27], [-0.35, 0.3, -0.31], [-0.33, 0.64, -0.29], [-0.24, 0.87, -0.2], [-0.158, HY, -0.16]].map((q) => new THREE.Vector3(...q)));
  f.add(new THREE.TubeGeometry(c, 9, 0.02, 6), 0, 0, 0, wood); f.cup(0.045, 0.055, 0.05, 8, -0.3, 0, -0.27, HULL); for (const t of [0.3, 0.36, 0.42]) { const q = c.getPoint(t); f.wall(0.0235, 0.0235, 0.014, 6, q.x, q.y, q.z, t === 0.36 ? DARK : NEON, t === 0.36 ? false : 'neon'); }
  f.add(new THREE.TorusGeometry(HR, 0.0125, 4, 16).rotateX(PI / 2), 0, HY, 0, NEON, 'neon');
  { const M = 9, L: [number, number][] = [[HR, HY], [0.205, HY - 0.13], [0.135, HY - 0.25], [0.04, HY - 0.32]]; for (let k = 0; k < M; k++) { const a = (k / M) * PI * 2, b = ((k + 1) / M) * PI * 2; for (let i = 0; i < 3; i++) { const [r0, y0] = L[i], [r1, y1] = L[i + 1], P = (q: number, r: number, y: number): V3 => [Math.sin(q) * r, y, Math.cos(q) * r]; f.tube(P(a, r0, y0), P(a, r1, y1), 0.0032, WHITE, false, 3); if (i < 2) f.tube(P(a, r1, y1), P(b, r1, y1), 0.0028, WHITE, false, 3); } } }
  cloud(f, 0, HY - 0.05, 0, 1.12, 7); for (const s of [-1, 1]) { const h = f.sub(0, 0, 0.5); h.add(new THREE.PlaneGeometry(0.03, 0.007).rotateZ(s * 0.35), s * 0.045, HY + 0.035, 0.156, DARK); h.add(new THREE.PlaneGeometry(0.014, 0.018), s * 0.045, HY + 0.015, 0.157, DARK); }
  for (let k = 0; k < 20; k++) { const a = k * 2.4, r = 0.03 + 0.0075 * k, h = 0.06 + H(k, 251) * 0.05; f.p.water(fallWater(new THREE.CylinderGeometry(0.002, 0.0048, h, 3, 1, true).translate(0, h / 2, 0), h, 0), Math.sin(a) * r, f.base + 0.07 + H(k, 252) * 0.44, Math.cos(a) * r, JET); } for (const [x, z] of [[0.05, 0.05], [-0.07, 0.03], [0.02, -0.08]]) f.p.water(splashWater(0.04, 7), x, f.base + 0.053, z, waterTint(POOL, 0.12));
  // le promeneur et son petit nuage en laisse, qui ne pleut que sur lui
  { const x = 0.3, z = 0.24, g = folk(K, f, x, z, 0.5, 0xf6c83a, { y: 0.012, skirt: 0xf6c83a, hat: 'brim', hatColor: 0xf6c83a, skin: 0xe8b894, L: [-0.045, 0.07, 0.01], R: [0.038, 0.165, 0.04] }), a = g.w(0.038, 0.17, 0.04), s = f.on(K.sway(a, [0.5, 0, 1], 0.1, 0.35), a); s.tube([g.X(0.038, 0.04), 0.158, g.Z(0.038, 0.04)], [x + 0.02, 0.385, z], 0.0022, NEON, false, 3); cloud(s, x + 0.01, 0.42, z, 0.5, 5); for (let k = 0; k < 7; k++) s.p.water(fallWater(new THREE.CylinderGeometry(0.0018, 0.004, 0.045, 3, 1, true).translate(0, 0.0225, 0), 0.045, 0), x + 0.01 + Math.sin(k * 1.3) * 0.045 - a[0], f.base + 0.22 + H(k, 253) * 0.12 - a[1], z + Math.cos(k * 1.3) * 0.04 - a[2], JET); disc(f, x, 0.014, z, 0.062, 8, 0x8ab4c8); }
  // la petite chasseuse et le nuage qui lui échappe
  { const h = at(f, -0.27, 0.012, 0.29, 0.9, 0.8); folk(K, h, 0, 0, 0, 0xe85a7a, { step: 0.036, legs: 0x3a3a5a, long: true, hair: 0x5a3018, skin: 0xf0c8a4, L: [-0.05, 0.08, 0.02], R: [0.036, 0.205, 0.03], work: { s: 1, amp: 0.35, freq: 1.4, tool: (q) => { q.tube([0.036, 0.2, 0.03], [0.036, 0.29, 0.11], 0.0035, wood, false, 3); q.add(new THREE.TorusGeometry(0.036, 0.0035, 3, 8).rotateX(0.9), 0.036, 0.31, 0.135, NEON); } } }); cloud(h, 0.17, 0.5, 0.2, 0.4, 5); for (const q of [-1, 1]) h.plate(0.007, 0.012, 0.002, 0.17 + q * 0.014, 0.5, 0.262, DARK); }
  // le robot sommelier : une eau de nuage, cuvée du matin ; l'amateur la fait tourner dans son verre
  { const h = f.sub(0.36, -0.12, -0.5); h.wall(0.022, 0.034, 0.05, 7, 0, 0.012, 0, DARK); h.wall(0.034, 0.028, 0.08, 8, 0, 0.06, 0, HULL); h.ball(0.033, 0, 0.166, 0, HULL, false, 1, 0.85, 1); h.plate(0.04, 0.014, 0.004, 0, 0.16, 0.028, 0x20262e); for (const s of [-1, 1]) h.plate(0.008, 0.008, 0.004, s * 0.01, 0.163, 0.0305, NEON, 'neon'); h.box(0.03, 0.01, 0.006, 0, 0.13, 0.034, DARK); h.tube([0.034, 0.12, 0], [0.05, 0.11, 0.06], 0.006, GREY, false, 4); h.cyl(0.04, 0.04, 0.005, 9, 0.045, 0.112, 0.07, GREY); for (const [a, b] of [[0.03, 0.06], [0.06, 0.08]]) { h.wall(0.009, 0.009, 0.034, 6, a, 0.117, b, 0x7ad0e8); h.wall(0.003, 0.009, 0.012, 6, a, 0.151, b, 0x7ad0e8); } }
  folk(K, f, 0.4, 0.06, 2.9, 0x6a5ab8, { y: 0.012, legs: 0x2c2c3a, hair: 0x8a8a90, skin: 0xe8b894, L: [-0.045, 0.075, -0.01], R: [0.03, 0.155, 0.05], work: { s: 1, amp: 0.14, freq: 1.2, axis: [0, 0, 1], tool: (q) => { q.wall(0.012, 0.006, 0.016, 6, 0.03, 0.172, 0.05, 0xbfeaf6); q.tube([0.03, 0.158, 0.05], [0.03, 0.172, 0.05], 0.002, WHITE, false, 3); } } });
  // la jarre de fougères au dos, le banc de lumière
  { const h = f.sub(0.12, -0.35); h.cup(0.05, 0.036, 0.06, 8, 0, 0.012, 0, HULL); for (let k = 0; k < 7; k++) { const a = k * 0.9; h.add(new THREE.ConeGeometry(0.014, 0.11, 3, 1, true).translate(0, 0.055, 0).rotateX(0.55).rotateY(a), 0, 0.07, 0, k % 2 ? 0x5ab86a : 0x7ad07a); } }
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), HULL = 0xf2f4f6, NEON = [0x3ae0ff, 0x7affc0, 0xff8ad8][v], wood = [0xe0b070, 0xd89a6a, 0xc8a878][v], HY = 0.94;
  disc(f, 0, 0.012, 0, 0.435, 10, 0xd4dae0); f.cup(0.25, 0.27, 0.07, 10, 0, 0, 0, HULL); disc(f, 0, 0.0715, 0, 0.236, 10, NEON, 0.215, 'neon'); disc(f, 0, 0.0725, 0, 0.215, 10, POOL); f.tube([-0.32, 0, -0.28], [-0.33, 0.66, -0.29], 0.022, wood, false, 4); f.tube([-0.33, 0.65, -0.29], [-0.16, HY, -0.15], 0.022, wood, false, 4);
  f.wall(0.235, 0.232, 0.03, 10, 0, HY - 0.015, 0, NEON, 'neon'); f.wall(0.22, 0.05, 0.3, 7, 0, HY - 0.32, 0, 0xf4f8fa); f.ball(0.18, 0, HY, 0, 0xfafcff, false, 1.05, 0.7, 1); f.ball(0.1, -0.1, HY + 0.05, 0.04, 0xfafcff); for (const [x, z] of [[0.06, 0.05], [-0.07, 0.03], [0.01, -0.08]]) f.wall(0.008, 0.012, 0.5, 3, x, 0.07, z, 0xa8d0e4);
  blob(f, 0.3, 0.24, 0, 0xf6c83a); blob(f, -0.27, 0.29, -0.02, 0xe85a7a); f.box(0.06, 0.18, 0.06, 0.36, 0, -0.12, HULL);
}

/** Le puits de l'âge `age` (0 à 5), variante `v` ; la version de loin si le kit la prend */
export function wellModel(p: Parts, age: number, K: ModelKit, v: number) {
  const a = Math.min(5, Math.max(0, age)), w = ((v % 3) + 3) % 3;
  [age0, age1, age2, age3, age4, age5][a](p, K, w);
  if (K.far) [far0, far1, far2, far3, far4, far5][a](K.far(), w);
}
