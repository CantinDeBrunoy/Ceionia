import * as THREE from 'three';
import { Parts } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, IRON, ROPE, H, dk, ladder, barrel, blob, lantern } from './maquette';
import { bicycle, cobbles, specks, tree } from './police';
import { folk } from './barber';
import { limb, helm, flames } from './fire';
import { tuft } from './health';
import { facet } from './garrison';
import { sector } from './senate';
import { at, bot } from './temple';
import { TEAM_A, TEAM_BANNER, TEAM_EMBLEM, TEAM_FLAG } from './teamPaint';

/**
 * L'obélisque de la victoire (2 × 2, Moyen Âge) façon maquette (chantier des bâtiments détaillés, lot 6b, 24 déc. 2026), de -1
 * à 1, l'avenue passe d'avant en arrière. Les arcs de triomphe des âges 3 à 5 (lot 14b, 25 déc. 2026) sont plus bas.
 * L'obélisque de pierre claire, sa bague et son pyramidion d'or viennent de l'ancien modèle. Il raconte la guerre des deux
 * îles, de bas en haut, et plus on monte, plus c'est exagéré : le sculpteur en est au chapitre où le chef étrangle un dragon,
 * et le chef, petit et ventru, pose en bas en gonflant ses biceps. Tout autour, les armes de l'ennemi ont trouvé un métier : sa
 * coque retournée abrite la buvette des anciens, sa catapulte est une balançoire, son bélier un banc, ses casques des pots de
 * fleurs, ses lances un étendoir, son drapeau une nappe
 */
const FOE = 0xc0392e, FOE2 = 0xa83226, ALLY = 0x2aa8a0, GOLD = C.gold, STEEL = 0xb8c0ca, LAUREL = 0x5f8f4a, LIT = 0xffc870, TAR = 0x6a4a34;

/** L'obélisque : son pied, sa hauteur, ses demi-largeurs en bas et en haut */
const BASE = 0.25, TALL = 1.0, W0 = 0.105, W1 = 0.066, half = (y: number) => W0 - ((W0 - W1) * (y - BASE)) / TALL;

/** Petit homme gravé, de la hauteur `h`, le bras levé (`arm`), sa lance ou son épée */
function carved(g: Lean, x: number, y: number, z: number, h: number, c: number, arm = 1, tool = 0) {
  g.plate(h * 0.26, h * 0.5, 0.008, x, y + h * 0.22, z, c); g.plate(h * 0.18, h * 0.2, 0.008, x, y + h * 0.76, z, dk(c, 1.15)); for (const s of [-1, 1]) g.plate(h * 0.09, h * 0.26, 0.006, x + s * h * 0.09, y, z, dk(c, 0.75));
  g.plate(h * 0.4, h * 0.09, 0.007, x + arm * h * 0.24, y + h * 0.6, z, c, false, arm * 0.5); if (tool) g.plate(h * 0.06, h * 0.9, 0.006, x + arm * h * 0.42, y + h * 0.35, z, tool);
}
/** Un épisode de la guerre, gravé et peint sur une face, à la hauteur `y` : la face regarde +z local */
function episode(g: Lean, n: number, y: number) {
  const z = half(y + 0.06) + 0.001, w = half(y) * 1.6;
  if (n === 0) { // les deux flottes : la nôtre, voile gonflée, la leur qui coule
    for (const [x, c, a] of [[-0.036, TEAM_A, 0], [0.038, FOE, 0.55]]) { g.plate(0.05, 0.014, 0.008, x, y + 0.028, z, TAR, false, a); g.plate(0.03, 0.036, 0.007, x + a * -0.02, y + 0.046, z, c, false, a); } for (let k = 0; k < 4; k++) g.plate(w / 5, 0.009, 0.01, (k - 1.5) * (w / 4), y + 0.014 + (k % 2) * 0.005, z, ALLY);
  } else if (n === 1) { // nos soldats et l'allié en rang, les lances droites
    for (let k = 0; k < 4; k++) carved(g, (k - 1.5) * 0.034, y + 0.012, z, 0.07, k % 2 ? ALLY : TEAM_A, 1, C.wood);
  } else if (n === 2) { // la tour ennemie qui brûle, l'échelle, un seul assaillant
    g.plate(0.045, 0.078, 0.008, 0.03, y + 0.012, z, FOE2); for (const s of [-1, 0, 1]) g.plate(0.011, 0.012, 0.008, 0.03 + s * 0.017, y + 0.09, z, FOE2); g.plate(0.02, 0.03, 0.01, 0.03, y + 0.1, z, 0xff9a3a, false, 0.785); g.plate(0.008, 0.09, 0.006, -0.008, y + 0.01, z, GOLD, false, -0.3); carved(g, -0.04, y + 0.012, z, 0.075, TEAM_A, 1, STEEL);
  } else if (n === 3) { // le chef, deux fois plus grand, met trois ennemis en fuite
    carved(g, -0.032, y + 0.008, z, 0.115, TEAM_A, 1, STEEL); g.plate(0.024, 0.012, 0.009, -0.032, y + 0.12, z, GOLD); for (let k = 0; k < 2; k++) carved(g, 0.022 + k * 0.026, y + 0.01, z, 0.048, FOE, 1);
  } else if (n === 4) { // le chef étrangle un dragon
    carved(g, -0.03, y + 0.006, z, 0.125, TEAM_A, 1); g.plate(0.026, 0.013, 0.009, -0.03, y + 0.128, z, GOLD); for (const [x, u, a] of [[0.02, 0.02, 0.6], [0.036, 0.05, -0.5], [0.018, 0.08, 0.7]]) g.plate(0.04, 0.017, 0.009, x, y + u, z, 0x4a8a4a, false, a); g.plate(0.024, 0.02, 0.01, 0.034, y + 0.104, z, 0x5a9a54); g.plate(0.01, 0.01, 0.01, 0.05, y + 0.1, z, 0xff9a3a);
  } else { // le chef sur le soleil
    g.plate(0.05, 0.05, 0.007, 0, y + 0.012, z, GOLD, false, 0.785); carved(g, 0, y + 0.05, z, 0.055, TEAM_A, 1, STEEL);
  }
}
/** Roue pleine de charroi, dans le plan yz local */
function disc(g: Lean, x: number, y: number, z: number, r: number, c: number) { g.add(new THREE.CylinderGeometry(r, r, 0.016, 8).rotateZ(PI / 2), x, y, z, c); g.box(0.022, r * 0.5, r * 0.5, x, y - r * 0.25, z, dk(c, 1.4)); }
/** Couronne de laurier et son nœud doré, plaquée face à +z local */
function wreath(g: Lean, x: number, y: number, z: number, r: number) { g.add(new THREE.TorusGeometry(r, r * 0.28, 3, 9), x, y, z, LAUREL); g.plate(r * 0.6, r * 0.5, 0.01, x, y - r * 1.45, z, GOLD); }

/**
 * Coque de navire retournée, longue de `2 * L` selon x local, relevée vers +z (le bord de devant à la hauteur `up`) : ses
 * bordages de deux bruns, sa quille, les boucliers ronds encore cloués dessus
 */
function hull(f: Lean, L: number, up: number) {
  const sec: [number, number][] = [[-0.18, 0], [-0.17, 0.13], [-0.1, 0.27], [0.0, 0.32], [0.11, up + 0.07], [0.17, up]], n = 6;
  const at = (i: number, j: number): V3 => { const u = -1 + (2 * i) / n, s = Math.pow(1 - u * u, 0.55) * 0.92 + 0.08; return [u * L, sec[j][1] * (0.5 + 0.5 * s), sec[j][0] * s]; };
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < sec.length; j++) quad(f.p, f.w(...at(i, j)), f.w(...at(i + 1, j)), f.w(...at(i + 1, j + 1)), f.w(...at(i, j + 1)), dk(j === 3 ? FOE : TAR, 0.88 + ((i * 3 + j * 5) % 4) * 0.09), false, true);
  for (let i = 0; i < n; i++) { const a = at(i, 3), b = at(i + 1, 3); f.tube([a[0], a[1] + 0.006, a[2]], [b[0], b[1] + 0.006, b[2]], 0.012, dk(TAR, 0.7), false, 4); }
}

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), STONE = [0xeee6d4, 0xe6c4a0, 0xc4cad2][v], PALE = [0xf7f1e4, 0xf2dabc, 0xdde1e6][v], PAV = [0xe2d6bc, 0xdcc4a4, 0xc6c6c4][v], SHADE = dk(STONE, 0.82), WOOD = [0xb08050, 0x9a6e48, 0xb8905e][v], zc = -0.06;
  // l'esplanade, l'avenue qui la traverse
  f.box(1.36, 0.004, 1.3, 0, -0.007, 0, dk(PAV, 0.88)); cobbles(f, -0.67, 0.67, -0.64, 0.64, 7, 6, PAV, 21, 0.12); f.box(0.4, 0.004, 0.32, 0, -0.008, 0.8, dk(PAV, 0.82)); f.box(0.4, 0.004, 0.32, 0, -0.008, -0.8, dk(PAV, 0.82)); cobbles(f, -0.19, 0.19, 0.66, 0.95, 3, 3, dk(PAV, 0.94), 23, 0.05); cobbles(f, -0.19, 0.19, -0.95, -0.66, 3, 3, dk(PAV, 0.94), 24, 0.05);
  const o = f.sub(0, zc);
  // le socle à degrés, ses couronnes, la plaque d'or, quatre bornes à boule dorée
  o.shell('b', 0.62, 0.045, 0.62, 0, 0, 0, STONE); o.shell('b', 0.48, 0.045, 0.48, 0, 0.045, 0, PALE); o.shell('b', 0.32, 0.13, 0.32, 0, 0.09, 0, STONE); o.shell('b', 0.35, 0.03, 0.35, 0, 0.22, 0, SHADE);
  for (let k = 0; k < 4; k++) { const g = o.sub(0, 0, (k * PI) / 2); if (k) wreath(g, 0, 0.165, 0.163, 0.034); else { g.plate(0.2, 0.08, 0.008, 0, 0.115, 0.162, GOLD); for (let i = 0; i < 3; i++) g.plate(0.15 - i * 0.03, 0.007, 0.006, 0, 0.175 - i * 0.022, 0.167, dk(GOLD, 0.6)); } }
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { o.shell('b', 0.06, 0.05, 0.06, a * 0.272, 0.045, b * 0.272, SHADE); o.ball(0.03, a * 0.272, 0.118, b * 0.272, GOLD); }
  // l'obélisque : le fût effilé, la bague d'or, les cinq chapitres de l'épopée sur les quatre faces, séparés de filets dorés
  o.add(new THREE.CylinderGeometry(W1 * Math.SQRT2, W0 * Math.SQRT2, TALL, 4, 1, true).rotateY(PI / 4).translate(0, TALL / 2, 0), 0, BASE, 0, PALE); o.shell('b', 0.25, 0.028, 0.25, 0, BASE, 0, GOLD);
  for (let k = 0; k < 4; k++) {
    const g = o.sub(0, 0, (k * PI) / 2);
    for (let i = 0; i < 6; i++) { const y = BASE + 0.045 + i * 0.158; g.plate(half(y) * 1.98, 0.008, 0.006, 0, y - 0.008, half(y) + 0.001, i ? SHADE : dk(GOLD, 0.9)); if (i < [6, 5, 4, 3][k]) episode(g, k === 0 ? i : k === 1 ? [1, 2, 0, 4, 3][i] : k === 2 ? [2, 0, 1, 3][i] : [0, 1, 3][i], y); }
  }
  const top = BASE + TALL; o.shell('b', W1 * 2.3, 0.02, W1 * 2.3, 0, top, 0, GOLD); o.add(new THREE.ConeGeometry(W1 * 1.5, 0.13, 4, 1, true).rotateY(PI / 4), 0, top + 0.085, 0, GOLD); for (let k = 0; k < 4; k++) o.shell('tb', 0.007, 0.1, 0.007, Math.sin((k * PI) / 4) * -0.05, top + 0.165 - Math.cos((k * PI) / 4) * 0.05, 0, GOLD, false, (-k * PI) / 4); o.ball(0.019, 0, top + 0.165, 0, GOLD);
  // l'échafaudage contre la face de gauche : le sculpteur, son maillet, l'aide qui monte le panier, le plan
  {
    const g = o.sub(-0.24, 0), y1 = 0.42, y2 = 0.79;
    for (const x of [-0.09, 0.09]) for (const z of [-0.16, 0.16]) g.tube([x, 0.0, z], [x, y2 + 0.16, z], 0.007, WOOD, false, 4); for (const y of [y1, y2]) { g.box(0.22, 0.012, 0.36, 0, y, 0, dk(WOOD, 1.1)); for (const z of [-0.16, 0.16]) g.box(0.22, 0.01, 0.01, 0, y - 0.012, z, WOOD); }
    for (const x of [-0.09]) { g.box(0.007, 0.007, 0.34, x, y2 + 0.13, 0, WOOD); g.box(0.007, 0.007, 0.34, x, y1 + 0.13, 0, WOOD); } g.tube([-0.09, 0.02, -0.16], [-0.09, y1, 0.16], 0.005, WOOD, false, 3); g.tube([-0.09, y1, 0.16], [-0.09, y2, -0.16], 0.005, WOOD, false, 3);
    ladder(p, g.w(-0.05, 0, 0.27), g.w(-0.05, y1 + 0.05, 0.175), 5, WOOD); 
    const hammer = (q: Lean, h: V3) => { q.box(0.007, 0.05, 0.007, h[0], h[1] - 0.01, h[2], WOOD); q.box(0.036, 0.02, 0.02, h[0], h[1] + 0.034, h[2], 0x8a8f98); };
    folk(K, g, 0.02, 0.05, PI / 2 - 0.2, 0xd8b880, { y: y2 + 0.012, apron: 0x7a5236, hat: 'cap', hatColor: 0xe8e0cc, L: [-0.02, 0.15, 0.07], R: [0.04, 0.17, 0.03], work: { s: 1, amp: 0.5, freq: 1.7, tool: hammer } }).tube([-0.02, 0.15, 0.06], [-0.018, 0.155, 0.1], 0.004, STEEL, false, 3);
    // la poulie, sa corde, le panier d'outils et de saucissons
    g.box(0.18, 0.012, 0.012, -0.1, y2 + 0.15, 0.16, WOOD); g.tube([-0.18, 0.4, 0.16], [-0.18, y2 + 0.15, 0.16], 0.0025, ROPE, false, 3); { const piv = g.w(-0.18, y2 + 0.15, 0.16), q = g.on(K.sway(piv, [0, 0, 1], 0.05, 0.6), piv); q.wall(0.034, 0.026, 0.045, 7, -0.18, 0.355, 0.16, 0xb8905a); q.box(0.04, 0.012, 0.012, -0.18, 0.4, 0.16, 0xa8483a, false, 0.3); q.box(0.006, 0.05, 0.006, -0.17, 0.38, 0.15, WOOD, false, -0.3); }
    folk(K, g, -0.18, 0.27, PI, 0x7a9a58, { L: [-0.012, 0.18, 0.045], R: [0.012, 0.22, 0.045], work: { s: 1, amp: 0.35, freq: 0.9 } }); for (let k = 0; k < 4; k++) g.box(0.03 + H(k, 5) * 0.02, 0.016, 0.026, 0.02 + (H(k, 6) - 0.5) * 0.16, 0, (H(k, 7) - 0.5) * 0.24, PALE, false, 0, k);
  }
  // le chef pose pour le sculpteur : une caisse, une couronne, un ventre, deux biceps ; sa cape, le page et son miroir
  {
    const g = f.sub(-0.5, 0.52, 0.6, 1.25); g.shell('b', 0.13, 0.055, 0.11, 0, 0, 0, C.wood); g.plate(0.13, 0.008, 0.006, 0, 0.025, 0.056, C.darkwood);
    const q = folk(K, g, 0, 0, 0, TEAM_A, { y: 0.055, legs: 0xe8d8b8, beard: [0x8a5a30, 0.03, 0.036], L: [-0.075, 0.2, 0.01], R: [0.075, 0.2, 0.01] }); for (const s of [-1, 1]) { q.tube([s * 0.075, 0.2, 0.01], [s * 0.05, 0.255, 0.012], 0.013, 0xe8b894, false, 5); q.ball(0.016, s * 0.058, 0.2, 0.008, TEAM_A); } q.ball(0.034, 0, 0.152, 0.012, TEAM_A, false, 1, 0.9, 0.95, 1); q.wall(0.035, 0.035, 0.01, 8, 0, 0.128, 0.004, GOLD); q.shell('bf', 0.064, 0.13, 0.012, 0, 0.065, -0.024, FOE); q.wall(0.023, 0.02, 0.02, 7, 0, 0.226, 0, GOLD);
    const m = folk(K, g, 0.2, 0.1, -2.0, 0xf2c84b, { L: [-0.02, 0.13, 0.05], R: [0.02, 0.13, 0.05] }); m.box(0.07, 0.09, 0.008, 0, 0.1, 0.058, GOLD); m.box(0.056, 0.076, 0.004, 0, 0.107, 0.064, 0xd8ecf4);
  }
  // la buvette des anciens, sous la coque du navire amiral : la quille au ciel, les boucliers, la lanterne, les tablées
  {
    const g = f.sub(0.64, -0.42, 0.28); hull(g, 0.33, 0.235); for (const x of [-0.17, 0.17]) limb(g, [x, 0, 0.17], [x * 0.95, 0.23, 0.14], 0.009, 0.008, WOOD, 4);
    for (const [x, c] of [[-0.13, GOLD], [0.02, 0xf0e4d0], [0.15, GOLD]]) { const q = new THREE.CylinderGeometry(0.036, 0.036, 0.01, 8).rotateX(1.05); g.add(q, x, 0.322 - Math.abs(x) * 0.14, 0.075 - Math.abs(x) * 0.1, FOE2); g.ball(0.011, x, 0.334 - Math.abs(x) * 0.14, 0.081 - Math.abs(x) * 0.1, c); }
    // la figure de proue, vexée, sert de portemanteau
    limb(g, [-0.31, 0.12, 0], [-0.36, 0.25, 0.02], 0.018, 0.012, FOE, 5); g.box(0.055, 0.034, 0.032, -0.375, 0.24, 0.024, FOE); g.box(0.02, 0.008, 0.034, -0.395, 0.246, 0.024, GOLD); g.cyl(0.032, 0.032, 0.006, 7, -0.36, 0.274, 0.022, 0xc8a868); g.cup(0.017, 0.02, 0.02, 6, -0.36, 0.28, 0.022, 0xc8a868);
    g.box(0.24, 0.014, 0.07, 0, 0.075, 0.2, C.wood); for (const s of [-1, 1]) g.box(0.014, 0.075, 0.055, s * 0.1, 0, 0.2, C.darkwood); for (const x of [-0.08, 0.02, 0.08]) g.wall(0.012, 0.01, 0.024, 5, x, 0.089, 0.2, 0xd8b070); barrel(g, 0.22, 0, 0.0, 0.045, 0.1); lantern(p, ...g.w(0.0, 0.2, 0.17));
    folk(K, g, -0.07, 0.11, 0, TEAM_A, { sit: true, y: 0.055, beard: [0xe8e4dc, 0.05], hair: 0xe8e4dc, R: [0.05, 0.17, 0.05], L: [-0.05, 0.19, 0.045], work: { s: 1, amp: 0.4, freq: 1.2 } }); folk(K, g, 0.07, 0.11, 0, ALLY, { sit: true, y: 0.055, hair: 0xf8f6f0, beard: [0xd8d4cc, 0.03], R: [0.03, 0.13, 0.05] });
  }
  // les enfants rejouent la bataille devant la coque : épées de bois, un casque trop grand
  {
    const g = f.sub(0.64, 0.04, 0.3), stick = (q: Lean, h: V3) => { q.box(0.008, 0.1, 0.006, h[0], h[1], h[2], 0xd8b878); q.box(0.03, 0.007, 0.007, h[0], h[1] + 0.022, h[2], 0xb8905a); };
    const a = folk(K, g, -0.08, 0, PI / 2, 0xe8a04a, { legs: 0x6a5238, step: 0.03, R: [0.035, 0.17, 0.055], work: { s: 1, amp: 0.45, freq: 1.6, tool: stick } }); helm(a, 0.004, FOE, true); folk(K, g, 0.09, 0.01, -PI / 2, 0x6a9a5a, { legs: 0x5a4636, step: 0.03, L: [-0.035, 0.17, 0.055], work: { s: -1, amp: 0.45, freq: 1.6, phase: 1.4, tool: stick } });
  }
  // la catapulte ennemie est devenue une balançoire : le bras, les cordes, la petite qui s'envole, l'aînée qui pousse
  {
    const g = f.sub(-0.7, -0.1, 0.25); for (const s of [-1, 1]) { g.box(0.03, 0.03, 0.42, s * 0.09, 0.02, 0, dk(FOE, 0.9)); limb(g, [s * 0.09, 0.04, 0.1], [s * 0.08, 0.27, 0], 0.012, 0.01, C.wood, 4); limb(g, [s * 0.09, 0.04, -0.12], [s * 0.08, 0.27, 0], 0.012, 0.01, C.wood, 4); for (const z of [-0.15, 0.15]) disc(g, s * 0.115, 0.045, z, 0.045, C.darkwood); }
    g.box(0.2, 0.024, 0.024, 0, 0.262, 0, C.darkwood); g.box(0.18, 0.02, 0.02, 0, 0.03, -0.17, C.wood); limb(g, [0, 0.13, -0.2], [0, 0.44, 0.27], 0.016, 0.011, WOOD, 5); g.box(0.07, 0.07, 0.07, 0, 0.06, -0.21, dk(TAR, 0.9)); for (const [x, z] of [[-0.016, -0.2], [0.018, -0.215]]) g.ball(0.026, x, 0.138, z, 0xe8862e); // (le contrepoids : des citrouilles)
    const piv = g.w(0, 0.43, 0.26), q = g.on(K.sway(piv, [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.32, 0.45), piv); for (const s of [-1, 1]) q.tube([0, 0.43, 0.26], [s * 0.036, 0.1, 0.26], 0.003, ROPE, false, 3); q.box(0.09, 0.01, 0.04, 0, 0.092, 0.26, WOOD);
    // (la petite est du voyage : elle est dessinée dans la pièce qui se balance)
    q.shell('b', 0.048, 0.062, 0.032, 0, 0.11, 0.26, 0xf2a6c8); q.shell('tb', 0.03, 0.032, 0.03, 0, 0.172, 0.26, 0xf0c8a4); q.shell('b', 0.034, 0.013, 0.034, 0, 0.2, 0.26, 0xd8a03a); for (const s of [-1, 1]) { q.shell('b', 0.018, 0.018, 0.06, s * 0.013, 0.098, 0.295, 0x8a5a7a); q.box(0.012, 0.012, 0.03, s * 0.034, 0.14, 0.26, 0xf0c8a4); q.box(0.012, 0.03, 0.012, s * 0.022, 0.176, 0.245, 0xd8a03a); }
    folk(K, g, 0.0, 0.1, 0, 0x5a7ac8, { skirt: 0x5a7ac8, long: true, L: [-0.025, 0.15, 0.06], R: [0.025, 0.15, 0.06] });
  }
  // le drapeau de l'ennemi fait une très bonne nappe : le pique-nique, le fromage, la fourmi n'a pas été invitée
  {
    const g = f.sub(0.56, 0.52, 0.35); g.box(0.36, 0.004, 0.26, 0, 0.002, 0, FOE); g.add(new THREE.CircleGeometry(0.07, 8).rotateX(-PI / 2), 0, 0.0075, 0, 0xf0e4d0); for (const s of [-1, 1]) g.box(0.12, 0.003, 0.02, 0, 0.0065, 0, FOE2, false, 0, s * 0.785);
    g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 8, 1, false, 0.5, 5.2), 0.09, 0.02, 0.05, 0xf2cc5a); g.shell('b', 0.07, 0.024, 0.026, 0.08, 0.008, -0.05, 0xc88a4a); g.cyl(0.018, 0.012, 0.03, 6, -0.04, 0.008, 0.07, 0x8a3a4a); { const h = g.sub(-0.13, -0.09, 0.7); h.shell('t', 0.07, 0.035, 0.05, 0, 0.008, 0, 0xc09a62); h.box(0.004, 0.035, 0.05, 0, 0.04, 0, 0xa8824e); }
    folk(K, g, -0.12, 0.03, PI / 2, 0xe8d8b0, { sit: true, y: 0.02, legs: 0x6a5238, R: [0.04, 0.12, 0.05], beard: [0x6a4a2a, 0.02] }); folk(K, g, 0.0, -0.13, 0.2, 0x9a5a8a, { sit: true, y: 0.02, skirt: 0x9a5a8a, long: true, L: [-0.03, 0.11, 0.05] });
  }
  // les gardes de l'avenue : l'un veille, un pigeon sur le casque ; l'autre dort debout sur sa lance
  for (const s of [-1, 1]) {
    const g = folk(K, f, s * 0.24, 0.78, 0, TEAM_A, { legs: 0x4a4640, R: s > 0 ? [0.048, 0.12, 0.03] : [0.012, 0.13, 0.05], L: s > 0 ? undefined : [-0.008, 0.12, 0.05] }); helm(g, 0.004, STEEL, s < 0); g.tube([s > 0 ? 0.048 : 0.002, 0, s > 0 ? 0.03 : 0.055], [s > 0 ? 0.048 : 0.002, 0.3, s > 0 ? 0.03 : 0.055], 0.0045, C.darkwood, false, 4); g.wall(0, 0.011, 0.034, 4, s > 0 ? 0.048 : 0.002, 0.3, s > 0 ? 0.03 : 0.055, STEEL);
    if (s > 0) { g.ball(0.014, 0, 0.214, 0, 0xa8acb4, false, 0.9, 0.8, 1.4); g.ball(0.009, 0, 0.228, 0.014, 0x7a808c); }
    // les casques de l'ennemi, retournés le long de l'avenue, font des pots de fleurs
    for (let k = 0; k < 2; k++) { const x = s * (0.24 + k * 0.17), z = 0.93 - k * 0.02; f.shell('b', 0.05, 0.02, 0.05, x, 0, z, STONE); f.wall(0.036, 0.018, 0.035, 7, x, 0.02, z, k ? FOE2 : STEEL); f.ball(0.032, x, 0.06, z, LEAF, false, 1, 0.6, 1); for (let i = 0; i < 2; i++) f.ball(0.015, x + (i - 0.5) * 0.03, 0.082, z + (i % 2) * 0.012, [0xf2c84b, 0xf2a6c8, 0xffffff][(i + k) % 3]); }
  }
  // l'étendoir : trois lances ennemies, la lessive d'une grande famille, la lavandière ; un chat sur le bouclier au soleil
  {
    const g = f.sub(-0.55, -0.72, 0.1); for (const x of [-0.27, 0.02, 0.29]) { g.tube([x, 0, 0], [x, 0.28, 0], 0.006, C.darkwood, false, 4); g.wall(0, 0.013, 0.04, 4, x, 0.28, 0, STEEL); g.box(0.034, 0.05, 0.004, x + 0.02, 0.225, 0, FOE); } for (const [a, b] of [[-0.27, 0.02], [0.02, 0.29]]) g.tube([a, 0.215, 0], [b, 0.215, 0], 0.002, ROPE, false, 3);
    for (const [x, w, h, c] of [[-0.2, 0.06, 0.1, 0xf4f0e6], [-0.12, 0.05, 0.075, 0xf2c84b], [-0.05, 0.05, 0.12, 0xf4f0e6], [0.09, 0.09, 0.11, 0xa8c4e0], [0.19, 0.04, 0.05, 0xf4f0e6], [0.24, 0.04, 0.05, 0xe88a8a]]) g.box(w, h, 0.005, x, 0.213 - h, 0.0, c);
    folk(K, g, 0.12, -0.1, 0.0, 0xc86a4a, { skirt: 0x8a6a4a, apron: 0xf4f0e6, long: true, L: [-0.05, 0.2, 0.05], R: [0.05, 0.2, 0.05] }); g.wall(0.04, 0.03, 0.035, 7, -0.02, 0, -0.1, 0xc09a62); g.box(0.045, 0.012, 0.045, -0.02, 0.03, -0.1, 0xf4f0e6);
    { const q = g.sub(0.02, 0.14, 0.4); q.cyl(0.06, 0.05, 0.012, 9, 0, 0, 0, FOE); q.ball(0.024, 0, 0.022, 0, 0xe8a04a, false, 1.4, 0.7, 1); q.ball(0.014, 0.03, 0.03, 0.006, 0xe8a04a); }
  }
  // au dos, le bélier : un tronc à tête de fer sur ses roues, le meilleur banc du quartier
  {
    const g = f.sub(0.52, -0.84, PI + 0.05); g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.46, 8).rotateZ(PI / 2), 0, 0.09, 0, C.wood); for (const x of [-0.16, 0.16]) { g.box(0.03, 0.05, 0.07, x, 0.03, 0, C.darkwood); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 7).rotateX(PI / 2), x, 0.034, s * 0.06, C.darkwood); } g.box(0.06, 0.066, 0.066, 0.25, 0.058, 0, IRON); for (const s of [-1, 1]) g.add(new THREE.TorusGeometry(0.022, 0.008, 3, 6), 0.25, 0.1, s * 0.04, dk(STEEL, 0.8));
    folk(K, g, -0.08, 0, 0, 0x7a5a8a, { sit: true, y: 0.122, skirt: 0x7a5a8a, hair: 0xe8e4dc, long: true, L: [-0.02, 0.2, 0.05], R: [0.02, 0.2, 0.05] }); folk(K, g, 0.05, 0, 0, 0x6a7a4a, { sit: true, y: 0.122, bald: true, beard: [0xe8e4dc, 0.04] });
  }
  // les vasques de feu au pied du socle, les bannières du joueur, les cyprès, l'herbe
  for (const s of [-1, 1]) { f.wall(0.012, 0.03, 0.11, 4, s * 0.25, 0, 0.4, IRON); f.wall(0.046, 0.018, 0.03, 7, s * 0.25, 0.11, 0.4, dk(IRON, 1.2)); flames(f, s * 0.25, 0.125, 0.4, 0.55, 3, 3 + s); }
  K.smoke(...f.w(0.27, 0.26, 0.42), 1);
  for (const s of [-1, 1]) { f.tube([s * 0.5, 0, -0.56], [s * 0.5, 0.42, -0.56], 0.006, C.darkwood, false, 4); f.box(0.11, 0.008, 0.008, s * 0.5, 0.4, -0.55, GOLD); f.box(0.095, 0.17, 0.004, s * 0.5, 0.23, -0.55, TEAM_BANNER); }
  for (const [x, z, h] of [[-0.88, -0.5, 0.44], [0.9, -0.76, 0.4], [-0.92, 0.36, 0.4], [0.92, 0.72, 0.36]]) { f.wall(0.008, 0.01, 0.04, 3, x, 0, z, C.darkwood); f.wall(0.05, 0.032, h * 0.35, 6, x, 0.03, z, 0x5f8a52); f.wall(0, 0.05, h * 0.65, 6, x, 0.03 + h * 0.35, z, 0x6a9a5a); }
  for (const [x, z, k] of [[-0.84, 0.72, 1], [0.9, 0.4, 2], [-0.8, -0.9, 3], [0.2, -0.93, 4], [-0.62, 0.8, 5]]) tuft(f, x, z, k);
  specks(o.sub(0, 0, 0), -0.3, 0.3, 0.008, 0.02, 0.311, 4, STONE, 61, 0.05, 0.02);
  if (K.far) far(K.far(), STONE, PALE, PAV, WOOD, zc);
}
/** De loin : l'obélisque et ses bandes peintes, la coque, la catapulte, le drapeau-nappe, le monde */
function far(q: Parts, STONE: number, PALE: number, PAV: number, WOOD: number, zc: number) {
  const f = new Lean(q), o = f.sub(0, zc); f.box(1.36, 0.006, 1.3, 0, -0.004, 0, PAV); f.box(0.4, 0.006, 1.9, 0, -0.005, 0, dk(PAV, 0.9));
  o.shell('b', 0.62, 0.05, 0.62, 0, 0, 0, STONE); o.shell('b', 0.48, 0.045, 0.48, 0, 0.045, 0, PALE); o.shell('b', 0.33, 0.16, 0.33, 0, 0.09, 0, STONE); o.add(new THREE.CylinderGeometry(W1 * Math.SQRT2, W0 * Math.SQRT2, TALL, 4, 1, true).rotateY(PI / 4).translate(0, TALL / 2, 0), 0, BASE, 0, PALE); o.shell('b', 0.25, 0.028, 0.25, 0, BASE, 0, GOLD); o.plate(0.2, 0.08, 0.008, 0, 0.115, 0.166, GOLD);
  for (let k = 0; k < 4; k++) { const g = o.sub(0, 0, (k * PI) / 2); for (let i = 0; i < 5; i++) { const y = BASE + 0.045 + i * 0.158, z = half(y + 0.05) + 0.002; g.plate(0.05, 0.08, 0.006, -0.026, y + 0.02, z, TEAM_A); g.plate(0.04, 0.06, 0.006, 0.03, y + 0.02, z, [FOE, ALLY, FOE2, FOE, 0x4a8a4a][(i + k) % 5]); } }
  o.shell('b', W1 * 2.3, 0.02, W1 * 2.3, 0, BASE + TALL, 0, GOLD); o.add(new THREE.ConeGeometry(W1 * 1.5, 0.13, 4, 1, true).rotateY(PI / 4), 0, BASE + TALL + 0.085, 0, GOLD); o.ball(0.03, 0, BASE + TALL + 0.165, 0, GOLD);
  { const g = o.sub(-0.24, 0); for (const x of [-0.09, 0.09]) for (const z of [-0.16, 0.16]) g.shell('tb', 0.012, 0.95, 0.012, x, 0, z, WOOD); for (const y of [0.42, 0.79]) g.box(0.22, 0.014, 0.36, 0, y, 0, WOOD); blob(g, 0.02, 0.05, 0.8, 0xd8b880); blob(g, -0.18, 0.27, 0.03, 0x7a9a58); }
  { const g = f.sub(0.64, -0.42, 0.28); g.add(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 6, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-0.35).scale(1, 1.3, 1), 0, 0.11, 0, TAR); g.box(0.5, 0.012, 0.05, 0, 0.315, 0.0, FOE); g.box(0.24, 0.09, 0.07, 0, 0, 0.2, C.wood); g.box(0.04, 0.05, 0.03, 0, 0.17, 0.17, LIT, true); for (const [x, c] of [[-0.07, TEAM_A], [0.07, ALLY]]) blob(g, x, 0.13, 0.05, c); }
  { const g = f.sub(-0.7, -0.1, 0.25); g.box(0.22, 0.06, 0.42, 0, 0, 0, dk(FOE, 0.9)); limb(g, [0, 0.13, -0.2], [0, 0.44, 0.27], 0.018, 0.014, WOOD, 3); for (const s of [-1, 1]) limb(g, [s * 0.09, 0.04, 0], [s * 0.08, 0.27, 0], 0.014, 0.014, C.wood, 3); blob(g, 0, 0.1, 0.03, 0x5a7ac8); }
  f.sub(0.56, 0.52, 0.35).box(0.36, 0.008, 0.26, 0, 0, 0, FOE); f.box(0.13, 0.055, 0.11, -0.5, 0, 0.52, C.wood); f.sub(0.52, -0.84, PI).box(0.5, 0.11, 0.07, 0, 0.01, 0, C.wood);
  for (const [x, y, z, c] of [[-0.5, 0.08, 0.52, TEAM_A], [-0.3, 0.03, 0.44, 0xf2c84b], [0.57, 0.03, 0.06, 0xe8a04a], [0.73, 0.03, 0.02, 0x6a9a5a], [0.45, 0, 0.57, 0xe8d8b0], [0.52, 0, 0.4, 0x9a5a8a], [-0.24, 0.03, 0.78, TEAM_A], [0.24, 0.03, 0.78, TEAM_A], [0.6, 0.1, -0.84, 0x7a5a8a], [0.47, 0.1, -0.84, 0x6a7a4a], [-0.42, 0.03, -0.82, 0xc86a4a]]) blob(f, x, z, y, c);
  { const g = f.sub(-0.55, -0.72, 0.1); for (const x of [-0.27, 0.02, 0.29]) g.shell('tb', 0.01, 0.3, 0.01, x, 0, 0, C.darkwood); g.box(0.22, 0.1, 0.006, -0.12, 0.11, 0, 0xf4f0e6); g.box(0.16, 0.09, 0.006, 0.15, 0.12, 0, 0xa8c4e0); }
  for (const s of [-1, 1]) { f.wall(0.046, 0.02, 0.14, 4, s * 0.27, 0, 0.42, IRON); f.wall(0, 0.04, 0.1, 4, s * 0.27, 0.14, 0.42, 0xff9a3a, true); f.box(0.095, 0.17, 0.006, s * 0.5, 0.23, -0.55, TEAM_BANNER); f.shell('tb', 0.012, 0.42, 0.012, s * 0.5, 0, -0.56, C.darkwood); for (let k = 0; k < 2; k++) f.box(0.05, 0.09, 0.05, s * (0.24 + k * 0.17), 0, 0.92, k ? FOE2 : STEEL); }
  for (const [x, z, h] of [[-0.88, -0.5, 0.44], [0.9, -0.76, 0.4], [-0.92, 0.36, 0.4], [0.92, 0.72, 0.36]]) f.wall(0, 0.05, h, 4, x, 0.02, z, 0x64925a);
}
// ---------- Les arcs, de l'âge industriel au futur : il manque toujours un cheval ----------

/**
 * Le fil : les quatre chevaux d'or du char s'ennuient là-haut, et il en manque toujours un. Âge industriel, il est descendu
 * brouter le massif, l'aurige tire sur sa rêne depuis le toit. Moderne, l'arc est au milieu d'un rond-point où les voitures
 * tournent sans jamais trouver la sortie, une famille vit dans son camion, et le cheval trotte parmi elles ; à sa place, on a
 * attelé une bicyclette. Futur, notre géant et celui de l'allié se donnent les mains par-dessus l'avenue, comme au jeu du
 * pont, le char posé dessus : le quatrième cheval a trouvé ses ailes. Rien au sol sous l'arche : c'est l'avenue
 */
const AW = 0.55, AR = 0.17, AS = 0.4, AH = 0.76, AD = 0.21, AY = 0.04, TOP = AY + AH + 0.29, TEAL = 0x2aa8a0;
/** Le cheval d'or, tourné vers +z local : au trot, à brouter, ou les ailes ouvertes */
function steed(g: Lean, c: number, pose: 'trot' | 'broute' | 'vole' = 'trot') {
  const d = dk(c, 0.82), graze = pose === 'broute', fly = pose === 'vole';
  limb(g, [0, 0.118, -0.05], [0, 0.114, 0.05], 0.037, 0.033, c, 7); g.ball(0.041, 0, 0.12, -0.052, c, false, 0.95, 1, 0.9); g.ball(0.038, 0, 0.114, 0.05, c, false, 0.95, 1, 0.9);
  const n1: V3 = graze ? [0, 0.075, 0.135] : [0, 0.205, 0.115]; limb(g, [0, 0.115, 0.055], n1, 0.036, 0.022, c, 5); for (const t of [0.12, 0.42, 0.72]) g.add(new THREE.BoxGeometry(0.012, 0.03, 0.044), 0, 0.15 + (n1[1] - 0.128) * t, 0.05 + (n1[2] - 0.07) * t - (graze ? 0 : 0.02), d, false, 0, graze ? 0.75 : -0.95);
  g.add(new THREE.BoxGeometry(0.034, 0.038, 0.082), 0, graze ? 0.046 : 0.198, graze ? 0.162 : 0.142, c, false, 0, graze ? 0.95 : 0.55); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.008, 0.024, 3, 1, true), s * 0.011, graze ? 0.092 : 0.236, graze ? 0.14 : 0.116, d);
  limb(g, [0, 0.142, -0.07], [0, fly ? 0.14 : 0.06, fly ? -0.17 : -0.105], 0.012, 0.018, d, 4);
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const up = pose !== 'broute' && s * e > 0, x = s * 0.02, z = e * 0.055; if (fly) limb(g, [x, 0.09, z], [x, 0.035, z + e * 0.07], 0.012, 0.009, c, 4); else if (up) { g.tube([x, 0.09, z], [x, 0.055, z + 0.035], 0.01, c, false, 4); g.tube([x, 0.055, z + 0.035], [x, 0.018, z + 0.02], 0.008, d, false, 4); } else { limb(g, [x, 0.045, z], [x, 0.11, z], 0.009, 0.015, c, 4); g.shell('b', 0.018, 0.045, 0.02, x, 0, z, d); } }
}
/** Le char d'or et son aurige, trois chevaux sur quatre ; `hand` : où l'aurige tient la rêne en trop */
function quadriga(K: ModelKit, g: Lean, c: number, hand: V3, look = 0) {
  const d = dk(c, 0.84); g.wall(0.075, 0.062, 0.085, 9, 0, 0.03, -0.13, c); g.add(new THREE.CircleGeometry(0.066, 9).rotateX(-PI / 2), 0, 0.034, -0.13, d);
  for (const s of [-1, 1]) { const w = new THREE.TorusGeometry(0.044, 0.007, 3, 10).rotateY(PI / 2); g.add(w, s * 0.086, 0.045, -0.13, c); g.box(0.008, 0.08, 0.008, s * 0.086, 0.005, -0.13, d); g.box(0.008, 0.008, 0.08, s * 0.086, 0.041, -0.13, d); }
  const a = folk({ ...K, fan: undefined }, g, 0, -0.13, look, c, { y: 0.036, skirt: c, legs: c, skin: dk(c, 1.12), hair: d, L: [-0.03, 0.15, 0.07], R: hand }); for (let k = 0; k < 5; k++) { const r = (k / 5) * PI * 2 + 0.3; a.box(0.012, 0.018, 0.012, Math.sin(r) * 0.022, 0.036 + 0.172, Math.cos(r) * 0.022, 0xffe08a); }
  for (const x of [-0.15, -0.05, 0.05]) { const h = g.sub(x, 0.075); steed(h, dk(c, x === -0.05 ? 0.92 : 1)); g.tube([x, 0.19, 0.19], [x * 0.3, 0.18, -0.05], 0.0035, d, false, 3); }
}
interface Arc { st: number; pale: number; shade: number; lit: number }
/** Façade percée de l'arche, dans le plan xy */
function gate(w: number, h: number, seg: number) { const q = new THREE.Shape(); q.moveTo(-w, 0); q.lineTo(-AR, 0); q.lineTo(-AR, AS); q.absarc(0, AS, AR, PI, 0, true); q.lineTo(AR, 0); q.lineTo(w, 0); q.lineTo(w, h); q.lineTo(-w, h); return new THREE.ShapeGeometry(q, seg); }
/** L'arc : les deux piles, la voûte et ses caissons allumés, les colonnes, les reliefs de la guerre, l'attique à la frise d'or */
function arch(f: Lean, A: Arc, far = false) {
  const a = at(f, 0, AY, 0); for (const s of [-1, 1]) f.shell('b', AW - AR + 0.03, AY, AD * 2 + 0.07, s * (AR + (AW - AR) / 2), 0, 0, A.st);
  for (const r of [0, PI]) {
    const g = a.sub(0, 0, r); g.add(gate(AW, AH, far ? 4 : 9), 0, 0, AD, dk(A.pale, far ? 1 : 0.93)); if (far) { for (const s of [-1, 1]) { g.plate(0.05, AH - 0.04, 0.03, s * 0.21, 0, AD, A.pale); g.plate(0.05, AH - 0.04, 0.03, s * 0.51, 0, AD, A.pale); g.plate(0.2, 0.3, 0.012, s * 0.36, 0.1, AD, A.shade); } continue; }
    // les colonnes engagées sur leurs dés, les panneaux sculptés, les couronnes
    for (const x of [-0.505, -0.22, 0.22, 0.505]) { g.plate(0.075, 0.09, 0.05, x, 0, AD, A.st); g.add(new THREE.CylinderGeometry(0.024, 0.028, AH - 0.17, 7, 1, true, -PI / 2, PI), x, 0.09 + (AH - 0.17) / 2, AD, A.pale); g.plate(0.07, 0.035, 0.04, x, AH - 0.08, AD, A.st); g.plate(0.08, 0.045, 0.046, x, AH - 0.045, AD, A.pale); }
    for (const s of [-1, 1]) {
      const x = s * 0.3625; g.plate(0.2, 0.3, 0.008, x, 0.1, AD, A.shade); g.plate(0.215, 0.02, 0.022, x, 0.08, AD, A.st); g.plate(0.215, 0.02, 0.022, x, 0.4, AD, A.st);
      const n = (s > 0 ? 0 : 1) + (r ? 2 : 0), z = AD + 0.009; if (n === 0) { carved(g, x - 0.02, 0.1, z, 0.22, A.pale, 1, GOLD); carved(g, x - 0.072, 0.1, z, 0.12, A.pale, 1); carved(g, x + 0.066, 0.1, z, 0.1, A.pale, -1); } else if (n === 1) { for (let k = 0; k < 3; k++) carved(g, x + (k - 1) * 0.062, 0.1 + (k % 2) * 0.03, z, 0.17, A.pale, k % 2 ? -1 : 1, k === 1 ? GOLD : A.st); } else if (n === 2) { g.plate(0.15, 0.035, 0.012, x, 0.15, z, A.st, false, 0.12); g.plate(0.09, 0.11, 0.01, x - 0.01, 0.2, z, A.pale, false, 0.12); for (let k = 0; k < 4; k++) g.plate(0.045, 0.016, 0.014, x - 0.07 + k * 0.046, 0.112 + (k % 2) * 0.01, z, A.pale); } else { carved(g, x - 0.035, 0.1, z, 0.2, A.pale, 1); carved(g, x + 0.05, 0.1, z, 0.2, A.pale, -1); g.plate(0.05, 0.05, 0.012, x + 0.008, 0.32, z, GOLD, false, 0.785); }
      wreath(g, x, 0.535, AD + 0.006, 0.05); g.plate(0.032, 0.032, 0.006, x, 0.518, AD + 0.002, r ? TEAL : TEAM_EMBLEM);
      // les Victoires des écoinçons, leurs ailes d'or
      g.plate(0.022, 0.09, 0.01, s * 0.135, 0.585, AD + 0.002, A.st, false, s * -0.5); g.plate(0.07, 0.022, 0.012, s * 0.118, 0.64, AD + 0.002, GOLD, false, s * 0.55); g.plate(0.02, 0.02, 0.012, s * 0.162, 0.668, AD + 0.002, A.st);
    }
    g.plate(0.05, 0.1, 0.03, 0, AS + AR - 0.02, AD, A.st); g.plate(0.036, 0.036, 0.034, 0, AS + AR + 0.015, AD, GOLD);
  }
  // la voûte, un caisson sur deux allumé ; les flancs, leurs portes et leurs jours
  const n = far ? 5 : 9, P = (k: number, z: number, r = AR): V3 => [-Math.cos((k / n) * PI) * r, AS + Math.sin((k / n) * PI) * r, z];
  for (const s of [-1, 1]) { a.shell(`tbfd${s > 0 ? 'r' : 'l'}`, 0.01, AS, AD * 2, s * (AR + 0.005), 0, 0, A.shade); const g = a.sub(s * AR, 0, (-s * PI) / 2); for (const x of far ? [0] : [-0.11, 0.11]) { if (!far) { g.shell('rltbd', 0.13, 0.22, 0.004, x, 0.08, 0.001, A.pale); g.add(new THREE.CircleGeometry(0.065, 7, 0, PI), x, 0.3, 0.003, A.pale); } g.shell('rltbd', far ? 0.26 : 0.09, 0.2, 0.004, x, 0.1, 0.004, A.lit, true); if (!far) g.add(new THREE.CircleGeometry(0.045, 7, 0, PI), x, 0.3, 0.006, A.lit, true); } }
  for (let k = 0; k < n; k++) { facet(a, [P(k, -AD), P(k, AD), P(k + 1, AD), P(k + 1, -AD)], dk(A.shade, k % 2 ? 1 : 1.08)); if (k % 2) for (const z of far ? [0] : [-0.13, 0, 0.13]) { const w = far ? 0.18 : 0.045, r = AR - 0.004; facet(a, [P(k + 0.18, z - w, r), P(k + 0.18, z + w, r), P(k + 0.82, z + w, r), P(k + 0.82, z - w, r)], A.lit, true); } }
  for (const s of [-1, 1]) {
    a.shell(`tbfd${s > 0 ? 'l' : 'r'}`, 0.02, AH, AD * 2, s * (AW - 0.01), 0, 0, A.pale); if (far) continue; const g = a.sub(s * AW, 0, (s * PI) / 2);
    g.plate(0.17, 0.27, 0.014, 0, 0, 0, A.st); g.plate(0.09, 0.2, 0.012, 0, 0, 0.012, s > 0 ? 0x3a5a4a : 0x5a3a2a); g.add(new THREE.CircleGeometry(0.045, 7, 0, PI), 0, 0.2, 0.026, A.lit, true); for (const x of [-0.13, 0.13]) g.shell('rltbd', 0.022, 0.12, 0.004, x, 0.42, 0.002, A.lit, true); g.plate(0.2, 0.09, 0.008, 0, 0.44, 0, A.shade); wreath(g, 0, 0.49, 0.008, 0.032);
  }
  // l'entablement, l'attique et ses écus, la corniche, les statues des angles
  a.shell('', AW * 2 + 0.09, 0.045, AD * 2 + 0.09, 0, AH, 0, A.st); a.shell('b', AW * 2 - 0.02, 0.2, AD * 2 - 0.02, 0, AH + 0.045, 0, A.pale); a.shell('', AW * 2 + 0.05, 0.03, AD * 2 + 0.05, 0, AH + 0.235, 0, A.st); a.shell('b', AW * 2 - 0.06, 0.03, AD * 2 - 0.06, 0, AH + 0.26, 0, dk(A.st, 0.96));
  for (const r of [0, PI]) { const g = a.sub(0, 0, r); g.plate(AW * 2 - 0.1, 0.085, 0.006, 0, AH + 0.1, AD - 0.01, GOLD); if (far) continue; for (let k = 0; k < 9; k++) { const x = -0.42 + k * 0.105; if (k % 2) g.add(new THREE.CircleGeometry(0.032, 8), x, AH + 0.142, AD - 0.002, k % 4 === 1 ? TEAM_A : TEAL); else { g.plate(0.05, 0.012, 0.004, x, AH + 0.15, AD - 0.004, dk(GOLD, 0.62)); g.plate(0.04, 0.012, 0.004, x, AH + 0.125, AD - 0.004, dk(GOLD, 0.62)); } } }
  for (const r of [0, PI]) { const g = a.sub(0, 0, r); if (far) g.shell('bd', 1, 0.022, 0.012, 0, AH + 0.045, AD + 0.01, A.lit, true); else for (let k = 0; k < 11; k++) g.shell('bd', 0.03, 0.02, 0.02, -0.5 + k * 0.1, AH + 0.045, AD + 0.012, A.lit, true); }
  if (!far) for (const s of [-1, 1]) for (const e of [-1, 1]) { const g = a.sub(s * 0.49, e * 0.16, e > 0 ? s * 0.4 : PI); g.shell('b', 0.07, 0.03, 0.07, 0, AH + 0.29, 0, A.st); g.wall(0.016, 0.028, 0.1, 6, 0, AH + 0.32, 0, A.pale); g.ball(0.02, 0, AH + 0.435, 0, A.pale); g.tube([0.034, AH + 0.32, 0.01], [0.034, AH + 0.48, 0.01], 0.004, GOLD, false, 3); }
}
/** Mât et drapeau : le nôtre (`ours`) ou celui de l'allié, à son liseré d'or */
function pennant(K: ModelKit | null, f: Lean, x: number, z: number, ours: boolean, h = 0.62) {
  f.wall(0.007, 0.01, h, 5, x, 0, z, 0xc8ccd2); f.ball(0.013, x, h + 0.01, z, GOLD); const piv = f.w(x, h - 0.06, z), g = K ? f.on(K.sway(piv, [0, 1, 0], 0.25, 0.7), piv) : f, q = g.sub(x, z, -0.45);
  q.box(0.17, 0.11, 0.004, 0.09, h - 0.12, 0, ours ? TEAM_FLAG : TEAL); if (!ours) { q.box(0.17, 0.02, 0.006, 0.09, h - 0.118, 0, GOLD); q.box(0.036, 0.036, 0.007, 0.09, h - 0.078, 0, GOLD, false, 0.785); }
}
/** Massif rond bordé de buis, ses fleurs ; `eaten` : l'angle déjà brouté */
function roundBed(f: Lean, x: number, z: number, r: number, c: number, n: number, eaten = -9) {
  f.wall(r, r + 0.008, 0.035, 10, x, 0, z, 0x5f9a4e); f.add(new THREE.CircleGeometry(r, 10).rotateX(-PI / 2), x, 0.035, z, 0x7ab85c);
  for (let k = 0; k < n; k++) { const a = k * 2.4, d = r * 0.86 * Math.sqrt((k + 0.5) / n), gone = Math.cos(a - eaten) > 0.55 && eaten > -9; if (gone) continue; f.add(new THREE.OctahedronGeometry(0.02, 0), x + Math.sin(a) * d, 0.056, z + Math.cos(a) * d, k % 3 ? c : 0xfff2e0); }
}

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), A: Arc = { st: [0xe2d6bc, 0xdcbc98, 0xc2c8d0][v], pale: [0xf5eee0, 0xf0d8ba, 0xdfe3e8][v], shade: [0xc8bca4, 0xc4a07c, 0xa4acb6][v], lit: 0xffd890 }, PAV = [0xe2d6bc, 0xdcc4a4, 0xc6c6c4][v], BL = [0xe04a5a, 0xf0a030, 0xb868d8][v], c = 0xf2c440;
  f.box(1.5, 0.004, 1.42, 0, -0.008, 0, dk(PAV, 0.88)); cobbles(f, -0.74, 0.74, -0.7, 0.7, 9, 8, PAV, 61, 0.1); for (const s of [-1, 1]) f.box(0.4, 0.004, 0.28, 0, -0.0085, s * 0.84, dk(PAV, 0.84));
  arch(f, A); const top = at(f, 0, TOP, 0, 0, 1.05), hand: V3 = [0.075, 0.16, 0.05]; quadriga(K, top, c, hand, 0.55);
  // le quatrième cheval, dans le massif ; sa rêne remonte jusqu'à l'aurige, qui tire
  const bx = 0.58, bz = 0.68; roundBed(f, bx, bz, 0.2, BL, 32, 0.9); { const g = at(f, bx + 0.18, 0, bz - 0.13, -0.95, 1.42); steed(g, c, 'broute'); const m = g.w(-0.018, 0.075, 0.14), e: V3 = [0.2, TOP - 0.02, AD + 0.03]; f.tube(top.w(0.115, 0.19, -0.1), e, 0.006, dk(c, 0.8), false, 4); f.tube(e, m, 0.006, dk(c, 0.8), false, 4); }
  // l'enfant lui tend une fleur, le jardinier s'arrache les cheveux, sa brouette et son arrosoir par terre
  folk(K, f, 0.6, 0.93, -2.9, 0xf2e6d0, { skirt: 0xe88aa4, long: true, hair: 0xc8863a, R: [0.03, 0.1, 0.075], work: { s: 1, amp: 0.12, freq: 1, tool: (h, a) => { h.tube(a, [a[0], a[1] + 0.03, a[2] + 0.02], 0.003, LEAF, false, 3); h.add(new THREE.OctahedronGeometry(0.018, 0), a[0], a[1] + 0.036, a[2] + 0.024, BL); } } });
  folk(K, f, 0.33, 0.78, 1.2, 0x4a7a52, { legs: 0x6a5a44, apron: 0x8a6a44, hat: 'brim', hatColor: 0xe0c078, beard: [0xd8d0c4, 0.02], L: [-0.045, 0.2, 0.01], R: [0.045, 0.2, 0.01] });
  { const g = f.sub(0.24, 0.94, -0.3); g.shell('tb', 0.12, 0.05, 0.09, 0, 0.045, 0, 0x4a7a52); g.shell('', 0.1, 0.02, 0.07, 0, 0.066, 0, 0x5a4030); g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 8).rotateX(PI / 2), 0.075, 0.03, 0, 0x33343a); for (const s of [-1, 1]) g.tube([0.0, 0.06, s * 0.04], [-0.15, 0.075, s * 0.045], 0.006, C.wood, false, 4); for (let k = 0; k < 3; k++) g.add(new THREE.OctahedronGeometry(0.022, 0), -0.03 + k * 0.03, 0.1, (k % 2) * 0.02 - 0.01, k % 2 ? BL : 0x7ab85c); }
  // les trois autres massifs, les promeneurs : le vieux grognard qui raconte la guerre avec sa béquille, un couple et son ombrelle, un cocher de laiton
  roundBed(f, -0.62, 0.66, 0.16, BL, 16); roundBed(f, -0.62, -0.66, 0.16, 0xf6d85a, 14); roundBed(f, 0.62, -0.66, 0.16, BL, 14);
  { const g = f.sub(-0.66, 0.36, 1.9); g.shell('d', 0.24, 0.014, 0.06, 0, 0.055, 0, 0x5a7a5a); g.shell('d', 0.24, 0.06, 0.01, 0, 0.09, -0.03, 0x5a7a5a); for (const s of [-1, 1]) g.shell('tb', 0.014, 0.055, 0.05, s * 0.1, 0, 0, IRON); folk(K, g, -0.05, 0, 0, TEAM_A, { sit: true, y: 0.069, legs: 0xf0ece0, hat: 'top', hatColor: 0x2a2a32, beard: [0xe8e4dc, 0.03], L: [-0.05, 0.17, 0.05], R: [0.07, 0.21, 0.05], work: { s: 1, amp: 0.3, freq: 0.9, tool: (h, a) => h.tube([a[0] - 0.05, a[1] - 0.05, a[2]], [a[0] + 0.07, a[1] + 0.08, a[2]], 0.006, C.darkwood, false, 4) } }); folk(K, g, 0.065, 0, -0.3, 0x5a8ac0, { sit: true, y: 0.069, hat: 'cap', hatColor: 0x7a6a50, legs: 0x7a6a50 }); }
  { const g = f.sub(-0.3, 0.8, 0.4); folk(K, g, 0.05, 0, 0, 0x3a3a46, { hat: 'top', hatColor: 0x22222a, step: 0.02 }); const q = folk(K, g, -0.04, 0, 0, 0xd8a0b8, { skirt: 0xd8a0b8, long: true, hair: 0x5a3a26, L: [-0.045, 0.13, 0.035] }); q.tube([-0.045, 0.1, 0.035], [-0.03, 0.26, 0.01], 0.004, C.wood, false, 3); q.cone(0.08, 0.04, 8, -0.03, 0.25, 0.01, 0xf8f0e8); }
  // les réverbères de l'avenue, les drapeaux ; une calèche passe derrière ; les pigeons sur la corniche
  for (const s of [-1, 1]) { for (const z of [-0.52, 0.52]) lampPost3(f, s * 0.26, z); pennant(null, f, s * 0.86, -0.86, s < 0); } pennant(K, f, -0.86, 0.88, true);
  for (const [x, e] of [[-0.3, 1], [-0.24, -1], [0.44, 1]]) { f.ball(0.018, x, AY + AH + 0.07, AD + 0.02, 0x8a94a4, false, 1.3, 1, 1); f.ball(0.01, x + e * 0.02, AY + AH + 0.09, AD + 0.02, 0x6a7686); }
  for (const s of [-1, 1]) { const g = f.sub(s * 0.84, 0, 0); g.shell('b', 0.07, 0.06, 0.6, 0, 0, 0, 0x5f9a4e); for (const z of [-0.3, 0.3]) g.ball(0.05, 0, 0.085, z, 0x6aa858); }
  if (K.far) far3(new Lean(K.far()), A, PAV, BL, c);
}
/** Le réverbère à deux lanternes de l'avenue */
function lampPost3(f: Lean, x: number, z: number, c = IRON, lit = LIT) { f.wall(0.007, 0.014, 0.36, 5, x, 0, z, c); f.box(0.13, 0.008, 0.008, x, 0.33, z, c); for (const s of [-1, 1]) { f.box(0.034, 0.042, 0.034, x + s * 0.06, 0.34, z, lit, true); f.wall(0, 0.028, 0.022, 4, x + s * 0.06, 0.382, z, c); } }
/** Le char vu de loin : la caisse, l'aurige, trois chevaux */
function farQuad(f: Lean, y: number, c: number) { f.shell('b', 0.15, 0.09, 0.1, 0, y + 0.03, -0.13, c); f.shell('b', 0.05, 0.2, 0.04, 0, y + 0.06, -0.13, c); for (const x of [-0.157, -0.052, 0.052]) { f.shell('b', 0.06, 0.07, 0.16, x, y + 0.085, 0.08, c); f.shell('tb', 0.03, 0.08, 0.1, x, y, 0.08, dk(c, 0.8)); f.box(0.036, 0.1, 0.05, x, y + 0.14, 0.17, c); } }
function far3(f: Lean, A: Arc, PAV: number, BL: number, c: number) {
  f.box(1.5, 0.004, 1.42, 0, -0.008, 0, PAV); arch(f, A, true); farQuad(f, TOP, c); { const g = f.sub(0.76, 0.55, -0.95); g.box(0.085, 0.1, 0.21, 0, 0.12, 0, c); g.box(0.06, 0.1, 0.09, 0, 0.05, 0.18, c); g.shell('tb', 0.07, 0.12, 0.16, 0, 0, 0, dk(c, 0.8)); } f.tube([0.2, TOP, AD + 0.03], [0.6, 0.12, 0.66], 0.008, dk(c, 0.8), false, 3);
  for (const [x, z, k] of [[0.6, 0.66, BL], [-0.62, 0.66, BL], [-0.62, -0.66, 0xf6d85a], [0.62, -0.66, BL]]) { f.wall(0.17, 0.18, 0.035, 7, x, 0, z, 0x5f9a4e); f.add(new THREE.CircleGeometry(0.17, 7).rotateX(-PI / 2), x, 0.035, z, k); } for (const s of [-1, 1]) f.shell('b', 0.07, 0.06, 0.6, s * 0.84, 0, 0, 0x5f9a4e);
  for (const [x, z, k] of [[0.6, 0.93, 0xe88aa4], [0.33, 0.78, 0x4a7a52], [-0.66, 0.4, 0x5a8ac0], [-0.26, 0.82, 0x3a3a46], [-0.34, 0.8, 0xd8a0b8]]) blob(f, x, z, 0.04, k); for (const s of [-1, 1]) for (const z of [-0.52, 0.52]) { f.shell('tb', 0.014, 0.34, 0.014, s * 0.26, 0, z, IRON); f.box(0.14, 0.04, 0.03, s * 0.26, 0.34, z, LIT, true); } pennant(null, f, 0.86, -0.86, false); pennant(null, f, -0.86, -0.86, true); f.shell('tb', 0.016, 0.6, 0.016, -0.86, 0, 0.88, 0xc8ccd2);
}

// ---------- Époque moderne : le rond-point ----------

const RR = 0.785;
/** Une voiture du rond-point, tournée vers +x local */
function auto(g: Lean, c: number, taxi = false) {
  g.shell('b', 0.18, 0.036, 0.086, 0, 0.018, 0, c); g.shell('tb', 0.1, 0.034, 0.078, -0.012, 0.054, 0, 0xf2dca0, true); g.shell('b', 0.086, 0.008, 0.08, -0.012, 0.086, 0, c); for (const x of [-0.055, 0.055]) g.shell('t', 0.036, 0.03, 0.094, x, 0, 0, 0x1e1e24);
  for (const s of [-1, 1]) { g.shell('ltbfd', 0.002, 0.014, 0.018, 0.0905, 0.034, s * 0.028, 0xfff4c8, true); g.shell('rtbfd', 0.002, 0.012, 0.018, -0.0905, 0.034, s * 0.028, 0xff4a3a, 'neon'); } if (taxi) g.box(0.03, 0.016, 0.02, -0.012, 0.094, 0, 0xffe070, true);
}
/** Le camion de la famille qui tourne depuis des mois : le linge, le potager, le fauteuil du grand-père sur le toit */
function camper(K: ModelKit, g: Lean, c: number) {
  const q = { ...K, fan: undefined }; g.shell('b', 0.27, 0.06, 0.11, 0, 0.022, 0, c); g.shell('b', 0.27, 0.06, 0.11, 0, 0.082, 0, 0xf6f0e2); for (const x of [-0.085, 0.085]) g.shell('t', 0.05, 0.04, 0.12, x, 0, 0, 0x1e1e24);
  for (const s of [0, PI]) { const h = g.sub(0, 0, s); for (const x of [-0.085, 0, 0.085]) { h.shell('rltbd', 0.06, 0.036, 0.003, x, 0.09, 0.056, 0xffd890, true); h.shell('rltbd', 0.02, 0.036, 0.003, x - 0.02, 0.09, 0.058, 0xe04a5a); } } g.shell('ltbfd', 0.003, 0.04, 0.09, 0.136, 0.09, 0, 0xffd890, true); for (const s of [-1, 1]) g.shell('ltbfd', 0.003, 0.018, 0.02, 0.136, 0.044, s * 0.036, 0xfff4c8, true);
  g.shell('b', 0.28, 0.01, 0.12, 0, 0.142, 0, dk(c, 0.9)); g.shell('b', 0.06, 0.02, 0.09, 0.1, 0.152, 0, 0x8a5a34); for (let k = 0; k < 4; k++) { const z = -0.03 + k * 0.02; g.cone(0.016, 0.05, 4, 0.085 + (k % 2) * 0.03, 0.17, z, 0x4f9a3e); g.box(0.012, 0.012, 0.012, 0.09 + (k % 2) * 0.03, 0.182, z + 0.01, 0xe03a2a); }
  g.shell('b', 0.05, 0.03, 0.05, 0.02, 0.152, 0, 0x9a3a4a); g.shell('b', 0.014, 0.07, 0.05, -0.008, 0.152, 0, 0x9a3a4a); folk(q, g, 0.022, 0, PI / 2, 0x5a7a9a, { sit: true, y: 0.17, bald: true, beard: [0xeae6de, 0.07], legs: 0x5a5a64, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] });
  for (const x of [-0.125, -0.035]) g.shell('tb', 0.007, 0.15, 0.007, x, 0.152, 0.035, 0xc8ccd2); g.box(0.09, 0.004, 0.004, -0.08, 0.29, 0.035, WHITE4); for (const [x, w, h, k] of [[-0.105, 0.03, 0.05, 0xf6f6f2], [-0.075, 0.026, 0.06, 0x4a8ac0], [-0.05, 0.02, 0.035, 0xf2b63a]]) g.box(w, h, 0.004, x, 0.288 - h, 0.035, k);
}
const WHITE4 = 0xf4f4f0;
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), A: Arc = { st: [0xe4dac4, 0xdfc4a2, 0xc8ced6][v], pale: [0xf8f2e6, 0xf3dfc6, 0xe4e8ee][v], shade: [0xccc2ac, 0xc8a884, 0xaab2bc][v], lit: 0xffe0a0 }, PAV = [0xdcd6c8, 0xdccab0, 0xcccfd2][v], c = 0xf2c440, ROAD = 0x55565e;
  // l'îlot pavé, la chaussée ronde et ses tirets, les passages pour piétons, les coins de gazon
  f.add(new THREE.CircleGeometry(0.62, 30).rotateX(-PI / 2), 0, 0.004, 0, PAV); f.add(sector(0.6, 0.63, 0, 0.012, 0, PI * 2, 30, 'to'), 0, 0, 0, dk(PAV, 1.05)); f.add(sector(0.44, 0.46, 0, 0, 0, PI * 2, 24, 't'), 0, 0.006, 0, dk(PAV, 0.86)); f.add(sector(0.63, 0.95, 0, 0, 0, PI * 2, 34, 't'), 0, -0.001, 0, ROAD); f.add(sector(0.95, 0.975, 0, 0.012, 0, PI * 2, 34, 'ti'), 0, -0.003, 0, dk(PAV, 0.95));
  for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * PI * 2; if (Math.abs(Math.sin(a)) < 0.3) continue; f.add(sector(0.9, 0.912, 0, 0, a - 0.08, a + 0.08, 2, 't'), 0, 0.001, 0, 0xe8e4d8); } for (const s of [-1, 1]) for (let k = 0; k < 5; k++) f.box(0.034, 0.002, 0.3, -0.13 + k * 0.065, 0, s * RR, 0xf0ece2);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const y = x * 0.85, w = z * 0.85; f.cyl(0.085, 0.09, 0.03, 8, y, 0, w, 0x7ab85c); }
  arch(f, A); const top = at(f, 0, TOP, 0, 0, 1.05); quadriga(K, top, c, [0.05, 0.13, 0.07]);
  // à la place du quatrième, on a attelé une bicyclette
  { const g = top.sub(0.155, 0.08, -PI / 2, 1.5); bicycle(g, 0, 0, 0, 0xd8443a); top.tube([0.155, 0.13, 0.11], [0.05, 0.17, -0.06], 0.0035, dk(c, 0.84), false, 3); }
  // la ronde sans fin : huit voitures, le camion de la famille, et le cheval au trot
  {
    const piv = f.w(0, 0, 0), G = f.on(K.turn(piv, [0, 1, 0], 0.22), piv), CO = [0xf2c02a, 0, 0xd8443a, 0x3a7ac0, 0xf4f2ea, 0, 0x4a9a6a, 0xe8843a, 0x6a5ab0, 0x7ac0d0];
    CO.forEach((k, i) => { const a = (i / CO.length) * PI * 2 + 0.2, r = RR + (i % 2 ? 0.02 : -0.02) * (k ? 1 : 0), g = at(G, Math.sin(a) * r, 0.001, Math.cos(a) * r, a, 1.36); if (i === 1) camper(K, g, [0x4aa8a0, 0xe8843a, 0x5a8ac8][v]); else if (i === 5) steed(at(g, 0, 0, 0, PI / 2, 1.1), c); else auto(g, k, i === 0); });
  }
  // sur l'îlot : l'agent dépassé, les touristes qui attendent de traverser, dont un depuis très longtemps ; la statue du flot
  folk(K, f, -0.3, 0.44, 0.2, 0x2c3a5e, { hat: 'cap', hatColor: 0x2c3a5e, L: [-0.05, 0.24, 0.02], R: [0.09, 0.17, 0.03], work: { s: 1, amp: 0.7, freq: 1.6, axis: [0, 1, 0], tool: (h, a) => h.box(0.014, 0.06, 0.014, a[0], a[1] - 0.01, a[2], WHITE4) } }).plate(0.062, 0.012, 0.004, 0, 0.1, 0.019, WHITE4);
  folk(K, f, 0.27, 0.5, 0, 0x8a7a5a, { bald: true, beard: [0xf0ece4, 0.115, 0.036], L: [-0.03, 0.09, 0.04] }); for (let k = 0; k < 3; k++) tuft(f, 0.24 + k * 0.03, 0.52, k); folk(K, f, 0.37, 0.43, -0.2, 0xe86a8a, { long: true, hair: 0xe0b04a, hat: 'brim', hatColor: 0xf6eed8, R: [0.03, 0.18, 0.06] }); folk(K, f, 0.17, 0.4, 0.4, 0x4ab0a0, { hat: 'cap', hatColor: 0xd84a3a, L: [-0.02, 0.17, 0.05], R: [0.02, 0.17, 0.05] }).box(0.034, 0.024, 0.016, 0, 0.158, 0.056, 0x2a2a30);
  // les projecteurs au pied des piles, les réverbères, les drapeaux, les bancs vides ; un car de touristes a renoncé
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const g = f.sub(s * 0.36, e * 0.36, e > 0 ? PI : 0); g.shell('b', 0.07, 0.03, 0.03, 0, 0, 0, 0x33343c); facet(g, [[-0.032, 0.03, 0.012], [0.032, 0.03, 0.012], [0.032, 0.036, -0.012], [-0.032, 0.036, -0.012]], 0xfff0c0, true); }
  for (const s of [-1, 1]) { for (const z of [-0.42, 0.42]) if (s < 0 || z < 0) lampPost3(f, s * 0.48, z, 0x3c4650, 0xffe9b8); pennant(null, f, s * 0.86, -0.87, s < 0); } pennant(K, f, -0.86, 0.87, true); tree(f, 0.87, 0.87, 0.8, 0x7fb45e);
  for (const [x, z] of [[-0.42, -0.36], [0.42, -0.36]]) { f.shell('', 0.14, 0.012, 0.045, x, 0.05, z - 0.03, 0x8a6a44); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.05, 0.04, x + s * 0.055, 0, z - 0.03, IRON); }
  if (K.far) far4(new Lean(K.far()), A, PAV, ROAD, c);
}
function far4(f: Lean, A: Arc, PAV: number, ROAD: number, c: number) {
  f.add(new THREE.CircleGeometry(0.62, 14).rotateX(-PI / 2), 0, 0.006, 0, PAV); f.add(sector(0.61, 0.96, 0, 0, 0, PI * 2, 16, 't'), 0, 0.003, 0, ROAD); for (const s of [-1, 1]) f.box(0.3, 0.003, 0.14, 0, 0.003, s * RR, 0xb8b6b0); arch(f, A, true); farQuad(f, TOP, c); f.box(0.02, 0.08, 0.18, 0.163, TOP, 0.08, 0xd8443a);
  for (const [x, z, k] of [[-0.3, 0.44, 0x2c3a5e], [0.27, 0.5, 0x8a7a5a], [0.37, 0.43, 0xe86a8a], [0.17, 0.4, 0x4ab0a0]]) blob(f, x, z, 0.04, k); for (const s of [-1, 1]) { for (const z of [-0.42, 0.42]) if (s < 0 || z < 0) { f.shell('tb', 0.014, 0.34, 0.014, s * 0.48, 0, z, 0x3c4650); f.box(0.14, 0.04, 0.03, s * 0.48, 0.34, z, LIT, true); } if (s < 0) f.shell('tb', 0.016, 0.6, 0.016, -0.86, 0, 0.87, 0xc8ccd2); pennant(null, f, s * 0.86, -0.87, s < 0); }
}

// ---------- Futur : le jeu du pont ----------

/** Un géant : `s` -1 à gauche (le nôtre), 1 à droite (l'allié). Bien campé, il tend les deux bras par-dessus l'avenue */
function giant(f: Lean, s: number, coat: number, body: number, NE: number, far = false) {
  const N = 'neon' as const, seg = far ? 5 : 9, T = coat;
  for (const e of [-1, 1]) {
    f.shell('b', 0.16, 0.07, 0.11, s * 0.43, 0, e * 0.13, body); limb(f, [s * 0.45, 0.05, e * 0.125], [s * 0.47, 0.42, e * 0.075], 0.05, 0.072, body, far ? 4 : 7); if (!far) f.add(new THREE.TorusGeometry(0.056, 0.007, 3, 10).rotateX(PI / 2), s * 0.452, 0.09, e * 0.123, NE, N);
    const sh: V3 = [s * 0.385, 0.83, e * 0.125], el: V3 = [s * 0.215, 1.0, e * 0.155], ha: V3 = [s * 0.035, 1.16, e * 0.11]; if (!far) f.ball(0.056, ...sh, T, false, 1, 1, 1, 1); limb(f, sh, el, 0.045, 0.037, T, far ? 4 : 7); limb(f, el, ha, 0.036, 0.028, body, far ? 4 : 7); if (!far) { f.ball(0.038, ...el, body); f.ball(0.042, ...ha, body, false, 1.1, 0.9, 1); f.tube(sh, el, 0.012, NE, N, 3); }
  }
  const c = f.sub(s * 0.47, 0); c.wall(0.12, 0.175, 0.17, seg, 0, 0.36, 0, T); limb(f, [s * 0.47, 0.5, 0], [s * 0.4, 0.86, 0], 0.118, 0.15, T, seg); f.add(new THREE.SphereGeometry(0.158, seg, 2, 0, PI * 2, 0, PI / 2).scale(1, 0.42, 1), s * 0.404, 0.836, 0, T); limb(f, [s * 0.4, 0.88, 0], [s * 0.4, 0.97, 0], 0.045, 0.042, body, far ? 4 : 6);
  const h = at(f, s * 0.4, 0.95, 0, -s * 0.62); h.ball(0.115, 0, 0.1, 0, body, false, 0.94, 1.05, 0.95, 1); if (far) { h.ball(0.12, 0, 0.13, -0.03, s < 0 ? GOLD : 0x3a4a5c); return; }
  c.wall(0.126, 0.13, 0.022, seg, 0, 0.515, 0, NE, N); c.wall(0.177, 0.18, 0.016, seg, 0, 0.362, 0, NE, N); f.add(new THREE.TorusGeometry(0.052, 0.008, 3, 9).rotateX(PI / 2), s * 0.4, 0.905, 0, NE, N); for (const a of [0.0, 2.1, -2.1]) f.tube([s * 0.47 + Math.sin(a) * 0.122, 0.54, Math.cos(a) * 0.122], [s * 0.404 + Math.sin(a) * 0.15, 0.83, Math.cos(a) * 0.15], 0.007, NE, N, 3);
  // le visage : deux yeux de lumière et un grand sourire ; le casque au cimier d'or du nôtre, le chignon et la fleur de l'alliée
  for (const e of [-1, 1]) h.add(new THREE.CircleGeometry(0.016, 7).scale(1, 1.4, 1).rotateY(e * 0.36), e * 0.04, 0.115, 0.105, NE, N); h.add(new THREE.CircleGeometry(0.036, 8, PI, PI).rotateX(0.2), 0, 0.066, 0.112, 0xb84a4a);
  if (s < 0) { h.add(new THREE.SphereGeometry(0.122, 9, 3, 0, PI * 2, 0, PI * 0.42), 0, 0.108, -0.006, GOLD); for (let k = 0; k < 6; k++) { const a = -0.5 + k * 0.42; h.add(new THREE.BoxGeometry(0.03, 0.07, 0.072), 0, 0.106 + Math.cos(a) * 0.142, -0.006 - Math.sin(a) * 0.142, TEAM_A, false, 0, -a); } }
  else { h.add(new THREE.SphereGeometry(0.121, 9, 3, 0, PI * 2, 0, PI * 0.45), 0, 0.108, -0.014, 0x3a4a5c); h.ball(0.055, 0, 0.235, -0.045, 0x3a4a5c); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; h.ball(0.017, 0.092 + Math.cos(a) * 0.022, 0.185 + Math.sin(a) * 0.022, 0.045, 0xff8ab8); } h.ball(0.014, 0.098, 0.185, 0.056, 0xffd24a, N); }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), N = 'neon' as const, BLUE = [0x5ab4ff, 0x9a8aff, 0x4fdcff][v], TEA = [0x4affd0, 0x7affa0, 0x5affc0][v], WARM = 0xffd27a, body = [0xf6f2ea, 0xeef0f8, 0xf8eee6][v], FL = [0xe2e6ee, 0xe6e2ee, 0xe0eae8][v], c = 0xf6ca48;
  // la place ronde, notre moitié et la leur, l'avenue claire et ses chevrons de lumière
  f.add(new THREE.CircleGeometry(0.93, 36).rotateX(-PI / 2), 0, 0, 0, FL); for (const s of [-1, 1]) { const a0 = s > 0 ? 0.32 : -PI + 0.32, a1 = s > 0 ? PI - 0.32 : -0.32, k = s > 0 ? TEA : BLUE; f.add(sector(0.9, 0.915, 0, 0, a0 - 0.1, a1 + 0.1, 20, 't'), 0, 0.004, 0, k, N); f.add(sector(0.62, 0.86, 0, 0, a0, a1, 16, 't'), 0, 0.002, 0, dk(FL, s > 0 ? 0.93 : 0.9)); f.box(0.2, 0.03, 0.42, s * 0.44, 0, 0, 0xf8fafc); f.shell('b', 0.22, 0.008, 0.44, s * 0.44, 0.002, 0, k, N); f.box(0.008, 0.003, 1.8, s * 0.17, 0.001, 0, k, N); }
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) f.box(0.07, 0.003, 0.012, s * 0.026, 0.001, e * (0.42 + k * 0.17), WARM, N, 0, s * 0.6);
  giant(f, -1, TEAM_A, body, BLUE); giant(f, 1, TEAL, body, TEA);
  // sur leurs mains, le char et ses trois chevaux ; le quatrième vole tout autour
  f.shell('', 0.46, 0.022, 0.38, 0, 1.2, 0, 0xf8fafc); f.shell('tb', 0.47, 0.01, 0.39, 0, 1.205, 0, WARM, N); quadriga(K, at(f, 0, 1.222, -0.03), c, [0.06, 0.25, 0.02], 0.4);
  {
    const piv = f.w(0, 1.0, 0), G = f.on(K.turn(piv, [0, 1, 0], 0.5), piv), g = at(G, 0.72, 0.96, 0, PI, 1.25); steed(g, c, 'vole');
    for (const s of [-1, 1]) { const w: V3[] = [[s * 0.03, 0.15, 0.05], [s * 0.16, 0.25, 0.02], [s * 0.2, 0.23, -0.05], [s * 0.12, 0.17, -0.07], [s * 0.03, 0.14, -0.03]]; facet(g, w, 0xfffaf0); facet(g, [...w].reverse(), 0xf0e4c8); g.tube([s * 0.03, 0.15, 0.05], [s * 0.16, 0.25, 0.02], 0.006, WARM, N, 3); }
    for (let k = 0; k < 9; k++) { const a = PI / 2 - 0.22 - k * 0.1, q = 0.02 * (1 - k / 10); for (const [j, col] of [[-1, 0xff7ac0], [0, WARM], [1, 0x7ae0ff]] as const) G.box(0.05 * 1.3, q, 0.012, Math.sin(a) * (0.72 + j * 0.022), 1.06, Math.cos(a) * (0.72 + j * 0.022), col, N, 0, a); }
  }
  // au pied des géants, des enfants jouent au même jeu : deux qui font le pont, les autres passent dessous en file
  {
    const g = f.sub(-0.5, 0.56, 0.35), q = { ...K, fan: undefined }; folk(q, g, -0.1, 0, PI / 2, 0x5a9ae0, { L: [-0.02, 0.24, 0.085], R: [0.02, 0.24, 0.085] }); folk(q, g, 0.1, 0, -PI / 2, 0x3ab8a8, { long: true, hair: 0x5a3a26, L: [-0.02, 0.24, 0.085], R: [0.02, 0.24, 0.085] });
    folk(K, at(g, 0, 0, 0.0, 0, 0.78), 0, 0, 0, 0xf2a03a, { step: 0.03, hat: 'cap', hatColor: 0xe04a5a, look: { amp: 0.4, freq: 0.7 } }); bot(at(g, 0.01, 0, -0.13, 0, 0.8), 0, 0, 0, 0, 0xf6f8fc, 0xff8ad0, { L: [-0.02, 0.1, 0.06], R: [0.02, 0.1, 0.06] }); folk(q, at(g, 0, 0, -0.25, 0, 0.78), 0, 0, 0, 0xd86ab0, { step: 0.03, long: true, hair: 0xe0a83a }); folk(q, at(g, 0.02, 0, 0.16, 0, 0.78), 0, 0, 0.3, 0x7ac05a, { step: 0.03 });
  }
  // les parents sur leur banc qui flotte, le photographe volant ; les arbres en bulle, les mâts
  { const g = f.sub(0.56, 0.6, -0.35); g.shell('', 0.28, 0.02, 0.09, 0, 0.055, 0, 0xf8fafc); g.shell('', 0.24, 0.006, 0.06, 0, 0.04, 0, TEA, N); folk(K, g, -0.06, 0, 0, 0xb87ad0, { sit: true, y: 0.075, long: true, hair: 0xd8d4cc, L: [-0.03, 0.17, 0.06], R: [0.03, 0.17, 0.06] }).box(0.05, 0.034, 0.006, 0, 0.172, 0.064, BLUE, N); folk(K, g, 0.06, 0, 0.2, 0xe88a4a, { sit: true, y: 0.075, hair: 0x4a3426, R: [0.06, 0.22, 0.03], work: { s: 1, amp: 0.35, freq: 1.3, axis: [0, 0, 1] } }); }
  { const g = at(f, 0.3, 0.42, 0.72, PI); g.ball(0.035, 0, 0, 0, 0xf6f8fc, false, 1, 0.8, 1); g.add(new THREE.CircleGeometry(0.018, 7), 0, 0, 0.034, BLUE, N); for (const s of [-1, 1]) { g.box(0.05, 0.005, 0.012, s * 0.055, 0.014, 0, 0x3a4256); g.cyl(0.026, 0.026, 0.003, 7, s * 0.08, 0.02, 0, 0xc8d0dc); } }
  for (const [x, z, k] of [[-0.62, -0.56, 0x6ac8a0], [0.62, -0.56, 0x8ad86a]]) { f.cup(0.09, 0.06, 0.05, 9, x, 0, z, 0xf8fafc); f.wall(0.091, 0.091, 0.008, 9, x, 0.036, z, x < 0 ? BLUE : TEA, N); f.wall(0.012, 0.018, 0.14, 5, x, 0.04, z, C.darkwood); f.ball(0.12, x, 0.26, z, k, false, 1, 0.9, 1, 1); }
  pennant(K, f, -0.8, 0.28, true, 0.7); pennant(null, f, 0.82, 0.28, false, 0.7); for (const [x, z] of [[-0.3, -0.76], [0.3, -0.76], [-0.24, 0.82], [0.24, 0.9]]) { f.wall(0.006, 0.012, 0.2, 5, x, 0, z, 0xf6f8fc); f.ball(0.026, x, 0.22, z, WARM, N); }
  if (K.far) far5(new Lean(K.far()), body, FL, BLUE, TEA, WARM, c);
}
function far5(f: Lean, body: number, FL: number, BLUE: number, TEA: number, WARM: number, c: number) {
  const N = 'neon' as const; f.add(new THREE.CircleGeometry(0.93, 16).rotateX(-PI / 2), 0, 0.003, 0, FL); for (const s of [-1, 1]) { f.add(sector(0.88, 0.915, 0, 0, s > 0 ? 0.22 : -PI + 0.22, s > 0 ? PI - 0.22 : -0.22, 8, 't'), 0, 0.006, 0, s > 0 ? TEA : BLUE, N); f.box(0.012, 0.003, 1.8, s * 0.17, 0.004, 0, s > 0 ? TEA : BLUE, N); f.box(0.22, 0.03, 0.44, s * 0.44, 0, 0, s > 0 ? TEA : BLUE, N); }
  giant(f, -1, TEAM_A, body, BLUE, true); giant(f, 1, TEAL, body, TEA, true); f.shell('', 0.46, 0.03, 0.38, 0, 1.2, 0, WARM, N); farQuad(at(f, 0, 0, -0.03), 1.222, c);
  for (const [x, z, k] of [[-0.6, 0.6, 0x5a9ae0], [-0.41, 0.53, 0x3ab8a8], [-0.5, 0.56, 0xf2a03a], [-0.55, 0.42, 0xf6f8fc], [0.5, 0.62, 0xb87ad0], [0.62, 0.58, 0xe88a4a]]) blob(f, x, z, 0.04, k); for (const [x, z, k] of [[-0.62, -0.56, 0x6ac8a0], [0.62, -0.56, 0x8ad86a]]) { f.shell('b', 0.14, 0.05, 0.14, x, 0, z, 0xf8fafc); f.ball(0.13, x, 0.22, z, k); } pennant(null, f, 0.82, 0.28, false, 0.7); f.shell('tb', 0.016, 0.7, 0.016, -0.8, 0, 0.28, 0xc8ccd2);
}
export function triumphModel(p: Parts, age: number, K: ModelKit, v: number) { [age2, age3, age4, age5][Math.max(2, Math.min(5, age)) - 2](p, K, v % 3); }
