import * as THREE from 'three';
import { Parts } from './parts';
import { person, quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, IRON, ROPE, H, dk, slab, ladder, mason, tiledRoof, lantern, sitter, flowers, blob } from './maquette';
import { arcade, bicycle, cobbles, hound, mark, specks, tree, wheel } from './police';
import { limb } from './fire';
import { folk } from './barber';
import { discWater, fallWater, rectWater, splashWater, waterTint } from './buildingWater';
import { tuft } from './health';
import { amphora, cypress, draped, lampion, roman, slope, torch } from './antique';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le temple (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 6a, 24 déc. 2026), âges 1 à 5 (l'Antiquité au lot 14c), de
 * -1 à 1, façade vers +z. Le devant (z au-dessus de 0,7, |x| sous 0,85) reste vide à chaque âge :
 * la fête du temple y pose sa table, son prêtre et son chœur (`shows/rite.ts`), et sa lueur d'or monte en (0, 1,25, 0,1).
 * Le fil : un village et ce qu'il fait de plus beau.
 * - Antiquité, le temple peint : la grande statue d'or et d'ivoire s'est levée et a crevé le toit. Un couvreur lui fait signe de se
 *   rasseoir, le peintre finit la dernière colonne, le bœuf mange sa guirlande de fête.
 * - Moyen Âge, l'église : la cloche neuve monte au clocher, quatre haleurs sur la corde et le chien qui aide ; l'atelier du
 *   verrier, la gargouille à l'image de l'abbé, le cloître et son cochon voleur de choux.
 * - Industriel, la cathédrale : la noce sur le parvis, le voile interminable, la gargouille qui crache sur le garçon d'honneur ;
 *   la tour du midi qu'on n'a jamais finie et les compagnons qui déjeunent sur la poutre.
 * - Moderne, le centre culturel : une façade de crayons de couleur géants, le tube de peinture en toboggan, la danse et son
 *   barbu en tutu, le seau et la serpillière pris pour une œuvre.
 * - Futur, le dôme des arts : une conque géante, sa perle qui flotte, la diva dont on voit la voix monter, les ateliers volants ;
 *   le seau et la serpillière y sont au musée.
 */
const WHITE = 0xf4f2ee, GLASSES = [0xd84a3e, 0x3a6ad8, 0xf2c23a, 0x4fa860, 0x9a5ad8, 0xf28a3c], BRONZE = 0xc89a4a;

// ---------- Pièces des quatre âges ----------

/** Repère posé en (x, y, z), tourné de `ry`, agrandi de `k` */
export const at = (f: Lean, x: number, y: number, z: number, ry = 0, k = 1): Lean => new Lean(f.p, f.X(x, z), f.Z(x, z), f.ry + ry, f.k * k, f.base + y * f.k);
/** Incline ce que `draw` ajoute à `q` de `a` radians, autour du point `piv` et de l'axe `axis` (repère du modèle) */
export function tilt(q: Parts, piv: V3, axis: V3, a: number, draw: () => void) {
  const nb = q.body.length, ng = q.glow.length; draw();
  const m = new THREE.Matrix4().makeTranslation(...piv).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...axis).normalize(), a)).multiply(new THREE.Matrix4().makeTranslation(-piv[0], -piv[1], -piv[2]));
  for (const g of [...q.body.slice(nb), ...q.glow.slice(ng)]) g.applyMatrix4(m);
}
/** Carreau plat tourné vers +z, allumé la nuit */
export const pane = (f: Lean, w: number, h: number, x: number, y: number, z: number, c: number) => f.add(new THREE.PlaneGeometry(w, h), x, y + h / 2, z, c, true);
/** Vitrail en plein cintre sur une paroi tournée vers +z : l'encadrement de pierre, `n` rangs de carreaux de couleur, le haut rond */
function lancet(f: Lean, x: number, y: number, z: number, w: number, h: number, trim: number, seed: number, n = 3) {
  f.plate(w + 0.028, h + 0.012, 0.006, x, y - 0.012, z + 0.001, trim); f.add(new THREE.CircleGeometry(w / 2 + 0.014, 6, 0, PI), x, y + h, z + 0.004, trim);
  for (let j = 0; j < n; j++) for (const s of [-1, 1]) pane(f, w / 2 - 0.004, h / n - 0.006, x + s * w * 0.25, y + (j * h) / n, z + 0.0055, GLASSES[(seed + j * 2 + (s > 0 ? 1 : 0)) % 5]);
  f.add(new THREE.CircleGeometry(w / 2 - 0.003, 6, 0, PI), x, y + h + 0.002, z + 0.0055, GLASSES[(seed + 3) % 5], true);
}
/** Rosace : l'anneau de pierre, ses pétales de verre, son cœur */
function rose(f: Lean, x: number, y: number, z: number, r: number, trim: number, n = 8, seed = 0) {
  f.add(new THREE.CircleGeometry(r, n * 2), x, y, z + 0.002, trim);
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2, g = new THREE.CircleGeometry(r * 0.27, 6).scale(0.95, 1.25, 1).translate(0, r * 0.6, 0).rotateZ(-a); f.add(g, x, y, z + 0.005, GLASSES[(k + seed) % 2 ? 1 : k % 4 ? 0 : 2], true); }
  f.add(new THREE.CircleGeometry(r * 0.24, 7), x, y, z + 0.006, GLASSES[2], true); f.add(new THREE.RingGeometry(r, r * 1.16, n * 2), x, y, z + 0.007, dk(trim, 1.06));
}
/** Glacis de contrefort contre la paroi z = 0 : la pente et ses deux joues, haut de `h`, long de `d` */
function wedge(w: number, h: number, d: number): THREE.BufferGeometry {
  const a = w / 2, t = [[-a, 0, d], [a, 0, d], [a, h, 0], [-a, 0, d], [a, h, 0], [-a, h, 0], [a, 0, d], [a, 0, 0], [a, h, 0], [-a, 0, 0], [-a, 0, d], [-a, h, 0]], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat(), 3)); return g;
}
/** Moine : froc et tonsure */
function monk(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: Parameters<typeof folk>[6] = {}) {
  const g = folk(K, f, x, z, ry, c, { skirt: c, hair: 0x6a4a30, ...o }), y = (o?.y ?? 0) + (o?.sit ? 0.012 : 0.07);
  g.shell('b', 0.02, 0.003, 0.02, 0, y + 0.113, 0, 0xe8b894); g.shell('tb', 0.057, 0.007, 0.037, 0, y + 0.008, 0, 0xe0d2b0);
  return g;
}
/** Cloche de bronze, son anse en (x, y, z), haute de `s` */
function bell(f: Lean, x: number, y: number, z: number, s: number, c = BRONZE) {
  f.cyl(s * 0.27, s * 0.4, s * 0.42, 8, x, y - s * 0.5, z, c); f.wall(s * 0.4, s * 0.46, s * 0.3, 8, x, y - s * 0.78, z, dk(c, 0.95)); f.wall(s * 0.46, s * 0.64, s * 0.2, 8, x, y - s * 0.97, z, c);
  f.wall(s * 0.415, s * 0.415, s * 0.05, 8, x, y - s * 0.53, z, dk(c, 1.25)); f.ball(s * 0.12, x, y - s * 0.98, z, IRON); f.box(s * 0.12, s * 0.1, s * 0.05, x, y - s * 0.09, z, dk(c, 0.8));
}

// ---------- Antiquité : le temple de la déesse debout ----------

/** Le plateau (demi-largeur, arrière, avant), les hauteurs du sol, du haut des colonnes et de l'égout, le toit (demi-largeur, montée) */
const TW = 0.6, TB = -0.84, TF = 0.54, PY = 0.13, CY = 0.5, EY = 0.605, EW = 0.67, RH = 0.25;
/** Le trou du toit : demi-largeur, arrière, avant ; la déesse se tient en son milieu */
const HW = 0.32, HB = -0.38, HF = 0.12, GZ = -0.13, SUN = 0xf2b83a, IVORY = 0xf8ecda;
/** Par variante : le toit, les murs et le bas des colonnes, la frise */
const PAINT = [[0x3f7fc0, 0xc0432e, 0x2f62a0], [0x2f9a8c, 0xc8822e, 0xa83a34], [0xb03a52, 0x2f6a9a, 0x2f8a78]];
/** Hauteur du toit à la distance `x` du faîte */
const roofY = (x: number) => EY + RH * (1 - Math.abs(x) / EW);

/** Triangle de pignon tourné vers +z (ou vers -z) */
function tympan(f: Lean, w: number, h: number, y: number, z: number, c: number, ry = 0) {
  const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(0, h); f.sub(0, z, ry).add(new THREE.ShapeGeometry(s), 0, y, 0, c);
}
/** Colonne dorique peinte, le bas en couleur ; `seg` : ses pans */
function doric(f: Lean, x: number, z: number, seg: number, c: number, low: number) {
  const h = CY - PY, k = 0.12;
  f.wall(0.0385, 0.04, k, seg, x, PY, z, low);
  f.wall(0.031, 0.0375, h - k - 0.036, seg, x, PY + k, z, c); f.wall(0.05, 0.031, 0.02, seg, x, CY - 0.036, z, low); f.shell('b', 0.105, 0.017, 0.105, x, CY - 0.017, z, c);
}
/** La chouette de la déesse, `k` fois sa taille, les yeux allumés la nuit */
function owl(f: Lean, x: number, y: number, z: number, ry: number, k = 1, c = 0xd8c8a8) {
  const g = at(f, x, y, z, ry, k); g.ball(0.024, 0, 0.026, 0, c, false, 1, 1.2, 0.9); g.shell('b', 0.042, 0.032, 0.034, 0, 0.046, 0.002, dk(c, 1.08)); g.plate(0.026, 0.03, 0.004, 0, 0.012, 0.022, 0xf8f0e0);
  for (const s of [-1, 1]) { g.plate(0.014, 0.014, 0.004, s * 0.01, 0.056, 0.02, 0xffd24a, true); g.wall(0, 0.007, 0.014, 3, s * 0.015, 0.076, 0, dk(c, 0.8)); }
  g.wall(0, 0.005, 0.01, 3, 0, 0.049, 0.021, 0xc8803a);
}
/** La déesse d'ivoire et d'or, sortie du toit jusqu'à la taille : la lance d'une main, la chouette sur l'autre */
function goddess(f: Lean, near: boolean, plume: number, tile: number) {
  const g = f.sub(0, GZ, 0.14), seg = near ? 10 : 6, S = (rt: number, rb: number, h: number, y: number, c: number, flat = 0.72) => g.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, true).translate(0, h / 2, 0).scale(1, 1, flat), 0, y, 0, c);
  S(0.108, 0.175, 0.27, 0.58, SUN); S(0.118, 0.112, 0.024, 0.845, plume); S(0.15, 0.112, 0.13, 0.866, SUN); S(0.05, 0.156, 0.062, 0.99, 0x2f8a78, 0.78); S(0.158, 0.15, 0.03, 0.962, 0x2f8a78, 0.78);
  if (near) for (let i = -2; i <= 2; i++) g.tube([i * 0.03, 0.85, 0.084 - Math.abs(i) * 0.006], [i * 0.052, 0.6, 0.118 - Math.abs(i) * 0.012], 0.009, dk(SUN, 0.8), false, 3);
  // l'égide bleue à écailles et sa tête de Gorgone, le cou, le visage
  if (near) { for (let i = 0; i < 9; i++) { const a = -1.5 + (i * 3) / 8; g.tube([Math.sin(a) * 0.156, 0.97, Math.cos(a) * 0.122], [Math.sin(a + 0.12) * 0.166, 0.93, Math.cos(a + 0.12) * 0.13], 0.007, SUN, false, 3); } g.ball(0.028, 0, 0.978, 0.122, IVORY, false, 1, 1, 0.5); for (const s of [-1, 1]) g.plate(0.008, 0.008, 0.004, s * 0.01, 0.978, 0.135, 0x3a2a24); }
  g.wall(0.036, 0.042, 0.06, 6, 0, 1.02, 0, IVORY);
  const h = at(g, 0, 1.065, 0.006, 0.16);
  h.add(new THREE.CylinderGeometry(0.066, 0.046, 0.135, 8, 1, true).rotateY(PI / 8).translate(0, 0.0675, 0), 0, 0, 0, IVORY); if (near) h.add(new THREE.CircleGeometry(0.046, 8).rotateX(PI / 2), 0, 0, 0, IVORY);
  for (const s of [-1, 1]) { h.plate(0.026, 0.014, 0.006, s * 0.025, 0.074, 0.0605, 0xfaf6ee, true); h.plate(0.012, 0.014, 0.008, s * 0.025, 0.074, 0.0615, 0x2f6ab0); if (near) h.plate(0.032, 0.007, 0.008, s * 0.026, 0.093, 0.0615, 0x9a6a34, false, s * -0.12); }
  h.box(0.014, 0.036, 0.02, 0, 0.046, 0.062, dk(IVORY, 0.97)); h.plate(0.026, 0.009, 0.006, 0, 0.026, 0.0545, 0xc8483a);
  for (const s of [-1, 1]) { h.tube([s * 0.066, 0.11, -0.005], [s * 0.074, 0.02, 0.008], 0.02, 0xc8843a, false, 5); if (near) h.tube([s * 0.074, 0.025, 0.008], [s * 0.07, -0.075, 0.035], 0.016, 0xd8964a, false, 4); }
  // le casque et son haut panache
  h.add(new THREE.SphereGeometry(0.079, near ? 10 : 6, near ? 4 : 2, 0, PI * 2, 0, PI / 2).scale(1, 0.95, 1.05), 0, 0.108, -0.004, SUN); if (near) { h.wall(0.082, 0.084, 0.014, 10, 0, 0.1, -0.004, dk(SUN, 0.82)); h.add(new THREE.ConeGeometry(0.04, 0.05, 3).rotateX(-0.35), 0, 0.142, 0.066, dk(SUN, 1.08)); }
  h.add(new THREE.CylinderGeometry(0.15, 0.15, 0.034, near ? 9 : 5, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-0.42), 0, 0.105, -0.012, plume); if (near) h.add(new THREE.CylinderGeometry(0.112, 0.112, 0.04, 8, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-0.42), 0, 0.105, -0.012, 0xfaf2e0);
  // les bras : la lance dressée, la chouette sur la paume
  g.tube([-0.135, 0.985, 0], [-0.24, 0.93, 0.05], 0.029, IVORY, false, 6); g.tube([-0.24, 0.925, 0.05], [-0.25, 1.06, 0.11], 0.025, IVORY, false, 6); g.ball(0.03, -0.25, 1.075, 0.115, IVORY);
  g.tube([-0.25, 0.62, 0.115], [-0.25, 1.4, 0.115], 0.011, 0xb8803a, false, 5); g.wall(0.024, 0.008, 0.02, 4, -0.25, 1.4, 0.115, SUN, true); g.wall(0, 0.024, 0.085, 4, -0.25, 1.42, 0.115, SUN, true);
  g.tube([0.135, 0.985, 0], [0.21, 0.895, 0.05], 0.029, IVORY, false, 6); g.tube([0.21, 0.895, 0.05], [0.225, 0.93, 0.19], 0.025, IVORY, false, 6); g.ball(0.032, 0.226, 0.935, 0.205, IVORY, false, 1, 0.6, 1.2);
  if (near) { for (const [a, b] of [[[-0.244, 0.985, 0.076], [-0.246, 1.01, 0.087]], [[0.221, 0.92, 0.145], [0.223, 0.925, 0.165]]] as [V3, V3][]) g.tube(a, b, 0.031, SUN, false, 6); g.box(0.1, 0.012, 0.075, 0.13, 1.025, -0.01, tile, false, -0.5, 0.5); }
  owl(g, 0.226, 0.952, 0.205, 0.2, near ? 1.35 : 1.35);
}
/** Le bœuf du sacrifice, blanc, les cornes dorées, tourné vers +x */
function whiteOx(g: Lean) {
  const W = 0xf6f0e4; g.shell('', 0.15, 0.078, 0.078, -0.02, 0.062, 0, W); g.shell('l', 0.06, 0.07, 0.056, 0.075, 0.09, 0, W); g.shell('l', 0.045, 0.045, 0.045, 0.122, 0.086, 0, W); g.box(0.012, 0.024, 0.036, 0.148, 0.086, 0, 0xe0a898);
  for (const s of [-1, 1]) { g.tube([0.112, 0.128, s * 0.016], [0.118, 0.152, s * 0.042], 0.006, SUN, false, 4); g.tube([0.118, 0.152, s * 0.042], [0.126, 0.176, s * 0.034], 0.0045, SUN, false, 3); g.box(0.012, 0.01, 0.026, 0.1, 0.116, s * 0.036, dk(W, 0.85)); g.box(0.01, 0.01, 0.004, 0.128, 0.112, s * 0.023, 0x2a2420); for (const u of [-0.076, 0.036]) { g.shell('tb', 0.022, 0.062, 0.022, u, 0.012, s * 0.024, W); g.shell('tb', 0.023, 0.014, 0.023, u, 0, s * 0.024, 0x6a5a4a); } }
  g.tube([-0.096, 0.128, 0], [-0.106, 0.06, 0.006], 0.006, dk(W, 0.9), false, 3); g.box(0.014, 0.024, 0.014, -0.106, 0.04, 0.006, 0x8a7a68);
}

/** Antiquité, le temple : la déesse s'est levée, et le toit avec elle */
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p, 0, 0, 0), [ROOF, RED, BLUE] = PAINT[v], CREAM = 0xf8eeda, zm = (TB + TF) / 2, L = TF - TB;
  // le plateau à trois degrés, le perron et ses deux trépieds d'encens
  for (let k = 0; k < 3; k++) f.shell('b', 2 * (TW + 0.09 - k * 0.04), k < 2 ? 0.045 : 0.042, L + 0.18 - k * 0.08, 0, k * 0.044, zm, [0xe2d6be, 0xeee2ca, 0xf4e8d0][k]);
  for (let k = 0; k < 5; k++) f.shell('b', 0.32, 0.024, 0.15 - k * 0.026, 0, k * 0.0225, 0.61 - k * 0.013, k % 2 ? 0xf0e4cc : 0xe4d8c0);
  for (const s of [-1, 1]) {
    f.shell('b', 0.085, 0.15, 0.13, s * 0.205, 0, 0.615, CREAM); f.shell('b', 0.1, 0.018, 0.145, s * 0.205, 0.15, 0.615, RED);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; f.tube([s * 0.205 + Math.cos(a) * 0.028, 0.168, 0.615 + Math.sin(a) * 0.028], [s * 0.205 + Math.cos(a) * 0.02, 0.235, 0.615 + Math.sin(a) * 0.02], 0.005, BRONZE, false, 3); }
    f.wall(0.036, 0.018, 0.026, 7, s * 0.205, 0.23, 0.615, BRONZE); f.wall(0, 0.026, 0.06, 5, s * 0.205, 0.25, 0.615, 0xffa04a, true); f.wall(0, 0.014, 0.036, 4, s * 0.205 + 0.012, 0.25, 0.625, 0xffe08a, true); K.smoke?.(s * 0.205, 0.33, 0.615, 1);
  }
  // une grecque peinte sur le deuxième degré, des offrandes au pied des marches
  for (const [n, w, x, z, ry] of [[13, 1.3, 0, TF + 0.05, 0], [14, L + 0.1, TW + 0.05, zm, PI / 2]] as number[][]) { const g = f.sub(x, z, ry); for (let i = 0; i < n; i++) { const u = -w / 2 + ((i + 0.5) * w) / n; if (!ry && Math.abs(u) < 0.26) continue; g.plate(0.055, 0.009, 0.004, u, 0.072, 0, BLUE); g.plate(0.009, 0.026, 0.004, u - 0.023, 0.05, 0, BLUE); g.plate(0.03, 0.009, 0.004, u + 0.008, 0.052, 0, BLUE); } }
  amphora(f, 0.36, 0.044, 0.6, 0.1, 0xc8754a, 0.4); amphora(f, 0.42, 0, 0.665, 0.12, 0xb85a3a, 1); f.wall(0.036, 0.024, 0.026, 7, 0.51, 0.044, 0.6, 0xc89a5a); for (let i = 0; i < 5; i++) f.ball(0.014, 0.51 + Math.cos(i * 1.4) * 0.018, 0.073, 0.6 + Math.sin(i * 1.4) * 0.018, [0xd8483a, 0xf2c23a, 0x7a4a9a][i % 3]);
  // les colonnes : le bas peint, sauf celle du peintre, encore toute blanche
  for (let i = 0; i < 6; i++) { const x = -0.545 + i * 0.218; doric(f, x, 0.48, 7, i ? CREAM : 0xffffff, i ? RED : 0xfaf8f4); if (i && i < 5) doric(f, x, -0.78, 5, CREAM, RED); }
  for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) doric(f, s * 0.545, 0.48 - k * 0.21, s > 0 ? 7 : 5, CREAM, RED);
  // la salle peinte, ses grandes portes de bronze ouvertes sur la lumière
  f.shell('tbf', 0.76, CY - PY, 0.92, 0, PY, -0.17, RED); for (const s of [-1, 1]) { f.shell('tbd', 0.25, CY - PY, 0.02, s * 0.255, PY, 0.28, RED); f.sub(s * 0.383, -0.17, s * PI / 2).plate(0.92, 0.1, 0.008, 0, PY, 0, BLUE); f.sub(s * 0.383, -0.17, s * PI / 2).plate(0.92, 0.014, 0.01, 0, PY + 0.1, 0, SUN); }
  f.shell('tbd', 0.26, 0.06, 0.02, 0, CY - 0.06, 0.28, RED); f.plate(0.26, 0.31, 0.01, 0, PY, 0.272, 0xffc860, true); f.plate(0.3, 0.02, 0.03, 0, PY + 0.31, 0.295, SUN);
  for (const s of [-1, 1]) { const d = f.sub(s * 0.135, 0.3, s * 0.95); d.box(0.11, 0.3, 0.012, s * 0.055, PY, 0, 0xb8863a); for (let k = 0; k < 3; k++) d.plate(0.07, 0.07, 0.004, s * 0.055, PY + 0.02 + k * 0.092, 0.008, 0xe0b058); }
  { const b = f.sub(0, -0.635, PI); b.plate(0.76, 0.1, 0.008, 0, PY, 0, BLUE); b.plate(0.12, 0.14, 0.006, 0, PY + 0.15, 0.004, 0xffc860, true); b.plate(0.15, 0.014, 0.02, 0, PY + 0.136, 0.006, SUN); }
  // l'architrave, la frise de triglyphes et de boucliers d'or, le filet d'or
  f.shell('tb', 2 * TW, 0.045, L, 0, CY, zm, CREAM); f.shell('tb', 2 * TW - 0.01, 0.055, L - 0.01, 0, CY + 0.045, zm, RED); f.shell('b', 2 * EW, 0.012, L + 0.09, 0, EY - 0.008, zm, SUN);
  for (const [n, w, x, z, ry] of [[11, 2 * TW, 0, TF, 0], [12, L, TW, zm, PI / 2], [7, L, -TW, zm, -PI / 2], [7, 2 * TW, 0, TB, PI]] as number[][]) { const g = f.sub(x, z, ry), st = (w - 0.05) / (n - 1); for (let i = 0; i < n; i++) { const u = -w / 2 + 0.025 + i * st; g.plate(0.044, 0.055, 0.012, u, CY + 0.045, 0, BLUE); if (n > 9 && i < n - 1) g.add(new THREE.CircleGeometry(0.018, 6), u + st / 2, CY + 0.072, 0.004, SUN); } }
  // le toit crevé : deux pans entiers devant et derrière, le bas seulement au milieu
  for (const s of [-1, 1]) {
    slope(f, 0, EY + RH, (HF + TF + 0.05) / 2, TF + 0.05 - HF, EW, RH, ROOF, 7, s * PI / 2); slope(f, 0, EY + RH, (HB + TB - 0.05) / 2, HB - TB + 0.05, EW, RH, ROOF, 7, s * PI / 2);
    slope(f, s * HW, roofY(HW), (HB + HF) / 2, HF - HB, EW - HW, RH * (1 - HW / EW), ROOF, 7, s * PI / 2);
  }
  for (const [z, l] of [[(HF + TF + 0.05) / 2, TF + 0.05 - HF], [(HB + TB - 0.05) / 2, HB - TB + 0.05]]) f.add(new THREE.CylinderGeometry(0.02, 0.02, l, 5, 1, true).rotateX(PI / 2), 0, EY + RH + 0.018, z, SUN);
  tympan(f, EW, RH, EY, HB + 0.004, 0x7a5232); tympan(f, EW, RH, EY, HF - 0.004, 0x7a5232, PI); f.add(new THREE.PlaneGeometry(2 * HW + 0.1, HF - HB).rotateX(-PI / 2), 0, EY + 0.012, (HB + HF) / 2, 0xe0a050, true);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const z = TB - 0.02 + (i * (L + 0.04)) / 11; f.sub(s * (EW + 0.012), z, s * PI / 2).add(new THREE.ConeGeometry(0.022, 0.042, 3, 1, true).scale(1, 1, 0.4), 0, EY + 0.03, 0, SUN); }
  // les chevrons cassés et les tuiles soulevées au bord du trou
  for (const [x, z, a] of [[HW, -0.3, 0.3], [HW, -0.14, 0.55], [HW, 0.02, 0.25], [-HW, -0.26, 0.4], [-HW, -0.06, 0.3]]) { const s = Math.sign(x), y = roofY(HW) - 0.012; f.tube([x + s * 0.03, y - 0.01, z], [x - s * 0.1, y + a * 0.13, z + 0.01], 0.01, 0x9a6a3c, false, 4); }
  for (let i = 0; i < 12; i++) { const r = i < 7, x = r ? HW + 0.012 - (i % 2) * 0.03 : (i - 9) * 0.1, z = r ? HB + 0.04 + i * 0.07 : HF + 0.02 + (i % 2) * 0.02; f.add(new THREE.BoxGeometry(0.066, 0.013, 0.06).rotateZ((H(i, 3) - 0.75) * 0.9).rotateX((H(i, 5) - 0.2) * 0.8).rotateY(H(i, 9) * 1.2), x, roofY(x) + 0.032, z, dk(ROOF, 0.9 + H(i, 11) * 0.3)); }
  goddess(f, true, RED === 0x2f6a9a ? 0xc8402e : v === 1 ? 0x3a6ac0 : 0xc8402e, ROOF);
  // les frontons : le soleil d'or et ses deux chevaux blancs, les cornes d'or du toit
  for (const [z, ry] of [[TF + 0.004, 0], [TB - 0.004, PI]]) {
    tympan(f, EW - 0.05, RH - 0.02, EY + 0.004, z, BLUE, ry); const g = f.sub(0, z, ry);
    for (const s of [-1, 1]) { g.add(new THREE.BoxGeometry(Math.hypot(EW, RH) + 0.012, 0.03, 0.05).translate(-Math.hypot(EW, RH) / 2, 0, 0).rotateZ(Math.atan2(RH, EW)).scale(s < 0 ? 1 : -1, 1, 1), 0, EY + RH + 0.004, 0.025, CREAM); }
    g.add(new THREE.CircleGeometry(0.06, 9), 0, EY + 0.085, 0.01, SUN, !ry); if (ry) continue;
    for (let i = 0; i < 7; i++) { const a = -0.3 + (i * (PI + 0.6)) / 6; g.box(0.034, 0.008, 0.004, Math.cos(a) * 0.082, EY + 0.081 + Math.sin(a) * 0.082, 0.01, SUN, false, a); }
    for (const s of [-1, 1]) {
      const W = 0xfffaf0, X = (u: number) => s * (0.185 + u * 0.95), Y = EY + 0.008; g.plate(0.1, 0.034, 0.02, X(0), Y + 0.036, 0.008, W); g.box(0.034, 0.056, 0.02, X(0.036), Y + 0.044, 0.008, W, false, -s * 0.55); g.box(0.044, 0.02, 0.018, X(0.078), Y + 0.082, 0.009, W, false, -s * 0.35); g.plate(0.014, 0.05, 0.022, X(0.03), Y + 0.066, 0.01, SUN, false, -s * 0.55);
      for (const u of [-0.042, -0.02, 0.026]) g.plate(0.012, 0.038, 0.016, X(u), Y, 0.008, W); g.box(0.042, 0.011, 0.014, X(0.066), Y + 0.034, 0.01, W, false, s * 0.45); g.tube([X(-0.05), Y + 0.066, 0.014], [X(-0.072), Y + 0.022, 0.014], 0.006, SUN, false, 3); g.ball(0.024, s * 0.4, EY + 0.028, 0.012, SUN, false, 2, 0.8, 0.5);
    }
  }
  for (const [x, z] of [[EW - 0.03, TF + 0.02], [-EW + 0.03, TF + 0.02], [EW - 0.03, TB - 0.02], [-EW + 0.03, TB - 0.02]]) f.wall(0, 0.024, 0.075, 4, x, EY + 0.02, z, SUN);
  owl(f, 0, EY + RH + 0.034, TF - 0.01, 0.3, 1.5); owl(f, 0, EY + RH + 0.034, TB + 0.08, 0.9, 1.1, 0xb89a78);
  // les couvreurs : l'un lui fait signe de se rasseoir, l'autre attend avec sa tuile ; leur échelle, les tuiles tombées
  { const y = roofY(0.3) + 0.026, w = Math.atan2(-0.3, GZ - 0.36); roman(K, f, 0.3, 0.36, w, 0xe8a03a, { y, hat: 'brim', hatColor: 0xe0c070, L: [-0.05, y + 0.19, 0.03], R: [0.05, y + 0.19, 0.03], work: { s: 1, amp: 0.5, freq: 5 } }); }
  { const y = roofY(0.46) + 0.026, g = roman(K, f, 0.46, -0.13, -PI / 2, 0xf2ead8, { y, bald: true, L: [-0.028, y + 0.075, 0.05], R: [0.028, y + 0.075, 0.05] }); g.box(0.08, 0.012, 0.07, 0, y + 0.072, 0.066, ROOF, false, 0.12); g.box(0.08, 0.012, 0.07, 0, y + 0.086, 0.066, dk(ROOF, 1.1), false, 0.12); }
  ladder(p, f.w(0.87, 0.0, -0.2), f.w(0.655, EY + 0.09, -0.2), 9, 0xb88a52);
  for (let i = 0; i < 9; i++) f.add(new THREE.BoxGeometry(0.07, 0.013, 0.06).rotateZ((H(i, 21) - 0.5) * 1.1).rotateY(H(i, 23) * 3), 0.84 + H(i, 25) * 0.13, 0.012 + (i > 5 ? 0.028 : 0) + H(i, 27) * 0.012, 0.0 + H(i, 29) * 0.16, dk(ROOF, 0.86 + H(i, 31) * 0.3));
  // le bœuf mange sa guirlande de fête, la prêtresse tire dessus
  { const g = f.sub(0.85, 0.36, -PI / 2, 1.12); whiteOx(g); const F = [0xe04a3e, 0xfaf2e0, 0xf2a0b8, 0x5a9a4a, 0xf2c23a]; for (let i = 0; i < 9; i++) { const a = -0.4 + (i / 8) * 4; g.ball(0.0125, 0.058 - Math.sin(a) * 0.014, 0.125 - Math.sin(a) * 0.056 + (a > PI ? 0.01 : 0), Math.cos(a) * 0.044, F[i % 5]); } }
  { const F = [0xe04a3e, 0xfaf2e0, 0x5a9a4a, 0xf2a0b8, 0xf2c23a]; for (let i = 0; i < 8; i++) { const t = i / 7; f.ball(0.0125, 0.85 + t * 0.004, 0.102 + t * 0.03 - Math.sin(t * PI) * 0.03, 0.535 + t * 0.115, F[i % 5]); } }
  draped(K, f, 0.86, 0.71, PI + 0.1, 0xfaf5ea, RED, { long: true, hair: 0x5a3a24, L: [-0.012, 0.125, 0.052], R: [0.014, 0.14, 0.048] });
  // le peintre des colonnes sur son tabouret, ses pots
  { f.shell('b', 0.11, 0.075, 0.09, -0.79, 0, 0.55, 0xa8764a); roman(K, f, -0.79, 0.55, PI / 2 + 0.2, 0xd8c8a8, { y: 0.075, hat: 'cap', hatColor: 0xfaf2e0, apron: 0xf4ead6, R: [0.03, 0.19, 0.075], work: { s: 1, amp: 0.35, freq: 2.2, tool: (q, h) => { q.tube(h, [h[0], h[1] + 0.02, h[2] + 0.1], 0.004, 0x8a5a34, false, 3); q.box(0.014, 0.02, 0.022, h[0], h[1] + 0.012, h[2] + 0.108, RED); } } }); }
  for (const [x, z, c] of [[-0.86, 0.66, RED], [-0.79, 0.7, SUN], [-0.72, 0.67, BLUE]]) { f.wall(0.026, 0.022, 0.04, 7, x, 0, z, 0xc8754a); f.add(new THREE.CircleGeometry(0.024, 7).rotateX(-PI / 2), x, 0.036, z, c); }
  f.plate(0.012, 0.09, 0.004, -0.545, PY + 0.03, 0.52, RED); f.plate(0.012, 0.05, 0.004, -0.565, PY + 0.06, 0.518, RED);
  // le parvis dallé, les cyprès, les lampes entre les colonnes
  for (let i = 0; i < 6; i++) f.add(slab(0.17, 0.008, 0.095), (i % 2 ? 1 : -1) * 0.09, -0.004, 0.74 + Math.floor(i / 2) * 0.105, [0xeadcc0, 0xe0b8a0][(i + Math.floor(i / 2)) % 2]);
  cypress(f, 0.9, -0.72, 0.5); cypress(f, -0.88, -0.62, 0.56); cypress(f, -0.9, -0.2, 0.42); for (const [z, s] of [[0.17, 1], [-0.25, 1], [-0.67, 1], [0.17, -1], [-0.46, -1]]) lampion(f, s * 0.47, PY, z);
  torch(f, 0.93, 0.18, 0.22); torch(f, -0.93, 0.36, 0.22); for (const [x, z, k] of [[0.7, 0.96, 1], [-0.62, 0.94, 2], [0.95, -0.42, 3], [-0.95, 0.12, 4], [-0.42, 0.84, 5]]) tuft(f, x, z, k);
  if (K.far) far1(K.far(), v);
}
function far1(p: Parts, v: number) {
  const f = new Lean(p, 0, 0, 0), [ROOF, RED, BLUE] = PAINT[v], CREAM = 0xf8eeda, zm = (TB + TF) / 2, L = TF - TB;
  for (let k = 0; k < 2; k++) f.shell('b', 2 * (TW + 0.08 - k * 0.06), 0.066, L + 0.16 - k * 0.12, 0, k * 0.064, zm, [0xe6dac2, 0xf4e8d0][k]); f.shell('b', 0.5, 0.1, 0.12, 0, 0, 0.6, 0xeadec6);
  const col = (x: number, z: number) => { f.wall(0.039, 0.044, 0.12, 4, x, PY, z, RED); f.wall(0.034, 0.039, CY - PY - 0.12, 4, x, PY + 0.12, z, CREAM); };
  for (let i = 0; i < 6; i++) { col(-0.545 + i * 0.218, 0.48); if (i && i < 5) col(-0.545 + i * 0.218, -0.78); } for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) col(s * 0.545, 0.48 - k * 0.21);
  f.shell('tb', 0.76, CY - PY, 0.92, 0, PY, -0.17, RED); f.plate(0.26, 0.31, 0.01, 0, PY, 0.295, 0xffc860, true);
  f.shell('tb', 2 * TW, 0.045, L, 0, CY, zm, CREAM); f.shell('tb', 2 * TW, 0.06, L, 0, CY + 0.045, zm, dk(BLUE, 1.05));
  for (const s of [-1, 1]) { slope(f, 0, EY + RH, (HF + TF + 0.05) / 2, TF + 0.05 - HF, EW, RH, ROOF, 0, s * PI / 2); slope(f, 0, EY + RH, (HB + TB - 0.05) / 2, HB - TB + 0.05, EW, RH, ROOF, 0, s * PI / 2); slope(f, s * HW, roofY(HW), (HB + HF) / 2, HF - HB, EW - HW, RH * (1 - HW / EW), ROOF, 0, s * PI / 2); f.wall(0, 0.03, 0.07, 4, s * 0.205, 0.22, 0.615, 0xffa04a, true); f.shell('b', 0.09, 0.2, 0.12, s * 0.205, 0, 0.615, CREAM); }
  tympan(f, EW, RH, EY, HB + 0.004, 0x7a5232); tympan(f, EW, RH, EY, HF - 0.004, 0x7a5232, PI); f.add(new THREE.PlaneGeometry(2 * HW + 0.1, HF - HB).rotateX(-PI / 2), 0, EY + 0.012, (HB + HF) / 2, 0xe0a050, true);
  for (const [z, ry] of [[TF + 0.03, 0], [TB - 0.03, PI]]) { tympan(f, EW, RH, EY, z, BLUE, ry); f.sub(0, z, ry).add(new THREE.CircleGeometry(0.075, 6), 0, EY + 0.09, 0.012, SUN, true); }
  goddess(f, false, v === 1 ? 0x3a6ac0 : 0xc8402e, ROOF);
  { const g = f.sub(0.85, 0.36, -PI / 2, 1.12); g.shell('b', 0.16, 0.12, 0.08, -0.02, 0.02, 0, 0xf6f0e4); g.shell('b', 0.07, 0.07, 0.05, 0.1, 0.09, 0, 0xf6f0e4); }
  for (const [x, z, y, c] of [[0.86, 0.71, 0, 0xfaf5ea], [-0.79, 0.55, 0.075, 0xd8c8a8], [0.3, 0.36, roofY(0.3), 0xe8a03a], [0.46, -0.13, roofY(0.46), 0xf2ead8]]) { f.shell('b', 0.06, 0.14, 0.045, x, y, z, c); f.shell('b', 0.034, 0.046, 0.034, x, y + 0.14, z, 0xb88860); }
  for (const [x, z, h] of [[0.9, -0.72, 0.5], [-0.88, -0.62, 0.56], [-0.9, -0.2, 0.42]]) f.wall(0, h * 0.17, h, 5, x, 0.02, z, 0x5a8450);
}

// ---------- Moyen Âge : l'église ----------

/** Haleur arc-bouté sur la corde, qui tire vers +x : il se penche en arrière et donne ses coups en mesure */
function hauler(K: ModelKit, f: Lean, x: number, z: number, c: number, phase: number, o: { k?: number; hat?: 'cap' | 'brim' | 'cone' | 'none'; hatColor?: number; skirt?: number; lean?: number } = {}) {
  const foot = f.w(x, 0, z), draw = (q: Parts) => tilt(q, foot, [0, 0, 1], -(o.lean ?? 0.42), () => {
    const g = f.on(q, [0, 0, 0]).sub(x, z, -PI / 2, o.k ?? 1);
    person(g, 0, 0, 0, c, { arms: 'front', legs: 0x5a4a3a, hat: o.hat ?? 'none', hatColor: o.hatColor });
    if (o.skirt !== undefined) g.wall(0.028, 0.045, 0.075, 7, 0, 0, 0, o.skirt);
  });
  if (K.fan) K.fan(draw, foot, [0, 0, 1], 0.1, 0.55, phase); else draw(f.p);
}

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0x6f7c96, 0x9a5f48, 0x6a7a66][v], ST = [0xd2c7b4, 0xd8cbb2, 0xc9c0b2][v], DS = dk(ST, 0.82), TRIM = 0xeae2d2, WOOD = C.darkwood, FROCK = [0x6a4a34, 0x4a4a52, 0x7a6a54][v], CLOTH = [0xb8443a, 0x3a5a9a, 0x5a8a4a][v];
  f.box(1.5, 0.003, 0.5, 0, -0.009, 0.7, 0xcdb894); cobbles(f, -0.75, 0.75, 0.52, 0.94, 11, 4, 0xc4b8a4, 31, 0.3);
  // la nef : murs de pierre, contreforts, vitraux, grand toit d'ardoise ; l'abside ronde au chevet
  const nx = -0.08, W = 0.6, z0 = -0.62, z1 = 0.12, L = z1 - z0, zc = (z0 + z1) / 2, NH = 0.5;
  f.shell('bt', W, NH, L, nx, 0, zc, ST); f.box(W + 0.05, 0.05, L + 0.03, nx, 0, zc, DS); f.box(W + 0.04, 0.022, L + 0.02, nx, NH - 0.02, zc, TRIM);
  for (const s of [-1, 1]) {
    const g = f.sub(nx + (s * W) / 2, zc, (s * PI) / 2); specks(g, -L / 2, L / 2, 0.06, 0.46, 0.001, 12, ST, 12 + s);
    for (const u of [-0.31, -0.06, 0.19]) { g.shell('bd', 0.07, 0.33, 0.09, u, 0, 0.045, DS); g.add(wedge(0.084, 0.13, 0.1), u, 0.33, 0, TRIM); }
    lancet(g, -0.185, 0.15, 0, 0.1, 0.2, TRIM, s > 0 ? 0 : 2); lancet(g, 0.065, 0.15, 0, 0.1, 0.2, TRIM, s > 0 ? 3 : 1);
  }
  tiledRoof(p, f.X(nx, zc), 0.012 + NH, f.Z(nx, zc), L + 0.03, W + 0.04, 0.44, ROOF, ST, PI / 2, 8);
  f.wall(0.24, 0.255, 0.42, 10, nx, 0, z0, ST); f.wall(0.26, 0.26, 0.022, 10, nx, 0.4, z0, TRIM); f.cone(0.28, 0.24, 10, nx, 0.42, z0, ROOF); for (const a of [-0.75, 0, 0.75]) lancet(f.sub(nx - Math.sin(a) * 0.236, z0 - Math.cos(a) * 0.236, PI + a), 0, 0.15, 0, 0.07, 0.14, TRIM, 2 + Math.round(a), 2);
  // le clocher-porche : trois étages, chaînes d'angle, la porte en plein cintre, la rosace, la chambre des cloches à claire-voie
  const tx = nx, tz = 0.31, S = 0.4, zf = tz + S / 2, TH = 1.18;
  f.shell('bt', S, TH, S, tx, 0, tz, ST); f.box(S + 0.06, 0.07, S + 0.06, tx, 0, tz, DS); for (const y of [0.52, 0.86, 1.17]) f.box(S + 0.04, 0.026, S + 0.04, tx, y, tz, TRIM);
  for (const [ry, dx, dz] of [[0, 0, 1], [PI / 2, 1, 0], [-PI / 2, -1, 0]]) { const g = f.sub(tx + (dx * S) / 2, tz + (dz * S) / 2, ry); for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const w = 0.045 + (k % 2) * 0.024; g.plate(w, 0.09, 0.006, s * (S / 2 - w / 2), 0.075 + k * 0.137, 0.002, k % 2 ? TRIM : dk(TRIM, 0.92)); } specks(g, -0.13, 0.13, 0.56, 1.12, 0.001, 6, ST, 21 + Math.round(ry)); }
  f.box(0.25, 0.27, 0.05, tx, 0, zf + 0.02, TRIM); f.gable(0.29, 0.09, 0.08, tx, 0.27, zf + 0.02, ROOF); f.plate(0.13, 0.14, 0.006, tx, 0.02, zf + 0.046, C.door); f.add(new THREE.CircleGeometry(0.065, 8, 0, PI), tx, 0.16, zf + 0.0495, C.door); f.plate(0.004, 0.2, 0.004, tx, 0.02, zf + 0.05, 0x4a3428); for (const y of [0.05, 0.13]) f.plate(0.12, 0.009, 0.004, tx, y, zf + 0.05, IRON);
  for (let k = 0; k < 7; k++) { const a = PI * (0.06 + k * 0.147); f.plate(0.028, 0.026, 0.01, tx + Math.cos(a) * 0.082, 0.152 + Math.sin(a) * 0.082, zf + 0.047, dk(TRIM, k % 2 ? 0.84 : 0.94), false, a - PI / 2); }
  for (let k = 0; k < 3; k++) f.shell('bd', 0.34 - k * 0.05, 0.016, 0.05, tx, k * 0.016, zf + 0.13 - k * 0.035, dk(TRIM, 0.94)); for (const s of [-1, 1]) lantern(p, f.X(tx + s * 0.155, zf + 0.04), 0.012 + 0.24, f.Z(tx, zf + 0.04));
  rose(f, tx, 0.685, zf, 0.095, TRIM, 8); f.plate(0.03, 0.13, 0.004, tx, 0.94, zf + 0.004, 0x2a2622); for (const s of [-1, 1]) { const g = f.sub(tx + (s * S) / 2, tz, (s * PI) / 2); g.plate(0.03, 0.12, 0.004, 0, 0.62, 0.004, 0x2a2622); g.plate(0.03, 0.12, 0.004, 0.0, 0.94, 0.004, 0x2a2622); }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.shell('tb', 0.07, 0.31, 0.07, tx + a * 0.165, TH + 0.015, tz + b * 0.165, ST); f.box(S - 0.02, 0.012, S - 0.02, tx, TH + 0.012, tz, C.wood);
  for (const [ry, dx, dz] of [[0, 0, 1], [PI, 0, -1], [-PI / 2, -1, 0]]) { const g = f.sub(tx + dx * 0.17, tz + dz * 0.17, ry); for (let k = 0; k < 4; k++) g.add(slab(0.27, 0.012, 0.05), 0, TH + 0.06 + k * 0.062, 0, k % 2 ? 0x8a6a4a : 0x7a5a3e); }
  f.box(S + 0.05, 0.03, S + 0.05, tx, TH + 0.32, tz, TRIM);
  { const g = f.sub(tx, tz, PI / 8); let y = TH + 0.35; for (let k = 0; k < 6; k++) { const r0 = 0.27 - k * 0.043, r1 = r0 - 0.043; g.wall(Math.max(0.006, r1), r0 + 0.008, 0.115, 8, 0, y, 0, dk(ROOF, k % 2 ? 0.9 : 1.02)); y += 0.112; } for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.add(new THREE.ConeGeometry(0.036, 0.13, 4), tx + a * 0.18, TH + 0.415, tz + b * 0.18, ROOF);
    // le coq de la flèche
    f.cyl(0.006, 0.006, 0.1, 4, tx, y - 0.01, tz, IRON); const h = at(f, tx, y + 0.09, tz, 0.5); h.box(0.07, 0.034, 0.014, 0, 0, 0, C.gold); h.box(0.022, 0.05, 0.014, 0.034, 0.016, 0, C.gold, false, -0.3); h.box(0.02, 0.018, 0.012, 0.05, 0.056, 0, C.gold); h.box(0.016, 0.014, 0.008, 0.047, 0.074, 0, 0xd84a3e); h.box(0.012, 0.007, 0.007, 0.065, 0.06, 0, 0xf28a3c); for (let k = 0; k < 3; k++) h.box(0.012, 0.055, 0.009, -0.034 - k * 0.006, 0.018 - k * 0.006, 0, dk(C.gold, 1 - k * 0.1), false, 0.35 + k * 0.4); }
  // la cloche neuve : la potence qui sort du clocher, la poulie, la cloche fleurie à mi-hauteur, le charpentier qui l'attend
  const bx = 0.42, by = TH + 0.27, HY = 0.86;
  f.box(0.62, 0.035, 0.035, bx - 0.27, by, tz, C.wood); limb(f, [0.13, TH + 0.06, tz], [bx - 0.08, by + 0.005, tz], 0.014, 0.012, WOOD, 4); f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.022, 9).rotateX(PI / 2), bx, by - 0.02, tz + 0.03, WOOD); f.ball(0.01, bx, by - 0.02, tz + 0.045, IRON);
  { const piv = f.w(bx, by - 0.03, tz), g = f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.045, 0.35), piv); g.tube([bx, by - 0.03, tz], [bx, HY + 0.02, tz], 0.005, ROPE, false, 4); bell(g, bx, HY + 0.03, tz, 0.2); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; g.ball(0.017, bx + Math.sin(a) * 0.092, HY - 0.105 + (k % 2) * 0.012, tz + Math.cos(a) * 0.092, [0xf28aa8, 0xffffff, 0xf2c23a, 0xd84a3e][k % 4]); } }
  person(f, 0.02, tz + 0.02, PI / 2, 0x8a6a4a, { y: TH + 0.024, arms: 'front', legs: 0x5a4a3a, hat: 'cap', hatColor: 0x6a4a34 });
  // la corde : de la poulie au rouet de sol, puis dans les mains de tout le village, qui tire ; le dernier est tombé, le chien aide
  const rz = 0.56, rx = 0.36; f.tube([bx + 0.03, by - 0.02, tz + 0.03], [rx + 0.02, 0.05, rz], 0.0045, ROPE, false, 4); f.box(0.07, 0.02, 0.06, rx, 0, rz, WOOD); f.add(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 8).rotateX(PI / 2), rx, 0.034, rz, C.wood); f.tube([rx, 0.058, rz], [0.93, 0.108, rz], 0.0045, ROPE, false, 4);
  hauler(K, f, 0.47, rz - 0.012, 0xa84a3a, 0, { hat: 'cap', hatColor: 0x5a4a3a }); hauler(K, f, 0.58, rz + 0.012, 0xf0ece0, 0.5, { hat: 'brim', hatColor: 0xf0ece0 }); hauler(K, f, 0.69, rz - 0.012, 0x4a6a9a, 0.9, { skirt: 0x5a4a7a }); hauler(K, f, 0.785, rz + 0.012, 0x6a8a4a, 1.3, { k: 0.76, hat: 'cone', hatColor: CLOTH });
  hound(f, 0.9, rz + 0.02, PI, 0x8a5a34); sitter(null, f, 0.83, 0.38, -PI / 2, 0x9a7a4a, { y: 0.004, legs: 0x5a4a3a, hair: 0x8a4a24 }); f.cyl(0.03, 0.03, 0.005, 8, 0.93, 0, 0.36, 0xc8a868); f.cyl(0.015, 0.018, 0.02, 7, 0.93, 0.004, 0.36, 0xc8a868);
  // le verrier : l'appentis, le four et sa gueule rouge, le souffleur et sa boule de verre, le vitrail qu'on assemble, ceux qui sèchent
  const wx = -0.7, wz = -0.3;
  for (const [a, b] of [[-0.21, 0.24], [0.2, 0.24], [-0.21, -0.24]]) f.box(0.024, b > 0 ? 0.3 : 0.38, 0.024, wx + a, 0, wz + b, WOOD); f.box(0.46, 0.02, 0.024, wx, 0.3, wz + 0.24, WOOD); for (let k = 0; k < 6; k++) f.add(new THREE.BoxGeometry(0.52, 0.014, 0.106).rotateX(0.17), wx, 0.41 - k * 0.0158 + (k % 2) * 0.003, wz - 0.24 + k * 0.095, dk(C.thatch, 0.86 + (k % 2) * 0.1));
  f.cyl(0.095, 0.11, 0.13, 9, wx - 0.1, 0, wz - 0.1, 0xb8785c); f.add(new THREE.SphereGeometry(0.095, 9, 4, 0, PI * 2, 0, PI / 2), wx - 0.1, 0.13, wz - 0.1, 0xa86a50); f.plate(0.075, 0.07, 0.01, wx - 0.1, 0.05, wz + 0.007, 0x3a2420); f.plate(0.055, 0.05, 0.006, wx - 0.1, 0.055, wz + 0.013, 0xff8a3a, true); f.box(0.05, 0.42, 0.05, wx - 0.17, 0.12, wz - 0.17, 0xa86a50); K.smoke(...f.w(wx - 0.17, 0.58, wz - 0.17), 1);
  folk(K, f, wx - 0.05, wz + 0.16, -2.7, 0x8a6a4a, { apron: 0x6a4a34, L: [-0.012, 0.14, 0.06], R: [0.012, 0.135, 0.09], hat: 'cap', hatColor: CLOTH, work: { s: 1, amp: 0.14, freq: 0.4, tool: (h) => { h.tube([0, 0.152, 0.03], [0, 0.09, 0.24], 0.004, IRON, false, 4); h.ball(0.026, 0, 0.082, 0.262, 0xffa04a, true, 1, 1.2, 1); } } });
  const bzT = 0.12, bxT = -0.7; f.box(0.34, 0.012, 0.2, bxT, 0.085, bzT, C.wood); for (const s of [-1, 1]) for (const d of [-1, 1]) f.shell('tb', 0.014, 0.085, 0.014, bxT + s * 0.14, 0, bzT + d * 0.08, WOOD); f.shell('b', 0.26, 0.004, 0.14, bxT, 0.097, bzT, 0x3a3440); for (let k = 0; k < 10; k++) mark(f, bxT - 0.1 + (k % 5) * 0.05, bzT - 0.032 + Math.floor(k / 5) * 0.064, 0.042, 0.055, GLASSES[(k * 3) % 5], 0.103, 0, 'neon');
  folk(K, f, bxT + 0.02, bzT + 0.16, PI, 0x5a7a9a, { apron: C.cream, L: [-0.03, 0.115, 0.08], R: [0.035, 0.12, 0.075], work: { s: 1, amp: 0.25, freq: 1.1, tool: (h, q) => h.box(0.006, 0.03, 0.006, q[0], q[1] - 0.02, q[2] + 0.004, IRON) } });
  for (const [x, z, r, s] of [[-0.875, 0.0, 0.9, 0], [-0.86, 0.42, 0.75, 3]]) { const g = f.sub(x, z, r); tilt(p, f.w(x, 0, z), [Math.cos(r), 0, -Math.sin(r)], -0.18, () => { g.box(0.17, 0.02, 0.03, 0, 0, 0, WOOD); g.shell('b', 0.15, 0.25, 0.012, 0, 0.02, 0, WOOD); lancet(g, 0, 0.04, 0.006, 0.1, 0.15, TRIM, s); }); g.tube([0, 0.2, -0.05], [0, 0, -0.13], 0.006, WOOD, false, 4); [0, 1, 2].forEach((k) => mark(g, -0.05 + k * 0.05, 0.13 + (k % 2) * 0.03, 0.04, 0.07, GLASSES[(s + k) % 5], -0.001)); }
  // le sculpteur et sa gargouille, prise sur le vif : l'abbé qui pose n'est pas content du tout
  f.box(0.1, 0.06, 0.1, -0.46, 0, 0.62, DS); { const g = at(f, -0.46, 0.06, 0.62, 0.35); g.box(0.075, 0.06, 0.06, 0, 0, 0, 0xb8b0a2); g.box(0.05, 0.05, 0.05, 0, 0.055, 0.012, 0xc2baac); for (const s of [-1, 1]) { g.cone(0.01, 0.035, 4, s * 0.018, 0.1, 0.008, 0xb8b0a2); g.add(new THREE.BoxGeometry(0.05, 0.05, 0.006), s * 0.05, 0.06, -0.02, 0xaaa294, false, s * 0.5); g.plate(0.01, 0.008, 0.004, s * 0.012, 0.084, 0.037, 0x4a4440); } g.plate(0.026, 0.012, 0.004, 0, 0.064, 0.037, 0x4a4440); }
  mason(K, f, -0.56, 0.68, PI / 2 + 0.35, 0x8a5a44, 0.6); { const g = monk(K, f, -0.32, 0.66, -PI / 2, dk(FROCK, 0.85), { L: [0.02, 0.118, 0.03], R: [-0.02, 0.112, 0.034], beard: [0xe8e4dc, 0.02] }); g.plate(0.03, 0.006, 0.003, 0, 0.17, 0.0175, 0x4a3020); g.ball(0.01, 0, 0.12, 0.022, C.gold); }
  // le cloître : la galerie du fond et ses copistes, dont un dort sur sa page ; le puits, les carrés de simples, le cochon voleur de choux
  const cx = 0.62, cz = -0.44;
  f.box(0.68, 0.32, 0.02, cx, 0, -0.93, ST); arcade(f, cx, 0, -0.72, 3, 0.088, 0.038, 0.1, 0.23, 0.028, TRIM); f.box(0.68, 0.012, 0.2, cx, 0, -0.82, DS); f.shell('b', 0.02, 0.29, 0.2, cx + 0.33, 0, -0.83, ST); for (let k = 0; k < 4; k++) f.add(new THREE.BoxGeometry(0.72, 0.014, 0.08).rotateX(0.34), cx, 0.33 - k * 0.029, -0.915 + k * 0.066, dk(ROOF, 0.88 + (k % 2) * 0.12));
  for (const [x, a] of [[-0.214, 0], [0.0, 1], [0.214, 2]]) { const g = at(f, cx + x, 0.012, -0.83); if (a === 2) { lantern(p, g.X(0, 0.06), 0.012 + 0.24, g.Z(0, 0.06)); monk(K, g, 0, 0.02, 0.2, FROCK, { L: [-0.02, 0.1, 0.05], R: [0.02, 0.1, 0.05] }); g.box(0.06, 0.012, 0.045, 0, 0.1, 0.06, CLOTH); continue; }
    g.box(0.12, 0.012, 0.07, 0, 0.09, 0.05, C.wood); for (const s of [-1, 1]) g.shell('tb', 0.012, 0.09, 0.05, s * 0.05, 0, 0.05, WOOD); g.box(0.06, 0.006, 0.045, 0, 0.102, 0.052, 0xf6f0dc);
    if (a) { monk(K, g, 0, -0.02, 0, FROCK, { sit: true, y: 0.05, L: [-0.03, 0.112, 0.055], R: [0.03, 0.115, 0.055], work: { s: 1, amp: 0.12, freq: 1.4, tool: (h, q) => h.box(0.004, 0.045, 0.004, q[0], q[1], q[2], WHITE, false, -0.4) } }); lantern(p, g.X(0, 0.03), 0.012 + 0.24, g.Z(0, 0.03)); }
    else { g.box(0.055, 0.06, 0.04, 0, 0.05, 0, FROCK); g.box(0.034, 0.032, 0.034, 0.004, 0.108, 0.046, 0xe8b894); g.box(0.037, 0.026, 0.02, 0.004, 0.112, 0.03, 0x6a4a30); for (const s of [-1, 1]) g.box(0.016, 0.014, 0.05, s * 0.034, 0.104, 0.04, FROCK); } }
  f.box(0.62, 0.004, 0.07, cx, -0.006, cz, 0xd8c8a4); f.box(0.07, 0.004, 0.52, cx, -0.006, cz + 0.02, 0xd8c8a4); f.cyl(0.062, 0.07, 0.07, 9, cx, 0, cz, DS); f.cyl(0.07, 0.07, 0.012, 9, cx, 0.066, cz, TRIM); p.water(discWater(0.046, 8, 0.03), f.X(cx, cz), f.base + 0.08, f.Z(cx, cz), 0x3f88a8); for (const s of [-1, 1]) f.box(0.012, 0.17, 0.012, cx + s * 0.055, 0.07, cz, WOOD); f.gable(0.16, 0.05, 0.13, cx, 0.24, cz, ROOF);
  for (const [a, b, k] of [[-1, -1, 0], [1, -1, 1], [-1, 1, 2], [1, 1, 3]]) { const x = cx + a * 0.165, z = cz + b * 0.14 + 0.01; f.box(0.2, 0.018, 0.17, x, -0.004, z, 0x7a5a40); for (let i = 0; i < 6; i++) { const X = x - 0.06 + (i % 3) * 0.06, Z = z - 0.04 + Math.floor(i / 3) * 0.08; if (k === 3 && i > 2) continue; f.ball(k === 3 ? 0.027 : 0.022, X, 0.026, Z, [0x6a9a48, 0x7a8ad0, 0x5a8a5a, 0x8ac07a][k], false, 1, k === 1 ? 1.4 : 1, 1); if (k === 0 || k === 2) f.ball(0.009, X, 0.052, Z, k ? 0xf2e08a : 0xf28aa8); } }
  { const g = f.sub(cx + 0.2, cz + 0.18, 0.5); g.box(0.1, 0.05, 0.055, 0, 0.026, 0, 0xf0b0a0); g.box(0.045, 0.042, 0.042, 0.066, 0.03, 0, 0xf0b0a0); g.box(0.014, 0.02, 0.024, 0.093, 0.034, 0, 0xe09080); for (const s of [-1, 1]) { for (const u of [-0.035, 0.035]) g.box(0.014, 0.028, 0.014, u, 0, s * 0.018, 0xe09080); g.box(0.012, 0.018, 0.012, 0.055, 0.07, s * 0.014, 0xe09080); } g.ball(0.024, 0.112, 0.045, 0, 0x8ac07a); }
  { const d = (q: Parts) => monk({ ...K, fan: undefined }, f.on(q, [0, 0, 0]), cx + 0.02, cz + 0.29, PI / 2 + 0.2, FROCK, { L: [-0.06, 0.2, 0.03], R: [0.06, 0.2, 0.03] }); if (K.fan) K.fan(d, f.w(cx + 0.02, 0, cz + 0.29), [0, 0, 1], 0.12, 1.5, 0, 0.02); else d(p); }
  for (let k = 0; k < 6; k++) f.shell('b', 0.02, 0.055 + H(k, 41) * 0.02, 0.13, 0.955, 0, -0.68 + k * 0.133, dk(ST, 0.86 + H(k, 42) * 0.16));
  // le couvreur et son échelle sur le grand toit, le chat du faîte, les fleurs, l'if, le fanion du chantier
  ladder(p, [0.36, 0.0, -0.18], [0.17, 0.68, -0.18], 8); person(f, 0.12, -0.08, -PI / 2, 0x7a8a5a, { y: 0.665, arms: 'front', legs: 0x5a4a3a, hat: 'brim', hatColor: 0xc8a868 }); for (let k = 0; k < 3; k++) f.box(0.06, 0.01, 0.05, 0.05, 0.775 + k * 0.011, -0.08, dk(ROOF, 1.15 - k * 0.12), false, -0.9);
  { const g = at(f, nx, NH + 0.455, -0.42, PI / 2); g.box(0.06, 0.026, 0.024, 0, 0, 0, 0x2e2a2c); g.box(0.024, 0.024, 0.024, 0.034, 0.018, 0, 0x2e2a2c); for (const s of [-1, 1]) g.box(0.006, 0.01, 0.006, 0.034, 0.04, s * 0.008, 0x2e2a2c); g.box(0.008, 0.045, 0.008, -0.032, 0.01, 0, 0x2e2a2c, false, 0.3); }
  tree(f, -0.84, -0.78, 1.2, 0x5a8a4a); f.cyl(0.014, 0.018, 0.06, 5, -0.55, 0, -0.84, WOOD); f.cone(0.085, 0.34, 7, -0.55, 0.05, -0.84, 0x3f6a46); for (const x of [-0.27, 0.11]) flowers(f, x, 0.012, zf + 0.05, 4, 0.13, 51 + Math.round(x * 10)); f.cyl(0.004, 0.004, 0.2, 4, bx - 0.05, by + 0.03, tz, WOOD); f.plate(0.1, 0.06, 0.004, bx + 0.002, by + 0.165, tz, TEAM_FLAG);
  if (K.far) far2(K.far(), ROOF, ST, FROCK);
}
function far2(q: Parts, ROOF: number, ST: number, FROCK: number) {
  const f = new Lean(q), nx = -0.08, TRIM = 0xeae2d2, DS = dk(ST, 0.82);
  f.box(1.5, 0.004, 0.5, 0, -0.009, 0.7, 0xc8bca4); f.box(0.6, 0.5, 0.74, nx, 0, -0.25, ST); f.sub(nx, -0.25, PI / 2).gable(0.82, 0.45, 0.7, 0, 0.5, 0, ROOF); f.cyl(0.24, 0.25, 0.42, 7, nx, 0, -0.62, ST); f.cone(0.28, 0.24, 7, nx, 0.42, -0.62, ROOF);
  for (const s of [-1, 1]) { const g = f.sub(nx + s * 0.3, -0.25, (s * PI) / 2); for (const u of [-0.31, -0.06, 0.19]) g.box(0.07, 0.42, 0.08, u, 0, 0.04, DS); for (const u of [-0.185, 0.065]) g.plate(0.1, 0.24, 0.006, u, 0.15, 0.002, GLASSES[u > 0 ? 1 : 0], true); }
  f.box(0.4, 1.18, 0.4, nx, 0, 0.31, ST); for (const y of [0.52, 0.86, 1.17, 1.5]) f.box(0.44, 0.03, 0.44, nx, y, 0.31, TRIM); f.box(0.36, 0.3, 0.36, nx, 1.2, 0.31, 0x6a4e38); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.07, 0.31, 0.07, nx + a * 0.166, 1.195, 0.31 + b * 0.166, ST); f.sub(nx, 0.31, PI / 8).cone(0.28, 0.68, 8, 0, 1.53, 0, ROOF); f.box(0.09, 0.05, 0.014, nx, 2.24, 0.31, C.gold);
  f.box(0.25, 0.27, 0.05, nx, 0, 0.53, TRIM); f.gable(0.29, 0.09, 0.08, nx, 0.27, 0.53, ROOF); f.plate(0.13, 0.2, 0.006, nx, 0.02, 0.556, C.door); f.add(new THREE.CircleGeometry(0.1, 8), nx, 0.685, 0.514, TRIM); f.add(new THREE.CircleGeometry(0.075, 8), nx, 0.685, 0.517, GLASSES[1], true);
  f.box(0.62, 0.035, 0.035, 0.15, 1.45, 0.31, C.wood); f.tube([0.45, 1.43, 0.34], [0.38, 0.05, 0.56], 0.006, ROPE, false, 3); f.box(0.6, 0.008, 0.008, 0.64, 0.07, 0.56, ROPE);
  f.add(new THREE.BoxGeometry(0.52, 0.02, 0.58).rotateX(0.17), -0.7, 0.37, -0.3, dk(C.thatch, 0.92)); for (const [a, b] of [[-0.21, 0.24], [0.2, 0.24]]) f.box(0.024, 0.3, 0.024, -0.7 + a, 0, -0.3 + b, C.darkwood); f.cyl(0.08, 0.11, 0.2, 7, -0.8, 0, -0.4, 0xa86a50); f.plate(0.06, 0.05, 0.006, -0.8, 0.055, -0.29, 0xff8a3a, true); f.box(0.34, 0.1, 0.2, -0.7, 0, 0.12, C.wood); for (const [x, z, r, c] of [[-0.93, 0, 0.9, 0], [-0.9, 0.42, 0.75, 1]]) f.sub(x, z, r).box(0.15, 0.27, 0.02, 0, 0, 0, GLASSES[c], true);
  f.box(0.68, 0.23, 0.02, 0.62, 0, -0.93, ST); f.add(new THREE.BoxGeometry(0.72, 0.02, 0.29).rotateX(0.42), 0.62, 0.29, -0.81, ROOF); for (let k = 0; k < 4; k++) f.box(0.04, 0.23, 0.03, 0.3 + k * 0.214, 0, -0.72, TRIM); for (const [a, b, c] of [[-1, -1, 0x6a9a48], [1, -1, 0x7a8ad0], [-1, 1, 0x5a8a5a], [1, 1, 0x8ac07a]]) f.box(0.2, 0.035, 0.17, 0.62 + a * 0.165, 0, -0.43 + b * 0.14, c); f.cyl(0.07, 0.07, 0.08, 6, 0.62, 0, -0.44, DS); f.gable(0.16, 0.05, 0.13, 0.62, 0.24, -0.44, ROOF);
  for (const [x, z, c] of [[-0.32, 0.66, FROCK], [-0.56, 0.68, 0x8a5a44], [-0.68, 0.28, 0x5a7a9a], [-0.75, -0.14, 0x8a6a4a]]) blob(f, x, z, 0.05, c); f.ball(0.14, -0.86, 0.3, -0.78, 0x5a8a4a); f.box(0.03, 0.2, 0.03, -0.86, 0, -0.78, C.darkwood); f.cone(0.085, 0.36, 6, -0.55, 0.04, -0.84, 0x3f6a46);
}

// ---------- Âge industriel : la cathédrale ----------

/** Gargouille accroupie qui se penche vers +z local, ailes repliées ; la gueule est en (0, y + 0,03, 0,13) */
function gargoyle(f: Lean, x: number, y: number, z: number, ry: number, c: number, k = 1) {
  const g = at(f, x, y, z, ry, k); g.shell('f', 0.04, 0.04, 0.08, 0, 0, 0.04, c); g.shell('b', 0.034, 0.036, 0.034, 0, 0.018, 0.1, dk(c, 1.06)); g.shell('b', 0.022, 0.012, 0.024, 0, 0.018, 0.124, dk(c, 0.92));
  for (const s of [-1, 1]) { quad(g.p, g.w(s * 0.005, 0.05, 0.1), g.w(s * 0.017, 0.05, 0.1), g.w(s * 0.022, 0.078, 0.088), g.w(s * 0.016, 0.05, 0.088), c, false, true); quad(g.p, g.w(s * 0.018, 0.038, 0.066), g.w(s * 0.018, 0.038, 0.012), g.w(s * 0.052, 0.082, -0.022), g.w(s * 0.04, 0.094, 0.036), dk(c, 0.84), false, true); }
}
/** Pigeon gris tourné vers +x local */
export function pigeon(f: Lean, x: number, y: number, z: number, ry: number, c = 0x8a90a0) { const g = at(f, x, y, z, ry); g.shell('b', 0.034, 0.018, 0.018, 0, 0.004, 0, c); g.shell('b', 0.012, 0.014, 0.012, 0.016, 0.018, 0, dk(c, 0.75)); }
/** Cheval attelé ou sellé tourné vers +x local, sans ses faces cachées */
export function pony(g: Lean, coat: number, mane: number) {
  g.shell('', 0.15, 0.065, 0.055, -0.01, 0.07, 0, coat); g.shell('tb', 0.04, 0.095, 0.035, 0.075, 0.112, 0, coat, false, -0.55); g.shell('l', 0.07, 0.028, 0.03, 0.115, 0.15, 0, coat, false, -0.35); g.shell('l', 0.02, 0.022, 0.026, 0.15, 0.135, 0, dk(coat, 0.8), false, -0.35);
  g.shell('b', 0.012, 0.09, 0.012, 0.064, 0.13, 0, mane, false, -0.55); g.shell('bt', 0.014, 0.075, 0.014, -0.09, 0.07, 0, mane, false, -0.35); for (const s of [-1, 1]) { g.shell('b', 0.006, 0.016, 0.006, 0.098, 0.176, s * 0.008, coat); for (const u of [-0.065, 0.045]) { g.shell('tb', 0.016, 0.066, 0.016, u, 0.01, s * 0.018, coat); g.shell('tb', 0.018, 0.012, 0.018, u, 0, s * 0.018, 0x2a2420); } }
}
/** Dame en robe à tournure et grand chapeau */
function lady(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, hat: number, o: Parameters<typeof folk>[6] = {}) {
  const g = folk(K, f, x, z, ry, c, { skirt: dk(c, 0.9), hat: 'brim', hatColor: hat, long: true, ...o }), y = o?.y ?? 0; g.shell('b', 0.05, 0.035, 0.03, 0, y + 0.045, -0.034, dk(c, 0.82)); g.ball(0.013, 0.014, y + 0.2, 0.004, [0xf28aa8, 0xffffff, 0xf2c23a][Math.abs(Math.round(x * 30)) % 3]);
  return g;
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ST = [0xd6cdbd, 0xcfc2ac, 0xd0cac4][v], ROOF = [0x6b7890, 0x5d8a7c, 0x786a74][v], DS = dk(ST, 0.84), TRIM = 0xece5d6, BRIDE = 0xfbf9f5, SASH = [0x3a5a9a, 0x8a2f4a, 0x3f7a5a][v], PAV = 0xc6c0b4;
  f.box(1.86, 0.004, 0.62, 0, -0.008, 0.65, PAV); for (let k = 1; k < 5; k++) mark(f, 0, 0.36 + k * 0.12, 1.86, 0.003, dk(PAV, 0.88)); for (let k = 0; k < 16; k++) mark(f, -0.82 + (k % 6) * 0.32 + (Math.floor(k / 6) % 2) * 0.16, 0.42 + Math.floor(k / 6) * 0.24, 0.003, 0.12, dk(PAV, 0.88));
  // la nef et ses bas-côtés, le transept, le chœur rond et son déambulatoire, les grands toits
  const NH = 0.78, z0 = -0.64, z1 = 0.12, L = z1 - z0, zc = (z0 + z1) / 2, tz = -0.33;
  f.shell('bt', 0.4, NH, L, 0, 0, zc, ST); f.box(0.43, 0.022, L, 0, NH - 0.02, zc, TRIM); tiledRoof(p, f.X(0, zc), 0.012 + NH, f.Z(0, zc), L, 0.42, 0.32, ROOF, ST, PI / 2, 4, 0.018);
  f.shell('bt', 1.04, NH, 0.24, 0, 0, tz, ST); f.box(1.06, 0.022, 0.26, 0, NH - 0.02, tz, TRIM); tiledRoof(p, f.X(0, tz), 0.012 + NH, f.Z(0, tz), 1.03, 0.25, 0.26, ROOF, ST, 0, 4, 0.016);
  f.wall(0.2, 0.2, NH, 10, 0, 0, z0, ST); f.cone(0.225, 0.3, 10, 0, NH, z0, ROOF); f.wall(0.31, 0.32, 0.36, 12, 0, 0, z0, ST); f.wall(0.2, 0.33, 0.1, 12, 0, 0.36, z0, ROOF); for (let k = 0; k < 3; k++) { const a = PI + (k - 1) * 0.85; lancet(f.sub(Math.sin(a) * 0.305, z0 + Math.cos(a) * 0.305, a), 0, 0.09, 0, 0.07, 0.15, TRIM, k, 2); if (k === 1) lancet(f.sub(Math.sin(a) * 0.193, z0 + Math.cos(a) * 0.193, a), 0, 0.5, 0, 0.07, 0.16, TRIM, k + 2, 2); }
  for (const s of [-1, 1]) {
    const g = f.sub(s * 0.38, zc, (s * PI) / 2); f.shell('bt', 0.18, 0.38, L, s * 0.29, 0, zc, ST); f.shell('b', 0.02, 0.022, L, s * 0.385, 0.37, zc, TRIM); f.add(new THREE.BoxGeometry(0.24, 0.016, L), s * 0.292, 0.445, zc, ROOF, false, -s * 0.52);
    // les travées : vitraux hauts et bas, culées à pinacle, arcs-boutants
    const t = f.sub(s * 0.2, zc, (s * PI) / 2); lancet(g, -s * (-0.06 - zc), 0.08, 0, 0.09, 0.17, TRIM, 3, 2); lancet(t, -s * (-0.06 - zc), 0.51, 0, 0.1, 0.15, TRIM, 0, 2); lancet(t, -s * (-0.55 - zc), 0.52, 0, 0.06, 0.15, TRIM, 1, 2);
    for (const z of [-0.155, 0.04, -0.55]) { f.shell('b', 0.06, 0.5, 0.045, s * 0.5, 0, z, DS); f.cone(0.036, 0.13, 4, s * 0.5, 0.5, z, TRIM); f.tube([s * 0.49, 0.44, z], [s * 0.33, 0.57, z], 0.014, ST, false, 4); f.tube([s * 0.33, 0.57, z], [s * 0.2, 0.61, z], 0.014, ST, false, 4); }
    // le croisillon : sa porte, ses lancettes, sa rosace ; une gargouille à chaque angle
    const x = f.sub(s * 0.52, tz, (s * PI) / 2); rose(x, 0, 0.6, 0, 0.085, TRIM, 8, 1); for (const u of [-0.055, 0.055]) lancet(x, u, 0.27, 0, 0.055, 0.14, TRIM, u > 0 ? 2 : 0, 2); x.plate(0.1, 0.15, 0.014, 0, 0, 0.006, TRIM); x.plate(0.07, 0.13, 0.006, 0, 0, 0.013, C.door); for (const u of [-0.115, 0.115]) { x.shell('b', 0.045, 0.86, 0.045, u, 0, 0.0, DS); x.cone(0.036, 0.14, 4, u, 0.86, 0, TRIM); }
  }
  // la flèche de la croisée : souche, lanterne allumée, longue aiguille de plomb, étoile d'or
  f.box(0.22, 0.2, 0.22, 0, NH + 0.1, tz, ST); f.box(0.25, 0.022, 0.25, 0, NH + 0.3, tz, TRIM); { const g = f.sub(0, tz, PI / 8), y = NH + 0.32; g.wall(0.07, 0.07, 0.15, 8, 0, y, 0, 0xffd890, true); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4 + PI / 8; g.shell('tbd', 0.018, 0.16, 0.018, Math.sin(a) * 0.09, y, Math.cos(a) * 0.09, ST, false, 0, a); } g.cyl(0.115, 0.105, 0.022, 8, 0, y + 0.155, 0, TRIM); for (let k = 0; k < 4; k++) g.wall(0.078 - k * 0.026 + (k === 3 ? 0.003 : 0), 0.108 - k * 0.026, 0.2, 8, 0, y + 0.175 + k * 0.2, 0, dk(ROOF, k % 2 ? 0.88 : 1.02)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.cone(0.024, 0.14, 4, a * 0.1, NH + 0.32, tz + b * 0.1, TRIM); f.cyl(0.004, 0.004, 0.08, 4, 0, y + 0.96, tz, C.gold); for (const r of [0, PI / 4]) f.add(new THREE.BoxGeometry(0.052, 0.052, 0.008), 0, y + 1.05, tz, C.gold, false, r); }
  // la façade : le corps central, son portail à gâble, la galerie des statues, la grande rose
  const zf = 0.37; f.shell('bt', 0.4, 0.96, 0.27, 0, 0, zf - 0.135, ST); f.sub(0, zf - 0.13, PI / 2).gable(0.28, 0.2, 0.42, 0, 0.96, 0, ST); rose(f, 0, 0.735, zf, 0.15, TRIM, 12); for (const s of [-1, 1]) f.box(0.3, 0.02, 0.03, s * 0.108, 1.055, zf, TRIM, false, -s * 0.761); f.cone(0.02, 0.09, 4, 0, 1.155, zf - 0.005, TRIM);
  f.box(0.42, 0.018, 0.05, 0, 0.42, zf + 0.012, TRIM); f.box(0.42, 0.018, 0.05, 0, 0.535, zf + 0.012, TRIM); f.plate(0.4, 0.1, 0.004, 0, 0.437, zf + 0.001, dk(ST, 0.62)); for (let k = 0; k < 6; k++) { const x = -0.155 + k * 0.062; f.plate(0.027, 0.062, 0.018, x, 0.438, zf + 0.006, dk(TRIM, 0.96)); f.plate(0.015, 0.018, 0.016, x, 0.502, zf + 0.006, TRIM); if (k === 4) f.plate(0.018, 0.006, 0.02, x, 0.519, zf + 0.008, C.gold); }
  f.box(0.3, 0.29, 0.07, 0, 0, zf + 0.03, TRIM); f.sub(0, zf + 0.03, 0).gable(0.36, 0.15, 0.09, 0, 0.29, 0, dk(ST, 0.95)); f.plate(0.012, 0.012, 0.012, 0, 0.36, zf + 0.075, C.gold); for (let k = 0; k < 2; k++) { const r = 0.115 - k * 0.027; f.add(new THREE.RingGeometry(r - 0.027, r, 8, 1, 0, PI), 0, 0.15, zf + 0.0705 - k * 0.004, dk(ST, 0.74 + k * 0.18)); for (const s of [-1, 1]) f.plate(0.027, 0.15, 0.004, s * (r - 0.0135), 0, zf + 0.0685 - k * 0.004, dk(ST, 0.74 + k * 0.18)); }
  f.plate(0.124, 0.15, 0.006, 0, 0, zf + 0.064, 0xffcf80, true); f.add(new THREE.CircleGeometry(0.062, 8, 0, PI), 0, 0.15, zf + 0.067, 0xffcf80, true); for (const s of [-1, 1]) f.shell('b', 0.006, 0.19, 0.06, s * 0.075, 0, zf + 0.1, SASH, false, 0, s * 0.5); for (let k = 0; k < 3; k++) f.shell('bd', 0.56 - k * 0.07, 0.016, 0.05, 0, k * 0.016, zf + 0.17 - k * 0.04, dk(TRIM, 0.96));
  // la tour du nord, achevée : ses baies, ses cloches à la volée, le sonneur que la corde a soulevé
  for (const s of [-1, 1]) {
    const x = s * 0.33, S = 0.27, zt = zf - S / 2 + 0.01, H1 = s < 0 ? 1.06 : 0.9; f.shell('bt', S, H1, S, x, 0, zt, ST); f.box(S + 0.05, 0.06, S + 0.05, x, 0, zt, DS); for (const y of [0.42, 0.72, H1 - 0.02]) f.box(S + 0.03, 0.022, S + 0.03, x, y, zt, TRIM);
    for (const [a, b] of [[-1, 1], [1, 1], [s, -1]]) for (const [y, h] of [[0, 0.72], [0.72, H1 - 0.74]]) f.shell('b', 0.05, h, 0.05, x + a * (S / 2 - 0.004 - (y ? 0.006 : 0)), y, zt + b * (S / 2 - 0.004 - (y ? 0.006 : 0)), dk(ST, 1.04));
    f.plate(0.12, 0.17, 0.02, x, 0, zf + 0.012, TRIM); f.add(new THREE.CircleGeometry(0.06, 7, 0, PI), x, 0.17, zf + 0.0225, TRIM); f.plate(0.08, 0.15, 0.006, x, 0, zf + 0.022, C.door); f.add(new THREE.CircleGeometry(0.04, 6, 0, PI), x, 0.15, zf + 0.0255, C.door); f.plate(0.003, 0.18, 0.004, x, 0, zf + 0.025, 0x4a3428);
    lancet(f, x, 0.48, zf + 0.011, 0.075, 0.15, TRIM, s > 0 ? 2 : 0); if (s < 0) lancet(f.sub(x + (s * S) / 2, zt, (s * PI) / 2), 0, 0.48, 0, 0.075, 0.15, TRIM, 1);
  }
  const lx = -0.33, zt = 0.245, B = 1.06; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.shell('tb', 0.05, 0.3, 0.05, lx + a * 0.105, B, zt + b * 0.105, ST); f.cone(0.03, 0.15, 4, lx + a * 0.115, B + 0.33, zt + b * 0.115, TRIM); } for (const [dx, dz, ry] of [[0, 0.12, 0], [-0.12, 0, PI / 2], [0.12, 0, PI / 2]]) f.box(0.17, 0.05, 0.02, lx + dx, B + 0.25, zt + dz, ST, false, 0, ry); f.box(0.29, 0.03, 0.29, lx, B + 0.3, zt, TRIM); f.add(new THREE.ConeGeometry(0.17, 0.24, 4).rotateY(PI / 4), lx, B + 0.45, zt, ROOF); f.box(0.2, 0.02, 0.03, lx, B + 0.25, zt, C.darkwood);
  { const piv = f.w(lx, B + 0.25, zt), g = f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.55, 0.6), piv); bell(g, lx, B + 0.255, zt, 0.17); }
  { const d = (q: Parts) => { const g = f.on(q, [0, 0, 0]); folk(K, g, lx + 0.12, zt + 0.1, -0.6, 0x7a5a3a, { y: B + 0.03, legs: 0x4a4038, hair: 0xb8542a, L: [-0.012, 0.21 + B, 0.03], R: [0.012, 0.235 + B, 0.03] }); g.box(0.006, 0.26, 0.006, lx + 0.103, B, zt + 0.125, ROPE); }; const c = f.w(lx, B + 0.25, zt); if (K.fan) K.fan(d, [c[0], c[1], c[2]], [0, 0, 1], 0.12, 0.6, 1.2, 0.02); else d(p); }
  // la tour du midi, qu'on n'a jamais finie : l'échafaudage, les compagnons qui déjeunent sur la poutre, les pigeons qui attendent
  const rx = 0.33, T = 0.9; for (let k = 0; k < 7; k++) { const a = (k * PI * 2) / 7 + 0.4; f.shell('b', 0.075, 0.03 + H(k, 7) * 0.09, 0.05, rx + Math.max(-0.1, Math.min(0.1, Math.sin(a) * 0.14)), T, zt + Math.max(-0.11, Math.min(0.11, Math.cos(a) * 0.14)), dk(ST, 0.9 + H(k, 8) * 0.14)); }
  for (const [a, b] of [[0.17, 0.17], [0.17, -0.12], [-0.12, 0.17]]) f.shell('tb', 0.013, 1.24, 0.013, rx + a, 0, zt + b, C.wood); for (const y of [0.55, 0.88, 1.18]) { f.tube([rx - 0.14, y, zt + 0.17], [rx + 0.19, y, zt + 0.17], 0.007, C.wood, false, 3); f.tube([rx + 0.17, y, zt - 0.14], [rx + 0.17, y, zt + 0.19], 0.007, C.wood, false, 3); } for (const y of [0.56, 0.89]) { f.box(0.05, 0.01, 0.32, rx + 0.185, y, zt + 0.02, dk(C.wood, 1.1)); } ladder(p, [rx + 0.2, 0.012, zt + 0.08], [rx + 0.2, 0.58, zt - 0.02], 5);
  f.box(0.4, 0.024, 0.045, rx + 0.02, 1.0, zt + 0.15, dk(C.wood, 0.9)); for (const [x, c, h] of [[rx - 0.09, 0x5a6a7a, 0x3a3a40], [rx + 0.02, 0x8a5a3a, 0x6a5a48], [rx + 0.12, 0x6a7a5a, 0x3a3a40]]) folk(K, f, x, zt + 0.15, x < rx - 0.05 ? 0.35 : x > rx + 0.1 ? -0.35 : 0, c, { sit: true, y: 1.024, hat: 'cap', hatColor: h, legs: 0x4a4a50, L: [-0.018, 1.085, 0.045], R: [0.02, x > rx + 0.1 ? 1.13 : 1.085, 0.045] }); f.box(0.06, 0.014, 0.016, rx + 0.02, 1.083, zt + 0.205, 0xd8a868); f.box(0.012, 0.03, 0.012, rx + 0.09, 1.135, zt + 0.185, 0x3f6a3a); pigeon(f, rx + 0.17, 1.192, zt + 0.16, PI + 0.3); pigeon(f, rx - 0.05, 1.192, zt + 0.17, 0.2);
  // les gargouilles ; l'une d'elles crache sur le chapeau du garçon d'honneur
  for (const [x, y, z, r] of [[-0.46, 1.03, 0.37, -0.785], [-0.2, 1.03, 0.37, 0.6], [-0.46, 1.03, 0.12, -2.3], [0.55, 0.74, -0.2, 0.9], [-0.55, 0.74, -0.2, -0.9]]) gargoyle(f, x, y, z, r, DS); gargoyle(f, -0.44, 0.69, 0.37, -0.25, DS, 1.3);
  const gx = -0.48, gz = 0.535; p.water(fallWater(new THREE.CylinderGeometry(0.006, 0.012, 0.5, 5, 1, true).translate(0, -0.25, 0), 0, -0.5), f.X(gx, gz), f.base + 0.725, f.Z(gx, gz), 0xd8f2fa); p.water(splashWater(0.04, 7), f.X(gx, gz), f.base + 0.232, f.Z(gx, gz), waterTint(0x4fa2c2, 0.02)); mark(f, gx, gz + 0.01, 0.16, 0.12, dk(PAV, 0.75), 0.0005, 0.3);
  folk(K, f, gx, gz, 0.3, 0x2a2a30, { hat: 'top', hatColor: 0x1e1e22, legs: 0x4a4a52, L: [-0.105, 0.115, 0.01], R: [0.105, 0.125, 0.01] }); f.plate(0.012, 0.03, 0.004, gx + 0.006, 0.095, gz + 0.019, BRIDE);
  // la noce : le marié qui s'impatiente sur les marches, la mariée en retard, son voile interminable que portent trois petits
  const by = 0.05; folk(K, f, 0.06, zf + 0.115, 0.7, 0x2a2e3a, { y: by, hat: 'top', hatColor: 0x1e1e22, legs: 0x4a4a52, R: [0.02, 0.12 + by, 0.05] }); f.ball(0.01, 0.085, 0.17, zf + 0.15, C.gold); folk(K, f, -0.07, zf + 0.12, 0.1, 0xf0e8d8, { y: by, skirt: 0xf0e8d8, hair: 0xd8d4cc, L: [-0.02, 0.18, 0.045], R: [0.02, 0.18, 0.045] }); f.box(0.05, 0.036, 0.008, -0.066, 0.165, zf + 0.172, 0x7a2a2a);
  { const x = 0.17, z = 0.63, g = folk(K, f, x, z, -2.3, BRIDE, { long: true, hair: 0x8a5030, L: [-0.05, 0.1, 0.03], R: [0.025, 0.125, 0.05] }); g.wall(0.026, 0.066, 0.088, 9, 0, 0, 0, BRIDE); for (let k = 0; k < 3; k++) g.ball(0.015, 0.025 + (k % 2) * 0.014, 0.125 + (k > 1 ? 0.012 : 0), 0.056, [0xf28aa8, 0xffffff, 0xd84a6a, 0xffffff][k]); g.box(0.042, 0.012, 0.042, 0, 0.185, 0, 0xf28aa8);
    const V: V3[] = [[x + 0.01, 0.18, z + 0.025], [x + 0.045, 0.1, z + 0.045], [x + 0.11, 0.05, z + 0.035], [x + 0.2, 0.075, z - 0.005], [x + 0.29, 0.04, z - 0.025], [x + 0.38, 0.075, z - 0.005], [x + 0.46, 0.03, z + 0.02], [x + 0.54, 0.075, z + 0.02]]; for (let k = 0; k < V.length - 1; k++) { const a = V[k], b = V[k + 1], w = k ? 0.034 : 0.018, w2 = 0.034; quad(p, f.w(a[0], a[1], a[2] - w), f.w(a[0], a[1], a[2] + w), f.w(b[0], b[1], b[2] + w2), f.w(b[0], b[1], b[2] - w2), k % 2 ? dk(BRIDE, 0.96) : BRIDE, false, true); }
    for (const [i, c, s] of [[3, 0xf28aa8, 1], [5, 0x8ab0e0, 0], [7, 0xf2c23a, 1]]) { const [a, , b] = V[i], h = f.sub(a, b + 0.05, PI + 0.4, 0.72); folk(K, h, 0, 0, 0, c, { skirt: s ? c : undefined, legs: 0x5a4a4a, hair: s ? 0xd8b060 : 0x4a3426, L: [-0.03, 0.1, 0.07], R: [0.03, 0.1, 0.07] }); } 
    const h = f.sub(x + 0.29, z - 0.025, 2.8); h.shell('b', 0.075, 0.032, 0.036, 0, 0.044, 0, 0xb87a44); h.shell('b', 0.034, 0.03, 0.028, 0.045, 0.056, 0.004, 0xb87a44); h.shell('b', 0.02, 0.014, 0.016, 0.066, 0.056, 0.006, 0x5a3a24); for (const q of [-1, 1]) h.shell('b', 0.01, 0.022, 0.006, 0.04, 0.066, 0.004 + q * 0.016, 0x7a4a2a); h.shell('b', 0.034, 0.008, 0.01, -0.05, 0.048, 0.01, 0x7a4a2a, false, 0, 0.6); }
  // les invités et leur riz, la mère qui pleure, celui qui cherche l'alliance à quatre pattes
  lady(K, f, -0.22, 0.62, 0.9, 0xb86a9a, 0xf0e0c0, { R: [0.04, 0.2, 0.04], work: { s: 1, amp: 0.35, freq: 1.2 } }); folk(K, f, -0.33, 0.6, 1.0, 0x3a4a6a, { hair: 0xd8d4cc, beard: [0xd8d4cc, 0.03], R: [0.05, 0.2, 0.03] }); for (let k = 0; k < 5; k++) f.shell('b', 0.007, 0.006, 0.006, -0.13 + H(k, 61) * 0.2, 0.16 + H(k, 62) * 0.12, 0.6 + H(k, 63) * 0.09, k % 3 ? WHITE : 0xf2a6c8, false, 0, k);
  { const g = f.sub(-0.02, 0.66, 1.9); g.box(0.05, 0.035, 0.085, 0, 0.045, 0, 0x4a4a5a); g.shell('d', 0.033, 0.033, 0.033, 0, 0.05, 0.062, 0xe8b894); g.shell('b', 0.035, 0.012, 0.035, 0, 0.08, 0.06, 0x4a3426); for (const s of [-1, 1]) { g.shell('tb', 0.014, 0.045, 0.014, s * 0.02, 0, 0.035, 0x4a4a5a); g.shell('b', 0.018, 0.018, 0.05, s * 0.014, 0, -0.045, 0x3a3a42); g.shell('tb', 0.016, 0.03, 0.016, s * 0.014, 0.015, -0.035, 0x3a3a42); } f.add(new THREE.RingGeometry(0.007, 0.012, 6).rotateX(-PI / 2), 0.055, 0.004, 0.575, C.gold); }
  // la calèche fleurie et son cheval, le cocher qui dort
  { const g = f.sub(0.78, 0.3, -PI / 2 + 0.12), W = BRIDE; g.box(0.2, 0.055, 0.12, 0, 0.07, 0, W); g.box(0.21, 0.01, 0.13, 0, 0.125, 0, C.gold); g.box(0.03, 0.08, 0.12, -0.095, 0.12, 0, W); g.box(0.07, 0.03, 0.1, -0.055, 0.125, 0, SASH); g.add(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 7, 1, true, PI * 0.95, PI * 0.62).rotateX(PI / 2), -0.055, 0.19, 0, SASH); g.box(0.045, 0.014, 0.1, 0.11, 0.15, 0, 0x5a4030);
    for (const s of [-1, 1]) { wheel(g.sub(-0.065, s * 0.07, -PI / 2), 0, 0.062, 0, 0.062, s, 0xe8d49a, C.gold, 0.012); wheel(g.sub(0.095, s * 0.07, -PI / 2), 0, 0.045, 0, 0.045, s, 0xe8d49a, C.gold, 0.012); g.tube([0.12, 0.08, s * 0.04], [0.36, 0.1, s * 0.036], 0.005, C.wood); for (let k = 0; k < 2; k++) g.ball(0.019, -0.055 + k * 0.07, 0.136, s * 0.064, [0xf28aa8, 0xffffff, 0xf2c23a, 0xffffff][k]); }
    g.shell('d', 0.014, 0.05, 0.12, 0.14, 0.09, 0, W); folk(K, g, 0.108, 0, PI / 2, 0x2a2e3a, { sit: true, y: 0.164, hat: 'top', hatColor: 0x1e1e22 }); pony(g.sub(0.3, 0), 0xf0ece4, 0xc8c0b4); g.ball(0.02, 0.385, 0.235, 0, 0xf28aa8, false, 0.7, 1.3, 0.7); }
  // la marchande de fleurs, les pigeons, l'atelier des tailleurs et ses gargouilles toutes neuves
  { const g = f.sub(-0.82, 0.28, 0.6); for (let k = 0; k < 5; k++) { const X = -0.07 + (k % 3) * 0.07 + (k > 2 ? 0.035 : 0), Z = k > 2 ? 0.05 : -0.03, y = k > 2 ? 0 : 0.06; g.wall(0.026, 0.02, 0.045, 5, X, y, Z, 0x8a9aa0); g.shell('b', 0.05, 0.036, 0.05, X, y + 0.043, Z, [0xd84a3e, 0xf2c23a, 0xb07ad8, 0xffffff, 0xf28aa8][k], false, 0, k); g.shell('b', 0.03, 0.02, 0.03, X, y + 0.076, Z, dk([0xd84a3e, 0xf2c23a, 0xb07ad8, 0xffffff, 0xf28aa8][k], 1.15), false, 0, k + 0.8); } g.shell('d', 0.22, 0.06, 0.07, 0, 0, -0.035, C.wood); folk(K, g, 0, -0.12, 0.1, 0x5a7a5a, { skirt: 0x4a6a4a, hat: 'brim', hatColor: 0xe8d8a8, apron: WHITE, R: [0.03, 0.14, 0.05] }); g.cyl(0.005, 0.005, 0.32, 4, -0.12, 0, -0.06, 0x5a4030); for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(0.15, 0.05, 2, 1, true, (k * PI) / 4, PI / 4), -0.02, 0.33, -0.03, k % 2 ? WHITE : SASH); }
  for (const [x, z, r] of [[-0.74, -0.05, 1.5], [-0.66, 0.0, 2.6], [-0.7, 0.12, 0.8]]) pigeon(f, x, 0, z, r, x > -0.7 ? 0xa8a4a8 : 0x8a90a0);
  for (const [x, z, h] of [[0.72, -0.78, 0.07], [0.86, -0.8, 0.07], [0.79, -0.79, 0.14], [0.88, -0.32, 0.06]]) f.shell(h > 0.1 ? 'b' : '', 0.12, 0.07, 0.09, x, h - 0.07, z, dk(ST, 0.92 + x * 0.1), false, 0, x); gargoyle(f, 0.7, 0.02, -0.58, 0.5, dk(ST, 1.02), 1.25); gargoyle(f, 0.88, 0.06, -0.32, 0.6, dk(ST, 1.05), 1.25); mason(K, f, 0.76, -0.27, PI / 2 + 0.2, 0x6a5a48, 0.8, 0, 'cap', 0xd8d0c0);
  tree(f, -0.8, -0.74, 1.35, 0x6a9a4a); for (const x of [-0.91, 0.91]) { f.cyl(0.007, 0.011, 0.36, 5, x, 0, 0.9, IRON); f.box(0.036, 0.046, 0.036, x, 0.36, 0.9, 0xffe2a0, true); f.cone(0.03, 0.028, 4, x, 0.406, 0.9, IRON); } f.cyl(0.004, 0.004, 0.17, 4, lx, B + 0.55, zt, IRON); f.plate(0.1, 0.06, 0.004, lx + 0.052, B + 0.655, zt, TEAM_FLAG);
  if (K.far) far3(K.far(), ST, ROOF, SASH);
}
function far3(q: Parts, ST: number, ROOF: number, SASH: number) {
  const f = new Lean(q), DS = dk(ST, 0.84), TRIM = 0xece5d6, NH = 0.78, tz = -0.33, zf = 0.37, gl = GLASSES[1];
  f.box(1.86, 0.004, 0.62, 0, -0.008, 0.65, 0xc0baae); f.box(0.4, NH, 0.76, 0, 0, -0.26, ST); f.sub(0, -0.26, PI / 2).gable(0.78, 0.33, 0.45, 0, NH, 0, ROOF); f.box(1.04, NH, 0.24, 0, 0, tz, ST); f.gable(1.07, 0.27, 0.28, 0, NH, tz, ROOF); f.cyl(0.2, 0.2, NH, 7, 0, 0, -0.64, ST); f.cone(0.225, 0.3, 7, 0, NH, -0.64, ROOF); f.cyl(0.31, 0.32, 0.38, 8, 0, 0, -0.64, ST);
  for (const s of [-1, 1]) { f.box(0.18, 0.38, 0.76, s * 0.29, 0, -0.26, ST); f.add(new THREE.BoxGeometry(0.24, 0.016, 0.76), s * 0.292, 0.445, -0.26, ROOF, false, -s * 0.52); for (const z of [-0.155, 0.09, -0.61]) { f.box(0.06, 0.55, 0.045, s * 0.5, 0, z, DS); f.tube([s * 0.49, 0.44, z], [s * 0.2, 0.61, z], 0.014, ST, false, 3); } const x = f.sub(s * 0.52, tz, (s * PI) / 2); x.add(new THREE.CircleGeometry(0.08, 7), 0, 0.6, 0.003, gl, true); x.plate(0.14, 0.18, 0.006, 0, 0.27, 0.002, gl, true); const g = f.sub(s * 0.38, -0.03, (s * PI) / 2); g.plate(0.2, 0.15, 0.006, 0, 0.1, 0.002, GLASSES[0], true); }
  f.box(0.22, 0.2, 0.22, 0, NH + 0.1, tz, ST); f.cyl(0.09, 0.09, 0.16, 6, 0, NH + 0.3, tz, 0xffd890, true); f.cone(0.11, 0.82, 7, 0, NH + 0.46, tz, ROOF); f.box(0.05, 0.05, 0.01, 0, NH + 1.32, tz, C.gold);
  f.box(0.4, 0.96, 0.27, 0, 0, zf - 0.135, ST); f.sub(0, zf - 0.13, PI / 2).gable(0.28, 0.2, 0.42, 0, 0.96, 0, ST); f.add(new THREE.CircleGeometry(0.17, 10), 0, 0.735, zf + 0.003, TRIM); f.add(new THREE.CircleGeometry(0.13, 10), 0, 0.735, zf + 0.006, gl, true); f.box(0.42, 0.1, 0.03, 0, 0.44, zf, TRIM); f.box(0.3, 0.3, 0.07, 0, 0, zf + 0.03, TRIM); f.gable(0.36, 0.15, 0.09, 0, 0.29, zf + 0.03, DS); f.plate(0.15, 0.2, 0.006, 0, 0, zf + 0.066, 0xffcf80, true); f.box(0.5, 0.04, 0.12, 0, 0, zf + 0.12, TRIM);
  for (const s of [-1, 1]) { const h = s < 0 ? 1.06 : 0.95; f.box(0.28, h, 0.28, s * 0.33, 0, 0.245, ST); for (const y of [0.42, 0.72, h - 0.02]) f.box(0.3, 0.022, 0.3, s * 0.33, y, 0.245, TRIM); f.plate(0.08, 0.17, 0.006, s * 0.33, 0, zf + 0.022, C.door); f.plate(0.075, 0.17, 0.006, s * 0.33, 0.48, zf + 0.016, GLASSES[0], true); }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.05, 0.3, 0.05, -0.33 + a * 0.105, 1.06, 0.245 + b * 0.105, ST); f.box(0.29, 0.03, 0.29, -0.33, 1.36, 0.245, TRIM); f.add(new THREE.ConeGeometry(0.17, 0.24, 4).rotateY(PI / 4), -0.33, 1.51, 0.245, ROOF); for (const [a, b] of [[0.17, 0.17], [0.17, -0.12], [-0.12, 0.17]]) f.box(0.014, 1.24, 0.014, 0.33 + a, 0, 0.245 + b, C.wood); f.box(0.4, 0.03, 0.05, 0.35, 1.0, 0.395, C.wood); for (const x of [0.24, 0.45]) blob(f, x, 0.4, 1.03, 0x6a6a6a);
  { const g = f.sub(0.78, 0.3, -PI / 2 + 0.12); g.box(0.21, 0.1, 0.13, 0, 0.05, 0, WHITE); g.box(0.09, 0.1, 0.12, -0.06, 0.15, 0, SASH); g.box(0.18, 0.12, 0.06, 0.3, 0.05, 0, 0xf0ece4); } f.box(0.22, 0.09, 0.14, -0.82, 0, 0.28, 0xd87a8a); f.cone(0.15, 0.06, 7, -0.82, 0.3, 0.28, SASH); for (const [x, z, c] of [[0.17, 0.63, WHITE], [0.37, 0.67, 0xf28aa8], [0.55, 0.67, 0x8ab0e0], [-0.48, 0.535, 0x2a2a30], [-0.22, 0.62, 0xb86a9a], [-0.32, 0.6, 0x3a4a6a], [0.06, 0.5, 0x2a2e3a]]) blob(f, x, z, 0.06, c); f.box(0.24, 0.1, 0.1, 0.79, 0, -0.79, ST); f.box(0.24, 0.09, 0.1, 0.79, 0, -0.57, ST); f.box(0.03, 0.22, 0.03, -0.8, 0, -0.74, C.darkwood); f.ball(0.15, -0.8, 0.32, -0.74, 0x6a9a4a);
}

// ---------- Âge moderne : le centre culturel ----------

/** Teinte `t` (0 à 1) d'un arc-en-ciel un peu sage */
const hue = (t: number, l = 0.55, s = 0.72) => new THREE.Color().setHSL(((t % 1) + 1) % 1, s, l).getHex();
/** Pas de danse : un figurant qui pivote et saute en mesure autour de son pied */
function dancer(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, y: number, phase: number, o: Parameters<typeof folk>[6] & { tutu?: number } = {}) {
  const foot = f.w(x, y, z), draw = (q: Parts) => { const g = folk(K, f.on(q, [0, 0, 0]), x, z, ry, c, { y, L: [-0.05, 0.2 + y, 0.01], R: [0.05, 0.2 + y, 0.01], ...o }); if (o.tutu !== undefined) { g.wall(0.024, 0.06, 0.02, 9, 0, y + 0.062, 0, o.tutu); g.wall(0.06, 0.03, 0.008, 9, 0, y + 0.054, 0, dk(o.tutu, 0.9)); } };
  if (K.fan) K.fan(draw, foot, [0, 1, 0], 0.7, 0.5, phase, 0.03); else draw(f.p);
}
/** Hauteur où s'arrête le fût de chacun des treize crayons, sous sa mine */
const pencilTop = (k: number) => 0.74 + 0.66 * Math.exp(-(((k - 4) / 3.1) ** 2)) + (k % 2) * 0.03;
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WH = [0xf0ece4, 0xe8ddd0, 0xe6e8ee][v], ACC = [0xe0503a, 0x1f9a92, 0xe8962c][v], PAV = [0xbdb9b2, 0xb8b0a4, 0xb0b4bc][v], ST = 0x8a929c, DARK = 0x34383f, WARM = 0xffdc9a, HUE = [0, 0.55, 0.3][v], S = dk(WH, 0.86);
  f.box(1.9, 0.004, 0.72, 0, -0.008, 0.59, PAV); for (let k = 0; k < 15; k++) mark(f, -0.7 + k * 0.1, 0.86, 0.092, 0.16, WHITE); for (let k = 0; k < 14; k++) if (k % 7 !== 2 && k % 7 !== 6) mark(f, -0.65 + k * 0.1, 0.83, 0.05, 0.1, 0x2a2a30, 0.0005);
  // la halle blanche, sa cage de scène, ses verrières ; sur le toit, un tube de peinture géant qu'on a trop serré
  const zf = -0.08, HH = 0.52; f.shell('b', 0.94, HH, 0.7, 0, 0, -0.43, WH); for (const z of [zf - 0.012, -0.768]) f.box(0.96, 0.035, 0.024, 0, HH, z, WH); for (const s of [-1, 1]) f.box(0.024, 0.035, 0.66, s * 0.468, HH, -0.43, WH); mark(f, 0, -0.43, 0.9, 0.65, 0x9aa0a4, HH + 0.003); f.shell('b', 0.5, 0.44, 0.36, -0.17, HH, -0.29, WH); f.box(0.53, 0.025, 0.39, -0.17, 0.96, -0.29, S);
  for (let k = 0; k < 9; k++) { const c = hue(HUE + H(k, 5)); f.sub(-0.17, -0.47, PI).plate(0.06 + H(k, 6) * 0.05, 0.05 + H(k, 7) * 0.05, 0.006, -0.18 + (k % 3) * 0.17, 0.58 + Math.floor(k / 3) * 0.12, 0, c, k % 2 ? true : false); } for (let k = 0; k < 3; k++) { const g = at(f, -0.33 + k * 0.17, HH, -0.62); g.shell('bf', 0.13, 0.07, 0.12, 0, 0, 0, WH); g.plate(0.12, 0.06, 0.006, 0, 0.004, 0.058, WARM, true); }
  const wx = f.sub(0.47, -0.43, PI / 2); for (const x of [-0.24, 0.24]) { wx.plate(0.12, 0.3, 0.006, x, 0.1, 0.002, WARM, true); wx.plate(0.12, 0.012, 0.01, x, 0.24, 0.004, ST); }
  // le hall vitré, la marquise, et la façade : treize crayons de couleur géants, qui s'allument le soir
  f.plate(0.9, 0.25, 0.006, 0, 0.035, zf + 0.002, WARM, true); for (let k = 0; k < 8; k++) f.plate(0.012, 0.26, 0.012, -0.45 + k * 0.1286, 0.03, zf + 0.004, DARK); f.plate(0.92, 0.012, 0.012, 0, 0.17, zf + 0.004, DARK); for (const [x, c] of [[-0.29, 0x5a4a6a], [-0.12, 0x6a5a4a], [0.17, 0x4a5a6a], [0.32, 0x7a4a4a]]) { f.plate(0.04, 0.09, 0.004, x, 0.035, zf + 0.0055, c); f.plate(0.024, 0.028, 0.004, x, 0.128, zf + 0.0055, 0x8a6a54); }
  f.shell('b', 0.98, 0.022, 0.32, 0, 0, 0.08, S); f.shell('b', 1.04, 0.02, 0.4, 0, -0.008, 0.1, dk(S, 0.92)); f.box(1.04, 0.035, 0.27, 0, 0.29, 0.05, WH); f.plate(1.04, 0.012, 0.004, 0, 0.3, 0.187, ACC, 'neon'); for (const x of [-0.49, -0.2, 0.2, 0.49]) f.cyl(0.011, 0.011, 0.27, 5, x, 0.02, 0.165, ST);
  for (let k = 0; k < 13; k++) { const x = (k - 6) * 0.078, z = 0.06, c = hue(HUE + k * 0.066), t = pencilTop(k), r = 0.037, W = 0xecc898; f.wall(r, r, t - 0.35, 6, x, 0.35, z, c, 'neon'); f.wall(r + 0.002, r + 0.002, 0.025, 6, x, 0.325, z, C.gold); f.wall(r * 0.38, r, 0.075, 6, x, t, z, W); if (k < 12) f.cone(r * 0.38, 0.045, 6, x, t + 0.075, z, c, 'neon'); else f.cup(r * 0.38, r * 0.4, 0.006, 6, x, t + 0.073, z, dk(c, 0.8)); }
  // la mine du dernier s'est cassée : on la retaille au rabot, les copeaux tombent en frisant
  { const g = at(f, 0.47, 0.325, 0.145); g.box(0.13, 0.012, 0.055, 0, 0.3, 0.012, C.wood); for (const s of [-1, 1]) { g.tube([s * 0.055, 0, 0.035], [s * 0.055, 0.4, 0.035], 0.005, C.wood, false, 3); g.tube([s * 0.055, 0.1, -0.01], [-s * 0.055, 0.28, 0.035], 0.004, C.wood, false, 3); } folk(K, g, 0.0, 0.015, PI, 0xf28a3c, { y: 0.312, hat: 'helmet', hatColor: 0xffd24a, legs: 0x4a5a7a, L: [-0.02, 0.44, 0.06], R: [0.03, 0.45, 0.06], work: { s: 1, amp: 0.35, freq: 1.2 } }); for (const [x, y, z] of [[-0.09, 0.0, 0.0], [-0.13, 0.0, 0.03], [0.02, 0.0, 0.055], [-0.07, 0.17, 0.05]]) g.add(new THREE.CylinderGeometry(0.018, 0.024, 0.014, 6, 1, true, 0, 4.6), x, y + 0.009, z, 0xecc898); f.cone(0.016, 0.045, 6, 0.36, 0.022, 0.2, hue(HUE + 12 * 0.066)); }
  f.box(1.0, 0.022, 0.02, 0, 0.62, 0.012, ST); f.box(0.5, 0.022, 0.02, -0.16, 0.93, 0.012, ST); for (const [x, y] of [[-0.36, 0.93], [0.04, 0.93], [0.4, 0.5]]) f.box(0.014, 0.014, 0.12, x, y, -0.05, ST);
  // la peinture sort du tube et fait un toboggan ; ceux d'en bas repartent en laissant leurs pas
  { const g = at(f, 0.27, HH + 0.004, -0.42), cyl = (rt: number, rb: number, h: number, x: number, c: number) => g.add(new THREE.CylinderGeometry(rt, rb, h, 9, 1, true).rotateZ(-PI / 2), x, 0.085, 0, c); cyl(0.083, 0.083, 0.2, 0, 0xdfe3e8); cyl(0.085, 0.085, 0.1, 0.01, ACC); cyl(0.03, 0.083, 0.035, 0.117, 0xdfe3e8); cyl(0.028, 0.028, 0.05, 0.16, ST); g.add(new THREE.CylinderGeometry(0.083, 0.03, 0.09, 9, 1, true).rotateZ(-PI / 2), -0.145, 0.085, 0, 0xdfe3e8); g.box(0.02, 0.016, 0.17, -0.195, 0.077, 0, ST); }
  { const P: [number, number][] = [[0.455, 0.612], [0.53, 0.575], [0.6, 0.43], [0.68, 0.2], [0.75, 0.06], [0.85, 0.008]], z = -0.42, W = [0.022, 0.06, 0.066, 0.066, 0.075, 0.1]; for (let k = 0; k < 5; k++) { const [a, b] = [P[k], P[k + 1]], q = (i: number, s: number, up: number): V3 => f.w(P[i][0], P[i][1] + up, z + s * W[i]); void a; void b; quad(p, q(k, -1, 0), q(k, 1, 0), q(k + 1, 1, 0), q(k + 1, -1, 0), k % 2 ? ACC : dk(ACC, 1.08), false, true); if (k && k < 4) for (const s of [-1, 1]) quad(p, q(k, s, 0), q(k + 1, s, 0), q(k + 1, s, 0.03), q(k, s, 0.03), dk(ACC, 0.86), false, true); }
    for (const [x, dz, r] of [[0.82, 0, 0.12], [0.74, 0.1, 0.06], [0.85, -0.13, 0.05]]) f.add(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2), x, 0.002 + r * 0.02, z + dz, ACC); folk(K, f, 0.635, z, PI / 2, 0xf2c23a, { sit: true, y: 0.335, legs: 0x3a5a9a, L: [-0.06, 0.5, 0.02], R: [0.06, 0.5, 0.02] }); folk(K, f.sub(0.8, z + 0.06, 0.2, 0.8), 0, 0, 0, ACC, { legs: ACC, hair: ACC, L: [-0.09, 0.12, 0.01], R: [0.09, 0.12, 0.01] });
    for (let k = 0; k < 9; k++) mark(f, 0.73 - k * 0.012 + (k % 2) * 0.026, -0.27 + k * 0.075, 0.016, 0.034, ACC, 0.002, 0.15); folk(K, f.sub(0.63, 0.42, -0.4, 0.8), 0, 0, 0, ACC, { legs: ACC, hair: 0x4a3426, L: [-0.05, 0.2, 0.02] }); }
  // les deux masques sur la cage de scène, celui qui rit et celui qui pleure
  { const g = f.sub(0.081, -0.29, PI / 2); for (const [x, y, c, s] of [[0.07, 0.76, 0xf2c23a, 1], [-0.07, 0.68, 0x6a9ad8, -1]]) { g.add(new THREE.CircleGeometry(0.075, 9).scale(0.9, 1.15, 1), x, y, 0.006, c); for (const e of [-1, 1]) g.add(new THREE.CircleGeometry(0.017, 5, 0, PI), x + e * 0.03, y + 0.016, 0.009, DARK); g.add(new THREE.CircleGeometry(0.036, 7, s > 0 ? PI : 0, PI), x, y + (s > 0 ? -0.018 : -0.05), 0.009, DARK); if (s < 0) g.add(new THREE.CircleGeometry(0.009, 5), x + 0.03, y - 0.01, 0.01, WHITE); } }
  // la danse : la barre, le miroir, le piano, et le meilleur de la troupe est un grand barbu en tutu
  { const y = 0.03, D = 0xc89a68; f.shell('b', 0.46, y, 0.72, -0.72, 0, -0.33, D); for (let k = 1; k < 5; k++) mark(f, -0.72, -0.69 + k * 0.144, 0.46, 0.004, dk(D, 0.82), y + 0.001); const m = f.sub(-0.488, -0.24, -PI / 2); m.plate(0.32, 0.22, 0.006, 0, y + 0.02, 0.012, 0xc8dce8); for (const s of [-1, 1]) m.plate(0.008, 0.22, 0.01, s * 0.054, y + 0.02, 0.012, ST); f.tube([-0.53, 0.13, -0.38], [-0.53, 0.13, -0.1], 0.005, C.wood, false, 4);
    dancer(K, f, -0.83, -0.06, 0.4, 0x7a5a48, y, 0, { tutu: 0xf28ab8, beard: [0x3a2a20, 0.045], bald: true, legs: 0xe8b894 }); dancer(K, f, -0.66, -0.12, 0.2, WHITE, y, 0.9, { tutu: 0xffffff, legs: 0xf2c4c8 }); dancer(K, f, -0.87, -0.23, 0.7, 0x8ab0e0, y, 1.8, { tutu: 0xa8c8f0, legs: 0xf2c4c8 });
    f.shell('b', 0.12, 0.085, 0.05, -0.66, y, -0.255, 0x26262c); f.shell('b', 0.12, 0.012, 0.03, -0.66, y + 0.06, -0.217, WHITE); f.shell('b', 0.05, 0.05, 0.035, -0.66, y, -0.16, 0x4a3428);
    // le cours de peinture sur la terrasse : le modèle est un chat, un élève le voit tout en carrés
    const t = 0.31; f.box(0.47, 0.022, 0.36, -0.72, t - 0.022, -0.51, WH); for (const [x, z] of [[-0.94, -0.35], [-0.94, -0.67], [-0.72, -0.35]]) f.cyl(0.01, 0.01, t - 0.05, 5, x, y, z, ST); f.plate(0.42, t - 0.07, 0.006, -0.72, y, -0.5, WARM, true); for (const x of [-0.86, -0.72, -0.58]) f.plate(0.012, t - 0.06, 0.012, x, y, -0.498, DARK); f.tube([-0.945, t + 0.09, -0.335], [-0.5, t + 0.09, -0.335], 0.005, ST, false, 3); f.tube([-0.945, t + 0.09, -0.335], [-0.945, t + 0.09, -0.68], 0.005, ST, false, 3); for (const [x, z] of [[-0.945, -0.335], [-0.79, -0.335], [-0.64, -0.335], [-0.945, -0.5], [-0.945, -0.68]]) f.cyl(0.005, 0.005, 0.09, 4, x, t, z, ST);
    f.cyl(0.026, 0.03, 0.06, 6, -0.72, t, -0.41, ACC); { const g = at(f, -0.72, t + 0.06, -0.41, -0.5); g.shell('b', 0.024, 0.03, 0.04, 0, 0, 0, 0x2a2a30); g.shell('b', 0.024, 0.022, 0.022, 0, 0.026, 0.012, 0x2a2a30); for (const s of [-1, 1]) g.shell('b', 0.007, 0.012, 0.006, s * 0.008, 0.046, 0.012, 0x2a2a30); g.box(0.006, 0.034, 0.006, 0.0, 0.0, -0.024, 0x2a2a30); }
    for (const [x, c, k] of [[-0.86, 0x5a8a6a, 0], [-0.59, 0xb86a4a, 1]]) { const g = f.sub(x, -0.53, k ? -0.35 : 0.35); folk(K, g, 0, -0.045, 0, c, { y: t, hat: k ? undefined : 'cap', hatColor: 0x8a2f3a, apron: WHITE, R: [0.025, 0.125 + t, 0.06], work: k ? undefined : { s: 1, amp: 0.3, freq: 0.8 } }); for (const s of [-1, 1]) g.tube([s * 0.035, t, 0.075], [s * 0.008, t + 0.17, 0.062], 0.004, C.wood, false, 3); const e = at(g, 0, t + 0.06, 0.062, PI); e.shell('b', 0.08, 0.09, 0.006, 0, 0, 0, WHITE); if (k) for (let j = 0; j < 4; j++) e.plate(0.022, 0.024, 0.002, -0.018 + (j % 2) * 0.03, 0.02 + (j > 1 ? 0.028 : 0), 0.005, GLASSES[j]); else { e.plate(0.022, 0.034, 0.002, 0, 0.016, 0.005, 0x2a2a30); e.plate(0.018, 0.016, 0.002, 0, 0.05, 0.005, 0x2a2a30); } } }
  // le parvis : le seau et la serpillière pris pour une œuvre, et l'homme de ménage qui les cherche partout
  { const g = f.sub(-0.62, 0.4); g.shell('b', 0.1, 0.1, 0.1, 0, 0, 0, WHITE); g.plate(0.034, 0.02, 0.003, 0, 0.04, 0.0505, 0xd8b45a); g.cup(0.03, 0.022, 0.045, 7, 0, 0.1, 0, 0x4a8ad0); g.tube([-0.01, 0.12, 0], [0.045, 0.27, -0.02], 0.005, C.wood, false, 4); g.ball(0.02, -0.006, 0.142, 0.004, 0xe0dccc, false, 1.2, 0.7, 1.2); for (const s of [-1, 1]) { g.cyl(0.006, 0.012, 0.08, 5, s * 0.1, 0, 0.09, C.gold); } g.tube([-0.1, 0.075, 0.09], [0, 0.05, 0.095], 0.005, 0xa8323a, false, 3); g.tube([0, 0.05, 0.095], [0.1, 0.075, 0.09], 0.005, 0xa8323a, false, 3);
    folk(K, g, -0.11, 0.2, PI - 0.4, 0x2a2a30, { hat: 'cap', hatColor: 0x2a2a30, legs: 0x2a2a30, beard: [0x8a5a30, 0.03], R: [0.016, 0.15, 0.045] }); folk(K, g, 0.05, 0.22, PI + 0.2, 0xb04a8a, { skirt: 0x8a3a6a, long: true, L: [-0.05, 0.13, 0.05], R: [0.05, 0.19, 0.04] }); folk(K, g, 0.2, 0.06, -PI / 2 - 0.2, 0x4a7a8a, { L: [-0.012, 0.16, 0.05], R: [0.012, 0.16, 0.05] }); g.shell('b', 0.014, 0.014, 0.026, 0.146, 0.155, 0.05, 0x26262c);
    const w = f.sub(-0.88, 0.2, 0.9); folk(K, w, 0, 0, 0, 0x4a6a9a, { hat: 'cap', hatColor: 0x4a6a9a, legs: 0x4a6a9a, L: [-0.055, 0.19, 0.01], R: [0.03, 0.18, 0.03], look: { amp: 0.8, freq: 0.5 } }); }
  // le gardien s'est endormi : quelqu'un sort en rayures avec un tableau sous le bras ; le duo joue pour lui, un mobile tourne
  { const g = f.sub(0.33, 0.13, 0.1); g.shell('b', 0.05, 0.05, 0.05, 0, 0.022, -0.01, 0x4a3428); folk(K, g, 0, 0, 0, 0x2f3f5a, { sit: true, y: 0.077, hat: 'cap', hatColor: 0x26303f, legs: 0x26303f, L: [-0.012, 0.1, 0.045], R: [0.012, 0.1, 0.045] }); const t = f.sub(0.2, 0.36, 0.5); folk(K, t, 0, 0, 0, 0xf0f0f0, { step: 0.03, legs: 0x2a2a30, hat: 'cap', hatColor: 0x2a2a30, R: [0.05, 0.1, 0.02], L: [-0.02, 0.14, 0.05] }); for (const y of [0.082, 0.106, 0.128]) t.wall(0.034, 0.034, 0.009, 4, 0, y, 0, 0x2a2a30); t.shell('', 0.012, 0.085, 0.11, 0.056, 0.05, 0, C.gold); t.sub(0.063, 0, PI / 2).plate(0.09, 0.065, 0.003, 0, 0.06, 0, 0x5a8ab0); t.sub(0.065, 0, PI / 2).plate(0.022, 0.034, 0.003, 0, 0.07, 0, 0xe8b894); }
  { const g = f.sub(0.44, 0.53, 0.2); folk(K, g, 0, 0, 0, 0x7a3a4a, { hat: 'brim', hatColor: 0x3a2a2a, L: [-0.012, 0.16, 0.06], R: [0.03, 0.09, 0.075], work: { s: 1, amp: 0.25, freq: 1.4, axis: [0, 1, 0] } }); g.ball(0.036, 0, 0.04, 0.06, 0x9a5a2a, false, 1, 1.1, 0.5); g.ball(0.028, 0, 0.09, 0.06, 0x9a5a2a, false, 1, 1.1, 0.5); g.shell('b', 0.01, 0.1, 0.008, 0, 0.11, 0.06, 0x3a2418); const s = f.sub(0.55, 0.56, -0.1); folk(K, s, 0, 0, 0, 0x3a5a4a, { bald: true, L: [-0.008, 0.12, 0.05], R: [0.01, 0.09, 0.056] }); s.tube([0, 0.15, 0.03], [0.004, 0.07, 0.06], 0.006, C.gold, false, 4); s.wall(0.02, 0.007, 0.04, 6, 0.004, 0.066, 0.076, C.gold); f.cup(0.022, 0.018, 0.012, 7, 0.5, 0, 0.66, 0x3a2a2a); }
  { const x = 0.82, z = 0.2, top = f.w(x, 0.42, z), R = 0xd8392e; for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3 + 0.4; f.tube([x + Math.sin(a) * 0.09, 0, z + Math.cos(a) * 0.09], [x, 0.3, z], 0.009, R, false, 4); } f.cyl(0.006, 0.01, 0.13, 4, x, 0.29, z, R); const g = f.on(K.turn(top, [0, 1, 0], 0.35), top); g.box(0.26, 0.006, 0.006, x, 0.42, z, DARK); g.box(0.006, 0.006, 0.2, x + 0.02, 0.4, z, DARK); for (const [a, b, y, c, r] of [[-0.13, 0, 0.37, R, 0.036], [0.13, 0, 0.385, 0x2a6ad0, 0.028], [0.02, 0.1, 0.35, 0xf2c23a, 0.03], [0.02, -0.1, 0.365, 0x2a2a30, 0.025]]) g.add(new THREE.CylinderGeometry(r, r, 0.006, 7).rotateX(PI / 2), x + a, y, z + b, c); }
  // la classe en visite, casquettes jaunes et corde à nœuds, le dernier s'en va de son côté ; la colonne d'affiches, les vélos
  { const g = f.sub(-0.26, 0.56, 0.0); folk(K, g, 0.36, 0, PI / 2 + 0.3, 0x4a8a6a, { skirt: 0x3a6a5a, long: true, step: 0.02, R: [0.03, 0.22, 0.02], L: [-0.03, 0.09, -0.03] }); for (let k = 0; k < 5; k++) { const h = f.sub(-0.26 + 0.27 - k * 0.075, 0.56 + (k % 2) * 0.012, k === 4 ? -PI / 2 - 0.3 : PI / 2, 0.72); folk(K, h, 0, k === 4 ? 0.05 : 0, 0, [0xd84a3e, 0x3a6ad8, 0x8a5ad0, 0x3a9a8a, 0xf2a6c8][k], { hat: 'cap', hatColor: 0xffd24a, step: k === 4 ? 0.035 : 0.022, L: k === 4 ? [-0.05, 0.2, 0.02] : undefined }); } f.tube([-0.2, 0.055, 0.585], [0.09, 0.06, 0.585], 0.0035, 0xe0c890, false, 3); f.sub(0.12, 0.56).box(0.06, 0.04, 0.004, 0.02, 0.215, 0.01, 0xffd24a); }
  { const x = -0.88, z = 0.58; f.cup(0.05, 0.05, 0.24, 9, x, 0, z, 0x2f5a48); for (const [a, c] of [[0.2, 0xe0503a], [1.5, 0xf2c23a], [2.9, 0x3a6ad8], [-1.2, 0xf0ece4]]) f.add(new THREE.CylinderGeometry(0.052, 0.052, 0.13, 3, 1, true, a, 1.05), x, 0.125, z, c, a < 1 ? true : false); f.cup(0.064, 0.06, 0.02, 9, x, 0.24, z, 0x2f5a48); f.cone(0.05, 0.05, 9, x, 0.26, z, 0x3f7a62); for (const [k, c] of [[0, ACC], [1, 0x3a6ad8]]) bicycle(f, 0.6 + k * 0.05, -0.1 - k * 0.07, 0.25, c); }
  // le dos : la grande fresque, sa peintre sur la nacelle ; le drapeau, les mâts de lumière
  { const g = f.sub(0, -0.782, PI), c = (r: number, x: number, y: number, z: number, col: number, n = 9, a = 0, b = PI * 2) => g.add(new THREE.CircleGeometry(r, n, a, b), x, y, z, col); g.plate(0.9, 0.48, 0.004, 0, 0.02, 0, [0x2a6ab0, 0xf0a040, 0x4a3a8a][v]); c(0.17, -0.2, 0.3, 0.004, 0xf2c84b, 11); c(0.21, 0.12, 0.02, 0.005, ACC, 9, 0, PI); c(0.13, 0.33, 0.02, 0.006, 0x4fa860, 7, 0, PI); c(0.025, -0.26, 0.33, 0.006, 0x26262c, 6); c(0.025, -0.14, 0.33, 0.006, 0x26262c, 6); c(0.07, -0.2, 0.28, 0.006, 0xd8392e, 7, PI, PI); for (let k = 0; k < 4; k++) g.add(new THREE.PlaneGeometry(0.03, 0.2), 0.12 + k * 0.08, 0.38, 0.005, hue(HUE + k * 0.12), false, -0.5);
    g.shell('b', 0.14, 0.05, 0.09, 0.26, 0, 0.09, 0xf28a3c); for (const s of [-1, 1]) g.tube([0.26 + s * 0.05, 0.05, 0.09], [0.26 - s * 0.05, 0.2, 0.09], 0.007, ST, false, 4); g.box(0.15, 0.014, 0.09, 0.26, 0.2, 0.09, 0xf28a3c); g.tube([0.19, 0.27, 0.13], [0.33, 0.27, 0.13], 0.005, 0xf28a3c, false, 3); folk(K, g, 0.26, 0.085, PI, 0xf0f0f0, { y: 0.214, long: true, legs: 0x4a6a9a, R: [0.03, 0.42, 0.045], work: { s: 1, amp: 0.35, freq: 0.7 } }); g.cup(0.014, 0.012, 0.024, 6, 0.32, 0.214, 0.1, ACC); }
  f.cyl(0.006, 0.006, 0.3, 4, 0.44, HH + 0.03, -0.12, ST); f.plate(0.13, 0.08, 0.004, 0.508, HH + 0.24, -0.12, TEAM_FLAG); tree(f, 0.82, -0.78, 1.2, 0x6aa04a); for (const x of [-0.92, 0.92]) { f.shell('b', 0.024, 0.2, 0.024, x, 0, 0.9, DARK); f.shell('b', 0.02, 0.14, 0.02, x, 0.2, 0.9, 0xfff0c8, true); }
  if (K.far) far4(K.far(), v, WH, ACC, HUE, PAV);
}
function far4(q: Parts, v: number, WH: number, ACC: number, HUE: number, PAV: number) {
  const f = new Lean(q), W = 0xffdc9a, ST = 0x8a929c; f.box(1.9, 0.004, 0.72, 0, -0.008, 0.59, PAV); mark(f, 0, 0.86, 1.5, 0.16, WHITE); f.box(0.94, 0.55, 0.7, 0, 0, -0.43, WH); f.box(0.52, 0.45, 0.38, -0.17, 0.53, -0.29, WH); f.plate(0.9, 0.25, 0.006, 0, 0.035, -0.076, W, true); f.box(1.04, 0.035, 0.27, 0, 0.29, 0.05, WH); f.plate(1.04, 0.014, 0.004, 0, 0.3, 0.187, ACC, 'neon'); f.box(1.0, 0.022, 0.32, 0, 0, 0.08, dk(WH, 0.86)); for (const x of [-0.49, 0.49]) f.box(0.02, 0.27, 0.02, x, 0.02, 0.165, ST);
  for (let k = 0; k < 13; k++) { const x = (k - 6) * 0.078, c = hue(HUE + k * 0.066), t = pencilTop(k); f.wall(0.037, 0.037, t - 0.325, 6, x, 0.325, 0.06, c, 'neon'); f.wall(0.014, 0.037, 0.075, 6, x, t, 0.06, 0xecc898); if (k < 12) f.cone(0.014, 0.045, 4, x, t + 0.075, 0.06, c, 'neon'); }
  f.add(new THREE.CylinderGeometry(0.083, 0.083, 0.3, 7).rotateZ(PI / 2), 0.25, 0.61, -0.42, ACC); f.add(new THREE.BoxGeometry(0.62, 0.02, 0.14), 0.64, 0.31, -0.42, ACC, false, -1.12); f.cyl(0.13, 0.13, 0.008, 7, 0.82, 0, -0.42, ACC); f.box(0.46, 0.03, 0.72, -0.72, 0, -0.33, 0xc89a68); f.box(0.47, 0.022, 0.36, -0.72, 0.288, -0.51, WH); f.plate(0.42, 0.24, 0.006, -0.72, 0.03, -0.5, W, true); for (const x of [-0.94, -0.72]) f.box(0.02, 0.27, 0.02, x, 0.02, -0.35, ST);
  for (const [x, z, y, c] of [[-0.86, -0.56, 0.31, 0x5a8a6a], [-0.59, -0.56, 0.31, 0xb86a4a], [-0.73, 0.6, 0, 0x2a2a30], [-0.57, 0.62, 0, 0xb04a8a], [-0.42, 0.46, 0, 0x4a7a8a], [0.2, 0.36, 0, 0xf0f0f0], [0.44, 0.53, 0, 0x7a3a4a], [0.55, 0.56, 0, 0x3a5a4a], [0.63, 0.42, 0, ACC]]) blob(f, x, z, y + 0.06, c); f.box(0.1, 0.12, 0.1, -0.62, 0, 0.4, WHITE); f.box(0.05, 0.05, 0.05, -0.62, 0.12, 0.4, 0x4a8ad0); for (const s of [-1, 1]) f.tube([0.82 + s * 0.09, 0, 0.2], [0.82, 0.4, 0.2], 0.01, 0xd8392e, false, 3); f.sub(0, -0.782, PI).plate(0.9, 0.48, 0.004, 0, 0.02, 0, [0x2a6ab0, 0xf0a040, 0x4a3a8a][v]); { const g = f.sub(0, -0.782, PI); g.add(new THREE.CircleGeometry(0.17, 8), -0.2, 0.3, 0.006, 0xf2c84b); g.add(new THREE.CircleGeometry(0.21, 7, 0, PI), 0.12, 0.02, 0.006, ACC); } f.box(0.03, 0.2, 0.03, 0.82, 0, -0.78, C.darkwood); f.ball(0.14, 0.82, 0.28, -0.78, 0x6aa04a);
}

// ---------- Âge futuriste : le dôme des arts ----------

/** Point de la conque : `u` le long de la côte (0 à la charnière, 1 au bord), `a` l'angle depuis le haut, `b` le bombé du pli (0 dans le creux, 1 sur la côte) */
function shellAt(u: number, a: number, b: number): V3 {
  const R = 0.935 + 0.065 * b, x = 0.94 * Math.sin(a) * R, y = 0.16 + 2.0 * Math.cos(a) * R;
  return [x * u, 0.1 + (y - 0.1) * u, -0.16 - 0.56 * Math.sin(u * PI * 0.83) - 0.075 * b * Math.min(1, u * 1.6)];
}
const FAN = 1.46;
/** La conque géante : `n` côtes en éventail de `q` pans, nacre dedans, blanche dehors, un filet de lumière dans chaque pli et tout le bord */
function conch(f: Lean, n: number, q: number, rows: number, inner: number[], outer: number, neon: number, light: boolean) {
  const cols = n * q, at2 = (i: number, j: number, out = 0): V3 => { const w = shellAt(0.06 + 0.94 * (j / rows), -FAN + (2 * FAN * i) / cols, Math.sin(((i % q) / q) * PI)); return f.w(w[0], w[1], w[2] - out); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const c = inner[Math.round((j / (rows - 1)) * (inner.length - 1))], T = 0.03;
    quad(f.p, at2(i, j), at2(i + 1, j), at2(i + 1, j + 1), at2(i, j + 1), dk(c, i % 2 ? 1 : 0.97)); quad(f.p, at2(i + 1, j, T), at2(i, j, T), at2(i, j + 1, T), at2(i + 1, j + 1, T), dk(outer, 0.9 + (j / rows) * 0.1 - (Math.floor(i / q) % 2) * 0.05));
  }
  if (!light) return;
  for (let i = q; i < cols; i += q) for (let j = 1; j < rows; j++) { const a = at2(i, j), b = at2(i, j + 1), w = 0.008; quad(f.p, [a[0] - w, a[1], a[2] + 0.01], [a[0] + w, a[1], a[2] + 0.01], [b[0] + w, b[1], b[2] + 0.01], [b[0] - w, b[1], b[2] + 0.01], neon, 'neon'); }
  for (let i = 0; i < cols; i++) { const a = at2(i, rows, 0.015), b = at2(i + 1, rows, 0.015); f.tube([a[0], a[1] - f.base, a[2]], [b[0], b[1] - f.base, b[2]], 0.02, neon, 'neon', 4); }
}
/** Petit robot rond : la coque, la tête à écran, les yeux de lumière, deux bras où l'on veut */
export function bot(f: Lean, x: number, y: number, z: number, ry: number, c: number, eye: number, o: { L?: V3; R?: V3; sit?: boolean } = {}) {
  const g = at(f, x, y, z, ry); g.ball(0.034, 0, o.sit ? 0.036 : 0.06, 0, c, false, 1, 1.1, 0.9); g.shell('b', 0.05, 0.04, 0.036, 0, o.sit ? 0.08 : 0.105, 0, c); g.plate(0.04, 0.026, 0.003, 0, o.sit ? 0.087 : 0.112, 0.0185, 0x22262e); for (const s of [-1, 1]) { g.plate(0.009, 0.009, 0.003, s * 0.01, o.sit ? 0.096 : 0.121, 0.021, eye, 'neon'); const h = (s < 0 ? o.L : o.R) ?? [s * 0.05, 0.03, 0.01]; g.tube([s * 0.03, o.sit ? 0.055 : 0.08, 0], h, 0.007, dk(c, 0.7), false, 4); }
  if (!o.sit) g.wall(0.022, 0.012, 0.022, 6, 0, 0.012, 0, eye, 'neon');
  return g;
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0x4fe0ff, 0xff7ad0, 0x8affc0][v], NE2 = [0xff7ad0, 0xffd24a, 0xa88aff][v], IN = [[0xf08aae, 0xf4a4bc, 0xf8bfcb, 0xfbd6d8, 0xfde8e2, 0xfff4ee], [0x8aa0ea, 0xa2b4f0, 0xbccaf5, 0xd4def9, 0xe8eefc, 0xf6f9ff], [0xf0a868, 0xf4bb84, 0xf8cda2, 0xfbdec0, 0xfdecda, 0xfff7ee]][v], OUT = 0xf0eef2, PAV = 0xd4d9e2, DK = 0x4a5264;
  f.box(1.9, 0.004, 1.88, 0, -0.008, 0, 0xc4cad6); f.box(0.5, 0.005, 0.76, 0, -0.007, 0.57, PAV); for (const s of [-1, 1]) mark(f, s * 0.245, 0.57, 0.014, 0.76, NEON, 0.0, 0, 'neon');
  conch(f, 8, 4, 6, IN, OUT, NEON, true);
  // la perle qui flotte dans la conque, son anneau et ses lucioles
  const pc = f.w(0, 1.24, 0.0); f.ball(0.19, 0, 1.24, 0, 0xfff2f6, 'neon', 1, 1, 1, 1); { const g = f.on(K.turn(pc, [0.25, 1, 0.1], 0.3), pc); g.add(new THREE.TorusGeometry(0.29, 0.008, 4, 20).rotateX(PI / 2), 0, 1.24, 0, C.gold); for (let k = 0; k < 4; k++) { const a = (k * PI) / 2; g.box(0.03, 0.03, 0.03, Math.sin(a) * 0.29, 1.225, Math.cos(a) * 0.29, k % 2 ? NEON : NE2, 'neon', 0, a); } }
  // la scène : la diva et sa voix qu'on voit monter, le pianiste, le chef d'orchestre à quatre bras
  f.cup(0.5, 0.53, 0.05, 16, 0, 0, -0.1, WHITE); f.wall(0.504, 0.504, 0.012, 16, 0, 0.032, -0.1, NEON, 'neon'); f.cup(0.36, 0.38, 0.04, 14, 0, 0.05, -0.14, dk(IN[1], 1)); f.wall(0.364, 0.364, 0.01, 14, 0, 0.074, -0.14, NE2, 'neon'); f.shell('b', 0.3, 0.026, 0.08, 0, 0, 0.43, WHITE);
  const y = 0.09; { const g = folk(K, f, 0, -0.08, 0, 0xc22a4a, { y, long: true, hair: 0x2a2a30, L: [-0.085, 0.15 + y, 0.03], R: [0.085, 0.17 + y, 0.03] }); g.wall(0.026, 0.07, 0.09, 9, 0, y, 0, 0xc22a4a); g.shell('b', 0.012, 0.008, 0.004, 0, y + 0.148, 0.017, 0x5a1a24); g.ball(0.016, 0, y + 0.186, -0.01, 0x2a2a30); for (const [r, h] of [[0.05, 0.36], [0.085, 0.53], [0.13, 0.72]]) g.add(new THREE.TorusGeometry(r, 0.006, 3, 11).rotateX(PI / 2), 0, y + h - 0.02, 0.02 + (h - 0.3) * 0.1, NE2, 'neon'); }
  { const g = f.sub(0.22, -0.14, -0.7); g.add(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 9).scale(1, 1, 1.2), 0, y + 0.085, 0.06, WHITE); for (const s of [-1, 1]) g.cyl(0.006, 0.006, 0.075, 4, s * 0.05, y, 0.05, DK); g.cyl(0.006, 0.006, 0.075, 4, 0, y, 0.12, DK); g.box(0.12, 0.014, 0.03, 0, y + 0.082, -0.036, NEON, 'neon'); g.add(new THREE.BoxGeometry(0.12, 0.004, 0.13), -0.04, y + 0.15, 0.06, WHITE, false, 0.7); folk(K, g, 0, -0.1, 0, 0x2a2e3a, { sit: true, y: y + 0.05, legs: 0x2a2e3a, L: [-0.03, 0.105 + y, 0.06], R: [0.03, 0.105 + y, 0.06], work: { s: 1, amp: 0.2, freq: 2 } }); g.cyl(0.03, 0.02, 0.04, 6, 0, y, -0.1, DK); }
  { const g = f.sub(-0.24, 0.02, 1.9); bot(g, 0, y, 0, 0, OUT, NEON, { L: [-0.075, 0.13, 0.03], R: [0.075, 0.13, 0.03] }); for (const s of [-1, 1]) { g.tube([s * 0.03, y + 0.06, 0], [s * 0.07, y + 0.05, 0.05], 0.007, dk(OUT, 0.7), false, 4); g.tube([s * 0.075, y + 0.13, 0.03], [s * 0.1, y + 0.19, 0.05], 0.003, NE2, 'neon', 3); g.tube([s * 0.07, y + 0.05, 0.05], [s * 0.09, y + 0.09, 0.09], 0.003, NE2, 'neon', 3); } }
  folk(K, f, -0.2, -0.24, 0.5, 0x2a2e3a, { y, hair: 0xd8b060, L: [-0.05, 0.135 + y, 0.045], R: [0.03, 0.14 + y, 0.05], work: { s: 1, amp: 0.3, freq: 1.5, axis: [0, 1, 0] } }); { const g = f.sub(-0.2, -0.24, 0.5); g.ball(0.022, -0.04, y + 0.137, 0.035, 0x9a5a2a, false, 1.3, 0.5, 0.8); g.tube([-0.05, y + 0.14, 0.04], [-0.065, y + 0.14, 0.085], 0.004, 0x3a2418, false, 3); }
  // les deux miroirs d'eau et leurs coussins volants : la critique est en larmes, elle a mis dix
  for (const s of [-1, 1]) { const x = s * 0.6, z = 0.46; f.shell('b', 0.66, 0.022, 0.4, x, 0, z, WHITE); p.water(rectWater(0.61, 0.35), f.X(x, z), f.base + 0.024, f.Z(x, z), waterTint(0x3a9ac8, 0.03)); f.plate(0.66, 0.008, 0.004, x, 0.008, z + 0.2, NEON, 'neon'); }
  const seat = (x: number, z: number, c: number, h = 0.1) => { f.ball(0.056, x, h, z, c, false, 1, 0.36, 1); f.wall(0.02, 0.034, 0.012, 7, x, h - 0.034, z, NEON, 'neon'); };
  seat(-0.42, 0.4, 0x8a5ad0); { const g = bot(f, -0.42, 0.115, 0.4, PI - 0.5, 0xffd24a, 0x4fc0ff, { sit: true, L: [-0.05, 0.03, 0.03], R: [0.05, 0.14, 0.0] }); g.box(0.005, 0.1, 0.005, 0.05, 0.12, 0, DK); g.box(0.09, 0.06, 0.008, 0.05, 0.21, 0, WHITE); g.plate(0.008, 0.036, 0.003, 0.024, 0.222, 0.005, NE2, 'neon'); g.add(new THREE.RingGeometry(0.01, 0.018, 8), 0.062, 0.24, 0.008, NE2, 'neon'); const b = g.sub(0.05, 0, PI); b.plate(0.008, 0.036, 0.003, -0.026, 0.222, 0.005, NE2, 'neon'); b.add(new THREE.RingGeometry(0.01, 0.018, 8), 0.012, 0.24, 0.008, NE2, 'neon'); for (const s of [-1, 1]) g.tube([s * 0.012, 0.09, 0.022], [s * 0.022, 0.0, 0.05], 0.004, 0x6ac8f0, false, 3); }
  seat(-0.66, 0.5, 0xe0607a); folk(K, f, -0.66, 0.5, PI - 0.7, 0x3a8a8a, { sit: true, y: 0.115, L: [-0.012, 0.2, 0.05], R: [0.012, 0.2, 0.05], hair: 0x8a5a30 }); seat(0.44, 0.42, 0x3a9a8a); folk(K, f, 0.44, 0.42, PI + 0.5, 0xe8a03c, { sit: true, y: 0.115, skirt: 0xe8a03c, long: true, L: [-0.05, 0.21, 0.03], R: [0.05, 0.21, 0.03] });
  // les ateliers volants : le peintre au ruban de lumière, le sculpteur et son robot qui prend la pose, l'écrivain à la plume
  const terr = (x: number, h: number, z: number, r = 0.15) => { f.cyl(r, r * 0.7, 0.03, 9, x, h - 0.03, z, WHITE); f.wall(r + 0.004, r + 0.004, 0.009, 9, x, h - 0.014, z, NEON, 'neon'); f.wall(0.045, 0.006, 0.07, 6, x, h - 0.1, z, NE2, 'neon'); return at(f, x, h, z); };
  { const g = terr(-0.78, 0.86, 0.12); folk(K, g, -0.02, -0.03, 0.5, 0x4a6ad0, { hat: 'cap', hatColor: 0xc22a4a, R: [0.045, 0.19, 0.04], work: { s: 1, amp: 0.4, freq: 0.7 } }); const P: V3[] = [[0.04, 0.2, 0.03], [0.12, 0.26, 0.05], [0.18, 0.2, 0.02], [0.13, 0.13, -0.02], [0.09, 0.2, -0.04], [0.16, 0.32, -0.02], [0.28, 0.34, 0.02], [0.36, 0.28, 0.04]]; for (let k = 0; k < 7; k++) g.tube(P[k], P[k + 1], 0.011, [NE2, NEON, 0xffd24a, 0x8affc0][k % 4], 'neon', 4); for (const [x, c] of [[-0.09, 0xf2c23a], [-0.065, 0xe05a4a]]) g.cup(0.014, 0.012, 0.024, 6, x, 0, 0.07, c); }
  { const g = terr(0.78, 1.06, 0.02); g.shell('b', 0.05, 0.045, 0.05, -0.06, 0, 0.0, 0xb8c0cc); bot(g, -0.06, 0.045, 0, 0.2, 0xb8c0cc, NEON, { sit: true, L: [-0.03, 0.02, 0.05], R: [0.012, 0.085, 0.035] }); const w = at(g, 0.075, 0, 0.055, -1.9); g.shell('b', 0.05, 0.045, 0.05, 0.05, 0, -0.06, dk(WHITE, 0.92)); g.shell('b', 0.045, 0.05, 0.04, 0.05, 0.045, -0.06, WHITE); g.shell('b', 0.04, 0.034, 0.034, 0.05, 0.097, -0.054, WHITE); folk(K, w, 0, 0, 0, 0x8a6a4a, { apron: 0xe8e0d0, beard: [0xd8d4cc, 0.035], hair: 0xd8d4cc, R: [0.03, 0.14, 0.05], work: { s: 1, amp: 0.4, freq: 1.6, tool: (k, h) => k.box(0.006, 0.006, 0.04, h[0], h[1], h[2] + 0.02, NEON, 'neon') } }); }
  { const g = terr(0.8, 0.48, 0.34, 0.14); g.shell('b', 0.09, 0.05, 0.05, 0, 0, -0.01, 0xe0a060); g.plate(0.05, 0.004, 0.034, 0, 0.05, -0.008, WHITE); folk(K, g, 0, -0.06, 0, 0x6a4a8a, { sit: true, y: 0.045, hair: 0xe0dcd4, long: true, L: [-0.03, 0.06, 0.05], R: [0.03, 0.12, 0.05] }); g.tube([0.024, 0.055, -0.002], [0.05, 0.13, -0.03], 0.004, C.gold, false, 3); g.add(new THREE.ConeGeometry(0.03, 0.19, 4).scale(1, 1, 0.25), 0.082, 0.21, -0.055, 0xf28ac0, false, -0.32); for (const [x, z, r] of [[-0.09, 0.06, 0.3], [0.08, 0.07, 0.9]]) g.add(new THREE.PlaneGeometry(0.034, 0.044).rotateX(-PI / 2), x, 0.003, z, WHITE, false, 0, 0, r); }
  // le chat pêche un poisson qui n'existe pas
  { const g = terr(-0.8, 0.42, 0.36, 0.11), c = at(g, 0.02, 0, 0.04, 0.3); c.shell('b', 0.028, 0.034, 0.046, 0, 0, 0, 0xe08a3a); c.shell('b', 0.028, 0.026, 0.026, 0, 0.032, 0.016, 0xe08a3a); for (const s of [-1, 1]) c.shell('b', 0.008, 0.013, 0.007, s * 0.009, 0.057, 0.016, 0xe08a3a); c.shell('b', 0.008, 0.044, 0.008, 0, 0, -0.026, 0xc87a2e); g.tube([0.03, 0.03, 0.07], [0.09, 0.13, 0.17], 0.004, C.wood, false, 3); g.tube([0.09, 0.13, 0.17], [0.09, -0.16, 0.17], 0.002, WHITE, false, 3); g.ball(0.03, 0.09, -0.2, 0.17, NEON, 'neon', 1.5, 0.8, 0.5); g.add(new THREE.ConeGeometry(0.024, 0.034, 4).rotateZ(-PI / 2), 0.045, -0.2, 0.17, NEON, 'neon'); }
  // le ballet qui marche sur l'eau ; le musée : le seau et la serpillière du siècle dernier, sous cloche, et le tableau du chat
  for (const [x, z, ry, c, ph] of [[0.62, 0.5, -0.4, NE2, 0], [0.8, 0.4, 0.5, NEON, 1.1]]) { dancer(K, f, x, z, ry, WHITE, 0.03, ph, { tutu: c, legs: 0xf2e4e4 }); for (const r of [0.05, 0.085]) f.add(new THREE.RingGeometry(r - 0.005, r, 12).rotateX(-PI / 2), x, 0.028, z, WHITE); }
  { const g = f.sub(-0.74, -0.2, 0.75); g.cup(0.075, 0.085, 0.1, 8, 0, 0, 0, WHITE); g.wall(0.077, 0.077, 0.008, 8, 0, 0.088, 0, C.gold); g.cup(0.028, 0.02, 0.042, 7, 0, 0.1, 0, 0x4a8ad0); g.tube([-0.01, 0.12, 0], [0.04, 0.25, -0.02], 0.005, C.wood, false, 4); g.ball(0.019, -0.006, 0.14, 0.004, 0xe0dccc, false, 1.2, 0.7, 1.2); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3; g.tube([Math.sin(a) * 0.068, 0.1, Math.cos(a) * 0.068], [Math.sin(a) * 0.05, 0.25, Math.cos(a) * 0.05], 0.003, NEON, 'neon', 3); g.tube([Math.sin(a) * 0.05, 0.25, Math.cos(a) * 0.05], [0, 0.29, 0], 0.003, NEON, 'neon', 3); } g.plate(0.05, 0.022, 0.004, 0, 0.04, 0.08, C.gold); folk(K, g, -0.07, 0.19, PI - 0.3, 0x7a4ab0, { skirt: 0x5a3a8a, long: true, L: [-0.012, 0.16, 0.05], R: [0.012, 0.16, 0.05] }); folk(K, g, 0.09, 0.19, PI + 0.3, 0x3a7a6a, { bald: true, beard: [0xe0dcd4, 0.035], R: [0.04, 0.2, 0.05] }); }
  { const g = f.sub(0.74, -0.36, -0.55); for (const [x, y, k] of [[-0.13, 0.13, 0], [0.04, 0.17, 1]]) { g.box(0.12, 0.13, 0.012, x, y, 0, C.gold); g.plate(0.1, 0.11, 0.004, x, y + 0.01, 0.008, k ? 0x3a4a8a : WHITE); g.plate(0.08, 0.006, 0.006, x, y - 0.03, 0, NEON, 'neon'); if (k) g.add(new THREE.CircleGeometry(0.03, 7), x, y + 0.075, 0.0115, 0xffe08a); else for (let j = 0; j < 4; j++) g.plate(0.026, 0.028, 0.002, x - 0.02 + (j % 2) * 0.036, y + 0.03 + (j > 1 ? 0.034 : 0), 0.0105, GLASSES[j]); } bot(g, -0.04, 0, 0.17, PI + 0.5, 0xf0eef2, NEON, { R: [0.07, 0.13, 0.05] }); folk(K, g.sub(-0.17, 0.17, PI, 0.74), 0, 0, 0, 0xe0503a, { hair: 0x2a2a2e, R: [0.02, 0.18, 0.09], legs: 0x3a4a6a }); folk(K, g, 0.09, 0.2, PI + 0.2, 0x4a6a9a, { skirt: 0x3a5a8a, long: true }); }
  // le dos : la conque couverte de jardins, la porte des artistes, le contrebassiste en retard et son admiratrice
  for (const [i, n] of [[1, 5], [2, 7], [3, 4], [5, 6], [6, 8], [7, 4]]) for (let k = 0; k < n; k++) { const w = shellAt(0.3 + k * 0.085 + H(i, k) * 0.03, -FAN + (2 * FAN * i) / 8, 0), r = 0.062 * (1 - k * 0.075); if (k) { const o = shellAt(0.3 + (k - 1) * 0.085, -FAN + (2 * FAN * i) / 8, 0); f.tube([o[0], o[1], o[2] - 0.05], [w[0], w[1], w[2] - 0.05], 0.008, 0x4a6a34, false, 3); } f.ball(r, w[0] + (H(k, i) - 0.5) * 0.05, w[1], w[2] - 0.09, dk(LEAF, 0.85 + H(k, i + 9) * 0.35), false, 1, 1.15, 0.6); if (k % 3 === 1) f.shell('f', 0.022, 0.022, 0.02, w[0] + 0.03, w[1], w[2] - 0.13, [0xf28ac0, 0xffd24a, 0xffffff][(i + k) % 3], false, 0.6); }
  f.shell('b', 0.4, 0.22, 0.2, 0, 0, -0.78, OUT); f.box(0.44, 0.018, 0.24, 0, 0.22, -0.79, DK); { const g = f.sub(0, -0.88, PI); g.plate(0.1, 0.16, 0.006, 0, 0, 0.002, 0xffdca0, true); g.plate(0.14, 0.012, 0.01, 0, 0.175, 0.002, NE2, 'neon'); g.plate(0.012, 0.17, 0.01, -0.06, 0, 0.002, DK); g.plate(0.012, 0.17, 0.01, 0.06, 0, 0.002, DK); g.add(new THREE.CircleGeometry(0.022, 8), 0.13, 0.13, 0.005, C.gold); }
  { const g = f.sub(0.44, -0.9, -PI / 2); folk(K, g, 0, 0, 0, 0x2a2e3a, { step: 0.04, hair: 0x8a5a30, L: [-0.03, 0.15, 0.06], R: [0.03, 0.1, -0.03] }); g.ball(0.04, 0.0, 0.1, -0.05, 0x7a3a24, false, 1, 1.35, 0.5); g.ball(0.028, 0.0, 0.16, -0.05, 0x7a3a24, false, 1, 1.35, 0.5); g.box(0.012, 0.09, 0.01, 0, 0.18, -0.05, 0x3a2418); folk(K, f, -0.3, -0.92, PI + 0.6, 0xe0607a, { skirt: 0xb8486a, long: true, R: [0.03, 0.12, 0.06], L: [-0.03, 0.12, 0.06] }); f.ball(0.026, -0.335, 0.13, -0.955 + 0.0, 0xffd24a); }
  f.cyl(0.007, 0.007, 0.62, 4, -0.88, 0, -0.3, DK); f.plate(0.14, 0.09, 0.004, -0.808, 0.52, -0.3, TEAM_FLAG); for (const s of [-1, 1]) for (const z of [0.72, 0.92]) { f.shell('b', 0.03, 0.06, 0.03, s * 0.9, 0, z, WHITE); f.ball(0.022, s * 0.9, 0.085, z, NEON, 'neon'); }
  if (K.far) far5(K.far(), IN, OUT, NEON, NE2);
}
function far5(q: Parts, IN: number[], OUT: number, NEON: number, NE2: number) {
  const f = new Lean(q); f.box(1.9, 0.004, 1.88, 0, -0.008, 0, 0xc4cad6); conch(f, 8, 2, 3, IN, OUT, NEON, false); for (let i = 0; i < 16; i++) { const P = (k: number) => f.w(...shellAt(1, -FAN + (2 * FAN * k) / 16, k % 2)), a = P(i), b = P(i + 1); quad(q, [a[0], a[1], a[2] + 0.02], [b[0], b[1], b[2] + 0.02], [b[0] * 0.975, b[1] * 0.975, b[2] + 0.02], [a[0] * 0.975, a[1] * 0.975, a[2] + 0.02], NEON, 'neon', true); }
  f.ball(0.19, 0, 1.24, 0, 0xfff2f6, 'neon', 1, 1, 1, 1); f.cup(0.5, 0.53, 0.05, 10, 0, 0, -0.1, WHITE); f.wall(0.504, 0.504, 0.014, 10, 0, 0.032, -0.1, NEON, 'neon'); f.cup(0.36, 0.38, 0.04, 9, 0, 0.05, -0.14, IN[1]); f.box(0.06, 0.13, 0.06, 0, 0.09, -0.08, 0xc22a4a); f.box(0.16, 0.05, 0.14, 0.2, 0.15, -0.1, WHITE); blob(f, -0.24, 0.02, 0.14, OUT); blob(f, -0.2, -0.24, 0.14, 0x2a2e3a);
  for (const s of [-1, 1]) { f.box(0.66, 0.022, 0.4, s * 0.6, 0, 0.46, WHITE); mark(f, s * 0.6, 0.46, 0.61, 0.35, 0x3a9ac8, 0.025); mark(f, s * 0.245, 0.57, 0.014, 0.76, NEON, 0.0, 0, 'neon'); }
  for (const [x, h, z, r, c] of [[-0.78, 0.86, 0.12, 0.15, 0x4a6ad0], [0.78, 1.06, 0.02, 0.15, 0x8a6a4a], [0.8, 0.48, 0.34, 0.14, 0x6a4a8a], [-0.8, 0.42, 0.36, 0.11, 0xe08a3a]]) { f.cyl(r, r * 0.7, 0.03, 7, x, h - 0.03, z, WHITE); f.wall(r + 0.004, r + 0.004, 0.012, 7, x, h - 0.016, z, NEON, 'neon'); f.wall(0.045, 0.006, 0.07, 4, x, h - 0.1, z, NE2, 'neon'); blob(f, x, z, h + 0.05, c); } for (const [x, z, c] of [[-0.42, 0.4, 0xffd24a], [-0.66, 0.5, 0x3a8a8a], [0.44, 0.42, 0xe8a03c], [0.62, 0.5, WHITE], [0.8, 0.4, WHITE], [-0.66, -0.05, 0x7a4ab0], [0.68, -0.2, 0xe0503a]]) blob(f, x, z, 0.1, c); f.cup(0.075, 0.085, 0.1, 6, -0.74, 0, -0.2, WHITE); f.box(0.05, 0.05, 0.05, -0.74, 0.1, -0.2, 0x4a8ad0); { const g = f.sub(0.74, -0.36, -0.55); g.box(0.12, 0.13, 0.012, -0.13, 0.13, 0, C.gold); g.box(0.12, 0.13, 0.012, 0.04, 0.17, 0, C.gold); }
  f.tube([-0.74, 1.06, 0.14], [-0.6, 1.1, 0.12], 0.012, NE2, 'neon', 3); f.tube([-0.6, 1.1, 0.12], [-0.42, 1.18, 0.16], 0.012, NEON, 'neon', 3); f.box(0.4, 0.23, 0.2, 0, 0, -0.78, OUT); f.sub(0, -0.88, PI).plate(0.1, 0.16, 0.006, 0, 0, 0.002, 0xffdca0, true); for (const [x, y, z, r] of [[-0.35, 0.4, -0.78, 0.12], [0.3, 0.42, -0.79, 0.14], [0.52, 0.2, -0.7, 0.1]]) f.ball(r, x, y, z, LEAF, false, 1.1, 0.8, 0.6);
}

/** Le temple façon maquette, aux âges 1 à 5 */
export function templeModel(p: Parts, age: number, K: ModelKit, v: number) {
  [age1, age2, age3, age4, age5][Math.min(4, Math.max(0, age - 1))](p, K, v % 3);
}
