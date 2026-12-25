import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, LEAF, IRON, H, dk, tiledRoof, horse, blob, flowers } from './maquette';
import { folk } from './barber';
import { mark, tree, specks, lampPost } from './police';
import { limb } from './fire';
import { ground } from './stable';
import { at, disc, pool, jet } from './well';

/**
 * La raffinerie (3 × 3) façon maquette (lot 14f, 25 déc. 2026), âges 3 à 5, de -1,46 à 1,46, façade vers +z. À chaque âge, on
 * voit par où le brut noir entre, ce qui le sépare et ce qui en sort.
 * - Âge industriel, l'huile de lampe : le wagon, la pompe à vapeur, les cuves rivetées, puis un seul alambic de cuivre, haut
 *   comme une église. Son col de cygne plonge dans la cuve d'eau froide, trois robinets coulent : clair, doré, noir. Devant, le
 *   maître raffineur goûte la lumière de ses lampes.
 * - Époque moderne, l'arc-en-ciel : le brut entre noir au pied de la colonne et en ressort en cinq tuyaux de couleur, le plus
 *   léger en haut. Ils font une arche au-dessus de l'usine et tombent chacun dans son pot. Un peintre a posé son chevalet.
 * - Âge futuriste, la lampe à lave : la colonne est une lampe géante où le brut monte en bulles de lumière. Ceux qui devaient
 *   travailler la regardent, assis sur des poufs, et une voiture volante attend son plein.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, BRASS = 0xd8a848, COPPER = 0xd07a44, CRUDE = 0x1c1814, STEEL = 0x5d6878, PALE = 0xc4cad2, INK = 0x26262e;
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

// ---------- Pièces ----------

/** Pièce tournée : profil (rayon, hauteur) de bas en haut */
const turned = (f: Lean, pts: [number, number][], seg: number, x: number, y: number, z: number, c: number, glow: Glow = false) => f.add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), x, y, z, c, glow);
/** Tuyau qui suit des points, un tronçon droit à la fois */
export function run(f: Lean, pts: V3[], r: number, c: number, seg = 5, glow: Glow = false) { for (let k = 0; k + 1 < pts.length; k++) f.tube(pts[k], pts[k + 1], r, c, glow, seg); }
/** Bidon ou petit fût debout, un cercle ; `lie` : couché le long de x */
function keg(f: Lean, x: number, y: number, z: number, r: number, h: number, c: number, lie = false) {
  if (lie) { f.add(new THREE.CylinderGeometry(r, r, h, 7).rotateZ(PI / 2), x, y + r, z, c); f.add(new THREE.CylinderGeometry(r * 1.05, r * 1.05, h * 0.2, 7, 1, true).rotateZ(PI / 2), x, y + r, z, IRON); return; }
  f.wall(r, r, h, 7, x, y, z, c); disc(f, x, y + h, z, r, 7, dk(c, 0.8)); f.wall(r * 1.05, r * 1.05, h * 0.16, 7, x, y + h * 0.42, z, dk(c, 0.6));
}
/** Cadran à aiguille, tourné vers +z */
function dial(f: Lean, x: number, y: number, z: number, r: number) {
  f.add(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.014, 9).rotateX(PI / 2), x, y, z, BRASS); f.add(new THREE.CircleGeometry(r, 9), x, y, z + 0.009, WHITE); f.box(0.006, r * 0.85, 0.003, x, y, z + 0.012, 0xc8322a, false, -0.7);
}
/** Échelle droite le long d'une paroi tournée vers +z local */
function rungs(f: Lean, x: number, y0: number, y1: number, z: number, n: number, c: number) {
  for (const s of [-1, 1]) f.tube([x + s * 0.022, y0, z], [x + s * 0.022, y1, z], 0.004, c, false, 3); for (let k = 1; k < n; k++) f.plate(0.044, 0.006, 0.005, x, y0 + ((y1 - y0) * k) / n, z, c);
}
/** Roue de wagon ou de camion, l'essieu le long de z local ; `s` : le côté vu */
function disk(f: Lean, x: number, y: number, z: number, r: number, s: number, c: number, hub: number, w = 0.02) {
  f.add(new THREE.CylinderGeometry(r, r, w, 9, 1, true).rotateX(PI / 2), x, y, z, c); for (const [q, col, o] of [[r, c, 0], [r * 0.55, hub, 0.002]]) f.add(new THREE.CircleGeometry(q, 8).rotateY(s > 0 ? 0 : PI), x, y, z + s * (w / 2 + o), col);
}
/** Flamme de torchère, autour du repère de la pièce qui se balance */
function flame(q: Lean, y: number, k: number) {
  for (const [r, h, dx, dz, c] of [[0.1, 0.32, 0, 0, 0xff7a2a], [0.075, 0.46, 0.015, -0.01, 0xffa040], [0.05, 0.3, -0.012, 0.03, 0xffe27a]]) q.wall(0, r * k, h * k, 6, dx, y, dz, c, true);
  for (const [a, h] of [[0.6, 0.22], [2.7, 0.19], [4.5, 0.25]]) q.add(new THREE.ConeGeometry(0.036 * k, h * k, 4, 1, true).translate(0, (h * k) / 2, 0).rotateZ(-0.5).rotateY(a), Math.cos(a) * 0.05 * k, y + 0.05 * k, -Math.sin(a) * 0.05 * k, 0xff9a3a, true);
}

// ---------- Âge industriel : l'huile de lampe ----------

/** Cuve de tôle rivetée : viroles, joints, toit, trou d'homme, règle de niveau */
function rivetTank(f: Lean, x: number, z: number, r: number, h: number, c: number, seed: number) {
  const g = f.sub(x, z), n = 14; g.cup(r + 0.03, r + 0.04, 0.03, n, 0, 0, 0, 0x8a7a68);
  for (let k = 0; k < 3; k++) { g.wall(r, r, h / 3, n, 0, 0.03 + (k * h) / 3, 0, dk(c, 1.06 - k * 0.08)); g.wall(r + 0.007, r + 0.007, 0.016, n, 0, 0.022 + ((k + 1) * h) / 3, 0, dk(c, 0.62)); for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 0.5 + seed; g.sub(0, 0, a).plate(0.012, h / 3 - 0.02, 0.008, 0, 0.034 + (k * h) / 3, r * 0.985, dk(c, 0.72)); } }
  g.wall(0.03, r + 0.02, 0.07, n, 0, h + 0.03, 0, dk(c, 0.82)); g.cup(0.035, 0.035, 0.05, 7, 0, h + 0.08, 0, IRON);
  { const q = g.sub(0, 0, 0.75); q.plate(0.05, h * 0.9, 0.008, 0, 0.06, r + 0.006, WHITE); for (let k = 1; k < 6; k++) q.plate(k % 2 ? 0.02 : 0.034, 0.006, 0.01, -0.006, 0.06 + (k * h * 0.9) / 6, r + 0.007, INK); q.plate(0.07, 0.016, 0.012, 0, 0.06 + h * 0.62, r + 0.009, 0xd8402c); }
}
/** Lampe à pétrole, haute de `h` : pied de laiton, réservoir, verre allumé */
function oilLamp(f: Lean, x: number, y: number, z: number, h: number, c: number, seg = 7) {
  f.wall(h * 0.1, h * 0.2, h * 0.14, seg, x, y, z, BRASS); f.wall(h * 0.2, h * 0.1, h * 0.12, seg, x, y + h * 0.14, z, c); f.wall(h * 0.09, h * 0.2, h * 0.12, seg, x, y + h * 0.26, z, c); f.wall(h * 0.12, h * 0.12, h * 0.05, seg, x, y + h * 0.37, z, BRASS);
  f.wall(h * 0.19, h * 0.1, h * 0.18, seg, x, y + h * 0.41, z, 0xffd070, true); f.wall(h * 0.075, h * 0.19, h * 0.2, seg, x, y + h * 0.59, z, 0xffe8a8, true); f.wall(h * 0.07, h * 0.075, h * 0.2, seg, x, y + h * 0.79, z, 0xfff2cc, true);
}
/** Wagon-citerne le long de x, sur ses rails */
function tankWagon(f: Lean, x: number, z: number, c: number, band: number) {
  const g = f.sub(x, z); g.box(0.66, 0.028, 0.14, 0, 0.075, 0, 0x3a3634); g.add(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 11).rotateZ(PI / 2), 0, 0.2, 0, c);
  for (const [u, w, q] of [[-0.24, 0.02, dk(c, 0.6)], [0.24, 0.02, dk(c, 0.6)], [0, 0.13, band]]) g.add(new THREE.CylinderGeometry(0.103, 0.103, w, 11, 1, true).rotateZ(PI / 2), u, 0.2, 0, q);
  g.cup(0.042, 0.048, 0.055, 8, 0, 0.292, 0, dk(c, 0.8)); g.cup(0.028, 0.028, 0.012, 7, 0, 0.347, 0, BRASS); rungs(g, 0.15, 0.1, 0.3, 0.108, 5, IRON);
  for (const u of [-0.25, -0.15, 0.15, 0.25]) for (const s of [-1, 1]) disk(g, u, 0.062, s * 0.07, 0.036, s, 0x2a2a2e, 0x8a8f96); for (const s of [-1, 1]) for (const d of [-0.04, 0.04]) g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 6).rotateZ(PI / 2), s * 0.35, 0.09, d, 0x5a5e66);
}
/** Voie : traverses et deux rails, le long de x */
function rails(f: Lean, x0: number, x1: number, z: number) {
  for (let x = x0 + 0.05; x < x1; x += 0.115) f.plate(0.045, 0.012, 0.22, x, 0.002, z, dk(0x6a4e36, 0.88 + H(Math.round(x * 90), 611) * 0.2)); for (const s of [-1, 1]) f.shell('blr', x1 - x0, 0.016, 0.012, (x0 + x1) / 2, 0.012, z + s * 0.07, 0x8a8a92);
}

/** L'alambic : le fourneau de brique et sa gueule, le pot de cuivre et son col de cygne ; la cuve d'eau froide où plonge le serpentin, les trois robinets */
const SX = 0.02, SZ = -0.62, TX = 1.02, TZ = -0.72;
function still3(f: Lean, brick: number) {
  const s = f.sub(SX, SZ), n = 12;
  s.wall(0.46, 0.5, 0.05, n, 0, 0, 0, dk(brick, 0.7)); s.wall(0.44, 0.45, 0.31, n, 0, 0.05, 0, brick); s.cyl(0.485, 0.47, 0.04, n, 0, 0.36, 0, 0xd8c8a8);
  for (let k = 0; k < 26; k++) { const a = -1.6 + H(k, 621) * 3.9, y = 0.07 + Math.floor(H(k, 622) * 7) * 0.04; if (Math.abs(a) > 0.3) s.sub(0, 0, a).plate(0.07, 0.026, 0.01, 0, y, 0.434, dk(brick, 0.82 + H(k, 623) * 0.36)); }
  for (const y of [0.13, 0.29]) s.wall(0.458, 0.46, 0.014, n, 0, y, 0, IRON);
  // la gueule du feu : l'encadrement de fonte, les braises, la porte rabattue
  s.box(0.24, 0.25, 0.05, 0, 0.02, 0.43, IRON); s.plate(0.17, 0.12, 0.012, 0, 0.06, 0.452, 0xff6a2a, true); s.add(new THREE.CircleGeometry(0.085, 8, 0, PI), 0, 0.18, 0.4585, 0xffb050, true); s.shell('b', 0.02, 0.2, 0.17, 0.14, 0.05, 0.52, 0x5a5650);
  // le pot de cuivre, ses cerclages rivetés, le trou d'homme, le manomètre
  turned(s, [[0.36, 0.4], [0.44, 0.52], [0.465, 0.66], [0.43, 0.8]], 16, 0, 0, 0, COPPER); turned(s, [[0.43, 0.8], [0.33, 0.93], [0.2, 1.02], [0.125, 1.13]], 16, 0, 0, 0, dk(COPPER, 1.16)); turned(s, [[0.125, 1.13], [0.1, 1.3], [0.09, 1.5]], 10, 0, 0, 0, COPPER);
  for (const [r, y, h] of [[0.437, 0.79, 0.024], [0.469, 0.645, 0.03], [0.135, 1.12, 0.03], [0.104, 1.34, 0.022]]) s.wall(r, r + 0.004, h, r > 0.3 ? 16 : 10, 0, y, 0, dk(COPPER, 0.66)); for (let k = 0; k < 16; k++) s.sub(0, 0, (k + 0.5) * (PI / 8)).plate(0.014, 0.014, 0.01, 0, 0.653, 0.465, 0xf0b078);
  dial(s.sub(0, 0, 0.28), 0, 0.72, 0.462, 0.052); { const g = s.sub(0, 0, -0.45); g.add(new THREE.CylinderGeometry(0.075, 0.08, 0.03, 9).rotateX(PI / 2), 0, 0.7, 0.46, dk(COPPER, 0.78)); g.plate(0.1, 0.016, 0.02, 0, 0.695, 0.476, IRON); }
  // le col de cygne, de plus en plus fin, jusqu'au-dessus de la cuve
  const P: V3[] = [[SX, 1.48, SZ], [SX + 0.05, 1.62, SZ], [SX + 0.19, 1.69, SZ - 0.01], [SX + 0.36, 1.63, SZ - 0.03], [SX + 0.6, 1.38, SZ - 0.06], [SX + 0.82, 1.1, SZ - 0.085], [TX - 0.04, 0.98, TZ], [TX, 0.9, TZ], [TX, 0.72, TZ]], R = [0.092, 0.092, 0.088, 0.08, 0.066, 0.054, 0.046, 0.042, 0.042];
  for (let k = 0; k + 1 < P.length; k++) { limb(f, P[k], P[k + 1], R[k], R[k + 1], dk(COPPER, k % 2 ? 1.12 : 1), 8); if (k && k < 7) f.ball(R[k] * 1.12, ...P[k], dk(COPPER, 0.72)); }
  // la cuve de bois sur son massif de brique, l'eau froide, le serpentin qui dépasse, le trop-plein
  const t = f.sub(TX, TZ); t.box(0.56, 0.2, 0.5, 0, 0, 0, dk(brick, 0.9)); t.box(0.6, 0.026, 0.54, 0, 0.2, 0, 0xd8c8a8); t.wall(0.265, 0.285, 0.5, 14, 0, 0.226, 0, 0xa87848); for (let k = 0; k < 14; k++) t.sub(0, 0, (k * PI) / 7).plate(0.012, 0.49, 0.006, 0, 0.23, 0.272, 0x84582f);
  for (const y of [0.27, 0.46, 0.64]) t.wall(0.284, 0.287, 0.022, 14, 0, y, 0, IRON); disc(t, 0, 0.726, 0, 0.265, 14, 0x84582f, 0.23); pool(t, 0, 0.7, 0, 0.235, 12); t.add(new THREE.TorusGeometry(0.15, 0.022, 4, 14).rotateX(PI / 2 - 0.16), 0, 0.715, 0, COPPER);
  t.box(0.05, 0.02, 0.12, 0.2, 0.66, 0.27, IRON); jet(t, [0.2, 0.67, 0.33], [0.23, 0.03, 0.42], 0.01, 0.014, 0.05);
}
/** Un robinet et son baquet : `c` ce qui coule, `lit` : l'huile dorée luit un peu la nuit */
function spout(f: Lean, x: number, z: number, y: number, c: number, lit: boolean) {
  f.tube([x, y, -0.45], [x, y, z - 0.02], 0.016, COPPER, false, 5); f.box(0.05, 0.012, 0.012, x, y + 0.02, z - 0.06, 0xd8402c); f.tube([x, y, z - 0.02], [x, y - 0.03, z], 0.014, COPPER, false, 5); f.wall(0.008, 0.011, y - 0.14, 4, x, 0.11, z, c, lit);
  f.wall(0.1, 0.085, 0.13, 9, x, 0, z, 0x8a5c3a); f.wall(0.103, 0.098, 0.018, 9, x, 0.08, z, IRON); disc(f, x, 0.112, z, 0.094, 9, c, 0, lit);
}
/** La lampisterie : la maison de brique au toit d'ardoise, son comptoir de lampes et l'enseigne, une lampe géante */
function lampShop(f: Lean, brick: number, paint: number, v: number) {
  const g = f.sub(0.98, 0.52, 0.0); g.box(0.66, 0.3, 0.36, 0, 0, 0, dk(brick, 1.05)); g.box(0.68, 0.03, 0.38, 0, 0, 0, 0xb8a890); specks(g, -0.33, 0.33, 0.04, 0.26, 0.181, 14, brick, 631); g.sub(0, 0, PI / 2).plate(0.09, 0.11, 0.008, 0, 0.12, 0.331, LIT, true);
  tiledRoof(f.p, g.X(0, 0), 0.312, g.Z(0, 0), 0.68, 0.38, 0.17, [0x55606c, 0x5c5a66, 0x4c625c][v], dk(brick, 1.05), 0, 5, 0.035);
  for (const x of [-0.2, 0.2]) { g.plate(0.15, 0.15, 0.01, x, 0.09, 0.181, LIT, true); g.plate(0.17, 0.018, 0.03, x, 0.072, 0.186, WHITE); g.plate(0.17, 0.02, 0.02, x, 0.24, 0.186, WHITE); for (const d of [0, 0.04]) g.plate(0.008, 0.15, 0.014, x - 0.02 + d, 0.09, 0.181, WHITE); }
  g.plate(0.11, 0.2, 0.014, 0, 0, 0.181, paint); g.plate(0.07, 0.07, 0.016, 0, 0.11, 0.181, LIT, true); g.box(0.16, 0.024, 0.07, 0, 0, 0.21, 0xb8a890);
  // l'enseigne : la lampe à pétrole géante, à cheval sur le faîtage
  g.box(0.2, 0.05, 0.16, 0, 0.45, 0, WHITE); oilLamp(g, 0, 0.5, 0, 0.52, paint, 9);
}
/** Le comptoir où l'on compare les lumières : quatre lampes, de la fumeuse à la parfaite */
function tasting(f: Lean, K: ModelKit, x: number, z: number, paint: number) {
  const g = f.sub(x, z); g.box(0.56, 0.02, 0.15, 0, 0.12, 0, C.wood); g.plate(0.56, 0.07, 0.01, 0, 0.05, 0.068, paint); for (const s of [-1, 1]) for (const d of [-0.055, 0.055]) g.box(0.018, 0.12, 0.018, s * 0.26, 0, d, C.darkwood);
  [0.11, 0.13, 0.17, 0.15].forEach((h, k) => oilLamp(g, -0.2 + k * 0.133, 0.14, 0, h, [0x8a9a6a, 0xc86a4a, 0xf0c040, 0x5a8ac0][k], 6));
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), PAINT = [0x2c5a86, 0x9a342c, 0x2f6a48][v], BRICK = [0xb0604a, 0xa8674e, 0x9c544a][v], TANK = [0x6a5242, 0x5a5a5e, 0x6e4a3a][v], CASK = 0xa06a40;
  // le sol : la terre noircie devant et sous les cuves, deux flaques de brut
  ground(f, 0.12, 0.1, 1.28, 0.52, 0xa8957a, 601, 0.002, 24, 3.2); ground(f, 0.05, -0.62, 1.1, 0.62, 0x9a866a, 602, 0.005, 22, 3); ground(f, -1.0, 0.62, 0.42, 0.36, 0x9a866a, 603, 0.006, 14, 2.4); for (const [x, z, r] of [[-0.82, 0.83, 0.08], [-0.42, 0.24, 0.06]]) f.add(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2).scale(1.6, 1, 0.8), x, 0.011, z, CRUDE);

  // --- Le brut arrive : le wagon-citerne, son tuyau, la pompe à vapeur dont le volant tourne ---
  rails(f, -1.46, 0.36, 1.24); tankWagon(f, -0.98, 1.24, 0x34302e, PAINT); { const g = f.sub(0.33, 1.24); for (const s of [-1, 1]) { g.box(0.03, 0.12, 0.03, 0, 0, s * 0.07, C.darkwood); g.tube([0, 0.1, s * 0.07], [0.1, 0, s * 0.07], 0.012, C.darkwood, false, 4); } g.box(0.034, 0.04, 0.22, -0.01, 0.09, 0, 0xd8402c); }
  { const g = f.sub(-0.92, 0.66); g.box(0.48, 0.05, 0.22, 0, 0, 0, dk(BRICK, 0.85)); g.add(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 10).rotateZ(PI / 2), -0.1, 0.15, 0, PAINT); for (const u of [-0.19, -0.01]) g.add(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 10, 1, true).rotateZ(PI / 2), u, 0.15, 0, BRASS); g.wall(0.024, 0.03, 0.26, 7, -0.17, 0.22, 0, IRON); g.wall(0.034, 0.026, 0.04, 7, -0.17, 0.47, 0, IRON); K.smoke(...g.w(-0.17, 0.54, 0), 0);
    g.tube([0.02, 0.15, 0.06], [0.17, 0.15, 0.06], 0.011, PALE, false, 4); g.box(0.05, 0.12, 0.03, 0.17, 0.05, 0, IRON);
    const piv = g.w(0.17, 0.17, 0.09), w = g.on(K.turn(piv, [0, 0, 1], 0.55), piv); w.add(new THREE.TorusGeometry(0.115, 0.013, 4, 14), 0.17, 0.17, 0.09, 0xd8402c); for (let k = 0; k < 3; k++) w.add(new THREE.BoxGeometry(0.012, 0.21, 0.01).rotateZ((k * PI) / 3), 0.17, 0.17, 0.09, 0xb8342a); w.add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6).rotateX(PI / 2), 0.17, 0.17, 0.09, BRASS); }
  run(f, [[-0.98, 0.35, 1.24], [-0.99, 0.4, 1.1], [-1.02, 0.24, 0.9], [-1.0, 0.14, 0.72]], 0.02, INK, 6);

  // --- Le parc à cuves dans sa cuvette de brique, la passerelle de bois qui porte le brut jusqu'à l'alambic ---
  { const x0 = -1.42, x1 = -0.52, z0 = -1.42, z1 = -0.36; f.box(x1 - x0, 0.004, z1 - z0, (x0 + x1) / 2, 0.002, (z0 + z1) / 2, 0x6a5a48); for (const z of [z0, z1]) f.box(x1 - x0 + 0.05, 0.07, 0.05, (x0 + x1) / 2, 0, z, BRICK); for (const x of [x0, x1]) f.box(0.05, 0.07, z1 - z0, x, 0, (z0 + z1) / 2, BRICK); f.box(x1 - x0 + 0.06, 0.012, 0.06, (x0 + x1) / 2, 0.07, z1, 0xd8c8a8); f.box(0.06, 0.012, z1 - z0, x1, 0.07, (z0 + z1) / 2, 0xd8c8a8); }
  rivetTank(f, -1.05, -1.08, 0.3, 0.6, TANK, 0.2); rivetTank(f, -1.1, -0.6, 0.18, 0.34, dk(TANK, 1.12), 0.5); run(f, [[-1.09, 0.14, 0.6], [-1.24, 0.1, 0.2], [-1.24, 0.1, -0.3], [-1.18, 0.12, -0.5]], 0.022, INK, 5);
  { const y = 0.6, z = -0.52, x0 = -0.92, x1 = -0.5; for (const x of [-0.84, -0.56]) { for (const s of [-1, 1]) f.tube([x, 0, z + s * 0.12], [x, y, z + s * 0.07], 0.013, C.wood, false, 4); for (const h of [0.2, 0.4]) f.box(0.018, 0.018, 0.21 - h * 0.12, x, h, z, C.darkwood); f.tube([x - 0.0, 0.2, z + 0.1], [x, 0.42, z - 0.085], 0.007, C.darkwood, false, 3); } f.tube([-0.84, 0.05, z + 0.115], [-0.56, 0.55, z + 0.075], 0.008, C.darkwood, false, 3); f.tube([-0.56, 0.05, z + 0.115], [-0.84, 0.55, z + 0.075], 0.008, C.darkwood, false, 3);
    for (let k = 0; k < 6; k++) f.box(0.062, 0.014, 0.2, x0 + 0.06 + k * 0.068, y, z, dk(C.wood, 0.88 + H(k, 641) * 0.22)); f.tube([x0, y + 0.13, z + 0.1], [x1, y + 0.13, z + 0.1], 0.006, C.darkwood, false, 3); for (const x of [x0, -0.71, x1]) f.box(0.012, 0.13, 0.012, x, y, z + 0.1, C.darkwood);
    run(f, [[-0.96, 0.66, -0.88], [-0.86, 0.665, z - 0.04], [-0.38, 0.665, -0.55]], 0.03, INK, 6); for (const x of [-0.8, -0.6]) f.add(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 7).rotateZ(PI / 2), x, 0.665, z - 0.035, 0x6a6a70);
    folk(K, f, -0.68, z + 0.05, 0.4, 0x5a5a60, { y: y + 0.014, hat: 'cap', hatColor: INK, L: [-0.045, y + 0.16, 0.05] }); }

  // --- L'alambic, son feu, le chauffeur et son charbon ; la haute cheminée derrière ---
  still3(f, BRICK);
  { const x = -0.12, z = -1.32; f.box(0.24, 0.16, 0.22, x, 0, z, dk(BRICK, 0.8)); f.box(0.16, 0.14, 0.3, 0, 0.02, -1.12, dk(BRICK, 0.8)); f.wall(0.062, 0.1, 1.66, 10, x, 0.16, z, BRICK); for (const y of [0.5, 0.95, 1.4]) f.wall(0.101 - y * 0.022, 0.102 - y * 0.022, 0.02, 10, x, y, z, IRON); for (const [y, r] of [[1.6, 0.073], [1.68, 0.071]]) f.wall(r, r, 0.03, 10, x, y, z, 0xe2d8c4); f.cyl(0.085, 0.066, 0.06, 10, x, 1.8, z, dk(BRICK, 0.75)); K.smoke(...f.w(x, 1.9, z), 2); }
  f.add(new THREE.IcosahedronGeometry(0.15, 0).scale(1.15, 0.65, 0.95), -0.36, 0.01, -0.02, 0x2a2828); f.add(new THREE.IcosahedronGeometry(0.08, 0).scale(1.1, 0.7, 1), -0.22, 0, 0.06, 0x36332f);
  folk(K, f, -0.02, 0.12, PI - 0.15, 0xe8dcc0, { legs: 0x4a3a30, hat: 'cap', hatColor: 0x3a2a22, step: 0.03, L: [-0.02, 0.1, 0.05], R: [0.02, 0.13, 0.04], work: { s: 1, amp: 0.4, freq: 0.9, tool: (q) => { q.tube([0.02, 0.15, -0.02], [0.02, 0.08, 0.15], 0.006, C.wood, false, 4); q.box(0.05, 0.012, 0.06, 0.02, 0.066, 0.17, IRON); } } });

  // --- Ce qui sort : l'essence claire, l'huile dorée, le goudron ; on emplit les tonneaux ---
  f.box(0.62, 0.05, 0.05, 1.02, 0.3, -0.43, COPPER); spout(f, 0.78, -0.14, 0.33, 0xf4ecc0, false); spout(f, 1.02, -0.14, 0.33, 0xf6b030, true); spout(f, 1.26, -0.14, 0.33, 0x1e1a18, false);
  { const g = folk(K, f, 0.86, 0.06, 2.6, 0x6a4a3a, { hat: 'cap', hatColor: INK, legs: 0x3a4a5a, L: [-0.03, 0.1, 0.06], R: [0.03, 0.1, 0.06] }); keg(g, 0, 0.055, 0.085, 0.034, 0.075, CASK); }
  for (const [x, y, z] of [[0.52, 0, 0.02], [0.52, 0, 0.13], [0.42, 0, 0.07], [0.49, 0.12, 0.07]]) keg(f, x, y, z, 0.052, 0.12, CASK);

  // --- La lampisterie, le comptoir aux lampes : le maître lève sa fiole, le client compare, l'allumeur de réverbères attend ---
  lampShop(f, BRICK, PAINT, v); tasting(f, K, 0.98, 0.98, PAINT);
  { const g = folk(K, f, 0.84, 0.86, 0.1, INK, { hat: 'top', hatColor: INK, legs: 0x5a5a60, beard: [0xe8e4dc, 0.03, 0.03], L: [-0.03, 0.12, 0.05], R: [0.045, 0.21, 0.05], skin: SKIN[0], apron: WHITE }); g.wall(0.006, 0.016, 0.034, 6, 0.045, 0.215, 0.05, 0xf6b030, true); }
  folk(K, f, 1.14, 0.87, -0.2, WHITE, { hat: 'cap', hatColor: PAINT, legs: 0x4a4a52, R: [0.03, 0.13, 0.06] });
  { const g = folk(K, f, 0.82, 1.2, PI - 0.3, 0x8a4a6a, { skirt: 0x6a3a56, long: true, hair: 0x8a5a30, hat: 'brim', hatColor: 0xe8dcc0, L: [-0.045, 0.07, 0.02] }); keg(g, -0.05, 0.0, 0.03, 0.024, 0.055, 0xd8402c); }
  { const g = folk(K, f, 1.1, 1.24, PI + 0.25, 0x3a4a6a, { hat: 'cap', hatColor: INK, R: [0.05, 0.16, 0.02], legs: 0x3a3a42 }); g.tube([0.05, 0.02, 0.02], [0.05, 0.52, 0.02], 0.005, C.wood, false, 4); g.box(0.018, 0.03, 0.018, 0.05, 0.52, 0.02, 0xffc060, true); }

  // --- La charrette qui livre, le chien, les becs de gaz ---
  { const g = f.sub(0.16, 0.78, 0.14); g.box(0.36, 0.022, 0.18, -0.08, 0.1, 0, C.wood); for (const s of [-1, 1]) { g.box(0.36, 0.045, 0.012, -0.08, 0.12, s * 0.088, PAINT); disk(g, -0.12, 0.07, s * 0.105, 0.07, s, C.darkwood, C.wood, 0.014); g.tube([0.1, 0.11, s * 0.05], [0.34, 0.11, s * 0.045], 0.007, C.darkwood, false, 3); } for (const [x, z] of [[-0.19, -0.045], [-0.19, 0.045], [-0.08, -0.045], [-0.08, 0.045]]) keg(g, x, 0.122, z, 0.044, 0.1, CASK); horse(g.sub(0.3, 0), 0x7a4a30); folk(K, g, 0.05, 0, PI / 2, 0x5a4a3a, { sit: true, y: 0.16, hat: 'brim', hatColor: 0x4a3a2a, R: [0.03, 0.22, 0.07], L: [-0.03, 0.22, 0.07] }); }
  lampPost(f, 0.52, 1.2, 0.36, 0x2e3a3a); lampPost(f, -0.36, 0.66, 0.36, 0x2e3a3a); lampPost(f, -0.5, 0.0, 0.34, 0x2e3a3a);

  // --- La torchère, haubanée, au fond à droite ---
  { const x = 1.3, z = -1.3, h = 1.36; f.wall(0.03, 0.042, h, 8, x, 0, z, IRON); for (const y of [0.45, 0.9]) f.wall(0.044, 0.044, 0.02, 8, x, y, z, 0x8a5a3a); for (const a of [0.2, 2.3, 4.4]) f.tube([x + Math.cos(a) * 0.14, 0, z + Math.sin(a) * 0.14], [x, h * 0.86, z], 0.004, 0x3a3a3e, false, 3); const piv = f.w(x, h, z), q = f.on(K.sway(piv, [1, 0, 0], 0.16, 1.3), piv); q.wall(0.05, 0.034, 0.05, 7, x, h, z, IRON); flame(q.sub(x, z), h + 0.02, 0.8); }
  tree(f, -0.32, -1.36, 1.0, 0x7a9a50);
}

// ---------- Époque moderne : l'arc-en-ciel ----------

/** Les cinq coupes, de la plus lourde (en bas de la colonne, à l'intérieur de l'arche) à la plus légère */
const CUTS = [0x7a4fc8, 0x2f7fe0, 0x35b05a, 0xf8c828, 0xe8402e];
const CX = -0.86, CZ = -0.3, CR = 0.155;
/** Un point de l'arche `k`, de t = 0 (la colonne) à 1 (le pot) : une demi-ellipse, tournée en éventail autour de la colonne */
function bow(k: number, t: number): V3 {
  const rx = 0.74 + k * 0.068, ry = rx * 1.24, h0 = 0.25 + k * 0.15, a0 = PI - Math.asin(h0 / ry), a1 = Math.asin(0.3 / ry), a = a0 + (a1 - a0) * t, u = 0.92 + rx * Math.cos(a), d = 0.3 - k * 0.152;
  return [CX + u * Math.cos(d), ry * Math.sin(a), CZ + u * Math.sin(d)];
}
/** Colonne de distillation : fût clair, viroles de couleur, passerelles rondes, échelle, coiffe */
function column(f: Lean, x: number, z: number, r: number, h: number, bands: [number, number][], rings: number[], seg = 12) {
  f.cup(r + 0.03, r + 0.05, 0.07, seg, x, 0, z, 0xb8b4aa); f.wall(r, r, h, seg, x, 0.06, z, WHITE); f.ball(r, x, h + 0.06, z, WHITE, false, 1, 0.6, 1, 1);
  for (const [y, c] of bands) f.wall(r + 0.008, r + 0.008, 0.075, seg, x, y, z, c); for (const y of rings) { f.cyl(r + 0.075, r + 0.075, 0.014, seg, x, y, z, STEEL); f.add(new THREE.TorusGeometry(r + 0.072, 0.005, 3, seg).rotateX(PI / 2), x, y + 0.09, z, 0xf2c23a); for (let k = 0; k < 6; k++) f.tube([x + Math.cos(k * 1.047) * (r + 0.072), y, z + Math.sin(k * 1.047) * (r + 0.072)], [x + Math.cos(k * 1.047) * (r + 0.072), y + 0.09, z + Math.sin(k * 1.047) * (r + 0.072)], 0.004, 0xf2c23a, false, 3); }
}
/** Camion-citerne, le nez vers +x local */
function truck(f: Lean, x: number, z: number, ry: number, c: number, full = true) {
  const g = f.sub(x, z, ry); g.box(0.62, 0.03, 0.12, -0.04, 0.05, 0, 0x3a3e46); g.box(0.14, 0.15, 0.15, 0.24, 0.07, 0, c); g.plate(0.004, 0.06, 0.13, 0.312, 0.14, 0, 0x9fc8e0); g.box(0.012, 0.058, 0.126, 0.306, 0.135, 0, 0x9fc8e0); for (const s of [-1, 1]) g.box(0.07, 0.055, 0.006, 0.25, 0.135, s * 0.075, 0x9fc8e0);
  g.add(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 10).rotateZ(PI / 2).scale(1, 0.95, 1), -0.13, 0.17, 0, WHITE); g.add(new THREE.CylinderGeometry(0.088, 0.088, 0.13, 10, 1, true).rotateZ(PI / 2).scale(1, 0.95, 1), -0.13, 0.17, 0, c); if (!full) return;
  for (const u of [-0.27, -0.18, 0.02, 0.24]) for (const s of [-1, 1]) disk(g, u, 0.042, s * 0.068, 0.042, s, 0x1e1e22, PALE); for (const u of [-0.24, -0.02]) g.cup(0.026, 0.026, 0.02, 7, u, 0.245, 0, STEEL); for (const s of [-1, 1]) g.box(0.006, 0.02, 0.03, 0.312, 0.085, s * 0.05, 0xfff2c8, true);
}
/** Cheminée rayée de rouge et de blanc */
function striped(f: Lean, x: number, y: number, z: number, r: number, h: number, n: number, seg: number, c: number) { for (let k = 0; k < n; k++) f.wall(r * (1 - ((k + 1) * 0.28) / n), r * (1 - (k * 0.28) / n), h / n, seg, x, y + (k * h) / n, z, k % 2 ? WHITE : c); }

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TRIM = [0xf2b632, 0x35a0a8, 0xe87a3a][v], RED = 0xd84a3e, GRAVEL = 0xd4cab4, ASPH = 0x5d6169;
  ground(f, -0.62, -0.75, 0.78, 0.68, GRAVEL, 651, 0.001, 22, 3); ground(f, 0.98, -0.32, 0.42, 0.82, GRAVEL, 652, 0.002, 20, 3); ground(f, -0.95, 0.62, 0.44, 0.3, GRAVEL, 653, 0.003, 16, 3);
  f.box(2.5, 0.006, 0.32, 0.2, 0, 1.2, ASPH); for (let k = 0; k < 9; k++) mark(f, -0.92 + k * 0.28, 1.2, 0.13, 0.02, WHITE, 0.0075); f.box(0.5, 0.005, 0.5, 0.74, 0, 0.84, ASPH);

  // --- Le brut arrive, noir : la grande cuve, le four qui le chauffe, le tuyau noir jusqu'au pied de la colonne ---
  { const x = -1.02, z = -1.08, r = 0.34; f.wall(r, r, 0.44, 16, x, 0.03, z, 0x2e2c32); f.cup(r + 0.03, r + 0.05, 0.03, 16, x, 0, z, 0xb8b4aa); f.wall(0.03, r + 0.012, 0.07, 16, x, 0.47, z, 0x4a4850); f.wall(r + 0.006, r + 0.006, 0.05, 16, x, 0.38, z, WHITE); for (const a of [0.75, 0.15]) { const g = f.sub(x, z, a); if (a > 0.5) { g.add(new THREE.CircleGeometry(0.055, 8), 0, 0.2, r + 0.004, WHITE); g.add(new THREE.CircleGeometry(0.056, 3, PI / 2 - PI / 3 + PI / 6 - PI / 6), 0, 0.262, r + 0.0045, WHITE); } else rungs(g, 0, 0.03, 0.5, r + 0.012, 8, PALE); } }
  { const x = -0.2, z = -1.12; f.box(0.5, 0.36, 0.36, x, 0, z, 0xc0583f); specks(f, x - 0.25, x + 0.25, 0.04, 0.3, z + 0.181, 12, 0xc0583f, 661); for (const y of [0.13, 0.36]) f.box(0.53, 0.035, 0.39, x, y, z, STEEL); for (const d of [-0.14, 0, 0.14]) { f.plate(0.09, 0.07, 0.012, x + d, 0.03, z + 0.182, 0xff7a2a, true); f.plate(0.05, 0.03, 0.014, x + d, 0.04, z + 0.182, 0xffd070, true); }
    for (const d of [-0.13, 0.13]) { striped(f, x + d, 0.39, z, 0.05, 0.78, 6, 9, RED); f.wall(0.045, 0.04, 0.03, 9, x + d, 1.17, z, 0x3c3c40); K.smoke(...f.w(x + d, 1.24, z), 2); } }
  run(f, [[-0.76, 0.07, -0.88], [-0.46, 0.07, -0.88], [-0.46, 0.07, -1.0]], 0.032, 0x1e1a18, 6); run(f, [[-0.06, 0.07, -0.95], [-0.06, 0.07, -0.62], [-0.72, 0.07, -0.62], [-0.8, 0.1, -0.42]], 0.032, 0x1e1a18, 6);

  // --- La colonne et l'arc-en-ciel : le plus léger sort le plus haut ---
  column(f, CX, CZ, CR, 1.62, CUTS.map((c, k) => [0.25 + k * 0.15 - 0.037, c]), [1.08, 1.42]); { const g = f.sub(CX, CZ, -0.5); rungs(g, 0, 0.06, 1.4, CR + 0.02, 18, STEEL); } f.box(0.03, 0.03, 0.03, CX, 1.77, CZ, 0xff4a3a, true);
  const N = 15; CUTS.forEach((c, k) => { const pts = Array.from({ length: N + 1 }, (_, i) => bow(k, i / N)); f.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), N, 0.03, 6), 0, 0, 0, c, 'neon'); for (const t of [0.1, 0.9]) { const a = bow(k, t - 0.012), b = bow(k, t + 0.012); f.tube(a, b, 0.042, STEEL, false, 6); } });
  // la colonne est tournée avec son nuage : le gaz part vers la sphère et la torchère
  run(f, [[CX, 1.7, CZ], [CX + 0.02, 1.8, CZ - 0.12], [CX + 0.04, 1.72, -0.62], [CX + 0.05, 0.62, -0.7]], 0.022, PALE, 5);

  // --- Les cinq pots où il tombe, chacun de sa couleur, l'échelle et le peintre en bâtiment qui rafraîchit le jaune ---
  CUTS.forEach((c, k) => { const [x, , z] = bow(k, 1), r = 0.118; f.cup(r + 0.012, r + 0.02, 0.02, 12, x, 0, z, 0xb8b4aa); f.wall(r, r, 0.22, 12, x, 0.02, z, WHITE); f.wall(r + 0.003, r + 0.003, 0.11, 12, x, 0.07, z, c); f.wall(r + 0.008, r + 0.008, 0.02, 12, x, 0.232, z, STEEL); f.wall(0.034, r, 0.05, 12, x, 0.245, z, c); f.wall(0.045, 0.045, 0.03, 7, x, 0.285, z, STEEL); });

  // --- La sphère de gaz sur ses pieds, la torchère rayée ---
  { const x = 0.42, z = -1.12, r = 0.2; f.ball(r, x, 0.32, z, WHITE, false, 1, 1, 1, 1); f.wall(r + 0.004, r + 0.004, 0.03, 12, x, 0.305, z, TRIM); for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.3; f.tube([x + Math.cos(a) * 0.2, 0, z + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.17, 0.32, z + Math.sin(a) * 0.17], 0.012, STEEL, false, 4); } run(f, [[x, 0.52, z], [x, 0.62, z], [x + 0.3, 0.62, z - 0.06], [1.27, 0.62, -1.28]], 0.016, PALE, 4); run(f, [[-0.81, 0.62, -0.7], [-0.5, 0.62, -0.82], [0.3, 0.62, -0.9], [x, 0.62, z]], 0.016, PALE, 4); }
  { const x = 1.28, z = -1.28, h = 1.78; striped(f, x, 0, z, 0.052, h, 8, 9, RED); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; f.tube([x + Math.cos(a) * 0.15, 0, z + Math.sin(a) * 0.15], [x + Math.cos(a) * 0.03, 1.05, z + Math.sin(a) * 0.03], 0.009, STEEL, false, 4); } for (const y of [0.35, 0.7]) f.add(new THREE.TorusGeometry(0.15 - y * 0.11, 0.006, 3, 6).rotateX(PI / 2), x, y, z, STEEL);
    const piv = f.w(x, h, z), q = f.on(K.sway(piv, [1, 0, 0], 0.16, 1.3), piv); q.wall(0.055, 0.04, 0.05, 8, x, h, z, 0x3c3c40); flame(q.sub(x, z), h + 0.02, 1); K.smoke(...f.w(x, h + 0.5, z), 2); }

  // --- Le poste de chargement sous son auvent, un camion qui boit, un autre sur la route ---
  { const x = 0.74, z = 0.86; for (const s of [-1, 1]) for (const d of [-1, 1]) f.box(0.026, 0.4, 0.026, x + s * 0.36, 0, z + d * 0.17, WHITE); f.box(0.86, 0.045, 0.46, x, 0.4, z, TRIM); f.box(0.88, 0.018, 0.48, x, 0.445, z, WHITE); for (const d of [-0.2, 0.2]) f.shell('trlbd', 0.2, 0.008, 0.07, x + d, 0.395, z, 0xfff4d8, true); f.plate(0.2, 0.012, 0.07, x, 0.393, z, 0xfff4d8, true); truck(f, x + 0.02, z, 0, CUTS[1]); run(f, [[1.12, 0.12, 0.42], [1.12, 0.36, 0.5], [0.7, 0.36, 0.72], [0.62, 0.34, z], [0.62, 0.26, z]], 0.014, CUTS[1], 5); }
  truck(f, -0.42, 1.2, PI, CUTS[4]);
  folk(K, f, 0.98, 1.05, -2.5, 0xf28a3c, { hat: 'helmet', hatColor: 0xf2c23a, legs: 0xf28a3c, L: [-0.045, 0.2, 0.03] });

  // --- La salle de contrôle : le bandeau vitré, le toit à la couleur de la maison, l'enseigne à la goutte ---
  { const g = f.sub(-1.06, 0.66, 0.0); g.box(0.6, 0.28, 0.34, 0, 0, 0, WHITE); g.plate(0.42, 0.1, 0.01, -0.06, 0.13, 0.171, LIT, true); g.sub(0, 0, PI / 2).plate(0.26, 0.1, 0.01, 0, 0.13, 0.301, LIT, true); for (let k = 0; k < 5; k++) g.plate(0.008, 0.1, 0.014, -0.27 + k * 0.105, 0.13, 0.171, 0x4a4e54); g.plate(0.08, 0.17, 0.012, 0.22, 0, 0.171, 0x3a4a5a); g.box(0.66, 0.035, 0.4, 0, 0.28, 0, TRIM); g.box(0.16, 0.05, 0.12, -0.14, 0.315, -0.06, PALE); g.cyl(0.006, 0.006, 0.26, 4, 0.22, 0.31, -0.1, PALE);
    g.box(0.02, 0.1, 0.02, 0.1, 0.315, 0.1, STEEL); g.add(new THREE.CylinderGeometry(0.09, 0.09, 0.024, 12).rotateX(PI / 2), 0.1, 0.48, 0.1, WHITE); g.ball(0.035, 0.1, 0.468, 0.114, INK, false, 1, 1, 0.3); g.add(new THREE.ConeGeometry(0.031, 0.06, 5).scale(1, 1, 0.3), 0.1, 0.515, 0.114, INK); }

  // --- Le peintre du dimanche devant l'arche : le chevalet, la toile où elle est déjà, les curieux ---
  { const g = f.sub(-0.12, 0.6, PI + 0.12); g.tube([-0.07, 0, 0.16], [-0.01, 0.27, 0.2], 0.006, C.wood, false, 3); g.tube([0.07, 0, 0.16], [0.01, 0.27, 0.2], 0.006, C.wood, false, 3); g.tube([0, 0, 0.3], [0, 0.26, 0.2], 0.006, C.wood, false, 3); g.box(0.19, 0.15, 0.01, 0, 0.09, 0.172, 0xfaf6ea);
    for (const s of [-1]) CUTS.forEach((c, k) => g.add(new THREE.RingGeometry(0.03 + k * 0.009, 0.039 + k * 0.009, 7, 1, 0, PI).rotateY(PI), 0, 0.115, 0.172 + s * 0.0065, c));
    folk(K, g, 0.02, 0.03, 0.05, 0x5a7ab8, { legs: 0xe8dcc0, hat: 'brim', hatColor: 0xe8c878, beard: [0x8a5a30, 0.022], L: [-0.055, 0.12, 0.05], R: [0.03, 0.15, 0.08], work: { s: 1, amp: 0.16, freq: 1.3, tool: (q) => { q.tube([0.03, 0.15, 0.08], [0.02, 0.165, 0.125], 0.004, C.darkwood, false, 3); } } }); g.add(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 7), -0.06, 0.125, 0.07, C.wood); [0, 2, 4].forEach((k, i) => g.box(0.012, 0.006, 0.012, -0.075 + i * 0.016, 0.129, 0.07, CUTS[k]));
    folk(K, f, 0.16, 0.76, -2.4, 0xf2c23a, { skirt: 0x3a8a9a, long: true, hair: 0x4a2a1a, R: [0.02, 0.15, 0.04] }); folk(K, at(f, 0.27, 0, 0.72, -2.5, 0.72), 0, 0, 0, RED, { legs: 0x3a5a9a, R: [0.045, 0.23, 0.05], hair: 0xc8602a }); }
  // au pied de l'arc-en-ciel, il y a un trésor : quelqu'un creuse, il a déjà un beau trou, un vieux coffre et une vieille botte
  { const g = f.sub(1.25, 0.17, -0.5); g.add(new THREE.CircleGeometry(0.1, 9).rotateX(-PI / 2).scale(1.2, 1, 0.8), 0, 0.007, 0, 0x4a3626); g.add(new THREE.RingGeometry(0.095, 0.13, 9).rotateX(-PI / 2).scale(1.2, 1, 0.8), 0, 0.009, 0, 0x8a6a48); g.add(new THREE.IcosahedronGeometry(0.075, 0).scale(1.2, 0.8, 1), 0.06, 0.02, -0.14, 0x8a6a48); g.add(new THREE.IcosahedronGeometry(0.05, 0), -0.04, 0.0, -0.16, 0x9a7a54);
    folk(K, g, -0.02, 0.03, 0.5, 0x3a8a4a, { y: -0.06, legs: 0x3a5a3a, hat: 'top', hatColor: 0x2f7a3e, beard: [0xd8602a, 0.03, 0.025], L: [-0.02, 0.06, 0.05], R: [0.02, 0.09, 0.04], work: { s: 1, amp: 0.45, freq: 1, tool: (q) => { q.tube([0.02, 0.12, -0.02], [0.02, 0.03, 0.13], 0.006, C.wood, false, 4); q.box(0.045, 0.01, 0.05, 0.02, 0.018, 0.15, IRON); } } }); g.box(0.035, 0.014, 0.06, 0.13, 0.002, 0.05, 0x4a3226); g.box(0.03, 0.05, 0.026, 0.13, 0.002, 0.03, 0x4a3226); }
  // la passerelle des petits tuyaux derrière la colonne, le grillage du fond
  { for (const x of [-0.5, 0.0]) { for (const d of [-0.06, 0.06]) f.box(0.018, 0.34, 0.018, x + 0.18, 0, -0.72 + d, STEEL); f.box(0.022, 0.018, 0.17, x + 0.18, 0.33, -0.72, STEEL); f.box(0.022, 0.018, 0.17, x + 0.18, 0.24, -0.72, STEEL); } for (let k = 0; k < 4; k++) f.tube([-0.7, 0.364, -0.78 + k * 0.04], [0.34, 0.364, -0.78 + k * 0.04], 0.013, [PALE, TRIM, 0xe8e4da, 0x8ab0c8][k], false, 4); }
  for (let k = 0; k < 8; k++) { const x = -1.42 + k * 0.4; f.box(0.014, 0.17, 0.014, x, 0, -1.45, PALE); if (k < 7) for (const y of [0.05, 0.105, 0.16]) f.box(0.4, 0.005, 0.005, x + 0.2, y, -1.45, PALE); }
  // deux opérateurs : l'un tourne une vanne, l'autre pointe la colonne sur son plan
  { const g = f.sub(-0.44, -0.12, 0.5); g.wall(0.012, 0.012, 0.13, 5, 0, 0, 0, STEEL); g.add(new THREE.TorusGeometry(0.045, 0.008, 3, 9).rotateX(PI / 2), 0, 0.135, 0, RED); folk(K, g, 0, 0.1, PI, 0xf28a3c, { hat: 'helmet', hatColor: 0xf2c23a, legs: 0x3a5a8a, L: [-0.045, 0.14, 0.08], R: [0.045, 0.14, 0.08] }); }
  { const g = folk(K, f, -0.62, 0.26, -2.7, WHITE, { hat: 'helmet', hatColor: WHITE, legs: 0x3a4a6a, L: [-0.02, 0.12, 0.06], R: [0.06, 0.21, 0.03] }); g.box(0.07, 0.004, 0.05, -0.02, 0.128, 0.075, 0x9fd0f0); }
  // les abords : fûts des cinq couleurs, réverbères, haie, arbre
  CUTS.forEach((c, k) => keg(f, 0.3 + (k % 3) * 0.075, 0, 0.12 + Math.floor(k / 3) * 0.075, 0.034, 0.09, c)); for (const [x, z] of [[-0.66, 0.98], [0.22, 0.98], [1.36, 0.98], [0.36, -0.62]]) lampPost(f, x, z, 0.4, 0x4a4e56, 0xfff2cc); for (let k = 0; k < 5; k++) f.ball(0.075, -1.36 + k * 0.15, 0.04, 0.92 + (k % 2) * 0.02, dk(LEAF, 0.95 + H(k, 671) * 0.2), false, 1.1, 0.85, 1); tree(f, 1.34, 0.56, 1.1);
}

// ---------- Âge futuriste : la lampe à lave ----------

/** Voiture volante décapotable, le nez vers +z local : coque ronde, jupe de lumière, pare-brise, ailerons, son pilote si `driver` */
export function hover(f0: Lean, x: number, y: number, z: number, ry: number, k: number, c: number, neon: number, driver?: number, full = true) {
  const f = at(f0, x, y, z, ry, k); f.add(new THREE.SphereGeometry(1, 9, 4, 0, PI * 2, 0, PI / 2).scale(0.085, 0.05, 0.16), 0, 0.02, 0, c); f.add(new THREE.CylinderGeometry(1, 0.86, 0.022, 9, 1, true).scale(0.085, 1, 0.16), 0, 0.01, 0, neon, 'neon'); f.add(new THREE.CircleGeometry(1, 9).rotateX(PI / 2).scale(0.072, 1, 0.136), 0, 0, 0, 0x3a424e);
  f.add(new THREE.SphereGeometry(1, 7, 2, 0, PI, 0, PI / 2).scale(0.058, 0.055, 0.045), 0, 0.058, 0.03, 0xbfe8f6); f.box(0.09, 0.014, 0.1, 0, 0.056, -0.025, 0x2e343e); if (!full) return;
  for (const s of [-1, 1]) { f.add(new THREE.BoxGeometry(0.008, 0.045, 0.07).rotateX(-0.35), s * 0.062, 0.07, -0.12, c); f.add(new THREE.CylinderGeometry(0.02, 0.026, 0.07, 7).rotateX(PI / 2), s * 0.09, 0.026, -0.1, WHITE); f.add(new THREE.CircleGeometry(0.016, 6).rotateY(PI), s * 0.09, 0.026, -0.1365, neon, 'neon'); f.box(0.026, 0.012, 0.01, s * 0.036, 0.026, 0.146, 0xfff2c8, true); }
  if (driver !== undefined) { f.shell('b', 0.05, 0.05, 0.034, 0, 0.062, -0.02, driver); f.shell('b', 0.032, 0.034, 0.032, 0, 0.112, -0.02, SKIN[1]); f.shell('b', 0.036, 0.016, 0.036, 0, 0.142, -0.022, driver); }
}
/** Bulle de lave : une goutte de lumière à peine étirée */
const lava = (f: Lean, x: number, y: number, z: number, r: number, c: number, sy = 1.15) => f.add(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1), x, y, z, c, 'neon');
/** Profil du verre de la lampe : rayon, hauteur */
const VASE: [number, number][] = [[0.3, 0.46], [0.43, 0.78], [0.455, 1.0], [0.4, 1.32], [0.29, 1.66], [0.21, 1.86]];
const LX = 0.02, LZ = -0.5, RUGS = [0x8a4ad0, 0xe87a3a, 0xd84a8a];
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), LAVA = [0xffb23c, 0xff7ab4, 0x7affc0][v], LAVA2 = [0xffec7a, 0xffc08a, 0xdcff8a][v], DEEP = [0xc07cf4, 0x8c82fa, 0x62b0f4][v], MID = [0xff82cc, 0xcc90ff, 0x74dcf8][v], NEON = [0x5ae0ff, 0xffd04a, 0xff8ad8][v], HULL = 0xf0f2f6, METAL = 0xc4ccd6, DARK = 0x323a46, OUT = [0xffb03a, 0x5ad8ff, 0xff7ac0];
  // le sol : le parvis rond, sa bague de lumière, les allées ; l'herbe ailleurs
  disc(f, LX, 0.009, LZ, 0.86, 28, 0xd4dae2); disc(f, LX, 0.013, LZ, 0.84, 28, NEON, 0.822, 'neon'); disc(f, LX, 0.013, LZ, 0.7, 24, 0xbcc6d2, 0.6); ground(f, 0.0, 0.78, 0.76, 0.5, 0xd4dae2, 681, 0.004, 24, 4); mark(f, 0.0, 1.36, 0.3, 0.2, 0xd4dae2, 0.004);

  // --- La lampe : le pied de métal, le verre (sa paroi du fond, en lumière), le liquide qui passe du violet au rose, la coiffe ---
  const l = f.sub(LX, LZ); turned(l, [[0.56, 0], [0.5, 0.06], [0.3, 0.3], [0.27, 0.36], [0.33, 0.46]], 18, 0, 0, 0, METAL); for (const [r, y] of [[0.532, 0.03], [0.284, 0.35]]) l.wall(r, r, 0.016, 18, 0, y, 0, NEON, 'neon'); for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39; l.sub(0, 0, a).add(new THREE.PlaneGeometry(0.05, 0.13).rotateX(-0.7), 0, 0.19, 0.405, k % 2 ? LIT : dk(METAL, 0.7), k % 2 ? true : false); }
  for (const [i, j, c] of [[0, 2, DEEP], [2, 3, MID], [3, 5, [0xffc4b4, 0xffc4ea, 0xb4f8e8][v]]]) l.add(new THREE.LatheGeometry(VASE.slice(i, j + 1).map(([r, y]) => new THREE.Vector2(r, y)), 18).scale(-1, 1, 1), 0, 0, 0, c, 'neon'); disc(l, 0, 0.465, 0, 0.3, 14, LAVA2, 0, 'neon');
  // (le verre lui-même : quelques lames claires, pour qu'on le devine sans cacher les bulles)
  for (const a of [-1.15, 0.05, 1.45, 2.6]) for (let k = 0; k + 1 < VASE.length; k++) { const A = pol(a + LX, VASE[k][0], VASE[k][1]), B = pol(a + LX, VASE[k + 1][0], VASE[k + 1][1]); l.tube(A, B, 0.008, 0xe8f6ff, false, 3); }
  l.wall(0.47, 0.47, 0.02, 18, 0, 0.99, 0, METAL); turned(l, [[0.225, 1.84], [0.225, 1.9], [0.15, 2.06], [0.13, 2.12]], 16, 0, 0, 0, METAL); disc(l, 0, 2.12, 0, 0.13, 12, DARK); l.wall(0.23, 0.23, 0.014, 16, 0, 1.88, 0, NEON, 'neon'); l.cyl(0.006, 0.006, 0.16, 4, 0, 2.12, 0, METAL); l.ball(0.022, 0, 2.29, 0, 0xff4a3a, true);
  // les bulles : la flaque du fond, celles qui montent d'un côté et redescendent de l'autre, en deux rondes
  lava(l, 0.02, 0.53, 0, 0.2, LAVA, 0.6); lava(l, -0.05, 1.74, 0.0, 0.1, LAVA2, 0.8);
  for (const [cy, r, dir, set] of [[0.96, 0.23, 0.045, [[0.2, 0.15], [2.1, 0.11], [3.5, 0.08], [4.9, 0.1]]], [1.42, 0.16, -0.06, [[1.2, 0.11], [3.3, 0.075], [4.8, 0.055]]]] as [number, number, number, number[][]][]) { const piv = l.w(0, cy, 0), g = l.on(K.turn(piv, [0.35, 0, 1], dir), piv); g.box(0.02, 0.02, 0.02, 0, cy - 0.01, 0, LAVA); set.forEach(([a, q], k) => lava(g, Math.cos(a) * r, cy + Math.sin(a) * r, 0, q, k % 2 ? LAVA2 : LAVA)); }

  // --- Le brut arrive noir, par son tube de verre, de la sphère sombre ; un petit robot le pousse à la vanne ---
  { const x = -1.1, z = -1.0; f.ball(0.27, x, 0.36, z, 0x26242c, false, 1, 1, 1, 1); f.wall(0.276, 0.276, 0.03, 14, x, 0.345, z, NEON, 'neon'); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.5; f.tube([x + Math.cos(a) * 0.26, 0, z + Math.sin(a) * 0.26], [x + Math.cos(a) * 0.2, 0.3, z + Math.sin(a) * 0.2], 0.014, HULL, false, 4); } f.cup(0.05, 0.07, 0.05, 8, x, 0.61, z, HULL);
    run(f, [[x + 0.16, 0.16, z + 0.12], [x + 0.36, 0.12, z + 0.24], [-0.5, 0.12, -0.62]], 0.05, 0xcfe8f2, 7); for (const t of [0.15, 0.5, 0.85]) f.add(new THREE.CylinderGeometry(0.056, 0.056, 0.02, 8).rotateZ(PI / 2).rotateY(-0.42), -0.74 + t * 0.24, 0.12, -0.76 + t * 0.14, DARK); }

  // --- Trois tubes redescendent de la coiffe, chacun sa couleur, vers trois sphères de verre pleines de lumière ---
  OUT.forEach((c, k) => { const x = [1.12, 1.16, 0.86][k], z = [-1.14, -0.5, 0.04][k], a = Math.atan2(x - LX, z - LZ), A = pol(a, 0.15, 2.0), B: V3 = [x - LX, 0.62, z - LZ]; const curve = new THREE.CatmullRomCurve3([A, [A[0] + Math.sin(a) * 0.22, 2.06, A[2] + Math.cos(a) * 0.22], [A[0] + (B[0] - A[0]) * 0.72, 1.62, A[2] + (B[2] - A[2]) * 0.72], [B[0], 1.05, B[2]], B].map((q) => new THREE.Vector3(...(q as V3)))); l.add(new THREE.TubeGeometry(curve, 13, 0.024, 6), 0, 0, 0, c, 'neon');
    f.ball(0.19, x, 0.42, z, c, 'neon', 1, 1, 1, 1); f.wall(0.196, 0.196, 0.05, 12, x, 0.395, z, HULL); f.wall(0.05, 0.075, 0.05, 8, x, 0.58, z, HULL); for (let i = 0; i < 3; i++) { const b = i * 2.094 + 0.4; f.tube([x + Math.cos(b) * 0.2, 0, z + Math.sin(b) * 0.2], [x + Math.cos(b) * 0.17, 0.4, z + Math.sin(b) * 0.17], 0.013, HULL, false, 4); } });

  // --- La station-service en l'air : la voiture qui boit au bout de son tuyau, le robot qui lui lave le pare-brise ; la suivante attend ---
  { const x = 1.02, z = 0.86, y = 0.5; f.wall(0.03, 0.06, y, 8, x, 0, z, HULL); f.cyl(0.25, 0.2, 0.03, 16, x, y, z, HULL); f.wall(0.253, 0.253, 0.012, 16, x, y + 0.012, z, NEON, 'neon'); disc(f, x, y + 0.031, z, 0.2, 14, DARK, 0.16); f.wall(0.014, 0.018, 0.3, 6, x + 0.17, y + 0.03, z - 0.13, HULL); f.box(0.07, 0.05, 0.05, x + 0.17, y + 0.33, z - 0.13, OUT[0], 'neon'); hover(f, x - 0.02, y + 0.09, z + 0.03, 0.75, 1.15, [0xe8483a, 0x3a8ae0, 0x3ab07a][v], NEON, 0xf2c23a); run(f, [[x + 0.17, y + 0.24, z - 0.12], [x + 0.13, y + 0.12, z - 0.14], [x - 0.02, y + 0.16, z - 0.1]], 0.01, INK, 5);
    { const g = at(f, x - 0.18, y + 0.03, z + 0.12, 1.4); g.cup(0.026, 0.034, 0.06, 8, 0, 0, 0, HULL); g.ball(0.032, 0, 0.09, 0, HULL); g.plate(0.036, 0.014, 0.006, 0, 0.086, 0.028, NEON, 'neon'); g.tube([0.026, 0.05, 0], [0.05, 0.12, 0.06], 0.006, METAL, false, 3); g.box(0.04, 0.014, 0.014, 0.05, 0.12, 0.07, 0xf2c23a); } hover(f, 0.62, 0.3, 1.24, 1.9, 1.1, 0xf4f0e6, OUT[1], 0x8a5ad8); }

  // --- Devant la lampe, tout le monde est assis : les ingénieurs, le livreur, la directrice venue les gronder, et le robot ---
  { const RUG = RUGS[v]; for (const [r, c, y] of [[0.44, RUG, 0.009], [0.36, dk(RUG, 1.35), 0.012], [0.27, RUG, 0.015], [0.16, LAVA2, 0.018]]) disc(f, -0.12, y, 0.72, r, 20, c);
    const pouf = (x: number, z: number, c: number) => { f.wall(0.05, 0.062, 0.03, 9, x, 0.004, z, c); f.wall(0.036, 0.05, 0.022, 9, x, 0.034, z, dk(c, 1.12)); disc(f, x, 0.056, z, 0.036, 9, dk(c, 1.2)); }, face = (x: number, z: number) => Math.atan2(LX - x, LZ - z);
    for (const [x, z, c, body, hair, lg] of [[-0.42, 0.62, 0xf2c23a, WHITE, 0x4a2a1a, 0], [-0.2, 0.54, 0x3ac0a0, WHITE, 0xd8b060, 1], [0.05, 0.56, 0xe8604a, 0xf28a2a, 0x2a2020, 0], [-0.3, 0.84, 0x5a8af0, 0x5a8af0, 0xc8602a, 1], [0.14, 0.8, 0xf28ac0, WHITE, 0x8a8a8a, 0]]) { pouf(x, z, c); folk(K, f, x, z, face(x, z), body, { sit: true, y: 0.056, legs: 0x3a4a6a, hair, long: !!lg, L: [-0.034, 0.08, 0.05], R: [0.034, 0.08, 0.05] }); }
    { const g = folk(K, f, -0.08, 0.98, face(-0.08, 0.98), 0x2a3a5a, { legs: 0x2a3a5a, long: true, hair: 0xe8e4dc, L: [-0.05, 0.06, 0.02], R: [0.045, 0.06, 0.02] }); g.add(new THREE.PlaneGeometry(0.05, 0.07).rotateX(-PI / 2), 0.09, 0.012, 0.05, WHITE); }
    { const g = f.sub(-0.56, 0.86, face(-0.56, 0.86)); g.cup(0.045, 0.05, 0.09, 8, 0, 0, 0, HULL); g.ball(0.048, 0, 0.13, 0, HULL); g.plate(0.055, 0.02, 0.008, 0, 0.128, 0.042, NEON, 'neon'); g.box(0.12, 0.006, 0.09, 0, 0.09, 0.075, METAL); for (const s of [-1, 1]) g.cup(0.014, 0.012, 0.03, 6, s * 0.03, 0.096, 0.08, OUT[s > 0 ? 1 : 0]); } }
  // la salle de contrôle, vide : les écrans clignotent, les chaises sont reculées
  { const g = f.sub(-1.1, 0.42, 0.0); g.cup(0.3, 0.32, 0.05, 14, 0, 0, 0, METAL); g.add(new THREE.CylinderGeometry(0.29, 0.29, 0.2, 9, 1, true, PI * 0.72, PI * 1.12), 0, 0.15, 0, 0xcfe8f2); g.add(new THREE.CylinderGeometry(0.29, 0.29, 0.2, 9, 1, true, PI * 0.72, PI * 1.12).scale(-1, 1, 1).rotateY(-0.88), 0, 0.15, 0, 0xe2eef6); g.cyl(0.33, 0.31, 0.03, 14, 0, 0.25, 0, HULL); g.wall(0.332, 0.332, 0.012, 14, 0, 0.258, 0, NEON, 'neon'); for (let k = 0; k < 3; k++) { const q = g.sub(0, 0, -2.2 + k * 0.72 + 0.9); q.box(0.16, 0.08, 0.05, 0, 0.05, -0.2, DARK); q.plate(0.13, 0.07, 0.006, 0, 0.14, -0.2, OUT[k], 'neon'); } g.cup(0.03, 0.03, 0.05, 7, 0.05, 0.05, 0.08, 0xf2c23a); g.box(0.05, 0.05, 0.012, 0.05, 0.1, 0.05, 0xf2c23a); for (let k = 0; k < 5; k++) g.ball(0.06, Math.cos(k * 1.26) * 0.18, 0.3, Math.sin(k * 1.26) * 0.18, dk(LEAF, 0.95 + H(k, 691) * 0.25), false, 1.1, 0.7, 1); }
  // l'étal de souvenirs : les mêmes, à emporter ; l'enfant qui la veut, sa mère qui compte
  { const g = f.sub(-0.72, 1.2, 0.1); g.box(0.34, 0.1, 0.13, 0, 0, 0, HULL); g.box(0.37, 0.016, 0.16, 0, 0.1, 0, OUT[2]); for (const s of [-1, 1]) g.cyl(0.007, 0.007, 0.3, 4, s * 0.16, 0.1, -0.06, METAL); for (let k = 0; k < 6; k++) g.add(new THREE.BoxGeometry(0.064, 0.01, 0.19).rotateX(0.22), -0.16 + k * 0.064, 0.41, 0, k % 2 ? HULL : RUGS[v]); for (let k = 0; k < 5; k++) { const x = -0.13 + k * 0.065, c = [LAVA, 0x5ad8ff, 0xff7ac0, 0xa8f05a, 0xb48aff][k]; g.wall(0.012, 0.02, 0.022, 6, x, 0.116, 0.02, METAL); g.wall(0.018, 0.013, 0.026, 6, x, 0.138, 0.02, c, 'neon'); g.wall(0.008, 0.018, 0.034, 6, x, 0.164, 0.02, c, 'neon'); g.cup(0.009, 0.01, 0.01, 5, x, 0.198, 0.02, METAL); }
    folk(K, g, 0.0, -0.1, 0, 0x3ac0a0, { hat: 'cap', hatColor: 0x3ac0a0, R: [0.05, 0.16, 0.05] }); folk(K, g, 0.12, 0.2, PI + 0.3, 0xe8a03a, { long: true, hair: 0x5a3a22, skirt: 0x7a4a9a, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] }); folk(K, at(g, -0.02, 0, 0.17, PI, 0.7), 0, 0, 0, 0xe8604a, { legs: 0x3a5a9a, R: [0.05, 0.24, 0.05], L: [-0.05, 0.24, 0.05] }); }
  // la lampe a une porte et trois marches ; l'agent d'entretien, lui, est resté à son échelle, le nez en l'air
  { const g = f.sub(LX, LZ, 0.42); g.box(0.2, 0.2, 0.16, 0, 0, 0.42, HULL); g.plate(0.1, 0.15, 0.01, 0, 0.02, 0.501, LIT, true); g.box(0.24, 0.022, 0.2, 0, 0.2, 0.42, METAL); for (let k = 0; k < 2; k++) g.box(0.16, 0.022 - k * 0.01, 0.05, 0, 0, 0.525 + k * 0.045, dk(METAL, 0.9)); }
  { const g = f.sub(LX, LZ, -0.75); for (const s of [-1, 1]) g.tube([s * 0.03, 0.02, 0.68], [s * 0.03, 0.8, 0.455], 0.007, 0xf2c23a, false, 4); for (let k = 1; k < 10; k++) g.box(0.06, 0.007, 0.007, 0, 0.02 + k * 0.078, 0.68 - k * 0.0225, 0xf2c23a); folk(K, g, 0, 0.6, PI, 0x5a8af0, { y: 0.3, legs: 0x5a8af0, hat: 'cap', hatColor: 0xf2c23a, L: [-0.03, 0.44, 0.06], R: [0.05, 0.52, 0.05] }); }
  // les arbres ronds, les bornes, les fleurs
  tree(f, -1.3, 1.02, 1.15); tree(f, -1.24, -0.44, 0.9, 0x8ab85a); tree(f, 0.44, -1.32, 0.8); tree(f, -0.55, -1.34, 0.95, 0x8ab85a); tree(f, 1.36, 0.36, 0.95, 0x8ab85a); for (const [x, z] of [[-0.74, 0.36], [0.72, 0.36], [-0.7, 1.26], [0.32, 1.36]]) { f.wall(0.016, 0.02, 0.15, 6, x, 0, z, HULL); f.wall(0.021, 0.021, 0.03, 6, x, 0.12, z, NEON, 'neon'); } flowers(f, -1.14, 0.02, 0.98, 6, 0.4, 693);
}

// ---------- De loin ----------

function far(q: Parts, age: number, v: number) {
  const f = new Lean(q);
  if (age === 3) {
    const PAINT = [0x2c5a86, 0x9a342c, 0x2f6a48][v], BRICK = [0xb0604a, 0xa8674e, 0x9c544a][v], TANK = [0x6a5242, 0x5a5a5e, 0x6e4a3a][v];
    ground(f, 0.12, 0.1, 1.28, 0.52, 0xa8957a, 601, 0.003, 10, 3.2); ground(f, 0.05, -0.62, 1.1, 0.62, 0x9a866a, 602, 0.009, 10, 3); f.box(0.96, 0.07, 1.1, -0.97, 0, -0.89, BRICK); for (const [x, z, r, h] of [[-1.05, -1.08, 0.3, 0.63], [-1.1, -0.6, 0.18, 0.37]]) { f.wall(r, r, h, 9, x, 0, z, TANK); f.wall(0.03, r + 0.02, 0.08, 9, x, h, z, dk(TANK, 0.8)); }
    f.box(0.46, 0.03, 0.2, -0.7, 0.6, -0.52, C.wood); for (const x of [-0.84, -0.56]) f.box(0.03, 0.6, 0.16, x, 0, -0.52, C.wood); f.tube([-0.9, 0.665, -0.6], [-0.38, 0.665, -0.55], 0.035, INK, false, 4);
    const s = f.sub(SX, SZ); s.wall(0.45, 0.48, 0.37, 9, 0, 0, 0, BRICK); s.cyl(0.485, 0.47, 0.04, 9, 0, 0.36, 0, 0xd8c8a8); s.plate(0.2, 0.18, 0.02, 0, 0.05, 0.45, 0xff7a2a, true); turned(s, [[0.36, 0.4], [0.465, 0.64], [0.43, 0.8], [0.2, 1.02], [0.1, 1.2], [0.09, 1.5]], 10, 0, 0, 0, COPPER); s.wall(0.472, 0.472, 0.03, 10, 0, 0.645, 0, dk(COPPER, 0.66));
    const P: V3[] = [[SX, 1.48, SZ], [SX + 0.12, 1.67, SZ], [SX + 0.36, 1.63, SZ - 0.03], [SX + 0.82, 1.1, SZ - 0.085], [TX, 0.9, TZ], [TX, 0.7, TZ]]; for (let k = 0; k < 5; k++) { limb(f, P[k], P[k + 1], 0.092 - k * 0.01, 0.082 - k * 0.01, COPPER, 5); if (k && k < 4) f.ball(0.088 - k * 0.01, ...P[k], COPPER); }
    f.box(0.58, 0.22, 0.52, TX, 0, TZ, BRICK); f.wall(0.265, 0.285, 0.5, 10, TX, 0.22, TZ, 0xa87848); disc(f, TX, 0.71, TZ, 0.26, 10, 0x4f94ac); for (const y of [0.3, 0.6]) f.wall(0.284, 0.287, 0.03, 10, TX, y, TZ, IRON); [0xf4ecc0, 0xf6b030, 0x1e1a18].forEach((c, k) => { f.wall(0.1, 0.09, 0.13, 6, 0.78 + k * 0.24, 0, -0.14, 0x8a5c3a); disc(f, 0.78 + k * 0.24, 0.13, -0.14, 0.095, 6, c, 0, k === 1); });
    f.wall(0.062, 0.1, 1.82, 7, -0.12, 0, -1.32, BRICK); f.wall(0.085, 0.07, 0.08, 7, -0.12, 1.79, -1.32, dk(BRICK, 0.75)); f.wall(0.03, 0.042, 1.36, 5, 1.3, 0, -1.3, IRON); f.add(new THREE.IcosahedronGeometry(0.15, 0).scale(1.15, 0.65, 0.95), -0.36, 0.01, -0.02, 0x2a2828);
    f.box(0.66, 0.31, 0.36, 0.98, 0, 0.52, BRICK); f.gable(0.74, 0.18, 0.44, 0.98, 0.31, 0.52, [0x55606c, 0x5c5a66, 0x4c625c][v]); f.plate(0.5, 0.14, 0.01, 0.98, 0.09, 0.702, LIT, true); f.wall(0.1, 0.09, 0.18, 6, 0.98, 0.5, 0.52, PAINT); f.wall(0.04, 0.095, 0.34, 6, 0.98, 0.68, 0.52, 0xffe0a0, true); f.box(0.56, 0.14, 0.15, 0.98, 0, 0.98, PAINT); f.box(0.46, 0.09, 0.03, 0.98, 0.17, 0.98, 0xffd880, true);
    f.box(1.8, 0.014, 0.18, -0.55, 0, 1.24, 0x6a5a48); f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8).rotateZ(PI / 2), -0.98, 0.2, 1.24, 0x34302e); f.box(0.66, 0.08, 0.13, -0.98, 0.03, 1.24, 0x3a3634); f.add(new THREE.CylinderGeometry(0.104, 0.104, 0.14, 8, 1, true).rotateZ(PI / 2), -0.98, 0.2, 1.24, PAINT); f.box(0.46, 0.22, 0.18, -0.92, 0, 0.66, PAINT);
    { const g = f.sub(0.16, 0.78, 0.14); g.box(0.36, 0.17, 0.2, -0.08, 0.05, 0, C.wood); g.box(0.2, 0.09, 0.07, 0.3, 0.06, 0, 0x7a4a30); g.box(0.05, 0.1, 0.05, 0.4, 0.12, 0, 0x7a4a30); } for (const [x, z, c] of [[-0.02, 0.12, 0xe8dcc0], [0.84, 0.86, INK], [1.14, 0.87, WHITE], [0.82, 1.2, 0x8a4a6a], [1.1, 1.24, 0x3a4a6a]]) blob(f, x, z, 0, c); f.box(0.16, 0.13, 0.18, 0.48, 0, 0.07, 0xa06a40);
  } else if (age === 4) {
    const TRIM = [0xf2b632, 0x35a0a8, 0xe87a3a][v], RED = 0xd84a3e; ground(f, -0.62, -0.75, 0.78, 0.68, 0xd4cab4, 651, 0.001, 10, 3); ground(f, 0.98, -0.32, 0.42, 0.82, 0xd4cab4, 652, 0.002, 10, 3); f.box(2.5, 0.006, 0.32, 0.2, 0, 1.2, 0x5d6169);
    f.wall(0.34, 0.34, 0.47, 10, -1.02, 0, -1.08, 0x2e2c32); f.wall(0.03, 0.35, 0.07, 10, -1.02, 0.47, -1.08, 0x4a4850); f.wall(0.346, 0.346, 0.05, 10, -1.02, 0.38, -1.08, WHITE); f.box(0.52, 0.39, 0.38, -0.2, 0, -1.12, 0xc0583f); f.plate(0.4, 0.07, 0.012, -0.2, 0.03, -0.928, 0xff7a2a, true); for (const d of [-0.13, 0.13]) striped(f, -0.2 + d, 0.39, -1.12, 0.05, 0.78, 4, 5, RED);
    f.wall(CR, CR, 1.68, 9, CX, 0, CZ, WHITE); f.ball(CR, CX, 1.68, CZ, WHITE, false, 1, 0.6, 1); for (const y of [1.08, 1.42]) f.cyl(CR + 0.075, CR + 0.075, 0.03, 8, CX, y, CZ, STEEL);
    CUTS.forEach((c, k) => { f.wall(CR + 0.008, CR + 0.008, 0.08, 9, CX, 0.21 + k * 0.15, CZ, c); let o = bow(k, 0); for (let i = 1; i <= 9; i++) { const b = bow(k, i / 9); f.tube(o, b, 0.034, c, 'neon', 3); o = b; } const [x, , z] = bow(k, 1); f.wall(0.118, 0.118, 0.24, 7, x, 0, z, c); f.wall(0.04, 0.12, 0.05, 7, x, 0.24, z, WHITE); });
    f.ball(0.2, 0.42, 0.32, -1.12, WHITE, false, 1, 1, 1, 1); f.box(0.24, 0.2, 0.24, 0.42, 0, -1.12, STEEL); striped(f, 1.28, 0, -1.28, 0.055, 1.78, 6, 5, RED); f.box(0.86, 0.06, 0.46, 0.74, 0.4, 0.86, TRIM); for (const s of [-1, 1]) f.box(0.03, 0.4, 0.34, 0.74 + s * 0.36, 0, 0.86, WHITE);
    for (const [x, z, ry, c] of [[0.76, 0.86, 0, CUTS[1]], [-0.42, 1.2, PI, CUTS[4]]]) { const g = f.sub(x, z, ry); g.box(0.42, 0.17, 0.15, -0.13, 0.05, 0, WHITE); g.box(0.14, 0.19, 0.15, 0.24, 0.03, 0, c); } f.box(0.6, 0.28, 0.34, -1.06, 0, 0.66, WHITE); f.box(0.66, 0.035, 0.4, -1.06, 0.28, 0.66, TRIM); f.plate(0.42, 0.1, 0.01, -1.12, 0.13, 0.832, LIT, true); f.box(0.18, 0.18, 0.024, -0.96, 0.39, 0.76, WHITE);
    f.box(0.19, 0.15, 0.02, -0.14, 0.09, 0.42, 0xfaf6ea); for (const [x, z, c] of [[-0.14, 0.57, 0x5a7ab8], [0.16, 0.76, 0xf2c23a], [-0.62, 0.26, WHITE], [-0.4, -0.04, 0xf28a3c]]) blob(f, x, z, 0, c); f.box(0.7, 0.1, 0.12, -1.06, 0, 0.93, LEAF); blob(f, 1.29, 0.17, 0, 0x3a8a4a); f.box(0.16, 0.05, 0.12, 1.38, 0, 0.04, 0x8a6a48); f.ball(0.13, 1.34, 0.28, 0.56, LEAF);
  } else {
    const LAVA = [0xffb23c, 0xff7ab4, 0x7affc0][v], LAVA2 = [0xffec7a, 0xffc08a, 0xdcff8a][v], NEON = [0x5ae0ff, 0xffd04a, 0xff8ad8][v], HULL = 0xf0f2f6, METAL = 0xc4ccd6, OUT = [0xffb03a, 0x5ad8ff, 0xff7ac0], RUG = RUGS[v];
    disc(f, LX, 0.012, LZ, 0.86, 16, 0xd4dae2); disc(f, LX, 0.02, LZ, 0.84, 16, NEON, 0.81, 'neon'); ground(f, 0.0, 0.78, 0.76, 0.5, 0xd4dae2, 681, 0.006, 12, 4); const l = f.sub(LX, LZ); turned(l, [[0.56, 0], [0.28, 0.34], [0.33, 0.46]], 12, 0, 0, 0, METAL); l.wall(0.29, 0.29, 0.03, 12, 0, 0.34, 0, NEON, 'neon');
    for (const [i, j, c] of [[0, 2, [0xc07cf4, 0x8c82fa, 0x62b0f4][v]], [2, 3, [0xff82cc, 0xcc90ff, 0x74dcf8][v]], [3, 5, [0xffc4b4, 0xffc4ea, 0xb4f8e8][v]]]) l.add(new THREE.LatheGeometry([VASE[i], ...(j - i > 1 ? [VASE[i + 1]] : []), VASE[j]].map(([r, y]) => new THREE.Vector2(r, y)), 12).scale(-1, 1, 1), 0, 0, 0, c, 'neon'); disc(l, 0, 0.465, 0, 0.3, 9, LAVA2, 0, 'neon'); l.ball(0.2, 0.02, 0.53, 0, LAVA, 'neon', 1, 0.6, 1); l.wall(0.47, 0.47, 0.025, 12, 0, 0.99, 0, METAL); turned(l, [[0.225, 1.84], [0.225, 1.9], [0.0, 2.14]], 10, 0, 0, 0, METAL);
    f.ball(0.27, -1.1, 0.36, -1.0, 0x26242c, false, 1, 1, 1, 1); f.box(0.3, 0.14, 0.3, -1.1, 0, -1.0, HULL); f.tube([-0.94, 0.14, -0.88], [-0.5, 0.12, -0.62], 0.05, 0xcfe8f2, false, 5); OUT.forEach((c, k) => { const x = [1.12, 1.16, 0.86][k], z = [-1.14, -0.5, 0.04][k], a = Math.atan2(x - LX, z - LZ), A = f.sub(LX, LZ), o = pol(a, 0.15, 2.0), B: V3 = [x - LX, 0.6, z - LZ], M: V3 = [o[0] + (B[0] - o[0]) * 0.72, 1.62, o[2] + (B[2] - o[2]) * 0.72]; A.tube(o, M, 0.027, c, 'neon', 4); A.tube(M, B, 0.027, c, 'neon', 4); f.ball(0.19, x, 0.42, z, c, 'neon', 1, 1, 1, 1); f.wall(0.197, 0.197, 0.05, 8, x, 0.395, z, HULL); f.box(0.2, 0.26, 0.2, x, 0, z, HULL); });
    f.wall(0.03, 0.06, 0.5, 6, 1.02, 0, 0.86, HULL); f.cyl(0.25, 0.2, 0.035, 10, 1.02, 0.5, 0.86, HULL); hover(f, 1.0, 0.59, 0.89, 0.75, 1.15, [0xe8483a, 0x3a8ae0, 0x3ab07a][v], NEON, undefined, false); hover(f, 0.62, 0.3, 1.24, 1.9, 1.1, 0xf4f0e6, OUT[1], undefined, false); disc(f, -0.12, 0.014, 0.72, 0.44, 12, RUG); disc(f, -0.12, 0.022, 0.72, 0.2, 8, LAVA2);
    for (const [x, z, c] of [[-0.42, 0.62, WHITE], [-0.2, 0.54, WHITE], [0.05, 0.56, 0xf28a2a], [-0.3, 0.84, 0x5a8af0], [0.14, 0.8, WHITE], [-0.08, 0.98, 0x2a3a5a]]) blob(f, x, z, 0, c); f.wall(0.3, 0.32, 0.25, 9, -1.1, 0, 0.42, 0xcfe8f2); f.cyl(0.33, 0.31, 0.03, 9, -1.1, 0.25, 0.42, HULL); f.ball(0.2, -1.1, 0.28, 0.42, LEAF, false, 1, 0.4, 1); f.ball(0.14, -1.3, 0.28, 1.02, LEAF); f.ball(0.12, -1.24, 0.24, -0.44, 0x8ab85a); f.box(0.36, 0.12, 0.15, -0.72, 0, 1.2, HULL); f.box(0.38, 0.03, 0.2, -0.72, 0.4, 1.2, RUG);
  }
}

export function refineryModel(p: Parts, age: number, K: ModelKit, v: number) {
  const w = ((v % 3) + 3) % 3, a = Math.max(3, Math.min(5, age)); [age3, age4, age5][a - 3](p, K, w); if (K.far) far(K.far(), a, w);
}
