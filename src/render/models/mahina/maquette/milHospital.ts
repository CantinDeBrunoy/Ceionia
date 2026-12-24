import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { mast } from '../../../garrison';
import { TEAM_A } from '../../../teamPaint';
import { splashWater } from '../../../buildingWater';
import { P0, P5, cloth, dark } from '../kit';
import { canoeHull, clawSail, cocotier, facet, fern, pod, soil, soup, up, vaa } from '../pieces';
import { NIGHT, REDX, WOOD, colors, disc, half, lamp5, nut, rope, still, troop } from './frontForge';
import { cross, headBand, mummy, nurse } from './frontInfirmary';
import { diver } from './garrison';
import { nutcopter } from './milHeliport';
import { pool, sheet } from './well';

/**
 * L'hôpital militaire des Mahina (2 × 2) façon maquette (lot 12c, 24 déc. 2026), âge 5 : l'atoll.
 * Le bâtiment est un anneau de nacre, haut au fond, bas devant, ouvert par une passe ; dedans, un lagon où les blessés
 * flottent sur leurs bouées, la perfusion est une noix de coco. Le médecin-chef fait sa visite en pirogue, les internes
 * suivent à la nage (le dernier de la file n'est pas un interne). Le toit de l'anneau descend en pente douce : les
 * convalescents en ont fait une piste de fauteuils. À la porte, un guéri refuse de rentrer chez lui.
 */
const PI = Math.PI, CZ = -0.06, R1 = 0.6, R2 = 0.87, GAP = 0.36, WL = 0.035, DOC = 0xf4f0e6;
/** Hauteur du faîte de l'anneau à l'angle `a` (la passe est à PI/2, devant) */
const crest = (a: number) => 0.17 + 0.3 * Math.pow((1 - Math.sin(a)) / 2, 1.15);
const pol = (a: number, r: number): [number, number] => [Math.cos(a) * r, CZ + Math.sin(a) * r];

/** L'anneau : son profil [rayon, hauteur] tourné d'un bord de la passe à l'autre ; `n` pans. 18 triangles par pan */
function ring(f: Lean, n: number, c: number, track: number, far = false) {
  const a0 = PI / 2 + GAP, a1 = PI / 2 + PI * 2 - GAP, P: [r: (h: number) => number, y: (h: number) => number, c: number, glow: Glow][] = [
    [() => R2 - 0.02, () => 0, P5.shellD, false], [() => R2, (h) => h * 0.36, P5.neon2, true], [() => R2, (h) => h * 0.36 + 0.055, c, false], [() => R2 + 0.012, (h) => h * 0.36 + 0.066, c, false], [() => 0.8, (h) => h * 0.97, track, false],
    [() => 0.655, (h) => h * 0.97, c, false], [() => R1 - 0.018, (h) => h * 0.76, P5.neon, 'neon'], [() => R1 - 0.018, (h) => h * 0.76 - 0.012, P5.neon2, true], [() => R1, (h) => Math.max(0.05, h * 0.76 - 0.075), P5.shell, false], [() => R1, () => 0.01, c, false]];
  const at = (a: number, k: number): V3 => { const h = crest(a), r = P[k][0](h); return [Math.cos(a) * r, P[k][1](h), CZ + Math.sin(a) * r]; };
  for (let k = 0; k + 1 < P.length; k++) { const T: number[][] = [[], []]; for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, p = at(a, k), q = at(a, k + 1), s = at(b, k + 1), t = at(b, k); T[P[k][3] || far ? 0 : i % 2].push(...p, ...q, ...s, ...p, ...s, ...t); } soup(f, T[0], 0, 0, 0, P[k][2], P[k][3]); soup(f, T[1], 0, 0, 0, dark(P[k][2], 0.94)); }
  for (const a of [a0, a1]) facet(f, P.map((_, k) => at(a, k)), P5.shellD, true);
}
/** Fauteuil volant de convalescent : la coquille, le dossier, l'anneau de néon ; tourné vers +z local. 50 triangles */
function chair(g: Lean, c: number) { g.wall(0.052, 0.044, 0.012, 9, 0, 0.012, 0, P5.neon, 'neon'); g.box(0.075, 0.022, 0.07, 0, 0.026, 0, c); g.box(0.075, 0.09, 0.012, 0, 0.048, -0.036, c); for (const s of [-1, 1]) g.plate(0.01, 0.028, 0.06, s * 0.04, 0.048, 0, P5.shell); }
/** Bouée et son blessé assis dedans, au ras de l'eau ; `drip` : la noix-perfusion sur son mât. 200 triangles */
function buoy(f: Lean, a: number, r: number, ry: number, c: number, drip: boolean): Lean {
  const [x, z] = pol(a, r), g = up(f.sub(x, z, ry), WL); g.add(new THREE.TorusGeometry(0.058, 0.02, 4, 9).rotateX(PI / 2), 0, 0.008, 0, c); for (let k = 0; k < 2; k++) { const b = k * PI + 0.6; g.box(0.03, 0.03, 0.042, Math.cos(b) * 0.058, -0.004, Math.sin(b) * 0.058, 0xfaf8f2, false, 0); }
  if (drip) { g.tube([-0.06, 0.01, -0.03], [-0.062, 0.25, -0.035], 0.005, P5.shellD, false, 4); g.tube([-0.062, 0.25, -0.035], [-0.02, 0.255, -0.03], 0.004, P5.shellD, false, 3); nut(g, -0.022, 0.195, -0.03, 1.1, 0x7a8a3e); g.tube([-0.022, 0.198, -0.03], [-0.045, 0.1, 0.03], 0.0025, 0xfaf0e0, false, 3); }
  return g;
}
/** Interne à la nage, vers +z local : la tête, la coiffe, les bras ; `clip` : ses notes tenues hors de l'eau. 60 triangles */
function swimmer(g: Lean, clip: boolean) { g.box(0.036, 0.034, 0.036, 0, 0.012, 0, 0xb98a62); g.box(0.039, 0.013, 0.039, 0, 0.044, -0.002, 0x2a221e); g.shell('b', 0.034, 0.016, 0.028, 0, 0.057, 0, 0xfaf8f2); g.plate(0.013, 0.0045, 0.002, 0, 0.0625, 0.0145, REDX); g.box(0.058, 0.014, 0.05, 0, -0.004, -0.03, DOC); g.tube([0.03, 0.004, -0.01], [0.034, 0.012, 0.07], 0.009, 0xb98a62, false, 4); if (clip) { g.tube([-0.03, 0.004, -0.01], [-0.04, 0.075, 0.015], 0.009, 0xb98a62, false, 4); g.box(0.045, 0.06, 0.006, -0.04, 0.07, 0.022, 0xf8f4ea); } else g.tube([-0.03, 0.004, -0.01], [-0.034, 0.03, 0.055], 0.009, 0xb98a62, false, 4); }
/** Soignant en blouse, sans tablier : l'infirmière du front, plus légère */
const medic = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: Parameters<typeof nurse>[5] = {}): Lean => nurse(K, f, x, z, ry, { apron: undefined, ...o });

function atoll(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), GR = 0xd8d0c8, c = [P5.shell, 0xe8e0ea, 0xf0e6d6][v], track = [0xd88a6a, 0x9a86c0, 0xd8a050][v], lag = 0x5f8fa8, SA = 0xe8d8b4;
  soil(f, [[0.0, 0.62, 0.42], [-0.72, 0.72, 0.28], [0.7, 0.72, 0.28]], GR, 601);
  ring(f, 26, c, track);
  // le lagon, la passe et ses deux jetées, le motu : le sable, le cocotier, la guérite de l'infirmière et ses noix étiquetées
  pool(f, 0, WL, CZ, R1 + 0.005, 18, lag); sheet(f, 0, WL - 0.002, 0.71, 0.4, 0.48, lag); for (const s of [-1, 1]) f.box(0.035, 0.055, 0.46, s * 0.2, 0, 0.72, P5.shellD); f.box(0.435, 0.055, 0.035, 0, 0, 0.95, P5.shellD); for (const s of [-1, 1]) { f.wall(0.016, 0.02, 0.13, 6, s * 0.2, 0.05, 0.95, P5.shell); f.ball(0.022, s * 0.2, 0.185, 0.95, s > 0 ? 0x9ac05a : REDX, 'neon'); }
  f.cyl(0.13, 0.215, 0.05, 11, 0, 0.012, CZ, SA); cocotier(f, -0.07, CZ - 0.05, 0.56, 603, { lean: 0.06, ry: 2.6, y: 0.05, crown: 0.17 });
  { const g = up(f.sub(0.045, CZ - 0.01, 0.45), 0.062); for (const s of [-1, 1]) for (const z of [-0.05, 0.05]) g.tube([s * 0.065, 0, z], [s * 0.06, 0.2, z], 0.006, P5.shellD, false, 4); pod(g, 0, 0.19, 0, 0, [[0.1, 0], [0.085, 0.04], [0.045, 0.075], [0, 0.085]], c, { segs: 4 }); pod(g, 0, 0.18, 0, 0, [[0.098, 0], [0.1, 0.012]], P5.neon, { segs: 4, glow: 'neon' }); g.box(0.14, 0.05, 0.03, 0, 0, 0.055, P5.weave); medic(K, g, 0.0, 0.0, 0, { L: [-0.045, 0.11, 0.05], R: [0.03, 0.165, 0.03] }); for (let i = 0; i < 3; i++) nut(g, -0.045 + i * 0.035, 0.05, 0.055, 0.9, 0x7a8a3e); }
  // les blessés sur leurs bouées : la noix à la paille, le journal, la jambe plâtrée sur sa bouée à elle, l'emmailloté qui pêche, le dormeur
  { const g = buoy(f, 2.45, 0.505, 0.5, 0xe8703a, true); folk(K, g, 0, -0.005, 0, cloth(5, 1), { sit: true, y: 0.02, L: [-0.045, 0.1, 0.03], R: [0.035, 0.1, 0.05] }); headBand(g, 0.02, true); g.box(0.036, 0.009, 0.004, 0, 0.12, 0.018, 0x2a2028); half(g, 0.035, 0.105, 0.055, 1); g.tube([0.035, 0.11, 0.055], [0.012, 0.115, 0.03], 0.003, 0xf0d070, false, 3); }
  { const g = buoy(f, 3.3, 0.51, 1.2, 0xe0b04a, false); folk(K, g, 0, -0.005, 0, cloth(5, 2), { sit: true, y: 0.02, beard: [0xe8e4dc, 0.03], L: [-0.045, 0.1, 0.055], R: [0.045, 0.1, 0.055] }); headBand(g, 0.02, true); g.box(0.1, 0.06, 0.004, 0, 0.075, 0.062, 0xf4f0e6); g.box(0.085, 0.01, 0.005, 0, 0.12, 0.0622, 0x4a4438); }
  { const g = buoy(f, 4.2, 0.5, 0.35, 0xd8485a, true); folk(K, g, 0, -0.005, 0, cloth(5, 3), { sit: true, y: 0.02, L: [-0.055, 0.06, 0.03], R: [0.06, 0.17, 0.03] }); g.tube([0.018, 0.04, 0.03], [0.02, 0.065, 0.125], 0.017, 0xfaf8f2, false, 6); g.box(0.012, 0.012, 0.02, 0.02, 0.066, 0.13, 0xb98a62); g.add(new THREE.TorusGeometry(0.03, 0.011, 3, 8).rotateX(PI / 2), 0.02, 0.01, 0.12, 0xfaf8f2); g.box(0.02, 0.03, 0.02, 0.02, 0.015, 0.12, 0xd8485a); }
  { const g = buoy(f, 5.2, 0.5, -0.5, 0x7a9a5a, false); mummy(g, 0, -0.005, 0, { sit: true, y: 0.02 }); g.tube([0.035, 0.07, 0.05], [0.07, 0.24, 0.14], 0.005, P0.bamboo, false, 4); g.tube([0.07, 0.24, 0.14], [0.072, 0.0, 0.17], 0.002, 0xf0e8d8, false, 3); g.ball(0.01, 0.072, 0.002, 0.17, REDX); }
  { const g = buoy(f, 6.05, 0.505, -1.4, 0x9a86c0, true); folk(K, g, 0, -0.005, 0, NIGHT, { sit: true, y: 0.02, L: [-0.05, 0.05, 0.04], R: [0.05, 0.05, 0.04] }); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 8).rotateX(0.9), 0, 0.14, 0.022, 0xd8b878); for (let k = 0; k < 3; k++) g.ball(0.007 + k * 0.004, 0.035 + k * 0.02, 0.17 + k * 0.03, 0, 0xdcd4f4); }
  // la visite : le médecin-chef debout à l'avant, le vieux pagayeur, trois internes à la nage, et l'aileron coiffé qui suit
  { const pv: V3 = f.w(0, 0, CZ), T = f.on(K.turn(pv, [0, 1, 0], 0.018), pv), S = still(K), seat = (a: number): Lean => { const [x, z] = pol(a, 0.36); return up(T.sub(x, z, PI - a), WL); };
    { const g = seat(1.75); canoeHull(g, 0, -0.012, 0, 0.32, 0.036, 0.045, WOOD, { ry: PI / 2 }); const d = medic(S, g, 0, 0.055, 0, { y: 0.012, beard: [0xe8e4dc, 0.03], L: [-0.03, 0.13, 0.055], R: [0.05, 0.2, 0.075] }); d.box(0.05, 0.065, 0.006, -0.02, 0.11, 0.066, 0xf8f4ea); d.tube([0.012, 0.135, 0.026], [0.0, 0.1, 0.03], 0.004, 0x3a3464, false, 3); folk(S, g, 0, -0.085, 0, cloth(5, 0), { sit: true, y: 0.03, hat: 'brim', L: [0.02, 0.13, 0.04], R: [0.05, 0.08, 0.03] }); g.tube([0.015, 0.15, -0.05], [0.085, -0.01, -0.03], 0.005, WOOD, false, 4); }
    swimmer(seat(2.35), true); swimmer(seat(2.65), false); swimmer(seat(2.95), true); { const g = seat(3.4); facet(g, [[0, -0.01, 0.04], [0, 0.075, -0.03], [0, 0.05, -0.036], [0, -0.01, -0.03]], 0x5a6472, true); g.shell('b', 0.026, 0.014, 0.026, 0, 0.068, -0.026, 0xfaf8f2); g.plate(0.011, 0.004, 0.002, 0, 0.073, -0.012, REDX); g.plate(0.004, 0.011, 0.003, 0, 0.0695, -0.012, REDX); } }
  // la piste sur le toit : deux fauteuils à fond de train, l'infirmière qui court, l'arche d'arrivée ; le vainqueur n'a pas freiné
  const on = (a: number, r = 0.727): Lean => { const [x, z] = pol(a, r); return up(f.sub(x, z, -a), crest(a) * 0.97); };
  for (let k = 0; k < 14; k++) { const a = -PI / 2 + 0.25 + k * 0.19, g = on(a); g.plate(0.008, 0.003, 0.07, 0, 0, 0, 0xfaf8f2); }
  { const g = on(0.52, 0.755); chair(g, 0xe8703a); troop(K, g, 0, 0, 0, { sit: true, y: 0.055, cap: false, body: cloth(5, 1), L: [-0.07, 0.24, 0.02], R: [0.07, 0.25, 0.0] }); headBand(g, 0.055, true); } { const g = on(0.2, 0.69); chair(g, 0x9a86c0); folk(K, g, 0, 0, 0, cloth(5, 2), { sit: true, y: 0.055, beard: [0xe8e4dc, 0.04], L: [-0.045, 0.1, 0.05], R: [0.045, 0.1, 0.05] }); g.tube([0.018, 0.075, 0.03], [0.02, 0.085, 0.12], 0.017, 0xfaf8f2, false, 6); g.box(0.1, 0.04, 0.004, 0.0, 0.17, -0.06, 0xd8485a, false, 0.12); }
  medic(K, on(-0.18), 0, 0, 0, { step: 0.055, L: [-0.05, 0.19, 0.05], R: [0.05, 0.2, 0.05] });
  { const g = on(0.98); for (const s of [-1, 1]) g.tube([s * 0.075, 0, 0], [s * 0.075, 0.24, 0], 0.007, P5.shellD, false, 4); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) g.box(0.026, 0.026, 0.006, -0.065 + i * 0.026, 0.19 + j * 0.026, 0, (i + j) % 2 ? 0x2a221e : 0xfaf8f2); }
  { const [x, z] = pol(1.02, 0.5), g = up(f.sub(x, z, 2.6), WL); g.p.water(splashWater(0.09, 8), g.X(0, 0), g.base + 0.004 * g.k, g.Z(0, 0), 0x8ab4cc, g.ry); g.box(0.036, 0.034, 0.036, 0, 0.012, 0, 0xb98a62); g.box(0.039, 0.013, 0.039, 0, 0.044, -0.002, 0x2a221e); for (const s of [-1, 1]) g.tube([s * 0.026, 0.0, 0], [s * 0.05, 0.085, 0.01], 0.0095, 0xb98a62, false, 4); const h = up(g.sub(0.0, -0.1, 0.7), -0.02); h.box(0.075, 0.022, 0.07, 0, 0.02, 0, 0xe0b04a, false, 0.5); h.box(0.075, 0.09, 0.012, 0.015, 0.03, -0.036, 0xe0b04a, false, 0.5); }
  // les hublots des chambres, au dos de l'anneau ; la grande croix au fond, des deux côtés ; la pirogue-ambulance qui entre par la passe, sa voile à croix rouge
  { const h = crest(-PI / 2), z = CZ - 0.725; for (const s of [-1, 1]) f.tube([s * 0.09, h * 0.95, z], [s * 0.07, h + 0.1, z], 0.012, P5.shellD, false, 5); cross(f, 0, h + 0.235, z, 0.27, 0, { round: true, glow: true }); f.add(new THREE.TorusGeometry(0.205, 0.008, 3, 16), 0, h + 0.235, z, P5.neon, 'neon'); const q = up(f.sub(0, z - 0.003, PI), h + 0.235); q.plate(0.27, 0.086, 0.005, 0, -0.043, 0.002, REDX, 'neon'); q.plate(0.086, 0.27, 0.006, 0, -0.135, 0.002, REDX, 'neon'); }
  for (let k = 0; k < 8; k++) { const a = -PI / 2 + (k - 3.5) * 0.36, h = crest(a), y0 = h * 0.36 + 0.066, y1 = h * 0.97, y = (y0 + y1) / 2, g = up(f.sub(...pol(a, (R2 + 0.012 + 0.8) / 2 + 0.014), PI / 2 - a), y), w = Math.min(0.045, (y1 - y0) * 0.3); disc(g, 0, 0, 0, w * 1.25, 8, P5.shellD); disc(g, 0, 0, 0.004, w, 8, P5.neon2, true); }
  { const g = up(f.sub(-0.07, 0.68, PI / 2), WL - 0.012); vaa(g, 0, 0, 0, 0.42, { c: P5.shell }); clawSail(g, 0.03, 0.05, 0, 0.46, { c: 0xfaf8f2, c2: 0xe8e4dc, spar: P5.shellD }); cross(g, 0.1, 0.34, 0.034, 0.1, 0); medic(K, g, 0.13, 0, PI / 2, { sit: true, y: 0.03, L: [0.03, 0.13, 0.04], R: [0.06, 0.08, 0.03] }); g.tube([0.17, 0.16, 0], [0.16, -0.01, 0.075], 0.005, WOOD, false, 4); medic(K, g, -0.15, 0, PI / 2, { sit: true, y: 0.03, L: [0.03, 0.13, 0.04], R: [0.06, 0.08, 0.03] }); g.tube([-0.11, 0.16, 0], [-0.12, -0.01, 0.075], 0.005, WOOD, false, 4); const s = g.sub(-0.04, 0, PI / 2); folk(K, s, 0, 0, 0, NIGHT, { sit: true, y: 0.03, L: [-0.05, 0.08, 0.03], R: [0.045, 0.2, 0.03] }); headBand(s, 0.03, true); }
  // la porte de sortie : le guéri cramponné au montant, l'infirmière qui tire, sa grand-mère venue le chercher
  { const a = 0.86, [x, z] = pol(a, R2 + 0.004), g = f.sub(x, z, PI / 2 - a); g.plate(0.1, 0.12, 0.01, 0, 0, 0, P5.neon2, true); for (const s of [-1, 1]) g.wall(0.012, 0.014, 0.16, 6, s * 0.062, 0, 0.01, P5.shell); g.box(0.15, 0.02, 0.03, 0, 0.155, 0.01, P5.shell); diver(g, 0.066, 0.085, 0.145, PI, 0.0, cloth(5, 1), false); medic(K, g, 0.066, 0.335, PI, { step: 0.05, L: [-0.018, 0.11, 0.075], R: [0.018, 0.11, 0.075] }); const m = folk(K, g, -0.12, 0.26, 2.3, 0xd8786c, { skirt: P5.weave, long: true, hair: 0xe8e4dc, L: [-0.05, 0.12, 0.02], R: [0.05, 0.08, 0.03] }); m.box(0.035, 0.045, 0.06, 0.055, 0.03, 0.035, TEAM_A); }
  // l'aire de livraison : la noix volante blanche apporte un filet de noix fraîches ; l'aide-soignant tend les bras
  { const x = -0.72, z = 0.74; f.cyl(0.17, 0.185, 0.018, 12, x, 0, z, P5.shell); f.box(0.16, 0.003, 0.05, x, 0.018, z, REDX); f.box(0.05, 0.004, 0.16, x, 0.018, z, REDX); const g = up(f.sub(x, z, 0.5), 0.46); nutcopter(K, g, 0.1, 0xf0eae4, { leaf: 0x6e9a5a, spin: true }); cross(g, 0.1, 0.1, 0, 0.055, PI / 2); rope(g, [0, 0.01, 0], [0, -0.12, 0], 0, 0.004); g.add(new THREE.IcosahedronGeometry(0.052).scale(1, 0.85, 1), 0, -0.165, 0, 0x7a8a3e); medic(K, f, x + 0.12, z + 0.11, -2.3, { L: [-0.045, 0.2, 0.05], R: [0.045, 0.2, 0.05] }); }
  colors(f, -0.94, -0.84, 0.92, 5); cocotier(f, 0.88, -0.82, 0.66, 609, { lean: 0.05, ry: 2.4, crown: 0.18 }); lamp5(f, 0.36, 0.92); lamp5(f, -0.36, 0.92); lamp5(f, 0.95, 0.42); fern(f, -0.94, 0.4, 0.08, 611); fern(f, 0.94, 0.9, 0.08, 613); fern(f, -0.72, -0.86, 0.08, 615);
  if (!K.far) return;
  const Q = new Lean(K.far()); ring(Q, 11, c, track, true); pool(Q, 0, WL, CZ, R1 + 0.03, 9, lag); Q.box(0.42, 0.03, 0.44, 0, 0, 0.72, lag); Q.cyl(0.14, 0.215, 0.05, 6, 0, 0.012, CZ, SA); cocotier(Q, -0.07, CZ - 0.05, 0.56, 603, { lean: 0.06, ry: 2.6, y: 0.05, crown: 0.17, far: true }); Q.wall(0.02, 0.1, 0.09, 5, 0.045, 0.25, CZ, c); Q.wall(0.05, 0.05, 0.19, 4, 0.045, 0.06, CZ, DOC);
  cross(Q, 0, crest(-PI / 2) + 0.235, CZ - 0.725, 0.27, 0, { glow: true }); ([[2.45, 0xe8703a, cloth(5, 1)], [3.3, 0xe0b04a, cloth(5, 2)], [4.2, 0xd8485a, cloth(5, 3)], [5.2, 0x7a9a5a, 0xf4f0e6], [6.05, 0x9a86c0, NIGHT]] as V3[]).forEach(([a, b, d]) => { const [x, z] = pol(a, 0.505); Q.wall(0.06, 0.08, 0.03, 5, x, WL, z, b); Q.box(0.055, 0.1, 0.045, x, WL + 0.02, z, d); });
  for (const [a, r, q] of [[0.52, 0.755, cloth(5, 1)], [0.2, 0.69, cloth(5, 2)], [-0.18, 0.727, DOC]] as V3[]) { const [x, z] = pol(a, r); Q.box(0.06, 0.18, 0.06, x, crest(a) * 0.97, z, q); }
  { const g = up(Q.sub(-0.07, 0.68, PI / 2), WL); vaa(g, 0, 0, 0, 0.42, { c: P5.shell, far: true }); clawSail(g, 0.03, 0.05, 0, 0.46, { c: 0xfaf8f2, c2: 0xe8e4dc, far: true }); g.box(0.36, 0.13, 0.05, 0, 0.03, 0, DOC); } for (const [x, z, q] of [[0.82, 0.86, DOC], [-0.6, 0.85, DOC]] as V3[]) Q.box(0.055, 0.18, 0.045, x, 0, z, q); Q.cyl(0.17, 0.185, 0.018, 7, -0.72, 0, 0.74, P5.shell); nutcopter(K, up(Q.sub(-0.72, 0.74, 0.5), 0.46), 0.1, 0xf0eae4, { leaf: 0x6e9a5a, far: true, bare: true });
  mast(Q, -0.94, -0.84, 0.92, 0.26, 0.16, 0.02, 0xd8d0d4); cocotier(Q, 0.83, -0.8, 0.66, 609, { lean: 0.02, ry: 2.4, crown: 0.14, far: true });
}

export const MODELS: MahinaMaquettes = { milHospital: { size: 2, ages: { 5: atoll } } };
