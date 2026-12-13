import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { COCO, Fr, K, LAMP, LEAF, P0, P1, P2, P3, P4, P5, TARO, WATER, bush, carvedPost, cloth, cocos, dark, drum, fareBody, fareRoof, granary, ironRoof, paepae, sand, shell, stadium, tapa, tapaFrame, taroPatch, torch, umu, vaa } from './kit';
import { bike, breadfruit, flowerBed, canoeOnTrestles, fishRack, kavaBowl, stall, streetLamp, clothesLine, coralGarden, dog, fishNet, gourds, hammock, hen, kid, pig, rolledMats, shellLamp, surfboards } from './vie';
import { PA, doubleCanoe, kumara, palisade, pataka, terrace, whare } from './pa';

/**
 * Vague 1 des Mahina : les maisons et la place du village aux six âges, le bûcheron et la carrière de la Préhistoire au
 * Médiéval. Chaque fichier `vagueN.ts` de ce dossier exporte `draw` (vrai s'il a dessiné la paire) : `mahinaModel` les
 * essaie tous, sans liste à tenir. Ses paires et ses noms sont dans `src/civ-mahina/vague1.ts`
 */

// ---------- Les maisons ----------
function house0(F: Fr, o: ModelOpts) {
  const v = o.v, sh = v % 3, seed = 900 + v;
  sand(F, seed);
  if (sh === 0) {
    // fare ovale : le toit de palmes descend jusqu'au sol ; auvent sur deux perches devant l'entrée, natte roulée
    fareRoof(F, 0, 0, -0.06, 0.26, 0.26, 0.5);
    F.box(0.12, 0.14, 0.03, 0, 0, 0.17, 0x2e2420);
    for (const s of [-1, 1]) F.cyl(0.008, 0.01, 0.17, 4, s * 0.08, 0, 0.27, P0.postD);
    fareRoof(F, 0, 0.16, 0.24, 0.1, 0.07, 0.06, { c: P0.thatchD, ridge: false, segs: 3 });
    F.rod(0.014, 0.12, 0, 0.13, 0.19, P1.mat);
  } else if (sh === 1) {
    // fale rond : poteaux en cercle sur un rond de pierres, côtés ouverts, stores de palmes à demi baissés derrière
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; F.sphere(0.024, Math.cos(a) * 0.28, 0.006, Math.sin(a) * 0.28 - 0.04, i % 2 ? P0.basalt : P0.basaltL, 0.6); }
    F.add(new THREE.CircleGeometry(0.25, 9).rotateX(-Math.PI / 2), 0, 0.012, -0.04, P1.mat);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; F.cyl(0.011, 0.012, 0.16, 5, Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24 - 0.04, P0.post); }
    for (let i = 0; i < 4; i++) { const a = Math.PI + (i / 4) * Math.PI + 0.6; F.box(0.17, 0.07, 0.01, Math.cos(a) * 0.245, 0.09, Math.sin(a) * 0.245 - 0.04, P0.thatchL, Math.PI / 2 - a); }
    fareRoof(F, 0, 0.16, -0.04, 0, 0.32, 0.34);
    F.fig(-0.06, -0.02, cloth(0, v + 1), 0.4, true);
    F.fig(0.08, -0.1, cloth(0, v + 2), -0.6, true);
  } else {
    // fare et son grenier sur pilotis
    fareRoof(F, -0.1, 0, -0.08, 0.18, 0.22, 0.44);
    F.box(0.11, 0.13, 0.03, -0.1, 0, 0.13, 0x2e2420);
    granary(F, 0.3, -0.24, P0.thatchD);
  }
  // la vie autour : le four de terre, les cocos, la pirogue tirée sur ses rouleaux ou l'étoffe qui sèche, les palmiers
  const side = v % 2 ? 1 : -1;
  umu(F, side * 0.33, 0.3);
  cocos(F, -side * 0.36, -0.36);
  if (v % 4 < 2) { vaa(F, -side * 0.2, 0.38, 0.1 * side, 0.34); for (const s of [-1, 1]) F.rod(0.01, 0.12, -side * 0.2 + s * 0.08, 0.006, 0.38, P0.postD, Math.PI / 2 + 0.1 * side); }
  else tapaFrame(F, -side * 0.24, 0.36, 0.1);
  F.palm(-side * 0.38, -0.22 + (v % 3) * 0.05, 0.62);
  if (v % 3 !== 1) F.palm(side * 0.4, -0.34, 0.5);
  // l'habitante bat l'écorce sur sa bûche, un autre revient avec les poissons
  F.rod(0.018, 0.14, side * 0.14, 0.006, 0.32, P0.post);
  F.fig(side * 0.14, 0.4, cloth(0, v), Math.PI, true);
  if (!o.F) { for (let k = 0; k < 3; k++) { F.sphere(0.03, -0.1 + k * 0.1, 0, 0.44, 0x7a5a3a, 0.5); F.add(new THREE.ConeGeometry(0.025, 0.05, 4), -0.1 + k * 0.1, 0.02, 0.44, LEAF); } }
  else { const [x, z] = F.at(side * 0.33, 0.08); K.dryingRack(F.p, x, z, 1.3, true); }
  // les bêtes et les objets de tous les jours : poules, cochon, calebasses, filet qui sèche derrière
  hen(F, -side * 0.06, 0.3, 0.5); hen(F, 0.02, 0.36, -1.2, 0xe8e0d0);
  pig(F, side * 0.2, -0.42, 0.3 * side);
  gourds(F, side * 0.4, 0.14, 3, seed);
  if (sh !== 2) fishNet(F, side * 0.05, -0.44, 0, 0.18);
  else rolledMats(F, -side * 0.38, 0.12, 0.3);
}

function house1(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 920 + v, xa = o.L ? -0.5 : -0.44, xb = o.R ? 0.5 : 0.44, side = v % 2 ? 1 : -1;
  sand(F, seed, 3);
  paepae(F, (xa + xb) / 2, -0.07, xb - xa, 0.6, 0.07, seed);
  const G = F.sub(0, 0.08, -0.1);
  fareBody(G, 0.28, 0.17, 0.15, P1.mat, 0x2e2420, { R: 0.26, H: 0.34 });
  // l'entrée : deux poteaux sculptés, la frise de tapa au-dessus, un store de natte roulé
  for (const s of [-1, 1]) carvedPost(G, s * 0.075, 0.2, 0.15, 0.012, false);
  tapa(G, 0, 0.13, 0.205, 0.17, 0.026);
  G.rod(0.012, 0.16, 0.2, 0.13, 0.17, P1.mat);
  // sur la plateforme : la natte où l'on tresse, le bol de bois, une femme au travail
  G.box(0.16, 0.004, 0.1, -side * 0.24, 0, 0.24, P1.mat, 0.2);
  G.cyl(0.03, 0.02, 0.025, 7, -side * 0.18, 0, 0.27, P1.carved);
  G.fig(-side * 0.26, 0.24, cloth(1, v), side * 0.6, true);
  // les abords : taros (ou un banc de pierre côté rue), four de terre, palmiers, l'étoffe qui sèche
  if (!o.F) taroPatch(F, side * 0.16, 0.39, 0.4, 0.13, seed);
  else { F.box(0.2, 0.04, 0.05, side * 0.24, 0, 0.36, P0.basaltL); F.fig(side * 0.3, 0.42, cloth(1, v + 3), Math.PI, false); }
  umu(F, -side * 0.36, 0.34);
  F.palm(side * 0.4, -0.42, 0.6);
  if (v % 3) F.palm(-side * 0.42, -0.38, 0.5);
  if (v % 2) tapaFrame(F, side * 0.36, 0.04, Math.PI / 2); else { cocos(F, side * 0.38, 0.06); K.wickerBasket(F.p, ...F.at(side * 0.36, -0.06), 0xd8b040, 0.8); }
  // les bêtes, les calebasses sur la plateforme, le filet derrière, le kava qu'on partage
  hen(F, -side * 0.14, 0.31, 0.4); hen(F, -side * 0.2, 0.36, 2.2, 0xe8e0d0);
  pig(F, -side * 0.22, -0.43, 0.2);
  gourds(F.sub(0, 0.08, 0), side * 0.3, -0.3, 3, seed);
  rolledMats(F.sub(0, 0.08, 0), -side * 0.3, -0.3, 0, 3);
  fishNet(F, side * 0.08, -0.44, 0, 0.2);
  dog(F, side * 0.06, 0.3, 0.4, 0xb89060, true);
}

function house2(F: Fr, o: ModelOpts) {
  const v = o.v, sh = v % 3, seed = 940 + v, xa = o.L ? -0.5 : -0.44, xb = o.R ? 0.5 : 0.44, side = v % 2 ? 1 : -1;
  const roof = [PA.reed, PA.reedD, P0.thatchD][(o.row ?? v) % 3];
  sand(F, seed, 2);
  // la terrasse de terre du pā, la maison à pignon dessus, son porche tourné vers la rue
  terrace(F, (xa + xb) / 2, -0.12, xb - xa, 0.6, 0.07, seed);
  const G = F.sub(sh === 2 ? -side * 0.08 : 0, 0.078, -0.15);
  whare(G, 0, 0, { wd: 0.36, d: 0.48, h: 0.16, porch: 0.11, roof });
  G.fig(side * 0.09, 0.21, cloth(2, v + 1), 0, true);
  // la palissade de pieux derrière et sur les côtés, ouverte devant
  palisade(F, [[-0.46, -0.02], [-0.46, -0.46], [0.46, -0.46], [0.46, -0.02]], 0.17, 0.068, 6);
  // les abords : grenier sur un poteau, abri du four, ou pirogue sous son abri
  if (sh === 0) pataka(F.sub(0, 0.078, 0), side * 0.33, -0.26, side * 0.3, 0.9);
  else if (sh === 1) { whare(F.sub(0, 0.078, 0), side * 0.32, -0.26, { wd: 0.14, d: 0.16, h: 0.08, open: true, eyes: false, roof: PA.reedD }); umu(F.sub(0, 0.078, 0), side * 0.32, -0.26); }
  else { pataka(F.sub(0, 0.078, 0), side * 0.3, -0.28, -side * 0.2, 0.8); F.box(0.05, 0.3, 0.04, side * 0.34, 0.078, 0.06, PA.red); F.sphere(0.03, side * 0.34, 0.39, 0.06, PA.redD, 1.2); }
  // devant : les buttes de patates douces, ou les gens qui passent côté rue
  if (!o.F) kumara(F, -side * 0.16, 0.36, 5, 2, seed);
  else { F.fig(-side * 0.22, 0.38, cloth(2, v), 0.3); F.fig(-side * 0.32, 0.36, cloth(2, v + 2), -2.4); }
  F.fig(side * 0.26, 0.34, cloth(2, v + 3), Math.PI * 0.8);
  F.palm(-side * 0.38, -0.36, 0.6);
  // les bêtes, le linge sur la terrasse, les calebasses au porche, le filet contre la palissade
  pig(F, side * 0.1, 0.44, -0.3); hen(F, -side * 0.42, 0.3, 1); hen(F, -side * 0.36, 0.26, -0.5, 0xe8e0d0);
  clothesLine(F.sub(0, 0.078, 0), -side * 0.38, -0.05, Math.PI / 2, 0.2, [P0.tapa, P2.lashRed, P0.tapaBrown]);
  gourds(F.sub(0, 0.078, 0), side * 0.2, 0.12, 2, seed);
  fishNet(F, 0.05, -0.5, 0, 0.22);
  dog(F, side * 0.38, 0.4, 2.5, 0x3a3230);
}

function house3(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 960 + v, xa = o.L ? -0.5 : -0.44, xb = o.R ? 0.5 : 0.44, side = v % 2 ? 1 : -1;
  const paint = [P3.paintRust, P3.paintGreen, P3.paintBlue][(o.row ?? v) % 3], shut = [P3.paintGreen, P3.paintBlue, P3.paintRust][v % 3];
  paepae(F, (xa + xb) / 2, -0.06, xb - xa, 0.6, 0.05, seed, P1.coral, false);
  const G = F.sub(0, 0.06, -0.12);
  // la maison de chaux de corail, sa frise de tapa peinte sous l'égout
  G.box(0.56, 0.26, 0.32, 0, 0, 0, P3.lime);
  G.box(0.57, 0.03, 0.33, 0, 0, 0, P3.limeD);
  tapa(G, 0, 0.225, 0.163, 0.54, 0.026);
  const R = G.sub(0, 0.26, 0);
  ironRoof(R, 0.32, 0.23, 0.26, paint);
  // fenêtres à volets peints, porte, véranda sur poteaux sculptés, son toit en appentis
  for (const s of [-1, 1]) {
    G.box(0.08, 0.1, 0.01, s * 0.17, 0.08, 0.161, P3.win, 0, true);
    for (const t of [-1, 1]) G.box(0.035, 0.1, 0.008, s * 0.17 + t * 0.06, 0.08, 0.163, shut);
  }
  G.box(0.09, 0.17, 0.012, 0, 0, 0.162, P1.carvedD);
  G.box(0.6, 0.012, 0.14, 0, 0, 0.23, P0.post);
  for (const x of [-0.27, -0.09, 0.09, 0.27]) carvedPost(G, x, 0.29, 0.2, 0.01, false);
  G.add(new THREE.BoxGeometry(0.64, 0.01, 0.18).translate(0, 0, 0.09), 0, 0.235, 0.15, paint, 0, false, 0, 0.3);
  G.rod(0.005, 0.56, 0, 0.08, 0.295, P3.lime);
  // la lampe à pétrole de la véranda, le fauteuil à bascule, l'aïeule qui s'y repose
  G.box(0.02, 0.03, 0.02, side * 0.18, 0.16, 0.285, LAMP, 0, true);
  G.fig(-side * 0.16, 0.25, cloth(3, v), Math.PI * 0.1, true);
  // derrière : la cuisine sous son toit de palmes qui fume, la citerne de tôle
  F.box(0.16, 0.1, 0.12, -side * 0.32, 0, -0.38, P0.bamboo);
  fareRoof(F, -side * 0.32, 0.1, -0.38, 0.06, 0.1, 0.12, { ridge: false, segs: 3 });
  F.smoke(-side * 0.32, 0.24, -0.38, 0);
  F.cyl(0.06, 0.06, 0.16, 8, side * 0.36, 0, -0.36, P3.iron);
  for (const h of [0.05, 0.1]) F.cyl(0.062, 0.062, 0.006, 8, side * 0.36, h, -0.36, dark(P3.iron, 0.8));
  // le jardin : clôture peinte, hibiscus et tiaré, un manguier (ou côté rue, un vélo contre la véranda)
  if (!o.F) {
    for (let i = 0; i < 9; i++) F.box(0.016, 0.08, 0.012, -0.42 + i * 0.105, 0, 0.47, P3.lime);
    F.box(0.86, 0.012, 0.01, 0, 0.055, 0.47, P3.lime);
    bush(F, -0.3, 0.4, 1.1); bush(F, 0.3, 0.4, 1, 0xf4f0e8); bush(F, 0.05, 0.4, 0.8, 0xe0a040);
  } else { F.fig(side * 0.3, 0.4, cloth(3, v + 2), -0.4); }
  F.palm(side * 0.43, 0.1, 0.6);
  // les fenêtres des pignons, la descente d'eau, les marches de la véranda
  for (const s of [-1, 1]) for (const z of [-0.07, 0.07]) {
    G.box(0.01, 0.09, 0.06, s * 0.281, 0.09, z, P3.win, 0, true);
    for (const t of [-1, 1]) G.box(0.008, 0.09, 0.026, s * 0.284, 0.09, z + t * 0.045, shut);
  }
  G.cyl(0.006, 0.006, 0.26, 4, side * 0.29, 0, 0.17, dark(paint, 0.8));
  for (let k = 0; k < 2; k++) F.box(0.14, 0.02, 0.04, 0, -0.06 + 0.06 - k * 0.02, 0.27 + k * 0.035, P1.coral);
  // la cour : poules, chien couché, le linge entre la cuisine et la citerne, la pirogue sur ses tréteaux
  hen(F, side * 0.12, 0.33, 0.3); hen(F, side * 0.19, 0.36, 2, 0xe8e0d0); hen(F, side * 0.06, 0.37, -1, 0x3a3230);
  dog(F, -side * 0.06, 0.32, 0.2, 0xc8a070, true);
  clothesLine(F, 0.02, -0.45, 0, 0.26);
  if (!o.F) canoeOnTrestles(F, -side * 0.3, 0.32, 0, 0.26, P3.paintBlue);
  else bike(F, -side * 0.38, 0.34, P3.paintRust, 1.4);
}

function house4(F: Fr, o: ModelOpts) {
  const v = o.v, side = v % 2 ? 1 : -1, xa = o.L ? -0.5 : -0.46, xb = o.R ? 0.5 : 0.46;
  const wood = v % 3 === 0, roofC = wood ? P4.glulam : P4.concrete;
  // le socle et la terrasse de bois
  F.box(xb - xa, 0.04, 0.62, (xa + xb) / 2, 0, -0.06, P4.concreteD);
  F.box(0.8, 0.012, 0.2, 0, 0.04, 0.16, P4.glulamD);
  const G = F.sub(0, 0.04, -0.12);
  // la maison : murs de béton blanc, grande baie vitrée à montants de bois lamellé, brise-soleil de lattes
  G.box(0.6, 0.24, 0.3, 0, 0, 0, P4.concrete);
  G.box(0.36, 0.2, 0.01, -side * 0.06, 0.01, 0.152, P4.glass, 0, true);
  for (let k = 0; k < 5; k++) G.box(0.012, 0.2, 0.014, -side * 0.06 - 0.18 + k * 0.09, 0.01, 0.155, P4.glulam);
  for (let k = 0; k < 7; k++) G.box(0.01, 0.2, 0.03, side * 0.2 + (k - 3) * 0.02, 0.02, 0.17, P4.glulam);
  // un grand motif de tapa sur le pignon
  const T = G.sub(side * 0.301, 0, 0, side * Math.PI / 2);
  T.box(0.22, 0.16, 0.004, 0, 0.04, 0, P0.tapa);
  for (let k = 0; k < 4; k++) for (const [y, up] of [[0.08, true], [0.15, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.025, 3), -0.075 + k * 0.05, y, 0.004, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le grand toit en coque, inspiré du fale, ses côtes de bois sous l'avancée, les panneaux solaires
  shell(G, 0, 0.24, 0, 0.34, [[0.29, 0], [0.26, 0.035], [0.17, 0.08], [0.06, 0.105], [0, 0.11]], roofC, { segs: 6 });
  shell(G, 0, 0.226, 0, 0.34, [[0.3, 0], [0.295, 0.016]], wood ? P4.glulamD : P4.concreteD, { segs: 6 });
  // les rangs de bardeaux de bois (ou les joints du béton), les deux lucarnes, la gouttière
  const prof = [[0.29, 0], [0.26, 0.035], [0.17, 0.08], [0.06, 0.105], [0, 0.11]];
  const rAt = (y: number) => { for (let k = 1; k < prof.length; k++) if (y <= prof[k][1]) { const [r0, y0] = prof[k - 1], [r1, y1] = prof[k]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return 0; };
  for (const y of wood ? [0.012, 0.026, 0.042, 0.058, 0.074, 0.09] : [0.03, 0.07]) shell(G, 0, 0.24 + y, 0, 0.34, [[rAt(y) + 0.004, 0], [rAt(y + 0.006) + 0.002, 0.006]], wood ? (y * 1000) % 2 ? P4.glulamD : dark(P4.glulam, 0.9) : P4.concreteD, { segs: 6 });
  for (const x of [-0.1, 0.1]) { G.add(new THREE.BoxGeometry(0.08, 0.012, 0.06), x, 0.338, 0.06, P4.glass, 0, true, 0, -0.35); G.add(new THREE.BoxGeometry(0.09, 0.008, 0.07), x, 0.333, 0.06, P4.glulamD, 0, false, 0, -0.35); }
  G.rod(0.006, 0.36, 0, 0.226, 0.305, P4.steel); G.rod(0.006, 0.36, 0, 0.226, -0.305, P4.steel);
  // les côtes de bois lamellé qui enjambent le toit, et leur bouquet dressé au pignon, comme les cases du Centre Tjibaou
  for (const x of [-0.12, 0, 0.12]) for (const [r0, y0, r1, y1] of [[0.29, 0, 0.17, 0.08], [0.17, 0.08, 0, 0.11]]) for (const t of [-1, 1]) {
    const dz = t * (r1 - r0), dy = y1 - y0, L = Math.hypot(dz, dy);
    G.add(new THREE.BoxGeometry(0.014, 0.012, L).translate(0, 0.008, L / 2).rotateX(Math.atan2(-dy, dz)), x, 0.24 + y0, t * r0, P4.glulamD);
  }
  for (let k = 0; k < 5; k++) G.box(0.016, 0.22 + k * 0.05 - Math.abs(k - 2) * 0.06, 0.012, -side * (0.42 + Math.abs(k - 2) * 0.01), 0.18, -0.1 + k * 0.05, P4.glulam);
  for (const [a, b] of stadium(0.3, 0.27, 3)) G.add(new THREE.BoxGeometry(0.012, 0.012, 0.1).translate(0, 0, -0.05), a, 0.235, b, P4.glulamD, Math.atan2(a, b));
  const S = G.sub(0, 0.24, -0.13);
  for (const s of [-1, 1]) S.add(new THREE.BoxGeometry(0.13, 0.008, 0.07), s * 0.08, 0.162, 0, P4.solar, 0, false, 0, -0.25);
  // la terrasse : chaise longue, plantes en pot, un vélo ; un habitant
  G.box(0.06, 0.02, 0.12, side * 0.28, 0, 0.3, P4.glulam, 0.3);
  for (const x of [-0.36, 0.36]) { F.cyl(0.03, 0.025, 0.05, 7, x, 0.04, 0.22, P4.concreteD); F.sphere(0.04, x, 0.09, 0.22, 0x4f8a3e); }
  F.fig(-side * 0.18, 0.2, cloth(4, v), 0.4);
  F.palm(side * 0.42, -0.4, 0.66);
  if (!o.F) { bush(F, -0.25, 0.42, 1); bush(F, 0.05, 0.43, 0.9, 0xf4f0e8); F.box(0.8, 0.03, 0.02, 0, 0, 0.47, P4.glulamD); }
  // la piscine du jardin et son plongeoir, les planches de surf contre le mur, le hamac derrière, les lampes
  F.box(0.3, 0.016, 0.16, side * 0.22, 0, 0.36, P4.concrete);
  F.box(0.26, 0.004, 0.12, side * 0.22, 0.016, 0.36, WATER, 0, true);
  F.box(0.05, 0.02, 0.03, side * 0.06, 0.016, 0.36, P4.glulam);
  surfboards(F, side * 0.4, 0.06, side * Math.PI / 2, 3);
  hammock(F, -side * 0.2, -0.43, 0, 0.24, [0xd8484a, 0x3e6aa8, 0xe0b04a][v % 3]);
  for (const x of [-0.43, 0.43]) shellLamp(F, x, 0.34, 0.2);
  bike(F, -side * 0.36, 0.34, 0x3e6aa8, 1.2);
  dog(F, side * 0.04, 0.22, 1, 0xc8a070, true);
  kid(F, side * 0.3, 0.26, cloth(4, v + 3), 2, 'run');
}

/** Hauteurs des tours de l'âge futuriste selon leur rang (comme FUTURE_HOUSE_H de models.ts) */
const TOWER_H = [2.0, 2.7, 3.4, 3.9];

function house5(F: Fr, o: ModelOpts) {
  const v = o.v, tier = o.tier ?? 1, H = TOWER_H[tier] + ((v >> 1) % 3) * 0.12;
  // le bassin et les pilotis, l'anneau du compas d'étoiles au pied
  F.box(0.86, 0.03, 0.7, 0, 0, -0.04, P4.concreteD);
  F.box(0.78, 0.004, 0.62, 0, 0.03, -0.04, WATER);
  F.add(new THREE.TorusGeometry(0.33, 0.008, 3, 16).rotateX(Math.PI / 2), 0, 0.036, -0.04, P5.neon, 0, 'neon');
  for (const [a, b] of stadium(0.1, 0.16, 2)) F.cyl(0.012, 0.016, 0.24, 5, a, 0.03, b - 0.04, P5.shellD);
  if (o.L) F.box(0.2, 0.05, 0.1, -0.42, 1.0, -0.04, P5.pearlGlass, 0, true);
  if (o.R) F.box(0.2, 0.05, 0.1, 0.42, 1.0, -0.04, P5.pearlGlass, 0, true);
  // les coques tressées nacrées, empilées en s'affinant, chacune ceinturée de son jardin de taros et d'algues
  const n = Math.max(4, Math.round((H - 0.4) / 0.3)), step = (H - 0.42) / n;
  for (let i = 0; i < n; i++) {
    // (variante 1 : chaque coque tourne d'un cran sur la précédente ; variante 2 : moins effilée, jardins plus larges)
    const kind = v % 3, y = 0.26 + i * step, t = i / n, r = 0.25 - t * (kind === 2 ? 0.04 : 0.09), m = 0.14 - t * 0.06, c = i % 2 ? P5.shell : P5.weave;
    const ry = kind === 1 ? i * 0.45 : 0, garden = kind === 2 ? 0.05 : 0.03;
    shell(F, 0, y, -0.04, m, [[r * 0.82, 0], [r, step * 0.3], [r * 0.9, step * 0.75], [r * 0.7, step]], c, { segs: 4, ry, cap: i === n - 1 ? 'top' : undefined });
    shell(F, 0, y + step * 0.32, -0.04, m, [[r + 0.006, 0], [r + 0.006, step * 0.22]], P5.pearlGlass, { segs: 4, ry, glow: true });
    if (i % 2 === 0 || (kind === 2 && (n <= 8 || i % 3 === 1))) shell(F, 0, y + step * 0.02, -0.04, m, [[r * 0.86 + garden, 0], [r * 0.86 + garden, 0.03]], P5.algae, { segs: 4, ry });
    if (i % 3 === 1) shell(F, 0, y + step * 0.72, -0.04, m, [[r * 0.92 + 0.004, 0], [r * 0.92 + 0.004, 0.008]], P5.neon, { segs: 4, ry, glow: 'neon' });
    // les rangs du tressage de la coque, plus sombres, en haut et en bas
    for (const [f0, f1] of (n > 8 ? (i % 2 ? [] : [[0.12, 0.82]]) : [[0.12, 0.82], [0.88, 0.85]])) shell(F, 0, y + step * f0, -0.04, m, [[r * (f0 < 0.5 ? 0.88 : 0.86) + 0.006, 0], [r * (f0 < 0.5 ? 0.9 : 0.84) + 0.006, 0.01]], dark(c, f1), { segs: 4, ry });
  }
  // au sommet : le mât et la voile solaire en pince de crabe
  const top = 0.26 + n * step;
  F.cyl(0.008, 0.01, 0.4, 4, 0, top, -0.04, P5.shellD);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.16, 0.36, 0, -0.04, 0.4, 0, 0, 0, 0, -0.04, 0.4, 0, 0.16, 0.36, 0], 3));
  F.add(sail, 0, top + 0.02, -0.04, P5.solar, (v % 4) * 0.7);
  F.add(new THREE.TorusGeometry(0.05, 0.005, 3, 10), 0, top + 0.42, -0.04, P5.neon2, 0, 'neon');
  F.fig(0.3, 0.34, cloth(5, v), 0.4);
  F.fig(-0.28, 0.32, cloth(5, v + 2), -0.5);
  // au pied : jardins de coraux dans le bassin, cuves d'algues qui luisent, lanternes, enfants ; jardins suspendus aux coques
  coralGarden(F.sub(0, 0.03, 0), 0.27, -0.27, 0.08, 500 + v);
  coralGarden(F.sub(0, 0.03, 0), -0.28, 0.18, 0.07, 510 + v, 7);
  for (const s of [-1, 1]) { F.cyl(0.03, 0.03, 0.12, 8, s * 0.36, 0.03, -0.3, P5.algae, true); F.cyl(0.034, 0.034, 0.01, 8, s * 0.36, 0.15, -0.3, P5.shellD); }
  for (const x of [-0.4, 0.4]) shellLamp(F, x, 0.28, 0.22);
  kid(F, 0.05, 0.3, cloth(5, v + 1), 0.5, 'run');
  // sur chaque coque : une rangée de fenêtres qui luisent, et une coque sur deux ses jardins suspendus
  for (let i = 0; i < n; i++) {
    const kind = v % 3, t = i / n, r = 0.25 - t * (kind === 2 ? 0.04 : 0.09), m = 0.14 - t * 0.06, ry = kind === 1 ? i * 0.45 : 0, y = 0.26 + i * step + step * 0.55;
    const W = F.sub(0, 0, -0.04, ry);
    for (const [a, b] of stadium(m, r * 0.97, n > 8 ? 1 : 2)) { const ang = Math.atan2(a - Math.sign(a) * Math.min(Math.abs(a), m / 2), b); W.box(0.05, step * 0.2, 0.006, a, y, b, i % 2 ? 0x3e5f86 : 0x4a6a92, ang, true); }
    if (n > 8 ? i % 3 === 1 : i % 2) for (const [a, b] of stadium(m, r + 0.03, 1)) W.sphere(0.032, a, 0.26 + i * step + step * 0.08, b, (i + a) % 2 > 1 ? 0x5fa84a : 0x4f8a3e, 0.65);
  }
}

function houseM(F: Fr, age: number, o: ModelOpts) {
  [house0, house1, house2, house3, house4, house5][age](F, o);
}

// ---------- La place du village (3 × 3) ----------

/** Banc de tronc de cocotier, couché */
function trunkBench(F: Fr, u: number, w: number, ry: number) { F.add(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6).rotateZ(Math.PI / 2), u, 0.025, w, P0.post, ry); }

function gather0(F: Fr, o: ModelOpts) {
  const seed = 1100 + o.v;
  sand(F, seed, 9, 1.2);
  // la terre battue par les danses, sa couronne plus claire
  F.add(new THREE.CircleGeometry(0.98, 16).rotateX(-Math.PI / 2), 0, 0.004, 0, 0x9a7a52);
  F.add(new THREE.CircleGeometry(0.6, 14).rotateX(-Math.PI / 2), 0, 0.006, 0, 0xb09068);
  // les trois poteaux sculptés des ancêtres derrière le feu, l'abri des anciens, le tas de bois du feu
  for (const [x, z, h] of [[-0.2, -0.62, 0.42], [0, -0.66, 0.5], [0.2, -0.62, 0.42]]) carvedPost(F, x, z, h, 0.024);
  for (const [a2, b2] of [[0.12, -1.02], [0.48, -1.02], [0.12, -1.24], [0.48, -1.24]]) F.cyl(0.01, 0.012, 0.2, 4, a2, 0, b2, P0.postD);
  fareRoof(F, 0.3, 0.2, -1.13, 0.22, 0.15, 0.16, { ridge: false });
  F.box(0.3, 0.006, 0.18, 0.3, 0, -1.13, P1.mat);
  for (const x of [0.2, 0.32, 0.44]) F.fig(x, -1.12, cloth(0, x * 10), 0, true);
  for (let k = 0; k < 6; k++) F.rod(0.016, 0.22, 0.75, 0.016 + Math.floor(k / 3) * 0.03, -0.62 + (k % 3) * 0.034, P0.postD, 0.5);
  // le grand feu au milieu, son cercle de pierres, les bûches
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; F.sphere(0.035, Math.cos(a) * 0.17, 0.01, Math.sin(a) * 0.17, i % 2 ? P0.basalt : P0.basaltL, 0.6); }
  for (let k = 0; k < 5; k++) F.rod(0.02, 0.24, 0, 0.03, 0, P0.postD, (k / 5) * Math.PI, 0.25);
  F.box(0.12, 0.03, 0.12, 0, 0.005, 0, 0xff8a2a, 0.4, true);
  F.flame(0, 0.04, 0, 1.8);
  F.smoke(0, 0.3, 0, 1);
  // les bancs de troncs en cercle, les danseurs, ceux qui chantent assis, les tambours
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    trunkBench(F, Math.cos(a) * 0.72, Math.sin(a) * 0.72, Math.PI / 2 - a);
    F.fig(Math.cos(a) * 0.8, Math.sin(a) * 0.8, cloth(0, i), -Math.PI / 2 - a, true);
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; F.fig(Math.cos(a) * 0.42, Math.sin(a) * 0.42, cloth(0, i + 2), -a, false, 'cheer'); }
  for (const [x, z] of [[-0.55, -0.85], [-0.4, -0.95], [-0.25, -0.98]]) drum(F, x, z, 0.14);
  F.fig(-0.4, -1.05, cloth(0, 4), 0, false);
  // quatre torches, les palmiers du rivage, deux pirogues tirées au sec, le four de terre, les poissons qui sèchent
  for (const [x, z] of [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]]) torch(F, x, z, 0.34);
  for (const [x, z, h] of [[-1.3, -0.4, 0.8], [-1.25, 0.5, 0.7], [1.3, -1.2, 0.85], [0.6, -1.3, 0.7], [1.32, 0.3, 0.75]]) F.palm(x, z, h);
  vaa(F, 0.95, 1.2, 0.2, 0.42); vaa(F, 0.55, 1.3, -0.1, 0.38, P0.postD);
  umu(F, 1.05, -0.4); umu(F, 1.15, -0.15);
  K.dryingRack(F.p, ...F.at(-1.05, 1.15), 0.3, true);
  cocos(F, 1.2, 0.6, 8);
  K.wickerBasket(F.p, ...F.at(-0.85, 0.5), 0xd8b040);
  tapaFrame(F, -1.2, -1.2, 0.6);
  // la vie du campement : cochons et poules, chiens, enfants qui courent, le kava, filets, calebasses, nattes
  pig(F, 0.0, 1.05, 0.4); pig(F, 0.16, 1.12, -2.6, 0x8a5a44);
  hen(F, -0.3, 1.2, 0.5); hen(F, -0.36, 1.1, 2.2, 0xe8e0d0); hen(F, -0.22, 1.08, -1.4, 0x3a3230);
  dog(F, 0.62, 0.5, 2.2, 0xc8a070, true); dog(F, -0.58, -0.62, 0.6, 0x3a3230);
  kid(F, 0.3, -0.55, cloth(0, 1), 0.6); kid(F, -0.2, 0.58, cloth(0, 3), 2.2);
  kavaBowl(F, -0.42, 1.12, 3, 0);
  fishNet(F, 0.2, -1.25, 0, 0.24); fishRack(F, 1.22, 0.92, Math.PI / 2);
  gourds(F, -0.9, -0.62, 4, seed); rolledMats(F, 0.85, -0.78, 0.4);
  canoeOnTrestles(F, -1.06, -0.08, Math.PI / 2, 0.3);
}

function gather1(F: Fr, o: ModelOpts) {
  const seed = 1120 + o.v;
  sand(F, seed, 6, 1.25);
  // la place des danses : dalles de basalte, bordure de pierres dressées, la petite plateforme des anciens au fond
  F.box(2.04, 0.018, 1.44, 0, 0, 0.1, P0.basalt);
  F.box(1.96, 0.02, 1.36, 0, 0, 0.1, P1.coral);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) if ((i + j) % 3 === 0) F.box(0.18, 0.004, 0.18, -0.9 + i * 0.2, 0.02, -0.5 + j * 0.2, P1.coralD);
  for (let i = 0; i < 14; i++) {
    const t = i / 13, x = -1.0 + t * 2.0, h = 0.08 + hash2(i, 1, seed) * 0.06;
    for (const z of [-0.6, 0.8]) if (!(z > 0 && Math.abs(x) < 0.2)) F.box(0.06, h, 0.04, x, 0, z, i % 2 ? P1.coral : P0.basalt);
  }
  paepae(F, 0, -1.0, 1.1, 0.5, 0.1, seed + 3, P1.coralD, false);
  const G = F.sub(0, 0.11, -1.0);
  for (const [a, b] of stadium(0.5, 0.16, 2)) G.cyl(0.014, 0.015, 0.2, 5, a, 0, b, P1.carved);
  G.box(0.8, 0.006, 0.3, 0, 0, 0, P1.mat);
  fareRoof(G, 0, 0.2, 0, 0.5, 0.26, 0.34);
  tapa(G, 0, 0.17, 0.165, 0.7, 0.03);
  for (const x of [-0.25, 0, 0.25]) G.fig(x, -0.02, cloth(1, x * 8 + 3), 0, true);
  // les deux poteaux sculptés de l'entrée, les danseurs en deux rangs, les tambours sous leur abri
  for (const s of [-1, 1]) carvedPost(F, s * 0.22, 0.85, 0.42, 0.026);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) F.fig(-0.5 + i * 0.25, 0.0 + r * 0.25, cloth(1, i + r), Math.PI, false, 'cheer', 0.02);
  for (let i = 0; i < 3; i++) { drum(F, 1.15, -0.3 + i * 0.14, 0.13); F.fig(1.25, -0.3 + i * 0.14, cloth(1, i), -Math.PI / 2, true); }
  fareRoof(F, 1.18, 0.24, -0.16, 0.24, 0.14, 0.16, { ridge: false });
  for (const [a, b] of [[1.08, -0.38], [1.08, 0.06], [1.3, -0.38], [1.3, 0.06]]) F.cyl(0.008, 0.01, 0.24, 4, a, 0, b, P0.post);
  // le public assis sur l'herbe, torches, palmiers, buissons de tiaré
  for (let i = 0; i < 6; i++) F.fig(-1.15, -0.4 + i * 0.18, cloth(1, i + 4), Math.PI / 2, true);
  for (const [x, z] of [[-1.05, 0.95], [1.05, 0.95], [-0.7, -0.65], [0.7, -0.65]]) torch(F, x, z, 0.32);
  for (const [x, z, h] of [[-1.3, -1.25, 0.8], [1.3, -1.2, 0.8], [1.35, 1.15, 0.7], [-1.35, 1.2, 0.75]]) F.palm(x, z, h);
  for (const [x, z] of [[-0.6, 1.2], [0.6, 1.2], [1.25, 0.6]]) bush(F, x, z, 1.3, 0xf4f0e8);
  umu(F, -1.1, 1.0);
  // les bêtes, les enfants, les calebasses des offrandes
  hen(F, 0.95, 1.05, 0.5); hen(F, 1.02, 1.12, 2.4, 0xe8e0d0);
  dog(F, -0.85, 1.15, 0.4, 0xb89060, true);
  kid(F, 0.3, 1.12, cloth(1, 2), 0.3); kid(F, -0.3, 1.18, cloth(1, 4), -2.6);
  gourds(F, -0.95, -0.85, 4, seed);
}

function gather2(F: Fr, o: ModelOpts) {
  const seed = 1140 + o.v;
  sand(F, seed, 4, 1.25);
  // le pā sur sa butte : la terrasse haute et sa palissade, la grande maison de réunion à pignon et porche
  terrace(F, 0, -0.62, 2.7, 1.5, 0.12, seed);
  palisade(F, [[-1.38, 0.1], [-1.38, -1.4], [1.38, -1.4], [1.38, 0.1]], 0.24, 0.1, 6);
  const T = F.sub(0, 0.128, 0);
  whare(T, 0, -0.66, { wd: 0.86, d: 0.96, h: 0.3, porch: 0.24 });
  for (const sx of [-1, 1]) { carvedPost(T, sx * 0.26, -0.12, 0.3, 0.02); T.fig(sx * 0.18, 0.0, cloth(2, sx + 3), 0, true); }
  for (const sx of [-1, 1]) { pataka(T, sx * 0.95, -0.95, sx * 0.4, 1.1); T.palm(sx * 1.15, -0.4, 0.75); }
  // devant, la place nue (marae) où l'on accueille les invités, et sa porte sculptée dans la palissade basse
  F.box(2.5, 0.01, 1.2, 0, 0, 0.8, 0xa58a62);
  for (const sx of [-1, 1]) {
    palisade(F, [[sx * 1.38, 1.38], [sx * 0.32, 1.38]], 0.18, 0.1, 5);
    F.box(0.07, 0.6, 0.06, sx * 0.22, 0, 1.38, PA.red);
    F.sphere(0.04, sx * 0.22, 0.64, 1.38, PA.redD, 1.25);
    for (const k of [0.2, 0.38]) F.add(new THREE.CircleGeometry(0.008, 5), sx * 0.22 + sx * 0.012, k + 0.1, 1.412, P1.nacre);
  }
  F.box(0.52, 0.05, 0.05, 0, 0.56, 1.38, PA.redD);
  F.box(0.08, 0.08, 0.03, 0, 0.61, 1.39, PA.red);
  // les guerriers qui dansent l'accueil en deux rangs, les invités en face
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) F.fig(-0.5 + i * 0.25, 0.48 + r * 0.2, cloth(2, i + r), Math.PI, false, 'cheer', 0.01);
  for (let i = 0; i < 4; i++) F.fig(-0.36 + i * 0.24, 1.12, cloth(2, i + 5), 0);
  // les bannières aux couleurs du chef, les torches, la grande pirogue double des invités tirée au bord, les patates douces
  for (const x of [-0.95, 0.95]) {
    F.cyl(0.01, 0.012, 0.6, 4, x, 0, 0.3, P1.carved);
    const [wx, wz] = F.at(x, 0.3), sw = K.sway([wx, F.y + 0.58, wz], [0, 1, 0], 0.35, 0.7);
    sw.box(0.02, 0.24, 0.08, 0.012, -0.25, 0.04, TEAM_BANNER); sw.box(0.022, 0.012, 0.08, 0.012, -0.03, 0.04, TEAM_B);
  }
  for (const [x, z] of [[-0.5, 1.2], [0.5, 1.2]]) torch(F, x, z, 0.32);
  doubleCanoe(F, 0.95, 0.85, -0.3, 0.72);
  kumara(F, -1.0, 0.85, 4, 3, seed);
  F.palm(-1.35, 1.35, 0.7);
}

function gather3(F: Fr, o: ModelOpts) {
  const seed = 1160 + o.v;
  // le parvis de corail, le marché couvert : piliers de chaux, toit de tôle peinte arrondi aux deux bouts
  F.box(2.6, 0.016, 2.0, 0, 0, 0.1, P1.coral);
  for (let i = 0; i < 12; i++) F.box(0.2, 0.003, 0.2, -1.1 + i * 0.2, 0.016, 1.0, dark(P1.coral, 0.9));
  F.box(2.0, 0.04, 0.9, 0, 0, -0.35, P3.limeD);
  const G = F.sub(0, 0.04, -0.35);
  for (const [a, b] of stadium(1.4, 0.4, 2)) { G.box(0.05, 0.36, 0.05, a, 0, b, P3.lime); G.box(0.07, 0.03, 0.07, a, 0.33, b, P3.limeD); }
  for (let k = -2; k <= 2; k++) for (const b of [-0.4, 0.4]) { G.box(0.05, 0.36, 0.05, k * 0.28, 0, b, P3.lime); }
  tapa(G, 0, 0.32, 0.43, 1.4, 0.03);
  const R = G.sub(0, 0.36, 0);
  ironRoof(R, 1.4, 0.5, 0.42, [P3.paintRust, P3.paintGreen][o.v % 2]);
  // les étals : régimes de bananes, poissons, cocos, taros ; les marchandes assises, les lampes
  for (let k = 0; k < 5; k++) {
    const x = -0.6 + k * 0.3, goods = [0xe0c040, 0x9ab0c0, COCO, TARO, 0xc8784a][k];
    G.box(0.22, 0.08, 0.14, x, 0, 0.05, P0.post);
    for (let j = 0; j < 4; j++) G.sphere(0.02, x - 0.07 + j * 0.045, 0.09, 0.05, goods);
    G.fig(x, -0.08, cloth(3, k), 0, true);
    G.box(0.02, 0.03, 0.02, x, 0.3, 0.05, LAMP, 0, true);
  }
  // la foule, la charrette de coprah et ses sacs, le mât aux couleurs de l'île, palmiers, bancs
  for (let i = 0; i < 8; i++) F.fig(-0.9 + i * 0.26, 0.45 + (i % 3) * 0.18, cloth(3, i + 1), (i % 2 ? 1 : -1) * 2.6);
  F.box(0.24, 0.06, 0.14, 0.9, 0.06, 0.75, P0.post);
  for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 8).rotateX(Math.PI / 2), 0.9, 0.06, 0.75 + s * 0.08, P0.postD);
  for (let k = 0; k < 3; k++) F.sphere(0.04, 0.84 + k * 0.06, 0.13, 0.75, P3.copra, 0.7);
  F.cyl(0.008, 0.01, 0.7, 4, -1.1, 0, 0.9, P3.lime);
  { const [x, z] = F.at(-1.1, 0.9), sw = K.sway([x, F.y + 0.68, z], [0, 1, 0], 0.5, 0.7); sw.box(0.16, 0.1, 0.004, 0.08, -0.1, 0, TEAM_FLAG); }
  for (const [x, z, h] of [[-1.35, -1.2, 0.85], [1.35, -1.2, 0.85], [-1.35, 1.25, 0.75], [1.35, 0.3, 0.8]]) F.palm(x, z, h);
  for (const x of [-0.5, 0.5]) { F.box(0.24, 0.03, 0.06, x, 0.04, 1.15, P0.post); F.box(0.24, 0.05, 0.01, x, 0.07, 1.18, P0.post); }
  bush(F, -1.2, 0.4, 1.2); bush(F, 1.2, 0.95, 1.2, 0xf4f0e8);
  sand(F, seed, 3, 1.3);
  // derrière le marché : les arbres à pain, le cochon, les sacs de coprah ; sur les côtés, les étals sous leur auvent
  breadfruit(F, -0.6, -1.15, 0.5, 1); breadfruit(F, 0.55, -1.2, 0.46, 2);
  pig(F, 0.05, -1.1, 0.6); hen(F, -0.15, -1.05, 1.4); hen(F, 0.2, -1.2, -0.4, 0xe8e0d0);
  for (let k = 0; k < 4; k++) F.sphere(0.04, -1.0 + (k % 2) * 0.08, 0, -0.95 - Math.floor(k / 2) * 0.07, P3.copra, 0.75);
  stall(F, -1.22, -0.25, Math.PI / 2, 0xe0c040, P3.paintGreen, cloth(3, 2));
  stall(F, 1.22, -0.3, -Math.PI / 2, 0xc8784a, P3.paintRust, cloth(3, 4));
  // devant : les lanternes, les vélos, le chien, les enfants
  for (const x of [-0.9, 0.9]) streetLamp(F, x, 1.0, 0.34);
  bike(F, -0.8, 1.25, P3.paintRust, 0.2); bike(F, -0.7, 1.27, P3.paintBlue, 0.1);
  breadfruit(F, -1.15, 0.62, 0.5, 5); breadfruit(F, 0.02, 1.3, 0.46, 6);
  flowerBed(F, -0.5, 0.98, 0.3, 0.1, seed); flowerBed(F, 0.5, 0.98, 0.3, 0.1, seed + 1);
  dog(F, -0.7, 0.95, 0.8, 0xc8a070, true); hen(F, 0.22, 1.05, 0.4);
  kid(F, 0.5, 0.95, cloth(3, 5), 2.4); kid(F, 0.62, 1.0, cloth(3, 6), 2.6);
}

function gather4(F: Fr, o: ModelOpts) {
  // le parc : pelouse, allées, le pavillon aux côtes de bois lamellé dressées en demi-cercle (comme les cases du Centre
  // Tjibaou), sa scène, le grand motif de tapa incrusté dans le dallage
  F.box(2.8, 0.012, 2.8, 0, 0, 0, 0x8ab86a);
  F.box(0.4, 0.004, 2.8, 0, 0.012, 0, P4.concreteD); F.box(2.8, 0.004, 0.4, 0, 0.012, 0.3, P4.concreteD);
  F.add(new THREE.CircleGeometry(0.75, 16).rotateX(-Math.PI / 2), 0, 0.017, 0.3, P4.concrete);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; F.add(new THREE.CircleGeometry(0.07, 3).rotateX(-Math.PI / 2), Math.cos(a) * 0.6, 0.019, 0.3 + Math.sin(a) * 0.6, i % 2 ? P0.tapaBrown : P0.tapaBlack, -a); }
  F.box(1.2, 0.05, 0.5, 0, 0, -0.75, P4.concreteD);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.05 + (i / 10) * 0.9), x = Math.cos(a) * 0.62, z = -0.75 - Math.sin(a) * 0.36, h = 0.5 + Math.sin(a) * 0.45;
    F.box(0.04, h, 0.03, x, 0.05, z, P4.glulam, -a + Math.PI / 2);
    F.box(0.05, 0.02, 0.04, x, 0.05 + h, z, P4.glulamD, -a + Math.PI / 2);
  }
  shell(F, 0, 0.5, -0.8, 0.5, [[0.4, 0], [0.34, 0.08], [0, 0.14]], P4.glulam, { segs: 6 });
  F.fig(0, -0.6, cloth(4, 1), 0, false, 'cheer', 0.05);
  F.fig(0.2, -0.65, cloth(4, 3), 0, false, 'idle', 0.05);
  // le public, les promeneurs, bancs, palmiers en jardinières, lampadaires, massifs
  for (let i = 0; i < 7; i++) F.fig(-0.45 + i * 0.15, 0.05 + (i % 2) * 0.1, cloth(4, i), Math.PI, true);
  for (let i = 0; i < 5; i++) F.fig(-1.0 + i * 0.5, 1.05 - (i % 2) * 0.15, cloth(4, i + 2), i % 2 ? 0.8 : -2.2);
  for (const [x, z, r] of [[-0.9, 0.3, 0], [0.9, 0.3, Math.PI], [-0.4, 1.0, Math.PI / 2], [0.4, 1.0, Math.PI / 2]]) { F.box(0.22, 0.025, 0.06, x, 0.03, z, P4.glulam, r); F.box(0.22, 0.05, 0.01, x, 0.055, z, P4.glulamD, r); }
  for (const [x, z, h] of [[-1.25, -1.2, 0.85], [1.25, -1.2, 0.85], [-1.2, 1.2, 0.8], [1.2, 1.2, 0.8], [-1.25, 0, 0.7], [1.25, 0, 0.7]]) { F.cyl(0.08, 0.07, 0.06, 8, x, 0, z, P4.concreteD); F.palm(x, z, h); }
  for (const [x, z] of [[-0.75, -0.2], [0.75, -0.2], [-0.75, 0.8], [0.75, 0.8]]) { F.cyl(0.006, 0.008, 0.36, 4, x, 0, z, P4.steel); F.box(0.05, 0.015, 0.05, x, 0.36, z, LAMP, 0, true); }
  for (const [x, z] of [[-0.9, -0.6], [0.9, -0.6], [-0.95, 0.75], [0.95, 0.75]]) bush(F, x, z, 1.4, x < 0 ? 0xd8484a : 0xf4f0e8);
  // des arbres à pain, la mare aux nénuphars, le râtelier de planches de surf, les vélos, enfants et chiens
  for (const [x, z, k] of [[-0.95, -1.0, 1], [0.95, -1.0, 2], [-0.78, 1.25, 3], [0.78, 1.25, 4]]) breadfruit(F, x, z, 0.5, k);
  F.add(new THREE.CircleGeometry(0.2, 10).rotateX(-Math.PI / 2), -1.0, 0.016, 0.62, WATER, 0, true);
  for (let k = 0; k < 4; k++) F.add(new THREE.CircleGeometry(0.03, 6).rotateX(-Math.PI / 2), -1.08 + k * 0.05, 0.019, 0.58 + (k % 2) * 0.08, 0x5e8f3e);
  surfboards(F, 1.1, 0.62, -Math.PI / 2, 4);
  bike(F, 1.1, 0.42, 0x3e6aa8, 0); bike(F, 1.16, 0.4, 0xd8484a, 0);
  kid(F, -0.3, 0.66, cloth(4, 2), 0.5); kid(F, 0.35, 0.7, cloth(4, 4), 2.4);
  dog(F, 0.6, 1.15, 1.2, 0xc8a070);
  for (const [x, z] of [[-0.25, -0.2], [0.25, -0.2]]) shellLamp(F, x, z, 0.24);
}

function gather5(F: Fr, o: ModelOpts) {
  // l'agora des cités-récifs : gradins arrondis plantés de taros et d'algues, la coque nacrée sur ses piliers, les voiles
  // solaires, et le compas d'étoiles en néon violet incrusté dans le sol
  F.box(2.8, 0.02, 2.8, 0, 0, 0, P5.shellD);
  for (let k = 0; k < 3; k++) {
    shell(F, 0, 0.02, 0, 0, [[1.3 - k * 0.15, 0], [1.3 - k * 0.15, 0.04 + k * 0.04]], k % 2 ? P5.weave : P5.shell, { segs: 10, cap: 'top' });
    shell(F, 0, 0.06 + k * 0.04, 0, 0, [[1.25 - k * 0.15, 0], [1.25 - k * 0.15, 0.012]], P5.algae, { segs: 10 });
  }
  F.add(new THREE.CircleGeometry(0.82, 16).rotateX(-Math.PI / 2), 0, 0.145, 0, P5.pearlGlass);
  F.add(new THREE.TorusGeometry(0.7, 0.012, 3, 24).rotateX(Math.PI / 2), 0, 0.15, 0, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.4, 0.008, 3, 20).rotateX(Math.PI / 2), 0, 0.15, 0, P5.neon2, 0, 'neon');
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, l = i % 4 ? 0.12 : 0.28; F.box(0.012, 0.006, l, Math.cos(a) * (0.7 - l / 2), 0.145, Math.sin(a) * (0.7 - l / 2), i % 4 ? P5.neon : P5.neon2, Math.PI / 2 - a, 'neon'); }
  // la coque nacrée posée sur quatre piliers, et ses deux voiles solaires
  for (const [a, b] of stadium(0.5, 0.35, 1)) F.cyl(0.02, 0.025, 0.62, 5, a, 0.145, b - 0.75, P5.shellD);
  shell(F, 0, 0.75, -0.75, 0.5, [[0.36, 0], [0.42, 0.06], [0.3, 0.14], [0, 0.18]], P5.shell, { segs: 6, cap: 'both' });
  shell(F, 0, 0.72, -0.75, 0.5, [[0.37, 0], [0.37, 0.03]], P5.neon, { segs: 6, glow: 'neon' });
  for (const s of [-1, 1]) {
    F.cyl(0.01, 0.014, 1.2, 4, s * 1.05, 0.02, -0.95, P5.shellD);
    const sail = new THREE.BufferGeometry();
    sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, s * -0.4, 0.75, 0, s * 0.05, 1.0, 0, 0, 0, 0, s * 0.05, 1.0, 0, s * -0.4, 0.75, 0], 3));
    F.add(sail, s * 1.05, 0.2, -0.95, P4.solar, s * 0.4);
  }
  // les habitants, les palmiers, les bassins
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; F.fig(Math.cos(a) * 0.55, Math.sin(a) * 0.55 + 0.1, cloth(5, i), -a, false, i % 3 ? 'idle' : 'cheer', 0.145); }
  for (let i = 0; i < 5; i++) F.fig(-0.4 + i * 0.2, -0.75, cloth(5, i + 1), 0, true, 'idle', 0.145);
  for (const [x, z, h] of [[-1.3, 1.3, 0.85], [1.3, 1.3, 0.85], [-1.3, -1.3, 0.85], [1.3, -1.3, 0.85]]) F.palm(x, z, h);
  for (const s of [-1, 1]) { F.box(0.3, 0.03, 0.3, s * 1.1, 0.02, 0.9, P5.shell); F.box(0.26, 0.004, 0.26, s * 1.1, 0.05, 0.9, WATER); }
  // jardins de coraux dans les bassins, lanternes de coquillage tout autour, gens assis sur les gradins, enfants
  for (const s2 of [-1, 1]) coralGarden(F.sub(0, 0.054, 0), s2 * 1.1, 0.9, 0.1, 600 + s2, 8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; shellLamp(F.sub(0, 0.04, 0), Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0.22); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.6; if (Math.sin(a) < -0.5) continue; F.fig(Math.cos(a) * 1.07, Math.sin(a) * 1.07, cloth(5, i + 3), -Math.PI / 2 - a, true, 'idle', 0.08); }
  for (const [x, z, k] of [[-1.25, 0.25, 1], [1.25, 0.25, 2], [-0.5, 1.32, 3], [0.5, 1.32, 4]]) breadfruit(F, x, z, 0.55, k);
  kid(F.sub(0, 0.145, 0), 0.15, 0.35, cloth(5, 2), 0.3); kid(F.sub(0, 0.145, 0), -0.25, 0.3, cloth(5, 4), 2.3);
  for (const s2 of [-1, 1]) { F.cyl(0.035, 0.035, 0.14, 8, s2 * 0.85, 0.02, 1.2, P5.algae, true); F.cyl(0.04, 0.04, 0.012, 8, s2 * 0.85, 0.16, 1.2, P5.shellD); }
  void o;
}

// ---------- Le bûcheron et la carrière ----------

function lumber0(F: Fr) {
  K.workGround(F.p, 1200, [[-0.15, -0.2, 0.25], [0.25, 0.2, 0.12]], { patches: 6, ferns: 3, chips: 10, pebbles: 3 });
  // l'abri de palmes en appentis, sur ses perches
  for (const x of [-0.32, 0.02]) { F.cyl(0.01, 0.012, 0.3, 4, x, 0, -0.08, P0.postD); F.cyl(0.01, 0.012, 0.12, 4, x, 0, -0.34, P0.postD); }
  F.add(new THREE.BoxGeometry(0.44, 0.02, 0.34).translate(0, 0, 0), -0.15, 0.22, -0.21, P0.thatch, 0, false, 0);
  shell(F, -0.15, 0.2, -0.21, 0.3, [[0.12, 0], [0, 0.06]], P0.thatchD, { segs: 2 });
  // troncs de cocotiers couchés, souches, palmes coupées en tas, l'herminette de pierre
  for (let k = 0; k < 4; k++) F.rod(0.026, 0.5, -0.1, 0.026 + (k > 2 ? 0.045 : 0), -0.24 + (k % 3) * 0.055, k % 2 ? 0x9a7452 : 0x8a6a48);
  for (const [x, z] of [[0.3, -0.3], [0.36, 0.06]]) { F.cyl(0.03, 0.04, 0.05, 6, x, 0, z, 0x9a7452); F.cyl(0.028, 0.028, 0.004, 6, x, 0.05, z, 0xd8b88a); }
  for (let k = 0; k < 4; k++) F.add(new THREE.BoxGeometry(0.3, 0.01, 0.06), -0.25, 0.01 + k * 0.012, 0.28, LEAF, 0.3 + k * 0.4);
  F.palm(0.36, -0.36, 0.6);
  F.palm(-0.4, 0.08, 0.55);
  // le bûcheron à l'herminette sur un tronc, un autre qui porte des palmes
  F.rod(0.03, 0.4, 0.15, 0.03, 0.18, 0x9a7452, 0.4);
  F.fig(0.18, 0.28, cloth(0, 1), Math.PI, false, 'cheer');
  F.fig(-0.05, 0.34, cloth(0, 3), 2.4);
  cocos(F, 0.36, 0.34, 5);
  // les poules qui picorent les copeaux, le chien, le panier de palmes tressées, les calebasses d'eau
  hen(F, -0.32, 0.12, 0.4); hen(F, -0.26, 0.18, 2.2, 0xe8e0d0);
  dog(F, 0.06, 0.12, 2.6, 0xc8a070, true);
  K.wickerBasket(F.p, ...F.at(-0.42, -0.36), LEAF, 0.8);
  gourds(F, 0.24, -0.04, 3, 1201);
  F.fig(-0.2, -0.02, cloth(0, 2), 0.6, true);
  // le faisceau de perches dressées en cône, qui sèchent debout, lié en tête
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; beam(F, [0.3 + Math.cos(a) * 0.1, 0, -0.06 + Math.sin(a) * 0.08], [0.3, 0.46, -0.06], 0.008, k % 2 ? 0x9a7452 : 0x8a6a48); }
  F.cyl(0.016, 0.016, 0.03, 6, 0.3, 0.4, -0.06, P0.sennit);
  // le séchoir des perches fendues sur ses fourches, et le poteau sculpté du clan des coupeurs
  for (const x of [-0.42, -0.18]) beam(F, [x, 0, 0.0], [x, 0.24, 0.0], 0.01, P0.postD);
  F.rod(0.01, 0.3, -0.3, 0.24, 0.0, P0.post);
  for (let k = 0; k < 6; k++) F.box(0.012, 0.2, 0.008, -0.4 + k * 0.04, 0.05, 0.004, k % 2 ? 0xb08a5e : 0x9a7452, 0, false, (k % 3 - 1) * 0.06);
  carvedPost(F, -0.02, -0.4, 0.4, 0.018);
}

function lumber1(F: Fr) {
  K.workGround(F.p, 1210, [[0, -0.18, 0.28]], { patches: 5, ferns: 2, chips: 12, pebbles: 2 });
  // la coupe à ciel ouvert (la maison, elle, est un fare sur paepae) : les chevalets en croix, les troncs dessus
  const G = F.sub(-0.05, 0, -0.2);
  for (const x of [-0.18, 0.18]) for (const s of [-1, 1]) beam(G, [x, 0, s * 0.06], [x, 0.14, -s * 0.06], 0.008, P0.postD);
  for (let k = 0; k < 3; k++) G.rod(0.024, 0.48, 0, 0.13 + (k === 1 ? 0.04 : 0), -0.03 + k * 0.03, k % 2 ? 0x8a6a48 : 0x9a7452);
  G.fig(0.0, 0.12, cloth(1, 2), Math.PI, false, 'cheer');
  // les tresses de fibre de coco qu'on roule en cordes, la fileuse assise
  for (let k = 0; k < 3; k++) G.add(new THREE.TorusGeometry(0.025, 0.008, 3, 8).rotateX(Math.PI / 2), 0.2 - k * 0.06, 0.008, 0.16, P0.sennit);
  G.fig(0.26, 0.2, cloth(1, 3), Math.PI, true);
  // le haut séchoir des cordes entre deux poteaux sculptés, les cordes qui pendent en boucles
  for (const x of [-0.42, -0.04]) carvedPost(F, x, -0.44, 0.42, 0.014);
  for (const y of [0.26, 0.38]) F.rod(0.006, 0.4, -0.23, y, -0.44, P0.post);
  for (let k = 0; k < 8; k++) F.box(0.006, 0.1 + (k % 3) * 0.04, 0.006, -0.38 + k * 0.045, (k % 2 ? 0.26 : 0.38) - 0.1 - (k % 3) * 0.04, -0.44, k % 2 ? P0.sennit : dark(P0.sennit, 0.85));
  // le grimpeur dans le cocotier, son compagnon qui ramasse les noix, le tas de cocos, les paniers
  F.palm(0.44, 0.42, 0.66);
  F.fig(0.45, 0.46, cloth(1, 1), Math.PI, false, 'idle', 0.3);
  // l'échelle à encoches posée contre le cocotier
  beam(F, [0.36, 0, 0.42], [0.43, 0.3, 0.42], 0.01, P0.post);
  for (let k = 1; k < 6; k++) F.box(0.03, 0.004, 0.012, 0.36 + k * 0.0117, k * 0.05, 0.42, P0.postD);
  F.fig(0.18, 0.36, cloth(1, 4), -0.6);
  cocos(F, 0.08, 0.36, 8);
  K.wickerBasket(F.p, ...F.at(-0.2, 0.32), COCO, 0.9);
  F.palm(-0.38, 0.3, 0.55);
  for (const [x, z] of [[-0.36, -0.42], [0.4, -0.36]]) { F.cyl(0.026, 0.034, 0.05, 6, x, 0, z, 0x9a7452); F.cyl(0.024, 0.024, 0.004, 6, x, 0.05, z, 0xd8b88a); }
  for (let k = 0; k < 3; k++) F.add(new THREE.BoxGeometry(0.26, 0.01, 0.05), -0.3, 0.008 + k * 0.01, 0.05, LEAF, 1.2 + k * 0.5);
}

function lumber2(F: Fr) {
  K.workGround(F.p, 1220, [[0, -0.1, 0.34]], { patches: 5, chips: 20, pebbles: 2 });
  // le chantier des pirogues : l'abri à pignon sur poteaux, sans murs
  whare(F, 0, -0.18, { wd: 0.5, d: 0.4, h: 0.17, open: true });
  // sous l'abri, le grand tronc qu'on creuse en coque : son creux sombre, les copeaux, deux tailleurs à l'herminette
  F.add(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 7).rotateZ(Math.PI / 2).scale(1, 0.8, 1), 0, 0.045, -0.18, 0x9a7452);
  for (const s of [-1, 1]) F.add(new THREE.ConeGeometry(0.045, 0.1, 7).rotateZ(-s * Math.PI / 2).scale(1, 0.8, 1), s * 0.32, 0.045, -0.18, 0x9a7452);
  F.box(0.44, 0.006, 0.05, 0, 0.079, -0.18, 0x4a3828);
  for (const s of [-1, 1]) F.box(0.03, 0.03, 0.12, s * 0.2, 0, -0.18, P0.postD);
  F.fig(-0.08, -0.05, cloth(2, 1), Math.PI, false, 'run');
  F.fig(0.12, -0.31, cloth(2, 3), 0, false, 'run');
  // l'étrave sculptée rouge qui attend sa coque, les troncs, la pirogue finie tirée devant, palmiers
  F.add(new THREE.BoxGeometry(0.04, 0.2, 0.015).translate(0, 0.1, 0), -0.36, 0, 0.1, PA.red, 0.4, false, 0.25);
  F.sphere(0.022, -0.38, 0.19, 0.1, PA.redD, 1.2);
  for (let k = 0; k < 3; k++) F.rod(0.03, 0.4, 0.2, 0.03 + (k > 1 ? 0.05 : 0), 0.18 + (k % 2) * 0.06, 0x9a7452, 0.15);
  // les hautes poupes sculptées rouges qui attendent d'être liées à la coque, debout contre l'abri
  for (const s of [-1, 1]) { F.add(new THREE.BoxGeometry(0.05, 0.36, 0.014).translate(0, 0.18, 0), s * 0.34, 0, -0.38, PA.red, 0, false, s * 0.12); F.sphere(0.02, s * 0.36, 0.37, -0.38, PA.redD, 1.3); for (let k = 0; k < 3; k++) F.sphere(0.008, s * 0.34, 0.1 + k * 0.09, -0.372, P1.nacre); }
  // la grande pirogue double finie, sa voile en pince de crabe dressée, prête à partir ; ses chevalets
  doubleCanoe(F, -0.04, 0.36, 0, 0.6, { sail: true });
  for (const x of [-0.2, 0.12]) F.box(0.03, 0.02, 0.24, x, 0, 0.36, P0.postD);
  F.fig(0.3, 0.38, cloth(2, 2), -1.2);
  F.palm(-0.42, -0.42, 0.6);
  F.palm(0.44, -0.4, 0.5);
}

/** Bloc de basalte en prismes (les colonnes à six pans) */
function basaltColumns(F: Fr, u: number, w: number, seed: number, n = 7) {
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash2(i, k, seed), a = h(1) * 6.28, r = h(2) * 0.1;
    F.cyl(0.04, 0.042, 0.1 + h(3) * 0.2, 6, u + Math.cos(a) * r, 0, w + Math.sin(a) * r * 0.6, i % 2 ? P0.basalt : dark(P0.basalt, 0.85));
  }
}

/** Une perche droite d'un point à un autre (u, v, w), posée dans le repère : chèvres de levage, faisceaux, chevalets */
function beam(F: Fr, a: [number, number, number], b: [number, number, number], r: number, c: number) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = new THREE.CylinderGeometry(r, r * 1.15, L, 5).translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Une statue d'ancêtre (tiki) de basalte, debout, la tête large et les yeux creusés ; done < 1 la laisse à moitié dégagée du bloc */
function tiki(F: Fr, u: number, w: number, h: number, ry = 0, done = 1) {
  const G = F.sub(u, 0, w, ry);
  if (done < 1) G.box(h * 0.42, h * (1 - done) * 0.9, h * 0.32, 0, 0, 0, dark(P0.basalt, 0.9));
  G.cyl(h * 0.13, h * 0.16, h * 0.55, 6, 0, 0, 0, P0.basaltL);
  G.box(h * 0.36, h * 0.36, h * 0.28, 0, h * 0.55, 0, P0.basaltL);
  for (const s of [-1, 1]) G.box(h * 0.11, h * 0.08, 0.006, s * h * 0.09, h * 0.74, h * 0.14, dark(P0.basalt, 0.7));
  G.box(h * 0.2, h * 0.04, 0.006, 0, h * 0.6, h * 0.14, dark(P0.basalt, 0.75));
  for (const s of [-1, 1]) G.box(h * 0.06, h * 0.26, h * 0.06, s * h * 0.15, h * 0.24, h * 0.06, P0.basaltL, 0, false, s * 0.2);
}

function quarry0(F: Fr) {
  K.workGround(F.p, 1300, [[0, -0.28, 0.22]], { patches: 7, tint: 0x6a6660, pebbles: 8, ferns: 3, flints: 6 });
  // l'affleurement de basalte noir, les éclats au pied
  for (let i = 0; i < 6; i++) { const h = (k: number) => hash2(i, k, 1301); F.add(new THREE.DodecahedronGeometry(0.1 + h(1) * 0.05, 0).scale(1, 0.8 + h(2) * 0.4, 0.8), -0.32 + i * 0.13, 0.06 + h(3) * 0.04, -0.3 + h(4) * 0.06, i % 2 ? P0.basalt : dark(P0.basalt, 0.8), h(5) * 3); }
  basaltColumns(F, 0.32, -0.25, 1302, 4);
  for (let i = 0; i < 12; i++) { const h = (k: number) => hash2(i, k, 1303); F.add(new THREE.TetrahedronGeometry(0.012 + h(1) * 0.01), -0.3 + h(2) * 0.6, 0.008, -0.1 + h(3) * 0.2, P0.basaltL, h(4) * 3); }
  // le tailleur d'herminettes assis à son enclume de pierre, les lames finies sur la natte, l'herminette emmanchée
  F.box(0.1, 0.05, 0.08, 0.05, 0, 0.12, P0.basaltL);
  F.fig(0.05, 0.22, cloth(0, 2), Math.PI, true);
  F.box(0.2, 0.004, 0.12, -0.22, 0, 0.2, P1.mat);
  for (let k = 0; k < 4; k++) F.box(0.025, 0.008, 0.06, -0.29 + k * 0.045, 0.004, 0.2, P0.basalt, 0.2);
  F.add(new THREE.BoxGeometry(0.012, 0.012, 0.16).translate(0, 0, 0), 0.24, 0.012, 0.22, P0.post, 0.6);
  F.fig(0.3, 0.32, cloth(0, 4), -2.6);
  K.wickerBasket(F.p, ...F.at(-0.36, 0.34), P0.basalt, 0.9);
  F.palm(0.42, 0.38, 0.5);
  // les poules, le chien, les calebasses d'eau, un enfant qui trie les éclats
  hen(F, 0.18, 0.4, 0.6); dog(F, -0.1, 0.38, 2.4, 0x3a3230, true);
  gourds(F, 0.14, 0.1, 3, 1304);
  kid(F, -0.1, 0.12, cloth(0, 3), 2.8, 'idle');
  rolledMats(F, -0.38, 0.06, 0.3, 2);
}

function quarry1(F: Fr) {
  K.workGround(F.p, 1310, [[0, -0.25, 0.26]], { patches: 6, tint: 0x6a6660, pebbles: 6, ferns: 2, flints: 4 });
  // le front de taille : orgues de basalte, gradins entaillés
  basaltColumns(F, -0.2, -0.3, 1311, 8);
  basaltColumns(F, 0.15, -0.34, 1312, 7);
  F.box(0.8, 0.05, 0.14, 0, 0, -0.2, dark(P0.basalt, 0.9));
  // les blocs équarris, le traîneau sur ses rouleaux et les deux tireurs à la corde
  for (let k = 0; k < 3; k++) F.box(0.1, 0.06, 0.08, -0.32 + k * 0.12, 0, 0.0 + (k % 2) * 0.03, P0.basaltL, 0.1 * k);
  F.box(0.16, 0.012, 0.1, 0.12, 0.024, 0.15, P0.post);
  F.box(0.11, 0.07, 0.08, 0.12, 0.036, 0.15, P0.basalt);
  for (const z of [0.1, 0.2]) F.rod(0.012, 0.14, 0.12, 0.012, z, P0.post, Math.PI / 2);
  F.box(0.004, 0.004, 0.2, 0.12, 0.05, 0.3, P0.sennit);
  F.fig(0.08, 0.38, cloth(1, 1), 0, false, 'run');
  F.fig(0.16, 0.44, cloth(1, 3), 0, false, 'run');
  // le tailleur qui équarrit, l'abri de palmes, les herminettes
  F.fig(-0.2, 0.12, cloth(1, 2), Math.PI * 0.9, false, 'cheer');
  for (const [a, b] of [[0.28, 0.3], [0.44, 0.3], [0.28, 0.44], [0.44, 0.44]]) F.cyl(0.008, 0.01, 0.18, 4, a, 0, b, P0.postD);
  fareRoof(F, 0.36, 0.18, 0.37, 0.08, 0.11, 0.12, { ridge: false, segs: 3 });
  K.wickerBasket(F.p, ...F.at(0.36, 0.37), P0.basaltL, 0.8);
  F.palm(-0.42, 0.34, 0.55);
  // la falaise d'orgues, haute, au fond : on l'entame par le haut, gradin après gradin
  for (let i = 0; i < 9; i++) F.cyl(0.042, 0.045, 0.3 + hash2(i, 3, 1313) * 0.22, 6, -0.36 + i * 0.09, 0, -0.44 + (i % 2) * 0.03, i % 2 ? P0.basalt : dark(P0.basalt, 0.82));
  // la chèvre de levage : deux perches liées en tête, la corde, le bloc qui monte, celui qui tire
  for (const s of [-1, 1]) beam(F, [0.04 + s * 0.1, 0, -0.06], [0.04, 0.5, -0.12], 0.009, P0.postD);
  beam(F, [0.04, 0, 0.12], [0.04, 0.5, -0.12], 0.008, P0.post);
  F.box(0.004, 0.3, 0.004, 0.04, 0.17, -0.12, P0.sennit);
  F.box(0.09, 0.06, 0.07, 0.04, 0.11, -0.12, P0.basaltL, 0.3);
  F.box(0.004, 0.004, 0.16, 0.04, 0.48, -0.04, P0.sennit, 0, false, -0.9);
  F.fig(0.04, 0.2, cloth(1, 0), Math.PI, false, 'run');
  // la statue d'ancêtre qu'on dégage du bloc, son tailleur, et une autre finie, debout, qui veille sur la carrière
  tiki(F, -0.34, -0.12, 0.34, 0.5, 0.45);
  F.fig(-0.24, -0.04, cloth(1, 4), -2.2, false, 'cheer');
  tiki(F, 0.42, -0.18, 0.3, -0.5);
  torch(F, 0.44, 0.04, 0.26);
}

function quarry2(F: Fr) {
  K.workGround(F.p, 1320, [[0, -0.25, 0.28]], { patches: 7, tint: 0xd8d0bc, pebbles: 5, ferns: 2 });
  // la terrasse de corail entaillée en gradins de blocs blancs
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6 - k; i++) F.box(0.13, 0.07, 0.12, -0.33 + i * 0.13 + k * 0.065, k * 0.07, -0.36 + k * 0.02, (i + k) % 2 ? P1.coral : P1.coralD);
  // la chèvre : trois perches liées, la corde, le bloc qui pend et se balance
  const top: [number, number, number] = [0.0, 0.4, -0.05];
  for (const [a, b] of [[-0.14, -0.15], [0.14, -0.15], [0, 0.12]]) {
    const dx = top[0] - a, dz = top[2] - b, L = Math.hypot(dx, top[1], dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, top[1], dz).normalize());
    F.add(new THREE.CylinderGeometry(0.008, 0.011, L, 4).translate(0, L / 2, 0).applyQuaternion(q), a, 0, b, P0.postD);
  }
  F.cyl(0.016, 0.016, 0.02, 6, 0, 0.39, -0.05, P2.lashBlack);
  { const [x, z] = F.at(0, -0.05), sw = K.sway([x, F.y + 0.39, z], [1, 0, 0], 0.08, 0.6); sw.box(0.004, 0.2, 0.004, 0, -0.2, 0, P0.sennit); sw.box(0.1, 0.06, 0.08, 0, -0.26, 0, P1.coral); }
  // les blocs taillés empilés, le four à chaux qui fume, les ouvriers
  for (let k = 0; k < 5; k++) F.box(0.1, 0.06, 0.08, 0.22 + (k % 3) * 0.1, Math.floor(k / 3) * 0.06, 0.12, k % 2 ? P1.coral : P1.coralD);
  F.cyl(0.1, 0.12, 0.16, 8, -0.3, 0, 0.22, P0.basaltL);
  F.cyl(0.07, 0.07, 0.004, 8, -0.3, 0.16, 0.22, 0x5a3a2a);
  F.cyl(0.03, 0.03, 0.006, 6, -0.3, 0.162, 0.22, 0xff8a2a, true);
  F.smoke(-0.3, 0.2, 0.22, 1);
  F.fig(-0.1, 0.18, cloth(2, 1), -0.4, false, 'cheer');
  F.fig(0.3, 0.3, cloth(2, 2), Math.PI, false);
  F.fig(-0.32, 0.38, cloth(2, 4), 0.3, false);
  for (let k = 0; k < 3; k++) F.sphere(0.03, -0.12 + k * 0.05, 0, 0.4, P3.lime, 0.6);
  F.palm(0.42, 0.4, 0.55);
  // l'abri à pignon des tailleurs, les outils, le chien, la charrette à bras des blocs
  whare(F, 0.36, -0.12, { wd: 0.16, d: 0.18, h: 0.12, open: true, eyes: false });
  F.fig(0.36, -0.12, cloth(2, 3), Math.PI, true);
  dog(F, 0.1, 0.42, 2.8, 0xc8a070, true);
  gourds(F, -0.42, 0.06, 3, 1325);
  F.box(0.12, 0.03, 0.08, 0.12, 0.03, 0.34, P0.post); for (const s2 of [-1, 1]) F.add(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 8).rotateX(Math.PI / 2), 0.12, 0.03, 0.34 + s2 * 0.045, P0.postD);
  F.box(0.06, 0.04, 0.05, 0.12, 0.06, 0.34, P1.coral);
}

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  switch (kind) {
    case 'house': houseM(F, age, o); return true;
    case 'gather':
      if (size < 3) return false;
      [gather0, gather1, gather2, gather3, gather4, gather5][age](F, o);
      return true;
    case 'lumber': if (age > 2) return false; [lumber0, lumber1, lumber2][age](F); return true;
    case 'quarry': if (age > 2) return false; [quarry0, quarry1, quarry2][age](F); return true;
  }
  return false;
}
