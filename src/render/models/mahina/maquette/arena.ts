import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import type { ModelOpts } from '../../../models';
import { H, Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { limb } from '../../../fire';
import { drawChampion } from '../../../arena';
import { P0, P1, P2, dark } from '../kit';
import { basket, carvedPost, chips, cocotier, facet, fern, gourd, hen, log, pig, soil, stone, tapaBand, torch, up } from '../pieces';
import { half, kid, rope, still } from './frontForge';
import { chief } from './manor';
import { dot, elder, sitDog, standing } from './temple';

/**
 * L'arène mahina (3 × 3) façon maquette, de -1,5 à 1,5, âges 1 et 2 (lot 13i, 25 déc. 2026). La lutte est un sport noble : les
 * champions sont ceux du tournoi (`drawChampion`), au même endroit et à la même hauteur (`arenaBout`), et on ne rit que du public.
 * Pendant un tournoi, `bare` les retire. La foule est assise là où le tournoi agite ses écharpes (`arenaSpots`).
 * - Âge 1, les meilleures places (`bestSeats`) : le public a grimpé aux cocotiers, qui plient vers le sable.
 * - Âge 2, il manque l'œil (`missingEye`) : la tribune dessine un poisson géant, et l'œil est parti s'acheter une noix de coco.
 */
const PI = Math.PI, SKIN = [0x9a6a44, 0x8a5a38, 0xa87850], HAIR = 0x1e1a1a, DYE = [0xe0a93a, 0xf0e6d0, 0xa8402a, 0x7a4a2a, 0xc8793a];

/** Géométries de `src` tournées de `ry`, agrandies de `s`, posées en `at` dans `dst` */
function pour(src: Parts, dst: Parts, at: V3, ry: number, s: number) { for (const k of ['body', 'glow'] as const) for (const g of src[k]) { g.scale(s, s, s).rotateY(ry).translate(...at); dst[k].push(g); } }
/** L'un des deux champions, le même que celui du tournoi, à la taille `s` ; ses bras bougent avec la foule animée (sans pièce de plus) */
function champion(K: ModelKit, f: Lean, age: number, side: 0 | 1, x: number, y: number, z: number, ry: number, s: number) {
  const got: { p: Parts; pv: V3; ax: V3; amp: number; freq: number }[] = [], body = new Parts(), mk = (pv: V3, ax: V3, amp: number, freq: number) => { const p = new Parts(); got.push({ p, pv, ax, amp, freq }); return p; };
  drawChampion(body, age, { sway: mk, swing: mk, turn: (pv, ax) => mk(pv, ax, 0, 0), smoke: () => {} }, side);
  const c = Math.cos(ry), n = Math.sin(ry), at = f.w(x, y, z), rot = (q: V3): V3 => [q[0] * c + q[2] * n, q[1], -q[0] * n + q[2] * c]; pour(body, f.p, at, ry, s);
  for (const g of got) { const r = rot(g.pv), pv: V3 = [at[0] + r[0] * s, at[1] + r[1] * s, at[2] + r[2] * s]; if (K.fan) K.fan((q) => pour(g.p, q, pv, ry, s), pv, rot(g.ax), g.amp, g.freq * 0.8, side * 1.7 + g.pv[0] * 20); else pour(g.p, f.p, pv, ry, s); }
}
/** Un spectateur assis, le siège à la hauteur `y`, face à +z : pagne, buste, tête, chignon, les bras au ciel si `hands`. 34 à 50 triangles */
function seated(g: Lean, y: number, c: number, i: number, hands: boolean) {
  const sk = SKIN[i % 3], girl = i % 4 === 2; g.shell('b', 0.062, 0.034, 0.066, 0, y, 0.012, c); g.shell('b', 0.054, 0.062, 0.034, 0, y + 0.032, 0, girl ? dark(c, 1.15) : sk); g.shell('bt', 0.033, 0.034, 0.033, 0, y + 0.096, 0, sk); g.shell('b', 0.037, 0.013, 0.037, 0, y + 0.127, -0.001, HAIR);
  if (girl) g.shell('bt', 0.037, 0.05, 0.012, 0, y + 0.083, -0.018, HAIR); if (hands) for (const s of [-1, 1]) g.tube([s * 0.028, y + 0.085, 0], [s * 0.052, y + 0.165, 0.014], 0.0095, sk, false, 3);
}

// ---------- Le Temps des Chefferies : les meilleures places ----------

const Z1 = -0.06, E1 = 0.8;
/** Le profil d'un cocotier plié par son public : le rayon et la hauteur, du pied à la couronne. `k` : 1, plié jusqu'au sable ; 0, debout */
const BENT: [number, number][] = [[1.42, 0], [1.41, 0.24], [1.375, 0.44], [1.31, 0.56], [1.24, 0.583], [1.155, 0.52], [0.93, 0.268], [0.775, 0.115]];
const HALF: [number, number][] = [[1.42, 0], [1.41, 0.27], [1.385, 0.5], [1.32, 0.69], [1.21, 0.83], [1.08, 0.885], [0.96, 0.87], [0.86, 0.81]];
const UPR: [number, number][] = [[1.42, 0], [1.42, 0.2], [1.415, 0.38], [1.41, 0.56], [1.4, 0.73], [1.39, 0.9], [1.375, 1.06], [1.36, 1.2]];
/** Une couronne de palmes au bout du tronc, tournée dans le sens `d` (unitaire). 60 triangles */
function crown(f: Lean, c: V3, d: V3, s: number, leaf: number, seed: number, n = 8, nuts = 1) {
  const D = new THREE.Vector3(...d), A = new THREE.Vector3(0, 1, 0.01).cross(D).normalize(), B = D.clone().cross(A).normalize();
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + H(k, seed) * 0.5, L = s * (0.85 + H(k, seed + 1) * 0.35), o = A.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)).addScaledVector(D, 0.45).normalize(), w = new THREE.Vector3(0, 1, 0).cross(o).normalize().multiplyScalar(L * 0.17), P = (t: number, u: number, h: number): V3 => [c[0] + o.x * L * t + w.x * u, Math.max(0.012, c[1] + o.y * L * t - t * t * L * 0.3 + h), c[2] + o.z * L * t + w.z * u]; const m = P(0.5, 0, 0.02), e = P(1, 0, 0); facet(f, [c, P(0.45, 1, -0.012), e, m], k % 2 ? leaf : dark(leaf, 0.85), true); facet(f, [c, m, e, P(0.45, -1, -0.012)], k % 2 ? dark(leaf, 0.9) : leaf, true); }
  for (let k = 0; k < nuts; k++) f.add(new THREE.OctahedronGeometry(0.026), c[0] + (H(k, seed + 5) - 0.5) * 0.07, c[1] - 0.012, c[2] + (H(k, seed + 6) - 0.5) * 0.07, k % 2 ? 0x8a9a3e : 0x7a5a34);
}
/** Un grand feu dans son panier de pierre, en haut d'un poteau : c'est lui qui éclaire le combat, la nuit. 58 triangles */
function fire(f: Lean, x: number, z: number, h: number, s = 1, lod = false) {
  f.wall(0.013, 0.018, h, lod ? 3 : 5, x, 0, z, P1.carvedD); if (!lod) f.cup(0.055 * s, 0.026 * s, 0.045 * s, 6, x, h - 0.01, z, P0.basalt); f.cone(0.046 * s, 0.17 * s, lod ? 3 : 5, x, h + 0.02, z, 0xff9a40, true); if (lod) return;
  f.cone(0.03 * s, 0.11 * s, 4, x + 0.026 * s, h + 0.02, z + 0.02 * s, 0xffc060, true); f.cone(0.026 * s, 0.09 * s, 4, x - 0.028 * s, h + 0.02, z + 0.012 * s, 0xffd890, true);
}
interface PalmO { path?: [number, number][]; n?: number; cols?: number[]; leaf?: number; r?: number; seats?: number[]; still?: boolean }
/** Un cocotier et ceux qui sont assis dessus, à califourchon, face au sable : il plie, tout le monde se balance. 420 triangles */
function loaded(K: ModelKit, f: Lean, t: number, i: number, o: PalmO = {}, extra?: (g: Lean, at: (r: number, y: number) => V3) => void) {
  const path = o.path ?? BENT, s = Math.sin(t), c = Math.cos(t), at = (r: number, y: number): V3 => [s * r, y, Z1 + c * r * E1], face = Math.atan2(-s, -c * E1), bark = 0x8a7458;
  const draw = (q: Parts) => {
    const g = new Lean(q); for (let k = 0; k + 1 < path.length; k++) { const r0 = 0.034 - k * 0.0021; limb(g, at(...path[k]), at(...path[k + 1]), r0, r0 - 0.0023, k % 2 ? dark(bark, 0.84) : bark, 5); }
    const [a, b] = [path[path.length - 2], path[path.length - 1]], A = at(...a), B = at(...b), l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); crown(g, B, [(B[0] - A[0]) / l, (B[1] - A[1]) / l, (B[2] - A[2]) / l], 0.25, o.leaf ?? 0x5f9440, i * 7);
    for (const u of o.seats ?? (i % 3 === 1 ? [4, 5, 5.5, 6.1] : [4, 5, 5.42, 5.9, 6.45])) { const k = Math.floor(u), w = u - k, r = path[k][0] + (path[k + 1][0] - path[k][0]) * w, y = path[k][1] + (path[k + 1][1] - path[k][1]) * w, e = at(r, 0), j = i * 5 + Math.round(u * 3); seated(new Lean(q, e[0], e[2], face + (H(j, 3) - 0.5) * 0.5), y + 0.02, (o.cols ?? DYE)[j % (o.cols ?? DYE).length], j, H(j, 4) > 0.8); }
    extra?.(g, at);
  };
  if (K.fan && !o.still) K.fan(draw, at(1.42, 0), [c, 0, -s], 0.022, 0.55 + (i % 3) * 0.08, i * 1.9); else draw(f.p);
}

/**
 * Âge 1, les meilleures places. Le terrain de lutte est plein, alors le public a grimpé : autour du sable, les cocotiers plient,
 * chargés de spectateurs. L'oncle le plus gros a fait descendre le sien, à lui seul, jusqu'au nez de l'arbitre. Personne ne doit
 * sauter le premier : quand les voisins sont partis boire, le dernier est remonté d'un coup, tout là-haut, avec son arbre.
 */
function bestSeats(p: Parts, K: ModelKit, v: number, o: ModelOpts) {
  const f = new Lean(p), S = still(K), leaf = [0x5f9440, 0x6a9a48, 0x4f8a44][v], cols = [DYE, [0xf0e6d0, 0xc8793a, 0x7a4a2a, 0xe0a93a], [0xa8402a, 0xe0a93a, 0xf0e6d0, 0x8e3a24]][v], E = (t: number, r: number): [number, number] => [Math.sin(t) * r, Z1 + Math.cos(t) * r * E1];
  soil(f, [[0, 1.12, 0.32], [-0.96, 1.12, 0.36], [0.94, 1.1, 0.36]], P0.sand, 1800 + v);
  // le sable, son cercle de pierres, la ligne du combat
  f.add(new THREE.CircleGeometry(0.7, 24).rotateX(-PI / 2).scale(1, 1, E1), 0, 0.003, Z1, 0xd8c49a); f.add(new THREE.CircleGeometry(0.61, 24).rotateX(-PI / 2).scale(1, 1, E1), 0, 0.006, Z1, 0xeadcb8); f.add(new THREE.RingGeometry(0.36, 0.378, 24).rotateX(-PI / 2).scale(1, 1, E1), 0, 0.008, Z1, 0xa8402a);
  for (let k = 0; k < 24; k++) { const [x, z] = E((k / 24) * PI * 2 + 0.13, 0.655); stone(f, x, 0, z, 0.03 + H(k, 7) * 0.012, k % 3 ? P0.basaltL : P1.coral, 1810 + k); }
  // les cocotiers chargés : quinze, l'entrée libre devant ; le chef a le sien, tenu par une corde ; l'oncle aussi, mais sans corde
  for (let i = 0; i < 15; i++) {
    const t = 0.47 + i * ((PI * 2 - 0.94) / 14), q = { cols, leaf: i % 2 ? leaf : dark(leaf, 0.88) }; if (i === 6) continue;
    if (i === 7) loaded(K, f, t, i, { ...q, seats: [5.9, 6.6], still: true }, (g, at) => { const e = at(1.24, 0), [x, z] = [e[0], e[2]]; g.shell('b', 0.09, 0.03, 0.15, x, 0.6, z, P1.mat); g.shell('b', 0.092, 0.012, 0.04, x, 0.622, z, 0xb8302a); chief(S, g, x, z, 0, { sit: true, y: 0.635, L: [-0.034, 0.71, 0.04], R: [0.034, 0.71, 0.04] }); });
    else if (i === 9) loaded(K, f, t, i, { ...q, path: UPR, seats: [], still: true }, (g, at) => { const e = at(1.375, 1.16), w = new Lean(g.p, e[0], e[2] + 0.02, 0.5, 1.15, 0); folk(S, w, 0, 0, PI, 0xe0a93a, { y: 0.93, L: [-0.05, 1.06, 0.05], R: [0.05, 1.06, 0.05], step: 0.06 }); });
    else if (i === 11) loaded(K, f, t, i, { ...q, path: HALF, seats: [4.25, 5, 5.8] }); else loaded(K, f, t, i, q);
  }
  // d'arbre en arbre, des cordes à fanions, aux quatre hauteurs du public : pendant un tournoi, les écharpes s'y accrochent
  for (const [w, y] of [[0.93, 0.288], [1.07, 0.442], [1.24, 0.6]]) for (let i = 0; i < 15; i++) { const a = 0.47 + i * ((PI * 2 - 0.94) / 14), b = i < 14 ? a + (PI * 2 - 0.94) / 14 : 0.47 + PI * 2, [x, z] = E(a, w), [x1, z1] = E(b, w); if (i === 14 && w < 1) continue; facet(f, [[x, y - 0.005, z], [x1, y - 0.005, z1], [x1, y + 0.005, z1], [x, y + 0.005, z]], P0.sennit, true); if (i === 14 && w > 1.2) for (let k = 1; k < 9; k++) { const u = k / 9, X = x + (x1 - x) * u; facet(f, [[X - 0.034, y - 0.004, z], [X + 0.034, y - 0.004, z], [X, y - 0.075, z + 0.004]], cols[k % cols.length], true); } }
  // la corde du chef, sa pierre, et le petit qui l'étudie de très près, un coquillage tranchant à la main
  { const [x, z] = E(PI, 1.09); rope(f, [x, 0.42, z], [x + 0.17, 0.03, z - 0.34], 0, 0.008, P0.sennit); standing(f, x + 0.17, z - 0.36, 0.035, 0.14, 1822, P0.basaltL); f.wall(0.045, 0.045, 0.03, 6, x + 0.17, 0.03, z - 0.36, P0.sennit); const g = kid(K, f, x + 0.27, z - 0.3, -2.0, 0xe0a93a, { L: [-0.03, 0.09, 0.05], R: [0.03, 0.12, 0.07], look: { amp: 0.7, freq: 0.6 } }); facet(g, [[0.03, 0.12, 0.07], [0.045, 0.15, 0.1], [0.02, 0.16, 0.105]], P1.nacre, true); }
  // l'oncle, tout seul, son cocotier couché ; l'arbitre et lui, nez à nez
  { const t = 0.47 + 6 * ((PI * 2 - 0.94) / 14), P: [number, number][] = [[1.42, 0], [1.41, 0.2], [1.34, 0.36], [1.2, 0.43], [1.02, 0.385], [0.84, 0.25], [0.68, 0.11], [0.57, 0.06]]; loaded(K, f, t, 6, { path: P, seats: [], leaf }, (g, at) => { const e = at(0.8, 0), w = new Lean(g.p, e[0], e[2], Math.atan2(-Math.sin(t), -Math.cos(t) * E1), 1, 0), y = 0.22, sk = SKIN[1]; w.shell('b', 0.17, 0.06, 0.16, 0, y, 0.01, 0xb8302a); w.ball(0.095, 0, y + 0.12, 0.01, sk, false, 1, 0.95, 0.95); w.ball(0.062, 0, y + 0.2, 0, sk, false, 1.1, 0.7, 0.9); w.shell('', 0.058, 0.056, 0.056, 0, y + 0.225, 0.01, sk); w.shell('b', 0.064, 0.022, 0.062, 0, y + 0.275, 0.006, HAIR); w.shell('b', 0.03, 0.024, 0.03, 0, y + 0.297, -0.006, HAIR); for (const s of [-1, 1]) { limb(w, [s * 0.075, y + 0.19, 0.01], [s * 0.05, y + 0.11, 0.1], 0.028, 0.02, sk, 5); limb(w, [s * 0.06, y + 0.03, 0.05], [s * 0.1, y - 0.1, 0.09], 0.032, 0.024, sk, 5); w.box(0.007, 0.007, 0.004, s * 0.014, y + 0.255, 0.039, 0x1a1616); } }); }
  { const [x, z] = E(0.47 + 6 * ((PI * 2 - 0.94) / 14), 0.46), g = folk(K, f, x, z, 0.47 + 6 * ((PI * 2 - 0.94) / 14), 0xf4f0e4, { L: [-0.05, 0.09, -0.02], R: [0.05, 0.13, 0.05], step: 0.03, look: { amp: 0.3, freq: 0.9 } }); g.tube([0.05, 0, 0.055], [0.05, 0.26, 0.05], 0.005, P1.carved, false, 4); }

  // au milieu : les deux champions (le tournoi a les siens)
  if (!o.bare) { champion(K, f, 1, 0, -0.1, -0.004, Z1 + 0.02, PI / 2, 1.75); champion(K, f, 1, 1, 0.1, -0.004, Z1 + 0.02, -PI / 2, 1.75); }
  // devant : ceux qui n'ont pas trouvé d'arbre ont pris les enfants sur leurs épaules ; les tambours, les deux poteaux de l'entrée
  for (const [t, c, i] of [[0.3, 0x7a4a2a, 0], [-0.3, 0xc8793a, 1], [-0.16, 0xf0e6d0, 2]] as [number, number, number][]) { const [x, z] = E(t, 0.86), g = folk(S, f, x, z, PI + t, c, { L: [-0.028, 0.16, 0.03], R: [0.028, 0.16, 0.03] }); kid(S, up(g, 0.15), 0, -0.004, 0, cols[i], { sit: true, y: 0.03, L: [-0.06, 0.22, 0.01], R: [0.06, 0.22, 0.01] }); }
  for (const s of [-1, 1]) { carvedPost(f, s * 0.34, 0, 0.98, 0.52, 0.026, { face: true }); const g = f.sub(s * 0.5, 0.98, s * -0.4); log(g, [-0.12, 0.075, 0], [0.12, 0.075, 0], 0.045, P1.carved); for (const u of [-0.08, 0.08]) g.shell('b', 0.02, 0.035, 0.08, u, 0, 0, P0.postD); g.plate(0.14, 0.006, 0.014, 0, 0.117, 0, 0x2a1c14); folk(K, g, 0, 0.1, PI, cols[s > 0 ? 0 : 2], { L: [-0.03, 0.12, 0.06], R: [0.03, 0.14, 0.07], work: { s: 1, amp: 0.5, freq: 2.6, phase: s, tool: (h, q) => h.tube([q[0], q[1], q[2]], [q[0], q[1] + 0.01, q[2] + 0.08], 0.006, P0.bamboo, false, 4) } }); }

  // à gauche, devant : la buvette et les quatre qui sont descendus de l'arbre, le nez en l'air ; il en manque un
  { const g = f.sub(-1.0, 1.14, 0.45); g.plate(0.36, 0.006, 0.2, 0, 0.0, 0, P1.mat); for (let k = 0; k < 9; k++) g.add(new THREE.OctahedronGeometry(0.034), -0.12 + (k % 4) * 0.055 + (k > 3 ? 0.028 : 0) + (k > 6 ? 0.028 : 0), 0.03 + (k > 3 ? 0.042 : 0) + (k > 6 ? 0.042 : 0), 0.0, k % 2 ? 0x8aa84a : 0x7a9a3e, false, 0, 0, k); for (const s of [-1, 1]) g.wall(0.009, 0.012, 0.3, 5, s * 0.18, 0, -0.08, P0.bamboo); facet(g, [[-0.24, 0.24, 0.08], [0.24, 0.24, 0.08], [0.2, 0.34, -0.14], [-0.2, 0.34, -0.14]], 0x9aa84e, true); for (let k = 0; k < 7; k++) facet(g, [[-0.24 + k * 0.069, 0.24, 0.081], [-0.17 + k * 0.069, 0.24, 0.081], [-0.205 + k * 0.069, 0.19, 0.095]], k % 2 ? 0x8a983e : 0xb0b85a, true); folk(K, g, 0.12, -0.03, 0.2, P0.tapa, { long: true, L: [-0.03, 0.09, 0.06], R: [0.04, 0.12, 0.07] }); half(g, 0.16, 0.11, 0.05, 1); }
  for (const [x, z, c, w] of [[-1.24, 0.86, 0xa8402a, 1], [-1.1, 0.82, 0xf0e6d0, 0], [-0.94, 0.86, 0x7a4a2a, 2], [-0.8, 0.95, 0xe0a93a, 1]] as [number, number, number, number][]) { const g = folk(K, f, x, z, Math.atan2(-0.95 - x, -0.86 - z), c, { long: c === 0xf0e6d0, L: w === 1 ? [-0.02, 0.17, 0.03] : [-0.045, 0.09, 0.03], R: w === 2 ? [0.05, 0.24, 0.05] : [0.03, 0.13, 0.05] }); if (w !== 2) half(g, 0.03, 0.128, 0.06, 1); }
  // à droite, devant : le petit veut le champion suivant, tout de suite. Le géant met un genou à terre et salue, comme il se doit
  { const g = f.sub(0.94, 1.1, 0.5); g.add(new THREE.CircleGeometry(0.2, 12).rotateX(-PI / 2), 0, 0.012, 0, 0xeadcb8); const G = g.sub(-0.08, 0.0, PI / 2, 1.75), sk = 0x8e5e40; G.shell('b', 0.075, 0.05, 0.06, 0, 0.055, 0, 0x7a3f22); G.shell('b', 0.082, 0.07, 0.05, 0, 0.1, 0.012, sk); G.shell('b', 0.04, 0.04, 0.04, 0, 0.165, 0.03, sk); G.shell('b', 0.044, 0.014, 0.044, 0, 0.204, 0.028, HAIR); G.shell('b', 0.02, 0.02, 0.02, 0, 0.216, 0.016, HAIR); G.box(0.05, 0.008, 0.008, 0, 0.158, 0.04, P1.nacre); limb(G, [-0.024, 0.06, 0], [-0.026, 0.05, 0.07], 0.017, 0.015, sk, 5); limb(G, [-0.026, 0.055, 0.07], [-0.026, 0.0, 0.062], 0.014, 0.012, sk, 5); limb(G, [0.024, 0.06, 0], [0.026, 0.012, 0.012], 0.017, 0.014, sk, 5); limb(G, [0.026, 0.014, 0.012], [0.026, 0.01, -0.06], 0.013, 0.012, sk, 5); for (const s of [-1, 1]) { limb(G, [s * 0.042, 0.158, 0.01], [s * 0.036, 0.1, 0.05], 0.013, 0.012, sk, 5); limb(G, [s * 0.036, 0.1, 0.05], [s * 0.01, 0.14, 0.07], 0.012, 0.01, sk, 5); }
    kid(K, g, 0.14, 0, -PI / 2, 0xb8302a, { L: [-0.05, 0.07, 0.0], R: [0.05, 0.07, 0.0], step: 0.05 }); folk(S, g, 0.27, 0.05, -PI / 2, P0.tapa, { long: true, L: [-0.03, 0.17, 0.02], R: [0.03, 0.17, 0.02] }); basket(g, 0.02, 0, 0.18, 0.04, 0xe0b04a); gourd(g, -0.08, 0.012, 0.19, 1.3); }
  // les torches autour du sable, les feux de l'entrée ; les sandales tombées des arbres, le cochon qui les ramasse, le chien, les plantes
  for (const k of [0, 2.5, 4.5, 7, 9, 11.5, 14]) { const [x, z] = E(0.47 + k * ((PI * 2 - 0.94) / 14), 0.66); fire(f, x, z, k % 7 ? 0.2 : 0.3); } for (const [x, z] of [[-0.62, 1.34], [0.6, 1.36], [1.4, -1.3], [-1.4, -1.28]]) torch(f, x, 0, z, 0.36);
  for (const [x, z, r] of [[0.7, -1.18, 0.4], [-0.5, -1.2, 1.2], [1.3, 0.55, 2.0], [-1.34, 0.42, 0.2]]) { const g = f.sub(x, z, r); g.box(0.024, 0.008, 0.055, 0, 0.002, 0, 0xc8a058); } pig(f, 0.78, 0, -1.24, 2.6, 0x4a3c36, 1.1); hen(f, -0.6, -1.3, 0.7); sitDog(f, 0.2, 1.3, 2.9);
  for (const [x, z, s] of [[-1.3, -1.1, 0.13], [1.28, -1.08, 0.12], [0.45, -1.36, 0.1], [-0.28, -1.38, 0.1]]) fern(f, x, z, s, Math.round(x * 30)); cocotier(f, 1.18, -1.22, 1.0, 1841, { lean: 0.03, ry: 2.6, crown: 0.22 }); chips(f, -0.98, 1.36, 0.2, 6, 0xc89a62, 1842);

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.68, 12).rotateX(-PI / 2).scale(1, 1, E1), 0, 0.006, Z1, 0xeadcb8);
  for (let i = 0; i < 15; i++) {
    const t = i === 6 ? 0.47 + 6 * ((PI * 2 - 0.94) / 14) : 0.47 + i * ((PI * 2 - 0.94) / 14), path = i === 9 ? UPR : i === 11 ? HALF : BENT, s = Math.sin(t), c = Math.cos(t), at = (k: number): V3 => [s * path[k][0], path[k][1], Z1 + c * path[k][0] * E1], L = i % 2 ? leaf : dark(leaf, 0.88);
    for (const [a, b] of [[0, 2], [2, 4], [4, 7]]) q.tube(at(a), at(b), 0.03, 0x8a7458, false, 3); const e = at(7); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + i, r = 0.24; facet(q, [[e[0], e[1] + 0.03, e[2]], [e[0] + Math.cos(a) * r, Math.max(0.014, e[1] - 0.07), e[2] + Math.sin(a) * r], [e[0] + Math.cos(a + 0.9) * r * 0.8, Math.max(0.014, e[1] - 0.03), e[2] + Math.sin(a + 0.9) * r * 0.8]], k % 2 ? L : dark(L, 0.85), true); }
    if (i === 9) { dot(q, e[0], e[1] - 0.2, e[2] + 0.05, 0xe0a93a); continue; } if (i === 6) { const h = at(6); q.shell('b', 0.15, 0.06, 0.15, h[0], 0.2, h[2], 0xb8302a); q.shell('b', 0.14, 0.15, 0.14, h[0], 0.26, h[2], SKIN[1]); q.shell('b', 0.06, 0.08, 0.06, h[0], 0.41, h[2], HAIR); continue; }
    for (const [k, j] of i % 3 === 1 ? [[4, 0], [6, 2]] : [[4, 0], [5, 1], [6, 2]]) { const h = at(k); q.shell('b', 0.07, 0.1, 0.07, h[0], h[1] + 0.02, h[2], i === 7 && !j ? P1.nightBlue : cols[(i + j) % cols.length]); q.shell('b', 0.037, 0.04, 0.037, h[0], h[1] + 0.12, h[2], HAIR); }
  }
  if (!o.bare) for (const s of [-1, 1]) { q.shell('b', 0.1, 0.1, 0.07, s * 0.1, 0, Z1, s < 0 ? 0xe9dcc0 : 0x7a3f22); q.shell('b', 0.1, 0.13, 0.07, s * 0.1, 0.1, Z1, s < 0 ? 0xa8724c : 0x8e5e40); q.shell('b', 0.06, 0.07, 0.06, s * 0.1, 0.23, Z1, HAIR); }
  for (const s of [-1, 1]) { q.wall(0.026, 0.028, 0.55, 4, s * 0.34, 0, 0.98, P1.carved); q.shell('b', 0.26, 0.12, 0.09, s * 0.5, 0, 0.98, P1.carved); } q.shell('b', 0.44, 0.02, 0.26, -1.0, 0.27, 1.12, 0x9aa84e, false, 0, 0.45); q.shell('b', 0.24, 0.1, 0.1, -1.0, 0, 1.14, 0x8aa84a); for (const [x, z, c] of [[-1.24, 0.86, 0xa8402a], [-1.02, 0.84, 0xf0e6d0], [-0.8, 0.95, 0xe0a93a], [1.16, 0.96, P0.tapa]]) dot(q, x, 0, z, c); q.shell('b', 0.14, 0.3, 0.12, 0.87, 0, 1.14, 0x8e5e40);
  for (const [x, z] of [[-0.62, 1.34], [0.6, 1.36], [1.4, -1.3], [-1.4, -1.28]]) q.cone(0.028, 0.08, 3, x, 0.34, z, 0xffb15c, true); for (const k of [0, 2.5, 4.5, 9, 11.5, 14]) { const [x, z] = E(0.47 + k * ((PI * 2 - 0.94) / 14), 0.66); fire(q, x, z, k % 7 ? 0.2 : 0.3, 1.2, true); }
}

// ---------- L'Âge des Grands Voyages : il manque l'œil ----------

/** Le poisson de la tribune, du dernier rang au premier : vingt carrés par rang. `E` : la place de l'œil, vide */
const FISH = ['.......RRRRR........', '.R....RRRRRRRRR.....', '.RR..RRYYRRRWWWRR...', '.RRRRRRYYRRRWEWRRRR.', '.RRRRRRYYRRRWWWRRKK.', '.RR..RRYYRRRRRRRR...', '.R....RRRRRRRRR.....', '.......RRRR.........', '....................'];
const Z2 = -0.08, COLS = 20, ROWS = FISH.length, CW = 1.76 / COLS;
/** Le rang `r` (0 : devant) : sa profondeur, sa hauteur ; ce sont les gradins du tournoi (`arenaSpots`), continués */
const rowZ = (r: number) => -0.7 - r * 0.09, rowY = (r: number) => 0.09 + (-0.78 - rowZ(r)) / 3, colX = (c: number) => (c + 0.5 - COLS / 2) * CW;

/**
 * Âge 2, il manque l'œil. Toute la tribune lève des carrés de tapa et dessine un poisson géant, qui nage quand la ola passe. À la
 * place de l'œil, il y a un trou. L'œil s'achète tranquillement une noix de coco devant l'entrée, son carré noir sous le bras.
 */
function missingEye(p: Parts, K: ModelKit, v: number, o: ModelOpts) {
  const f = new Lean(p), S = still(K), SEA = [0x2f6f8a, 0x2a5a86, 0x2f7a72][v], INK: Record<string, number> = { '.': SEA, R: [0xc8402a, 0xe08a2a, 0xb8342e][v], Y: [0xf0b83a, 0xf4ead0, 0xf0b83a][v], W: 0xf8f2e2, K: 0x22201e, E: 0x22201e }, BLUE = 0x24466e, RED = 0x8e3a24;
  soil(f, [[0, 0.98, 0.42], [-0.98, 0.98, 0.4], [0.98, 0.98, 0.42], [-1.16, 0.0, 0.26], [1.16, 0.0, 0.26]], P0.sand, 1900 + v);
  // la tribune : neuf marches de pierre sèche, ses joues, ses poteaux à plumes
  for (let r = 0; r < ROWS; r++) { const y = rowY(r), y0 = r ? rowY(r - 1) : 0; f.shell('blrd', 1.86, y - y0 + 0.001, 0.09, 0, y0, rowZ(r), r % 2 ? 0x8c867a : 0x9a9488); }
  { const zf = rowZ(0) + 0.045, zb = rowZ(ROWS - 1) - 0.045, yb = rowY(ROWS - 1); for (const s of [-1, 1]) { facet(f, s > 0 ? [[0.93, 0, zf], [0.93, 0, zb], [0.93, yb, zb], [0.93, rowY(0), zf]] : [[-0.93, 0, zb], [-0.93, 0, zf], [-0.93, rowY(0), zf], [-0.93, yb, zb]], 0x5a5650); for (let k = 0; k < 5; k++) f.shell('b', 0.06, 0.1 + k * 0.055, 0.14, s * 0.955, 0, -0.76 - k * 0.15, k % 2 ? P0.basalt : P0.basaltL); } f.shell('bf', 1.86, yb, 0.02, 0, 0, zb + 0.01, 0x7a756c); for (let k = 0; k < 8; k++) f.shell('bf', 0.05, yb + 0.012, 0.02, -0.875 + k * 0.25, 0, zb - 0.004, k % 2 ? P1.carved : P0.postD); }
  // le public, colonne par colonne : chacun tient son carré au-dessus de sa tête, et la ola fait nager le poisson
  for (let c = 0; c < COLS; c++) {
    const x = colX(c), draw = (q: Parts) => {
      const g = new Lean(q); for (let r = 0; r < ROWS; r++) {
        const ink = FISH[ROWS - 1 - r][c], y = rowY(r), z = rowZ(r), h = c * 7 + r * 3, cl = DYE[Math.floor(H(h, 1) * 5)], sk = SKIN[h % 3]; if (ink === 'E') continue;
        // un dormeur, son carré sur le nez ; un petit du premier rang tient fièrement un carré rouge : ce n'est pas la couleur
        const doze = r === 0 && c === 16, wrong = r === 0 && c === 3, lift = o.bare ? -0.075 : wrong ? 0.012 : (H(h, 5) - 0.5) * 0.012, tone = wrong ? INK.R : dark(INK[ink], 0.94 + H(h, 6) * 0.12);
        if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) { if (r < ROWS - 1) g.shell('b', 0.054, 0.034, 0.05, x, y, z + 0.006, cl); g.shell('b', 0.05, r < ROWS - 1 ? 0.055 : 0.089, 0.032, x, r < ROWS - 1 ? y + 0.034 : y, z, h % 4 === 2 || r === ROWS - 1 ? cl : sk); g.shell('b', 0.032, 0.032, 0.032, x, y + 0.089, z, sk); g.shell('b', 0.036, 0.012, 0.036, x, y + 0.12, z, HAIR); if (!doze && !o.bare && !r) for (const s of [-1, 1]) g.tube([x + s * 0.026, y + 0.08, z], [x + s * 0.032, y + 0.142, z + 0.008], 0.008, sk, false, 3); }
        else g.shell('bd', 0.044, 0.125, 0.034, x, y, z, o.bare ? sk : h % 2 ? HAIR : sk);
        const w = CW * 0.47, a: V3[] = doze ? [[x - w, y + 0.115, z + 0.03], [x + w, y + 0.115, z + 0.03], [x + w, y + 0.135, z - 0.05], [x - w, y + 0.135, z - 0.05]] : [[x - w, y + 0.136 + lift, z + 0.022], [x + w, y + 0.136 + lift, z + 0.022], [x + w, y + 0.202 + lift, z - 0.044], [x - w, y + 0.202 + lift, z - 0.044]]; facet(g, a, tone); facet(g, [a[3], a[2], a[1], a[0]], 0xd8c8a0);
      }
    };
    if (K.fan) K.fan(draw, [x, 0.2, -1.06], [1, 0, 0], 0.02, 0.32, -x * 3.4, 0.03); else draw(p);
  }
  // la place de l'œil : le siège vide, sa natte ; les voisins se penchent. En bas, le meneur se prend la tête
  { const x = colX(13), y = rowY(5), z = rowZ(5); f.plate(0.07, 0.008, 0.07, x, y, z, 0xf0e6d0); f.box(0.024, 0.01, 0.05, x, y + 0.008, z + 0.005, 0xa8402a); }
  { const x = 0.56, z = -0.5, g = f.sub(x, z, PI + 0.25); g.cyl(0.07, 0.055, 0.15, 8, 0, 0, 0, P1.carved); g.wall(0.072, 0.072, 0.02, 8, 0, 0.12, 0, P0.sennit); folk(K, g, 0, 0, 0, 0xe0a93a, { y: 0.15, L: [-0.034, 0.325, 0.0], R: [0.034, 0.325, 0.0], look: { amp: 0.4, freq: 0.9 } }); }
  folk(K, f, 0.76, -0.46, PI - 0.4, 0xf0e6d0, { L: [-0.05, 0.09, 0.02], R: [0.05, 0.24, 0.04] });

  // le sable et ses deux champions ; les juges sur leur natte, le vieil arbitre et son bâton
  f.add(new THREE.CircleGeometry(0.53, 24).rotateX(-PI / 2), 0, 0.004, Z2, 0xd8c49a); f.add(new THREE.CircleGeometry(0.47, 24).rotateX(-PI / 2), 0, 0.007, Z2, 0xeadcb8); f.add(new THREE.RingGeometry(0.33, 0.35, 24).rotateX(-PI / 2), 0, 0.009, Z2, P1.coralD); for (let k = 0; k < 20; k++) { const a = (k / 20) * PI * 2; stone(f, Math.sin(a) * 0.5, 0, Z2 + Math.cos(a) * 0.5, 0.03 + H(k, 9) * 0.01, k % 2 ? P0.basaltL : P1.coral, 1910 + k); }
  if (!o.bare) { champion(K, f, 2, 0, -0.09, -0.006, Z2 + 0.02, PI / 2, 1.6); champion(K, f, 2, 1, 0.09, -0.006, Z2 + 0.02, -PI / 2, 1.6); }
  { const g = elder(K, f, -0.3, -0.36, 0.7, 0xf4f0e4, { L: [-0.04, 0.09, 0.03], R: [0.05, 0.13, 0.04] }); g.tube([0.05, 0, 0.045], [0.05, 0.28, 0.04], 0.0055, P1.carved, false, 4); g.add(new THREE.OctahedronGeometry(0.018), 0.05, 0.29, 0.04, 0xb8302a); }
  // de chaque côté, le camp d'un champion : son abri, sa bannière, le suivant qui s'échauffe, le soigneur, le tambour
  for (const s of [-1, 1]) {
    const c = s < 0 ? BLUE : RED, g = f.sub(s * 1.17, 0.02, -s * PI / 2 + s * 0.12); g.plate(0.5, 0.008, 0.3, 0, 0, 0, P1.mat); for (const x of [-0.22, 0.22]) { carvedPost(g, x, 0, -0.13, 0.36, 0.016, { c: P2.lashRed }); g.wall(0.012, 0.014, 0.29, 5, x, 0, 0.13, P0.post); }
    facet(g, [[-0.29, 0.27, 0.2], [0.29, 0.27, 0.2], [0.29, 0.38, -0.17], [-0.29, 0.38, -0.17]], c, true); for (let k = 0; k < 8; k++) facet(g, [[-0.29 + k * 0.0725, 0.27, 0.201], [-0.2175 + k * 0.0725, 0.27, 0.201], [-0.254 + k * 0.0725, 0.215, 0.212]], k % 2 ? 0xf0e6d0 : c, true); for (let k = 0; k < 5; k++) { const x = -0.2 + k * 0.1; facet(g, [[x - 0.03, 0.302, 0.107], [x + 0.03, 0.302, 0.107], [x, 0.34, -0.02]], 0xf0e6d0); }
    const b = g.sub(0.02, -0.02, 0); b.cyl(0.05, 0.04, 0.06, 7, -0.06, 0, -0.03, P1.carved); folk(S, b, -0.06, -0.03, 0, c, { sit: true, y: 0.06, L: [-0.04, 0.1, 0.05], R: [0.04, 0.1, 0.05] }); folk(K, b, -0.06, -0.12, 0, DYE[1], { long: s > 0, L: [-0.025, 0.17, 0.07], R: [0.025, 0.17, 0.07], work: { s: 1, amp: 0.25, freq: 2 } }); gourd(b, 0.12, 0.008, 0.03, 1.5); basket(b, 0.17, 0.008, -0.08, 0.036, 0xe0b04a);
    // le soigneur au grand éventail de palme
    folk(K, g, 0.17, 0.05, -1.4, DYE[s < 0 ? 0 : 3], { L: [-0.02, 0.11, 0.06], R: [0.03, 0.12, 0.06], work: { s: 1, amp: 0.5, freq: 1.8, axis: [0, 1, 0], tool: (h, q) => { h.tube([q[0], q[1] - 0.04, q[2]], [q[0], q[1] + 0.06, q[2] + 0.02], 0.004, P0.post, false, 4); facet(h, [[q[0], q[1] + 0.05, q[2] + 0.02], [q[0] + 0.05, q[1] + 0.12, q[2] + 0.03], [q[0], q[1] + 0.17, q[2] + 0.035], [q[0] - 0.05, q[1] + 0.12, q[2] + 0.03]], 0xb8c060, true); } } });
    f.wall(0.01, 0.013, 0.82, 5, s * 1.36, 0, -0.4, P1.carved); { const pv: V3 = [s * 1.36, 0.76, -0.4], draw = (q: Parts) => { const w = new Lean(q, s * 1.36, -0.4, 0, 1, 0.04); facet(w, [[0, 0.44, 0], [-s * 0.13, 0.4, 0], [-s * 0.13, 0.76, 0], [0, 0.76, 0]], c, true); for (let k = 0; k < 4; k++) facet(w, [[-s * 0.02, 0.48 + k * 0.07, 0.003], [-s * 0.11, 0.48 + k * 0.07, 0.003], [-s * 0.065, 0.53 + k * 0.07, 0.003]], 0xf0e6d0, true); }; if (K.fan) K.fan(draw, pv, [0, 1, 0], 0.25, 0.8, s); else draw(p); }
  }
  // les étendards de plumes aux coins de la tribune, les torches ; derrière, on repeint vite un carré noir : il ne sera pas sec
  for (const s of [-1, 1]) for (const [x, z, h] of [[0.98, -0.66, 0.6], [0.98, -1.44, 0.86]]) { f.wall(0.009, 0.012, h, 5, s * x, 0, z, P1.carvedD); f.wall(0.042, 0.034, 0.16, 7, s * x, h - 0.02, z, 0xb8302a); f.wall(0.045, 0.045, 0.024, 7, s * x, h + 0.04, z, 0xf0c040); f.ball(0.036, s * x, h + 0.15, z, 0xb8302a, false, 1, 0.8, 1); }
  for (const [x, z, h] of [[-0.6, -0.5, 0.26], [0.36, -0.58, 0.26], [-0.62, 0.32, 0.3], [0.62, 0.32, 0.3], [-1.18, -0.76, 0.56], [1.18, -0.76, 0.56]]) fire(f, x, z, h, 1.1); for (const [x, z, h] of [[-0.44, 0.9, 0.4], [0.44, 0.9, 0.4]]) torch(f, x, 0, z, h);
  for (let r = 0; r < ROWS; r++) for (const s of [-1, 1]) f.cone(0.017, 0.055, 4, s * 0.955, Math.max(0.1, Math.ceil((-0.69 - rowZ(r)) / 0.15) * 0.055 + 0.045), rowZ(r), 0xffb050, true); f.shell('f', 1.84, 0.016, 0.01, 0, 0.066, rowZ(0) + 0.048, 0xffc070, true);

  // devant, à droite : l'œil et sa noix de coco. Il n'est pas pressé. Le petit tire sur son pagne
  { const g = f.sub(0.9, 0.98, -0.35); g.box(0.36, 0.014, 0.15, 0, 0.12, 0, P1.carved); g.shell('bd', 0.34, 0.12, 0.13, 0, 0, 0, 0xd8b88a); tapaBand(g, 0, 0.05, 0.068, 0.32, 0.04); for (const s of [-1, 1]) g.wall(0.009, 0.011, 0.4, 5, s * 0.17, 0, -0.06, P0.bamboo); facet(g, [[-0.23, 0.33, 0.12], [0.23, 0.33, 0.12], [0.21, 0.42, -0.12], [-0.21, 0.42, -0.12]], 0x9aa84e, true); for (let k = 0; k < 6; k++) facet(g, [[-0.23 + k * 0.077, 0.33, 0.121], [-0.153 + k * 0.077, 0.33, 0.121], [-0.19 + k * 0.077, 0.28, 0.13]], k % 2 ? 0x8a983e : 0xb0b85a, true); for (let k = 0; k < 4; k++) half(g, -0.13 + k * 0.08, 0.134, (k % 2) * 0.05 - 0.02, 1.1); folk(K, g, 0.04, -0.1, 0, 0xf0e6d0, { long: true, L: [-0.03, 0.16, 0.06], R: [0.04, 0.17, 0.08] });
    const e = f.sub(0.46, 1.17, 0.55, 1.2); folk(S, e, 0, 0, 0, 0xe0a93a, { L: [-0.04, 0.09, 0.02], R: [0.028, 0.155, 0.05] }); half(e, 0.028, 0.15, 0.062, 1.4); e.tube([0.03, 0.17, 0.062], [0.014, 0.19, 0.03], 0.003, 0xc8302a, false, 3); { const w = e.sub(-0.064, 0.0, 0.75); w.box(0.012, 0.13, 0.13, 0, 0.03, 0, 0x22201e); w.box(0.015, 0.014, 0.134, 0, 0.088, 0, 0xf8f2e2); } kid(K, f, 0.31, 1.09, 1.0, 0xa8402a, { L: [-0.02, 0.12, 0.07], R: [0.03, 0.13, 0.08], step: 0.05 }); }
  // devant, à gauche : le premier prix, un cochon couronné de fleurs sur son estrade, sûr de sa victoire ; son gardien
  { const g = f.sub(-0.9, 1.02, 0.4); for (let k = 0; k < 2; k++) g.cyl(0.2 - k * 0.05, 0.21 - k * 0.05, 0.05, 10, 0, k * 0.05, 0, k ? P1.coral : P0.basaltL); { const h = g.sub(0, 0, -0.5); pig(h, 0, 0.1 / 1.9, 0, 0, 0xd89a88, 1.9); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; h.add(new THREE.OctahedronGeometry(0.016), 0.066, 0.185 + Math.sin(a) * 0.052, Math.cos(a) * 0.055, [0xf0c040, 0xf4f0e8, 0xe05a6a][k % 3]); } } folk(K, g, 0.27, -0.02, -0.4, RED, { L: [-0.05, 0.14, 0.04], R: [0.04, 0.09, 0.03] }); kid(S, g, -0.1, 0.27, PI, 0xe0a93a, { L: [-0.03, 0.13, 0.06], R: [0.05, 0.2, 0.05] }); kid(S, g, 0.04, 0.3, PI, 0xf0e6d0, { L: [-0.05, 0.1, 0.02], R: [0.03, 0.12, 0.06] }); }
  // l'entrée : l'allée, deux grands poteaux, les tambours, ceux qui arrivent en retard
  for (let k = 0; k < 9; k++) f.add(new THREE.CircleGeometry(0.06 + H(k, 12) * 0.02, 6, H(k, 14) * 3).rotateX(-PI / 2), (H(k, 13) - 0.5) * 0.16, 0.009, 0.52 + k * 0.105, k % 2 ? P0.basaltL : 0x8a857a); for (const s of [-1, 1]) { carvedPost(f, s * 0.26, 0, 1.12, 0.56, 0.028, { face: true, c: P2.lashRed }); f.cyl(0.07, 0.055, 0.17, 8, s * 0.36, 0, 0.62, P1.carved); f.wall(0.073, 0.073, 0.022, 8, s * 0.36, 0.148, 0.62, P0.sennit); f.add(new THREE.CircleGeometry(0.068, 8).rotateX(-PI / 2), s * 0.36, 0.1715, 0.62, P0.tapa); folk(K, f, s * 0.36, 0.74, PI, DYE[s > 0 ? 2 : 0], { L: [-0.03, 0.18, 0.07], R: [0.03, 0.2, 0.08], work: { s: 1, amp: 0.5, freq: 2.4, phase: s } }); }
  for (const [x, z, r, c] of [[0.08, 1.32, PI - 0.1, 2], [-0.06, 1.4, PI + 0.15, 0], [-0.4, 1.36, 2.7, 1]] as [number, number, number, number][]) folk(K, f, x, z, r, DYE[c], { step: 0.04, R: [0.05, 0.16, 0.05], look: { amp: 0.4, freq: 0.6 } });
  // derrière la tribune : l'atelier des carrés de tapa, le pot de noir, un carré qui sèche
  { rope(f, [-0.875, 0.27, -1.487], [0.875, 0.27, -1.487], 0.03, 0.004, P0.sennit); for (let k = 0; k < 6; k++) { const x = -0.625 + k * 0.25; facet(f, [[x - 0.05, 0.13, -1.492], [x + 0.05, 0.13, -1.492], [x + 0.05, 0.25, -1.49], [x - 0.05, 0.25, -1.49]], [INK.R, SEA, INK.Y, INK.R, INK.W, INK.K][k], true); } }
  cocotier(f, -1.23, -1.12, 1.0, 1941, { lean: 0.02, ry: 2.2, crown: 0.22 }); cocotier(f, 1.24, -1.1, 0.88, 1943, { lean: 0.02, ry: 0.9, crown: 0.2 }); for (const [x, z, s] of [[-1.36, 0.72, 0.1], [1.36, 1.3, 0.1], [-1.34, 1.36, 0.1], [1.36, 0.66, 0.09]]) fern(f, x, z, s, Math.round(x * 30)); sitDog(f, 0.5, 1.4, 2.6); chief(K, f, 0, -0.62, 0, { y: 0, L: [-0.05, 0.09, 0.02], R: [0.05, 0.09, 0.03] });

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.52, 12).rotateX(-PI / 2), 0, 0.007, Z2, 0xeadcb8); q.shell('b', 1.86, 0.16, 0.84, 0, 0, -1.06, 0x8c867a);
  for (let r = 0; r < ROWS; r++) { const y = rowY(r), z = rowZ(r), row = FISH[ROWS - 1 - r]; for (let c = 0; c < COLS;) { let e = c + 1; while (e < COLS && row[e] === row[c]) e++; const x0 = colX(c) - CW / 2, x1 = colX(e - 1) + CW / 2; facet(q, [[x0, y + 0.13, z + 0.024], [x1, y + 0.13, z + 0.024], [x1, y + 0.202, z - 0.048], [x0, y + 0.202, z - 0.048]], row[c] === 'E' ? 0x6a5a48 : INK[row[c]]); c = e; } } q.shell('bdt', 1.76, 0.3, 0.8, 0, 0.12, -1.07, SKIN[0]);
  if (!o.bare) for (const s of [-1, 1]) { q.shell('b', 0.09, 0.09, 0.06, s * 0.09, 0, Z2, s < 0 ? BLUE : RED); q.shell('b', 0.09, 0.12, 0.06, s * 0.09, 0.09, Z2, s < 0 ? 0xa8724c : 0x8e5e40); q.shell('b', 0.055, 0.06, 0.055, s * 0.09, 0.21, Z2, HAIR); }
  for (const s of [-1, 1]) { const c = s < 0 ? BLUE : RED, g = q.sub(s * 1.17, 0.02, -s * PI / 2 + s * 0.12); facet(g, [[-0.29, 0.26, 0.2], [0.29, 0.26, 0.2], [0.29, 0.38, -0.17], [-0.29, 0.38, -0.17]], c, true); for (const x of [-0.22, 0.22]) g.wall(0.016, 0.016, 0.33, 3, x, 0, 0, P0.post); dot(g, -0.04, 0, -0.03, c); dot(g, 0.17, 0, 0.05, DYE[1]); q.wall(0.012, 0.014, 0.82, 3, s * 1.36, 0, -0.4, P1.carved); facet(q, [[s * 1.36, 0.46, -0.4], [s * 1.23, 0.44, -0.4], [s * 1.23, 0.8, -0.4], [s * 1.36, 0.8, -0.4]], c, true); for (const [z, h] of [[-0.66, 0.6], [-1.44, 0.86]]) { q.wall(0.012, 0.012, h, 3, s * 0.98, 0, z, P1.carvedD); q.shell('b', 0.075, 0.2, 0.075, s * 0.98, h - 0.02, z, 0xb8302a); } q.wall(0.028, 0.03, 0.6, 4, s * 0.26, 0, 1.12, P2.lashRed); q.wall(0.07, 0.055, 0.17, 5, s * 0.36, 0, 0.62, P1.carved); dot(q, s * 0.36, 0, 0.74, DYE[2]); }
  q.shell('b', 0.36, 0.13, 0.15, 0.9, 0, 0.98, 0xd8b88a, false, 0, -0.35); q.shell('b', 0.44, 0.03, 0.24, 0.9, 0.35, 0.98, 0x9aa84e, false, 0, -0.35); dot(q, 0.46, 0, 1.17, 0xe0a93a, 0.16); q.shell('b', 0.02, 0.15, 0.15, 0.39, 0.03, 1.2, 0x22201e, false, 0, 1.2); q.shell('b', 0.4, 0.09, 0.36, -0.9, 0, 1.02, P0.basaltL, false, 0, 0.4); q.shell('b', 0.09, 0.1, 0.18, -0.9, 0.1, 1.02, 0xd89a88, false, 0, 0.6); for (const [x, z, h] of [[-0.6, -0.5, 0.26], [0.36, -0.58, 0.26], [-0.62, 0.32, 0.3], [0.62, 0.32, 0.3], [-1.18, -0.76, 0.56], [1.18, -0.76, 0.56]]) fire(q, x, z, h, 1.3, true); q.shell('f', 1.84, 0.024, 0.01, 0, 0.06, rowZ(0) + 0.05, 0xffc070, true); cocotier(q, -1.26, -1.1, 1.0, 1941, { far: true, lean: 0.03, ry: 2.2, crown: 0.2 }); cocotier(q, 1.26, -1.08, 0.88, 1943, { far: true, lean: 0.03, ry: 0.9, crown: 0.2 });
}

export const MODELS: MahinaMaquettes = { arena: { size: 3, ages: { 1: bestSeats, 2: missingEye } } };
