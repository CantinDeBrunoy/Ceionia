import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H, dog, neonWord } from '../../../maquette';
import { folk } from '../../../barber';
import { limb } from '../../../fire';
import { tilted } from '../../../stable';
import { TEAM_FLAG } from '../../../teamPaint';
import { P0, P1, P2, P3, P5, cloth, dark } from '../kit';
import { basket, carvedPost, cocoLamp, coconutCrab, cocotier, facet, fern, frond, gourd, hen, nacreShell, paepae, palmRoof, pig, posts, soil, soup, starRing, stone, tapaBand, torch, up } from '../pieces';
import { gableRoof } from './fire';
import { colors, gasLamp, kid, lamp5, still, troop, BLACK, LIT, NIGHT, WOOD } from './frontForge';
import { post } from './workshop';

/**
 * La maison des guerriers, puis la caserne des Mahina (2 × 2) façon maquette (lot 13l, 25 déc. 2026). L'avant reste libre au
 * milieu : les patrouilles et les recrues sortent par là. L'âge 4 est le modèle commun.
 * - L'Âge des Récifs, le jeu de ficelle : pour apprendre à tirer ensemble, la troupe fait une figure de ficelle à vingt mains,
 *   quatre losanges en grosse corde. L'un d'eux s'y est pris. Une petite fille tient la même entre ses doigts et leur montre.
 * - L'Âge des Grands Voyages, le souffle du haka : trois rangs en pagne rouge, et devant eux tout se couche, les pieux, les
 *   cocotiers, les mannequins. Un bébé, assis au premier rang, n'a pas bougé. Il leur tire la langue lui aussi.
 * - L'Âge des Comptoirs, « ce qui bouge, on le salue, ce qui ne bouge pas, on le peint » : la chaux avance de gauche à droite.
 *   Tout y passe, l'herbe, les cocotiers, la sentinelle endormie, la poule sur ses œufs, et déjà la moitié du colonel.
 * - Les Cités-Récifs, le dernier tango : le grand gardien de nacre copie celui qui se tient sur son cercle. Le sergent, qui se
 *   croit seul, danse avec son balai, et le géant a déraciné un cocotier pour faire pareil. Au balcon, on met des notes.
 */
const PI = Math.PI, EARTH = 0xd0b68a, CREAM = 0xf6ecd4;
/** L'angle d'un objet couché le long de la droite de l'écran */
const ALONG = 0.63;
const SKINS = [0xa8744e, 0x9a6a44, 0xb07a52, 0xb8845a];

// ---------- L'Âge des Récifs : le jeu de ficelle ----------

/** Un point de la figure : `t` le long de la corde, `h` sa hauteur ; le plan penche en arrière, comme les gradins */
const fig = (t: number, h: number): V3 => [t, h, 0.2 - (h - 0.13) * 0.77];
/** Les quatre losanges : les sommets se touchent, les cordes du haut et du bas courent d'une main à l'autre */
function losanges(rop: (a: V3, b: V3) => void, at: (t: number, h: number) => V3, w: number, lo: number, hi: number, n = 4) {
  const m = (lo + hi) / 2, x0 = (-n * w) / 2; for (let i = 0; i < n; i++) for (const e of [lo, hi]) { rop(at(x0 + i * w, m), at(x0 + (i + 0.5) * w, e)); rop(at(x0 + (i + 0.5) * w, e), at(x0 + (i + 1) * w, m)); }
}

function strings(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), g = f.sub(0, 0, ALONG), th = [0xa8854e, 0x9a7a4a, 0xb08a58][v], leaf = [0x5f9440, 0x6f9a3c, 0x548a4a][v], ROPE = [CREAM, 0xf2e2b8, 0xf0ece0][v], KK = still(K);
  soil(f, [[0, 0.15, 0.55], [-0.5, 0.5, 0.36], [0.5, -0.2, 0.42], [-0.3, -0.5, 0.42], [0.45, 0.45, 0.34]], EARTH, 1301);

  // les deux mains : des gradins de basalte, un guerrier sur chaque marche comme un doigt, qui tire à lui
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const y = 0.025 + i * 0.13, z = 0.2 - i * 0.1, x = s * 0.77, c = i % 2 ? P0.basalt : dark(P0.basalt, 1.16);
    g.shell('b', 0.27, y - 0.012, 0.1, x, 0, z, c); g.box(0.285, 0.014, 0.112, x, y - 0.012, z, P0.basaltL); for (let k = 0; k < 3 && i; k++) g.plate(0.07, 0.05 + H(i, k) * 0.03, 0.01, x - 0.085 + k * 0.085, y - 0.105 + H(i, k + 5) * 0.02, z + 0.05, k % 2 ? P0.basaltL : dark(P0.basalt, 0.75));
    tilted(g, s * 0.76, y, z, s > 0 ? PI : 0, 0.24, (h) => { folk(KK, h, 0, 0, PI / 2, cloth(1, i + (s > 0 ? 3 : 0) + v), { L: [-0.014, 0.135, 0.085], R: [0.014, 0.12, 0.07], step: 0.055, long: (i + s) % 3 === 0, ...(i === 2 ? { beard: [0x2a2420, 0.035] as [number, number] } : {}) }); });
  }
  for (const s of [-1, 1]) { const h = g.sub(s * 0.77, -0.252, PI); for (let k = 0; k < 9; k++) h.plate(0.075 + H(k, 6) * 0.02, 0.09 + H(k, 7) * 0.05, 0.012, -0.085 + (k % 3) * 0.085, 0.03 + Math.floor(k / 3) * 0.16 + H(k, 8) * 0.02, 0.002, k % 2 ? P0.basaltL : dark(P0.basalt, 0.75)); }
  // la figure : quatre losanges tendus, les bouts qui s'ouvrent vers les dix mains, un nœud à chaque croisement
  const RO = (a: V3, b: V3) => { g.tube(a, b, 0.0125, ROPE, false, 5); const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.13), m = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; for (let k = 0; k < n; k++) g.tube(m((k + 0.5) / n), m((k + 0.5) / n + 0.016), 0.0142, 0xa8804a, false, 4); }; losanges(RO, fig, 0.25, 0.155, 0.675);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const h = 0.155 + i * 0.13, a = fig(s * 0.655, h), b = i === 0 || i === 4 ? fig(s * 0.375, h) : fig(s * 0.5, 0.415); RO(a, b); g.tube([a[0], a[1] - 0.004, a[2]], [s * 0.8, 0.09 + i * 0.13, a[2] + 0.012], 0.0075, dark(ROPE, 0.9), false, 4); }
  for (const h of [0.155, 0.675]) for (let i = 0; i < 3; i++) RO(fig(-0.375 + i * 0.25, h), fig(-0.125 + i * 0.25, h)); for (let i = 0; i < 5; i++) g.ball(0.022, ...fig(-0.5 + i * 0.25, 0.415), dark(ROPE, 0.86));
  // celui qui s'est pris dedans, la tête en bas
  tilted(g, 0.385, 0.62, fig(0, 0.62)[2] + 0.02, -0.25, PI - 0.12, (h) => { folk(KK, h.sub(0, 0, 0, 1.18), 0, 0, 0, P2.lashRed, { L: [-0.075, 0.25, 0.02], R: [0.08, 0.235, 0.03], step: 0.05 }); for (const y of [0.05, 0.1, 0.14]) h.wall(0.042, 0.042, 0.013, 6, 0, y, 0, ROPE); });

  // la petite fille sur sa pierre, la même figure entre les doigts ; le maître se penche, son bâton à la main
  { const q = f.sub(0.3, 0.55, 0.45); q.cyl(0.13, 0.14, 0.05, 8, 0, 0, 0, P0.basaltL); q.cyl(0.1, 0.1, 0.008, 8, 0, 0.05, 0, P1.mat); const h = up(q.sub(0, 0, 0, 1.28), 0.054); folk(K, h, 0, 0, 0, [0xd8a04a, 0xc8743a, 0xe0b060][v], { long: true, sit: true, L: [-0.075, 0.105, 0.07], R: [0.075, 0.105, 0.07] }); losanges((a, b) => h.tube(a, b, 0.0042, ROPE, false, 3), (t, y) => [t, y, 0.074], 0.036, 0.075, 0.147); for (const e of [0.075, 0.147]) h.tube([-0.072, e, 0.074], [0.072, e, 0.074], 0.003, ROPE, false, 3); }
  folk(K, f, 0.56, 0.5, -1.75, P0.tapa, { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.05], L: [-0.02, 0.15, 0.04], R: [0.05, 0.12, 0.03] }); { const h = f.sub(0.56, 0.5, -1.75); h.tube([0.052, 0, 0.034], [0.05, 0.27, 0.028], 0.0062, P1.carvedD, false, 4); h.ball(0.014, 0.05, 0.275, 0.028, P2.lashRed); }
  for (const [x, z, r, i] of [[0.5, 0.78, -2.35, 1], [0.34, 0.86, -3.0, 4]]) kid(K, f, x, z, r, cloth(1, i), { sit: true, y: 0.006, L: [-0.05, 0.1, 0.06], R: [0.05, 0.1, 0.06] });

  // le tambour à fente qui donne la cadence, sous sa peau de nattes
  { const q = f.sub(0.8, 0.28, -0.75); for (const s of [-1, 1]) q.box(0.03, 0.05, 0.12, s * 0.09, 0, 0, P1.carvedD); q.add(new THREE.CylinderGeometry(0.052, 0.052, 0.3, 8, 1).rotateZ(PI / 2), 0, 0.1, 0, P1.carved); q.box(0.2, 0.012, 0.02, 0, 0.145, 0, 0x1f1815); for (const s of [-1, 1]) q.add(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 8, 1, true).rotateZ(PI / 2), s * 0.11, 0.1, 0, P0.tapa); folk(K, q, 0, -0.11, 0, cloth(1, 2), { hat: 'cone', L: [-0.05, 0.2, 0.06], R: [0.05, 0.22, 0.05], work: { s: 1, amp: 0.55, freq: 1.4, tool: (h, a) => h.tube(a, [a[0], a[1] - 0.02, a[2] + 0.085], 0.006, P0.tapaBrown, false, 4) } }); }

  // la maison des guerriers au fond, ouverte, ses massues en rang, les nattes, les lampes
  { const x = -0.52, z = -0.64, y = 0.085; paepae(f, x, z, 0.92, 0.46, y, 1302); posts(f, x, y, z, 0.22, 0.17, 0.24, { n: 3, t: 0.014, c: P1.carved }); palmRoof(f, x, y + 0.24, z, 0.22, 0.25, 0.22, { c: th, rows: 5, segs: 7 }); for (const s of [-1, 1]) f.box(0.44, 0.014, 0.014, x, y + 0.225, z + s * 0.165, P1.carvedD); tapaBand(f, x, y + 0.2, z + 0.178, 0.46, 0.034, { a: P2.lashRed, b: P0.tapaBlack });
    for (let i = 0; i < 6; i++) { const u = x - 0.25 + i * 0.1; f.tube([u, y, z - 0.12], [u, y + 0.17, z - 0.15], 0.008, P1.carvedD, false, 4); f.box(0.03, 0.05, 0.014, u, y + 0.16, z - 0.15, i % 2 ? P1.carved : P0.postD); } for (const s of [-1, 1]) { f.box(0.14, 0.008, 0.2, x + s * 0.14, y, z + 0.02, P1.mat); f.box(0.05, 0.02, 0.12, x + s * 0.14, y + 0.008, z + 0.02, dark(P1.mat, 0.8)); cocoLamp(f, x + s * 0.2, y + 0.13, z + 0.14, 0.1); } }
  // la pierre que personne n'a jamais soulevée sert de perchoir à la poule ; les noix à lancer, le râtelier, les calebasses d'eau
  { const q = f.sub(-0.84, 0.08); q.ball(0.1, 0, 0.075, 0, dark(P0.basalt, 1.3), false, 1.15, 0.85, 1, 1); for (let i = 0; i < 5; i++) q.box(0.03, 0.004, 0.02, Math.cos(i * 1.3) * 0.15, 0, Math.sin(i * 1.3) * 0.14, dark(EARTH, 0.8)); hen(up(q, 0.155), 0, 0, 0.6, 0xe8ddcc); }
  { const q = f.sub(-0.9, 0.62, 0.75); for (const s of [-1, 1]) q.wall(0.009, 0.011, 0.17, 5, s * 0.13, 0, 0, P1.carved); q.box(0.3, 0.014, 0.016, 0, 0.15, 0, P1.carvedD); for (let i = 0; i < 5; i++) { const u = -0.1 + i * 0.05; q.tube([u, 0, 0.05], [u, 0.27, -0.012], 0.0055, i % 2 ? P0.bamboo : P0.postD, false, 4); q.cone(0.01, 0.04, 4, u, 0.265, -0.012, P0.basalt); } }
  gourd(f, 0.74, 0, 0.62, 1.4); gourd(f, 0.78, 0, 0.56, 1.1); basket(f, -0.76, 0, 0.86, 0.045, 0x7a5a3a); pig(f, -0.12, 0, -0.24, 0.5, 0x4a3c36, 0.85); stone(f, 0.16, 0, 0.95, 0.03, P0.basaltL, 4); stone(f, -0.16, 0, 0.95, 0.03, P0.basaltL, 7);
  for (const s of [-1, 1]) carvedPost(f, s * 0.24, 0, 0.94, 0.3, 0.021, { face: true });
  for (const [x, z, h] of [[0.95, 0.1, 0.34], [-0.62, 0.9, 0.32], [-0.94, -0.3, 0.34], [0.36, -0.86, 0.34]]) torch(f, x, 0, z, h);
  cocotier(f, 0.84, -0.82, 0.86, 1303, { leaf, lean: 0.05, ry: 0.7 }); cocotier(f, -0.86, 0.24, 0.7, 1304, { leaf, lean: 0.07, ry: 2.6 }); for (const [x, z, s] of [[0.92, 0.88, 0.08], [-0.66, 0.92, 0.06], [0.3, -0.93, 0.08], [0.93, -0.5, 0.07], [-0.93, -0.93, 0.07], [0.62, 0.94, 0.05]]) fern(f, x, z, s, Math.round(x * 50 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()), G = q.sub(0, 0, ALONG); q.add(new THREE.CircleGeometry(0.8, 9).rotateX(-PI / 2), 0, 0.003, 0, EARTH);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 0.025 + i * 0.13, z = 0.2 - i * 0.1; G.shell('bd', 0.27, y, 0.1, s * 0.77, 0, z, i % 2 ? P0.basalt : P0.basaltL); G.box(0.045, 0.17, 0.05, s * 0.78, y, z, SKINS[i % 4]); }
  losanges((a, b) => G.tube(a, b, 0.014, ROPE, false, 3), fig, 0.25, 0.155, 0.675); for (const h of [0.155, 0.675]) G.tube(fig(-0.66, h), fig(0.66, h), 0.014, ROPE, false, 3); G.box(0.06, 0.2, 0.05, 0.38, 0.42, -0.09, P2.lashRed);
  { const x = -0.52, z = -0.64; q.shell('b', 0.92, 0.085, 0.46, x, 0, z, P0.basalt); q.shell('tb', 0.7, 0.24, 0.3, x, 0.085, z, dark(P1.carved, 0.8)); palmRoof(q, x, 0.325, z, 0.22, 0.26, 0.22, { c: th, far: true }); } post(q, 0.3, 0.55, 0xd8a04a, 0.05, 0.13); post(q, 0.56, 0.5, P0.tapa); q.box(0.3, 0.12, 0.1, 0.8, 0, 0.28, P1.carved, false, 0, -0.75);
  for (const [x, z, h] of [[0.95, 0.1, 0.34], [-0.62, 0.9, 0.32], [-0.94, -0.3, 0.34], [0.36, -0.86, 0.34]]) { q.wall(0.01, 0.012, h, 3, x, 0, z, P0.postD); q.cone(0.026, 0.07, 4, x, h, z, 0xffa040, true); } cocotier(q, 0.83, -0.82, 0.86, 1303, { leaf, lean: 0.03, ry: 0.7, far: true, crown: 0.15 }); cocotier(q, -0.84, 0.24, 0.7, 1304, { leaf, lean: 0.03, ry: 2.6, far: true, crown: 0.13 });
}

// ---------- L'Âge des Grands Voyages : le souffle du haka ----------

/** Un guerrier du haka : jambes ployées et ancrées, pagne rouge, la langue tirée. `pose` 0 : le poing levé, 1 : les deux bras devant, 2 : la main sur le cœur. 120 triangles */
function warrior(f: Lean, x: number, z: number, ry: number, pose: number, i: number, s = 1.1, red = P2.lashRed) {
  const g = f.sub(x, z, ry, s), c = SKINS[i % 4], hr = 0x1f1815;
  for (const u of [-1, 1]) { limb(g, [u * 0.014, 0.064, 0], [u * 0.05, 0.042, 0.018], 0.016, 0.013, c, 4); limb(g, [u * 0.05, 0.046, 0.018], [u * 0.048, 0, 0.004], 0.012, 0.01, c, 4); }
  g.shell('b', 0.064, 0.036, 0.044, 0, 0.044, 0, red); g.plate(0.024, 0.045, 0.004, 0, 0.022, 0.0235, dark(red, 0.7)); g.shell('b', 0.06, 0.062, 0.038, 0, 0.078, 0.002, c); g.shell('tb', 0.034, 0.034, 0.034, 0, 0.14, 0.008, c); g.shell('b', 0.037, 0.013, 0.037, 0, 0.171, 0.007, hr); g.box(0.016, 0.018, 0.016, 0, 0.184, 0, hr); g.box(0.004, 0.034, 0.012, 0.008, 0.188, -0.004, i % 2 ? CREAM : 0x2a2420);
  for (const u of [-1, 1]) g.plate(0.009, 0.007, 0.003, u * 0.008, 0.156, 0.0262, 0xffffff); g.plate(0.009, 0.018, 0.004, 0, 0.133, 0.0265, 0xd86a5a);
  const A: [V3, V3][] = pose === 0 ? [[[-0.062, 0.1, 0.03], [-0.045, 0.062, 0.05]], [[0.072, 0.15, 0.012], [0.062, 0.205, 0.024]]] : pose === 1 ? [[[-0.05, 0.12, 0.04], [-0.038, 0.128, 0.09]], [[0.05, 0.12, 0.04], [0.038, 0.128, 0.09]]] : [[[-0.07, 0.112, 0.026], [-0.012, 0.118, 0.04]], [[0.066, 0.1, 0.02], [0.05, 0.062, 0.046]]];
  A.forEach(([e, h], k) => { const u = k ? 1 : -1; limb(g, [u * 0.032, 0.132, 0], e, 0.012, 0.0105, c, 4); limb(g, e, h, 0.0105, 0.012, c, 4); });
}
/** Le vent du haka souffle vers +x : de combien se couche ce qui se trouve en (x, z), en radians */
const gust = (x: number, z: number) => Math.max(0.25, 1.05 - Math.max(0, x - 0.2) * 0.45 - Math.abs(z) * 0.4);
/** Cocotier ployé par le souffle, toutes ses palmes d'un côté */
function bent(f: Lean, x: number, z: number, h: number, b: number, leaf: number, far = false) {
  const at = (t: number): V3 => [x + b * t * t, h * (t - 0.16 * t * t * t), z], n = far ? 2 : 5, T = at(1); for (let k = 0; k < n; k++) f.tube(at(Math.max(0, k / n - 0.02)), at((k + 1) / n), 0.025 - (k / n) * 0.011, k % 2 ? 0x776348 : 0x8a7458, false, far ? 3 : 6);
  const L = [-1.05, -0.62, -0.25, 0.1, 0.45, 0.85, 0.3, -0.45], m = far ? 4 : 8, s = far ? 0.2 : 0.3; for (let k = 0; k < m; k++) { const a = L[far ? k * 2 : k], u = Math.cos(a), w = Math.sin(a), y = 0.05 - (k % 3) * 0.045, M: V3 = [T[0] + u * s * 0.5, T[1] + y + 0.03, T[2] + w * s * 0.5], E: V3 = [T[0] + u * s, T[1] + y - 0.02, T[2] + w * s * 0.92], q: V3 = [M[0] - w * 0.036, M[1] - 0.022, M[2] + u * 0.036], r: V3 = [M[0] + w * 0.036, M[1] - 0.022, M[2] - u * 0.036]; facet(f, [T, q, E, M], k % 2 ? leaf : dark(leaf, 0.86), true); facet(f, [T, M, E, r], dark(leaf, k % 2 ? 0.72 : 0.8), true); }
  if (!far) for (const u of [-1, 1]) f.ball(0.02, T[0] + 0.02, T[1] - 0.025, T[2] + u * 0.02, u > 0 ? 0x7a8a3e : 0x6a4a2a);
}

function gale(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), RED = P2.lashRed, th = [0x9a7a4a, 0x8a7048, 0xa8864e][v], leaf = [0x5f9440, 0x6f9a3c, 0x548a4a][v], KK = still(K), X0 = -0.3, W = 0.32, g = f.sub(0, 0, W), at = (x: number, z: number): [number, number] => [x * Math.cos(W) - z * Math.sin(W), x * Math.sin(W) + z * Math.cos(W)];
  soil(f, [[0.1, 0.1, 0.62], [-0.5, 0.05, 0.5], [0.62, -0.1, 0.36], [-0.4, -0.62, 0.42], [0.1, 0.72, 0.3]], EARTH, 1311);

  // la troupe : trois rangs, le même geste au même instant, chaque rang frappe le sol à son tour ; le chef devant
  const POSE = [0, 1, 2][v]; for (let r = 0; r < 3; r++) { const x = -0.77 + r * 0.19, row = (q: Lean) => { for (let i = 0; i < 5; i++) warrior(q, x + (i % 2) * 0.03, -0.33 + i * 0.185, PI / 2, POSE, i + r * 3); }; if (K.fan) K.fan((q) => row(g.on(q, [0, 0, 0])), g.w(x, 0, 0.04), [Math.sin(W), 0, Math.cos(W)], 0.05, 0.7, r * 0.12, 0.012); else row(g); }
  warrior(g, -0.2, 0.05, PI / 2, 0, 2, 1.4, 0xa8442a); { const q = g.sub(-0.2, 0.05, PI / 2, 1.4); facet(q, [[-0.034, 0.135, -0.022], [0.034, 0.135, -0.022], [0.05, 0.03, -0.04], [-0.05, 0.03, -0.04]], P0.tapa, true); q.tube([0.062, 0.16, 0.024], [0.075, 0.3, 0.0], 0.006, P1.carvedD, false, 4); q.box(0.028, 0.06, 0.012, 0.075, 0.28, 0, P1.carved); }
  // le souffle : il soulève le sable en vagues
  for (const [r, c] of [[0.42, 0xf0e0ba], [0.62, 0xe8d6ac], [0.82, 0xe0cca0]]) { const P: number[] = [], n = 9, a = (k: number) => -0.85 + (k * 1.7) / n, at = (k: number, q: number, y: number): V3 => [X0 + Math.cos(a(k)) * q, y, 0.05 + Math.sin(a(k)) * q]; for (let k = 0; k < n; k++) { const t = (j: number) => 0.024 * Math.sin((j * PI) / n), A = at(k, r - 0.045, 0.001), B = at(k + 1, r - 0.045, 0.001), C = at(k, r, t(k)), D = at(k + 1, r, t(k + 1)), E = at(k, r + 0.02, 0.001), G = at(k + 1, r + 0.02, 0.001); P.push(...A, ...B, ...C, ...C, ...B, ...D, ...C, ...D, ...E, ...E, ...D, ...G); } soup(g, P, 0, 0, 0, c); }

  // le bébé, sur sa natte, ne bouge pas : il leur tire la langue lui aussi
  { const q = g.sub(0.12, 0.06, -PI / 2 + 0.55, 1.15); q.box(0.2, 0.008, 0.2, 0, 0, 0, CREAM); for (const s of [-1, 1]) q.box(0.2, 0.002, 0.018, 0, 0.008, s * 0.08, RED); const h = up(q.sub(0, 0, 0, 1.02), 0.009), c = SKINS[3]; h.box(0.074, 0.03, 0.062, 0, 0, 0, CREAM); for (const u of [-1, 1]) { limb(h, [u * 0.02, 0.016, 0.02], [u * 0.044, 0.012, 0.072], 0.015, 0.013, c, 5); limb(h, [u * 0.026, 0.066, 0.004], [u * 0.072, 0.1, 0.03], 0.0115, 0.0115, c, 5); } h.shell('b', 0.056, 0.05, 0.044, 0, 0.028, 0, c); h.box(0.058, 0.052, 0.054, 0, 0.076, 0.004, c); h.box(0.016, 0.03, 0.014, 0, 0.128, 0, 0x1f1815); h.box(0.024, 0.008, 0.02, 0, 0.128, 0, RED); for (const u of [-1, 1]) h.plate(0.01, 0.011, 0.003, u * 0.014, 0.102, 0.032, 0x1f1815); h.plate(0.014, 0.02, 0.005, 0, 0.074, 0.032, 0xe0705a); }

  // tout le reste se couche : les pieux de droite, les mannequins, les visiteurs, la poule
  const lean = (x: number, z: number, draw: (g: Lean) => void, k = 1, y = 0) => tilted(g, x, y, z, 0, -gust(x, z) * k, draw);
  for (let i = 0; i < 17; i++) { const z = -0.62 + i * 0.1; if (z > 0.7) break; lean(0.6 + H(i, 3) * 0.03, z, (g) => { const h = 0.3 + H(i, 4) * 0.07; g.wall(0.0145, 0.016, h, 4, 0, 0, 0, i % 2 ? P2.palisade : dark(P2.palisade, 0.84)); g.cone(0.015, 0.04, 4, 0, h, 0, i % 4 ? 0x8a7050 : RED); }); }
  for (const [x, z, i] of [[0.34, -0.34, 0], [0.38, 0.4, 1], [0.2, 0.62, 2]]) lean(x, z, (g) => { g.wall(0.013, 0.015, 0.3, 5, 0, 0, 0, P0.postD); g.tube([0, 0.2, -0.1], [0, 0.2, 0.1], 0.0095, P0.postD, false, 4); g.wall(0.032, 0.05, 0.13, 6, 0, 0.11, 0, P0.thatchL); g.wall(0.052, 0.05, 0.014, 6, 0, 0.15, 0, i % 2 ? RED : P0.tapaBrown); g.ball(0.036, 0, 0.3, 0, 0xc88a4a, false, 1, 1.05, 1, 1); for (const u of [-1, 1]) g.box(0.004, 0.012, 0.01, -0.034, 0.3, u * 0.012, 0x1f1815); for (let k = 0; k < 5; k++) g.tube([0.02, 0.33, -0.02 + k * 0.01], [0.09, 0.36 + (k % 2) * 0.02, -0.04 + k * 0.02], 0.004, P0.thatchL, false, 3); });
  for (const [x, z, i] of [[0.4, 0.0, 0], [0.4, 0.17, 1]]) lean(x, z, (g) => { folk(KK, g, 0, 0, -PI / 2, cloth(2, 1 + i * 2), { L: [-0.03, 0.17, 0.06], R: [0.03, 0.17, 0.06], step: 0.05, hair: 0x2a2420 }); facet(g, [[0.02, 0.135, -0.034], [0.02, 0.135, 0.034], [0.19, 0.2, 0.06], [0.2, 0.17, -0.05]], i ? 0xd8a860 : P0.tapa, true); facet(g, [[0.02, 0.135, 0.034], [0.03, 0.09, 0.03], [0.17, 0.13, 0.05], [0.19, 0.2, 0.06]], P0.tapaBrown, true); }, 0.7);
  tilted(g, 0.5, 0.4, -0.12, 0.4, 0.5, (g) => { hen(g, 0, 0, PI, 0xe8ddcc); for (const u of [-1, 1]) facet(g, [[0, 0.03, u * 0.01], [0.02, 0.05, u * 0.05], [-0.02, 0.04, u * 0.045]], 0xd8c8b0, true); }); for (let i = 0; i < 7; i++) { const x = 0.24 + H(i, 21) * 0.5, z = -0.5 + H(i, 22) * 1.0; facet(g, [[x, 0.16 + H(i, 23) * 0.3, z], [x + 0.05, 0.18 + H(i, 23) * 0.3, z - 0.012], [x + 0.055, 0.165 + H(i, 23) * 0.3, z + 0.014]], i % 2 ? leaf : P0.thatchL, true); }
  { const [a, b] = at(0.3, -0.62), [c, d] = at(0.62, -0.84); bent(g, a, b, 0.86, 0.3, leaf); bent(g, c, d, 0.58, 0.2, leaf); }

  // la maison à pignon rouge derrière eux, la palissade droite de ce côté-là, la porte devant
  { const x = -0.44, z = -0.7, w = 0.86, d = 0.36, y = 0.05, h = 0.17; f.box(w + 0.08, y, d + 0.08, x, 0, z, P2.earth); f.shell('tb', w - 0.04, h, d - 0.05, x, y, z, P2.palisade); for (let i = 0; i < 9; i++) f.plate(0.012, h, 0.008, x - 0.37 + i * 0.0925, y, z + d / 2 - 0.026, i % 2 ? RED : dark(P2.palisade, 0.75)); f.plate(0.1, 0.135, 0.01, x + 0.09, y, z + d / 2 - 0.025, 0xffb860, true); for (const u of [-1, 1]) f.plate(0.07, 0.05, 0.01, x + 0.09 + u * 0.2, y + 0.07, z + d / 2 - 0.025, 0xffb860, true); gableRoof(f, x, y + h, z, w, d + 0.06, 0.25, th); f.box(0.008, 0.08, 0.07, x + w / 2 - 0.02, y + 0.04, z, 0xffb860, true); carvedPost(f, x + w / 2 + 0.01, y + h + 0.25, z, 0.06, 0.016, { c: RED, face: true }); }
  for (let i = 0; i < 19; i++) { const z = -0.88 + i * 0.1, h = 0.3 + H(i, 8) * 0.07; f.wall(0.0145, 0.016, h, 4, -0.95, 0, z, i % 2 ? P2.palisade : dark(P2.palisade, 0.84)); f.cone(0.015, 0.04, 4, -0.95, h, z, i % 4 ? 0x8a7050 : RED); } for (let i = 0; i < 7; i++) { const x = -0.85 + i * 0.1, h = 0.17 + H(i, 9) * 0.05; f.wall(0.0145, 0.016, h, 4, x, 0, 0.93, i % 2 ? P2.palisade : dark(P2.palisade, 0.84)); f.cone(0.015, 0.04, 4, x, h, 0.93, i % 3 ? 0x8a7050 : RED); } f.tube([-0.95, 0.19, -0.9], [-0.95, 0.19, 0.93], 0.008, RED, false, 4); f.tube([-0.95, 0.12, 0.945], [-0.22, 0.12, 0.945], 0.008, RED, false, 4);
  for (const s of [-1, 1]) carvedPost(f, s * 0.19, 0, 0.93, 0.42, 0.024, { c: RED, face: true }); f.box(0.46, 0.032, 0.03, 0, 0.385, 0.93, RED); tapaBand(f, 0, 0.387, 0.947, 0.4, 0.028, { a: P2.lashBlack, b: P2.lashBlack });
  // le gong de bois, l'étendard qui claque, les torches dont la flamme se couche
  { const q = f.sub(0.12, -0.5, 0.35); for (const s of [-1, 1]) q.wall(0.01, 0.012, 0.32, 5, s * 0.12, 0, 0, RED); q.box(0.3, 0.02, 0.022, 0, 0.31, 0, RED); q.box(0.19, 0.06, 0.03, 0, 0.18, 0, P1.carved); q.box(0.12, 0.012, 0.004, 0, 0.204, 0.016, 0x1f1815); for (const s of [-1, 1]) q.tube([s * 0.07, 0.24, 0], [s * 0.08, 0.31, 0], 0.003, P0.sennit, false, 3); }
  { const [x, z] = at(0.12, -0.84); g.tube([x, 0, z], [x + 0.03, 0.4, z], 0.011, P1.carved); g.tube([x + 0.03, 0.4, z], [x + 0.1, 0.78, z], 0.009, P1.carved); facet(g, [[x + 0.1, 0.77, z], [x + 0.35, 0.74, z + 0.03], [x + 0.33, 0.62, z + 0.01], [x + 0.075, 0.64, z]], TEAM_FLAG, true); }
  for (const [x, z, h] of [[-0.86, 0.8, 0.32], [-0.9, -0.44, 0.34]]) torch(f, x, 0, z, h); for (const [X, Z, h] of [[0.4, -0.42, 0.3], [0.88, 0.62, 0.26], [0.34, 0.9, 0.24]]) { const [x, z] = at(X, Z); g.tube([x, 0, z], [x + 0.05, h, z], 0.009, P0.bamboo); g.ball(0.02, x + 0.05, h, z, P0.postD); tilted(g, x + 0.055, h + 0.004, z, 0, -1.25, (g) => { g.cone(0.018, 0.1, 5, 0, 0, 0, P0.fire, true); g.cone(0.01, 0.055, 4, 0, 0.006, 0.009, 0xffd08a, true); }); }
  for (const [x, z, s] of [[-0.7, 0.8, 0.05], [0.92, 0.92, 0.07], [-0.1, -0.93, 0.06], [0.93, -0.92, 0.08]]) fern(f, x, z, s, Math.round(x * 50 + z * 90), leaf); for (const [x, z] of [[0.86, 0.24], [0.84, -0.4], [0.6, 0.86]]) frond(f, x, 0.004, z, 0.18, 0.2, leaf);

  if (!K.far) return;
  const q = new Lean(K.far()), G = q.sub(0, 0, W); q.add(new THREE.CircleGeometry(0.85, 9).rotateX(-PI / 2), 0, 0.003, 0, EARTH);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = -0.77 + r * 0.19 + (i % 2) * 0.03, z = -0.33 + i * 0.185; G.shell('b', 0.05, 0.1, 0.07, x, 0.08, z, SKINS[(i + r) % 4]); G.shell('tb', 0.055, 0.08, 0.08, x, 0, z, RED); } G.box(0.07, 0.28, 0.09, -0.2, 0, 0.05, 0xa8442a); G.box(0.1, 0.14, 0.1, 0.12, 0.008, 0.06, SKINS[3]); G.box(0.23, 0.01, 0.23, 0.12, 0, 0.06, CREAM);
  for (let i = 0; i < 9; i++) { const z = -0.86 + i * 0.19, a = gust(0.6, z); if (z < 0.7 && i) G.tube([0.6, 0, z], [0.6 + Math.sin(a) * 0.31, Math.cos(a) * 0.31, z], 0.02, P2.palisade, false, 3); q.wall(0.02, 0.022, 0.32, 3, -0.95, 0, z, P2.palisade); }
  for (const [x, z] of [[0.34, -0.34], [0.38, 0.4], [0.2, 0.62], [0.4, 0], [0.4, 0.17]]) { const a = gust(x, z); G.tube([x, 0, z], [x + Math.sin(a) * 0.26, Math.cos(a) * 0.26, z], 0.034, x === 0.4 ? P0.tapa : P0.thatchL, false, 4); }
  { const x = -0.44, z = -0.7; q.shell('b', 0.84, 0.23, 0.34, x, 0, z, P2.palisade); gableRoof(q, x, 0.22, z, 0.86, 0.42, 0.25, th, true); q.box(0.1, 0.12, 0.01, x + 0.09, 0.05, z + 0.175, 0xffb860, true); } for (const s of [-1, 1]) q.wall(0.024, 0.026, 0.46, 4, s * 0.19, 0, 0.93, RED); q.box(0.46, 0.035, 0.03, 0, 0.385, 0.93, RED); { const [a, b] = at(0.3, -0.62), [c, d] = at(0.56, -0.74), [x, z] = at(0.12, -0.84); bent(G, a, b, 0.86, 0.3, leaf, true); bent(G, c, d, 0.58, 0.2, leaf, true); facet(G, [[x + 0.1, 0.77, z], [x + 0.35, 0.74, z + 0.03], [x + 0.33, 0.62, z + 0.01], [x + 0.075, 0.64, z]], TEAM_FLAG, true); G.tube([x, 0, z], [x + 0.1, 0.78, z], 0.012, P1.carved, false, 3); }
  for (const [x, z, h] of [[-0.86, 0.8, 0.32], [-0.9, -0.44, 0.34], [0.45, -0.44, 0.3], [0.93, 0.6, 0.26], [0.39, 0.88, 0.24]]) q.cone(0.026, 0.07, 4, x, h, z, 0xffa040, true);
}

// ---------- L'Âge des Comptoirs : ce qui ne bouge pas, on le peint ----------

/** Où en est la chaux, sur la droite de l'écran : tout ce qui est à gauche est déjà peint */
const FRONT = 0.06, across = (x: number, z: number) => 0.81 * x - 0.59 * z, reach = (z: number) => FRONT + 0.03 * Math.sin(z * 17);
/** Passe à la chaux ce que `draw` pose, là où `side` est négatif ; un triangle à cheval est coupé net. Les lumières restent */
function limed(f: Lean, draw: (g: Lean) => void, side: (x: number, z: number) => number = (x, z) => across(x, z) - reach(z)) {
  const q = new Parts(); draw(new Lean(q, f.x0, f.z0, f.ry, f.k, f.base));
  for (const g of q.body) {
    const p = g.attributes.position, m = g.attributes.normal, c = g.attributes.color, out: [number[], number[], number[]] = [[], [], []];
    const put = (i: number, white: boolean, ...V: V3[]) => { const w = 0.72 + 0.26 * Math.sqrt(c.getX(i) * 0.3 + c.getY(i) * 0.6 + c.getZ(i) * 0.1); for (const a of V) { out[0].push(...a); out[1].push(m.getX(i), m.getY(i), m.getZ(i)); out[2].push(...(white ? [w, w * 0.975, w * 0.91] : [c.getX(i), c.getY(i), c.getZ(i)])); } };
    for (let i = 0; i < p.count; i += 3) {
      const V = [0, 1, 2].map((k): V3 => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), D = V.map((a) => side(a[0], a[2])), n = D.filter((d) => d < 0).length;
      if (n % 3 === 0) { put(i, n > 0, ...V); continue; }
      // le sommet seul de son côté, puis les deux autres
      const k = D.findIndex((d) => (d < 0) === (n === 1)), [A, B, C] = [V[k], V[(k + 1) % 3], V[(k + 2) % 3]], cut = (E: V3, e: number): V3 => { const u = D[k] / (D[k] - e); return [A[0] + (E[0] - A[0]) * u, A[1] + (E[1] - A[1]) * u, A[2] + (E[2] - A[2]) * u]; }, b = cut(B, D[(k + 1) % 3]), d = cut(C, D[(k + 2) % 3]);
      put(i, n === 1, A, b, d); put(i, n !== 1, b, B, C, b, C, d);
    }
    const h = new THREE.BufferGeometry(); (['position', 'normal', 'color'] as const).forEach((a, k) => h.setAttribute(a, new THREE.BufferAttribute(new Float32Array(out[k]), 3))); f.p.body.push(h);
  }
  f.p.glow.push(...q.glow);
}
/** L'herbe déjà blanche : un bord en coups de brosse */
function whitewash(f: Lean, y: number, n: number) {
  const O: V3 = [-0.5, y, 0.3], P: V3[] = []; for (let k = 0; k <= 9; k++) { const a = 0.62 + (k / 9) * 3.55, q = 0.95 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.7 * (0.94 + H(k, 31) * 0.06); P.push([Math.max(-0.97, Math.min(0.97, Math.cos(a) * q)), y, Math.max(-0.97, Math.min(0.97, Math.sin(a) * q))]); }
  for (let k = 0; k <= n; k++) { const z = -0.86 + (k / n) * 1.72, u = reach(z) + (k % 2 ? 0.055 : -0.035); P.push([(u + 0.59 * z) / 0.81, y, z]); }
  for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; facet(f, (a[0] - O[0]) * (b[2] - O[2]) - (a[2] - O[2]) * (b[0] - O[0]) > 0 ? [O, b, a] : [O, a, b], 0xf2ede2); }
}
/** La longue caserne de planches, sa véranda, son toit de tôle : une planche et une onde sur deux, pour que la chaux s'arrête net */
function longhouse(f: Lean, roof: number, far = false) {
  const x0 = -0.9, w = 1.62, z = -0.68, d = 0.34, y = 0.06, h = 0.24, n = far ? 9 : 27, s = w / n; f.shell('b', w + 0.04, y, d + 0.2, x0 + w / 2, 0, z + 0.05, P0.basaltL); for (const e of [0, 1]) f.shell('tbfd' + (e ? 'l' : 'r'), 0.02, h, d, x0 + e * w, y, z, WOOD);
  for (let k = 0; k < n; k++) { const x = x0 + (k + 0.5) * s, c = k % 2 ? WOOD : dark(WOOD, 0.88), t = k % 2 ? roof : dark(roof, 0.86), a = x - s / 2, b = x + s / 2; f.plate(s, h, 0.012, x, y, z + d / 2, c); f.shell('tbrlf', s, h, 0.012, x, y, z - d / 2, c); for (const e of [-1, 1]) facet(f, e > 0 ? [[a, y + h - 0.01, z + d / 2 + 0.05], [b, y + h - 0.01, z + d / 2 + 0.05], [b, y + h + 0.17, z], [a, y + h + 0.17, z]] : [[b, y + h - 0.01, z - d / 2 - 0.05], [a, y + h - 0.01, z - d / 2 - 0.05], [a, y + h + 0.17, z], [b, y + h + 0.17, z]], t, !far); facet(f, [[a, y + h - 0.055, z + d / 2 + 0.17], [b, y + h - 0.055, z + d / 2 + 0.17], [b, y + h - 0.005, z + d / 2 + 0.03], [a, y + h - 0.005, z + d / 2 + 0.03]], dark(t, 0.92), true); }
  for (const e of [0, 1]) facet(f, [[x0 + e * w, y + h - 0.01, z - d / 2], [x0 + e * w, y + h - 0.01, z + d / 2], [x0 + e * w, y + h + 0.16, z]], dark(WOOD, 0.8), true); if (far) return;
  for (let k = 0; k < 9; k++) f.shell('tb', 0.018, h - 0.055, 0.018, x0 + 0.03 + (k * (w - 0.06)) / 8, y, z + d / 2 + 0.155, P1.carved); for (let k = 0; k < 8; k++) if (k !== 5) f.box(0.17, 0.008, 0.01, x0 + 0.13 + (k * (w - 0.06)) / 8, y + 0.075, z + d / 2 + 0.155, P1.carvedD);
}

function whiteness(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintGreen, P3.paintRust, P3.paintBlue][v], leaf = [0x5f9440, 0x6f9a3c, 0x548a4a][v], KK = still(K), ALL = () => -1, BLANC = 0xf6f2ea, pt = (u: number, z: number): [number, number] => [(u + 0.59 * z) / 0.81, z], EYES = ALONG;
  soil(f, [[0.5, 0.08, 0.42], [0.62, 0.42, 0.3], [0.2, -0.12, 0.3]], EARTH, 1321); whitewash(f, 0.002, 16);

  // la caserne, ses fenêtres allumées, le peintre à cheval sur le faîte
  limed(f, (g) => longhouse(g, roof), (x, z) => across(x, z) + 0.12); for (const [x, c] of [[-0.76, 0], [-0.54, 0], [-0.32, 1], [0.32, 1], [0.54, 1]]) { f.plate(0.1, 0.12, 0.008, x, 0.13, -0.504, c ? roof : BLANC); f.plate(0.078, 0.098, 0.008, x, 0.14, -0.5, LIT, true); f.box(0.006, 0.098, 0.004, x, 0.14, -0.495, c ? dark(roof, 0.7) : BLANC); } for (const x of [-0.72, -0.4, -0.08, 0.24, 0.56]) { const g = f.sub(x, -0.857, PI); g.plate(0.1, 0.12, 0.008, 0, 0.13, 0, x < -0.6 ? BLANC : roof); g.plate(0.078, 0.098, 0.008, 0, 0.14, 0.004, LIT, true); } f.plate(0.13, 0.2, 0.008, 0.1, 0.06, -0.504, roof); f.plate(0.1, 0.18, 0.008, 0.1, 0.06, -0.5, LIT, true); f.box(0.2, 0.03, 0.07, 0.1, 0, -0.43, P0.basaltL);
  { const g = up(f.sub(-0.62, -0.68, 2.0), 0.482); troop(K, g, 0, 0, 0, { sit: true, L: [-0.05, 0.03, 0.03], R: [0.045, 0.05, 0.06], work: { s: 1, amp: 0.35, freq: 1.1, tool: (h, a) => { h.tube(a, [a[0], a[1] - 0.06, a[2] + 0.06], 0.004, WOOD, false, 3); h.box(0.05, 0.014, 0.024, a[0], a[1] - 0.075, a[2] + 0.064, BLANC); } } }); g.cup(0.02, 0.016, 0.026, 6, -0.07, 0.0, 0.0, BLANC); }

  // le front : trois peintres au long manche, leurs seaux, le baquet de chaux qui fume
  for (const [z, i] of [[0.74, 0], [0.44, 1], [0.12, 2]]) { const [x, zz] = pt(reach(z) - 0.09, z), g = troop(K, f, x, zz, 2.2, { L: [-0.02, 0.12, 0.05], R: [0.03, 0.105, 0.06], step: 0.03, work: { s: 1, amp: 0.3, freq: 0.9, phase: i * 0.33, axis: [0, 1, 0], tool: (h, a) => { h.tube([a[0], a[1] + 0.03, a[2] - 0.04], [a[0], 0.012, a[2] + 0.13], 0.0045, WOOD, false, 4); h.box(0.075, 0.018, 0.028, a[0], 0.002, a[2] + 0.135, BLANC); } } }); g.plate(0.046, 0.09, 0.004, 0, 0.03, 0.02, BLANC); f.cup(0.026, 0.02, 0.034, 6, x - 0.07, 0, zz + 0.07, i ? BLANC : P3.iron); }
  { const [x, z] = pt(-0.1, 0.28); f.cup(0.075, 0.07, 0.08, 9, x, 0, z, WOOD); f.wall(0.077, 0.077, 0.012, 9, x, 0.05, z, BLACK); f.add(new THREE.CircleGeometry(0.068, 9).rotateX(-PI / 2), x, 0.081, z, 0xffffff); f.tube([x - 0.02, 0.05, z], [x + 0.06, 0.19, z - 0.02], 0.006, P0.bamboo, false, 4); }
  // le cocotier du front, à moitié peint, et son échelle
  { const x = 0.13, z = -0.14; limed(f, (g) => cocotier(g, x, z, 0.62, 1322, { leaf, lean: 0.01, ry: 0, crown: 0.27 }), (a, c) => across(a, c) - across(x, z) - 0.012); for (const s of [-1, 1]) f.tube([x - 0.2, 0, z + 0.11 + s * 0.028], [x - 0.035, 0.5, z + 0.03 + s * 0.022], 0.006, WOOD, false, 4); for (let k = 1; k < 7; k++) { const t = k / 7; f.tube([x - 0.2 + 0.165 * t, 0.5 * t, z + 0.08 - 0.08 * t], [x - 0.2 + 0.165 * t, 0.5 * t, z + 0.14 - 0.08 * t], 0.004, WOOD, false, 3); } troop(KK, f, x - 0.1, z + 0.085, 2.0, { y: 0.32, L: [-0.04, 0.44, 0.05], R: [0.035, 0.52, 0.05] }); f.box(0.02, 0.05, 0.014, x - 0.045, 0.52, z + 0.03, BLANC); }

  // ce qui ne bougeait pas : le cocotier, le canon et ses boulets, la brouette, les pierres du chemin, la sentinelle, la poule
  limed(f, (w) => {
    cocotier(w, -0.84, -0.18, 0.78, 1323, { leaf, lean: 0.06, ry: 2.4 });
    { const g = w.sub(-0.66, 0.16, ALONG); g.tube([-0.12, 0.075, 0], [0.2, 0.15, 0], 0.034, P2.pearl, false, 8); g.add(new THREE.TorusGeometry(0.034, 0.009, 4, 8).rotateY(PI / 2), 0.2, 0.15, 0, BLACK, false, 0.23); g.ball(0.036, -0.13, 0.074, 0, P2.pearl); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.075, 0.075, 0.018, 10).rotateX(PI / 2), 0, 0.075, s * 0.055, WOOD); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.026, 6).rotateX(PI / 2), 0, 0.075, s * 0.055, BLACK); } g.box(0.2, 0.022, 0.05, -0.12, 0.02, 0, WOOD); for (const [a, b, c] of [[0, 0, 0], [0.05, 0, 0], [0.025, 0, 0.042], [0.025, 0.04, 0.014]]) g.ball(0.025, 0.24 + a, 0.022 + b, 0.05 + c, BLACK, false, 1, 1, 1, 1); }
    { const g = w.sub(-0.27, 0.36, ALONG + 0.3); facet(g, [[-0.07, 0.05, 0.045], [0.07, 0.05, 0.045], [0.09, 0.1, 0.065], [-0.09, 0.1, 0.065]], WOOD, true); facet(g, [[-0.07, 0.05, -0.045], [0.07, 0.05, -0.045], [0.09, 0.1, -0.065], [-0.09, 0.1, -0.065]], WOOD, true); facet(g, [[0.07, 0.05, -0.045], [0.07, 0.05, 0.045], [0.09, 0.1, 0.065], [0.09, 0.1, -0.065]], WOOD, true); g.box(0.15, 0.01, 0.09, 0, 0.045, 0, WOOD); g.add(new THREE.CylinderGeometry(0.035, 0.035, 0.014, 8).rotateX(PI / 2), 0.11, 0.035, 0, BLACK); for (const s of [-1, 1]) { g.tube([0.11, 0.035, s * 0.02], [-0.2, 0.075, s * 0.05], 0.006, WOOD, false, 4); g.tube([-0.06, 0.05, s * 0.04], [-0.07, 0, s * 0.045], 0.005, WOOD, false, 3); } }
    for (let k = 0; k < 12; k++) stone(w, (k % 2 ? 1 : -1) * 0.15, 0, 0.95 - Math.floor(k / 2) * 0.1, 0.022, P0.basaltL, k + 3);
    { const g = w.sub(-0.4, 0.66, EYES); g.shell('bf', 0.17, 0.3, 0.14, 0, 0, -0.05, WOOD); g.shell('btrld', 0.15, 0.28, 0.01, 0, 0.01, -0.116, dark(WOOD, 0.3)); g.wall(0.0, 0.15, 0.09, 4, 0, 0.3, -0.05, WOOD); troop(KK, g, 0, 0.055, 0, { L: [-0.03, 0.12, 0.034], R: [0.045, 0.13, 0.03] }); g.tube([0.045, 0.002, 0.085], [0.045, 0.24, 0.085], 0.0065, WOOD, false, 4); }
    { const g = w.sub(-0.22, 0.86, 0.2, 1.7); g.wall(0.04, 0.03, 0.02, 7, 0, 0, 0, P0.thatchL); g.add(new THREE.CircleGeometry(0.038, 7).rotateX(-PI / 2), 0, 0.016, 0, P0.thatchL); hen(up(g, 0.006), 0, 0, -0.3, 0xa8603a); }
    dog(w.sub(-0.42, 0.9, 0, 1.6), 0, 0, 0.4); { const g = w.sub(-0.72, 0.42, ALONG); for (let k = 0; k < 3; k++) { g.cup(0.045, 0.04, 0.09, 8, k === 2 ? 0.05 : k * 0.1, k === 2 ? 0.09 : 0, 0, WOOD); } }
    for (const [x, z, s] of [[-0.9, 0.5, 0.08], [-0.62, 0.9, 0.07], [0.34, 0.94, 0.06]]) fern(w, x, z, s, Math.round(x * 50 + z * 90), leaf); for (const s of [0, 1, 2, 3, 4, 5, 6]) w.box(0.022, 0.13, 0.014, -0.95, 0, -0.12 + s * 0.09, WOOD); w.box(0.012, 0.02, 0.6, -0.945, 0.08, 0.15, WOOD);
  }, ALL);
  { const g = f.sub(-0.4, 0.66, EYES); for (const s of [-1, 1]) g.plate(0.011, 0.003, 0.003, s * 0.008, 0.155, 0.0725, BLACK); g.plate(0.009, 0.007, 0.003, 0, 0.144, 0.0725, 0x8a4a3a); } for (const [x, z, a] of [[-0.1, 0.88, 0.4], [-0.14, 0.94, 1.4]]) { const g = f.sub(x, z, a); g.ball(0.013, 0, 0.014, 0, 0xf6cf4a); g.ball(0.009, 0.012, 0.027, 0, 0xf6cf4a); g.box(0.007, 0.004, 0.005, 0.022, 0.025, 0, 0xe08a30); }

  { const g = troop(KK, f, -0.16, 0.12, 1.2, { step: 0.05, L: [-0.05, 0.142, 0], R: [0.05, 0.142, 0] }); g.tube([-0.12, 0.146, 0], [0.12, 0.146, 0], 0.005, P0.bamboo, false, 4); for (const s of [-1, 1]) { g.tube([s * 0.11, 0.146, 0], [s * 0.11, 0.07, 0], 0.0018, P0.sennit, false, 3); g.cup(0.024, 0.019, 0.034, 6, s * 0.11, 0.036, 0, BLANC); } }
  // ce qui bouge : le drapeau et le crabe, qu'on salue ; la section, qui saute sans arrêt ; le cochon, qui s'enfuit rayé de blanc
  { const x = -0.44, z = -0.16; f.wall(0.009, 0.013, 1.05, 6, x, 0, z, BLANC); f.ball(0.018, x, 1.06, z, 0xc8a040); const w = f.w(x, 0.93, z); (K.swing ? f.on(K.swing(w, [0, 1, 0], 0.22, 0.6), w) : f).sub(x, z, ALONG).shell('', 0.3, 0.17, 0.008, 0.16, 0.86, 0, TEAM_FLAG); const g = troop(KK, f, -0.34, 0.06, -2.6, { R: [0.024, 0.178, 0.024], L: [-0.04, 0.066, 0] }); g.box(0.03, 0.006, 0.012, 0.012, 0.182, 0.024, 0xb8845a); }
  { coconutCrab(f, 0.78, 0.2, 0.5, 0xb0522e); const g = troop(KK, f, 0.9, 0.0, -0.55, { R: [0.024, 0.178, 0.024], L: [-0.04, 0.066, 0] }); g.box(0.03, 0.006, 0.012, 0.012, 0.182, 0.024, 0xb8845a); }
  { const row = (q: Lean) => { for (let i = 0; i < 4; i++) troop(KK, q, 0.4 + i * 0.135, -0.29, 0.35, { L: [-0.075, 0.2, 0.01], R: [0.075, 0.2, 0.01], step: 0.02 }); }; if (K.fan) K.fan((q) => row(f.on(q, [0, 0, 0])), f.w(0.6, 0, -0.29), [1, 0, 0], 0.03, 1.5, 0, 0.035); else row(f); }
  { const w = f.sub(0.88, 0.46, 0.5); pig(w, 0, 0, 0, 0, 0x5a4840, 1.15); w.box(0.032, 0.052, 0.054, -0.012, 0.024, 0, BLANC); }
  // le colonel fait la sieste dans son fauteuil : une moitié est déjà blanche
  { const [x, z] = pt(0.2, 0.55), u = across(x, z); limed(f, (w) => { const g = w.sub(x, z, ALONG, 1.35); g.box(0.12, 0.014, 0.1, 0, 0.055, 0, P1.carved); g.box(0.12, 0.15, 0.014, 0, 0.055, -0.052, P1.carved); for (const s of [-1, 1]) { g.box(0.012, 0.055, 0.1, s * 0.054, 0, 0, P1.carvedD); g.box(0.016, 0.012, 0.1, s * 0.054, 0.1, 0, P1.carvedD); } troop(KK, g, 0, 0, 0, { y: 0.069, sit: true, cap: false, body: 0x9a3b26, legs: 0x2c3448, hair: 0xe8e4dc, beard: [0xe8e4dc, 0.018, 0.046], L: [-0.022, 0.118, 0.032], R: [0.022, 0.118, 0.032] }); for (const s of [-1, 1]) g.box(0.02, 0.008, 0.024, s * 0.032, 0.146, 0, 0xc8a040); for (let k = 0; k < 3; k++) g.plate(0.008, 0.01, 0.004, 0.012, 0.1 + k * 0.014, 0.02, 0xc8a040); }, (a, c) => across(a, c) - u - 0.002); }
  for (const [x, z] of [[-0.78, 0.74], [0.24, 0.93]]) limed(f, (w) => gasLamp(w, x, z, 0.33), ALL); gasLamp(f, 0.92, 0.74, 0.33); cocotier(f, 0.86, -0.42, 0.68, 1324, { leaf, lean: 0.05, ry: 5.9 }); for (const [x, z, s] of [[0.94, 0.86, 0.07], [0.93, -0.8, 0.07], [0.76, -0.93, 0.06]]) fern(f, x, z, s, Math.round(x * 50 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.4, 8).rotateX(-PI / 2), 0.5, 0.003, 0.12, EARTH); whitewash(q, 0.005, 8); limed(q, (g) => longhouse(g, roof, true), (x, z) => across(x, z) + 0.12); for (const x of [-0.76, -0.54, -0.32, 0.1, 0.32, 0.54]) q.plate(0.09, 0.11, 0.01, x, 0.13, -0.5, LIT, true);
  limed(q, (w) => { cocotier(w, -0.82, -0.18, 0.78, 1323, { leaf, lean: 0.03, ry: 2.4, far: true, crown: 0.14 }); w.box(0.17, 0.33, 0.14, -0.4, 0, 0.66, WOOD, false, 0, ALONG); w.box(0.3, 0.13, 0.14, -0.66, 0, 0.16, WOOD, false, 0, ALONG); w.box(0.16, 0.1, 0.12, -0.27, 0, 0.36, WOOD, false, 0, 0.9); w.box(0.1, 0.08, 0.08, -0.22, 0, 0.86, WOOD); w.wall(0.014, 0.014, 1.05, 3, -0.44, 0, -0.16, WOOD); }, ALL); limed(q, (w) => cocotier(w, 0.13, -0.14, 0.62, 1322, { leaf, lean: 0.01, ry: 0, crown: 0.24, far: true }), (a, c) => across(a, c) - across(0.13, -0.14) - 0.012);
  for (const z of [0.7, 0.42, 0.12]) { const [x] = pt(reach(z) - 0.09, z); post(q, x, z, NIGHT); } for (let i = 0; i < 4; i++) post(q, 0.4 + i * 0.135, -0.29, NIGHT, 0.01, 0.19); post(q, 0.9, 0, NIGHT); post(q, -0.34, 0.06, NIGHT); { const [x, z] = pt(0.2, 0.55); q.box(0.08, 0.24, 0.1, x + 0.033, 0, z - 0.024, 0x9a3b26, false, 0, ALONG); q.box(0.08, 0.24, 0.1, x - 0.033, 0, z + 0.024, BLANC, false, 0, ALONG); } cocotier(q, 0.82, -0.42, 0.68, 1324, { leaf, lean: 0.03, ry: 5.9, far: true, crown: 0.13 });
  for (const [x, z] of [[-0.78, 0.74], [0.24, 0.93], [0.92, 0.74]]) { q.wall(0.01, 0.012, 0.33, 3, x, 0, z, x > 0.8 ? BLACK : BLANC); q.box(0.045, 0.055, 0.045, x, 0.33, z, LIT, true); }
}

// ---------- Les Cités-Récifs : le dernier tango ----------

/** La figure du tango, une grande fente vers la gauche, la cavalière renversée sur le bras. Le géant (`big`, haut de 1,2) et le sergent la tiennent tous les deux, à l'identique */
function dancer(f: Lean, big: boolean, leaf = 0) {
  const n = big ? 6 : 4, skin = big ? P5.shell : SKINS[1], suit = big ? P5.shell : NIGHT, leg = big ? P5.shellD : 0x2c3448, K = big ? 1 : 1.35;
  const L = (a: V3, b: V3, r0: number, r1: number, c: number) => limb(f, a, b, r0 * K, r1 * K, c, n), J = (a: V3, r: number) => { if (big) f.ball(r, ...a, P5.neon, 'neon', 1, 1, 1, 0); };
  // les jambes : la gauche ployée devant, la droite tendue derrière
  L([-0.17, 0.5, 0.06], [-0.41, 0.3, 0.11], 0.06, 0.048, leg); L([-0.41, 0.3, 0.11], [-0.4, 0.05, 0.08], 0.05, 0.04, suit); f.box(0.17, 0.06, 0.1, -0.43, 0, 0.09, big ? P2.pearl : 0x2a2420); L([-0.05, 0.5, -0.05], [0.12, 0.27, -0.06], 0.06, 0.046, leg); L([0.12, 0.27, -0.06], [0.3, 0.05, -0.08], 0.046, 0.038, suit); f.box(0.16, 0.055, 0.09, 0.3, 0, -0.08, big ? P2.pearl : 0x2a2420, false, -0.12);
  J([-0.41, 0.3, 0.11], 0.052); J([0.12, 0.27, -0.06], 0.048);
  // le bassin, le buste cambré, la ceinture de plaques bleu nuit
  L([-0.1, 0.44, 0], [-0.13, 0.56, 0], 0.125, 0.11, big ? NIGHT : 0x2c3448); L([-0.13, 0.56, 0], [-0.2, 0.86, 0.01], 0.1, 0.165, suit); L([-0.2, 0.86, 0.01], [-0.225, 0.95, 0.01], 0.165, 0.09, suit); if (big) { f.add(new THREE.TorusGeometry(0.124, 0.012, 3, 9).rotateX(PI / 2), -0.12, 0.56, 0, P5.neon, 'neon', 0.2); for (let k = 0; k < 3; k++) { const x = -0.29 + k * 0.05; facet(f, [[x, 0.84 - k * 0.012, 0.155 + k * 0.007], [x + 0.03, 0.81 - k * 0.012, 0.16 + k * 0.007], [x + 0.06, 0.83 - k * 0.012, 0.165 + k * 0.007], [x + 0.03, 0.8 - k * 0.012, 0.155 + k * 0.007]], P5.neon, true, 'neon'); } }
  // le bras qui tient la cavalière, l'autre jeté en arrière
  J([-0.35, 0.86, 0.08], 0.066); J([-0.05, 0.92, -0.06], 0.066); L([-0.35, 0.86, 0.08], [-0.54, 0.64, 0.24], 0.05, 0.042, suit); L([-0.54, 0.64, 0.24], [-0.46, 0.38, 0.27], 0.043, 0.036, skin); J([-0.54, 0.64, 0.24], 0.046); f.box(0.13, 0.04, 0.12, -0.46, 0.33, 0.2, skin, false, -0.5); L([-0.05, 0.92, -0.06], [0.14, 1.03, -0.08], 0.05, 0.042, suit); L([0.14, 1.03, -0.08], [0.34, 1.17, -0.04], 0.042, 0.034, skin); J([0.14, 1.03, -0.08], 0.046); if (big) for (const a of [0.2, 0.7, 1.2]) f.tube([0.34, 1.17, -0.04], [0.34 + Math.cos(a) * 0.09, 1.17 + Math.sin(a) * 0.09, -0.03], 0.013, skin, false, 4); else f.ball(0.05, 0.36, 1.18, -0.04, skin);
  // la tête penchée sur elle, une fleur entre les dents
  tilted(f, -0.27, 0.93, 0.03, -0.35, 0.3, (h) => { const s = big ? 1 : 1.35; h.box(0.13 * s, 0.15 * s, 0.13 * s, 0, 0.02, 0, skin); if (big) { h.box(0.136, 0.05, 0.136, 0, 0.13, 0, NIGHT); for (let k = 0; k < 6; k++) { const a = -0.5 + k * 0.52; h.box(0.024, 0.06, 0.06, 0, 0.16 + Math.sin(a) * 0.045, Math.cos(a) * 0.075, k % 2 ? P5.neon : 0xb8a8ff, 'neon'); } h.plate(0.122, 0.042, 0.006, 0, 0.082, 0.066, P2.pearl); for (const u of [-1, 1]) h.plate(0.036, 0.015, 0.004, u * 0.032, 0.095, 0.071, 0xb8a8ff, 'neon', u * -0.22); } else { h.box(0.19, 0.05, 0.19, 0, 0.21, 0, 0x2a2420); h.box(0.2, 0.045, 0.2, 0.015, 0.25, 0, NIGHT); for (const u of [-1, 1]) h.plate(0.05, 0.012, 0.004, u * 0.045, 0.14, 0.09, 0x1f1815, false, u * -0.2); h.plate(0.14, 0.035, 0.01, 0, 0.075, 0.09, 0x1f1815); } h.tube([-0.1 * s, 0.04 * s, 0.075 * s], [0.07 * s, 0.045 * s, 0.075 * s], 0.006 * s, 0x5e8f3e, false, 3); for (let k = 0; k < 5; k++) { const a = k * 1.26; h.add(new THREE.OctahedronGeometry(0.023 * s).scale(1, 1, 0.5), (-0.1 + Math.cos(a) * -0.025) * s, (0.04 + Math.sin(a) * 0.025) * s, 0.078 * s, 0xd86a7a); } h.ball(0.014 * s, -0.1 * s, 0.04 * s, 0.09 * s, 0xf6cf4a); }, false);
  // la cavalière : un cocotier avec ses racines, ou un balai
  const at = (t: number): V3 => [0.06 - 0.94 * t, 0.1 + 0.46 * t + 0.1 * t * t, 0.2]; if (!big) { f.tube(at(0), at(0.92), 0.022, 0xd8b070, false, 4); const a = at(0.88), b = at(1.16); limb(f, a, b, 0.05, 0.12, 0xe0b84a, 6); f.tube(at(0.93), at(0.96), 0.082, 0x9a3b26, false, 6); return; }
  for (let k = 0; k < 6; k++) f.tube(at(Math.max(0, k / 6 - 0.012)), at((k + 1) / 6), 0.036 - k * 0.0028, k % 2 ? 0x776348 : 0x8a7458, false, 6); for (let k = 0; k < 7; k++) { const a = k * 0.9, b = at(0); f.tube(b, [b[0] + 0.05 + H(k, 41) * 0.05, b[1] - 0.05 + Math.cos(a) * 0.05, b[2] + Math.sin(a) * 0.07], 0.009, 0x6a4a34, false, 3); } f.ball(0.05, ...at(0), 0x7a5a3a);
  const T = at(1); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2, ca = Math.cos(a), sa = Math.sin(a), M: V3 = [T[0] - 0.03 + ca * 0.12, T[1] + 0.03 + Math.max(0, -ca) * 0.02, T[2] + sa * 0.12], E: V3 = [T[0] - 0.06 + ca * 0.19, T[1] - 0.17 - H(k, 42) * 0.07, T[2] + sa * 0.21], q: V3 = [M[0] - sa * 0.042, M[1] - 0.03, M[2] + ca * 0.042], w: V3 = [M[0] + sa * 0.042, M[1] - 0.03, M[2] - ca * 0.042]; facet(f, [T, q, E, M], k % 2 ? leaf : dark(leaf, 0.86), true); facet(f, [T, M, E, w], dark(leaf, k % 2 ? 0.74 : 0.82), true); } for (const [a, b] of [[0.03, 0.04], [0.05, -0.03], [0.0, 0.0]]) f.ball(0.028, T[0] + a, T[1] - 0.03, T[2] + b, 0x7a8a3e);
}

function tango(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), g = f.sub(0, 0, ALONG), leaf = [0x5f9440, 0x6f9a3c, 0x548a4a][v], band = [0x8a7ad8, 0xb0688a, 0x6a86b8][v], KK = still(K), OX = -0.08, OZ = -0.02;
  // la piste d'exercice de perle noire, son compas d'étoiles ; le cercle du pilote et l'anneau qui lit ses gestes
  g.cyl(0.66, 0.68, 0.016, 22, OX - 0.1, 0, OZ + 0.08, 0x5c5a78); starRing(g, OX - 0.1, 0.022, OZ + 0.08, 0.58, { t: 0.008 });
  { const a = g.w(OX - 0.08, 0.016, OZ), q = K.swing ? g.on(K.swing(a, [Math.sin(ALONG), 0, Math.cos(ALONG)], 0.035, 0.45), a) : g; dancer(up(q.sub(OX, OZ, 0, 0.96), 0.016 / 0.96), true, leaf); }
  { const x = 0.56, z = 0.42; g.cyl(0.2, 0.215, 0.05, 14, x, 0, z, P5.shellD); g.add(new THREE.TorusGeometry(0.185, 0.007, 3, 18).rotateX(PI / 2), x, 0.054, z, P5.neon, 'neon'); g.add(new THREE.TorusGeometry(0.2, 0.009, 4, 20), x, 0.24, z - 0.1, P5.shell); g.add(new THREE.TorusGeometry(0.185, 0.005, 3, 18), x, 0.24, z - 0.095, P5.neon, 'neon'); const man = (q: Lean) => dancer(up(q.sub(x + 0.02, z + 0.02, 0, 0.2), 0.052 / 0.2), false); if (K.fan) K.fan((q) => man(g.on(q, [0, 0, 0])), g.w(x, 0.05, z), [Math.sin(ALONG), 0, Math.cos(ALONG)], 0.035, 0.45, 0); else man(g); for (const s of [-0.05, 0, 0.05]) g.tube([x - 0.17, 0.02, z + s], [OX + 0.5, 0.02, OZ + 0.16 + s * 1.6], 0.004, s ? P5.neon : P5.neon2, 'neon', 3); }

  // la caserne : la longue coque tressée, son balcon, le jury et ses notes
  { const x = 0.34, z = -0.66; nacreShell(f, x, 0.04, z, 0.62, 0.27, 0.46, { c2: v === 1 ? 0xf0dfe0 : P5.nacre }); f.shell('b', 1.16, 0.04, 0.52, x, 0, z, P5.weave); f.box(0.98, 0.018, 0.17, x, 0.2, -0.32, P5.shell); f.plate(0.98, 0.008, 0.006, x, 0.205, -0.232, P5.neon, 'neon'); for (let k = 0; k < 6; k++) f.wall(0.009, 0.012, 0.2, 5, x - 0.45 + k * 0.18, 0, -0.26, P5.shellD); for (let k = 0; k < 9; k++) f.box(0.006, 0.05, 0.006, x - 0.47 + k * 0.1175, 0.218, -0.24, P5.shellD); f.box(0.97, 0.007, 0.01, x, 0.266, -0.24, P5.shell); f.plate(0.16, 0.15, 0.012, x - 0.04, 0.04, -0.386, P5.pearlGlass, true);
    ['10', '9', '10'].forEach((w, i) => { const X = x - 0.36 + i * 0.2, q = f.sub(X, -0.3, 0.25); troop(KK, q, 0, 0, 0, { y: 0.218, L: [-0.035, 0.42, 0.02], R: [0.035, 0.42, 0.02] }); q.box(0.13, 0.085, 0.01, 0, 0.42, 0.022, 0xffffff); neonWord(q, w, 0, 0.429, 0.03, 0.85, i === 1 ? 0xc8302a : NIGHT, i === 1 ? 0xc8302a : NIGHT, false); }); troop(KK, f, x + 0.24, -0.3, 0.2, { y: 0.218, L: [-0.012, 0.366, 0.034], R: [0.012, 0.366, 0.034] }); f.box(0.05, 0.045, 0.008, x + 0.247, 0.34, -0.262, 0xffffff); troop(KK, f, x + 0.38, -0.31, -0.1, { y: 0.218, L: [-0.07, 0.42, 0.01], R: [0.07, 0.42, 0.01] }); }
  // le trou du cocotier et le jardinier, les bras au ciel ; le suivant a mis un nœud, il attend son tour
  { const x = 0.56, z = 0.58; f.add(new THREE.CircleGeometry(0.07, 8).rotateX(-PI / 2), x, 0.009, z, 0x2e221a); for (let k = 0; k < 8; k++) stone(f, x + Math.cos(k * 0.8) * 0.095, 0, z + Math.sin(k * 0.8) * 0.09, 0.026, k % 2 ? 0x7a5a3a : 0x68492e, k + 60); folk(KK, f, x + 0.14, z + 0.1, -1.6, 0x6e9a5a, { L: [-0.07, 0.21, 0.01], R: [0.07, 0.21, 0.01], hat: 'brim', hatColor: P0.thatchL }); f.cup(0.03, 0.024, 0.05, 6, x + 0.24, 0, z + 0.06, P5.shellD); }
  cocotier(f, 0.9, -0.3, 0.62, 1331, { leaf, lean: 0.03, ry: 3.4, crown: 0.2 }); for (const s of [-1, 1]) facet(f, [[0.893, 0.34, -0.262], [0.893 + s * 0.06, 0.375, -0.255], [0.893 + s * 0.06, 0.305, -0.255]], 0xe08aa0, true); f.ball(0.015, 0.893, 0.34, -0.258, 0xc86a86);
  // l'orchestre : le bandonéon, la conque, les pieds dans l'herbe
  { const q = f.sub(-0.2, 0.84, -0.25); q.box(0.09, 0.05, 0.07, 0, 0, 0, P5.weave); troop(KK, q, 0, 0, 0, { y: 0.05, sit: true, L: [-0.06, 0.12, 0.05], R: [0.06, 0.12, 0.05] }); for (let k = 0; k < 7; k++) q.box(0.012, 0.05 - (k % 2) * 0.008, 0.032, -0.042 + k * 0.014, 0.095, 0.052, k === 0 || k === 6 ? P1.carved : k % 2 ? 0x9a3b26 : 0xf0dcc0); }
  troop(K, f, -0.42, 0.84, -0.05, { L: [-0.02, 0.15, 0.05], R: [0.03, 0.11, 0.05], work: { s: 1, amp: 0.4, freq: 1.8 } }); { const q = f.sub(-0.42, 0.84, -0.05); q.box(0.05, 0.036, 0.016, 0.0, 0.092, 0.036, 0xc89a6a); q.tube([-0.02, 0.112, 0.036], [-0.075, 0.15, 0.04], 0.005, P1.carved, false, 3); }
  { const x = 0.22, z = 0.8, two = (q: Lean) => { const h = q.sub(x, z, 0.5); for (const s of [-1, 1]) troop(KK, h, s * 0.043, 0, s * -PI / 2, { L: [s > 0 ? -0.075 : -0.02, s > 0 ? 0.165 : 0.115, 0.055], R: [s > 0 ? 0.02 : 0.075, s > 0 ? 0.115 : 0.165, 0.055], step: 0.022 }); }; if (K.fan) K.fan((q) => two(f.on(q, [0, 0, 0])), f.w(x, 0, z), [0, 1, 0], 0.7, 0.3, 0, 0.004); else two(f); }
  colors(f, -0.52, -0.78, 1.04, 5); for (const [x, z, h] of [[-0.88, 0.3, 0.3], [-0.72, -0.42, 0.3], [0.44, 0.92, 0.28], [0.94, 0.3, 0.28]]) lamp5(f, x, z, h);
  for (const [x, z, s] of [[-0.9, -0.62, 0.09], [-0.92, 0.62, 0.08], [0.2, 0.94, 0.06], [0.93, 0.8, 0.07], [-0.2, -0.93, 0.08], [0.94, -0.5, 0.06], [-0.6, 0.92, 0.06]]) fern(f, x, z, s, Math.round(x * 50 + z * 90), P5.algae); cocotier(f, -0.84, -0.84, 0.66, 1332, { leaf, lean: 0.05, ry: 0.4 }); f.box(0.34, 0.05, 0.05, -0.8, 0, -0.1, band, false, 0, 1.4); for (let k = 0; k < 4; k++) f.ball(0.03, -0.8 + k * 0.012, 0.055, -0.22 + k * 0.08, k % 2 ? 0xe08aa0 : 0xf0dcc0);

  if (!K.far) return;
  const q = new Lean(K.far()), G = q.sub(0, 0, ALONG); G.cyl(0.66, 0.68, 0.016, 12, OX - 0.1, 0, OZ + 0.08, 0x5c5a78); starRing(G, OX - 0.1, 0.022, OZ + 0.08, 0.58, { t: 0.01, far: true });
  G.cyl(0.2, 0.215, 0.05, 8, 0.56, 0, 0.42, P5.shellD); G.add(new THREE.TorusGeometry(0.19, 0.012, 3, 10), 0.56, 0.24, 0.32, P5.neon, 'neon'); G.box(0.06, 0.21, 0.05, 0.53, 0.05, 0.44, NIGHT);
  nacreShell(q, 0.34, 0.04, -0.66, 0.62, 0.27, 0.46, { far: true }); q.shell('b', 1.16, 0.04, 0.52, 0.34, 0, -0.66, P5.weave); q.box(0.98, 0.02, 0.17, 0.34, 0.2, -0.32, P5.shell); q.plate(0.98, 0.012, 0.01, 0.34, 0.205, -0.232, P5.neon, 'neon'); q.plate(0.16, 0.15, 0.012, 0.3, 0.04, -0.386, P5.pearlGlass, true); for (let i = 0; i < 5; i++) { post(q, 0.0 + i * 0.18, -0.3, NIGHT, 0.218, 0.16); if (i < 3) q.box(0.12, 0.08, 0.02, i * 0.2 - 0.02, 0.42, -0.28, 0xffffff); }
  post(q, 0.7, 0.68, 0x6e9a5a); post(q, -0.2, 0.84, NIGHT, 0.03, 0.14); post(q, -0.42, 0.84, NIGHT); q.box(0.12, 0.19, 0.05, 0.22, 0, 0.8, NIGHT); cocotier(q, 0.86, -0.3, 0.62, 1331, { leaf, lean: 0.04, ry: 3.4, far: true, crown: 0.13 }); cocotier(q, -0.82, -0.82, 0.66, 1332, { leaf, lean: 0.03, ry: 0.4, far: true, crown: 0.13 }); colors(q, -0.52, -0.78, 1.04, 5); for (const [x, z, h] of [[-0.88, 0.3, 0.3], [-0.72, -0.42, 0.3], [0.44, 0.92, 0.28], [0.94, 0.3, 0.28]]) { q.wall(0.009, 0.012, h, 3, x, 0, z, P5.shellD); q.ball(0.026, x, h + 0.02, z, P5.neon2, true); }
}

export const MODELS: MahinaMaquettes = { barracks: { size: 2, ages: { 1: strings, 2: gale, 3: whiteness, 5: tango } } };
