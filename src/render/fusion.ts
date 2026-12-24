import * as THREE from 'three';
import { Parts } from './parts';
import { type Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, H, dk, slab, blob, neonWord, parasol } from './maquette';
import { folk, pill } from './barber';
import { bicycle, mark } from './police';
import { limb, sign, up } from './fire';
import { ground, paving, tilted } from './stable';
import { lying, still } from './health';
import { at, disc, inside } from './well';
import { bather } from './watertower';

/**
 * La centrale à fusion (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 7, 24 déc. 2026), âge 5, de -1,46 à 1,46,
 * façade vers +z. Le texte du catalogue pris au mot : « le soleil en bouteille ». Une bouteille haute de deux cases, debout au
 * milieu du tokamak, un petit soleil à lunettes dedans, et son bouchon qui ne demande qu'à sauter : on l'a muselé, enchaîné, et
 * quelqu'un s'est assis dessus. Autour, tout le monde profite.
 * - Les aimants sont de vrais fers à cheval rouges : ils retiennent le plasma, et aussi un vélo, une casserole et un mécanicien.
 * - La plage : on bronze à toute heure, jusqu'à la brûlure ; le bonhomme de neige n'aurait pas dû venir.
 * - Les tournesols ne regardent plus que la bouteille.
 * - La salle de commande et son gros bouton rouge, que l'on époussette. Derrière, deux sommeliers et leur tire-bouchon géant.
 */
const WHITE = 0xf4f2ee, HULL = 0xf2f4f6, PEARL = 0xd4dae0, DARK = 0x2a3038, STEEL = 0xb8bec6, LIT = 0xffe2a0, INK = 0x26262e, RED = 0xe0342c, GOLD = 0xf0c040, SUN = 0xffc62e, SK = [0xf0c8a4, 0xd8a078, 0xa87048, 0x7a5038];
const BX = -0.1, BZ = -0.25, PY = 0.11, RT = 0.7, TY = 0.33;
/** Profil de la bouteille : rayon, hauteur */
const GLASS: [number, number][] = [[0.43, PY], [0.46, PY + 0.05], [0.46, 1.22], [0.445, 1.34], [0.38, 1.47], [0.27, 1.58], [0.185, 1.7], [0.158, 1.84], [0.155, 2.08]];
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

// ---------- Pièces ----------

/** Petit éclat à huit faces */
const gem = (f: Lean, r: number, x: number, y: number, z: number, c: number, glow: Glow = false, sx = 1, sy = 1, sz = 1) => f.add(new THREE.OctahedronGeometry(r).scale(sx, sy, sz), x, y, z, c, glow);
/**
 * L'épaule de la bouteille, en `n` lames de verre (deux faces) : entre elles, le soleil du jeu entre et éclaire celui de dedans.
 * Une paroi pleine lui ferait de l'ombre toute la journée.
 */
function shoulder(f: Lean, pts: [number, number][], n: number) { const P = pts.map(([r, y]) => new THREE.Vector2(r, y)); for (let k = 0; k < n; k++) { const a = 0.535 + ((k + 0.5) / n) * PI * 2; f.add(new THREE.LatheGeometry(P, 1, a, 0.17), 0, 0, 0, 0xd8f4fa); f.add(new THREE.LatheGeometry(P, 1, -a - 0.17, 0.17).scale(-1, 1, 1), 0, 0, 0, 0xd8f4fa); } }
/** Aimant en fer à cheval, à cheval sur l'anneau de plasma ; repère tourné vers l'extérieur, `r` : le rayon de l'anneau */
function magnet(f: Lean, r: number, seg: number, c: number) {
  f.add(new THREE.TorusGeometry(0.17, 0.058, 4, seg, PI).rotateY(PI / 2), 0, TY, r, c); for (const s of [-1, 1]) { f.wall(0.058, 0.058, 0.1, 4, 0, TY - 0.1, r + s * 0.17, c); f.wall(0.06, 0.06, 0.1, 4, 0, TY - 0.2, r + s * 0.17, 0xe8ecf0); }
}
/** Le bouchon de champagne, sa muselière de fil de fer */
function cork(f: Lean, y: number, seg: number) {
  f.wall(0.17, 0.15, 0.17, seg, 0, y, 0, 0xd8a86a); f.ball(0.172, 0, y + 0.17, 0, 0xe0b478, false, 1, 0.5, 1); for (let k = 0; k < 3; k++) { const a = k * 2.4; f.sub(0, 0, a).plate(0.024, 0.014, 0.006, 0, y + 0.02 + H(k, 341) * 0.12, 0.158, 0xa87840); }
}
/** Tournesol haut de `h`, la tête vers +z local, levée de `t` */
function sunflower(f: Lean, x: number, z: number, ry: number, h: number, t = 0.5) {
  const g = f.sub(x, z, ry); g.tube([0, 0, 0], [0, h, -0.012], 0.007, 0x5a9a3a, false, 3); g.add(new THREE.OctahedronGeometry(0.03).scale(1.3, 0.25, 0.7), 0.022, h * 0.45, 0, 0x6aaa44); g.add(new THREE.CircleGeometry(0.066, 9).rotateX(-t), 0, h + 0.012, 0.004, GOLD); g.add(new THREE.CircleGeometry(0.06, 6).rotateX(PI - t), 0, h + 0.012, 0.002, 0x5a9a3a); g.add(new THREE.CircleGeometry(0.032, 6).rotateX(-t), 0, h + 0.0145, 0.0085, 0x6a4424);
}
/** Tour de refroidissement : le galbe, l'intérieur sombre, les pieds en X, deux bagues */
function cooler(f: Lean, x: number, z: number, n: number, c: number, full: boolean) {
  const g = f.sub(x, z), P: [number, number][] = full ? [[0.31, 0.09], [0.25, 0.38], [0.212, 0.74], [0.232, 1.02]] : [[0.31, 0.05], [0.215, 0.68], [0.232, 1.02]];
  for (let k = 0; k + 1 < P.length; k++) g.wall(P[k + 1][0], P[k][0], P[k + 1][1] - P[k][1], n, 0, P[k][1], 0, dk(HULL, 1 - (k % 2) * 0.035)); inside(g, 0.224, 0.205, 0.22, n, 0, 0.8, 0, 0x8a929c); g.wall(0.24, 0.236, 0.03, n, 0, 1.0, 0, c); if (!full) return;
  disc(g, 0, 0.82, 0, 0.205, 8, 0xe8f4f8); g.wall(0.223, 0.227, 0.04, n, 0, 0.64, 0, c); disc(g, 0, 0.012, 0, 0.335, n, 0x9ad0e0, 0.27); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2, b = ((k + 0.5) / 6) * PI * 2, e = ((k + 1) / 6) * PI * 2; g.tube(pol(a, 0.318, 0.03), pol(b, 0.304, 0.1), 0.009, 0xc4cad2, false, 3); g.tube(pol(e, 0.318, 0.03), pol(b, 0.304, 0.1), 0.009, 0xc4cad2, false, 3); }
}
/** Pylône blanc à deux bras, ses isolateurs */
function pylon(f: Lean, x: number, z: number, h: number, full: boolean) {
  for (const s of [-1, 1]) f.tube([x, 0, z + s * 0.07], [x, h, z], 0.013, HULL, false, full ? 5 : 3); f.box(0.24, 0.016, 0.022, x - 0.02, h - 0.12, z, HULL); f.box(0.17, 0.016, 0.022, x - 0.02, h, z, HULL); if (!full) return;
  f.box(0.012, 0.012, 0.07, x, h * 0.45, z, HULL); for (const [dx, y] of [[-0.13, h - 0.12], [0.09, h - 0.12], [-0.095, h], [0.055, h]]) f.wall(0.009, 0.009, 0.04, 5, x + dx, y - 0.04, z, 0x8ad0e8); f.box(0.02, 0.02, 0.02, x, h + 0.014, z, 0xff4a3a, 'neon');
}
/** Fil qui pend de `a` à `b`, de `sag` */
function wire(f: Lean, a: V3, b: V3, sag: number, n: number, c = 0x3c3c40, r = 0.0032) { let o = a; for (let k = 1; k <= n; k++) { const t = k / n, q: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]; f.tube(o, q, r, c, false, 3); o = q; } }
/** Transat, son vacancier dessus si `sk` */
function deckchair(f: Lean, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry); g.add(new THREE.BoxGeometry(0.075, 0.008, 0.13), 0, 0.045, 0.02, c); g.add(new THREE.BoxGeometry(0.075, 0.008, 0.09).rotateX(0.75), 0, 0.074, -0.075, c); g.plate(0.077, 0.01, 0.13, 0, 0.041, 0.02, WHITE); for (const s of [-1, 1]) for (const u of [-0.03, 0.07]) g.box(0.008, 0.045, 0.008, s * 0.032, 0, u, C.wood); return g;
}
/** Lunettes de soleil sur un visage de `folk`, le bas de la tête à la hauteur `y` */
const shades = (g: Lean, y: number) => g.plate(0.034, 0.01, 0.004, 0, y + 0.016, 0.0165, INK);

// ---------- Le modèle ----------

function plant(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), PLASMA = [0xff5ac8, 0x6ae0ff, 0xb08aff][v], NEON = [0x3ae0ff, 0xffb03a, 0x7affc0][v], MAG = [RED, 0x2a6ad8, 0xe8862a][v], STRIPE = [0xe8604a, 0x3a9ac8, 0x8a6ad8][v], b = f.sub(BX, BZ), S = still(K);
  // le sol : dalles claires, joints, l'allée des visiteurs, le liseré
  f.box(2.92, 0.012, 2.92, 0, -0.006, 0, 0xccd0d4); paving(f, -1.44, 1.3, -1.44, 1.44, 7, 7, 0xd4d8dc, 351); mark(f, 0.08, 1.05, 0.3, 0.82, 0xf0ece0, 0.009); for (const s of [-1, 1]) mark(f, 0.08 + s * 0.16, 1.05, 0.012, 0.82, NEON, 0.0095, 0, 'neon');

  // --- Le tokamak : la dalle ronde, l'anneau de plasma, les huit fers à cheval ---
  b.cup(0.96, 1.0, PY - 0.03, 20, 0, 0, 0, PEARL); b.cup(0.93, 0.93, 0.03, 20, 0, PY - 0.03, 0, HULL); b.wall(0.938, 0.938, 0.012, 20, 0, PY - 0.026, 0, NEON, 'neon'); disc(b, 0, PY + 0.001, 0, 0.88, 20, 0x8a94a0, 0.45);
  b.add(new THREE.TorusGeometry(RT, 0.08, 5, 22).rotateX(PI / 2), 0, TY, 0, PLASMA, 'neon');
  const M = 8, ma = (k: number) => (k / M) * PI * 2 + 0.24; for (let k = 0; k < M; k++) { const g = b.sub(0, 0, ma(k)); magnet(g, RT, 6, MAG); g.box(0.14, 0.02, 0.5, 0, PY, RT, 0x7a828c); }

  // --- La bouteille : verre retourné (on ne voit que le fond), bleu comme un ciel, car il y fait toujours jour ---
  b.add(new THREE.LatheGeometry(GLASS.slice(0, 3).map(([r, y]) => new THREE.Vector2(r, y)), 16).scale(-1, 1, 1), 0, 0, 0, 0xbcecff, 'neon'); shoulder(b, GLASS.slice(2, 6), 6); b.add(new THREE.TorusGeometry(0.27, 0.009, 3, 10).rotateX(PI / 2), 0, 1.58, 0, 0xc8ecf2); b.add(new THREE.LatheGeometry(GLASS.slice(5).map(([r, y]) => new THREE.Vector2(r, y)), 10).scale(-1, 1, 1), 0, 0, 0, 0xcdf0f8); disc(b, 0, PY + 0.012, 0, 0.43, 16, 0xffe9a8, 0, 'neon');
  b.wall(0.468, 0.45, 0.045, 16, 0, PY, 0, 0x8ac8d4); b.add(new THREE.TorusGeometry(0.462, 0.008, 3, 16).rotateX(PI / 2), 0, 1.23, 0, 0xc8ecf2); b.wall(0.188, 0.188, 0.07, 10, 0, 2.02, 0, 0x9ad4de); disc(b, 0, 2.09, 0, 0.188, 10, 0xb8e4ec, 0.15);
  // (deux reflets sur chaque flanc, au large de la vue de face)
  for (const a of [-0.35, 1.62]) b.tube(pol(a, 0.463, 0.5), pol(a, 0.463, 1.18), 0.008, 0xffffff, 'neon', 3);
  // l'étiquette, à la taille d'une affiche
  for (const [a, h] of [[0.62, 0.29], [0.62 + PI, 0.29]]) { b.add(new THREE.CylinderGeometry(0.466, 0.466, h, 6, 1, true, a - 0.6, 1.2), 0, 0.27 + PY + h / 2, 0, 0xfaf4e0); for (const y of [0.29, h + 0.24]) b.add(new THREE.CylinderGeometry(0.468, 0.468, 0.014, 6, 1, true, a - 0.6, 1.2), 0, PY + y, 0, STRIPE); [...'SOL'].forEach((l, i) => neonWord(sign(b.sub(0, 0, a + (i - 1) * 0.32)), l, 0, PY + 0.345, 0.467, 1.65, STRIPE, STRIPE)); }
  // le soleil : la boule, ses taches, ses lunettes noires et son sourire ; la couronne de rayons qui tourne
  const SY = 1.05, SR = 0.22; b.ball(SR, 0, SY, 0, SUN, 'neon', 1, 1, 1, 1); { const g = b.sub(0, 0, 0.62); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.07, 0.056, 0.02, 7).rotateX(PI / 2), s * 0.078, SY + 0.045, SR * 0.94, INK); g.plate(0.03, 0.008, 0.004, s * 0.072 - 0.012, SY + 0.062, SR * 0.94 + 0.012, WHITE); g.tube([s * 0.14, SY + 0.06, SR * 0.86], [s * 0.212, SY + 0.055, 0.05], 0.008, INK, false, 3); } g.box(0.04, 0.012, 0.012, 0, SY + 0.05, SR * 0.99, INK); let o: V3 | null = null; for (let k = 0; k <= 5; k++) { const t = -0.62 + k * 0.248, q: V3 = [Math.sin(t) * 0.13, SY - 0.045 - (1 - (t / 0.62) ** 2) * 0.05, SR * 0.965]; if (o) g.tube(o, q, 0.009, 0xc84a1a, false, 4); o = q; } }
  { const piv = b.w(0, SY, 0), ax: V3 = [Math.sin(0.62), 0, Math.cos(0.62)], g = b.on(K.turn(piv, ax, 0.3), piv); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2, u = Math.cos(a), h = k % 2 ? 0.075 : 0.13, r = SR * 0.96 + h / 2, z = ((k % 4) - 1.5) * 0.03, d = new THREE.Vector3(u, Math.sin(a), 0); g.sub(0, 0, 0.62).add(new THREE.ConeGeometry(0.044, h, 4, 1, true).scale(1, 1, 0.6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)), d.x * r, SY + d.y * r, z, k % 2 ? 0xffd84a : 0xffa02a, 'neon'); } gem(g, 0.02, 0, SY, 0, 0xffa02a); }
  // le petit temps qu'il fait dedans : deux nuages, des étincelles
  for (const [x, y, z, k] of [[-0.25, 1.24, 0.06, 1], [0.24, 0.72, -0.1, 0.8]]) for (const [dx, dy, q] of [[-0.035, 0, 0.05], [0.04, 0.008, 0.062]]) b.ball(q * k, x + dx * k, y + dy, z, WHITE, 'neon', 1.2, 0.8, 1); for (let k = 0; k < 6; k++) { const a = k * 2.4, r = 0.14 + H(k, 352) * 0.22; gem(b, 0.015, Math.sin(a) * r, 0.5 + H(k, 353) * 0.9, Math.cos(a) * r, 0xffe04a, 'neon'); }
  // le bouchon qui tremble, sa muselière, l'homme assis dessus de tout son poids ; les quatre chaînes jusqu'à la dalle
  { const piv = b.w(0, 2.06, 0), g = b.on((K.swing ?? K.sway)(piv, [0.6, 0, 1], 0.035, 2.4), piv); cork(g, 2.07, 9); for (let k = 0; k < 4; k++) { const a = 1.418 + (k * PI) / 2, B = pol(a, 0.178, 2.1); let o = pol(a, 0.05, 2.33); for (const q of [pol(a, 0.13, 2.305), pol(a, 0.18, 2.23), B]) { g.tube(o, q, 0.006, STEEL, false, 3); o = q; } } g.cyl(0.055, 0.055, 0.008, 8, 0, 2.325, 0, GOLD); const h = folk(S, g, 0, 0, 0.62, 0xf28a2a, { y: 2.333, sit: true, legs: 0x2c3654, hat: 'helmet', hatColor: GOLD, skin: SK[0], beard: [0x5a3a24, 0.014, 0.036], L: [-0.055, 2.34, 0.01], R: [0.055, 2.34, 0.01] }); h.shell('b', 0.057, 0.012, 0.037, 0, 2.37, 0, 0xf4f070); }
  for (let k = 0; k < 4; k++) { const a = 1.418 + (k * PI) / 2, A = pol(a, 0.195, 2.08), Z = pol(a, 0.87, PY + 0.03); b.tube(A, Z, 0.0055, 0x5a626c, false, 3); for (let i = 1; i < 8; i++) { const t = i / 8; b.add(new THREE.OctahedronGeometry(0.022).scale(i % 2 ? 1 : 0.45, 1.6, i % 2 ? 0.45 : 1), A[0] + (Z[0] - A[0]) * t, A[1] + (Z[1] - A[1]) * t, A[2] + (Z[2] - A[2]) * t, 0x7a848e, false, 0, 0, a); } b.sub(0, 0, a).box(0.07, 0.05, 0.07, 0, PY, 0.87, GOLD); }

  // --- Ce que les aimants attrapent : le vélo, la casserole, la fourchette, le mécanicien et son collègue qui le retient ---
  bicycle(at(b.sub(0, 0, ma(0)), 0, 0.26, RT + 0.245, 0.2, 1.5), 0, 0, 0, 0x3ac07a);
  { const g = b.sub(0, 0, ma(7)); g.add(new THREE.CylinderGeometry(0.05, 0.044, 0.05, 7).rotateX(PI / 2), -0.01, TY + 0.09, RT + 0.215, STEEL); g.tube([0.03, TY + 0.1, RT + 0.22], [0.1, TY + 0.13, RT + 0.23], 0.006, INK, false, 4); g.add(slab(0.008, 0.09, 0.004), 0.05, TY - 0.08, RT + 0.22, 0xdfe4ea, false, 0.5); }
  { const a = ma(1), y = 0.25, h = (r: number): V3 => pol(a, r, 0), q = h(1.2); tilted(b, q[0], y, q[2], a - PI / 2, PI / 2, (g) => { const k = folk(S, g, 0, 0, -PI / 2, 0xf28a2a, { legs: 0xf28a2a, skin: SK[1], hair: 0x4a2a1a, step: 0.024, L: [-0.012, 0.255, 0.004], R: [0.012, 0.25, 0.004] }); k.shell('b', 0.057, 0.012, 0.037, 0, 0.1, 0, 0xf4f070); k.box(0.016, 0.09, 0.01, 0, 0.235, 0.004, 0xdfe4ea); k.box(0.036, 0.024, 0.012, 0, 0.318, 0.004, 0xdfe4ea); }); const m = h(1.31); folk(K, b, m[0], m[2], a + PI, 0x3a7ad8, { legs: DARK, hat: 'helmet', hatColor: GOLD, skin: SK[0], step: 0.045, L: [-0.02, 0.225, 0.085], R: [0.02, 0.225, 0.085] }); }

  // --- La passerelle au-dessus du plasma : la guimauve au bout de sa perche, le suivant qui attend ---
  { const g = b.sub(0, 0, 1.81), y = 0.62; g.box(0.2, 0.018, 0.56, 0, y, 0.78, HULL); for (const s of [-1, 1]) { g.plate(0.003, 0.018, 0.56, s * 0.101, y, 0.78, NEON, 'neon', 0, 0); g.tube([s * 0.085, 0, 1.04], [s * 0.085, y, 1.04], 0.012, HULL, false, 4); g.tube([s * 0.095, y + 0.1, 0.52], [s * 0.095, y + 0.1, 1.06], 0.005, STEEL, false, 3); for (const z of [0.52, 0.79, 1.06]) g.tube([s * 0.095, y, z], [s * 0.095, y + 0.1, z], 0.004, STEEL, false, 3); g.tube([s * 0.05, 0, 1.2], [s * 0.05, y + 0.01, 1.06], 0.006, STEEL, false, 3); }
    for (let i = 1; i < 6; i++) g.tube([-0.05, i * 0.105, 1.2 - i * 0.024], [0.05, i * 0.105, 1.2 - i * 0.024], 0.005, STEEL, false, 3); const t = up(g, y + 0.018), h = folk(K, t, 0.03, 0.74, PI, WHITE, { legs: 0x4a6a9a, hair: 0xc8743a, skin: SK[0], L: [-0.012, 0.11, 0.055], R: [0.016, 0.1, 0.035], work: { s: -1, amp: 0.05, freq: 0.8, tool: (q) => { q.tube([0.01, 0.1, 0.03], [-0.03, 0.17, 0.2], 0.004, C.wood, false, 3); q.box(0.034, 0.034, 0.045, -0.034, 0.142, 0.215, 0xfff4ec); } } });
    shades(h, 0.14); folk(K, t, -0.04, 0.94, PI - 0.3, 0xf2c23a, { legs: 0x6a4a3a, hair: 0x2a2020, long: true, skin: SK[2], L: [-0.012, 0.13, 0.05], R: [0.016, 0.13, 0.05] }); }

  // --- La plage : le sable, les transats, l'écrevisse, le marchand de glaces, le bonhomme de neige ---
  ground(f, -0.82, 1.02, 0.6, 0.4, 0xf0dca8, 354, 0.0095, 22, 3.4); ground(f, -0.8, 0.98, 0.42, 0.24, 0xf6e6ba, 355, 0.0105, 14, 2);
  { const B2 = (x: number, z: number) => Math.atan2(BX - x, BZ - z), sun = (x: number, z: number, c: number, sk: number, suit: number, hair: number, full = false) => { const g = deckchair(f, x, z, B2(x, z), c), h = bather(K, g, 0, -0.03, 0, sk, suit, { y: 0.05, sit: true, hair, long: full, L: [-0.045, 0.06, 0.0], R: [0.045, 0.06, 0.0] }, full); shades(h, 0.132); return h; };
    { const h = sun(-1.12, 0.92, 0xe8604a, 0xf0543c, 0xf2f0ea, 0xe8c060); h.box(0.012, 0.012, 0.014, 0, 0.145, 0.02, WHITE); } sun(-0.76, 0.86, GOLD, SK[2], 0x8a4ad0, 0x2a2020, true);
    parasol(f, -1.07, 1.05, 0.34, 0.17, 0xe8483a, WHITE, 1); parasol(f, -0.46, 1.05, 0.3, 0.15, NEON, WHITE, 1);
    // la serviette et le dormeur sur le ventre, le tube de crème géant, le ballon, le château de sable en forme de centrale
    f.add(new THREE.PlaneGeometry(0.13, 0.24).rotateX(-PI / 2), -1.2, 0.013, 1.22, 0x3ac0a0, false, 0, 0, 0.2); lying(f, -1.2, 0.015, 1.22, PI / 2 + 0.2, SK[1], { hair: 0x4a2a1a }); { const g = f.sub(-1.37, 1.08, 0.5); g.add(new THREE.CylinderGeometry(0.012, 0.042, 0.13, 7, 1, true).scale(1, 1, 0.6), 0, 0.105, 0, 0xfa9a2a); g.cyl(0.026, 0.03, 0.04, 7, 0, 0, 0, WHITE); g.plate(0.03, 0.03, 0.004, 0, 0.075, 0.024, GOLD); }
    for (let k = 0; k < 6; k++) f.add(new THREE.SphereGeometry(0.052, 1, 3, (k * PI) / 3, PI / 3), -0.88, 0.06, 1.2, [RED, WHITE, GOLD, WHITE, 0x3a7ad8, WHITE][k]);
    { const g = f.sub(-0.68, 1.24, 0.3), SD = 0xe0c488; g.box(0.17, 0.02, 0.13, 0, 0.008, 0, SD); for (const s of [-1, 1]) { g.wall(0.024, 0.036, 0.06, 6, s * 0.052, 0.028, -0.02, SD); gem(g, 0.017, s * 0.052, 0.098, -0.02, WHITE); } g.wall(0.012, 0.026, 0.09, 5, 0, 0.028, 0.03, SD); folk(K, f, -0.56, 1.2, -1.5, SK[0], { sit: true, y: 0.01, legs: SK[0], hair: 0xc8602a, hat: 'brim', hatColor: 0xf6ecc8, skin: SK[0], L: [-0.03, 0.05, 0.05], R: [0.03, 0.07, 0.055], work: { s: 1, amp: 0.3, freq: 2 } }); g.cup(0.02, 0.015, 0.03, 6, 0.1, 0, 0.05, RED); }
    // le marchand de glaces, son triporteur, la file
    { const g = f.sub(-0.3, 1.27, 0.25); g.box(0.2, 0.1, 0.11, 0, 0.03, 0, 0xf6d0dc); g.shell('b', 0.21, 0.014, 0.12, 0, 0.13, 0, WHITE); g.plate(0.18, 0.03, 0.004, 0, 0.07, 0.056, STRIPE); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 9).rotateX(PI / 2), s * 0.07, 0.036, 0.06, INK); g.cyl(0.005, 0.005, 0.18, 4, s * 0.09, 0.14, -0.04, WHITE); } for (let k = 0; k < 5; k++) g.add(new THREE.BoxGeometry(0.044, 0.008, 0.13).rotateX(0.2), (k - 2) * 0.044, 0.32, 0.0, k % 2 ? WHITE : 0xf27aa8); g.add(new THREE.ConeGeometry(0.03, 0.09, 7, 1, true).rotateX(PI), 0, 0.375, 0, 0xe0b070); g.ball(0.036, 0, 0.44, 0, 0xffb8d0); gem(g, 0.03, 0.004, 0.482, 0, 0xfff4e0); folk(K, g, 0, -0.1, 0, WHITE, { legs: 0xf27aa8, hat: 'cap', hatColor: WHITE, skin: SK[1], L: [-0.03, 0.16, 0.055], R: [0.034, 0.185, 0.06] }); }
    bather(K, f, -0.27, 1.41, PI + 0.3, SK[3], 0xf2c23a, { hair: 0x1a1414, L: [-0.03, 0.17, 0.05], R: [0.045, 0.09, 0.02] });
    // le bonhomme de neige qui fond, le ventilateur, le parapluie qu'on lui tient
    { const g = f.sub(-1.27, 0.68, 0.9); disc(g, 0.02, 0.0125, 0.01, 0.13, 9, 0xa8dcf0); g.ball(0.08, 0, 0.035, 0, WHITE, false, 1.15, 0.72, 1.1); g.ball(0.05, 0.012, 0.115, 0, WHITE, false, 1, 0.85, 1); g.ball(0.034, 0.03, 0.172, 0.004, WHITE); g.add(new THREE.ConeGeometry(0.009, 0.05, 4).rotateX(PI / 2 + 0.5), 0.032, 0.166, 0.046, 0xf28a2a); for (const s of [-1, 1]) { g.box(0.007, 0.007, 0.004, 0.03 + s * 0.012, 0.18, 0.034, INK); g.tube([0.012 + s * 0.04, 0.12, 0], [0.012 + s * 0.095, 0.06, 0.02], 0.004, C.wood, false, 3); } g.shell('', 0.075, 0.016, 0.06, 0.02, 0.14, 0, RED); g.cyl(0.022, 0.022, 0.03, 7, 0.036, 0.198, 0, INK); g.cyl(0.036, 0.036, 0.004, 8, 0.036, 0.196, 0, INK);
      const h = folk(K, g, -0.1, -0.06, 0.5, 0x5ab06a, { legs: 0x3a5a9a, hair: 0x8a4a2a, skin: SK[0], L: [-0.03, 0.08, 0.03], R: [0.045, 0.17, 0.04] }); h.tube([0.045, 0.15, 0.04], [0.075, 0.34, 0.05], 0.004, STEEL, false, 3); for (let k = 0; k < 8; k++) h.add(new THREE.ConeGeometry(0.13, 0.055, 1, 1, true, (k * PI) / 4, PI / 4), 0.08, 0.345, 0.05, k % 2 ? 0x3a7ad8 : WHITE); } }

  // --- Les tournesols, tous tournés vers la bouteille, la jardinière et ses lunettes ---
  { const X0 = -1.3; for (const z of [-0.42, -0.1, 0.22]) f.shell('b', 0.24, 0.026, 0.26, X0, 0.004, z, 0x7a5a3c); for (let k = 0; k < 9; k++) { const x = X0 - 0.055 + (k % 2) * 0.11, z = -0.5 + k * 0.09; sunflower(f, x, z, Math.atan2(BX - x, BZ - z), 0.2 + H(k, 356) * 0.1, 0.45); } const g = folk(K, f, -1.1, 0.42, -2.6, 0x5a8a4a, { skirt: 0x7a9a5a, long: true, hat: 'brim', hatColor: 0xe8c878, hair: 0xb8b0a4, skin: SK[0], L: [-0.03, 0.1, 0.05], R: [0.03, 0.11, 0.06] }); shades(g, 0.14); g.wall(0.026, 0.024, 0.04, 7, 0.0, 0.08, 0.075, 0x3a9ac8); g.tube([0.0, 0.09, 0.09], [0.0, 0.13, 0.15], 0.006, 0x3a9ac8, false, 4); }

  // --- Les tours qui fument, la lessive qui sèche au chaud entre les deux ---
  cooler(f, 1.03, -1.02, 10, STRIPE, true); cooler(f, -1.08, -1.03, 10, STRIPE, true); K.smoke(1.03, 1.12, -1.02, 0); K.smoke(-1.08, 1.12, -1.03, 0);
  { const A: V3 = [-0.86, 0.98, -1.06], Z: V3 = [0.81, 0.98, -1.05]; wire(f, A, Z, 0.09, 5, 0xe8e4dc); for (let k = 0; k < 7; k++) { const t = (k + 1) / 8, x = A[0] + (Z[0] - A[0]) * t, y = 0.98 - Math.sin(t * PI) * 0.09, c = [WHITE, 0xf28a2a, 0x3a7ad8, WHITE, RED, 0xf2c23a, WHITE, 0x5ab06a, 0xf27aa8, WHITE, 0x8a5ad0][k], g = f.sub(x, -1.055); if (k % 3 === 0) g.box(0.11, 0.13, 0.006, 0, y - 0.13, 0, c); else if (k % 3 === 1) { g.box(0.06, 0.085, 0.01, 0, y - 0.085, 0, c); for (const s of [-1, 1]) g.box(0.026, 0.03, 0.01, s * 0.042, y - 0.032, 0, c); } else for (const s of [-1, 1]) g.box(0.026, 0.1, 0.01, s * 0.016, y - 0.1, 0, c); } }

  // --- Derrière : les deux sommeliers, leur tire-bouchon géant sur son chariot ---
  { const g = f.sub(0.1, -1.32, 0.0); g.box(0.62, 0.022, 0.15, 0, 0.05, 0, C.wood); for (const x of [-0.24, 0.24]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 6).rotateX(PI / 2), x, 0.03, s * 0.07, INK); let o: V3 | null = null; for (let k = 0; k <= 16; k++) { const t = k / 16, w = t * PI * 5.4, r = 0.045 * Math.min(1, (1 - t) * 6 + 0.15), q: V3 = [-0.06 + t * 0.4, 0.125 + Math.cos(w) * r, Math.sin(w) * r]; if (o) g.tube(o, q, 0.013, 0xdfe4ea, false, 4); o = q; } limb(g, [-0.2, 0.125, 0], [-0.05, 0.125, 0], 0.017, 0.017, 0xdfe4ea, 6); limb(g, [-0.2, 0.125, -0.11], [-0.2, 0.125, 0.11], 0.03, 0.03, C.darkwood, 6); for (const s of [-1, 1]) gem(g, 0.04, -0.2, 0.125, s * 0.11, C.darkwood);
    for (const [x, ry, sk, hr] of [[-0.42, PI / 2, SK[0], 0x2a2020], [-0.36, PI / 2 - 0.5, SK[1], 0x6a6a6a]] as number[][]) { const h = folk(K, g, x, x < -0.4 ? 0.05 : -0.1, ry, INK, { legs: INK, apron: 0x7a1a2a, skin: sk, hair: hr, step: 0.03, beard: [hr, 0.01, 0.036], L: [-0.02, 0.12, 0.07], R: [0.02, 0.12, 0.07] }); h.plate(0.018, 0.012, 0.004, 0, 0.128, 0.02, WHITE); } }

  // --- La salle de commande : murs blancs arrondis, baie allumée, et sur le toit le gros bouton rouge ---
  { const g = f.sub(0.93, 1.1), h = 0.29; g.add(pill(0.92, 0.46, h, 0.09, 1).rotateX(-PI / 2), 0, h / 2, 0, HULL); g.add(pill(0.96, 0.5, 0.022, 0.1, 1).rotateX(-PI / 2), 0, h + 0.011, 0, PEARL); for (const [w, d, x, z] of [[0.76, 0.006, 0, 0.251], [0.006, 0.3, 0.481, 0], [0.006, 0.3, -0.481, 0]]) g.box(w, 0.008, d, x, h + 0.006, z, NEON, 'neon');
    g.plate(0.6, 0.13, 0.008, 0.09, 0.09, 0.231, LIT, true); for (let k = 0; k < 6; k++) g.plate(0.006, 0.13, 0.012, -0.21 + k * 0.12, 0.09, 0.231, DARK); for (let k = 0; k < 3; k++) { g.plate(0.044, 0.05, 0.01, -0.12 + k * 0.2, 0.09, 0.231, 0x4a5a7a); g.plate(0.026, 0.026, 0.01, -0.12 + k * 0.2, 0.14, 0.231, 0x5a4a44); } g.plate(0.09, 0.19, 0.01, -0.32, 0, 0.231, DARK); g.plate(0.07, 0.17, 0.014, -0.32, 0.008, 0.231, 0x8ad0e8, true); g.shell('', 0.13, 0.01, 0.08, -0.32, 0.215, 0.26, HULL);
    for (let k = 0; k < 4; k++) { const e = f.sub(0.455, 1.0 + k * 0.08, -PI / 2); e.plate(0.05, 0.1, 0.014, 0, 0.1, 0.0, LIT, true); }
    // le toit : garde-corps, rayures de danger, le bouton, le ménage, la cheffe, l'enfant
    const t = up(g, h + 0.022); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; t.add(new THREE.RingGeometry(0.15, 0.2, 2, 1, a, PI / 5).rotateX(-PI / 2), -0.1, 0.002, 0, k % 2 ? INK : GOLD); } t.cup(0.13, 0.145, 0.05, 10, -0.1, 0, 0, 0xc4cad2); t.wall(0.1, 0.105, 0.05, 10, -0.1, 0.05, 0, RED, 'neon'); t.ball(0.1, -0.1, 0.1, 0, dk(RED, 1.1), 'neon', 1, 0.32, 1, 1);
    { const m = folk(K, t, -0.27, 0.05, PI / 2 + 0.2, 0x8a6ab0, { legs: 0x8a6ab0, apron: WHITE, hair: 0x4a2a1a, skin: SK[2], hat: 'cap', hatColor: WHITE, L: [-0.05, 0.08, 0.01], R: [0.02, 0.14, 0.05], work: { s: 1, amp: 0.16, freq: 2.6, tool: (q) => { q.tube([0.02, 0.14, 0.04], [0.014, 0.15, 0.1], 0.004, C.wood, false, 3); q.ball(0.026, 0.012, 0.148, 0.125, 0xf27ab8); } } }); void m; }
    folk(K, t, 0.13, 0.08, -PI / 2, WHITE, { legs: DARK, hair: 0xd8d4cc, long: true, skin: SK[0], L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03], step: 0.034 }); folk(K, at(t, 0.0, 0, 0.17, PI + 0.5, 0.72), 0, 0, 0, 0xf28a2a, { legs: 0x3a5a9a, hair: 0xc8602a, skin: SK[0], L: [-0.03, 0.16, 0.06], R: [0.03, 0.17, 0.065], step: 0.02 });
    for (const s of [-1, 1]) { t.tube([-0.44, 0.09, s * 0.225], [0.44, 0.09, s * 0.225], 0.004, STEEL, false, 3); for (let k = 0; k < 5; k++) t.tube([-0.44 + k * 0.22, 0, s * 0.225], [-0.44 + k * 0.22, 0.09, s * 0.225], 0.0035, STEEL, false, 3); } t.tube([0.44, 0.09, -0.225], [0.44, 0.09, 0.225], 0.004, STEEL, false, 3);
    // le pupitre et l'écran où grimpe la courbe
    { const q = t.sub(0.32, -0.08, -0.15); q.box(0.2, 0.06, 0.07, 0, 0, 0.02, DARK); for (let k = 0; k < 4; k++) q.box(0.018, 0.008, 0.018, -0.07 + k * 0.045, 0.06, 0.03, [RED, GOLD, 0x5ae08a][k % 3], 'neon'); q.box(0.26, 0.17, 0.012, 0, 0.12, -0.05, DARK); q.plate(0.24, 0.15, 0.008, 0, 0.13, -0.044, 0x14304a); let o: V3 | null = null; for (let k = 0; k <= 7; k++) { const w: V3 = [-0.1 + k * 0.028, 0.15 + Math.pow(k / 7, 2.4) * 0.11 + (k % 2) * 0.008, -0.036]; if (o) q.tube(o, w, 0.004, k > 5 ? RED : NEON, 'neon', 3); o = w; } for (const s of [-1, 1]) q.tube([s * 0.09, 0, -0.05], [s * 0.09, 0.13, -0.05], 0.006, STEEL, false, 3); folk(K, q, 0.0, 0.1, PI, WHITE, { legs: 0x3a4456, hair: 0x2a2020, skin: SK[1], L: [-0.03, 0.09, 0.05], R: [0.03, 0.09, 0.05], work: { s: 1, amp: 0.12, freq: 3 } }); } }

  // --- L'électricité : le gros câble, les transformateurs et le chat bien au chaud, les pylônes, les oiseaux à lunettes ---
  f.tube([0.82, 0.05, -0.2], [1.1, 0.05, -0.02], 0.024, PLASMA, 'neon', 5); for (let k = 0; k < 3; k++) { const g = f.sub(1.17, -0.12 + k * 0.3); g.box(0.17, 0.018, 0.2, 0, 0.004, 0, 0x9aa2ac); g.box(0.12, 0.15, 0.13, 0, 0.022, 0, 0x8a929c); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) g.plate(0.022, 0.11, 0.022, -0.038 + i * 0.038, 0.036, s * 0.07, 0x6a727c); g.shell('b', 0.13, 0.012, 0.14, 0, 0.172, 0, PEARL); for (const s of [-1, 0, 1]) { g.wall(0.007, 0.013, 0.055, 4, s * 0.038, 0.184, 0, 0xd8905a); gem(g, 0.014, s * 0.038, 0.247, 0, PLASMA, 'neon'); } g.plate(0.04, 0.03, 0.004, 0, 0.09, 0.0875, GOLD); }
  { const g = at(f, 1.17, 0.184, 0.53, 0.5); g.ball(0.026, 0, 0.012, 0, 0xf28a3a, false, 1.6, 0.8, 1); g.ball(0.017, 0.036, 0.022, 0.012, 0xf28a3a); for (const s of [-1, 1]) g.cone(0.006, 0.014, 3, 0.036 + s * 0.008, 0.036, 0.012, 0xd86a2a); g.tube([-0.036, 0.01, 0], [-0.03, 0.006, 0.034], 0.006, 0xd86a2a, false, 3); }
  { const PX = 1.36, H1 = 1.12; pylon(f, PX, -0.52, H1, true); pylon(f, PX, 0.72, H1, true); for (const [dx, y] of [[-0.13, H1 - 0.16], [0.09, H1 - 0.16], [-0.095, H1 - 0.04], [0.055, H1 - 0.04]]) wire(f, [PX + dx, y, -0.52], [PX + dx, y, 0.72], 0.07, 5); for (let k = 0; k < 3; k++) wire(f, [1.17, 0.25, -0.12 + k * 0.3], [PX - 0.13, H1 - 0.16 - 0.05, -0.1 + k * 0.28], 0.02, 2);
    for (const [z, c] of [[0.0, 0x3a7ad8], [0.075, RED], [0.2, GOLD]]) { const t = (z + 0.52) / 1.24, g = at(f, PX - 0.095, H1 - 0.04 - Math.sin(t * PI) * 0.068, z, -PI / 2, 1.1); gem(g, 0.026, 0, 0.024, 0, c, false, 0.9, 1.1, 1.1); g.box(0.022, 0.022, 0.022, 0, 0.038, 0.008, c); g.add(new THREE.ConeGeometry(0.005, 0.014, 3).rotateX(PI / 2), 0, 0.042, 0.026, 0xf28a2a); g.box(0.024, 0.007, 0.006, 0, 0.044, 0.02, INK); } }

  // --- Les visiteurs : la guide et son fanion, la classe derrière ses verres noirs, celui qui regarde sans ; le chien, le portique ---
  { const g = f.sub(0.08, 1.4); for (const s of [-1, 1]) g.box(0.022, 0.34, 0.03, s * 0.2, 0, 0, HULL); g.box(0.44, 0.07, 0.034, 0, 0.32, 0, HULL); g.plate(0.36, 0.012, 0.038, 0, 0.328, 0, PLASMA, 'neon'); g.ball(0.03, 0, 0.42, 0, SUN, 'neon'); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; g.box(0.008, 0.022, 0.008, Math.cos(a) * 0.05, 0.409 + Math.sin(a) * 0.05, 0, SUN, 'neon', a - PI / 2); } }
  { const g = folk(K, f, 0.16, 0.85, 2.6, 0x3ac0a0, { legs: 0x2a4a5a, long: true, hair: 0xc8602a, skin: SK[0], L: [-0.034, 0.1, 0.03], R: [0.04, 0.22, 0.02], work: { s: 1, amp: 0.2, freq: 1.4, axis: [0, 0, 1], tool: (q) => { q.tube([0.04, 0.2, 0.02], [0.04, 0.34, 0.02], 0.0035, STEEL, false, 3); q.box(0.05, 0.032, 0.003, 0.066, 0.305, 0.02, GOLD); } } }); shades(g, 0.14); }
  for (const [x, z, c, sk, hr] of [[-0.02, 1.0, 0xf2c23a, SK[0], 0x4a2a1a], [0.09, 1.04, 0x3a7ad8, SK[2], 0x1a1414], [0.2, 1.03, 0xe8604a, SK[1], 0xe8c060]] as number[][]) { const g = at(f, x, 0.008, z, PI + 0.1 + (x - 0.1) * 1.2, 0.72), h = folk(K, g, 0, 0, 0, c, { legs: 0x3a5a9a, hair: hr, skin: sk, L: [-0.02, 0.155, 0.04], R: [0.02, 0.155, 0.04] }); h.plate(0.06, 0.034, 0.004, 0, 0.142, 0.046, INK); h.box(0.042, 0.05, 0.02, 0, 0.085, -0.028, dk(c, 0.7)); }
  { const g = folk(K, f, 0.2, 1.2, PI - 0.1, 0xf4e4c0, { legs: 0xa88a5a, hair: 0x8a8a8a, skin: SK[0], L: [-0.012, 0.155, 0.03], R: [0.045, 0.16, -0.01] }); g.box(0.03, 0.02, 0.022, 0, 0.09, 0.028, INK); }
  for (const [x, z] of [[-0.14, 0.76], [0.36, 0.78]]) { f.cup(0.05, 0.04, 0.05, 7, x, 0, z, HULL); f.ball(0.058, x, 0.085, z, LEAF, false, 1, 0.9, 1); f.ball(0.034, x + 0.02, 0.135, z, dk(LEAF, 1.15)); }
}
function far(q: Parts, v: number) {
  const f = new Lean(q), PLASMA = [0xff5ac8, 0x6ae0ff, 0xb08aff][v], NEON = [0x3ae0ff, 0xffb03a, 0x7affc0][v], MAG = [RED, 0x2a6ad8, 0xe8862a][v], STRIPE = [0xe8604a, 0x3a9ac8, 0x8a6ad8][v], b = f.sub(BX, BZ);
  f.box(2.92, 0.012, 2.92, 0, -0.006, 0, 0xd0d4d8); mark(f, 0.08, 1.05, 0.3, 0.82, 0xf0ece0, 0.009); b.cup(0.93, 1.0, PY, 14, 0, 0, 0, HULL); b.wall(0.96, 0.96, 0.014, 14, 0, PY - 0.03, 0, NEON, 'neon'); b.add(new THREE.TorusGeometry(RT, 0.075, 4, 16).rotateX(PI / 2), 0, TY, 0, PLASMA, 'neon');
  for (let k = 0; k < 8; k++) { const g = b.sub(0, 0, (k / 8) * PI * 2 + 0.24); g.add(new THREE.TorusGeometry(0.17, 0.058, 3, 3, PI).rotateY(PI / 2), 0, TY, RT, MAG); for (const s of [-1, 1]) g.wall(0.055, 0.055, 0.24, 3, 0, PY, RT + s * 0.17, MAG); }
  b.add(new THREE.LatheGeometry([GLASS[0], GLASS[2]].map(([r, y]) => new THREE.Vector2(r, y)), 10).scale(-1, 1, 1), 0, 0, 0, 0xbcecff, 'neon'); shoulder(b, [GLASS[2], GLASS[4], GLASS[6]], 6); b.wall(0.465, 0.45, 0.05, 10, 0, PY, 0, 0x8ac8d4); b.wall(0.17, 0.185, 0.36, 7, 0, 1.7, 0, 0xbfe4ea); b.wall(0.463, 0.463, 0.016, 10, 0, 1.22, 0, 0xc8ecf2); for (const a of [0.62, 0.62 + PI]) b.add(new THREE.CylinderGeometry(0.466, 0.466, 0.3, 4, 1, true, a - 0.6, 1.2), 0, 0.525, 0, 0xfaf4e0);
  b.ball(0.22, 0, 1.05, 0, SUN, 'neon', 1, 1, 1, 1); b.sub(0, 0, 0.62).box(0.27, 0.07, 0.04, 0, 1.06, 0.2, INK); for (let k = 0; k < 4; k++) { const a = 1.418 + (k * PI) / 2; b.tube(pol(a, 0.195, 2.08), pol(a, 0.87, PY), 0.011, 0x6a747e, false, 3); }
  cooler(f, 1.03, -1.02, 9, STRIPE, false); cooler(f, -1.08, -1.03, 9, STRIPE, false); ground(f, -0.82, 1.02, 0.6, 0.4, 0xf0dca8, 354, 0.0095, 10, 3); for (const [x, z, h, r, c] of [[-1.07, 1.05, 0.34, 0.17, 0xe8483a], [-0.46, 1.05, 0.3, 0.15, NEON]]) f.wall(0, r, 0.07, 7, x, h - 0.05, z, c);
  for (const [x, z, c] of [[-1.2, 0.95, 0x3a9ac8], [-0.93, 0.86, 0xf0543c], [-0.66, 0.88, GOLD], [-0.02, 1.0, 0xf2c23a], [0.15, 1.04, 0x3a7ad8], [0.16, 0.85, 0x3ac0a0], [0.2, 1.2, 0xf4e4c0], [-0.32, 1.17, WHITE]]) blob(f, x, z, 0, c); f.box(0.2, 0.12, 0.12, -0.3, 0.02, 1.27, 0xf6d0dc); f.ball(0.07, -1.32, 0.06, 0.68, WHITE);
  f.box(0.26, 0.2, 0.86, -1.3, 0, -0.1, 0x5a9a3a); for (let k = 0; k < 7; k++) gem(f, 0.05, -1.35 + (k % 2) * 0.12, 0.23 + H(k, 9) * 0.05, -0.46 + k * 0.12, GOLD);
  { const g = f.sub(0.93, 1.1); g.box(0.92, 0.29, 0.46, 0, 0, 0, HULL); g.box(0.96, 0.022, 0.5, 0, 0.29, 0, PEARL); g.plate(0.6, 0.13, 0.01, 0.09, 0.09, 0.231, LIT, true); g.cup(0.105, 0.12, 0.12, 8, -0.1, 0.31, 0, RED, 'neon'); g.box(0.26, 0.17, 0.012, 0.32, 0.43, -0.13, 0x14304a); for (const [x, z, c] of [[-0.27, 0.05, 0x8a6ab0], [0.13, 0.08, WHITE]]) blob(g, x, z, 0.31, c); }
  for (let k = 0; k < 3; k++) { f.box(0.13, 0.19, 0.15, 1.17, 0, -0.12 + k * 0.3, 0x8a929c); f.box(0.09, 0.03, 0.02, 1.17, 0.22, -0.12 + k * 0.3, PLASMA, 'neon'); } pylon(f, 1.36, -0.52, 1.12, false); pylon(f, 1.36, 0.72, 1.12, false); for (const dx of [-0.13, 0.09]) f.tube([1.36 + dx, 0.95, -0.52], [1.36 + dx, 0.95, 0.72], 0.005, 0x3c3c40, false, 3);
  f.box(0.6, 0.12, 0.1, 0.1, 0.04, -1.32, 0xc8ccd2); for (const x of [-0.42, 0.46]) blob(f, 0.1 + x, -1.3, 0, INK);
}

export function fusionModel(p: Parts, K: ModelKit, v: number) { const w = ((v % 3) + 3) % 3; plant(p, K, w); if (K.far) far(K.far(), w); }
