import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { COCO, Fr, K, LAMP, P0, P1, P3, TARO, bush, carvedPost, cloth, cocos, dark, drum, fareRoof, ironRoof, paepae, sand, stadium, tapa, tapaFrame, torch, umu, vaa } from './kit';
import { bike, breadfruit, flowerBed, canoeOnTrestles, fishRack, kavaBowl, stall, streetLamp, dog, fishNet, gourds, hen, kid, pig, rolledMats } from './vie';
import { PA, doubleCanoe, kumara, palisade, pataka, terrace, whare } from './pa';

/**
 * Vague 1 des Mahina : la place du village de la Préhistoire à l'Industriel et la carrière de l'Antiquité (les maisons, le
 * bois et les autres âges, à la norme de détail, sont dans `maquette/`). Chaque fichier `vagueN.ts` de ce dossier exporte `draw` (vrai s'il a dessiné la paire) : `mahinaModel` les
 * essaie tous, sans liste à tenir. Ses paires et ses noms sont dans `src/civ-mahina/vague1.ts`
 */

// ---------- Les maisons ----------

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

// ---------- La carrière (âge 1) ----------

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

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  switch (kind) {
    case 'gather':
      if (size < 3 || age > 3) return false;
      [gather0, gather1, gather2, gather3][age](F, o);
      return true;
    // (les autres âges de la carrière et tout le bois : `mahina/maquette/`)
    case 'quarry': if (age !== 1) return false; quarry1(F); return true;
  }
  return false;
}
