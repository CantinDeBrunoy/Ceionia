import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, H, dk, barrel, blob } from './maquette';
import { folk, pill } from './barber';
import { limb } from './fire';
import { tilted } from './stable';
import { at, calf } from './well';

/**
 * L'arcologie (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 7, 24 déc. 2026), âge 5, façade vers +z. « Une ville
 * dans la ville », et même tout le village empilé : une tour de Babel de verre, une rampe-rue bordée de blanc qui monte en
 * spirale, et à chaque tour les maisons d'un âge. En bas les huttes, puis les temples, les colombages, les briques qui fument,
 * les balcons, les bulles du futur ; tout en haut la grue pose déjà l'étage suivant, et personne ne sait ce que ce sera.
 * - Le camion de déménagement est coincé sous l'arche en défenses de mammouth ; son piano a pris la descente.
 * - Un artiste des cavernes décore les vitres neuves, un robot les nettoie derrière lui.
 * - Tous les âges font la queue devant le même ascenseur.
 * - L'anneau du maglev à mi-hauteur, sa gare, sa passerelle ; un chevalier voyage sur le toit.
 * `t` compte les tours de rampe depuis l'entrée : `R(t)` son bord, `R(t + 1)` le mur, `Y(t)` sa hauteur, `ang(t)` son angle.
 */
const WHITE = 0xf4f2ee, HULL = 0xf2f4f6, PEARL = 0xd4dae0, DARK = 0x2a3038, STEEL = 0xb8bec6, LIT = 0xffe2a0, INK = 0x26262e, RED = 0xe0342c, GOLD = 0xf0c040, MARB = 0xf0e7d6, BRICK = 0xa8503a, SK = [0xf0c8a4, 0xd8a078, 0xa87048, 0x7a5038];
const A0 = -0.55, TURNS = 5, RM = 1.25, YM = 2.47;
const R = (t: number) => 1.36 * 0.8 ** t, Y = (t: number) => 1.2 * t - 0.05 * t * t, ang = (t: number) => A0 + t * PI * 2;
const on = (t: number, r: number, y: number): V3 => [Math.sin(ang(t)) * r, y, Math.cos(ang(t)) * r];
/** Les âges de la rampe : fin du tronçon (en tours), couleur de la rue */
const AGES: [number, number][] = [[0.95, 0xb49a70], [1.92, 0xe4d8c0], [2.88, 0xa8a49c], [3.78, 0xa0705a], [4.5, 0x5c6068], [TURNS, 0xe8ecf0]];

// ---------- Pièces ----------

const surface = (f: Lean, pos: number[], c: number, glow: Glow = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.add(g, 0, 0, 0, c, glow); };
/** Ruban entre deux courbes de la spirale, de `t0` à `t1` en `n` pans, visible du dehors (`a` en bas, `b` en haut) ou du dessus (`a` au bord, `b` au mur) */
function strip(f: Lean, n: number, t0: number, t1: number, a: (t: number) => V3, b: (t: number) => V3, c: number, glow: Glow = false) {
  const pos: number[] = []; for (let i = 0; i < n; i++) { const t = t0 + ((t1 - t0) * i) / n, u = t0 + ((t1 - t0) * (i + 1)) / n; pos.push(...a(t), ...a(u), ...b(u), ...a(t), ...b(u), ...b(t)); } surface(f, pos, c, glow);
}
/** Polygone plan, tourné vers qui le lit dans le sens inverse des aiguilles */
const poly = (f: Lean, q: V3[], c: number, glow: Glow = false) => { const pos: number[] = []; for (let i = 1; i + 1 < q.length; i++) pos.push(...q[0], ...q[i], ...q[i + 1]); surface(f, pos, c, glow); };
const pane = (f: Lean, w: number, h: number, x: number, y: number, z: number, c: number, glow: Glow = false) => f.add(new THREE.PlaneGeometry(w, h), x, y + h / 2, z, c, glow);
const gem = (f: Lean, r: number, x: number, y: number, z: number, c: number, glow: Glow = false, sx = 1, sy = 1, sz = 1) => f.add(new THREE.OctahedronGeometry(r).scale(sx, sy, sz), x, y, z, c, glow);
/** Repère posé sur la rampe : +z vers le dehors, +x vers le haut de la rue ; `d` : la distance au mur */
const lot = (f: Lean, t: number, d = 0, ry = 0, k = 1) => at(f, ...on(t, R(t + 1) + d, Y(t)), ang(t) + ry, k);
/** Pignon en façade et ses deux versants */
function gable(g: Lean, w: number, h: number, d: number, y: number, wall: number, roof: number) {
  const e = w / 2 + 0.022, z = d + 0.02, ye = y - (0.022 * h) / (w / 2), T = y + h;
  poly(g, [[-w / 2, y, d], [w / 2, y, d], [0, T, d]], wall); poly(g, [[0, T, -0.02], [0, T, z], [e, ye, z], [e, ye, -0.02]], roof); poly(g, [[0, T, z], [0, T, -0.02], [-e, ye, -0.02], [-e, ye, z]], roof); poly(g, [[-e, ye - 0.014, z], [0, T - 0.014, z], [0, T, z], [-e, ye, z]], dk(roof, 0.8)); poly(g, [[0, T - 0.014, z], [e, ye - 0.014, z], [e, ye, z], [0, T, z]], dk(roof, 0.8));
}
/** Tente de peaux, ses perches */
function tent(g: Lean, c: number) { g.wall(0.02, 0.135, 0.34, 7, 0, -0.03, 0.09, c); g.add(new THREE.CircleGeometry(0.05, 3, PI / 2).scale(1, 1.5, 1).rotateX(-0.33), 0, 0.075, 0.185, 0x4a3020); for (const [x, z] of [[-0.03, 0.02], [0.03, 0.02], [0, -0.04]]) g.tube([-x, 0.28, 0.09 - z], [x, 0.4, 0.09 + z], 0.006, C.darkwood, false, 3); }
/** Grotte dans le verre : l'arche noire, son feu, ses rochers */
function cave(g: Lean, k: number) { g.add(new THREE.CircleGeometry(0.115, 6, 0, PI).scale(1, 1.5, 1), 0, -0.02, 0.012, 0x3a2c24); g.add(new THREE.CircleGeometry(0.06, 5, 0, PI), 0, -0.01, 0.016, 0xffa040, true); for (let i = 0; i < 5; i++) { const a = (i / 4) * PI; gem(g, 0.055, Math.cos(a) * 0.13, Math.sin(a) * 0.185 + 0.01, 0.015, dk(0x9a948a, 0.85 + H(k, i) * 0.3), false, 1.2, 1, 0.8); } }
function temple(g: Lean, w: number, c: number, roof: number) { g.shell('bd', w, 0.05, 0.13, 0, -0.045, 0.065, dk(MARB, 0.92)); g.shell('bdt', w * 0.86, 0.23, 0.05, 0, 0.005, 0.025, c); pane(g, w * 0.26, 0.15, 0, 0.005, 0.052, LIT, true); for (let i = 0; i < 4; i++) g.wall(0.014, 0.017, 0.225, 4, (i - 1.5) * w * 0.28, 0.005, 0.105, MARB); g.shell('d', w, 0.03, 0.13, 0, 0.23, 0.065, MARB); gable(g, w, 0.09, 0.125, 0.26, MARB, roof); }
function timber(g: Lean, w: number, c: number, roof: number, k: number) {
  const WD = 0x5a3a26; g.shell('bd', w * 0.88, 0.2, 0.08, 0, -0.045, 0.04, 0xb0a898); pane(g, 0.055, 0.11, -w * 0.22, 0, 0.082, WD); pane(g, 0.07, 0.055, w * 0.18, 0.05, 0.082, LIT, true); g.shell('d', w, 0.17, 0.115, 0, 0.15, 0.058, c); for (const x of [-0.5, 0, 0.5]) pane(g, 0.014, 0.17, x * (w - 0.014), 0.15, 0.118, WD); pane(g, w, 0.014, 0, 0.226, 0.119, WD); pane(g, w, 0.014, 0, 0.306, 0.119, WD);
  pane(g, 0.05, 0.05, (k % 2 ? 1 : -1) * w * 0.25, 0.244, 0.12, LIT, true); gable(g, w, 0.15, 0.115, 0.32, c, roof);
}
function brick(g: Lean, w: number, c: number, k: number, smoke = false) {
  g.shell('bdt', w, 0.36, 0.09, 0, -0.045, 0.045, c); for (const y of [0.17, 0.3]) g.shell('d', w + 0.014, 0.014, 0.1, 0, y - 0.012, 0.049, WHITE); pane(g, 0.055, 0.115, -w * 0.28, 0, 0.092, 0x2a4a3a); for (const [x, y] of [[0.02, 0.04], [0.3, 0.04], [-0.28, 0.2], [0.02, 0.2], [0.3, 0.2]]) pane(g, 0.05, 0.075, x * w, y, 0.0925, LIT, true);
  poly(g, [[-w / 2, 0.315, 0.1], [w / 2, 0.315, 0.1], [w / 2 - 0.03, 0.43, 0.03], [-w / 2 + 0.03, 0.43, 0.03]], 0x5a6474); for (const s of [-1, 1]) poly(g, s < 0 ? [[-w / 2, 0.315, 0], [-w / 2, 0.315, 0.1], [-w / 2 + 0.03, 0.43, 0.03], [-w / 2 + 0.03, 0.43, 0]] : [[w / 2, 0.315, 0.1], [w / 2, 0.315, 0], [w / 2 - 0.03, 0.43, 0], [w / 2 - 0.03, 0.43, 0.03]], 0x4e5868); poly(g, [[-w / 2 + 0.03, 0.43, 0.03], [w / 2 - 0.03, 0.43, 0.03], [w / 2 - 0.03, 0.43, 0], [-w / 2 + 0.03, 0.43, 0]], 0x687284);
  g.shell('b', 0.045, smoke ? 0.17 : 0.1, 0.045, (k % 2 ? 1 : -1) * w * 0.3, 0.38, 0.04, dk(c, 0.85));
}
function flats(g: Lean, w: number, c: number, k: number) { g.shell('bd', w, 0.42, 0.06, 0, -0.045, 0.03, HULL); for (let i = 0; i < 2; i++) { const y = 0.02 + i * 0.18, s = (i + k) % 2 ? 1 : -1; pane(g, w * 0.42, 0.11, s * w * 0.22, y, 0.0615, LIT, true); pane(g, w * 0.3, 0.11, -s * w * 0.28, y, 0.0615, c); if (i) { g.shell('d', w * 0.5, 0.014, 0.05, s * w * 0.22, y - 0.012, 0.085, WHITE); g.plate(w * 0.5, 0.05, 0.005, s * w * 0.22, y, 0.108, 0x9ad0e0); } } }
function pod(g: Lean, r: number, neon: number) { g.ball(r, 0, r * 0.75, 0.02, HULL, false, 1.15, 0.95, 0.9); g.add(new THREE.CircleGeometry(r * 0.52, 8), 0, r * 0.85, r * 0.9, 0x2a3a4a); g.add(new THREE.CircleGeometry(r * 0.42, 8), 0, r * 0.85, r * 0.92, LIT, true); g.add(new THREE.TorusGeometry(r * 0.95, 0.008, 3, 9).rotateX(PI / 2).scale(1.15, 1, 0.95), 0, r * 0.35, 0.02, neon, 'neon'); }
/** Bac du bord, sa touffe et sa liane qui pend */
function hanging(f: Lean, t: number, k: number) { const g = at(f, ...on(t, R(t) - 0.012, Y(t) + 0.03), ang(t)), s = 0.8 + H(k, 361) * 0.5, c = [LEAF, 0x7cb050, 0x4f8a48][k % 3]; gem(g, 0.05 * s, 0, 0.022, 0, c, false, 1.7, 0.9, 0.9); for (const [x, w, l] of [[-0.052, 0.026, 0.17], [-0.004, 0.03, 0.3], [0.046, 0.026, 0.22]]) { const L = l * s * (0.75 + H(k, 364 + x * 99) * 0.5); poly(g, [[x - w, 0.03, 0.03], [x - w * 0.8, -L * 0.6, 0.03], [x + 0.004, -L, 0.03], [x + w * 0.9, -L * 0.5, 0.03], [x + w, 0.03, 0.03]], dk(c, x < 0 ? 0.92 : 1.06)); } if (k % 3 === 0) gem(g, 0.022, -0.02, 0.058, 0.012, [0xf27ab8, GOLD, RED][(k / 3) % 3 | 0]); }
/** Le piano à queue en cavale, ses touches vers +z */
function piano(g: Lean) { g.box(0.17, 0.045, 0.1, 0, 0.055, 0, INK); g.box(0.1, 0.045, 0.06, -0.035, 0.055, -0.078, INK); g.box(0.165, 0.01, 0.034, 0, 0.066, 0.064, 0xffffff); for (let i = 0; i < 5; i++) g.box(0.012, 0.008, 0.02, -0.06 + i * 0.03, 0.075, 0.056, INK); g.add(new THREE.PlaneGeometry(0.17, 0.14).rotateX(-0.9), 0, 0.15, -0.055, 0x3a3a44); g.add(new THREE.PlaneGeometry(0.17, 0.14).rotateX(PI - 0.9), 0, 0.149, -0.055, INK); g.tube([0.07, 0.1, 0.02], [0.07, 0.16, -0.035], 0.004, GOLD, false, 3); for (const [x, z] of [[-0.07, 0.03], [0.07, 0.03], [-0.04, -0.09]]) { g.wall(0.012, 0.007, 0.05, 4, x, 0.006, z, INK); gem(g, 0.012, x, 0.008, z, GOLD); } }
/** Le point d'interrogation de néon du prochain étage */
function query(g: Lean, y: number, z: number, s: number, c: number) { for (const [x, u, w, h] of [[-0.025, 0.05, 0.012, 0.03], [0, 0.074, 0.05, 0.012], [0.025, 0.045, 0.012, 0.036], [0.01, 0.036, 0.034, 0.012], [0, 0.02, 0.012, 0.024], [0, 0, 0.013, 0.012]]) g.plate(w * s, h * s, 0.008, x * s, y + u * s, z, c, 'neon'); }

// ---------- Le modèle ----------

/** La tour : la rampe et sa bande blanche, le mur de verre et ses fenêtres, le toit qui finit la spirale. `q` : pans par tour, au pied */
function tower(f: Lean, q: number, glass: number, neon: number, full: boolean) {
  const seg = (t0: number, t1: number) => Math.max(2, Math.round((t1 - t0) * q * (1 - t0 * 0.08)));
  // le soubassement et sa plinthe, qui a les mêmes pans, quatre plus loin
  const w = Math.round(q * 0.95); strip(f, w, 0.045, 1, (t) => on(t, R(t), 0), (t) => on(t, R(t), Y(t) - 0.04), 0xc8ccd0); if (full) strip(f, w - 4, 0.045 + 3.82 / w, 1, (t) => on(t, R(t) + 0.006, 0), (t) => on(t, R(t) + 0.006, 0.07), 0x9aa2aa); let a = 0;
  for (const [b, c] of AGES) { const n = seg(a, b), out = (dy: number) => (t: number) => on(t, R(t) + 0.012, Y(t) + dy); strip(f, n, a, b, (t) => on(t, R(t), Y(t)), (t) => on(t, R(t + 1), Y(t)), c); strip(f, n, a, b, out(-0.05), out(0.03), WHITE); strip(f, a ? n : n - 2, a || 2 * b / n, b, out(-0.068), out(-0.05), neon, 'neon'); if (full) strip(f, n, a, b, out(0.03), (t) => on(t, R(t) - 0.024, Y(t) + 0.03), HULL); a = b; }
  for (let k = 0; k < TURNS; k++) { const n = seg(k, k + 1); strip(f, n, k, k + 1, (t) => on(t, R(t + 1), Y(t)), (t) => on(t, R(t + 1), Y(t + 1) - 0.03), dk(glass, 0.92 + (k % 2) * 0.12)); }
  if (full) for (let k = 0; k < 4; k++) strip(f, seg(k, k + 1), k, k + 1, (t) => on(t, R(t + 1) + 0.0035, Y(t) + 0.452), (t) => on(t, R(t + 1) + 0.0035, Y(t) + 0.468), WHITE);
  strip(f, Math.round(q * 0.6), 4, 5, (t) => on(t, R(t + 1), Y(t + 1) - 0.03), (t) => on(t, 0.001, Y(t + 1) - 0.03), 0xdfe4ea); strip(f, Math.round(q * 0.6), 4, 5, (t) => on(t, R(t + 1) + 0.012, Y(t + 1) - 0.07), (t) => on(t, R(t + 1) + 0.012, Y(t + 1) + 0.01), WHITE);
  { const lo = Y(5) - 0.03, hi = Y(6) - 0.03, r = R(6); poly(f, [on(0, 0, lo), on(0, 0, hi), on(0, r, hi), on(0, r, lo)], dk(glass, 0.92)); const g = f.sub(0, 0, A0 + PI / 2); for (let i = 0; i < 3; i++) for (const u of [0.1, 0.25]) pane(g, 0.125, 0.15, -u, lo + 0.04 + i * 0.195, 0.003, (i + (u > 0.2 ? 1 : 0)) % 2 ? LIT : dk(glass, 0.6), (i + (u > 0.2 ? 1 : 0)) % 2 === 1); }
  for (let k = 0; k < TURNS; k++) { const top = Y(k + 1.5) - Y(k + 0.5) - 0.13; let row = 0; for (let y = 0.5; y < top; y += full ? 0.15 : 0.3, row++) for (let i = 0; i < 9; i++) { const t = k + (i + (row % 2) * 0.45) / 9; if (t + 0.09 > TURNS || H(k * 40 + row * 9 + i, 362) < 0.32) continue; strip(f, full ? 2 : 1, t, t + 0.05 + H(k * 40 + row * 9 + i, 363) * 0.04, (u) => on(u, R(u + 1) + (full ? 0.004 : 0.012), Y(u) + y), (u) => on(u, R(u + 1) + (full ? 0.004 : 0.012), Y(u) + y + (full ? 0.065 : 0.1)), LIT, true); } }
}

function city(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), GLASS = [0x86c4d6, 0x9aa8e4, 0x86ccb0][v], NEON = [0x3ae0ff, 0xff7ac8, 0xc0ff5a][v], VAN = [0xf28a2a, 0x3a9ad8, 0xe85a8a][v];
  const who = (t: number, d: number, ry: number, body: number, o: Parameters<typeof folk>[6], k = 1) => folk(K, lot(f, t, d, ry, k), 0, 0, 0, body, o);
  f.box(2.92, 0.012, 2.92, 0, -0.006, 0, 0xccd0d4); for (const [x, z] of [[1.19, -1.19], [-1.19, -1.19], [1.19, 1.19]]) f.add(new THREE.CircleGeometry(0.42, 3, x * z > 0 ? (x > 0 ? -PI / 4 : (PI * 3) / 4) : x > 0 ? PI / 4 : (-PI * 3) / 4).rotateX(-PI / 2), x * 0.92, 0.0095, z * 0.92, 0x8fb06a);
  tower(f, 26, GLASS, NEON, true);

  // --- Les maisons, âge par âge ---
  const HIDE = [0xb07a4c, 0x8f5f42, 0xc89058]; for (const [t, k] of [[0.13, 0], [0.4, 1], [0.6, 2], [0.86, 0]]) tent(lot(f, t), HIDE[k]); for (const [t, k] of [[0.5, 1], [0.73, 2]]) cave(lot(f, t), k);
  for (const [t, w, c, r] of [[1.06, 0.3, 0xe8c8a0, 0xc8694a], [1.31, 0.34, 0xd88a6a, 0xb8583c], [1.47, 0.28, 0xe8c8a0, 0xc8694a], [1.63, 0.32, 0x8ab0c0, 0xb8583c], [1.8, 0.28, 0xd88a6a, 0xc8694a]]) temple(lot(f, t), w, c, r);
  for (const [t, w, c, r, k] of [[1.97, 0.24, 0xf0e4cc, 0x9a4a34, 0], [2.1, 0.26, 0xe8b888, 0x6a4a3a, 1], [2.36, 0.24, 0xf0e4cc, 0x8a4030, 0], [2.48, 0.26, 0xd8c0a0, 0x6a4a3a, 1], [2.62, 0.24, 0xe8b888, 0x9a4a34, 0], [2.76, 0.24, 0xf0e4cc, 0x6a4a3a, 1]]) timber(lot(f, t), w, c, r, k);
  for (const [t, w, c, k] of [[2.95, 0.24, BRICK, 0], [3.1, 0.24, 0xb86a4a, 1], [3.23, 0.22, BRICK, 0], [3.4, 0.24, 0x8a4434, 1], [3.55, 0.22, 0xb86a4a, 0], [3.69, 0.22, BRICK, 1]]) brick(lot(f, t), w, c, k, k === 1);
  for (const [t, k] of [[3.1, 0], [3.4, 1]]) { const [x, y, z] = lot(f, t, 0.04).w(0.066, 0.56, 0); K.smoke(x, y, z, k); }
  for (const [t, w, c, k] of [[3.85, 0.22, 0xe8745a, 0], [4.03, 0.22, 0x5aa0b8, 1], [4.2, 0.2, 0xf0c040, 0], [4.38, 0.2, 0x7ab87a, 1]]) flats(lot(f, t), w, c, k);
  for (const [t, r] of [[4.56, 0.1], [4.7, 0.085], [4.83, 0.1]]) pod(lot(f, t), r, NEON);
  for (let k = 0; k < 27; k++) { const t = 0.27 + k * 0.176; if (Math.abs(t - 1.2) > 0.05 && Math.abs(t - 2.27) > 0.07) hanging(f, t, k); }
  // les caves de la rampe : quatre portes éclairées dans le soubassement, ses œils-de-bœuf
  for (const t of [0.39, 0.53, 0.67, 0.81, 0.94]) { const g = at(f, ...on(t, R(t), 0), ang(t)), y = Y(t) - 0.2; g.add(new THREE.CircleGeometry(0.058, 8), 0, y, 0.008, WHITE); g.add(new THREE.CircleGeometry(0.044, 8), 0, y, 0.011, LIT, true); }
  for (const t of [0.46, 0.6, 0.74, 0.88]) { const g = at(f, ...on(t, R(t), 0), ang(t)), h = Math.min(0.3, Y(t) - 0.24); g.plate(0.26, h + 0.03, 0.02, 0, 0, 0.004, WHITE); pane(g, 0.21, h, 0, 0, 0.016, LIT, true); pane(g, 0.05, h * 0.62, -0.04 + H(t * 99, 3) * 0.08, 0, 0.018, 0x4a5a7a); }

  // --- En bas : l'arche en défenses de mammouth, le camion coincé dessous, le chauffeur, le gardien des cavernes ---
  { const g = lot(f, 0.098), B = 0xf0e4c4; for (const s of [-1, 1]) { const z = (u: number) => 0.135 + s * u; limb(g, [0, -0.03, z(0.115)], [0, 0.16, z(0.13)], 0.022, 0.02, B, 5); limb(g, [0, 0.16, z(0.13)], [0, 0.265, z(0.085)], 0.02, 0.015, B, 5); limb(g, [0, 0.265, z(0.085)], [0, 0.3, z(-0.02)], 0.015, 0.004, B, 5); } g.box(0.02, 0.05, 0.055, 0, 0.285, 0.135, 0xe8dcc0); for (const s of [-1, 1]) gem(g, 0.012, -0.012, 0.312, 0.135 + s * 0.014, INK); }
  tilted(f, ...on(0.062, R(1.062) + 0.13, Y(0.062)), ang(0.062), 0.14, (g) => { g.box(0.27, 0.2, 0.155, -0.05, 0.05, 0, VAN); g.plate(0.2, 0.05, 0.004, -0.05, 0.13, 0.0785, WHITE); g.box(0.1, 0.12, 0.15, 0.14, 0.04, 0, HULL); g.box(0.012, 0.055, 0.12, 0.187, 0.092, 0, 0x7ab8d0); pane(g, 0.055, 0.05, 0.145, 0.095, 0.0765, 0x7ab8d0); for (const z of [-0.045, 0.045]) g.box(0.012, 0.018, 0.024, 0.19, 0.05, z, LIT, true); for (const x of [-0.12, 0.12]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 8).rotateX(PI / 2), x, 0.036, s * 0.068, INK); for (const [x, y, w, c] of [[-0.11, 0.25, 0.1, 0x8a5ad0], [0.0, 0.25, 0.08, 0xd8b070], [-0.06, 0.29, 0.07, 0x5ab06a]]) g.box(w, 0.045, 0.09, x, y, 0, c); });
  folk(K, f, -0.98, 1.16, 1.2, VAN, { legs: DARK, hat: 'cap', hatColor: VAN, skin: SK[0], L: [-0.03, 0.2, 0.01], R: [0.03, 0.2, 0.01] });
  who(0.122, 0.2, -PI / 2 - 0.5, 0x9a6a3c, { skirt: 0x7a5030, long: true, hair: 0x3a2418, beard: [0x3a2418, 0.03], skin: SK[1], R: [0.05, 0.2, 0.03], L: [-0.05, 0.08, 0.02], work: { s: 1, amp: 0.3, freq: 2.2, tool: (q) => { limb(q, [0.05, 0.19, 0.03], [0.06, 0.31, 0.03], 0.008, 0.022, C.wood, 5); } } });
  // le canapé et le lampadaire tombés du camion
  { const g = f.sub(-1.12, 0.86, 0.7); g.box(0.17, 0.045, 0.075, 0, 0, 0, 0xb84a6a); g.box(0.17, 0.09, 0.022, 0, 0, -0.045, 0xb84a6a); for (const s of [-1, 1]) g.box(0.022, 0.07, 0.08, s * 0.085, 0, 0, 0xa03e5c); g.cyl(0.004, 0.004, 0.2, 3, 0.15, 0, -0.03, GOLD); g.wall(0.02, 0.042, 0.05, 6, 0.15, 0.19, -0.03, LIT, true); }

  // --- L'artiste des cavernes : son bison et ses mains sur les vitres neuves, le robot qui efface ---
  { const t = 0.215, g = lot(f, t, 0.008), O = 0xb8502a; g.add(new THREE.CircleGeometry(0.1, 7).scale(1.5, 0.75, 1), 0, 0.74, 0.004, O); g.add(new THREE.CircleGeometry(0.06, 6), 0.12, 0.76, 0.005, dk(O, 0.8)); g.add(new THREE.CircleGeometry(0.07, 5).scale(1, 0.9, 1), 0.04, 0.8, 0.0045, dk(O, 0.9)); for (const x of [-0.11, -0.07, 0.03, 0.08]) pane(g, 0.018, 0.09, x, 0.61, 0.004, O); for (const x of [0.14, 0.17]) poly(g, [[x, 0.8, 0.005], [x + 0.02, 0.8, 0.005], [x + 0.034, 0.86, 0.005]], INK); poly(g, [[-0.14, 0.76, 0.004], [-0.2, 0.68, 0.004], [-0.13, 0.73, 0.004]], O);
    for (const [x, y] of [[-0.24, 0.86], [-0.17, 0.92]]) { pane(g, 0.032, 0.03, x, y, 0.004, 0xd87838); for (let i = 0; i < 4; i++) pane(g, 0.006, 0.026, x - 0.012 + i * 0.008, y + 0.03, 0.004, 0xd87838); }
    for (const s of [-1, 1]) g.tube([-0.11 + s * 0.03, 0, 0.13], [-0.11 + s * 0.03, 0.56, 0.03], 0.007, C.wood, false, 3); for (let i = 1; i < 7; i++) g.tube([-0.14, i * 0.08, 0.13 - i * 0.0143], [-0.08, i * 0.08, 0.13 - i * 0.0143], 0.006, C.wood, false, 3);
    folk(K, at(g, -0.11, 0.46, 0.085, PI), 0, 0, 0, 0x9a6a3c, { skirt: 0x8a5a34, long: true, hair: 0x6a3a1a, skin: SK[0], L: [-0.05, 0.2, 0.04], R: [0.03, 0.12, 0.04], work: { s: -1, amp: 0.2, freq: 1.6 } });
    const r = at(g, 0.36, 0.72, 0.05); r.box(0.09, 0.08, 0.06, 0, 0, 0, HULL); pane(r, 0.06, 0.026, 0, 0.04, 0.031, NEON, 'neon'); r.tube([-0.045, 0.04, 0], [-0.11, 0.07, -0.02], 0.007, STEEL, false, 4); r.box(0.045, 0.07, 0.02, -0.12, 0.05, -0.025, GOLD); for (const s of [-1, 1]) r.tube([s * 0.035, 0.08, 0], [s * 0.035, 0.38, -0.01], 0.003, INK, false, 3); r.cup(0.024, 0.018, 0.035, 6, 0.06, -0.03, 0.01, 0x3a7ad8); }

  // --- Le piano dévale la rampe, les déménageurs derrière, la rue antique se sauve ---
  tilted(f, ...on(1.19, R(2.19) + 0.12, Y(1.19) + 0.012), ang(1.19) - 0.25, 0.2, (g) => piano(g)); { const g = lot(f, 1.19, 0.12); for (const [x, y, z] of [[-0.05, 0.27, 0.02], [0.05, 0.33, -0.02], [0.14, 0.26, 0.03]]) { gem(g, 0.017, x, y, z, INK, false, 1.2, 0.8, 0.6); g.box(0.005, 0.055, 0.005, x + 0.016, y, z, INK); g.box(0.022, 0.012, 0.005, x + 0.025, y + 0.045, z, INK); } }
  for (const [t, d, sk, hr] of [[1.236, 0.13, SK[0], 0x4a2a1a], [1.27, 0.07, SK[2], 0x1a1414]]) who(t, d, -PI / 2, VAN, { legs: DARK, hat: 'cap', hatColor: VAN, skin: sk, hair: hr, step: 0.045, L: [-0.03, 0.19, 0.06], R: [0.03, 0.17, 0.07] });
  for (const [t, d, c, sk, hr] of [[1.145, 0.13, 0xf8f4ea, SK[0], 0x6a4a2a], [1.108, 0.17, 0x8a5ad0, SK[1], 0xb0a8a0]]) who(t, d, -PI / 2, c, { skirt: c, long: c !== 0xf8f4ea, skin: sk, hair: hr, L: [-0.05, 0.21, 0.02], R: [0.05, 0.21, 0.02] });
  { const g = lot(f, 1.4, 0.13, -0.3); barrel(g, 0, 0.055, 0, 0.055, 0.13, C.wood, true); folk(K, g, 0.1, 0, PI / 2 - 0.3, SK[0], { sit: true, legs: SK[0], hair: 0xd8d4cc, beard: [0xd8d4cc, 0.04], bald: true, skin: SK[0], y: 0.01, L: [-0.04, 0.05, 0.03], R: [0.04, 0.12, 0.04] }); }

  // --- Les autres rues ---
  who(0.31, 0.15, 0.3, 0x8a5a34, { skirt: 0x8a5a34, long: true, hair: 0x2a1a10, skin: SK[2], L: [-0.02, 0.1, 0.05], R: [0.02, 0.1, 0.05] }); { const g = lot(f, 0.335, 0.16); for (let i = 0; i < 4; i++) gem(g, 0.02, Math.cos(i * 1.57) * 0.04, 0.006, Math.sin(i * 1.57) * 0.04, 0x8a867e); g.cone(0.026, 0.07, 5, 0, 0.005, 0, 0xffa030, true); }
  who(2.19, 0.1, 0.5, 0xb8c0c8, { legs: 0x8a929a, hat: 'helmet', hatColor: 0xb8c0c8, skin: SK[0], apron: RED, L: [-0.045, 0.1, 0.03], R: [0.045, 0.12, 0.03] }); who(2.235, 0.11, -PI / 2, 0x4a8a5a, { skirt: 0x7a4a2a, long: true, apron: WHITE, skin: SK[1], hair: 0xc8602a, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] });
  who(3.165, 0.085, 0.4, 0x2c2c38, { legs: 0x3a3a48, hat: 'top', hatColor: INK, skin: SK[0], beard: [0x4a2a1a, 0.012, 0.036], L: [-0.045, 0.09, 0.02], R: [0.045, 0.1, 0.03] }); who(3.315, 0.09, 0.2, 0x7a3a6a, { skirt: 0x7a3a6a, long: true, hat: 'brim', hatColor: 0x7a3a6a, skin: SK[1], L: [-0.03, 0.1, 0.03], R: [0.04, 0.16, 0.03] });
  who(4.115, 0.075, PI / 2, 0xe8483a, { legs: 0x3a5a9a, skin: SK[2], hair: 0x1a1414, step: 0.045, L: [-0.04, 0.13, 0.05], R: [0.04, 0.11, 0.0] }); who(4.28, 0.07, 0.4, 0xf2c23a, { legs: 0x4a6a9a, long: true, hair: 0xe8c060, skin: SK[0], L: [-0.03, 0.08, 0.02], R: [0.045, 0.2, 0.05], work: { s: 1, amp: 0.1, freq: 0.8, tool: (q) => q.box(0.022, 0.036, 0.005, 0.045, 0.2, 0.056, INK) } });

  // --- Le maglev : l'anneau, ses bras, la gare et sa passerelle, la rame et le chevalier sur le toit ---
  f.add(new THREE.TorusGeometry(RM, 0.036, 4, 30).rotateX(PI / 2).scale(1, 0.8, 1), 0, YM, 0, HULL); f.add(new THREE.TorusGeometry(RM, 0.009, 3, 30).rotateX(PI / 2), 0, YM - 0.032, 0, NEON, 'neon'); for (let k = 0; k < 5; k++) { const a = 0.2 + (k / 5) * PI * 2; limb(f, [Math.sin(a) * 0.74, YM - 0.3, Math.cos(a) * 0.74], [Math.sin(a) * RM, YM - 0.02, Math.cos(a) * RM], 0.034, 0.018, WHITE, 5); }
  { const T = 2.27, g = at(f, ...on(T, 0, Y(T)), ang(T)); g.box(0.13, 0.018, 0.3, 0, -0.01, R(T) + 0.14, HULL); for (const s of [-1, 1]) g.plate(0.004, 0.05, 0.28, s * 0.064, 0.008, R(T) + 0.14, 0x9ad0e0, false, 0, 0); g.box(0.42, 0.02, 0.13, 0, -0.01, 1.13, HULL); g.plate(0.42, 0.012, 0.006, 0, -0.006, 1.197, NEON, 'neon'); for (const s of [-1, 1]) g.tube([s * 0.19, 0, 1.08], [s * 0.19, 0.27, 1.08], 0.008, WHITE, false, 4); g.add(pill(0.46, 0.15, 0.014, 0.05, 1).rotateX(-PI / 2), 0, 0.275, 1.12, WHITE); g.box(0.12, 0.05, 0.01, 0, 0.215, 1.14, DARK); pane(g, 0.09, 0.02, 0, 0.23, 1.146, NEON, 'neon');
    folk(K, at(g, 0.13, 0.01, 1.12, -0.3), 0, 0, 0, 0x5ab06a, { legs: DARK, skin: SK[0], hair: 0x8a4a2a, L: [-0.04, 0.09, 0.02], R: [0.04, 0.09, 0.02] }); folk(K, at(g, -0.12, 0.01, 1.11, 0.4), 0, 0, 0, 0xf8f4ea, { skirt: 0xf8f4ea, skin: SK[1], hair: 0x4a3426, L: [-0.04, 0.09, 0.02], R: [0.02, 0.15, 0.04] }); }
  { const piv: V3 = f.w(0, YM, 0), g = f.on(K.turn(piv, [0, 1, 0], 0.1), piv); for (let k = 0; k < 3; k++) { const c = at(g, ...([Math.sin(k * 0.215) * RM, YM + 0.032, Math.cos(k * 0.215) * RM] as V3), k * 0.215); c.add(pill(0.105, 0.1, 0.25, 0.034, 1).rotateY(PI / 2), 0, 0.056, 0, HULL); for (const s of [-1, 1]) c.plate(0.2, 0.036, 0.003, 0, 0.055, s * 0.054, k % 2 ? LIT : 0xffeec0, 'neon'); c.plate(0.25, 0.008, 0.112, 0, 0.002, 0, NEON, 'neon', 0, 0); if (k === 2) { c.add(new THREE.ConeGeometry(0.052, 0.09, 6).rotateZ(-PI / 2), 0.165, 0.05, 0, HULL); c.plate(0.03, 0.03, 0.09, 0.15, 0.062, 0, DARK, false, 0.5); } }
    const c = at(g, Math.sin(0.215) * RM, YM + 0.138, Math.cos(0.215) * RM, 0.215 + PI / 2), S: ModelKit = { ...K, fan: undefined }; folk(S, c, 0, 0, 0, 0xb8c0c8, { legs: 0x8a929a, hat: 'helmet', hatColor: 0xb8c0c8, skin: SK[0], step: 0.04, L: [-0.06, 0.13, 0.02], R: [0.045, 0.12, 0.04] }); limb(c, [0.045, 0.11, -0.1], [0.045, 0.15, 0.32], 0.008, 0.004, RED, 5); c.plate(0.05, 0.06, 0.008, -0.062, 0.09, 0.03, 0x3a5ab0); poly(c, [[0, 0.13, -0.02], [-0.03, 0.05, -0.1], [0.03, 0.05, -0.1]], RED); poly(c, [[0, 0.13, -0.02], [0.03, 0.05, -0.1], [-0.03, 0.05, -0.1]], RED); }

  // --- L'ascenseur de verre et la file de tous les âges ---
  { const g = f.sub(-1.2, 1.2, -PI / 4), T = YM + 0.02; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(0.014, T + 0.3, 0.014, x * 0.085, 0, z * 0.085, WHITE); for (let k = 0; k < 6; k++) g.shell('tb', 0.18, 0.018, 0.18, 0, 0.36 + k * 0.42, 0, HULL); g.shell('', 0.2, 0.03, 0.2, 0, T + 0.3, 0, PEARL); g.box(0.02, 0.03, 0.02, 0, T + 0.33, 0, RED, 'neon'); g.box(0.14, 0.02, 0.36, 0, T - 0.02, -0.24, HULL); g.shell('b', 0.14, 0.22, 0.14, 0, 1.5, 0, 0x9ad8e8, 'neon'); g.box(0.06, 0.1, 0.045, 0, 1.52, 0.055, 0x7a5030); pane(g, 0.13, 0.03, 0, 0.27, 0.095, NEON, 'neon'); g.box(0.17, 0.012, 0.17, 0, 0, 0, PEARL); }
  const file: [number, Parameters<typeof folk>[6]][] = [[0x9a6a3c, { skirt: 0x7a5030, long: true, hair: 0x3a2418, beard: [0x3a2418, 0.03], skin: SK[1] }], [0xf8f4ea, { skirt: 0xf8f4ea, hair: 0x6a4a2a, skin: SK[0] }], [0xb8c0c8, { legs: 0x8a929a, hat: 'helmet', hatColor: 0xb8c0c8, skin: SK[0] }], [0x2c2c38, { legs: 0x3a3a48, hat: 'top', hatColor: INK, skin: SK[0] }], [0x5ab06a, { legs: 0x3a5a9a, hair: 0xc8602a, skin: SK[2], L: [-0.02, 0.12, 0.05], R: [0.02, 0.12, 0.05] }], [HULL, { legs: PEARL, hat: 'helmet', hatColor: HULL, skin: SK[3] }]];
  file.forEach(([c, o], k) => folk(K, f, -0.99 + k * 0.135, 1.4, -PI / 2 + (k % 2) * 0.25, c, o)); for (const s of [0, 1, 2]) { f.cyl(0.008, 0.012, 0.09, 5, -1.0 + s * 0.36, 0, 1.455, GOLD); if (s) f.tube([-1.36 + s * 0.36, 0.08, 1.455], [-1.0 + s * 0.36, 0.08, 1.455], 0.006, RED, false, 3); }

  // --- Les coins : le matelas tendu pour le piano, le petit mammouth qui broute, la soucoupe garée ---
  { const g = f.sub(1.17, 1.2, PI / 4); g.box(0.3, 0.045, 0.17, 0, 0.09, 0, WHITE); for (const x of [-0.08, 0.02, 0.12]) g.plate(0.03, 0.047, 0.172, x - 0.02, 0.089, 0, 0x5a9ad0, false, 0, 0); for (const s of [-1, 1]) folk(K, g, s * 0.21, 0, -s * PI / 2, s < 0 ? 0xe8483a : 0x3ac0a0, { legs: DARK, hair: s < 0 ? 0x2a2020 : 0xe8c060, long: s > 0, skin: SK[s < 0 ? 2 : 0], L: [-0.045, 0.11, 0.06], R: [0.045, 0.11, 0.06] }); }
  calf(f, 1.17, -1.2, -2.2, 0x94684a); for (const [x, z, s] of [[1.36, -1.0, 1], [0.98, -1.36, 0.8], [-1.36, -0.98, 0.9], [1.38, 0.86, 0.75]]) { f.wall(0.014, 0.022, 0.13 * s, 5, x, 0, z, C.wood); f.ball(0.085 * s, x, 0.2 * s, z, LEAF, false, 1, 1.15, 1); }
  { const g = f.sub(-1.16, -1.16, 0.6); g.cyl(0.05, 0.13, 0.04, 10, 0, 0.06, 0, STEEL); g.cup(0.13, 0.06, 0.03, 10, 0, 0.03, 0, PEARL); g.ball(0.05, 0, 0.105, 0, 0x7ae0f0, 'neon', 1, 0.8, 1); g.wall(0.1315, 0.1315, 0.008, 10, 0, 0.056, 0, NEON, 'neon'); for (let k = 0; k < 3; k++) g.tube([Math.sin(k * 2.1) * 0.05, 0.035, Math.cos(k * 2.1) * 0.05], [Math.sin(k * 2.1) * 0.085, 0, Math.cos(k * 2.1) * 0.085], 0.006, STEEL, false, 3); g.box(0.006, 0.16, 0.006, 0.19, 0, 0.02, STEEL); g.box(0.07, 0.07, 0.006, 0.19, 0.14, 0.02, 0x2a5ad0); pane(g, 0.014, 0.046, 0.18, 0.152, 0.0245, WHITE); g.add(new THREE.RingGeometry(0.008, 0.019, 6), 0.196, 0.186, 0.0245, WHITE); }

  // --- Tout en haut : le chantier du prochain âge, la grue et son module mystère, le chef qui tient son plan à l'envers ---
  { const CR = GOLD, y0 = Y(5.3), y1 = 6.62; f.shell('tb', 0.066, y1 - y0, 0.066, 0, y0, 0, CR); for (let k = 0; k < 8; k++) for (let s = 0; s < 4; s++) { const g = f.sub(0, 0, s * PI / 2), y = y0 + 0.42 + k * 0.125, u = k % 2 ? 1 : -1; poly(g, [[-0.028, y, 0.0345], [0.028, y, 0.0345], [u * 0.028, y + 0.09, 0.0345]], INK); }
    const g = f.sub(0, 0, 1.0); g.box(0.045, 0.05, 1.02, 0, y1, 0.24, CR); g.tube([0, y1 + 0.03, 0.72], [0, y1 + 0.17, 0], 0.006, STEEL, false, 3); g.tube([0, y1 + 0.03, -0.24], [0, y1 + 0.17, 0], 0.006, STEEL, false, 3); g.box(0.022, 0.18, 0.022, 0, y1, 0, CR); g.box(0.02, 0.02, 0.02, 0, y1 + 0.18, 0, RED, 'neon'); g.box(0.09, 0.09, 0.08, 0, y1 - 0.05, -0.23, 0x7a828c); g.box(0.075, 0.09, 0.08, 0.06, y1 - 0.09, 0.05, HULL); g.plate(0.06, 0.05, 0.004, 0.06, y1 - 0.065, 0.091, LIT, true);
    const piv = g.w(0, y1, 0.62), q = f.sub(Math.sin(1.0) * 0.62, Math.cos(1.0) * 0.62, 0.63).on(K.sway(piv, [0.4, 0, 1], 0.05, 0.45), piv); q.tube([0, y1, 0], [0, 5.95, 0], 0.005, INK, false, 3); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q.tube([0, 5.95, 0], [x * 0.12, 5.79, z * 0.085], 0.004, INK, false, 3); q.box(0.28, 0.24, 0.2, 0, 5.55, 0, HULL); q.box(0.29, 0.016, 0.21, 0, 5.66 + 0.125, 0, NEON, 'neon'); for (const s of [0, 1]) { const u = q.sub(0, 0, s * PI); pane(u, 0.2, 0.18, 0, 5.575, 0.1015, 0x2a3a5a); query(u, 5.59, 0.105, 1.7, NEON); }
    const roof = (t: number, r: number, ry: number) => at(f, ...on(t, r, Y(t + 1) - 0.03), ang(t) + ry);
    folk(K, roof(4.16, 0.27, 0.5), 0, 0, 0, 0xf28a2a, { legs: DARK, hat: 'helmet', hatColor: GOLD, skin: SK[0], L: [-0.05, 0.22, 0.02], R: [0.05, 0.22, 0.02], work: { s: 1, amp: 0.35, freq: 1.8 } }); { const h = folk(K, roof(4.36, 0.25, -0.4), 0, 0, 0, HULL, { legs: 0x3a4456, hat: 'helmet', hatColor: WHITE, skin: SK[1], L: [-0.035, 0.12, 0.055], R: [0.035, 0.12, 0.055] }); h.plate(0.1, 0.07, 0.003, 0, 0.09, 0.062, 0x3a6ab8); }
    for (const t of [4.55, 4.7]) { const u = roof(t, 0.2, 0); u.box(0.09, 0.05, 0.07, 0, 0, 0, t > 4.6 ? C.wood : 0xb8bec6); } gem(roof(4.85, 0.24, 0), 0.07, 0, 0.05, 0, LEAF, false, 1.2, 0.9, 1.2); }
}
function far(q: Parts, v: number) {
  const f = new Lean(q), GLASS = [0x86c4d6, 0x9aa8e4, 0x86ccb0][v], NEON = [0x3ae0ff, 0xff7ac8, 0xc0ff5a][v], VAN = [0xf28a2a, 0x3a9ad8, 0xe85a8a][v]; f.box(2.92, 0.012, 2.92, 0, -0.006, 0, 0xccd0d4); tower(f, 13, GLASS, NEON, false);
  const HOUSES: [number, number, number, number][] = [[0.13, 0.2, 0.3, 0xb07a4c], [0.4, 0.2, 0.3, 0x8f5f42], [0.6, 0.2, 0.3, 0xc89058], [0.86, 0.2, 0.3, 0xb07a4c], [1.06, 0.3, 0.33, MARB], [1.31, 0.32, 0.33, 0xd88a6a], [1.63, 0.32, 0.33, MARB], [1.97, 0.24, 0.42, 0xf0e4cc], [2.1, 0.24, 0.42, 0xe8b888], [2.42, 0.36, 0.42, 0xd8c0a0], [2.7, 0.34, 0.42, 0xf0e4cc], [2.95, 0.24, 0.42, BRICK], [3.16, 0.4, 0.42, 0xb86a4a], [3.4, 0.24, 0.42, 0x8a4434], [3.62, 0.4, 0.42, BRICK], [3.85, 0.22, 0.38, HULL], [4.1, 0.34, 0.38, HULL], [4.38, 0.2, 0.38, HULL], [4.7, 0.3, 0.16, HULL]];
  for (const [t, w, h, c] of HOUSES) { const g = lot(f, t); g.shell('bd', w, h, 0.1, 0, -0.03, 0.05, c); pane(g, w * 0.5, 0.08, 0, 0.06, 0.103, LIT, true); } for (let k = 0; k < 13; k++) { const t = 0.3 + k * 0.36; gem(at(f, ...on(t, R(t), Y(t)), ang(t)), 0.08, 0, 0, 0, LEAF, false, 1.6, 1.2, 0.8); }
  { const g = lot(f, 0.062, 0.13); g.box(0.36, 0.24, 0.155, 0, 0.03, 0, VAN); lot(f, 1.19, 0.12).box(0.17, 0.09, 0.14, 0, 0.03, 0, INK); } f.add(new THREE.TorusGeometry(RM, 0.036, 3, 18).rotateX(PI / 2), 0, YM, 0, HULL); for (let k = 0; k < 5; k++) { const a = 0.2 + (k / 5) * PI * 2; f.tube([Math.sin(a) * 0.74, YM - 0.3, Math.cos(a) * 0.74], [Math.sin(a) * RM, YM, Math.cos(a) * RM], 0.024, WHITE, false, 3); }
  { const g = at(f, ...on(2.27, 0, Y(2.27)), ang(2.27)); g.box(0.13, 0.018, 0.3, 0, -0.01, R(2.27) + 0.14, HULL); g.box(0.42, 0.02, 0.13, 0, -0.01, 1.13, HULL); g.box(0.46, 0.014, 0.15, 0, 0.27, 1.12, WHITE); } { const g = f.sub(-1.2, 1.2, -PI / 4); g.shell('b', 0.16, YM + 0.32, 0.16, 0, 0, 0, 0xa8d4e0); g.box(0.14, 0.02, 0.36, 0, YM, -0.24, HULL); }
  [0x9a6a3c, 0xf8f4ea, 0xb8c0c8, 0x2c2c38, 0x5ab06a, HULL].forEach((c, k) => blob(f, -0.99 + k * 0.135, 1.4, 0, c)); f.sub(1.17, 1.2, PI / 4).box(0.5, 0.06, 0.17, 0, 0.08, 0, WHITE); f.ball(0.1, 1.17, 0.09, -1.2, 0x94684a); f.cyl(0.05, 0.13, 0.07, 7, -1.16, 0.03, -1.16, STEEL);
  { const g = f.sub(0, 0, 1.0); g.box(0.05, 6.62 - Y(5.3), 0.05, 0, Y(5.3), 0, GOLD); g.box(0.045, 0.05, 1.02, 0, 6.62, 0.24, GOLD); g.box(0.022, 0.18, 0.022, 0, 6.62, 0, GOLD); }
}

export function arcologyModel(p: Parts, K: ModelKit, v: number) { const w = ((v % 3) + 3) % 3; city(p, K, w); if (K.far) far(K.far(), w); }
