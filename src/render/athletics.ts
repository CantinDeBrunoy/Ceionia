import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, IRON, ladder } from './maquette';
import { folk, type FolkO } from './barber';
import { lampPost, tree } from './police';
import { backPlate, backWin, ground, paving, tufts } from './stable';
import { crowd, digits, loftOn, pawn, taken, type Seat } from './football';
import { TEAM_A, TEAM_B, TEAM_EMBLEM, TEAM_FLAG, team } from './teamPaint';

/**
 * Le stade d'athlétisme (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 14g, 25 déc. 2026), âges 3 à 5, de -1,5 à
 * 1,5, l'entrée vers +z. La course (`shows/race.ts`) se court par-dessus : la piste, ses six couloirs, sa ligne et sa hauteur
 * sont ceux de son `TRACKS.big`, le milieu de la pelouse reste libre pour le podium, les coureurs sortent de la porte percée
 * dans le soubassement de la tribune, et les écharpes de la course se lèvent aux places de `trackSeats`.
 * - Âge industriel, les chapeaux : la Belle Époque au premier rang, chaque dame ayant voulu dépasser sa voisine. Derrière,
 *   personne ne voit la course.
 * - Époque moderne, la chaussure à pointes : le toit de la tribune est une chaussure de course géante, plantée sur ses pointes.
 *   Il faut une équipe pour nouer le lacet.
 * - Âge futuriste, le saut : un saut en longueur décomposé en huit silhouettes de lumière, qui enjambe tout le stade.
 */
const WHITE = 0xf6f4ee, LIT = 0xffe2a0, INK = 0x26262e, GOLD = 0xe8b84a;

/** Un figurant dont les mains se donnent depuis ses pieds, où qu'il soit perché */
const person = (K: ModelKit, f: Lean, x: number, z: number, ry: number, body: number, o: FolkO = {}): Lean => { const y = o.y ?? 0, m = (q?: V3): V3 | undefined => q && [q[0], q[1] + y, q[2]]; return folk(K, f, x, z, ry, body, { ...o, L: m(o.L), R: m(o.R) }); };

// ---------- la piste ----------

/** La piste de la course : son centre (z), les demi-axes de son bord intérieur, la largeur d'un couloir, l'abscisse de la ligne */
const CZ = -0.08, RX = 0.94, RZ = 0.54, LANE = 0.043, LINE = 0.5, OUT = 6 * LANE + 0.042;
/** Un point à la distance `d` au dehors du bord intérieur, à l'angle `t` (0 vers +x, PI / 2 vers +z) */
const off = (d: number, t: number): [number, number] => [(RX + d) * Math.cos(t), CZ + (RZ + d) * Math.sin(t)];
/** Surface tendue le long de la piste : le profil donne (distance au bord intérieur, hauteur), voir `loft` */
const bend = (f: Lean, n: number, t0: number, t1: number, prof: (u: number) => [number, number][], color: number | ((j: number, i: number) => number | null), glow: Glow = false, back = false) =>
  loftOn((d, y, t) => { const [x, z] = off(d, t); return f.w(x, y, z); }, f.p, n, t0, t1, prof, color, glow, back);
/** Le départ du couloir `k` : décalé de ce que son tour a de plus long que celui du premier */
function startAt(k: number): number {
  const d = (k + 0.5) * LANE, len = (e: number) => { let L = 0; for (let i = 0; i < 128; i++) { const a = off(e, (i / 128) * 2 * PI), b = off(e, ((i + 1) / 128) * 2 * PI); L += Math.hypot(b[0] - a[0], b[1] - a[1]); } return L; };
  let t = Math.acos(LINE / (RX + d)), left = len(d) - len(LANE / 2); while (left > 0) { const a = off(d, t), b = off(d, t + 0.01); left -= Math.hypot(b[0] - a[0], b[1] - a[1]); t += 0.01; } return t;
}
function track(f: Lean, o: { c: number; line: number; a: number; b: number; kerb: number; lit: Glow; lineLit?: Glow }, far = false) {
  const n = far ? 24 : 48; f.add(new THREE.CircleGeometry(1, n).rotateX(-PI / 2).scale(RX + 0.004, 1, RZ + 0.004), 0, 0.007, CZ, o.a, o.lit);
  for (let k = 0; k < 9; k += 2) { const x0 = -0.9 + k * 0.2, x1 = x0 + 0.2, z = (x: number) => 0.5 * Math.sqrt(Math.max(0, 1 - (x / 0.901) ** 2)), m = (x0 + x1) / 2; for (const [a, b] of [[x0, m], [m, x1]]) quad(f.p, f.w(a, 0.0085, CZ + z(a)), f.w(b, 0.0085, CZ + z(b)), f.w(b, 0.0085, CZ - z(b)), f.w(a, 0.0085, CZ - z(a)), o.b, o.lit); }
  bend(f, n, 0, 2 * PI, () => [[0, 0.01], [OUT, 0.01]], o.c, o.lit); bend(f, n, 0, 2 * PI, () => [[OUT, 0.012], [OUT + 0.028, 0.012]], o.kerb);
  for (let k = 0; k < 7; k += far ? 3 : 1) bend(f, n, 0, 2 * PI, () => [[k * LANE - 0.002, 0.0125], [k * LANE + 0.002, 0.0125]], o.line, o.lineLit ?? o.lit);
  if (far) return;
  // l'arrivée à damier, et les départs décalés
  const at = (d: number, x: number): V3 => f.w(x, 0.0135, CZ + (RZ + d) * Math.sqrt(1 - (x / (RX + d)) ** 2));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const d = (i * LANE) / 2, x = LINE - 0.02 + j * 0.02; quad(f.p, at(d, x), at(d + LANE / 2, x), at(d + LANE / 2, x + 0.02), at(d, x + 0.02), (i + j) % 2 ? INK : WHITE, o.lit); }
  for (let k = 1; k < 6; k++) { const t = startAt(k); bend(f, 1, t, t + 0.012, () => [[k * LANE, 0.0135], [(k + 1) * LANE, 0.0135]], o.line, o.lineLit ?? o.lit); }
}

// ---------- les places ----------

/** La tribune droite des âges 3 et 4 : hauteur du premier rang, montée et profondeur d'un rang, demi-largeur */
const BANK = { y: 0.17, rows: 6, dy: 0.05, z: -1.0, dz: 0.08, w: 1.06 };
/** Le croissant de l'âge 5 : d'où à où il court, ses rangs, et son ampleur, nulle aux deux pointes */
const MOON = { t0: PI + 0.05, t1: 2 * PI - 0.05, rows: 6, d: 0.35, dr: 0.082, y: 0.03, dy: 0.062, a: (u: number) => Math.pow(Math.max(0, Math.sin(PI * u)), 0.75) };
/** Les gradins bas des virages, à l'âge 4 */
const SIDE = { d: 0.35, y: 0.02, rows: 3, dr: 0.06, dy: 0.045, half: 0.62 };
const ageOf = (age: number) => Math.min(5, Math.max(3, age));
/** Les chapeaux du premier rang, du plus sage au plus fou : leur rayon et leur place */
const HATS = (() => { const R = [0.06, 0.07, 0.083, 0.1, 0.12, 0.145, 0.175, 0.225]; let x = -1.0; return R.map((r) => { const c = x + r; x = c + r + 0.002; return { r, x: c }; }); })();
/** Les spectateurs du stade d'athlétisme : le modèle les assoit, la course lève leurs écharpes (`trackSpots`) */
export function trackSeats(age: number): Seat[] {
  const a = ageOf(age), out: Seat[] = [];
  if (a === 5) {
    for (let s = 0; s < MOON.rows; s++) { const n = Math.round(34 + s * 3); for (let i = 0; i < n; i++) { const u = (i + 0.5 + (s % 2) * 0.3) / n, k = MOON.a(u); if (k < 0.5) continue; const t = MOON.t0 + u * (MOON.t1 - MOON.t0), [x, z] = off(MOON.d + (s + 0.5) * MOON.dr * k, t); if (Math.abs(x) < 0.17 && s < 3) continue; out.push({ x, y: MOON.y + (s + 1) * MOON.dy * k, z, ry: Math.atan2(-Math.cos(t), -Math.sin(t)), t, tier: 0, row: s, i }); } }
    return out.filter((s) => taken(s, 0.8, 33));
  }
  for (let s = a === 3 ? 1 : 0; s < BANK.rows; s++) for (let i = 0; i < 18; i++) {
    const x = -0.96 + (i + (s % 2) * 0.5) * 0.11, seat = { x, y: BANK.y + s * BANK.dy, z: BANK.z - s * BANK.dz, ry: 0, t: x * 1.4 + 9, tier: 0, row: s, i };
    if (a === 3 && HATS.some((h) => h.r > 0.09 && s <= Math.ceil((h.r - 0.05) / 0.07) && Math.abs(h.x - x) < h.r + 0.02)) continue;
    out.push(seat);
  }
  if (a === 4) for (const m of [0, PI]) for (let s = 0; s < SIDE.rows; s++) for (let i = 0; i < 11; i++) { const t = m + ((i + 0.5 + (s % 2) * 0.4 - 0.2) / 11 - 0.5) * 2 * SIDE.half, [x, z] = off(SIDE.d + (s + 0.5) * SIDE.dr, t); out.push({ x, y: SIDE.y + (s + 1) * SIDE.dy, z, ry: Math.atan2(-Math.cos(t), -Math.sin(t)), t, tier: 1, row: s, i: i + (m ? 20 : 0) }); }
  return out.filter((s) => taken(s, a === 3 ? 0.9 : 0.86, a === 3 ? 11 : 22));
}
/** Les marches de la tribune droite, sur leur soubassement percé de la porte des coureurs */
function bank(f: Lean, seat: (row: number, i: number) => number, n: number, riser: number, wall: number, trim: number) {
  const B = BANK, w = 2 * B.w; f.shell('bdtlr', w, B.y, 0.02, 0, 0, B.z + 0.036, wall); f.plate(w + 0.03, 0.018, 0.012, 0, B.y - 0.012, B.z + 0.05, trim);
  for (let s = 0; s < B.rows; s++) {
    const y = B.y + s * B.dy, z0 = B.z + 0.046 - s * B.dz, z1 = z0 - B.dz; if (s) quad(f.p, f.w(-B.w, y - B.dy, z0), f.w(B.w, y - B.dy, z0), f.w(B.w, y, z0), f.w(-B.w, y, z0), riser);
    for (let i = 0; i < n; i++) { const x0 = -B.w + (i * w) / n, x1 = x0 + w / n; quad(f.p, f.w(x0, y, z0), f.w(x1, y, z0), f.w(x1, y, z1), f.w(x0, y, z1), seat(s, i)); }
  }
  const zb = B.z + 0.046 - B.rows * B.dz, yb = B.y + B.rows * B.dy;
  for (const s of [-1, 1]) { quad(f.p, f.w(s * B.w, 0, B.z + 0.046), f.w(s * B.w, 0, zb), f.w(s * B.w, yb + 0.04, zb), f.w(s * B.w, B.y + 0.05, B.z + 0.046), wall, false, true); f.tube([s * B.w, B.y + 0.05, B.z + 0.046], [s * B.w, yb + 0.04, zb], 0.012, trim, false, 4); }
  quad(f.p, f.w(-B.w, 0, zb), f.w(B.w, 0, zb), f.w(B.w, yb + 0.1, zb), f.w(-B.w, yb + 0.1, zb), wall, false, true); f.shell('b', w + 0.02, 0.02, 0.02, 0, yb + 0.1, zb, trim);
  f.plate(0.42, 0.15, 0.006, -0.02, 0, B.z + 0.048, trim); f.plate(0.37, 0.132, 0.007, -0.02, 0, B.z + 0.05, LIT, true); f.plate(0.012, 0.132, 0.009, -0.02, 0, B.z + 0.05, trim);
}

export function athleticsModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}

/* ------------------------------------------ Âge industriel : les chapeaux ------------------------------------------ */

const ROOF3 = [0x4f7f70, 0x9a4a3e, 0x4a5f82], TRIM3 = [0xf4efe2, 0xf6f0e4, 0xeef0f2];
const DRESS = [0xe8b8c0, 0xb8cfe4, 0xf0dca0, 0xc4b0dc, 0xb4d8b4, 0xe89a8a, 0x8ab0cc, 0xf2e4ec];
/** Une plume d'autruche, de `a` vers `b`, qui retombe au bout */
function plume(g: Lean, a: V3, b: V3, r: number, c: number) {
  const m: V3 = [a[0] + (b[0] - a[0]) * 0.45, b[1] + r * 0.6, a[2] + (b[2] - a[2]) * 0.45]; g.tube(a, m, r * 0.55, c, false, 4); g.tube(m, b, r * 0.7, dk(c, 1.08), false, 4); g.ball(r, b[0], b[1] - r * 0.5, b[2], c, false, 1, 1.25, 1, 0);
}
/** Un chapeau de la Belle Époque, penché vers la piste pour qu'on l'admire. `k` : de zéro, un nœud, à sept, un jardin entier */
function grandHat(f: Lean, x: number, y: number, z: number, r: number, k: number, c: number) {
  const g = new Lean(f.p, f.X(x, z), f.Z(x, z), f.ry, 1, f.base + y), T = 0.1, R2 = [0xf6f4ee, 0xd84a5a, 0x3a3a4a, 0x7a4a8a][k % 4];
  g.add(new THREE.CylinderGeometry(r, r * 0.94, 0.012, r > 0.1 ? 12 : 9).rotateX(T), 0, 0.006, 0, c); g.add(new THREE.CylinderGeometry(r * 0.4, r * 0.44, r * 0.42, 8, 1).rotateX(T), 0, 0.01 + r * 0.2, 0, k === 7 ? 0x7ab05a : c); g.add(new THREE.CylinderGeometry(r * 0.455, r * 0.465, r * 0.14, 8, 1, true).rotateX(T), 0, 0.012 + r * 0.08, 0, R2);
  const top = 0.012 + r * 0.42;
  if (k === 0) for (const s of [-1, 1]) g.ball(r * 0.28, s * r * 0.3, r * 0.4, r * 0.4, R2, false, 1.2, 0.8, 0.4, 0);
  else if (k === 1) plume(g, [r * 0.4, r * 0.2, 0], [-r * 0.2, r * 1.5, -r * 0.2], r * 0.24, 0xf6f4ee);
  else if (k === 2) for (let i = 0; i < 5; i++) { const a = i * 0.6 - 0.2; g.ball(r * 0.2, Math.cos(a) * r * 0.62, r * 0.22, Math.sin(a) * r * 0.62, [0xe8566a, 0xf6a8b4, 0xf6f4ee][i % 3], false, 1, 0.8, 1, 0); }
  else if (k === 3) { g.cone(r * 0.2, r * 0.6, 6, -r * 0.12, top + r * 0.3, 0, 0x5a9a48); g.ball(r * 0.24, -r * 0.12, top + r * 0.18, 0, 0xe8a83a, false, 0.8, 1.3, 0.8, 0); for (const [a, q, cc] of [[0.34, 0, 0xd8402e], [0.2, 0.3, 0x7a3a8a], [0.46, 0.28, 0x7a3a8a], [-0.45, 0.35, 0xf2c23a]] as [number, number, number][]) g.ball(r * 0.17, r * a, top + r * 0.1, r * q, cc, false, 1, 1, 1, 0); }
  else if (k === 4) { for (const [s, c2] of [[-1, 0xf6f4ee], [0, 0x3a6a9a], [1, 0xf6f4ee]] as [number, number][]) plume(g, [s * r * 0.2, top, 0], [s * r * 0.7 + r * 0.15, top + r * (s ? 0.75 : 1.25), -r * 0.1], r * 0.17, c2); }
  else if (k === 5) { g.wall(r * 0.44, r * 0.3, r * 0.22, 9, 0, top, 0, 0x8a6240); g.cyl(r * 0.4, r * 0.4, 0.004, 8, 0, top + r * 0.1, 0, 0x6a4a30); for (const s of [-1, 1]) { g.ball(r * 0.15, s * r * 0.17, top + r * 0.3, 0, 0xf2c23a, false, 1, 1, 1, 0); g.cone(r * 0.06, r * 0.14, 3, s * r * 0.17, top + r * 0.42, 0, 0xe8642a); } g.ball(r * 0.22, r * 0.62, r * 0.32, r * 0.3, 0x4a7ab0, false, 1.4, 0.9, 0.8, 0); g.cone(r * 0.07, r * 0.2, 4, r * 0.85, r * 0.36, r * 0.3, 0xe8a83a); }
  else if (k === 6) { // la frégate, toutes voiles dehors, sur ses vagues
    g.add(new THREE.CylinderGeometry(r * 0.8, r * 0.86, 0.006, 12).rotateX(T), 0, 0.017, 0, 0x4a8ab8); const y0 = top - 0.004; g.shell('b', r * 0.95, r * 0.2, r * 0.32, 0, y0, 0, 0x7a4a2e); g.shell('b', r * 1.05, 0.006, r * 0.36, 0, y0 + r * 0.2, 0, GOLD); g.shell('b', r * 0.24, r * 0.16, r * 0.32, -r * 0.4, y0 + r * 0.2, 0, 0x7a4a2e); g.tube([r * 0.45, y0 + r * 0.2, 0], [r * 0.85, y0 + r * 0.4, 0], 0.004, 0x5a3a24, false, 3);
    for (const [u, h] of [[-0.24, 0.85], [0.2, 1.05]]) { g.tube([u * r, y0 + r * 0.2, 0], [u * r, y0 + r * (0.3 + h), 0], 0.004, 0x5a3a24, false, 3); g.shell('b', r * 0.05, r * 0.42, r * 0.55, u * r + 0.006, y0 + r * 0.3, 0, WHITE, false, 0, 0.5); g.shell('b', r * 0.04, r * 0.3, r * 0.4, u * r + 0.006, y0 + r * (0.32 + h * 0.5), 0, WHITE, false, 0, 0.5); }
  } else if (k === 7) { // le jardin : son arbre, sa barrière, sa serre, ses massifs
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; g.shell('b', 0.012, 0.03, 0.006, Math.cos(a) * r * 0.9, 0.012 + Math.sin(a) * -r * 0.09, Math.sin(a) * r * 0.9, WHITE, false, 0, -a); }
    g.tube([-r * 0.1, top - 0.01, 0], [-r * 0.1, top + r * 0.36, 0], 0.012, 0x7a5a3a, false, 4); g.ball(r * 0.28, -r * 0.1, top + r * 0.52, 0, 0x5a9a48, false, 1, 0.9, 1, 1); for (let i = 0; i < 4; i++) g.ball(0.013, -r * 0.1 + Math.cos(i * 1.7) * r * 0.24, top + r * (0.4 + (i % 2) * 0.22), Math.abs(Math.sin(i * 1.7)) * r * 0.24, 0xd8402e, false, 1, 1, 1, 0);
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; g.ball(r * 0.09, Math.cos(a) * r * 0.66, 0.03 - Math.sin(a) * r * 0.06, Math.sin(a) * r * 0.66, [0xe8566a, 0xf2c23a, 0xf6f4ee][i % 3], false, 1, 0.8, 1, 0); }
    g.cup(r * 0.13, r * 0.15, 0.014, 8, r * 0.22, top, r * 0.12, 0xe8e4da); g.wall(0.006, 0.006, 0.04, 4, r * 0.22, top, r * 0.12, 0xe8e4da); g.ball(0.013, r * 0.22, top + 0.05, r * 0.12, 0x9ad4ea, false, 1, 0.6, 1, 0);
  }
}
/** La tour de cartons à chapeau du livreur, en équilibre */
function boxes(g: Lean, y: number, n: number) {
  const S = [0xf2c8d0, 0xf6f0e0, 0xa8c8e0, 0xf0d890, 0xc8b0dc]; for (let i = 0; i < n; i++) { const r = 0.05 + H(i, 3) * 0.028, h = 0.034 + H(i, 4) * 0.018, x = (H(i, 5) - 0.5) * 0.025; g.wall(r, r, h, 9, x, y, 0, S[i % 5]); g.cyl(r + 0.004, r + 0.004, 0.011, 9, x, y + h - 0.004, 0, dk(S[(i + 2) % 5], 0.8)); y += h + 0.007; }
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), R = ROOF3[v], T = TRIM3[v], WOOD = 0xa87a50;
  ground(f, 0, 1.12, 1.36, 0.34, 0xd2b88a, 151, -0.004, 28, 5); track(f, { c: 0xb4694a, line: 0xf0e8d8, a: 0x7fa656, b: 0x8eb465, kerb: 0xe0d2b4, lit: false });
  // la tribune : son soubassement à pilastres, ses bancs, ses colonnettes, son toit de zinc et son lambrequin
  bank(f, (s, i) => dk(WOOD, 0.86 + ((s * 5 + i * 3) % 4) * 0.07), 9, 0x7a5538, 0xc8785a, T); for (let i = 0; i <= 8; i++) if (i !== 4) f.plate(0.03, 0.16, 0.014, -1.04 + i * 0.26, 0, -0.95, T);
  const Y = 0.9, zf = -0.92, zb = -1.5, X = 1.15, yr = 1.05, zr = -1.24, xr = 0.9, N = 16, e = (i: number) => f.w(-X + (2 * X * i) / N, Y, zf), g = (i: number) => f.w(-xr + (2 * xr * i) / N, yr, zr), h = (i: number) => f.w(-X + (2 * X * i) / N, Y, zb);
  for (let i = 0; i < N; i++) { quad(p, e(i), e(i + 1), g(i + 1), g(i), i % 2 ? R : dk(R, 1.14)); quad(p, g(i), g(i + 1), h(i + 1), h(i), i % 2 ? R : dk(R, 1.14)); }
  for (const s of [-1, 1]) quad(p, f.w(s * X, Y, zf), f.w(s * X, Y, zb), f.w(s * xr, yr, zr), f.w(s * xr, yr, zr), dk(R, 0.86), false, true); quad(p, f.w(-X, Y - 0.002, zb), f.w(X, Y - 0.002, zb), f.w(X, Y - 0.002, zf), f.w(-X, Y - 0.002, zf), 0xc8a880);
  f.tube([-xr, yr, zr], [xr, yr, zr], 0.012, T, false, 4); for (let i = 0; i < 26; i++) f.plate(0.0875, 0.05 + (i % 2) * 0.014, 0.008, -X + 0.044 + i * 0.0885, Y - 0.052 - (i % 2) * 0.014, zf - 0.002, i % 2 ? TEAM_B : TEAM_A); f.plate(2 * X + 0.02, 0.016, 0.016, 0, Y - 0.006, zf + 0.002, T);
  for (let i = 0; i <= 6; i++) { const x = -1.05 + i * 0.35; f.wall(0.011, 0.013, 0.72, 5, x, BANK.y, -0.945, T); if (i < 6) f.ball(0.017, x + 0.175, Y - 0.085, -0.95, LIT, true, 1, 1.1, 1, 0); if (i % 2 === 0) f.wall(0.012, 0.012, 0.42, 4, x, 0.48, -1.46, T); }
  // le fronton et son horloge, les deux tourelles
  { const y = Y - 0.01, z = -0.925; quad(p, f.w(-0.26, y, z), f.w(0.26, y, z), f.w(0, y + 0.24, z), f.w(0, y + 0.24, z), T, false, true); for (const s of [-1, 1]) { f.tube([s * 0.28, y - 0.004, z], [0, y + 0.25, z], 0.012, R, false, 4); quad(p, f.w(s * 0.27, y, z), f.w(0, y + 0.245, z), f.w(0, y + 0.245 - 0.14, -1.24), f.w(0, y + 0.245 - 0.14, -1.24), R, false, true); } f.add(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 14).rotateX(PI / 2), 0, y + 0.085, z + 0.005, 0xfff0c8, true); f.add(new THREE.CylinderGeometry(0.076, 0.076, 0.006, 14).rotateX(PI / 2), 0, y + 0.085, z + 0.002, GOLD); f.plate(0.008, 0.05, 0.003, 0, y + 0.085, z + 0.011, INK); f.plate(0.034, 0.008, 0.003, 0.014, y + 0.081, z + 0.011, INK); f.cyl(0.006, 0.006, 0.26, 4, 0, y + 0.24, z, IRON); f.shell('b', 0.15, 0.095, 0.004, 0.078, y + 0.4, z, TEAM_FLAG); }
  for (const s of [-1, 1]) { const x = s * 1.22, z = -1.18; f.wall(0.125, 0.13, 0.2, 8, x, 0, z, 0xc8785a); f.wall(0.12, 0.12, 0.62, 8, x, 0.2, z, T); f.cyl(0.14, 0.14, 0.02, 8, x, 0.19, z, R); f.cyl(0.14, 0.14, 0.02, 8, x, 0.8, z, R); f.cone(0.17, 0.3, 8, x, 0.82, z, R); f.ball(0.02, x, 1.13, z, GOLD, false, 1, 1.4, 1, 0); for (const y of [0.3, 0.55]) f.plate(0.06, 0.14, 0.006, x, y, z + 0.112, LIT, true); f.plate(0.08, 0.13, 0.006, x, 0, z + 0.122, 0x6a4a34); }
  // le premier rang : chacune a voulu dépasser sa voisine
  HATS.forEach((q, i) => { person(K, f, q.x, -0.985, 0.1 * (i % 3 - 1), DRESS[(i + v) % 8], { y: BANK.y, sit: true, skirt: dk(DRESS[(i + v) % 8], 0.92), long: true }); grandHat(f, q.x, BANK.y + 0.118, -0.985, q.r, i, [0xf2e2c4, 0x6a4a8a, 0xf6f0e0, 0x4a8a7a, 0xe8c8d0, 0xc84a5a, 0xf2ead8, 0xf2d8a0][i]); });
  // le plus grand ne tient pas tout seul : deux valets de pied, avec des fourches
  for (const s of [-1, 1]) { const x = HATS[7].x + s * 0.17, z = -0.9; person(K, f, x, z + 0.02, PI * 0.96, 0x2a3a5a, { hat: 'top', legs: 0xf2ead8, L: [-0.02, 0.17, 0.03], R: [0.02, 0.13, 0.03] }); f.tube([x, 0.01, z - 0.02], [x, 0.285, z - 0.02], 0.006, C.wood, false, 3); }
  // le dos : ses pilastres et ses fenêtres
  for (let i = 0; i <= 6; i++) { backPlate(f, 0.04, 0.55, -1.04 + i * 0.3467, 0, -1.436, T); if (i < 6) backWin(f, -0.867 + i * 0.3467, 0.2, -1.436, 0.13, 0.2, T); } backPlate(f, 2.12, 0.03, 0, 0.1, -1.437, T);
  back3(f, K, v); front3(f, K, v, R, T);
  if (K.far) far3(K.far(), v);
}
/** Derrière les chapeaux : ceux qui ne voient rien, et ce qu'ils ont trouvé */
function back3(f: Lean, K: ModelKit, v: number) {
  const M = [0x3a3a48, 0x6a5040, 0x4a5a4a, 0x5a4a5a, 0x8a7a5a, 0x2e4058];
  crowd(K, f, trackSeats(3), 1, 11, (g, s, h) => pawn(g, s.x, s.y, s.z, (H(h, 9) - 0.5) * 0.7, H(h, 3) < 0.16 ? DRESS[Math.floor(H(h, 8) * 8)] : M[Math.floor(H(h, 5) * 6)], h, { hat: H(h, 7) < 0.6 ? [0x2a2a30, 0xd8c490, 0x5a4a3a][Math.floor(H(h, 6) * 3)] : undefined, up: s.x > 0.2 && H(h, 11) > 0.8 }));
  const at = (x: number, r: number): [number, number, number] => [x, BANK.y + r * BANK.dy, BANK.z - r * BANK.dz];
  // la vieille dame aux ciseaux, sous le nid ; les périscopes ; celui qui est monté sur les épaules de l'autre
  { const [x, y, z] = at(0.02, 1); const q = person(K, f, x, z, 0.3, 0x3a3444, { y, long: true, hair: 0xe4e0dc, skirt: 0x3a3444, L: [-0.01, 0.17, 0.05], R: [0.03, 0.2, 0.05] }); for (const s of [-1, 1]) { q.tube([s * 0.03 + 0.02, y + 0.19, 0.055], [-s * 0.05 + 0.03, y + 0.35, 0.06], 0.007, 0xd8dee4, false, 4); q.add(new THREE.TorusGeometry(0.018, 0.006, 3, 7), s * 0.042 + 0.02, y + 0.172, 0.055, 0xd8402e); } }
  for (const [x, r] of [[0.5, 3], [0.86, 4]]) { const [X, y, z] = at(x, r); person(K, f, X, z, 0, M[r], { y, hat: 'brim', hatColor: 0xd8c490, L: [-0.012, 0.13, 0.045], R: [0.012, 0.13, 0.045] }); f.shell('b', 0.026, 0.24, 0.026, X, y + 0.11, z + 0.045, 0xb88a3a); f.shell('b', 0.034, 0.034, 0.04, X, y + 0.34, z + 0.052, 0xb88a3a); f.plate(0.022, 0.022, 0.003, X, y + 0.346, z + 0.074, 0x9ad4ea); }
  { const [x, y, z] = at(0.67, 5); person(K, f, x, z + 0.02, 0, 0x5a4a3a, { y, L: [-0.035, 0.18, 0.02], R: [0.035, 0.18, 0.02] }); person(K, f, x, z + 0.015, 0, 0x8a3a34, { y: y + 0.15, sit: true, hat: 'cap', hatColor: 0x3a3a44, L: [-0.02, 0.1, 0.05], R: [0.05, 0.16, 0.03] }); }
}
/** L'entrée : la dame qui ne passe pas la grille, la modiste, et son livreur */
function front3(f: Lean, K: ModelKit, v: number, R: number, T: number) {
  // la barrière blanche le long de la piste
  const N = 20, P = (i: number): [number, number] => off(OUT + 0.08, PI * (0.1 + (0.8 * i) / N)); for (let i = 0; i <= N; i++) { const [x, z] = P(i); f.shell('b', 0.016, 0.085, 0.016, x, 0, z, WHITE); if (i < N) { const [a, b] = P(i + 1); f.tube([x, 0.075, z], [a, 0.075, b], 0.006, WHITE, false, 3); } }
  // la grille, trop étroite d'un chapeau
  { const g = f.sub(-0.34, 1.08, 0.12); for (const s of [-1, 1]) { g.shell('b', 0.075, 0.34, 0.075, s * 0.19, 0, 0, 0xc8785a); g.shell('b', 0.095, 0.022, 0.095, s * 0.19, 0.34, 0, T); g.ball(0.034, s * 0.19, 0.4, 0, LIT, true, 1, 1.1, 1, 1); for (let i = 0; i < 4; i++) g.tube([s * (0.26 + i * 0.045), 0, 0], [s * (0.26 + i * 0.045), 0.2 - i * 0.012, 0], 0.005, R, false, 3); g.tube([s * 0.235, 0.17, 0], [s * 0.41, 0.15, 0], 0.005, R, false, 3); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI, b = ((i + 1) / 8) * PI; g.tube([Math.cos(a) * 0.19, 0.36 + Math.sin(a) * 0.19, 0], [Math.cos(b) * 0.19, 0.36 + Math.sin(b) * 0.19, 0], 0.011, R, false, 4); } g.shell('b', 0.12, 0.11, 0.012, 0, 0.55, 0, TEAM_EMBLEM);
    person(K, g, 0, 0.1, PI, 0xe85a7a, { skirt: 0xe85a7a, long: true, L: [-0.09, 0.17, 0.03], R: [0.09, 0.17, 0.03] }); grandHat(g, 0, 0.19, 0.115, 0.2, 2, 0xf2e2c4);
    person(K, g, -0.05, 0.22, PI, 0x2e3a4e, { step: 0.05, hat: 'top', L: [-0.02, 0.12, 0.09], R: [0.03, 0.12, 0.09] }); person(K, g, 0.06, 0.3, PI, 0x6a5040, { step: 0.05, hat: 'cap', hatColor: 0x8a6a48, L: [-0.05, 0.13, 0.07], R: [0.01, 0.13, 0.07] }); }
  // la modiste : son étal à rayures, trois modèles d'exposition
  { const g = f.sub(0.82, 1.12, -0.16); g.shell('b', 0.46, 0.12, 0.13, 0, 0.0, 0, 0xf2ead8); g.shell('b', 0.5, 0.016, 0.16, 0, 0.12, 0, C.wood); for (let i = 0; i < 6; i++) g.plate(0.038, 0.11, 0.004, -0.19 + i * 0.076, 0.004, 0.066, 0xe88a9a); for (const s of [-1, 1]) g.shell('b', 0.014, 0.42, 0.014, s * 0.24, 0, -0.07, C.wood); for (let i = 0; i < 8; i++) { const c = i % 2 ? WHITE : 0xe88a9a, x0 = -0.27 + i * 0.0675; quad(g.p, g.w(x0, 0.4, 0.13), g.w(x0 + 0.0675, 0.4, 0.13), g.w(x0 + 0.0675, 0.47, -0.1), g.w(x0, 0.47, -0.1), c, false, true); g.plate(0.0675, 0.03, 0.004, x0 + 0.034, 0.37, 0.13, c); }
    [2, 1, 5].forEach((k, i) => { const x = -0.15 + i * 0.15; g.wall(0.006, 0.012, 0.07, 5, x, 0.136, 0.01, GOLD); grandHat(g, x, 0.2, 0.01, 0.062, k, [0x8ac0b0, 0xf0d890, 0xb8a0d8][i]); }); g.ball(0.018, 0.2, 0.35, 0.02, LIT, true, 1, 1.1, 1, 0);
    person(K, g, 0.02, -0.12, 0, 0x5a3a5a, { skirt: 0x5a3a5a, long: true, L: [-0.06, 0.19, 0.05], R: [0.06, 0.19, 0.05] }); }
  // le livreur ne voit rien non plus
  { const g = person(K, f, 0.36, 1.27, -1.1, 0xc84a3e, { step: 0.05, legs: 0x2a2a36, hat: 'cap', hatColor: 0xc84a3e, L: [-0.035, 0.1, 0.075], R: [0.035, 0.1, 0.075] }), pv = g.w(0, 0.1, 0.09); boxes(g.on(K.sway(pv, [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.07, 1.1), pv).sub(0, 0.09), 0.1, 8); }
  // le sauteur en hauteur, en ciseau, et son sable
  { const g = f.sub(-0.74, CZ + 0.04, 0.2); g.cup(0.12, 0.13, 0.02, 10, 0, 0.008, -0.1, 0xe8d8a8); for (const s of [-1, 1]) g.shell('b', 0.01, 0.2, 0.01, s * 0.11, 0.01, 0, WHITE); g.tube([-0.11, 0.17, 0.006], [0.11, 0.17, 0.006], 0.005, 0xd8402e, false, 3); person(K, g, 0.0, 0.0, 0.7, 0xf2ead8, { y: 0.17, sit: true, legs: 0x3a6ab8, L: [-0.08, 0.16, 0], R: [0.08, 0.16, 0] }); person(K, g, 0.2, 0.1, -1.9, 0x3a3a48, { hat: 'top', R: [0.03, 0.14, 0.05] }); }
  lampPost(f, -1.2, 1.12, 0.36); lampPost(f, 1.34, 1.2, 0.36); tree(f, -1.36, 0.72, 1.25, 0x6a9a48); tree(f, 1.38, 0.66, 1.0, 0x7aa850); tufts(f, [[-1.42, 1.2], [-0.9, 1.34], [0.62, 1.4], [1.42, 1.02], [1.4, -0.5], [-1.4, -0.45]]);
}
function far3(q: Parts, v: number) {
  const f = new Lean(q), R = ROOF3[v], T = TRIM3[v], B = BANK; f.add(new THREE.CircleGeometry(1, 10).rotateX(-PI / 2).scale(1.36, 1, 0.34), 0, -0.004, 1.12, 0xd2b88a); track(f, { c: 0xb4694a, line: 0xf0e8d8, a: 0x7fa656, b: 0x8eb465, kerb: 0xe0d2b4, lit: false }, true);
  f.shell('bdlr', 2.12, B.y, 0.04, 0, 0, -0.975, 0xc8785a); const zb = B.z + 0.046 - 0.48; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const y = (k: number) => 0.21 + k * 0.1, z = (k: number) => -0.955 - k * 0.16, x0 = -B.w + (i * 2 * B.w) / 9, x1 = x0 + (2 * B.w) / 9; quad(q, f.w(x0, y(j), z(j)), f.w(x1, y(j), z(j)), f.w(x1, y(j + 1), z(j + 1)), f.w(x0, y(j + 1), z(j + 1)), [0x6a5648, 0x4a4650, 0x8a6a4a, 0x5a5a4e][(i * 3 + j) % 4]); }
  quad(q, f.w(-B.w, 0, zb), f.w(B.w, 0, zb), f.w(B.w, 0.57, zb), f.w(-B.w, 0.57, zb), 0xc8785a, false, true); for (const s of [-1, 1]) quad(q, f.w(s * B.w, 0, -0.954), f.w(s * B.w, 0, zb), f.w(s * B.w, 0.5, zb), f.w(s * B.w, 0.2, -0.954), 0xc8785a, false, true);
  const X = 1.15; quad(q, f.w(-X, 0.9, -0.92), f.w(X, 0.9, -0.92), f.w(0.9, 1.05, -1.24), f.w(-0.9, 1.05, -1.24), R, false, true); quad(q, f.w(-0.9, 1.05, -1.24), f.w(0.9, 1.05, -1.24), f.w(X, 0.9, -1.5), f.w(-X, 0.9, -1.5), R, false, true); for (const s of [-1, 1]) quad(q, f.w(s * X, 0.9, -0.92), f.w(s * X, 0.9, -1.5), f.w(s * 0.9, 1.05, -1.24), f.w(s * 0.9, 1.05, -1.24), dk(R, 0.86), false, true);
  for (let i = 0; i < 12; i++) f.plate(0.19, 0.06, 0.008, -X + 0.096 + i * 0.1917, 0.84, -0.922, i % 2 ? TEAM_B : TEAM_A); for (let i = 0; i <= 3; i++) f.wall(0.014, 0.014, 0.7, 3, -1.05 + i * 0.7, B.y, -0.945, T); f.plate(2, 0.02, 0.004, 0, 0.8, -0.95, LIT, true);
  quad(q, f.w(-0.26, 0.89, -0.9), f.w(0.26, 0.89, -0.9), f.w(0, 1.13, -0.9), f.w(0, 1.13, -0.9), T, false, true); f.add(new THREE.CircleGeometry(0.066, 8), 0, 0.975, -0.896, 0xfff0c8, true); f.shell('b', 0.15, 0.095, 0.004, 0.078, 1.29, -0.925, TEAM_FLAG);
  for (const s of [-1, 1]) { f.wall(0.125, 0.13, 0.82, 6, s * 1.22, 0, -1.18, T); f.cone(0.17, 0.32, 6, s * 1.22, 0.82, -1.18, R); f.plate(0.06, 0.3, 0.004, s * 1.22, 0.36, -1.066, LIT, true); }
  HATS.forEach((h, i) => { if (i > 1) { f.cup(h.r, h.r, 0.016, 7, h.x, BANK.y + 0.12, -0.985, [0, 0, 0xf6f0e0, 0x4a8a7a, 0xe8c8d0, 0xc84a5a, 0xf2ead8, 0xf2d8a0][i]); f.shell('b', h.r * 0.8, h.r * 0.7, h.r * 0.6, h.x, BANK.y + 0.13, -0.985, [0, 0, 0xe8566a, 0xe8a83a, 0xf6f4ee, 0x8a6240, 0x7a4a2e, 0x5a9a48][i]); } });
  for (const s of [-1, 1]) f.shell('b', 0.08, 0.36, 0.08, -0.3 + s * 0.19, 0, 1.2, 0xc8785a); f.cup(0.185, 0.185, 0.014, 8, -0.3, 0.21, 1.22, 0xf2e2c4); f.shell('b', 0.08, 0.2, 0.07, -0.3, 0, 1.22, 0xe85a7a); f.shell('b', 0.48, 0.14, 0.14, 0.82, 0, 1.12, 0xf2ead8); f.shell('b', 0.54, 0.05, 0.24, 0.82, 0.4, 1.12, 0xe88a9a); f.shell('b', 0.1, 0.42, 0.1, 0.3, 0.1, 1.27, 0xf2c8d0); for (const [x, z, s] of [[-1.36, 0.72, 1.25], [1.38, 0.66, 1]]) f.ball(0.13 * s, x, 0.26 * s, z, 0x6a9a48, false, 1, 1, 1, 0);
}

/* ------------------------------------------ Époque moderne : la chaussure à pointes ------------------------------------------ */

const TARTAN = [0xc8553e, 0x3a6ab0, 0xb84a6a], CONC = [0xdcdad4, 0xd4dae0, 0xe4dcd0];
/** La chaussure, du talon (x = -1,12) au bout du pied (x = 1,12), sa semelle à `y`, au-dessus de la tribune */
const SHOE = { x0: -1.12, L: 2.24, y: 0.76, z: -1.225, sole: 0.07 };
/** Ses coupes : la part de la longueur, la demi-largeur, le bas de la semelle, la hauteur du dessus */
const CUTS: [number, number, number, number][] = [[0, 0.1, 0.035, 0.2], [0.025, 0.15, 0.01, 0.33], [0.09, 0.18, 0, 0.42], [0.2, 0.175, 0, 0.425], [0.32, 0.172, 0, 0.4], [0.4, 0.18, 0, 0.345], [0.48, 0.195, 0, 0.285], [0.56, 0.212, 0, 0.235], [0.64, 0.23, 0, 0.195], [0.73, 0.24, 0, 0.165], [0.82, 0.232, 0.01, 0.145], [0.9, 0.195, 0.03, 0.125], [0.96, 0.13, 0.055, 0.09], [1, 0.05, 0.075, 0.045]];
/** Le dessus de la chaussure à la part `u` de sa longueur, à la part `k` de sa demi-largeur : un point du repère */
function onShoe(u: number, k: number, up = 0): V3 {
  let i = 0; while (i < CUTS.length - 2 && CUTS[i + 1][0] < u) i++; const [a, b] = [CUTS[i], CUTS[i + 1]], t = (u - a[0]) / (b[0] - a[0]), m = (j: number) => a[j] + (b[j] - a[j]) * t, q = Math.abs(k), h = q < 0.38 ? 1 : q < 0.8 ? 1 - ((q - 0.38) / 0.42) * 0.22 : 0.78 - ((q - 0.8) / 0.22) * 0.43;
  return [SHOE.x0 + SHOE.L * u, SHOE.y + m(2) + SHOE.sole + m(3) * h + up, SHOE.z + m(1) * k];
}
/** La coque de la chaussure : sept bandes de cuir entre deux semelles, le dessous, et ses couleurs */
function shoe(f: Lean, far: boolean) {
  const cuts = far ? CUTS.filter((_, i) => i % 2 === 0 || i === CUTS.length - 1) : CUTS, sec = ([u, w, b, h]: [number, number, number, number]): V3[] => { const x = SHOE.x0 + SHOE.L * u, y = SHOE.y + b, s = y + SHOE.sole; return ([[1, y], [1.05, s], [1.02, s + 0.35 * h], [0.8, s + 0.78 * h], [0.38, s + h], [-0.38, s + h], [-0.8, s + 0.78 * h], [-1.02, s + 0.35 * h], [-1.05, s], [-1, y]] as [number, number][]).map(([k, Y]) => f.w(x, Y, SHOE.z + w * k)); };
  const n = cuts.length - 1; let a = sec(cuts[0]); quad(f.p, a[0], a[1], a[8], a[9], TEAM_B, false, true); quad(f.p, a[1], a[3], a[6], a[8], TEAM_B, false, true);
  for (let i = 0; i < n; i++) {
    const b = sec(cuts[i + 1]), u = (cuts[i][0] + cuts[i + 1][0]) / 2; for (let j = 0; j < 9; j++) { const side = j === 0 || j === 8; quad(f.p, a[j], b[j], b[j + 1], a[j + 1], side ? WHITE : u < 0.06 ? TEAM_B : u > 0.86 ? team(TEAM_B, 0.95) : j === 4 && u > 0.34 && u < 0.68 ? team(TEAM_A, 0.6) : TEAM_A); }
    quad(f.p, a[9], b[9], b[0], a[0], 0x3a3e48); a = b;
  }
  // l'éclair, sur chaque flanc : une ligne brisée posée sur le cuir (coupée au pli du flanc)
  const Z: [number, number][] = [[0.34, 1.02], [0.42, 0.8], [0.5, 0.52], [0.52, 0.8], [0.53, 0.96], [0.6, 0.8], [0.76, 0.5]], W = [0.004, 0.028, 0.042, 0.038, 0.036, 0.03, 0.002];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = (n: number, e: number): V3 => { const o = onShoe(Z[n][0] + e * W[n], s * Z[n][1], 0.005); return f.w(o[0], o[1], o[2] + s * 0.007); }; quad(f.p, q(i, -1), q(i, 1), q(i + 1, 1), q(i + 1, -1), WHITE, false, true); }
}
/** Un pylône de projecteurs, tourné vers la pelouse */
function mast(f: Lean, x: number, z: number, h: number) { const g = f.sub(x, z, Math.atan2(-x, CZ - z)); g.wall(0.014, 0.022, h, 5, 0, 0, 0, 0x8a94a0); g.shell('', 0.2, 0.13, 0.03, 0, h - 0.02, 0, 0x5a6470); for (let i = 0; i < 6; i++) g.plate(0.05, 0.046, 0.004, -0.062 + (i % 3) * 0.062, h - 0.008 + Math.floor(i / 3) * 0.058, 0.016, 0xfff4d4, true); }
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = CONC[v];
  paving(f, -1.44, 1.44, 0.86, 1.46, 14, 3, 0xd6d0c4, 231); track(f, { c: TARTAN[v], line: 0xffffff, a: 0x4c9040, b: 0x5ca24c, kerb: 0xe4e2dc, lit: 'neon' });
  const seat = (i: number, s: number) => dk([0x3a6ab8, 0xf2f0ea, 0xf2c23a][Math.floor(i / 2) % 3], 0.95 - (s % 2) * 0.08); bank(f, (s, i) => seat(i, s), 12, 0x9aa0a6, S, 0x5a6470);
  const D = SIDE, prof: [number, number][] = [[D.d, 0]]; for (let s = 0; s < D.rows; s++) prof.push([D.d + s * D.dr, D.y + (s + 1) * D.dy], [D.d + (s + 1) * D.dr, D.y + (s + 1) * D.dy]); prof.push([D.d + D.rows * D.dr, D.y + D.rows * D.dy + 0.05], [D.d + D.rows * D.dr + 0.008, 0]);
  for (const m of [0, PI]) { bend(f, 12, m - D.half, m + D.half, () => prof, (j, i) => (j >= 6 ? S : j % 2 ? seat(i + (m ? 0 : 2), (j - 1) / 2) : 0x9aa0a6)); for (const e of [-1, 1]) { const t = m + e * D.half, a = off(D.d, t), b = off(D.d + 0.186, t); quad(p, f.w(a[0], 0, a[1]), f.w(b[0], 0, b[1]), f.w(b[0], 0.205, b[1]), f.w(a[0], 0.07, a[1]), S, false, true); } }
  // la chaussure sur ses pointes, le dessous allumé
  shoe(f, false); for (const x of [-0.96, -0.5, 0.42, 0.9]) f.wall(0.05, 0.009, SHOE.y - BANK.y + 0.01, 6, x, BANK.y, -1.0, 0xb8c2cc); for (const x of [-0.7, -0.1, 0.55]) f.wall(0.05, 0.012, SHOE.y - 0.41, 6, x, 0.42, -1.4, 0xb8c2cc); for (let i = 0; i < 7; i++) f.shell('rltbf', 0.2, 0.012, 0.03, -0.9 + i * 0.27, SHOE.y - 0.012, -1.06, 0xfff0c8, true);
  { const c = onShoe(0.19, 0, 0.004), g = f.sub(c[0], c[2]); g.add(new THREE.CircleGeometry(1, 16).rotateX(-PI / 2).scale(0.25, 1, 0.11), 0, c[1], 0, 0x2a2e38); g.add(new THREE.TorusGeometry(1, 0.13, 4, 16).rotateX(PI / 2).scale(0.262, 0.2, 0.125), 0, c[1] + 0.004, 0, TEAM_B); // le col rembourré, la languette
    for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.02, 0.2, 0.15).rotateZ(0.5), c[0] + 0.34 + s * 0.009, c[1] + 0.045, c[2], s > 0 ? TEAM_B : WHITE); f.shell('rlbd', 0.17, 0.17, 0.006, c[0] - 0.02, SHOE.y + 0.19, SHOE.z + 0.183, TEAM_EMBLEM); }
  laces(f, K); crowd(K, f, trackSeats(4), 1, 22, (g, s, h) => { const q = H(h, 5); pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.4, q < 0.34 ? TEAM_A : [0xd84a3e, 0xf2c23a, 0xf6f4ee, 0x4a9a5a, 0x8a5ab0, 0x3a4654][Math.floor(H(h, 6) * 6)], h, { up: H(h, 11) > 0.88, hat: H(h, 7) < 0.3 ? [TEAM_B, 0xf6f4ee, 0xd84a3e][Math.floor(H(h, 8) * 3)] : undefined }); });
  for (const s of [-1, 1]) { mast(f, s * 1.33, -1.42, 1.02); mast(f, s * 1.32, -0.78, 0.92); }
  // le dos de la tribune : ses portes allumées, une bande aux couleurs du village, son écusson
  for (const x of [-0.75, 0.75]) { backPlate(f, 0.26, 0.2, x, 0, -1.436, 0x5a6470); backPlate(f, 0.22, 0.18, x, 0, -1.439, LIT, true); backPlate(f, 0.01, 0.18, x, 0, -1.441, 0x5a6470); } backPlate(f, 2.12, 0.1, 0, 0.28, -1.436, TEAM_A); backPlate(f, 2.12, 0.03, 0, 0.4, -1.436, TEAM_B); backPlate(f, 0.32, 0.32, 0, 0.17, -1.438, TEAM_EMBLEM);
  front4(f, K); if (K.far) far4(K.far(), v);
}
/** Le lacet : ses croisillons, sa boucle, l'équipe qui tire un bout, et celui qui pend à l'autre */
function laces(f: Lean, K: ModelKit) {
  for (let i = 0; i < 5; i++) { const u = 0.4 + i * 0.056; for (const s of [-1, 1]) { f.tube(onShoe(u, -s * 0.38, 0.01), onShoe(u + 0.05, s * 0.38, 0.01), 0.013, WHITE, false, 4); f.tube(onShoe(u + 0.05, s * 0.38, 0.01), onShoe(u + 0.05, s * 0.66, 0.008), 0.013, WHITE, false, 4); } }
  const k = onShoe(0.375, 0, 0.05); f.ball(0.042, k[0], k[1], k[2], WHITE, false, 1, 0.8, 1, 1); for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.085, 0.02, 4, 10).scale(1.3, 0.75, 1).rotateX(-0.9).rotateY(s * 0.5), k[0] + 0.01, k[1] + 0.035, k[2] + s * 0.12, WHITE);
  // ho hisse : trois sur le cou-de-pied, la contremaîtresse dans la chaussure
  const E = onShoe(0.84, 0.1, 0.12); f.tube(k, E, 0.015, WHITE, false, 5); f.tube(E, onShoe(0.93, 0.2, 0.012), 0.015, WHITE, false, 5);
  [0.6, 0.7, 0.8].forEach((u, i) => { const q = onShoe(u, i % 2 ? 0.28 : -0.12), r = f.sub(q[0], q[2], -PI / 2 + 0.1), e = onShoe(u, 0.05, 0); person(K, r, 0, 0, 0, [0xf2a03a, 0xd84a3e, 0x3a8a5a][i], { y: q[1], hat: 'helmet', hatColor: 0xf2c23a, legs: 0x3a4a6a, step: 0.06, L: [-0.03, 0.12 + (e[1] - q[1]), 0.07], R: [0.02, 0.12 + (e[1] - q[1]), 0.05] }); });
  { const c = onShoe(0.16, 0, 0); person(K, f, c[0], c[2] + 0.02, PI / 2 - 0.2, 0x8a5ab0, { y: c[1] - 0.045, long: true, R: [0.03, 0.2, 0.07], L: [-0.05, 0.24, 0.02] }); f.add(new THREE.CylinderGeometry(0.012, 0.028, 0.06, 6).rotateZ(PI / 2 + 0.1), c[0] + 0.09, c[1] + 0.16, c[2] + 0.01, 0xf2c23a); }
  // l'autre bout pend devant la tribune, avec quelqu'un au bout
  const a = onShoe(0.42, 1.0, 0.02), pv = f.w(a[0], a[1], a[2] + 0.015); f.tube(k, a, 0.013, WHITE, false, 4); { const g = f.on(K.sway(pv, [0, 0, 1], 0.16, 0.9), pv), x = a[0], z = a[2] + 0.02; g.tube([x, a[1], z], [x, 0.52, z], 0.013, WHITE, false, 4); g.wall(0.014, 0.012, 0.07, 5, x, 0.46, z, 0xd8a83a); person({ ...K, fan: undefined }, g, x, z + 0.035, PI, 0xf08a2a, { y: 0.42, hat: 'helmet', hatColor: 0xf2c23a, legs: 0x3a4a6a, step: 0.04, L: [-0.012, 0.18, 0.035], R: [0.012, 0.215, 0.035] }); }
  // l'échelle du talon
  ladder(f.p, f.w(-1.36, 0, -1.14), f.w(-1.16, 1.0, -1.2), 11, 0xb8c2cc); person(K, f, -1.29, -1.13, PI / 2, 0xf2a03a, { y: 0.4, hat: 'helmet', hatColor: 0xf2c23a, step: 0.05, L: [-0.03, 0.17, 0.05], R: [0.03, 0.2, 0.05] });
}
/** Devant : le dernier du marathon arrive enfin, les juges se sont endormis en tenant le ruban */
function front4(f: Lean, K: ModelKit) {
  { const g = f.sub(-0.35, 1.14, 0.5); g.add(new THREE.TorusGeometry(0.24, 0.042, 6, 12, PI), 0, 0.02, 0, TEAM_A); for (const s of [-1, 1]) g.cup(0.044, 0.05, 0.03, 6, s * 0.24, 0, 0, TEAM_B); g.shell('b', 0.24, 0.07, 0.02, 0, 0.28, 0.03, WHITE); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) g.plate(0.032, 0.028, 0.003, -0.08 + i * 0.032, 0.287 + j * 0.028, 0.042, (i + j) % 2 ? INK : WHITE);
    for (const s of [-1, 1]) { const x = s * 0.17; g.shell('b', 0.08, 0.045, 0.07, x, 0, 0.1, 0x3a6ab8); g.shell('b', 0.08, 0.1, 0.012, x, 0.045, 0.065, 0x3a6ab8); person(K, g, x, 0.105, 0, 0xf6f4ee, { y: 0.045, sit: true, legs: 0x5a6470, hat: 'brim', hatColor: 0xf2ead8, bald: s > 0, L: [-0.03, 0.06, 0.05], R: [0.03, 0.06, 0.05] }); }
    const P: V3[] = [[-0.14, 0.11, 0.155], [-0.05, 0.05, 0.17], [0.05, 0.045, 0.17], [0.14, 0.11, 0.155]]; for (let i = 0; i < 3; i++) quad(g.p, g.w(...P[i]), g.w(...P[i + 1]), g.w(P[i + 1][0], P[i + 1][1] + 0.02, P[i + 1][2]), g.w(P[i][0], P[i][1] + 0.02, P[i][2]), 0xd8402e, false, true);
    const m = person(K, g, 0.03, 0.36, PI, 0xf2c23a, { step: 0.06, legs: 0xc89870, long: true, hair: 0xe4e0dc, L: [-0.08, 0.2, 0.03], R: [0.08, 0.2, 0.03] }); m.shell('b', 0.036, 0.13, 0.012, 0, 0.03, 0.045, 0xe4e0dc); m.shell('f', 0.05, 0.036, 0.004, 0, 0.09, -0.032, WHITE); }
  // le ravitaillement, le chariot de haies, les mâts et l'horloge de l'arrivée
  { const g = f.sub(0.36, 1.2, -0.12); g.shell('b', 0.34, 0.012, 0.12, 0, 0.1, 0, WHITE); g.plate(0.34, 0.09, 0.004, 0, 0.01, 0.058, TEAM_A); for (let i = 0; i < 10; i++) g.wall(0.011, 0.008, 0.024, 5, -0.14 + (i % 5) * 0.045, 0.112, -0.03 + Math.floor(i / 5) * 0.05, 0x5ab4e0); g.wall(0.04, 0.04, 0.09, 7, 0.12, 0.112, 0, 0xf08a2a); g.cyl(0.042, 0.042, 0.012, 7, 0.12, 0.2, 0, WHITE); person(K, g, -0.03, -0.12, 0, TEAM_A, { hat: 'cap', hatColor: WHITE, R: [0.05, 0.15, 0.08] }); for (const s of [-1, 1]) f.shell('b', 0.012, 0.1, 0.012, 0.36 + s * 0.15, 0, 1.2, 0x8a94a0); }
  { const g = f.sub(0.92, 1.12, 0.35); for (let i = 0; i < 5; i++) { const z = -0.12 + i * 0.06; for (const s of [-1, 1]) { g.shell('b', 0.008, 0.1, 0.008, s * 0.08, 0.02, z, 0xb8c2cc); g.shell('b', 0.008, 0.008, 0.05, s * 0.08, 0.02, z + 0.02, 0xb8c2cc); } g.shell('b', 0.19, 0.026, 0.008, 0, 0.1, z, i % 2 ? WHITE : 0xd84a3e); } g.shell('b', 0.2, 0.014, 0.34, 0, 0.006, 0, 0x5a6470); person(K, g, 0, -0.24, 0, 0x4a9a5a, { step: 0.05, L: [-0.05, 0.13, 0.07], R: [0.05, 0.13, 0.07] }); }
  { const g = f.sub(0.62, 0.86, 0); for (const s of [-1, 1]) g.shell('b', 0.01, 0.12, 0.01, s * 0.1, 0, 0, 0x5a6470); g.shell('b', 0.26, 0.1, 0.03, 0, 0.1, 0, 0x22262e); const d = g.sub(0, 0, 0, 0.5); digits(d, '9,87', 0.23, 0.032, 0xffe08a, true); }
  // le perchiste, la tête en bas, au-dessus de sa barre ; le sauteur en longueur et son juge
  { const g = f.sub(-0.72, CZ, 0); g.shell('b', 0.26, 0.045, 0.2, 0, 0.008, -0.2, 0x3a6ab8); g.shell('b', 0.05, 0.002, 0.36, 0, 0.0095, 0.1, TARTAN[0]); for (const s of [-1, 1]) g.shell('b', 0.01, 0.4, 0.01, s * 0.12, 0.01, -0.08, WHITE); g.tube([-0.12, 0.38, -0.076], [0.12, 0.38, -0.076], 0.005, 0xf2c23a, false, 3);
    const B: V3[] = [[0.0, 0.02, -0.06], [0.0, 0.15, 0.03], [0.0, 0.3, 0.05], [0.0, 0.43, 0.0]]; for (let i = 0; i < 3; i++) g.tube(B[i], B[i + 1], 0.006, 0xf6f4ee, false, 4); const O = [0, 0.47, -0.04]; g.tube([0, O[1], O[2]], [0, O[1] + 0.07, O[2] - 0.02], 0.02, 0xd84a3e, false, 5); g.ball(0.019, 0, O[1] - 0.03, O[2] + 0.004, 0xd8a078, false, 1, 1.1, 1, 1); for (const s of [-1, 1]) { g.tube([s * 0.012, O[1] + 0.07, O[2] - 0.02], [s * 0.016, O[1] + 0.13, O[2] - 0.08], 0.011, 0xd8a078, false, 4); g.tube([s * 0.016, O[1] + 0.13, O[2] - 0.08], [s * 0.016, O[1] + 0.11, O[2] - 0.15], 0.009, 0xd8a078, false, 4); g.tube([s * 0.02, O[1] + 0.01, O[2]], [0, 0.43, 0], 0.008, 0xd8a078, false, 4); } }
  { const g = f.sub(0.74, CZ, 0); g.shell('b', 0.05, 0.002, 0.3, 0, 0.0095, 0.1, TARTAN[0]); g.shell('b', 0.13, 0.006, 0.2, 0, 0.008, -0.18, 0xe8d8a8); person(K, g, 0, -0.05, PI, 0x3a6ab8, { y: 0.1, sit: true, L: [-0.05, 0.13, 0.05], R: [0.05, 0.13, 0.05], legs: 0xd8a078 }); person(K, g, 0.13, -0.02, -1.2, 0xf6f4ee, { hat: 'brim', hatColor: 0xf6f4ee, R: [0.05, 0.22, 0.02] }).shell('b', 0.06, 0.045, 0.003, 0.08, 0.22, 0.02, WHITE); }
  tree(f, -1.2, 1.24, 1.15); tree(f, 1.34, 1.2, 1.1);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), S = CONC[v], B = BANK, zb = B.z + 0.046 - 0.48; f.add(new THREE.PlaneGeometry(2.8, 0.56).rotateX(-PI / 2), 0, -0.004, 1.16, 0xc4bfb6); track(f, { c: TARTAN[v], line: 0xffffff, a: 0x4c9040, b: 0x5ca24c, kerb: 0xe4e2dc, lit: 'neon' }, true);
  f.shell('bdlr', 2.12, B.y, 0.04, 0, 0, -0.975, S); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const y = (k: number) => 0.21 + k * 0.1, z = (k: number) => -0.955 - k * 0.16, x0 = -B.w + (i * 2 * B.w) / 9, x1 = x0 + (2 * B.w) / 9; quad(q, f.w(x0, y(j), z(j)), f.w(x1, y(j), z(j)), f.w(x1, y(j + 1), z(j + 1)), f.w(x0, y(j + 1), z(j + 1)), [0x3a6ab8, 0xd8d6d0, 0xd8a83a, TEAM_A][(i * 3 + j) % 4]); }
  quad(q, f.w(-B.w, 0, zb), f.w(B.w, 0, zb), f.w(B.w, 0.57, zb), f.w(-B.w, 0.57, zb), S, false, true); for (const s of [-1, 1]) quad(q, f.w(s * B.w, 0, -0.954), f.w(s * B.w, 0, zb), f.w(s * B.w, 0.5, zb), f.w(s * B.w, 0.2, -0.954), S, false, true);
  shoe(f, true); for (const x of [-0.96, -0.5, 0.42, 0.9]) f.wall(0.05, 0.012, 0.6, 3, x, B.y, -1.0, 0xb8c2cc); { const c = onShoe(0.19, 0, 0.01); f.shell('b', 0.5, 0.03, 0.2, c[0], c[1] - 0.02, c[2], TEAM_B); for (let i = 0; i < 4; i++) { const a = onShoe(0.39 + i * 0.075, 0.6, 0.004), b = onShoe(0.42 + i * 0.075, -0.6, 0.004); f.tube(a, b, 0.02, WHITE, false, 3); } }
  for (const m of [0, PI]) bend(f, 6, m - SIDE.half, m + SIDE.half, () => [[SIDE.d, 0], [SIDE.d, 0.065], [SIDE.d + 0.18, 0.2], [SIDE.d + 0.188, 0]], (j, i) => (j === 1 ? [0x3a6ab8, 0xf2c23a, TEAM_A][i % 3] : S)); for (const s of [-1, 1]) for (const [z, h] of [[-1.42, 1.02], [-0.78, 0.92]]) { f.shell('tb', 0.03, h, 0.03, s * 1.33, 0, z, 0x8a94a0); f.shell('b', 0.17, 0.12, 0.05, s * 1.33, h - 0.02, z, 0xfff4d4, true); }
  { const g = f.sub(-0.35, 1.14, 0.5); g.add(new THREE.TorusGeometry(0.24, 0.042, 4, 6, PI), 0, 0.02, 0, TEAM_A); } for (const [x, z, c] of [[0.36, 1.2, TEAM_A], [0.92, 1.12, 0xd84a3e], [-0.18, 1.42, 0xf2c23a]]) f.shell('b', x < 0 ? 0.08 : 0.3, 0.14, 0.1, x, 0, z, c); f.shell('b', 0.26, 0.045, 0.2, -0.72, 0.008, CZ - 0.2, 0x3a6ab8); for (const [x, z, s] of [[-1.2, 1.24, 1.15], [1.34, 1.2, 1.1]]) f.ball(0.13 * s, x, 0.26 * s, z, 0x6a9a48, false, 1, 1, 1, 0);
}

/* ------------------------------------------ Âge futuriste : le saut ------------------------------------------ */

const SKY5 = [[0x3ae0ff, 0xb48aff, 0xff6ad0], [0xff7ad8, 0xffa05a, 0xffe05a], [0x5affa8, 0x4ae0ff, 0x8a9aff]], TRACK5 = [0x4a3e9a, 0x7a3a6a, 0x2a5a7a], NEON5 = [0x7ae8ff, 0xffa8e4, 0xa0ffd0];
/** Une pose du saut, la hanche à l'origine, vers +x : nuque, tête, puis genou et pied de chaque jambe, coude et main de chaque bras */
type Pose = [number, number][];
const POSES: Pose[] = [
  [[0.13, 0.42], [0.2, 0.56], [0.25, 0.0], [0.2, -0.3], [-0.12, -0.23], [-0.44, -0.2], [-0.12, 0.24], [0.0, 0.08], [0.3, 0.26], [0.38, 0.46]],
  [[0.04, 0.44], [0.08, 0.59], [0.2, -0.18], [0.38, -0.44], [-0.1, -0.25], [-0.36, -0.42], [-0.18, 0.26], [-0.3, 0.06], [0.24, 0.3], [0.3, 0.5]],
  [[0.04, 0.45], [0.07, 0.6], [0.27, 0.06], [0.2, -0.24], [-0.1, -0.26], [-0.24, -0.52], [0.18, 0.56], [0.24, 0.8], [-0.2, 0.3], [-0.3, 0.08]],
  [[-0.02, 0.45], [-0.02, 0.6], [0.22, -0.12], [0.46, -0.26], [-0.2, -0.16], [-0.46, -0.04], [0.16, 0.62], [0.24, 0.86], [-0.22, 0.5], [-0.4, 0.66]],
  [[-0.1, 0.43], [-0.13, 0.58], [0.04, -0.27], [-0.2, -0.46], [0.12, -0.22], [-0.06, -0.48], [-0.06, 0.66], [-0.2, 0.86], [-0.2, 0.62], [-0.38, 0.78]],
  [[0.12, 0.42], [0.2, 0.55], [0.28, -0.04], [0.56, -0.08], [0.24, -0.14], [0.5, -0.24], [0.32, 0.54], [0.54, 0.56], [0.28, 0.44], [0.5, 0.4]],
  [[0.24, 0.34], [0.36, 0.44], [0.28, 0.02], [0.56, -0.12], [0.24, -0.06], [0.5, -0.22], [0.42, 0.24], [0.56, 0.08], [0.36, 0.2], [0.5, 0.0]],
  [[0.24, 0.28], [0.36, 0.38], [0.26, 0.08], [0.18, -0.2], [0.22, 0.04], [0.12, -0.22], [0.42, 0.24], [0.6, 0.26], [0.4, 0.16], [0.58, 0.12]],
];
/** Où passe la hanche de chaque silhouette : la course d'élan au coin de l'entrée, l'envol par-dessus la pelouse, le sable à droite */
const LEAP: V3[] = [[-1.36, 0.19, 1.12], [-1.12, 0.19, 0.98], [-0.86, 0.3, 0.84], [-0.44, 0.74, 0.62], [0.02, 0.98, 0.44], [0.5, 0.94, 0.3], [0.94, 0.6, 0.2], [1.3, 0.09, 0.14]];
/** Une silhouette de lumière, grande de presque une demi-case */
function ghost(f: Lean, at: V3, P: Pose, ry: number, c: number, k: number, far: boolean) {
  const g = f.sub(at[0], at[2], ry), w = ([x, y]: [number, number], z: number): V3 => [x * k, at[1] + y * k, z * k], seg = far ? 3 : 5, hip: [number, number] = [0, 0], neck = P[0];
  const bone = (a: V3, b: V3, r: number, q: number) => g.tube(a, b, r * k * 1.18, dk(c, q), 'neon', seg);
  g.tube(w(hip, 0), w([neck[0] * 0.96, neck[1] * 0.96], 0), 0.092 * k, c, 'neon', far ? 4 : 6); g.ball(0.096 * k, P[1][0] * k, at[1] + P[1][1] * k, 0, c, 'neon', 1, 1.15, 1, far ? 0 : 1);
  for (const [s, i] of [[1, 2], [-1, 4]]) { bone(w(hip, s * 0.05), w(P[i], s * 0.07), 0.056, s > 0 ? 1 : 0.86); bone(w(P[i], s * 0.07), w(P[i + 1], s * 0.07), 0.042, s > 0 ? 1 : 0.86); if (!far) bone(w(P[i + 1], s * 0.07), w([P[i + 1][0] + 0.09, P[i + 1][1] + 0.02], s * 0.07), 0.036, s > 0 ? 1 : 0.86); }
  for (const [s, i] of [[1, 6], [-1, 8]]) { const sh: [number, number] = [neck[0] * 0.9, neck[1] * 0.9]; bone(w(sh, s * 0.08), w(P[i], s * 0.12), 0.036, s > 0 ? 1 : 0.86); bone(w(P[i], s * 0.12), w(P[i + 1], s * 0.12), 0.028, s > 0 ? 1 : 0.86); }
}
const mixC = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const hue5 = (v: number, i: number) => { const [a, b, c] = SKY5[v], t = i / 7; return t < 0.5 ? mixC(a, b, t * 2) : mixC(b, c, t * 2 - 1); };
function leap(f: Lean, v: number, far: boolean) { LEAP.forEach((a, i) => { const b = LEAP[Math.min(7, i + 1)], c = LEAP[Math.max(0, i - 1)]; ghost(f, a, POSES[i], Math.atan2(-(b[2] - c[2]), b[0] - c[0]), hue5(v, i), 0.37, far); }); }
/** Le croissant des gradins : rangs, dos, liseré */
function moon(f: Lean, n: number, color: (row: number, i: number) => number, v: number, far: boolean) {
  const M = MOON, rows = far ? 2 : M.rows, k = M.rows / rows, end = (u: number) => M.d + M.rows * M.dr * M.a(u), top = (u: number) => M.y + M.rows * M.dy * M.a(u);
  bend(f, n, M.t0, M.t1, (u) => { const a = M.a(u), out: [number, number][] = [[M.d, 0]]; for (let s = 0; s < rows; s++) out.push([M.d + s * k * M.dr * a, M.y + (s + 1) * k * M.dy * a], [M.d + (s + 1) * k * M.dr * a, M.y + (s + 1) * k * M.dy * a]); return out; }, (j, i) => (j % 2 ? color((j - 1) / 2, i) : 0x2a2c48));
  bend(f, n, M.t0, M.t1, (u) => [[end(u), top(u)], [end(u) - 0.01, top(u) + 0.05], [end(u) + 0.012, top(u) + 0.05], [end(u) + 0.02, 0]], (j) => (j === 0 ? 0x3a3c5a : j === 1 ? NEON5[v] : 0xf0f2f6), false); bend(f, n, M.t0, M.t1, (u) => [[end(u) - 0.012, top(u) + 0.052], [end(u) + 0.014, top(u) + 0.052]], NEON5[v], 'neon');
  if (far) return; // le dos de la coque : une longue fenêtre de lumière, une nervure sur trois
  bend(f, n, M.t0, M.t1, (u) => [[end(u) + 0.017, top(u) * 0.62], [end(u) + 0.021, top(u) * 0.36]], (_, i) => (i % 3 ? mixC(NEON5[v], 0xf0f2f6, 0.35) : null), 'neon');
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), N = NEON5[v]; const T = { c: TRACK5[v], line: N, a: 0x2a7a6a, b: 0x348a76, kerb: 0xe8ecf2, lit: 'neon' as Glow };
  track(f, T); moon(f, 34, (s, i) => mixC(hue5(v, (i / 34) * 7), 0x23253e, 0.62 + (s % 2) * 0.12), v, false);
  { const z = CZ - RZ - MOON.d; f.shell('bd', 0.4, 0.17, 0.2, -0.02, 0, z - 0.09, 0xf0f2f6); f.plate(0.33, 0.14, 0.004, -0.02, 0, z + 0.012, N, 'neon'); }
  { const g = f.sub(0, -1.4), y = 0.5; for (const s of [-1, 1]) g.shell('tb', 0.02, 0.2, 0.02, s * 0.2, y - 0.1, -0.02, 0xc8ccd8); g.shell('', 0.62, 0.24, 0.03, 0, y + 0.02, 0, 0x181a2c); g.plate(0.62, 0.014, 0.004, 0, y + 0.02, 0.016, N, 'neon'); digits(g, '8,95', y + 0.055, 0.017, 0xffffff, 'neon'); }
  leap(f, v, false); for (let i = 2; i < 7; i++) for (let j = 1; j < 4; j++) { const a = LEAP[i], b = LEAP[i + 1], t = j / 4; f.ball(0.008, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.22 * t * (1 - t) * (i > 2 && i < 6 ? 1 : 0.5) - 0.1, a[2] + (b[2] - a[2]) * t, hue5(v, i + t), 'neon', 1, 1, 1, 0); }
  crowd(K, f, trackSeats(5), 1, 33, (g, s, h) => pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.4, H(h, 5) < 0.3 ? TEAM_A : [0xf6f4ee, 0x4ad0e0, 0xf28ac8, 0xf2c23a, 0x9a8af0, 0xf0904a][Math.floor(H(h, 6) * 6)], h, { up: H(h, 11) > 0.84 }));
  front5(f, K, v, N); if (K.far) far5(K.far(), v);
}
/** Autour du saut : la planche d'appel, le sable et le vrai sauteur, l'appareil à huit yeux, les petits qui s'y essaient */
function front5(f: Lean, K: ModelKit, v: number, N: number) {
  { const g = f.sub(-1.12, 1.0, Math.atan2(0.14, 0.26)); g.shell('b', 0.72, 0.006, 0.15, -0.02, 0, 0, TRACK5[v]); for (const s of [-1, 1]) g.shell('b', 0.72, 0.008, 0.008, -0.02, 0, s * 0.075, N, 'neon'); g.shell('b', 0.05, 0.01, 0.15, 0.31, 0, 0, WHITE); }
  { const g = f.sub(1.3, 0.2, 0.2); g.cup(0.15, 0.17, 0.02, 12, 0, 0, 0, 0xf0f2f6); g.add(new THREE.CircleGeometry(0.135, 12).rotateX(-PI / 2), 0, 0.022, 0, 0xf0dca8); g.add(new THREE.RingGeometry(0.135, 0.15, 12).rotateX(-PI / 2), 0, 0.0215, 0, N, 'neon'); }
  // le vrai sauteur, du sable jusqu'aux oreilles, et le juge qui plante son drapeau
  person(K, f, 1.32, 0.52, 0.6, hue5(v, 7), { sit: true, y: 0.0, legs: 0x2a2c48, L: [-0.05, 0.02, -0.02], R: [0.05, 0.22, 0.02] }); f.cone(0.045, 0.03, 6, 1.32, 0.0, 0.52, 0xf0dca8); { const q = person(K, f, 1.38, 0.72, -2.5, 0xf6f4ee, { hat: 'cap', hatColor: TEAM_A, R: [0.05, 0.16, 0.04] }); q.tube([0.05, 0.06, 0.045], [0.05, 0.32, 0.045], 0.005, 0xc8ccd8, false, 3); q.shell('b', 0.1, 0.06, 0.004, 0.1, 0.26, 0.045, TEAM_FLAG); }
  // l'appareil : un tambour à huit yeux sur son trépied, son opératrice
  { const g = f.sub(-0.56, 1.24, -0.35); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; g.tube([0, 0.2, 0], [Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09], 0.008, 0xc8ccd8, false, 4); } g.add(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 14).rotateX(PI / 2), 0, 0.29, 0, 0x2a2c48); g.add(new THREE.TorusGeometry(0.105, 0.009, 4, 14), 0, 0.29, -0.034, N, 'neon'); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.021, 7).rotateY(s < 0 ? PI : 0), Math.cos(a) * 0.072, 0.29 + Math.sin(a) * 0.072, s * 0.0365, hue5(v, i), 'neon'); } person(K, g, 0.02, 0.17, PI, 0xf28ac8, { long: true, L: [-0.05, 0.19, 0.06], R: [0.05, 0.19, 0.06] }); }
  // quatre petits, chacun à son moment du saut, par-dessus le banc
  { const g = f.sub(0.3, 1.24, -0.06); g.shell('b', 0.2, 0.016, 0.09, 0.02, 0.05, 0, 0xf0f2f6); for (const s of [-1, 1]) g.shell('b', 0.02, 0.05, 0.07, 0.02 + s * 0.07, 0, 0, N, 'neon'); const Q: [number, number, number][] = [[-0.4, 0, 0], [-0.2, 0.06, 1], [0.03, 0.14, 2], [0.27, 0.03, 3]]; for (const [x, y, i] of Q) { const s = g.sub(x, 0, PI / 2, 0.82); person(K, s, 0, 0, 0, hue5(v, 1 + i * 2), { y: y / 0.82, legs: 0x2a2c48, sit: i === 2, step: i === 2 ? undefined : 0.06, L: i ? [-0.05, 0.25, 0.03] : [-0.03, 0.12, 0.06], R: i ? [0.05, 0.25, 0.03] : [0.03, 0.12, -0.05] }); } }
  // l'allée de dalles claires, l'arbre dans son anneau
  for (let i = 0; i < 9; i++) f.add(new THREE.CylinderGeometry(0.095, 0.095, 0.006, 6), -1.0 + i * 0.27 + (i % 2) * 0.02, -0.001, 1.41 - (i % 2) * 0.05, i % 3 === 1 ? mixC(N, 0xf0f2f6, 0.6) : 0xe4e6ee); tree(f, 1.0, 1.12, 1.1, 0x4aa884); f.add(new THREE.TorusGeometry(0.11, 0.008, 3, 12).rotateX(PI / 2), 1.0, 0.1, 1.12, N, 'neon');
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), N = NEON5[v]; track(f, { c: TRACK5[v], line: N, a: 0x2a7a6a, b: 0x348a76, kerb: 0xe8ecf2, lit: 'neon' }, true); moon(f, 14, (s, i) => ((i * 3 + s) % 3 ? mixC(hue5(v, i / 2), 0x23253e, 0.45) : 0xc8ccd8), v, true); leap(f, v, true);
  { const g = f.sub(0, -1.4); g.shell('', 0.62, 0.24, 0.03, 0, 0.52, 0, 0x181a2c); g.shell('rltbd', 0.42, 0.1, 0.004, 0, 0.58, 0.017, 0xffffff, 'neon'); } f.shell('b', 0.72, 0.008, 0.15, -1.12, 0, 1.0, N, 'neon', 0, Math.atan2(0.14, 0.26)); f.cup(0.15, 0.17, 0.02, 7, 1.3, 0, 0.2, 0xf0dca8); f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 7).rotateX(PI / 2), -0.56, 0.29, 1.24, N, 'neon'); f.shell('b', 0.5, 0.12, 0.08, 0.25, 0, 1.24, 0xf28ac8); f.ball(0.14, 1.0, 0.28, 1.12, 0x4aa884, false, 1, 1, 1, 0);
}
