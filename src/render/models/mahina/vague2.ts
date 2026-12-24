import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { Fr, K, LEAF, P0, P1, bush, carvedPost, cloth, cocos, dark, granary, sand, tapaFrame, umu } from './kit';
import { PA, palisade, pataka, terrace, whare } from './pa';
import { clothesLine, dog, gourds, hen, pig, rolledMats } from './vie';

/**
 * Vague 2 des Mahina : l'atelier de l'Antiquité et du Médiéval. Le lieu de culte, le point d'eau, le champ et les autres âges de
 * l'atelier, à la norme de détail, sont dans `maquette/`. L'atelier est dessiné pour une case et agrandi sur ses quatre
 * (`UPSCALE` de models.ts) : les personnages y sont réduits d'autant. Ses paires et ses noms : `src/civ-mahina/vague2.ts`
 */

/** Un triangle de tapa posé à plat (pointe vers +z ou -z) */
function flatTri(F: Fr, u: number, v: number, w: number, r: number, c: number, up: boolean, ry = 0) {
  F.add(new THREE.CircleGeometry(r, 3).rotateZ(up ? Math.PI / 2 : -Math.PI / 2).rotateX(-Math.PI / 2), u, v, w, c, ry);
}

/** Une étoffe de tapa étalée à plat pour sécher : crème, bordure brune, rangs de dents et de losanges */
function tapaSheet(F: Fr, u: number, w: number, wd: number, d: number, ry: number, seed: number) {
  const G = F.sub(u, 0, w, ry);
  G.box(wd, 0.004, d, 0, 0.002, 0, P0.tapa);
  G.box(wd + 0.01, 0.003, d + 0.01, 0, 0.001, 0, P0.tapaBrown);
  const n = Math.max(3, Math.round(wd / 0.04)), rows = Math.max(2, Math.round(d / 0.05));
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const x = -wd / 2 + ((i + 0.5) * wd) / n, z = -d / 2 + ((j + 0.5) * d) / rows;
    if ((j + seed) % 2 === 0) flatTri(G, x, 0.0065, z, 0.013, (i + j) % 2 ? P0.tapaBrown : P0.tapaBlack, i % 2 === 0);
    else G.add(new THREE.CircleGeometry(0.009, 4).rotateX(-Math.PI / 2), x, 0.0065, z, i % 2 ? P0.tapaBlack : P0.tapaBrown);
  }
}

// ---------- Le lieu de culte ----------

// ---------- L'atelier ----------

function workshop1(F: Fr, o: ModelOpts) {
  const seed = 2500 + o.v;
  sand(F, seed, 4, 0.44);
  // les batteuses travaillent dehors, sur leur grande natte (la maison, elle, est un fare sur paepae) ; derrière elles,
  // les trois hauts cadres où sèchent les grandes étoffes peintes, qu'on voit de loin
  const G = F.sub(-0.06, 0, -0.16);
  G.box(0.5, 0.004, 0.26, 0, 0, 0, P1.mat);
  for (let i = 0; i < 3; i++) {
    const x = -0.4 + i * 0.18, h = 0.42 - (i % 2) * 0.06, c = [P0.tapa, 0xd8c8a8, P0.tapa][i];
    for (const s of [-1, 1]) carvedPost(F, x + s * 0.08, -0.44, h, 0.008, false);
    F.rod(0.005, 0.18, x, h - 0.01, -0.44, P0.post);
    F.box(0.15, h * 0.62, 0.006, x, h * 0.3, -0.44, c);
    for (let k = 0; k < 4; k++) F.box(0.15, 0.012, 0.008, x, h * 0.36 + k * h * 0.12, -0.44, k % 2 ? P0.tapaBlack : P0.tapaBrown);
    for (let k = 0; k < 3; k++) F.box(0.012, h * 0.5, 0.008, x - 0.05 + k * 0.05, h * 0.34, -0.44, P0.tapaBrown);
  }
  // l'enclume de bois et les deux batteuses agenouillées de part et d'autre, leurs battoirs levés
  G.rod(0.02, 0.36, 0, 0.012, 0, P0.postD);
  G.box(0.24, 0.003, 0.03, 0, 0.032, 0, P0.tapa);
  for (const [x, s] of [[-0.08, 1], [0.1, -1]] as [number, number][]) {
    G.fig(x, s * 0.07, cloth(1, x > 0 ? 1 : 3), s > 0 ? Math.PI : 0, true);
    G.box(0.008, 0.008, 0.05, x, 0.07, s * 0.04, P1.carved, 0.3);
  }
  // l'auge où trempent les lanières d'écorce, les bols de teinture brune et noire
  F.box(0.2, 0.04, 0.07, 0.3, 0, -0.24, P1.carved); F.box(0.18, 0.004, 0.05, 0.3, 0.036, -0.24, 0x6a7a6a);
  for (let k = 0; k < 4; k++) F.box(0.16, 0.003, 0.008, 0.3, 0.04, -0.26 + k * 0.012, P0.tapa);
  for (const [x, c] of [[0.24, P0.tapaBrown], [0.32, P0.tapaBlack]] as [number, number][]) { F.cyl(0.025, 0.018, 0.025, 6, x, 0, -0.08, P1.carved); F.cyl(0.021, 0.021, 0.003, 6, x, 0.023, -0.08, c); }
  F.fig(0.36, -0.12, cloth(1, 2), -Math.PI / 2, true);
  // les étoffes qui sèchent : étalées sur l'herbe, et tendues entre deux perches
  tapaSheet(F, -0.16, 0.24, 0.28, 0.16, 0.05, seed);
  tapaSheet(F, 0.18, 0.3, 0.22, 0.14, -0.1, seed + 1);
  tapaFrame(F, 0.38, 0.1, Math.PI / 2);
  // les mûriers à papier qu'on cultive pour leur écorce, un panier de lanières, palmier
  for (let k = 0; k < 4; k++) { const x = -0.42, z = -0.42 + k * 0.1; F.cyl(0.004, 0.005, 0.16, 3, x, 0, z, 0x8a7a5a); F.sphere(0.03, x, 0.16, z, k % 2 ? 0x5f9a48 : LEAF, 0.8); }
  K.wickerBasket(F.p, ...F.at(0.0, 0.42), P0.tapa, 0.8);
  F.fig(0.06, 0.42, cloth(1, 4), Math.PI, false);
  F.palm(0.44, -0.44, 0.6);
  // sur la plateforme : les rouleaux d'étoffe finie en pile, les planches à motifs qu'on frotte sous l'étoffe, les battoirs
  for (let k = 0; k < 4; k++) G.add(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 6).rotateZ(Math.PI / 2), 0.2, 0.016 + Math.floor(k / 2) * 0.03, 0.06 + (k % 2) * 0.034, k % 2 ? P0.tapa : 0xd8c8a8);
  for (let k = 0; k < 2; k++) G.box(0.09, 0.008, 0.06, -0.22, k * 0.008, 0.08 - k * 0.01, P1.carved, 0.2 * k);
  for (let k = 0; k < 3; k++) G.box(0.008, 0.008, 0.06, -0.12 + k * 0.02, 0.004, 0.11, P1.carvedD, 0.3);
  // la peintre accroupie sur la grande étoffe, son bol d'encre ; le chemin de dalles jusqu'au fare
  F.fig(-0.16, 0.36, cloth(1, 1), Math.PI, true);
  F.cyl(0.014, 0.01, 0.014, 6, -0.08, 0, 0.34, P1.carved); F.cyl(0.012, 0.012, 0.002, 6, -0.08, 0.013, 0.34, P0.tapaBlack);
  for (let k = 0; k < 4; k++) F.add(new THREE.CylinderGeometry(0.03, 0.034, 0.01, 6), 0.04 + (k % 2) * 0.02, 0, 0.0 + k * 0.08 - 0.06, P0.basaltL, k);
  // les fagots de branches de mûrier qu'on va écorcer, les lanières qui sèchent sur un râtelier
  for (let k = 0; k < 5; k++) F.rod(0.007, 0.24, -0.3, 0.008 + (k > 2 ? 0.012 : 0), -0.02 + (k % 3) * 0.014, 0x8a7a5a, 0.4);
  for (const s of [-1, 1]) F.cyl(0.005, 0.006, 0.16, 4, 0.44 + s * 0.0, 0, 0.3 + s * 0.08, P0.postD);
  F.add(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4).rotateX(Math.PI / 2), 0.44, 0.155, 0.3, P0.post);
  for (let k = 0; k < 5; k++) F.box(0.006, 0.1, 0.014, 0.44, 0.055, 0.24 + k * 0.03, k % 2 ? P0.tapa : 0xd8c8a8);
  // le four de terre, des noix, un buisson de tiaré
  umu(F, -0.4, 0.24);
  cocos(F, 0.28, 0.44, 4);
  bush(F, -0.44, 0.44, 0.7, 0xf4f0e8);
  // les cordes où pendent les étoffes peintes, devant et derrière le fare, la femme qui les étend
  clothesLine(F, -0.2, 0.1, 0, 0.3, [P0.tapa, 0xd8c8a8, P0.tapaBrown, P0.tapa, 0xd8c8a8]);
  // le petit grenier sur pilotis où l'on garde l'étoffe finie à l'abri des rats
  granary(F, 0.24, -0.42, P0.thatch);
  F.fig(-0.26, 0.14, cloth(1, 3), Math.PI, false);
  // la haie basse de pierres sèches au bord du terrain, les fougères à son pied, des enfants qui jouent
  for (let k = 0; k < 10; k++) F.add(new THREE.IcosahedronGeometry(0.022, 0).scale(1.3, 0.7, 1), 0.14 + (k % 5) * 0.06, 0.012 + Math.floor(k / 5) * 0.018, 0.46, P0.basalt, k);
  for (let k = 0; k < 5; k++) F.add(new THREE.ConeGeometry(0.01, 0.08, 3).translate(0, 0.04, 0).rotateZ(0.5), 0.36, 0, 0.42, 0x4f8a3e, k * 1.3);
  F.fig(0.2, 0.16, cloth(1, 2), 0.4, false, 'cheer', 0.03);
  F.fig(0.26, 0.2, cloth(1, 0), -2.4, false, 'cheer', 0.03);
  // les poules autour du four, les calebasses de teinture qui attendent
  hen(F, -0.32, 0.4, 0.8); hen(F, -0.25, 0.44, -1.6, 0xe8dcc0); hen(F, -0.3, 0.33, 2.4, 0x3a2a24);
  gourds(F, 0.3, 0.02, 3, seed);
}

function workshop2(F: Fr, o: ModelOpts) {
  // l'atelier des sculpteurs du pā : l'abri à pignon ouvert sur sa terrasse, la coque qu'on creuse, les panneaux rouges
  const seed = 2600 + o.v;
  K.workGround(F.p, seed, [[0, -0.2, 0.3], [0.2, 0.25, 0.15]], { patches: 6, chips: 24, pebbles: 2, ferns: 2 });
  terrace(F, -0.04, -0.2, 0.74, 0.42, 0.04, seed, false);
  palisade(F, [[-0.47, 0.1], [-0.47, -0.47], [0.47, -0.47]], 0.14, 0.055, 6);
  const G = F.sub(-0.04, 0.048, -0.2);
  whare(G, 0, 0, { wd: 0.52, d: 0.38, h: 0.2, open: true });
  // sous l'abri : la coque d'une grande pirogue sur ses tréteaux, ses sculpteurs à l'herminette, l'étrave rouge posée
  for (const s of [-1, 1]) G.box(0.02, 0.06, 0.12, s * 0.16, 0, 0, P0.postD);
  G.add(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 7).rotateZ(Math.PI / 2).scale(1, 0.8, 1), 0, 0.1, 0, P0.post);
  for (const s of [-1, 1]) G.add(new THREE.ConeGeometry(0.045, 0.08, 7).rotateZ(-s * Math.PI / 2).scale(1, 0.8, 1), s * 0.25, 0.1, 0, P0.post);
  G.box(0.36, 0.004, 0.05, 0, 0.137, 0, dark(P0.post, 0.5));
  G.fig(-0.08, 0.1, cloth(2, 1), Math.PI, false, 'cheer');
  G.fig(0.12, -0.1, cloth(2, 3), 0, false, 'cheer');
  // dehors : le poteau qu'on sculpte, couché ; les panneaux rouges aux spirales de nacre, dressés contre leur râtelier
  for (const s of [-1, 1]) F.box(0.02, 0.05, 0.08, -0.16 + s * 0.12, 0, 0.22, P0.postD);
  F.rod(0.03, 0.36, -0.16, 0.08, 0.22, PA.red);
  for (let k = 0; k < 5; k++) F.add(new THREE.TorusGeometry(0.031, 0.005, 3, 6).rotateY(Math.PI / 2), -0.28 + k * 0.05, 0.08, 0.22, PA.redD);
  F.fig(-0.16, 0.32, cloth(2, 2), Math.PI, true);
  F.rod(0.006, 0.26, 0.3, 0.16, 0.16, P0.postD, Math.PI / 2 - 0.3);
  for (let k = 0; k < 3; k++) {
    const P = F.sub(0.24 + k * 0.06, 0, 0.12 + k * 0.03, -0.3);
    P.add(new THREE.BoxGeometry(0.07, 0.2, 0.012).translate(0, 0.1, 0), 0, 0, 0, PA.red, 0, false, 0, -0.18);
    for (let j = 0; j < 3; j++) P.add(new THREE.TorusGeometry(0.012, 0.003, 3, 8), 0, 0.05 + j * 0.05, 0.02 - j * 0.009, P1.nacre, 0, false, 0, -0.18);
  }
  // les poteaux finis, dressés, tête rouge ; le grenier sur poteau ; les grumes ; le panier d'outils ; palmiers
  for (let k = 0; k < 2; k++) { F.box(0.03, 0.3 + k * 0.06, 0.025, 0.42, 0, 0.32 + k * 0.08, PA.red); F.sphere(0.022, 0.42, 0.32 + k * 0.06, 0.32 + k * 0.08, PA.redD, 1.2); }
  pataka(F, 0.36, -0.3, -0.3, 0.75);
  for (let k = 0; k < 3; k++) F.rod(0.03, 0.4, -0.2, 0.03 + (k > 1 ? 0.05 : 0), 0.42 + (k % 2) * 0.05 - 0.02, 0x9a7452);
  K.wickerBasket(F.p, ...F.at(0.06, 0.36), P0.basalt, 0.7);
  F.fig(0.08, 0.44, cloth(2, 4), 1.2);
  F.palm(-0.45, 0.2, 0.55);
  // le cochon qui fouille les copeaux, le chien des sculpteurs, les calebasses d'eau, les nattes roulées
  pig(F, 0.24, 0.44, 2.8); dog(F, 0.1, 0.1, -0.6);
  gourds(F, -0.38, 0.3, 3, seed);
  rolledMats(F.sub(0, 0.048, 0), 0.27, -0.1, Math.PI / 2, 3);
}

// ---------- Le champ ----------

// ---------- Le point d'eau ----------

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  switch (kind) {
    case 'workshop': if (age < 1 || age > 2) return false; [workshop1, workshop2][age - 1](F, o); return true;
  }
  void size;
  return false;
}
