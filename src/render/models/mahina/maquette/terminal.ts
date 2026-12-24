import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { P0, P1, P2, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, cocotier, facet, fern, hen, pig, soup, tapaBand, up } from '../pieces';
import { NIGHT, kid, lamp5, still } from './frontForge';

/**
 * La gare intermodale des Mahina (3 × 3) façon maquette (lot 12g, 24 déc. 2026), âge 5 : le poteau indicateur.
 * La grande pirogue double des ancêtres, retournée, sert de toit : une coque au-dessus de chaque quai, les trois voies restent à
 * ciel ouvert entre elles. Devant, un poteau géant montre toutes les directions à la fois, la lune comprise, et un gamin assis
 * sur la plus haute flèche la fait tourner : personne ne trouve son train. Seul le vieux navigateur, un doigt mouillé en l'air,
 * emmène son groupe sans regarder le poteau.
 * Trois voies en cul-de-sac le long de z, en x = -0,9, 0 et 0,9 (`LANE`, sim/railway.ts), butoirs en z = 0,68, quais entre elles :
 * à la place et à la hauteur de l'ancien dessin. Les traverses de la pirogue passent au-dessus des trains (y ≥ 0,5)
 */
const PI = Math.PI, ZB = -1.48, ZF = 0.66, QY = 0.068;

/** Coque retournée le long de z, la quille en haut : bordages alternés, bouts qui replongent. `n` tronçons, `m` pans */
function keelUp(f: Lean, x: number, y: number, z: number, L: number, W: number, Hh: number, cols: number[], o: { n?: number; m?: number } = {}) {
  const n = o.n ?? 12, m = o.m ?? 6, sec = (t: number): V3[] => { const a = Math.abs(t), w = W * Math.pow(1 - Math.pow(a, 2.8), 0.75), b = -0.13 * a ** 5, h = Hh * (1 - 0.3 * a ** 4) - b; return Array.from({ length: m + 1 }, (_, i): V3 => { const q = PI * (i / m); return [Math.cos(q) * w, b + Math.pow(Math.sin(q), 0.8) * h, (t * L) / 2]; }); };
  const bins = new Map<number, number[]>();
  for (let k = 0; k < n; k++) { const A = sec(-1 + (2 * k) / n), B = sec(-1 + (2 * (k + 1)) / n); for (let i = 0; i < m; i++) { const c = cols[Math.min(i, m - 1 - i) % cols.length], q = bins.get(c) ?? []; bins.set(c, q); q.push(...A[i], ...A[i + 1], ...B[i], ...A[i + 1], ...B[i + 1], ...B[i]); } }
  for (const [c, q] of bins) soup(f, q, x, y, z, c);
  /** un point de la coque, à `t` de sa longueur et `u` de son tour, écarté de `d` */
  return (t: number, u: number, d = 0): V3 => { const S = sec(t), i = Math.min(m - 1, Math.floor(u * m)), e = u * m - i, p = [0, 1, 2].map((k) => S[i][k] + (S[i + 1][k] - S[i][k]) * e), a = PI * u; return [x + p[0] + Math.cos(a) * d, y + p[1] + Math.sin(a) * d, z + p[2]]; };
}

/** Flèche du poteau : une planche peinte qui pointe vers +x tourné de `ry`, son dessin des deux côtés */
function arrow(f: Lean, y: number, ry: number, len: number, c: number, pic: number, o: { rz?: number; far?: boolean } = {}) {
  const g = up(f.sub(0, 0, ry), y), h = o.far ? 0.1 : 0.088, t = 0.011, a = -0.09, C = Math.cos(o.rz ?? 0), S = Math.sin(o.rz ?? 0), R = (x: number, v: number, z: number): V3 => [x * C - v * S, x * S + v * C, z];
  const top: V3[] = [[a, h / 2, 0], [len - 0.07, h / 2, 0], [len - 0.07, h * 0.86, 0], [len, 0, 0], [len - 0.07, -h * 0.86, 0], [len - 0.07, -h / 2, 0], [a, -h / 2, 0], [a + 0.035, 0, 0]];
  const at = (i: number, z: number) => R(top[i][0], top[i][1], z);
  for (const s of [-1, 1]) { const z = s * t, q = (I: number[]) => { const P = I.map((i) => at(i, z)); facet(g, s > 0 ? P : P.reverse(), s > 0 ? c : dark(c, 0.86)); }; q([7, 5, 1, 0]); q([7, 6, 5]); q([4, 3, 2]); }
  for (const [i, j] of [[1, 0], [3, 2], [2, 1], [0, 7]]) facet(g, [at(i, t), at(i, -t), at(j, -t), at(j, t)], dark(c, 1.18), true);
  if (o.far) return;
  const W = 0xfaf4e4;
  for (const s of [-1, 1]) {
    const z = s * (t + 0.0025), P = (pts: number[][], k = W, glow = true) => { const Q = pts.map(([x, v]) => R(x, v, z)); facet(g, s > 0 ? Q : Q.reverse(), k, false, glow); }, x = len * 0.36;
    P([[a + 0.05, -0.036], [len - 0.085, -0.036], [len - 0.085, -0.03], [a + 0.05, -0.03]]);
    const poly = (cx: number, cy: number, r: number, n: number, k = W, glow = true) => P(Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * PI * 2) * r, cy + Math.sin((i / n) * PI * 2) * r]), k, glow);
    if (pic === 0) { poly(x, 0.004, 0.028, 9, 0xffe9a8, true); poly(x + 0.012, 0.01, 0.022, 8, c, false); } // la lune
    else if (pic === 1) { P([[x - 0.05, -0.012], [x + 0.05, -0.012], [x + 0.036, -0.026], [x - 0.036, -0.026]]); P([[x - 0.004, -0.008], [x + 0.036, 0.0], [x + 0.004, 0.036]]); } // la pirogue
    else if (pic === 2) { P([[x - 0.028, -0.026], [x + 0.028, -0.026], [x + 0.028, 0.004], [x - 0.028, 0.004]]); P([[x - 0.04, 0.004], [x + 0.04, 0.004], [x, 0.036]]); } // la maison
    else if (pic === 3) { P([[x - 0.006, -0.026], [x + 0.006, -0.026], [x + 0.003, 0.012], [x - 0.003, 0.012]]); for (const q of [-1, 0, 1]) P([[x, 0.01], [x + 0.03 * (q || 0.3), 0.034 - Math.abs(q) * 0.03], [x + 0.014 * (q || -0.5), 0.034]]); } // le cocotier
    else if (pic === 4) { poly(x, 0.004, 0.024, 6); P([[x + 0.02, 0.004], [x + 0.046, -0.014], [x + 0.046, 0.022]]); } // le poisson
    else if (pic === 5) { P([[x - 0.045, -0.026], [x + 0.005, -0.026], [x - 0.02, 0.034]]); P([[x + 0.002, -0.026], [x + 0.045, -0.026], [x + 0.02, 0.014]]); } // la montagne
    else { P([[x - 0.045, -0.02], [x + 0.045, -0.02], [x + 0.03, 0.02], [x - 0.045, 0.02]]); for (const q of [-0.028, -0.006, 0.014]) P([[x + q - 0.007, -0.002], [x + q + 0.007, -0.002], [x + q + 0.007, 0.012], [x + q - 0.007, 0.012]], c, false); } // le train
  }
}
/** Valise et son étiquette */
const bag = (f: Lean, x: number, y: number, z: number, ry: number, c: number, s = 1) => { const g = up(f.sub(x, z, ry, s), y); g.box(0.062, 0.05, 0.026, 0, 0, 0, c); g.box(0.022, 0.008, 0.008, 0, 0.05, 0, dark(c, 0.6)); g.plate(0.05, 0.005, 0.002, 0, 0.03, 0.0135, dark(c, 1.4)); };

function crossroads(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), wood = [0x8e5c36, 0x7a4e32, 0x9c6a42][v], band = [0x2c4a78, 0x9a4a2c, 0x4a6a3c][v], cream = 0xead9b4, q = up(f, QY), ink = [0xd8563a, 0xe0a030, 0x4a78a0, 0x6e9a4a, 0x8a62b8, 0xd87890, 0x3a8a7a, 0xc87840];
  // les trois voies : ballast, traverses, rails, fil de lumière, butoirs tressés
  for (const x of [-0.9, 0, 0.9]) {
    const L = ZF - ZB, c = (ZB + ZF) / 2; f.box(0.47, 0.012, L, x, -0.012, c, 0x9c8e78);
    for (let z = ZB + 0.06; z < ZF; z += 0.17) f.shell('b', 0.24, 0.012, 0.045, x, -0.006, z, 0xa87a4c);
    for (const d of [-0.06, 0.06]) f.shell('bfd', 0.015, 0.02, L, x + d, -0.004, c, P4.steel); f.shell('brlfd', 0.01, 0.004, L, x, 0.004, c, P5.neon, 'neon');
    f.shell('b', 0.3, 0.1, 0.05, x, 0, ZF + 0.02, P1.carved); f.plate(0.26, 0.03, 0.006, x, 0.05, ZF - 0.008, P5.neon2, true, 0, PI); for (const s of [-1, 1]) f.add(new THREE.OctahedronGeometry(0.026), x + s * 0.09, 0.115, ZF + 0.02, 0xd8563a, 'neon');
  }
  // les quais de basalte et de bois, leur bord de lumière, et le parvis qui les relie
  for (const [x, w] of [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]]) { const L = ZF - ZB - 0.06, c = (ZB + ZF) / 2 + 0.03; f.shell('bt', w - 0.012, 0.058, L, x, 0, c, P0.basaltL); f.shell('b', w, 0.012, L, x, 0.056, c, 0xd8b684); for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) f.shell('bfd', 0.02, 0.004, L, x + s * (w / 2 - 0.018), 0.067, c, P5.neon, 'neon'); for (let k = 0; k < 7; k++) if ((k + (x > 0 ? 1 : 0)) % 2) f.plate(w - 0.09, 0.002, 0.15, x, 0.0675, ZB + 0.2 + k * 0.3, 0xc49c68); }
  f.shell('b', 2.94, 0.08, 0.86, 0, 0, 1.06, P0.basaltL); f.plate(2.9, 0.004, 0.82, 0, 0.078, 1.06, 0xdcc49a); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) f.plate(0.3, 0.002, 0.34, -1.28 + i * 0.32, 0.0815, 0.9 + j * 0.36, 0xcaa878);
  for (const [w, y, z] of [[2.4, 0, 1.5]]) f.shell('b', w, 0.04, 0.03, 0, y, z - 0.003, P1.coral);

  // le toit : la pirogue double, quille en l'air ; bordages, bande peinte, ligatures, hublots allumés, traverses
  const HL = 2.2, HW = 0.33, HH = 0.34, HYY = 0.44, HZ = -0.36;
  for (const s of [-1, 1]) {
    const x = s * 0.45, at = keelUp(f, x, HYY, HZ, HL, HW, HH, [band, wood, dark(wood, 1.16)]);
    for (const t of [-0.66, -0.33, 0, 0.33, 0.66]) { const A: number[] = [], B: number[] = []; for (let i = 0; i < 6; i++) for (const [e, P, o] of [[0.02, A, 0.006], [0.007, B, 0.01]] as [number, number[], number][]) { const a = at(t - e, i / 6, o), b = at(t - e, (i + 1) / 6, o), c = at(t + e, (i + 1) / 6, o), d = at(t + e, i / 6, o); P.push(...a, ...b, ...d, ...b, ...c, ...d); } soup(f, A, 0, 0, 0, P2.lashBlack); soup(f, B, 0, 0, 0, P2.lashRed); }
    // la frise claire le long du plat-bord, ses dents, le fil de la quille
    { const A: number[] = [], D: number[] = []; for (const e of [0, 1]) for (let k = 0; k < 16; k++) { const t0 = -0.8 + k * 0.1, t1 = t0 + 0.1, u = (w: number) => (e ? 1 - w : w), a = at(t0, u(0.045), 0.004), b = at(t0, u(0.105), 0.004), c = at(t1, u(0.105), 0.004), d = at(t1, u(0.045), 0.004); A.push(...(e ? [...a, ...d, ...b, ...b, ...d, ...c] : [...a, ...b, ...d, ...b, ...c, ...d])); const m = at((t0 + t1) / 2, u(0.1), 0.007), a2 = at(t0 + 0.01, u(0.05), 0.007), d2 = at(t1 - 0.01, u(0.05), 0.007); D.push(...(e ? [...a2, ...d2, ...m] : [...a2, ...m, ...d2])); } soup(f, A, 0, 0, 0, cream); soup(f, D, 0, 0, 0, P0.tapaBrown); }
    for (let k = 0; k < 10; k++) f.tube(at(-0.92 + k * 0.184, 0.5, 0.01), at(-0.92 + (k + 1) * 0.184, 0.5, 0.01), 0.012, dark(wood, 0.7), false, 4);
    for (const e of [0.27, 0.73]) for (const t of [-0.5, -0.165, 0.165, 0.5]) { const a = PI * e; for (const [o, R, k, g] of [[0.005, 0.05, dark(wood, 0.6), false], [0.011, 0.037, 0xffe6b0, true]] as [number, number, number, boolean][]) { const c = at(t, e, o); f.add(new THREE.CircleGeometry(R, 9).rotateY(PI / 2).rotateZ(a), c[0], c[1], c[2], k, g); } }
    // les poteaux sculptés du quai, la rampe de lumière sous la coque
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { const z = HZ - 0.84 + k * 0.42; f.wall(0.013, 0.017, 0.47, 6, x + e * 0.19, QY, z, P1.carved); f.wall(0.019, 0.019, 0.02, 5, x + e * 0.19, QY + 0.26, z, cream); } f.box(0.05, 0.012, 1.7, x, HYY + 0.02, HZ, 0xffe6b0, true);
    // les deux figures de proue : une volute toute simple, cerclée
    for (const e of [-1, 1]) { const b = at(e, 0.5, 0); f.tube([b[0], b[1] + 0.02, b[2]], [b[0], b[1] - 0.12, b[2] + e * 0.03], 0.02, dark(wood, 0.8), false, 6); f.add(new THREE.TorusGeometry(0.034, 0.012, 4, 8).rotateY(PI / 2), b[0], b[1] - 0.14, b[2] - e * 0.004, dark(wood, 0.8)); }
  }
  for (const t of [-0.66, -0.33, 0, 0.33, 0.66]) { const z = HZ + (t * HL) / 2, y = HYY + 0.09; for (const [a, b] of [[-0.17, 0.17]]) f.tube([a, y + 0.03, z], [b, y + 0.03, z], 0.015, P4.glulamD, false, 5); }
  // les bras du balancier, et les deux flotteurs qui abritent les quais du bord
  for (const s of [-1, 1]) { for (const t of [-0.66, 0, 0.66]) { const z = HZ + (t * HL) / 2, y = HYY + 0.09; f.tube([s * 0.74, y, z], [s * 1.2, y + 0.04, z], 0.014, P4.glulamD, false, 5); f.tube([s * 1.2, y + 0.04, z], [s * 1.32, y - 0.04, z], 0.013, P4.glulamD, false, 5); f.wall(0.012, 0.015, 0.4, 5, s * 1.33, QY, z, P1.carved); } keelUp(f, s * 1.33, HYY - 0.03, HZ, 1.9, 0.085, 0.11, [band, wood], { n: 6, m: 4 }); }
  for (const x of [-0.1, 0.1]) f.tube([x, HYY + 0.135, HZ - 0.76], [x, HYY + 0.135, HZ + 0.76], 0.008, P0.bamboo, false, 4);
  // celui qui recalfate la coque, à cheval sur la quille, son pot de poix
  { const y = HYY + HH + 0.004; const g = folk(K, up(f, y), 0.45, -0.5, 0, ink[1], { sit: true, y: 0, hat: 'brim', L: [-0.04, 0.05, 0.08], R: [0.04, 0.06, 0.09], work: { s: 1, amp: 0.5, freq: 3.2 } }); g.wall(0.018, 0.015, 0.03, 6, -0.055, -0.005, 0.12, P0.basalt); }

  // le poteau, planté au milieu du parvis : trois fûts liés, une volée de flèches
  const PX = 0.0, PZ = 1.05, B = f.sub(PX, PZ), PH = 2.02;
  B.cyl(0.15, 0.18, 0.05, 9, 0, 0.078, 0, P0.basalt); B.cyl(0.1, 0.12, 0.05, 9, 0, 0.128, 0, P1.coral); B.add(new THREE.TorusGeometry(0.128, 0.007, 3, 14).rotateX(PI / 2), 0, 0.135, 0, P5.neon, 'neon');
  for (const [y0, y1, r, c] of [[0.17, 0.85, 0.036, wood], [0.85, 1.45, 0.03, dark(wood, 1.12)], [1.45, PH, 0.024, wood]]) B.wall(r * 0.9, r, y1 - y0, 7, 0, y0, 0, c);
  for (const y of [0.42, 0.85, 1.45]) { B.wall(0.042, 0.042, 0.016, 7, 0, y - 0.024, 0, P2.lashBlack); B.wall(0.044, 0.044, 0.016, 7, 0, y - 0.008, 0, P2.lashRed); B.wall(0.042, 0.042, 0.016, 7, 0, y + 0.008, 0, P2.lashBlack); }
  const A: [number, number, number, number, number, number?][] = [[0.62, 0.2, 0.44, 0, 6], [0.62, 3.5, 0.36, 3, 2], [0.76, 1.5, 0.4, 2, 1], [0.76, -1.2, 0.46, 1, 4], [0.98, 0.7, 0.5, 4, 5, 0.12], [0.98, 2.7, 0.42, 7, 6], [1.12, -0.5, 0.38, 6, 3], [1.12, 4.1, 0.44, 0, 1, -0.14], [1.27, 1.2, 0.36, 5, 2], [1.27, 2.2, 0.46, 1, 6], [1.56, 0.1, 0.42, 2, 4], [1.56, 3.0, 0.36, 0, 5], [1.7, -1.1, 0.34, 3, 6, 0.16], [1.7, 1.9, 0.38, 7, 1], [1.84, 0.7, 0.3, 4, 3]];
  for (const [y, ry, len, c, pic, rz] of A) arrow(B, y, ry, len, ink[c], pic, { rz });
  // la flèche de la lune, droit vers le ciel ; celle qui ne tient plus que par un clou et montre ses pieds (elle balance)
  arrow(B, PH + 0.05, 0.75, 0.34, NIGHT, 0, { rz: PI / 2 });
  { const o: V3 = [0.05, 1.42, 0.035], pv = B.w(...o), S = B.on(K.sway(pv, [0, 0, 1], 0.28, 1.5), pv); arrow(S.sub(o[0], o[2]), o[1], 0, 0.34, 0xe8c050, 2, { rz: -PI / 2 + 0.2 }); }
  // la plus haute tourne : un gamin est assis dessus
  { const y = PH - 0.05, pv = B.w(0, y, 0), T = B.on(K.turn(pv, [0, 1, 0], 0.7), pv); arrow(T, y, 0, 0.52, 0xf2efe0, 6); const g = up(T, y + 0.046).sub(0.26, 0, PI / 2, 0.9); folk(still(K), g, 0, 0, 0, 0xd8563a, { sit: true, y: 0, L: [-0.07, 0.17, 0.02], R: [0.07, 0.17, 0.02] }); T.wall(0.03, 0.03, 0.05, 7, 0, y - 0.025, 0, P2.lashBlack); }
  // l'échelle du gamin
  for (const s of [-1, 1]) B.tube([-0.05 + s * 0.028, 0.08, -0.2], [s * 0.02, 1.2, -0.035], 0.006, P0.bamboo, false, 4); for (let k = 1; k < 10; k++) { const t = k / 10; B.tube([-0.05 * (1 - t) - 0.03, 0.08 + t * 1.12, -0.2 + t * 0.165], [-0.05 * (1 - t) + 0.03, 0.08 + t * 1.12, -0.2 + t * 0.165], 0.004, P0.bamboo, false, 3); }

  // le parvis des égarés
  const S = up(f, 0.082);
  // une famille derrière sa carte, plus grande qu'elle, et à l'envers
  { const g = S.sub(-0.56, 1.2, 0.25); const M: V3[] = [[-0.17, 0.03, 0.07], [-0.085, 0.035, 0.045], [0, 0.03, 0.07], [0.085, 0.035, 0.045], [0.17, 0.03, 0.07]]; for (let i = 0; i < 4; i++) { const a = M[i], b = M[i + 1], u = (w: V3): V3 => [w[0], w[1] + 0.17, w[2] + 0.005]; facet(g, [a, b, u(b), u(a)], i % 2 ? 0xf6eeda : 0xe6dabc, true); } for (const [x, y, w, h, c] of [[-0.1, 0.07, 0.05, 0.03, 0x6e9a4a], [0.02, 0.11, 0.06, 0.035, 0x6e9a4a], [0.12, 0.065, 0.035, 0.04, 0x6e9a4a], [-0.03, 0.055, 0.06, 0.006, 0xd8563a], [0.05, 0.16, 0.08, 0.005, 0xd8563a]]) g.plate(w, h, 0.004, x, y, 0.07, c); folk(K, g, -0.1, 0, 0, ink[2], { L: [-0.05, 0.14, 0.05], R: [0.03, 0.16, 0.04] }); folk(K, g, 0.09, -0.01, 0, ink[5], { long: true, skirt: ink[5], L: [-0.03, 0.16, 0.04], R: [0.06, 0.14, 0.05] }); kid(K, g, 0.21, 0.09, -0.5, ink[1], { L: [-0.03, 0.05, 0.05], R: [0.035, 0.2, 0.03] }); bag(g, -0.2, 0, 0.03, 0.3, 0x8a5a34); bag(g, -0.23, 0, 0.1, 0.9, 0x4a6a78, 0.8); }
  // deux qui montrent chacun le bon chemin, dos à dos ; un troisième au milieu, les mains sur la tête
  { const g = S.sub(0.47, 1.22, -0.2); folk(K, g, -0.06, 0, -PI / 2, ink[3], { L: [-0.03, 0.09, 0.03], R: [0.025, 0.165, 0.1] }); folk(K, g, 0.07, 0.01, PI / 2, ink[7], { hat: 'brim', L: [-0.025, 0.165, 0.1], R: [0.03, 0.09, 0.03] }); folk(K, g, 0.01, 0.13, PI + 0.3, cloth(5, 1), { L: [-0.03, 0.19, 0.0], R: [0.03, 0.19, 0.0] }); }
  // l'homme qui attend depuis si longtemps : la barbe jusqu'aux pieds, une poule y couve, une plante a poussé sur sa valise
  { const g = S.sub(-1.12, 1.24, 0.6); g.box(0.24, 0.014, 0.06, 0, 0.05, 0, P4.glulam); for (const s of [-1, 1]) g.shell('b', 0.02, 0.05, 0.05, s * 0.095, 0, 0, P4.glulamD); folk(K, g, -0.03, 0.0, 0, ink[4], { sit: true, y: 0.064, beard: [0xe8e4dc, 0.09, 0.05], hair: 0xe8e4dc, long: true, L: [-0.04, 0.1, 0.05], R: [0.035, 0.1, 0.05] }); facet(g, [[-0.055, 0.1, 0.055], [-0.005, 0.1, 0.055], [0.02, 0.006, 0.1], [-0.075, 0.006, 0.1]], 0xe8e4dc, true); g.cyl(0.05, 0.055, 0.012, 7, -0.03, 0.0, 0.13, 0xe8e4dc); hen(up(g, 0.01), -0.03, 0.13, 0.4, 0xb0603a); bag(g, 0.09, 0.064, 0.0, 0, 0x8a5a34); up(g, 0.11).add(new THREE.ConeGeometry(0.004, 0.05, 3), 0.09, 0.025, 0, 0x5f9440); for (const s of [-1, 1]) facet(g, [[0.09, 0.15, 0], [0.09 + s * 0.03, 0.17, 0.01], [0.09 + s * 0.045, 0.155, 0]], 0x6fae4e, true); }
  // le vieux navigateur, un doigt mouillé en l'air ; son groupe le suit à la queue leu leu, tenu à une corde
  { const P: [number, number][] = [[0.92, 1.2], [1.05, 1.1], [1.17, 0.99], [1.25, 0.85]]; folk(K, S, 0.8, 1.31, -2.3, NIGHT, { beard: [0xf0ece2, 0.045], hair: 0xf0ece2, skirt: 0xe8d8b0, L: [-0.05, 0.1, -0.03], R: [0.035, 0.25, 0.02] }); P.forEach(([x, z], i) => { (i === 2 ? kid : folk)(K, S, x, z, -2.2, ink[(i * 3 + 1) % 8], { step: 0.045, long: i === 1, L: [-0.04, 0.12, 0.05], R: [0.03, 0.08, 0.03] }); if (i % 2 === 0) bag(S, x + 0.06, 0, z + 0.03, 0.8, [0x8a5a34, 0, 0x4a6a78][i], 0.85); }); for (let i = 0; i + 1 < P.length; i++) S.tube([P[i][0] - 0.02, 0.1, P[i][1] + 0.03], [P[i + 1][0] - 0.02, 0.1, P[i + 1][1] + 0.03], 0.004, P0.sennit, false, 3); }
  // le taxi : une pirogue sur roues, son cocher endormi sous son chapeau
  { const g = S.sub(1.2, 1.32, 0.12), h = up(g, 0.045); canoeHull(h, 0, 0, 0, 0.4, 0.052, 0.055, ink[1], { inside: dark(ink[1], 0.55) }); for (const x of [-0.09, 0.09]) for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8).rotateX(PI / 2), x, 0.03, s * 0.055, P0.tapaBlack); g.add(new THREE.CircleGeometry(0.015, 6).rotateY(s > 0 ? 0 : PI), x, 0.03, s * 0.0625, P5.neon, 'neon'); } folk(K, h, 0.06, 0, -PI / 2, ink[6], { sit: true, y: 0.02, hat: 'brim', L: [-0.02, 0.07, 0.05], R: [0.02, 0.07, 0.05] }); for (const s of [-1, 1]) h.tube([-0.05, 0.04, s * 0.04], [-0.05, 0.2, s * 0.04], 0.005, P0.bamboo, false, 3); h.box(0.15, 0.01, 0.12, -0.05, 0.2, 0, cream); h.box(0.06, 0.03, 0.03, -0.05, 0.21, 0, 0xffe6a0, true); }

  // les deux guichets, de part et d'autre : des fares ronds au toit de bois, la queue, l'horloge aux trois aiguilles
  for (const s of [-1, 1]) { const g = S.sub(s * 1.28, 0.86); if (s > 0) continue; g.wall(0.13, 0.135, 0.2, 9, 0, 0, 0, cream); tapaBand(g, 0, 0.15, 0.128, 0.12, 0.026); g.plate(0.1, 0.08, 0.012, 0, 0.065, 0.122, 0xffe6b0, true); g.box(0.13, 0.01, 0.04, 0, 0.056, 0.14, P4.glulam); g.wall(0.02, 0.19, 0.1, 9, 0, 0.2, 0, wood); g.wall(0.192, 0.192, 0.012, 9, 0, 0.192, 0, band); g.ball(0.022, 0, 0.31, 0, P5.neon2, true); folk(K, g, 0.02, 0.25, PI, ink[0], { L: [-0.03, 0.15, 0.07], R: [0.03, 0.09, 0.03] }); folk(K, g, 0.03, 0.36, PI, ink[6], { long: true, hat: 'brim', L: [-0.03, 0.09, 0.03], R: [0.03, 0.09, 0.03] }); }

  // les quais : on court dans les deux sens, on s'embrasse, le cochon garde les bagages, la marchande de fruits à pain
  for (const [x, z, ry, c, a] of [[-0.45, -0.95, 0.1, 0, 1], [-0.4, -0.2, PI, 3, 1], [-0.52, 0.42, 0.2, 5, 0], [0.42, 0.36, PI - 0.1, 2, 1], [0.5, -0.62, 0.0, 6, 1], [0.4, -1.2, PI, 1, 0], [-1.28, -0.3, PI, 7, 1], [1.3, -0.7, 0, 4, 1]]) { folk(K, q, x, z, ry, ink[c], { step: a ? 0.065 : 0, long: c % 3 === 0, hat: c === 6 ? 'brim' : undefined, L: a ? [-0.045, 0.13, 0.055] : undefined, R: [0.045, 0.09, 0.0] }); bag(q, x + 0.055, a ? 0.03 : 0, z, ry + 0.1, [0x8a5a34, 0x4a6a78, 0xa84a3a][c % 3], 0.85); }
  { folk(K, q, -1.3, 0.3, PI / 2, ink[5], { long: true, skirt: ink[5], L: [-0.03, 0.17, 0.05], R: [0.03, 0.17, 0.05] }); folk(K, q, -1.21, 0.3, -PI / 2, ink[2], { L: [-0.03, 0.15, 0.05], R: [0.03, 0.15, 0.05] }); }
  { for (let i = 0; i < 5; i++) bag(q, 1.24 + (i % 3) * 0.06, i > 2 ? 0.05 : 0, 0.02 + (i % 2) * 0.03, i * 0.4, [0x8a5a34, 0x4a6a78, 0xa84a3a, 0xc8a050, 0x6a4a78][i]); pig(q, 1.3, 0.0, 0.16, -0.4, 0x4a3c36, 0.9); }
  { const g = q.sub(-1.32, -0.86, PI / 2); g.box(0.24, 0.012, 0.09, 0, 0.09, 0, P4.glulam); for (const s of [-1, 1]) g.shell('b', 0.02, 0.09, 0.07, s * 0.1, 0, 0, P4.glulamD); for (const x of [-0.07, 0.0, 0.07]) basket(g, x, 0.1, 0, 0.03, [0x8ab04a, 0xe0a030, 0xd8563a][Math.round(x * 14) + 1]); folk(K, g, 0, -0.08, 0, 0x4f7a5a, { apron: 0xf0e2c4, hat: 'brim', L: [-0.05, 0.13, 0.06], R: [0.05, 0.13, 0.06] }); }
  for (const x of [-1.3, 1.3]) for (const z of [-1.3, 0.56]) lamp5(q, x, z, 0.3);
  for (const [x, z] of [[-0.98, 1.4], [0.98, 1.42], [-0.3, 1.44], [0.3, 1.44]]) lamp5(S, x, z, 0.3);
  // les bacs de cocotiers du parvis, les fougères du bout des quais
  { const g = S.sub(-1.34, 1.36); g.wall(0.07, 0.055, 0.07, 7, 0, 0, 0, P0.basalt); } cocotier(S, -1.34, 1.36, 0.5, 2003, { lean: 0.05, ry: 0.8, y: 0.05, crown: 0.16 }); for (const [x, z] of [[-1.38, -0.56], [1.38, -1.0], [1.4, 0.4], [-1.4, 0.04]]) { q.shell('b', 0.1, 0.05, 0.14, x, 0, z, P0.basalt); fern(up(q, 0.05), x, z, 0.08, 2005 + z * 9, 0x6fae4e); }

  if (!K.far) return;
  const Q = new Lean(K.far()), c0 = (ZB + ZF) / 2; Q.box(2.94, 0.012, ZF - ZB, 0, -0.008, c0, 0x9c8e78);
  for (const x of [-0.9, 0, 0.9]) { for (const d of [-0.06, 0.06]) Q.shell('brlfd', 0.018, 0.02, ZF - ZB, x + d, -0.002, c0, P4.steel); Q.shell('b', 0.28, 0.12, 0.05, x, 0, ZF + 0.02, P1.carved); }
  for (const [x, w] of [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]]) { Q.shell('b', w, 0.068, 2.08, x, 0, c0 + 0.03, 0xd8b684); for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) Q.shell('brlfd', 0.022, 0.004, 2.08, x + s * (w / 2 - 0.018), 0.066, c0 + 0.03, P5.neon, 'neon'); } Q.shell('b', 2.94, 0.082, 0.86, 0, 0, 1.06, 0xdcc49a);
  for (const s of [-1, 1]) { const at = keelUp(Q, s * 0.45, HYY, HZ, HL, HW, HH, [band, wood], { n: 6, m: 4 }); for (const e of [0.25, 0.75]) for (const t of [-0.4, 0, 0.4]) { const c = at(t, e, 0.012); Q.add(new THREE.CircleGeometry(0.045, 5).rotateY(PI / 2).rotateZ(PI * e), c[0], c[1], c[2], 0xffe6b0, true); } for (const z of [-0.7, 0.7]) for (const e of [-1, 1]) Q.wall(0.018, 0.018, 0.4, 3, s * 0.45 + e * 0.19, QY, HZ + z, P1.carved); }
  for (const t of [-0.66, 0, 0.66]) { const z = HZ + (t * HL) / 2; Q.box(2.6, 0.026, 0.026, 0, HYY + 0.07, z, P4.glulamD); } for (const s of [-1, 1]) keelUp(Q, s * 1.33, HYY - 0.03, HZ, 1.9, 0.085, 0.11, [wood], { n: 3, m: 2 });
  { const b = Q.sub(PX, PZ); b.wall(0.14, 0.17, 0.1, 6, 0, 0.078, 0, P0.basalt); b.wall(0.024, 0.036, PH - 0.17, 5, 0, 0.17, 0, wood); for (const [y, ry, len, c, , rz] of A) arrow(b, y, ry, len, ink[c], 0, { rz, far: true }); arrow(b, PH + 0.05, 0.75, 0.34, NIGHT, 0, { rz: PI / 2, far: true }); }
  const E = up(Q, 0.08); { const g = E.sub(-1.28, 0.86); g.wall(0.13, 0.135, 0.2, 6, 0, 0, 0, cream); g.wall(0.02, 0.19, 0.11, 6, 0, 0.19, 0, wood); } E.shell('b', 0.4, 0.09, 0.1, 1.2, 0.02, 1.32, ink[1], false, 0, 0.12); E.box(0.34, 0.17, 0.02, -0.55, 0.03, 1.27, 0xf6eeda, false, 0, 0.25);
  for (const [x, z, c] of [[-0.63, 1.2, ink[2]], [-0.46, 1.17, ink[5]], [0.41, 1.21, ink[3]], [0.54, 1.24, ink[7]], [0.8, 1.31, NIGHT], [0.92, 1.2, ink[1]], [1.05, 1.1, ink[4]], [1.17, 0.99, ink[7]], [-1.13, 1.24, ink[4]]]) E.shell('b', 0.055, 0.19, 0.045, x, 0, z, c);
  cocotier(E, -1.34, 1.36, 0.5, 2003, { lean: 0.03, ry: 2.4, crown: 0.13, far: true });
}

export const MODELS: MahinaMaquettes = { terminal: { size: 3, ages: { 5: crossroads } } };
