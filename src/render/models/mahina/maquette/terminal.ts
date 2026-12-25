import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, cocotier, facet, fern, hen, palmRoof, pig, smokeAt, soup, tapaBand, tinRoof, up } from '../pieces';
import { BLACK, BRASS, LIT, NIGHT, disc, gasLamp, kid, lamp4, lamp5, still } from './frontForge';
import { dot, elder } from './temple';

/**
 * La gare centrale des Mahina (3 × 3) façon maquette (âges 3 et 4 : lot 13k, 25 déc. 2026).
 * - Âge 3, un peu plus loin : tous les jours, la grand-mère demande gentiment au mécanicien de la déposer un peu plus loin. La
 *   belle façade a maintenant un trou en forme de locomotive (`HOLE`, avec ses rideaux), les rails traversent le parvis jusqu'à
 *   sa porte. La voisine a vu ça, on pose déjà les siens.
 * - Âge 4, le gros câlin : il part trois jours, toute la famille est venue l'embrasser. Trois étages de gens sur le parvis
 *   (`HUG`, `hugger`) ; on ne voit plus de lui que sa main et son billet. Le contrôleur est pris dedans.
 *
 * Âge 5 (lot 12g, 24 déc. 2026), la gare intermodale : le poteau indicateur.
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

// ---------- Âge 3 : un peu plus loin ----------

/** Les trois voies, leurs quais de corail et leur parvis bas, communs aux âges 3 et 4 ; la voie du milieu n'a plus de butoir si `open` */
function lanes(f: Lean, o: { bed: number; sleeper: number; top: number; side: number; edge: number; open?: boolean; buffer: number; pad: number }) {
  const L = ZF - ZB, c = (ZB + ZF) / 2;
  for (const x of [-0.9, 0, 0.9]) {
    f.box(0.44, 0.012, L, x, -0.012, c, o.bed); for (let z = ZB + 0.06; z < ZF; z += 0.17) f.shell('b', 0.24, 0.012, 0.045, x, -0.006, z, o.sleeper);
    for (const d of [-0.06, 0.06]) f.shell('bfd', 0.015, 0.02, L, x + d, -0.004, c, P4.steel);
    if (x || !o.open) { f.shell('b', 0.3, 0.08, 0.045, x, 0.01, ZF + 0.02, o.buffer); for (const s of [-1, 1]) f.box(0.05, 0.035, 0.03, x + s * 0.08, 0.1, ZF - 0.004, 0xf1ede4); }
  }
  for (const [x, w] of [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]]) {
    const l = L - 0.06, z = c + 0.03; f.shell('bt', w - 0.012, 0.058, l, x, 0, z, o.side); f.shell('b', w, 0.012, l, x, 0.056, z, o.top);
    for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) f.shell('bfd', 0.022, 0.004, l, x + s * (w / 2 - 0.018), 0.067, z, o.edge);
    for (let k = 0; k < 7; k++) f.plate(w - 0.06, 0.001, 0.006, x, 0.0682, ZB + 0.24 + k * 0.29, dark(o.top, 0.84));
  }
  f.box(2.96, 0.012, 0.86, 0, 0, 1.07, o.pad);
}
/** Les mêmes, de loin */
function lanesFar(Q: Lean, o: { bed: number; top: number; buffer: number; pad: number; open?: boolean }) {
  const c0 = (ZB + ZF) / 2; Q.box(2.94, 0.012, ZF - ZB, 0, -0.008, c0, o.bed); Q.box(2.94, 0.012, 0.84, 0, 0, 1.07, o.pad);
  for (const x of [-0.9, 0, 0.9]) { for (const d of [-0.06, 0.06]) Q.shell('brlfd', 0.018, 0.02, ZF - ZB, x + d, -0.002, c0, P4.steel); if (x || !o.open) Q.shell('b', 0.28, 0.12, 0.05, x, 0, ZF + 0.02, o.buffer); }
  for (const [x, w] of [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]]) Q.shell('b', w, 0.068, 2.08, x, 0, c0 + 0.03, o.top);
}
/** Le chemin des rails bricolés : tout droit par le trou, puis un virage, puis tout droit. `s` : 1 vers la maison, -1 vers la voisine */
const detour = (s: number, end: number): [number, number][] => [[0, ZF - 0.02], [0, 0.98], ...Array.from({ length: 6 }, (_, i): [number, number] => { const a = ((i + 1) / 6) * (PI / 2); return [s * (0.3 - 0.3 * Math.cos(a)), 0.98 + 0.3 * Math.sin(a)]; }), [s * end, 1.28]];
/** Deux rails le long d'un chemin, à la hauteur `y` */
function railsOn(f: Lean, P: [number, number][], y: number, c: number, far = false) {
  for (let i = far ? 2 : 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), g = f.sub((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-dz, dx)); for (const d of [-0.06, 0.06]) g.shell(far ? 'brlfd' : 'brl', L + 0.01, 0.018, 0.014, 0, y, d, c); }
}
/** La petite locomotive, l'avant vers +x, posée sur ses rails (haute de 0,35) ; `far` : deux boîtes et sa cheminée */
function engine(g: Lean, c: number, far = false) {
  const red = 0xb8402c, blk = 0x26262c;
  if (far) { g.shell('b', 0.4, 0.05, 0.13, 0, 0.02, 0, red); g.shell('b', 0.24, 0.12, 0.12, 0.07, 0.07, 0, blk); g.shell('b', 0.13, 0.2, 0.15, -0.12, 0.07, 0, c); g.wall(0.03, 0.02, 0.1, 5, 0.14, 0.19, 0, blk); return; }
  g.box(0.4, 0.028, 0.12, 0, 0.055, 0, red); g.box(0.02, 0.045, 0.15, 0.2, 0.045, 0, red); facet(g, [[0.21, 0.06, 0.07], [0.21, 0.06, -0.07], [0.26, 0.012, 0]], red, true);
  for (const s of [-1, 1]) { for (const x of [-0.13, 0.0, 0.12]) { g.add(new THREE.CylinderGeometry(0.038, 0.038, 0.012, 9).rotateX(PI / 2), x, 0.052, s * 0.072, red); g.add(new THREE.CircleGeometry(0.012, 5).rotateY(s > 0 ? 0 : PI), x, 0.052, s * 0.0785, BRASS); } g.box(0.27, 0.01, 0.008, -0.005, 0.044, s * 0.083, BRASS); }
  g.add(new THREE.CylinderGeometry(0.058, 0.058, 0.25, 10).rotateZ(PI / 2), 0.065, 0.142, 0, blk); for (const x of [-0.02, 0.07, 0.155]) g.add(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 10, 1, true).rotateZ(PI / 2), x, 0.142, 0, BRASS);
  g.add(new THREE.CircleGeometry(0.044, 9).rotateY(PI / 2), 0.1915, 0.142, 0, 0x4a4a52); g.ball(0.02, 0.196, 0.215, 0, LIT, 'neon'); g.wall(0.018, 0.022, 0.06, 7, 0.135, 0.195, 0, blk); g.wall(0.036, 0.018, 0.035, 7, 0.135, 0.255, 0, blk); g.add(new THREE.CircleGeometry(0.03, 7).rotateX(-PI / 2), 0.135, 0.282, 0, 0x121214); g.ball(0.026, 0.045, 0.2, 0, BRASS, false, 1, 0.9, 1);
  // la cabine : bas plein, montants, toit bombé, ses pots de géraniums (la grand-mère a trouvé ça triste)
  g.box(0.13, 0.085, 0.15, -0.125, 0.083, 0, c); for (const x of [-0.182, -0.068]) for (const s of [-1, 1]) g.box(0.014, 0.115, 0.014, x, 0.168, s * 0.068, c); g.box(0.17, 0.014, 0.18, -0.125, 0.283, 0, dark(c, 0.8)); g.box(0.14, 0.012, 0.11, -0.125, 0.297, 0, dark(c, 0.92));
  for (const [x, z] of [[-0.17, 0.05], [-0.125, 0.055], [-0.08, 0.05]]) { g.cup(0.014, 0.01, 0.02, 5, x, 0.3, z, 0xb06a3a); g.add(new THREE.OctahedronGeometry(0.018), x, 0.334, z, 0xe0483a); }
}
/** Le wagon ouvert des voyageurs, le long de x */
function openCar(g: Lean, c: number, far = false) {
  if (far) { g.shell('b', 0.34, 0.11, 0.15, 0, 0.03, 0, c); return; }
  g.box(0.35, 0.022, 0.14, 0, 0.06, 0, 0x2a2622); for (const s of [-1, 1]) { g.box(0.35, 0.05, 0.012, 0, 0.082, s * 0.068, c); g.box(0.35, 0.008, 0.016, 0, 0.132, s * 0.068, dark(c, 1.3)); g.box(0.012, 0.075, 0.148, s * 0.17, 0.082, 0, c); for (const x of [-0.11, 0.11]) g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8).rotateX(PI / 2), x, 0.044, s * 0.072, 0xb8402c); }
}
/** La façade du milieu, percée d'une locomotive : le contour du trou, de face (demi-largeur, hauteur) ; un pignon mince, pour voir au travers */
const HOLE: [number, number][] = [[0.185, 0], [0.185, 0.075], [0.145, 0.1], [0.145, 0.3], [0.19, 0.3], [0.19, 0.34], [0.056, 0.37], [0.05, 0.43], [0.085, 0.51], [0, 0.51]];
function holed(f: Lean, z: number, d: number, c: number, far = false) {
  const w = 0.39, top: [number, number][] = [[w, 0.68], [0.3, 0.78], [0.17, 0.8], [0.12, 0.9], [0, 0.95]], half = [...HOLE.slice(0, -1).reverse(), [w, 0], ...top] as [number, number][];
  const S = new THREE.Shape([...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y))); f.add(new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: false }), 0, 0, z, c);
  if (!far) for (const s of [-1, 1]) for (let i = 0; i + 1 < HOLE.length; i++) { const [a, b] = [HOLE[i], HOLE[i + 1]]; f.tube([s * a[0], a[1], z + d], [s * b[0], b[1], z + d], 0.009, i % 2 ? 0xa8583a : 0xc07a50, false, 4); }
  // on l'a même éclairé, comme une enseigne
  if (!far) for (const s of [-1, 1]) for (const [x, y] of [[0.2, 0.05], [0.165, 0.16], [0.165, 0.24], [0.21, 0.32], [0.14, 0.375], [0.07, 0.42], [0.098, 0.5]]) f.add(new THREE.OctahedronGeometry(0.012), s * x, y, z + d + 0.01, 0xffd98a, 'neon');
}

function littleFurther(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), q = up(f, QY), g0 = up(f, 0.012), roof = [P3.paintGreen, P3.paintBlue, P3.paintRust][v], tin = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], cab = [P3.paintBlue, P3.paintRust, P3.paintGreen][v], wood = P0.post, ZH = 0.82;
  lanes(f, { bed: 0xa39a8e, sleeper: P0.postD, top: P1.coral, side: P0.basaltL, edge: P3.lime, open: true, buffer: P0.postD, pad: 0xd6c8a4 });
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) f.plate(0.27, 0.001, 0.26, -1.3 + i * 0.29, 0.0125, 1.05 + j * 0.28, 0xc8b88e);

  // la belle gare de chaux : les deux ailes, leurs fenêtres (il manque des volets, on les a pris pour les rails), leur toit
  for (const s of [-1, 1]) {
    const g = f.sub(s * 0.9, ZH), D = 0.1; g.box(1.06, 0.04, 0.24, 0, 0, 0, P0.basaltL); g.shell('b', 1.02, 0.27, 0.2, 0, 0.04, 0, P3.lime);
    for (let k = 0; k < 4; k++) { const x = -0.375 + k * 0.25; g.plate(0.08, 0.14, 0.006, x, 0.1, D + 0.002, LIT, true); g.plate(0.08, 0.14, 0.006, x, 0.1, -D - 0.002, LIT, true, 0, PI); g.box(0.1, 0.012, 0.014, x, 0.245, D + 0.004, P3.limeD); g.box(0.006, 0.14, 0.006, x, 0.1, D + 0.006, P3.lime); for (const e of [-1, 1]) if ((k * 2 + e + (s > 0 ? 1 : 0)) % 5) g.box(0.03, 0.145, 0.01, x + e * 0.057, 0.098, D + 0.006, roof); }
    tapaBand(g, 0, 0.275, D + 0.006, 1.0, 0.028); tinRoof(g, 0, 0.31, 0, 0.78, 0.15, 0.13, roof, { segs: 4 });
  }
  // le pavillon du milieu, son horloge, sa cloche ; et le trou, en forme de locomotive
  holed(f, ZH + 0.02, 0.08, P3.lime);
  for (const [z, b] of [[ZH + 0.103, false], [ZH + 0.017, true]] as [number, boolean][]) { disc(f, 0, 0.665, z, 0.075, 14, 0xf6f0e0, 'neon', b); f.add(new THREE.TorusGeometry(0.078, 0.008, 3, 14), 0, 0.665, z, roof); } f.box(0.007, 0.05, 0.004, 0, 0.665, ZH + 0.106, BLACK); f.box(0.036, 0.007, 0.004, 0.016, 0.663, ZH + 0.106, BLACK);
  for (const s of [-1, 1]) { f.box(0.045, 0.64, 0.02, s * 0.36, 0.02, ZH + 0.106, P3.limeD); f.tube([s * 0.4, 0.695, ZH + 0.06], [s * 0.3, 0.795, ZH + 0.06], 0.016, roof, false, 4); f.tube([s * 0.3, 0.795, ZH + 0.06], [s * 0.17, 0.815, ZH + 0.06], 0.016, roof, false, 4); f.tube([s * 0.125, 0.91, ZH + 0.06], [0, 0.965, ZH + 0.06], 0.016, roof, false, 4); } f.ball(0.022, 0, 0.99, ZH + 0.06, BRASS); 
  // on y a mis des rideaux, une tringle, une jardinière de fleurs ; les briques sont rangées à côté, on ne bouche plus
  f.tube([-0.2, 0.295, ZH + 0.12], [0.2, 0.295, ZH + 0.12], 0.007, BRASS, false, 5); for (const e of [-1, 1]) f.ball(0.013, e * 0.205, 0.295, ZH + 0.12, BRASS);
  for (const e of [-1, 1]) { const T = (k: number) => e * (0.182 - k * 0.026), M = (k: number) => e * (0.166 - k * 0.009), B = (k: number) => e * (0.186 - k * 0.018), z = ZH + 0.12; for (let k = 0; k < 4; k++) { const c = k % 2 ? 0xf6f0e4 : 0xc84a3a; facet(f, [[T(k), 0.29, z], [T(k + 1), 0.29, z + 0.004], [M(k + 1), 0.15, z + 0.014], [M(k), 0.15, z + 0.01]], c, true); facet(f, [[M(k), 0.15, z + 0.01], [M(k + 1), 0.15, z + 0.014], [B(k + 1), 0.03, z + 0.012], [B(k), 0.03, z + 0.008]], c, true); } f.box(0.05, 0.012, 0.018, e * 0.15, 0.145, z + 0.013, BRASS); }
  { const g = f.sub(0.47, 0.985, 0.2); for (let y = 0; y < 3; y++) for (let k = 0; k < 3 - y; k++) g.box(0.052, 0.024, 0.036, -0.055 + k * 0.056 + y * 0.028, 0.012 + y * 0.025, 0, y % 2 ? P3.lime : P3.limeD); }

  // les rails bricolés : par le trou, en travers du parvis, jusqu'à la porte ; les traverses sont ce qu'on a trouvé
  const RY = 0.02, way = detour(1, 0.9), other = detour(-1, 0.6); railsOn(f, way, RY, P4.steel); railsOn(f, other.slice(2), RY, P4.steel);
  { const T: [number, number, number, number][] = [[0, 0.74, 0, 0], [0, 0.9, 0, 1], [0.012, 1.05, 0.25, 2], [0.07, 1.17, 0.85, 0], [0.18, 1.255, 1.25, 3], [0.31, 1.28, 1.6, 1], [0.44, 1.28, 1.5, 4], [0.57, 1.28, 1.6, 0], [0.7, 1.28, 1.52, 2], [0.83, 1.28, 1.6, 3], [-0.07, 1.17, -0.85, 1], [-0.18, 1.255, -1.25, 4], [-0.32, 1.28, 1.55, 0], [-0.46, 1.28, 1.62, 3], [-0.6, 1.28, 1.5, 1], [-0.73, 1.28, 1.66, 2]];
    for (const [x, z, ry, k] of T) { const g = g0.sub(x, z, ry); if (k === 0) g.box(0.24, 0.01, 0.045, 0, 0, 0, P0.postD); else if (k === 1) { g.box(0.145, 0.01, 0.05, 0.03, 0, 0, roof); for (const e of [-0.02, 0.03, 0.08]) g.plate(0.03, 0.002, 0.036, e, 0.0095, 0, dark(roof, 0.75)); g.box(0.09, 0.01, 0.05, -0.095, 0, 0, dark(roof, 1.12)); } else if (k === 2) { g.tube([-0.16, 0.007, 0], [0.06, 0.007, 0], 0.007, wood, false, 4); g.box(0.1, 0.008, 0.045, 0.1, 0.001, 0, wood); } else if (k === 3) { for (const s of [-1, 1]) g.box(0.27, 0.009, 0.01, 0, 0, s * 0.02, P0.bamboo); for (let e = 0; e < 5; e++) g.box(0.01, 0.008, 0.04, -0.11 + e * 0.055, 0.001, 0, P0.bamboo); } else g.add(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 6).scale(1, 1, 0.24), 0, 0.005, 0, 0xe0a848); } }
  // le butoir du bout : un coussin
  { const g = f.sub(0.925, 1.28); g.add(new THREE.SphereGeometry(0.06, 7, 4).scale(0.42, 0.75, 1.25), 0, 0.062, 0, 0xd8604a); for (const s of [-1, 1]) g.ball(0.01, 0, 0.09, s * 0.07, 0xf0c050); }

  // la locomotive et son wagon, arrêtés devant la porte ; elle descend, son panier au bras, et elle paie en gâteau
  { const g = up(f.sub(0.63, 1.28), RY); engine(g, cab); smokeAt(K, g, 0.135, 0.32, 0, 1); folk(S, g, -0.13, 0.012, 0.35, 0x3a4a5e, { y: 0.083, hat: 'cap', legs: 0x2a2a32, L: [-0.04, 0.09, 0.03], R: [0.05, 0.1, 0.08] }); }
  { const g = up(f.sub(0.2, 1.24, -0.2), RY); openCar(g, tin); const P: [number, number, number, number, Parameters<typeof folk>[6]][] = [[-0.11, -0.02, 1.4, 1, { L: [-0.02, 0.09, 0.05], R: [0.02, 0.1, 0.05] }], [-0.02, 0.025, -1.5, 4, { L: [-0.02, 0.1, 0.05], R: [0.02, 0.09, 0.05] }], [0.07, -0.02, 0.4, 2, { hat: 'brim', L: [-0.03, 0.11, 0.03], R: [0.012, 0.115, 0.03] }], [0.125, 0.028, 1.2, 6, { long: true, L: [-0.03, 0.06, 0.05], R: [0.04, 0.17, 0.04] }]]; for (const [x, z, ry, c, o] of P) folk(S, g, x, z, ry, cloth(3, c), { sit: true, y: 0.082, ...o }); g.box(0.05, 0.012, 0.04, -0.065, 0.14, 0, wood); for (const e of [-0.012, 0.008]) g.box(0.012, 0.002, 0.018, -0.065 + e, 0.152, e, 0xf6f0e4); }
  { const y = 0.012; f.box(0.07, 0.03, 0.05, 0.5, y, 1.395, wood); const g = elder(K, f, 0.585, 1.42, 2.6, 0xb8506a, { bun: true, skirt: 0x6a4a78, L: [-0.05, 0.07, 0.03], R: [0.045, 0.14, 0.07] }); g.cyl(0.034, 0.03, 0.006, 8, 0.045, 0.15, 0.085, 0xf6f0e4); g.wall(0.026, 0.026, 0.024, 8, 0.045, 0.156, 0.085, 0xd89a50); g.add(new THREE.CircleGeometry(0.026, 8).rotateX(-PI / 2), 0.045, 0.18, 0.085, 0xf4dca0); g.ball(0.008, 0.045, 0.186, 0.085, 0xd83a3a); basket(g, -0.065, 0.03, 0.03, 0.024, 0x7a9a4a); }

  // chez elle : le petit fare, sa porte sur les rails, le paillasson, le chat qui l'attend, le linge, les fleurs
  { const X = 1.225, Z = 1.21, g = f.sub(X, Z); g.box(0.4, 0.034, 0.42, 0, 0, 0, P0.basaltL); g.shell('b', 0.32, 0.17, 0.34, 0, 0.034, 0, P1.mat); for (const [x, z] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) g.wall(0.012, 0.014, 0.18, 5, x * 0.165, 0.034, z * 0.175, P1.carved);
    g.box(0.008, 0.13, 0.085, -0.163, 0.034, 0.02, 0x4a6a8a); g.plate(0.06, 0.06, 0.006, -0.164, 0.105, 0.02, LIT, true, 0, -PI / 2); g.plate(0.07, 0.06, 0.006, 0.02, 0.09, 0.1725, LIT, true); g.box(0.09, 0.012, 0.014, 0.02, 0.078, 0.176, P1.carved); for (const e of [-0.025, 0, 0.025]) g.add(new THREE.OctahedronGeometry(0.014), 0.02 + e, 0.098, 0.182, 0xe0483a);
    palmRoof(g, 0, 0.2, 0, 0.12, 0.225, 0.2, { ry: PI / 2, rows: 3, segs: 4 }); g.box(0.07, 0.006, 0.1, -0.215, 0.012, 0.02, 0xa85a3a);
    // la pancarte de la halte, avec sa petite maison peinte, et sa lanterne
    f.wall(0.007, 0.009, 0.3, 5, 0.99, 0.012, 1.43, wood); f.box(0.13, 0.07, 0.01, 0.99, 0.24, 1.44, 0x2e4a6e); f.box(0.034, 0.024, 0.003, 0.99, 0.252, 1.4465, 0xf6f0e4, 'neon'); facet(f, [[0.965, 0.276, 1.4475], [1.015, 0.276, 1.4475], [0.99, 0.3, 1.4475]], 0xf6f0e4, false, 'neon'); f.box(0.03, 0.034, 0.03, 0.99, 0.315, 1.43, LIT, 'neon'); f.cone(0.028, 0.02, 4, 0.99, 0.349, 1.43, BLACK); }
  { const g = f.sub(0.985, 1.17, 2.2); g.shell('b', 0.028, 0.045, 0.034, 0, 0.012, 0, 0xd88a3a); g.box(0.03, 0.028, 0.028, 0, 0.055, 0.012, 0xd88a3a); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.007, 0.014, 3), s * 0.01, 0.089, 0.012, 0xd88a3a); g.tube([0, 0.018, -0.017], [0.03, 0.05, -0.035], 0.005, 0xd88a3a, false, 3); }

  // la voisine a vu ça : elle aussi, juste un peu plus loin ; l'équipe la suit avec un rail ; deux autres font la queue
  elder(K, f, -1.17, 1.3, -PI / 2 + 0.3, 0x4a7a5a, { bun: true, skirt: 0x8a3a4a, L: [-0.045, 0.1, 0.04], R: [0.03, 0.15, 0.11] }); f.tube([-1.205, 0.012, 1.345], [-1.2, 0.105, 1.33], 0.005, wood, false, 4);
  { const a: V3 = [-0.98, 0.115, 1.2], b: V3 = [-0.62, 0.115, 1.17]; f.tube(a, b, 0.011, P4.steel, false, 4); for (const [x, c, o] of [[-0.94, 3, 0.03], [-0.67, 1, 0.03]]) folk(K, f, x, 1.165 - (x + 0.94) * 0.08, -PI / 2, cloth(3, c), { step: o, hat: 'cap', L: [-0.02, 0.115, 0.045], R: [0.045, 0.118, 0.0] }); }
  { const g = f.sub(-0.8, 1.38); folk(K, g, 0, 0, PI - 0.3, cloth(3, 5), { sit: true, y: 0.02, R: [0.05, 0.12, 0.06], work: { s: 1, amp: 0.6, freq: 4, tool: (k, h) => { k.tube([h[0], h[1] - 0.03, h[2]], [h[0], h[1] + 0.05, h[2] + 0.02], 0.004, wood, false, 3); k.box(0.02, 0.016, 0.04, h[0], h[1] + 0.045, h[2] + 0.02, P0.basalt); } } }); }
  for (const [x, z, ry, c, s] of [[-1.33, 1.06, 0.9, 0xc88a3a, 0x3a5a7a], [-1.4, 1.2, 0.9, 0x7a5a9a, 0x4a4a3a]]) { elder(K, f, x, z, ry, c, { bun: true, skirt: s, R: [0.045, 0.14, 0.05] }); basket(f, x + 0.06, 0.012, z + 0.07, 0.024, 0xd8a040); }

  // le chef de gare, assis sur la moitié du butoir, la tête dans les mains ; l'autre moitié ; le balayeur a renoncé
  f.box(0.13, 0.05, 0.045, -0.2, 0.012, 0.66, P0.postD, false, 0.12); f.box(0.12, 0.05, 0.045, 0.2, 0.012, 0.67, P0.postD, false, -0.5, 0.6); folk(S, q, -0.32, 0.6, 0.5, 0x2e4a6e, { sit: true, y: 0.03, hat: 'cap', L: [-0.018, 0.085, 0.032], R: [0.018, 0.085, 0.032] }); q.box(0.07, 0.03, 0.05, -0.32, 0, 0.59, P0.postD);

  // les deux auvents de tôle des quais, leurs poteaux sculptés, leur frise ; les voies restent à ciel ouvert
  for (const s of [-1, 1]) {
    const x = s * 0.45, z = -0.42, L = 1.9; for (const e of [-1, 1]) { f.box(0.31, 0.012, L, x + e * 0.145, 0.475, z, e * s > 0 ? tin : dark(tin, 0.9), false, -e * 0.24); for (let k = 0; k < 9; k++) f.box(0.31, 0.01, 0.01, x + e * 0.145, 0.484, z - L / 2 + 0.1 + k * 0.2125, dark(tin, 0.72), false, -e * 0.24); f.box(0.008, 0.035, L, x + e * 0.292, 0.42, z, P3.lime); for (let k = 0; k < 12; k++) { const zz = z - L / 2 + 0.08 + k * 0.158, X = x + e * 0.2965; facet(f, e > 0 ? [[X, 0.42, zz + 0.05], [X, 0.42, zz - 0.05], [X, 0.395, zz]] : [[X, 0.42, zz - 0.05], [X, 0.42, zz + 0.05], [X, 0.395, zz]], roof); } }
    f.box(0.03, 0.02, L + 0.02, x, 0.512, z, roof); for (let k = 0; k < 4; k++) { const zz = z - 0.78 + k * 0.52; if (k === 3) carvedPost(f, x, QY, zz, 0.43, 0.015); else f.wall(0.013, 0.017, 0.43, 5, x, QY, zz, P1.carved); for (const e of [-1, 1]) f.tube([x, 0.38, zz], [x + e * 0.13, 0.46, zz], 0.008, P1.carved, false, 4); } for (let k = 0; k < 3; k++) { const zz = z - 0.52 + k * 0.52; f.wall(0.003, 0.003, 0.06, 3, x, 0.42, zz, BLACK); f.box(0.04, 0.045, 0.04, x, 0.375, zz, LIT, 'neon'); f.cone(0.034, 0.02, 4, x, 0.42, zz, BLACK); }
  }
  // sur les quais : ceux qui attendent le train, et qui voient bien qu'il est sur la place ; malles, coprah, poules
  for (const [x, z, ry, c, o] of [[-0.36, 0.22, 0.3, 0, { R: [0.03, 0.165, 0.045] }], [-0.3, -0.15, 0.25, 3, { hat: 'brim' }], [0.36, 0.3, -0.3, 2, { L: [-0.03, 0.165, 0.045] }], [0.31, -0.1, -0.2, 6, { long: true, skirt: 0x7a3a3a }], [-0.56, -0.62, -1.2, 5, {}], [0.58, -0.75, 1.3, 1, { hat: 'cap' }], [-1.3, 0.1, 1.2, 4, {}], [1.3, -0.3, -1.3, 7, { hat: 'brim' }]] as [number, number, number, number, Parameters<typeof folk>[6]][]) folk(K, q, x, z, ry, cloth(3, c), o);
  for (const [x, z, n] of [[-1.34, -0.7, 5], [1.34, 0.25, 4]]) for (let i = 0; i < n; i++) bag(q, x + (i % 2) * 0.075, i > 2 ? 0.05 : 0, z + (i % 3) * 0.045, i * 0.5, [0x8a5a34, 0x4a6a78, 0xa84a3a, 0xc8a050, 0x6a4a78][i]);
  for (const [x, z] of [[-1.33, -1.2], [1.33, -1.1]]) for (let i = 0; i < 3; i++) { q.ball(0.045, x + (i - 1) * 0.045, i === 1 ? 0.075 : 0.03, z + (i % 2) * 0.03, P3.copra, false, 1, 0.75, 0.8); }
  hen(q, -1.2, 0.42, 0.6); hen(f, 0.36, 1.42, 2.2, 0xf0ece2); pig(q, 1.28, 0, 0.5, 2.6, 0x4a3c36, 0.9);
  for (const [x, z] of [[-1.3, -0.42], [1.3, -0.72], [-1.3, 0.56], [1.3, 0.58]]) gasLamp(q, x, z, 0.28); for (const [x, z] of [[-0.42, 1.44], [-1.43, 1.43]]) gasLamp(g0, x, z, 0.3);
  cocotier(f, 1.36, 0.96, 0.78, 2031, { lean: 0.03, ry: 0.4, crown: 0.13 }); fern(f, -1.42, 0.97, 0.05, 2032); fern(f, 1.43, 1.45, 0.045, 2033);

  if (!K.far) return;
  const Q = new Lean(K.far()); lanesFar(Q, { bed: 0xa39a8e, top: P1.coral, buffer: P0.postD, pad: 0xd6c8a4, open: true });
  for (const s of [-1, 1]) { const g = Q.sub(s * 0.9, ZH); g.shell('b', 1.02, 0.31, 0.2, 0, 0, 0, P3.lime); for (let k = 0; k < 4; k++) g.plate(0.1, 0.14, 0.006, -0.375 + k * 0.25, 0.1, 0.102, LIT, true); tinRoof(g, 0, 0.31, 0, 0.78, 0.15, 0.13, roof, { far: true }); for (const e of [-1, 1]) Q.box(0.31, 0.012, 1.9, s * 0.45 + e * 0.145, 0.475, -0.42, e * s > 0 ? tin : dark(tin, 0.9), false, -e * 0.24); for (const zz of [-1.2, 0.36]) Q.wall(0.015, 0.018, 0.43, 4, s * 0.45, QY, zz, P1.carved); }
  holed(Q, ZH + 0.02, 0.08, P3.lime, true); disc(Q, 0, 0.665, ZH + 0.104, 0.08, 8, 0xf6f0e0, 'neon'); for (const s of [-1, 1]) facet(Q, [[s * 0.185, 0.29, ZH + 0.108], [s * 0.08, 0.29, ZH + 0.108], [s * 0.18, 0.03, ZH + 0.108]], 0xc84a3a, true);
  railsOn(Q, way, RY, P4.steel, true); railsOn(Q, other, RY, P4.steel, true); engine(up(Q.sub(0.63, 1.28), RY), cab, true); openCar(up(Q.sub(0.2, 1.24, -0.2), RY), tin, true);
  { const g = Q.sub(1.225, 1.21); g.shell('b', 0.32, 0.2, 0.34, 0, 0, 0, P1.mat); g.plate(0.07, 0.06, 0.006, 0.02, 0.09, 0.1725, LIT, true); palmRoof(g, 0, 0.2, 0, 0.12, 0.225, 0.2, { ry: PI / 2, far: true }); }
  for (const [x, z, c] of [[0.585, 1.42, 0xb8506a], [-1.17, 1.3, 0x4a7a5a], [-0.94, 1.165, cloth(3, 3)], [-0.67, 1.145, cloth(3, 1)], [-1.33, 1.06, 0xc88a3a], [-1.4, 1.2, 0x7a5a9a]]) dot(Q, x, 0.01, z, c);
  for (const [x, z, c] of [[-0.36, 0.22, 0], [0.36, 0.3, 2], [-0.56, -0.62, 5], [0.58, -0.75, 1]]) dot(Q, x, QY, z, cloth(3, c));
  cocotier(Q, 1.36, 0.96, 0.78, 2031, { lean: 0.03, ry: 0.4, crown: 0.11, far: true });
}

// ---------- Âge 4 : le gros câlin ----------

/** Quelqu'un de la famille : debout en (x, z) à la hauteur `y`, tourné vers `ry` et penché de `a`, les bras autour des voisins */
const hugger = (K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, a: number, c: number, o: Parameters<typeof folk>[6] = {}) => tilted(f, x, y, z, ry - PI / 2, -a, (h) => { folk(still(K), h, 0, 0, PI / 2, c, { L: [-0.085, 0.135, 0.018], R: [0.085, 0.135, 0.018], ...o }); });
/** Un arbre de bois lamellé : son fût, quatre branches, sa coque blanche ouverte vers le ciel comme une feuille */
function shellTree(f: Lean, x: number, z: number, h: number, w: number, l: number, ry = 0, far = false) {
  const g = f.sub(x, z, ry), n = far ? 2 : 4, m = 2, at = (i: number, j: number, d = 0): V3 => { const u = -1 + (2 * i) / n, v = -1 + (2 * j) / m, k = 1 - 0.3 * v * v; return [u * w * k, h + 0.1 * u * u + 0.05 * v * v + d, v * l * (1 - 0.12 * u * u)]; };
  const A: number[] = [], B: number[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], b = [at(i, j, -0.014), at(i, j + 1, -0.014), at(i + 1, j + 1, -0.014), at(i + 1, j, -0.014)]; A.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); B.push(...b[0], ...b[2], ...b[1], ...b[0], ...b[3], ...b[2]); }
  soup(g, A, 0, 0, 0, P4.concrete); soup(g, B, 0, 0, 0, P4.glulam);
  if (far) { g.tube([0, QY, 0], [0, h, 0], 0.022, P4.glulam, false, 4); return; }
  for (const s of [-1, 1]) for (let j = 0; j < m; j++) g.tube(at(s > 0 ? n : 0, j, -0.005), at(s > 0 ? n : 0, j + 1, -0.005), 0.01, P4.glulam, false, 4);
  g.wall(0.016, 0.026, h * 0.6 - QY, 6, 0, QY, 0, P4.glulam); for (const s of [-1, 1]) for (const e of [-1, 1]) g.tube([0, h * 0.58, 0], [s * w * 0.55, h + 0.02, e * l * 0.55], 0.012, P4.glulam, false, 3);
  g.box(0.03, 0.012, 0.03, 0, h * 0.52, 0, 0xffe6b0, 'neon');
}
const HUG = { x: 0.14, z: 1.13 };

function bigHug(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), q = up(f, QY), g0 = up(f, 0.012), ink = [0xd8563a, 0xe8a830, 0x4a78a0, 0x6e9a4a, 0x8a62b8, 0xe0809a, 0xf0ece2, 0xc87840, 0x3a8a7a], truck = [0xe0a030, 0xc8483a, 0x4a8a5a][v], cream = P4.concrete, col = (i: number) => ink[(i * 5 + v * 2) % ink.length];
  lanes(f, { bed: 0x9c8e78, sleeper: P4.concreteD, top: 0xd8d0c0, side: P4.concreteD, edge: 0xe8b83c, buffer: 0xc8483a, pad: 0xd2c6b0 });
  for (let i = 0; i < 9; i++) f.plate(0.008, 0.001, 0.84, -1.28 + i * 0.32, 0.0125, 1.07, 0xb8ac96); for (const z of [0.98, 1.24]) f.plate(2.94, 0.001, 0.008, 0, 0.0125, z, 0xb8ac96);

  // les quais sous leurs arbres de bois lamellé et leurs coques blanches ; rien au-dessus des voies
  for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) shellTree(f, s * 0.45, -1.12 + k * 0.62, 0.52 + (k % 2) * 0.05, 0.3, 0.3); for (let k = 0; k < 2; k++) shellTree(f, s * 1.31, -0.85 + k * 0.72, 0.42, 0.17, 0.3); }
  // la salle des pas perdus : deux corps de verre sous un toit de bois, l'arche ouverte au milieu et son horloge
  for (const s of [-1, 1]) {
    const g = f.sub(s * 0.98, 0.83); g.box(0.92, 0.03, 0.22, 0, 0, 0, P4.concreteD); g.shell('b', 0.86, 0.24, 0.16, 0, 0.03, 0, P4.glass, true); for (let k = 0; k < 9; k++) g.shell('bt', 0.014, 0.25, 0.024, -0.43 + k * 0.1075, 0.03, 0.09, P4.glulam); for (let k = 0; k < 5; k++) g.shell('bt', 0.014, 0.25, 0.024, -0.43 + k * 0.215, 0.03, -0.09, P4.glulam); g.box(0.98, 0.022, 0.27, 0, 0.29, 0, P4.glulam, false, s * 0.05); g.box(0.99, 0.014, 0.28, 0, 0.312, 0, cream, false, s * 0.05); for (let k = 0; k < 3; k++) g.shell('b', 0.2, 0.008, 0.16, -0.27 + k * 0.27, 0.332 + (k - 1) * s * 0.0135, 0, P4.solar, false, s * 0.05);
  }
  { const n = 10, P = Array.from({ length: n + 1 }, (_, i): V3 => { const a = PI * (i / n); return [Math.cos(a) * 0.5, 0.012 + Math.pow(Math.sin(a), 0.72) * 0.72, 0.8]; }); for (const z of [-0.07, 0.07]) for (let i = 0; i < n; i++) f.tube([P[i][0], P[i][1], 0.82 + z], [P[i + 1][0], P[i + 1][1], 0.82 + z], 0.016, P4.glulam, false, 4); for (let i = 1; i < n; i += 2) f.tube([P[i][0], P[i][1], 0.75], [P[i][0], P[i][1], 0.89], 0.008, P4.glulamD, false, 3);
    for (const s of [-1, 1]) f.tube([s * 0.1, 0.725, 0.89], [s * 0.05, 0.68, 0.895], 0.006, BLACK, false, 3); f.add(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14).rotateX(PI / 2), 0, 0.64, 0.89, P4.glulamD); disc(f, 0, 0.64, 0.907, 0.064, 14, 0xf6f0e0, 'neon'); f.box(0.006, 0.045, 0.003, 0, 0.64, 0.909, BLACK); f.box(0.034, 0.006, 0.003, -0.015, 0.637, 0.909, BLACK); }

  // LE CÂLIN : toute la famille, les cousins, les voisins des cousins ; trois étages de bras. En haut, sa main et son billet
  {
    const g = f.sub(HUG.x, HUG.z, 0, 1.12), y0 = 0.011, ring = (h: Lean, n: number, r: number, y: number, a: number, k0: number, ph: number) => { for (let i = 0; i < n; i++) { const t = ph + (i / n) * PI * 2, k = k0 + i, hat = k % 7 === 3 ? 'brim' as const : undefined, sk = k % 3 === 1; hugger(K, h, Math.cos(t) * r, y, Math.sin(t) * r, Math.atan2(-Math.cos(t), -Math.sin(t)) + (k % 4 === 2 ? 0.35 : 0), a * (0.85 + (k % 3) * 0.12), col(k), { hat, long: sk, skirt: sk ? dark(col(k + 3), 0.7) : undefined, bald: k % 11 === 5 }); } };
    ring(g, 12, 0.275, y0, 0.24, 0, 0.12); g.add(new THREE.SphereGeometry(0.19, 7, 3, 0, PI * 2, 0, PI / 2).scale(1, 1.4, 1), 0, y0, 0, 0x7a4038);
    // ceux du dessus, debout sur les épaules
    const H = g; ring(H, 9, 0.19, 0.125, 0.4, 20, 0.35); ring(H, 5, 0.105, 0.24, 0.66, 40, 0.0);
    // un petit tout en haut, à cheval sur les épaules ; un autre se faufile par-dessous
    kid(S, H, -0.05, -0.03, 0.8, 0xf0c040, { sit: true, y: 0.44, L: [-0.05, 0.16, 0.03], R: [0.03, 0.06, 0.05] });
    // sa manche, sa main, le billet qu'il agite : la seule pièce qui bouge (elle reste dessinée de loin)
    const pv = g.w(0.04, 0.33, 0.03), A = g.on(K.sway(pv, [0, 0, 1], 0.2, 2.1), pv);
    A.tube([0.04, 0.3, 0.03], [0.075, 0.6, 0.05], 0.019, 0x2e4a6e, false, 6); A.box(0.042, 0.014, 0.042, 0.075, 0.595, 0.05, 0xf6f0e4); A.box(0.032, 0.036, 0.028, 0.077, 0.61, 0.051, 0xa8704a); { const t = up(A.sub(0.08, 0.055, 0.35), 0.665); t.box(0.15, 0.075, 0.006, 0.01, -0.015, 0, 0xffd860, 'neon', 0.22); t.box(0.09, 0.008, 0.008, 0.012, 0.03, 0, 0xc8483a, false, 0.22); t.box(0.06, 0.008, 0.008, 0.006, 0.012, 0, 0x4a4038, false, 0.22); }
    // le contrôleur, pris dedans : sa casquette, sa tête aplatie, un bras qui tient la pince
    { const h = H.sub(-0.05, -0.02); h.box(0.036, 0.036, 0.034, 0.24, 0.25, 0.17, 0xb8805a); h.box(0.044, 0.018, 0.044, 0.24, 0.286, 0.17, 0x2e4a6e); h.box(0.03, 0.005, 0.02, 0.255, 0.286, 0.198, BLACK); h.tube([0.2, 0.22, 0.14], [0.37, 0.27, 0.27], 0.014, 0x2e4a6e, false, 5); h.box(0.022, 0.022, 0.022, 0.375, 0.262, 0.272, 0xb8805a); for (const s of [-1, 1]) h.tube([0.385, 0.273, 0.276], [0.425, 0.28 + s * 0.012, 0.3], 0.005, P4.steel, false, 3); }
  }
  // sa valise, toute seule, son étiquette « trois jours » : trois petits soleils
  { const g = g0.sub(0.5, 1.43, -0.25); g.box(0.13, 0.1, 0.05, 0, 0, 0, 0x8a5a34); g.box(0.04, 0.012, 0.01, 0, 0.1, 0, dark(0x8a5a34, 0.6)); for (const e of [-0.045, 0.045]) g.box(0.01, 0.102, 0.052, e, 0, 0, dark(0x8a5a34, 0.7)); g.box(0.066, 0.036, 0.004, 0, 0.04, 0.027, 0xf6f0e4); for (const e of [-0.02, 0, 0.02]) g.add(new THREE.CircleGeometry(0.008, 6), e, 0.058, 0.0295, 0xe8a030); }
  // il en arrive encore, à toutes jambes, les bras grands ouverts
  for (const [x, z, c, o] of [[-0.5, 1.33, 1, {}], [-0.62, 1.02, 4, { long: true }], [0.62, 1.08, 3, { hat: 'brim' }], [0.75, 1.3, 0, {}], [-0.78, 1.2, 5, { long: true }]] as [number, number, number, Parameters<typeof folk>[6]][]) folk(K, g0, x, z, Math.atan2(HUG.x - x, HUG.z - z), ink[c], { step: 0.045, L: [-0.105, 0.16, 0.035], R: [0.105, 0.16, 0.035], ...o });
  { const a = Math.atan2(HUG.x - 0.92, HUG.z - 1.16), g = elder(K, g0, 0.92, 1.16, a, 0x8a62b8, { bun: true, skirt: 0x4a3a5a, L: [-0.03, 0.12, 0.07], R: [0.03, 0.12, 0.07] }); g.cyl(0.045, 0.045, 0.006, 9, 0, 0.12, 0.09, 0xf6f0e4); g.wall(0.036, 0.036, 0.03, 9, 0, 0.126, 0.09, 0xf0b8c0); g.add(new THREE.CircleGeometry(0.036, 9).rotateX(-PI / 2), 0, 0.156, 0.09, 0xfff0f0); for (const e of [-0.016, 0, 0.016]) g.box(0.005, 0.02, 0.005, e, 0.156, 0.09, 0xffc860, 'neon'); }
  { const g = g0.sub(-0.4, 1.17, 1.2); g.shell('b', 0.03, 0.03, 0.075, 0, 0.04, 0, 0xc88a4a); g.box(0.03, 0.032, 0.036, 0, 0.066, 0.045, 0xc88a4a); for (const s of [-1, 1]) { g.tube([s * 0.01, 0.042, 0.03], [s * 0.012, 0.03, 0.065], 0.005, 0xc88a4a, false, 3); g.tube([s * 0.01, 0.042, -0.03], [s * 0.012, 0.0, -0.055], 0.005, 0xc88a4a, false, 3); } g.tube([0, 0.065, -0.036], [0, 0.1, -0.06], 0.005, 0xc88a4a, false, 3); }

  // le grand truck de bois des cousins : il en descend de partout
  { const g = g0.sub(-1.13, 1.27, 0.06); g.box(0.6, 0.03, 0.2, 0, 0.04, 0, dark(truck, 0.6)); g.box(0.13, 0.085, 0.18, 0.22, 0.07, 0, truck); g.box(0.09, 0.07, 0.17, 0.175, 0.15, 0, truck); g.plate(0.14, 0.05, 0.005, 0.2215, 0.158, 0, P4.glass, true, 0, PI / 2); for (const s of [-1, 1]) { g.box(0.42, 0.06, 0.012, -0.09, 0.07, s * 0.094, truck); g.box(0.42, 0.012, 0.014, -0.09, 0.125, s * 0.096, 0xf6f0e4); for (let k = 0; k < 4; k++) g.shell('bt', 0.012, 0.12, 0.012, -0.29 + k * 0.133, 0.13, s * 0.09, P4.glulam); for (const x of [-0.18, 0.2]) { g.add(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10).rotateX(PI / 2), x, 0.042, s * 0.09, BLACK); g.add(new THREE.CircleGeometry(0.02, 7).rotateY(s > 0 ? 0 : PI), x, 0.042, s * 0.106, 0xd8d0c0); } g.ball(0.014, 0.288, 0.11, s * 0.06, 0xffe6b0, 'neon'); }
    g.box(0.5, 0.014, 0.23, -0.1, 0.245, 0, truck); g.box(0.44, 0.01, 0.17, -0.1, 0.259, 0, cream); for (let k = 0; k < 6; k++) { const x = -0.32 + k * 0.088; facet(g, [[x, 0.245, 0.117], [x + 0.07, 0.245, 0.117], [x + 0.035, 0.215, 0.117]], k % 2 ? 0xf6f0e4 : 0xc8483a, true); }
    folk(S, g, -0.24, 0.0, 0.2, ink[2], { sit: true, y: 0.09, R: [0.05, 0.17, 0.04] }); folk(S, g, -0.12, -0.02, 0.4, ink[7], { sit: true, y: 0.09 }); for (const [x, y, c, o] of [[-0.02, 0.05, 8, { step: 0.05 }], [-0.16, 0.03, 0, { step: -0.05, hat: 'brim' }]] as [number, number, number, Parameters<typeof folk>[6]][]) folk(S, up(g, y), x, 0.15, 0.7, ink[c], { L: [-0.09, 0.18, 0.02], R: [0.09, 0.18, 0.02], ...o }); bag(g, -0.24, 0.27, 0, 0.3, 0xa84a3a); bag(g, -0.12, 0.27, 0.02, -0.5, 0x4a6a78, 1.2); g.box(0.09, 0.05, 0.08, 0.0, 0.27, 0, P1.mat); }
  // celui que personne n'est venu embrasser serre le cocotier ; la photo de famille, qui ne tient pas dans le cadre
  { const g = g0.sub(1.3, 1.36); g.wall(0.085, 0.07, 0.06, 8, 0, 0, 0, P4.concreteD); g.add(new THREE.CircleGeometry(0.08, 8).rotateX(-PI / 2), 0, 0.054, 0, P2.earth); cocotier(g0, 1.3, 1.36, 0.66, 2041, { lean: 0.02, ry: 1.2, y: 0.05, crown: 0.15 }); folk(S, g, -0.075, 0.075, 2.35, ink[2], { L: [-0.02, 0.14, 0.09], R: [0.02, 0.15, 0.09] }); bag(g, -0.17, 0, 0.06, 0.3, 0x5a6a4a); }
  { const g = g0.sub(0.98, 1.4, Math.atan2(HUG.x - 0.98, HUG.z - 1.4)); folk(S, g, 0, 0, 0, ink[6], { hat: 'brim', L: [-0.022, 0.16, 0.045], R: [0.022, 0.16, 0.045] }); g.box(0.045, 0.032, 0.028, 0, 0.148, 0.055, BLACK); g.add(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 7).rotateX(PI / 2), 0, 0.163, 0.077, P4.steel); }

  // sur les quais : le train l'attend, le chef regarde sa montre, les voyageurs regardent le câlin ; bancs, bagages
  folk(K, q, -0.3, 0.52, 0.35, 0x2e4a6e, { hat: 'cap', L: [-0.02, 0.12, 0.045], R: [0.05, 0.08, 0.02] }); for (const [x, z, ry, c, o] of [[0.33, 0.5, -0.2, 3, { L: [0.02, 0.115, 0.03], R: [-0.02, 0.11, 0.03] }], [-0.55, 0.2, 0.3, 7, {}], [0.5, 0.12, -0.3, 5, { long: true, skirt: 0x4a5a7a }], [-0.36, -0.42, 1.4, 0, {}], [-1.3, 0.35, 0.8, 2, {}], [1.3, 0.38, -0.9, 8, { long: true }]] as [number, number, number, number, Parameters<typeof folk>[6]][]) folk(K, q, x, z, ry, ink[c], o);
  for (const [x, z] of [[-0.45, -0.18], [0.45, -0.18], [0.45, -1.3]]) { const g = q.sub(x, z); g.box(0.09, 0.012, 0.26, 0, 0.045, 0, P4.glulam); for (const s of [-1, 1]) g.shell('b', 0.07, 0.045, 0.02, 0, 0, s * 0.09, P4.concreteD); } for (const [x, z, ry, c] of [[-0.45, -0.24, 1.2, 4], [0.45, -0.12, -1.2, 6], [0.45, -1.36, 1.3, 2]]) folk(S, q, x, z, ry, ink[c], { sit: true, y: 0.057 });
  for (const [x, z, n] of [[-1.34, -0.32, 4], [1.35, 0.1, 3]]) for (let i = 0; i < n; i++) bag(q, x + (i % 2) * 0.08, i > 2 ? 0.05 : 0, z + (i % 3) * 0.05, i * 0.5, [0x8a5a34, 0x4a6a78, 0xa84a3a, 0xc8a050][i]);
  for (const [x, z] of [[-1.33, -1.36], [1.33, -1.42], [-1.33, 0.56], [1.33, 0.58]]) lamp4(q, x, z, 0, 0.32); for (const [x, z] of [[-0.62, 1.46], [0.72, 1.46]]) lamp4(g0, x, z, PI, 0.34); for (const [x, z] of [[-1.42, 0.98], [1.42, 1.02]]) fern(f, x, z, 0.05, 2045 + x);

  if (!K.far) return;
  const Q = new Lean(K.far()); lanesFar(Q, { bed: 0x9c8e78, top: 0xd8d0c0, buffer: 0xc8483a, pad: 0xd2c6b0 });
  for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) shellTree(Q, s * 0.45, -1.12 + k * 0.62, 0.52 + (k % 2) * 0.05, 0.3, 0.3, 0, true); for (let k = 0; k < 2; k++) shellTree(Q, s * 1.31, -0.85 + k * 0.72, 0.42, 0.17, 0.3, 0, true); const g = Q.sub(s * 0.98, 0.83); g.shell('b', 0.88, 0.28, 0.18, 0, 0, 0, P4.glass, true); g.box(0.98, 0.035, 0.28, 0, 0.29, 0, cream, false, s * 0.05); g.shell('b', 0.72, 0.01, 0.16, 0, 0.33, 0, P4.solar, false, s * 0.05); }
  { const P = Array.from({ length: 7 }, (_, i): V3 => { const a = PI * (i / 6); return [Math.cos(a) * 0.5, 0.012 + Math.pow(Math.sin(a), 0.72) * 0.72, 0.82]; }); for (let i = 0; i < 6; i++) Q.tube(P[i], P[i + 1], 0.034, P4.glulam, false, 4); disc(Q, 0, 0.64, 0.907, 0.07, 8, 0xf6f0e0, 'neon'); }
  { const g = Q.sub(HUG.x, HUG.z, 0, 1.12); for (let i = 0; i < 9; i++) { const t = (i / 9) * PI * 2; dot(g, Math.cos(t) * 0.27, 0.01, Math.sin(t) * 0.27, col(i)); } for (let i = 0; i < 6; i++) { const t = 0.4 + (i / 6) * PI * 2; dot(g, Math.cos(t) * 0.15, 0.13, Math.sin(t) * 0.15, col(i + 20)); } dot(g, -0.03, 0.25, 0.02, col(41)); dot(g, 0.05, 0.22, -0.05, col(43)); }
  { const g = Q.sub(-1.13, 1.27, 0.06); g.shell('b', 0.6, 0.1, 0.2, 0, 0.03, 0, truck); g.shell('b', 0.1, 0.12, 0.17, 0.18, 0.13, 0, truck); g.shell('b', 0.5, 0.025, 0.22, -0.1, 0.245, 0, truck); g.shell('b', 0.4, 0.09, 0.14, -0.1, 0.13, 0, 0x5a4a44); }
  for (const [x, z, c] of [[-0.5, 1.33, 1], [-0.62, 1.02, 4], [0.62, 1.08, 3], [0.75, 1.3, 0], [0.92, 1.16, 4]]) dot(Q, x, 0.01, z, ink[c]); for (const [x, z, c] of [[-0.3, 0.52, 2], [0.5, 0.12, 5], [-0.36, -0.42, 0]]) dot(Q, x, QY, z, ink[c]);
  cocotier(Q, 1.3, 1.36, 0.66, 2041, { lean: 0.02, ry: 1.2, crown: 0.12, far: true });
}

export const MODELS: MahinaMaquettes = { terminal: { size: 3, ages: { 3: littleFurther, 4: bigHug, 5: crossroads } } };
