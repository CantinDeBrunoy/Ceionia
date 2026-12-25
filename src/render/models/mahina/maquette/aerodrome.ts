import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H, neonWord } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, cocotier, facet, fern, gourd, hen, hullRoof, nacreShell, paepae, palmRoof, soil, soup, tapaBand, up } from '../pieces';
import { BLACK, LIT, NIGHT, gasLamp, kid, lamp4, lamp5, rope, still } from './frontForge';
import { dot, elder, sitDog, tern } from './temple';

/**
 * Le terrain des planeurs des Mahina (3 × 3) façon maquette (lot 13k, 25 déc. 2026) : un peuple de navigateurs apprend à voler.
 * - Âge 3, quinze voiles : une voile porte un peu, alors quinze, ça devrait aller. Sur une pirogue à roulettes, l'inventeur a
 *   empilé quinze ailes de pandanus, plus haut que la maison des ailes, et on coud la seizième. Une frégate s'est posée dessus.
 * - Âge 4, l'arbre : la piste est immense et il n'y a qu'un seul arbre. Ils finissent tous dedans : le grand arbre rond est
 *   piqué d'ailes de toutes les couleurs, les pilotes pendent à leur sangle, et le club y a monté son bar.
 * - Âge 5, le fil : après le vol, on se pose en rang sur les fils, comme des oiseaux. En bas, les oiseaux ont pris les chaises.
 *
 * Le jeu fait vivre deux deltaplanes ici (`airships.ts`) : ils attendent, courent et se posent autour de `PAD`. Rien ne dépasse
 * du sol à moins de 0,45 de ce point, et ce qui est haut se tient à gauche et au fond
 */
const PI = Math.PI, PAD = { x: 0.75, z: 0.05 };

/** L'aire où se posent les deltaplanes du jeu : un rond clair damé, son tour de pierres ou de lumière */
function landing(f: Lean, c: number, ring: number[], glow: Glow = false) {
  f.add(new THREE.CircleGeometry(0.34, 14).rotateX(-PI / 2), PAD.x, 0.007, PAD.z, c);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2; f.add(new THREE.OctahedronGeometry(0.016).scale(1, 0.6, 1), PAD.x + Math.cos(a) * 0.35, 0.012, PAD.z + Math.sin(a) * 0.35, ring[k % ring.length], glow, 0, 0, a); }
}

/**
 * Deltaplane léger, le nez vers +z, la quille en y = 0 : envergure 1 à l'échelle `s`. Deux pans bombés, le bord de fuite en
 * dents, l'armature, la barre du pilote ; `glow` : le bout des ailes luit la nuit. 60 triangles, 12 de loin
 */
export function delta(f: Lean, x: number, y: number, z: number, ry: number, s: number, c: number, c2: number, o: { rx?: number; rz?: number; far?: boolean; bar?: boolean; glow?: Glow } = {}) {
  const g0 = up(f.sub(x, z), y), e = new THREE.Euler(o.rx ?? 0, ry, o.rz ?? 0, 'YXZ'), v = new THREE.Vector3(), q = (a: V3): V3 => { v.set(a[0] * s, a[1] * s, a[2] * s).applyEuler(e); return [v.x, v.y, v.z]; };
  const N = q([0, 0, 0.32]), T = q([0, -0.01, -0.2]);
  for (const k of [-1, 1]) {
    const W = q([k * 0.5, -0.03, -0.12]), M = q([k * 0.2, 0.04, 0.02]);
    facet(g0, [N, M, T], c, true); facet(g0, [N, W, M], c2, true, o.glow); facet(g0, [M, W, T], c, true, o.glow);
    if (o.far) continue;
    for (let i = 0; i < 4; i++) { const t0 = i / 4, t1 = (i + 1) / 4, at = (t: number, d: number) => q([k * 0.5 * t, -0.01 - 0.02 * t, -0.2 + 0.08 * t - d]); facet(g0, [at(t0, 0), at(t1, 0), at((t0 + t1) / 2, 0.055)], i % 2 ? c2 : c, true); }
    g0.tube(N, W, 0.007 * s, P0.bamboo, false, 3); if (o.bar) g0.tube(q([0, 0, 0.05]), q([k * 0.11, -0.2, 0.08]), 0.006 * s, P0.bamboo, false, 3);
  }
  if (!o.far) { g0.tube(N, T, 0.008 * s, P0.postD, false, 3); if (o.bar) g0.tube(q([-0.12, -0.2, 0.08]), q([0.12, -0.2, 0.08]), 0.006 * s, P0.bamboo, false, 3); }
}

/** Manche à air des Mahina : une flamme de tapa à dents en haut d'une perche. Elle flotte (`sway`) */
function streamer(K: ModelKit, f: Lean, x: number, z: number, h: number, pole: number, cols: number[]) {
  f.wall(0.007, 0.012, h, 5, x, 0, z, pole); const pv = f.w(x, h - 0.02, z), S = f.on(K.sway(pv, [0, 1, 0], 0.35, 0.8), pv);
  for (let k = 0; k < 5; k++) facet(S, [[x + 0.008 + k * 0.062, h - 0.045 + k * 0.005, z], [x + 0.07 + k * 0.062, h - 0.04 + k * 0.005, z], [x + 0.07 + k * 0.062, h - k * 0.005, z], [x + 0.008 + k * 0.062, h + 0.005 - k * 0.005, z]], cols[k % cols.length], true);
}

/** Frégate noire posée, la gorge rouge gonflée, tournée vers +z */
function frigateBird(f: Lean, x: number, y: number, z: number, ry: number, s = 1) {
  const g = up(f, y).sub(x, z, ry, s); g.add(new THREE.OctahedronGeometry(0.03).scale(0.8, 1.1, 1.5), 0, 0.045, 0, 0x26242a, false, 0, -0.5); g.add(new THREE.OctahedronGeometry(0.02), 0, 0.09, 0.034, 0x26242a); g.ball(0.018, 0, 0.055, 0.045, 0xd83a2a, false, 1, 1.2, 0.9);
  facet(g, [[-0.006, 0.092, 0.05], [0.006, 0.092, 0.05], [0, 0.08, 0.1]], 0xd8d0c0, true); for (const k of [-1, 1]) { facet(g, [[k * 0.022, 0.07, 0.01], [k * 0.034, 0.03, -0.01], [k * 0.012, 0.0, -0.11]], 0x38343c, true); g.tube([k * 0.01, 0.02, 0], [k * 0.01, 0, 0.004], 0.004, 0x8a4a3a, false, 3); }
}

/** Chat assis, la queue autour des pattes, le nez en l'air ; tourné vers +z */
function cat(f: Lean, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry), d = dark(c, 0.8); g.add(new THREE.OctahedronGeometry(0.034).scale(0.85, 1.25, 1), 0, 0.036, -0.004, c); g.add(new THREE.OctahedronGeometry(0.025), 0, 0.09, 0.012, c, false, 0, -0.5); for (const s of [-1, 1]) { g.cone(0.008, 0.02, 3, s * 0.013, 0.105, 0.004, d); g.box(0.012, 0.04, 0.012, s * 0.013, 0, 0.026, c); }
  g.tube([0, 0.012, -0.03], [0.045, 0.01, -0.01], 0.008, d, false, 4); g.tube([0.045, 0.01, -0.01], [0.034, 0.01, 0.035], 0.006, d, false, 4);
}

// ---------- Âge 3 : quinze voiles ----------

/** La pirogue à voiles empilées : sa place, son cap ; l'étage `k` de l'empilement est à la hauteur `rung(k)` */
const MACHINE = { x: -0.6, z: 0.2, ry: 0.42 }, SAILS = 15, rung = (k: number) => 0.34 + k * 0.083;
/** L'empilement penche et ondule un peu : de combien l'étage `k` s'écarte */
const lean = (k: number): [number, number] => [Math.sin(k * 0.62) * 0.012, -0.02 - k * 0.006];

/** Une aile d'une pièce, le long de x : bombée, son bord d'attaque de bambou, ses dents au bord de fuite. 52 triangles, 8 de loin */
function plank(f: Lean, y: number, w: number, d: number, c: number, c2: number, o: { x?: number; z?: number; rz?: number; far?: boolean } = {}) {
  const X = o.x ?? 0, Z = o.z ?? 0, r = o.rz ?? 0, P = (u: number, t: number): V3 => { const a = Math.abs(u); return [X + u * (w / 2), y + 0.022 * (1 - a * a) + u * (w / 2) * r + Math.sin(PI * t) * 0.012, Z + d * (t - 0.5) * (1 - 0.18 * a * a)]; };
  const A: number[] = [], B: number[] = [], put = (T: number[], a: V3, b: V3, e: V3) => T.push(...a, ...b, ...e, ...a, ...e, ...b), U = o.far ? [-1, 0, 1] : [-1, -0.55, 0, 0.55, 1];
  for (let i = 0; i + 1 < U.length; i++) { const T = i % 2 ? A : B, a = P(U[i], 0), b = P(U[i + 1], 0), e = P(U[i + 1], 1), g = P(U[i], 1); put(T, a, b, e); put(T, a, e, g); }
  soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, c2); if (o.far) return;
  for (let i = 0; i + 1 < U.length; i++) f.tube(P(U[i], 1), P(U[i + 1], 1), 0.0065, P0.bamboo, false, 3);
  const D: number[] = []; for (let i = 0; i < 7; i++) { const u0 = -0.96 + i * 0.28, a = P(u0, 0), b = P(u0 + 0.24, 0), e = P(u0 + 0.12, -0.16); put(D, a, b, e); } soup(f, D, 0, 0, 0, P0.tapaBrown);
}

function fifteen(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), mat = [P1.mat, 0xd8b06a, 0xc8b48a][v], gay = [P2.lashRed, P3.paintBlue, P3.paintGreen][v], sand = 0xe2d2a8, roof = [P0.thatch, 0xb8985c, 0xc8ac78][v];
  soil(f, [[-0.7, 0.4, 0.66], [0.3, 0.75, 0.62], [0.95, 0.8, 0.5], [0.7, 0.0, 0.56], [-0.3, -0.6, 0.6]], sand, 1701); soil(f, [[-0.5, 0.5, 0.4], [0.7, 0.95, 0.36]], dark(sand, 0.94), 1703);
  landing(f, 0xf0e4c0, [P1.nacre, P0.basaltL]);

  // la maison des ailes, au fond : son paepae, ses poteaux sculptés, le grand toit, les ailes rangées dedans, nez dehors
  { const g = f.sub(-0.12, -0.98), Y = 0.07; paepae(g, 0, 0, 2.1, 0.78, Y, 1711); const h = up(g, Y);
    for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) carvedPost(h, -0.86 + k * 0.43, 0, s * 0.27, 0.34, 0.018, { top: false });
    h.shell('bd', 1.76, 0.3, 0.014, 0, 0, -0.29, P1.mat); for (const y of [0.09, 0.2]) h.plate(1.76, 0.01, 0.018, 0, y, -0.285, dark(P1.mat, 0.78)); palmRoof(h, 0, 0.31, 0, 1.26, 0.42, 0.42, { c: roof, lash: [P2.lashRed, BLACK] }); tapaBand(h, 0, 0.29, 0.29, 1.74, 0.04);
    for (let k = 0; k < 4; k++) delta(h, -0.64 + k * 0.43, 0.2, 0.02, 0, 0.4, [mat, P0.tapa][k % 2], dark(mat, 0.88), { rx: -0.35 }); h.plate(1.7, 0.02, 0.01, 0, 0.27, -0.27, LIT, true); for (const x of [-0.42, 0.42]) { h.box(0.03, 0.045, 0.03, x, 0.24, 0.24, LIT, true); }
    // le gardien des ailes, assis sur le bord, et la pile de nattes à voiles
    folk(K, h, 0.62, 0.32, 0.25, cloth(3, 1), { y: 0.005, sit: true, hat: 'brim', L: [-0.03, 0.09, 0.06], R: [0.04, 0.1, 0.05] }); for (let k = 0; k < 4; k++) h.add(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 6).rotateZ(PI / 2), -0.62 + (k % 2) * 0.02, 0.024 + (k > 1 ? 0.04 : 0), 0.3 - (k % 2) * 0.045, k % 2 ? mat : P0.tapa); }

  // la machine : la pirogue sur ses roues, le balancier à roulette, l'homme à la barre, ses pagaies, et quinze voiles au-dessus
  const M = f.sub(MACHINE.x, MACHINE.z, MACHINE.ry);
  { for (const x of [-0.13, 0.13]) for (let i = 0; i < 2; i++) M.shell('b', 0.04, 0.014, 1.5, x, 0.002, 0.16, dark(P0.post, 0.9)); for (let i = 0; i < 9; i++) M.shell('b', 0.36, 0.01, 0.035, 0, 0, -0.52 + i * 0.17, P0.postD); // le chemin de bois
    canoeHull(M, 0, 0.085, 0, 1.0, 0.085, 0.1, P1.carved, { ry: -PI / 2, inside: 0x9a7450 }); for (const z of [-0.28, 0.28]) { M.tube([-0.15, 0.07, z], [0.15, 0.07, z], 0.008, BLACK, false, 4); for (const s of [-1, 1]) { M.add(new THREE.TorusGeometry(0.058, 0.01, 4, 11).rotateY(PI / 2), s * 0.13, 0.072, z, BLACK); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI; M.tube([s * 0.13, 0.072 + Math.sin(a) * 0.055, z + Math.cos(a) * 0.055], [s * 0.13, 0.072 - Math.sin(a) * 0.055, z - Math.cos(a) * 0.055], 0.0045, P0.sennit, false, 3); } } }
    // le balancier, comme sur toute pirogue
    canoeHull(M, -0.42, 0.05, 0.02, 0.62, 0.03, 0.045, P0.post, { ry: -PI / 2 }); for (const z of [-0.16, 0.2]) M.tube([0.06, 0.2, z], [-0.42, 0.1, z], 0.009, P0.bamboo, false, 4); M.add(new THREE.TorusGeometry(0.028, 0.008, 3, 8).rotateY(PI / 2), -0.42, 0.036, 0.02, BLACK);
    // l'hélice, faite de quatre pagaies ; elle tourne
    { const c = M.w(0, 0.19, 0.6), R = M.on(K.turn(c, [Math.sin(MACHINE.ry), 0, Math.cos(MACHINE.ry)], 5), c); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, C = Math.cos(a), n = Math.sin(a); R.tube([0, 0.19, 0.6], [C * 0.13, 0.19 + n * 0.13, 0.6], 0.007, P0.post, false, 3); facet(R, [[C * 0.1 - n * 0.006, 0.19 + n * 0.1 + C * 0.006, 0.595], [C * 0.16 - n * 0.034, 0.19 + n * 0.16 + C * 0.034, 0.61], [C * 0.22, 0.19 + n * 0.22, 0.6], [C * 0.16 + n * 0.03, 0.19 + n * 0.16 - C * 0.03, 0.59]], i % 2 ? gay : P0.tapa, true); } R.ball(0.018, 0, 0.19, 0.61, P2.lashRed); }
    // les perches, les voiles, les haubans en croix
    const N = SAILS - 1; for (const x of [-0.33, 0.33]) for (const z of [-0.055, 0.05]) { const a = lean(0), b = lean(N); M.tube([x * 0.5, 0.17, z], [x + a[0], rung(0), z + a[1]], 0.008, P0.bamboo, false, 4); M.tube([x + a[0], rung(0), z + a[1]], [x + b[0], rung(N) + 0.03, z + b[1]], 0.008, P0.bamboo, false, 4); }
    for (let k = 0; k < SAILS; k++) { const [x, z] = lean(k), c = k % 5 === 2 ? P0.tapa : k % 7 === 5 ? gay : k % 2 ? mat : dark(mat, 0.93); plank(M, rung(k), 1.06 - k * 0.012 + (k % 3) * 0.03, 0.19, c, dark(c, 0.9), { x, z, rz: k === 11 ? 0.1 : (H(k, 71) - 0.5) * 0.03 }); }
    for (let k = 0; k < N; k += 2) for (const s of [-1, 1]) { const a = lean(k), b = lean(k + 2); M.tube([s * 0.33 + a[0], rung(k), a[1] + 0.05], [-s * 0.33 + b[0], rung(k + 2), b[1] + 0.05], 0.0028, P0.sennit, false, 3); }
    for (const s of [-1, 1]) rope(M, [s * 0.5, rung(11), lean(11)[1]], [s * 0.86, 0, -0.32], 0, 0.004); rope(M, [0.02, rung(N), lean(N)[1]], [0, 0.17, -0.5], 0, 0.004);
    // les lanternes, une voile sur trois : on y travaille aussi la nuit
    for (let k = 1; k < SAILS; k += 3) for (const s of [-1, 1]) { const [x, z] = lean(k), X = x + s * (0.47 - k * 0.005); M.box(0.036, 0.042, 0.036, X, rung(k) - 0.052, z + 0.118, LIT, 'neon'); M.box(0.042, 0.008, 0.042, X, rung(k) - 0.01, z + 0.118, BLACK); }
    // la frégate, tout en haut, qui regarde ça
    frigateBird(M, -0.12, rung(N) + 0.032, lean(N)[1], 0.5, 1.5);
    folk(K, M, 0, -0.06, 0, cloth(3, 4), { y: 0.13, sit: true, hat: 'cap', hatColor: 0x6a4a2a, L: [-0.075, 0.2, 0.05], R: [0.06, 0.22, 0.06], beard: [0xe8e2d4, 0.04] }); M.box(0.036, 0.013, 0.008, 0, 0.246, -0.041, 0x2a2624); M.tube([-0.085, 0.13, 0.03], [-0.07, 0.3, 0.07], 0.005, P0.post, false, 3); M.box(0.03, 0.06, 0.008, -0.088, 0.09, 0.022, P0.post);
    // deux petits poussent derrière, un troisième est assis sur le balancier
    kid(S, M, -0.05, -0.62, 0, cloth(3, 2), { step: 0.05, L: [-0.03, 0.16, 0.08], R: [0.03, 0.16, 0.08] }); kid(S, M, 0.07, -0.63, 0, cloth(3, 0), { step: -0.05, L: [-0.03, 0.17, 0.08], R: [0.03, 0.17, 0.08] }); kid(S, M, -0.43, 0.04, 0.5, cloth(3, 3), { y: 0.145, sit: true, R: [0.06, 0.32, 0.02] }); }
  // l'inventeur sur son échelle, qui resserre la quinzième ; l'aide qui tient l'échelle les yeux fermés
  { const a: V3 = [0.44, 0, 0.36], b: V3 = [0.36, 1.36, 0.02], t = (q: number, d = 0): V3 => [a[0] + (b[0] - a[0]) * q + d, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; for (const s of [-0.045, 0.045]) M.tube(t(0, s), t(1, s), 0.008, P0.bamboo, false, 4); for (let i = 1; i < 13; i++) M.tube(t(i / 13, -0.045), t(i / 13, 0.045), 0.005, P0.postD, false, 3);
    const [x, y, z] = t(0.83); folk(K, M, x, z + 0.035, PI, cloth(3, 1), { y: y - 0.005, step: 0.02, L: [-0.05, y + 0.22, 0.05], R: [0.05, y + 0.24, 0.06], work: { s: 1, amp: 0.4, freq: 2 }, long: true }); folk(S, M, a[0] + 0.02, a[2] + 0.1, PI, cloth(3, 3), { L: [-0.055, 0.2, 0.05], R: [0.055, 0.2, 0.05] }); }

  // la seizième, sur ses tréteaux : trois couturières, le maître voilier qui mesure
  { const g = f.sub(0.4, 1.06, -0.06); for (const x of [-0.38, 0.38]) for (const s of [-1, 1]) g.tube([x + s * 0.05, 0, 0.06 * s], [x, 0.1, 0], 0.008, P0.postD, false, 4); plank(g, 0.105, 1.1, 0.2, P0.tapa, mat); g.box(0.2, 0.006, 0.12, 0.28, 0.127, 0, gay);
    folk(K, g, -0.3, -0.2, 0, cloth(3, 2), { long: true, skirt: P0.tapaBrown, L: [-0.03, 0.14, 0.08], R: [0.04, 0.15, 0.07], work: { s: 1, amp: 0.4, freq: 1.8 } }); folk(K, g, 0.08, 0.2, PI, cloth(3, 0), { long: true, skirt: gay, L: [-0.04, 0.14, 0.07], R: [0.03, 0.15, 0.08], work: { s: 1, amp: 0.4, freq: 1.6, phase: 1 } }); elder(S, g, 0.3, -0.21, 0, cloth(3, 4), { skirt: P0.tapaBrown, L: [-0.03, 0.14, 0.08], R: [0.04, 0.14, 0.08] });
    folk(S, g, -0.66, 0.04, PI / 2, cloth(3, 1), { hat: 'brim', L: [-0.02, 0.13, 0.1], R: [0.03, 0.18, 0.05] }); g.box(1.2, 0.003, 0.012, 0, 0.136, 0.05, 0xf0d050); basket(g, 0.62, 0, 0.14, 0.05, P2.lashRed); }

  // celui à qui une seule voile suffit, qui passe la sienne sur le dos, et la grand-mère qui fait non de la tête
  { const g = f.sub(-1.18, 0.92, 0.75); folk(S, g, 0, 0, 0, cloth(3, 4), { step: 0.045, L: [-0.05, 0.2, 0.05], R: [0.05, 0.2, 0.05] }); delta(g, 0, 0.25, -0.02, 0, 0.62, mat, P0.tapa, { rx: -0.12 }); }
  elder(K, f, -0.12, 0.86, -2.5, 0xb8683e, { skirt: P0.tapaBrown, bun: true, L: [-0.05, 0.1, 0.045], R: [0.05, 0.1, 0.045], look: { amp: 0.4, freq: 1.4 } });
  // les petits ont fait pareil avec la poule : trois étages
  { const g = f.sub(0.1, 0.52, 2.2); hen(g, 0, 0, 0, 0xa8603a); for (const s of [-1, 1]) g.tube([0.0, 0.05, s * 0.02], [0.0, 0.17, s * 0.045], 0.003, P0.bamboo, false, 3); for (let k = 0; k < 3; k++) { const h = up(g.sub(0, 0, PI / 2), 0.085 + k * 0.035); facet(h, [[-0.1, 0, -0.025], [0.1, 0, -0.025], [0.1, 0, 0.025], [-0.1, 0, 0.025]], [gay, P0.tapa, mat][k], true); } } kid(K, f, 0.0, 0.62, 0.9, cloth(3, 0), { L: [-0.05, 0.22, 0.04], R: [0.05, 0.22, 0.04] }); kid(S, f, 0.2, 0.66, -2.4, cloth(3, 2), { sit: true, y: 0.01, L: [-0.03, 0.05, 0.05], R: [0.03, 0.05, 0.05] });

  // l'essai d'avant n'avait que cinq voiles : le nez dans le sable, et son pilote très fier de ses bandages
  { const g = f.sub(1.24, 0.84, -2.3); const at: [number, number, number, number][] = [[0.13, -0.05, 0.02, 0.24], [0.2, 0.02, 0.05, 0.1], [0.27, -0.02, 0.1, -0.16], [0.03, 0.24, 0.16, 0.02], [0.018, -0.26, 0.24, -0.03]]; g.tube([0, 0.02, 0.22], [0, 0.2, -0.24], 0.034, P1.carved, false, 6); g.tube([0, 0.2, -0.24], [0, 0.25, -0.33], 0.014, P1.carved, false, 5); for (const s of [-1, 1]) g.tube([s * 0.12, 0, 0.06], [s * 0.1, 0.3, 0.12], 0.007, P0.bamboo, false, 4);
    at.forEach(([y, x, z, rz], k) => plank(g, y, 0.5, 0.12, k % 2 ? mat : dark(mat, 0.92), dark(mat, 0.84), { x, z: z - 0.06, rz })); folk(S, g, 0, -0.17, PI, cloth(3, 0), { y: 0.2, sit: true, L: [-0.05, 0.3, 0.05], R: [0.05, 0.42, 0.02] }); g.box(0.04, 0.014, 0.04, 0, 0.312, -0.17, 0xf6f2e8); g.tube([0.024, 0.11, -0.2], [0.03, 0.22, -0.3], 0.013, 0xf6f2e8, false, 5); }

  // les curieux derrière leur corde, au bord ; le chien assis devant ; l'établi, les perches, les copeaux
  for (let i = 0; i <= 5; i++) f.wall(0.006, 0.008, 0.08, 4, -1.3 + i * 0.24, 0, 1.36, P0.postD); rope(f, [-1.3, 0.07, 1.36], [-0.1, 0.07, 1.36], 0.012); for (const [x, c, r] of [[-1.2, 0, 2.9], [-0.98, 3, 3.3], [-0.72, 2, 3.0], [-0.3, 1, 2.9]] as number[][]) folk(S, f, x, 1.43, r, cloth(3, c), { hat: c === 3 ? 'brim' : undefined, long: c === 2, skirt: c === 2 ? P0.tapaBrown : undefined, L: c === 1 ? [-0.03, 0.2, 0.05] : undefined, R: c % 2 ? [0.03, 0.2, 0.05] : undefined }); sitDog(f, -0.52, 1.24, 2.8);
  { const g = f.sub(-1.24, -0.28, 0.2); g.box(0.36, 0.02, 0.13, 0, 0.09, 0, P0.post); for (const x of [-0.15, 0.15]) g.box(0.025, 0.09, 0.1, x, 0, 0, P0.postD); g.box(0.16, 0.004, 0.1, -0.06, 0.11, 0, 0xf4ecd8); g.box(0.09, 0.004, 0.002, -0.06, 0.1145, 0.02, 0x3a3432); g.box(0.09, 0.004, 0.002, -0.06, 0.1145, 0, 0x3a3432); g.box(0.09, 0.004, 0.002, -0.06, 0.1145, -0.02, 0x3a3432); gourd(g, 0.1, 0.11, 0, 1); for (let k = 0; k < 6; k++) g.tube([-0.3, 0.014 + (k > 3 ? 0.022 : 0), 0.13 + (k % 4) * 0.026], [0.36, 0.014 + (k > 3 ? 0.022 : 0), 0.15 + (k % 4) * 0.026], 0.011, k % 2 ? P0.bamboo : dark(P0.bamboo, 0.88), false, 4); } chips(f, -0.9, -0.1, 0.3, 14, 0xe0c890, 1717);
  streamer(K, f, 1.14, -1.36, 0.86, P0.bamboo, [P0.tapa, gay]); for (const [x, z] of [[-1.38, 0.62], [0.34, -0.42], [1.4, 0.4], [0.16, 1.38]]) gasLamp(f, x, z); cocotier(f, 1.27, -0.62, 0.86, 1721, { lean: 0.05, ry: 0.4, crown: 0.2 }); cocotier(f, -1.3, -0.72, 1.06, 1723, { lean: 0.04, ry: 2.6, crown: 0.2 }); for (const [x, z, s, q] of [[1.38, -0.3, 0.09, 3], [-1.4, 0.18, 0.1, 5], [0.96, 1.34, 0.08, 7], [0.8, -1.42, 0.08, 9]]) fern(f, x, z, s, q);
  for (let k = 0; k < 6; k++) { const x = -0.9 + k * 0.42; f.tube([x, 0, 1.18 + (k % 2) * 0.03], [x, 0.09, 1.18 + (k % 2) * 0.03], 0.004, P0.bamboo, false, 3); if (k > 2) facet(f, [[x, 0.092, 1.18 + (k % 2) * 0.03], [x, 0.05, 1.18 + (k % 2) * 0.03], [x + 0.06, 0.072, 1.18 + (k % 2) * 0.03]], k % 2 ? gay : P0.tapa, true); }

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[-0.7, 0.4, 0.66], [0.3, 0.75, 0.62], [0.95, 0.8, 0.46], [0.7, 0.0, 0.56]], sand, 1701); Q.add(new THREE.CircleGeometry(0.36, 10).rotateX(-PI / 2), PAD.x, 0.008, PAD.z, 0xf0e4c0);
  { const g = Q.sub(-0.12, -0.98); paepae(g, 0, 0, 2.1, 0.78, 0.07, 1711, { far: true }); const h = up(g, 0.07); h.shell('b', 1.76, 0.3, 0.02, 0, 0, -0.29, P1.mat); for (let k = 0; k <= 4; k++) h.shell('tb', 0.034, 0.34, 0.034, -0.86 + k * 0.43, 0, 0.27, P1.carved); palmRoof(h, 0, 0.31, 0, 1.26, 0.42, 0.42, { c: roof, far: true }); for (let k = 0; k < 4; k++) delta(h, -0.64 + k * 0.43, 0.2, 0.02, 0, 0.4, [mat, P0.tapa][k % 2], dark(mat, 0.88), { rx: -0.35, far: true }); }
  { const g = Q.sub(MACHINE.x, MACHINE.z, MACHINE.ry), N = SAILS - 1; canoeHull(g, 0, 0.085, 0, 1.0, 0.085, 0.1, P1.carved, { ry: -PI / 2, far: true }); canoeHull(g, -0.42, 0.05, 0.02, 0.62, 0.03, 0.045, P0.post, { ry: -PI / 2, far: true }); for (const x of [-0.33, 0.33]) g.tube([x * 0.6, 0.12, 0], [x + lean(N)[0], rung(N), lean(N)[1]], 0.012, P0.bamboo, false, 3); for (let k = 0; k < SAILS; k++) { const [x, z] = lean(k), c = k % 5 === 2 ? P0.tapa : k % 7 === 5 ? gay : k % 2 ? mat : dark(mat, 0.93); plank(g, rung(k), 1.06 - k * 0.012 + (k % 3) * 0.03, 0.19, c, dark(c, 0.9), { x, z, rz: k === 11 ? 0.1 : 0, far: true }); } for (let k = 1; k < SAILS; k += 3) for (const s of [-1, 1]) { const [x, z] = lean(k); g.shell('b', 0.036, 0.042, 0.036, x + s * (0.47 - k * 0.005), rung(k) - 0.052, z + 0.118, LIT, 'neon'); } g.add(new THREE.OctahedronGeometry(0.05), -0.12, rung(N) + 0.1, lean(N)[1], 0x26242a); dot(g, 0, 0.13, -0.06, cloth(3, 4), 0.08); dot(g, 0.37, 1.14, 0.09, cloth(3, 1)); }
  { const g = Q.sub(0.4, 1.06, -0.06); plank(g, 0.105, 1.1, 0.2, P0.tapa, mat, { far: true }); dot(g, -0.3, 0, -0.2, cloth(3, 2)); dot(g, 0.08, 0, 0.2, cloth(3, 0)); dot(g, 0.3, 0, -0.21, cloth(3, 4)); } { const g = Q.sub(-1.18, 0.92, 0.75); dot(g, 0, 0, 0, cloth(3, 4)); delta(g, 0, 0.25, -0.02, 0, 0.62, mat, P0.tapa, { rx: -0.12, far: true }); } { const g = Q.sub(1.24, 0.84, -2.3); g.tube([0, 0.02, 0.22], [0, 0.22, -0.28], 0.034, P1.carved, false, 3); plank(g, 0.13, 0.5, 0.12, mat, dark(mat, 0.86), { x: -0.05, rz: 0.24, far: true }); plank(g, 0.25, 0.5, 0.12, mat, dark(mat, 0.86), { rz: -0.14, z: 0.06, far: true }); } for (const [x, c] of [[-1.2, 0], [-0.98, 3], [-0.72, 2], [-0.3, 1]]) dot(Q, x, 0, 1.43, cloth(3, c)); dot(Q, -0.12, 0, 0.86, 0xb8683e); cocotier(Q, 1.25, -0.62, 0.86, 1721, { lean: 0.05, ry: 0.4, crown: 0.2, far: true }); cocotier(Q, -1.3, -0.72, 1.06, 1723, { lean: 0.04, ry: 2.6, crown: 0.17, far: true });
}

// ---------- Âge 4 : l'arbre ----------

const TREE = { x: -0.62, z: -0.5 }, CY = 1.12;
/** La boule de feuillage : ses touffes [x, y, z, rayon], autour du tronc */
const TUFTS: [number, number, number, number][] = [[0, 0.34, 0, 0.4], [0.36, 0.2, 0.2, 0.34], [-0.34, 0.22, 0.16, 0.34], [0.12, 0.2, -0.38, 0.34], [-0.26, 0.18, -0.3, 0.32], [0.02, 0.16, 0.44, 0.32], [0.56, -0.06, 0, 0.3], [-0.54, -0.05, -0.04, 0.3], [0.4, -0.08, 0.42, 0.28], [-0.38, -0.08, 0.44, 0.28], [0.42, -0.06, -0.4, 0.28], [-0.4, -0.06, -0.46, 0.27], [0.0, -0.1, 0.62, 0.24], [0, -0.1, -0.6, 0.26]];
/** Les ailes prises dans l'arbre : place autour du tronc, cap, tangage, roulis, couleurs ; `true` : le pilote pend dessous */
const CAUGHT: [number, number, number, number, number, number, number, boolean?][] = [[0.12, 0.62, 0.34, 2.6, 0.7, 0.2, 0], [0.62, 0.3, 0.42, 3.6, 0.5, -0.3, 1, true], [-0.5, 0.36, 0.42, 2.4, 0.6, 0.35, 2], [0.06, 0.14, 0.76, 3.1, 0.3, 0.1, 3, true], [0.84, 0.06, 0.04, 4.5, 0.35, 0.25, 4, true], [-0.7, 0.08, 0.24, 1.85, 0.35, -0.2, 0, true], [-0.3, 0.6, -0.3, 0.7, 0.8, 0.3, 1], [0.34, 0.5, -0.42, 5.8, 0.8, -0.2, 2], [-0.54, 0.0, 0.66, 2.3, -0.2, 0.4, 4, true], [0.52, -0.04, -0.64, 5.7, 0.2, 0.2, 3], [-0.12, 0.2, -0.74, 6.1, 0.4, -0.2, 0, true], [-0.58, 0.12, -0.52, 0.8, 0.5, 0.3, 1, true]];

/** Un pilote pendu à sa sangle, l'aile au-dessus de lui */
function dangling(K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number, o: Parameters<typeof folk>[6] = {}) { f.tube([x, y + 0.13, z], [x, y + 0.34, z], 0.004, NIGHT, false, 3); const g = folk(K, f, x, z, ry, c, { y, step: 0.018, ...o }); g.shell('b', 0.06, 0.016, 0.04, 0, y + 0.085, 0, NIGHT); return g; }

function gliderTree(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), INK = [[0xe05a3a, 0xf0b83a, 0x3a78b8, 0xf6f2e8, 0xd87898], [0x3a78b8, 0xe05a3a, 0xf6f2e8, 0xf0b83a, 0x7a62b0], [0xf0b83a, 0x4a9a62, 0xe05a3a, 0xd87898, 0xf6f2e8]][v], leaf = [0x4e8a3a, 0x5a9440, 0x46803e][v], way = 0x8a8e90, WZ = 0.92, white = 0xf6f4ee, wood = P4.glulam;
  soil(f, [[TREE.x, TREE.z, 0.6], [0.7, -0.5, 0.5], [0.72, 0.1, 0.52]], 0xd8c8a0, 1731);
  // la piste : immense, droite, balisée, sans un seul obstacle ; personne dessus
  f.box(2.92, 0.014, 0.62, 0, -0.004, WZ, way); for (const s of [-1, 1]) f.box(2.86, 0.003, 0.02, 0, 0.0105, WZ + s * 0.27, white); for (let i = 0; i < 7; i++) f.box(0.16, 0.003, 0.03, -0.72 + i * 0.3, 0.0105, WZ, white); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) f.box(0.2, 0.003, 0.03, s * 1.3, 0.0105, WZ - 0.2 + k * 0.08, white);
  facet(f, [[-0.98, 0.0115, WZ - 0.13], [-0.98, 0.0115, WZ + 0.13], [-0.8, 0.0115, WZ]], INK[1]); for (let k = 0; k < 12; k++) for (const s of [-1, 1]) f.box(0.022, 0.018, 0.022, -1.38 + k * 0.251, 0, WZ + s * 0.33, k % 2 ? 0xfff0c0 : INK[0], 'neon');
  // et la cible, large et ronde, où ne se posent que ceux du jeu
  landing(f, white, [P1.nacre, INK[0]], 'neon'); for (const [r, c] of [[0.27, INK[0]], [0.18, white], [0.09, INK[0]]] as [number, number][]) f.add(new THREE.CircleGeometry(r, 14).rotateX(-PI / 2), PAD.x, 0.0075 + (0.3 - r) * 0.006, PAD.z, c);

  // l'arbre : ses racines, son tronc, les grosses branches, la boule de feuillage
  const T = f.sub(TREE.x, TREE.z);
  T.wall(0.1, 0.15, 0.95, 8, 0, 0, 0, 0x7a6048); for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3; T.tube([Math.cos(a) * 0.09, 0.2, Math.sin(a) * 0.09], [Math.cos(a) * 0.27, 0.0, Math.sin(a) * 0.27], 0.034, k % 2 ? 0x7a6048 : 0x6a523c, false, 4); const b = k * 0.9; T.tube([Math.cos(b) * 0.05, 0.78, Math.sin(b) * 0.05], [Math.cos(b) * 0.44, 1.06, Math.sin(b) * 0.44], 0.03, 0x6a523c, false, 4); }
  TUFTS.forEach(([x, y, z, r], k) => T.add(new THREE.IcosahedronGeometry(r).scale(1.08, 0.82, 1.08), x, CY + y, z, dark(leaf, [1, 1.12, 0.88][k % 3]), false, 0, 0, k * 1.3));
  // les ailes prises dedans, à tous les étages, et leurs pilotes au bout de la sangle
  CAUGHT.forEach(([x, y, z, ry, rx, rz, c]) => delta(T, x, CY + y, z, ry, 0.66, INK[c], INK[(c + 3) % 5], { rx, rz, glow: 'neon' }));
  dangling(K, T, 0.68, 0.94, 0.5, 0.6, cloth(4, 1), { L: [-0.03, 1.04, 0.07], R: [0.03, 1.04, 0.07] }); { const g = T.sub(0.68, 0.5, 0.6); facet(g, [[-0.07, 1.0, 0.075], [0, 1.0, 0.095], [0, 1.1, 0.095], [-0.07, 1.1, 0.075]], 0xf6f2e6, true); facet(g, [[0, 1.0, 0.095], [0.07, 1.0, 0.075], [0.07, 1.1, 0.075], [0, 1.1, 0.095]], 0xe6e2d6, true); } // il lit son journal
  dangling(S, T, 0.08, 0.78, 0.86, 0.1, cloth(4, 2), { L: [-0.05, 0.86, 0.02], R: [0.05, 0.96, 0.05] }); T.cup(0.02, 0.012, 0.03, 6, 0.09, 0.965, 0.92, 0xf0b83a); // il a son verre
  dangling(K, T, 0.92, 0.7, 0.06, 1.4, cloth(4, 4), { work: { s: 1, amp: 0.5, freq: 3 }, L: [-0.05, 0.78, 0.02], R: [0.06, 0.93, 0.03] }); // il fait signe à la vedette suivante
  { const g = dangling(S, T, -0.92, 0.72, 0.2, -0.9, 0xb8683e, { hair: 0xe8e4dc, long: true, L: [-0.03, 0.8, 0.06], R: [0.03, 0.8, 0.06] }); g.box(0.05, 0.05, 0.012, 0, 0.74, 0.066, INK[4]); for (const s of [-1, 1]) g.tube([s * 0.03, 0.79, 0.066], [-s * 0.02, 0.84, 0.075], 0.003, 0xd8d8d8, false, 3); } // elle tricote
  kid(S, T, -0.58, 0.8, -0.5, cloth(4, 3), { y: 0.96, step: 0.03, L: [-0.06, 1.18, 0], R: [0.06, 1.18, 0] }); T.tube([-0.58, 0.84, 0.8], [-0.56, 1.06, 0.7], 0.004, NIGHT, false, 3);

  // au dos : l'un compte les nuages, l'autre a fini par s'asseoir dans sa sangle
  dangling(S, T, -0.12, 0.76, -0.84, 3.2, cloth(4, 0), { L: [-0.05, 0.84, 0.02], R: [0.05, 0.99, 0.05] }); dangling(S, T, -0.7, 0.72, -0.6, 4.1, cloth(4, 3), { sit: true, hat: 'cap', L: [-0.03, 0.8, 0.05], R: [0.03, 0.8, 0.05] });
  // deux qui trinquent, d'une sangle à l'autre
  dangling(S, T, 0.34, 0.86, 0.79, 0.9, cloth(4, 3), { L: [-0.05, 0.94, 0.02], R: [0.02, 1.0, 0.07] }); dangling(S, T, 0.52, 0.86, 0.68, -1.2, cloth(4, 0), { long: true, L: [-0.02, 1.0, 0.07], R: [0.05, 0.94, 0.02] }); for (const d of [-0.014, 0.014]) T.cup(0.013, 0.009, 0.026, 5, 0.43 + d, 1.0, 0.75 - d * 0.5, INK[1]);
  // tout en haut, la sieste sur le feuillage, le chapeau sur le nez ; la sterne a fait son nid dans une aile
  tilted(T, 0.2, CY + 0.66, 0.02, 0.5, PI / 2, (h) => { folk(S, h, 0, 0, 0, cloth(4, 2), { y: -0.1, L: [-0.05, 0.11, 0.04], R: [0.05, 0.22, 0.01] }); h.cyl(0.05, 0.05, 0.006, 8, 0, 0.12, 0.045, 0xe8d49a); });
  T.cup(0.055, 0.03, 0.035, 8, 0.13, CY + 0.68, 0.36, 0x9a7a4a); tern(T, 0.13, (CY + 0.705) / 1.3, 0.36, 0.8, false, 1.3);
  // au pied : le chat, pour une fois, attend en bas ; la mère, l'assiette à la main, crie que c'est prêt
  cat(T, 0.42, 0.56, 3.6, 0xe08a3a); { const g = folk(K, T, 0.1, 0.92, 2.95, cloth(4, 2), { long: true, skirt: NIGHT, L: [-0.03, 0.24, 0.03], R: [0.07, 0.16, 0.05], work: { s: 1, amp: 0.2, freq: 1.6 } }); g.cyl(0.036, 0.026, 0.01, 8, 0.07, 0.168, 0.07, white); g.ball(0.016, 0.07, 0.185, 0.07, INK[1]); }

  // le bar du club, monté dans l'arbre puisque tout le monde y est : le plancher, le comptoir, les tabourets, les loupiotes
  { const Y = 0.42, R = 0.45; T.cyl(R, R, 0.022, 12, 0, Y, 0, wood); T.wall(R + 0.002, R + 0.002, 0.03, 12, 0, Y - 0.006, 0, P4.glulamD); for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.2; T.tube([Math.cos(a) * 0.12, 0.16, Math.sin(a) * 0.12], [Math.cos(a) * 0.38, Y, Math.sin(a) * 0.38], 0.014, P4.glulamD, false, 4); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2, b = ((k + 1) / 12) * PI * 2, q = R - 0.012; if (k === 1) continue; T.wall(0.005, 0.005, 0.1, 3, Math.cos(a) * q, Y + 0.02, Math.sin(a) * q, P4.steel); T.tube([Math.cos(a) * q, Y + 0.12, Math.sin(a) * q], [Math.cos(b) * q, Y + 0.12, Math.sin(b) * q], 0.005, P4.steel, false, 3); T.ball(0.012, Math.cos(a) * 0.5, Y + 0.24 - (k % 2) * 0.03, Math.sin(a) * 0.5, [0xffe0a0, INK[0], INK[1]][k % 3], 'neon'); T.tube([Math.cos(a) * 0.5, Y + 0.255 - (k % 2) * 0.03, Math.sin(a) * 0.5], [Math.cos(b) * 0.5, Y + 0.225 + (k % 2) * 0.03, Math.sin(b) * 0.5], 0.002, NIGHT, false, 3); }
    const B = up(T, Y + 0.022); B.add(new THREE.CylinderGeometry(0.21, 0.21, 0.095, 10, 1, true, -0.3, 2.6), 0, 0.0475, 0, P4.concrete); B.add(new THREE.RingGeometry(0.15, 0.235, 10, 1, -PI / 2 + 0.05, 2.6).rotateX(-PI / 2), 0, 0.096, 0, wood); for (const [a, c] of [[0.5, 0], [0.95, 1], [1.5, 3]]) { B.cup(0.012, 0.008, 0.024, 5, Math.sin(a) * 0.195, 0.097, Math.cos(a) * 0.195, INK[c]); }
    folk(K, B, 0.09, 0.115, 0.5, white, { apron: NIGHT, L: [-0.03, 0.12, 0.07], R: [0.04, 0.14, 0.06], work: { s: 1, amp: 0.5, freq: 2.4 } }); for (const [a, c] of [[0.1, 0], [0.75, 2], [1.45, 3]]) { const x = Math.sin(a) * 0.32, z = Math.cos(a) * 0.32; B.wall(0.006, 0.014, 0.05, 4, x, 0, z, P4.steel); B.cyl(0.024, 0.024, 0.008, 7, x, 0.048, z, INK[1]); folk(S, B, x, z, a + PI, cloth(4, c), { y: 0.056, sit: true, L: [-0.03, 0.11, 0.07], R: [0.04, 0.12, 0.07] }); }
    // le serveur passe les verres au bout d'une perche, à ceux qui pendent
    folk(S, B, -0.24, 0.3, -0.1, white, { apron: INK[0], L: [-0.02, 0.15, 0.06], R: [0.03, 0.13, 0.05] }); B.tube([-0.2, 0.12, 0.3], [-0.42, 0.42, 0.62], 0.005, P0.bamboo, false, 3); B.cyl(0.035, 0.03, 0.006, 7, -0.42, 0.42, 0.62, P4.steel); B.cup(0.014, 0.01, 0.026, 5, -0.42, 0.426, 0.62, INK[0]);
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.5; T.wall(0.03, 0.045, 0.04, 6, Math.cos(a) * 0.3, Y + 0.3, Math.sin(a) * 0.3, [INK[0], INK[1]][k % 2], 'neon'); T.add(new THREE.CircleGeometry(0.043, 6).rotateX(PI / 2), Math.cos(a) * 0.3, Y + 0.302, Math.sin(a) * 0.3, 0xffe6b0, 'neon'); }
    // l'escalier qui tourne autour du tronc
    for (let k = 0; k < 9; k++) { const a = -0.2 + k * 0.16, r = 0.54; T.box(0.15, 0.014, 0.07, Math.cos(a) * r, 0.03 + k * 0.046, Math.sin(a) * r, k % 2 ? wood : P4.glulamD, false, 0, -a); T.wall(0.005, 0.005, 0.03 + k * 0.046, 3, Math.cos(a) * (r + 0.05), 0, Math.sin(a) * (r + 0.05), P4.steel); } folk(S, T, Math.cos(0.6) * 0.54, Math.sin(0.6) * 0.54, -0.7, cloth(4, 0), { y: 0.28, step: 0.04 }); }

  // celui qui les cueille, une longue perche et son filet ; ceux qu'il a déjà cueillis, roulés dans la caisse
  { const g = f.sub(-1.24, 0.24, 0.5); folk(K, g, 0, 0, 0, 0xe0a03a, { hat: 'brim', L: [-0.02, 0.19, 0.06], R: [0.03, 0.15, 0.06], work: { s: 1, amp: 0.12, freq: 1.4 } }); g.tube([0.02, 0.1, 0.03], [0.02, 0.98, 0.26], 0.007, P0.bamboo, false, 4); g.add(new THREE.TorusGeometry(0.05, 0.006, 3, 8).rotateX(PI / 2), 0.02, 1.0, 0.3, P4.steel); g.cone(0.05, 0.08, 6, 0.02, 0.92, 0.3, white); }
  f.box(0.34, 0.09, 0.2, -1.2, 0, 0.52, wood); for (let k = 0; k < 4; k++) f.tube([-1.31 + k * 0.075, 0.06, 0.46], [-1.34 + k * 0.095, 0.42 - (k % 2) * 0.05, 0.56], 0.021, INK[k], false, 5);
  // l'agent de piste, qui montre la piste, la cible, tout ; son collègue n'y croit plus
  folk(K, f, -0.1, 0.48, -2.3, 0xf08a3a, { hat: 'cap', L: [-0.09, 0.24, 0.02], R: [0.09, 0.24, 0.02], work: { s: 1, amp: 0.7, freq: 3.2, axis: [0, 0, 1], tool: (h, a) => h.box(0.03, 0.07, 0.008, a[0], a[1], a[2], INK[0], 'neon') } }); { const g = f.sub(-0.1, 0.48, -2.3); g.box(0.03, 0.07, 0.008, -0.09, 0.24, 0.02, INK[0], 'neon'); }
  { const g = f.sub(0.44, 0.52, -0.4); g.box(0.09, 0.008, 0.09, 0, 0.055, 0, INK[2]); g.box(0.09, 0.09, 0.008, 0, 0.06, -0.045, INK[2]); for (const s of [-1, 1]) for (const z of [-0.035, 0.035]) g.box(0.008, 0.055, 0.008, s * 0.036, 0, z, P4.steel); folk(S, g, 0, 0, 0, 0xf08a3a, { y: 0.063, sit: true, hat: 'cap', L: [-0.02, 0.15, 0.04], R: [0.02, 0.15, 0.04] }); }
  // le tableau du club : un arbre, et le nombre de jours sans
  { const g = f.sub(1.18, 0.52, -0.35); for (const s of [-1, 1]) g.box(0.02, 0.36, 0.02, s * 0.17, 0, 0, P4.glulamD); g.box(0.42, 0.22, 0.024, 0, 0.17, 0, NIGHT); g.add(new THREE.CircleGeometry(0.056, 10), -0.1, 0.3, 0.014, leaf, 'neon'); g.box(0.018, 0.07, 0.004, -0.1, 0.19, 0.014, 0xa07850, 'neon'); facet(g, [[-0.075, 0.32, 0.017], [-0.15, 0.35, 0.017], [-0.11, 0.29, 0.017]], INK[0], true, 'neon'); neonWord(g, '0', 0.09, 0.2, 0.016, 1.9, 0xffe0a0, 0xffe0a0); }

  // le club, au fond : arcs de bois lamellé, coque blanche, la rangée d'ailes roulées, le banc, la manche à air
  { const g = f.sub(0.74, -1.06), y = 0.36; g.shell('b', 1.24, 0.03, 0.62, 0, 0, 0, P4.concreteD); for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) g.tube([-0.52 + k * 0.26, 0.03, s * 0.25], [-0.52 + k * 0.26, y + 0.04, s * 0.17], 0.013, wood, false, 4); g.shell('b', 1.06, 0.3, 0.012, 0, 0.03, -0.24, P4.glass, true); for (let k = 0; k <= 8; k++) g.box(0.012, 0.3, 0.018, -0.53 + k * 0.1325, 0.03, -0.238, P4.glulamD); hullRoof(g, 0, y, 0, 0.72, 0.38, 0.2, { c: P4.concrete }); tapaBand(g, 0, y - 0.03, 0.27, 0.9, 0.04, { kind: 'losanges' });
    for (let k = 0; k < 8; k++) g.tube([-0.4 + k * 0.062, 0.03, 0.02], [-0.4 + k * 0.062, 0.3, -0.06], 0.02, INK[k % 5], false, 5); g.box(0.52, 0.012, 0.03, -0.18, 0.2, -0.0, P4.glulamD); g.box(0.36, 0.09, 0.1, 0.32, 0.03, 0.06, wood); folk(S, g, 0.32, -0.04, 0, cloth(4, 4), { y: 0.03, L: [-0.05, 0.15, 0.06], R: [0.05, 0.15, 0.06] }); folk(S, g, 0.26, 0.24, PI + 0.2, cloth(4, 2), { step: 0.02 }); delta(g, 0.16, y + 0.24, 0.03, 2.5, 0.62, INK[4], INK[1], { rx: 0.25, rz: 0.3 }); } // celui-là a même raté l'arbre
  streamer(K, f, 1.4, -0.52, 0.8, P4.steel, [INK[0], white]);
  // celui qui tourne autour, et qui sait très bien comment ça va finir
  { const c = f.w(TREE.x, 0, TREE.z), R = f.on(K.turn(c, [0, 1, 0], -0.35), c), x = TREE.x, z = TREE.z + 0.86, y = CY + 0.62; delta(R, x, y, z, PI / 2, 0.6, INK[2], INK[3], { rz: 0.3, bar: true }); R.tube([x - 0.1, y - 0.1, z], [x + 0.05, y - 0.09, z], 0.02, cloth(4, 2), false, 5); R.box(0.034, 0.036, 0.034, x + 0.065, y - 0.105, z, 0x9a6a44); R.box(0.012, 0.012, 0.05, x + 0.086, y - 0.09, z, 0x9a6a44); }
  for (const [x, z, r] of [[-1.38, -0.08, 0.8], [0.12, -0.72, 0.4], [1.4, -0.16, -1.6], [-0.4, 1.36, PI], [0.9, 1.36, PI]]) lamp4(f, x, z, r, 0.34); for (const [x, z, s, q] of [[-1.36, -1.3, 0.12, 3], [0.02, -1.36, 0.1, 5], [1.42, -1.36, 0.1, 7], [-1.42, 1.36, 0.09, 9]]) fern(f, x, z, s, q); 
  // la famille venue voir, sur sa natte : on ne regarde pas la piste
  { const g = f.sub(-0.98, 1.38, PI); g.box(0.5, 0.005, 0.15, 0, 0, 0, P1.mat); for (let k = 0; k < 3; k++) folk(S, g, -0.16 + k * 0.15, 0, 0.1, cloth(4, k + 1), { y: 0.008, sit: true, R: k === 1 ? [0.05, 0.2, 0.06] : undefined }); }

  if (!K.far) return;
  const Q = new Lean(K.far()), t = Q.sub(TREE.x, TREE.z); Q.box(2.92, 0.014, 0.62, 0, -0.004, WZ, way); for (const s of [-1, 1]) { Q.plate(2.86, 0.003, 0.03, 0, 0.0105, WZ + s * 0.27, white); Q.plate(0.2, 0.003, 0.4, s * 1.3, 0.0105, WZ, white); } Q.plate(2.0, 0.003, 0.03, 0.1, 0.0105, WZ, white); for (const [r, c] of [[0.35, white], [0.26, INK[0]], [0.16, white]] as [number, number][]) Q.add(new THREE.CircleGeometry(r, 10).rotateX(-PI / 2), PAD.x, 0.008 + (0.4 - r) * 0.01, PAD.z, c);
  t.wall(0.1, 0.18, 0.95, 5, 0, 0, 0, 0x7a6048); TUFTS.forEach(([x, y, z, r], k) => t.add(k < 6 ? new THREE.IcosahedronGeometry(r).scale(1.08, 0.82, 1.08) : new THREE.OctahedronGeometry(r * 1.03).scale(1.08, 0.86, 1.08), x, CY + y, z, dark(leaf, [1, 1.12, 0.88][k % 3]), false, 0, 0, k * 1.3)); CAUGHT.forEach(([x, y, z, ry, rx, rz, c, hang]) => { delta(t, x, CY + y, z, ry, 0.66, INK[c], INK[(c + 3) % 5], { rx, rz, far: true, glow: 'neon' }); if (hang) dot(t, x * 1.08, CY + y - 0.34, z * 1.12, cloth(4, c)); });
  t.cyl(0.45, 0.45, 0.03, 8, 0, 0.42, 0, wood); t.add(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 10, 1, true), 0, 0.66, 0, 0xffe0a0, true); dot(t, 0.1, 0.44, 0.32, cloth(4, 0)); dot(t, 0.26, 0.44, 0.22, cloth(4, 2)); { const g = Q.sub(0.74, -1.06); g.box(1.06, 0.3, 0.02, 0, 0.03, -0.24, P4.glass, true); for (const x of [-0.52, 0, 0.52]) g.box(0.03, 0.36, 0.03, x, 0.02, 0.2, wood); hullRoof(g, 0, 0.36, 0, 0.72, 0.38, 0.2, { c: P4.concrete, far: true }); g.box(0.5, 0.26, 0.04, -0.18, 0.03, -0.02, INK[1]); }
  { const g = Q.sub(1.18, 0.52, -0.35); g.box(0.42, 0.22, 0.024, 0, 0.17, 0, NIGHT); g.plate(0.1, 0.13, 0.004, -0.1, 0.2, 0.013, leaf, 'neon'); g.plate(0.08, 0.14, 0.004, 0.09, 0.2, 0.013, 0xffe0a0, 'neon'); } dot(Q, -0.1, 0, 0.48, 0xf08a3a); dot(Q, -1.24, 0, 0.24, 0xe0a03a); Q.box(0.5, 0.12, 0.08, -0.98, 0, 1.38, cloth(4, 2));
}

// ---------- Âge 5 : le fil ----------

/** Les mâts et les deux fils, tendus de l'un à l'autre : celui du haut, celui du bas un peu en avant */
const MASTS: [number, number][] = [[-1.34, 0.82], [-1.28, -1.06], [0.12, -1.34], [1.36, -1.12]], HI = [1.26, 0.95];
/** Un point du fil `w` (0 : le haut) entre les mâts `k` et `k + 1`, et le cap de qui s'y assoit : vers le milieu du terrain */
function wireAt(k: number, w: number, t: number): [number, number, number, number] {
  const [ax, az] = MASTS[k], [bx, bz] = MASTS[k + 1], L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L, s = nx * -ax + nz * -az > 0 ? 1 : -1, off = (w ? 0.075 : -0.075) * s;
  return [ax + (bx - ax) * t + nx * off, HI[w] - 0.24 * t * (1 - t), az + (bz - az) * t + nz * off, Math.atan2(nx * s, nz * s)];
}
/** Deux ailes de nacre au dos d'un pilote (repère du pilote, les épaules à la hauteur `y`) : repliées, ou ouvertes de `open` */
function wings(g: Lean, y: number, c: number, tip: number, open = 0, wrap = false) {
  for (const s of [-1, 1]) {
    const P: V3[] = wrap ? [[s * 0.03, y + 0.02, -0.03], [s * 0.062, y - 0.02, 0.0], [s * 0.045, y - 0.1, 0.045], [s * 0.004, y - 0.05, 0.05], [s * 0.006, y + 0.045, 0.036]] : open ? [[s * 0.02, y, -0.02], [s * 0.12, y + 0.06 + open * 0.06, -0.03], [s * 0.3, y + open * 0.16, -0.04], [s * 0.2, y - 0.04 + open * 0.06, -0.045], [s * 0.05, y - 0.07, -0.03]] : [[s * 0.012, y + 0.005, -0.022], [s * 0.05, y + 0.065, -0.04], [s * 0.07, y - 0.02, -0.05], [s * 0.045, y - 0.17, -0.06], [s * 0.014, y - 0.09, -0.035]];
    facet(g, P, c, true); if (!wrap) facet(g, [P[1], P[2], [P[2][0] * 0.94, P[2][1] - 0.02, P[2][2] - 0.004], [P[1][0] * 0.94, P[1][1] - 0.016, P[1][2] - 0.004]], tip, true, 'neon');
  }
}
/** Les oiseaux de la terrasse : sterne, noddi, fou à pieds rouges, debout, tournés vers +z */
function diner(f: Lean, x: number, y: number, z: number, ry: number, kind: number, s = 1) {
  const g = up(f, y).sub(x, z, ry, s), c = [0xf6f3ec, 0x4a4248, 0xf2ead8][kind], w = [0xd8d4cc, 0x36303a, 0x5a4a44][kind], b = [0x2a2a30, 0x2a2a30, 0x8ab0d0][kind];
  g.add(new THREE.OctahedronGeometry(0.026).scale(0.8, 1.05, 1.35), 0, 0.045, 0, c, false, 0, -0.6); g.add(new THREE.OctahedronGeometry(0.0165), 0, 0.083, 0.022, kind === 1 ? 0xd8d4d0 : c); facet(g, [[-0.005, 0.084, 0.035], [0.005, 0.084, 0.035], [0, 0.079, 0.066]], b, true); for (const k of [-1, 1]) { facet(g, [[k * 0.019, 0.066, 0.012], [k * 0.026, 0.04, -0.004], [k * 0.008, 0.014, -0.066]], w, true); g.box(0.005, 0.022, 0.005, k * 0.009, 0, 0.004, kind === 2 ? 0xd84a3a : 0x3a3a40); }
}

function onTheWire(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), nacre = P5.shell, gay = [0xf0c8a8, 0xd8c8f0, 0xf0dca0][v], wing = [0xf6f2f0, 0xf2ecf4, 0xf8f2e4][v], tip = [P5.neon, 0xc8a0ff, P5.neon][v];
  soil(f, [[0.1, 0.5, 0.86], [-0.5, -0.3, 0.7], [0.75, 0.05, 0.6], [0.4, -0.6, 0.5]], 0xe6dcc8, 1741); landing(f, P5.shellD, [P5.neon, P5.neon2], 'neon'); f.add(new THREE.RingGeometry(0.2, 0.215, 14).rotateX(-PI / 2), PAD.x, 0.0095, PAD.z, P5.neon, 'neon');

  // les mâts de nacre, courbes comme des étraves, leur traverse et leurs perles
  MASTS.forEach(([x, z], k) => { const a = Math.atan2(-x, -z), g = f.sub(x, z, a); g.cup(0.05, 0.08, 0.05, 8, 0, 0, 0, P0.basaltL); const P: V3[] = [[0, 0.04, 0], [0, 0.5, -0.03], [0, 1.0, -0.02], [0, 1.36, 0.05], [0, 1.47, 0.12]]; for (let i = 0; i < 4; i++) g.tube(P[i], P[i + 1], 0.026 - i * 0.0045, i % 2 ? P5.shellD : nacre, false, 6); g.ball(0.026, 0, 1.49, 0.135, P5.neon2, 'neon'); for (const w of [0, 1]) { g.box(0.03, 0.022, 0.24, 0, HI[w] - 0.012, 0, P5.shellD); g.wall(0.03, 0.03, 0.012, 7, 0, HI[w] - 0.08, -0.02, P5.neon, 'neon'); } if (k === 0) g.tube([0, 1.2, 0], [0, 0.0, -0.1], 0.004, P5.shellD, false, 3); });
  // les deux fils, qui luisent la nuit
  for (let k = 0; k < 3; k++) for (const w of [0, 1]) for (let i = 0; i < 6; i++) { const a = wireAt(k, w, i / 6), b = wireAt(k, w, (i + 1) / 6); f.tube([a[0], a[1], a[2]], [b[0], b[1], b[2]], 0.0055, P5.neon, 'neon', 3); }

  // tout le club, posé en rang : on cause, on dort, on tricote, on balance les pieds
  const sit = (k: number, w: number, t: number, i: number, o: Parameters<typeof folk>[6] & { wrap?: boolean; turn?: number; small?: boolean } = {}) => {
    const [x, y, z, a] = wireAt(k, w, t), g0 = f.sub(x, z, a + (o.turn ?? 0), o.small ? 0.74 : 1), Y = y / (o.small ? 0.74 : 1); const g = folk(o.work || o.look ? K : S, g0, 0, 0, 0, cloth(5, i), { sit: true, ...o, y: Y + 0.004, L: o.L ? [o.L[0], Y + o.L[1], o.L[2]] : [-0.05, Y + 0.02, 0.012], R: o.R ? [o.R[0], Y + o.R[1], o.R[2]] : [0.05, Y + 0.02, 0.012] });
    wings(g, Y + 0.085, i % 3 === 1 ? gay : wing, tip, 0, o.wrap); return up(g, Y);
  };
  // (le long du fond : la bavarde, ceux qui l'écoutent, le dormeur la tête sous l'aile, le couple)
  sit(1, 0, 0.1, 1, { turn: 0.3 }); sit(1, 0, 0.19, 2, { turn: -0.5, work: { s: 1, amp: 0.6, freq: 2.2 }, R: [0.05, 0.1, 0.05], long: true }); sit(1, 0, 0.3, 0, { turn: 0.5 }); sit(1, 0, 0.4, 3, { turn: 0.4 }); sit(1, 0, 0.55, 4, { wrap: true }); sit(1, 0, 0.7, 2, { turn: 0.25, R: [0.055, 0.06, 0.0] }); sit(1, 0, 0.775, 1, { turn: -0.25, long: true }); sit(1, 0, 0.9, 3);
  sit(1, 1, 0.24, 4, { hat: 'brim' }); sit(1, 1, 0.36, 1, { wrap: true }); sit(1, 1, 0.5, 0); { const g = sit(1, 1, 0.64, 2, { hair: 0xe8e4dc, long: true, L: [-0.03, 0.06, 0.05], R: [0.03, 0.06, 0.05], work: { s: 1, amp: 0.3, freq: 4 } }); g.box(0.05, 0.12, 0.01, 0, -0.07, 0.056, 0xd87890); } sit(1, 1, 0.8, 3, { small: true });
  sit(2, 0, 0.14, 0, { turn: 0.2 }); sit(2, 0, 0.26, 4); sit(2, 0, 0.42, 2, { wrap: true }); sit(2, 0, 0.62, 1, { R: [0.04, 0.13, 0.03], L: [-0.05, 0.02, 0.01], look: { amp: 0.5, freq: 0.7 } }); sit(2, 0, 0.8, 3); sit(2, 1, 0.3, 3, { small: true }); sit(2, 1, 0.42, 0, { small: true }); sit(2, 1, 0.7, 1, { long: true });
  sit(0, 0, 0.2, 2); sit(0, 0, 0.32, 0, { turn: 0.3 }); sit(0, 0, 0.42, 3, { turn: -0.3, L: [-0.03, 0.1, 0.05] }); sit(0, 0, 0.66, 4, { wrap: true }); sit(0, 0, 0.84, 1); sit(0, 1, 0.26, 4); sit(0, 1, 0.52, 2, { long: true }); sit(0, 1, 0.62, 1);
  // plus de place au bout : il s'accroche comme il peut ; et une autre arrive en battant des ailes, on se pousse
  { const [x, y, z, a] = wireAt(0, 1, 0.8), g = folk(S, f, x, z, a, cloth(5, 3), { y: y - 0.25, step: 0.03, L: [-0.045, y - 0.01, 0], R: [0.045, y - 0.01, 0] }); wings(g, y - 0.11, gay, tip, 0.1); }
  { const [x, y, z, a] = wireAt(2, 0, 0.52), pv = f.w(x, y + 0.2, z), W = f.on(K.sway(pv, [Math.cos(a), 0, -Math.sin(a)], 0.22, 2.4), pv), g = folk(S, W, x, z, a, cloth(5, 4), { y: y + 0.05, step: 0.03, L: [-0.09, y + 0.22, 0.02], R: [0.09, y + 0.22, 0.02] }); wings(g, y + 0.19, wing, tip, 1); }

  // la maison des ailes : une coque de nacre basse, ouverte sur sa terrasse
  { const g = f.sub(-0.42, -0.56); g.shell('b', 1.3, 0.04, 0.72, 0, 0, 0.02, P0.basaltL); nacreShell(g, 0, 0.05, -0.06, 0.62, 0.32, 0.36, { c: nacre }); g.box(0.64, 0.19, 0.02, 0, 0.04, 0.27, 0xffe6c0, true); for (let k = 0; k <= 4; k++) g.box(0.014, 0.2, 0.024, -0.32 + k * 0.16, 0.04, 0.274, P5.shellD); g.box(0.8, 0.014, 0.16, 0, 0.245, 0.3, nacre); g.box(0.8, 0.006, 0.012, 0, 0.24, 0.382, P5.neon, 'neon'); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const h = g.sub(s * 0.52, 0.34 - i * 0.1, s * 0.5); h.wall(0.005, 0.008, 0.2, 3, 0, 0.04, 0, P5.shellD); wings(up(h, 0.21), 0, i ? gay : wing, tip); } }
  // la terrasse : les oiseaux ont pris les chaises ; le garçon, très digne, note la commande
  f.add(new THREE.CircleGeometry(0.62, 14).rotateX(-PI / 2).scale(1.1, 1, 0.62), -0.38, 0.012, 0.42, P1.mat); f.add(new THREE.RingGeometry(0.6, 0.62, 14).rotateX(-PI / 2).scale(1.1, 1, 0.62), -0.38, 0.0135, 0.42, P5.neon, 'neon');
  const TABLE: [number, number, number[]][] = [[-0.78, 0.36, [0, 1, 0]], [-0.36, 0.26, [2, 2]], [-0.42, 0.62, [1, 0, 2]], [0.02, 0.44, [1, 1]]];
  TABLE.forEach(([x, z, who], k) => { const g = f.sub(x, z, k * 0.7); g.wall(0.008, 0.012, 0.09, 5, 0, 0.012, 0, P5.shellD); g.cyl(0.075, 0.07, 0.012, 9, 0, 0.1, 0, nacre); who.forEach((b, i) => { const a = (i / who.length) * PI * 2 + 0.4, h = g.sub(Math.sin(a) * 0.14, Math.cos(a) * 0.14, a + PI); h.wall(0.005, 0.02, 0.06, 4, 0, 0.012, 0, P5.shellD); h.cyl(0.032, 0.028, 0.01, 7, 0, 0.07, 0, gay); h.box(0.055, 0.07, 0.008, 0, 0.08, -0.034, gay); diner(h, 0, 0.08, 0, 0, b, 1.25); g.cyl(0.018, 0.016, 0.004, 6, Math.sin(a) * 0.045, 0.112, Math.cos(a) * 0.045, 0xe8dcf0); facet(g, [[Math.sin(a) * 0.045 - 0.014, 0.118, Math.cos(a) * 0.045], [Math.sin(a) * 0.045, 0.118, Math.cos(a) * 0.045 - 0.006], [Math.sin(a) * 0.045 + 0.016, 0.118, Math.cos(a) * 0.045], [Math.sin(a) * 0.045, 0.118, Math.cos(a) * 0.045 + 0.006]], 0x7a9ab8); }); });
  { const g = folk(K, f, -0.18, 0.44, -0.9, 0xf6f2ec, { apron: NIGHT, legs: 0x2c3448, L: [-0.03, 0.15, 0.06], R: [0.03, 0.17, 0.055], work: { s: 1, amp: 0.3, freq: 4 } }); g.box(0.034, 0.044, 0.004, -0.02, 0.15, 0.066, 0xffffff); } { const g = folk(S, f, -0.62, 0.05, 0.5, 0xf6f2ec, { apron: NIGHT, legs: 0x2c3448, step: 0.04, L: [-0.05, 0.1, 0.02], R: [0.055, 0.21, 0.04] }); g.cyl(0.052, 0.045, 0.008, 9, 0.06, 0.215, 0.045, P5.shellD); for (const [x, z] of [[0.04, 0.03], [0.075, 0.055], [0.06, 0.07]]) facet(g, [[x - 0.018, 0.228, z], [x, 0.228, z - 0.008], [x + 0.02, 0.228, z], [x, 0.228, z + 0.008]], 0x7a9ab8); }
  // le client qui voudrait bien s'asseoir ; la sterne du comptoir tient la caisse
  folk(S, f, 0.26, 0.56, -1.6, cloth(5, 2), { L: [-0.03, 0.17, 0.05], R: [0.05, 0.1, 0.04], hat: 'brim' }); wings(f.sub(0.26, 0.56, -1.6), 0.13, wing, tip);

  // le fil des petits, tout bas : on apprend, on tombe, on remonte
  { const g = f.sub(0.52, 1.14, PI + 0.12), y = 0.2; for (const x of [-0.56, 0.56]) { g.wall(0.012, 0.018, 0.3, 5, x, 0, 0, nacre); g.ball(0.018, x, 0.315, 0, P5.neon2, 'neon'); } for (let i = 0; i < 4; i++) { const Y = (t: number) => y - 0.05 * 4 * t * (1 - t); g.tube([-0.56 + i * 0.28, Y(i / 4), 0], [-0.28 + i * 0.28, Y((i + 1) / 4), 0], 0.0055, P5.neon, 'neon', 3); }
    for (const [x, c, a, w] of [[-0.4, 0, 0.1, 0], [-0.2, 2, -0.3, 0], [0.16, 4, 0.2, 0.5], [0.38, 1, 0, 0]]) { const h = g.sub(x, 0, a, 0.74), Y = (y - 0.2 * (x + 0.56) / 1.12 * (1 - (x + 0.56) / 1.12)) / 0.74; folk(S, h, 0, 0, 0, cloth(5, c), { sit: true, y: Y + 0.004, L: [w ? -0.1 : -0.05, Y + (w ? 0.12 : 0.02), 0.01], R: [w ? 0.1 : 0.05, Y + (w ? 0.12 : 0.02), 0.01] }); wings(h, Y + 0.085, wing, tip, w); }
    { const h = g.sub(-0.02, 0.12, 0.3, 0.74); folk(S, h, 0, 0, 0, cloth(5, 3), { sit: true, y: 0.01, L: [-0.05, 0.02, -0.02], R: [0.05, 0.02, -0.02] }); wings(h, 0.09, gay, tip, 0.2); } folk(K, g, 0.12, 0.36, PI, cloth(5, 1), { long: true, skirt: P5.algae, L: [-0.05, 0.12, 0.05], R: [0.06, 0.2, 0.05], work: { s: 1, amp: 0.4, freq: 1.6 } }); wings(g.sub(0.12, 0.36, PI), 0.13, wing, tip); }
  // qui passe sous le fil ouvre son parapluie, on ne sait jamais
  { const g = f.sub(0.72, -1.2, 1.7); elder(K, g, 0, 0, 0, 0x8a7ab8, { L: [-0.05, 0.1, 0.03], R: [0.03, 0.17, 0.05] }); g.tube([0.03, 0.12, 0.05], [0.02, 0.31, 0.03], 0.004, NIGHT, false, 3); g.cone(0.13, 0.055, 8, 0.02, 0.29, 0.03, gay); g.add(new THREE.CircleGeometry(0.128, 8).rotateX(PI / 2), 0.02, 0.29, 0.03, dark(gay, 0.8)); g.box(0.022, 0.004, 0.018, -0.04, 0.335, 0.06, 0xf6f4ee); }
  // dehors, les vrais oiseaux font la queue pour une table ; le journal, le chat qui n'en revient pas
  for (let k = 0; k < 4; k++) diner(f, -1.0 - k * 0.09, 0, 0.74 + k * 0.05, 2.0, [0, 1, 2, 0][k], 1.3); tern(f, 0.32, 0.36, -0.2, 0.5, true, 1.2);
  for (const [x, z] of [[1.3, 1.24], [0.28, -0.3], [1.4, 0.45], [-0.3, 1.36]]) lamp5(f, x, z, 0.24); cocotier(f, -1.3, 1.24, 0.66, 1751, { lean: 0.03, ry: 2.6, crown: 0.17 }); for (const [x, z, s, q] of [[-1.42, -1.36, 0.1, 3], [1.4, -0.7, 0.1, 5], [0.72, -0.98, 0.1, 7], [-0.98, 1.3, 0.1, 9]]) fern(f, x, z, s, q, 0x6a9a5a);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0.1, 0.5, 0.86], [-0.5, -0.3, 0.7], [0.75, 0.05, 0.6]], 0xe6dcc8, 1741); Q.add(new THREE.CircleGeometry(0.35, 10).rotateX(-PI / 2), PAD.x, 0.008, PAD.z, P5.shellD); Q.add(new THREE.RingGeometry(0.33, 0.36, 10).rotateX(-PI / 2), PAD.x, 0.01, PAD.z, P5.neon, 'neon');
  for (const [x, z] of MASTS) { Q.wall(0.012, 0.03, 1.46, 4, x, 0, z, nacre); Q.add(new THREE.OctahedronGeometry(0.03), x * 0.93, 1.49, z * 0.93, P5.neon2, 'neon'); } for (let k = 0; k < 3; k++) for (const w of [0, 1]) for (let i = 0; i < 2; i++) { const a = wireAt(k, w, i / 2), b = wireAt(k, w, (i + 1) / 2); Q.tube([a[0], a[1], a[2]], [b[0], b[1], b[2]], 0.007, P5.neon, 'neon', 3); }
  for (const [k, w, t, c] of [[1, 0, 0.1, 1], [1, 0, 0.19, 2], [1, 0, 0.3, 0], [1, 0, 0.4, 3], [1, 0, 0.55, 4], [1, 0, 0.7, 2], [1, 0, 0.78, 1], [1, 0, 0.9, 3], [1, 1, 0.24, 4], [1, 1, 0.36, 1], [1, 1, 0.5, 0], [1, 1, 0.64, 2], [2, 0, 0.14, 0], [2, 0, 0.26, 4], [2, 0, 0.42, 2], [2, 0, 0.62, 1], [2, 0, 0.8, 3], [2, 1, 0.36, 3], [2, 1, 0.7, 1], [0, 0, 0.2, 2], [0, 0, 0.32, 0], [0, 0, 0.42, 3], [0, 0, 0.66, 4], [0, 0, 0.84, 1], [0, 1, 0.26, 4], [0, 1, 0.52, 2], [0, 1, 0.62, 1], [0, 1, 0.8, 3]]) { const [x, y, z, a] = wireAt(k, w, t), g = Q.sub(x, z, a); g.shell('b', 0.055, 0.1, 0.04, 0, y, 0, cloth(5, c)); g.shell('b', 0.036, 0.034, 0.036, 0, y + 0.1, 0, 0x2a221e); facet(g, [[-0.07, y + 0.13, -0.045], [0.07, y + 0.13, -0.045], [0, y - 0.09, -0.055]], wing, true); }
  { const g = Q.sub(-0.42, -0.56); g.shell('b', 1.3, 0.04, 0.72, 0, 0, 0.02, P0.basaltL); nacreShell(g, 0, 0.05, -0.06, 0.62, 0.32, 0.36, { c: nacre, far: true }); g.plate(0.64, 0.2, 0.02, 0, 0.04, 0.28, 0xffe6c0, true); } Q.add(new THREE.CircleGeometry(0.62, 9).rotateX(-PI / 2).scale(1.1, 1, 0.62), -0.38, 0.012, 0.42, P1.mat); TABLE.forEach(([x, z, who]) => { Q.box(0.13, 0.02, 0.13, x, 0.09, z, nacre); who.forEach((b, i) => { const a = (i / who.length) * PI * 2; Q.add(new THREE.OctahedronGeometry(0.045), x + Math.sin(a) * 0.14, 0.12, z + Math.cos(a) * 0.14, [0xf6f3ec, 0x4a4248, 0xf2ead8][b]); }); }); dot(Q, -0.18, 0, 0.44, 0xf6f2ec); dot(Q, 0.26, 0, 0.56, cloth(5, 2)); dot(Q, 0.72, 0, -1.2, 0x8a7ab8); Q.cone(0.13, 0.055, 5, 0.72, 0.29, -1.2, gay);
  { const g = Q.sub(0.52, 1.14, PI + 0.12); g.tube([-0.56, 0.2, 0], [0.56, 0.2, 0], 0.007, P5.neon, 'neon', 3); for (const [x, c] of [[-0.4, 0], [-0.2, 2], [0.16, 4], [0.38, 1]]) g.shell('b', 0.05, 0.1, 0.04, x, 0.18, 0, cloth(5, c)); dot(g, 0.12, 0, 0.36, cloth(5, 1)); } cocotier(Q, -1.3, 1.24, 0.66, 1751, { lean: 0.03, ry: 2.6, crown: 0.17, far: true });
}

export const MODELS: MahinaMaquettes = { aerodrome: { size: 3, ages: { 3: fifteen, 4: gliderTree, 5: onTheWire } } };
