import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { beret, mast } from '../../../garrison';
import { TEAM_A, TEAM_EMBLEM } from '../../../teamPaint';
import { discWater, rectWater } from '../../../buildingWater';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, clawSail, cocotier, facet, fern, gourd, hen, hullRoof, lash, paepae, pig, smokeAt, soil, solarSail, soup, starRing, tapaBand, tinRoof, up } from '../pieces';

/**
 * La forge du front des Mahina (2 × 2) façon maquette (lot 12c, 24 déc. 2026).
 * - Âge 3, le marteau casse-noix : le plus gros marteau-pilon de l'île sert surtout à ouvrir les noix de coco. Toute la garnison
 *   fait la queue, la grand-mère, un cochon et une poule avec son œuf compris, pendant que le canon rouge attend son tour. On
 *   y grille le poisson en patientant.
 * - Âge 4, le char à balancier : un char amphibie qui coule, il suffisait d'y penser, on lui a mis un flotteur, une voile et
 *   deux rameurs. On l'essaie dans le bassin, ça fuit un peu. Une grand-mère imprime les frises de tapa sur le suivant.
 * - Âge 5, le volcan apprivoisé : la forge est un petit volcan, sa lave descend une gouttière de nacre jusqu'à la roue aux
 *   moules, d'où sortent des boucliers. En chemin, toute la section y grille ses bananes.
 *
 * Ce fichier exporte aussi les pièces communes aux six bâtiments de la garnison (`troop`, `kid`, `rope`, les lampes…)
 */
const PI = Math.PI;

// ---------- Les pièces de la garnison ----------

export const NIGHT = P1.nightBlue, BRASS = 0xc8a040, COPPER = 0xb8683e, WOOD = 0x8a7458, SAND = 0xcbb898, LIT = 0xffd08a, BLACK = P2.lashBlack, REDX = 0xc8302a, NUT = 0x6a4a2a;
/** Soldat de la garnison : vareuse bleu de nuit, calot à nos couleurs (`cap` à faux : tête nue ou chapeau de `o`) */
export function troop(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { body?: number; cap?: boolean } = {}): Lean {
  const g = folk(K, f, x, z, ry, o.body ?? NIGHT, { legs: 0x2c3448, ...o });
  if (o.cap !== false && !o.hat) beret(g, (o.y ?? 0) + (o.sit ? 0.122 : 0.18));
  return g;
}
/** Enfant du village, aux trois quarts de la taille des grands */
export const kid = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO = {}) => folk(K, f.sub(x, z, ry, 0.74), 0, 0, 0, c, o);
/** Le même kit sans personnages animés : pour ceux qui sont déjà sur une pièce qui bouge */
export const still = (K: ModelKit): ModelKit => ({ ...K, fan: undefined });
/** Corde entre deux points, avec un peu de mou */
export function rope(f: Lean, a: V3, b: V3, sag = 0, r = 0.0035, c = P0.sennit) {
  const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2];
  if (!sag) f.tube(a, b, r, c, false, 3); else { f.tube(a, m, r, c, false, 3); f.tube(m, b, r, c, false, 3); }
}
/** Réverbère à gaz du village (âge 3) */
export function gasLamp(f: Lean, x: number, z: number, h = 0.33) { f.wall(0.009, 0.014, h, 4, x, 0, z, BLACK); f.box(0.042, 0.05, 0.042, x, h, z, LIT, true); f.cone(0.038, 0.032, 4, x, h + 0.05, z, BLACK); }
/** Lampadaire de la garnison moderne : un mât de bois lamellé qui se courbe, sa barre de lumière */
export function lamp4(f: Lean, x: number, z: number, ry = 0, h = 0.36) { const g = f.sub(x, z, ry); g.tube([0, 0, 0], [0, h * 0.8, 0], 0.01, P4.glulam, false, 5); g.tube([0, h * 0.8, 0], [0, h, 0.05], 0.009, P4.glulam, false, 5); g.box(0.022, 0.012, 0.07, 0, h, 0.075, P4.concrete); g.box(0.018, 0.01, 0.06, 0, h - 0.01, 0.076, 0xffe2a8, true); }
/** Lampe de nacre des Cités-Récifs : la tige, la perle allumée dans son anneau d'étoiles */
export function lamp5(f: Lean, x: number, z: number, h = 0.3) { f.wall(0.007, 0.012, h, 5, x, 0, z, P5.shellD); f.ball(0.022, x, h + 0.02, z, P5.neon2, true); f.add(new THREE.TorusGeometry(0.034, 0.004, 3, 10).rotateX(PI / 2.4), x, h + 0.02, z, P5.neon, 'neon'); }
/** Le mât des couleurs : cocotier équarri, acier, puis nacre selon l'âge */
export const colors = (f: Lean, x: number, z: number, h: number, age: number) => mast(f, x, z, h, 0.26, 0.16, 0.02, age >= 5 ? 0xd8d0d4 : age === 4 ? 0x9aa3a8 : P1.carved);
/** Une noix de coco. 8 triangles */
export const nut = (f: Lean, x: number, y: number, z: number, s = 1, c = NUT) => f.add(new THREE.OctahedronGeometry(0.019 * s).scale(1, 1.08, 1), x, y + 0.019 * s, z, c, false, 0.3, 0, x * 7);
/** Une demi-noix ouverte, sa chair blanche vers le ciel. 24 triangles */
export function half(f: Lean, x: number, y: number, z: number, s = 1) { f.cup(0.02 * s, 0.011 * s, 0.015 * s, 6, x, y, z, 0x5a3a22); f.add(new THREE.CircleGeometry(0.017 * s, 6).rotateX(-PI / 2), x, y + 0.0155 * s, z, 0xf6f0e2); }
/** Cylindre couché de `z0` à `z1` le long de z, sans ses bouts : tronçon de canon, chaudière, obus */
export function pipe(f: Lean, x: number, y: number, z0: number, z1: number, r0: number, r1: number, seg: number, c: number, glow: Glow = false) { f.add(new THREE.CylinderGeometry(r1, r0, z1 - z0, seg, 1, true).rotateX(PI / 2), x, y, (z0 + z1) / 2, c, glow); }
/** Disque debout face à +z (ou à -z, `back`) */
export function disc(f: Lean, x: number, y: number, z: number, r: number, seg: number, c: number, glow: Glow = false, back = false) { f.add(back ? new THREE.CircleGeometry(r, seg).rotateY(PI) : new THREE.CircleGeometry(r, seg), x, y, z, c, glow); }

/** Fût de canon, la bouche vers +z ; `hot` : il sort du feu, rouge au milieu. 130 triangles */
function barrelGun(f: Lean, y: number, c: number, hot = false) {
  const seg: [number, number, number, number, number][] = [[-0.17, -0.06, 0.038, 0.035, hot ? 0xb03a1c : c], [-0.06, 0.06, 0.033, 0.029, hot ? 0xff7a2a : dark(c, 1.1)], [0.06, 0.15, 0.028, 0.025, hot ? 0xe8541e : c], [0.15, 0.185, 0.026, 0.033, hot ? 0x9a3420 : dark(c, 1.1)]];
  for (const [a, b, r0, r1, k] of seg) pipe(f, 0, y, a, b, r0, r1, 8, k, hot);
  for (const [a, r] of [[-0.17, 0.042], [-0.06, 0.039], [0.06, 0.033]]) pipe(f, 0, y, a - 0.006, a + 0.008, r, r, 8, hot ? 0x8a2e1c : BRASS, hot);
  disc(f, 0, y, 0.1845, 0.031, 8, hot ? 0x5a1e14 : 0x1c1a1c); disc(f, 0, y, -0.176, 0.042, 8, hot ? 0x7a2a1a : dark(c, 0.8), false, true); f.ball(0.015, 0, y, -0.19, hot ? 0x7a2a1a : BRASS);
}
/** Canon fini sur son affût de marine en bois peint, ses frises de tapa autour du fût, la bouche vers +z tourné de `ry` */
function gun(f: Lean, x: number, z: number, ry: number, paint: number, bands: number) {
  const g = f.sub(x, z, ry);
  for (const s of [-1, 1]) { facet(g, s > 0 ? [[0.046, 0.03, 0.13], [0.046, 0.03, -0.15], [0.046, 0.075, -0.15], [0.046, 0.12, 0.02], [0.046, 0.12, 0.13]] : [[-0.046, 0.03, -0.15], [-0.046, 0.03, 0.13], [-0.046, 0.12, 0.13], [-0.046, 0.12, 0.02], [-0.046, 0.075, -0.15]], paint, true); for (const u of [-0.11, 0.09]) g.add(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 8).rotateZ(PI / 2), s * 0.062, 0.032, u, P1.carvedD); }
  for (const u of [-0.11, 0.09]) g.box(0.1, 0.018, 0.02, 0, 0.026, u, WOOD); barrelGun(g, 0.135, 0x4a4a50);
  for (let i = 0; i < bands; i++) { const u = -0.03 + i * 0.045, r = 0.0325 - i * 0.0016; pipe(g, 0, 0.135, u, u + 0.028, r + 0.003, r + 0.002, 8, P0.tapa); for (let k = 0; k < 8; k += 1) { const a = (k / 8) * PI * 2, q = r + 0.0045, b = a + 0.33, c = a - 0.33; facet(g, [[Math.cos(c) * q, 0.135 + Math.sin(c) * q, u + 0.003], [Math.cos(b) * q, 0.135 + Math.sin(b) * q, u + 0.003], [Math.cos(a) * q, 0.135 + Math.sin(a) * q, u + 0.025]], k % 2 ? P0.tapaBrown : P0.tapaBlack, true); } }
}

// ---------- Âge 3 : le marteau casse-noix ----------

function nutcracker(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), paint = [P3.paintBlue, P3.paintRust, P3.paintGreen][v], roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], IRONC = 0x3e4046;
  soil(f, [[0.15, 0.2, 0.52], [-0.45, 0.45, 0.42], [0.6, 0.4, 0.34], [-0.4, -0.35, 0.5], [0.6, -0.35, 0.38]], SAND, 121); soil(f, [[0.2, 0.1, 0.34], [-0.2, 0.66, 0.24]], dark(SAND, 0.9), 123);
  // le marteau-pilon : son socle, ses deux jambes de fonte cintrées, la traverse, le cylindre cerclé de laiton et son chapeau
  const hx = 0.2, hz = -0.08, M = f.sub(hx, hz); M.box(0.66, 0.04, 0.3, 0, 0, 0, P0.basalt); M.shell('b', 0.62, 0.012, 0.27, 0, 0.04, 0, P0.basaltL);
  for (const s of [-1, 1]) { const J: V3[] = [[s * 0.27, 0.05, 0], [s * 0.25, 0.3, 0], [s * 0.19, 0.56, 0], [s * 0.08, 0.76, 0]]; for (let i = 0; i < 3; i++) M.tube(J[i], J[i + 1], 0.044 - i * 0.005, paint, false, 7); for (let i = 1; i < 3; i++) M.ball(0.049 - i * 0.004, ...J[i], dark(paint, 0.86)); M.box(0.13, 0.05, 0.16, s * 0.27, 0.05, 0, dark(paint, 0.8)); for (const z of [-0.055, 0.055]) M.ball(0.012, s * 0.31, 0.105, z, BRASS); M.box(0.02, 0.42, 0.05, s * 0.1, 0.3, 0, IRONC); }
  M.box(0.3, 0.07, 0.15, 0, 0.74, 0, paint); M.plate(0.26, 0.012, 0.006, 0, 0.752, 0.076, BRASS); M.plate(0.26, 0.012, 0.006, 0, 0.786, 0.076, BRASS); M.wall(0.08, 0.08, 0.3, 10, 0, 0.81, 0, IRONC); for (const y of [0.81, 0.95, 1.08]) M.wall(0.088, 0.088, 0.024, 10, 0, y, 0, BRASS); M.cone(0.088, 0.05, 10, 0, 1.104, 0, dark(paint, 0.9)); M.wall(0.018, 0.02, 0.07, 6, 0, 1.14, 0, BRASS); smokeAt(K, M, 0, 1.24, 0, 1);
  tapaBand(M, 0, 0.765, 0.078, 0.24, 0.02);
  // l'enclume et la noix ; le mouton, taillé comme un battoir à tapa géant, qui monte et retombe
  M.box(0.2, 0.06, 0.18, 0, 0.05, 0, P0.postD); M.box(0.15, 0.05, 0.14, 0, 0.11, 0, IRONC); nut(M, 0, 0.16, 0, 1.15);
  const ram = (q: Parts) => { const h = M.on(q, [0, 0, 0]); h.box(0.135, 0.17, 0.12, 0, 0.205, 0, 0x5c5e66); for (let i = 0; i < 4; i++) { h.plate(0.014, 0.15, 0.006, -0.045 + i * 0.03, 0.215, 0.061, 0x86888f); } h.box(0.15, 0.022, 0.135, 0, 0.375, 0, BRASS); h.wall(0.024, 0.024, 0.42, 7, 0, 0.39, 0, 0xb8bcc2); };
  K.fan!(ram, M.w(0, 0.2, 0), [1, 0, 0], 0, 0.22, 0, 0.17);
  // la chaudière de cuivre couchée, son foyer, sa cheminée, le tuyau jusqu'au cylindre, le chauffeur et le tas de charbon
  const B = f.sub(0.68, -0.52, PI / 2); pipe(B, 0, 0.16, -0.2, 0.2, 0.11, 0.11, 10, COPPER); disc(B, 0, 0.16, -0.2, 0.11, 10, dark(COPPER, 0.8), false, true); disc(B, 0, 0.16, 0.2, 0.11, 10, dark(COPPER, 0.85)); for (const u of [-0.17, 0, 0.17]) pipe(B, 0, 0.16, u - 0.012, u + 0.012, 0.115, 0.115, 10, BRASS); for (const u of [-0.12, 0.12]) B.box(0.2, 0.06, 0.06, 0, 0, u, P0.basalt);
  B.wall(0.035, 0.038, 0.5, 7, 0, 0.26, -0.13, BLACK); B.wall(0.046, 0.036, 0.03, 7, 0, 0.75, -0.13, BLACK); smokeAt(K, B, 0, 0.82, -0.13, 1); B.cyl(0.03, 0.03, 0.04, 7, 0, 0.265, 0.08, BRASS); disc(B, 0, 0.13, 0.203, 0.05, 7, 0xff8a34, true);
  for (const [a, b] of [[[0.68, 0.27, -0.52], [0.62, 0.62, -0.4]], [[0.62, 0.62, -0.4], [0.46, 0.92, -0.2]], [[0.46, 0.92, -0.2], [0.27, 0.96, -0.09]]] as [V3, V3][]) f.tube(a, b, 0.017, COPPER, false, 6);
  troop(K, f, 0.96, -0.36, PI + 0.5, { step: 0.045, L: [-0.02, 0.09, 0.06], R: [0.025, 0.12, 0.05], work: { s: 1, amp: 0.6, freq: 0.9, tool: (h, a) => { h.tube([a[0], a[1] + 0.03, a[2] - 0.03], [a[0] - 0.01, a[1] - 0.04, a[2] + 0.07], 0.0045, P0.post, false, 3); h.box(0.04, 0.007, 0.045, a[0] - 0.01, a[1] - 0.05, a[2] + 0.08, P3.iron); } } });
  for (let i = 0; i < 9; i++) f.add(new THREE.TetrahedronGeometry(0.028), 0.86 + (i % 3) * 0.034, 0.012 + Math.floor(i / 6) * 0.026, -0.8 + Math.floor(i / 3) * 0.034, i % 3 ? 0x24221f : 0x4c4a52, false, i, 0, i * 2);
  // le machiniste à son levier ; la noix ouverte qu'il vient d'écarter
  M.tube([0.33, 0.05, 0.12], [0.34, 0.24, 0.16], 0.007, BRASS, false, 4); M.ball(0.014, 0.34, 0.25, 0.16, REDX); troop(K, f, hx + 0.36, hz + 0.27, PI + 0.15, { hat: 'brim', body: P3.lime, apron: WOOD, L: [-0.04, 0.2, 0.05], R: [0.04, 0.12, 0.04], work: { s: -1, amp: 0.35, freq: 0.22 } });
  // la queue : le soldat qui pose sa noix, la grand-mère et son panier, l'enfant et sa noix géante, le soldat qui jongle, la
  // cuisinière et ses deux paniers, le cochon la noix dans la gueule, et la poule qui a apporté son œuf
  { const g = troop(K, f, hx - 0.01, hz + 0.27, PI, { L: [-0.025, 0.15, 0.07], R: [0.025, 0.15, 0.07] }); nut(g, 0, 0.14, 0.08); }
  { const g = folk(K, f, hx + 0.01, hz + 0.45, PI + 0.1, 0xd8a050, { skirt: P0.tapaBrown, long: true, hair: 0xe8e4dc, L: [-0.04, 0.1, 0.05], R: [0.04, 0.1, 0.05] }); g.shell('b', 0.036, 0.014, 0.036, 0, 0.17, 0, 0xe8e4dc); g.ball(0.013, 0, 0.19, -0.012, 0xe8e4dc); basket(g, 0, 0.075, 0.07, 0.035, NUT); nut(g, 0.008, 0.1, 0.07); }
  { const g = kid(K, f, hx - 0.05, hz + 0.61, PI - 0.25, cloth(3, 1), { L: [-0.055, 0.16, 0.05], R: [0.055, 0.16, 0.05] }); nut(g, 0, 0.09, 0.075, 2.7, 0x7a8a3e); }
  { const g = troop(K, f, hx - 0.19, hz + 0.74, PI / 2 + 0.75, { L: [-0.06, 0.13, 0.05], R: [0.06, 0.15, 0.05] }); nut(g, -0.05, 0.26, 0.05); nut(g, 0.045, 0.31, 0.05, 1, 0x7a8a3e); nut(g, 0.062, 0.155, 0.055); }
  { const g = folk(K, f, hx - 0.36, hz + 0.82, PI / 2 + 0.25, cloth(3, 2), { skirt: P3.lime, long: true, L: [-0.05, 0.075, 0.02], R: [0.05, 0.075, 0.02] }); for (const s of [-1, 1]) { basket(g, s * 0.062, 0.02, 0.025, 0.03, s > 0 ? NUT : 0x7a8a3e); g.tube([s * 0.05, 0.075, 0.02], [s * 0.062, 0.05, 0.025], 0.003, P1.mat, false, 3); } }
  pig(f, hx - 0.53, 0, hz + 0.86, 0.12, 0x4a3c36, 1.15); nut(f, hx - 0.432, 0.026, hz + 0.848, 0.95, 0x7a8a3e); hen(f, hx - 0.7, hz + 0.88, 0.05, 0xf0e8d8); f.ball(0.0115, hx - 0.655, 0.01, hz + 0.9, 0xfaf4e6, false, 1, 1.25, 1);
  // les buveurs sur leur bille, une demi-noix aux lèvres, et le tas des moitiés
  f.tube([0.6, 0.04, 0.68], [0.9, 0.04, 0.5], 0.036, WOOD, false, 7); { const g = troop(K, f, 0.68, 0.645, 0.5, { sit: true, y: 0.076, L: [-0.02, 0.18, 0.055], R: [0.02, 0.18, 0.055] }); half(g, 0, 0.178, 0.06, 1.1); } { const g = folk(K, f, 0.83, 0.555, 0.35, cloth(3, 3), { sit: true, y: 0.076, hat: 'brim', L: [-0.05, 0.12, 0.05], R: [0.04, 0.24, 0.05] }); half(g, 0.04, 0.245, 0.055, 1.1); }
  for (const [x, y, z] of [[0.62, 0, 0.36], [0.665, 0, 0.35], [0.64, 0, 0.4], [0.7, 0, 0.385], [0.6, 0, 0.41], [0.64, 0.017, 0.372], [0.672, 0.017, 0.39]]) half(f, x, y, z, 1.15); gourd(f, 0.76, 0, 0.75, 1.3); chips(f, 0.42, 0.24, 0.16, 12, 0xf0e8d8, 125, 0.012);
  // la halle : son paepae, ses poteaux sculptés, son toit de tôle, le four de corail et sa cheminée
  const A = f.sub(-0.48, -0.52), y0 = 0.05; paepae(A, 0, 0, 0.92, 0.72, y0, 127, { step: 0.3 }); const T = up(A, y0);
  for (const x of [-0.4, 0, 0.4]) for (const z of [-0.3, 0.3]) { if (!x && z > 0) continue; carvedPost(T, x, 0, z, 0.34, 0.017, { top: false }); } T.box(0.88, 0.028, 0.024, 0, 0.33, 0.3, P1.carved); tapaBand(T, 0, 0.3, 0.303, 0.76, 0.03); tinRoof(T, 0, 0.35, 0, 0.42, 0.42, 0.25, roof);
  T.box(0.36, 0.24, 0.24, -0.1, 0, -0.17, P1.coralD); T.box(0.4, 0.03, 0.27, -0.1, 0.24, -0.17, P1.coral); facet(T, [[-0.17, 0.05, -0.046], [-0.03, 0.05, -0.046], [-0.03, 0.12, -0.046], [-0.06, 0.16, -0.046], [-0.14, 0.16, -0.046], [-0.17, 0.12, -0.046]], 0xff8a34, false, true); for (const [x, h] of [[-0.13, 0.08], [-0.1, 0.1], [-0.065, 0.07]]) T.cone(0.018, h, 4, x, 0.05, -0.036, 0xffd884, true);
  T.wall(0.052, 0.09, 0.78, 8, -0.1, 0.27, -0.2, P1.coral); for (const y of [0.72, 0.9, 1.03]) T.wall(0.07 - (y - 0.72) * 0.03, 0.072 - (y - 0.72) * 0.03, 0.028, 8, -0.1, y, -0.2, P1.coralD); T.add(new THREE.CircleGeometry(0.05, 8).rotateX(-PI / 2), -0.1, 1.046, -0.2, 0x2a2420); smokeAt(K, T, -0.1, 1.08, -0.2, 2);
  // dessous : le forgeron et son enclume, le râtelier de pinces, le bac de trempe, la lampe
  T.box(0.08, 0.06, 0.06, 0.2, 0, 0.02, P0.postD); T.box(0.1, 0.03, 0.05, 0.2, 0.06, 0.02, IRONC); T.box(0.07, 0.012, 0.014, 0.18, 0.091, 0.02, 0xff7a2a, true); folk(K, T, 0.2, -0.1, 0, cloth(3, 0), { apron: P1.carved, L: [-0.035, 0.1, 0.06], R: [0.03, 0.16, 0.07], work: { s: 1, amp: 0.6, freq: 1.3, tool: (h, a) => { h.tube([a[0], a[1], a[2] - 0.02], [a[0], a[1] + 0.005, a[2] + 0.06], 0.004, P0.post, false, 3); h.box(0.022, 0.034, 0.022, a[0], a[1] - 0.012, a[2] + 0.06, IRONC); } } });
  T.wall(0.045, 0.04, 0.07, 8, 0.33, 0, 0.14, WOOD); T.add(new THREE.CircleGeometry(0.043, 8).rotateX(-PI / 2), 0.33, 0.062, 0.14, 0x5a7a8c); for (let i = 0; i < 4; i++) T.tube([-0.36 + i * 0.03, 0.05, -0.05], [-0.36 + i * 0.03, 0.22, -0.09], 0.004, IRONC, false, 3); T.box(0.14, 0.012, 0.012, -0.315, 0.17, -0.08, WOOD); T.box(0.03, 0.036, 0.03, 0.2, 0.27, 0.26, LIT, true); T.box(0.03, 0.036, 0.03, -0.2, 0.27, 0.26, LIT, true);
  // le canon tout rouge qui attend sur ses tréteaux, le poisson et les fruits à pain qui grillent dessus, le maître forgeron
  // bras croisés, l'apprenti qui retourne le poisson
  const cx = -0.3, cz = 0.18, G = f.sub(cx, cz, PI / 2 + 0.1); for (const u of [-0.11, 0.1]) { for (const s of [-1, 1]) G.tube([s * 0.06, 0, u], [0, 0.1, u], 0.009, IRONC, false, 4); G.box(0.08, 0.014, 0.02, 0, 0.092, u, IRONC); } barrelGun(G, 0.14, IRONC, true);
  for (const [u, c] of [[-0.09, 0x9ab0c0], [-0.03, 0xb0a080], [0.03, 0x9ab0c0]]) { G.add(new THREE.OctahedronGeometry(0.02).scale(1.6, 0.5, 0.75), 0, 0.182, u, c); facet(G, [[0.028, 0.182, u], [0.048, 0.186, u + 0.013], [0.048, 0.186, u - 0.013]], c, true); } G.ball(0.02, 0, 0.18, 0.095, 0x8a9a3e);
  folk(K, f, cx - 0.06, cz - 0.17, 0.35, cloth(3, 5), { apron: P1.carved, L: [0.025, 0.115, 0.036], R: [-0.025, 0.122, 0.04], beard: [0x2a221e, 0.03] });
  { const g = kid(K, f, cx + 0.05, cz + 0.17, PI, cloth(3, 4), { apron: P3.lime, L: [-0.04, 0.14, 0.05], R: [0.03, 0.2, 0.07], work: { s: 1, amp: 0.3, freq: 1.1, tool: (h, a) => { h.tube(a, [a[0], a[1] + 0.02, a[2] + 0.07], 0.004, IRONC, false, 3); h.box(0.03, 0.004, 0.03, a[0], a[1] + 0.018, a[2] + 0.08, IRONC); } } }); g.tube([-0.04, 0.14, 0.05], [-0.04, 0.14, 0.05], 0.002, P0.sennit); }
  // les canons finis, leurs frises, celle qui les peint ; la pyramide de boulets
  gun(f, -0.8, 0.28, -0.28, paint, 3); gun(f, -0.74, 0.66, -0.2, paint, 2); folk(K, f, -0.6, 0.6, -PI / 2 - 0.1, 0xe0b04a, { skirt: P0.tapa, long: true, L: [-0.04, 0.09, 0.04], R: [0.02, 0.17, 0.07], work: { s: 1, amp: 0.3, freq: 1.4, tool: (h, a) => { h.tube(a, [a[0], a[1] - 0.008, a[2] + 0.035], 0.003, P0.bamboo, false, 3); } } }); f.cup(0.02, 0.016, 0.024, 6, -0.57, 0, 0.72, P0.tapaBrown); f.cup(0.02, 0.016, 0.024, 6, -0.53, 0, 0.69, P0.tapaBlack);
  for (const [x, y, z] of [[0, 0, 0], [0.042, 0, 0], [0.021, 0, 0.037], [0.021, 0.034, 0.013]]) f.ball(0.021, -0.95 + x, y + 0.018, 0.5 + z, 0x3a3a40);
  // l'enseigne à la noix ouverte ; la meule où l'on affûte une herminette, un enfant à la manivelle ; les caisses de boulets, le banc
  { const g = f.sub(0.44, 0.9, 0.25); for (const s of [-1, 1]) g.tube([s * 0.06, 0, 0], [s * 0.06, 0.2, 0], 0.008, WOOD, false, 4); g.box(0.17, 0.13, 0.014, 0, 0.11, 0, P0.tapa); g.box(0.19, 0.014, 0.024, 0, 0.24, 0, P1.carved); disc(g, -0.032, 0.176, 0.0085, 0.036, 9, 0x5a3a22); disc(g, -0.032, 0.176, 0.0095, 0.029, 9, 0xfaf6ec); disc(g, -0.032, 0.176, 0.0105, 0.015, 7, 0xd8d0be); g.plate(0.03, 0.05, 0.004, 0.045, 0.172, 0.009, 0x5c5e66); g.plate(0.006, 0.05, 0.004, 0.045, 0.122, 0.009, WOOD); }
  { const g = f.sub(0.92, 0.02, -PI / 2 - 0.25); for (const s of [-1, 1]) { g.tube([s * 0.035, 0, -0.05], [s * 0.035, 0.1, 0], 0.008, WOOD, false, 4); g.tube([s * 0.035, 0, 0.05], [s * 0.035, 0.1, 0], 0.008, WOOD, false, 4); } const pv = g.w(0, 0.1, 0), a = g.ry, W = g.on(K.turn(pv, [Math.cos(a), 0, -Math.sin(a)], 0.35), pv); W.add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10).rotateZ(PI / 2), 0, 0.1, 0, 0xb8b0a0); W.box(0.032, 0.014, 0.05, 0, 0.093, 0.0, dark(0xb8b0a0, 0.7)); W.tube([0.015, 0.1, 0], [0.06, 0.1, 0], 0.006, 0x3e4046, false, 4); W.tube([0.06, 0.1, 0], [0.06, 0.13, 0], 0.005, 0x3e4046, false, 4);
    const h = troop(K, g, 0, 0.13, PI, { L: [-0.02, 0.13, 0.06], R: [0.02, 0.13, 0.06] }); h.tube([-0.02, 0.13, 0.05], [0.0, 0.14, 0.11], 0.005, P0.post, false, 3); h.box(0.026, 0.012, 0.03, 0, 0.136, 0.09, 0xc8ccd2); kid(K, g, 0.12, 0.0, -PI / 2, cloth(3, 3), { L: [-0.02, 0.14, 0.06], R: [0.03, 0.17, 0.06], work: { s: 1, amp: 0.5, freq: 0.35 } }); }
  for (const [x, y, z, a] of [[0.36, 0, -0.5, 0.1], [0.38, 0.075, -0.51, -0.2], [0.24, 0, -0.55, 0.3]]) { const g = f.sub(x, z, a); g.box(0.12, 0.07, 0.09, 0, y, 0, y ? WOOD : dark(WOOD, 0.86)); for (const u of [-0.04, 0.04]) g.box(0.012, 0.072, 0.094, u, y, 0, dark(WOOD, 0.6)); } hen(f, 0.38, -0.4, 1.9, 0xa8603a);
  // le pavois, les cocotiers, les lampes, les fanions de la halle au marteau
  colors(f, 0.7, -0.93, 0.86, 3); cocotier(f, -0.93, -0.12, 0.92, 61, { lean: 0.06, ry: PI * 0.95, crown: 0.24 }); cocotier(f, 0.3, -0.88, 1.0, 63, { lean: 0.05, ry: -0.4, crown: 0.25 }); for (const [x, z, s] of [[0.94, 0.12, 5], [-0.93, -0.92, 7], [0.55, 0.9, 9], [-0.94, 0.88, 11]]) fern(f, x, z, 0.085, s); gasLamp(f, -0.08, 0.96); gasLamp(f, -0.94, 0.06); gasLamp(f, 0.95, 0.46);
  { const a: V3 = [-0.06, 0.4, -0.2], b: V3 = [hx - 0.12, 0.76, hz + 0.06]; for (let i = 0; i < 5; i++) { const q = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.2 * t * (1 - t), a[2] + (b[2] - a[2]) * t], c = q(i / 5), d = q((i + 1) / 5); f.tube(c, d, 0.002, P0.sennit, false, 3); facet(f, [c, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2 - 0.05, (c[2] + d[2]) / 2], d], [P0.tapa, paint, 0xe0b04a][i % 3], true); } }
  if (!K.far) return;
  const Q = new Lean(K.far()), q = Q.sub(hx, hz); soil(Q, [[0.15, 0.2, 0.55], [-0.45, 0.4, 0.45]], SAND, 121);
  q.box(0.66, 0.05, 0.3, 0, 0, 0, P0.basalt); for (const s of [-1, 1]) { q.tube([s * 0.27, 0.05, 0], [s * 0.21, 0.5, 0], 0.044, paint, false, 4); q.tube([s * 0.21, 0.5, 0], [s * 0.08, 0.76, 0], 0.038, paint, false, 4); } q.box(0.3, 0.07, 0.15, 0, 0.74, 0, paint); q.wall(0.084, 0.084, 0.3, 6, 0, 0.81, 0, IRONC); q.cone(0.09, 0.06, 6, 0, 1.1, 0, BRASS); q.box(0.17, 0.11, 0.16, 0, 0.05, 0, IRONC);
  const b = Q.sub(0.68, -0.52, PI / 2); b.box(0.2, 0.2, 0.4, 0, 0.06, 0, COPPER); b.wall(0.036, 0.038, 0.5, 4, 0, 0.26, -0.13, BLACK); Q.tube([0.64, 0.3, -0.5], [0.46, 0.92, -0.2], 0.017, COPPER, false, 3); Q.tube([0.46, 0.92, -0.2], [0.27, 0.96, -0.09], 0.017, COPPER, false, 3);
  paepae(Q, -0.48, -0.52, 0.92, 0.72, y0, 127, { far: true }); for (const x of [-0.4, 0.4]) for (const z of [-0.3, 0.3]) Q.box(0.034, 0.34, 0.034, -0.48 + x, y0, -0.52 + z, P1.carved); tinRoof(Q, -0.46, y0 + 0.35, -0.52, 0.36, 0.42, 0.25, roof, { far: true }); Q.box(0.36, 0.26, 0.24, -0.58, y0, -0.69, P1.coralD); Q.plate(0.14, 0.11, 0.01, -0.58, y0 + 0.05, -0.565, 0xff8a34, true); Q.wall(0.055, 0.09, 0.78, 5, -0.58, y0 + 0.27, -0.72, P1.coral);
  { const g = Q.sub(cx, cz, PI / 2 + 0.1); g.box(0.1, 0.1, 0.24, 0, 0, 0, IRONC); pipe(g, 0, 0.14, -0.17, 0.18, 0.04, 0.03, 5, 0xe8541e, true); } for (const [x, z, a] of [[-0.8, 0.28, -0.28], [-0.74, 0.66, -0.2]]) { const g = Q.sub(x, z, a); g.box(0.12, 0.1, 0.28, 0, 0, -0.01, paint); pipe(g, 0, 0.135, -0.17, 0.18, 0.04, 0.03, 5, 0x4a4a50); }
  for (const [x, z, c, h] of [[0, 0.27, NIGHT, 0.18], [0.01, 0.45, 0xd8a050, 0.18], [-0.05, 0.61, 0x7a8a3e, 0.14], [-0.19, 0.74, NIGHT, 0.18], [-0.36, 0.82, cloth(3, 2), 0.18], [0.36, 0.27, P3.lime, 0.18]] as [number, number, number, number][]) q.box(0.055, h, 0.045, x, 0, z, c); q.box(0.1, 0.06, 0.04, -0.53, 0, 0.86, 0x4a3c36); Q.box(0.3, 0.17, 0.05, 0.75, 0, 0.6, NIGHT); Q.box(0.06, 0.18, 0.05, cx - 0.06, 0, cz - 0.17, cloth(3, 5));
  mast(Q, 0.7, -0.93, 0.86, 0.26, 0.16, 0.02, P1.carved); cocotier(Q, -0.8, -0.12, 0.92, 61, { lean: 0.02, ry: PI * 0.95, crown: 0.13, far: true }); cocotier(Q, 0.3, -0.82, 1.0, 63, { lean: 0.05, ry: -0.4, crown: 0.15, far: true });
}

// ---------- Âge 4 : le char à balancier ----------

/** Char amphibie, le nez vers +x : caisse, chenilles, tourelle et canon levé de `up`, frise de tapa au flanc. 330 triangles, 70 de loin */
function tank(f: Lean, c: number, o: { band?: number; turret?: boolean; lift?: number; far?: boolean } = {}) {
  const pr: [number, number][] = [[-0.23, 0.035], [-0.27, 0.09], [-0.23, 0.135], [0.17, 0.135], [0.29, 0.08], [0.22, 0.035]], w = 0.085, lift = o.lift ?? 0.05;
  for (const s of [-1, 1]) facet(f, (s > 0 ? pr.slice().reverse() : pr).map(([x, y]): V3 => [x, y, s * w]).reverse() as V3[], dark(c, 0.94), true); for (let i = 0; i < 5; i++) { const a = pr[i], b = pr[i + 1]; facet(f, [[a[0], a[1], w], [b[0], b[1], w], [b[0], b[1], -w], [a[0], a[1], -w]], i === 3 ? dark(c, 1.08) : c, o.far); }
  for (const s of [-1, 1]) { f.box(0.44, 0.075, 0.045, -0.01, 0.005, s * (w + 0.022), 0x34363a); if (!o.far) { f.box(0.5, 0.018, 0.052, 0, 0.082, s * (w + 0.024), c); for (let i = 0; i < 5; i++) f.add(new THREE.CircleGeometry(0.029, 7).rotateY(s > 0 ? 0 : PI), -0.18 + i * 0.085, 0.04, s * (w + 0.0455), 0x7a7e78); } }
  if (o.turret !== false) {
    f.cyl(0.07, 0.092, 0.062, o.far ? 5 : 8, -0.04, 0.135, 0, dark(c, 1.06)); const a: V3 = [0.03, 0.165, 0], m: V3 = [0.13, 0.165 + lift * 0.4, 0], b: V3 = [0.27, 0.165 + lift, 0]; f.tube(a, b, 0.0125, dark(c, 0.8), false, o.far ? 3 : 6); if (!o.far) { f.tube(a, m, 0.018, dark(c, 0.9), false, 6); f.tube([0.25, 0.165 + lift * 0.93, 0], [0.285, 0.165 + lift * 1.06, 0], 0.018, 0x34363a, false, 6); f.cyl(0.034, 0.034, 0.01, 8, -0.06, 0.197, 0, dark(c, 0.7)); }
  }
  if (o.far) return;
  for (const s of [-1, 1]) f.add(new THREE.CircleGeometry(0.013, 6).rotateY(PI / 2), 0.266, 0.092, s * 0.055, 0xfff0c0, true);
  if (o.band) tapaBand(f, -0.03, 0.1, w + 0.051, 0.36 * o.band, 0.03);
}
/** Obus de laiton debout. 36 triangles */
const shell = (f: Lean, x: number, z: number, h = 0.09, y = 0) => { f.wall(0.014, 0.014, h * 0.62, 6, x, y, z, 0xb8923e); f.cone(0.014, h * 0.4, 6, x, y + h * 0.62, z, 0x6a6e74); };

function floatingTank(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), c = [0x5f7d5c, 0x4f6f8c, 0xb08a4e][v], c2 = [0x4f6f8c, 0xb08a4e, 0x5f7d5c][v], GR = 0xd2c6a6, sailC = [0xe6d2a4, 0xe8dcc0, 0xd8c49a][v];
  soil(f, [[-0.3, 0.0, 0.55], [0.55, 0.2, 0.46], [0.6, -0.5, 0.4], [-0.6, 0.5, 0.4]], GR, 141); soil(f, [[0.6, 0.3, 0.32]], dark(GR, 0.92), 143);
  // l'atelier : quatre arches de bois lamellé, le toit en coque, le mur du fond et sa grande frise, les verrières
  const W = f.sub(-0.26, -0.6), m = 0.92, R = 0.4; W.shell('b', 1.3, 0.02, 0.72, 0, 0, 0, P4.concreteD); hullRoof(W, 0, 0.42, 0, m, R, 0.22, { c: P4.concrete, segs: 6 });
  for (const x of [-0.56, -0.19, 0.19, 0.56]) for (const s of [-1, 1]) { W.tube([x, 0.02, s * 0.33], [x, 0.24, s * 0.37], 0.017, P4.glulam, false, 5); W.tube([x, 0.24, s * 0.37], [x * 0.96, 0.44, s * 0.32], 0.015, P4.glulam, false, 5); }
  W.box(1.14, 0.4, 0.024, 0, 0.02, -0.3, P4.concrete); W.plate(1.1, 0.1, 0.006, 0, 0.29, -0.286, 0xffe9c0, true); tapaBand(W, 0, 0.16, -0.284, 1.1, 0.09, { kind: 'losanges' }); tapaBand(W, 0, 0.14, -0.314, 1.1, 0.14, { kind: 'losanges', ry: PI }); W.sub(0, -0.313, PI).plate(1.06, 0.06, 0.004, 0, 0.32, 0, 0xffe9c0, true); W.box(1.16, 0.03, 0.03, 0, 0.415, 0.35, P4.glulamD); tapaBand(W, 0, 0.415, 0.367, 1.12, 0.032); for (const x of [-0.37, 0, 0.37]) W.box(0.16, 0.012, 0.03, x, 0.4, 0.2, 0xffe2a8, true);
  // dedans : la caisse sur ses chandelles, sa tourelle pendue au palan, le mécanicien couché dessous, l'établi, les obus
  { const g = up(W.sub(-0.3, 0.12, 0.15), 0.05); tank(g, c2, { turret: false }); for (const x of [-0.18, 0.16]) for (const z of [-0.06, 0.06]) W.box(0.03, 0.06, 0.03, -0.3 + x, 0.02, 0.12 + z, 0x5a5e62); const t = up(W.sub(-0.34, 0.14, 0.7), 0.1); t.cyl(0.07, 0.092, 0.062, 8, -0.04, 0.135, 0, dark(c2, 1.06)); t.tube([0.03, 0.165, 0], [0.26, 0.17, 0], 0.013, dark(c2, 0.8), false, 6); for (const s of [-1, 1]) t.tube([-0.04 + s * 0.06, 0.195, 0], [-0.04, 0.3, 0], 0.003, 0x34363a, false, 3); }
  { const g = troop(K, W, 0.02, 0.27, PI - 0.5, { cap: false, body: 0xd8853a, L: [-0.05, 0.22, 0.05], R: [0.05, 0.24, 0.05] }); g.tube([0.05, 0.24, 0.05], [0.02, 0.35, 0.12], 0.003, 0x34363a, false, 3); }
  W.box(0.34, 0.012, 0.12, 0.38, 0.1, -0.2, P4.glulam); for (const x of [0.23, 0.53]) W.box(0.014, 0.09, 0.1, x, 0.02, -0.2, P4.steel); for (let i = 0; i < 3; i++) shell(W, 0.28 + i * 0.045, -0.2, 0.08, 0.112); W.box(0.05, 0.04, 0.05, 0.48, 0.112, -0.2, REDX); troop(K, W, 0.4, -0.06, PI, { body: 0xd8853a, cap: false, L: [-0.03, 0.12, 0.06], R: [0.03, 0.15, 0.06], work: { s: 1, amp: 0.4, freq: 1.2 } });
  // le bassin d'essai : la margelle de béton, l'eau, l'échelle de niveau peinte, les échelons
  const bx = -0.28, bz = 0.38, bw = 1.2, bd = 0.72, B = f.sub(bx, bz); for (const [x, z, w, d] of [[0, bd / 2, bw + 0.08, 0.08], [0, -bd / 2, bw + 0.08, 0.08], [bw / 2, 0, 0.08, bd - 0.08], [-bw / 2, 0, 0.08, bd - 0.08]]) B.shell('b', w, 0.075, d, x, 0, z, P4.concrete); B.add(rectWater(bw - 0.08, bd - 0.08), 0, 0.045, 0, 0x5f8fa8);
  tapaBand(B, 0, 0.018, bd / 2 + 0.04, bw, 0.04); for (const s of [-1, 1]) B.tube([bw / 2 - 0.03, 0.03, 0.1 + s * 0.03], [bw / 2 + 0.05, 0.15, 0.1 + s * 0.03], 0.005, P4.steel, false, 4);
  // le char à balancier : il tangue, la grande voile en pince de crabe, le flotteur au bout de ses bras liés, l'équipage qui rame,
  // celui qui écope et les fuites
  const pv = f.w(bx - 0.14, 0.05, bz - 0.12), T0 = f.on(K.sway(pv, [0.35, 0, 1], 0.035, 0.32), pv).sub(bx - 0.14, bz - 0.12, 0.06), T = T0.sub(0, 0, 0, 1.24), k = still(K); tank(T, c, { band: 1, lift: 0.07 });
  for (const x of [-0.17, 0.13]) { T.tube([x, 0.145, -0.1], [x, 0.16, 0.16], 0.011, P0.bamboo, false, 5); T.tube([x, 0.16, 0.16], [x, 0.09, 0.3], 0.011, P0.bamboo, false, 5); for (const z of [0.06, 0.27]) lash(T, [x, 0.15, z], [x, z > 0.1 ? 0.1 : 0.156, z + 0.03], 0.5, 0.012, [P2.lashRed, BLACK, P2.lashRed], 0.014); } canoeHull(T, -0.02, 0.03, 0.3, 0.62, 0.032, 0.055, P4.glulam);
  T.tube([-0.12, 0.19, 0], [-0.14, 0.44, 0], 0.012, P0.postD, false, 5); clawSail(T, -0.13, 0.25, 0, 0.62, { ry: 0.25, c: sailC }); { const g = T.sub(-0.13, 0, 0.25); g.box(0.12, 0.1, 0.006, 0.13, 0.5, 0.05, TEAM_EMBLEM); } rope(T, [0.24, 0.13, 0], [-0.1, 0.66, 0.02], 0, 0.0025); rope(T, [-0.25, 0.13, 0], [-0.14, 0.6, 0], 0, 0.0025);
  { const g = troop(k, T0, 0.22, 0.06, PI / 2 - 1.2, { sit: true, y: 0.15, L: [-0.05, 0.25, 0.04], R: [0.01, 0.2, 0.07] }); g.tube([-0.06, 0.29, 0.03], [0.06, 0.05, 0.11], 0.005, P0.bamboo, false, 4); g.add(new THREE.OctahedronGeometry(0.03).scale(0.7, 1.2, 0.25), 0.078, 0.02, 0.12, P0.bamboo); }
  { const g = troop(k, T0, -0.25, -0.06, PI / 2 + 1.25, { sit: true, y: 0.168, L: [-0.01, 0.21, 0.07], R: [0.05, 0.26, 0.04] }); g.tube([0.06, 0.3, 0.03], [-0.06, 0.06, 0.11], 0.005, P0.bamboo, false, 4); g.add(new THREE.OctahedronGeometry(0.03).scale(0.7, 1.2, 0.25), -0.077, 0.03, 0.12, P0.bamboo); }
  { const g = troop(k, T0, -0.04, 0.0, 0.2, { y: 0.19, hat: 'helmet', hatColor: dark(c, 0.8), L: [-0.05, 0.35, 0.05], R: [0.05, 0.34, 0.05] }); half(g, 0, 0.34, 0.075, 2); for (const [x, y, z] of [[0.0, 0.35, 0.13], [0.015, 0.33, 0.17], [-0.01, 0.28, 0.2]]) g.ball(0.01, x, y, z, 0xcfe4ec); }
  for (const [x, a] of [[0.1, 0.8], [-0.08, 1.1]]) { const P = (t: number): V3 => [x + a * 0.05 * t, 0.075 + 0.11 * t - 0.17 * t * t, 0.09 + 0.12 * t]; for (let i = 0; i < 3; i++) T.tube(P(i / 3), P((i + 1) / 3), 0.006, 0xd8e8ee, false, 4); }
  // au bord : l'instructeur et son sifflet, l'enfant qui tire le même en petit, le plongeur qui a déjà renoncé, son canard
  troop(K, f, 0.42, 0.56, -PI / 2 - 0.1, { body: P3.lime, L: [-0.03, 0.12, 0.05], R: [0.02, 0.165, 0.04] }); f.sub(0.42, 0.56, -PI / 2 - 0.1).box(0.05, 0.06, 0.006, -0.03, 0.1, 0.066, WOOD);
  { const g = kid(K, f, 0.1, 0.86, PI / 2, cloth(4, 2), { step: 0.04, L: [-0.04, 0.1, 0.02], R: [0.03, 0.12, -0.05] }); g.tube([0.03, 0.12, -0.05], [0, 0.05, -0.24], 0.003, P0.sennit, false, 3); const t = f.sub(-0.24, 0.86, 0, 0.42); tank(t, c, {}); canoeHull(t, 0, 0, 0.26, 0.5, 0.03, 0.05, P4.glulam); for (const x of [-0.12, 0.12]) t.tube([x, 0.14, 0], [x, 0.06, 0.26], 0.012, P0.bamboo, false, 3); clawSail(t, -0.1, 0.2, 0, 0.5, { c: 0xe8a04a }); }
  { const g = folk(K, B, -0.36, 0.2, PI / 2 - 0.6, 0x9a6a44, { y: -0.055, L: [-0.06, 0.05, 0.06], R: [0.06, 0.05, 0.06] }); g.add(new THREE.TorusGeometry(0.052, 0.016, 4, 9).rotateX(PI / 2), 0, 0.055, 0, 0xe8a04a); }
  // le tout premier essai, sans flotteur, est encore au fond : la tourelle dépasse, son équipage trempé attend dessus, un canard
  // s'y est installé ; le tableau noir de l'ingénieure, le char et son flotteur dessinés
  { const g = up(B.sub(0.4, -0.12, 0.7), -0.115); g.cyl(0.085, 0.11, 0.07, 8, -0.04, 0.15, 0, dark(P3.paintRust, 0.9)); g.tube([0.04, 0.185, 0], [0.24, 0.24, 0], 0.014, dark(P3.paintRust, 0.75), false, 6); g.tube([0.22, 0.234, 0], [0.255, 0.244, 0], 0.02, 0x34363a, false, 6); g.cyl(0.036, 0.036, 0.012, 8, -0.05, 0.22, 0, 0x5a2e22); const h = troop(K, g, -0.06, 0.03, 0.9, { sit: true, y: 0.23, L: [-0.018, 0.325, 0.035], R: [0.018, 0.325, 0.035] }); h.wall(0.008, 0.008, 0.01, 4, 0, 0.36, 0, NIGHT); g.add(new THREE.OctahedronGeometry(0.018).scale(1.3, 0.7, 0.8), 0.17, 0.243, 0, 0xf4efe4); g.ball(0.009, 0.187, 0.262, 0, 0x2e6a48); g.box(0.012, 0.004, 0.007, 0.199, 0.259, 0, 0xe8a030); }
  { const g = f.sub(0.74, 0.8, -0.35); for (const s of [-1, 1]) g.tube([s * 0.1, 0, 0.03], [s * 0.07, 0.29, -0.01], 0.007, P4.glulam, false, 4); g.tube([0, 0, -0.09], [0, 0.27, -0.015], 0.007, P4.glulam, false, 4); g.box(0.25, 0.16, 0.01, 0, 0.11, 0.014, 0x24384a); g.box(0.27, 0.014, 0.02, 0, 0.1, 0.018, P4.glulam); const w = 0xe8eef2, L = (a: number, b: number, c1: number, d: number) => g.tube([a, b, 0.022], [c1, d, 0.022], 0.0022, w, false, 3); L(-0.07, 0.18, 0.05, 0.18); L(0.05, 0.18, 0.07, 0.2); L(0.07, 0.2, -0.08, 0.2); L(-0.08, 0.2, -0.07, 0.18); L(-0.03, 0.2, -0.02, 0.22); L(-0.02, 0.22, 0.02, 0.22); L(0.02, 0.22, 0.08, 0.232); L(-0.06, 0.145, 0.06, 0.145); L(-0.03, 0.18, -0.03, 0.145); L(0.03, 0.18, 0.03, 0.145); L(-0.02, 0.22, -0.03, 0.258); L(-0.03, 0.258, 0.03, 0.25); folk(K, f, 0.92, 0.72, -PI / 2 - 0.5, 0xf0f0ea, { long: true, L: [-0.04, 0.1, 0.03], R: [0.02, 0.18, 0.07], work: { s: 1, amp: 0.25, freq: 0.8 } }); }
  // à droite : le char suivant, que la grand-mère imprime au battoir gravé ; le pot d'encre, le coq perché sur le canon
  const D = f.sub(0.66, 0.02, -PI / 2 - 0.35); tank(D, c2, { band: 0.55, lift: 0.1 }); { const g = f.sub(0.66, 0.02, -PI / 2 - 0.35); g.add(new THREE.OctahedronGeometry(0.022).scale(1.2, 0.9, 0.8), 0.24, 0.29, 0, 0xb0502e); g.ball(0.012, 0.264, 0.312, 0, 0xb0502e); g.box(0.008, 0.012, 0.004, 0.264, 0.322, 0, REDX); for (const a of [0.5, 0.9]) g.add(new THREE.ConeGeometry(0.012, 0.05, 4, 1, true).rotateZ(a), 0.206, 0.305, 0, 0x2a3a3a); }
  folk(K, D, -0.1, 0.24, PI, 0xd8a050, { skirt: P0.tapaBrown, hair: 0xe8e4dc, L: [-0.03, 0.09, 0.06], R: [0.03, 0.14, 0.07], work: { s: 1, amp: 0.45, freq: 1.0, tool: (h, a) => { h.tube(a, [a[0], a[1], a[2] + 0.03], 0.005, WOOD, false, 3); h.box(0.04, 0.036, 0.012, a[0], a[1] - 0.018, a[2] + 0.034, P0.tapaBrown); } } }); { const g = troop(K, D, -0.24, 0.27, PI - 0.7, { L: [-0.035, 0.11, 0.06], R: [0.035, 0.11, 0.06] }); g.cup(0.036, 0.028, 0.035, 7, 0, 0.095, 0.08, P0.basalt); g.add(new THREE.CircleGeometry(0.032, 7).rotateX(-PI / 2), 0, 0.128, 0.08, P0.tapaBrown); }
  // la réserve d'obus rangés par taille, les pneus, le pavois, les cocotiers, les lampadaires
  const S = f.sub(0.62, -0.55); S.shell('b', 0.5, 0.03, 0.28, 0, 0, 0, P4.glulamD); for (let i = 0; i < 6; i++) { const h = 0.08 + i * 0.022; shell(S, -0.2 + i * 0.075, -0.05, h * 1.2, 0.03); if (i < 5) shell(S, -0.17 + i * 0.075, 0.05, h, 0.03); } troop(K, S, 0.16, 0.22, PI, { L: [-0.03, 0.13, 0.06], R: [0.03, 0.14, 0.07], work: { s: 1, amp: 0.35, freq: 1.7, axis: [0, 1, 0], tool: (h, a) => h.box(0.03, 0.024, 0.01, a[0], a[1] - 0.01, a[2] + 0.012, 0xf4f0e8) } });
  for (const [x, z, n] of [[0.94, 0.4, 3], [0.93, 0.5, 2]]) for (let i = 0; i < n; i++) f.add(new THREE.TorusGeometry(0.038, 0.016, 4, 9).rotateX(PI / 2), x, 0.016 + i * 0.03, z, 0x26262a);
  colors(f, 0.7, -0.93, 0.9, 4); cocotier(f, -0.94, -0.12, 0.86, 71, { lean: 0.05, ry: PI, crown: 0.24 }); cocotier(f, 0.93, -0.3, 0.98, 73, { lean: 0.06, ry: -0.4, crown: 0.22 }); lamp4(f, 0.42, 0.82, PI); lamp4(f, -0.95, 0.9, PI * 0.8); lamp4(f, 0.95, 0.12, -0.9); for (const [x, z, s] of [[0.5, 0.94, 5], [-0.93, -0.92, 7], [0.4, -0.93, 9]]) fern(f, x, z, 0.085, s);
  if (!K.far) return;
  const Q = new Lean(K.far()), q = Q.sub(-0.26, -0.6); soil(Q, [[-0.3, 0.0, 0.55], [0.55, 0.2, 0.46]], GR, 141); hullRoof(q, 0.02, 0.42, 0, m - 0.1, R, 0.22, { far: true }); q.box(1.14, 0.42, 0.03, 0, 0, -0.3, P4.concrete); for (const x of [-0.56, 0, 0.56]) q.box(0.034, 0.44, 0.034, x, 0, 0.34, P4.glulam); q.plate(1.1, 0.12, 0.01, 0, 0.26, -0.28, 0xffe9c0, true); { const g = q.sub(-0.3, 0.12, 0.15); g.box(0.5, 0.14, 0.24, 0, 0.04, 0, c2); }
  const b = Q.sub(bx, bz); b.shell('b', bw + 0.08, 0.07, bd + 0.08, 0, 0, 0, P4.concrete); b.add(rectWater(bw - 0.08, bd - 0.08), 0, 0.073, 0, 0x5f8fa8); // (le char à balancier tangue : il est dessiné aussi de loin, sans rien ajouter ici)
  { const g = Q.sub(0.66, 0.02, -PI / 2 - 0.35); tank(g, c2, { far: true, lift: 0.1 }); g.box(0.06, 0.18, 0.05, -0.1, 0, 0.24, 0xd8a050); g.box(0.055, 0.18, 0.045, -0.24, 0, 0.27, NIGHT); } Q.box(0.46, 0.13, 0.16, 0.62, 0, -0.55, 0xb8923e); Q.box(0.055, 0.18, 0.045, 0.42, 0, 0.56, P3.lime);
  mast(Q, 0.7, -0.93, 0.9, 0.26, 0.16, 0.02, 0x9aa3a8); cocotier(Q, -0.78, -0.12, 0.86, 71, { lean: 0.02, ry: PI, crown: 0.15, far: true }); cocotier(Q, 0.83, -0.3, 0.98, 73, { lean: 0.02, ry: -0.4, crown: 0.15, far: true });
}

// ---------- Âge 5 : le volcan apprivoisé ----------

/** Gouttière de nacre et sa lave, le long de `pts`, large de `w` : 2 triangles de lave et 24 de rebords par tronçon */
function lavaRun(f: Lean, pts: V3[], w: number, lip = 0) {
  const n = pts.length, side = pts.map((q, i): [number, number] => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [(-dz / l) * w / 2, (dx / l) * w / 2]; });
  const e = (i: number, s: number, d = 0): V3 => [pts[i][0] + side[i][0] * s, pts[i][1] + d, pts[i][2] + side[i][1] * s], A: number[] = [], B: number[] = [];
  for (let i = 0; i + 1 < n; i++) { const [a, b, c, d] = [e(i, -1), e(i, 1), e(i + 1, 1), e(i + 1, -1)]; (i % 2 ? A : B).push(...a, ...b, ...c, ...a, ...c, ...d); if (lip) for (const s of [-1, 1]) f.tube(e(i, s * 1.12, 0.004), e(i + 1, s * 1.12, 0.004), 0.011, i % 2 ? P5.shell : lip, false, 4); }
  soup(f, A, 0, 0, 0, 0xff8428, true); soup(f, B, 0, 0, 0, 0xffa63c, true);
}
/** Bouclier rond des Cités-Récifs, debout face à +z tourné de `ry` : nacre, couronne à nos couleurs, étoile de néon. 40 triangles */
function shield(f: Lean, x: number, y: number, z: number, r: number, ry = 0, tilt = -0.2) {
  const g = (q: THREE.BufferGeometry, d: number) => q.translate(0, 0, d).rotateX(tilt); f.add(g(new THREE.CylinderGeometry(r, r, 0.012, 10).rotateX(PI / 2), 0), x, y, z, P5.shell, false, 0, 0, ry); f.add(g(new THREE.CircleGeometry(r * 0.8, 10), 0.0075), x, y, z, TEAM_A, false, 0, 0, ry); f.add(g(new THREE.CircleGeometry(r * 0.36, 4), 0.009), x, y, z, P5.neon, 'neon', 0, 0, ry);
}

function volcano(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), tint = [0xcbbcd2, 0xa9bcdc, 0xe8b698][v], stoneC = [0x55504c, 0x4c5260, 0x64483e][v], leaf = [P5.algae, 0x7aa050, 0x5e8f5a][v], vx = -0.24, vz = -0.4, V = f.sub(vx, vz), S = 14;
  soil(f, [[0.3, 0.3, 0.6], [-0.5, 0.4, 0.42], [0.6, -0.3, 0.38]], 0xd8d0c8, 161);
  // le volcan : ses pans de basalte irréguliers, l'herbe qui grimpe, la margelle de nacre du cratère et son néon, la lave dedans
  const prof: [number, number][] = [[0.57, 0], [0.45, 0.17], [0.33, 0.38], [0.22, 0.62], [0.165, 0.76]], ring = prof.map(([r, y], j) => Array.from({ length: S }, (_, i): V3 => { const a = (i / S) * PI * 2, q = j < 4 ? r * (0.94 + H(i, 160 + j) * 0.14) : r; return [Math.cos(a) * q, y + (j && j < 4 ? (H(i, 170 + j) - 0.5) * 0.05 : 0), Math.sin(a) * q]; })), T: number[][] = [[], [], [], []];
  for (let j = 0; j < 4; j++) for (let i = 0; i < S; i++) { const k = (i + 1) % S, a = ring[j][i], b = ring[j][k], c = ring[j + 1][i], d = ring[j + 1][k], green = H(i, 180 + j) > 0.3 + j * 0.28; (green ? T[2] : T[(i + j) % 2]).push(...a, ...c, ...b); (green && H(i, 190 + j) > 0.4 ? T[3] : T[(i + j + 1) % 2]).push(...b, ...c, ...d); }
  soup(V, T[0], 0, 0, 0, stoneC); soup(V, T[1], 0, 0, 0, dark(stoneC, 0.8)); soup(V, T[2], 0, 0, 0, leaf); soup(V, T[3], 0, 0, 0, dark(leaf, 0.84));
  V.add(new THREE.TorusGeometry(0.165, 0.024, 5, 14).rotateX(PI / 2), 0, 0.765, 0, P5.shell); V.add(new THREE.TorusGeometry(0.193, 0.006, 3, 18).rotateX(PI / 2), 0, 0.765, 0, P5.neon, 'neon'); V.add(new THREE.CylinderGeometry(0.16, 0.12, 0.06, 14, 1, true).scale(-1, 1, 1), 0, 0.73, 0, 0x6a2a1a); V.add(new THREE.CircleGeometry(0.15, 12).rotateX(-PI / 2), 0, 0.735, 0, 0xff8a2c, true); V.add(new THREE.CircleGeometry(0.075, 7).rotateX(-PI / 2), 0.02, 0.738, 0.01, 0xffd070, true); smokeAt(K, V, 0, 0.86, 0, 2);
  // la lave : elle sort à gauche du cratère, tourne autour de la pente jusqu'à droite, puis franchit la cour sur ses pilotis
  const R = (y: number) => { let j = 0; while (j < 3 && y > prof[j + 1][1]) j++; const [r0, y0] = prof[j], [r1, y1] = prof[j + 1]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); };
  const run: V3[] = Array.from({ length: 13 }, (_, i): V3 => { const t = i / 12, a = 2.75 - 2.05 * t, y = 0.745 - 0.5 * Math.pow(t, 0.85), r = R(y) * 1.03 + 0.045 * Math.min(1, t * 5); return [vx + Math.cos(a) * r, y + 0.022, vz + Math.sin(a) * r]; }), end = run[12], wx = 0.44, wz = 0.38, wr = 0.27, spout: V3 = [wx - 0.13, 0.2, wz - 0.13];
  run.push([end[0] + 0.1, end[1] - 0.015, end[2] + 0.13], [spout[0] - 0.06, 0.215, spout[2] - 0.09], spout); lavaRun(f, run, 0.062, tint); for (const i of [13, 14]) f.tube([run[i][0], 0, run[i][2]], [run[i][0], run[i][1] - 0.01, run[i][2]], 0.012, P5.shellD, false, 5);
  f.tube(spout, [spout[0] + 0.02, 0.11, spout[2] + 0.025], 0.014, 0xffb44c, true, 5);
  // la roue aux moules : elle tourne sous le bec, un moule plein, les suivants qui refroidissent ; le compas d'étoiles au moyeu
  f.cyl(0.1, 0.14, 0.05, 10, wx, 0, wz, P5.shellD); const pv = f.w(wx, 0.05, wz), M = f.on(K.turn(pv, [0, 1, 0], 0.035), pv); M.cyl(wr, wr - 0.03, 0.035, 16, wx, 0.05, wz, P5.shell); M.add(new THREE.TorusGeometry(wr, 0.009, 3, 20).rotateX(PI / 2), wx, 0.085, wz, tint); starRing(M, wx, 0.09, wz, 0.1, { t: 0.0045 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, x = wx + Math.cos(a) * 0.19, z = wz + Math.sin(a) * 0.19, hot = i < 5; M.wall(0.052, 0.052, 0.016, 8, x, 0.085, z, 0x4a4448); M.add(new THREE.CircleGeometry(0.047, 8).rotateX(-PI / 2), x, 0.097, z, [0xffb44c, 0xff8a2c, 0xe05a20, 0xb03c1c, 0x7a2c1c, 0x5a5258, 0xd8d0d4, 0x3a3438][i], hot); if (i === 6) M.add(new THREE.CircleGeometry(0.036, 8).rotateX(-PI / 2), x, 0.0985, z, TEAM_A); }
  // le démouleur et ses longues pinces, le bac où le bouclier siffle, le râtelier des boucliers finis
  { const g = folk(K, f, wx + 0.36, wz + 0.02, -PI / 2, P5.weave, { hat: 'helmet', hatColor: P5.shell, apron: 0x6a5a52, L: [-0.03, 0.11, 0.06], R: [0.03, 0.13, 0.07] }); for (const s of [-1, 1]) g.tube([s * 0.025, 0.12, 0.05], [s * 0.012, 0.11, 0.17], 0.004, P5.shellD, false, 3); }
  f.wall(0.1, 0.085, 0.07, 10, 0.82, 0, 0.66, P5.shell); f.add(discWater(0.093, 10), 0.82, 0.055, 0.66, 0x5f8fa8); smokeAt(K, f, 0.82, 0.1, 0.66, 1); { const g = folk(K, f, 0.66, 0.78, PI / 2 + 0.55, P5.weave, { hat: 'helmet', hatColor: P5.shell, apron: 0x6a5a52, L: [-0.02, 0.13, 0.07], R: [0.03, 0.13, 0.07] }); shield(g, 0.01, 0.11, 0.17, 0.05, 0, -1.0); g.tube([0, 0.13, 0.06], [0.01, 0.125, 0.14], 0.005, P5.shellD, false, 3); }
  { const g = f.sub(0.72, -0.32, 0.35); g.box(0.46, 0.02, 0.1, 0, 0, 0, P5.shellD); g.tube([-0.22, 0.1, -0.03], [0.22, 0.1, -0.03], 0.007, P5.shellD, false, 4); for (const s of [-1, 1]) g.tube([s * 0.22, 0, -0.03], [s * 0.22, 0.1, -0.03], 0.007, P5.shellD, false, 4); for (let i = 0; i < 4; i++) shield(g, -0.165 + i * 0.11, 0.075, 0.006, 0.052); troop(K, g, -0.04, 0.2, PI, { body: NIGHT, L: [-0.04, 0.13, 0.05], R: [0.04, 0.17, 0.05] }); }
  // la section qui grille ses bananes au bord de la gouttière, sur le banc ; celui dont la brochette a pris feu
  const stick = (g: Lean, c: number, fire = false) => { g.tube([0.02, 0.115, 0.05], [0, 0.17, 0.19], 0.0035, P0.bamboo, false, 3); g.add(new THREE.CapsuleGeometry(0.011, 0.03, 1, 5).rotateZ(1.2), 0, 0.172, 0.18, c); if (fire) { g.cone(0.02, 0.06, 5, 0, 0.18, 0.18, 0xff9a3c, true); g.cone(0.01, 0.036, 4, 0.004, 0.185, 0.184, 0xffe0a0, true); } };
  { const g = f.sub(-0.06, 0.4, 0.68); g.box(0.44, 0.02, 0.07, 0, 0.055, 0, P5.shell); for (const s of [-1, 1]) g.box(0.03, 0.055, 0.05, s * 0.17, 0, 0, P5.shellD); for (let i = 0; i < 3; i++) { const h = troop(K, g, -0.14 + i * 0.14, 0, PI - 0.12 + i * 0.1, { sit: true, y: 0.075, L: [-0.02, 0.115, 0.05], R: i === 1 ? [0.045, 0.2, 0.0] : [0.03, 0.11, 0.045] }); stick(h, i === 1 ? 0x5a3a22 : 0xe8c048, i === 1); } }
  // la cuisinière du cratère : sa terrasse de nacre, l'escalier dans la pente, le grand poisson à la broche, le panier
  { const a = 0.55, g = up(V.sub(Math.cos(a) * 0.235, Math.sin(a) * 0.235, PI / 2 - a), 0.72); pod5(g, tint); folk(K, g, -0.03, 0.03, PI - 0.35, 0xc86a4a, { skirt: P5.shell, hair: 0xe8e4dc, L: [-0.03, 0.12, 0.06], R: [0.03, 0.13, 0.06] }); g.tube([-0.03, 0.125, -0.01], [0.0, 0.17, -0.2], 0.004, P0.bamboo, false, 3); g.add(new THREE.OctahedronGeometry(0.045).scale(0.55, 0.75, 1.8), 0, 0.17, -0.2, 0x9ab0c8); facet(g, [[0, 0.17, -0.27], [0, 0.2, -0.32], [0, 0.14, -0.32]], 0x7a94b0, true); basket(g, 0.07, 0.012, 0.03, 0.026, 0x8a9a3e); }
  for (let i = 0; i < 12; i++) { const t = i / 11, a = 0.55 - 1.15 * (1 - t), y = 0.03 + 0.68 * t, r = R(y) + 0.03; V.sub(Math.cos(a) * r, Math.sin(a) * r, PI / 2 - a).shell('bd', 0.09, 0.03, 0.06, 0, y - 0.01, 0, i % 2 ? P5.shell : tint); }
  // la porte dans le basalte, l'atelier éclairé derrière ; le jeune apprenti qui n'ose pas ; les jardins, les voiles, les lampes
  { const a = 2.2, g = V.sub(Math.cos(a) * 0.5, Math.sin(a) * 0.5, PI / 2 - a); g.add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12, 1, false, 0, PI).rotateX(-PI / 2).rotateZ(PI / 2), 0, 0.09, 0.0, P5.shellD); g.plate(0.15, 0.1, 0.004, 0, 0, 0.055, P5.neon2, true); g.add(new THREE.CircleGeometry(0.075, 10, 0, PI), 0, 0.099, 0.0625, P5.neon2, true); g.add(new THREE.TorusGeometry(0.09, 0.013, 4, 10, PI), 0, 0.095, 0.062, P5.shell); g.add(new THREE.TorusGeometry(0.107, 0.005, 3, 10, PI), 0, 0.095, 0.062, P5.neon, 'neon'); for (const s of [-1, 1]) g.box(0.026, 0.1, 0.03, s * 0.09, 0, 0.055, P5.shell); folk(K, g, 0.02, 0.17, 0.2, P5.weave, { apron: 0x6a5a52, L: [-0.04, 0.1, 0.05], R: [0.04, 0.1, 0.05] }).box(0.12, 0.03, 0.05, 0, 0.09, 0.07, 0x4a4448); }
  // la luge : un soldat dévale la pente d'herbe assis sur un bouclier neuf, le suivant remonte l'escalier avec le sien
  { const a = 1.72, y = 0.3, r = R(y) + 0.035, g = up(V.sub(Math.cos(a) * r, Math.sin(a) * r, PI / 2 - a), y - 0.02); g.add(new THREE.CylinderGeometry(0.062, 0.05, 0.016, 10).rotateX(1.02), 0, 0.01, 0, P5.shell); const h = troop(K, g, 0, 0.01, 0, { sit: true, y: 0.02, L: [-0.075, 0.16, 0.03], R: [0.075, 0.17, 0.02] }); h.box(0.012, 0.006, 0.004, 0, 0.108, 0.013, 0x5a2a22); for (const s of [-1, 1]) g.tube([s * 0.04, 0.05, -0.05], [s * 0.05, 0.13, -0.11], 0.003, 0xf4f0ee, false, 3); }
  { const t = 0.42, a = 0.55 - 1.15 * (1 - t), y = 0.03 + 0.68 * t, r = R(y) + 0.035, g = V.sub(Math.cos(a) * r, Math.sin(a) * r, 0); const h = troop(K, g, 0, 0, PI + 0.5, { y: y + 0.022, step: 0.03, L: [-0.05, y + 0.1, 0.0], R: [0.05, y + 0.12, 0.03] }); shield(h, -0.075, y + 0.1, 0, 0.055, PI / 2, 0); }
  // l'essai des boucliers : une fillette lance des noix, le soldat ne montre plus que son calot ; les noix perdues
  { const g = f.sub(-0.62, 0.72, 0.5); const h = troop(K, g, -0.13, 0, PI / 2, { step: 0.05, L: [0.02, 0.11, 0.06], R: [0.03, 0.12, 0.06] }); shield(h, 0.02, 0.105, 0.085, 0.075, 0, -0.08); kid(K, g, 0.24, 0.02, -PI / 2, 0xd8785a, { long: true, L: [-0.05, 0.12, 0.05], R: [0.05, 0.24, -0.02], work: { s: 1, amp: 0.6, freq: 0.9, tool: (q, b) => nut(q, b[0], b[1], b[2], 1.2) } }); nut(g, 0.04, 0.17, 0.0); for (const [x, z] of [[-0.02, 0.06], [-0.05, -0.07], [0.05, 0.1], [0.31, 0.06], [0.33, 0.02], [0.32, 0.1]]) nut(g, x, 0, z, 1, x > 0.2 ? 0x7a8a3e : NUT); }
  // le chariot qui flotte et sa pile de boucliers, les dalles de nacre de l'allée, les braises dans les fentes du basalte
  { const g = up(f.sub(0.42, 0.88, 0.2), 0.05); g.box(0.24, 0.014, 0.13, 0, 0, 0, P5.shell); g.add(new THREE.TorusGeometry(0.07, 0.006, 3, 10).rotateX(PI / 2).scale(1.4, 1, 0.8), 0, -0.012, 0, P5.neon, 'neon'); for (const s of [-1, 1]) for (let i = 0; i < 3 + s; i++) { g.cyl(0.052, 0.052, 0.012, 9, s * 0.06, 0.014 + i * 0.014, 0, i % 2 ? P5.shellD : P5.shell); if (i === 2 + s) g.add(new THREE.CircleGeometry(0.04, 9).rotateX(-PI / 2), s * 0.06, 0.028 + i * 0.014, 0, TEAM_A); } }
  for (const [x, z, a] of [[0.12, 0.62, 0.3], [0.06, 0.78, -0.2], [0.16, 0.92, 0.4], [-0.16, 0.72, 0.1], [0.66, 0.02, 0.5], [0.8, 0.2, -0.3], [-0.42, 0.3, 0.4]]) { const g = f.sub(x, z, a); g.add(new THREE.CircleGeometry(0.06, 7).rotateX(-PI / 2).scale(1.15, 1, 0.8), 0, -0.004, 0, P5.shellD); }
  for (const [a, y0, y1, d] of [[1.25, 0.5, 0.36, 0.1], [2.45, 0.34, 0.2, -0.12], [0.95, 0.24, 0.12, 0.08], [2.0, 0.17, 0.06, 0.08]]) { const P = (t: number): V3 => { const y = y0 + (y1 - y0) * t, b = a + d * Math.sin(t * 9) * 0.6, r = R(y) + 0.028; return [Math.cos(b) * r, y, Math.sin(b) * r]; }; for (let i = 0; i < 3; i++) V.tube(P(i / 3), P((i + 1) / 3), 0.006 - i * 0.0014, 0xff7a28, true, 3); }
  for (const [a, y, k] of [[2.75, 0.2, 1], [1.45, 0.1, 2], [3.4, 0.3, 3], [4.6, 0.25, 4], [0.1, 0.42, 5]]) { const r = R(y) + 0.02, g = up(V.sub(Math.cos(a) * r, Math.sin(a) * r), y - 0.01); fern(g, 0, 0, 0.075, k, leaf); }
  solarSail(f, -0.82, 0, -0.62, 0.5, { ry: 0.5 }); solarSail(f, 0.3, 0, -0.86, 0.46, { ry: 0.2 }); colors(f, 0.68, -0.9, 0.92, 5); for (const [x, z] of [[-0.88, 0.86], [0.0, 0.95], [0.94, 0.16]]) lamp5(f, x, z); for (const [x, z, s, k] of [[-0.86, -0.1, 0.1, 3], [-0.7, 0.24, 0.08, 5], [0.93, 0.9, 0.08, 7], [0.5, -0.62, 0.09, 9]]) fern(f, x, z, s, k, leaf); cocotier(f, -0.88, 0.42, 0.8, 81, { lean: 0.05, ry: PI * 0.9, crown: 0.22, leaf });
  if (!K.far) return;
  const Q = new Lean(K.far()), q = Q.sub(vx, vz); soil(Q, [[0.28, 0.3, 0.58], [-0.5, 0.4, 0.42]], 0xd8d0c8, 161); { const A: number[] = [], G: number[] = [], P = [0, 1, 3, 4].map((j) => ring[j].filter((_, i) => i % 2 === 0)); for (let j = 0; j < 3; j++) P[j].forEach((a, i) => { const k = (i + 1) % P[j].length, b = P[j][k], c = P[j + 1][i], d = P[j + 1][k]; (j === 0 && i % 3 ? G : A).push(...a, ...c, ...b, ...b, ...c, ...d); }); soup(q, A, 0, 0, 0, dark(stoneC, 0.9)); soup(q, G, 0, 0, 0, leaf); }
  q.add(new THREE.TorusGeometry(0.165, 0.026, 3, 8).rotateX(PI / 2), 0, 0.765, 0, P5.shell); q.add(new THREE.CircleGeometry(0.15, 7).rotateX(-PI / 2), 0, 0.75, 0, 0xff8a2c, true); lavaRun(Q, run.filter((_, i) => i % 2 === 0 || i === 15), 0.075); for (const s of [run.filter((_, i) => i % 3 === 0)]) for (let i = 0; i + 1 < s.length; i++) Q.tube([s[i][0], s[i][1] - 0.014, s[i][2]], [s[i + 1][0], s[i + 1][1] - 0.014, s[i + 1][2]], 0.03, P5.shellD, false, 3);
  Q.box(0.42, 0.13, 0.06, 0.72, 0, -0.32, TEAM_A); Q.wall(0.1, 0.085, 0.07, 6, 0.82, 0, 0.66, P5.shell); Q.box(0.24, 0.05, 0.12, 0.42, 0.04, 0.88, P5.shell); Q.box(0.06, 0.17, 0.06, -0.73, 0, 0.78, NIGHT); Q.box(0.05, 0.13, 0.05, -0.4, 0, 0.62, 0xd8785a); for (const [x, z] of [[-0.05, 0.42], [0.02, 0.36], [wx + 0.36, wz], [0.66, 0.78]]) Q.box(0.055, 0.17, 0.045, x, 0, z, x > 0.5 ? P5.weave : NIGHT); solarSail(Q, -0.82, 0, -0.62, 0.5, { ry: 0.5, far: true }); solarSail(Q, 0.3, 0, -0.86, 0.46, { ry: 0.2, far: true }); mast(Q, 0.68, -0.9, 0.92, 0.26, 0.16, 0.02, 0xd8d0d4); cocotier(Q, -0.82, 0.42, 0.8, 81, { lean: 0.03, ry: PI * 0.9, crown: 0.15, far: true, leaf });
}
/** Petite terrasse ronde de nacre et son garde-corps */
function pod5(g: Lean, c: number) { g.cyl(0.115, 0.07, 0.03, 9, 0, -0.018, 0.02, c); for (let i = 0; i < 5; i++) { const a = -0.3 + i * 0.93; g.tube([Math.cos(a) * 0.106, 0.012, 0.02 + Math.sin(a) * 0.106], [Math.cos(a) * 0.106, 0.07, 0.02 + Math.sin(a) * 0.106], 0.004, P5.shell, false, 3); } g.add(new THREE.TorusGeometry(0.106, 0.004, 3, 9, 3.8).rotateX(PI / 2), 0, 0.07, 0.02, P5.neon, 'neon'); }

export const MODELS: MahinaMaquettes = { frontForge: { size: 2, ages: { 3: nutcracker, 4: floatingTank, 5: volcano } } };
