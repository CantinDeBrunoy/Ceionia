import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { P0, P5, cloth, dark } from '../kit';
import { basket, canoeHull, cocotier, coconutCrab, facet, fern, pig, pod, soil, soup, stone, up } from '../pieces';
import { BLACK, NIGHT, colors, half, kid, lamp5, nut } from './frontForge';

/**
 * La police des Mahina (2 × 2) façon maquette (lot 12f, 24 déc. 2026), âge 5 : le bernard-l'ermite.
 * Le poste est un bernard-l'ermite géant : la coquille en spirale abrite les bureaux, la carapace bleu nuit fait l'accueil, les
 * yeux sont les gyrophares. D'une pince il tient un voleur de noix par le fond de culotte (`sway`), de l'autre il regarde à la
 * loupe la séance d'identification : des crabes de cocotier devant la toise. Un vrai petit bernard-l'ermite vient comparer
 */
const PI = Math.PI, CREAM = 0xf2e8d6, BLUE = 0x35689c, BLUEL = 0x6496c4;

/** La spire : `s` de 0 (la pointe) à 1 (l'ouverture), `a` : le tour du tube, 0 vers l'extérieur ; `o` : écart à la paroi */
const TURNS = 2.75, RHO = 0.29, TUBE = 0.32, TALL = 0.98;
function whorl(s: number, a: number, o = 0): V3 {
  const th = (s - 1) * TURNS * PI * 2, e = Math.exp(th * 0.098), r = TUBE * e + o, q = RHO * e + r * Math.cos(a), y0 = TALL * (1 - e) + r * Math.sin(a), x0 = q * Math.cos(th), z0 = q * Math.sin(th);
  // la coquille penche : la pointe vers l'arrière gauche
  const cz = Math.cos(0.42), sz = Math.sin(0.42), x = x0 * cz - y0 * sz, y = x0 * sz + y0 * cz, cx = Math.cos(-0.24), sx = Math.sin(-0.24);
  return [x, Math.max(0, y * cx - z0 * sx + 0.2), y * sx + z0 * cx];
}

/** Pince : la paume, deux doigts en croissant qui se referment sur ce qu'ils tiennent, à `k` × 0,31 au-dessus de `at`. Face à +z tourné de `ry` */
function claw(f: Lean, at: V3, ry: number, k: number, c: number, far = false) {
  const g = up(f, at[1]).sub(at[0], at[2], ry, k); g.add(far ? new THREE.OctahedronGeometry(0.1) : new THREE.IcosahedronGeometry(0.09, 0).scale(1.05, 1, 0.72), 0, 0, 0, c);
  for (const [s, w, h, n] of [[-1, 0.05, 0.13, far ? 2 : 5], [1, 0.036, 0.1, far ? 2 : 4]] as [number, number, number, number][]) {
    const ring = (i: number): V3[] => { const t = i / n, x = s * (0.045 + h * Math.sin(PI * (0.12 + 0.86 * t))), y = 0.03 + t * 0.29, r = w * Math.pow(1.02 - t, 0.6), z = 0.036 * (1.05 - t * 0.7); return [[x - r, y, z], [x + r, y, z], [x + r, y, -z], [x - r, y, -z]]; }, A: number[] = [], B: number[] = [];
    for (let i = 0; i < n; i++) { const a = ring(i), b = ring(i + 1); for (let q = 0; q < 4; q++) { const e = (q + 1) % 4; (q % 2 ? B : A).push(...a[q], ...a[e], ...b[q], ...a[e], ...b[e], ...b[q]); } }
    soup(g, A, 0, 0, 0, c); soup(g, B, 0, 0, 0, dark(c, 0.8)); if (!far) for (let i = 1; i < 4; i++) { const a = ring(i * (n / 4.4)), m = s > 0 ? a[0] : a[1]; g.add(new THREE.ConeGeometry(0.014, 0.034, 4).rotateZ(s * PI / 2), m[0] - s * 0.012, m[1], 0, CREAM); }
  }
}
/** Patte articulée : hanche, genou, bout */
const leg = (f: Lean, a: V3, b: V3, d: V3, r: number, c: number, seg = 5) => { f.tube(a, b, r, c, false, seg); f.tube(b, [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2 + 0.01, (b[2] + d[2]) / 2], r * 0.82, dark(c, 1.2), false, seg); f.tube([(b[0] + d[0]) / 2, (b[1] + d[1]) / 2 + 0.01, (b[2] + d[2]) / 2], d, r * 0.55, CREAM, false, seg); f.add(new THREE.OctahedronGeometry(r * 1.25), b[0], b[1], b[2], c); };

/** Bras de la pince : épaule, coude, poignet */
const leg2 = (f: Lean, a: V3, b: V3, d: V3, r: number, c: number, c2: number, seg = 6) => { f.tube(a, b, r, c, false, seg); f.tube(b, d, r, c2, false, seg); f.add(new THREE.OctahedronGeometry(r * 1.3), b[0], b[1], b[2], c); };

function hermit(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), band = [NIGHT, 0x5a3a6a, 0x2f5a52][v], sand = [0xdcd0b8, 0xd4c6a8, 0xe2d8c4][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v];
  soil(f, [[-0.1, -0.2, 0.62], [-0.55, 0.55, 0.38], [0.45, 0.45, 0.42]], sand, 1701);
  // la coquille : la spire crème et ses bandes, le ruban de lumière le long du tour, les hublots, la lèvre
  const g = f.sub(-0.3, -0.42, 0.12), N = 33, n = 8;
  { const L: number[][] = [[], [], [], []]; for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const q = (u: number, w: number) => whorl(Math.pow(u / N, 0.82), (w / n) * PI * 2 + 0.2), a = q(i, j), b = q(i, j + 1), c = q(i + 1, j), d = q(i + 1, j + 1), t = j === 7 ? 1 : j === 1 ? 1 + ((i >> 1) % 2) : j > 2 && j < 6 ? 3 : 0; L[t].push(...a, ...b, ...c, ...b, ...d, ...c); }
    soup(g, L[0], 0, 0, 0, CREAM); soup(g, L[1], 0, 0, 0, band); soup(g, L[2], 0, 0, 0, dark(CREAM, 0.9)); soup(g, L[3], 0, 0, 0, dark(CREAM, 0.72));
    const R: number[] = []; for (let i = 6; i < 34; i++) { const s = (u: number) => 1 - (34 - u) * 0.0275, a = whorl(s(i), 0.12, 0.006), b = whorl(s(i), 0.2, 0.006), c = whorl(s(i + 1), 0.12, 0.006), d = whorl(s(i + 1), 0.2, 0.006); R.push(...a, ...b, ...c, ...b, ...d, ...c); } soup(g, R, 0, 0, 0, P5.neon, 'neon');
    for (let i = 0; i < 13; i++) { const s = 0.97 - i * 0.033 - (i > 5 ? 0.02 : 0), h = 0.011 * (1.2 - i * 0.03), W = (k: number, o: number, u: number, w: number) => whorl(s + u * h * k, 0.62 + w * 0.17 * k, o); for (const [k, o, c, l] of [[1.45, 0.005, BLUEL, false], [1, 0.009, i % 4 === 2 ? P5.pearlGlass : 0xffdca0, true]] as [number, number, number, boolean][]) facet(g, [W(k, o, -1, -0.5), W(k, o, -1, 0.5), W(k, o, -0.5, 1), W(k, o, 0.5, 1), W(k, o, 1, 0.5), W(k, o, 1, -0.5), W(k, o, 0.5, -1), W(k, o, -0.5, -1)], c, false, l); }
    { const m = whorl(0.985, 0, -TUBE), F: number[] = []; for (let j = 0; j < 10; j++) F.push(...m, ...whorl(0.985, (j / 10) * PI * 2, -0.004), ...whorl(0.985, ((j + 1) / 10) * PI * 2, -0.004)); soup(g, F, 0, 0, 0, 0x5a463e); }
    for (let j = 0; j < 12; j++) g.tube(whorl(1.002, (j / 12) * PI * 2, 0.012), whorl(1.002, ((j + 1) / 12) * PI * 2, 0.012), 0.022, 0xfaf4e8, false, 5); }
  // le crabe : sa carapace bleue sort de la lèvre, l'accueil dedans, sa porte, ses marches
  const bx = 0.02, bz = -0.2;
  { const h = f.sub(bx, bz, 0.06), pos: number[] = [], top: number[] = [], m = 10, prof: [number, number, number, number][] = [[-0.3, 0.25, 0.22, 0.33], [-0.1, 0.27, 0.25, 0.31], [0.1, 0.235, 0.24, 0.29], [0.24, 0.17, 0.19, 0.27], [0.29, 0.1, 0.12, 0.26]], at = (i: number, j: number): V3 => { const [z, rx, ry, y] = prof[i], a = (j / m) * PI * 2; return [Math.cos(a) * rx, Math.max(0, y + Math.sin(a) * ry), z]; };
    for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < m; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1); (j < 5 ? top : pos).push(...a, ...c, ...b, ...b, ...c, ...d); }
    soup(h, top, 0, 0, 0, BLUE); soup(h, pos, 0, 0, 0, BLUEL); { const c: V3 = [0, 0.26, 0.29], F: number[] = []; for (let j = 0; j < m; j++) F.push(...c, ...at(4, j), ...at(4, j + 1)); soup(h, F, 0, 0, 0, dark(BLUE, 0.9)); }
    for (const [z, a0] of [[0.02, 0.95], [0.14, 0.9]]) for (let k = 0; k < 5; k++) { const q = (u: number): V3 => { const a = PI / 2 + (u / 5 - 0.5) * 2 * a0, r = z < 0.1 ? 0.256 : 0.232; return [Math.cos(a) * r, (z < 0.1 ? 0.3 : 0.285) + Math.sin(a) * r, z]; }; h.tube(q(k), q(k + 1), 0.007, CREAM, false, 3); }
    // la porte vitrée dans son arche de nacre, l'étoile de la police, les marches
    h.box(0.17, 0.2, 0.1, 0, 0.03, 0.27, dark(BLUE, 0.85)); h.plate(0.125, 0.16, 0.006, 0, 0.035, 0.322, P5.pearlGlass, true); h.plate(0.006, 0.16, 0.004, 0, 0.035, 0.327, NIGHT); for (const s of [-1, 1]) h.box(0.016, 0.18, 0.02, s * 0.072, 0.03, 0.325, P5.shell); h.box(0.19, 0.022, 0.04, 0, 0.205, 0.325, P5.shell); h.box(0.17, 0.005, 0.006, 0, 0.2, 0.348, P5.neon, 'neon'); for (let k = 0; k < 3; k++) h.box(0.2 + k * 0.05, 0.012, 0.05, 0, 0.026 - k * 0.013, 0.345 + k * 0.04, k % 2 ? P5.shellD : P5.shell);
    { const q: V3[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, r = i % 2 ? 0.014 : 0.034; q.push([Math.cos(a) * r, 0.262 + Math.sin(a) * r, 0.329]); } for (let i = 0; i < 10; i++) facet(h, [[0, 0.262, 0.331], q[i], q[(i + 1) % 10]], 0xf0c848, false, 'neon'); }
    // les yeux sur leurs tiges : le blanc, la pupille, le gyrophare ; les antennes ; les petites mandibules
    for (const s of [-1, 1]) { const e: V3 = [s * 0.11, 0.7, 0.25]; h.tube([s * 0.075, 0.44, 0.16], e, 0.017, BLUEL, false, 6); h.add(new THREE.IcosahedronGeometry(0.058, 1), ...e, 0xfaf6ee); h.add(new THREE.CircleGeometry(0.03, 8), e[0] - s * 0.004, e[1] - 0.006, e[2] + 0.0585, 0x1c1c26); h.box(0.01, 0.01, 0.003, e[0] + 0.01, e[1], e[2] + 0.06, 0xffffff); h.cyl(0.036, 0.04, 0.012, 8, e[0], e[1] + 0.046, e[2], NIGHT); h.add(new THREE.SphereGeometry(0.031, 7, 3, 0, PI * 2, 0, PI / 2), e[0], e[1] + 0.058, e[2], s < 0 ? 0xff4a3a : 0x5a8aff, 'neon');
      const a = [[s * 0.05, 0.42, 0.24], [s * 0.15, 0.6, 0.42], [s * 0.32, 0.66, 0.54], [s * 0.44, 0.6, 0.6]] as V3[]; for (let i = 0; i < 3; i++) h.tube(a[i], a[i + 1], 0.0065 - i * 0.0014, 0xc86a4a, false, 4); } }
  // ses pattes, trois de chaque côté
  for (const [s, y, z, kx, ky, kz, fx, fz] of [[1, 0.28, -0.02, 0.43, 0.42, 0.06, 0.52, 0.16], [1, 0.27, -0.16, 0.5, 0.45, -0.12, 0.64, -0.06], [-1, 0.28, 0.0, -0.36, 0.42, 0.06, -0.42, 0.18], [-1, 0.26, -0.1, -0.5, 0.4, -0.02, -0.66, 0.08]]) leg(f, [bx + s * 0.2, y, z], [bx + kx, ky, kz], [bx + fx, 0, fz], 0.036, BLUE, 6);
  // la grosse pince levée, le voleur au bout, par le fond de culotte : ses noix lui échappent
  const C0: V3 = [0.68, 0.62, 0.0]; leg2(f, [bx + 0.2, 0.33, -0.02], [bx + 0.46, 0.4, 0.06], C0, 0.05, BLUE, BLUEL); claw(f, [C0[0], C0[1] + 0.06, C0[2]], 0.7, 1.2, BLUE);
  { const tip = f.w(0.69, 1.06, 0.0), S = f.on(K.sway(tip, [0.6, 0, 0.8], 0.16, 0.75), tip), t = up(S.sub(0.69, 0.0, 0.5), 0.105); // plié en deux, la tête et les bras en bas d'un côté, les jambes de l'autre
    t.box(0.07, 0.05, 0.055, 0, 0.865, 0, 0x3c3c48); t.tube([0, 0.955, 0], [0, 0.905, 0], 0.012, 0x3c3c48, false, 4); for (let i = 0; i < 4; i++) t.box(0.02, 0.058, 0.06, 0.044 + i * 0.019, 0.852 - i * 0.012, 0, i % 2 ? 0xf4f0e6 : 0x2a2a34, false, -0.55); t.box(0.036, 0.036, 0.034, 0.128, 0.805, 0, 0xa8744e); t.box(0.04, 0.012, 0.038, 0.137, 0.803, 0, 0x2a221e, false, -0.6); t.box(0.012, 0.01, 0.036, 0.139, 0.822, 0, 0x2a221e);
    for (const s of [-1, 1]) { t.tube([0.1, 0.85, s * 0.03], [0.13, 0.745, s * 0.05], 0.011, 0xa8744e, false, 4); t.tube([-0.03, 0.88, s * 0.016], [-0.095, 0.835, s * 0.022], 0.0135, 0x3c3c48, false, 4); t.tube([-0.095, 0.835, s * 0.022], [-0.1 - s * 0.012, 0.765, s * 0.028], 0.012, 0xa8744e, false, 4); } }
  for (const [x, y, z] of [[0.79, 0.72, 0.04], [0.76, 0.46, 0.08], [0.8, 0.25, 0.12]]) nut(f, x, y, z, 1.15); for (const [x, z] of [[0.66, 0.2], [0.72, 0.29], [0.9, 0.2]]) nut(f, x, 0, z, 1.1);
  // sous le voleur, l'agent qui tend son panier et compte
  { const h = folk(K, f, 0.8, 0.32, PI - 0.1, NIGHT, { hat: 'cap', hatColor: NIGHT, L: [-0.04, 0.12, 0.06], R: [0.04, 0.12, 0.06] }); basket(h, 0, 0.1, 0.085, 0.045, 0x6a4a2a); h.box(0.014, 0.014, 0.004, 0.018, 0.115, 0.02, 0xf0c848); }

  // l'autre pince, et sa loupe sur la file des suspects
  { const E: V3 = [bx - 0.42, 0.4, 0.3]; leg2(f, [bx - 0.18, 0.3, 0.06], [bx - 0.34, 0.42, 0.14], E, 0.037, BLUE, BLUEL); claw(f, [E[0] - 0.01, E[1] + 0.02, E[2] + 0.02], 0.3, 0.72, BLUE);
    const M: V3 = [E[0] - 0.13, 0.66, 0.42], h = up(f.sub(M[0], M[2], 0.35), M[1]); f.tube([E[0] - 0.01, 0.55, E[2] + 0.03], [M[0] + 0.05, M[1] - 0.09, M[2] - 0.02], 0.013, P5.glulamD, false, 5); h.add(new THREE.TorusGeometry(0.1, 0.011, 5, 14).rotateX(-0.5), 0, 0, 0, 0xe0b848); h.add(new THREE.CircleGeometry(0.095, 12).rotateX(-0.5), 0, 0, 0, 0xd4e4ee, 'neon'); h.add(new THREE.CircleGeometry(0.095, 12).rotateX(PI - 0.5), 0, -0.001, 0, 0xc0d4e2); { const q: V3[] = [[-0.05, 0.03, 0.022], [-0.02, 0.065, 0.045], [-0.008, 0.058, 0.041], [-0.036, 0.024, 0.019]]; facet(h, q, 0xffffff, true, 'neon'); } }

  // la séance d'identification : la toise, quatre suspects à dix pattes (et une moustache), la vieille dame qui n'hésite pas
  { const h = f.sub(-0.66, 0.5, 0.14); h.box(0.56, 0.26, 0.02, 0, 0, -0.1, P5.shell); for (let i = 0; i < 6; i++) h.plate(0.54, i % 2 ? 0.003 : 0.0065, 0.002, 0, 0.05 + i * 0.036, -0.089, i % 2 ? 0x8a94a0 : NIGHT); h.box(0.58, 0.014, 0.03, 0, 0.26, -0.1, NIGHT); for (const x of [-0.2, 0, 0.2]) h.box(0.05, 0.012, 0.02, x, 0.274, -0.085, 0xfff0d0, 'neon'); h.box(0.56, 0.03, 0.16, 0, 0, 0, P5.shellD);
    for (let i = 0; i < 4; i++) { const x = -0.2 + i * 0.133, q = up(h, 0.03).sub(x, 0.0, 0, 1.25); coconutCrab(q, 0, 0, [0.1, -0.15, 0, 0.2][i], [0xa8503a, 0x7a4a8a, 0xa8503a, 0x4a6a8a][i]); q.box(0.034, 0.022, 0.003, 0, 0.0, 0.05, 0xfaf8f0); for (let k = 0; k <= i; k++) q.plate(0.0035, 0.014, 0.001, (k - i / 2) * 0.007, 0.004, 0.0525, BLACK); if (i === 1) { q.cyl(0.024, 0.024, 0.004, 8, 0, 0.042, 0, 0x2a2834); q.cup(0.014, 0.015, 0.018, 7, 0, 0.044, 0, 0x2a2834); } if (i === 2) for (const s of [-1, 1]) q.tube([0, 0.026, 0.03], [s * 0.02, 0.031, 0.027], 0.004, 0x2a221e, false, 3); } half(h, 0.095, 0.03, 0.065, 1.1); }
  { const h = folk(K, f, -0.58, 0.82, PI + 0.1, 0xd8786c, { skirt: 0x5a3a6a, hair: 0xe8e4dc, L: [-0.046, 0.09, 0.05], R: [0.02, 0.16, 0.1], work: { s: 1, amp: 0.14, freq: 2.6 } }); h.ball(0.016, 0, 0.196, -0.018, 0xe8e4dc); h.tube([-0.046, 0, 0.056], [-0.046, 0.1, 0.05], 0.005, P0.postD, false, 4); }
  { const h = folk(K, f, -0.42, 0.8, PI + 0.5, NIGHT, { hat: 'cap', hatColor: NIGHT, L: [-0.028, 0.115, 0.055], R: [0.024, 0.13, 0.055], work: { s: 1, amp: 0.12, freq: 4 } }); h.box(0.06, 0.075, 0.006, -0.012, 0.09, 0.06, P5.neon2, 'neon'); h.box(0.014, 0.014, 0.004, 0.018, 0.115, 0.02, 0xf0c848); }
  folk(K, f, -0.79, 0.8, PI - 0.35, NIGHT, { hat: 'cap', hatColor: NIGHT, L: [-0.028, 0.15, 0.028], R: [0.05, 0.08, 0.02] });

  // à droite, le vrai bernard-l'ermite sur sa pierre, et l'enfant qui compare les deux
  { stone(f, 0.3, 0, 0.6, 0.06, P0.basaltL, 41, 0.7); const h = up(f.sub(0.3, 0.6, PI - 0.3), 0.075); for (let i = 0; i < 4; i++) h.add(new THREE.OctahedronGeometry(0.03 - i * 0.006).scale(1, 0.85, 1), -0.004 - i * 0.012, 0.022 + i * 0.013, -0.006 - i * 0.01, i % 2 ? band : CREAM); h.ball(0.016, 0.004, 0.014, 0.026, 0xc8603a); for (const s of [-1, 1]) { h.tube([s * 0.01, 0.014, 0.026], [s * 0.034, 0.0, 0.034], 0.004, 0xc8603a, false, 3); h.tube([s * 0.006, 0.02, 0.036], [s * 0.01, 0.042, 0.044], 0.0028, 0xc8603a, false, 3); h.box(0.007, 0.007, 0.007, s * 0.01, 0.04, 0.044, 0x1c1c26); h.ball(0.009, s * 0.022, 0.012, 0.05, 0xc8603a); }
    const q = kid(K, f, 0.26, 0.77, PI + 0.1, cloth(5, 1 + v), { L: [-0.03, 0.12, 0.05], R: [0.055, 0.2, 0.06] }); q.box(0.05, 0.065, 0.005, -0.03, 0.1, 0.06, 0xf4f0e6); }
  // la cellule : des barreaux de lumière, le cochon qui a mangé la pièce à conviction
  { const h = f.sub(0.68, 0.7, 0.2); h.box(0.26, 0.025, 0.22, 0, 0, 0, P5.shellD); h.box(0.28, 0.022, 0.24, 0, 0.24, 0, P5.shell); for (const [x, z] of [[-0.12, 0.1], [0.12, 0.1], [-0.12, -0.1], [0.12, -0.1]]) h.box(0.018, 0.22, 0.018, x, 0.022, z, P5.shell); for (let i = 1; i < 6; i++) h.tube([-0.12 + i * 0.04, 0.025, 0.1], [-0.12 + i * 0.04, 0.24, 0.1], 0.0045, P5.neon, 'neon', 4); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) h.tube([s * 0.12, 0.025, -0.1 + i * 0.05], [s * 0.12, 0.24, -0.1 + i * 0.05], 0.0045, P5.neon, 'neon', 4); pig(h, 0.0, 0.025, 0.0, -0.3, 0x6a4a42, 1.1); half(h, 0.075, 0.025, 0.055, 1.1); half(h, -0.07, 0.025, 0.05, 1); }
  // la pirogue de patrouille sur son coussin de lumière, le mât et ses couleurs
  { const h = f.sub(0.66, -0.5, 0.75); h.cyl(0.3, 0.32, 0.014, 14, 0, 0, 0, P5.shell); h.add(new THREE.RingGeometry(0.24, 0.255, 16).rotateX(-PI / 2), 0, 0.0155, 0, P5.neon, 'neon'); canoeHull(h, 0, 0.075, 0, 0.5, 0.062, 0.075, 0xf4f0ee, { inside: P5.shellD }); h.plate(0.24, 0.02, 0.003, 0, 0.125, 0.0555, NIGHT); h.box(0.34, 0.006, 0.05, 0, 0.066, 0, P5.neon, 'neon'); h.box(0.12, 0.07, 0.095, 0.03, 0.135, 0, P5.pearlGlass, true); h.box(0.13, 0.012, 0.105, 0.03, 0.205, 0, NIGHT); for (const s of [-1, 1]) h.box(0.022, 0.018, 0.03, 0.03, 0.217, s * 0.026, s > 0 ? 0xff4a3a : 0x5a8aff, 'neon'); for (const s of [-1, 1]) h.tube([s * 0.08, 0.13, 0.05], [s * 0.08, 0.07, 0.15], 0.0055, P5.shellD, false, 4); h.tube([-0.15, 0.065, 0.15], [0.16, 0.065, 0.15], 0.013, NIGHT, false, 5); }
  colors(f, 0.73, -0.88, 0.72, 5);
  // les cocotiers (une noix marquée d'un ruban), les fougères, les pierres, les lampes
  cocotier(f, -0.86, -0.2, 0.8, 1705, { lean: 0.08, ry: 2.2, leaf }); cocotier(f, 0.24, -0.86, 0.72, 1707, { lean: 0.06, ry: 0.6, leaf, crown: 0.22 }); fern(f, -0.88, 0.28, 0.1, 1709, leaf); fern(f, -0.72, -0.86, 0.11, 1711, leaf); fern(f, 0.92, 0.5, 0.09, 1713, leaf); fern(f, 0.4, -0.2, 0.08, 1715, leaf);
  for (const [x, z, r] of [[-0.86, -0.62, 0.07], [-0.62, -0.02, 0.05], [0.14, -0.62, 0.05], [0.9, -0.14, 0.05]]) stone(f, x, 0, z, r, P0.basaltL, x * 90, 0.7);
  lamp5(f, -0.92, 0.9, 0.34); lamp5(f, 0.42, 0.9, 0.34); lamp5(f, 0.03, 0.62, 0.3);

  if (!K.far) return;
  const Q = new Lean(K.far()), q = Q.sub(-0.3, -0.42, 0.12); soil(Q, [[0, 0, 0.7]], sand, 1701);
  { const A: number[] = [], B: number[] = [], M = 16, m = 6; for (let i = 0; i < M; i++) for (let j = 0; j < m; j++) { const e = (u: number, w: number) => whorl(Math.pow(u / M, 0.82), (w / m) * PI * 2 + 0.3), a = e(i, j), b = e(i, j + 1), c = e(i + 1, j), d = e(i + 1, j + 1); (j === 5 ? B : A).push(...a, ...b, ...c, ...b, ...d, ...c); } soup(q, A, 0, 0, 0, CREAM); soup(q, B, 0, 0, 0, dark(band, 1.25)); for (let i = 0; i < 5; i++) { const s = 0.96 - i * 0.055, w = (u: number, k: number) => whorl(s + u * 0.012, 0.62 + k * 0.17, 0.012); facet(q, [w(-1, -1), w(-1, 1), w(1, 1), w(1, -1)], 0xffdca0, false, true); } }
  { const h = Q.sub(bx, bz, 0.06); pod(h, 0, 0, 0.05, 0, [[0.2, 0], [0.27, 0.28], [0.18, 0.47], [0, 0.55]], BLUE, { segs: 4 }); h.box(0.15, 0.19, 0.1, 0, 0.02, 0.28, P5.pearlGlass, true); for (const s of [-1, 1]) { h.tube([s * 0.075, 0.44, 0.16], [s * 0.11, 0.7, 0.25], 0.018, BLUEL, false, 3); h.box(0.08, 0.08, 0.08, s * 0.11, 0.66, 0.25, 0xfaf6ee); h.box(0.05, 0.04, 0.05, s * 0.11, 0.74, 0.25, s < 0 ? 0xff4a3a : 0x5a8aff, 'neon'); } }
  for (const [s, kx, kz, fx, fz] of [[1, 0.43, 0.06, 0.52, 0.16], [1, 0.5, -0.12, 0.64, -0.06], [-1, -0.36, 0.06, -0.42, 0.18], [-1, -0.5, -0.02, -0.66, 0.08]]) { Q.tube([bx + s * 0.2, 0.27, -0.05], [bx + kx, 0.42, kz], 0.036, BLUE, false, 3); Q.tube([bx + kx, 0.42, kz], [bx + fx, 0, fz], 0.027, BLUEL, false, 3); }
  leg2(Q, [bx + 0.2, 0.33, -0.02], [bx + 0.46, 0.4, 0.06], C0, 0.05, BLUE, BLUEL, 3); claw(Q, [C0[0], C0[1] + 0.06, C0[2]], 0.7, 1.2, BLUE, true); leg2(Q, [bx - 0.18, 0.3, 0.06], [bx - 0.34, 0.42, 0.14], [bx - 0.42, 0.4, 0.3], 0.037, BLUE, BLUEL, 3); claw(Q, [bx - 0.43, 0.42, 0.32], 0.3, 0.72, BLUE, true);
  { const h = Q.sub(-0.66, 0.5, 0.14); h.box(0.56, 0.26, 0.02, 0, 0, -0.1, 0xd8dce0); for (let i = 0; i < 4; i++) h.shell('b', 0.08, 0.07, 0.05, -0.2 + i * 0.133, 0, 0, [0xa8503a, 0x7a4a8a, 0xa8503a, 0x4a6a8a][i]); } for (const [x, z, c] of [[-0.58, 0.82, 0xd8786c], [-0.42, 0.8, NIGHT], [-0.79, 0.8, NIGHT], [0.8, 0.32, NIGHT], [0.26, 0.77, cloth(5, 1 + v)]]) Q.shell('b', 0.06, 0.19, 0.045, x, 0, z, c);
  { const h = Q.sub(0.68, 0.7, 0.2); h.box(0.27, 0.25, 0.23, 0, 0, 0, P5.shellD); h.plate(0.2, 0.17, 0.004, 0, 0.04, 0.117, P5.neon, 'neon'); } { const h = Q.sub(0.66, -0.5, 0.75); canoeHull(h, 0, 0.05, 0, 0.5, 0.062, 0.09, 0xf4f0ee, { far: true, inside: P5.shellD }); h.box(0.13, 0.09, 0.1, 0.03, 0.125, 0, P5.pearlGlass, true); }
  cocotier(Q, -0.8, -0.2, 0.8, 1705, { lean: 0.03, ry: 2.2, leaf, crown: 0.17, far: true }); cocotier(Q, 0.24, -0.82, 0.72, 1707, { lean: 0.03, ry: 0.6, leaf, crown: 0.18, far: true }); colors(Q, 0.73, -0.88, 0.72, 5);
}

export const MODELS: MahinaMaquettes = { police: { size: 2, ages: { 5: hermit } } };
