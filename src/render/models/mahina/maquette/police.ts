import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted, wheel } from '../../../stable';
import { P0, P1, P2, P3, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, cocoLamp, cocotier, coconutCrab, facet, fern, hen, lash, paepae, palmRoof, pig, pod, soil, soup, stone, tapaBand, tapaRing, tinRoof, torch, up } from '../pieces';
import { Leaves } from './farm';
import { gableRoof, snake, stakes } from './fire';
import { BLACK, BRASS, LIT, NIGHT, colors, gasLamp, half, kid, lamp5, nut, still } from './frontForge';
import { hang, post } from './workshop';

/**
 * Les gardes des Mahina (2 × 2) façon maquette (lots 12f et 13d, 24 déc. 2026), âges 1 à 3 et 5. Le milieu de l'avant reste libre : les
 * rondes en partent.
 * - Le Temps des Marae, la plus longue lance de l'île : il faut neuf gardes pour la porter. Le voleur de bananes s'en va en
 *   marchant dessus, et le chef le cherche à l'horizon.
 * - Les Grands Voyages, les collets : les pièges marchent très bien, deux gardes et un cochon pendent par un pied. Le voleur
 *   passe entre, et salue.
 * - L'Âge de la Vapeur, le vélo de la brigade : six selles à la file, et le voleur assis sur le porte-bagages.
 *
 * Les Cités-Récifs, le bernard-l'ermite (lot 12f). Le poste est un bernard-l'ermite géant : la coquille en spirale abrite les bureaux, la carapace bleu nuit fait l'accueil, les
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

// ---------- Les outils des gardes (lot 13d) ----------

const NAVY = 0x2c3a5e, YEL = [0xf0c63a, 0xe0b030, 0xd8b83c];
/** Régime de bananes pendu en (x, y, z), haut d'environ 0,08 × `s` */
function bananas(f: Lean, x: number, y: number, z: number, s = 1) {
  f.tube([x, y, z], [x, y - 0.085 * s, z], 0.006 * s, 0x7a8a3e, false, 4);
  for (let k = 0; k < 9; k++) { const a = k * 2.1, h = Math.floor(k / 3); f.add(new THREE.OctahedronGeometry(0.0125 * s).scale(0.72, 1.75, 0.72), x + Math.cos(a) * 0.017 * s, y - (0.02 + h * 0.023) * s, z + Math.sin(a) * 0.017 * s, YEL[k % 3], false, -Math.cos(a) * 0.55, Math.sin(a) * 0.55); }
}
/** Bananier : sa tige et ses grandes feuilles qui retombent */
function bananier(f: Lean, x: number, z: number, h: number, seed: number, c: number, fruit = true) {
  f.wall(0.02, 0.032, h, 6, x, 0, z, 0x8a9a5a); for (let k = 0; k < 7; k++) { const a = k * 0.9 + H(k, seed), l = h * (0.55 + H(k, seed + 1) * 0.25), u = Math.cos(a), v = Math.sin(a), w = 0.045, B: V3 = [x, h - 0.01, z], M: V3 = [x + u * l * 0.5, h + 0.09, z + v * l * 0.5], E: V3 = [x + u * l, h - 0.05, z + v * l], q = k % 2 ? c : dark(c, 0.84); for (const s of [-1, 1]) { const m: V3 = [M[0] - v * w * s, M[1] - 0.02, M[2] + u * w * s]; facet(f, [B, m, M], q, true); facet(f, [M, m, E], q, true); } }
  if (fruit) bananas(f, x + 0.05, h - 0.01, z + 0.03, 1);
}
/** La bande de couleur que portent les gardes au front, en plumes (âges 1 et 2) */
const crest = (g: Lean, c: number, y = 0, sit = false) => { const t = y + (sit ? 0.012 : 0.07); g.shell('tb', 0.037, 0.012, 0.037, 0, t + 0.09, 0, c); for (const u of [-1, 0, 1]) g.shell('b', 0.007, 0.03, 0.005, u * 0.009, t + 0.102, -0.014, u ? 0xe8b43a : c); };

// ---------- Le Temps des Marae : la plus longue lance de l'île ----------

/** La lance, le long de x dans son repère : son cap, sa ligne en z, sa hauteur en chaque point (elle plie sous le voleur) */
const LANCE = { z: 0.06, ry: 0.1, y: (x: number) => 0.182 - 0.032 * Math.exp(-((x - 0.08) ** 2) / 0.02) };
function lance(f: Lean, far = false) {
  const xs = far ? [-0.96, 0.08, 0.72] : [-0.96, -0.8, -0.64, -0.48, -0.32, -0.16, 0, 0.08, 0.16, 0.32, 0.48, 0.64, 0.74]; snake(f, xs.map((x) => [x, LANCE.y(x), 0, 0.0165] as [number, number, number, number]), (k) => [far ? 0xa8502e : k % 2 ? 0xf0e4c8 : 0xa8502e, false], far ? 4 : 7);
  // le fer : un grand losange de basalte bordé de dents de requin, son collier de plumes
  const y = LANCE.y(0.74), tip: V3 = [0.99, y, 0]; for (const s of [-1, 1]) facet(f, [[0.75, y, s * 0.012], [0.82, y + 0.052, 0], tip, [0.82, y - 0.052, 0]], s > 0 ? 0x5a5854 : 0x3e3c3a, true); if (far) return;
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const t = 0.12 + k * 0.23, a: V3 = [0.82 + 0.17 * t, y + s * 0.052 * (1 - t), 0]; facet(f, [[a[0] - 0.013, a[1], 0], [a[0] + 0.013, a[1] - s * 0.008, 0], [a[0] + 0.008, a[1] + s * 0.02, 0]], 0xf6f0e2, true); }
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; f.tube([0.735, y + Math.sin(a) * 0.016, Math.cos(a) * 0.016], [0.67, y + Math.sin(a) * 0.044, Math.cos(a) * 0.044], 0.006, k % 2 ? 0xc8402e : 0xe8b43a, false, 3); }
}

function longSpear(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), L = new Leaves(), th = [P0.thatch, dark(P0.thatch, 0.88), P0.thatchL][v], yard = [0xe6decb, 0xdcd2ba, 0xeee6d4][v], lf = [0x6a9e44, 0x5a8f4a, 0x7aa644][v], red = [0xc8402e, 0xe0a42c, 0xb0683a][v], s0 = still(K);
  soil(f, [[0, 0.1, 0.72], [-0.5, 0.45, 0.46], [0.5, 0.45, 0.46], [-0.45, -0.4, 0.5], [0.5, -0.4, 0.46]], yard, 1801); chips(f, 0, 0.4, 0.5, 16, 0xfaf6ea, 1802, 0.012);
  // le fare des gardes, sur sa plateforme, la porte ouverte
  { const x = -0.12, z = -0.64; paepae(f, x, z, 0.98, 0.46, 0.08, 1803, { step: 0.26 }); for (const s of [-1, 1]) { for (const u of [0.13, 0.36]) carvedPost(f, x + s * u, 0.09, z + 0.18, 0.19, 0.017, { c: P1.carved, top: false }); f.wall(0.014, 0.016, 0.2, 5, x + s * 0.36, 0.09, z - 0.15, P1.carved); f.shell('b', 0.22, 0.16, 0.012, x + s * 0.25, 0.09, z + 0.15, P1.mat); tapaBand(f, x + s * 0.25, 0.2, z + 0.158, 0.22, 0.034, { kind: 'losanges' }); } f.shell('tb', 0.74, 0.19, 0.014, x, 0.09, z - 0.16, P1.mat); f.plate(0.2, 0.16, 0.004, x, 0.09, z + 0.1, 0xffc870, true);
    palmRoof(f, x, 0.28, z, 0.46, 0.28, 0.27, { c: th, rows: 5, segs: 6 }); for (const s of [-1, 1]) cocoLamp(f, x + s * 0.17, 0.2, z + 0.24, 0.09); }
  // la lance et ses neuf porteurs, qui regardent droit devant ; le voleur leur marche dessus, un régime à chaque bout
  const P = f.sub(0, LANCE.z, LANCE.ry); lance(P);
  [-0.86, -0.69, -0.52, -0.35, -0.2, 0.3, 0.45, 0.6, 0.73].forEach((x, k) => { const y = LANCE.y(x), g = folk(K, P, x, 0.045, PI / 2, cloth(1, k + v), { step: k % 3 === 1 ? 0.03 : undefined, L: [-0.042, 0.085, k % 2 ? 0.03 : 0.0], R: [0.046, y - 0.012, 0.012] }); crest(g, red); });
  { const x = 0.08, y = LANCE.y(x) + 0.017, g = folk(s0, P, x, 0, -PI / 2, 0x4a4038, { y, step: 0.035, L: [-0.05, y + 0.1, 0.045], R: [0.05, y + 0.1, 0.045] }); g.tube([-0.27, y + 0.1, 0.05], [0.27, y + 0.1, 0.05], 0.0065, P0.bamboo, false, 4); for (const s of [-1, 1]) bananas(g, s * 0.255, y + 0.1, 0.05, 1.45); g.shell('tb', 0.034, 0.009, 0.004, 0, y + 0.153, 0.016, 0x2a2624); }
  // devant le fer, le chef cherche son voleur à l'horizon, debout sur sa pierre
  { stone(f, 0.72, 0, 0.42, 0.075, P0.basaltL, 3, 0.7); const g = folk(K, f, 0.72, 0.42, 0.75, red, { y: 0.055, L: [-0.05, 0.145, 0.03], R: [0.014, 0.055 + 0.17, 0.036], look: { amp: 0.6, freq: 0.35 }, hair: 0xe8e4dc }); crest(g, 0xe8b43a, 0.055); g.shell('b', 0.075, 0.08, 0.012, 0, 0.145, -0.026, 0xe8b43a); g.shell('tb', 0.078, 0.014, 0.013, 0, 0.17, -0.026, red); g.tube([-0.055, 0.05, 0.03], [-0.055, 0.32, 0.03], 0.0055, P1.carved, false, 4); g.cone(0.015, 0.05, 4, -0.055, 0.31, 0.03, 0x3e3c3a); }
  for (const [x, z] of [[0.4, 0.3], [0.52, 0.42], [0.36, 0.5]]) { facet(f, [[x, 0.018, z], [x + 0.03, 0.002, z + 0.012], [x + 0.01, 0.002, z + 0.03]], YEL[0], true); facet(f, [[x, 0.018, z], [x - 0.03, 0.002, z + 0.004], [x - 0.012, 0.002, z - 0.024]], YEL[1], true); }
  // au bout, une voisine y étend son linge ; une poule s'y trouve bien
  { for (let k = 0; k < 2; k++) { const x = -0.62 - k * 0.17, y = LANCE.y(x) + 0.018; facet(P, [[x - 0.05, y, 0.0], [x + 0.055, y, 0.0], [x + 0.05, y - 0.13, -0.04], [x - 0.045, y - 0.125, -0.04]], [P0.tapa, P1.ochre][k], true); } folk(K, f, -0.72, -0.2, 0.3, cloth(1, 4), { long: true, L: [-0.05, 0.15, 0.06], R: [0.05, 0.16, 0.07], work: { s: 1, amp: 0.25, freq: 1.2 } }); basket(f, -0.85, 0, -0.2, 0.05, 0xd8a878); const y = LANCE.y(-0.28) + 0.012; hen(up(P, y), -0.27, 0, 0.2, 0xe8dcc8); }
  // les petits ont la même, en roseau, avec leur poule dessus
  { const Q = f.sub(-0.55, 0.62, 0.12), y = 0.128; Q.tube([-0.3, y, 0], [0.27, y, 0], 0.0075, P0.bamboo, false, 5); Q.add(new THREE.ConeGeometry(0.018, 0.06, 4).rotateZ(-PI / 2), 0.3, y, 0, 0x5a5854); for (const [x, k] of [[-0.22, 1], [-0.02, 3], [0.18, 0]]) { const g = kid(K, Q, x, 0.034, PI / 2, cloth(1, k), { step: 0.03, L: [-0.04, 0.1, 0.02], R: [0.046, 0.16, 0.014] }); g.shell('tb', 0.037, 0.012, 0.037, 0, 0.158, 0, lf); } hen(up(Q, y + 0.004), 0.08, 0, PI, 0xc8683a); }
  // les lances d'avant, trop courtes, au râtelier ; le siège du juge et le juge qui dort ; le bananier dégarni
  { const x = -0.86, z = -0.62; for (const s of [-1, 1]) f.wall(0.011, 0.013, 0.2, 5, x, 0, z + s * 0.14, P1.carved); for (const y of [0.09, 0.17]) f.box(0.014, 0.014, 0.32, x, y, z, P1.carved); for (let k = 0; k < 5; k++) { const w = z - 0.11 + k * 0.055; f.tube([x + 0.05, 0, w], [x - 0.02, 0.34, w], 0.005, k % 2 ? P0.bamboo : P1.ochre, false, 3); f.cone(0.013, 0.04, 4, x - 0.02, 0.33, w, 0x3e3c3a); } }
  { const x = 0.66, z = -0.5; f.box(0.2, 0.06, 0.16, x, 0, z, P0.basalt); f.box(0.2, 0.16, 0.035, x, 0.06, z - 0.07, P0.basaltL); const g = folk(K, f, x, z + 0.01, 0.15, cloth(1, 5), { sit: true, y: 0.062, hair: 0xe8e4dc, beard: [0xe8e4dc, 0.04], L: [-0.025, 0.11, 0.045], R: [0.025, 0.11, 0.045] }); void g; const h = f.sub(0.84, -0.42, -0.6); facet(h, [[-0.1, 0.17, 0], [0.1, 0.17, 0], [0.1, 0.19, 0.1], [-0.1, 0.19, 0.1]], lf, true); folk(K, h, 0.0, -0.05, -0.3, cloth(1, 2), { R: [0.04, 0.165, 0.05], L: [-0.04, 0.165, 0.05] }); }
  bananier(f, 0.56, -0.84, 0.36, 3, lf, false); bananier(f, 0.84, -0.8, 0.44, 7, lf); f.tube([0.6, 0.35, -0.82], [0.64, 0.33, -0.8], 0.007, 0x7a8a3e, false, 4);
  // le tambour, le poteau du rahui et ses feuilles, l'entrée, les torches
  { const x = 0.27, z = -0.32; f.wall(0.05, 0.042, 0.13, 8, x, 0, z, P1.carved); f.add(new THREE.CircleGeometry(0.05, 8).rotateX(-PI / 2), x, 0.13, z, P0.tapa); tapaRing(f, x, 0.095, z, 0, 0.0495, 0.028, { segs: 5 }); }
  { const x = -0.92, z = 0.9; f.wall(0.013, 0.016, 0.42, 5, x, 0, z, P0.post); for (let k = 0; k < 6; k++) L.leaf(k % 2 ? lf : dark(lf, 1.2), [x, 0.4 - (k % 2) * 0.05, z], k * 1.05, 0.09, 0.035, 0.07, 0.02); }
  for (const s of [-1, 1]) carvedPost(f, s * 0.27, 0, 0.92, 0.4, 0.026, { c: P1.carved, face: true }); torch(f, -0.4, 0, -0.3, 0.32); torch(f, 0.42, 0, 0.88, 0.32); torch(f, -0.88, 0, 0.36, 0.32); torch(f, 0.92, 0, -0.1, 0.32);
  for (let k = 0; k < 11; k++) f.shell('b', 0.1, 0.05 + H(k, 21) * 0.03, 0.07, -0.93, 0, -0.42 + k * 0.105, k % 3 ? P0.basalt : P0.basaltL, false, 0, (H(k, 22) - 0.5) * 0.3); cocotier(f, -0.88, -0.86, 0.86, 5, { ry: -0.75, crown: 0.23 }); fern(f, 0.24, -0.9, 0.08, 1); fern(f, 0.86, 0.86, 0.07, 2); fern(f, 0.93, 0.2, 0.06, 3); L.flush(f);
  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(0, LANCE.z, LANCE.ry); soil(q, [[0, 0.1, 0.8], [0, -0.35, 0.6]], yard, 1801); paepae(q, -0.12, -0.64, 0.98, 0.46, 0.08, 0, { far: true }); q.shell('b', 0.72, 0.2, 0.34, -0.12, 0.08, -0.64, P1.mat); palmRoof(q, -0.12, 0.28, -0.64, 0.46, 0.28, 0.27, { c: th, far: true }); lance(Q, true);
  [-0.86, -0.69, -0.52, -0.35, -0.2, 0.3, 0.45, 0.6, 0.73].forEach((x, k) => Q.shell('b', 0.045, 0.15, 0.05, x, 0, 0.045, cloth(1, k + v))); Q.shell('b', 0.045, 0.15, 0.05, 0.08, 0.17, 0, 0x4a4038); Q.box(0.012, 0.012, 0.54, 0.08, 0.26, 0, P0.bamboo); for (const s of [-1, 1]) Q.box(0.05, 0.11, 0.05, 0.08, 0.15, s * 0.255, YEL[0]); post(q, 0.72, 0.42, red, 0.05); post(q, -0.72, -0.2, cloth(1, 4)); { const R = q.sub(-0.55, 0.62, 0.12); R.box(0.58, 0.014, 0.014, 0, 0.122, 0, P0.bamboo); for (const x of [-0.22, -0.02, 0.18]) R.shell('b', 0.035, 0.11, 0.035, x, 0, 0.034, cloth(1, 1)); }
  q.box(0.2, 0.2, 0.14, 0.66, 0, -0.52, P0.basaltL); for (const [x, z, h] of [[0.56, -0.82, 0.36], [0.82, -0.78, 0.44]]) { q.wall(0.025, 0.03, h, 3, x, 0, z, 0x8a9a5a); q.cone(0.17, 0.12, 5, x, h - 0.03, z, lf); } for (const s of [-1, 1]) q.wall(0.026, 0.028, 0.44, 4, s * 0.27, 0, 0.92, P1.carved); cocotier(q, -0.88, -0.86, 0.86, 5, { ry: -0.75, crown: 0.16, far: true });
}

// ---------- Les Grands Voyages : les collets ----------

/** Perche ployée d'un collet, plantée en (x, z), le bout penché vers +x tourné de `ry` ; rend le bout */
function whip(f: Lean, x: number, z: number, ry: number, h: number, far = false): V3 {
  const g = f.sub(x, z, ry), P: [number, number, number, number][] = [[0, 0, 0, 0.02], [0.015, h * 0.45, 0, 0.0175], [0.07, h * 0.78, 0, 0.0145], [0.17, h * 0.97, 0, 0.011], [0.28, h * 0.95, 0, 0.008]]; snake(g, far ? [P[0], P[2], P[4]] : P, (k) => [k % 2 ? 0x8a5a34 : 0x6e4428, false], far ? 3 : 5);
  if (!far) { for (const k of [0, 1, 2, 3]) { const a = (k / 4) * PI * 2 + 0.4; stone(g, Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04, 0.028, k % 2 ? P0.basalt : P0.basaltL, k + 30, 0.8); } lash(g, [0, 0, 0], [0.015, h * 0.45, 0], 0.5, 0.02); }
  return [g.X(0.28, 0), h * 0.95, g.Z(0.28, 0)];
}
/** Collet qui attend : la boucle à terre, son appât, la corde tendue vers une perche courbée jusqu'au sol */
function noose(f: Lean, x: number, z: number, ry: number, bait: boolean) {
  const g = f.sub(x, z, ry); snake(g, [[-0.3, 0, 0, 0.018], [-0.29, 0.2, 0, 0.0155], [-0.2, 0.33, 0, 0.012], [-0.06, 0.3, 0, 0.0085], [0.02, 0.17, 0, 0.006]], (k) => [k % 2 ? 0x8a5a34 : 0x6e4428, false], 5); g.tube([0.02, 0.17, 0], [0.045, 0.02, 0], 0.0032, P0.sennit, false, 3); g.wall(0.007, 0.009, 0.045, 4, 0.045, 0, 0, P0.postD);
  g.add(new THREE.TorusGeometry(0.062, 0.0055, 3, 11).rotateX(PI / 2), 0.115, 0.01, 0, P0.sennit); if (bait) { bananas(g, 0.115, 0.055, 0, 0.62); }
}
/** Garde pendu par un pied : la corde, la jambe libre qui bat, les bras ballants. À poser dans une pièce qui se balance */
function dangler(K: ModelKit, f: Lean, at: V3, ry: number, drop: number, c: number, red: number) {
  f.tube(at, [at[0], at[1] - drop, at[2]], 0.0038, P0.sennit, false, 3);
  tilted(f, at[0], at[1] - drop + 0.02, at[2], ry, PI, (q) => { const g = folk(still(K), q, 0.014, 0, 0, c, { legs: P1.ochre, L: [-0.06, 0.215, 0.02], R: [0.055, 0.225, -0.01], step: 0.012 }); crest(g, red); g.shell('tb', 0.026, 0.012, 0.028, -0.014, 0.012, 0, P0.sennit); });
}

function snares(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), L = new Leaves(), th = [0x9a7c4c, 0x8a6e44, 0xa88a58][v], earth = [0xb0926a, 0xa28460, 0xbc9e74][v], lf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], red = [P2.lashRed, 0xb8803a, 0x5a3a2a][v];
  soil(f, [[0.1, 0.3, 0.64], [-0.5, 0.42, 0.44], [0.56, -0.3, 0.44], [-0.4, -0.45, 0.5], [0.55, 0.5, 0.4]], earth, 1821);
  stakes(f, L, [-0.93, 0.2], [-0.93, -0.93], 0.24, 11); stakes(f, L, [-0.93, -0.93], [0.93, -0.93], 0.24, 12); stakes(f, L, [0.93, -0.93], [0.93, -0.45], 0.24, 13);
  // le poste sur ses six poteaux, sa frise, son échelle ; le chef, la tête dans les mains
  { const x = -0.42, z = -0.55, h = 0.36; for (const s of [-1, 0, 1]) for (const u of [-1, 1]) { f.wall(0.019, 0.023, h + (u < 0 || s ? 0.27 : 0), 6, x + s * 0.3, 0, z + u * 0.18, 0x5a2f22); f.wall(0.027, 0.027, 0.03, 5, x + s * 0.3, h * 0.6, z + u * 0.18, s ? P2.lashBlack : P2.lashRed); } f.box(0.72, 0.026, 0.48, x, h - 0.013, z, P2.palisade); tapaBand(f, x, h - 0.05, z + 0.244, 0.72, 0.042, { a: P2.lashRed, b: P2.lashBlack }); for (const s of [-1, 1]) tapaBand(f, x + s * 0.364, h - 0.05, z, 0.48, 0.042, { ry: (s * PI) / 2, a: P2.lashRed, b: P2.lashBlack });
    f.shell('tb', 0.62, 0.24, 0.014, x, h, z - 0.18, P1.mat); f.plate(0.44, 0.15, 0.004, x, h + 0.04, z - 0.17, 0xffc870, true); gableRoof(f, x, h + 0.26, z, 0.78, 0.54, 0.2, th); for (const s of [-1, 1]) f.box(0.2, 0.011, 0.011, x + s * 0.2, h + 0.09, z + 0.19, P2.lashRed); cocoLamp(f, x - 0.15, h + 0.13, z + 0.17, 0.1);
    for (const s of [-1, 1]) f.tube([x + 0.02 + s * 0.04, 0, z + 0.42], [x + 0.02 + s * 0.04, h, z + 0.25], 0.0075, P0.bamboo, false, 4); for (let k = 1; k < 6; k++) { const t = k / 6; f.tube([x - 0.02, h * t, z + 0.42 - 0.17 * t], [x + 0.06, h * t, z + 0.42 - 0.17 * t], 0.0055, P0.bamboo, false, 3); }
    const y = h + 0.013, g = folk(K, f, x + 0.2, z + 0.12, 0.7, 0xc89048, { y, L: [-0.022, y + 0.165, 0.012], R: [0.022, y + 0.165, 0.012], look: { amp: 0.4, freq: 1.1 } }); crest(g, red, y); g.shell('b', 0.075, 0.08, 0.012, 0, y + 0.085, -0.026, P2.lashRed);
    f.add(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8).rotateZ(PI / 2), x - 0.2, h + 0.06, z + 0.02, 0x8a5a34); f.box(0.14, 0.05, 0.012, x - 0.2, h + 0.045, z + 0.056, 0x241a16); }
  // deux gardes et un cochon pris : les pièges marchent très bien
  { const a = whip(f, 0.86, 0.42, 2.9, 0.76), b = whip(f, 0.4, -0.5, 0.35, 0.8), ax: V3 = [0.8, 0, 0.6]; { const g = hang(K, f, a, ax, 0.16, 0.55); dangler(K, g, a, 0.5, 0.24, cloth(2, 1 + v), red); } { const g = hang(K, f, b, ax, 0.13, 0.47); dangler(K, g, b, 0.9, 0.37, cloth(2, 3 + v), red); }
    const c = whip(f, -0.86, 0.56, 0.15, 0.6); f.tube(c, [c[0], 0.42, c[2]], 0.0038, P0.sennit, false, 3); tilted(f, c[0], 0.345, c[2], -0.5, -PI / 2, (q) => pig(q, 0, 0, 0, 0, [0x4a3c36, 0xc88a74, 0x5a4a40][v], 1.7));
    for (const [x, z, r] of [[0.52, 0.6, 0.5], [0.72, -0.28, -0.7]]) { f.tube([x - Math.cos(r) * 0.16, 0.008, z + Math.sin(r) * 0.16], [x + Math.cos(r) * 0.16, 0.008, z - Math.sin(r) * 0.16], 0.0055, P1.carved, false, 4); f.add(new THREE.ConeGeometry(0.014, 0.05, 4).rotateZ(-PI / 2), x + Math.cos(r) * 0.18, 0.012, z - Math.sin(r) * 0.18, 0x3e3c3a, false, 0, 0, r); } }
  // on tire le premier par les mains : la perche tire aussi, et elle est plus têtue
  { const [x, z] = [0.4 + 0.28 * Math.cos(0.35), -0.5 - 0.28 * Math.sin(0.35)]; for (const [u, w, k] of [[-0.13, 0.12, 0], [0.13, 0.13, 4]]) { const g = f.sub(x + u, z + w, Math.atan2(-u, -w)); tilted(g, 0, 0, 0, -PI / 2, 0.22, (q) => { const h = folk(still(K), q, 0, 0, PI / 2 + PI, cloth(2, k + v), { step: 0.045, L: [-0.02, 0.21, 0.075], R: [0.02, 0.215, 0.075] }); crest(h, red); }); } }
  // deux collets attendent encore ; un garde avance sur la pointe des pieds, il a déjà le pied dedans
  noose(f, 0.3, 0.02, -0.5, true); noose(f, -0.46, 0.3, 0.3, true); { const g = folk(K, f, -0.35, 0.28, -2.0, cloth(2, 2), { step: 0.045, L: [-0.07, 0.16, 0.03], R: [0.07, 0.17, 0.02], look: { amp: 0.7, freq: 0.8 } }); crest(g, red); }
  // le voleur traverse, son régime sur l'épaule, et salue
  { const g = folk(K, f, 0.4, 0.33, 0.85, 0x4a4038, { step: 0.045, L: [-0.045, 0.155, 0.02], R: [0.06, 0.225, 0.03], work: { s: 1, amp: 0.3, freq: 1.8 } }); g.tube([-0.044, 0.165, 0.09], [-0.044, 0.18, -0.15], 0.0065, P0.bamboo, false, 4); bananas(g, -0.044, 0.18, -0.14, 1.7); g.shell('tb', 0.034, 0.009, 0.004, 0, 0.153, 0.016, 0x2a2624); }
  // l'inventeur, ravi, montre sa maquette à deux anciens : le petit bonhomme pend, lui aussi
  { const Q = f.sub(0.66, 0.84, PI); Q.box(0.16, 0.08, 0.1, 0, 0, 0, P2.palisade); snake(Q, [[-0.05, 0.08, 0, 0.007], [-0.045, 0.16, 0, 0.006], [0, 0.2, 0, 0.0045], [0.035, 0.18, 0, 0.003]], () => [0x8a5a34, false], 4); Q.tube([0.035, 0.18, 0], [0.035, 0.15, 0], 0.002, P0.sennit, false, 3); Q.box(0.012, 0.035, 0.01, 0.035, 0.115, 0, 0xc88a5a); folk(K, Q, -0.14, 0.03, 0.4, cloth(2, 5), { hair: 0xe8e4dc, L: [-0.05, 0.1, 0.03], R: [0.07, 0.17, 0.05] }); }
  { for (const [x, z, k, r] of [[0.83, 0.72, 0, -2.1], [0.9, 0.86, 4, -1.7]]) folk(K, f, x, z, r, cloth(2, k), { hair: 0xe8e4dc, L: [-0.02, 0.1, 0.04], R: [0.012, 0.148, 0.036] }); }
  // les petits jouent au garde, pendus par les genoux à la barre
  { const x = -0.72, z = -0.03; for (const s of [-1, 1]) f.wall(0.011, 0.013, 0.32, 5, x + s * 0.16, 0, z, 0x5a2f22); f.tube([x - 0.19, 0.31, z], [x + 0.19, 0.31, z], 0.009, P2.lashRed, false, 5); for (const [u, k] of [[-0.06, 1], [0.07, 4]]) tilted(f, x + u, 0.325, z + 0.01, 0.2, PI, (q) => { kid(still(K), q, 0, 0, 0, cloth(2, k), { L: [-0.05, 0.215, 0.01], R: [0.05, 0.215, 0.01], step: 0.01 }); }); }
  // l'écriteau : attention, pièges ; l'entrée, les torches, la lisière
  { const x = 0.44, z = 0.9; for (const s of [-1, 1]) f.wall(0.008, 0.01, 0.2, 4, x + s * 0.06, 0, z, P0.postD); f.box(0.17, 0.12, 0.012, x, 0.11, z, P0.tapa); f.plate(0.012, 0.03, 0.002, x, 0.185, z + 0.008, 0x4a3220); f.plate(0.03, 0.035, 0.002, x, 0.15, z + 0.008, P2.lashRed); f.plate(0.016, 0.016, 0.002, x, 0.13, z + 0.008, 0x4a3220); }
  for (const s of [-1, 1]) { carvedPost(f, s * 0.27, 0, 0.92, 0.42, 0.027, { c: 0x5a2f22, face: true }); f.wall(0.03, 0.03, 0.03, 6, s * 0.27, 0.22, 0.92, red); } torch(f, -0.64, 0, 0.86, 0.34); torch(f, 0.92, 0, 0.12, 0.34); torch(f, 0.12, 0, -0.36, 0.34); torch(f, -0.86, 0, 0.3, 0.34);
  cocotier(f, 0.2, -0.82, 0.84, 9, { ry: -1.57, crown: 0.24, leaf: lf }); fern(f, -0.93, 0.92, 0.06, 1); fern(f, 0.92, -0.3, 0.07, 2); fern(f, -0.82, -0.84, 0.06, 3); hen(f, 0.12, 0.5, 2.4, 0xc8683a); L.flush(f);
  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0.1, 0.3, 0.68], [-0.2, -0.35, 0.6]], earth, 1821); for (const [a, b] of [[[-0.93, 0.2], [-0.93, -0.93]], [[-0.93, -0.93], [0.93, -0.93]], [[0.93, -0.93], [0.93, -0.45]]]) q.sub((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])).shell('rlb', Math.hypot(b[0] - a[0], b[1] - a[1]), 0.2, 0.02, 0, 0, 0, P2.palisade);
  { const x = -0.42, z = -0.55, h = 0.36; for (const s of [-1, 1]) for (const u of [-1, 1]) q.wall(0.022, 0.024, h, 3, x + s * 0.3, 0, z + u * 0.18, 0x5a2f22); q.box(0.72, 0.05, 0.48, x, h - 0.05, z, P2.palisade); q.box(0.6, 0.24, 0.02, x, h, z - 0.18, P1.mat); gableRoof(q, x, h + 0.26, z, 0.78, 0.54, 0.2, th, true); post(q, x + 0.2, z + 0.12, 0xc89048, h); }
  whip(q, 0.86, 0.42, 2.9, 0.76, true); whip(q, 0.4, -0.5, 0.35, 0.8, true); { const c = whip(q, -0.86, 0.56, 0.15, 0.6, true); q.box(0.07, 0.16, 0.07, c[0], 0.27, c[2], [0x4a3c36, 0xc88a74, 0x5a4a40][v]); } post(q, 0.4, 0.33, 0x4a4038); q.box(0.07, 0.14, 0.07, 0.3, 0.05, 0.22, YEL[0]); for (const [x, z, k] of [[-0.35, 0.28, 2], [0.83, 0.72, 0], [0.9, 0.86, 4], [0.8, 0.81, 5]]) post(q, x, z, cloth(2, k)); for (const s of [-1, 1]) q.wall(0.026, 0.028, 0.46, 4, s * 0.27, 0, 0.92, 0x5a2f22); cocotier(q, 0.2, -0.8, 0.84, 9, { ry: -1.57, crown: 0.18, leaf: lf, far: true });
}

// ---------- L'Âge de la Vapeur : le vélo de la brigade ----------

const SEATS = [-0.46, -0.27, -0.08, 0.11, 0.3, 0.49], BK = { x: 0.6, z: 0.1 };
/** Le vélo à six selles, le long de x : trois roues, son long cadre, un guidon et une selle pour chacun, le porte-bagages, la lanterne */
function sixSeater(f: Lean, c: number, far = false) {
  if (far) { for (const x of [-0.56, 0.6]) f.add(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 7).rotateX(PI / 2), x, 0.08, 0, BLACK); f.box(1.2, 0.03, 0.02, 0.02, 0.1, 0, c); return; }
  for (const x of [-0.56, 0.02, 0.6]) wheel(f, x, 0.08, 0, 0.076, 0x2a2a2e, 3);
  for (const [a, b] of [[[-0.56, 0.08, 0], [-0.46, 0.14, 0]], [[-0.46, 0.14, 0], [0.5, 0.14, 0]], [[-0.5, 0.075, 0], [0.5, 0.075, 0]], [[0.5, 0.14, 0], [0.6, 0.08, 0]], [[0.5, 0.075, 0], [0.54, 0.2, 0]]] as [V3, V3][]) f.tube(a, b, 0.0085, c, false, 5);
  for (const x of SEATS) { f.tube([x - 0.02, 0.075, 0], [x, 0.165, 0], 0.0065, c, false, 4); f.box(0.045, 0.012, 0.03, x - 0.005, 0.162, 0, 0x5a3a26); f.tube([x + 0.05, 0.14, 0], [x + 0.075, 0.226, 0], 0.005, BRASS, false, 4); f.tube([x + 0.075, 0.226, -0.045], [x + 0.075, 0.226, 0.045], 0.005, BRASS, false, 4); f.add(new THREE.TorusGeometry(0.02, 0.0035, 3, 7), x + 0.03, 0.072, 0.012, BRASS); }
  f.box(0.13, 0.01, 0.07, -0.63, 0.165, 0, BRASS); f.tube([-0.67, 0.165, 0.025], [-0.57, 0.085, 0.012], 0.0045, BRASS, false, 3); f.box(0.035, 0.045, 0.035, 0.66, 0.16, 0, LIT, true); f.cone(0.028, 0.022, 4, 0.66, 0.205, 0, BRASS); f.add(new THREE.TorusGeometry(0.085, 0.006, 3, 8, PI), 0.6, 0.08, 0, c); f.add(new THREE.TorusGeometry(0.085, 0.006, 3, 8, PI), -0.56, 0.08, 0, c);
}
/** Le képi bleu nuit et sa visière, à la hauteur des pieds `y` (ou du siège) */
const kepi = (g: Lean, y = 0, sit = false) => { const t = y + (sit ? 0.012 : 0.07) + 0.106; g.shell('b', 0.039, 0.02, 0.038, 0, t, 0, NAVY); g.shell('tb', 0.04, 0.005, 0.039, 0, t + 0.002, 0, BRASS); g.shell('b', 0.032, 0.005, 0.02, 0, t, 0.026, 0x1c2030); };

function brigade(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), tin = [P3.paintBlue, P3.paintRust, P3.paintGreen][v], sand = [0xd9ccae, 0xccbe9e, 0xe2d6ba][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], frame = [0x2c3a5e, 0x7a2e24, 0x2f5a48][v];
  soil(f, [[0.05, 0.25, 0.62], [-0.5, 0.4, 0.44], [0.6, 0.3, 0.42], [0.55, -0.45, 0.4], [-0.35, -0.4, 0.5]], sand, 1841);
  // le poste de chaux : la véranda, la porte ouverte, les fenêtres, la cellule vide, la lanterne bleue sur le toit
  { const x = -0.36, z = -0.6; f.box(1.0, 0.055, 0.62, x, 0, z + 0.06, P0.basaltL); f.shell('tb', 0.86, 0.3, 0.4, x, 0.055, z, P3.lime); f.plate(0.13, 0.2, 0.006, x, 0.055, z + 0.202, 0xffc870, true); f.box(0.07, 0.19, 0.012, x + 0.095, 0.057, z + 0.225, tin, false, 0, -0.9); for (const s of [-1, 1]) { const u = x + s * 0.27; f.plate(0.13, 0.12, 0.006, u, 0.13, z + 0.202, P3.win, true); for (const w of [-1, 1]) f.plate(0.036, 0.13, 0.008, u + w * 0.088, 0.125, z + 0.202, tin); f.plate(0.15, 0.012, 0.014, u, 0.115, z + 0.204, P3.limeD); f.plate(0.008, 0.12, 0.009, u, 0.13, z + 0.202, P3.lime); }
    for (const s of [-1, 1]) { f.shell('b', 0.012, 0.09, 0.12, x + s * 0.43, 0.17, z, 0x2a2a30); for (let k = 0; k < 4; k++) f.box(0.018, 0.09, 0.008, x + s * 0.433, 0.17, z - 0.042 + k * 0.028, P3.iron); }
    tinRoof(f, x, 0.355, z, 0.42, 0.26, 0.2, tin, { rust: 0.08 }); facet(f, [[x - 0.48, 0.27, z + 0.38], [x + 0.48, 0.27, z + 0.38], [x + 0.46, 0.35, z + 0.2], [x - 0.46, 0.35, z + 0.2]], dark(tin, 0.88), true); for (let k = 0; k < 5; k++) { const u = x - 0.44 + k * 0.22; if (k !== 2) carvedPost(f, u, 0.055, z + 0.35, 0.22, 0.012, { c: 0xf4f0e6, top: false }); } tapaBand(f, x, 0.25, z + 0.362, 0.92, 0.026);
    const c = up(f.sub(x, z), 0.55); c.box(0.14, 0.09, 0.14, 0, -0.03, 0, P3.lime); for (const [a, b, r] of [[0, 0.072, 0], [0.072, 0, PI / 2], [-0.072, 0, -PI / 2], [0, -0.072, PI]]) c.add(new THREE.CircleGeometry(0.036, 9), a, 0.015, b, 0xf8f4e8, false, 0, 0, r); c.plate(0.005, 0.026, 0.003, 0, 0.014, 0.075, BLACK); c.plate(0.018, 0.005, 0.003, 0.008, 0.013, 0.075, BLACK); c.cone(0.12, 0.07, 4, 0, 0.06, 0, tin); c.box(0.036, 0.05, 0.036, 0, 0.12, 0, 0x7a9ae8, 'neon'); c.cone(0.032, 0.03, 4, 0, 0.17, 0, BLACK); }
  // le vélo de la brigade : six qui pédalent, l'œil à l'horizon ; le voleur est assis derrière, son sac sur les genoux
  const B = f.sub(BK.x, BK.z, -PI / 2); sixSeater(B, frame);
  SEATS.forEach((x, k) => { const y = 0.176, first = k === 5, g = folk(K, B, x, 0, PI / 2, NAVY, { sit: true, y, legs: 0xe8e0cc, L: [-0.035, y + 0.055, 0.07], R: first ? [0.014, y + 0.12, 0.05] : [0.035, y + 0.055, 0.07], look: k % 2 ? { amp: 0.45, freq: 0.4 + k * 0.05, phase: k } : undefined }); kepi(g, y, true); g.shell('b', 0.02, 0.006, 0.006, 0, y + 0.09, 0.017, 0x2a221e); g.shell('tb', 0.057, 0.01, 0.037, 0, y + 0.02, 0, BRASS); if (first) g.add(new THREE.CylinderGeometry(0.0095, 0.007, 0.07, 6).rotateX(PI / 2), 0.009, y + 0.108, 0.07, BRASS); });
  { const y = 0.176, g = folk(K, B, -0.635, 0, PI / 2, 0xf0ece0, { sit: true, y, legs: 0x4a4038, L: [-0.045, y + 0.03, 0.05], R: [0.006, y + 0.094, 0.034] }); for (const h of [0.022, 0.044, 0.066]) g.shell('tb', 0.0565, 0.009, 0.0365, 0, y + h, 0, 0x2a2a30); g.shell('tb', 0.034, 0.01, 0.004, 0, y + 0.095, 0.0165, 0x1c1a1c); g.add(new THREE.IcosahedronGeometry(0.046, 0).scale(1, 1.05, 0.9), -0.03, y + 0.055, 0.055, 0xb89a6a); bananas(g, -0.035, y + 0.15, 0.055, 1); }
  // la plaignante court derrière et le montre du doigt ; l'agent de la circulation arrête une poule et ses poussins
  { const g = folk(K, f, 0.66, -0.76, -0.08, cloth(3, 3), { skirt: [0xb0683a, 0x4f7a5a, 0x9a4a32][v], long: true, L: [-0.06, 0.2, 0.03], R: [0.03, 0.15, 0.085], work: { s: -1, amp: 0.4, freq: 2.2 } }); void g; }
  { const g = folk(K, f, 0.84, 0.78, 2.4, NAVY, { L: [-0.07, 0.2, 0.02], R: [0.03, 0.15, 0.08], legs: 0xe8e0cc }); kepi(g); for (const s of [-1, 1]) g.box(0.02, 0.022, 0.02, s < 0 ? -0.07 : 0.03, s < 0 ? 0.198 : 0.146, s < 0 ? 0.02 : 0.082, 0xfaf8f4); hen(f, 0.74, 0.92, 2.8, 0xe8dcc8); for (const u of [0.07, 0.115, 0.16]) f.add(new THREE.OctahedronGeometry(0.0095), 0.74 + u, 0.011, 0.92 + (u > 0.1 ? 0.012 : 0), 0xf0c84a); }
  // le portrait : le témoin raconte, le peintre a fini, c'est tout à fait lui
  { const E = f.sub(-0.58, 0.36, 0.35); for (const s of [-1, 1]) E.tube([s * 0.08, 0, 0.02], [s * 0.05, 0.28, 0], 0.007, P0.postD, false, 4); E.tube([0, 0, -0.1], [0, 0.26, 0], 0.007, P0.postD, false, 4); E.box(0.19, 0.2, 0.01, 0, 0.09, 0.014, 0xf8f2e2); E.plate(0.1, 0.05, 0.003, 0, 0.1, 0.02, 0xf0ece0); for (const h of [0.108, 0.128]) E.plate(0.1, 0.009, 0.004, 0, h, 0.02, 0x2a2a30); E.plate(0.066, 0.07, 0.003, 0, 0.155, 0.02, 0xa8744e); E.plate(0.072, 0.022, 0.004, 0, 0.215, 0.02, 0x2a221e); E.plate(0.066, 0.016, 0.004, 0, 0.19, 0.02, 0x1c1a1c); E.plate(0.026, 0.006, 0.004, 0, 0.166, 0.02, 0x6a2e22);
    const g = folk(K, E, 0.17, 0.09, -2.0, cloth(3, 1), { L: [-0.04, 0.11, 0.04], R: [0.04, 0.16, 0.08], work: { s: 1, amp: 0.2, freq: 1.6, tool: (h, q) => h.tube([q[0], q[1], q[2]], [q[0], q[1] + 0.02, q[2] + 0.04], 0.003, P0.postD, false, 3) } }); void g; folk(K, E, -0.17, 0.12, 2.2, cloth(3, 4), { L: [-0.07, 0.17, 0.04], R: [0.07, 0.17, 0.04], work: { s: -1, amp: 0.4, freq: 1.5 } }); }
  // le brigadier de garde, à la porte, note tout sauf ce qu'il voit ; le banc, l'affiche, le mât
  { const g = folk(K, f, -0.12, -0.32, 0.5, NAVY, { y: 0.055, legs: 0xe8e0cc, L: [-0.02, 0.165, 0.05], R: [0.022, 0.175, 0.05], work: { s: 1, amp: 0.12, freq: 3 } }); kepi(g, 0.055); g.box(0.04, 0.05, 0.006, -0.012, 0.16, 0.058, 0xf8f0dc); }
  colors(f, 0.2, -0.42, 0.62, 3); { const x = -0.68, z = -0.28; f.box(0.17, 0.012, 0.05, x, 0.11, z, 0x8a6a48); for (const s of [-1, 1]) f.box(0.012, 0.055, 0.045, x + s * 0.07, 0.055, z, 0x8a6a48); pig(f, x, 0.122, z, 0.2, 0xc88a74, 0.8); }
  // le petit mur de chaux, ses piliers et ses lanternes, la pompe à pneus, les palmiers
  { for (const [a, b] of [[-0.93, -0.3], [0.3, 0.42]]) { const w = b - a; f.shell('b', w, 0.07, 0.035, (a + b) / 2, 0, 0.92, P3.lime); f.shell('b', w, 0.012, 0.047, (a + b) / 2, 0.07, 0.92, P3.limeD); } f.shell('b', 0.035, 0.07, 1.1, -0.93, 0, 0.37, P3.lime); f.shell('b', 0.047, 0.012, 1.1, -0.93, 0.07, 0.37, P3.limeD); for (const x of [-0.28, 0.28]) { f.shell('b', 0.06, 0.2, 0.06, x, 0, 0.92, P3.lime); f.shell('b', 0.076, 0.014, 0.076, x, 0.2, 0.92, tin); f.box(0.034, 0.042, 0.034, x, 0.214, 0.92, LIT, true); f.cone(0.032, 0.026, 4, x, 0.256, 0.92, BLACK); }
    f.wall(0.012, 0.012, 0.09, 5, 0.86, 0, -0.42, BRASS); f.tube([0.82, 0.105, -0.42], [0.9, 0.105, -0.42], 0.005, P0.postD, false, 3); f.tube([0.86, 0.09, -0.42], [0.86, 0.105, -0.42], 0.004, P3.iron, false, 3); f.add(new THREE.TorusGeometry(0.06, 0.009, 3, 9).rotateX(PI / 2 - 0.2), 0.84, 0.014, -0.28, 0x2a2a2e); }
  gasLamp(f, 0.44, 0.84); gasLamp(f, -0.86, 0.72); cocotier(f, -0.86, 0.12, 0.84, 5, { ry: 0.2, crown: 0.22, leaf }); cocotier(f, 0.4, -0.88, 0.86, 7, { ry: -1.9, crown: 0.24, leaf }); fern(f, 0.92, -0.88, 0.08, 1); fern(f, -0.42, 0.8, 0.06, 2); fern(f, -0.93, -0.3, 0.05, 3); chips(f, 0.6, 0.0, 0.24, 8, 0xb0a284, 1843);
  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(BK.x, BK.z, -PI / 2); soil(q, [[0.05, 0.25, 0.7], [-0.1, -0.35, 0.6]], sand, 1841); { const x = -0.36, z = -0.6; q.shell('b', 0.86, 0.355, 0.4, x, 0, z, P3.lime); for (const s of [-1, 0, 1]) q.plate(0.13, 0.14, 0.006, x + s * 0.27, 0.1, z + 0.204, s ? P3.win : 0xffc870, true); tinRoof(q, x, 0.355, z, 0.42, 0.26, 0.2, tin, { far: true }); facet(q, [[x - 0.48, 0.27, z + 0.38], [x + 0.48, 0.27, z + 0.38], [x + 0.46, 0.35, z + 0.2], [x - 0.46, 0.35, z + 0.2]], dark(tin, 0.88), true); for (const s of [-1, 1]) q.wall(0.014, 0.014, 0.28, 3, x + s * 0.44, 0, z + 0.35, 0xf4f0e6); q.box(0.14, 0.12, 0.14, x, 0.52, z, P3.lime); q.cone(0.12, 0.08, 4, x, 0.63, z, tin); q.box(0.036, 0.05, 0.036, x, 0.69, z, 0x7a9ae8, 'neon'); }
  sixSeater(Q, frame, true); for (const x of SEATS) Q.shell('b', 0.05, 0.17, 0.05, x, 0.14, 0, NAVY); Q.shell('b', 0.05, 0.15, 0.05, -0.635, 0.16, 0, 0xf0ece0); Q.box(0.06, 0.07, 0.06, -0.58, 0.2, 0, 0xb89a6a); Q.box(0.035, 0.045, 0.035, 0.66, 0.16, 0, LIT, true); post(q, 0.66, -0.76, cloth(3, 3)); post(q, 0.84, 0.78, NAVY); { const E = q.sub(-0.58, 0.36, 0.35); E.box(0.19, 0.24, 0.02, 0, 0.05, 0.014, 0xf8f2e2); post(E, 0.17, 0.09, cloth(3, 1)); post(E, -0.17, 0.12, cloth(3, 4)); }
  q.shell('b', 0.63, 0.08, 0.04, -0.615, 0, 0.92, P3.lime); q.shell('b', 0.04, 0.08, 1.1, -0.93, 0, 0.37, P3.lime); for (const x of [-0.28, 0.28]) { q.shell('b', 0.06, 0.21, 0.06, x, 0, 0.92, P3.lime); q.box(0.034, 0.05, 0.034, x, 0.21, 0.92, LIT, true); } cocotier(q, -0.84, 0.12, 0.84, 5, { ry: 0.2, crown: 0.17, leaf, far: true }); cocotier(q, 0.4, -0.86, 0.86, 7, { ry: -1.9, crown: 0.17, leaf, far: true });
}

export const MODELS: MahinaMaquettes = { police: { size: 2, ages: { 1: longSpear, 2: snares, 3: brigade, 5: hermit } } };
