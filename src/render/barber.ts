import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type Fr, type ModelKit, type V3, type PersonO, PI, SKIN, HAIR } from './frame';
import { Lean, C, LEAF, IRON, ROPE, H, dk, slab, tiledRoof, lantern, brazier, dog, flowers, blob, neonWord } from './maquette';
import { discWater, rectWater, fallWater } from './buildingWater';
import { mahinaLook, mahinaHatOf, PAPALE, type FigLook } from './figCiv';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le barbier (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 3, 24 déc. 2026), âges 1 à 5, de -0,5 à 0,5,
 * façade vers +z. Partout quelqu'un passe à la tonte, et quelqu'un d'autre regrette déjà d'être venu.
 * - Antiquité, la tonstrina : l'échoppe ouverte sur la rue et sa treille sur le toit, le client rasé sous son linge (gardé de
 *   l'ancien modèle), la matrone et son fer à friser, le Gaulois à la barbe rousse qu'on tond, son frère qui protège la sienne.
 * - Moyen Âge, le barbier-chirurgien : la maison étroite à pignon sur rue, le bassin de cuivre pendu (gardé de l'ancien
 *   modèle), l'arracheur de dents sur ses tréteaux et le tambour qui couvre les cris, la coupe au bol, le moine tonsuré qui se
 *   mire dans un tonneau.
 * - Âge industriel, le salon de barbier : l'immeuble de brique à tourelle portée par un poteau rayé géant, la moustache dorée
 *   du fronton, la serviette chaude, le quatuor qui chante, le cireur de souliers, le grand-bi.
 * - Époque moderne, le salon de coiffure : les ciseaux de néon géants qui coupent l'air sur le toit, l'auvent en forme de
 *   peigne, les trois casques, la crête du punk, la dame et son caniche coiffés pareil.
 * - Âge futuriste, le salon robotisé : un robot-coiffeur haut comme une tour, sa moustache de néon et ses cheveux de buis que
 *   taille un jardinier, le salon dans son ventre, le robot à six bras, l'aspirateur qui s'enfuit avec une perruque.
 */
const STONE = 0xb8ae9c, PLASTER = 0xf0e4c8, WHITE = 0xf4f2ee, LINEN = 0xf6f0e2, STEEL = 0xc8ccd2, COPPER = 0xc8743a, GINGER = 0xc8602a;

/** Attitude d'un figurant de `folk` */
export interface FolkO {
  /** hauteur des pieds, ou du siège si `sit` */
  y?: number; sit?: boolean; legs?: number; skin?: number; hair?: number; hat?: PersonO['hat']; hatColor?: number;
  /** place de la main gauche (x < 0) et de la droite, dans le repère du personnage ; à défaut le bras pend */
  L?: V3; R?: V3;
  /** robe jusqu'aux pieds, tablier, barbe (couleur, longueur, largeur), cheveux longs */
  skirt?: number; apron?: number; beard?: [number, number, number?]; long?: boolean; bald?: boolean;
  /** foulée : écart des pieds, le pied droit devant */
  step?: number;
  /** le bras animé : côté, amplitude, fréquence, phase, axe (repère du personnage), et ce qu'il tient */
  /** la tête suit quelque chose des yeux (une balle) : amplitude, fréquence, phase autour de la verticale */
  look?: { amp: number; freq: number; phase?: number };
  work?: { s: -1 | 1; amp: number; freq: number; phase?: number; axis?: V3; tool?: (h: Lean, hand: V3) => void };
}
function limb(g: Lean, s: number, t: number, hand: V3, arm: number, skin: number) {
  g.tube([s * 0.035, t + 0.062, 0], hand, 0.0112, arm, false, 4); g.box(0.017, 0.017, 0.018, hand[0], hand[1] - 0.0085, hand[2], skin);
}
export function hatOn(g: Lean, y: number, o: FolkO, m: FigLook | null) {
  let hat = o.hat, c = o.hatColor ?? 0x2a2a30;
  if (m && hat && mahinaHatOf(hat) !== 'keep') { hat = 'brim'; c = PAPALE; }
  if (hat === 'top') { g.cup(0.021, 0.02, 0.045, 7, 0, y, 0, c); g.cyl(0.032, 0.032, 0.005, 8, 0, y, 0, c); }
  else if (hat === 'cap') { g.shell('b', 0.038, 0.018, 0.038, 0, y, 0, c); g.shell('b', 0.03, 0.006, 0.026, 0, y + 0.004, 0.03, c); }
  else if (hat === 'brim') { g.cyl(0.036, 0.036, 0.005, 8, 0, y - 0.004, 0, c); g.cup(0.019, 0.021, 0.022, 7, 0, y, 0, c); }
  else if (hat === 'cone') g.cone(0.022, 0.06, 6, 0, y, 0, c);
  else if (hat === 'helmet') g.ball(0.024, 0, y - 0.004, 0, c, false, 1, 0.8, 1);
}
/**
 * Figurant articulé, de la taille de `person` et moins lourd (sans ses faces cachées) : debout, en marche ou assis, chaque main
 * posée où l'on veut, un bras animé au besoin. Il regarde vers +z local tourné de `ry`. Rend son repère, pour ce qu'il porte
 */
export function folk(K: ModelKit, f: Lean, x: number, z: number, ry: number, body: number, o: FolkO = {}): Lean {
  const m = mahinaLook(f.X(x, z), f.Z(x, z), body, o.hair, o.legs), h = Math.round(x * 50) + Math.round(z * 70) * 3, g = f.sub(x, z, ry), y = o.y ?? 0;
  const skin = m?.skin ?? o.skin ?? SKIN[Math.floor(H(h, 1) * 4)], hair = m?.hair ?? o.hair ?? HAIR[Math.floor(H(h, 2) * 4)], legs = m?.legs ?? o.legs ?? 0x3c3c48, torso = m?.torso ?? body, arm = m?.arm ?? body;
  const t = y + (o.sit ? 0.012 : 0.07), sh = Math.min(y, 0.055);
  if (o.sit) {
    if (o.skirt !== undefined) { g.shell('bd', 0.058, 0.026, 0.06, 0, y, 0.022, o.skirt); g.shell('tb', 0.054, sh, 0.02, 0, y - sh, 0.043, o.skirt); }
    else for (const s of [-1, 1]) { g.shell('bd', 0.02, 0.02, 0.055, s * 0.014, y, 0.024, legs); g.shell('tb', 0.02, sh, 0.02, s * 0.014, y - sh, 0.042, legs); }
  } else if (o.skirt !== undefined) g.wall(0.026, 0.04, 0.075, 7, 0, y, 0, o.skirt);
  else if (o.step) for (const s of [-1, 1]) g.tube([s * 0.013, y + 0.076, 0], [s * 0.014, y + 0.002, s * o.step], 0.0135, legs, false, 4);
  else for (const s of [-1, 1]) g.shell('tb', 0.02, 0.07, 0.022, s * 0.014, y, 0, legs);
  if (m?.wrap != null && !o.sit && o.skirt === undefined) g.shell('b', 0.058, m.long ? 0.05 : 0.032, 0.038, 0, y + (m.long ? 0.022 : 0.042), 0, m.wrap);
  g.shell('b', 0.055, 0.07, 0.035, 0, t, 0, torso);
  if (o.apron !== undefined) g.plate(0.046, 0.1, 0.004, 0, t - 0.045, 0.0195, o.apron);
  const head = (q: Lean) => {
    q.shell('tb', 0.032, 0.034, 0.032, 0, t + 0.07, 0, skin);
    if (o.bald) q.shell('b', 0.032, 0.006, 0.032, 0, t + 0.102, 0, skin); else q.shell('b', 0.035, 0.013, 0.035, 0, t + 0.1, 0, hair);
    if (o.long && !o.bald) q.shell('b', 0.036, 0.052, 0.012, 0, t + 0.056, -0.018, hair);
    if (o.beard) q.shell('d', o.beard[2] ?? 0.03, o.beard[1], 0.014, 0, t + 0.084 - o.beard[1], 0.019, o.beard[0]);
    hatOn(q, t + 0.11, o, m);
  };
  if (o.look && K.fan) K.fan((q) => head(g.on(q, [0, 0, 0])), g.w(0, t + 0.07, 0), [0, 1, 0], o.look.amp, o.look.freq, o.look.phase ?? 0); else head(g);
  for (const s of [-1, 1] as const) {
    const hand = (s < 0 ? o.L : o.R) ?? [s * 0.042, t - 0.006, 0.004];
    if (o.work?.s !== s) { limb(g, s, t, hand, arm, skin); continue; }
    const w = o.work, a = w.axis ?? [1, 0, 0], c = Math.cos(g.ry), n = Math.sin(g.ry);
    const draw = (q: Parts) => { const k = g.on(q, [0, 0, 0]); limb(k, s, t, hand, arm, skin); w.tool?.(k, hand); };
    if (K.fan) K.fan(draw, g.w(s * 0.035, t + 0.062, 0), [a[0] * c + a[2] * n, a[1], -a[0] * n + a[2] * c], w.amp, w.freq, w.phase ?? 0); else draw(g.p);
  }
  return g;
}

/** Client assis sous le linge (siège à la hauteur `y`) : la cape en cloche, les pieds, la tête ; `foam` : le menton savonné */
function draped(f: Lean, x: number, z: number, ry: number, y: number, cloth: number, o: { hair?: number; beard?: [number, number, number?]; foam?: boolean; long?: boolean; bald?: boolean } = {}): Lean {
  const m = mahinaLook(f.X(x, z), f.Z(x, z), cloth, o.hair, undefined), h = Math.round(x * 50) + Math.round(z * 70) * 3, g = f.sub(x, z, ry);
  const skin = m?.skin ?? SKIN[Math.floor(H(h, 1) * 4)], hair = m?.hair ?? o.hair ?? HAIR[Math.floor(H(h, 2) * 4)];
  g.wall(0.024, 0.052, 0.088, 8, 0, y - 0.002, 0.004, cloth); g.shell('bd', 0.07, 0.03, 0.05, 0, y - 0.006, 0.036, cloth);
  for (const s of [-1, 1]) g.shell('tb', 0.018, y - 0.006, 0.018, s * 0.016, 0, 0.044, m?.legs ?? 0x5a4a3a);
  g.shell('tb', 0.032, 0.036, 0.032, 0, y + 0.082, 0, skin);
  if (o.bald) g.shell('b', 0.032, 0.006, 0.032, 0, y + 0.116, 0, skin); else g.shell('b', 0.035, 0.014, 0.035, 0, y + 0.114, 0, hair);
  if (o.long) g.shell('b', 0.038, 0.06, 0.014, 0, y + 0.06, -0.018, hair);
  if (o.beard) { g.shell('b', 0.036, 0.022, 0.016, 0, y + 0.08, 0.018, o.beard[0]); const w = o.beard[2] ?? 0.034, L = o.beard[1]; for (const [u, k] of [[0, 1], [0.36, 0.8], [0.7, 0.5]]) g.add(new THREE.BoxGeometry(w * k, L * 0.4, 0.024 * k).translate(0, -L * (u + 0.2), 0), 0, y + 0.09, 0.027, dk(o.beard[0], 1 - u * 0.2), false, 0, -0.4); }
  if (o.foam) g.shell('d', 0.034, 0.016, 0.03, 0, y + 0.082, 0.004, WHITE);
  return g;
}
/** Ruban en hélice plaqué sur un cylindre de rayon `r`, haut de `h` : `turns` tours, large de `w`, `seg` pans */
function helix(r: number, h: number, turns: number, w: number, a0: number, seg: number): THREE.BufferGeometry {
  const pos: number[] = [], at = (i: number): [number, number, number] => { const t = i / seg, y = t * (h + w) - w; return [a0 + t * turns * PI * 2, Math.max(0, Math.min(h, y)), Math.max(0, Math.min(h, y + w))]; };
  const P = (a: number, y: number) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = 0; i < seg; i++) { const [a, l, u] = at(i), [b, m, n] = at(i + 1); pos.push(...P(a, l), ...P(b, m), ...P(b, n), ...P(a, l), ...P(b, n), ...P(a, u)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** Le poteau du barbier : un fût blanc et ses rubans en hélice qui tournent, entre deux coiffes ; `glow` : il s'allume la nuit */
function pole(K: ModelKit, f: Lean, x: number, y: number, z: number, r: number, h: number, cols: number[], cap: number, glow: Glow = false, speed = 0.35) {
  f.cyl(r * 1.3, r * 1.4, r * 0.9, 8, x, y - r * 0.9, z, cap); f.cyl(r * 1.4, r * 1.3, r * 0.9, 8, x, y + h, z, cap); f.ball(r * 0.95, x, y + h + r * 1.5, z, cap);
  const piv = f.w(x, y, z), g = f.on(K.turn(piv, [0, 1, 0], speed), piv), turns = Math.max(1.5, h / (r * 5.2)), w = h / (turns * cols.length * 2);
  g.wall(r, r, h, 9, x, y, z, WHITE); // (le fût reste dans le corps : une pièce tournante toute en lumière ne se dessine pas)
  cols.forEach((c, i) => g.add(helix(r * 1.03, h, turns, w, (i * PI * 2) / cols.length, Math.round(turns * 9)), x, y, z, c, glow));
}
/** Petites mèches coupées autour de (x, z) */
function locks(f: Lean, x: number, z: number, r: number, n: number, c: number, seed: number) {
  for (let k = 0; k < n; k++) { const a = H(k, seed) * 6.3, d = r * (0.35 + H(k, seed + 1) * 0.65); f.add(new THREE.PlaneGeometry(0.022, 0.006).rotateX(-PI / 2), x + Math.cos(a) * d, 0.002 + k * 0.0002, z + Math.sin(a) * d, dk(c, 0.85 + H(k, seed + 2) * 0.3), false, 0, 0, a * 3); }
}
/** Pavés épars dans le rectangle [x0, x1] × [z0, z1], tons un peu mêlés */
function pavers(f: Fr, x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, c: number, seed: number, miss = 0.14) {
  const w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (H(i + j * nx, seed) < miss) continue;
    f.add(new THREE.PlaneGeometry(w * 0.88, d * 0.84).rotateX(-PI / 2), x0 + (i + 0.5 + (j % 2) * 0.3) * w, -0.002, z0 + (j + 0.5) * d, dk(c, 0.88 + H(i + j * nx, seed + 1) * 0.16));
  }
}
/** Boîtes réduites à leur devant et leur dessus : pour une enseigne peinte sur un bandeau */
export class Flat extends Lean {
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, glow: Glow = false, rz = 0, ry = 0) { this.shell('bd', w, h, d, x, y, z, color, glow, rz, ry); }
}
/** Rangs de tuiles creuses sur un toit à deux pans de `tiledRoof` (faîtage le long de x) */
function ribs(f: Lean, x: number, y: number, z: number, w: number, d: number, h: number, c: number, n: number, ov = 0.03) {
  const a = Math.atan2(h, d / 2), sl = Math.hypot(d / 2, h) + ov;
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) f.add(slab(0.012, 0.008, sl, true).translate(0, 0.017, 0).rotateY(s < 0 ? PI : 0).translate(0, 0, (s * sl) / 2).rotateX(s * a), x - w / 2 + ((k + 0.5) * w) / n, y + h, z, dk(c, 0.84 + (k % 2) * 0.06));
}
/** Moustache en guidon, large de `w`, épaisse de `d`, centrée, face vers +z */
function moustache(w: number, d: number): THREE.BufferGeometry {
  const s = new THREE.Shape(), k = w / 2;
  s.moveTo(0, k * 0.16); s.quadraticCurveTo(k * 0.34, k * 0.36, k * 0.62, k * 0.02); s.quadraticCurveTo(k * 0.84, -k * 0.12, k, k * 0.34);
  s.quadraticCurveTo(k * 1.0, -k * 0.34, k * 0.62, -k * 0.36); s.quadraticCurveTo(k * 0.24, -k * 0.38, 0, -k * 0.08);
  s.quadraticCurveTo(-k * 0.24, -k * 0.38, -k * 0.62, -k * 0.36); s.quadraticCurveTo(-k * 1.0, -k * 0.34, -k, k * 0.34);
  s.quadraticCurveTo(-k * 0.84, -k * 0.12, -k * 0.62, k * 0.02); s.quadraticCurveTo(-k * 0.34, k * 0.36, 0, k * 0.16);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -d / 2);
}

/** Antiquité : la tonstrina */
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WALL = [0xf0dcb8, 0xe8c48e, 0xeed2be][v], RED = [0xa83c2c, 0x8a3a30, 0x9a4a28][v], CLOTH = [0xb8322c, 0x3a6a8a, 0x6a7a3a][v], BRONZE = 0xd8a04a;
  f.box(0.9, 0.003, 0.7, 0, -0.009, 0.1, 0xcdb894); pavers(f, -0.46, 0.42, -0.09, 0.45, 10, 7, 0xb0a698, 11);
  // l'échoppe : la salle peinte ouverte sur la rue entre deux piliers, ses étagères de fioles, le miroir, le sol en damier
  f.box(0.6, 0.28, 0.22, -0.14, 0, -0.35, WALL); for (const x of [-0.41, 0.13]) { f.box(0.06, 0.28, 0.14, x, 0, -0.17, WALL); f.plate(0.062, 0.09, 0.004, x, 0, -0.099, RED); }
  f.box(0.6, 0.06, 0.14, -0.14, 0.22, -0.17, WALL); f.plate(0.48, 0.21, 0.004, -0.14, 0.01, -0.238, 0xe08a50, true); f.plate(0.48, 0.07, 0.006, -0.14, 0.01, -0.238, RED);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) f.add(new THREE.PlaneGeometry(0.078, 0.066).rotateX(-PI / 2), -0.34 + i * 0.08, 0.002, -0.2 + j * 0.07, (i + j) % 2 ? 0x3a3f48 : 0xf2ead8);
  for (const y of [0.115, 0.165]) { f.plate(0.2, 0.008, 0.03, -0.26, y, -0.222, C.wood); for (let k = 0; k < 6; k++) f.plate(0.018, 0.022 + (k % 3) * 0.006, 0.012, -0.345 + k * 0.034, y + 0.008, -0.22, [0x6ab0a8, BRONZE, 0xd8d0b8, 0x8a5a8a][(k + (y > 0.13 ? 2 : 0)) % 4]); }
  f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 12).rotateX(PI / 2), -0.04, 0.155, -0.228, BRONZE); f.add(new THREE.CircleGeometry(0.029, 12), -0.04, 0.155, -0.222, 0xf4e0a8, true);
  // le toit en terrasse : parapet, treille et sa vigne, amphores, le linge qui sèche, le chat
  f.box(0.58, 0.004, 0.34, -0.14, 0.28, -0.28, 0xc88a68); for (const z of [-0.45, -0.11]) f.box(0.6, 0.035, 0.022, -0.14, 0.28, z, WALL); f.box(0.022, 0.035, 0.32, -0.43, 0.28, -0.28, WALL);
  for (const x of [-0.41, -0.2]) for (const z of [-0.42, -0.14]) f.shell('tb', 0.014, 0.17, 0.014, x, 0.3, z, C.darkwood);
  for (const z of [-0.42, -0.14]) f.box(0.25, 0.012, 0.014, -0.305, 0.465, z, C.darkwood); for (let k = 0; k < 4; k++) f.box(0.012, 0.01, 0.32, -0.405 + k * 0.066, 0.476, -0.28, C.wood);
  for (const [x, z, r] of [[-0.39, -0.36, 0.042], [-0.33, -0.24, 0.05], [-0.25, -0.34, 0.044], [-0.22, -0.18, 0.04], [-0.4, -0.16, 0.042]]) f.ball(r, x, 0.492, z, dk(LEAF, 0.9 + H(Math.round(x * 99), 5) * 0.3), false, 1.2, 0.5, 1.1);
  for (const [x, z] of [[-0.36, -0.15], [-0.27, -0.14], [-0.22, -0.26]]) f.ball(0.015, x, 0.452, z, 0x6a3a6a, false, 1, 1.6, 1);
  for (const [x, z] of [[-0.12, -0.41], [-0.07, -0.4]]) { f.cyl(0.02, 0.01, 0.05, 7, x, 0.284, z, C.terracotta); f.cyl(0.009, 0.012, 0.02, 6, x, 0.334, z, dk(C.terracotta, 0.85)); }
  f.tube([-0.2, 0.43, -0.2], [0.16, 0.43, -0.2], 0.0022, ROPE, false, 3);
  { const piv = f.w(-0.02, 0.43, -0.2), g = f.on(K.sway(piv, [1, 0, 0], 0.26, 1.1), piv); for (const [x, w, h, c] of [[-0.12, 0.08, 0.08, WHITE], [-0.02, 0.07, 0.1, CLOTH], [0.08, 0.08, 0.075, LINEN]]) g.box(w, h, 0.004, x, 0.43 - h, -0.2, c); }
  { const g = f.sub(-0.06, -0.11, 0.15); g.shell('b', 0.05, 0.02, 0.022, 0, 0.315, 0, 0x3a3230); g.shell('b', 0.02, 0.02, 0.02, 0.03, 0.319, 0.004, 0x3a3230); g.box(0.034, 0.007, 0.007, -0.034, 0.307, 0.014, 0x3a3230, false, 0.9); }
  // la maison d'à côté, plus haute : soubassement peint, fresque au peigne et au miroir, balcon, toit de tuiles
  const hx = 0.31, zf = -0.1;
  f.box(0.3, 0.46, 0.36, hx, 0, -0.28, dk(WALL, 0.97)); f.plate(0.302, 0.1, 0.004, hx, 0, zf + 0.002, RED); f.shell('lbfd', 0.004, 0.1, 0.36, hx + 0.152, 0, -0.28, RED); f.box(0.312, 0.012, 0.372, hx, 0.1, -0.28, C.cream);
  tiledRoof(p, f.X(hx, -0.28), 0.012 + 0.46, f.Z(hx, -0.28), 0.32, 0.38, 0.11, C.terracotta, WALL, 0, 5, 0.03); ribs(f, hx, 0.46, -0.28, 0.36, 0.38, 0.11, C.terracotta, 8);
  f.shell('lb', 0.006, 0.19, 0.24, 0.462, 0.15, -0.28, 0xb8503a); for (const s of [-1, 1]) f.shell('lb', 0.008, 0.19, 0.008, 0.462, 0.15, -0.28 + s * 0.12, C.cream);
  f.shell('lb', 0.01, 0.022, 0.14, 0.462, 0.285, -0.28, C.cream); for (let k = 0; k < 7; k++) f.shell('lb', 0.01, 0.07, 0.01, 0.462, 0.215, -0.34 + k * 0.02, C.cream);
  for (const x of [-0.06, 0.07]) { f.plate(0.05, 0.085, 0.006, hx + x, 0.3, zf + 0.002, 0xffc070, true); for (const s of [-1, 1]) f.plate(0.022, 0.09, 0.01, hx + x + s * 0.037, 0.298, zf + 0.002, 0x5a7a6a); }
  f.box(0.26, 0.01, 0.075, hx, 0.255, zf + 0.037, C.darkwood); for (const x of [-0.12, 0, 0.12]) f.shell('tb', 0.008, 0.05, 0.008, hx + x, 0.265, zf + 0.07, C.darkwood); f.box(0.26, 0.008, 0.01, hx, 0.314, zf + 0.07, C.darkwood);
  folk(K, f, hx + 0.02, zf + 0.036, 0.1, 0xd8a83a, { y: 0.265, skirt: 0xd8a83a, hair: 0x2a2a2e, long: true, L: [-0.03, 0.4, 0.045], work: { s: 1, amp: 0.4, freq: 1.3, axis: [0, 0, 1], tool: undefined }, R: [0.07, 0.45, 0.01] });
  // la fontaine au masque de lion et son auge
  f.ball(0.034, hx, 0.165, zf + 0.006, BRONZE, false, 1, 1, 0.5); f.ball(0.02, hx, 0.158, zf + 0.022, dk(BRONZE, 0.85), false, 1, 0.8, 0.8);
  f.box(0.17, 0.055, 0.075, hx, 0, zf + 0.045, STONE); f.p.water(rectWater(0.146, 0.05, 0.03), f.X(hx, zf + 0.045), f.base + 0.057, f.Z(hx, zf + 0.045), 0x4fa2c2);
  f.p.water(fallWater(new THREE.CylinderGeometry(0.005, 0.007, 0.092, 5, 1, true).translate(0, -0.046, 0), 0, -0.092), f.X(hx, zf + 0.04), f.base + 0.15, f.Z(hx, zf + 0.04), 0xd8f2fa);
  // l'auvent rayé sur ses deux perches, l'enseigne : le miroir de bronze pendu, qui se balance
  for (let k = 0; k < 7; k++) f.add(new THREE.BoxGeometry(0.086, 0.007, 0.17), -0.398 + k * 0.086, 0.236, -0.02, k % 2 ? 0xf0dcb0 : CLOTH, false, 0, 0.26);
  for (const x of [-0.43, 0.15]) f.shell('tb', 0.012, 0.212, 0.012, x, 0, 0.055, C.darkwood);
  { const x = 0.16, z = 0.03; f.box(0.01, 0.01, 0.14, x, 0.41, z - 0.06, IRON); const piv = f.w(x, 0.41, z), g = f.on((K.swing ?? K.sway)(piv, [1, 0, 0], 0.14, 0.6), piv);
    g.box(0.003, 0.03, 0.003, x, 0.38, z, IRON); g.add(new THREE.CylinderGeometry(0.044, 0.044, 0.01, 12).rotateX(PI / 2), x, 0.338, z, BRONZE); g.add(new THREE.CircleGeometry(0.035, 12), x, 0.338, z + 0.006, 0xf8e8b8); g.box(0.012, 0.045, 0.01, x, 0.252, z, dk(BRONZE, 0.8)); }
  for (const x of [-0.36, 0.08]) lantern(p, f.X(x, 0.05), 0.012 + 0.212, f.Z(x, 0.05));
  // le rasage : le client sous son linge dans le fauteuil d'osier, le tonsor au rasoir en demi-lune, les mèches par terre
  { const s = f.sub(-0.17, 0.17, 0.35);
    s.box(0.085, 0.045, 0.08, 0, 0, -0.004, 0xc8a060); s.box(0.085, 0.13, 0.012, 0, 0.0, -0.046, 0xb88a4a);
    draped(s, 0, 0, 0, 0.048, WHITE, { foam: true, hair: 0x4a3426 });
    folk(K, s, 0.085, 0.012, -PI / 2, CLOTH, { skirt: CLOTH, apron: LINEN, hair: 0x2a2a2e, L: [-0.02, 0.182, 0.07], R: [0.03, 0.15, 0.066], work: { s: 1, amp: 0.2, freq: 1.2, tool: (h, w) => h.add(new THREE.CylinderGeometry(0.017, 0.017, 0.004, 8, 1, false, 0, PI).rotateZ(PI / 2), w[0] - 0.006, w[1], w[2] + 0.012, STEEL) } });
    locks(s, 0.02, 0.09, 0.07, 7, 0x4a3426, 21); s.cyl(0.03, 0.02, 0.02, 8, 0.02, 0.0, 0.12, BRONZE); }
  // la matrone au chignon en tour, l'ornatrice et son fer à friser chauffé au brasero
  { const s = f.sub(-0.38, 0.22, 0.6);
    s.box(0.075, 0.05, 0.07, 0, 0, 0, C.wood); s.box(0.075, 0.1, 0.01, 0, 0.05, -0.036, C.wood);
    folk(K, s, 0, 0.004, 0, 0xb89ad0, { sit: true, y: 0.05, skirt: 0xb89ad0, hair: 0x8a5a30, L: [-0.02, 0.1, 0.05], R: [0.03, 0.12, 0.058] });
    for (const [y, r] of [[0.18, 0.024], [0.205, 0.02], [0.226, 0.015]]) s.ball(r, 0, y, 0, 0x8a5a30, false, 1, 0.8, 1); s.box(0.036, 0.008, 0.036, 0, 0.176, 0, C.gold);
    s.add(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 9).rotateX(PI / 2), 0.03, 0.145, 0.064, BRONZE);
    folk(K, s, -0.07, -0.05, 1.1, 0x8aa86a, { skirt: 0x8aa86a, hair: 0x2a2a2e, long: true, L: [-0.02, 0.17, 0.06], R: [0.03, 0.2, 0.05], work: { s: 1, amp: 0.18, freq: 0.7, phase: 1, tool: (h, w) => h.tube([w[0], w[1], w[2]], [w[0] - 0.01, w[1] + 0.014, w[2] + 0.05], 0.004, IRON, false, 4) } }); }
  brazier(p, f.X(-0.44, 0.35), f.Z(-0.44, 0.35));
  // le Gaulois à la barbe rousse sur son tabouret, le commis aux grandes forces, le tas de poils ; son frère, qui tient la sienne
  { const s = f.sub(0.12, 0.2, 0.25);
    s.cyl(0.03, 0.036, 0.05, 7, 0, 0, 0, C.wood); draped(s, 0, 0, 0, 0.05, LINEN, { hair: GINGER, long: true, beard: [GINGER, 0.095, 0.05] }); for (const d of [-1, 1]) s.box(0.024, 0.008, 0.01, d * 0.014, 0.142, 0.029, dk(GINGER, 0.8), false, -d * 0.45);
    folk(K, s, -0.09, -0.02, PI / 2 - 0.35, 0xe8c070, { legs: SKIN[1], hair: 0x4a3426, L: [-0.02, 0.12, 0.05], R: [0.014, 0.115, 0.06], work: { s: 1, amp: 0.22, freq: 1.8, phase: 2, tool: (h, w) => { for (const u of [-1, 1]) h.box(0.007, 0.007, 0.055, w[0] + u * 0.008, w[1], w[2] + 0.032, STEEL, false, 0, u * 0.16); } } });
    locks(s, 0, 0.1, 0.08, 10, GINGER, 31); s.ball(0.032, 0.02, 0.01, 0.1, GINGER, false, 1.3, 0.5, 1); }
  { const g = folk(K, f, 0.36, 0.2, -0.55, 0x5a7a4a, { legs: 0x7a5a8a, hair: dk(GINGER, 0.92), long: true, beard: [dk(GINGER, 0.92), 0.1, 0.05], L: [-0.03, 0.105, 0.032], R: [0.03, 0.09, 0.032] });
    for (const d of [-1, 1]) g.box(0.024, 0.008, 0.01, d * 0.014, 0.15, 0.028, dk(GINGER, 0.75), false, -d * 0.45); for (let k = 0; k < 3; k++) g.plate(0.057, 0.008, 0.003, 0, 0.082 + k * 0.02, -0.0195, 0x8aa86a, false, 0, PI); }
  { const g = f.sub(0.45, 0.13, -0.5); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 12).rotateX(PI / 2), 0, 0.05, 0, 0x4a6a8a, false, 0, -0.25); g.ball(0.015, 0, 0.052, 0.008, BRONZE); g.ball(0.026, -0.05, 0.02, 0.05, BRONZE, false, 1, 0.9, 1); for (const s of [-1, 1]) g.cone(0.008, 0.045, 5, -0.05 + s * 0.024, 0.026, 0.05, LINEN); }
  // le sénateur, rasé de frais, qui s'admire dans le miroir que tient le gamin ; les deux bavards du banc ; le chien
  { const g = folk(K, f, -0.06, 0.4, -1.15, LINEN, { skirt: LINEN, hair: 0xb8b0a4, R: [0.02, 0.155, 0.045] }); g.add(new THREE.BoxGeometry(0.018, 0.1, 0.045), 0.02, 0.1, 0.002, CLOTH, false, 0.5); }
  { const g = folk(K, f, -0.17, 0.425, 1.7, 0xc8a070, { legs: SKIN[1], L: [-0.02, 0.13, 0.045], R: [0.02, 0.13, 0.045] }); g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.007, 11).rotateX(PI / 2), 0, 0.165, 0.055, BRONZE); g.add(new THREE.CircleGeometry(0.027, 11), 0, 0.165, 0.0595, 0xf8f0d0); }
  f.box(0.22, 0.014, 0.055, 0.29, 0.042, 0.4, STONE); for (const x of [-0.085, 0.085]) f.shell('tb', 0.03, 0.042, 0.045, 0.29 + x, 0, 0.4, dk(STONE, 0.85));
  folk(K, f, 0.235, 0.4, 0.75, 0x7a94b8, { sit: true, y: 0.056, skirt: 0x7a94b8, hair: 0xd8d0c4, beard: [0xd8d0c4, 0.03], L: [-0.03, 0.09, 0.05], R: [0.05, 0.12, 0.05], work: { s: 1, amp: 0.4, freq: 0.9, phase: 0.6 } });
  folk(K, f, 0.35, 0.4, -0.7, 0xc89a5a, { sit: true, y: 0.056, skirt: 0xc89a5a, bald: true, L: [-0.03, 0.1, 0.05], R: [0.03, 0.09, 0.05] });
  dog(f, 0.12, 0.42, 0.4, 0xa87a50);
  // les deux bustes de marbre qui montrent les coiffures à la mode, la table des parfums, le petit balayeur, l'enduit écaillé
  for (const [x, z, k] of [[-0.36, -0.045, 0], [0.085, -0.045, 1]]) { f.shell('b', 0.036, 0.085, 0.036, x, 0, z, STONE); f.shell('b', 0.046, 0.01, 0.046, x, 0.085, z, dk(STONE, 1.1)); f.cyl(0.02, 0.012, 0.026, 7, x, 0.095, z, 0xeeeae0); f.shell('b', 0.026, 0.03, 0.026, x, 0.12, z, 0xeeeae0); if (k) { f.ball(0.023, x, 0.156, z - 0.002, 0xdedacc, false, 1, 0.9, 1); f.ball(0.012, x, 0.182, z - 0.004, 0xdedacc); } else { f.ball(0.02, x, 0.152, z, 0xdedacc, false, 1, 0.6, 1); f.shell('d', 0.026, 0.024, 0.01, x, 0.108, z + 0.014, 0xdedacc); } }
  f.box(0.1, 0.008, 0.05, -0.27, 0.06, 0.035, C.wood); for (const d of [-0.042, 0.042]) f.shell('tb', 0.008, 0.06, 0.04, -0.27 + d, 0, 0.035, C.darkwood); for (let k = 0; k < 5; k++) { f.cyl(0.004, 0.008, 0.02, 5, -0.308 + k * 0.019, 0.068, 0.03 + (k % 2) * 0.014, [0x6ab0a8, 0xb06a9a, 0xd8b04a, 0x5a8ab8, 0xd8d0b8][k]); f.ball(0.004, -0.308 + k * 0.019, 0.092, 0.03 + (k % 2) * 0.014, C.darkwood); }
  { const g = f.sub(0.0, 0.0, 0.5, 0.78); folk(K, g, 0, 0, 0, 0xc8a878, { legs: SKIN[1], hair: 0x2a2a2e, L: [-0.012, 0.13, 0.045], R: [0.012, 0.1, 0.05] }); g.tube([-0.014, 0.17, 0.035], [0.016, 0.02, 0.085], 0.0035, C.wood, false, 4); g.cone(0.022, 0.04, 6, 0.018, 0, 0.09, 0xd8b860); }
  for (let k = 0; k < 9; k++) f.shell('lbd', 0.004, 0.013, 0.03, 0.4605, 0.36 + Math.floor(k / 3) * 0.016, -0.42 + (k % 3) * 0.033 + (Math.floor(k / 3) % 2) * 0.014, dk(C.terracotta, 0.78 + H(k, 23) * 0.2)); for (let k = 0; k < 6; k++) f.add(slab(0.03, 0.013, 0.004), 0.2 + (k % 3) * 0.033 + (k > 2 ? 0.014 : 0), 0.22 + Math.floor(k / 3) * 0.016, zf + 0.002, dk(C.terracotta, 0.78 + H(k, 24) * 0.2));
  // la porteuse d'eau et sa cruche sur la tête, les pigeons du faîte, le derrière : la porte, les lucarnes, le bois du brasero
  { const g = folk(K, f, 0.22, 0.07, 2.2, 0x6a9ab0, { skirt: 0x6a9ab0, hair: 0x2a2a2e, long: true, R: [0.026, 0.2, 0.01] }); g.cyl(0.026, 0.014, 0.04, 8, 0, 0.184, 0, C.terracotta); g.cyl(0.012, 0.02, 0.014, 8, 0, 0.224, 0, dk(C.terracotta, 0.85)); }
  for (const [x, r] of [[0.24, 0.4], [0.275, -0.5], [0.4, 0.2]]) { const g = f.sub(x, -0.28, r); g.shell('b', 0.024, 0.014, 0.014, 0, 0.583, 0, 0xb8bcc4); g.shell('b', 0.01, 0.012, 0.01, 0.014, 0.593, 0, 0x7a8a9a); }
  f.shell('b', 0.09, 0.19, 0.008, 0.31, 0, -0.463, C.door); f.shell('bf', 0.302, 0.1, 0.004, 0.31, 0, -0.4615, RED); for (const x of [-0.3, 0.02]) { f.shell('b', 0.06, 0.05, 0.008, x, 0.17, -0.463, 0xffc070, true); f.shell('b', 0.004, 0.05, 0.01, x, 0.17, -0.464, C.darkwood); } f.shell('bf', 0.602, 0.08, 0.004, -0.14, 0, -0.4615, RED); f.shell('rbfd', 0.004, 0.08, 0.36, -0.4415, 0, -0.28, RED);
  for (const [x, y] of [[-0.3, 0], [-0.264, 0], [-0.228, 0], [-0.282, 0.03], [-0.246, 0.03]]) f.add(new THREE.CylinderGeometry(0.017, 0.017, 0.03, 6).rotateX(PI / 2), x, y + 0.017, -0.477, dk(C.wood, 0.8 + H(Math.round(x * 90), 8) * 0.3));
  for (const x of [-0.455, 0.44]) { const z = x < 0 ? 0.04 : -0.045; f.cyl(0.03, 0.022, 0.05, 7, x, 0, z, C.terracotta); f.ball(0.036, x, 0.082, z, C.darkgreen); f.ball(0.026, x, 0.125, z, C.darkgreen); }
  if (K.far) far1(K.far(), WALL, RED, CLOTH);
}
function far1(q: Parts, WALL: number, RED: number, CLOTH: number) {
  const f = new Lean(q);
  f.box(0.9, 0.003, 0.5, 0, -0.008, 0.2, 0xb8ac98);
  f.box(0.6, 0.28, 0.22, -0.14, 0, -0.35, WALL); for (const x of [-0.41, 0.13]) f.box(0.06, 0.28, 0.14, x, 0, -0.17, WALL); f.box(0.6, 0.06, 0.14, -0.14, 0.22, -0.17, WALL); f.plate(0.48, 0.2, 0.004, -0.14, 0.01, -0.238, 0xe08a50, true);
  f.box(0.58, 0.004, 0.34, -0.14, 0.28, -0.28, 0xc88a68); f.box(0.25, 0.02, 0.32, -0.305, 0.47, -0.28, C.darkwood); for (const x of [-0.41, -0.2]) f.box(0.016, 0.19, 0.016, x, 0.28, -0.14, C.darkwood);
  for (const [x, z] of [[-0.36, -0.32], [-0.25, -0.22]]) f.ball(0.075, x, 0.49, z, LEAF, false, 1.1, 0.4, 1.1);
  f.box(0.3, 0.46, 0.36, 0.31, 0, -0.28, dk(WALL, 0.97)); f.gable(0.38, 0.12, 0.44, 0.31, 0.46, -0.28, C.terracotta); f.box(0.304, 0.1, 0.364, 0.31, 0, -0.28, RED); f.shell('lb', 0.006, 0.19, 0.24, 0.462, 0.15, -0.28, 0xb8503a);
  for (const x of [0.25, 0.38]) f.plate(0.05, 0.085, 0.006, x, 0.3, -0.098, 0xffc070, true); f.box(0.26, 0.05, 0.075, 0.31, 0.255, -0.063, C.darkwood); f.box(0.17, 0.055, 0.075, 0.31, 0, -0.055, STONE);
  for (let k = 0; k < 7; k++) f.add(new THREE.BoxGeometry(0.086, 0.01, 0.17), -0.398 + k * 0.086, 0.236, -0.02, k % 2 ? 0xf0dcb0 : CLOTH, false, 0, 0.26);
  for (const [x, z, c] of [[-0.17, 0.17, WHITE], [-0.09, 0.14, CLOTH], [-0.38, 0.22, 0xb89ad0], [0.12, 0.2, LINEN], [0.04, 0.22, 0xe8c070], [0.36, 0.2, 0x5a7a4a], [-0.06, 0.4, LINEN], [-0.17, 0.42, 0xc8a070], [0.24, 0.4, 0x7a94b8], [0.35, 0.4, 0xc89a5a]]) blob(f, x, z, 0.05, c);
  f.box(0.04, 0.07, 0.03, 0.12, 0.08, 0.22, GINGER); f.box(0.04, 0.07, 0.03, 0.35, 0.09, 0.22, GINGER);
}

/** Moyen Âge : le barbier-chirurgien */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0x9a5a40, C.slate, 0x8a6a4a][v], CLOTH = [0xb8322c, 0x3a5a9a, 0x4a7a4a][v], W = C.darkwood;
  f.box(0.86, 0.003, 0.42, 0, -0.009, 0.24, 0xcdb894); pavers(f, -0.42, 0.4, 0.02, 0.44, 9, 5, 0xc0b4a0, 41, 0.35);
  // la maison étroite à pignon sur rue : le rez-de-chaussée de pierre, deux étages en encorbellement, pans de bois
  const bx = -0.2, z0 = -0.06, z1 = -0.03, z2 = 0;
  f.box(0.42, 0.2, 0.4, bx, 0, z0 - 0.2, STONE); for (let k = 0; k < 12; k++) f.add(slab(0.045 + H(k, 51) * 0.03, 0.024, 0.005), bx - 0.18 + H(k, 52) * 0.36, 0.02 + H(k, 53) * 0.16, z0 + 0.001, dk(STONE, 0.86 + H(k, 54) * 0.2));
  for (let k = 0; k < 6; k++) f.shell('lbd', 0.005, 0.026, 0.05, bx + 0.212, 0.02 + H(k, 55) * 0.14, z0 - 0.04 - k * 0.06, dk(STONE, 0.86 + H(k, 56) * 0.2));
  f.box(0.45, 0.17, 0.43, bx, 0.2, z1 - 0.215, PLASTER); f.box(0.48, 0.02, 0.46, bx, 0.36, z2 - 0.23, W);
  for (let k = 0; k < 7; k++) f.shell('t', 0.02, 0.018, 0.03, bx - 0.2 + k * 0.066, 0.184, z1 - 0.014, W);
  for (const y of [0.2, 0.345]) { f.plate(0.455, 0.016, 0.008, bx, y, z1 + 0.002, W); f.shell('lbfd', 0.008, 0.016, 0.43, bx + 0.227, y, z1 - 0.215, W); }
  for (const x of [-0.22, -0.075, 0.075, 0.22]) f.plate(0.015, 0.15, 0.007, bx + x, 0.2, z1 + 0.002, W); for (const [x, s] of [[-0.148, 1], [0.148, -1]]) f.add(slab(0.011, 0.17, 0.007), bx + x, 0.275, z1 + 0.002, W, false, s * 0.6);
  for (const z of [0, -0.14, -0.28, -0.42]) f.shell('lbd', 0.008, 0.15, 0.015, bx + 0.227, 0.2, z1 - 0.006 + z, W); for (const z of [-0.07, -0.35]) f.add(new THREE.BoxGeometry(0.007, 0.18, 0.011), bx + 0.226, 0.275, z1 + z, W, false, 0, z > -0.2 ? 0.68 : -0.68);
  const R = 0.34, rw = 0.44;
  tiledRoof(p, f.X(bx, z2 - 0.22), 0.012 + 0.38, f.Z(bx, z2 - 0.22), rw, 0.48, R, ROOF, PLASTER, PI / 2, 7, 0.026);
  // le pignon : poinçon, entrait, écharpes, la fenêtre du grenier et la potence de l'enseigne
  f.plate(0.014, 0.3, 0.007, bx, 0.38, z2 + 0.001, W); f.plate(0.26, 0.014, 0.007, bx, 0.52, z2 + 0.002, W); for (const s of [-1, 1]) f.add(slab(0.012, 0.18, 0.007), bx + s * 0.12, 0.45, z2 + 0.002, W, false, s * 0.62);
  f.plate(0.07, 0.075, 0.008, bx, 0.415, z2 + 0.004, 0xffd68a, true); f.plate(0.005, 0.075, 0.01, bx, 0.415, z2 + 0.005, W); f.plate(0.07, 0.005, 0.01, bx, 0.45, z2 + 0.005, W); f.plate(0.05, 0.05, 0.008, bx, 0.555, z2 + 0.004, C.win, true);
  f.box(0.075, 0.3, 0.075, bx - 0.13, 0.5, -0.33, STONE); f.box(0.095, 0.02, 0.095, bx - 0.13, 0.8, -0.33, dk(STONE, 0.8)); K.smoke(...f.w(bx - 0.13, 0.86, -0.33), 0);
  // l'étage : deux fenêtres à volets et jardinières ; le derrière
  for (const x of [-0.148, 0, 0.148]) { if (x) { f.plate(0.05, 0.07, 0.008, bx + x, 0.245, z1 + 0.004, x < 0 ? 0xffd68a : C.win, true); f.plate(0.004, 0.07, 0.01, bx + x, 0.245, z1 + 0.005, W); } else { f.plate(0.08, 0.08, 0.008, bx, 0.24, z1 + 0.004, 0xffd68a, true); f.plate(0.004, 0.08, 0.01, bx, 0.24, z1 + 0.005, W); f.box(0.1, 0.022, 0.03, bx, 0.217, z1 + 0.018, W); flowers(f, bx, 0.243, z1 + 0.018, 4, 0.085, 61); } }
  for (const [x, y] of [[-0.12, 0.25], [0.1, 0.25], [0, 0.07], [0, 0.44]]) f.shell('b', 0.07, 0.08, 0.006, bx + x, y, y > 0.2 && y < 0.4 ? -0.462 : y > 0.4 ? -0.442 : -0.462, y > 0.2 ? C.win : 0xffc870, true);
  // la boutique : l'étal rabattu et ses pots, le bocal de sangsues, la porte et sa lanterne
  f.plate(0.17, 0.09, 0.006, bx - 0.085, 0.075, z0 + 0.002, 0xffc870, true); for (const u of [-0.055, 0, 0.055]) f.plate(0.006, 0.09, 0.009, bx - 0.085 + u, 0.075, z0 + 0.002, W);
  f.box(0.19, 0.01, 0.08, bx - 0.085, 0.062, z0 + 0.04, C.wood); for (const s of [-1, 1]) f.shell('tb', 0.01, 0.062, 0.01, bx - 0.085 + s * 0.08, 0, z0 + 0.07, W); f.add(new THREE.BoxGeometry(0.19, 0.008, 0.07), bx - 0.085, 0.176, z0 + 0.034, C.wood, false, 0, 0.35);
  f.cyl(0.02, 0.018, 0.034, 8, bx - 0.145, 0.072, z0 + 0.045, 0xa8d0c8); for (let k = 0; k < 3; k++) f.box(0.005, 0.014, 0.005, bx - 0.155 + k * 0.01, 0.08, z0 + 0.065, 0x2a2a20, false, k - 1);
  f.cyl(0.013, 0.013, 0.03, 6, bx - 0.1, 0.072, z0 + 0.045, C.terracotta); f.cyl(0.024, 0.014, 0.014, 8, bx - 0.055, 0.072, z0 + 0.05, COPPER); f.cyl(0.012, 0.012, 0.026, 6, bx - 0.02, 0.072, z0 + 0.045, 0x5a8a6a);
  f.plate(0.095, 0.165, 0.008, bx + 0.12, 0, z0 + 0.002, C.door); f.plate(0.12, 0.018, 0.02, bx + 0.12, 0.165, z0 + 0.004, dk(STONE, 0.8)); f.ball(0.006, bx + 0.15, 0.08, z0 + 0.012, C.gold); f.box(0.12, 0.012, 0.05, bx + 0.12, -0.002, z0 + 0.03, dk(STONE, 0.95));
  lantern(p, f.X(bx + 0.045, z0 + 0.05), 0.012 + 0.185, f.Z(bx + 0.045, z0 + 0.05));
  // l'enseigne : le bassin de cuivre à l'échancrure, pendu à sa potence, qui se balance ; le poteau aux linges
  { const x = bx - 0.22, z = z2 + 0.09; f.box(0.011, 0.011, 0.13, x, 0.365, z - 0.05, IRON); const piv = f.w(x, 0.365, z), g = f.on((K.swing ?? K.sway)(piv, [1, 0, 0], 0.16, 0.7), piv);
    for (const s of [-1, 1]) g.box(0.003, 0.035, 0.003, x + s * 0.026, 0.332, z, IRON); g.add(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 12, 1, false, 0.5, PI * 2 - 1).rotateX(PI / 2), x, 0.29, z, COPPER); g.add(new THREE.CircleGeometry(0.026, 10), x, 0.292, z + 0.0065, dk(COPPER, 0.75)); }
  f.cyl(0.03, 0.035, 0.02, 8, 0.055, 0, 0.03, dk(STONE, 0.85)); pole(K, f, 0.055, 0.045, 0.03, 0.017, 0.2, [0xc8382e], C.gold); f.tube([0.055, 0.2, 0.03], [0.02, 0.2, z1], 0.004, IRON, false, 4);
  // les tréteaux de l'arracheur de dents : l'estrade, la toile à la molaire, le dais rayé, le chapelet de dents
  const sx = 0.285, sz = -0.03, sy = 0.075;
  f.box(0.37, 0.012, 0.3, sx, sy - 0.012, sz, C.wood); for (let k = 1; k < 5; k++) f.add(new THREE.PlaneGeometry(0.003, 0.3).rotateX(-PI / 2), sx - 0.185 + k * 0.074, sy + 0.001, sz, W); f.shell('tb', 0.36, sy - 0.012, 0.29, sx, 0, sz, 0x4a3a30);
  for (let k = 0; k < 5; k++) f.plate(0.04, 0.045, 0.006, sx - 0.146 + k * 0.073, 0.018, sz + 0.147, k % 2 ? LINEN : CLOTH, false, 0, 0);
  for (const s of [-1, 1]) f.shell('tb', 0.014, 0.36, 0.014, sx + s * 0.175, 0, sz - 0.14, W); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.31, 0.012, sx + s * 0.175, 0, sz + 0.0, W);
  f.box(0.34, 0.26, 0.006, sx, sy, sz - 0.14, dk(CLOTH, 0.85)); f.plate(0.34, 0.02, 0.004, sx, sy + 0.012, sz - 0.136, LINEN);
  for (const x of [-0.115, 0.115]) { const y = sy + 0.12, z = sz - 0.135; f.plate(0.05, 0.036, 0.006, sx + x, y + 0.024, z, WHITE); for (const s of [-1, 1]) { f.plate(0.017, 0.028, 0.006, sx + x + s * 0.0165, y, z, WHITE); f.ball(0.014, sx + x + s * 0.012, y + 0.058, z, WHITE, false, 1, 0.8, 0.25); } }
  for (let k = 0; k < 7; k++) f.add(new THREE.BoxGeometry(0.0545, 0.006, 0.11), sx - 0.1635 + k * 0.0545, 0.35, sz - 0.1, k % 2 ? LINEN : CLOTH, false, 0, 0.32);
  // l'enseigne des tréteaux : une molaire géante au bout de sa hampe
  { const y = 0.43, z = sz - 0.145, T = 0xfaf4e2; f.shell('tb', 0.014, 0.1, 0.014, sx, 0.34, z, W); f.cyl(0.058, 0.047, 0.056, 9, sx, y + 0.036, z, T); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.add(new THREE.SphereGeometry(0.031, 6, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.6, 1), sx + a * 0.026, y + 0.09, z + b * 0.024, T); for (const [a, b] of [[-0.03, 0.012], [0.03, 0.012], [0, -0.026]]) f.cyl(0.022, 0.006, 0.06, 6, sx + a, y - 0.022, z + b, dk(T, 0.94)); }
  f.tube([sx - 0.175, 0.31, sz + 0.004], [sx + 0.175, 0.31, sz + 0.004], 0.0025, ROPE, false, 3); for (let k = 0; k < 9; k++) f.box(0.01, 0.014, 0.007, sx - 0.15 + k * 0.0375, 0.294 - Math.sin((k + 1) * 0.314) * 0.004, sz + 0.004, WHITE);
  { // le patient cramponné, le barbier qui tire à deux mains sur la pince, l'aide et son maillet (l'anesthésie), le tambour
    const s = f.sub(sx + 0.03, sz - 0.01, -0.8); s.box(0.07, 0.05, 0.065, 0, sy, 0, W); s.box(0.07, 0.07, 0.01, 0, sy + 0.05, -0.034, W);
    const g = folk(K, s, 0, 0, 0, 0xd8b04a, { sit: true, y: sy + 0.05, legs: 0x5a7a4a, hair: 0x8a5a30, L: [-0.075, sy + 0.16, 0.03], work: { s: 1, amp: 0.7, freq: 2.6, axis: [0, 0, 1] }, R: [0.075, sy + 0.17, 0.02] }); g.plate(0.018, 0.014, 0.004, 0, sy + 0.137, 0.0165, 0x5a1a1a);
    folk(K, s, 0.015, 0.115, PI + 0.1, CLOTH, { y: sy, step: 0.032, apron: LINEN, hair: 0x2a2a2e, hat: 'cap', hatColor: 0x3a3a40, legs: 0x3a3a48, L: [-0.012, sy + 0.125, 0.055], work: { s: 1, amp: 0.14, freq: 1.3, phase: 1, tool: (h, w) => { for (const u of [-1, 1]) h.tube([w[0] + u * 0.006, w[1], w[2]], [0.002, sy + 0.142, 0.098], 0.003, IRON, false, 3); } }, R: [0.014, sy + 0.125, 0.055] });
    folk(K, s, 0.0, -0.075, 0, 0x7a8a9a, { y: sy, hair: 0x4a3426, L: [-0.006, sy + 0.21, 0.0], R: [0.008, sy + 0.195, 0.0], work: { s: 1, amp: 0.4, freq: 0.6, phase: 2, tool: (h, w) => { h.box(0.007, 0.07, 0.007, w[0] - 0.006, w[1] - 0.01, w[2], W); h.add(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 8).rotateX(PI / 2), w[0] - 0.006, w[1] + 0.07, w[2], C.wood); } } }); }
  { const g = folk(K, f, sx + 0.13, sz + 0.07, 0.55, 0xe0a03a, { y: sy, hat: 'cone', hatColor: CLOTH, legs: CLOTH, L: [-0.03, sy + 0.1, 0.045], work: { s: 1, amp: 0.45, freq: 3, tool: (h, w) => h.tube([w[0], w[1], w[2]], [w[0] - 0.018, w[1] - 0.004, w[2] + 0.035], 0.003, C.wood, false, 3) }, R: [0.035, sy + 0.125, 0.04] });
    g.cyl(0.036, 0.036, 0.045, 10, 0, sy + 0.035, 0.066, C.wood); g.cyl(0.034, 0.034, 0.004, 10, 0, sy + 0.08, 0.066, LINEN); for (const y of [0.037, 0.072]) g.wall(0.038, 0.038, 0.008, 10, 0, sy + y, 0.066, CLOTH); }
  // la file : la joue bandée qui s'éclipse sur la pointe des pieds, la mère et le garnement qui freine, celui qui se bouche les oreilles
  { const g = folk(K, f, 0.42, 0.24, 1.2, 0x6a7a9a, { legs: 0x4a3a30, step: 0.03, hair: 0x4a3426, L: [-0.05, 0.1, 0.035], R: [0.05, 0.12, 0.03] }); g.box(0.04, 0.042, 0.011, 0, 0.142, 0, LINEN); for (const s of [-1, 1]) g.box(0.008, 0.026, 0.01, s * 0.01, 0.184, 0, LINEN, false, s * 0.6); g.ball(0.013, 0.017, 0.152, 0.006, 0xe88a7a); }
  folk(K, f, 0.09, 0.2, 2.2, 0xc89a4a, { legs: 0x5a4a3a, hair: 0x2a2a2e, apron: undefined, L: [-0.031, 0.16, 0.0], R: [0.031, 0.16, 0.0] });
  folk(K, f, 0.24, 0.28, -2.5, 0x8a4a6a, { skirt: 0x8a4a6a, apron: LINEN, hair: 0xe8dcc0, long: true, L: [-0.045, 0.085, -0.05] });
  { const g = f.sub(0.31, 0.345, -2.5, 0.72); folk(K, g, 0, 0, 0, 0x5a8a5a, { step: 0.045, legs: 0x5a4a3a, hair: 0xd8b060, R: [0.02, 0.19, 0.045], L: [-0.055, 0.1, -0.02] }); }
  // la coupe au bol : le bol de bois sur la tête, l'apprenti et ses forces, les deux frères déjà coiffés pareil
  const bowlCut = (x: number, z: number, ry: number, c: number, k = 1) => { const g = f.sub(x, z, ry, k); folk(K, g, 0, 0, 0, c, { legs: 0x5a4a3a, hair: 0xb8803a }); g.shell('b', 0.044, 0.024, 0.042, 0, 0.162, -0.002, 0xb8803a); };
  { const s = f.sub(-0.24, 0.215, 0.35); s.cyl(0.03, 0.036, 0.05, 7, 0, 0, 0, C.wood); draped(s, 0, 0, 0, 0.05, LINEN, { hair: 0xb8803a }); s.shell('tb', 0.042, 0.016, 0.042, 0, 0.152, 0, 0xb8803a);
    s.add(new THREE.SphereGeometry(0.034, 9, 4, 0, PI * 2, 0, PI / 2), 0, 0.166, 0, 0x8a5a34); s.cyl(0.014, 0.018, 0.008, 7, 0, 0.196, 0, dk(0x8a5a34, 0.85));
    folk(K, s, 0.085, 0.02, -PI / 2 + 0.1, 0x8a9a5a, { legs: 0x4a3a30, apron: LINEN, hair: 0x4a3426, L: [-0.02, 0.19, 0.055], R: [0.02, 0.155, 0.05], work: { s: 1, amp: 0.16, freq: 1.9, phase: 0.5, tool: (h, w) => { for (const u of [-1, 1]) h.box(0.006, 0.006, 0.042, w[0] + u * 0.006, w[1] - 0.003, w[2] + 0.028, STEEL, false, 0, u * 0.15); } } }); locks(s, 0, 0.07, 0.07, 8, 0xb8803a, 71); }
  bowlCut(-0.41, 0.17, 0.9, 0x7a5a8a); bowlCut(-0.4, 0.28, 1.1, 0x5a7a9a, 0.8);
  // le moine à la tonsure neuve qui se mire dans le tonneau, le chaudron d'eau chaude, le linge des bandes, les simples
  { const g = folk(K, f, -0.02, 0.33, -1.0, 0x6a4a34, { skirt: 0x5a3e2c, bald: true, skin: 0xf0c8a4, L: [-0.02, 0.1, 0.04], R: [0.05, 0.1, 0.03] }); g.shell('tb', 0.039, 0.014, 0.039, 0, 0.158, 0, 0x4a3020); g.box(0.03, 0.05, 0.016, 0, 0.11, -0.024, 0x5a3e2c); g.box(0.057, 0.008, 0.037, 0, 0.08, 0, ROPE); }
  f.cyl(0.042, 0.038, 0.08, 9, -0.1, 0, 0.375, C.wood); for (const y of [0.012, 0.06]) f.wall(0.0425, 0.041, 0.007, 9, -0.1, y, 0.375, IRON); f.p.water(discWater(0.037, 9, 0.03), f.X(-0.1, 0.375), f.base + 0.082, f.Z(-0.1, 0.375), 0x4fa2c2);
  { const x = 0.13, z = -0.33; for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; f.tube([x + Math.cos(a) * 0.07, 0, z + Math.sin(a) * 0.07], [x, 0.17, z], 0.005, W, false, 4); } f.cyl(0.04, 0.03, 0.045, 9, x, 0.045, z, IRON); f.cyl(0.036, 0.036, 0.003, 9, x, 0.09, z, 0x9ac8d8); for (const [dx, dz] of [[0, 0.016], [0.018, -0.008], [-0.018, -0.008]]) f.cone(0.013, 0.045, 5, x + dx, 0.0, z + dz, 0xffa040, true); K.smoke(...f.w(x, 0.14, z), 0); }
  for (const x of [0.22, 0.45]) f.shell('tb', 0.012, 0.22, 0.012, x, 0, -0.36, W); f.tube([0.22, 0.212, -0.36], [0.45, 0.212, -0.36], 0.002, ROPE, false, 3); for (let k = 0; k < 5; k++) f.box(0.02, 0.08 + (k % 2) * 0.03, 0.003, 0.255 + k * 0.04, 0.21 - 0.08 - (k % 2) * 0.03, -0.36, k % 3 ? LINEN : 0xe0a898);
  f.box(0.22, 0.018, 0.1, -0.3, -0.008, 0.425, 0x7a5a40); for (const s of [-1, 1]) f.box(0.23, 0.022, 0.008, -0.3, -0.004, 0.425 + s * 0.053, W); for (let j = 0; j < 2; j++) for (let k = 0; k < 5; k++) { f.ball(0.019, -0.385 + k * 0.042, 0.022, 0.405 + j * 0.042, j ? 0x8aa86a : 0x5a8a4a, false, 1, 1.2, 1); if ((k + j) % 2) f.box(0.01, 0.01, 0.01, -0.385 + k * 0.042, 0.042, 0.405 + j * 0.042, j ? 0xb08ad8 : 0xf2e08a); }
  // le cochon qui fouille, le banc où l'on attend (l'un prie, l'autre se tient la mâchoire), le lierre, la girouette au rasoir, la fenêtre du flanc
  { const g = f.sub(0.02, 0.46, 2.5), PIG = 0xe8a898; g.shell('', 0.07, 0.036, 0.036, 0, 0.018, 0, PIG); g.box(0.03, 0.028, 0.028, 0.044, 0.018, 0, PIG); g.box(0.01, 0.014, 0.016, 0.062, 0.02, 0, dk(PIG, 0.82)); for (const s of [-1, 1]) { g.box(0.01, 0.012, 0.004, 0.042, 0.046, s * 0.011, dk(PIG, 0.85)); for (const x of [-0.022, 0.022]) g.shell('tb', 0.01, 0.018, 0.01, x, 0, s * 0.01, dk(PIG, 0.9)); } g.box(0.006, 0.014, 0.004, -0.037, 0.044, 0, PIG, false, 0.5); }
  f.box(0.05, 0.012, 0.15, -0.445, 0.044, 0.02, C.wood); for (const d of [-0.055, 0.055]) f.shell('tb', 0.04, 0.044, 0.012, -0.445, 0, 0.02 + d, W);
  folk(K, f, -0.44, -0.015, 1.3, 0x9a8a5a, { sit: true, y: 0.056, legs: 0x4a3a30, hair: 0x4a3426, L: [-0.006, 0.13, 0.04], R: [0.006, 0.13, 0.04] }); { const g = folk(K, f, -0.44, 0.055, 1.1, 0xb86a4a, { sit: true, y: 0.056, skirt: 0xb86a4a, hair: 0xe8dcc0, long: true, L: [-0.024, 0.15, 0.012], R: [0.03, 0.09, 0.05] }); g.ball(0.012, -0.018, 0.146, 0.012, 0xe88a7a); }
  for (let k = 0; k < 9; k++) f.ball(0.026 - (k % 3) * 0.004, bx + 0.216, 0.03 + Math.floor(k / 3) * 0.055, -0.36 - (k % 3) * 0.035 + (Math.floor(k / 3) % 2) * 0.016, dk(LEAF, 0.85 + H(k, 63) * 0.3), false, 0.45, 1, 1);
  f.cyl(0.003, 0.003, 0.1, 4, bx, 0.72, 0.0, IRON); f.box(0.075, 0.022, 0.004, bx + 0.012, 0.795, 0.0, STEEL, false, 0, 0.5); f.box(0.035, 0.012, 0.007, bx - 0.04, 0.8, 0.022, W, false, 0, 0.5);
  f.shell('lb', 0.006, 0.07, 0.07, bx + 0.212, 0.08, -0.2, 0xffc870, true); f.shell('lbd', 0.009, 0.07, 0.005, bx + 0.212, 0.08, -0.198, W); f.shell('lb', 0.006, 0.07, 0.06, bx + 0.228, 0.245, -0.17, 0xffd68a, true); f.shell('lbd', 0.009, 0.07, 0.005, bx + 0.228, 0.245, -0.168, W);
  { const g = f.sub(0.11, 0.42, 0.5); g.box(0.045, 0.028, 0.028, 0, 0.012, 0, 0x8a5a3a); g.box(0.01, 0.03, 0.01, 0.022, 0.03, 0, 0x8a5a3a); g.box(0.014, 0.012, 0.012, 0.026, 0.056, 0, 0x8a5a3a); g.box(0.006, 0.008, 0.006, 0.026, 0.067, 0, 0xd8382e); g.box(0.012, 0.026, 0.01, -0.024, 0.028, 0, 0x3a4a3a, false, 0.4); }
  if (K.far) far2(K.far(), ROOF, CLOTH);
}
function far2(q: Parts, ROOF: number, CLOTH: number) {
  const f = new Lean(q), W = C.darkwood, bx = -0.2;
  f.box(0.86, 0.003, 0.42, 0, -0.009, 0.24, 0xc4b498);
  f.box(0.42, 0.2, 0.4, bx, 0, -0.26, STONE); f.box(0.45, 0.17, 0.43, bx, 0.2, -0.245, PLASTER); f.box(0.48, 0.02, 0.46, bx, 0.365, -0.23, W); q.gable(0.46, 0.35, 0.53, bx, 0.012 + 0.375, -0.225, ROOF, PI / 2); q.gable(0.47, 0.3, 0.45, bx, 0.012 + 0.375, -0.225, PLASTER, PI / 2);
  for (const y of [0.2, 0.345]) f.plate(0.455, 0.016, 0.008, bx, y, -0.028, W); for (const x of [-0.22, -0.075, 0.075, 0.22]) f.plate(0.015, 0.15, 0.007, bx + x, 0.2, -0.028, W); f.plate(0.26, 0.014, 0.007, bx, 0.52, 0.014, W);
  for (const x of [-0.148, 0]) f.plate(0.06, 0.075, 0.008, bx + x, 0.245, -0.026, 0xffd68a, true); f.plate(0.07, 0.075, 0.008, bx, 0.415, 0.014, 0xffd68a, true); f.plate(0.17, 0.09, 0.006, bx - 0.085, 0.075, -0.058, 0xffc870, true); f.plate(0.095, 0.165, 0.008, bx + 0.12, 0, -0.058, C.door);
  f.box(0.075, 0.3, 0.075, bx - 0.13, 0.5, -0.33, STONE); f.box(0.095, 0.075, 0.066, 0.285, 0.44, -0.175, 0xfaf4e2);
  f.box(0.37, 0.075, 0.3, 0.285, 0, -0.03, C.wood); f.box(0.34, 0.26, 0.008, 0.285, 0.075, -0.17, dk(CLOTH, 0.85)); for (let k = 0; k < 5; k++) f.add(new THREE.BoxGeometry(0.0763, 0.008, 0.11), 0.1324 + k * 0.0763, 0.35, -0.13, k % 2 ? LINEN : CLOTH, false, 0, 0.32);
  for (const [x, z, c, y] of [[0.315, -0.04, 0xd8b04a, 0.13], [0.235, 0.04, CLOTH, 0.1], [0.37, -0.09, 0x7a8a9a, 0.1], [0.415, 0.04, 0xe0a03a, 0.1], [0.09, 0.2, 0xc89a4a, 0.05], [0.42, 0.24, 0x6a7a9a, 0.05], [0.24, 0.28, 0x8a4a6a, 0.05], [-0.24, 0.215, LINEN, 0.05], [-0.16, 0.2, 0x8a9a5a, 0.05], [-0.41, 0.17, 0x7a5a8a, 0.05], [-0.4, 0.28, 0x5a7a9a, 0.03], [-0.02, 0.33, 0x6a4a34, 0.05]]) blob(f, x, z, y, c);
  f.box(0.05, 0.03, 0.05, -0.24, 0.17, 0.215, 0x8a5a34); f.cyl(0.042, 0.038, 0.08, 6, -0.1, 0, 0.375, C.wood); f.box(0.22, 0.035, 0.1, -0.3, 0, 0.425, 0x6a8a4a);
}

/** Âge industriel : le salon de barbier */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BRICK = [0xb4685c, 0xa86048, 0xb87a5c][v], PAINT = [0x2f4a3e, 0x5a2430, 0x23405a][v], TRIM = C.cream, STRIPE = [0xc8382e, 0x3a6ab8, 0x2f7a5a][v];
  f.box(0.94, 0.006, 0.56, 0, -0.009, 0.2, 0xc4bcb0); for (let k = 1; k < 9; k++) f.add(new THREE.PlaneGeometry(0.003, 0.5).rotateX(-PI / 2), -0.47 + k * 0.104, -0.002, 0.17, 0xa09888); for (const z of [0.06, 0.24]) f.add(new THREE.PlaneGeometry(0.94, 0.003).rotateX(-PI / 2), 0, -0.002, z, 0xa09888); f.box(0.94, 0.008, 0.035, 0, -0.008, 0.455, 0x9a9488);
  // l'immeuble de brique : cordons de pierre, corniche, chaînage ; le coin coupé, où la tourelle repose sur le poteau géant
  const bx = -0.1, zf = -0.1, tx = 0.35, tz = -0.13;
  f.box(0.72, 0.56, 0.36, bx, 0, -0.28, BRICK); f.box(0.18, 0.56, 0.2, 0.35, 0, -0.36, BRICK);
  for (const [y, h] of [[0.265, 0.018], [0.5, 0.02], [0.555, 0.03]]) { f.box(0.74, h, 0.38, bx, y, -0.28, TRIM); f.box(0.2, h, 0.22, 0.35, y, -0.36, TRIM); }
  for (let k = 0; k < 16; k++) f.add(slab(0.045, 0.014, 0.004), bx - 0.33 + H(k, 81) * 0.66, 0.29 + Math.floor(H(k, 82) * 11) * 0.019, zf + 0.001, dk(BRICK, 0.84 + H(k, 83) * 0.24)); for (let k = 0; k < 8; k++) f.shell('lbd', 0.004, 0.014, 0.045, 0.441, 0.03 + H(k, 84) * 0.44, -0.29 - H(k, 85) * 0.14, dk(BRICK, 0.84 + H(k, 86) * 0.24));
  // le toit : lanterneau de verre, cheminées, le réservoir d'eau chaude sur son trépied
  f.box(0.7, 0.004, 0.34, bx, 0.585, -0.28, 0x7a7a80); f.box(0.2, 0.03, 0.14, bx - 0.02, 0.585, -0.3, TRIM); f.gable(0.2, 0.05, 0.14, bx - 0.02, 0.615, -0.3, 0xffe2b0); for (const x of [-0.06, 0, 0.06]) f.gable(0.006, 0.055, 0.15, bx - 0.02 + x, 0.615, -0.3, IRON);
  f.box(0.06, 0.13, 0.1, bx + 0.29, 0.585, -0.38, dk(BRICK, 0.9)); for (const z of [-0.405, -0.36]) f.cyl(0.013, 0.016, 0.04, 6, bx + 0.29, 0.715, z, C.terracotta); K.smoke(...f.w(bx + 0.29, 0.78, -0.4), 1);
  for (let k = 0; k < 4; k++) f.shell('tb', 0.008, 0.07, 0.008, bx - 0.27 + (k % 2 ? 0.035 : -0.035), 0.585, -0.34 + (k > 1 ? 0.035 : -0.035), IRON); f.cyl(0.055, 0.055, 0.1, 9, bx - 0.27, 0.655, -0.34, 0xa87a50); for (const y of [0.67, 0.735]) f.wall(0.057, 0.057, 0.008, 9, bx - 0.27, y, -0.34, IRON); f.cone(0.062, 0.035, 9, bx - 0.27, 0.755, -0.34, 0x6a7a88);
  // le fronton et sa grande moustache dorée
  f.box(0.36, 0.05, 0.03, bx, 0.585, zf - 0.005, TRIM); f.box(0.24, 0.09, 0.028, bx, 0.6, zf - 0.005, TRIM); f.add(moustache(0.42, 0.03), bx, 0.705, zf + 0.018, C.gold); for (const s of [-1, 1]) f.box(0.01, 0.05, 0.01, bx + s * 0.07, 0.66, zf + 0.0, IRON);
  // l'étage : deux hautes fenêtres et l'oriel du milieu
  for (const x of [-0.24, 0.24]) { f.plate(0.085, 0.14, 0.006, bx + x, 0.32, zf + 0.002, x < 0 ? 0xffdfa0 : C.win, true); f.plate(0.004, 0.14, 0.009, bx + x, 0.32, zf + 0.002, TRIM); f.plate(0.085, 0.004, 0.009, bx + x, 0.39, zf + 0.002, TRIM); f.plate(0.11, 0.02, 0.016, bx + x, 0.46, zf + 0.004, TRIM); f.plate(0.11, 0.012, 0.024, bx + x, 0.308, zf + 0.006, TRIM); }
  f.box(0.22, 0.2, 0.06, bx, 0.285, zf + 0.03, PAINT); f.gable(0.24, 0.035, 0.1, bx, 0.485, zf + 0.02, 0x7a8a94); for (const x of [-0.066, 0, 0.066]) { f.plate(0.056, 0.14, 0.004, bx + x, 0.32, zf + 0.061, 0xffdfa0, true); f.plate(0.056, 0.004, 0.006, bx + x, 0.4, zf + 0.062, TRIM); }
  // le derrière : la réclame peinte à la moustache, la descente d'eau, les serviettes qui sèchent, le panier de linge
  { const g = f.sub(bx, -0.46, PI); g.plate(0.25, 0.17, 0.002, 0, 0.3, 0.001, 0xf0e4c4); g.plate(0.23, 0.15, 0.003, 0, 0.31, 0.001, PAINT); g.add(moustache(0.19, 0.005), 0, 0.385, 0.004, 0xf0e4c4); g.plate(0.14, 0.012, 0.004, 0, 0.33, 0.002, C.gold);
    g.shell('tb', 0.014, 0.55, 0.014, -0.335, 0, 0.008, 0x5a6068); g.tube([-0.3, 0.235, 0.022], [0.3, 0.235, 0.022], 0.0025, IRON, false, 3); for (let k = 0; k < 7; k++) if (k !== 3) g.box(0.055, 0.07 - (k % 2) * 0.014, 0.005, -0.27 + k * 0.088, 0.166 + (k % 2) * 0.014, 0.022, k % 3 === 1 ? STRIPE : WHITE); g.cyl(0.026, 0.02, 0.035, 7, 0.2, 0, 0.024, 0xc8a060); g.ball(0.022, 0.2, 0.036, 0.024, WHITE, false, 1, 0.6, 1); }
  for (const x of [-0.24, 0.24]) f.shell('b', 0.08, 0.14, 0.006, bx + x, 0.31, -0.463, C.win, true); f.shell('b', 0.08, 0.17, 0.006, bx + 0.1, 0, -0.463, C.door); for (const x of [-0.2, -0.05]) f.shell('b', 0.08, 0.09, 0.006, bx + x, 0.09, -0.463, C.win, true); f.shell('lb', 0.006, 0.14, 0.08, 0.441, 0.31, -0.36, C.win, true);
  // la devanture peinte : deux vitrines, fauteuils et miroirs derrière, la porte au milieu, l'enseigne à lettres d'or
  f.plate(0.7, 0.255, 0.014, bx, 0, zf + 0.005, PAINT); f.plate(0.66, 0.062, 0.01, bx, 0.194, zf + 0.016, dk(PAINT, 0.78)); neonWord(new Flat(p), 'BARBIER', bx, 0.199, zf + 0.023, 0.62, C.gold, C.gold, false);
  for (const s of [-1, 1]) {
    const x = bx + s * 0.2; f.plate(0.24, 0.14, 0.006, x, 0.04, zf + 0.014, 0xffe0a0, true); for (const u of [-0.12, 0, 0.12]) f.plate(0.008, 0.14, 0.01, x + u, 0.04, zf + 0.016, PAINT); f.plate(0.24, 0.006, 0.01, x, 0.145, zf + 0.016, PAINT);
    for (const u of [-0.06, 0.06]) { f.plate(0.05, 0.05, 0.003, x + u, 0.09, zf + 0.018, 0xd8e8f0); f.plate(0.036, 0.034, 0.004, x + u, 0.042, zf + 0.019, STRIPE); } for (let k = 0; k < 3; k++) f.plate(0.012, 0.022, 0.003, x - 0.02 + k * 0.02, 0.04, zf + 0.02, [0x5a8a6a, 0x8a5a3a, 0x6a8ab8][k]);
  }
  f.plate(0.1, 0.18, 0.01, bx, 0, zf + 0.012, dk(PAINT, 0.7)); f.plate(0.07, 0.11, 0.004, bx, 0.055, zf + 0.018, 0xffe0a0, true); f.ball(0.006, bx + 0.038, 0.085, zf + 0.022, C.gold);
  // la tourelle d'angle et son toit pointu, posée sur le poteau rayé géant
  f.cyl(0.115, 0.09, 0.035, 8, tx, 0.262, tz, TRIM); f.cyl(0.11, 0.11, 0.28, 8, tx, 0.297, tz, BRICK); f.cyl(0.125, 0.115, 0.022, 8, tx, 0.577, tz, TRIM); f.cone(0.135, 0.2, 8, tx, 0.599, tz, C.slate); f.cyl(0.004, 0.004, 0.13, 4, tx, 0.78, tz, IRON); f.box(0.07, 0.042, 0.004, tx + 0.037, 0.86, tz, TEAM_FLAG);
  for (const a of [-PI / 8, PI / 8, PI * 3 / 8, PI * 5 / 8]) for (const [w, h, y, r, c, gl] of [[0.05, 0.15, 0.36, 0.1035, 0xffdfa0, true], [0.07, 0.014, 0.345, 0.107, TRIM, false], [0.07, 0.018, 0.51, 0.106, TRIM, false]] as [number, number, number, number, number, boolean][]) f.plate(w, h, 0.004, tx + Math.sin(a) * r, y, tz + Math.cos(a) * r, c, gl, 0, a);
  f.cyl(0.062, 0.07, 0.024, 10, tx, 0, tz, dk(STONE, 0.9)); pole(K, f, tx, 0.052, tz, 0.036, 0.165, [0xd0382e, 0x2f5aa8], C.gold, true, 0.22);
  // les fauteuils du trottoir : la serviette chaude qui fume sur le visage du client, le barbier qui affûte sur son cuir
  { const s = f.sub(-0.19, 0.14, 0.45), RED = 0x9a2f2a;
    s.cyl(0.034, 0.04, 0.012, 9, 0, 0, 0, IRON); s.cyl(0.012, 0.012, 0.04, 6, 0, 0.012, 0, STEEL); s.box(0.08, 0.018, 0.08, 0, 0.05, 0, RED); s.add(new THREE.BoxGeometry(0.076, 0.11, 0.016), 0, 0.107, -0.064, RED, false, 0, -0.55); for (const d of [-1, 1]) s.box(0.012, 0.012, 0.075, d * 0.046, 0.09, -0.01, STEEL); s.box(0.06, 0.008, 0.03, 0, 0.02, 0.07, STEEL);
    s.add(new THREE.BoxGeometry(0.062, 0.1, 0.034), 0, 0.1, -0.034, LINEN, false, 0, -0.55); s.add(new THREE.BoxGeometry(0.07, 0.024, 0.085), 0, 0.078, 0.028, LINEN, false, 0, 0.12); for (const d of [-1, 1]) { s.shell('tb', 0.018, 0.05, 0.02, d * 0.016, 0.028, 0.066, 0x3a3a48); s.box(0.02, 0.012, 0.034, d * 0.016, 0.022, 0.074, 0x2a2420); }
    s.add(new THREE.BoxGeometry(0.036, 0.034, 0.036), 0, 0.166, -0.076, WHITE, false, 0, -0.55); s.ball(0.008, 0, 0.18, -0.054, 0xe8b894); s.add(new THREE.BoxGeometry(0.034, 0.03, 0.012), 0, 0.177, -0.096, 0x4a3426, false, 0, -0.55); K.smoke(...s.w(0, 0.21, -0.07), 0);
    folk(K, s, 0.13, 0.0, -PI / 2 + 0.5, WHITE, { legs: 0x2a2a30, apron: 0xe8e4da, hair: 0x2a2a2e, beard: [0x2a2a2e, 0.014], L: [-0.05, 0.13, 0.055], R: [0.018, 0.12, 0.055], work: { s: 1, amp: 0.3, freq: 1.4, tool: (h, w) => h.box(0.008, 0.006, 0.04, w[0] - 0.012, w[1], w[2] + 0.012, STEEL) } }); s.tube([0.048, 0.092, 0.02], [0.095, 0.128, 0.06], 0.006, 0x5a3420, false, 4); }
  // l'urne de cuivre aux serviettes chaudes ; celui qui sort, moustache au vent, et soulève son haut-de-forme ; la dame conquise
  f.box(0.06, 0.06, 0.05, -0.38, 0, 0.0, C.darkwood); f.cyl(0.026, 0.028, 0.05, 9, -0.38, 0.06, 0.0, COPPER); f.cone(0.027, 0.02, 9, -0.38, 0.11, 0.0, dk(COPPER, 0.85)); f.ball(0.006, -0.38, 0.133, 0.0, C.gold); K.smoke(...f.w(-0.38, 0.15, 0.0), 0); for (let k = 0; k < 3; k++) f.box(0.04, 0.012, 0.03, -0.32, 0.0 + k * 0.012, 0.015, k % 2 ? LINEN : WHITE);
  { const g = folk(K, f, -0.02, 0.02, 0.25, 0x2a2a34, { legs: 0x5a5a62, hair: 0x4a3020, L: [-0.045, 0.1, 0.02], R: [0.05, 0.2, 0.02], work: { s: 1, amp: 0.3, freq: 0.8, axis: [0, 0, 1], tool: (h, w) => { h.cup(0.02, 0.019, 0.04, 7, w[0], w[1] + 0.012, w[2], 0x1e1e24); h.cyl(0.03, 0.03, 0.005, 8, w[0], w[1] + 0.01, w[2], 0x1e1e24); } } }); g.add(moustache(0.075, 0.008), 0, 0.152, 0.021, 0x4a3020); g.plate(0.016, 0.05, 0.004, 0, 0.085, 0.019, WHITE); }
  { const g = folk(K, f, 0.12, 0.06, -1.1, 0xd88aa0, { skirt: 0xc87a94, hair: 0x8a5a30, hat: 'brim', hatColor: 0xf2e0c0, L: [-0.02, 0.12, 0.035], R: [0.045, 0.14, 0.035] }); g.tube([0.045, 0.14, 0.035], [0.05, 0.26, 0.03], 0.003, C.darkwood, false, 3); g.add(new THREE.ConeGeometry(0.07, 0.035, 8, 1, false), 0.05, 0.268, 0.03, 0xf6e4ec); }
  // le quatuor vocal en canotiers et gilets rayés, le chapeau aux pièces
  ([[0.13, 0.3, 0.45, 0], [0.215, 0.255, 0.2, 1], [0.305, 0.255, -0.05, 2], [0.39, 0.3, -0.35, 3]] as number[][]).forEach(([x, z, ry, i]) => {
    const g = folk(K, f, x, z, ry, WHITE, { legs: 0x3a3a48, hair: HAIR[i], hat: 'brim', hatColor: 0xf0dca8, L: i === 0 ? [-0.085, 0.16, 0.03] : [-0.03, 0.115, 0.04], R: i === 0 ? [0.03, 0.115, 0.04] : [0.08, 0.16, 0.03], work: { s: i === 0 ? -1 : 1, amp: 0.35, freq: 0.6, phase: i * 0.5, axis: [0, 0, 1] } });
    for (const u of [-0.018, 0, 0.018]) g.plate(0.009, 0.07, 0.004, u, 0.07, 0.0185, STRIPE); g.wall(0.0215, 0.022, 0.007, 7, 0, 0.181, 0, STRIPE); g.plate(0.028, 0.007, 0.004, 0, 0.15, 0.017, dk(HAIR[i], 0.9)); g.plate(0.012, 0.007, 0.003, 0, 0.141, 0.017, 0x5a1a1a);
  });
  f.cyl(0.03, 0.03, 0.004, 8, 0.26, 0, 0.37, 0x2a2a30); f.wall(0.017, 0.02, 0.022, 7, 0.26, 0.002, 0.37, 0x2a2a30); f.cyl(0.015, 0.015, 0.002, 7, 0.26, 0.018, 0.37, C.gold);
  // le cireur de souliers et son client au journal, sur l'estrade
  { const s = f.sub(-0.24, 0.335, 0.5); s.box(0.11, 0.05, 0.1, 0, 0, -0.02, C.darkwood); s.box(0.075, 0.05, 0.05, 0, 0.05, -0.03, 0x8a3a30); s.box(0.075, 0.08, 0.012, 0, 0.1, -0.056, 0x8a3a30);
    folk(K, s, 0, -0.022, 0, 0x5a6a5a, { sit: true, y: 0.1, legs: 0x4a4a52, hat: 'top', L: [-0.034, 0.15, 0.055], R: [0.034, 0.15, 0.055] }); for (const d of [-1, 1]) s.add(new THREE.BoxGeometry(0.036, 0.05, 0.003), d * 0.018, 0.163, 0.04, 0xf0ece0, false, 0, -0.2, d * 0.3); for (let k = 0; k < 3; k++) s.box(0.026, 0.003, 0.003, 0.018, 0.147 + k * 0.012, 0.043, 0x6a6a6a, false, 0, 0.3);
    s.box(0.03, 0.026, 0.04, 0.01, 0, 0.066, C.wood); folk(K, s, 0.03, 0.13, PI + 0.15, 0x8a7a5a, { sit: true, y: 0.018, legs: 0x4a4038, hat: 'cap', hatColor: 0x5a4a3a, L: [-0.02, 0.06, 0.05], R: [0.02, 0.06, 0.05], work: { s: 1, amp: 0.3, freq: 2.4, axis: [0, 1, 0], tool: (h, w) => h.box(0.02, 0.01, 0.014, w[0], w[1] - 0.014, w[2] + 0.01, 0x2a2420) } }); }
  // le réverbère à gaz et le grand-bi appuyé dessus
  f.cyl(0.013, 0.018, 0.03, 6, -0.43, 0, 0.36, 0x2f3a38); f.cyl(0.006, 0.008, 0.29, 5, -0.43, 0.03, 0.36, 0x2f3a38); f.cyl(0.022, 0.014, 0.042, 6, -0.43, 0.32, 0.36, 0xffd890, true); f.cone(0.028, 0.026, 6, -0.43, 0.362, 0.36, 0x2f3a38);
  { const g = f.sub(-0.4, 0.16, 1.45); g.add(new THREE.TorusGeometry(0.066, 0.004, 3, 14), 0, 0.07, 0, 0x2a2a2e); for (let k = 0; k < 4; k++) { const a = k * PI / 4; g.box(0.128, 0.002, 0.002, 0, 0.069, 0, STEEL, false, a); } g.add(new THREE.TorusGeometry(0.018, 0.004, 3, 8), -0.1, 0.022, 0, 0x2a2a2e); g.tube([0.0, 0.145, 0], [-0.06, 0.11, 0], 0.004, PAINT, false, 4); g.tube([-0.06, 0.11, 0], [-0.1, 0.022, 0], 0.004, PAINT, false, 4); g.box(0.03, 0.01, 0.02, -0.03, 0.146, 0, 0x5a3420); g.box(0.005, 0.005, 0.07, 0.012, 0.155, 0, 0x2a2a2e); g.tube([0, 0.07, 0], [0.006, 0.155, 0], 0.004, PAINT, false, 4); }
  dog(f, 0.02, 0.41, 0.3, 0xe8dcc8);
  // les lanternes de la façade, la réclame peinte sur le flanc, les pigeons, les jardinières
  for (const s of [-1, 1]) { f.box(0.006, 0.006, 0.03, bx + s * 0.066, 0.168, zf + 0.03, IRON); f.cyl(0.013, 0.008, 0.028, 6, bx + s * 0.066, 0.134, zf + 0.045, 0xffd890, true); f.cone(0.016, 0.014, 6, bx + s * 0.066, 0.162, zf + 0.045, IRON); }
  { const g = f.sub(0.44, -0.355, PI / 2); g.plate(0.17, 0.17, 0.002, 0, 0.06, 0.001, 0xf0e4c4); g.plate(0.15, 0.022, 0.003, 0, 0.2, 0.001, PAINT); g.cyl(0.03, 0.024, 0.03, 9, 0.03, 0.075, 0.003, STRIPE); g.ball(0.026, 0.03, 0.112, 0.004, WHITE, false, 1.1, 0.7, 0.3); g.add(slab(0.075, 0.016, 0.004), -0.04, 0.15, 0.003, STEEL, false, 0.7); g.add(slab(0.05, 0.012, 0.004), -0.052, 0.098, 0.003, C.darkwood, false, -0.9); }
  for (const [x, r] of [[-0.4, 0.4], [-0.36, -0.6], [0.02, 2.6], [0.08, 0.2]]) { const g = f.sub(x, zf - 0.005, r); g.shell('b', 0.024, 0.014, 0.014, 0, x > 0 ? 0.638 : 0.588, 0, 0xb8bcc4); g.shell('b', 0.01, 0.012, 0.01, 0.014, x > 0 ? 0.648 : 0.598, 0, 0x7a8a9a); }
  for (const x of [-0.24, 0.24]) { f.box(0.09, 0.018, 0.026, bx + x, 0.32, zf + 0.018, C.darkwood); flowers(f, bx + x, 0.344, zf + 0.018, 4, 0.08, 95 + Math.round(x * 10)); }
  // le gamin à la fausse moustache qui imite le quatuor, le couple qui écoute, le bouquet
  { const g = f.sub(0.1, 0.4, 0.25, 0.74); folk(K, g, 0, 0, 0, 0x5a7a9a, { legs: 0x4a4038, hair: 0xd8b060, L: [-0.075, 0.16, 0.03], R: [0.075, 0.16, 0.03] }); g.add(moustache(0.066, 0.006), 0, 0.152, 0.02, 0x2a2a2e); }
  { const g = folk(K, f, 0.41, 0.12, -0.2, 0x4a5a48, { legs: 0x3a3a40, hat: 'top', beard: [0x8a5a30, 0.03], R: [0.03, 0.1, 0.04] }); g.tube([0.03, 0.11, 0.04], [0.036, 0.0, 0.05], 0.0035, C.darkwood, false, 4); }
  { const g = folk(K, f, 0.34, 0.1, 0.1, 0x7a94c0, { skirt: 0x6a84b0, hair: 0x2a2a2e, hat: 'brim', hatColor: 0xd8b8c8, L: [-0.012, 0.1, 0.042], R: [0.012, 0.1, 0.042] }); g.ball(0.018, 0, 0.122, 0.044, 0xd84a5a); }
  if (K.far) far3(K.far(), BRICK, PAINT, STRIPE);
}
function far3(q: Parts, BRICK: number, PAINT: number, STRIPE: number) {
  const f = new Lean(q), bx = -0.1, zf = -0.1, tx = 0.35, tz = -0.13;
  f.box(0.94, 0.006, 0.56, 0, -0.009, 0.2, 0xbcb4a8);
  f.box(0.72, 0.56, 0.36, bx, 0, -0.28, BRICK); f.box(0.18, 0.56, 0.2, 0.35, 0, -0.36, BRICK); f.box(0.74, 0.03, 0.38, bx, 0.555, -0.28, C.cream); f.box(0.2, 0.03, 0.22, 0.35, 0.555, -0.36, C.cream); f.box(0.74, 0.02, 0.38, bx, 0.265, -0.28, C.cream);
  f.plate(0.7, 0.255, 0.014, bx, 0, zf + 0.005, PAINT); for (const s of [-1, 1]) { f.plate(0.24, 0.14, 0.006, bx + s * 0.2, 0.04, zf + 0.014, 0xffe0a0, true); f.plate(0.085, 0.14, 0.006, bx + s * 0.24, 0.32, zf + 0.002, C.win, true); } f.plate(0.42, 0.04, 0.006, bx, 0.2, zf + 0.014, C.gold);
  f.box(0.22, 0.22, 0.06, bx, 0.285, zf + 0.03, PAINT); f.plate(0.19, 0.14, 0.004, bx, 0.32, zf + 0.061, 0xffdfa0, true); f.box(0.24, 0.1, 0.03, bx, 0.585, zf - 0.005, C.cream);
  f.add(moustache(0.42, 0.03), bx, 0.705, zf + 0.018, C.gold); f.box(0.2, 0.07, 0.14, bx - 0.02, 0.585, -0.3, 0xe8dcc0); f.box(0.06, 0.16, 0.1, bx + 0.29, 0.585, -0.38, dk(BRICK, 0.9)); f.cyl(0.055, 0.055, 0.17, 7, bx - 0.27, 0.585, -0.34, 0xa87a50); f.cone(0.062, 0.035, 7, bx - 0.27, 0.755, -0.34, 0x6a7a88);
  f.cyl(0.11, 0.11, 0.31, 8, tx, 0.27, tz, BRICK); f.cyl(0.125, 0.115, 0.022, 8, tx, 0.577, tz, C.cream); f.cone(0.135, 0.2, 8, tx, 0.599, tz, C.slate); f.wall(0.111, 0.111, 0.13, 8, tx, 0.36, tz, 0xe8c890, true); f.cyl(0.062, 0.07, 0.03, 8, tx, 0, tz, dk(STONE, 0.9));
  for (const [x, z, c] of [[-0.13, 0.09, WHITE], [-0.02, 0.02, 0x2a2a34], [0.12, 0.06, 0xd88aa0], [-0.24, 0.32, 0x5a6a5a], [-0.2, 0.44, 0x8a7a5a], [0.13, 0.3, STRIPE], [0.215, 0.255, STRIPE], [0.305, 0.255, STRIPE], [0.39, 0.3, STRIPE], [0.41, 0.12, 0x4a5a48], [0.34, 0.1, 0x7a94c0]]) blob(f, x, z, c === 0x5a6a5a ? 0.1 : 0.05, c); for (const [x, z] of [[0.13, 0.3], [0.215, 0.255], [0.305, 0.255], [0.39, 0.3]]) f.box(0.06, 0.012, 0.06, x, 0.186, z, 0xf0dca8);
  f.box(0.08, 0.1, 0.12, -0.19, 0.03, 0.13, 0x9a2f2a); f.box(0.06, 0.05, 0.09, -0.19, 0.1, 0.14, LINEN); f.box(0.012, 0.32, 0.012, -0.43, 0, 0.36, 0x2f3a38); f.box(0.035, 0.05, 0.035, -0.43, 0.32, 0.36, 0xffd890, true);
}

/** Portrait de vitrine : une coiffure à la mode (carton, visage, cheveux) sur une façade tournée vers +z */
function poster(f: Lean, x: number, y: number, z: number, bg: number, hair: number, kind: number) {
  f.plate(0.06, 0.08, 0.004, x, y, z, bg); f.plate(0.022, 0.028, 0.006, x, y + 0.024, z, 0xe8b894); f.plate(0.034, 0.016, 0.006, x, y, z, 0x3a3a44);
  if (kind === 0) f.ball(0.024, x, y + 0.054, z + 0.002, hair, false, 1, 0.8, 0.2); else if (kind === 1) { f.plate(0.03, 0.012, 0.008, x, y + 0.05, z, hair); for (const s of [-1, 1]) f.plate(0.008, 0.036, 0.008, x + s * 0.015, y + 0.02, z, hair); } else f.plate(0.01, 0.026, 0.008, x, y + 0.05, z, hair);
}
/** Époque moderne : les ciseaux de néon du toit, hauts de 0,3, pivot en (x, y, z) : une branche fixe, l'autre qui coupe */
function bigScissors(K: ModelKit, f: Lean, x: number, y: number, z: number, k: number, c: number, steel: number, glow: Glow) {
  const half = (g: Lean, s: number) => {
    const a = s * 0.3, b = (u: number, w: number, t: number, col: number, gl: Glow, dz = 0) => g.add(new THREE.BoxGeometry(w * k, t * k, 0.012 * k).translate(0, u * k, dz), x, y, z + s * 0.006 * k, col, gl, a);
    b(0.13, 0.03, 0.24, steel, false); b(0.13, 0.008, 0.24, c, glow, 0.008 * k); b(-0.05, 0.022, 0.1, steel, false);
    g.add(new THREE.TorusGeometry(0.038 * k, 0.01 * k, 4, 10).translate(0, -0.125 * k, 0), x, y, z + s * 0.006 * k, c, glow, a);
  };
  half(f, 1);
  const piv = f.w(x, y, z); half(f.on((K.swing ?? K.sway)(piv, [0, 0, 1], 0.17, 0.8), piv), -1);
  f.add(new THREE.CylinderGeometry(0.014 * k, 0.014 * k, 0.034 * k, 8).rotateX(PI / 2), x, y, z, 0xf2c84b);
}

/** Époque moderne : le salon de coiffure */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WALL = [0xf4e2dc, 0xdcecec, 0xf0ead0][v], POP = [0xf0508a, 0x18a0a8, 0xf08030][v], COMB = [0xf2c84b, 0xf07a9a, 0x3aa89a][v], DARK = 0x3a3440, zf = -0.1;
  f.box(0.96, 0.006, 0.58, 0, -0.009, 0.19, 0xcfccc6); for (let k = 1; k < 8; k++) f.add(new THREE.PlaneGeometry(0.003, 0.56).rotateX(-PI / 2), -0.48 + k * 0.12, -0.002, 0.19, 0xaeaaa4); for (const z of [0.05, 0.2, 0.35]) f.add(new THREE.PlaneGeometry(0.94, 0.003).rotateX(-PI / 2), 0, -0.002, z, 0xaeaaa4);
  // l'immeuble : le rez-de-chaussée vitré, l'étage clair et ses fenêtres rondes, le toit-terrasse
  const bx = -0.03, W = 0.86, D = 0.36, zc = zf - D / 2, xr = bx + W / 2;
  f.box(W, 0.27, D, bx, 0, zc, DARK); f.box(W + 0.02, 0.022, D + 0.02, bx, 0.262, zc, WHITE); f.box(W, 0.24, D, bx, 0.284, zc, WALL); f.box(W + 0.02, 0.034, D + 0.02, bx, 0.524, zc, WHITE); f.box(W - 0.03, 0.004, D - 0.03, bx, 0.557, zc, 0xa8a4a0);
  f.plate(W - 0.04, 0.225, 0.006, bx, 0.02, zf + 0.002, 0xffe4c0, true); for (let k = 0; k < 6; k++) f.plate(0.01, 0.23, 0.012, bx - 0.41 + k * 0.164, 0.018, zf + 0.003, WHITE);
  // dans la vitrine : les miroirs à ampoules, les flacons, les portraits de coiffures à la mode ; la porte
  for (const [k, x] of [[0, -0.36], [1, -0.27], [2, -0.19]]) poster(f, bx + x, 0.115, zf + 0.007, [0xffffff, 0xffd8e4, 0xd8f0f4][k], [0xf07a30, 0x2a2a2e, 0x4ac85a][k], k);
  for (const x of [0.0, 0.33]) { f.plate(0.075, 0.1, 0.004, bx + x, 0.09, zf + 0.006, 0xc8e0ec); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) f.plate(0.008, 0.008, 0.006, bx + x + s * 0.043, 0.095 + k * 0.026, zf + 0.007, 0xfff4c8, true); f.plate(0.09, 0.006, 0.02, bx + x, 0.078, zf + 0.008, WHITE); for (let k = 0; k < 5; k++) f.plate(0.01, 0.016 + (k % 2) * 0.008, 0.008, bx + x - 0.032 + k * 0.016, 0.084, zf + 0.012, [POP, 0x5ab8d8, 0xf2c84b, 0x8a6ad8, 0x6ac88a][k]); }
  f.plate(0.13, 0.215, 0.01, bx + 0.165, 0.0, zf + 0.005, POP); f.plate(0.1, 0.17, 0.004, bx + 0.165, 0.03, zf + 0.011, 0xffeccc, true); f.box(0.006, 0.06, 0.012, bx + 0.213, 0.09, zf + 0.018, STEEL); f.plate(0.05, 0.022, 0.004, bx + 0.165, 0.14, zf + 0.015, 0x3aa85a, true);
  // le derrière : l'étendage aux serviettes de couleur, le climatiseur, la fresque au peigne
  { const g = f.sub(bx, zc - D / 2, PI); g.tube([-0.38, 0.262, 0.026], [0.38, 0.262, 0.026], 0.0025, STEEL, false, 3); for (let k = 0; k < 9; k++) g.box(0.06, 0.08 - (k % 3) * 0.012, 0.005, -0.34 + k * 0.085, 0.18 + (k % 3) * 0.012, 0.026, [WHITE, POP, WHITE, COMB, 0x5ab8d8][k % 5]);
    g.shell('b', 0.09, 0.06, 0.03, 0, 0.44, 0.016, 0xd8dcd8); g.add(new THREE.CircleGeometry(0.023, 8), -0.015, 0.47, 0.032, 0x5a6068); g.plate(0.17, 0.026, 0.003, 0.22, 0.12, 0.001, POP); for (let k = 0; k < 8; k++) g.plate(0.01, 0.05, 0.003, 0.142 + k * 0.0222, 0.075, 0.001, POP); }
  // l'auvent : un peigne géant, dents vers la rue
  { const y = 0.272, z = zf + 0.03; f.box(0.8, 0.02, 0.05, bx, y, z, COMB); for (let k = 0; k < 20; k++) f.shell('d', k === 0 || k === 19 ? 0.03 : 0.015, 0.014, 0.125, bx - 0.38 + k * 0.04, y + 0.003, z + 0.085, dk(COMB, k % 2 ? 0.96 : 1.02)); }
  // l'étage : fenêtres rondes, l'enseigne peinte, la façade du flanc et son profil aux cheveux d'arc-en-ciel
  for (const x of [-0.34, 0.34]) { f.add(new THREE.CircleGeometry(0.062, 14), bx + x, 0.4, zf + 0.005, C.win, true); f.add(new THREE.RingGeometry(0.06, 0.073, 14), bx + x, 0.4, zf + 0.007, WHITE); f.plate(0.004, 0.12, 0.008, bx + x, 0.34, zf + 0.004, WHITE); }
  f.plate(0.48, 0.13, 0.008, bx, 0.335, zf + 0.002, DARK); neonWord(new Flat(p), 'SALON', bx, 0.355, zf + 0.012, 1.02, POP, 0x5ae0f0);
  { const g = f.sub(xr, zc, PI / 2), col = [0xe84a5a, 0xf2963c, 0xf2d24a, 0x5ac87a, 0x4a9ad8, 0x8a5ad0];
    g.plate(0.32, 0.23, 0.002, 0, 0.289, 0.001, 0xfaf4ea); col.forEach((c, i) => { for (let k = 0; k < 5; k++) { const u = k * 0.045, a = Math.sin(k * 1.5 + i * 0.25) * 0.4; g.add(slab(0.052, 0.024, 0.004), -0.03 - u + 0.0, 0.482 - i * 0.026 - Math.sin(k * 1.5 + i * 0.25 - 0.7) * 0.012 - k * 0.003, 0.004, c, false, a); } });
    g.add(new THREE.CircleGeometry(0.058, 12), 0.035, 0.418, 0.0065, 0xf0c0a0); g.plate(0.045, 0.06, 0.006, 0.02, 0.3, 0.004, 0xf0c0a0); g.add(new THREE.CircleGeometry(0.018, 3, PI / 2), 0.093, 0.41, 0.0065, 0xf0c0a0); g.plate(0.02, 0.006, 0.004, 0.07, 0.378, 0.007, 0xd83a4a); g.add(slab(0.022, 0.005, 0.004), 0.062, 0.43, 0.007, 0x3a3440, false, 0.2); }
  f.shell('lb', 0.006, 0.2, 0.2, xr + 0.001, 0.03, zc + 0.04, 0xffe4c0, true); for (const z of [-0.1, 0, 0.1]) f.shell('lb', 0.01, 0.2, 0.008, xr + 0.001, 0.03, zc + 0.04 + z, WHITE);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) f.shell('b', 0.1, 0.12, 0.006, bx + x, 0.35, zc - D / 2 - 0.002, C.win, true); f.shell('b', 0.09, 0.19, 0.006, bx + 0.25, 0, zc - D / 2 - 0.002, POP); f.shell('b', 0.24, 0.1, 0.006, bx - 0.1, 0.1, zc - D / 2 - 0.002, C.win, true); for (const [x, c] of [[-0.33, 0x3a7a4a], [-0.25, 0x4a6a9a]]) f.box(0.06, 0.08, 0.02, bx + x, 0, -0.475, c);
  // le toit : les ciseaux de néon géants, la climatisation, la verrière, la terrasse où l'on sèche au soleil
  bigScissors(K, f, bx - 0.13, 0.725, zc + 0.02, 1, POP, 0xe8ecf0, 'neon'); for (const s of [-1, 1]) f.tube([bx - 0.13 + s * 0.1, 0.556, zc - 0.05], [bx - 0.13, 0.72, zc + 0.005], 0.005, 0x5a5a62, false, 4);
  f.box(0.13, 0.06, 0.09, bx + 0.33, 0.558, zc - 0.09, 0xd8dade); f.cyl(0.032, 0.032, 0.006, 9, bx + 0.33, 0.618, zc - 0.09, 0x5a5e66); f.box(0.1, 0.02, 0.1, bx + 0.12, 0.558, zc - 0.09, WHITE); f.box(0.086, 0.01, 0.086, bx + 0.12, 0.574, zc - 0.09, 0x9ad0e8, true);
  f.box(0.075, 0.008, 0.13, bx + 0.27, 0.58, zc + 0.07, COMB); for (const d of [-0.05, 0.05]) f.box(0.07, 0.022, 0.006, bx + 0.27, 0.558, zc + 0.07 + d, STEEL);
  { const g = f.sub(bx + 0.27, zc + 0.07, 0), y = 0.588; g.shell('b', 0.054, 0.024, 0.066, 0, y, -0.005, 0x4a8ac8); g.shell('b', 0.032, 0.028, 0.032, 0, y, -0.054, 0xf0c8a4); for (const s of [-1, 1]) g.shell('b', 0.019, 0.02, 0.06, s * 0.014, y, 0.056, 0xf0c8a4); g.box(0.034, 0.007, 0.01, 0, y + 0.026, -0.05, 0x2a2a2e); for (let k = 0; k < 5; k++) g.box(0.01, 0.007, 0.04, (k - 2) * 0.016, y + 0.004, -0.084, 0xf2d060, false, 0, (k - 2) * -0.22); }
  // les trois casques : bigoudis, magazines, et une qui s'est endormie
  ([[-0.39, 0xf2a0b8, 0xf2c84b], [-0.265, 0x8ac0d8, 0x9a5a3a], [-0.14, 0xb8a0d8, 0xd8d4d0]] as number[][]).forEach(([x, c, hr], i) => {
    const s = f.sub(x, 0.05, 0.12); s.box(0.07, 0.05, 0.065, 0, 0, 0, POP); s.box(0.07, 0.075, 0.014, 0, 0.05, -0.034, POP); s.tube([0.0, 0.03, -0.045], [0, 0.215, -0.045], 0.005, STEEL, false, 4); s.box(0.008, 0.008, 0.04, 0, 0.21, -0.028, STEEL);
    s.add(new THREE.SphereGeometry(0.034, 9, 4, 0, PI * 2, 0, PI * 0.55), 0, 0.176, 0.0, WHITE); s.add(new THREE.CylinderGeometry(0.0345, 0.0345, 0.007, 9, 1, true), 0, 0.176, 0.0, POP, true);
    folk(K, s, 0, 0.004, 0, c, { sit: true, y: 0.052, skirt: i === 1 ? undefined : dk(c, 0.8), legs: 0x4a5a7a, hair: hr, L: i === 2 ? [-0.044, 0.07, 0.02] : [-0.024, 0.105, 0.056], R: i === 2 ? [0.044, 0.07, 0.02] : [0.024, 0.105, 0.056] });
    if (i < 2) for (const d of [-1, 1]) s.add(new THREE.BoxGeometry(0.026, 0.038, 0.003), d * 0.013, 0.122, 0.062, d > 0 ? 0xf2d24a : 0xffffff, false, 0, -0.5, d * 0.25); else for (let k = 0; k < 3; k++) s.box(0.012 + k * 0.003, 0.003, 0.003, 0.045 + k * 0.012, 0.225 + k * 0.022, 0, 0x5a8ad8);
  });
  // le brushing : la coiffeuse, le sèche-cheveux et la grande chevelure au vent
  { const s = f.sub(0.075, 0.15, 0.3), HR = [0xe0502a, 0xd8a040, 0x8a3a6a][v]; s.cyl(0.034, 0.038, 0.01, 9, 0, 0, 0, STEEL); s.cyl(0.01, 0.01, 0.04, 6, 0, 0.01, 0, STEEL); s.box(0.07, 0.014, 0.07, 0, 0.044, 0, DARK); draped(s, 0, 0, 0, 0.056, dk(POP, 0.95), { hair: HR });
    for (let k = 0; k < 5; k++) s.box(0.085 - Math.abs(k - 2) * 0.008, 0.011, 0.022, -0.052, 0.126 + k * 0.011, -0.012 + (k % 2) * 0.008, dk(HR, 0.88 + k * 0.05), false, -0.12 - k * 0.09);
    folk(K, s, 0.11, -0.02, -PI / 2 + 0.1, 0x2a2a30, { legs: 0x2a2a30, hair: 0x5ae0c0, long: true, L: [-0.03, 0.13, 0.045], R: [0.018, 0.165, 0.045], work: { s: 1, amp: 0.22, freq: 0.9, tool: (h, w) => { h.box(0.016, 0.02, 0.05, w[0], w[1] + 0.002, w[2] + 0.014, POP); h.box(0.01, 0.03, 0.012, w[0], w[1] - 0.026, w[2] - 0.002, DARK); } } }); }
  // le punk et sa crête qu'on finit à la bombe
  { const s = f.sub(0.31, 0.1, -0.15); s.cyl(0.03, 0.03, 0.05, 8, 0, 0, 0, DARK); const g = folk(K, s, 0, 0, 0, 0x26262c, { sit: true, y: 0.05, legs: 0x5a2a3a, bald: true, L: [-0.05, 0.085, 0.03], R: [0.05, 0.085, 0.03] }); for (let k = 0; k < 5; k++) g.add(new THREE.ConeGeometry(0.011, 0.06 - Math.abs(k - 2) * 0.008, 4), 0, 0.185 - Math.abs(k - 2) * 0.008, 0.018 - k * 0.011, [0x4ae06a, 0x3ad0c0, 0x5a8af0, 0xb05af0, 0xf05ac0][k], false, 0, 0.35 - k * 0.22);
    for (const d of [-1, 1]) g.plate(0.01, 0.01, 0.003, d * 0.016, 0.1, 0.0185, STEEL); folk(K, s, 0.105, 0.0, -PI / 2, 0xf4f4f0, { legs: 0x3a5a8a, hair: 0xf2c84b, hat: 'cap', hatColor: POP, L: [-0.02, 0.13, 0.045], R: [0.012, 0.19, 0.045], work: { s: 1, amp: 0.25, freq: 1.2, phase: 1, axis: [0, 1, 0], tool: (h, w) => { h.cyl(0.009, 0.009, 0.034, 6, w[0], w[1] - 0.004, w[2], 0x3ad0c0); h.box(0.006, 0.006, 0.006, w[0], w[1] + 0.03, w[2], WHITE); } } }); }
  // la dame et son caniche, coiffés pareil
  { const PUFF = [0xf6b8d0, 0xf4f0e6, 0xc8b0e8][v], g = folk(K, f, -0.33, 0.33, 0.35, 0xe85a4a, { skirt: 0x3a3440, hair: PUFF, L: [-0.03, 0.1, 0.03], R: [0.045, 0.1, 0.035] }); for (const [dx, y, r] of [[0, 0.192, 0.026], [-0.024, 0.178, 0.018], [0.024, 0.178, 0.018]]) g.ball(r, dx, y, 0, PUFF); g.box(0.03, 0.024, 0.014, -0.032, 0.066, 0.035, C.gold);
    const d = f.sub(-0.205, 0.355, -0.15); d.box(0.06, 0.028, 0.026, 0, 0.044, 0, PUFF); for (const x of [-0.022, 0.022]) for (const s of [-1, 1]) { d.shell('tb', 0.007, 0.04, 0.007, x, 0.006, s * 0.009, dk(PUFF, 0.85)); d.ball(0.0095, x, 0.01, s * 0.009, PUFF); } d.ball(0.021, 0.026, 0.066, 0, PUFF); d.box(0.022, 0.018, 0.016, 0.048, 0.08, 0, dk(PUFF, 0.92)); d.box(0.006, 0.006, 0.006, 0.061, 0.088, 0, 0x2a2a2e); for (const [dx, y, z, r] of [[0.038, 0.112, 0, 0.018], [0.034, 0.096, 0.016, 0.012], [0.034, 0.096, -0.016, 0.012], [-0.04, 0.094, 0, 0.013]]) d.ball(r, dx, y, z, PUFF); d.box(0.004, 0.03, 0.004, -0.036, 0.062, 0, PUFF); f.tube([-0.275, 0.1, 0.35], [-0.18, 0.082, 0.352], 0.0018, POP, false, 3); }
  // le petit dans le fauteuil-voiture, sa sucette, le coiffeur à la tondeuse ; celui qui balaie, et le chat dans les cheveux
  { const s = f.sub(0.02, 0.36, 0.55), CAR = [0x3a8ad8, 0xf2c84b, 0xd84a3e][v]; s.box(0.07, 0.034, 0.13, 0, 0.03, 0.012, CAR); s.box(0.058, 0.012, 0.045, 0, 0.064, 0.054, CAR); s.plate(0.05, 0.014, 0.004, 0, 0.04, 0.078, STEEL); for (const d of [-1, 1]) { s.ball(0.008, d * 0.024, 0.052, 0.079, 0xfff0b0, true); for (const z of [-0.03, 0.05]) s.add(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 9).rotateZ(PI / 2), d * 0.038, 0.017, z, 0x2a2a2e); } s.box(0.012, 0.03, 0.012, 0, 0, 0.0, STEEL);
    const g = s.sub(0, -0.018, 0, 0.78); draped(g, 0, 0, 0, 0.064, WHITE, { hair: 0xd8b060 }); g.tube([0.03, 0.12, 0.04], [0.03, 0.152, 0.044], 0.002, WHITE, false, 3); g.ball(0.013, 0.03, 0.16, 0.044, POP);
    folk(K, s, -0.095, -0.03, PI / 2, 0x5a8a7a, { legs: 0x3a3a48, apron: DARK, hair: 0x2a2a2e, beard: [0x2a2a2e, 0.02], L: [-0.018, 0.17, 0.05], R: [0.018, 0.155, 0.05], work: { s: 1, amp: 0.16, freq: 1.5, phase: 2, tool: (h, w) => h.box(0.012, 0.03, 0.012, w[0], w[1] - 0.004, w[2] + 0.012, 0x2a2a2e) } }); }
  { const g = folk(K, f, 0.3, 0.33, -2.2, 0xf2c84b, { legs: 0x3a4a6a, hair: 0x4a3426, L: [-0.012, 0.13, 0.045], R: [0.012, 0.1, 0.05] }); g.tube([-0.014, 0.16, 0.035], [0.02, 0.012, 0.085], 0.003, C.wood, false, 4); g.box(0.05, 0.02, 0.014, 0.022, 0, 0.09, 0xd8c070); }
  for (const [x, z, c, r] of [[0.2, 0.36, 0x8a5a30, 0.034], [0.235, 0.385, 0xf2c84b, 0.028], [0.185, 0.395, 0xe0502a, 0.03], [0.22, 0.345, 0x2a2a2e, 0.026]]) f.ball(r, x, 0.008, z, c, false, 1.2, 0.5, 1); { const g = f.sub(0.205, 0.372, 0.3); g.shell('b', 0.045, 0.02, 0.026, 0, 0.02, 0, 0xe8963a); g.shell('b', 0.02, 0.02, 0.02, 0.026, 0.026, 0.006, 0xe8963a); for (const s of [-1, 1]) g.box(0.006, 0.009, 0.005, 0.026, 0.044, 0.006 + s * 0.007, 0xe8963a); }
  // celle qui se photographie avec sa coupe neuve ; les perruques de la vitrine du flanc, les bacs, le parasol du toit
  { const g = folk(K, f, -0.435, 0.2, 0.5, 0x5ad0b0, { skirt: 0x5ad0b0, hair: 0x9a5ae0, long: true, L: [-0.05, 0.12, 0.01], R: [0.03, 0.195, 0.055] }); for (const [d, c] of [[-1, 0xf05aa0], [1, 0x5a9af0]]) g.box(0.008, 0.07, 0.012, d * 0.021, 0.102, 0, c); g.box(0.018, 0.032, 0.004, 0.03, 0.2, 0.068, 0x2a2a30); }
  for (const [z, c] of [[-0.05, 0xf2c84b], [0.05, 0xe0502a], [0.148, 0x4ac8c0]]) { const g = f.sub(xr + 0.006, zc + z - 0.002, PI / 2); g.plate(0.05, 0.01, 0.014, 0, 0.09, 0, WHITE); g.cyl(0.008, 0.012, 0.02, 6, 0, 0.1, 0.004, WHITE); g.ball(0.02, 0, 0.132, 0.002, 0xf0d8c8, false, 1, 1.1, 0.7); g.ball(0.024, 0, 0.146, 0, c, false, 1.1, 0.8, 0.8); }
  f.box(0.036, 0.04, 0.16, xr + 0.022, 0, zc - 0.03, WHITE); for (let k = 0; k < 4; k++) f.ball(0.024, xr + 0.022, 0.052, zc - 0.09 + k * 0.042, k % 2 ? 0x5a9a4a : 0x7ab85a);
  f.cyl(0.003, 0.003, 0.15, 4, bx + 0.325, 0.558, zc + 0.01, STEEL); for (let k = 0; k < 8; k++) f.add(new THREE.ConeGeometry(0.075, 0.03, 8, 1, true, (k * PI) / 4, PI / 4), bx + 0.325, 0.715, zc + 0.01, k % 2 ? WHITE : POP);
  for (const [x, r] of [[-0.42, 0.3], [-0.37, -0.4], [0.2, 0.6]]) { const g = f.sub(x, zf - 0.005, r); g.shell('b', 0.024, 0.014, 0.014, 0, 0.56, 0, 0xb8bcc4); g.shell('b', 0.01, 0.012, 0.01, 0.014, 0.57, 0, 0x7a8a9a); }
  // le chevalet des tarifs, le lampadaire, l'arbre taillé en boules
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.06, 0.09, 0.005), 0.43, 0.044, 0.24 + s * 0.014, 0x2e3438, false, 0, -s * 0.24, 0.0); for (let k = 0; k < 3; k++) f.box(0.036 - (k % 2) * 0.012, 0.004, 0.003, 0.43, 0.03 + k * 0.018, 0.261 - k * 0.0044, k ? WHITE : POP);
  f.cyl(0.006, 0.008, 0.36, 5, -0.455, 0, 0.43, 0x4a4e56); f.box(0.075, 0.01, 0.022, -0.425, 0.355, 0.43, 0x4a4e56); f.box(0.055, 0.005, 0.018, -0.418, 0.35, 0.43, 0xfff0c8, true);
  f.box(0.07, 0.05, 0.07, 0.435, 0, 0.42, WHITE); f.cyl(0.005, 0.006, 0.17, 5, 0.435, 0.05, 0.42, C.darkwood); for (const [y, r] of [[0.085, 0.034], [0.15, 0.028], [0.205, 0.024]]) f.ball(r, 0.435, y, 0.42, 0x5a9a4a, false, 1, 0.9, 1);
  f.cyl(0.004, 0.004, 0.13, 4, bx + 0.4, 0.558, zc + 0.14, STEEL); f.box(0.004, 0.04, 0.065, bx + 0.4, 0.64, zc + 0.175, TEAM_FLAG);
  if (K.far) far4(K.far(), WALL, POP, COMB);
}
function far4(q: Parts, WALL: number, POP: number, COMB: number) {
  const f = new Lean(q), bx = -0.03, W = 0.86, D = 0.36, zf = -0.1, zc = zf - D / 2, xr = bx + W / 2;
  f.box(0.96, 0.006, 0.58, 0, -0.009, 0.19, 0xcac7c0); f.box(W, 0.27, D, bx, 0, zc, 0x3a3440); f.box(W + 0.02, 0.022, D + 0.02, bx, 0.262, zc, WHITE); f.box(W, 0.24, D, bx, 0.284, zc, WALL); f.box(W + 0.02, 0.034, D + 0.02, bx, 0.524, zc, WHITE); f.box(W - 0.03, 0.004, D - 0.03, bx, 0.557, zc, 0xa8a4a0);
  f.plate(W - 0.04, 0.225, 0.006, bx, 0.02, zf + 0.002, 0xffe4c0, true); f.plate(0.13, 0.215, 0.01, bx + 0.165, 0, zf + 0.005, POP); f.box(0.8, 0.02, 0.05, bx, 0.272, zf + 0.03, COMB); for (let k = 0; k < 10; k++) f.shell('bd', 0.034, 0.014, 0.125, bx - 0.37 + k * 0.082, 0.275, zf + 0.115, COMB);
  for (const x of [-0.34, 0.34]) f.add(new THREE.CircleGeometry(0.066, 8), bx + x, 0.4, zf + 0.005, C.win, true); f.plate(0.48, 0.13, 0.008, bx, 0.335, zf + 0.002, 0x3a3440); for (let k = 0; k < 5; k++) f.plate(0.05, 0.07, 0.006, bx - 0.184 + k * 0.092, 0.36, zf + 0.012, k % 2 ? 0x5ae0f0 : POP, 'neon');
  { const g = f.sub(xr, zc, PI / 2); g.plate(0.32, 0.23, 0.002, 0, 0.289, 0.001, 0xfaf4ea); [0xe84a5a, 0xf2963c, 0xf2d24a, 0x5ac87a, 0x4a9ad8, 0x8a5ad0].forEach((c, i) => g.plate(0.2, 0.024, 0.004, -0.05, 0.47 - i * 0.026, 0.002, c)); g.plate(0.08, 0.11, 0.004, 0.045, 0.36, 0.003, 0xf0c0a0); }
  // (l'autre branche des ciseaux, qui se balance, reste affichée de loin)
  f.add(new THREE.BoxGeometry(0.03, 0.24, 0.014).translate(0, 0.13, 0), bx - 0.13, 0.725, zc + 0.027, 0xe8ecf0, false, 0.3); f.add(new THREE.BoxGeometry(0.01, 0.24, 0.02).translate(0, 0.13, 0), bx - 0.13, 0.725, zc + 0.027, POP, 'neon', 0.3); f.add(new THREE.BoxGeometry(0.07, 0.07, 0.014).translate(0, -0.14, 0), bx - 0.13, 0.725, zc + 0.027, POP, 'neon', 0.3);
  f.box(0.13, 0.06, 0.09, bx + 0.33, 0.558, zc - 0.09, 0xd8dade); f.box(0.1, 0.03, 0.1, bx + 0.12, 0.558, zc - 0.09, 0x9ad0e8, true); f.box(0.075, 0.05, 0.13, bx + 0.27, 0.558, zc + 0.07, COMB);
  for (const [x, c] of [[-0.39, 0xf2a0b8], [-0.265, 0x8ac0d8], [-0.14, 0xb8a0d8]]) { blob(f, x, 0.05, 0.05, c); f.box(0.065, 0.035, 0.065, x, 0.172, 0.05, WHITE); f.box(0.07, 0.1, 0.02, x, 0, 0.01, POP); }
  for (const [x, z, c] of [[0.075, 0.15, POP], [0.18, 0.1, 0x2a2a30], [0.31, 0.1, 0x26262c], [0.41, 0.11, WHITE], [-0.435, 0.2, 0x5ad0b0], [-0.33, 0.33, 0xe85a4a], [-0.07, 0.38, 0x5a8a7a], [0.3, 0.33, 0xf2c84b]]) blob(f, x, z, 0.05, c); f.box(0.014, 0.05, 0.055, 0.31, 0.17, 0.1, 0x5a8af0); f.box(0.09, 0.08, 0.04, -0.2, 0.01, 0.355, 0xf6d8e0); f.box(0.07, 0.07, 0.12, 0.02, 0, 0.36, 0x3a8ad8);
  f.box(0.07, 0.05, 0.07, 0.435, 0, 0.42, WHITE); f.ball(0.04, 0.435, 0.11, 0.42, 0x5a9a4a); f.ball(0.03, 0.435, 0.19, 0.42, 0x5a9a4a); f.box(0.01, 0.36, 0.01, -0.455, 0, 0.43, 0x4a4e56);
}

/** Rectangle aux coins ronds, face vers +z, épais de `d`, centré */
export function pill(w: number, h: number, d: number, r: number, seg = 2): THREE.BufferGeometry {
  const s = new THREE.Shape(), a = w / 2, b = h / 2;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5, false);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -d / 2);
}
/** Âge futuriste : place du robot-coiffeur, axe du corps */
const RX = 0, RZ = -0.2;

/** Âge futuriste : le salon robotisé, un robot-coiffeur géant */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0xf05ab8, 0x5ae0f0, 0xffb04a][v], NEON2 = [0x5ae0f0, 0xffd24a, 0x7a8aff][v], SHELL = 0xeef0f2, DARK = 0x2a2e38, GREY = 0xb8bec8, HEDGE = 0x4a9a5a;
  const ring = (r: number, h: number, x: number, y: number, z: number, c: number, seg = 18) => f.add(new THREE.CylinderGeometry(r, r, h, seg, 1, true), x, y + h / 2, z, c, 'neon');
  // le parvis : une grande dalle claire aux coins ronds, ses lignes de lumière qui mènent à la porte
  f.add(pill(0.95, 0.95, 0.008, 0.16, 3).rotateX(-PI / 2), 0, -0.006, 0, 0xd4d8de); for (const s of [-1, 1]) f.box(0.006, 0.003, 0.36, s * 0.07, -0.002, 0.26, NEON, 'neon'); for (const x of [-0.3, 0.3]) f.box(0.003, 0.002, 0.42, x, -0.002, 0.22, 0xa8aeb8); f.box(0.86, 0.002, 0.003, 0, -0.002, 0.14, 0xa8aeb8);
  // le ventre : la salle ronde vitrée, ses fauteuils et ses miroirs holographiques, la porte, l'enseigne
  f.cyl(0.255, 0.27, 0.03, 18, RX, 0, RZ, DARK); f.wall(0.235, 0.235, 0.25, 18, RX, 0.03, RZ, 0xffd8b0, true);
  for (let k = 0; k < 9; k++) { const a = -PI / 2 - 0.35 + k * 0.48; if (Math.abs(a - 0.055) < 0.2) continue; f.add(slab(0.012, 0.25, 0.016, true), RX + Math.sin(a) * 0.238, 0.155, RZ + Math.cos(a) * 0.238, SHELL, false, 0, 0, a); }
  for (const a of [-1.1, -0.62, 0.5, 0.98]) { const g = f.sub(RX + Math.sin(a) * 0.238, RZ + Math.cos(a) * 0.238, a); g.plate(0.055, 0.066, 0.006, 0, 0.135, 0, NEON2, 'neon'); g.plate(0.03, 0.035, 0.008, 0, 0.15, 0, NEON, 'neon'); g.plate(0.05, 0.05, 0.02, 0, 0.03, 0, DARK); g.plate(0.03, 0.03, 0.022, 0, 0.08, 0, 0xc89870); }
  f.plate(0.13, 0.21, 0.02, RX, 0, RZ + 0.238, DARK); f.plate(0.1, 0.18, 0.004, RX, 0.01, RZ + 0.25, 0xffe8c8, true); f.plate(0.004, 0.18, 0.006, RX, 0.01, RZ + 0.25, DARK);
  f.cyl(0.285, 0.265, 0.035, 18, RX, 0.28, RZ, SHELL); ring(0.286, 0.008, RX, 0.294, RZ, NEON);
  [...'SALON'].forEach((l, i) => { const a = 0.38 + i * 0.21, g = new Flat(p, f.X(RX + Math.sin(a) * 0.243, RZ + Math.cos(a) * 0.243), f.Z(RX + Math.sin(a) * 0.243, RZ + Math.cos(a) * 0.243), a); g.plate(0.056, 0.064, 0.006, 0, 0.216, 0, DARK); neonWord(g, l, 0, 0.224, 0.007, 0.6, i % 2 ? NEON2 : NEON, NEON); });
  // le buste : la coque blanche, ses hublots, et sur la poitrine le grand poteau rayé qui tourne derrière sa vitre
  f.wall(0.185, 0.235, 0.4, 16, RX, 0.315, RZ, SHELL); f.cyl(0.09, 0.185, 0.05, 16, RX, 0.715, RZ, SHELL); ring(0.213, 0.007, RX, 0.5, RZ, NEON2, 16);
  for (const s of [-1, 1]) for (const [a, y] of [[0.75, 0.4], [1.25, 0.4], [0.75, 0.58], [1.25, 0.58], [1.9, 0.4], [1.9, 0.58]]) { const r = 0.235 - (y + 0.05 - 0.315) * 0.125 + 0.002; f.add(new THREE.CircleGeometry(0.036, 9), RX + Math.sin(s * a) * r, y + 0.04, RZ + Math.cos(s * a) * r, H(Math.round(y * 50 + a * 7 + s), 91 + v) > 0.35 ? 0xffd8a0 : 0x7ab8d8, true, 0, -0.12, s * a); }
  f.add(pill(0.11, 0.35, 0.03, 0.05), RX, 0.515, RZ + 0.212, DARK); pole(K, f, RX, 0.4, RZ + 0.245, 0.03, 0.22, [0xf03a4a, 0x3a7af0], GREY, 'neon', 0.25);
  // le cou, la tête et ses écouteurs, la visière, les yeux rieurs, la moustache de néon
  f.cyl(0.05, 0.06, 0.05, 10, RX, 0.76, RZ, DARK); const hy = 0.93;
  f.add(pill(0.37, 0.25, 0.25, 0.08, 3), RX, hy, RZ, SHELL); f.add(pill(0.31, 0.175, 0.012, 0.06, 3), RX, hy + 0.005, RZ + 0.128, 0x1e222c);
  for (const s of [-1, 1]) { f.add(new THREE.TorusGeometry(0.03, 0.008, 3, 7, PI), RX + s * 0.075, hy + 0.025, RZ + 0.139, NEON2, 'neon'); f.add(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 12).rotateZ(PI / 2), RX + s * 0.2, hy, RZ, GREY); f.add(new THREE.CylinderGeometry(0.04, 0.04, 0.006, 12, 1, false).rotateZ(PI / 2), RX + s * 0.22, hy, RZ, NEON, 'neon'); }
  f.add(moustache(0.17, 0.012), RX, hy - 0.035, RZ + 0.142, NEON, 'neon');
  // les cheveux : un toit de buis en banane, que le jardinier taille à la cisaille
  for (const [x, y, z, r] of [[-0.12, 0.0, 0.05, 0.062], [-0.04, 0.025, 0.075, 0.072], [0.05, 0.04, 0.07, 0.078], [0.13, 0.015, 0.045, 0.062], [-0.13, -0.01, -0.06, 0.05]]) f.ball(r, RX + x, hy + 0.14 + y, RZ + z, dk(HEDGE, 0.92 + (x + 0.13) * 0.7), false, 1.05, 0.85, 1); for (const [x, z] of [[-0.05, 0.13], [0.06, 0.13], [0.0, 0.06]]) f.ball(0.012, RX + x, hy + (z > 0.1 ? 0.2 : 0.235), RZ + z - 0.01, 0xf2a6c8); f.box(0.28, 0.006, 0.12, RX + 0.01, hy + 0.125, RZ - 0.055, 0x7ab86a);
  folk(K, f, RX - 0.03, RZ - 0.06, 0.45, 0xf08a3a, { y: hy + 0.13, legs: 0x3a5a8a, hat: 'brim', hatColor: 0xe8d8a0, L: [-0.018, hy + 0.255, 0.05], R: [0.018, hy + 0.255, 0.05], work: { s: 1, amp: 0.2, freq: 1.6, axis: [0, 1, 0], tool: (h, w) => h.box(0.007, 0.007, 0.06, w[0] - 0.004, w[1], w[2] + 0.036, STEEL) } });
  // le bras levé et ses ciseaux géants ; l'autre bras et son sèche-cheveux, qui souffle sur la terrasse
  const joint = (x: number, y: number, z: number, r: number) => f.ball(r, x, y, z, GREY, false, 1, 1, 1, 1);
  const A: V3[] = [[0.235, 0.67, RZ], [0.4, 0.8, RZ + 0.03], [0.345, 1.02, RZ + 0.06]], B: V3[] = [[-0.235, 0.67, RZ], [-0.4, 0.62, RZ + 0.08], [-0.335, 0.5, 0.02]];
  for (const arm of [A, B]) { joint(...arm[0], 0.052); joint(...arm[1], 0.036); f.tube(arm[0], arm[1], 0.026, SHELL, false, 8); f.tube(arm[1], arm[2], 0.026, SHELL, false, 8); f.ball(0.036, ...arm[2], DARK); }
  bigScissors(K, f, 0.345, 1.19, RZ + 0.075, 1.3, NEON2, SHELL, 'neon');
  { const g = f.sub(-0.335, 0.03, 0.1), y = 0.46; g.add(new THREE.CylinderGeometry(0.05, 0.042, 0.13, 10).rotateX(PI / 2), 0, y, 0.02, NEON, false, 0, 0.6); g.add(new THREE.CylinderGeometry(0.03, 0.045, 0.05, 10).rotateX(PI / 2), 0, y - 0.05, 0.094, DARK, false, 0, 0.6); g.add(new THREE.TorusGeometry(0.031, 0.005, 3, 10), 0, y - 0.064, 0.115, 0xff9a5a, 'neon', 0, 0.6);
    for (const [dx, l] of [[-0.02, 0.14], [0.004, 0.18], [0.024, 0.13]]) g.tube([dx, y - 0.075, 0.13], [dx * 2.2, y - 0.075 - l * 0.72, 0.13 + l * 0.7], 0.0025, 0xc8f4ff, 'neon', 3); }
  // sous le souffle : deux clientes, les cheveux à l'horizontale
  f.cyl(0.095, 0.1, 0.012, 14, -0.32, 0, 0.29, SHELL); ring(0.097, 0.005, -0.32, 0.006, 0.29, NEON, 14);
  for (const [x, z, c, hr, ry] of [[-0.36, 0.27, 0x7a5ad8, 0xf2d24a, PI - 0.35], [-0.28, 0.31, 0x3ab8a0, 0xf0503a, PI + 0.1]]) { const g = folk(K, f, x, z, ry, c, { y: 0.012, legs: DARK, hair: hr, L: [-0.05, 0.16, 0.035], R: [0.05, 0.16, 0.035] }); for (let k = 0; k < 4; k++) g.add(new THREE.BoxGeometry(0.011, 0.011, 0.09), (k - 1.5) * 0.012, 0.168 + (k % 2) * 0.014, -0.056, dk(hr, 0.88 + k * 0.06), false, 0, -0.1 + (k % 2) * 0.28, (k - 1.5) * -0.16); }
  // le robot à six bras et ses trois clients en apesanteur : ciseaux, peigne, bombe, tondeuse, tous à la fois
  const cx = 0.24, cz = 0.25;
  f.cyl(0.045, 0.06, 0.02, 10, cx, 0, cz, DARK); f.cyl(0.02, 0.034, 0.13, 8, cx, 0.02, cz, SHELL); ring(0.036, 0.007, cx, 0.03, cz, NEON2, 10); f.ball(0.044, cx, 0.185, cz, SHELL, false, 1, 0.8, 1, 1); f.wall(0.0445, 0.0445, 0.014, 10, cx, 0.182, cz, DARK); for (const a of [-0.5, 0, 0.5]) f.plate(0.012, 0.01, 0.004, cx + Math.sin(a) * 0.045, 0.184, cz + Math.cos(a) * 0.045, NEON, 'neon', 0, a); f.cyl(0.002, 0.002, 0.035, 4, cx, 0.22, cz, GREY); f.ball(0.008, cx, 0.258, cz, NEON, 'neon');
  ([[0.35, 0x5a7ad8, 0x8a5a30], [2.45, 0xf2c84b, 0x2a2a2e], [-1.75, 0x5ac88a, 0xf05ab8]] as number[][]).forEach(([a, c, hr], i) => {
    const s = f.sub(cx + Math.sin(a) * 0.135, cz + Math.cos(a) * 0.135, a + (i === 0 ? 0.3 : i === 1 ? -1.4 : 1.5)); s.cyl(0.036, 0.022, 0.016, 10, 0, 0.045, 0, SHELL); s.add(new THREE.CylinderGeometry(0.026, 0.026, 0.005, 10, 1, true), 0, 0.036, 0, NEON2, 'neon'); draped(s, 0, 0, 0, 0.062, i ? SHELL : 0xd8f0f8, { hair: hr, long: i === 2 }); if (i === 1) for (let k = 0; k < 3; k++) s.cone(0.01, 0.036, 4, 0, 0.184, 0.012 - k * 0.012, c);
    for (const u of [-1, 1]) { const b = a + u * 0.42, x0 = cx + Math.sin(b) * 0.03, z0 = cz + Math.cos(b) * 0.03, x1 = cx + Math.sin(b) * 0.085, z1 = cz + Math.cos(b) * 0.085, x2 = cx + Math.sin(a + u * 0.2) * 0.115, z2 = cz + Math.cos(a + u * 0.2) * 0.115;
      const draw = (q: Parts) => { const h = f.on(q, [0, 0, 0]); h.tube([x0, 0.13, z0], [x1, 0.21, z1], 0.0055, GREY, false, 4); h.tube([x1, 0.21, z1], [x2, 0.196, z2], 0.0048, GREY, false, 4); if (u > 0) h.box(0.007, 0.034, 0.012, x2, 0.166, z2, STEEL, false, 0.3); else h.box(0.03, 0.007, 0.012, x2, 0.188, z2, [0xf2c84b, NEON, NEON2][i], false, 0, a); };
      if (K.fan && (i < 2 || u > 0)) K.fan(draw, f.w(x0, 0.13, z0), [Math.cos(a), 0, -Math.sin(a)], 0.09, 1.1 + i * 0.3, i * 2 + u); else draw(p); }
  });
  // l'aspirateur qui file avec une perruque, son propriétaire tout chauve à ses trousses ; le chien-robot
  f.cyl(0.036, 0.038, 0.018, 11, -0.02, 0.006, 0.42, SHELL); ring(0.0385, 0.005, -0.02, 0.01, 0.42, NEON2, 11); f.ball(0.026, -0.02, 0.03, 0.42, 0x8a5a30, false, 1.1, 0.6, 1); f.box(0.03, 0.012, 0.016, -0.02, 0.022, 0.444, 0x8a5a30, false, 0.2);
  folk(K, f, -0.12, 0.39, 1.35, 0xe8e4da, { bald: true, step: 0.045, legs: 0x5a5a6a, L: [-0.03, 0.13, 0.062], R: [0.03, 0.115, 0.066], work: { s: 1, amp: 0.4, freq: 2, phase: 0.4 } });
  // le client devant son miroir holographique, qui se voit avec une coupe afro
  { const s = f.sub(0.41, 0.03, -0.35); s.cyl(0.03, 0.036, 0.012, 9, 0, 0, -0.03, DARK); s.add(pill(0.1, 0.15, 0.004, 0.03), 0, 0.12, -0.03, NEON2, 'neon'); s.add(pill(0.088, 0.138, 0.006, 0.026), 0, 0.12, -0.03, 0x23405c); s.ball(0.034, 0, 0.148, -0.027, NEON, 'neon', 1, 0.9, 0.2); s.plate(0.024, 0.026, 0.004, 0, 0.118, -0.022, 0xffd8b8, 'neon'); s.plate(0.044, 0.05, 0.004, 0, 0.062, -0.026, NEON, 'neon'); folk(K, s, 0.05, 0.075, PI + 0.5, 0xd8dce2, { legs: 0x3a5a8a, hair: 0x4a3426, L: [-0.03, 0.18, 0.03], R: [0.03, 0.18, 0.03] }); }
  { const g = f.sub(0.1, 0.43, 0.3); g.box(0.06, 0.026, 0.026, 0, 0.026, 0, SHELL); g.box(0.026, 0.024, 0.024, 0.036, 0.046, 0, SHELL); g.box(0.004, 0.008, 0.018, 0.05, 0.054, 0, NEON, 'neon'); for (const x of [-0.02, 0.02]) for (const s of [-1, 1]) g.shell('tb', 0.006, 0.026, 0.006, x, 0, s * 0.009, GREY); g.ball(0.013, -0.036, 0.056, 0, NEON); g.ball(0.014, 0.03, 0.078, 0, NEON); }
  for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [-0.43, -0.06]]) { f.cyl(0.03, 0.024, 0.04, 8, x, 0, z, SHELL); f.ball(0.034, x, 0.072, z, HEDGE); f.ball(0.026, x, 0.118, z, dk(HEDGE, 1.1)); f.ball(0.018, x, 0.153, z, dk(HEDGE, 1.2)); }
  f.cyl(0.003, 0.003, 0.16, 4, -0.2, hy + 0.05, RZ - 0.08, GREY); f.box(0.06, 0.036, 0.004, -0.232, hy + 0.17, RZ - 0.08, TEAM_FLAG);
  for (const a of [2.5, 3.14, 3.8]) f.add(new THREE.CircleGeometry(0.04, 9), RX + Math.sin(a) * 0.222, 0.45, RZ + Math.cos(a) * 0.222, 0x7ab8d8, true, 0, -0.12, a);
  // la coque : joints, trappe du dos et son échelle ; le balcon planté de la ceinture ; les drones (la serviette, le shampoing)
  for (const a of [0.45, 1.6, 2.2, 3.14, -2.2, -1.6, -0.45]) f.tube([RX + Math.sin(a) * 0.2355, 0.32, RZ + Math.cos(a) * 0.2355], [RX + Math.sin(a) * 0.1865, 0.712, RZ + Math.cos(a) * 0.1865], 0.0022, GREY, false, 3);
  for (const a0 of [0.42, -1.5, 1.75]) for (let k = 0; k < 5; k++) { const a = a0 + k * 0.16; f.ball(0.024 - (k % 2) * 0.005, RX + Math.sin(a) * 0.262, 0.326, RZ + Math.cos(a) * 0.262, k % 2 ? dk(HEDGE, 1.25) : HEDGE, false, 1, 0.9, 1); }
  f.shell('b', 0.1, 0.19, 0.02, RX, 0, RZ - 0.24, DARK); f.shell('b', 0.08, 0.17, 0.004, RX, 0.005, RZ - 0.252, NEON2, 'neon');
  for (const [x, y, z, kind] of [[0.44, 0.56, 0.16, 0], [-0.12, 0.42, 0.36, 1]]) { f.box(0.044, 0.014, 0.044, x, y, z, DARK); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.box(0.026, 0.004, 0.005, x + a * 0.03, y + 0.01, z + b * 0.03, GREY); f.cyl(0.016, 0.016, 0.002, 7, x + a * 0.032, y + 0.015, z + b * 0.032, 0x9aa0a8); } f.box(0.03, 0.004, 0.004, x, y + 0.004, z + 0.023, NEON, 'neon');
    if (kind) { f.cyl(0.013, 0.013, 0.036, 7, x, y - 0.038, z, NEON2); f.cyl(0.006, 0.006, 0.012, 5, x, y - 0.05, z, SHELL); } else { f.box(0.05, 0.05, 0.004, x, y - 0.05, z, WHITE); f.box(0.05, 0.007, 0.005, x, y - 0.042, z, NEON); } }
  if (K.far) far5(K.far(), NEON, NEON2);
}
function far5(q: Parts, NEON: number, NEON2: number) {
  const f = new Lean(q), SHELL = 0xeef0f2, DARK = 0x2a2e38, HEDGE = 0x4a9a5a, hy = 0.93;
  f.add(pill(0.95, 0.95, 0.008, 0.16, 1).rotateX(-PI / 2), 0, -0.006, 0, 0xd4d8de);
  f.wall(0.24, 0.26, 0.28, 10, RX, 0, RZ, 0xffd8b0, true); f.plate(0.13, 0.21, 0.02, RX, 0, RZ + 0.238, DARK); f.cyl(0.285, 0.265, 0.035, 10, RX, 0.28, RZ, SHELL); f.wall(0.287, 0.287, 0.01, 10, RX, 0.292, RZ, NEON, 'neon');
  f.wall(0.185, 0.235, 0.4, 10, RX, 0.315, RZ, SHELL); f.cyl(0.09, 0.185, 0.05, 10, RX, 0.715, RZ, SHELL); f.box(0.1, 0.34, 0.03, RX, 0.345, RZ + 0.21, DARK);
  f.cyl(0.05, 0.06, 0.05, 6, RX, 0.76, RZ, DARK); f.add(pill(0.37, 0.25, 0.25, 0.08, 1), RX, hy, RZ, SHELL); f.add(pill(0.31, 0.175, 0.012, 0.06, 1), RX, hy + 0.005, RZ + 0.128, 0x1e222c); for (const s of [-1, 1]) { f.box(0.055, 0.018, 0.006, RX + s * 0.075, hy + 0.035, RZ + 0.137, NEON2, 'neon'); f.box(0.035, 0.11, 0.11, RX + s * 0.2, hy - 0.055, RZ, 0xb8bec8); } f.add(moustache(0.17, 0.012), RX, hy - 0.035, RZ + 0.142, NEON, 'neon');
  for (const [x, y, z, r] of [[-0.1, 0.0, 0.04, 0.075], [0.0, 0.035, 0.06, 0.085], [0.11, 0.015, 0.04, 0.075]]) f.ball(r, RX + x, hy + 0.14 + y, RZ + z, HEDGE, false, 1.05, 0.85, 1);
  for (const arm of [[[0.235, 0.67, RZ], [0.4, 0.8, RZ + 0.03], [0.345, 1.02, RZ + 0.06]], [[-0.235, 0.67, RZ], [-0.4, 0.62, RZ + 0.08], [-0.335, 0.5, 0.02]]] as V3[][]) { f.tube(arm[0], arm[1], 0.03, SHELL, false, 5); f.tube(arm[1], arm[2], 0.03, SHELL, false, 5); f.ball(0.05, ...arm[0], 0xb8bec8); }
  f.add(new THREE.BoxGeometry(0.04, 0.32, 0.016).translate(0, 0.17, 0), 0.345, 1.19, RZ + 0.081, SHELL, false, 0.3); f.add(new THREE.BoxGeometry(0.08, 0.08, 0.016).translate(0, -0.16, 0), 0.345, 1.19, RZ + 0.081, NEON2, 'neon', 0.3);
  f.add(new THREE.CylinderGeometry(0.05, 0.035, 0.18, 6).rotateX(PI / 2), -0.333, 0.445, 0.06, NEON, false, 0, 0.6); f.cyl(0.095, 0.1, 0.012, 8, -0.32, 0, 0.29, SHELL);
  f.cyl(0.03, 0.05, 0.2, 6, 0.24, 0, 0.25, SHELL); f.box(0.08, 0.02, 0.08, 0.24, 0.18, 0.25, NEON, 'neon');
  for (const [x, z, c] of [[-0.355, 0.28, 0x7a5ad8], [-0.28, 0.31, 0x3ab8a0], [0.286, 0.377, WHITE], [0.326, 0.146, WHITE], [0.107, 0.226, WHITE], [-0.12, 0.39, 0xe8e4da], [0.43, 0.1, 0xd8dce2]]) blob(f, x, z, 0.05, c); f.box(0.1, 0.15, 0.006, 0.42, 0.045, 0.0, NEON2, 'neon', 0, -0.35);
  for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42]]) f.ball(0.045, x, 0.07, z, HEDGE, false, 1, 1.5, 1);
}

/** Le barbier façon maquette, de l'âge 1 à l'âge 5 */
export function barberModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 1) age1(p, K, v); else if (age === 2) age2(p, K, v); else if (age === 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}
