import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, type PersonO, PI, SKIN, HAIR } from './frame';
import { Lean, C, LEAF, IRON, H, dk, slab, tiledRoof, dog, flowers, garland, neonWord } from './maquette';
import { folk, hatOn, pill, Flat, type FolkO } from './barber';
import { mahinaLook } from './figCiv';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le tennis (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 3, 24 déc. 2026), âges 3 à 5, de -0,5 à 0,5.
 * Partout un vrai échange : la balle passe et repasse le filet, chaque joueur la frappe quand elle arrive, et tout le public
 * tourne la tête avec elle (`duel` et `eyes` ont la même fréquence et la même phase).
 * - Âge industriel, le club : la terre battue (gardée de l'ancien modèle) sur sa pelouse, le pavillon de bois à véranda et son
 *   horloge, la dame en jupe longue qui mène au score, la balle tombée dans le thé, le chien parti avec une autre, le gamin
 *   perché dans l'arbre pour ne pas payer.
 * - Époque moderne, le tournoi : le court bleu, la tribune pleine sous sa marquise, la raquette géante, le perdant sous sa
 *   serviette, la machine à balles devenue folle, la mascotte.
 * - Âge futuriste, le court suspendu : un plateau en l'air sur sa tige, une grand-mère en bottes à réaction contre un robot à
 *   quatre raquettes, le public dans des bulles, et au sol celui qui a pris un parapluie contre les balles perdues.
 */
const WHITE = 0xf6f4ee, STEEL = 0xc8ccd2, YELLOW = 0xd8f040, FREQ = 0.42;

/** Ligne peinte au sol, de (x0, z0) à (x1, z1), le long de x ou de z */
function line(f: Lean, x0: number, z0: number, x1: number, z1: number, y: number, c: number, glow: false | 'neon' = false, w = 0.007) {
  f.add(new THREE.PlaneGeometry(Math.abs(x1 - x0) + w, Math.abs(z1 - z0) + w).rotateX(-PI / 2), (x0 + x1) / 2, y, (z0 + z1) / 2, c, glow);
}
/** Lignes d'un court centré en (0, cz), demi-longueur L, demi-largeur W : le cadre, les couloirs, les carrés de service */
function court(f: Lean, cz: number, L: number, W: number, y: number, c: number, glow: false | 'neon' = false) {
  const s = W * 0.76, r = L * 0.52;
  for (const k of [-1, 1]) { line(f, -L, cz + k * W, L, cz + k * W, y, c, glow); line(f, -L, cz + k * s, L, cz + k * s, y, c, glow); line(f, k * L, cz - W, k * L, cz + W, y, c, glow); line(f, k * r, cz - s, k * r, cz + s, y, c, glow); line(f, k * L, cz, k * (L - 0.02), cz, y, c, glow); }
  line(f, -r, cz, r, cz, y, c, glow);
}
/** Filet en travers du court : poteaux, mailles, bande blanche */
function net(f: Lean, cz: number, W: number, y: number, post: number, mesh = 0x3a3a3e) {
  for (const k of [-1, 1]) f.cyl(0.007, 0.007, 0.075, 5, 0, y, cz + k * W, post);
  for (let k = 1; k < 16; k++) f.shell('tbfd', 0.0025, 0.056, 0.0025, 0, y + 0.004, cz - W + (k * W) / 8, mesh);
  for (let k = 0; k < 4; k++) f.shell('bfd', 0.0025, 0.0025, W * 2, 0, y + 0.006 + k * 0.014, cz, mesh);
  f.shell('bfd', 0.005, 0.012, W * 2, 0, y + 0.058, cz, WHITE); f.shell('bfd', 0.004, 0.056, 0.01, 0, y + 0.002, cz, WHITE);
}
/** Raquette tenue à bout de bras, le tamis face au jeu ; `s` : le côté */
const racket = (c: number, s: number) => (h: Lean, w: V3) => {
  h.shell(s > 0 ? 'l' : 'r', 0.036, 0.007, 0.007, w[0] + s * 0.018, w[1] - 0.0035, w[2], 0x5a4636);
  h.add(new THREE.TorusGeometry(0.023, 0.0042, 3, 9).scale(1.25, 1, 1), w[0] + s * 0.062, w[1], w[2], c);
  for (const r of [0, PI]) h.add(new THREE.CircleGeometry(0.022, 8).scale(1.25, 1, 1).rotateY(r), w[0] + s * 0.062, w[1], w[2], 0xe8e4d0);
};
/** Le regard qui suit la balle, pour qui est tourné de `ry` */
const eyes = (ry: number, k = 0.62) => ({ amp: -k * Math.cos(ry), freq: FREQ });
/**
 * L'échange : la balle va d'un bout à l'autre de l'arc (rayon `R`, demi-angle `A`) au-dessus de (0, `cz`), un peu en
 * diagonale (`a`). Rend la place des deux joueurs (repère de `f`) pour que leur raquette soit au bout de l'arc
 */
function duel(K: ModelKit, f: Lean, cz: number, y: number, R: number, A: number, a: number, c: number): { l: [number, number]; r: [number, number] } {
  const y0 = y + 0.135 - R * Math.cos(A), X = R * Math.sin(A) * Math.cos(a), Z = R * Math.sin(A) * Math.sin(a);
  const draw = (q: Parts) => f.on(q, [0, 0, 0]).ball(0.0125, 0, y0 + R, cz, c, false, 1, 1, 1, 1);
  if (K.fan) K.fan(draw, f.w(0, y0, cz), [Math.sin(a), 0, Math.cos(a)], A, FREQ, 0); else draw(f.p);
  return { l: [-X - 0.042, cz + Z - 0.132], r: [X + 0.042, cz - Z - 0.132] };
}
/** Le bras qui frappe, en mesure avec `duel` : à gauche du filet la raquette est à la main gauche du repère, à droite l'autre */
const hit = (left: boolean, c: number): Pick<FolkO, 'L' | 'R' | 'work'> => {
  const s = left ? -1 : 1, h: V3 = [s * 0.07, 0.135, 0.03];
  return { ...(left ? { L: h } : { R: h }), work: { s: s as -1 | 1, amp: 0.95, freq: FREQ, phase: -PI / 2, axis: [0, 1, 0], tool: racket(c, s) } };
};
/**
 * Spectateur assis, léger (une quarantaine de triangles), dont la tête suit la balle, ou bat la mesure à la fréquence `beat` ;
 * `up` : les bras en l'air
 */
export function viewer(K: ModelKit, f: Lean, x: number, z: number, ry: number, y: number, body: number, o: { legs?: number; hair?: number; hat?: PersonO['hat']; hatColor?: number; long?: boolean; up?: boolean; still?: boolean; beat?: number } = {}): Lean {
  const m = mahinaLook(f.X(x, z), f.Z(x, z), body, o.hair, o.legs), h = Math.round(x * 50) + Math.round(z * 70) * 3 + Math.round(y * 90), g = f.sub(x, z, ry);
  const skin = m?.skin ?? SKIN[Math.floor(H(h, 1) * 4)], hair = m?.hair ?? o.hair ?? HAIR[Math.floor(H(h, 2) * 4)], legs = m?.legs ?? o.legs ?? 0x4a4a56;
  g.shell('bd', 0.048, 0.022, 0.052, 0, y, 0.024, legs); g.shell('tbd', 0.044, 0.038, 0.018, 0, y - 0.038, 0.042, legs);
  g.shell('b', 0.055, 0.07, 0.035, 0, y + 0.012, 0, m?.torso ?? body);
  if (o.up) for (const s of [-1, 1]) { g.tube([s * 0.03, y + 0.075, 0], [s * 0.05, y + 0.14, 0.012], 0.011, m?.arm ?? body, false, 4); g.box(0.016, 0.016, 0.016, s * 0.05, y + 0.136, 0.012, skin); }
  else g.shell('bd', 0.07, 0.016, 0.036, 0, y + 0.04, 0.024, m?.arm ?? body);
  const head = (q: Lean) => { q.shell('tb', 0.032, 0.034, 0.032, 0, y + 0.082, 0, skin); q.shell('b', 0.035, 0.013, 0.035, 0, y + 0.112, 0, hair); if (o.long) q.shell('b', 0.036, 0.05, 0.012, 0, y + 0.068, -0.018, hair); hatOn(q, y + 0.122, o, m); };
  if (K.fan && o.beat) K.fan((q) => head(g.on(q, [0, 0, 0])), g.w(0, y + 0.08, 0), [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.16, o.beat, 0);
  else if (K.fan && !o.still) { const e = eyes(f.ry + ry); K.fan((q) => head(g.on(q, [0, 0, 0])), g.w(0, y + 0.08, 0), [0, 1, 0], e.amp, e.freq, 0); } else head(g);
  return g;
}
/** Couture d'une balle de tennis, de rayon `r` */
function seam(r: number, t: number, n = 30): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; pts.push(new THREE.Vector3(0.75 * Math.cos(a) + 0.25 * Math.cos(3 * a), 0.866 * Math.sin(2 * a), 0.75 * Math.sin(a) - 0.25 * Math.sin(3 * a)).multiplyScalar(r)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n, t, 3, true);
}
/** Ombrelle ouverte au bout de son manche */
function shade(g: Lean, x: number, y: number, z: number, r: number, a: number, b: number) {
  g.tube([x, y - 0.13, z], [x, y + r * 0.4, z], 0.0025, C.darkwood, false, 3);
  for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(r, r * 0.42, 1, 1, true, (k * PI) / 4, PI / 4), x, y + r * 0.2, z, k % 2 ? a : b);
}

export function tennisModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}

/* ------------------------------------------------ Âge industriel : le club ------------------------------------------------ */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), PAINT = [0x3e7a5a, 0x9a2f3f, 0x3a5a8a][v], WALL = [0xf4ecd8, 0xf6f0e4, 0xeef0ea][v], CLAY = 0xd07c4c, CREAM = 0xf0e4c8, TUILE = [0xa83440, 0x6a7078, 0x8a6a48][v];
  // la pelouse tondue en bandes, la terre battue et ses lignes blanches, le filet
  f.box(0.97, 0.006, 0.97, 0, -0.009, 0, 0x86b85a); for (let k = 0; k < 8; k++) f.add(new THREE.PlaneGeometry(0.06, 0.97).rotateX(-PI / 2), -0.424 + k * 0.121, -0.002, 0, 0x78a84e);
  const cz = 0.11, W = 0.17, L = 0.37;
  f.box(0.88, 0.005, 0.42, 0, -0.005, cz, CLAY); for (let k = 0; k < 7; k++) f.add(new THREE.PlaneGeometry(0.1, 0.006).rotateX(-PI / 2), -0.34 + H(k, 11) * 0.68, 0.0008, cz + (H(k, 12) - 0.5) * 0.36, dk(CLAY, 0.92));
  court(f, cz, L, W, 0.0015, WHITE); net(f, cz, W + 0.025, 0, C.darkwood);
  // l'échange : la dame en jupe longue, le monsieur à moustache en pantalon de flanelle
  const at = duel(K, f, cz + 0.1, 0, 0.33, 1.05, 0.24, 0xfafae8);
  folk(K, f, at.l[0], at.l[1], PI / 2, WHITE, { skirt: 0xf2eee2, hair: 0x8a5a30, long: true, hat: 'brim', hatColor: 0xe8d8a0, R: [0.05, 0.11, 0.045], ...hit(true, 0xb08968) });
  { const g = folk(K, f, at.r[0], at.r[1], -PI / 2, WHITE, { legs: 0xf2eee2, step: 0.04, hair: 0x2a2a2e, beard: [0x2a2a2e, 0.007, 0.036], L: [-0.055, 0.12, 0.04], ...hit(false, 0xb08968) }); g.plate(0.05, 0.012, 0.004, 0, 0.074, 0.0185, PAINT); }
  // le pavillon de bois : soubassement, planches, fenêtres à croisillons, toit de tuiles, pignon à horloge, clocheton
  const bx = -0.17, zb = -0.39, zf = -0.31;
  f.box(0.55, 0.03, 0.27, bx, 0, -0.35, 0xb0a494); f.box(0.52, 0.15, 0.16, bx, 0.03, zb, WALL); for (let k = 0; k < 6; k++) f.plate(0.52, 0.002, 0.003, bx, 0.05 + k * 0.022, zf, dk(WALL, 0.88));
  for (const x of [-0.26, -0.09, 0.09, 0.26]) f.plate(0.014, 0.15, 0.005, bx + x, 0.03, zf, PAINT); f.plate(0.52, 0.012, 0.006, bx, 0.168, zf, PAINT); f.shell('lbd', 0.005, 0.15, 0.014, bx + 0.26, 0.03, zb + 0.074, PAINT); f.shell('lbd', 0.005, 0.15, 0.014, bx + 0.26, 0.03, zb - 0.074, PAINT);
  for (const x of [-0.175, 0.175]) { f.plate(0.11, 0.075, 0.004, bx + x, 0.075, zf + 0.001, 0xffe0a0, true); for (const d of [-0.028, 0, 0.028]) f.plate(0.004, 0.075, 0.006, bx + x + d, 0.075, zf + 0.001, WHITE); f.plate(0.12, 0.007, 0.008, bx + x, 0.07, zf + 0.002, WHITE); }
  f.plate(0.08, 0.115, 0.004, bx, 0.03, zf + 0.001, 0xffd890, true); f.plate(0.005, 0.115, 0.006, bx, 0.03, zf + 0.001, PAINT); f.shell('lb', 0.004, 0.07, 0.07, bx + 0.261, 0.075, zb, 0xffe0a0, true); f.shell('lbd', 0.007, 0.07, 0.004, bx + 0.261, 0.075, zb, WHITE);
  tiledRoof(p, bx, 0.192, zb, 0.52, 0.16, 0.11, TUILE, WALL, 0, 4, 0.02);
  f.box(0.11, 0.09, 0.09, bx, 0.18, zf - 0.03, WALL); f.sub(bx, zf - 0.035, PI / 2).gable(0.13, 0.055, 0.145, 0, 0.268, 0, PAINT); f.add(new THREE.CircleGeometry(0.03, 12), bx, 0.235, zf + 0.017, 0xfff4d0, true); f.add(new THREE.RingGeometry(0.03, 0.036, 12), bx, 0.235, zf + 0.018, PAINT); f.plate(0.003, 0.022, 0.002, bx, 0.235, zf + 0.018, 0x2a2a2e); f.plate(0.003, 0.016, 0.002, bx, 0.235, zf + 0.018, 0x2a2a2e, false, -1.3);
  f.box(0.05, 0.05, 0.05, bx - 0.17, 0.272, zb, WHITE); f.plate(0.03, 0.03, 0.003, bx - 0.17, 0.284, zb + 0.026, 0xffd890, true); f.cone(0.045, 0.05, 6, bx - 0.17, 0.322, zb, PAINT); f.cyl(0.002, 0.002, 0.05, 3, bx - 0.17, 0.37, zb, IRON); f.add(new THREE.TorusGeometry(0.014, 0.003, 3, 8), bx - 0.147, 0.408, zb, C.gold); f.box(0.03, 0.004, 0.003, bx - 0.178, 0.406, zb, C.gold);
  f.cyl(0.0035, 0.0035, 0.16, 4, bx + 0.2, 0.26, zb, WHITE); f.box(0.075, 0.045, 0.004, bx + 0.24, 0.37, zb, TEAM_FLAG);
  // la véranda : poteaux, toit de zinc rayé, balustrade, panier de raquettes, le garçon et son plateau
  for (const x of [-0.26, -0.13, 0.13, 0.26]) { f.shell('tb', 0.01, 0.13, 0.01, bx + x, 0.03, -0.222, WHITE); f.plate(0.03, 0.01, 0.006, bx + x, 0.148, -0.22, WHITE); }
  for (let k = 0; k < 11; k++) f.add(slab(0.05, 0.105, 0.006, true), bx - 0.25 + k * 0.05, 0.172, -0.262, k % 2 ? WHITE : PAINT, false, 0, -1.22);
  for (const s of [-1, 1]) { f.box(0.12, 0.005, 0.005, bx + s * 0.195, 0.075, -0.222, WHITE); for (let k = 0; k < 5; k++) f.shell('tb', 0.004, 0.045, 0.004, bx + s * 0.195 - 0.048 + k * 0.024, 0.03, -0.222, WHITE); }
  { const g = folk(K, f, bx + 0.02, -0.235, 0.25, 0x2a2a30, { y: 0.03, legs: 0x2a2a30, apron: WHITE, hair: 0x4a3426, R: [0.045, 0.2, 0.03] }); g.cyl(0.032, 0.032, 0.004, 8, 0.045, 0.212, 0.03, STEEL); for (const [x, z] of [[0.03, 0.02], [0.058, 0.04], [0.045, 0.02]]) g.cyl(0.007, 0.006, 0.02, 5, x, 0.216, z, 0xf2c84b); }
  // les fauteuils d'osier et le public, têtes à gauche, têtes à droite
  const PUB: [number, number, FolkO][] = [[-0.42, 0xd8b8c8, { skirt: 0xd8b8c8, hat: 'brim', hatColor: 0xc86a8a }], [-0.345, 0x4a4a5a, { legs: 0x4a4a5a, hat: 'top', beard: [0xb8b0a4, 0.03] }], [-0.27, 0xe8dcc0, { legs: 0x6a6258, hat: 'brim', hatColor: 0xe8d8a0 }], [-0.195, 0x8ab0c8, { skirt: 0x8ab0c8, hat: 'brim', hatColor: 0xf0ead8 }], [-0.12, 0x7a5a48, { legs: 0x3a3a40, hat: 'cap', hatColor: 0x5a5a4a }]];
  for (const [x, c, o] of PUB) { f.shell('b', 0.058, 0.044, 0.05, x, 0, -0.158, 0xd8b878); f.shell('b', 0.062, 0.1, 0.012, x, 0, -0.186, 0xc8a468); folk(K, f, x, -0.158, 0, c, { y: 0.045, sit: true, L: [-0.024, 0.09, 0.045], R: [0.024, 0.09, 0.045], look: eyes(0), ...o }); }
  // l'arbitre sur sa haute chaise, canotier et carnet
  { const g = f.sub(0.0, -0.145); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.tube([a * 0.034, 0, b * 0.03], [a * 0.022, 0.17, b * 0.02], 0.0045, PAINT, false, 4); for (let k = 1; k < 5; k++) g.box(0.052, 0.005, 0.005, 0, k * 0.034, 0.027 - k * 0.002, PAINT); g.box(0.062, 0.008, 0.056, 0, 0.17, 0, C.wood); g.shell('b', 0.062, 0.07, 0.006, 0, 0.178, -0.027, C.wood);
    folk(K, g, 0, 0, 0, 0x2f3a5a, { y: 0.178, sit: true, legs: 0xf0ece0, hat: 'brim', hatColor: 0xf0e4b8, beard: [0xc8c0b4, 0.012, 0.036], L: [-0.012, 0.225, 0.045], R: [0.012, 0.225, 0.045], look: eyes(0) }); g.box(0.03, 0.02, 0.004, 0, 0.228, 0.052, CREAM, false, 0.1); }
  // le tableau : les chiffres peints, et le marqueur sur son escabeau qui en accroche un nouveau
  { const g = f.sub(0.205, -0.315, 0.12); for (const s of [-1, 1]) g.shell('tb', 0.01, 0.13, 0.01, s * 0.075, 0, 0, C.darkwood); g.shell('b', 0.2, 0.11, 0.012, 0, 0.12, 0, dk(PAINT, 0.62)); g.plate(0.21, 0.01, 0.018, 0, 0.23, 0, C.wood); neonWord(new Flat(p, g.x0, g.z0, g.ry), '4', -0.055, 0.14, 0.009, 0.8, WHITE, WHITE, false); g.plate(0.004, 0.09, 0.004, 0, 0.13, 0.006, WHITE);
    const h = g.sub(0.06, 0.05, PI); h.box(0.055, 0.045, 0.035, 0, 0, 0, C.wood); folk(K, h, 0, 0, 0, 0x8a6a4a, { y: 0.045, legs: 0x4a4038, hat: 'cap', hatColor: 0x6a5a4a, L: [-0.024, 0.18, 0.03], R: [0.024, 0.18, 0.03] }); h.box(0.045, 0.06, 0.005, 0, 0.17, 0.034, CREAM); }
  // le pommier, la balle coincée dans les branches et le gamin perché qui regarde sans payer
  { const g = f.sub(0.385, -0.375); g.cyl(0.016, 0.028, 0.22, 6, 0, 0, 0, 0x7a5a3e); g.tube([0, 0.17, 0], [-0.075, 0.225, 0.085], 0.011, 0x7a5a3e, false, 5); g.tube([0, 0.2, 0], [0.05, 0.28, -0.02], 0.01, 0x7a5a3e, false, 4);
    for (const [x, y, z, r, k] of [[0, 0.36, -0.01, 0.1, 1], [0.05, 0.3, 0.03, 0.068, 0.9], [-0.075, 0.33, -0.045, 0.07, 1.08], [0.02, 0.43, -0.03, 0.06, 1.14]]) g.ball(r, x, y, z, dk(LEAF, k), false, 1, 0.82, 1, r > 0.09 ? 1 : 0); for (const [x, y, z] of [[0.09, 0.32, 0.075], [0.02, 0.33, 0.095], [-0.05, 0.38, 0.055], [0.07, 0.39, 0.06], [-0.1, 0.3, 0.02]]) g.ball(0.011, x, y, z, 0xd84a3e); g.ball(0.013, 0.05, 0.415, 0.05, 0xfafae8);
    folk(K, g, -0.07, 0.078, -0.35, 0xc85a4a, { y: 0.232, sit: true, legs: 0x5a5a6a, hair: 0xc86a30, L: [-0.05, 0.27, -0.03], R: [0.02, 0.31, 0.035], look: eyes(-0.35, 0.5) }); }
  // le thé : la balle est tombée dans la théière, monsieur est trempé, madame n'a rien vu
  { const g = f.sub(0.335, -0.165, -0.2); g.cyl(0.046, 0.046, 0.005, 10, 0, 0.055, 0, WHITE); g.wall(0.047, 0.05, 0.022, 10, 0, 0.034, 0, WHITE); g.cyl(0.008, 0.014, 0.04, 5, 0, 0, 0, C.darkwood); g.ball(0.017, 0, 0.074, 0, 0x7ab0d0, false, 1.1, 0.9, 1); g.ball(0.011, 0, 0.092, 0, 0xfafae8); for (const [x, y, z] of [[0.018, 0.11, 0.004], [-0.014, 0.118, 0.01], [0.03, 0.095, 0.012], [-0.03, 0.1, -0.004], [0.004, 0.128, 0]]) g.ball(0.005, x, y, z, 0xb07a40); for (const s of [-1, 1]) g.cyl(0.008, 0.006, 0.01, 6, s * 0.03, 0.06, 0.016, WHITE);
    folk(K, g, 0.082, 0.0, -PI / 2, 0xe8dcc0, { legs: 0x6a6258, hair: 0x4a3426, beard: [0x4a3426, 0.007, 0.034], L: [-0.065, 0.15, 0.02], R: [0.065, 0.15, 0.02] }); g.shell('b', 0.05, 0.044, 0.046, -0.085, 0, 0, 0xd8b878); folk(K, g, -0.085, 0, PI / 2 - 0.5, 0xb88ac0, { y: 0.045, sit: true, skirt: 0xb88ac0, hat: 'brim', hatColor: 0xf2e6f0, L: [-0.02, 0.1, 0.045], R: [0.022, 0.125, 0.04], look: eyes(1.0) }); }
  // devant : les ombrelles, le jardinier et son rouleau, le chien parti avec la balle et le ramasseur à ses trousses
  for (const [x, z, c, a] of [[-0.41, 0.405, 0xe8c0d0, 0xf0a0b8], [-0.33, 0.43, 0xb8d0e0, 0x8ab8d8], [-0.245, 0.4, 0xf0e8d0, 0xf2d480]]) { const g = folk(K, f, x, z, PI + (x + 0.33) * 1.5, c, { skirt: c, hair: x < -0.4 ? 0xd8b060 : 0x4a3426, long: true, R: [0.03, 0.12, 0.03], look: eyes(PI) }); shade(g, 0.03, 0.225, 0.0, 0.055, a, WHITE); }
  { const g = f.sub(-0.09, 0.42, 1.45); folk(K, g, 0, -0.05, 0, 0x6a8a5a, { step: 0.035, legs: 0x5a4a3a, hat: 'brim', hatColor: 0xc8a868, L: [-0.022, 0.12, 0.05], R: [0.022, 0.12, 0.05] }); g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.075, 10).rotateZ(PI / 2), 0, 0.04, 0.075, 0x8a9098); for (const s of [-1, 1]) g.tube([s * 0.04, 0.04, 0.075], [s * 0.022, 0.12, 0], 0.003, IRON, false, 3); }
  { const g = f.sub(0.3, 0.4, 0.15); g.box(0.075, 0.03, 0.028, 0, 0.034, 0, 0xf0ead8); g.box(0.03, 0.028, 0.026, 0.05, 0.052, 0, 0xf0ead8); g.box(0.016, 0.012, 0.014, 0.07, 0.054, 0, 0x4a3a30); g.box(0.022, 0.03, 0.03, -0.01, 0.0345, 0, 0x8a5a3a); g.ball(0.0125, 0.082, 0.058, 0, 0xfafae8); for (const [x, l] of [[-0.036, -0.03], [-0.024, -0.02], [0.028, 0.03], [0.036, 0.04]]) g.tube([x, 0.036, 0.008], [x + l * 0.6, 0.002, 0.008], 0.005, 0xf0ead8, false, 4); g.tube([-0.036, 0.058, 0], [-0.062, 0.09, 0], 0.005, 0xf0ead8, false, 4); for (const s of [-1, 1]) g.box(0.006, 0.018, 0.01, 0.042, 0.078, s * 0.009, 0x8a5a3a); }
  folk(K, f, 0.16, 0.415, PI / 2 + 0.1, WHITE, { step: 0.045, legs: PAINT, hat: 'cap', hatColor: PAINT, L: [-0.03, 0.14, 0.066], R: [0.03, 0.12, 0.07], work: { s: 1, amp: 0.4, freq: 1.8 } });
  // le photographe sous son voile, l'éclair de magnésium
  { const g = f.sub(0.42, 0.33, -2.45); for (const a of [0.4, 2.5, -1.5]) g.tube([0, 0.13, 0.05], [Math.sin(a) * 0.036, 0, 0.05 + Math.cos(a) * 0.036], 0.0035, C.darkwood, false, 3); g.box(0.045, 0.045, 0.05, 0, 0.125, 0.05, 0x5a3a28); g.add(new THREE.CylinderGeometry(0.012, 0.014, 0.02, 7).rotateX(PI / 2), 0, 0.148, 0.084, C.gold); for (const s of [-1, 1]) g.shell('tb', 0.02, 0.07, 0.022, s * 0.014, 0, -0.03, 0x4a4a52); g.add(new THREE.BoxGeometry(0.056, 0.08, 0.04), 0, 0.105, -0.022, 0x4a4a52, false, 0, 0.35); g.ball(0.036, 0, 0.158, 0.012, 0x2a2a30, false, 1, 0.8, 1.2); g.tube([0.028, 0.14, -0.01], [0.055, 0.2, 0.02], 0.01, 0x4a4a52, false, 4); g.box(0.05, 0.004, 0.012, 0.055, 0.208, 0.02, IRON); g.ball(0.016, 0.055, 0.226, 0.02, 0xfff6d0, true); }
  // les haies et leurs roses, les becs de gaz, la guirlande de lampions, le panier de balles
  for (const [x, z, d] of [[-0.468, 0.12, 0.42], [0.468, 0.06, 0.3]]) { f.shell('b', 0.034, 0.05, d, x, 0, z, 0x5a8a48); for (let k = 0; k < 5; k++) f.ball(0.012, x + (k % 2 ? 0.01 : -0.006), 0.052, z - d / 2 + (k + 0.5) * (d / 5), [0xf2a6c8, 0xd84a5a, 0xf6f0e4][k % 3]); }
  for (const [x, z] of [[-0.465, 0.36], [0.465, -0.255]]) { f.cyl(0.006, 0.009, 0.2, 5, x, 0, z, 0x3a3e44); f.cyl(0.015, 0.009, 0.03, 6, x, 0.2, z, 0xffe0a0, true); f.cone(0.019, 0.018, 6, x, 0.23, z, 0x3a3e44); }
  garland(f, [bx - 0.26, 0.17, -0.215], [-0.465, 0.215, 0.36], 6, 31, 0.05);
  f.cyl(0.024, 0.018, 0.03, 7, 0.055, 0, -0.135, 0xc8a060); for (const [x, z] of [[-0.008, 0], [0.008, 0.005], [0, -0.008]]) f.ball(0.0095, 0.055 + x, 0.034, -0.135 + z, 0xfafae8);
  flowers(f, bx - 0.19, 0.012, -0.205, 5, 0.12, 41); flowers(f, bx + 0.19, 0.012, -0.205, 5, 0.12, 44); dog(f, 0.12, -0.2, 0.7, 0xb8a088);
  // le derrière : la porte des joueurs, deux fenêtres, le banc aux raquettes
  { const g = f.sub(bx, -0.47, PI); g.plate(0.07, 0.12, 0.004, 0.12, 0.03, 0, PAINT); for (const x of [-0.16, -0.02]) { g.plate(0.08, 0.065, 0.004, x, 0.08, 0, 0xffe0a0, true); g.plate(0.004, 0.065, 0.006, x, 0.08, 0, WHITE); g.plate(0.09, 0.006, 0.008, x, 0.075, 0, WHITE); } }
  if (K.far) far3(K.far(), PAINT, WALL, TUILE, CLAY);
}
function far3(q: Parts, PAINT: number, WALL: number, TUILE: number, CLAY: number) {
  const f = new Lean(q), body = (x: number, z: number, y: number, c: number, w = 0.06) => f.shell('b', w, 0.08, 0.045, x, y, z, c), top = (x: number, z: number, y: number, c: number) => f.shell('b', 0.034, 0.045, 0.034, x, y, z, c);
  f.shell('b', 0.97, 0.006, 0.97, 0, -0.009, 0, 0x80b256); f.shell('b', 0.88, 0.005, 0.42, 0, -0.005, 0.11, CLAY); court(f, 0.11, 0.37, 0.17, 0.0015, WHITE); f.shell('b', 0.005, 0.06, 0.39, 0, 0.006, 0.11, 0x6a6a66); f.shell('b', 0.007, 0.012, 0.39, 0, 0.06, 0.11, WHITE);
  f.shell('b', 0.52, 0.18, 0.16, -0.17, 0, -0.39, WALL); f.gable(0.56, 0.12, 0.21, -0.17, 0.18, -0.39, TUILE); f.shell('b', 0.11, 0.1, 0.09, -0.17, 0.18, -0.34, WALL); f.sub(-0.17, -0.345, PI / 2).gable(0.13, 0.055, 0.145, 0, 0.268, 0, PAINT); f.add(new THREE.CircleGeometry(0.032, 8), -0.17, 0.235, -0.292, 0xfff4d0, true);
  for (const x of [-0.175, 0, 0.175]) f.plate(0.09, 0.08, 0.004, -0.17 + x, 0.06, -0.309, 0xffe0a0, true); f.add(slab(0.55, 0.105, 0.006, true), -0.17, 0.172, -0.262, PAINT, false, 0, -1.22);
  for (const x of [-0.42, -0.345, -0.27, -0.195, -0.12]) body(x, -0.158, 0.03, [0xd8b8c8, 0x4a4a5a, 0xe8dcc0, 0x8ab0c8, 0x7a5a48][Math.round((x + 0.42) / 0.075)]);
  f.shell('b', 0.05, 0.17, 0.05, 0, 0, -0.145, PAINT); body(0, -0.145, 0.17, 0x2f3a5a); f.shell('b', 0.2, 0.11, 0.012, 0.205, 0.12, -0.315, dk(PAINT, 0.62)); f.cyl(0.018, 0.026, 0.25, 4, 0.385, 0, -0.375, 0x7a5a3e); f.ball(0.12, 0.385, 0.35, -0.385, LEAF, false, 1, 0.85, 1); f.ball(0.07, 0.43, 0.31, -0.34, dk(LEAF, 0.92)); body(0.315, -0.3, 0.232, 0xc85a4a);
  body(-0.29, 0.13, 0.03, WHITE, 0.07); body(0.32, -0.0, 0.03, WHITE); top(0.32, 0, 0.11, 0xc89870); for (const [x, z, c] of [[-0.41, 0.405, 0xf0a0b8], [-0.33, 0.43, 0x8ab8d8], [-0.245, 0.4, 0xf2d480]]) { body(x, z, 0.02, WHITE); f.cone(0.055, 0.03, 6, x, 0.2, z, c); }
  for (const [x, z, c] of [[-0.13, 0.42, 0x6a8a5a], [0.16, 0.415, WHITE], [0.42, 0.33, 0x4a4a52], [0.41, -0.18, 0xe8dcc0], [0.25, -0.15, 0xb88ac0]]) { body(x, z, 0.02, c); top(x, z, 0.1, 0xc89870); } f.shell('b', 0.08, 0.06, 0.03, 0.3, 0, 0.4, 0xf0ead8); f.cyl(0.046, 0.046, 0.06, 6, 0.335, 0, -0.165, WHITE);
  for (const [x, z, d] of [[-0.468, 0.12, 0.42], [0.468, 0.06, 0.3]]) f.shell('b', 0.034, 0.055, d, x, 0, z, 0x5a8a48);
}

/* ------------------------------------------------ Époque moderne : le tournoi ------------------------------------------------ */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), COURT = [0x3a70c0, 0x7a5ab8, 0x2a8a80][v], OUT = [0x4f9a5a, 0x4a7ac0, 0xc86a4a][v], POP = [0xf08030, 0xf2c84b, 0xf0508a][v], DARK = 0x3a4250, CONC = 0xd8d6d0;
  const cz = 0.13, W = 0.17, L = 0.37;
  f.box(0.97, 0.006, 0.97, 0, -0.009, 0, 0xc4c2bc); f.box(0.95, 0.005, 0.44, 0, -0.005, cz, OUT); f.add(new THREE.PlaneGeometry(L * 2 + 0.02, W * 2 + 0.02).rotateX(-PI / 2), 0, 0.001, cz, COURT); court(f, cz, L, W, 0.0025, WHITE); net(f, cz, W + 0.025, 0, DARK);
  const at = duel(K, f, cz + 0.1, 0, 0.33, 1.05, 0.24, YELLOW);
  folk(K, f, at.l[0], at.l[1], PI / 2, POP, { step: 0.045, legs: 0xc89870, hair: 0xd8b060, long: true, R: [0.055, 0.125, 0.04], ...hit(true, 0x2a2a2e) });
  { const g = folk(K, f, at.r[0], at.r[1], -PI / 2, WHITE, { step: 0.045, legs: 0xa87850, skin: 0xa87850, hair: 0x2a2a2e, L: [-0.055, 0.125, 0.04], ...hit(false, 0xd83a3a) }); g.shell('b', 0.056, 0.03, 0.036, 0, 0.055, 0, DARK); }
  // la tribune : trois gradins pleins, les loges au pied, le flanc et l'escalier, la marquise rayée
  const zt = -0.13;
  for (let k = 0; k < 3; k++) f.shell('bd', 0.8, 0.05, 0.085, -0.01, k * 0.05, zt - 0.035 - k * 0.08, CONC); f.shell('b', 0.8, 0.2, 0.09, -0.01, 0, -0.43, CONC); f.box(0.8, 0.02, 0.008, -0.01, 0.2, -0.47, DARK);
  for (let k = 0; k < 8; k++) { f.plate(0.096, 0.036, 0.004, -0.36 + k * 0.1, 0.006, zt + 0.008, [POP, WHITE, COURT, 0xf2c84b][k % 4]); if (k % 2) f.plate(0.05, 0.008, 0.006, -0.36 + k * 0.1, 0.02, zt + 0.008, k % 4 === 1 ? DARK : WHITE); else f.add(new THREE.CircleGeometry(0.012, 7), -0.36 + k * 0.1, 0.024, zt + 0.011, k % 4 ? WHITE : YELLOW); }
  const SHIRT = [0xd84a3e, 0xf2c84b, 0x3a6ab8, 0x5ac88a, 0xf0a6c8, 0xf6f4ee, 0x8a6ad8, 0xf08a3a, 0x4ab8c8];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
    const x = -0.36 + k * 0.1 + (r % 2 ? 0.012 : -0.008), z = zt - 0.045 - r * 0.08, y = 0.05 + r * 0.05, h = r * 8 + k;
    f.shell('b', 0.06, 0.012, 0.045, x, y, z, k % 2 ? COURT : dk(COURT, 0.85));
    if (h === 11) { // celui qui dort, la tête renversée, sa casquette sur le nez
      const g = f.sub(x, z); g.shell('bd', 0.048, 0.022, 0.06, 0, y + 0.012, 0.026, 0x4a4a56); g.add(new THREE.BoxGeometry(0.055, 0.07, 0.035).translate(0, 0.035, 0), 0, y + 0.02, 0, 0x8a9a6a, false, 0, -0.35); g.add(new THREE.BoxGeometry(0.032, 0.036, 0.032), 0, y + 0.1, -0.034, SKIN[0], false, 0, -0.9); g.add(new THREE.BoxGeometry(0.036, 0.014, 0.034), 0, y + 0.118, -0.022, 0xd84a3e, false, 0, -0.9); continue;
    }
    if (h === 20) continue;
    const o = H(h, 51), up = h === 5 || h === 14 || h === 17, g = viewer(K, f, x, z, 0, y + 0.012, SHIRT[Math.floor(H(h, 52) * 9)], { hat: o < 0.22 ? 'cap' : o < 0.38 ? 'brim' : undefined, hatColor: o < 0.1 ? WHITE : o < 0.3 ? POP : 0xf0e0b0, long: o > 0.72, up, hair: HAIR[Math.floor(H(h, 53) * 4)] });
    if (h === 14) { g.box(0.12, 0.05, 0.004, 0, y + 0.155, 0.014, WHITE); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.011, 6), s * 0.008, y + 0.186, 0.0175, 0xf03a5a); g.add(new THREE.CircleGeometry(0.0145, 3).rotateZ(-PI / 2), 0, y + 0.177, 0.0175, 0xf03a5a); }
    if (h === 17) { g.box(0.03, 0.05, 0.02, 0.05, y + 0.15, 0.012, POP); g.box(0.01, 0.03, 0.018, 0.045, y + 0.2, 0.012, POP); }
  }
  { const y = 0.33; for (let k = 0; k < 10; k++) f.add(slab(0.082, 0.17, 0.006, true), -0.379 + k * 0.082, y, -0.385, k % 2 ? WHITE : COURT, false, 0, -1.42); for (const x of [-0.4, -0.13, 0.13, 0.38]) f.tube([x, 0.2, -0.462], [x, y + 0.01, -0.462], 0.006, STEEL, false, 4); for (let k = 0; k < 9; k++) f.plate(0.02, 0.006, 0.004, -0.36 + k * 0.09, y - 0.018, -0.304, 0xfff4d0, true); }
  { const g = f.sub(0.39, 0, PI / 2); for (let k = 0; k < 6; k++) g.box(0.03, 0.028 * (k + 1), 0.05, 0.16 + k * 0.03, 0, 0.026, dk(CONC, 0.9)); g.tube([0.15, 0.09, 0.05], [0.33, 0.26, 0.05], 0.003, STEEL, false, 3); }
  // la raquette géante plantée au bout de la tribune, sa balle prise dans le tamis
  { const bx = -0.4, bz = -0.484, a = 0.3, at2 = (u: number, w: number): V3 => [bx + u * Math.cos(a) + w * Math.sin(a), w * Math.cos(a) - u * Math.sin(a), bz], R = 0.15, cy = 0.61;
    f.tube(at2(0, 0), at2(0, 0.22), 0.021, DARK, false, 7); for (let k = 0; k < 4; k++) f.add(new THREE.TorusGeometry(0.021, 0.004, 3, 7).rotateX(PI / 2), ...at2(0, 0.05 + k * 0.045), WHITE, false, -a); f.tube(at2(0, 0.22), at2(0, 0.33), 0.016, POP, false, 6);
    for (const s of [-1, 1]) f.tube(at2(0, 0.32), at2(s * 0.085, 0.46), 0.013, POP, false, 6); f.add(new THREE.TorusGeometry(R, 0.015, 5, 22).scale(0.84, 1.08, 1).rotateZ(-a), ...at2(0, cy), POP, 'neon');
    for (let k = -3; k <= 3; k++) { const u = k * 0.034, h = R * 1.08 * Math.sqrt(Math.max(0, 1 - (u / (R * 0.84)) ** 2)); f.tube(at2(u, cy - h), at2(u, cy + h), 0.0022, WHITE, false, 3); } for (let k = -4; k <= 4; k++) { const w = k * 0.034, h = R * 0.84 * Math.sqrt(Math.max(0, 1 - (w / (R * 1.08)) ** 2)); f.tube(at2(-h, cy + w), at2(h, cy + w), 0.0022, WHITE, false, 3); }
    const b = at2(0.02, cy + 0.02); f.ball(0.05, b[0], b[1], b[2] + 0.02, YELLOW, false, 1, 1, 1, 1); f.add(seam(0.051, 0.004, 24), b[0], b[1], b[2] + 0.02, WHITE, false, 0, 0.5, 0.6); }
  // le tableau lumineux, les projecteurs
  { const y = 0.38; for (const x of [0.12, 0.36]) f.box(0.012, 0.2, 0.012, x, 0.2, -0.468, DARK); f.box(0.32, 0.17, 0.02, 0.24, y, -0.455, 0x20242c); f.plate(0.3, 0.03, 0.003, 0.24, y + 0.132, -0.444, COURT); const g = new Flat(p); neonWord(g, 'TENNIS', 0.24, y + 0.137, -0.441, 0.26, WHITE, WHITE, true); neonWord(g, '6', 0.15, y + 0.066, -0.443, 0.62, YELLOW, YELLOW); neonWord(g, '40', 0.3, y + 0.066, -0.443, 0.62, WHITE, WHITE); neonWord(g, '5', 0.15, y + 0.008, -0.443, 0.62, YELLOW, YELLOW); neonWord(g, '15', 0.3, y + 0.008, -0.443, 0.62, WHITE, WHITE); const b = f.sub(0.24, -0.465, PI); b.plate(0.3, 0.15, 0.002, 0, y + 0.01, 0, COURT); b.plate(0.3, 0.02, 0.003, 0, y + 0.03, 0, WHITE); b.add(new THREE.CircleGeometry(0.05, 12), 0, y + 0.09, 0.004, YELLOW); }
  for (const [x, z, ry] of [[0.462, -0.455, -0.6], [-0.465, 0.44, 2.4]]) { const g = f.sub(x, z, ry); g.cyl(0.007, 0.01, 0.56, 5, 0, 0, 0, STEEL); g.box(0.09, 0.055, 0.012, 0, 0.55, 0.004, DARK); for (const dx of [-0.028, 0, 0.028]) for (const y of [0.556, 0.582]) g.plate(0.022, 0.02, 0.004, dx, y, 0.012, 0xfff8e0, true); }
  // l'arbitre et son micro sous son parasol, les ramasseurs accroupis au filet, le juge de ligne qui crie
  { const g = f.sub(0.045, -0.095, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.tube([a * 0.03, 0, b * 0.024], [a * 0.022, 0.13, b * 0.016], 0.004, WHITE, false, 4); for (let k = 1; k < 4; k++) g.box(0.05, 0.004, 0.004, 0, k * 0.034, 0.022, WHITE); g.box(0.058, 0.007, 0.05, 0, 0.13, 0, COURT); folk(K, g, 0, 0, 0, DARK, { y: 0.137, sit: true, legs: 0xe8e4da, hair: 0x8a8a8a, hat: 'cap', hatColor: WHITE, L: [-0.028, 0.18, 0.045], R: [0.014, 0.19, 0.045], look: eyes(0) }); g.tube([0.03, 0.17, 0.03], [0.012, 0.215, 0.034], 0.002, 0x2a2a2e, false, 3); }
  for (const [x, z, ry] of [[-0.035, cz + 0.225, PI], [0.04, cz + 0.23, PI]]) { const g = f.sub(x, z, ry); g.shell('b', 0.05, 0.03, 0.05, 0, 0, 0, dk(POP, 0.8)); g.shell('b', 0.05, 0.058, 0.034, 0, 0.028, 0, POP); g.shell('tb', 0.03, 0.032, 0.03, 0, 0.086, 0.004, SKIN[x < 0 ? 0 : 3]); g.shell('b', 0.034, 0.014, 0.036, 0, 0.115, 0.004, WHITE); g.shell('b', 0.028, 0.004, 0.02, 0, 0.117, 0.03, WHITE); }
  folk(K, f, 0.445, 0.05, -PI / 2 - 0.2, 0x3a6a9a, { legs: 0xe8e0c8, hat: 'cap', hatColor: 0x3a6a9a, step: 0.03, L: [-0.095, 0.155, 0.01], R: [0.014, 0.15, 0.03] });
  // devant : le banc du perdant, la serviette sur la tête, ses raquettes brisées ; la glacière, les gourdes
  { const g = f.sub(-0.335, 0.415, PI - 0.15); g.box(0.17, 0.01, 0.045, 0, 0.045, 0, WHITE); for (const s of [-1, 1]) g.box(0.01, 0.045, 0.04, s * 0.07, 0, 0, STEEL); }
  { const g = folk(K, f, -0.36, 0.415, -0.1, 0x8a9ab0, { y: 0.055, sit: true, legs: 0xe8b894, L: [-0.014, 0.115, 0.045], R: [0.014, 0.115, 0.045] }); g.shell('b', 0.042, 0.034, 0.044, 0, 0.142, 0.002, WHITE); g.shell('tb', 0.04, 0.05, 0.012, 0, 0.1, -0.02, WHITE); g.plate(0.042, 0.006, 0.003, 0, 0.146, 0.0245, POP);
    for (const [x, z, a] of [[-0.285, 0.455, 0.4], [-0.41, 0.465, 2.2]]) { const h = f.sub(x, z, a); h.add(new THREE.TorusGeometry(0.022, 0.004, 3, 9).rotateX(PI / 2).scale(1.3, 1, 0.8), 0.03, 0.006, 0, 0xd83a3a, false, 0.25); h.box(0.04, 0.006, 0.007, -0.024, 0.002, 0.012, 0x2a2a2e, false, 0, 0.8); } f.box(0.05, 0.034, 0.034, -0.275, 0, 0.4, 0x3c7fd8); f.box(0.054, 0.008, 0.038, -0.275, 0.034, 0.4, WHITE); }
  // la machine à balles devenue folle, et l'entraîneur caché derrière son panier
  { const g = f.sub(0.2, 0.425, -PI / 2 - 0.06); g.box(0.06, 0.055, 0.06, 0, 0.014, 0, 0xd83a3a); g.add(new THREE.CylinderGeometry(0.046, 0.026, 0.035, 8, 1, true), 0, 0.087, 0, DARK); for (const [x, z] of [[-0.014, 0], [0.014, 0.006], [0, -0.014], [0.002, 0.014]]) g.ball(0.0115, x, 0.1, z, YELLOW); g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 7).rotateX(PI / 2), 0, 0.046, 0.05, 0x2a2a2e); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 7).rotateZ(PI / 2), s * 0.034, 0.014, 0, 0x2a2a2e);
    for (let k = 0; k < 5; k++) g.ball(0.0115, (k % 2 ? 0.01 : -0.008), 0.054 + Math.sin((k + 1) * 0.55) * 0.07, 0.085 + k * 0.03, YELLOW); }
  { const g = f.sub(0.0, 0.445, PI / 2); g.shell('b', 0.052, 0.034, 0.05, 0, 0, -0.012, DARK); g.add(new THREE.BoxGeometry(0.055, 0.066, 0.036), 0, 0.06, -0.005, 0x5ac88a, false, 0, 0.45); g.box(0.032, 0.032, 0.032, 0, 0.078, 0.022, SKIN[1]); g.box(0.035, 0.012, 0.035, 0, 0.108, 0.022, 0x4a3426); g.add(new THREE.CylinderGeometry(0.04, 0.03, 0.05, 8, 1, true).rotateX(-1.1), 0, 0.105, 0.052, STEEL); for (const s of [-1, 1]) g.tube([s * 0.034, 0.078, 0.0], [s * 0.03, 0.1, 0.045], 0.0105, 0x5ac88a, false, 4); g.box(0.03, 0.03, 0.006, 0, 0.09, 0.08, 0xb8bcc4); }
  for (const [x, z] of [[0.06, 0.47], [-0.06, 0.415], [0.1, 0.4], [-0.12, 0.47], [0.13, 0.465], [-0.17, 0.43]]) f.ball(0.0105, x, 0.008, z, YELLOW);
  // la mascotte : une grosse balle qui danse, casquette et gants blancs
  { const x = 0.37, z = 0.43, draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]).sub(x, z, 0.3); g.ball(0.055, 0, 0.115, 0, YELLOW, false, 1, 1, 1, 1); g.add(seam(0.0555, 0.0045, 22), 0, 0.115, 0, WHITE, false, 0, 0.3, 0.9); for (const s of [-1, 1]) { g.ball(0.013, s * 0.02, 0.13, 0.048, WHITE); g.ball(0.007, s * 0.02, 0.13, 0.06, 0x2a2a2e); g.tube([s * 0.05, 0.12, 0], [s * 0.088, s > 0 ? 0.18 : 0.15, 0.01], 0.008, YELLOW, false, 4); g.ball(0.016, s * 0.09, s > 0 ? 0.186 : 0.155, 0.01, WHITE); g.tube([s * 0.02, 0.07, 0], [s * 0.026, 0.01, 0], 0.008, YELLOW, false, 4); g.box(0.024, 0.014, 0.04, s * 0.027, 0, 0.008, 0xd83a3a); } g.add(new THREE.TorusGeometry(0.018, 0.004, 3, 6, PI).rotateZ(PI), 0, 0.106, 0.05, 0x2a2a2e); g.shell('b', 0.05, 0.02, 0.05, 0, 0.162, 0, POP); g.shell('b', 0.044, 0.005, 0.03, 0, 0.164, 0.036, POP); };
    if (K.fan) K.fan(draw, f.w(x, 0, z), [0, 0, 1], 0.14, 0.9, 0, 0.022); else draw(p); }
  // les photographes au ras du court, le vendeur de glaces au pied de l'escalier, le grillage des deux bouts, le drapeau
  for (const [x, k] of [[-0.225, 0], [-0.16, 1]]) { const g = f.sub(x, 0.385, PI + 0.5 - k * 0.2); g.shell('b', 0.048, 0.03, 0.052, 0, 0, 0, 0x4a4a56); g.shell('b', 0.052, 0.058, 0.034, 0, 0.028, 0, k ? 0xc8b88a : 0x5a5a4a); g.shell('tb', 0.03, 0.03, 0.03, 0, 0.086, 0, SKIN[k + 1]); g.shell('b', 0.034, 0.012, 0.034, 0, 0.114, 0, 0x2a2a2e); g.box(0.026, 0.02, 0.016, 0, 0.092, 0.024, 0x2a2a2e); g.add(new THREE.CylinderGeometry(0.012, 0.009, 0.045, 7).rotateX(PI / 2), 0, 0.102, 0.054, WHITE); }
  { const g = f.sub(0.44, -0.16, 0.5); g.box(0.05, 0.05, 0.075, 0, 0.018, 0, WHITE); g.box(0.054, 0.006, 0.08, 0, 0.068, 0, POP); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 8).rotateZ(PI / 2), s * 0.028, 0.018, 0.01, DARK); g.cone(0.014, 0.034, 6, 0.028, 0.03, 0.026, 0xd8a868); g.ball(0.014, 0.0, 0.086, 0.02, 0xf2a6c8); g.ball(0.013, 0, 0.1, 0.02, WHITE); folk(K, g, 0, -0.075, 0, WHITE, { legs: POP, hat: 'cap', hatColor: POP, L: [-0.024, 0.11, 0.045], R: [0.03, 0.15, 0.04] }); }
  for (const x of [-0.48, 0.48]) { for (let k = 0; k < 4; k++) f.shell('tb', 0.007, 0.13, 0.007, x, 0, cz - 0.21 + k * 0.14, DARK); f.shell('b', 0.004, 0.07, 0.43, x, 0.005, cz, dk(OUT, 0.72)); for (const y of [0.1, 0.127]) f.box(0.004, 0.004, 0.43, x, y, cz, STEEL); }
  f.cyl(0.0035, 0.0035, 0.2, 4, -0.02, 0.33, -0.462, STEEL); f.box(0.08, 0.05, 0.004, 0.022, 0.475, -0.462, TEAM_FLAG);
  // le derrière : le guichet, la porte des vestiaires, les affiches du tournoi
  { const g = f.sub(-0.01, -0.475, PI); g.plate(0.12, 0.08, 0.004, 0.1, 0.06, 0, 0xffe8b0, true); g.plate(0.14, 0.012, 0.03, 0.1, 0.145, 0, POP); g.plate(0.08, 0.14, 0.004, -0.06, 0, 0, DARK); for (const x of [-0.18, -0.29, 0.25]) { g.plate(0.075, 0.1, 0.003, x, 0.05, 0, x < -0.2 ? POP : COURT); g.add(new THREE.CircleGeometry(0.022, 9), x, 0.105, 0.004, YELLOW); g.plate(0.05, 0.006, 0.004, x, 0.066, 0, WHITE); } }
  if (K.far) far4(K.far(), COURT, OUT, POP, SHIRT);
}
function far4(q: Parts, COURT: number, OUT: number, POP: number, SHIRT: number[]) {
  const f = new Lean(q), cz = 0.13, CONC = 0xd8d6d0, DARK = 0x3a4250, body = (x: number, z: number, y: number, c: number, w = 0.06) => f.shell('bd', w, 0.08, 0.045, x, y, z, c), top = (x: number, z: number, y: number, c: number) => f.shell('b', 0.034, 0.045, 0.034, x, y, z, c);
  f.shell('b', 0.97, 0.006, 0.97, 0, -0.009, 0, 0xc4c2bc); f.shell('b', 0.95, 0.005, 0.44, 0, -0.005, cz, OUT); f.add(new THREE.PlaneGeometry(0.76, 0.36).rotateX(-PI / 2), 0, 0.001, cz, COURT); court(f, cz, 0.37, 0.17, 0.003, WHITE); f.shell('b', 0.005, 0.06, 0.39, 0, 0.004, cz, 0x5a6a80); f.shell('b', 0.007, 0.012, 0.39, 0, 0.06, cz, WHITE);
  for (let k = 0; k < 3; k++) f.shell('bd', 0.8, 0.05, 0.085, -0.01, k * 0.05, -0.165 - k * 0.08, CONC); f.shell('b', 0.8, 0.2, 0.09, -0.01, 0, -0.43, CONC);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) if (r * 8 + k !== 20) body(-0.36 + k * 0.1 + (r % 2 ? 0.012 : -0.008), -0.175 - r * 0.08, 0.055 + r * 0.05, SHIRT[Math.floor(H(r * 8 + k, 52) * 9)]);
  for (let k = 0; k < 10; k++) f.add(new THREE.PlaneGeometry(0.082, 0.17).rotateX(-1.42), -0.379 + k * 0.082, 0.33, -0.385, k % 2 ? WHITE : COURT); for (const x of [-0.4, 0.38]) f.shell('tb', 0.012, 0.13, 0.012, x, 0.2, -0.462, 0xc8ccd2);
  const a = 0.3, at2 = (w: number): V3 => [-0.4 + w * Math.sin(a), w * Math.cos(a), -0.482]; f.tube(at2(0), at2(0.45), 0.02, DARK, false, 4); f.add(new THREE.TorusGeometry(0.15, 0.016, 3, 12).scale(0.84, 1.08, 1).rotateZ(-a), ...at2(0.6), POP, 'neon'); f.ball(0.055, at2(0.62)[0], at2(0.62)[1], -0.455, YELLOW);
  for (let k = -1; k <= 1; k++) f.add(new THREE.BoxGeometry(0.006, 0.3, 0.004), at2(0.6)[0] + k * 0.055, at2(0.6)[1], -0.482, WHITE, false, -a);
  f.shell('b', 0.32, 0.17, 0.02, 0.24, 0.38, -0.455, 0x20242c); for (const [x, y] of [[0.15, 0.45], [0.15, 0.39], [0.3, 0.45], [0.3, 0.39]]) f.plate(x > 0.2 ? 0.07 : 0.03, 0.04, 0.004, x, y, -0.444, x > 0.2 ? WHITE : YELLOW, 'neon');
  for (const [x, z] of [[0.462, -0.455], [-0.465, 0.44]]) { f.shell('tb', 0.014, 0.56, 0.014, x, 0, z, 0xc8ccd2); f.shell('b', 0.08, 0.055, 0.03, x, 0.55, z, 0xfff8e0, true); }
  body(-0.29, 0.15, 0.03, POP); body(0.32, 0.02, 0.03, WHITE); f.shell('b', 0.05, 0.13, 0.05, 0.045, 0, -0.095, WHITE); body(0.045, -0.095, 0.13, DARK);
  for (const [x, z, y, c] of [[-0.36, 0.415, 0.04, 0x8a9ab0], [0, 0.445, 0, 0x5ac88a], [-0.225, 0.385, 0, 0x5a5a4a], [-0.16, 0.385, 0, 0xc8b88a], [0.445, 0.05, 0.03, 0x3a6a9a], [0.41, -0.22, 0.03, WHITE]]) { body(x, z, y, c); top(x, z, y + 0.08, x === -0.36 ? WHITE : 0xc89870); } f.shell('b', 0.06, 0.09, 0.06, 0.2, 0, 0.425, 0xd83a3a); f.shell('b', 0.06, 0.07, 0.07, 0.44, 0, -0.16, WHITE);
}

/* ------------------------------------------------ Âge futuriste : le court suspendu ------------------------------------------------ */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0x5ae0f0, 0xf05ab8, 0x9aff6a][v], NEON2 = [0xf05ab8, 0xffd24a, 0x5ae0f0][v], SHELL = 0xeef0f2, DARK = 0x2a2e38, GREY = 0xb8bec8, HEDGE = 0x4a9a5a, COURT = [0x2a4a7a, 0x5a3a80, 0x1f5a5a][v];
  const Y = 0.46, CZ = -0.07, RX = 0.44, KZ = 0.66;
  const ring = (r: number, h: number, x: number, y: number, z: number, c: number, seg = 18, kz = 1) => f.add(new THREE.CylinderGeometry(r, r, h, seg, 1, true).scale(1, 1, kz), x, y + h / 2, z, c, 'neon');
  // le parvis rond et ses cercles
  f.add(new THREE.CylinderGeometry(0.48, 0.485, 0.01, 32, 1, false), 0, -0.004, 0, 0xd4d8de); f.add(new THREE.RingGeometry(0.4, 0.404, 32).rotateX(-PI / 2), 0, 0.0018, 0, 0xa8aeb8); f.add(new THREE.RingGeometry(0.45, 0.458, 32).rotateX(-PI / 2), 0, 0.0018, 0, NEON, 'neon');
  // le hall rond, sa porte et ses vitres, la tige qui s'évase en corolle
  f.cyl(0.165, 0.18, 0.02, 16, 0, 0, CZ, DARK); f.wall(0.145, 0.145, 0.17, 16, 0, 0.02, CZ, 0xffe0b8, true); for (let k = 0; k < 10; k++) { const a = 0.31 + (k * PI) / 5; f.add(slab(0.01, 0.17, 0.014, true), Math.sin(a) * 0.147, 0.105, CZ + Math.cos(a) * 0.147, SHELL, false, 0, 0, a); }
  f.plate(0.085, 0.13, 0.014, 0, 0.01, CZ + 0.145, DARK); f.plate(0.066, 0.115, 0.004, 0, 0.012, CZ + 0.156, 0xc8f4ff, true); f.cyl(0.182, 0.172, 0.056, 18, 0, 0.185, CZ, DARK); f.cyl(0.186, 0.186, 0.008, 18, 0, 0.241, CZ, SHELL); ring(0.187, 0.005, 0, 0.2425, CZ, NEON);
  [...'TENNIS'].forEach((l, i) => { const a = -0.12 + i * 0.235, g = new Flat(p, Math.sin(a) * 0.18, CZ + Math.cos(a) * 0.18, a); neonWord(g, l, 0, 0.192, 0.001, 0.54, i % 2 ? NEON : NEON2, NEON2); });
  f.wall(0.085, 0.15, 0.054, 16, 0, 0.247, CZ, SHELL); f.wall(0.08, 0.085, 0.05, 16, 0, 0.295, CZ, GREY); ring(0.086, 0.006, 0, 0.318, CZ, NEON2, 14);
  f.add(new THREE.CylinderGeometry(RX - 0.03, 0.085, 0.09, 26, 1, true).scale(1, 1, KZ), 0, 0.39, CZ, SHELL); for (let k = 0; k < 10; k++) { const a = (k * PI) / 5 + 0.2; f.tube([Math.sin(a) * 0.09, 0.345, CZ + Math.cos(a) * 0.075], [Math.sin(a) * (RX - 0.03), 0.43, CZ + Math.cos(a) * (RX - 0.03) * KZ], 0.004, GREY, false, 3); }
  // le plateau, son liseré de lumière, le jardin qui pend dessous, le court et son filet de laser
  f.add(new THREE.CylinderGeometry(RX, RX - 0.015, 0.026, 30).scale(1, 1, KZ), 0, Y - 0.013, CZ, SHELL); ring(RX + 0.002, 0.007, 0, Y - 0.016, CZ, NEON, 30, KZ);
  for (let k = 0; k < 15; k++) { const a = -2.0 + k * 0.285, r = RX - 0.035; f.ball(0.026 + H(k, 61) * 0.014, Math.sin(a) * r, Y - 0.045 - H(k, 62) * 0.012, CZ + Math.cos(a) * r * KZ, dk(HEDGE, 0.88 + H(k, 63) * 0.3), false, 1, 0.9 + (k % 3) * 0.25, 1); if (k % 5 === 2) f.ball(0.012, Math.sin(a) * (r + 0.026), Y - 0.05, CZ + Math.cos(a) * (r + 0.026) * KZ, 0xf2a6c8); }
  const L = 0.33, W = 0.15; f.add(new THREE.PlaneGeometry(L * 2 + 0.03, W * 2 + 0.03).rotateX(-PI / 2), 0, Y + 0.001, CZ, COURT); court(f, CZ, L, W, Y + 0.0025, NEON, 'neon');
  for (const s of [-1, 1]) { f.cyl(0.009, 0.013, 0.08, 6, 0, Y, CZ + s * (W + 0.02), DARK); f.ball(0.011, 0, Y + 0.085, CZ + s * (W + 0.02), NEON2, 'neon'); } for (let k = 0; k < 5; k++) f.shell('bfd', 0.003, 0.003, W * 2 + 0.03, 0, Y + 0.014 + k * 0.013, CZ, NEON2, 'neon');
  for (let k = 0; k < 14; k++) { const a = (k * PI) / 7, r = RX - 0.012; if (Math.cos(a) < -0.6) continue; f.shell('tb', 0.004, 0.032, 0.004, Math.sin(a) * r, Y, CZ + Math.cos(a) * r * KZ, GREY); } f.add(new THREE.TorusGeometry(RX - 0.012, 0.003, 3, 30).rotateX(PI / 2).scale(1, 1, KZ), 0, Y + 0.034, CZ, GREY);
  // le match : la grand-mère en bottes à réaction, le robot à quatre raquettes
  const at = duel(K, f, CZ + 0.085, Y + 0.035, 0.27, 1.05, 0.2, YELLOW);
  { const g = folk(K, f, at.l[0], at.l[1], PI / 2, 0xb88ad8, { y: Y + 0.035, step: 0.05, legs: 0xe8b894, skin: 0xe8b894, hair: 0xe8e8ee, R: [0.05, Y + 0.16, 0.045], ...{ L: [-0.07, Y + 0.17, 0.03] as V3, work: { s: -1 as const, amp: 0.95, freq: FREQ, phase: -PI / 2, axis: [0, 1, 0] as V3, tool: racket(NEON2, -1) } } }), y = Y + 0.035;
    g.wall(0.028, 0.045, 0.04, 8, 0, y + 0.045, 0, 0xb88ad8); g.ball(0.015, 0, y + 0.196, -0.008, 0xe8e8ee); g.plate(0.034, 0.01, 0.004, 0, y + 0.156, 0.0165, DARK); for (const s of [-1, 1]) { g.box(0.024, 0.02, 0.036, s * 0.014, y - 0.006, s * 0.05, DARK); g.add(new THREE.ConeGeometry(0.0105, 0.03, 5).rotateX(PI), s * 0.014, y - 0.018, s * 0.05, 0xffa040, 'neon'); } }
  { const [x, z] = at.r, y = Y + 0.03, g = f.sub(x, z, -PI / 2); g.add(new THREE.ConeGeometry(0.026, 0.03, 7).rotateX(PI), 0, y - 0.005, 0, NEON, 'neon'); g.cyl(0.036, 0.024, 0.03, 9, 0, y + 0.01, 0, DARK); g.cyl(0.03, 0.038, 0.075, 9, 0, y + 0.04, 0, SHELL); g.ball(0.034, 0, y + 0.145, 0, SHELL, false, 1, 0.82, 1, 1); g.box(0.05, 0.018, 0.014, 0, y + 0.138, 0.024, DARK); for (const s of [-1, 1]) g.box(0.01, 0.009, 0.004, s * 0.012, y + 0.142, 0.032, NEON2, 'neon'); g.cyl(0.0015, 0.0015, 0.03, 3, 0, y + 0.17, 0, GREY); g.ball(0.007, 0, y + 0.202, 0, NEON2, 'neon'); g.plate(0.024, 0.02, 0.004, 0, y + 0.07, 0.036, NEON, 'neon');
    ([[1, 0.1, 0.07, 0.03, 0], [-1, 0.1, 0.07, 0.03, 0], [1, 0.055, 0.075, 0.0, 1.3], [-1, 0.055, 0.075, 0.0, 2.1]] as number[][]).forEach(([s, h, dx, dz, ph], i) => { const hand: V3 = [s * dx, y + (i < 2 ? 0.105 : 0.045), dz], draw = (q: Parts) => { const k = g.on(q, [0, 0, 0]); k.tube([s * 0.03, y + h, 0], hand, 0.0065, GREY, false, 4); racket([NEON2, NEON, NEON, NEON2][i], s)(k, hand); }, sh = g.w(s * 0.03, y + h, 0); if (K.fan) K.fan(draw, sh, [0, 1, 0], i ? 0.6 * s : 0.95, i ? FREQ * (i === 1 ? 1 : 2) : FREQ, i ? ph : -PI / 2); else draw(p); }); }
  // le juge-drone au-dessus du filet, son œil et son sifflet
  { const y = Y + 0.24, z = CZ - 0.2; f.ball(0.034, 0, y, z, SHELL, false, 1.1, 0.9, 1, 1); f.ball(0.016, 0, y, z + 0.026, DARK); f.ball(0.008, 0, y + 0.002, z + 0.039, NEON2, 'neon'); f.shell('b', 0.05, 0.014, 0.05, 0, y + 0.026, z, DARK); f.shell('b', 0.04, 0.005, 0.028, 0, y + 0.028, z + 0.036, DARK); for (const s of [-1, 1]) { f.box(0.05, 0.005, 0.008, s * 0.052, y, z, GREY); f.cyl(0.026, 0.026, 0.003, 9, s * 0.076, y + 0.006, z, 0x9aa0a8); ring(0.0265, 0.004, s * 0.076, y + 0.005, z, NEON, 9); } }
  // le public dans ses bulles, sur deux rangs, derrière le court
  const COL = [0xf2c84b, 0x5a7ad8, 0xf08a6a, 0x5ac88a, 0xf2a6c8, 0xd8dce2, 0x8a6ad8, 0xf0503a];
  const pod = (x: number, y: number, z: number, i: number) => { const ry = Math.atan2(-x * 0.7, CZ - z + 0.02), g = f.sub(x, z, ry); g.add(new THREE.SphereGeometry(0.054, 8, 2, 0, PI * 2, PI / 2, PI / 2).scale(1, 0.75, 1), 0, y + 0.012, 0, SHELL); g.add(new THREE.CylinderGeometry(0.055, 0.055, 0.006, 8, 1, true), 0, y + 0.012, 0, i % 2 ? NEON : NEON2, 'neon'); viewer(K, g, 0, -0.006, 0, y + 0.004, COL[i % 8], { legs: DARK, up: i % 4 === 1, long: i % 3 === 2, hair: [0x2a2a2e, 0xf05ab8, 0xd8b060, 0x5ae0f0][i % 4] }); };
  for (let k = 0; k < 7; k++) { const a = -1.25 + k * 0.417; pod(Math.sin(a) * 0.435, Y + 0.075 + Math.abs(k - 3) * 0.004, CZ - Math.cos(a) * 0.36, k); } for (let k = 0; k < 4; k++) { const a = -0.75 + k * 0.5; pod(Math.sin(a) * 0.36, Y + 0.225, CZ - Math.cos(a) * 0.365, k + 8); }
  // le mât du fond, le tableau de lumière, la balle géante qui tourne et son anneau
  { const mz = -0.44; f.tube([0, 0.3, -0.12], [0, Y + 0.08, mz], 0.016, GREY, false, 6); f.tube([0, Y + 0.08, mz], [0, Y + 0.56, mz], 0.012, GREY, false, 6); f.add(pill(0.4, 0.13, 0.014, 0.03), 0, Y + 0.43, mz + 0.018, DARK); f.add(new THREE.TorusGeometry(0.06, 0.004, 3, 4), 0, Y + 0.43, mz + 0.02, DARK); const g = new Flat(p); neonWord(g, '40', -0.115, Y + 0.395, mz + 0.03, 0.85, NEON2, NEON2); neonWord(g, '15', 0.115, Y + 0.395, mz + 0.03, 0.85, NEON, NEON); for (const y of [-0.012, 0.018]) f.plate(0.012, 0.012, 0.004, 0, Y + 0.43 + y, mz + 0.026, SHELL, 'neon'); { const b = f.sub(0, mz + 0.01, PI); b.add(new THREE.CircleGeometry(0.042, 10), 0, Y + 0.43, 0.002, YELLOW, 'neon'); for (const s of [-1, 1]) for (const [y, w] of [[0.455, 0.09], [0.43, 0.07], [0.405, 0.09]]) b.plate(w, 0.008, 0.003, s * 0.12, Y + y - 0.004, 0, s < 0 ? NEON : NEON2, 'neon'); }
    const by = Y + 0.655; f.cyl(0.03, 0.014, 0.025, 8, 0, Y + 0.545, mz, DARK); const t = f.on(K.turn(f.w(0, by, mz), [0, 1, 0], 0.5), f.w(0, by, mz)); t.ball(0.075, 0, by, mz, YELLOW, false, 1, 1, 1, 1); t.add(seam(0.0765, 0.006), 0, by, mz, WHITE, 'neon', 0, 0.4); }
  // l'ascenseur de verre et ses passagers, à droite
  { const x = 0.335, z = 0.085; f.cyl(0.05, 0.055, 0.014, 10, x, 0, z, DARK); for (let k = 0; k < 5; k++) { const a = (k * PI * 2) / 5; f.shell('tb', 0.004, Y - 0.03, 0.004, x + Math.sin(a) * 0.044, 0.01, z + Math.cos(a) * 0.044, GREY); } for (const y of [0.06, 0.26, 0.38]) ring(0.046, 0.004, x, y, z, NEON, 10); f.cyl(0.042, 0.042, 0.008, 10, x, 0.12, z, SHELL); f.cyl(0.044, 0.044, 0.008, 10, x, 0.31, z, SHELL); folk(K, f, x, z, 0.8, 0xf08a3a, { y: 0.128, legs: DARK, hair: 0x4a3426, L: [-0.04, 0.29, 0.02] }); }
  // au sol : il pleut des balles, et l'homme au parapluie l'avait prévu
  { const x = 0.17, z = 0.3, g = folk(K, f, x, z, 0.5, 0x5a6a8a, { legs: DARK, hair: 0x2a2a2e, R: [0.024, 0.13, 0.03], L: [-0.03, 0.1, 0.04] }); g.tube([0.024, 0.12, 0.03], [0.012, 0.25, 0.012], 0.0028, DARK, false, 3); for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(0.085, 0.036, 1, 1, true, (k * PI) / 4, PI / 4), 0.012, 0.236, 0.012, k % 2 ? 0xf0503a : WHITE);
    const drop = (dx: number, dz: number, y: number, b: number, fr: number, ph: number) => { const draw = (q: Parts) => f.on(q, [0, 0, 0]).ball(0.0125, x + dx, y, z + dz, YELLOW, false, 1, 1, 1, 0); if (K.fan) K.fan(draw, f.w(x + dx, y, z + dz), [1, 0, 0], 0.8, fr, ph, b); else draw(p); }; drop(0.02, 0.0, 0.262, 0.09, 0.55, 0); drop(-0.045, 0.03, 0.245, 0.06, 0.7, 1.4); drop(0.1, 0.06, 0.01, 0.12, 0.5, 0.6); drop(-0.1, 0.02, 0.01, 0.1, 0.6, 2.2);
    for (const [dx, dz] of [[0.075, 0.08], [0.12, 0.0], [-0.03, 0.12], [0.03, 0.13], [0.0, 0.07]]) f.ball(0.0115, x + dx, 0.012, z + dz, YELLOW); }
  // le robot-balai qui les ramasse, sa hotte pleine
  { const g = f.sub(0.35, 0.265, 2.4); g.box(0.075, 0.03, 0.05, 0, 0.012, 0, SHELL); g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 6).rotateX(PI / 2).rotateY(PI / 2), 0, 0.016, 0.034, NEON2); g.cyl(0.032, 0.026, 0.05, 8, 0, 0.042, -0.006, GREY); for (const [x, z] of [[-0.012, -0.008], [0.012, -0.002], [0, -0.018], [0, 0.01], [0, -0.004]]) g.ball(0.0115, x, z === -0.004 ? 0.108 : 0.096, z, YELLOW); g.plate(0.03, 0.008, 0.004, 0, 0.026, 0.024, NEON, 'neon'); }
  // l'entraînement : l'enfant contre son hologramme
  { const g = f.sub(-0.335, 0.09, -0.2); g.cyl(0.05, 0.056, 0.012, 10, 0, 0, 0, DARK); g.add(new THREE.CylinderGeometry(0.046, 0.046, 0.005, 10, 1, true), 0, 0.014, 0, NEON, 'neon'); for (const s of [-1, 1]) g.shell('tb', 0.016, 0.06, 0.012, s * 0.014, 0.018, 0, NEON, 'neon'); g.box(0.05, 0.062, 0.02, 0, 0.078, 0, NEON, 'neon'); g.box(0.03, 0.034, 0.022, 0, 0.146, 0, NEON, 'neon'); g.tube([0.026, 0.13, 0], [0.07, 0.15, 0.03], 0.007, NEON, 'neon', 4); g.add(new THREE.TorusGeometry(0.022, 0.004, 3, 9), 0.095, 0.16, 0.036, NEON, 'neon');
    const k = g.sub(0.01, 0.15, PI, 0.8); folk(K, k, 0, 0, 0, 0xf2c84b, { step: 0.035, legs: DARK, hat: 'cap', hatColor: NEON2, L: [-0.05, 0.12, 0.03], R: [0.066, 0.13, 0.034], work: { s: 1, amp: 0.8, freq: 0.8, axis: [0, 1, 0], tool: racket(NEON2, 1) } }); }
  // le club des admirateurs et sa banderole au cœur
  { const g = f.sub(0.02, 0.35, PI + 0.3); for (const [x, c, h, k] of [[-0.075, 0xf05ab8, 0x2a2a2e, 0], [0.075, 0x5ac88a, 0xd8b060, 1]]) { const s = folk(K, g, x, 0, 0, c, { legs: DARK, hair: h, long: !k, L: [-0.03, 0.2, 0.02], R: [0.03, 0.2, 0.02] }); s.ry; } for (const r of [0, PI]) { const b = g.sub(0, 0.022, r); b.plate(0.2, 0.05, 0.002, 0, 0.2, 0.001, WHITE); for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(0.0115, 7), s * 0.0085, 0.23, 0.0035, 0xf03a5a); b.add(new THREE.CircleGeometry(0.0155, 3).rotateZ(-PI / 2), 0, 0.221, 0.0035, 0xf03a5a); for (const s of [-1, 1]) b.plate(0.05, 0.008, 0.003, s * 0.06, 0.222, 0.001, NEON2); } }
  // le chien-robot qui rapporte, les arbres en pot, le banc, le drapeau
  { const g = f.sub(-0.12, 0.435, 0.2); g.box(0.06, 0.026, 0.026, 0, 0.026, 0, SHELL); g.box(0.026, 0.024, 0.024, 0.036, 0.046, 0, SHELL); g.box(0.004, 0.008, 0.018, 0.05, 0.056, 0, NEON, 'neon'); g.ball(0.0115, 0.058, 0.046, 0, YELLOW); for (const x of [-0.02, 0.02]) for (const s of [-1, 1]) g.shell('tb', 0.006, 0.026, 0.006, x, 0, s * 0.009, GREY); g.tube([-0.03, 0.05, 0], [-0.05, 0.075, 0], 0.003, NEON2, false, 3); }
  for (const [x, z] of [[-0.44, -0.05], [0.42, -0.08], [-0.33, -0.3], [0.33, -0.3]]) { f.cyl(0.032, 0.024, 0.036, 8, x, 0, z, SHELL); f.ball(0.036, x, 0.07, z, HEDGE); f.ball(0.026, x + 0.006, 0.112, z, dk(HEDGE, 1.15)); }
  f.cyl(0.0035, 0.0035, 0.2, 4, 0.4, Y, CZ + 0.09, GREY); f.box(0.075, 0.045, 0.004, 0.44, Y + 0.15, CZ + 0.09, TEAM_FLAG);
  if (K.far) far5(K.far(), NEON, NEON2, COURT, COL);
}
function far5(q: Parts, NEON: number, NEON2: number, COURT: number, COL: number[]) {
  const f = new Lean(q), SHELL = 0xeef0f2, DARK = 0x2a2e38, Y = 0.46, CZ = -0.07, KZ = 0.66, body = (x: number, z: number, y: number, c: number) => f.shell('b', 0.06, 0.08, 0.045, x, y, z, c), top = (x: number, z: number, y: number, c = 0xc89870) => f.shell('b', 0.034, 0.045, 0.034, x, y, z, c);
  f.cyl(0.48, 0.485, 0.01, 14, 0, -0.009, 0, 0xd4d8de); f.wall(0.15, 0.165, 0.19, 8, 0, 0, CZ, 0xffe0b8, true); f.cyl(0.18, 0.165, 0.045, 10, 0, 0.19, CZ, SHELL); f.plate(0.09, 0.14, 0.02, 0, 0, CZ + 0.15, DARK); f.wall(0.085, 0.15, 0.11, 8, 0, 0.235, CZ, SHELL);
  f.add(new THREE.CylinderGeometry(0.41, 0.085, 0.09, 14, 1, true).scale(1, 1, KZ), 0, 0.39, CZ, SHELL); f.add(new THREE.CylinderGeometry(0.44, 0.42, 0.03, 16).scale(1, 1, KZ), 0, Y - 0.015, CZ, SHELL); f.add(new THREE.CylinderGeometry(0.443, 0.443, 0.008, 16, 1, true).scale(1, 1, KZ), 0, Y - 0.012, CZ, NEON, 'neon');
  for (let k = 0; k < 6; k++) { const a = -1.6 + k * 0.64; f.ball(0.045, Math.sin(a) * 0.4, Y - 0.05, CZ + Math.cos(a) * 0.4 * KZ, 0x4a9a5a, false, 1.3, 0.9, 1); }
  f.add(new THREE.PlaneGeometry(0.69, 0.33).rotateX(-PI / 2), 0, Y + 0.002, CZ, COURT); court(f, CZ, 0.33, 0.15, Y + 0.005, NEON, 'neon'); f.shell('b', 0.004, 0.06, 0.33, 0, Y + 0.01, CZ, NEON2, 'neon');
  body(-0.27, -0.13, Y + 0.05, 0xb88ad8); top(-0.27, -0.13, Y + 0.13); body(0.27, -0.22, Y + 0.04, SHELL); top(0.27, -0.22, Y + 0.13, DARK); f.ball(0.036, 0, Y + 0.24, CZ - 0.2, SHELL);
  for (let k = 0; k < 11; k++) { const u = k < 7, a = u ? -1.25 + k * 0.417 : -0.75 + (k - 7) * 0.5, x = Math.sin(a) * (u ? 0.435 : 0.36), z = CZ - Math.cos(a) * (u ? 0.36 : 0.365), y = u ? Y + 0.075 : Y + 0.225; f.cone(0.052, -0.04, 6, x, y + 0.012, z, SHELL); body(x, z, y + 0.012, COL[(u ? k : k + 1) % 8]); }
  f.shell('tb', 0.024, 0.6, 0.024, 0, Y - 0.03, -0.44, 0xb8bec8); f.shell('b', 0.4, 0.13, 0.016, 0, Y + 0.365, -0.422, DARK); for (const s of [-1, 1]) f.plate(0.12, 0.07, 0.004, s * 0.115, Y + 0.395, -0.413, s < 0 ? NEON2 : NEON, 'neon');
  f.cyl(0.045, 0.045, Y - 0.03, 6, 0.335, 0, 0.085, 0xb8d0dc); f.cone(0.085, 0.04, 8, 0.18, 0.216, 0.31, 0xf0503a);
  for (const [x, z, c] of [[0.17, 0.3, 0x5a6a8a], [-0.05, 0.33, 0x5ac88a], [0.09, 0.37, 0xf05ab8], [-0.36, 0.24, 0xf2c84b], [-0.335, 0.09, NEON]]) { body(x, z, 0.02, c); top(x, z, 0.1); } f.shell('b', 0.08, 0.09, 0.05, 0.35, 0, 0.265, SHELL); f.add(new THREE.BoxGeometry(0.2, 0.05, 0.006), 0.02, 0.225, 0.35, WHITE, false, 0, 0, 0.3);
  for (const [x, z] of [[-0.43, 0.02], [0.42, -0.08], [-0.33, -0.3], [0.33, -0.3]]) f.ball(0.045, x, 0.06, z, 0x4a9a5a, false, 1, 1.3, 1);
}
