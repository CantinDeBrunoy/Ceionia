import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, H, dk, flowers, blob } from './maquette';
import { folk } from './barber';
import { tree, lampPost, hound } from './police';
import { lying, still } from './health';
import { up } from './fire';
import { TOWN, TOWN5, OLIVE, OLIVED, CREAM, WHITE, LIT, GOLD, STEEL, DARK, SUIT, SUITD, soldier, trooper, mast, strip, facet, boss, archway } from './garrison';
import { TEAM_FLAG, TEAM_EMBLEM, TEAM_A } from './teamPaint';

/**
 * Le foyer du soldat (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8b, 24 déc. 2026), âges 4 et 5, de -1 à 1,
 * façade vers +z : là où la garnison s'amuse le soir.
 * - Époque moderne, le juke-box : le foyer est un juke-box grand comme une maison, son disque tourne derrière la vitre et ses
 *   tubes de néon font le tour de l'arche. Dehors, la piste de danse est un disque aussi : elle tourne, et une petite grand-mère
 *   y apprend la valse au gros sergent. Les recrues s'exercent avec un balai, un portemanteau ou le chien.
 * - Âge futuriste, la pieuvre : une pieuvre de métal est assise sur le bar, et chacun de ses huit bras rend un service.
 */

// ---------- Époque moderne : le juke-box ----------

const JX = -0.08, JB = -0.9, JD = 0.4, R = 0.58, SY = 0.48, DX = -0.1, DZ = 0.42;
const WOODS = [0x8c4a2a, 0x2e6a70, 0x7c3040], TUBES = [[0xffb43a, 0xff5a7a, 0x7affc0], [0xffd24a, 0xff7a4a, 0x7ae0ff], [0xffc04a, 0x7affb0, 0xff8ad0]];
/** Pan en plein cintre (demi-largeur `r`, naissance de l'arc à `s`, bas à `y0`), épais de `d` */
const arch = (r: number, s: number, y0: number, d: number, seg = 12) => { const q = new THREE.Shape(); q.moveTo(-r, y0); q.lineTo(r, y0); q.lineTo(r, s); q.absarc(0, s, r, 0, PI, false); q.lineTo(-r, y0); return new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false, curveSegments: seg }); };
/** Le disque à plat, à la hauteur y : la galette noire et ses sillons, qui ne tournent pas (ça ne se voit pas) ; dans `t`, qui tourne, les reflets et l'étiquette à nos couleurs */
function vinyl(g: Lean, t: Lean, x: number, y: number, z: number, r: number, h: number) {
  g.cup(r, r, h, 22, x, y, z, 0x24242a); const flat = (d: Lean, q: THREE.BufferGeometry, e: number, c: number) => d.add(q.rotateX(-PI / 2), x, y + h + e, z, c);
  for (const k of [0.52, 0.68, 0.84]) flat(g, new THREE.RingGeometry(r * k, r * k + 0.008, 22), 0.0006, 0x4a4a54);
  for (const a of [0.3, 0.3 + PI]) flat(t, new THREE.RingGeometry(r * 0.38, r * 0.97, 3, 1, a, 0.42), 0.0012, 0x5c5c68);
  flat(t, new THREE.CircleGeometry(r * 0.36, 12), 0.0018, TEAM_A); flat(t, new THREE.RingGeometry(r * 0.29, r * 0.32, 12), 0.0024, CREAM);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN[v], S = still(K), wood = WOODS[v], tubes = TUBES[v];
  f.box(1.86, 0.006, 1.42, 0, -0.009, 0.24, T.ground); for (const [x, z, a] of [[-0.62, 0.86, 0.2], [0.42, 0.9, -0.3], [0.5, 0.32, 0.5]]) strip(f, x, z, 0.16, 0.012, dk(T.ground, 0.9), a);
  // la caisse de bois, son dos, ses chants de chrome
  const j = f.sub(JX, JB), zf = JD; j.add(arch(R, SY, 0, JD), 0, 0, 0, wood); j.add(arch(R + 0.018, SY, 0, 0.03), 0, 0, JD - 0.05, STEEL); j.add(arch(R + 0.018, SY, 0, 0.03), 0, 0, 0.03, STEEL); j.box(R * 2 + 0.06, 0.05, JD + 0.07, 0, 0, JD / 2 + 0.02, 0xa8a498);
  // la façade : le fond clair, la vitre et le disque qui tourne, les tubes de néon, l'écusson en haut
  j.add(arch(0.55, SY, 0.05, 0.012), 0, 0, zf, dk(wood, 0.62)); j.add(arch(0.4, SY, 0.35, 0.006), 0, 0, zf + 0.012, 0xffe2a0, true); j.add(new THREE.RingGeometry(0.4, 0.418, 14, 1, 0, PI), 0, SY, zf + 0.02, STEEL);
  for (const [k, [r, t]] of [[0.518, 0.025], [0.455, 0.022]].entries()) { const c = tubes[k]; j.add(new THREE.TorusGeometry(r, t, 5, 14, PI), 0, SY, zf + 0.026, c, 'neon'); for (const s of [-1, 1]) j.tube([s * r, 0.07, zf + 0.026], [s * r, SY, zf + 0.026], t, c, 'neon', 6); }
  for (const s of [-1, 1]) for (const y of [0.07, 0.26, SY - 0.01]) j.box(0.13, 0.024, 0.062, s * 0.487, y, zf + 0.026, STEEL); for (const a of [0.25, 0.75]) { const g = new THREE.BoxGeometry(0.13, 0.024, 0.062); j.add(g, Math.cos(a * PI) * 0.487, SY + Math.sin(a * PI) * 0.487, zf + 0.026, STEEL, false, a * PI); }
  j.add(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 12).rotateX(PI / 2), 0, SY + 0.49, zf + 0.04, GOLD); j.plate(0.1, 0.1, 0.004, 0, SY + 0.44, zf + 0.066, TEAM_EMBLEM);
  { const y = 0.605, pv = j.w(0, y, zf + 0.04), g = j.on(K.turn(pv, [0, 0, 1], 0.22), pv); const h = (r: THREE.BufferGeometry, z: number, c: number) => g.add(r, 0, y, zf + 0.034 + z, c);
    j.add(new THREE.CylinderGeometry(0.235, 0.235, 0.014, 18).rotateX(PI / 2), 0, y, zf + 0.034, 0x24242a); for (const k of [0.13, 0.17, 0.205]) j.add(new THREE.RingGeometry(k, k + 0.006, 18), 0, y, zf + 0.042, 0x4a4a54); for (const a of [0.3, 0.3 + PI]) h(new THREE.RingGeometry(0.09, 0.228, 3, 1, a, 0.42), 0.0086, 0x62626e); h(new THREE.CircleGeometry(0.085, 12), 0.009, TEAM_A); h(new THREE.RingGeometry(0.066, 0.074, 12), 0.0095, CREAM); h(new THREE.CircleGeometry(0.012, 5), 0.01, CREAM);
    j.tube([0.31, 0.72, zf + 0.045], [0.25, 0.8, zf + 0.055], 0.01, STEEL); j.tube([0.31, 0.72, zf + 0.045], [0.17, 0.62, zf + 0.06], 0.007, STEEL); j.box(0.04, 0.03, 0.02, 0.165, 0.6, zf + 0.06, CREAM); j.add(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 8).rotateX(PI / 2), 0.31, 0.72, zf + 0.03, STEEL); }
  // les touches, sur leur pupitre ; la grille du haut-parleur ; la porte au milieu
  j.box(0.84, 0.024, 0.09, 0, 0.25, zf + 0.045, STEEL); { const g = j; for (let r = 0; r < 2; r++) for (let k = 0; k < 10; k++) g.box(0.058, 0.026, 0.02, -0.342 + k * 0.076, 0.281 + r * 0.034, zf + 0.055 - r * 0.02, (k + r) % 3 ? 0xfff0c8 : tubes[(k + r) % 2 + 1], true); g.box(0.82, 0.08, 0.05, 0, 0.27, zf + 0.022, CREAM); }
  for (const s of [-1, 1]) { j.plate(0.3, 0.19, 0.006, s * 0.265, 0.055, zf + 0.012, 0x8a2f3a); for (let k = 0; k < 6; k++) j.box(0.01, 0.19, 0.014, s * (0.135 + k * 0.052), 0.055, zf + 0.02, GOLD); }
  j.add(archway(0.078, 0.12), 0, 0.03, zf + 0.022, LIT, true); for (const s of [-1, 1]) j.box(0.014, 0.17, 0.03, s * 0.088, 0.03, zf + 0.02, STEEL); j.plate(0.005, 0.19, 0.004, 0, 0.03, zf + 0.024, wood); j.box(0.26, 0.026, 0.12, 0, 0, zf + 0.09, 0xb0a890);
  // les côtés et le dos : fenêtres, affiches, la porte de la cuisine, les caissettes de limonade, la prise géante
  const win = (g: Lean, x: number, y: number, on: boolean, w = 0.1, h = 0.13) => { g.plate(w + 0.016, h + 0.016, 0.006, x, y - 0.008, 0, CREAM); g.plate(w, h, 0.004, x, y, 0.004, on ? LIT : C.win, on); g.plate(0.005, h, 0.003, x, y, 0.007, CREAM); g.box(w + 0.03, 0.01, 0.022, x, y - 0.018, 0.008, CREAM); };
  for (const s of [-1, 1]) { const g = j.sub(s * R, JD / 2, (s * PI) / 2); win(g, -0.02, 0.27, true, 0.18, 0.13); poster(g, -0.07, 0.08, s > 0 ? 0 : 2); poster(g, 0.05, 0.08, s > 0 ? 1 : 3); }
  { const g = j.sub(0, 0, PI); for (const x of [-0.36, -0.12, 0.12, 0.36]) win(g, x, 0.4, x !== 0.12); for (const x of [-0.13, 0.13]) win(g, x, 0.68, x < 0); g.plate(0.13, 0.22, 0.012, 0.22, 0.04, 0, dk(wood, 0.7)); g.plate(0.06, 0.06, 0.004, 0.22, 0.17, 0.012, LIT, true); for (let k = 0; k < 5; k++) g.box(0.24, 0.014, 0.012, -0.22, 0.1 + k * 0.03, 0.004, DARK); }
  { const g = f.sub(0.26, -0.955); for (const [x, y, c] of [[-0.1, 0, 0xd23c34], [0.03, 0, 0x3a8a5a], [-0.04, 0.062, 0xe8b840]]) { g.box(0.11, 0.06, 0.07, x, y, 0, c); for (let k = 0; k < 3; k++) if (y || k < 1) g.cyl(0.011, 0.012, 0.028, 5, x - 0.034 + k * 0.034, y + 0.06, 0, k % 2 ? 0x9ad8a0 : 0xf48aa8); } }
  f.tube([JX - R, 0.05, -0.68], [-0.78, 0.014, -0.62], 0.014, DARK); f.tube([-0.78, 0.014, -0.62], [-0.84, 0.014, -0.5], 0.014, DARK); { const g = f.sub(-0.84, -0.36); g.box(0.17, 0.2, 0.045, 0, 0, 0.07, WHITE); g.add(new THREE.CylinderGeometry(0.055, 0.045, 0.09, 9).rotateX(PI / 2), 0, 0.1, 0.0, DARK); g.tube([0, 0.1, -0.04], [0, 0.03, -0.13], 0.014, DARK); g.ball(0.012, 0.06, 0.17, 0.098, 0x5aff8a, true); }

  // la piste : un disque qui tourne, une couronne de petites lampes ; la grand-mère, le sergent, et leurs élèves
  f.cyl(0.475, 0.49, 0.014, 22, DX, 0, DZ, STEEL); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2; f.box(0.02, 0.012, 0.02, DX + Math.sin(a) * 0.463, 0.012, DZ + Math.cos(a) * 0.463, tubes[k % 3], 'neon'); }
  { const pv = f.w(DX, 0, DZ), g = f.on(K.turn(pv, [0, 1, 0], 0.045), pv), d = up(g, 0.027).sub(DX, DZ); vinyl(f, g, DX, 0.014, DZ, 0.445, 0.012);
    { const a = d.sub(0, -0.052, 0, 1.3), n = soldier(S, a, 0, 0, 0, { L: [-0.09, 0.15, 0.045], R: [0.03, 0.115, 0.06], hair: 0x4a3426 }); n.box(0.03, 0.01, 0.01, 0, 0.143, 0.022, 0x4a3426); for (const s of [-1, 1]) n.plate(0.014, 0.016, 0.004, s * 0.05, 0.12, 0.014, GOLD); }
    { const n = folk(S, d, 0, 0.055, PI, 0x8a5aa8, { y: 0.0, skirt: 0x8a5aa8, long: true, hair: 0xe8e6e0, L: [-0.03, 0.14, 0.05], R: [0.1, 0.17, 0.03] }); n.ball(0.018, 0, 0.196, -0.012, 0xe8e6e0); n.shell('b', 0.042, 0.03, 0.026, 0, 0.105, 0.002, 0xf0c8d8); }
  }
  for (let k = 0; k < 4; k++) { const a = 0.7 + (k * PI) / 2, x = DX + Math.sin(a) * 0.315, z = DZ + Math.cos(a) * 0.315, draw = (q: Parts) => { const g2 = up(f.on(q, [0, 0, 0]), 0.027).sub(x, z, a + PI / 2 + 0.3);
      if (k !== 2) soldier(S, g2, 0, -0.03, 0, { L: [-0.05, 0.14, 0.06], R: [0.03, 0.11, 0.065] });
      if (k === 0) { g2.box(0.09, 0.04, 0.03, 0, 0.0, 0.055, GOLD); g2.tube([0, 0.03, 0.055], [0, 0.19, 0.055], 0.005, C.wood, false, 4); g2.box(0.06, 0.05, 0.012, 0, 0.085, 0.062, 0xf07a8a); g2.box(0.012, 0.02, 0.02, 0, 0.19, 0.055, C.wood); }
      else if (k === 1) { g2.cyl(0.035, 0.045, 0.012, 6, 0, 0, 0.065, C.darkwood); g2.tube([0, 0.01, 0.065], [0, 0.22, 0.065], 0.006, C.darkwood, false, 4); g2.box(0.075, 0.1, 0.035, 0, 0.085, 0.065, 0x4a6a9a); g2.box(0.11, 0.02, 0.03, 0, 0.165, 0.065, 0x4a6a9a); g2.cyl(0.035, 0.035, 0.005, 8, 0, 0.214, 0.065, 0x3a4a6a); g2.cyl(0.02, 0.022, 0.024, 7, 0, 0.216, 0.065, 0x3a4a6a); }
      else if (k === 2) { soldier(S, g2, 0, -0.04, 0, { L: [-0.08, 0.15, 0.03], R: [0.04, 0.12, 0.05] }); soldier(S, g2, 0, 0.055, PI, { L: [-0.04, 0.12, 0.05], R: [0.08, 0.15, 0.05], hair: 0xd8a848 }); }
      else { const c = 0x9a6438; g2.box(0.034, 0.075, 0.03, 0, 0.035, 0.06, c); for (const s of [-1, 1]) { g2.box(0.01, 0.036, 0.01, s * 0.011, 0, 0.06, c); g2.box(0.01, 0.01, 0.04, s * 0.03, 0.095, 0.04, c); g2.box(0.007, 0.024, 0.01, s * 0.019, 0.118, 0.066, dk(c, 0.6)); } g2.box(0.032, 0.03, 0.03, 0, 0.11, 0.06, c); g2.box(0.016, 0.014, 0.022, 0, 0.114, 0.038, dk(c, 0.6)); g2.box(0.036, 0.014, 0.034, 0, 0.1, 0.06, TEAM_A); } }; if (K.fan) K.fan(draw, f.w(x, 0, z), [0, 1, 0], 0.45, 0.55, k * 1.3, 0.008); else draw(p); }
  // le bras du tourne-disque, qui tient la lampe de la piste
  { const x = 0.52, z = 0.12; f.cyl(0.075, 0.085, 0.03, 12, x, 0, z, STEEL); f.cyl(0.045, 0.05, 0.05, 10, x, 0.03, z, DARK); f.cyl(0.014, 0.018, 0.4, 7, x, 0.05, z, STEEL); f.ball(0.034, x, 0.455, z, DARK, false, 1, 1, 1, 1); f.tube([x, 0.455, z], [x + 0.08, 0.46, z - 0.09], 0.022, DARK); f.tube([x, 0.455, z], [0.22, 0.49, 0.22], 0.014, STEEL, false, 6); f.tube([0.22, 0.49, 0.22], [0.02, 0.45, 0.37], 0.014, STEEL, false, 6);
    const g = f.sub(-0.01, 0.392, -0.93); g.box(0.07, 0.035, 0.13, 0, 0.42, 0, CREAM); g.box(0.072, 0.012, 0.132, 0, 0.43, 0, TEAM_A); g.box(0.05, 0.008, 0.09, 0, 0.411, 0, 0xfff4d0, true); }

  // la pièce géante, que deux soldats poussent jusqu'à la fente du monnayeur
  { const x = 0.74, g = f.sub(x, 0); g.box(0.26, 0.5, 0.24, 0, 0, -0.76, wood); g.box(0.28, 0.02, 0.26, 0, 0.5, -0.76, STEEL); g.box(0.28, 0.03, 0.26, 0, 0, -0.76, STEEL); g.plate(0.2, 0.34, 0.006, 0, 0.13, -0.64, CREAM); g.plate(0.05, 0.29, 0.006, 0, 0.145, -0.634, DARK); for (const s of [-1, 1]) g.plate(0.012, 0.3, 0.012, s * 0.034, 0.14, -0.634, tubes[0], 'neon'); g.plate(0.08, 0.012, 0.012, 0, 0.44, -0.634, tubes[0], 'neon'); g.box(0.012, 0.3, 0.1, -0.1, 0.1, -0.64, STEEL); { const h = g.sub(0.13, -0.76, PI / 2); win(h, 0, 0.26, true); } { const h = g.sub(0, -0.88, PI); win(h, 0, 0.26, true); }
    const lo: V3 = [0, 0.012, -0.02], hi: V3 = [0, 0.14, -0.62], L = Math.hypot(hi[1] - lo[1], hi[2] - lo[2]), t = Math.atan2(hi[1] - lo[1], lo[2] - hi[2]); g.add(new THREE.BoxGeometry(0.16, 0.012, L), 0, (lo[1] + hi[1]) / 2 - 0.006, (lo[2] + hi[2]) / 2, C.wood, false, 0, t); for (const [z, h] of [[-0.3, 0.05], [-0.56, 0.11]]) g.box(0.13, h, 0.02, 0, 0, z, C.darkwood);
    const c = -0.3, cy = 0.077 + 0.13, pv = g.w(0, cy, c), q = g.on((K.swing ?? K.sway)(pv, [1, 0, 0], 0.22, 0.4), pv); q.add(new THREE.CylinderGeometry(0.128, 0.128, 0.03, 16).rotateZ(PI / 2), 0, cy, c, GOLD); for (const s of [-1, 1]) { q.add(new THREE.RingGeometry(0.1, 0.112, 16).rotateY((s * PI) / 2), s * 0.0156, cy, c, 0xb07a1c); const h = q.sub(s * 0.0155, c, (s * PI) / 2); h.plate(0.1, 0.1, 0.003, 0, cy - 0.05, 0, TEAM_EMBLEM); }
    soldier(S, g, -0.035, -0.09, PI, { y: 0.03, step: 0.02, L: [-0.03, 0.15, 0.07], R: [0.03, 0.17, 0.075] }); soldier(S, g, 0.045, 0.0, PI - 0.1, { y: 0.01, step: 0.02, L: [-0.03, 0.13, 0.08], R: [0.03, 0.13, 0.08] }); }

  // la terrasse : deux limonades et une oreille bouchée ; la colonne d'affiches
  { const g = f.sub(-0.77, 0.66); g.cyl(0.105, 0.105, 0.01, 10, 0, 0.09, 0, CREAM); g.cyl(0.01, 0.012, 0.09, 5, 0, 0, 0, STEEL); g.cyl(0.05, 0.055, 0.01, 8, 0, 0, 0, STEEL);
    for (const [x, z, c] of [[-0.035, -0.03, 0xf48aa8], [0.03, 0.035, 0x9ad8a0]]) { g.cyl(0.015, 0.01, 0.04, 7, x, 0.1, z, c); g.ball(0.013, x, 0.144, z, WHITE); g.tube([x, 0.14, z], [x + 0.012, 0.172, z], 0.0025, 0xd23c34, false, 3); }
    for (const [z, a] of [[-0.17, 0], [0.17, PI]]) { g.cyl(0.035, 0.035, 0.012, 8, 0, 0.05, z, TEAM_A); g.cyl(0.007, 0.007, 0.05, 4, 0, 0, z, STEEL); if (z < 0) soldier(S, g, 0, z, a, { sit: true, y: 0.062, L: [-0.034, 0.125, 0.09], R: [0.03, 0.125, 0.09] }); else { const n = soldier(S, g, 0, z, a, { sit: true, y: 0.062, L: [-0.034, 0.14, 0.06], R: [0.034, 0.14, 0.06], beret: false }); n.box(0.1, 0.07, 0.004, 0, 0.13, 0.066, WHITE); for (const s of [-1, 1]) n.box(0.014, 0.03, 0.03, s * 0.024, 0.146, 0, 0xe8762a); n.box(0.05, 0.008, 0.012, 0, 0.184, 0, 0xe8762a); } } }
  { const g = f.sub(-0.78, 0.2); g.cyl(0.075, 0.085, 0.04, 10, 0, 0, 0, OLIVED); g.wall(0.068, 0.068, 0.3, 10, 0, 0.04, 0, CREAM); g.cyl(0.088, 0.088, 0.02, 10, 0, 0.34, 0, OLIVED); g.ball(0.07, 0, 0.36, 0, TEAM_A, false, 1, 0.7, 1, 1); g.ball(0.014, 0, 0.42, 0, GOLD); g.wall(0.0685, 0.0685, 0.012, 10, 0, 0.325, 0, 0xffe2a0, true); for (let k = 0; k < 5; k++) { const a = 0.2 + (k * PI * 2) / 5, h = g.sub(Math.sin(a) * 0.067, Math.cos(a) * 0.067, a); poster(h, 0, 0.12 + (k % 2) * 0.03, k); } }
  // le hamac entre deux arbres, le béret sur les yeux ; la lisière
  { const g = f.sub(0.64, 0.72, 0.12); for (const s of [-1, 1]) tree(f, g.X(s * 0.24, 0), g.Z(s * 0.24, 0), s < 0 ? 0.75 : 0.85); const q = (t: number): V3 => [t * 0.17, 0.1 + t * t * 0.055, 0]; for (let k = 0; k < 4; k++) { const a = q(-1 + k * 0.5), b = q(-0.5 + k * 0.5); for (const s of [1, -1]) facet(g, s > 0 ? [[a[0], a[1], 0.045], [b[0], b[1], 0.045], [b[0], b[1], -0.045], [a[0], a[1], -0.045]] : [[a[0], a[1], -0.045], [b[0], b[1], -0.045], [b[0], b[1], 0.045], [a[0], a[1], 0.045]], TEAM_A); } for (const s of [-1, 1]) for (const e of [-1, 1]) g.tube([s * 0.17, 0.155, e * 0.045], [s * 0.225, 0.19, 0], 0.003, CREAM, false, 3);
    lying(g, -0.02, 0.105, 0, 0, OLIVE); g.box(0.03, 0.014, 0.036, -0.09, 0.15, 0, TEAM_A); hound(f, 0.62, 0.9, 0.3, 0xe8dcc0); }
  mast(f, -0.94, -0.14, 0.86); lampPost(f, -0.93, 0.93, 0.34, OLIVED); lampPost(f, 0.93, 0.93, 0.34, OLIVED); f.box(0.44, 0.06, 0.05, -0.62, 0, 0.955, 0x6f9450); flowers(f, -0.62, 0.07, 0.955, 6, 0.38, 5);
}
/** Petite affiche collée, face vers +z : une danseuse, un verre, une étoile, une note, un avion */
function poster(g: Lean, x: number, y: number, k: number) {
  const bg = [0xe85a4a, 0x3a8ab0, 0xf2c24a, 0x5aa06a, 0x8a5aa8][k % 5]; g.plate(0.066, 0.092, 0.004, x, y, 0, WHITE); g.plate(0.058, 0.07, 0.003, x, y + 0.018, 0.003, bg); g.plate(0.04, 0.005, 0.003, x, y + 0.007, 0.003, DARK);
  if (k % 5 === 0) { g.plate(0.012, 0.03, 0.002, x, y + 0.045, 0.006, WHITE); g.plate(0.034, 0.014, 0.002, x, y + 0.034, 0.006, WHITE); } else if (k % 5 === 1) { g.plate(0.02, 0.032, 0.002, x, y + 0.03, 0.006, 0xf8a0b8); g.plate(0.026, 0.01, 0.002, x, y + 0.062, 0.006, WHITE); } else if (k % 5 === 2) g.add(new THREE.CircleGeometry(0.018, 5), x, y + 0.052, 0.0065, 0xd23c34); else if (k % 5 === 3) { g.plate(0.014, 0.012, 0.002, x - 0.006, y + 0.032, 0.006, WHITE); g.plate(0.005, 0.036, 0.002, x + 0.002, y + 0.036, 0.006, WHITE); g.plate(0.016, 0.006, 0.002, x + 0.008, y + 0.068, 0.006, WHITE); } else { g.plate(0.04, 0.006, 0.002, x, y + 0.05, 0.006, WHITE, false, 0.3); g.plate(0.008, 0.026, 0.002, x, y + 0.04, 0.006, WHITE, false, 0.3); }
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN[v], wood = WOODS[v], tubes = TUBES[v], j = f.sub(JX, JB), zf = JD;
  f.box(1.86, 0.006, 1.42, 0, -0.009, 0.24, T.ground); j.add(arch(R, SY, 0, JD, 7), 0, 0, 0, wood); j.add(arch(0.54, SY, 0.06, 0.012, 7), 0, 0, zf, tubes[0], 'neon'); j.add(arch(0.49, SY, 0.06, 0.012, 7), 0, 0, zf + 0.01, tubes[1], 'neon'); j.add(arch(0.43, SY, 0.05, 0.012, 7), 0, 0, zf + 0.02, dk(wood, 0.62)); j.add(arch(0.39, SY, 0.35, 0.004, 7), 0, 0, zf + 0.032, 0xffe2a0, true);
  j.box(0.84, 0.1, 0.09, 0, 0.25, zf + 0.045, 0xfff0c8, true); j.plate(0.8, 0.2, 0.02, 0, 0.04, zf + 0.022, 0x8a2f3a); j.plate(0.16, 0.2, 0.026, 0, 0.03, zf + 0.022, LIT, true); j.plate(0.13, 0.13, 0.05, 0, SY + 0.43, zf + 0.02, GOLD);
  for (const s of [-1, 1]) { const g = j.sub(s * R, JD / 2, (s * PI) / 2); g.plate(0.18, 0.13, 0.004, -0.02, 0.27, 0, LIT, true); } { const g = j.sub(0, 0, PI); for (const x of [-0.36, -0.12, 0.36]) g.plate(0.1, 0.13, 0.004, x, 0.4, 0, LIT, true); }
  f.cyl(0.475, 0.49, 0.014, 12, DX, 0, DZ, STEEL); f.cup(0.445, 0.445, 0.012, 12, DX, 0.014, DZ, 0x24242a); j.add(new THREE.CircleGeometry(0.235, 10), 0, 0.605, zf + 0.039, 0x24242a); for (let k = 0; k < 4; k++) { const a = 0.7 + (k * PI) / 2; blob(f, DX + Math.sin(a) * 0.315, DZ + Math.cos(a) * 0.315, 0.05, OLIVE); } { const x = 0.52, z = 0.12; f.box(0.1, 0.08, 0.1, x, 0, z, DARK); f.box(0.03, 0.4, 0.03, x, 0.05, z, STEEL); f.tube([x, 0.455, z], [0.22, 0.49, 0.22], 0.016, STEEL, false, 3); f.tube([0.22, 0.49, 0.22], [0.02, 0.45, 0.37], 0.016, STEEL, false, 3); f.box(0.09, 0.04, 0.09, -0.01, 0.42, 0.392, TEAM_A); }
  { const g = f.sub(0.74, 0); g.box(0.26, 0.5, 0.24, 0, 0, -0.76, wood); g.plate(0.2, 0.34, 0.006, 0, 0.13, -0.64, CREAM); g.plate(0.06, 0.3, 0.012, 0, 0.14, -0.636, tubes[0], 'neon'); g.add(new THREE.BoxGeometry(0.16, 0.012, 0.61), 0, 0.07, -0.32, C.wood, false, 0, 0.21); } blob(f, 0.7, -0.09, 0.05, OLIVE); blob(f, 0.78, 0.0, 0.05, OLIVE);
  { const g = f.sub(-0.77, 0.66); g.box(0.16, 0.012, 0.16, 0, 0.09, 0, CREAM); blob(g, 0, -0.17, 0.05, OLIVE); blob(g, 0, 0.17, 0.05, OLIVE); } f.cyl(0.07, 0.08, 0.34, 6, -0.78, 0, 0.2, CREAM); f.cone(0.09, 0.08, 6, -0.78, 0.34, 0.2, TEAM_A);
  { const g = f.sub(0.64, 0.72, 0.12); for (const s of [-1, 1]) { g.box(0.03, 0.16, 0.03, s * 0.24, 0, 0, C.darkwood); g.ball(0.1, s * 0.24, 0.24, 0, LEAF); } g.box(0.34, 0.03, 0.09, 0, 0.12, 0, TEAM_A); } f.box(0.012, 0.88, 0.012, -0.94, 0, -0.14, 0xe4e2da); f.box(0.24, 0.14, 0.006, -0.813, 0.73, -0.14, TEAM_FLAG); f.box(0.44, 0.08, 0.05, -0.62, 0, 0.955, 0x6f9450); f.box(0.17, 0.2, 0.05, -0.84, 0, -0.29, WHITE);
}

// ---------- Âge futuriste : la pieuvre ----------

const OZ = -0.24, OCTO = [0xe07a5c, 0x8a76c6, 0x3f9a9a];
/** Bras de pieuvre le long de la courbe qui passe par `pts`, de plus en plus fin ; le dessous est clair, avec ses ventouses */
function arm(f: Lean, pts: V3[], r0: number, r1: number, c: number, pale: number, n: number, seg: number, suck = true) {
  const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), up0 = new THREE.Vector3(0, 1, 0), rings: THREE.Vector3[][] = [], mids: [THREE.Vector3, THREE.Vector3, number][] = []; let side = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, P = cv.getPoint(t), d = cv.getTangent(t), s = new THREE.Vector3().crossVectors(d, up0); if (s.lengthSq() > 0.02) side = s.normalize().multiplyScalar(side.lengthSq() && s.dot(side) < 0 ? -1 : 1); const N = new THREE.Vector3().crossVectors(side, d).normalize(), r = r0 + (r1 - r0) * t; mids.push([P, N, r]);
    rings.push(Array.from({ length: seg }, (_, k) => { const a = ((k + 0.5) / seg) * PI * 2; return P.clone().addScaledVector(side, Math.sin(a) * r).addScaledVector(N, Math.cos(a) * r); })); }
  const v3 = (q: THREE.Vector3): V3 => [q.x, q.y, q.z], low = Math.floor((seg - 1) / 2);
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const e = (k + 1) % seg; facet(f, [v3(rings[i][k]), v3(rings[i][e]), v3(rings[i + 1][e]), v3(rings[i + 1][k])], k === low ? pale : c); }
  facet(f, rings[n].map(v3), c); if (suck) for (let i = 1; i < n; i++) { const [P, N, r] = mids[i], q = N.clone().negate(); boss(f, [P.x + q.x * r * 0.87, P.y + q.y * r * 0.87, P.z + q.z * r * 0.87], q, r * 0.42, 6, WHITE); }
}
/** Les huit bras : l'angle de l'épaule (0 vers la façade), puis les points par où il passe ; le bout tient quelque chose */
const ARMS: [number, V3[]][] = [
  [0.5, [[0.25, 0.14, 0.24], [0.33, 0.05, 0.4], [0.4, 0.12, 0.54], [0.44, 0.225, 0.6]]],
  [-0.5, [[-0.25, 0.14, 0.24], [-0.34, 0.05, 0.36], [-0.44, 0.1, 0.46], [-0.5, 0.2, 0.53]]],
  [1.2, [[0.54, 0.22, -0.06], [0.7, 0.2, 0.0], [0.79, 0.34, 0.06], [0.76, 0.5, 0.08]]],
  [-1.2, [[-0.52, 0.26, -0.06], [-0.68, 0.3, 0.02], [-0.8, 0.46, 0.06], [-0.76, 0.56, 0.16]]],
  [1.95, [[0.56, 0.18, -0.38], [0.72, 0.06, -0.44], [0.84, 0.12, -0.48], [0.88, 0.25, -0.46]]],
  [2.65, [[0.3, 0.18, -0.68], [0.36, 0.06, -0.82], [0.44, 0.1, -0.9], [0.45, 0.25, -0.9]]],
  [-1.95, [[-0.54, 0.18, -0.38], [-0.68, 0.09, -0.42], [-0.76, 0.2, -0.46], [-0.78, 0.155, -0.54]]],
  [-2.65, [[-0.26, 0.18, -0.68], [-0.33, 0.05, -0.82], [-0.42, 0.06, -0.88], [-0.52, 0.14, -0.87]]],
];
const shoulder = (a: number): V3 => [Math.sin(a) * 0.3, 0.34, OZ + Math.cos(a) * 0.3];
/** Le manteau de la pieuvre : le bourrelet au-dessus du bar, la grosse tête penchée en arrière */
function mantle(f: Lean, c: number, detail: number, seg: number) {
  f.cyl(0.33, 0.43, 0.13, seg, 0, 0.3, OZ, c); f.cyl(0.3, 0.33, 0.14, seg, 0, 0.43, OZ, c); f.ball(0.4, 0, 0.74, OZ - 0.05, c, false, 1, 1, 1.02, detail);
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN5[v], S = still(K), c = OCTO[v], pale = 0xf4dcc8, sw = K.swing ?? K.sway;
  f.box(1.86, 0.006, 0.56, 0, -0.009, 0.67, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.4, T.neon, 'neon'); for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) strip(f, x, 0.67, 0.005, 0.54, dk(T.ground, 0.88));
  f.cyl(0.58, 0.61, 0.024, 20, 0, 0, OZ, T.paint); f.wall(0.612, 0.612, 0.008, 20, 0, 0.004, OZ, T.neon, 'neon');
  // le bar rond, vitré, éclairé, sous la pieuvre ; le comptoir et ses tabourets devant
  f.wall(0.36, 0.36, 0.28, 16, 0, 0.024, OZ, T.hull); for (let k = 0; k < 16; k++) { if (k === 0) continue; const a = (k * PI) / 8, g = f.sub(Math.sin(a) * 0.356, OZ + Math.cos(a) * 0.356, a); g.plate(0.115, 0.15, 0.006, 0, 0.11, 0, (k * 5 + v) % 7 ? LIT : 0x7ac0d0, true); if (k % 2) g.plate(0.02, 0.07, 0.004, 0.02, 0.11, 0.005, [0xe85a4a, 0x5ab06a, 0xf2c24a][k % 3]); } f.wall(0.376, 0.376, 0.016, 16, 0, 0.09, OZ, T.joint); f.wall(0.378, 0.378, 0.006, 16, 0, 0.095, OZ, T.neon, 'neon');
  { const g = f.sub(0, OZ + 0.36); g.box(0.19, 0.25, 0.06, 0, 0.0, 0.01, T.joint); g.add(archway(0.075, 0.14), 0, 0.024, 0.042, 0xffe6b0, true); g.plate(0.004, 0.2, 0.004, 0, 0.024, 0.042, T.joint); for (const s of [-1, 1]) g.plate(0.012, 0.16, 0.008, s * 0.086, 0.024, 0.04, T.neon, 'neon'); g.box(0.2, 0.012, 0.16, 0, 0.006, 0.13, T.joint); }
  mantle(f, c, 2, 14);
  // la figure : les gros yeux, les paupières, le sourire, le nœud papillon ; les hublots de l'étage, les taches
  for (const s of [-1, 1]) { const g = f.sub(s * 0.165, OZ + 0.31, s * 0.32); g.ball(0.1, 0, 0.62, 0, c, false, 1, 1, 0.8, 1); g.ball(0.078, 0, 0.625, 0.042, WHITE, false, 1, 1, 0.7, 1); g.add(new THREE.CircleGeometry(0.046, 12), 0, 0.615, 0.099, T.neon, 'neon'); g.box(0.07, 0.022, 0.006, 0, 0.604, 0.1, DARK); g.box(0.17, 0.034, 0.1, 0, 0.678, 0.03, c, false, -s * 0.16); }
  { const g = f.sub(0, OZ + 0.31); g.add(new THREE.TorusGeometry(0.06, 0.007, 4, 8, PI).rotateZ(PI), 0, 0.52, 0.025, DARK); for (const s of [-1, 1]) facet(g, s > 0 ? [[0, 0.385, 0.13], [0.13, 0.33, 0.13], [0.13, 0.45, 0.13], [0, 0.4, 0.13]] : [[0, 0.4, 0.13], [-0.13, 0.45, 0.13], [-0.13, 0.33, 0.13], [0, 0.385, 0.13]], TEAM_A); g.box(0.044, 0.05, 0.03, 0, 0.368, 0.125, TEAM_A); g.box(0.24, 0.02, 0.05, 0, 0.36, 0.1, c); }
  const spot = (a: number, h: number, r: number, lit: number | null) => { const n = new THREE.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)), at: V3 = [n.x * 0.392, 0.74 + n.y * 0.392, OZ - 0.05 + n.z * 0.4]; if (lit === null) { boss(f, at, n, r, 7, dk(c, 0.82), false, 0.008); return; } const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); f.add(new THREE.CylinderGeometry(r * 1.25, r * 1.35, 0.04, 10).applyQuaternion(q), at[0], at[1], at[2], T.joint); boss(f, at, n, r, 10, lit, true, 0.022); };
  for (const [k, a] of [1.25, 1.95, 2.65, -1.25, -1.95, -2.65].entries()) spot(a, 0.12, 0.05, k % 3 === 1 ? 0x7ac0d0 : LIT); for (const [a, h, r] of [[0.2, 0.95, 0.06], [-0.9, 0.75, 0.045], [1.1, 0.8, 0.04], [2.4, 0.75, 0.055], [-2.2, 0.85, 0.05], [-0.25, 0.7, 0.03], [3.1, 0.35, 0.045]]) spot(a, h, r, null);
  for (const [a, pts] of ARMS) arm(f, [shoulder(a), ...pts], 0.085, 0.024, c, pale, 8, 6);
  // 1. le plateau servi à table
  { const g = f.sub(0.47, 0.64); g.cyl(0.085, 0.07, 0.01, 10, 0, 0.24, 0, STEEL); for (const [x, z, k] of [[-0.03, 0.02, 0xf48aa8], [0.035, 0.01, 0x9ad8a0], [0, -0.04, 0xf2c24a]]) { g.cyl(0.016, 0.011, 0.042, 7, x, 0.25, z, k); g.ball(0.013, x, 0.296, z, WHITE); }
    const t = f.sub(0.62, 0.74); t.cyl(0.1, 0.1, 0.01, 10, 0, 0.09, 0, T.hull); t.wall(0.101, 0.101, 0.005, 10, 0, 0.0925, 0, T.neon, 'neon'); t.cyl(0.012, 0.03, 0.09, 6, 0, 0, 0, T.joint); for (const [x, z, a] of [[0.16, 0.04, -PI / 2 - 0.2], [-0.02, 0.17, PI]]) { t.cyl(0.034, 0.02, 0.05, 7, x, 0, z, T.joint); trooper(S, t, x, z, a, { sit: true, y: 0.05, L: [-0.04, 0.15, 0.06], R: a === PI ? [0.05, 0.22, 0.03] : [0.03, 0.115, 0.07] }); } }
  // 2. le bras de fer contre le champion, et ses supporters
  { const g = f.sub(-0.52, 0.56, -0.12); g.box(0.16, 0.1, 0.13, 0, 0, 0.02, T.hull); g.box(0.162, 0.008, 0.132, 0, 0.086, 0.02, T.neon, 'neon'); const n = trooper(S, g, 0.015, 0.145, PI, { L: [0.0, 0.18, 0.1], R: [0.035, 0.165, 0.1], bald: true, beret: false }); n.box(0.09, 0.03, 0.05, 0, 0.105, 0, SUITD); g.ball(0.02, -0.01, 0.185, 0.03, 0xe8b894);
    for (const [x, z, a, h] of [[-0.18, 0.1, 1.9, 1], [-0.16, 0.24, 2.4, 0], [0.19, 0.2, -2.3, 1]]) trooper(S, g, x, z, a, h ? { L: [-0.05, 0.24, 0.02], R: [0.05, 0.24, 0.02] } : { L: [-0.02, 0.155, 0.05], R: [0.02, 0.155, 0.05] }); }
  // 3. le shaker, secoué tout en haut
  { const pv = f.w(0.76, 0.5, 0.08), g = f.on(sw(pv, [1, 0, 0], 0.5, 1.6), pv); g.cyl(0.05, 0.036, 0.1, 9, 0.76, 0.5, 0.08, STEEL); g.cyl(0.026, 0.05, 0.034, 9, 0.76, 0.6, 0.08, STEEL); g.cyl(0.02, 0.024, 0.024, 8, 0.76, 0.634, 0.08, GOLD); g.wall(0.047, 0.046, 0.012, 9, 0.76, 0.56, 0.08, TEAM_A); }
  // 4. la balançoire, et celui qui voulait descendre
  { const x = -0.76, y = 0.56, z = 0.17, pv = f.w(x, y, z), g = f.on(sw(pv, [1, 0, 0], 0.32, 0.45), pv); for (const s of [-1, 1]) g.tube([x + s * 0.012, y, z], [x + s * 0.05, 0.135, z], 0.0035, CREAM, false, 4); g.box(0.12, 0.01, 0.06, x, 0.128, z, C.wood); trooper(S, g, x, z - 0.005, 0, { sit: true, y: 0.138, L: [-0.048, 0.24, 0.012], R: [0.048, 0.24, 0.012] }); }
  // 5 et 6. le hamac tenu à deux bras, le dormeur
  { const A: V3 = [0.88, 0.26, -0.46], B: V3 = [0.45, 0.26, -0.9], g = f.sub((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, Math.atan2(-(A[2] - B[2]), A[0] - B[0])), L = Math.hypot(A[0] - B[0], A[2] - B[2]) / 2, q = (t: number): V3 => [t * L * 0.66, 0.12 + t * t * 0.07, 0]; for (let k = 0; k < 4; k++) { const a = q(-1 + k * 0.5), b = q(-0.5 + k * 0.5); for (const s of [1, -1]) facet(g, [[a[0], a[1], s * 0.055], [b[0], b[1], s * 0.055], [b[0], b[1], -s * 0.055], [a[0], a[1], -s * 0.055]], TEAM_A); } for (const s of [-1, 1]) for (const e of [-1, 1]) g.tube([s * L * 0.66, 0.19, e * 0.055], [s * L * 0.97, 0.25, 0], 0.0035, CREAM, false, 3); lying(g, -0.02, 0.13, 0, 0, SUIT); }
  // 7. la plonge : la bassine, la mousse, la pile d'assiettes
  { const g = f.sub(-0.79, -0.56); g.cup(0.105, 0.085, 0.09, 12, 0, 0, 0, T.hull); for (let k = 0; k < 7; k++) g.ball(0.024 + H(k, 3) * 0.014, Math.sin(k * 0.9) * 0.062, 0.094, Math.cos(k * 0.9) * 0.062, WHITE); for (let k = 0; k < 6; k++) g.cyl(0.042, 0.03, 0.009, 9, 0.02, k * 0.0095, -0.18, k % 3 ? WHITE : TEAM_A); g.cyl(0.036, 0.03, 0.008, 9, 0.02, 0.118, 0.02, WHITE); }
  // 8. la caresse au chien de garde
  hound(f, -0.58, -0.88, PI - 0.1, 0xb07a48); f.cyl(0.03, 0.036, 0.018, 8, -0.7, 0, -0.9, TEAM_A);
  // la lisière : le drapeau, les bornes, le massif, un arbre
  f.cyl(0.05, 0.075, 0.03, 9, 0, 1.12, OZ - 0.05, T.joint); f.cyl(0.007, 0.009, 0.26, 6, 0, 1.14, OZ - 0.05, T.hull); f.ball(0.015, 0, 1.41, OZ - 0.05, T.neon, 'neon'); f.box(0.24, 0.14, 0.005, 0.127, 1.25, OZ - 0.05, TEAM_FLAG);
  for (const x of [-0.9, 0.9]) { f.cyl(0.02, 0.026, 0.2, 7, x, 0, 0.46, T.hull); f.wall(0.021, 0.021, 0.03, 7, x, 0.15, 0.46, T.neon, 'neon'); f.ball(0.024, x, 0.2, 0.46, T.joint, false, 1, 0.5, 1); }
  f.box(0.34, 0.05, 0.07, 0, 0, 0.92, T.hull); f.box(0.342, 0.008, 0.072, 0, 0.034, 0.92, T.neon, 'neon'); for (let k = 0; k < 4; k++) f.ball(0.036, -0.12 + k * 0.08, 0.066, 0.92, [0x6aa85a, 0x7ab868][k % 2], false, 1, 0.8, 1); tree(f, 0.9, -0.12, 0.6, 0x7ab868);
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN5[v], c = OCTO[v];
  f.box(1.86, 0.006, 0.56, 0, -0.009, 0.67, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.4, T.neon, 'neon'); f.cyl(0.58, 0.61, 0.024, 10, 0, 0, OZ, T.paint); f.wall(0.36, 0.36, 0.28, 10, 0, 0.024, OZ, LIT, true); f.plate(0.16, 0.22, 0.02, 0, 0.02, OZ + 0.36, 0xffe6b0, true); mantle(f, c, 1, 8);
  for (const s of [-1, 1]) { const g = f.sub(s * 0.165, OZ + 0.31, s * 0.32); g.ball(0.095, 0, 0.625, 0.02, WHITE); g.plate(0.08, 0.08, 0.01, 0, 0.575, 0.094, T.neon, 'neon'); g.box(0.17, 0.05, 0.12, 0, 0.67, 0.03, c); } f.box(0.26, 0.09, 0.03, 0, 0.345, OZ + 0.44, TEAM_A);
  for (const [a, pts] of ARMS) arm(f, [shoulder(a), ...pts], 0.085, 0.03, c, c, 4, 4, false);
  f.box(0.13, 0.05, 0.13, 0.47, 0.24, 0.64, STEEL); f.box(0.18, 0.1, 0.18, 0.62, 0, 0.74, T.hull); blob(f, 0.78, 0.78, 0.05, SUIT); blob(f, 0.6, 0.91, 0.05, SUIT); f.box(0.16, 0.1, 0.13, -0.52, 0, 0.58, T.hull); for (const [x, z] of [[-0.52, 0.7], [-0.7, 0.66], [-0.36, 0.78]]) blob(f, x, z, 0.05, SUIT);
  { const g = f.sub(0.665, -0.68, -0.8); g.box(0.42, 0.04, 0.1, 0, 0.13, 0, TEAM_A); g.box(0.2, 0.03, 0.07, 0, 0.17, 0, SUIT); } f.cyl(0.105, 0.085, 0.11, 7, -0.79, 0, -0.56, WHITE); f.box(0.014, 0.28, 0.014, 0, 1.12, OZ - 0.05, T.hull); f.box(0.24, 0.14, 0.006, 0.127, 1.25, OZ - 0.05, TEAM_FLAG); f.box(0.34, 0.08, 0.07, 0, 0, 0.92, 0x6aa85a);
}

/** Le foyer du soldat, âges 4 et 5, et sa version de loin si le kit la prend */
export function soldierClubModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  if (age >= 5) age5(p, K, vv); else age4(p, K, vv);
  if (K.far) (age >= 5 ? far5 : far4)(K.far(), vv);
}
