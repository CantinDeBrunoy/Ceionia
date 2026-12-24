import * as THREE from 'three';
import { Parts } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, IRON, ROPE, H, dk, ladder, barrel, blob, lantern } from './maquette';
import { cobbles, specks } from './police';
import { folk } from './barber';
import { limb, helm, flames } from './fire';
import { tuft } from './health';
import { TEAM_A, TEAM_BANNER } from './teamPaint';

/**
 * L'obélisque de la victoire (2 × 2, Moyen Âge) façon maquette (chantier des bâtiments détaillés, lot 6b, 24 déc. 2026), de -1
 * à 1, l'avenue passe d'avant en arrière. Les arcs de triomphe des âges 3 à 5 restent dans models.ts (`triumph`).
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
export function triumphModel(p: Parts, K: ModelKit, v: number) { age2(p, K, v % 3); }
