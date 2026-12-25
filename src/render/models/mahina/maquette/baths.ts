import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { H, Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { bather, buoy, swimmer } from '../../../watertower';
import { P0, P1, P2, P3, P5, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, clawSail, cocotier, coconutCrab, facet, fern, frond, gourd, hen, log, nacreShell, pod, smokeAt, soil, soup, stone, tapaBand, tinRoof, torch, up } from '../pieces';
import { BLACK, LIT, gasLamp, half, kid, lamp5, rope, still } from './frontForge';
import { snake } from './fire';
import { fish, pond } from './pier';
import { dot, elder, greatTree, sitDog, tern } from './temple';
import { tilted } from '../../../stable';
import { foam, pool, sheet, spout } from './well';

/**
 * Les bains des Mahina (2 × 2) façon maquette. On s'y prélasse. L'âge 4 est le modèle commun.
 * - Âge 1 (lot 13h, 25 déc. 2026), la cascade de fleurs : du haut des orgues de basalte, la famille secoue le frangipanier et vide
 *   ses paniers dans la source. L'eau tombe en pétales roses, blancs et or, un bassin par couleur. En bas, un tas de pétales a deux yeux.
 * - Âge 2, la pirogue-baignoire : après six mois en mer à écoper, l'équipage a rempli la grande pirogue d'eau chaude et s'est assis
 *   dedans, chacun à son banc. Un seul écope encore, par habitude.
 * - Âge 3, les cabines qui nagent : le catalogue d'Europe dit qu'on ne doit pas être vu au bain, alors on se baigne dans sa cabine.
 *   Au milieu, un vieux en pagne fait la planche.
 *
 * Les bains du futur (lot 12f, 24 déc. 2026), âge 5 : la pieuvre masseuse.
 * Une pieuvre géante tient les bains à elle seule : huit bras, huit choses à la fois. Elle masse, elle lave les cheveux, elle
 * rince, elle sert, elle évente, elle tient par le pied un client chatouilleux (`sway`), elle vernit des ongles, et de son
 * huitième bras elle boit son thé. Un neuvième client attend, son ticket à la main. À ses pieds, une vraie petite pieuvre
 * l'imite et masse un crabe
 */
const PI = Math.PI, SK = [0xf0c8a4, 0xd8a078, 0xa87048, 0x7a5038], TOWEL = 0xfaf6ee;

/**
 * Bras de pieuvre le long d'une ligne de points, de plus en plus fin, le bout enroulé ou non ; les ventouses claires sont du côté
 * `under` (une direction). `n` : tronçons par intervalle
 */
function arm(f: Lean, pts: V3[], r0: number, r1: number, c: number, pale: number, o: { seg?: number; n?: number; under?: V3 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'centripetal'), N = (pts.length - 1) * (o.n ?? 3), seg = o.seg ?? 5, un = new THREE.Vector3(...(o.under ?? [0, -1, 0])).normalize(), A: number[] = [], B: number[] = [];
  const rings: V3[][] = []; for (let i = 0; i <= N; i++) { const t = i / N, q = curve.getPoint(t), d = curve.getTangent(t), a = un.clone().addScaledVector(d, -un.dot(d)); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); const b = new THREE.Vector3().crossVectors(d, a), r = r0 + (r1 - r0) * Math.pow(t, 0.8); rings.push(Array.from({ length: seg }, (_, j): V3 => { const w = ((j - 0.5) / seg) * PI * 2, u = q.clone().addScaledVector(a, Math.cos(w) * r).addScaledVector(b, Math.sin(w) * r); return [u.x, Math.max(0.002, u.y), u.z]; })); }
  for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) { const a = rings[i][j], b = rings[i][(j + 1) % seg], d = rings[i + 1][j], e = rings[i + 1][(j + 1) % seg]; (j === 0 ? B : A).push(...a, ...b, ...d, ...b, ...e, ...d); }
  soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, pale, true);
}

/** Serviette pliée, ou en turban */
const towels = (g: Lean, x: number, y: number, z: number, n: number) => { for (let i = 0; i < n; i++) g.box(0.075 - (i % 2) * 0.006, 0.016, 0.05, x, y + i * 0.017, z, [TOWEL, 0xe8c4c0, 0xc8d4e0][i % 3], false, 0, (i % 3) * 0.08); };

function octopus(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), body = [0xb8708e, 0xa86a9c, 0xc87a6e][v], bodyD = dark(body, 0.82), pale = [0xf0ccd0, 0xe8cce4, 0xf4d4c4][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], WATER = 0x5a92a8, OX = 0, OZ = -0.16;
  soil(f, [[0, -0.1, 0.72], [-0.5, 0.5, 0.42], [0.5, 0.5, 0.42]], 0xd8d0cc, 1901);
  // le grand bassin rond, sa margelle de nacre, son liseré, deux marches vers la rue
  pod(f, OX, 0, OZ, 0, [[0.56, 0], [0.55, 0.075], [0.485, 0.08], [0.48, 0.03]], P5.shell, { segs: 11 }); pod(f, OX, 0.03, OZ, 0, [[0.562, 0], [0.56, 0.012]], P5.neon, { segs: 11, glow: 'neon' }); pool(f, OX, 0.058, OZ, 0.49, 22, WATER); f.box(0.24, 0.05, 0.07, OX, 0, OZ + 0.585, P5.shellD); f.box(0.3, 0.025, 0.07, OX, 0, OZ + 0.65, P5.shell);
  for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.4; foam(f, OX + Math.sin(a) * 0.25, 0.058, OZ + Math.cos(a) * 0.25, 0.05, WATER); }

  // des bougies dans des coquilles, qui flottent en rond
  for (let k = 0; k < 9; k++) { const a = k * 0.698 + 0.15, x = OX + Math.sin(a) * 0.425, z = OZ + Math.cos(a) * 0.425; f.add(new THREE.ConeGeometry(0.021, 0.02, 6).rotateX(PI), x, 0.064, z, TOWEL); f.add(new THREE.OctahedronGeometry(0.0105).scale(1, 1.6, 1), x, 0.088, z, 0xffc060, true); }

  // la pieuvre : le manteau penché en arrière, son turban de serviette, les yeux mi-clos, les joues, le siphon
  { const g = f.sub(OX, OZ, 0.05), n = 10, prof: [number, number, number][] = [[0.2, 0.04, 0.02], [0.17, 0.2, 0.0], [0.2, 0.32, -0.02], [0.262, 0.47, -0.05], [0.27, 0.62, -0.09], [0.21, 0.76, -0.13], [0.11, 0.84, -0.155], [0, 0.865, -0.16]], A: number[] = [], B: number[] = [], C: number[] = [];
    const at = (i: number, j: number): V3 => { const [r, y, z] = prof[i], a = (j / n) * PI * 2 + 0.314; return [Math.sin(a) * r, y, z + Math.cos(a) * r * 0.94]; };
    for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < n; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1); (i < 2 ? C : (i + j) % 3 ? A : B).push(...a, ...b, ...c, ...b, ...d, ...c); }
    soup(g, A, 0, 0, 0, body); soup(g, B, 0, 0, 0, dark(body, 1.1)); soup(g, C, 0, 0, 0, bodyD);
    for (const [a, y, r] of [[0.9, 0.66, 0.02], [1.25, 0.58, 0.026], [-1.0, 0.62, 0.024], [-1.4, 0.52, 0.018], [2.4, 0.6, 0.03], [3.3, 0.55, 0.024], [-2.4, 0.64, 0.028]] as V3[]) { const q = 0.268; g.add(new THREE.CircleGeometry(r, 6), Math.sin(a) * q, y, -0.085 + Math.cos(a) * q * 0.95, pale, true, 0, 0, a); }
    for (const s of [-1, 1]) { const e: V3 = [s * 0.115, 0.4, 0.165]; g.ball(0.062, ...e, body, false, 1, 1, 0.9); g.add(new THREE.IcosahedronGeometry(0.048, 1), e[0] + s * 0.006, e[1] + 0.0, e[2] + 0.024, 0xfaf4e4); g.box(0.05, 0.014, 0.006, e[0] + s * 0.006, e[1] - 0.012, e[2] + 0.07, 0x241a2a); g.add(new THREE.SphereGeometry(0.054, 7, 3, 0, PI * 2, 0, PI / 2).rotateX(0.28), e[0] + s * 0.006, e[1] + 0.003, e[2] + 0.025, bodyD); g.add(new THREE.CircleGeometry(0.022, 7), s * 0.155, 0.31, 0.142, 0xe08a8a, false, 0, 0, s * 0.6); }
    { const q: V3[] = [[-0.05, 0.3, 0.178], [-0.02, 0.284, 0.185], [0.02, 0.284, 0.185], [0.05, 0.3, 0.178]]; for (let i = 0; i < 3; i++) g.tube(q[i], q[i + 1], 0.006, 0x5a2a3e, false, 3); }
    // le turban
    for (const [r, y, z, t, c] of [[0.215, 0.72, -0.12, 0.034, TOWEL], [0.175, 0.775, -0.135, 0.034, dark(TOWEL, 0.93)], [0.12, 0.825, -0.15, 0.036, TOWEL]] as [number, number, number, number, number][]) g.add(new THREE.TorusGeometry(r, t, 5, 11).rotateX(PI / 2 - 0.22), 0, y, z, c); g.add(new THREE.IcosahedronGeometry(0.075, 0).scale(1, 0.8, 1), 0.02, 0.88, -0.14, TOWEL); g.tube([0.07, 0.85, -0.1], [0.14, 0.93, -0.06], 0.026, TOWEL, false, 5); }

  // un : le massage sur la table, deux coups de coude de pieuvre dans le dos
  { const x = -0.7, z = 0.26, g = f.sub(x, z, 0.5); g.box(0.32, 0.018, 0.13, 0, 0.09, 0, TOWEL); g.box(0.3, 0.01, 0.11, 0, 0.08, 0, P5.glulam); for (const s of [-1, 1]) for (const t of [-1, 1]) g.tube([s * 0.13, 0, t * 0.045], [s * 0.11, 0.085, t * 0.04], 0.007, P5.glulamD, false, 4); const y = 0.108; g.box(0.085, 0.032, 0.056, 0.02, y, 0, SK[2]); g.box(0.045, 0.036, 0.06, -0.045, y, 0, 0xe8c4c0); for (const s of [-1, 1]) { g.tube([-0.06, y + 0.012, s * 0.016], [-0.145, y + 0.01, s * 0.02], 0.0125, SK[2], false, 4); g.tube([0.05, y + 0.016, s * 0.03], [0.085, y - 0.05, s * 0.056], 0.0095, SK[2], false, 4); } g.box(0.034, 0.03, 0.034, 0.082, y + 0.002, 0, SK[2]); g.box(0.026, 0.034, 0.037, 0.09, y + 0.004, 0, 0x2a221e); g.box(0.012, 0.004, 0.003, 0.082, y + 0.012, 0.0185, 0xfaf6ee);
    const t = g.w(0.02, 0.15, 0.0); arm(f, [[OX - 0.14, 0.16, OZ + 0.1], [-0.36, 0.34, 0.06], [-0.58, 0.36, 0.17], [t[0] - 0.005, 0.24, t[2] - 0.02], [t[0], 0.152, t[2]], [t[0] + 0.05, 0.15, t[2] + 0.012]], 0.066, 0.019, body, pale); }
  // deux : le shampoing, une montagne de mousse
  { const x = -0.38, z = 0.62, g = f.sub(x, z, 0.15); g.cyl(0.042, 0.034, 0.06, 8, 0, 0, 0, P5.weave); folk(K, g, 0, 0, 0, SK[1], { sit: true, y: 0.06, skin: SK[1], legs: SK[1], L: [-0.03, 0.085, 0.055], R: [0.03, 0.085, 0.055] }); g.shell('b', 0.062, 0.03, 0.066, 0, 0.056, 0.016, 0xc8d4e0); for (const [a, b, c, r] of [[0, 0.2, 0, 0.036], [-0.03, 0.185, 0.008, 0.024], [0.03, 0.19, -0.004, 0.026], [0.006, 0.238, 0.004, 0.026], [-0.008, 0.268, 0, 0.017], [0.012, 0.176, 0.024, 0.016]]) g.add(new THREE.IcosahedronGeometry(r, 0), a, b, c, 0xffffff); for (const [a, b, c, r] of [[-0.075, 0.24, 0.02, 0.011], [0.08, 0.29, 0.0, 0.014], [0.04, 0.34, 0.02, 0.009]]) g.add(new THREE.OctahedronGeometry(r), a, b, c, 0xdceef4);
    arm(f, [[OX - 0.07, 0.15, OZ + 0.15], [-0.2, 0.3, 0.2], [-0.3, 0.44, 0.42], [-0.37, 0.4, 0.58], [x + 0.045, 0.27, z - 0.02], [x + 0.03, 0.225, z + 0.045]], 0.062, 0.017, body, pale); }
  // trois : le rinçage, un seau d'eau bien froide
  { const x = 0.34, z = 0.64, g = f.sub(x, z, -0.2); g.cyl(0.085, 0.09, 0.014, 10, 0, 0, 0, P5.shellD); bather(K, g, 0, 0, 0, SK[0], 0x4a78a0, { y: 0.014, L: [-0.055, 0.215, 0.02], R: [0.055, 0.215, 0.02] }); const b: V3 = [x - 0.045, 0.46, z - 0.05], h = up(f, b[1]).sub(b[0], b[2], 0.4); h.add(new THREE.CylinderGeometry(0.055, 0.04, 0.085, 9, 1, true).rotateZ(-1.95), 0, 0, 0, 0xc89a5e); h.add(new THREE.CylinderGeometry(0.055, 0.04, 0.085, 9, 1, true).scale(-1, 1, 1).rotateZ(-1.95), 0, 0, 0, 0x7a5a34); h.add(new THREE.CircleGeometry(0.04, 9).rotateX(PI / 2).rotateZ(-1.95).translate(-0.04, 0.016, 0), 0, 0, 0, 0xc89a5e); spout(f, [b[0] + 0.045, b[1] - 0.02, b[2] + 0.015], [x, 0.215, z], 0.0, 0.021, 4, 6); foam(f, x, 0.216, z, 0.05, 0xb8d8e4); pool(f, x, 0.015, z, 0.12, 9, 0x9ab8c0, 0.03);
    arm(f, [[OX + 0.07, 0.15, OZ + 0.15], [0.14, 0.34, 0.22], [0.18, 0.54, 0.42], [0.26, 0.56, 0.56], [b[0] - 0.02, b[1] + 0.055, b[2] - 0.005], [b[0] - 0.045, b[1] - 0.02, b[2] + 0.02]], 0.062, 0.017, body, pale); }
  // quatre : les pieds en l'air, celui qui craint les chatouilles
  { const T: V3 = [0.72, 0.7, 0.14], pv = f.w(...T), S = f.on(K.sway(pv, [0.5, 0, 0.8], 0.2, 1.3), pv), g = S.sub(T[0], T[2], 0.2); // la tête en bas, tenu par la cheville
    g.tube([0, 0.7, 0], [0.002, 0.585, 0], 0.012, SK[3], false, 4); g.tube([0.02, 0.59, 0], [0.07, 0.64, 0.03], 0.012, SK[3], false, 4); g.box(0.034, 0.012, 0.018, 0.085, 0.64, 0.036, SK[3]); g.box(0.058, 0.034, 0.04, 0.008, 0.555, 0, 0xe0b040); g.box(0.054, 0.056, 0.035, 0.008, 0.5, 0, SK[3]); g.box(0.032, 0.034, 0.032, 0.01, 0.462, 0, SK[3]); g.box(0.035, 0.014, 0.035, 0.01, 0.45, 0, 0x2a221e); g.box(0.018, 0.008, 0.003, 0.01, 0.482, 0.017, 0x5a1a1a); for (const s of [-1, 1]) g.tube([0.008 + s * 0.032, 0.512, 0], [0.01 + s * 0.08, 0.44 + (s > 0 ? 0.02 : 0), 0.02], 0.0098, SK[3], false, 4);
    arm(f, [[OX + 0.14, 0.17, OZ + 0.1], [0.34, 0.38, 0.02], [0.5, 0.68, 0.04], [0.64, 0.8, 0.1], [0.742, 0.745, 0.15], [0.715, 0.692, 0.17], [0.69, 0.71, 0.125]], 0.066, 0.017, body, pale); folk(K, f, 0.84, 0.32, -2.3, SK[1], { skin: SK[1], legs: SK[1], skirt: TOWEL, L: [-0.02, 0.165, 0.035], R: [0.05, 0.2, 0.06] }); }
  // cinq : le plateau, au ras de l'eau, pour ceux qui trempent
  { const T: V3 = [0.3, 0.15, 0.06]; arm(f, [[OX + 0.17, 0.12, OZ + 0.03], [0.27, 0.22, -0.1], [0.34, 0.24, -0.03], [0.32, 0.16, 0.05], [0.28, 0.135, 0.07]], 0.058, 0.02, body, pale, { n: 3 }); f.cyl(0.082, 0.07, 0.01, 11, T[0], T[1], T[2], P5.glulam); half(f, T[0] - 0.03, T[1] + 0.01, T[2] + 0.02, 1.15); half(f, T[0] + 0.03, T[1] + 0.01, T[2] - 0.005, 1.15); f.tube([T[0] - 0.03, T[1] + 0.02, T[2] + 0.02], [T[0] - 0.015, T[1] + 0.055, T[2] + 0.02], 0.003, 0xe05a4a, false, 3); f.ball(0.015, T[0] - 0.005, T[1] + 0.024, T[2] - 0.04, 0xe0a03a); swimmer(f, 0.17, 0.066, 0.18, 0.9, SK[1], 0xe0b040, 1); swimmer(f, -0.17, 0.066, 0.2, -0.3, SK[2], 0xd8643a); f.box(0.05, 0.004, 0.034, -0.155, 0.1, 0.235, 0xf4f0e6, false, 0, -0.3); swimmer(f, -0.36, 0.066, -0.28, -1.4, SK[0], 0x4a78a0); }
  // six : l'éventail de palme, sur celle qui dort dans son transat
  { const x = 0.68, z = -0.42, g = f.sub(x, z, -0.5); g.box(0.09, 0.012, 0.2, 0, 0.05, 0.02, 0xe8c4c0); g.add(new THREE.BoxGeometry(0.09, 0.012, 0.13).rotateX(0.85), 0, 0.1, -0.115, 0xe8c4c0); for (const s of [-1, 1]) { g.tube([s * 0.045, 0.05, 0.12], [s * 0.045, 0, 0.1], 0.006, P5.glulam, false, 4); g.tube([s * 0.045, 0.05, -0.06], [s * 0.045, 0, -0.1], 0.006, P5.glulam, false, 4); } g.add(new THREE.BoxGeometry(0.054, 0.03, 0.075).rotateX(0.85), 0, 0.12, -0.105, 0x5a8a6a); g.box(0.034, 0.034, 0.034, 0, 0.158, -0.155, SK[2]); g.box(0.037, 0.03, 0.014, 0, 0.165, -0.174, 0x2a221e); for (const s of [-1, 1]) { g.tube([s * 0.014, 0.075, -0.06], [s * 0.016, 0.068, 0.1], 0.0125, SK[2], false, 4); g.cyl(0.0095, 0.0095, 0.004, 6, s * 0.0095, 0.182, -0.137, 0x9ac060); }
    const T = f.w(0.56, 0.42, -0.36), e: V3 = [T[0] - f.x0, 0.42, T[2] - f.z0]; arm(f, [[OX + 0.15, 0.14, OZ - 0.08], [0.32, 0.28, -0.3], [0.42, 0.46, -0.36], [0.5, 0.48, -0.36], e], 0.062, 0.019, body, pale); f.tube([e[0] - 0.02, 0.425, e[2]], [e[0] + 0.05, 0.43, e[2] - 0.01], 0.007, P0.bamboo, false, 4); for (const [r, l] of [[-0.5, 0.17], [0, 0.2], [0.5, 0.17]]) { const q = up(f.sub(e[0] + 0.05, e[2] - 0.01, r), 0.43); facet(q, [[0, 0, 0], [l * 0.45, 0.012, 0.034], [l, -0.02, 0], [l * 0.45, 0.012, -0.034]], r ? leaf : dark(leaf, 0.85), true); } }
  // sept : le vernis, orteil par orteil ; la grand-mère lit
  { const x = -0.7, z = -0.34, g = f.sub(x, z, 0.75); g.cyl(0.05, 0.04, 0.062, 8, 0, 0, 0, P5.weave); g.box(0.09, 0.14, 0.016, 0, 0.03, -0.045, P5.weave); folk(K, g, 0, 0, 0, 0x8a6ab0, { sit: true, y: 0.062, hair: 0xe8e4dc, L: [-0.034, 0.14, 0.055], R: [0.034, 0.14, 0.055] }); g.box(0.1, 0.066, 0.004, 0, 0.12, 0.062, 0xf4f0e6); g.tube([0, 0.07, 0.03], [0, 0.066, 0.13], 0.013, SK[1], false, 4); g.box(0.02, 0.032, 0.012, 0, 0.055, 0.135, SK[1]); g.cyl(0.03, 0.026, 0.055, 7, 0, 0, 0.12, P5.shell);
    const t = g.w(0.02, 0.09, 0.16), T: V3 = [t[0] - f.x0, 0.09, t[2] - f.z0]; arm(f, [[OX - 0.17, 0.13, OZ - 0.02], [-0.32, 0.27, -0.14], [-0.44, 0.27, -0.18], [T[0] + 0.06, 0.18, T[2] + 0.02], [T[0] + 0.025, 0.12, T[2] + 0.01]], 0.058, 0.017, body, pale); f.tube([T[0] + 0.04, 0.125, T[2] + 0.02], [T[0] - 0.008, 0.078, T[2] - 0.008], 0.004, BLACK, false, 3); f.ball(0.008, T[0] - 0.01, 0.076, T[2] - 0.01, 0xd8304a); f.cyl(0.013, 0.015, 0.024, 6, T[0] + 0.05, 0, T[2] + 0.06, 0xd8304a); }
  // huit : et une tasse de thé pour elle
  { arm(f, [[OX - 0.13, 0.14, OZ - 0.13], [-0.3, 0.24, -0.36], [-0.36, 0.44, -0.34], [-0.28, 0.53, -0.14], [-0.2, 0.47, 0.04], [-0.165, 0.42, 0.06]], 0.06, 0.018, body, pale, { n: 3 }); const T: V3 = [-0.15, 0.42, 0.075]; f.cup(0.034, 0.022, 0.034, 8, T[0], T[1], T[2], P5.shell); f.add(new THREE.CircleGeometry(0.029, 8).rotateX(-PI / 2), T[0], T[1] + 0.0345, T[2], 0x9a6a34); f.cyl(0.044, 0.03, 0.006, 9, T[0], T[1] - 0.006, T[2], P5.shellD); }

  // celui qui attend son tour, son ticket à la main, et les tickets déjà pris ; la vraie petite pieuvre et son crabe
  { const g = folk(K, f, 0.06, 0.8, PI, SK[0], { skin: SK[0], legs: SK[0], skirt: 0xc8d4e0, L: [-0.05, 0.1, 0.03], R: [0.04, 0.215, 0.05] }); g.box(0.03, 0.04, 0.003, 0.04, 0.215, 0.054, 0xf0c848); g.box(0.034, 0.02, 0.036, 0, 0.187, 0, TOWEL); }
  { const g = f.sub(-0.1, 0.86, 0.5); g.cup(0.075, 0.06, 0.05, 10, 0, 0, 0, 0xc89a5e); pool(g, 0, 0.0505, 0, 0.068, 9, WATER); const h = up(g, 0.045); h.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1, 1.25, 1), 0, 0.045, -0.004, body); for (const s of [-1, 1]) { h.ball(0.008, s * 0.013, 0.038, 0.025, 0xfaf4e4); h.box(0.007, 0.003, 0.003, s * 0.013, 0.037, 0.033, 0x241a2a); } h.box(0.036, 0.012, 0.036, 0, 0.076, -0.004, TOWEL); for (let k = 0; k < 6; k++) { const a = -1.0 + k * 0.4; h.tube([Math.sin(a) * 0.022, 0.018, Math.cos(a) * 0.022], [Math.sin(a) * 0.08, 0.012 + (k % 2) * 0.012, Math.cos(a) * 0.08], 0.0065, body, false, 3); } coconutCrab(g, 0.0, 0.12, 0, 0xd87a4a); }

  // les vestiaires : trois coquilles au fond, leurs portes de toile ; les serviettes, les sandales, la vapeur
  for (const [x, z, a, c] of [[-0.44, -0.82, 0.3, 0xd8643a], [0, -0.88, 0, 0xe0b040], [0.44, -0.82, -0.3, 0x4a78a0]] as [number, number, number, number][]) { const g = f.sub(x, z, a); nacreShell(g, 0, 0, 0, 0.06, 0.13, 0.3, { win: true, segs: 5 }); g.box(0.12, 0.2, 0.02, 0, 0, 0.115, P5.shellD); g.plate(0.09, 0.17, 0.006, 0, 0.012, 0.124, c); for (let i = -1; i < 2; i++) g.plate(0.012, 0.17, 0.003, i * 0.03, 0.012, 0.1285, dark(c, 1.25)); g.box(0.05, 0.014, 0.014, 0, 0.215, 0.12, P5.neon2, 'neon'); }
  { const g = f.sub(0.8, 0.72, -0.7); for (const s of [-1, 1]) g.box(0.012, 0.16, 0.06, s * 0.1, 0, 0, P5.glulam); for (const y of [0.02, 0.08, 0.14]) { g.box(0.2, 0.008, 0.06, 0, y, 0, P5.glulamD); if (y < 0.13) { towels(g, -0.045, y + 0.008, 0, 3); towels(g, 0.045, y + 0.008, 0, 2); } } g.box(0.03, 0.04, 0.03, 0.05, 0.148, 0, 0x9ac0a0); g.box(0.022, 0.03, 0.022, 0.01, 0.148, 0.008, 0xe08a8a); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) f.box(0.013, 0.006, 0.032, 0.24 + i * 0.06 + s * 0.011, 0, 0.88, [0xc84a3a, 0x4a78a0, 0xe0b04a, 0x5f8a4a][i]);
  smokeAt(K, f, 0.3, 0.1, -0.38, 1); smokeAt(K, f, -0.34, 0.1, -0.44, 1);
  { const g = kid(K, f, -0.72, 0.72, 0.9, SK[1], { skin: SK[1], legs: SK[1], step: 0.05, L: [-0.06, 0.18, 0.03], R: [0.06, 0.18, 0.03] }); g.shell('b', 0.06, 0.03, 0.041, 0, 0.055, 0, 0xe0b040); }

  // les cocotiers, les fougères, les galets, les lampes
  cocotier(f, -0.86, -0.68, 0.84, 1905, { lean: 0.09, ry: 0.4, leaf }); cocotier(f, 0.88, -0.72, 0.76, 1907, { lean: 0.07, ry: 2.6, leaf, crown: 0.22 }); fern(f, -0.9, -0.1, 0.1, 1909, leaf); fern(f, 0.92, -0.14, 0.09, 1911, leaf); fern(f, -0.24, -0.92, 0.08, 1913, leaf); fern(f, 0.24, -0.92, 0.08, 1915, leaf); frond(f, -0.9, 0.01, 0.5, 0.2, 1.2);
  for (const [x, z, r] of [[-0.5, -0.56, 0.05], [0.52, -0.62, 0.05], [0.58, 0.44, 0.04], [-0.55, 0.46, 0.04]]) stone(f, x, 0, z, r, P0.basaltL, x * 90, 0.6);
  lamp5(f, -0.9, 0.86, 0.34); lamp5(f, 0.58, 0.88, 0.34); lamp5(f, -0.5, -0.62, 0.3);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0, 0.05, 0.74]], 0xd8d0cc, 1901); pod(Q, OX, 0, OZ, 0, [[0.56, 0], [0.55, 0.075]], P5.shell, { segs: 6 }); Q.add(new THREE.CircleGeometry(0.55, 12).rotateX(-PI / 2), OX, 0.074, OZ, 0x6aa0b4);
  { const g = Q.sub(OX, OZ, 0.05); pod(g, 0, 0, -0.05, 0, [[0.2, 0.05], [0.18, 0.28], [0.27, 0.55], [0.21, 0.74]], body, { segs: 4 }); pod(g, 0, 0, -0.12, 0, [[0.24, 0.7], [0.2, 0.82], [0.07, 0.94]], TOWEL, { segs: 3, cap: true }); for (const s of [-1, 1]) { g.add(new THREE.OctahedronGeometry(0.066), s * 0.12, 0.4, 0.18, 0xfaf4e4); g.box(0.06, 0.02, 0.01, s * 0.12, 0.385, 0.23, 0x241a2a); } }
  const thin = (pts: V3[], r: number) => arm(Q, pts, r, r * 0.4, body, pale, { seg: 3, n: 1 });
  thin([[-0.14, 0.16, -0.06], [-0.36, 0.34, 0.06], [-0.58, 0.36, 0.17], [-0.7, 0.16, 0.25]], 0.062); thin([[-0.07, 0.15, 0], [-0.2, 0.3, 0.2], [-0.33, 0.44, 0.48], [-0.36, 0.24, 0.62]], 0.058); thin([[0.07, 0.15, 0], [0.14, 0.34, 0.22], [0.2, 0.55, 0.46], [0.3, 0.46, 0.6]], 0.058); thin([[0.14, 0.17, -0.06], [0.34, 0.38, 0.02], [0.5, 0.68, 0.04], [0.72, 0.72, 0.14]], 0.062); thin([[0.15, 0.14, -0.24], [0.34, 0.3, -0.32], [0.56, 0.43, -0.36]], 0.056); thin([[-0.17, 0.13, -0.18], [-0.4, 0.28, -0.17], [-0.58, 0.1, -0.24]], 0.056); thin([[-0.13, 0.14, -0.29], [-0.36, 0.42, -0.34], [-0.15, 0.42, 0.06]], 0.056);
  { const g = Q.sub(-0.7, 0.26, 0.5); g.box(0.32, 0.03, 0.13, 0, 0.08, 0, TOWEL); g.box(0.22, 0.035, 0.05, -0.02, 0.11, 0, SK[2]); } for (const [x, z, h, c] of [[-0.38, 0.62, 0.2, SK[1]], [0.34, 0.64, 0.19, SK[0]], [0.84, 0.32, 0.19, TOWEL], [0.06, 0.8, 0.19, 0xc8d4e0], [-0.7, -0.34, 0.19, 0x8a6ab0], [-0.72, 0.72, 0.14, SK[1]]]) Q.shell('b', 0.06, h, 0.045, x, 0, z, c); Q.add(new THREE.OctahedronGeometry(0.055), -0.38, 0.22, 0.62, 0xffffff); Q.box(0.12, 0.09, 0.09, 0.29, 0.42, 0.59, 0xc89a5e); { const g = Q.sub(0.68, -0.42, -0.5); g.box(0.09, 0.05, 0.3, 0, 0.03, 0, 0xe8c4c0); }
  for (const [x, z, a, c] of [[-0.44, -0.82, 0.3, 0xd8643a], [0, -0.86, 0, 0xe0b040], [0.44, -0.82, -0.3, 0x4a78a0]] as [number, number, number, number][]) { const g = Q.sub(x, z, a); pod(g, 0, 0, 0, 0.04, [[0.12, 0], [0.13, 0.15], [0, 0.3]], P5.shell, { segs: 2 }); g.plate(0.1, 0.18, 0.006, 0, 0, 0.128, c); }
  cocotier(Q, -0.84, -0.68, 0.84, 1905, { lean: 0.09, ry: 0.4, leaf, far: true, crown: 0.17 }); cocotier(Q, 0.84, -0.72, 0.76, 1907, { lean: 0.03, ry: 2.6, leaf, crown: 0.16, far: true });
}

// ---------- Le Temps des Marae : la cascade de fleurs ----------

/** Les trois eaux : leurs pétales, l'eau du bassin, où elle tombe (x, y, z) et le rayon du bassin */
const FLOW: { c: number[]; w: number; at: V3; r: number }[] = [
  { c: [0xe8829c, 0xd8607e, 0xf4b0be], w: 0xc890a0, at: [-0.53, 0.2, 0.14], r: 0.27 },
  { c: [0xfaf6ea, 0xeee6d2, 0xffffff], w: 0x9fc4cc, at: [0, 0.27, 0.08], r: 0.29 },
  { c: [0xf2bc3a, 0xe8a020, 0xf8d878], w: 0xe0b860, at: [0.55, 0.17, 0.16], r: 0.27 },
];
const LIP = 1.0, Z0 = -0.6;
/** Où passe l'eau `k` à l'instant t (0 : la source, 1 : le bassin), un peu en avant de la falaise */
function fall(k: number, q: number): V3 { const t = Math.min(1, q), e = FLOW[k].at, u = Math.max(0, (t - 0.22) / 0.78), x0 = (k - 1) * 0.17, z = Z0 + (e[2] - 0.1 - Z0) * t, y = LIP - (LIP - e[1]) * (1 - Math.pow(1 - u, 1.65)); return [x0 + (e[0] - x0) * Math.pow(t, 1.25), y, z]; }
/** Des pétales à plat, éparpillés : `n` losanges dans le rond (x, z, r), à la hauteur donnée */
function petals(f: Lean, x: number, z: number, r: number, n: number, seed: number, cols: number[], y: number | ((x: number, z: number) => number) = 0.004, s = 0.017) {
  const B = cols.map((): number[] => []); for (let i = 0; i < n; i++) { const a = H(i, seed) * 6.28, d = Math.sqrt(H(i, seed + 1)) * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.max(Math.abs(px), Math.abs(pz)) > 0.98) continue; const py = (typeof y === 'number' ? y : y(px, pz)) + H(i, seed + 2) * 0.004, w = H(i, seed + 3) * 6.28, q = s * (0.75 + H(i, seed + 4) * 0.6), ux = Math.cos(w) * q, uz = Math.sin(w) * q, l = 0.004; B[i % cols.length].push(px - ux, py, pz - uz, px - uz * 0.55, py + l, pz + ux * 0.55, px + ux, py + l, pz + uz, px - ux, py, pz - uz, px + ux, py + l, pz + uz, px + uz * 0.55, py, pz - ux * 0.55); }
  B.forEach((b, i) => soup(f, b, 0, 0, 0, cols[i]));
}
/** Un ruban de pétales qui tombe : `n` rangs de `m` écailles qui se recouvrent, les bords déchirés, et ce qui s'envole à côté */
function petalFall(f: Lean, k: number, n: number, m: number, w0: number, w1: number, loose: number) {
  const { c } = FLOW[k], B = c.map((): number[] => []);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const at = (t: number, u: number, lift: number): V3 => { const q = fall(k, Math.min(1, t)), w = (w0 + (w1 - w0) * t) / 2; return [q[0] + u * w, q[1] + lift, q[2] + lift * 0.7]; }, h = H(i * 9 + j, 501 + k), t0 = i / n, t1 = (i + 1.35 + h * 0.3) / n, u0 = (j / m) * 2 - 1, u1 = ((j + 1) / m) * 2 - 1, e = j === 0 ? -h * 0.18 : 0, g = j === m - 1 ? h * 0.18 : 0, a = at(t0, u0 + e, 0), b = at(t0, u1 + g, 0), d = at(t1, u0 + e, 0.018 + h * 0.012), o = at(t1, u1 + g, 0.018 + H(j * 5 + i, 507) * 0.012);
    B[Math.floor(H(i * 4 + j * 7, 503 + k) * 2.99)].push(...a, ...d, ...o, ...a, ...o, ...b);
  }
  for (let i = 0; i < loose; i++) { const t = 0.15 + H(i, 511 + k) * 0.8, q = fall(k, t), s = 0.02, x = q[0] + (H(i, 513 + k) - 0.5) * (w1 + 0.16), y = q[1] + 0.03 + H(i, 517 + k) * 0.13, z = q[2] + 0.03 + H(i, 519 + k) * 0.08, r = H(i, 521) * 3; B[i % 3].push(x - s, y, z, x, y - s * Math.cos(r), z + s * 0.6, x + s, y + s * Math.sin(r) * 0.5, z); }
  B.forEach((b, i) => soup(f, b, 0, 0, 0, c[i]));
}
/** Les orgues de basalte : la falaise suit les trois eaux, un peu dessous. `far` : trois fois moins de colonnes */
function organ(f: Lean, far = false) {
  const d = far ? 0.25 : 0.142, r = d * (far ? 0.7 : 0.578), sg = far ? 4 : 6;
  for (let j = 0; j * d * 0.87 < 0.86; j++) for (let i = -7; i <= 7; i++) {
    const x = (i + (j % 2) * 0.5) * d, z = (far ? -0.83 : -0.9) + j * d * 0.87, u = Math.abs(x), n = (i + 9) * 13 + j; if (u > 0.86 - Math.max(0, z + 0.45) * 0.55 || z > -0.06) continue;
    const ty = fall(1, Math.min(1, Math.max(0, (z + (far ? 0.16 : 0.1) - Z0) / 0.58)))[1], side = Math.max(0, u - 0.34) * 1.15, h = Math.max(0.1, ty - 0.045 - side - H(n, 531) * (u < 0.3 ? 0.02 : 0.1)), c = dark(P0.basalt, [1.0, 1.18, 0.88, 1.34][Math.floor(H(n, 533) * 4)]);
    f.wall(r, r, h, sg, x, 0, z, c); f.add(new THREE.CircleGeometry(r, sg).rotateX(-PI / 2), x, h, z, dark(c, 1.35), false, 0, 0, sg === 6 ? PI / 6 : 0);
  }
}

function flowerFall(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = still(K), leaf = [0x4f7f3c, 0x5a8a3e, 0x47753c][v], bloom = [0xe890a4, 0xf0a8b4, 0xe07c98][v], tapa = [0xe8d8b0, 0xdcc89a, 0xf0e4c4][v], red = [0xb0452e, 0xb85a2e, 0x9a4a3a][v], all = [...FLOW[0].c, ...FLOW[1].c, ...FLOW[2].c];
  soil(up(f, 0.009), [[0, 0.42, 0.6], [-0.44, 0.56, 0.46], [0.45, 0.56, 0.46]], 0xb89a70, 2901); organ(f);

  // les trois bassins de pierres noires, l'eau de la même couleur que ses pétales ; dans le troisième, on ne la voit plus
  FLOW.forEach(({ c, w, at: [x, y, z], r }, k) => {
    pod(f, x, 0, z, 0, [[r + 0.045, 0], [r + 0.03, y + 0.006], [r - 0.03, y + 0.006], [r - 0.035, y - 0.03]], dark(P0.basalt, 1.1), { segs: 7 });
    for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2 + k; stone(f, x + Math.sin(a) * (r + 0.012), y - 0.012, z + Math.cos(a) * (r + 0.012), 0.05 + H(i, 541 + k) * 0.018, dark(P0.basalt, 1.0 + H(i, 543 + k) * 0.5), 550 + i + k * 20, 0.75); }
    if (k < 2) pool(f, x, y - 0.012, z, r - 0.02, 12, w, 0.4); else f.add(new THREE.CircleGeometry(r - 0.02, 11).rotateX(-PI / 2), x, y - 0.012, z, w);
    petals(f, x, z, r - 0.06, [44, 40, 95][k], 561 + k * 7, c, y - 0.006, 0.021);
  });
  for (let k = 0; k < 3; k++) petalFall(f, k, 14, 4, 0.16, 0.25, 12);

  // en haut : le frangipanier qu'on secoue, la source, les paniers qu'on vide
  { const t = up(f, 0.92); greatTree(t, -0.34, -0.76, 0.56, 2911, bloom); petals(f, -0.34, -0.7, 0.2, 16, 591, FLOW[0].c, 0.965); folk(K, t, -0.21, -0.68, -1.9, tapa, { L: [-0.012, 0.125, 0.055], R: [0.016, 0.115, 0.055], work: { s: 1, amp: 0.3, freq: 6 } }); }
  { const t = up(f, 0.945); for (const [x, z, a, c, k] of [[0.02, -0.64, 0.1, red, 1], [0.24, -0.66, -0.25, tapa, 2]] as [number, number, number, number, number][]) { const g = folk(T, t, x, z, a, c, { long: k === 1, skirt: k === 1 ? red : undefined, L: [-0.04, 0.12, 0.06], R: [0.04, 0.12, 0.06] }); tilted(g, 0, 0.125, 0.085, PI / 2, -1.9, (q) => { q.wall(0.05, 0.036, 0.06, 7, 0, -0.03, 0, P1.mat); q.add(new THREE.CircleGeometry(0.047, 7).rotateX(-PI / 2), 0, 0.024, 0, FLOW[k].c[0]); }); petals(g, 0, 0.12, 0.04, 6, 601 + k, FLOW[k].c, 0.07); }
    basket(t, 0.38, 0, -0.62, 0.045, FLOW[2].c[0]); basket(t, 0.45, -0.06, -0.55, 0.04, FLOW[1].c[0]); carvedPost(t, 0.42, -0.06, -0.8, 0.34, 0.022, { c: 0x8a4a30 }); }
  // un petit glisse sur le ruban rose, assis dans une feuille ; sa sœur attend son tour en haut
  { const q = fall(0, 0.62); tilted(f, q[0], q[1] + 0.05, q[2] + 0.03, -PI / 2 - 0.35, -0.62, (g) => { facet(g, [[-0.09, 0.02, 0], [-0.03, 0, 0.04], [0.06, 0, 0.034], [0.11, 0.024, 0], [0.06, 0, -0.034], [-0.03, 0, -0.04]], leaf, true); kid(T, g, 0, 0, PI / 2, red, { sit: true, L: [-0.06, 0.16, 0.03], R: [0.06, 0.16, 0.03] }); }); kid(T, up(f, 0.955), -0.12, -0.57, 0.1, tapa, { L: [-0.02, 0.05, 0.05], R: [0.03, 0.05, 0.05] }); }

  // dans l'eau rose : deux amies, une fleur à l'oreille ; dans l'eau blanche : le grand-père endormi, une barbe de pétales
  { const [x, y, z] = FLOW[0].at; for (const [a, d, r0, s, up1, c] of [[1.3, 0.15, -1.6, 1, 0, 0xf2c84a], [2.6, 0.14, 1.0, 2, 1, 0xfaf6ea]] as number[][]) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; swimmer(f, X, y - 0.008, Z, r0, SK[s], 0x1e1614, up1); f.add(new THREE.OctahedronGeometry(0.014).scale(1, 0.6, 1), X + 0.018, y + 0.05, Z + 0.008, c); } }
  { const [x, y, z] = FLOW[1].at; tilted(f, x + 0.03, y + 0.004, z + 0.13, 2.3, 0.42, (g) => { g.box(0.09, 0.03, 0.056, -0.02, -0.008, 0, SK[2]); g.box(0.034, 0.034, 0.034, 0.045, 0.0, 0, SK[2]); g.box(0.012, 0.036, 0.036, 0.066, 0, 0, 0xe8e4dc); }); petals(f, x + 0.0, z + 0.12, 0.05, 9, 611, FLOW[1].c, y + 0.03, 0.018); swimmer(f, x - 0.15, y - 0.008, z + 0.09, 0.9, SK[1], 0x1e1614, 0); hen(up(f, y + 0.045), x + 0.21, z + 0.2, 2.4, 0xb8603a); }
  // dans l'eau d'or : on n'y voit plus que deux têtes et deux pieds
  { const [x, y, z] = FLOW[2].at; swimmer(f, x + 0.12, y + 0.004, z + 0.06, -0.6, SK[2], 0x1e1614, -1); swimmer(f, x - 0.08, y + 0.004, z + 0.15, 0.4, SK[3], 0x1e1614, 0); for (const s of [-1, 1]) f.box(0.018, 0.04, 0.016, x - 0.03 + s * 0.013, y - 0.004, z - 0.02, SK[1], false, 0, 0.5); }

  FLOW.slice(0, 2).forEach(({ at: [x, y, z], r }) => { for (const a of [0.1, 2.5, 4.4]) { const X = x + Math.sin(a) * (r - 0.06), Z = z + Math.cos(a) * (r - 0.06); f.cup(0.016, 0.009, 0.012, 5, X, y - 0.008, Z, 0x5a3a22); f.add(new THREE.OctahedronGeometry(0.009).scale(1, 1.7, 1), X, y + 0.016, Z, P1.fire, true); } });

  // devant : le tas de pétales qui a deux yeux, celle qui cherche partout, le petit doigt qui montre
  { const x = 0.24, z = 0.66, r = 0.155, dome = (a: number, b: number) => { const q = Math.hypot(a - x, b - z) / r; return q > 1 ? 0.004 : 0.135 * Math.sqrt(1 - q * q); }; f.add(new THREE.SphereGeometry(r, 9, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.86, 1), x, 0, z, 0xe8a0ac); petals(f, x, z, r * 0.98, 84, 621, all, (a, b) => dome(a, b) + 0.003, 0.026); petals(f, x, z, 0.24, 30, 631, all);
    const g = f.sub(x, z, 0.32); for (const s of [-1, 1]) { g.box(0.044, 0.042, 0.014, s * 0.029, 0.06, 0.127, 0x2a1c18); g.add(new THREE.CircleGeometry(0.0165, 8), s * 0.028, 0.081, 0.1355, 0xfaf8f0); g.box(0.01, 0.013, 0.002, s * 0.028 - 0.005, 0.074, 0.136, BLACK); } }
  folk(K, f, -0.06, 0.66, -1.0, red, { long: true, skirt: red, L: [-0.05, 0.1, 0.02], R: [0.02, 0.168, 0.045], look: { amp: 0.6, freq: 0.7 } }); kid(T, f, 0.45, 0.76, -1.75, tapa, { L: [-0.012, 0.13, 0.03], R: [0.03, 0.11, 0.09] });
  // le balayeur : une allée propre, longue comme son balai
  { const x = -0.42, z = 0.72, g = elder(T, f, x, z, 0.75, tapa, { L: [-0.02, 0.1, 0.06], R: [0.03, 0.08, 0.07] }); g.tube([-0.03, 0.15, 0.05], [0.03, 0.012, 0.11], 0.005, P0.bamboo, false, 4); for (let k = 0; k < 5; k++) g.tube([0.03, 0.03, 0.105], [0.0 + k * 0.016, 0.002, 0.15], 0.003, 0x9a7a3e, false, 3); petals(f, x, z - 0.02, 0.24, 42, 641, all.slice(0, 6)); for (let k = 0; k < 3; k++) stone(f, -0.66 + k * 0.05, 0, 0.92 - k * 0.02, 0.025, P0.basaltL, 647 + k); }
  petals(f, 0, 0.62, 0.62, 48, 651, all); petals(f, 0, -0.5, 0.78, 26, 657, all, (x, z) => Math.max(0.02, fall(1, Math.max(0, (z - Z0) / 0.58))[1] - Math.max(0, Math.abs(x) - 0.34) * 1.1));

  // l'abri des tapas qui sèchent, le tressage des couronnes
  { const g = f.sub(-0.8, 0.42, 1.1); for (const s of [-1, 1]) g.wall(0.012, 0.015, 0.3, 5, s * 0.17, 0, 0, P0.post); rope(g, [-0.17, 0.28, 0], [0.17, 0.28, 0], 0.02); [tapa, red, 0xf0e8d0].forEach((c, k) => { const x = -0.11 + k * 0.1; facet(g, [[x - 0.04, 0.268, 0], [x - 0.036, 0.11 + k * 0.02, 0.012], [x + 0.036, 0.1 + k * 0.02, 0.012], [x + 0.04, 0.268, 0]], c, true); if (k !== 1) facet(g, [[x - 0.036, 0.16, 0.012], [x - 0.036, 0.14, 0.013], [x + 0.036, 0.13, 0.013], [x + 0.036, 0.15, 0.012]], P2.lashRed, true); }); }
  { const g = f.sub(0.78, 0.58, -0.75); g.box(0.24, 0.005, 0.2, 0, 0.004, 0, P1.mat); folk(T, g, -0.04, -0.03, 0.2, red, { sit: true, y: 0.012, long: true, skirt: tapa, L: [-0.03, 0.05, 0.075], R: [0.03, 0.05, 0.075] }); g.add(new THREE.TorusGeometry(0.03, 0.009, 4, 8).rotateX(PI / 2.4), -0.028, 0.072, 0.06, FLOW[2].c[0]); for (let k = 0; k < 4; k++) g.add(new THREE.TorusGeometry(0.028, 0.009, 4, 7).rotateX(PI / 2), 0.075, 0.014 + k * 0.014, 0.03, [FLOW[0].c[1], 0xfaf6ea, FLOW[2].c[1], FLOW[0].c[0]][k]); basket(g, 0.06, 0.006, -0.055, 0.035, FLOW[0].c[0]); }

  // la verdure, les torches, le seul crabe rose du village
  for (const [x, z, h, s] of [[-0.86, -0.5, 0.66, 2921], [0.88, -0.42, 0.74, 2923], [0.82, -0.72, 0.56, 2925]] as [number, number, number, number][]) cocotier(f, x, z, h, s, { lean: 0.07, ry: x > 0 ? 2.8 : 0.3, leaf, crown: 0.16 });
  for (const [x, z, s] of [[-0.88, 0.0, 0.11], [-0.42, -0.97, 0.1], [0.9, 0.12, 0.11], [0.36, -0.98, 0.11], [-0.27, 0.42, 0.07], [0.29, 0.4, 0.07], [0.93, 0.88, 0.07], [-0.92, 0.86, 0.08]]) fern(f, x, z, s, 2931 + Math.round(x * 50), leaf);
  for (const [x, z] of [[-0.95, 0.62], [0.95, 0.82], [-0.92, 0.12], [0.93, 0.3]]) torch(f, x, 0, z, 0.3); coconutCrab(f, 0.62, 0.9, -2.4, FLOW[0].c[1]);

  if (!K.far) return;
  const Q = new Lean(K.far()); Q.add(new THREE.CircleGeometry(0.86, 9).rotateX(-PI / 2), 0, 0.004, 0.14, 0xb89a70); organ(Q, true);
  FLOW.forEach(({ c, w, at: [x, y, z], r }, k) => { Q.wall(r, r + 0.03, y, 8, x, 0, z, dark(P0.basalt, 1.25)); Q.add(new THREE.CircleGeometry(r, 8).rotateX(-PI / 2), x, y, z, dark(P0.basalt, 1.5)); Q.add(new THREE.CircleGeometry(r - 0.04, 8).rotateX(-PI / 2), x, y + 0.004, z, w); petals(Q, x, z, r - 0.08, 7, 561 + k * 7, c, y + 0.008, 0.055); petalFall(Q, k, 6, 2, 0.17, 0.27, 0); });
  { const t = up(Q, 0.92); t.add(new THREE.IcosahedronGeometry(0.26, 0).scale(1.05, 0.55, 0.95), -0.34, 0.5, -0.76, bloom); t.wall(0.03, 0.045, 0.5, 4, -0.34, 0, -0.76, 0x6e5a46); for (const [x, z, c] of [[0.02, -0.64, red], [0.24, -0.66, tapa], [-0.21, -0.68, tapa]] as V3[]) dot(t, x, 0.02, z, c); }
  Q.add(new THREE.SphereGeometry(0.155, 6, 2, 0, PI * 2, 0, PI / 2).scale(1, 0.86, 1), 0.24, 0, 0.66, 0xe8a0ac); petals(Q, 0.24, 0.66, 0.13, 8, 621, all, 0.12, 0.05); petals(Q, 0, 0.62, 0.6, 14, 651, all, 0.006, 0.04); for (const [x, z, c, h] of [[-0.06, 0.66, red, 0.13], [0.45, 0.76, tapa, 0.09], [-0.42, 0.72, tapa, 0.13], [0.76, 0.56, red, 0.09]]) dot(Q, x, 0, z, c, h);
  { const g = Q.sub(-0.8, 0.42, 1.1); facet(g, [[-0.16, 0.27, 0], [-0.16, 0.11, 0], [0.16, 0.13, 0], [0.16, 0.27, 0]], tapa, true); } cocotier(Q, -0.86, -0.5, 0.66, 2921, { lean: 0.07, ry: 0.3, leaf, crown: 0.16, far: true }); cocotier(Q, 0.88, -0.42, 0.74, 2923, { lean: 0.07, ry: 2.8, leaf, crown: 0.16, far: true });
}

// ---------- L'Âge des Pirogues : la pirogue-baignoire ----------

const SINTER = 0xf2e6dc, ROSE = 0xe8c4b8, HOT = 0x86b0b8;
/** Terrasse de silice : `m` et `r` du stade, de y0 à y1, son rebord qui goutte, son eau immobile. Le bas s'évase */
function sinter(f: Lean, x: number, z: number, m: number, r: number, y0: number, y1: number, seed: number, still = true, far = false) {
  const segs = far ? 3 : 7, h = y1 - y0, c = H(seed, 701) > 0.5 ? SINTER : dark(SINTER, 0.96);
  pod(f, x, y0, z, m, [[r + h * 0.16, 0], [r * 1.0, h * 0.55], [r + 0.028, h * 0.9]], ROSE, { segs }); pod(f, x, y0, z, m, [[r + 0.03, h * 0.88], [r + 0.026, h], [r - 0.03, h + 0.004], [r - 0.036, h - 0.018]], c, { segs });
  if (still) pod(f, x, y0, z, m, [[r - 0.03, h - 0.012], [r - 0.075, h - 0.011]], 0xc4dcd8, { segs }); if (still) pod(f, x, y0, z, m, [[r - 0.075, h - 0.011]], HOT, { segs, cap: true });
  if (far) return; const n = Math.round((PI * r + m) * 11), D: number[] = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * (PI * r + m), a = t < m ? 0 : t < m + PI * r ? (t - m) / r : t < 2 * m + PI * r ? PI : (t - 2 * m) / r, q = t < m ? -m / 2 + t : t < m + PI * r ? m / 2 : t < 2 * m + PI * r ? m / 2 - (t - m - PI * r) : -m / 2, R = r + 0.031, X = q + Math.sin(a) * R, Z = Math.cos(a) * R, tx = Math.cos(a) * 0.021, tz = -Math.sin(a) * 0.021, l = 0.03 + H(i, seed) * Math.min(0.09, h * 0.4), o = 1.02; D.push(X - tx, h * 0.92, Z - tz, X * 0.995, h * 0.92 - l, Z * o - (o - 1) * Z, X + tx, h * 0.92, Z + tz); D.push(X - tx, h * 0.92, Z - tz, X + tx, h * 0.92, Z + tz, X * 0.995, h * 0.92 - l, Z); }
  soup(f, D, x, y0, z, c);
}
/** Pagaie de `a` (la poignée) à `b` (le bout de la pale) */
function paddle(f: Lean, a: V3, b: V3, c = P0.post) { const m: V3 = [a[0] + (b[0] - a[0]) * 0.68, a[1] + (b[1] - a[1]) * 0.68, a[2] + (b[2] - a[2]) * 0.68]; f.tube(a, m, 0.0055, c, false, 4); f.tube(m, b, 0.017, dark(c, 1.15), false, 4); }

/** La pirogue : son milieu, son cap, sa longueur, sa demi-largeur, son creux et la hauteur du berceau */
const TUB = { x: 0.06, z: 0.3, ry: 0.1, L: 1.62, w: 0.155, d: 0.2, y: 0.09 };
function bathCanoe(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = still(K), leaf = [0x4f7f3c, 0x5a8a3e, 0x47753c][v], hull = [0x9a4a30, 0x7a4a2c, 0x8a3a2c][v], sail = [P2.sail, 0xd8b070, 0xc87848][v], tapa = [0xe8d8b0, 0xf0e4c4, 0xdcc89a][v], col = [[0xc8683a, 0xe0b04a, 0x5a7a48], [0x3f5f7a, 0xc8583a, 0xe0c080], [0xd8a040, 0x6a4a34, 0x7a8a4a]][v];
  soil(up(f, 0.009), [[0, 0.45, 0.56], [-0.5, 0.5, 0.44], [0.52, 0.5, 0.44]], 0xd2bf9a, 3001);
  // les terrasses blanches et roses, la source qui fume, le ruisseau de pierre
  sinter(f, -0.16, -0.5, 0.86, 0.3, 0, 0.17, 3011); sinter(f, -0.3, -0.6, 0.5, 0.25, 0.12, 0.38, 3013); sinter(f, -0.46, -0.68, 0.16, 0.2, 0.32, 0.62, 3015, false); pool(f, -0.46, 0.607, -0.68, 0.205, 12, HOT, 0.3); sinter(f, 0.66, -0.56, 0.02, 0.17, 0, 0.1, 3017);
  for (const [x, y, z, q] of [[-0.46, 0.66, -0.68, 1], [0.12, 0.42, -0.55, 1]]) smokeAt(K, f, x, y, z, q); for (let k = 0; k < 7; k++) stone(f, -0.62 + H(k, 711) * 0.34, 0.6, -0.68 + (k % 2 ? 0.17 : -0.19) + H(k, 713) * 0.03, 0.03 + H(k, 715) * 0.02, dark(SINTER, 0.88), 3021 + k);

  // la pirogue sur ses rondins, pleine à ras bord ; l'eau, les bancs, la proue et la poupe qui se redressent
  const { L, w, d, y } = TUB, b = up(f.sub(TUB.x, TUB.z, TUB.ry), y), W = d * 0.9, half2 = (t: number) => { const u = Math.min(1, Math.abs(t)); return w * 0.93 * (u < 0.62 ? 1 - (u / 0.62) * 0.26 : 0.74 * (1 - (u - 0.62) / 0.38)); };
  for (const q of [-0.42, 0.02, 0.46]) { log(up(b, -y), [q, 0.035, -0.22], [q + 0.02, 0.035, 0.24], 0.035); for (const s of [-1, 1]) up(b, -y).tube([q + 0.01, 0.05, s * 0.16], [q + 0.01, 0.16, s * 0.13], 0.016, P0.post, false, 5); }
  canoeHull(b, 0, 0, 0, L, w, d, hull, { sheer: 0.13 }); pond(b, W, 0, 0, (a) => { const t = Math.cos(a) * 0.72; return [t * L * 0.5, (Math.sin(a) < 0 ? -0.9 : 0.9) * half2(t)]; }, 24, HOT);
  for (const s of [-1, 1]) { const S: [number, number, number, number][] = [[s * 0.78, 0.27, 0, 0.026], [s * 0.87, 0.37, 0, 0.022], [s * 0.9, 0.48, 0, 0.018], [s * 0.86, 0.555, 0, 0.015], [s * 0.8, 0.55, 0, 0.012], [s * 0.8, 0.505, 0, 0.007]]; snake(b, S.map(([a, h, c, q]) => [a, h, c, q * 1.15]), (k) => [k % 2 ? hull : dark(hull, 1.25), false], 5); for (const k of [0, 1, 2]) b.tube([s * (0.87 + k * 0.012), 0.35 + k * 0.05, 0], [s * (0.95 + k * 0.016), 0.33 + k * 0.045, 0.0], 0.005, tapa, false, 3); }
  tapaBand(b, 0, 0.125, w * 0.985, 0.72, 0.045, { kind: 'losanges', base: tapa, a: 0x2a2220, b: 0x9a3a28 }); for (const q of [-0.47, -0.24, 0.0, 0.24, 0.47]) b.box(0.035, 0.012, half2((q * 2) / L) * 2.1, q - 0.05, W + 0.006, 0, 0xb08a58);
  // le flotteur, du côté des terrasses, et ses deux bras
  b.tube([-0.5, -0.02, -0.33], [0.5, -0.02, -0.33], 0.024, P0.bamboo, false, 6); for (const q of [-0.36, 0.36]) { b.tube([q, W + 0.02, w * 0.9], [q, W + 0.02, -0.2], 0.009, P0.post, false, 4); b.tube([q, W + 0.02, -0.2], [q, 0, -0.33], 0.009, P0.post, false, 4); }

  // la rigole de bambou, de la terrasse à la pirogue, et l'eau chaude qui tombe
  { const A: V3 = [0.16, 0.43, -0.45], B: V3 = [0.3, 0.385, 0.16]; f.tube(A, B, 0.021, P0.bamboo, false, 6); for (const t of [0.12, 0.5, 0.88]) { const q: V3 = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; f.tube([q[0] - 0.024, q[1], q[2]], [q[0] + 0.024, q[1], q[2]], 0.024, dark(P0.bamboo, 0.82), false, 6); } for (const s of [-1, 1]) f.tube([0.24 + s * 0.06, 0, -0.12], [0.235 - s * 0.03, 0.44, -0.12], 0.009, P0.bamboo, false, 4); spout(f, B, [0.315, y + W + 0.004, 0.255], 0.012, 0.014, 5, 5); }

  // l'équipage, chacun à son banc, tourné vers l'avant (+x)
  const sit = (q: number, z: number, sk: number, o: Record<string, unknown> = {}, k: ModelKit = T) => folk(k, b, q, z, PI / 2, SK[sk], { y: W - 0.028, sit: true, skin: SK[sk], legs: SK[sk], ...o });
  sit(0.56, 0, 2, { L: [-0.05, W + 0.03, 0.02], R: [0.018, W + 0.1, 0.045] }); half(b, 0.56, W + 0.107, 0, 1.4);
  { sit(0.33, 0, 1, { L: [-0.085, W + 0.032, 0.0], R: [0.085, W + 0.032, 0.0], beard: [0x2a2420, 0.03] }); b.box(0.045, 0.012, 0.045, 0.326, W + 0.1, 0, 0xfaf6ee); }
  { sit(0.1, 0, 3, { L: [-0.03, W + 0.03, 0.05], R: [0.03, W + 0.05, 0.05] }); paddle(b, [0.15, W + 0.055, -0.1], [0.15, W + 0.03, 0.26], 0xa8703c); }
  // la mousse : de la noix de lavage battue, il y en a partout
  for (let k = 0; k < 17; k++) { const q = [0.45, 0.47, 0.22, 0.25, 0.02, -0.02, -0.26, -0.24, -0.5, -0.47, 0.43, 0.2, 0.0, -0.27, 0.24, -0.05, -0.49][k], e = half2((q * 2) / L) * 0.62; b.add(new THREE.IcosahedronGeometry(0.02 + H(k, 741) * 0.016, 0).scale(1.2, 0.8, 1), q + (H(k, 743) - 0.5) * 0.05, W + 0.008, (H(k, 745) * 2 - 1) * e, k % 3 ? 0xfdfbf4 : 0xeef4f4); }
  // le seul qui écope encore
  { const x = -0.14, sc = (q: Lean, h: V3) => { q.cup(0.03, 0.018, 0.024, 6, h[0] + 0.012, h[1] - 0.004, h[2] + 0.012, 0xb08a58); }; sit(x, 0.0, 2, { L: [-0.03, W + 0.02, 0.05], R: [0.075, W + 0.065, 0.035], work: { s: 1, amp: 0.42, freq: 2.2, axis: [0, 0, 1], tool: sc } }, K); spout(b, [x + 0.05, W + 0.07, 0.1], [x + 0.02, -y + 0.01, 0.36], 0.045, 0.009, 5, 4); f.add(new THREE.CircleGeometry(0.075, 8).rotateX(-PI / 2).scale(1.3, 1, 0.8), TUB.x + x + 0.06, 0.006, TUB.z + 0.38, 0xa89066); }
  { sit(-0.38, 0, 1, { L: [-0.05, W + 0.01, 0.03], R: [0.05, W + 0.01, 0.03] }); const g = folk(K, up(b, -y), -0.42, 0.245, PI - 0.15, col[0], { y: 0.07, long: true, skirt: col[0], L: [-0.03, 0.2, 0.05], R: [0.03, 0.225, 0.11], work: { s: 1, amp: 0.25, freq: 5 } }); g.box(0.1, 0.07, 0.09, 0, 0, 0, P0.post); for (let k = 0; k < 6; k++) b.add(new THREE.IcosahedronGeometry(0.017 + H(k, 721) * 0.012, 0), -0.42 + H(k, 723) * 0.06, W + 0.02 + (k % 3) * 0.022, 0.035 + H(k, 725) * 0.05, 0xfdfbf4); }
  // le barreur dort, la pagaie de gouverne bien en main
  { const x = -0.6; tilted(b, x, W - 0.05, 0, 0, 0.32, (g) => folk(T, g, 0, 0, PI / 2, SK[2], { sit: true, skin: SK[2], legs: SK[2], hat: 'brim', hatColor: 0xd8b878, L: [-0.05, 0.05, 0.03], R: [0.06, 0.07, 0.0] })); paddle(b, [x + 0.03, W + 0.09, 0.05], [x - 0.2, 0.0, 0.2], 0x8a5a34); }

  // le mât, la voile à demi ferlée, l'étai où sèchent les pagnes
  { b.wall(0.011, 0.016, 0.98, 6, -0.02, W, 0, P0.postD); clawSail(b, -0.02, W + 0.16, -0.015, 0.74, { ry: PI - 0.12, c: sail, c2: dark(sail, 0.88), open: 0.5 }); const A: V3 = [-0.02, W + 0.93, 0], B: V3 = [0.86, 0.5, 0]; rope(b, A, B, 0.02, 0.003); [col[1], 0xf4ecd8, col[0], col[2], 0xf4ecd8].forEach((c, k) => { const t = 0.24 + k * 0.145, x = A[0] + (B[0] - A[0]) * t, h = A[1] + (B[1] - A[1]) * t - 0.018; facet(b, [[x - 0.045, h + 0.02, 0], [x - 0.04, h - 0.115, 0.012], [x + 0.036, h - 0.14, 0.012], [x + 0.045, h - 0.022, 0]], c, true); if (c === 0xf4ecd8) facet(b, [[x - 0.041, h - 0.07, 0.013], [x - 0.04, h - 0.095, 0.014], [x + 0.036, h - 0.12, 0.014], [x + 0.037, h - 0.095, 0.013]], 0x9a3a28, true); }); tern(b, -0.02, W + 0.985, 0, 0.6); }

  // à terre : les petits rament dans le sable, celle qui attend avec les serviettes, le déchargement, celui qui gratte les coquillages
  { const g = f.sub(0.56, 0.76, 0.22); canoeHull(g, 0, 0.012, 0, 0.5, 0.055, 0.07, 0xb07a44); [[0.13, 0xd8a040, 1], [0.0, col[1], -1], [-0.13, 0xc8583a, 1]].forEach(([x, c, m], k) => { kid(k === 1 ? K : T, up(g, 0.045), x, 0, PI / 2, c, { sit: true, L: m < 0 ? [-0.07, 0.07, 0.05] : [-0.02, 0.1, 0.05], R: m < 0 ? [0.02, 0.1, 0.05] : [0.07, 0.07, 0.05], ...(k === 1 ? { look: { amp: 0.5, freq: 1.1 } } : {}) }); paddle(g, [x + 0.03, 0.14, -m * 0.015], [x + 0.02, 0.012, m * 0.12], 0x9a6a3a); }); for (let k = 0; k < 6; k++) g.box(0.05, 0.004, 0.008, -0.16 + k * 0.065, 0.001, (k % 2 ? 1 : -1) * 0.125, 0xb8a27a, false, 0, 0.4); }
  { const x = -0.72, z = 0.7; folk(K, f, x, z, 0.95, col[2], { long: true, skirt: col[2], L: [-0.03, 0.09, 0.055], R: [0.03, 0.09, 0.055], look: { amp: 0.25, freq: 0.6 } }); const g = f.sub(x, z, 0.95); for (let k = 0; k < 5; k++) g.box(0.09 - (k % 2) * 0.008, 0.016, 0.055, 0, 0.1 + k * 0.0165, 0.07, [tapa, 0xc8785a, 0xf4ecd8, 0x8aa06a, tapa][k]); }
  { const g = f.sub(-0.76, 0.36, 0.4); basket(g, 0, 0, 0, 0.055, 0xc8a04a); basket(g, 0.1, 0, 0.06, 0.045, 0x7a9a4a); gourd(g, -0.05, 0, 0.1, 1.4); gourd(g, -0.1, 0, 0.03, 1.2); g.tube([-0.14, 0.03, -0.07], [0.16, 0.03, -0.09], 0.028, 0xd8c090, false, 6); for (const q of [-0.08, 0.1]) g.tube([q, 0.03, -0.075], [q + 0.012, 0.03, -0.077], 0.0305, 0x8a3a28, false, 6); hen(up(g, 0.055), 0.0, -0.08, 1.2); }
  { const x = 0.24, z = 0.585; kid(T, f, x, z, PI - 0.1, col[0], { L: [-0.03, 0.12, 0.06], R: [0.03, 0.14, 0.075] }); for (let k = 0; k < 9; k++) b.add(new THREE.ConeGeometry(0.011, 0.014, 5).rotateX(PI / 2), 0.02 + k * 0.045 + H(k, 731) * 0.02, 0.05 + H(k, 733) * 0.05, w * (0.8 + H(k, 733) * 0.12), 0xf0e8dc); chips(f, x, z + 0.03, 0.06, 7, 0xf0e8dc, 737, 0.01); }
  sitDog(f, 0.88, 0.58, -2.0);
  // la carte de bâtons : par où ils sont passés, montré du doigt à deux qui n'en croient pas un mot
  { const g = f.sub(-0.34, 0.8, -0.35); g.box(0.26, 0.004, 0.18, 0, 0.003, 0, P1.mat); for (const [a, b2] of [[[-0.09, 0.06], [0.08, -0.06]], [[-0.08, -0.05], [0.09, 0.05]], [[-0.1, 0.0], [0.1, 0.01]], [[-0.02, -0.07], [0.03, 0.07]], [[-0.06, 0.07], [-0.07, -0.06]]] as [number, number][][]) g.tube([a[0], 0.012, a[1]], [b2[0], 0.012, b2[1]], 0.003, 0x6a4a2c, false, 3); for (const [x, z] of [[0.08, -0.06], [-0.07, -0.05], [0.01, 0.0], [0.03, 0.07]]) g.add(new THREE.OctahedronGeometry(0.009), x, 0.017, z, 0xfaf6ea); elder(T, g, 0.0, -0.13, 0.0, tapa, { sit: true, L: [-0.04, 0.03, 0.05], R: [0.02, 0.035, 0.11] }); kid(T, g, -0.17, 0.02, 1.4, col[1], { sit: true }); kid(T, g, 0.17, 0.03, -1.6, col[2], { sit: true, L: [-0.01, 0.09, 0.045], R: [0.04, 0.03, 0.05] }); }
  // ceux du village, dans les terrasses ; la grand-mère n'y met que les pieds
  swimmer(f, -0.47, 0.158, -0.29, 0.4, SK[1], 0x1e1614, 1); swimmer(f, 0.3, 0.158, -0.62, -0.8, SK[3], 0x1e1614, 0); swimmer(f, -0.02, 0.368, -0.68, 0.2, SK[2], 0x1e1614, -1); elder(T, f, 0.66, -0.42, PI + 0.3, col[0], { sit: true, bun: true, y: 0.1, skirt: tapa, L: [-0.04, 0.13, 0.03], R: [0.04, 0.13, 0.03] });

  // la verdure, les torches, le portique sculpté que l'ancien modèle avait déjà
  for (const [x, z, h, q] of [[-0.9, -0.2, 0.84, 3031], [0.88, -0.18, 0.72, 3033], [0.52, -0.88, 0.8, 3035]] as [number, number, number, number][]) cocotier(f, x, z, h, q, { lean: 0.07, ry: x > 0 ? 2.6 : 0.2, leaf, crown: 0.16 });
  for (const [x, z, q] of [[-0.9, 0.05, 0.1], [0.9, 0.04, 0.09], [0.4, -0.84, 0.11], [0.88, -0.74, 0.1], [-0.94, -0.5, 0.1], [-0.2, -0.97, 0.09]]) fern(f, x, z, q, 3041 + Math.round(x * 50), leaf);
  for (const [x, z] of [[-0.94, 0.84], [0.95, 0.86], [0.92, 0.28], [-0.5, 0.02]]) torch(f, x, 0, z, 0.32); for (const [x, z] of [[-0.55, -0.27], [0.1, -0.24], [0.3, -0.4]]) { f.cup(0.02, 0.012, 0.016, 5, x, 0.16, z, 0x5a3a22); f.add(new THREE.OctahedronGeometry(0.011).scale(1, 1.6, 1), x, 0.186, z, P1.fire, true); }

  if (!K.far) return;
  const Q = new Lean(K.far()); Q.add(new THREE.CircleGeometry(0.88, 9).rotateX(-PI / 2).scale(1, 1, 0.62), 0, 0.004, 0.44, 0xd2bf9a); sinter(Q, -0.16, -0.5, 0.86, 0.3, 0, 0.17, 3011, true, true); sinter(Q, -0.3, -0.6, 0.5, 0.25, 0.12, 0.38, 3013, true, true); sinter(Q, -0.46, -0.68, 0.16, 0.2, 0.32, 0.62, 3015, true, true);
  const q = up(Q.sub(TUB.x, TUB.z, TUB.ry), y); canoeHull(q, 0, 0, 0, L, w, d, hull, { sheer: 0.13, inside: HOT, far: true }); for (const m of [-0.42, 0.46]) q.box(0.06, 0.07, 0.46, m, -y, 0.01, P0.postD); for (const m of [-1, 1]) { q.tube([m * 0.77, 0.25, 0], [m * 0.9, 0.46, 0], 0.024, hull, false, 3); q.tube([m * 0.9, 0.46, 0], [m * 0.8, 0.55, 0], 0.018, hull, false, 3); } facet(q, [[-0.36, 0.1, w], [0.36, 0.1, w], [0.36, 0.145, w * 1.02], [-0.36, 0.145, w * 1.02]], tapa, true);
  ([[0.56, 2], [0.33, 1], [0.1, 3], [-0.14, 2], [-0.38, 1], [-0.6, 2]]).forEach(([x, k]) => dot(q, x, W - 0.02, 0, SK[k], 0.05)); q.wall(0.014, 0.018, 0.98, 3, -0.02, W, 0, P0.postD); clawSail(q, -0.02, W + 0.16, -0.015, 0.74, { ry: PI - 0.12, c: sail, c2: dark(sail, 0.88), open: 0.5, far: true }); [col[1], 0xf4ecd8, col[0], col[2], 0xf4ecd8].forEach((c, k) => { const t = 0.24 + k * 0.145, x = -0.02 + 0.88 * t, h = W + 0.93 - (W + 0.43) * t; facet(q, [[x - 0.05, h, 0], [x - 0.05, h - 0.14, 0], [x + 0.045, h - 0.17, 0], [x + 0.045, h - 0.03, 0]], c, true); });
  Q.tube([0.16, 0.43, -0.45], [0.3, 0.385, 0.16], 0.022, P0.bamboo, false, 3); canoeHull(Q, 0.56, 0.012, 0.76, 0.5, 0.055, 0.07, 0xb07a44, { ry: 0.22, far: true }); for (const [x, z, c, h] of [[0.68, 0.73, 0xd8a040, 0.1], [0.56, 0.76, col[1], 0.1], [0.44, 0.79, 0xc8583a, 0.1], [-0.72, 0.7, col[2], 0.14], [-0.36, 0.56, col[0], 0.2], [0.24, 0.585, col[0], 0.1], [-0.3, 0.68, tapa, 0.09], [-0.5, 0.75, col[1], 0.07], [-0.18, 0.84, col[2], 0.07]]) dot(Q, x, 0, z, c, h); for (const [x, z, h, k] of [[-0.9, -0.2, 0.84, 3031], [0.88, -0.18, 0.72, 3033]] as [number, number, number, number][]) cocotier(Q, x, z, h, k, { lean: 0.07, ry: x > 0 ? 2.6 : 0.2, leaf, crown: 0.16, far: true });
}

// ---------- L'Âge de la Vapeur : les cabines qui nagent ----------

const CREAM = 0xf6efdf, CAB = [[0xd8483a, CREAM], [0x3f6a9a, CREAM], [0xe0a030, CREAM], [0x4a8a5a, CREAM], [0x8a5a8a, CREAM]], PY = 0.075;
/**
 * Cabine de bain rayée, la fenêtre vers +z local, son plancher en y = 0 : `legs` : ce qu'on voit dessous (la couleur des bas, ou rien),
 * `who` : ce qui passe à la fenêtre. 90 triangles sans son baigneur
 */
function cabin(g: Lean, k: number, o: { legs?: number; walk?: boolean; who?: (g: Lean) => void; flag?: boolean } = {}) {
  const [a, b] = CAB[k % 5], w = 0.105, h = 0.27, A: number[] = [], B: number[] = [], n = 5;
  for (let s = 0; s < 4; s++) { const c = Math.cos((s * PI) / 2), q = Math.sin((s * PI) / 2), P = (u: number, y: number): V3 => [u * c + w * q, y, -u * q + w * c]; for (let i = 0; i < n; i++) { const u0 = -w + (2 * w * i) / n, u1 = -w + (2 * w * (i + 1)) / n; (i % 2 ? B : A).push(...P(u0, 0), ...P(u1, 0), ...P(u1, h), ...P(u0, 0), ...P(u1, h), ...P(u0, h)); } }
  soup(g, A, 0, 0, 0, a); soup(g, B, 0, 0, 0, b); g.shell('t', 0.226, 0.018, 0.226, 0, -0.012, 0, 0xb08a58); g.shell('b', 0.226, 0.014, 0.226, 0, h - 0.004, 0, CREAM);
  g.add(new THREE.ConeGeometry(0.182, 0.13, 4, 1, true).rotateY(PI / 4), 0, h + 0.075, 0, a); for (let s = 0; s < 4; s++) { const c = Math.cos((s * PI) / 2), q = Math.sin((s * PI) / 2), P = (u: number, y: number, d = 0.131): V3 => [u * c + d * q, y, -u * q + d * c]; for (let i = 0; i < 4; i++) facet(g, [P(-0.128 + i * 0.064, h + 0.012), P(-0.096 + i * 0.064, h - 0.022), P(-0.064 + i * 0.064, h + 0.012)], i % 2 ? CREAM : a, true); }
  g.ball(0.014, 0, h + 0.15, 0, 0xe8b030); if (o.flag) { g.tube([0, h + 0.14, 0], [0, h + 0.25, 0], 0.003, 0x4a3a2a, false, 3); facet(g, [[0, h + 0.25, 0], [0, h + 0.195, 0], [0.085, h + 0.222, 0.012]], 0xe8b030, true); }
  g.plate(0.118, 0.106, 0.004, 0, 0.128, w + 0.002, LIT, true); for (const [x, y, u, v] of [[0, 0.12, 0.136, 0.012], [0, 0.232, 0.136, 0.012]]) g.shell('b', u, v, 0.012, x, y, w + 0.006, CREAM); for (const s of [-1, 1]) g.shell('b', 0.01, 0.12, 0.012, s * 0.063, 0.12, w + 0.006, CREAM);
  // les bouées de liège aux quatre coins, les jambes dessous
  if (!o.walk) for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(new THREE.OctahedronGeometry(0.032).scale(1, 0.75, 1), x * 0.108, -0.016, z * 0.108, 0xd0a060);
  if (o.legs !== undefined) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(0.02, 0.026, 0.022, s * 0.026, -0.086 + i * 0.026, o.walk ? s * 0.03 * (1 - i * 0.4) : 0.01, i % 2 ? CREAM : o.legs); if (o.walk) for (const s of [-1, 1]) g.box(0.022, 0.012, 0.036, s * 0.026, -0.098, s * 0.03 + 0.008, 0x2a2430);
  o.who?.(g);
}
/** Le baigneur à la fenêtre d'une cabine : tête, épaules, un bras dehors (`arm` : la main) */
function head(g: Lean, sk: number, o: { arm?: V3; arm2?: V3; hat?: number; x?: number; suit?: number; y?: number } = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, z = 0.118; g.box(0.052, 0.022, 0.024, x, 0.132 + y, z, o.suit ?? sk); g.box(0.034, 0.036, 0.034, x, 0.154 + y, z + 0.004, sk); g.box(0.037, 0.012, 0.037, x, 0.19 + y, z + 0.003, 0x1e1614); for (const s of [-1, 1]) g.box(0.005, 0.006, 0.002, x + s * 0.008, 0.174 + y, z + 0.022, BLACK); if (o.hat !== undefined) { g.cyl(0.036, 0.036, 0.005, 8, x, 0.199 + y, z, o.hat); g.cup(0.02, 0.022, 0.02, 7, x, 0.202 + y, z, o.hat); }
  for (const [s, h] of [[1, o.arm], [-1, o.arm2]] as [number, V3 | undefined][]) if (h) { g.tube([x + s * 0.024, 0.146 + y, z], h, 0.0095, sk, false, 4); g.ball(0.0115, ...h, sk); }
}

function floatingCabins(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = still(K), leaf = [0x4f7f3c, 0x5a8a3e, 0x47753c][v], roof = [P3.paintBlue, P3.paintGreen, P3.paintRust][v], col = [[0xc8583a, 0xe0b04a, 0x4a78a0], [0xd8a040, 0x4a8a6a, 0xc8583a], [0x4a78a0, 0xd8784a, 0xe0c080]][v], LEG = [0xd8483a, 0x2a4a7a, 0xe0a030, 0x2a2430, 0x4a8a5a], WX = -0.12, WZ = 0.2, WW = 1.46, WD = 0.92;
  // la cour de sable clair, le bassin et sa margelle de corail, les marches
  f.shell('b', 1.98, 0.02, 1.96, 0, 0, 0, 0xe0cfa8); for (const [x, z, w, d] of [[WX, WZ - WD / 2 - 0.04, WW + 0.16, 0.08], [WX, WZ + WD / 2 + 0.04, WW + 0.16, 0.08], [WX - WW / 2 - 0.04, WZ, 0.08, WD], [WX + WW / 2 + 0.04, WZ, 0.08, WD]]) f.shell('b', w, 0.085, d, x, 0, z, P1.coral);
  for (let k = 0; k < 14; k++) f.shell('b', 0.004, 0.001, 0.078, WX - WW / 2 + k * 0.112, 0.085, WZ + WD / 2 + 0.04, P1.coralD); sheet(f, WX, PY - 0.005, WZ, WW, WD, 0x5f94ac, 0.25);

  // le pavillon : la varangue blanche, le toit de tôle, la porte ouverte, la pile de serviettes
  { const g = f.sub(-0.12, -0.66); g.box(1.16, 0.05, 0.46, 0, 0, 0, P1.coralD); g.box(1.0, 0.27, 0.28, 0, 0.05, -0.07, CREAM); for (let k = 0; k < 4; k++) { const x = -0.38 + k * 0.253; g.plate(k === 1 ? 0.1 : 0.12, k === 1 ? 0.2 : 0.12, 0.006, x, k === 1 ? 0.052 : 0.12, 0.071, k === 1 ? 0x3a2a22 : LIT, k !== 1); if (k !== 1) for (const s of [-1, 1]) g.plate(0.045, 0.13, 0.01, x + s * 0.086, 0.116, 0.072, roof); }
    for (let k = 0; k < 6; k++) { const x = -0.53 + k * 0.212; g.box(0.018, 0.27, 0.018, x, 0.05, 0.2, 0xfaf6ea); if (k !== 2 && k < 5) { g.box(0.2, 0.01, 0.012, x + 0.106, 0.13, 0.2, 0xfaf6ea); for (let j = 1; j < 6; j++) g.plate(0.008, 0.075, 0.006, x + j * 0.035, 0.055, 0.2, 0xfaf6ea); } if (k < 5) for (const s of [0, 1]) facet(g, [[x + (s ? 0.204 : 0.008), 0.32, 0.202], [x + (s ? 0.155 : 0.057), 0.32, 0.202], [x + (s ? 0.204 : 0.008), 0.27, 0.202]], 0xfaf6ea, true); }
    tinRoof(g, 0, 0.32, 0.0, 0.66, 0.29, 0.22, roof, { segs: 4 }); g.box(0.1, 0.09, 0.05, 0.42, 0.05, 0.16, 0xb08a58); for (let k = 0; k < 4; k++) g.box(0.085 - (k % 2) * 0.008, 0.015, 0.045, 0.42, 0.14 + k * 0.0155, 0.16, [CREAM, 0xd8483a, CREAM, 0x3f6a9a][k]); }

  // les cinq cabines à l'eau
  const Y = PY + 0.075, at = (x: number, z: number, ry: number, rz: number, draw: (g: Lean) => void) => tilted(f, x, Y, z, ry, rz, draw);
  // deux qui se saluent, chapeau bas
  at(-0.62, 0.0, 1.1, 0.07, (g) => cabin(g, 0, { legs: LEG[1], flag: true, who: (q) => { head(q, SK[2], { arm: [0.09, 0.215, 0.18], suit: 0x2a4a7a }); q.cyl(0.036, 0.036, 0.005, 8, 0.095, 0.235, 0.186, 0xe0c078); q.cup(0.02, 0.022, 0.02, 7, 0.095, 0.238, 0.186, 0xe0c078); } }));
  at(-0.13, -0.06, -0.5, -0.06, (g) => cabin(g, 1, { legs: LEG[0], who: (q) => { head(q, SK[1], { arm: [0.07, 0.24, 0.16], suit: 0xd8483a }); facet(q, [[0.07, 0.25, 0.165], [0.13, 0.3, 0.17], [0.16, 0.25, 0.175], [0.12, 0.215, 0.17]], 0xfaf6ea, true); } }));
  // celle où l'on est trois, dont le chien
  at(0.36, -0.03, -0.1, 0.05, (g) => cabin(g, 2, { legs: LEG[4], who: (q) => { head(q, SK[2], { x: -0.03, y: 0.0, arm2: [-0.09, 0.15, 0.17] }); q.box(0.028, 0.026, 0.03, 0.03, 0.15, 0.125, 0xc89a5a); q.box(0.014, 0.012, 0.02, 0.03, 0.15, 0.148, 0x6a4a2c); for (const s of [-1, 1]) q.box(0.008, 0.02, 0.012, 0.03 + s * 0.018, 0.156, 0.122, 0x8a6034); } }));
  // le pêcheur, qui tient le chapeau de la voisine
  at(-0.65, 0.45, 0.6, -0.05, (g) => cabin(g, 3, { legs: LEG[2], who: (q) => { head(q, SK[3], { arm: [0.05, 0.16, 0.18], hat: 0xe0c078 }); q.tube([0.045, 0.15, 0.16], [0.09, 0.32, 0.36], 0.004, P0.bamboo, false, 4); q.tube([0.09, 0.32, 0.36], [0.09, 0.02, 0.4], 0.0015, 0xf4f0e4, false, 3); fish(q, 0.09, 0.0, 0.4, 0.07, 0xe88a3a, 0.6, 1.3); } }));
  // la cinquième s'est couchée : son baigneur s'en sert de pirogue
  { const g = up(f.sub(0.44, 0.44, 0.3), Y - 0.025); tilted(f, 0.44, Y + 0.05, 0.44, 0.3, PI / 2, (q) => { const u = q.sub(0, 0); cabin(u, 4, { flag: false }); }); folk(K, g, -0.1, 0, PI / 2, SK[2], { y: 0.175, sit: true, skin: SK[2], legs: SK[2], hat: 'brim', hatColor: 0xe0c078, L: [-0.02, 0.27, 0.06], R: [0.04, 0.24, 0.05], look: { amp: 0.3, freq: 0.8 } }); g.shell('b', 0.058, 0.028, 0.04, -0.1, 0.182, 0, col[0]); paddle(g, [-0.05, 0.29, -0.03], [0.02, -0.05, 0.19], 0xa8703c); }

  // au milieu, un vieux en pagne fait la planche, un oiseau sur le ventre
  { const g = up(f.sub(-0.2, 0.42, 0.3, 1.25), PY - 0.012); g.box(0.075, 0.026, 0.056, 0, 0, 0, SK[2]); g.box(0.04, 0.028, 0.06, -0.05, 0, 0, col[1]); for (const s of [-1, 1]) { g.tube([-0.065, 0.014, s * 0.015], [-0.135, 0.016, s * 0.028], 0.0105, SK[2], false, 4); g.box(0.01, 0.026, 0.014, -0.138, 0.008, s * 0.028, SK[2]); g.tube([0.028, 0.016, s * 0.028], [0.02, 0.014, s * 0.105], 0.009, SK[2], false, 4); } g.box(0.034, 0.03, 0.034, 0.062, 0.002, 0, SK[2]); g.box(0.012, 0.034, 0.038, 0.082, 0, 0, 0xf0ece2); g.box(0.016, 0.012, 0.026, 0.05, 0.024, 0, 0xf0ece2); tern(g, 0.0, 0.028, 0, 1.2, false, 0.8); foam(f, -0.2, PY - 0.005, 0.42, 0.15, 0x5f94ac); }

  // la file : deux cabines arrivent sur leurs jambes, une dame essaie la sienne
  { const g = up(f.sub(0.84, -0.14, 0.25), 0.124); cabin(g, 0, { legs: LEG[3], walk: true, who: (q) => head(q, SK[1], { arm: [0.08, 0.17, 0.16] }) }); }
  { const g = up(f.sub(0.82, -0.56, 0.1), 0.124); cabin(g, 3, { legs: LEG[2], walk: true, who: (q) => { head(q, SK[3], { hat: 0xe0c078, arm2: [-0.05, 0.14, 0.17], arm: [0.05, 0.14, 0.17] }); facet(q, [[-0.06, 0.12, 0.175], [0.06, 0.12, 0.175], [0.065, 0.19, 0.19], [-0.065, 0.19, 0.19]], 0xfaf6ea, true); for (let k = 0; k < 3; k++) facet(q, [[-0.045, 0.14 + k * 0.016, 0.183 + k * 0.0032], [0.045, 0.14 + k * 0.016, 0.183 + k * 0.0032], [0.045, 0.146 + k * 0.016, 0.1845 + k * 0.0032], [-0.045, 0.146 + k * 0.016, 0.1845 + k * 0.0032]], 0x4a4640); } }); }
  { const g = up(f.sub(0.85, 0.3, 0.5), 0.02); folk(K, g, 0, 0, 0, SK[2], { skin: SK[2], legs: SK[2], long: true, L: [-0.07, 0.145, 0.05], R: [0.07, 0.145, 0.05], look: { amp: 0.4, freq: 0.7 } }); const A: number[] = [], B: number[] = [], n = 14; for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2, b = ((k + 1) / n) * PI * 2, q = 0.078, o: V3[] = [[Math.sin(a) * q, 0.045, Math.cos(a) * q], [Math.sin(b) * q, 0.045, Math.cos(b) * q], [Math.sin(b) * q, 0.145, Math.cos(b) * q], [Math.sin(a) * q, 0.145, Math.cos(a) * q]]; (k % 2 ? A : B).push(...o[0], ...o[1], ...o[2], ...o[0], ...o[2], ...o[3], ...o[0], ...o[2], ...o[1], ...o[0], ...o[3], ...o[2]); } soup(g, A, 0, 0, 0, CREAM); soup(g, B, 0, 0, 0, CAB[1][0]); }
  // deux petits qui n'ont pas lu le catalogue, une bouée de coco à la taille
  swimmer(f, 0.1, PY - 0.004, 0.17, -0.5, SK[1], 0x1e1614, 1); buoy(f, 0.1, PY + 0.006, 0.17, 0.05, 0xd8483a, CREAM); swimmer(f, -0.36, PY - 0.004, 0.24, 1.2, SK[2], 0x1e1614, -1); buoy(f, -0.36, PY + 0.006, 0.24, 0.05, 0x3f6a9a, CREAM);
  // le catalogue, venu d'Europe par le dernier bateau, et ceux qui l'ont apporté
  { const g = up(f.sub(-0.82, 0.86, 0.5), 0.02); for (const s of [-1, 1]) g.tube([s * 0.075, 0, 0.02], [s * 0.02, 0.27, -0.03], 0.007, 0x8a5a34, false, 4); g.tube([0, 0, -0.1], [0, 0.25, -0.03], 0.007, 0x8a5a34, false, 4); tilted(g, 0, 0.08, 0.02, 0, 0, (q) => { q.box(0.17, 0.2, 0.01, 0, 0, 0, CREAM); q.plate(0.15, 0.06, 0.004, 0, 0.012, 0.007, 0x6a9ab4); for (let k = 0; k < 4; k++) q.plate(0.016, 0.075, 0.004, -0.024 + k * 0.016, 0.05, 0.01, k % 2 ? CREAM : 0xd8483a); facet(q, [[-0.042, 0.125, 0.013], [0.034, 0.125, 0.013], [-0.004, 0.165, 0.013]], 0xd8483a); q.box(0.018, 0.018, 0.006, -0.004, 0.09, 0.012, 0xf0c8a4); }); }
  { const x = -0.58, z = 0.87; folk(T, up(f, 0.02), x, z, 2.7, 0x4a5a7a, { hat: 'top', skin: SK[0], beard: [0x8a5a34, 0.02], L: [-0.04, 0.07, 0.03], R: [0.05, 0.15, 0.04] }); folk(K, up(f, 0.02), x + 0.13, z + 0.01, 2.9, 0xe8c4c8, { long: true, skirt: 0xe8c4c8, skin: SK[0], hair: 0x8a5a34, L: [-0.01, 0.13, 0.045], R: [0.04, 0.18, 0.02], look: { amp: 0.3, freq: 1.2 } }); const g = up(f.sub(x + 0.13, z + 0.01, 2.9), 0.02); g.tube([0.04, 0.16, 0.02], [0.03, 0.32, 0.0], 0.003, 0x4a3a2a, false, 3); g.add(new THREE.ConeGeometry(0.11, 0.055, 8, 1, true), 0.03, 0.31, 0, CREAM); g.add(new THREE.ConeGeometry(0.108, 0.05, 8, 1, true).scale(1, -1, 1), 0.03, 0.305, 0, 0xe8c4c8); }

  // le coin des cocos, les parasols, ceux qui se sèchent sans cabine
  { const g = up(f.sub(0.78, 0.87, -0.3), 0.02); g.box(0.24, 0.09, 0.08, 0, 0, 0, 0xc89a5a); for (let k = 0; k < 6; k++) g.plate(0.038, 0.085, 0.003, -0.1 + k * 0.04, 0.002, 0.042, k % 2 ? CREAM : roof); for (let k = 0; k < 4; k++) half(g, -0.085 + k * 0.05, 0.09, 0.012, 1.1); folk(K, g, 0.0, -0.09, 0, col[1], { apron: CREAM, hat: 'brim', hatColor: 0xe0c078, L: [-0.03, 0.12, 0.05], R: [0.045, 0.14, 0.05], work: { s: 1, amp: 0.25, freq: 1.4 } }); }
  { const g = up(f.sub(-0.08, 0.86, 0.1), 0.02); for (const [x, c, k] of [[-0.12, 0xd8483a, 2], [0.12, 0x3f6a9a, 1]] as V3[]) { g.box(0.09, 0.006, 0.17, x, 0.0, 0, c); g.box(0.09, 0.0065, 0.03, x, 0.0, 0.05, CREAM); bather(T, g, x, -0.02, 0, SK[k], col[k], { sit: true, y: 0.012, L: [-0.05, 0.03, -0.04], R: [0.05, 0.03, -0.04] }); } g.tube([0, 0, -0.03], [0.01, 0.27, -0.03], 0.006, 0x8a5a34, false, 4); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4, b = ((k + 1) * PI) / 4; facet(g, [[0.01, 0.29, -0.03], [0.01 + Math.sin(a) * 0.15, 0.23, -0.03 + Math.cos(a) * 0.15], [0.01 + Math.sin(b) * 0.15, 0.23, -0.03 + Math.cos(b) * 0.15]], k % 2 ? CREAM : CAB[2][0], true); } }
  for (const [x, z] of [[-0.94, -0.32], [0.93, 0.62], [-0.95, 0.6], [0.52, -0.38]]) gasLamp(up(f, 0.02), x, z, 0.34);
  for (const [x, z, h, q] of [[-0.88, -0.78, 0.92, 3051], [0.9, -0.86, 0.8, 3053]] as [number, number, number, number][]) cocotier(up(f, 0.02), x, z, h, q, { lean: 0.07, ry: x > 0 ? 2.6 : 0.2, leaf, crown: 0.17 }); for (const [x, z, q] of [[-0.9, -0.55, 0.1], [0.56, -0.9, 0.1], [-0.4, -0.93, 0.08]]) fern(up(f, 0.02), x, z, q, 3061 + Math.round(x * 50), leaf);

  if (!K.far) return;
  const Q = new Lean(K.far()); Q.shell('b', 1.98, 0.02, 1.96, 0, 0, 0, 0xe0cfa8); Q.shell('b', WW + 0.16, 0.08, WD + 0.16, WX, 0, WZ, P1.coral); Q.add(new THREE.PlaneGeometry(WW, WD).rotateX(-PI / 2), WX, 0.084, WZ, 0x5f94ac); { const g = Q.sub(-0.12, -0.66); g.shell('b', 1.16, 0.05, 0.46, 0, 0, 0, P1.coralD); g.shell('b', 1.0, 0.27, 0.28, 0, 0.05, -0.07, CREAM); for (const x of [-0.38, 0.126, 0.379]) g.plate(0.12, 0.12, 0.004, x, 0.12, 0.072, LIT, true); for (const x of [-0.53, -0.1, 0.1, 0.53]) g.shell('b', 0.018, 0.27, 0.018, x, 0.05, 0.2, 0xfaf6ea); tinRoof(g, 0, 0.32, 0, 0.66, 0.29, 0.22, roof, { far: true }); }
  const box = (x: number, z: number, ry: number, k: number, y = Y) => { const g = up(Q.sub(x, z, ry), y), [a, b] = CAB[k], w = 0.105, h = 0.27; for (let s = 0; s < 4; s++) { const c = Math.cos((s * PI) / 2), q = Math.sin((s * PI) / 2), P = (u: number, t: number, d = w): V3 => [u * c + d * q, t, -u * q + d * c]; facet(g, [P(-w, 0), P(w, 0), P(w, h), P(-w, h)], a); facet(g, [P(-0.03, 0, w + 0.003), P(0.03, 0, w + 0.003), P(0.03, h, w + 0.003), P(-0.03, h, w + 0.003)], b); } g.add(new THREE.ConeGeometry(0.182, 0.13, 4, 1, true).rotateY(PI / 4), 0, h + 0.065, 0, a); g.shell('b', 0.05, 0.05, 0.03, 0, 0.14, w + 0.006, SK[2]); };
  box(-0.62, 0, 1.1, 0); box(-0.13, -0.06, -0.5, 1); box(0.36, -0.03, -0.1, 2); box(-0.65, 0.45, 0.6, 3); box(0.84, -0.14, 0.25, 0, 0.1); box(0.82, -0.56, 0.1, 3, 0.1); { const g = up(Q.sub(0.44, 0.44, 0.3), Y - 0.02); g.shell('b', 0.27, 0.2, 0.21, -0.13, -0.03, 0, CAB[4][0]); g.add(new THREE.ConeGeometry(0.17, 0.13, 4, 1, true).rotateY(PI / 4).rotateZ(PI / 2), -0.33, 0.075, 0, CAB[4][0]); dot(g, -0.1, 0.17, 0, SK[2], 0.08, 0xe0c078); }
  Q.shell('b', 0.25, 0.035, 0.07, -0.2, 0.084, 0.42, SK[2], false, 0, 0.3); Q.wall(0.078, 0.078, 0.1, 6, 0.85, 0.06, 0.3, CAB[1][0]); Q.shell('b', 0.04, 0.11, 0.04, 0.85, 0.1, 0.3, SK[2]); for (const [x, z, c] of [[-0.58, 0.87, 0x4a5a7a], [-0.45, 0.88, 0xe8c4c8], [0.8, 0.78, col[1]]] as V3[]) dot(Q, x, 0.02, z, c); Q.shell('b', 0.24, 0.09, 0.08, 0.78, 0.02, 0.87, roof, false, 0, -0.3); Q.add(new THREE.ConeGeometry(0.15, 0.06, 6, 1, true), -0.07, 0.28, 0.83, CAB[2][0]); for (const x of [-0.2, 0.04]) Q.shell('b', 0.09, 0.03, 0.16, x, 0.02, 0.86, x > 0 ? 0x3f6a9a : 0xd8483a);
  for (const [x, z, h, q] of [[-0.86, -0.78, 0.92, 3051], [0.85, -0.78, 0.8, 3053]] as [number, number, number, number][]) cocotier(Q, x, z, h, q, { lean: 0.07, ry: x > 0 ? 2.6 : 0.2, leaf, crown: 0.17, far: true }); Q.shell('b', 0.15, 0.18, 0.012, -0.82, 0.1, 0.87, CREAM, false, 0, 0.5);
}

export const MODELS: MahinaMaquettes = { baths: { size: 2, ages: { 1: flowerFall, 2: bathCanoe, 3: floatingCabins, 5: octopus } } };
