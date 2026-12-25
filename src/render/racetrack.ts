import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, H, dk, IRON } from './maquette';
import { folk, type FolkO } from './barber';
import { tree } from './police';
import { ground, tufts } from './stable';
import { crowd, digits, loft, pawn, taken, type Seat } from './football';
import { TEAM_A, TEAM_B, TEAM_EMBLEM, TEAM_FLAG, team } from './teamPaint';

/**
 * Le circuit automobile (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 14g, 25 déc. 2026), à l'époque moderne et
 * au futur, de -1,5 à 1,5, l'entrée vers +z. Le grand prix (`shows/grandprix.ts`) se court par-dessus : l'anneau (`R`, `TW`),
 * sa hauteur (`TOP`), la ligne et son portique, la voie des stands et ses six garages, la place du podium sont les siens, et la
 * foule du grand prix se lève aux places de `gpSeats`. `bare` : sans les bolides ni ceux qui se tiennent sur leur passage.
 * - Époque moderne, la caravane : une famille en vacances s'est trompée de route. Sa caravane mène la course, et tous les
 *   bolides attendent derrière. La tour de contrôle est un casque de pilote géant, visière allumée.
 * - Âge futuriste, la course contre la montre : la piste suspendue est la lunette d'une montre-bracelet géante, dont l'aiguille
 *   des secondes chasse le peloton.
 */
export const R = 1.06, TW = 0.26;
export const CARS = [0xe8322a, 0x2a6ae8, 0xf2c23a, 0x2ab84a, 0xf4f4f0, 0xe8642a, 0x9a4ae8, 0x1a1a1e];
/** Le dessus de la piste (repère du bâtiment), à chaque âge : les bolides du grand prix y roulent */
export const TOP = (age: number) => (age >= 5 ? 0.08 : 0.018);
const WHITE = 0xf6f4ee, LIT = 0xffe2a0, INK = 0x26262e, IN = R - TW / 2, OUT = R + TW / 2;

/** Un bolide de course (long de x), dans les pièces q, en (x, y, z), orienté de `ry` (son avant vers +x local) */
export function racer(q: Parts, x: number, y: number, z: number, ry: number, c: number, hover: boolean) {
  const g = new Lean(q, x, z, ry, 1, y), K = 0x1a1a1e;
  if (hover) {
    // une goutte sans roues : sa coque, sa verrière, ses dérives, le halo qui la porte et sa traînée
    g.add(new THREE.OctahedronGeometry(1, 1).scale(0.13, 0.026, 0.045), 0, 0.032, 0, c); g.ball(0.026, 0.01, 0.052, 0, 0x9fe8ff, false, 1.6, 0.7, 0.9, 0);
    for (const s of [-1, 1]) g.shell('b', 0.05, 0.034, 0.007, -0.085, 0.034, s * 0.036, dk(c, 0.72)); g.shell('b', 0.026, 0.006, 0.1, -0.095, 0.066, 0, dk(c, 0.72));
    g.shell('b', 0.15, 0.006, 0.07, 0, 0.004, 0, 0x6ae4ff); for (const s of [-1, 1]) g.shell('b', 0.11, 0.005, 0.012, -0.17, 0.026, s * 0.018, 0x6ae4ff); return;
  }
  // la monoplace : nez effilé, pontons, cockpit et casque, aileron avant et arrière, quatre roues larges
  g.shell('b', 0.17, 0.028, 0.046, -0.005, 0.014, 0, c); g.add(new THREE.ConeGeometry(0.024, 0.075, 4, 1, true).rotateZ(-PI / 2).rotateX(PI / 4), 0.115, 0.027, 0, c);
  for (const s of [-1, 1]) { g.shell('b', 0.075, 0.022, 0.02, -0.015, 0.013, s * 0.033, dk(c, 0.85)); g.shell('b', 0.02, 0.028, 0.005, -0.09, 0.036, s * 0.046, K); }
  g.shell('b', 0.042, 0.014, 0.03, 0.008, 0.041, 0, K); g.ball(0.015, 0, 0.06, 0, WHITE, false, 1, 1, 1, 0); g.shell('b', 0.024, 0.005, 0.112, 0.152, 0.012, 0, dk(c, 0.62)); g.shell('b', 0.028, 0.007, 0.1, -0.092, 0.063, 0, c);
  for (const [a, b] of [[0.078, -0.05], [0.078, 0.05], [-0.062, -0.052], [-0.062, 0.052]]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 7).rotateX(PI / 2), a, 0.02, b, K);
}

/** Un figurant dont les mains se donnent depuis ses pieds, où qu'il soit perché */
const person = (K: ModelKit, f: Lean, x: number, z: number, ry: number, body: number, o: FolkO = {}): Lean => { const y = o.y ?? 0, m = (q?: V3): V3 | undefined => q && [q[0], q[1] + y, q[2]]; return folk(K, f, x, z, ry, body, { ...o, L: m(o.L), R: m(o.R) }); };
/** L'anneau, de `a` à `b` comptés depuis la ligne (vers +x, le sens de la course) */
const ring = (f: Lean, n: number, r0: number, r1: number, y: number, c: number | ((i: number) => number | null), glow: Glow = false, a = 0, b = 2 * PI) =>
  loft(f, n, PI / 2 - b, PI / 2 - a, () => [[r0, y], [r1, y]], typeof c === 'number' ? c : (_, i) => c(i), glow, false, 1);
/** Le repère posé sur l'anneau, à l'angle `a` depuis la ligne et au rayon `r` : +x dans le sens de la course, +z vers le dehors */
const onRing = (f: Lean, a: number, r: number) => f.sub(Math.sin(a) * r, Math.cos(a) * r, a);

// ---------- les tribunes des coins ----------

/** Un gradin de coin, entre l'anneau et les bords de la parcelle : plus on monte, plus il se resserre vers le coin */
interface Corner { r: number; dr: number; dy: number; y: number; rows: number; min: number; edge: number }
const BACK: Record<number, Corner> = { 4: { r: 1.27, dr: 0.072, dy: 0.056, y: 0.05, rows: 6, min: 0.2, edge: 1.475 }, 5: { r: 1.29, dr: 0.07, dy: 0.062, y: 0.06, rows: 6, min: 0.36, edge: 1.475 } };
/** L'écart d'un rang avec l'axe de la parcelle : ce qu'il faut pour qu'il n'en sorte pas */
const slip = (c: Corner, s: number) => Math.max(c.min + s * 0.02, Math.acos(Math.min(1, c.edge / (c.r + (s + 1) * c.dr))) + 0.012);
/** Les spectateurs du circuit : le modèle les assoit, le grand prix lève leurs écharpes (`gpSpots`) */
export function gpSeats(age: number): Seat[] {
  const a = age >= 5 ? 5 : 4, c = BACK[a], out: Seat[] = [];
  for (const m of [0, 1]) for (let s = 0; s < c.rows; s++) {
    const e = slip(c, s) + 0.03, t0 = -PI + m * (PI / 2) + e, t1 = -PI / 2 + m * (PI / 2) - e, r = c.r + (s + 0.5) * c.dr, n = Math.floor(((t1 - t0) * r) / 0.108);
    for (let i = 0; i < n; i++) { const t = t0 + ((i + 0.5) / n) * (t1 - t0); out.push({ x: r * Math.cos(t), y: c.y + s * c.dy, z: r * Math.sin(t), ry: Math.atan2(-Math.cos(t), -Math.sin(t)), t, tier: m, row: s, i }); }
  }
  return out.filter((s) => taken(s, a === 4 ? 0.84 : 0.97, a === 4 ? 41 : 52));
}
/** Les deux tribunes du fond : chaque rang, sa contremarche, ses joues et son dos là où le rang suivant ne le cache pas */
function corners(f: Lean, c: Corner, n: number, seat: (row: number, i: number, m: number) => number, riser: number, wall: number, back: [number, number, (j: number, i: number) => number | null, Glow]) {
  for (const m of [0, 1]) for (let s = 0; s < c.rows; s++) {
    const e = slip(c, s), A = -PI + m * (PI / 2), B = A + PI / 2, t0 = A + e, t1 = B - e, r0 = c.r + s * c.dr, r1 = r0 + c.dr, y = c.y + s * c.dy, k = Math.max(3, Math.round((n * (t1 - t0)) / (PI / 2)));
    loft(f, k, t0, t1, () => [[r0, s ? y - c.dy : 0], [r0, y], [r1, y]], (j, i) => (j ? seat(s, i, m) : riser), false, false, 1);
    const q = (r: number, t: number, h: number) => f.w(r * Math.cos(t), h, r * Math.sin(t)); for (const t of [t0, t1]) quad(f.p, q(r0, t, 0), q(r1, t, 0), q(r1, t, y), q(r0, t, y), wall, false, true);
    const e2 = s + 1 < c.rows ? slip(c, s + 1) : PI / 4; if (s + 1 < c.rows) { loft(f, 1, t0, A + e2, () => [[r1, y], [r1, 0]], wall, false, false, 1); loft(f, 1, B - e2, t1, () => [[r1, y], [r1, 0]], wall, false, false, 1); } else loft(f, k, t0, t1, () => [[r1, y], [r1, y + 0.05], [r1 + 0.012, y + 0.05], [r1 + 0.012, 0]], (j) => (j === 0 ? riser : wall), false, false, 1);
    // le dos du dernier rang, habillé
    if (s + 1 === c.rows) { const [y0, h, col, glow] = back; loft(f, k * 2, t0 + 0.02, t1 - 0.02, () => [[r1 + 0.015, y0 + 2 * h], [r1 + 0.015, y0 + h], [r1 + 0.015, y0]], col, glow, false, 1); }
  }
}
/** La ligne de départ à damier, et les cases de la grille */
function startLine(f: Lean, y: number, line: number, glow: Glow) {
  const flat = (w: number, d: number, x: number, z: number, c: number) => quad(f.p, f.w(x - w / 2, y, z + d / 2), f.w(x + w / 2, y, z + d / 2), f.w(x + w / 2, y, z - d / 2), f.w(x - w / 2, y, z - d / 2), c, glow);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) flat(0.03, TW / 8, -0.012 + j * 0.03, IN + (i + 0.5) * (TW / 8), (i + j) % 2 ? INK : WHITE);
  for (let i = 0; i < 6; i++) { const g = onRing(f, -0.02 - i * 0.15, R + (i % 2 ? 1 : -1) * 0.065), b = new Lean(g.p, g.x0, g.z0, g.ry, 1, f.base); for (const [w, d, x, z] of [[0.006, 0.1, 0, 0], [0.04, 0.006, -0.02, 0.05], [0.04, 0.006, -0.02, -0.05]]) quad(b.p, b.w(x - w / 2, y, z + d / 2), b.w(x + w / 2, y, z + d / 2), b.w(x + w / 2, y, z - d / 2), b.w(x - w / 2, y, z - d / 2), line, glow); }
}
/** Une coque ronde par bandes de hauteur et par fuseaux (le premier fuseau devant, vers +z) */
function dome(f: Lean, x: number, y: number, z: number, r: V3, lat: [number, number], nj: number, ni: number, color: (j: number, i: number) => [number, Glow] | null) {
  const at = (j: number, i: number): V3 => { const h = lat[0] + ((lat[1] - lat[0]) * j) / nj, a = ((i - 0.5) / ni) * 2 * PI; return f.w(x + r[0] * Math.cos(h) * Math.sin(a), y + r[1] * Math.sin(h), z + r[2] * Math.cos(h) * Math.cos(a)); };
  for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const c = color(j, i); if (c) quad(f.p, at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i), c[0], c[1]); }
}

/** `bare` : sans les bolides qui tournent ni les figurants de la piste (le grand prix a les siens, `render/shows/grandprix.ts`) */
export function racetrack(p: Parts, age: number, K: ModelKit, bare = false, v = 0) {
  v = ((v % 3) + 3) % 3; if (age >= 5) age5(p, K, bare, v); else age4(p, K, bare, v);
}

/* ------------------------------------------ Époque moderne : la caravane ------------------------------------------ */

const TAR = 0x464c5c, CONC = [0xdcdad4, 0xd4dae0, 0xe4dcd0], VAN = [0x5ab0a8, 0xe88a5a, 0x7a9ad0];
/** Les garages des stands et leur casque : la tour de contrôle */
function pits(f: Lean, S: number) {
  f.shell('b', 1.12, 0.13, 0.18, 0, 0, -0.52, S); f.shell('b', 1.16, 0.016, 0.25, 0, 0.13, -0.5, 0x5a6470); for (let i = 0; i < 6; i++) { const x = -0.46 + i * 0.184; f.plate(0.15, 0.1, 0.004, x, 0, -0.43, LIT, true); f.plate(0.15, 0.022, 0.012, x, 0.102, -0.43, CARS[i]); f.plate(0.05, 0.03, 0.006, x - 0.04, 0, -0.428, 0xd84a3e); f.plate(0.03, 0.055, 0.006, x + 0.045, 0, -0.428, 0x5a6470); }
  // le casque : la bande du village, la visière et ses contrôleurs, la mentonnière, l'antenne
  const Y = 0.36, Z = -0.5, r: V3 = [0.235, 0.225, 0.25]; f.cyl(0.2, 0.22, 0.03, 14, 0, 0.146, Z, 0x3a3e48);
  dome(f, 0, Y, Z, r, [-0.95, PI / 2], 8, 16, (j, i) => { const k = Math.min(i, 16 - i), front = k <= 3; return front && (j === 2 || j === 3) ? [LIT, true] : front && j === 4 || k === 4 && j >= 2 && j <= 4 ? [INK, false] : j < 1 ? [team(TEAM_A, 0.8), false] : k === 0 || k === 8 ? [TEAM_B, false] : [TEAM_A, false]; });
  // la mentonnière, qui dépasse
  dome(f, 0, Y - 0.012, Z + 0.012, [r[0] * 1.12, r[1] * 1.02, r[2] * 1.2], [-1.0, -0.3], 2, 16, (j, i) => (Math.min(i, 16 - i) <= 4 ? [i === 0 ? TEAM_B : j ? WHITE : 0xd8dce2, false] : null));
  { const at = (k: number, m: number): V3 => { const a = (k / 16) * 2 * PI, c = Math.cos(-0.3); return f.w(r[0] * m * c * Math.sin(a), Y - 0.012 + r[1] * 1.02 * Math.sin(-0.3), Z + 0.012 + r[2] * (m + 0.08 * (m > 1 ? 1 : 0)) * c * Math.cos(a)); }; for (let k = -4.5; k < 4; k++) quad(f.p, at(k, 1.12), at(k + 1, 1.12), at(k + 1, 0.96), at(k, 0.96), WHITE); }
  for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 9).rotateZ(PI / 2), s * 0.226, Y + 0.0, Z + 0.03, 0xf2c23a); }
  for (const [x, c] of [[-0.09, 0x2a3240], [0.03, 0x4a2a30], [0.11, 0x2a3240]]) { f.shell('b', 0.042, 0.055, 0.004, x, Y - 0.05, Z + 0.25 - Math.abs(x) * 0.2, c); f.shell('b', 0.024, 0.026, 0.004, x, Y + 0.005, Z + 0.25 - Math.abs(x) * 0.2, c); } f.wall(0.004, 0.006, 0.16, 4, 0.06, Y + 0.2, Z - 0.05, 0x8a94a0); f.ball(0.013, 0.06, Y + 0.37, Z - 0.05, 0xff4a3a, true, 1, 1, 1, 0);
}
/** Le portique de la ligne, ses feux et le nom de l'arrivée en damier */
function gantry(f: Lean, y: number, post: number, beam: number, glow: Glow) {
  for (const s of [-1, 1]) f.shell('tb', 0.03, 0.32, 0.03, 0, 0, R + s * (TW / 2 + 0.055), post); f.shell('', 0.04, 0.062, TW + 0.16, 0.004, 0.298, R, beam); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) f.shell('rtbdf', 0.004, 0.026, 0.038, 0.0265, 0.303 + j * 0.026, R - 0.152 + i * 0.038, (i + j) % 2 ? INK : WHITE, glow); void y;
}
/** La voiture de la famille et sa caravane, l'attelage à l'origine, vers +x */
function holiday(g: Lean, v: number) {
  const c = [0xf08a3a, 0x3a8ad0, 0xd84a4a][v], V = VAN[v];
  { const a = new Lean(g.p, g.X(0.16, 0), g.Z(0.16, 0), g.ry, 1, g.base); a.shell('b', 0.23, 0.05, 0.11, 0, 0.022, 0, c); a.shell('b', 0.15, 0.042, 0.1, -0.03, 0.072, 0, 0xa8d4e4); a.shell('b', 0.155, 0.008, 0.104, -0.03, 0.112, 0, c); for (const u of [-0.105, -0.03, 0.045]) a.shell('tb', 0.008, 0.042, 0.103, u, 0.072, 0, c); for (const [u, s] of [[-0.07, 1], [-0.07, -1], [0.07, 1], [0.07, -1]]) a.add(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 8).rotateX(PI / 2), u, 0.024, s * 0.052, INK); a.shell('l', 0.005, 0.014, 0.022, 0.116, 0.045, 0.036, 0xfff4c8, true); a.shell('l', 0.005, 0.014, 0.022, 0.116, 0.045, -0.036, 0xfff4c8, true);
    // sur le toit : les valises, le matelas pneumatique, le parasol qui dépasse
    a.shell('b', 0.075, 0.03, 0.06, -0.07, 0.12, -0.015, 0x8a5a34); a.shell('b', 0.055, 0.026, 0.05, 0.0, 0.12, 0.018, 0xd8b04a); a.shell('b', 0.05, 0.022, 0.044, -0.065, 0.15, -0.01, 0xc84a5a); for (let i = 0; i < 4; i++) a.shell('b', 0.02, 0.016, 0.09, -0.03 + i * 0.02, 0.146 + (i > 1 ? -0.0 : 0), 0, i % 2 ? WHITE : 0x3a9ad0); a.tube([-0.14, 0.135, 0.045], [0.07, 0.135, 0.045], 0.009, 0xf2c23a, false, 5); }
  g.tube([-0.02, 0.035, 0], [0.05, 0.035, 0], 0.005, IRON, false, 4);
  { const a = new Lean(g.p, g.X(-0.2, 0), g.Z(-0.2, 0), g.ry, 1, g.base), prof: [number, number][] = [[-0.17, 0.03], [-0.185, 0.1], [-0.165, 0.185], [-0.12, 0.205], [0.12, 0.205], [0.165, 0.18], [0.18, 0.1], [0.165, 0.03]], w = 0.078;
    for (let i = 0; i < 7; i++) { const [x0, y0] = prof[i], [x1, y1] = prof[i + 1]; quad(a.p, a.w(x0, y0, -w), a.w(x0, y0, w), a.w(x1, y1, w), a.w(x1, y1, -w), i === 0 || i === 6 ? V : 0xf6f0e2, false, true); }
    for (const s of [-1, 1]) { const q = (x: number, y: number) => a.w(x, y, s * w); quad(a.p, q(-0.17, 0.03), q(0.165, 0.03), q(0.18, 0.1), q(-0.185, 0.1), V, false, true); quad(a.p, q(-0.185, 0.1), q(0.18, 0.1), q(0.165, 0.18), q(-0.165, 0.185), 0xf6f0e2, false, true); quad(a.p, q(-0.165, 0.185), q(0.165, 0.18), q(0.12, 0.205), q(-0.12, 0.205), 0xf6f0e2, false, true); a.add(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 9).rotateX(PI / 2), 0, 0.03, s * 0.08, INK); a.add(new THREE.CylinderGeometry(0.015, 0.015, 0.015, 7).rotateX(PI / 2), 0, 0.03, s * 0.0805, 0xd8dce0);
      for (const x of [-0.1, 0.09]) { a.shell(s > 0 ? 'rlbd' : 'rlbf', 0.075, 0.056, 0.004, x, 0.112, s * 0.08, 0xffe8b0, true); a.shell(s > 0 ? 'rlbd' : 'rlbf', 0.016, 0.056, 0.005, x - 0.03, 0.112, s * 0.0805, 0xe86a7a); a.shell(s > 0 ? 'rlbd' : 'rlbf', 0.016, 0.056, 0.005, x + 0.03, 0.112, s * 0.0805, 0xe86a7a); } }
    a.plate(0.055, 0.135, 0.004, 0, 0.04, 0.0805, dk(V, 0.8)); a.shell('b', 0.05, 0.012, 0.05, 0.03, 0.205, 0, 0xd8dce0); a.tube([-0.06, 0.205, 0.03], [-0.06, 0.29, 0.03], 0.003, IRON, false, 3); for (const h of [0.25, 0.275]) a.tube([-0.09, h, 0.03], [-0.03, h, 0.03], 0.0025, IRON, false, 3);
    // la vitre de derrière et les deux petits qui font coucou, le vélo accroché, le linge qui sèche sur le toit
    a.shell('rtbdf', 0.004, 0.07, 0.115, -0.183, 0.106, 0, 0x9ad0e0); for (const s of [-1, 1]) { a.shell('b', 0.02, 0.026, 0.026, -0.19, 0.11, s * 0.028, 0xe8b894); a.shell('b', 0.021, 0.008, 0.028, -0.19, 0.136, s * 0.028, s > 0 ? 0x6a4028 : 0xe8c05a); a.tube([-0.19, 0.115, s * 0.045], [-0.2, 0.165, s * 0.062], 0.006, 0xe8b894, false, 3); }
    for (const [x, c2] of [[-0.12, 0xd84a5a], [-0.08, 0xf2c23a], [-0.035, WHITE], [0.02, 0x3a9ad0], [0.07, 0xe88a5a]] as [number, number][]) a.shell('b', 0.032, 0.036, 0.004, x, 0.22, -0.045, c2); a.tube([-0.15, 0.258, -0.045], [0.11, 0.258, -0.045], 0.0022, WHITE, false, 3); for (const x of [-0.15, 0.11]) a.tube([x, 0.2, -0.045], [x, 0.262, -0.045], 0.004, IRON, false, 3); }
}
function age4(p: Parts, K: ModelKit, bare: boolean, v: number) {
  const f = new Lean(p), S = CONC[v], Y = TOP(4) - 0.012;
  f.add(new THREE.CircleGeometry(IN + 0.01, 40).rotateX(-PI / 2), 0, -0.002, 0, 0x74ac5a); ring(f, 56, IN, OUT, Y, TAR); ring(f, 56, R - 0.004, R + 0.004, Y + 0.0015, (i) => (i % 2 ? WHITE : null)); for (const [a, b] of [[IN - 0.035, IN + 0.004], [OUT - 0.004, OUT + 0.035]]) ring(f, 60, a, b, Y + 0.002, (i) => (i % 2 ? 0xe03a30 : WHITE), 'neon'); startLine(f, Y + 0.0025, WHITE, false);
  // la voie des stands
  quad(p, f.w(-0.58, 0.001, -0.27), f.w(0.58, 0.001, -0.27), f.w(0.58, 0.001, -0.44), f.w(-0.58, 0.001, -0.44), dk(TAR, 1.14)); for (const s of [-1, 1]) quad(p, f.w(s * 0.58, 0.001, -0.27), f.w(s * 0.7, 0.001, -0.66), f.w(s * 0.56, 0.001, -0.78), f.w(s * 0.5, 0.001, -0.42), dk(TAR, 1.14), false, true); f.shell('b', 1.1, 0.004, 0.008, 0, 0.001, -0.275, 0xf2c23a);
  pits(f, S); gantry(f, Y, 0x5a6470, 0x2a2e36, false);
  // les tribunes des coins du fond, leurs fanions, le public
  const SE = [0xd84a3e, 0xf2f0ea, 0x3a6ab8]; corners(f, BACK[4], 9, (s, i, m) => dk(SE[(Math.floor(i / 2) + m + (s > 2 ? 1 : 0)) % 3], 0.96 - (s % 2) * 0.08), 0x9aa0a6, S, [0.2, 0.05, (j, i) => ((i + j) % 2 ? INK : WHITE), false]);
  crowd(K, f, gpSeats(4), 1, 41, (g, s, h) => pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.5, H(h, 5) < 0.25 ? TEAM_A : CARS[Math.floor(H(h, 6) * 7)], h, { up: H(h, 11) > 0.8, hat: H(h, 7) < 0.45 ? [0xe8322a, 0xf6f4ee, 0xf2c23a][Math.floor(H(h, 8) * 3)] : undefined, scarf: H(h, 12) > 0.95 ? 0xe8322a : undefined }));
  const c = BACK[4], rt = c.r + c.rows * c.dr, yt = c.y + (c.rows - 1) * c.dy; for (const m of [-1, 1]) for (let i = -1; i <= 1; i++) { const a = PI + m * (PI / 4 + i * 0.2), x = Math.sin(a) * rt, z = Math.cos(a) * rt; f.wall(0.007, 0.009, 0.34, 4, x, yt, z, 0xc8ccd0); f.shell('b', 0.16, 0.1, 0.004, x - Math.sign(x) * 0.082, yt + 0.23, z, i ? CARS[(i + 1 + (m > 0 ? 1 : 0)) % 3] : TEAM_FLAG); }
  infield4(f, K, bare, S); around4(f, K, bare);
  // la course : la caravane devant, et tout le monde derrière
  if (!bare) { const q = K.turn(f.w(0, 0, 0), [0, 1, 0], 0.075), g = new Lean(q, 0, 0, 0, 1, Y + 0.002), a0 = 0.72; holiday(onRing(g, a0, R), v); for (let i = 0; i < 7; i++) { const a = a0 - 0.52 - i * 0.135, r = R + (i % 2 ? 1 : -1) * 0.06 + (i === 0 ? 0.03 : 0); racer(q, Math.sin(a) * r, Y + 0.002, Math.cos(a) * r, a + (i === 1 ? 0.16 : i === 2 ? -0.12 : 0), CARS[i === 4 ? 6 : i], false); } }
  if (K.far) far4(K.far(), v);
}
/** Dans l'anneau : l'écran du classement, le podium qui attend, le campement des amateurs et son barbecue */
function infield4(f: Lean, K: ModelKit, bare: boolean, S: number) {
  // l'écran : première, une caravane
  { const g = f.sub(0.6, 0.06, -0.12); for (const s of [-1, 1]) g.shell('tb', 0.022, 0.2, 0.022, s * 0.15, 0, 0, 0x5a6470); g.shell('b', 0.42, 0.27, 0.035, 0, 0.16, 0, 0x22262e); const N = 'neon', c = 0xffe08a; digits(new Lean(g.p, g.X(-0.13, 0), g.Z(-0.13, 0), g.ry, 1, g.base), '1', 0.215, 0.0185, 0xffffff, N); const y = 0.215; g.plate(0.2, 0.085, 0.004, 0.05, y + 0.036, 0.0185, c, N); g.plate(0.16, 0.022, 0.004, 0.05, y + 0.121, 0.0185, c, N); for (const x of [0.005, 0.095]) g.plate(0.055, 0.034, 0.005, x, y + 0.075, 0.0215, 0x3a8ad0, N); g.plate(0.035, 0.01, 0.004, 0.165, y + 0.036, 0.0185, c, N); for (const [r, d, k] of [[0.03, 0.0225, 0x22262e], [0.02, 0.0245, 0xffffff]]) g.add(new THREE.CircleGeometry(r, 9), 0.05, y + 0.026, d, k, k === 0xffffff ? N : false); for (let i = 0; i < 6; i++) g.plate(0.03, 0.02, 0.004, -0.15 + i * 0.06, 0.175, 0.0185, CARS[i], N); g.shell('rltbf', 0.36, 0.2, 0.004, 0, 0.19, -0.0195, TEAM_A); }
  // le podium, son gardien qui s'impatiente
  if (!bare) { for (const [dx, h, c] of [[0, 0.08, 0xf2c23a], [-0.11, 0.055, 0xdfe4ea], [0.11, 0.04, 0xd08a4a]]) { f.shell('b', 0.1, h, 0.09, 0.14 + dx, 0, 0.5, 0xf4f2ee); f.plate(0.1, 0.012, 0.004, 0.14 + dx, h - 0.014, 0.546, c); } f.shell('b', 0.4, 0.2, 0.012, 0.14, 0, 0.43, 0x22262e); for (let i = 0; i < 6; i++) f.plate(0.05, 0.036, 0.004, -0.01 + i * 0.06, 0.14, 0.437, CARS[i]); const g = person(K, f, 0.34, 0.56, 0.3, 0x2e3a4e, { L: [-0.03, 0.14, 0.05], R: [0.03, 0.14, 0.05], work: { s: 1, amp: 0.2, freq: 1.6 } }); g.wall(0.024, 0.01, 0.04, 6, 0, 0.15, 0.06, 0xf2c23a); g.shell('b', 0.024, 0.012, 0.024, 0, 0.138, 0.06, 0x3a2a22); }
  // le campement : trois tentes, le barbecue, une chaise longue
  for (const [x, z, r, c] of [[-0.64, 0.02, 0.4, 0xe8642a], [-0.66, 0.34, 0.1, 0x3a8ad0], [-0.38, 0.62, -0.5, 0xf2c23a]]) { const g = f.sub(x, z, r), q = (a: number, h: number, b: number) => g.w(a, h, b); for (const s of [-1, 1]) quad(g.p, q(s * 0.1, 0, 0.11), q(s * 0.1, 0, -0.11), q(0, 0.13, -0.09), q(0, 0.13, 0.12), s > 0 ? c : dk(c, 0.82), false, true); quad(g.p, q(-0.085, 0, -0.1), q(0.085, 0, -0.1), q(0, 0.125, -0.09), q(0, 0.125, -0.09), dk(c, 0.7), false, true); quad(g.p, q(-0.06, 0, 0.09), q(0.06, 0, 0.09), q(0, 0.1, 0.1), q(0, 0.1, 0.1), LIT, true); }
  { const g = f.sub(-0.34, 0.26, 0.3); g.wall(0.036, 0.024, 0.026, 8, 0, 0.055, 0, 0x2a2a30); g.cyl(0.033, 0.033, 0.004, 8, 0, 0.074, 0, 0xff8a3a, true); for (let i = 0; i < 3; i++) g.tube([0, 0.056, 0], [Math.cos(i * 2.1) * 0.036, 0, Math.sin(i * 2.1) * 0.036], 0.004, IRON, false, 3); for (let i = 0; i < 3; i++) g.shell('b', 0.034, 0.008, 0.008, 0, 0.08, -0.014 + i * 0.014, 0xa8482a); person(K, g, 0.0, -0.09, 0, 0xe8322a, { hat: 'cap', hatColor: 0xf6f4ee, apron: 0xf6f4ee, R: [0.02, 0.11, 0.07], work: { s: 1, amp: 0.25, freq: 1 } }); person(K, g, 0.13, 0.03, -1.8, 0x3a8a5a, { R: [0.04, 0.13, 0.05] }); }
  // un mécanicien par garage, les bras ballants ; un transporteur derrière
  if (!bare) for (const i of [0, 1, 3, 5]) person(K, f, -0.42 + i * 0.184, -0.33, H(i, 3) - 0.3, CARS[i], { hat: 'cap', hatColor: CARS[i], ...(i % 2 ? { L: [-0.045, 0.09, 0.03] as V3, R: [0.045, 0.09, 0.03] as V3 } : {}) });
  for (const s of [-1, 1]) { const g = f.sub(s * 0.33, -0.7, 0); g.shell('b', 0.3, 0.1, 0.085, 0, 0.024, 0, s > 0 ? CARS[0] : CARS[2]); g.shell('b', 0.07, 0.08, 0.08, s * 0.19, 0.022, 0, WHITE); for (const u of [-0.1, 0.08, 0.19]) for (const t of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 7).rotateX(PI / 2), s * u, 0.02, t * 0.042, INK); } void S;
}
/** Autour : la pancarte de la plage et la barrière enfoncée, les murs de pneus, les commissaires, le talus */
function around4(f: Lean, K: ModelKit, bare: boolean) {
  // l'erreur : deux traces de pneus, de la rue à la piste, entre les morceaux de la barrière
  ground(f, -1.2, 1.2, 0.25, 0.25, 0xc8a878, 171, -0.004, 16, 5); for (const s of [-1, 1]) { const a: [number, number] = [-1.41 + s * 0.045, 1.41 + s * 0.045], b: [number, number] = [-0.86 + s * 0.045, 0.82 + s * 0.045]; quad(f.p, f.w(a[0] - 0.014, 0.004, a[1] - 0.014), f.w(a[0] + 0.014, 0.004, a[1] + 0.014), f.w(b[0] + 0.014, 0.004, b[1] + 0.014), f.w(b[0] - 0.014, 0.004, b[1] - 0.014), 0x5a4a3a, false, true); }
  for (const [x, z, r, t] of [[-1.3, 1.0, 0.78, 0.5], [-1.0, 1.3, 0.78, -0.45]]) { const g = f.sub(x, z, r); g.shell('tb', 0.03, 0.12, 0.03, 0, 0, 0, 0x5a6470); for (let i = 0; i < 4; i++) { const d = (t > 0 ? -1 : 1) * (0.03 + i * 0.05); g.shell('', 0.05, 0.026, 0.014, d, 0.09 + Math.abs(t) * (0.02 + i * 0.045), 0.02, i % 2 ? WHITE : 0xe03a30, false, t > 0 ? -0.7 : 0.7); } }
  { const g = f.sub(-1.38, 1.22, 0.35); g.shell('tb', 0.016, 0.3, 0.016, 0, 0, 0, 0x8a94a0); g.shell('b', 0.26, 0.12, 0.014, 0.05, 0.27, 0, 0x2a7ac0); quad(g.p, g.w(0.18, 0.27, 0.0075), g.w(0.24, 0.33, 0.0075), g.w(0.18, 0.39, 0.0075), g.w(0.18, 0.33, 0.0075), 0x2a7ac0, false, true); g.plate(0.012, 0.055, 0.004, 0.0, 0.285, 0.008, WHITE); quad(g.p, g.w(-0.05, 0.338, 0.011), g.w(0.05, 0.338, 0.011), g.w(0.02, 0.375, 0.011), g.w(-0.02, 0.375, 0.011), 0xf2c23a, false, true); g.plate(0.075, 0.01, 0.004, 0.1, 0.29, 0.008, WHITE); g.plate(0.075, 0.01, 0.004, 0.11, 0.31, 0.008, WHITE); g.ball(0.016, 0.12, 0.36, 0.012, 0xf2c23a, false, 1, 1, 0.4, 0); }
  person(K, f, -1.12, 1.12, -2.3, 0xf08a2a, { hat: 'cap', hatColor: 0xf08a2a, legs: 0xf6f4ee, R: [0.03, 0.2, 0.0], L: [-0.045, 0.1, 0.02] });
  // le commissaire à la ligne : son drapeau à damier est encore au repos, celui du bord de piste agite le bleu (« laissez passer »)
  if (!bare) { const g = person(K, f, 0.17, OUT + 0.09, PI, 0xf4f4f0, { hat: 'cap', hatColor: 0xf4f4f0, R: [0.05, 0.15, 0.04] }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.shell('b', 0.026, 0.026, 0.003, 0.065 + i * 0.026, 0.19 + j * 0.026, 0.045, (i + j) % 2 ? INK : WHITE); g.tube([0.05, 0.1, 0.045], [0.05, 0.28, 0.045], 0.004, 0xc8ccd0, false, 3); }
  { const q = f.sub(-1.3, 0.34, 1.9), pv = q.w(0.05, 0.16, 0.03), h = q.on(K.sway(pv, [Math.sin(q.ry), 0, Math.cos(q.ry)], 0.5, 1.4), pv); person({ ...K, fan: undefined }, q, 0, 0, 0, 0xf08a2a, { hat: 'cap', hatColor: 0xf08a2a, legs: 0xf6f4ee, R: [0.05, 0.16, 0.03], L: [-0.05, 0.2, 0.02] }); h.tube([0.05, 0.16, 0.03], [0.05, 0.36, 0.03], 0.005, 0xc8ccd0, false, 3); h.shell('b', 0.15, 0.1, 0.004, 0.125, 0.255, 0.03, 0x2a6ae8); }
  // les murs de pneus : trois arcs, de part et d'autre de la ligne et à droite
  for (const [a, n] of [[0.34, 6], [-0.62, 5], [1.36, 7]]) for (let i = 0; i < n; i++) { const g = onRing(f, a + i * 0.052, OUT + 0.075); for (let k = 0; k < 2; k++) g.wall(0.032, 0.032, 0.028, 7, 0, k * 0.028, 0, (i + k) % 2 ? 0xe03a30 : INK); g.cyl(0.032, 0.032, 0.004, 7, 0, 0.056, 0, i % 2 ? 0xe03a30 : INK); }
  // le talus de droite : ceux qui sont venus avec la glacière
  { const P: [number, number, number, number][] = [[1.3, 1.12, 0xe8322a, 1], [1.17, 1.26, 0x3a6ab8, 0], [1.4, 0.92, 0xf2c23a, 0]]; for (const [x, z, c, k] of P) { const a = Math.atan2(-x, -z), g = f.sub(x, z, a); person(K, g, 0, 0, 0, c, { sit: true, y: 0.03, hat: k ? 'cap' : 'brim', hatColor: k ? 0xe8322a : 0xf2e2b8, L: [-0.04, k ? 0.2 : 0.08, 0.03], R: [0.04, k ? 0.2 : 0.08, 0.03] }); g.shell('b', 0.09, 0.03, 0.07, 0, 0, -0.01, dk(c, 0.7)); } f.shell('b', 0.09, 0.06, 0.06, 1.32, 0, 1.3, 0x3a9ad0); f.shell('b', 0.094, 0.014, 0.064, 1.32, 0.06, 1.3, WHITE); }
  tree(f, 1.37, 0.5, 0.95); tree(f, -1.37, 0.86, 0.95); tufts(f, [[-0.62, 1.42], [0.5, 1.42], [0.86, 1.36], [1.0, 1.43], [-1.42, 0.6], [-1.42, -0.2]]);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), S = CONC[v], Y = TOP(4) - 0.012; f.add(new THREE.CircleGeometry(IN + 0.01, 20).rotateX(-PI / 2), 0, -0.002, 0, 0x74ac5a); ring(f, 28, IN, OUT, Y, TAR); for (const [a, b] of [[IN - 0.035, IN + 0.004], [OUT - 0.004, OUT + 0.035]]) ring(f, 28, a, b, Y + 0.002, (i) => (i % 2 ? 0xe03a30 : WHITE)); quad(q, f.w(-0.03, Y + 0.004, OUT), f.w(0.03, Y + 0.004, OUT), f.w(0.03, Y + 0.004, IN), f.w(-0.03, Y + 0.004, IN), 0xb8b8b8);
  f.shell('b', 1.12, 0.14, 0.2, 0, 0, -0.52, S); f.plate(1.05, 0.09, 0.004, 0, 0.005, -0.42, LIT, true); dome(f, 0, 0.36, -0.5, [0.235, 0.225, 0.25], [-0.95, PI / 2], 4, 8, (j, i) => (j === 1 && (i < 2 || i > 6) ? [LIT, true] : [i === 0 || i === 4 ? TEAM_B : TEAM_A, false]));
  const SE = [0xd84a3e, 0x8a7a74, 0x3a6ab8, TEAM_A, 0xd8b04a]; corners(f, { ...BACK[4], rows: 3, dr: 0.144, dy: 0.112, y: 0.1 }, 5, (s, i, m) => SE[(i * 2 + s + m) % 5], 0x8a7a74, S, [0.2, 0.05, () => null, false]); const rt = BACK[4].r + 0.43; for (const m of [-1, 1]) { const a = PI + (m * PI) / 4, x = Math.sin(a) * rt, z = Math.cos(a) * rt; f.shell('tb', 0.014, 0.34, 0.014, x, 0.33, z, 0xc8ccd0); f.shell('b', 0.16, 0.1, 0.004, x - Math.sign(x) * 0.082, 0.56, z, TEAM_FLAG); }
  for (const s of [-1, 1]) f.shell('tb', 0.03, 0.32, 0.03, 0, 0, R + s * (TW / 2 + 0.055), 0x5a6470); f.shell('', 0.04, 0.062, TW + 0.16, 0.004, 0.298, R, 0x8a8a8a); { const g = f.sub(0.6, 0.06, -0.12); g.shell('b', 0.42, 0.27, 0.035, 0, 0.16, 0, 0x22262e); g.plate(0.2, 0.1, 0.004, 0.04, 0.23, 0.0185, 0xffe08a, 'neon'); g.plate(0.03, 0.15, 0.004, -0.13, 0.215, 0.0185, 0xffffff, 'neon'); }
  for (const [x, z, c] of [[-0.64, 0.02, 0xe8642a], [-0.66, 0.34, 0x3a8ad0], [-0.38, 0.62, 0xf2c23a]]) f.add(new THREE.ConeGeometry(0.13, 0.13, 4), x, 0.065, z, c); f.shell('b', 0.26, 0.12, 0.014, -1.33, 0.27, 1.22, 0x2a7ac0); f.shell('b', 0.3, 0.05, 0.05, 0.3, 0, OUT + 0.06, 0xa83a34); for (const s of [-1, 1]) f.shell('b', 0.36, 0.12, 0.085, s * 0.35, 0, -0.7, s > 0 ? CARS[0] : CARS[2]); for (const [x, z] of [[1.37, 0.5], [-1.37, 0.86]]) f.ball(0.1, x, 0.24, z, 0x6a9a48, false, 1, 1, 1, 0);
}

/* ------------------------------------------ Âge futuriste : la course contre la montre ------------------------------------------ */

const STEEL = [0xe4e8ee, 0xe6c68a, 0x8a94ac], DIAL = [0x223468, 0x1f5650, 0x5a2448], NEON = [0x5fe6ff, 0x7df0b4, 0xff9ad4], HAND = 0xff4a5a;
/** Le cadran, le bracelet devant (vers la boucle) et derrière (dressé), en (z, hauteur) */
const FACE = 0.058, STRAP: [number, number][] = [[1.2, 0.078], [1.3, 0.08], [1.39, 0.062], [1.46, 0.016]];
const RISE: [number, number][] = [[-1.2, 0.078], [-1.27, 0.09], [-1.345, 0.15], [-1.4, 0.27], [-1.43, 0.42], [-1.44, 0.57], [-1.435, 0.72], [-1.405, 0.86], [-1.34, 0.96], [-1.25, 1.0]];
/** Un bracelet : le ruban qui suit `pts`, son envers, ses tranches, ses coutures lumineuses, ses trous (numéro du pan) */
function strap(f: Lean, pts: [number, number][], w: (i: number) => number, c: number, back: number, stitch: number | null, holes: number[], lit: number) {
  const s = Math.sign(pts[1][0] - pts[0][0]), n = pts.length, nor = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy); return [(-s * dy) / l, (s * dz) / l]; });
  /** un point du pan i : x, part du pan, retrait sous la surface */
  const at = (i: number, u: number, x: number, h: number): V3 => { const j = Math.min(n - 1, i + 1), m = (a: number, b: number) => a + (b - a) * u; return f.w(x, m(pts[i][1], pts[j][1]) + m(nor[i][1], nor[j][1]) * h, m(pts[i][0], pts[j][0]) + m(nor[i][0], nor[j][0]) * h); };
  const face = (i: number, u0: number, u1: number, a0: number, a1: number, b0: number, b1: number, h: number, col: number, glow: Glow, rev = false) => { const p = [at(i, s > 0 ? u1 : u0, s > 0 ? b0 : a0, h), at(i, s > 0 ? u1 : u0, s > 0 ? b1 : a1, h), at(i, s > 0 ? u0 : u1, s > 0 ? a1 : b1, h), at(i, s > 0 ? u0 : u1, s > 0 ? a0 : b0, h)]; if (rev) quad(f.p, p[3], p[2], p[1], p[0], col, glow); else quad(f.p, p[0], p[1], p[2], p[3], col, glow); };
  for (let i = 0; i + 1 < n; i++) {
    const a = w(i), b = w(i + 1); face(i, 0, 1, -a, a, -b, b, 0, c, false); face(i, 0, 1, -a, a, -b, b, -0.03, back, false, true);
    for (const m of [-1, 1]) { quad(f.p, at(i, 0, m * a, 0), at(i, 1, m * b, 0), at(i, 1, m * b, -0.03), at(i, 0, m * a, -0.03), back, false, true); if (stitch !== null) for (const [u0, u1] of [[0.08, 0.42], [0.58, 0.92]]) { const x = m * (a - 0.05); face(i, u0, u1, x - 0.008, x + 0.008, x - 0.008, x + 0.008, 0.003, stitch, 'neon'); } }
    if (holes.includes(i)) { const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), oct = (r: number, h: number, col: number, glow: Glow) => { const q = (k: number) => at(i, 0.5 + (Math.sin((k + 0.5) * (PI / 4)) * r) / L, Math.cos((k + 0.5) * (PI / 4)) * r, h); for (const [k, l, m, o] of [[7, 0, 1, 2], [7, 2, 3, 6], [6, 3, 4, 5]]) if (s > 0) quad(f.p, q(o), q(m), q(l), q(k), col, glow); else quad(f.p, q(k), q(l), q(m), q(o), col, glow); }; oct(0.058, 0.004, back, false); oct(0.044, 0.007, lit, 'neon'); }
  }
  { const i = n - 1, a = w(i), q = (x: number, h: number) => at(i, 0, x, h); quad(f.p, q(-a, 0), q(a, 0), q(a, -0.03), q(-a, -0.03), back, false, true); }
}
/** Une aiguille à plat, de `r0` à `r1`, large de `w`, pointée à l'angle `a` depuis la ligne */
function needle(f: Lean, a: number, r0: number, r1: number, w: number, y: number, c: number, core: number | null) {
  const g = f.sub(0, 0, a), q = (x: number, h: number, z: number) => g.w(x, h, z), t = r1 - w * 1.6; g.shell('', w, 0.012, t - r0, 0, y, (t + r0) / 2, c, 'neon'); for (const h of [y, y + 0.012]) quad(g.p, q(-w * 1.1, h, t), q(0, h, r1), q(0, h, r1), q(w * 1.1, h, t), c, 'neon', true); if (core !== null) g.shell('b', w * 0.4, 0.004, (t - r0) * 0.7, 0, y + 0.012, (t + r0) / 2, core);
}
function age5(p: Parts, K: ModelKit, bare: boolean, v: number) {
  const f = new Lean(p), Y = TOP(5) - 0.012, S = STEEL[v], N = NEON[v], D = DIAL[v];
  // la lunette : la piste, ses lisérés, le boîtier de métal ; le cadran et ses heures
  f.add(new THREE.CircleGeometry(IN - 0.02, 40).rotateX(-PI / 2), 0, FACE, 0, D); ring(f, 56, IN, OUT, Y, 0x39415e); ring(f, 56, R - 0.004, R + 0.004, Y + 0.002, (i) => (i % 2 ? N : null), 'neon'); ring(f, 56, IN + 0.004, IN + 0.018, Y + 0.002, N, 'neon'); ring(f, 56, OUT - 0.018, OUT - 0.004, Y + 0.002, N, 'neon'); startLine(f, Y + 0.0025, 0xf2f6ff, 'neon');
  loft(f, 48, 0, 2 * PI, () => [[IN - 0.03, FACE], [IN - 0.014, Y + 0.014], [IN, Y]], S, false, false, 1); loft(f, 48, 0, 2 * PI, () => [[OUT, Y], [OUT + 0.02, Y + 0.014], [OUT + 0.045, 0.045], [OUT + 0.03, -0.002]], (j) => (j === 2 ? dk(S, 0.8) : S), false, false, 1);
  for (let i = 0; i < 12; i++) { if (i === 3) continue; const g = f.sub(Math.sin((i * PI) / 6) * 0.82, Math.cos((i * PI) / 6) * 0.82, (i * PI) / 6); for (const x of i === 6 ? [-0.028, 0.028] : [0]) g.shell('b', i % 3 ? 0.032 : 0.044, 0.01, i % 3 ? 0.11 : 0.15, x, FACE, 0, i % 3 ? N : 0xffffff, 'neon'); }
  // les deux petits cadrans : le tourbillon, ses roues d'or, et les éliminés qui attendent
  for (const s of [-1, 1]) { f.cyl(0.19, 0.19, 0.004, 20, s * 0.5, FACE, 0.14, dk(D, 0.62)); f.add(new THREE.RingGeometry(0.186, 0.2, 24).rotateX(-PI / 2), s * 0.5, FACE + 0.006, 0.14, S); }
  { const G = 0xe8b84a, gear = (g: Lean, x: number, y: number, z: number, r: number, n: number, c: number) => { g.add(new THREE.RingGeometry(r * 0.62, r, n).rotateX(-PI / 2), x, y + 0.012, z, c); g.wall(r, r, 0.012, n, x, y, z, dk(c, 0.75)); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, h = g.sub(x + Math.sin(a) * (r + 0.008), z + Math.cos(a) * (r + 0.008), a); h.shell('b', r * 0.28, 0.012, 0.02, 0, y, 0, c); } for (let i = 0; i < 3; i++) g.shell('b', 0.014, 0.01, r * 1.3, x, y, z, c, false, 0, (i * PI) / 3); g.cyl(0.018, 0.018, 0.012, 7, x, y + 0.01, z, 0xd8405a); }; gear(f, 0.42, FACE + 0.006, 0.06, 0.05, 9, dk(G, 0.8)); const pv = f.w(0.53, 0, 0.17), t = f.on(K.turn(pv, [0, 1, 0], -0.5), pv); gear(t, 0.53, FACE + 0.012, 0.17, 0.095, 12, G); }
  pits5(f, S, N, bare); gantry(f, Y, S, 0x2a2e48, 'neon');
  // les tribunes du fond et leur monde
  corners(f, BACK[5], 9, (s, i, m) => dk(D, (i + m) % 3 ? 1.35 - s * 0.05 : 1.7), 0xd4dae4, 0xeef1f5, [0.17, 0.09, (j, i) => (j || i % 2 ? null : LIT), 'neon']); { const c = BACK[5]; for (const m of [0, 1]) for (let s = 0; s < c.rows; s += 2) { const e = slip(c, s) + 0.01; loft(f, 7, -PI + m * (PI / 2) + e, -PI / 2 + m * (PI / 2) - e, () => [[c.r + s * c.dr - 0.003, c.y + s * c.dy - 0.004], [c.r + s * c.dr - 0.003, c.y + s * c.dy - 0.016]], N, 'neon', true, 1); } }
  crowd(K, f, gpSeats(5), 1, 52, (g, s, h) => pawn(g, s.x, s.y, s.z, s.ry + (H(h, 9) - 0.5) * 0.5, H(h, 5) < 0.25 ? TEAM_A : [0xf4f6fa, 0xb88af0, 0x5ac8e8, 0xf0a04a, 0xe85a7a][Math.floor(H(h, 6) * 5)], h, { up: H(h, 11) > 0.8, scarf: H(h, 12) > 0.95 ? 0xe85a7a : undefined }));
  // le bracelet aux couleurs du village : dressé au fond, couché devant jusqu'à sa boucle, qui sert d'entrée ; les cornes
  strap(f, RISE, (i) => 0.42 - i * 0.008, TEAM_A, team(TEAM_A, 0.72), 0xf6f4ee, [3, 4, 5, 6], LIT); strap(f, STRAP, () => 0.42, TEAM_A, team(TEAM_A, 0.72), 0xf6f4ee, [], LIT); f.shell('rltbf', 0.3, 0.3, 0.004, 0, 0.42, -1.473, TEAM_EMBLEM);
  for (const s of [-1, 1]) for (const z of [-1, 1]) f.shell('b', 0.075, 0.1, 0.17, s * 0.465, 0, z * 1.215, S, false, 0, s * z * 0.24);
  for (const s of [-1, 1]) { f.shell('b', 0.05, 0.3, 0.05, s * 0.455, 0, 1.44, S); f.shell('rltbd', 0.014, 0.2, 0.004, s * 0.455, 0.05, 1.4665, N, 'neon'); } f.shell('', 0.96, 0.05, 0.05, 0, 0.28, 1.44, S); f.shell('b', 0.05, 0.024, 0.12, 0, 0.33, 1.44, S); f.plate(0.13, 0.13, 0.006, 0, 0.24, 1.466, TEAM_EMBLEM);
  around5(f, K, S, N);
  // les aiguilles : dix heures dix, et la trotteuse à rebours, qui rattrape le dernier
  f.wall(0.02, 0.03, 0.4, 8, 0, FACE, 0, S); f.cyl(0.045, 0.045, 0.075, 10, 0, 0.395, 0, S); needle(f, PI + PI / 3, 0.05, 0.5, 0.075, 0.4, 0xffffff, D); needle(f, PI - PI / 3, 0.05, 0.76, 0.056, 0.42, 0xffffff, D);
  { const q = K.turn(f.w(0, 0, 0), [0, 1, 0], 0.2), g = new Lean(q); const a0 = 0.4; if (!bare) for (let i = 0; i < 6; i++) { const a = a0 + 0.17 + (i ? 0.16 + i * 0.17 : 0), r = R + (i % 2 ? 1 : -1) * 0.06; racer(q, Math.sin(a) * r, TOP(5) + 0.004, Math.cos(a) * r, a, CARS[[2, 0, 1, 3, 5, 6][i]], true); } needle(g, a0, -0.2, 1.19, 0.032, 0.45, HAND, null); { const h = g.sub(0, 0, a0); for (const r of [0.96, 1.06, 1.16]) h.wall(0.005, 0.005, 0.38, 3, 0, Y + 0.004, r, HAND, 'neon'); h.shell('b', 0.02, 0.006, TW - 0.02, 0, Y + 0.004, R, HAND, 'neon'); } g.sub(0, 0, a0).cyl(0.05, 0.05, 0.012, 10, 0, 0.45, -0.22, HAND, 'neon'); g.cyl(0.03, 0.03, 0.03, 8, 0, 0.455, 0, 0xf6f4ee); }
  if (K.far) far5(K.far(), v);
}
/** Les stands, sous leur aile blanche, le podium, les bolides éliminés dans leur petit cadran */
function pits5(f: Lean, S: number, N: number, bare: boolean) {
  const c = 0x323a5a, flat = (a: [number, number][], y: number, col: number) => quad(f.p, f.w(a[0][0], y, a[0][1]), f.w(a[1][0], y, a[1][1]), f.w(a[2][0], y, a[2][1]), f.w(a[3][0], y, a[3][1]), col, false, true);
  flat([[-0.58, -0.28], [0.58, -0.28], [0.58, -0.44], [-0.58, -0.44]], FACE + 0.002, c); for (const s of [-1, 1]) flat([[s * 0.58, -0.28], [s * 0.7, -0.62], [s * 0.57, -0.74], [s * 0.5, -0.42]], FACE + 0.002, c); f.shell('b', 1.1, 0.004, 0.008, 0, FACE + 0.002, -0.285, 0xffd84a, 'neon');
  f.shell('b', 1.1, 0.11, 0.15, 0, FACE, -0.525, 0xe8ecf2); for (let i = 0; i < 6; i++) { const x = -0.46 + i * 0.184; f.plate(0.15, 0.095, 0.004, x, FACE, -0.45, LIT, true); f.plate(0.15, 0.02, 0.012, x, FACE + 0.095, -0.45, CARS[i], 'neon'); f.plate(0.05, 0.03, 0.006, x + 0.03, FACE, -0.448, 0x6a7690); }
  const W: [number, number][] = [[-0.38, 0.185], [-0.46, 0.225], [-0.56, 0.225], [-0.65, 0.17]]; for (let i = 0; i < 3; i++) { const [z0, y0] = W[i], [z1, y1] = W[i + 1]; quad(f.p, f.w(-0.6, y0, z0), f.w(0.6, y0, z0), f.w(0.6, y1, z1), f.w(-0.6, y1, z1), i === 1 ? 0x3c4668 : 0x2c3452, false, true); } f.shell('tb', 1.2, 0.012, 0.004, 0, 0.178, -0.378, N, 'neon'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.tube([s * 0.6, W[i][1], W[i][0]], [s * 0.6, W[i + 1][1], W[i + 1][0]], 0.007, S, false, 4);
  if (!bare) { for (const [dx, h, col] of [[0, 0.08, 0xf2c23a], [-0.11, 0.055, 0xdfe4ea], [0.11, 0.04, 0xd08a4a]]) { f.shell('b', 0.1, h, 0.09, 0.14 + dx, FACE, 0.5, 0xf4f6fa); f.plate(0.1, 0.012, 0.004, 0.14 + dx, FACE + h - 0.014, 0.546, col, 'neon'); } f.shell('b', 0.4, 0.2, 0.012, 0.14, FACE, 0.43, 0x2a3a5a); for (let i = 0; i < 6; i++) f.plate(0.05, 0.036, 0.004, -0.01 + i * 0.06, FACE + 0.14, 0.437, CARS[i], 'neon'); }
  for (const [x, z, r, i] of [[-0.52, 0.07, 0.35, 4], [-0.48, 0.2, 0.35, 5]]) racer(f.p, x, FACE + 0.018, z, r, CARS[i], true);
}
/** Autour du boîtier : la couronne que deux mécaniciens remontent, le poussoir du départ, un éliminé sur l'herbe, les arbres */
function around5(f: Lean, K: ModelKit, S: number, N: number) {
  { const x = (r: number, l: number, n: number) => new THREE.CylinderGeometry(r, r, l, n).rotateZ(PI / 2); f.add(x(0.04, 0.08, 8), 1.25, 0.13, 0, dk(S, 0.7)); f.add(x(0.105, 0.13, 14), 1.35, 0.13, 0, S); for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * 2 * PI; f.add(new THREE.BoxGeometry(0.11, 0.014, 0.02).rotateX(-a), 1.35, 0.13 + Math.sin(a) * 0.106, Math.cos(a) * 0.106, dk(S, 0.72)); } f.add(x(0.07, 0.006, 6), 1.418, 0.13, 0, HAND); }
  for (const s of [-1, 1]) person(K, f, 1.36, s * 0.21, s > 0 ? PI : 0, 0xf0a04a, { hat: 'helmet', hatColor: 0xf6f4ee, step: 0.03, L: [-0.03, s > 0 ? 0.17 : 0.09, 0.075], R: [0.03, s > 0 ? 0.2 : 0.12, 0.075], work: { s: 1, amp: 0.2, freq: 1.2 } });
  { const g = f.sub(Math.sin(1.05) * 1.27, Math.cos(1.05) * 1.27, 1.05); g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8).rotateX(PI / 2), 0, 0.055, 0, S); g.add(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10).rotateX(PI / 2), 0, 0.055, 0.065, HAND, 'neon'); person(K, g, 0.03, 0.22, PI, 0x4a5a8a, { hat: 'cap', hatColor: 0xf6f4ee, R: [0.02, 0.1, 0.1] }); }
  // l'éliminé : son bolide fume sur l'herbe, lui a la tête dans les mains
  { const g = f.sub(-1.17, 1.13, 0.6); g.shell('b', 0.16, 0.012, 0.1, 0, 0, 0, 0x8a94ac); racer(f.p, g.X(0, 0), f.base + 0.016, g.Z(0, 0), g.ry, CARS[4], true); K.smoke(...g.w(-0.08, 0.1, 0), 1); person(K, f, -1.02, 1.27, 0.5, CARS[4], { sit: true, y: 0.03, L: [-0.018, 0.085, 0.04], R: [0.018, 0.085, 0.04] }); f.shell('b', 0.09, 0.03, 0.06, -1.02, 0, 1.26, 0x8a94ac); const h = f.sub(-1.13, 1.33, 0.2); h.ball(0.026, 0, 0.02, 0, CARS[4], false, 1, 0.85, 1, 0); }
  person(K, f, -0.75, 1.36, 0.4, 0xb88af0, { L: [-0.05, 0.2, 0.02], R: [0.05, 0.2, 0.02], long: true }); person(K, f, 0.8, 1.36, -0.4, 0x5ac8e8, { R: [0.05, 0.19, 0.03] });
  for (const [x, z, s] of [[1.32, 1.32, 1.05], [-1.38, 0.82, 0.9]]) { tree(f, x, z, s, 0x4aa88a); f.add(new THREE.RingGeometry(0.085, 0.1, 14).rotateX(-PI / 2), x, 0.004, z, N, 'neon'); }
  tufts(f, [[-0.62, 1.44], [0.62, 1.42], [1.05, 1.4], [1.44, 0.95], [-1.44, 0.4], [-1.42, -0.25], [-1.44, 1.2]]);
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), Y = TOP(5) - 0.012, S = STEEL[v], N = NEON[v], D = DIAL[v]; f.add(new THREE.CircleGeometry(IN, 20).rotateX(-PI / 2), 0, FACE, 0, D); ring(f, 28, IN, OUT, Y, 0x39415e); ring(f, 28, IN - 0.02, IN + 0.018, Y + 0.004, N, 'neon'); ring(f, 28, OUT - 0.018, OUT + 0.02, Y + 0.004, N, 'neon'); loft(f, 28, 0, 2 * PI, () => [[OUT, Y], [OUT + 0.045, 0.045], [OUT + 0.03, -0.002]], S, false, false, 1);
  for (let i = 0; i < 12; i++) { if (i === 3) continue; const a = (i * PI) / 6, g = f.sub(Math.sin(a) * 0.82, Math.cos(a) * 0.82, a); g.shell('rltbdf'.replace('t', ''), 0.034, 0.008, 0.1, 0, FACE, 0, i % 3 ? N : 0xf6f8ff, 'neon'); }
  f.shell('b', 1.1, 0.11, 0.15, 0, FACE, -0.525, 0xe8ecf2); f.plate(1.05, 0.09, 0.004, 0, FACE, -0.45, LIT, true); f.shell('b', 1.2, 0.03, 0.25, 0, 0.185, -0.51, 0x343d5e);
  const SE = [0xf4f6fa, 0xb88af0, 0x5ac8e8, TEAM_A, 0xe85a7a]; corners(f, { ...BACK[5], rows: 3, dr: 0.14, dy: 0.124, y: 0.12 }, 5, (s, i, m) => SE[(i * 2 + s + m) % 5], 0xb0b8c8, 0xeef1f5, [0.17, 0.09, () => null, false]);
  strap(f, RISE.filter((_, i) => i % 2 === 0 || i === 9), (i) => 0.42 - i * 0.015, TEAM_A, team(TEAM_A, 0.72), null, [], LIT); for (let i = 0; i < 4; i++) f.plate(0.085, 0.085, 0.004, 0, 0.31 + i * 0.145, -1.405, LIT, 'neon'); strap(f, STRAP, () => 0.42, TEAM_A, team(TEAM_A, 0.72), null, [], LIT); for (const s of [-1, 1]) f.shell('b', 0.05, 0.3, 0.05, s * 0.455, 0, 1.44, S); f.shell('', 0.96, 0.05, 0.05, 0, 0.28, 1.44, S);
  f.wall(0.03, 0.03, 0.36, 5, 0, FACE, 0, S); needle(f, PI + PI / 3, 0.05, 0.46, 0.05, 0.4, 0xf6f8ff, null); needle(f, PI - PI / 3, 0.05, 0.72, 0.04, 0.42, 0xf6f8ff, null); for (const s of [-1, 1]) f.shell('tb', 0.03, 0.3, 0.03, 0, 0, R + s * (TW / 2 + 0.055), S); f.shell('', 0.04, 0.062, TW + 0.16, 0.004, 0.298, R, 0x8a94ac);
  for (const [x, z] of [[1.32, 1.32], [-1.38, 0.82]]) f.ball(0.1, x, 0.24, z, 0x4aa88a, false, 1, 1, 1, 0);
}
