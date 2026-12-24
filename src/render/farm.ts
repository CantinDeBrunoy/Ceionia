import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, LEAF, ROPE, H, dk, slab, lantern, blob, neonWord } from './maquette';
import { folk, Flat } from './barber';
import { ground, tufts, limb, wheel, tilted, backPlate, backWin } from './stable';
import { mark, lampPost } from './police';
import { rectWater } from './buildingWater';

/**
 * La ferme (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 5, 24 déc. 2026), âges 0 à 5, de -0,5 à 0,5, façade
 * vers +z. Partout le grain, les légumes et le pain, jamais les bêtes, qui sont à l'enclos et à l'écurie (celles qui se
 * promènent autour viennent de fauna.ts). Un village compte beaucoup de fermes : plafond de 4 000 triangles de près, 450 de loin.
 * - Préhistoire, le premier pain : le grenier sur pilotis (gardé de l'ancien modèle) et ses pierres contre les souris, qui
 *   montent par l'échelle ; le séchoir à gerbes, le battage au bâton, la meule, la galette trop chaude.
 * - Antiquité, le jour du vannage : la ferme blanche et sa tour à grain, l'aire ronde et le vanneur, le four à pain, les
 *   jarres enterrées et celui qui est tombé dedans, l'épouvantail en légionnaire.
 * - Moyen Âge, la grange aux dîmes : la halle de pierre à contreforts, la charrette sous le porche, les fléaux, le moine qui
 *   compte les sacs, le navet géant que toute la famille tire.
 * - Âge industriel, le jour de la batteuse : le silo et l'élévateur à grain, la locomobile et sa courroie, la paille qui
 *   grimpe avec un chapeau, la table des batteurs.
 * - Époque moderne, la serre aux tomates : trois chapelles de verre, les rangs palissés, l'étal, le chariot élévateur que la
 *   citrouille géante fait basculer.
 * - Futur, la roue hydroponique : le tambour qui tourne, ses cultures tournées vers la lampe du milieu, le bassin aux radeaux
 *   de salades, l'épouvantail en lumière qui fait peur aux drones.
 */
const WHEAT = 0xe2b84a, STRAW = 0xdcc07a, EAR = 0xf2cf66, CRUST = 0xb8743a, CRUMB = 0xe8c088, FLAME = 0xffb15c, LIT = 0xffe2a0, SOIL = 0x7a5a40, SACKC = 0xd9c4a0, WHITE = 0xf4f2ee, DARK = 0x2c241e, BLACK2 = 0x2e2e34;

// ---------- Petites pièces ----------

/** Gerbe liée : pied évasé, taille serrée, tête d'épis ; `rz` la couche autour de son pied, `hang` : pendue la tête en bas (y : le lien du haut) */
function sheaf(f: Lean, x: number, y: number, z: number, k = 1, rz = 0, hang = false, ry = 0) {
  const a = new THREE.CylinderGeometry(0.011 * k, 0.024 * k, 0.05 * k, 5, 1, true).translate(0, 0.025 * k, 0), b = new THREE.CylinderGeometry(0.034 * k, 0.011 * k, 0.05 * k, 5).translate(0, 0.075 * k, 0);
  b.setIndex(Array.from(b.index!.array).slice(0, 45));
  if (hang) { a.rotateX(PI); b.rotateX(PI); }
  f.add(a, x, y, z, STRAW, false, rz, 0, ry); f.add(b, x, y, z, WHEAT, false, rz, 0, ry);
}
/** Meule de paille ronde : corps, chapeau, mèche */
function rick(f: Lean, x: number, z: number, k: number, c = STRAW) { f.wall(0.088 * k, 0.07 * k, 0.08 * k, 8, x, 0, z, c); f.wall(0.05 * k, 0.1 * k, 0.05 * k, 8, x, 0.075 * k, z, WHEAT); f.wall(0, 0.056 * k, 0.05 * k, 8, x, 0.118 * k, z, dk(WHEAT, 0.92)); }
/** Sac de grain : panse et col noué ; `open` : ouvert sur le grain */
function sack(f: Lean, x: number, y: number, z: number, k = 1, c = SACKC, open = false) {
  f.ball(0.027 * k, x, y + 0.026 * k, z, c, false, 1, 1.1, 0.9);
  if (open) { f.wall(0.021 * k, 0.017 * k, 0.014 * k, 6, x, y + 0.046 * k, z, c); f.add(new THREE.CircleGeometry(0.019 * k, 6).rotateX(-PI / 2), x, y + 0.057 * k, z, EAR); } else f.wall(0.013 * k, 0.005 * k, 0.018 * k, 4, x, y + 0.05 * k, z, dk(c, 0.92));
}
/** Légume rond en huit faces (chou, salade, courge) */
function veg(f: Lean, x: number, y: number, z: number, r: number, c: number, sy = 0.85) { f.add(new THREE.OctahedronGeometry(r).scale(1, sy, 1), x, y + r * sy * 0.6, z, c, false, 0, 0, H(Math.round(x * 90), Math.round(z * 90)) * 1.5); }
/** Pain : miche ronde (`long` à 1) ou longue, croûte dorée */
function loaf(f: Lean, x: number, y: number, z: number, r = 0.018, ry = 0, long = 1, c = CRUST) { f.add(new THREE.IcosahedronGeometry(r, 0).scale(long, 0.62, 1), x, y + r * 0.5, z, c, false, 0, 0, ry); }
/** Oiseau noir tourné vers +x local ; `fly` : les ailes ouvertes */
function crow(f0: Lean, x: number, y: number, z: number, ry: number, fly = false, c = 0x2c2c34) {
  const f = f0.sub(x, z, ry); f.add(new THREE.BoxGeometry(0.042, 0.02, 0.018), 0, y + 0.018, 0, c, false, fly ? 0 : 0.45); f.shell('b', 0.018, 0.016, 0.016, 0.02, y + (fly ? 0.018 : 0.028), 0, c); f.add(new THREE.ConeGeometry(0.005, 0.016, 3).rotateZ(-PI / 2), 0.036, y + (fly ? 0.026 : 0.036), 0, 0xe8a83a);
  if (fly) for (const s of [-1, 1]) quad(f.p, f.w(-0.012, y + 0.024, s * 0.008), f.w(0.014, y + 0.024, s * 0.008), f.w(0.004, y + 0.05, s * 0.06), f.w(-0.016, y + 0.046, s * 0.05), c, false, true); else f.shell('tb', 0.005, 0.012, 0.012, 0, y, 0, 0xe8a83a);
}
/** Souris tournée vers +x local */
function mouse(f0: Lean, x: number, y: number, z: number, ry: number, c = 0x9a8a7a) { const f = f0.sub(x, z, ry); f.add(new THREE.ConeGeometry(0.011, 0.036, 5).rotateZ(-PI / 2), 0, y + 0.01, 0, c); for (const s of [-1, 1]) f.box(0.004, 0.01, 0.009, 0, y + 0.017, s * 0.007, 0xd8a090); f.tube([-0.018, y + 0.006, 0], [-0.044, y + 0.016, 0.006], 0.0018, 0xd8a090, false, 3); }
/** Caisse sans dessous, pleine de légumes : `n` pièces de couleur `c` */
function crate(f0: Lean, x: number, y: number, z: number, ry: number, c: number, n = 4, wood = C.wood) {
  const f = f0.sub(x, z, ry); f.shell('tb', 0.085, 0.036, 0.06, 0, y, 0, wood); f.add(new THREE.PlaneGeometry(0.08, 0.055).rotateX(-PI / 2), 0, y + 0.03, 0, dk(c, 0.75));
  for (let k = 0; k < n; k++) f.add(new THREE.OctahedronGeometry(0.0145), -0.026 + (k % 3) * 0.026, y + 0.036, k < 3 ? 0.013 : -0.013, dk(c, 0.92 + (k % 2) * 0.12), false, 0.4, 0, k);
}
/** Toit à deux pans en `n` rangs, sans ses dessous (faîtage le long de x local) : pignons `wall`, débord `ov` */
function rows(f: Lean, x: number, y: number, z: number, w: number, d: number, h: number, c: number, wall: number, n = 4, ov = 0.02, t = 0.01, ribs = 0) {
  f.gable(w, h, d, x, y, z, wall); const a = Math.atan2(h, d / 2), sl = Math.hypot(d / 2, h) + ov, rl = sl / n;
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
    const g = new THREE.BoxGeometry(w + ov * 2, t, rl + 0.006); g.setIndex(Array.from(g.index!.array).filter((_, i) => { const q = Math.floor(i / 6); return q !== (s > 0 ? 5 : 4); }));
    f.add(g.translate(0, t / 2 + (n - k) * 0.0006 + (k % 2) * 0.002, s * (k + 0.5) * rl).rotateX(s * a).translate(0, h, 0), x, y, z, dk(c, 0.88 + ((k + (s > 0 ? 0 : 1)) % 2) * 0.1 + H(k, s + 4) * 0.05));
  }
  for (const s of [-1, 1]) for (let k = 0; k < ribs; k++) f.add(slab(0.013, 0.008, sl).rotateY(s < 0 ? PI : 0).translate(0, t + 0.007, (s * sl) / 2).rotateX(s * a).translate(0, h, 0), x - w / 2 + ((k + 0.5) * w) / ribs, y, z, dk(c, k % 2 ? 0.8 : 0.9));
  f.add(new THREE.CylinderGeometry(0.01, 0.01, w + ov * 2, 5).rotateZ(PI / 2), x, y + h + t * 0.9, z, dk(c, 0.78));
}
/** Fenêtre de façade : encadrement, vitre allumée la nuit, croisillon */
function win(f: Lean, x: number, y: number, z: number, w: number, h: number, frame: number, lit = LIT) { f.plate(w + 0.016, h + 0.016, 0.006, x, y - 0.008, z, frame); f.plate(w, h, 0.008, x, y, z + 0.001, lit, true); f.plate(0.005, h, 0.01, x, y, z + 0.001, frame); }
/** Brins de paille et grains épars autour de (x, z) */
function litter(f: Lean, x: number, z: number, r: number, n: number, seed: number, y = 0.003) { for (let k = 0; k < n; k++) { const a = H(k, seed) * 6.3, d = Math.sqrt(H(k, seed + 1)) * r; mark(f, x + Math.cos(a) * d, z + Math.sin(a) * d, k % 3 ? 0.032 : 0.011, k % 3 ? 0.004 : 0.011, k % 2 ? WHEAT : STRAW, y, H(k, seed + 2) * 3); } }
/** Enfant : le même figurant, plus petit */
function kid(K: ModelKit, f: Lean, x: number, z: number, ry: number, body: number, o: Parameters<typeof folk>[6] = {}, k = 0.76) { return folk(K, f.sub(x, z, ry, k), 0, 0, 0, body, { ...o, y: (o.y ?? 0) / k }); }

// ---------- Préhistoire ----------

/** Préhistoire : le premier pain */
function age0(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TH = [0xd8b868, 0xc8a45c, 0xe2c680][v], HIDE = [0xb07a4c, 0x9a6a48, 0xc08a5a][v], BARK = 0x7a5c40, MUD = 0xc89e70, EARTH = 0xb8976c, ST = 0xaaa396;
  // la terre piétinée, par plaques, et l'herbe qui reste
  [[0.02, 0.06, 0.15, 0.1], [-0.27, 0.2, 0.14, 0.11], [0.24, 0.13, 0.14, 0.11], [0.02, 0.32, 0.14, 0.09], [-0.18, -0.16, 0.13, 0.13], [0.28, -0.24, 0.14, 0.08]].forEach(([x, z, a, b], k) => ground(f, x, z, a, b, dk(EARTH, 0.92 + H(k, 3) * 0.14), 31 + k, 0.0006 * k, 9, 2));
  tufts(f, [[-0.44, -0.36], [0.45, -0.42], [-0.45, 0.4], [0.2, 0.46], [0.46, 0.02]]);
  // le grenier : pilotis coiffés de pierres plates, plancher, panse d'osier et de torchis, chaume à trois étages
  const gx = -0.18, gz = -0.2, g = f.sub(gx, gz, PI / 4);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.shell('tb', 0.028, 0.14, 0.028, gx + a * 0.1, 0, gz + b * 0.1, BARK); f.cyl(0.05, 0.046, 0.014, 6, gx + a * 0.1, 0.14, gz + b * 0.1, dk(ST, 0.9 + H(a + 2, b + 2) * 0.2)); }
  f.box(0.29, 0.018, 0.29, gx, 0.154, gz, C.wood); for (let k = 0; k < 5; k++) f.plate(0.05, 0.02, 0.006, gx - 0.116 + k * 0.058, 0.153, gz + 0.145, dk(C.wood, k % 2 ? 0.8 : 0.92));
  g.wall(0.142, 0.12, 0.16, 10, 0, 0.172, 0, MUD); for (const y of [0.2, 0.25, 0.3]) g.wall(0.13 + (y - 0.172) * 0.14, 0.129 + (y - 0.172) * 0.14, 0.012, 10, 0, y, 0, dk(MUD, 0.76));
  g.plate(0.084, 0.092, 0.02, 0, 0.194, 0.118, BARK); g.plate(0.064, 0.072, 0.022, 0, 0.204, 0.119, DARK); g.plate(0.064, 0.034, 0.024, 0, 0.204, 0.12, EAR);
  for (const [r0, r1, h, y, c] of [[0.15, 0.238, 0.095, 0.322, 0.8], [0.08, 0.178, 0.105, 0.392, 0.95], [0.012, 0.106, 0.12, 0.466, 1.08]]) f.wall(r0, r1, h, 10, gx, y, gz, dk(TH, c));
  for (let k = 0; k < 10; k++) { const a = (k + 0.5) * (PI / 5); f.add(new THREE.ConeGeometry(0.018, 0.05, 3, 1, true).rotateX(PI), gx + Math.cos(a) * 0.226, 0.314, gz + Math.sin(a) * 0.226, dk(TH, 0.72)); }
  sheaf(f, gx, 0.572, gz, 0.8);
  // l'échelle : le porteur au panier, la souris qui a compris
  const lad = (t: number): V3 => [0, t * 0.185, 0.31 - t * 0.16];
  for (const s of [-1, 1]) g.tube([s * 0.032, 0, 0.32], [s * 0.026, 0.22, 0.135], 0.007, BARK, false, 4);
  for (let k = 1; k < 7; k++) { const [, y, z] = lad(k / 7); g.tube([-0.036, y, z], [0.036, y, z], 0.0045, C.wood, false, 3); }
  folk(K, g, 0, 0.262, PI, HIDE, { y: 0.056, R: [0.03, 0.212, 0.0], L: [-0.03, 0.212, 0.0], skirt: undefined, legs: 0xc89870, skin: 0xc89870, long: true });
  g.wall(0.044, 0.03, 0.034, 7, 0, 0.238, 0.262, 0xb8925a); g.add(new THREE.ConeGeometry(0.042, 0.024, 7, 1, true), 0, 0.28, 0.262, EAR);
  mouse(g, 0.055, 0.172, 0.142, -0.6); mouse(f, gx + 0.1, 0.03, gz + 0.13, 1.1); mouse(f, -0.02, 0, 0.12, 2.3, 0x7a6a5e); f.tube([-0.028, 0.012, 0.108], [-0.05, 0.022, 0.092], 0.003, STRAW, false, 3); f.add(new THREE.TetrahedronGeometry(0.009), -0.052, 0.024, 0.09, WHEAT);
  // le séchoir : deux fourches, deux perches, les gerbes la tête en bas ; la meule de paille
  for (const x of [0.09, 0.44]) { f.tube([x, 0, -0.34], [x, 0.3, -0.34], 0.011, BARK, false, 5); for (const s of [-1, 1]) f.tube([x, 0.29, -0.34], [x + s * 0.02, 0.33, -0.34 + s * 0.012], 0.007, BARK, false, 3); f.tube([x, 0.2, -0.34], [x, 0, -0.43], 0.006, BARK, false, 3); }
  f.tube([0.04, 0.307, -0.34], [0.48, 0.307, -0.34], 0.008, C.wood, false, 4); f.tube([0.06, 0.172, -0.325], [0.47, 0.172, -0.325], 0.007, C.wood, false, 4);
  for (let k = 0; k < 6; k++) sheaf(f, 0.125 + k * 0.057, 0.31, -0.34, 1, 0, true, k); for (let k = 0; k < 5; k++) sheaf(f, 0.14 + k * 0.066, 0.176, -0.322, 0.95, 0, true, k + 2);
  rick(f, 0.4, -0.15, 0.95); sheaf(f, 0.29, 0, -0.17, 1.1, 0.12); sheaf(f, 0.315, 0, -0.12, 1.05, -0.1);
  // l'aire de battage : la peau, les gerbes couchées, le batteur et son bâton
  f.add(new THREE.CircleGeometry(0.1, 9).rotateX(-PI / 2).scale(1.15, 1, 0.8), 0.23, 0.005, 0.13, HIDE); f.add(new THREE.CircleGeometry(0.075, 8).rotateX(-PI / 2).scale(1.2, 1, 0.75), 0.23, 0.0065, 0.13, dk(HIDE, 1.2));
  for (const [x, z, r] of [[0.15, 0.1, 0.3], [0.16, 0.16, -0.25]]) sheaf(f, x, 0.022, z, 0.95, -1.5, false, r); litter(f, 0.23, 0.13, 0.12, 20, 41, 0.009);
  folk(K, f, 0.37, 0.14, -PI / 2, dk(HIDE, 0.8), { step: 0.02, legs: 0xe8b894, skin: 0xe8b894, beard: [0x5a3a24, 0.03], L: [-0.03, 0.1, 0.05], R: [0.028, 0.15, 0.055], work: { s: 1, amp: 0.55, freq: 1.5, tool: (h) => h.tube([0.028, 0.15, 0.045], [0.01, 0.12, 0.17], 0.006, BARK, false, 4) } });
  // la meule : la femme à genoux, la farine
  { const q = f.sub(0.05, 0.31, 0.5); q.add(new THREE.BoxGeometry(0.075, 0.03, 0.12), 0, 0.02, 0.075, ST, false, 0, 0.18); q.box(0.06, 0.016, 0.022, 0, 0.044, 0.07, dk(ST, 0.75)); q.add(new THREE.ConeGeometry(0.03, 0.018, 6, 1, true), 0.0, 0.009, 0.155, WHITE);
    folk(K, q, 0, -0.03, 0, dk(HIDE, 1.1), { sit: true, y: 0.03, skirt: HIDE, skin: 0xe8b894, long: true, hair: 0x3a2618, L: [-0.024, 0.066, 0.095], R: [0.024, 0.066, 0.095], work: { s: 1, amp: 0.22, freq: 1.4 } }); }
  // le feu, la pierre plate et ses galettes ; celui qui jongle avec la sienne, celui qui a déjà la bouche pleine
  const hx = -0.27, hz = 0.2;
  for (let k = 0; k < 6; k++) f.ball(0.02, hx + Math.cos(k * 1.05) * 0.058, 0.006, hz + Math.sin(k * 1.05) * 0.05, dk(ST, 0.72 + H(k, 3) * 0.3), false, 1, 1.25, 1);
  f.cyl(0.042, 0.042, 0.01, 6, hx, 0, hz, 0xd8582e, true); for (const [a, b, h] of [[-0.05, 0.02, 0.06], [0.052, 0.012, 0.055], [0.01, 0.054, 0.06], [-0.022, 0.05, 0.04]]) f.cone(0.013, h, 4, hx + a, 0.01, hz + b, FLAME, true);
  f.cyl(0.064, 0.06, 0.013, 7, hx, 0.034, hz, dk(ST, 0.62)); for (const [a, b] of [[-0.024, -0.016], [0.026, 0.006], [-0.012, 0.03]]) f.cyl(0.018, 0.019, 0.008, 7, hx + a, 0.047, hz + b, a < 0 ? CRUMB : CRUST); K.smoke(hx, 0.1, hz, 0);
  folk(K, f, -0.41, 0.23, 1.35, HIDE, { legs: 0xf0c8a4, skin: 0xf0c8a4, hair: 0x8a5a30, L: [-0.026, 0.142, 0.056], R: [0.026, 0.142, 0.056], work: { s: 1, amp: 0.3, freq: 2.2, tool: (h) => h.cyl(0.024, 0.024, 0.009, 7, 0, 0.178, 0.07, CRUMB) } });
  kid(K, f, -0.24, 0.34, PI - 0.3, dk(HIDE, 0.9), { legs: 0xe8b894, skin: 0xe8b894, L: [-0.012, 0.142, 0.03], R: [0.012, 0.142, 0.03] }); f.add(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 7).rotateX(PI / 2), -0.249, 0.112, 0.312, CRUMB);
  // au bord : le blé sauvage, la corbeille et le corbeau qui s'envole avec son épi, les pots, les pierres
  for (let k = 0; k < 9; k++) { const x = -0.45 + H(k, 51) * 0.07, z = -0.03 + k * 0.016, h = 0.1 + H(k, 52) * 0.05, d = (H(k, 53) - 0.4) * 0.04; f.tube([x, 0, z], [x + d, h, z], 0.0024, 0xb8a850, false, 3); f.add(new THREE.ConeGeometry(0.009, 0.04, 3, 1, true), x + d, h + 0.012, z, WHEAT, false, -d * 4); }
  f.wall(0.044, 0.034, 0.042, 8, 0.24, 0, 0.36, 0xb8925a); f.wall(0.0455, 0.045, 0.009, 8, 0.24, 0.034, 0.36, dk(0xb8925a, 0.72)); f.add(new THREE.ConeGeometry(0.043, 0.024, 8, 1, true), 0.24, 0.05, 0.36, EAR);
  crow(f, -0.4, 0.27, 0.06, -0.9, true); f.tube([-0.376, 0.29, 0.09], [-0.368, 0.26, 0.1], 0.0022, STRAW, false, 3); f.add(new THREE.TetrahedronGeometry(0.011), -0.366, 0.255, 0.102, WHEAT); 
  for (const [x, z, r, c] of [[-0.4, 0.06, 0.03, 0xa8623e], [-0.36, 0.02, 0.022, 0x8a5236]]) { f.ball(r, x, r * 0.8, z, c, false, 1, 0.95, 1); f.wall(r * 0.72, r * 0.5, r * 0.5, 6, x, r * 1.45, z, dk(c, 0.85)); }
  for (const [x, z, r] of [[0.42, 0.28, 0.03], [0.45, 0.33, 0.02], [-0.08, 0.45, 0.018]]) f.ball(r, x, r * 0.3, z, ST, false, 1.2, 0.8, 1);
  for (const [x, z] of [[-0.06, 0.24], [0.13, 0.42]]) f.tube([x, 0.008, z], [x + 0.06, 0.012, z + 0.03], 0.007, BARK, false, 4);
  // seconde passe : la haie de branches, la pierre dressée à l'épi peint, le petit endormi sur la meule, la torche du séchoir
  for (let k = 0; k < 9; k++) { const a = k < 5 ? [-0.475, -0.45 + k * 0.085] : [-0.4 + (k - 5) * 0.115, -0.475]; f.tube([a[0], 0, a[1]], [a[0] + (H(k, 55) - 0.5) * 0.03, 0.1 + H(k, 56) * 0.04, a[1]], 0.006, BARK, false, 4); } for (const y of [0.045, 0.08]) { f.tube([-0.475, y, -0.47], [-0.47, y + 0.006, -0.09], 0.005, C.wood, false, 3); f.tube([-0.48, y, -0.475], [-0.03, y + 0.004, -0.475], 0.005, C.wood, false, 3); }
  { const q = f.sub(0.43, 0.24, -0.35); q.add(new THREE.CylinderGeometry(0.022, 0.044, 0.17, 5).scale(1, 1, 0.5), 0, 0.08, 0, ST, false, 0.06); for (let k = 0; k < 6; k++) q.add(new THREE.PlaneGeometry(0.006, 0.02), (k % 2 ? 1 : -1) * 0.008, 0.066 + Math.floor(k / 2) * 0.02, 0.021 - k * 0.0012, 0xa8452e, false, k % 2 ? -0.6 : 0.6, -0.06); q.add(new THREE.PlaneGeometry(0.005, 0.08), 0, 0.07, 0.0212, 0xa8452e, false, 0, -0.06); }
  { const g2 = f.sub(0.4, -0.15, 0.6); g2.add(new THREE.BoxGeometry(0.06, 0.028, 0.04), 0.03, 0.118, 0.03, HIDE, false, -0.75); g2.box(0.026, 0.026, 0.026, 0.0, 0.142, 0.034, 0xf0c8a4); g2.box(0.028, 0.012, 0.028, -0.008, 0.158, 0.034, 0x4a3426); for (const s of [-1, 1]) g2.tube([0.05, 0.1, 0.03 + s * 0.012], [0.085, 0.05, 0.036 + s * 0.014], 0.008, 0xf0c8a4, false, 4); }
  f.tube([0.09, 0.2, -0.33], [0.11, 0.29, -0.27], 0.005, BARK, false, 4); f.cone(0.015, 0.045, 5, 0.112, 0.288, -0.266, FLAME, true);
}
function far0(q: Parts, TH: number, HIDE: number) {
  const f = new Lean(q), gx = -0.18, gz = -0.2;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.shell('tb', 0.034, 0.155, 0.034, gx + a * 0.1, 0, gz + b * 0.1, 0x7a5c40);
  f.box(0.29, 0.018, 0.29, gx, 0.154, gz, C.wood); f.wall(0.142, 0.12, 0.16, 7, gx, 0.172, gz, 0xc89e70); f.wall(0.075, 0.262, 0.2, 8, gx, 0.3, gz, dk(TH, 0.88)); f.wall(0, 0.108, 0.13, 7, gx, 0.46, gz, TH);
  for (const x of [0.09, 0.44]) f.shell('tb', 0.02, 0.32, 0.02, x, 0, -0.34, 0x7a5c40); for (const y of [0.2, 0.065]) f.box(0.36, 0.1, 0.05, 0.265, y, -0.335, WHEAT);
  f.wall(0, 0.09, 0.17, 7, 0.4, 0, -0.15, STRAW); f.cyl(0.1, 0.1, 0.008, 7, 0.23, 0, 0.13, HIDE); f.cyl(0.065, 0.06, 0.04, 6, -0.27, 0, 0.2, 0x8a8478); f.cone(0.03, 0.07, 4, -0.24, 0.02, 0.25, FLAME, true);
  blob(f, 0.37, 0.14, 0, HIDE); blob(f, -0.41, 0.23, 0, HIDE); blob(f, 0.05, 0.3, 0, dk(HIDE, 1.1)); blob(f, -0.02, -0.02, 0.05, HIDE);
}

// ---------- Antiquité ----------

/** Antiquité : le jour du vannage */
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0xc8694a, 0xb0563c, 0xd0885c][v], BAND = [0xb8823a, 0x8a3f32, 0x4f7a5a][v], WALL = 0xf2e8d2, ST = 0xd8cfbc, CLAY = 0xc87a54, BRONZE = 0xc89a48, SAND = 0xcdb088;
  ground(f, 0.0, 0.12, 0.46, 0.32, SAND, 61, 0, 18, 4);
  // le logis : murs blancs à soubassement peint, tuiles, porte, deux fenêtres allumées, le banc
  const cx = -0.19, bz = -0.33, zf = -0.21;
  f.box(0.55, 0.02, 0.28, cx, 0, bz, ST); f.box(0.53, 0.19, 0.24, cx, 0.02, bz, WALL); f.plate(0.53, 0.06, 0.004, cx, 0.02, zf + 0.001, BAND); f.shell('rbfdt', 0.004, 0.06, 0.24, cx - 0.266, 0.02, bz, BAND);
  rows(f, cx, 0.21, bz, 0.54, 0.27, 0.12, ROOF, WALL, 4, 0.024, 0.01, 15);
  f.plate(0.096, 0.146, 0.008, cx - 0.1, 0.02, zf, ST); f.plate(0.076, 0.132, 0.012, cx - 0.1, 0.02, zf, 0x8a5a3c); f.plate(0.004, 0.132, 0.014, cx - 0.1, 0.02, zf, dk(0x8a5a3c, 0.6)); for (const s of [-1, 1]) f.plate(0.05, 0.012, 0.014, cx + 0.05 + s * 0.05, 0.1, zf, ST);
  win(f, cx + 0.03, 0.116, zf, 0.042, 0.044, ST); win(f, cx + 0.2, 0.116, zf, 0.042, 0.044, ST); win(f, cx - 0.21, 0.116, zf, 0.034, 0.044, ST);
  // la tour à grain : trois étages de tuiles, la baie sous le toit et le sac qu'on hisse, la gerbe d'or
  const tx = 0.27, tz = -0.33, W = 0.23, T = 0.42;
  f.box(W + 0.02, 0.02, W + 0.02, tx, 0, tz, ST); f.box(W, T, W, tx, 0.02, tz, WALL); f.plate(W, 0.06, 0.004, tx, 0.02, tz + W / 2 + 0.001, BAND); f.shell('lbfdt', 0.004, 0.06, W, tx + W / 2 + 0.001, 0.02, tz, BAND); for (const y of [0.225, 0.425]) f.box(W + 0.022, 0.016, W + 0.022, tx, y, tz, ST);
  for (const [a, b, h, y, c] of [[0.115, 0.205, 0.07, 0.44, 0.86], [0.055, 0.14, 0.065, 0.496, 0.97], [0, 0.078, 0.07, 0.548, 0.9]]) f.add(new THREE.CylinderGeometry(a, b, h, 4, 1, true).rotateY(PI / 4), tx, y + h / 2, tz, dk(ROOF, c)); f.ball(0.014, tx, 0.624, tz, BRONZE);
  const zt = tz + W / 2; f.plate(0.086, 0.112, 0.008, tx, 0.262, zt, ST); f.plate(0.066, 0.1, 0.012, tx, 0.266, zt, 0xffd890, true); f.plate(0.066, 0.03, 0.02, tx, 0.266, zt, EAR); f.box(0.018, 0.018, 0.13, tx, 0.385, zt + 0.045, C.darkwood); for (const z of [0, 0.07]) f.shell('ltbfd', 0.008, 0.06, 0.05, tx + W / 2, 0.29, tz - 0.035 + z, 0x5a4a3a);
  f.plate(0.1, 0.13, 0.012, tx, 0.02, zt, 0x8a5a3c); f.plate(0.12, 0.012, 0.016, tx, 0.15, zt, ST); { const q = f.sub(tx, zt + 0.012, 0, 0.62); q.add(new THREE.PlaneGeometry(0.03, 0.05), 0, 0.29, 0, BRONZE); for (const s of [-1, 0, 1]) q.add(new THREE.ConeGeometry(0.014, 0.06, 3, 1, true), s * 0.02, 0.34, 0, EAR, false, -s * 0.35); }
  { const piv = f.w(tx, 0.385, zt + 0.1), q = f.on(K.sway(piv, [0, 0, 1], 0.09, 0.5), piv); q.tube([tx, 0.385, zt + 0.1], [tx, 0.24, zt + 0.1], 0.0025, ROPE, false, 3); sack(q, tx, 0.18, zt + 0.1, 1.15); }
  lantern(p, tx - 0.085, 0.012 + 0.21, zt + 0.018); lantern(p, cx - 0.035, 0.012 + 0.17, zf + 0.018);
  // l'aire ronde pavée : le tas de grain, le vanneur et sa pelle, la balle qui s'envole, la porteuse de corbeille
  const ax = 0.2, az = 0.14; f.cup(0.2, 0.206, 0.01, 16, ax, 0, az, dk(ST, 0.94)); f.add(new THREE.RingGeometry(0.184, 0.2, 16).rotateX(-PI / 2), ax, 0.0112, az, dk(ST, 0.78)); for (let k = 0; k < 13; k++) { const a = k * 2.4, r = 0.03 + (k / 13) * 0.14; mark(f, ax + Math.cos(a) * r, az + Math.sin(a) * r, 0.05, 0.036, dk(ST, 0.84 + H(k, 63) * 0.2), 0.0115 + k * 0.0001, a); }
  f.add(new THREE.ConeGeometry(0.075, 0.06, 9, 1, true), 0.13, 0.04, 0.12, EAR); f.add(new THREE.ConeGeometry(0.045, 0.034, 7, 1, true), 0.18, 0.027, 0.19, WHEAT); litter(f, 0.16, 0.14, 0.15, 16, 64, 0.014);
  folk(K, f, 0.29, 0.13, -PI / 2 - 0.1, 0xe8dcc0, { y: 0.01, step: 0.024, legs: 0xc89870, skin: 0xc89870, hair: 0x4a3426, L: [-0.022, 0.115, 0.055], R: [0.03, 0.145, 0.05], work: { s: 1, amp: 0.4, freq: 1.1, tool: (h) => { h.tube([0.032, 0.105, 0.0], [0.012, 0.195, 0.125], 0.005, C.wood, false, 4); h.add(new THREE.BoxGeometry(0.044, 0.008, 0.052), 0.008, 0.216, 0.15, C.wood, false, 0, -0.6); } } });
  for (let k = 0; k < 14; k++) { const t = k / 14; f.add(new THREE.TetrahedronGeometry(0.007 + H(k, 65) * 0.004), 0.17 - t * 0.09, 0.25 + Math.sin(t * PI) * 0.05 - t * 0.05 + H(k, 66) * 0.03, 0.12 + (H(k, 67) - 0.5) * 0.07, k % 3 ? EAR : 0xf6e6b0, false, k); }
  { const q = folk(K, f, 0.4, -0.06, -0.5, [0x9a5a8a, 0x4a7a9a, 0xc8703a][v], { skirt: 0xf0e6d0, skin: 0xf0c8a4, long: true, hair: 0x4a3426, L: [-0.034, 0.215, 0], R: [0.034, 0.215, 0] }); q.wall(0.05, 0.034, 0.034, 8, 0, 0.192, 0, 0xb8925a); q.add(new THREE.ConeGeometry(0.047, 0.026, 8, 1, true), 0, 0.234, 0, EAR); }
  // le four à pain, sa gueule rouge ; le boulanger et sa longue pelle ; la table aux miches fendues
  { const q = f.sub(-0.36, 0.02, 0.95); q.cup(0.1, 0.106, 0.05, 10, 0, 0, 0, ST); q.add(new THREE.SphereGeometry(0.09, 10, 4, 0, PI * 2, 0, PI / 2).scale(1, 1.05, 1), 0, 0.05, 0, 0xe8d4b0); q.plate(0.082, 0.066, 0.02, 0, 0.05, 0.078, dk(CLAY, 0.9)); q.plate(0.056, 0.046, 0.024, 0, 0.05, 0.079, 0xff8a3a, true); q.box(0.1, 0.01, 0.04, 0, 0.042, 0.1, ST); q.wall(0.017, 0.021, 0.045, 6, 0, 0.13, -0.035, CLAY); const [sx, sy, sz] = q.w(0, 0.19, -0.035); K.smoke(sx, sy, sz, 1);
    folk(K, q, 0.03, 0.27, PI, 0xf2ead8, { y: 0, apron: undefined, legs: 0xe8b894, skin: 0xe8b894, L: [-0.028, 0.1, 0.05], R: [0.02, 0.092, 0.07], work: { s: 1, amp: 0.13, freq: 0.7, tool: (h) => { h.tube([0.02, 0.104, -0.03], [0.02, 0.078, 0.14], 0.0045, C.wood, false, 4); h.box(0.042, 0.005, 0.046, 0.02, 0.072, 0.158, C.wood); h.add(new THREE.IcosahedronGeometry(0.019, 0).scale(1, 0.6, 1), 0.02, 0.086, 0.158, CRUMB); } } }); }
  { const q = f.sub(-0.35, 0.27, 0.25); q.box(0.17, 0.01, 0.075, 0, 0.06, 0, C.wood); for (const s of [-1, 1]) q.shell('tb', 0.012, 0.06, 0.06, s * 0.068, 0, 0, C.darkwood); for (let k = 0; k < 5; k++) { const x = -0.058 + (k % 3) * 0.052 + (k > 2 ? 0.026 : 0), z = k > 2 ? -0.018 : 0.018; loaf(q, x, 0.07, z, 0.022); for (const a of [0.4, 1.97]) q.add(new THREE.PlaneGeometry(0.036, 0.004).rotateX(-PI / 2), x, 0.0947, z, CRUMB, false, 0, 0, a); } loaf(q, 0, 0.087, 0, 0.022, 0.5); }
  // les jarres enterrées : pleine de grain, couverte, et celle où quelqu'un est tombé la tête la première
  [[-0.13, -0.115], [-0.02, -0.105], [0.1, -0.1]].forEach(([x, z], k) => { f.wall(0.05, 0.044, 0.05, 9, x, 0, z, dk(CLAY, 0.95 + k * 0.05)); f.wall(0.034, 0.05, 0.022, 9, x, 0.05, z, CLAY); f.wall(0.042, 0.038, 0.01, 9, x, 0.07, z, dk(CLAY, 1.12)); f.add(new THREE.CircleGeometry(0.039, 9).rotateX(-PI / 2), x, 0.076, z, k === 0 ? EAR : k === 1 ? 0xa8804a : DARK); }); f.box(0.05, 0.012, 0.012, -0.02, 0.078, -0.105, C.darkwood);
  { const x = 0.1, z = -0.1; f.wall(0.03, 0.036, 0.034, 7, x, 0.07, z, 0xe8dcc0); for (const s of [-1, 1]) K.fan?.((q) => { const h = f.on(q, [0, 0, 0]); h.tube([x + s * 0.014, 0.1, z], [x + s * 0.03, 0.172, z + s * 0.012], 0.0095, 0xe8b894, false, 4); h.box(0.018, 0.012, 0.034, x + s * 0.031, 0.17, z + 0.008 + s * 0.012, 0x7a4a2a); }, f.w(x + s * 0.014, 0.1, z), [1, 0, 0], 0.4, 2.4, s * 1.5); }
  // le potager bordé de tuiles : choux et poireaux ; l'épouvantail en légionnaire, que les corbeaux ne craignent plus
  f.shell('b', 0.21, 0.014, 0.1, -0.13, 0, 0.4, SOIL); for (const z of [0.347, 0.453]) f.box(0.226, 0.022, 0.01, -0.13, 0, z, CLAY); for (let k = 0; k < 5; k++) veg(f, -0.215 + k * 0.042, 0.014, 0.375, 0.02, k % 2 ? 0x8ab86a : 0x7aa862); for (let k = 0; k < 7; k++) f.add(new THREE.ConeGeometry(0.008, 0.05, 3, 1, true).rotateX(PI), -0.22 + k * 0.03, 0.038, 0.425, k % 2 ? 0x6a9a58 : 0x86b070);
  { const q = f.sub(0.39, 0.38, -0.35); q.tube([0, 0, 0], [0, 0.2, 0], 0.007, C.darkwood, false, 4); q.tube([-0.085, 0.146, 0], [0.085, 0.146, 0], 0.006, C.darkwood, false, 4); q.shell('b', 0.056, 0.08, 0.034, 0, 0.078, 0, 0xa83a2e); q.plate(0.05, 0.04, 0.004, 0, 0.112, 0.018, BRONZE); q.wall(0.03, 0.044, 0.028, 6, 0, 0.056, 0, dk(STRAW, 0.9)); for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.014, 0.03, 4, 1, true).rotateZ((s * PI) / 2), s * 0.09, 0.146, 0, STRAW);
    q.ball(0.024, 0, 0.184, 0, SACKC); q.ball(0.028, 0, 0.196, -0.002, BRONZE, false, 1, 0.8, 1); q.box(0.007, 0.028, 0.06, 0, 0.212, -0.004, 0xc83a2e); quad(p, q.w(-0.034, 0.156, -0.02), q.w(0.034, 0.156, -0.02), q.w(0.055, 0.05, -0.045), q.w(-0.055, 0.05, -0.045), 0xb83a2e, false, true); crow(q, 0.07, 0.152, 0, 0.4); crow(q, -0.068, 0.152, 0, 2.5); }
  // seconde passe : la statue de la moisson et ses offrandes, le chat du toit, la glycine, le banc, les gerbes à battre
  { const q = f.sub(-0.42, 0.405, 0.5); q.box(0.07, 0.016, 0.07, 0, 0, 0, ST); q.box(0.05, 0.06, 0.05, 0, 0.016, 0, WALL); q.plate(0.05, 0.012, 0.004, 0, 0.04, 0.025, BAND); q.box(0.06, 0.01, 0.06, 0, 0.076, 0, ST); q.wall(0.012, 0.026, 0.06, 7, 0, 0.086, 0, BRONZE); q.shell('b', 0.034, 0.036, 0.022, 0, 0.142, 0, BRONZE); q.ball(0.014, 0, 0.192, 0, BRONZE); q.tube([0.018, 0.17, 0], [0.034, 0.2, 0.006], 0.006, BRONZE, false, 4); sheaf(q, 0.036, 0.186, 0.006, 0.6); loaf(q, -0.012, 0.0, 0.052, 0.018); q.cone(0.007, 0.02, 4, 0.024, 0.006, 0.05, FLAME, true); }
  { const q = f.sub(-0.31, -0.33, 0.3); q.add(new THREE.BoxGeometry(0.05, 0.022, 0.02), 0, 0.352, 0, 0x3a3a40); q.box(0.018, 0.018, 0.018, 0.03, 0.358, 0, 0x3a3a40); for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.004, 0.01, 3), 0.03, 0.38, s * 0.005, 0x3a3a40); q.tube([-0.024, 0.352, 0], [-0.034, 0.31, 0.03], 0.004, 0x3a3a40, false, 3); }
  f.tube([cx + 0.03, 0, zf + 0.012], [cx + 0.036, 0.186, zf + 0.012], 0.006, C.darkwood, false, 4); for (let k = 0; k < 5; k++) { const x = cx + 0.036 + k * 0.034; f.add(new THREE.OctahedronGeometry(0.027).scale(1.1, 0.62, 0.7), x, 0.188 + (k % 2) * 0.008, zf + 0.014, k % 2 ? LEAF : 0x7fa858, false, k); if (k) f.add(new THREE.ConeGeometry(0.011, 0.042, 4, 1, true).rotateX(PI), x - 0.014, 0.156, zf + 0.018, k % 2 ? 0xb88ad8 : 0x9a6ac8); }
  f.box(0.13, 0.01, 0.034, cx + 0.115, 0.044, zf + 0.03, ST); for (const s of [-1, 1]) f.shell('tb', 0.016, 0.044, 0.028, cx + 0.115 + s * 0.045, 0, zf + 0.03, dk(ST, 0.86));
  for (const [x, z, r0] of [[0.43, 0.13, 0.15], [0.46, 0.19, -0.1], [0.42, 0.21, 0.08]]) sheaf(f, x, 0, z, 1.2, r0);
  // au dos : deux fenêtres, le bois du four, la vigne en espalier, la bande peinte
  const zr = bz - 0.12; backPlate(f, 0.53, 0.06, cx, 0.02, zr, BAND); backPlate(f, W, 0.06, tx, 0.02, tz - W / 2, BAND); backWin(f, cx - 0.14, 0.11, zr, 0.044, 0.048, ST); backWin(f, cx + 0.14, 0.11, zr, 0.044, 0.048, ST); backWin(f, tx, 0.29, tz - W / 2, 0.05, 0.07, ST);
  for (let k = 0; k < 6; k++) f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 5).rotateX(PI / 2), cx - 0.03 + (k % 3) * 0.03 + (k > 2 ? 0.015 : 0), 0.034 + (k > 2 ? 0.025 : 0), zr - 0.026, dk(C.wood, 0.8 + (k % 3) * 0.1));
  // le cyprès, l'amphore, les brins
  f.wall(0.01, 0.012, 0.04, 4, -0.465, 0, -0.14, C.darkwood); f.add(new THREE.ConeGeometry(0.035, 0.24, 6, 1, true), -0.465, 0.15, -0.14, 0x4f7a44); for (const [x, z] of [[0.44, -0.19], [0.01, 0.27]]) { f.ball(0.02, x, 0.03, z, CLAY, false, 1, 1.5, 1); f.wall(0.012, 0.008, 0.018, 6, x, 0.054, z, CLAY); } tufts(f, [[-0.44, 0.44], [0.46, 0.2], [0.18, 0.44]]);
}
function far1(q: Parts, ROOF: number, BAND: number) {
  const f = new Lean(q), WALL = 0xf2e8d2, CLAY = 0xc87a54;
  f.box(0.53, 0.21, 0.24, -0.19, 0, -0.33, WALL); f.plate(0.53, 0.07, 0.004, -0.19, 0.01, -0.209, BAND); f.gable(0.58, 0.14, 0.31, -0.19, 0.205, -0.33, ROOF);
  f.box(0.23, 0.44, 0.23, 0.27, 0, -0.33, WALL); f.plate(0.23, 0.07, 0.004, 0.27, 0.01, -0.214, BAND); f.add(new THREE.ConeGeometry(0.205, 0.19, 4, 1, true).rotateY(PI / 4), 0.27, 0.535, -0.33, ROOF); f.plate(0.07, 0.1, 0.01, 0.27, 0.266, -0.215, 0xffd890, true);
  for (const x of [-0.16, 0.01]) f.plate(0.044, 0.046, 0.008, x, 0.116, -0.21, LIT, true); f.plate(0.08, 0.14, 0.008, -0.29, 0.01, -0.21, 0x8a5a3c);
  f.cup(0.2, 0.206, 0.012, 9, 0.2, 0, 0.14, 0xccc3b0); f.add(new THREE.ConeGeometry(0.08, 0.07, 6, 1, true), 0.13, 0.04, 0.12, EAR); f.add(new THREE.SphereGeometry(0.1, 7, 3, 0, PI * 2, 0, PI / 2).scale(1, 1.4, 1), -0.36, 0, 0.02, 0xe8d4b0); f.plate(0.05, 0.05, 0.01, -0.31, 0.05, 0.1, 0xff8a3a, true);
  f.box(0.17, 0.09, 0.075, -0.35, 0, 0.27, CRUST); for (const x of [-0.13, -0.02, 0.1]) f.shell('b', 0.075, 0.075, 0.075, x, 0, -0.105, CLAY); f.box(0.2, 0.04, 0.09, -0.13, 0, 0.4, 0x7aa862); f.cone(0.035, 0.27, 5, -0.465, 0, -0.14, 0x4f7a44);
  blob(f, 0.29, 0.13, 0.01, 0xe8dcc0); blob(f, 0.4, -0.06, 0, 0xf0e6d0); blob(f, -0.13, 0.17, 0, 0xf2ead8); blob(f, 0.39, 0.38, 0.05, 0xa83a2e);
}

// ---------- Moyen Âge ----------

/** Moyen Âge : la grange aux dîmes */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0xa8573c, 0x84604a, 0xb08a52][v], ST = [0xc4baa6, 0xb8b0a2, 0xccbfa4][v], OAK = 0x7a5a40, EARTH = 0xb09470, PL = 0xf0e4c8;
  ground(f, 0, 0.12, 0.46, 0.33, EARTH, 71, 0, 18, 4);
  // la halle : murs de pierre, contreforts, grand toit, fentes d'aération
  const bz = -0.29, W = 0.84, D = 0.3, wh = 0.17, zf = bz + D / 2;
  f.box(W, wh, D, 0, 0, bz, ST); for (let k = 0; k < 15; k++) f.plate(0.05, 0.022, 0.004, -0.38 + H(k, 72) * 0.76, 0.012 + Math.floor(H(k, 73) * 5) * 0.03, zf, dk(ST, 0.82 + H(k, 74) * 0.24)); for (let k = 0; k < 5; k++) f.shell('ltbfd', 0.004, 0.022, 0.05, W / 2, 0.02 + Math.floor(H(k, 75) * 4) * 0.034, bz - 0.11 + H(k, 76) * 0.22, dk(ST, 0.86));
  for (const x of [-0.405, -0.27, 0.09, 0.245, 0.405]) { f.shell('bd', 0.034, 0.11, 0.05, x, 0, zf + 0.022, dk(ST, 1.06)); f.add(new THREE.BoxGeometry(0.036, 0.052, 0.036), x, 0.12, zf + 0.012, dk(ST, 0.94), false, 0, -0.62); }
  for (const x of [-0.336, 0.168, 0.326]) f.plate(0.012, 0.07, 0.006, x, 0.06, zf, DARK);
  rows(f, 0, wh, bz, W, D + 0.03, 0.26, ROOF, ST, 6, 0.03, 0.012);
  // le porche haut : pignon à colombages, la botte qu'on hisse, les vantaux ouverts, la lumière du dedans
  const px = -0.09, pz = -0.005; f.box(0.25, 0.25, 0.16, px, 0, pz - 0.08, ST); f.plate(0.19, 0.2, 0.004, px, 0, pz + 0.001, OAK); f.plate(0.168, 0.19, 0.007, px, 0, pz + 0.001, 0xc07c3a, true); f.plate(0.168, 0.05, 0.012, px, 0, pz + 0.001, dk(WHEAT, 0.8));
  { const q = f.sub(px, pz - 0.13, PI / 2); rows(q, 0, 0.25, 0, 0.29, 0.28, 0.15, ROOF, PL, 4, 0.022, 0.012); }
  { const t = f.sub(px, pz + 0.017, 0); t.plate(0.25, 0.018, 0.006, 0, 0.246, 0, OAK); t.plate(0.014, 0.14, 0.006, 0, 0.25, 0, OAK); for (const s of [-1, 1]) { t.add(new THREE.BoxGeometry(0.012, 0.1, 0.006), s * 0.045, 0.3, 0, OAK, false, s * 0.62); t.add(new THREE.BoxGeometry(0.014, 0.21, 0.012), s * 0.075, 0.328, 0.006, dk(OAK, 0.85), false, s * 0.753); } }
  for (const s of [-1, 1]) { const q = f.sub(px + s * 0.095, pz + 0.004, s > 0 ? -0.95 : 0.95 - PI); q.box(0.088, 0.188, 0.01, 0.046, 0.004, 0, 0x94704e); for (const y of [0.03, 0.145]) q.shell('b', 0.088, 0.014, 0.018, 0.046, y, 0, OAK); }
  f.box(0.018, 0.018, 0.12, px, 0.37, pz + 0.05, OAK); { const piv = f.w(px, 0.37, pz + 0.1), q = f.on(K.sway(piv, [0, 0, 1], 0.08, 0.45), piv); q.tube([px, 0.37, pz + 0.1], [px, 0.3, pz + 0.1], 0.0025, ROPE, false, 3); for (const s of [-1, 0, 1]) sheaf(q, px + s * 0.012, 0.225, pz + 0.1 + (s ? 0 : 0.014), 0.95, s * 0.3); }
  lantern(p, px - 0.142, 0.012 + 0.2, pz + 0.016); lantern(p, px + 0.142, 0.012 + 0.2, pz + 0.016);
  // la lucarne au hibou, la girouette au coq
  { const q = f.sub(0.25, -0.2, PI / 2, 1); q.box(0.1, 0.09, 0.09, 0, 0.23, 0, PL); q.sub(0, 0, -PI / 2).plate(0.05, 0.05, 0.004, 0, 0.245, 0.05, DARK); rows(q, 0, 0.318, 0, 0.13, 0.11, 0.055, ROOF, PL, 2, 0.012); f.ball(0.017, 0.25, 0.262, -0.146, 0x9a7a5a, false, 0.9, 1.3, 0.8); for (const s of [-1, 1]) f.plate(0.008, 0.008, 0.004, 0.25 + s * 0.007, 0.268, -0.131, 0xffd84a, true); }
  // les tuiles déplacées, la mousse, le nid de la cigogne au bout du faîte
  { const a = Math.atan2(0.26, (D + 0.03) / 2); for (let k = 0; k < 18; k++) { const u = 0.03 + H(k, 77) * 0.24, x = -0.4 + H(k, 79) * 0.82; if (Math.abs(x - px) < 0.17 || Math.abs(x - 0.25) < 0.08) continue; f.add(slab(0.04, 0.007, 0.034).translate(0, 0.017, u).rotateX(a), x, wh + 0.26, bz, k % 4 ? dk(ROOF, k % 2 ? 0.74 : 1.12) : 0x8a9a58); } }
  { const nx2 = 0.35, ny = wh + 0.262; f.wall(0.05, 0.03, 0.028, 8, nx2, ny, bz, 0x7a5c3a); f.add(new THREE.CircleGeometry(0.046, 8).rotateX(-PI / 2), nx2, ny + 0.022, bz, 0x9a7a4a); const q = f.sub(nx2, bz, -0.7); q.tube([0, ny + 0.02, 0], [0, ny + 0.075, 0], 0.003, 0xe05a3a, false, 3); q.add(new THREE.BoxGeometry(0.056, 0.026, 0.026), 0, ny + 0.088, 0, WHITE, false, 0.2); q.add(new THREE.BoxGeometry(0.034, 0.02, 0.028), -0.024, ny + 0.082, 0, BLACK2, false, 0.2); q.tube([0.022, ny + 0.094, 0], [0.032, ny + 0.136, 0], 0.006, WHITE, false, 4); q.box(0.016, 0.014, 0.013, 0.034, ny + 0.132, 0, WHITE); q.add(new THREE.ConeGeometry(0.004, 0.036, 3).rotateZ(-PI / 2 - 0.25), 0.058, ny + 0.134, 0, 0xe05a3a); q.ball(0.012, -0.012, ny + 0.03, 0.026, 0xe8e4dc); q.add(new THREE.ConeGeometry(0.003, 0.014, 3).rotateX(0.5), -0.012, ny + 0.046, 0.03, 0xe05a3a); }
  // la charrette du champ, brancards à terre, chargée jusqu'au toit
  { const q = f.sub(px + 0.005, 0.125, -PI / 2, 1); for (const s of [-1, 1]) wheel(q, 0.0, 0.042, s * 0.072, 0.04, 0x8a6442, 3); q.box(0.19, 0.01, 0.11, 0, 0.052, 0, C.wood); for (const s of [-1, 1]) { q.add(new THREE.BoxGeometry(0.19, 0.045, 0.006), 0, 0.084, s * 0.062, 0x9a7450, false, 0, s * 0.3); q.tube([0.08, 0.056, s * 0.04], [0.19, 0.008, s * 0.034], 0.005, 0x8a6442, false, 4); } for (let k = 0; k < 7; k++) sheaf(q, k < 5 ? -0.07 + (k % 3) * 0.045 + (k > 2 ? 0.02 : 0) : -0.03 + (k - 5) * 0.05, 0.075 + (k < 3 ? 0 : k < 5 ? 0.022 : 0.044), ((k % 2) - 0.5) * 0.06, 1.15, 1.25, false, k % 2 ? 1.5 : -1.6); }
  // les deux batteurs et leurs fléaux, qui tapent à tour de rôle
  f.add(new THREE.PlaneGeometry(0.2, 0.13).rotateX(-PI / 2), 0.29, 0.004, 0.12, 0xe8dcc0); for (const [x, z, r] of [[0.23, 0.1, 0.2], [0.245, 0.15, -0.2], [0.35, 0.09, PI - 0.2], [0.34, 0.14, PI + 0.2]]) sheaf(f, x, 0.024, z, 1, -1.5, false, r); litter(f, 0.29, 0.12, 0.14, 16, 78, 0.006);
  const flail = (h: Lean) => { h.tube([0.022, 0.09, 0.0], [0.004, 0.185, 0.12], 0.0048, C.wood, false, 4); h.tube([0.004, 0.185, 0.12], [0.0, 0.125, 0.18], 0.0062, OAK, false, 4); };
  folk(K, f, 0.42, 0.1, -PI / 2, 0x6a7a8a, { step: 0.022, legs: 0x8a7a5a, hat: 'brim', hatColor: 0xd8bc74, skin: 0xe8b894, L: [-0.012, 0.14, 0.07], R: [0.016, 0.12, 0.045], work: { s: 1, amp: 0.55, freq: 1.3, phase: 0, tool: flail } });
  folk(K, f, 0.165, 0.14, PI / 2, 0xa8604a, { step: 0.022, legs: 0x5a5a48, hat: 'cap', hatColor: 0x6a7a4a, L: [-0.012, 0.14, 0.07], R: [0.016, 0.12, 0.045], work: { s: 1, amp: 0.55, freq: 1.3, phase: PI, tool: flail } });
  // au dos : contreforts, fentes, tuiles et mousse, le tas de bûches
  const zr = bz - D / 2; for (const x of [-0.4, -0.13, 0.13, 0.4]) { f.shell('bf', 0.034, 0.11, 0.05, x, 0, zr - 0.022, dk(ST, 1.06)); f.add(new THREE.BoxGeometry(0.036, 0.052, 0.036), x, 0.12, zr - 0.012, dk(ST, 0.94), false, 0, 0.62); } for (const x of [-0.27, 0.27]) backPlate(f, 0.012, 0.07, x, 0.06, zr, DARK); for (let k = 0; k < 8; k++) backPlate(f, 0.05, 0.022, -0.36 + H(k, 85) * 0.72, 0.012 + Math.floor(H(k, 86) * 5) * 0.03, zr, dk(ST, 0.82 + H(k, 87) * 0.24));
  { const a = Math.atan2(0.26, (D + 0.03) / 2); for (let k = 0; k < 12; k++) f.add(slab(0.04, 0.007, 0.034).rotateY(PI).translate(0, 0.017, -0.05 - H(k, 88) * 0.22).rotateX(-a), -0.38 + H(k, 89) * 0.76, wh + 0.26, bz, k % 3 ? dk(ROOF, k % 2 ? 0.74 : 1.12) : 0x8a9a58); }
  for (let k = 0; k < 7; k++) f.add(new THREE.CylinderGeometry(0.015, 0.015, 0.05, 5).rotateX(PI / 2), -0.045 + (k % 4) * 0.03 + (k > 3 ? 0.015 : 0), 0.014 + (k > 3 ? 0.026 : 0), zr - 0.026, dk(C.wood, 0.8 + (k % 3) * 0.1));
  // le moine et son registre, les sacs de la dîme et leur croix ; le paysan qui en cache un derrière son dos
  for (const [x, y, z] of [[-0.4, 0, -0.03], [-0.345, 0, -0.045], [-0.37, 0, 0.01], [-0.372, 0.046, -0.03]]) sack(f, x, y, z, 1.05); for (const [x, y, z] of [[-0.4, 0.02, -0.003], [-0.37, 0.02, 0.037]]) { f.plate(0.004, 0.016, 0.002, x, y, z, 0xa83a2e); f.plate(0.014, 0.004, 0.002, x, y + 0.008, z, 0xa83a2e); }
  { const q = folk(K, f, -0.29, 0.06, -0.9, 0x6a4a34, { skirt: 0x6a4a34, hair: 0x7a5a3a, skin: 0xf0c8a4, L: [-0.022, 0.1, 0.045], R: [0.026, 0.118, 0.052], work: { s: 1, amp: 0.12, freq: 2, tool: (h) => h.tube([0.024, 0.122, 0.052], [0.034, 0.158, 0.04], 0.0022, WHITE, false, 3) } }); q.cyl(0.013, 0.013, 0.005, 6, 0, 0.183, 0, 0xf0c8a4); q.wall(0.0285, 0.0285, 0.008, 6, 0, 0.076, 0, 0xe8dcc0); q.add(new THREE.BoxGeometry(0.052, 0.006, 0.04), -0.004, 0.106, 0.058, 0x8a3a2e, false, 0, 0.3); q.add(new THREE.PlaneGeometry(0.046, 0.034).rotateX(-PI / 2), -0.004, 0.1102, 0.0585, WHITE, false, 0, 0.3); }
  // le navet géant : le grand-père, la grand-mère, le petit et le chat, tous à tirer
  const nz = 0.33, nx = -0.4; f.shell('b', 0.15, 0.012, 0.13, nx + 0.0, 0, nz, SOIL); f.ball(0.062, nx, 0.028, nz, WHITE, false, 1, 0.8, 1, 1); f.wall(0.028, 0.056, 0.03, 8, nx, 0.052, nz, 0xb85a9a); f.cyl(0.028, 0.028, 0.003, 8, nx, 0.081, nz, 0xb85a9a);
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.3; f.add(limb(0.022, 0.085, 0.006, 0).rotateX(PI), nx + Math.cos(a) * 0.012, 0.08, nz + Math.sin(a) * 0.012, k % 2 ? 0x6a9a48 : 0x7fb05a, false, k ? -Math.cos(a) * 0.5 : -1.0, Math.sin(a) * 0.5); }
  const pull = (x: number, k: number, lean: number, body: number, o: Parameters<typeof folk>[6]) => tilted(f, x, 0, nz, 0, -lean, (g) => { folk(K, g.sub(0, 0, 0, k), 0, 0, -PI / 2, body, { step: 0.018, L: [-0.018, 0.108, 0.066], R: [0.018, 0.108, 0.066], ...o }); });
  pull(-0.255, 1, 0.3, 0x5a7a5a, { hat: 'brim', hatColor: STRAW, beard: [WHITE, 0.035], skin: 0xf0c8a4, legs: 0x6a5a48 }); pull(-0.165, 0.95, 0.34, 0x8a4a5a, { skirt: 0x5a6a8a, apron: undefined, long: true, hair: 0xd8d4cc, skin: 0xe8b894 }); pull(-0.085, 0.72, 0.38, 0xd8a03a, { hair: 0xc8602a, skin: 0xf0c8a4, legs: 0x6a5a48 });
  { const q = f.sub(-0.01, nz, 0); q.add(new THREE.BoxGeometry(0.04, 0.018, 0.016), 0, 0.03, 0, 0xe0853a, false, -0.5); q.box(0.016, 0.015, 0.016, -0.022, 0.036, 0, 0xe0853a); for (const s of [-1, 1]) { q.add(new THREE.ConeGeometry(0.004, 0.01, 3), -0.022, 0.055, s * 0.005, 0xc86a2a); q.add(limb(0.006, 0.026, 0.006, s * 0.2), 0.014, 0.026, s * 0.005, 0xe0853a); } q.tube([0.018, 0.022, 0], [0.05, 0.04, 0.008], 0.003, 0xe0853a, false, 3); }
  // le potager à claies : choux et poireaux ; les gerbes dressées, la fourche
  for (const [x0, x1] of [[0.07, 0.27], [0.29, 0.45]]) { f.shell('b', x1 - x0, 0.026, 0.1, (x0 + x1) / 2, 0, 0.38, 0xa07a50); f.add(new THREE.PlaneGeometry(x1 - x0 - 0.014, 0.086).rotateX(-PI / 2), (x0 + x1) / 2, 0.0275, 0.38, SOIL); for (const x of [x0, (x0 + x1) / 2, x1]) f.shell('b', 0.01, 0.04, 0.01, x, 0, 0.432, OAK); }
  for (let k = 0; k < 8; k++) veg(f, 0.098 + (k % 4) * 0.048, 0.027, 0.36 + Math.floor(k / 4) * 0.042, 0.02, [0x7aa862, 0x8ab86a, 0x9a6a9a][k % 3]); for (let k = 0; k < 6; k++) f.add(new THREE.ConeGeometry(0.009, 0.052, 3, 1, true).rotateX(PI), 0.315 + (k % 3) * 0.05, 0.052, 0.36 + Math.floor(k / 3) * 0.042, k % 2 ? 0x6a9a58 : 0x86b070);
  for (const [x, z, r] of [[0.43, -0.05, 0.14], [0.39, -0.035, -0.12], [0.415, -0.01, 0.05]]) sheaf(f, x, 0, z, 1.25, r); f.tube([0.31, 0, -0.03], [0.29, 0.2, -0.1], 0.004, C.wood, false, 4); tufts(f, [[-0.46, 0.12], [0.46, 0.28], [-0.2, 0.45]]);
}
function far2(q: Parts, ROOF: number, ST: number) {
  const f = new Lean(q), px = -0.09;
  f.box(0.84, 0.17, 0.3, 0, 0, -0.29, ST); f.gable(0.9, 0.29, 0.39, 0, 0.155, -0.29, ROOF); f.box(0.25, 0.25, 0.16, px, 0, -0.085, ST); f.sub(px, -0.13, PI / 2).gable(0.31, 0.17, 0.33, 0, 0.24, 0, ROOF); f.plate(0.168, 0.19, 0.007, px, 0, -0.004, 0xe8a850, true);
  for (const x of [-0.405, 0.245, 0.405]) f.shell('bd', 0.034, 0.14, 0.05, x, 0, -0.12, dk(ST, 1.06)); f.box(0.12, 0.1, 0.18, px, 0.03, 0.1, WHEAT); f.box(0.13, 0.04, 0.19, px, 0, 0.1, 0x7a5a40);
  f.box(0.2, 0.03, 0.13, 0.29, 0, 0.12, STRAW); for (const [a, b] of [[0.07, 0.27], [0.29, 0.45]]) f.box(b - a, 0.045, 0.1, (a + b) / 2, 0, 0.38, 0x7aa862); f.box(0.1, 0.06, 0.08, -0.37, 0, -0.02, SACKC); f.box(0.1, 0.08, 0.1, -0.4, 0, 0.33, 0xd8b0cc); f.box(0.05, 0.05, 0.05, -0.4, 0.08, 0.33, 0x6a9a48); f.cone(0.06, 0.14, 5, 0.41, 0, -0.03, WHEAT);
  blob(f, 0.42, 0.1, 0, 0x6a7a8a); blob(f, 0.165, 0.14, 0, 0xa8604a); blob(f, -0.29, 0.06, 0, 0x6a4a34); blob(f, -0.255, 0.33, 0, 0x5a7a5a); blob(f, -0.165, 0.33, 0, 0x8a4a5a);
}

// ---------- Âge industriel ----------

/** Roue pleine dans le plan x-y local : bandage, flanc et moyeu tournés vers +z */
function disc(f: Lean, x: number, y: number, z: number, r: number, c: number, hub: number, w = 0.014) { f.add(new THREE.CylinderGeometry(r, r, w, 9, 1, true).rotateX(PI / 2), x, y, z, dk(c, 0.7)); f.add(new THREE.CircleGeometry(r, 9), x, y, z + w / 2, c); f.add(new THREE.CircleGeometry(r * 0.42, 6), x, y, z + w / 2 + 0.002, hub); }

/** Âge industriel : le jour de la batteuse */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WD = [0xd8b070, 0x8fae92, 0x86a0b4][v], TIN = 0x707a86, TRIM = 0xf4ecdc, EARTH = 0xb89a74, STEEL = 0xb4bcc4, SAL = 0xd8765a, LOCO = [0x2f5a44, 0x7a2e2a, 0x2c4468][v], BRASS = 0xd8a848, BLACK = 0x2a2a2e;
  ground(f, 0, 0.12, 0.47, 0.33, EARTH, 81, 0, 18, 4);
  // l'élévateur à grain : tour de planches, lanterneau, le mot peint, la porte coulissante
  const tx = -0.28, tz = -0.31, W = 0.3, D = 0.27, T = 0.45, zf = tz + D / 2, xr = tx + W / 2;
  f.box(W + 0.02, 0.03, D + 0.02, tx, 0, tz, C.darkstone); f.box(W, T, D, tx, 0.03, tz, WD);
  for (let k = 0; k < 10; k++) { const y = 0.07 + k * 0.042; f.plate(W, 0.004, 0.002, tx, y, zf + 0.001, dk(WD, 0.78)); f.shell('ltbfd', 0.002, 0.004, D, xr + 0.001, y, tz, dk(WD, 0.78)); }
  for (const s of [-1, 1]) f.plate(0.02, T, 0.006, tx + s * (W / 2 - 0.01), 0.03, zf + 0.002, TRIM); f.shell('ltbfd', 0.004, T, 0.02, xr + 0.002, 0.03, zf - 0.01, TRIM);
  rows(f, tx, 0.03 + T, tz, W, D + 0.01, 0.1, TIN, WD, 3, 0.022);
  f.box(0.17, 0.2, 0.13, tx, 0.51, tz, WD); for (let k = 0; k < 3; k++) f.plate(0.17, 0.004, 0.002, tx, 0.6 + k * 0.035, tz + 0.066, dk(WD, 0.78)); win(f, tx - 0.04, 0.63, tz + 0.066, 0.034, 0.044, TRIM); win(f, tx + 0.04, 0.63, tz + 0.066, 0.034, 0.044, TRIM); rows(f, tx, 0.71, tz, 0.17, 0.14, 0.06, TIN, WD, 2, 0.016);
  f.plate(0.27, 0.07, 0.006, tx, 0.345, zf + 0.001, [0x4a6a4e, 0xa84a38, 0x3a4a6a][v]); neonWord(new Flat(p), 'GRAIN', tx, 0.358, zf + 0.0055, 0.56, TRIM, TRIM, false);
  f.plate(0.13, 0.19, 0.006, tx - 0.06, 0.03, zf + 0.001, TRIM); f.plate(0.11, 0.18, 0.009, tx - 0.06, 0.03, zf + 0.001, 0xffd890, true); f.plate(0.062, 0.18, 0.013, tx - 0.09, 0.03, zf + 0.001, 0xa8683c); f.plate(0.18, 0.008, 0.016, tx - 0.03, 0.222, zf + 0.001, BLACK); for (let k = 0; k < 3; k++) sack(f, tx - 0.012, 0.03 + k * 0.038, zf + 0.008, 0.9);
  win(f, tx + 0.09, 0.12, zf + 0.001, 0.042, 0.06, TRIM); win(f, tx + 0.09, 0.26, zf + 0.001, 0.042, 0.05, TRIM); win(f, tx - 0.07, 0.26, zf + 0.001, 0.042, 0.05, TRIM); lantern(p, tx + 0.035, 0.012 + 0.24, zf + 0.022);
  const zr = tz - D / 2, xl = tx - W / 2; for (let k = 0; k < 10; k++) { const y = 0.07 + k * 0.042; f.shell('rlbf', W, 0.004, 0.002, tx, y, zr - 0.001, dk(WD, 0.78)); f.shell('rtbfd', 0.002, 0.004, D, xl - 0.001, y, tz, dk(WD, 0.78)); }
  for (const s of [-1, 1]) f.shell('rlbf', 0.02, T, 0.006, tx + s * (W / 2 - 0.01), 0.03, zr - 0.002, TRIM); backWin(f, tx - 0.07, 0.3, zr, 0.044, 0.056, TRIM); backWin(f, tx + 0.07, 0.3, zr, 0.044, 0.056, TRIM); backPlate(f, 0.1, 0.16, tx, 0.03, zr, TRIM); backPlate(f, 0.084, 0.15, tx, 0.03, zr - 0.002, 0xa8683c); for (let k = 0; k < 2; k++) sack(f, tx + 0.1 + k * 0.05, 0, zr - 0.03, 1);
  // le silo de tôle cerclée, son toit pointu, l'échelle ; le tuyau qui l'emplit depuis le lanterneau
  const sx = 0.28, sz = -0.3, R = 0.125; f.wall(R, R, 0.42, 12, sx, 0, sz, STEEL); f.cup(R + 0.012, R + 0.012, 0.024, 12, sx, 0, sz, C.darkstone); for (let k = 0; k < 5; k++) f.wall(R + 0.003, R + 0.003, 0.01, 12, sx, 0.06 + k * 0.082, sz, dk(STEEL, 0.78));
  f.wall(0.03, R + 0.016, 0.085, 12, sx, 0.415, sz, TIN); f.cyl(0.03, 0.03, 0.03, 8, sx, 0.5, sz, dk(TIN, 0.85)); f.wall(0, 0.04, 0.022, 8, sx, 0.53, sz, TIN);
  { const q = f.sub(sx, sz, 0.5); for (const s of [-1, 1]) q.tube([s * 0.02, 0, R + 0.012], [s * 0.02, 0.43, R + 0.012], 0.004, BLACK, false, 3); for (let k = 0; k < 9; k++) q.plate(0.04, 0.005, 0.004, 0, 0.035 + k * 0.045, R + 0.012, BLACK); q.sub(0, 0, -1.1).add(new THREE.CylinderGeometry(0.012, 0.018, 0.07, 6, 1, true), 0, 0.08, R + 0.02, dk(STEEL, 0.7), false, 0, -0.8); }
  f.tube([tx + 0.08, 0.66, tz + 0.02], [sx, 0.535, sz + 0.01], 0.014, dk(TIN, 1.15), false, 6); for (const s of [-1, 1]) f.tube([0.02 + s * 0.05, 0.0, tz + s * 0.02], [0.0, 0.595, tz + 0.016], 0.005, C.darkwood, false, 3); f.tube([-0.01, 0.25, tz - 0.01], [0.045, 0.25, tz + 0.02], 0.004, C.darkwood, false, 3);
  // la locomobile : chaudière cerclée de laiton, foyer, haute cheminée, grandes roues ; le volant tourne, la courroie file
  { const q = f.sub(-0.32, 0.1, 0); q.add(new THREE.CylinderGeometry(0.043, 0.043, 0.18, 9).rotateZ(PI / 2), 0, 0.1, 0, LOCO); for (const x of [-0.05, 0.01]) q.add(new THREE.CylinderGeometry(0.0445, 0.0445, 0.008, 9, 1, true).rotateZ(PI / 2), x, 0.1, 0, BRASS); q.box(0.062, 0.11, 0.092, 0.075, 0.04, 0, LOCO); q.box(0.066, 0.008, 0.096, 0.075, 0.148, 0, BRASS); q.shell('ltbfd', 0.004, 0.04, 0.045, 0.107, 0.06, 0, 0xff7a2a, true);
    q.wall(0.014, 0.018, 0.17, 7, -0.07, 0.13, 0, BLACK); q.wall(0.026, 0.014, 0.024, 7, -0.07, 0.3, 0, BRASS); q.box(0.08, 0.026, 0.03, 0.0, 0.138, 0, BLACK); const [mx, my, mz] = q.w(-0.07, 0.34, 0); K.smoke(mx, my, mz, 2);
    disc(q, 0.062, 0.05, 0.06, 0.05, 0xa83a2e, BRASS); disc(q, -0.062, 0.036, 0.05, 0.036, 0xa83a2e, BRASS); for (const [x, r] of [[0.062, 0.05], [-0.062, 0.036]]) q.add(new THREE.CylinderGeometry(r, r, 0.014, 9, 1, true).rotateX(PI / 2), x, r, -0.055, 0x7a2a22);
    const piv = q.w(0.005, 0.14, 0.066), t = f.on(K.turn(piv, [0, 0, 1], -0.9), piv), a = -0.315, b = 0.14, c = 0.166; t.add(new THREE.TorusGeometry(0.046, 0.007, 3, 11), a, b, c, BLACK); for (let k = 0; k < 2; k++) t.add(new THREE.BoxGeometry(0.086, 0.01, 0.006), a, b, c, 0x8a3a2e, false, (k * PI) / 2); t.add(new THREE.CircleGeometry(0.014, 6), a, b, c + 0.006, BRASS); }
  f.tube([-0.31, 0.187, 0.167], [-0.05, 0.151, 0.167], 0.0035, 0x6a4a34, false, 4); f.tube([-0.31, 0.093, 0.167], [-0.05, 0.111, 0.167], 0.0035, 0x6a4a34, false, 4);
  folk(K, f, -0.44, 0.18, 1.75, 0x3a4a6a, { hat: 'cap', hatColor: BLACK, apron: 0x6a5a4a, L: [-0.03, 0.1, 0.05], R: [0.03, 0.16, 0.06], work: { s: 1, amp: 0.2, freq: 1.6, tool: (h) => { h.wall(0.005, 0.014, 0.024, 6, 0.03, 0.152, 0.072, BRASS); h.tube([0.03, 0.172, 0.076], [0.026, 0.172, 0.108], 0.002, BRASS, false, 3); } } });
  for (const [x, z, r] of [[-0.46, 0.0, 0.026], [-0.43, 0.03, 0.02], [-0.47, 0.045, 0.018]]) f.ball(r, x, r * 0.4, z, 0x34343a);
  // la batteuse : caisse saumon à croisillons, poulie, bouches à grain ; l'homme qui l'engrène à la fourche
  { const q = f.sub(0.045, 0.09, 0); q.box(0.27, 0.105, 0.11, 0, 0.045, 0, SAL); q.box(0.28, 0.01, 0.12, 0, 0.15, 0, TRIM); for (let k = 0; k < 4; k++) q.plate(0.01, 0.105, 0.006, -0.13 + k * 0.0867, 0.045, 0.056, TRIM); for (let k = 0; k < 3; k++) q.add(new THREE.BoxGeometry(0.1, 0.007, 0.004), -0.087 + k * 0.087, 0.0975, 0.057, TRIM, false, k % 2 ? 0.8 : -0.8);
    for (const x of [-0.095, 0.095]) { disc(q, x, 0.036, 0.062, 0.036, 0x5a6a4a, BRASS); q.add(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 9, 1, true).rotateX(PI / 2), x, 0.036, -0.06, 0x3a4a32); }
    disc(q, -0.095, 0.131, 0.076, 0.022, BLACK, BRASS, 0.01); q.box(0.1, 0.028, 0.09, -0.05, 0.16, 0, dk(SAL, 0.86)); q.plate(0.08, 0.002, 0.07, -0.05, 0.1872, 0, WHEAT); sheaf(q, -0.012, 0.19, 0, 1, 1.45);
    // le monte-paille : la planche, ses joues, les bouchons de paille et le chapeau avalé
    const L = 0.26, a = 0.72; for (const [w, h, d, z, c] of [[L, 0.008, 0.066, 0, C.wood], [L, 0.022, 0.005, 0.034, SAL], [L, 0.022, 0.005, -0.034, SAL]]) q.add(new THREE.BoxGeometry(w, h, d).translate(w / 2, 0, 0), 0.13, 0.115 + (h > 0.01 ? 0.006 : 0), z, c, false, a); for (let k = 0; k < 4; k++) q.add(new THREE.OctahedronGeometry(0.026).scale(1.1, 0.7, 1.05), 0.165 + k * 0.045, 0.158 + k * 0.0395, 0, k % 2 ? WHEAT : STRAW, false, a, 0, k); q.tube([0.3, 0, -0.03], [0.28, 0.24, -0.03], 0.005, C.darkwood, false, 3);
    q.add(new THREE.CylinderGeometry(0.034, 0.034, 0.005, 9), 0.332, 0.312, 0, 0xe8cf8a, false, 0.5); q.add(new THREE.CylinderGeometry(0.017, 0.02, 0.022, 7), 0.327, 0.324, 0, 0xe8cf8a, false, 0.5); q.add(new THREE.CylinderGeometry(0.0205, 0.0215, 0.007, 7, 1, true), 0.3295, 0.318, 0, 0xc8402e, false, 0.5); }
  folk(K, f, 0.13, 0.08, -PI / 2, 0xe8dcc8, { y: 0.16, legs: 0x4a5a78, hat: 'brim', hatColor: STRAW, L: [-0.014, 0.265, 0.058], R: [0.018, 0.235, 0.03], work: { s: 1, amp: 0.45, freq: 0.9, tool: (h) => { h.tube([0.026, 0.225, 0.0], [0.004, 0.285, 0.12], 0.004, C.wood, false, 4); h.add(new THREE.OctahedronGeometry(0.03).scale(1, 0.7, 1), 0.002, 0.3, 0.14, WHEAT); } } });
  // le tas de paille, et l'homme sans chapeau qui réclame le sien
  rick(f, 0.41, 0.02, 1.05); f.ball(0.05, 0.34, 0.012, 0.06, STRAW, false, 1, 0.5, 1); litter(f, 0.32, 0.12, 0.12, 9, 84);
  folk(K, f, 0.36, 0.23, PI - 0.1, 0xa84a3a, { bald: true, beard: [0x5a3a24, 0.012, 0.034], legs: 0x4a4038, skin: 0xe8b894, step: 0.016, L: [-0.046, 0.205, 0.02], R: [0.036, 0.215, 0.03], work: { s: 1, amp: 0.35, freq: 2.4 } });
  // les sacs qu'on remplit, le porteur ; les gerbes qui attendent
  sack(f, 0.12, 0, 0.18, 1.3, SACKC, true); sack(f, 0.185, 0, 0.175, 1.25); sack(f, 0.215, 0, 0.215, 1.2); folk(K, f, 0.1, 0.265, PI - 0.25, 0x7a8a9a, { legs: 0x5a4a3a, hat: 'cap', hatColor: 0x6a5a48, L: [-0.022, 0.085, 0.055], R: [0.022, 0.085, 0.055] });
  { const q = folk(K, f, -0.13, -0.09, 2.5, 0xc8a86a, { legs: 0x3a4a5a, step: 0.024, hat: 'cap', hatColor: 0x3a3a40, R: [0.03, 0.19, 0.012], L: [-0.036, 0.09, 0.03] }); q.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1, 0.8, 1.45), 0.03, 0.166, -0.014, SACKC); }
  for (const [x, y, z, r] of [[0.02, 0, -0.03, 0.2], [0.07, 0, -0.05, 2.9], [0.045, 0.03, -0.04, 1.2], [0.12, 0, -0.02, -0.4]]) sheaf(f, x, y + 0.024, z, 1.1, -1.5, false, r);
  // la table des batteurs : la nappe à carreaux, la soupe, les miches ; la fermière qui sonne le repas
  { const q = f.sub(-0.22, 0.395, 0.06); q.box(0.26, 0.008, 0.085, 0, 0.062, 0, WHITE); q.plate(0.26, 0.024, 0.002, 0, 0.04, 0.043, WHITE); for (let k = 0; k < 5; k++) { q.plate(0.026, 0.024, 0.003, -0.104 + k * 0.052, 0.04, 0.043, 0xc8483a); q.add(new THREE.PlaneGeometry(0.026, 0.085).rotateX(-PI / 2), -0.104 + k * 0.052, 0.0708, 0, 0xd86a5a); } for (const s of [-1, 1]) q.shell('tb', 0.012, 0.062, 0.07, s * 0.11, 0, 0, C.darkwood);
    loaf(q, -0.09, 0.07, 0.008, 0.024, 0.3, 1.5); loaf(q, 0.095, 0.07, -0.012, 0.022, -0.4, 1.6); q.wall(0.026, 0.019, 0.026, 8, 0.0, 0.07, 0, 0x8a94a0); q.add(new THREE.CircleGeometry(0.024, 8).rotateX(-PI / 2), 0, 0.092, 0, 0xe8903a); q.wall(0.008, 0.014, 0.03, 6, 0.05, 0.07, 0.018, 0xc87a54); q.box(0.2, 0.008, 0.03, 0.01, 0.036, 0.088, C.wood); for (const s of [-1, 1]) q.shell('tb', 0.01, 0.036, 0.026, 0.01 + s * 0.08, 0, 0.088, C.darkwood); }
  folk(K, f, -0.43, 0.37, 0.7, 0x5a7a9a, { skirt: 0x7a4a6a, apron: WHITE, long: true, hair: 0x8a5a30, skin: 0xf0c8a4, L: [-0.042, 0.066, 0.01], R: [0.04, 0.2, 0.03], work: { s: 1, amp: 0.3, freq: 3.2, axis: [0, 0, 1], tool: (h) => { h.wall(0.006, 0.018, 0.024, 7, 0.04, 0.206, 0.03, BRASS); h.box(0.005, 0.014, 0.005, 0.04, 0.186, 0.03, C.darkwood); } } });
  // les tournesols contre la palissade, le bec de gaz
  for (const [k, x] of [0.3, 0.36, 0.42].entries()) { const h = 0.15 + (k % 2) * 0.03; f.tube([x, 0, 0.42], [x, h, 0.42], 0.004, 0x6a9a4a, false, 3); f.add(new THREE.CylinderGeometry(0.028, 0.028, 0.006, 8).rotateX(PI / 2 - 0.2), x, h, 0.426, 0xf2c23a); f.add(new THREE.CircleGeometry(0.014, 6).rotateX(-0.2), x, h, 0.431, 0x5a3a24); f.add(new THREE.OctahedronGeometry(0.016).scale(1.3, 0.4, 0.8), x + 0.012, h * 0.5, 0.424, 0x6a9a4a); }
  for (let k = 0; k < 6; k++) f.box(0.02, 0.07, 0.008, 0.25 + k * 0.042, 0, 0.45, TRIM); f.shell('b', 0.24, 0.01, 0.006, 0.355, 0.035, 0.446, dk(TRIM, 0.9));
  lampPost(f, 0.02, 0.41, 0.25); tufts(f, [[-0.47, -0.12], [0.47, 0.16], [0.14, 0.45]]);
}
function far3(q: Parts, WD: number, LOCO: number) {
  const f = new Lean(q), tx = -0.28, tz = -0.31, TIN = 0x707a86;
  f.box(0.3, 0.48, 0.27, tx, 0, tz, WD); f.gable(0.34, 0.12, 0.32, tx, 0.47, tz, TIN); f.box(0.17, 0.2, 0.13, tx, 0.51, tz, WD); f.gable(0.2, 0.075, 0.17, tx, 0.705, tz, TIN); f.plate(0.27, 0.07, 0.006, tx, 0.345, tz + 0.136, 0x6a5a4e); f.plate(0.19, 0.03, 0.009, tx, 0.365, tz + 0.136, 0xf4ecdc); f.plate(0.11, 0.18, 0.009, tx - 0.06, 0.03, tz + 0.136, 0xffd890, true); f.plate(0.05, 0.06, 0.009, tx + 0.09, 0.12, tz + 0.136, LIT, true);
  f.wall(0.125, 0.125, 0.42, 9, 0.28, 0, -0.3, 0xb4bcc4); f.wall(0, 0.14, 0.13, 9, 0.28, 0.415, -0.3, TIN); f.tube([tx + 0.08, 0.66, tz], [0.28, 0.535, -0.3], 0.016, TIN, false, 3);
  f.box(0.2, 0.1, 0.09, -0.32, 0.04, 0.1, LOCO); f.box(0.18, 0.05, 0.11, -0.32, 0, 0.1, 0xa83a2e); f.wall(0.02, 0.02, 0.2, 5, -0.39, 0.13, 0.1, 0x2a2a2e); f.box(0.27, 0.13, 0.12, 0.045, 0.03, 0.09, 0xd8765a); f.add(new THREE.BoxGeometry(0.26, 0.03, 0.07).translate(0.13, 0, 0), 0.175, 0.13, 0.09, STRAW, false, 0.72); f.wall(0, 0.105, 0.19, 7, 0.4, 0, 0.02, STRAW);
  f.box(0.26, 0.07, 0.09, -0.24, 0, 0.385, 0xe8b8a8); f.box(0.24, 0.12, 0.02, 0.355, 0.03, 0.43, 0xd8c04a); blob(f, 0.13, 0.08, 0.16, 0xe8dcc8); blob(f, 0.36, 0.23, 0, 0xa84a3a); blob(f, -0.44, 0.18, 0, 0x3a4a6a); blob(f, 0.1, 0.265, 0, 0x7a8a9a); blob(f, -0.06, 0.38, 0, 0x5a7a9a);
}

// ---------- Époque moderne ----------

/** Citrouille à côtes, posée, de rayon `r` */
function pumpkin(f: Lean, x: number, y: number, z: number, r: number, c = 0xf08a2c, n = 7) { for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; f.add(new THREE.IcosahedronGeometry(r * 0.62, 0).scale(1, 1.25, 1), x + Math.cos(a) * r * 0.45, y + r * 0.74, z + Math.sin(a) * r * 0.45, dk(c, k % 2 ? 0.94 : 1.04), false, 0, 0, -a); } f.add(new THREE.CylinderGeometry(r * 0.1, r * 0.17, r * 0.36, 5, 1, true), x, y + r * 1.62, z, 0x5a8a3a, false, 0.25); }

/** Époque moderne : la serre aux tomates */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), POP = [0x3f9a5a, 0x2f7fb8, 0xd8603a][v], FR = 0xf2f4f4, GL = 0xcfe8ee, CONC = 0xd2cdc2, YEL = [0xf2b83a, 0xe8703a, 0x4a9ad0][v], TOM = 0xe0402e;
  ground(f, 0, 0.22, 0.47, 0.24, 0xcbbd9f, 91, 0, 18, 4);
  // la serre : trois chapelles de verre. Les vitres du fond se voient par transparence, celles de devant ne sont que des montants
  const x0 = -0.45, S = 0.3, zb = -0.46, zf = -0.06, D = zf - zb, h = 0.2, g = 0.095, y0 = 0.03, cz = (zb + zf) / 2;
  f.box(0.93, y0, D + 0.03, 0, 0, cz, CONC);
  const tri = (a: V3, b: V3, c: V3, col: number) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); f.add(q, 0, 0, 0, col, true); };
  f.add(new THREE.PlaneGeometry(0.9, h), 0, y0 + h / 2, zb, GL, true); f.add(new THREE.PlaneGeometry(D, h).rotateY(PI / 2), x0, y0 + h / 2, cz, dk(GL, 0.95), true); f.add(new THREE.PlaneGeometry(0.9, h).rotateY(PI), 0, y0 + h / 2, zb - 0.004, dk(GL, 0.86));
  for (let s = 0; s < 3; s++) { const a = x0 + s * S; tri([a, y0 + h, zb], [a + S, y0 + h, zb], [a + S / 2, y0 + h + g, zb], GL); }
  for (const x of [x0, x0 + S, x0 + 2 * S, x0 + 3 * S]) { f.shell('', 0.022, 0.014, D + 0.02, x, y0 + h, cz, FR); for (const z of [zb, cz, zf]) f.shell('tb', 0.012, h, 0.012, x, y0, z, FR); }
  const sl = Math.hypot(S / 2, g), an = Math.atan2(g, S / 2);
  for (let s = 0; s < 3; s++) { const m = x0 + (s + 0.5) * S; f.shell('b', 0.014, 0.012, D + 0.02, m, y0 + h + g, cz, FR); f.shell('tb', 0.008, h + g, 0.008, m, y0, zf, FR); f.shell('b', S, 0.01, 0.008, m, y0 + 0.1, zf, FR);
    for (const e of [-1, 1]) { for (const t of [0, 0.25, 0.5, 0.75, 1]) f.add(new THREE.BoxGeometry(sl, 0.008, 0.009), m + (e * S) / 4, y0 + h + g / 2 + 0.006, zb + D * t, FR, false, -e * an);
      // une vitre blanchie à la chaux sur trois, les ouvrants soulevés au faîte
      for (let t = 0; t < 4; t++) if ((t + s * 2 + (e > 0 ? 1 : 0)) % 3 === 0) f.add(new THREE.BoxGeometry(sl * 0.95, 0.003, D / 4 - 0.012), m + (e * S) / 4, y0 + h + g / 2 + 0.004, zb + D * (t + 0.5) / 4, 0xe6f4f6, false, -e * an); }
    f.add(new THREE.BoxGeometry(0.07, 0.004, D / 4).translate(0.035, 0, 0), m, y0 + h + g + 0.012, zb + D * (0.375 + (s % 2) * 0.25), 0xdff0f4, false, -0.12); }
  for (let k = 0; k < 6; k++) f.plate(0.138, 0.05, 0.004, x0 + 0.075 + k * 0.15, y0, zf + 0.002, 0xdaf0f2); for (const z of [zb + D / 4, zb + (D * 3) / 4]) f.shell('ltbfd', 0.004, 0.05, D / 2 - 0.014, x0 + 3 * S, y0, z, 0xdaf0f2);
  for (let k = 0; k < 6; k++) { f.shell('rltbf', 0.1, 0.1 + H(k, 98) * 0.04, 0.004, x0 + 0.075 + k * 0.15, y0 + 0.02, zb - 0.006, dk(GL, 0.66)); if (k % 2 === 0) f.shell('tbf', 0.008, h + g, 0.008, x0 + 0.15 + k * 0.15, y0, zb - 0.006, FR); } f.shell('rlbf', 0.9, 0.01, 0.008, 0, y0 + 0.1, zb - 0.008, FR); f.shell('rlbf', 0.9, 0.05, 0.006, 0, y0, zb - 0.004, 0xb8d4d8);
  // les rangs palissés sur leurs gouttières : concombres, tomates, poivrons, et les lampes de culture
  for (let r = 0; r < 6; r++) { const x = x0 + 0.075 + r * 0.15, s = Math.floor(r / 2), leaf = [0x5f9a48, 0x4f8f4a, 0x74a850][s], fruit = [0x8ac85a, TOM, 0xf2c23a][s]; f.shell('b', 0.04, 0.016, D - 0.06, x, y0 + 0.012, cz, FR);
    for (let k = 0; k < 5; k++) f.shell('b', 0.044, 0.11 + H(k, r + 92) * 0.055, 0.05, x + (H(k, r + 93) - 0.5) * 0.014, y0 + 0.028, zb + 0.06 + k * 0.071, dk(leaf, 0.86 + H(k, r + 94) * 0.28)); for (let k = 0; k < 8; k++) f.add(new THREE.OctahedronGeometry(s === 1 ? 0.0135 : 0.011).scale(1, s === 0 ? 1.7 : 1, 1), x + (k % 2 ? 0.028 : -0.024), y0 + 0.05 + H(k, r + 95) * 0.09, zb + 0.05 + k * 0.043, fruit); f.add(new THREE.OctahedronGeometry(0.0145), x + 0.006, y0 + 0.06 + (r % 3) * 0.03, zf - 0.024, fruit);
    if (r % 2 === 0) f.shell('b', 0.012, 0.006, D - 0.05, x + 0.075, y0 + h - 0.012, cz, 0xff9ae0, 'neon'); }
  // la cueilleuse sur son chariot, entre les tomates
  f.box(0.055, 0.012, 0.09, 0, y0 + 0.022, zf - 0.06, YEL); folk(K, f, 0, zf - 0.07, 0.5, POP, { y: y0 + 0.034, legs: 0x3a4a6a, hat: 'cap', hatColor: WHITE, long: true, L: [-0.026, 0.165, 0.052], R: [0.03, 0.2, 0.045], work: { s: 1, amp: 0.25, freq: 1.2, tool: (q, m) => q.add(new THREE.OctahedronGeometry(0.014), m[0], m[1] + 0.014, m[2] + 0.012, TOM) } });
  // l'enseigne : la grosse tomate sur son mât, allumée la nuit
  f.tube([0.455, 0, 0.02], [0.455, 0.36, 0.02], 0.007, 0x5a626a, false, 5); f.ball(0.048, 0.455, 0.385, 0.02, 0xff5a3c, true, 1, 0.86, 1, 1); for (let k = 0; k < 5; k++) f.add(new THREE.ConeGeometry(0.01, 0.034, 3, 1, true).translate(0, 0.017, 0).rotateZ(1.25).rotateY(k * 1.257), 0.455, 0.42, 0.02, 0x4f9a48);
  // l'étal : étagère en gradins, auvent rayé, pain frais, le maraîcher, la cliente et son panier
  { const q = f.sub(0.27, 0.19, 0.06); for (const s of [-1, 1]) { q.tube([s * 0.13, 0, 0.05], [s * 0.13, 0.215, 0.05], 0.005, FR, false, 4); q.tube([s * 0.13, 0, -0.06], [s * 0.13, 0.26, -0.06], 0.005, FR, false, 4); } for (let k = 0; k < 7; k++) q.add(new THREE.BoxGeometry(0.0415, 0.006, 0.17), -0.1245 + k * 0.0415, 0.243, 0.01, k % 2 ? WHITE : POP, false, 0, 0.36); for (let k = 0; k < 7; k++) q.plate(0.0415, 0.022, 0.003, -0.1245 + k * 0.0415, 0.19, 0.09, k % 2 ? WHITE : POP);
    q.box(0.27, 0.05, 0.13, 0, 0, 0.0, 0xb88a58); q.box(0.27, 0.036, 0.06, 0, 0.05, -0.03, 0xa87a4c); [TOM, 0xf28a3c, 0x7fb850].forEach((c, k) => crate(q, -0.088 + k * 0.088, 0.05, 0.034, 0, c, 5)); [0xf2d04a, 0x7a4a9a].forEach((c, k) => crate(q, -0.088 + k * 0.088, 0.086, -0.03, 0, c, 5)); q.wall(0.03, 0.022, 0.04, 7, 0.09, 0.086, -0.03, 0xb8925a); for (let k = 0; k < 4; k++) q.add(new THREE.CylinderGeometry(0.007, 0.007, 0.075, 5), 0.078 + (k % 2) * 0.024, 0.14, -0.038 + Math.floor(k / 2) * 0.016, k % 2 ? CRUST : dk(CRUST, 1.2), false, (k - 1.5) * 0.18); q.tube([-0.12, 0.226, 0.08], [0.12, 0.226, 0.08], 0.0045, LIT, true, 3);
    folk(K, q, 0.02, -0.095, 0, 0xf2ead8, { apron: POP, hat: 'brim', hatColor: STRAW, L: [-0.03, 0.115, 0.05], R: [0.036, 0.19, 0.03], work: { s: 1, amp: 0.3, freq: 1.5, axis: [0, 0, 1] } }); }
  { const q = folk(K, f, 0.24, 0.345, PI + 0.2, [0xe8a03a, 0xc85a8a, 0x4a8a9a][v], { skirt: 0x4a5a8a, long: true, hair: 0x4a2a1e, R: [0.03, 0.12, 0.055], L: [-0.045, 0.07, 0.02] }); q.wall(0.026, 0.02, 0.026, 7, -0.05, 0.026, 0.024, 0xb8925a); for (const a of [-0.01, 0.01]) q.add(new THREE.OctahedronGeometry(0.013), -0.05 + a, 0.056, 0.024 + a, a < 0 ? TOM : 0x7fb850); }
  kid(K, f, 0.33, 0.35, PI - 0.3, 0xf2c84b, { legs: 0x4a6a9a, R: [0.02, 0.135, 0.032], L: [-0.036, 0.07, 0.01] }); f.ball(0.014, 0.327, 0.112, 0.322, TOM);
  // le chariot élévateur que la citrouille géante fait basculer ; le chauffeur en l'air, le voisin qui se tient la tête
  tilted(f, -0.25, 0.0, 0.235, PI - 0.2, 0.3, (q) => { for (const z of [-0.042, 0.042]) { q.add(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 8).rotateX(PI / 2), 0, 0.024, z, 0x26262a); q.add(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8).rotateX(PI / 2), 0.11, 0.022, z, 0x26262a); q.shell('b', 0.01, 0.2, 0.01, -0.026, 0.02, z * 0.7, 0x4a5058); q.box(0.1, 0.006, 0.016, -0.08, 0.045, z * 0.62, 0x4a5058); q.tube([0.0, 0.1, z], [0.016, 0.2, z], 0.004, 0x3a4048, false, 3); q.tube([0.1, 0.1, z], [0.09, 0.2, z], 0.004, 0x3a4048, false, 3); }
    q.box(0.14, 0.04, 0.075, 0.056, 0.024, 0, YEL); q.box(0.05, 0.045, 0.075, 0.105, 0.06, 0, dk(YEL, 0.85)); q.shell('b', 0.085, 0.007, 0.092, 0.052, 0.2, 0, 0x3a4048); q.shell('b', 0.012, 0.012, 0.07, -0.026, 0.2, 0, YEL); q.box(0.036, 0.02, 0.05, 0.052, 0.062, 0, 0x3a3a40); q.ball(0.01, 0.05, 0.216, 0, 0xffa03a, true); q.box(0.115, 0.01, 0.12, -0.085, 0.051, 0, 0xc8a070); pumpkin(q, -0.098, 0.056, 0, 0.078);
    folk(K, q, 0.056, 0, -PI / 2, 0x4a7ab8, { sit: true, y: 0.082, hat: 'cap', hatColor: POP, legs: 0x3a3a48, skin: 0xe8b894, L: [-0.036, 0.222, 0.05], R: [0.036, 0.222, 0.05] }); });
  { const q = f.sub(-0.148, 0.29, 0.35); q.add(new THREE.CircleGeometry(0.018, 8), 0.004, 0.056, 0.036, 0x3a6ad0, false, 0, -0.1); q.add(new THREE.CircleGeometry(0.009, 6), 0.004, 0.0562, 0.038, 0xf8e08a); for (const s of [-1, 1]) q.add(new THREE.PlaneGeometry(0.01, 0.03), 0.004 + s * 0.008, 0.032, 0.037, 0x3a6ad0, false, s * 0.25); }
  folk(K, f, -0.01, 0.24, -1.2, 0xd8a08a, { legs: 0x4a5a78, hair: 0x4a4038, L: [-0.026, 0.176, 0.012], R: [0.026, 0.176, 0.012] });
  // devant : le carré de salades et son arroseur, l'épouvantail au gilet fluo ; la cuve d'eau de pluie, le vélo
  f.shell('b', 0.24, 0.03, 0.11, 0.0, 0, 0.42, 0xb88a58); f.add(new THREE.PlaneGeometry(0.226, 0.096).rotateX(-PI / 2), 0, 0.0315, 0.42, SOIL); for (let k = 0; k < 10; k++) veg(f, -0.09 + (k % 5) * 0.045, 0.03, 0.398 + Math.floor(k / 5) * 0.045, 0.02, k % 3 === 1 ? 0xa04a5a : k % 2 ? 0x8ac85a : 0x6aa84a);
  { const q = f.sub(-0.4, 0.42, 0.5); q.tube([0, 0, 0], [0, 0.19, 0], 0.006, C.wood, false, 4); q.tube([-0.075, 0.132, 0], [0.075, 0.132, 0], 0.0055, C.wood, false, 4); q.shell('b', 0.052, 0.07, 0.034, 0, 0.074, 0, 0xd8f03a); q.plate(0.053, 0.008, 0.002, 0, 0.098, 0.018, 0xe8eef0); q.ball(0.022, 0, 0.17, 0, SACKC); q.box(0.04, 0.009, 0.004, 0, 0.17, 0.021, 0x1e1e24); q.cyl(0.034, 0.034, 0.005, 8, 0, 0.184, 0, STRAW); q.wall(0.012, 0.018, 0.02, 6, 0, 0.188, 0, STRAW); crow(q, 0.055, 0.138, 0, -1.2); crow(q, -0.055, 0.138, 0, -1.9); }
  f.wall(0.045, 0.045, 0.1, 9, -0.43, 0, 0.03, POP); f.wall(0.047, 0.047, 0.008, 9, -0.43, 0.092, 0.03, dk(POP, 0.7)); f.add(new THREE.CircleGeometry(0.044, 9).rotateX(-PI / 2), -0.43, 0.09, 0.03, 0x5aa8c8); f.tube([-0.43, 0.1, -0.02], [-0.44, 0.235, -0.045], 0.005, FR, false, 4);
  tufts(f, [[0.46, 0.44], [0.16, 0.46], [-0.47, 0.18]]);
}
function far4(q: Parts, POP: number, YEL: number) {
  const f = new Lean(q), x0 = -0.45, S = 0.3, cz = -0.26, FR = 0xf2f4f4;
  f.box(0.93, 0.03, 0.43, 0, 0, cz, 0xd2cdc2); f.add(new THREE.PlaneGeometry(0.9, 0.2), 0, 0.13, -0.46, 0xcfe8ee, true); f.add(new THREE.PlaneGeometry(0.4, 0.2).rotateY(PI / 2), -0.45, 0.13, cz, 0xcfe8ee, true); f.add(new THREE.PlaneGeometry(0.9, 0.2).rotateY(PI), 0, 0.13, -0.464, 0xb8d0d6);
  for (let s = 0; s < 3; s++) { const m = x0 + (s + 0.5) * S; for (const e of [-1, 1]) f.add(new THREE.BoxGeometry(0.176, 0.006, 0.2), m + (e * S) / 4, 0.28, cz + (e * (s % 2 ? 1 : -1)) * 0.1, 0xe6f4f6, false, -e * 0.565); f.box(0.02, 0.014, 0.42, m, 0.32, cz, FR); f.shell('b', 0.24, 0.15, 0.34, m, 0.04, cz, [0x5f9a48, 0x4f8f4a, 0x74a850][s]); f.shell('b', 0.24, 0.02, 0.35, m, 0.09, cz, [0x8ac85a, 0xe0402e, 0xf2c23a][s]); }
  for (let k = 0; k < 4; k++) f.shell('tb', 0.016, 0.2, 0.016, x0 + k * S, 0.03, -0.06, FR); f.ball(0.05, 0.455, 0.385, 0.02, 0xff5a3c, true); f.shell('tb', 0.014, 0.35, 0.014, 0.455, 0, 0.02, 0x5a626a);
  f.box(0.28, 0.1, 0.13, 0.27, 0, 0.19, 0xb88a58); f.add(new THREE.BoxGeometry(0.29, 0.008, 0.17), 0.27, 0.243, 0.2, POP, false, 0, 0.36); f.box(0.16, 0.12, 0.08, -0.31, 0.06, 0.22, YEL); f.ball(0.09, -0.15, 0.07, 0.25, 0xf08a2c); f.box(0.24, 0.05, 0.11, 0, 0, 0.42, 0x6aa84a); f.box(0.08, 0.1, 0.08, -0.43, 0, 0.03, POP);
  blob(f, 0.24, 0.345, 0, POP); blob(f, -0.01, 0.24, 0, 0xd8a08a); blob(f, -0.4, 0.42, 0.03, 0xd8f03a);
}

// ---------- Futur ----------

/** Futur : la roue hydroponique */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0xffb43c, 0x9aff5a, 0x5ae0ff][v], HULL = 0xf4f2ec, GREY = 0xa8b0b8, SOCKET = 0x2c3238, SUN = 0xfff0a0, TILE = 0xdedace;
  // les dalles claires, le bassin aux radeaux de salades
  for (let k = 0; k < 9; k++) mark(f, 0.02 + (k % 3) * 0.13 + (Math.floor(k / 3) % 2) * 0.04, 0.2 + Math.floor(k / 3) * 0.1, 0.12, 0.09, dk(TILE, 0.92 + H(k, 101) * 0.12), 0.001 + k * 0.0001);
  const wx = -0.09, wy = 0.415, wz = -0.24, R = 0.33;
  f.box(0.74, 0.05, 0.02, -0.09, 0, 0.09, HULL); f.box(0.74, 0.05, 0.02, -0.09, 0, -0.42, HULL); for (const s of [-1, 1]) f.box(0.02, 0.05, 0.53, -0.09 + s * 0.37, 0, -0.165, HULL); f.shell('rlbd', 0.74, 0.006, 0.003, -0.09, 0.036, 0.1, NEON, 'neon'); f.shell('ltbfd', 0.003, 0.006, 0.53, 0.281, 0.036, -0.165, NEON, 'neon');
  p.water(rectWater(0.72, 0.49, 0.05), -0.09, 0.012 + 0.036, -0.165, 0x4fb0c2); f.add(new THREE.PlaneGeometry(0.72, 0.49).rotateX(-PI / 2), -0.09, 0.012, -0.165, 0x2f6a78);
  for (const [k, [x, z]] of [[-0.36, 0.03], [-0.17, 0.02], [0.04, 0.035], [0.21, -0.02], [-0.4, -0.12]].entries()) { const g = f.sub(x, z, (H(k, 102) - 0.5) * 0.5); g.box(0.13, 0.014, 0.075, 0, 0.034, 0, HULL); for (let i = 0; i < 6; i++) veg(g, -0.042 + (i % 3) * 0.042, 0.048, i < 3 ? 0.018 : -0.018, 0.019, [0x8ad05a, 0xb04a6a, 0x5fb070][(k + i % 2) % 3]); }
  // la roue : tambour blanc, terreau au dedans, les cultures par quartiers, toutes tournées vers la lampe ; elle trempe dans l'eau
  { const piv = f.w(wx, wy, wz), q = f.on(K.turn(piv, [0, 0, 1], 0.045), piv), N = 16;
    q.add(new THREE.CylinderGeometry(R, R, 0.15, N, 1, true).rotateX(PI / 2), wx, wy, wz, HULL); q.add(new THREE.CylinderGeometry(R - 0.018, R - 0.018, 0.146, N, 1, true).rotateX(PI / 2).scale(-1, 1, 1), wx, wy, wz, 0x6a5040); for (const s of [-1, 1]) q.add(new THREE.RingGeometry(R - 0.022, R + 0.004, N).rotateY(s > 0 ? 0 : PI), wx, wy, wz + s * 0.0755, GREY);
    for (let k = 0; k < 8; k++) { const a = ((k + 0.25) / 8) * PI * 2; q.add(new THREE.BoxGeometry(0.055, 0.006, 0.156), wx + Math.cos(a) * (R + 0.002), wy + Math.sin(a) * (R + 0.002), wz, NEON, 'neon', a + PI / 2); }
    for (let k = 0; k < N; k++) for (const s of [-1, 1]) { const a = ((k + 0.5) / N) * PI * 2, c = Math.floor((k / N) * 5), rr = R - 0.02, put = (g: THREE.BufferGeometry, d: number, col: number, dz = 0) => q.add(g, wx + Math.cos(a) * (rr - d), wy + Math.sin(a) * (rr - d), wz + s * 0.038 + dz, col, false, a + PI / 2);
      if (c === 0) put(new THREE.OctahedronGeometry(0.032).scale(1, 0.75, 1), 0.016, k % 2 ? 0x8ad05a : 0x6ab84a);
      else if (c === 1) { put(new THREE.ConeGeometry(0.026, 0.085, 5, 1, true), 0.042, 0x4f9a4a); put(new THREE.OctahedronGeometry(0.013), 0.034, 0xe8402e, s * 0.02); }
      else if (c === 2) { put(new THREE.ConeGeometry(0.013, 0.1, 4, 1, true), 0.05, 0x7ab050); put(new THREE.OctahedronGeometry(0.014).scale(0.8, 1.9, 0.8), 0.062, 0xf8d04a, s * 0.012); }
      else if (c === 3) { put(new THREE.OctahedronGeometry(0.028).scale(1.1, 0.6, 1.1), 0.012, 0x4f9a5a); put(new THREE.OctahedronGeometry(0.012).scale(1, 1.3, 1), 0.028, 0xf05a7a, s * 0.014); }
      else { put(new THREE.ConeGeometry(0.024, 0.06, 5, 1, true), 0.03, 0x5f9a58); put(new THREE.OctahedronGeometry(0.014).scale(0.9, 1.5, 0.9), 0.032, 0x7a3ac8, s * 0.02); } } }
  // la lampe-soleil au milieu, portée par le pylône du fond ; l'arche de lumière, les rouleaux, la feuille à soleil au sommet
  f.add(new THREE.CylinderGeometry(0.034, 0.034, 0.15, 9).rotateX(PI / 2), wx, wy, wz, SUN, 'neon'); for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 9).rotateX(PI / 2), wx, wy, wz + s * 0.082, HULL); f.add(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6, 1, true).rotateX(PI / 2), wx, wy, wz - 0.13, GREY);
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.034, 0.5, 0.026), wx + s * 0.1, 0.225, wz - 0.17, HULL, false, s * 0.42); f.box(0.036, 0.52, 0.028, wx, 0.4, wz - 0.17, HULL); f.shell('b', 0.02, 0.4, 0.004, wx, 0.46, wz - 0.154, NEON, 'neon');
  for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8).rotateX(PI / 2), wx + s * 0.17, 0.1, wz, SOCKET); f.box(0.03, 0.09, 0.03, wx + s * 0.17, 0, wz + 0.095, GREY); }
  for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; f.add(new THREE.OctahedronGeometry(0.075).scale(0.42, 1, 0.08).translate(0, 0.075, 0), wx, 0.9, wz - 0.17, k % 2 ? 0x2f4f8a : 0x3a6aa8, false, -a, 0.25); } f.ball(0.018, wx, 0.915, wz - 0.16, NEON, 'neon');
  // la boulangerie en capsule : four vitré, baguettes, le robot à la toque ; le tapis qui sort les pains
  const bx = 0.385, bz = -0.3; f.wall(0.09, 0.1, 0.22, 10, bx, 0, bz, HULL); f.add(new THREE.SphereGeometry(0.09, 10, 3, 0, PI * 2, 0, PI / 2), bx, 0.22, bz, HULL); f.wall(0.0925, 0.093, 0.01, 10, bx, 0.206, bz, NEON, 'neon'); f.wall(0.016, 0.02, 0.06, 6, bx - 0.02, 0.29, bz - 0.02, GREY); { const [a, b, c] = f.w(bx - 0.02, 0.36, bz - 0.02); K.smoke(a, b, c, 1); }
  { const q = f.sub(bx, bz, 0.12); q.plate(0.12, 0.1, 0.02, 0, 0.09, 0.092, SOCKET); q.plate(0.104, 0.084, 0.022, 0, 0.098, 0.092, 0xffc06a, true); for (let k = 0; k < 4; k++) q.add(new THREE.CapsuleGeometry(0.0085, 0.05, 1, 5), -0.036 + k * 0.024, 0.13, 0.108, k % 2 ? CRUST : dk(CRUST, 1.2), false, 0.12); }
  f.box(0.07, 0.04, 0.24, bx, 0.03, -0.08, GREY); f.box(0.062, 0.006, 0.24, bx, 0.07, -0.08, SOCKET); f.shell('ltbfd', 0.002, 0.006, 0.24, bx + 0.036, 0.05, -0.08, NEON, 'neon'); for (let k = 0; k < 4; k++) loaf(f, bx + (k % 2 - 0.5) * 0.012, 0.076, -0.17 + k * 0.058, 0.02, 0.3, k % 2 ? 1 : 1.5); f.shell('tb', 0.05, 0.03, 0.05, bx, 0, -0.08, SOCKET);
  { const q = f.sub(bx + 0.005, 0.11, -0.35); robot(K, q, 0, 0, NEON, 0xf4f4f0, true); }
  // l'épouvantail en lumière : son projecteur, le drone affolé qui perd sa salade, le corbeau pas dupe
  { const q = f.sub(0.07, 0.29, 0.25), HO = [0x5ae8ff, 0xffa0e0, 0xffd05a][v]; q.cup(0.05, 0.06, 0.024, 10, 0, 0, 0, SOCKET); q.cyl(0.036, 0.036, 0.004, 10, 0, 0.024, 0, HO, 'neon'); const b = (w: number, h: number, x: number, y: number, r = 0) => q.add(new THREE.BoxGeometry(w, h, 0.012), x, y, 0, HO, 'neon', r); b(0.01, 0.09, 0, 0.085); b(0.066, 0.1, 0, 0.175); b(0.21, 0.02, 0, 0.21); for (const s of [-1, 1]) for (const d of [-0.5, 0, 0.5]) b(0.008, 0.036, s * 0.118, 0.212 + d * 0.03, s * (1.57 + d)); q.add(new THREE.CircleGeometry(0.032, 8), 0, 0.262, 0.004, HO, 'neon'); for (const s of [-1, 1]) q.plate(0.011, 0.011, 0.004, s * 0.012, 0.262, 0.006, SOCKET); b(0.1, 0.009, 0, 0.292); q.add(new THREE.ConeGeometry(0.034, 0.05, 6), 0, 0.32, 0, HO, 'neon'); crow(q, 0.066, 0.022, 0.03, 2.2); }
  { const q = f.sub(0.22, 0.24, 0.4); q.add(new THREE.BoxGeometry(0.06, 0.02, 0.05), 0, 0.42, 0, HULL, false, 0.35); q.add(new THREE.BoxGeometry(0.02, 0.012, 0.03), -0.028, 0.41, 0, NEON, 'neon', 0.35); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { q.tube([0, 0.425, 0], [a * 0.05, 0.436 + a * 0.017, b * 0.045], 0.004, GREY, false, 3); q.add(new THREE.CylinderGeometry(0.026, 0.026, 0.003, 8), a * 0.05, 0.441 + a * 0.017, b * 0.045, 0xc8d8dc, false, 0.35); } q.add(new THREE.BoxGeometry(0.05, 0.03, 0.04), 0.004, 0.375, 0, 0xc8a060, false, 0.75); veg(q, 0.045, 0.3, 0.01, 0.022, 0x8ad05a); veg(q, 0.06, 0.24, -0.01, 0.018, 0xe8402e); }
  // le fermier, qui surveille tout ça de son transat ; le robot qui lui apporte à boire
  { const q = f.sub(-0.3, 0.3, 0.75); q.add(new THREE.BoxGeometry(0.075, 0.006, 0.09), 0, 0.05, 0.035, NEON, false, 0, 0.08); q.add(new THREE.BoxGeometry(0.075, 0.13, 0.006), 0, 0.104, -0.046, NEON, false, 0, -0.5); for (const s of [-1, 1]) { q.tube([s * 0.04, 0, 0.075], [s * 0.04, 0.16, -0.08], 0.005, C.wood, false, 4); q.tube([s * 0.04, 0, -0.07], [s * 0.04, 0.05, 0.08], 0.005, C.wood, false, 4); }
    const m = folk(K, q, 0, 0.012, 0, 0x4a7ab8, { sit: true, y: 0.054, legs: 0x5a4a3a, hat: 'brim', hatColor: 0xe8cf8a, skin: 0xe8b894, L: [-0.04, 0.09, 0.03], R: [0.04, 0.125, 0.05], work: { s: 1, amp: 0.18, freq: 0.4, tool: (h, a) => { h.wall(0.011, 0.009, 0.028, 6, a[0], a[1] - 0.004, a[2] + 0.012, 0xf28a3c); h.tube([a[0], a[1] + 0.02, a[2] + 0.012], [a[0] - 0.008, a[1] + 0.044, a[2] + 0.002], 0.002, WHITE, false, 3); } } }); m.box(0.036, 0.008, 0.004, 0, 0.156, 0.018, 0x1e1e24); }
  robot(K, f.sub(-0.17, 0.25, -1.3), 0, 0, NEON, HULL, false);
  // les bacs de fraises, les bornes
  for (const [x, z] of [[-0.42, 0.44], [0.43, 0.42]]) { f.wall(0.046, 0.036, 0.04, 8, x, 0, z, HULL); f.ball(0.04, x, 0.046, z, 0x5fae58, false, 1, 0.6, 1); for (let k = 0; k < 4; k++) f.add(new THREE.OctahedronGeometry(0.01).scale(1, 1.3, 1), x + Math.cos(k * 1.7) * 0.034, 0.054, z + Math.sin(k * 1.7) * 0.034, 0xf0405a); }
  f.box(0.2, 0.034, 0.05, 0.2, 0, 0.475, HULL); f.shell('rlbd', 0.2, 0.006, 0.003, 0.2, 0.018, 0.501, NEON, 'neon'); for (let k = 0; k < 14; k++) { const x = 0.112 + k * 0.0135, z = 0.466 + (k % 2) * 0.018, a = 0.07 + H(k, 104) * 0.03; f.tube([x, 0.03, z], [x, 0.03 + a, z], 0.002, 0xc8b050, false, 3); f.add(new THREE.ConeGeometry(0.0075, 0.034, 3, 1, true), x, 0.04 + a, z, EAR); }
  kid(K, f, 0.29, 0.13, 1.5, [0xe85a7a, 0x4a8ad8, 0xf2a03a][v], { legs: 0x3a4a6a, long: true, hair: 0x8a5a30, L: [-0.02, 0.15, 0.05], R: [0.02, 0.15, 0.05] });
  for (let k = 0; k < 3; k++) { const x = 0.33 + k * 0.06, z = -0.445; f.wall(0.02, 0.022, 0.3 + (k % 2) * 0.06, 7, x, 0, z, HULL); for (let i = 0; i < 6; i++) f.add(new THREE.OctahedronGeometry(0.014).scale(1, 0.7, 1), x + Math.sin(i * 2.2) * 0.022, 0.05 + i * 0.044, z + Math.cos(i * 2.2) * 0.022, i % 2 ? 0x8ad05a : 0x5fb070); }
  tufts(f, [[0.47, 0.18], [-0.47, 0.22]], 0x6aa850);
}
/** Robot sur roulettes, tourné vers +z local : `chef` : coiffé d'une toque, il tend un pain ; sinon il porte un plateau */
function robot(K: ModelKit, f: Lean, x: number, z: number, neon: number, hull: number, chef: boolean) {
  const g = f.sub(x, z, 0); g.cup(0.03, 0.034, 0.016, 8, 0, 0, 0, 0x2c3238); g.wall(0.026, 0.03, 0.07, 8, 0, 0.018, 0, hull); g.cyl(0.02, 0.026, 0.012, 8, 0, 0.088, 0, hull); g.box(0.05, 0.036, 0.04, 0, 0.106, 0, hull); g.plate(0.04, 0.018, 0.004, 0, 0.114, 0.021, 0x2c3238); for (const s of [-1, 1]) g.plate(0.007, 0.007, 0.004, s * 0.009, 0.12, 0.0225, neon, 'neon');
  for (const s of [-1, 1]) g.tube([s * 0.028, 0.076, 0], [s * 0.026, 0.07, 0.056], 0.006, 0x9aa3ad, false, 4);
  if (chef) { g.wall(0.02, 0.018, 0.022, 7, 0, 0.142, 0, WHITE); g.ball(0.028, 0, 0.176, 0, WHITE, false, 1, 0.7, 1); loaf(g, 0, 0.074, 0.062, 0.02, 0, 1.7); }
  else { g.box(0.075, 0.005, 0.045, 0, 0.074, 0.062, 0xb8c0c8); g.wall(0.011, 0.009, 0.026, 6, -0.016, 0.079, 0.064, 0xf28a3c); loaf(g, 0.018, 0.078, 0.06, 0.016); }
}
function far5(q: Parts, NEON: number) {
  const f = new Lean(q), HULL = 0xf4f2ec, wx = -0.09, wz = -0.24;
  f.box(0.74, 0.05, 0.53, -0.09, 0, -0.165, HULL); f.add(new THREE.PlaneGeometry(0.71, 0.5).rotateX(-PI / 2), -0.09, 0.052, -0.165, 0x4fb0c2); f.shell('rlbd', 0.74, 0.01, 0.003, -0.09, 0.034, 0.101, NEON, 'neon');
  for (const [x, z] of [[-0.36, 0.03], [-0.17, 0.02], [0.04, 0.035], [0.21, -0.02]]) f.box(0.13, 0.03, 0.075, x, 0.052, z, 0x7ac858);
  f.add(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 6).rotateX(PI / 2), wx, 0.415, wz, 0xfff0a0, 'neon'); for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.034, 0.5, 0.026), wx + s * 0.1, 0.225, wz - 0.17, HULL, false, s * 0.42); f.box(0.036, 0.52, 0.028, wx, 0.4, wz - 0.17, HULL); f.shell('b', 0.02, 0.4, 0.004, wx, 0.46, wz - 0.154, NEON, 'neon'); f.add(new THREE.CircleGeometry(0.13, 7, 0, PI), wx, 0.9, wz - 0.16, 0x3a6aa8);
  f.wall(0.09, 0.1, 0.22, 8, 0.385, 0, -0.3, HULL); f.wall(0, 0.09, 0.08, 8, 0.385, 0.22, -0.3, HULL); f.plate(0.11, 0.09, 0.03, 0.39, 0.095, -0.215, 0xffc06a, true); f.box(0.07, 0.08, 0.24, 0.385, 0, -0.08, CRUST);
  f.add(new THREE.BoxGeometry(0.21, 0.03, 0.02), 0.07, 0.22, 0.29, 0x5ae8ff, 'neon'); f.add(new THREE.BoxGeometry(0.07, 0.3, 0.02), 0.07, 0.17, 0.29, 0x5ae8ff, 'neon'); f.box(0.08, 0.1, 0.12, -0.3, 0, 0.3, NEON); blob(f, -0.29, 0.31, 0.04, 0x4a7ab8); blob(f, -0.17, 0.25, 0, HULL);
}

/** La ferme de l'âge `age` (0 à 5), variante `v` ; la version de loin si le kit la prend */
export function farmModel(p: Parts, age: number, K: ModelKit, v: number) {
  const a = Math.min(5, Math.max(0, age)), w = ((v % 3) + 3) % 3;
  [age0, age1, age2, age3, age4, age5][a](p, K, w);
  if (!K.far) return;
  const q = K.far();
  if (a === 0) far0(q, [0xd8b868, 0xc8a45c, 0xe2c680][w], [0xb07a4c, 0x9a6a48, 0xc08a5a][w]);
  else if (a === 1) far1(q, [0xc8694a, 0xb0563c, 0xd0885c][w], [0xb8823a, 0x8a3f32, 0x4f7a5a][w]);
  else if (a === 2) far2(q, [0xa8573c, 0x84604a, 0xb08a52][w], [0xc4baa6, 0xb8b0a2, 0xccbfa4][w]);
  else if (a === 3) far3(q, [0xd8b070, 0x8fae92, 0x86a0b4][w], [0x2f5a44, 0x7a2e2a, 0x2c4468][w]);
  else if (a === 4) far4(q, [0x3f9a5a, 0x2f7fb8, 0xd8603a][w], [0xf2b83a, 0xe8703a, 0x4a9ad0][w]);
  else far5(q, [0xffb43c, 0x9aff5a, 0x5ae0ff][w]);
}
