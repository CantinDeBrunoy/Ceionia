import * as THREE from 'three';
import { hash2 } from '../../../core/rng';
import { Fr, K, P0, P1, P5, dark } from './kit';

/**
 * La vie autour des bâtiments des Mahina : bêtes, filets, linge, calebasses, hamacs, planches de surf, jardins, chemins.
 * Les modèles européens en sont pleins (pots, fleurs, charrettes, bancs) : un modèle mahina doit l'être autant. Petits
 * objets communs à toutes les vagues, posés dans le repère local `Fr`
 */

/** Cochon (les cochons noirs et roux des îles) */
export function pig(F: Fr, u: number, w: number, ry = 0, c = 0x5a3e34) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.4, 0.85, 0.9), 0, 0.034, 0, c);
  G.add(new THREE.IcosahedronGeometry(0.018, 0).scale(1.1, 1, 1), 0.044, 0.038, 0, c);
  G.box(0.01, 0.01, 0.012, 0.062, 0.032, 0, dark(c, 1.25));
  for (const [a, b] of [[-0.022, -0.012], [-0.022, 0.012], [0.022, -0.012], [0.022, 0.012]]) G.box(0.008, 0.02, 0.008, a, 0, b, dark(c, 0.7));
}

/** Poule ou coq : corps, queue relevée, crête rouge */
export function hen(F: Fr, u: number, w: number, ry = 0, c = 0xa8643a) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.IcosahedronGeometry(0.014, 0).scale(1.2, 1, 0.9), 0, 0.02, 0, c);
  G.box(0.008, 0.018, 0.012, -0.016, 0.024, 0, dark(c, 0.6));
  G.sphere(0.008, 0.014, 0.034, 0, c);
  G.box(0.006, 0.006, 0.003, 0.016, 0.042, 0, 0xc8302a);
  G.box(0.003, 0.012, 0.003, 0, 0, 0, 0xd8a040);
}

/** Chien couché ou debout */
export function dog(F: Fr, u: number, w: number, ry = 0, c = 0xc8a070, lying = false) {
  const G = F.sub(u, 0, w, ry), y = lying ? 0.012 : 0.028;
  G.box(0.06, 0.022, 0.024, 0, y, 0, c);
  G.box(0.022, 0.022, 0.02, 0.036, y + 0.01, 0, c);
  G.box(0.012, 0.008, 0.012, 0.052, y + 0.012, 0, dark(c, 0.8));
  G.box(0.022, 0.006, 0.006, -0.036, y + 0.016, 0, c, 0, false, 0.6);
  if (!lying) for (const [a, b] of [[-0.022, -0.008], [-0.022, 0.008], [0.022, -0.008], [0.022, 0.008]]) G.box(0.007, 0.028, 0.007, a, 0, b, dark(c, 0.85));
}

/** Filet de pêche qui sèche sur deux perches, ses flotteurs */
export function fishNet(F: Fr, u: number, w: number, ry = 0, len = 0.2) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) G.cyl(0.005, 0.006, 0.13, 4, (s * len) / 2, 0, 0, P0.postD);
  G.box(len, 0.004, 0.004, 0, 0.125, 0, P0.postD);
  G.add(new THREE.BoxGeometry(len * 0.92, 0.09, 0.003).translate(0, -0.045, 0), 0, 0.125, 0.002, 0x4a4238, 0, false, 0, 0.12);
  for (let k = 0; k < 5; k++) G.sphere(0.007, -len * 0.4 + k * len * 0.2, 0.118, 0.006, 0xece4d2);
}

/** Corde à linge (pareos, tapa) entre deux perches */
export function clothesLine(F: Fr, u: number, w: number, ry = 0, len = 0.24, cols = [0xd8484a, 0xf4f0e8, 0x3e6aa8, 0xe0b04a]) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) G.cyl(0.004, 0.005, 0.14, 4, (s * len) / 2, 0, 0, P0.postD);
  G.box(len, 0.002, 0.002, 0, 0.136, 0, 0xe8e0d0);
  cols.forEach((c, i) => G.box(0.04, 0.05 + (i % 2) * 0.015, 0.003, -len / 2 + ((i + 0.7) * len) / (cols.length + 0.4), 0.135 - 0.05 - (i % 2) * 0.015, 0, c));
}

/** Calebasses (ipu) posées par terre */
export function gourds(F: Fr, u: number, w: number, n = 3, seed = 1) {
  for (let k = 0; k < n; k++) {
    const a = k * 2.3, x = u + Math.cos(a) * 0.025 * Math.min(k, 1), z = w + Math.sin(a) * 0.025 * Math.min(k, 1), s = 0.8 + hash2(k, 7, seed) * 0.4;
    F.sphere(0.016 * s, x, 0.014 * s, z, k % 2 ? 0xb8904a : 0xa07a3a, 0.95);
    F.cyl(0.005, 0.006, 0.014 * s, 4, x, 0.026 * s, z, 0x8a6a34);
  }
}

/** Nattes de pandanus roulées, couchées les unes contre les autres */
export function rolledMats(F: Fr, u: number, w: number, ry = 0, n = 3) {
  for (let k = 0; k < n; k++) F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6).rotateZ(Math.PI / 2), u, 0.014 + (k === 2 ? 0.024 : 0), w + (k === 2 ? 0 : (k - 0.5) * 0.03), k % 2 ? P1.mat : dark(P1.mat, 0.88), ry);
}

/** Hamac tendu entre deux poteaux (ou deux palmiers, posts: false) */
export function hammock(F: Fr, u: number, w: number, ry = 0, len = 0.22, c = 0xd8484a, posts = true) {
  const G = F.sub(u, 0, w, ry);
  if (posts) for (const s of [-1, 1]) G.cyl(0.006, 0.007, 0.12, 4, (s * len) / 2, 0, 0, P0.postD);
  G.box(len * 0.36, 0.004, 0.05, 0, 0.055, 0, c);
  for (const s of [-1, 1]) G.add(new THREE.BoxGeometry(len * 0.34, 0.004, 0.05), s * len * 0.3, 0.08, 0, s > 0 ? c : dark(c, 0.9), 0, false, s * 0.42);
}

/** Planches de surf appuyées contre un mur ou un râtelier, leurs bandes */
export function surfboards(F: Fr, u: number, w: number, ry = 0, n = 3, cols = [0xf4f0e8, 0xe0b04a, 0x3e6aa8, 0xd8786c]) {
  const G = F.sub(u, 0, w, ry);
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * 0.03;
    G.add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6).scale(1, 1, 0.22).translate(0, 0.08, 0), x, 0, 0, cols[k % cols.length], 0, false, 0, -0.25);
    G.add(new THREE.BoxGeometry(0.005, 0.15, 0.004).translate(0, 0.08, 0.0035), x, 0, 0, dark(cols[k % cols.length], 0.6), 0, false, 0, -0.25);
  }
}

/** Chemin de pierres plates le long d'une suite de points */
export function stonePath(F: Fr, pts: [number, number][], seed: number, c = P0.basaltL, step = 0.07) {
  let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], k = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let j = 0; j < k; j++, n++) {
      const t = (j + 0.5) / k, h = hash2(n, 3, seed);
      F.add(new THREE.CylinderGeometry(0.022 + h * 0.008, 0.024 + h * 0.008, 0.006, 6), x0 + (x1 - x0) * t + (h - 0.5) * 0.015, 0.003, z0 + (z1 - z0) * t, h > 0.5 ? c : dark(c, 0.88), h * 3);
    }
  }
}

/** Plate-bande de fleurs (hibiscus, tiaré, frangipanier) dans sa bordure */
export function flowerBed(F: Fr, u: number, w: number, wd: number, d: number, seed: number, edge = P0.basaltL) {
  F.box(wd, 0.016, d, u, 0, w, edge);
  F.box(wd - 0.012, 0.004, d - 0.012, u, 0.016, w, 0x5a4232);
  const n = Math.max(3, Math.round((wd * d) / 0.004));
  for (let k = 0; k < n; k++) {
    const x = u + (hash2(k, 1, seed) - 0.5) * (wd - 0.03), z = w + (hash2(k, 2, seed) - 0.5) * (d - 0.03);
    F.sphere(0.016, x, 0.024, z, k % 3 ? 0x4f8a3e : 0x5fa84a, 0.8);
    F.sphere(0.007, x, 0.04, z, [0xd8484a, 0xf4f0e8, 0xf0c848][k % 3]);
  }
}

/** Grand bol à kava sculpté sur ses pieds, la coupe de coco, ceux qui le partagent assis autour */
export function kavaBowl(F: Fr, u: number, w: number, people = 3, age = 1) {
  F.cyl(0.05, 0.034, 0.025, 8, u, 0.012, w, P1.carved);
  F.cyl(0.044, 0.044, 0.002, 8, u, 0.037, w, 0xb89a6a);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; F.box(0.008, 0.014, 0.008, u + Math.cos(a) * 0.03, 0, w + Math.sin(a) * 0.03, P1.carvedD); }
  F.sphere(0.012, u + 0.06, 0.01, w, 0x6a4a2a, 0.6);
  for (let k = 0; k < people; k++) { const a = (k / people) * Math.PI * 2 + 1; F.fig(u + Math.cos(a) * 0.12, w + Math.sin(a) * 0.12, [0xe9dcc0, 0xb0683a, 0x7a3f22, 0x24466e][(k + age) % 4], Math.PI / 2 - a + Math.PI, true); }
}

/** Râtelier de poissons qui sèchent, les poissons pendus */
export function fishRack(F: Fr, u: number, w: number, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) G.cyl(0.005, 0.006, 0.12, 4, s * 0.08, 0, 0, P0.postD);
  G.box(0.17, 0.006, 0.006, 0, 0.115, 0, P0.postD);
  for (let k = 0; k < 5; k++) G.add(new THREE.ConeGeometry(0.009, 0.04, 4).rotateX(Math.PI), -0.06 + k * 0.03, 0.09, 0, k % 2 ? 0x8a9aa4 : 0x7a8a8a);
}

/** Citerne de pluie en tôle ondulée sur son socle (Industriel, Moderne) */
export function waterTank(F: Fr, u: number, w: number, c = 0x4f7a5a, s = 1) {
  F.box(0.1 * s, 0.03 * s, 0.1 * s, u, 0, w, P0.basaltL);
  F.cyl(0.045 * s, 0.045 * s, 0.11 * s, 10, u, 0.03 * s, w, c);
  for (const h of [0.05, 0.08, 0.11]) F.cyl(0.047 * s, 0.047 * s, 0.004, 10, u, h * s, w, dark(c, 0.8));
  F.cyl(0.03 * s, 0.047 * s, 0.02 * s, 10, u, 0.14 * s, w, dark(c, 0.9));
}

/** Lanterne en coquillage sur son mât (Moderne, Futuriste) : elle luit la nuit */
export function shellLamp(F: Fr, u: number, w: number, h = 0.26, c = P5.pearlGlass) {
  F.cyl(0.005, 0.007, h, 5, u, 0, w, P5.shellD);
  F.add(new THREE.SphereGeometry(0.02, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).rotateX(Math.PI), u, h + 0.016, w, c, 0, true);
  F.cyl(0.022, 0.016, 0.006, 6, u, h + 0.014, w, P5.shellD);
}

/** Jardin de coraux (bassin des cités-récifs, aquarium d'un parc) : branches colorées et boules */
export function coralGarden(F: Fr, u: number, w: number, r: number, seed: number, n = 9) {
  for (let k = 0; k < n; k++) {
    const a = hash2(k, 1, seed) * Math.PI * 2, d = Math.sqrt(hash2(k, 2, seed)) * r, x = u + Math.cos(a) * d, z = w + Math.sin(a) * d;
    const c = [0xe07a6a, 0xf0b0a0, 0xe0b04a, 0x9a8cff, 0xf4f0e8][k % 5];
    if (k % 2) F.add(new THREE.ConeGeometry(0.012, 0.05, 4).translate(0, 0.025, 0), x, 0, z, c, a, false, 0.3);
    else F.sphere(0.016, x, 0.01, z, c, 0.7);
  }
}

/** Pirogue posée sur ses deux tréteaux, en réparation ou à l'abri */
export function canoeOnTrestles(F: Fr, u: number, w: number, ry = 0, len = 0.3, hull = P0.post) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) { G.box(0.012, 0.05, 0.06, s * len * 0.3, 0, 0, P0.postD); }
  G.add(new THREE.CylinderGeometry(0.024, 0.024, len * 0.8, 6).rotateZ(Math.PI / 2).scale(1, 0.7, 1), 0, 0.068, 0, hull);
  for (const s of [-1, 1]) G.add(new THREE.ConeGeometry(0.024, len * 0.14, 6).rotateZ(-s * Math.PI / 2).scale(1, 0.7, 1), s * len * 0.46, 0.068, 0, hull);
  G.box(len * 0.74, 0.003, 0.026, 0, 0.084, 0, dark(hull, 0.55));
}

/** Petit vélo, voiture : ceux de models.ts, posés dans ce repère */
export function bike(F: Fr, u: number, w: number, c: number, ry = 0) { const [x, z] = F.at(u, w); K.bike(F.p, x, z, c, F.ry + ry, F.y + 0.012); }
export function car(F: Fr, u: number, w: number, ry: number, c: number) { const [x, z] = F.at(u, w); K.car(F.p, x, z, F.ry + ry, c, F.y + 0.012); }
export function bench(F: Fr, u: number, w: number, ry = 0) { const [x, z] = F.at(u, w); K.bench(F.p, x, z, F.ry + ry, F.y + 0.012); }
export function kid(F: Fr, u: number, w: number, c: number, ry = 0, pose: 'idle' | 'cheer' | 'run' = 'run') { const [x, z] = F.at(u, w); K.kidAt(F.p, x, z, c, F.ry + ry, pose, 0x2a221e); }

/** Arbre à pain (uru) : tronc court, grosses touffes de feuilles sombres, ses fruits verts */
export function breadfruit(F: Fr, u: number, w: number, h = 0.42, seed = 1) {
  F.cyl(0.022, 0.03, h * 0.55, 6, u, 0, w, 0x6a5240);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.9 + seed, d = k ? 0.07 : 0, s = k ? 0.08 : 0.1;
    F.add(new THREE.IcosahedronGeometry(s, 0).scale(1, 0.8, 1), u + Math.cos(a) * d, h * 0.62 + (k ? 0 : 0.07), w + Math.sin(a) * d, k % 2 ? 0x3f7a36 : 0x4a8a3e, a);
  }
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + seed * 0.7; F.sphere(0.016, u + Math.cos(a) * 0.09, h * 0.52, w + Math.sin(a) * 0.09, 0x9ab84a); }
}

/** Étal du marché sous son auvent de toile : la table, les fruits, la marchande (Industriel, Moderne) */
export function stall(F: Fr, u: number, w: number, ry: number, goods: number, awning: number, seller: number) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.2, 0.07, 0.1, 0, 0, 0, P0.post);
  for (let j = 0; j < 4; j++) G.sphere(0.018, -0.06 + j * 0.04, 0.08, 0.01, goods);
  for (const s of [-1, 1]) G.cyl(0.004, 0.004, 0.2, 4, s * 0.1, 0, 0.06, P0.postD);
  G.add(new THREE.BoxGeometry(0.24, 0.006, 0.16), 0, 0.19, 0.0, awning, 0, false, 0, 0.25);
  G.box(0.24, 0.025, 0.004, 0, 0.165, 0.08, dark(awning, 0.85));
  G.fig(0, -0.1, seller, 0, true);
}

/** Lanterne de rue de l'Industriel : son mât, sa cage qui luit */
export function streetLamp(F: Fr, u: number, w: number, h = 0.3) {
  F.cyl(0.006, 0.009, h, 4, u, 0, w, 0x2a2826);
  F.box(0.03, 0.04, 0.03, u, h, w, 0xffd08a, 0, true);
  F.cyl(0.0, 0.026, 0.02, 4, u, h + 0.04, w, 0x2a2826);
}
