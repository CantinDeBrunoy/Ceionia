import * as THREE from 'three';
import { Parts } from './parts';
import type { People } from '../world/archipelago';
import { quad, type V3, PI } from './frame';
import { Lean, C, IRON, H, dk } from './maquette';
import { TEAM_A } from './teamPaint';
import { dome } from './models/oriental';
import { pal, isSepti, allyWing, allyFlag, ourFlag, lamp, tree, tiles, pick, type ConcessionKit } from './models/concession';
import { islander, small, still, rivalOf, sideColor, type Side } from './merchantport';
import { posed } from './exchange';

/**
 * Le site des Jeux (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 9b, 24 déc. 2026), âges 4 et 5, de -1,5 à
 * 1,5, l'entrée vers +z, au style de l'allié (Sablais, Jadéens, Septi). C'est le stade des trois peuples, la chute de toute
 * l'histoire des îles : nous, l'allié et l'ancien ennemi (`rivalOf`) sont de chaque scène, à égalité. Aux deux âges, la piste,
 * les tribunes, la vasque de la flamme et les trois mâts, de la même hauteur.
 * - Époque moderne, le tir à la corde à trois : trois équipes, une corde à trois brins, et personne ne peut gagner.
 * - Âge futuriste, la piste sans fin : un ruban de Möbius. On y court la tête en bas, et il n'y a pas de premier.
 * Les trois grands mâts de la cérémonie sont plantés par `gamesCeremony.ts`, hors du modèle.
 */
const WHITE = 0xf6f2e8, INK = 0x2a2a30, GOLD = 0xd8a84a, LAWN = 0x6fa84e, DIRT = 0x8a6440;
const track = (v: number) => pick([0xc4553c, 0x3f78b4, 0xd07a34], v);
const sides = (people: People): Side[] => ['us', people, rivalOf(people)];

// ---------- Ce que les deux âges ont en commun ----------

/** Un spectateur en quelques faces, à la coiffure de son peuple ; `up` : les bras en l'air */
function fan(g: Lean, side: Side, i: number, x: number, y: number, z: number, up: boolean) {
  const c = side === 'us' ? TEAM_A : side === 'orient' ? pick([0xf2ece0, 0x2fa8a0, 0xf2ece0], i) : isSepti() ? pick([0xa8532e, 0xe0a42c], i) : pick([0xb02a22, 0x2f6e5a], i), skin = pick([0xe8b894, 0xc89870, 0xa87850], i * 2 + 1);
  g.shell('bd', 0.054, 0.068, 0.036, x, y, z, c); g.shell('bd', 0.035, 0.034, 0.034, x, y + 0.068, z, skin);
  if (up) for (const s of [-1, 1]) g.shell('bdt', 0.015, 0.07, 0.015, x + s * 0.034, y + 0.052, z, c);
  if (side === 'us') g.shell('bd', 0.038, 0.012, 0.042, x, y + 0.1, z + 0.003, pick([0x3a3a44, 0x6a4a30, 0xf2ece0], i)); else if (side === 'orient') g.cup(0.02, 0.025, 0.022, 5, x, y + 0.094, z, pick([0x2fa8a0, 0xf6f0e2, 0xc7563e], i)); else if (isSepti()) g.shell('bd', 0.04, 0.012, 0.04, x, y + 0.096, z, 0x5f8f3e); else g.add(new THREE.ConeGeometry(0.037, 0.026, 6, 1, true), x, y + 0.108, z, 0xe0c27a);
}
/** Une tribune, face à +z : ses gradins, une travée par peuple, et la vague qui passe de l'une à l'autre (`K.fan`) ; `flip` : ceux qui regardent la tête en bas */
function stand(f: Lean, K: ConcessionKit, w: number, rows: number, people: People, wall: number, trim: number, order: Side[], flip = false) {
  const D = 0.1, S = 0.075, n = Math.floor(w / 0.145), third = Math.ceil(n / 3);
  for (let r = 0; r < rows; r++) { f.shell('bd', w, S * (r + 1), D + (r < rows - 1 ? 0.001 : 0), 0, 0, -r * D, r % 2 ? dk(wall, 0.92) : wall); f.shell('bd', w, 0.008, 0.018, 0, S * (r + 1), -r * D + D / 2 - 0.009, trim); }
  for (const u of [-1, 1]) for (let r = 0; r < rows; r++) f.shell('bd', 0.1, S * (r + 1) - S / 2, D / 2 + 0.002, (u * w) / 6, 0, -r * D + D * 0.75, trim);
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.07 + (i * (w - 0.14)) / (n - 1), side = order[Math.min(2, Math.floor(i / third))]; if (Math.abs(Math.abs(x) - w / 6) < 0.065) continue;
    for (let r = 0; r < rows; r++) { if (H(i * 7 + r, rows) < 0.2) continue; const y = S * (r + 1), z = -r * D - 0.01, up = (i + r * 2) % 5 === 0, turned = flip && (i * 3 + r) % 7 === 2;
      const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); if (!turned) { fan(g, side, i + r, x, y, z, up); return; } posed(q, new THREE.Matrix4().makeTranslation(...g.w(x, y + 0.13, z)).multiply(new THREE.Matrix4().makeRotationY(f.ry)).multiply(new THREE.Matrix4().makeRotationZ(PI)), (h) => { fan(h, side, i + r, 0, 0, 0, false); for (const s of [-1, 1]) h.shell('d', 0.018, 0.05, 0.018, s * 0.014, -0.05, 0, 0x3a3a48); }); };
      if (K.fan) K.fan(draw, f.w(x, y, z), [f.ry ? 1 : 0, 0, f.ry ? 0 : 1], 0.05, 0.55, -i * 0.42 - (f.ry ? 1.5 : 0), 0.022); else draw(f.p); } }
  void people;
}
/** Les trois mâts, de la même hauteur : l'allié, le nôtre au milieu, l'ancien ennemi. Deux `sway` : le troisième prend `swing` */
function threeFlags(p: Parts, K: ConcessionKit, people: People, col: number) {
  const x = -1.04, z = 1.36, h = 0.72, g = 0.3; allyFlag(p, K, people, x - g, z, h, col); ourFlag(p, K, x, z, h, col); allyFlag(p, { ...K, sway: K.swing ?? K.sway }, rivalOf(people), x + g, z, h, col);
}
/** La vasque : trois bras, un par peuple, tiennent la coupe ; la flamme danse */
function flame(f: Lean, K: ConcessionKit, people: People, x: number, z: number, h: number, stone: number, neon?: number) {
  f.cup(0.17, 0.19, 0.05, 12, x, 0, z, stone); f.cup(0.12, 0.13, 0.04, 12, x, 0.05, z, dk(stone, 0.92)); sides(people).forEach((s, i) => { const a = (i * PI * 2) / 3 + 0.4; f.tube([x + Math.cos(a) * 0.09, 0.08, z + Math.sin(a) * 0.09], [x - Math.cos(a) * 0.012, h * 0.55, z - Math.sin(a) * 0.012], 0.018, sideColor(s), false, 6); f.tube([x - Math.cos(a) * 0.012, h * 0.55, z - Math.sin(a) * 0.012], [x + Math.cos(a) * 0.11, h, z + Math.sin(a) * 0.11], 0.015, sideColor(s), false, 6); });
  f.cyl(0.15, 0.06, 0.08, 12, x, h - 0.02, z, GOLD); f.wall(0.156, 0.152, 0.018, 12, x, h + 0.05, z, dk(GOLD, 0.8)); if (neon !== undefined) f.add(new THREE.TorusGeometry(0.2, 0.009, 3, 14).rotateX(PI / 2), x, h * 0.55, z, neon, 'neon');
  const piv = f.w(x, h + 0.06, z), q = K.swing ? K.swing(piv, [1, 0, 0.5], 0.1, 2.4) : f.p, o: V3 = K.swing ? [0, 0, 0] : piv; for (const [r, hh, dx, dz, c] of [[0.1, 0.27, 0, 0, 0xff7a2a], [0.055, 0.2, 0.05, 0.03, 0xff9a3a], [0.055, 0.17, -0.05, 0.02, 0xff9a3a], [0.06, 0.19, 0, 0.05, 0xffe08a]] as const) q.add(new THREE.ConeGeometry(r, hh, 7).translate(0, hh / 2, 0), o[0] + dx, o[1], o[2] + dz, c, 0, true); q.add(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 8), o[0], o[1] + 0.005, o[2], 0x8a3a1a); K.smoke(x, h + 0.36, z, 0);
}
/** La grande tribune du fond : le bâtiment de l'allié, ses gradins devant, l'écran des résultats sur son toit */
function grandstand(p: Parts, f: Lean, K: ConcessionKit, people: People, age: number, order: Side[], screen: (g: Lean) => void) {
  const c = pal(people, age), top = allyWing(p, people, age, -0.1, -1.33, 2.3, 0.2, { floors: 2, fh: 0.25, win: 7, side: 1, back: true }); stand(f.sub(-0.1, -0.88), K, 2.3, 4, people, c.wall, c.trim, order, age === 5);
  if (people === 'orient') for (const x of [-1.05, 0.0]) { f.wall(0.085, 0.09, 0.04, 8, x, top - 0.01, -1.33, c.wall); dome(p, 0.082, 0.085, x, top + 0.035, -1.33, age === 5 ? 0xa8d0da : 0x2f9e9a, 'persian', 8, age === 5); }
  const y = people === 'orient' ? 0.56 : 0.62, g = new Lean(p, 0.62, -1.24, 0, 1, 0.012), up = new Lean(p, 0.62, -1.24, 0, 1, 0.012 + y); for (const s of [-1, 1]) g.shell('tb', 0.03, y - 0.3 + 0.03, 0.03, s * 0.24, 0.3, 0, c.metal); g.shell('', 0.7, 0.36, 0.05, 0, y, 0, c.trim); g.plate(0.65, 0.31, 0.004, 0, y + 0.025, 0.026, 0x141a24); g.shell('rltbf', 0.65, 0.31, 0.004, 0, y + 0.025, -0.027, dk(c.accent, 0.9)); screen(up);
}
/** Une tortue de course et son dossard */
function turtle(g: Lean, shell: number) {
  g.add(new THREE.SphereGeometry(0.05, 7, 3, 0, PI * 2, 0, PI / 2).scale(0.85, 0.75, 1.1), 0, 0.016, 0, shell); g.cup(0.046, 0.044, 0.012, 7, 0, 0.008, 0, 0xc8b070); g.box(0.022, 0.02, 0.034, 0, 0.026, 0.066, 0x8aa84a); for (const s of [-1, 1]) for (const t of [-1, 1]) g.shell('tb', 0.016, 0.018, 0.02, s * 0.036, 0, t * 0.032 + 0.006, 0x8aa84a); g.shell('b', 0.034, 0.004, 0.034, 0, 0.052, 0, WHITE); g.box(0.006, 0.003, 0.022, 0, 0.056, 0, INK);
}
/** L'entrée : deux piliers et le bandeau aux trois couleurs, un guichet de glaces */
function gate(f: Lean, people: People, wall: number, trim: number, lit: boolean) {
  const z = 1.36, x0 = 0.1; for (const s of [-1, 1]) { f.shell('b', 0.075, 0.36, 0.075, x0 + s * 0.4, 0, z, wall); f.shell('b', 0.095, 0.02, 0.095, x0 + s * 0.4, 0.36, z, trim); f.ball(0.026, x0 + s * 0.4, 0.405, z, lit ? 0xffe2a0 : GOLD, lit); } sides(people).forEach((s, i) => { f.shell('', 0.243, 0.075, 0.02, x0 + (i - 1) * 0.243, 0.27, z, sideColor(s)); f.add(new THREE.TorusGeometry(0.055, 0.011, 3, 12), x0 + (i - 1) * 0.085, 0.405, z, sideColor(s)); }); f.shell('', 0.73, 0.014, 0.03, x0, 0.345, z, trim);
}

// ---------- Époque moderne : le tir à la corde à trois ----------

/** La piste ovale et sa pelouse : centre, demi-axes, largeur (part du rayon) */
const OV = { x: 0.08, z: 0.15, rx: 1.16, rz: 0.84, w: 0.2 };
/** Le nœud, et les trois brins de la corde : direction (depuis le nœud) et longueur ; nous vers l'entrée, l'allié à gauche, l'autre au fond */
const KNOT: V3 = [0.02, 0.135, 0.12], STRANDS: [number, number, number][] = [[0.57, 0.82, 0.8], [-0.995, 0.1, 0.92], [0.45, -0.893, 0.74]];
function oval(f: Lean, col: number, seg: number) {
  const ring = (k: number, w: number, y: number, c: number, n = seg) => f.add(new THREE.RingGeometry(k - w, k, n, 1).rotateX(-PI / 2).scale(OV.rx, 1, OV.rz), OV.x, y, OV.z, c);
  ring(1, OV.w, 0.004, col); f.add(new THREE.CircleGeometry(1 - OV.w, seg).rotateX(-PI / 2).scale(OV.rx, 1, OV.rz), OV.x, 0.003, OV.z, LAWN); return ring;
}
/** La corde et ses anneaux aux couleurs de l'équipe */
function rope(f: Lean, people: People, seg: number, wraps: boolean) {
  sides(people).forEach((s, k) => { const [dx, dz, L] = STRANDS[k], at = (t: number): V3 => [KNOT[0] + dx * t, KNOT[1] - 0.02 * t, KNOT[2] + dz * t]; f.tube(at(0), at(L), 0.022, 0xe0c890, false, seg); if (wraps) for (let t = 0.12; t < L - 0.04; t += 0.13) f.tube(at(t), at(t + 0.035), 0.026, sideColor(s), false, 5); });
}
function age4(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 4), S3 = sides(people), col = track(v), N = still(K); tiles(p, -1.45, 1.02, 1.45, 1.47, 0.3, c.ground, c.ground2);
  const ring = oval(f, col, 32); for (const k of [0.995, 0.93, 0.866, 0.812]) ring(k, 0.009, 0.006, WHITE);
  grandstand(p, f, K, people, 4, [people, 'us', rivalOf(people)], (g) => { S3.forEach((s, i) => { const y = 0.225 - i * 0.09; g.plate(0.075, 0.055, 0.003, -0.25, y, 0.03, sideColor(s)); g.add(new THREE.RingGeometry(0.018, 0.028, 10).scale(0.8, 1, 1), -0.14, y + 0.028, 0.034, 0xffe2a0, true); }); g.add(new THREE.RingGeometry(0.095, 0.108, 20), 0.15, 0.18, 0.034, 0xffe2a0, true); g.plate(0.008, 0.075, 0.003, 0.15, 0.18, 0.032, 0xffe2a0, true); g.plate(0.06, 0.008, 0.003, 0.122, 0.176, 0.032, 0xffe2a0, true); });
  stand(f.sub(-1.24, 0.1, PI / 2), K, 1.36, 3, people, c.wall, c.trim, [rivalOf(people), people, 'us']);
  // la corde à trois brins, son nœud, et l'arbitre assis dessus avec son parasol et son livre
  rope(f, people, 7, true); f.add(new THREE.TorusKnotGeometry(0.052, 0.022, 26, 5, 2, 3).rotateX(PI / 2), KNOT[0], KNOT[1], KNOT[2], 0xe0c890); f.ball(0.05, KNOT[0], KNOT[1], KNOT[2], 0xd0b478);
  { const [x, y, z] = KNOT, g = islander(K, f, 4, 'us', 1, x, z, 0.6, { sit: true, y: y + 0.045, hat: 'none', legs: INK, L: [-0.016, y + 0.105, 0.058], R: [0.02, y + 0.11, 0.055] }); for (let i = 0; i < 3; i++) g.shell('b', 0.012, 0.05, 0.003, -0.02 + i * 0.02, y + 0.06, 0.0195, i % 2 ? INK : WHITE); for (const s of [-1, 1]) g.shell('', 0.034, 0.003, 0.045, s * 0.017, y + 0.108, 0.075, s > 0 ? WHITE : 0xeae4d4, false, s * 0.25); g.tube([-0.045, y + 0.02, -0.02], [-0.045, y + 0.3, -0.01], 0.005, C.wood, false, 4); for (let k = 0; k < 6; k++) g.add(new THREE.ConeGeometry(0.125, 0.05, 1, 1, true, (k * PI) / 3, PI / 3), -0.045, y + 0.31, -0.01, k % 2 ? WHITE : sideColor(S3[(k / 2) % 3])); }
  // les trois équipes, arc-boutées, et la terre qu'elles ont labourée depuis ce matin
  S3.forEach((side, k) => { const [dx, dz, L] = STRANDS[k], ry = Math.atan2(-dx, -dz), t0 = k === 1 ? 0.46 : 0.27; f.add(new THREE.PlaneGeometry(0.15, L - t0 + 0.14).rotateX(-PI / 2), KNOT[0] + dx * (L + t0 - 0.02) / 2, 0.006, KNOT[2] + dz * (L + t0 - 0.02) / 2, DIRT, false, 0, 0, ry);
    for (let i = 0; i < 4; i++) { const t = t0 + ((L - t0 - 0.05) * i) / 3, e = i % 2 ? 0.022 : -0.022, x = KNOT[0] + dx * t - dz * e, z = KNOT[2] + dz * t + dx * e, m = new THREE.Matrix4().makeTranslation(x, 0.012, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeRotationX(-0.42)), last = i === 3, y = 0.118;
      const draw = (q: Parts) => posed(q, m, (g) => { islander(N, g, 4, side, i, 0, 0, 0, { step: 0.04, L: [-0.012, y, 0.065], R: [0.012, y + 0.008, 0.09] }); if (last) { g.add(new THREE.TorusGeometry(0.042, 0.015, 3, 7).rotateX(PI / 2), 0, 0.1, 0, 0xe0c890); } }); if (K.fan) K.fan(draw, [x, 0.012, z], [Math.cos(ry), 0, -Math.sin(ry)], 0.055, 0.8, k * 2.1 + i * 0.25); else draw(p);
      for (const s of [-1, 1]) { const u = t - 0.075; f.ball(0.02, KNOT[0] + dx * u - dz * (e + s * 0.025), 0.004, KNOT[2] + dz * u + dx * (e + s * 0.025), dk(DIRT, 0.85), false, 1.3, 0.6, 1.3, 0); } } });
  // le brin de l'allié est tendu depuis si longtemps qu'on y étend le linge
  { const [dx, dz] = STRANDS[1], ry = Math.atan2(-dz, dx); for (let i = 0; i < 4; i++) { const t = 0.12 + i * 0.082, x = KNOT[0] + dx * t, z = KNOT[2] + dz * t, w = pick([0.06, 0.034, 0.055, 0.03], i), h = pick([0.07, 0.085, 0.05, 0.06], i); f.shell('', w, h, 0.006, x, KNOT[1] - 0.02 - h, z, pick([WHITE, 0xd84a5a, 0x4a9ad0, 0xf2c23a], i + v), false, 0, ry); for (const s of [-1, 1]) f.shell('', 0.006, 0.02, 0.03, x + s * w * 0.35, KNOT[1] + 0.008, z, C.wood, false, 0, ry); }
    islander(K, f, 4, people, 1, -0.26, 0.3, 2.9, { L: [-0.03, 0.15, 0.06], work: { s: 1, amp: 0.3, freq: 0.9 }, R: [0.03, 0.15, 0.06] }); f.cup(0.05, 0.038, 0.04, 8, -0.38, 0, 0.32, 0xc8a060); f.ball(0.036, -0.38, 0.045, 0.32, WHITE, false, 1.1, 0.6, 1.1); }
  // la seule course du jour : la tortue passe la ligne, le photographe est couché devant ; les coureurs jouent aux cartes
  { const on = (deg: number, k: number): [number, number, number] => { const a = (deg * PI) / 180; return [OV.x + OV.rx * k * Math.cos(a), OV.z + OV.rz * k * Math.sin(a), Math.atan2(-OV.rx * Math.sin(a), OV.rz * Math.cos(a))]; };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { const [x, z, ry] = on(24 + i * 1.7, 0.822 + j * 0.0225); f.add(new THREE.PlaneGeometry(0.026, 0.026).rotateX(-PI / 2), x, 0.0075, z, WHITE, false, 0, 0, ry); }
    const [x, z, ry] = on(20, 0.9), t = f.sub(x, z, ry, 1.25); turtle(t, pick([0x4a7a3a, 0x3a7a6a, 0x6a6a3a], v)); for (const s of [-1, 1]) t.box(0.007, 0.075, 0.007, s * 0.075, 0, 0.1, WHITE); t.shell('', 0.15, 0.014, 0.004, 0, 0.035, 0.1, 0xd84a3e);
    const [a, b, ra] = on(43, 0.9), m = new THREE.Matrix4().makeTranslation(a, 0.045, b).multiply(new THREE.Matrix4().makeRotationY(ra + PI)).multiply(new THREE.Matrix4().makeRotationX(1.35)).multiply(new THREE.Matrix4().makeTranslation(0, -0.13, 0)); posed(p, m, (h) => { islander(N, h, 4, rivalOf(people), 1, 0, 0, 0, { L: [-0.02, 0.2, 0.03], R: [0.02, 0.2, 0.03], skirt: undefined, step: 0.01 }); h.box(0.036, 0.03, 0.026, 0, 0.19, 0.045, INK); h.box(0.018, 0.022, 0.018, 0, 0.215, 0.045, 0x5a5a62); }); }
  { const x = -0.7, z = 0.64; f.cup(0.05, 0.05, 0.035, 8, x, 0, z, 0xf2c84b); for (let i = 0; i < 4; i++) f.shell('bd', 0.014, 0.002, 0.02, x - 0.024 + (i % 2) * 0.04, 0.036, z - 0.015 + Math.floor(i / 2) * 0.03, i % 3 ? WHITE : 0xd84a3e, false, 0, i); S3.forEach((s, i) => { const a = i * 2.1 + 1.2; islander(K, f, 4, s, i, x + Math.cos(a) * 0.12, z + Math.sin(a) * 0.1, Math.atan2(-Math.cos(a), -Math.sin(a)), { sit: true, y: 0.012, hat: i === 0 ? 'none' : undefined, L: [-0.02, 0.07, 0.05], R: [0.02, 0.07, 0.05] }); }); }
  // le jardinier devant sa pelouse, son râteau par terre ; la soupe pour ceux qui tirent ; un spectateur qui descend aider
  { islander(K, f, 4, 'us', 0, 0.62, 0.3, -1.1, { hat: 'brim', hatColor: 0xe8d8a8, legs: 0x3f7a4a, L: [-0.028, 0.185, 0.012], R: [0.028, 0.185, 0.012] }); f.tube([0.7, 0.012, 0.42], [0.86, 0.012, 0.3], 0.005, C.wood, false, 4); f.box(0.07, 0.01, 0.012, 0.865, 0.006, 0.297, IRON, false, 0, 0.9); }
  { const g = islander(K, f, 4, people, 0, 0.44, 0.42, -0.2, { step: 0.03, L: [-0.034, 0.11, 0.06], R: [0.034, 0.11, 0.06] }); g.shell('b', 0.1, 0.008, 0.06, 0, 0.112, 0.085, C.wood); for (const u of [-1, 0, 1]) g.cup(0.013, 0.009, 0.016, 6, u * 0.03, 0.12, 0.085, WHITE); }
  islander(K, f, 4, rivalOf(people), 2, 0.5, -0.66, -0.9, { step: 0.055, L: [-0.05, 0.14, 0.05], R: [0.05, 0.15, 0.04] });
  // la vasque, les mâts, l'entrée, le marchand de glaces à trois boules, les projecteurs
  flame(f, K, people, 1.27, -0.86, 0.72, c.trim); threeFlags(p, K, people, c.metal); gate(f, people, c.wall, c.trim, true);
  { const x = 1.12, z = 1.22; f.shell('b', 0.26, 0.11, 0.14, x, 0, z, WHITE); f.shell('b', 0.28, 0.012, 0.16, x, 0.11, z, c.accent); for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 9).rotateX(PI / 2), x + s * 0.08, 0.04, z + 0.076, INK); f.box(0.01, 0.17, 0.01, x + s * 0.12, 0.12, z - 0.05, c.metal); } for (let i = 0; i < 4; i++) f.shell('b', 0.075, 0.012, 0.22, x - 0.1125 + i * 0.075, 0.29, z - 0.01, i % 2 ? WHITE : 0xd84a5a); f.cone(0.035, 0.09, 7, x + 0.2, 0.12, z, 0xd8a45a); f.tube([x + 0.2, 0, z], [x + 0.2, 0.13, z], 0.008, c.metal, false, 4); S3.forEach((s, i) => f.ball(0.036, x + 0.2 + (i - 1) * 0.026 * (i === 1 ? 0 : 1), 0.215 + (i === 1 ? 0.045 : 0), z, sideColor(s))); islander(K, f, 4, 'us', 2, x, z - 0.11, 0, { hat: 'none', R: [0.03, 0.17, 0.05] }); small(K, f, 4, people, 0, x - 0.08, z + 0.17, PI, { R: [0.03, 0.2, 0.05] }); small(K, f, 4, rivalOf(people), 1, x + 0.05, z + 0.18, PI, { L: [-0.03, 0.2, 0.05] }); }
  for (const [x, z] of [[-1.43, -0.98], [1.43, -1.38], [-1.43, 1.12]]) { f.cyl(0.011, 0.017, 0.98, 5, x, 0, z, c.metal); const g = f.sub(x, z, Math.atan2(-x, -z)); g.shell('', 0.19, 0.11, 0.03, 0, 0.96, 0, 0x3a3e44); for (let i = 0; i < 6; i++) g.plate(0.045, 0.038, 0.004, -0.058 + (i % 3) * 0.058, 0.972 + Math.floor(i / 3) * 0.047, 0.017, 0xfff2c0, true); }
  tree(p, people, 1.4, -0.2, 0.46, 1); islander(K, f, 4, rivalOf(people), 0, -0.1, 1.26, 2.9, { R: [0.05, 0.24, 0.02] }); for (const s of [-1, 1]) lamp(p, people, 4, 0.1 + s * 0.62, 1.36, 0.34);
}

// ---------- Âge futuriste : la piste sans fin ----------

/** Le ruban : centre, demi-axes, demi-largeur ; plat vers l'entrée (T0), debout au fond, retourné entre les deux */
const RB = { x: 0.06, z: 0.12, rx: 1.02, rz: 0.72, w: 0.17 }, T0 = (54 * PI) / 180;
/** Le repère du ruban au tour `t` (degrés) : point du milieu, avant, travers, dessus de la première face */
function ribbon(deg: number) {
  const t = (deg * PI) / 180, P = (a: number) => new THREE.Vector3(RB.x + RB.rx * Math.cos(a), 0.45 - 0.13 * Math.cos(a - T0), RB.z + RB.rz * Math.sin(a)), o = P(t), fw = P(t + 0.01).sub(P(t - 0.01)).normalize(), Y = new THREE.Vector3(0, 1, 0), R = Y.clone().cross(fw).normalize(), U = fw.clone().cross(R).normalize(), th = (t - T0) / 2;
  const d = R.multiplyScalar(Math.cos(th)).addScaledVector(U, Math.sin(th)).normalize(), n = fw.clone().cross(d).normalize(); return { o, fw, d, n };
}
/** Pose sur le ruban : `v` en travers (-1 à 1), `s` la face (1 ou -1), `back` pour qui court à l'envers */
function onRibbon(deg: number, v: number, s: number, back = false) {
  const r = ribbon(deg), up = r.n.clone().multiplyScalar(s), z = r.fw.clone().multiplyScalar(back ? -1 : 1), x = up.clone().cross(z); return new THREE.Matrix4().makeBasis(x, up, z).setPosition(r.o.clone().addScaledVector(r.d, v * RB.w).addScaledVector(up, 0.009).add(new THREE.Vector3(0, 0.012, 0)));
}
function moebius(p: Parts, f: Lean, seg: number, col: number, neon: number, lanes: boolean) {
  const at = (i: number, v: number, s: number): V3 => { const r = ribbon((i * 360) / seg), q = r.o.clone().addScaledVector(r.d, v * RB.w).addScaledVector(r.n, s); return [q.x, q.y, q.z]; }, up = (q: V3): V3 => [q[0], q[1] + 0.012, q[2]];
  for (let i = 0; i < seg; i++) for (const s of [-1, 1]) { const y = s * 0.007, a = up(at(i, -1, y)), b = up(at(i + 1, -1, y)), c = up(at(i + 1, 1, y)), d = up(at(i, 1, y)); if (s < 0) quad(p, a, d, c, b, col); else quad(p, a, b, c, d, col);
    if (lanes) for (const v of [-0.34, 0.34]) { const e = 0.028, g = s * 0.0125, A = up(at(i, v - e, g)), B = up(at(i + 1, v - e, g)), Cc = up(at(i + 1, v + e, g)), D = up(at(i, v + e, g)); if (s < 0) quad(p, A, D, Cc, B, WHITE); else quad(p, A, B, Cc, D, WHITE); }
    f.tube(at(i, s, 0), at(i + 1, s, 0), 0.012, neon, 'neon', 3); }
}
function age5(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 5), S3 = sides(people), rival = rivalOf(people), N = still(K); tiles(p, -1.45, 1.02, 1.45, 1.47, 0.3, c.ground, c.ground2);
  f.add(new THREE.CircleGeometry(1, 32).rotateX(-PI / 2).scale(1.16, 1, 0.84), OV.x, 0.003, OV.z, dk(WHITE, 0.92)); f.add(new THREE.CircleGeometry(1, 28).rotateX(-PI / 2).scale(0.98, 1, 0.68), OV.x, 0.005, OV.z, LAWN); f.add(new THREE.RingGeometry(0.985, 1, 32).rotateX(-PI / 2).scale(1.17, 1, 0.85), OV.x, 0.005, OV.z, c.neon, 'neon');
  // le score de tous les temps : la boucle sans fin, aux trois couleurs
  grandstand(p, f, K, people, 5, [people, 'us', rival], (g) => { const q = (i: number): V3 => { const a = (i * PI * 2) / 24, k = 0.24 / (1 + Math.sin(a) ** 2); return [Math.cos(a) * k, 0.18 + Math.sin(a) * Math.cos(a) * k * 1.15, 0.036]; }; for (let i = 0; i < 24; i++) g.tube(q(i), q(i + 1), 0.014, pick([0x5aa8ff, 0xffb03a, 0x4ae0a0], Math.floor(i / 8)), 'neon', 3); });
  stand(f.sub(-1.24, 0.1, PI / 2), K, 1.36, 3, people, c.wall, c.trim, [rival, people, 'us'], true);
  moebius(p, f, 50, track(v), c.neon, true);
  // les pylônes et leur anneau
  for (const deg of [136, 236, 338]) { const { o, d } = ribbon(deg), low = o.y - Math.abs(d.y) * RB.w - 0.02; f.cup(0.06, 0.07, 0.025, 10, o.x, 0, o.z, WHITE); f.wall(0.016, 0.03, low - 0.02, 8, o.x, 0.02, o.z, WHITE); f.wall(0.034, 0.034, 0.01, 8, o.x, low * 0.5, o.z, c.neon, 'neon'); f.cyl(0.045, 0.02, 0.03, 8, o.x, low - 0.03, o.z, WHITE); }
  // la ligne d'arrivée, qu'on repasse toujours
  for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) posed(p, onRibbon(78 + i * 1.5, -0.875 + j * 0.25, 1), (g) => g.add(new THREE.PlaneGeometry(0.041, 0.024).rotateX(-PI / 2), 0, 0.001, 0, WHITE));
  // les coureurs : debout devant, de côté au fond, la tête en bas ensuite ; un de chaque peuple, tout le tour
  const run: [number, number, number][] = [[42, 0.35, 1], [64, -0.45, 1], [106, 0.35, 1], [160, -0.3, 1], [188, 0.35, 1], [212, -0.35, 1], [258, 0.3, 1], [284, -0.3, 1], [322, -0.3, -1], [352, 0.1, -1], [22, 0.2, -1], [84, 0.1, -1]];
  run.forEach(([deg, w, s], i) => posed(p, onRibbon(deg, w, s), (g) => islander(N, g, 5, S3[i % 3], i, 0, 0, 0, { step: 0.055, L: [-0.045, 0.135, 0.045], R: [0.045, 0.105, -0.035] })));
  // deux coureurs se découvrent par-dessus le bord ; la tortue, toujours en course, a une médaille
  posed(p, onRibbon(124, 0.7, 1), (g) => { const h = g.sub(0, 0, PI / 2); islander(N, h, 5, 'us', 1, 0, 0, 0, { L: [-0.045, 0.1, 0.02], R: [0.016, 0.175, 0.04] }); }); posed(p, onRibbon(127, 0.7, -1), (g) => { const h = g.sub(0, 0, -PI / 2); islander(N, h, 5, rival, 0, 0, 0, 0, { R: [0.06, 0.21, 0.02] }); });
  posed(p, onRibbon(236, 0.35, 1), (g) => { turtle(g.sub(0, 0, 0, 1.15), pick([0x4a7a3a, 0x3a7a6a, 0x6a6a3a], v)); g.cyl(0.014, 0.014, 0.006, 8, 0, 0.066, -0.03, GOLD); });
  // le podium : trois marches de la même hauteur, trois numéros un, trois médailles d'or
  { const g = f.sub(0.02, 0.06, 0.55); S3.forEach((s, i) => { const x = (i - 1) * 0.17; g.shell('b', 0.16, 0.11, 0.14, x, 0, 0, i === 1 ? WHITE : dk(WHITE, 0.95)); g.shell('b', 0.162, 0.012, 0.142, x, 0.1, 0, sideColor(s)); g.plate(0.014, 0.05, 0.003, x, 0.03, 0.072, GOLD); g.plate(0.012, 0.012, 0.003, x - 0.012, 0.066, 0.072, GOLD); g.plate(0.034, 0.01, 0.003, x, 0.022, 0.072, GOLD); const h = islander(K, g, 5, s, i, x, 0, 0, { y: 0.112, hat: s === 'us' ? 'none' : undefined, L: [i ? -0.07 : -0.03, 0.31, 0.01], R: [i < 2 ? 0.07 : 0.03, 0.31, 0.01] }); h.cyl(0.014, 0.014, 0.005, 8, 0, 0.2, 0.024, GOLD); }); g.shell('bd', 0.56, 0.004, 0.24, 0, 0.0, 0.0, c.accent); }
  // le juge d'arrivée attend le premier depuis si longtemps que sa barbe touche terre ; son sablier
  { const x = 0.86, z = 1.16; f.shell('b', 0.075, 0.2, 0.075, x, 0, z, WHITE);  const g = islander(K, f, 5, 'us', 0, x, z, -1.0, { sit: true, y: 0.2, hat: 'none', bald: true, legs: INK, L: [-0.05, 0.27, 0.04], R: [0.04, 0.3, 0.05] }); g.tube([0, 0.3, 0.024], [0, 0.2, 0.07], 0.013, 0xf0ece4, false, 5); g.tube([0, 0.2, 0.07], [0.02, 0.012, 0.085], 0.012, 0xf0ece4, false, 5); g.tube([0.02, 0.012, 0.085], [0.13, 0.01, 0.16], 0.011, 0xf0ece4, false, 5); g.tube([0.04, 0.3, 0.05], [0.05, 0.42, 0.05], 0.004, C.wood, false, 3); for (let i = 0; i < 6; i++) g.shell('', 0.028, 0.02, 0.004, 0.066 + (i % 3) * 0.028, 0.375 + Math.floor(i / 3) * 0.02, 0.05, (i + Math.floor(i / 3)) % 2 ? INK : WHITE);
    const s = f.sub(x + 0.12, z + 0.08); for (const y of [0, 0.11]) s.cup(0.034, 0.034, 0.008, 8, 0, y, 0, C.wood); s.cyl(0.004, 0.028, 0.05, 8, 0, 0.008, 0, 0xe0c070); s.cyl(0.028, 0.004, 0.05, 8, 0, 0.06, 0, 0xcfe8f0); }
  // le ravitaillement : elle tend un verre à celui qui passe la tête en bas, et l'eau tombe par terre ; un petit essaie, sur les mains
  { const g = islander(K, f, 5, people, 1, 1.12, 0.64, -2.2, { R: [0.03, 0.2, 0.08], L: [-0.04, 0.1, 0.03] }); g.cup(0.014, 0.01, 0.026, 6, 0.03, 0.205, 0.088, 0x7ac8ff); f.shell('b', 0.16, 0.07, 0.08, 1.3, 0, 0.7, WHITE); for (let i = 0; i < 6; i++) f.cup(0.012, 0.009, 0.022, 6, 1.25 + (i % 3) * 0.05, 0.07, 0.68 + Math.floor(i / 3) * 0.035, 0x7ac8ff); }
  { const m = new THREE.Matrix4().makeTranslation(1.24, 0.21, 1.08).multiply(new THREE.Matrix4().makeRotationY(-2.4)).multiply(new THREE.Matrix4().makeRotationZ(PI)); posed(p, m, (g) => small(N, g, 5, rival, 1, 0, 0, 0, { L: [-0.05, 0.27, 0], R: [0.05, 0.27, 0], step: 0.05 })); islander(K, f, 5, people, 2, 1.38, 1.0, -1.1, { L: [-0.03, 0.15, 0.06], R: [0.03, 0.15, 0.06] }); }
  flame(f, K, people, 1.27, -0.86, 0.78, WHITE, c.neon); threeFlags(p, K, people, c.metal); gate(f, people, c.wall, c.trim, true);
  tree(p, people, 1.4, -0.2, 0.46, 1); lamp(p, people, 5, -0.48, 1.36, 0.34); lamp(p, people, 5, 1.4, 1.38, 0.34); islander(K, f, 5, rival, 0, 0.32, 1.22, -2.8, { step: 0.04 });
}

// ---------- De loin ----------

function far(p: Parts, age: number, people: People, v: number) {
  const f = new Lean(p), c = pal(people, age), S3 = sides(people), or = people === 'orient'; for (let i = -1; i < 2; i++) f.wall(0.008, 0.009, 0.72, 4, -1.04 + i * 0.3, 0, 1.36, c.metal);
  f.shell('b', 2.3, 0.54, 0.2, -0.1, 0, -1.33, c.wall); if (or) { f.shell('b', 2.34, 0.07, 0.24, -0.1, 0.54, -1.33, c.trim); for (const x of [-1.05, 0]) f.add(new THREE.SphereGeometry(0.082, 7, 3, 0, PI * 2, 0, PI / 2), x, 0.61, -1.33, age === 5 ? 0xa8d0da : 0x2f9e9a); } else f.add(new THREE.CylinderGeometry(0.4 * Math.SQRT2, Math.SQRT1_2, 0.14, 4).rotateY(PI / 4).scale(2.45, 1, 0.36), -0.1, 0.6, -1.33, c.roof);
  const bank = (g: Lean, w: number, rows: number, order: Side[]) => { for (let r = 0; r < rows; r++) { g.shell('bd', w, 0.075 * (r + 1), 0.1, 0, 0, -r * 0.1, c.wall); order.forEach((s, i) => g.shell('bd', w / 3 - 0.1, 0.08, 0.03, (i - 1) * (w / 3), 0.075 * (r + 1), -r * 0.1, sideColor(s))); } }; bank(f.sub(-0.1, -0.88), 2.3, 4, [people, 'us', S3[2]]); bank(f.sub(-1.24, 0.1, PI / 2), 1.36, 3, [S3[2], people, 'us']);
  f.shell('', 0.7, 0.36, 0.05, 0.62, or ? 0.56 : 0.62, -1.24, 0x141a24); { const y = (or ? 0.56 : 0.62) + 0.18; for (const s of age === 5 ? [-1, 1] : [1]) f.add(new THREE.RingGeometry(0.08, 0.11, 9), 0.62 + s * (age === 5 ? 0.1 : 0.15), y, -1.212, age === 5 ? s > 0 ? 0x5aa8ff : 0xffb03a : 0xffe2a0, 'neon'); if (age === 4) S3.forEach((s, i) => f.plate(0.09, 0.055, 0.003, 0.4, y + 0.05 - i * 0.09, -1.213, sideColor(s))); } f.cup(0.15, 0.17, 0.09, 8, 1.27, 0, -0.86, c.trim); f.wall(0.03, 0.06, 0.6, 6, 1.27, 0.09, -0.86, GOLD); f.cyl(0.15, 0.06, 0.09, 8, 1.27, age === 5 ? 0.76 : 0.7, -0.86, GOLD); for (const s of [-1, 1]) f.shell('b', 0.08, 0.36, 0.08, 0.1 + s * 0.4, 0, 1.36, c.wall); S3.forEach((s, i) => f.shell('', 0.243, 0.08, 0.02, 0.1 + (i - 1) * 0.243, 0.27, 1.36, sideColor(s)));
  if (age === 4) { oval(f, track(v), 20); rope(f, people, 4, false); f.ball(0.07, ...KNOT, 0xd0b478); f.shell('b', 0.055, 0.12, 0.05, KNOT[0], KNOT[1] + 0.04, KNOT[2], WHITE); f.cone(0.125, 0.05, 6, KNOT[0], KNOT[1] + 0.3, KNOT[2], WHITE); S3.forEach((s, k) => { const [dx, dz, L] = STRANDS[k], t0 = k === 1 ? 0.46 : 0.27; for (let i = 0; i < 4; i++) { const t = t0 + ((L - t0 - 0.05) * i) / 3 + 0.03; f.shell('b', 0.06, 0.17, 0.06, KNOT[0] + dx * t, 0, KNOT[2] + dz * t, sideColor(s), false, 0, Math.atan2(-dx, -dz)); } }); for (const [x, z] of [[-1.43, -0.98], [1.43, -1.38], [-1.43, 1.12]]) { f.wall(0.013, 0.017, 0.98, 3, x, 0, z, c.metal); f.shell('', 0.19, 0.11, 0.03, x, 0.96, z, 0xfff2c0, true, 0, Math.atan2(-x, -z)); } }
  else { f.add(new THREE.CircleGeometry(1, 18).rotateX(-PI / 2).scale(1.14, 1, 0.82), OV.x, 0.004, OV.z, LAWN); moebius(p, f, 22, track(v), c.neon, false); const g = f.sub(0.02, 0.06, 0.55); S3.forEach((s, i) => { g.shell('b', 0.16, 0.11, 0.14, (i - 1) * 0.17, 0, 0, WHITE); g.shell('b', 0.06, 0.16, 0.05, (i - 1) * 0.17, 0.11, 0, sideColor(s)); }); for (const deg of [136, 236, 338]) { const { o, d } = ribbon(deg); f.wall(0.018, 0.03, o.y - Math.abs(d.y) * RB.w, 4, o.x, 0, o.z, WHITE); } }
}

export function gamesSiteModel(p: Parts, age: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), a = Math.min(5, Math.max(4, age)), k = v % 3;
  if (K.far) far(K.far(), a, people, k);
  if (a === 4) age4(p, f, K, people, k); else age5(p, f, K, people, k);
}
