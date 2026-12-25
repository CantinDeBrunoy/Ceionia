import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, IRON, ROPE, H, dk, slab, blob, lantern, neonWord } from './maquette';
import { folk } from './barber';
import { arcade, cobbles, hound, specks, wheel } from './police';
import { flames, limb, sign, up } from './fire';
import { cypress, pantiles, roman, torch } from './antique';
import { tuft } from './health';
import { sector } from './senate';
import { at, tilt } from './temple';
import { backPlate, backWin, ground, paving, tufts } from './stable';
import { viewer } from './tennis';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le théâtre (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 3, 24 déc. 2026), âges 1 à 5 (l'Antiquité
 * au lot 14c), de -1 à 1, l'entrée vers +z. La représentation (`shows/play.ts`) se joue par-dessus : les
 * lampes de la façade en z = 0,97 et le salut en z = 1,14 restent libres, comme les places des comédiens du Moyen Âge.
 * - Antiquité, le théâtre aux masques : on entre par la bouche de la comédie, on sort par celle de la tragédie ; sous la toile rayée,
 *   les gradins pleins, et le dieu suspendu à sa grue, que deux machinistes retiennent.
 * - Moyen Âge, les tréteaux : le mystère joué entre le Paradis (l'ange trop lourd au bout de sa grue) et la gueule de l'Enfer
 *   dont la langue sert de tapis, la princesse barbue, le public qui lance des choux, le hennin qui bouche la vue.
 * - Âge industriel, l'opéra : la coupole de cuivre et l'Apollon doré, la diva au balcon dont la voix fêle les vitres, la classe
 *   des petites danseuses sur le toit, le fantôme et sa cape, la lune de carton qu'on décharge, la walkyrie au goûter.
 * - Époque moderne, la salle de spectacle : la façade en rideau rouge géant, « BRAVO » en ampoules, le gorille gonflable assis
 *   sur la cage de scène et l'avion qui lui tourne autour, le tapis rouge, les photographes, le vrai gorille à la pause.
 * - Âge futuriste, la salle immersive : un livre géant ouvert dont l'histoire se déplie, le galion où l'on embarque, la pieuvre
 *   qui sort des vagues de papier, les fauteuils rouges qui volent autour, l'encrier des billets, le ver qui a mangé la page.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, GOLD = 0xe8b83a;

/** Étoile à `n` branches, face vers +z */
function star(n: number, r: number, q: number): THREE.BufferGeometry {
  const s = new THREE.Shape(); for (let k = 0; k < n * 2; k++) { const a = (k / n) * PI, d = k % 2 ? q : r; if (k) s.lineTo(Math.sin(a) * d, Math.cos(a) * d); else s.moveTo(0, d); }
  return new THREE.ShapeGeometry(s);
}

/** Auréole : un cercle d'or, vu du dedans comme du dehors */
function halo(g: Lean, y: number) { const a = new THREE.RingGeometry(0.021, 0.031, 9); for (const s of [-1, 1]) g.add(a.clone().rotateX((s * PI) / 2), 0, y, -0.006, GOLD); }
/** Haut-de-forme léger, posé à la hauteur `y` */
function tall(g: Lean, y: number, c = 0x1e1e22) { g.cup(0.021, 0.02, 0.044, 6, 0, y, 0, c); g.add(new THREE.CircleGeometry(0.033, 7).rotateX(-PI / 2), 0, y + 0.003, 0, c); }
/** Âne (ou cheval, `ear` : la longueur des oreilles) debout, tourné vers +x local */
function ass(g: Lean, c: number, ear = 0.055, muzzle = 0xe0d8c8) {
  g.box(0.15, 0.062, 0.055, -0.01, 0.072, 0, c); g.add(new THREE.BoxGeometry(0.038, 0.08, 0.034), 0.076, 0.118, 0, c, false, -0.55); g.box(0.068, 0.03, 0.03, 0.115, 0.148, 0, c, false, -0.35); g.box(0.022, 0.022, 0.027, 0.15, 0.134, 0, muzzle, false, -0.35);
  for (const s of [-1, 1]) { g.shell('b', 0.01, ear, 0.009, 0.092, 0.172, s * 0.013, c, false, 0.3); for (const x of [-0.068, 0.046]) g.shell('tb', 0.016, 0.075, 0.016, x, 0, s * 0.018, dk(c, 0.85)); }
  g.shell('tb', 0.01, 0.07, 0.01, -0.092, 0.05, 0, dk(c, 0.6)); g.shell('b', 0.09, 0.007, 0.012, 0, 0.134, 0, dk(c, 0.55));
}
/** Tonneau léger, debout : ses douves, son fond, deux cercles */
function keg(f: Lean, x: number, y: number, z: number, r: number, h: number, c = 0x9a6a44) { f.cup(r, r * 0.92, h, 7, x, y, z, c); for (const t of [0.14, 0.8]) f.wall(r * 1.05, r * 1.05, 0.007, 7, x, y + h * t, z, IRON); }

export function playhouseModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 1) age1(p, K, v); else if (age === 2) age2(p, K, v); else if (age === 3) age3(p, K, v); else if (age === 4) age4(p, K, v); else age5(p, K, v);
}

// ---------- Antiquité : le théâtre aux deux masques ----------

/** Le centre de l'orchestre, le premier rang, la largeur et la montée d'un rang, leur nombre, le mur du haut, l'ouverture */
const OZ = 0.1, R0 = 0.345, RW = 0.08, UP = 0.05, ROWS = 6, RX = R0 + RW * ROWS, A0 = PI / 2 - 0.12, A1 = PI * 1.5 + 0.12;
/** Par variante : la toile rayée, le bas des murs, les pavillons */
const VELUM = [[0xc8402e, 0xfaf0d8], [0x2f6ab0, 0xfaf0d8], [0x7a4aa0, 0xf6c860]], WALLS = [[0xe8b04a, 0x3a6a9a], [0xd8765a, 0x3a8a7a], [0xf0dcb4, 0x9a3a4a]];

/** Un anneau de toile entre deux rayons et deux hauteurs, une bande sur deux (`odd`) */
function veil(r0: number, y0: number, r1: number, y1: number, n: number, odd: number): THREE.BufferGeometry {
  const o: number[] = [], P = (r: number, y: number, a: number) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = odd; i < n; i += 2) { const a = A0 + ((A1 - A0) * i) / n, b = A0 + ((A1 - A0) * (i + 1)) / n, m = (a + b) / 2; const p = [P(r0, y0, a), P(r1, y1, a), P(r1, y1, b), P(r0, y0, b)]; o.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3], ...P(r0, y0 - 0.05, m), ...p[0], ...p[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); return g;
}
/** Le masque géant d'un pavillon, la bouche ouverte jusqu'au sol : la comédie rit, la tragédie pleure */
function mask(f: Lean, joy: boolean, FACE: number, HAIR: number, near: boolean) {
  const V = (a: number[][]) => a.map(([x, y]) => new THREE.Vector2(x, y)), mirror = (a: number[][]) => [...a, ...a.slice().reverse().filter(([x]) => x).map(([x, y]) => [-x, y])];
  const s = new THREE.Shape(V([...(joy ? [[-0.07, 0], [-0.1, 0.07], [-0.122, 0.15], [-0.06, 0.128], [0, 0.12], [0.06, 0.128], [0.122, 0.15], [0.1, 0.07], [0.07, 0]] : [[-0.095, 0], [-0.088, 0.065], [-0.05, 0.12], [0, 0.138], [0.05, 0.12], [0.088, 0.065], [0.095, 0]]), ...mirror([[0.13, 0], [0.172, 0.08], [0.185, 0.2], [0.168, 0.31], [0.11, 0.385], [0, 0.41]])]));
  const eye = joy ? [[0.035, 0.222], [0.05, 0.262], [0.082, 0.278], [0.115, 0.262], [0.13, 0.222], [0.108, 0.24], [0.082, 0.25], [0.057, 0.24]] : [[0.035, 0.268], [0.06, 0.262], [0.118, 0.226], [0.112, 0.206], [0.07, 0.212], [0.042, 0.235]];
  if (near) { for (const k of [-1, 1]) s.holes.push(new THREE.Path(V(eye.map(([x, y]) => [k * x, y])))); f.add(new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }), 0, 0, 0, FACE); }
  else f.add(new THREE.ShapeGeometry(s), 0, 0, 0.045, FACE);
  for (const k of [-1, 1]) f.plate(near ? 0.12 : 0.085, near ? 0.09 : 0.034, 0.004, k * 0.08, near ? 0.2 : 0.22, near ? 0.037 : 0.046, 0x6a2a16, true); f.plate(0.23, 0.15, 0.004, 0, 0, near ? 0.03 : 0.002, 0x94401e, true);
  if (!near) return;
  f.box(0.034, 0.075, 0.035, 0, 0.165, 0.055, dk(FACE, 0.94)); f.box(0.05, 0.022, 0.04, 0, 0.158, 0.057, dk(FACE, 0.9));
  // les lèvres, les sourcils, les joues ou les larmes, les boucles
  const lip = joy ? [[-0.122, 0.15], [-0.06, 0.128], [0, 0.12], [0.06, 0.128], [0.122, 0.15]] : [[-0.093, 0.03], [-0.086, 0.068], [-0.05, 0.12], [0, 0.138], [0.05, 0.12], [0.086, 0.068], [0.093, 0.03]];
  for (let i = 1; i < lip.length; i++) f.tube([lip[i - 1][0], lip[i - 1][1], 0.046], [lip[i][0], lip[i][1], 0.046], 0.011, 0xc8382e, false, 4);
  for (const k of [-1, 1]) {
    if (joy) { f.tube([k * 0.03, 0.292, 0.046], [k * 0.08, 0.318, 0.046], 0.01, HAIR, false, 4); f.tube([k * 0.08, 0.318, 0.046], [k * 0.138, 0.29, 0.046], 0.01, HAIR, false, 4); f.add(new THREE.CircleGeometry(0.028, 7), k * 0.142, 0.178, 0.047, 0xe8705a); }
    else { f.tube([k * 0.028, 0.318, 0.046], [k * 0.135, 0.262, 0.046], 0.01, HAIR, false, 4); f.ball(0.015, k * 0.1, 0.178, 0.05, 0x5ab0e8, false, 0.8, 1.4, 0.6); if (k > 0) f.ball(0.013, 0.108, 0.125, 0.05, 0x5ab0e8, false, 0.8, 1.4, 0.6); }
    f.ball(0.04, k * 0.178, joy ? 0.29 : 0.25, 0.012, HAIR); f.ball(0.04, k * 0.145, 0.362, 0.012, HAIR); f.ball(0.046, k * 0.072, 0.41, 0.012, HAIR); if (!joy) f.ball(0.034, k * 0.19, 0.175, 0.012, HAIR);
  }
  f.ball(0.05, 0, 0.43, 0.012, HAIR);
}
/** Un spectateur assis, vu de loin : le buste, les genoux, la tête et les cheveux */
function watcher(f: Lean, x: number, y: number, z: number, ry: number, c: number, n: number) {
  const g = f.sub(x, z, ry); g.shell('b', 0.054, 0.076, 0.036, 0, y, -0.012, c); g.shell('bd', 0.05, 0.022, 0.05, 0, y, 0.03, dk(c, 0.92)); g.shell('tbd', 0.031, 0.034, 0.031, 0, y + 0.076, -0.008, SKIN[Math.floor(H(n, 1) * 4)]); g.shell('b', 0.034, 0.013, 0.034, 0, y + 0.106, -0.01, [0x3a2a20, 0x6a4a2c, 0xc8a05a, 0xd8d4cc, 0x2a2420][Math.floor(H(n, 2) * 5)]);
}
/** Le masque d'un comédien, posé sur son visage : la face blanche, la bouche ouverte, la haute perruque */
function persona(g: Lean, y: number, hair: number, c = 0xfaf4e6) { g.shell('b', 0.042, 0.05, 0.012, 0, y + 0.128, 0.018, c); for (const s of [-1, 1]) g.plate(0.009, 0.009, 0.003, s * 0.01, y + 0.157, 0.0255, 0x2a2420); g.plate(0.016, 0.013, 0.003, 0, y + 0.135, 0.0255, 0x8a2a24); g.shell('b', 0.048, 0.034, 0.042, 0, y + 0.17, -0.002, hair); }

/** Antiquité, le théâtre : on y entre par la bouche de la comédie, on en sort par celle de la tragédie */
function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p, 0, 0, 0), [RED, CREAM] = VELUM[v], [WA, WB] = WALLS[v], S1 = 0xeedfc2, S2 = 0xdcc9a4, WOOD = 0xb07c48, o = f.sub(0, OZ);
  // les gradins de pierre blonde, leurs trois escaliers, le grand mur et ses arcades peintes
  for (let k = 0; k < ROWS; k++) o.add(sector(R0 + RW * k, R0 + RW * (k + 1), k ? 0.055 + UP * (k - 1) : 0, 0.055 + UP * k, A0, A1, 12, 'tic'), 0, 0, 0, k % 2 ? S2 : S1);
  for (const a of [PI * 0.76, PI, PI * 1.24]) for (let k = 0; k < ROWS; k++) { const g = o.sub(Math.sin(a) * (R0 + RW * k + 0.02), Math.cos(a) * (R0 + RW * k + 0.02), a + PI); g.shell('b', 0.075, UP / 2, 0.04, 0, 0.055 + UP * (k - 1) + (k ? 0 : 0.022), 0, 0xfaf0da); g.add(slab(0.075, 0.004, 0.06), 0, 0.055 + UP * k, -0.04, 0xfaf0da); }
  const TOP = 0.4; o.add(sector(RX, RX + 0.035, 0, TOP, A0, A1, 12, 'toic'), 0, 0, 0, dk(S1, 0.97)); o.add(sector(RX - 0.006, RX + 0.046, TOP, TOP + 0.024, A0, A1, 12, 'toic'), 0, 0, 0, WB); o.add(sector(0, RX + 0.039, 0, 0.09, A0, A1, 12, 'o'), 0, 0, 0, WB);
  const QC = Math.cos((A1 - A0) / 24); for (let i = 0; i < 12; i++) { const a = A0 + ((i + 0.5) * (A1 - A0)) / 12, g = o.sub(Math.sin(a) * (RX + 0.035) * QC, Math.cos(a) * (RX + 0.035) * QC, a), h = new THREE.Shape(); h.moveTo(-0.065, 0); h.lineTo(0.065, 0); h.lineTo(0.065, 0.13); h.absarc(0, 0.13, 0.065, 0, PI, false); g.add(new THREE.ShapeGeometry(h, 4), 0, 0.12, 0.004, i % 2 ? WA : 0x8a3a2c); if (i % 2 === 0) g.plate(0.07, 0.1, 0.004, 0, 0.12, 0.007, LIT, true); }
  // le velum rayé, ses mâts, ses cordes
  const N = 18; for (const k of [0, 1]) o.add(veil(0.6, 0.575, 0.905, 0.64, N, k), 0, 0, 0, k ? CREAM : RED);
  for (let i = 0; i < 8; i++) { const a = A0 + 0.05 + (i * (A1 - A0 - 0.1)) / 7, s = Math.sin(a), c = Math.cos(a), r = RX + 0.055; o.tube([s * r, 0.3, c * r], [s * r, 0.76, c * r], 0.011, WOOD, false, 5); o.wall(0, 0.02, 0.045, 4, s * r, 0.758, c * r, GOLD); o.tube([s * r, 0.75, c * r], [s * 0.6, 0.578, c * 0.6], 0.0035, ROPE, false, 3); }
  // l'orchestre et son autel
  o.add(new THREE.CircleGeometry(0.335, 18).rotateX(-PI / 2), 0, 0.01, 0, WB); o.add(new THREE.CircleGeometry(0.305, 18).rotateX(-PI / 2), 0, 0.017, 0, 0xf4e4c4); o.add(new THREE.RingGeometry(0.12, 0.14, 14).rotateX(-PI / 2), 0, 0.022, 0, RED);
  o.wall(0.034, 0.042, 0.055, 7, 0, 0.02, 0, 0xfaf0da); o.cup(0.044, 0.036, 0.014, 7, 0, 0.072, 0, RED); o.wall(0, 0.024, 0.055, 5, 0, 0.084, 0, 0xffa04a, true);
  // la scène de bois sur son mur peint, le portique ouvert, les marches des coulisses
  f.shell('b', 0.93, 0.124, 0.22, 0, 0, 0.445, WA); f.add(slab(0.93, 0.006, 0.22), 0, 0.124, 0.445, 0xc8955c); for (let i = 1; i < 6; i++) f.plate(0.004, 0.002, 0.2, -0.465 + i * 0.155, 0.13, 0.445, 0x9a6a3c);
  for (const x of [-0.37, -0.215, 0.215, 0.37]) f.plate(0.1, 0.07, 0.006, x, 0.026, 0.557, WB); for (let k = 0; k < 3; k++) f.shell('b', 0.17, 0.034, 0.09 - k * 0.028, 0, k * 0.034, 0.6 - k * 0.014, [0xe0d0b0, 0xeadcbe, 0xf4e8d0][k]);
  for (const x of [-0.42, -0.15, 0.15, 0.42]) { f.wall(0.017, 0.02, 0.085, 6, x, 0.13, 0.53, RED); f.wall(0.014, 0.017, 0.16, 6, x, 0.215, 0.53, 0xfaf0da); f.shell('b', 0.05, 0.014, 0.05, x, 0.375, 0.53, GOLD); }
  f.box(0.96, 0.036, 0.056, 0, 0.389, 0.53, WB); f.box(0.99, 0.012, 0.07, 0, 0.425, 0.53, 0xfaf0da); for (let i = 0; i < 9; i++) f.plate(0.03, 0.02, 0.004, -0.4 + i * 0.1, 0.397, 0.56, i % 2 ? GOLD : RED);
  // les deux pavillons et leurs masques
  for (const s of [-1, 1]) {
    const x = s * 0.65, W = s < 0 ? WA : WB; f.shell('tb', 0.33, 0.33, 0.26, x, 0, 0.46, W); f.shell('tb', 0.336, 0.07, 0.262, x, 0, 0.46, dk(W, 0.7)); pantiles(f, x, 0.33, 0.46, 0.26, 0.33, 0.09, 0xd87a50, W, { ry: PI / 2, n: 5, ov: 0.03, side: 0.015 });
    mask(f.sub(x, 0.592), s < 0, s < 0 ? 0xf6c84a : 0xe8ecf0, s < 0 ? 0xc8562e : 0x34407a, true); { const g = f.sub(x + s * 0.166, 0.46, s * PI / 2); g.plate(0.07, 0.09, 0.006, 0, 0.17, 0, LIT, true); g.plate(0.1, 0.014, 0.02, 0, 0.156, 0, 0xfaf0da); }
    { const g = f.sub(x, 0.33, PI); g.plate(0.09, 0.17, 0.006, 0, 0, 0, 0x7a4a2c); } f.add(slab(0.2, 0.008, 0.1), x, 0, 0.7, 0xf0e2c6);
  }
  // le public : une teinte par tunique, les places vides tirées au sort ; quelques-uns lèvent les bras
  const COL = [0xd86a5a, 0x6ab0a4, 0xf6eee0, 0xe8c05a, 0x7a8cc0, 0xc88a5a, 0xb878a8, 0x9ab868];
  for (let k = 0; k < ROWS; k++) {
    const r = R0 + RW * k + 0.046, m = 6 + k * 2;
    for (let i = 0; i < m; i++) {
      const a = A0 + 0.16 + ((i + 0.5) * (A1 - A0 - 0.32)) / m, h = Math.round(k * 17 + i * 5); if (H(h, 41) < 0.32 || [0.76, 1, 1.24].some((q) => Math.abs(a - PI * q) * r < 0.062)) continue;
      const x = Math.sin(a) * r, z = Math.cos(a) * r, y = 0.055 + UP * k, c = COL[(i * 3 + k * 2) % 8], w = a + PI;
      if (H(h, 43) < 0.12) folk(K, o, x, z, w, c, { y, sit: true, legs: c, R: [0.05, y + 0.13, 0.01], L: [-0.05, y + 0.13, 0.01], work: { s: 1, amp: 0.35, freq: 4 + H(h, 45) * 2, phase: h } }); else watcher(o, x, y, z, w, c, h);
    }
  }
  crane1(f, K, WOOD);
  // les comédiens masqués et le chœur en blanc
  { const g = folk(K, f, -0.14, 0.45, PI - 0.3, 0x8a3a8a, { y: 0.13, skirt: 0x8a3a8a, L: [-0.06, 0.29, 0.03], R: [0.045, 0.2, 0.04], work: { s: -1, amp: 0.3, freq: 1.6 } }); persona(g, 0.13, 0xc8562e); }
  { const g = folk(K, f, 0.15, 0.45, PI + 0.5, 0xe8a83a, { y: 0.13, skirt: 0xe8a83a, R: [0.02, 0.27, 0.05], L: [-0.045, 0.19, 0.03] }); persona(g, 0.13, 0x3a2a20); }
  for (let i = 0; i < 4; i++) { const t = PI * (0.12 + i * 0.253), g = folk(K, o, Math.cos(t) * 0.2, Math.sin(t) * 0.14, t * -1 - PI / 2 + PI, 0xfaf5ea, { y: 0.02, skirt: 0xf0e8d6, L: [-0.05, 0.19, 0.02], R: [0.05, 0.19, 0.02], work: { s: i % 2 ? 1 : -1, amp: 0.4, freq: 2.2, phase: i } }); persona(g, 0.02, 0xe8dcc0); }
  fore1(f, K, RED);
  if (K.far) far1(K.far(), v);
}
/** La machine : la grue des coulisses, ses deux machinistes, et le dieu suspendu au-dessus de l'orchestre */
function crane1(f: Lean, K: ModelKit, WOOD: number) {
  const base: V3 = [-0.37, 0, 0.66], head: V3 = [-0.37, 0.9, 0.66], tip: V3 = [0.04, 1.06, 0.18], tail: V3 = [-0.52, 0.84, 0.836];
  f.tube(base, head, 0.018, WOOD, false, 6); f.tube([-0.27, 0, 0.68], [-0.37, 0.5, 0.66], 0.011, WOOD, false, 4); f.tube([-0.45, 0, 0.7], [-0.37, 0.5, 0.66], 0.011, WOOD, false, 4); f.tube(tail, tip, 0.016, dk(WOOD, 1.1), false, 6); f.ball(0.026, ...head, dk(WOOD, 0.6));
  f.tube([-0.37, 0.66, 0.66], [-0.165, 0.98, 0.42], 0.009, WOOD, false, 4); f.wall(0.03, 0.03, 0.02, 8, tip[0], tip[1] - 0.012, tip[2], 0x6a4a2c); f.tube(tail, [-0.52, 0.17, 0.83], 0.005, ROPE, false, 3);
  // les machinistes tirent la corde
  folk(K, f, -0.52, 0.88, PI, 0xb88a5a, { legs: 0xc89870, bald: true, step: 0.02, L: [-0.012, 0.17, 0.045], R: [0.012, 0.2, 0.045], work: { s: 1, amp: 0.3, freq: 2.4 } }); folk(K, f, -0.42, 0.85, -PI / 2, 0x7a9a6a, { legs: 0xc89870, step: 0.025, L: [-0.015, 0.14, 0.05], R: [0.015, 0.16, 0.055], work: { s: -1, amp: 0.3, freq: 2.4 } }); f.tube([-0.52, 0.17, 0.83], [-0.47, 0.14, 0.83], 0.005, ROPE, false, 3);
  // le dieu : la barbe blanche, la couronne d'or, le foudre, la cape rouge ; il descend renversé en arrière, les pieds devant
  const pw = f.w(...tip), q = (K.swing ?? K.sway)(pw, [0, 0, 1], 0.12, 0.3), a = f.on(q, pw), gx = 0.04, gz = 0.18, gy = 0.64, k = 1.75;
  a.tube([gx, 1.05, gz], [gx, gy + 0.08, gz], 0.005, ROPE, false, 3);
  const piv: V3 = [f.w(gx, gy, gz)[0] - pw[0], f.w(gx, gy, gz)[1] - pw[1], f.w(gx, gy, gz)[2] - pw[2]], ry = 0.6, axis: V3 = [Math.cos(ry), 0, -Math.sin(ry)];
  tilt(q, piv, axis, -0.55, () => {
    const g = at(a, gx, gy - 0.1 * k, gz, ry, k), still = { ...K, fan: undefined } as ModelKit; folk(still, g, 0, 0, 0, 0xf4d08a, { skirt: 0xf4d08a, hair: 0xf4f0e6, beard: [0xf4f0e6, 0.05, 0.036], L: [-0.075, 0.16, 0.03], R: [0.06, 0.2, 0.04] });
    g.wall(0.024, 0.02, 0.022, 6, 0, 0.18, 0, GOLD); g.shell('b', 0.07, 0.15, 0.008, 0, 0.0, -0.026, 0xb8302e); g.shell('b', 0.058, 0.014, 0.04, 0, 0.066, 0, GOLD);
    for (const [u, w, r] of [[0.0, 0.028, 0.7], [0.028, 0.026, -0.8], [-0.026, 0.02, -0.8]]) g.box(0.012, 0.06, 0.012, 0.062 + u * 0.6, 0.18 + w, 0.045, 0xffd23a, true, r);
  });
}
/** Le parvis : le loueur de coussins et le spectateur au dos raide, le chien */
function fore1(f: Lean, K: ModelKit, RED: number) {
  for (let i = 0; i < 6; i++) f.add(slab(0.14, 0.008, 0.075), (i % 2 ? 1 : -1) * 0.075, -0.004, 0.69 + Math.floor(i / 2) * 0.085, [0xf0e2c6, 0xe0c8a0][(i + Math.floor(i / 2)) % 2]);
  const C5 = [0xd84a3e, 0x3a7ab8, 0xf2c23a, 0x4a9a6a, 0xb86ab0]; for (let i = 0; i < 7; i++) f.shell('b', 0.078, 0.022, 0.07, 0.4 + (H(i, 61) - 0.5) * 0.02, i * 0.023, 0.73, C5[i % 5], false, 0, H(i, 62) - 0.5); for (let i = 0; i < 3; i++) f.shell('b', 0.078, 0.022, 0.07, 0.31, i * 0.023, 0.76, C5[(i + 2) % 5], false, 0, H(i, 64) - 0.5);
  { const g = roman(K, f, 0.42, 0.84, 0.1, 0x4a9a8a, { hat: 'cap', hatColor: RED, L: [-0.03, 0.1, 0.05], R: [0.05, 0.2, 0.03], work: { s: 1, amp: 0.3, freq: 3 } }); g.shell('b', 0.075, 0.022, 0.065, -0.012, 0.09, 0.066, C5[2]); }
  roman(K, f, 0.26, 0.88, 1.0, 0xf0e4cc, { hair: 0xd8d4cc, beard: [0xd8d4cc, 0.03], L: [-0.04, 0.065, -0.03], R: [0.04, 0.065, -0.03] });
  hound(f, -0.24, 0.84, 2.4, 0xc8a070); torch(f, -0.93, 0.6, 0.26); torch(f, 0.93, 0.6, 0.26); torch(f, 0.24, 0.66, 0.2);
  for (const [x, z, h] of [[-0.9, -0.76, 0.46], [0.9, -0.76, 0.5]]) cypress(f, x, z, h); for (const [x, z, k] of [[-0.72, 0.9, 1], [0.76, 0.93, 2], [-0.95, 0.36, 3], [0.62, -0.86, 4], [-0.5, -0.9, 5]]) tuft(f, x, z, k);
}
function far1(q: Parts, v: number) {
  const f = new Lean(q, 0, 0, 0), [RED, CREAM] = VELUM[v], [WA, WB] = WALLS[v], o = f.sub(0, OZ), S1 = 0xeedfc2;
  for (let k = 0; k < 3; k++) o.add(sector(R0 + RW * 2 * k, R0 + RW * 2 * (k + 1), k ? 0.08 + UP * 2 * (k - 1) : 0, 0.08 + UP * 2 * k, A0, A1, 9, 'tic'), 0, 0, 0, k % 2 ? 0xdcc9a4 : S1); o.add(sector(RX, RX + 0.04, 0, 0.42, A0, A1, 9, 'toic'), 0, 0, 0, dk(S1, 0.97)); o.add(sector(0, RX + 0.044, 0, 0.09, A0, A1, 9, 'o'), 0, 0, 0, WB);
  for (const k of [0, 1]) o.add(veil(0.6, 0.575, 0.905, 0.64, 18, k), 0, 0, 0, k ? CREAM : RED); o.add(new THREE.CircleGeometry(0.33, 9).rotateX(-PI / 2), 0, 0.012, 0, 0xf4e4c4); o.wall(0, 0.03, 0.12, 4, 0, 0.02, 0, 0xffa04a, true);
  f.shell('b', 0.93, 0.13, 0.22, 0, 0, 0.445, WA); for (const x of [-0.42, -0.15, 0.15, 0.42]) f.wall(0.02, 0.02, 0.26, 4, x, 0.13, 0.53, RED); f.shell('b', 0.98, 0.05, 0.06, 0, 0.389, 0.53, WB);
  for (const s of [-1, 1]) { const x = s * 0.65, W = s < 0 ? WA : WB; f.shell('tb', 0.33, 0.33, 0.26, x, 0, 0.46, W); { const g = f.sub(x, 0.46, PI / 2); g.gable(0.29, 0.1, 0.39, 0, 0.33, 0, 0xd87a50); } mask(f.sub(x, 0.592), s < 0, s < 0 ? 0xf6c84a : 0xe8ecf0, 0, false); f.shell('b', 0.3, 0.06, 0.06, x, 0.39, 0.6, s < 0 ? 0xc8562e : 0x34407a); }
  const COL = [0xd86a5a, 0x6ab0a4, 0xf6eee0, 0xe8c05a, 0x7a8cc0]; for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const a = A0 + 0.3 + ((i + 0.5 * (k % 2)) * (A1 - A0 - 0.6)) / 5.5, r = R0 + RW * (2 * k + 1); o.sub(Math.sin(a) * r, Math.cos(a) * r, a).shell('b', 0.075, 0.1, 0.05, 0, 0.08 + UP * 2 * k, 0, COL[(i * 2 + k) % 5]); }
  f.tube([-0.37, 0, 0.66], [-0.37, 0.9, 0.66], 0.02, 0xb07c48, false, 3); f.tube([-0.52, 0.84, 0.836], [0.04, 1.06, 0.18], 0.017, 0xb07c48, false, 3); f.tube([0.04, 1.05, 0.18], [0.04, 0.7, 0.18], 0.005, ROPE, false, 3); f.sub(0.04, 0.18, 0.95).shell('', 0.1, 0.06, 0.24, 0, 0.62, 0, 0xfaf5ea); f.sub(0.04, 0.18, 0.95).shell('b', 0.1, 0.012, 0.2, 0, 0.68, -0.02, 0xb8302e);
  for (const [x, z, y, c] of [[-0.14, 0.45, 0.13, 0x8a3a8a], [0.15, 0.45, 0.13, 0xe8a83a], [0.42, 0.84, 0, 0x4a9a8a], [0.26, 0.88, 0, 0xf0e4cc], [-0.52, 0.88, 0, 0xb88a5a], [-0.42, 0.85, 0, 0x7a9a6a]]) f.shell('b', 0.055, 0.17, 0.045, x, y, z, c); f.shell('b', 0.08, 0.15, 0.07, 0.4, 0, 0.73, 0xd84a3e);
  for (const [x, z, h] of [[-0.9, -0.76, 0.46], [0.9, -0.76, 0.5]]) f.wall(0, h * 0.17, h, 5, x, 0.02, z, 0x5a8450);
}

/* ------------------------------------------- Moyen Âge : les tréteaux du mystère ------------------------------------------- */
/** Plancher de la scène (repère du modèle : 0,16 au-dessus du sol, comme `STAGES[2]` de play.ts) */
const FLOOR = 0.148;

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), RED = [0xb8443a, 0x3f5f9a, 0x4a7a4a][v], YEL = [0xe8c66a, 0xf0e4c8, 0xe8c66a][v], WOOD = 0xa87a50, DARK = 0x6a4e38, BEAST = [0x5a7a4a, 0x7a4a3a, 0x5a5a86][v];
  ground(f, 0, 0.18, 0.93, 0.68, 0xc9b48c, 21, -0.0035); cobbles(f, -0.8, 0.5, 0.02, 0.84, 9, 7, 0xb8aa8e, 96, 0.42);
  // l'estrade de planches sur ses chevalets, les pieds de celui qui cuve son vin dessous
  f.box(1.12, 0.02, 0.44, 0, FLOOR - 0.02, -0.46, WOOD); for (let k = 0; k < 11; k++) f.add(new THREE.PlaneGeometry(0.004, 0.44).rotateX(-PI / 2), -0.5 + k * 0.1, FLOOR + 0.0012, -0.46, DARK);
  f.plate(1.12, 0.03, 0.008, 0, FLOOR - 0.03, -0.242, DARK);
  for (let k = 0; k < 5; k++) { const x = -0.5 + k * 0.25; for (const s of [-1, 1]) f.tube([x - s * 0.06, 0, -0.265], [x + s * 0.045, FLOOR - 0.02, -0.265], 0.008, DARK, false, 4); f.shell('tb', 0.016, FLOOR - 0.02, 0.016, x, 0, -0.64, DARK); }
  keg(f, 0.36, 0, -0.38, 0.05, 0.1);
  for (const s of [-1, 1]) { f.box(0.02, 0.02, 0.1, 0.12 + s * 0.02, 0.006, -0.25, 0x5a6a48); f.box(0.02, 0.034, 0.02, 0.12 + s * 0.024, 0.004, -0.195, 0x4a3426); }
  // le cadre et son rideau rayé, l'enseigne aux deux masques, celui qui guette par la fente
  for (const s of [-1, 1]) f.box(0.026, 0.68, 0.026, s * 0.56, 0, -0.675, DARK); f.box(1.17, 0.026, 0.026, 0, 0.66, -0.675, DARK);
  for (let k = 0; k < 11; k++) f.shell('tb', 0.104, 0.5, 0.01, -0.5 + k * 0.1, FLOOR, -0.67 + (k % 2) * 0.01, k % 2 ? YEL : RED);
  for (let k = 0; k < 11; k++) f.add(new THREE.CircleGeometry(0.05, 6, PI, PI), -0.5 + k * 0.1, 0.662, -0.653, k % 2 ? RED : YEL);
  f.box(0.5, 0.15, 0.016, 0.14, 0.69, -0.675, 0x2f4a86); for (const y of [0.685, 0.835]) f.box(0.53, 0.014, 0.024, 0.14, y, -0.675, GOLD);
  for (const [x, c, s] of [[0.06, WHITE, 1], [0.22, GOLD, -1]] as [number, number, number][]) {
    f.add(new THREE.CircleGeometry(0.052, 9).scale(0.86, 1.1, 1), x, 0.765, -0.665, c); for (const d of [-1, 1]) f.add(new THREE.BoxGeometry(0.022, 0.01, 0.003), x + d * 0.018, 0.78, -0.664, 0x2a2622, false, -d * s * 0.4);
    f.add(new THREE.CircleGeometry(0.022, 6, s > 0 ? PI : 0, PI), x, s > 0 ? 0.75 : 0.732, -0.6635, 0x2a2622);
  }
  { const g = up(f, FLOOR).sub(-0.05, -0.655, 0.1); g.box(0.034, 0.036, 0.03, 0, 0.15, 0.016, SKIN[2]); g.box(0.036, 0.014, 0.034, 0, 0.184, 0.014, 0xc8602a); g.box(0.018, 0.018, 0.016, 0.03, 0.12, 0.018, SKIN[2]); g.shell('b', 0.05, 0.012, 0.03, 0.01, 0.112, 0.012, RED); }
  // les décors : l'arbre de carton, la tour du château ; les chandelles de la rampe
  f.cyl(0.007, 0.007, 0.2, 4, -0.44, FLOOR, -0.61, DARK); f.add(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 9).rotateX(PI / 2), -0.44, 0.38, -0.605, 0x5a9a4a); for (const [x, y] of [[-0.47, 0.4], [-0.41, 0.42], [-0.43, 0.345]]) f.ball(0.014, x, y, -0.6, 0xd84a3e);
  f.box(0.15, 0.27, 0.012, 0.455, FLOOR, -0.62, 0xa8a49c); for (let k = 0; k < 4; k++) f.box(0.024, 0.03, 0.012, 0.392 + k * 0.042, FLOOR + 0.27, -0.62, 0xa8a49c); specks(f, 0.385, 0.525, FLOOR + 0.02, 0.4, -0.613, 7, 0xa8a49c, 31, 0.04, 0.022); f.plate(0.03, 0.06, 0.004, 0.42, 0.33, -0.613, 0x2a2622);
  for (let k = 0; k < 6; k++) { const x = -0.45 + k * 0.18; f.box(0.012, 0.022, 0.012, x, FLOOR, -0.252, WHITE); f.wall(0, 0.008, 0.02, 4, x, FLOOR + 0.022, -0.252, 0xffb050, true); }
  // le roi, les bras au ciel, et la princesse : un forgeron barbu en robe rose
  { const g = folk(K, f, 0.19, -0.545, 0.35, 0x7a3a8a, { y: FLOOR, skirt: 0x7a3a8a, beard: [0xc8c0b4, 0.05], hair: 0xc8c0b4, L: [-0.062, 0.33, 0.02], R: [0.062, 0.33, 0.02] }); g.cup(0.022, 0.019, 0.02, 6, 0, FLOOR + 0.182, 0, GOLD); for (let k = 0; k < 4; k++) g.add(new THREE.ConeGeometry(0.007, 0.016, 3), Math.sin(k * 1.57) * 0.018, FLOOR + 0.208, Math.cos(k * 1.57) * 0.018, GOLD); g.shell('b', 0.066, 0.014, 0.046, 0, FLOOR + 0.13, 0, WHITE); }
  { const g = folk(K, f, 0.335, -0.57, -0.1, 0xf0a0c0, { y: FLOOR, skirt: 0xe88ab0, beard: [0x3a2a22, 0.04, 0.036], hair: 0xe8c86a, long: true, L: [-0.022, 0.255, 0.03], R: [0.022, 0.255, 0.03] }); for (const s of [-1, 1]) g.box(0.012, 0.09, 0.012, s * 0.024, FLOOR + 0.06, 0.014, 0xe8c86a); g.cone(0.02, 0.07, 6, 0, FLOOR + 0.18, 0, 0x8a4ab8); }
  paradise(f, K, WOOD, DARK); hell(f, K, BEAST, DARK);
  wings(f, K, WOOD, DARK); square(f, K, WOOD, DARK, RED, YEL);
  if (K.far) far2(K.far(), RED, YEL, WOOD, DARK, BEAST);
}

/** À gauche, le Paradis : une tour drapée d'étoiles, saint Pierre dans ses nuages, le soleil qui tourne, l'ange au bout de la grue */
function paradise(f: Lean, K: ModelKit, WOOD: number, DARK: number) {
  const x = -0.76, z = -0.48, y = 0.44, BLUE = 0x2f4a86;
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.shell('tb', 0.022, b < 0 ? 0.74 : y, 0.022, x + a * 0.15, 0, z + b * 0.15, DARK);
  f.box(0.34, 0.02, 0.34, x, y, z, WOOD); f.plate(0.3, 0.36, 0.006, x, 0.07, z + 0.157, BLUE); f.shell('lbd', 0.006, 0.36, 0.3, x + 0.157, 0.07, z, dk(BLUE, 0.9)); f.shell('rbd', 0.006, 0.36, 0.3, x - 0.157, 0.07, z, dk(BLUE, 0.9));
  for (let k = 0; k < 8; k++) { f.add(star(5, 0.018, 0.008), x - 0.12 + H(k, 61) * 0.24, 0.11 + k * 0.038, z + 0.162, GOLD); if (k % 2) f.add(star(5, 0.018, 0.008), x + 0.1625, 0.1 + k * 0.04, z - 0.11 + H(k, 62) * 0.22, GOLD, false, 0, 0, PI / 2); }
  for (let k = 0; k < 5; k++) f.ball(0.06, x - 0.17 + k * 0.085, y + 0.005 + (k % 2) * 0.012, z + 0.16, 0xf2f6fc, false, 1.15, 0.72, 0.8);
  for (const d of [0.05, -0.08]) f.ball(0.055, x + 0.17, y + 0.012, z + d, 0xf2f6fc, false, 0.8, 0.75, 1.1);
  // saint Pierre, sa clef et sa liste
  { const g = folk(K, f, x - 0.02, z + 0.04, 0.3, WHITE, { y: y + 0.02, skirt: 0xe8e4f0, beard: [0xf2f2f2, 0.06, 0.036], hair: 0xf2f2f2, L: [-0.05, y + 0.12, 0.05], R: [0.06, y + 0.15, 0.03] });
    halo(g, y + 0.225); g.box(0.008, 0.09, 0.008, 0.062, y + 0.13, 0.034, GOLD); g.add(new THREE.TorusGeometry(0.014, 0.005, 3, 5), 0.062, y + 0.232, 0.034, GOLD); g.box(0.024, 0.02, 0.006, 0.074, y + 0.135, 0.034, GOLD);
    g.box(0.034, 0.11, 0.004, -0.052, y + 0.03, 0.062, 0xf2e6c4); }
  // le soleil : sa figure peinte, ses rayons qui tournent derrière
  const sy = 0.8, sz = z - 0.12, piv = f.w(x, sy, sz), s = f.on(K.turn(piv, [0, 0, 1], 0.25), piv);
  for (const r of [0, PI]) s.add(star(12, 0.155, 0.1).rotateY(r), x, sy, sz, 0xf2b83a);
  f.box(0.014, sy - y, 0.014, x, y, sz - 0.012, DARK); f.add(new THREE.CylinderGeometry(0.094, 0.094, 0.012, 14).rotateX(PI / 2), x, sy, sz + 0.01, 0xffd65a);
  for (const d of [-1, 1]) { f.box(0.014, 0.018, 0.004, x + d * 0.032, sy + 0.012, sz + 0.017, 0x7a4a20); f.add(new THREE.CircleGeometry(0.014, 6), x + d * 0.05, sy - 0.018, sz + 0.0165, 0xf09a4a); } f.add(new THREE.CircleGeometry(0.03, 7, PI, PI), x, sy - 0.018, sz + 0.0165, 0xb8443a);
  // la grue : son bras au-dessus de la scène, la corde qui redescend derrière, trois hommes pour tenir l'ange
  const tip: V3 = [-0.2, 0.735, -0.53]; f.tube([x + 0.15, 0.73, z - 0.15], tip, 0.011, DARK, false, 4); f.tube([x + 0.15, 0.56, z - 0.15], [-0.42, 0.733, -0.575], 0.008, DARK, false, 4); f.add(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 7).rotateX(PI / 2), ...tip, IRON);
  f.tube(tip, [x + 0.17, 0.75, z - 0.18], 0.0028, ROPE, false, 3); f.tube([x + 0.17, 0.75, z - 0.18], [-0.44, 0.15, -0.83], 0.0028, ROPE, false, 3);
  const pw = f.w(...tip), a = f.on((K.swing ?? K.sway)(pw, [0, 0, 1], 0.13, 0.32), pw), ay = 0.36, ax = tip[0], az = tip[2];
  a.tube(tip, [ax, ay + 0.13, az - 0.02], 0.003, ROPE, false, 3);
  { const g = folk({ sway: K.sway, turn: K.turn, smoke: K.smoke }, a, ax, az, 0.5, WHITE, { y: ay, skirt: 0xe8eef8, hair: 0xe8c86a, long: true, L: [-0.07, ay + 0.17, 0.03], R: [0.028, ay + 0.155, 0.05] });
    g.ball(0.036, 0, ay + 0.092, 0.012, WHITE, false, 1, 0.9, 0.9); g.tube([0.02, ay + 0.157, 0.03], [0.05, ay + 0.175, 0.13], 0.005, GOLD, false, 4); g.add(new THREE.ConeGeometry(0.02, 0.03, 6, 1, true).rotateX(-PI / 2), 0.053, ay + 0.178, 0.14, GOLD);
    for (const d of [-1, 1]) for (let k = 0; k < 3; k++) g.add(new THREE.BoxGeometry(0.085 - k * 0.016, 0.026, 0.006), d * (0.062 - k * 0.006), ay + 0.15 - k * 0.026, -0.03, k % 2 ? 0xe4ecf8 : 0xffffff, false, d * (0.5 - k * 0.22)); halo(g, ay + 0.205); }
}

/** À droite, l'Enfer : la gueule du monstre de carton, sa langue en tapis, un damné et le diable à la fourche */
function hell(f: Lean, K: ModelKit, BEAST: number, DARK: number) {
  const g = f.sub(0.77, -0.5, -0.1);
  g.add(new THREE.IcosahedronGeometry(1, 1).scale(0.205, 0.265, 0.165), 0, 0.3, 0, BEAST);
  g.add(new THREE.CircleGeometry(1, 12).scale(0.14, 0.155, 1), 0, 0.215, 0.158, 0x3a0e12); g.add(new THREE.CircleGeometry(1, 10).scale(0.1, 0.1, 1), 0, 0.17, 0.161, 0xff7a2a, true);
  g.add(new THREE.TorusGeometry(1, 0.13, 4, 11).scale(0.142, 0.158, 0.14), 0, 0.215, 0.155, 0xc8463a);
  for (let k = 0; k < 6; k++) { const a = -0.95 + k * 0.38; g.add(new THREE.ConeGeometry(0.016, 0.05, 4, 1, true).rotateX(PI), Math.sin(a) * 0.125, 0.215 + Math.cos(a) * 0.135 - 0.02, 0.172, WHITE); }
  for (const x of [-0.105, -0.07, 0.07, 0.105]) g.add(new THREE.ConeGeometry(0.014, 0.042, 4, 1, true), x, 0.115 - Math.abs(x) * 0.1 + 0.02, 0.176, WHITE);
  // les yeux exorbités, les narines qui fument, les cornes, les oreilles, les écailles peintes
  for (const s of [-1, 1]) {
    g.ball(0.052, s * 0.088, 0.475, 0.1, 0xffe05a, true); g.box(0.012, 0.052, 0.012, s * 0.09, 0.452, 0.146, 0x1e1a18); g.add(new THREE.BoxGeometry(0.1, 0.022, 0.05), s * 0.092, 0.532, 0.1, dk(BEAST, 0.62), false, -s * 0.42);
    g.ball(0.024, s * 0.032, 0.405, 0.158, dk(BEAST, 0.8)); g.add(new THREE.ConeGeometry(0.03, 0.12, 5, 1, true).translate(0, 0.06, 0), s * 0.13, 0.52, -0.02, 0xe8dcc0, false, -s * 0.6); g.add(new THREE.ConeGeometry(0.018, 0.07, 5, 1, true).translate(0, 0.035, 0), s * 0.198, 0.61, -0.02, 0xe8dcc0, false, s * 0.35);
    g.add(new THREE.ConeGeometry(0.036, 0.1, 4).translate(0, 0.05, 0), s * 0.185, 0.38, -0.01, dk(BEAST, 0.85), false, -s * 1.25);
  }
  for (let k = 0; k < 3; k++) g.add(new THREE.ConeGeometry(0.026, 0.07, 4, 1, true), 0, 0.575 - k * k * 0.014, 0.03 - k * 0.05, 0xc8463a, false, 0, -k * 0.3);
  K.smoke(...g.w(0.03, 0.42, 0.18), 0); K.smoke(...g.w(-0.06, 0.3, 0.12), 3);
  // la langue, tapis des damnés ; les flammes ; le damné en chemise ; le diable à la fourche
  g.add(new THREE.BoxGeometry(0.12, 0.018, 0.2), 0, 0.055, 0.245, 0xe8606a, false, 0, 0.42); g.box(0.12, 0.014, 0.09, 0, 0, 0.37, 0xe8606a); g.add(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 8, 1, false, -PI / 2, PI), 0, 0.007, 0.415, 0xe8606a); g.add(new THREE.PlaneGeometry(0.008, 0.18).rotateX(-PI / 2 + 0.42), 0, 0.067, 0.248, 0xb83a48);
  flames(g, -0.075, 0.1, 0.18, 0.5, 4, 3); flames(g, 0.078, 0.1, 0.18, 0.42, 3, 6);
  folk(K, g, 0, 0.2, 0.2, WHITE, { y: 0.09, skirt: 0xe8e4da, hair: 0x9a8a7a, L: [-0.05, 0.27, 0.03], R: [0.05, 0.27, 0.03] });
  { const d = folk(K, f, 0.66, -0.06, -0.5, 0xc8382e, { legs: 0xa82a24, skin: 0xe0584a, hair: 0x2a1a18, beard: [0x2a1a18, 0.022, 0.012], L: [-0.055, 0.1, 0.02], R: [0.06, 0.15, 0.03], work: { s: 1, amp: 0.4, freq: 1.1, axis: [0, 0, 1], tool: (h, w) => { h.box(0.006, 0.2, 0.006, w[0], w[1] - 0.09, w[2], 0x2a2420); h.box(0.05, 0.006, 0.006, w[0], w[1] + 0.105, w[2], IRON); for (const u of [-0.022, 0, 0.022]) h.box(0.005, 0.034, 0.005, w[0] + u, w[1] + 0.108, w[2], IRON); } } });
    for (const s of [-1, 1]) d.add(new THREE.ConeGeometry(0.007, 0.03, 4).translate(0, 0.012, 0), s * 0.013, 0.182, 0, WHITE, false, -s * 0.35); d.tube([0, 0.07, -0.016], [-0.02, 0.05, -0.07], 0.004, 0xa82a24, false, 3); d.tube([-0.02, 0.05, -0.07], [-0.03, 0.09, -0.095], 0.004, 0xa82a24, false, 3); d.add(new THREE.ConeGeometry(0.012, 0.022, 3), -0.03, 0.1, -0.095, 0xa82a24); }
  // vu de derrière, ce n'est que du carton : le dos de planches et ses étais
  g.box(0.3, 0.44, 0.012, 0, 0.08, -0.172, dk(C.wood, 0.85)); for (const x of [-0.08, 0.04]) g.shell('tbf', 0.005, 0.44, 0.014, x, 0.08, -0.173, DARK); for (const s of [-1, 1]) g.tube([s * 0.1, 0.36, -0.175], [s * 0.12, 0, -0.32], 0.01, DARK, false, 4);
}

/** Les coulisses : le machiniste à la corde, la tôle du tonnerre, l'échelle du Paradis */
function wings(f: Lean, K: ModelKit, WOOD: number, DARK: number) {
  ground(f, 0, -0.84, 0.86, 0.13, 0xc0a880, 5, -0.003, 14);
  folk(K, f, -0.42, -0.86, -0.6, 0x7a5a3a, { step: 0.05, legs: 0x4a4038, hat: 'cap', hatColor: 0x3a3a30, L: [-0.012, 0.13, 0.055], R: [0.012, 0.155, 0.055], work: { s: 1, amp: 0.3, freq: 0.32, axis: [1, 0, 0] } }); 
  f.tube([-0.44, 0.15, -0.83], [-0.33, 0.09, -0.85], 0.0028, ROPE, false, 3); f.add(new THREE.TorusGeometry(0.036, 0.008, 3, 8).rotateX(PI / 2), -0.24, 0.006, -0.86, ROPE);
  // la tôle du tonnerre et celui qui la secoue
  f.box(0.018, 0.3, 0.018, 0.02, 0, -0.82, DARK); f.box(0.16, 0.014, 0.014, 0.08, 0.29, -0.82, DARK); f.box(0.1, 0.17, 0.005, 0.1, 0.11, -0.82, 0xb8784a);
  folk(K, f, 0.17, -0.9, -0.3, 0x8a4a5a, { legs: 0x3c3c48, bald: true, L: [-0.05, 0.13, 0.06], R: [0.045, 0.17, 0.04], work: { s: -1, amp: 0.35, freq: 2.2, axis: [0, 0, 1] } });
  // l'échelle du Paradis
  for (const s of [-1, 1]) f.tube([-0.76 + s * 0.028, 0, -0.76], [-0.76 + s * 0.028, 0.47, -0.65], 0.006, WOOD, false, 4); for (let k = 0; k < 6; k++) f.shell('rl', 0.056, 0.007, 0.007, -0.76, 0.06 + k * 0.07, -0.746 + k * 0.0165, WOOD);
}

/** Le public et la place : les bancs, le hennin, le lanceur de choux, le coupeur de bourse, la marchande de pâtés, la roulotte */
function square(f: Lean, K: ModelKit, WOOD: number, DARK: number, RED: number, YEL: number) {
  const pop = [0x8a5a3a, 0x3a5a9a, 0xb8443a, 0x6a8a4a, 0xd8a03a, 0x7a4a7a, 0x4a7a7a, 0xc87a5a];
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) {
    const x = s * 0.32, z = 0.06 + r * 0.17; f.box(0.42, 0.016, 0.05, x, 0.044, z, WOOD); for (const d of [-0.17, 0.17]) f.shell('tb', 0.018, 0.044, 0.04, x + d, 0, z, DARK);
  }
  const SEAT: [number, number, number][] = [[-0.44, 0.06, 0], [-0.18, 0.06, 2], [0.42, 0.06, 3], [-0.24, 0.23, 7], [0.44, 0.23, 6], [-0.36, 0.4, 3], [0.2, 0.4, 1], [0.34, 0.4, 2]];
  SEAT.forEach(([x, z, c], k) => viewer(K, f, x, z, PI + (H(k, 5) - 0.5) * 0.7, 0.06, pop[c], { still: true, up: k === 1 || k === 6, hat: ([undefined, 'cap', undefined] as const)[k % 3], hatColor: dk(pop[(c + 3) % 8], 0.8), long: k % 3 === 2, legs: 0x5a4a3a }));
  // la dame au hennin, au premier rang, et le bourgeois debout sur son banc qui n'y voit rien
  { const g = viewer(K, f, 0.18, 0.06, PI, 0.06, 0x8a4ab8, { still: true, legs: 0x6a3a90, hair: 0xe8c86a, long: true }); g.add(new THREE.ConeGeometry(0.026, 0.2, 7, 1, true).translate(0, 0.1, 0), 0, 0.17, -0.004, 0xb07ad8, false, 0, -0.28); g.add(new THREE.BoxGeometry(0.03, 0.13, 0.004), 0, 0.27, -0.082, WHITE, false, 0, 0.25); }
  folk(K, f, 0.22, 0.235, PI - 0.2, 0x9a4a30, { y: 0.06, legs: 0x3a3a30, hat: 'cap', hatColor: 0x3a2a20, L: [-0.062, 0.24, 0.03], R: [0.075, 0.2, 0.02], beard: [0x4a3426, 0.02] });
  // le lanceur de choux, son panier, et ce qui a déjà atterri
  { const g = folk(K, f, -0.6, 0.17, PI - 0.35, 0x6a8a4a, { legs: 0x5a4a3a, step: 0.03, hat: 'cap', hatColor: 0x8a3a2a, L: [-0.05, 0.1, 0.03], R: [0.05, 0.2, -0.03], work: { s: 1, amp: 0.7, freq: 0.6, axis: [1, 0, 0], tool: (h, w) => h.ball(0.022, w[0], w[1] + 0.014, w[2], 0x8ac86a) } }); g.cup(0.045, 0.035, 0.045, 8, -0.1, 0, 0.02, 0xb8905a); for (const [a, b, c] of [[-0.115, 0.01, 0x8ac86a], [-0.085, 0.03, 0xd84a3e], [-0.1, -0.005, 0xd84a3e]]) g.ball(0.02, a, 0.05, b, c); }
  for (const [x, y, z, c] of [[-0.24, 0.42, -0.652, 0xd8382e], [0.3, 0.5, -0.652, 0xd8382e], [0.02, 0.34, -0.652, 0x8ac86a]]) { f.add(star(6, 0.034, 0.016), x, y, z, c); f.box(0.008, 0.05, 0.004, x + 0.004, y - 0.06, z, c); } f.ball(0.02, -0.12, FLOOR + 0.014, -0.29, 0x8ac86a);
  // debout derrière les bancs : le père et son petit sur les épaules, le badaud et le coupeur de bourse
  { const g = folk(K, f, -0.1, 0.66, PI, 0x3a5a9a, { legs: 0x4a4038, L: [-0.026, 0.155, 0.02], R: [0.026, 0.155, 0.02] }), c = up(g, 0.15).sub(0, -0.004, 0, 0.62); folk(K, c, 0, 0, 0, 0xe8a03a, { y: 0, sit: true, legs: 0x8a5a3a, L: [-0.07, 0.15, 0.02], R: [0.07, 0.15, 0.02], hair: 0xd8b060 }); }
  { const g = folk(K, f, 0.14, 0.66, PI + 0.15, 0xd8a03a, { legs: 0x7a3a3a, hat: 'cap', hatColor: 0x7a3a3a, L: [-0.02, 0.1, 0.05], R: [0.02, 0.1, 0.05] }); g.ball(0.018, 0.045, 0.06, -0.018, 0xb8443a, false, 1, 1.2, 1); folk(K, f, 0.1, 0.765, PI - 0.05, 0x3a3a3c, { legs: 0x2a2a2e, step: 0.03, hat: 'cone', hatColor: 0x3a3a3c, L: [-0.042, 0.1, 0.05], R: [0.05, 0.13, 0.02] }); f.box(0.012, 0.02, 0.004, 0.14, 0.085, 0.712, 0xd8dce2); }
  // la marchande de pâtés, son éventaire fumant, le chien qui en a déjà un
  { const g = folk(K, f, 0.62, 0.5, -0.7, 0xc87a5a, { skirt: 0x8a4a3a, apron: WHITE, hair: 0x8a5a30, L: [-0.05, 0.13, 0.06], R: [0.05, 0.13, 0.06] }); g.shell('b', 0.056, 0.02, 0.046, 0, 0.176, 0, WHITE); g.box(0.15, 0.01, 0.08, 0, 0.118, 0.06, WOOD); for (let k = 0; k < 5; k++) g.shell('b', 0.028, 0.016, 0.026, -0.052 + (k % 3) * 0.05 + (k > 2 ? 0.024 : 0), 0.128, 0.042 + (k > 2 ? 0.034 : 0), 0xd8a050); K.smoke(...g.w(0, 0.16, 0.06), 3); }
  hound(f, 0.72, 0.66, 2.7, 0xb8885a); f.box(0.024, 0.014, 0.024, 0.643, 0.052, 0.623, 0xd8a050);
  // les musiciens au pied de l'estrade, sur leurs bottes de paille : tambour et cornemuse
  f.shell('b', 0.11, 0.06, 0.065, -0.82, 0, -0.03, 0xe0c060, false, 0, 0.2); f.box(0.09, 0.056, 0.05, -0.67, 0, -0.1, DARK);
  { const g = folk(K, f, -0.82, -0.03, 0.5, 0xb8443a, { y: 0.062, sit: true, legs: 0x3a5a9a, hat: 'cone', hatColor: GOLD, L: [-0.04, 0.11, 0.05], R: [0.045, 0.14, 0.05], work: { s: 1, amp: 0.45, freq: 1.8, axis: [1, 0, 0], tool: (h, w) => h.tube(w, [w[0] - 0.02, w[1] - 0.01, w[2] + 0.05], 0.004, WOOD, false, 3) } }); g.cyl(0.04, 0.04, 0.045, 8, 0, 0.06, 0.075, 0xe8dcc0); for (const y of [0.062, 0.1]) g.wall(0.042, 0.042, 0.008, 8, 0, y, 0.075, RED); }
  { const g = folk(K, f, -0.67, -0.1, 0.3, 0x6a8a4a, { y: 0.062, sit: true, legs: 0x7a4a7a, hat: 'brim', hatColor: 0x6a4a30, L: [-0.02, 0.13, 0.045], R: [0.03, 0.11, 0.05] }); g.ball(0.036, 0.03, 0.115, 0.036, 0x9a5a3a, false, 1, 0.8, 0.8); for (const [a, b] of [[0.06, 0.02], [0.05, -0.02]]) g.tube([0.04, 0.13, 0.03], [a + 0.03, 0.225, b], 0.004, DARK, false, 3); }
  // la roulotte de la troupe : bâche rayée, porte à marches, masques au mur ; l'âne mange le chapeau du dernier rang
  { const g = f.sub(-0.8, 0.44, 0); g.box(0.21, 0.13, 0.34, 0, 0.065, 0, WOOD); for (const y of [0.105, 0.15]) g.shell('tb', 0.214, 0.006, 0.344, 0, y, 0, DARK);
    for (let k = 0; k < 4; k++) g.add(new THREE.CylinderGeometry(0.118, 0.118, 0.092, 7, 1, true, -PI / 2, PI).rotateX(-PI / 2), 0, 0.195, -0.138 + k * 0.092, k % 2 ? YEL : RED); for (const s of [0, PI]) g.add(new THREE.CircleGeometry(0.114, 7, 0, PI).rotateY(s), 0, 0.195, s ? -0.182 : 0.182, 0xe8d6b0);
    for (const z of [-0.115, 0.115]) for (const s of [-1, 1]) wheel(g, s * 0.118, 0.05, z, 0.05, s, DARK, WOOD, 0.018);
    g.plate(0.09, 0.15, 0.008, 0, 0.072, 0.172, 0x3f5f9a); g.plate(0.044, 0.044, 0.005, 0, 0.16, 0.177, LIT, true); g.box(0.09, 0.03, 0.045, 0, 0, 0.225, WOOD); g.box(0.09, 0.058, 0.03, 0, 0, 0.192, WOOD); lantern(f.p, ...f.w(-0.73, 0.248, 0.635));
    const w = g.sub(0.107, 0, PI / 2); w.plate(0.075, 0.07, 0.005, 0.06, 0.11, 0, LIT, true); for (const s of [-1, 1]) w.plate(0.034, 0.08, 0.008, 0.06 + s * 0.056, 0.105, 0, RED); for (const [x, c] of [[-0.05, WHITE], [-0.11, GOLD]]) { w.ball(0.024, x, 0.145, 0.002, c, false, 0.85, 1.1, 0.35); for (const s of [-1, 1]) w.plate(0.007, 0.006, 0.003, x + s * 0.008, 0.15, 0.011, 0x2a2622); } }
  { const g = f.sub(-0.6, 0.79, 0); ass(g, 0x9a9088); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 8), 0.168, 0.14, 0, 0xe8d08a, false, 0.7); }
  folk(K, f, -0.385, 0.8, PI - 0.5, 0x4a7a7a, { legs: 0x5a4a3a, bald: true, L: [-0.05, 0.2, 0.0], R: [0.045, 0.2, 0.0], beard: [0x9a8a7a, 0.02] });
  keg(f, 0.86, 0, 0.36, 0.045, 0.1); keg(f, 0.86, 0, 0.56, 0.045, 0.1); f.box(0.1, 0.012, 0.3, 0.86, 0.1, 0.46, WOOD); for (const [z, y] of [[0.4, 0.112], [0.44, 0.112], [0.53, 0.112]]) f.cyl(0.012, 0.012, 0.026, 5, 0.85 + (z - 0.4) * 0.2, y, z, 0xc8a070);
  f.tube([0.56, 0.68, -0.675], [0.56, 0.98, -0.675], 0.008, DARK, false, 4); f.box(0.13, 0.075, 0.004, 0.628, 0.89, -0.675, TEAM_FLAG);
  // deux lanternes au bord de la scène, pour les soirs de représentation
  for (const s of [-1, 1]) { f.shell('tb', 0.014, 0.3, 0.014, s * 0.545, FLOOR, -0.255, DARK); f.shell('b', 0.036, 0.046, 0.036, s * 0.545, FLOOR + 0.3, -0.255, LIT, true); }
  tufts(f, [[-0.93, 0.8], [0.94, 0.7], [-0.94, 0.2], [-0.3, 0.88], [0.52, 0.89]]);
}

function far2(q: Parts, RED: number, YEL: number, WOOD: number, DARK: number, BEAST: number) {
  const f = new Lean(q), pop = [0x8a5a3a, 0x3a5a9a, 0xb8443a, 0x6a8a4a, 0xd8a03a, 0x7a4a7a];
  ground(f, 0, 0.18, 0.93, 0.68, 0xc9b48c, 21, -0.0025, 12); f.box(1.12, 0.14, 0.44, 0, 0, -0.46, WOOD); f.plate(1.1, 0.1, 0.004, 0, 0.01, -0.24, DARK);
  for (let k = 0; k < 11; k++) f.shell('tbrl', 0.104, 0.52, 0.01, -0.5 + k * 0.1, FLOOR, -0.67, k % 2 ? YEL : RED); f.box(0.5, 0.17, 0.016, 0.14, 0.68, -0.675, 0x2f4a86); for (const [x, c] of [[0.06, WHITE], [0.22, GOLD]]) f.add(new THREE.CircleGeometry(0.054, 6), x, 0.765, -0.665, c);
  f.box(0.31, 0.44, 0.31, -0.76, 0, -0.48, 0x2f4a86); f.ball(0.19, -0.75, 0.45, -0.46, 0xf2f6fc, false, 1.1, 0.4, 1.05); f.add(new THREE.CylinderGeometry(0.094, 0.094, 0.02, 9).rotateX(PI / 2), -0.76, 0.8, -0.59, 0xffd65a); blob(f, -0.78, -0.44, 0.5, WHITE);
  { const g = f.sub(0.77, -0.5, -0.1); g.add(new THREE.IcosahedronGeometry(1, 0).scale(0.23, 0.29, 0.19), 0, 0.3, 0, BEAST); g.add(new THREE.CircleGeometry(1, 8).scale(0.15, 0.165, 1), 0, 0.21, 0.165, 0xc8463a); g.add(new THREE.CircleGeometry(1, 7).scale(0.1, 0.11, 1), 0, 0.19, 0.17, 0xff7a2a, true); for (const s of [-1, 1]) { g.ball(0.055, s * 0.088, 0.475, 0.12, 0xffe05a, true); g.add(new THREE.ConeGeometry(0.03, 0.17, 4), s * 0.17, 0.58, 0, 0xe8dcc0, false, -s * 0.4); } g.box(0.12, 0.03, 0.26, 0, 0, 0.3, 0xe8606a); }
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) f.box(0.42, 0.05, 0.05, s * 0.32, 0, 0.06 + r * 0.17, WOOD);
  [[-0.44, 0.06], [-0.24, 0.06], [0.18, 0.06], [0.42, 0.06], [-0.24, 0.23], [0.22, 0.24], [0.44, 0.23], [-0.36, 0.4], [0.2, 0.4], [0.34, 0.4], [-0.6, 0.17], [-0.1, 0.66], [0.13, 0.7], [0.62, 0.5], [-0.385, 0.8], [-0.8, -0.03], [-0.67, -0.1], [0.66, -0.06]].forEach(([x, z], k) => blob(f, x, z, 0.05, k === 17 ? 0xc8382e : pop[k % 6]));
  blob(f, 0.19, -0.545, FLOOR + 0.03, 0x7a3a8a); blob(f, 0.335, -0.57, FLOOR + 0.03, 0xf0a0c0); f.cone(0.03, 0.2, 5, 0.18, 0.2, 0.08, 0xb07ad8);
  f.box(0.21, 0.13, 0.34, -0.8, 0.05, 0.44, WOOD); for (let k = 0; k < 4; k++) f.add(new THREE.CylinderGeometry(0.118, 0.118, 0.092, 5, 1, true, -PI / 2, PI).rotateX(-PI / 2), -0.8, 0.18, 0.302 + k * 0.092, k % 2 ? YEL : RED); f.add(new THREE.CircleGeometry(0.114, 5, 0, PI), -0.8, 0.18, 0.625, 0xe8d6b0);
  f.box(0.2, 0.1, 0.07, -0.6, 0.06, 0.79, 0x9a9088); f.box(0.1, 0.11, 0.3, 0.86, 0, 0.46, WOOD); f.box(0.13, 0.075, 0.01, 0.628, 0.89, -0.675, TEAM_FLAG); f.box(0.02, 0.3, 0.02, 0.56, 0.68, -0.675, DARK);
}

/* --------------------------------------------- Âge industriel : l'opéra --------------------------------------------- */
/** Petite danseuse en tutu, sur une pointe ; `leg` : où va l'autre pied, `arms` : les bras en couronne ou ouverts */
function rat(f: Lean, x: number, z: number, ry: number, leg: V3, arms = true, tutu = 0xf6eef2, k = 0.92) {
  const g = f.sub(x, z, ry, k), h = Math.round(x * 50) + 7, skin = SKIN[Math.floor(H(h, 1) * 3)], hair = [0x4a3426, 0x8a5a30, 0x2a2a2e, 0xd8b060][Math.floor(H(h, 4) * 4)];
  g.tube([0, 0, 0], [0, 0.092, 0], 0.0085, 0xf2c8c0, false, 4); g.tube([0, 0.088, 0], leg, 0.0085, 0xf2c8c0, false, 4);
  g.add(new THREE.ConeGeometry(0.056, 0.026, 9, 1, true), 0, 0.1, 0, tutu); g.shell('b', 0.036, 0.045, 0.026, 0, 0.105, 0, tutu); g.shell('tb', 0.028, 0.03, 0.028, 0, 0.154, 0, skin); g.shell('b', 0.031, 0.012, 0.031, 0, 0.18, 0, hair); g.box(0.015, 0.014, 0.015, 0, 0.19, -0.008, hair);
  for (const s of [-1, 1]) if (arms) { g.tube([s * 0.02, 0.144, 0], [s * 0.042, 0.188, 0.008], 0.0065, skin, false, 3); g.tube([s * 0.042, 0.188, 0.008], [s * 0.008, 0.222, 0.012], 0.0065, skin, false, 3); } else g.tube([s * 0.02, 0.144, 0], [s * 0.082, 0.15, 0.016], 0.0065, skin, false, 3);
}
/** Statue dorée debout : drapé, buste, tête, deux bras jusqu'aux mains ; rend son repère */
function gilt(f: Lean, x: number, y: number, z: number, ry: number, k: number, L: V3, R: V3, c = C.gold): Lean {
  const g = up(f, y).sub(x, z, ry, k); g.wall(0.024, 0.036, 0.085, 6, 0, 0, 0, c); g.shell('b', 0.05, 0.06, 0.032, 0, 0.08, 0, c); g.shell('b', 0.028, 0.036, 0.028, 0, 0.142, 0, c);
  for (const [s, h] of [[-1, L], [1, R]] as [number, V3][]) g.tube([s * 0.028, 0.13, 0], h, 0.009, c, false, 4); return g;
}
/** Croissant de lune en carton : son épaisseur, sa figure de profil */
function moon(f: Lean, x: number, y: number, z: number, r: number, c: number, rz: number, d = 0.02) {
  const s = new THREE.Shape(), n = 9; for (let k = 0; k <= n; k++) { const a = -2.1 + (k / n) * 4.2; if (k) s.lineTo(-Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(-Math.cos(a) * r, Math.sin(a) * r); }
  for (let k = n - 1; k > 0; k--) { const a = -1.75 + (k / n) * 3.5; s.lineTo(r * 0.36 - Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.86); }
  f.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), x, y, z, c, false, rz);
}

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ST = [0xeadfc8, 0xe0d2c4, 0xe6e2d6][v], COP = [0x6fb39a, 0x7a9ab4, 0x86b48a][v], CREAM = 0xf6eeda, DIM = dk(ST, 0.86), RED = 0xb8322c, zf = 0.36, y1 = 0.05;
  ground(f, 0, -0.02, 0.94, 0.92, 0xcbc2b0, 33, -0.0035, 20, 9); cobbles(f, -0.9, 0.9, 0.62, 0.9, 13, 3, 0xb8b0a0, 71, 0.3);
  // le socle, le perron et son tapis rouge
  f.box(1.46, y1, 1.24, 0, 0, -0.26, DIM); for (let k = 0; k < 4; k++) f.shell('bf', 1.06, y1 * (1 - k * 0.25), 0.055, 0, 0, zf + 0.027 + k * 0.055, k % 2 ? CREAM : ST);
  for (let k = 0; k < 4; k++) f.plate(0.17, 0.004, 0.055, 0, y1 * (1 - k * 0.25), zf + 0.027 + k * 0.055, RED); f.add(new THREE.PlaneGeometry(0.17, 0.2).rotateX(-PI / 2), 0, 0.002, 0.68, RED);
  // le corps de façade : cinq portes sous leurs arcades, la loggia à colonnes jumelées, l'attique
  f.box(1.0, 0.42, 0.3, 0, y1, zf - 0.21, ST); arcade(f, 0, y1, zf - 0.025, 5, 0.068, 0.053, 0.085, 0.175, 0.05, ST);
  for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.189; f.plate(0.13, 0.15, 0.004, x, y1, zf - 0.056, LIT, true); f.plate(0.004, 0.15, 0.006, x, y1, zf - 0.055, 0x7a5a30); f.plate(0.13, 0.005, 0.006, x, y1 + 0.082, zf - 0.055, 0x7a5a30); f.plate(0.076, 0.12, 0.004, x, 0.262, zf - 0.058, LIT, true); f.add(new THREE.CircleGeometry(0.038, 6, 0, PI), x, 0.382, zf - 0.055, LIT, true); f.plate(0.005, 0.15, 0.006, x, 0.262, zf - 0.056, CREAM); f.add(new THREE.CircleGeometry(0.022, 7), x + 0.0945, 0.185, zf + 0.002, C.gold); }
  f.box(1.02, 0.02, 0.09, 0, 0.225, zf - 0.03, CREAM); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const x = (k - 2.5) * 0.189 + s * 0.02; f.wall(0.011, 0.013, 0.15, 5, x, 0.258, zf - 0.015, 0xfaf4e6); f.plate(0.032, 0.014, 0.032, x, 0.245, zf - 0.015, CREAM); f.plate(0.032, 0.014, 0.032, x, 0.406, zf - 0.015, C.gold); }
  for (let k = 0; k < 5; k++) if (k !== 2) { f.plate(0.13, 0.008, 0.012, (k - 2) * 0.189, 0.283, zf, C.gold); for (let j = 0; j < 4; j++) f.plate(0.01, 0.04, 0.008, (k - 2) * 0.189 - 0.045 + j * 0.03, 0.244, zf, CREAM); }
  f.box(1.04, 0.03, 0.1, 0, 0.42, zf - 0.035, CREAM); f.box(1.0, 0.07, 0.05, 0, 0.45, zf - 0.035, ST); f.plate(1.04, 0.016, 0.07, 0, 0.516, zf - 0.03, C.gold);
  for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 0.189; f.add(new THREE.CircleGeometry(0.026, 7).scale(0.85, 1.1, 1), x, 0.484, zf - 0.007, k % 2 ? C.gold : WHITE); for (const s of [-1, 1]) f.add(new THREE.PlaneGeometry(0.011, 0.006), x + s * 0.009, 0.492, zf - 0.005, 0x2a2622, false, s * (k % 2 ? 0.5 : -0.5)); f.add(new THREE.CircleGeometry(0.011, 5, k % 2 ? 0 : PI, PI), x, k % 2 ? 0.467 : 0.478, zf - 0.0055, 0x2a2622); }
  // les deux pavillons : niche et statue, fronton cintré, muse dorée aux ailes ouvertes
  for (const s of [-1, 1]) {
    const x = s * 0.6; f.box(0.22, 0.48, 0.42, x, y1, zf - 0.18, ST); for (const d of [-0.088, 0.088]) { f.plate(0.03, 0.4, 0.012, x + d, y1, zf + 0.032, CREAM); f.plate(0.04, 0.02, 0.018, x + d, 0.43, zf + 0.032, C.gold); }
    f.plate(0.1, 0.15, 0.004, x, 0.07, zf + 0.031, dk(ST, 0.62)); f.add(new THREE.CircleGeometry(0.05, 7, 0, PI), x, 0.22, zf + 0.033, dk(ST, 0.62)); gilt(f, x, 0.07, zf + 0.045, 0, 0.75, [-0.02, 0.11, 0.03], [0.05, 0.17, 0.02], 0x6a8a7a);
    f.plate(0.09, 0.1, 0.005, x, 0.295, zf + 0.031, LIT, true); f.plate(0.11, 0.012, 0.012, x, 0.283, zf + 0.032, CREAM); f.plate(0.005, 0.1, 0.007, x, 0.295, zf + 0.032, CREAM);
    f.box(0.25, 0.026, 0.45, x, 0.45, zf - 0.18, CREAM); f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 8, 1, false, -PI / 2, PI).rotateX(-PI / 2), x, 0.53, zf + 0.02, CREAM);
    const g = gilt(f, x, 0.62, zf - 0.02, -s * 0.25, 1, [-0.05, 0.19, 0.03], [0.06, 0.12, 0.04]); for (const d of [-1, 1]) for (let k = 0; k < 2; k++) g.add(new THREE.BoxGeometry(0.03, 0.12 - k * 0.03, 0.008).translate(0, 0.05, 0), d * (0.025 + k * 0.012), 0.1, -0.024, k ? dk(C.gold, 0.9) : C.gold, false, -d * (0.55 + k * 0.5));
    if (s > 0) for (const z of [0.09, 0.26]) { const w = f.sub(x + 0.11, z, PI / 2); w.plate(0.07, 0.1, 0.005, 0, 0.11, 0, LIT, true); w.plate(0.07, 0.1, 0.005, 0, 0.295, 0, LIT, true); w.plate(0.09, 0.012, 0.01, 0, 0.282, 0, CREAM); w.plate(0.09, 0.012, 0.01, 0, 0.098, 0, CREAM); }
  }
  // la salle : le tambour à œils-de-bœuf, la coupole de cuivre, sa couronne et sa lanterne d'or
  const dz = -0.29; f.wall(0.4, 0.4, 0.3, 16, 0, 0.42, dz, ST); f.wall(0.42, 0.42, 0.024, 16, 0, 0.7, dz, CREAM); f.add(new THREE.SphereGeometry(0.41, 16, 5, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1), 0, 0.72, dz, COP);
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * PI * 2, g = f.sub(Math.sin(a) * 0.4, dz + Math.cos(a) * 0.4, a); if (Math.cos(a) > -0.3) { g.add(new THREE.CircleGeometry(0.038, 8), 0, 0.62, 0.0, C.gold); g.add(new THREE.CircleGeometry(0.027, 7), 0, 0.62, 0.004, LIT, true); } const q = (e: number): V3 => [Math.sin(a) * 0.417 * Math.cos(e), 0.72 + Math.sin(e) * 0.258, dz + Math.cos(a) * 0.417 * Math.cos(e)]; for (const e of [0, 0.42, 0.84]) f.tube(q(e), q(e + 0.42), 0.008, C.gold, false, 3); }
  f.cyl(0.07, 0.085, 0.03, 9, 0, 0.955, dz, C.gold); f.wall(0.045, 0.05, 0.06, 7, 0, 0.98, dz, LIT, true); f.cone(0.066, 0.07, 8, 0, 1.035, dz, C.gold);
  for (const s of [-1, 1]) { f.box(0.24, 0.36, 0.42, s * 0.44, y1, -0.26, ST); f.box(0.26, 0.022, 0.44, s * 0.44, 0.4, -0.26, CREAM); f.shell('bfd', 0.21, 0.02, 0.4, s * 0.44, 0.42, -0.26, COP); }
  { const w = f.sub(0.56, -0.26, PI / 2); for (const x of [-0.1, 0.1]) { w.plate(0.08, 0.13, 0.005, x, 0.13, 0, LIT, true); w.add(new THREE.CircleGeometry(0.04, 6, 0, PI), x, 0.26, 0.004, LIT, true); w.plate(0.005, 0.16, 0.007, x, 0.13, 0, CREAM); w.plate(0.1, 0.014, 0.014, x, 0.116, 0, CREAM); } w.plate(0.42, 0.014, 0.008, 0, 0.08, 0, CREAM); }
  stagehouse(f, K, ST, COP, CREAM); roofclass(f, K); parvis(f, K, RED);
  // la diva au balcon : la vitre fêlée derrière elle
  { const x = 0, z = zf + 0.035; f.box(0.2, 0.016, 0.09, x, 0.235, z, CREAM); for (let k = 0; k < 7; k++) f.plate(0.009, 0.036, 0.008, x - 0.084 + k * 0.028, 0.25, z + 0.038, CREAM); f.box(0.2, 0.01, 0.014, x, 0.285, z + 0.038, C.gold); for (const s of [-1, 1]) f.box(0.012, 0.01, 0.08, x + s * 0.094, 0.285, z, C.gold);
    const g = folk(K, f, x, z, 0, 0xc8283a, { y: 0.25, skirt: 0xc8283a, hair: 0x2a2024, long: true, L: [-0.085, 0.4, 0.03], R: [0.085, 0.42, 0.03], work: { s: 1, amp: 0.35, freq: 0.5, axis: [0, 0, 1] } }); g.wall(0.03, 0.06, 0.075, 9, 0, 0.25, 0, 0xc8283a); g.shell('b', 0.07, 0.034, 0.05, 0, 0.345, 0.008, 0xc8283a); g.box(0.012, 0.012, 0.004, 0, 0.397, 0.017, 0x5a1a1a); g.cone(0.022, 0.026, 5, 0, 0.432, 0, C.gold);
    for (const [a, b, c, d] of [[0, 0.33, 0.03, 0.375], [0, 0.33, -0.032, 0.36], [0, 0.33, 0.034, 0.3], [0, 0.33, -0.026, 0.285]]) f.tube([x + a, b, zf - 0.052], [x + c, d, zf - 0.052], 0.0022, 0x4a4a50, false, 3); }
  if (K.far) far3(K.far(), ST, COP, CREAM, RED);
}

/** La cage de scène : son fronton et l'Apollon à la lyre, le fantôme sur l'angle, la grande porte des décors, l'entrée des artistes */
function stagehouse(f: Lean, K: ModelKit, ST: number, COP: number, CREAM: number) {
  const z = -0.69, D = 0.38, W = 1.0, h = 0.84, xr = W / 2;
  f.shell('br', W, h, D, 0, 0, z, ST); f.shell('lb', 0.02, h - 0.38, D, xr - 0.01, 0.38, z, ST); for (const s of [-1, 1]) f.shell('b', 0.02, 0.38, 0.06, xr - 0.01, 0, z + s * 0.16, ST);
  f.box(W + 0.05, 0.03, D + 0.05, 0, h, z, CREAM); f.sub(0, z, PI / 2).gable(D + 0.02, 0.19, W + 0.02, 0, h + 0.03, 0, ST);
  for (const s of [-1, 1]) { const a = Math.atan2(0.19, 0.51), L = Math.hypot(0.19, 0.51) + 0.03; f.add(new THREE.BoxGeometry(L, 0.018, D + 0.07), s * 0.262, h + 0.128, z, COP, false, -s * a); for (let k = 0; k < 3; k++) f.add(new THREE.BoxGeometry(L, 0.012, 0.012), s * 0.264, h + 0.141, z - 0.13 + k * 0.13, dk(COP, 0.82), false, -s * a); }
  f.add(new THREE.CircleGeometry(0.055, 9), 0, h + 0.115, z + 0.202, C.gold); f.add(new THREE.CircleGeometry(0.04, 8), 0, h + 0.115, z + 0.204, 0x3a5a8a);
  // l'Apollon, la lyre à bout de bras
  f.box(0.08, 0.05, 0.08, 0, h + 0.2, z + 0.15, CREAM); { const g = gilt(f, 0, h + 0.25, z + 0.15, 0, 1.15, [-0.03, 0.225, 0.01], [0.03, 0.225, 0.01]); g.add(new THREE.TorusGeometry(0.036, 0.006, 3, 7, PI).rotateZ(PI), 0, 0.27, 0.01, C.gold); for (const s of [-1, 1]) g.box(0.008, 0.045, 0.008, s * 0.036, 0.265, 0.01, C.gold); g.box(0.09, 0.008, 0.008, 0, 0.3, 0.01, C.gold); for (const x of [-0.013, 0.013]) g.box(0.003, 0.065, 0.003, x, 0.236, 0.01, C.gold); }
  // le fantôme sur l'angle du toit : son demi-masque, sa rose, sa cape qui claque
  { const x = 0.5, zz = z + 0.17, y = h + 0.03; f.box(0.09, 0.05, 0.09, x, y, zz, CREAM); const g = folk(K, f, x, zz, 0.55, 0x1e1e24, { y: y + 0.05, legs: 0x1a1a1e, hair: 0x1a1a1e, L: [-0.045, y + 0.11, 0.0], R: [0.04, y + 0.17, 0.05] }); tall(g, y + 0.23, 0x1a1a1e); g.box(0.018, 0.03, 0.006, -0.008, y + 0.192, 0.0175, WHITE); g.ball(0.013, 0.044, y + 0.195, 0.054, 0xd8283a); g.box(0.004, 0.035, 0.004, 0.042, y + 0.155, 0.054, 0x3f7a3a);
    const pv = g.w(0, y + 0.185, -0.02), c = g.on(K.sway(pv, [1, 0, 0], 0.4, 1.1), pv); c.add(new THREE.BoxGeometry(0.075, 0.15, 0.006).translate(0, -0.075, 0), 0, y + 0.185, -0.024, 0x1a1a20, false, 0, 0.35); c.add(new THREE.BoxGeometry(0.066, 0.14, 0.004).translate(0, -0.072, 0), 0, y + 0.184, -0.0285, 0xa8202c, false, 0, 0.35); g.box(0.075, 0.014, 0.045, 0, y + 0.182, -0.002, 0x1a1a20); }
  gilt(f, -0.5, h + 0.03, z + 0.17, -0.2, 1.1, [-0.05, 0.16, 0.03], [0.045, 0.21, 0.02]);
  // la porte des décors, ouverte sur la scène : le couchant de toile peinte, le rocher, deux danseuses
  f.box(0.3, 0.02, 0.26, xr - 0.16, 0.02, z, 0x8a5c3a); { const w = f.sub(xr - 0.3, z, PI / 2); w.plate(0.26, 0.36, 0.004, 0, 0.03, 0, 0xffa85a, true); w.add(new THREE.CircleGeometry(0.05, 9), 0.05, 0.2, 0.006, 0xffe88a, true); w.add(new THREE.CircleGeometry(0.1, 5, 0, PI), -0.05, 0.04, 0.008, 0x5a4a7a); w.add(new THREE.CircleGeometry(0.075, 4, 0, PI), 0.08, 0.04, 0.01, 0x4a3a66); }
  f.box(0.018, 0.37, 0.13, xr + 0.055, 0.012, z - 0.19, 0x3f6a4a, false, 0, -0.5); f.shell('lb', 0.012, 0.03, 0.3, xr + 0.006, 0.38, z, C.gold); rat(up(f, 0.04), xr - 0.09, z + 0.05, 1.2, [0.085, 0.15, -0.02], true, 0xd8ecf8, 0.95); rat(up(f, 0.04), xr - 0.12, z - 0.06, 1.9, [-0.02, 0.05, 0.03], false, 0xd8ecf8, 0.95);
  // derrière : les fenêtres des loges, l'entrée des artistes et ses deux admirateurs en rang
  for (let k = 0; k < 4; k++) for (const y of [0.32, 0.56]) backWin(f, -0.36 + k * 0.24, y, z - D / 2, 0.08, 0.13, CREAM); backPlate(f, 0.12, 0.18, 0.1, 0.02, z - D / 2, 0x3f6a4a); backPlate(f, 0.16, 0.022, 0.1, 0.21, z - D / 2, C.gold); f.box(0.04, 0.05, 0.04, 0.2, 0.16, z - D / 2 - 0.025, LIT, true);
  [[-0.03, 0x4a3a5a, 0xf28aa8], [-0.15, 0x2c4a3e, 0xd8283a]].forEach(([x, c, b]) => { const g = folk(K, f, x, -0.945, 1.45, c, { legs: 0x2a2a2e, R: [0.02, 0.13, 0.05], L: [-0.02, 0.12, 0.05] }); g.ball(0.024, 0.004, 0.155, 0.058, b); });
}

/** La classe de danse sur le toit : quatre petites danseuses, l'une qui se trompe de jambe, le maître et sa canne, le piano */
function roofclass(f0: Lean, K: ModelKit) {
  const f = up(f0, 0.472), z = 0.2; f.box(0.98, 0.006, 0.21, 0, 0, 0.21, 0xa87a50);
  for (let k = 0; k < 4; k++) rat(f, -0.42 + k * 0.125, z + 0.02, 0.25, k === 2 ? [-0.085, 0.13, 0.0] : [0.09, 0.15, 0.0], k !== 2);
  const m = folk(K, f, 0.09, z + 0.03, -1.35, 0x2a2a34, { legs: 0x5a5a64, bald: true, beard: [0xc8c0b4, 0.014, 0.036], L: [-0.055, 0.15, 0.03], R: [0.042, 0.1, 0.045], work: { s: 1, amp: 0.25, freq: 0.9, axis: [1, 0, 0], tool: (h, w) => h.box(0.006, 0.12, 0.006, w[0], w[1] - 0.09, w[2], C.darkwood) } }); m.box(0.02, 0.012, 0.004, 0, 0.115, 0.019, 0xd8283a);
  { const g = f.sub(0.29, z + 0.01, -0.5); g.box(0.15, 0.115, 0.05, 0, 0, 0, 0x5a3420); g.box(0.16, 0.01, 0.06, 0, 0.115, 0, 0x4a2a1a); g.box(0.14, 0.014, 0.04, 0, 0.062, 0.042, 0x5a3420); g.plate(0.13, 0.006, 0.03, 0, 0.076, 0.044, WHITE); for (let k = 0; k < 5; k++) g.plate(0.008, 0.004, 0.018, -0.05 + k * 0.025, 0.082, 0.038, 0x1e1e22); g.box(0.06, 0.04, 0.004, 0, 0.125, 0.012, WHITE);
    folk(K, g, 0, 0.115, PI, 0x7a4a7a, { y: 0.045, sit: true, skirt: 0x5a3458, hair: 0xb8b0a8, L: [-0.03, 0.09, 0.055], R: [0.03, 0.09, 0.055], work: { s: 1, amp: 0.2, freq: 2, axis: [1, 0, 0] } }); g.box(0.05, 0.044, 0.04, 0, 0, 0.12, 0x4a2a1a); }
  // la ruche du toit de l'opéra
  for (const x of [0.44]) { f.wall(0.024, 0.032, 0.03, 7, x, 0, 0.17, 0xe0b85a); f.add(new THREE.SphereGeometry(0.026, 7, 3, 0, PI * 2, 0, PI / 2), x, 0.03, 0.17, 0xc89a40); f.box(0.012, 0.012, 0.006, x, 0.004, 0.199, 0x2a2018); }
}

/** La place : le fiacre et la traîne, les couples du perron, le monsieur aux oreilles bouchées, le contrebassiste en retard, la lune qu'on décharge */
function parvis(f: Lean, K: ModelKit, RED: number) {
  // les candélabres au pied du perron
  for (const s of [-1, 1]) { const x = s * 0.63, z = 0.55; f.box(0.09, 0.07, 0.09, x, 0, z, 0xe8e0d0); f.wall(0.016, 0.04, 0.05, 6, x, 0.07, z, C.gold); f.wall(0.009, 0.016, 0.18, 5, x, 0.12, z, C.gold); f.box(0.12, 0.009, 0.009, x, 0.262, z, C.gold); for (const [d, y] of [[-0.058, 0.295], [0, 0.325], [0.058, 0.295]]) f.add(new THREE.OctahedronGeometry(0.027, 0), x + d, y, z, 0xffeec0, true); }
  // le fiacre, son cheval et son cocher ; la dame en descend, sa traîne n'en finit pas, le page la porte encore dedans
  { const g = f.sub(-0.62, 0.79, 0.12), B = 0x2c4a3e; ass(g.sub(0.21, 0, 0), 0xe8e2d8, 0.02, 0xc8b8ac); g.box(0.15, 0.075, 0.1, -0.05, 0.05, 0, B); g.box(0.13, 0.06, 0.095, -0.055, 0.125, 0, dk(B, 0.8)); g.box(0.16, 0.012, 0.115, -0.055, 0.185, 0, 0x1e1e22); g.plate(0.05, 0.045, 0.005, -0.055, 0.132, 0.047, LIT, true); g.box(0.045, 0.05, 0.09, 0.055, 0.05, 0, B); for (const s of [-1, 1]) g.tube([0.06, 0.075, s * 0.034], [0.25, 0.085, s * 0.034], 0.004, C.darkwood, false, 3);
    for (const [x, r] of [[-0.09, 0.05], [0.04, 0.036]]) for (const s of [-1, 1]) wheel(g.sub(x, 0, -PI / 2), s * 0.06, r, 0, r, s, 0x2a2a2e, GOLD, 0.012); g.box(0.022, 0.03, 0.022, 0.0, 0.13, 0.058, LIT, true);
    folk(K, g, 0.055, 0, PI / 2, 0x3a3a48, { y: 0.1, sit: true, L: [-0.02, 0.14, 0.05], R: [0.03, 0.15, 0.05], beard: [0x8a5a30, 0.016] }); tall(up(g, 0.1).sub(0.055, 0, PI / 2), 0.122); }
  { const g = folk(K, f, -0.3, 0.71, 0.75 + PI / 2, 0xe8c8e0, { skirt: 0xd8a0c8, hair: 0xd8b060, long: true, L: [-0.045, 0.1, 0.02], R: [0.05, 0.13, 0.03] }); g.wall(0.028, 0.055, 0.075, 8, 0, 0, 0, 0xd8a0c8); g.add(new THREE.BoxGeometry(0.07, 0.01, 0.24), 0, 0.02, -0.15, 0xe0b0d0, false, 0, 0.12); g.cone(0.008, 0.045, 3, 0.012, 0.185, 0, WHITE); }
  // sur le perron : deux couples qui montent, l'huissier en livrée ; sous le balcon, celui qui se bouche les oreilles
  const y = [0.038, 0.013]; for (const [x, z, k, c, d] of [[-0.3, 0.46, 0, 0x1e1e24, 0x3a6a9a], [0.34, 0.52, 1, 0x2a2a34, 0xe8b84a]]) { tall(folk(K, f, x, z, PI + 0.2, c, { y: y[k], legs: 0x1e1e22, step: 0.03, R: [0.05, y[k] + 0.12, 0.02] }), y[k] + 0.18); const g = folk(K, f, x + 0.085, z, PI, d, { y: y[k], skirt: d, hair: 0x8a5a30, long: true, L: [-0.045, y[k] + 0.12, 0.02] }); g.wall(0.028, 0.052, 0.074, 7, 0, y[k], 0, d); }
  { folk(K, f, 0.11, 0.56, PI - 0.15, 0x3a3a44, { legs: 0x6a6a72, bald: true, beard: [0x9a9088, 0.014, 0.04], L: [-0.022, 0.163, 0.012], R: [0.022, 0.163, 0.012] }); tall(f.sub(0.17, 0.62), 0.004); }
  { const g = f.sub(-0.09, 0.66, 1.9), c = 0xf0ece4; g.add(new THREE.BoxGeometry(0.03, 0.06, 0.026), -0.004, 0.034, 0, c, false, 0.4); g.box(0.012, 0.045, 0.022, 0.016, 0, 0, c); g.add(new THREE.BoxGeometry(0.036, 0.018, 0.018), 0.02, 0.082, 0, c, false, 1.0); g.box(0.008, 0.02, 0.02, -0.002, 0.066, 0, 0x3a2a24); g.box(0.03, 0.007, 0.007, -0.03, 0.006, 0, c); }
  folk(K, f, -0.12, 0.415, 0.3, RED, { y: 0.05, legs: 0x2a2a34, hat: 'cap', hatColor: RED, L: [-0.04, 0.13, 0.04], hair: 0x2a2024 });
  // le contrebassiste en retard, l'étui plus grand que lui
  { const g = folk(K, f, 0.47, 0.76, -2.2, 0x2a2a34, { step: 0.065, legs: 0x1e1e22, hair: 0xc8602a, L: [-0.045, 0.14, 0.06], R: [0.03, 0.17, -0.02] }), D = 0x6a3a22; for (const [yy, r] of [[0.075, 0.056], [0.16, 0.042]]) g.add(new THREE.CylinderGeometry(r, r, 0.04, 8).rotateX(PI / 2), 0, yy, -0.052, D, false, 0.12); g.add(new THREE.BoxGeometry(0.026, 0.12, 0.03), -0.018, 0.24, -0.052, D, false, 0.12); }
  // la colonne d'affiches et le gamin qui en décolle une
  { const x = 0.84, z = 0.72, G = 0x3f6a4a; f.wall(0.055, 0.055, 0.25, 9, x, 0, z, 0xf2e2b8); f.wall(0.06, 0.062, 0.035, 9, x, 0, z, G); f.cyl(0.066, 0.06, 0.02, 9, x, 0.25, z, G); f.cone(0.055, 0.05, 9, x, 0.27, z, G); for (const [a, c, h] of [[0.2, 0xd8483a, 0.1], [1.2, 0x3a5a9a, 0.13], [-0.9, 0xe8a83a, 0.11], [2.3, 0x7a4a7a, 0.1]]) { const g = f.sub(x, z, a); g.plate(0.06, h, 0.004, 0, 0.075, 0.056, c); g.add(new THREE.CircleGeometry(0.016, 6), 0, 0.085 + h * 0.55, 0.059, 0xf6eeda); } }
  // on décharge la lune : deux machinistes, la charrette de décors, la walkyrie qui goûte sur sa caisse
  { const x = 0.82, z = -0.12, g = f.sub(x, z, 1.35); moon(g, 0, 0.2, 0, 0.13, 0xf6d86a, 0.35, 0.022); g.box(0.013, 0.013, 0.026, -0.052, 0.225, 0, 0x4a3a20); g.add(new THREE.BoxGeometry(0.03, 0.008, 0.026), -0.04, 0.17, 0, 0xb8443a, false, 0.5);
    folk(K, g, -0.12, -0.03, 0.5, 0x5a7a9a, { legs: 0x3a3a48, step: 0.035, hat: 'cap', L: [-0.03, 0.16, 0.05], R: [0.045, 0.19, 0.03] }); folk(K, g, 0.12, -0.02, -0.9, 0x8a5a3a, { legs: 0x3a3a48, step: 0.035, L: [-0.04, 0.12, 0.04], R: [0.02, 0.1, 0.05], hair: 0x8a5a30 }); }
  { const g = f.sub(0.84, 0.25, PI / 2); g.box(0.26, 0.02, 0.13, 0, 0.06, 0, C.wood); for (const s of [-1, 1]) wheel(g.sub(0.02, 0, -PI / 2), s * 0.075, 0.05, 0, 0.05, s, C.darkwood, C.wood, 0.014); for (const s of [-1, 1]) g.tube([0.13, 0.07, s * 0.045], [0.24, 0.02, s * 0.045], 0.006, C.darkwood, false, 4);
    { const w = new THREE.Shape(); w.moveTo(-0.12, 0); for (let k = 0; k <= 8; k++) w.lineTo(-0.12 + k * 0.03, 0.07 + (k % 2) * 0.035); w.lineTo(0.12, 0); g.add(new THREE.ShapeGeometry(w), 0, 0.08, -0.01, 0x3a7ab8); g.add(new THREE.ShapeGeometry(w).rotateY(PI), 0, 0.08, -0.012, C.wood); }
    g.cyl(0.007, 0.007, 0.1, 4, 0.05, 0.08, 0.045, C.darkwood); g.cone(0.045, 0.13, 6, 0.05, 0.14, 0.045, 0x3f7a4a); }
  { const x = 0.77, z = -0.52; f.box(0.09, 0.055, 0.07, x, 0, z - 0.015, C.wood); const g = folk(K, f, x, z, 0.6, 0xb8bec6, { y: 0.055, sit: true, skirt: WHITE, hair: 0xe8c86a, long: true, L: [-0.03, 0.115, 0.05], R: [0.022, 0.155, 0.04], work: { s: 1, amp: 0.25, freq: 0.5, axis: [1, 0, 0], tool: (h, w) => h.tube([w[0] - 0.03, w[1] + 0.012, w[2]], [w[0] + 0.035, w[1] + 0.012, w[2]], 0.011, 0xe0a850, false, 5) } });
    g.cup(0.012, 0.022, 0.022, 7, 0, 0.17, 0, 0xc8ccd4); for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.009, 0.045, 5, 1, true).translate(0, 0.02, 0), s * 0.02, 0.178, 0, 0xf2e8d0, false, -s * 0.55); g.box(0.012, 0.075, 0.012, s * 0.026, 0.085, 0.016, 0xe8c86a); } f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10).rotateX(PI / 2 - 0.25), x + 0.075, 0.048, z + 0.02, C.gold); f.box(0.006, 0.26, 0.006, x + 0.12, 0, z - 0.05, C.wood); f.cone(0.012, 0.035, 4, x + 0.12, 0.26, z - 0.05, 0xc8ccd4); }
}

function far3(q: Parts, ST: number, COP: number, CREAM: number, RED: number) {
  const f = new Lean(q), zf = 0.36; ground(f, 0, -0.02, 0.94, 0.92, 0xcbc2b0, 33, -0.0025, 12, 9);
  f.box(1.0, 0.51, 0.36, 0, 0, zf - 0.19, ST); for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.189; f.plate(0.12, 0.13, 0.004, x, 0.05, zf - 0.01, LIT, true); f.plate(0.08, 0.13, 0.004, x, 0.265, zf - 0.01, LIT, true); } f.plate(1.02, 0.02, 0.02, 0, 0.225, zf - 0.01, CREAM); f.plate(1.02, 0.03, 0.02, 0, 0.42, zf - 0.01, CREAM); f.plate(1.02, 0.018, 0.02, 0, 0.51, zf - 0.01, C.gold);
  for (let k = 0; k < 6; k++) f.plate(0.05, 0.16, 0.012, (k - 2.5) * 0.189, 0.25, zf - 0.008, 0xfaf4e6); f.box(1.06, 0.03, 0.2, 0, 0, 0.46, CREAM); f.plate(0.17, 0.034, 0.22, 0, 0, 0.48, RED); f.box(0.12, 0.14, 0.08, 0, 0.24, 0.4, 0xc8283a); f.box(0.035, 0.045, 0.035, 0, 0.38, 0.4, 0xe8b894);
  for (const s of [-1, 1]) { f.box(0.22, 0.52, 0.42, s * 0.6, 0, zf - 0.18, ST); f.box(0.25, 0.03, 0.45, s * 0.6, 0.45, zf - 0.18, CREAM); f.cone(0.05, 0.26, 5, s * 0.6, 0.53, zf - 0.02, C.gold); f.box(0.24, 0.42, 0.42, s * 0.44, 0, -0.26, ST); f.shell('rlfdb', 0.22, 0.02, 0.4, s * 0.44, 0.405, -0.26, COP); f.plate(0.08, 0.12, 0.004, s * 0.6, 0.29, zf + 0.03, LIT, true); f.cone(0.035, 0.26, 5, s * 0.63, 0, 0.55, C.gold); f.ball(0.045, s * 0.63, 0.3, 0.55, 0xffeec0, true); }
  f.wall(0.4, 0.4, 0.3, 11, 0, 0.42, -0.29, ST); f.add(new THREE.SphereGeometry(0.42, 11, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1), 0, 0.71, -0.29, COP); f.cone(0.08, 0.15, 6, 0, 0.955, -0.29, C.gold);
  f.box(1.0, 0.87, 0.38, 0, 0, -0.69, ST); f.sub(0, -0.69, PI / 2).gable(0.42, 0.21, 1.06, 0, 0.87, 0, COP); f.shell('ltbfd', 0.01, 0.34, 0.24, 0.5, 0.03, -0.69, 0xffa85a, true); for (const x of [-0.1, 0.1]) f.shell('ltbfd', 0.006, 0.16, 0.08, 0.561, 0.13, -0.26 - x, LIT, true);
  f.cone(0.05, 0.36, 5, 0, 1.05, -0.54, C.gold); f.cone(0.04, 0.22, 5, -0.5, 0.87, -0.52, C.gold); f.box(0.07, 0.24, 0.06, 0.5, 0.87, -0.52, 0x1a1a20); f.box(0.98, 0.012, 0.2, 0, 0.51, 0.21, 0xa87a50);
  for (let k = 0; k < 4; k++) f.cone(0.055, 0.17, 5, -0.42 + k * 0.125, 0.5, 0.22, 0xf6eef2); f.box(0.15, 0.12, 0.06, 0.29, 0.52, 0.21, 0x5a3420); blob(f, 0.09, 0.23, 0.55, 0x2a2a34);
  f.box(0.16, 0.16, 0.11, -0.67, 0.03, 0.79, 0x2c4a3e); f.box(0.2, 0.12, 0.07, -0.42, 0.05, 0.76, 0xe8e2d8); moon(f.sub(0.82, -0.12, 1.35), 0, 0.2, 0, 0.13, 0xf6d86a, 0.35, 0.02); f.wall(0.055, 0.06, 0.28, 6, 0.84, 0, 0.72, 0x3f6a4a); f.box(0.13, 0.1, 0.26, 0.84, 0.05, 0.25, 0x4a8ac0);
  [[-0.3, 0.46, 0x1e1e24], [-0.215, 0.46, 0x3a6a9a], [0.34, 0.52, 0x2a2a34], [0.425, 0.52, 0xe8b84a], [0.11, 0.56, 0x3a3a44], [-0.3, 0.71, 0xd8a0c8], [0.47, 0.76, 0x6a3a22], [0.77, -0.52, 0xb8bec6], [0.8, 0.0, 0x5a7a9a], [0.85, -0.24, 0x8a5a3a]].forEach(([x, z, c]) => blob(f, x, z, 0.06, c));
}

/* ---------------------------------------- Époque moderne : la salle de spectacle ---------------------------------------- */
/** Un pan du rideau géant, du bord (x = `xo`) au milieu : relevé à la hauteur `tie` par son embrasse, plissé, d'un ton sur deux */
function drape(f: Lean, s: number, xo: number, tie: number, y0: number, h: number, z: number, c: number) {
  const N = 11, M = 5, inner = (u: number) => (u >= tie ? 0.47 - 0.46 * Math.pow((u - tie) / (1 - tie), 1.7) : 0.47 - 0.07 * (1 - u / tie));
  const P = (i: number, j: number): V3 => { const u = j / M, t = i / N; return [s * (xo + (inner(u) - xo) * t), y0 + u * h, z + (i % 2 ? 0.026 : 0) + (u > tie ? 0.02 : 0) * (1 - Math.abs(u - 0.6))]; };
  for (const odd of [0, 1]) {
    const pos: number[] = []; for (let i = odd; i < N; i += 2) for (let j = 0; j < M; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); if (s < 0) pos.push(...a, ...b, ...e, ...a, ...e, ...d); else pos.push(...a, ...e, ...b, ...a, ...d, ...e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.add(g, 0, 0, 0, odd ? dk(c, 0.8) : c);
  }
}
/** Lettres vues de devant, de derrière et de dessus */
class Slim extends Lean { box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, glow: Glow = false, rz = 0, ry = 0) { this.shell('rlb', w, h, d, x, y, z, color, glow, rz, ry); } }
/** Photographe : l'appareil à l'œil, son éclair ; `up0` : la hauteur de ses pieds */
function snapper(f: Lean, K: ModelKit, x: number, z: number, ry: number, c: number, y = 0, flash = true) {
  const g = folk(K, f, x, z, ry, c, { y, legs: 0x2a2a30, L: [-0.022, y + 0.155, 0.045], R: [0.022, y + 0.155, 0.045], step: 0.02 }); g.box(0.034, 0.024, 0.02, 0, y + 0.15, 0.04, 0x1e1e22); g.box(0.016, 0.016, 0.02, 0, y + 0.153, 0.058, 0x3a3a40); if (flash) g.add(star(4, 0.034, 0.012), 0, y + 0.195, 0.052, 0xffffff, true); return g;
}

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), RED = [0xc4242c, 0x7a2a9a, 0x1f5fa8][v], WALL = [0x4c5262, 0x524c60, 0x485a64][v], TRIM = 0xe8ecf0, FUR = [0x4a4652, 0x54483e, 0x4a4652][v], zc = 0.17;
  f.add(new THREE.PlaneGeometry(1.88, 1.84).rotateX(-PI / 2), 0, -0.0035, 0, 0xb4b6bc); paving(f, -0.93, 0.9, 0.44, 0.91, 13, 4, 0xc6c8ce, 47);
  // la salle, son toit technique ; la cage de scène
  f.box(1.38, 0.54, 0.72, 0, 0, -0.2, WALL); f.box(1.42, 0.03, 0.76, 0, 0.54, -0.2, TRIM); f.box(1.34, 0.008, 0.68, 0, 0.571, -0.2, 0x8a8e98); for (let k = 0; k < 7; k++) f.shell('lbd', 0.008, 0.54, 0.012, 0.692, 0, -0.5 + k * 0.1, dk(WALL, 0.8));
  f.box(0.72, 0.64, 0.36, 0, 0, -0.73, dk(WALL, 0.85)); f.box(0.75, 0.025, 0.39, 0, 0.64, -0.73, TRIM); for (let k = 0; k < 6; k++) f.shell('tb', 0.008, 0.64, 0.364, -0.3 + k * 0.12, 0, -0.73, dk(WALL, 0.7));
  // le foyer vitré, le lustre, l'escalier rouge ; les deux pans du rideau, leurs embrasses, le lambrequin à franges
  f.box(1.38, 0.035, 0.3, 0, 0, 0.29, WHITE); f.box(1.1, 0.017, 0.07, 0, 0, 0.47, WHITE); f.plate(1.1, 0.5, 0.004, 0, 0.035, 0.162, 0xffe6b0, true); for (let k = 0; k < 8; k++) f.plate(0.008, 0.5, 0.006, -0.49 + k * 0.14, 0.035, 0.163, 0x8a6a3a); f.plate(1.1, 0.01, 0.007, 0, 0.19, 0.163, 0x8a6a3a);
  for (let k = 0; k < 4; k++) f.plate(0.3 - k * 0.04, 0.034, 0.02 - k * 0.004, 0, 0.035 + k * 0.034, 0.17, k % 2 ? RED : dk(RED, 0.75));
  f.wall(0.055, 0.02, 0.03, 7, 0, 0.37, 0.215, GOLD); f.add(new THREE.OctahedronGeometry(0.036, 0), 0, 0.35, 0.215, 0xfff4d0, true); f.box(0.004, 0.14, 0.004, 0, 0.4, 0.215, GOLD); for (let k = 0; k < 6; k++) f.box(0.012, 0.018, 0.012, Math.sin(k * 1.047) * 0.05, 0.4, 0.215 + Math.cos(k * 1.047) * 0.05, 0xfff4d0, true);
  for (const s of [-1, 1]) { drape(f, s, 0.725, 0.36, 0.035, 0.52, zc, RED); f.box(0.26, 0.034, 0.05, s * 0.595, 0.2, zc + 0.022, GOLD, false, s * 0.12); f.cone(0.024, 0.06, 6, s * 0.47, 0.12, zc + 0.05, GOLD); f.ball(0.016, s * 0.47, 0.19, zc + 0.05, GOLD); f.box(0.05, 0.6, 0.12, s * 0.745, 0, zc - 0.01, GOLD); f.ball(0.036, s * 0.745, 0.67, zc, GOLD); }
  for (let k = 0; k < 7; k++) { f.add(new THREE.CylinderGeometry(0.106, 0.106, 0.03, 7, 1, false, -PI / 2, PI).rotateX(PI / 2), -0.63 + k * 0.21, 0.565, zc + 0.05, k % 2 ? dk(RED, 0.82) : RED); f.add(new THREE.RingGeometry(0.096, 0.11, 7, 1, PI, PI), -0.63 + k * 0.21, 0.565, zc + 0.067, GOLD); }
  f.box(1.56, 0.05, 0.14, 0, 0.56, zc + 0.01, 0x26262c); for (let k = 0; k < 15; k++) f.shell('bd', 0.022, 0.022, 0.014, -0.7 + k * 0.1, 0.574, zc + 0.086, 0xffe08a, true);
  // les lettres du fronton et leur charpente
  neonWord(new Slim(f.p), 'BRAVO', 0, 0.625, zc + 0.03, 2.3, 0xffd24a, 0xffd24a); for (const x of [-0.5, -0.17, 0.17, 0.5]) f.tube([x, 0.6, -0.02], [x, 0.76, zc + 0.01], 0.006, IRON, false, 3); f.box(1.06, 0.012, 0.012, 0, 0.72, zc + 0.008, IRON);
  gorilla(f, K, FUR); roof4(f, K, RED); side4(f, K, RED, FUR); premiere(f, K, RED);
  if (K.far) far4(K.far(), RED, WALL, TRIM, FUR);
}

/** Le gorille gonflable, assis au bord de la cage de scène, sa vedette au poing ; le petit avion lui tourne autour */
function gorilla(f0: Lean, K: ModelKit, FUR: number) {
  const f = up(f0, 0.665).sub(0.02, -0.6, 0.35), D = dk(FUR, 0.8), SK = 0xa8988c;
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.14, 0.155, 0.115), 0, 0.15, -0.03, FUR); f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.095, 0.1, 0.05), 0, 0.145, 0.05, SK);
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.082, 0.085, 0.078), 0, 0.335, 0.02, FUR); f.ball(0.056, 0, 0.312, 0.075, SK, false, 1.15, 0.8, 0.8); f.box(0.12, 0.022, 0.03, 0, 0.36, 0.082, D);
  for (const s of [-1, 1]) { f.box(0.026, 0.026, 0.012, s * 0.03, 0.335, 0.092, 0xffffff, true); f.box(0.012, 0.014, 0.006, s * 0.026, 0.34, 0.1, 0x1a1a1e); f.box(0.01, 0.008, 0.006, s * 0.014, 0.314, 0.119, 0x2a2220); f.ball(0.022, s * 0.085, 0.34, 0.01, SK); f.box(0.014, 0.018, 0.008, s * 0.012, 0.283, 0.115, 0xffffff); }
  f.box(0.05, 0.012, 0.008, 0, 0.283, 0.113, 0x6a2a2a); for (const s of [-1, 1]) f.add(new THREE.ConeGeometry(0.026, 0.05, 4).rotateZ(s * PI / 2), s * 0.028, 0.243, 0.072, 0xd8283a); f.ball(0.014, 0, 0.243, 0.078, 0xd8283a);
  { const h = up(f, 0.4).sub(0.012, 0.015, 0); h.add(new THREE.CylinderGeometry(0.052, 0.048, 0.07, 8).translate(0, 0.035, 0), 0, 0, 0, 0x26262c, false, -0.16); h.add(new THREE.CylinderGeometry(0.082, 0.082, 0.008, 9), 0, 0.002, 0, 0x26262c, false, -0.16); }
  // les jambes qui pendent, la main gauche qui cherche l'avion
  for (const s of [-1, 1]) { limb(f, [s * 0.08, 0.06, 0.03], [s * 0.1, 0.05, 0.17], 0.052, 0.046, FUR, 6); limb(f, [s * 0.1, 0.075, 0.17], [s * 0.11, -0.1, 0.19], 0.048, 0.034, FUR, 6); f.box(0.055, 0.028, 0.1, s * 0.112, -0.13, 0.215, SK); }
  limb(f, [-0.11, 0.24, -0.01], [-0.23, 0.22, 0.03], 0.046, 0.04, FUR, 6); limb(f, [-0.225, 0.2, 0.03], [-0.27, 0.36, 0.06], 0.04, 0.032, FUR, 6); f.ball(0.036, -0.275, 0.385, 0.062, SK); for (const [a, b] of [[-0.03, 0.03], [0, 0.042], [0.03, 0.03]]) f.box(0.014, 0.034, 0.014, -0.275 + a, 0.385 + b * 0.5, 0.062, SK);
  // les coutures et les haubans : il est gonflé d'air
  f.shell('bd', 0.05, 0.05, 0.004, 0.06, 0.05, 0.088, 0x7a90b8, false, 0.3); for (const s of [-1, 1]) f.tube([s * 0.12, 0.12, -0.08], [s * 0.33, 0, -0.1], 0.003, 0xe8e8ea, false, 3);
  const pv = f.w(0.11, 0.24, -0.01), a = f.on((K.swing ?? K.sway)(pv, [0, 0, 1], 0.14, 0.28), pv); limb(a, [0.11, 0.24, -0.01], [0.23, 0.24, 0.04], 0.046, 0.04, FUR, 6); limb(a, [0.225, 0.22, 0.04], [0.265, 0.34, 0.08], 0.04, 0.034, FUR, 6); a.ball(0.042, 0.268, 0.37, 0.085, SK); a.wall(0.036, 0.036, 0.03, 6, 0.268, 0.37, 0.085, D);
  { const g = folk({ sway: K.sway, turn: K.turn, smoke: K.smoke }, a, 0.268, 0.085, 0.4, 0xe83a5a, { y: 0.35, skirt: 0xe83a5a, hair: 0xf2d060, long: true, L: [-0.06, 0.54, 0.02], R: [0.055, 0.53, 0.03] }); g.box(0.012, 0.012, 0.004, 0, 0.497, 0.017, 0x6a1a1a); }
  // l'avion rouge et jaune, sa banderole
  const c = f0.w(0.02, 1.08, -0.56), t = f0.on(K.turn(c, [0, 1, 0], 0.42), c).sub(0.02, -0.56, 0), g = up(t, 1.08).sub(0.44, 0, 0);
  g.box(0.032, 0.034, 0.13, 0, 0, 0, 0xf2c23a); g.box(0.2, 0.007, 0.042, 0, 0.036, -0.02, 0xd8382c); g.box(0.18, 0.007, 0.042, 0, -0.008, -0.02, 0xd8382c); for (const s of [-1, 1]) g.box(0.005, 0.04, 0.005, s * 0.075, 0, -0.02, 0xe8e8ea); g.box(0.07, 0.006, 0.026, 0, 0.02, 0.062, 0xd8382c); g.box(0.006, 0.035, 0.026, 0, 0.024, 0.062, 0xd8382c); g.box(0.075, 0.01, 0.004, 0, 0.012, -0.068, 0x5a4a3a, false, 0.5); g.ball(0.015, 0, 0.05, 0.02, 0x8a5a34);
  g.tube([0, 0.02, 0.07], [-0.03, 0.02, 0.15], 0.002, 0x3a3a3a, false, 3); for (const s of [0, PI]) g.add(new THREE.PlaneGeometry(0.17, 0.045).rotateY(PI / 2 + s), -0.045, 0.022, 0.23, 0xf6f2ea, false, 0, 0, -0.15); for (const k of [0, 1, 2]) for (const s of [-1, 1]) g.box(0.003, 0.026, 0.02, -0.043 + s * 0.004 - k * 0.006, 0.009, 0.185 + k * 0.045, 0xd8283a);
}

/** Le toit : le technicien à la pompe du gorille, les projecteurs braqués sur lui, la ventilation, la verrière */
function roof4(f0: Lean, K: ModelKit, RED: number) {
  const f = up(f0, 0.578); f.box(0.2, 0.03, 0.16, -0.42, 0, -0.16, 0xd8dce2); f.shell('rlfdb', 0.18, 0.004, 0.14, -0.42, 0.031, -0.16, 0xbfe6f4, true); f.box(0.16, 0.08, 0.13, 0.5, 0, -0.38, 0xc4c8d0); f.cyl(0.048, 0.048, 0.012, 9, 0.5, 0.08, -0.38, 0x5a5e68); f.box(0.09, 0.03, 0.08, 0.5, 0, -0.24, 0xa8acb4);
  { const g = folk(K, f, 0.24, -0.12, 0.4, 0xf28a3c, { legs: 0x2f4a78, hat: 'cap', hatColor: 0xf2c84b, L: [-0.014, 0.1, 0.05], R: [0.014, 0.1, 0.05], work: { s: 1, amp: 0.3, freq: 1, axis: [1, 0, 0] } }); g.wall(0.014, 0.014, 0.07, 6, 0, 0, 0.055, 0xd8283a); g.box(0.05, 0.008, 0.01, 0, 0.09, 0.055, IRON); f.tube([0.27, 0.01, -0.07], [0.3, 0.01, -0.3], 0.007, 0x3a7ad0, false, 4); f.tube([0.3, 0.01, -0.3], [0.17, 0.08, -0.53], 0.007, 0x3a7ad0, false, 4); }
  for (const [x, r] of [[-0.6, 0.5], [0.62, -0.7]]) { const g = f.sub(x, 0.04, PI + r); g.box(0.05, 0.03, 0.04, 0, 0, 0, IRON); g.add(new THREE.CylinderGeometry(0.034, 0.026, 0.06, 7).rotateX(PI / 2), 0, 0.06, 0, 0x2a2a30, false, 0, -0.5); g.add(new THREE.CircleGeometry(0.029, 7), 0, 0.0755, 0.028, 0xfff6d8, true, 0, -0.5); }
  { const g = f.sub(-0.16, -0.02, 0); g.box(0.09, 0.012, 0.05, 0, 0.04, 0, 0x5a5e68); folk(K, g, 0, -0.01, 0.2, RED, { y: 0.052, sit: true, legs: 0x2a2a30, hair: 0x8a5a30, L: [-0.02, 0.1, 0.05], R: [0.03, 0.15, 0.03] }); g.box(0.034, 0.02, 0.02, 0, 0.116, 0.055, 0xe0a850); }
}

/** Le côté : l'affiche, l'entrée des artistes, le comédien en gorille à la pause café, le camion et ses caisses ; derrière, l'escalier de secours */
function side4(f: Lean, K: ModelKit, RED: number, FUR: number) {
  { const w = f.sub(0.69, -0.02, PI / 2); w.plate(0.24, 0.36, 0.012, 0, 0.12, 0, 0xe8ecf0); w.plate(0.22, 0.34, 0.006, 0, 0.13, 0.01, 0xf2b83a, true); const s = 0.016; w.add(new THREE.CircleGeometry(0.085, 9).scale(1, 0.8, 1), 0, 0.17, s, FUR); w.add(new THREE.CircleGeometry(0.056, 8), 0, 0.27, s + 0.001, FUR); w.add(new THREE.CircleGeometry(0.034, 7).scale(1.2, 0.8, 1), 0, 0.256, s + 0.002, 0xa8988c); for (const d of [-1, 1]) { w.add(new THREE.CircleGeometry(0.01, 6), d * 0.02, 0.285, s + 0.003, WHITE); w.add(new THREE.CircleGeometry(0.04, 6), d * 0.085, 0.19, s - 0.001, FUR); }
    w.plate(0.2, 0.05, 0.004, 0, 0.4, 0.014, RED); w.add(new THREE.CircleGeometry(0.016, 6), 0.06, 0.345, s, 0xe8283a); w.add(new THREE.CircleGeometry(0.016, 6), 0.084, 0.345, s, 0xe8283a); w.add(new THREE.CircleGeometry(0.0275, 3, PI / 6), 0.072, 0.327, s, 0xe8283a, false, PI); }
  { const w = f.sub(0.69, -0.38, PI / 2); w.plate(0.12, 0.19, 0.01, 0, 0, 0, 0xc8ccd4); w.plate(0.1, 0.18, 0.012, 0, 0, 0, RED); w.box(0.16, 0.014, 0.08, 0, 0.21, 0.04, 0xe8ecf0); w.plate(0.05, 0.02, 0.006, 0, 0.23, 0.01, LIT, true); }
  // le vrai comédien, sa tête de gorille sous le bras, et la danseuse à plumes
  { const g = folk(K, f, 0.83, 0.06, 0.5, FUR, { legs: FUR, hair: 0xc8602a, L: [-0.05, 0.1, 0.03], R: [0.03, 0.15, 0.045] }); g.shell('b', 0.068, 0.085, 0.05, 0, 0.055, 0, FUR); g.plate(0.04, 0.05, 0.006, 0, 0.08, 0.024, 0xa8988c); for (const s of [-1, 1]) g.box(0.03, 0.022, 0.044, s * 0.018, 0, 0.008, 0xa8988c); g.box(0.022, 0.026, 0.022, 0.03, 0.145, 0.05, WHITE); g.ball(0.036, -0.062, 0.098, 0.03, FUR); g.box(0.04, 0.022, 0.014, -0.062, 0.085, 0.058, 0xa8988c); for (const s of [-1, 1]) g.box(0.01, 0.01, 0.004, -0.062 + s * 0.012, 0.112, 0.06, WHITE); }
  { const g = folk(K, f, 0.9, 0.2, -2.6, 0xe85aa0, { legs: 0xf0c8b0, hair: 0x2a2024, L: [-0.05, 0.1, 0.02], R: [0.05, 0.15, 0.03] }); for (let k = 0; k < 3; k++) g.add(new THREE.ConeGeometry(0.014, 0.075, 4, 1, true).translate(0, 0.035, 0), (k - 1) * 0.012, 0.18, -0.006, [0xf2d04a, 0xf28ac8, 0xf2d04a][k], false, -(k - 1) * 0.4); g.add(new THREE.ConeGeometry(0.05, 0.04, 7, 1, true), 0, 0.075, -0.004, 0xe85aa0); }
  // le camion de la tournée, hayon ouvert ; la caisse à roulettes et son pousseur
  { const g = f.sub(0.835, -0.6, 0); g.shell('bf', 0.17, 0.2, 0.4, 0, 0.05, 0, WHITE); g.plate(0.15, 0.17, 0.004, 0, 0.06, 0.12, 0x2a2a30); g.shell('lbd', 0.004, 0.05, 0.4, 0.086, 0.11, 0, RED); g.add(star(5, 0.05, 0.022), 0.089, 0.155, 0, GOLD, false, 0, 0, PI / 2); g.box(0.17, 0.02, 0.006, 0, 0.235, 0.2, 0xc8ccd4); g.box(0.16, 0.15, 0.12, 0, 0.035, -0.28, RED); g.shell('lbd', 0.004, 0.05, 0.06, 0.081, 0.11, -0.29, 0x9ad0e8, true); for (const z of [0.12, 0.03, -0.27]) wheel(g, 0.07, 0.035, z, 0.036, 1); g.add(new THREE.BoxGeometry(0.13, 0.008, 0.17), 0, 0.026, 0.275, 0xa8acb4, false, 0, 0.3); g.box(0.07, 0.07, 0.07, 0.03, 0.055, 0.13, 0x3a3a42); g.box(0.06, 0.05, 0.06, -0.04, 0.055, 0.14, 0x7a5a3a); }
  { const g = folk(K, f, 0.83, -0.13, 0.1, 0x2a2a34, { legs: 0x4a5a78, step: 0.04, hair: 0x4a3426, long: true, L: [-0.03, 0.11, -0.05], R: [0.03, 0.11, -0.05] }); g.box(0.09, 0.085, 0.07, 0, 0.012, -0.095, 0x32323a); for (const y of [0.012, 0.09]) g.box(0.094, 0.008, 0.074, 0, y, -0.095, 0xc8ccd4); g.shell('b', 0.05, 0.02, 0.03, 0, 0.097, -0.095, 0xf2c84b); }
  // derrière : l'escalier de secours et le chat de la comédie musicale sur la benne
  const zb = -0.915, G = 0x5a5e68; for (const [y, x] of [[0.18, -0.2], [0.38, 0.2]]) { backWin(f, x, y + 0.02, zb, 0.08, 0.13, 0xc8ccd4); f.box(0.2, 0.012, 0.06, x, y, zb - 0.035, G); f.box(0.2, 0.008, 0.008, x, y + 0.07, zb - 0.062, G); for (const d of [-0.09, 0, 0.09]) f.shell('tb', 0.006, 0.07, 0.006, x + d, y, zb - 0.062, G); }
  f.tube([0.1, 0.38, zb - 0.04], [-0.12, 0.19, zb - 0.04], 0.012, G, false, 4); f.tube([-0.3, 0.18, zb - 0.04], [-0.38, 0, zb - 0.04], 0.01, G, false, 4); backWin(f, 0.2, 0.06, zb, 0.09, 0.15, 0xc8ccd4);
  f.box(0.16, 0.1, 0.08, -0.6, 0, -0.66, 0x3f7a5a); f.box(0.17, 0.014, 0.09, -0.6, 0.1, -0.66, 0x2f5a44); { const g = up(f, 0.114).sub(-0.6, -0.66, -2.4); g.box(0.024, 0.04, 0.03, 0, 0, 0, 0xd8a050); g.box(0.026, 0.024, 0.022, 0, 0.04, 0.008, 0xe8b468); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.007, 0.014, 3), s * 0.008, 0.07, 0.008, 0xd8a050); }
}

/** La première : la vedette sur le tapis, les photographes, la limousine, les admirateurs derrière le cordon, le mime */
function premiere(f: Lean, K: ModelKit, RED: number) {
  f.shell('b', 0.24, 0.008, 0.42, 0, 0, 0.71, RED); f.plate(0.24, 0.006, 0.28, 0, 0.034, 0.3, RED); f.plate(0.24, 0.006, 0.07, 0, 0.0165, 0.47, RED);
  { const g = folk(K, f, 0.0, 0.6, 0.25, 0xf2d060, { skirt: 0xf2d060, hair: 0x5a2a1a, long: true, L: [-0.045, 0.09, 0.03], R: [0.06, 0.2, 0.02], work: { s: 1, amp: 0.4, freq: 0.9, axis: [0, 0, 1] } }); g.wall(0.028, 0.05, 0.075, 8, 0, 0, 0, 0xf2d060); g.add(new THREE.BoxGeometry(0.075, 0.008, 0.13), 0, 0.012, -0.08, 0xf6dc84, false, 0, 0.1); g.box(0.05, 0.008, 0.03, 0, 0.134, 0.004, 0xffffff, true); }
  snapper(f, K, -0.2, 0.66, 1.9, 0x5a6a48); snapper(f, K, -0.21, 0.52, 1.5, 0x3a5a8a, 0, false); snapper(f, K, 0.2, 0.74, -2.1, 0x8a5a3a);
  { const g = f.sub(-0.31, 0.6, 0); for (const s of [-1, 1]) { g.tube([s * 0.03, 0, -0.03], [s * 0.02, 0.12, 0], 0.005, 0xd8dce2, false, 3); g.tube([s * 0.03, 0, 0.04], [s * 0.02, 0.12, 0.01], 0.005, 0xd8dce2, false, 3); } g.box(0.055, 0.008, 0.035, 0, 0.118, 0.004, 0xd8dce2); g.box(0.05, 0.006, 0.02, 0, 0.06, 0.022, 0xd8dce2); snapper(g, K, 0, 0.004, 1.55, 0x7a3a5a, 0.126); }
  // le cordon doré, les admirateurs : la pancarte au cœur, les bras levés, celui qui s'est évanoui
  for (let k = 0; k < 4; k++) { f.wall(0.005, 0.008, 0.09, 5, 0.29, 0, 0.47 + k * 0.125, GOLD); if (k) f.tube([0.29, 0.078, 0.345 + k * 0.125], [0.29, 0.078, 0.47 + k * 0.125], 0.006, 0xa8202c, false, 4); }
  { const g = folk(K, f, 0.37, 0.5, -1.3, 0x4a9ad0, { legs: 0x2f4a78, long: true, L: [-0.05, 0.2, 0.01], R: [0.05, 0.2, 0.01] }); g.box(0.11, 0.075, 0.006, 0, 0.21, 0.01, WHITE); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.015, 6), s * 0.0115, 0.255, 0.0145, 0xe8283a); g.add(new THREE.CircleGeometry(0.026, 3, PI / 6), 0, 0.238, 0.0145, 0xe8283a, false, PI); }
  folk(K, f, 0.39, 0.61, -1.5, 0xf28ac8, { legs: 0x5a4a78, hair: 0xe8c86a, long: true, L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03], work: { s: 1, amp: 0.3, freq: 2.2, axis: [1, 0, 0] } }); folk(K, f, 0.37, 0.72, -1.7, 0x6ac08a, { legs: 0x3a3a48, hair: 0x2a2a2e, L: [-0.02, 0.155, 0.03], R: [0.055, 0.2, 0.0] });
  { const g = f.sub(0.5, 0.56, -0.5); g.box(0.07, 0.035, 0.055, 0, 0, 0, 0xf2c84b); g.box(0.032, 0.032, 0.032, 0.054, 0.004, 0, SKIN[0]); g.box(0.014, 0.034, 0.036, 0.074, 0.004, 0, 0x8a5a30); for (const s of [-1, 1]) { g.box(0.07, 0.02, 0.02, -0.07, 0, s * 0.014, 0x3a5a9a); g.box(0.05, 0.016, 0.016, 0.02, 0, s * 0.05, 0xf2c84b, false, 0, s * 0.7); } }
  // le garde du corps, lunettes noires, bras croisés ; le mime dans sa boîte de verre
  { const g = folk(K, f, 0.2, 0.52, -0.5, 0x1e1e24, { legs: 0x1e1e24, bald: true, L: [0.026, 0.108, 0.03], R: [-0.026, 0.118, 0.034] }); g.shell('b', 0.07, 0.05, 0.042, 0, 0.09, 0, 0x1e1e24); g.box(0.034, 0.01, 0.006, 0, 0.158, 0.016, 0x101014); }
  { const g = folk(K, f, 0.72, 0.6, 0.35, WHITE, { legs: 0x1e1e22, skin: 0xf8f6f2, hair: 0x1e1e22, L: [-0.05, 0.17, 0.05], R: [0.055, 0.12, 0.05] }); for (const y of [0.08, 0.105]) g.shell('tb', 0.057, 0.011, 0.037, 0, y, 0, 0x2a2a34); g.box(0.012, 0.005, 0.003, 0, 0.152, 0.0165, 0xd8283a); g.cyl(0.024, 0.024, 0.012, 7, 0, 0.18, 0, 0xd8283a); tall(f.sub(0.68, 0.75), 0.002, 0x2a2a30); folk(K, f, 0.58, 0.79, 2.4, 0x5a8a7a, { legs: 0x3a3a48, hair: 0x4a3426, L: [-0.02, 0.1, 0.05], R: [0.05, 0.13, 0.04] }); }
  // la limousine, son chauffeur ; un panneau lumineux, deux arbres en pot
  { const g = f.sub(-0.62, 0.78, 0.06), B = 0x1a1a20; g.box(0.46, 0.05, 0.12, 0, 0.025, 0, B); g.box(0.3, 0.042, 0.105, -0.03, 0.075, 0, B); g.shell('lrb', 0.27, 0.028, 0.107, -0.03, 0.081, 0, 0x9ad0e8, true); for (const x of [-0.1, 0.04]) g.shell('tb', 0.008, 0.03, 0.109, x, 0.08, 0, B); for (const x of [-0.16, 0.16]) for (const s of [-1, 1]) wheel(g.sub(x, 0, -PI / 2), s * 0.052, 0.026, 0, 0.027, s); for (const s of [-1, 1]) { g.box(0.006, 0.016, 0.024, 0.231, 0.045, s * 0.042, 0xfff4d0, true); g.box(0.006, 0.014, 0.02, -0.231, 0.05, s * 0.042, 0xff4a3a, true); } g.shell('b', 0.44, 0.006, 0.124, 0, 0.042, 0, 0xc8ccd4);
    folk(K, f, -0.36, 0.79, 0.9, 0x2a2a34, { legs: 0x1e1e22, hat: 'cap', hatColor: 0x1e1e22, L: [-0.055, 0.12, 0.02], R: [0.03, 0.17, 0.03] }); }
  // le chariot à pop-corn, son vendeur, et le petit dont le seau est plus grand que lui
  { const g = f.sub(-0.55, 0.47, 0.1); g.box(0.15, 0.075, 0.08, 0, 0.035, 0, RED); for (let k = 0; k < 4; k++) g.plate(0.018, 0.075, 0.006, -0.056 + k * 0.037, 0.035, 0.04, WHITE); g.box(0.13, 0.06, 0.065, 0, 0.11, 0, 0xffe9a0, true); for (const a of [-1, 1]) for (const b of [-1, 1]) g.shell('tb', 0.007, 0.075, 0.007, a * 0.066, 0.11, b * 0.034, GOLD); for (let k = 0; k < 6; k++) g.shell('b', 0.028, 0.03, 0.09, -0.07 + k * 0.028, 0.183, 0, k % 2 ? WHITE : RED); for (const s of [-1, 1]) wheel(g, s * 0.08, 0.035, 0, 0.036, s, 0x2a2a2e, GOLD, 0.01); K.smoke(...g.w(0, 0.22, 0), 3);
    folk(K, g, -0.01, -0.09, 0.1, WHITE, { legs: 0x2a2a30, apron: RED, hat: 'cap', hatColor: RED, L: [-0.05, 0.12, 0.04], R: [0.05, 0.15, 0.04] }); const c = g.sub(0.13, 0.1, -0.6, 0.72); folk(K, c, 0, 0, 0, 0x4a9ad0, { legs: 0x2f4a78, hair: 0xd8b060, L: [-0.045, 0.09, 0.045], R: [0.045, 0.09, 0.045] }); c.cup(0.055, 0.04, 0.1, 8, 0, 0.055, 0.075, WHITE); c.wall(0.0535, 0.049, 0.03, 8, 0, 0.09, 0.075, RED); c.ball(0.05, 0, 0.158, 0.075, 0xffe9a0, false, 1, 0.6, 1); }
  for (const x of [-0.84, 0.88]) { f.box(0.1, 0.07, 0.1, x, 0, x < 0 ? 0.5 : 0.42, WHITE); f.cyl(0.008, 0.008, 0.08, 4, x, 0.07, x < 0 ? 0.5 : 0.42, C.darkwood); f.ball(0.062, x, 0.19, x < 0 ? 0.5 : 0.42, 0x5a9a4a); }
}

function far4(q: Parts, RED: number, WALL: number, TRIM: number, FUR: number) {
  const f = new Lean(q), zc = 0.17; f.add(new THREE.PlaneGeometry(1.88, 1.84).rotateX(-PI / 2), 0, -0.0025, 0, 0xb8bac0);
  f.box(1.38, 0.54, 0.72, 0, 0, -0.2, WALL); f.box(1.42, 0.03, 0.76, 0, 0.54, -0.2, TRIM); f.box(0.72, 0.64, 0.36, 0, 0, -0.73, dk(WALL, 0.85)); f.box(0.75, 0.025, 0.39, 0, 0.64, -0.73, TRIM); f.plate(1.1, 0.5, 0.004, 0, 0.035, 0.162, 0xffe6b0, true); f.box(1.4, 0.035, 0.3, 0, 0, 0.29, WHITE);
  for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(s * 0.73, 0); w.lineTo(s * 0.4, 0); w.lineTo(s * 0.46, 0.18); w.lineTo(s * 0.3, 0.36); w.lineTo(0, 0.52); w.lineTo(s * 0.73, 0.52); f.add(new THREE.ShapeGeometry(w), 0, 0.035, zc + 0.02, RED); f.box(0.26, 0.034, 0.03, s * 0.595, 0.2, zc + 0.022, GOLD); f.box(0.05, 0.64, 0.1, s * 0.745, 0, zc, GOLD); }
  f.box(1.46, 0.1, 0.05, 0, 0.49, zc + 0.04, dk(RED, 0.85)); f.box(1.56, 0.05, 0.14, 0, 0.56, zc + 0.01, 0x26262c); f.plate(1.4, 0.02, 0.01, 0, 0.575, zc + 0.082, 0xffe08a, true); neonWord(sign(f), 'BRAVO', 0, 0.625, zc + 0.03, 2.3, 0xffd24a, 0xffd24a);
  { const g = up(f, 0.665).sub(0.02, -0.6, 0.35); g.ball(0.155, 0, 0.15, -0.02, FUR, false, 0.95, 1, 0.8); g.ball(0.09, 0, 0.335, 0.02, FUR); g.box(0.1, 0.06, 0.05, 0, 0.28, 0.085, 0xa8988c); g.box(0.09, 0.09, 0.09, 0.01, 0.4, 0.01, 0x26262c); for (const s of [-1, 1]) g.box(0.08, 0.18, 0.08, s * 0.11, -0.12, 0.17, FUR); g.box(0.18, 0.08, 0.08, -0.17, 0.2, 0, FUR); g.box(0.07, 0.17, 0.07, -0.26, 0.24, 0.05, FUR); }
  f.box(0.17, 0.24, 0.52, 0.835, 0, -0.66, WHITE); f.box(0.172, 0.05, 0.522, 0.836, 0.1, -0.66, RED); f.shell('ltbfd', 0.006, 0.34, 0.22, 0.69, 0.13, -0.02, 0xf2b83a, true); f.shell('ltbfd', 0.006, 0.2, 0.16, 0.694, 0.15, -0.02, FUR); f.shell('b', 0.24, 0.006, 0.62, 0, 0.001, 0.62, RED);
  f.box(0.46, 0.05, 0.12, -0.62, 0.025, 0.78, 0x1a1a20); f.box(0.3, 0.045, 0.105, -0.65, 0.075, 0.78, 0x9ad0e8, true); for (const x of [-0.84, 0.88]) f.box(0.1, 0.22, 0.1, x, 0, x < 0 ? 0.5 : 0.42, 0x5a9a4a); f.box(0.16, 0.08, 0.13, 0.5, 0.578, -0.38, 0xc4c8d0);
  [[0, 0.6, 0xf2d060], [-0.2, 0.66, 0x5a6a48], [-0.21, 0.52, 0x3a5a8a], [0.2, 0.74, 0x8a5a3a], [0.37, 0.5, 0x4a9ad0], [0.39, 0.61, 0xf28ac8], [0.37, 0.72, 0x6ac08a], [0.2, 0.52, 0x1e1e24], [0.72, 0.6, WHITE], [0.58, 0.79, 0x5a8a7a], [-0.36, 0.79, 0x2a2a34], [0.83, 0.06, FUR], [0.9, 0.2, 0xe85aa0], [0.83, -0.15, 0x2a2a34]].forEach(([x, z, c]) => blob(f, x, z, 0.05, c)); blob(f, -0.31, 0.6, 0.16, 0x7a3a5a); f.box(0.15, 0.17, 0.08, -0.55, 0, 0.47, RED); f.box(0.16, 0.03, 0.09, -0.55, 0.18, 0.47, WHITE); blob(f, -0.56, 0.38, 0.08, WHITE); blob(f, 0.24, -0.12, 0.62, 0xf28a3c);
}

/* ------------------------------------------- Âge futuriste : la salle immersive ------------------------------------------- */
/** Dessus de la page couchée ; devant de la page dressée */
const PAGE = 0.082, BACK = -0.6;
/** Tentacule : un tube qui s'amincit le long de `pts`, et ses ventouses allumées du côté `side` */
function tentacle(f: Lean, pts: V3[], r0: number, r1: number, c: number, glow: number, seg = 9, cups = 7) {
  const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n = 5, fr = cv.computeFrenetFrames(seg), pos: number[] = [];
  const P = (i: number, j: number): V3 => { const t = i / seg, q = cv.getPointAt(t), a = (j / n) * PI * 2, r = r0 + (r1 - r0) * t; return [q.x + (fr.normals[i].x * Math.cos(a) + fr.binormals[i].x * Math.sin(a)) * r, q.y + (fr.normals[i].y * Math.cos(a) + fr.binormals[i].y * Math.sin(a)) * r, q.z + (fr.normals[i].z * Math.cos(a) + fr.binormals[i].z * Math.sin(a)) * r]; };
  for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = P(i, j), b = P(i, j + 1), d = P(i + 1, j), e = P(i + 1, j + 1); pos.push(...a, ...b, ...e, ...a, ...e, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.add(g, 0, 0, 0, c);
  // (les ventouses regardent le public : devant le tube, vers +z)
  for (let k = 0; k < cups; k++) { const t = 0.2 + (k / cups) * 0.74, q = cv.getPointAt(t), r = r0 + (r1 - r0) * t; f.add(new THREE.CircleGeometry(r * 0.55, 6), q.x, q.y, q.z + r * 1.02, glow, 'neon'); }
}
/** Rang de vagues de papier découpé, de x = -w à w, haut de `h`, vu des deux côtés ; un liseré de lumière sur les crêtes */
function surf(f: Lean, w: number, y: number, h: number, z: number, n: number, off: number, c: number, glow: number) {
  const s = new THREE.Shape(), top: [number, number][] = []; for (let k = 0; k <= n * 2; k++) top.push([-w + (k / (n * 2)) * w * 2, h * ((k + off) % 2 ? 1 : 0.58)]);
  s.moveTo(-w, 0); for (const [a, b] of top) s.lineTo(a, b); s.lineTo(w, 0); f.add(new THREE.ShapeGeometry(s), 0, y, z, c); f.add(new THREE.ShapeGeometry(s).rotateY(PI), 0, y, z - 0.004, dk(c, 0.85));
  for (let k = 0; k < top.length - 1; k++) { const [a, b] = top[k], [d, e] = top[k + 1], L = Math.hypot(d - a, e - b); f.add(new THREE.PlaneGeometry(L, 0.009), (a + d) / 2, y + (b + e) / 2 - 0.004, z + 0.003, glow, 'neon', Math.atan2(e - b, d - a)); }
}
/** Voile gonflée vers l'avant, vue des deux côtés : large de `w`, haute de `h`, creuse de `b` */
function sail(g: Lean, x: number, y: number, w: number, h: number, b: number) {
  const pos: number[] = [], P = (t: number, s: number): V3 => [x + s * w * (0.46 + 0.06 * (1 - t)), y + t * h, 0.014 + Math.sin(PI * (0.12 + t * 0.88)) * b];
  for (let k = 0; k < 3; k++) { const a = P(k / 3, -1), c = P(k / 3, 1), d = P((k + 1) / 3, -1), e = P((k + 1) / 3, 1); pos.push(...a, ...c, ...e, ...a, ...e, ...d, ...a, ...e, ...c, ...a, ...d, ...e); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.add(q, 0, 0, 0, 0xf6f0e0);
}
/** Passager très léger d'une pièce qui bouge (elle reste affichée de loin) : buste, tête, lunettes de lumière, bras au ciel si `hands` */
function rider(f: Lean, x: number, z: number, ry: number, y: number, c: number, glow: number, hands: boolean) {
  const g = f.sub(x, z, ry), h = Math.round(x * 90) + Math.round(z * 70), skin = SKIN[Math.floor(H(h, 1) * 4)]; g.shell('b', 0.055, 0.068, 0.036, 0, y, 0, c); g.shell('tb', 0.032, 0.034, 0.032, 0, y + 0.068, 0, skin); g.shell('b', 0.035, 0.013, 0.035, 0, y + 0.1, 0, [0x4a3426, 0x2a2a2e, 0xd8b060, 0xe85ab0][Math.floor(H(h, 2) * 4)]); g.plate(0.036, 0.013, 0.006, 0, y + 0.08, 0.017, glow, 'neon');
  if (hands) for (const s of [-1, 1]) g.tube([s * 0.03, y + 0.06, 0], [s * 0.052, y + 0.14, 0.01], 0.0085, skin, false, 3); else g.shell('bd', 0.07, 0.016, 0.036, 0, y + 0.03, 0.024, c);
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), N1 = [0x5ae0f0, 0xffb04a, 0x9a7aff][v], N2 = [0xf05ab8, 0x5ae0a0, 0xff6a8a][v], COVER = [0x7a2440, 0x24506a, 0x4a2a78][v], PAPER = 0xf4ecd8, EDGE = 0xd8ccb0, INK = 0x2a2e48, KR = [0x7a4ab0, 0xb84a6a, 0x3a7a9a][v], H1 = 1.62;
  f.add(new THREE.PlaneGeometry(1.88, 0.42).rotateX(-PI / 2), 0, -0.003, 0.72, 0x3a3e4c); f.box(1.86, 0.006, 0.008, 0, -0.003, 0.925, N1, 'neon');
  // le livre : la couverture couchée et ses pages, la couverture dressée et sa page, le dos rond qui les relie
  f.box(1.84, 0.032, 1.2, 0, 0, -0.03, COVER); f.box(1.74, 0.05, 1.1, 0, 0.032, -0.03, PAPER); for (const y of [0.045, 0.062]) { f.plate(1.742, 0.005, 1.102, 0, y, -0.03, EDGE); f.shell('lbd', 1.742, 0.005, 1.102, 0, y, -0.03, EDGE); }
  f.box(1.84, H1 + 0.06, 0.034, 0, 0.032, BACK - 0.085, COVER); f.box(1.74, H1 - 0.05, 0.05, 0, PAGE, BACK - 0.04, PAPER); for (const x of [0.855, 0.863]) f.shell('ltbfd', 0.018, H1 - 0.05, 0.007, x, PAGE, BACK - 0.03 - (x - 0.855) * 2.4, EDGE);
  f.add(new THREE.CylinderGeometry(0.05, 0.05, 1.84, 8).rotateZ(PI / 2), 0, 0.04, BACK - 0.082, dk(COVER, 0.85));
  // l'image de la page dressée : la nuit, la grande lune, les étoiles, les nuages ; deux lignes de texte et l'enluminure
  f.plate(1.56, 1.16, 0.004, 0, 0.12, BACK - 0.014, INK); for (const [w, h, x, y] of [[1.6, 0.012, 0, 1.285], [0.012, 1.18, -0.795, 0.11], [0.012, 1.18, 0.795, 0.11]]) f.plate(w, h, 0.006, x, y, BACK - 0.013, N2, 'neon');
  f.add(new THREE.CircleGeometry(0.21, 14), -0.44, 0.96, BACK - 0.006, 0xfff0b8, true); for (const [a, b, r] of [[-0.5, 1.02, 0.04], [-0.38, 0.92, 0.055], [-0.47, 0.86, 0.028]]) f.add(new THREE.CircleGeometry(r, 7), a, b, BACK - 0.004, 0xe8d490, true);
  for (let k = 0; k < 14; k++) f.add(star(4, 0.022 + H(k, 81) * 0.022, 0.008), -0.72 + H(k, 82) * 1.44, 0.42 + H(k, 83) * 0.82, BACK - 0.008, k % 3 ? 0xffffff : N1, 'neon');
  for (const [x, y, s] of [[-0.62, 0.72, 1], [0.5, 1.12, 1.1], [0.1, 0.7, 0.8]]) for (const [a, b, r] of [[-0.09, 0, 0.05], [0, 0.02, 0.075], [0.09, 0, 0.055]]) f.add(new THREE.CircleGeometry(r * s, 8), x + a * s, y + b * s, BACK - 0.007 + a * 0.004, 0x8a94c0);
  for (let k = 0; k < 2; k++) for (let j = 0; j < 6; j++) { const w = 0.1 + H(j, 90 + k) * 0.12; f.plate(w, 0.018, 0.003, -0.5 + j * 0.24, 1.42 - k * 0.055, BACK - 0.014, 0x6a5a48); } f.plate(0.13, 0.13, 0.004, -0.74, 1.35, BACK - 0.014, N2, 'neon'); f.add(star(5, 0.05, 0.022), -0.74, 1.415, BACK - 0.008, GOLD);
  // le texte de la page couchée, de part et d'autre du signet rouge qui sert de tapis
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { const w = 0.08 + H(j + k * 4, 95 + s) * 0.08; if (s < 0 || k < 2) f.add(new THREE.PlaneGeometry(w, 0.014).rotateX(-PI / 2), s * (0.18 + j * 0.17 + 0.03), PAGE + 0.002, 0.4 + k * 0.04, 0x6a5a48); }
  f.shell('b', 0.15, 0.006, 0.16, 0, PAGE, 0.445, 0xd8283a); f.plate(0.15, PAGE + 0.006, 0.006, 0, 0, 0.529, 0xb81f30); { const w = new THREE.Shape(); w.moveTo(-0.075, 0); w.lineTo(0.075, 0); w.lineTo(0.075, -0.4); w.lineTo(0, -0.34); w.lineTo(-0.075, -0.4); f.add(new THREE.ShapeGeometry(w).rotateX(-PI / 2), 0, 0.004, 0.53, 0xd8283a); }
  sea(f, K, N1, N2, KR); shore(f, K, N1, N2); seats(f, K, N1, N2); fore(f, K, N1, N2); cover5(f, K, COVER, N1, N2, H1);
  if (K.far) far5(K.far(), COVER, PAPER, INK, KR, N1, N2, H1);
}

/** L'histoire dépliée : les vagues, la pieuvre et ses tentacules, le galion et ses passagers qui roulent sur la houle */
function sea(f: Lean, K: ModelKit, N1: number, N2: number, KR: number) {
  const y = PAGE; surf(f, 0.8, y, 0.24, -0.46, 7, 0, 0x2a6a9a, N1); surf(f, 0.76, y, 0.17, -0.24, 6, 1, 0x3a86b4, N1); surf(f, 0.72, y, 0.12, 0.06, 6, 0, 0x54a4c8, N1); surf(f, 0.66, y, 0.075, 0.24, 6, 1, 0x7ac4dc, N1);
  // la pieuvre : sa grosse tête, ses yeux, le livret qu'elle suit du bout d'un tentacule
  f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.19, 0.235, 0.15), 0.3, 0.55, -0.37, KR); f.ball(0.16, 0.3, 0.36, -0.36, dk(KR, 0.9), false, 1.05, 0.7, 0.9);
  for (const s of [-1, 1]) { f.ball(0.05, 0.3 + s * 0.085, 0.47, -0.245, 0xffffff, true); f.box(0.02, 0.042, 0.012, 0.3 + s * 0.076, 0.446, -0.199, 0x1a1a24); f.add(new THREE.BoxGeometry(0.11, 0.022, 0.05), 0.3 + s * 0.088, 0.535, -0.24, dk(KR, 0.7), false, -s * 0.3); } f.add(new THREE.CircleGeometry(0.05, 7, PI, PI), 0.3, 0.395, -0.212, 0x2a1a30);
  for (const [a, b, r] of [[-0.1, 0.68, 0.026], [0.06, 0.73, 0.034], [0.13, 0.62, 0.02]]) f.add(new THREE.CircleGeometry(r, 7), 0.3 + a, b, -0.24 - Math.abs(a) * 0.35, N2, 'neon', 0, -0.6);
  const T = (pts: V3[], r = 0.042, cups = 7) => tentacle(f, pts, r, 0.01, KR, N2, 9, cups);
  T([[0.12, 0.1, -0.34], [-0.02, 0.4, -0.38], [-0.1, 0.72, -0.4], [-0.02, 0.94, -0.38], [0.1, 0.92, -0.35], [0.08, 0.82, -0.33]]); T([[0.5, 0.1, -0.34], [0.68, 0.36, -0.36], [0.74, 0.68, -0.36], [0.66, 0.9, -0.32], [0.55, 0.84, -0.3]]);
  T([[-0.5, 0.08, -0.36], [-0.68, 0.3, -0.36], [-0.72, 0.52, -0.33], [-0.62, 0.62, -0.3], [-0.55, 0.54, -0.28]]); T([[0.6, 0.06, 0.1], [0.72, 0.28, 0.12], [0.66, 0.44, 0.14], [0.54, 0.42, 0.16], [0.53, 0.34, 0.17]], 0.036, 6); T([[-0.62, 0.06, 0.12], [-0.74, 0.2, 0.14], [-0.7, 0.33, 0.16], [-0.6, 0.32, 0.17]], 0.034, 5);
  { const g = up(f, 0.8).sub(0.53, -0.27, 0.5); g.box(0.1, 0.08, 0.008, 0, 0, 0, WHITE, false, 0.2); for (let k = 0; k < 3; k++) g.plate(0.065, 0.006, 0.003, -0.012 + k * 0.004, 0.02 + k * 0.018, 0.005, 0x3a3a48, false, 0.2); }
  // le galion : coque, mâts, voiles à tête de mort rieuse, lanternes ; il roule sur les vagues
  const pv = f.w(-0.14, 0.1, -0.09), g0 = f.on((K.swing ?? K.sway)(pv, [0, 0, 1], 0.075, 0.24), pv), g = g0.sub(-0.14, -0.09, 0.12), W = 0x9a6038, D = 0x6a3e24;
  { const s = new THREE.Shape(); s.moveTo(-0.27, 0.23); s.lineTo(-0.23, 0.07); s.lineTo(0.17, 0.07); s.lineTo(0.3, 0.2); s.lineTo(0.13, 0.17); s.lineTo(-0.1, 0.17); s.lineTo(-0.12, 0.235); g.add(new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false }).translate(0, 0, -0.075), 0, 0.03, 0, W); }
  for (const y0 of [0.135, 0.17]) g.shell('rlbtd', 0.38, 0.009, 0.004, -0.03, y0, 0.075, D); for (let k = 0; k < 4; k++) g.add(new THREE.CircleGeometry(0.016, 7), -0.14 + k * 0.085, 0.153, 0.0765, 0xffd890, true); g.tube([0.28, 0.225, 0], [0.42, 0.31, 0], 0.009, D, false, 4); g.box(0.15, 0.012, 0.165, -0.19, 0.262, 0, GOLD);
  g.tube([0.02, 0.18, 0], [0.02, 0.76, 0], 0.011, D, false, 5); g.tube([-0.16, 0.2, 0], [-0.16, 0.66, 0], 0.009, D, false, 5);
  sail(g, 0.02, 0.4, 0.32, 0.19, 0.05); sail(g, 0.02, 0.62, 0.22, 0.1, 0.03); sail(g, -0.165, 0.49, 0.17, 0.12, 0.03); for (const [x, y0, w] of [[0.02, 0.595, 0.34], [0.02, 0.725, 0.24], [-0.165, 0.615, 0.19]]) g.shell('rlb', w, 0.012, 0.012, x, y0, 0.012, D);
  g.add(new THREE.CircleGeometry(0.05, 8), 0.02, 0.5, 0.069, INK5); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.013, 5), 0.02 + s * 0.019, 0.508, 0.073, N1, 'neon'); g.add(new THREE.CircleGeometry(0.023, 5, PI, PI), 0.02, 0.485, 0.073, N1, 'neon'); g.box(0.1, 0.05, 0.003, 0.07, 0.755, 0, N2, 'neon');
  // à bord : trois spectateurs aux lunettes de lumière, le capitaine-robot à la jambe de bois
  rider(g, -0.06, 0.03, 0.2, 0.19, 0xf2a03a, N1, true); rider(g, 0.045, 0.03, 0.1, 0.19, 0x4ac08a, N2, false); rider(g, 0.14, 0.02, 0.5, 0.195, 0xe85a7a, N1, true);
  { const c = up(g, 0.275).sub(-0.2, 0.02, 0.35); c.box(0.014, 0.05, 0.014, -0.014, 0, 0, C.wood); c.box(0.02, 0.05, 0.022, 0.014, 0, 0, 0xb8c0cc); c.box(0.06, 0.07, 0.04, 0, 0.05, 0, 0xa8283a); c.box(0.036, 0.034, 0.034, 0, 0.122, 0, 0xc8d0dc); c.box(0.03, 0.009, 0.006, 0, 0.137, 0.016, N1, 'neon'); c.add(new THREE.CylinderGeometry(0.052, 0.034, 0.022, 3), 0, 0.166, 0, 0x26262e); c.tube([0.034, 0.105, 0], [0.08, 0.15, 0.03], 0.008, 0xb8c0cc, false, 4); c.box(0.005, 0.09, 0.012, 0.085, 0.15, 0.035, 0xe8ecf4); }
}
const INK5 = 0x26262e;

/** Devant la houle : l'îlot au trésor et ses deux chercheurs, la sirène qui se photographie, le petit qui se bat contre un pirate de lumière */
function shore(f0: Lean, K: ModelKit, N1: number, N2: number) {
  const f = up(f0, PAGE), kid = 0.74;
  { const g = f.sub(0.27, 0.14, 0); g.add(new THREE.SphereGeometry(1, 9, 3, 0, PI * 2, 0, PI / 2).scale(0.17, 0.045, 0.085), 0, 0, 0, 0xf0d898); const t: V3[] = [[0.06, 0.03, -0.02], [0.075, 0.14, -0.02], [0.05, 0.24, -0.01]]; for (let k = 0; k < 2; k++) g.tube(t[k], t[k + 1], 0.011 - k * 0.002, 0x9a7048, false, 5); for (let k = 0; k < 6; k++) { const a = k * 1.047; g.add(new THREE.ConeGeometry(0.022, 0.12, 3).scale(1, 1, 0.35).translate(0, 0.055, 0).rotateX(PI / 2 + 0.45), 0.05, 0.245, -0.01, k % 2 ? 0x4aa85a : 0x3a9450, false, 0, 0, a); } for (const [a, b] of [[0.062, 0.006], [0.04, 0.008]]) g.ball(0.013, a, 0.228, b, 0x7a4a2a);
    g.box(0.075, 0.034, 0.045, -0.02, 0.038, 0.02, 0x8a5030); g.box(0.079, 0.006, 0.049, -0.02, 0.056, 0.02, GOLD); g.add(new THREE.BoxGeometry(0.075, 0.03, 0.01), -0.02, 0.09, -0.006, 0x8a5030, false, 0, -0.4); g.box(0.062, 0.012, 0.034, -0.02, 0.07, 0.02, 0xffe06a, true); for (let k = 0; k < 4; k++) g.add(new THREE.OctahedronGeometry(0.012, 0), -0.042 + k * 0.015, 0.086, 0.02 + (k % 2) * 0.008, [0xffe06a, N2, 0xffe06a, N1][k], 'neon');
    folk(K, up(g, 0.03).sub(-0.1, 0.02, 1.2, kid), 0, 0, 0, 0xe85a4a, { legs: 0x3a4a6a, hair: 0x4a3426, L: [-0.05, 0.19, 0.02], R: [0.05, 0.19, 0.02], work: { s: 1, amp: 0.35, freq: 2, axis: [1, 0, 0] } }); const c = up(g, 0.025).sub(0.13, 0.03, -1.3, kid); folk(K, c, 0, 0, 0, 0x4a8ad8, { legs: 0x5a4a3a, hair: 0xd8b060, long: true, L: [-0.015, 0.1, 0.055], R: [0.015, 0.075, 0.06], step: 0.025 }); c.tube([0, 0.15, 0.035], [0, 0.0, 0.085], 0.005, C.wood, false, 3); c.box(0.04, 0.04, 0.008, 0, -0.02, 0.09, 0xc8d0dc); }
  // la sirène sur son rocher : sa queue de lumière, sa perche à photo, une visiteuse au même cadrage
  { const g = f.sub(-0.42, 0.15, 0.25); g.add(new THREE.DodecahedronGeometry(0.07, 0).scale(1.2, 0.7, 0.85), 0, 0.03, -0.01, 0x6a7488); limb(g, [0, 0.09, 0.0], [0.045, 0.085, 0.07], 0.028, 0.021, 0x2ab09a, 6); limb(g, [0.045, 0.085, 0.07], [0.115, 0.045, 0.085], 0.021, 0.008, 0x2ab09a, 6); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.024, 0.06, 3).scale(1, 1, 0.4).translate(0, 0.03, 0), 0.112, 0.045, 0.085, N1, 'neon', -1.2 + s * 0.6);
    g.shell('b', 0.05, 0.06, 0.032, 0, 0.09, -0.004, 0xf0c8a4); g.box(0.054, 0.018, 0.036, 0, 0.125, -0.004, N2, 'neon'); g.shell('tb', 0.032, 0.034, 0.032, 0, 0.15, -0.004, 0xf0c8a4); g.shell('b', 0.037, 0.014, 0.037, 0, 0.181, -0.004, 0xe8502a); g.shell('b', 0.042, 0.1, 0.014, 0, 0.09, -0.024, 0xe8502a); g.tube([-0.028, 0.142, 0], [-0.05, 0.1, 0.02], 0.0085, 0xf0c8a4, false, 3); g.tube([0.028, 0.142, 0], [0.06, 0.18, 0.05], 0.0085, 0xf0c8a4, false, 3); g.tube([0.06, 0.18, 0.05], [0.075, 0.235, 0.12], 0.004, 0xc8d0dc, false, 3); g.box(0.036, 0.022, 0.005, 0.076, 0.232, 0.125, N1, 'neon');
    folk(K, g, -0.1, 0.035, 0.45, 0xf2c84b, { legs: 0x5a4a78, hair: 0x2a2a2e, long: true, L: [-0.045, 0.1, 0.02], R: [0.04, 0.17, 0.035] }); }
  { const g = f.sub(-0.63, 0.4, 0); folk(K, g.sub(0.07, 0, -PI / 2, kid), 0, 0, 0, 0x5ac08a, { legs: 0x3a3a5a, hair: 0xc8602a, step: 0.045, L: [-0.05, 0.12, -0.03], R: [0.04, 0.13, 0.05], work: { s: 1, amp: 0.55, freq: 1.3, axis: [1, 0, 0], tool: (h, w) => h.tube(w, [w[0], w[1] + 0.05, w[2] + 0.13], 0.009, 0xf2a03a, false, 4) } });
    const h = g.sub(-0.09, 0, PI / 2); for (const s of [-1, 1]) h.tube([s * 0.014, 0.075, 0], [s * 0.016, 0.005, s * 0.03], 0.011, N1, 'neon', 4); h.box(0.06, 0.07, 0.036, 0, 0.075, 0, N1, 'neon'); h.box(0.034, 0.034, 0.034, 0, 0.15, 0, N1, 'neon'); h.box(0.012, 0.012, 0.006, 0.008, 0.166, 0.018, INK5); h.add(new THREE.CylinderGeometry(0.056, 0.036, 0.022, 3), 0, 0.196, 0, N2, 'neon'); h.tube([0.034, 0.13, 0], [0.05, 0.14, 0.07], 0.008, N1, 'neon', 3); h.tube([0.05, 0.14, 0.07], [0.03, 0.2, 0.15], 0.005, 0xffffff, 'neon', 3); }
}

/** Quatre fauteuils rouges qui volent en rond autour de la pieuvre, chacun son spectateur et son seau de pop-corn */
function seats(f: Lean, K: ModelKit, N1: number, N2: number) {
  const c = f.w(-0.02, 1.02, -0.04), t = f.on(K.turn(c, [0, 1, 0], 0.22), c).sub(-0.02, -0.04, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.4, g = up(t, 0.98 + (i % 2) * 0.12).sub(Math.sin(a) * 0.44, Math.cos(a) * 0.44, a + PI / 2, 1.05), R = 0xc8283a;
    g.box(0.085, 0.03, 0.075, 0, 0, 0, R); g.box(0.085, 0.09, 0.02, 0, 0.02, -0.038, dk(R, 0.85)); for (const s of [-1, 1]) g.shell('b', 0.016, 0.034, 0.07, s * 0.046, 0.02, 0, dk(R, 0.7)); g.add(new THREE.ConeGeometry(0.034, 0.05, 5, 1, true).rotateX(PI), 0, -0.026, 0, i % 2 ? N2 : N1, 'neon');
    rider(g, 0, -0.008, 0, 0.035, [0xf2c84b, 0x5a9ad8, 0x8ac86a, 0xe8e4f0][i], i % 2 ? N1 : N2, i === 1); g.shell('bd', 0.05, 0.022, 0.05, 0, 0.03, 0.03, 0x3a3a48); if (i !== 1) { g.shell('b', 0.028, 0.026, 0.026, 0, 0.066, 0.05, WHITE); g.shell('b', 0.032, 0.012, 0.03, 0, 0.092, 0.05, 0xffe9a0); }
  }
}

/** Devant le livre : l'encrier des billets et sa plume, la file et le robot aux lunettes, le ver de livre, le coin corné */
function fore(f: Lean, K: ModelKit, N1: number, N2: number) {
  { const g = f.sub(-0.72, 0.76, 0.3), IN = 0x2a4ab0; g.cup(0.11, 0.13, 0.12, 8, 0, 0, 0, IN); g.wall(0.132, 0.132, 0.014, 8, 0, 0.012, 0, N1, 'neon'); g.cup(0.06, 0.1, 0.035, 8, 0, 0.12, 0, dk(IN, 1.3)); g.cup(0.075, 0.07, 0.03, 8, 0, 0.155, 0, 0x3a3e4c); g.plate(0.13, 0.062, 0.02, 0, 0.055, 0.105, 0xfff0c0, true); g.box(0.15, 0.012, 0.045, 0, 0.044, 0.128, WHITE); g.box(0.045, 0.036, 0.02, 0, 0.066, 0.118, 0xc8d0dc); g.box(0.03, 0.01, 0.006, 0, 0.082, 0.129, N2, 'neon');
    // la plume : sa hampe, ses barbes en éventail
    const s = new THREE.Shape(); s.moveTo(0, 0.12); s.lineTo(0.05, 0.2); s.lineTo(0.075, 0.34); s.lineTo(0.06, 0.48); s.lineTo(0, 0.6); s.lineTo(-0.045, 0.46); s.lineTo(-0.05, 0.38); s.lineTo(-0.03, 0.37); s.lineTo(-0.052, 0.32); s.lineTo(-0.04, 0.2); const q = new THREE.ShapeGeometry(s); for (const r of [0, PI]) g.add(q.clone().rotateY(r), 0, 0.15, -0.01, r ? 0xe0e6f0 : 0xffffff, false, r ? 0.3 : 0.3, r ? 0.12 : -0.12); g.add(new THREE.BoxGeometry(0.009, 0.6, 0.009).translate(0, 0.3, 0), 0, 0.15, -0.008, N1, 'neon', 0.3, -0.12); }
  // la file sur le signet : le robot ouvreur tend les lunettes, la grand-mère, le chevalier de carton, le petit qui tire sa mère
  { const g = f.sub(0.13, 0.6, -0.6); g.cyl(0.03, 0.036, 0.02, 7, 0, 0.012, 0, 0x3a3e4c); g.wall(0.018, 0.03, 0.06, 6, 0, 0.03, 0, WHITE); g.box(0.06, 0.05, 0.044, 0, 0.088, 0, 0xd8283a); g.ball(0.026, 0, 0.165, 0, WHITE, false, 1.2, 0.95, 1); g.box(0.036, 0.012, 0.008, 0, 0.158, 0.024, N1, 'neon'); g.tube([-0.034, 0.125, 0], [-0.07, 0.12, 0.05], 0.007, 0xb8c0cc, false, 4); g.tube([0.034, 0.125, 0], [0.07, 0.17, 0.02], 0.007, 0xb8c0cc, false, 4); g.box(0.036, 0.013, 0.02, -0.074, 0.122, 0.06, N2, 'neon'); }
  { const g = folk(K, f, 0, 0.62, PI - 0.2, 0x9a7ac0, { skirt: 0x7a5aa0, hair: 0xe8e4ec, L: [-0.05, 0.1, 0.03], R: [0.05, 0.12, 0.04] }); g.box(0.018, 0.016, 0.016, 0, 0.18, -0.014, 0xe8e4ec); g.box(0.006, 0.115, 0.006, 0.05, 0, 0.045, N1, 'neon'); }
  { const g = folk(K, f, -0.015, 0.73, PI, 0xc8a878, { legs: 0x3a4a6a, hair: 0x4a3426, L: [-0.055, 0.11, 0.03], R: [0.055, 0.15, 0.04], work: { s: 1, amp: 0.4, freq: 0.8, axis: [1, 0, 0], tool: (h, w) => { h.box(0.012, 0.13, 0.006, w[0], w[1], w[2] + 0.01, 0xe8c890); h.box(0.04, 0.01, 0.008, w[0], w[1] + 0.02, w[2] + 0.01, 0xc8a060); } } }); g.shell('b', 0.042, 0.04, 0.042, 0, 0.158, 0, 0xc8a878); g.box(0.03, 0.007, 0.004, 0, 0.17, 0.021, 0x2a2622); g.box(0.075, 0.08, 0.008, -0.055, 0.06, 0.05, 0xc8a878); g.add(star(4, 0.022, 0.01), -0.055, 0.1, 0.056, 0xd8283a); }
  { folk(K, f, 0.03, 0.85, PI + 0.2, 0x3aa0a8, { legs: 0x2a2e48, hair: 0xe85ab0, long: true, R: [0.06, 0.09, 0.05], L: [-0.045, 0.1, 0.0], step: 0.025 }); const c = f.sub(0.115, 0.78, PI + 0.1, 0.68); folk(K, c, 0, 0, 0, 0xf2c84b, { legs: 0x3a5a9a, hair: 0x3ac0f0, step: 0.04, L: [-0.05, 0.12, -0.03], R: [0.04, 0.19, 0.05] }); }
  // le ver de livre à lunettes : il sort de la tranche, un coin de page déjà mangé
  { const g = f.sub(0.87, 0.24, 0), c = 0x9ad04a; g.shell('ltb', 0.006, 0.05, 0.1, 0, 0.031, 0, 0x4a3a2a); const pts: V3[] = [[0.0, 0.058, 0], [0.045, 0.075, 0.03], [0.055, 0.115, 0.075], [0.04, 0.165, 0.1]]; pts.forEach((q, k) => g.ball(0.036 - (k === 3 ? -0.006 : 0.001 * k), ...q, k % 2 ? dk(c, 0.88) : c)); const h = up(g, 0.165).sub(0.04, 0.1, 0.5); for (const s of [-1, 1]) { h.add(new THREE.TorusGeometry(0.016, 0.004, 3, 7), s * 0.018, 0.01, 0.04, 0x2a2622); h.add(new THREE.CircleGeometry(0.013, 6), s * 0.018, 0.01, 0.039, WHITE); h.box(0.006, 0.008, 0.004, s * 0.016, 0.006, 0.042, 0x1a1a1e); h.tube([s * 0.012, 0.035, 0], [s * 0.024, 0.07, 0.006], 0.003, dk(c, 0.7), false, 3); h.ball(0.008, s * 0.024, 0.073, 0.006, N2, 'neon'); } h.box(0.024, 0.006, 0.006, 0, -0.018, 0.036, 0x5a2a2a);
    for (const [x, z, r] of [[-0.02, 0.17, 0.04], [0.03, 0.2, 0.03], [0.06, 0.16, 0.025]]) f.add(new THREE.CircleGeometry(r, 5).rotateX(-PI / 2), 0.87 + x, 0.005, 0.24 + z + 0.16, 0xf4ecd8); for (const [x, z, r] of [[0.86, 0.5, 0.05], [0.8, 0.53, 0.04]]) f.add(new THREE.CircleGeometry(r, 7).rotateX(-PI / 2), x, PAGE + 0.003, z, 0x7a6a50); }
  // le liseur de l'histoire : un conteur assis au bord de la page, trois enfants autour de son hologramme
  { const x = 0.55, z = 0.72; f.cyl(0.055, 0.062, 0.02, 8, x, 0, z, 0x3a3e4c); f.wall(0.058, 0.058, 0.006, 8, x, 0.02, z, N1, 'neon'); f.cone(0.05, 0.1, 6, x, 0.06, z, N1, 'neon'); f.ball(0.03, x, 0.16, z, N2, 'neon', 1, 0.8, 1); for (let k = 0; k < 3; k++) f.tube([x + (k - 1) * 0.02, 0.15, z], [x + (k - 1) * 0.045, 0.1, z + 0.02], 0.005, N2, 'neon', 3);
    folk(K, f, 0.55, 0.555, 0, 0x5a7ab8, { y: 0.082, sit: true, legs: 0x3a3a48, beard: [0xd8d4d0, 0.04], hair: 0xd8d4d0, L: [-0.05, 0.17, 0.05], R: [0.06, 0.2, 0.04], work: { s: 1, amp: 0.3, freq: 0.5, axis: [0, 0, 1] } }); for (const [a, b, c] of [[0.43, 0.78, 0xf28a5a], [0.55, 0.86, 0x8ac86a], [0.67, 0.79, 0xd87ac8]]) viewer(K, f.sub(a, b, Math.atan2(x - a, z - b), 0.72), 0, 0, 0, 0.02, c, { still: true, legs: 0x3a4a6a, up: b > 0.8 }); }
}

/** Le dos du livre : les deux masques d'or, les coins, l'élastique, l'échelle du relieur-robot */
function cover5(f: Lean, K: ModelKit, COVER: number, N1: number, N2: number, H1: number) {
  const z = BACK - 0.104, top = H1 + 0.09; for (const [w, h, x, y] of [[1.6, 0.012, 0, 0.16], [1.6, 0.012, 0, 1.56], [0.012, 1.41, -0.8, 0.16], [0.012, 1.41, 0.8, 0.16]]) f.shell('rlbtf', w, h, 0.006, x, y, z, N1, 'neon');
  for (const s of [-1, 1]) { const x = s * 0.2, c = s < 0 ? 0xf4ecd8 : GOLD; f.add(new THREE.CircleGeometry(0.21, 12).scale(0.85, 1.12, 1).rotateY(PI), x, 0.98, z - 0.006, c); for (const d of [-1, 1]) f.add(new THREE.PlaneGeometry(0.085, 0.035).rotateY(PI), x + d * 0.07, 1.04, z - 0.009, INK5, false, d * s * 0.35); f.add(new THREE.CircleGeometry(0.085, 8, s < 0 ? PI : 0, PI).rotateY(PI), x, s < 0 ? 0.92 : 0.85, z - 0.009, INK5); }
  for (let k = 0; k < 4; k++) f.shell('rlbtf', 0.16, 0.022, 0.004, -0.3 + k * 0.2, 0.52, z - 0.003, k % 2 ? N2 : GOLD, k % 2 ? 'neon' : false);
  // les coins dorés, dessus et dessous
  for (const s of [-1, 1]) { f.box(0.12, 0.12, 0.044, s * 0.866, top - 0.115, BACK - 0.085, GOLD); f.box(0.12, 0.036, 0.12, s * 0.866, 0, 0.516, GOLD); }
  f.box(0.06, 0.02, 0.2, 0.62, top, BACK - 0.06, 0xd8283a); f.shell('b', 0.05, 0.3, 0.008, 0.62, top - 0.28, z - 0.004, 0xd8283a);
  { const x = -0.52; for (const s of [-1, 1]) f.tube([x + s * 0.03, 0, z - 0.14], [x + s * 0.03, 0.74, z - 0.02], 0.006, 0xb8c0cc, false, 4); for (let k = 0; k < 7; k++) f.shell('rl', 0.06, 0.007, 0.007, x, 0.08 + k * 0.095, z - 0.128 + k * 0.0155, 0xb8c0cc); folk(K, f, x, z - 0.085, 0, 0xf28a3c, { y: 0.46, legs: 0x3a4a6a, hat: 'helmet', hatColor: 0xf2c84b, L: [-0.03, 0.62, 0.05], R: [0.05, 0.63, 0.05], work: { s: 1, amp: 0.4, freq: 1.4, axis: [0, 0, 1], tool: (h, w) => h.box(0.05, 0.022, 0.014, w[0], w[1] + 0.01, w[2], 0xf4ecd8) } }); }
  // la sortie : la porte éclairée, celui qui a le mal de mer et le robot au sachet, celle qui n'a pas quitté l'aventure
  { const x = 0.32; backPlate(f, 0.16, 0.24, x, 0.03, z, dk(COVER, 1.5)); backPlate(f, 0.12, 0.21, x, 0.03, z - 0.003, 0xfff0c0, true); f.shell('rlbtf', 0.19, 0.012, 0.006, x, 0.285, z, N2, 'neon'); f.box(0.18, 0.03, 0.07, x, 0, z - 0.035, 0x4a4e5c);
    { const g = f.sub(0.13, z - 0.11, 1.9); for (const s of [-1, 1]) g.shell('tb', 0.02, 0.07, 0.022, s * 0.014, 0, 0, 0x3a4a6a); g.add(new THREE.BoxGeometry(0.055, 0.07, 0.035), 0, 0.09, 0.022, 0xe8a03a, false, 0, 0.9); g.add(new THREE.BoxGeometry(0.032, 0.032, 0.032), 0, 0.106, 0.068, 0x9ac07a, false, 0, 0.9); g.add(new THREE.BoxGeometry(0.035, 0.013, 0.036), 0, 0.12, 0.084, 0x4a3426, false, 0, 0.9); for (const s of [-1, 1]) g.tube([s * 0.03, 0.105, 0.04], [s * 0.02, 0.06, 0.02], 0.009, 0xe8a03a, false, 3); }
    { const g = f.sub(0.0, z - 0.1, 1.45); g.cyl(0.03, 0.036, 0.02, 6, 0, 0, 0, 0x3a3e4c); g.box(0.045, 0.07, 0.04, 0, 0.02, 0, WHITE); g.ball(0.026, 0, 0.115, 0, WHITE, false, 1.2, 0.95, 1); g.box(0.036, 0.012, 0.008, 0, 0.11, 0.024, N1, 'neon'); g.tube([0.024, 0.075, 0], [0.02, 0.08, 0.055], 0.006, 0xb8c0cc, false, 3); g.box(0.03, 0.035, 0.02, 0.02, 0.055, 0.065, 0xd8b888); }
    { const g = folk(K, f, 0.52, z - 0.1, 2.6, 0xd8283a, { legs: 0x2a2e48, hair: 0xd8b060, long: true, step: 0.045, L: [-0.05, 0.13, -0.02], R: [0.045, 0.16, 0.05], work: { s: 1, amp: 0.4, freq: 0.7, axis: [0, 0, 1], tool: (h, w) => h.tube(w, [w[0], w[1] + 0.06, w[2] + 0.12], 0.005, 0xe8ecf4, false, 3) } }); g.add(new THREE.CylinderGeometry(0.052, 0.034, 0.022, 3), 0, 0.19, 0, 0x26262e); } }
}

function far5(q: Parts, COVER: number, PAPER: number, INK: number, KR: number, N1: number, N2: number, H1: number) {
  const f = new Lean(q); f.add(new THREE.PlaneGeometry(1.88, 0.42).rotateX(-PI / 2), 0, -0.0025, 0.72, 0x3a3e4c); f.box(1.84, 0.032, 1.2, 0, 0, -0.03, COVER); f.box(1.74, 0.05, 1.1, 0, 0.032, -0.03, PAPER); f.box(1.84, H1 + 0.06, 0.034, 0, 0.032, BACK - 0.085, COVER); f.box(1.74, H1 - 0.05, 0.05, 0, PAGE, BACK - 0.04, PAPER);
  f.plate(1.56, 1.16, 0.004, 0, 0.12, BACK - 0.014, INK); f.add(new THREE.CircleGeometry(0.21, 10), -0.44, 0.96, BACK - 0.006, 0xfff0b8, true); for (const [w, h, x, y] of [[1.6, 0.014, 0, 1.285], [0.014, 1.18, -0.795, 0.11], [0.014, 1.18, 0.795, 0.11]]) f.plate(w, h, 0.006, x, y, BACK - 0.013, N2, 'neon');
  for (let k = 0; k < 14; k += 2) f.add(star(4, 0.03 + H(k, 81) * 0.022, 0.01), -0.72 + H(k, 82) * 1.44, 0.42 + H(k, 83) * 0.82, BACK - 0.008, 0xffffff, 'neon'); for (let k = 0; k < 2; k++) f.plate(1.2, 0.018, 0.003, 0.05, 1.42 - k * 0.055, BACK - 0.014, 0x6a5a48); f.plate(0.13, 0.13, 0.004, -0.74, 1.35, BACK - 0.014, N2, 'neon');
  for (const [w, h, z, c] of [[0.8, 0.19, -0.46, 0x2a6a9a], [0.76, 0.14, -0.24, 0x3a86b4], [0.72, 0.09, 0.06, 0x54a4c8], [0.66, 0.06, 0.24, 0x7ac4dc]]) { f.box(w * 2, h, 0.01, 0, PAGE, z, c); f.box(w * 2, 0.01, 0.014, 0, PAGE + h, z, N1, 'neon'); }
  f.ball(0.21, 0.3, 0.5, -0.37, KR, false, 0.95, 1.2, 0.75); for (const s of [-1, 1]) f.box(0.07, 0.07, 0.04, 0.3 + s * 0.085, 0.44, -0.235, 0xffffff, true); for (const [x0, x1, h, z] of [[0.05, -0.08, 0.85, -0.38], [0.6, 0.72, 0.8, -0.34], [-0.6, -0.7, 0.5, -0.33], [0.66, 0.62, 0.33, 0.13], [-0.68, -0.7, 0.24, 0.14]]) limb(f, [x0, 0.08, z], [x1, 0.08 + h, z], 0.045, 0.012, KR, 5);
  for (const [w, h, d, x, y] of [[0.05, 0.02, 0.4, 0, 0]]) f.box(w * 3, h * 0.4, d * 0.9, x, y, 0.72, 0xd8283a); f.wall(0.1, 0.13, 0.19, 6, -0.72, 0, 0.76, 0x2a4ab0); f.box(0.09, 0.5, 0.012, -0.8, 0.22, 0.74, WHITE, false, 0.3);
  for (const s of [-1, 1]) f.box(0.12, 0.12, 0.044, s * 0.866, H1 - 0.025, BACK - 0.085, GOLD); for (const s of [-1, 1]) f.add(new THREE.CircleGeometry(0.21, 8).scale(0.85, 1.12, 1).rotateY(PI), s * 0.2, 0.98, BACK - 0.11, s < 0 ? 0xf4ecd8 : GOLD);
  [[0, 0.62, 0x9a7ac0], [-0.015, 0.73, 0xc8a878], [0.03, 0.85, 0x3aa0a8], [0.13, 0.6, 0xd8283a], [0.43, 0.78, 0xf28a5a], [0.67, 0.79, 0xd87ac8], [0.55, 0.86, 0x8ac86a]].forEach(([x, z, c]) => blob(f, x, z, 0.04, c)); f.box(0.07, 0.17, 0.09, 0.92, 0.03, 0.31, 0x9ad04a); f.box(0.24, 0.04, 0.12, 0.27, PAGE, 0.14, 0xf0d898); f.box(0.08, 0.05, 0.05, 0.25, PAGE + 0.04, 0.16, GOLD); f.cone(0.08, 0.06, 5, 0.32, PAGE + 0.24, 0.13, 0x4aa85a); for (const [x, z, c] of [[0.18, 0.16, 0xe85a4a], [0.4, 0.17, 0x4a8ad8], [-0.42, 0.15, 0xe8502a], [-0.52, 0.18, 0xf2c84b], [-0.56, 0.4, 0x5ac08a]]) blob(f, x, z, PAGE + 0.03, c); f.box(0.07, 0.2, 0.05, -0.72, PAGE, 0.4, N1, 'neon'); f.cone(0.05, 0.14, 5, 0.55, 0.03, 0.72, N1, 'neon'); blob(f, 0.55, 0.555, 0.1, 0x5a7ab8);
}
