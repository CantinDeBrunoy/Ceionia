import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk, barrel, blob, garland } from './maquette';
import { folk, type FolkO } from './barber';
import { mark, tree, lampPost, hound } from './police';
import { limb, up } from './fire';
import { dirt, lying, still, tuft } from './health';
import { tilted, wheel } from './stable';
import { facet, mast, soldier, trooper, OLIVE, OLIVED, CREAM, WHITE, LIT, GOLD, STEEL, DARK, SUIT, TOWN5 } from './garrison';
import { hauler, poilu, droid } from './infirmary';
import { TEAM_A, TEAM_B, TEAM_EMBLEM, TEAM_FLAG, team } from './teamPaint';

/**
 * La forge du front (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8c, 24 déc. 2026), âges 3 à 5, de -1 à 1,
 * façade vers +z. Elle a de quoi armer un régiment, et elle sert à tout autre chose.
 * - Âge industriel, le marteau et la noix : le plus gros marteau-pilon du front casse des noix. La garnison fait la queue avec
 *   les siennes (une noix de coco, un œuf), l'écureuil ferme la marche. Le noyer est à côté, le gâteau sur la table, et le
 *   canon à réparer attend sous les toiles d'araignée.
 * - Époque moderne, le char rose : on a livré la mauvaise peinture. Le pot géant se vide sur le char, qui a déjà des cils, des
 *   fleurs et un nœud au canon. Le général s'évanouit.
 * - Âge futuriste, le couteau suisse : l'atelier est un couteau suisse géant, et c'est lui qui s'inaugure. Les ciseaux coupent
 *   le ruban, le tire-bouchon ouvre la bouteille, un œil énorme surveille derrière la loupe, et le discours n'en finit pas.
 */
const RED = 0xd23c34, NUT = 0xb98a52, BRICK = 0xa8563c;
const poly = (pts: [number, number][]) => new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
/** Plaque découpée dans le plan x-y, épaisse de `d` */
const cut = (s: THREE.Shape, d: number, seg = 5) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -d / 2);

// ---------- Âge industriel : le marteau et la noix ----------

const HX = -0.04, HZ = -0.3;
/** Le bâti du marteau-pilon : les deux jambes de fonte en arche, l'entablement, le cylindre à vapeur et ses cercles */
function pilon(g: Lean, c: number, seg: number) {
  const s = new THREE.Shape(); s.moveTo(-0.47, 0); s.lineTo(-0.27, 0); s.lineTo(-0.155, 0.6); s.quadraticCurveTo(-0.13, 0.78, 0, 0.78); s.quadraticCurveTo(0.13, 0.78, 0.155, 0.6); s.lineTo(0.27, 0); s.lineTo(0.47, 0); s.quadraticCurveTo(0.27, 0.4, 0.24, 0.86); s.lineTo(-0.24, 0.86); s.quadraticCurveTo(-0.27, 0.4, -0.47, 0);
  g.add(cut(s, 0.2, seg), 0, 0.03, 0, c); for (const q of [-1, 1]) g.box(0.27, 0.05, 0.3, q * 0.375, 0, 0, dk(c, 0.72)); g.box(0.54, 0.04, 0.26, 0, 0.88, 0, dk(c, 0.8));
  g.cup(0.135, 0.145, 0.3, seg * 2 + 2, 0, 0.92, 0, c); g.cup(0.16, 0.16, 0.035, seg * 2 + 2, 0, 1.22, 0, dk(c, 0.8)); g.cone(0.07, 0.05, 8, 0, 1.255, 0, GOLD); for (const y of [0.95, 1.16]) g.wall(0.15, 0.15, 0.022, seg * 2 + 2, 0, y, 0, GOLD);
  g.box(0.44, 0.08, 0.36, 0, 0, 0, dk(c, 0.62)); g.box(0.27, 0.1, 0.24, 0, 0.08, 0, 0x565c66);
}
/** La tête du marteau et sa tige, au plus bas */
function ram(g: Lean) { g.box(0.24, 0.16, 0.2, 0, 0.245, 0, 0x7c8490); g.box(0.25, 0.03, 0.21, 0, 0.245, 0, 0xaab2bc); g.box(0.14, 0.06, 0.14, 0, 0.405, 0, 0x5c626c); g.cyl(0.032, 0.032, 0.45, 8, 0, 0.46, 0, STEEL); }
/** Écureuil assis, sa noix dans les pattes, tourné vers +z local */
function squirrel(f: Lean, x: number, y: number, z: number, ry: number, k = 1.5, nut = true) {
  const g = up(f, y).sub(x, z, ry, k), c = 0xc0622a; g.ball(0.019, 0, 0.022, 0, c, false, 0.85, 1.2, 0.95); g.ball(0.014, 0, 0.053, 0.006, c); g.box(0.012, 0.018, 0.006, 0, 0.012, 0.016, 0xf4e0c4); for (const s of [-1, 1]) g.box(0.005, 0.012, 0.004, s * 0.008, 0.062, 0.004, dk(c, 0.7));
  g.tube([0, 0.008, -0.014], [0, 0.05, -0.034], 0.011, dk(c, 0.9), false, 5); g.ball(0.018, 0, 0.066, -0.03, dk(c, 1.12), false, 0.8, 1.1, 1); if (nut) g.ball(0.01, 0, 0.034, 0.022, NUT);
}
/** Noix semées à plat ou en tas dans un cercle de rayon `r` */
function nuts(f: Lean, x: number, y: number, z: number, r: number, n: number, s: number, seed: number, c = NUT) { for (let k = 0; k < n; k++) { const a = H(k, seed) * 6.3, d = Math.sqrt(H(k, seed + 1)) * r; f.ball(s, x + Math.cos(a) * d, y + s * 0.8, z + Math.sin(a) * d, dk(c, 0.86 + H(k, seed + 2) * 0.28)); } }
/** Demi-coques de noix en tas : `h` de haut */
function shellsHeap(f: Lean, x: number, z: number, r: number, h: number, n: number) {
  f.cup(r * 0.3, r, h * 0.85, 8, x, 0, z, dk(NUT, 0.72)); for (let k = 0; k < n; k++) { const a = k * 2.4, t = (k + 0.5) / n, d = r * (1 - t) * 1.05; f.add(new THREE.SphereGeometry(0.021, 5, 2, 0, PI * 2, 0, PI / 2), x + Math.cos(a) * d, h * 0.86 * t + 0.004, z + Math.sin(a) * d, dk(NUT, 0.8 + H(k, 51) * 0.4), false, (H(k, 52) - 0.5) * 1.6, (H(k, 53) - 0.5) * 1.6); }
}
const IRONS = [0x4a6a60, 0x4c5a78, 0x84463a], ROOF3 = [0x5a6068, 0x6a4a40, 0x4a5c56];
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), c = IRONS[v], g = f.sub(HX, HZ);
  for (const [x, z, r] of [[-0.05, 0.1, 0.24], [0.2, 0.44, 0.24], [-0.45, 0.3, 0.2], [0.66, 0.3, 0.22], [-0.68, 0.66, 0.2], [0.5, 0.0, 0.18], [0.1, 0.78, 0.2]]) dirt(f, x, z, r); for (let k = 0; k < 11; k++) tuft(f, -0.95 + H(k, 61) * 1.9, (k % 3 ? 0.84 : -0.96) + H(k, 62) * 0.12, k);
  // le marteau-pilon : ses rivets, ses rails, la noix sur son coussin de velours, la tête qui s'abat
  pilon(g, c, 5); for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) { const y = 0.14 + k * 0.18, t = y / 0.86, x = 0.47 - 0.4 * t + 0.17 * t * t; g.box(0.016, 0.016, 0.006, s * (x - 0.028), y, 0.102, dk(c, 1.3)); } g.box(0.018, 0.5, 0.05, s * 0.136, 0.18, 0, STEEL); }
  g.box(0.17, 0.12, 0.012, 0, 0.955, 0.146, GOLD); g.box(0.15, 0.1, 0.012, 0, 0.965, 0.15, TEAM_EMBLEM);
  g.box(0.085, 0.022, 0.085, 0, 0.18, 0.075, RED); for (const s of [-1, 1]) for (const d of [-1, 1]) g.box(0.014, 0.014, 0.014, s * 0.044, 0.182, 0.075 + d * 0.044, GOLD); g.ball(0.022, 0, 0.22, 0.085, NUT, false, 1.15, 0.95, 1);
  if (K.fan) K.fan((q) => ram(g.on(q, [0, 0, 0])), [0, 0, 0], [0, 1, 0], 0, 0.28, 0, 0.24); else ram(g);
  // le mécanicien sur sa passerelle, au levier, et le lieutenant qui mesure la noix au pied à coulisse
  { const h = f.sub(-0.62, -0.1); h.box(0.2, 0.014, 0.18, 0, 0.17, 0, C.wood); for (const s of [-1, 1]) for (const d of [-1, 1]) h.box(0.014, 0.17, 0.014, s * 0.085, 0, d * 0.075, IRON); for (let k = 0; k < 3; k++) h.box(0.09, 0.012, 0.04, 0, k * 0.055, 0.12 + (2 - k) * 0.035, C.darkwood); h.box(0.2, 0.008, 0.008, 0, 0.3, -0.085, IRON); for (const s of [-1, 1]) h.box(0.008, 0.13, 0.008, s * 0.09, 0.18, -0.085, IRON);
    folk(K, h, -0.02, 0, PI / 2 - 0.25, 0x5a4a40, { y: 0.184, apron: 0x7a5236, hat: 'cap', hatColor: 0x2a2a30, beard: [0xc8602a, 0.01, 0.036], L: [-0.03, 0.3, 0.05], R: [0.03, 0.31, 0.06], work: { s: 1, amp: 0.22, freq: 0.28, tool: (q, m) => { q.tube([m[0], m[1] - 0.12, m[2] + 0.02], [m[0], m[1] + 0.05, m[2]], 0.007, IRON, false, 4); q.ball(0.014, m[0], m[1] + 0.055, m[2], RED); } } }); }
  // la chaufferie de brique : ses deux gueules de feu, sa cheminée, le tuyau de vapeur, le tas de charbon et le chauffeur
  { const h = f.sub(-0.64, -0.66), W = 0.52, D = 0.4; h.box(W, 0.32, D, 0, 0, 0, BRICK); h.box(W + 0.03, 0.04, D + 0.03, 0, 0, 0, 0x9a9690); for (let k = 0; k < 14; k++) h.plate(0.05, 0.022, 0.004, -0.22 + H(k, 63) * 0.44, 0.06 + Math.floor(H(k, 64) * 9) * 0.027, D / 2, dk(BRICK, 0.8 + H(k, 65) * 0.4)); h.gable(W + 0.08, 0.15, D + 0.1, 0, 0.32, 0, ROOF3[v]); h.box(W + 0.09, 0.016, 0.03, 0, 0.462, 0, dk(ROOF3[v], 0.75));
    for (const x of [-0.12, 0.12]) { h.plate(0.16, 0.2, 0.01, x, 0.03, D / 2, 0x8a8680); h.plate(0.12, 0.15, 0.008, x, 0.04, D / 2 + 0.006, 0xff9a3a, true); for (let k = 0; k < 3; k++) h.plate(0.008, 0.15, 0.004, x - 0.03 + k * 0.03, 0.04, D / 2 + 0.013, IRON); } const r = h.sub(W / 2, 0, PI / 2); r.plate(0.1, 0.13, 0.006, 0, 0.14, 0, LIT, true); r.plate(0.12, 0.014, 0.01, 0, 0.126, 0, 0x9a9690);
    h.box(0.13, 0.95, 0.13, -0.16, 0.2, -0.1, dk(BRICK, 0.92)); h.box(0.17, 0.04, 0.17, -0.16, 1.1, -0.1, dk(BRICK, 0.7)); for (const y of [0.62, 0.86]) h.box(0.136, 0.016, 0.136, -0.16, y, -0.1, IRON); K.smoke(h.X(-0.16, -0.1), 1.16, h.Z(-0.16, -0.1), 2); }
  { const P: V3[] = [[-0.5, 0.4, -0.6], [-0.5, 1.08, -0.6], [-0.36, 1.12, -0.42], [-0.17, 1.1, -0.32]]; for (let k = 0; k < 3; k++) f.tube(P[k], P[k + 1], 0.026, 0xc8743a, false, 7); for (const y of [0.6, 0.9]) f.wall(0.033, 0.033, 0.02, 7, -0.5, y, -0.6, GOLD); K.smoke(0.08, 1.22, HZ, 0); }
  { const h = f.sub(-0.86, -0.3); for (let k = 0; k < 6; k++) h.add(new THREE.IcosahedronGeometry(0.045 - k * 0.003, 0), (k % 3) * 0.05 - 0.05, 0.02 + (k > 2 ? 0.035 : 0), Math.floor(k / 3) * 0.02 - 0.03, 0x2c2c34, false, k, k * 2); folk(K, h, 0.05, 0.12, PI - 0.4, 0x6a6a74, { apron: 0x4a3a30, hair: 0x2a2a2e, L: [-0.03, 0.09, 0.05], R: [0.03, 0.12, 0.05], work: { s: 1, amp: 0.3, freq: 0.6, tool: (q, m) => { q.tube([m[0], m[1] + 0.03, m[2] - 0.03], [m[0] - 0.02, m[1] - 0.09, m[2] + 0.06], 0.005, C.wood, false, 3); q.box(0.04, 0.008, 0.04, m[0] - 0.02, m[1] - 0.1, m[2] + 0.075, IRON); } } }); }

  // la queue : la noix qu'on pose, le panier, la noix de coco, l'œuf, le boulet, et l'écureuil avec la sienne
  { const Q: [number, number, number][] = [[-0.03, 0.03, PI], [0.0, 0.17, PI + 0.15], [0.07, 0.3, PI + 0.4], [0.17, 0.42, PI + 0.7], [0.3, 0.5, PI + 1.1]];
    Q.forEach(([x, z, a], k) => { const lo = k === 4, m: V3 = [0, lo ? 0.075 : 0.125, 0.058], o: FolkO = { hair: undefined, legs: k % 2 ? 0xb03a34 : 0xd8d0bc, L: [-0.026, m[1] - 0.004, 0.046], R: [0.026, m[1] - 0.004, 0.046], ...(k === 0 ? { L: [-0.045, 0.08, 0.02] as V3, R: [0.02, 0.2, 0.07] as V3 } : {}) }, h = poilu(k === 2 ? K : S, f, x, z, a, k === 2 ? { ...o, look: { amp: 0.5, freq: 0.3 } } : o);
      if (k === 0) h.ball(0.013, 0.02, 0.216, 0.074, NUT); if (k === 1) { h.wall(0.036, 0.026, 0.03, 8, 0, 0.1, 0.06, 0xd0a45a); nuts(h, 0, 0.12, 0.06, 0.022, 5, 0.011, 66); } if (k === 2) { h.ball(0.032, ...m, 0x6a4a30, false, 1, 1.1, 1); for (const s of [-1, 1]) h.box(0.006, 0.006, 0.006, s * 0.008, m[1] + 0.012, 0.09, DARK); } if (k === 3) h.ball(0.026, ...m, 0xfaf2e0, false, 0.9, 1.25, 0.9, 1); if (k === 4) h.ball(0.036, m[0], m[1] - 0.01, m[2], 0x3a3e46, false, 1, 1, 1, 1); });
    squirrel(f, 0.44, 0, 0.55, PI + 1.3, 1.7); squirrel(f, HX + 0.18, 0.95, HZ + 0.06, 0.5, 1.4); squirrel(f, -0.3, 0, 0.62, -1.2, 1.4); }
  // les coques : le tas, celui qui les pellette, la brouette
  shellsHeap(f, -0.42, 0.26, 0.15, 0.15, 13); nuts(f, -0.36, 0, 0.3, 0.24, 6, 0.012, 67);
  { const h = f.sub(-0.64, 0.24, 0.3); h.box(0.12, 0.05, 0.09, 0, 0.05, 0, C.wood); h.box(0.1, 0.02, 0.07, 0, 0.095, 0, dk(NUT, 0.8)); wheel(h, 0.085, 0.032, 0, 0.03, C.darkwood, 2); for (const s of [-1, 1]) { h.tube([-0.05, 0.06, s * 0.035], [-0.15, 0.08, s * 0.04], 0.005, C.darkwood, false, 4); h.box(0.01, 0.05, 0.01, -0.045, 0, s * 0.035, C.darkwood); } nuts(h, 0, 0.1, 0, 0.04, 4, 0.016, 68); }
  poilu(K, f, -0.5, 0.42, PI - 0.6, { body: 0xe8dcc0, L: [-0.03, 0.09, 0.05], R: [0.03, 0.12, 0.05], work: { s: 1, amp: 0.35, freq: 0.7, phase: 1, tool: (q, m) => { q.tube([m[0], m[1] + 0.03, m[2] - 0.03], [m[0] - 0.02, m[1] - 0.08, m[2] + 0.06], 0.005, C.wood, false, 3); q.box(0.045, 0.008, 0.04, m[0] - 0.02, m[1] - 0.09, m[2] + 0.075, STEEL); } } });

  // le noyer : celui qui gaule, la toile étendue, la noix reçue sur la tête
  { const h = f.sub(0.7, -0.52); limb(h, [0, 0, 0], [0.02, 0.36, 0], 0.045, 0.028, 0x7a6450, 6); limb(h, [0.02, 0.28, 0], [-0.12, 0.44, 0.04], 0.022, 0.012, 0x7a6450, 5); [[0, 0.52, 0, 0.19], [-0.15, 0.46, 0.05, 0.13], [0.13, 0.45, 0.04, 0.13], [0.02, 0.66, -0.02, 0.13]].forEach(([x, y, z, r], k) => h.add(new THREE.IcosahedronGeometry(r, k ? 0 : 1).scale(1, 0.85, 1), x, y, z, [0x6f9a44, 0x82aa50, 0x628c3e, 0x8cb45a][k], false, k)); for (let k = 0; k < 9; k++) { const a = k * 0.9 - 0.6; h.ball(0.016, Math.sin(a) * 0.19, 0.4 + H(k, 69) * 0.16, 0.06 + Math.cos(a) * 0.13, 0xb8d070); }
    mark(h, 0, 0.18, 0.4, 0.3, CREAM, -0.004, 0.15); nuts(h, 0, 0, 0.2, 0.14, 9, 0.012, 70); poilu(K, h, -0.17, 0.26, PI - 0.6, { L: [-0.02, 0.14, 0.05], R: [0.03, 0.18, 0.05], work: { s: 1, amp: 0.18, freq: 0.9, tool: (q, m) => q.tube([m[0], m[1] - 0.07, m[2] - 0.05], [m[0] - 0.02, m[1] + 0.2, m[2] + 0.12], 0.005, C.wood, false, 3) } });
    { const n = poilu(S, h, 0.14, 0.24, -0.4, { hat: undefined, L: [-0.018, 0.2, 0.01], R: [0.018, 0.2, 0.01] }); n.ball(0.012, 0, 0.215, 0.0, NUT); } h.wall(0.05, 0.038, 0.05, 8, 0.23, 0, 0.1, 0xd0a45a); nuts(h, 0.23, 0.035, 0.1, 0.03, 6, 0.013, 71); }
  // le gâteau aux noix : le cuisinier le coupe, le colonel a déjà sa serviette, un soldat lèche l'assiette
  { const h = f.sub(0.68, 0.22, -0.12); h.box(0.42, 0.014, 0.17, 0, 0.09, 0, WHITE); h.shell('tb', 0.422, 0.035, 0.172, 0, 0.055, 0, dk(WHITE, 0.94)); for (const s of [-1, 1]) h.box(0.02, 0.06, 0.12, s * 0.17, 0, 0, C.darkwood); h.cup(0.07, 0.07, 0.045, 12, -0.03, 0.104, 0, 0xc88a4a); h.cup(0.072, 0.072, 0.014, 12, -0.03, 0.149, 0, 0xfaf0dc); for (let k = 0; k < 7; k++) { const a = k * 0.9; h.ball(0.011, -0.03 + Math.cos(a) * 0.05, 0.168, Math.sin(a) * 0.05, NUT); } h.box(0.05, 0.02, 0.03, 0.12, 0.106, 0.03, 0xc88a4a); h.cyl(0.032, 0.03, 0.004, 9, 0.12, 0.104, 0.03, STEEL); for (const x of [-0.16, 0.18]) h.cyl(0.008, 0.012, 0.045, 6, x, 0.104, -0.03, 0x4a7a4a);
    const k = folk(K, h, -0.04, -0.14, 0, WHITE, { apron: CREAM, beard: [0x4a3426, 0.008, 0.036], L: [-0.03, 0.16, 0.05], R: [0.03, 0.18, 0.06], work: { s: 1, amp: 0.25, freq: 0.7, tool: (q, m) => q.box(0.006, 0.014, 0.07, m[0], m[1] - 0.01, m[2] + 0.035, STEEL) } }); k.cup(0.028, 0.02, 0.05, 7, 0, 0.18, 0, WHITE);
    const b = poilu(S, h, 0.06, 0.15, PI, { sit: true, y: 0.06, body: 0x2c3a5a, legs: RED, hatColor: RED, beard: [0xf0ece0, 0.012, 0.046], L: [-0.05, 0.13, 0.04], R: [0.05, 0.13, 0.04] }); b.plate(0.03, 0.045, 0.005, 0, 0.085, 0.019, WHITE); h.box(0.24, 0.014, 0.07, 0, 0.044, 0.15, C.wood); for (const s of [-1, 1]) h.box(0.014, 0.044, 0.06, s * 0.1, 0, 0.15, C.darkwood); { const e = poilu(S, h, -0.07, 0.15, PI + 0.2, { sit: true, y: 0.06, L: [-0.016, 0.155, 0.032], R: [0.016, 0.155, 0.032] }); e.add(new THREE.CylinderGeometry(0.028, 0.026, 0.004, 9).rotateX(1.2), 0, 0.16, 0.034, WHITE); } }

  // le canon à réparer attend toujours : une roue en moins, des toiles d'araignée, un nid ; l'artilleur dort contre lui
  { const h = f.sub(-0.7, 0.68, 0.45), m = 0x8a7a50; h.add(new THREE.CylinderGeometry(0.03, 0.042, 0.36, 8).rotateZ(-PI / 2 + 0.12), 0.06, 0.13, 0, m); for (const x of [-0.06, 0.05, 0.2]) h.add(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 8).rotateZ(-PI / 2 + 0.12), x, 0.12 + (x + 0.06) * 0.12 - 0.005, 0, dk(m, 0.8)); h.ball(0.02, -0.14, 0.105, 0, dk(m, 0.8)); h.tube([0, 0.09, 0], [-0.26, 0.015, 0], 0.018, C.wood, false, 5); wheel(h, 0.02, 0.085, 0.07, 0.08, C.darkwood, 4); h.box(0.05, 0.075, 0.05, 0.02, 0, -0.06, C.wood); h.tube([0.02, 0.085, -0.06], [0.02, 0.085, 0.07], 0.01, IRON, false, 4);
    for (const [a, b] of [[[0.2, 0.14, 0.02], [0.02, 0.16, 0.075]], [[0.12, 0.13, 0.03], [0.06, 0.02, 0.075]], [[0.16, 0.135, 0.03], [0.1, 0.09, 0.075]], [[0.2, 0.14, 0.02], [0.1, 0.09, 0.075]], [[0.1, 0.09, 0.075], [0.07, 0.15, 0.075]]] as [V3, V3][]) h.tube(a, b, 0.0022, WHITE, false, 3); h.wall(0.04, 0.024, 0.024, 7, 0.1, 0.165, 0, 0xc8a868); h.ball(0.018, 0.1, 0.192, 0, 0x4a6a9a); h.ball(0.012, 0.108, 0.212, 0.01, 0x4a6a9a); h.box(0.012, 0.005, 0.005, 0.12, 0.211, 0.012, GOLD);
    poilu(S, h, 0.0, 0.13, 0.2, { sit: true, y: 0.012, L: [-0.02, 0.06, 0.05], R: [0.02, 0.06, 0.05], legs: 0xb03a34 }); }
  // l'enseigne à la noix, les caisses, le mât, les lanternes, l'arbre
  { const h = f.sub(0.02, 0.86, 0.12); for (const s of [-1, 1]) h.box(0.014, 0.18, 0.014, s * 0.1, 0, 0, C.darkwood); h.box(0.25, 0.13, 0.014, 0, 0.11, 0.004, C.wood); h.box(0.23, 0.11, 0.004, 0, 0.12, 0.012, CREAM); h.add(new THREE.CircleGeometry(0.04, 10).scale(1.1, 0.95, 1), -0.045, 0.175, 0.016, NUT); h.box(0.004, 0.07, 0.003, -0.045, 0.14, 0.017, dk(NUT, 0.6)); h.box(0.07, 0.032, 0.004, 0.055, 0.183, 0.016, IRON, false, -0.3); h.box(0.012, 0.075, 0.004, 0.045, 0.133, 0.015, C.darkwood, false, -0.3); }
  for (const [x, z, y, r] of [[0.52, 0.78, 0, 0.2], [0.65, 0.8, 0, -0.1], [0.59, 0.79, 0.075, 0.1]]) { const h = up(f, y).sub(x, z, r); h.box(0.12, 0.075, 0.1, 0, 0, 0, 0xa8865a); h.box(0.122, 0.01, 0.102, 0, 0.03, 0, IRON); h.plate(0.04, 0.03, 0.003, 0, 0.042, 0.052, CREAM); } nuts(f, 0.59, 0.152, 0.79, 0.045, 7, 0.013, 72);
  barrel(f, 0.8, 0, 0.72, 0.045, 0.11); mast(f, 0.64, -0.9, 0.94); lampPost(f, -0.3, 0.84, 0.32); lampPost(f, 0.42, 0.18, 0.3); lampPost(f, 0.92, 0.46, 0.32); tree(f, -0.92, 0.2, 0.75, 0x86a860);
}
function far3(q: Parts, v: number) {
  const f = new Lean(q), c = IRONS[v], g = f.sub(HX, HZ); pilon(g, c, 2); ram(g); g.box(0.09, 0.04, 0.09, 0, 0.18, 0.06, RED);
  { const h = f.sub(-0.64, -0.66); h.box(0.52, 0.32, 0.4, 0, 0, 0, BRICK); h.gable(0.6, 0.15, 0.5, 0, 0.32, 0, ROOF3[v]); for (const x of [-0.12, 0.12]) h.plate(0.12, 0.15, 0.008, x, 0.04, 0.202, 0xff9a3a, true); h.box(0.13, 0.95, 0.13, -0.16, 0.2, -0.1, dk(BRICK, 0.92)); h.box(0.17, 0.04, 0.17, -0.16, 1.1, -0.1, dk(BRICK, 0.7)); }
  f.box(0.05, 0.7, 0.05, -0.5, 0.42, -0.6, 0xc8743a); f.box(0.36, 0.05, 0.05, -0.34, 1.08, -0.45, 0xc8743a, false, 0, -0.7); f.box(0.2, 0.18, 0.18, -0.62, 0, -0.1, C.wood); blob(f, -0.62, -0.1, 0.24, 0x5a4a40); f.ball(0.07, -0.86, 0.03, -0.3, 0x2c2c34);
  for (const [x, z] of [[-0.03, 0.03], [0, 0.17], [0.07, 0.3], [0.17, 0.42], [0.3, 0.5], [0.53, -0.26], [0.84, -0.28], [-0.5, 0.42]]) blob(f, x, z, 0.05, TEAM_A); f.box(0.06, 0.1, 0.06, 0.44, 0, 0.55, 0xc0622a); f.cone(0.16, 0.15, 7, -0.42, 0, 0.26, NUT); f.box(0.12, 0.09, 0.1, -0.64, 0.02, 0.24, C.wood);
  f.box(0.06, 0.36, 0.06, 0.7, 0, -0.52, 0x7a6450); f.ball(0.21, 0.7, 0.52, -0.52, 0x6f9a44, false, 1, 0.85, 1, 1); f.ball(0.13, 0.55, 0.46, -0.47, 0x82aa50); f.ball(0.13, 0.83, 0.45, -0.48, 0x628c3e); f.ball(0.13, 0.72, 0.66, -0.54, 0x8cb45a); mark(f, 0.72, -0.34, 0.4, 0.3, CREAM, 0, 0.15);
  { const h = f.sub(0.68, 0.22, -0.12); h.box(0.42, 0.1, 0.17, 0, 0, 0, WHITE); h.cyl(0.07, 0.07, 0.06, 7, -0.03, 0.1, 0, 0xc88a4a); blob(h, -0.04, -0.14, 0.05, WHITE); blob(h, 0.06, 0.15, 0.05, 0x2c3a5a); blob(h, -0.07, 0.15, 0.05, TEAM_A); }
  { const h = f.sub(-0.7, 0.68, 0.45); h.box(0.36, 0.07, 0.07, 0.06, 0.1, 0, 0x8a7a50, false, 0.12); h.box(0.16, 0.16, 0.02, 0.02, 0, 0.07, C.darkwood); blob(h, 0, 0.13, 0, TEAM_A); } f.box(0.25, 0.13, 0.02, 0.02, 0.11, 0.86, CREAM, false, 0, 0.12); f.box(0.25, 0.12, 0.1, 0.59, 0, 0.79, 0xa8865a);
  f.box(0.012, 0.94, 0.012, 0.64, 0, -0.9, 0xe4e2da); f.box(0.24, 0.14, 0.006, 0.767, 0.81, -0.9, TEAM_FLAG);
}

// ---------- Époque moderne : le char rose ----------

const PINK = 0xf58ab8, PINKD = 0xe0649c, SHOP = [{ wall: 0xd8cfae, roof: 0x6c7a4a, crane: 0xf2b83a }, { wall: 0xc8ccc4, roof: 0x5c6e78, crane: 0xe8743a }, { wall: 0xdcbc94, roof: 0x80604a, crane: 0x4a9ac0 }];
/** Profil dessiné dans le plan z-y local, large de `w` le long de x */
const slice = (pts: [number, number][], w: number) => cut(poly(pts), w).rotateY(-PI / 2);
/** Fleur peinte à plat, tournée vers +z local de `h` */
function daisy(h: Lean, x: number, y: number, z: number, r: number, c: number) { for (let k = 0; k < 5; k++) { const a = (k * PI * 2) / 5 + x * 9; h.add(new THREE.CircleGeometry(r * 0.52, 5), x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, z, c); } h.add(new THREE.CircleGeometry(r * 0.38, 6), x, y, z + 0.0015, 0xffd84a); }
/** Pot de peinture ; `fill` : la peinture qu'on y voit */
function tin(f: Lean, x: number, y: number, z: number, k = 1, c = PINK) { f.cup(0.038 * k, 0.038 * k, 0.06 * k, 9, x, y, z, STEEL); f.wall(0.0385 * k, 0.0385 * k, 0.026 * k, 9, x, y + 0.016 * k, z, c); f.cyl(0.031 * k, 0.031 * k, 0.003, 8, x, y + 0.0605 * k, z, c); }
/** Le char, le nez vers +z local : l'arrière encore vert, l'avant déjà rose ; `far` : les masses */
function tank(t: Lean, far: boolean) {
  const track: [number, number][] = [[-0.41, 0.08], [-0.34, 0.0], [0.33, 0.0], [0.42, 0.085], [0.38, 0.15], [-0.38, 0.15]];
  for (const s of [-1, 1]) { t.add(slice(track, 0.1), s * 0.18, 0, 0, 0x34363a); t.box(0.115, 0.018, 0.33, s * 0.18, 0.15, -0.245, OLIVE); t.box(0.115, 0.018, 0.5, s * 0.18, 0.15, 0.17, PINK); }
  t.add(slice([[-0.38, 0.1], [-0.08, 0.09], [-0.08, 0.255], [-0.34, 0.255]], 0.27), 0, 0, 0, OLIVE); t.add(slice([[-0.08, 0.09], [0.34, 0.09], [0.43, 0.15], [0.24, 0.258], [-0.08, 0.258]], 0.272), 0, 0, 0, PINK);
  t.cup(0.12, 0.17, 0.12, far ? 7 : 10, 0, 0.257, -0.03, PINK); t.box(0.14, 0.08, 0.06, 0, 0.275, 0.12, PINKD); t.tube([0, 0.318, 0.12], [0, 0.335, 0.56], 0.028, PINK, false, far ? 5 : 8); t.tube([0, 0.335, 0.55], [0, 0.338, 0.63], 0.037, PINKD, false, far ? 5 : 8);
  // le nœud du canon, les yeux à cils, le rouge à lèvres
  for (const s of [-1, 1]) { const h = t.sub(0, 0.47, PI / 2); h.add(new THREE.ConeGeometry(0.036, 0.075, 5).rotateX((s * -PI) / 2), 0, 0.378, s * 0.04, RED); t.add(new THREE.SphereGeometry(0.042, 8, 5), s * 0.085, 0.232, 0.31, WHITE, true); t.add(new THREE.SphereGeometry(0.021, 6, 4), s * 0.083, 0.236, 0.337, DARK); } t.box(0.03, 0.03, 0.036, 0, 0.363, 0.47, dk(RED, 0.8)); t.box(0.11, 0.026, 0.02, 0, 0.135, 0.418, RED); t.box(0.045, 0.012, 0.021, 0, 0.155, 0.416, RED);
}
const TKX = 0.0, TKZ = 0.2, TKR = -1.02, TKK = 1.14, POT: V3 = [0.14, 0.82, 0.13];
/** Le pot géant penché au bout de sa potence, et la peinture qui en tombe ; `n` : pans du pot */
function pour(f: Lean, T: (typeof SHOP)[0], n: number) {
  const top = 1.16, B: V3 = [0.62, 0, -0.3]; f.box(0.07, top, 0.07, B[0], 0, B[2], T.crane); f.box(0.18, 0.04, 0.18, B[0], 0, B[2], 0x8a8a84); f.tube([B[0] + 0.06, top - 0.02, B[2] - 0.07], [POT[0] - 0.06, top - 0.02, POT[2] + 0.06], 0.026, T.crane, false, 4); f.tube([B[0], top - 0.28, B[2]], [B[0] - 0.2, top - 0.03, B[2] + 0.21], 0.016, T.crane, false, 4); f.box(0.05, 0.06, 0.05, POT[0] + 0.02, top - 0.08, POT[2], DARK); f.tube([POT[0] + 0.02, top - 0.07, POT[2]], [POT[0] + 0.02, POT[1] + 0.1, POT[2]], 0.005, IRON, false, 4);
  tilted(f, POT[0], POT[1], POT[2], 0.6, 1.15, (g) => { g.add(new THREE.CylinderGeometry(0.15, 0.15, 0.25, n), 0, 0.005, 0, STEEL); g.wall(0.152, 0.152, 0.14, n, 0, -0.07, 0, WHITE); g.wall(0.153, 0.153, 0.05, n, 0, -0.03, 0, PINK); g.wall(0.158, 0.158, 0.016, n, 0, 0.118, 0, dk(STEEL, 0.85)); g.cyl(0.135, 0.135, 0.004, n, 0, 0.131, 0, PINK); for (const [a, l] of [[0.2, 0.12], [0.9, 0.07], [-0.6, 0.09]]) g.box(0.03, l, 0.012, Math.sin(a) * 0.153, 0.13 - l, Math.cos(a) * 0.153, PINK, false, 0, a); });
  const w = f.w(0, 0, 0), c = new THREE.CatmullRomCurve3([[0.03, 0.78, 0.205], [-0.035, 0.75, 0.235], [-0.062, 0.66, 0.243], [-0.064, 0.55, 0.243]].map((a) => new THREE.Vector3(a[0], a[1] + w[1], a[2]))); f.p.add(new THREE.TubeGeometry(c, n > 8 ? 7 : 3, 0.036, n > 8 ? 7 : 4).scale(1, 1, 1), f.x0, 0, f.z0, PINK);
}
const FLOWER4 = [WHITE, 0xfff0a0, 0xd8b8f8];
/** L'atelier de tôle : ses murs, ses trois sheds vitrés, sa grande porte ouverte sur la lumière */
function shop(h: Lean, T: (typeof SHOP)[0]) {
  const W = 1.16, D = 0.46, y = 0.4; h.box(W, y, D, 0, 0, 0, T.wall); for (let k = 0; k < 3; k++) { const x = -W / 2 + (k + 0.5) * (W / 3), w = W / 6; h.add(cut(poly([[-w, 0], [w, 0], [w, 0.15]]), D + 0.02), x, y, 0, T.roof); const r = h.sub(x + w, 0, PI / 2); r.plate(D - 0.05, 0.1, 0.005, 0, y + 0.02, 0.002, LIT, true); }
  h.plate(0.42, 0.31, 0.008, -0.28, 0, D / 2, LIT, true);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = SHOP[v], t = f.sub(TKX, TKZ, TKR, TKK), F = FLOWER4[v];
  f.box(1.5, 0.006, 1.02, -0.05, -0.009, 0.24, 0xcfc8b4); for (const x of [-0.42, 0.32]) mark(f, x, 0.24, 0.006, 1.0, 0xb4ac98, -0.002); mark(f, -0.05, 0.3, 1.48, 0.006, 0xb4ac98, -0.002); for (let k = 0; k < 10; k++) tuft(f, -0.95 + H(k, 81) * 1.9, (k % 2 ? 0.84 : -0.97) + H(k, 82) * 0.1, k);
  // l'atelier : la porte et sa réserve d'obus roses, les nervures de la tôle, l'enseigne, la sortie de fumée
  { const h = f.sub(-0.34, -0.66), D = 0.46; shop(h, T); for (let k = 0; k < 13; k++) if (k < 1 || k > 5) h.plate(0.012, 0.38, 0.005, -0.54 + k * 0.09, 0.01, D / 2, dk(T.wall, 0.86)); for (const s of [-1, 1]) h.box(0.03, 0.34, 0.03, -0.28 + s * 0.225, 0, D / 2 + 0.006, T.crane); h.box(0.5, 0.05, 0.05, -0.28, 0.31, D / 2 + 0.016, dk(T.wall, 0.7)); for (let k = 0; k < 4; k++) { const x = -0.43 + k * 0.1; h.cyl(0.026, 0.026, 0.1, 7, x, 0.0, D / 2 + 0.03, PINK); h.cone(0.026, 0.05, 7, x, 0.1, D / 2 + 0.03, k % 2 ? WHITE : RED); }
    h.plate(0.2, 0.13, 0.006, 0.18, 0.17, D / 2 + 0.002, LIT, true); h.plate(0.006, 0.13, 0.004, 0.18, 0.17, D / 2 + 0.007, dk(T.wall, 0.6)); h.plate(0.2, 0.006, 0.004, 0.18, 0.235, D / 2 + 0.007, dk(T.wall, 0.6)); h.box(0.22, 0.014, 0.024, 0.18, 0.155, D / 2 + 0.01, dk(T.wall, 0.7)); h.plate(0.11, 0.22, 0.008, 0.42, 0, D / 2 + 0.002, T.roof); h.box(0.01, 0.02, 0.012, 0.46, 0.1, D / 2 + 0.01, GOLD); h.box(0.15, 0.1, 0.012, 0.42, 0.26, D / 2 + 0.006, TEAM_EMBLEM); h.cyl(0.025, 0.028, 0.2, 7, 0.3, 0.42, -0.12, 0x6a6e74); h.cone(0.045, 0.03, 7, 0.3, 0.63, -0.12, 0x6a6e74); K.smoke(h.X(0.3, -0.12), 0.68, h.Z(0.3, -0.12), 2); }
  // le char : les galets à fleurs, la peinture qui coule sur le vert, les cils, la trappe et le chef de char tout rose dessous
  tank(t, false);
  for (const s of [-1, 1]) { const h = t.sub(s * 0.231, 0, (s * PI) / 2); for (let k = 0; k < 5; k++) { const x = -0.27 + k * 0.135; h.add(new THREE.CircleGeometry(0.052, 9), x, 0.064, 0.001, s * x < 0.1 ? PINKD : OLIVED); if (k % 2 === 0) daisy(h, x, 0.064, 0.003, 0.03, F); else h.add(new THREE.CircleGeometry(0.02, 6), x, 0.064, 0.003, STEEL); } for (let k = 0; k < 3; k++) t.box(0.007, 0.034, 0.007, s * (0.062 + k * 0.024), 0.268 - Math.abs(k - 1) * 0.004, 0.322, DARK, false, s * (0.35 - k * 0.35) * -1); const u = t.sub(s * 0.137, 0, (s * PI) / 2); daisy(u, s * -0.17, 0.208, 0.002, 0.036, F); daisy(u, s * -0.03, 0.212, 0.002, 0.03, WHITE); for (let k = 0; k < 4; k++) u.box(0.022, 0.03 + H(k, 83) * 0.05, 0.004, s * (0.1 + k * 0.034), 0.2 - H(k, 83) * 0.03, 0.001, PINK); }
  for (let k = 0; k < 6; k++) t.box(0.03, 0.006, 0.05 + H(k, 84) * 0.08, -0.11 + k * 0.044, 0.254, -0.1 - H(k, 84) * 0.03, PINK);
  { const h = t.sub(0, -0.03); for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3; h.box(0.026, 0.05 + H(k, 85) * 0.05, 0.006, Math.sin(a) * 0.158, 0.27, Math.cos(a) * 0.158, PINKD, false, 0, a); } h.cyl(0.062, 0.066, 0.016, 9, 0, 0.377, 0, PINKD); for (let k = 0; k < 6; k++) { const a = k * 1.05; h.ball(0.016, Math.cos(a) * 0.075, 0.385 + (k % 2) * 0.012, Math.sin(a) * 0.075, PINK); }
    folk(S, f, t.X(0, 0.055), t.Z(0, 0.055), -0.6, PINK, { y: 0.36, skin: PINK, hair: PINK, legs: PINK, hat: 'helmet', hatColor: PINKD, L: [-0.075, 0.46, 0.02], R: [0.075, 0.46, 0.02] }).plate(0.02, 0.006, 0.003, 0, 0.516, 0.017, WHITE); }
  pour(f, T, 12); f.add(new THREE.CircleGeometry(0.13, 9).rotateX(-PI / 2).scale(1.3, 1, 0.8), 0.24, 0.0, 0.52, PINK); f.add(new THREE.CircleGeometry(0.05, 7).rotateX(-PI / 2), 0.38, 0.0, 0.62, PINK); f.add(new THREE.CircleGeometry(0.07, 7).rotateX(-PI / 2), -0.28, 0.0, 0.62, PINK);
  // les peintres : l'un au rouleau à long manche, l'autre sur l'escabeau à la limite du vert, le troisième fait les fleurs
  soldier(K, f, 0.5, 0.36, -1.3 - 0.4, { body: WHITE, legs: WHITE, L: [-0.02, 0.12, 0.05], R: [0.03, 0.16, 0.05], work: { s: 1, amp: 0.3, freq: 0.7, tool: (q, m) => { q.tube([m[0], m[1] - 0.05, m[2] - 0.03], [m[0], m[1] + 0.07, m[2] + 0.1], 0.004, C.wood, false, 3); q.add(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 6).rotateZ(PI / 2), m[0], m[1] + 0.075, m[2] + 0.105, PINK); } } }).box(0.02, 0.03, 0.006, 0.01, 0.09, 0.018, PINK);
  { const x = 0.16, z = 0.55; for (const s of [-1, 1]) for (const d of [-1, 1]) f.tube([x + s * 0.045, 0, z + d * 0.06], [x + s * 0.03, 0.16, z + d * 0.014], 0.005, C.wood, false, 4); f.box(0.08, 0.01, 0.06, x, 0.16, z, C.wood); f.box(0.075, 0.007, 0.01, x, 0.07, z + 0.04, C.wood); soldier(K, f, x, z, PI + 0.1, { y: 0.17, body: 0xb8cce0, legs: 0x6a7a9a, L: [-0.05, 0.27, 0.02], R: [0.03, 0.32, 0.06], work: { s: 1, amp: 0.25, freq: 1.1, tool: (q, m) => { q.tube(m, [m[0], m[1] + 0.02, m[2] + 0.04], 0.004, C.wood, false, 3); q.box(0.016, 0.014, 0.012, m[0], m[1] + 0.02, m[2] + 0.045, F); } } }); tin(f, x + 0.055, 0.17, z + 0.0, 0.45, F); }
  // le général tombe dans les pommes, on le rattrape ; l'infirmier accourt avec les sels
  { const g = f.sub(-0.62, 0.66, 0.5); tilted(g, 0.05, 0.02, 0, 0, 0.85, (q) => { const h = folk(S, q, 0, 0, 0.2, 0x4e5636, { legs: 0x4e5636, hair: 0xd8d4cc, beard: [0xd8d4cc, 0.01, 0.044], L: [-0.08, 0.17, 0.0], R: [0.02, 0.19, 0.03] }); for (let k = 0; k < 6; k++) h.plate(0.007, 0.01, 0.003, 0.004 + (k % 3) * 0.009, 0.105 + (k > 2 ? 0.014 : 0), 0.018, [GOLD, RED, STEEL][k % 3]); }); soldier(S, g, -0.2, 0.01, PI / 2, { step: 0.03, L: [-0.02, 0.13, 0.06], R: [0.03, 0.12, 0.06] }); soldier(K, g, -0.06, -0.09, 0.2, { L: [-0.05, 0.1, 0.05], R: [0.05, 0.19, 0.04], work: { s: 1, amp: 0.6, freq: 1.6, tool: (q, m) => q.box(0.05, 0.05, 0.003, m[0], m[1] + 0.01, m[2] + 0.01, WHITE) } }); g.cyl(0.032, 0.03, 0.02, 8, 0.0, 0, 0.14, 0x4e5636); g.box(0.034, 0.006, 0.02, 0.0, 0.004, 0.175, GOLD); }
  // la livraison : la pyramide de pots, le bon de commande, le livreur qui n'y peut rien ; l'échantillon « kaki » du sergent
  { const g = f.sub(0.76, 0.6); g.box(0.32, 0.02, 0.24, 0, 0, 0, C.wood); let y = 0.022; for (const n of [3, 2, 1]) { for (let i = 0; i < n; i++) for (let j = 0; j < Math.min(2, n); j++) tin(g, (i - (n - 1) / 2) * 0.092, y, (j - (Math.min(2, n) - 1) / 2) * 0.1, 1.15); y += 0.071; }
    soldier(S, g, -0.12, 0.26, -0.9, { body: 0xd87a3a, legs: 0x4a5a7a, beret: false, hat: 'cap', hatColor: 0xd87a3a, L: [-0.09, 0.15, 0.03], R: [0.09, 0.15, 0.03] }); const s = soldier(K, f, 0.48, 0.8, 1.3, { beard: [0x4a2a18, 0.01, 0.036], L: [-0.04, 0.13, 0.055], R: [0.04, 0.16, 0.055], work: { s: 1, amp: 0.35, freq: 1.3 } }); s.box(0.045, 0.06, 0.004, -0.04, 0.125, 0.062, WHITE); s.box(0.03, 0.03, 0.005, -0.04, 0.14, 0.064, OLIVE); }
  // le chien rose et ses pas, les casques qui sèchent, la guirlande, les projecteurs, le mât
  hound(f, -0.3, 0.8, 0.3, PINK); for (let k = 0; k < 8; k++) mark(f, -0.24 + k * 0.055, 0.7 - k * 0.006 + (k % 2) * 0.03, 0.016, 0.012, PINK, 0.0005);
  { const a: V3 = [0.72, 0.36, -0.12], b: V3 = [0.92, 0.36, 0.34]; for (const q of [a, b]) f.cyl(0.008, 0.01, 0.38, 5, q[0], 0, q[2], C.darkwood); f.tube(a, b, 0.003, ROPE, false, 3); for (let k = 0; k < 4; k++) { const u = (k + 0.7) / 4.4, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, h = f.sub(x, z, -1.16); if (k % 2) { h.box(0.06, 0.08, 0.02, 0, 0.27, 0, PINK); for (const s of [-1, 1]) { h.box(0.02, 0.06, 0.018, s * 0.038, 0.285, 0, PINKD, false, s * 0.2); h.box(0.024, 0.08, 0.018, s * 0.015, 0.19, 0, WHITE); } } else { h.add(new THREE.SphereGeometry(0.036, 7, 3, 0, PI * 2, 0, PI / 2), 0, 0.31, 0, PINK); h.cyl(0.042, 0.042, 0.006, 8, 0, 0.306, 0, PINKD); } } }
  garland(f, [-0.9, 0.44, -0.4], [0.2, 0.44, -0.4], 11, 86, 0.05); for (const [x, z] of [[-0.9, 0.36], [0.92, 0.86], [-0.16, 0.92]]) lampPost(f, x, z, 0.36, OLIVED); mast(f, -0.92, 0.84, 0.86);
  // derrière : les fûts, les pneus, deux recrues qui décorent un obus avec des cœurs
  { const h = f.sub(-0.3, -0.9, PI); for (let k = 0; k < 3; k++) { h.cup(0.04, 0.04, 0.1, 8, 0.4 + k * 0.085, 0, 0.0, [0x4a6a9a, 0x8a3a2a, OLIVED][k]); h.wall(0.042, 0.042, 0.008, 8, 0.4 + k * 0.085, 0.05, 0, DARK); } for (let k = 0; k < 4; k++) h.cyl(0.05, 0.05, 0.026, 9, -0.42, k * 0.027, 0.01, k % 2 ? 0x2a2c30 : 0x363a3e); h.box(0.12, 0.02, 0.06, 0.05, 0, 0.0, C.wood); h.cyl(0.04, 0.04, 0.13, 8, 0.05, 0.02, 0, PINK); h.cone(0.04, 0.08, 8, 0.05, 0.15, 0, WHITE); for (const s of [-1, 1]) h.ball(0.012, 0.05 + s * 0.008, 0.1, 0.038, RED); soldier(S, h, -0.05, 0.0, PI / 2, { L: [-0.03, 0.12, 0.05], R: [0.0, 0.13, 0.06] }); }
  tree(f, 0.88, -0.78, 0.95); tree(f, 0.62, -0.86, 0.7, 0x7aa84a);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), T = SHOP[v]; f.box(1.5, 0.006, 1.02, -0.05, -0.009, 0.24, 0xcfc8b4); shop(f.sub(-0.34, -0.66), T); f.box(0.5, 0.05, 0.05, -0.62, 0.31, -0.42, dk(T.wall, 0.7)); f.box(0.2, 0.13, 0.01, -0.16, 0.17, -0.424, LIT, true);
  tank(f.sub(TKX, TKZ, TKR, TKK), true); pour(f, T, 7); blob(f, 0.05, 0.17, 0.43, PINK); mark(f, 0.24, 0.52, 0.3, 0.18, PINK, 0);
  for (const [x, z, y, c] of [[0.5, 0.36, 0.05, WHITE], [0.16, 0.55, 0.2, 0xb8cce0], [-0.62, 0.66, 0.04, 0x4e5636], [-0.78, 0.74, 0.05, OLIVE], [0.64, 0.86, 0.05, 0xd87a3a], [0.48, 0.8, 0.05, OLIVE]]) blob(f, x, z, y, c); f.box(0.08, 0.16, 0.1, 0.16, 0, 0.55, C.wood);
  f.box(0.3, 0.09, 0.2, 0.76, 0.01, 0.6, PINK); f.box(0.2, 0.08, 0.19, 0.76, 0.1, 0.6, PINK); f.box(0.09, 0.08, 0.09, 0.76, 0.17, 0.6, PINK); f.box(0.02, 0.14, 0.42, 0.82, 0.21, 0.11, PINK, false, 0, 0.41); f.box(0.1, 0.05, 0.04, -0.3, 0.02, 0.8, PINK);
  f.box(0.012, 0.86, 0.012, -0.92, 0, 0.84, 0xe4e2da); f.box(0.24, 0.14, 0.006, -0.793, 0.73, 0.84, TEAM_FLAG); for (const [x, s] of [[0.88, 0.95], [0.62, 0.7]]) { f.box(0.03, 0.14, 0.03, x, 0, -0.8, C.darkwood); f.ball(0.12 * s, x, 0.23 * s, -0.8, 0x6a9a48); }
}

// ---------- Âge futuriste : le couteau suisse ----------

const KX = -0.08, KZ = -0.42, KW = 1.16, KH = 0.36, KY = 0.05;
/** Plaque aux bouts ronds, `w` × `h`, dans le plan x-y */
const pillS = (w: number, h: number) => { const s = new THREE.Shape(), r = h / 2, a = w / 2 - r; s.moveTo(-a, 0); s.lineTo(a, 0); s.absarc(a, r, r, -PI / 2, PI / 2, false); s.lineTo(-a, h); s.absarc(-a, r, r, PI / 2, (3 * PI) / 2, false); return s; };
/** Une lame du couteau : `s` découpée couchée vers +x depuis son axe, dressée de l'angle `a` autour de (x, y, z) */
const tool = (g: Lean, s: THREE.Shape, d: number, x: number, y: number, z: number, a: number, c: number, seg = 4) => g.add(cut(s, d, seg).rotateZ(a), x, y, z, c);
const BLADE = () => { const s = new THREE.Shape(); s.moveTo(-0.05, -0.05); s.lineTo(0.5, -0.075); s.quadraticCurveTo(0.68, -0.07, 0.76, 0.03); s.quadraticCurveTo(0.62, 0.085, 0.4, 0.085); s.lineTo(-0.05, 0.06); return s; };
/** Le manche à nos couleurs, ses lames d'acier au milieu, la grande lame, le tournevis, la loupe ; `seg` : finesse des courbes */
function knife(g: Lean, T: (typeof TOWN5)[0], seg: number) {
  for (const s of [-1, 1]) g.add(cut(pillS(KW, KH), 0.075, seg), 0, KY, s * 0.105, s > 0 ? TEAM_A : team(TEAM_A, 0.9)); g.add(cut(pillS(KW - 0.06, KH - 0.05), 0.135, seg), 0, KY + 0.025, 0, 0x8a929c); for (const x of [-0.3, 0.32]) g.box(0.16, 0.05, 0.36, x, 0, 0, T.joint);
  tool(g, BLADE(), 0.022, -0.46, KY + KH - 0.06, 0.03, 2.02, 0xd6dce4, seg); tool(g, poly([[-0.04, -0.03], [0.34, -0.03], [0.36, -0.045], [0.44, -0.045], [0.44, 0.045], [0.36, 0.045], [0.34, 0.03], [-0.04, 0.03]]), 0.022, 0.36, KY + KH - 0.06, -0.03, 1.12, 0xb8c0ca);
  for (const z of [-0.024, 0.024]) g.box(KW - KH, 0.004, 0.014, 0, KY + KH - 0.026, z, T.joint); g.add(new THREE.TorusGeometry(0.06, 0.011, seg > 3 ? 5 : 3, seg * 3), -KW / 2 - 0.035, KY + KH * 0.5, 0, STEEL);
  // la loupe : sa tige, son anneau, le verre, l'œil énorme derrière
  const LY = 0.86; g.box(0.05, 0.36, 0.03, 0.0, KY + KH - 0.06, 0, STEEL); g.add(new THREE.TorusGeometry(0.18, 0.026, seg > 3 ? 6 : 4, seg * 5), 0, LY, 0, STEEL); g.add(new THREE.TorusGeometry(0.205, 0.008, 3, seg * 5), 0, LY, 0.012, T.neon, 'neon'); g.add(new THREE.CircleGeometry(0.17, seg * 5), 0, LY, 0.004, 0xbfe6f4, 'neon'); g.add(new THREE.CircleGeometry(0.17, seg * 5).rotateY(PI), 0, LY, -0.004, 0x9ac8d8);
  { const s = new THREE.Shape(); s.moveTo(-0.15, 0); s.quadraticCurveTo(0, 0.19, 0.15, 0); s.quadraticCurveTo(0, -0.15, -0.15, 0); g.add(new THREE.ShapeGeometry(s, seg + 1), 0, LY, 0.008, 0xffffff, 'neon'); }
  return LY;
}
/** L'iris et la pupille, regard un peu de côté */
function iris(g: Lean, y: number, c: number) { g.add(new THREE.CircleGeometry(0.066, 12), 0.022, y + 0.004, 0.012, c); g.add(new THREE.CircleGeometry(0.034, 10), 0.026, y + 0.004, 0.015, DARK); g.add(new THREE.CircleGeometry(0.012, 6), 0.008, y + 0.03, 0.018, 0xffffff); }
/** Une branche des ciseaux, la pointe vers +x : la lame et l'anneau */
function shear(g: Lean, s: number, x: number, y: number, z: number) { g.add(cut(poly(s > 0 ? [[-0.03, -0.02], [0.3, 0.0], [0.28, 0.02], [-0.03, 0.045]] : [[-0.03, -0.045], [0.28, -0.02], [0.3, 0.0], [-0.03, 0.02]]), 0.016), x, y, z + s * 0.01, s > 0 ? 0xe2e7ee : 0xc2cad4); }
/** Le tire-bouchon, le long de z local depuis l'origine : `n` pans par tour */
function screw(n: number, turns: number, len: number, r: number, t: number) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= n * turns; k++) { const a = (k / n) * PI * 2, e = Math.min(1, (n * turns - k) / n + 0.05); pts.push(new THREE.Vector3(Math.cos(a) * r * e, Math.sin(a) * r * e, (k / (n * turns)) * len)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * turns, t, 4); }
const EYE = [0x4a9a5a, 0x4a86c8, 0x9a6a3a], WINE = [0x3a7a4a, 0x2f6a62, 0x6a7a34];
/** La bouteille couchée le long de z, le goulot vers le couteau */
function bottle(g: Lean, c: number, n: number) { const z = (r0: number, r1: number, a: number, b: number, col: number) => g.add(new THREE.CylinderGeometry(r1, r0, b - a, n, 1, true).rotateX(PI / 2), 0, 0.13, (a + b) / 2, col); z(0.034, 0.034, 0, 0.08, GOLD); z(0.034, 0.095, 0.08, 0.17, c); z(0.095, 0.095, 0.17, 0.38, c); g.add(new THREE.CircleGeometry(0.095, n), 0, 0.13, 0.38, dk(c, 0.8)); z(0.097, 0.097, 0.21, 0.33, CREAM); }
const RX = 0.83;
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = TOWN5[v], g = f.sub(KX, KZ), D = 0.143;
  f.box(1.86, 0.006, 0.98, 0, -0.009, 0.44, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.92, T.neon, 'neon'); for (const x of [-0.6, -0.3, 0.3, 0.6]) mark(f, x, 0.42, 0.005, 0.94, dk(T.ground, 0.88), -0.002); for (const q of [0.2, 0.55]) mark(f, 0, q, 1.84, 0.005, dk(T.ground, 0.88), -0.002);
  // le couteau : l'écusson, les hublots des ateliers, la porte, les rivets, le liseré ; l'encoche de la lame
  const LY = knife(g, T, 5); g.box(0.24, 0.24, 0.012, 0.33, KY + 0.06, D, WHITE); g.box(0.2, 0.2, 0.012, 0.33, KY + 0.08, D + 0.004, TEAM_EMBLEM); for (const [w, h, x, y] of [[0.25, 0.008, 0.33, KY + 0.056], [0.25, 0.008, 0.33, KY + 0.3], [0.008, 0.25, 0.206, KY + 0.056], [0.008, 0.25, 0.454, KY + 0.056]]) g.box(w, h, 0.012, x, y, D + 0.004, T.neon, 'neon');
  for (const x of [-0.42, -0.27]) { g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.014, 12).rotateX(PI / 2), x, KY + 0.24, D, STEEL); g.add(new THREE.CircleGeometry(0.038, 12), x, KY + 0.24, D + 0.009, LIT, 'neon'); } { const x = -0.35; g.box(0.13, 0.16, 0.012, x, KY - 0.04, D, T.joint); g.box(0.1, 0.14, 0.012, x, KY - 0.04, D + 0.003, 0xbfe6f4, 'neon'); g.box(0.005, 0.14, 0.014, x, KY - 0.04, D + 0.003, T.joint); g.box(0.2, 0.024, 0.09, x, 0, D + 0.05, T.hull); }
  { const b = g.sub(0, 0, PI); for (let k = 0; k < 5; k++) { const x = -0.36 + k * 0.18; b.add(new THREE.CylinderGeometry(0.048, 0.048, 0.014, 10).rotateX(PI / 2), x, KY + 0.19, D, STEEL); b.add(new THREE.CircleGeometry(0.036, 10), x, KY + 0.19, D + 0.009, LIT, 'neon'); } } for (const y of [0.09, 0.27]) g.box(0.008, 0.008, 0.008, 0.52, KY + y, D, STEEL);
  { const c = Math.cos(2.02), s = Math.sin(2.02), P = (a: number, b: number, z: number): V3 => [-0.46 + a * c - b * s, KY + KH - 0.06 + a * s + b * c, 0.03 + z]; g.add(new THREE.BoxGeometry(0.13, 0.014, 0.003).rotateZ(2.02), ...P(0.24, 0.045, 0.012), 0x8a929c); for (const [a, b, k] of [[0.52, 0.03, 1], [0.6, -0.01, 0.6]]) for (const r of [0, PI / 2]) g.add(new THREE.PlaneGeometry(0.09 * k, 0.01 * k).rotateZ(r + 0.4), ...P(a, b, 0.0135), 0xffffff, 'neon');
    // la nacelle du laveur de lame
    const [x, y] = P(0.36, -0.1, 0), z = 0.12; for (const q of [-1, 1]) g.tube([x + q * 0.07, y - 0.08, z], [x + q * 0.03, y + 0.24, 0.05], 0.0028, IRON, false, 3); g.box(0.18, 0.012, 0.07, x, y - 0.1, z, T.paint); g.box(0.18, 0.006, 0.006, x, y - 0.03, z + 0.034, T.neon, 'neon'); trooper(K, g, x - 0.03, z, PI, { y: y - 0.088, L: [-0.04, y - 0.01, 0.03], R: [0.03, y + 0.07, 0.05], work: { s: 1, amp: 0.45, freq: 0.9, axis: [0, 0, 1], tool: (q, m) => q.box(0.05, 0.03, 0.02, m[0], m[1], m[2] + 0.01, 0xf6cc3a) } }); g.cup(0.018, 0.014, 0.03, 7, x + 0.055, y - 0.088, z, 0x4a8ad8); }
  // l'œil de la loupe, et de dos le petit guetteur à qui il appartient
  if (K.fan) K.fan((q) => iris(g.on(q, [0, 0, 0]), LY, EYE[v]), g.w(0, LY, 0), [0, 0, 1], 1.3, 0.12, 0); else iris(g, LY, EYE[v]); { const s = new THREE.Shape(); s.moveTo(-0.155, 0.0); s.quadraticCurveTo(0, 0.21, 0.155, 0); s.quadraticCurveTo(0, 0.16, -0.155, 0); g.add(new THREE.ShapeGeometry(s, 5), 0, LY + 0.004, 0.02, SKIN5[v]); for (let k = 0; k < 5; k++) { const a = -0.6 + k * 0.3; g.box(0.008, 0.035, 0.004, Math.sin(a) * 0.14, LY + 0.085 - Math.abs(k - 2) * 0.018, 0.021, DARK, false, -a); } }
  g.box(0.1, 0.3, 0.08, 0, KY + KH - 0.02, -0.11, T.hull); g.box(0.104, 0.01, 0.084, 0, KY + KH + 0.2, -0.11, T.neon, 'neon'); trooper(S, g, 0, -0.11, 0, { y: KY + KH + 0.28, L: [-0.05, LY - 0.0, 0.07], R: [0.05, LY - 0.0, 0.07] });

  // le tire-bouchon tourne dans le bouchon : la bouteille du vin d'honneur, ceux qui la retiennent, celui qui commande dessus
  { const x = 0.02, y = 0.142, z0 = KZ + D, c = f.w(x, y, z0), q = f.on(K.turn(c, [0, 0, 1], -0.22), c); q.add(screw(7, 4, 0.33, 0.036, 0.011), x, y, z0 + 0.03, 0xdfe5ec); q.add(new THREE.CylinderGeometry(0.02, 0.026, 0.05, 7).rotateX(PI / 2), x, y, z0 + 0.02, STEEL); f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10).rotateX(PI / 2), x, y, z0 + 0.008, T.joint);
    f.add(new THREE.CylinderGeometry(0.03, 0.026, 0.09, 8).rotateX(PI / 2), x, y, z0 + 0.35, 0xd8b078); const b = f.sub(x, z0 + 0.37); bottle(b, WINE[v], 12); b.box(0.09, 0.09, 0.004, 0, 0.226, 0.27, TEAM_EMBLEM); for (const z of [0.2, 0.33]) { b.box(0.22, 0.03, 0.03, 0, 0, z, T.joint); for (const s of [-1, 1]) b.box(0.03, 0.07, 0.03, s * 0.095, 0, z, T.joint, false, s * -0.3); }
    trooper(K, b, 0, 0.3, PI, { sit: true, y: 0.222, L: [-0.05, 0.29, 0.03], R: [0.06, 0.36, 0.04], work: { s: 1, amp: 0.5, freq: 1.1, tool: (h, m) => h.box(0.05, 0.034, 0.003, m[0] + 0.02, m[1] + 0.02, m[2], TEAM_B) } }); for (const s of [-1, 1] as const) hauler(K, f, x + s * 0.19, z0 + 0.53, s, SUIT, s, { legs: 0x5a6450, hat: 'cap', hatColor: TEAM_A }); }
  // les ciseaux coupent le ruban d'honneur, tendu entre deux bornes ; le ministre fait semblant de les tenir
  { const x = 0.5, y = KY + 0.2, a = g.w(x, y, 0); g.add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10).rotateX(PI / 2), x, y, 0, T.joint); for (const s of [-1, 1]) { const draw = (q: Parts) => { const r = new Parts(); shear(new Lean(r, 0, 0, 0, 1.2, 0), s, 0, 0, 0); for (const m of r.body) q.body.push(m.rotateZ(s * 0.3).translate(...a)); }; if (K.fan) K.fan(draw, a, [0, 0, 1], s * 0.24, 0.35, 0); else draw(p); g.add(new THREE.TorusGeometry(0.045, 0.012, 4, 9), x - 0.03, y + s * 0.0, s * 0.03, STEEL); }
    const zs = [-0.78, -0.04]; for (const z of zs) { f.cyl(0.016, 0.02, 0.3, 7, RX, 0, z, T.hull); f.cyl(0.05, 0.055, 0.016, 9, RX, 0, z, T.joint); f.ball(0.026, RX, 0.32, z, T.neon, 'neon'); } const n = 6; for (let k = 0; k < n; k++) { const z = (u: number) => zs[0] + (zs[1] - zs[0]) * u, h = (u: number) => 0.27 - Math.sin(u * PI) * 0.03, a = k / n, b = (k + 1) / n; for (const s of [-1, 1]) { const q: V3[] = [[RX, h(a), z(a)], [RX, h(b), z(b)], [RX, h(b) - 0.045, z(b)], [RX, h(a) - 0.045, z(a)]]; facet(f, s > 0 ? q : q.reverse(), k % 2 ? TEAM_B : TEAM_A); } }
    for (const s of [-1, 1]) f.add(new THREE.ConeGeometry(0.034, 0.08, 5).rotateX((s * -PI) / 2), RX, 0.262, -0.18 + s * 0.045, TEAM_B); f.box(0.03, 0.03, 0.03, RX, 0.248, -0.18, TEAM_A); folk(S, f, 0.66, -0.12, 2.6, 0x2c3448, { legs: 0x2c3448, hat: 'top', hatColor: DARK, beard: [0xf0ece0, 0.01, 0.04], L: [-0.03, 0.16, 0.055], R: [0.035, 0.19, 0.055] }).plate(0.012, 0.05, 0.003, 0, 0.085, 0.019, TEAM_B); }
  // le discours : le colonel et son rouleau qui traverse la cour, l'auditoire endormi, celui qui s'est couché par terre
  { const h = f.sub(-0.74, 0.1, 0.5); h.cup(0.07, 0.08, 0.06, 8, 0, 0, 0, T.hull); h.wall(0.075, 0.075, 0.01, 8, 0, 0.045, 0, T.neon, 'neon'); h.box(0.07, 0.12, 0.03, 0, 0.0, 0.1, T.paint); trooper(K, h, 0, 0, 0, { y: 0.06, body: 0x5a5a3c, beard: [0xe8e4da, 0.012, 0.044], L: [-0.03, 0.17, 0.06], R: [0.05, 0.2, 0.05], work: { s: 1, amp: 0.5, freq: 0.7 } }); const P: V3[] = [[-0.03, 0.19, 0.075], [-0.03, 0.126, 0.13], [0.0, 0.02, 0.17], [0.02, 0.004, 0.3], [0.05, 0.004, 0.45], [0.02, 0.004, 0.6], [0.07, 0.004, 0.72]]; for (let k = 0; k < 6; k++) { const a = P[k], b = P[k + 1], w = 0.035; for (const s of [-1, 1]) { const q: V3[] = [[a[0] - w, a[1], a[2]], [b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]], [a[0] + w, a[1], a[2]]]; if (s > 0 || k < 2) facet(h, s > 0 ? q : q.reverse(), WHITE); } if (k > 1) for (let i = 0; i < 2; i++) { const u = 0.3 + i * 0.4; mark(h, a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, 0.05, 0.007, 0x8a909a, 0.0062); } } h.add(new THREE.CylinderGeometry(0.02, 0.02, 0.075, 7).rotateZ(PI / 2), 0.07, 0.022, 0.735, WHITE);
    for (const [x, z, a] of [[-0.46, 0.46, -2.2], [-0.36, 0.6, -2.4], [-0.46, 0.76, -2.5]]) { const b = f.sub(x, z, a); b.box(0.08, 0.012, 0.07, 0, 0.05, 0, T.hull); b.box(0.08, 0.09, 0.01, 0, 0.05, -0.036, T.hull); b.cyl(0.011, 0.011, 0.05, 5, 0, 0, 0, T.joint); b.cyl(0.035, 0.035, 0.006, 8, 0, 0, 0, T.joint); trooper(S, b, 0, 0, 0, { sit: true, y: 0.062, L: [-0.02, 0.1, 0.035], R: [0.02, 0.1, 0.035] }); } lying(f, -0.83, 0.012, 0.72, 0.4, SUIT, { pillow: TEAM_A }); }
  // le vin d'honneur : les verres levés d'avance, le robot serveur et son plateau, la table et ses petits-fours
  { for (const [x, z, a] of [[0.38, 0.3, -1.4], [0.46, 0.44, -1.7], [0.36, 0.58, -2.0]]) { const h = trooper(S, f, x, z, a, { L: [-0.045, 0.08, 0.02], R: [0.035, 0.19, 0.05] }); h.cone(0.012, 0.001, 4, 0.035, 0.19, 0.055, WHITE); h.wall(0.013, 0.005, 0.03, 6, 0.035, 0.2, 0.055, 0xd8f4fa); }
    const d = droid(f, 0.66, 0.44, -1.0, T, 0); d.tube([0.05, 0.09, 0], [0.06, 0.13, 0.07], 0.01, T.joint, false, 4); d.cyl(0.055, 0.055, 0.006, 10, 0.06, 0.14, 0.08, STEEL); for (let k = 0; k < 4; k++) d.wall(0.012, 0.005, 0.03, 5, 0.06 + Math.cos(k * 1.6) * 0.034, 0.146, 0.08 + Math.sin(k * 1.6) * 0.034, 0xffe28a);
    const h = f.sub(0.72, 0.76, -0.1); h.box(0.38, 0.012, 0.15, 0, 0.09, 0, WHITE); h.shell('tb', 0.382, 0.07, 0.152, 0, 0.02, 0, TEAM_A); h.box(0.384, 0.006, 0.154, 0, 0.02, 0, T.neon, 'neon'); let y = 0.102; for (const r of [0.055, 0.04, 0.025]) { h.cup(r, r, 0.028, 9, -0.09, y, 0, r === 0.04 ? 0xf8b8c8 : WHITE); y += 0.028; } h.ball(0.01, -0.09, y + 0.006, 0, RED); for (let k = 0; k < 8; k++) h.box(0.018, 0.014, 0.018, 0.03 + (k % 4) * 0.036, 0.102, -0.03 + (k >> 2) * 0.05, [0xe8a04a, 0x8ac85a, 0xe86a6a][k % 3]); }
  // le tournevis porte notre drapeau ; bornes de lumière, haies, l'arbre
  { const c = Math.cos(1.12), s = Math.sin(1.12), x = g.X(0.36 + 0.42 * c, 0), y = KY + KH - 0.06 + 0.42 * s, z = g.Z(0, -0.03); f.cyl(0.006, 0.006, 0.36, 5, x, y, z, 0xe4e2da); f.ball(0.013, x, y + 0.365, z, GOLD); f.box(0.24, 0.14, 0.005, x + 0.125, y + 0.21, z, TEAM_FLAG); }
  for (const x of [-0.92, 0.92]) { f.cyl(0.013, 0.017, 0.24, 6, x, 0, 0.86, T.hull); f.ball(0.024, x, 0.255, 0.86, T.neon, 'neon'); } for (const x of [-0.8, -0.5, 0.2, 0.5]) f.ball(0.07, x, 0.03, -0.86, x > 0 ? 0x74b060 : 0x82be6a, false, 1.4, 0.8, 0.9); tree(f, -0.86, -0.62, 0.8, 0x7ab868); for (let k = 0; k < 6; k++) tuft(f, -0.9 + k * 0.33, -0.94 + H(k, 87) * 0.08, k);
}
const SKIN5 = [0xf0c8a4, 0xe8b894, 0xc89870];
function far5(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN5[v], g = f.sub(KX, KZ), D = 0.143; f.box(1.86, 0.006, 0.98, 0, -0.009, 0.44, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.92, T.neon, 'neon'); const LY = knife(g, T, 2); g.add(new THREE.CircleGeometry(0.064, 8), 0.012, LY, 0.014, EYE[v]); g.add(new THREE.CircleGeometry(0.034, 6), 0.012, LY, 0.018, DARK);
  g.box(0.24, 0.24, 0.012, 0.33, KY + 0.06, D, WHITE); g.box(0.2, 0.2, 0.012, 0.33, KY + 0.08, D + 0.004, TEAM_EMBLEM); for (const x of [-0.42, -0.27]) g.box(0.07, 0.07, 0.012, x, KY + 0.205, D, LIT, 'neon'); g.box(0.1, 0.14, 0.012, -0.35, KY - 0.04, D, 0xbfe6f4, 'neon');
  f.add(new THREE.CylinderGeometry(0.034, 0.034, 0.3, 5, 1, true).rotateX(PI / 2), 0.02, 0.142, KZ + D + 0.17, 0xdfe5ec); bottle(f.sub(0.02, KZ + D + 0.35), WINE[v], 6); blob(f, 0.02, KZ + D + 0.67, 0.22, SUIT); for (const s of [-1, 1]) { blob(f, 0.02 + s * 0.22, KZ + D + 0.53, 0.05, SUIT); g.box(0.36, 0.04, 0.016, 0.66, KY + 0.18 + s * 0.045, 0, 0xd2d9e0, false, s * 0.3); }
  for (const z of [-0.78, -0.04]) f.box(0.035, 0.33, 0.035, RX, 0, z, T.hull); f.box(0.008, 0.045, 0.74, RX, 0.205, -0.41, TEAM_A); f.box(0.02, 0.06, 0.15, RX, 0.24, -0.18, TEAM_B); blob(f, 0.66, -0.12, 0.05, 0x2c3448);
  { const h = f.sub(-0.74, 0.1, 0.5); h.box(0.14, 0.06, 0.14, 0, 0, 0, T.hull); blob(h, 0, 0, 0.1, 0x5a5a3c); mark(h, 0.03, 0.45, 0.07, 0.56, WHITE, 0.003); } for (const [x, z] of [[-0.46, 0.46], [-0.36, 0.6], [-0.46, 0.76], [0.38, 0.3], [0.46, 0.44], [0.36, 0.58]]) blob(f, x, z, 0.05, SUIT); f.box(0.1, 0.2, 0.1, 0.66, 0, 0.44, T.hull); f.box(0.38, 0.1, 0.15, 0.72, 0, 0.76, TEAM_A); f.box(0.09, 0.09, 0.09, 0.63, 0.1, 0.76, WHITE);
  { const c = Math.cos(1.12), s = Math.sin(1.12), x = g.X(0.36 + 0.42 * c, 0), y = KY + KH - 0.06 + 0.42 * s, z = g.Z(0, -0.03); f.box(0.012, 0.36, 0.012, x, y, z, 0xe4e2da); f.box(0.24, 0.14, 0.006, x + 0.125, y + 0.21, z, TEAM_FLAG); } f.box(0.03, 0.14, 0.03, -0.86, 0, -0.62, C.darkwood); f.ball(0.1, -0.86, 0.2, -0.62, 0x7ab868);
}

/** La forge du front (2 × 2), de l'âge industriel (3) au futuriste (5) */
export function frontForgeModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.max(3, Math.min(5, age)) - 3, t = ((v % 3) + 3) % 3; [age3, age4, age5][a](p, K, t);
  if (K.far) [far3, far4, far5][a](K.far(), t);
}
