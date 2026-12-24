import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import type { People } from '../world/archipelago';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk, dog } from './maquette';
import { folk, type FolkO } from './barber';
import { TEAM_A } from './teamPaint';
import { Face, mosaic } from './models/oriental';
import { pal, isSepti, allyWing, ourWing, allyWindows, twoFlags, lamp, tree, tiles, pick, type ConcessionKit } from './models/concession';

/**
 * Le port marchand partagé (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 9b, 24 déc. 2026), âges 3 à 5, de
 * -1,5 à 1,5, le quai vers l'eau (+z). Une seule histoire par âge, dessinée au style de l'allié (Sablais, Jadéens, Septi) :
 * murs, portes, cuir, motifs, lampes, arbres et tenues changent. Dans chaque scène, quelqu'un de chez nous et quelqu'un de chez
 * eux. Le quai garde les mesures de l'ancien (`QZ0`, `QZ1`, `QY`) et rien ne dépasse sur l'eau : les vapeurs y passent.
 * - Âge industriel, la malle : la gare maritime est une malle de voyage géante, ouverte sur le quai.
 * - Époque moderne, l'escalade des cadeaux : chaque peuple en rend un plus gros, la grue apporte le suivant.
 * - Âge futuriste, le bateau en papier : la gare est pliée dans une feuille quadrillée, on plie les prochains sur le quai.
 */
/** Le quai : du fond au bord de l'eau, et sa hauteur (celle de l'ancien modèle une fois posé, au-dessus du sol de `Lean`) */
const QZ0 = 0.86, QZ1 = 1.48, QY = 0.076;
const WHITE = 0xf6f2e8, GOLD = 0xd8a84a, INK = 0x2a2a30;

// ---------- Les gens des îles (aussi pour la halle des échanges et le site des Jeux) ----------

/** D'où vient quelqu'un : de chez nous, ou d'un des peuples des îles (les Septi : `asie`, sur la carte des pirates) */
export type Side = 'us' | People;
/** L'ancien ennemi, réconcilié : l'autre peuple que l'allié */
export const rivalOf = (people: People): People => (people === 'orient' ? 'asie' : 'orient');
/** La couleur de chaque camp, celle de son drapeau */
export const sideColor = (s: Side): number => (s === 'us' ? TEAM_A : pal(s, 3).flag);
/**
 * Un habitant d'un des trois peuples, reconnaissable de loin : nous, le vêtement à nos couleurs ; les Sablais, robe claire et
 * turban ; les Jadéens, large ceinture, chapeau de paille pointu ou chignon ; les Septi, pagne au soleil et couronne de feuilles.
 * `i` choisit la tenue
 */
export function islander(K: ModelKit, f: Lean, age: number, side: Side, i: number, x: number, z: number, ry: number, o: FolkO = {}): Lean {
  const y = o.y ?? 0, top = y + (o.sit ? 0.122 : 0.18), t = y + (o.sit ? 0.012 : 0.07), long = !o.sit && !o.step && o.skirt === undefined;
  if (side === 'us') {
    const hat: FolkO = age === 3 ? pick<FolkO>([{ hat: 'cap', hatColor: 0x3a3a44 }, { hat: 'top', hatColor: 0x26262c }, { hat: 'brim', hatColor: 0xe8d8a8 }], i) : age === 4 ? pick<FolkO>([{ hat: 'cap', hatColor: 0xf2ece0 }, {}, { hat: 'helmet', hatColor: 0xf2c84b }], i) : {};
    return folk(K, f, x, z, ry, TEAM_A, { legs: pick([0x3a3a48, 0x5a4a3a, 0x2e3a52], i), ...hat, ...o });
  }
  if (side === 'orient') {
    const c = pick([0xf2ece0, 0x2fa8a0, 0xd8b47a], i), g = folk(K, f, x, z, ry, c, { skirt: long ? dk(c, 0.9) : undefined, legs: dk(c, 0.82), ...(i % 2 ? {} : { beard: [0x2a2420, 0.03] as [number, number] }), ...o });
    if (!o.hat) { const w = pick([0x2fa8a0, 0xf6f0e2, 0xc7563e], i); g.cup(0.027, 0.023, 0.022, 7, 0, top - 0.01, 0, w); g.cup(0.012, 0.022, 0.014, 6, 0, top + 0.012, 0, dk(w, 0.92)); }
    return g;
  }
  if (isSepti()) {
    const c = pick([0xa8532e, 0xf2e8d4, 0xe0a42c], i), g = folk(K, f, x, z, ry, c, { hair: 0x2a221e, skin: pick([0xa87850, 0xb8865a, 0x9a6a44], i), legs: 0xa87850, ...o });
    if (!o.sit) { g.shell('b', 0.06, 0.045, 0.042, 0, y + 0.034, 0, pick([0xe0a42c, 0xa8532e, 0xf2e8d4], i)); g.shell('tb', 0.062, 0.01, 0.044, 0, y + 0.044, 0, 0x7a3a22); }
    if (!o.hat) { g.shell('b', 0.042, 0.01, 0.042, 0, top - 0.012, 0, 0x5f8f3e); g.ball(0.01, 0.014, top - 0.002, 0.02, pick([0xf2c23a, 0xf4f4f0, 0xe0603a], i)); }
    return g;
  }
  const c = pick([0xb02a22, 0x2f6e5a, 0x34343c], i), g = folk(K, f, x, z, ry, c, { skirt: long ? c : undefined, hair: 0x2a2a2e, legs: dk(c, 0.75), ...o });
  g.shell('tb', 0.058, 0.02, 0.038, 0, t + 0.004, 0, 0xe8c04a);
  if (!o.hat) { if (i % 2) { g.ball(0.014, 0, top + 0.004, -0.006, 0x2a2a2e); g.shell('', 0.036, 0.004, 0.004, 0, top + 0.002, -0.006, C.gold); } else g.add(new THREE.ConeGeometry(0.046, 0.03, 8), 0, top + 0.004, 0, 0xe0c27a); }
  return g;
}
/** Le kit sans personnages animés : pour quelqu'un posé sur une pièce qui bouge déjà */
export const still = (K: ModelKit): ModelKit => ({ ...K, fan: undefined });
/** Un petit : les trois quarts d'un grand */
export const small = (K: ModelKit, f: Lean, age: number, side: Side, i: number, x: number, z: number, ry: number, o: FolkO = {}) => { const g = f.sub(x, z, ry, 0.72); return islander(K, g, age, side, i, 0, 0, 0, { hat: 'none', ...o, ...(o.y !== undefined ? { y: o.y / 0.72 } : {}) }); };

// ---------- Le quai et ses pièces ----------

/** Le quai : parement, chaperon, joints, défenses, bittes et leur cordage, une échelle ; `bitt` dessine une autre bitte */
function quay(f: Lean, age: number, stone: number, bitt?: (x: number, z: number) => void) {
  const D = QZ1 - QZ0, zc = (QZ0 + QZ1) / 2, edge = age === 3 ? dk(stone, 0.8) : age === 4 ? 0xd8a43c : 0x7ac8ff;
  f.shell('b', 2.94, QY, D, 0, 0, zc, stone);
  f.shell('b', 2.96, 0.022, 0.07, 0, QY - 0.004, QZ1 - 0.037, edge, age >= 5 ? 'neon' : false);
  for (let i = 0; i < 9; i++) f.shell('bd', 0.006, 0.002, D - 0.08, -1.3 + i * 0.325, QY, zc - 0.03, dk(stone, 0.86));
  f.shell('bd', 2.94, 0.002, 0.006, 0, QY, zc - 0.05, dk(stone, 0.86));
  for (let i = 0; i < 6; i++) f.shell('bd', 0.05, QY - 0.01, 0.018, -1.25 + i * 0.5, 0, QZ1 + 0.004, INK);
  for (let i = 0; i < 5; i++) { const x = -1.3 + i * 0.65; if (bitt) { bitt(x, QZ1 - 0.13); continue; } f.wall(0.024, 0.032, 0.05, 6, x, QY, QZ1 - 0.13, INK); f.cup(0.036, 0.036, 0.014, 6, x, QY + 0.05, QZ1 - 0.13, INK); f.add(new THREE.TorusGeometry(0.036, 0.009, 3, 8).rotateX(PI / 2), x, QY + 0.012, QZ1 - 0.13, ROPE); }
}
/** Une valise : corps, deux sangles, poignée */
function bag(f: Lean, x: number, y: number, z: number, ry: number, w: number, h: number, d: number, c: number, s = GOLD) {
  const g = f.sub(x, z, ry); g.shell('b', w, h, d, 0, y, 0, c);
  for (const u of [-1, 1]) g.shell('b', w * 0.09, h + 0.004, d + 0.006, u * w * 0.28, y, 0, s);
  g.shell('bd', w * 0.3, 0.012, 0.01, 0, y + h * 0.7, d / 2 + 0.005, dk(s, 0.7));
}
const BAGS = [0x8a4a2a, 0x3f6a6a, 0xb8863c, 0x7a2a34, 0x4a5a8a, 0xc8a878];

// ---------- Âge industriel : la malle ----------

/** Étiquette de voyage collée sur le cuir : un dessin d'île, jamais de texte ; `k` choisit le dessin */
function label(F: Face, u: number, y: number, s: number, rz: number, k: number) {
  const bg = pick([0xf2e2b8, 0x8fc4d8, 0xf2c84b, 0xe8785a, 0xf6f2e8], k), n = 0.006;
  if (k % 3 === 1) { F.add(new THREE.CircleGeometry(s * 0.62, 12), u, y, n, 0xc0392e); F.add(new THREE.CircleGeometry(s * 0.52, 12), u, y, n + 0.002, bg); }
  else { F.plane(s * 1.35, s, u, y, n, 0xfaf6ea, false, rz); F.plane(s * 1.2, s * 0.85, u, y, n + 0.002, bg, false, rz); }
  const tri = (w: number, h: number, du: number, dy: number, c: number, m: number) => F.add(new THREE.ConeGeometry(w, h, 3, 1, true).scale(1, 1, 0.01), u + du, y + dy, n + m, c, false, rz * 0.5);
  if (k % 5 === 0) { F.plane(s * 1.0, s * 0.2, u, y - s * 0.28, n + 0.004, 0x3a8ab0, false, rz); tri(s * 0.36, s * 0.55, 0, 0.02 * s, 0x6a5a50, 0.005); F.plane(s * 0.2, s * 0.1, u, y + s * 0.24, n + 0.008, 0xf07a3a, false, rz); } // le volcan
  else if (k % 5 === 1) { F.add(new THREE.CircleGeometry(s * 0.2, 8), u + s * 0.12, y + s * 0.14, n + 0.004, 0xf2a83a); F.plane(s * 0.6, s * 0.1, u, y - s * 0.2, n + 0.005, 0x3f7a4a); F.plane(s * 0.05, s * 0.4, u - s * 0.16, y, n + 0.006, 0x7a5536, false, 0.2); for (const a of [-0.7, 0.7]) F.plane(s * 0.3, s * 0.08, u - s * 0.16 + a * s * 0.16, y + s * 0.18, n + 0.007, 0x4a8a4a, false, -a); } // le palmier
  else if (k % 5 === 2) { F.plane(s * 0.7, s * 0.18, u, y - s * 0.16, n + 0.004, INK, false, rz); F.plane(s * 0.16, s * 0.34, u, y + s * 0.08, n + 0.005, 0xc0392e, false, rz); F.plane(s * 1.1, s * 0.08, u, y - s * 0.3, n + 0.005, 0x3a8ab0, false, rz); } // le vapeur
  else if (k % 5 === 3) for (let i = 0; i < 3; i++) tri(s * 0.26, s * 0.4, (i - 1) * s * 0.32, -s * 0.1 + (i % 2) * s * 0.08, pick([0x3f7262, 0xf2e2b8], i), 0.004 + i * 0.001); // les toits
  else { F.add(new THREE.CircleGeometry(s * 0.24, 8).scale(1.3, 0.8, 1), u - s * 0.06, y, n + 0.004, 0x3a6ab0); F.add(new THREE.CircleGeometry(s * 0.17, 3), u + s * 0.32, y, n + 0.005, 0x3a6ab0, false, 1.05); } // le poisson
}
/** Le trou de serrure : un rond sur une jupe évasée, base en bas */
function keyhole(r: number, h: number): THREE.Shape {
  const s = new THREE.Shape(); s.moveTo(-r * 0.95, 0); s.lineTo(r * 0.95, 0); s.lineTo(r * 0.45, h - r * 1.75);
  for (let i = 0; i <= 8; i++) { const a = -PI / 2 + 0.45 + (i / 8) * (PI * 2 - 0.9); s.lineTo(Math.cos(a) * r, h - r + Math.sin(a) * r); }
  s.lineTo(-r * 0.45, h - r * 1.75); return s;
}
const T = { x: -0.32, z: -0.86, w: 1.86, d: 0.84, h: 0.58, lid: 0.8 };
/** Les teintes de la malle : cuir, sangles, doublure et son motif, selon le peuple et la variante */
function leather(people: People, v: number) {
  if (people === 'orient') return { skin: pick([0xb8804a, 0xa86a3c, 0xc89a62], v), strap: 0x1f7470, lining: pick([0xf2e6cc, 0xe8d8c0, 0xf6eedc], v), a: 0x2f9e9a, b: 0x274f8c };
  if (isSepti()) return { skin: pick([0xb8863c, 0xa8703a, 0xc89a4c], v), strap: 0x7a3a22, lining: pick([0xf2e8d4, 0xf0dcb0, 0xf6eee0], v), a: 0xa8532e, b: 0xe0a42c };
  return { skin: pick([0xa8352a, 0x8e2a2c, 0xb04a34], v), strap: 0x34241e, lining: pick([0xf6e4b6, 0xe8dcc8, 0xf2e8d0], v), a: 0x3f7262, b: 0xd8b04a };
}

function trunk(p: Parts, f: Lean, K: ModelKit, people: People, v: number) {
  const L = leather(people, v), { x: X, z: Z, w: W, d: D, h: HB } = T, zf = Z + D / 2, zb = Z - D / 2, th = 0.05, dkL = dk(L.skin, 0.8);
  // la caisse : quatre parois, la doublure dedans
  f.shell('b', W, HB, th, X, 0, zf - th / 2, L.skin); f.shell('b', W, HB, th, X, 0, zb + th / 2, L.skin);
  for (const s of [-1, 1]) f.shell('bfd', th, HB, D - 0.02, X + s * (W / 2 - th / 2), 0, Z, dk(L.skin, 0.93));
  f.shell('rlbfd', W - 0.08, 0.004, D - 0.08, X, 0.3, Z, L.lining);
  // le bord et le socle cerclés de cuivre, les coins
  for (const y of [0, HB - 0.03]) { f.shell('b', W + 0.02, 0.035, 0.03, X, y, zf - 0.005, dkL); for (const s of [-1, 1]) f.shell('bfd', 0.03, 0.035, D, X + s * (W / 2 - 0.005), y, Z, dkL); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const y of [0, HB - 0.1]) f.shell('b', 0.1, 0.105, 0.1, X + s * (W / 2 - 0.036), y, Z + t * (D / 2 - 0.036), GOLD);
  // les sangles et leurs boucles, qui pendent défaites, les fermoirs
  for (const s of [-1, 1]) {
    f.plate(0.1, HB + 0.01, 0.012, X + s * 0.56, 0, zf + 0.006, L.strap); f.plate(0.13, 0.07, 0.012, X + s * 0.56, 0.36, zf + 0.016, GOLD); f.plate(0.08, 0.035, 0.006, X + s * 0.56, 0.377, zf + 0.026, L.strap);
    f.shell('b', 0.1, 0.012, 0.13, X + s * 0.56, HB, zf - 0.04, L.strap);
    f.add(new THREE.TorusGeometry(0.1, 0.018, 4, 8, PI).rotateX(PI).rotateY(PI / 2), X + s * (W / 2 + 0.025), 0.4, Z, L.strap);
  }
  // la porte : le trou de la serrure, dans sa plaque de cuivre
  f.plate(0.36, 0.42, 0.014, X, 0, zf + 0.007, GOLD); for (const [u, y] of [[-0.15, 0.38], [0.15, 0.38], [-0.15, 0.04], [0.15, 0.04]]) f.ball(0.014, X + u, y, zf + 0.018, dk(GOLD, 0.75));
  f.add(new THREE.ShapeGeometry(keyhole(0.098, 0.36), 6), X, 0.004, zf + 0.0165, INK); f.add(new THREE.ShapeGeometry(keyhole(0.082, 0.33), 6), X, 0.006, zf + 0.0185, 0xffd890, true);
  f.shell('b', 0.4, 0.022, 0.1, X, 0, zf + 0.06, 0xcfc4b0);
  // les fenêtres au style de l'allié, les étiquettes des îles
  const F = new Face(p, 0, X, zf), R = new Face(p, PI / 2, X + W / 2, Z), B = new Face(p, PI, X, zb), G = new Face(p, -PI / 2, X - W / 2, Z);
  allyWindows(F, [-0.8, -0.34, 0.34, 0.8], 0.33, 0.1, 0.14, people, 3, false);
  allyWindows(R, [-0.24, 0.24], 0.33, 0.1, 0.14, people, 3, false); allyWindows(B, [-0.66, -0.22, 0.22, 0.66], 0.33, 0.1, 0.14, people, 3, false);
  label(F, -0.77, 0.17, 0.17, 0.12, 0); label(F, -0.35, 0.17, 0.15, -0.1, 2); label(F, 0.35, 0.17, 0.15, 0.1, 1); label(F, 0.79, 0.16, 0.16, -0.14, 3);
  label(R, -0.02, 0.17, 0.2, 0.1, 4); label(B, -0.5, 0.17, 0.2, 0.1, 5); label(B, 0.0, 0.17, 0.18, -0.1, 7); label(B, 0.55, 0.17, 0.2, -0.08, 3); label(G, 0, 0.18, 0.2, 0.08, 2);
  // le couvercle relevé : cuir au dos, doublure à motifs, charnières et compas
  const lz = zb - 0.05, y0 = HB - 0.01, zi = lz + 0.076;
  f.shell('b', W, T.lid, 0.12, X, y0, lz, L.skin); f.shell('bd', W - 0.1, T.lid - 0.1, 0.006, X, y0 + 0.05, zi - 0.012, L.lining);
  for (const s of [-1, 1]) { f.shell('b', 0.1, 0.1, 0.15, X + s * (W / 2 - 0.036), y0 + T.lid - 0.088, lz, GOLD); f.tube([X + s * (W / 2 - 0.03), y0 + 0.42, zi], [X + s * (W / 2 - 0.03), HB - 0.01, Z + 0.1], 0.009, GOLD, false, 4); }
  const BL = new Face(p, PI, X, lz - 0.06, 0); for (const s of [-1, 1]) BL.plane(0.1, T.lid, s * 0.56, y0 + 0.012 + T.lid / 2, 0.004, L.strap); label(BL, 0, y0 + 0.5, 0.3, 0.06, 0); label(BL, -0.3, y0 + 0.2, 0.2, -0.12, 1); label(BL, 0.78, y0 + 0.4, 0.19, 0.1, 8);
  const I = new Face(p, 0, X, zi - 0.008);
  if (people === 'orient') { mosaic(I, 0, W - 0.16, y0 + T.lid - 0.12, 0.1, [L.a, 0xf3eee3, L.b]); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) I.plane(0.05, 0.05, -0.76 + i * 0.19, y0 + 0.36 + j * 0.16, 0.004, j ? L.b : L.a, false, PI / 4); }
  else if (isSepti()) for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) I.add(new THREE.CircleGeometry(0.062, 3), -0.78 + i * 0.173, y0 + 0.36 + j * 0.16, 0.004, (i + j) % 2 ? L.a : L.b, false, (j % 2 ? -1 : 1) * PI / 2);
  else for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) I.add(new THREE.RingGeometry(0.045, 0.066, 7, 1, 0, PI), -0.77 + i * 0.2 + (j % 2) * 0.1, y0 + 0.32 + j * 0.13, 0.004, j % 2 ? L.b : L.a);
  // dans le couvercle : l'horloge des départs, la grande poche et ce qui en dépasse (peigne, brosse à dents, carte postale)
  I.add(new THREE.CircleGeometry(0.17, 16), 0.0, y0 + 0.5, 0.012, GOLD); I.add(new THREE.CircleGeometry(0.145, 16), 0.0, y0 + 0.5, 0.015, 0xfff4d8, true); for (let k = 0; k < 4; k++) I.plane(0.01, 0.03, Math.sin(k * PI / 2) * 0.12, y0 + 0.5 + Math.cos(k * PI / 2) * 0.12, 0.018, INK, false, -k * PI / 2);
  I.plane(0.014, 0.1, 0.0, y0 + 0.545, 0.019, INK); I.plane(0.014, 0.075, 0.028, y0 + 0.485, 0.02, INK, false, 1.1);
  f.box(0.05, 0.42, 0.02, X - 0.66, y0 + 0.16, zi + 0.02, 0x4a9ad0, false, 0.12); f.box(0.075, 0.12, 0.05, X - 0.712, y0 + 0.56, zi + 0.025, 0xfafafa, false, 0.12);
  f.box(0.24, 0.07, 0.02, X - 0.42, y0 + 0.42, zi + 0.02, 0xe8785a, false, -0.08); for (let i = 0; i < 6; i++) f.box(0.018, 0.12, 0.016, X - 0.52 + i * 0.038, y0 + 0.31 + (5 - i) * 0.003, zi + 0.02, 0xe8785a, false, -0.08);
  f.shell('b', 0.72, 0.24, 0.05, X - 0.5, y0 + 0.02, zi + 0.02, L.a); f.shell('bd', 0.74, 0.03, 0.06, X - 0.5, y0 + 0.24, zi + 0.02, L.b);
  // la cheminée peinte de la ligne, son enseigne, qui fume
  { const x = X + 0.72, z = zb + 0.2; f.wall(0.1, 0.1, 0.5, 12, x, 0.3, z, 0xc0392e); f.wall(0.104, 0.104, 0.09, 12, x, 0.62, z, WHITE); f.wall(0.1, 0.1, 0.22, 12, x, 0.8, z, 0xc0392e); f.cup(0.114, 0.106, 0.13, 12, x, 1.0, z, INK); f.add(new THREE.CircleGeometry(0.084, 10).rotateX(-PI / 2), x, 1.132, z, 0x101014); K.smoke(x, 1.18, z, 2); }
  // la salle d'attente : piles de linge plié où l'on patiente, chaussettes roulées
  for (const [u, w, n, k] of [[-0.68, 0.4, 3, 0], [-0.22, 0.38, 2, 3], [0.24, 0.36, 3, 1]] as const) for (let i = 0; i < n; i++) { f.shell('b', w - i * 0.03, 0.05, 0.4, X + u, 0.3 + i * 0.052, Z - 0.06, pick([0xf6f2e8, 0x8fb8d8, 0xe8a0a0, 0xf2d88a, 0xa8c8a0], i + k)); f.shell('b', 0.05, 0.006, 0.41, X + u, 0.352 + i * 0.052, Z - 0.06, dk(pick([0xf6f2e8, 0x8fb8d8, 0xe8a0a0, 0xf2d88a, 0xa8c8a0], i + k), 0.86)); }
  islander(K, f, 3, people, 0, X - 0.76, Z + 0.03, 0.2, { sit: true, y: 0.456, L: [-0.02, 0.53, 0.05], R: [0.02, 0.53, 0.05] }); islander(K, f, 3, 'us', 1, X - 0.62, Z + 0.04, -0.2, { sit: true, y: 0.456 });
  islander(K, f, 3, 'us', 2, X + 0.17, Z + 0.03, 0.3, { sit: true, y: 0.456, skirt: 0x7a4a7a }); islander(K, f, 3, people, 1, X + 0.31, Z + 0.03, -0.4, { sit: true, y: 0.456, L: [-0.01, 0.55, 0.05], R: [0.01, 0.55, 0.05] });
  for (const [u, w, c] of [[-0.24, 0.12, 0xd84a3e], [0.52, 0.18, 0x3a5a9a]] as const) { f.ball(0.075, X + u, 0.42 + (u < 0 ? 0.06 : -0.05), Z + w, c, false, 1.2, 0.85, 1, 1); f.add(new THREE.TorusGeometry(0.045, 0.018, 4, 8), X + u + 0.07, 0.43 + (u < 0 ? 0.06 : -0.05), Z + w, WHITE, false, 0, 0, 1.2); }
  // la manche d'une chemise géante et une chaussette qui dépassent
  { const q = (u: number, y: number, n: number) => f.w(X + u, y, zf + n), st = [0xf6f2e8, 0xc0392e]; for (let i = 0; i < 6; i++) { const y1 = HB + 0.014 - i * 0.062, y2 = y1 - 0.062, w = (y: number) => 0.075 + (HB - y) * 0.03, s = (y: number) => 0.18 + (HB - y) * 0.12; quad(p, q(s(y1) - w(y1), y1, 0.022), q(s(y2) - w(y2), y2, 0.03), q(s(y2) + w(y2), y2, 0.03), q(s(y1) + w(y1), y1, 0.022), st[i % 2]); } f.shell('b', 0.19, 0.055, 0.03, X + 0.235, HB - 0.42, zf + 0.026, WHITE, false, 0.1); f.ball(0.014, X + 0.29, HB - 0.39, zf + 0.045, GOLD); f.shell('b', 0.16, 0.02, 0.16, X + 0.18, HB, zf - 0.06, WHITE); }
}

function age3(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 3), or = people === 'orient', N = still(K);
  quay(f, 3, or ? 0xd8c7a2 : isSepti() ? 0xd2c4a4 : 0xa8a49a); tiles(p, -1.42, -0.36, 0.86, 0.84, 0.29, c.ground, c.ground2);
  trunk(p, f, K, people, v);
  // le bureau de la ligne, à notre style
  ourWing(p, K, 3, 1.1, -0.98, 0.62, 0.62, { floors: 2, fh: 0.25, door: 0, win: 2, side: 2 });
  f.plate(0.44, 0.07, 0.014, 1.1, 0.29, -0.66, 0x2a3e5a); f.cup(0.02, 0.02, 0.04, 6, 1.1, 0.305, -0.648, 0xc0392e); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) f.plate(0.05, 0.024, 0.004, 1.1 + s * (0.07 + i * 0.07), 0.312, -0.65, 0xf2e2b8, true);
  // la valise qui ne ferme pas : un des nôtres et un des leurs assis dessus, et ils rebondissent
  { const x = 0.42, z = 0.22, ry = 0.25, g = f.sub(x, z, ry), W = 0.44, D = 0.26; g.shell('b', W, 0.13, D, 0, 0, 0, 0x8a4a2a); for (const s of [-1, 1]) for (const t of [-1, 1]) g.shell('b', 0.05, 0.05, 0.05, s * (W / 2 - 0.018), 0.085, t * (D / 2 - 0.018), GOLD);
    for (let i = 0; i < 9; i++) g.shell('b', 0.05, 0.03 + H(i, 3) * 0.02, 0.09, -0.19 + i * 0.047, 0.125, D / 2 - 0.02 + H(i, 4) * 0.02, pick([0xf2c84b, 0xf6f2e8, 0xe8785a, 0x4a9ad0, 0x7ab86a], i), false, (H(i, 5) - 0.5) * 0.8); g.shell('b', 0.09, 0.02, 0.17, 0.12, 0.06, D / 2 + 0.05, 0xe8a0a0, false, 0.3);
    const draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]); h.shell('', W + 0.02, 0.05, D + 0.02, 0, 0.165, -0.01, 0x9a5a34); for (const u of [-1, 1]) h.shell('b', 0.04, 0.054, D + 0.03, u * 0.13, 0.166, -0.01, GOLD); islander(N, h, 3, 'us', 0, -0.09, 0.03, -0.1, { sit: true, y: 0.215, L: [-0.06, 0.26, -0.02], R: [0.06, 0.38, 0.02] }); islander(N, h, 3, people, 1, 0.1, 0.03, 0.1, { sit: true, y: 0.215, L: [-0.06, 0.38, 0.02], R: [0.06, 0.26, -0.02] }); };
    if (K.fan) K.fan(draw, g.w(0, 0.2, 0), [1, 0, 0], 0.02, 1.1, 0, 0.03); else draw(p); }
  // la file : la pile de cartons à chapeaux, la baignoire à pattes, la grande horloge à dos d'homme
  { const x = -0.98, z = 0.1, piv = f.w(x, 0.12, z + 0.06), q = f.on(K.swing ? K.swing(piv, [0.3, 0, 1], 0.045, 0.5) : p, K.swing ? piv : [0, 0, 0]); let y = 0.12; for (let i = 0; i < 7; i++) { const r = 0.075 - i * 0.005, h = 0.058, dx = Math.sin(i * 1.7) * 0.014, cc = pick([0xe8a0a0, 0xf6f2e8, 0x8fb8d8, 0xf2d88a], i); q.cup(r, r, h, 9, x + dx, y, z + 0.06, cc); q.wall(r + 0.004, r + 0.004, 0.018, 9, x + dx, y + h - 0.016, z + 0.06, dk(cc, 0.78)); y += h; } islander(K, f, 3, 'us', 1, x, z - 0.03, 0, { hat: 'none', step: 0.04, L: [-0.05, 0.125, 0.07], R: [0.05, 0.125, 0.07] }); }
  { const g = f.sub(-0.72, 0.42, 0.5); for (const s of [-1, 1]) g.tube([s * 0.022, 0.13, 0], [s * 0.022, 0.0, s * 0.045], 0.014, or ? 0xd8b47a : 0xa8532e, false, 4); g.add(new THREE.SphereGeometry(0.115, 10, 4, 0, PI * 2, 0, PI / 2).scale(0.85, 0.95, 1.55), 0, 0.12, 0, WHITE); g.add(new THREE.TorusGeometry(0.112, 0.014, 4, 12).rotateX(PI / 2).scale(0.87, 1, 1.56), 0, 0.12, 0, 0xe8e4da); for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(0.014, 0.05, 0.014, s * 0.05, 0.2, t * 0.1, GOLD); g.tube([0, 0.15, -0.165], [0, 0.09, -0.19], 0.01, GOLD, false, 4); }
  { const x = -1.26, z = 0.52, g = islander(K, f, 3, people, 2, x, z, 0.9, { step: 0.035, L: [-0.03, 0.15, 0.04], R: [0.03, 0.15, 0.04] }); g.shell('b', 0.09, 0.34, 0.07, 0, 0.07, -0.06, 0x6a4028); g.shell('b', 0.11, 0.03, 0.085, 0, 0.4, -0.06, 0x7a4c30); g.add(new THREE.CircleGeometry(0.034, 10).rotateY(PI), 0, 0.36, -0.097, 0xfff4d8, true); g.shell('fb', 0.05, 0.16, 0.004, 0, 0.12, -0.096, 0xc8a060); }
  // le voyageur qui n'emporte que sa brosse à dents, et le douanier qui trouve ça louche
  islander(K, f, 3, 'us', 0, 0.02, 0.6, -1.2, { hat: 'cap', R: [0.045, 0.23, 0.03] }); { const h = f.w(-0.01, 0.25, 0.59); p.box(0.008, 0.07, 0.008, h[0], h[1] - 0.012, h[2], 0x4a9ad0); p.box(0.014, 0.02, 0.012, h[0], h[1] + 0.05, h[2], WHITE); }
  { const g = islander(K, f, 3, people, 1, -0.2, 0.68, 1.5, { R: [0.03, 0.17, 0.09], L: [-0.045, 0.1, 0.02] }); g.add(new THREE.TorusGeometry(0.028, 0.005, 3, 9), 0.03, 0.2, 0.12, GOLD); g.tube([0.03, 0.17, 0.09], [0.03, 0.178, 0.11], 0.005, INK, false, 3); g.shell('b', 0.06, 0.01, 0.04, 0, 0.075, 0, GOLD); }
  // les malles du quai, celle qui a des yeux (un passager clandestin), le chien qui l'a senti
  { const g = f.sub(0.9, 0.42, -0.5); g.shell('b', 0.26, 0.17, 0.17, 0, 0, 0, 0x3f6a6a); g.shell('b', 0.27, 0.05, 0.18, 0, 0.172, 0.004, 0x4a7a7a, false, 0.09); g.shell('d', 0.2, 0.022, 0.004, 0, 0.158, 0.086, 0x101014); for (const s of [-1, 1]) { g.add(new THREE.CircleGeometry(0.014, 7), s * 0.028, 0.17, 0.0895, 0xffffff, true); g.add(new THREE.CircleGeometry(0.006, 5), s * 0.028 - 0.004, 0.169, 0.091, 0x101014); g.shell('b', 0.02, 0.18, 0.176, s * 0.09, 0, 0, GOLD); } dog(f, 1.08, 0.6, 2.2, 0xc8a070); }
  bag(f, 1.2, 0, 0.12, 0.2, 0.24, 0.15, 0.12, BAGS[1]); bag(f, 1.22, 0.152, 0.12, 0.1, 0.19, 0.11, 0.11, BAGS[2]); bag(f, 1.19, 0.264, 0.12, 0.4, 0.14, 0.08, 0.09, BAGS[3]); bag(f, 1.36, 0, 0.3, -0.5, 0.17, 0.1, 0.1, BAGS[5]);
  // la grue à vapeur : le bras le long du quai, un filet plein de malles
  { const x = 1.12, z = 1.12, y = QY; for (const s of [-1, 1]) { f.shell('b', 1.2, 0.012, 0.018, 0.8, y, z + s * 0.12, 0x5a5a60); for (const t of [-1, 1]) f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 7).rotateX(PI / 2), x + t * 0.1, y + 0.04, z + s * 0.12, INK); }
    f.shell('b', 0.32, 0.03, 0.26, x, y + 0.05, z, IRON); f.shell('b', 0.17, 0.17, 0.2, x - 0.02, y + 0.08, z, c.accent); f.shell('b', 0.21, 0.014, 0.24, x - 0.02, y + 0.25, z, dk(c.accent, 0.7)); f.plate(0.1, 0.07, 0.004, x - 0.02, y + 0.14, z + 0.101, 0xffe2a0, true);
    f.cup(0.06, 0.06, 0.2, 9, x + 0.13, y + 0.08, z, 0x3a3a42); f.wall(0.02, 0.024, 0.16, 6, x + 0.13, y + 0.28, z, 0x3a3a42); K.smoke(x + 0.13, y + 0.5, z, 2);
    const tip: V3 = [x - 0.62, y + 0.66, z]; for (const s of [-1, 1]) f.tube([x - 0.09, y + 0.1, z + s * 0.08], tip, 0.012, IRON, false, 4); for (let i = 1; i < 4; i++) f.shell('', 0.012, 0.012, 0.16 * (1 - i / 4.4), x - 0.09 - 0.53 * (i / 4), y + 0.1 + 0.56 * (i / 4), z, IRON); f.tube([x - 0.02, y + 0.26, z], tip, 0.005, INK, false, 3);
    const piv = f.w(...tip), q = f.on(K.swing ? K.swing(piv, [1, 0, 0.4], 0.09, 0.45) : p, K.swing ? piv : [0, 0, 0]), nx = tip[0], ny = y + 0.2; q.tube(tip, [nx, ny + 0.24, z], 0.005, INK, false, 3); for (const [dx, dy, dz, w, h, d, k] of [[-0.05, 0, 0, 0.13, 0.09, 0.1, 0], [0.06, 0.01, 0.02, 0.1, 0.08, 0.12, 4], [0, 0.09, 0, 0.12, 0.07, 0.09, 2]]) bag(q, nx + dx, ny + dy, z + dz, k * 0.3, w, h, d, BAGS[k]); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3; q.tube([nx, ny + 0.24, z], [nx + Math.cos(a) * 0.13, ny + 0.03, z + Math.sin(a) * 0.11], 0.004, ROPE, false, 3); } }
  // l'embarquement : nos deux pavillons, l'escalier du bord, le marin au sifflet, la grand-mère et son perroquet
  twoFlags(p, K, people, -0.75, 1.0, 1.05, 0.56, c.metal, 1.6, QY); { const g = f.sub(-0.75, 1.12); for (let i = 0; i < 5; i++) g.shell('b', 0.24, 0.03, 0.055, 0, QY + 0.03 + i * 0.042, -0.02 + i * 0.05, 0x9a7350); for (const s of [-1, 1]) { g.tube([s * 0.12, QY, -0.03], [s * 0.12, QY + 0.2, 0.21], 0.01, 0x7a5a40, false, 4); g.tube([s * 0.12, QY + 0.13, -0.03], [s * 0.12, QY + 0.33, 0.21], 0.007, GOLD, false, 3); g.box(0.012, 0.32, 0.012, s * 0.12, QY, 0.21, 0x7a5a40); } }
  islander(K, f, 3, people, 0, -1.08, 1.16, 0.6, { y: QY, R: [0.012, QY + 0.16, 0.04], L: [-0.075, QY + 0.2, 0.01] }); { const g = islander(K, f, 3, 'us', 2, -0.33, 1.14, -1.3, { y: QY, hair: 0xe8e4dc, skirt: 0x5a4a6a, L: [-0.06, QY + 0.11, 0.05] }); g.wall(0.032, 0.036, 0.07, 7, -0.07, QY + 0.02, 0.06, GOLD); g.cone(0.034, 0.03, 7, -0.07, QY + 0.09, 0.06, dk(GOLD, 0.8)); g.ball(0.02, -0.07, QY + 0.06, 0.06, 0x4ab84a, false, 0.8, 1.3, 0.8); }
  bag(f, -0.44, QY, 1.28, 0.3, 0.16, 0.1, 0.09, BAGS[4]); for (let i = 0; i < 4; i++) bag(f, 0.02 + (i % 2) * 0.17, QY + Math.floor(i / 2) * 0.11, 1.2, i * 0.2 - 0.2, 0.15, 0.105, 0.1, pick(BAGS, i + v)); islander(K, f, 3, people, 2, 0.12, 1.02, PI, { y: QY, work: { s: 1, amp: 0.5, freq: 0.7 }, R: [0.03, QY + 0.16, 0.05] });
  for (const x of [-1.38, 0.62]) lamp(p, people, 3, x, 0.78, 0.36); tree(p, people, 1.38, -0.42, 0.5, 1); tree(p, people, -1.36, -0.2, 0.55, 2);
}

// ---------- Époque moderne : l'escalade des cadeaux ----------

/** Un cadeau de côté `s` : papier à motifs, ruban en croix, gros nœud ; `m` : pois, rayures ou losanges */
function gift(p: Parts, f: Lean, s: number, x: number, y: number, z: number, ry: number, paper: number, rib: number, m: number, lit = false) {
  const g = f.sub(x, z, ry), h = s * 0.86, w = s * 0.15, e = 0.004 + s * 0.012;
  g.shell(y > 0.01 ? '' : 'b', s, h, s, 0, y, 0, paper); g.shell('', s + e * 2, h * 0.16, s + e * 2, 0, y + h * 0.86, 0, paper);
  g.shell('b', w, h + e * 2, s + e * 4, 0, y, 0, rib); g.shell('b', s + e * 4, h + e * 2, w, 0, y, 0, rib);
  if (s > 0.09) for (const [a, ox, oz] of [[0, 0, s / 2], [PI / 2, s / 2, 0], [PI, 0, -s / 2], [-PI / 2, -s / 2, 0]] as const) { const F = new Face(p, g.ry + a, g.X(ox, oz), g.Z(ox, oz), g.base + y * g.k);
    for (const u of [-1, 1]) if (m === 1) for (const t of [0.2, 0.36]) F.plane(s * 0.05, h * 0.8, u * s * (t + 0.02), h * 0.42, 0.003, rib); else for (let j = 0; j < 3; j++) for (const t of s > 0.3 ? [0.2, 0.38] : [0.29]) { const cy = h * (0.18 + j * 0.26 + (t > 0.3 ? 0.1 : 0)); if (cy < h * 0.8) F.add(m === 2 ? new THREE.CircleGeometry(s * 0.045, 4) : new THREE.CircleGeometry(s * 0.042, 7), u * s * t, cy, 0.003, rib); } }
  // le nœud : deux boucles, deux pans, le cœur
  const t = y + h + e * 2; for (const a of [-1, 1]) { g.add(new THREE.TorusGeometry(s * 0.14, s * 0.045, 4, 9).scale(1.25, 0.9, 1.5).rotateZ(a * 0.35), a * s * 0.18, t + s * 0.12, 0, rib, lit); g.shell('', w * 0.8, 0.006, s * 0.3, a * s * 0.13, t + 0.003, s * 0.17, dk(rib, 0.88), false, 0, a * 0.5); } g.ball(s * 0.085, 0, t + s * 0.05, 0, dk(rib, 0.92));
}
function age4(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 4), or = people === 'orient', AL = pal(people, 3).flag, N = still(K), rib = (us: boolean) => (us ? pick([0xf6f2e8, 0xf2c84b, 0xf6f2e8], v) : pick([0xf2c84b, 0xf6f2e8, 0xf2c84b], v));
  quay(f, 4, 0xc8c6c0); tiles(p, -1.42, -0.66, 1.42, 0.84, 0.3, c.ground, c.ground2);
  // la gare maritime, basse, au style de l'allié, son enseigne et la cheminée peinte de la ligne
  const gx = 0.42, gz = -1.05, top = allyWing(p, people, 4, gx, gz, 1.7, 0.62, { floors: 1, fh: 0.34, door: 0, win: 7, side: 2, back: true }); f.plate(0.62, 0.075, 0.014, gx, 0.3, gz + 0.33, 0x24303c); for (let i = 0; i < 6; i++) f.plate(0.05, 0.03, 0.004, gx - 0.2 + i * 0.08, 0.322, gz + 0.34, 0xffe2a0, true);
  { const x = gx + 0.6, y = top - 0.02; f.wall(0.075, 0.08, 0.3, 10, x, y, gz, 0xc0392e); f.wall(0.081, 0.081, 0.07, 10, x, y + 0.15, gz, WHITE); f.cup(0.084, 0.08, 0.09, 10, x, y + 0.3, gz, INK); }
  if (or) f.shell('b', 0.8, 0.05, 0.3, gx - 0.3, top + 0.0, gz, c.trim);
  // la file des cadeaux, du plus petit au plus gros, une fois eux, une fois nous
  const S = [0.1, 0.15, 0.22, 0.31, 0.42], at: [number, number][] = [[0.92, 0.6], [0.72, 0.46], [0.46, 0.29], [0.12, 0.09], [-0.33, -0.17]];
  S.forEach((s, i) => gift(p, f, s, at[i][0], 0, at[i][1], 0.16, i % 2 ? AL : TEAM_A, rib(i % 2 === 0), (i + v) % 3));
  // tout au bout, là où ça a commencé : une boîte d'allumettes sur une petite table, et deux notables très gênés
  { const x = 1.22, z = 0.66; f.cup(0.07, 0.07, 0.008, 10, x, 0.1, z, WHITE); f.cyl(0.008, 0.012, 0.1, 5, x, 0, z, IRON); gift(p, f, 0.045, x, 0.108, z, 0.3, AL, 0xf2c84b, 0); islander(K, f, 4, 'us', 1, x + 0.02, z - 0.16, 0, { hat: 'top', hatColor: INK, L: [-0.075, 0.16, 0.05], R: [0.075, 0.16, 0.05] }); islander(K, f, 4, people, 0, x + 0.16, z + 0.06, -1.9, { L: [-0.075, 0.16, 0.05], R: [0.075, 0.16, 0.05] }); }
  // le portique et le cadeau suivant, plus gros que la gare
  { const x = -0.95, w = 0.42, y = QY, hh = 1.56, col = or ? 0x2f9e9a : isSepti() ? 0xe0a42c : 0xc0392e, zl = [0.98, 1.38]; for (const s of [-1, 1]) { for (const z of zl) { f.shell('tb', 0.05, hh, 0.05, x + s * w, y, z, col); f.shell('b', 0.09, 0.05, 0.12, x + s * w, y, z, INK); } f.shell('', 0.04, 0.04, 0.42, x + s * w, y + 0.7, 1.18, col); f.tube([x + s * w, y + 0.72, 0.98], [x + s * w, y + 1.5, 1.38], 0.014, col, false, 4); f.shell('', 0.045, 0.06, 1.95, x + s * 0.09, y + hh, 0.44, col); f.tube([x + s * 0.09, y + hh + 0.05, -0.5], [x, y + hh + 0.34, 1.1], 0.01, col, false, 4); }
    for (const z of zl) f.shell('', w * 2 + 0.05, 0.06, 0.05, x, y + hh - 0.06, z, col); f.tube([x, y + hh + 0.34, 1.1], [x, y + hh, 1.38], 0.014, col, false, 4); f.ball(0.02, x, y + hh + 0.36, 1.1, 0xff5a4a, true); for (let i = 0; i < 6; i++) f.shell('', 0.2, 0.02, 0.02, x, y + hh + 0.02, -0.4 + i * 0.27, col);
    const z = 0.02; f.shell('', 0.26, 0.07, 0.2, x, y + hh - 0.07, z, INK); f.shell('', 0.13, 0.13, 0.13, x + w * 0.2, y + hh - 0.17, 0.62, WHITE); f.plate(0.11, 0.07, 0.004, x + w * 0.2, y + hh - 0.13, 0.687, 0x9fd8e6, true);
    const piv = f.w(x, y + hh - 0.05, z), q = K.swing ? K.swing(piv, [1, 0, 0.5], 0.035, 0.32) : p, h = f.on(q, K.swing ? piv : [0, 0, 0]), s = 0.68, by = 0.62; for (const a of [-1, 1]) for (const b of [-1, 1]) h.tube([x + a * 0.08, y + hh - 0.05, z + b * 0.05], [x + a * s * 0.46, by + s * 0.88, z + b * s * 0.46], 0.006, INK, false, 3); gift(q, h, s, x, by, z, 0, AL, rib(false), v % 3, true); }
  // dessous : « non, vraiment, il ne fallait pas » ; le géomètre qui cherche où le poser
  islander(K, f, 4, 'us', 1, -0.84, 0.36, 0.5, { hat: 'top', hatColor: INK, L: [-0.05, 0.25, 0.03], work: { s: 1, amp: 0.5, freq: 1.3 }, R: [0.05, 0.25, 0.03] }); islander(K, f, 4, 'us', 2, -1.1, 0.42, 0.2, { L: [-0.05, 0.25, 0.03], work: { s: 1, amp: 0.5, freq: 1.1, phase: 1 }, R: [0.05, 0.25, 0.03] });
  islander(K, f, 4, people, 1, -0.7, 0.62, 2.9, { L: [-0.07, 0.15, 0.05], R: [0.07, 0.15, 0.05] }); f.shell('bd', 0.76, 0.004, 0.012, -0.95, 0.004, -0.34, 0xf2c84b); f.shell('bd', 0.012, 0.004, 0.72, -1.32, 0.004, 0.02, 0xf2c84b); islander(K, f, 4, people, 2, -1.32, -0.4, 0.8, { L: [-0.02, 0.09, 0.06], R: [0.03, 0.09, 0.06] });
  // l'atelier d'emballage : les rouleaux de papier géants, le ruban, les ciseaux, et le docker emballé avec
  { const x = 1.16, z = -0.36; for (const s of [-1, 1]) f.shell('b', 0.03, 0.34, 0.16, x + s * 0.26, 0, z, IRON); for (const [i, y, dz] of [[0, 0.09, 0.04], [1, 0.27, -0.02], [2, 0.09, -0.12]]) { f.add(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 9).rotateZ(PI / 2), x, y, z + dz, [TEAM_A, AL, 0xf2c84b][i]); f.add(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 5).rotateZ(PI / 2), x, y, z + dz, 0xc8b090); } quad(p, f.w(x - 0.2, 0.09, z + 0.115), f.w(x - 0.2, 0.006, z + 0.4), f.w(x + 0.2, 0.006, z + 0.4), f.w(x + 0.2, 0.09, z + 0.115), TEAM_A, false, true);
    islander(K, f, 4, people, 1, x - 0.06, z + 0.5, PI, { L: [-0.03, 0.06, 0.07], work: { s: 1, amp: 0.35, freq: 1.4, tool: (h, a) => { for (const s of [-1, 1]) { h.box(0.008, 0.09, 0.006, a[0], a[1] - 0.06, a[2] + 0.03, 0xc8ccd2, false, s * 0.25); } } }, R: [0.03, 0.08, 0.07] }); }
  { const x = 0.68, z = -0.2, g = f.sub(x, z, 0.4); g.wall(0.045, 0.055, 0.14, 8, 0, 0.0, 0, AL); g.wall(0.049, 0.05, 0.022, 8, 0, 0.05, 0, 0xf2c84b); g.wall(0.047, 0.048, 0.022, 8, 0, 0.1, 0, 0xf2c84b); g.shell('tb', 0.034, 0.036, 0.034, 0, 0.142, 0, 0xe8b894); g.shell('b', 0.036, 0.012, 0.036, 0, 0.176, 0, 0x8a5a30); for (const s of [-1, 1]) g.ball(0.024, s * 0.028, 0.205, 0, 0xf2c84b, false, 1.2, 0.8, 0.6); islander(K, f, 4, 'us', 2, x - 0.16, z + 0.06, 1.7, { R: [0.03, 0.17, 0.03], L: [-0.045, 0.12, 0.04] }); }
  // le chariot élévateur qui en apporte encore un, les conteneurs, dont un enrubanné
  { const g = f.sub(0.35, 1.17, -PI / 2), y = QY; g.shell('b', 0.15, 0.09, 0.2, 0, y + 0.03, 0, 0xf2c84b); g.shell('b', 0.13, 0.008, 0.13, 0, y + 0.27, -0.02, INK); for (const s of [-1, 1]) for (const z of [-0.075, 0.04]) g.box(0.008, 0.16, 0.008, s * 0.058, y + 0.11, z, INK); for (const s of [-1, 1]) for (const z of [-0.06, 0.07]) g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 7).rotateZ(PI / 2), s * 0.075, y + 0.03, z, INK); for (const s of [-1, 1]) g.box(0.01, 0.3, 0.01, s * 0.045, y, 0.12, IRON); g.shell('', 0.1, 0.01, 0.13, 0, y + 0.06, 0.19, IRON); gift(p, g, 0.17, 0, y + 0.07, 0.22, 0, TEAM_A, 0xf6f2e8, (v + 1) % 3); islander(N, g, 4, 'us', 2, 0, -0.02, 0, { sit: true, y: y + 0.12, L: [-0.02, y + 0.19, 0.05], R: [0.02, y + 0.19, 0.05] }); }
  for (const [x, y, col] of [[1.02, 0, 0x2f6f9e], [1.02, 0.15, 0x3f8a5a]] as const) { f.shell('b', 0.4, 0.148, 0.17, x, QY + y, 1.18, col); for (let k = 0; k < 6; k++) f.shell('b', 0.012, 0.144, 0.176, x - 0.16 + k * 0.064, QY + y + 0.002, 1.18, dk(col, 0.82)); } { const x = 1.02, y = QY + 0.15; f.shell('b', 0.05, 0.156, 0.186, x, y, 1.18, 0xf6f2e8); for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.035, 0.012, 4, 8).scale(1.3, 0.9, 1.4).rotateZ(s * 0.35), x + s * 0.045, y + 0.185, 1.18, 0xf6f2e8); }
  // la petite qui secoue le sien contre son oreille, le chat dans une boîte vide, nos deux pavillons
  { const g = small(K, f, 4, people, 1, 0.86, 0.92, 0.3, { y: QY, L: [-0.05, 0.27, 0.0], R: [0.05, 0.27, 0.0] }); gift(p, g, 0.08, 0.05, 0.27, 0.01, 0.2, TEAM_A, 0xf2c84b, 1); }
  { const x = -0.12, z = 0.6; f.shell('tb', 0.14, 0.09, 0.12, x, 0, z, 0xc8a070); f.add(new THREE.PlaneGeometry(0.13, 0.11).rotateX(-PI / 2), x, 0.05, z, 0x7a5a40); f.shell('b', 0.05, 0.04, 0.045, x, 0.08, z, 0xe89a4a); for (const s of [-1, 1]) f.cone(0.01, 0.02, 3, x + s * 0.016, 0.118, z, 0xe89a4a); }
  twoFlags(p, K, people, -0.1, 1.0, 0.95, 0.5, c.metal, 1.5, QY); islander(K, f, 4, people, 0, -0.1, 1.2, 0.2, { y: QY, hat: 'cap', hatColor: WHITE, R: [0.012, QY + 0.16, 0.04] });
  for (const [x, z] of [[-1.4, 0.8], [1.4, 0.26], [0.02, 0.78]]) lamp(p, people, 4, x, z, 0.42); tree(p, people, -1.3, -1.2, 0.6, 1); tree(p, people, -0.75, -1.25, 0.5, 4);
}

// ---------- Âge futuriste : le bateau en papier ----------

const LINE = 0x7ac8ff;
/** Un pan de papier : le triangle a b c, `n` lignes de quadrillage parallèles à ab, un peu décollées vers `out` */
function leafOf(p: Parts, a: V3, b: V3, c: V3, col: number, n: number, out: V3, line: number) {
  quad(p, a, b, c, c, col, false, true);
  const L = (u: V3, w: V3, t: number): V3 => [u[0] + (w[0] - u[0]) * t + out[0], u[1] + (w[1] - u[1]) * t + out[1], u[2] + (w[2] - u[2]) * t + out[2]], th = 0.0034;
  for (let k = 1; k <= n; k++) { const t = k / (n + 1), q = L(a, c, t), r = L(b, c, t); quad(p, [q[0], q[1] - th, q[2]], [r[0], r[1] - th, r[2]], [r[0], r[1] + th, r[2]], [q[0], q[1] + th, q[2]], k === 1 ? 0xff7a8a : line, 'neon', true); }
}
/** Le bateau plié : coque à trois pans de chaque côté, relevée aux deux bouts, et la pointe du milieu ; `n` lignes par pan */
function paperBoat(f: Lean, x: number, y: number, z: number, ry: number, s: number, col: number, n: number, band?: number) {
  const g = f.sub(x, z, ry, s), w = (u: number, h: number, d: number) => g.w(u, h + y / s, d), P1 = w(-1, 0.56, 0), P2 = w(1, 0.56, 0), top = w(0, 1.12, 0), S = g.k;
  for (const e of [1, -1]) { const A = w(-0.52, 0, e * 0.13), B = w(0.52, 0, e * 0.13), M = w(0, 0.42, e * 0.36), o: V3 = [Math.sin(g.ry) * e * 0.006 * S, -0.002, Math.cos(g.ry) * e * 0.006 * S];
    leafOf(g.p, P1, A, M, dk(col, 0.95), n, o, LINE); leafOf(g.p, A, B, M, col, n, o, LINE); leafOf(g.p, B, P2, M, dk(col, 0.9), n, o, LINE);
    leafOf(g.p, w(-0.44, 0.34, 0), w(0, 0.3, e * 0.24), top, dk(col, 0.98), n + 1, o, LINE); leafOf(g.p, w(0, 0.3, e * 0.24), w(0.44, 0.34, 0), top, dk(col, 0.9), n + 1, o, LINE);
    if (band !== undefined) for (const s1 of [-1, 1]) quad(g.p, [M[0] + o[0] * 1.6, M[1] + o[1], M[2] + o[2] * 1.6], w(s1 * 1, 0.56, e * 0.008), w(s1 * 0.93, 0.5, e * 0.03), w(0, 0.34, e * 0.33), band, false, true);
  }
}
/** La cocotte : le pliage raté, tout fier */
function cocotte(f: Lean, x: number, y: number, z: number, ry: number, s: number, c: number) {
  const g = f.sub(x, z, ry, s), w = (u: number, h: number, d = 0) => g.w(u, h + y / s, d);
  for (const e of [-1, 1]) { quad(f.p, w(-0.5, 0, e * 0.16), w(0.3, 0, e * 0.16), w(0, 0.5), w(0, 0.5), dk(c, e > 0 ? 1 : 0.88), false, true); quad(f.p, w(0, 0.5), w(0.3, 0, e * 0.16), w(0.5, 0.72), w(0.5, 0.72), dk(c, 0.94), false, true); quad(f.p, w(0.5, 0.72), w(0.44, 0.5, e * 0.04), w(0.78, 0.5), w(0.78, 0.5), dk(c, 0.9), false, true); quad(f.p, w(0, 0.5), w(-0.5, 0, e * 0.16), w(-0.62, 0.66), w(-0.62, 0.66), dk(c, 0.92), false, true); }
  g.box(0.03, 0.03, 0.09, 0.53, y / s + 0.58, 0, INK);
}
/** Bonhomme découpé dans le papier, bras ouverts (la guirlande) */
function doll(f: Lean, x: number, y: number, z: number, s: number, c: number) {
  const g = f.sub(x, z, 0, s), Y = y / s, T2 = (u: number, h: number) => g.w(u, h + Y, 0);
  g.add(new THREE.CircleGeometry(0.16, 7), 0, 0.86 + Y, 0.001, c); g.add(new THREE.CircleGeometry(0.16, 7).rotateY(PI), 0, 0.86 + Y, -0.001, c);
  quad(f.p, T2(-0.1, 0.72), T2(-0.26, 0.24), T2(0.26, 0.24), T2(0.1, 0.72), c, false, true); quad(f.p, T2(-0.5, 0.52), T2(-0.5, 0.42), T2(0.5, 0.42), T2(0.5, 0.52), c, false, true); for (const s1 of [-1, 1]) quad(f.p, T2(s1 * 0.03, 0.26), T2(s1 * 0.08, 0), T2(s1 * 0.2, 0), T2(s1 * 0.2, 0.26), c, false, true);
}
function age5(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 5), or = people === 'orient', AL = pal(people, 3).flag, paper = pick([0xfbfaf4, 0xf8f4e4, 0xf2f8fb], v), N = still(K), wood = 0xe8c06a;
  // le quai, ses bittes en trombone
  quay(f, 5, 0xe8eaea, (x, z) => { for (const [r, h, d] of [[0.03, 0.09, 0.0], [0.02, 0.06, 0.012]]) { f.add(new THREE.TorusGeometry(r, 0.006, 3, 7, PI), x, QY + h, z + d, 0x9aa8b8); for (const s of [-1, 1]) f.box(0.012, h, 0.012, x + s * r, QY, z + d, 0x9aa8b8); } }); tiles(p, -1.42, -0.24, 1.42, 0.84, 0.3, c.ground, c.ground2);
  // la gare : le grand bateau plié, un liseré au motif de l'allié, ses hublots, ses deux entrées (la leur, la nôtre)
  const bx = -0.02, bz = -0.84, S = 1.3; paperBoat(f, bx, 0, bz, 0, S, paper, 5, c.accent);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const e of [1, -1]) { const u = s * (0.3 + i * 0.13), h = 0.3 + i * 0.045, d = e * (0.27 - i * 0.045 + 0.012); f.add(new THREE.CircleGeometry(0.036, 9).rotateY(e > 0 ? 0 : PI).rotateX(e * 0.5), bx + u * S, h * S, bz + d * S, 0xffe2a0, 'neon'); }
  // les plis de la pointe et le bord, soulignés de lumière : la nuit, on ne voit plus que le bateau
  { const w = (u: number, h: number, d: number): V3 => [bx + u * S, h * S, bz + d * S]; for (const [u, d] of [[-0.44, 0], [0.44, 0], [0, 0.24], [0, -0.24]]) f.tube(w(u, d ? 0.3 : 0.34, d), w(0, 1.125, 0), 0.007, 0xdaf2ff, 'neon', 3); for (const e of [-1, 1]) for (const s of [-1, 1]) f.tube(w(s * 1.0, 0.565, 0), w(0, 0.425, e * 0.36), 0.008, 0xdaf2ff, 'neon', 3); }
  { const F = [new Face(p, 0, bx, bz + 0.37 * S), new Face(p, PI, bx, bz - 0.37 * S)]; for (const G of F) for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.19, y = (0.47 + Math.abs(i - 4) * 0.017) * S; if (Math.abs(i - 4) > 3) continue; G.add(or ? new THREE.CircleGeometry(0.034, 4) : isSepti() ? new THREE.CircleGeometry(0.036, 3) : new THREE.RingGeometry(0.018, 0.034, 6, 1, 0, PI), u, y - 0.07, -Math.abs(i - 4) * 0.068 - 0.02, i % 2 ? c.accent2 : c.accent, false, isSepti() ? PI / 2 : 0); } }
  allyWing(p, people, 5, bx - 0.32, bz + 0.34, 0.5, 0.26, { floors: 1, fh: 0.27, door: 0, win: 1, side: 1 }); ourWing(p, K, 5, bx + 0.36, bz + 0.34, 0.46, 0.26, { floors: 1, fh: 0.27, door: 0, win: 2, side: 1 });
  // l'atelier : la feuille que l'on plie à deux, un des leurs et un des nôtres ; le pan qui se soulève
  { const x = 0.4, z = 0.36, a = 0.38, y = 0.012, P = (u: number, d: number, h = y) => f.w(x + u, h, z + d); quad(p, P(-a, a), P(a, -a), P(-a, -a), P(-a, -a), paper, false, true); for (let i = -4; i <= 2; i++) { const u = (i / 4) * a * 0.98, e = i === -4 ? 0xff7a8a : LINE; quad(p, P(u - 0.0035, -a, y + 0.003), P(u - 0.0035, -u, y + 0.003), P(u + 0.0035, -u, y + 0.003), P(u + 0.0035, -a, y + 0.003), e, 'neon', true); quad(p, P(-a, u + 0.0035, y + 0.003), P(-u, u + 0.0035, y + 0.003), P(-u, u - 0.0035, y + 0.003), P(-a, u - 0.0035, y + 0.003), LINE, 'neon', true); }
    const piv = f.w(x, y, z), q = K.swing ? K.swing(piv, [Math.SQRT1_2, 0, -Math.SQRT1_2], 0.12, 0.3) : p, o: V3 = K.swing ? piv : [0, 0, 0], R = (u: number, d: number, h: number): V3 => { const w = f.w(x + u, h, z + d); return [w[0] - o[0], w[1] - o[1], w[2] - o[2]]; }, tip: [number, number, number] = [a * 0.42, a * 0.42, 0.24]; quad(q, R(-a, a, y), R(a, -a, y), R(...tip), R(-a, a, y), dk(paper, 0.95), false, true);
    for (let k = 1; k < 4; k++) { const t = k / 4, A = R(-a + (tip[0] + a) * t + 0.004, a + (tip[1] - a) * t + 0.004, y + (tip[2] - y) * t), B = R(a + (tip[0] - a) * t + 0.004, -a + (tip[1] + a) * t + 0.004, y + (tip[2] - y) * t); quad(q, A, B, [B[0], B[1] + 0.007, B[2]], [A[0], A[1] + 0.007, A[2]], LINE, 'neon', true); }
    islander(K, f, 5, 'us', 0, x + a * 0.78, z + a * 0.28, -2.2, { L: [-0.02, 0.19, 0.06], R: [0.03, 0.19, 0.06] }); islander(K, f, 5, people, 1, x + a * 0.2, z + a * 0.82, -2.6, { L: [-0.03, 0.19, 0.06], R: [0.02, 0.19, 0.06] }); }
  // la notice : la feuille, le triangle, le chapeau, le bateau, tout en lumière
  { const x = 1.14, z = -0.12, g = f.sub(x, z, -0.25); for (const s of [-1, 1]) g.box(0.018, 0.5, 0.018, s * 0.22, 0, 0, c.metal); g.shell('b', 0.52, 0.42, 0.02, 0, 0.3, 0, 0x24303c); const bar = (ax: number, ay: number, bx2: number, by: number, col: number) => g.tube([ax, ay, 0.014], [bx2, by, 0.014], 0.005, col, 'neon', 3), poly = (cx: number, cy: number, pts: number[][], col: number) => pts.forEach((q, i) => { const r = pts[(i + 1) % pts.length]; bar(cx + q[0], cy + q[1], cx + r[0], cy + r[1], col); });
    poly(-0.13, 0.6, [[-0.055, -0.05], [0.055, -0.05], [0.055, 0.05], [-0.055, 0.05]], 0xffffff); poly(0.12, 0.59, [[-0.08, -0.035], [0.08, -0.035], [0, 0.055]], 0xffffff); poly(-0.13, 0.41, [[-0.09, -0.04], [0.09, -0.04], [0.09, -0.02], [0, 0.07], [-0.09, -0.02]], 0xffd24a); poly(0.12, 0.41, [[-0.05, -0.05], [0.05, -0.05], [0.1, 0.01], [0.03, 0], [0, 0.07], [-0.03, 0], [-0.1, 0.01]], 0x7affb0); bar(-0.03, 0.6, 0.02, 0.6, LINE); bar(-0.02, 0.41, 0.0, 0.41, LINE); }
  // celui qui s'est arrêté à l'étape du chapeau (et n'y voit plus rien), celui qui a fait une cocotte
  { const g = islander(K, f, 5, 'us', 1, 1.12, 0.36, -0.3, { L: [-0.09, 0.14, 0.05], R: [0.09, 0.14, 0.05] }), y0 = 0.142, W2 = 0.15, hh = 0.17, d = 0.055; for (const e of [1, -1]) { quad(p, g.w(-W2, y0, 0), g.w(0, y0, e * d), g.w(0, y0 + hh, 0), g.w(0, y0 + hh, 0), dk(paper, e > 0 ? 1 : 0.9), false, true); quad(p, g.w(0, y0, e * d), g.w(W2, y0, 0), g.w(0, y0 + hh, 0), g.w(0, y0 + hh, 0), dk(paper, 0.94), false, true); quad(p, g.w(-W2 * 1.02, y0 - 0.004, 0), g.w(0, y0 - 0.004, e * (d + 0.005)), g.w(0, y0 + 0.032, e * (d + 0.003)), g.w(-W2, y0 + 0.032, 0), LINE, 'neon', true); quad(p, g.w(0, y0 - 0.004, e * (d + 0.005)), g.w(W2 * 1.02, y0 - 0.004, 0), g.w(W2, y0 + 0.032, 0), g.w(0, y0 + 0.032, e * (d + 0.003)), LINE, 'neon', true); } }
  cocotte(f, 1.12, QY, 1.14, 0.55, 0.36, pick([0xffd8a0, 0xffc8d0, 0xd8f0c0], v)); islander(K, f, 5, people, 0, 0.84, 1.24, 0.6, { y: QY, L: [-0.05, QY + 0.13, 0.03], work: { s: 1, amp: 0.3, freq: 0.7 }, R: [0.09, QY + 0.17, 0.05] }); islander(K, f, 5, 'us', 2, 1.4, 1.02, -1.2, { y: QY, L: [-0.03, QY + 0.12, 0.05], R: [0.016, QY + 0.175, 0.03] });
  // la rame de papier et le crayon grand comme un mât de charge
  for (let i = 0; i < 4; i++) f.shell('b', 0.34, 0.022, 0.26, -0.42, i * 0.023, 0.34, i % 2 ? dk(paper, 0.88) : paper, false, 0, 0.15 + (i % 2) * 0.06); f.tube([-0.62, 0.125, 0.46], [-0.24, 0.125, 0.22], 0.028, 0xf2b83a, false, 6); f.tube([-0.66, 0.125, 0.485], [-0.62, 0.125, 0.46], 0.028, 0xe87a8a, false, 6); f.add(new THREE.ConeGeometry(0.03, 0.08, 6).rotateZ(-PI / 2), -0.206, 0.125, 0.198, 0xf0d8a8, false, 0, 0, 0.563); f.ball(0.011, -0.174, 0.125, 0.178, INK);
  // la feuille froissée et son auteur effondré, le ballon de papier que se lancent deux petits
  f.ball(0.1, -1.24, 0.08, 0.14, paper, false, 1.1, 0.9, 1); f.ball(0.06, -1.08, 0.05, 0.02, dk(paper, 0.94)); f.ball(0.05, -1.36, 0.04, 0.34, dk(paper, 0.96)); islander(K, f, 5, people, 2, -1.18, 0.4, 0.5, { sit: true, y: 0.03, L: [-0.02, 0.12, 0.03], R: [0.02, 0.12, 0.03] });
  // la règle graduée pour passerelle, de la gare au quai
  { const x = -0.92, z0 = -0.2, z1 = 1.3, L = z1 - z0; f.shell('b', 0.2, 0.016, L, x, QY + 0.012, (z0 + z1) / 2, wood); for (let i = 0; i < 24; i++) f.shell('bd', i % 5 ? 0.05 : 0.09, 0.002, 0.007, x + 0.1 - (i % 5 ? 0.025 : 0.045), QY + 0.0285, z0 + 0.04 + i * 0.062, INK); for (const z of [z0 + 0.1, 0.4]) f.box(0.16, QY + 0.012, 0.04, x, 0, z, c.trim); f.add(new THREE.BoxGeometry(0.2, 0.014, 0.2).rotateX(-0.45), x, 0.05, z0 - 0.08, wood); islander(K, f, 5, 'us', 0, x - 0.02, 0.42, 0.1, { y: QY + 0.028, step: 0.04 }); small(K, f, 5, people, 1, x + 0.03, 0.66, 0.0, { y: QY + 0.028, step: 0.045 }); }
  // les navettes finies, au bord du quai : l'une a déjà ses passagers, une rayée attend
  { const y = QY + 0.05; for (const [x, k] of [[0.5, 0], [-0.32, 1]] as const) { f.shell('b', 0.3, 0.02, 0.16, x, QY, 1.13, c.trim); f.shell('b', 0.31, 0.008, 0.17, x, QY + 0.02, 1.13, c.neon, 'neon'); paperBoat(f, x, y - 0.02, 1.13, 0.06, 0.33, k ? pick([0xffe08a, 0xffc0c8, 0xc8ecff], v) : paper, 2, k ? AL : TEAM_A); } islander(N, f, 5, 'us', 1, 0.32, 1.14, 0.3, { sit: true, y: y + 0.045, R: [0.05, y + 0.24, 0.02] }); islander(N, f, 5, people, 1, 0.67, 1.14, -0.3, { sit: true, y: y + 0.045, L: [-0.05, y + 0.24, 0.02] }); }
  // la guirlande de bonshommes, une fois eux, une fois nous, entre les deux mâts des pavillons
  twoFlags(p, K, people, -0.92, 1.0, 1.0, 0.6, c.metal, 1.5, QY); for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; doll(f, -1.22 + t * 0.6, QY + 0.44 - Math.sin(t * PI) * 0.05, 1.0, 0.1, i % 2 ? AL : TEAM_A); }
  // les avions en papier qui tournent autour de la pointe
  { const piv = f.w(bx, 1.36, bz), q = K.turn(piv, [0, 1, 0], 0.5), g = f.on(q, piv); for (let k = 0; k < 2; k++) { const a = k * PI, h = g.sub(bx + Math.cos(a) * 0.42, bz + Math.sin(a) * 0.42, -a), y = 1.36 + k * 0.1, w = (u: number, d: number, e: number) => h.w(u, y + e, d); quad(q, w(0, -0.13, 0), w(-0.07, 0.1, 0.012), w(0, 0.08, 0), w(0, 0.08, 0), k ? 0xffe08a : paper, false, true); quad(q, w(0, -0.13, 0), w(0, 0.08, 0), w(0.07, 0.1, 0.012), w(0.07, 0.1, 0.012), dk(k ? 0xffe08a : paper, 0.92), false, true); quad(q, w(0, -0.13, 0), w(0, 0.08, -0.03), w(0, 0.08, 0), w(0, 0.08, 0), dk(paper, 0.8), false, true); } }
  islander(K, f, 5, people, 1, 1.3, 0.1, 2.6, { L: [-0.04, 0.12, 0.05], R: [0.05, 0.24, 0.02] }); for (const [x, z] of [[-1.38, 0.72], [0.02, 0.8], [1.38, 0.72]]) lamp(p, people, 5, x, z, 0.4); tree(p, people, 1.36, -1.3, 0.5, 1); tree(p, people, -1.36, -1.3, 0.5, 2);
}

// ---------- De loin ----------

function far(p: Parts, age: number, people: People, v: number) {
  const f = new Lean(p), c = pal(people, age), AL = pal(people, 3).flag, st = age === 3 ? (people === 'orient' ? 0xd8c7a2 : isSepti() ? 0xd2c4a4 : 0xa8a49a) : age === 4 ? 0xc8c6c0 : 0xe8eaea;
  f.shell('b', 2.94, QY + 0.018, QZ1 - QZ0, 0, 0, (QZ0 + QZ1) / 2, st);
  // (les drapeaux, le filet de la grue et le gros cadeau se balancent : ils se dessinent aussi de loin, il ne manque que leurs mâts)
  const masts = (x: number, gap: number, h: number) => { for (const s of [-1, 1]) f.wall(0.01, 0.01, h, 4, x + (s * gap) / 2, QY, 1.0, c.metal); };
  if (age === 3) {
    const L = leather(people, v), { x: X, z: Z, w: W, d: D, h: HB } = T, zf = Z + D / 2, zb = Z - D / 2; f.shell('b', W, HB, D, X, 0, Z, L.skin); f.shell('bd', W - 0.1, 0.004, D - 0.1, X, HB, Z, L.lining); f.shell('b', W, T.lid, 0.12, X, HB, zb - 0.05, L.skin); f.shell('bd', W - 0.1, T.lid - 0.1, 0.01, X, HB + 0.05, zb + 0.012, L.lining); f.add(new THREE.CircleGeometry(0.17, 12), X, HB + 0.5, zb + 0.03, 0xfff4d8, true);
    for (const s of [-1, 1]) { f.plate(0.1, HB, 0.02, X + s * 0.56, 0, zf + 0.01, L.strap); for (const y of [0, HB - 0.1]) f.shell('b', 0.11, 0.105, 0.11, X + s * (W / 2 - 0.036), y, zf - 0.036, GOLD); } f.plate(0.36, 0.42, 0.02, X, 0, zf + 0.01, GOLD); f.add(new THREE.ShapeGeometry(keyhole(0.09, 0.34), 3), X, 0.004, zf + 0.024, 0xffd890, true); f.plate(0.12, 0.14, 0.01, X - 0.8, 0.33, zf + 0.006, c.glass, true); f.plate(0.12, 0.14, 0.01, X + 0.8, 0.33, zf + 0.006, c.glass, true);
    f.wall(0.1, 0.1, 0.74, 8, X + 0.72, 0.3, zb + 0.2, 0xc0392e); f.cup(0.112, 0.106, 0.13, 8, X + 0.72, 1.0, zb + 0.2, INK); f.shell('b', 0.62, 0.54, 0.62, 1.1, 0, -0.98, 0xc98a72); f.gable(0.68, 0.26, 0.7, 1.1, 0.54, -0.98, 0x8e9bb4);
    f.shell('b', 0.3, 0.2, 0.22, 1.12, QY + 0.05, 1.12, c.accent); f.tube([1.03, QY + 0.1, 1.12], [0.5, QY + 0.66, 1.12], 0.02, IRON, false, 4); f.shell('b', 0.42, 0.22, 0.26, 0.42, 0, 0.22, 0x8a4a2a);
    masts(-0.75, 0.56, 1.05);
  } else if (age === 4) {
    f.shell('b', 1.7, 0.4, 0.62, 0.42, 0, -1.05, c.wall); f.shell('b', 1.76, 0.05, 0.68, 0.42, 0.4, -1.05, c.trim); f.plate(1.5, 0.13, 0.01, 0.42, 0.12, -0.735, c.glass, true); f.wall(0.08, 0.08, 0.3, 8, 1.02, 0.45, -1.05, 0xc0392e);
    const G = (s: number, x: number, y: number, z: number, a: number, b: number) => { f.shell(y ? '' : 'b', s, s * 0.88, s, x, y, z, a); f.shell('b', s * 0.16, s * 0.9, s * 1.04, x, y, z, b); f.shell('b', s * 1.04, s * 0.9, s * 0.16, x, y, z, b); for (const e of [-1, 1]) f.ball(s * 0.17, x + e * s * 0.17, y + s * 1.0, z, b, false, 1.2, 0.8, 0.7); };
    [[0.15, 0.72, 0.46], [0.22, 0.46, 0.29], [0.31, 0.12, 0.09], [0.42, -0.33, -0.17]].forEach(([s, x, z], i) => G(s, x, 0, z, i % 2 ? TEAM_A : AL, i % 2 ? 0xf6f2e8 : 0xf2c84b)); masts(-0.1, 0.5, 0.95);
    const col = people === 'orient' ? 0x2f9e9a : isSepti() ? 0xe0a42c : 0xc0392e, x = -0.95; for (const s of [-1, 1]) { for (const z of [0.98, 1.38]) f.shell('tb', 0.055, 1.56, 0.055, x + s * 0.42, QY, z, col); f.shell('', 0.05, 0.06, 1.95, x + s * 0.09, QY + 1.56, 0.44, col); } f.shell('', 0.9, 0.06, 0.05, x, QY + 1.5, 1.38, col); f.shell('b', 0.4, 0.3, 0.17, 1.02, QY, 1.18, 0x2f6f9e);
    f.tube([x, QY + 1.5, 0.02], [x, 1.2, 0.02], 0.012, INK, false, 3);
  } else {
    const paper = pick([0xfbfaf4, 0xf8f4e4, 0xf2f8fb], v); paperBoat(f, -0.02, 0, -0.84, 0, 1.3, paper, 2, c.accent); f.shell('b', 0.5, 0.32, 0.26, -0.34, 0, -0.5, c.wall); f.shell('b', 0.46, 0.32, 0.26, 0.34, 0, -0.5, 0xf4f4f0); for (const [u, d] of [[-0.44, 0], [0.44, 0], [0, 0.24], [0, -0.24]]) f.tube([-0.02 + u * 1.3, 0.4, -0.84 + d * 1.3], [-0.02, 1.462, -0.84], 0.009, 0xdaf2ff, 'neon', 3); f.plate(0.36, 0.13, 0.01, -0.34, 0.08, -0.366, c.glass, true); f.plate(0.36, 0.13, 0.01, 0.34, 0.08, -0.366, 0x9fd8e6, true);
    for (const [x, k] of [[0.5, 0], [-0.32, 1]] as const) paperBoat(f, x, QY + 0.03, 1.13, 0.06, 0.33, k ? 0xffe08a : paper, 0, k ? AL : TEAM_A); f.shell('b', 0.2, 0.03, 1.5, -0.92, QY, 0.55, 0xe8c06a); masts(-0.92, 0.6, 1.0); quad(p, f.w(0.02, 0.012, 0.74), f.w(0.78, 0.012, -0.02), f.w(0.02, 0.012, -0.02), f.w(0.02, 0.012, -0.02), paper); f.shell('b', 0.34, 0.09, 0.26, -0.42, 0, 0.34, dk(paper, 0.94), false, 0, 0.15); cocotte(f, 1.12, QY, 1.14, 0.55, 0.36, 0xffd8a0); f.shell('b', 0.52, 0.42, 0.03, 1.14, 0.3, -0.12, 0x24303c, false, 0, -0.25);
    f.shell('b', 2.94, 0.012, 0.04, 0, QY + 0.012, QZ1 - 0.03, LINE, 'neon' as Glow);
  }
}

export function merchantPortModel(p: Parts, age: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), a = Math.min(5, Math.max(3, age)), k = v % 3;
  if (K.far) far(K.far(), a, people, k);
  if (a === 3) age3(p, f, K, people, k); else if (a === 4) age4(p, f, K, people, k); else age5(p, f, K, people, k);
}
