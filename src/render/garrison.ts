import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type Fr, type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, IRON, H, dk, tiledRoof, flowers, blob } from './maquette';
import { folk, type FolkO } from './barber';
import { wheel, tree, mark, hound, lampPost } from './police';
import { lying, still } from './health';
import { TEAM_A, TEAM_FLAG, TEAM_EMBLEM, team } from './teamPaint';

/**
 * La caserne de la garnison (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8b, 24 déc. 2026), âges 4 et 5,
 * de -1 à 1, façade vers +z. Elle donne aussi les pièces communes de la ville de garnison : ses couleurs (`TOWN`), le soldat
 * au béret (`soldier`), le mât (`mast`), la jeep. Une seule idée par bâtiment, et le même peuple partout.
 * - Époque moderne, le réveil : le clairon géant sur la tour de l'horloge, six heures pile. Le dortoir ouvert sur la cour (les
 *   lits superposés, ceux qui dorment encore, la bataille de polochons), la section qui saute en mesure devant le sergent, et
 *   le retardataire en pyjama, ses bottes à la main et son ours sous le bras.
 * - Âge futuriste, la tortue : une tortue de métal géante porte la caserne sur son dos. Les dortoirs sont les écailles de sa
 *   carapace, on y monte par la rampe de sa queue, et la section lui donne sa salade.
 */
export const OLIVE = 0x6c7a4c, OLIVED = 0x48522f, KHAKI = 0xc6b27e, CREAM = 0xf2ead6, WHITE = 0xf4f2ee, LIT = 0xffe2a0, GOLD = 0xe8b840, STEEL = 0xb8bec6, RED = 0xd23c34, DARK = 0x2c3036;
/** Les trois teintes de la ville de garnison : murs, toits, sol de la cour */
export const TOWN = [
  { wall: 0xe6d6ac, roof: 0x6c7a4a, ground: 0xdccfae },
  { wall: 0xd8d4bc, roof: 0x5c6e78, ground: 0xd4ccb6 },
  { wall: 0xe6c69a, roof: 0x80604a, ground: 0xdfcaa6 },
];
/** Soldat de la garnison : tenue verte et béret à nos couleurs (`beret` à faux : tête nue ou chapeau de `o`) */
export function soldier(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { body?: number; beret?: boolean } = {}): Lean {
  const g = folk(K, f, x, z, ry, o.body ?? OLIVE, { legs: OLIVED, ...o });
  if (o.beret !== false && !o.hat) beret(g, (o.y ?? 0) + (o.sit ? 0.122 : 0.18));
  return g;
}
/** Béret posé à la hauteur `y`, penché sur l'oreille */
export function beret(g: Lean, y: number) { g.shell('b', 0.042, 0.013, 0.042, 0.004, y - 0.002, -0.001, TEAM_A, false, -0.14); }
/** Le mât des couleurs : socle, fût blanc, boule dorée, drapeau du joueur en haut (à `at` du sommet) */
export function mast(f: Lean, x: number, z: number, h: number, w = 0.24, ht = 0.14, at = 0.02, pole = 0xe4e2da) {
  f.box(0.09, 0.03, 0.09, x, 0, z, 0xa8a498); f.cyl(0.0065, 0.009, h, 6, x, 0.03, z, pole); f.ball(0.014, x, h + 0.036, z, GOLD);
  f.box(w, ht, 0.005, x + w / 2 + 0.007, h + 0.03 - at - ht, z, TEAM_FLAG);
}
/** Jeep découverte, le nez vers +z local */
export function jeep(f: Lean, x: number, z: number, ry: number, c = OLIVE, y = 0) {
  const g = f.sub(x, z, ry); jeepOn(g, c, y); return g;
}
function jeepOn(g: Lean, c: number, y: number) {
  g.box(0.15, 0.05, 0.3, 0, y + 0.035, 0, c); g.box(0.15, 0.028, 0.1, 0, y + 0.085, 0.09, c); g.box(0.13, 0.004, 0.11, 0, y + 0.086, -0.045, DARK);
  g.shell('bd', 0.012, 0.05, 0.18, 0.069, y + 0.085, -0.055, c); g.shell('bd', 0.012, 0.05, 0.18, -0.069, y + 0.085, -0.055, c); g.box(0.15, 0.05, 0.012, 0, y + 0.085, -0.144, c);
  g.box(0.138, 0.05, 0.006, 0, y + 0.112, 0.036, 0xa8d0e0); g.box(0.15, 0.006, 0.01, 0, y + 0.162, 0.036, c);
  for (const s of [-1, 1]) { g.plate(0.024, 0.024, 0.006, s * 0.05, y + 0.082, 0.142, 0xfff0c0, true); for (const d of [-0.09, 0.09]) wheel(g, s * 0.07, y + 0.036, d, 0.036, s, 0x26262a, dk(c, 0.85), 0.03); }
  for (let k = 0; k < 4; k++) g.plate(0.006, 0.026, 0.004, -0.018 + k * 0.012, y + 0.08, 0.142, DARK); g.box(0.16, 0.014, 0.016, 0, y + 0.045, 0.155, dk(c, 0.7));
  g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 8).rotateX(PI / 2), 0, y + 0.1, -0.16, 0x26262a);
  g.shell('b', 0.062, 0.034, 0.012, 0, y + 0.064, 0.1, TEAM_EMBLEM); for (const s of [-1, 1]) { g.box(0.05, 0.03, 0.05, s * 0.034, y + 0.085, -0.04, KHAKI); g.box(0.05, 0.05, 0.012, s * 0.034, y + 0.1, -0.068, KHAKI); }
}
/** Bande de sol à plat, pour les allées et les marques */
export const strip = (f: Fr, x: number, z: number, w: number, d: number, c: number, ry = 0) => mark(f, x, z, w, d, c, -0.0015, ry);
/** Fenêtre à petits bois et ses volets, face vers +z */
export function shutters(f: Lean, x: number, y: number, z: number, w: number, h: number, c: number, lit = true) {
  f.plate(w + 0.018, h + 0.018, 0.006, x, y - 0.009, z, CREAM); f.plate(w, h, 0.003, x, y, z + 0.004, lit ? LIT : C.win, lit); f.plate(0.005, h, 0.003, x, y, z + 0.006, CREAM); f.plate(w, 0.005, 0.003, x, y + h * 0.55, z + 0.006, CREAM);
  for (const s of [-1, 1]) f.plate(w * 0.46, h + 0.01, 0.01, x + s * (w * 0.76 + 0.008), y - 0.005, z, c); f.box(w + 0.03, 0.01, 0.022, x, y - 0.018, z + 0.008, CREAM);
}
/** Porche en plein cintre plaqué sur une façade : large de 2 r, naissance de l'arc à `s` */
export function archway(r: number, s: number): THREE.BufferGeometry {
  const q = new THREE.Shape(); q.moveTo(-r, 0); q.lineTo(r, 0); q.lineTo(r, s); q.absarc(0, s, r, 0, PI, false); q.lineTo(-r, 0); return new THREE.ShapeGeometry(q, 5);
}

// ---------- Époque moderne : le réveil ----------

/** Lits superposés, la tête contre le mur du fond ; `up` et `low` : la couverture d'un dormeur, ou rien (le lit est défait) */
function bunk(f: Lean, x: number, y: number, z: number, low: number | null, up: number | null) {
  for (const s of [-1, 1]) for (const d of [-0.1, 0.1]) f.shell('b', 0.009, 0.23, 0.009, x + s * 0.043, y, z + d, 0x6a7280);
  for (const [h, c] of [[0.03, low], [0.145, up]] as [number, number | null][]) {
    f.shell('b', 0.082, 0.02, 0.2, x, y + h, z, WHITE);
    if (c !== null) lying(f, x, y + h + 0.02, z + 0.004, -PI / 2, c); else { f.shell('b', 0.05, 0.012, 0.04, x, y + h + 0.02, z - 0.075, WHITE); f.shell('b', 0.075, 0.016, 0.07, x + 0.006, y + h + 0.02, z + 0.05, KHAKI, false, 0.12); }
  }
}
/** Lit de camp : le dormeur sous sa couverture, ou le lit défait */
function cot(f: Lean, x: number, y: number, z: number, cover: number | null) {
  f.shell('b', 0.09, 0.012, 0.21, x, y + 0.026, z, 0x6a7280); f.shell('b', 0.082, 0.014, 0.2, x, y + 0.036, z, WHITE); for (const d of [-0.098, 0.098]) f.shell('b', 0.088, d < 0 ? 0.085 : 0.06, 0.006, x, y, z + d, 0x6a7280);
  if (cover !== null) lying(f, x, y + 0.05, z + 0.004, -PI / 2, cover); else { f.shell('b', 0.05, 0.014, 0.04, x, y + 0.05, z - 0.075, WHITE); f.shell('b', 0.075, 0.016, 0.06, x + 0.006, y + 0.05, z + 0.06, KHAKI, false, 0.12); }
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN[v], S = still(K), zb = -0.95, zf = -0.39, zw = -0.68, zc = (zb + zf) / 2, W = 1.78, SHUT = dk(T.roof, 0.9);
  // la cour : le sable ratissé, ses lignes blanches, l'allée du portail
  f.box(W + 0.12, 0.006, 0.98, 0, -0.009, 0.1, T.ground); f.box(0.5, 0.006, 0.34, 0.36, -0.009, 0.76, T.ground);
  for (const z of [-0.02, 0.2]) strip(f, -0.36, z + 0.045, 0.84, 0.008, WHITE); for (let k = 0; k < 9; k++) strip(f, -0.86 + k * 0.2 + (H(k, 3) - 0.5) * 0.1, -0.26 + H(k, 4) * 0.7, 0.07, 0.03, dk(T.ground, 0.92), H(k, 5));
  // le corps de logis : le rez-de-chaussée et ses fenêtres à volets, puis en retrait l'étage, dont le dortoir donne sur la terrasse
  f.box(W, 0.26, 0.56, 0, 0, zc, T.wall); f.box(W + 0.03, 0.03, 0.59, 0, 0, zc, 0xb0a890); f.box(W + 0.04, 0.026, 0.6, 0, 0.26, zc, CREAM);
  for (const s of [-1, 1]) for (const d of [0.3, 0.5, 0.7]) shutters(f, s * d + s * 0.02, 0.09, zf + 0.002, 0.07, 0.1, SHUT, d !== 0.5);
  f.box(W, 0.3, zw - zb, 0, 0.286, (zb + zw) / 2, T.wall);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) { const x = s * (0.28 + k * 0.17); f.plate(0.12, 0.235, 0.004, x, 0.288, zw + 0.002, 0xffdf9c, true); for (const d of [-0.06, 0, 0.06]) f.plate(0.008, 0.24, 0.006, x + d, 0.288, zw + 0.003, CREAM); f.plate(0.13, 0.008, 0.008, x, 0.52, zw + 0.003, CREAM); }
    f.add(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6).rotateZ(PI / 2), s * 0.54, 0.562, zw + 0.024, TEAM_A);
    for (const y of [0.322, 0.352]) f.box(0.7, 0.006, 0.006, s * 0.54, y, zf - 0.004, IRON); for (let k = 0; k < 8; k++) f.shell('tb', 0.005, 0.068, 0.005, s * (0.2 + k * 0.097), 0.286, zf - 0.004, IRON); for (const y of [0.322, 0.352]) f.box(0.006, 0.006, zf - zw, s * (W / 2 - 0.004), y, (zf + zw) / 2, IRON);
  }
  tiledRoof(p, 0, 0.598, (zb + zw) / 2, W + 0.04, zw - zb + 0.05, 0.13, T.roof, T.wall, 0, 3, 0.03);
  for (const x of [-0.62, 0.66]) { f.box(0.07, 0.15, 0.07, x, 0.63, -0.86, 0xb8785a); f.box(0.084, 0.014, 0.084, x, 0.78, -0.86, CREAM); } K.smoke(0.66, 0.82, -0.86, 0);
  // le derrière et les flancs : fenêtres, porte de service, bûches, tuyau
  { const g = f.sub(0, zb, PI); for (const x of [-0.7, -0.42, 0.42, 0.7]) { shutters(g, x, 0.09, 0.002, 0.07, 0.1, SHUT, x > 0); shutters(g, x, 0.38, 0.002, 0.07, 0.1, SHUT); } g.plate(0.11, 0.2, 0.008, 0, 0, 0.024, SHUT); for (let k = 0; k < 5; k++) g.cyl(0.026, 0.026, 0.07, 6, -0.24 + k * 0.03 + 0.03, 0, 0.03, [OLIVE, OLIVED][k % 2]); }
  for (const s of [-1, 1]) { const g = f.sub(s * W / 2, zc, s * PI / 2); shutters(g, 0, 0.09, 0.002, 0.07, 0.1, SHUT); shutters(g, s * 0.14, 0.38, 0.002, 0.07, 0.1, SHUT); }
  // le dortoir a sorti ses lits sur la terrasse : à gauche les dormeurs, et la bataille de polochons debout sur les lits
  const y1 = 0.286, bz = -0.555;
  bunk(f, -0.81, y1, bz, 0x8a9a6a, KHAKI); bunk(f, -0.68, y1, bz, null, 0x8a9a6a); for (const x of [-0.5, -0.31]) cot(f, x, y1, bz, null);
  { const a = folk(S, f, -0.48, bz + 0.03, PI / 2, 0x8ab4d8, { y: y1 + 0.05, legs: 0x8ab4d8, L: [-0.02, y1 + 0.18, 0.05], R: [0.03, y1 + 0.18, 0.05] }); a.box(0.08, 0.06, 0.03, 0, y1 + 0.15, 0.075, WHITE);
    folk(K, f, -0.31, bz + 0.03, -PI / 2, 0xe8a0a8, { y: y1 + 0.05, legs: 0xe8a0a8, L: [-0.05, y1 + 0.16, 0.03], R: [0.04, y1 + 0.26, 0.01], work: { s: 1, amp: 0.75, freq: 1.1, tool: (h, q) => h.box(0.05, 0.1, 0.035, q[0], q[1] + 0.01, q[2], WHITE) } });
    for (let k = 0; k < 10; k++) f.shell('b', 0.018, 0.004, 0.008, -0.6 + H(k, 11) * 0.42, k % 3 ? y1 + 0.002 : 0.002, zf + (k % 3 ? -0.02 - H(k, 12) * 0.06 : 0.03 + H(k, 12) * 0.05), WHITE, false, 0, H(k, 13) * 3); }
  // à droite les dormeurs, celui qui s'étire au pied de son lit, et le lit au carré
  cot(f, 0.29, y1, bz, 0x8a9a6a); bunk(f, 0.42, y1, bz, 0x8a9a6a, KHAKI); cot(f, 0.55, y1, bz, null); cot(f, 0.7, y1, bz, KHAKI); bunk(f, 0.82, y1, bz, null, 0x8a9a6a);
  folk(S, f, 0.61, -0.46, 0.2, 0xf2ead6, { y: y1, legs: 0x8ab4d8, L: [-0.07, y1 + 0.2, 0], R: [0.07, y1 + 0.2, 0] });

  // la tour de l'horloge : le porche ouvert, l'écu, six heures pile, la terrasse
  const TY = 0.86, tz = -0.66, tf = tz + 0.3;
  f.box(0.36, TY, 0.6, 0, 0, tz, T.wall); f.box(0.39, 0.035, 0.63, 0, 0, tz, 0xb0a890); for (const s of [-1, 1]) for (let k = 0; k < 8; k++) f.plate(k % 2 ? 0.035 : 0.05, 0.05, 0.006, s * (0.18 - (k % 2 ? 0.0175 : 0.025)), 0.05 + k * 0.1, tf, CREAM);
  f.add(archway(0.105, 0.17), 0, 0, tf + 0.003, CREAM); f.add(archway(0.085, 0.16), 0, 0, tf + 0.006, 0xffd890, true); for (const s of [-1, 1]) f.box(0.012, 0.18, 0.08, s * 0.09, 0, tf + 0.045, SHUT, false, 0, s * 0.35);
  f.box(0.4, 0.02, 0.63, 0, 0.3, tz, CREAM); f.box(0.13, 0.13, 0.008, 0, 0.36, tf + 0.004, TEAM_EMBLEM); f.plate(0.15, 0.15, 0.004, 0, 0.35, tf, GOLD);
  f.add(new THREE.CircleGeometry(0.1, 16), 0, 0.68, tf + 0.003, GOLD); f.add(new THREE.CircleGeometry(0.084, 16), 0, 0.68, tf + 0.006, 0xfffaec, true);
  f.plate(0.012, 0.066, 0.004, 0, 0.68, tf + 0.008, DARK); f.plate(0.014, 0.05, 0.004, 0, 0.632, tf + 0.008, DARK); for (let k = 0; k < 4; k++) f.plate(0.01, 0.01, 0.003, Math.sin(k * PI / 2) * 0.07, 0.675 + Math.cos(k * PI / 2) * 0.07, tf + 0.007, RED);
  for (const s of [-1, 1]) { const g = f.sub(s * 0.18, tz, s * PI / 2); shutters(g, s * -0.12, 0.64, 0.002, 0.08, 0.11, SHUT); shutters(g, s * -0.17, 0.4, 0.002, 0.06, 0.1, SHUT); }
  f.box(0.42, 0.03, 0.64, 0, TY, tz, CREAM); for (const s of [-1, 1]) f.box(0.02, 0.05, 0.64, s * 0.2, TY + 0.03, tz, T.wall); f.box(0.42, 0.05, 0.02, 0, TY + 0.03, tz - 0.31, T.wall); for (const s of [-1, 1]) f.box(0.13, 0.05, 0.02, s * 0.145, TY + 0.03, tz + 0.31, T.wall);
  // le clairon géant sur sa fourche : le pavillon par-dessus le parapet, et le clairon cramoisi qui souffle dedans
  { const y = TY + 0.03, h = 0.155, g = f.sub(0, tz);
    g.add(new THREE.CylinderGeometry(0.115, 0.026, 0.17, 10, 1, true).rotateX(PI / 2), 0, y + h, 0.37, GOLD); g.add(new THREE.CylinderGeometry(0.112, 0.024, 0.168, 10, 1, true).scale(-1, 1, 1).rotateX(PI / 2), 0, y + h, 0.372, dk(GOLD, 0.75)); g.add(new THREE.TorusGeometry(0.115, 0.008, 4, 12), 0, y + h, 0.455, 0xf6d878);
    g.tube([0, y + h, -0.06], [0, y + h, 0.3], 0.016, GOLD, false, 6); for (const [r, d] of [[0.045, 0.1], [0.045, 0.17]]) g.add(new THREE.TorusGeometry(r, 0.009, 4, 10).rotateY(PI / 2).scale(1, 1, 1.5), 0, y + h - 0.04, d, GOLD);
    for (const s of [-1, 1]) g.tube([s * 0.06, y, 0.22], [0, y + h - 0.02, 0.22], 0.007, C.darkwood, false, 4); g.cyl(0.02, 0.014, 0.012, 8, 0, y + h - 0.006, -0.075, GOLD);
    const b = soldier(S, g, 0, -0.105, 0, { y, skin: 0xe88a70, L: [-0.03, y + h - 0.01, 0.075], R: [0.03, y + h - 0.01, 0.075] }); for (const s of [-1, 1]) b.shell('b', 0.014, 0.014, 0.014, s * 0.017, y + 0.146, 0.012, 0xe05a4a); }

  // la section qui saute en mesure, bras en l'air ; le dernier du rang saute à contretemps, le casque sur les yeux
  for (let k = 0; k < 8; k++) {
    const x = -0.72 + (k % 4) * 0.22 + (k > 3 ? 0.06 : 0), z = k > 3 ? -0.05 : 0.18, odd = k === 3;
    const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]), n = soldier(S, g, x, z, 0, odd ? { beret: false, hat: 'helmet', hatColor: OLIVED, body: WHITE } : { body: WHITE, L: [-0.075, 0.2, 0], R: [0.075, 0.2, 0] }); if (odd) n.ball(0.026, 0, 0.17, 0.003, OLIVED, false, 1, 0.8, 1); };
    if (K.fan) K.fan(draw, f.w(x, 0, z), [0, 1, 0], 0, 0.8, odd ? 1.5 : 0, 0.05); else draw(p);
  }
  // le sergent sur sa caisse, moustache et chronomètre, le doigt vers le retardataire
  f.box(0.11, 0.05, 0.09, -0.32, 0, 0.5, C.wood); f.box(0.112, 0.008, 0.092, -0.32, 0.02, 0.5, C.darkwood);
  { const g = f.sub(-0.32, 0.5, PI - 0.5, 1.18), n = soldier(K, g, 0, 0, 0, { y: 0.043, L: [-0.06, 0.13, 0.05], R: [0.07, 0.2, 0.05], work: { s: 1, amp: 0.35, freq: 0.8 }, beard: [0x4a2a18, 0.008, 0.034] }); n.cyl(0.013, 0.013, 0.006, 8, -0.06, 0.138, 0.055, GOLD); for (const s of [-1, 1]) n.shell('b', 0.018, 0.006, 0.026, s * 0.03, 0.182, 0, GOLD); }
  // le retardataire : pyjama rayé, bonnet de nuit, ours sous le bras, bottes à la main, une pantoufle perdue en route
  { const x = 0.24, z = -0.1, n = folk(S, f, x, z, 0.35, 0xf4f0fa, { step: 0.035, legs: 0x7a9ad0, hat: 'cone', hatColor: 0x7a9ad0, L: [-0.05, 0.1, 0.05], R: [0.06, 0.11, 0.045] });
    for (const d of [-0.018, 0, 0.018]) n.plate(0.007, 0.07, 0.003, d, 0.07, 0.018, 0x7a9ad0); n.box(0.03, 0.036, 0.026, -0.055, 0.078, 0.02, 0xa87040); n.box(0.026, 0.024, 0.024, -0.055, 0.112, 0.022, 0xa87040);
    for (const d of [0.052, 0.078]) { n.box(0.018, 0.045, 0.018, d, 0.052, 0.05, DARK); n.box(0.018, 0.014, 0.034, d, 0.05, 0.058, DARK); } f.box(0.02, 0.014, 0.04, 0.1, 0, -0.27, 0x7a9ad0, false, 0, 0.6); f.box(0.024, 0.01, 0.01, 0.1, 0.014, -0.262, RED, false, 0, 0.6); }

  // le mât des couleurs et les deux hommes qui hissent ; le chien de la section, qui chante avec le clairon
  mast(f, -0.86, 0.48, 0.86); { f.tube([-0.85, 0.12, 0.49], [-0.848, 0.82, 0.485], 0.002, WHITE, false, 3); soldier(K, f, -0.81, 0.55, -2.5, { L: [-0.012, 0.14, 0.055], R: [0.012, 0.19, 0.055], work: { s: 1, amp: 0.3, freq: 0.7 } }); soldier(S, f, -0.7, 0.56, -2.1, { R: [0.024, 0.166, 0.024] }); }
  hound(f, 0.62, -0.02, 0.4, 0x9a6a3c); { const g = f.sub(0.62, -0.02, 0.4); g.add(new THREE.BoxGeometry(0.03, 0.016, 0.016), 0.062, 0.098, 0, dk(0x9a6a3c, 0.75), false, 0.9); }
  // la jeep, la guérite rayée et sa sentinelle qui dort debout, la barrière levée
  jeep(f, 0.72, 0.3, -0.5, OLIVE);
  { const g = f.sub(0.76, 0.76, -0.2); g.box(0.15, 0.02, 0.15, 0, 0, 0, 0xb0a890); g.shell('f', 0.13, 0.25, 0.13, 0, 0.02, 0, WHITE); for (let k = 0; k < 4; k++) g.shell('ftb', 0.133, 0.032, 0.133, 0, 0.03 + k * 0.064, 0, TEAM_A); g.shell('bd', 0.12, 0.24, 0.004, 0, 0.022, -0.055, dk(CREAM, 0.7));
    g.add(new THREE.ConeGeometry(0.115, 0.08, 4).rotateY(PI / 4), 0, 0.31, 0, T.roof); g.ball(0.012, 0, 0.36, 0, GOLD); const n = folk(S, g, 0, 0.035, 0, OLIVE, { y: 0.02, legs: OLIVED, hat: 'helmet', hatColor: OLIVED, L: [-0.01, 0.12, 0.05], R: [0.012, 0.11, 0.05] }); n.box(0.008, 0.16, 0.008, 0, 0.02, 0.05, C.darkwood); n.ball(0.012, 0.022, 0.165, 0.026, 0xbfe4f4, false, 1, 1, 1, 0); }
  f.box(0.04, 0.09, 0.04, 0.6, 0, 0.88, DARK); { const g = f.sub(0.6, 0.88); for (let k = 0; k < 6; k++) g.add(new THREE.BoxGeometry(0.075, 0.014, 0.012).translate(-0.04 - k * 0.075, 0, 0), 0, 0.08, 0.026, k % 2 ? RED : WHITE, false, -0.5); g.box(0.05, 0.04, 0.02, 0.045, 0.045, 0.026, DARK); }
  // la lisière : la haie taillée, les bottes en rang sous les fenêtres, les réverbères, l'arbre, les fleurs, le banc
  f.box(0.8, 0.075, 0.07, -0.44, 0, 0.92, 0x6f9450); for (const x of [-0.82, -0.05]) f.ball(0.055, x, 0.1, 0.92, 0x7fa65a);
  for (const x of [-0.5, 0.62]) for (let k = 0; k < 5; k++) { f.box(0.014, 0.034, 0.014, x - 0.09 + k * 0.045, 0, zf + 0.05, DARK); f.box(0.014, 0.012, 0.028, x - 0.09 + k * 0.045, 0, zf + 0.057, DARK); }
  lampPost(f, -0.9, 0.0, 0.36, OLIVED); lampPost(f, 0.05, 0.86, 0.36, OLIVED); tree(f, -0.9, 0.76, 0.8); tree(f, 0.9, -0.3, 0.65, 0x7aa850);
  f.box(0.2, 0.012, 0.05, -0.36, 0.045, 0.74, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.045, 0.045, -0.36 + s * 0.08, 0, 0.74, IRON); f.box(0.05, 0.05, 0.03, -0.32, 0.057, 0.74, OLIVED); flowers(f, -0.46, 0.085, 0.9, 7, 0.7, 9);
}
/** De loin : le logis, le dortoir éclairé, la tour et son clairon, la section */
function far4(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN[v];
  f.box(1.9, 0.006, 0.98, 0, -0.009, 0.1, T.ground); f.box(0.5, 0.006, 0.34, 0.36, -0.009, 0.76, T.ground); f.box(1.78, 0.286, 0.56, 0, 0, -0.67, T.wall); for (const s of [-1, 1]) for (const d of [0.32, 0.52, 0.72]) f.plate(0.07, 0.1, 0.004, s * d, 0.09, -0.388, LIT, true);
  f.box(1.78, 0.3, 0.27, 0, 0.286, -0.815, T.wall); for (const s of [-1, 1]) f.plate(0.66, 0.235, 0.004, s * 0.54, 0.288, -0.678, 0xffdf9c, true); for (const [x, h] of [[-0.81, 0.2], [-0.68, 0.2], [-0.5, 0.05], [-0.31, 0.05], [0.29, 0.07], [0.42, 0.2], [0.55, 0.05], [0.7, 0.07], [0.82, 0.2]]) f.box(0.085, h, 0.2, x, 0.286, -0.555, h === 0.05 ? WHITE : 0x8a9a6a); for (const s of [-1, 1]) f.box(0.7, 0.012, 0.008, s * 0.54, 0.345, -0.394, IRON); blob(f, -0.47, -0.52, 0.34, 0x8ab4d8); blob(f, -0.31, -0.52, 0.34, 0xe8a0a8);
  f.gable(1.86, 0.15, 0.37, 0, 0.586, -0.815, T.roof); f.box(0.36, 0.86, 0.6, 0, 0, -0.66, T.wall); f.box(0.42, 0.07, 0.64, 0, 0.86, -0.66, CREAM); f.add(new THREE.CircleGeometry(0.09, 10), 0, 0.68, -0.355, 0xfffaec, true); f.plate(0.17, 0.24, 0.004, 0, 0, -0.358, 0xffd890, true); f.box(0.13, 0.13, 0.01, 0, 0.36, -0.355, TEAM_EMBLEM);
  f.add(new THREE.CylinderGeometry(0.115, 0.026, 0.17, 8).rotateX(PI / 2), 0, 1.045, -0.29, GOLD); f.box(0.03, 0.03, 0.36, 0, 1.03, -0.56, GOLD); blob(f, 0, -0.77, 0.95, OLIVE);
  for (let k = 0; k < 8; k++) blob(f, -0.72 + (k % 4) * 0.22 + (k > 3 ? 0.06 : 0), k > 3 ? -0.05 : 0.18, 0.05, WHITE); blob(f, -0.32, 0.5, 0.09, OLIVE);
  f.box(0.012, 0.86, 0.012, -0.86, 0, 0.48, 0xe4e2da); f.box(0.24, 0.14, 0.006, -0.735, 0.73, 0.48, TEAM_FLAG); { const g = f.sub(0.72, 0.3, -0.5); g.box(0.15, 0.09, 0.3, 0, 0.03, 0, OLIVE); } { const g = f.sub(0.76, 0.76, -0.2); g.box(0.13, 0.27, 0.13, 0, 0, 0, TEAM_A); g.cone(0.115, 0.08, 4, 0, 0.27, 0, T.roof); }
  f.box(0.8, 0.075, 0.07, -0.44, 0, 0.92, 0x6f9450); for (const [x, z, s] of [[-0.9, 0.76, 0.8], [0.9, -0.3, 0.65]]) { f.box(0.03, 0.14, 0.03, x, 0, z, C.darkwood); f.ball(0.12 * s, x, 0.24 * s, z, LEAF); }
}

// ---------- Âge futuriste : la tortue ----------

/** La ville de garnison du futur, une ménagerie mécanique : la coque, la tôle peinte, la lumière */
export const TOWN5 = [
  { hull: 0xe6e4d6, paint: 0x7d9660, joint: 0x3c4436, neon: 0x7affb0, ground: 0xd2d2c4 },
  { hull: 0xe2e6e8, paint: 0x6c8ca4, joint: 0x38424c, neon: 0x5ae0ff, ground: 0xccd0d2 },
  { hull: 0xeae0d0, paint: 0xb08454, joint: 0x453a30, neon: 0xffc05a, ground: 0xd6cebe },
];
/** Soldat du futur : combinaison claire, béret à nos couleurs */
export const SUIT = 0xdde0d0, SUITD = 0x5a6450;
export const trooper = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { body?: number; beret?: boolean } = {}) => soldier(K, f, x, z, ry, { body: SUIT, legs: SUITD, ...o });
/** Facette plane : un polygone convexe (repère de `f`), vu du côté où ses points tournent à l'envers des aiguilles */
export function facet(f: Lean, pts: V3[], c: number, glow: Glow = false) {
  const w = pts.map((q) => f.w(...q)), t: number[] = []; for (let k = 1; k < w.length - 1; k++) t.push(...w[0], ...w[k], ...w[k + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t), 3)); f.p.add(g, 0, 0, 0, c, 0, glow);
}
export const mid = (q: V3[]): V3 => [0, 1, 2].map((i) => q.reduce((s, a) => s + a[i], 0) / q.length) as V3;
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Écaille bombée posée sur quatre coins : `lift` au-dessus d'eux, réduite de `k` ; rend son milieu et sa normale */
export function scute(f: Lean, q: V3[], lift: number, k: number, c: number, glow: Glow = false): [V3, THREE.Vector3] {
  const m = mid(q), n = new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])).cross(new THREE.Vector3(...q[q.length - 1]).sub(new THREE.Vector3(...q[0]))).normalize();
  const lo = q.map((a) => mix(m, a, k)), hi = q.map((a) => mix(m, a, k * 0.82)).map((a) => [a[0] + n.x * lift, a[1] + n.y * lift, a[2] + n.z * lift] as V3);
  facet(f, hi, c, glow); for (let i = 0; i < q.length; i++) { const e = (i + 1) % q.length; facet(f, [lo[i], lo[e], hi[e], hi[i]], typeof glow === 'string' ? c : dk(c, 0.86)); }
  return [[m[0] + n.x * lift, m[1] + n.y * lift, m[2] + n.z * lift], n];
}
/** Pièce ronde plaquée sur une facette (`at` et `n` : ce que rend `scute`) */
export function boss(f: Lean, at: V3, n: THREE.Vector3, r: number, seg: number, c: number, glow: Glow = false, up = 0.003) {
  f.add(new THREE.CircleGeometry(r, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)), at[0] + n.x * up, at[1] + n.y * up, at[2] + n.z * up, c, glow);
}
/** Tronçon d'une bête : anneaux à `seg` pans perpendiculaires à z (milieu x, y, z, demi-largeur, demi-hauteur), reliés par des facettes ; `c` : la couleur du pan k entre les anneaux i et i + 1 ; les deux bouts sont fermés. Rend les quatre coins d'un pan */
export function loft(f: Lean, rings: [number, number, number, number, number][], seg: number, c: (i: number, k: number) => number, turn = 0): (i: number, k: number) => V3[] {
  const at = (r: [number, number, number, number, number], k: number): V3 => { const a = ((k + 0.5) / seg) * PI * 2 + turn; return [r[0] + Math.sin(a) * r[3], r[1] + Math.cos(a) * r[4], r[2]]; };
  const pan = (i: number, k: number) => [at(rings[i], k + 1), at(rings[i], k), at(rings[i + 1], k), at(rings[i + 1], k + 1)];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) facet(f, pan(i, k), c(i, k));
  const ks = Array.from({ length: seg }, (_, k) => k), n = rings.length - 1; facet(f, ks.map((k) => at(rings[0], k)), c(0, 0)); facet(f, ks.map((k) => at(rings[n], seg - 1 - k)), c(n - 1, 0));
  return pan;
}
/** Patte de métal : la cuisse, le genou éclairé, le pied et ses ongles, tournée vers (sin a, cos a) */
function leg(f: Lean, x: number, z: number, a: number, T: (typeof TOWN5)[0]) {
  const g = f.sub(x, z, a);
  g.tube([0, 0.3, -0.06], [0, 0.15, 0.03], 0.085, T.hull, false, 8); g.ball(0.085, 0, 0.15, 0.03, T.joint, false, 1, 0.8, 1); g.wall(0.092, 0.092, 0.012, 9, 0, 0.145, 0.03, T.neon, 'neon'); g.cup(0.075, 0.1, 0.12, 8, 0, 0.014, 0.03, T.hull);
  for (const d of [-0.05, 0, 0.05]) g.box(0.03, 0.03, 0.04, d, 0.014, 0.12 - Math.abs(d) * 0.4, T.joint);
  g.cyl(0.15, 0.15, 0.012, 12, 0, 0, 0.03, T.joint); g.add(new THREE.RingGeometry(0.118, 0.134, 14).rotateX(-PI / 2), 0, 0.014, 0.03, T.neon, 'neon');
}
const A5 = 0.54, B5 = 0.64, Y5 = 0.27, H5 = 0.46, TH = [0.3, 0.66, 1.04, 1.44];
/** Un point de la carapace : `t` du sommet au bord, `a` autour (0 : vers la tête) */
const dome = (t: number, a: number, k = 1): V3 => [A5 * k * Math.sin(t) * Math.sin(a), Y5 + H5 * k * Math.pow(Math.max(0, Math.cos(t)), 0.86), B5 * k * Math.sin(t) * Math.cos(a)];
/** Les quatre coins d'une écaille : rang r, place k (sur dix) */
const plateAt = (r: number, k: number): V3[] => { const a = (k * PI) / 5, b = ((k + 1) * PI) / 5; return [dome(TH[r + 1], a), dome(TH[r + 1], b), dome(TH[r], b), dome(TH[r], a)]; };
/** La tête de la tortue : le cou, le béret, les yeux qui luisent, le bec ; dessinée dans le repère de la bête */
function turtleHead(g: Lean, T: (typeof TOWN5)[0]) {
  g.tube([0, 0.33, 0.5], [0, 0.44, 0.72], 0.075, T.hull, false, 8); for (const t of [0.3, 0.65]) g.add(new THREE.TorusGeometry(0.076, 0.009, 4, 9).rotateX(-0.46), 0, 0.33 + 0.11 * t, 0.5 + 0.22 * t, T.joint);
  g.ball(0.15, 0, 0.5, 0.8, T.hull, false, 0.92, 0.82, 1.08, 1); g.box(0.15, 0.045, 0.1, 0, 0.405, 0.885, dk(T.hull, 0.9)); g.shell('b', 0.12, 0.012, 0.012, 0, 0.445, 0.946, T.joint);
  for (const s of [-1, 1]) { g.ball(0.05, s * 0.095, 0.535, 0.885, WHITE, false, 1, 1.15, 0.8, 1); g.add(new THREE.CircleGeometry(0.03, 10), s * 0.1, 0.535, 0.929, T.neon, 'neon', 0, 0, s * 0.25); g.add(new THREE.CircleGeometry(0.014, 8), s * 0.099, 0.53, 0.933, DARK, false, 0, 0, s * 0.25); g.box(0.075, 0.016, 0.05, s * 0.097, 0.582, 0.892, T.paint, false, s * 0.22); }
  g.cyl(0.125, 0.12, 0.026, 12, 0, 0.592, 0.77, team(TEAM_A, 0.75)); g.add(new THREE.SphereGeometry(0.165, 12, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.42, 0.95).rotateZ(-0.16), 0.02, 0.612, 0.76, TEAM_A); g.ball(0.022, 0.055, 0.63, 0.905, GOLD);
}
/** Petite tortue nettoyeuse, tournée vers +z local */
function hatchling(f: Lean, x: number, z: number, ry: number, T: (typeof TOWN5)[0]) {
  const g = f.sub(x, z, ry); g.add(new THREE.SphereGeometry(0.075, 8, 2, 0, PI * 2, 0, PI / 2).scale(0.9, 0.75, 1), 0, 0.022, 0, T.paint); g.cup(0.074, 0.07, 0.014, 8, 0, 0.012, 0, T.hull);
  g.ball(0.03, 0, 0.05, 0.095, T.hull); for (const s of [-1, 1]) { g.plate(0.01, 0.012, 0.004, s * 0.012, 0.052, 0.124, T.neon, 'neon'); for (const d of [-0.04, 0.045]) g.box(0.024, 0.02, 0.026, s * 0.06, 0, d, T.joint); }
}
/** Salade géante : des feuilles en rosette */
function lettuce(f: Lean, x: number, y: number, z: number, r: number) {
  for (let k = 0; k < 9; k++) { const a = k * 2.4, d = k < 6 ? r * 0.62 : r * 0.25; f.ball(r * (k < 6 ? 0.55 : 0.48), x + Math.sin(a) * d, y + r * (k < 6 ? 0.42 : 0.72), z + Math.cos(a) * d, [0x74b84a, 0x8ccc5a, 0xa6dc70][k % 3], false, 1, 0.85, 1); }
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN5[v], S = still(K), t = f.sub(0.14, -0.2, -0.5);
  // la place : la dalle claire du devant, sa ligne de lumière, le pré où la tortue s'est garée, les traces de ses pas
  f.box(1.86, 0.006, 0.62, 0, -0.009, 0.62, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.32, T.neon, 'neon'); for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) strip(f, x, 0.62, 0.005, 0.6, dk(T.ground, 0.88));
  // les pattes sur leurs disques de charge, le ventre, la jupe de la carapace
  for (const [x, z, a] of [[-0.42, 0.42, -0.5], [0.42, 0.42, 0.5], [-0.4, -0.42, -2.5], [0.4, -0.42, 2.5]]) leg(t, x, z, a, T);
  t.add(new THREE.CylinderGeometry(1, 0.78, 0.09, 20).scale(A5 * 0.97, 1, B5 * 0.97), 0, 0.225, 0, T.hull); t.add(new THREE.CylinderGeometry(1.05, 1.05, 0.03, 20).scale(A5, 1, B5), 0, 0.282, 0, T.joint); t.add(new THREE.CylinderGeometry(1.056, 1.056, 0.01, 20, 1, true).scale(A5, 1, B5), 0, 0.282, 0, T.neon, 'neon');
  // la carapace : trois rangs d'écailles, un dortoir par écaille, son hublot allumé
  t.add(new THREE.SphereGeometry(1, 10, 5, 0, PI * 2, 0, PI / 2).rotateY(PI / 10 * 0).scale(A5 * 0.965, H5 * 0.965, B5 * 0.965), 0, Y5, 0, T.joint);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) {
    if (r === 2 && k === 2) continue; const open = r === 1 && (k === 1 || k === 3);
    const [at, n] = scute(t, plateAt(r, k), open ? 0.012 : 0.03, 0.95, open ? 0x4a4438 : dk(T.paint, 0.9 + ((k * 3 + r * 2) % 5) * 0.05)); if (open || r === 0) continue;
    const R = r === 2 ? 0.052 : 0.046, lit = (k * 7 + r * 3 + v) % 4 !== 0; boss(t, at, n, R * 1.32, 10, T.hull); boss(t, at, n, R, 10, lit ? LIT : 0x6a8aa0, lit, 0.005);
  }
  // deux écailles ouvertes comme des volets : un lit et son dormeur, et celui qui bâille
  for (const k of [1, 3]) {
    const q = plateAt(1, k), m = mid(q), a = ((k + 0.5) * PI) / 5, top = mid([q[2], q[3]]), g = t.sub(m[0], m[2], a);
    t.add(new THREE.BoxGeometry(0.2, 0.012, 0.17).translate(0, 0, 0.085).rotateX(-0.5).rotateY(a), top[0], top[1] + 0.03, top[2], T.paint); g.box(0.2, 0.014, 0.12, 0, m[1] - 0.075, 0.075, T.hull); g.plate(0.17, 0.13, 0.004, 0, m[1] - 0.055, 0.02, LIT, true);
    if (k === 1) { g.shell('b', 0.17, 0.02, 0.08, 0, m[1] - 0.061, 0.085, WHITE); lying(g, 0, m[1] - 0.041, 0.085, 0, T.paint); } else trooper(S, g, 0, 0.08, 0, { y: m[1] - 0.061, beret: false, body: 0x9ac0e0, L: [-0.065, m[1] + 0.12, 0.01], R: [0.05, m[1] + 0.085, 0.035] });
  }
  // la vigie au sommet : le chemin de ronde, le guetteur, le mât
  { const y = Y5 + H5 * 0.97; t.cyl(0.17, 0.2, 0.03, 10, 0, y - 0.012, 0, T.hull); t.wall(0.172, 0.172, 0.008, 10, 0, y, 0, T.neon, 'neon'); for (let k = 0; k < 10; k++) { const a = (k * PI) / 5; t.shell('tb', 0.006, 0.05, 0.006, Math.sin(a) * 0.158, y + 0.018, Math.cos(a) * 0.158, T.joint); } t.add(new THREE.TorusGeometry(0.158, 0.004, 3, 10).rotateX(PI / 2), 0, y + 0.068, 0, T.joint);
    const g = trooper(S, t, 0.03, 0.08, 0.5, { y: y + 0.018, L: [-0.02, y + 0.172, 0.04], R: [0.02, y + 0.172, 0.04] }); g.box(0.04, 0.018, 0.03, 0, y + 0.166, 0.045, DARK); g.plate(0.034, 0.012, 0.004, 0, y + 0.169, 0.062, T.neon, 'neon');
    const m = f.sub(t.X(-0.05, -0.05), t.Z(-0.05, -0.05)); m.cyl(0.007, 0.01, 0.46, 6, 0, y + 0.018, 0, T.hull); m.ball(0.016, 0, y + 0.49, 0, T.neon, 'neon'); m.box(0.26, 0.15, 0.005, 0.138, y + 0.31, 0, TEAM_FLAG); }
  // la porte du flanc : la rampe qui descend, ses bords allumés, le retour de garde
  { const q = plateAt(2, 2), m = mid(q); t.box(0.1, 0.19, 0.24, m[0] + 0.005, 0.29, m[2], T.hull); t.sub(m[0] + 0.057, m[2], PI / 2).plate(0.18, 0.16, 0.004, 0, 0.292, 0, 0xffd890, true); t.sub(m[0] + 0.058, m[2], PI / 2).plate(0.2, 0.01, 0.006, 0, 0.455, 0, T.neon, 'neon');
    const x0 = m[0] + 0.055, x1 = 0.93, L = Math.hypot(x1 - x0, 0.28), a = Math.atan2(0.28, x1 - x0); t.add(new THREE.BoxGeometry(L, 0.014, 0.18), (x0 + x1) / 2, 0.142, 0, T.hull, false, -a); for (const s of [-1, 1]) t.add(new THREE.BoxGeometry(L, 0.012, 0.01), (x0 + x1) / 2, 0.152, s * 0.09, T.neon, 'neon', -a);
    for (let k = 0; k < 6; k++) { const u = (k + 0.7) / 6.6; t.add(new THREE.BoxGeometry(0.008, 0.006, 0.15), x0 + (x1 - x0) * u, 0.292 - 0.28 * u, 0, T.joint, false, -a); }
    trooper(S, t, 0.68, 0.0, -PI / 2, { y: 0.162, step: 0.03, L: [-0.045, 0.24, 0.03] }); }
  // la tête, qui se penche vers la salade ; la queue et son feu rouge
  { const pv = t.w(0, 0.33, 0.5), ax: V3 = [Math.cos(t.ry), 0, -Math.sin(t.ry)]; turtleHead(t.on((K.swing ?? K.sway)(pv, ax, 0.1, 0.22), pv), T); }
  t.add(new THREE.ConeGeometry(0.05, 0.2, 6).rotateX(-PI / 2 - 0.25), 0, 0.24, -0.7, T.hull); t.ball(0.016, 0, 0.215, -0.8, 0xff4a4a, 'neon');
  // le hamac tendu sous le cou, entre les deux pattes de devant
  for (const s of [-1, 1]) t.tube([s * 0.35, 0.2, 0.44], [s * 0.13, 0.115, 0.52], 0.003, KHAKI, false, 3); t.add(new THREE.CylinderGeometry(0.1, 0.1, 0.27, 7, 1, true, PI * 0.72, PI * 0.56).rotateZ(PI / 2).scale(1, 0.7, 0.8), 0, 0.16, 0.52, KHAKI); lying(t, 0, 0.098, 0.52, 0, T.paint);

  // la corvée de salade : le chariot flottant, celui qui tend une feuille au bout de sa fourche
  { const g = f.sub(-0.66, 0.72, 0.5); g.box(0.24, 0.03, 0.2, 0, 0.045, 0, T.hull); g.box(0.2, 0.012, 0.16, 0, 0.026, 0, T.neon, 'neon'); lettuce(g, 0, 0.07, 0, 0.13); for (const s of [-1, 1]) g.tube([s * 0.09, 0.06, -0.1], [s * 0.07, 0.13, -0.16], 0.005, T.joint, false, 4);
    trooper(S, g, 0, -0.215, 0, { L: [-0.05, 0.135, 0.05], R: [0.05, 0.135, 0.05], step: 0.03 }); }
  { const h = t.w(0, 0, 1.0); trooper(K, f, -0.34, 0.86, Math.atan2(h[0] + 0.34, h[2] - 0.86), { L: [-0.01, 0.14, 0.05], R: [0.03, 0.19, 0.06], work: { s: 1, amp: 0.16, freq: 0.5, tool: (q, m) => { q.tube([m[0] - 0.02, m[1] - 0.05, m[2] - 0.03], [m[0] + 0.02, m[1] + 0.11, m[2] + 0.05], 0.005, C.wood, false, 4); q.ball(0.045, m[0] + 0.022, m[1] + 0.13, m[2] + 0.055, 0x8ccc5a, false, 1, 0.45, 1); } } }); }
  // la leçon : la section fait la tortue, six boucliers en toit, derrière le sergent
  { const g = f.sub(0.47, 0.64, -0.25);
    const draw = (q: Parts) => { const n = g.on(q, [0, 0, 0]); for (let k = 0; k < 6; k++) { const x = -0.075 + (k % 2) * 0.15, z = -0.15 + Math.floor(k / 2) * 0.14; trooper(S, n, x, z, 0, { beret: false, step: k % 2 ? 0.026 : -0.026, L: [-0.028, 0.19, 0.01], R: [0.028, 0.19, 0.01] }); n.add(new THREE.BoxGeometry(0.142, 0.012, 0.132), x, 0.214 + (k % 2) * 0.004, z, k % 3 === 1 ? TEAM_EMBLEM : TEAM_A, false, (k % 2 ? -1 : 1) * 0.12, 0.05); }
      for (const s of [-1, 1]) n.box(0.132, 0.13, 0.012, s * 0.073, 0.055, 0.172, s > 0 ? TEAM_EMBLEM : TEAM_A); n.box(0.03, 0.024, 0.016, -0.02, 0.196, 0.16, 0xc89870); };
    if (K.fan) K.fan(draw, g.w(0, 0, 0), [0, 1, 0], 0, 0.9, 0, 0.018); else draw(p);
    trooper(K, g, 0.02, 0.33, PI, { L: [-0.05, 0.1, 0.04], R: [0.05, 0.2, 0.03], work: { s: 1, amp: 0.4, freq: 0.9 }, beard: [0x4a2a18, 0.008, 0.032] }); }
  // la petite tortue nettoyeuse, celui qui astique une écaille au bout de sa corde, les bornes, les massifs
  hatchling(f, 0.0, 0.56, -0.9, T); { const g = f.sub(0.0, 0.56, -0.9); for (let k = 0; k < 4; k++) mark(g, 0, -0.14 - k * 0.07, 0.05, 0.035, dk(T.ground, 1.06), -0.001); }
  { const m = dome(1.2, -0.95, 1.14), a = -0.95; const g = t.sub(m[0], m[2], a + PI); trooper(K, g, 0, 0, 0, { y: 0.34, L: [-0.05, 0.5, 0.05], R: [0.04, 0.46, 0.07], work: { s: 1, amp: 0.5, freq: 1.2, tool: (q, h) => q.box(0.05, 0.02, 0.026, h[0], h[1], h[2] + 0.014, GOLD) } }); const s = dome(0.36, -0.95, 1.02); t.tube([m[0], 0.46, m[2]], s, 0.0035, WHITE, false, 3); }
  for (const x of [-0.9, 0.9]) { f.cyl(0.02, 0.026, 0.2, 7, x, 0, 0.4, T.hull); f.wall(0.021, 0.021, 0.03, 7, x, 0.15, 0.4, T.neon, 'neon'); f.ball(0.024, x, 0.2, 0.4, T.joint, false, 1, 0.5, 1); }
  f.box(0.34, 0.05, 0.09, 0.72, 0, 0.93, T.hull); f.box(0.342, 0.008, 0.092, 0.72, 0.034, 0.93, T.neon, 'neon'); for (let k = 0; k < 4; k++) f.ball(0.042, 0.6 + k * 0.08, 0.07, 0.93, [0x6aa85a, 0x7ab868][k % 2], false, 1, 0.8, 1); flowers(f, 0.72, 0.1, 0.94, 4, 0.28, 5);
  tree(f, -0.84, -0.72, 0.9, 0x7ab868); tree(f, 0.86, -0.8, 0.7, 0x6aa85a); for (const [x, z, a, k] of [[-0.8, -0.1, 0.4, 1], [-0.66, -0.34, 0.6, -1], [-0.88, 0.12, 0.3, -1]]) { const g = f.sub(x, z, a); g.add(new THREE.CircleGeometry(0.075, 9).rotateX(-PI / 2), k * 0.02, -0.006, 0, 0x8a8a5a); for (const d of [-0.04, 0, 0.04]) mark(g, d, 0.085, 0.02, 0.03, 0x8a8a5a, -0.006); }
}
/** De loin : la carapace et ses hublots, la tête au béret, la rampe, la section sous ses boucliers */
function far5(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN5[v], t = f.sub(0.14, -0.2, -0.5);
  f.box(1.86, 0.006, 0.62, 0, -0.009, 0.62, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.32, T.neon, 'neon');
  for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [-0.4, -0.42], [0.4, -0.42]]) { t.cup(0.08, 0.1, 0.26, 6, x, 0, z, T.hull); t.cyl(0.14, 0.14, 0.012, 8, x, 0, z, T.neon, 'neon'); }
  t.add(new THREE.CylinderGeometry(1.05, 0.82, 0.1, 12).scale(A5, 1, B5), 0, 0.235, 0, T.joint);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) { const c = plateAt(r, k); facet(t, c, dk(T.paint, 0.88 + ((k * 3 + r * 2) % 5) * 0.06)); if (r) { const m = mid(c), n = new THREE.Vector3(...c[1]).sub(new THREE.Vector3(...c[0])).cross(new THREE.Vector3(...c[3]).sub(new THREE.Vector3(...c[0]))).normalize(); boss(t, m, n, 0.056, 6, (k * 7 + r * 3 + v) % 4 ? LIT : T.hull, (k * 7 + r * 3 + v) % 4 !== 0, 0.006); } }
  const y = Y5 + H5; t.cyl(0.17, 0.2, 0.05, 8, 0, y - 0.03, 0, T.hull); { const m = f.sub(t.X(-0.05, -0.05), t.Z(-0.05, -0.05)); m.box(0.014, 0.46, 0.014, 0, y, 0, T.hull); m.box(0.26, 0.15, 0.006, 0.138, y + 0.3, 0, TEAM_FLAG); } blob(t, 0.03, 0.08, y + 0.01, SUIT);
  t.add(new THREE.ConeGeometry(0.05, 0.2, 5).rotateX(-PI / 2 - 0.25), 0, 0.24, -0.7, T.hull); { const L = Math.hypot(0.44, 0.28); t.add(new THREE.BoxGeometry(L, 0.016, 0.18), 0.71, 0.142, 0, T.hull, false, -Math.atan2(0.28, 0.44)); }
  { const g = f.sub(0.47, 0.64, -0.25); g.box(0.3, 0.022, 0.42, 0, 0.2, -0.01, TEAM_A); g.box(0.24, 0.2, 0.36, 0, 0, -0.01, SUITD); g.box(0.28, 0.13, 0.012, 0, 0.055, 0.172, TEAM_EMBLEM); blob(g, 0.02, 0.33, 0.05, SUIT); }
  { const g = f.sub(-0.66, 0.72, 0.5); g.box(0.24, 0.04, 0.2, 0, 0.03, 0, T.hull); g.ball(0.13, 0, 0.15, 0, 0x8ccc5a, false, 1, 0.8, 1); blob(g, 0, -0.215, 0.05, SUIT); } blob(f, -0.34, 0.86, 0.05, SUIT);
  f.box(0.34, 0.09, 0.09, 0.72, 0, 0.93, 0x6aa85a); for (const [x, z, s] of [[-0.84, -0.72, 0.9], [0.86, -0.8, 0.7]]) { f.box(0.03, 0.14, 0.03, x, 0, z, C.darkwood); f.ball(0.12 * s, x, 0.24 * s, z, 0x7ab868); }
}

/** La caserne de la garnison, âges 4 et 5, et sa version de loin si le kit la prend */
export function garrisonModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  if (age >= 5) age5(p, K, vv); else age4(p, K, vv);
  if (K.far) (age >= 5 ? far5 : far4)(K.far(), vv);
}
