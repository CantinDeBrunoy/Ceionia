import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, IRON, ROPE, dk, horse, blob, neonWord } from './maquette';
import { cobbles } from './police';
import { folk, type FolkO } from './barber';
import { limb, helm, sign } from './fire';
import { tuft } from './health';
import { archway, facet } from './garrison';
import { sector } from './senate';
import { at, bot, tilt } from './temple';
import { rectWater } from './buildingWater';
import { TEAM_A, TEAM_B, TEAM_BANNER, TEAM_EMBLEM, TEAM_FLAG } from './teamPaint';

/**
 * Le château (2 × 2, âges 2 à 5) façon maquette (chantier des bâtiments détaillés, lot 14b, 25 déc. 2026), de -1 à 1, façade
 * vers +z. De l'ancien modèle : les quatre grosses tours et leurs toits en poivrière, le châtelet à deux tourelles, le donjon
 * carré, et la quintaine qui tourne.
 * Le fil : une dragonne et son œuf, à travers les siècles. Moyen Âge, elle dort enroulée autour du donjon, l'œuf au sommet, et
 * toute la garnison marche en chaussettes. Âge industriel, le mur de devant a fait place au jardin : l'œuf trône sur la table du
 * thé, dans un coquetier d'argent, et un invité distrait lève sa petite cuillère. Moderne, le musée : l'œuf est sous vitrine, et
 * la dragonne fait la queue comme tout le monde, son bob sur la tête, son billet dans la patte. Futur, l'œuf éclôt : le petit
 * éternue, et les toits des quatre tours s'envolent
 */
interface Dress { wall: number; trim: number; dark: number; roof: number; lit: number; glow?: Glow }
interface Hide { back: number; top: number; belly: number; wing: number; spike: number }
/** Les trois robes de la dragonne, celles du dragon de l'expédition en plus vif : bronze vert, rouge sang, violet */
const HIDE: Hide[] = [{ back: 0x2f7a44, top: 0x4aa35a, belly: 0xe8dc9a, wing: 0xe08a4a, spike: 0xf6e6b4 }, { back: 0x9a2c26, top: 0xc8463a, belly: 0xf0c884, wing: 0xe8a04a, spike: 0xf8ecc8 }, { back: 0x4a3a86, top: 0x6f5ab4, belly: 0xd8c8ec, wing: 0xd86a9a, spike: 0xf0e4f8 }];
const EGG = [[0xf4e8c8, 0x5fae6a], [0xf8e6d4, 0xd8584a], [0xece4f6, 0x8a70cc]], INK = 0x24242c, WATER = 0x4a94bc, SOCK = [0xe8503f, 0xf2c23a, 0x4a9ad8, 0xe87aa8], WHITE = 0xf8f5ee;
/** Les tours (demi-écart en x, z du fond et de devant, rayon), les courtines, le donjon */
const TX = 0.77, TB = -0.76, TF = 0.27, TR = 0.165, WH = 0.42, KZ = -0.27, KS = 0.4, KH = 0.94;

// ---------- Le château ----------

/** Pierres plus claires ou plus sombres, une face chacune */
function stones(g: Lean, x0: number, x1: number, y0: number, y1: number, z: number, n: number, c: number, seed: number) { for (let k = 0; k < n; k++) g.shell('rltbd', 0.045 + H(k, seed) * 0.03, 0.024, 0.002, x0 + 0.035 + H(k, seed + 1) * (x1 - x0 - 0.07), y0 + Math.round(H(k, seed + 2) * ((y1 - y0) / 0.032)) * 0.032, z, dk(c, k % 4 ? 0.8 + H(k, seed + 3) * 0.12 : 1.08)); }
/** Une tour ronde ; `roof` : son toit en poivrière, ou rien (il s'est envolé) */
function tower(f: Lean, x: number, z: number, h: number, W: Dress, o: { r?: number; roof?: number | null; far?: boolean; flag?: number | null; wins?: [number, number][] } = {}) {
  const r = o.r ?? TR, n = o.far ? 7 : r < 0.1 ? 8 : 10, rh = r * 2.7, g = f.sub(x, z), G = W.glow ?? true; g.wall(r, r * 1.1, h, n, 0, 0, 0, W.wall);
  if (o.far) { g.wall(r * 1.2, r, 0.12, n, 0, h, 0, W.trim); if (o.roof !== null) g.wall(0, r * 1.38, rh, n, 0, h + 0.11, 0, o.roof ?? W.roof); else g.add(new THREE.CircleGeometry(r * 1.18, n).rotateX(-PI / 2), 0, h + 0.1, 0, W.dark); return; }
  g.wall(r * 1.2, r * 1.0, 0.05, n, 0, h, 0, W.dark); g.wall(r * 1.2, r * 1.2, 0.075, n, 0, h + 0.05, 0, W.trim); g.wall(r * 1.115, r * 1.13, 0.05, n, 0, 0, 0, W.dark); g.wall(r * 1.06, r * 1.06, 0.018, n, 0, h * 0.52, 0, W.trim);
  for (const [a, y] of o.wins ?? [[0.4, 0.2], [-0.5, 0.52], [1.4, 0.6]]) { const q = g.sub(Math.sin(a) * r * 1.02, Math.cos(a) * r * 1.02, a); q.shell('rltbd', r * 0.34, h * 0.17, 0.006, 0, y * h, 0.001, W.trim); q.shell('rltbd', r * 0.2, h * 0.135, 0.006, 0, y * h + h * 0.016, 0.003, W.lit, G); }
  for (let k = 0; k < 6; k++) { const a = H(k, 31 + x * 7) * 6.3, q = g.sub(Math.sin(a) * r * 1.03, Math.cos(a) * r * 1.03, a); q.shell('rltbd', r * 0.28, 0.024, 0.004, 0, 0.08 + H(k, 32 + z * 5) * (h - 0.16), 0.0, dk(W.wall, k % 3 ? 0.84 : 1.07)); }
  if (o.roof === null) { g.add(new THREE.CircleGeometry(r * 1.15, n).rotateX(-PI / 2), 0, h + 0.075, 0, W.dark); g.wall(r * 1.21, r * 1.21, 0.02, n, 0, h + 0.075, 0, W.lit, G); } if (o.roof !== null) { cap(f, x, h + 0.125, z, r, o.roof ?? W.roof, n); if (o.flag !== null) { g.wall(0.004, 0.005, 0.15, 4, 0, h + 0.1 + rh, 0, IRON); g.box(0.1, 0.055, 0.004, 0.052, h + 0.185 + rh, 0, o.flag ?? TEAM_FLAG); } }
}
/** Le toit en poivrière : deux pentes, trois rangs d'ardoise, la boule dorée */
function cap(f: Lean, x: number, y: number, z: number, r: number, c: number, n = 11, lip = 0.008) {
  const rh = r * 2.7, g = at(f, x, y, z), q = [[1.4, 0], [1.02, 0.22], [0.66, 0.48], [0.3, 0.76], [0, 1]]; for (let k = 0; k < 4; k++) g.wall(q[k + 1][0] * r, q[k][0] * r + (k ? lip : 0), (q[k + 1][1] - q[k][1]) * rh, n, 0, q[k][1] * rh, 0, dk(c, k % 2 ? 0.88 : 1.04)); g.wall(r * 1.4, r * 1.18, 0.012, n, 0, -0.012, 0, dk(c, 0.7)); g.ball(0.015, 0, rh + 0.005, 0, C.gold);
}
/** Courtine de (x0, z0) à (x1, z1), crénelée : la face du dehors est à droite de la marche */
function curtain(f: Lean, x0: number, z0: number, x1: number, z1: number, W: Dress, far = false, h = WH) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), g = f.sub((x0 + x1) / 2, (z0 + z1) / 2, a), n = Math.max(2, Math.round(L / 0.118)); g.shell('rlb', L, h, 0.085, 0, 0, 0, W.wall); g.shell('rlb', L, 0.02, 0.1, 0, h - 0.03, 0, W.trim); if (far) { g.shell('rlb', L, 0.045, 0.03, 0, h, 0.028, W.wall); return; }
  for (let k = 0; k < n; k++) g.shell('b', (L / n) * 0.58, 0.06, 0.028, -L / 2 + ((k + 0.5) * L) / n, h, 0.03, W.wall); stones(g, -L / 2 + 0.04, L / 2 - 0.04, 0.04, h - 0.06, 0.044, Math.round(L * 14), W.wall, 40 + Math.round(x0 * 9 + z0 * 5)); g.shell('rltb', L, 0.03, 0.012, 0, 0, 0.045, W.dark);
}
/** Le donjon, ses baies allumées, sa plate-forme crénelée et son échauguette */
function keep(f: Lean, W: Dress, far = false, big = false) {
  const g = f.sub(0, KZ), h = KS / 2, G = W.glow ?? true; g.shell('bt', KS, KH, KS, 0, 0, 0, W.wall); g.shell('', KS + 0.07, 0.04, KS + 0.07, 0, KH, 0, W.trim); g.shell('b', KS + 0.045, 0.02, KS + 0.045, 0, KH - 0.02, 0, W.dark);
  for (let s = 0; s < 4; s++) {
    const a = (s * PI) / 2, q = g.sub(Math.sin(a) * h, Math.cos(a) * h, a);
    for (const y of far ? [0.66] : big ? [0.1, 0.4, 0.68] : [0.36, 0.68]) for (const x of [-0.085, 0.085]) { if (far) { q.shell('rltbd', 0.07, 0.14, 0.004, x, y, 0.002, W.lit, G); continue; } const w = big ? 0.07 : 0.045, k = big ? 0.17 : 0.11; q.shell('rltbd', w + 0.026, k + 0.026, 0.006, x, y - 0.013, 0.002, W.trim); q.shell('rltbd', w, k, 0.006, x, y, 0.004, W.lit, G); if (big) { q.shell('rltbd', 0.006, k, 0.002, x, y, 0.008, W.trim); q.shell('rltbd', w, 0.006, 0.002, x, y + k * 0.6, 0.008, W.trim); } }
    if (far) continue; if (s !== 2) stones(q, -h + 0.03, h - 0.03, 0.05, KH - 0.06, 0.001, 7, W.wall, 60 + s); for (let k = 0; k < 4; k++) q.shell('b', 0.062, 0.065, 0.03, -0.165 + k * 0.11, KH + 0.04, 0.018, W.wall);
  }
  if (far) g.shell('b', KS + 0.06, 0.05, KS + 0.06, 0, KH + 0.03, 0, W.wall);
}
/** Le châtelet : la porte, sa herse levée, ses deux tourelles, le pont-levis au-dessus des douves */
function gatehouse(f: Lean, W: Dress, far = false) {
  const g = f.sub(0, TF + 0.02); g.shell('b', 0.3, 0.52, 0.16, 0, 0, 0, W.wall); g.add(archway(0.1, 0.16), 0, 0, 0.0815, W.trim); g.add(archway(0.078, 0.155), 0, 0, 0.083, 0x4a3220); g.add(archway(0.055, 0.14), 0, 0, 0.0845, W.lit, W.glow ?? true); g.shell('rltbd', 0.11, 0.11, 0.008, 0, 0.32, 0.084, TEAM_EMBLEM);
  for (const s of [-1, 1]) tower(f, s * 0.19, TF + 0.06, 0.52, W, { r: 0.072, far, flag: null, wins: [[0, 0.62], [s * 0.5, 0.28]] }); g.box(0.2, 0.018, 0.24, 0, 0.004, 0.2, 0x8a5e3a); if (far) return;
  for (let k = 0; k < 5; k++) g.shell('b', 0.2, 0.005, 0.04, 0, 0.022, 0.105 + k * 0.048, dk(0xa87448, 0.9 + (k % 2) * 0.14)); for (const s of [-1, 1]) g.tube([s * 0.095, 0.03, 0.3], [s * 0.095, 0.29, 0.085], 0.004, IRON, false, 3); for (let k = 0; k < 3; k++) g.shell('b', 0.055, 0.055, 0.03, -0.1 + k * 0.1, 0.52, 0.066, W.wall); for (let k = 0; k < 4; k++) g.plate(0.008, 0.035, 0.004, -0.045 + k * 0.03, 0.2, 0.087, INK);
}
/** Les douves devant le château, leur margelle ; `w` : le reflet */
function moat(f: Lean, W: Dress, far = false) {
  const z = TF + 0.24; for (const s of [-1, 1]) { const x = s * 0.53; f.p.water(rectWater(0.86, 0.16), f.X(x, z), f.base + 0.008, f.Z(x, z), WATER); for (const e of [-1, 1]) f.shell('b', 0.88, 0.022, 0.03, x, 0, z + e * 0.092, e > 0 ? W.trim : dk(W.trim, 0.9)); f.shell('b', 0.03, 0.022, 0.16, s * 0.965, 0, z, W.trim); if (!far) for (let k = 0; k < 3; k++) { const q = x + (k - 1) * 0.25; f.add(new THREE.CircleGeometry(0.026, 6, 0.4, 5.4).rotateX(-PI / 2), q, 0.011, z + (k % 2 ? 0.03 : -0.03), 0x5a9a4e); if (k === 1) f.ball(0.012, q + 0.01, 0.018, z + 0.02, 0xf6a8c4); } }
}
/** Les quatre tours et les trois courtines ; `front` : aussi le mur de devant, percé du châtelet */
function ward(f: Lean, W: Dress, front: boolean, far = false, roofless = false) {
  for (const s of [-1, 1]) { tower(f, s * TX, TB, 0.82, W, { far, roof: roofless ? null : undefined, wins: [[s * 0.5, 0.42], [s * 1.9, 0.62], [PI + s * 0.4, 0.3], [PI - s * 0.3, 0.68]] }); tower(f, s * TX, TF, 0.68, W, { far, roof: roofless ? null : undefined, wins: [[0.35, 0.24], [-0.3, 0.62], [s * 1.5, 0.5]] }); }
  curtain(f, TX, TF - TR, TX, TB + TR, W, far); curtain(f, TX - TR, TB, -TX + TR, TB, W, far); curtain(f, -TX, TB + TR, -TX, TF - TR, W, far); if (front) { curtain(f, -TX + TR, TF, -0.25, TF, W, far); curtain(f, 0.25, TF, TX - TR, TF, W, far); }
}

/** La poterne du mur du fond et sa lanterne */
function postern(f: Lean, W: Dress, c = C.door) { const g = f.sub(0.3, TB - 0.043, PI); g.plate(0.13, 0.2, 0.008, 0, 0, 0, W.trim); g.plate(0.095, 0.17, 0.01, 0, 0, 0.004, c); g.box(0.03, 0.04, 0.03, 0.1, 0.2, 0.02, W.glow ? W.lit : 0xffc868, W.glow ?? true); }
/** Du lierre sur un mur tourné vers +z : des feuilles à plat, plus serrées en bas */
function ivy(g: Lean, x: number, h: number, n: number, seed: number) { for (let k = 0; k < n; k++) { const t = k / n, y = t * h; g.add(new THREE.CircleGeometry(0.045 - t * 0.018, 6), x + (H(k, seed) - 0.5) * (0.2 - t * 0.12), 0.04 + y, 0.006 + k * 0.0005, dk(0x4f8a3e, 0.85 + H(k, seed + 1) * 0.4)); } }

// ---------- La dragonne ----------

/** Un corps de serpent le long d'un chemin : `rad` son rayon de la queue (0) à la nuque (1). Ventre clair dessous, crête dessus */
function serpent(f: Lean, path: V3[], rad: (t: number) => number, n: number, seg: number, D: Hide, crest = true) {
  const c = new THREE.CatmullRomCurve3(path.map((q) => new THREE.Vector3(...q)), false, 'centripetal'), Y = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0); c.arcLengthDivisions = 160;
  const rings: { p: THREE.Vector3; up: THREE.Vector3; r: number; v: V3[] }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPointAt(t), T = c.getTangentAt(t), s = new THREE.Vector3().crossVectors(T, Y); if (s.length() > 0.12) side.copy(s.normalize()); const S = side.clone().addScaledVector(T, -side.dot(T)).normalize(), up = new THREE.Vector3().crossVectors(S, T).normalize(), r = rad(t), v: V3[] = [];
    for (let j = 0; j < seg; j++) { const a = ((j + 0.5) / seg) * PI * 2 - PI / 2; v.push([p.x + (S.x * Math.cos(a) + up.x * Math.sin(a)) * r, p.y + (S.y * Math.cos(a) + up.y * Math.sin(a)) * r, p.z + (S.z * Math.cos(a) + up.z * Math.sin(a)) * r]); } rings.push({ p, up, r, v });
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < seg; j++) { const k = (j + 1) % seg, m = Math.sin(((j + 1) / seg) * PI * 2 - PI / 2), a = rings[i].v, b = rings[i + 1].v; facet(f, [a[j], b[j], b[k], a[k]], m < -0.6 ? dk(D.belly, i % 2 ? 0.92 : 1) : m > 0.6 ? D.back : dk(D.top, i % 2 ? 0.93 : 1.05)); }
    if (crest && i > 1) { const { p, up, r } = rings[i], q = rings[i + 1], u = r * 0.9, a: V3 = [p.x + up.x * u, p.y + up.y * u, p.z + up.z * u], b: V3 = [q.p.x + q.up.x * u, q.p.y + q.up.y * u, q.p.z + q.up.z * u], h = r * 0.5 + 0.018, e: V3 = [a[0] + up.x * h, a[1] + up.y * h, a[2] + up.z * h]; facet(f, [a, b, e], D.spike); facet(f, [b, a, e], dk(D.spike, 0.86)); }
  }
}
type Mood = 'dort' | 'fixe' | 'sage' | 'ravie' | 'atchoum';
/** La tête, tournée vers +z local, posée à l'origine (le menton) : endormie, l'œil rond, sage dans la file, ou ravie */
function face(g: Lean, D: Hide, mood: Mood, far = false) {
  g.ball(0.066, 0, 0.066, 0, D.top, false, 1.02, 0.9, 1.05, far ? 0 : 1); g.add(new THREE.CylinderGeometry(0.036, 0.058, 0.105, far ? 4 : 6).rotateX(PI / 2).scale(1, 0.74, 1), 0, 0.052, 0.09, D.top); if (far) return;
  g.add(new THREE.CylinderGeometry(0.032, 0.05, 0.1, 6).rotateX(PI / 2).scale(1, 0.4, 1), 0, mood === 'fixe' ? 0.004 : mood === 'atchoum' ? -0.004 : 0.02, 0.08, D.belly); if (mood === 'ravie') g.shell('rltbd', 0.05, 0.012, 0.004, 0, 0.022, 0.13, 0xb8403a);
  for (const s of [-1, 1]) {
    g.ball(0.012, s * 0.018, 0.078, 0.128, dk(D.top, 1.1)); limb(g, [s * 0.034, 0.11, -0.03], [s * 0.056, 0.15, -0.085], 0.015, 0.011, D.spike, 5); limb(g, [s * 0.056, 0.15, -0.085], [s * 0.05, 0.195, -0.115], 0.011, 0.001, D.spike, 5);
    const e: V3[] = [[s * 0.062, 0.08, -0.01], [s * 0.125, 0.1, -0.05], [s * 0.105, 0.06, -0.05], [s * 0.06, 0.05, -0.035]]; facet(g, e, D.wing); facet(g, [...e].reverse(), dk(D.wing, 0.8));
    // l'œil : trois cils quand il est fermé
    const q = at(g, s * 0.047, 0.088, 0.04, s * 0.62);
    if (mood === 'atchoum') { for (const e of [-1, 1]) q.box(0.034, 0.008, 0.006, 0, 0.004 + e * 0.008, 0.013, INK, false, e * s * 0.55); } else if (mood === 'dort') { q.box(0.036, 0.007, 0.006, 0, -0.004, 0.012, INK); for (let k = -1; k < 2; k++) q.box(0.005, 0.015, 0.005, k * 0.013, -0.018, 0.014, INK, false, k * 0.4); } else { q.ball(mood === 'fixe' ? 0.027 : 0.022, 0, 0.002, 0.004, 0xfffdf2, false, 1, 1.1, 0.7, 1); q.ball(mood === 'fixe' ? 0.009 : 0.012, mood === 'sage' ? 0.005 : 0, mood === 'sage' ? -0.002 : 0.002, 0.019, INK); if (mood === 'sage') q.ball(0.004, 0.008, 0.007, 0.031, 0xfffdf2); if (mood === 'ravie') for (let k = -1; k < 2; k += 2) q.box(0.005, 0.016, 0.005, k * 0.016, 0.022, 0.012, INK, false, -k * 0.5); }
    g.add(new THREE.CircleGeometry(0.012, 6).rotateY(s * 0.9), s * 0.055, 0.05, 0.062, 0xf08a8a);
  }
  for (let k = 0; k < 3; k++) { const a: V3 = [0, 0.124 - k * 0.006, 0.02 - k * 0.04], b: V3 = [0, 0.118 - k * 0.012, -0.015 - k * 0.04], e: V3 = [0, 0.158 - k * 0.008, -0.012 - k * 0.04]; facet(g, [a, b, e], D.spike); facet(g, [b, a, e], dk(D.spike, 0.86)); }
}
/** Patte : la cuisse, le bras, trois griffes au bout `b` */
function paw(f: Lean, a: V3, b: V3, r: number, D: Hide) { limb(f, a, b, r * 1.25, r * 0.8, D.top, 6); f.ball(r * 1.1, b[0], b[1], b[2], D.top, false, 1.1, 0.7, 1.2); const u = Math.atan2(b[0] - a[0], b[2] - a[2]); for (let k = -1; k < 2; k++) f.add(new THREE.ConeGeometry(r * 0.3, r * 1.1, 3, 1, true).rotateX(PI / 2), b[0] + Math.sin(u + k * 0.5) * r * 1.5, b[1] - r * 0.2, b[2] + Math.cos(u + k * 0.5) * r * 1.5, D.spike, false, 0, 0, u); }
/** Aile repliée sur le corps : l'épaule en `o`, les doigts ouverts en éventail vers `tips` */
function wing(f: Lean, o: V3, tips: V3[], D: Hide, bars = true) { for (let k = 0; k + 1 < tips.length; k++) { const m: V3 = [(tips[k][0] + tips[k + 1][0]) / 2 * 0.86 + o[0] * 0.14, (tips[k][1] + tips[k + 1][1]) / 2 * 0.86 + o[1] * 0.14, (tips[k][2] + tips[k + 1][2]) / 2 * 0.86 + o[2] * 0.14], q = [o, tips[k], m, tips[k + 1]]; facet(f, q, dk(D.wing, k % 2 ? 0.92 : 1.05)); facet(f, [...q].reverse(), dk(D.wing, k % 2 ? 0.85 : 0.95)); } if (bars) for (const t of tips) limb(f, o, t, 0.012, 0.005, D.back, 4); }
/** Le bout de la queue, en fer de lance, au point `p`, le long de l'angle `a` */
function spade(f: Lean, p: V3, a: number, D: Hide) { const g = at(f, p[0], p[1], p[2], a), q: V3[] = [[0, 0, -0.01], [0.04, 0.004, 0.03], [0, 0.008, 0.095], [-0.04, 0.004, 0.03]]; facet(g, q, D.wing); facet(g, [...q].reverse(), dk(D.wing, 0.8)); }
/** L'œuf et ses taches, haut d'environ 2,5 fois `r` */
function egg(f: Lean, x: number, y: number, z: number, r: number, v: number, far = false) {
  f.ball(r, x, y + r * 1.2, z, EGG[v][0], false, 1, 1.25, 1, far ? 1 : 2); if (far) return;
  for (let k = 0; k < 13; k++) { const u = 1 - (2 * (k + 0.5)) / 13, a = k * 2.4, s = Math.sqrt(1 - u * u), d = new THREE.Vector3(Math.sin(a) * s, u, Math.cos(a) * s), g = new THREE.CircleGeometry(r * (0.13 + H(k, 9) * 0.11), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().multiply(new THREE.Vector3(1, 0.8, 1)).normalize())); f.add(g, x + d.x * r * 1.015, y + r * 1.2 + d.y * r * 1.265, z + d.z * r * 1.015, EGG[v][1]); }
}
/** La dragonne enroulée autour du donjon : la queue par-dessus le mur de devant, un tour et demi, la nuque au sommet */
const COIL = (tail: V3[], neck: V3[], a0 = 1.0, a1 = 4 * PI - 0.75, y0 = 0.26, y1 = 0.9, n = 15): V3[] => [...tail, ...Array.from({ length: n }, (_, k): V3 => { const t = k / (n - 1), a = a0 + (a1 - a0) * t, r = 0.35 - 0.02 * t; return [Math.sin(a) * r, y0 + (y1 - y0) * t, KZ + Math.cos(a) * r]; }), ...neck];
const GIRTH = (t: number) => (t < 0.3 ? 0.014 + 0.08 * (t / 0.3) : t < 0.76 ? 0.094 : 0.094 - 0.036 * ((t - 0.76) / 0.24));

// ---------- Moyen Âge : chut, elle couve ----------

/** Quelqu'un en chaussettes, sur la pointe des pieds ; une chaussette de chaque couleur, bien visible */
function hush(K: ModelKit, f: Lean, x: number, z: number, ry: number, body: number, k: number, o: FolkO = {}) { const g = folk(K, f, x, z, ry, body, { y: 0.014, step: 0.03, ...o }), s = o.step ?? 0.03; for (const e of [-1, 1]) { g.box(0.024, 0.034, 0.03, e * 0.015, 0.012, e * s + 0.004, SOCK[k % 4]); g.box(0.025, 0.007, 0.031, e * 0.015, 0.03, e * s + 0.004, WHITE); } return g; }
/** La quintaine : le mât, le mannequin et son écu d'un côté, l'oreiller de l'autre (la pièce qui tourne) */
function quintain(K: ModelKit, f: Lean, x: number, z: number, sack: number) {
  f.wall(0.012, 0.016, 0.3, 6, x, 0, z, C.wood); for (const a of [0, PI / 2]) f.sub(x, z, a).box(0.14, 0.018, 0.022, 0, 0, 0, C.darkwood); const piv = f.w(x, 0.3, z), g = f.on(K.turn(piv, [0, 1, 0], 0.9), piv).sub(x, z);
  g.box(0.3, 0.018, 0.02, 0, 0.3, 0, C.darkwood); g.shell('b', 0.055, 0.09, 0.035, -0.13, 0.2, 0, 0xc8a878); g.ball(0.022, -0.13, 0.34, 0, 0xd8b888); g.add(new THREE.CircleGeometry(0.045, 8), -0.13, 0.25, 0.022, TEAM_A); g.add(new THREE.CircleGeometry(0.018, 6), -0.13, 0.25, 0.024, C.gold); g.tube([0.13, 0.3, 0], [0.13, 0.25, 0], 0.004, ROPE, false, 3); g.ball(0.045, 0.13, 0.215, 0, sack, false, 1.3, 0.9, 0.7, 1);
}
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), W: Dress = { wall: [0xd6c8a8, 0xdcc09a, 0xc4c2ba][v], trim: [0xe8dcc0, 0xeed8b8, 0xdad8d0][v], dark: [0xb8a888, 0xbc9c78, 0xa2a29c][v], roof: [0x56708e, 0x4a7a70, 0x5a6878][v], lit: 0xf2c068 }, D = HIDE[v], PAV = [0xcdbd9c, 0xd4bc98, 0xc0beb6][v];
  f.box(1.42, 0.003, 0.94, 0, 0, -0.24, dk(PAV, 0.86)); f.box(0.26, 0.003, 0.36, 0, 0, 0.8, dk(PAV, 0.92)); cobbles(at(f, 0, 0.008, 0), -0.13, 0.13, 0.63, 0.98, 3, 4, PAV, 41, 0);
  ward(f, W, true); keep(f, W); gatehouse(f, W); moat(f, W);
  // la dragonne : la queue pend dans les douves, le nez sort du nid
  const path = COIL([[0.5, 0.02, 0.56], [0.47, 0.2, 0.42], [0.43, 0.49, 0.29], [0.42, 0.42, 0.12]], [[-0.13, 0.99, -0.02], [0.06, 1.1, -0.0], [0.15, 1.14, -0.1]]); serpent(f, path, GIRTH, 42, 7, D);
  { const y = KH + 0.04, h = at(f, 0.19, y + 0.09, -0.12, 0.75, 1.35); face(h, D, 'dort'); K.smoke(...h.w(0.02, 0.09, 0.16), 1); egg(f, -0.02, y + 0.02, KZ - 0.02, 0.115, v); for (let k = 0; k < 11; k++) { const a = (k / 11) * PI * 2; f.shell('bd', 0.1, 0.022, 0.03, -0.02 + Math.sin(a) * 0.11, y + (k % 2) * 0.016, KZ - 0.02 + Math.cos(a) * 0.11, k % 3 ? 0xe0bc62 : 0xc89a44, false, (k % 3) * 0.2 - 0.2, a + 0.3); } }
  paw(f, [-0.28, 0.86, -0.1], [-0.14, KH + 0.09, 0.0], 0.03, D); paw(f, [0.33, 0.52, -0.1], [0.4, 0.38, 0.1], 0.036, D); wing(f, [-0.3, 0.82, -0.28], [[-0.33, 1.1, -0.5], [-0.42, 0.82, -0.6], [-0.44, 0.6, -0.46], [-0.41, 0.52, -0.26]], D); wing(f, [0.3, 0.72, -0.3], [[0.36, 1.02, -0.52], [0.45, 0.76, -0.56], [0.46, 0.56, -0.42], [0.43, 0.5, -0.24]], D);
  { const s = sign(at(f, 0.42, KH + 0.24, 0.0, 0.5)); neonWord(s, 'Z', 0, 0, 0, 0.9, WHITE, WHITE); neonWord(s, 'Z', 0.08, 0.1, 0, 1.25, WHITE, WHITE); neonWord(s, 'Z', 0.02, 0.24, 0, 1.7, WHITE, WHITE); }
  // tout le monde en chaussettes : le garde qui fait chut, celui qui enjambe la queue, le héraut et sa trompette bouchée, le page
  { const g = hush(K, f, -0.2, 0.72, 0.5, TEAM_A, 0, { L: [-0.05, 0.1, 0.02], R: [0.012, 0.142, 0.05] }); helm(g, 0.014, 0xb8c0ca); g.tube([-0.05, 0.02, 0.02], [-0.05, 0.31, 0.02], 0.005, C.wood, false, 4); g.cone(0.011, 0.04, 4, -0.05, 0.3, 0.02, 0xd0d6de); }
  { const g = hush(K, f, 0.2, 0.74, -0.4, TEAM_A, 1, { L: [-0.012, 0.142, 0.05], R: [0.05, 0.1, 0.02] }); helm(g, 0.014, 0xb8c0ca); g.tube([0.05, 0.02, 0.02], [0.05, 0.31, 0.02], 0.005, C.wood, false, 4); g.cone(0.011, 0.04, 4, 0.05, 0.3, 0.02, 0xd0d6de); }
  { const g = hush(K, f, 0.36, 0.86, -0.9, 0xb8343a, 2, { hat: 'brim', hatColor: 0x7a2430, L: [-0.02, 0.14, 0.06], R: [0.02, 0.15, 0.07] }); g.add(new THREE.CylinderGeometry(0.03, 0.007, 0.17, 7, 1, true).rotateX(PI / 2), 0, 0.15, 0.12, C.gold); g.ball(0.033, 0, 0.15, 0.205, SOCK[3], false, 1, 1, 0.9); g.box(0.07, 0.06, 0.003, 0, 0.085, 0.1, TEAM_BANNER); }
  hush(K, f, 0.02, 0.88, 0.15, 0x5a8a5a, 3, { L: [-0.05, 0.13, 0.04], R: [0.05, 0.13, 0.04] }).shell('b', 0.13, 0.03, 0.07, 0, 0.118, 0.06, 0xd8a05a);
  { const g = hush(K, f, -0.42, TF - 0.02, 0, 0x9aa4b0, 0, { y: WH - 0.02, L: [-0.04, 0.08, 0.02] }); helm(g, WH - 0.02, 0xb8c0ca); } { const g = hush(K, f, 0.55, TF - 0.02, -0.6, 0x9aa4b0, 1, { y: WH - 0.02 }); helm(g, WH - 0.02, 0xb8c0ca); }
  // les bottes rangées à l'entrée, deux par deux
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const x = -0.33 - k * 0.055 + s * 0.012, z = 0.665; f.shell('bd', 0.017, 0.036, 0.017, x, 0, z, dk(0x6a4a34, 0.9 + (k % 2) * 0.3)); f.shell('bd', 0.017, 0.013, 0.034, x, 0, z + 0.012, dk(0x6a4a34, 0.9 + (k % 2) * 0.3)); }
  // la quintaine aux oreillers et son cavalier, les sabots emmaillotés ; le forgeron tape sur un coussin
  quintain(K, f, -0.56, 0.84, WHITE); { const g = f.sub(-0.84, 0.8, -0.5); horse(g, [0x9a6a42, 0x5a4a42, 0xd8d0c0][v], 0x3a2a20, TEAM_A); for (const dx of [-0.065, 0.045]) for (const s of [-1, 1]) g.box(0.026, 0.026, 0.026, dx, 0, s * 0.018, SOCK[(dx > 0 ? 0 : 2) + (s > 0 ? 1 : 0)]); const r = folk({ ...K, fan: undefined }, g, 0, 0, PI / 2, 0xaab4c0, { sit: true, y: 0.148, legs: 0x8a94a0, R: [0.04, 0.1, 0.08] }); helm(r, 0.09, 0xb8c0ca, true); r.tube([0.04, 0.23, -0.06], [0.04, 0.24, 0.2], 0.007, 0xe8dcc0, false, 4); r.ball(0.03, 0.04, 0.24, 0.21, WHITE, false, 1, 1, 1.3); }
  { const g = f.sub(0.72, 0.8, -0.7); g.cyl(0.04, 0.045, 0.06, 7, 0, 0, 0.07, C.wood); g.ball(0.05, 0, 0.078, 0.07, SOCK[2], false, 1.25, 0.5, 0.95, 1); g.box(0.09, 0.02, 0.04, 0, 0.1, 0.07, 0x4a4e58); hush(K, g, 0, -0.02, 0, 0xd8c8b0, 3, { apron: 0x6a4630, bald: true, beard: [0x5a3a26, 0.03], R: [0.03, 0.2, 0.05], work: { s: 1, amp: 0.5, freq: 1.0, tool: (h, a) => { h.tube(a, [a[0], a[1] + 0.02, a[2] + 0.06], 0.005, C.wood, false, 4); h.ball(0.026, a[0], a[1] + 0.022, a[2] + 0.07, WHITE, false, 1.3, 1, 1); } } }); }
  // la cour : le puits, le foin ; les tours et leurs tas ; derrière, la poterne et deux arbres
  { const g = f.sub(-0.54, -0.42); g.wall(0.06, 0.066, 0.07, 8, 0, 0, 0, W.trim); g.add(new THREE.CircleGeometry(0.056, 8).rotateX(-PI / 2), 0, 0.06, 0, WATER); for (const s of [-1, 1]) g.shell('tb', 0.012, 0.17, 0.012, s * 0.055, 0.03, 0, C.wood); g.gable(0.16, 0.05, 0.1, 0, 0.19, 0, W.roof); } f.cup(0.09, 0.05, 0.12, 7, 0.56, 0, -0.16, 0xe0bc62);
  postern(f, W); for (const [x, z, k] of [[-0.2, -0.92, 1], [0.6, -0.95, 2], [-0.92, 0.55, 3], [0.94, 0.68, 4], [0.5, 0.95, 5]]) tuft(f, x, z, k);
  for (const s of [-1, 1]) f.box(0.034, 0.05, 0.034, s * 0.2, KH + 0.1, KZ + 0.2, 0xffc868, true);
  for (const s of [-1, 1]) { f.box(0.012, 0.03, 0.012, s * 0.2, 0.28, TF + 0.145, IRON); f.cone(0.02, 0.055, 5, s * 0.2, 0.31, TF + 0.145, 0xffa040, true); }
  if (K.far) far2(new Lean(K.far()), W, D, PAV, v, path);
}
function far2(f: Lean, W: Dress, D: Hide, PAV: number, v: number, path: V3[]) {
  f.box(1.42, 0.003, 0.94, 0, 0, -0.24, dk(PAV, 0.86)); f.box(0.26, 0.003, 0.36, 0, 0, 0.8, PAV); ward(f, W, true, true); keep(f, W, true); gatehouse(f, W, true); moat(f, W, true); serpent(f, path, GIRTH, 26, 4, D, false); face(at(f, 0.19, KH + 0.13, -0.12, 0.75, 1.35), D, 'dort', true); egg(f, -0.02, KH + 0.06, KZ - 0.02, 0.115, v, true); wing(f, [-0.3, 0.82, -0.28], [[-0.33, 1.1, -0.5], [-0.42, 0.82, -0.6], [-0.41, 0.52, -0.26]], D, false);
  for (const [x, z, c] of [[-0.2, 0.72, TEAM_A], [0.2, 0.74, TEAM_A], [0.36, 0.86, 0xb8343a], [0.02, 0.88, 0x5a8a5a], [0.72, 0.78, 0xd8c8b0]]) blob(f, x, z, 0.04, c); f.shell('b', 0.17, 0.1, 0.07, -0.84, 0.05, 0.8, 0x9a6a42); blob(f, -0.84, 0.8, 0.12, 0xaab4c0); f.shell('tb', 0.02, 0.3, 0.02, -0.56, 0, 0.84, C.wood);
}

// ---------- Âge industriel : le coquetier ----------

/** Le perron du donjon : cinq marches qui descendent vers le jardin */
function steps(f: Lean, W: Dress, n = 4) { for (let k = 0; k < n; k++) f.shell('b', 0.3 + k * 0.05, 0.03 * (n - k), 0.045, 0, 0, KZ + KS / 2 + 0.03 + k * 0.045, dk(W.trim, k % 2 ? 0.94 : 1)); }
/** Parterre à la française : la haie basse, le gravier de couleur, une volute, un cône d'if au milieu */
function parterre(f: Lean, x: number, z: number, w: number, d: number, c: number, v: number, far = false) {
  const g = f.sub(x, z), B = 0x4f8a3e; g.shell('b', w, 0.006, d, 0, 0, 0, dk(c, 1)); for (const s of [-1, 1]) { g.shell('b', w, 0.045, 0.03, 0, 0, s * (d / 2 - 0.015), B); g.shell('b', 0.03, 0.045, d - 0.06, s * (w / 2 - 0.015), 0, 0, dk(B, 0.94)); } if (far) { g.cone(0.06, 0.2, 5, 0, 0, 0, dk(B, 1.1)); return; }
  for (const s of [-1, 1]) { g.add(sector(0.028, 0.045, 0, 0.03, s > 0 ? 0 : PI, s > 0 ? PI * 1.4 : PI * 2.4, 6, 'to'), s * w * 0.27, 0, 0, dk(B, 1.12)); g.ball(0.018, s * w * 0.27, 0.02, 0, [0xe8503f, 0xf08a3a, 0xc86ad0][v]); }
  g.wall(0.006, 0.008, 0.03, 4, 0, 0, 0, C.darkwood); g.cone(0.055, 0.12, 7, 0, 0.02, 0, dk(B, 1.1)); g.ball(0.034, 0, 0.16, 0, dk(B, 1.2), false, 1, 1.25, 1, 0);
}
/** Le petit manège : ce que la quintaine est devenue (la pièce qui tourne) */
function carousel(K: ModelKit, f: Lean, x: number, z: number, a: number, b: number) {
  f.cup(0.19, 0.2, 0.024, 12, x, 0, z, 0xe8dcc0); f.wall(0.202, 0.202, 0.01, 12, x, 0.014, z, C.gold); const piv = f.w(x, 0.02, z), g = f.on(K.turn(piv, [0, 1, 0], 0.55), piv).sub(x, z);
  g.wall(0.024, 0.024, 0.3, 6, 0, 0.02, 0, C.gold); const n = 12; for (let k = 0; k < n; k++) { const u = (k / n) * PI * 2, w = ((k + 1) / n) * PI * 2, A: V3 = [Math.sin(u) * 0.2, 0.31, Math.cos(u) * 0.2], B: V3 = [Math.sin(w) * 0.2, 0.31, Math.cos(w) * 0.2], c = k % 2 ? a : b; facet(g, [A, B, [0, 0.42, 0]], c); facet(g, [[A[0], 0.275, A[2]], [B[0], 0.275, B[2]], B, A], k % 2 ? b : a); if (k % 2) g.box(0.014, 0.014, 0.014, A[0], 0.262, A[2], 0xffd890, true); } g.ball(0.018, 0, 0.43, 0, C.gold);
  for (let k = 0; k < 4; k++) { const q = g.sub(Math.sin(k * PI / 2) * 0.135, Math.cos(k * PI / 2) * 0.135, k * PI / 2), y = 0.05 + (k % 2) * 0.03, c = [0xf8f2e4, 0xd8a05a, 0x6a8ac0, 0xe88aa4][k]; q.tube([0, 0.02, 0], [0, 0.31, 0], 0.004, C.gold, false, 3); q.shell('', 0.09, 0.034, 0.03, 0, y, 0, c); q.shell('', 0.022, 0.05, 0.022, 0.045, y + 0.02, 0, c, false, -0.4); q.shell('', 0.036, 0.018, 0.02, 0.07, y + 0.058, 0, c, false, -0.3); for (const s of [-1, 1]) q.shell('tb', 0.012, 0.035, 0.012, s * 0.032, y - 0.03, 0, dk(c, 0.85)); q.shell('b', 0.034, 0.04, 0.032, -0.005, y + 0.032, 0, [0xe8503f, 0x4a9ad8, 0xf2c23a, 0x5aa86a][k]); q.shell('b', 0.024, 0.026, 0.024, -0.005, y + 0.072, 0, 0xe0b090); q.shell('b', 0.026, 0.01, 0.026, -0.005, y + 0.095, 0, [0x4a3426, 0xd8b060, 0x2a2a2e, 0x8a5a30][k]); }
}
/** Le chemin de la dragonne : enroulée au pied du donjon, le cou par-dessus le jardin jusqu'à la table */
const LEAN = COIL([[0.5, 0.03, 0.16], [0.5, 0.05, 0.0], [0.44, 0.08, -0.12]], [[-0.42, 0.74, -0.06], [-0.5, 0.82, 0.16], [-0.53, 0.72, 0.42], [-0.45, 0.5, 0.62]], 2.1, PI * 3.55, 0.1, 0.62, 11), NECK = (t: number) => (t < 0.22 ? 0.012 + 0.07 * (t / 0.22) : t < 0.66 ? 0.082 : 0.082 - 0.03 * ((t - 0.66) / 0.34));
const DRESS3 = (v: number): Dress => ({ wall: [0xf2e6cc, 0xf4dcc0, 0xe6e4de][v], trim: [0xfcf4e4, 0xfceedc, 0xf6f4f0][v], dark: [0xc8b492, 0xc8a684, 0xb4b4ae][v], roof: [0x48688c, 0x3e786e, 0x565e7c][v], lit: 0xffcf80 });
function table3(f: Lean, v: number, far = false) {
  const n = far ? 7 : 12; f.wall(0.17, 0.19, 0.085, n, 0, 0, 0.76, WHITE); f.add(new THREE.CircleGeometry(0.17, n).rotateX(-PI / 2), 0, 0.085, 0.76, 0xfffcf4); if (!far) f.wall(0.186, 0.193, 0.014, n, 0, 0.008, 0.76, [0x5a8ac0, 0xd86a5a, 0x8a70cc][v]);
  // le coquetier d'argent et son œuf
  const S = 0xc4ccd6; f.wall(0.03, 0.075, 0.022, far ? 6 : 9, 0, 0.085, 0.76, S); f.wall(0.02, 0.024, 0.04, 6, 0, 0.1, 0.76, dk(S, 0.86)); f.wall(0.12, 0.04, 0.08, far ? 6 : 10, 0, 0.135, 0.76, S); if (!far) f.wall(0.127, 0.12, 0.014, 10, 0, 0.213, 0.76, dk(S, 1.12)); egg(f, 0, 0.155, 0.76, 0.115, v, far);
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), W = DRESS3(v), D = HIDE[v], PAV = [0xe4d4b0, 0xe6ccaa, 0xd6d4cc][v];
  f.box(1.42, 0.004, 0.62, 0, 0, -0.42, dk(0x9cc06a, 1)); f.box(1.5, 0.004, 0.26, 0, 0, 0.02, PAV); f.box(0.24, 0.004, 0.5, 0, 0, 0.4, PAV); f.cup(0.27, 0.27, 0.006, 16, 0, 0, 0.74, PAV);
  ward(f, W, false); keep(f, W, false, true); steps(f, W); moat(f, W); f.box(0.2, 0.03, 0.2, 0, 0.004, 0.51, W.trim); { const g = f.sub(0, KZ + KS / 2 + 0.001); g.add(archway(0.062, 0.12), 0, 0.12, 0.003, W.trim); g.add(archway(0.046, 0.115), 0, 0.12, 0.005, W.lit, true); }
  // la dragonne : enroulée au donjon, un ruban à la queue, l'œil rond au-dessus de la table
  serpent(f, LEAN, NECK, 40, 7, D); face(at(f, -0.36, 0.385, 0.7, 1.28, 1.6), D, 'fixe'); wing(f, [-0.33, 0.62, -0.28], [[-0.34, 0.95, -0.5], [-0.46, 0.72, -0.62], [-0.5, 0.46, -0.5], [-0.44, 0.34, -0.26]], D); wing(f, [0.33, 0.52, -0.3], [[0.36, 0.86, -0.54], [0.48, 0.64, -0.6], [0.52, 0.4, -0.46], [0.46, 0.3, -0.24]], D); paw(f, [-0.42, 0.34, 0.0], [-0.4, 0.05, 0.16], 0.036, D);
  for (const s of [-1, 1]) f.ball(0.034, 0.5 + s * 0.035, 0.09, 0.1, 0xe86a9a, false, 1.1, 0.8, 0.5); spade(f, [0.5, 0.03, 0.16], 0.2, D);
  table3(f, v); { const g = f.sub(0, 0.76); for (let k = 0; k < 4; k++) { const a = 0.35 + k * 0.62; g.cup(0.014, 0.01, 0.016, 5, Math.sin(a) * 0.145, 0.086, Math.cos(a) * 0.145, [0x5a8ac0, 0xd86a5a, 0x8a70cc][v]); } for (const [x, z] of [[-0.13, 0.03], [0.11, 0.1]]) { g.wall(0.007, 0.012, 0.05, 5, x, 0.086, z, 0xe8ecf2); g.cone(0.01, 0.03, 4, x, 0.136, z, 0xffc868, true); } g.ball(0.026, -0.1, 0.108, 0.1, 0xe8ecf2, false, 1.1, 0.9, 1); g.tube([-0.12, 0.105, 0.115], [-0.145, 0.125, 0.135], 0.006, 0xe8ecf2, false, 3); }
  // l'invité distrait, debout sur sa chaise, le journal d'une main, la petite cuillère de l'autre
  { const g = f.sub(0.27, 0.8, -1.72); g.shell('b', 0.062, 0.01, 0.06, 0, 0.075, 0, C.darkwood); for (const x of [-1, 1]) for (const z of [-1, 1]) g.shell('tb', 0.009, 0.075, 0.009, x * 0.025, 0, z * 0.024, C.darkwood); for (const x of [-1, 1]) g.shell('b', 0.009, 0.075, 0.009, x * 0.025, 0.085, -0.027, C.darkwood); g.shell('b', 0.058, 0.02, 0.008, 0, 0.14, -0.027, C.darkwood);
    const q = folk(K, g, 0, 0, 0, 0x5a4632, { y: 0.085, legs: 0xc8b48a, hat: 'brim', hatColor: 0xe8d8a8, beard: [0x8a5a30, 0.012, 0.034], L: [-0.03, 0.2, 0.07], R: [0.055, 0.265, 0.05], work: { s: 1, amp: 0.22, freq: 1.1, tool: (h, a) => { h.tube(a, [a[0] - 0.02, a[1] + 0.115, a[2] + 0.075], 0.0055, C.gold, false, 4); h.ball(0.027, a[0] - 0.024, a[1] + 0.135, a[2] + 0.09, C.gold, false, 0.9, 1.3, 0.5, 1); } } }); q.shell('', 0.085, 0.07, 0.004, -0.012, 0.185, 0.078, 0xf6f2e6, false, 0.06); for (let k = 0; k < 3; k++) q.shell('rltbf', 0.06, 0.005, 0.002, -0.012, 0.2 + k * 0.016, 0.075, 0x6a6a70); }
  // la comtesse, les mains sur les joues ; son mari qui s'évente ; le maître d'hôtel et ses mouillettes, qui n'a rien vu
  { const g = folk(K, f, 0.09, 0.53, 0.1, 0xe88aa4, { skirt: 0xe88aa4, hat: 'brim', hatColor: 0xf6e6c8, hair: 0x8a5a30, L: [-0.02, 0.152, 0.024], R: [0.02, 0.152, 0.024], y: 0.034 }); g.wall(0.026, 0.056, 0.07, 8, 0, 0.034, 0, 0xe88aa4); g.wall(0.057, 0.06, 0.012, 8, 0, 0.034, 0, WHITE); } folk(K, f, 0.2, 0.49, -0.35, 0x34405e, { hat: 'top', legs: 0x8a8a94, beard: [0xe8e4dc, 0.03], L: [-0.05, 0.13, 0.05], y: 0.004 });
  { const g = folk(K, f, 0.4, 0.94, -1.05, 0x2c2c34, { step: 0.024, bald: true, L: [-0.04, 0.135, 0.06], R: [0.04, 0.135, 0.06] }); g.plate(0.03, 0.05, 0.004, 0, 0.082, 0.0195, WHITE); g.shell('b', 0.14, 0.008, 0.08, 0, 0.135, 0.085, 0xc4ccd6); for (let k = 0; k < 3; k++) g.shell('b', 0.024, 0.024, 0.085, -0.04 + k * 0.04, 0.143, 0.085, k % 2 ? 0xd89a4a : 0xe6b060, false, 0, 0.12 * (k - 1)); }
  carousel(K, f, -0.73, 0.8, [0x3f74a8, 0xc84a3a, 0x7a5ab4][v], 0xf8f2e2); parterre(f, 0.76, 0.78, 0.36, 0.24, [0xe0b080, 0xe8c8a0, 0xd8b8c8][v], v);
  // le jardinier taille un if en forme d'œuf ; deux ifs au pied des tours, le lierre
  { const g = f.sub(0.6, -0.02); g.wall(0.008, 0.01, 0.06, 4, 0, 0, 0, C.darkwood); g.ball(0.075, 0, 0.13, 0, 0x5a9a48, false, 1, 1.28, 1, 1); folk(K, g, -0.13, 0.05, 1.5, 0x4a7a9a, { hat: 'brim', hatColor: 0xe0c070, apron: 0x6a8a4a, L: [-0.02, 0.14, 0.05], R: [0.02, 0.14, 0.05] }).tube([-0.012, 0.14, 0.05], [0.016, 0.16, 0.1], 0.004, IRON, false, 3); } for (const [x, z] of [[-0.6, 0.05], [0.52, -0.52], [-0.54, -0.54]]) { f.wall(0.007, 0.009, 0.03, 4, x, 0, z, C.darkwood); f.cone(0.05, 0.2, 6, x, 0.02, z, 0x4f8a3e); }
  for (const s of [-1, 1]) { const q = f.sub(s * 0.14, 0.62); q.wall(0.02, 0.028, 0.05, 6, 0, 0, 0, W.trim); q.wall(0.032, 0.018, 0.026, 6, 0, 0.05, 0, W.trim); q.ball(0.032, 0, 0.09, 0, [0xe8503f, 0xf08a3a, 0xc86ad0][v]); }
  { const g = f.sub(0.62, 0.51, -2.2); g.ball(0.026, 0, 0.026, 0, WHITE, false, 1.5, 0.75, 1); g.tube([0.03, 0.03, 0], [0.046, 0.075, 0], 0.006, WHITE, false, 4); g.box(0.02, 0.012, 0.012, 0.054, 0.072, 0, 0xf08a3a); }
  // derrière : la poterne, le lierre, une peintre et sa toile, où l'œuf a l'air bien plus gros
  postern(f, W, 0x5a7a8a); { const g = f.sub(0, TB - 0.048, PI); ivy(g, 0.48, 0.34, 11, 71); ivy(g, -0.12, 0.26, 8, 74); ivy(g, 0.1, 0.38, 11, 77); } { const g = f.sub(-0.18, -0.93, 0.5); folk(K, g, 0, 0, 0, 0x8a5a9a, { skirt: 0x5a4a6a, hat: 'brim', hatColor: 0xe8d8a8, L: [-0.045, 0.1, 0.03], R: [0.03, 0.14, 0.055] }); g.shell('', 0.11, 0.09, 0.006, 0.075, 0.075, 0.085, 0xfaf4e4); g.add(new THREE.CircleGeometry(0.03, 8).scale(1, 1.25, 1).rotateY(PI), 0.075, 0.12, 0.081, EGG[v][1]); for (const x of [-1, 1]) g.tube([0.075 + x * 0.045, 0, 0.1], [0.075 + x * 0.012, 0.2, 0.09], 0.004, C.wood, false, 3); }
  if (K.far) far3(new Lean(K.far()), W, D, PAV, v);
}
function far3(f: Lean, W: Dress, D: Hide, PAV: number, v: number) {
  f.box(1.42, 0.004, 0.62, 0, 0, -0.42, 0x9cc06a); f.box(1.5, 0.004, 0.26, 0, 0, 0.02, PAV); f.box(0.24, 0.004, 0.5, 0, 0, 0.4, PAV); f.cup(0.27, 0.27, 0.006, 8, 0, 0, 0.74, PAV); ward(f, W, false, true); keep(f, W, true); moat(f, W, true); f.shell('b', 0.42, 0.1, 0.1, 0, 0, KZ + KS / 2 + 0.06, W.trim);
  serpent(f, LEAN, NECK, 24, 4, D, false); face(at(f, -0.36, 0.385, 0.7, 1.28, 1.6), D, 'fixe', true); f.ball(0.04, -0.29, 0.54, 0.76, 0xfffdf2); wing(f, [-0.33, 0.62, -0.28], [[-0.34, 0.95, -0.5], [-0.46, 0.72, -0.62], [-0.44, 0.34, -0.26]], D, false); table3(f, v, true); parterre(f, 0.76, 0.78, 0.36, 0.24, 0xe0b080, v, true);
  for (const [x, z, y, c] of [[0.27, 0.8, 0.08, 0x5a4632], [0.09, 0.53, 0.03, 0xe88aa4], [0.2, 0.49, 0, 0x34405e], [0.4, 0.94, 0, 0x2c2c34]]) blob(f, x, z, y, c); f.cup(0.2, 0.2, 0.024, 7, -0.73, 0, 0.8, 0xe8dcc0); f.ball(0.075, 0.6, 0.13, -0.02, 0x5a9a48, false, 1, 1.28, 1);
}

// ---------- Époque moderne : la visite ----------

/** La dragonne dans la file, assise bien droite, la queue rangée derrière elle */
const QUEUE: V3[] = [[-0.9, 0.03, 0.7], [-0.72, 0.045, 0.64], [-0.5, 0.075, 0.68], [-0.33, 0.105, 0.77], [-0.22, 0.15, 0.785], [-0.17, 0.26, 0.78], [-0.17, 0.38, 0.78], [-0.13, 0.48, 0.78]], SIT = (t: number) => (t < 0.62 ? 0.012 + 0.098 * (t / 0.62) : 0.11 - 0.052 * ((t - 0.62) / 0.38));
/** Une longue bannière du musée : l'œuf dans son cadre */
function banner(g: Lean, x: number, y: number, w: number, h: number, c: number, v: number, far = false) { g.plate(w, h, 0.006, x, y, 0.004, c); if (far) return; g.shell('b', w + 0.03, 0.01, 0.012, x, y + h, 0.004, IRON); g.add(new THREE.CircleGeometry(w * 0.3, 10).scale(1, 1.3, 1), x, y + h * 0.55, 0.0085, EGG[v][0]); for (const [a, b] of [[-0.1, 0.62], [0.12, 0.5], [-0.04, 0.42]]) g.add(new THREE.CircleGeometry(w * 0.07, 5), x + a * w, y + h * b, 0.0095, EGG[v][1]); g.plate(w * 0.6, 0.008, 0.003, x, y + h * 0.16, 0.006, WHITE); }
/** La vitrine en haut du donjon : son socle, ses arêtes de lumière, l'œuf sur son coussin */
function glass(f: Lean, y: number, v: number, far = false) {
  const g = at(f, 0, y, KZ), w = 0.13, h = 0.36; g.shell('b', 0.29, 0.05, 0.29, 0, 0, 0, 0x4a3a44); g.shell('rlbfd', 0.26, 0.004, 0.26, 0, 0.05, 0, 0xffe6b0, true); if (!far) { g.wall(0.07, 0.09, 0.03, 8, 0, 0.052, 0, 0xc23a4a); for (const s of [-1, 1]) g.ball(0.012, s * 0.09, 0.065, 0.09, C.gold); } egg(g, 0, 0.066, 0, 0.112, v, far);
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.shell('tb', 0.012, h, 0.012, a * w, 0.05, b * w, 0xdce8f0); for (const s of [-1, 1]) { g.shell('', 0.27, 0.014, 0.014, 0, 0.05 + h, s * w, 0xfff0c8, true); g.shell('', 0.014, 0.014, 0.27, s * w, 0.05 + h, 0, 0xfff0c8, true); }
  // les reflets des vitres : deux bandes claires en biais sur les deux faces qu'on voit
  if (!far) for (const r of [0, PI / 2, PI, -PI / 2]) { const q = g.sub(Math.sin(r) * w, Math.cos(r) * w, r); for (const k of [0, 1]) q.add(new THREE.PlaneGeometry(k ? 0.008 : 0.016, 0.16), -0.07 + k * 0.028, 0.3, 0.004, 0xffffff, false, -0.5); }
}
function booth(f: Lean, x: number, z: number, c: number, far = false) {
  const g = f.sub(x, z, -0.55); g.shell('b', 0.2, 0.2, 0.15, 0, 0, 0, 0xf4efe4); g.shell('b', 0.24, 0.02, 0.2, 0, 0.27, 0, c); if (far) { g.shell('rltbd', 0.16, 0.09, 0.004, 0, 0.1, 0.077, 0xffe0a0, true); g.shell('b', 0.2, 0.07, 0.15, 0, 0.2, 0, 0xf4efe4); return; }
  for (const s of [-1, 1]) g.shell('tb', 0.02, 0.07, 0.15, s * 0.09, 0.2, 0, 0xf4efe4); g.shell('rltb', 0.2, 0.07, 0.01, 0, 0.2, -0.07, 0xf4efe4); g.shell('b', 0.2, 0.05, 0.15, 0, 0, 0.001, c); g.shell('rltbd', 0.16, 0.1, 0.004, 0, 0.1, 0.076, 0x5a4a44); g.shell('rltbd', 0.156, 0.014, 0.004, 0, 0.18, 0.079, 0xffe6b0, true); g.box(0.2, 0.012, 0.05, 0, 0.098, 0.09, C.wood);
  g.shell('b', 0.05, 0.05, 0.004, 0.02, 0.105, 0.08, 0x3a6a8a); g.shell('b', 0.03, 0.03, 0.006, 0.02, 0.15, 0.08, 0xf0c8a4); g.shell('b', 0.036, 0.012, 0.008, 0.02, 0.176, 0.08, 0x8a5a30);
  for (let k = 0; k < 6; k++) { const a: V3 = [-0.12 + k * 0.04, 0.27, 0.1], b: V3 = [-0.08 + k * 0.04, 0.27, 0.1]; facet(g, [[a[0], 0.225, 0.165], [b[0], 0.225, 0.165], b, a], k % 2 ? c : WHITE); } g.plate(0.17, 0.05, 0.008, 0, 0.29, 0.06, 0xffe0a0, true); for (let k = 0; k < 3; k++) { g.plate(0.036, 0.022, 0.003, -0.05 + k * 0.05, 0.304, 0.065, k === 1 ? c : INK); }
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), W: Dress = { wall: [0xe6dabc, 0xe8d0ae, 0xd4d2ca][v], trim: [0xf4ead2, 0xf6e4c8, 0xe8e6de][v], dark: [0xbcac8a, 0xbc9e7a, 0xa4a49e][v], roof: [0x4e6e96, 0x40786c, 0x5e6684][v], lit: 0xffdc9a }, D = HIDE[v], A = [0xc23a3a, 0x2f6a9a, 0x3f8a5a][v], PAV = [0xd8d0c0, 0xdcccb8, 0xccccc8][v];
  f.box(1.42, 0.004, 0.94, 0, 0, -0.24, dk(PAV, 0.94)); f.box(1.9, 0.004, 0.36, 0, 0, 0.79, PAV); ward(f, W, true); keep(f, W); gatehouse(f, W); moat(f, W); glass(f, KH + 0.04, v);
  { const g = f.sub(0, KZ + KS / 2 + 0.012); banner(g, 0, 0.5, 0.13, 0.36, A, v); } for (const s of [-1, 1]) banner(f.sub(s * 0.47, TF + 0.048), 0, 0.09, 0.09, 0.27, A, v);
  // la dragonne fait la queue : son bob, son appareil photo, son billet
  serpent(f, QUEUE, SIT, 32, 8, D); { const h = at(f, -0.1, 0.49, 0.78, 0.95, 1.5); face(h, D, 'sage'); h.wall(0.042, 0.056, 0.042, 9, 0, 0.118, -0.004, 0xf4ecd2); h.add(new THREE.CircleGeometry(0.042, 9).rotateX(-PI / 2), 0, 0.16, -0.004, 0xf4ecd2); h.wall(0.055, 0.092, 0.022, 9, 0, 0.1, -0.004, dk(0xf4ecd2, 0.93)); h.wall(0.058, 0.058, 0.012, 9, 0, 0.12, -0.004, A); }
  paw(f, [-0.12, 0.33, 0.86], [0.02, 0.29, 0.88], 0.026, D); paw(f, [-0.12, 0.32, 0.7], [0.0, 0.25, 0.7], 0.026, D); paw(f, [-0.22, 0.13, 0.87], [-0.09, 0.03, 0.89], 0.036, D); { const g = at(f, 0.05, 0.27, 0.885, 0.75); g.shell('', 0.075, 0.045, 0.004, 0, 0.01, 0, 0xfff0b0); g.plate(0.03, 0.01, 0.002, -0.012, 0.028, 0.003, A); g.shell('rltbf', 0.03, 0.01, 0.002, 0, 0.028, -0.003, A); }
  wing(f, [-0.25, 0.34, 0.7], [[-0.33, 0.46, 0.64], [-0.42, 0.33, 0.63], [-0.4, 0.2, 0.65]], D); { const g = at(f, -0.055, 0.2, 0.8, 1.2); g.shell('', 0.07, 0.045, 0.03, 0, 0, 0, INK); g.add(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 7).rotateX(PI / 2), 0, 0.022, 0.024, 0x6a7280); g.tube([-0.03, 0.045, 0], [-0.045, 0.17, -0.05], 0.004, A, false, 3); g.tube([0.03, 0.045, 0], [0.045, 0.17, -0.05], 0.004, A, false, 3); }
  // devant elle, une famille et un étudiant ; derrière, celui qui regarde sa montre ; les cordons de la file
  booth(f, 0.77, 0.76, A); { const g = folk(K, f, 0.56, 0.84, 1.7, 0x3a7ab0, { hat: 'cap', hatColor: A, L: [-0.05, 0.16, 0.02], R: [0.05, 0.12, 0.05] }); folk({ ...K, fan: undefined }, g, 0, 0, 0, 0xf2c23a, { sit: true, y: 0.184, L: [-0.045, 0.31, 0.02], R: [0.045, 0.31, 0.02], legs: 0x5a7ab0 }); } folk(K, f, 0.43, 0.82, 1.5, 0xd86a8a, { long: true, hair: 0xd8b060, skirt: 0x5a6a9a }); { const g = folk(K, f, 0.27, 0.83, -0.5, 0x5a9a6a, { look: { amp: 0.5, freq: 0.7 }, L: [-0.03, 0.12, 0.05] }); g.shell('b', 0.05, 0.065, 0.03, 0, 0.07, -0.032, 0xe88a3a); }
  folk(K, f, -0.6, 0.83, 1.4, 0x8a6ab0, { L: [-0.01, 0.135, 0.05], R: [0.045, 0.1, 0.02], hat: 'brim', hatColor: 0xe8d8a8 }); for (let k = 0; k < 4; k++) { const x = -0.02 + k * 0.2, z = 0.955; f.wall(0.006, 0.006, 0.085, 4, x, 0, z, C.gold); f.ball(0.011, x, 0.09, z, C.gold); if (k < 3) { f.tube([x, 0.08, z], [x + 0.1, 0.05, z], 0.005, A, false, 3); f.tube([x + 0.1, 0.05, z], [x + 0.2, 0.08, z], 0.005, A, false, 3); } }
  // l'atelier des petits chevaliers : la quintaine aux coussins et la charge à dada
  quintain(K, f, -0.62, 0.95, 0x5ab0e0); { const g = folk(K, f, -0.86, 0.9, 1.2, 0xe8503f, { step: 0.024, L: [-0.02, 0.09, 0.05], R: [0.045, 0.11, 0.04] }); helm(g, 0, 0xc8ccd4, true); g.tube([0.045, 0.11, -0.03], [0.03, 0.12, 0.17], 0.008, 0x5ab0e0, false, 4); g.tube([0, 0.02, -0.05], [0, 0.1, 0.06], 0.005, C.wood, false, 3); g.box(0.022, 0.035, 0.05, 0, 0.09, 0.07, 0xc89a5a); }
  // en haut : une visiteuse et son téléphone, le gardien qui dort sur sa chaise ; dans la cour, le groupe et sa guide au parapluie
  folk(K, f, 0.17, KZ + 0.18, -2.3, 0xf0a03a, { y: KH + 0.04, L: [-0.012, 0.15 + KH, 0.05], R: [0.012, 0.15 + KH, 0.05], long: true }); { const g = at(f, -0.17, KH + 0.04, KZ + 0.17, 0.4); g.shell('b', 0.055, 0.008, 0.05, 0, 0.05, 0, 0x6a4a34); g.shell('tb', 0.05, 0.05, 0.045, 0, 0, 0, 0x5a4030); folk({ ...K, fan: undefined }, g, 0, 0, 0, 0x2c3a5a, { sit: true, y: 0.058, hat: 'cap', hatColor: 0x2c3a5a }); }
  { const g = folk(K, f, 0.5, -0.1, -0.8, 0x2f8a8a, { R: [0.05, 0.24, 0.02] }); g.tube([0.05, 0.22, 0.02], [0.05, 0.34, 0.02], 0.004, INK, false, 3); g.cone(0.055, 0.03, 7, 0.05, 0.32, 0.02, A); } for (const [x, z, c, r] of [[0.42, 0.06, 0xe8d06a, 2.4], [0.56, 0.08, 0xd87a9a, 2.9]]) folk(K, f, x, z, r, c, { hat: 'cap', hatColor: dk(c, 0.7) });
  for (const [x, z] of [[-0.56, -0.1], [-0.55, -0.5]]) { f.shell('b', 0.09, 0.05, 0.09, x, 0, z, W.trim); f.ball(0.065, x, 0.1, z, 0x5a9a48, false, 1, 1.2, 1); } for (const s of [-1, 1]) f.box(0.03, 0.05, 0.03, s * 0.2, 0.3, TF + 0.15, 0xffe0a0, true);
  // derrière : la sortie, et le resquilleur qui passe par le mur, une corde et trois caisses
  postern(f, W, A); { const g = f.sub(-0.2, TB - 0.12); g.shell('b', 0.1, 0.08, 0.1, 0, 0, 0, 0xb08a5a); g.shell('b', 0.08, 0.06, 0.08, 0.1, 0, -0.01, 0xa07c50); g.shell('b', 0.07, 0.05, 0.07, 0.005, 0.08, 0, 0xc49a68); folk(K, g, 0, 0, 0.1, 0x3a4a3a, { y: 0.13, step: 0.02, hat: 'cap', hatColor: 0x2a2a30, L: [-0.014, 0.315, 0.035], R: [0.014, 0.285, 0.035] }); g.tube([0, 0.2, 0.05], [0, WH + 0.03, 0.055], 0.005, ROPE, false, 4); g.shell('b', 0.04, 0.012, 0.06, 0, WH + 0.02, 0.07, IRON); }
  if (K.far) far4(new Lean(K.far()), W, D, PAV, A, v);
}
function far4(f: Lean, W: Dress, D: Hide, PAV: number, A: number, v: number) {
  f.box(1.42, 0.004, 0.94, 0, 0, -0.24, dk(PAV, 0.94)); f.box(1.9, 0.004, 0.36, 0, 0, 0.79, PAV); ward(f, W, true, true); keep(f, W, true); gatehouse(f, W, true); moat(f, W, true); glass(f, KH + 0.04, v, true); banner(f.sub(0, KZ + KS / 2 + 0.012), 0, 0.5, 0.13, 0.36, A, v, true); for (const s of [-1, 1]) banner(f.sub(s * 0.47, TF + 0.048), 0, 0.09, 0.09, 0.27, A, v, true);
  serpent(f, QUEUE, SIT, 14, 5, D, false); { const h = at(f, -0.1, 0.49, 0.78, 0.95, 1.5); face(h, D, 'sage', true); h.wall(0.03, 0.085, 0.055, 6, 0, 0.1, 0, 0xf4ecd2); } booth(f, 0.77, 0.76, A, true); for (const [x, z, y, c] of [[0.56, 0.84, 0, 0x3a7ab0], [0.43, 0.82, 0, 0xd86a8a], [0.27, 0.83, 0, 0x5a9a6a], [-0.6, 0.83, 0, 0x8a6ab0], [-0.86, 0.9, 0, 0xe8503f], [0.17, KZ + 0.18, KH + 0.04, 0xf0a03a], [0.5, -0.1, 0, 0x2f8a8a]]) blob(f, x, z, y, c); f.shell('tb', 0.02, 0.3, 0.02, -0.62, 0, 0.95, C.wood);
}

// ---------- Futur : l'éclosion ----------

/** Le bas de la coquille, ses dents tout autour ; `up` : le haut, retourné, que le petit porte en chapeau */
function shard(f: Lean, x: number, y: number, z: number, r: number, v: number, up = false) {
  const g = at(f, x, y, z), n = 9, e = up ? -1 : 1, P = (k: number, u: number): V3 => { const a = (k / n) * PI * 2, s = Math.cos(u) * r; return [Math.sin(a) * s, e * (Math.sin(u) * r * 1.2), Math.cos(a) * s]; };
  for (let k = 0; k < n; k++) { const q: [V3[], number][] = [[[P(k, -1.35), P(k + 1, -1.35), P(k + 1, -0.65), P(k, -0.65)], 1.02], [[P(k, -0.65), P(k + 1, -0.65), P(k + 1, 0), P(k, 0)], 1], [[P(k, 0), P(k + 1, 0), P(k + 0.5, up ? 0.2 : 0.34)], 0.96]]; for (const [m, c] of q) { const w = up ? [...m].reverse() : m; facet(g, w, dk(EGG[v][0], c)); facet(g, [...w].reverse(), dk(EGG[v][0], 0.82)); } if (k % 2 === 0) { const u = -0.32, a = ((k + 0.5) / n) * PI * 2, s = Math.cos(u) * r * 1.0; g.add(new THREE.CircleGeometry(r * 0.17, 6), Math.sin(a) * s, e * Math.sin(u) * r * 1.2 - (up ? 0.0 : 0), Math.cos(a) * s, EGG[v][1], false, 0, 0, a); } }
}
/** Un cœur de lumière, tourné de `ry` */
function heart(f: Lean, x: number, y: number, z: number, s: number, ry: number, c: number) { const g = at(f, x, y, z, ry, s); for (const e of [-1, 1]) g.add(new THREE.CircleGeometry(0.025, 8), e * 0.0175, 0.0175, 0, c, 'neon'); g.add(new THREE.CircleGeometry(0.0425, 3, -PI / 2), 0, -0.004, 0.0005, c, 'neon'); }
/** Le toit d'une tour, soufflé en l'air : `a` son inclinaison autour de `axis`, l'anneau de lumière dessous */
function blown(q: Parts, g: Lean, x: number, y: number, z: number, r: number, c: number, axis: V3, a: number, neon: number) { tilt(q, g.w(x, y, z), axis, a, () => { cap(g, x, y, z, r, c, 9, 0); g.add(new THREE.CircleGeometry(r * 1.2, 9).rotateX(PI / 2), x, y - 0.013, z, neon, 'neon'); const e = r * 2.7; g.sub(x, z).wall(0.004, 0.005, 0.12, 3, 0, y + e - 0.02, 0, IRON); g.box(0.09, 0.05, 0.004, x + 0.047, y + e + 0.05, z, TEAM_FLAG); }); }
/** Le mobile de berceau : la quintaine devenue jouet (la pièce qui tourne) */
function mobile(K: ModelKit, f: Lean, x: number, z: number, neon: number) {
  f.cup(0.06, 0.07, 0.02, 8, x, 0, z, WHITE); f.wall(0.008, 0.012, 0.36, 5, x, 0.02, z, 0xc8ccd6); f.wall(0.071, 0.071, 0.008, 8, x, 0.008, z, neon, 'neon'); const piv = f.w(x, 0.38, z), g = f.on(K.turn(piv, [0, 1, 0], 0.5), piv).sub(x, z); g.ball(0.02, 0, 0.385, 0, C.gold);
  for (const a of [0, PI / 2]) g.sub(0, 0, a).box(0.3, 0.01, 0.012, 0, 0.375, 0, 0xc8ccd6); for (let k = 0; k < 4; k++) { const q = g.sub(Math.sin((k * PI) / 2) * 0.145, Math.cos((k * PI) / 2) * 0.145, (k * PI) / 2), y = 0.25 - (k % 2) * 0.03; q.tube([0, 0.375, 0], [0, y + 0.03, 0], 0.003, 0xe8ecf2, false, 3); if (k === 0) { q.shell('', 0.06, 0.028, 0.024, 0, y, 0, WHITE); q.shell('', 0.018, 0.038, 0.018, 0.03, y + 0.012, 0, WHITE, false, -0.4); q.shell('', 0.028, 0.014, 0.015, 0.046, y + 0.042, 0, WHITE); for (const s of [-1, 1]) q.shell('t', 0.01, 0.024, 0.01, s * 0.02, y - 0.022, 0, 0xc8ccd6); } else if (k === 1) { q.ball(0.032, 0, y, 0, 0xffd24a, 'neon'); } else if (k === 2) { q.shell('', 0.034, 0.05, 0.034, 0, y - 0.02, 0, 0xe8a0b8); q.cone(0.03, 0.03, 4, 0, y + 0.03, 0, 0x6a9ad8); } else { q.ball(0.026, 0, y, 0, WHITE, false, 1.3, 0.9, 1); q.ball(0.014, 0.034, y + 0.008, 0, 0x4a4a54); } }
}
/** Le biberon géant sur son chariot volant */
function bottle(f: Lean, x: number, z: number, ry: number, neon: number) { const g = f.sub(x, z, ry); g.shell('b', 0.17, 0.018, 0.13, 0, 0.055, 0, 0xc8ccd6); g.shell('', 0.14, 0.01, 0.1, 0, 0.042, 0, neon, 'neon'); g.wall(0.05, 0.05, 0.12, 9, 0, 0.073, 0, WHITE); g.wall(0.0505, 0.0505, 0.035, 9, 0, 0.165, 0, 0xdcecf4); g.wall(0.038, 0.05, 0.02, 9, 0, 0.2, 0, 0xdcecf4); g.cup(0.044, 0.044, 0.026, 9, 0, 0.22, 0, 0x5a9ad8); g.cup(0.012, 0.03, 0.032, 7, 0, 0.246, 0, 0xe8a47a); g.ball(0.014, 0, 0.282, 0, 0xe8a47a); for (let k = 0; k < 4; k++) g.shell('rltbd', 0.02, 0.004, 0.002, 0.018, 0.09 + k * 0.022, 0.049, 0x5a9ad8); }
/** L'éternuement : trois langues de feu l'une dans l'autre et des paillettes */
function sneeze(f: Lean, o: V3, ry: number, k: number, neon: number, far = false) {
  const g = at(f, o[0], o[1], o[2], ry, k); for (const [r, L, c] of far ? [[0.1, 0.4, 0xff8a3a]] : [[0.1, 0.4, 0xff7a2a], [0.075, 0.44, 0xffb43a], [0.045, 0.47, 0xfff0a0]]) { g.add(new THREE.ConeGeometry(r, L * 0.62, far ? 6 : 8, 1, true).rotateX(-PI / 2), 0, 0, L * 0.31, c, 'neon'); g.add(new THREE.ConeGeometry(r, L * 0.38, far ? 6 : 8, 1, true).rotateX(PI / 2), 0, 0, L * 0.81, c, 'neon'); }
  if (!far) for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.09 + H(i, 5) * 0.09, z = 0.16 + H(i, 6) * 0.4; g.ball(0.011 + H(i, 7) * 0.008, Math.sin(a) * d, Math.cos(a) * d, z, [neon, 0xffd24a, 0xff7ab8][i % 3], 'neon'); }
}
const HATCH = COIL([[0.5, 0.02, 0.56], [0.47, 0.2, 0.42], [0.43, 0.49, 0.29], [0.42, 0.42, 0.12]], [[-0.34, 0.98, 0.02], [-0.42, 1.12, -0.02], [-0.42, 1.24, -0.06]], 1.0, 4 * PI - 0.95);
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), N = [0x5fe8d0, 0xffa85a, 0xc08aff][v], W: Dress = { wall: [0xeee6d6, 0xf2e2d0, 0xe2e2e8][v], trim: [0xfaf6ec, 0xfcf0e4, 0xf4f4f8][v], dark: [0xb8b0a0, 0xc0a890, 0xa4a6b2][v], roof: [0x4a7aa8, 0x3f8a80, 0x6a6ea8][v], lit: N, glow: 'neon' }, D = HIDE[v], PAV = [0xdcdcd8, 0xe4dcd0, 0xd8d8e0][v];
  f.box(1.42, 0.004, 0.94, 0, 0, -0.24, PAV); f.box(1.86, 0.004, 0.34, 0, 0, 0.79, PAV); f.box(1.86, 0.004, 0.012, 0, 0.003, 0.955, N, 'neon'); ward(f, W, true, false, true); keep(f, W); gatehouse(f, W); moat(f, W);
  // le petit sort de l'œuf et éternue : la coquille, la tête et son chapeau, les ailes toutes neuves
  const y = KH + 0.04, B: Hide = { ...D, top: dk(D.top, 1.22), back: dk(D.top, 1) }; shard(f, 0, y + 0.16, KZ, 0.15, v); { const g = at(f, 0, y + 0.1, KZ, 1.42); g.wall(0.06, 0.085, 0.16, 8, 0, 0, 0, B.top); g.add(new THREE.CircleGeometry(0.05, 7).scale(1, 1.4, 1), 0, 0.09, 0.077, B.belly); const h = at(g, 0, 0.15, 0.03, 0, 1.45); face(h, B, 'atchoum'); shard(h, 0.0, 0.14, -0.03, 0.075, v, true); for (const s of [-1, 1]) { wing(g, [s * 0.06, 0.13, -0.05], [[s * 0.14, 0.3, -0.12], [s * 0.25, 0.22, -0.14], [s * 0.22, 0.09, -0.12]], B, false); g.ball(0.026, s * 0.1, 0.09, 0.09, B.top, false, 1, 0.8, 1.2); } sneeze(h, [0, 0.035, 0.14], 0, 0.95, N); }
  K.smoke(...f.w(0.62, 1.34, KZ + 0.08), 1);
  // les quatre toits s'envolent : trois dérivent doucement, les robots retiennent le quatrième par une corde
  { const piv = f.w(0, 1, -0.24), q = K.sway(piv, [0, 1, 0], 0.045, 0.35), g = f.on(q, piv); blown(q, g, -TX - 0.02, 1.16, TB, TR, W.roof, [0.3, 0, 1], 0.3, N); blown(q, g, TX + 0.02, 1.24, TB, TR, W.roof, [0.4, 0, -1], 0.36, N); blown(q, g, -TX - 0.03, 1.13, TF, TR, W.roof, [-0.5, 0, 1], 0.42, N); }
  blown(p, f, TX + 0.02, 0.98, TF + 0.02, TR, W.roof, [0.6, 0, -0.7], 0.42, N); { const a: V3 = [0.68, 0.94, 0.44], b: V3 = [0.42, 0.13, 0.86]; f.tube(a, b, 0.006, ROPE, false, 4); f.ball(0.014, ...a, C.gold); for (const [t, c] of [[1, TEAM_A], [1.22, TEAM_B]] as [number, number][]) { const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; bot(f, x + 0.01, 0, z + 0.03, 2.6, c, N, { L: [0.0, 0.1, 0.055], R: [0.03, 0.12, 0.05] }); } f.tube(b, [0.36, 0.09, 0.95], 0.006, ROPE, false, 4); }
  // la mère, ravie, et ses cœurs
  serpent(f, HATCH, GIRTH, 44, 7, D); face(at(f, -0.4, 1.23, -0.05, 1.15, 1.45), D, 'ravie'); heart(f, -0.36, 1.52, 0.02, 1.7, 0.6, 0xff6a9a); heart(f, -0.2, 1.62, 0.02, 1.1, 0.6, 0xff6a9a); wing(f, [-0.3, 0.82, -0.28], [[-0.36, 1.14, -0.52], [-0.46, 0.84, -0.6], [-0.46, 0.6, -0.46], [-0.42, 0.52, -0.26]], D); wing(f, [0.3, 0.72, -0.3], [[0.36, 1.02, -0.52], [0.45, 0.76, -0.56], [0.46, 0.56, -0.42], [0.43, 0.5, -0.24]], D); paw(f, [-0.33, 0.9, -0.02], [-0.16, KH + 0.09, -0.06], 0.034, D);
  // le mobile de berceau, le biberon géant et son infirmière, la foule qui applaudit ; deux visiteurs plongent sur les tours sans toit
  mobile(K, f, -0.62, 0.83, N); bottle(f, -0.2, 0.82, 0.4, N); { const g = bot(f, -0.34, 0, 0.87, 1.2, WHITE, N, { L: [-0.02, 0.09, 0.08], R: [0.04, 0.09, 0.08] }); g.plate(0.02, 0.006, 0.003, 0, 0.152, 0.019, 0xe8503f); g.plate(0.006, 0.02, 0.003, 0, 0.145, 0.019, 0xe8503f); }
  for (const [x, z, a, c, o] of [[0.04, 0.88, 3.0, 0xf0a03a, { L: [-0.05, 0.21, 0.02], R: [0.05, 0.21, 0.02] }], [0.16, 0.8, 3.4, 0x8a5ad0, { L: [-0.03, 0.17, 0.05], R: [0.0, 0.17, 0.055], long: true }], [-0.84, 0.86, 2.3, 0x3a9ad0, { R: [0.05, 0.21, 0.02] }], [0.84, 0.82, -2.7, 0xe8607a, { L: [-0.05, 0.21, 0.02], R: [0.05, 0.21, 0.02] }]] as [number, number, number, number, FolkO][]) folk(K, f, x, z, a, c, o);
  folk(K, f, -TX, TF, 0.7, 0xf2c23a, { y: 0.68 + 0.075, L: [-0.02, 0.93, 0.02], R: [0.02, 0.93, 0.02] }); folk(K, f, TX, TB, 0.5, 0x4ac0a0, { y: 0.82 + 0.075, L: [-0.05, 1.1, 0.0], R: [0.05, 1.1, 0.0] });
  // les fanions de naissance entre les tours, les arbres de la cour
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x0 = s * (0.3 + k * 0.055), dip = Math.sin(((k + 0.5) / 6) * PI) * 0.03, c = [N, 0xffd24a, 0xff7ab8][k % 3]; facet(f, [[x0, WH - 0.03 - dip, TF + 0.052], [x0 + 0.018, WH - 0.075 - dip, TF + 0.052], [x0 + 0.036, WH - 0.03 - dip, TF + 0.052]].reverse() as V3[], c, 'neon'); }
  for (const [x, z] of [[-0.56, -0.1], [-0.55, -0.5], [0.56, -0.5]]) { f.wall(0.05, 0.06, 0.05, 7, x, 0, z, W.trim); f.ball(0.07, x, 0.11, z, 0x5fae78, false, 1, 1.1, 1); }
  // derrière : la poterne, et le robot de service qui sort déjà les couches
  postern(f, W, N); { const g = f.sub(-0.02, -0.9); bot(g, 0.12, 0, 0.0, 2.6, WHITE, N, { L: [-0.02, 0.09, 0.07], R: [0.04, 0.09, 0.07] }); g.ball(0.05, 0.165, 0.1, -0.075, WHITE, false, 1, 0.85, 1); for (const [x, z, k] of [[-0.06, 0.01, 1.2], [-0.17, 0, 1], [-0.11, -0.05, 0.9]]) { g.ball(0.055 * k, x, 0.045 * k, z, dk(WHITE, 0.92 + k * 0.05), false, 1, 0.85, 1); g.box(0.014, 0.02, 0.014, x, 0.085 * k, z, N); } }
  if (K.far) far5(new Lean(K.far()), W, D, PAV, N, v);
}
function far5(f: Lean, W: Dress, D: Hide, PAV: number, N: number, v: number) {
  f.box(1.42, 0.004, 0.94, 0, 0, -0.24, PAV); f.box(1.86, 0.004, 0.34, 0, 0, 0.79, PAV); ward(f, W, true, true, true); keep(f, W, true); gatehouse(f, W, true); moat(f, W, true); serpent(f, HATCH, GIRTH, 24, 4, D, false); face(at(f, -0.4, 1.23, -0.05, 1.15, 1.45), D, 'ravie', true);
  f.wall(0.15, 0.09, 0.17, 6, 0, KH + 0.04, KZ, EGG[v][0]); f.cyl(0.05, 0.08, 0.26, 5, 0, KH + 0.06, KZ, dk(D.top, 1.22)); face(at(f, 0.03, KH + 0.28, KZ, 1.42, 1.45), D, 'ravie', true); sneeze(f, [0.23, KH + 0.33, KZ + 0.03], 1.42, 1.38, N, true); wing(f, [-0.3, 0.82, -0.28], [[-0.36, 1.14, -0.52], [-0.46, 0.84, -0.6], [-0.42, 0.52, -0.26]], D, false);
  tilt(f.p, f.w(TX + 0.02, 0.98, TF + 0.02), [0.6, 0, -0.7], 0.42, () => f.wall(0, TR * 1.38, TR * 2.7, 6, TX + 0.02, 0.98, TF + 0.02, W.roof)); f.wall(0.05, 0.05, 0.2, 6, -0.2, 0.05, 0.82, WHITE); f.shell('tb', 0.02, 0.36, 0.02, -0.62, 0, 0.83, 0xc8ccd6); for (const [x, z, c] of [[0.04, 0.88, 0xf0a03a], [0.16, 0.8, 0x8a5ad0], [-0.84, 0.86, 0x3a9ad0], [0.84, 0.82, 0xe8607a], [0.42, 0.88, TEAM_A], [0.37, 0.95, TEAM_B]]) blob(f, x, z, 0, c);
}
export function castleModel(p: Parts, age: number, K: ModelKit, v: number) { [age2, age3, age4, age5][Math.max(2, Math.min(5, age)) - 2](p, K, v % 3); }
