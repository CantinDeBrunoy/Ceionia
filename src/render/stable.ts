import * as THREE from 'three';
import { Parts } from './parts';
import { person, quad, type ModelKit, PI, SKIN, HAIR } from './frame';
import { Lean, C, LEAF, IRON, H, dk, mason, tiledRoof, lantern, sitter, dog, flowers, blob, neonWord, brazier } from './maquette';
import { rectWater, fallWater, sheetWater, splashWater, waterTint } from './buildingWater';
import { mahinaLook } from './figCiv';
import { TEAM_A, TEAM_B, TEAM_FLAG, TEAM_EMBLEM } from './teamPaint';

/**
 * L'écurie (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 5, 23 déc. 2026), âges 1 à 5, de -1 à 1, façade vers
 * +z. Partout le cheval et ceux qui s'en occupent.
 *
 * Le paddock du milieu reste libre : le jeu y fait vivre les chevaux ramenés (`PenView`, pens.ts : |x| < 0,7, z de -0,1 à 0,74,
 * hors du coin de devant à droite et du râtelier de gauche), qui entrent par le portail du milieu de l'avant. Les scènes sont
 * donc au fond (z < -0,25), dans le coin de devant à droite (x > 0,5 et z > 0,56) et hors de la lisse de devant (z > 0,85).
 */
const HAY = 0xe2c268, STRAW = 0xd8bc74, SAND = 0xcdb088, STEEL = 0xb8bec6, WHITE = 0xf4f2ee, LIT = 0xffe2a0, WATER = 0x4fa2c2;
/** Robes : bai, alezan, gris, noir, isabelle, blanc */
const COATS = [0x8a5232, 0xa8683a, 0xa8a49c, 0x3a3230, 0xc89a62, 0xe8e2d6];
const MANES = [0x2a2018, 0xd8b070, 0x5a5650, 0x1e1a18, 0x3a2a1e, 0xd0c8b8];

/** Membre pendu à son pivot (le haut), incliné de `a` vers l'avant : sans dessus ni dessous */
export function limb(w: number, h: number, d: number, a = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.setIndex(Array.from(g.index!.array).filter((_, i) => { const k = Math.floor(i / 6); return k !== 2 && k !== 3; }));
  return g.translate(0, -h / 2, 0).rotateZ(a);
}
type Pose = 'stand' | 'trot' | 'graze' | 'jump' | 'shoe' | 'rear';
interface NagO { pose?: Pose; k?: number; saddle?: number; cloth?: number; blaze?: boolean; y?: number; mane?: number }
/** Cheval tourné vers +x local, robe `c` (rang dans COATS, ou couleur), à la taille des chevaux vivants du jeu */
function nag(f0: Lean, x: number, z: number, ry: number, c: number, o: NagO = {}) {
  const f = f0.sub(x, z, ry, o.k ?? 1.3), coat = c < 9 ? COATS[c] : c, mane = o.mane ?? (c < 9 ? MANES[c] : 0x2a2018), pose = o.pose ?? 'stand', y0 = (o.y ?? 0) / (o.k ?? 1.3);
  f.shell('b', 0.15, 0.062, 0.056, -0.01, y0 + 0.073, 0, coat); f.shell('bl', 0.05, 0.02, 0.05, -0.052, y0 + 0.13, 0, coat);
  // l'encolure (angle `a` depuis la verticale), la tête (`h` sous l'horizontale), la crinière, les oreilles
  const [a, h] = pose === 'graze' ? [2.15, 1.15] : pose === 'jump' ? [0.95, 0.2] : pose === 'rear' ? [0.45, 0.75] : pose === 'trot' ? [0.5, 0.55] : [0.6, 0.45];
  const s = [0.05, y0 + 0.118], d = [Math.sin(a), Math.cos(a)], t = [s[0] + d[0] * 0.084, s[1] + d[1] * 0.084];
  f.add(new THREE.BoxGeometry(0.044, 0.1, 0.034), s[0] + d[0] * 0.04, s[1] + d[1] * 0.04, 0, coat, false, -a);
  f.add(new THREE.BoxGeometry(0.078, 0.03, 0.03), t[0] + Math.cos(h) * 0.024, t[1] - Math.sin(h) * 0.024, 0, coat, false, -h);
  if (o.blaze) f.add(new THREE.BoxGeometry(0.05, 0.004, 0.01), t[0] + Math.cos(h) * 0.034 + Math.sin(h) * 0.016, t[1] - Math.sin(h) * 0.034 + Math.cos(h) * 0.016, 0, WHITE, false, -h);
  f.add(new THREE.BoxGeometry(0.014, 0.094, 0.012), s[0] + d[0] * 0.044 - d[1] * 0.024, s[1] + d[1] * 0.044 + d[0] * 0.024, 0, mane, false, -a);
  for (const e of [-1, 1]) f.add(new THREE.ConeGeometry(0.007, 0.022, 3), t[0] - Math.cos(h) * 0.006 + Math.sin(h) * 0.02, t[1] + Math.sin(h) * 0.006 + Math.cos(h) * 0.022, e * 0.009, coat, false, -h);
  f.add(limb(0.018, 0.08, 0.016, pose === 'jump' || pose === 'trot' ? -0.9 : -0.3), -0.084, y0 + 0.132, 0, mane);
  const legs = pose === 'trot' ? [0.55, -0.3, -0.5, 0.35] : pose === 'jump' ? [1.25, 1.0, -1.0, -1.2] : pose === 'shoe' ? [0, 0, -1.25, 0] : pose === 'rear' ? [1.7, 1.15, -0.62, -0.5] : [0.04, -0.04, -0.05, 0.05];
  legs.forEach((g, i) => f.add(limb(0.018, 0.078, 0.017, g), i < 2 ? 0.05 : -0.068, y0 + 0.079, i % 2 ? 0.019 : -0.019, i % 3 === 1 && o.blaze ? WHITE : dk(coat, 0.9)));
  if (o.cloth !== undefined) { f.shell('b', 0.09, 0.05, 0.062, -0.03, y0 + 0.09, 0, o.cloth); }
  if (o.saddle !== undefined) { f.shell('b', 0.05, 0.014, 0.04, -0.005, y0 + 0.136, 0, o.saddle); if (o.cloth === undefined) f.shell('b', 0.056, 0.036, 0.06, -0.005, y0 + 0.1, 0, dk(o.saddle, 1.35)); }
}
/** Cavalier en selle, tourné vers +x local, l'assise à la hauteur `y` ; `lean` : penché en avant */
function rider(f0: Lean, x: number, z: number, ry: number, y: number, body: number, hat: number | null, lean = 0, legs = 0xe8e2d6) {
  const f = f0.sub(x, z, ry), m = mahinaLook(f.x0, f.z0, body, undefined, legs), k = Math.round(f.x0 * 60) + Math.round(f.z0 * 90), dx = Math.sin(lean);
  const skin = m?.skin ?? SKIN[Math.floor(H(k, 1) * 4)], top = m?.torso ?? body;
  f.add(limb(0.035, 0.072, 0.052, 0), dx * 0.07, y + 0.072 * Math.cos(lean), 0, top, false, -lean); f.shell('b', 0.035, 0.004, 0.052, dx * 0.068, y + 0.069 * Math.cos(lean), 0, top);
  f.shell('b', 0.032, 0.032, 0.032, dx * 0.1, y + 0.075 * Math.cos(lean), 0, skin);
  if (hat === null) f.shell('b', 0.036, 0.013, 0.036, dx * 0.1, y + 0.1 * Math.cos(lean), 0, m?.hair ?? HAIR[Math.floor(H(k, 2) * 4)]);
  else { f.shell('b', 0.038, 0.018, 0.038, dx * 0.1, y + 0.096 * Math.cos(lean), 0, hat); f.box(0.022, 0.005, 0.03, dx * 0.1 + 0.026, y + 0.097 * Math.cos(lean), 0, hat); }
  for (const s of [-1, 1]) { f.add(limb(0.02, 0.085, 0.016, 0.35), 0.0, y + 0.012, s * 0.044, m?.legs ?? legs); f.add(limb(0.014, 0.062, 0.014, 1.15), dx * 0.06, y + 0.062 * Math.cos(lean), s * 0.034, m?.arm ?? body); }
}
/** Tête de cheval qui passe au-dessus d'une porte de stalle, tournée vers +z local ; `y` : le haut du battant */
function peek(f: Lean, x: number, y: number, z: number, c: number, turn = 0) {
  const g = f.sub(x, z, turn), coat = COATS[c];
  g.add(new THREE.BoxGeometry(0.042, 0.05, 0.08), 0, y + 0.03, 0.02, coat, false, 0, -0.55);
  g.add(new THREE.BoxGeometry(0.034, 0.036, 0.088), 0, y + 0.036, 0.074, coat, false, 0, 0.75);
  g.add(new THREE.BoxGeometry(0.012, 0.012, 0.075), 0, y + 0.07, 0.012, MANES[c], false, 0, -0.55);
  if (c % 2 === 0) g.add(new THREE.PlaneGeometry(0.01, 0.06), 0, y + 0.047, 0.089, WHITE, false, 0, -0.82);
  for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.009, 0.026, 3), s * 0.012, y + 0.084, 0.048, coat);
}
/** Dessine `draw` à plat, puis le bascule de `rz` autour du pied du repère, posé en (x, y, z) et tourné de `ry` (cheval cabré, qui saute) ; `neon` : tout en lumière */
export function tilted(f: Lean, x: number, y: number, z: number, ry: number, rz: number, draw: (g: Lean) => void, neon = false) {
  const q = new Parts(), k = f.k; draw(new Lean(q, 0, 0, 0, 1, 0));
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...f.w(x, y, z)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.ry + ry, rz, 'YXZ')), new THREE.Vector3(k, k, k));
  for (const g of q.body) { if (neon) g.setAttribute('aLight', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(2.5), 1)); (neon ? f.p.glow : f.p.body).push(g.applyMatrix4(m)); }
  for (const g of q.glow) f.p.glow.push(g.applyMatrix4(m));
}
/** Roue dressée dans le plan x-y local : jante, rais, moyeu */
export function wheel(f: Lean, x: number, y: number, z: number, r: number, c: number, spokes = 3) {
  f.add(new THREE.TorusGeometry(r, r * 0.13, 3, 10), x, y, z, c);
  for (let k = 0; k < spokes; k++) f.add(limb(r * 0.14, r * 2, r * 0.14).translate(0, r, 0).rotateZ((k * PI) / spokes), x, y, z, dk(c, 1.25));
}
/** Sol de terre battue ou de sable aux bords irréguliers (presque un rectangle), sans dalle : une nappe à plat */
export function ground(f: Lean, x: number, z: number, rx: number, rz: number, c: number, seed: number, y = 0, n = 26, e = 5) {
  const s = new THREE.Shape();
  for (let k = 0; k < n; k++) {
    const a = (k / n) * PI * 2, u = Math.cos(a), w = Math.sin(a), r = Math.pow(Math.pow(Math.abs(u), e) + Math.pow(Math.abs(w), e), -1 / e) * (0.94 + H(k, seed) * 0.06);
    if (k) s.lineTo(u * r * rx, w * r * rz); else s.moveTo(u * r * rx, w * r * rz);
  }
  f.add(new THREE.ShapeGeometry(s).rotateX(-PI / 2), x, y, z, c);
}
/** Traces de sabots et plaques de sable remué, posées sur le paddock */
function hoofs(f: Lean, c: number, seed: number, n = 9) {
  for (let k = 0; k < n; k++) ground(f, -0.62 + H(k, seed) * 1.24, -0.14 + H(k, seed + 1) * 0.84, 0.05 + H(k, seed + 2) * 0.08, 0.035 + H(k, seed + 3) * 0.05, dk(c, 0.86 + H(k, seed + 4) * 0.2), seed + k, 0.0025, 6, 2);
}
/** Touffes d'herbe qui reprennent au pied des lisses et des murs */
export function tufts(f: Lean, pts: [number, number][], c = 0x739a50) {
  pts.forEach(([x, z], k) => { for (let i = 0; i < 3; i++) f.add(new THREE.ConeGeometry(0.011, 0.045 + H(k, i) * 0.03, 3, 1, true), x + (i - 1) * 0.02, 0.022, z + (H(k, i + 5) - 0.5) * 0.03, dk(c, 0.85 + H(k, i + 9) * 0.35), false, (i - 1) * -0.25); });
}
/** Lisses d'un paddock le long d'une ligne : `n` poteaux, une barre à chaque hauteur de `ys` */
export function rails(f: Lean, x0: number, z0: number, x1: number, z1: number, c: number, n: number, h: number, ys: number[], w = 0.024) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let k = 0; k <= n; k++) f.box(w, h, w, x0 + ((x1 - x0) * k) / n, 0, z0 + ((z1 - z0) * k) / n, c, false, 0, ry);
  for (const y of ys) f.shell('rl', L, 0.018, 0.012, (x0 + x1) / 2, y, (z0 + z1) / 2, c, false, 0, ry);
}
/** Le paddock : les deux côtés, l'avant de part et d'autre du portail, son battant ouvert vers l'intérieur */
function paddock(f: Lean, c: number, h: number, ys: number[], zb: number, zf = 0.84, w = 0.024) {
  for (const s of [-1, 1]) { rails(f, s * 0.9, zb, s * 0.9, zf, c, 5, h, ys, w); rails(f, s * 0.9, zf, s * 0.25, zf, c, 3, h, ys, w); }
  const g = f.sub(0.25, zf, 1.95);
  for (const y of ys) g.shell('rl', 0.4, 0.016, 0.012, 0.2, y, 0, c); g.shell('b', 0.018, ys[ys.length - 1] - ys[0] + 0.05, 0.016, 0.39, ys[0] - 0.02, 0, c);
  g.add(new THREE.BoxGeometry(0.4, 0.013, 0.01), 0.2, (ys[0] + ys[ys.length - 1]) / 2 + 0.008, 0, c, false, 0.2);
}
/** Porte de stalle en deux : encadrement, pénombre, battant du bas croisé ; un cheval passe la tête si `coat` */
function stall(f: Lean, x: number, z: number, w: number, h: number, door: number, frame: number, coat?: number, lit = false) {
  f.plate(w + 0.034, h + 0.02, 0.008, x, 0.02, z, frame); f.plate(w, h, 0.01, x, 0.022, z + 0.002, lit ? 0xffc870 : 0x2c241e, lit);
  f.plate(w, h * 0.5, 0.018, x, 0.022, z + 0.004, door);
  for (const s of [-1, 1]) f.add(new THREE.PlaneGeometry(Math.hypot(w, h * 0.5) * 0.92, 0.012), x, 0.022 + h * 0.25, z + 0.0145, frame, false, s * Math.atan2(h * 0.5, w));
  if (coat !== undefined) peek(f, x, 0.022 + h * 0.5, z, coat, (H(Math.round(x * 100), 7) - 0.5) * 0.7);
}
/** Botte de paille carrée, ses deux liens */
export function bale(f: Lean, x: number, y: number, z: number, ry: number, k = 1) {
  const g = f.sub(x, z, ry); g.shell(y < 0.01 ? 'b' : '', 0.1 * k, 0.055 * k, 0.06 * k, 0, y, 0, HAY); for (const s of [-1, 1]) g.shell('rlb', 0.005, 0.057 * k, 0.062 * k, s * 0.026 * k, y, 0, dk(HAY, 0.72));
}
/** Râtelier de foin contre la lisse de gauche (x = -0,8, z de 0,1 à 0,46) */
function hayrack(f: Lean, wood: number, dark: number) {
  for (const z of [0.12, 0.46]) f.box(0.02, 0.2, 0.02, -0.82, 0, z, dark);
  f.shell('b', 0.075, 0.075, 0.32, -0.8, 0.1, 0.29, HAY); f.shell('b', 0.05, 0.03, 0.28, -0.805, 0.17, 0.29, dk(HAY, 1.08));
  for (let k = 0; k < 7; k++) f.add(limb(0.008, 0.13, 0.008, 0.28), -0.735, 0.2, 0.14 + k * 0.05, wood);
  f.shell('b', 0.02, 0.014, 0.36, -0.735, 0.195, 0.29, dark); f.shell('b', 0.05, 0.014, 0.36, -0.785, 0.07, 0.29, dark);
}
/** Eau d'un abreuvoir, calme */
export function water(f: Lean, x: number, y: number, z: number, w: number, d: number, ry = 0) { f.p.water(rectWater(w, d, 0.03), f.X(x, z), f.base + y, f.Z(x, z), WATER, f.ry + ry); }
/** De loin : un cheval en trois blocs, tourné de ry */
function farNag(f0: Lean, x: number, z: number, ry: number, c: number, y = 0) {
  const f = f0.sub(x, z, ry), coat = COATS[c]; f.shell('b', 0.2, 0.09, 0.075, -0.01, y + 0.1, 0, coat); f.shell('bl', 0.14, 0.05, 0.045, 0.14, y + 0.19, 0, coat, false, -0.2);
  for (const d of [-0.08, 0.065]) f.shell('tb', 0.03, 0.11, 0.06, d, y, 0, dk(coat, 0.85));
}
/** De loin : les lisses du paddock */
function farRails(f: Lean, c: number, y: number, zb: number, zf = 0.84) {
  for (const s of [-1, 1]) { f.box(0.02, 0.05, zf - zb, s * 0.9, y, (zf + zb) / 2, c); f.box(0.65, 0.05, 0.02, s * 0.575, y, zf, c); for (const z of [zf, (zf + zb) / 2]) f.box(0.026, y + 0.05, 0.026, s * 0.9, 0, z, c); f.box(0.03, y + 0.07, 0.03, s * 0.25, 0, zf, c); }
}

/** Dalles ou pavés épars dans le rectangle [x0, x1] × [z0, z1] */
export function paving(f: Lean, x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, c: number, seed: number) {
  const w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (H(i + j * nx, seed) > 0.22) f.add(new THREE.PlaneGeometry(w * 0.84, d * 0.78).rotateX(-PI / 2), x0 + (i + 0.5 + (j % 2) * 0.35) * w, 0.004, z0 + (j + 0.5) * d, dk(c, 0.88 + H(i + j * nx, seed + 1) * 0.18));
}
/** Pièce plaquée sur un mur du fond (tourné vers -z) */
export function backPlate(f: Lean, w: number, h: number, x: number, y: number, z: number, c: number, glow = false) { f.shell('rlbf', w, h, 0.006, x, y, z - 0.002, c, glow); }
/** Fenêtre du mur du fond : vitre allumée, encadrement, meneau */
export function backWin(f: Lean, x: number, y: number, z: number, w: number, h: number, frame: number, lit = LIT) { backPlate(f, w + 0.024, h + 0.024, x, y - 0.012, z, frame); backPlate(f, w, h, x, y, z - 0.003, lit, true); backPlate(f, 0.006, h, x, y, z - 0.005, frame); }

/** Colonne trapue : base, fût, chapiteau */
function column(f: Lean, x: number, z: number, h: number, c: number, band: number) {
  f.box(0.05, 0.018, 0.05, x, 0, z, c); f.wall(0.015, 0.019, h - 0.04, 7, x, 0.018, z, c); f.wall(0.0195, 0.0205, 0.07, 7, x, 0.018, z, band); f.shell('b', 0.05, 0.022, 0.05, x, h - 0.022, z, c);
}
/** Char léger à deux roues, tourné vers +x local, timon compris */
function chariot(f0: Lean, x: number, z: number, ry: number, c: number, trim: number) {
  const f = f0.sub(x, z, ry);
  for (const s of [-1, 1]) wheel(f, 0, 0.055, s * 0.062, 0.05, C.darkwood);
  f.tube([0, 0.055, -0.062], [0, 0.055, 0.062], 0.005, IRON, false, 4); f.box(0.1, 0.01, 0.096, 0.005, 0.062, 0, C.wood);
  f.box(0.01, 0.075, 0.1, 0.052, 0.07, 0, c); f.box(0.013, 0.01, 0.106, 0.052, 0.143, 0, trim); f.ball(0.016, 0.06, 0.112, 0, trim, false, 0.4, 1, 1);
  for (const s of [-1, 1]) { f.add(new THREE.BoxGeometry(0.075, 0.05, 0.008), 0.018, 0.095, s * 0.048, c, false, 0.14); f.add(new THREE.BoxGeometry(0.08, 0.008, 0.012), 0.016, 0.125, s * 0.048, trim, false, 0.34); }
}

/** Antiquité : l'écurie des chars */
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0xc8694a, 0xb0563c, 0xcf8a5c][v], BAND = [0x9a3a2e, 0x2f5a7a, 0x66702e][v], WALL = 0xf0e4cc, STONE = 0xd8cfbc, BRONZE = 0xc89a48;
  ground(f, 0, 0.3, 0.93, 0.62, SAND, 11); ground(f, -0.05, -0.4, 0.93, 0.2, dk(SAND, 0.93), 12, 0.0015); hoofs(f, SAND, 13);
  // la longue écurie : mur enduit au soubassement peint, quatre stalles, le portique et son toit de tuiles
  const cx = -0.35, bz = -0.75, W = 1.2, D = 0.38, zf = bz + D / 2, pz = -0.43;
  f.box(W + 0.02, 0.02, 0.6, cx, 0, -0.68, STONE); f.box(W, 0.32, D, cx, 0.02, bz, WALL); f.plate(W, 0.08, 0.004, cx, 0.02, zf + 0.001, BAND); f.box(0.004, 0.08, D, cx - W / 2 - 0.001, 0.02, bz, BAND); f.box(0.004, 0.08, D, cx + W / 2 + 0.001, 0.02, bz, BAND);
  tiledRoof(p, cx, 0.012 + 0.335, -0.68, W + 0.05, 0.54, 0.17, ROOF, WALL, 0, 5);
  [-0.44, -0.16, 0.16, 0.44].forEach((x, i) => stall(f, cx + x, zf, 0.17, 0.24, C.darkwood, dk(STONE, 0.9), [1, 2, undefined, 3][i], i === 2));
  for (let k = 0; k < 6; k++) column(f, cx - 0.56 + k * 0.224, pz, 0.31, WHITE, BAND);
  f.box(W, 0.028, 0.04, cx, 0.31, pz, STONE); for (let k = 0; k < 15; k++) f.plate(0.03, 0.012, 0.004, cx - 0.56 + k * 0.08, 0.318, pz + 0.021, BAND);
  for (const x of [-0.448, 0.0, 0.448]) lantern(p, cx + x, 0.012 + 0.29, pz);
  // la grange haute au milieu du toit : le foin qu'on jette à la fourche, le fronton à la palmette de bronze
  const lx = cx + 0.02;
  f.box(0.32, 0.34, 0.24, lx, 0.36, -0.68, WALL); f.plate(0.19, 0.17, 0.006, lx, 0.47, -0.558, 0xffc870, true); for (const s of [-1, 1]) f.plate(0.022, 0.2, 0.012, lx + s * 0.105, 0.46, -0.556, BAND); f.plate(0.25, 0.02, 0.024, lx, 0.655, -0.55, STONE); f.box(0.24, 0.014, 0.07, lx, 0.455, -0.525, C.wood);
  tiledRoof(p, lx, 0.012 + 0.7, -0.68, 0.28, 0.36, 0.1, ROOF, WALL, PI / 2, 3, 0.02); f.ball(0.026, lx, 0.815, -0.545, BRONZE, false, 0.5, 1.3, 0.5); for (const s of [-1, 1]) f.ball(0.018, lx + s * 0.16, 0.725, -0.545, BRONZE, false, 0.6, 1.2, 0.6);
  for (const [x, y, r] of [[-0.055, 0.485, 0.05], [0.06, 0.49, 0.045], [0.0, 0.48, 0.04]]) f.ball(r, lx + x, y, -0.56, HAY, false, 1, 0.7, 0.7);
  person(f, lx + 0.035, -0.522, 0.5, 0xc8a070, { y: 0.468, arms: 'front' }); f.tube([lx - 0.03, 0.6, -0.5], [lx + 0.1, 0.54, -0.42], 0.004, C.wood, false, 4); f.ball(0.034, lx + 0.12, 0.535, -0.41, HAY, false, 1.1, 0.7, 1);
  for (const [x, y] of [[0.13, 0.4], [0.11, 0.3], [0.15, 0.2]]) f.ball(0.013, lx + x, y, -0.39, HAY, false, 1.4, 0.6, 1); f.ball(0.07, lx + 0.14, 0.02, -0.36, HAY, false, 1.2, 0.6, 0.8);
  // le palefrenier qui étrille un cheval attaché au portique, son seau et ses strigiles
  nag(f, -0.72, -0.31, 0, 4, { blaze: true }); person(f, -0.74, -0.225, PI, 0xe8dcc0, { arms: 'front' }); f.box(0.03, 0.02, 0.012, -0.73, 0.13, -0.285, BRONZE); f.cyl(0.024, 0.018, 0.034, 7, -0.86, 0, -0.24, C.wood);
  // la victoire : la colonne au cheval cabré de bronze, la couronne de laurier, les ex-voto
  f.box(0.17, 0.045, 0.17, 0.43, 0, -0.36, STONE); f.box(0.12, 0.05, 0.12, 0.43, 0.045, -0.36, WHITE); f.wall(0.03, 0.038, 0.5, 9, 0.43, 0.095, -0.36, WHITE); f.box(0.1, 0.03, 0.1, 0.43, 0.595, -0.36, STONE);
  f.add(new THREE.TorusGeometry(0.041, 0.008, 3, 10).rotateX(PI / 2), 0.43, 0.42, -0.36, LEAF); f.plate(0.07, 0.03, 0.004, 0.43, 0.055, -0.299, BRONZE);
  tilted(f, 0.415, 0.624, -0.36, 0, 0.72, (g) => nag(g, 0.118, 0, 0, BRONZE, { k: 1.05, y: -0.017, pose: 'rear', mane: dk(BRONZE, 0.75) }));
  // la remise des chars sous sa treille : le char de parade, les roues au mur, le charron et sa roue sur le chevalet
  const rx = 0.71, rz = -0.72;
  f.box(0.52, 0.34, 0.03, rx, 0, -0.95, WALL); f.plate(0.52, 0.06, 0.004, rx, 0, -0.934, BAND); f.box(0.03, 0.34, 0.2, 0.955, 0, -0.85, WALL);
  for (const x of [0.47, 0.95]) f.box(0.028, 0.36, 0.028, x, 0, -0.5, C.wood); for (const z of [-0.94, -0.5]) f.box(0.56, 0.024, 0.024, rx, 0.36, z, C.darkwood);
  for (let k = 0; k < 7; k++) f.shell('b', 0.016, 0.014, 0.52, 0.46 + k * 0.083, 0.384, rz, C.wood); for (let k = 0; k < 12; k++) f.ball(0.036 + H(k, 21) * 0.02, 0.46 + H(k, 22) * 0.5, 0.405, -0.95 + H(k, 23) * 0.44, dk(LEAF, 0.85 + H(k, 24) * 0.35), false, 1.2, 0.5, 1); for (const [x, z] of [[0.55, -0.5], [0.78, -0.49], [0.9, -0.5]]) for (let i = 0; i < 2; i++) f.ball(0.014 - i * 0.003, x, 0.352 - i * 0.02, z, 0x7a4a8a);
  chariot(f, 0.64, -0.72, -0.9, BAND, BRONZE); wheel(f, 0.62, 0.2, -0.925, 0.055, C.darkwood); wheel(f, 0.83, 0.16, -0.925, 0.05, BAND);
  wheel(f, 0.76, 0.095, -0.38, 0.055, C.darkwood); for (const s of [-1, 1]) f.box(0.012, 0.045, 0.05, 0.76 + s * 0.045, 0, -0.38, C.wood); f.box(0.13, 0.012, 0.04, 0.76, 0.034, -0.38, C.wood);
  mason(K, f, 0.78, -0.465, 0, 0xa8624a, 0.3, 0, 'none'); f.box(0.09, 0.05, 0.05, 0.92, 0, -0.4, C.wood); for (let k = 0; k < 3; k++) f.box(0.006, 0.03, 0.006, 0.895 + k * 0.022, 0.05, -0.4, IRON); lantern(p, rx - 0.12, 0.012 + 0.36, -0.49);
  // le paddock : lisses de bois, le portail entre deux piliers aux vasques de feu
  paddock(f, C.wood, 0.17, [0.06, 0.13], -0.24); hayrack(f, C.wood, C.darkwood);
  for (const s of [-1, 1]) { f.box(0.07, 0.24, 0.07, s * 0.27, 0, 0.84, WHITE); f.box(0.074, 0.07, 0.074, s * 0.27, 0, 0.84, BAND); f.box(0.09, 0.02, 0.09, s * 0.27, 0.24, 0.84, STONE); f.cyl(0.038, 0.02, 0.026, 8, s * 0.27, 0.26, 0.84, BRONZE); f.cone(0.02, 0.05, 5, s * 0.27, 0.28, 0.84, 0xffb15c, true); f.cone(0.011, 0.034, 4, s * 0.27 + 0.014, 0.28, 0.85, 0xffd890, true); }
  // la fontaine aux chevaux : la stèle au masque de lion, l'eau qui tombe dans la cuve, le porteur d'amphore
  f.box(0.3, 0.25, 0.05, 0.74, 0, 0.6, STONE); f.box(0.34, 0.024, 0.07, 0.74, 0.25, 0.6, WHITE); f.gable(0.33, 0.06, 0.07, 0.74, 0.274, 0.6, WHITE); f.ball(0.034, 0.74, 0.17, 0.627, BRONZE, false, 1, 1.05, 0.6);
  for (const s of [-1, 1]) f.box(0.38, 0.075, 0.022, 0.74, 0, 0.72 + s * 0.075, STONE); for (const s of [-1, 1]) f.box(0.022, 0.075, 0.13, 0.74 + s * 0.18, 0, 0.72, STONE); water(f, 0.74, 0.06, 0.72, 0.34, 0.13);
  p.water(fallWater(new THREE.CylinderGeometry(0.007, 0.013, 0.095, 5, 1, true).translate(0, -0.047, 0), 0, -0.095), 0.74, 0.012 + 0.16, 0.665, 0xd8f2fa); p.water(splashWater(0.032, 8), 0.74, 0.012 + 0.063, 0.668, waterTint(WATER, 0.02));
  person(f, 0.6, 0.93, 2.6, 0xc8a070, { arms: 'up' }); f.ball(0.032, 0.6, 0.235, 0.93, 0xc87a54, false, 1, 1.3, 1); f.wall(0.009, 0.013, 0.02, 6, 0.6, 0.27, 0.93, 0xc87a54);
  for (const [x, z, c] of [[0.93, 0.9, 0xc87a54], [0.87, 0.93, 0xb8683e]]) { f.ball(0.034, x, 0.044, z, c, false, 1, 1.35, 1); f.wall(0.009, 0.013, 0.024, 6, x, 0.082, z, c); }
  // dehors, l'aurige rentre de l'entraînement au grand trot, la poussière derrière lui
  {
    const x = -0.52, z = 0.925; chariot(f, x - 0.18, z, 0, TEAM_A, BRONZE); person(f, x - 0.2, z, PI / 2, 0xe8dcc0, { y: 0.072, arms: 'front', hat: 'helmet', hatColor: BRONZE }); f.tube([x - 0.12, 0.075, z], [x + 0.17, 0.13, z], 0.005, C.wood, false, 4); f.box(0.014, 0.012, 0.12, x + 0.12, 0.155, z, C.darkwood);
    const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); nag(g, x + 0.09, z - 0.036, 0, 5, { pose: 'trot', k: 1.2 }); nag(g, x + 0.09, z + 0.036, 0, 0, { pose: 'trot', k: 1.2 }); };
    if (K.fan) K.fan(draw, f.w(x + 0.06, 0.05, z), [0, 0, 1], 0.05, 1.5, 0.2, 0.012); else draw(p);
    for (const s of [-1, 1]) f.tube([x - 0.13, 0.19, z + s * 0.03], [x + 0.17, 0.235, z + s * 0.036], 0.0018, 0x5a3a24, false, 3); for (const [dx, y, r] of [[-0.29, 0.02, 0.03], [-0.35, 0.035, 0.024], [-0.4, 0.02, 0.018]]) f.ball(r, x + dx, y, z, 0xe0cdA8, false, 1.2, 0.8, 1);
  }
  // le dresseur et sa longue badine, accoudé dehors ; le chien, le laurier en pot, l'herbe qui reprend
  person(f, 0.41, 0.93, PI + 0.2, BAND, { arms: 'one' }); f.tube([0.375, 0.2, 0.93], [0.44, 0.36, 0.8], 0.0025, C.darkwood, false, 3);
  dog(f, -0.06, -0.3, 0.3, 0xb89060); for (const x of [-0.93, 0.19]) { f.cyl(0.032, 0.024, 0.05, 8, x, 0.02, -0.4, 0xc87a54); f.ball(0.05, x, 0.11, -0.4, dk(LEAF, 0.85), false, 1, 1.2, 1); }
  tufts(f, [[-0.95, 0.0], [-0.95, 0.6], [0.95, 0.1], [0.95, 0.45], [-0.93, -0.96], [0.3, -0.95], [0.4, -0.6], [-0.35, 0.79], [0.5, 0.8]]);
  // seconde passe : la cour dallée, les ornières des chars, le brasero, le gamin perché sur la lisse et son cheval de bois, l'arrière
  paving(f, -0.92, 0.32, -0.37, -0.25, 11, 2, STONE, 14); for (const z of [0.868, 0.985]) f.shell('rlb', 0.62, 0.003, 0.012, -0.62, 0, z, dk(SAND, 0.75)); brazier(p, 0.28, -0.3);
  sitter(K, f, 0.92, 0.3, -PI / 2, 0xe8dcc0, { y: 0.17, legs: 0xe8b894 }); f.box(0.045, 0.02, 0.016, 0.875, 0.235, 0.3, C.wood); f.box(0.014, 0.03, 0.014, 0.856, 0.245, 0.3, C.wood, false, 0.5); for (const s of [-1, 1]) f.box(0.008, 0.02, 0.012, 0.875 + s * 0.016, 0.217, 0.3, C.darkwood);
  for (const x of [-0.4, 0, 0.4]) backWin(f, cx + x, 0.17, bz - D / 2, 0.07, 0.08, dk(STONE, 0.85), 0xffc870); backPlate(f, W, 0.08, cx, 0.02, bz - D / 2, BAND); backWin(f, lx, 0.52, -0.8, 0.09, 0.09, dk(STONE, 0.85), 0xffc870);
  bale(f, 0.31, 0, -0.86, 0.2); bale(f, 0.32, 0, -0.76, -0.1); bale(f, 0.315, 0.056, -0.81, 0.5); for (const [x, z] of [[-0.05, -0.3], [-0.12, -0.24], [0.2, 0.72]]) { f.ball(0.014, x + 0.02, 0.016, z, 0x8a7a68, false, 1.4, 0.8, 0.9); f.ball(0.008, x + 0.036, 0.03, z, 0x5a4a40); }
  if (K.far) far1(K.far(), ROOF, BAND, WALL, STONE, BRONZE);
}
function far1(q: Parts, ROOF: number, BAND: number, WALL: number, STONE: number, BRONZE: number) {
  const f = new Lean(q), cx = -0.35; ground(f, 0, 0.3, 0.93, 0.62, SAND, 11); ground(f, -0.05, -0.4, 0.93, 0.2, dk(SAND, 0.93), 12, 0.0015, 12);
  f.box(1.2, 0.34, 0.38, cx, 0, -0.75, WALL); f.plate(1.2, 0.1, 0.004, cx, 0, -0.558, BAND); f.gable(1.27, 0.19, 0.6, cx, 0.34, -0.68, ROOF); for (let k = 0; k < 6; k++) f.shell('tb', 0.036, 0.32, 0.036, cx - 0.56 + k * 0.224, 0, -0.43, WHITE); f.box(1.2, 0.03, 0.04, cx, 0.31, -0.43, STONE);
  for (const [x, c] of [[-0.44, 1], [-0.16, 2], [0.44, 3]]) { f.plate(0.18, 0.24, 0.006, cx + x, 0.02, -0.557, 0x3c2c22); f.box(0.05, 0.09, 0.1, cx + x, 0.15, -0.52, COATS[c]); } f.plate(0.18, 0.24, 0.006, cx + 0.16, 0.02, -0.557, 0xffc870, true);
  f.box(0.32, 0.34, 0.24, cx + 0.02, 0.36, -0.68, WALL); f.plate(0.19, 0.17, 0.006, cx + 0.02, 0.47, -0.558, 0xffc870, true); f.sub(cx + 0.02, -0.68, PI / 2).gable(0.32, 0.12, 0.4, 0, 0.7, 0, ROOF);
  f.box(0.15, 0.09, 0.15, 0.43, 0, -0.36, STONE); f.shell('tb', 0.055, 0.5, 0.055, 0.43, 0.09, -0.36, WHITE); f.box(0.1, 0.03, 0.1, 0.43, 0.595, -0.36, STONE); f.box(0.16, 0.07, 0.06, 0.45, 0.73, -0.36, BRONZE, false, 0.62); f.box(0.05, 0.12, 0.04, 0.4, 0.62, -0.36, BRONZE, false, -0.2);
  f.box(0.52, 0.34, 0.03, 0.71, 0, -0.95, WALL); f.box(0.56, 0.05, 0.5, 0.71, 0.375, -0.72, dk(LEAF, 0.95)); for (const x of [0.47, 0.95]) f.shell('tb', 0.028, 0.36, 0.028, x, 0, -0.5, C.wood); f.box(0.14, 0.13, 0.14, 0.64, 0, -0.72, BAND);
  farRails(f, C.wood, 0.08, -0.24); for (const s of [-1, 1]) { f.box(0.08, 0.26, 0.08, s * 0.27, 0, 0.84, WHITE); f.cone(0.03, 0.07, 4, s * 0.27, 0.27, 0.84, 0xffb15c, true); } f.box(0.09, 0.2, 0.34, -0.8, 0, 0.29, HAY);
  f.box(0.33, 0.3, 0.06, 0.74, 0, 0.6, STONE); f.box(0.38, 0.075, 0.17, 0.74, 0, 0.72, STONE); water(f, 0.74, 0.077, 0.72, 0.33, 0.12);
  farNag(f, -0.72, -0.31, 0, 4); farNag(f, -0.43, 0.925, 0, 5); f.box(0.1, 0.14, 0.13, -0.7, 0, 0.925, BAND); blob(f, -0.72, 0.925, 0.12, 0xe8dcc0); for (const [x, z, c] of [[-0.74, -0.225, 0xe8dcc0], [0.78, -0.465, 0xa8624a], [0.6, 0.93, 0xc8a070], [0.41, 0.93, BAND]]) blob(f, x, z, 0.06, c);
}

/** Fer à cheval plat, plaqué contre un mur tourné vers +z */
function shoe(f: Lean, x: number, y: number, z: number, c: number, r = 0.018) { f.add(new THREE.RingGeometry(r * 0.6, r, 6, 1, -PI * 0.3, PI * 1.6), x, y, z, c); }
/** Girouette au cheval : la tige, le cheval découpé au trot, la flèche */
function vane(f: Lean, x: number, y: number, z: number, c: number, k = 0.42) {
  f.box(0.007, 0.14, 0.007, x, y, z, IRON); f.shell('', 0.13, 0.005, 0.005, x, y + 0.085, z, IRON);
  f.box(0.15 * k, 0.062 * k, 0.012, x, y + 0.12, z, c); f.box(0.045 * k, 0.1 * k, 0.012, x + 0.07 * k, y + 0.135, z, c, false, -0.5); f.box(0.08 * k, 0.035 * k, 0.012, x + 0.13 * k, y + 0.165, z, c, false, -0.4);
  for (const [d, a] of [[0.06, 0.6], [0.04, -0.4], [-0.05, 0.4], [-0.07, -0.6]]) f.add(limb(0.018 * k, 0.09 * k, 0.012, a), x + d * k, y + 0.125, z, c); f.box(0.06 * k, 0.018 * k, 0.012, x - 0.1 * k, y + 0.135, z, c, false, 0.5);
}

/** Moyen Âge : l'écurie du maréchal-ferrant */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROOF = [0x8a5a44, 0x7a6a62, C.thatch][v], CLOTH = [0xb8443a, 0x3a5a9a, 0x4a7a4a][v], STONE = 0xb8ae9c, PLASTER = 0xf0e4c8, OAK = C.darkwood;
  ground(f, 0, 0.3, 0.93, 0.62, 0xb89872, 21); ground(f, 0.05, -0.38, 0.93, 0.2, 0xa88a66, 22, 0.0015); hoofs(f, 0xb89872, 23);
  // l'écurie : rez-de-chaussée de pierre, quatre stalles, le grenier à foin à pans de bois en encorbellement, le toit
  const cx = -0.36, bz = -0.73, W = 1.18, D = 0.4, zf = bz + D / 2, zu = zf + 0.045;
  f.box(W, 0.28, D, cx, 0, bz, STONE); for (let k = 0; k < 16; k++) f.plate(0.045 + H(k, 31) * 0.03, 0.026, 0.004, cx - W / 2 + 0.05 + H(k, 32) * (W - 0.1), 0.02 + H(k, 33) * 0.22, zf + 0.001, dk(STONE, 0.86 + H(k, 34) * 0.22));
  f.box(W + 0.02, 0.2, D + 0.08, cx, 0.28, bz + 0.005, PLASTER); for (let k = 0; k < 12; k++) f.box(0.02, 0.018, 0.05, cx - 0.55 + k * 0.1, 0.262, zf + 0.022, OAK);
  for (const y of [0.28, 0.462]) f.plate(W + 0.03, 0.018, 0.008, cx, y, zu, OAK); for (let k = 0; k < 8; k++) f.plate(0.016, 0.2, 0.008, cx - W / 2 + 0.003 + k * (W / 7 - 0.001), 0.28, zu, OAK);
  for (const [x, s] of [[-0.5, 1], [-0.33, -1], [0.33, 1], [0.5, -1]]) f.add(new THREE.PlaneGeometry(0.014, 0.21), cx + x, 0.38, zu + 0.005, OAK, false, s * 0.7);
  for (const s of [-1, 1]) for (const z of [-0.2, 0, 0.2]) f.box(0.006, 0.2, 0.016, cx + s * (W / 2 + 0.012), 0.28, bz + z, OAK);
  tiledRoof(p, cx, 0.012 + 0.48, bz + 0.005, W + 0.06, D + 0.1, 0.32, ROOF, PLASTER, 0, 7);
  [-0.46, -0.2, 0.2, 0.46].forEach((x, i) => { stall(f, cx + x, zf, 0.16, 0.21, C.wood, OAK, [3, undefined, 0, 2][i], i === 1); shoe(f, cx + x, 0.253, zf + 0.012, IRON, 0.016); });
  f.plate(0.13, 0.225, 0.01, cx, 0.02, zf + 0.002, C.door); for (const y of [0.07, 0.17]) f.plate(0.1, 0.01, 0.006, cx, y, zf + 0.012, IRON); lantern(p, cx + 0.095, 0.012 + 0.25, zf + 0.035); lantern(p, cx - 0.34, 0.012 + 0.25, zf + 0.035);
  // le lanternon à claire-voie, la girouette au cheval, le chat sur le faîte
  f.box(0.12, 0.1, 0.12, cx - 0.3, 0.76, bz, OAK); for (let k = 0; k < 4; k++) f.box(0.016, 0.1, 0.13, cx - 0.345 + k * 0.03, 0.76, bz, C.wood); f.cone(0.12, 0.11, 4, cx - 0.3, 0.86, bz, dk(ROOF, 0.85)); vane(f, cx - 0.3, 0.95, bz, 0x2e2a28);
  { const g = f.sub(cx + 0.36, bz, 0.3); g.box(0.04, 0.022, 0.02, 0, 0.815, 0, 0x3a3230); g.box(0.018, 0.018, 0.018, 0.024, 0.83, 0, 0x3a3230); g.box(0.006, 0.035, 0.006, -0.02, 0.82, 0, 0x3a3230, false, 0.3); }
  // la lucarne au foin : la porte du grenier ouverte, la poulie, la botte qui monte, l'homme d'en haut et celui qui tire la corde
  const lx = cx + 0.02, lz = zu + 0.03;
  f.box(0.24, 0.34, 0.3, lx, 0.3, lz - 0.15, PLASTER); f.plate(0.15, 0.19, 0.006, lx, 0.36, lz + 0.001, 0xffc870, true); for (const s of [-1, 1]) { f.plate(0.02, 0.32, 0.01, lx + s * 0.11, 0.31, lz, OAK); f.box(0.07, 0.19, 0.01, lx + s * 0.112, 0.36, lz + 0.02, C.wood, false, 0, s * 0.5); } f.plate(0.24, 0.02, 0.014, lx, 0.56, lz, OAK); f.box(0.22, 0.014, 0.07, lx, 0.345, lz + 0.035, C.wood);
  f.sub(lx, lz - 0.17, PI / 2).gable(0.4, 0.14, 0.32, 0, 0.62, 0, ROOF); f.box(0.02, 0.02, 0.2, lx, 0.64, lz + 0.08, OAK); f.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 7).rotateZ(PI / 2), lx, 0.615, lz + 0.16, IRON);
  person(f, lx - 0.05, lz + 0.035, 0.3, 0x7a5a3a, { y: 0.358, arms: 'one', hat: 'brim', hatColor: STRAW }); f.ball(0.045, lx + 0.045, 0.375, lz + 0.01, HAY, false, 1, 0.8, 0.6);
  { const piv = f.w(lx, 0.6, lz + 0.18), g = f.on(K.sway(piv, [0, 0, 1], 0.1, 0.7), piv); g.box(0.003, 0.22, 0.003, lx, 0.38, lz + 0.18, 0xcdb98a); g.box(0.1, 0.06, 0.07, lx, 0.32, lz + 0.18, HAY); for (const s of [-1, 1]) g.shell('rl', 0.006, 0.063, 0.073, lx + s * 0.025, 0.319, lz + 0.18, dk(HAY, 0.7)); }
  person(f, lx - 0.13, -0.27, 0.9, 0x5a6a48, { arms: 'up', hat: 'cap', hatColor: 0x8a6a48 }); f.tube([lx, 0.61, lz + 0.14], [lx - 0.1, 0.2, -0.25], 0.002, 0xcdb98a, false, 3);
  // la forge ouverte : le foyer et sa hotte, la haute cheminée, le soufflet, l'enclume et le forgeron, les fers pendus
  const gx = 0.66, gz = -0.71;
  f.box(0.62, 0.3, 0.03, gx, 0, -0.95, STONE); f.box(0.03, 0.3, 0.26, 0.955, 0, -0.83, STONE); for (const x of [0.38, 0.95]) f.box(0.03, 0.34, 0.03, x, 0, -0.47, OAK); f.box(0.62, 0.026, 0.03, gx, 0.33, -0.47, OAK);
  tiledRoof(p, gx, 0.012 + 0.34, gz, 0.6, 0.5, 0.16, dk(ROOF, 0.92), OAK, 0, 5, 0.02);
  f.box(0.26, 0.12, 0.17, 0.79, 0, -0.84, dk(STONE, 0.9)); f.box(0.19, 0.014, 0.11, 0.79, 0.12, -0.83, 0xff7a34, true); for (const [x, h] of [[0.74, 0.05], [0.79, 0.07], [0.83, 0.045]]) f.cone(0.02, h, 4, x, 0.13, -0.83, 0xffb15c, true); f.cyl(0.055, 0.15, 0.13, 4, 0.79, 0.21, -0.84, dk(STONE, 0.8)); f.box(0.12, 0.6, 0.11, 0.79, 0.32, -0.86, STONE); f.box(0.15, 0.03, 0.14, 0.79, 0.9, -0.86, dk(STONE, 0.82)); K.smoke(...f.w(0.79, 0.98, -0.86), 1);
  f.box(0.1, 0.05, 0.08, 0.57, 0.09, -0.84, 0x8a5a3a, false, 0.12); f.box(0.02, 0.09, 0.02, 0.57, 0, -0.84, OAK); person(f, 0.46, -0.78, PI / 2, 0x8a7a5a, { arms: 'front' });
  f.cyl(0.036, 0.04, 0.07, 7, 0.68, 0, -0.38, C.wood); f.box(0.036, 0.024, 0.03, 0.68, 0.07, -0.38, 0x3e4048); f.box(0.085, 0.022, 0.036, 0.685, 0.092, -0.38, 0x4e525a); f.box(0.03, 0.007, 0.024, 0.68, 0.114, -0.38, 0xff8040, true);
  for (const [dx, y, dz] of [[0.04, 0.15, 0.03], [-0.05, 0.17, 0.02], [0.02, 0.2, -0.01], [0.065, 0.13, -0.02], [-0.03, 0.135, 0.05]]) f.box(0.007, 0.007, 0.007, 0.68 + dx, y, -0.38 + dz, 0xffd070, 'neon', 0.7);
  mason(K, f, 0.69, -0.475, 0, 0x6a4a3a, 0.9, 0, 'none'); f.box(0.05, 0.08, 0.005, 0.69, 0.045, -0.453, 0x4a3426); f.cyl(0.036, 0.03, 0.05, 8, 0.83, 0, -0.4, C.wood); water(f, 0.83, 0.052, -0.4, 0.045, 0.045);
  for (let k = 0; k < 6; k++) { shoe(f, 0.45 + k * 0.05, 0.296, -0.45, 0x6a6e78, 0.019); } for (let k = 0; k < 3; k++) f.box(0.006, 0.09, 0.006, 0.8 + k * 0.03, 0.24, -0.452, k % 2 ? OAK : IRON);
  // le travail à ferrer : le cheval entre quatre poteaux, le maréchal accroupi qui lui tient le pied
  for (const x of [0.03, 0.33]) for (const z of [-0.4, -0.25]) f.box(0.022, 0.29, 0.022, x, 0, z, OAK); for (const z of [-0.4, -0.25]) f.shell('rl', 0.34, 0.018, 0.018, 0.18, 0.27, z, OAK); for (const x of [0.03, 0.33]) f.box(0.02, 0.02, 0.15, x, 0.276, -0.325, OAK);
  nag(f, 0.17, -0.325, 0, 1, { pose: 'shoe', blaze: true }); f.shell('rl', 0.012, 0.012, 0.16, 0.2, 0.09, -0.325, 0xc8a868); sitter(K, f, 0.0, -0.2, 2.5, 0x7a5a44, { y: 0.045, legs: 0x4a3a30, hat: 'cap', hatColor: 0x5a4636, toast: 0.4, mug: 0x6a6e78 }); f.box(0.06, 0.045, 0.05, 0.0, 0, -0.2, C.wood);
  // le paddock, le râtelier, la brouette de fumier ; l'âne du colporteur, ses paniers
  paddock(f, C.wood, 0.17, [0.045, 0.092, 0.14], -0.24, 0.84, 0.028); for (const s of [-1, 1]) f.box(0.045, 0.27, 0.045, s * 0.265, 0, 0.84, OAK); lantern(p, 0.265, 0.012 + 0.23, 0.88); lantern(p, -0.265, 0.012 + 0.23, 0.88); hayrack(f, C.wood, OAK);
  f.ball(0.07, -0.8, 0.02, 0.7, 0x6a4a34, false, 1.1, 0.8, 1); { const g = f.sub(-0.8, 0.565, 0.3); g.box(0.1, 0.045, 0.07, 0, 0.04, 0, C.wood); g.ball(0.036, 0, 0.09, 0, 0x6a4a34, false, 1.2, 0.6, 0.9); g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 8).rotateX(PI / 2), 0.065, 0.026, 0, OAK); }
  nag(f, -0.56, 0.93, PI, 2, { k: 0.95, mane: 0x4a4642 }); for (const s of [-1, 1]) f.box(0.085, 0.055, 0.032, -0.55, 0.08, 0.93 + s * 0.042, 0xb8946a); for (const [x, c] of [[-0.575, 0xd8553c], [-0.55, 0xf2c23a], [-0.525, 0x8ac86a]]) f.ball(0.015, x, 0.14, 0.972, c); person(f, -0.79, 0.93, -PI / 2, CLOTH, { arms: 'one', hat: 'brim', hatColor: 0x6a4a34, pack: 0x8a7a4a }); f.tube([-0.755, 0.2, 0.93], [-0.69, 0.17, 0.93], 0.002, 0xcdb98a, false, 3);
  dog(f, -0.36, 0.95, 0.4, 0xb8a080);
  // le chevalier qu'on hisse en selle : le destrier caparaçonné aux couleurs du village, l'écuyer, la lance et l'écu, le montoir
  {
    const g = f.sub(0.72, 0.72, 0.45); nag(g, 0, 0, 0, 3, { cloth: TEAM_A }); for (const s of [-1, 1]) { g.box(0.1, 0.075, 0.005, -0.07, 0.045, s * 0.042, TEAM_A); g.box(0.055, 0.075, 0.005, 0.055, 0.045, s * 0.042, TEAM_A); g.box(0.1, 0.012, 0.007, -0.07, 0.045, s * 0.042, TEAM_B); g.box(0.055, 0.012, 0.007, 0.055, 0.045, s * 0.042, TEAM_B); } g.add(new THREE.BoxGeometry(0.05, 0.036, 0.046), 0.158, 0.222, 0, STEEL, false, -0.45);
    rider(g, -0.01, 0, 0, 0.185, STEEL, STEEL, 0, 0x8a8f98); g.add(new THREE.ConeGeometry(0.012, 0.05, 4), -0.02, 0.33, 0, TEAM_A, false, 0.5); g.box(0.012, 0.085, 0.07, -0.01, 0.185, 0.062, TEAM_EMBLEM, false, 0, -PI / 2);
    g.tube([0.05, 0.1, -0.075], [-0.04, 0.6, -0.075], 0.005, C.wood, false, 5); g.box(0.09, 0.05, 0.004, 0.005, 0.5, -0.075, TEAM_FLAG);
    person(g, 0.05, 0.14, PI + 0.3, CLOTH, { arms: 'one', hair: 0xd8b060 }); g.box(0.09, 0.04, 0.07, -0.09, 0, 0.13, STONE); g.box(0.05, 0.04, 0.07, -0.07, 0.04, 0.13, dk(STONE, 0.9));
  }
  f.box(0.11, 0.05, 0.045, 0.55, 0, 0.93, C.wood); f.box(0.115, 0.012, 0.05, 0.55, 0.05, 0.93, IRON); f.ball(0.02, 0.53, 0.075, 0.93, STEEL, false, 1, 0.8, 1); f.box(0.05, 0.008, 0.012, 0.575, 0.064, 0.93, STEEL, false, 0, 0.3);
  f.box(0.07, 0.03, 0.05, -0.55, 0.15, 0.84, 0x7a4a2e); f.box(0.075, 0.03, 0.045, 0.45, 0.15, 0.84, 0x5e3a24); for (const x of [-0.55, 0.45]) for (const s of [-1, 1]) f.box(0.006, 0.05, 0.006, x, 0.1, 0.84 + s * 0.028, IRON);
  tufts(f, [[-0.95, 0.1], [-0.95, 0.5], [0.95, 0.0], [0.95, 0.4], [0.3, -0.96], [0.29, -0.6], [-0.4, 0.8], [0.95, 0.92]], 0x6f9450);
  // seconde passe : les pavés, les fenêtres du grenier, l'auge de tronc où boit la jument, le brasero, la vigne au mur, le gamin sur la lisse
  ground(f, 0.66, -0.7, 0.3, 0.25, 0x8a745a, 24, 0.0008, 14); paving(f, -0.95, 0.0, -0.5, -0.24, 11, 3, 0xb0a490, 25); for (const x of [-0.42, 0.42]) { f.plate(0.075, 0.09, 0.006, cx + x * 1.0, 0.335, zu + 0.002, 0xffc870, true); f.plate(0.006, 0.09, 0.009, cx + x, 0.335, zu + 0.003, OAK); f.plate(0.075, 0.006, 0.009, cx + x, 0.378, zu + 0.003, OAK); f.box(0.09, 0.02, 0.026, cx + x, 0.313, zu + 0.014, OAK); flowers(f, cx + x, 0.34, zu + 0.016, 3, 0.07, 26 + Math.round(x * 5)); }
  nag(f, -0.67, -0.35, PI, 4, { pose: 'graze' }); f.box(0.09, 0.075, 0.24, -0.92, 0, -0.35, OAK); water(f, -0.92, 0.077, -0.35, 0.06, 0.2); brazier(p, 0.33, -0.19 - 0.27 + 0.02);
  for (let k = 0; k < 7; k++) f.ball(0.035 + H(k, 27) * 0.018, 0.225, 0.05 + k * 0.055, -0.62 + (H(k, 28) - 0.5) * 0.14, dk(LEAF, 0.8 + H(k, 29) * 0.3), false, 0.5, 1, 1);
  sitter(K, f, 0.92, 0.25, -PI / 2, CLOTH, { y: 0.175, legs: 0x5a4a3a }); f.ball(0.014, 0.87, 0.235, 0.25, 0xd8463a); for (const [x, z] of [[-0.5, 0.0], [-0.42, 0.06], [0.05, 0.62]]) { f.ball(0.014, x + 0.02, 0.016, z, 0x8a7a68, false, 1.4, 0.8, 0.9); f.ball(0.008, x + 0.036, 0.03, z, 0x5a4a40); }
  const zb = bz - D / 2; for (const x of [-0.4, 0.0, 0.4]) backWin(f, cx + x, 0.34, zb - 0.036, 0.07, 0.08, OAK, 0xffc870); for (let k = 0; k < 8; k++) backPlate(f, 0.016, 0.2, cx - W / 2 + 0.003 + k * (W / 7 - 0.001), 0.28, zb - 0.036, OAK); for (const y of [0.28, 0.462]) backPlate(f, W + 0.03, 0.018, cx, y, zb - 0.036, OAK); backPlate(f, 0.13, 0.2, cx - 0.2, 0, zb, C.door);
  for (let k = 0; k < 6; k++) f.add(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6).rotateX(PI / 2), 0.3 + (k % 3) * 0.004 - (k > 2 ? 0.0 : 0.0), 0.022 + k * 0.037, -0.86, dk(C.wood, 0.75 + H(k, 30) * 0.35));
  if (K.far) far2(K.far(), ROOF, CLOTH, STONE, PLASTER);
}
function far2(q: Parts, ROOF: number, CLOTH: number, STONE: number, PLASTER: number) {
  const f = new Lean(q), cx = -0.36, bz = -0.73, OAK = C.darkwood; ground(f, 0, 0.3, 0.93, 0.62, 0xb89872, 21, 0, 18); ground(f, 0.05, -0.38, 0.93, 0.2, 0xa88a66, 22, 0.0015, 12);
  f.box(1.18, 0.28, 0.4, cx, 0, bz, STONE); f.box(1.2, 0.2, 0.48, cx, 0.28, bz, PLASTER); f.gable(1.29, 0.34, 0.55, cx, 0.47, bz, ROOF); for (const y of [0.28, 0.462]) f.plate(1.21, 0.02, 0.006, cx, y, -0.508, OAK); for (let k = 0; k < 8; k++) f.plate(0.018, 0.2, 0.006, cx - 0.587 + k * 0.1676, 0.28, -0.508, OAK);
  for (const [x, c] of [[-0.46, 3], [0.2, 0], [0.46, 2]]) { f.plate(0.18, 0.22, 0.006, cx + x, 0.02, -0.548, OAK); f.box(0.05, 0.09, 0.1, cx + x, 0.13, -0.51, COATS[c]); } f.plate(0.17, 0.22, 0.006, cx - 0.2, 0.02, -0.548, 0xffc870, true);
  f.box(0.13, 0.1, 0.13, cx - 0.3, 0.76, bz, C.wood); f.cone(0.12, 0.11, 4, cx - 0.3, 0.86, bz, dk(ROOF, 0.85)); f.box(0.08, 0.05, 0.012, cx - 0.3, 1.05, bz, 0x2e2a28); f.box(0.008, 0.1, 0.008, cx - 0.3, 0.95, bz, 0x2e2a28);
  f.box(0.24, 0.34, 0.3, cx + 0.02, 0.3, -0.625, PLASTER); f.plate(0.15, 0.19, 0.006, cx + 0.02, 0.36, -0.474, 0xffc870, true); f.sub(cx + 0.02, -0.645, PI / 2).gable(0.4, 0.14, 0.32, 0, 0.62, 0, ROOF); f.box(0.1, 0.06, 0.07, cx + 0.02, 0.32, -0.295, HAY);
  f.box(0.62, 0.3, 0.03, 0.66, 0, -0.95, STONE); f.gable(0.64, 0.17, 0.56, 0.66, 0.34, -0.71, dk(ROOF, 0.92)); for (const x of [0.38, 0.95]) f.box(0.03, 0.34, 0.03, x, 0, -0.47, OAK); f.box(0.26, 0.13, 0.17, 0.79, 0, -0.84, dk(STONE, 0.9)); f.box(0.19, 0.05, 0.11, 0.79, 0.125, -0.8, 0xff8a44, true); f.box(0.13, 0.62, 0.12, 0.79, 0.31, -0.86, STONE); f.box(0.09, 0.115, 0.05, 0.68, 0, -0.38, 0x4e525a);
  for (const x of [0.03, 0.33]) for (const z of [-0.4, -0.25]) f.box(0.022, 0.29, 0.022, x, 0, z, OAK); f.box(0.32, 0.02, 0.17, 0.18, 0.27, -0.325, OAK); farNag(f, 0.17, -0.325, 0, 1); farRails(f, C.wood, 0.08, -0.24); f.box(0.09, 0.2, 0.34, -0.8, 0, 0.29, HAY);
  farNag(f, 0.72, 0.72, 0.45, 3); f.sub(0.72, 0.72, 0.45).box(0.23, 0.1, 0.09, -0.01, 0.06, 0, TEAM_A); blob(f, 0.72, 0.72, 0.2, STEEL); f.box(0.008, 0.55, 0.008, 0.68, 0.05, 0.66, C.wood); f.box(0.09, 0.05, 0.004, 0.73, 0.52, 0.66, TEAM_FLAG);
  f.box(0.2, 0.12, 0.13, -0.56, 0, 0.93, 0x9a8e80); for (const [x, z, c] of [[-0.79, 0.93, CLOTH], [0.69, -0.475, 0x6a4a3a], [cx - 0.11, -0.27, 0x5a6a48], [0.0, -0.2, 0x7a5a44], [0.83, 0.83, CLOTH]]) blob(f, x, z, 0.06, c); blob(f, cx - 0.03, -0.44, 0.4, 0x7a5a3a);
}

/** Baie en plein cintre, allumée la nuit : vitre, petits bois, arc de pierre */
function arch(f: Lean, x: number, y: number, z: number, w: number, h: number, frame: number, lit: number, bars = 1) {
  f.plate(w, h, 0.004, x, y, z, lit, true); f.add(new THREE.CircleGeometry(w / 2, 7, 0, PI), x, y + h, z + 0.002, lit, true); f.add(new THREE.RingGeometry(w / 2, w / 2 + 0.014, 7, 1, 0, PI), x, y + h, z + 0.004, frame);
  for (let k = 1; k <= bars; k++) f.plate(0.005, h + w * 0.42, 0.007, x - w / 2 + (k * w) / (bars + 1), y, z, frame); f.plate(w, 0.005, 0.007, x, y + h - 0.003, z, frame); f.plate(w + 0.028, 0.012, 0.014, x, y - 0.012, z, frame);
}
/** Bec de gaz ou réverbère */
function gasLamp(f: Lean, x: number, z: number, c = IRON, h = 0.36) { f.cyl(0.007, 0.012, h, 5, x, 0, z, c); f.box(0.04, 0.05, 0.04, x, h, z, LIT, true); f.cone(0.034, 0.03, 4, x, h + 0.05, z, c); }

/** Âge industriel : le haras */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BRICK = [0xb4685c, 0xa85c48, 0xc08a6a][v], DOOR = [0x2f5a48, 0x2f4a7a, 0x7a2f34][v], STONE = 0xe8dfcc, SLATE = C.slate;
  ground(f, 0, 0.3, 0.93, 0.62, 0xd4bc94, 31); ground(f, 0, -0.38, 0.94, 0.2, 0xc8c0b0, 32, 0.0015); hoofs(f, 0xd4bc94, 33);
  // la longue aile des boxes : brique à chaînes de pierre, toit d'ardoise, portes vertes sous leurs impostes allumées
  const cx = -0.4, bz = -0.77, W = 1.14, D = 0.36, zf = bz + D / 2;
  f.box(W, 0.36, D, cx, 0, bz, BRICK); f.box(W + 0.02, 0.045, D + 0.02, cx, 0, bz, STONE); f.box(W + 0.03, 0.026, D + 0.03, cx, 0.35, bz, STONE); tiledRoof(p, cx, 0.012 + 0.375, bz, W + 0.03, D + 0.04, 0.17, SLATE, BRICK, 0, 5);
  for (let k = 0; k < 18; k++) f.plate(0.045, 0.014, 0.003, cx - W / 2 + 0.05 + H(k, 41) * (W - 0.1), 0.06 + Math.floor(H(k, 42) * 11) * 0.024, zf + 0.001, dk(BRICK, 0.84 + H(k, 43) * 0.22));
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) f.plate(k % 2 ? 0.03 : 0.045, 0.045, 0.006, cx + s * (W / 2 - 0.018), 0.05 + k * 0.05, zf + 0.001, STONE);
  [-0.46, -0.27, 0.27, 0.46].forEach((x, i) => { stall(f, cx + x, zf, 0.13, 0.19, DOOR, WHITE, [0, 5, undefined, 1][i], i === 2); f.add(new THREE.CircleGeometry(0.066, 7, 0, PI), cx + x, 0.235, zf + 0.008, LIT, true); f.add(new THREE.RingGeometry(0.066, 0.084, 7, 1, 0, PI), cx + x, 0.235, zf + 0.009, STONE); f.plate(0.05, 0.018, 0.004, cx + x, 0.328, zf + 0.002, C.gold); });
  for (const x of [-0.36, 0.36]) { f.box(0.09, 0.08, 0.12, cx + x, 0.42, zf - 0.06, STONE); f.plate(0.05, 0.05, 0.004, cx + x, 0.435, zf + 0.001, LIT, true); f.sub(cx + x, zf - 0.06, PI / 2).gable(0.15, 0.045, 0.12, 0, 0.5, 0, SLATE); }
  // le pavillon : la porte cochère, le fronton à la tête de cheval, le clocheton à l'horloge et sa girouette
  f.box(0.3, 0.5, 0.42, cx, 0, bz + 0.03, dk(BRICK, 1.07)); const zp = bz + 0.24; for (const s of [-1, 1]) for (let k = 0; k < 9; k++) f.plate(k % 2 ? 0.028 : 0.042, 0.052, 0.007, cx + s * 0.13, k * 0.054, zp, STONE);
  f.plate(0.16, 0.24, 0.008, cx, 0, zp, DOOR); f.add(new THREE.CircleGeometry(0.08, 9, 0, PI), cx, 0.24, zp + 0.005, LIT, true); f.add(new THREE.RingGeometry(0.08, 0.1, 9, 1, 0, PI), cx, 0.24, zp + 0.007, STONE); f.plate(0.005, 0.24, 0.011, cx, 0, zp, dk(DOOR, 0.6)); for (const s of [-1, 1]) for (const a of [-1, 1]) f.add(new THREE.PlaneGeometry(0.1, 0.009), cx + s * 0.04, 0.07, zp + 0.01, WHITE, false, a * 0.95);
  f.box(0.33, 0.026, 0.46, cx, 0.49, bz + 0.03, STONE); { const g = f.sub(cx, bz + 0.03, PI / 2); g.gable(0.47, 0.13, 0.35, 0, 0.516, 0, STONE); g.gable(0.46, 0.135, 0.36, -0.015, 0.522, 0, SLATE); }
  f.ball(0.026, cx - 0.004, 0.578, zp + 0.006, C.gold, false, 1, 1.25, 0.5); f.box(0.024, 0.05, 0.014, cx - 0.018, 0.536, zp + 0.004, C.gold, false, 0.35); f.box(0.045, 0.02, 0.014, cx + 0.016, 0.566, zp + 0.006, C.gold, false, -0.5);
  f.box(0.13, 0.17, 0.13, cx, 0.6, bz, WHITE); for (const [dx, dz, ry] of [[0, 0.067, 0], [0.067, 0, PI / 2], [-0.067, 0, -PI / 2]]) { f.add(new THREE.CircleGeometry(0.042, 10), cx + dx, 0.695, bz + dz, 0xfff4d8, true, 0, 0, ry); } f.box(0.005, 0.03, 0.003, cx, 0.695, bz + 0.069, 0x2a2a30); f.box(0.022, 0.005, 0.003, cx + 0.009, 0.693, bz + 0.069, 0x2a2a30); f.box(0.155, 0.018, 0.155, cx, 0.77, bz, STONE); f.cone(0.115, 0.15, 4, cx, 0.788, bz, SLATE); vane(f, cx, 0.92, bz, C.gold);
  // la rotonde du manège : huit pans de brique, grandes baies allumées, toit conique et lanterne de verre
  const rx = 0.58, rz = -0.6, R = 0.35, face = (k: number): [Lean, number] => { const a = (k * PI) / 4; return [f.sub(rx + Math.sin(a) * R * 0.924, rz + Math.cos(a) * R * 0.924, a), a]; };
  f.p.add(new THREE.CylinderGeometry(R, R, 0.4, 8, 1, true).rotateY(PI / 8).translate(0, 0.2, 0), rx, 0.012, rz, BRICK); f.p.add(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.045, 8, 1, true).rotateY(PI / 8).translate(0, 0.022, 0), rx, 0.012, rz, STONE); f.p.add(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.03, 8, 1, true).rotateY(PI / 8).translate(0, 0.395, 0), rx, 0.012, rz, STONE);
  for (let k = 0; k < 8; k++) { const [g] = face(k); if (k === 7) { g.plate(0.13, 0.23, 0.008, 0, 0, 0, 0x2c241e); g.add(new THREE.CircleGeometry(0.065, 7, 0, PI), 0, 0.23, 0.005, LIT, true); g.add(new THREE.RingGeometry(0.065, 0.085, 7, 1, 0, PI), 0, 0.23, 0.006, STONE); for (const s of [-1, 1]) g.box(0.07, 0.22, 0.008, s * 0.1, 0, 0.012, DOOR, false, 0, -s * 0.35); } else arch(g, 0, 0.1, 0.001, 0.13, 0.14, STONE, k % 2 ? LIT : 0xffd890, 2); const h = f.sub(rx + Math.sin(((k + 0.5) * PI) / 4) * R, rz + Math.cos(((k + 0.5) * PI) / 4) * R, ((k + 0.5) * PI) / 4); h.plate(0.04, 0.39, 0.02, 0, 0, -0.006, STONE); }
  for (const [r0, r1, y0, h, c] of [[0.4, 0.24, 0.41, 0.13, SLATE], [0.24, 0.11, 0.54, 0.09, dk(SLATE, 0.92)]]) f.p.add(new THREE.CylinderGeometry(r1, r0, h, 8, 1, true).rotateY(PI / 8).translate(0, h / 2, 0), rx, 0.012 + y0, rz, c);
  f.p.add(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 8, 1, true).rotateY(PI / 8).translate(0, 0.05, 0), rx, 0.012 + 0.63, rz, LIT, 0, true); for (let k = 0; k < 8; k++) f.box(0.012, 0.1, 0.012, rx + Math.sin((k * PI) / 4 + PI / 8) * 0.096, 0.63, rz + Math.cos((k * PI) / 4 + PI / 8) * 0.096, WHITE); f.p.add(new THREE.ConeGeometry(0.125, 0.11, 8).rotateY(PI / 8).translate(0, 0.055, 0), rx, 0.012 + 0.73, rz, SLATE); f.cyl(0.004, 0.004, 0.17, 4, rx, 0.83, rz, IRON); f.box(0.085, 0.052, 0.004, rx + 0.044, 0.945, rz, TEAM_FLAG);
  // la calèche attelée devant le pavillon : le cocher en haut-de-forme, la dame et son ombrelle, le lanternier
  {
    const g = f.sub(-0.62, -0.325, 0); for (const [x, r] of [[-0.13, 0.055], [0.03, 0.042]]) for (const s of [-1, 1]) wheel(g, x, r + 0.004, s * 0.06, r, 0x2a2a2e, 3);
    g.box(0.17, 0.05, 0.085, -0.07, 0.065, 0, DOOR); g.box(0.175, 0.008, 0.09, -0.07, 0.115, 0, C.gold); g.box(0.045, 0.05, 0.08, -0.145, 0.115, 0, 0x3a2a2a); g.box(0.05, 0.03, 0.08, 0.035, 0.105, 0, 0x3a2a2a); g.add(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 8, 1, false, PI * 0.95, PI * 0.55).rotateX(PI / 2), -0.12, 0.18, 0, 0x2a2a2e);
    sitter(K, g, 0.035, 0, PI / 2, 0x2a2a30, { y: 0.135, table: true, hat: 'top', hatColor: 0x1e1e22 }); sitter(K, g, -0.1, 0, PI / 2, 0xc87a9a, { y: 0.1, legs: 0xa85a7a, hat: 'brim', hatColor: 0xf0e0c8 }); nag(g, 0.24, 0, 0, 5, { k: 1.25 }); for (const s of [-1, 1]) { g.tube([0.06, 0.085, s * 0.045], [0.3, 0.12, s * 0.043], 0.004, C.darkwood, false, 4); g.box(0.018, 0.026, 0.018, 0.06, 0.13, s * 0.052, LIT, true); } g.box(0.013, 0.09, 0.076, 0.295, 0.09, 0, 0x3a2a22);
  }
  // le portrait du vainqueur : le jockey en selle, la cocarde, le photographe sous son drap noir et son éclair au magnésium
  {
    const g = f.sub(0.7, 0.67, 0.12); nag(g, 0, 0, 0, 1, { blaze: true, cloth: 0xf2f0ea }); rider(g, -0.01, 0, 0, 0.18, TEAM_A, TEAM_B); g.cyl(0.017, 0.017, 0.008, 8, 0.1, 0.16, 0.04, C.gold); g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 8).rotateX(PI / 2), 0.07, 0.15, 0.036, 0xd84a3e); for (const s of [-1, 1]) g.box(0.01, 0.04, 0.004, 0.07 + s * 0.009, 0.105, 0.038, 0xd84a3e, false, s * 0.2);
    person(f, 0.92, 0.74, -0.3, 0x5a4a3a, { arms: 'one', hat: 'top', hatColor: 0x2a2a2e }); const h = f.sub(0.72, 0.93, PI); for (const a of [0, 2.1, 4.2]) h.tube([Math.sin(a) * 0.045, 0, 0.03 + Math.cos(a) * 0.045], [0, 0.11, 0.03], 0.004, C.wood, false, 3); h.box(0.055, 0.05, 0.045, 0, 0.11, 0.03, 0x7a4a2e); h.add(new THREE.CylinderGeometry(0.015, 0.018, 0.024, 7).rotateX(PI / 2), 0, 0.136, 0.06, C.gold); person(h, 0, -0.045, 0, 0x4a4a52, { arms: 'one' }); h.box(0.065, 0.075, 0.08, 0, 0.125, -0.02, 0x1e1e22); h.box(0.05, 0.007, 0.02, 0.037, 0.21, 0, IRON); h.ball(0.02, 0.037, 0.235, 0, 0xfff6d8, 'neon');
  }
  // les acheteurs à la lisse, la jumelle, le bookmaker et son ardoise ; le poulain couché, la pompe et son auge de fonte
  paddock(f, WHITE, 0.17, [0.045, 0.092, 0.14], -0.24); for (const s of [-1, 1]) { f.box(0.05, 0.22, 0.05, s * 0.265, 0, 0.84, STONE); f.ball(0.03, s * 0.265, 0.245, 0.84, STONE); }
  person(f, -0.8, 0.93, PI, 0x2a2a30, { arms: 'front', hat: 'top', hatColor: 0x1e1e22 }); person(f, -0.69, 0.94, PI - 0.4, 0x7a8ac8, { legs: 0x6a7ab8, arms: 'one', hat: 'brim', hatColor: 0xf0e0c8 }); f.cyl(0.003, 0.003, 0.1, 4, -0.655, 0.2, 0.94, C.darkwood); f.cone(0.075, 0.034, 8, -0.655, 0.29, 0.94, 0xf2d8e0);
  person(f, -0.42, 0.94, 0.3, 0x8a6a3a, { arms: 'up', hat: 'cap', hatColor: 0x4a3a2a }); f.box(0.1, 0.12, 0.01, -0.53, 0.05, 0.92, 0x2a3430); f.box(0.11, 0.17, 0.006, -0.53, 0, 0.912, C.wood); for (let k = 0; k < 4; k++) f.plate(0.06 - (k % 2) * 0.02, 0.006, 0.003, -0.535, 0.07 + k * 0.024, 0.926, WHITE);
  { const g = f.sub(-0.79, 0.2, -PI / 2 - 0.2, 0.75); g.box(0.14, 0.05, 0.06, 0, 0, 0, COATS[1]); g.add(new THREE.BoxGeometry(0.04, 0.09, 0.034), 0.075, 0.075, 0, COATS[1], false, -0.4); g.box(0.065, 0.03, 0.03, 0.11, 0.1, 0, COATS[1], false, -0.3); g.box(0.012, 0.08, 0.012, 0.055, 0.045, 0, MANES[1], false, -0.4); for (const s of [-1, 1]) g.box(0.07, 0.016, 0.016, 0.03, 0, s * 0.045, dk(COATS[1], 0.85)); } f.shell('b', 0.15, 0.01, 0.22, -0.8, 0, 0.2, STRAW);
  f.box(0.09, 0.07, 0.17, -0.81, 0, 0.42, IRON); water(f, -0.81, 0.072, 0.42, 0.07, 0.15); f.cyl(0.013, 0.016, 0.17, 6, -0.85, 0, 0.53, DOOR); f.tube([-0.85, 0.15, 0.53], [-0.82, 0.15, 0.48], 0.007, DOOR, false, 4); f.tube([-0.85, 0.17, 0.53], [-0.79, 0.21, 0.58], 0.005, IRON, false, 4);
  // le palefrenier qui mène un cheval à la rotonde, les becs de gaz, les buis taillés
  nag(f, 0.24, -0.27, 0.5, 3, { pose: 'trot', k: 1.25 }); person(f, 0.45, -0.2, 2.6, WHITE, { arms: 'one', legs: 0x3a3a40, hat: 'cap', hatColor: DOOR });
  gasLamp(f, 0.96, -0.2); gasLamp(f, -0.95, -0.42); for (const x of [cx - 0.19, cx + 0.19]) { f.box(0.06, 0.05, 0.06, x, 0, zf + 0.06, STONE); f.cone(0.036, 0.13, 6, x, 0.05, zf + 0.06, 0x5a8a4a); }
  tufts(f, [[-0.95, 0.0], [-0.95, 0.65], [0.95, 0.1], [0.95, 0.45], [0.2, -0.96], [0.97, -0.95], [0.4, 0.8]]);
  // seconde passe : la cour pavée, le dalmatien de la calèche, le balayeur, les guirlandes de fanions, les massifs, le banc du lecteur, l'arrière
  paving(f, -0.93, 0.2, -0.56, -0.25, 13, 3, 0xb8b0a2, 34); dog(f, -0.17, -0.42, 0.4, WHITE); for (const [x, y, z] of [[-0.18, 0.026, -0.41], [-0.15, 0.026, -0.43]]) f.box(0.012, 0.006, 0.012, x, y, z, 0x1e1e22);
  person(f, 0.02, -0.47, 0.6, 0x7a6a52, { arms: 'front', hat: 'cap', hatColor: 0x4a4038 }); f.tube([0.06, 0.17, -0.44], [0.09, 0.02, -0.37], 0.004, C.wood, false, 4); f.cone(0.024, 0.045, 5, 0.094, 0, -0.363, STRAW);
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8; f.add(new THREE.ConeGeometry(0.022, 0.045, 3, 1, true).rotateX(PI), s * (0.27 + t * 0.62), 0.13 - Math.sin(t * PI) * 0.03, 0.862, [0xd84a3e, WHITE, 0x3a6ab8, C.gold][k % 4]); }
  for (const k of [0, 1, 2]) { const [g] = face(k); g.box(0.2, 0.024, 0.05, 0, 0, 0.034, 0x7a5a40); flowers(g, 0, 0.038, 0.034, 5, 0.19, 35 + k); }
  f.box(0.15, 0.012, 0.05, 0.95, 0.05, 0.3, C.wood, false, 0, PI / 2); f.box(0.012, 0.06, 0.15, 0.978, 0.062, 0.3, C.wood); for (const s of [-1, 1]) f.box(0.04, 0.05, 0.01, 0.95, 0, 0.3 + s * 0.06, IRON); sitter(K, f, 0.955, 0.3, -PI / 2, 0x4a5a7a, { y: 0.062, table: true, hat: 'cap', hatColor: 0x3a3a3a }); f.add(new THREE.BoxGeometry(0.004, 0.045, 0.075), 0.886, 0.145, 0.3, WHITE, false, 0.4);
  const zb = bz - D / 2; for (const x of [-0.44, -0.24, 0.24, 0.44]) backWin(f, cx + x, 0.14, zb, 0.08, 0.13, STONE); backPlate(f, 0.13, 0.22, cx, 0, zb, DOOR); for (const s of [-1, 1]) backPlate(f, 0.045, 0.3, cx + s * (W / 2 - 0.02), 0.045, zb, STONE); for (const [x, y, c] of [[-0.86, 0, 0x7a4a2e], [-0.76, 0, 0x5e3a24], [-0.81, 0.06, 0x8a6a48]]) { f.box(0.09, 0.055, 0.06, x, y, 0.62, c); f.box(0.092, 0.008, 0.062, x, y + 0.035, 0.62, C.gold); }
  if (K.far) far3(K.far(), BRICK, DOOR, STONE);
}
function far3(q: Parts, BRICK: number, DOOR: number, STONE: number) {
  const f = new Lean(q), cx = -0.4, bz = -0.77, rx = 0.58, rz = -0.6, S = C.slate; ground(f, 0, 0.3, 0.93, 0.62, 0xd4bc94, 31, 0, 18); ground(f, 0, -0.38, 0.94, 0.2, 0xc8c0b0, 32, 0.0015, 12);
  f.box(1.14, 0.36, 0.36, cx, 0, bz, BRICK); f.box(1.17, 0.026, 0.39, cx, 0.35, bz, STONE); f.gable(1.22, 0.18, 0.45, cx, 0.376, bz, S); for (const [x, c] of [[-0.46, 0], [-0.27, 5], [0.27, -1], [0.46, 1]]) { f.plate(0.15, 0.2, 0.006, cx + x, 0.02, bz + 0.182, DOOR); f.plate(0.12, 0.06, 0.006, cx + x, 0.235, bz + 0.182, LIT, true); if (c >= 0) f.box(0.05, 0.08, 0.09, cx + x, 0.13, bz + 0.22, COATS[c]); }
  f.box(0.3, 0.5, 0.42, cx, 0, bz + 0.03, dk(BRICK, 1.07)); f.plate(0.17, 0.24, 0.006, cx, 0, bz + 0.241, DOOR); f.plate(0.13, 0.07, 0.006, cx, 0.245, bz + 0.241, LIT, true); f.box(0.33, 0.026, 0.46, cx, 0.49, bz + 0.03, STONE); f.sub(cx, bz + 0.03, PI / 2).gable(0.47, 0.14, 0.36, 0, 0.516, 0, S); f.box(0.13, 0.17, 0.13, cx, 0.6, bz, WHITE); f.plate(0.075, 0.075, 0.004, cx, 0.658, bz + 0.066, 0xfff4d8, true); f.cone(0.115, 0.15, 4, cx, 0.78, bz, S); f.box(0.09, 0.05, 0.01, cx, 1.03, bz, C.gold); f.box(0.008, 0.12, 0.008, cx, 0.92, bz, IRON);
  const oct = (r1: number, r0: number, h: number, y: number, c: number, glow = false) => f.p.add(new THREE.CylinderGeometry(r1, r0, h, 8, 1, true).rotateY(PI / 8).translate(0, h / 2, 0), rx, 0.012 + y, rz, c, 0, glow);
  oct(0.35, 0.35, 0.4, 0, BRICK); oct(0.37, 0.37, 0.03, 0.38, STONE); oct(0.11, 0.4, 0.22, 0.41, S); oct(0.095, 0.095, 0.1, 0.63, LIT, true); oct(0.0, 0.125, 0.11, 0.73, S); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; f.sub(rx + Math.sin(a) * 0.324, rz + Math.cos(a) * 0.324, a).plate(0.13, 0.2, 0.005, 0, 0.1, 0, k === 7 ? 0x2c241e : LIT, k !== 7); } f.box(0.006, 0.17, 0.006, rx, 0.83, rz, IRON); f.box(0.085, 0.052, 0.004, rx + 0.044, 0.945, rz, TEAM_FLAG);
  farRails(f, WHITE, 0.08, -0.24); f.box(0.2, 0.12, 0.13, -0.68, 0.02, -0.325, DOOR); blob(f, -0.59, -0.325, 0.12, 0x2a2a30); blob(f, -0.72, -0.325, 0.12, 0xc87a9a); farNag(f, -0.38, -0.325, 0, 5); farNag(f, 0.24, -0.27, 0.5, 3); farNag(f, 0.7, 0.67, 0.12, 1); blob(f, 0.69, 0.67, 0.18, TEAM_A);
  for (const [x, z, c] of [[-0.8, 0.93, 0x2a2a30], [-0.69, 0.94, 0x7a8ac8], [-0.42, 0.94, 0x8a6a3a], [0.92, 0.74, 0x5a4a3a], [0.72, 0.95, 0x1e1e22], [0.45, -0.2, WHITE]]) blob(f, x, z, 0.06, c); f.box(0.1, 0.07, 0.4, -0.81, 0, 0.3, 0x8a7a60); for (const [x, z] of [[0.96, -0.2], [-0.95, -0.42]]) { f.box(0.014, 0.36, 0.014, x, 0, z, IRON); f.box(0.045, 0.05, 0.045, x, 0.36, z, LIT, true); }
}

/** Cheval et cavalier au-dessus de l'obstacle, tournés vers +x local, le ventre à la hauteur `y` */
function leap(g: Lean, x: number, y: number, z: number, c: number, body: number, hat: number, cloth: number) {
  tilted(g, x, y, z, 0, 0.2, (h) => { nag(h, 0, 0, 0, c, { pose: 'jump', blaze: true, saddle: 0x4a2e1e, cloth }); rider(h, -0.02, 0, 0, 0.19, body, hat, 0.6); });
}
/** Obstacle : deux chandeliers et leurs barres rayées, en travers de x local */
function fence(f: Lean, x: number, z: number, h: number, w: number, a: number, wing: number, bars = 3) {
  for (const s of [-1, 1]) { f.box(0.05, h + 0.06, 0.014, x, 0, z + s * (w / 2 + 0.012), wing); f.shell('b', 0.056, 0.012, 0.02, x, h + 0.06, z + s * (w / 2 + 0.012), WHITE); }
  for (let j = 0; j < bars; j++) for (let k = 0; k < 5; k++) f.shell('fd', 0.013, 0.013, w / 5, x, h - 0.012 - j * (h / bars), z - w / 2 + ((k + 0.5) * w) / 5, k % 2 ? WHITE : a);
}

/** Époque moderne : le centre équestre */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), A = [0xd84a3e, 0x3f7ac8, 0x3f9a68][v], WOOD = [0xc89a68, 0xb88a5e, 0xd0a878][v], DARK = 0x4a5058, FIBER = 0xe6d8b4, GLASS = 0x9fd0e0;
  ground(f, 0, 0.3, 0.93, 0.62, FIBER, 41); ground(f, 0, -0.38, 0.94, 0.2, 0xb8b4ac, 42, 0.0015); hoofs(f, FIBER, 43);
  // les boxes : ossature et bardage de bois, long toit de tôle à un pan relevé vers la cour, bandeau vitré, panneaux solaires
  const cx = -0.56, bz = -0.76, W = 0.78, D = 0.4, zf = bz + D / 2, tilt = 0.27, ry = (z: number) => 0.33 + (z - bz + D / 2) * Math.tan(tilt);
  f.box(W, 0.32, D, cx, 0, bz, WOOD); f.box(W + 0.02, 0.05, D + 0.02, cx, 0, bz, 0x9a968e); f.plate(W - 0.03, 0.1, 0.006, cx, 0.3, zf - 0.004, LIT, true); for (const s of [-1, 1]) { const x = cx + (s * W) / 2, y = 0.012 + 0.3; quad(p, [x, y, bz - D / 2], [x, y, zf], [x, 0.012 + ry(zf) - 0.004, zf], [x, 0.012 + ry(bz - D / 2) - 0.004, bz - D / 2], WOOD, false, true); }
  for (let k = 0; k < 15; k++) f.plate(0.006, 0.25, 0.005, cx - W / 2 + 0.03 + k * 0.0515, 0.05, zf, dk(WOOD, 0.8)); for (let k = 0; k < 5; k++) f.plate(0.016, 0.42, 0.03, cx - W / 2 + 0.01 + k * ((W - 0.02) / 4), 0, zf, DARK);
  f.add(new THREE.BoxGeometry(W + 0.06, 0.018, D + 0.24), cx, ry(bz + 0.075), bz + 0.075, DARK, false, 0, -tilt); for (let k = 0; k < 9; k++) f.add(new THREE.BoxGeometry(0.008, 0.012, D + 0.24), cx - W / 2 + k * 0.0975, ry(bz + 0.075) + 0.012, bz + 0.075, dk(DARK, 1.25), false, 0, -tilt);
  for (let k = 0; k < 4; k++) { f.add(new THREE.BoxGeometry(0.165, 0.008, 0.2), cx - 0.285 + k * 0.19, ry(bz - 0.04) + 0.03, bz - 0.04, 0x2a3f6a, false, 0, -tilt); f.add(new THREE.PlaneGeometry(0.165, 0.004).rotateX(-PI / 2), cx - 0.285 + k * 0.19, ry(bz - 0.04) + 0.036, bz - 0.04, 0x8fa8d0, false, 0, -tilt); }
  [-0.29, -0.1, 0.1, 0.29].forEach((x, i) => { stall(f, cx + x, zf, 0.14, 0.2, A, WHITE, [1, 3, undefined, 4][i], i === 2); f.plate(0.06, 0.02, 0.004, cx + x, 0.25, zf + 0.003, WHITE); });
  // le club-house : deux étages de verre, la terrasse des parents, l'enseigne au fer à cheval de néon
  const hx = 0.03, hz = -0.72, zh = hz + 0.23;
  f.box(0.38, 0.5, 0.46, hx, 0, hz, WHITE); for (const [y, h] of [[0.03, 0.18], [0.27, 0.18]]) for (let k = 0; k < 4; k++) f.plate(0.08, h, 0.005, hx - 0.135 + k * 0.09, y, zh, k === 2 && y < 0.1 ? 0x3a4a56 : k % 2 ? LIT : GLASS, true); f.box(0.4, 0.024, 0.48, hx, 0.23, hz, DARK); f.box(0.42, 0.024, 0.5, hx, 0.5, hz, DARK);
  for (const z of [-0.85, -0.65]) f.box(0.004, 0.17, 0.13, hx + 0.191, 0.28, z, GLASS, true);
  f.box(0.42, 0.016, 0.16, hx, 0.24, zh + 0.09, WOOD); for (const s of [-1, 1]) f.box(0.014, 0.24, 0.014, hx + s * 0.195, 0, zh + 0.155, DARK); f.shell('rl', 0.42, 0.008, 0.008, hx, 0.32, zh + 0.165, STEEL); for (let k = 0; k < 5; k++) f.box(0.006, 0.075, 0.006, hx - 0.205 + k * 0.1025, 0.25, zh + 0.165, STEEL); f.box(0.4, 0.05, 0.004, hx, 0.257, zh + 0.165, GLASS);
  f.cyl(0.03, 0.03, 0.006, 8, hx - 0.05, 0.31, zh + 0.085, WHITE); f.box(0.008, 0.055, 0.008, hx - 0.05, 0.256, zh + 0.085, STEEL); sitter(K, f, hx - 0.12, zh + 0.08, 0.5, 0x3f8a9a, { y: 0.3, toast: 0.3, mug: WHITE }); sitter(K, f, hx + 0.03, zh + 0.08, -0.4, 0xc87aa8, { y: 0.3 }); person(f, hx + 0.13, zh + 0.12, 0.2, 0xf2c23a, { y: 0.256, arms: 'up', legs: 0x3a5a8a }); { const g = f.sub(hx - 0.05, zh + 0.085); g.p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4), g.x0, 0.012 + 0.41, g.z0, WHITE); for (let k = 0; k < 6; k++) f.add(new THREE.ConeGeometry(0.11, 0.045, 1, 1, true, (k * PI) / 3, PI / 3), hx - 0.05, 0.52, zh + 0.085, k % 2 ? WHITE : A); }
  { const g = f.sub(hx, hz + 0.13); g.box(0.36, 0.012, 0.012, 0, 0.53, 0, DARK); neonWord(g, 'CLUB', 0.035, 0.55, 0, 0.92, A, A); g.add(new THREE.TorusGeometry(0.036, 0.008, 3, 9, PI * 1.45).rotateZ(-PI * 0.225), -0.17, 0.592, 0, 0xffd24a, 'neon'); } f.cyl(0.005, 0.005, 0.32, 4, hx + 0.17, 0.52, hz - 0.18, STEEL); f.box(0.1, 0.06, 0.004, hx + 0.222, 0.77, hz - 0.18, TEAM_FLAG);
  // le marcheur : la piste ronde, le mât et ses bras, trois chevaux qui tournent au pas, couverture sur le dos
  const mx = 0.6, mz = -0.6, R = 0.36;
  f.cyl(R, R, 0.004, 22, mx, 0, mz, dk(FIBER, 0.94)); f.add(new THREE.RingGeometry(0.14, 0.15, 16).rotateX(-PI / 2), mx, 0.005, mz, dk(FIBER, 0.7)); f.add(new THREE.RingGeometry(0.31, 0.32, 20).rotateX(-PI / 2), mx, 0.005, mz, dk(FIBER, 0.7));
  for (let k = 0; k < 12; k++) { const a = (k * PI) / 6 + 0.26; f.box(0.014, 0.2, 0.014, mx + Math.sin(a) * R, 0, mz + Math.cos(a) * R, WHITE); } for (const y of [0.07, 0.13, 0.19]) f.wall(R + 0.004, R + 0.004, 0.012, 24, mx, y, mz, WHITE);
  f.cyl(0.05, 0.06, 0.05, 9, mx, 0, mz, DARK); f.cyl(0.018, 0.024, 0.34, 7, mx, 0.05, mz, STEEL);
  {
    const piv = f.w(mx, 0.36, mz), g = f.on(K.turn(piv, [0, 1, 0], 0.42), piv); g.cyl(0.05, 0.05, 0.03, 8, mx, 0.355, mz, A);
    for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3, h = g.sub(mx, mz, a); h.box(0.34, 0.014, 0.018, 0.17, 0.365, 0, STEEL); h.tube([0.02, 0.42, 0], [0.33, 0.376, 0], 0.003, STEEL, false, 3); h.box(0.17, 0.12, 0.006, 0.24, 0.2, 0, A); h.box(0.17, 0.02, 0.008, 0.24, 0.25, 0, WHITE); nag(h, 0.215 * Math.cos(0.95), -0.215 * Math.sin(0.95), 0.95 + PI / 2, [0, 2, 5][k], { k: 1.05, pose: 'trot', cloth: [A, 0x3a4a7a, 0x6a8a4a][k] }); }
    g.ball(0.026, mx, 0.4, mz, 0xffd24a, true);
  }
  // l'aire de douche : le cheval attaché, le jet et la flaque, la cavalière au tuyau, la potence, le seau et la brosse
  f.box(0.42, 0.006, 0.17, -0.68, 0.002, -0.335, 0xa4a8ac); f.add(new THREE.CircleGeometry(0.075, 9).rotateX(-PI / 2).scale(1.5, 1, 0.8), -0.64, 0.0095, -0.31, 0x7ab0c4); nag(f, -0.72, -0.34, 0, 3); f.box(0.014, 0.3, 0.014, -0.44, 0, -0.42, STEEL); f.box(0.012, 0.012, 0.12, -0.44, 0.29, -0.37, STEEL); f.tube([-0.5, 0.22, -0.34], [-0.44, 0.27, -0.32], 0.002, A, false, 3);
  person(f, -0.42, -0.24, -PI / 2 - 0.3, 0x3fa8c8, { arms: 'front', legs: 0x3a4a6a, hair: 0xd8b060 }); f.tube([-0.47, 0.13, -0.26], [-0.4, 0.01, -0.2], 0.005, 0x3f9a58, false, 4); f.tube([-0.4, 0.012, -0.2], [-0.42, 0.012, -0.41], 0.005, 0x3f9a58, false, 4);
  for (let k = 0; k < 6; k++) { const t = k / 6; p.water(fallWater(new THREE.BoxGeometry(0.045, 0.007, 0.007), -0.003 - t, 0.003 + 1 - t), -0.49 - t * 0.17, 0.155 + t * 0.09 - t * t * 0.06, -0.265 - t * 0.06 + (k % 2) * 0.008, 0xd8f2fa, 0.3); } p.water(splashWater(0.05, 8), -0.68, 0.217, -0.33, 0xe8f8ff); f.cyl(0.024, 0.02, 0.036, 8, -0.9, 0.006, -0.28, A); f.ball(0.02, -0.9, 0.042, -0.28, WHITE, false, 1, 0.6, 1);
  // le paddock : lisses blanches et panneaux, le râtelier rond et sa balle, les projecteurs, les haut-parleurs
  paddock(f, WHITE, 0.17, [0.06, 0.13], -0.24); for (const s of [-1, 1]) f.box(0.045, 0.2, 0.045, s * 0.262, 0, 0.84, DARK); [[-0.72, A], [-0.44, 0x3a4a7a]].forEach(([x, c]) => { f.box(0.2, 0.08, 0.006, x, 0.045, 0.855, c); f.plate(0.12, 0.018, 0.003, x, 0.075, 0.859, WHITE); });
  f.cyl(0.075, 0.075, 0.13, 9, -0.79, 0, 0.29, HAY); for (const y of [0.03, 0.09]) f.wall(0.077, 0.077, 0.008, 9, -0.79, y, 0.29, dk(HAY, 0.7)); for (let k = 0; k < 9; k++) { const a = (k * PI * 2) / 9; f.box(0.006, 0.17, 0.006, -0.79 + Math.sin(a) * 0.1, 0, 0.29 + Math.cos(a) * 0.1, STEEL); } for (const y of [0.05, 0.165]) f.wall(0.102, 0.102, 0.008, 12, -0.79, y, 0.29, STEEL);
  for (const [x, z, r] of [[-0.95, -0.24, 0.9], [0.96, -0.2, -0.9]]) { f.cyl(0.008, 0.012, 0.72, 5, x, 0, z, STEEL); const g = f.sub(x, z, r); g.box(0.12, 0.012, 0.012, 0, 0.72, 0, STEEL); for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(0.046, 0.034, 0.014), s * 0.034, 0.75, 0.012, LIT, true, 0, 0.4); }
  // le saut d'obstacle : la cavalière en vol au-dessus des barres, les bacs fleuris, le juge au chronomètre
  {
    const g = f.sub(0.72, 0.68, 0.18); fence(g, 0.02, 0, 0.13, 0.19, A, 0x3a4a7a, 3); for (const s of [-1, 1]) { g.box(0.07, 0.03, 0.04, 0.02, 0, s * 0.15, 0x5a8a4a); flowers(g, 0.02, 0.036, s * 0.15, 3, 0.06, 61 + s); }
    const draw = (q: Parts) => leap(g.on(q, [0, 0, 0]), 0.0, 0.115, 0, 0, 0x2a3a5a, 0x1e2430, WHITE); if (K.fan) K.fan(draw, g.w(0, 0.12, 0), [Math.sin(g.ry), 0, Math.cos(g.ry)], 0.13, 0.8, 0.4, 0.035); else draw(p);
    person(f, 0.52, 0.94, 2.6, WHITE, { arms: 'front', legs: 0x3a3a48, hat: 'cap', hatColor: A }); f.cyl(0.012, 0.012, 0.008, 8, 0.555, 0.128, 0.885, C.gold); f.box(0.14, 0.1, 0.01, 0.84, 0.13, 0.955, 0x1e2430); f.plate(0.1, 0.045, 0.004, 0.84, 0.155, 0.961, 0xffb84a, 'neon'); for (const s of [-1, 1]) f.box(0.01, 0.13, 0.01, 0.84 + s * 0.055, 0, 0.955, STEEL);
  }
  // le van et son 4 × 4 arrivés pour le concours, le poney qui regarde dehors, l'enfant et sa carotte
  {
    const g = f.sub(-0.6, 0.925, PI); g.box(0.2, 0.15, 0.1, -0.14, 0.03, 0, WHITE); g.box(0.204, 0.03, 0.104, -0.14, 0.07, 0, A); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 8, 1, false, -PI / 2, PI).rotateZ(PI / 2).rotateX(0).scale(1, 0.5, 1), -0.14, 0.18, 0, WHITE); g.box(0.075, 0.05, 0.004, -0.11, 0.115, -0.051, 0x2c241e); g.box(0.075, 0.05, 0.004, -0.11, 0.115, 0.051, 0x2c241e); peek(g.sub(-0.11, -0.014, PI, 0.8), 0, 0.145, 0, 4); g.box(0.07, 0.008, 0.01, 0.0, 0.035, 0, DARK);
    g.box(0.2, 0.055, 0.1, 0.13, 0.026, 0, A); g.box(0.12, 0.05, 0.09, 0.1, 0.08, 0, 0x2a3440); g.box(0.1, 0.008, 0.086, 0.1, 0.13, 0, A); for (const s of [-1, 1]) g.box(0.006, 0.016, 0.02, 0.231, 0.05, s * 0.034, LIT, true); for (const x of [-0.17, -0.11, 0.065, 0.195]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 8).rotateX(PI / 2), x, 0.026, s * 0.048, 0x1e1e22);
  }
  person(f, -0.28, 0.94, -1.9, 0xf28aa8, { arms: 'one', legs: 0x3a5a8a, hat: 'cap', hatColor: 0x2a2a30 }); f.add(new THREE.ConeGeometry(0.009, 0.05, 5), -0.27, 0.235, 0.9, 0xf28a3c, false, 1.2); f.box(0.13, 0.055, 0.06, 0.39, 0, 0.94, 0x3a4a7a); f.box(0.135, 0.006, 0.064, 0.39, 0.055, 0.94, WHITE); for (const [x, h] of [[0.35, 0.03], [0.39, 0.042], [0.43, 0.026]]) { f.cyl(0.013, 0.006, h, 6, x, 0.061, 0.94, C.gold); }
  // seconde passe : les lettres de la carrière de dressage, les fanions, le banc et ses cavalières, la brouette, les casiers, l'arrière
  ([['A', -0.9, 0.62], ['K', -0.9, 0.02], ['F', 0.9, 0.62], ['M', 0.9, 0.24]] as [string, number, number][]).forEach(([l, x, z]) => { const g = f.sub(x + (x < 0 ? 0.022 : -0.022), z, x < 0 ? PI / 2 : -PI / 2); g.box(0.075, 0.09, 0.008, 0, 0.03, 0, WHITE); neonWord(g, l, 0, 0.042, 0.006, 0.8, 0x2a2a30, 0x2a2a30, false); });
  for (let k = 0; k < 11; k++) { const t = (k + 0.5) / 11; f.add(new THREE.ConeGeometry(0.02, 0.042, 3, 1, true).rotateX(PI), 0.23 + t * 0.72, 0.52 + t * 0.16 - Math.sin(t * PI) * 0.09, -0.49 + t * 0.28, [A, WHITE, 0xffd24a, 0x3a6ab8][k % 4]); } f.tube([0.24, 0.525, -0.48], [0.58, 0.5, -0.36], 0.0015, 0x3a3a3a, false, 3); f.tube([0.58, 0.5, -0.36], [0.955, 0.7, -0.21], 0.0015, 0x3a3a3a, false, 3);
  f.box(0.05, 0.012, 0.2, 0.955, 0.06, 0.45, WOOD); for (const s of [-1, 1]) f.box(0.04, 0.06, 0.012, 0.955, 0, 0.45 + s * 0.08, DARK); sitter(K, f, 0.96, 0.4, -PI / 2, 0x7a5ac8, { y: 0.07, legs: 0xe8e2d6 }); sitter(K, f, 0.96, 0.49, -PI / 2, 0xf28a3c, { y: 0.07, legs: 0x3a4a6a, hair: 0xd8b060 });
  { const g = f.sub(-0.22, -0.28, 0.35); g.box(0.1, 0.04, 0.07, 0, 0.045, 0, 0x3f9a58); g.ball(0.042, 0, 0.09, 0, HAY, false, 1.1, 0.6, 0.8); g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 8).rotateX(PI / 2), 0.07, 0.024, 0, 0x1e1e22); for (const s of [-1, 1]) g.tube([-0.04, 0.05, s * 0.03], [-0.13, 0.085, s * 0.032], 0.004, STEEL, false, 3); person(g, -0.17, 0, PI / 2, 0x6a8a4a, { arms: 'front', legs: 0x3a4a6a, hat: 'cap', hatColor: A }); }
  const zb = bz - D / 2; for (const x of [-0.24, 0.0, 0.24]) backWin(f, cx + x, 0.18, zb, 0.12, 0.07, DARK, GLASS); backPlate(f, 0.1, 0.19, hx + 0.1, 0.02, hz - 0.23, DARK); for (const x of [-0.08, 0.08]) backWin(f, hx + x, 0.3, hz - 0.23, 0.09, 0.11, DARK, x < 0 ? LIT : GLASS); for (const [x, y] of [[-0.86, 0], [-0.75, 0], [-0.805, 0.056]]) bale(f, x, y, 0.62, 0.05); for (const x of [0.26, 0.3, 0.34]) f.box(0.028, 0.045, 0.028, x, 0, -0.55, [A, 0x3a4a7a, 0x6a8a4a][Math.round((x - 0.26) * 25)]);
  tufts(f, [[-0.96, 0.05], [-0.95, 0.6], [0.95, 0.1], [0.95, 0.62], [0.2, -0.96], [0.97, -0.95], [-0.97, -0.6]]); { const x = 0.955, z = 0.72; f.cyl(0.012, 0.018, 0.13, 5, x, 0, z, C.darkwood); f.ball(0.075, x, 0.2, z, LEAF, false, 0.9, 1.1, 0.9); }
  if (K.far) far4(K.far(), A, WOOD);
}
function far4(q: Parts, A: number, WOOD: number) {
  const f = new Lean(q), cx = -0.56, bz = -0.76, DARK = 0x4a5058, FIBER = 0xe6d8b4, GLASS = 0x9fd0e0; ground(f, 0, 0.3, 0.93, 0.62, FIBER, 41, 0, 18); ground(f, 0, -0.38, 0.94, 0.2, 0xb8b4ac, 42, 0.0015, 12);
  f.box(0.78, 0.3, 0.4, cx, 0, bz, WOOD); f.plate(0.75, 0.1, 0.006, cx, 0.3, bz + 0.196, LIT, true); f.add(new THREE.BoxGeometry(0.84, 0.02, 0.64), cx, 0.406, bz + 0.075, DARK, false, 0, -0.27); f.add(new THREE.BoxGeometry(0.74, 0.01, 0.2), cx, 0.408, bz - 0.04, 0x2a3f6a, false, 0, -0.27); for (const [x, c] of [[-0.29, 1], [-0.1, 3], [0.29, 4]]) { f.plate(0.15, 0.2, 0.006, cx + x, 0.02, bz + 0.202, A); f.box(0.05, 0.08, 0.09, cx + x, 0.12, bz + 0.24, COATS[c]); }
  f.box(0.38, 0.5, 0.46, 0.03, 0, -0.72, WHITE); for (const [y, h] of [[0.03, 0.18], [0.27, 0.18]]) { f.plate(0.17, h, 0.005, -0.06, y, -0.49, LIT, true); f.plate(0.17, h, 0.005, 0.12, y, -0.49, GLASS, true); } f.box(0.42, 0.024, 0.5, 0.03, 0.5, -0.72, DARK); f.box(0.42, 0.03, 0.16, 0.03, 0.235, -0.4, WOOD); f.box(0.36, 0.08, 0.01, 0.04, 0.55, -0.59, A, 'neon'); f.cone(0.11, 0.045, 6, -0.02, 0.5, -0.405, A); for (const [x, c] of [[-0.09, 0x3f8a9a], [0.06, 0xc87aa8], [0.16, 0xf2c23a]]) blob(f, x, -0.4, 0.28, c); f.box(0.006, 0.32, 0.006, 0.2, 0.52, -0.9, STEEL); f.box(0.1, 0.06, 0.004, 0.252, 0.77, -0.9, TEAM_FLAG);
  f.cyl(0.36, 0.36, 0.004, 12, 0.6, 0, -0.6, dk(FIBER, 0.94)); f.wall(0.364, 0.364, 0.02, 12, 0.6, 0.18, -0.6, WHITE); f.wall(0.364, 0.364, 0.02, 12, 0.6, 0.08, -0.6, WHITE);
  farRails(f, WHITE, 0.09, -0.24); farNag(f, -0.72, -0.34, 0, 3); blob(f, -0.42, -0.24, 0.06, 0x3fa8c8); f.cyl(0.1, 0.1, 0.15, 7, -0.79, 0, 0.29, HAY); for (const [x, z] of [[-0.95, -0.24], [0.96, -0.2]]) { f.box(0.016, 0.72, 0.016, x, 0, z, STEEL); f.box(0.11, 0.035, 0.03, x, 0.73, z, LIT, true); }
  farNag(f, 0.72, 0.68, 0.18, 0, 0.08); blob(f, 0.71, 0.68, 0.26, 0x2a3a5a); for (const s of [-1, 1]) f.box(0.05, 0.19, 0.016, 0.74, 0, 0.68 + s * 0.11, 0x3a4a7a); f.box(0.013, 0.08, 0.2, 0.74, 0.05, 0.68, A); f.box(0.14, 0.1, 0.01, 0.84, 0.13, 0.955, 0x1e2430); f.plate(0.1, 0.045, 0.004, 0.84, 0.155, 0.961, 0xffb84a, 'neon');
  f.box(0.2, 0.18, 0.1, -0.46, 0.02, 0.94, WHITE); f.box(0.2, 0.07, 0.1, -0.73, 0.01, 0.94, A); f.box(0.12, 0.05, 0.09, -0.7, 0.08, 0.94, 0x2a3440); blob(f, 0.52, 0.94, 0.06, WHITE); blob(f, -0.28, 0.94, 0.06, 0xf28aa8);
}

/** Anneau de piste en l'air : dessus, joues, liserés de néon */
export function skyRing(f: Lean, x: number, y: number, z: number, r0: number, r1: number, top: number, side: number, n1: number, n2: number, seg: number) {
  f.add(new THREE.RingGeometry(r0, r1, seg).rotateX(-PI / 2), x, y, z, top); f.wall(r1, r1 - 0.03, 0.045, seg, x, y - 0.045, z, side); f.add(new THREE.RingGeometry(r0, r1 - 0.03, seg).rotateX(PI / 2), x, y - 0.045, z, dk(side, 0.8));
  { const g = new THREE.CylinderGeometry(r0, r0, 0.045, seg, 1, true), ix = Array.from(g.index!.array); for (let k = 0; k < ix.length; k += 3) [ix[k], ix[k + 1]] = [ix[k + 1], ix[k]]; g.setIndex(ix); f.add(g, x, y - 0.0225, z, side); }
  f.wall(r1 + 0.004, r1 + 0.004, 0.011, seg, x, y - 0.008, z, n1, 'neon'); f.add(new THREE.RingGeometry(r0, r0 + 0.012, seg).rotateX(-PI / 2), x, y + 0.002, z, n2, 'neon');
}
const SKY = { x: 0, y: 0.66, z: -0.44, r0: 0.36, r1: 0.54 };

/** Âge futuriste : le centre équestre des airs */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0x5ae0f0, 0xffb84a, 0x7af0b0][v], NEON2 = [0xf05ab8, 0x7a8aff, 0xffd24a][v], PEARL = 0xeef0f2, DARK = 0x2a2e38, TURF = 0xd8d0c0, SPA = 0x4cc0d0;
  ground(f, 0, 0.3, 0.93, 0.62, TURF, 51); ground(f, 0, -0.5, 0.96, 0.42, 0xc8ccd4, 52, 0.0008, 26, 4); hoofs(f, TURF, 53, 6);
  // les boxes en arc : coques de nacre au toit planté, porte de lumière, un cheval à chacune
  for (let k = 0; k < 7; k++) {
    const a = PI + (k - 3) * 0.255, g = f.sub(Math.sin(a) * 1.16, 0.33 + Math.cos(a) * 1.16, a + PI);
    g.box(0.285, 0.29, 0.24, 0, 0, 0, PEARL); g.add(new THREE.CylinderGeometry(0.13, 0.13, 0.27, 7, 1, false, -PI / 2, PI).rotateX(-PI / 2).rotateY(PI / 2).scale(1, 0.55, 1), 0, 0.29, 0, k % 2 ? 0x58a068 : 0x68b078); g.plate(0.17, 0.2, 0.004, 0, 0.02, 0.121, k % 3 === 1 ? 0xffe2b0 : 0x34506a, true);
    g.add(new THREE.RingGeometry(0.085, 0.097, 8, 1, 0, PI), 0, 0.22, 0.124, k % 2 ? NEON2 : NEON, 'neon'); g.add(new THREE.CircleGeometry(0.085, 8, 0, PI), 0, 0.22, 0.122, k % 3 === 1 ? 0xffe2b0 : 0x34506a, true); for (const s of [-1, 1]) g.plate(0.012, 0.2, 0.006, s * 0.091, 0.02, 0.121, k % 2 ? NEON2 : NEON, 'neon');
    g.plate(0.17, 0.08, 0.012, 0, 0.02, 0.122, PEARL); if (k !== 3) peek(g, 0, 0.1, 0.12, [0, 3, 1, 0, 5, 4, 2][k], (k - 3) * -0.12); if (k % 2) g.ball(0.04, 0.05, 0.38, -0.02, 0x4a9a6a, false, 1, 0.8, 1);
  }
  // la piste des airs : l'anneau sur ses trois mâts courbes, les haies de lumière, deux cavaliers au galop qui en font le tour
  const S = SKY; skyRing(f, S.x, S.y, S.z, S.r0, S.r1, TURF, PEARL, NEON, NEON2, 28);
  for (const a of [2.1, PI, 4.18]) { const s = Math.sin(a), c = Math.cos(a), m = (S.r0 + S.r1) / 2; f.tube([S.x + s * 0.3, 0, S.z + c * 0.3], [S.x + s * 0.34, 0.34, S.z + c * 0.34], 0.022, PEARL, false, 6); f.tube([S.x + s * 0.34, 0.34, S.z + c * 0.34], [S.x + s * m, S.y - 0.04, S.z + c * m], 0.018, PEARL, false, 6); }
  for (const a of [0.55, 2.65, 4.75]) { const g = f.sub(S.x + Math.sin(a) * 0.45, S.z + Math.cos(a) * 0.45, a - PI / 2); for (const y of [0.03, 0.06]) g.box(0.17, 0.008, 0.006, 0, S.y + y, 0, y > 0.05 ? NEON : NEON2, 'neon'); for (const s of [-1, 1]) g.box(0.014, 0.085, 0.014, s * 0.088, S.y, 0, PEARL); }
  {
    const piv = f.w(S.x, S.y, S.z), g = f.on(K.turn(piv, [0, 1, 0], -0.5), piv);
    for (const [a, c, body] of [[0.1, 5, NEON2], [3.35, 3, 0xf2f4f8]]) { const h = g.sub(S.x + Math.sin(a) * 0.45, S.z + Math.cos(a) * 0.45, a); nag(h, 0, 0, PI, c, { k: 1.1, y: S.y + 0.012, pose: 'trot', cloth: c === 5 ? DARK : NEON2, mane: c === 5 ? NEON2 : NEON }); rider(h, 0, 0, PI, S.y + 0.165, body, c === 5 ? PEARL : NEON2, 0.35, DARK); }
  }
  // seconde passe : le couloir de l'anneau, les empreintes de lumière du paddock, l'arrière des boxes, les bancs en apesanteur et leurs spectateurs
  for (let k = 0; k < 18; k++) { const a = (k * PI) / 9; f.add(new THREE.PlaneGeometry(0.05, 0.006).rotateX(-PI / 2), S.x + Math.sin(a) * 0.45, S.y + 0.002, S.z + Math.cos(a) * 0.45, WHITE, 'neon', 0, 0, a); }
  for (let k = 0; k < 9; k++) { const t = k / 8, x = -0.02 + Math.sin(t * 5) * 0.34, z = 0.78 - t * 0.86; f.add(new THREE.RingGeometry(0.011, 0.018, 5, 1, -PI * 0.2, PI * 1.4).rotateX(-PI / 2), x + (k % 2 ? 0.022 : -0.022), 0.004, z, k % 2 ? NEON2 : NEON, 'neon', 0, 0, Math.cos(t * 5) * 0.8); }
  for (let k = 0; k < 7; k++) { const a = PI + (k - 3) * 0.255, g = f.sub(Math.sin(a) * 1.16, 0.33 + Math.cos(a) * 1.16, a + PI); backPlate(g, 0.26, 0.01, 0, 0.255, -0.12, k % 2 ? NEON2 : NEON, true); backPlate(g, 0.13, 0.1, 0, 0.11, -0.12, k % 3 ? 0x9dc4dc : 0xffe2b0, true); if (k % 6 === 0) { const s = k ? 1 : -1; g.box(0.006, 0.12, 0.14, -s * 0.1435, 0.1, 0, 0xffe2b0, true); g.box(0.006, 0.008, 0.24, -s * 0.144, 0.262, 0, NEON, 'neon'); } }
  for (const [x, z, ry, c, d] of [[0.965, 0.12, -PI / 2, 0xf2c23a, 0x7a5ad8], [-0.965, -0.02, PI / 2, 0xf08a5a, 0x3fa8a0]]) { const g = f.sub(x, z, ry); g.box(0.2, 0.014, 0.05, 0, 0.066, -0.004, PEARL); g.box(0.2, 0.005, 0.054, 0, 0.06, -0.004, NEON2, 'neon'); g.add(new THREE.PlaneGeometry(0.18, 0.02).rotateX(-PI / 2), 0, 0.003, 0, NEON2, 'neon'); sitter(K, g, -0.05, 0, 0, c, { y: 0.082, legs: DARK }); sitter(K, g, 0.05, 0, 0, d, { y: 0.082, legs: DARK, toast: x, mug: NEON }); }
  // au milieu de l'anneau, le cheval de lumière cabré sur son socle, et le pavois du village
  f.cyl(0.09, 0.12, 0.05, 12, S.x, 0, S.z, PEARL); f.wall(0.105, 0.105, 0.008, 12, S.x, 0.036, S.z, NEON, 'neon'); f.cyl(0.022, 0.05, 0.56, 8, S.x, 0.05, S.z, PEARL); f.cyl(0.075, 0.03, 0.03, 12, S.x, 0.6, S.z, DARK); f.cyl(0.06, 0.06, 0.006, 12, S.x, 0.63, S.z, NEON, 'neon'); tilted(f, S.x - 0.03, 0.638, S.z, -0.3, 0.72, (g) => nag(g, 0.169, 0, 0, NEON, { k: 1.5, y: -0.025, pose: 'rear', mane: NEON2 }), true);
  // l'arche qui ausculte : un cheval dessous, son cœur qui bat à l'écran, la vétérinaire et sa tablette
  {
    const g = f.sub(-0.68, -0.3, 0.12); g.add(new THREE.TorusGeometry(0.17, 0.016, 4, 9, PI).rotateY(PI / 2), 0.02, 0.1, 0, PEARL); g.add(new THREE.TorusGeometry(0.152, 0.005, 3, 9, PI).rotateY(PI / 2), 0.02, 0.1, 0, NEON, 'neon'); for (const s of [-1, 1]) g.box(0.034, 0.1, 0.032, 0.02, 0, s * 0.17, PEARL); nag(g, 0, 0, 0, 1, { k: 1.2, blaze: true }); g.box(0.36, 0.01, 0.12, 0, -0.0005, 0, DARK);
    const h = f.sub(-0.88, -0.36, 0.4); h.box(0.012, 0.42, 0.012, 0, 0, 0, PEARL); h.box(0.17, 0.11, 0.008, 0, 0.42, 0, DARK); const e: [number, number][] = [[-0.07, 0.47], [-0.035, 0.47], [-0.02, 0.51], [0, 0.44], [0.014, 0.47], [0.035, 0.47]]; for (let k = 1; k < e.length; k++) h.tube([e[k - 1][0], e[k - 1][1], 0.007], [e[k][0], e[k][1], 0.007], 0.0028, NEON, 'neon', 3); h.ball(0.011, 0.056, 0.478, 0.007, NEON2, 'neon', 1, 1, 0.4);
    person(f, -0.45, -0.22, -1.9, WHITE, { arms: 'front', legs: 0x3fa8a0, hair: 0x8a5a30 }); f.box(0.04, 0.006, 0.05, -0.51, 0.14, -0.24, NEON, 'neon', 0, 0.4);
  }
  // le robot palefrenier et ses quatre bras, qui brosse un cheval
  {
    const g = f.sub(0.62, -0.33, -0.1); nag(g, 0, 0, 0, 4); g.cyl(0.03, 0.045, 0.08, 9, -0.02, 0, 0.13, PEARL); g.ball(0.042, -0.02, 0.12, 0.13, PEARL); g.box(0.046, 0.014, 0.01, -0.02, 0.125, 0.166, NEON, 'neon'); g.wall(0.04, 0.044, 0.007, 9, -0.02, 0.02, 0.13, NEON2, 'neon'); g.box(0.003, 0.05, 0.003, -0.02, 0.16, 0.13, STEEL); g.ball(0.007, -0.02, 0.212, 0.13, NEON2, 'neon');
    for (const [s, ph] of [[-1, 0], [1, 1.6]]) { const draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]); h.tube([-0.02 + s * 0.03, 0.12, 0.12], [-0.02 + s * 0.07, 0.19, 0.08], 0.007, STEEL, false, 4); h.tube([-0.02 + s * 0.07, 0.19, 0.08], [-0.02 + s * 0.06, 0.165, 0.045], 0.006, STEEL, false, 4); h.box(0.034, 0.016, 0.022, -0.02 + s * 0.06, 0.15, 0.04, s > 0 ? 0xf2785a : 0xf2c23a); }; if (K.fan) K.fan(draw, g.w(-0.02, 0.12, 0.13), [0, 1, 0], 0.22, 1.1, ph); else draw(p); }
  }
  // le bain de soin : la cuve de verre, un cheval qui nage, l'eau fraîche qui tombe, les bulles
  {
    const x = 0.73, z = 0.72, w = 0.38, d = 0.17, h = 0.16; f.box(w + 0.03, 0.025, d + 0.03, x, 0, z, DARK); f.box(w, h - 0.02, d, x, 0.025, z, 0x7fd0de); f.p.water(rectWater(w, d), f.X(x, z), f.base + h + 0.008, f.Z(x, z), SPA);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.01, h + 0.03, 0.01, x + a * w / 2, 0.02, z + b * d / 2, PEARL); for (const s of [-1, 1]) { f.shell('rl', w, 0.007, 0.009, x, h + 0.045, z + s * d / 2, NEON, 'neon'); f.shell('fd', 0.009, 0.007, d, x + s * w / 2, h + 0.045, z, NEON, 'neon'); }
    f.shell('b', 0.16, 0.03, 0.07, x - 0.05, h, z, COATS[0]); f.add(new THREE.BoxGeometry(0.056, 0.13, 0.044), x + 0.055, h + 0.058, z, COATS[0], false, -0.5); f.add(new THREE.BoxGeometry(0.1, 0.038, 0.038), x + 0.115, h + 0.112, z, COATS[0], false, -0.3); f.add(new THREE.BoxGeometry(0.06, 0.004, 0.012), x + 0.125, h + 0.131, z, WHITE, false, -0.3);
    f.add(new THREE.BoxGeometry(0.016, 0.12, 0.014), x + 0.028, h + 0.072, z, MANES[0], false, -0.5); f.add(new THREE.BoxGeometry(0.07, 0.012, 0.03), x - 0.155, h + 0.014, z, MANES[0]); for (const s of [-1, 1]) f.add(new THREE.ConeGeometry(0.009, 0.028, 3), x + 0.075, h + 0.147, z + s * 0.012, COATS[0]);
    [[-0.09, 0.4], [-0.05, -0.5], [0.05, 0.6], [0.09, -0.4]].forEach(([dx, a]) => f.add(new THREE.PlaneGeometry(0.02, 0.075), x + dx, 0.09, z + d / 2 + 0.001, 0x4a7a80, false, a)); for (let k = 0; k < 7; k++) f.add(new THREE.CircleGeometry(0.006 + H(k, 71) * 0.005, 6), x - 0.16 + H(k, 72) * 0.32, 0.05 + H(k, 73) * 0.09, z + d / 2 + 0.002, 0xe8fbff);
    f.tube([x - 0.17, 0, z - 0.12], [x - 0.17, 0.27, z - 0.12], 0.011, PEARL, false, 6); f.tube([x - 0.17, 0.27, z - 0.12], [x - 0.15, 0.27, z - 0.03], 0.011, PEARL, false, 6); p.water(sheetWater(0.03, 0.09, 0.02), x - 0.147, 0.012 + h + 0.01, z - 0.03, 0xd8f2fa, 0.2); p.water(splashWater(0.035, 8), x - 0.14, 0.012 + h + 0.011, z - 0.005, waterTint(SPA, 0.05)); K.smoke(...f.w(x + 0.04, h + 0.06, z), 0);
    person(f, 0.5, 0.92, 2.4, NEON2, { arms: 'one', legs: DARK });
  }
  // le paddock : barrières de lumière entre des bornes, la mangeoire en apesanteur sous son drone
  for (const s of [-1, 1]) { const pts: [number, number][] = [[s * 0.9, -0.1], [s * 0.9, 0.2], [s * 0.9, 0.5], [s * 0.9, 0.84], [s * 0.58, 0.84], [s * 0.26, 0.84]]; pts.forEach(([x, z], i) => { f.box(0.034, i > 4 ? 0.23 : 0.16, 0.034, x, 0, z, PEARL); f.box(0.036, 0.008, 0.036, x, i > 4 ? 0.2 : 0.14, z, NEON2, 'neon'); if (i) { const [a, b] = pts[i - 1], L = Math.hypot(x - a, z - b), ry = -Math.atan2(z - b, x - a); for (const y of [0.05, 0.115]) f.shell('rl', L - 0.034, 0.008, 0.006, (x + a) / 2, y, (z + b) / 2, NEON, 'neon', 0, ry); } }); }
  f.cyl(0.085, 0.04, 0.035, 10, -0.79, 0.075, 0.29, PEARL); f.ball(0.075, -0.79, 0.118, 0.29, HAY, false, 1, 0.55, 1); f.wall(0.045, 0.045, 0.006, 10, -0.79, 0.068, 0.29, NEON, 'neon'); { const x = -0.79, y = 0.42, z = 0.29; f.box(0.06, 0.018, 0.06, x, y, z, DARK); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.cyl(0.024, 0.024, 0.004, 8, x + a * 0.045, y + 0.016, z + b * 0.045, STEEL); f.box(0.075, 0.05, 0.055, x, y - 0.075, z, HAY); f.box(0.079, 0.008, 0.058, x, y - 0.052, z, NEON2, 'neon'); f.box(0.003, 0.03, 0.003, x, y - 0.026, z, STEEL); }
  // dehors, la course des enfants sur leurs poneys volants ; le chien les suit
  ([[-0.44, 0.93, NEON2, 0xf2c23a, 0.0], [-0.76, 0.93, 0xffb84a, 0x3a6ab8, 1.3]] as number[][]).forEach(([x, z, c, body, ph]) => {
    const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]).sub(x, z); g.box(0.15, 0.05, 0.055, 0, 0.075, 0, PEARL); g.box(0.154, 0.012, 0.059, 0, 0.09, 0, c); g.add(new THREE.BoxGeometry(0.04, 0.085, 0.034), 0.078, 0.145, 0, PEARL, false, -0.6); g.add(new THREE.BoxGeometry(0.07, 0.03, 0.032), 0.12, 0.185, 0, PEARL, false, -0.35); g.add(new THREE.BoxGeometry(0.01, 0.08, 0.012), 0.06, 0.155, 0, c, false, -0.6); g.add(limb(0.016, 0.07, 0.014, -0.8), -0.07, 0.12, 0, c); rider(g, -0.01, 0, 0, 0.125, body, c, 0.3, DARK); };
    if (K.fan) K.fan(draw, f.w(x, 0.08, z), [0, 0, 1], 0.1, 0.9, ph, 0.02); else draw(p); f.add(new THREE.RingGeometry(0.03, 0.05, 9).rotateX(-PI / 2).scale(1.5, 1, 1), x, 0.004, z, c, 'neon');
  });
  dog(f, -0.93, 0.62, -0.6, 0xe8e0d0); tufts(f, [[0.97, 0.36], [0.97, 0.6], [0.36, 0.92], [-0.97, 0.3]], 0x5aa070);
  for (const [x, z] of [[0.93, -0.2], [0.93, 0.95]]) { f.cyl(0.03, 0.022, 0.04, 8, x, 0, z, PEARL); f.cyl(0.031, 0.031, 0.006, 8, x, 0.034, z, NEON, 'neon'); f.ball(0.05, x, 0.085, z, 0x4a9a6a, false, 1, 1.1, 1); } f.cyl(0.004, 0.004, 0.42, 4, 0.55, 0.34, -0.86, STEEL); f.box(0.1, 0.06, 0.004, 0.602, 0.69, -0.86, TEAM_FLAG);
  if (K.far) far5(K.far(), NEON, NEON2);
}
function far5(q: Parts, NEON: number, NEON2: number) {
  const f = new Lean(q), PEARL = 0xeef0f2, TURF = 0xd8d0c0, S = SKY; ground(f, 0, 0.3, 0.93, 0.62, TURF, 51, 0, 18); ground(f, 0, -0.5, 0.96, 0.42, 0xc8ccd4, 52, 0.0008, 14, 4);
  for (let k = 0; k < 7; k++) { const a = PI + (k - 3) * 0.255, g = f.sub(Math.sin(a) * 1.16, 0.33 + Math.cos(a) * 1.16, a + PI); g.box(0.285, 0.29, 0.24, 0, 0, 0, PEARL); g.shell('b', 0.27, 0.06, 0.2, 0, 0.29, 0, 0x60a870); g.plate(0.18, 0.25, 0.006, 0, 0.02, 0.121, k % 2 ? NEON2 : NEON, 'neon'); g.plate(0.15, 0.22, 0.008, 0, 0.02, 0.123, k % 3 === 1 ? 0xffe2b0 : 0x34506a, true); if (k !== 3) g.shell('bd', 0.05, 0.08, 0.09, 0, 0.1, 0.16, COATS[[0, 3, 1, 0, 5, 4, 2][k]]); }
  skyRing(f, S.x, S.y, S.z, S.r0, S.r1, TURF, PEARL, NEON, NEON2, 14); f.box(0.05, 0.62, 0.05, S.x, 0, S.z, PEARL); for (const a of [2.1, PI, 4.18]) f.tube([S.x + Math.sin(a) * 0.32, 0, S.z + Math.cos(a) * 0.32], [S.x + Math.sin(a) * 0.45, S.y - 0.04, S.z + Math.cos(a) * 0.45], 0.022, PEARL, false, 4);
  { const y = 0.638, z = S.z; f.box(0.05, 0.12, 0.05, S.x - 0.02, y, z, NEON, 'neon'); f.box(0.22, 0.09, 0.08, S.x + 0.03, y + 0.17, z, NEON, 'neon', 0.75); f.box(0.06, 0.15, 0.05, S.x + 0.11, y + 0.26, z, NEON, 'neon'); f.box(0.12, 0.045, 0.045, S.x + 0.14, y + 0.38, z, NEON, 'neon'); f.box(0.12, 0.03, 0.05, S.x + 0.17, y + 0.22, z, NEON, 'neon'); }
  farNag(f, -0.68, -0.3, 0.12, 1); farNag(f, 0.62, -0.33, -0.1, 4); f.box(0.17, 0.11, 0.008, -0.88, 0.42, -0.36, NEON, 'neon', 0, 0.4); f.box(0.4, 0.17, 0.19, 0.73, 0, 0.72, 0x7fd0de); f.p.water(rectWater(0.38, 0.17), 0.73, 0.185, 0.72, 0x4cc0d0); f.box(0.17, 0.05, 0.07, 0.7, 0.17, 0.72, COATS[0]); f.box(0.12, 0.05, 0.045, 0.85, 0.22, 0.72, COATS[0]);
  for (const s of [-1, 1]) { f.box(0.012, 0.03, 0.94, s * 0.9, 0.08, 0.37, NEON, 'neon'); f.box(0.64, 0.03, 0.012, s * 0.58, 0.08, 0.84, NEON, 'neon'); for (const [x, z] of [[0.9, -0.1], [0.9, 0.84], [0.26, 0.84]]) f.box(0.036, 0.18, 0.036, s * x, 0, z, PEARL); }
  f.box(0.15, 0.09, 0.15, -0.79, 0.07, 0.29, HAY); f.box(0.12, 0.07, 0.1, -0.79, 0.36, 0.29, 0x5a5e68); for (const [x, c, b] of [[-0.44, NEON2, 0xf2c23a], [-0.76, 0xffb84a, 0x3a6ab8]]) { f.box(0.16, 0.06, 0.06, x, 0.08, 0.93, PEARL); f.box(0.09, 0.07, 0.04, x + 0.1, 0.14, 0.93, c); blob(f, x, 0.93, 0.14, b); } for (const [x, z, c] of [[-0.45, -0.22, WHITE], [0.5, 0.92, NEON2], [0.62, -0.2, PEARL]]) blob(f, x, z, 0.06, c);
}

/** L'écurie, de l'âge 1 à l'âge 5 */
export function stableModel(p: Parts, age: number, K: ModelKit, v: number) {
  const k = v % 3;
  if (age <= 1) age1(p, K, k); else if (age === 2) age2(p, K, k); else if (age === 3) age3(p, K, k); else if (age === 4) age4(p, K, k); else age5(p, K, k);
}
