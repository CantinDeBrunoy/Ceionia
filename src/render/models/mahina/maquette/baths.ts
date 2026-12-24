import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { bather, swimmer } from '../../../watertower';
import { P0, P5, dark } from '../kit';
import { cocotier, coconutCrab, facet, fern, frond, nacreShell, pod, smokeAt, soil, soup, stone, up } from '../pieces';
import { BLACK, half, kid, lamp5 } from './frontForge';
import { foam, pool, spout } from './well';

/**
 * Les bains des Mahina (2 × 2) façon maquette (lot 12f, 24 déc. 2026), âge 5 : la pieuvre masseuse.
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

export const MODELS: MahinaMaquettes = { baths: { size: 2, ages: { 5: octopus } } };
