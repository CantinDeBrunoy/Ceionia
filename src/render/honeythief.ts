import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, H, dk, blob } from './maquette';
import { flames, limb, pebble } from './fire';
import { boulder, clan, dirt, tuft } from './health';
import { at, pool } from './well';
import { torch } from './toolmaker';

/**
 * Les ruches de la Préhistoire (`apiary`, 1 × 1, âge 0) façon maquette (lot 10, 24 déc. 2026), de -0,5 à 0,5, façade vers +z :
 * la flèche. Le voleur de miel s'est caché dans la mare, un nénuphar sur la tête, un roseau à la bouche, le rayon tenu au sec.
 * Au-dessus de lui, l'essaim fait une grande flèche qui rebondit (`fan`) et montre où il est. Des traces de pas et des gouttes
 * de miel vont de la ruche renversée à l'eau. Derrière, trois troncs creux sous leur lauze. Les ruches des âges suivants sont
 * dans apiary.ts
 */
const GOLD = 0xfac63a, HONEY = 0xe89a20, INK = 0x2a2018, BARK = 0x7a563a, STONE = 0xb0a898, SK = [0xc89870, 0xd8a882, 0xb88660], POND = 0x4a9ab4;
const FLOW = [0xf2e27a, 0xf8f4ec, 0xd878a8, 0xa894e0, 0xf08a5a];
/** La mare du voleur, la pointe de la flèche au-dessus */
const MX = 0.1, MZ = 0.2, TIP = 0.2;

/** Une abeille : le corps doré, le bout noir, les ailes. 14 triangles */
function bee(f: Lean, x: number, y: number, z: number, ry: number, k = 1) {
  f.add(new THREE.OctahedronGeometry(0.0135 * k).scale(0.95, 0.9, 1.3), x, y, z, GOLD, false, 0, 0, ry); f.add(new THREE.TetrahedronGeometry(0.0095 * k), x - Math.sin(ry) * 0.012 * k, y, z - Math.cos(ry) * 0.012 * k, INK, false, 0, 0, ry);
  f.add(new THREE.PlaneGeometry(0.032 * k, 0.01 * k).rotateX(-PI / 2), x, y + 0.0125 * k, z, 0xfdf0cc, false, 0, 0, ry);
}
/** La place des abeilles dans la flèche : la pointe en bas, l'épaule, la hampe */
function arrow(): V3[] {
  const o: V3[] = [], ring = (y: number, r: number, n: number) => { for (let k = 0; k < n; k++) { const a = ((k + o.length * 0.37) / n) * PI * 2, j = (H(o.length, 321) - 0.5) * 0.008; o.push([Math.sin(a) * (r + j), y + j, Math.cos(a) * (r + j)]); } };
  ring(0, 0, 1); for (let i = 1; i <= 8; i++) { const r = i * 0.0205; ring(i * 0.0355, r, Math.round((r * PI * 2) / 0.047)); }
  ring(0.293, 0.122, 13); ring(0.294, 0.08, 9); for (let i = 0; i < 7; i++) ring(0.308 + i * 0.038, 0.046, 7); ring(0.555, 0.02, 3);
  return o;
}
/** Ruche : le tronc creux, ses anneaux d'écorce, le trou d'envol, la lauze ; le dessin à l'ocre dessus */
function hive(f: Lean, x: number, z: number, ry: number, h: number, c: number, paint: number) {
  const g = f.sub(x, z, ry); g.wall(0.075, 0.085, 0.026, 7, 0, 0, 0, STONE); g.add(new THREE.CircleGeometry(0.075, 7).rotateX(-PI / 2), 0, 0.026, 0, STONE); g.wall(0.058, 0.064, h, 9, 0, 0.026, 0, c);
  for (const t of [0.2, 0.86]) g.wall(0.0665, 0.0675, 0.014, 9, 0, 0.026 + h * t, 0, dk(c, 0.72)); g.cyl(0.082, 0.076, 0.024, 7, 0, 0.026 + h, 0, dk(STONE, 0.8)); g.ball(0.028, -0.02, 0.026 + h + 0.026, -0.01, 0x7fa04a, false, 1.4, 0.4, 1);
  g.plate(0.03, 0.012, 0.008, 0, 0.026 + h * 0.36, 0.06, INK); g.box(0.05, 0.006, 0.026, 0, 0.026 + h * 0.3, 0.068, dk(c, 1.3)); g.plate(0.026, 0.034, 0.006, 0, 0.026 + h * 0.52, 0.0585, paint); for (const u of [0.56, 0.62]) g.plate(0.027, 0.005, 0.0075, 0, 0.026 + h * u, 0.0585, 0xf4eedc);
  g.box(0.012, 0.03, 0.004, 0.012, 0.026 + h * 0.18, 0.066, HONEY);
}
/** Rayon de miel : la plaque dorée et ses alvéoles */
function comb(g: Lean, k = 1) { g.shell('tb', 0.082 * k, 0.062 * k, 0.018 * k, 0, 0, 0, GOLD); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) g.plate(0.012 * k, 0.011 * k, 0.002, (-0.027 + (i % 4) * 0.018 + (i > 3 ? 0.009 : 0)) * k, (i > 3 ? 0.034 : 0.014) * k, s * 0.0095 * k, HONEY); }
/** Rond dans l'eau */
function ripple(f: Lean, x: number, z: number, r: number) { f.add(new THREE.RingGeometry(r * 0.86, r, 12, 1).rotateX(-PI / 2), x, 0.0255, z, 0xcfeaf2); }

export function honeyThiefModel(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), HIDE = [0x8a5e44, 0x7e5236, 0xb88a5c][v], PAINT = [0xb8452c, 0x3f7a8a, 0x7a4a8a][v], TR = [BARK, 0xa89880, 0x6a4634][v], TOP = [0.19, 0.225, 0.17];
  for (const [x, z, r] of [[-0.3, -0.2, 0.14], [0.3, -0.16, 0.12], [-0.22, 0.22, 0.1], [0.34, 0.06, 0.08], [-0.02, -0.3, 0.12]]) dirt(f, x, z, r);
  // la mare et sa margelle de pierres, les roseaux au fond
  pool(f, MX, 0.022, MZ, 0.178, 12, POND);
  for (let k = 0; k < 15; k++) { const a = k * 0.419, r = 0.186 + H(k, 322) * 0.012; if (k === 5) continue; pebble(f, MX + Math.sin(a) * r, 0.012, MZ + Math.cos(a) * r, 0.027 + H(k, 323) * 0.012, dk(STONE, 0.8 + H(k, 324) * 0.3)); }
  for (const [x, z, h] of [[-0.06, 0.09, 0.17], [-0.045, 0.065, 0.13], [-0.075, 0.12, 0.11], [0.0, 0.035, 0.14], [0.02, 0.022, 0.1]]) { limb(f, [x, 0, z], [x + 0.008, h, z], 0.004, 0.0025, 0x6a9a48, 3); f.cyl(0.0075, 0.0075, 0.032, 5, x + 0.008, h - 0.012, z, 0x6a4028); f.add(new THREE.ConeGeometry(0.006, h * 0.8, 3), x - 0.012, h * 0.4, z + 0.008, 0x7fae48, false, 0.16); }
  // le voleur : le nénuphar sur la tête, les yeux levés vers la flèche, le roseau, et le rayon bien au sec
  { const g = f.sub(MX + 0.02, MZ + 0.03, 0.55), s = SK[1], hr = 0x4a2e1c; g.shell('t', 0.05, 0.05, 0.048, 0, 0.012, 0, s); g.shell('b', 0.056, 0.018, 0.054, 0, 0.05, -0.002, hr); g.shell('b', 0.056, 0.05, 0.016, 0, 0.014, -0.022, hr);
    for (const e of [-1, 1]) { g.plate(0.017, 0.017, 0.004, e * 0.0125, 0.03, 0.0245, 0xffffff); g.plate(0.0075, 0.0085, 0.006, e * 0.0125 - 0.001, 0.038, 0.0245, INK); }
    g.add(new THREE.CylinderGeometry(0.05, 0.046, 0.007, 9), 0, 0.071, 0, 0x6aa850, false, 0.08); for (let k = 0; k < 6; k++) g.add(new THREE.ConeGeometry(0.0075, 0.024, 4), 0.012 + Math.sin(k * 1.05) * 0.011, 0.084, Math.cos(k * 1.05) * 0.011, 0xf4b8d0, false, -Math.sin(k * 1.05) * 0.5, Math.cos(k * 1.05) * 0.5); g.ball(0.008, 0.012, 0.085, 0, 0xf8d848);
    g.tube([0.02, 0.02, 0.028], [0.05, 0.06, 0.044], 0.0042, 0x9ac85a, false, 5); g.tube([0.05, 0.06, 0.044], [0.053, 0.118, 0.046], 0.0042, 0x9ac85a, false, 5); g.ball(0.003, 0.053, 0.119, 0.046, INK);
    g.tube([-0.066, 0.0, 0.006], [-0.072, 0.108, 0.008], 0.0125, s, false, 5); g.box(0.027, 0.024, 0.024, -0.072, 0.1, 0.008, s); { const c = at(g, -0.072, 0.112, 0.01, 0.1, 1.15); comb(c); } g.box(0.006, 0.026, 0.006, -0.05, 0.094, 0.02, HONEY); g.ball(0.005, -0.05, 0.082, 0.02, HONEY);
    ripple(f, MX + 0.02, MZ + 0.03, 0.052); ripple(f, MX + 0.02, MZ + 0.03, 0.082); ripple(f, MX - 0.035, MZ + 0.072, 0.028); }
  for (const [x, z, r] of [[0.2, 0.14, 0.026], [0.18, 0.1, 0.019], [0.03, 0.31, 0.022]]) { f.add(new THREE.CylinderGeometry(r, r * 0.9, 0.004, 8), x, 0.028, z, 0x6aa850); }
  // la grenouille, seule au courant
  { const g = f.sub(0.255, 0.33, -2.2), G = 0x7ab83a; g.ball(0.017, 0, 0.045, 0, G, false, 1.1, 0.75, 1.2); g.ball(0.012, 0, 0.056, 0.012, G, false, 1.25, 0.8, 1); for (const s of [-1, 1]) { g.ball(0.0055, s * 0.009, 0.066, 0.013, 0xfff8d0); g.box(0.004, 0.005, 0.004, s * 0.009, 0.066, 0.017, INK); g.ball(0.01, s * 0.019, 0.04, -0.006, dk(G, 0.85), false, 0.6, 0.8, 1.3); } }
  // l'essaim : la grande flèche, en deux nuées qui rebondissent presque ensemble autour de leur cœur d'ambre
  { const B = arrow(), draw = (m: number) => (q: Parts) => { const h = new Lean(q), c = 0xe29a1e; if (!m) { h.wall(0.152, 0.002, 0.272, 10, MX, TIP + 0.01, MZ, c); h.wall(0.037, 0.152, 0.004, 10, MX, TIP + 0.282, MZ, c); h.wall(0.037, 0.037, 0.26, 7, MX, TIP + 0.286, MZ, c); h.wall(0.004, 0.037, 0.004, 7, MX, TIP + 0.546, MZ, c); } for (const [k, [x, y, z]] of B.entries()) if (k % 2 === m) bee(h, MX + x, TIP + y, MZ + z, H(k, 325) * 6.3); }; for (const m of [0, 1]) if (K.fan) K.fan(draw(m), [MX, TIP + 0.7, MZ], [0, 0, 1], 0.02, 1.15, m * 0.35, 0.045); else draw(m)(p); }
  // celles qui sortent encore de la ruche renversée et rejoignent la flèche
  { const A: V3 = [0.3, 0.13, -0.2], M: V3 = [0.4, 0.66, -0.12], B: V3 = [MX + 0.02, 0.81, MZ - 0.02]; for (let k = 0; k < 11; k++) { const t = (k + 0.5) / 11, q = [0, 1, 2].map((e) => A[e] * (1 - t) ** 2 + 2 * M[e] * t * (1 - t) + B[e] * t * t + (H(k, 326 + e) - 0.5) * 0.03) as V3; bee(f, ...q, -0.6, 0.95); } }
  // les ruches debout, celle qu'il a renversée et ouverte, sa lauze par terre
  hive(f, -0.36, -0.06, 0.6, TOP[0], TR, PAINT); hive(f, -0.24, -0.32, 0.45, TOP[1], dk(TR, 1.12), PAINT); hive(f, 0.02, -0.37, 0.3, TOP[2], dk(TR, 0.9), PAINT);
  { const g = f.sub(0.31, -0.27, -0.9), c = dk(TR, 1.05); g.add(new THREE.CylinderGeometry(0.06, 0.066, 0.21, 9, 1, true).rotateX(PI / 2), 0, 0.064, 0, c); for (const z of [-0.07, 0.07]) g.add(new THREE.CylinderGeometry(0.069, 0.069, 0.014, 9, 1, true).rotateX(PI / 2), 0, 0.064, z, dk(c, 0.72));
    for (const [s, r] of [[1, 0.0], [-1, PI]]) { g.add(new THREE.CircleGeometry(0.0615, 9).rotateY(r), 0, 0.064, s * 0.104, dk(INK, 1.3)); g.add(new THREE.RingGeometry(0.045, 0.062, 9).rotateY(r), 0, 0.064, s * 0.106, 0xd0a878); } for (const x of [-0.022, 0.004, 0.028]) g.box(0.012, 0.07, 0.012, x, 0.03, 0.103, GOLD); for (const [x, s] of [[-0.07, 1], [0.072, -1]]) pebble(f, 0.31 + x, 0.012, -0.27 + s * 0.05, 0.026, STONE); }
  f.add(new THREE.CylinderGeometry(0.08, 0.076, 0.022, 7), 0.43, 0.035, -0.1, dk(STONE, 0.8), false, 0.42, 0.1);
  // ses pas dans la terre et le miel goutte à goutte, jusqu'à la mare
  { const Q: [number, number][] = [[0.25, -0.13], [0.3, -0.075], [0.33, -0.01], [0.335, 0.06], [0.3, 0.115]]; for (const [k, [x, z]] of Q.entries()) { const n = Q[Math.min(k + 1, 4)], a = k < 4 ? Math.atan2(n[0] - x, n[1] - z) : -1.1, g = f.sub(x, z, a), s = k % 2 ? 1 : -1; g.add(new THREE.CircleGeometry(0.014, 6).rotateX(-PI / 2).scale(0.75, 1, 1.4), s * 0.017, 0.0015, 0, 0x7a5638); for (let i = -1; i < 2; i++) g.box(0.005, 0.0025, 0.006, s * 0.017 + i * 0.0075, 0, 0.026, 0x7a5638); g.add(new THREE.CylinderGeometry(0.009, 0.012, 0.006, 6), -s * 0.012, 0.003, 0.022, GOLD); } }
  // la gardienne des ruches, le poing sur la hanche, son bâton prêt ; elle a suivi la flèche
  { const g = clan(K, f, -0.215, 0.2, 1.35, PAINT, { skin: SK[0], hair: 0xe0dcd0, L: [-0.034, 0.078, 0.012], R: [0.052, 0.17, 0.045], work: { s: 1, amp: 0.55, freq: 1.6, axis: [1, 0, 0], tool: (h, a) => limb(h, [a[0], a[1] - 0.04, a[2] - 0.012], [a[0] + 0.004, a[1] + 0.13, a[2] + 0.04], 0.0055, 0.01, C.wood, 5) } }); for (const s of [-1, 1]) g.plate(0.014, 0.004, 0.003, s * 0.009, 0.158, 0.0165, 0xe0dcd0, false, s * 0.5); }
  // le petit suit la trace, lui, pour la lécher
  { const g = clan(K, f.sub(0.41, 0.1, -1.2, 0.76), 0, 0, 0, HIDE, { sit: true, y: 0.012, skin: SK[2], hair: 0x2a2420, L: [-0.04, 0.03, 0.045], R: [0.008, 0.108, 0.034] }); g.box(0.024, 0.01, 0.004, 0, 0.097, 0.0165, GOLD); g.ball(0.007, 0.008, 0.112, 0.036, GOLD); }
  // la pierre plate : les rayons du jour, le pot de peau, la torche d'herbes qui enfume ; le foyer
  { const x = -0.34, z = 0.35; f.cyl(0.082, 0.09, 0.03, 7, x, 0, z, STONE); for (let k = 0; k < 3; k++) { const c = at(f, x - 0.02 + k * 0.022, 0.034, z - 0.028 + k * 0.026, 0.5, 0.85); comb(c); } f.wall(0.024, 0.017, 0.036, 7, x + 0.055, 0.03, z + 0.03, 0x9a5c3c); f.add(new THREE.CircleGeometry(0.0225, 7).rotateX(-PI / 2), x + 0.055, 0.063, z + 0.03, HONEY); }
  { const x = -0.12, z = 0.4; for (let k = 0; k < 6; k++) pebble(f, x + Math.sin(k * 1.05) * 0.05, 0.009, z + Math.cos(k * 1.05) * 0.046, 0.019, dk(STONE, 0.82 + H(k, 327) * 0.25)); flames(f, x, 0.005, z, 0.4, 4, 2); K.smoke(...f.w(x, 0.12, z), 0); }
  torch(f, -0.46, 0.16, 0.27, 0.4);
  // le coupe-vent tressé
  for (let k = 0; k < 7; k++) limb(f, [-0.46 + k * 0.14, 0, -0.455], [-0.455 + k * 0.14, 0.13 + H(k, 328) * 0.03, -0.46], 0.0085, 0.007, dk(C.darkwood, 1.1), 4); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const s = (k + r) % 2 ? 1 : -1; limb(f, [-0.47 + k * 0.14, 0.03 + r * 0.03, -0.457 + s * 0.008], [-0.31 + k * 0.14, 0.032 + r * 0.03, -0.457 - s * 0.008], 0.0065, 0.0055, dk(0x9a7a4a, 0.85 + H(k + r * 6, 329) * 0.35), 3); }
  // le pré fleuri
  let n = 0; for (let k = 0; k < 90 && n < 26; k++) { const x = -0.48 + H(k, 330) * 0.96, z = -0.42 + H(k, 331) * 0.9; if (Math.hypot(x - MX, z - MZ) < 0.24 || Math.hypot(x + 0.34, z - 0.35) < 0.11 || Math.hypot(x + 0.12, z - 0.4) < 0.08 || Math.hypot(x + 0.215, z - 0.2) < 0.07 || (z < 0.02 && Math.abs(x) < 0.42 && z > -0.44 && H(k, 332) < 0.75)) continue; const h = 0.028 + H(k, 333) * 0.026; f.wall(0.002, 0.003, h, 3, x, 0, z, 0x5e8f3e); f.add(new THREE.CylinderGeometry(0.0145, 0.007, 0.009, 5), x, h + 0.003, z, FLOW[(k + v) % 5]); n++; }
  for (const [k, [x, z]] of [[0.46, 0.44], [-0.45, 0.46], [0.46, -0.4], [0.3, 0.45], [-0.12, -0.16], [0.12, -0.2]].entries()) tuft(f, x, z, k);
  boulder(f, 0.45, 0.018, 0.28, 0.032, STONE);
  if (K.far) far(K.far(), v);
}

function far(q: Parts, v: number) {
  const f = new Lean(q), HIDE = [0x8a5e44, 0x7e5236, 0xb88a5c][v], PAINT = [0xb8452c, 0x3f7a8a, 0x7a4a8a][v], TR = [BARK, 0xa89880, 0x6a4634][v], TOP = [0.19, 0.225, 0.17];
  f.add(new THREE.CircleGeometry(0.2, 9).rotateX(-PI / 2), MX, 0.012, MZ, STONE); f.add(new THREE.CircleGeometry(0.175, 9).rotateX(-PI / 2), MX, 0.022, MZ, POND);
  f.wall(0.162, 0.004, 0.284, 8, MX, TIP, MZ, GOLD); f.wall(0.044, 0.162, 0.006, 8, MX, TIP + 0.284, MZ, dk(GOLD, 0.94)); f.cyl(0.046, 0.046, 0.27, 6, MX, TIP + 0.289, MZ, GOLD);
  f.box(0.05, 0.05, 0.05, MX + 0.02, 0.012, MZ + 0.03, SK[1]); f.cyl(0.05, 0.05, 0.01, 6, MX + 0.02, 0.062, MZ + 0.03, 0x6aa850); { const g = f.sub(MX + 0.02, MZ + 0.03, 0.55); g.tube([-0.066, 0, 0.006], [-0.072, 0.11, 0.008], 0.0125, SK[1], false, 3); g.box(0.095, 0.07, 0.02, -0.072, 0.112, 0.01, GOLD); }
  for (const [x, z, h, k] of [[-0.36, -0.06, TOP[0], 1], [-0.24, -0.32, TOP[1], 1.12], [0.02, -0.37, TOP[2], 0.9]]) { f.wall(0.06, 0.07, h + 0.026, 6, x, 0, z, dk(TR, k)); f.cyl(0.082, 0.076, 0.024, 6, x, h + 0.026, z, dk(STONE, 0.8)); }
  f.add(new THREE.CylinderGeometry(0.062, 0.066, 0.21, 6).rotateX(PI / 2), 0.31, 0.06, -0.27, TR, false, 0, 0, -0.9);
  quad(q, f.w(-0.47, 0.01, -0.455), f.w(0.47, 0.01, -0.455), f.w(0.47, 0.13, -0.455), f.w(-0.47, 0.13, -0.455), 0x9a7a4a, false, true);
  blob(f, -0.215, 0.2, 0, PAINT); f.box(0.045, 0.08, 0.045, 0.41, 0, 0.1, HIDE); f.cyl(0.082, 0.09, 0.03, 6, -0.34, 0, 0.35, STONE); f.box(0.08, 0.05, 0.08, -0.34, 0.03, 0.35, GOLD);
  f.box(0.04, 0.08, 0.04, -0.12, 0, 0.4, 0xffa84a, true); f.tube([-0.46, 0, 0.16], [-0.46, 0.28, 0.16], 0.012, C.darkwood, false, 3); f.box(0.03, 0.05, 0.03, -0.46, 0.28, 0.16, 0xffb15c, true);
  for (const [k, [x, z]] of [[0.42, 0.4], [-0.44, 0.3], [0.2, -0.14], [-0.1, 0.0], [0.44, 0.0], [0.0, 0.46]].entries()) f.add(new THREE.OctahedronGeometry(0.02), x, 0.03, z, FLOW[(k + v) % 5]);
}
