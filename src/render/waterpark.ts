import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, H, dk, neonWord } from './maquette';
import { folk } from './barber';
import { ground, tufts } from './stable';
import { WATER_FALL, WATER_SURF, curtainWater, discWater, fallWater, rectWater, ringWater, splashWater, waterSeed, waterTint } from './buildingWater';
import { BULBS, NEONS, canvas, star, strand } from './circus';
import type { Rail } from './funfair';

/**
 * Le parc aquatique (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 14h, 25 déc. 2026), âges 4 et 5, de -1,5 à
 * 1,5, l'entrée vers +z.
 * - Époque moderne, l'hippopotame à la bouée : il est assis dans le grand bassin, une bouée canard autour du ventre, et on
 *   glisse sur sa langue. Autour, la tour à spirale, le kamikaze, la rivière à bouées, la plage. Papi a fait la bombe, les
 *   juges lèvent leurs notes.
 * - Âge futuriste, la vague sur pause : une vague géante figée au-dessus des transats, on y surfe, on y glisse, et personne ne
 *   s'inquiète. Le maître-nageur dort, un petit tend la main vers le bouton « lecture ».
 * Les baigneurs qui glissent sont animés par `fairground.ts` sur `slidePaths` : les toboggans sont dessinés sur les mêmes points.
 */
const WHITE = 0xf4f2ee, GOLD = 0xe8b83a, STEEL = 0xc4ccd6, SAND = 0xecd8a4, DECK = 0xe6ded0, AQUA = 0x4cc4de, FOAM = 0xf2fbff, CYAN = 0x5ae8ff;
type Glow = boolean | 'neon';

/* ------------------------------------------- Les toboggans, que partage fairground.ts ------------------------------------------- */
/** Un toboggan : sa ligne du départ à l'arrivée ; kind 0 à plat dos, 1 dans une bouée, 2 à trois sur un radeau, 3 debout sur une planche */
export interface SlidePath { pts: Rail[]; kind: number }
/** Ligne lissée par les points `ctl`, en `n` pas ; `bank` : elle penche vers l'intérieur des virages */
function line(ctl: V3[], n: number, bank = 0): Rail[] {
  const c = new THREE.CatmullRomCurve3(ctl.map((q) => new THREE.Vector3(...q)), false, 'centripetal'), P = Array.from({ length: n + 1 }, (_, k) => c.getPoint(k / n));
  return P.map((p, k) => {
    const a = P[Math.max(0, k - 1)], b = P[Math.min(n, k + 1)], d = b.clone().sub(a).normalize(), up = new THREE.Vector3(0, 1, 0);
    if (bank && k && k < n) up.addScaledVector(b.clone().sub(p).normalize().sub(p.clone().sub(a).normalize()), bank);
    return { p, up: up.addScaledVector(d, -up.dot(d)).normalize() };
  });
}
/** L'hippopotame : son pied et son orientation ; la tour de la spirale ; le grand bassin */
const HIPPO = { x: 0.5, z: -0.84, ry: 0.22 }, HUB = { x: -0.98, z: -0.92, r: 0.29 }, POOL4 = { x: 0.52, z: -0.5, r: 0.86 };
const mouth = (y: number, z: number): V3 => [HIPPO.x + Math.sin(HIPPO.ry) * z, y, HIPPO.z + Math.cos(HIPPO.ry) * z];

/** La vague figée : la coupe (z, y) du dos à la crête puis dans le creux, et ce qu'il en reste le long de x */
const WAVE: [number, number, number][] = [[-1.42, 0, 0.5], [-1.37, 0.36, 0.4], [-1.22, 0.76, 0.3], [-0.98, 1.08, 0.2], [-0.66, 1.24, 0.11], [-0.32, 1.21, 0.05], [-0.06, 1.0, 0], [-0.24, 1.04, 0.02], [-0.52, 0.98, 0.07], [-0.78, 0.78, 0.14], [-0.92, 0.5, 0.2], [-0.88, 0.24, 0.15], [-0.7, 0.08, 0.07], [-0.42, 0.02, 0]];
const swell = (x: number) => { const t = Math.max(0, Math.min(1, (x + 0.45) / 1.5)); return 1 - 0.8 * t * t * (3 - 2 * t); };
/** Un point de la vague : `j` le long de la coupe (0 à 13), en x ; elle recule et baisse vers la droite */
function crest(x: number, j: number): V3 {
  const a = WAVE[Math.floor(j)], b = WAVE[Math.min(13, Math.floor(j) + 1)], t = j - Math.floor(j), s = swell(x), k = 0.5 + 0.5 * s;
  return [x, (a[1] + (b[1] - a[1]) * t) * s, -1.42 + (a[0] + (b[0] - a[0]) * t + 1.42) * k];
}
const slides = new Map<number, SlidePath[]>();
/** Les toboggans du grand parc aquatique, du départ en haut à l'arrivée dans l'eau (repère du modèle) */
export function slidePaths(age: number): SlidePath[] {
  const g = Math.max(4, Math.min(5, age)), old = slides.get(g); if (old) return old;
  let out: SlidePath[];
  if (g === 4) {
    const helix: V3[] = Array.from({ length: 19 }, (_, k) => { const t = k / 18, a = PI / 2 + (1 - t) * PI * 4.25; return [HUB.x + Math.cos(a) * HUB.r, 0.96 - 0.72 * t, HUB.z + Math.sin(a) * HUB.r]; });
    out = [
      { kind: 0, pts: line([[-1.36, 0.99, -1.0], [-1.36, 0.97, -0.9], [-1.36, 0.74, -0.74], [-1.36, 0.36, -0.54], [-1.36, 0.13, -0.32], [-1.36, 0.075, -0.1], [-1.36, 0.062, 0.12]], 14) },
      { kind: 1, pts: line([...helix, [-0.72, 0.17, -0.62], [-0.42, 0.11, -0.6], [-0.12, 0.065, -0.57]], 46, 0.9) },
      { kind: 2, pts: line([mouth(0.81, 0.04), mouth(0.8, 0.22), mouth(0.73, 0.4), mouth(0.5, 0.57), mouth(0.26, 0.72), mouth(0.11, 0.88), mouth(0.065, 1.06)], 16) },
    ];
  } else {
    // le surfeur serpente dans le creux, puis file sur le lagon ; la bouée suit la crête ; le radeau descend un ruban d'eau
    const surf = line([...[-1.3, -1.0, -0.7, -0.4, -0.1, 0.2, 0.46].map((x, k) => crest(x, [9.6, 8.7, 10.4, 11, 9.3, 8.8, 10.6][k])), [0.68, 0.1, -0.62], [0.82, 0.07, -0.3], [0.88, 0.065, 0.0]], 34);
    for (const r of surf) if (r.p.x < 0.55) r.up.set(0, 0.8, 0.62).normalize();
    out = [
      { kind: 3, pts: surf },
      { kind: 1, pts: line([...[-1.15, -0.8, -0.45, -0.1, 0.25, 0.6, 0.9].map((x) => { const q = crest(x, 4.3); return [q[0], q[1] + 0.03, q[2]] as V3; }), [1.16, 0.19, -0.82], [1.26, 0.1, -0.52], [1.16, 0.065, -0.2]], 34, 0.5) },
      { kind: 2, pts: line([[-1.2, 1.29, -0.62], [-1.18, 1.27, -0.4], [-1.2, 1.12, -0.12], [-1.27, 0.86, 0.12], [-1.32, 0.62, 0.38], [-1.24, 0.4, 0.62], [-1.02, 0.22, 0.72], [-0.8, 0.11, 0.8], [-0.66, 0.065, 0.96]], 30, 1.1) },
    ];
  }
  slides.set(g, out); return out;
}
/** Une gouttière le long de sa ligne : le fond, les bords, le dessous, l'eau qui file */
function gutter(f: Lean, R: Rail[], w: number, h: number, c1: number, c2: number, glow: Glow = false, wet = true, from = 0, to = R.length) {
  const M: V3[][] = [], S = R.slice(from, to), n = S.length, pos: number[] = [], seed: number[] = [];
  const strip: V3[][] = S.map((r, k) => {
    const d = S[Math.min(n - 1, k + 1)].p.clone().sub(S[Math.max(0, k - 1)].p).normalize(), s = new THREE.Vector3().crossVectors(r.up, d).normalize(), at = (x: number, y: number): V3 => [r.p.x + s.x * x + r.up.x * y, r.p.y + s.y * x + r.up.y * y, r.p.z + s.z * x + r.up.z * y];
    const sec = [at(-w, h), at(-w * 0.66, 0), at(w * 0.66, 0), at(w, h), at(w * 0.78, -0.014), at(-w * 0.78, -0.014)]; sec.push(sec[0]); M.push(sec); return [at(-w * 0.62, 0.005), at(w * 0.62, 0.005)];
  });
  canvas(f, M, (i, j) => (j === 1 ? dk(c1, 0.92) : (i >> 1) % 2 ? c1 : c2), glow, false);
  if (!wet) return;
  for (let k = 0; k + 1 < n; k++) { const [a, b] = strip[k], [c, d] = strip[k + 1], t = Math.min(0.9, k / n), u = Math.min(0.92, (k + 1) / n); pos.push(...a, ...c, ...d, ...a, ...d, ...b); seed.push(t, u, u, t, u, t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLight', new THREE.Float32BufferAttribute(seed.map((t) => waterSeed(WATER_FALL, t)), 1));
  f.p.water(g, 0, f.base, 0, 0xb8f0fa);
}

/* ------------------------------------------- Pièces communes ------------------------------------------- */
/** Bassin rond : la nappe animée, la margelle, son filet de lumière */
function pool(f: Lean, x: number, z: number, r: number, seg: number, c = AQUA, rim = WHITE, glow = CYAN, y = 0.045) {
  f.p.water(discWater(r + 0.004, seg), f.X(x, z), f.base + y, f.Z(x, z), c, f.ry);
  f.wall(r + 0.05, r + 0.06, y + 0.022, seg, x, 0, z, dk(rim, 0.9)); f.add(new THREE.RingGeometry(r, r + 0.05, seg, 1).rotateX(-PI / 2), x, y + 0.022, z, rim); f.add(new THREE.CylinderGeometry(r, r, 0.022, seg, 1, true).scale(-1, 1, 1), x, y + 0.011, z, glow, 'neon');
}
/** Un œuf couché ou penché : l'hippopotame et le dauphin en sont faits */
const egg = (f: Lean, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: number, rx = 0, glow: Glow = false, det = 1) => f.add(new THREE.IcosahedronGeometry(1, det).scale(sx, sy, sz).rotateX(rx), x, y, z, c, glow);
/** Baigneur dans l'eau : épaules, tête, cheveux ou bonnet ; `up` : les bras levés */
function bather(f: Lean, x: number, y: number, z: number, ry: number, cap: number, up = false) {
  const g = f.sub(x, z, ry), skin = SKIN[Math.floor(H(Math.round(x * 50) + Math.round(z * 70) * 3, 1) * 4)];
  g.shell('b', 0.056, 0.026, 0.036, 0, y - 0.004, 0, skin); g.shell('bt', 0.032, 0.032, 0.032, 0, y + 0.022, 0, skin); g.shell('b', 0.035, 0.014, 0.035, 0, y + 0.05, -0.002, cap);
  if (up) for (const s of [-1, 1]) g.shell('b', 0.013, 0.05, 0.013, s * 0.036, y + 0.016, 0, skin, false, -s * 0.25);
}
/** Quelqu'un qui bronze sur sa chaise longue, la tête vers -z local */
function lounger(f: Lean, x: number, z: number, ry: number, c: number, suit: number | null, long = false) {
  const g = f.sub(x, z, ry); g.box(0.085, 0.01, 0.15, 0, 0.04, 0.035, c); g.add(new THREE.BoxGeometry(0.085, 0.01, 0.11).rotateX(0.62), 0, 0.075, -0.08, c); for (const s of [-1, 1]) for (const u of [-0.03, 0.09]) g.shell('tb', 0.01, 0.04, 0.01, s * 0.036, 0, u, WHITE);
  if (suit === null) return g;
  const skin = SKIN[Math.floor(H(Math.round(x * 90), 7) * 4)]; for (const s of [-1, 1]) g.shell('b', 0.02, 0.018, 0.08, s * 0.014, 0.05, 0.07, skin);
  g.shell('b', 0.05, 0.026, 0.05, 0, 0.05, 0.01, suit); g.add(new THREE.BoxGeometry(0.05, 0.024, 0.055).rotateX(0.62), 0, 0.083, -0.035, long ? suit : skin); g.shell('b', 0.032, 0.034, 0.03, 0, 0.108, -0.088, skin); g.shell('b', 0.036, 0.014, 0.034, 0, 0.138, -0.094, [0x3a2a20, 0xd8b060, 0x8a5a30, 0xe8e4e0][Math.floor(H(Math.round(z * 90), 3) * 4)]); g.box(0.034, 0.01, 0.008, 0, 0.126, -0.072, 0x1c1c24);
  return g;
}
/** Parasol rayé, allumé la nuit */
function sunshade(f: Lean, x: number, z: number, h: number, r: number, a: number, b: number, tilt = 0) {
  f.tube([x, 0, z], [x + tilt * h, h, z], 0.007, WHITE, false, 4); const n = 8, X = x + tilt * h;
  canvas(f, Array.from({ length: n }, (_, i) => { const t = (i / n) * PI * 2; return [[X + Math.sin(t) * r, h - 0.05 - Math.sin(t) * r * tilt, z + Math.cos(t) * r], [X, h + 0.02, z]] as V3[]; }), (i) => (i % 2 ? a : b), 'neon');
  f.add(new THREE.ConeGeometry(r, 0.06, n, 1, true).scale(-1, 1, 1), X, h - 0.022, z, dk(a, 0.7), false, -tilt); f.ball(0.012, X, h + 0.03, z, GOLD);
}
/** Palmier : le stipe penché en trois bouts, sept palmes, ses noix */
function palm(f: Lean, x: number, z: number, h: number, a = 0.5) {
  const at = (t: number): V3 => [x + Math.sin(a) * h * 0.22 * t * t, h * t, z + Math.cos(a) * h * 0.22 * t * t], q = at(1); for (let k = 0; k < 3; k++) f.tube(at(k / 3), at((k + 1) / 3), 0.02 - k * 0.003, k % 2 ? 0xa88258 : 0x96714a, false, 5);
  for (let k = 0; k < 7; k++) { const b = (k / 7) * PI * 2 + a, c = Math.cos(b), s = Math.sin(b), m = (r: number, y: number, w: number): V3 => [q[0] + s * r + c * w, q[1] + y, q[2] + c * r - s * w]; const M = [[m(0.01, 0.01, 0.012), m(0.01, 0.012, -0.012)], [m(0.1, 0.045, 0.032), m(0.1, 0.045, -0.032)], [m(0.2, -0.03, 0.004), m(0.2, -0.03, -0.004)]]; canvas(f, M, () => (k % 2 ? 0x4fa858 : 0x3f9650), false, false); canvas(f, [...M].reverse(), () => 0x347a44, false, false); }
  for (const s of [-1, 1]) f.ball(0.018, q[0] + s * 0.018, q[1] - 0.012, q[2] + 0.014, 0x7a5a32);
}

export function waterparkModel(p: Parts, age: number, K: ModelKit, v: number) { (age >= 5 ? age5 : age4)(p, K, ((v % 3) + 3) % 3); }

/* ------------------------------------------- Époque moderne : l'hippopotame à la bouée ------------------------------------------- */
const SPLASH4 = [[0x9a8fd8, 0xff5a7a, 0xffd23a], [0x78b4f0, 0xff8a3a, 0x3ac89a], [0xf098b8, 0x3ab8c8, 0xffd23a]];

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), [S, A, B] = SPLASH4[v], P = slidePaths(4);
  ground(f, 0.44, -0.44, 1.02, 1.0, DECK, 111, -0.004, 30, 2.4); ground(f, -0.5, 0.62, 0.86, 0.82, DECK, 113, -0.003, 26, 2.6); ground(f, 0.8, 0.98, 0.66, 0.46, SAND, 115, -0.001, 22, 2.6);
  pool(f, POOL4.x, POOL4.z, POOL4.r, 32); hippo(f, K, S); tower(f, K, A, B); river(f, K, A, B); beach(f, K, A, B); bomb(f, A);
  gutter(f, P[0].pts, 0.05, 0.032, B, WHITE, 'neon', true); gutter(f, P[1].pts, 0.058, 0.04, A, WHITE, 'neon', true); gutter(f, P[2].pts, 0.105, 0.03, 0xff7a98, 0xff8ca8, 'neon', true);
  // le bassin d'arrivée du kamikaze
  f.box(0.24, 0.05, 0.52, -1.36, 0, 0.12, WHITE); f.p.water(rectWater(0.19, 0.47), f.X(-1.36, 0.12), f.base + 0.053, f.Z(-1.36, 0.12), AQUA);
  // l'entrée : deux planches de surf dressées, la guirlande, celui qui court déjà
  for (const s of [-1, 1]) { const x = 0.12 + s * 0.24; f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.075, 0.3, 0.018), x, 0.28, 1.4, s < 0 ? A : B, 'neon'); f.box(0.014, 0.5, 0.042, x, 0.04, 1.4, WHITE); f.add(star(0.034), x, 0.4, 1.422, WHITE, 'neon'); } strand(f, [-0.12, 0.55, 1.4], [0.36, 0.55, 1.4], 9, 0.05, NEONS, 'neon', 0.015);
  folk(K, f, 0.06, 1.12, PI - 0.4, 0xffa03a, { legs: 0x3a8ae8, step: 0.05, hair: 0xd8b060, L: [-0.06, 0.2, 0.02], R: [0.06, 0.21, 0.02] }); folk(K, f, 0.2, 1.2, PI + 0.1, 0xf07ab8, { skirt: 0xf07ab8, hat: 'brim', hatColor: 0xf0dca0, L: [-0.05, 0.11, 0.03], R: [0.05, 0.11, 0.03] });
  palm(f, -0.26, 0.12, 0.5, 2.6); palm(f, 1.36, -1.28, 0.56, -0.8); palm(f, -0.42, -1.32, 0.56, 0.2); tufts(f, [[-1.42, 1.38], [1.44, -1.4], [-1.42, 0.62], [-0.72, 1.44], [1.42, 1.42]]);
  for (const [x, z] of [[-1.38, 1.0], [1.42, 0.9]]) { f.cyl(0.008, 0.012, 0.34, 5, x, 0, z, WHITE); f.ball(0.036, x, 0.36, z, 0xfff0c0, true); } strand(f, [-0.26, 0.48, 0.1], [0.12 - 0.24, 0.55, 1.4], 13, 0.08, BULBS, true, 0.012);
  if (K.far) far4(K.far(), v);
}

/** L'hippopotame assis dans l'eau, hilare, sa bouée canard ; il luit comme une lanterne la nuit. On entre par sa gueule */
function hippo(f: Lean, K: ModelKit, S: number) {
  const h = f.sub(HIPPO.x, HIPPO.z, HIPPO.ry), L = dk(S, 1.22), DUCK = 0xffd23a, BEAK = 0xff8a2a, n = 'neon' as const;
  egg(h, 0.4, 0.4, 0.34, 0, 0.34, 0, S, 0, n, 2); egg(h, 0.28, 0.3, 0.12, 0, 0.36, 0.25, L, 0, n);
  // les pieds dehors, la plante claire, les orteils
  for (const s of [-1, 1]) { egg(h, 0.105, 0.115, 0.07, s * 0.31, 0.14, 0.56, S, -0.2, n); egg(h, 0.07, 0.075, 0.03, s * 0.31, 0.13, 0.616, L, -0.2, n, 0); for (let k = -1; k < 2; k++) h.ball(0.034, s * 0.31 + k * 0.058, 0.25 - Math.abs(k) * 0.016, 0.575, L, n); }
  // la bouée canard
  h.add(new THREE.TorusGeometry(0.44, 0.1, 7, 22).rotateX(PI / 2).scale(1, 1, 0.94), 0, 0.2, 0.02, DUCK, n);
  { const g = h.sub(0.49, 0.27, 0.95); g.ball(0.12, 0, 0.42, 0.02, DUCK, n, 1, 1, 1, 1); g.cyl(0.07, 0.1, 0.14, 8, 0, 0.24, 0, DUCK, n); g.add(new THREE.ConeGeometry(0.055, 0.11, 6).rotateX(PI / 2).scale(1.3, 0.6, 1), 0, 0.4, 0.16, BEAK, n); for (const s of [-1, 1]) { g.ball(0.026, s * 0.06, 0.455, 0.105, 0x1c1c24); g.ball(0.009, s * 0.062 + 0.006, 0.466, 0.128, WHITE, n); } }
  // un bras sur la bouée, l'autre qui salue, son bracelet d'entrée au poignet (une pièce animée toute en lumière ne serait pas dessinée)
  h.tube([-0.3, 0.52, 0.06], [-0.44, 0.33, 0.2], 0.075, S, n, 7); h.ball(0.09, -0.45, 0.32, 0.22, S, n);
  { const w = h.w(0.31, 0.54, 0.02), T = h.on((K.swing ?? K.sway)(w, [0, 0, 1], 0.24, 0.5), w); T.tube([0.29, 0.52, 0.02], [0.47, 0.76, 0.04], 0.072, S, n, 7); T.tube([0.412, 0.682, 0.033], [0.436, 0.714, 0.036], 0.083, 0xff5a4a, false, 7); T.ball(0.095, 0.49, 0.79, 0.045, S, n); for (let k = -1; k < 2; k++) T.ball(0.032, 0.52 + k * 0.05, 0.87 - Math.abs(k) * 0.02, 0.055, L, n); }
  // la tête : le crâne, le mufle levé, la mâchoire du bas, le fond de la gueule
  egg(h, 0.24, 0.21, 0.22, 0, 0.98, -0.06, S, 0, n); egg(h, 0.27, 0.13, 0.23, 0, 1.06, 0.18, S, -0.42, n, 2); egg(h, 0.22, 0.05, 0.19, 0, 0.975, 0.19, 0xd84a78, -0.42, n); egg(h, 0.25, 0.09, 0.25, 0, 0.7, 0.12, S, 0.1, n); egg(h, 0.19, 0.17, 0.08, 0, 0.88, 0.0, 0x8a2a4c, 0, n);
  for (const s of [-1, 1]) {
    h.add(new THREE.ConeGeometry(0.034, 0.11, 6), s * 0.165, 0.81, 0.27, 0xfffaf0, n, -s * 0.1); h.box(0.05, 0.055, 0.03, s * 0.06, 1.035, 0.375, 0xfffaf0, n);
    egg(h, 0.08, 0.085, 0.075, s * 0.125, 1.19, 0.0, S, 0, n, 0); h.ball(0.052, s * 0.128, 1.2, 0.045, 0xffffff, n, 1, 1, 1, 1); h.ball(0.026, s * 0.12, 1.205, 0.088, 0x14141c); h.box(0.09, 0.016, 0.03, s * 0.14, 1.275, 0.045, dk(S, 0.75), false, -s * 0.3);
    egg(h, 0.05, 0.065, 0.028, s * 0.22, 1.16, -0.1, S, 0, n, 0); egg(h, 0.028, 0.038, 0.02, s * 0.223, 1.162, -0.082, 0xff9ab8, 0, n, 0); h.ball(0.034, s * 0.1, 1.19, 0.325, L, n); h.ball(0.016, s * 0.1, 1.205, 0.35, 0x4a3a6a);
  }
  // par l'échelle du dos jusqu'à la nuque, on attend son tour entre les oreilles
  for (const s of [-1, 1]) h.tube([s * 0.045, 0.06, -0.46], [s * 0.045, 1.02, -0.29], 0.008, WHITE, n, 4); for (let k = 0; k < 9; k++) h.tube([-0.045, 0.14 + k * 0.1, -0.446 + k * 0.0177], [0.045, 0.14 + k * 0.1, -0.446 + k * 0.0177], 0.006, WHITE, n, 3);
  folk(K, h, 0, -0.02, 0, 0xffa03a, { y: 1.17, sit: true, legs: SKIN[1], L: [-0.06, 1.32, 0.02], R: [0.06, 1.33, 0.02] }); folk(K, h, 0, -0.42, 0, 0x3ab8c8, { y: 0.52, legs: SKIN[2], L: [-0.03, 0.72, 0.06], R: [0.03, 0.69, 0.06] });
}

/** La tour : les poteaux, l'escalier en colimaçon, le quai des départs sous son chapeau rayé, la passerelle du kamikaze */
function tower(f: Lean, K: ModelKit, A: number, B: number) {
  const { x, z } = HUB, W = 0xf0e8da; f.cyl(0.035, 0.04, 1.3, 8, x, 0, z, WHITE); for (let k = 0; k < 20; k++) { const a = k * 0.62; f.box(0.13, 0.012, 0.045, x + Math.cos(a) * 0.09, 0.05 + k * 0.045, z - Math.sin(a) * 0.09, k % 2 ? B : W, false, 0, a); }
  for (const s of [-1, 1]) for (const u of [-1, 1]) f.cyl(0.011, 0.011, 0.94, 5, x + s * 0.15, 0, z + u * 0.15, STEEL);
  f.box(0.42, 0.024, 0.42, x, 0.93, z, W); f.box(0.24, 0.024, 0.16, x - 0.32, 0.93, z - 0.1, W); f.cyl(0.012, 0.012, 0.93, 5, x - 0.42, 0, z - 0.15, STEEL);
  for (const [a, b] of [[[-0.2, -0.2], [0.2, -0.2]], [[0.2, -0.2], [0.2, 0.1]], [[-0.2, 0.2], [0.05, 0.2]]]) { f.tube([x + a[0], 1.05, z + a[1]], [x + b[0], 1.05, z + b[1]], 0.007, A, 'neon', 4); for (const q of [a, b]) f.cyl(0.006, 0.006, 0.1, 4, x + q[0], 0.95, z + q[1], WHITE); }
  { const n = 12; canvas(f, Array.from({ length: n }, (_, i) => { const t = (i / n) * PI * 2; return [[x + Math.sin(t) * 0.3, 1.24, z + Math.cos(t) * 0.3], [x + Math.sin(t) * 0.14, 1.34, z + Math.cos(t) * 0.14], [x, 1.42, z]] as V3[]; }), (i) => (i % 2 ? A : WHITE), 'neon'); f.add(new THREE.CircleGeometry(0.3, 12).rotateX(PI / 2), x, 1.24, z, 0xffe8c0, true); f.ball(0.03, x, 1.44, z, GOLD, 'neon'); }
  folk(K, f, x + 0.1, z + 0.08, 0.6, 0xf2c23a, { y: 0.954, legs: SKIN[0], L: [-0.06, 1.14, 0.02], R: [0.06, 1.15, 0.02] }); folk(K, f, x - 0.1, z + 0.1, 0.2, 0x4aa8e8, { y: 0.954, legs: SKIN[2], hair: 0x3a2a20 }); folk(K, f, x - 0.25, z - 0.1, -0.4, 0xf07ab8, { y: 0.954, legs: SKIN[1], long: true, L: [-0.02, 1.1, 0.04], R: [0.02, 1.1, 0.04] });
  // les poteaux du kamikaze et de la sortie de spirale
  for (const [X, Z, h] of [[-1.36, -0.72, 0.68], [-1.36, -0.5, 0.28], [-0.62, -0.61, 0.13]]) f.cyl(0.012, 0.012, h, 5, X, 0, Z, STEEL);
}

/** La rivière à bouées, qui tourne autour de l'île des petits : le champignon d'eau, le palmier, le pont bossu */
function river(f: Lean, K: ModelKit, A: number, B: number) {
  const x = -0.64, z = 0.76, R = 0.49, r = 0.31, y = 0.045; f.p.water(ringWater(r - 0.003, R + 0.004, 28), f.X(x, z), f.base + y, f.Z(x, z), AQUA);
  f.wall(R + 0.045, R + 0.055, 0.067, 28, x, 0, z, 0xdcd6cc); f.add(new THREE.RingGeometry(R, R + 0.045, 28, 1).rotateX(-PI / 2), x, 0.067, z, WHITE); f.add(new THREE.CylinderGeometry(R, R, 0.022, 28, 1, true).scale(-1, 1, 1), x, 0.056, z, CYAN, 'neon'); f.wall(r, r, 0.067, 20, x, 0, z, CYAN, 'neon'); f.add(new THREE.CircleGeometry(r, 20).rotateX(-PI / 2), x, 0.067, z, SAND);
  // les bouées et leurs dormeurs, une seule pièce qui tourne
  const w = f.w(x, 0, z), T = f.on(K.turn(w, [0, 1, 0], 0.022), w).sub(x, z);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2 + (k % 2) * 0.3, g = T.sub(Math.sin(a) * 0.4, Math.cos(a) * 0.4, a + 1.2 + k), c = [A, B, 0x4aa8e8, 0xff8ac0, 0x6ac86a][k]; g.add(new THREE.TorusGeometry(0.05, 0.02, 4, 9).rotateX(PI / 2), 0, y + 0.014, 0, c, 'neon'); const s = SKIN[k % 4]; g.shell('b', 0.042, 0.018, 0.07, 0, y + 0.014, -0.004, [WHITE, 0x3a3a4a, 0xf28a3c, 0x3a8ae8, B][k]); g.shell('b', 0.03, 0.028, 0.03, 0, y + 0.028, -0.048, s); g.shell('b', 0.033, 0.012, 0.033, 0, y + 0.054, -0.05, [0x3a2a20, 0xd8b060, 0x8a5a30][k % 3]); for (const u of [-1, 1]) g.shell('b', 0.014, 0.012, 0.055, u * 0.013, y + 0.026, 0.05, s); }
  // l'île : le champignon et son rideau d'eau, les petits dessous, le palmier, le seau
  const g = f.sub(x, z); g.cyl(0.022, 0.028, 0.26, 7, 0.03, 0.067, 0.03, WHITE); canvas(g, Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * PI * 2; return [[0.15, 0.31], [0.11, 0.37], [0, 0.4]].map(([q, h]) => [0.03 + Math.sin(t) * q, h, 0.03 + Math.cos(t) * q] as V3); }), () => A, 'neon'); for (let k = 0; k < 5; k++) { const a = k * 1.256; g.add(new THREE.CircleGeometry(0.024, 7).rotateX(-0.75).rotateY(a), 0.03 + Math.sin(a) * 0.125, 0.36, 0.03 + Math.cos(a) * 0.125, WHITE, 'neon'); }
  g.p.water(curtainWater(0.148, 0.156, 0.24, 12), g.X(0.03, 0.03), g.base + 0.07, g.Z(0.03, 0.03), 0xd8f6fc); g.p.water(splashWater(0.2, 12), g.X(0.03, 0.03), g.base + 0.07, g.Z(0.03, 0.03), waterTint(AQUA, 0.04));
  palm(g, -0.2, -0.12, 0.42, -2.2); folk(K, g.sub(0.2, 0.14, 2.4, 0.78), 0, 0, 0, 0xffd23a, { y: 0.086, legs: SKIN[0], L: [-0.06, 0.29, 0.02], R: [0.06, 0.3, 0.02] }); folk(K, g.sub(-0.12, 0.2, 1.0, 0.78), 0, 0, 0, 0xf07ab8, { y: 0.086, legs: SKIN[2], long: true, L: [-0.03, 0.22, 0.07], R: [0.03, 0.22, 0.07] });
  { const b = f.sub(x + 0.29, z - 0.28, PI / 4 + PI / 2); for (let k = 0; k < 7; k++) { const t = (k - 3) / 3, h = 0.075 + 0.085 * (1 - t * t); b.box(0.056, 0.012, 0.12, t * 0.165, h, 0, k % 2 ? 0xf0e8da : B, false, -t * 0.75); } for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const q = (i: number): V3 => { const t = (i - 2) / 2; return [t * 0.19, 0.13 + 0.09 * (1 - t * t), s * 0.058]; }; b.tube(q(k), q(k + 1), 0.007, WHITE, 'neon', 3); } }
}

/** La plage : les parasols, les bronzeurs, la marchande de glaces, le maître-nageur sur sa chaise */
function beach(f: Lean, K: ModelKit, A: number, B: number) {
  sunshade(f, 0.62, 0.86, 0.36, 0.2, A, WHITE, 0.08); sunshade(f, 1.18, 0.78, 0.38, 0.2, B, WHITE, -0.08); sunshade(f, 0.92, 1.3, 0.34, 0.18, 0x3ab8c8, WHITE, 0.06);
  lounger(f, 0.52, 0.72, 0.5, WHITE, 0xd84a8a); lounger(f, 0.78, 0.76, 0.35, WHITE, 0x3a8ae8); lounger(f, 1.06, 0.62, 0.3, WHITE, null); lounger(f, 1.3, 0.66, 0.1, WHITE, 0xf28a3c);
  // le château de sable et son architecte
  { const g = f.sub(0.72, 1.18); for (const [x, z, h] of [[-0.05, 0, 0.07], [0.05, 0, 0.07], [0, -0.04, 0.11]]) { g.wall(0.024, 0.03, h, 6, x, 0, z, 0xd8bc78); g.cone(0.028, 0.03, 6, x, h, z, 0xd8bc78); } g.box(0.1, 0.045, 0.03, 0, 0, 0.012, 0xd0b26c); folk(K, g.sub(0.0, 0.13, PI, 0.75), 0, 0, 0, A, { sit: true, legs: SKIN[0], L: [-0.03, 0.09, 0.06], R: [0.03, 0.09, 0.06] }); g.wall(0.02, 0.014, 0.03, 7, 0.1, 0, 0.06, B); }
  // le chariot de glaces sous son cornet géant
  { const g = f.sub(1.24, 1.22, 0.5); g.box(0.24, 0.12, 0.14, 0, 0.03, 0, 0xffd8e6); g.box(0.26, 0.012, 0.16, 0, 0.15, 0, WHITE); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 9).rotateX(PI / 2), s * 0.08, 0.036, 0.075, 0x4a4a58); for (let k = 0; k < 4; k++) g.ball(0.018, -0.08 + k * 0.05, 0.17, 0.02, [0xff9ac0, 0xfff0c8, 0x7a4a32, 0xa8e8b0][k], 'neon'); g.cyl(0.006, 0.006, 0.2, 4, 0.09, 0.16, -0.05, WHITE); g.add(new THREE.ConeGeometry(0.055, 0.15, 7).rotateX(PI), 0.09, 0.42, -0.05, 0xe0b070, 'neon'); g.ball(0.07, 0.09, 0.52, -0.05, 0xff9ac0, 'neon', 1, 0.9, 1, 1); g.ball(0.05, 0.09, 0.585, -0.05, 0xfff4e0, 'neon'); g.ball(0.018, 0.09, 0.64, -0.05, 0xe0283a, 'neon'); folk(K, g, -0.02, -0.12, 0, WHITE, { hat: 'cap', hatColor: 0xff9ac0, apron: 0xffd8e6, R: [0.05, 0.2, 0.09] }); folk(K, g, -0.05, 0.18, PI, B, { legs: SKIN[3], R: [0.03, 0.18, 0.06] }); }
  // le maître-nageur : la chaise haute, le sifflet, la bouée rouge
  { const g = f.sub(-0.14, 0.4, 0.75); for (const s of [-1, 1]) for (const u of [-1, 1]) g.tube([s * 0.07, 0, u * 0.07], [s * 0.045, 0.3, u * 0.04], 0.008, WHITE, false, 4); g.box(0.12, 0.014, 0.11, 0, 0.3, 0, WHITE); g.box(0.12, 0.13, 0.012, 0, 0.31, -0.055, WHITE); for (let k = 1; k < 4; k++) g.box(0.12, 0.008, 0.01, 0, k * 0.075, 0.07 - k * 0.008, WHITE); folk(K, g, 0, -0.01, 0, 0xe0303a, { y: 0.314, sit: true, legs: SKIN[1], hat: 'cap', hatColor: 0xe0303a, R: [0.03, 0.43, 0.04] }); g.add(new THREE.TorusGeometry(0.035, 0.012, 4, 9), 0.0, 0.24, 0.06, 0xe0303a, 'neon'); }
}

/** Papi a fait la bombe : la couronne d'eau, les deux jambes, les trois juges et leurs notes */
function bomb(f: Lean, A: number) {
  const x = 1.08, z = -0.2, y = 0.045; f.p.water(splashWater(0.17, 12), f.X(x, z), f.base + y + 0.003, f.Z(x, z), waterTint(AQUA, 0.2));
  f.p.water(fallWater(new THREE.CylinderGeometry(0.13, 0.075, 0.13, 12, 1, true).translate(0, 0.065, 0), 0, 0.13), f.X(x, z), f.base + y, f.Z(x, z), 0xd8f6fc); f.p.water(fallWater(new THREE.CylinderGeometry(0.075, 0.13, 0.13, 12, 1, true).scale(-1, 1, 1).rotateX(PI).translate(0, 0.065, 0), 0, 0.13), f.X(x, z), f.base + y, f.Z(x, z), 0xb8ecf6);
  for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.12 + H(k, 121) * 0.12; f.add(new THREE.OctahedronGeometry(0.012 + H(k, 122) * 0.008, 0), x + Math.sin(a) * r, y + 0.13 + H(k, 123) * 0.14, z + Math.cos(a) * r, FOAM, 'neon'); }
  for (const s of [-1, 1]) { f.tube([x + s * 0.016, y, z], [x + s * 0.04, y + 0.12, z + s * 0.01], 0.012, SKIN[0], false, 5); f.box(0.02, 0.012, 0.036, x + s * 0.042, y + 0.118, z + s * 0.01 + 0.01, SKIN[0]); } f.box(0.05, 0.03, 0.036, x, y, z, 0xe0303a);
  // les juges, assis sur la margelle, leurs notes des deux côtés
  for (const [k, a] of [0.5, 0.72, 0.94].entries()) { const g = f.sub(POOL4.x + Math.sin(a) * 0.9, POOL4.z + Math.cos(a) * 0.9, a + PI), t = 0.067; g.shell('b', 0.055, 0.075, 0.036, 0, t, 0, [0x3a8ae8, 0xf2c23a, 0x6ac86a][k]); g.shell('tb', 0.032, 0.034, 0.032, 0, t + 0.075, 0, SKIN[(k * 2 + 1) % 4]); g.shell('b', 0.036, 0.014, 0.036, 0, t + 0.108, 0, [0xe8e4e0, 0x3a2a20, 0xd8b060][k]); for (const s of [-1, 1]) { g.box(0.013, 0.09, 0.013, s * 0.034, t + 0.055, 0.004, SKIN[(k * 2 + 1) % 4], false, -s * 0.1); g.shell('b', 0.02, 0.02, 0.05, s * 0.014, t - 0.005, 0.035, SKIN[(k * 2 + 1) % 4]); } g.box(0.12, 0.085, 0.008, 0, t + 0.145, 0.004, WHITE, 'neon'); for (const s of [0, PI]) { const q = g.sub(0, 0.004, s); neonWord(q, ['10', '10', '2'][k], 0, t + 0.158, 0.007, 0.62, k === 2 ? 0xd82030 : A, k === 2 ? 0xd82030 : A, false); } }
  bather(f, 0.78, y, 0.04, 0.9, 0xffd23a, true); bather(f, 1.2, y, -0.52, -0.6, 0x3a2a20, true); bather(f, 0.02, y, -0.2, 0.6, 0x8a5a30); bather(f, 0.2, y, 0.12, 1.4, 0xe0303a);
  f.ball(0.036, 0.16, y + 0.03, -0.08, WHITE, 'neon', 1, 1, 1, 1); f.add(new THREE.TorusGeometry(0.055, 0.02, 4, 10).rotateX(PI / 2), 1.24, y + 0.014, -0.74, 0xff8ac0, 'neon');
}

function far4(q: Parts, v: number) {
  const f = new Lean(q), [S, A, B] = SPLASH4[v], P = slidePaths(4), n = 'neon' as const;
  ground(f, 0.44, -0.44, 1.02, 1.0, DECK, 111, -0.004, 12, 2.4); ground(f, -0.5, 0.62, 0.86, 0.82, DECK, 113, -0.003, 12, 2.6); ground(f, 0.8, 0.98, 0.66, 0.46, SAND, 115, -0.001, 10, 2.6);
  f.cup(0.91, 0.92, 0.04, 14, POOL4.x, 0, POOL4.z, WHITE); f.p.water(discWater(0.86, 14), POOL4.x, f.base + 0.045, POOL4.z, AQUA);
  { const h = f.sub(HIPPO.x, HIPPO.z, HIPPO.ry); egg(h, 0.4, 0.4, 0.34, 0, 0.34, 0, S, 0, n); h.add(new THREE.TorusGeometry(0.44, 0.1, 4, 10).rotateX(PI / 2), 0, 0.2, 0.02, 0xffd23a, n); h.ball(0.12, 0.49, 0.42, 0.28, 0xffd23a, n); egg(h, 0.24, 0.21, 0.22, 0, 0.98, -0.06, S, 0, n, 0); egg(h, 0.27, 0.13, 0.23, 0, 1.06, 0.18, S, -0.42, n, 0); egg(h, 0.25, 0.09, 0.25, 0, 0.7, 0.12, S, 0.1, n, 0); h.box(0.3, 0.2, 0.02, 0, 0.78, 0.06, 0x8a2a4c); for (const s of [-1, 1]) { egg(h, 0.105, 0.115, 0.07, s * 0.31, 0.14, 0.56, S, -0.2, n, 0); h.box(0.08, 0.09, 0.05, s * 0.128, 1.16, 0.05, 0xffffff, n); h.box(0.04, 0.05, 0.01, s * 0.12, 1.17, 0.08, 0x14141c); } }
  for (const [k, c, w, every] of [[0, B, 0.05, 3], [1, A, 0.055, 3], [2, 0xff7a98, 0.1, 4]] as const) { const R = P[k].pts; for (let i = 0; i + 1 < R.length; i += every) { const a = R[i], b = R[Math.min(R.length - 1, i + every)]; f.tube([a.p.x, a.p.y, a.p.z], [b.p.x, b.p.y, b.p.z], w, c, n, 4); } }
  { const { x, z } = HUB; f.box(0.07, 1.25, 0.07, x, 0, z, WHITE); f.box(0.42, 0.03, 0.42, x, 0.93, z, 0xf0e8da); f.cone(0.3, 0.18, 8, x, 1.24, z, A, n); }
  f.box(0.24, 0.05, 0.52, -1.36, 0, 0.12, AQUA); f.cup(0.535, 0.545, 0.04, 12, -0.64, 0, 0.76, WHITE); f.p.water(discWater(0.49, 12), -0.64, f.base + 0.045, 0.76, AQUA); f.cup(0.31, 0.31, 0.067, 10, -0.64, 0, 0.76, SAND); f.cone(0.15, 0.1, 7, -0.61, 0.31, 0.79, A, n); f.wall(0.15, 0.15, 0.24, 7, -0.61, 0.07, 0.79, 0xc8f0f8);
  for (const [x, z, c, h] of [[0.65, 0.86, A, 0.31], [1.15, 0.78, B, 0.33], [0.94, 1.3, 0x3ab8c8, 0.29]]) { f.cone(0.2, 0.07, 6, x, h, z, c, n); f.box(0.016, h, 0.016, x, 0, z, WHITE); }
  for (const [x, z, h, dx, dz] of [[-0.26, 0.12, 0.5, 0.06, -0.09], [1.36, -1.28, 0.56, -0.09, 0.09], [-0.42, -1.32, 0.56, 0.02, 0.12]]) { f.box(0.03, h, 0.03, x + dx / 2, 0, z + dz / 2, 0x96714a); f.cone(0.18, 0.08, 5, x + dx, h - 0.04, z + dz, 0x4fa858); }
  for (const s of [-1, 1]) f.box(0.13, 0.56, 0.03, 0.12 + s * 0.24, 0, 1.4, s < 0 ? A : B, n); f.box(0.24, 0.15, 0.14, 1.24, 0, 1.22, 0xffd8e6, false, 0, 0.5); f.ball(0.08, 1.3, 0.52, 1.13, 0xff9ac0, n); f.box(0.12, 0.44, 0.1, -0.14, 0, 0.4, WHITE);
  for (const [x, z, c] of [[0.52, 0.72, 0xd84a8a], [0.78, 0.76, 0x3a8ae8], [1.3, 0.66, 0xf28a3c]]) f.box(0.08, 0.06, 0.2, x, 0.03, z, c); f.ball(0.13, 1.08, 0.1, -0.2, FOAM, n);
}

/* ------------------------------------------- Âge futuriste : la vague sur pause ------------------------------------------- */
const PAUSE5 = [[0x2ab4e0, 0xff4aa8, 0xffd23a], [0x2ac8b8, 0xff7a3a, 0xf2f0ff], [0x4a94f0, 0x9aff6a, 0xff8ad8]], SHELL = 0xeef2f8, NIGHT = 0x2a3052;

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), [W, A, B] = PAUSE5[v], P = slidePaths(5);
  ground(f, 0, 0.36, 1.26, 1.06, 0xf0e6cc, 131, -0.004, 32, 3);
  pool(f, 0.84, -0.12, 0.52, 24, W, SHELL, CYAN); pool(f, -0.68, 0.98, 0.32, 20, W, SHELL, CYAN); wave(f, W, 1); frozen(f, K, W, A); loungers(f, K, A, B); remote(f, K, A); bubble(f, K, W, A);
  gutter(f, P[1].pts, 0.058, 0.036, A, WHITE, 'neon'); gutter(f, P[2].pts, 0.1, 0.036, 0x9af0ff, 0x6ad8f8, 'neon');
  // les deux barres de la pause, en lumière au-dessus de la crête, visibles de partout
  { const g = f.sub(-0.3, -0.3, 0.5); g.add(new THREE.TorusGeometry(0.21, 0.012, 4, 22), 0, 1.56, 0, A, 'neon'); for (const s of [-1, 1]) g.box(0.068, 0.22, 0.04, s * 0.062, 1.45, 0, A, 'neon'); for (let k = 0; k < 3; k++) g.add(new THREE.OctahedronGeometry(0.014, 0), 0, 1.31 - k * 0.04, 0, A, 'neon'); }
  // l'entrée : deux anneaux de lumière, une famille
  for (const s of [-1, 1]) { f.box(0.05, 0.36, 0.05, 0.86 + s * 0.2, 0, 1.4, SHELL); f.box(0.054, 0.03, 0.054, 0.86 + s * 0.2, 0.3, 1.4, A, 'neon'); f.ball(0.04, 0.86 + s * 0.2, 0.4, 1.4, CYAN, 'neon'); }
  folk(K, f, 0.8, 1.26, PI + 0.3, 0xf07ab8, { skirt: 0xf07ab8, long: true, hat: 'brim', hatColor: 0xf0dca0, R: [0.05, 0.12, 0.03] }); folk(K, f.sub(0.91, 1.24, PI, 0.76), 0, 0, 0, 0xffd23a, { legs: SKIN[1], L: [-0.06, 0.2, 0.02], R: [0.06, 0.21, 0.02] });
  for (const [x, z] of [[-1.42, 1.36], [1.42, 1.3], [1.44, 0.5]]) { f.box(0.03, 0.2, 0.03, x, 0, z, SHELL); f.box(0.036, 0.05, 0.036, x, 0.2, z, CYAN, 'neon'); } tufts(f, [[-1.4, 0.98], [1.42, -1.38], [1.2, 1.44], [-0.2, 1.46]]);
  if (K.far) far5(K.far(), v);
}

/** La vague géante, en eau animée : elle miroite, mais elle ne tombe pas ; son écume figée, ses poissons pris dedans */
function wave(f: Lean, c: number, step: number) {
  const X = Array.from({ length: Math.round(16 / step) + 1 }, (_, i) => 1.06 - i * 0.155 * step), J = Array.from({ length: 14 }, (_, j) => j).filter((j) => step === 1 || j % 2 === 0 || j === 13), pos: number[] = [], seed: number[] = [];
  const at = (i: number, j: number): V3 => { const q = crest(X[i], j), e = j && j < 13 ? 0.03 : 0; return [q[0], q[1] + (H(i * 14 + j, 133) - 0.5) * e, q[2] + (H(i * 14 + j, 134) - 0.5) * e]; };
  for (let i = 0; i + 1 < X.length; i++) for (let k = 0; k + 1 < J.length; k++) { const a = J[k], b = J[k + 1], q = [at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], d = [WAVE[a][2], WAVE[a][2], WAVE[b][2], WAVE[b][2]]; for (const m of [0, 1, 2, 0, 2, 3]) { pos.push(...q[m]); seed.push(waterSeed(WATER_SURF, d[m])); } }
  // les deux bouts, fermés du dos au creux
  for (const i of [0, X.length - 1]) for (let k = 0; k < 6; k++) { const e = [k, k + 1, 12 - k, 13 - k]; for (const m of i ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(...at(i, e[m])); seed.push(waterSeed(WATER_SURF, WAVE[e[m]][2])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLight', new THREE.Float32BufferAttribute(seed, 1)); f.p.water(g, 0, f.base, 0, c);
}
function frozen(f: Lean, K: ModelKit, W: number, A: number) {
  // l'écume de la crête, les gouttes arrêtées en l'air
  for (let k = 0; k < 26; k++) { const x = -1.36 + k * 0.092, q = crest(x, 5.6 + H(k, 135) * 0.8), s = swell(x); f.ball(0.036 + H(k, 136) * 0.034 * s, q[0], q[1], q[2] + 0.012, FOAM, 'neon', 1.1, 0.9, 1); }
  for (let k = 0; k < 22; k++) { const x = -1.2 + H(k, 137) * 1.5, s = swell(x); f.add(new THREE.OctahedronGeometry(0.012 + H(k, 138) * 0.012, 0).scale(1, 1.4, 1), x, (0.55 + H(k, 139) * 0.42) * s, 0.02 + H(k, 140) * 0.24, k % 3 ? 0xa8ecff : FOAM, 'neon'); }
  // les filets de lumière dans le creux, les poissons qui n'ont rien compris
  for (const [j, n, c] of [[8.3, 9, 0xb8f4ff], [9.1, 7, 0x5ad8ff], [10.2, 9, 0x7ae8ff], [11, 8, 0x4ac0ff], [11.8, 9, 0xb8f4ff]] as const) for (let k = 0; k < n; k++) { const u = 2.2 / n, a = crest(-1.38 + k * u + j * 0.01, j), b = crest(-1.38 + (k + 0.45 + H(k + j * 9, 141) * 0.45) * u + j * 0.01, j); f.tube([a[0], a[1], a[2] + 0.012], [b[0], b[1], b[2] + 0.012], 0.0075, c, 'neon', 3); }
  for (const j of [1.6, 2.7, 3.5]) for (let k = 0; k < 7; k++) { const u = 0.32, a = crest(-1.34 + k * u + j * 0.05, j), b = crest(-1.34 + (k + 0.4 + H(k + j * 7, 142) * 0.35) * u + j * 0.05, j); f.tube([a[0], a[1] + 0.01, a[2] - 0.012], [b[0], b[1] + 0.01, b[2] - 0.012], 0.0075, 0x7ae8ff, 'neon', 3); }
  // l'écume au pied, là où la vague finit
  for (let k = 0; k < 7; k++) f.ball(0.034 + H(k, 143) * 0.03, 1.09 + (k % 2) * 0.03, 0.02, -1.4 + k * 0.1, FOAM, 'neon', 1.2, 0.8, 1);
  for (const [k, q] of ([[-1.12, 9.4], [-0.72, 11.2], [-0.5, 9.6], [-0.14, 10.8], [0.16, 9.8], [-0.9, 1.7], [-0.4, 2.3], [0.1, 1.5]] as const).entries()) { const c = crest(q[0], q[1]), g = q[1] < 5 ? f.sub(c[0], c[2] - 0.025, PI) : f.sub(c[0], c[2] + 0.02), h = [0xffa03a, 0xff6a8a, 0xffe24a][k % 3]; g.add(new THREE.OctahedronGeometry(1, 0).scale(0.055, 0.03, 0.014), 0, c[1], 0, h, 'neon'); g.add(new THREE.ConeGeometry(0.03, 0.04, 3).rotateZ(-PI / 2).scale(1, 1, 0.4), -0.062, c[1], 0, h, 'neon'); g.ball(0.011, 0.028, c[1] + 0.006, 0.012, WHITE); g.ball(0.006, 0.03, c[1] + 0.006, 0.021, 0x14141c); }
  // le dauphin arrêté en plein saut, et la dame qui en profite pour le caresser
  { const g = f.sub(0.38, 0.2, PI / 2 - 0.5), D = 0x7a9ac8, y = 0.62; egg(g, 0.06, 0.065, 0.13, 0, y, 0, D, -0.1, false); egg(g, 0.045, 0.05, 0.1, 0, y - 0.03, -0.13, D, -0.7, false, 0); egg(g, 0.045, 0.045, 0.06, 0, y - 0.005, 0.12, D, 0.35, false); egg(g, 0.018, 0.014, 0.05, 0, y - 0.045, 0.185, D, 0.5, false, 0); egg(g, 0.045, 0.045, 0.12, 0, y - 0.024, 0.01, WHITE, -0.05, false, 0); g.add(new THREE.ConeGeometry(0.03, 0.075, 4).scale(0.35, 1, 1).rotateX(-0.6), 0, y + 0.085, -0.03, D); g.add(new THREE.ConeGeometry(0.07, 0.06, 3).scale(1, 1, 0.3).rotateX(-2.2), 0, y - 0.125, -0.22, D); for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.025, 0.08, 3).scale(1, 1, 0.35).rotateZ(s * 2.2), s * 0.075, y - 0.035, 0.05, D); g.ball(0.011, s * 0.04, y + 0.01, 0.15, WHITE); g.ball(0.007, s * 0.046, y + 0.01, 0.156, 0x14141c); }
    for (let k = 0; k < 6; k++) g.ball(0.013 + (k % 2) * 0.006, Math.sin(k * 2) * 0.05, y - 0.2 - k * 0.075, -0.24 - k * 0.012, 0xa8ecff, 'neon');
    for (const s of [-1, 1]) f.tube([0.5 + s * 0.035, 0, 0.42], [0.46 + s * 0.035, 0.3, 0.32], 0.007, SHELL, false, 4); f.box(0.11, 0.012, 0.09, 0.46, 0.3, 0.3, SHELL); f.box(0.09, 0.01, 0.03, 0.485, 0.15, 0.37, SHELL); folk(K, f, 0.46, 0.3, PI + 0.25, 0xffa03a, { y: 0.312, legs: SKIN[2], long: true, L: [-0.03, 0.5, 0.075], R: [0.03, 0.42, 0.05], work: { s: -1, amp: 0.22, freq: 0.9 } }); }
  // l'escalier de gouttes, jusqu'au départ des toboggans
  for (let k = 0; k < 11; k++) { const t = k / 10, x = -1.44 + Math.sin(t * PI) * 0.05, z = 0.62 - t * 1.28, y = 0.08 + t * 1.1; f.add(new THREE.IcosahedronGeometry(0.06, 0).scale(1, 0.45, 1), x + 0.02, y, z - 0.06, k % 2 ? 0x9aeaff : CYAN, 'neon'); }
  folk(K, f, -1.4, 0.05, PI, 0x6ac86a, { y: 0.59, legs: SKIN[0], step: 0.03 }); folk(K, f, -1.41, -0.34, PI, 0xf07ab8, { y: 0.93, legs: SKIN[2], long: true, step: 0.03 }); f.box(0.36, 0.02, 0.24, -1.24, 1.26, -0.76, SHELL); f.box(0.37, 0.014, 0.25, -1.24, 1.255, -0.76, A, 'neon'); folk(K, f, -1.3, -0.8, 0.4, 0xffd23a, { y: 1.28, legs: SKIN[1], L: [-0.06, 1.46, 0.02], R: [0.06, 1.47, 0.02] }); void W;
}

/** Sous la crête, les transats : le tricot, la sieste, le verre tendu sous la seule goutte ; le serveur flotte */
function loungers(f: Lean, K: ModelKit, A: number, B: number) {
  f.box(1.06, 0.022, 0.3, -0.5, 0, 0.2, SHELL); f.box(1.08, 0.008, 0.32, -0.5, 0.004, 0.2, CYAN, 'neon'); const y = 0.022, L = new Lean(f.p, 0, 0, 0, 1, f.base + y);
  // mamie tricote une écharpe interminable
  { const g = L.sub(-0.92, 0.18, 0.1); g.box(0.1, 0.012, 0.1, 0, 0.06, 0, B); g.add(new THREE.BoxGeometry(0.1, 0.15, 0.012).rotateX(-0.2), 0, 0.13, -0.055, B); for (const s of [-1, 1]) g.tube([s * 0.045, 0, -0.06], [s * 0.045, 0.1, 0.06], 0.006, WHITE, false, 4); folk(K, g, 0, 0, 0, 0x9a6ac0, { y: 0.072, sit: true, skirt: 0x7a4aa0, hair: 0xe8e4e0, long: true, L: [-0.018, 0.13, 0.055], R: [0.018, 0.13, 0.055], work: { s: 1, amp: 0.16, freq: 2.4 } }); for (let k = 0; k < 9; k++) g.box(0.034, 0.01, 0.036, 0.004 + Math.sin(k * 0.9) * 0.012, k < 2 ? 0.1 - k * 0.03 : 0.004, 0.07 + k * 0.032, k % 2 ? 0xff6a8a : 0xffe24a); g.ball(0.024, 0.075, 0.024, 0.07, 0xff6a8a); }
  lounger(L, -0.68, 0.2, 0.05, A, 0xf28a3c); { const g = lounger(L, -0.44, 0.2, -0.05, A, 0x3a8ae8); g.box(0.05, 0.036, 0.006, 0, 0.13, 0.0, 0xf4f0e0, 'neon'); g.box(0.012, 0.012, 0.05, 0.03, 0.1, -0.02, SKIN[1]); }
  // il tend son verre sous la goutte
  { const g = L.sub(-0.18, 0.18, 0.35); folk(K, g, 0, 0, 0, 0xf2f0ea, { legs: SKIN[0], hair: 0x3a2a20, R: [0.045, 0.2, 0.07], look: { amp: 0.25, freq: 0.3 } }); g.wall(0.02, 0.014, 0.04, 7, 0.045, 0.21, 0.08, 0xffc8e0, 'neon'); for (let k = 0; k < 4; k++) g.add(new THREE.OctahedronGeometry(0.01, 0).scale(1, 1.6, 1), 0.045, 0.32 + k * 0.09, 0.08, 0xa8ecff, 'neon'); }
  sunshade(L, -0.56, 0.06, 0.4, 0.17, A, WHITE);
  // le serveur : une bulle blanche, son plateau
  { const g = L.sub(-0.3, 0.42, 0.7); g.ball(0.045, 0, 0.13, 0, SHELL, false, 1, 1.2, 1, 1); g.box(0.05, 0.018, 0.02, 0, 0.145, 0.036, CYAN, 'neon'); g.wall(0.03, 0.008, 0.03, 8, 0, 0.05, 0, CYAN, 'neon'); g.tube([0.04, 0.13, 0], [0.09, 0.17, 0.02], 0.007, SHELL, false, 4); g.cyl(0.05, 0.05, 0.006, 10, 0.1, 0.176, 0.02, STEEL); for (const [k, u] of [-0.02, 0.02].entries()) g.wall(0.012, 0.009, 0.034, 6, 0.1 + u, 0.182, 0.02, [0xff6a8a, 0xffd23a][k], 'neon'); }
}

/** La télécommande : le gros bouton « lecture », le petit sur la pointe des pieds, le maître-nageur qui dort */
function remote(f: Lean, K: ModelKit, A: number) {
  const g = f.sub(0.06, 1.12, 0.3); g.add(new THREE.BoxGeometry(0.34, 0.035, 0.24).rotateX(0.55), 0, 0.17, 0, SHELL); g.box(0.12, 0.13, 0.1, 0, 0, -0.02, NIGHT); g.box(0.3, 0.014, 0.2, 0, 0, 0, CYAN, 'neon');
  const on = (x: number, z: number, geo: THREE.BufferGeometry, c: number, glow: Glow) => g.add(geo.rotateX(0.55), x, 0.17 + z * -Math.sin(0.55) + 0.024, z * Math.cos(0.55) + 0.012, c, glow);
  on(-0.07, 0, new THREE.CylinderGeometry(0.062, 0.068, 0.024, 12), 0x4aff7a, 'neon'); { const t = new THREE.CylinderGeometry(0.034, 0.034, 0.008, 3).rotateY(PI / 6 + PI / 3).translate(0, 0.016, 0); on(-0.07, 0, t, WHITE, 'neon'); }
  on(0.08, 0, new THREE.CylinderGeometry(0.05, 0.054, 0.014, 12), NIGHT, false); for (const s of [-1, 1]) on(0.08 + s * 0.014, 0, new THREE.BoxGeometry(0.012, 0.008, 0.044).translate(0, 0.012, 0), A, 'neon');
  // le petit, sur son seau retourné
  g.wall(0.03, 0.04, 0.05, 8, -0.09, 0, 0.2, 0xff6a8a); g.add(new THREE.CircleGeometry(0.03, 8).rotateX(-PI / 2), -0.09, 0.05, 0.2, 0xff6a8a); folk(K, g.sub(-0.09, 0.2, PI, 0.72), 0, 0, 0, 0xffd23a, { y: 0.07, legs: SKIN[1], hair: 0xd8b060, L: [-0.045, 0.2, -0.0], R: [-0.01, 0.24, 0.13], work: { s: 1, amp: 0.12, freq: 0.8 } });
  // le maître-nageur, son sifflet, ses z
  lounger(f, 0.42, 1.0, 0.7, 0xe0303a, 0xe0303a, true); for (let k = 0; k < 3; k++) { const q = f.sub(0.38 + k * 0.035, 0.92, 0.6), y = 0.22 + k * 0.075, s = 0.02 + k * 0.007; q.box(s * 1.6, s * 0.36, 0.006, 0, y, 0, WHITE, 'neon'); q.box(s * 1.6, s * 0.36, 0.006, 0, y + s * 1.3, 0, WHITE, 'neon'); q.box(s * 1.9, s * 0.36, 0.006, 0, y + s * 0.66, 0, WHITE, 'neon', 0.75); }
}

/** La boule d'eau qui flotte au-dessus de son anneau : on y nage la tête en bas */
function bubble(f: Lean, K: ModelKit, W: number, A: number) {
  const x = 1.12, z = 0.82, y = 0.62, r = 0.22; f.cup(0.2, 0.24, 0.03, 18, x, 0, z, SHELL); f.add(new THREE.TorusGeometry(0.17, 0.014, 4, 18).rotateX(PI / 2), x, 0.036, z, A, 'neon'); for (let k = 0; k < 3; k++) f.add(new THREE.TorusGeometry(0.13 - k * 0.025, 0.005, 3, 14).rotateX(PI / 2), x, 0.12 + k * 0.09, z, A, 'neon');
  const w = f.w(x, y, z), T = f.on(K.turn(w, [0, 1, 0], 0.03), w), g = new THREE.IcosahedronGeometry(r, 2), n = g.attributes.position.count, s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = waterSeed(WATER_SURF, 0.035 + 0.05 * Math.abs(g.attributes.position.getY(i) / r)); g.setAttribute('aLight', new THREE.BufferAttribute(s, 1)); T.p.water(g, T.X(x, z), T.base + y, T.Z(x, z), W);
  // les nageurs qui en sortent la tête, les gouttes qui tournent autour
  for (const [k, [a, e]] of ([[0.3, 0.5], [2.2, 0.15], [4.0, 0.85], [5.2, -0.35]] as const).entries()) { const d: V3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], q = (l: number, u = 0): V3 => [x + d[0] * l + Math.cos(a) * u, y + d[1] * l, z + d[2] * l - Math.sin(a) * u], sk = SKIN[k % 4]; T.tube(q(r - 0.02), q(r + 0.03), 0.024, sk, false, 6); const h = q(r + 0.048); T.ball(0.026, h[0], h[1], h[2], sk, false, 1, 1, 1, 1); const c = q(r + 0.062); T.ball(0.024, c[0], c[1], c[2], [0xff4a6a, 0xffd23a, 0x3a2a20, 0x6ae08a][k]); for (const u of [-1, 1]) T.tube(q(r - 0.01, u * 0.03), q(r + 0.055, u * 0.062), 0.0075, sk, false, 4); }
  for (let k = 0; k < 9; k++) { const a = k * 2.4; T.add(new THREE.OctahedronGeometry(0.014 + (k % 3) * 0.005, 0), x + Math.sin(a) * 0.31, y + Math.sin(k * 1.7) * 0.13, z + Math.cos(a) * 0.31, 0xa8ecff, 'neon'); }
}

function far5(q: Parts, v: number) {
  const f = new Lean(q), [W, A, B] = PAUSE5[v], P = slidePaths(5), n = 'neon' as const;
  ground(f, 0, 0.36, 1.26, 1.06, 0xf0e6cc, 131, -0.004, 12, 3); wave(f, W, 2);
  for (const [x, z, r] of [[0.84, -0.12, 0.52], [-0.68, 0.98, 0.32]]) { f.cup(r + 0.05, r + 0.06, 0.04, 12, x, 0, z, SHELL); f.p.water(discWater(r, 12), x, f.base + 0.045, z, W); }
  for (let k = 0; k < 9; k++) { const x = -1.3 + k * 0.27, c = crest(x, 6), s = swell(x); f.box(0.24, 0.09 * s, 0.09, x, c[1] - 0.04, c[2], FOAM, n); }
  for (const [k, c, w, every] of [[1, A, 0.055, 4], [2, 0x9af0ff, 0.09, 4]] as const) { const R = P[k].pts; for (let i = 0; i + 1 < R.length; i += every) { const a = R[i], b = R[Math.min(R.length - 1, i + every)]; f.tube([a.p.x, a.p.y, a.p.z], [b.p.x, b.p.y, b.p.z], w, c, n, 4); } }
  { const g = f.sub(-0.3, -0.3, 0.5); g.add(new THREE.TorusGeometry(0.21, 0.014, 3, 12), 0, 1.56, 0, A, n); for (const s of [-1, 1]) g.box(0.068, 0.22, 0.04, s * 0.062, 1.45, 0, A, n); }
  f.box(1.06, 0.022, 0.3, -0.5, 0, 0.2, SHELL); for (const [x, c] of [[-0.92, 0x9a6ac0], [-0.68, 0xf28a3c], [-0.44, 0x3a8ae8]]) f.box(0.08, 0.1, 0.2, x, 0.02, 0.2, c); f.box(0.06, 0.19, 0.05, -0.18, 0.02, 0.18, WHITE); f.cone(0.17, 0.07, 6, -0.56, 0.37, 0.06, A, n); f.box(0.3, 0.19, 0.18, 0.06, 0, 1.12, SHELL, false, 0, 0.3); f.box(0.12, 0.03, 0.1, 0.0, 0.19, 1.14, 0x4aff7a, n, 0, 0.3); f.box(0.05, 0.16, 0.05, 0.03, 0, 1.33, 0xffd23a); f.box(0.09, 0.08, 0.2, 0.46, 0.02, 1.02, 0xe0303a, false, 0, 0.7);
  egg(f, 0.14, 0.06, 0.07, 0.38, 0.62, 0.2, 0x7a9ac8, 0, false, 0); f.box(0.1, 0.3, 0.09, 0.46, 0, 0.3, SHELL); f.box(0.06, 0.19, 0.05, 0.46, 0.31, 0.3, 0xffa03a); f.cup(0.2, 0.24, 0.03, 8, 1.12, 0, 0.82, SHELL); f.box(0.36, 0.03, 0.24, -1.24, 1.25, -0.76, SHELL); for (let k = 0; k < 6; k++) f.box(0.09, 0.04, 0.08, -1.41, 0.08 + k * 0.21, 0.56 - k * 0.25, CYAN, n);
  for (const s of [-1, 1]) f.box(0.05, 0.42, 0.05, 0.86 + s * 0.2, 0, 1.4, SHELL); f.box(0.06, 0.19, 0.05, 0.8, 0, 1.26, 0xf07ab8); void B;
}

/** Les baigneurs lancés sur les toboggans, avant = +z : `kind` de `SlidePath`, `i` pour les couleurs (animés par fairground.ts) */
export function rider(p: Parts, kind: number, i: number) {
  const f = new Lean(p, 0, 0, 0, 1, 0), suit = [0xd84a3e, 0xf2c23a, 0x4a5ad8, 0x4fa860, 0xb45ad8, 0xf28a3c], c = suit[i % 6], skin = SKIN[i % 4], hair = [0x3a2a20, 0xd8b060, 0x8a5a30][i % 3];
  if (kind === 0) { f.box(0.036, 0.018, 0.05, 0, 0.008, -0.004, c); f.box(0.03, 0.014, 0.06, 0, 0.008, 0.05, skin); f.box(0.028, 0.028, 0.028, 0, 0.01, -0.044, skin); f.box(0.03, 0.03, 0.01, 0, 0.01, -0.062, hair); for (const s of [-1, 1]) f.box(0.01, 0.01, 0.05, s * 0.016, 0.024, -0.05, skin, false, 0, s * 0.3); return; }
  if (kind === 3) {
    // debout sur sa planche, les bras écartés
    f.add(new THREE.IcosahedronGeometry(1, 1).scale(0.03, 0.008, 0.11), 0, 0.012, 0, [0xff5aa0, 0xffe24a, 0x5affc0][i % 3], 'neon'); for (const s of [-1, 1]) f.tube([0, 0.018, s * 0.035], [0, 0.075, s * 0.01], 0.012, skin, false, 5); f.box(0.036, 0.022, 0.04, 0, 0.068, 0, c); f.box(0.034, 0.055, 0.045, 0, 0.086, 0.004, skin); f.box(0.03, 0.032, 0.03, 0, 0.142, 0.01, skin); f.box(0.034, 0.014, 0.034, 0, 0.17, 0.008, hair); for (const s of [-1, 1]) f.tube([0, 0.13, s * 0.024], [s * 0.02, 0.14, s * 0.085], 0.0085, skin, false, 4); return;
  }
  const R = kind === 1 ? 0.036 : 0.062; f.add(new THREE.TorusGeometry(R, kind === 1 ? 0.015 : 0.02, 5, 12).rotateX(PI / 2), 0, 0.018, 0, kind === 1 ? suit[(i + 2) % 6] : 0xffd23a, 'neon'); if (kind === 2) f.cyl(0.055, 0.055, 0.008, 10, 0, 0.008, 0, 0x3a8ae8);
  const seats = kind === 1 ? [[0, 0]] : [[0, 0.034], [-0.03, -0.022], [0.03, -0.022]];
  seats.forEach(([x, z], k) => { const sk = SKIN[(i + k) % 4]; f.box(0.03, 0.034, 0.026, x, 0.016, z, suit[(i + k) % 6]); f.box(0.024, 0.024, 0.024, x, 0.05, z, sk); f.box(0.026, 0.01, 0.026, x, 0.073, z, [0x3a2a20, 0xd8b060, 0x8a5a30][(i + k) % 3]); for (const s of [-1, 1]) f.box(0.008, 0.036, 0.009, x + s * 0.02, 0.044, z, sk, false, -s * 0.35); });
}
