import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, ROPE, H, dk, blob } from './maquette';
import { flames, limb, pebble } from './fire';
import { clan, dirt, tuft } from './health';
import { at } from './well';
import { torch } from './toolmaker';

/**
 * Le bûcheron de la Préhistoire (`lumber`, 1 × 1, âge 0) façon maquette (lot 10, 24 déc. 2026), de -0,5 à 0,5, façade vers +z :
 * le castor. L'homme et sa hache de pierre n'arrivaient à rien, le castor, si. Alors l'homme a compris : à genoux, il ronge
 * l'arbre lui aussi, de l'autre côté. Un gros tronc en sablier, un castor, un bûcheron, les dents dedans, et l'arbre qui
 * commence à pencher (`swing`). Derrière, le chef d'équipe est assis sur ses rondins, taillés en crayon. Les âges suivants
 * sont dans sawmill.ts
 */
const CUT = 0xf0cc90, WHITE = 0xfbf6e8, FUR = 0xa0663a, TAIL = 0x54402f, SK = 0xd8a882;
/** Où est l'arbre, la hauteur de sa taille de guêpe */
const TX = 0.05, TZ = 0.1, WAIST = 0.152;

/** Castor dressé, tourné vers +z local : `gnaw`, les pattes sur le tronc, sa tête qui ronge ; sinon assis, les bras croisés */
function beaver(K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, k: number, gnaw: boolean) {
  const g = at(f, x, y, z, ry, k), n = gnaw ? 0.02 : 0;
  g.ball(0.037, 0, 0.046, 0, FUR, false, 1.05, 1.2, 0.95, 1); g.ball(0.026, 0, 0.042, 0.018, 0xc08a58, false, 1, 1.25, 0.8);
  for (const s of [-1, 1]) { g.box(0.02, 0.012, 0.04, s * 0.024, 0, gnaw ? 0.002 : 0.022, TAIL); const e: V3 = gnaw ? [s * 0.034, 0.062, 0.05] : [-s * 0.014, 0.058, 0.044]; g.tube([s * 0.032, 0.066, 0.008], gnaw ? e : [s * 0.036, 0.052, 0.034], 0.0085, dk(FUR, 0.85), false, 4); if (!gnaw) g.tube([s * 0.036, 0.052, 0.034], e, 0.0085, dk(FUR, 0.85), false, 4); }
  // la queue plate et ses écailles
  g.add(new THREE.CylinderGeometry(0.03, 0.02, 0.011, 7).scale(1, 1, 1.9), 0, 0.017, -0.074, TAIL); for (let i = 0; i < 3; i++) g.box(0.044, 0.002, 0.004, 0, 0.0225, -0.05 - i * 0.022, dk(TAIL, 1.7));
  const head = (h: Lean) => {
    h.ball(0.029, 0, 0.108, 0.012 + n, FUR, false, 1, 0.9, 1.05, 1); h.shell('b', 0.026, 0.018, 0.02, 0, 0.09, 0.036 + n, 0xd8a870); h.shell('b', 0.012, 0.008, 0.008, 0, 0.107, 0.051 + n, 0x2a201a);
    h.plate(0.016, 0.018, 0.007, 0, 0.074, 0.051 + n, WHITE); h.shell('tb', 0.017, 0.018, 0.006, 0, 0.074, 0.05 + n, WHITE); for (const s of [-1, 1]) { h.ball(0.008, s * 0.022, 0.13, 0.002 + n, TAIL); h.box(0.006, 0.009, 0.006, s * 0.0155, 0.112, 0.034 + n, 0x1c1612); }
  };
  if (gnaw && K.fan) K.fan((q) => head(g.on(q, [0, 0, 0])), g.w(0, 0.09, n * 0.5), [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.13, 2.6, 0); else head(g);
  return g;
}
/** L'homme à genoux qui ronge, tourné vers +z local : les mêmes grandes dents, la même cadence, à contretemps */
function gnawer(K: ModelKit, f: Lean, x: number, z: number, ry: number, hide: number, hair: number) {
  const g = f.sub(x, z, ry, 1.1);
  for (const s of [-1, 1]) { g.tube([s * 0.017, 0.012, -0.066], [s * 0.017, 0.013, 0.0], 0.0125, SK, false, 4); g.box(0.02, 0.012, 0.016, s * 0.017, 0.002, -0.074, SK); g.tube([s * 0.017, 0.013, 0.0], [s * 0.015, 0.068, -0.024], 0.0145, SK, false, 4); g.tube([s * 0.036, 0.108, 0.036], [s * 0.05, 0.082, 0.07], 0.0112, SK, false, 4); g.box(0.022, 0.018, 0.018, s * 0.05, 0.072, 0.074, SK); }
  g.add(new THREE.BoxGeometry(0.057, 0.09, 0.037), 0, 0.094, 0.014, SK, false, 0, 0.92); g.add(new THREE.BoxGeometry(0.063, 0.05, 0.044), 0, 0.074, -0.012, hide, false, 0, 0.92); g.add(new THREE.BoxGeometry(0.024, 0.06, 0.04), 0.013, 0.107, 0.026, hide, false, 0.3, 0.92);
  const head = (h: Lean) => { h.shell('t', 0.035, 0.036, 0.034, 0, 0.12, 0.068, SK); h.shell('b', 0.039, 0.015, 0.038, 0, 0.153, 0.066, hair); h.shell('b', 0.04, 0.05, 0.014, 0, 0.114, 0.047, hair); h.shell('b', 0.026, 0.012, 0.012, 0, 0.12, 0.085, 0x6a2a20); h.shell('tb', 0.017, 0.017, 0.013, 0, 0.116, 0.09, WHITE); h.shell('b', 0.012, 0.012, 0.01, 0, 0.135, 0.088, dk(SK, 0.94)); for (const s of [-1, 1]) { h.shell('b', 0.005, 0.009, 0.005, s * 0.0155, 0.14, 0.083, 0x1c1612); h.plate(0.012, 0.004, 0.003, s * 0.009, 0.149, 0.086, hair, false, -s * 0.35); } };
  if (K.fan) K.fan((q) => head(g.on(q, [0, 0, 0])), g.w(0, 0.125, 0.045), [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.13, 2.6, PI); else head(g);
}
/** Rondin taillé en crayon aux deux bouts, couché le long de x local tourné de `ry` */
function pencil(f: Lean, x: number, y: number, z: number, L: number, r: number, ry: number, bark: number) {
  const g = f.sub(x, z, ry); g.add(new THREE.CylinderGeometry(r, r, L, 7, 1, true).rotateZ(PI / 2), 0, y, 0, bark);
  for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(r, r * 1.5, 7, 1, true).rotateZ((-s * PI) / 2), s * (L / 2 + r * 0.75), y, 0, CUT);
}
/** Souche en crayon : l'écorce, la pointe rongée */
function stub(f: Lean, x: number, z: number, r: number, h: number, bark: number) { f.wall(r, r * 1.25, h, 8, x, 0, z, bark); f.wall(r * 0.12, r, r * 1.45, 8, x, h, z, CUT); }

export function beaverwoodModel(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BK = [0x7a5a40, 0xd8d2c4, 0x9a5c3c][v], LF = [0x6fa048, 0xe0a83a, 0x4f8a4a][v], HIDE = [0xc09468, 0xa87858, 0xd2b080][v], PAINT = [0xb8452c, 0x3f7a8a, 0xc87a2a][v];
  for (const [x, z, r] of [[TX, TZ, 0.19], [-0.2, 0.22, 0.12], [0.1, 0.4, 0.1], [-0.24, -0.18, 0.14], [0.27, -0.2, 0.13]]) dirt(f, x, z, r);
  for (const [k, [x, z]] of [[-0.44, 0.02], [0.45, 0.1], [-0.08, 0.46], [0.44, 0.45], [-0.45, 0.45], [0.02, -0.44], [0.46, -0.42], [-0.46, -0.2]].entries()) tuft(f, x, z, k);
  // le pied de l'arbre : les racines, l'écorce, le cône rongé
  for (const a of [0.1, 0.95, 1.55, 2.95, 3.9, 4.6]) { limb(f, [TX + Math.sin(a) * 0.088, 0.036, TZ + Math.cos(a) * 0.088], [TX + Math.sin(a) * 0.15, -0.004, TZ + Math.cos(a) * 0.15], 0.024, 0.01, dk(BK, 0.9), 5); }
  f.wall(0.1, 0.112, 0.045, 10, TX, 0, TZ, BK); f.wall(0.03, 0.1, WAIST - 0.045, 10, TX, 0.045, TZ, CUT);
  for (let k = 0; k < 14; k++) { const a = k * 2.4, t = H(k, 201) * 0.7, r = 0.098 - t * 0.07; f.sub(TX + Math.sin(a) * r, TZ + Math.cos(a) * r, a).add(new THREE.BoxGeometry(0.02, 0.005, 0.008), 0, 0.05 + t * 0.105, 0, dk(CUT, 0.72), false, 0, -0.95); }
  // l'arbre au-dessus de sa taille de guêpe : il penche et il craque
  { const piv = f.w(TX, WAIST, TZ), g = f.on((K.swing ?? K.sway)(piv, [Math.SQRT1_2, 0, Math.SQRT1_2], 0.028, 0.32), piv), P = (y: number, dx = 0, dz = 0): V3 => [TX + (y - WAIST) * 0.1 + dx, y, TZ - (y - WAIST) * 0.07 + dz], Y = [WAIST, 0.31, 0.45, 0.58, 0.72], R = [0.03, 0.092, 0.084, 0.074, 0.04], rad = (y: number) => { const i = Y.findIndex((q) => q >= y); return R[i - 1] + ((R[i] - R[i - 1]) * (y - Y[i - 1])) / (Y[i] - Y[i - 1]); };
    for (let k = 0; k < 4; k++) limb(g, P(Y[k]), P(Y[k + 1]), R[k], R[k + 1], k ? dk(BK, [1, 1, 0.94, 1.04][k]) : CUT, 10);
    for (let k = 0; k < 10; k++) { const a = k * 2.4 + 1, t = H(k, 203) * 0.7, c = P(WAIST + 0.03 + t * 0.13), r = rad(c[1]); g.sub(c[0] + Math.sin(a) * r, c[2] + Math.cos(a) * r, a).add(new THREE.BoxGeometry(0.02, 0.005, 0.008), 0, c[1], 0, dk(CUT, 0.72), false, 0, 0.42); }
    for (let k = 0; k < 9; k++) { const a = k * 2.4 + 0.6, y = 0.32 + H(k, 205) * 0.2, c = P(y), r = rad(y + 0.02) * 0.965; g.sub(c[0] + Math.sin(a) * r, c[2] + Math.cos(a) * r, a).plate(0.02, v === 1 ? 0.008 : 0.05, 0.005, 0, y, 0, dk(BK, v === 1 ? 0.3 : 0.78)); }
    // les quelques encoches de la hache de pierre : trois jours de travail
    for (let k = 0; k < 3; k++) { const y = 0.37 + k * 0.03, c = P(y), r = rad(y) * 0.97; g.sub(c[0] + Math.sin(0.62) * r, c[2] + Math.cos(0.62) * r, 0.62).plate(0.04, 0.008, 0.006, 0, y, 0, CUT, false, k * 0.2 - 0.2); }
    for (const [a, b, r] of [[P(0.5), P(0.62, -0.16, 0.05), 0.03], [P(0.54), P(0.68, 0.15, -0.05), 0.028], [P(0.6), P(0.74, 0.0, 0.13), 0.024]] as [V3, V3, number][]) limb(g, a, b, r, r * 0.5, BK, 5);
    for (const [c, r, s] of [[P(0.79), 0.13, 1], [P(0.68, -0.17, 0.06), 0.1, 0.9], [P(0.72, 0.16, -0.05), 0.105, 1.1], [P(0.73, 0.0, 0.14), 0.09, 1.04]] as [V3, number, number][]) g.add(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.78, 1), c[0], c[1], c[2], dk(LF, s), false, 0, 0, r * 40);
    // le nid et l'oiseau inquiet
    { const c = P(0.625, -0.155, 0.13); g.wall(0.03, 0.018, 0.02, 7, c[0], c[1], c[2], 0x9a7a4a); g.ball(0.018, c[0], c[1] + 0.03, c[2], 0x5a8ac0, false, 1, 0.9, 1.3); g.ball(0.012, c[0], c[1] + 0.052, c[2] + 0.014, 0x5a8ac0); g.add(new THREE.ConeGeometry(0.004, 0.014, 4).rotateX(PI / 2), c[0], c[1] + 0.051, c[2] + 0.03, 0xf0b040); } }
  // les deux rongeurs, de profil, de part et d'autre
  { const a = 2.2, d = 0.146; beaver(K, f, TX + Math.sin(a) * d, 0.004, TZ + Math.cos(a) * d, a + PI, 1.6, true); const e = a + PI, m = 0.146; gnawer(K, f, TX + Math.sin(e) * m, TZ + Math.cos(e) * m, e + PI, HIDE, 0x4a2e1c); }
  // les copeaux
  for (let k = 0; k < 34; k++) { const a = H(k, 206) * 6.3, r = 0.12 + H(k, 207) * 0.13; f.add(new THREE.TetrahedronGeometry(0.012 + H(k, 208) * 0.009).scale(1.4, 0.45, 0.8), TX + Math.sin(a) * r, 0.005, TZ + Math.cos(a) * r, dk(CUT, 0.82 + H(k, 209) * 0.22), false, 0, 0, a * 3); }
  // la pile de rondins en crayons, le chef d'équipe assis dessus
  { const x = 0.27, z = -0.27, L = 0.26, r = 0.037; for (const [i, y] of [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]]) pencil(f, x + (H(i + y * 5, 210) - 0.5) * 0.02, r + y * r * 1.73, z + i * r * 2.02, L, r, 0.12, dk(BK, 0.9 + H(i * 2 + y * 7, 211) * 0.2)); beaver(K, f, x, r * 2 + r * 3.42, z, 0.35, 1.05, false); for (const s of [-1, 1]) limb(f, [x + s * 0.09, 0, z + 0.13], [x + s * 0.09, 0.09, z + 0.135], 0.009, 0.008, dk(BK, 0.8), 4); }
  stub(f, 0.38, 0.06, 0.04, 0.035, BK); stub(f, 0.4, 0.42, 0.034, 0.03, BK); stub(f, -0.12, -0.42, 0.036, 0.04, BK);
  // l'abri de branches : deux fourches, la faîtière, le toit de feuillage jusqu'au sol, la litière de fougères
  { const x0 = -0.44, x1 = -0.1, zf = -0.14, zb = -0.43, h = 0.27; for (const x of [x0 + 0.02, x1 - 0.02]) { limb(f, [x, 0, zf], [x, h - 0.03, zf], 0.014, 0.011, C.darkwood, 5); for (const s of [-1, 1]) limb(f, [x, h - 0.04, zf], [x, h + 0.02, zf + s * 0.026], 0.009, 0.006, C.darkwood, 4); } limb(f, [x0 - 0.02, h, zf], [x1 + 0.03, h, zf], 0.012, 0.011, 0x9a7048, 5);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { const t0 = r / 4, t1 = (r + 1.3) / 4, xa = x0 + ((x1 - x0) * k) / 5 - 0.008, xb = x0 + ((x1 - x0) * (k + 1)) / 5 + 0.008, y = (t: number) => (h + 0.02) * (1 - Math.min(1, t)), z = (t: number) => zf + 0.02 + (zb - zf - 0.02) * t, j = (H(k + r * 5, 212) - 0.5) * 0.022, up = 0.012 + r * 0.001; quad(p, f.w(xb, y(t0) + up, z(t0)), f.w(xa, y(t0) + up, z(t0)), f.w(xa, y(t1) + up + 0.012, z(t1) + j), f.w(xb, y(t1) + up + 0.012, z(t1) - j), dk(0x7a9a4e, 0.82 + H(k + r * 5, 213) * 0.36), false, true); }
    f.shell('b', 0.24, 0.022, 0.13, -0.27, 0, -0.25, 0x9a8a4a); f.shell('b', 0.2, 0.02, 0.11, -0.27, 0.018, -0.25, HIDE);
    // la hache de pierre à la retraite, pendue à la faîtière
    f.tube([-0.33, h, zf + 0.01], [-0.33, 0.21, zf + 0.012], 0.0028, ROPE, false, 3); limb(f, [-0.38, 0.2, zf + 0.012], [-0.28, 0.215, zf + 0.012], 0.006, 0.007, 0x9a7048, 4); f.add(new THREE.OctahedronGeometry(0.024).scale(0.6, 1.3, 0.5), -0.288, 0.205, zf + 0.012, 0x8a94a4); f.tube([-0.31, 0.207, zf + 0.014], [-0.31, 0.12, zf + 0.012], 0.001, 0xe8e4dc, false, 3); }
  // celui qui a rongé hier : la joue enflée, un linge noué autour de la tête, assis sur sa souche
  { const x = -0.3, z = 0.14; f.cyl(0.042, 0.05, 0.05, 7, x, 0, z, BK); const g = clan(K, f, x, z, 0.75, PAINT, { sit: true, y: 0.05, skin: SK, hair: 0xc8743a, L: [-0.026, 0.142, 0.02], R: [0.03, 0.055, 0.045] }); g.ball(0.013, -0.018, 0.146, 0.012, 0xe07a68); for (const s of [-1, 1]) g.box(0.003, 0.042, 0.012, s * 0.0175, 0.13, 0.0, WHITE); g.box(0.04, 0.004, 0.012, 0, 0.176, 0, WHITE); for (const s of [-1, 1]) g.tube([0, 0.178, 0], [s * 0.016, 0.196, 0], 0.0045, WHITE, false, 3); }
  // le petit et le petit castor, chacun son bout de la même branche
  { const x = 0.11, z = 0.4, e = 0.35, c = Math.cos(e), s = -Math.sin(e), g = clan(K, f.sub(x - c * 0.075, z - s * 0.075, PI / 2 + e, 0.72), 0, 0, 0, HIDE, { sit: true, y: 0.014, skin: SK, hair: 0x7a4a28, L: [-0.022, 0.108, 0.05], R: [0.022, 0.108, 0.05] }); g.plate(0.012, 0.01, 0.006, 0, 0.09, 0.017, WHITE); beaver(K, f, x + c * 0.07, 0, z + s * 0.07, -PI / 2 + e, 0.78, false); limb(f, [x - c * 0.062, 0.074, z - s * 0.062], [x + c * 0.044, 0.064, z + s * 0.044], 0.006, 0.005, CUT, 4); f.ball(0.013, x, 0.082, z, LF, false, 1.4, 0.5, 1); }
  // le foyer, la torche ; l'écureuil déménage avec son baluchon de noisettes
  { const x = -0.16, z = 0.36; for (let k = 0; k < 6; k++) pebble(f, x + Math.sin(k * 1.05) * 0.058, 0.01, z + Math.cos(k * 1.05) * 0.055, 0.022, dk(0xb0a898, 0.8 + H(k, 214) * 0.25)); flames(f, x, 0.006, z, 0.45, 4, 2); K.smoke(...f.w(x, 0.13, z), 0); }
  torch(f, 0.45, 0.24, 0.27, 0.38);
  { const g = at(f, 0.33, 0, 0.18, 1.1, 1), S = 0xc8643a; g.ball(0.018, 0, 0.022, 0, S, false, 0.85, 1.05, 1.2); g.ball(0.0125, 0, 0.045, 0.014, S); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.004, 0.012, 3), s * 0.007, 0.06, 0.012, S); g.ball(0.017, 0, 0.038, -0.028, dk(S, 0.85), false, 0.7, 1.7, 0.8); g.tube([0.012, 0.03, 0.022], [0.016, 0.074, -0.03], 0.0025, 0x7a5a40, false, 3); g.ball(0.015, 0.016, 0.066, -0.034, PAINT); }
  for (const [x, z, r] of [[-0.45, 0.28, 0.026], [0.12, 0.45, 0.02], [0.45, -0.1, 0.028]]) pebble(f, x, r * 0.35, z, r, 0xb0a898);
  for (const [k, [x, z]] of [[-0.36, 0.42], [0.3, 0.45], [-0.02, -0.3]].entries()) for (let i = 0; i < 2; i++) { const a = x + i * 0.028, b = z + i * 0.014, h = 0.024 - i * 0.008; f.wall(0.005, 0.006, h, 5, a, 0, b, WHITE); f.add(new THREE.ConeGeometry(0.0155 - i * 0.004, 0.014, 7), a, h + 0.006, b, [0xc8402e, 0xc89050, 0xc8402e][k]); }
  if (K.far) far(K.far(), v);
}

function far(q: Parts, v: number) {
  const f = new Lean(q), BK = [0x7a5a40, 0xd8d2c4, 0x9a5c3c][v], HIDE = [0xc09468, 0xa87858, 0xd2b080][v], PAINT = [0xb8452c, 0x3f7a8a, 0xc87a2a][v];
  // (le haut de l'arbre se balance, il est déjà là)
  f.wall(0.1, 0.125, 0.045, 7, TX, 0, TZ, BK); f.wall(0.03, 0.1, WAIST - 0.045, 7, TX, 0.045, TZ, CUT);
  f.add(new THREE.CircleGeometry(0.22, 7).rotateX(-PI / 2), TX, 0.003, TZ, 0xc8a878);
  f.ball(0.06, TX + 0.118, 0.085, TZ - 0.086, FUR, false, 0.9, 1.3, 0.9); f.box(0.05, 0.014, 0.08, TX + 0.21, 0.01, TZ - 0.15, TAIL, false, 0, 2.2); blob(f, TX - 0.125, TZ + 0.09, 0, HIDE);
  { const x = 0.27, z = -0.27, r = 0.037; for (const [i, y] of [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]]) f.add(new THREE.CylinderGeometry(r, r, 0.32, 5, 1).rotateZ(PI / 2), x, r + y * r * 1.73, z + i * r * 2.02, BK, false, 0, 0, 0.12); f.ball(0.05, x, 0.24, z, FUR, false, 0.8, 1.3, 0.8); }
  quad(q, f.w(-0.09, 0.3, -0.12), f.w(-0.45, 0.3, -0.12), f.w(-0.45, 0.012, -0.43), f.w(-0.09, 0.012, -0.43), 0x7a9a4e, false, true); for (const x of [-0.42, -0.12]) f.tube([x, 0, -0.14], [x, 0.28, -0.14], 0.013, C.darkwood, false, 3);
  blob(f, -0.3, 0.14, 0.02, PAINT); f.box(0.04, 0.08, 0.04, -0.16, 0, 0.36, 0xffa84a, true); f.tube([0.45, 0, 0.24], [0.45, 0.27, 0.24], 0.012, 0x8a6444, false, 3); f.box(0.03, 0.05, 0.03, 0.45, 0.27, 0.24, 0xffb15c, true);
}
