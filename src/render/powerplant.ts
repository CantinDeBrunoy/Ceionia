import * as THREE from 'three';
import type { Parts, Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, LEAF, H, dk, blob } from './maquette';
import { folk } from './barber';
import { lampPost, tree, specks } from './police';
import { limb } from './fire';
import { ground } from './stable';
import { at, disc, pool, jet } from './well';
import { run, hover } from './refinery';

/**
 * La centrale électrique (3 × 3) façon maquette (lot 14f, 25 déc. 2026), âges 4 et 5, de -1,46 à 1,46, façade vers +z. Les
 * lignes qui en partent sont dessinées par `powerLines.ts`, un peu hors du bâtiment : ici, seulement le pylône du coin avant.
 * - Époque moderne, la bouilloire : une centrale, c'est une bouilloire qui souffle sur une roue. Elle est là, géante, sur son
 *   foyer à charbon. La roue tourne, l'alternateur la suit, le courant s'en va par le pylône. Devant, les ingénieurs prennent
 *   le thé, avec la même, en petit.
 * - Âge futuriste, les piles à combustible : des piles géantes dans leur logement. L'hydrogène arrive de deux grosses
 *   molécules, l'eau pure s'en va dans la mare aux canards. La dernière pile se pose à l'envers, le chef penche la tête.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, STEEL = 0x5d6878, PALE = 0xc4cad2, INK = 0x26262e, COPPER = 0xd07a44, SUN = 0xf2c23a, CONC = 0xd6d2c8;

// ---------- Pièces ----------

const lathe = (f: Lean, pts: [number, number][], seg: number, x: number, y: number, z: number, c: number, glow: Glow = false) => f.add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), x, y, z, c, glow);
/** Isolateur : trois jupes claires, sa borne */
function insulator(f: Lean, x: number, y: number, z: number, h: number, c = 0xe8e0d0) { for (let k = 0; k < 3; k++) f.wall(0.01, 0.022, h / 3, 6, x, y + (k * h) / 3, z, c); f.box(0.014, 0.014, 0.014, x, y + h, z, COPPER); }
/** Fil qui pend entre deux points */
function wire(f: Lean, a: V3, b: V3, sag: number, c = INK, n = 4, r = 0.0045) { let o = a; for (let k = 1; k <= n; k++) { const t = k / n, q: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; f.tube(o, q, r, c, false, 3); o = q; } }
/** Éclair peint ou lumineux, tourné vers +z */
function bolt(f: Lean, x: number, y: number, z: number, s: number, c: number, glow: Glow = false) {
  const P = [[0.15, 1], [-0.35, 0.42], [-0.02, 0.42], [-0.2, 0], [0.35, 0.6], [0.03, 0.6]], q = new THREE.Shape(); P.forEach(([u, v], k) => (k ? q.lineTo(u * s, v * s) : q.moveTo(u * s, v * s))); f.add(new THREE.ShapeGeometry(q), x, y, z, c, glow);
}
/** Tour de refroidissement : l'hyperbole de béton, ses pieds croisés, le noir dedans */
const HYPER = (t: number) => 0.68 + 0.32 * Math.abs(1 - t / 0.74) ** 1.6;
function cooling(f: Lean, x: number, z: number, r: number, h: number, seg: number, band: number, far = false) {
  const g = f.sub(x, z), n = far ? 4 : 8, y0 = 0.1; const P = Array.from({ length: n + 1 }, (_, k) => new THREE.Vector2(HYPER(k / n) * r, y0 + (k / n) * (h - y0))); g.add(new THREE.LatheGeometry(P, seg), 0, 0, 0, CONC); g.add(new THREE.LatheGeometry(P.slice(-3).reverse().map((q) => new THREE.Vector2(q.x - 0.012, q.y)), seg), 0, 0, 0, 0x8e8a82); disc(g, 0, h - 0.16, 0, HYPER(0.86) * r, seg, 0x5a5852);
  g.wall(HYPER(0.95) * r + 0.012, HYPER(0.85) * r + 0.012, (h - y0) * 0.1, seg, 0, y0 + (h - y0) * 0.85, 0, band); g.wall(r * 0.82, r * 0.82, y0, seg, 0, 0, 0, 0x4a5a66); if (far) return;
  for (let k = 0; k < seg; k++) { const a = (k * PI * 2) / seg, b = ((k + 0.5) * PI * 2) / seg, c = ((k - 0.5) * PI * 2) / seg, A: V3 = [Math.sin(a) * r * 1.07, 0, Math.cos(a) * r * 1.07]; for (const q of [b, c]) g.tube(A, [Math.sin(q) * r * 0.99, y0 + 0.01, Math.cos(q) * r * 0.99], 0.012, WHITE, false, 3); }
  for (let k = 0; k < seg; k += 2) { const a = ((k + 0.5) * PI * 2) / seg; for (let i = 0; i < 6; i++) g.tube([Math.sin(a) * (HYPER(i / 7) * r + 0.004), y0 + (i / 7) * (h - y0), Math.cos(a) * (HYPER(i / 7) * r + 0.004)], [Math.sin(a) * (HYPER((i + 1) / 7) * r + 0.004), y0 + ((i + 1) / 7) * (h - y0), Math.cos(a) * (HYPER((i + 1) / 7) * r + 0.004)], 0.006, dk(CONC, 0.86), false, 3); }
}
/** Pylône en treillis, trois bras, six isolateurs ; rend les accroches des fils */
function pylon(f: Lean, x: number, z: number, h: number, ry: number, far = false): V3[] {
  const g = f.sub(x, z, ry), c = 0x9aa2ac, w = 0.085, out: V3[] = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.tube([i * w, 0, j * w], [i * 0.018, h, j * 0.018], 0.009, c, false, far ? 3 : 4);
  if (!far) for (let k = 0; k < 5; k++) { const q = (t: number) => w + (0.018 - w) * t, a = k / 5, b = (k + 1) / 5; for (const s of [-1, 1]) { const u = k % 2 ? -1 : 1; g.tube([-u * q(a), a * h, s * q(a)], [u * q(b), b * h, s * q(b)], 0.005, c, false, 3); g.tube([s * q(a), a * h, -u * q(a)], [s * q(b), b * h, u * q(b)], 0.005, c, false, 3); } }
  for (const [y, L] of [[0.62, 0.17], [0.77, 0.2], [0.92, 0.14]]) { g.box(L * 2, 0.014, 0.02, 0, y * h, 0, c); for (const s of [-1, 1]) { if (!far) { g.tube([s * L, y * h, 0], [0, y * h + 0.07, 0], 0.004, c, false, 3); g.wall(0.012, 0.012, 0.05, 5, s * L, y * h - 0.055, 0, 0xd8e4ea); } out.push([g.X(s * L, 0) - f.x0, y * h - 0.06, g.Z(s * L, 0) - f.z0]); } }
  g.box(0.022, 0.022, 0.022, 0, h, 0, 0xff4a3a, true); return out;
}

// ---------- Époque moderne : la bouilloire ----------

const KX = 0.52, KZ = -0.42, AX = -0.42;
/** Le corps de la bouilloire (rayon, hauteur) */
const POT: [number, number][] = [[0.36, 0.36], [0.46, 0.42], [0.485, 0.56], [0.455, 0.72], [0.35, 0.86], [0.235, 0.93]];
function kettle(f: Lean, K: ModelKit | null, c: number, seg: number) {
  const g = f.sub(KX, KZ), far = !K;
  lathe(g, POT, seg, 0, 0, 0, c); g.wall(0.468, 0.468, 0.028, seg, 0, 0.405, 0, INK); g.wall(0.47, 0.489, 0.05, seg, 0, 0.6, 0, WHITE); if (!far) { g.wall(0.245, 0.25, 0.022, seg, 0, 0.92, 0, PALE); for (let k = 0; k < 9; k++) { const q = g.sub(0, 0, -1.25 + k * 0.34); for (let i = 0; i < 5; i++) q.add(new THREE.CircleGeometry(0.017, 5).translate(Math.cos(i * 1.257) * 0.021, Math.sin(i * 1.257) * 0.021, 0).rotateX(-0.5), 0, 0.735, 0.458, WHITE); q.add(new THREE.CircleGeometry(0.013, 5).rotateX(-0.5), 0, 0.735, 0.463, SUN); } }
  // le bec, coudé, vers la roue ; l'anse, sa poignée noire
  const S: V3[] = [[-0.4, 0.52, 0.16], [-0.55, 0.62, 0.19], [-0.62, 0.8, 0.205], [-0.72, 0.88, 0.21]], R = [0.105, 0.085, 0.06, 0.058]; for (let k = 0; k < 3; k++) { limb(g, S[k], S[k + 1], R[k], R[k + 1], c, far ? 5 : 9); if (!far && k) g.ball(R[k], ...S[k], c, false, 1); } if (!far) limb(g, [-0.71, 0.872, 0.21], [-0.735, 0.892, 0.211], 0.068, 0.068, PALE, 9);
  const n = far ? 6 : 11, hx = (a: number) => Math.cos(a) * 0.36, hy = (a: number) => 0.82 + Math.sin(a) * 0.56; for (let k = 0; k < n; k++) { const a = (k * PI) / n, b = ((k + 1) * PI) / n, m = (a + b) / 2, grip = Math.abs(m - PI / 2) < 0.75; g.tube([hx(a), hy(a), 0], [hx(b), hy(b), 0], grip ? 0.036 : 0.02, grip ? INK : PALE, false, far ? 4 : 6); }
  // le couvercle danse
  const lid = (q: Lean) => { lathe(q, [[0.24, 0.935], [0.2, 0.985], [0.05, 1.03]], far ? 8 : 14, 0, 0, 0, dk(c, 1.06)); q.ball(0.05, 0, 1.065, 0, INK, false, far ? 0 : 1); };
  if (K) { const piv = g.w(0.2, 0.94, 0); lid(g.on(K.sway(piv, [0, 0, 1], 0.05, 2.2), piv)); }
}
/** Le foyer de brique : ses gueules, ses tisons, la grille */
function hearth(f: Lean, brick: number, far = false) {
  const g = f.sub(KX, KZ); g.box(0.98, 0.05, 0.86, 0, 0, 0, dk(brick, 0.7)); g.box(0.92, 0.29, 0.8, 0, 0.05, 0, brick); g.box(0.98, 0.035, 0.86, 0, 0.335, 0, INK); if (!far) specks(g, -0.45, 0.45, 0.07, 0.3, 0.401, 22, brick, 851);
  for (const [ry, z, xs] of [[0, 0.4, [-0.27, 0, 0.27]], [PI / 2, 0.46, [-0.2, 0.2]]] as [number, number, number[]][]) { const q = g.sub(0, 0, ry); for (const x of xs) { if (!far) { q.box(0.18, 0.2, 0.03, x, 0.06, z, IRON); q.plate(0.07, 0.05, 0.02, x, 0.09, z + 0.012, 0xffd070, true); } q.plate(0.13, 0.13, 0.014, x, 0.085, z + 0.01, 0xff7a2a, true); } }
}
/** Transformateur : la cuve, ses ailettes, ses trois isolateurs, l'éclair jaune */
function transfo(f: Lean, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry); g.box(0.26, 0.03, 0.18, 0, 0, 0, CONC); g.box(0.2, 0.17, 0.12, 0, 0.03, 0, c); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) g.shell('b', 0.012, 0.13, 0.03, -0.08 + k * 0.032, 0.045, s * 0.073, dk(c, 0.82)); g.add(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 7).rotateZ(PI / 2), 0.0, 0.25, -0.03, dk(c, 1.1)); for (const u of [-0.065, 0, 0.065]) insulator(g, u, 0.2, 0.03, 0.08, 0xc8604a); g.plate(0.06, 0.06, 0.004, 0, 0.09, 0.09, SUN); bolt(g, 0, 0.095, 0.093, 0.05, INK);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), RED = [0xd8402c, 0x2f72b8, 0xeaa62a][v], BRICK = [0xb0604a, 0xa8674e, 0x9c544a][v], TRIM = [0x3f7a9a, 0xd8703a, 0x4a8a5a][v], GRAVEL = 0xcfc6b2;
  ground(f, 0.0, -0.35, 1.36, 0.6, GRAVEL, 861, 0.002, 26, 4); ground(f, 0.78, 0.92, 0.56, 0.42, GRAVEL, 862, 0.005, 18, 5); ground(f, -0.62, 0.86, 0.66, 0.36, 0xd8d2c4, 863, 0.004, 18, 4);

  // --- La tour de refroidissement ; la cheminée du foyer, rouge et blanche ---
  cooling(f, -0.98, -0.94, 0.42, 1.42, 16, TRIM); K.smoke(...f.w(-0.98, 1.5, -0.94), 0);
  { const x = 1.28, z = -1.2; for (let k = 0; k < 8; k++) f.wall(0.085 - (k + 1) * 0.004, 0.085 - k * 0.004, 0.205, 11, x, k * 0.205, z, k % 2 ? WHITE : 0xd8402c); f.wall(0.06, 0.055, 0.03, 11, x, 1.635, z, INK); for (const y of [0.8, 1.35]) f.cyl(0.115, 0.115, 0.012, 10, x, y, z, STEEL); f.box(0.12, 0.12, 0.36, 1.06, 0.1, -0.98, STEEL); f.box(0.3, 0.12, 0.12, 1.16, 0.1, -1.14, STEEL); K.smoke(...f.w(x, 1.72, z), 2); }

  // la nuit : les balises rouges des deux tours, deux projecteurs au pied de la bouilloire, le cadran de la pression
  for (let k = 0; k < 4; k++) { const a = k * (PI / 2) + 0.6, q = HYPER(1) * 0.42; f.box(0.03, 0.03, 0.03, -0.98 + Math.sin(a) * q, 1.415, -0.94 + Math.cos(a) * q, 0xff4a3a, 'neon'); f.box(0.022, 0.022, 0.022, 1.28 + Math.sin(a) * 0.112, 1.362, -1.2 + Math.cos(a) * 0.112, 0xff4a3a, 'neon'); }
  for (const x of [-0.4, 0.4]) { const g = f.sub(KX + x, KZ + 0.4, x > 0 ? -0.5 : 0.5); g.box(0.05, 0.03, 0.03, 0, 0.37, 0, IRON); g.add(new THREE.BoxGeometry(0.07, 0.05, 0.03).rotateX(-0.7), 0, 0.42, 0, INK); g.add(new THREE.PlaneGeometry(0.055, 0.036).rotateY(PI).rotateX(-0.7), 0, 0.431, -0.013, LIT, true); }
  { const g = f.sub(KX, KZ, 0.62), a = (c: number, q: number, d: number, glow: Glow = false) => g.add(new THREE.CircleGeometry(q, 14).rotateX(-0.12), 0, 0.5, 0.482 + d, c, glow); a(PALE, 0.062, 0); a(0xfff6dc, 0.052, 0.003, true); g.add(new THREE.CircleGeometry(0.046, 6, -0.5, 1.2).rotateX(-0.12), 0, 0.5, 0.487, 0xe0483a, 'neon'); g.add(new THREE.PlaneGeometry(0.007, 0.05).translate(0, 0.02, 0).rotateZ(-1.35).rotateX(-0.12), 0, 0.5, 0.489, INK); }

  // --- Le charbon : le tas, la bande qui le monte au foyer, le chargeur ---
  hearth(f, BRICK); kettle(f, K, RED, 18);
  for (const [x, z, r] of [[1.24, 0.34, 0.15], [1.36, 0.18, 0.09], [1.12, 0.42, 0.1], [1.32, 0.46, 0.08]]) f.add(new THREE.IcosahedronGeometry(r, 0).scale(1.05, 0.75, 1), x, 0, z, 0x2c2a2a, false, 0, 0, x * 9); for (let k = 0; k < 6; k++) f.add(new THREE.IcosahedronGeometry(0.02, 0), 1.02 + H(k, 871) * 0.4, 0.012, 0.5 + H(k, 872) * 0.09, 0x3a3634);
  { const A: V3 = [1.26, 0.2, 0.16], B: V3 = [1.12, 0.46, -0.3]; const mid: V3 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), ry = Math.atan2(B[0] - A[0], B[2] - A[2]), up = Math.atan2(B[1] - A[1], Math.hypot(B[0] - A[0], B[2] - A[2])), put = (g: THREE.BufferGeometry, c: number) => f.add(g.rotateX(-up).rotateY(ry), ...mid, c); put(new THREE.BoxGeometry(0.13, 0.02, L), INK); for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.014, 0.05, L).translate(s * 0.07, 0, 0), SUN); for (let k = 0; k < 6; k++) put(new THREE.IcosahedronGeometry(0.032, 0).translate((k % 2) * 0.03 - 0.015, 0.025, -L / 2 + (k + 0.5) * (L / 6)), 0x2c2a2a); for (const s of [-1, 1]) f.tube([1.17 + s * 0.06, 0, -0.12], [1.17 + s * 0.06, 0.36, -0.12], 0.011, STEEL, false, 4); }
  folk(K, f, 1.02, 0.18, 0.9, 0xf28a3c, { hat: 'helmet', hatColor: SUN, legs: 0x3a4a6a, L: [-0.02, 0.1, 0.05], R: [0.02, 0.13, 0.04], work: { s: 1, amp: 0.4, freq: 0.9, tool: (q) => { q.tube([0.02, 0.15, -0.02], [0.02, 0.07, 0.13], 0.006, C.wood, false, 4); q.box(0.05, 0.012, 0.055, 0.02, 0.056, 0.15, IRON); } } });

  // --- La vapeur souffle sur la roue : le rotor à palettes, sa coque ouverte, l'arbre ---
  const ZT = KZ + 0.21, Y = 0.5;
  { const g = f.sub(0, ZT); g.box(1.02, 0.12, 0.62, -0.72, 0, 0, CONC); g.box(1.04, 0.014, 0.64, -0.72, 0.12, 0, dk(CONC, 1.08));
    g.add(new THREE.CylinderGeometry(0.355, 0.355, 0.2, 14, 1, true, PI, PI).rotateZ(PI / 2), AX, Y, 0, TRIM); g.add(new THREE.CylinderGeometry(0.335, 0.335, 0.2, 14, 1, true, PI, PI).rotateZ(PI / 2).scale(-1, 1, 1), AX, Y, 0, dk(TRIM, 0.7)); for (const s of [-1, 1]) g.box(0.22, 0.022, 0.05, AX, Y - 0.01, s * 0.35, SUN); g.box(0.16, 0.12, 0.3, AX, 0.12, 0, dk(TRIM, 0.8));
    const piv = g.w(AX, Y, 0), q = g.on(K.turn(piv, [1, 0, 0], 0.32), piv); q.add(new THREE.CylinderGeometry(0.1, 0.1, 0.13, 12).rotateZ(PI / 2), AX, Y, 0, PALE); q.add(new THREE.ConeGeometry(0.1, 0.09, 12, 1, true).rotateZ(-PI / 2), AX + 0.11, Y, 0, SUN); q.add(new THREE.TorusGeometry(0.31, 0.014, 4, 18).rotateY(PI / 2), AX, Y, 0, PALE); for (let k = 0; k < 14; k++) q.add(new THREE.BoxGeometry(0.012, 0.21, 0.075).rotateY(0.65).translate(0, 0.2, 0).rotateX((k * PI) / 7), AX, Y, 0, k % 2 ? 0xe4e8ec : 0xb8c0ca);
    // les bouffées, du bec à la roue
    for (const [x, y, r] of [[-0.255, 0.86, 0.055], [-0.31, 0.8, 0.07], [-0.345, 0.72, 0.06]]) g.add(new THREE.IcosahedronGeometry(r, 1), x, y, 0.0, 0xffffff); K.smoke(...g.w(-0.3, 0.92, 0), 0);
    // l'alternateur : les bobines de cuivre dans leur berceau, l'arbre
    g.add(new THREE.CylinderGeometry(0.035, 0.035, 0.76, 8, 1, true).rotateZ(PI / 2), -0.82, Y, 0, PALE); for (const x of [-0.64, -1.17]) { g.box(0.05, Y - 0.12, 0.2, x, 0.12, 0, TRIM); g.add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 9).rotateZ(PI / 2), x, Y, 0, dk(TRIM, 0.8)); } for (let k = 0; k < 5; k++) { g.add(new THREE.CylinderGeometry(0.18, 0.18, 0.055, 14).rotateZ(PI / 2), -0.76 - k * 0.072, Y, 0, k % 2 ? COPPER : 0xe89a5a); } for (const x of [-0.72, -1.09]) g.add(new THREE.CylinderGeometry(0.205, 0.205, 0.022, 14).rotateZ(PI / 2), x, Y, 0, STEEL); g.box(0.34, 0.2, 0.26, -0.905, 0.12, 0, STEEL); for (const u of [-0.98, -0.905, -0.83]) insulator(g, u, Y + 0.18, 0, 0.08);
    // la halle : quatre arceaux, le mur de verre derrière
    for (let k = 0; k < 4; k++) { const x = -1.2 + k * 0.2; for (const s of [-1, 1]) g.box(0.02, 0.72, 0.02, x, 0.13, s * 0.285, WHITE); g.box(0.022, 0.03, 0.6, x, 0.85, 0, WHITE); } for (const s of [-1, 1]) g.box(0.64, 0.03, 0.022, -0.9, 0.85, s * 0.285, SUN); for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const x = -1.1 + k * 0.2; g.box(0.17, 0.32, 0.008, x, 0.16 + j * 0.34, -0.285, LIT, true); } g.box(0.1, 0.05, 0.62, -0.86, 0.88, 0, SUN); }
  // deux gardiens se bouchent les oreilles : elle siffle
  { const E = (x: number, z: number, ry: number, c: number, h: number) => folk(K, f, x, z, ry, c, { hat: 'helmet', hatColor: h, legs: 0x3a4a6a, L: [-0.026, 0.165, 0.0], R: [0.026, 0.165, 0.0] }); E(-0.14, 0.3, 2.9, 0xf28a3c, SUN); E(-0.34, 0.26, 2.5, 0x5a7ab8, WHITE); }

  // --- Le courant : les transformateurs dans leur enclos, le portique, le pylône du coin ---
  { const Q = f.sub(0.72, 0.9); transfo(Q, -0.16, -0.1, 0, [0x7a8f86, 0x8a8f98, 0x7a8a9a][v]); transfo(Q, 0.18, -0.1, 0, [0x7a8f86, 0x8a8f98, 0x7a8a9a][v]); for (const x of [-0.32, 0.34]) Q.box(0.022, 0.46, 0.022, x, 0, 0.1, PALE); Q.box(0.7, 0.022, 0.03, 0.01, 0.46, 0.1, PALE); for (const u of [-0.225, -0.16, -0.095, 0.115, 0.18, 0.245]) { Q.wall(0.012, 0.012, 0.05, 5, u, 0.41, 0.1, 0xd8e4ea); Q.tube([u, 0.29, -0.07], [u, 0.42, 0.1], 0.0045, INK, false, 3); }
    for (let k = 0; k < 7; k++) { const x = -0.42 + k * 0.13; Q.box(0.01, 0.13, 0.01, x, 0, 0.24, PALE); if (k < 6) for (const y of [0.05, 0.11]) Q.box(0.13, 0.005, 0.005, x + 0.065, y, 0.24, PALE); } for (let k = 0; k < 4; k++) { const z = -0.24 + k * 0.16; Q.box(0.01, 0.13, 0.01, -0.42, 0, z, PALE); if (k < 3) for (const y of [0.05, 0.11]) Q.box(0.005, 0.005, 0.16, -0.42, y, z + 0.08, PALE); } Q.plate(0.09, 0.08, 0.008, -0.2, 0.05, 0.245, SUN); bolt(Q, -0.2, 0.056, 0.2505, 0.068, INK);
    for (let k = 0; k < 3; k++) wire(f, [-0.98 + k * 0.075, 0.78, ZT], [0.4 + k * 0.05, 0.47, 1.0], 0.1, INK, 6); const hooks = pylon(f, 1.28, 1.28, 1.2, PI / 4); hooks.forEach((h, k) => { if (k % 2 === 0) wire(f, [0.83 + k * 0.05, 0.47, 1.0], h, 0.05, INK, 3); else wire(f, [0.95 + k * 0.02, 0.47, 1.0], h, 0.04, INK, 3); }); }

  // --- La salle de contrôle, et devant, l'heure du thé, avec la même bouilloire en petit ---
  { const g = f.sub(-1.06, 0.62); g.box(0.62, 0.27, 0.34, 0, 0, 0, WHITE); g.plate(0.42, 0.1, 0.01, -0.07, 0.12, 0.171, LIT, true); g.sub(0, 0, PI / 2).plate(0.26, 0.1, 0.01, 0, 0.12, 0.311, LIT, true); for (let k = 0; k < 5; k++) g.plate(0.008, 0.1, 0.014, -0.28 + k * 0.105, 0.12, 0.171, STEEL); g.plate(0.08, 0.17, 0.012, 0.23, 0, 0.171, TRIM); g.box(0.68, 0.035, 0.4, 0, 0.27, 0, TRIM); g.box(0.14, 0.05, 0.12, -0.18, 0.305, -0.06, PALE); g.box(0.2, 0.17, 0.022, 0.12, 0.33, 0.08, SUN); bolt(g, 0.12, 0.345, 0.0935, 0.14, INK); }
  { const g = f.sub(-0.62, 1.12, 0.12); g.box(0.44, 0.018, 0.16, 0, 0.1, 0, C.wood); for (const s of [-1, 1]) { g.box(0.018, 0.1, 0.15, s * 0.17, 0, 0, C.darkwood); g.box(0.44, 0.014, 0.06, 0, 0.055, s * 0.14, C.wood); g.box(0.02, 0.055, 0.05, s * 0.17, 0, 0.14, C.darkwood); g.box(0.02, 0.055, 0.05, s * 0.17, 0, -0.14, C.darkwood); }
    const k = at(g, 0.0, 0.118, 0, 0.3); k.cup(0.022, 0.03, 0.036, 9, 0, 0, 0, RED); k.cup(0.008, 0.02, 0.01, 8, 0, 0.036, 0, dk(RED, 1.1)); k.ball(0.007, 0, 0.05, 0, INK); k.tube([-0.025, 0.014, 0], [-0.046, 0.036, 0], 0.006, RED, false, 4); k.add(new THREE.TorusGeometry(0.024, 0.004, 3, 7, PI), 0, 0.036, 0, INK); for (const [x, z] of [[-0.13, 0.04], [0.12, -0.04], [0.14, 0.045], [-0.1, -0.045]]) g.cup(0.013, 0.01, 0.018, 6, x, 0.118, z, WHITE); g.box(0.05, 0.02, 0.035, 0.065, 0.118, 0.03, 0xe0b070);
    for (const [x, s, c, h] of [[-0.12, -1, WHITE, 0x4a2a1a], [0.1, -1, 0x5a7ab8, 0xc8783a], [-0.06, 1, 0xf28a3c, 0x2a2020]] as [number, number, number, number][]) folk(K, g, x, s * 0.14, s < 0 ? 0 : PI, c, { sit: true, y: 0.069, legs: 0x3a4a6a, hair: h, R: [0.02, 0.15, 0.055], L: [-0.03, 0.13, 0.06] }); }
  for (const [x, z] of [[0.16, 0.66], [-1.34, 1.02], [-0.2, 1.3]]) lampPost(f, x, z, 0.4, 0x4a4e56, 0xfff2cc); tree(f, -1.34, 1.32, 1.05); tree(f, -0.32, -1.3, 1.0); tree(f, 0.02, -1.26, 0.8, 0x8ab85a); for (let k = 0; k < 4; k++) f.ball(0.075, -1.32 + k * 0.15, 0.04, 0.9, dk(LEAF, 0.95 + H(k, 881) * 0.2), false, 1.1, 0.85, 1);
}

// ---------- Âge futuriste : les piles à combustible ----------

/** Pile debout, le pôle + en haut (ou en bas, `flip`), au pied en (0, 0, 0) du repère : `lv` barres de charge sur 5 */
function cell(g: Lean, y0: number, r: number, h: number, c: number, lv: number, N: number, seg: number, flip = false, far = false) {
  const Y = (t: number) => y0 + (flip ? 1 - t : t) * h, part = (t0: number, t1: number, rr: number, col: number, glow: Glow = false) => g.wall(rr, rr, (t1 - t0) * h, seg, 0, Math.min(Y(t0), Y(t1)), 0, col, glow);
  part(0, 0.05, r * 0.97, 0xc4ccd6); part(0.05, 0.68, r, 0xf0f2f6); part(0.68, 0.94, r, c); part(0.94, 0.98, r * 0.97, 0xc4ccd6); if (flip) { disc(g, 0, Y(0), 0, r * 0.97, seg, 0xc4ccd6); g.add(new THREE.CircleGeometry(r * 0.97, seg).rotateX(PI / 2), 0, Y(0.98), 0, 0xaab4c0); } else disc(g, 0, Y(0.98), 0, r * 0.97, seg, 0xc4ccd6); part(0.98, 1.06, r * 0.36, SUN); if (!flip) disc(g, 0, Y(1.06), 0, r * 0.36, 8, SUN); else g.add(new THREE.CircleGeometry(r * 0.36, 8).rotateX(PI / 2), 0, Y(1.06), 0, SUN);
  if (!far) { part(0.03, 0.055, r + 0.008, N, 'neon'); part(0.665, 0.69, r + 0.008, N, 'neon'); }
  // le signe + sur le chapeau, les barres de charge sur le ventre, devant et à droite
  for (const a of far ? [0.35] : [0.05, 1.6, 3.4]) { const q = g.sub(0, 0, a), s = r * 0.34, m = Y(0.81); q.plate(s * 2, s * 0.62, 0.012, 0, m - s * 0.31, r - 0.002, WHITE, 'neon'); q.plate(s * 0.62, s * 2, 0.013, 0, m - s, r - 0.002, WHITE, 'neon'); q.plate(r * 0.92, 0.54 * h, 0.01, 0, Math.min(Y(0.1), Y(0.64)), r - 0.006, 0x323a46); for (let k = 0; k < 5; k++) q.plate(r * 0.74, 0.075 * h, 0.016, 0, Math.min(Y(0.125 + k * 0.1), Y(0.2 + k * 0.1)), r - 0.004, k < lv ? N : 0x4a5462, k < lv ? 'neon' : false); }
}
/** La tour tressée : des lattes droites croisées qui font une taille, la colonne de lumière dedans */
function woven(f: Lean, x: number, z: number, r: number, h: number, n: number, N: number, seg: number) {
  const g = f.sub(x, z), tw = 1.75; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const a = (k * PI * 2) / n, b = a + s * tw; g.tube([Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(b) * r * 0.86, h, Math.cos(b) * r * 0.86], 0.013, 0xf0f2f6, false, seg); }
  for (const [y, q] of [[0.02, r], [h - 0.02, r * 0.87]]) g.wall(q, q, 0.03, 16, 0, y, 0, 0xc4ccd6); g.wall(r * 0.3, r * 0.42, h * 0.98, 10, 0, 0, 0, N, 'neon'); disc(g, 0, h * 0.98, 0, r * 0.3, 10, WHITE, 0, 'neon'); g.wall(r * 0.66, r * 0.66, 0.02, 16, 0, h * 0.5, 0, N, 'neon');
}
/** Molécule d'hydrogène : deux boules soudées sur leurs pieds, et son nom */
function h2(f: Lean, x: number, z: number, ry: number, r: number, c: number, N: number) {
  const g = f.sub(x, z, ry), y = r + 0.12; for (const s of [-1, 1]) { g.ball(r, s * r * 0.72, y, 0, 0xf0f2f6, false, 1, 1, 1, 1); for (const d of [-1, 1]) g.tube([s * r * 0.95, 0, d * r * 0.6], [s * r * 0.8, y - r * 0.5, d * r * 0.4], 0.013, STEEL, false, 4); } g.add(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.03, 14, 1, true).rotateZ(PI / 2), 0, y, 0, N, 'neon'); g.add(new THREE.CylinderGeometry(r * 0.99, r * 0.99, 0.05, 12, 1, true).rotateZ(PI / 2), r * 0.86, y, 0, c); g.add(new THREE.CylinderGeometry(r * 0.99, r * 0.99, 0.05, 12, 1, true).rotateZ(PI / 2), -r * 0.86, y, 0, c); g.cup(0.03, 0.03, 0.05, 7, 0, y + r * 0.62, 0, STEEL);
}
const PX = [-0.32, 0.26, 0.84], PZ = -0.52, PR = 0.235, PY = 0.16;
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ACC = [0xf08a2a, 0x3a8ae0, 0xd84a8a][v], N = [0x6af08a, 0x5ae0ff, 0xffd85a][v], BLUE = 0x5ad8ff, HULL = 0xf0f2f6, METAL = 0xc4ccd6, DARK = 0x323a46, PAVE = 0xd4dae2, TILE = 0x8adcf0;
  ground(f, 0.18, -0.3, 1.2, 0.72, PAVE, 921, 0.003, 28, 5); ground(f, 0.0, 0.86, 1.0, 0.48, PAVE, 922, 0.006, 24, 4);

  // --- Le logement des piles : le bac noir, les ressorts, les trois places marquées + ---
  { const g = f.sub(0.26, PZ); g.box(1.82, 0.1, 0.66, 0, 0, 0, DARK); g.box(1.86, 0.03, 0.7, 0, 0, 0, METAL); g.box(1.825, 0.012, 0.665, 0, 0.06, 0, N, 'neon'); g.box(1.82, 0.42, 0.05, 0, 0.1, -0.31, DARK); for (const s of [-1, 1]) g.box(0.05, 0.26, 0.62, s * 0.885, 0.1, 0, DARK); PX.forEach((x) => { const u = x - 0.26; disc(g, u, 0.103, 0, PR + 0.03, 16, METAL); for (let k = 0; k < 2; k++) g.add(new THREE.TorusGeometry(PR * 0.55, 0.012, 3, 12).rotateX(PI / 2 + 0.1), u, 0.118 + k * 0.024, 0, SUN); }); for (const u of [-0.29, 0.29]) g.box(0.03, 0.2, 0.5, u, 0.1, 0, DARK); }
  // derrière : le grand éclair, les grilles, l'échelle du technicien
  { const g = f.sub(0.26, PZ - 0.337, PI); bolt(g, 0, 0.13, 0.001, 0.34, N, 'neon'); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) g.box(0.44, 0.018, 0.012, s * 0.52, 0.18 + k * 0.06, 0, k % 2 ? 0x5a6470 : METAL); for (const s of [-1, 1]) g.tube([-0.86 + s * 0.04, 0, 0.09], [-0.86 + s * 0.04, 0.56, 0], 0.008, SUN, false, 4); for (let k = 0; k < 7; k++) g.box(0.08, 0.008, 0.008, -0.86, 0.05 + k * 0.07, 0.082 - k * 0.0113, SUN); }
  cell(f.sub(PX[0], PZ), PY, PR, 1.12, ACC, 5, N, 16); cell(f.sub(PX[1], PZ), PY, PR, 1.12, ACC, 4, N, 16);
  // la troisième descend, la tête en bas : deux drones la portent, le + est par terre
  { const x = PX[2], y = 0.36, piv = f.w(x, y + 1.5, PZ), q = f.on(K.sway(piv, [1, 0, 0], 0.045, 0.45), piv), g = q.sub(x, PZ); cell(g, y, PR * 0.96, 1.02, ACC, 1, 0xff5a4a, 14, true); g.box(0.62, 0.05, 0.12, 0, y + 1.04, 0, DARK); g.box(0.2, 0.09, 0.2, 0, y + 1.03, 0, HULL); for (const s of [-1, 1]) { g.tube([s * 0.2, y + 1.05, 0], [s * PR, y + 0.72, 0], 0.016, METAL, false, 4); g.cyl(0.13, 0.13, 0.03, 12, s * 0.36, y + 1.07, 0, HULL); g.wall(0.133, 0.133, 0.012, 12, s * 0.36, y + 1.08, 0, BLUE, 'neon'); disc(g, s * 0.36, y + 1.102, 0, 0.1, 10, DARK); } }
  // la grande flèche au mur et le chef qui penche la tête, l'autre retourne son plan
  { const g = f.sub(PX[2], -0.06, PI - 0.05); folk(K, g, -0.02, 0, 0, WHITE, { legs: DARK, hat: 'helmet', hatColor: SUN, L: [-0.045, 0.09, 0.02], R: [0.026, 0.16, 0.035] }); const b = folk(K, g, 0.17, -0.02, -0.25, 0xf28a3c, { legs: DARK, hat: 'helmet', hatColor: WHITE, L: [-0.05, 0.15, 0.06], R: [0.05, 0.15, 0.06] }); b.box(0.13, 0.09, 0.006, 0, 0.13, 0.07, 0x9fd0f0); b.box(0.02, 0.05, 0.008, -0.01, 0.15, 0.07, WHITE); }

  // --- L'hydrogène : deux molécules, leurs tuyaux de lumière jusqu'au bac ---
  h2(f, -1.12, 0.06, 0.45, 0.2, ACC, BLUE); h2(f, -1.06, 0.62, -0.25, 0.17, ACC, BLUE); run(f, [[-0.96, 0.05, 0.02], [-0.8, 0.05, -0.1], [-0.8, 0.05, -0.4], [-0.62, 0.05, -0.46]], 0.024, BLUE, 5, 'neon'); run(f, [[-0.92, 0.05, 0.56], [-0.7, 0.05, 0.4], [-0.72, 0.05, -0.3], [-0.62, 0.05, -0.36]], 0.018, BLUE, 5, 'neon');
  // --- La tour tressée : la vapeur d'eau pure ---
  woven(f, -1.0, -0.92, 0.4, 1.62, 12, [0xbdf6ff, 0xffe6b0, 0xffd0ee][v], 4); K.smoke(...f.w(-1.0, 1.7, -0.92), 0); K.smoke(...f.w(-0.9, 1.62, -0.98), 0); run(f, [[-0.66, 0.08, -0.72], [-0.75, 0.08, -0.78]], 0.035, METAL, 6);

  // --- L'eau, et rien d'autre : le bec verse dans la mare aux canards, on la boit ---
  { const g = f.sub(0.28, 0.72), R = 0.4; g.wall(R + 0.04, R + 0.06, 0.05, 20, 0, 0, 0, HULL); disc(g, 0, 0.05, 0, R + 0.04, 20, HULL, R - 0.01); g.wall(R + 0.062, R + 0.062, 0.012, 20, 0, 0.016, 0, BLUE, 'neon'); pool(g, 0, 0.036, 0, R - 0.01, 18, TILE); run(g, [[-0.02, 0.1, -0.92], [-0.02, 0.3, -0.62], [-0.02, 0.32, -0.42], [-0.02, 0.28, -0.32]], 0.034, METAL, 7); jet(g, [-0.02, 0.27, -0.31], [-0.02, 0.04, -0.16], 0.02, 0.034, 0.09);
    for (const [x, z, a, c] of [[0.16, 0.06, 0.6, 0xf8d23a], [0.02, 0.18, 1.2, 0xf8d23a], [-0.12, 0.24, 1.5, 0xf8d23a], [0.24, -0.12, -1.2, WHITE]]) { const d = f.sub(0.28 + x, 0.72 + z, a), k = c === WHITE ? 1.35 : 0.85; d.add(new THREE.SphereGeometry(1, 7, 4, 0, PI * 2, 0, PI / 2).scale(0.026 * k, 0.026 * k, 0.04 * k), 0, 0.038, 0, c); d.ball(0.016 * k, 0, 0.038 + 0.042 * k, 0.026 * k, c); d.box(0.013 * k, 0.007 * k, 0.018 * k, 0, 0.038 + 0.036 * k, 0.046 * k, 0xf28a2a); }
    { const h = folk(K, g, -0.47, 0.12, 1.3, 0x5a8af0, { legs: DARK, long: true, hair: 0xc8602a, R: [0.012, 0.19, 0.045], L: [-0.045, 0.08, 0.01] }); h.wall(0.012, 0.009, 0.026, 6, 0.012, 0.19, 0.05, 0xd8f4fc); } { const h = folk(K, g, -0.34, -0.36, 0.7, 0x3ac0a0, { legs: 0x3a4a6a, L: [-0.02, 0.09, 0.07], R: [0.02, 0.09, 0.07] }); h.wall(0.018, 0.012, 0.03, 6, 0, 0.08, 0.085, 0xd8f4fc); } folk(K, at(f, 0.62, 0, 1.12, -2.5, 0.72), 0, 0, 0, ACC, { legs: 0x3a5a9a, R: [0.03, 0.12, 0.07] }); folk(K, f, 0.76, 1.08, -2.4, 0xe8c83a, { skirt: 0x7a4a9a, long: true, hair: 0x2a2020 }); }

  // --- La borne où l'on recharge les petites piles, une voiture branchée, un robot aux piles ---
  { const g = f.sub(-0.5, 1.02, 0.1); g.box(0.36, 0.07, 0.16, 0, 0, 0, HULL); g.box(0.365, 0.012, 0.165, 0, 0.045, 0, N, 'neon'); for (let k = 0; k < 4; k++) { const x = -0.125 + k * 0.083; g.cup(0.026, 0.026, 0.1, 8, x, 0.07, 0, k % 2 ? HULL : ACC); g.wall(0.0275, 0.0275, 0.02 + k * 0.016, 8, x, 0.08, 0, N, 'neon'); g.cup(0.01, 0.01, 0.014, 6, x, 0.17, 0, SUN); } const q = at(g, 0.3, 0, 0.08, -0.7); q.box(0.09, 0.1, 0.07, 0, 0.03, 0, HULL); q.box(0.07, 0.06, 0.06, 0, 0.14, 0, METAL); q.plate(0.05, 0.02, 0.006, 0, 0.162, 0.031, BLUE, 'neon'); for (const s of [-1, 1]) { q.cup(0.02, 0.022, 0.03, 7, s * 0.03, 0, 0, DARK); q.tube([s * 0.05, 0.11, 0], [s * 0.055, 0.12, 0.08], 0.01, METAL, false, 4); } q.add(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 8).rotateZ(PI / 2), 0, 0.12, 0.09, ACC); }
  hover(f, -0.98, 0.16, 1.2, 1.9, 1.2, [0x3a8ae0, 0xe8483a, 0x3ab07a][v], BLUE, 0xf2c23a); run(f, [[-0.68, 0.06, 1.05], [-0.76, 0.03, 1.12], [-0.84, 0.18, 1.16]], 0.009, INK, 4);

  // --- Le courant s'en va par le pylône du coin, blanc, trois anneaux de lumière ---
  { const g = f.sub(1.28, 1.28); g.cup(0.09, 0.11, 0.05, 10, 0, 0, 0, HULL); g.wall(0.02, 0.05, 1.2, 8, 0, 0.05, 0, HULL); for (const [y, r] of [[0.72, 0.15], [0.9, 0.12], [1.08, 0.09]]) { g.add(new THREE.TorusGeometry(r, 0.012, 4, 14).rotateX(PI / 2), 0, y, 0, N, 'neon'); g.box(r * 2, 0.012, 0.014, 0, y - 0.006, 0, METAL); g.box(0.014, 0.012, r * 2, 0, y - 0.006, 0, METAL); } g.ball(0.03, 0, 1.27, 0, N, 'neon', 1); run(f, [[1.12, 0.06, -0.2], [1.3, 0.06, 0.0], [1.3, 0.06, 1.2]], 0.022, N, 5, 'neon'); }
  // les pinces à câbles, énormes, sur les pôles + : le courant part de là
  for (const k of [0, 1]) { const x = PX[k], y = PY + 1.12 * 1.06; f.tube([x, y - 0.03, PZ + 0.03], [x + 0.03, y + 0.16, PZ + 0.1], 0.016, 0xe0483a, false, 5); for (const q of [-1, 1]) { const g = f.sub(x, PZ, PI / 2 + 0.35); g.box(0.05, 0.075, 0.026, 0, y - 0.05, q * (PR * 0.36 + 0.014), METAL); g.add(new THREE.BoxGeometry(0.056, 0.14, 0.03).rotateX(-q * 0.55), 0, y + 0.075, q * 0.055, 0xe0483a); } wire(f, [x + 0.03, y + 0.15, PZ + 0.09], [1.28, 1.26, 1.28], 0.16, 0xe0483a, 7, 0.011); }
  // le panneau : la pile, le + en haut ; personne ne l'a lu
  { const g = f.sub(1.1, 0.06, -0.35); g.cup(0.1, 0.11, 0.03, 12, 0, 0, 0, HULL); g.cyl(0.014, 0.018, 0.12, 6, 0, 0.03, 0, METAL); g.box(0.24, 0.3, 0.022, 0, 0.13, 0, DARK); const ln = (w: number, h: number, x: number, y: number, c = N) => g.plate(w, h, 0.006, x, y, 0.012, c, 'neon'); ln(0.09, 0.012, -0.04, 0.155); ln(0.09, 0.012, -0.04, 0.35); ln(0.012, 0.207, -0.085, 0.155); ln(0.012, 0.207, 0.005, 0.155); ln(0.035, 0.022, -0.04, 0.364, 0xffd85a); ln(0.04, 0.012, -0.04, 0.312, WHITE); ln(0.012, 0.04, -0.04, 0.298, WHITE); ln(0.04, 0.012, -0.04, 0.185, WHITE); ln(0.014, 0.13, 0.065, 0.16, 0xffd85a); g.add(new THREE.CircleGeometry(0.036, 3, PI / 2), 0.065, 0.3, 0.018, 0xffd85a, 'neon'); }
  // les enfants les pieds dans l'eau
  { const g = f.sub(0.28, 0.72); for (const [a, c, l] of [[0.35, 0xff7ac0, 1], [-0.1, 0xf2c23a, 0]]) folk(K, at(g, Math.sin(a) * 0.42, 0.05, Math.cos(a) * 0.42, a + PI, 0.72), 0, 0, 0, c, { sit: true, legs: 0xf0c8a0, long: !!l, hair: l ? 0x5a3a22 : 0x2a2020, L: [-0.05, 0.14, 0.04], R: [0.045, 0.1, 0.02] }); }
  tree(f, -1.34, -0.34, 0.95); tree(f, 1.34, -1.24, 1.05, 0x8ab85a); tree(f, 0.96, -1.28, 0.85); tree(f, -0.2, -1.3, 0.95, 0x8ab85a); tree(f, -1.34, 1.0, 1.0); for (const [x, z] of [[-0.24, 0.42], [1.06, 0.86], [-0.2, 1.34]]) { f.wall(0.016, 0.02, 0.15, 6, x, 0, z, HULL); f.wall(0.021, 0.021, 0.03, 6, x, 0.12, z, BLUE, 'neon'); }
}

// ---------- De loin ----------

function far(q: Parts, age: number, v: number) {
  const f = new Lean(q);
  if (age === 4) {
    const RED = [0xd8402c, 0x2f72b8, 0xeaa62a][v], BRICK = [0xb0604a, 0xa8674e, 0x9c544a][v], TRIM = [0x3f7a9a, 0xd8703a, 0x4a8a5a][v]; ground(f, 0.0, -0.35, 1.36, 0.6, 0xcfc6b2, 861, 0.003, 12, 4); ground(f, 0.78, 0.92, 0.56, 0.42, 0xcfc6b2, 862, 0.008, 9, 5); ground(f, -0.62, 0.86, 0.66, 0.36, 0xd8d2c4, 863, 0.006, 9, 4);
    cooling(f, -0.98, -0.94, 0.42, 1.42, 10, TRIM, true); for (let k = 0; k < 4; k++) { const a = k * (PI / 2) + 0.6; f.box(0.035, 0.035, 0.035, -0.98 + Math.sin(a) * 0.29, 1.415, -0.94 + Math.cos(a) * 0.29, 0xff4a3a, 'neon'); } for (let k = 0; k < 6; k++) f.wall(0.085 - (k + 1) * 0.005, 0.085 - k * 0.005, 0.273, 6, 1.28, k * 0.273, -1.2, k % 2 ? WHITE : 0xd8402c); hearth(f, BRICK, true); kettle(f, null, RED, 11); f.box(0.22, 0.16, 0.24, 1.24, 0, 0.32, 0x2c2a2a); f.tube([1.26, 0.2, 0.16], [1.12, 0.46, -0.3], 0.06, INK, false, 4);
    { const g = f.sub(0, KZ + 0.21); g.box(1.02, 0.13, 0.62, -0.72, 0, 0, CONC); g.box(0.2, 0.3, 0.7, AX, 0.14, 0, TRIM); g.add(new THREE.CylinderGeometry(0.182, 0.182, 0.34, 9).rotateZ(PI / 2), -0.905, 0.5, 0, COPPER); g.box(0.36, 0.2, 0.26, -0.905, 0.12, 0, STEEL); for (const x of [-1.2, -0.6]) for (const s of [-1, 1]) g.box(0.025, 0.72, 0.025, x, 0.13, s * 0.285, WHITE); for (const s of [-1, 1]) g.box(0.64, 0.03, 0.025, -0.9, 0.85, s * 0.285, SUN); g.box(0.6, 0.66, 0.012, -0.9, 0.16, -0.285, LIT, true); }
    for (const x of [0.56, 0.9]) { f.box(0.2, 0.2, 0.18, x, 0, 0.8, 0x7a8f86); f.box(0.16, 0.08, 0.03, x, 0.2, 0.83, 0xc8604a); } f.box(0.7, 0.025, 0.03, 0.73, 0.46, 1.0, PALE); for (const x of [0.4, 1.06]) f.box(0.025, 0.46, 0.025, x, 0, 1.0, PALE); pylon(f, 1.28, 1.28, 1.2, PI / 4, true); f.box(0.62, 0.27, 0.34, -1.06, 0, 0.62, WHITE); f.box(0.68, 0.035, 0.4, -1.06, 0.27, 0.62, TRIM); f.plate(0.42, 0.1, 0.01, -1.13, 0.12, 0.792, LIT, true); f.box(0.2, 0.17, 0.022, -0.94, 0.33, 0.7, SUN); f.box(0.44, 0.11, 0.34, -0.62, 0, 1.12, C.wood);
    for (const [x, z, c] of [[-0.14, 0.3, 0xf28a3c], [-0.34, 0.26, 0x5a7ab8], [1.02, 0.18, 0xf28a3c]]) blob(f, x, z, 0, c); for (const [x, z, c] of [[-0.75, 0.99, WHITE], [-0.52, 1.0, 0x5a7ab8], [-0.68, 1.26, 0xf28a3c]]) blob(f, x, z, 0.05, c); f.ball(0.13, -1.34, 0.27, 1.32, LEAF); f.ball(0.12, -0.32, 0.25, -1.3, LEAF); f.ball(0.1, 0.02, 0.2, -1.26, 0x8ab85a);
  } else {
    const ACC = [0xf08a2a, 0x3a8ae0, 0xd84a8a][v], N = [0x6af08a, 0x5ae0ff, 0xffd85a][v], BLUE = 0x5ad8ff, HULL = 0xf0f2f6, DARK = 0x323a46, PAVE = 0xd4dae2; ground(f, 0.18, -0.3, 1.2, 0.72, PAVE, 921, 0.004, 12, 5); ground(f, 0.0, 0.86, 1.0, 0.48, PAVE, 922, 0.009, 12, 4);
    f.box(1.84, 0.1, 0.68, 0.26, 0, PZ, DARK); f.box(1.845, 0.016, 0.685, 0.26, 0.055, PZ, N, 'neon'); f.box(1.82, 0.42, 0.05, 0.26, 0.1, PZ - 0.31, DARK); for (const s of [-1, 1]) f.box(0.05, 0.26, 0.62, 0.26 + s * 0.885, 0.1, PZ, DARK); cell(f.sub(PX[0], PZ), PY, PR, 1.12, ACC, 5, N, 9, false, true); cell(f.sub(PX[1], PZ), PY, PR, 1.12, ACC, 4, N, 9, false, true);
    bolt(f.sub(0.26, PZ - 0.337, PI), 0, 0.13, 0.002, 0.34, N, 'neon'); woven(f, -1.0, -0.92, 0.4, 1.62, 8, [0xbdf6ff, 0xffe6b0, 0xffd0ee][v], 3); for (const [x, z, ry, r] of [[-1.12, 0.06, 0.45, 0.2], [-1.06, 0.62, -0.25, 0.17]]) { const g = f.sub(x, z, ry); for (const s of [-1, 1]) g.ball(r, s * r * 0.72, r + 0.12, 0, HULL, false, 1); g.box(r * 1.2, 0.14, r, 0, 0, 0, STEEL); }
    f.wall(0.44, 0.46, 0.05, 12, 0.28, 0, 0.72, HULL); disc(f, 0.28, 0.05, 0.72, 0.44, 12, 0x6ac8e0); f.tube([0.26, 0.1, -0.2], [0.26, 0.32, 0.12], 0.036, 0xc4ccd6, false, 4); f.tube([0.26, 0.32, 0.12], [0.26, 0.28, 0.42], 0.036, 0xc4ccd6, false, 4); f.wall(0.02, 0.05, 1.22, 5, 1.28, 0, 1.28, HULL); for (const [y, r] of [[0.72, 0.15], [0.9, 0.12], [1.08, 0.09]]) f.wall(r, r, 0.022, 8, 1.28, y, 1.28, N, 'neon'); f.box(0.022, 0.03, 1.2, 1.3, 0.04, 0.6, N, 'neon');
    for (const k of [0, 1]) wire(f, [PX[k], PY + 1.18, PZ + 0.04], [1.28, 1.26, 1.28], 0.16, 0xe0483a, 3, 0.014); f.box(0.36, 0.17, 0.12, -0.5, 0, 1.02, ACC); hover(f, -0.98, 0.16, 1.2, 1.9, 1.2, [0x3a8ae0, 0xe8483a, 0x3ab07a][v], BLUE, undefined, false); { const g = f.sub(1.1, 0.06, -0.35); g.box(0.24, 0.3, 0.022, 0, 0.13, 0, DARK); g.plate(0.09, 0.2, 0.008, -0.04, 0.16, 0.012, N, 'neon'); g.plate(0.03, 0.17, 0.008, 0.065, 0.16, 0.012, 0xffd85a, 'neon'); } for (const [x, z, c] of [[0.86, -0.06, WHITE], [0.68, -0.05, 0xf28a3c], [-0.19, 0.84, 0x5a8af0], [-0.06, 0.36, 0x3ac0a0], [0.76, 1.08, 0xe8c83a]]) blob(f, x, z, 0, c); for (const [x, z, r] of [[-1.34, -0.34, 0.12], [1.34, -1.24, 0.12], [0.96, -1.28, 0.1], [-0.2, -1.3, 0.12], [-1.34, 1.0, 0.12]]) f.ball(r, x, 0.25, z, LEAF);
  }
}

export function powerplantModel(p: Parts, age: number, K: ModelKit, v: number) {
  const w = ((v % 3) + 3) % 3, a = age >= 5 ? 5 : 4; if (a === 4) age4(p, K, w); else age5(p, K, w); if (K.far) far(K.far(), a, w);
}
