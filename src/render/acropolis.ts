import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI, SKIN, HAIR } from './frame';
import { Lean, C, IRON, H, dk, horse, parasol } from './maquette';
import { folk, type FolkO } from './barber';
import { limb, flames } from './fire';
import { facet } from './garrison';
import { at, tilt, bot, pigeon } from './temple';
import { cloth, bench } from './housekit';
import { hound, wheel, lampPost } from './police';

/** Le dessus du rocher, et le bord de son plateau : de l'escalier (au milieu, devant) vers la droite, puis tout le tour */
const TOP = 0.5;
const RIM: [number, number][] = [[0.3, 0.9], [0.42, 1.03], [0.78, 1.07], [1.05, 0.93], [1.21, 0.66], [1.19, 0.32], [1.29, 0], [1.23, -0.4], [1.25, -0.78], [1.02, -1.06], [0.62, -1.15], [0.22, -1.25],
  [-0.25, -1.19], [-0.65, -1.25], [-1.02, -1.09], [-1.26, -0.76], [-1.2, -0.35], [-1.3, 0.02], [-1.2, 0.38], [-1.23, 0.68], [-1.05, 0.93], [-0.77, 1.07], [-0.42, 1.03], [-0.3, 0.9]];
/** Les strates du rocher : avancée vers le dehors, hauteur, et leur hasard. La dernière descend sous le sol, pour les pentes */
const STRATA: [number, number, number, number][] = [[0, TOP, 0, 0], [0.012, 0.42, 0.03, 0.03], [0.06, 0.385, 0.03, 0.03], [0.065, 0.235, 0.04, 0.05], [0.125, 0.2, 0.03, 0.04], [0.15, 0.0, 0.03, 0], [0.19, -0.5, 0, 0]];
/** L'escalier : ses marches, son pied, le pas d'une marche */
const STEPS = 12, FOOT = 1.4, RUN = 0.042;
/** Hauteur du sol sous un figurant : la rue, les marches, le plateau */
const floor = (z: number) => (z >= FOOT ? 0 : z <= FOOT - STEPS * RUN ? TOP : (Math.floor((FOOT - z) / RUN) + 1) * (TOP / STEPS));

/** Quadrilatères réunis par teinte : un seul appel de `add` par teinte */
export class Facets {
  private readonly q = new Map<number, number[]>();
  add(c: number, ...v: V3[]) { let t = this.q.get(c); if (!t) this.q.set(c, (t = [])); for (let k = 1; k < v.length - 1; k++) t.push(...v[0], ...v[k], ...v[k + 1]); }
  to(f: Lean, glow: Glow = false) { for (const [c, t] of this.q) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); f.add(g, 0, 0, 0, c, glow); } }
}

/** Le rocher : des strates cassées, plus claires là où la pierre s'est ouverte, et ses éboulis */
function crag(f: Lean, c: number, top: number, far = false) {
  const q = new Facets(), n = RIM.length, ring = (r: number, i: number): V3 => {
    const [d, y, jd, jy] = STRATA[r], [x, z] = RIM[(i + n) % n], L = Math.hypot(x, z), k = (i + n) % n, e = k === 0 || k === n - 1 ? 0 : d + (H(k, r * 7 + 1) - 0.4) * jd;
    return [x + (x / L) * e, y + (H(k, r * 7 + 2) - 0.5) * jy * 2, z + (z / L) * e];
  };
  const rows = far ? [0, 3, 6] : [0, 1, 2, 3, 4, 5, 6];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i += 1) {
    if (far && i % 2 && i < n - 2) continue;
    const s = far ? Math.min(2, n - 1 - i) : 1, a = rows[j], b = rows[j + 1], tone = a === 1 || a === 3 ? 1.1 : [0.86, 0.94, 1.0, 0.9][Math.floor(H(i, a * 5 + 3) * 4)];
    q.add(dk(c, tone), ring(a, i), ring(b, i), ring(b, i + s), ring(a, i + s));
  }
  q.to(f);
  const s = new THREE.Shape(); RIM.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  f.add(new THREE.ShapeGeometry(s).rotateX(-PI / 2), 0, TOP, 0, top);
  if (far) return;
  for (let k = 0; k < 13; k++) {
    const i = 3 + Math.round(k * 1.5), [x, z] = RIM[i % n], L = Math.hypot(x, z), r = 0.05 + H(k, 51) * 0.055, d = L + 0.15 + H(k, 52) * 0.05; if (Math.max(Math.abs(x / L), Math.abs(z / L)) * d + r > 1.5) continue;
    f.add(new THREE.IcosahedronGeometry(r, 0).scale(1.1, 0.8, 1), (x / L) * d, r * 0.25, (z / L) * d, dk(c, 0.84 + H(k, 53) * 0.24), false, 0.2, 0.3, k * 1.7);
  }
}
/** L'escalier taillé devant : les marches, celles du bas plus larges, et ses deux rampants à gradins */
function stairs(f: Lean, c: number, far = false) {
  const n = far ? 4 : STEPS, h = TOP / n, run = (STEPS * RUN) / n;
  for (let k = 0; k < n; k++) f.shell(k < n / 3 ? 'bd' : 'rlbd', k < n / 3 ? 0.86 - k * (far ? 0.1 : 0.03) : 0.58, (k + 1) * h, run + 0.004, 0, 0, FOOT - (k + 0.5) * run, dk(c, k % 2 ? 0.93 : 1));
  f.shell('bdt', 0.86, 0.45, 0.3, 0, -0.45, FOOT - 0.152, dk(c, 0.8));
  for (const s of [-1, 1]) for (let k = 0; k < (far ? 1 : 3); k++) f.shell('bd', 0.075, far ? TOP + 0.05 : 0.26 + k * 0.15, far ? 0.36 : 0.12, s * 0.325, 0, far ? 1.05 : 1.18 - k * 0.12, dk(c, 0.96 - k * 0.03));
}
/** Le mur du bord du plateau : un pan sur chaque côté que `keep` garde, à la hauteur qu'il donne */
function parapet(f: Lean, c: number, keep: (i: number) => number, glow: Glow = false) {
  for (let i = 1; i < RIM.length - 2; i++) {
    const h = keep(i); if (!h) continue;
    const [x0, z0] = RIM[i], [x1, z1] = RIM[i + 1], L = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, m = 1 - 0.03 / Math.hypot(mx, mz);
    f.shell('b', L * 1.01, h, 0.045, mx * m, TOP, mz * m, glow ? c : dk(c, 0.94 + (i % 3) * 0.04), glow, 0, -Math.atan2(z1 - z0, x1 - x0));
  }
}

// ---------- Le grand temple ----------

/** Le temple, dans son repère : le faîte le long de x, la cella ouverte vers +x. Dix colonnes sur cinq */
const TX = -0.12, TZ = -0.52, W = 1.5, D = 0.76, CH = 0.4, CR = 0.031, SH = 0.084, NX = 10, NZ = 5;
/** Place de la colonne `i` du côté `s` : 0 devant, 1 à droite, 2 derrière, 3 à gauche */
const col = (s: number, i: number): [number, number] => {
  const a = W / 2 - CR * 1.6, b = D / 2 - CR * 1.6;
  return s % 2 ? [s === 1 ? a : -a, b - (2 * b * i) / (NZ - 1)] : [-a + (2 * a * i) / (NX - 1), s ? -b : b];
};
/** Colonne dorique ; `k` sous 1 : cassée à cette hauteur */
export function doric(g: Lean, x: number, y: number, z: number, h: number, r: number, c: number, k = 1, seg = 8) {
  if (k < 1) { if (k > 0) { g.cup(r * (1 - 0.2 * k), r, h * k, seg, x, y, z, c); if (k > 0.3) g.add(new THREE.ConeGeometry(r * 0.8, r * 1.1, 4), x + r * 0.2, y + h * k + r * 0.4, z, dk(c, 0.92), false, 0.2); } return; }
  g.wall(r * 0.78, r, h - 0.045, seg, x, y, z, c); g.wall(r * 1.35, r * 0.78, 0.02, seg, x, y + h - 0.046, z, c); g.shell('tb', r * 2.9, 0.027, r * 2.9, x, y + h - 0.027, z, dk(c, 1.03));
}
interface Paint { frieze: number; tri: number; relief?: number; gold?: number }
/** Entablement d'un côté, de la colonne `a` à la colonne `b` : l'architrave, la frise et ses triglyphes, la corniche */
function entablature(g: Lean, s: number, a: number, b: number, c: number, paint?: Paint) {
  const [x0, z0] = col(s, a), [x1, z1] = col(s, b), L = Math.hypot(x1 - x0, z1 - z0), y = SH + CH, k = g.sub((x0 + x1) / 2, (z0 + z1) / 2, [0, PI / 2, PI, -PI / 2][s]), whole = s % 2 === 0, w = L + (whole ? 0.075 : -0.07), n = Math.max(1, Math.abs(b - a)) * 2;
  k.shell('t', w, 0.045, 0.078, 0, y, 0, c); k.shell('tb', w, 0.045, 0.074, 0, y + 0.045, 0, paint?.frieze ?? dk(c, 0.92)); k.shell('', w + (whole ? 0.05 : 0.02), 0.018, 0.115, 0, y + 0.09, 0.008, dk(c, 1.04));
  if (paint) for (let i = 0; i <= n; i++) { k.plate(0.026, 0.043, 0.008, -L / 2 + (i * L) / n, y + 0.046, 0.038, paint.tri); if (paint.relief && i < n && s < 2) k.plate(0.026, 0.028, 0.006, -L / 2 + ((i + 0.5) * L) / n, y + 0.05, 0.038, paint.relief, false, (i % 3 - 1) * 0.35); }
}
const RY = SH + CH + 0.108, RH = 0.2, RD = D / 2 + 0.055, RW = W / 2 + 0.05;
/** Point du toit : pan `s` (1 devant), à `u` le long du faîte, `t` (0 au faîte, 1 à l'égout), `n` au-dessus */
export const roofAt = (s: number, u: number, t: number, n: number, hd = RD, rh = RH, y = RY): V3 => { const L = Math.hypot(hd, rh); return [u, y + rh * (1 - t) + (n * hd) / L, s * (hd * t + (n * rh) / L)]; };
/** Toit de tuiles : des rangs plats, des files de couvre-joints, le faîtage. `w` : demi-longueur */
export function tiles(g: Lean, w: number, hd: number, rh: number, y: number, c: number, rows: number, files: number, u0 = -w) {
  const q = new Facets(), P = (s: number, u: number, t: number, n: number) => roofAt(s, u, t, n, hd, rh, y);
  for (const s of [-1, 1]) {
    for (let j = 0; j < rows; j++) { const v = [P(s, u0, (j + 1) / rows, 0.014), P(s, w, (j + 1) / rows, 0.014), P(s, w, j ? (j - 0.35) / rows : 0, 0.001), P(s, u0, j ? (j - 0.35) / rows : 0, 0.001)]; q.add(dk(c, [1, 0.92, 0.97][(j + (s > 0 ? 1 : 0)) % 3]), ...(s > 0 ? v : v.reverse())); }
    for (let i = 0; i < files; i++) { const u = u0 + ((i + 0.5) * (w - u0)) / files; for (const e of [-1, 1]) { const v = [P(s, u + e * 0.013, 1.01, 0.012), P(s, u, 1.01, 0.03), P(s, u, 0, 0.022), P(s, u + e * 0.013, 0, 0.004)]; q.add(dk(c, e > 0 ? 0.84 : 1.04), ...(s * e < 0 ? v : v.reverse())); } }
    const b = [P(s, u0, 1, 0.014), P(s, u0, 1, -0.012), P(s, w, 1, -0.012), P(s, w, 1, 0.014)]; q.add(dk(c, 0.72), ...(s > 0 ? b : b.reverse()));
  }
  q.to(g); g.add(new THREE.CylinderGeometry(0.02, 0.02, w - u0, 5, 1, true, -PI / 2, PI).rotateX(-PI / 2).rotateY(PI / 2), (w + u0) / 2, y + rh + 0.008, 0, dk(c, 0.8));
}
/** Fronton du côté `s` (1 : à droite) : le tympan, les corniches rampantes, les figures de marbre, les acrotères */
function pediment(g: Lean, s: number, c: number, back: number, figures: number, gold?: number) {
  const k = g.sub(s * (W / 2 + 0.012), 0, (s * PI) / 2), L = Math.hypot(RD, RH);
  facet(k, [[-RD, RY, 0], [RD, RY, 0], [0, RY + RH, 0]], back); facet(k, [[RD, RY, -0.05], [-RD, RY, -0.05], [0, RY + RH, -0.05]], dk(c, 0.8));
  for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(L + 0.02, 0.024, 0.075), (e * RD) / 2, RY + RH / 2 + 0.005, 0.012, dk(c, 1.03), false, -e * Math.atan2(RH, RD));
  [0.13, 0.1, 0.085, 0.06, 0.04].forEach((h, i) => { for (const e of i ? [-1, 1] : [1]) { k.plate(i > 2 ? 0.05 : 0.03, h, 0.016, e * i * 0.066, RY + 0.012, 0.014, i ? figures : gold ?? figures, false, i > 1 ? e * 0.25 : 0); if (i < 4) k.plate(0.018, 0.018, 0.018, e * i * 0.066, RY + 0.012 + h, 0.014, figures); } });
  if (gold !== undefined) for (const [x, y, h] of [[0, RY + RH + 0.01, 0.075], [-RD, RY + 0.015, 0.05], [RD, RY + 0.015, 0.05]]) { k.wall(0, 0.022, h, 4, x, y, 0, gold); for (const e of [-1, 1]) k.add(new THREE.ConeGeometry(0.012, h * 0.8, 3, 1, true), x + e * 0.02, y + h * 0.35, 0, gold, false, -e * 0.6); }
}
/** Le soubassement à trois degrés */
function crepis(g: Lean, c: number) { for (let k = 0; k < 3; k++) g.shell('b', W + 0.2 - k * 0.07, SH / 3, D + 0.2 - k * 0.07, 0, (k * SH) / 3, 0, dk(c, k % 2 ? 0.94 : 1)); }

// ---------- Athéna, et les autres figures ----------

/** Paroi plissée : `n` plis ronds, la robe d'une statue */
function pleats(rt: number, rb: number, h: number, n: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rt, rb, h, n * 2, 1, true).translate(0, h / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (Math.round((Math.atan2(p.getX(i), p.getZ(i)) / PI) * n + 2 * n) % 2) { p.setX(i, p.getX(i) * 0.86); p.setZ(i, p.getZ(i) * 0.86); }
  return g;
}
interface Bronze { skin: number; robe: number; helm: number; crest: number; under?: number; glow?: Glow }
/** La tête d'Athéna, du menton (y = 0) au cimier, large de 0,15 : le visage, le casque relevé, les cheveux */
function headOf(g: Lean, b: Bronze) {
  const G = b.glow ?? false, turn = PI / 8, round = (rt: number, rb: number, h: number, y: number, z: number, c: number) => g.add(new THREE.CylinderGeometry(rt, rb, h, 8, 1).rotateY(turn).translate(0, h / 2, 0), 0, y, z, c, G);
  round(0.07, 0.048, 0.07, 0, 0, b.skin); round(0.072, 0.07, 0.08, 0.07, 0, b.skin); g.shell('d', 0.016, 0.044, 0.018, 0, 0.058, 0.07, dk(b.skin, 1.06), G); g.plate(0.03, 0.009, 0.004, 0, 0.034, 0.059, dk(b.skin, 0.66), G);
  for (const s of [-1, 1]) { g.plate(0.024, 0.013, 0.004, s * 0.026, 0.084, 0.0655, dk(b.skin, 0.5), G); g.plate(0.03, 0.008, 0.01, s * 0.026, 0.103, 0.0655, dk(b.skin, 0.82), G); g.add(new THREE.BoxGeometry(0.022, 0.1, 0.055), s * 0.064, 0.07, 0.008, b.helm, G, -s * 0.12); }
  g.add(new THREE.ConeGeometry(0.075, 0.2, 6, 1, true).scale(1, 1, 0.6), 0, 0.0, -0.055, dk(b.helm, 0.72), G);
  g.add(new THREE.SphereGeometry(0.086, 8, 3, 0, PI * 2, 0, PI / 2).scale(1, 1.05, 1.1), 0, 0.118, -0.01, b.helm, G); g.add(new THREE.ConeGeometry(0.05, 0.07, 3, 1).rotateX(0.9).scale(1.25, 1, 0.8), 0, 0.165, 0.066, dk(b.helm, 1.08), G);
  g.add(new THREE.TorusGeometry(0.118, 0.028, 4, 8, PI * 1.1).rotateY(PI / 2).rotateX(-0.45).scale(0.62, 1, 1), 0, 0.112, -0.022, b.crest, G);
}
/** Athéna debout, haute de 1,05, tournée vers +z : la robe à plis, l'égide, un bras tendu (paume à (-0,19, 0,61, 0,2)), le bouclier au pied et la lance */
function athena(g: Lean, b: Bronze, o: { head?: boolean; arm?: boolean; shield?: boolean } = {}) {
  const G = b.glow ?? false; g.add(pleats(0.08, 0.158, 0.5, 8), 0, 0, 0, b.robe, G); g.add(pleats(0.138, 0.166, 0.12, 8), 0, 0, 0, b.under ?? dk(b.robe, 0.86), G); g.add(pleats(0.094, 0.138, 0.13, 8), 0, 0.385, 0, dk(b.robe, 1.12), G);
  g.wall(0.092, 0.092, 0.022, 8, 0, 0.502, 0, b.helm, G); g.cyl(0.112, 0.088, 0.13, 8, 0, 0.518, 0, b.robe, G); g.tube([-0.125, 0.638, 0], [0.125, 0.638, 0], 0.046, dk(b.robe, 1.06), G, 7);
  g.add(new THREE.ConeGeometry(0.125, 0.1, 8, 1, true), 0, 0.645, 0.004, b.helm, G); g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 7).rotateX(PI / 2), 0, 0.592, 0.1, dk(b.helm, 1.1), G); g.wall(0.036, 0.046, 0.06, 7, 0, 0.675, 0, b.skin, G);
  if (o.head !== false) headOf(at(g, 0, 0.725, 0.008), b);
  if (o.arm !== false) { g.tube([-0.14, 0.645, 0], [-0.19, 0.525, 0.055], 0.03, b.skin, G, 6); g.tube([-0.19, 0.525, 0.055], [-0.19, 0.595, 0.19], 0.024, b.skin, G, 6); g.box(0.05, 0.016, 0.06, -0.19, 0.596, 0.21, b.skin, G); }
  g.tube([0.14, 0.645, 0], [0.205, 0.52, 0.02], 0.03, b.skin, G, 6); g.tube([0.205, 0.52, 0.02], [0.225, 0.42, 0.1], 0.024, b.skin, G, 6);
  if (o.shield !== false) { g.add(new THREE.CylinderGeometry(0.165, 0.165, 0.022, 14).rotateX(PI / 2), 0.22, 0.2, 0.13, b.helm, G, 0, -0.08); g.add(new THREE.CylinderGeometry(0.115, 0.13, 0.02, 12).rotateX(PI / 2), 0.22, 0.2, 0.148, b.crest, G, 0, -0.08); g.add(new THREE.OctahedronGeometry(0.042), 0.22, 0.2, 0.152, b.helm, G, 0, -0.08); }
  g.tube([0.29, 0, 0.05], [0.29, 1.0, 0.0], 0.0105, dk(b.helm, 0.8), G, 5); g.add(new THREE.ConeGeometry(0.026, 0.1, 4), 0.29, 1.04, 0, b.helm, G);
}
/** La chouette, haute de 0,1, tournée vers +z ; `eg` : ses yeux allumés */
function owl(g: Lean, x: number, y: number, z: number, k: number, c: number, eye: number, eg: Glow = false) {
  const f = at(g, x, y, z, 0, k); f.ball(0.036, 0, 0.04, 0, c, false, 1, 1.2, 0.9); f.shell('b', 0.056, 0.042, 0.046, 0, 0.066, 0, dk(c, 1.08)); f.add(new THREE.ConeGeometry(0.006, 0.016, 3).rotateX(PI), 0, 0.078, 0.026, 0xe8b84a);
  for (const s of [-1, 1]) { f.plate(0.02, 0.02, 0.004, s * 0.014, 0.08, 0.023, eye, eg); f.plate(0.008, 0.008, 0.004, s * 0.013, 0.086, 0.0255, 0x2a2420); f.add(new THREE.ConeGeometry(0.009, 0.022, 3), s * 0.021, 0.115, 0, c); f.add(new THREE.BoxGeometry(0.01, 0.055, 0.04), s * 0.036, 0.04, -0.004, dk(c, 0.8), false, s * 0.12); }
}
/** Jeune femme de pierre qui porte un toit sur la tête, haute de `h` */
function caryatid(g: Lean, x: number, y: number, z: number, h: number, c: number, glow: Glow = false) {
  const k = h / 0.22, f = at(g, x, y, z, 0, k); f.add(pleats(0.019, 0.027, 0.11, 4), 0, 0, 0, c, glow); f.shell('b', 0.05, 0.05, 0.03, 0, 0.105, 0, dk(c, 1.03), glow); f.shell('tb', 0.028, 0.034, 0.028, 0, 0.155, 0, c, glow); f.shell('b', 0.034, 0.022, 0.018, 0, 0.165, -0.012, dk(c, 0.85), glow);
  f.wall(0.03, 0.016, 0.02, 6, 0, 0.188, 0, c, glow); f.shell('t', 0.056, 0.014, 0.056, 0, 0.207, 0, dk(c, 1.02), glow);
}
/** Chèvre tournée vers +x : `graze` broute, `rear` dressée contre quelque chose, `lie` couchée */
function goat(f0: Lean, x: number, y: number, z: number, ry: number, c: number, pose: 'stand' | 'graze' | 'lie' = 'stand') {
  const f = at(f0, x, y, z, ry, 1.05), low = pose === 'lie' ? -0.045 : 0, d = dk(c, 0.72);
  f.shell('', 0.1, 0.05, 0.046, 0, 0.052 + low, 0, c); if (pose !== 'lie') for (const u of [-0.036, 0.036]) for (const s of [-1, 1]) f.shell('tb', 0.011, 0.054, 0.011, u, 0, s * 0.015, d);
  const [hx, hy, a] = pose === 'graze' ? [0.082, 0.026, 0.9] : [0.076, 0.128 + low, 0.15];
  f.add(new THREE.BoxGeometry(0.026, 0.062, 0.024), 0.058, (hy + 0.09 + low) / 2, 0, c, false, pose === 'graze' ? 0.95 : -0.45); f.add(new THREE.BoxGeometry(0.046, 0.026, 0.024), hx, hy, 0, dk(c, 1.05), false, -a);
  for (const s of [-1, 1]) f.add(new THREE.ConeGeometry(0.006, 0.05, 3, 1, true), hx - 0.022, hy + (pose === 'graze' ? 0.022 : 0.03), s * 0.009, 0x5a4a3a, false, 0.75);
  f.add(new THREE.ConeGeometry(0.007, 0.026, 3, 1, true).rotateX(PI), hx + 0.012, hy - 0.022, 0, dk(c, 0.85)); f.shell('b', 0.02, 0.008, 0.01, -0.055, 0.096 + low, 0, d, false, -0.7);
}
/** Trépied de bronze et son feu */
function tripod(f: Lean, x: number, y: number, z: number, k = 1, seed = 1) {
  const g = at(f, x, y, z, 0, k); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; g.tube([Math.sin(a) * 0.036, 0, Math.cos(a) * 0.036], [Math.sin(a) * 0.022, 0.12, Math.cos(a) * 0.022], 0.005, 0x9a7038, false, 3); }
  g.wall(0.044, 0.024, 0.024, 7, 0, 0.115, 0, 0xb08848); flames(g, 0, 0.13, 0, 0.5, 3, seed);
}
/** Olivier : un tronc double et noueux, un feuillage gris-vert en trois nuages */
function olive(f: Lean, x: number, y: number, z: number, k = 1, c = 0x9fb088) {
  const g = at(f, x, y, z, 0, k); limb(g, [0, -0.02, 0], [0.03, 0.1, 0.01], 0.024, 0.015, 0x8a7258, 5); limb(g, [0.03, 0.1, 0.01], [-0.045, 0.19, 0], 0.014, 0.008, 0x8a7258, 4); limb(g, [0.03, 0.1, 0.01], [0.09, 0.2, 0.02], 0.013, 0.008, 0x8a7258, 4);
  g.ball(0.1, -0.05, 0.22, 0, c, false, 1, 0.66, 0.9); g.ball(0.095, 0.1, 0.235, 0.02, dk(c, 0.9), false, 1, 0.68, 1); g.ball(0.075, 0.02, 0.285, -0.02, dk(c, 1.08), false, 1, 0.7, 1);
}
/** Cyprès, planté un peu sous le sol (les pentes) */
function cypress(f: Lean, x: number, y: number, z: number, h: number, c = 0x5f8a52) { f.wall(0.01, 0.012, 0.09, 4, x, y - 0.04, z, C.darkwood); f.wall(0.05, 0.026, h * 0.3, 6, x, y + 0.04, z, dk(c, 0.92)); f.wall(0, 0.05, h * 0.7, 6, x, y + 0.04 + h * 0.3, z, c); }
/** Buissons accrochés à la falaise, un peu partout autour */
function scrub(f: Lean, n: number, c: number, seed: number) { for (let k = 0; k < n; k++) { const i = 3 + Math.floor(H(k, seed) * 19), [x, z] = RIM[i], L = Math.hypot(x, z), d = L + 0.07; f.ball(0.035 + H(k, seed + 1) * 0.03, (x / L) * d, 0.2 + H(k, seed + 2) * 0.2, (z / L) * d, dk(c, 0.88 + H(k, seed + 3) * 0.24), false, 1.1, 0.8, 1); } }
/** Personnage à la hauteur `y`, en pantalon (`visitor`) ou en tunique longue (`citizen`) */
export const visitor = (K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number, o: FolkO = {}) => { const h = Math.round(x * 50) + Math.round(z * 70) * 3; return folk(K, at(f, x, y, z), 0, 0, ry, c, { skin: SKIN[Math.floor(H(h, 1) * 4)], hair: HAIR[Math.floor(H(h, 2) * 4)], ...o }); };
export const citizen = (K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number, o: FolkO = {}) => visitor(K, f, x, y, z, ry, c, { skirt: c, ...o });

/** Long ruban d'étoffe le long d'une ligne de points : le fond et ses deux lisières, vus des deux côtés */
function ribbon(f: Lean, line: THREE.CatmullRomCurve3, n: number, w: number, c: number, hem: number, glow: Glow = false) {
  const q = new Facets(), P: V3[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = line.getPointAt(t), d = line.getTangentAt(t), L = Math.hypot(d.x, d.z) || 1, sx = d.z / L, sz = -d.x / L, sag = i % 2 ? 0.012 : 0;
    P.push([-0.5, -0.36, 0.36, 0.5].map((u) => [p.x + sx * u * w, p.y - sag - Math.abs(u) * 0.03, p.z + sz * u * w] as V3));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const v = [P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]], k = j === 1 ? dk(c, i % 2 ? 0.93 : 1.04) : hem; q.add(k, ...v); q.add(dk(k, 0.75), ...v.slice().reverse()); }
  q.to(f, glow);
}
/** Le chemin de l'étoffe : de la rue à l'escalier, sous les propylées, jusqu'à l'épaule d'Athéna */
const robeLine = () => new THREE.CatmullRomCurve3(([[-1.36, 0.012, 1.12], [-1.2, 0.014, 1.3], [-0.98, 0.11, 1.35], [-0.62, 0.15, 1.35], [-0.24, 0.19, 1.33], [-0.03, 0.31, 1.23], [0.0, 0.5, 1.06], [0, 0.645, 0.88], [0, 0.655, 0.66], [-0.07, 0.655, 0.44], [-0.2, 0.67, 0.27], [-0.38, 0.82, 0.27], [-0.5, 1.08, 0.34], [-0.62, 1.285, 0.42]] as V3[]).map((q) => new THREE.Vector3(...q)), false, 'centripetal');

// ---------- Antiquité : la robe d'Athéna ----------

const MARBLE = 0xf4ecdc, SHADE = 0xe2d6c0, GOLD = 0xe8b84a, LIT = 0xffc870;
/** Où se dresse Athéna, et sa taille */
const AX = -0.74, AZ = 0.42, AK = 1;

/** L'Érechthéion : la petite maison de marbre, et son portique que portent quatre jeunes femmes */
function erechtheion(f: Lean, c: number, roof: number) {
  const g = at(f, 0.98, TOP, -0.5); g.shell('b', 0.42, 0.03, 0.52, 0, 0, 0, dk(c, 0.94)); g.shell('bt', 0.34, 0.25, 0.44, 0, 0.03, 0, c); g.shell('b', 0.37, 0.03, 0.47, 0, 0.28, 0, dk(c, 1.03));
  const r = g.sub(0, 0, PI / 2); tiles(r, 0.25, 0.2, 0.09, 0.31, roof, 3, 6); for (const s of [-1, 1]) facet(r.sub(s * 0.235, 0, (s * PI) / 2), [[-0.185, 0.31, 0], [0.185, 0.31, 0], [0, 0.4, 0]], c);
  porch(g, c);
}
/** Le portique des caryatides (repère de l'Érechthéion) ; `miss` : le rang de celle qui manque */
function porch(g: Lean, c: number, miss = -1) {
  g.shell('b', 0.3, 0.075, 0.17, 0, 0, 0.32, dk(c, 0.96)); g.shell('b', 0.32, 0.034, 0.19, 0, 0.295, 0.315, dk(c, 1.02)); g.shell('b', 0.29, 0.012, 0.165, 0, 0.329, 0.312, dk(c, 0.92)); g.plate(0.22, 0.2, 0.004, 0, 0.08, 0.221, 0x5a4a3c);
  for (let k = 0; k < 4; k++) if (k !== miss) caryatid(g, -0.117 + k * 0.078, 0.075, 0.365, 0.22, dk(c, 1.02));
}
/** Les propylées : six colonnes en façade, la travée du milieu plus large, le fronton, deux ailes couvertes */
const PZ = 0.76, PX = [-0.35, -0.235, -0.115, 0.115, 0.235, 0.35], PH = 0.3;
function propylaea(f: Lean, c: number, roof: number, trim: number) {
  const g = at(f, 0, TOP, PZ); for (const x of PX) { doric(g, x, 0, 0.09, PH, 0.024, c, 1, 7); if (Math.abs(x) > 0.2) doric(g, x, 0, -0.09, PH, 0.024, c, 1, 6); }
  g.shell('', 0.8, 0.045, 0.27, 0, PH, 0, c); g.shell('b', 0.84, 0.018, 0.31, 0, PH + 0.045, 0, dk(c, 1.04)); for (let k = 0; k < 13; k++) g.plate(0.022, 0.03, 0.006, -0.36 + k * 0.06, PH + 0.008, 0.136, trim);
  // le fronton regarde la rue : un toit bas, le faîte vers la ville
  const r = g.sub(0, 0, PI / 2); tiles(r, 0.17, 0.43, 0.12, PH + 0.063, roof, 4, 5); facet(g, [[-0.42, PH + 0.063, 0.157], [0.42, PH + 0.063, 0.157], [0, PH + 0.183, 0.157]], c); facet(g, [[0.42, PH + 0.063, -0.157], [-0.42, PH + 0.063, -0.157], [0, PH + 0.183, -0.157]], c);
  g.add(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 10).rotateX(PI / 2), 0, PH + 0.105, 0.16, GOLD); for (const s of [-1, 1]) g.plate(0.07, 0.022, 0.01, s * 0.1, PH + 0.075, 0.158, trim, false, s * 0.12);
  for (const s of [-1, 1]) { const k = at(g, s * 0.53, 0, 0.02); k.shell('b', 0.22, 0.23, 0.26, 0, 0, 0, dk(c, 0.95)); k.shell('b', 0.24, 0.02, 0.29, 0, 0.23, 0, c); tiles(k, 0.13, 0.155, 0.065, 0.25, roof, 2, 5); k.plate(0.05, 0.09, 0.004, 0, 0.07, 0.131, LIT, true); k.plate(0.004, 0.09, 0.006, 0, 0.07, 0.131, 0x8a6a48); }
}

function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROCK = [0xc9b18a, 0xcbb096, 0xbfb196][v], ROOF = [0xdb8568, 0xcf7358, 0xd8986a][v], ROBE = [0xc22f4e, 0x3a62b8, 0x8a3f9e][v], RED = [0xb8443a, 0xb04a34, 0xa83c4a][v], BLUE = [0x3a5f9e, 0x2f6a86, 0x4a5a9a][v], HEM = 0xf0c860;
  crag(f, ROCK, 0xd9c9a6); stairs(f, SHADE); parapet(f, 0xe4d8c0, () => 0.075); scrub(f, 9, 0x8aa86a, 61);
  // le plateau dallé : des joints seulement, la voie sacrée plus claire
  for (let k = 0; k < 6; k++) f.add(new THREE.PlaneGeometry(0.34 - (k % 2) * 0.05, 0.11).rotateX(-PI / 2), -0.02 - k * 0.028, TOP + 0.002, 0.6 - k * 0.125, dk(MARBLE, 0.97 - (k % 3) * 0.04));
  // le grand temple peint : frise rouge, triglyphes bleus, figures de marbre et d'or
  const t = at(f, TX, TOP, TZ); crepis(t, MARBLE); for (const s of [0, 1, 2, 3]) for (let i = s % 2 ? 1 : 0; i < (s % 2 ? NZ - 1 : NX); i++) { const [x, z] = col(s, i); doric(t, x, SH, z, CH, CR, MARBLE, 1, s > 1 ? 6 : 8); }
  t.shell('bt', W * 0.7, CH, D * 0.52, 0, SH, 0, 0xeadcc2); t.shell('tb', W * 0.705, 0.05, D * 0.525, 0, SH + CH - 0.08, 0, RED); const paint: Paint = { frieze: RED, tri: BLUE, relief: MARBLE }; entablature(t, 0, 0, NX - 1, MARBLE, paint); entablature(t, 1, 0, NZ - 1, MARBLE, paint); entablature(t, 2, 0, NX - 1, MARBLE, paint); entablature(t, 3, 0, NZ - 1, MARBLE, paint);
  tiles(t, RW, RD, RH, RY, ROOF, 6, 19); for (const s of [-1, 1]) pediment(t, s, MARBLE, BLUE, 0xfaf5ea, GOLD);
  { const d = t.sub(W * 0.35, 0, PI / 2); d.plate(0.17, 0.3, 0.006, 0, SH, 0, GOLD); d.plate(0.13, 0.27, 0.009, 0, SH, 0, LIT, true); for (const s of [-1, 1]) d.sub(s * 0.065, 0.01, s * 0.9).box(0.062, 0.27, 0.008, -s * 0.031, SH, 0, 0x8a6a3a); }
  for (const [s, i] of [[0, 1], [0, 4], [0, 7], [1, 1]]) { const [a, b] = col(s, i), [c, d] = col(s, i + 1), x = (a + c) / 2, z = (b + d) / 2; t.box(0.026, 0.034, 0.026, x, SH + CH - 0.075, z, 0xffc070, true); t.box(0.03, 0.006, 0.03, x, SH + CH - 0.042, z, IRON); t.wall(0.002, 0.002, 0.04, 3, x, SH + CH - 0.036, z, IRON); }
  for (const q of [t, t.sub(0, 0, PI)]) for (let k = 0; k < 9; k++) q.plate(0.1, 0.27, 0.004, -0.464 + k * 0.116, SH + 0.02, D * 0.26, 0xf6dcae, true); for (const e of [-1, 1]) t.sub(W * 0.35, e * 0.145, PI / 2).plate(0.08, 0.27, 0.004, 0, SH + 0.02, 0, 0xf6dcae, true);
  erechtheion(f, MARBLE, ROOF); propylaea(f, MARBLE, ROOF, BLUE);
  // le petit temple d'Athéna Niké, sur le bastion de droite
  { const g = at(f, 0.86, TOP, 0.72, -0.25); g.shell('b', 0.26, 0.03, 0.3, 0, 0, 0, SHADE); g.shell('b', 0.17, 0.17, 0.15, 0, 0.03, -0.02, 0xeadcc2); for (const z of [0.11, -0.12]) for (let k = 0; k < 4; k++) doric(g, -0.084 + k * 0.056, 0.03, z, 0.17, 0.0125, MARBLE, 1, 5); g.shell('b', 0.22, 0.034, 0.27, 0, 0.2, 0, MARBLE); const r = g.sub(0, 0, PI / 2); tiles(r, 0.145, 0.12, 0.055, 0.234, ROOF, 2, 4); for (const s of [-1, 1]) facet(r.sub(s * 0.138, 0, (s * PI) / 2), [[-0.11, 0.234, 0], [0.11, 0.234, 0], [0, 0.287, 0]], MARBLE); }
  // Athéna géante, sur son socle : le bronze doré, l'ivoire, et la robe neuve déjà sur ses épaules
  { const g = at(f, AX, TOP, AZ, 0.3); g.shell('b', 0.44, 0.035, 0.4, 0, 0, 0.02, SHADE); g.shell('b', 0.38, 0.095, 0.34, 0, 0.035, 0.02, MARBLE); for (let k = 0; k < 5; k++) g.plate(0.03, 0.055, 0.006, -0.13 + k * 0.065, 0.055, 0.191, k % 2 ? GOLD : BLUE);
    const a = at(g, 0, 0.13, 0, 0, AK); athena(a, { skin: 0xf6e4c4, robe: ROBE, helm: GOLD, crest: v === 0 ? BLUE : RED, under: 0xd8a24a }); a.wall(0.168, 0.172, 0.02, 16, 0, 0.0, 0, HEM); owl(a, -0.19, 0.612, 0.21, 0.95, 0xb08a5a, GOLD); }
  // la procession : l'étoffe monte de la rue jusqu'à l'épaule de la déesse
  const line = robeLine(); ribbon(f, line, 34, 0.15, ROBE, HEM);
  const GOWN = [0xf6f0e2, 0xe8c66a, 0x86c4b8, 0xf6f0e2, 0xd8a0a8, 0xf6f0e2, 0x9ab0d8, 0xf6f0e2, 0xe8b080];
  [0.17, 0.25, 0.335, 0.42, 0.485, 0.55, 0.65, 0.725].forEach((u, i) => { const q = line.getPointAt(u), d = line.getTangentAt(u), L = Math.hypot(d.x, d.z), s = i % 2 ? 1 : -1, x = q.x + (d.z / L) * s * 0.095, z = q.z - (d.x / L) * s * 0.095; citizen(K, f, x, Math.abs(x) < 0.4 ? floor(z) : z > 0.95 ? 0 : TOP, z, Math.atan2(d.x, d.z), GOWN[i], { L: [s * -0.075, 0.15, 0.03], R: [s * -0.068, 0.145, -0.012], long: i % 3 !== 1 }); });
  // un chien s'est couché sur le bout de la traîne, le petit garçon tire
  hound(f, -1.2, 1.25, 0.9, 0x9a6a40, 0.0); citizen(K, f, -1.02, 0, 1.24, -1.2, 0x86c4b8, { L: [-0.03, 0.13, 0.07], R: [0.03, 0.13, 0.07] });
  // l'estrade des tisserandes : elles hissent l'étoffe jusqu'à l'épaule
  { const g = at(f, -0.36, TOP, 0.52, 0.3), h = 0.36; for (const x of [-0.07, 0.07]) for (const z of [-0.06, 0.06]) g.shell('tb', 0.014, h, 0.014, x * 1.15, 0, z * 1.15, C.darkwood); g.box(0.2, 0.014, 0.18, 0, h, 0, C.wood); for (let k = 0; k < 5; k++) g.shell('tb', 0.012, 0.01, 0.12, 0.085, 0.05 + k * 0.066, 0, C.wood);
    citizen(K, g, -0.03, h + 0.014, 0.01, -1.9, 0xf6f0e2, { L: [-0.02, 0.2, 0.06], R: [0.03, 0.21, 0.05], long: true }); }
  // le grand autel et son feu, le prêtre ; les trompettes sur le bastion ; des curieux
  { const g = at(f, 0.42, TOP, 0.3); g.shell('b', 0.28, 0.03, 0.2, 0, 0, 0, SHADE); g.shell('b', 0.2, 0.08, 0.12, 0, 0.03, 0, MARBLE); g.shell('b', 0.24, 0.016, 0.15, 0, 0.11, 0, GOLD); flames(g, 0, 0.126, 0, 0.62, 4, 2); K.smoke(...g.w(0, 0.3, 0), 1); citizen(K, g, 0.2, 0, 0.02, -PI / 2, 0xf6f0e2, { L: [-0.03, 0.19, 0.05], R: [0.03, 0.19, 0.05], beard: [0xd8d4cc, 0.04] }); }
  for (const s of [-1, 1]) { const g = citizen(K, f, s * 0.52, TOP, 1.0, -s * 0.35, RED, { L: [-0.012, 0.16, 0.05], R: [0.012, 0.16, 0.06] }); g.add(new THREE.ConeGeometry(0.018, 0.16, 6, 1, true).rotateX(-PI / 2 - 0.35), 0, 0.195, 0.12, GOLD); }
  for (const [x, z, r, c] of [[0.3, 0.56, -2.0, 0xe8c66a], [0.62, 0.02, -1.2, 0x86c4b8], [0.2, -0.0, -0.9, 0xd8a0a8], [-1.02, 0.12, 0.9, 0x9ab0d8]] as number[][]) citizen(K, f, x, TOP, z, r, c, x === 0.2 ? { L: [-0.06, 0.2, 0.02], R: [0.06, 0.2, 0.02] } : {});
  goat(f, 0.68, TOP, 0.42, 2.5, 0xf0e8dc, 'stand'); f.add(new THREE.TorusGeometry(0.022, 0.006, 3, 7).rotateZ(PI / 2), 0.632, TOP + 0.115, 0.455, 0xd84a5a, false, 0, 0, 2.5);
  olive(f, 0.7, TOP, -0.02, 0.9); for (const s of [-1, 1]) { tripod(f, s * 0.325, 0.26, 1.18, 0.9, s + 2); tripod(f, s * 0.325, 0.56, 0.94, 0.8, s + 4); } tripod(f, -1.06, TOP, 0.55, 1.15, 7);
  cypress(f, 1.3, 0, 1.28, 0.42); cypress(f, 1.4, 0, 0.98, 0.32, 0x6a955a); cypress(f, -1.38, 0, -1.3, 0.4); cypress(f, -1.12, 0, -1.4, 0.3, 0x6a955a); olive(f, 1.33, 0, -1.3, 1); olive(f, 0.72, 0, 1.36, 0.8);
  if (K.far) far(K.far(), 1, v);
}

// ---------- Les ruines, du Moyen Âge au futur ----------

/** Ce qui reste des colonnes du temple, côté par côté (1 : entière) */
const LEFT: number[][] = [[1, 1, 0.62, 0.3, 0.12, 0.2, 0.45, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 0.7, 1, 1, 1, 1, 1], [1, 0.45, 0.85, 0.15, 1]];
/** Les morceaux d'entablement encore en place : côté, première et dernière colonne */
const BEAMS: [number, number, number][] = [[0, 0, 1], [0, 7, 9], [1, 0, 4], [2, 0, 3], [2, 5, 9]];
/** Le temple en ruine : le soubassement, les colonnes à leur hauteur, les morceaux de l'entablement, le fronton de droite */
function ruin(t: Lean, c: number, back: number, paint?: Paint, keep = LEFT, beams = BEAMS) {
  crepis(t, c); keep.forEach((side, s) => side.forEach((k, i) => { if (s % 2 && (i === 0 || i === NZ - 1)) return; const [x, z] = col(s, i); doric(t, x, SH, z, CH, CR, dk(c, 0.94 + H(i, s + 40) * 0.1), k, s > 1 ? 6 : 7); }));
  for (const [s, i, j] of beams) entablature(t, s, i, j, c, paint); pediment(t, 1, c, back, dk(c, 1.05));
}
/** Une figure de bronze verdie par les siècles */
const PATINA: Bronze = { skin: 0x7fa592, robe: 0x6b9484, helm: 0x8a9a62, crest: 0x567a70, under: 0x5f8678 };
/** Touffe d'herbe ou lierre au pied des pierres */
const weed = (f: Lean, x: number, y: number, z: number, k: number, c = 0x7fa050) => { for (let i = 0; i < 3; i++) f.wall(0, 0.011, 0.05 + H(k, i) * 0.035, 3, x + (i - 1) * 0.017, y - 0.004, z + (i % 2) * 0.014, dk(c, 0.85 + i * 0.14)); };
/** Tambour de colonne tombé, couché ou debout */
function drum(f: Lean, x: number, y: number, z: number, r: number, h: number, c: number, ry = 0) { f.add(new THREE.CylinderGeometry(r, r, h, 7).rotateZ(PI / 2), x, y + r * 0.92, z, c, false, 0, 0, ry); }
/** Socle d'Athéna, et sa peinture d'autrefois */
function plinth(f: Lean, c: number) { const g = at(f, AX, TOP, AZ, 0.3); g.shell('b', 0.44, 0.035, 0.4, 0, 0, 0.02, dk(c, 0.92)); g.shell('b', 0.38, 0.095, 0.34, 0, 0.035, 0.02, c); return at(g, 0, 0.13, 0); }

// ---------- Moyen Âge : le berger ----------

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROCK = [0xc4ae8a, 0xc6ab90, 0xbab09a][v], ST = [0xe4dac4, 0xe2d2be, 0xdcd8cc][v], THATCH = [0xd2b06a, 0xc09a5c, 0xd8bc80][v], CLOTH = [0xb8443a, 0x3f6aa0, 0x8a5a9a][v], GRASS = 0x9cb562, COAT = [0xf0e8dc, 0x8a6a4c, 0x4a423c, 0xd8c4a4, 0xb08a64], WOOL = 0xd8c8a4;
  crag(f, ROCK, GRASS); stairs(f, dk(ST, 0.9)); parapet(f, dk(ST, 0.95), (i) => (H(i, 71) < 0.42 ? 0 : 0.03 + H(i, 72) * 0.05)); scrub(f, 15, 0x7fa35c, 62);
  for (const [x, z, r] of [[0.0, 0.52, 0.2], [0.12, 0.22, 0.24], [0.5, 0.18, 0.18], [0.66, -0.06, 0.15]]) f.add(new THREE.CircleGeometry(r, 7).rotateX(-PI / 2).scale(1.2, 1, 0.8), x, TOP + 0.002, z, 0xcbb488);
  const t = at(f, TX, TOP, TZ); ruin(t, ST, dk(ST, 0.82));
  // la chaumière, bâtie entre les colonnes avec les pierres du temple
  { const g = at(t, -0.02, SH, 0.02), w = 0.62, d = 0.4, h = 0.2, W0 = 0xe6d8b8; g.shell('bt', w, h, d, 0, 0, 0, W0); for (let k = 0; k < 9; k++) g.plate(0.07 + H(k, 81) * 0.04, 0.035, 0.008, -0.26 + (k % 5) * 0.125, 0.004 + Math.floor(k / 5) * 0.045, d / 2, dk(ST, 0.8 + H(k, 82) * 0.16));
    for (const s of [-1, 1]) { facet(g.sub((s * w) / 2, 0, (s * PI) / 2), [[-d / 2, h, 0], [d / 2, h, 0], [0, h + 0.25, 0]], W0); for (const x of [-0.29, -0.06, 0.1, 0.29]) if (s > 0) g.plate(0.018, h, 0.008, x, 0, d / 2, C.darkwood); }
    const q = new Facets(), hd = 0.27, rh = 0.29, y = h - 0.035, hw = w / 2 + 0.05, P = (s: number, u: number, e: number, n: number) => roofAt(s, u, e, n, hd, rh, y);
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const a = -hw + (i * hw) / 2, b = a + hw / 2, e = (j + 1) / 4 + (H(i + j * 4, 84 + s) - 0.5) * 0.06 * (j < 3 ? 1 : 0.6), V = [P(s, a, e, 0.034), P(s, b, e, 0.034), P(s, b, j ? j / 4 - 0.08 : 0, 0.016), P(s, a, j ? j / 4 - 0.08 : 0, 0.016)]; q.add(dk(THATCH, 0.84 + H(i + j * 5, 85 + s) * 0.24), ...(s > 0 ? V : V.reverse())); }
    for (const s of [-1, 1]) { const V = [P(s, -hw, 1, 0.034), P(s, -hw, 1, -0.01), P(s, hw, 1, -0.01), P(s, hw, 1, 0.034)]; q.add(dk(THATCH, 0.68), ...(s > 0 ? V : V.reverse())); for (const e of [-1, 1]) { const E = [P(s, e * hw, 1, -0.01), P(s, e * hw, 0, -0.01), P(s, e * hw, 0, 0.034), P(s, e * hw, 1, 0.034)]; q.add(dk(THATCH, 0.74), ...(s * e > 0 ? E : E.reverse())); } } q.to(g);
    g.add(new THREE.CylinderGeometry(0.03, 0.03, hw * 2, 5, 1, true).rotateZ(PI / 2), 0, y + rh + 0.012, 0, dk(THATCH, 0.76)); for (let k = 0; k < 5; k++) g.box(0.012, 0.022, 0.075, -0.28 + k * 0.14, y + rh + 0.016, 0, C.darkwood);
    g.shell('b', 0.075, 0.3, 0.075, 0.2, h + 0.06, -0.1, dk(ST, 0.86)); K.smoke(...g.w(0.2, h + 0.4, -0.1), 1);
    g.plate(0.1, 0.155, 0.01, 0.02, 0, d / 2, dk(C.wood, 0.75)); g.plate(0.1, 0.05, 0.013, 0.02, 0.1, d / 2, LIT, true); for (const x of [-0.17, 0.2]) { g.plate(0.075, 0.07, 0.008, x, 0.08, d / 2, LIT, true); g.plate(0.006, 0.07, 0.01, x, 0.08, d / 2, C.darkwood); g.plate(0.095, 0.012, 0.024, x, 0.068, d / 2, C.wood); }
    { const e = g.sub(w / 2, 0, PI / 2); e.plate(0.07, 0.07, 0.008, 0, 0.1, 0, LIT, true); e.plate(0.006, 0.07, 0.01, 0, 0.1, 0, C.darkwood); } }
  // la lessive entre les colonnes debout ; la femme du berger l'étend
  { const [x0, z] = col(0, 7), [x1] = col(0, 9); t.tube([x0, 0.4, z], [x1, 0.4, z], 0.003, 0xe8e2d4, false, 3); [[0.09, 0.075, 0.13, 0xf6f2e6], [0.19, 0.06, 0.16, CLOTH], [0.26, 0.05, 0.1, 0xe8d9b0]].forEach(([u, w, h, c], i) => { const a = x0 + u - w / 2, b = x0 + u + w / 2, k = i % 2 ? 0.014 : -0.012, q: V3[] = [[a, 0.4 - h, z + k], [b, 0.4 - h, z - k], [b, 0.4, z], [a, 0.4, z]]; facet(t, q, c); facet(t, q.slice().reverse(), dk(c, 0.75)); });
    citizen(K, f, TX + 0.52, TOP, TZ + 0.62, PI - 0.2, CLOTH, { R: [0.03, 0.2, 0.05], L: [-0.03, 0.17, 0.06], long: true, apron: undefined }); f.wall(0.04, 0.03, 0.04, 7, TX + 0.63, TOP, TZ + 0.63, 0xb89060); f.ball(0.03, TX + 0.63, TOP + 0.045, TZ + 0.63, 0xf6f2e6, false, 1, 0.5, 1); }
  for (const i of [0, 8]) { const [x, z] = col(0, i); t.box(0.024, 0.032, 0.024, x + 0.045, 0.3, z + 0.02, 0xffc070, true); t.tube([x, 0.34, z + 0.02], [x + 0.05, 0.34, z + 0.02], 0.004, C.darkwood, false, 3); }
  // le nid de cigogne sur la colonne cassée
  { const [x, z] = col(0, 2), g = at(t, x, SH + CH * 0.62, z); g.wall(0.075, 0.045, 0.035, 8, 0, 0.012, 0, 0x9a7a50); g.add(new THREE.CircleGeometry(0.07, 8).rotateX(-PI / 2), 0, 0.04, 0, 0x7a5c3a); g.tube([0, 0.03, 0], [0, 0.12, 0], 0.004, 0xd8582e, false, 3); g.ball(0.034, 0, 0.145, 0, 0xf8f6f0, false, 0.8, 0.8, 1.4); g.shell('', 0.03, 0.026, 0.04, 0, 0.13, -0.045, 0x2a2a2e); g.tube([0, 0.155, 0.035], [0, 0.235, 0.05], 0.009, 0xf8f6f0, false, 4); g.ball(0.016, 0, 0.243, 0.052, 0xf8f6f0); g.add(new THREE.ConeGeometry(0.006, 0.07, 3).rotateX(PI / 2 + 0.2), 0, 0.236, 0.095, 0xd8582e); }
  // la tête d'Athéna dans l'herbe, une chèvre dessus ; les pieds de la statue sont restés sur le socle
  { const g = plinth(f, ST); g.add(pleats(0.14, 0.158, 0.13, 8), 0, 0, 0, PATINA.robe); g.add(new THREE.ConeGeometry(0.13, 0.07, 6, 1, true), 0.02, 0.15, 0, dk(PATINA.robe, 0.78), false, 0.3); weed(g, -0.13, 0, 0.14, 3);
    const h = at(f, -0.42, TOP - 0.05, 0.42, 0.55, 1.5), o = h.w(0, 0.03, 0); tilt(p, o, [0, 0, 1], 0.42, () => tilt(p, o, [1, 0, 0], -0.16, () => headOf(h, PATINA)));
    goat(f, -0.55, TOP + 0.325, 0.39, 0.2, COAT[0]); for (const [x, z, k] of [[-0.5, 0.58, 1], [-0.3, 0.55, 2], [-0.22, 0.4, 4], [-0.62, 0.5, 5]]) weed(f, x, TOP, z, k, 0x8fae5a); }
  // l'Érechthéion est une fromagerie : le chaume, les meules qui sèchent, le seau sur la tête d'une caryatide
  { const g = at(f, 0.98, TOP, -0.5); g.shell('b', 0.42, 0.03, 0.52, 0, 0, 0, dk(ST, 0.92)); g.shell('bt', 0.34, 0.2, 0.44, 0, 0.03, 0, ST); const r = g.sub(0, 0, PI / 2); tiles(r, 0.26, 0.22, 0.15, 0.22, THATCH, 3, 0); for (const s of [-1, 1]) facet(r.sub(s * 0.222, 0, (s * PI) / 2), [[-0.19, 0.22, 0], [0.19, 0.22, 0], [0, 0.36, 0]], dk(ST, 0.92));
    g.shell('b', 0.3, 0.075, 0.17, 0, 0, 0.32, dk(ST, 0.95)); for (let k = 0; k < 4; k++) caryatid(g, -0.117 + k * 0.078, 0.075, 0.365, 0.22, dk(ST, 1.03)); g.shell('b', 0.16, 0.034, 0.19, 0.078, 0.295, 0.315, ST); g.wall(0.033, 0.026, 0.05, 7, -0.117, 0.295, 0.365, 0x9a7048); g.add(new THREE.ConeGeometry(0.03, 0.05, 5, 1, true), -0.039, 0.27, 0.362, CLOTH);
    g.box(0.022, 0.03, 0.022, 0.078, 0.25, 0.4, 0xffc070, true); { const e = g.sub(-0.17, 0.02, -PI / 2); e.plate(0.09, 0.08, 0.005, 0, 0.1, 0, LIT, true); e.plate(0.006, 0.08, 0.007, 0, 0.1, 0, C.darkwood); }
    for (let k = 0; k < 5; k++) g.cyl(0.036, 0.036, 0.024, 8, -0.09 + (k % 3) * 0.075, 0.075 + Math.floor(k / 3) * 0.025, 0.305 - Math.floor(k / 3) * 0.01, dk(0xf2dc98, 0.94 + (k % 2) * 0.08)); }
  // les propylées ferment le parc : claie, abri de chaume, colonnes dépareillées
  { const g = at(f, 0, TOP, PZ); PX.forEach((x, i) => { doric(g, x, 0, 0.09, PH, 0.024, ST, [1, 1, 0.55, 0.8, 1, 1][i], 7); if (Math.abs(x) > 0.2) doric(g, x, 0, -0.09, PH, 0.024, ST, [0.3, 0, 0, 0, 1, 1][i], 6); });
    g.shell('', 0.2, 0.045, 0.27, 0.293, PH, 0, ST); g.shell('', 0.2, 0.045, 0.07, -0.293, PH, 0.09, ST); weed(g, -0.3, PH + 0.045, 0.09, 6); weed(g, 0.24, PH + 0.045, 0.02, 7);
    for (const [x, w] of [[-0.235, 0.24], [0.235, 0.24]]) for (let k = 0; k < 3; k++) g.shell('tb', w, 0.018, 0.012, x, 0.02 + k * 0.038, 0.09, dk(C.wood, 0.85 + k * 0.1)); { const d = g.sub(-0.115, 0.09, -1.0); for (let k = 0; k < 3; k++) d.shell('b', 0.22, 0.018, 0.012, 0.11, 0.02 + k * 0.038, 0, dk(C.wood, 0.85 + k * 0.1)); d.shell('b', 0.014, 0.13, 0.018, 0.21, 0, 0, C.darkwood); }
    { const k = at(g, 0.55, 0, 0.02); k.shell('bf', 0.24, 0.16, 0.24, 0, 0, 0, dk(ST, 0.92)); k.shell('bt', 0.24, 0.16, 0.02, 0, 0, -0.11, ST); k.plate(0.2, 0.1, 0.004, 0, 0.0, 0.122, 0x4a3c30); tiles(k, 0.15, 0.17, 0.13, 0.15, THATCH, 3, 0); for (const s of [-1, 1]) facet(k.sub(s * 0.12, 0, (s * PI) / 2), [[-0.13, 0.15, 0], [0.13, 0.15, 0], [0, 0.26, 0]], dk(ST, 0.9)); goat(k, -0.03, 0, 0.13, -1.3, COAT[1], 'lie'); }
    { const k = at(g, -0.53, 0, 0.02); k.shell('b', 0.22, 0.1, 0.05, 0, 0, -0.1, ST); k.shell('b', 0.05, 0.17, 0.24, -0.09, 0, 0, dk(ST, 0.94)); k.shell('b', 0.09, 0.06, 0.06, 0.05, 0, 0.09, dk(ST, 0.88)); weed(k, 0, 0, 0, 8); f.box(0.02, 0.026, 0.02, -0.35, TOP + PH - 0.07, PZ + 0.125, 0xffc070, true); } }
  // le temple de Niké : deux colonnes et une poutre, juste assez pour une chèvre
  { const g = at(f, 0.86, TOP, 0.72, -0.25); g.shell('b', 0.26, 0.03, 0.3, 0, 0, 0, dk(ST, 0.92)); for (let k = 0; k < 4; k++) doric(g, -0.084 + k * 0.056, 0.03, 0.11, 0.17, 0.0135, ST, [1, 1, 1, 0.4][k], 5); g.shell('', 0.15, 0.03, 0.045, -0.028, 0.2, 0.11, ST); g.shell('b', 0.12, 0.07, 0.03, -0.03, 0.03, -0.09, dk(ST, 0.9)); goat(g, -0.03, 0.23, 0.11, 0.1, COAT[2]); weed(g, 0.05, 0.03, -0.02, 9); }
  // le berger sur son tambour de colonne, sa flûte, son chien, le feu et la marmite
  { drum(f, 0.36, TOP, 0.34, 0.05, 0.12, ST, 0.4); citizen(K, f, 0.36, TOP, 0.345, 0.5, 0x8a6a48, { sit: true, y: 0.092, L: [-0.012, 0.155, 0.055], R: [0.016, 0.15, 0.085], hat: 'brim', hatColor: 0xb89458, beard: [0xc8c0b4, 0.045] }).tube([0, 0.18, 0.02], [0, 0.145, 0.11], 0.005, 0xe8c66a, false, 4); hound(f, 0.52, 0.42, 2.4, 0xd8c8a8, TOP);
    const g = at(f, 0.14, TOP, 0.26); for (let k = 0; k < 6; k++) g.add(new THREE.OctahedronGeometry(0.022, 0), Math.sin(k * 1.05) * 0.065, 0.01, Math.cos(k * 1.05) * 0.065, dk(ST, 0.75)); flames(g, 0, 0.0, 0, 0.45, 4, 3); for (const s of [-1, 1]) g.tube([s * 0.08, 0, 0], [0, 0.17, 0], 0.006, C.darkwood, false, 4); g.ball(0.032, 0, 0.1, 0, IRON); }
  // les chèvres : sur le fronton, sur la poutre, sur les marches, dans la falaise
  goat(t, W / 2 - 0.0, RY + RH + 0.024, 0, PI / 2 + 0.2, COAT[3]); { const [x, z] = col(0, 0); goat(t, x + 0.09, SH + CH + 0.108, z, 2.9, COAT[4], 'lie'); }
  goat(f, 0.12, floor(1.1), 1.1, 1.9, COAT[1]); goat(f, -0.12, floor(1.3), 1.29, 1.3, COAT[0], 'graze'); goat(f, 0.62, TOP, 0.2, 0.6, COAT[3], 'graze'); goat(f, -0.92, TOP, 0.0, 2.2, COAT[2], 'graze'); goat(f, 1.13, 0.4, 0.98, -0.4, COAT[0]); f.add(new THREE.IcosahedronGeometry(0.12, 0).scale(1.1, 0.7, 0.9), 1.1, 0.335, 0.95, dk(ROCK, 0.96), false, 0.1, 0.2, 0.7);
  { const g = goat; g(f, 0.78, TOP, 0.02, -2.5, COAT[4]); citizen(K, f, 0.8, TOP, 0.12, PI, WOOL, { sit: true, y: 0.05, L: [-0.03, 0.09, 0.07], R: [0.03, 0.09, 0.07], long: true }); f.wall(0.024, 0.02, 0.03, 6, 0.8, TOP, 0.045, 0x9a7048); }
  for (const [x, y, z, r, h] of [[-0.05, TOP, -0.02, 0.045, 0.1], [0.22, TOP, 0.0, 0.05, 0.07], [-1.08, TOP, -0.5, 0.05, 0.11]]) drum(f, x, y, z, r, h, dk(ST, 0.92), x * 9); for (const [x, z, k] of [[-0.98, -0.95, 11], [0.72, 0.36, 12], [1.02, 0.36, 13], [-1.0, 0.62, 14], [0.3, 0.62, 15], [0.92, 0.0, 16]]) weed(f, x, TOP, z, k);
  for (const [s, i] of [[0, 9], [1, 2], [0, 1]]) { const [x, z] = col(s, i); t.ball(0.045, x + 0.01, SH + 0.05, z + 0.03, 0x6a9248, false, 1, 1.1, 0.7); t.ball(0.036, x - 0.01, SH + 0.14, z + 0.026, 0x7aa352, false, 0.9, 1.2, 0.6); }
  cypress(f, 1.38, 0, 1.12, 0.46); cypress(f, -1.36, 0, -1.28, 0.44); olive(f, 1.33, 0, -1.3, 1.1); olive(f, 0.84, 0, 1.38, 0.95, 0x92a878); olive(f, -1.3, 0, 1.25, 1.05); olive(f, -0.98, TOP, 0.78, 0.75, 0x92a878);
  if (K.far) far(K.far(), 2, v);
}

// ---------- Industriel : les savants ----------

/** Échafaudage de bois : quatre poteaux, des planchers aux hauteurs `ys`, une lisse, une croix de chaque côté */
function scaffold(f: Lean, w: number, d: number, h: number, ys: number[], c = 0xb08a58, open = false) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) f.shell('tb', 0.014, h, 0.014, (x * w) / 2, 0, (z * d) / 2, dk(c, 0.8));
  for (const y of ys) { if (!open) f.shell('', w + 0.03, 0.012, d + 0.02, 0, y, 0, c); else for (const s of [-1, 1]) f.shell('', 0.1, 0.012, d + 0.03, s * (w / 2 - 0.03), y, 0, c); for (const s of [-1, 1]) f.shell('rl', w, 0.01, 0.01, 0, y + (y + 0.1 > h ? -0.03 : 0.085), (s * d) / 2, dk(c, 0.9)); }
  for (const s of [-1, 1]) f.tube([-w / 2, 0.02, (s * d) / 2], [w / 2, ys[0], (s * d) / 2], 0.005, dk(c, 0.75), false, 3);
}
/** Tente de fouilles, le faîte le long de z, éclairée du dedans */
function tent(f: Lean, x: number, y: number, z: number, ry: number, c: number) {
  const g = at(f, x, y, z, ry), W2 = 0.12, L = 0.13, H1 = 0.19; for (const s of [-1, 1]) { cloth(g, s > 0 ? [[W2, 0, L], [W2, 0, -L], [0, H1, -L], [0, H1, L]] : [[-W2, 0, -L], [-W2, 0, L], [0, H1, L], [0, H1, -L]], c, 0.8); g.tube([s * (W2 - 0.01), 0.03, L], [s * (W2 + 0.05), 0, L + 0.03], 0.002, 0xe8e0cc, false, 3); }
  facet(g, [[-W2, 0, L - 0.012], [W2, 0, L - 0.012], [0, H1, L - 0.012]], LIT, true); facet(g, [[W2, 0, -L + 0.004], [-W2, 0, -L + 0.004], [0, H1, -L + 0.004]], dk(c, 0.86)); for (const s of [-1, 1]) cloth(g, s > 0 ? [[0.035, 0, L + 0.004], [W2, 0, L], [0, H1, L]] : [[-W2, 0, L], [-0.035, 0, L + 0.004], [0, H1, L]], dk(c, 0.94));
}

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROCK = [0xc6b08c, 0xc8ad94, 0xbcb29c][v], ST = [0xece2ce, 0xe8daca, 0xe4e0d6][v], NEW = 0xfcf9f2, TENT = [0xf0d8a0, 0xe6c090, 0xc8d8b0][v], WOOD = 0xb48c58, NAVY = [0x3a4a6a, 0x5a3a3a, 0x3a5648][v], WORK = [0xd8b48a, 0x7a94b0, 0xc88a6a, 0xa8b088];
  crag(f, ROCK, 0xcfc18e); stairs(f, dk(ST, 0.94)); parapet(f, dk(ST, 0.96), (i) => (i % 6 === 2 ? 0.03 : 0.075)); scrub(f, 9, 0x86a862, 63);
  for (const [x, z, r] of [[0.0, 0.5, 0.22], [-0.05, 0.16, 0.24], [0.36, 0.12, 0.2], [0.8, 0.28, 0.24]]) f.add(new THREE.CircleGeometry(r, 7).rotateX(-PI / 2).scale(1.2, 1, 0.8), x, TOP + 0.002, z, 0xdccaa0);
  // le temple qu'on remonte : des colonnes à demi refaites, l'échafaudage, un tambour neuf qu'on pose
  const t = at(f, TX, TOP, TZ), keep = LEFT.map((q) => q.slice()); keep[0] = [1, 1, 1, 0.55, 0.2, 0.34, 0.75, 1, 1, 1]; ruin(t, ST, dk(ST, 0.84), undefined, keep, [[0, 0, 2], [0, 7, 9], [1, 0, 4], [2, 0, 3], [2, 5, 9]]);
  { const [x0, z] = col(0, 3), [x1] = col(0, 6), g = at(t, (x0 + x1) / 2, SH, z + 0.005); scaffold(g, x1 - x0 + 0.13, 0.17, 0.5, [0.2, 0.4], WOOD); g.wall(CR * 0.86, CR * 0.9, 0.09, 8, col(0, 5)[0] - (x0 + x1) / 2, 0.41, -0.02, NEW); for (const [x, y] of [[-0.31, 0.3], [0.31, 0.3], [-0.1, 0.11], [0.12, 0.11], [0.31, 0.46], [-0.31, 0.46]]) g.box(0.024, 0.032, 0.024, x, y, 0.1, 0xffc070, true); visitor(K, g, 0.17, 0.412, 0.0, -PI / 2, WORK[0], { L: [-0.03, 0.09, 0.05], R: [0.03, 0.09, 0.05], hat: 'cap', hatColor: 0x6a5a48 }); visitor(K, g, -0.12, 0.212, 0.03, 0.6, WORK[1], { hat: 'brim', hatColor: 0xd8b878, R: [0.05, 0.14, 0.04] }); }
  for (let k = 0; k < 5; k++) drum(t, -0.42 + k * 0.17, SH, -0.02 + (k % 2) * 0.07, 0.036, 0.075, dk(ST, 0.9 + (k % 3) * 0.05), 0.3 + k); t.shell('b', 0.16, 0.1, 0.1, 0.42, SH, 0.02, WOOD); t.shell('b', 0.1, 0.08, 0.09, 0.42, SH + 0.1, 0.02, dk(WOOD, 0.86));
  // Athéna sans tête, dans son échafaudage ; deux ouvriers attendent, les bras levés
  { const g = plinth(f, ST); athena(g, PATINA, { head: false, shield: false }); const e = at(f, AX, TOP, AZ, 0.3); scaffold(e, 0.6, 0.44, 0.98, [0.38, 0.7], WOOD, true); e.shell('', 0.6, 0.012, 0.09, 0, 0.7, -0.2, WOOD);
    for (const s of [-1, 1]) visitor(K, e, s * 0.27, 0.712, 0.02, -s * 1.2, WORK[s > 0 ? 2 : 3], { L: [-0.03, 0.21, 0.05], R: [0.03, 0.21, 0.05], hat: 'cap', hatColor: 0x5a4a3a }); for (const s of [-1, 1]) for (const y of [0.3, 0.62, 0.9]) e.box(0.024, 0.032, 0.024, s * 0.3, y, 0.235, 0xffc070, true);
    // le grand bouclier, au soleil, qu'on frotte jusqu'à l'or
    g.add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 14).rotateX(PI / 2 - 0.35), 0.44, 0.02, 0.12, GOLD, false, 0, 0, 0.35); g.add(new THREE.CylinderGeometry(0.1, 0.12, 0.018, 12).rotateX(PI / 2 - 0.35), 0.446, 0.026, 0.136, PATINA.crest, false, 0, 0, 0.35); }
  visitor(K, f, -0.24, TOP, 0.58, -2.3, WORK[1], { R: [0.03, 0.12, 0.075], work: { s: 1, amp: 0.4, freq: 5, axis: [0, 1, 0] } });
  // la grue de bois : le mât, la flèche, les haubans, et la tête qui se balance au bout de son câble
  { const mx = -0.2, mz = 0.22, top = 1.52, tip: V3 = [AX, TOP + 1.5, AZ + 0.01]; f.tube([mx, TOP, mz], [mx, TOP + top, mz], 0.017, WOOD, false, 6); f.tube([mx, TOP + 0.98, mz], tip, 0.014, dk(WOOD, 0.9), false, 5); f.shell('b', 0.13, 0.03, 0.13, mx, TOP, mz, dk(WOOD, 0.7)); f.wall(0.024, 0.024, 0.03, 6, mx, TOP + 0.965, mz, IRON); f.wall(0.022, 0.022, 0.03, 6, mx, TOP + top - 0.03, mz, IRON);
    const R0 = 0x8a7250; for (const q of [tip, [0.2, TOP, 0.52], [-0.5, TOP, -0.02], [0.1, TOP + 0.03, 0.18]] as V3[]) f.tube([mx, TOP + top - 0.01, mz], q, 0.0035, R0, false, 3); cloth(f, [[mx + 0.004, TOP + top + 0.005, mz], [mx + 0.13, TOP + top + 0.02, mz + 0.03], [mx + 0.12, TOP + top + 0.075, mz + 0.03], [mx + 0.004, TOP + top + 0.08, mz]], [0xc8443a, 0x3a6ab0, 0x8a4a9a][v]); f.tube([mx, TOP + top, mz], [mx, TOP + top + 0.09, mz], 0.004, WOOD, false, 3);
    const piv = f.w(...tip), q = f.on(K.sway(piv, [0.3, 0, 1], 0.09, 0.7), piv), y = TOP + 1.03, h = at(q, AX, y, AZ, 0.4); headOf(h, PATINA); q.tube([AX, y + 0.27, AZ], [AX, TOP + 1.5, AZ + 0.01], 0.004, R0, false, 3); for (const s of [-1, 1]) h.tube([s * 0.084, 0.11, -0.01], [0, 0.29, 0], 0.004, R0, false, 3); h.wall(0.088, 0.088, 0.014, 8, 0, 0.105, -0.008, R0); }
  // le treuil à vapeur et son mécanicien
  { const g = at(f, 0.13, TOP, 0.2, -0.5); g.shell('b', 0.2, 0.02, 0.13, 0, 0.012, 0, dk(WOOD, 0.8)); g.cup(0.05, 0.05, 0.13, 9, 0.045, 0.032, 0, 0x3a4048); g.cone(0.05, 0.035, 9, 0.045, 0.162, 0, 0x4a525c); g.wall(0.052, 0.052, 0.01, 9, 0.045, 0.12, 0, 0xc89a48); g.wall(0.02, 0.014, 0.13, 6, 0.045, 0.18, 0, 0x2e3238); g.plate(0.036, 0.03, 0.006, 0.045, 0.045, 0.05, 0xff9040, true); K.smoke(...g.w(0.045, 0.33, 0), 1);
    const piv = g.w(-0.055, 0.075, 0), q = g.on(K.turn(piv, [Math.cos(-0.5), 0, -Math.sin(-0.5)], 0.9), piv); q.add(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 7).rotateZ(PI / 2), -0.055, 0.075, 0, 0x9a8258); for (const s of [-1, 1]) q.add(new THREE.CylinderGeometry(0.046, 0.046, 0.008, 9).rotateZ(PI / 2), -0.055 + s * 0.034, 0.075, 0, 0x5a626c); for (const s of [-1, 1]) g.shell('b', 0.01, 0.07, 0.03, -0.055 + s * 0.045, 0.02, 0, IRON);
    visitor(K, g, 0.05, 0, 0.13, PI, NAVY, { hat: 'cap', hatColor: 0x2a2a30, R: [0.05, 0.12, 0.05], beard: [0x6a4a30, 0.03] }); g.tube([0.0, 0.03, 0.07], [0.0, 0.12, 0.085], 0.004, IRON, false, 3); }
  // les pierres rangées, chacune son numéro
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const k = i * 3 + j, x = 0.4 + i * 0.115, z = 0.16 + j * 0.115, g = at(f, x, TOP, z, (H(k, 91) - 0.5) * 0.3); if (k % 5 === 3) { g.cup(0.036, 0.038, 0.045, 7, 0, 0, 0, dk(ST, 0.96)); g.add(new THREE.CircleGeometry(0.036, 7).rotateX(-PI / 2), 0, 0.0452, 0, ST); } else g.shell('b', 0.075, 0.04 + H(k, 92) * 0.025, 0.06, 0, 0, 0, dk(ST, 0.9 + H(k, 93) * 0.12)); g.plate(0.032, 0.024, 0.004, 0, 0.008, 0.038, 0xfdfcf6); g.plate(0.004 + (k % 3) * 0.007, 0.014, 0.004, 0, 0.013, 0.0395, 0xb8342a); }
  // la table du professeur : la chèvre mange le plan
  { const g = at(f, 0.98, TOP, 0.4, -0.25); g.shell('', 0.2, 0.01, 0.12, 0, 0.095, 0, WOOD); for (const s of [-1, 1]) { g.tube([s * 0.075, 0.095, 0], [s * 0.085, 0, 0.045], 0.005, dk(WOOD, 0.75), false, 3); g.tube([s * 0.075, 0.095, 0], [s * 0.085, 0, -0.045], 0.005, dk(WOOD, 0.75), false, 3); } const BL = 0x6f9cd0; g.add(new THREE.PlaneGeometry(0.17, 0.1).rotateX(-PI / 2), 0.0, 0.1065, 0, BL); for (const z of [-0.02, 0.01]) g.add(new THREE.PlaneGeometry(0.12, 0.006).rotateX(-PI / 2), 0.01, 0.108, z, 0xeaf2fa); cloth(g, [[-0.085, 0.106, 0.05], [-0.085, 0.106, -0.05], [-0.15, 0.09, -0.02], [-0.15, 0.09, 0.03]], BL); goat(g, -0.24, 0, 0.0, 0.05, 0xf4ecdc); f.box(0.02, 0.028, 0.02, 1.05, TOP + 0.106, 0.44, 0xffc070, true);
    visitor(K, g, 0.03, 0, -0.12, -0.3, NAVY, { hat: 'top', L: [-0.06, 0.2, 0.03], R: [0.06, 0.2, 0.03], beard: [0xe8e4dc, 0.05], legs: 0x4a4a52 }); }
  tent(f, 1.02, TOP, 0.13, 0.35, TENT); tent(f, -1.08, TOP, 0.02, 1.25, TENT);
  // l'Érechthéion sans toit ; une caryatide part au musée, un étai a pris sa place
  { const g = at(f, 0.98, TOP, -0.5); g.shell('b', 0.42, 0.03, 0.52, 0, 0, 0, dk(ST, 0.92)); for (const s of [-1, 1]) { g.shell('b', 0.04, 0.25, 0.44, s * 0.15, 0.03, 0, ST); g.shell('brl', 0.26, 0.2 + (s > 0 ? 0.05 : 0), 0.04, 0, 0.03, s * 0.2, dk(ST, 0.95)); } g.shell('b', 0.2, 0.03, 0.05, -0.05, 0.28, 0.2, NEW); g.add(new THREE.PlaneGeometry(0.26, 0.36).rotateX(-PI / 2), 0, 0.06, 0, 0xf0cc90, true); porch(g, ST, 1); g.shell('tb', 0.018, 0.22, 0.018, -0.039, 0.075, 0.365, WOOD); g.shell('t', 0.06, 0.012, 0.05, -0.039, 0.283, 0.365, WOOD); g.box(0.022, 0.03, 0.022, 0.0, 0.24, 0.41, 0xffc070, true); }
  { const g = at(f, -0.95, 0, 1.36, PI); g.shell('', 0.36, 0.016, 0.13, 0, 0.062, 0, WOOD); for (const u of [-0.11, 0.11]) for (const s of [-1, 1]) wheel(g.sub(u, s * 0.07, PI / 2), 0, 0.04, 0, 0.04, -s, 0x5a4030, 0xb48c58, 0.014); for (const s of [-1, 1]) { g.shell('b', 0.3, 0.05, 0.01, 0, 0.078, s * 0.055, dk(WOOD, 1.1)); g.shell('b', 0.01, 0.05, 0.1, s * 0.145, 0.078, 0, dk(WOOD, 1.02)); g.tube([0.16, 0.07, s * 0.035], [0.34, 0.09, s * 0.035], 0.005, C.darkwood, false, 3); } g.add(new THREE.PlaneGeometry(0.28, 0.1).rotateX(-PI / 2), 0, 0.105, 0, 0xe8cc7a);
    tilt(p, g.w(-0.12, 0.13, 0), [0, 0, 1], PI / 2, () => caryatid(g, -0.12, 0.13, 0, 0.23, NEW)); horse(at(g, 0.33, 0, 0, 0, 1.12), 0x9a6a42, 0x3a2a20); visitor(K, g, 0.42, 0, 0.1, 1.2, WORK[2], { hat: 'cap', hatColor: 0x5a4a3a, L: [-0.05, 0.13, 0.04] }); }
  // tout le chantier pose sur les marches, le photographe est sous son drap
  [[-0.17, 1.17, NAVY, 'top'], [-0.06, 1.17, 0xf0ead8, 'brim'], [0.06, 1.17, 0x8a5a44, 'top'], [0.17, 1.17, WORK[1], 'cap'], [-0.11, 1.08, WORK[2], 'cap'], [0.0, 1.08, WORK[3], 'brim'], [0.12, 1.08, WORK[0], 'cap']].forEach(([x, z, c, h], i) => visitor(K, f, x as number, floor(z as number), z as number, (x as number) * -0.5, c as number, { hat: h as FolkO['hat'], hatColor: h === 'top' ? 0x2a2a30 : h === 'cap' ? 0x6a5a48 : 0xd8b878, ...(i === 1 ? { skirt: 0xf0ead8, long: true } : {}), ...(i === 5 ? { L: [-0.05, 0.2, 0.02] as V3 } : {}) }));
  { const g = at(f, 0.02, 0, 1.45, PI, 0.92); for (const a of [0, 2.1, 4.2]) g.tube([Math.sin(a) * 0.04, 0, 0.05 + Math.cos(a) * 0.04], [0, 0.12, 0.05], 0.004, C.darkwood, false, 3); g.shell('', 0.05, 0.045, 0.05, 0, 0.12, 0.05, 0x8a5a34); g.add(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6).rotateX(PI / 2), 0, 0.142, 0.082, 0xd8b050); for (const s of [-1, 1]) g.shell('tb', 0.02, 0.08, 0.022, s * 0.014, 0, -0.02, 0x4a4a52); g.add(new THREE.ConeGeometry(0.058, 0.11, 6, 1, true), 0, 0.125, -0.005, 0x2a2a32); g.tube([0.03, 0.12, 0], [0.07, 0.2, 0.02], 0.006, 0x2a2a32, false, 3); g.box(0.03, 0.012, 0.016, 0.075, 0.2, 0.02, 0xfff0c0, true); }
  // les propylées redressées ; l'aile du gardien a retrouvé son toit
  { const g = at(f, 0, TOP, PZ); PX.forEach((x, i) => { doric(g, x, 0, 0.09, PH, 0.024, i === 2 ? NEW : ST, 1, 7); if (Math.abs(x) > 0.2) doric(g, x, 0, -0.09, PH, 0.024, ST, [0.3, 0.6, 0, 0, 1, 1][i], 6); }); g.shell('', 0.8, 0.045, 0.07, 0, PH, 0.09, ST); g.shell('', 0.2, 0.045, 0.2, 0.293, PH, -0.045, ST); g.shell('b', 0.3, 0.05, 0.06, -0.25, PH + 0.045, 0.09, dk(ST, 1.02));
    { const k = at(g, 0.53, 0, 0.02); k.shell('bt', 0.22, 0.2, 0.26, 0, 0, 0, dk(ST, 0.95)); tiles(k, 0.13, 0.155, 0.065, 0.2, 0xd08a68, 2, 4); for (const s of [-1, 1]) facet(k.sub(s * 0.11, 0, (s * PI) / 2), [[-0.13, 0.2, 0], [0.13, 0.2, 0], [0, 0.26, 0]], dk(ST, 0.92)); k.plate(0.06, 0.08, 0.005, 0.04, 0.07, 0.131, LIT, true); k.plate(0.005, 0.08, 0.007, 0.04, 0.07, 0.131, C.darkwood); k.plate(0.055, 0.13, 0.006, -0.05, 0, 0.131, 0x5a7a5a); }
    { const k = at(g, -0.53, 0, 0.02); k.shell('b', 0.22, 0.12, 0.05, 0, 0, -0.1, ST); k.shell('b', 0.05, 0.2, 0.24, -0.09, 0, 0, dk(ST, 0.94)); k.shell('b', 0.1, 0.06, 0.07, 0.04, 0, 0.03, WOOD); k.shell('b', 0.07, 0.05, 0.06, 0.04, 0.06, 0.03, dk(WOOD, 0.88)); } }
  // Niké, la première réparée
  { const g = at(f, 0.86, TOP, 0.72, -0.25); g.shell('b', 0.26, 0.03, 0.3, 0, 0, 0, dk(ST, 0.94)); g.shell('b', 0.17, 0.17, 0.15, 0, 0.03, -0.02, dk(ST, 0.96)); for (const z of [0.11, -0.12]) for (let k = 0; k < 4; k++) doric(g, -0.084 + k * 0.056, 0.03, z, 0.17, 0.0125, k === 3 ? NEW : ST, 1, 5); g.shell('b', 0.22, 0.034, 0.27, 0, 0.2, 0, ST); g.shell('b', 0.09, 0.02, 0.07, -0.05, 0.234, 0.08, NEW); g.plate(0.06, 0.12, 0.004, 0, 0.03, 0.055, LIT, true); }
  for (const s of [-1, 1]) lampPost(at(f, 0, 0.55, 0), s * 0.325, 0.94, 0.17); for (const s of [-1, 1]) lampPost(f, s * 0.5, 1.42, 0.24);
  olive(f, -0.98, TOP, 0.74, 0.7); cypress(f, 1.38, 0, 1.12, 0.46); cypress(f, 1.2, 0, 1.36, 0.34, 0x6a955a); cypress(f, -1.36, 0, -1.28, 0.44); olive(f, 1.33, 0, -1.3, 1.1); olive(f, 0.8, 0, 1.36, 0.9);
  if (K.far) far(K.far(), 3, v);
}

// ---------- Moderne : les visiteurs ----------

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROCK = [0xc9b18c, 0xcaae94, 0xc0b49c][v], ST = [0xdcc8a4, 0xdac2a4, 0xd2cab4][v], NEW = 0xffffff, BUS = [0xe8503a, 0x3a8ad0, 0x3aa878][v], STEEL = 0xc8d0d8, GLASS = 0xbfe6f0, SHIRT = [0xf0c040, 0x4aa8e0, 0xf07a5a, 0x8ad07a, 0xf4f0e8, 0xe078b0, 0x5a6ad0];
  const guest = (x: number, y: number, z: number, ry: number, i: number, o: FolkO = {}) => visitor(K, f, x, y, z, ry, SHIRT[i % 7], { legs: [0x4a5a8a, 0xd8c8a0, 0x3a3a48, 0x8a9aa8][i % 4], hat: [undefined, 'cap', 'brim', undefined, 'brim'][i % 5] as FolkO['hat'], hatColor: [0xffffff, 0xf4e2b0, 0xe85a4a][i % 3], ...o });
  crag(f, ROCK, 0xd6c89e); stairs(f, dk(ST, 0.97)); parapet(f, ST, () => 0.07); scrub(f, 10, 0x86ac60, 64);
  f.add(new THREE.CircleGeometry(0.34, 9).rotateX(-PI / 2).scale(1.5, 1, 0.75), 0.1, TOP + 0.002, 0.28, 0xe6dcc0); f.add(new THREE.PlaneGeometry(0.34, 0.3).rotateX(-PI / 2), 0, TOP + 0.003, 0.52, 0xe6dcc0); f.add(new THREE.CircleGeometry(0.17, 7).rotateX(-PI / 2), 0.82, TOP + 0.002, 0.02, 0xa8bc74); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) f.tube([s * 0.04, floor(1.36 - k * 0.17), 1.36 - k * 0.17], [s * 0.04, floor(1.36 - k * 0.17) + 0.09, 1.36 - k * 0.17], 0.004, STEEL, false, 3); for (const s of [-1, 1]) f.tube([s * 0.04, 0.13, 1.37], [s * 0.04, 0.55, 1.0], 0.005, STEEL, false, 4);
  // le temple recollé : le marbre neuf est tout blanc, la cella s'allume le soir
  const t = at(f, TX, TOP, TZ), keep = [[1, 1, 0, 0, 0, 0, 0, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1, 1, 1, 1, 1], [1, 0, 0, 0, 1]]; ruin(t, ST, dk(ST, 0.86), undefined, keep, [[0, 0, 1], [0, 7, 9], [1, 0, 4], [2, 0, 3], [2, 5, 9]]);
  for (const [s, i, k] of [[0, 2, 0.6], [0, 3, 0.35], [0, 4, 0], [0, 5, 0.2], [0, 6, 0.5], [2, 4, 0.5], [3, 1, 0.4], [3, 2, 0.8], [3, 3, 0]] as number[][]) { const [x, z] = col(s, i); doric(t, x, SH, z, CH, CR, NEW, 1, s > 1 ? 6 : 7); if (k) t.wall(CR * (1.06 - 0.2 * k), CR * 1.05, (CH - 0.045) * k, s > 1 ? 6 : 7, x, SH, z, ST); }
  entablature(t, 0, 1, 7, NEW); entablature(t, 2, 3, 5, NEW); entablature(t, 3, 0, NZ - 1, NEW); pediment(t, -1, NEW, dk(NEW, 0.9), NEW);
  t.shell('bt', W * 0.68, 0.33, D * 0.46, 0, SH, 0, 0xffe6b4, true); t.shell('b', W * 0.69, 0.02, D * 0.48, 0, SH + 0.33, 0, ST); for (let k = 0; k < 7; k++) t.plate(0.012, 0.33, 0.006, -0.45 + k * 0.15, SH, D * 0.23, dk(ST, 0.9)); t.plate(0.15, 0.26, 0.01, 0, SH, D * 0.23, 0x6a5a48);
  // Athéna est debout : le bronze vert, le casque et le bouclier redorés ; les projecteurs à ses pieds
  { const g = plinth(f, ST); athena(g, { ...PATINA, helm: GOLD, crest: 0xb8443a, glow: 'neon' }); owl(g, -0.19, 0.612, 0.21, 0.95, GOLD, 0x5a4a30); for (const s of [-1, 1]) { g.shell('b', 0.05, 0.035, 0.035, s * 0.13, 0, 0.2, 0x9aa4ae); g.plate(0.04, 0.024, 0.004, s * 0.13, 0.008, 0.18, 0xfff2c8, true); } g.plate(0.2, 0.06, 0.006, 0, -0.085, 0.193, 0xd8b050); }
  // la photo : ils font semblant de tenir le temple ; tous les autres photographient la chèvre
  for (const [x, i] of [[-0.12, 0], [0.02, 5], [0.16, 1]]) guest(x, TOP, 0.12, 0.1, i, { L: [-0.06, 0.215, 0.0], R: [0.06, 0.215, 0.0], hat: undefined }); { const g = guest(0.04, TOP, 0.46, PI, 4, { L: [-0.012, 0.155, 0.06], R: [0.02, 0.155, 0.06] }); g.box(0.034, 0.022, 0.014, 0, 0.148, 0.07, 0x2a2a30); g.plate(0.01, 0.01, 0.003, 0, 0.154, 0.079, 0xffffff, true); }
  { drum(f, 0.6, TOP, 0.3, 0.055, 0.12, ST, 0.3); goat(f, 0.6, TOP + 0.1, 0.3, 2.9, 0xf6f0e4); [[0.42, 0.34, 1.7, 2], [0.47, 0.47, 2.4, 3], [0.62, 0.52, PI, 6], [0.78, 0.46, -2.3, 0]].forEach(([x, z, r, i], k) => { const g = guest(x, TOP, z, r, i, { L: [-0.012, 0.155, 0.055], R: [0.016, 0.155, 0.055], ...(k === 1 ? { hat: undefined } : {}) }); g.box(0.026, 0.018, 0.008, 0, 0.15, 0.063, k % 2 ? 0x2a2a30 : 0xf0f0f4); }); f.wall(0.03, 0.03, 0.004, 8, 0.5, TOP + 0.21, 0.32, 0xf4e2b0); f.cup(0.016, 0.02, 0.022, 7, 0.5, TOP + 0.21, 0.32, 0xf4e2b0); }
  // le kiosque rayé : de petits temples en plâtre, des chouettes et de l'eau fraîche
  { const g = at(f, 1.04, TOP, 0.32, -0.5); g.shell('b', 0.17, 0.09, 0.08, 0, 0, 0, 0xf4efe4); for (let k = 0; k < 4; k++) g.plate(0.02, 0.09, 0.004, -0.064 + k * 0.043, 0, 0.04, BUS); for (let k = 0; k < 3; k++) { const q = at(g, -0.055 + k * 0.05, 0.09, 0.01, 0, 0.5); q.shell('b', 0.07, 0.008, 0.05, 0, 0, 0, NEW); q.shell('tb', 0.055, 0.03, 0.035, 0, 0.008, 0, 0xe8dcc6); q.gable(0.07, 0.022, 0.05, 0, 0.038, 0, NEW); } parasol(g, 0.0, -0.05, 0.25, 0.15, BUS, 0xfdf8ee, 1); g.box(0.02, 0.024, 0.02, 0.07, 0.2, -0.02, 0xffd890, true); visitor(K, g, 0.01, 0, -0.08, 0, 0xf4f0e8, { apron: undefined, R: [0.04, 0.13, 0.05] }); }
  // la guide lève son parapluie, son groupe monte derrière elle
  { const g = visitor(K, f, -0.1, floor(0.94), 0.94, PI, 0xe85a4a, { long: true, skirt: 0x3a4a6a, R: [0.045, 0.2, 0.02] }); g.tube([0.045, 0.19, 0.02], [0.045, 0.33, 0.02], 0.004, 0x3a3a40, false, 3); g.add(new THREE.ConeGeometry(0.07, 0.045, 8, 1, true), 0.045, 0.335, 0.02, 0xffd24a); g.add(new THREE.ConeGeometry(0.07, 0.045, 8, 1, true).scale(-1, 1, 1), 0.045, 0.334, 0.02, 0xd8a830); }
  [[-0.14, 1.06, 1], [-0.12, 1.15, 3], [-0.18, 1.24, 5], [-0.11, 1.32, 6], [0.14, 1.2, 2]].forEach(([x, z, i], k) => guest(x, floor(z), z, k === 4 ? 0.2 : PI, i, { step: k === 4 ? 0 : 0.02, ...(k === 1 ? { R: [0.05, 0.19, 0.02] as V3 } : {}) }));
  // l'autocar au pied du rocher
  { const g = at(f, -0.94, 0, 1.36), L = 0.62; g.shell('b', L, 0.062, 0.145, 0, 0.03, 0, BUS); g.shell('tb', L - 0.01, 0.062, 0.138, 0, 0.092, 0, 0xffe2a0, true); g.shell('b', L, 0.026, 0.145, 0, 0.154, 0, 0xf6f2ea); for (let k = 0; k < 8; k++) g.shell('tb', 0.012, 0.064, 0.143, -L / 2 + 0.006 + (k * (L - 0.012)) / 7, 0.091, 0, 0xf6f2ea); g.plate(L, 0.012, 0.004, 0, 0.066, 0.073, 0xf6f2ea); for (const u of [-0.2, 0.19]) for (const s of [-1, 1]) wheel(g.sub(u, s * 0.062, PI / 2), 0, 0.034, 0, 0.034, -s); g.plate(0.06, 0.105, 0.006, 0.255, 0.036, 0.073, 0x3a4a58); g.shell('b', 0.2, 0.018, 0.09, -0.06, 0.18, 0, STEEL); { const e = g.sub(L / 2, 0, PI / 2); for (const s of [-1, 1]) e.plate(0.022, 0.016, 0.004, s * 0.05, 0.045, 0, 0xfff2c0, true); }
    guest(-0.6, 0, 1.44, 1.4, 4); guest(-0.5, 0, 1.38, 1.6, 0, { step: 0.02 }); }
  // le musée de verre dans la falaise : les vraies caryatides y sont au chaud
  { const g = at(f, 0.73, 0, 1.12, 0.04), w = 0.56, h = 0.3; g.shell('bf', w, h, 0.3, 0, 0, 0, 0xe4e6e4); g.plate(w - 0.04, h - 0.02, 0.004, 0, 0.01, 0.035, 0xffe4b0, true); g.shell('b', w + 0.06, 0.024, 0.32, 0, h, -0.01, 0xf4f4f0); g.shell('', w, 0.01, 0.13, 0, 0.012, 0.09, 0xffe8c0, true); g.shell('b', w, 0.012, 0.13, 0, 0, 0.1, 0xd8d4c8); for (let k = 0; k <= 5; k++) g.shell('tb', 0.006, h, 0.006, -w / 2 + 0.01 + (k * (w - 0.02)) / 5, 0, 0.158, STEEL);
    for (let k = 0; k < 4; k++) { g.shell('b', 0.055, 0.04, 0.045, -0.2 + k * 0.105, 0.02, 0.1, 0x7a8a98); caryatid(g, -0.2 + k * 0.105, 0.06, 0.1, 0.2, 0xfff6e4, 'neon'); } visitor(K, g, 0.21, 0.012, 0.1, -1.4, SHIRT[1], { legs: 0x3a3a48 }); for (const [x, c] of [[-0.16, BUS], [0.16, 0xf0c040]]) { const s = at(g, x, h + 0.024, 0.13); s.shell('b', 0.14, 0.012, 0.004, 0, 0.03, 0, c); for (const e of [-1, 1]) s.shell('tb', 0.004, 0.03, 0.004, e * 0.06, 0, 0, STEEL); } }
  // l'ascenseur de verre et sa passerelle
  { const g = at(f, 1.39, 0, 0.32), h = TOP + 0.24, w = 0.15; for (const x of [-1, 1]) for (const z of [-1, 1]) g.shell('tb', 0.012, h, 0.012, (x * w) / 2, 0, (z * w) / 2, STEEL); for (const y of [0.17, 0.34, TOP, h - 0.01]) g.shell('', w + 0.012, 0.01, w + 0.012, 0, y, 0, STEEL); g.shell('b', w + 0.03, 0.05, w + 0.03, 0, h, 0, 0x4a5662); g.shell('', w - 0.025, 0.13, w - 0.025, 0, 0.19, 0, 0xffe8b4, true); for (const s of [-1, 1]) g.sub(0, 0, s > 0 ? 0 : PI / 2).plate(0.008, 0.13, 0.004, 0, 0.19, (w - 0.025) / 2, STEEL); g.shell('', 0.17, 0.014, 0.1, -0.13, TOP + 0.01, 0, STEEL); for (const s of [-1, 1]) g.shell('', 0.15, 0.05, 0.005, -0.13, TOP + 0.024, s * 0.045, GLASS); guest(1.24, TOP + 0.02, 0.32, -PI / 2, 3); }
  // l'Érechthéion et ses copies, les propylées rebâties, Niké
  { const g = at(f, 0.98, TOP, -0.5); g.shell('b', 0.42, 0.03, 0.52, 0, 0, 0, dk(ST, 0.94)); for (const s of [-1, 1]) { g.shell('b', 0.04, 0.25, 0.44, s * 0.15, 0.03, 0, ST); g.shell('brl', 0.26, 0.25, 0.04, 0, 0.03, s * 0.2, dk(ST, 0.97)); } g.shell('b', 0.35, 0.03, 0.07, 0, 0.28, 0.19, NEW); g.add(new THREE.PlaneGeometry(0.26, 0.36).rotateX(-PI / 2), 0, 0.06, 0, 0xffdca0, true); porch(g, ST); for (const s of [-1, 1]) g.plate(0.1, 0.012, 0.012, s * 0.07, 0.077, 0.228, 0xffe2a0, true); }
  { const g = at(f, 0, TOP, PZ); PX.forEach((x, i) => { doric(g, x, 0, 0.09, PH, 0.024, i === 2 || i === 3 ? NEW : ST, 1, 7); if (Math.abs(x) > 0.2) doric(g, x, 0, -0.09, PH, 0.024, i < 2 ? NEW : ST, 1, 6); }); g.shell('', 0.8, 0.045, 0.27, 0, PH, 0, ST); g.shell('', 0.24, 0.047, 0.272, 0, PH - 0.001, 0, NEW); g.shell('b', 0.84, 0.018, 0.31, 0, PH + 0.045, 0, dk(ST, 1.03)); facet(g, [[-0.42, PH + 0.063, 0.15], [0.42, PH + 0.063, 0.15], [0.12, PH + 0.147, 0.15], [0, PH + 0.18, 0.15], [-0.17, PH + 0.13, 0.15]], ST); facet(g, [[0.42, PH + 0.063, 0.09], [-0.42, PH + 0.063, 0.09], [-0.17, PH + 0.13, 0.09], [0, PH + 0.18, 0.09], [0.12, PH + 0.147, 0.09]], dk(ST, 0.85)); for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(0.44, 0.02, 0.075), s * 0.21, PH + 0.123, 0.12, s > 0 ? NEW : ST, false, -s * 0.276);
    for (const s of [-1, 1]) { const k = at(g, s * 0.53, 0, 0.02); k.shell('b', 0.22, 0.2, 0.26, 0, 0, 0, dk(ST, 0.95)); k.shell('b', 0.25, 0.018, 0.29, 0, 0.2, 0, s > 0 ? NEW : ST); k.plate(0.13, 0.1, 0.005, 0, 0.06, 0.131, 0xffe2a0, true); k.plate(0.006, 0.1, 0.007, 0, 0.06, 0.131, STEEL); } for (const x of [-0.17, 0.17]) g.box(0.03, 0.012, 0.012, x, 0.0, 0.135, 0xfff0c0, true); }
  { const g = at(f, 0.86, TOP, 0.72, -0.25); g.shell('b', 0.26, 0.03, 0.3, 0, 0, 0, dk(ST, 0.94)); g.shell('b', 0.17, 0.17, 0.15, 0, 0.03, -0.02, 0xffe0aa, true); for (const z of [0.11, -0.12]) for (let k = 0; k < 4; k++) doric(g, -0.084 + k * 0.056, 0.03, z, 0.17, 0.0125, k === 3 ? NEW : ST, 1, 5); g.shell('b', 0.22, 0.034, 0.27, 0, 0.2, 0, ST); const r = g.sub(0, 0, PI / 2); for (const s of [-1, 1]) { facet(r.sub(s * 0.125, 0, (s * PI) / 2), [[-0.11, 0.234, 0], [0.11, 0.234, 0], [0, 0.287, 0]], s > 0 ? NEW : ST); facet(r.sub(s * 0.105, 0, (-s * PI) / 2), [[-0.11, 0.234, 0], [0.11, 0.234, 0], [0, 0.287, 0]], dk(ST, 0.85)); } }
  olive(f, 0.82, TOP, 0.0, 1.0); f.add(new THREE.TorusGeometry(0.15, 0.005, 3, 9).rotateX(PI / 2), 0.82, TOP + 0.05, 0.02, STEEL); bench(at(f, -0.99, TOP, 0.0, 1.35), 0, 0, 0.16); guest(-0.99, TOP - 0.008, 0.0, 1.35, 2, { sit: true, y: 0.062 });
  pigeon(f, 0.3, TOP, 0.62, 0.6); pigeon(f, 0.36, TOP, 0.6, 2.2); cypress(f, 1.32, 0, 1.28, 0.44); cypress(f, 1.42, 0, 0.92, 0.32, 0x6a955a); cypress(f, -1.36, 0, -1.28, 0.44); olive(f, 1.33, 0, -1.3, 1.1); cypress(f, -1.12, 0, -1.4, 0.3, 0x6a955a);
  if (K.far) far(K.far(), 4, v);
}

// ---------- Futur : la lumière ----------

/** Fût de lumière au-dessus d'une colonne cassée à `k` : cinq cannelures, trois anneaux, le chapiteau */
function glowShaft(g: Lean, x: number, y: number, z: number, h: number, r: number, c: number, k: number) {
  const y0 = y + h * k, L = h * (1 - k) - 0.045; for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; g.add(new THREE.PlaneGeometry(r * 0.32, L).translate(0, L / 2, 0), x + Math.sin(a) * r * 0.86, y0, z + Math.cos(a) * r * 0.86, c, 'neon', 0, 0, a); }
  for (const u of [0.06, 0.55, 1]) g.wall(r * 0.92, r * 0.92, 0.009, 6, x, y0 + L * u - 0.004, z, c, 'neon'); g.shell('tb', r * 2.9, 0.012, r * 2.9, x, y + h - 0.02, z, c, 'neon');
}
/** Toit de lumière : les chevrons et les pannes, un simple treillis */
function glowRoof(g: Lean, w: number, hd: number, rh: number, y: number, c: number, rows: number, files: number) {
  const q = new Facets(), P = (s: number, u: number, t: number, n: number) => roofAt(s, u, t, n, hd, rh, y), e = 0.007, bar = (s: number, u0: number, t0: number, u1: number, t1: number) => { const V = [P(s, u0, t1, 0.004), P(s, u1, t1, 0.004), P(s, u1, t0, 0.004), P(s, u0, t0, 0.004)]; q.add(c, ...V); q.add(c, ...V.slice().reverse()); }, E = 0.012 / Math.hypot(hd, rh);
  for (const s of [-1, 1]) { for (let i = 0; i <= files; i++) { const u = -w + (2 * w * i) / files; bar(s, u - e, 0, u + e, 1); } for (let j = 0; j <= rows; j++) bar(s, -w, Math.max(0, j / rows - E), w, Math.min(1, j / rows + E)); } q.to(g, 'neon');
}
/** Pignon de lumière (repère : la largeur le long de x, la face vers +z) : ses trois côtés */
function glowGable(k: Lean, hd: number, rh: number, y: number, c: number) { k.shell('', hd * 2, 0.012, 0.012, 0, y, 0, c, 'neon'); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(Math.hypot(hd, rh), 0.012, 0.012), (e * hd) / 2, y + rh / 2, 0, c, 'neon', -e * Math.atan2(rh, hd)); }

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ROCK = [0xc6b494, 0xc8b29c, 0xbeb6a4][v], ST = [0xece2d0, 0xeadece, 0xe6e2d8][v], WHITE = 0xf6f8fa, L1 = 0xffe08a, ROOF = [0xff9a5c, 0xff8a7a, 0xffb45c][v], RED = 0xff6a6a, BLUE = [0x5aa8ff, 0x4fd0e8, 0x7a8cff][v], ROBE = [0xff5a86, 0x5a92ff, 0xc07aff][v], GOWN = [0xf6f0e2, 0x8ad0c0, 0xf0b088, 0x9ab8e8];
  crag(f, ROCK, 0xb9c98c); stairs(f, dk(ST, 0.95)); const gone = (i: number) => H(i, 71) < 0.42; parapet(f, dk(ST, 0.96), (i) => (gone(i) ? 0 : 0.03 + H(i, 72) * 0.05)); parapet(f, L1, (i) => (gone(i) ? 0.02 : 0), 'neon'); scrub(f, 12, 0x7fae62, 62);
  for (let k = 0; k < STEPS; k += 2) f.plate(k < STEPS / 3 ? 0.86 - k * 0.03 : 0.58, 0.008, 0.004, 0, ((k + 1) * TOP) / STEPS - 0.009, FOOT - k * RUN + 0.002, L1, 'neon');
  f.add(new THREE.CircleGeometry(0.3, 9).rotateX(-PI / 2).scale(1.6, 1, 0.8), 0.12, TOP + 0.002, 0.26, 0xe8e0cc); f.add(new THREE.PlaneGeometry(0.3, 0.3).rotateX(-PI / 2), 0, TOP + 0.003, 0.52, 0xe8e0cc);
  // le temple : la pierre est la vraie, tout ce qui manque est de lumière
  const t = at(f, TX, TOP, TZ); ruin(t, ST, dk(ST, 0.86)); LEFT.forEach((side, s) => side.forEach((k, i) => { if (k < 1 && !(s % 2 && (i === 0 || i === NZ - 1))) { const [x, z] = col(s, i); glowShaft(t, x, SH, z, CH, CR, L1, k); } }));
  for (const [s, i, j] of [[0, 1, 7], [2, 3, 5], [3, 0, 4]]) { const [x0, z0] = col(s, i), [x1, z1] = col(s, j), L = Math.hypot(x1 - x0, z1 - z0), k = t.sub((x0 + x1) / 2, (z0 + z1) / 2, [0, PI / 2, PI, -PI / 2][s]), y = SH + CH; for (const [h, c] of [[0.004, L1], [0.044, RED], [0.094, L1]]) k.shell('', L, 0.01, 0.07, 0, y + h, 0, c, 'neon'); for (let n = 0; n <= (j - i) * 2; n++) k.shell('tb', 0.018, 0.04, 0.06, -L / 2 + (n * L) / ((j - i) * 2), y + 0.054, 0, BLUE, 'neon'); }
  glowRoof(t, RW, RD, RH, RY, ROOF, 4, 14); { const k = t.sub(-W / 2, 0, -PI / 2); glowGable(k, RD, RH, RY, L1); [0.13, 0.1, 0.085, 0.06].forEach((h, i) => { for (const e of i ? [-1, 1] : [1]) k.plate(0.026, h, 0.01, e * i * 0.066, RY + 0.012, 0, i % 2 ? BLUE : RED, 'neon', i > 1 ? e * 0.25 : 0); }); }
  // Athéna : le bronze relevé, et sa robe neuve tissée de lumière
  const g0 = plinth(f, ST); athena(g0, { ...PATINA, helm: GOLD, crest: ROBE }); g0.add(pleats(0.1, 0.172, 0.47, 8), 0, 0.02, 0, ROBE, 'neon'); g0.add(pleats(0.105, 0.148, 0.13, 8), 0, 0.385, 0, dk(ROBE, 0.8), 'neon'); g0.wall(0.176, 0.178, 0.02, 16, 0, 0.0, 0, L1, 'neon'); g0.wall(0.12, 0.12, 0.012, 10, 0, 0.5, 0, L1, 'neon');
  const line = robeLine(); ribbon(f, line, 30, 0.15, ROBE, L1, 'neon');
  [0.17, 0.25, 0.335, 0.42, 0.485, 0.55, 0.65, 0.725].forEach((u, i) => { const q = line.getPointAt(u), d = line.getTangentAt(u), L = Math.hypot(d.x, d.z), s = i % 2 ? 1 : -1, x = q.x + (d.z / L) * s * 0.095, z = q.z - (d.x / L) * s * 0.095, y = Math.abs(x) < 0.4 ? floor(z) : z > 0.95 ? 0 : TOP, a = Math.atan2(d.x, d.z); if (i % 3 === 1) bot(f, x, y, z, a, WHITE, BLUE, { L: [s * -0.07, 0.13, 0.02], R: [s * -0.065, 0.125, -0.015] }); else citizen(K, f, x, y, z, a, GOWN[i % 4], { L: [s * -0.075, 0.15, 0.03], R: [s * -0.068, 0.145, -0.012], long: i % 2 === 0 }); });
  // la chèvre goûte la traîne, l'enfant la tire en arrière
  goat(f, -1.42, 0, 1.1, 0.0, 0xf6f0e4); visitor(K, f, -1.3, 0, 1.3, -2.4, 0xf0c040, { L: [-0.03, 0.12, 0.07], R: [0.03, 0.12, 0.07] });
  // deux drones portent l'étoffe jusqu'à l'épaule ; la chouette tourne autour de la déesse
  for (const [u, h] of [[0.8, 0.1], [0.9, 0.12]]) { const q = line.getPointAt(u); for (const s of [-1, 1]) f.tube([q.x + s * 0.03, q.y + h, q.z], [q.x + s * 0.06, q.y, q.z + s * 0.02], 0.002, L1, 'neon', 3); f.ball(0.034, q.x, q.y + h + 0.012, q.z, WHITE, false, 1.3, 0.55, 1); f.wall(0.034, 0.034, 0.006, 8, q.x, q.y + h + 0.034, q.z, BLUE, 'neon'); }
  { const piv = f.w(AX, TOP + 1.0, AZ), q = f.on(K.turn(piv, [0, 1, 0], -0.55), piv), h = at(q, AX + 0.37, TOP + 0.98, AZ, 0, 1.3); owl(h, 0, 0, 0, 1, WHITE, BLUE, 'neon'); for (const s of [-1, 1]) h.add(new THREE.BoxGeometry(0.075, 0.006, 0.045), s * 0.065, 0.07, -0.006, 0xd8dee6, false, s * 0.35); h.wall(0.02, 0.008, 0.014, 6, 0, -0.012, 0, L1, 'neon'); }
  // l'Érechthéion : un toit de lumière, et la quatrième caryatide est en pause
  { const g = at(f, 0.98, TOP, -0.5); g.shell('b', 0.42, 0.03, 0.52, 0, 0, 0, dk(ST, 0.92)); for (const s of [-1, 1]) { g.shell('b', 0.04, 0.25, 0.44, s * 0.15, 0.03, 0, ST); g.shell('brl', 0.26, 0.25, 0.04, 0, 0.03, s * 0.2, dk(ST, 0.97)); } glowRoof(g.sub(0, 0, PI / 2), 0.25, 0.2, 0.09, 0.29, ROOF, 2, 6); porch(g, ST, 2); glowShaft(g, 0.039, 0.075, 0.365, 0.22, 0.02, L1, 0);
    const q = folk(K, at(g, 0.09, 0, 0.42), 0, 0, 0.15, WHITE, { sit: true, y: 0.078, skirt: 0xe4e8ee, skin: WHITE, hair: 0xd8dee6, long: true, R: [0.035, 0.115, 0.055], L: [-0.045, 0.08, 0.02] }); for (const s of [-1, 1]) q.plate(0.007, 0.007, 0.003, s * 0.008, 0.18, 0.017, BLUE, 'neon'); q.cyl(0.011, 0.009, 0.026, 6, 0.036, 0.115, 0.06, RED, 'neon'); q.wall(0.03, 0.016, 0.02, 6, 0, 0.202, 0, WHITE); }
  // les propylées et Niké, finies de lumière
  { const g = at(f, 0, TOP, PZ), KS = [1, 1, 0.55, 0.8, 1, 1], KB = [0.3, 0, 0, 0, 1, 1]; PX.forEach((x, i) => { doric(g, x, 0, 0.09, PH, 0.024, ST, KS[i], 7); if (KS[i] < 1) glowShaft(g, x, 0, 0.09, PH, 0.024, L1, KS[i]); if (Math.abs(x) > 0.2) { doric(g, x, 0, -0.09, PH, 0.024, ST, KB[i], 6); if (KB[i] < 1) glowShaft(g, x, 0, -0.09, PH, 0.024, L1, KB[i]); } }); g.shell('', 0.2, 0.045, 0.27, 0.293, PH, 0, ST); g.shell('', 0.2, 0.045, 0.07, -0.293, PH, 0.09, ST);
    for (const [y, c] of [[0.002, L1], [0.036, BLUE]]) g.shell('', 0.39, 0.009, 0.06, 0, PH + y, 0.09, c, 'neon'); glowGable(at(g, 0, 0, 0.15), 0.42, 0.12, PH + 0.056, L1); glowRoof(g.sub(0, 0, PI / 2), 0.15, 0.42, 0.12, PH + 0.06, ROOF, 3, 3); g.add(new THREE.TorusGeometry(0.035, 0.006, 4, 10), 0, PH + 0.112, 0.155, L1, 'neon');
    for (const s of [-1, 1]) { const k = at(g, s * 0.53, 0, 0.02); k.shell('b', 0.22, s > 0 ? 0.2 : 0.11, 0.26, 0, 0, 0, dk(ST, 0.95)); if (s < 0) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.shell('tb', 0.01, 0.1, 0.01, x * 0.1, 0.11, z * 0.12, L1, 'neon'); } k.shell('', 0.23, 0.01, 0.27, 0, 0.2, 0, L1, 'neon'); if (s > 0) { k.plate(0.13, 0.1, 0.005, 0, 0.06, 0.131, 0xffe2a0, true); k.plate(0.006, 0.1, 0.007, 0, 0.06, 0.131, 0xc8d0d8); } } }
  { const g = at(f, 0.86, TOP, 0.72, -0.25); g.shell('b', 0.26, 0.03, 0.3, 0, 0, 0, dk(ST, 0.94)); g.shell('b', 0.17, 0.09, 0.15, 0, 0.03, -0.02, dk(ST, 0.96)); for (let k = 0; k < 4; k++) { const q = [1, 1, 1, 0.4][k]; doric(g, -0.084 + k * 0.056, 0.03, 0.11, 0.17, 0.0135, ST, q, 5); if (q < 1) glowShaft(g, 0.084, 0.03, 0.11, 0.17, 0.0135, L1, 0.4); } g.shell('', 0.2, 0.026, 0.045, 0, 0.2, 0.11, ST); g.shell('', 0.21, 0.008, 0.26, 0, 0.226, 0, L1, 'neon'); glowRoof(g.sub(0, 0, PI / 2), 0.135, 0.12, 0.055, 0.236, ROOF, 1, 4); }
  // le guide montre une petite Athéna de lumière ; les visiteurs montent sur un plateau volant
  { const g = at(f, 0.55, TOP, 0.26); g.cup(0.05, 0.06, 0.06, 8, 0, 0, 0, WHITE); g.add(new THREE.CircleGeometry(0.05, 8).rotateX(-PI / 2), 0, 0.0605, 0, BLUE, 'neon'); g.wall(0, 0.032, 0.09, 6, 0, 0.07, 0, BLUE, 'neon'); g.ball(0.014, 0, 0.172, 0, BLUE, 'neon'); g.tube([0.034, 0.07, 0], [0.034, 0.21, 0], 0.003, BLUE, 'neon', 3); bot(g, -0.13, 0, -0.03, 1.2, WHITE, BLUE, { R: [0.05, 0.13, 0.04] }); [[0.1, 0.09, -2.3, 0], [0.0, 0.14, PI, 2], [0.15, -0.01, -1.6, 3]].forEach(([x, z, r, i]) => visitor(K, g, x, 0, z, r, GOWN[i], { legs: 0x5a6a8a, ...(i === 2 ? { R: [0.03, 0.14, 0.06] as V3 } : {}) })); }
  { const piv = f.w(0.5, 0.32, 0.32), q = f.on(K.sway(piv, [0, 0, 1], 0.07, 0.45), piv), g = at(q, 1.38, 0.3, 0.32); g.cup(0.105, 0.07, 0.025, 10, 0, 0, 0, WHITE); g.add(new THREE.CircleGeometry(0.105, 10).rotateX(-PI / 2), 0, 0.0252, 0, 0xdde4ea); g.wall(0.108, 0.108, 0.01, 10, 0, 0.014, 0, L1, 'neon'); g.wall(0.05, 0.02, 0.02, 8, 0, -0.024, 0, BLUE, 'neon'); g.wall(0.1, 0.1, 0.006, 10, 0, 0.1, 0, L1, 'neon'); visitor(K, g, -0.03, 0.026, 0.02, -0.6, GOWN[1], { legs: 0x5a6a8a }); visitor(K, g, 0.045, 0.026, -0.02, -1.4, GOWN[2], { legs: 0x4a4a5a, long: true }); }
  // la navette, au pied du rocher
  { const g = at(f, 0.86, 0, 1.33, 0.1); g.add(new THREE.SphereGeometry(0.1, 10, 6).scale(1.9, 0.75, 0.85), 0, 0.12, 0, WHITE); g.add(new THREE.SphereGeometry(0.1, 10, 3, 0, PI * 2, PI * 0.22, PI * 0.2).scale(1.93, 0.79, 0.88), 0, 0.12, 0, 0xffe6b0, true); g.add(new THREE.TorusGeometry(0.1, 0.007, 4, 12).rotateX(PI / 2).scale(1.75, 1, 0.8), 0, 0.075, 0, BLUE, 'neon'); g.add(new THREE.CircleGeometry(0.09, 9).rotateX(-PI / 2).scale(1.7, 1, 0.7), 0, 0.004, 0, dk(BLUE, 0.8), 'neon'); visitor(K, f, 0.62, 0, 1.4, 1.2, GOWN[0], { legs: 0x5a6a8a, L: [-0.05, 0.2, 0.02] }); }
  olive(f, 0.8, TOP, 0.0, 1.0); for (const [x, z, k] of [[-0.98, -0.95, 11], [0.72, 0.42, 12], [1.02, 0.4, 13], [-1.0, 0.7, 14], [0.95, 0.1, 16]]) weed(f, x, TOP, z, k); goat(f, 1.0, TOP, 0.2, 2.4, 0xd8c4a4, 'graze'); { const [x, z] = col(0, 0); goat(t, x + 0.04, SH + CH + 0.108, z, 2.9, 0xb08a64, 'lie'); }
  cypress(f, 1.38, 0, 1.12, 0.46); cypress(f, -1.36, 0, -1.28, 0.44); olive(f, 1.33, 0, -1.3, 1.1);
  if (K.far) far(K.far(), 5, v);
}

// ---------- De loin ----------

/** Colonnes simplifiées du temple, à leur hauteur ; `lit` : la teinte de lumière de ce qui manque */
function farCols(t: Lean, c: number, keep: number[][], lit?: number) {
  t.shell('b', W + 0.16, SH, D + 0.16, 0, 0, 0, dk(c, 0.96));
  keep.forEach((side, s) => side.forEach((k, i) => { if (s % 2 && (i === 0 || i === NZ - 1)) return; const [x, z] = col(s, i), w = CR * 1.75; if (k > 0) t.shell(k < 1 ? 'b' : 'tb', w, CH * k, w, x, SH, z, dk(c, 0.94 + (i % 2) * 0.06)); if (k < 1 && lit !== undefined) t.shell('tb', 0.022, CH * (1 - k), 0.022, x, SH + CH * k, z, lit, 'neon'); }));
}
/** Athéna simplifiée : la robe, le buste, la tête et son cimier, le bouclier, la lance */
function farAthena(g: Lean, b: Bronze, robe: Glow = false, whole = true) {
  const G = b.glow ?? false; g.wall(0.085, 0.16, 0.52, 7, 0, 0, 0, b.robe, robe || G); g.wall(0.125, 0.085, 0.14, 7, 0, 0.52, 0, whole ? b.robe : dk(b.robe, 1.1), G); g.wall(0, 0.125, 0.06, 7, 0, 0.66, 0, b.helm, G); g.tube([0.14, 0.64, 0], [0.225, 0.42, 0.1], 0.027, b.skin, G, 3); g.tube([-0.14, 0.64, 0], [-0.19, 0.55, 0.17], 0.027, b.skin, G, 3); g.tube([0.29, 0, 0.05], [0.29, 1.1, 0], 0.011, dk(b.helm, 0.8), G, 3);
  if (whole) { farHead(at(g, 0, 0.72, 0), b); g.add(new THREE.CircleGeometry(0.165, 9), 0.22, 0.2, 0.15, b.helm, G); g.add(new THREE.CircleGeometry(0.115, 8), 0.22, 0.2, 0.158, b.crest, G); }
}
function farHead(g: Lean, b: Bronze) { const G = b.glow ?? false; g.wall(0.072, 0.05, 0.14, 6, 0, 0, 0, b.skin, G); g.shell('b', 0.15, 0.1, 0.1, 0, 0.09, -0.035, b.helm, G); g.wall(0, 0.09, 0.07, 6, 0, 0.17, 0, b.helm, G); g.shell('b', 0.026, 0.07, 0.2, 0, 0.2, -0.02, b.crest, G); }
/** Petit toit à deux pans et ses pignons, le faîte le long de x */
export function farRoof(g: Lean, w: number, hd: number, rh: number, y: number, c: number, end: number) { const q = new Facets(); for (const s of [-1, 1]) { const V: V3[] = [[-w, y, s * hd], [w, y, s * hd], [w, y + rh, 0], [-w, y + rh, 0]]; q.add(dk(c, s > 0 ? 1 : 0.9), ...(s > 0 ? V : V.reverse())); const E: V3[] = [[s * w, y, s * hd], [s * w, y, -s * hd], [s * w, y + rh, 0]]; q.add(end, ...E); } q.to(g); }
export const farMan = (f: Lean, x: number, y: number, z: number, c: number) => { f.shell('b', 0.05, 0.13, 0.036, x, y, z, c); f.shell('b', 0.034, 0.045, 0.034, x, y + 0.13, z, 0xb08060); };
const farGoat = (f: Lean, x: number, y: number, z: number, c: number) => { f.shell('b', 0.1, 0.095, 0.04, x, y, z, c); f.shell('b', 0.045, 0.075, 0.024, x + 0.06, y + 0.07, z, c); };
const farTree = (f: Lean, x: number, z: number, k: number, y = 0) => { f.shell('tb', 0.03, 0.2 * k, 0.03, x, y - 0.02, z, 0x8a7258); f.ball(0.13 * k, x, y + 0.24 * k, z, 0x9fb088, false, 1.2, 0.7, 1); };

function far(p: Parts, age: number, v: number) {
  const f = new Lean(p), ST = [MARBLE, MARBLE, 0xe4dac4, 0xece2ce, 0xdcc8a4, 0xece2d0][age], ROOF = [0xdb8568, 0xcf7358, 0xd8986a][v], L1 = 0xffe08a, LR = [0xff9a5c, 0xff8a7a, 0xffb45c][v], WOOD = 0xb48c58, BLUE = [0x3a5f9e, 0x2f6a86, 0x4a5a9a][v], roofed = age === 1;
  crag(f, [0xc9b18a, 0xcbb096, 0xbfb196][v], [0, 0xd9c9a6, 0x9cb562, 0xcfc18e, 0xd6c89e, 0xb9c98c][age], true); stairs(f, dk(ST, 0.95), true); if (age !== 2) for (const s of [-1, 1]) f.shell('b', 0.38, 0.07, 0.045, s * 0.6, TOP, 1.02, dk(ST, 0.96), false, 0, s * 0.1);
  if (age !== 2) { f.shell('b', 0.3, 0.07, 0.045, 0.9, TOP, 0.97, dk(ST, 0.95), false, 0, 0.48); f.shell('b', 0.32, 0.07, 0.045, 1.1, TOP, 0.78, dk(ST, 0.95), false, 0, 1.03); f.shell('b', 0.35, 0.07, 0.045, 1.17, TOP, 0.49, dk(ST, 0.97), false, 0, 1.63); }
  // le temple
  const t = at(f, TX, TOP, TZ), y = SH + CH, ones = LEFT.map((q) => q.map(() => 1)); farCols(t, ST, roofed || age === 4 ? ones : LEFT, age === 5 ? L1 : undefined);
  const beam = (s: number, a: number, b: number, c: number, glow: Glow = false) => { const [x0, z0] = col(s, a), [x1, z1] = col(s, b); t.shell(glow ? 'b' : '', s % 2 ? 0.1 : Math.abs(x1 - x0) + 0.1, glow ? 0.045 : 0.105, s % 2 ? Math.abs(z1 - z0) + 0.06 : 0.1, (x0 + x1) / 2, glow ? y + 0.03 : y, (z0 + z1) / 2, c, glow); };
  if (roofed) { t.shell('b', W + 0.06, 0.105, D + 0.06, 0, y, 0, ST); for (const [w, z, r] of [[W, D / 2 + 0.032, 0], [D, W / 2 + 0.032, PI / 2]]) t.sub(r ? z : 0, r ? 0 : z, r).plate(w, 0.04, 0.004, 0, y + 0.045, 0, [0xb8443a, 0xb04a34, 0xa83c4a][v]); farRoof(t, RW, RD, RH, RY, ROOF, BLUE); t.shell('tb', W * 0.7, CH * 0.9, D * 0.52, 0, SH, 0, 0xf6dcae, true); }
  else { for (const [s, a, b] of BEAMS) beam(s, a, b, dk(ST, 1.02)); if (age === 4) { beam(0, 1, 7, 0xffffff); beam(2, 3, 5, 0xffffff); beam(3, 0, 4, 0xffffff); t.shell('b', W * 0.68, 0.33, D * 0.46, 0, SH, 0, 0xffe6b4, true); }
    for (const s of age === 4 ? [-1, 1] : [1]) { const k = t.sub((s * W) / 2, 0, (s * PI) / 2), c = s < 0 ? 0xffffff : ST; facet(k, [[-RD, RY, 0.04], [RD, RY, 0.04], [0, RY + RH, 0.04]], c); facet(k, [[RD, RY, -0.04], [-RD, RY, -0.04], [0, RY + RH, -0.04]], dk(c, 0.8)); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(Math.hypot(RD, RH), 0.02, 0.09), (e * RD) / 2, RY + RH / 2, 0, c, false, -e * Math.atan2(RH, RD)); }
    if (age === 5) { for (const [s, a, b] of [[0, 1, 7], [2, 3, 5], [3, 0, 4]]) beam(s, a, b, 0xff8a7a, 'neon'); glowRoof(t, RW, RD, RH, RY, LR, 2, 7); } }
  // Athéna
  { const g = at(f, AX, TOP, AZ, 0.3); g.shell('b', 0.4, 0.13, 0.36, 0, 0, 0.02, dk(ST, 0.98)); const a = at(g, 0, 0.13, 0), robe = [0xc22f4e, 0x3a62b8, 0x8a3f9e][v], neon = [0xff5a86, 0x5a92ff, 0xc07aff][v];
    if (age === 1) farAthena(a, { skin: 0xf6e4c4, robe, helm: GOLD, crest: v ? 0xb04a34 : BLUE }); else if (age === 2) { a.wall(0.14, 0.158, 0.16, 7, 0, 0, 0, PATINA.robe); const h = at(f, -0.44, TOP - 0.03, 0.42, 0.55, 1.5); farHead(h, PATINA); farGoat(f, -0.55, TOP + 0.33, 0.39, 0xf0e8dc); } else if (age === 3) farAthena(a, PATINA, false, false); else if (age === 4) farAthena(a, { ...PATINA, helm: GOLD, crest: 0xb8443a, glow: 'neon' }); else farAthena(a, { ...PATINA, robe: neon, helm: GOLD, crest: neon }, 'neon'); }
  if (age === 1 || age === 5) { const line = robeLine(); ribbon(f, line, 11, 0.16, age === 1 ? [0xc22f4e, 0x3a62b8, 0x8a3f9e][v] : [0xff5a86, 0x5a92ff, 0xc07aff][v], age === 1 ? 0xf0c860 : L1, age === 5 ? 'neon' : false); for (const u of [0.2, 0.36, 0.45]) { const q = line.getPointAt(u); farMan(f, q.x + 0.1, Math.abs(q.x) < 0.4 ? floor(q.z) : 0, q.z + 0.06, 0xf0e4cc); } }
  // les propylées, l'Érechthéion, Niké
  { const g = at(f, 0, TOP, PZ); PX.forEach((x, i) => { g.shell('tb', 0.042, PH, 0.042, x, 0, 0.09, ST); if (roofed || age === 4 || i > 3) if (Math.abs(x) > 0.2) g.shell('tb', 0.042, PH, 0.042, x, 0, -0.09, ST); });
    if (roofed || age === 4) { g.shell('', 0.8, 0.063, 0.29, 0, PH, 0, ST); if (roofed) farRoof(g.sub(0, 0, PI / 2), 0.16, 0.43, 0.12, PH + 0.063, ROOF, ST); else { facet(g, [[-0.42, PH + 0.063, 0.14], [0.42, PH + 0.063, 0.14], [0, PH + 0.18, 0.14]], ST); for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(0.44, 0.02, 0.08), s * 0.21, PH + 0.123, 0.11, s > 0 ? 0xffffff : ST, false, -s * 0.276); } } else { g.shell('', 0.2, 0.05, 0.27, 0.293, PH, 0, ST); g.shell('', age === 3 ? 0.6 : 0.2, 0.05, 0.07, age === 3 ? -0.1 : -0.293, PH, 0.09, ST); if (age === 5) glowRoof(g.sub(0, 0, PI / 2), 0.15, 0.42, 0.12, PH + 0.06, LR, 1, 2); }
    const tile = [0, ROOF, 0xd2b06a, 0xd08a68, 0, 0][age]; for (const s of [-1, 1]) { const k = at(g, s * 0.53, 0, 0.02), low = s < 0 && (age === 2 || age === 3); k.shell('b', 0.22, low ? 0.1 : 0.2, 0.26, 0, 0, 0, dk(ST, 0.96)); if (low) continue; if (tile) farRoof(k, 0.13, 0.155, 0.08, 0.2, tile, dk(ST, 0.95)); if (age !== 2) k.plate(0.08, 0.09, 0.005, 0, 0.06, 0.131, LIT, true); } }
  { const g = at(f, 0.98, TOP, -0.5); g.shell('b', 0.34, 0.27, 0.46, 0, 0, 0, ST); g.shell('b', 0.3, 0.07, 0.17, 0, 0, 0.32, dk(ST, 0.94)); g.shell('', 0.32, 0.035, 0.19, 0, 0.295, 0.315, ST); for (let k = 0; k < 4; k++) g.shell('tb', 0.034, 0.22, 0.034, -0.117 + k * 0.078, 0.075, 0.37, dk(ST, 1.03)); if (age < 3) farRoof(g.sub(0, 0, PI / 2), 0.25, 0.2, 0.11, 0.27, age === 1 ? ROOF : 0xd2b06a, ST); if (age === 5) glowRoof(g.sub(0, 0, PI / 2), 0.25, 0.2, 0.09, 0.29, LR, 1, 3); }
  { const g = at(f, 0.86, TOP, 0.72, -0.25); g.shell('b', 0.17, 0.2, 0.17, 0, 0, -0.02, age === 4 ? 0xffe0aa : dk(ST, 0.94), age === 4); for (let k = 0; k < 4; k++) g.shell('tb', 0.022, 0.2, 0.022, -0.084 + k * 0.056, 0, 0.11, ST); if (age !== 2) g.shell('', 0.22, 0.034, 0.27, 0, 0.2, 0, ST); if (roofed || age === 4) farRoof(g.sub(0, 0, PI / 2), 0.145, 0.12, 0.055, 0.234, roofed ? ROOF : ST, ST); if (age === 2) farGoat(g, -0.03, 0.2, 0.11, 0x4a423c); }
  // ce que chaque âge a de bien à lui
  if (age === 1) { const g = at(f, 0.42, TOP, 0.3); g.shell('b', 0.22, 0.11, 0.14, 0, 0, 0, GOLD); g.wall(0, 0.05, 0.12, 5, 0, 0.11, 0, 0xffb050, true); for (const s of [-1, 1]) f.wall(0, 0.03, 0.09, 4, s * 0.325, 0.7, 0.94, 0xffb050, true); }
  if (age === 2) { const g = at(t, -0.02, SH, 0.02); g.shell('tb', 0.62, 0.2, 0.4, 0, 0, 0, 0xe6d8b8); farRoof(g, 0.36, 0.27, 0.29, 0.17, [0xd2b06a, 0xc09a5c, 0xd8bc80][v], 0xe6d8b8); for (const x of [-0.17, 0.02, 0.2]) g.plate(0.075, 0.075, 0.008, x, 0.08, 0.2, LIT, true); farGoat(f, 0.12, floor(1.1), 1.1, 0x8a6a4c); farGoat(f, 0.62, TOP, 0.2, 0xd8c4a4); farGoat(f, -0.1, floor(1.3), 1.29, 0xf0e8dc); farGoat(f, 0.75, TOP + CH + SH + RH + 0.1, TZ, 0xd8c4a4); farMan(f, 0.36, TOP, 0.34, 0x8a6a48); f.wall(0, 0.03, 0.07, 4, 0.14, TOP, 0.26, 0xffb050, true); }
  if (age === 3) { const mx = -0.2, mz = 0.22; f.tube([mx, TOP, mz], [mx, TOP + 1.52, mz], 0.017, WOOD, false, 3); f.tube([mx, TOP + 0.98, mz], [AX, TOP + 1.5, AZ], 0.014, WOOD, false, 3); f.tube([AX, TOP + 1.27, AZ], [AX, TOP + 1.5, AZ], 0.006, 0x8a7250, false, 3); farHead(at(f, AX, TOP + 1.03, AZ, 0.4), PATINA); const e = at(f, AX, TOP, AZ, 0.3), g = at(f, TX + 0.0, TOP + SH, TZ + D / 2 - 0.05); for (const [q, w, d, h, ys] of [[e, 0.6, 0.44, 0.98, [0.38, 0.7]], [g, 0.6, 0.17, 0.5, [0.2, 0.4]]] as [Lean, number, number, number, number[]][]) { for (const x of [-1, 1]) for (const z of [-1, 1]) q.shell('tb', 0.016, h, 0.016, (x * w) / 2, 0, (z * d) / 2, dk(WOOD, 0.8)); for (const y1 of ys) { for (const s of q === e ? [-1, 1] : [0]) q.shell('', q === e ? 0.1 : w, 0.014, d + 0.03, s * (w / 2 - 0.03), y1, 0, WOOD); for (const s of [-1, 1]) q.box(0.026, 0.034, 0.026, (s * w) / 2, y1 - 0.08, d / 2 + 0.015, 0xffc070, true); } }
    farRoof(at(f, 1.02, TOP, 0.13, 0.35 + PI / 2), 0.13, 0.12, 0.19, 0, 0xf0d8a0, 0xf0c070); f.cup(0.05, 0.05, 0.18, 6, 0.17, TOP, 0.22, 0x3a4048); f.shell('b', 0.4, 0.1, 0.25, 0.57, TOP - 0.05, 0.26, dk(ST, 0.94)); for (const [x, c] of [[-0.12, 0x3a4a6a], [0, 0xf0ead8], [0.13, 0x7a94b0]]) farMan(f, x, floor(1.13), 1.13, c); f.shell('b', 0.36, 0.1, 0.13, -0.95, 0.04, 1.36, WOOD); }
  if (age === 4) { const BUS = [0xe8503a, 0x3a8ad0, 0x3aa878][v]; f.shell('b', 0.62, 0.07, 0.145, -0.94, 0.02, 1.36, BUS); f.shell('tb', 0.61, 0.062, 0.138, -0.94, 0.09, 1.36, 0xffe2a0, true); f.shell('b', 0.62, 0.03, 0.145, -0.94, 0.152, 1.36, 0xf6f2ea); f.shell('b', 0.6, 0.32, 0.3, 0.73, 0, 1.12, 0xf4f4f0); f.plate(0.52, 0.27, 0.004, 0.73, 0.015, 1.271, 0xffe4b0, true); for (let k = 0; k < 4; k++) f.plate(0.04, 0.2, 0.008, 0.53 + k * 0.105, 0.04, 1.273, 0xfff6e4, 'neon'); f.shell('tb', 0.15, 0.13, 0.15, 1.39, 0.19, 0.32, 0xffe8b4, true); for (const x of [-1, 1]) for (const z of [-1, 1]) f.shell('tb', 0.014, 0.74, 0.014, 1.39 + x * 0.075, 0, 0.32 + z * 0.075, 0xc8d0d8); f.shell('b', 0.18, 0.05, 0.18, 1.39, 0.74, 0.32, 0x4a5662); f.wall(0, 0.15, 0.055, 8, 1.04, TOP + 0.24, 0.3, BUS); for (const [x, z, c] of [[-0.14, 1.06, 0x4aa8e0], [-0.12, 1.15, 0x8ad07a], [-0.18, 1.24, 0xe078b0], [0.14, 1.2, 0xf07a5a], [-0.12, 0.12, 0xf0c040], [0.02, 0.12, 0xe078b0], [0.16, 0.12, 0x4aa8e0]]) farMan(f, x, z > 0.9 ? floor(z) : TOP, z, c); }
  if (age === 5) { f.wall(0.105, 0.07, 0.03, 8, 1.38, 0.3, 0.32, 0xf6f8fa); f.wall(0.11, 0.11, 0.012, 8, 1.38, 0.315, 0.32, L1, 'neon'); farMan(f, 1.38, 0.32, 0.32, 0x8ad0c0); f.add(new THREE.OctahedronGeometry(0.1, 1).scale(1.8, 0.75, 0.85), 0.86, 0.12, 1.33, 0xf6f8fa); f.wall(0.17, 0.17, 0.012, 8, 0.86, 0.07, 1.33, L1, 'neon'); for (let k = 0; k < 4; k++) f.plate(k ? 0.58 : 0.86, 0.01, 0.004, 0, ((k + 1) * TOP) / 4 - 0.012, FOOT - (k * STEPS * RUN) / 4 + 0.003, L1, 'neon'); }
  if (age === 1 || age > 3) farTree(f, 0.76, 0, 1, TOP); farTree(f, 1.33, -1.3, 1); for (const [x, z, h] of [[1.38, 1.12, 0.46], [-1.36, -1.28, 0.44]]) f.wall(0, 0.05, h, 5, x, 0, z, 0x5f8a52);
}

export function acropolisModel(p: Parts, age: number, K: ModelKit, v: number) {
  [age1, age1, age2, age3, age4, age5][age](p, K, v % 3);
}
