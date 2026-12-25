import * as THREE from 'three';
import { type ModelKit, PI } from './frame';
import { Lean, C, H, IRON, dk } from './maquette';
import { folk, type FolkO } from './barber';

/**
 * Les pièces communes des bâtiments de l'Antiquité façon maquette (lot 14c, 25 déc. 2026) : le toit de tuiles à couvre-joints,
 * l'appentis, la colonne peinte, l'amphore, le cyprès et l'olivier, les habitants en tunique et en toge. Dessinées à la
 * taille d'une parcelle (de -1 à 1), avec `Lean`
 */
export const STUCCO = 0xf2e6cc, POMPEI = 0xa8382c, OCHRE = 0xe2b45c, AZURE = 0x3a6a9a, MARBLE = 0xf2ead8, CLAY = 0xc8754a, LAMP = 0xffc070;
export const TILES = [0xdf8a66, 0xcf7a58, 0xe39c74];
/** Le teint des jambes nues sous la tunique */
const BARE = 0xc89870;

/** Couvre-joint le long de z : deux pans et le bout de devant (5 triangles) */
export function joint(w: number, h: number, L: number): THREE.BufferGeometry {
  const a = w / 2, b = L / 2, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    -a, 0, b, 0, h, b, 0, h, -b, -a, 0, b, 0, h, -b, -a, 0, -b, a, 0, -b, 0, h, -b, 0, h, b, a, 0, -b, 0, h, b, a, 0, b, -a, 0, b, a, 0, b, 0, h, b], 3));
  return g;
}
/** Un pan de tuiles, du haut (y, z) vers le bas en avançant de `d` vers +z et en descendant de `h` ; `n` couvre-joints */
export function slope(f: Lean, x: number, y: number, z: number, w: number, d: number, h: number, c: number, n: number, ry = 0) {
  const g = f.sub(x, z, ry), a = Math.atan2(h, d), L = Math.hypot(d, h);
  g.add(new THREE.BoxGeometry(w, 0.016, L).translate(0, 0.008, L / 2).rotateX(a), 0, y, 0, c);
  for (let i = 0; i < n; i++) g.add(joint(0.022, 0.015, L + 0.006).translate(0, 0.016, L / 2 + 0.003).rotateX(a), -w / 2 + 0.012 + (i * (w - 0.024)) / (n - 1), y, 0, dk(c, 0.84 + H(i, 7) * 0.08));
}
/** Toit à deux pans, faîtage le long de x tourné de `ry` : pignons, couvre-joints, faîtière ; `ov` : débord à l'égout, `side` : aux rives */
export function pantiles(f: Lean, x: number, y: number, z: number, w: number, d: number, h: number, c: number, wall: number, o: { ry?: number; n?: number; ov?: number; side?: number } = {}) {
  const g = f.sub(x, z, o.ry ?? 0), ov = o.ov ?? 0.05, e = o.side ?? 0.03, k = (d / 2 + ov) / (d / 2), n = o.n ?? Math.round((w + 2 * e) / 0.062);
  g.gable(w, h, d, 0, y, 0, wall);
  for (const s of [0, 1]) slope(g, 0, y + h, 0, w + 2 * e, (d / 2) * k, h * k, c, n, s * PI);
  g.add(new THREE.CylinderGeometry(0.02, 0.02, w + 2 * e + 0.01, 6, 1).rotateZ(PI / 2), 0, y + h + 0.018, 0, dk(c, 0.8));
}
/** Colonne peinte : base, bas du fût en couleur, fût cannelé à six pans, chapiteau */
export function pillar(f: Lean, x: number, y: number, z: number, h: number, r: number, c: number, low = c, seg = 7) {
  f.box(r * 2.8, r * 0.7, r * 2.8, x, y, z, dk(c, 0.94));
  const h0 = y + r * 0.7, hs = h - r * 1.7, cut = low === c ? 0 : hs * 0.36;
  if (cut) f.wall(r * 0.99, r * 1.04, cut, seg, x, h0, z, low);
  f.wall(r * 0.86, r, hs - cut, seg, x, h0 + cut, z, c);
  f.wall(r * 1.35, r * 0.86, r * 0.5, seg, x, h0 + hs, z, c); f.box(r * 2.9, r * 0.5, r * 2.9, x, y + h - r * 0.5, z, dk(c, 0.97));
}
/** Amphore debout de hauteur `h`, ses deux anses */
export function amphora(f: Lean, x: number, y: number, z: number, h: number, c: number, ry = 0) {
  const g = f.sub(x, z, ry), r = h * 0.24;
  g.wall(r, r * 0.4, h * 0.5, 7, 0, y, 0, c); g.wall(r * 0.36, r, h * 0.24, 7, 0, y + h * 0.5, 0, dk(c, 1.06)); g.wall(r * 0.5, r * 0.34, h * 0.26, 6, 0, y + h * 0.74, 0, c);
  g.add(new THREE.CircleGeometry(r * 0.46, 6).rotateX(-PI / 2), 0, y + h * 0.985, 0, dk(c, 0.45));
  for (const s of [-1, 1]) g.box(h * 0.05, h * 0.24, h * 0.05, s * r * 0.72, y + h * 0.68, 0, dk(c, 0.9), false, s * 0.35);
}
/** Cyprès : un fuseau à deux étages */
export function cypress(f: Lean, x: number, z: number, h: number, c = 0x5a8450) {
  f.wall(0.01, 0.013, 0.06, 5, x, 0, z, C.darkwood); f.cyl(0.06, 0.038, h * 0.34, 7, x, 0.045, z, c); f.wall(0, 0.06, h * 0.66, 7, x, 0.045 + h * 0.34, z, dk(c, 1.1));
}
/** Olivier : tronc tordu, trois houppes gris-vert */
export function olive(f: Lean, x: number, z: number, k: number, c = 0x9fb07c) {
  f.tube([x, 0, z], [x + 0.03 * k, 0.09 * k, z], 0.024 * k, 0x8a7258); f.tube([x + 0.03 * k, 0.085 * k, z], [x - 0.02 * k, 0.17 * k, z + 0.01], 0.017 * k, 0x8a7258); f.tube([x + 0.028 * k, 0.085 * k, z], [x + 0.08 * k, 0.17 * k, z - 0.01], 0.014 * k, 0x8a7258);
  f.ball(0.1 * k, x - 0.05 * k, 0.23 * k, z, c, false, 1, 0.72, 1); f.ball(0.09 * k, x + 0.08 * k, 0.24 * k, z - 0.02 * k, dk(c, 0.93), false, 1, 0.75, 1); f.ball(0.075 * k, x + 0.01 * k, 0.3 * k, z + 0.01, dk(c, 1.1), false, 1, 0.75, 1);
}
/** Torche sur son mât de bois : la coupelle et la flamme, allumées la nuit */
export function torch(f: Lean, x: number, z: number, h: number, c = C.darkwood) {
  f.wall(0.006, 0.009, h, 5, x, 0, z, c); f.wall(0.02, 0.01, 0.026, 6, x, h - 0.004, z, IRON); f.wall(0, 0.016, 0.052, 5, x, h + 0.018, z, 0xffb15c, true); f.wall(0, 0.009, 0.03, 4, x + 0.008, h + 0.02, z + 0.005, 0xffe08a, true);
}
/** Lampe d'argile posée : le corps et sa petite flamme */
export function lampion(f: Lean, x: number, y: number, z: number) { f.cup(0.014, 0.01, 0.012, 6, x, y, z, CLAY); f.wall(0, 0.008, 0.024, 4, x + 0.01, y + 0.011, z, LAMP, true); }
/** Habitant en tunique courte, jambes nues */
export function roman(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO = {}): Lean {
  const g = folk(K, f, x, z, ry, c, { legs: BARE, ...o }), y = o.y ?? 0;
  if (!o.sit && o.skirt === undefined) g.wall(0.029, 0.036, 0.034, 6, 0, y + 0.044, 0, dk(c, 0.95));
  return g;
}
/** Habitant drapé jusqu'aux pieds, un pan de toge ou de châle sur l'épaule */
export function draped(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, fold: number, o: FolkO = {}): Lean {
  const g = folk(K, f, x, z, ry, c, { skirt: c, ...o }), t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07);
  g.plate(0.016, 0.092, 0.005, -0.002, t - 0.01, 0.0215, fold, false, 0.44); return g;
}
