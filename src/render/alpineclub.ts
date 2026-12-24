import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, IRON, ROPE, H, dk, beam, tiledRoof, lantern, sitter, parasol, blob, neonWord } from './maquette';
import { folk } from './barber';
import { lampPost, specks } from './police';
import { flames, pebble, sign, up } from './fire';
import { backWin, ground, tilted, tufts } from './stable';
import { rectWater, fallWater } from './buildingWater';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le club alpin (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 3, 24 déc. 2026), âges 3 à 5, de -1 à 1,
 * façade vers +z. Les skieurs, la cordée de la paroi et les câbles du télésiège, autour du bâtiment, sont dans `alpine.ts` :
 * le milieu du bord avant reste libre pour eux, et le moyeu de la gare du bas est à `ALPINE_LIFT` (models.ts).
 * - Âge industriel, le club alpin : le chalet à balcon fleuri (gardé de l'ancien modèle), l'aiguille d'entraînement où le
 *   guide hisse une dame et un monsieur pendu au bout de la corde, le chamois arrivé en haut avant tout le monde, le
 *   photographe sous son drap noir, le porteur qui monte un fauteuil et un gramophone, la fondue.
 * - Époque moderne, la station de montagne : le grand chalet en A et sa verrière, le caquelon géant dont la fourchette tourne,
 *   la gare du bas du télésiège, le canon qui fait la neige du jardin des petits, le moniteur suivi de ses canetons, celui qui
 *   a plongé dans le tas de neige, les skis sur l'épaule qui décoiffent toute la file, la dameuse.
 * - Âge futuriste, la station d'altitude : la capsule sur son mât, la piste qui en descend et passe dans un looping, les
 *   skieurs qui y tournent la tête en bas, les bulles où l'on dort accroché au mât, le jury de yétis.
 */
const WHITE = 0xf4f2ee, SNOW = 0xf6f9fc, LIT = 0xffe2a0, ROCK = 0x9a948a, STEEL = 0xb8bec6, CHEESE = 0xf6c945;
const HUB: V3 = [0.55, 0.348, 0.45];

/**
 * Aiguille de roche : des anneaux irréguliers [y, x, z, rayon] reliés par des facettes, `cols` : la couleur de chaque bande.
 * Rend le point de la face à la hauteur `y`, dans la direction `a` (0 : vers +z)
 */
function spire(f: Lean, rings: [number, number, number, number][], seg: number, seed: number, cols: number[]): (y: number, a: number) => V3 {
  const P = (k: number, j: number): V3 => {
    const J = ((j % seg) + seg) % seg, [y, x, z, r] = rings[k], a = ((j + (k % 2) * 0.5) / seg) * PI * 2, q = r * (0.76 + H((k >> 1) * seg + J, seed) * 0.34 + H(k * seg + J, seed + 2) * 0.12);
    return [x + Math.sin(a) * q, k && k < rings.length - 1 ? y + (H(k * seg + J, seed + 1) - 0.5) * 0.06 : y, z + Math.cos(a) * q];
  };
  for (let k = 0; k < rings.length - 1; k++) {
    const pos: number[] = [];
    for (let j = 0; j < seg; j++) { const a = P(k, j), b = P(k, j + 1), c = P(k + 1, j), d = P(k + 1, j + 1); if (k % 2) pos.push(...a, ...d, ...c, ...a, ...b, ...d); else pos.push(...a, ...b, ...c, ...b, ...d, ...c); }
    if (k === rings.length - 2) for (let j = 0; j < seg; j++) pos.push(...P(k + 1, j), ...P(k + 1, j + 1), rings[k + 1][1], rings[k + 1][0] + 0.02, rings[k + 1][2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    f.add(g, 0, 0, 0, cols[k]);
  }
  return (y, a) => {
    let k = 0; while (k < rings.length - 2 && rings[k + 1][0] < y) k++;
    const at = (n: number): V3 => { const j = (a / (PI * 2)) * seg - (n % 2) * 0.5, i = Math.floor(j), u = P(n, i), w = P(n, i + 1), t = j - i; return [u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t, u[2] + (w[2] - u[2]) * t]; };
    const u = at(k), w = at(k + 1), t = (y - u[1]) / Math.max(1e-4, w[1] - u[1]);
    return [u[0] + (w[0] - u[0]) * t, y, u[2] + (w[2] - u[2]) * t];
  };
}
/** Poteau des sentiers : trois flèches jaunes à bout rouge */
function waymark(f: Lean, x: number, z: number, h: number, post: number) {
  f.cyl(0.009, 0.012, h, 5, x, 0, z, post);
  [[h - 0.05, 0.3], [h - 0.11, -0.7], [h - 0.17, 2.5]].forEach(([y, r]) => { const g = f.sub(x, z, r); g.box(0.15, 0.04, 0.008, 0.07, y, 0, 0xf2c23a); g.box(0.022, 0.04, 0.01, 0.146, y, 0, 0xd84a3e); });
}
/** Edelweiss et gentianes, semés un à un */
function blooms(f: Lean, pts: [number, number][]) {
  pts.forEach(([x, z], k) => { const c = k % 3 ? 0xf6f4ea : 0x3a56c8; for (let i = 0; i < 2 + (k % 2); i++) { const u = x + (H(k, 41 + i) - 0.5) * 0.09, w = z + (H(k, 51 + i) - 0.5) * 0.07; f.add(new THREE.ConeGeometry(0.013, 0.024, 4), u, 0.012, w, c); } });
}
/** Sapin : trois cônes sur un tronc ; `s` : la taille */
function fir(f: Lean, x: number, z: number, s: number, c = 0x3f6e4a) {
  f.cyl(0.012 * s, 0.018 * s, 0.09 * s, 5, x, 0, z, C.darkwood);
  for (const [y, r, h] of [[0.06, 0.115, 0.16], [0.15, 0.088, 0.14], [0.235, 0.058, 0.14]]) f.cone(r * s, h * s, 6, x, y * s, z, dk(c, 0.9 + y));
}

export function alpineModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}

/* ------------------------------------------- Âge industriel : le club alpin ------------------------------------------- */
// des vires tous les deux ou trois dixièmes : la paroi se casse, la neige y tient
const CRAG: [number, number, number, number][] = [[0, 0.56, -0.54, 0.38], [0.31, 0.55, -0.55, 0.335], [0.37, 0.6, -0.58, 0.265], [0.67, 0.61, -0.6, 0.225], [0.73, 0.53, -0.61, 0.15], [0.98, 0.56, -0.63, 0.115], [1.17, 0.5, -0.64, 0.035]];
const CRAGC = [dk(ROCK, 0.94), SNOW, dk(ROCK, 1.02), SNOW, dk(ROCK, 1.08), SNOW];

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WOOD = [0xa0704a, 0x8a5c3a, 0xb0824e][v], SHUT = [0x3f7a5a, 0xa8382e, 0x3a5a8a][v], ROOF = [0x6e5a4c, 0x7a6a5e, 0x5e5450][v], PLINTH = 0xc4bcae, DARK = dk(WOOD, 0.72);
  // le sol : un sentier de gravier de la porte au bord, et une place devant l'aiguille
  ground(f, 0.2, 0.42, 0.66, 0.36, 0xc8b896, 7, -0.005); ground(f, -0.05, 0.78, 0.24, 0.2, 0xc8b896, 9, -0.006);
  // le chalet : soubassement de pierre, étage de madriers, grand toit débordant lesté de pierres
  const cx = -0.4, cz = -0.42, W = 0.78, D = 0.58, zf = cz + D / 2, xr = cx + W / 2, y1 = 0.2, y2 = 0.47;
  f.box(W, y1, D, cx, 0, cz, PLINTH); specks(f, cx - W / 2, cx + W / 2, 0.01, 0.18, zf + 0.001, 20, PLINTH, 13); { const g = f.sub(xr, cz, PI / 2); specks(g, -D / 2, D / 2, 0.01, 0.18, 0.001, 14, PLINTH, 17); }
  f.box(W + 0.02, y2 - y1, D + 0.02, cx, y1, cz, WOOD);
  for (let k = 0; k < 6; k++) { f.plate(W + 0.022, 0.005, 0.003, cx, y1 + 0.022 + k * 0.045, zf + 0.011, DARK); f.shell('lbd', 0.003, 0.005, D + 0.02, xr + 0.011, y1 + 0.022 + k * 0.045, cz, DARK); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.shell('b', 0.03, 0.03, 0.03, cx + s * (W / 2 + 0.012), y1 + 0.02 + k * 0.062, zf + 0.012, dk(WOOD, 0.85 + (k % 2) * 0.1));
  tiledRoof(p, cx, 0.012 + y2, cz, D + 0.02, W + 0.02, 0.29, ROOF, WOOD, PI / 2, 6, 0.1);
  for (const [s, u, z] of [[1, 0.3, -0.6], [1, 0.62, -0.35], [1, 0.34, -0.12], [1, 0.68, -0.68], [-1, 0.45, -0.2]]) pebble(f, cx + s * u * (W / 2 + 0.04), y2 + 0.3 * (1 - u) + 0.024, z, 0.026, dk(PLINTH, 0.85 + H(u * 10, 3) * 0.2), 0.6);
  // les rives découpées du pignon, la cloche sous le faîte
  for (const s of [-1, 1]) beam(p, f.w(cx, y2 + 0.297, zf + 0.112), f.w(cx + s * (W / 2 + 0.095), y2 - 0.068, zf + 0.112), 0.024, DARK);
  f.box(0.03, 0.07, 0.03, cx, y2 + 0.25, zf + 0.115, DARK); f.wall(0.01, 0.026, 0.034, 7, cx, y2 + 0.18, zf + 0.09, C.gold); f.box(0.004, 0.03, 0.004, cx, y2 + 0.21, zf + 0.09, IRON);
  // l'écusson du club : deux piolets croisés dans une corde lovée, une edelweiss au milieu
  f.add(new THREE.CircleGeometry(0.07, 12), cx, y2 + 0.125, zf + 0.013, 0x2f4a6a); f.add(new THREE.TorusGeometry(0.07, 0.008, 4, 14), cx, y2 + 0.125, zf + 0.014, 0xe8c890);
  for (const s of [-1, 1]) { f.add(new THREE.BoxGeometry(0.007, 0.12, 0.006), cx, y2 + 0.125, zf + 0.018, C.wood, false, s * 0.7); f.add(new THREE.BoxGeometry(0.04, 0.008, 0.006), cx - s * 0.036, y2 + 0.168, zf + 0.019, STEEL, false, s * 0.7); } f.add(new THREE.CircleGeometry(0.016, 6), cx, y2 + 0.125, zf + 0.023, WHITE);
  // l'étage : porte-fenêtre et deux fenêtres à volets ajourés d'un cœur ; le balcon et ses géraniums
  for (const x of [-0.24, 0, 0.24]) {
    const h = x ? 0.1 : 0.16, y = x ? 0.3 : 0.235; f.plate(0.096, h + 0.016, 0.005, cx + x, y - 0.008, zf + 0.011, WHITE); f.plate(0.08, h, 0.006, cx + x, y, zf + 0.012, LIT, true); f.plate(0.005, h, 0.008, cx + x, y, zf + 0.012, WHITE); f.plate(0.08, 0.005, 0.008, cx + x, y + h * 0.55, zf + 0.012, WHITE);
    for (const s of [-1, 1]) { f.plate(0.04, h + 0.012, 0.01, cx + x + s * 0.07, y - 0.006, zf + 0.012, SHUT); f.add(new THREE.CircleGeometry(0.008, 4), cx + x + s * 0.07, y + h * 0.62, zf + 0.0225, WHITE); }
  }
  const bz = zf + 0.07; f.box(W + 0.08, 0.018, 0.13, cx, 0.2, bz + 0.004, dk(WOOD, 0.9)); for (let k = 0; k < 5; k++) f.box(0.02, 0.02, 0.13, cx - W / 2 + 0.03 + k * 0.18, 0.18, bz, DARK);
  for (let k = 0; k < 17; k++) f.shell('tbd', 0.024, 0.066, 0.006, cx - W / 2 - 0.01 + k * 0.05, 0.224, bz + 0.062, k % 2 ? WOOD : dk(WOOD, 0.86)); f.box(W + 0.08, 0.012, 0.018, cx, 0.29, bz + 0.062, DARK);
  for (const s of [-1, 1]) { f.shell('tb', 0.006, 0.066, 0.12, cx + s * (W / 2 + 0.036), 0.224, bz, WOOD); f.box(0.018, 0.012, 0.13, cx + s * (W / 2 + 0.034), 0.29, bz, DARK); f.shell('tb', 0.02, 0.17, 0.02, cx + s * (W / 2 + 0.03), 0.302, bz + 0.055, DARK); }
  for (let k = 0; k < 3; k++) { const x = cx - 0.26 + k * 0.26; f.box(0.17, 0.028, 0.036, x, 0.262, bz + 0.088, C.terracotta); for (let j = 0; j < 5; j++) f.ball(0.017, x - 0.066 + j * 0.033, 0.3, bz + 0.09 + (j % 2) * 0.008, j % 2 ? 0x5f9a4a : [0xd8342e, 0xe86a8a, 0xf2f0ea][k]); }
  // la dame au balcon suit la cordée à la longue-vue
  folk(K, f, cx + 0.3, bz + 0.012, 1.2, 0x8a3a5a, { y: 0.218, skirt: 0x6a2a44, hair: 0x4a3426, hat: 'brim', hatColor: 0xe8d8a0, L: [-0.012, 0.36, 0.05], R: [0.014, 0.358, 0.062] }); { const g = f.sub(cx + 0.3, bz + 0.012, 1.2); g.tube([0, 0.373, 0.02], [0, 0.378, 0.1], 0.0075, C.gold, false, 5); }
  // le rez-de-chaussée : la porte, sa lanterne, deux petites fenêtres ; au mur, raquettes, skis et cordes
  f.plate(0.13, 0.166, 0.006, cx, 0, zf + 0.001, DARK); f.plate(0.1, 0.15, 0.01, cx, 0, zf + 0.002, C.door); f.plate(0.05, 0.04, 0.004, cx, 0.095, zf + 0.0085, LIT, true); f.box(0.18, 0.014, 0.07, cx, -0.004, zf + 0.04, dk(PLINTH, 0.9)); lantern(p, f.X(cx - 0.1, zf + 0.03), 0.012 + 0.16, f.Z(cx - 0.1, zf + 0.03));
  for (const x of [-0.27, 0.22]) { f.plate(0.1, 0.08, 0.005, cx + x, 0.06, zf + 0.002, WHITE); f.plate(0.084, 0.066, 0.006, cx + x, 0.067, zf + 0.003, LIT, true); f.plate(0.005, 0.066, 0.008, cx + x, 0.067, zf + 0.003, WHITE); }
  { const g = f.sub(xr + 0.011, cz, PI / 2); // (mur de droite, vu de la place)
    for (const x of [-0.17, 0.13]) { g.plate(0.1, 0.11, 0.005, x, 0.29, 0, WHITE); g.plate(0.084, 0.094, 0.006, x, 0.298, 0.001, LIT, true); g.plate(0.005, 0.094, 0.008, x, 0.298, 0.001, WHITE); for (const s of [-1, 1]) g.plate(0.036, 0.106, 0.01, x + s * 0.07, 0.292, 0.001, SHUT); }
    for (const [x, c] of [[-0.2, 0xd84a3e], [-0.1, 0xe8d6a0]]) for (const r of [0.036, 0.028]) g.add(new THREE.TorusGeometry(r, 0.007, 4, 9).scale(1, 1.25, 1), x, 0.115, r * 0.2, c);
    for (const x of [0.2, 0.262]) { g.add(new THREE.TorusGeometry(0.026, 0.005, 3, 8).scale(1, 1.6, 1), x, 0.13, -0.002, C.wood); g.plate(0.05, 0.003, 0.003, x, 0.13, -0.002, ROPE); g.plate(0.003, 0.08, 0.003, x, 0.09, -0.002, ROPE); }
    for (let k = 0; k < 6; k++) { g.add(new THREE.BoxGeometry(0.016, 0.31, 0.006), 0 + k * 0.026, 0.152, 0.03, [0xb07a48, 0x9a6438][k >> 1 & 1], false, 0, -0.17); g.add(new THREE.BoxGeometry(0.016, 0.03, 0.006), 0 + k * 0.026, 0.314, 0.012, [0xb07a48, 0x9a6438][k >> 1 & 1], false, 0, 0.5); } }
  for (const x of [-0.22, 0.22]) backWin(f, cx + x, 0.3, cz - D / 2 - 0.011, 0.09, 0.1, WHITE); backWin(f, cx, 0.07, cz - D / 2, 0.09, 0.08, WHITE);
  // le bois de chauffe contre le mur de derrière, la cheminée de pierre
  for (let k = 0; k < 7; k++) f.add(new THREE.CylinderGeometry(0.021, 0.021, 0.12, 5).rotateX(PI / 2), cx - 0.26 + (k % 4) * 0.044 + (k > 3 ? 0.022 : 0), 0.02 + (k > 3 ? 0.037 : 0), cz - D / 2 - 0.07, dk(C.wood, 0.8 + H(k, 5) * 0.3));
  f.box(0.09, 0.3, 0.09, cx + 0.2, 0.55, cz - 0.14, PLINTH); f.box(0.115, 0.02, 0.115, cx + 0.2, 0.84, cz - 0.14, dk(PLINTH, 0.8)); for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.07, 0.008, 0.11), cx + 0.2 + s * 0.026, 0.885, cz - 0.14, dk(PLINTH, 0.7), false, -s * 0.6); K.smoke(...f.w(cx + 0.2, 0.93, cz - 0.14), 0);
  f.cyl(0.005, 0.005, 0.2, 4, cx, y2 + 0.31, cz - 0.24, C.wood); f.box(0.11, 0.065, 0.004, cx + 0.058, y2 + 0.44, cz - 0.24, TEAM_FLAG);
  crag(f, K);
  // le photographe sous son drap, son éclair de magnésium, et le groupe qui pose, cordes et piolets en main
  const px = 0.42, pz = 0.6;
  { const g = f.sub(px, pz, PI); for (const [x, z] of [[-0.035, 0.03], [0.035, 0.03], [0, -0.03]]) g.tube([x * 1.4, 0, 0.09 + z * 1.4], [x * 0.3, 0.1, 0.09 + z * 0.3], 0.0035, C.darkwood, false, 4);
    g.box(0.05, 0.046, 0.022, 0, 0.1, 0.075, C.darkwood); g.box(0.036, 0.036, 0.03, 0, 0.105, 0.1, 0x7a2a2a); g.box(0.046, 0.044, 0.01, 0, 0.101, 0.118, C.darkwood); g.add(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 7).rotateX(PI / 2), 0, 0.123, 0.132, C.gold);
    for (const s of [-1, 1]) g.shell('tb', 0.02, 0.07, 0.022, s * 0.016, 0, -0.01, 0x3c3c48); g.shell('b', 0.055, 0.05, 0.05, 0, 0.066, 0, 0x5a4a3a); g.add(new THREE.BoxGeometry(0.07, 0.05, 0.11), 0, 0.132, 0.03, 0x26262c, false, 0, 0.12); g.shell('tb', 0.066, 0.05, 0.02, 0, 0.09, -0.02, 0x26262c);
    g.tube([0.034, 0.12, 0], [0.075, 0.2, 0.02], 0.0112, 0x5a4a3a, false, 4); g.box(0.07, 0.006, 0.026, 0.085, 0.205, 0.02, STEEL); flames(g, 0.085, 0.21, 0.02, 0.32, 3, 2); }
  K.smoke(...f.w(px - 0.09, 0.28, pz - 0.02), 0);
  const TEAM: [number, number, number, number][] = [[0.24, 0.17, 0x6a4a3a, 0], [0.36, 0.13, 0x3f6a4a, 1], [0.48, 0.14, 0x2c3e6a, 2], [0.6, 0.18, 0x8a3a30, 3]];
  for (const [x, z, c, k] of TEAM) {
    const g = folk(K, f, x, z, (px - x) * 0.7, c, { legs: k === 2 ? undefined : 0x5a5040, skirt: k === 2 ? 0x24345a : undefined, hat: (['brim', 'brim', 'brim', 'cap'] as const)[k], hatColor: [0x3f5a3a, 0x5a4632, 0xd8c890, 0x3a3a40][k], long: k === 2, beard: k === 0 ? [0xd8d4c8, 0.05, 0.036] : k === 3 ? [0x2a2a2e, 0.007, 0.04] : undefined, R: k === 1 ? [0.06, 0.12, 0.02] : k === 3 ? [0.05, 0.13, 0.03] : [0.03, 0.1, 0.03], L: k === 1 ? [-0.075, 0.135, 0] : [-0.03, 0.095, 0.032] });
    if (k === 0) g.add(new THREE.TorusGeometry(0.036, 0.008, 4, 9), 0, 0.11, 0.022, ROPE, false, 0.5); if (k === 1 || k === 3) { g.tube([k === 1 ? 0.06 : 0.05, 0, 0.03], [k === 1 ? 0.06 : 0.05, 0.17, 0.02], 0.0035, C.wood, false, 4); g.box(0.045, 0.007, 0.007, k === 1 ? 0.06 : 0.05, 0.168, 0.02, STEEL); }
    if (k < 2) g.add(new THREE.ConeGeometry(0.005, 0.03, 3), 0.022, 0.2, -0.004, WHITE, false, -0.3);
  }
  // le porteur : sur son crochet, un fauteuil, une malle et le gramophone ; derrière lui, la cliente n'a qu'une ombrelle
  { const x = 0.84, z = 0.36, r = -0.9, g = folk(K, f, x, z, r, 0x9a7a50, { legs: 0x4a4038, step: 0.05, hat: 'cap', hatColor: 0x3a3a40, L: [-0.03, 0.12, 0.034], R: [0.03, 0.12, 0.034], beard: [0x4a3426, 0.022] });
    for (const s of [-1, 1]) g.box(0.007, 0.24, 0.007, s * 0.034, 0.07, -0.028, C.wood); g.box(0.1, 0.07, 0.06, 0, 0.07, -0.062, 0x7a4a2c); g.plate(0.1, 0.007, 0.062, 0, 0.1, -0.062, C.gold);
    g.box(0.1, 0.03, 0.075, 0, 0.142, -0.066, 0xa83440); g.box(0.1, 0.085, 0.02, 0, 0.165, -0.1, 0xb84450); for (const s of [-1, 1]) g.box(0.018, 0.045, 0.075, s * 0.05, 0.15, -0.066, 0x983040);
    g.box(0.05, 0.026, 0.05, 0, 0.172, -0.058, C.darkwood); g.tube([0, 0.198, -0.07], [0, 0.235, -0.076], 0.005, C.gold, false, 4); g.add(new THREE.ConeGeometry(0.046, 0.06, 8, 1, true).rotateX(-PI / 2), 0, 0.25, -0.05, C.gold, false, 0, -0.35); g.add(new THREE.ConeGeometry(0.045, 0.058, 8, 1, true).scale(-1, 1, 1).rotateX(-PI / 2), 0, 0.25, -0.05, dk(C.gold, 0.7), false, 0, -0.35); }
  { const g = folk(K, f, 0.9, 0.58, -0.8, 0xe8c8d8, { skirt: 0xd8a8c0, hair: 0xd8b060, long: true, hat: 'brim', hatColor: 0xf4ecd8, R: [0.045, 0.14, 0.02] }); g.tube([0.045, 0.13, 0.02], [0.045, 0.27, 0.02], 0.003, C.darkwood, false, 3); for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(0.075, 0.03, 1, 1, true, (k * PI) / 4, PI / 4), 0.045, 0.27, 0.02, k % 2 ? 0xf2a6c8 : WHITE); }
  terrace(f, K, SHUT);
  // la fontaine creusée dans un tronc, le poteau des sentiers, les marmottes, les fleurs, un sapin
  { const g = f.sub(0.12, -0.02, PI / 2); g.box(0.24, 0.055, 0.075, 0, 0, 0, dk(C.wood, 0.85)); p.water(rectWater(0.2, 0.05, 0.03), g.X(0, 0), g.base + 0.057, g.Z(0, 0), 0x5aa8c4, g.ry); g.box(0.022, 0.14, 0.022, 0.09, 0, -0.045, DARK); g.tube([0.09, 0.115, -0.05], [0.09, 0.105, 0.0], 0.007, IRON); p.water(fallWater(new THREE.CylinderGeometry(0.004, 0.006, 0.045, 4, 1, true).translate(0, -0.0225, 0), 0, -0.045), g.X(0.09, 0.002), g.base + 0.103, g.Z(0.09, 0.002), 0xd8f2fa); }
  waymark(f, 0.32, 0.93, 0.34, C.darkwood); fir(f, 0.12, -0.78, 1.5); fir(f, -0.9, 0.86, 0.9);
  for (const [x, z, r] of [[0.52, 0.86, 0.4], [0.6, 0.9, -0.5]]) { const g = f.sub(x, z, r); g.box(0.026, 0.042, 0.024, 0, 0, 0, 0xa8804e); g.box(0.022, 0.02, 0.024, 0, 0.042, 0.004, 0x9a7244); g.box(0.01, 0.008, 0.008, 0, 0.044, 0.018, 0x3a2a20); for (const s of [-1, 1]) g.box(0.006, 0.02, 0.008, s * 0.01, 0.016, 0.014, 0x8a6238); }
  pebble(f, 0.45, 0.02, 0.9, 0.045, ROCK); pebble(f, 0.93, 0.03, 0.05, 0.06, dk(ROCK, 1.05)); pebble(f, 0.16, 0.02, -0.38, 0.05, dk(ROCK, 0.9));
  blooms(f, [[-0.44, 0.92], [-0.62, 0.86], [0.26, 0.86], [0.76, 0.8], [0.93, 0.18], [-0.92, 0.1]]); tufts(f, [[-0.5, 0.84], [0.72, 0.92], [-0.93, -0.06], [0.2, 0.93]]);
  if (K.far) far3(K.far(), WOOD, ROOF, SHUT, PLINTH);
}

/** L'aiguille d'entraînement et sa cordée : le guide assis sur sa vire, la dame qui grimpe, le monsieur pendu ; le chamois */
function crag(f: Lean, K: ModelKit) {
  const at = spire(f, CRAG, 9, 77, CRAGC);
  for (const [a, r, k] of [[-0.9, 0.09, 1], [0.8, 0.075, 0.9], [1.6, 0.1, 1.05], [0.2, 0.05, 0.95]]) { const q = at(0.03, a); pebble(f, q[0] + Math.sin(a) * 0.03, 0.02, q[2] + Math.cos(a) * 0.03, r, dk(ROCK, k), 0.8); }
  // la vire, le guide assis qui tire la corde en mesure, sa lanterne
  const g0 = at(0.66, -0.15), gz = g0[2] + 0.02; f.add(new THREE.DodecahedronGeometry(0.085, 0).scale(1.2, 0.42, 0.75), g0[0], 0.635, gz - 0.025, dk(ROCK, 1.1));
  folk(K, f, g0[0], gz, 0.1, 0xb8443a, { y: 0.67, sit: true, legs: 0x5a5040, hat: 'brim', hatColor: 0x3f5a3a, beard: [0x8a5a30, 0.026], L: [-0.02, 0.73, 0.055], work: { s: 1, amp: 0.5, freq: 0.45, axis: [1, 0, 0] }, R: [0.02, 0.745, 0.06] });
  // la dame en jupe, collée à la paroi ; le monsieur en haut-de-forme, pendu par la taille, qui se balance
  const l0 = at(0.42, 0.1), lz = l0[2] + 0.03, h0 = at(0.25, 0.3), hz = at(0.3, 0.2)[2] + 0.06;
  folk(K, f, l0[0], lz, PI - 0.1, 0x3a5a9a, { y: 0.39, skirt: 0x2c4270, hair: 0xb07038, long: true, hat: 'brim', hatColor: 0xe8d8a0, L: [-0.045, 0.585, 0.02], R: [0.05, 0.55, 0.02] });
  f.tube([g0[0], 0.73, gz + 0.05], [l0[0], 0.5, lz + 0.022], 0.003, ROPE, false, 3);
  const top: V3 = [l0[0] + 0.02, 0.47, lz + 0.03], piv = f.w(...top), hx = h0[0] - 0.02, s = f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.16, 0.38), piv);
  s.tube(top, [hx, 0.27, hz], 0.003, ROPE, false, 3);
  { const g = s.sub(hx, hz, 0.5); // plié en deux au bout de la corde, bras et jambes ballants, son haut-de-forme tombé
    g.add(new THREE.BoxGeometry(0.055, 0.035, 0.075), 0, 0.245, 0.02, 0x2a2a30, false, 0, 0.35); g.add(new THREE.BoxGeometry(0.032, 0.032, 0.032), 0, 0.225, 0.072, SKIN[0], false, 0, 0.6); g.add(new THREE.BoxGeometry(0.035, 0.013, 0.035), 0, 0.232, 0.088, 0x4a3426, false, 0, 1.4);
    for (const k of [-1, 1]) { g.tube([k * 0.03, 0.235, 0.045], [k * 0.042, 0.165, 0.055], 0.011, 0x2a2a30, false, 4); g.box(0.016, 0.016, 0.016, k * 0.042, 0.152, 0.056, SKIN[0]); g.tube([k * 0.014, 0.25, -0.02], [k * 0.02, 0.165, -0.035], 0.013, 0x6a6450, false, 4); g.box(0.022, 0.016, 0.034, k * 0.02, 0.152, -0.028, 0x3a2a20); } }
  { const g = f.sub(hx + 0.08, hz + 0.09, 0.3); g.add(new THREE.CylinderGeometry(0.021, 0.02, 0.045, 7).translate(0, 0.022, 0), 0, 0.012, 0, 0x26262c, false, 1.9); g.add(new THREE.CylinderGeometry(0.033, 0.033, 0.005, 8), 0, 0.014, 0, 0x26262c, false, 1.9); }
  // le chamois, les quatre sabots sur la pointe, qui regarde monter
  { const [ty, tx, tz] = CRAG[CRAG.length - 1], g = up(f.sub(tx, tz, -0.9), ty + 0.012), c = 0x9a6a40; for (const [x, z] of [[-0.012, 0.012], [0.014, 0.012], [-0.012, -0.012], [0.014, -0.012]]) g.tube([x, 0, z * 0.5], [x * 2, 0.05, z], 0.004, dk(c, 0.6), false, 4);
    g.box(0.075, 0.034, 0.03, 0, 0.046, 0, c); g.add(new THREE.BoxGeometry(0.02, 0.05, 0.02), 0.04, 0.088, 0, c, false, -0.4); g.box(0.034, 0.02, 0.018, 0.062, 0.1, 0, 0xe8dcc0, false, -0.3); g.box(0.034, 0.007, 0.019, 0.062, 0.112, 0, 0x3a2a20, false, -0.3); for (const k of [-1, 1]) g.tube([0.05, 0.118, k * 0.006], [0.04, 0.152, k * 0.012], 0.003, 0x2a2420, false, 3); }
}

/** La terrasse : la fondue à quatre, le fil de fromage qui n'en finit pas, le saint-bernard et son tonnelet */
function terrace(f: Lean, K: ModelKit, cloth: number) {
  const x = -0.55, z = 0.44;
  f.box(0.62, 0.022, 0.42, x, -0.004, z, dk(C.wood, 0.92)); for (let k = 0; k < 7; k++) f.add(new THREE.PlaneGeometry(0.62, 0.004).rotateX(-PI / 2), x, 0.0195, z - 0.18 + k * 0.06, dk(C.wood, 0.68));
  const g = up(f, 0.018); g.box(0.26, 0.012, 0.13, x, 0.078, z, C.wood); g.shell('b', 0.27, 0.004, 0.07, x, 0.09, z, cloth); for (const s of [-1, 1]) { g.box(0.014, 0.078, 0.1, x + s * 0.1, 0, z, C.darkwood); g.box(0.26, 0.012, 0.05, x, 0.044, z + s * 0.12, C.wood); for (const u of [-0.1, 0.1]) g.box(0.012, 0.044, 0.04, x + u, 0, z + s * 0.12, C.darkwood); }
  // le caquelon sur sa flamme, les longues fourchettes, le fromage qui file jusqu'au menton
  g.cyl(0.014, 0.014, 0.014, 6, x, 0.094, z, IRON); g.cone(0.009, 0.016, 5, x, 0.105, z, 0xffa040, true); g.cup(0.034, 0.026, 0.026, 9, x, 0.118, z, 0xc8382e); g.cyl(0.03, 0.03, 0.004, 9, x, 0.143, z, CHEESE); K.smoke(...g.w(x, 0.19, z), 3);
  sitter(K, g, x - 0.07, z - 0.115, 0, 0x5a6a48, { y: 0.056, legs: 0x4a4038, table: true, hat: 'brim', hatColor: 0x5a4632 }); sitter(K, g, x + 0.07, z - 0.115, 0, 0x9a3a4a, { y: 0.056, legs: 0x5a2a34, hair: 0xd8b060, toast: 0.3, mug: 0xe8e4d0 });
  sitter(K, g, x - 0.07, z + 0.115, PI, 0x3a5a8a, { y: 0.056, table: true }); sitter(K, g, x + 0.07, z + 0.115, PI, 0xc89040, { y: 0.056, legs: 0x4a4038, table: true, hair: 0x2a2a2e });
  for (const [a, b] of [[-0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) g.tube([x + a * 0.2, 0.14, z + b * 0.2], [x + a * 1.1, 0.178, z + b * 0.9], 0.0022, STEEL, false, 3);
  g.tube([x + 0.012, 0.146, z + 0.01], [x + 0.034, 0.125, z + 0.05], 0.0045, CHEESE, false, 4); g.tube([x + 0.034, 0.125, z + 0.05], [x + 0.064, 0.158, z + 0.098], 0.0045, CHEESE, false, 4);
  for (const [u, c] of [[-0.1, 0xe8e4d0], [0.1, 0xd8a860]]) g.cyl(0.018, 0.014, 0.012, 7, x + u, 0.094, z, c);
  // le serveur en tablier et sa planche de pain ; la lanterne du mât, le banc
  { const w = folk(K, g, x + 0.24, z - 0.12, -1.1, WHITE, { legs: 0x2a2a30, apron: cloth, L: [-0.03, 0.115, 0.055], R: [0.03, 0.115, 0.055] }); w.box(0.1, 0.006, 0.05, 0, 0.106, 0.075, C.wood); for (const u of [-0.026, 0.024]) w.ball(0.02, u, 0.122, 0.075, 0xc88848, false, 1.1, 0.7, 0.8); }
  g.cyl(0.007, 0.007, 0.32, 5, x - 0.28, 0, z + 0.18, C.darkwood); g.box(0.05, 0.008, 0.008, x - 0.262, 0.31, z + 0.18, C.darkwood); lantern(g.p, g.X(x - 0.24, z + 0.18), g.base + 0.295, g.Z(x - 0.24, z + 0.18));
  { const d = f.sub(-0.12, 0.5, 0.5, 1.5), W = 0xf2ece0, R = 0xa8623a; // le saint-bernard, assis sur son arrière-train, la langue dehors
    d.add(new THREE.BoxGeometry(0.036, 0.036, 0.075), 0, 0.045, -0.005, R, false, 0, -0.6); d.box(0.036, 0.03, 0.036, 0, 0, -0.03, R); for (const s of [-1, 1]) { d.box(0.011, 0.045, 0.012, s * 0.012, 0, 0.024, W); d.box(0.008, 0.02, 0.014, s * 0.021, 0.078, 0.03, dk(R, 0.7)); }
    d.box(0.034, 0.032, 0.03, 0, 0.07, 0.032, R); d.box(0.012, 0.034, 0.032, 0, 0.071, 0.033, W); d.box(0.02, 0.016, 0.018, 0, 0.072, 0.054, W); d.box(0.008, 0.006, 0.004, 0, 0.083, 0.064, 0x2a2420); d.box(0.007, 0.014, 0.003, 0.004, 0.06, 0.06, 0xe87a8a);
    d.add(new THREE.CylinderGeometry(0.011, 0.011, 0.026, 7).rotateZ(PI / 2), 0, 0.052, 0.046, 0x9a5a30); for (const s of [-1, 1]) d.add(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 7).rotateZ(PI / 2), s * 0.008, 0.052, 0.046, C.gold); }
}

function far3(q: Parts, WOOD: number, ROOF: number, SHUT: number, PLINTH: number) {
  const f = new Lean(q), cx = -0.4, cz = -0.42;
  ground(f, 0.2, 0.42, 0.66, 0.36, 0xc8b896, 7, -0.005, 12); f.box(0.78, 0.2, 0.58, cx, 0, cz, PLINTH); f.box(0.8, 0.27, 0.6, cx, 0.2, cz, WOOD); q.gable(0.6, 0.29, 0.8, cx, 0.482, cz, WOOD, PI / 2);
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.6, 0.02, 0.8), cx + s * 0.235, 0.6, cz, dk(ROOF, 0.92), false, -s * 0.628);
  f.box(0.86, 0.09, 0.13, cx, 0.2, -0.06, dk(WOOD, 0.9)); f.box(0.7, 0.05, 0.05, cx, 0.27, 0.02, 0xc85a50);
  for (const x of [-0.24, 0, 0.24]) { f.plate(0.08, 0.12, 0.006, cx + x, 0.3, -0.118, LIT, true); for (const s of [-1, 1]) f.plate(0.04, 0.12, 0.006, cx + x + s * 0.066, 0.3, -0.118, SHUT); } for (const x of [-0.27, 0.22]) f.plate(0.09, 0.07, 0.006, cx + x, 0.065, -0.128, LIT, true); f.plate(0.12, 0.16, 0.006, cx, 0, -0.128, C.door);
  for (const z of [-0.29, -0.59]) f.shell('lb', 0.004, 0.094, 0.084, 0.001, 0.298, z, LIT, true); f.box(0.1, 0.31, 0.1, cx + 0.2, 0.55, cz - 0.14, PLINTH); f.add(new THREE.CircleGeometry(0.075, 7), cx, 0.595, -0.115, 0x2f4a6a);
  spire(f, CRAG, 7, 77, CRAGC); f.box(0.075, 0.09, 0.04, 0.5, 1.17, -0.64, 0x9a6a40);
  f.box(0.62, 0.022, 0.42, -0.55, -0.004, 0.44, dk(C.wood, 0.9)); f.box(0.26, 0.02, 0.13, -0.55, 0.09, 0.44, SHUT);
  for (const [x, z, y, c] of [[-0.62, 0.325, 0.05, 0x5a6a48], [-0.48, 0.325, 0.05, 0x9a3a4a], [-0.62, 0.555, 0.05, 0x3a5a8a], [-0.48, 0.555, 0.05, 0xc89040], [0.24, 0.17, 0.05, 0x6a4a3a], [0.36, 0.13, 0.05, 0x3f6a4a], [0.48, 0.14, 0.05, 0x2c3e6a], [0.6, 0.18, 0.05, 0x8a3a30], [0.42, 0.6, 0.05, 0x26262c], [0.84, 0.36, 0.05, 0x9a7a50], [0.88, 0.33, 0.12, 0xa83440], [0.9, 0.58, 0.03, 0xe8c8d8], [0.52, -0.27, 0.65, 0xb8443a], [0.58, -0.22, 0.4, 0x3a5a9a]] as number[][]) blob(f, x, z, y, c);
  f.cone(0.16, 0.5, 6, 0.12, 0.05, -0.78, 0x3f6e4a); f.cone(0.1, 0.32, 6, -0.9, 0.03, 0.86, 0x3f6e4a); f.box(0.02, 0.34, 0.02, 0.32, 0, 0.93, C.darkwood); f.box(0.16, 0.12, 0.02, 0.35, 0.2, 0.93, 0xf2c23a);
}

/* ---------------------------------------- Époque moderne : la station de montagne ---------------------------------------- */
/** Paire de skis à plat sous les pieds de `g`, spatules vers l'avant ; `y` : la neige */
function skis(g: Lean, c: number, y = 0, L = 0.15) {
  for (const s of [-1, 1]) { g.shell('b', 0.016, 0.006, L, s * 0.018, y, 0.012, c); g.add(new THREE.PlaneGeometry(0.016, 0.03).rotateX(-PI / 2 - 0.7), s * 0.018, y + 0.014, 0.012 + L / 2 + 0.01, c); }
}
/** Skieur debout sur ses skis, bonnet et lunettes, un bâton dans chaque main ; `k` : sa taille */
function skier(f: Lean, K: ModelKit, x: number, z: number, ry: number, jacket: number, ski: number, o: { y?: number; k?: number; hat?: number; legs?: number; poles?: boolean; wave?: number } = {}): Lean {
  const k = o.k ?? 1, g = up(f, o.y ?? 0).sub(x, z, ry, k), poles = o.poles ?? true, hat = o.hat ?? ski;
  folk(K, g, 0, 0, 0, jacket, { y: 0.006, legs: o.legs ?? 0x2a3448, hair: hat, L: [-0.055, 0.1, 0.035], R: [0.055, 0.1, 0.035], work: o.wave === undefined ? undefined : { s: 1, amp: 0.35, freq: 0.9, phase: o.wave, axis: [0, 0, 1] }, ...(o.wave === undefined ? {} : { R: [0.07, 0.21, 0.01] as V3 }) });
  g.shell('b', 0.037, 0.02, 0.037, 0, 0.176, 0, hat); g.box(0.034, 0.011, 0.005, 0, 0.158, 0.0165, 0x2a2a30); skis(g, ski);
  if (poles) for (const s of o.wave === undefined ? [-1, 1] : [-1]) g.tube([s * 0.058, 0.115, 0.035], [s * 0.066, 0.006, 0.0], 0.0022, 0xc8ccd2, false, 3);
  return g;
}
/** Tas de neige : une calotte à facettes */
function heap(f: Lean, x: number, z: number, rx: number, h: number, rz: number, seed: number) {
  f.add(new THREE.SphereGeometry(1, 7, 3, seed, PI * 2, 0, PI / 2).scale(rx, h, rz), x, -0.004, z, SNOW);
}

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0x4a5560, 0x9a3a32, 0x3f5e4e][v], WOOD = [0xa8764a, 0x96683f, 0xb08050][v], RED = [0xd8382c, 0x2f6ab8, 0xe0702a][v], DARK = 0x3a3c42, STONE = 0xb4aca0;
  // la neige du canon : le jardin des petits devant à gauche, la piste damée sous la dameuse ; la cour de bitume clair
  ground(f, 0.34, 0.5, 0.6, 0.36, 0xc4c0b8, 5, -0.006); ground(f, -0.46, 0.66, 0.5, 0.29, SNOW, 21, -0.002); ground(f, 0.66, -0.52, 0.3, 0.42, SNOW, 23, -0.002);
  // le grand chalet en A : deux pans jusqu'au sol, les arbalétriers croisés au faîte, la façade de verre allumée le soir
  const cx = -0.42, cz = -0.5, W = 0.94, D = 0.6, Hh = 0.94, zf = cz + D / 2, sl = Math.hypot(W / 2, Hh), a = Math.atan2(Hh, W / 2);
  f.sub(cx, cz, PI / 2).gable(D - 0.05, Hh - 0.05, W - 0.08, 0, 0, 0, dk(WOOD, 0.7));
  for (const s of [-1, 1]) {
    const pan = (g: THREE.BufferGeometry, u: number, z: number, out: number, c: number, glow = false) => f.add(g, cx + s * ((W / 2) * (1 - u) + out * Math.sin(a)), Hh * u + out * Math.cos(a), z, c, glow, -s * a);
    pan(new THREE.BoxGeometry(sl + 0.05, 0.026, D + 0.12), 0.5, cz, 0, ROOF);
    for (let k = 0; k < 6; k++) pan(new THREE.BoxGeometry(sl + 0.04, 0.012, 0.008), 0.5, cz - D / 2 - 0.02 + k * 0.128, 0.016, dk(ROOF, 0.78));
    pan(new THREE.BoxGeometry(0.3, 0.02, D + 0.1), 0.84, cz, 0.018, SNOW); for (const z of [-0.2, -0.02, 0.16]) pan(new THREE.BoxGeometry(0.12, 0.016, 0.1), 0.4, cz + z, 0.016, WHITE); for (const z of [-0.2, -0.02, 0.16]) pan(new THREE.BoxGeometry(0.096, 0.02, 0.076), 0.4, cz + z, 0.017, LIT, true);
    beam(p, f.w(cx + s * (W / 2 + 0.01), 0, zf + 0.07), f.w(cx - s * 0.07, Hh + 0.14, zf + 0.07), 0.028, WOOD);
  }
  { const g = up(f, 0).sub(cx, zf + 0.002), tri = (w: number, h: number, y: number, z: number, c: number, glow = false) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3)); g.add(q, 0, y, z, c, glow); };
    tri(W - 0.12, Hh - 0.12, 0, 0, LIT, true); for (const x of [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3]) g.plate(0.012, (Hh - 0.12) * (1 - Math.abs(x) / ((W - 0.12) / 2)), 0.012, x, 0, 0.002, WOOD); for (const [y, w] of [[0.6, 0.24], [0.17, 0.66]]) g.plate(w, 0.012, 0.012, 0, y, 0.002, WOOD);
    // la mezzanine et son balcon, où l'on trinque ; les portes ; les skis croisés au pignon
    g.box(0.62, 0.022, 0.13, 0, 0.33, 0.06, dk(WOOD, 0.85)); g.box(0.5, 0.01, 0.012, 0, 0.42, 0.12, WOOD); for (let k = 0; k < 8; k++) g.shell('tbd', 0.007, 0.07, 0.007, -0.235 + k * 0.067, 0.352, 0.12, STEEL);
    for (const x of [-0.035, 0.035]) g.plate(0.062, 0.15, 0.008, x, 0, 0.004, RED); for (const x of [-0.035, 0.035]) g.plate(0.04, 0.07, 0.004, x, 0.06, 0.009, LIT, true);
    for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(0.02, 0.3, 0.008), s * 0.02, 0.69, 0.082, RED, false, s * 0.42);
    const b = up(g, 0.352); folk(K, b, -0.1, 0.06, 0.5, 0x3a8a6a, { legs: 0x3a3a44, hair: 0xd8b060, long: true, R: [0.05, 0.14, 0.05], work: { s: 1, amp: 0.22, freq: 0.6, tool: (h, w) => h.cyl(0.008, 0.005, 0.03, 5, w[0], w[1], w[2], 0xf2d46a) } }); folk(K, b, 0.06, 0.06, -0.5, 0xf2c23a, { legs: 0x2a3448, L: [-0.05, 0.14, 0.05], work: { s: -1, amp: 0.22, freq: 0.6, tool: (h, w) => h.cyl(0.008, 0.005, 0.03, 5, w[0], w[1], w[2], 0xf2d46a) } }); }
  { const g = f.sub(cx, cz - D / 2 - 0.02, PI); g.plate(0.1, 0.16, 0.006, 0.12, 0, 0.0, C.door); for (const [x, y] of [[-0.12, 0.06], [0, 0.36]]) { g.plate(0.14, 0.12, 0.006, x, y, 0, WHITE); g.plate(0.12, 0.1, 0.008, x, y + 0.01, 0, LIT, true); } }
  // la tour de pierre et son caquelon géant : le fromage qui déborde, la fourchette qui tourne avec son bout de pain, l'enseigne
  const tx = 0.2, tz = -0.62, ty = 0.56;
  f.box(0.2, ty, 0.2, tx, 0, tz, STONE); specks(f, tx - 0.1, tx + 0.1, 0.02, ty - 0.18, tz + 0.101, 12, STONE, 61, 0.045); specks(f.sub(tx + 0.101, tz, PI / 2), -0.1, 0.1, 0.02, ty - 0.03, 0, 14, STONE, 67, 0.045); f.box(0.24, 0.024, 0.24, tx, ty, tz, dk(STONE, 0.8));
  f.cup(0.17, 0.125, 0.15, 14, tx, ty + 0.024, tz, RED); f.wall(0.176, 0.176, 0.02, 14, tx, ty + 0.16, tz, dk(RED, 0.8)); f.cyl(0.16, 0.16, 0.012, 14, tx, ty + 0.17, tz, CHEESE); f.add(new THREE.BoxGeometry(0.16, 0.026, 0.036), tx - 0.24, ty + 0.15, tz, RED, false, -0.25); K.smoke(...f.w(tx, ty + 0.28, tz), 3);
  for (const [t, h] of [[0.2, 0.09], [0.75, 0.05], [1.5, 0.11], [2.1, 0.06], [-0.4, 0.05]]) f.add(new THREE.BoxGeometry(0.034, h, 0.014).translate(0, -h / 2, 0), tx + Math.sin(t) * 0.176, ty + 0.182, tz + Math.cos(t) * 0.176, CHEESE, false, 0, 0, t);
  { const piv = f.w(tx, ty + 0.17, tz), g = f.on(K.turn(piv, [0, 1, 0], 0.12), piv); g.tube([tx + 0.03, ty + 0.18, tz], [tx + 0.17, ty + 0.46, tz], 0.0085, 0xd8dce2, false, 5); g.tube([tx + 0.17, ty + 0.46, tz], [tx + 0.205, ty + 0.53, tz], 0.014, DARK, false, 5); g.add(new THREE.BoxGeometry(0.075, 0.06, 0.07), tx + 0.045, ty + 0.21, tz, 0xd8963e, false, -0.45); g.add(new THREE.BoxGeometry(0.08, 0.026, 0.075), tx + 0.034, ty + 0.186, tz, CHEESE, false, -0.45); }
  f.box(0.34, 0.1, 0.02, tx, ty - 0.13, tz + 0.115, DARK); fondue(sign(f), tx, ty - 0.106, tz + 0.128, 0.6);
  lift(f, K, RED, DARK);
  garden(f, K, RED);
  // la terrasse : la grande tablée, le feu, ceux qui bronzent
  f.box(0.88, 0.024, 0.32, cx, -0.004, zf + 0.23, dk(WOOD, 0.92)); for (let k = 0; k < 5; k++) f.add(new THREE.PlaneGeometry(0.88, 0.004).rotateX(-PI / 2), cx, 0.0215, zf + 0.12 + k * 0.055, dk(WOOD, 0.66));
  { const g = up(f, 0.02), x = -0.68, z = zf + 0.24; g.cyl(0.075, 0.075, 0.01, 10, x, 0.075, z, 0xd8a870); g.cyl(0.01, 0.014, 0.075, 5, x, 0, z, DARK); g.cup(0.028, 0.02, 0.022, 8, x, 0.085, z, RED); g.cyl(0.024, 0.024, 0.004, 8, x, 0.106, z, CHEESE);
    for (const [t, c, m] of [[0.6, 0x8a4ab8, 0], [2.2, 0x2f8a8a, 1], [3.9, 0xe86a4a, 0], [5.4, 0x4a6ab8, 0]] as number[][]) { const sx = x + Math.sin(t) * 0.12, sz = z + Math.cos(t) * 0.12; g.cyl(0.024, 0.02, 0.05, 6, sx, 0, sz, dk(WOOD, 0.75)); sitter(K, g, sx, sz, t + PI, c, m ? { y: 0.05, toast: 0.8, mug: 0xf2e8c8 } : { y: 0.05, table: true }); }
    parasol(g, x - 0.1, z - 0.1, 0.32, 0.13, RED, WHITE);
    for (const [dx, c, b] of [[-0.36, 0x3c7fd8, 0xf2783a], [-0.24, 0xf2c23a, 0xe85a9a]] as number[][]) { const h = g.sub(cx + 0.45 + dx + 0.12, zf + 0.23, 0.12); h.box(0.07, 0.01, 0.13, 0, 0.03, 0.03, c); h.add(new THREE.BoxGeometry(0.07, 0.01, 0.08), 0, 0.058, -0.06, c, false, 0, 0.75); for (const s of [-1, 1]) h.shell('tb', 0.006, 0.03, 0.12, s * 0.03, 0, 0.03, STEEL);
      h.shell('b', 0.05, 0.026, 0.06, 0, 0.042, -0.006, b); h.shell('b', 0.044, 0.022, 0.08, 0, 0.04, 0.06, 0x2a3448); h.shell('b', 0.032, 0.03, 0.032, 0, 0.074, -0.05, SKIN[0]); h.shell('b', 0.034, 0.012, 0.034, 0, 0.1, -0.054, 0x4a3426); h.box(0.034, 0.008, 0.006, 0, 0.092, -0.033, 0x1a1a20); } }
  // le mur de skis au pied de la tour, le plan des pistes
  f.box(0.36, 0.012, 0.016, 0.24, 0.2, -0.33, STEEL); for (const s of [-1, 1]) f.box(0.014, 0.21, 0.014, 0.24 + s * 0.17, 0, -0.33, STEEL);
  [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0xb45ad8, 0xff7ab8, 0x2ab8c8].forEach((c, k) => { const x = 0.105 + k * 0.045; f.add(new THREE.BoxGeometry(k % 3 === 2 ? 0.036 : 0.02, k % 3 === 2 ? 0.24 : 0.32, 0.006), x, k % 3 === 2 ? 0.12 : 0.155, -0.3, c, false, 0, -0.18); });
  { const g = f.sub(0.87, 0.5, -0.25); for (const s of [-1, 1]) g.box(0.014, 0.26, 0.014, s * 0.12, 0, 0, dk(WOOD, 0.7)); g.box(0.26, 0.17, 0.014, 0, 0.1, 0.004, 0x3f8ac8); const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute([-0.12, 0, 0, 0.12, 0, 0, 0.03, 0.14, 0, -0.12, 0, 0, 0.0, 0, 0, -0.07, 0.1, 0], 3)); g.add(m, 0, 0.108, 0.013, WHITE);
    for (const [x0, y0, x1, y1, c] of [[0.03, 0.235, 0.0, 0.17, 0x2a2a2e], [0.0, 0.17, 0.05, 0.115, 0x2a2a2e], [0.03, 0.235, 0.075, 0.14, 0xd84a3e], [-0.07, 0.2, -0.045, 0.15, 0x3c7fd8], [-0.045, 0.15, -0.08, 0.115, 0x3c7fd8]]) g.tube([x0, y0, 0.014], [x1, y1, 0.014], 0.003, c, false, 3); g.box(0.27, 0.012, 0.03, 0, 0.27, 0.008, dk(WOOD, 0.7)); }
  groomer(f, RED, DARK);
  lampPost(f, -0.93, 0.32, 0.3, DARK); lampPost(f, 0.94, 0.9, 0.3, DARK); lampPost(f, 0.36, -0.12, 0.3, DARK);
  f.cyl(0.005, 0.006, 0.62, 4, -0.93, 0, -0.06, STEEL); f.box(0.13, 0.08, 0.004, -0.862, 0.53, -0.06, TEAM_FLAG);
  fir(f, 0.42, -0.8, 1.5); fir(f, 0.86, -0.85, 1.1); for (const [x, z] of [[0.42, -0.8], [0.86, -0.85]]) f.cone(0.05, 0.07, 6, x, x < 0.5 ? 0.5 : 0.36, z, SNOW);
  if (K.far) far4(K.far(), ROOF, WOOD, RED, STONE);
}

/** « FONDUE » en néon : le D a ses coins coupés, pour ne pas se lire comme un O */
function fondue(f: Lean, x: number, y: number, z: number, s: number) {
  neonWord(f, 'FON UE', x, y, z, s, 0xffd24a, 0xff8a4a);
  const x0 = x + 0.045 * s, bar = (dx: number, dy: number, w: number, h: number, a = 0) => f.box(w * s, h * s, 0.01 * s, x0 + dx * s, y + dy * s, z, 0xff8a4a, 'neon', a);
  bar(-0.025, 0, 0.01, 0.08); bar(0.027, 0.02, 0.01, 0.04); bar(-0.004, 0, 0.034, 0.01); bar(-0.004, 0.07, 0.034, 0.01); bar(0.012, 0.004, 0.01, 0.024, -0.72); bar(0.028, 0.056, 0.01, 0.024, 0.72);
}

/** La gare du bas du télésiège, le moyeu de sa grande roue à `HUB` (alpine.ts y accroche ses câbles) ; la file et le coup de ski */
function lift(f: Lean, K: ModelKit, RED: number, DARK: number) {
  const [hx, hy, hz] = HUB;
  f.cyl(0.2, 0.22, 0.03, 12, hx, 0, hz, 0xb8b4ac); f.wall(0.205, 0.205, 0.008, 12, hx, 0.024, hz, 0xf2c23a); f.cyl(0.035, 0.05, 0.3, 8, hx, 0.03, hz, 0xd8dce2); f.cyl(0.03, 0.03, 0.09, 6, hx, 0.36, hz, DARK);
  { const piv = f.w(hx, hy, hz), g = f.on(K.turn(piv, [0, 1, 0], 0.5), piv); g.add(new THREE.TorusGeometry(0.13, 0.012, 4, 16).rotateX(PI / 2), hx, hy, hz, DARK); for (let k = 0; k < 3; k++) g.box(0.25, 0.009, 0.012, hx, hy - 0.004, hz, RED, false, 0, (k * PI) / 3); g.cyl(0.036, 0.036, 0.03, 8, hx, hy - 0.015, hz, 0xf2c23a); }
  // la coque du moteur, en goutte, et ses hublots
  f.add(new THREE.SphereGeometry(1, 12, 4, 0, PI * 2, 0, PI / 2).scale(0.2, 0.11, 0.26), hx, 0.43, hz, WHITE); f.add(new THREE.CylinderGeometry(1, 0.94, 0.03, 12).scale(0.202, 1, 0.262), hx, 0.42, hz, RED); for (const t of [0.5, -0.3, 1.3]) f.add(new THREE.CircleGeometry(0.02, 6), hx + Math.sin(t) * 0.186, 0.465, hz + Math.cos(t) * 0.24, LIT, true, 0, -0.5, t);
  f.box(0.1, 0.045, 0.012, hx, 0.5, hz + 0.16, 0x24304a); f.cyl(0.004, 0.004, 0.08, 4, hx, 0.53, hz, DARK); f.ball(0.013, hx, 0.62, hz, 0xffb040, true);
  // la cabine du machiniste, les portillons, la file sur ses skis ; celui qui se retourne, les skis sur l'épaule, et fait voler les bonnets
  { const g = f.sub(0.88, 0.18, -0.5); g.box(0.15, 0.09, 0.13, 0, 0, 0, RED); g.box(0.14, 0.08, 0.12, 0, 0.09, 0, LIT, true); for (const x of [-0.068, 0.068]) for (const z of [-0.058, 0.058]) g.shell('tb', 0.014, 0.08, 0.014, x, 0.09, z, WHITE); g.box(0.18, 0.02, 0.16, 0, 0.17, 0, DARK); g.box(0.16, 0.014, 0.14, 0, 0.19, 0, SNOW); }
  for (const x of [0.4, 0.55, 0.7]) { f.box(0.016, 0.1, 0.03, x, 0, 0.72, STEEL); f.box(0.08, 0.008, 0.008, x + 0.04, 0.08, 0.72, 0xf2c23a); f.plate(0.012, 0.012, 0.004, x, 0.084, 0.736, 0x5aff8a, 'neon'); }
  skier(f, K, 0.47, 0.8, PI, 0xf2c23a, 0xd84a3e); skier(f, K, 0.62, 0.8, PI - 0.15, 0x4fa860, 0x2a2a30);
  { const x = 0.3, z = 0.86, g = folk(K, f, x, z, -2.0, 0x8a4ab8, { legs: 0x2a3448, hair: 0xf2783a, R: [0.036, 0.165, 0.03], L: [-0.05, 0.1, 0.03] }); for (const [u, c] of [[0, 0xff7ab8], [0.014, 0xe05a98]]) g.add(new THREE.BoxGeometry(0.02, 0.007, 0.34), 0.04, 0.182 + u, -0.03, c, false, 0, 0.05); g.shell('b', 0.037, 0.02, 0.037, 0, 0.176, 0, 0xf2783a); }
  { const g = folk(K, f, 0.45, 0.93, -2.4, 0x3c7fd8, { legs: 0x3a3a44, hair: 0x5a3a24, L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03] }); g.ball(0.022, 0.0, 0.29, 0.03, 0xd84a3e, false, 1, 0.8, 1); g.ball(0.009, 0.004, 0.312, 0.03, WHITE); }
}

/** Le jardin des neiges : le canon qui fait la neige, le moniteur et ses canetons, le bonhomme à lunettes, celui qui a plongé */
function garden(f: Lean, K: ModelKit, RED: number) {
  // le canon jaune sur son trépied, son souffle de neige
  { const g = f.sub(-0.9, 0.52, 0.45); for (const t of [0, 2.1, 4.2]) g.tube([Math.sin(t) * 0.06, 0, Math.cos(t) * 0.06], [0, 0.1, 0], 0.006, STEEL, false, 4); g.add(new THREE.CylinderGeometry(0.05, 0.06, 0.13, 10, 1, true).rotateZ(-1.25), 0, 0.15, 0, 0xf2c23a); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 10).rotateZ(-1.25), 0.052, 0.167, 0, 0x3a3c42); g.add(new THREE.CylinderGeometry(0.053, 0.053, 0.012, 10, 1, true).rotateZ(-1.25), 0.06, 0.17, 0, WHITE);
    for (const [u, y, r] of [[0.11, 0.2, 0.016], [0.16, 0.235, 0.012], [0.2, 0.215, 0.018], [0.25, 0.22, 0.012], [0.29, 0.18, 0.014], [0.22, 0.17, 0.01]]) g.ball(r, u, y, (H(u * 100, 3) - 0.5) * 0.07, SNOW); K.smoke(...g.w(0.14, 0.2, 0), 3); }
  // le moniteur en rouge, qui se retourne ; quatre petits en file derrière lui, chasse-neige, comme des canetons
  skier(f, K, -0.2, 0.86, 1.9, 0xd8382c, WHITE, { wave: 0, hat: 0xd8382c });
  ([[-0.36, 0.86, 1.6, 0xf2c23a, 0x3c7fd8], [-0.49, 0.83, 1.3, 0x4fa860, 0xf2783a], [-0.61, 0.76, 1.1, 0xff7ab8, 0xf2c23a], [-0.71, 0.67, 0.8, 0x3c7fd8, 0x4fa860]] as number[][]).forEach(([x, z, r, c, h], k) => skier(f, K, x, z, r, c, h, { k: 0.62, poles: false, hat: h, legs: k % 2 ? 0x5a3a7a : 0x2a3448 }));
  // les piquets du slalom, l'arche de départ gonflable
  for (const [x, z, c] of [[-0.3, 0.7, 0xd84a3e], [-0.52, 0.68, 0x3c7fd8], [-0.62, 0.9, 0xd84a3e]] as number[][]) { f.cyl(0.004, 0.004, 0.12, 4, x, 0, z, c); f.box(0.045, 0.03, 0.003, x + 0.024, 0.085, z, c); }
  // le tas de neige, deux skis et deux bottes qui s'agitent : le reste du skieur est dessous
  heap(f, -0.32, 0.5, 0.13, 0.085, 0.1, 1); heap(f, -0.42, 0.47, 0.09, 0.055, 0.08, 2);
  for (const s of [-1, 1]) { const piv: V3 = [-0.3 + s * 0.022, 0.07, 0.52], draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); g.shell('b', 0.02, 0.07, 0.022, piv[0], piv[1], piv[2], 0x3c7fd8); g.box(0.024, 0.024, 0.034, piv[0], piv[1] + 0.07, piv[2] + 0.004, 0x2a2a30); g.box(0.017, 0.006, 0.17, piv[0], piv[1] + 0.094, piv[2] + 0.02, RED); }; if (K.fan) K.fan(draw, f.w(...piv), [1, 0, 0.3], 0.3, 1.1, s > 0 ? 0 : 2.4); else draw(f.p); }
  f.ball(0.02, -0.2, 0.02, 0.57, 0xd84a3e, false, 1, 0.7, 1);
  // le bonhomme de neige en lunettes de ski, écharpe et carotte
  { const g = f.sub(-0.74, 0.46, 0.5); g.ball(0.062, 0, 0.05, 0, SNOW, false, 1, 0.9, 1, 1); g.ball(0.043, 0, 0.126, 0, SNOW, false, 1, 1, 1, 1); g.box(0.058, 0.02, 0.01, 0, 0.128, 0.036, 0x2a2a30); g.box(0.048, 0.012, 0.004, 0, 0.132, 0.042, 0xff9a3a); g.add(new THREE.ConeGeometry(0.008, 0.045, 4).rotateX(PI / 2), 0, 0.116, 0.058, 0xf2783a); g.cyl(0.042, 0.046, 0.016, 8, 0, 0.088, 0, RED); g.box(0.018, 0.05, 0.008, 0.022, 0.05, 0.05, RED);
    for (const s of [-1, 1]) g.tube([s * 0.05, 0.075, 0], [s * 0.11, 0.12, 0.01], 0.004, C.darkwood, false, 3); g.cyl(0.02, 0.026, 0.03, 7, 0, 0.162, 0, 0x3c7fd8); }
}

/** La dameuse sur la piste, sa lame et ses phares, le velours qu'elle laisse derrière elle */
function groomer(f: Lean, RED: number, DARK: number) {
  const g = f.sub(0.68, -0.46, 0.2);
  for (let k = 0; k < 7; k++) g.add(new THREE.PlaneGeometry(0.012, 0.36).rotateX(-PI / 2), -0.105 + k * 0.035, 0.001, -0.21, 0xd4dfea);
  for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 8).scale(1, 1, 1).rotateZ(PI / 2), s * 0.1, 0.04, 0.09, DARK); g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 8).rotateZ(PI / 2), s * 0.1, 0.04, -0.11, DARK); g.shell('b', 0.07, 0.08, 0.2, s * 0.1, 0, -0.01, DARK); for (let k = 0; k < 5; k++) g.box(0.076, 0.006, 0.014, s * 0.1, 0.078, -0.09 + k * 0.042, STEEL); }
  g.box(0.16, 0.07, 0.24, 0, 0.05, -0.02, RED); g.box(0.15, 0.09, 0.11, 0, 0.12, 0.035, 0x9fd0e8); for (const x of [-0.07, 0.07]) for (const z of [-0.016, 0.086]) g.shell('tb', 0.012, 0.09, 0.012, x, 0.12, z, RED); g.box(0.17, 0.02, 0.13, 0, 0.21, 0.035, RED); g.box(0.1, 0.05, 0.09, 0, 0.12, -0.08, dk(RED, 0.8));
  g.ball(0.016, 0.05, 0.24, 0.02, 0xffa030, true); for (const x of [-0.055, 0.055]) g.plate(0.026, 0.018, 0.006, x, 0.21, 0.1, 0xfff4c8, true);
  for (const s of [-1, 1]) g.tube([s * 0.05, 0.06, 0.1], [s * 0.06, 0.04, 0.17], 0.008, STEEL, false, 4); g.add(new THREE.BoxGeometry(0.32, 0.075, 0.012), 0, 0.045, 0.185, 0xf2c23a, false, 0, -0.15); g.box(0.25, 0.03, 0.04, 0, 0.004, -0.19, DARK);
  heap(g, 0.0, 0.24, 0.17, 0.05, 0.07, 3);
}

function far4(q: Parts, ROOF: number, WOOD: number, RED: number, STONE: number) {
  const f = new Lean(q), cx = -0.42, cz = -0.5, W = 0.94, D = 0.6, Hh = 0.94, sl = Math.hypot(W / 2, Hh), a = Math.atan2(Hh, W / 2);
  ground(f, 0.34, 0.5, 0.6, 0.36, 0xc4c0b8, 5, -0.006, 10); ground(f, -0.46, 0.66, 0.5, 0.29, SNOW, 21, -0.002, 10); ground(f, 0.66, -0.52, 0.3, 0.42, SNOW, 23, -0.002, 10);
  q.gable(D - 0.04, Hh - 0.05, W - 0.08, cx, 0.012, cz, dk(WOOD, 0.7), PI / 2);
  for (const s of [-1, 1]) { f.add(new THREE.BoxGeometry(sl + 0.05, 0.03, D + 0.12), cx + s * (W / 4), Hh / 2, cz, ROOF, false, -s * a); f.add(new THREE.BoxGeometry(0.3, 0.03, D + 0.1), cx + s * 0.09, Hh * 0.84, cz, SNOW, false, -s * a); f.add(new THREE.BoxGeometry(0.1, 0.03, 0.44), cx + s * 0.292, Hh * 0.4, cz - 0.02, LIT, true, -s * a); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.41, 0, 0, 0.41, 0, 0, 0, 0.82, 0], 3)); f.add(g, cx, 0, cz + D / 2 - 0.01, LIT, true); } f.box(0.62, 0.1, 0.12, cx, 0.32, cz + D / 2 + 0.06, dk(WOOD, 0.9)); f.box(0.12, 0.15, 0.01, cx, 0, cz + D / 2, RED);
  f.box(0.2, 0.56, 0.2, 0.2, 0, -0.62, STONE); f.cyl(0.17, 0.125, 0.15, 9, 0.2, 0.58, -0.62, RED); f.cyl(0.165, 0.165, 0.014, 9, 0.2, 0.73, -0.62, CHEESE); f.box(0.34, 0.1, 0.03, 0.2, 0.43, -0.505, 0x3a3c42); f.box(0.28, 0.04, 0.004, 0.2, 0.46, -0.488, 0xffd24a, 'neon');
  f.cyl(0.2, 0.22, 0.03, 9, 0.55, 0, 0.45, 0xb8b4ac); f.cyl(0.035, 0.05, 0.4, 6, 0.55, 0.03, 0.45, 0xd8dce2); f.add(new THREE.SphereGeometry(1, 8, 3, 0, PI * 2, 0, PI / 2).scale(0.2, 0.11, 0.26), 0.55, 0.42, 0.45, WHITE); f.add(new THREE.CylinderGeometry(1, 1, 0.03, 9).scale(0.2, 1, 0.26), 0.55, 0.42, 0.45, RED);
  f.box(0.17, 0.2, 0.15, 0.88, 0, 0.18, RED); f.box(0.88, 0.024, 0.32, cx, -0.004, 0.03, WOOD); f.cone(0.16, 0.07, 6, -0.68, 0.3, 0.04, RED);
  { const g = f.sub(0.68, -0.46, 0.2); g.box(0.27, 0.08, 0.28, 0, 0, -0.01, 0x3a3c42); g.box(0.16, 0.16, 0.2, 0, 0.06, 0, RED); g.box(0.32, 0.07, 0.014, 0, 0.01, 0.185, 0xf2c23a); }
  [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860].forEach((c, k) => f.box(0.045, 0.29, 0.02, 0.12 + k * 0.08, 0, -0.31, c)); f.cone(0.16, 0.5, 6, 0.42, 0.05, -0.8, 0x3f6e4a); f.cone(0.12, 0.36, 6, 0.86, 0.04, -0.85, 0x3f6e4a); f.box(0.1, 0.1, 0.07, -0.9, 0.1, 0.52, 0xf2c23a); f.ball(0.07, -0.74, 0.06, 0.46, WHITE); f.ball(0.045, -0.74, 0.14, 0.46, WHITE); f.ball(0.12, -0.34, 0.01, 0.5, SNOW, false, 1.2, 0.7, 0.9); f.box(0.24, 0.16, 0.02, 0.87, 0.1, 0.5, 0x3f8ac8);
  for (const [x, z, y, c] of [[0.47, 0.8, 0.03, 0xf2c23a], [0.62, 0.8, 0.03, 0x4fa860], [0.3, 0.86, 0.03, 0x8a4ab8], [0.45, 0.93, 0.03, 0x3c7fd8], [-0.2, 0.86, 0.03, 0xd8382c], [-0.52, -0.14, 0.38, 0x3a8a6a], [-0.36, -0.14, 0.38, 0xf2c23a], [-0.6, 0.12, 0.05, 0x8a4ab8], [-0.76, -0.04, 0.05, 0xe86a4a]] as number[][]) blob(f, x, z, y, c);
  for (const [x, z, c] of [[-0.36, 0.86, 0xf2c23a], [-0.49, 0.83, 0x4fa860], [-0.61, 0.76, 0xff7ab8], [-0.71, 0.67, 0x3c7fd8]]) f.box(0.05, 0.1, 0.04, x, 0, z, c);
}

/* ---------------------------------------- Âge futuriste : la station d'altitude ---------------------------------------- */
/** Piste en ruban : la neige dessus, le dessous givré, deux rives de néon ; `path` : le milieu et le côté gauche de chaque pas */
function run(f: Lean, path: { p: THREE.Vector3; l: THREE.Vector3 }[], w: number, neon: number, rim = 0.016) {
  const top: number[] = [], low: number[] = [], edge: number[] = [], P = (q: THREE.Vector3) => [q.x, q.y, q.z];
  const at = path.map(({ p, l }, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].p.clone().sub(path[Math.max(0, i - 1)].p).normalize(), n = t.clone().cross(l).normalize(), a = p.clone().addScaledVector(l, w / 2), b = p.clone().addScaledVector(l, -w / 2);
    return { a, b, n, a1: a.clone().addScaledVector(n, rim), b1: b.clone().addScaledVector(n, rim), a0: a.clone().addScaledVector(n, -0.014), b0: b.clone().addScaledVector(n, -0.014) };
  });
  const quad = (o: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => o.push(...P(a), ...P(b), ...P(c), ...P(a), ...P(c), ...P(d));
  for (let i = 0; i < at.length - 1; i++) {
    const u = at[i], v = at[i + 1];
    quad(top, u.b, v.b, v.a, u.a); quad(low, u.a0, v.a0, v.b0, u.b0);
    quad(edge, u.a, v.a, v.a1, u.a1); quad(edge, u.b1, v.b1, v.b, u.b); quad(edge, u.a1, v.a1, v.a0, u.a0); quad(edge, u.b0, v.b0, v.b1, u.b1);
  }
  const put = (o: number[], c: number, glow: false | 'neon' = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); f.add(g, 0, 0, 0, c, glow); };
  put(top, SNOW); put(low, 0xb4c4d6); put(edge, neon, 'neon');
}
/** Le looping : centre, rayon, d'où il part et où il ressort (z) */
const LOOP = { x: -0.18, y: 0.375, r: 0.35, z0: -0.04, z1: 0.14 };
/** La piste de la capsule à l'arrivée : la descente en virage relevé, le tour complet, la sortie. `n` : les pas */
function descent(n: number): { p: THREE.Vector3; l: THREE.Vector3 }[] {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), out: { p: THREE.Vector3; l: THREE.Vector3 }[] = [], UP = V(0, 1, 0), y0 = LOOP.y - LOOP.r;
  const arc = (pts: THREE.Vector3[], m: number, bank: number) => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); for (let i = 0; i <= m; i++) { const u = i / m, l = UP.clone().cross(c.getTangentAt(u).setY(0).normalize()); l.y = Math.sin(u * PI) * bank; out.push({ p: c.getPointAt(u), l: l.normalize() }); } };
  arc([V(-0.3, 0.8, -0.66), V(0.08, 0.72, -0.72), V(0.46, 0.52, -0.66), V(0.76, 0.34, -0.46), V(0.76, 0.2, -0.2), V(0.5, 0.09, -0.05), V(0.18, y0 + 0.01, LOOP.z0), V(LOOP.x, y0, LOOP.z0)], n, 0.5);
  for (let i = 1; i < n * 1.4; i++) { const u = i / (n * 1.4), a = u * PI * 2; out.push({ p: V(LOOP.x - Math.sin(a) * LOOP.r, LOOP.y - Math.cos(a) * LOOP.r, LOOP.z0 + (LOOP.z1 - LOOP.z0) * u), l: V(0, 0, 1) }); }
  arc([V(LOOP.x, y0, LOOP.z1), V(-0.5, 0.02, 0.15), V(-0.8, 0.012, 0.3), V(-0.86, 0.01, 0.55), V(-0.7, 0.008, 0.78)], Math.round(n * 0.6), 0);
  return out;
}
/** Yéti : fourrure blanche, face bleue, longs bras ; `score` : la note qu'il lève */
function yeti(f: Lean, x: number, z: number, ry: number, k: number, score: string, scarf: number, neon: number) {
  const g = f.sub(x, z, ry, k), FUR = 0xe8eef4, FACE = 0x7ab0d8;
  for (const s of [-1, 1]) { g.box(0.05, 0.06, 0.055, s * 0.036, 0, 0, dk(FUR, 0.9)); g.box(0.054, 0.018, 0.075, s * 0.036, 0, 0.014, FACE); }
  g.add(new THREE.CylinderGeometry(0.052, 0.082, 0.14, 7), 0, 0.12, 0, FUR); g.add(new THREE.CylinderGeometry(0.09, 0.098, 0.03, 7, 1, true), 0, 0.07, 0, dk(FUR, 0.94));
  g.ball(0.058, 0, 0.215, 0, FUR, false, 1, 0.95, 0.95); g.add(new THREE.ConeGeometry(0.022, 0.04, 4), 0, 0.276, 0, FUR); g.box(0.06, 0.05, 0.02, 0, 0.186, 0.044, FACE); for (const s of [-1, 1]) g.box(0.012, 0.014, 0.004, s * 0.014, 0.214, 0.055, 0x1e2a48); g.box(0.034, 0.01, 0.004, 0, 0.194, 0.055, WHITE); for (const s of [-1, 1]) g.box(0.012, 0.022, 0.012, s * 0.05, 0.24, 0, dk(FUR, 0.86));
  g.cyl(0.056, 0.06, 0.022, 8, 0, 0.158, 0, scarf); g.box(0.024, 0.06, 0.01, 0.03, 0.1, 0.066, scarf);
  g.tube([-0.05, 0.15, 0], [-0.085, 0.05, 0.03], 0.02, FUR, false, 5); g.ball(0.022, -0.086, 0.044, 0.032, FACE);
  g.tube([0.05, 0.15, 0], [0.1, 0.26, 0.035], 0.02, FUR, false, 5); g.ball(0.022, 0.1, 0.268, 0.036, FACE); g.cyl(0.004, 0.004, 0.06, 4, 0.1, 0.28, 0.036, STEEL);
  g.box(0.12, 0.1, 0.012, 0.1, 0.33, 0.036, 0x22283a); neonWord(sign(g), score, 0.1, 0.35, 0.045, 0.72, neon, neon);
}
/** Bulle à dormir : la coque, le lit et son dormeur en bonnet, les arceaux de verre */
function pod(f: Lean, x: number, y: number, z: number, ry: number, quilt: number, neon: number) {
  const g = up(f, y).sub(x, z, ry), r = 0.092;
  g.add(new THREE.SphereGeometry(r, 9, 3, 0, PI * 2, PI / 2, PI / 2).scale(1, 0.62, 1), 0, 0, 0, WHITE); g.add(new THREE.TorusGeometry(r, 0.006, 3, 12).rotateX(PI / 2), 0, 0, 0, neon, 'neon');
  for (const a of [0, PI / 2]) g.add(new THREE.TorusGeometry(r, 0.0028, 3, 9, PI).rotateY(a), 0, 0, 0, 0xc8e4f4);
  g.box(0.075, 0.02, 0.13, 0, 0.0, 0, 0xf0ead8); g.box(0.078, 0.022, 0.085, 0, 0.012, 0.022, quilt); g.box(0.05, 0.014, 0.03, 0, 0.02, -0.045, WHITE); g.box(0.03, 0.026, 0.03, 0, 0.03, -0.042, SKIN[0]); g.add(new THREE.ConeGeometry(0.018, 0.05, 5).rotateX(-1.3), 0, 0.044, -0.07, quilt);
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0x3ae0ff, 0x7affc0, 0xb48aff][v], HOT = [0xff5ab8, 0xff9a3a, 0x4ad8ff][v], ACC = [0x2f6ab8, 0x2f8a6a, 0x6a4ab8][v], SHELL = 0xf0f3f7, DARK = 0x2a3042, GLASS = 0xbfe6f8;
  ground(f, -0.42, 0.46, 0.54, 0.44, SNOW, 31, -0.004); ground(f, 0.5, 0.52, 0.45, 0.4, 0xc4ccd6, 35, -0.006); ground(f, -0.46, -0.58, 0.36, 0.32, 0xc4ccd6, 37, -0.006);
  // la capsule : une coque blanche en haut de son mât, sa baie allumée tout autour, le balcon d'où part la piste, l'ascenseur
  const cx = -0.5, cz = -0.6, cy = 0.88;
  f.cyl(0.1, 0.14, 0.05, 10, cx, 0, cz, SHELL); f.cyl(0.05, 0.075, 0.72, 9, cx, 0.05, cz, SHELL); for (const y of [0.18, 0.44, 0.7]) f.wall(0.076 - y * 0.034, 0.078 - y * 0.034, 0.014, 9, cx, y, cz, NEON, 'neon');
  const hull = (t0: number, t1: number, k: number, c: number, glow: false | true | 'neon' = false, seg = 14, rows = 2) => f.add(new THREE.SphereGeometry(1, seg, rows, 0, PI * 2, t0, t1 - t0).scale(0.31 * k, 0.15 * k, 0.25 * k), cx, cy, cz, c, glow);
  hull(0, PI * 0.36, 1, SHELL, false, 14, 3); hull(PI * 0.36, PI * 0.54, 0.985, LIT, true); hull(PI * 0.54, PI, 1, SHELL, false, 14, 3); hull(PI * 0.545, PI * 0.575, 1.02, NEON, 'neon', 14, 1);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2 + 0.22; f.add(new THREE.BoxGeometry(0.01, 0.09, 0.01), cx + Math.sin(a) * 0.305, cy + 0.026, cz + Math.cos(a) * 0.246, SHELL); }
  f.cyl(0.1, 0.13, 0.03, 10, cx, cy + 0.135, cz, ACC); f.add(new THREE.SphereGeometry(0.07, 8, 3, 0, PI * 2, 0, PI / 2), cx, cy + 0.163, cz, GLASS, true); f.cyl(0.004, 0.006, 0.2, 4, cx - 0.12, cy + 0.12, cz, STEEL); f.box(0.11, 0.07, 0.004, cx - 0.062, cy + 0.25, cz, TEAM_FLAG);
  // l'enseigne devant la baie, et le guetteur au balcon qui donne le départ
  neonWord(sign(f), 'SKI', cx, cy - 0.125, cz + 0.225, 0.95, HOT, HOT); f.box(0.27, 0.01, 0.012, cx, cy - 0.045, cz + 0.222, DARK); for (const s of [-1, 1]) f.box(0.008, 0.06, 0.008, cx + s * 0.1, cy - 0.04, cz + 0.215, DARK);
  f.box(0.2, 0.016, 0.2, -0.27, 0.775, -0.66, SHELL); f.box(0.2, 0.012, 0.008, -0.27, 0.86, -0.565, NEON, 'neon'); for (const x of [-0.36, -0.18]) f.shell('tb', 0.008, 0.075, 0.008, x, 0.79, -0.565, STEEL);
  { const g = up(f, 0.79); folk(K, g, -0.3, -0.6, 1.1, HOT, { legs: DARK, hair: 0x2a2a2e, work: { s: 1, amp: 0.6, freq: 0.5, axis: [1, 0, 0], tool: (h, w) => h.box(0.05, 0.04, 0.004, w[0] + 0.02, w[1] + 0.01, w[2], NEON) }, R: [0.05, 0.2, 0.05] }); }
  // l'ascenseur de verre le long du mât, et les trois bulles où l'on dort, accrochées au-dessus du vide
  f.box(0.075, 0.11, 0.075, cx + 0.02, 0.27, cz + 0.105, GLASS, true); f.box(0.085, 0.014, 0.085, cx + 0.02, 0.38, cz + 0.105, ACC); f.box(0.085, 0.014, 0.085, cx + 0.02, 0.258, cz + 0.105, ACC); for (const s of [-1, 1]) f.box(0.006, 0.7, 0.006, cx + 0.02 + s * 0.03, 0.02, cz + 0.064, NEON, 'neon');
  for (const [a, y, c] of [[-1.15, 0.36, HOT], [1.5, 0.52, 0xf2c23a], [-0.5, 0.6, 0x5ad08a]] as number[][]) { const x = cx + Math.sin(a) * 0.25, z = cz + Math.cos(a) * 0.25; f.tube([cx + Math.sin(a) * 0.05, y - 0.1, cz + Math.cos(a) * 0.05], [x, y - 0.045, z], 0.012, SHELL); pod(f, x, y, z, 0.5, c, NEON); }
  neonWord(sign(f), 'ZZZ', cx - 0.23, 0.5, cz + 0.14, 0.34, NEON, NEON);
  // la piste, ses pylônes, les skieurs qui la descendent ; dans le looping, quatre qui tournent sans fin
  const path = descent(18); run(f, path, 0.15, NEON);
  for (const i of [3, 7, 11]) { const q = path[i].p; f.tube([q.x, 0, q.z], [q.x, q.y - 0.02, q.z], 0.013, SHELL, false, 6); f.cyl(0.035, 0.045, 0.02, 7, q.x, 0, q.z, DARK); }
  for (const [i, c, h] of [[5, 0xf2c23a, HOT], [9, 0xe85a4a, 0xf2c23a]] as number[][]) { const { p: q } = path[i], t = path[i + 1].p.clone().sub(q); tilted(f, q.x, q.y + 0.003, q.z, Math.atan2(t.x, t.z) - PI / 2, Math.asin(t.y / t.length()), (g) => skier(g, K, 0, 0, PI / 2, c, h, { hat: h, legs: DARK })); }
  { const piv = f.w(LOOP.x, LOOP.y, (LOOP.z0 + LOOP.z1) / 2), g = f.on(K.turn(piv, [0, 0, 1], -0.2), piv); [0xe85a4a, 0xf2c23a, 0x5ad08a, 0xb48aff].forEach((c, k) => { const a = (k * PI) / 2 + 0.4, r = LOOP.r - 0.004; tilted(g, LOOP.x - Math.sin(a) * r, LOOP.y - Math.cos(a) * r, (LOOP.z0 + LOOP.z1) / 2 + (k % 2 ? 0.012 : -0.012), 0, -a, (h) => skier(h, { ...K, fan: undefined }, 0, 0, -PI / 2, c, k % 2 ? HOT : ACC, { hat: k % 2 ? HOT : ACC, legs: DARK, poles: false })); }); }
  for (const s of [-1, 1]) { f.tube([LOOP.x + s * 0.3, 0, 0.05], [LOOP.x + s * (LOOP.r + 0.012), LOOP.y, 0.05], 0.013, SHELL, false, 6); f.cyl(0.035, 0.045, 0.02, 7, LOOP.x + s * 0.3, 0, 0.05, DARK); }
  // l'arrivée : l'arche, celui qui lève les bras, celui qui a fini dans le tas ; le jury de yétis et le robot qui note sec
  { const g = f.sub(-0.86, 0.5, 0.1); for (const s of [-1, 1]) g.box(0.016, 0.24, 0.03, s * 0.1, 0, 0, DARK); g.box(0.22, 0.06, 0.03, 0, 0.24, 0, DARK); for (let k = 0; k < 6; k++) g.plate(0.03, 0.02, 0.004, -0.085 + k * 0.034, 0.25 + (k % 2) * 0.02, 0.016, WHITE); g.box(0.22, 0.008, 0.034, 0, 0.3, 0, HOT, 'neon'); }
  { const g = folk(K, f, -0.76, 0.72, 0.7, 0x4ad8ff, { y: 0.02, legs: DARK, L: [-0.07, 0.24, 0], work: { s: 1, amp: 0.4, freq: 1.2, axis: [0, 0, 1] }, R: [0.07, 0.24, 0] }); g.shell('b', 0.037, 0.02, 0.037, 0, 0.19, 0, 0xf2c23a); skis(g, HOT, 0.014); }
  heap(f, -0.52, 0.87, 0.11, 0.07, 0.08, 1); for (const s of [-1, 1]) { f.tube([-0.52 + s * 0.02, 0.05, 0.87], [-0.52 + s * 0.055, 0.13, 0.88], 0.012, DARK, false, 4); f.add(new THREE.BoxGeometry(0.016, 0.006, 0.14), -0.52 + s * 0.055, 0.145, 0.88, 0xf2c23a, false, s * 0.3, -0.5); }
  yeti(f, -0.52, 0.5, 0.35, 0.95, '10', HOT, 0xffe04a); yeti(f, -0.32, 0.56, 0.35, 0.66, '9', 0xf2c23a, 0x7aff9a);
  { const g = f.sub(-0.13, 0.52, 0.3); g.cyl(0.03, 0.045, 0.05, 8, 0, 0, 0, DARK); g.cyl(0.036, 0.03, 0.08, 8, 0, 0.05, 0, SHELL); g.box(0.07, 0.05, 0.05, 0, 0.14, 0, SHELL); g.plate(0.05, 0.016, 0.004, 0, 0.158, 0.026, 0xff5a4a, 'neon'); g.tube([0.034, 0.11, 0], [0.07, 0.19, 0.02], 0.007, STEEL, false, 4); g.box(0.08, 0.07, 0.01, 0.075, 0.2, 0.024, 0x22283a); neonWord(sign(g), '2', 0.075, 0.212, 0.031, 0.55, 0xff5a4a, 0xff5a4a); }
  lift5(f, K, SHELL, DARK, NEON, HOT, ACC);
  igloo(f, K, NEON, HOT, DARK);
  fir(f, 0.88, -0.8, 1.1, 0x3f7a6a); fir(f, 0.3, -0.36, 1.2, 0x3f7a6a); fir(f, -0.9, -0.12, 0.9, 0x3f7a6a); for (const [x, z, k] of [[0.88, -0.8, 1.1], [0.3, -0.36, 1.2], [-0.9, -0.12, 0.9]]) f.cone(0.034 * k, 0.05 * k, 6, x, 0.33 * k, z, SNOW);
  if (K.far) far5(K.far(), NEON, HOT, ACC);
}
/** La gare du bas : la roue sur sa colonne d'anneaux, et l'hologramme du sommet qui tourne avec elle ; la file en planches volantes */
function lift5(f: Lean, K: ModelKit, SHELL: number, DARK: number, NEON: number, HOT: number, ACC: number) {
  const [hx, hy, hz] = HUB;
  f.cyl(0.2, 0.23, 0.03, 12, hx, 0, hz, SHELL); f.wall(0.212, 0.212, 0.008, 14, hx, 0.02, hz, NEON, 'neon'); f.cyl(0.032, 0.05, 0.31, 8, hx, 0.03, hz, SHELL); for (const y of [0.08, 0.15, 0.22]) f.wall(0.052, 0.052, 0.008, 9, hx, y, hz, NEON, 'neon');
  const piv = f.w(hx, hy, hz), g = f.on(K.turn(piv, [0, 1, 0], 0.4), piv);
  g.add(new THREE.TorusGeometry(0.13, 0.013, 4, 16).rotateX(PI / 2), hx, hy, hz, DARK); for (let k = 0; k < 3; k++) g.box(0.25, 0.009, 0.012, hx, hy - 0.004, hz, ACC, false, 0, (k * PI) / 3);
  f.cyl(0.03, 0.03, 0.09, 6, hx, 0.36, hz, DARK); f.cyl(0.22, 0.17, 0.035, 14, hx, 0.43, hz, SHELL); f.wall(0.225, 0.225, 0.01, 14, hx, 0.452, hz, HOT, 'neon'); f.cyl(0.12, 0.12, 0.012, 12, hx, 0.465, hz, DARK);
  const M: V3[] = [[-0.1, 0.5, 0.03], [-0.045, 0.6, 0], [-0.015, 0.565, 0], [0.03, 0.68, 0], [0.105, 0.5, -0.03]]; // les arêtes du sommet, en lumière
  for (const a of [0, PI / 2]) for (let k = 0; k < 4; k++) { const [x0, y0, z0] = M[k], [x1, y1, z1] = M[k + 1], c = Math.cos(a), s = Math.sin(a); g.tube([hx + x0 * c + z0 * s, y0, hz - x0 * s + z0 * c], [hx + x1 * c + z1 * s, y1, hz - x1 * s + z1 * c], 0.004, NEON, 'neon', 3); }
  for (const [x, z, r, c, b] of [[0.42, 0.8, 2.9, 0xf2c23a, HOT], [0.57, 0.84, 3.2, 0x5ad08a, ACC], [0.72, 0.8, 3.4, 0xe85a4a, 0xf2c23a]] as number[][]) { // une planche volante sous les pieds, sa lueur au sol
    const q = folk(K, f, x, z, r, c, { y: 0.045, legs: DARK, L: [-0.06, 0.15, 0], R: [0.06, 0.15, 0] }); q.shell('b', 0.037, 0.02, 0.037, 0, 0.215, 0, b); q.box(0.034, 0.011, 0.005, 0, 0.197, 0.0165, 0x2a2a30); q.box(0.05, 0.01, 0.19, 0, 0.034, 0, b); q.add(new THREE.PlaneGeometry(0.04, 0.15).rotateX(-PI / 2), 0, 0.001, 0, NEON, 'neon'); }
}
/** Le bar-igloo : les blocs de glace, l'enseigne, le chocolat chaud, le saint-bernard robot et son plateau */
function igloo(f: Lean, K: ModelKit, NEON: number, HOT: number, DARK: number) {
  const x = 0.2, z = 0.56, R = 0.155; // (l'entrée regarde vers +z)
  for (let j = 0; j < 4; j++) { const t0 = (j * PI) / 8.4, t1 = ((j + 1) * PI) / 8.4, g = new THREE.CylinderGeometry(Math.cos(t1) * R, Math.cos(t0) * R, (Math.sin(t1) - Math.sin(t0)) * R, 11, 1, true, j * 0.25); f.add(g, x, ((Math.sin(t1) + Math.sin(t0)) / 2) * R, z, j % 2 ? 0xd4e8f4 : 0xeaf4fa); } f.cyl(0.03, 0.045, 0.012, 8, x, R * 0.985, z, 0xeaf4fa);
  f.add(new THREE.CylinderGeometry(0.066, 0.066, 0.08, 9, 1, true, PI / 2, PI).rotateX(PI / 2), x, 0.05, z + 0.16, 0xd4e8f4); f.add(new THREE.RingGeometry(0.05, 0.068, 9, 1, 0, PI), x, 0.05, z + 0.2, 0xeaf4fa); f.box(0.1, 0.05, 0.004, x, 0, z + 0.166, LIT, true); f.add(new THREE.CircleGeometry(0.05, 9, 0, PI), x, 0.05, z + 0.17, LIT, true); for (const s of [-1, 1]) f.box(0.016, 0.05, 0.08, x + s * 0.059, 0, z + 0.16, 0xeaf4fa);
  neonWord(sign(f), 'BAR', x, 0.135, z + 0.2, 0.62, HOT, HOT);
  { const g = folk(K, f, x - 0.13, z + 0.25, 0.9, 0x8a4ab8, { legs: DARK, hair: 0xd8b060, long: true, R: [0.03, 0.13, 0.055], L: [-0.03, 0.13, 0.055] }); g.cyl(0.012, 0.01, 0.022, 6, 0, 0.122, 0.062, HOT); K.smoke(...g.w(0, 0.18, 0.062), 3); }
  { const g = f.sub(x + 0.1, z + 0.3, -1.9), S = 0xf0f3f7; g.box(0.13, 0.05, 0.055, 0, 0.05, 0, S); g.box(0.05, 0.046, 0.046, 0.085, 0.085, 0, S); g.box(0.026, 0.022, 0.03, 0.12, 0.086, 0, DARK); g.box(0.004, 0.012, 0.036, 0.111, 0.114, 0, NEON, 'neon'); for (const u of [-0.045, 0.045]) for (const s of [-1, 1]) { g.box(0.014, 0.05, 0.014, u, 0, s * 0.02, 0x9aa4b4); } for (const s of [-1, 1]) g.box(0.02, 0.034, 0.008, 0.08, 0.1, s * 0.027, 0xb8723a);
    g.box(0.09, 0.006, 0.07, -0.01, 0.108, 0, DARK); for (const u of [-0.03, 0.012]) g.cyl(0.012, 0.009, 0.022, 6, u, 0.114, 0, HOT); g.add(new THREE.CylinderGeometry(0.013, 0.013, 0.03, 7).rotateX(PI / 2), 0.1, 0.058, 0, 0xb8723a); g.tube([-0.065, 0.09, 0], [-0.1, 0.13, 0], 0.004, NEON, 'neon', 4); }
}
function far5(q: Parts, NEON: number, HOT: number, ACC: number) {
  const f = new Lean(q), cx = -0.5, cz = -0.6, cy = 0.88, SHELL = 0xf0f3f7;
  ground(f, -0.42, 0.46, 0.54, 0.44, SNOW, 31, -0.004, 10); ground(f, 0.5, 0.52, 0.45, 0.4, 0xc4ccd6, 35, -0.006, 10);
  f.cyl(0.05, 0.1, 0.78, 6, cx, 0, cz, SHELL); const hull = (t0: number, t1: number, c: number, glow = false, rows = 1) => f.add(new THREE.SphereGeometry(1, 9, rows, 0, PI * 2, t0, t1 - t0).scale(0.31, 0.15, 0.25), cx, cy, cz, c, glow);
  hull(0, PI * 0.36, SHELL, false, 2); hull(PI * 0.36, PI * 0.54, LIT, true); hull(PI * 0.54, PI, SHELL, false, 2); f.cyl(0.1, 0.13, 0.04, 7, cx, cy + 0.135, cz, ACC); f.box(0.24, 0.06, 0.004, cx, cy - 0.11, cz + 0.23, HOT, 'neon');
  run(f, descent(9), 0.15, NEON);
  for (const [a, y, c] of [[-1.15, 0.36, HOT], [1.5, 0.52, 0xf2c23a], [-0.5, 0.6, 0x5ad08a]] as number[][]) { const x = cx + Math.sin(a) * 0.25, z = cz + Math.cos(a) * 0.25; f.ball(0.085, x, y - 0.01, z, SHELL, false, 1, 0.6, 1); f.box(0.07, 0.03, 0.08, x, y + 0.02, z, c); }
  f.cyl(0.2, 0.23, 0.03, 8, 0.55, 0, 0.45, SHELL); f.cyl(0.032, 0.05, 0.4, 5, 0.55, 0.03, 0.45, SHELL); f.cyl(0.22, 0.17, 0.04, 9, 0.55, 0.43, 0.45, SHELL); f.wall(0.225, 0.225, 0.014, 9, 0.55, 0.45, 0.45, HOT, 'neon');
  f.add(new THREE.SphereGeometry(0.155, 8, 3, 0, PI * 2, 0, PI / 2), 0.2, 0, 0.56, 0xe0eef6); f.box(0.1, 0.09, 0.05, 0.2, 0, 0.73, LIT, true); f.box(0.15, 0.05, 0.01, 0.2, 0.135, 0.76, HOT, 'neon');
  for (const [x, z, k] of [[-0.52, 0.5, 1], [-0.32, 0.56, 0.7]]) { f.cyl(0.04 * k, 0.08 * k, 0.24 * k, 6, x, 0, z, 0xe8eef4); f.box(0.12 * k, 0.1 * k, 0.01, x + 0.1 * k, 0.33 * k, z + 0.03, 0x22283a); }
  for (const [x, z, y, c] of [[-0.76, 0.72, 0.03, 0x4ad8ff], [0.42, 0.8, 0.05, 0xf2c23a], [0.57, 0.84, 0.05, 0x5ad08a], [0.72, 0.8, 0.05, 0xe85a4a], [0.07, 0.81, 0.04, 0x8a4ab8]] as number[][]) blob(f, x, z, y, c);
  for (const [x, z, k] of [[0.88, -0.8, 1.1], [0.3, -0.36, 1.2], [-0.9, -0.12, 0.9]]) f.cone(0.1 * k, 0.36 * k, 5, x, 0.04 * k, z, 0x3f7a6a);
}
