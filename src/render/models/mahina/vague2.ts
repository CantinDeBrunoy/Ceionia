import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { COCO, Fr, K, LAMP, LEAF, P0, P1, P2, P3, P4, P5, TARO, WATER, bush, carvedPost, cloth, cocos, dark, fareRoof, granary, hullRoof, ironRoof, nacreShell, paepae, sand, shell, solarSail, stadium, tapa, tapaFrame, taroPatch, torch, umu } from './kit';
import { PA, kumara, palisade, pataka, terrace, whare } from './pa';
import { bench, bike, car, clothesLine, coralGarden, dog, flowerBed, gourds, hen, kid, pig, rolledMats, shellLamp, stonePath } from './vie';

/**
 * Vague 2 des Mahina : le lieu de culte (du marae au dôme des étoiles), l'atelier aux six âges (de l'herminette de basalte
 * à la tour de bureaux tressée), le champ de la Préhistoire à l'Industriel (ignames, tarodières, séchoir à coprah) et le
 * point d'eau des trois premiers âges. Le temple et l'atelier sont dessinés pour une case et agrandis sur leurs quatre
 * (`UPSCALE` de models.ts) : les personnages y sont réduits d'autant. Ses paires et ses noms : `src/civ-mahina/vague2.ts`.
 * Le marae est un lieu respecté : pas de figure grimaçante, rien de macabre, seulement des pierres dressées et des planches
 * sculptées sobres
 */

type V3 = [number, number, number];

/** Une perche (ou une poutre ronde) de A à B, dans le repère de F */
function strut(F: Fr, a: V3, b: V3, r: number, c: number, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  F.add(new THREE.CylinderGeometry(r, r, L, seg).translate(0, L / 2, 0).applyQuaternion(q), a[0], a[1], a[2], c);
}

/** Une latte plate (bois lamellé, côte de case) de A à B, large de wd, épaisse de th */
function slat(F: Fr, a: V3, b: V3, wd: number, th: number, c: number, glow: false | 'neon' = false) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  // (la face large regarde vers le centre : on tourne d'abord la latte sur elle-même)
  const yaw = Math.atan2(a[0], a[2]);
  F.add(new THREE.BoxGeometry(wd, L, th).rotateY(yaw).translate(0, L / 2, 0).applyQuaternion(q), a[0], a[1], a[2], c, 0, glow);
}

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

/** Un grand arbre du lieu respecté (banian, bois de fer) : tronc, racines, feuillage en étages */
function bigTree(F: Fr, u: number, w: number, s = 1) {
  F.cyl(0.03 * s, 0.05 * s, 0.26 * s, 6, u, 0, w, 0x6a5440);
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.3; strut(F, [u + Math.cos(a) * 0.07 * s, 0, w + Math.sin(a) * 0.07 * s], [u, 0.12 * s, w], 0.008 * s, 0x6a5440); }
  for (const [dx, dy, dz, r] of [[0, 0.32, 0, 0.13], [-0.08, 0.27, 0.05, 0.09], [0.09, 0.28, -0.03, 0.1], [0.02, 0.4, -0.02, 0.09]]) F.sphere(r * s, u + dx * s, dy * s, w + dz * s, dz > 0 ? 0x4f7a3a : 0x3f6a32, 0.75);
}

/** Bananier : tronc, grandes feuilles arquées */
function banana(F: Fr, u: number, w: number, h = 0.2, seed = 0) {
  F.cyl(0.012, 0.016, h, 5, u, 0, w, 0x7a8a4a);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + seed;
    F.add(new THREE.BoxGeometry(0.04, 0.004, 0.13).translate(0, 0, 0.065).rotateX(-0.5), u, h - 0.01, w, k % 2 ? LEAF : 0x6fb04e, a);
  }
}

/** Calebasse ou bouteille de coco pour l'eau */
function gourd(F: Fr, u: number, w: number, c = 0xc8a060) {
  F.sphere(0.018, u, 0.016, w, c, 1.1);
  F.cyl(0.006, 0.008, 0.016, 4, u, 0.034, w, dark(c, 0.8));
}

// ---------- Le lieu de culte ----------

/** Les pierres dressées qui bordent un marae, le long d'un côté (de A à B, en laissant un passage au milieu si gap) */
function standingStones(F: Fr, a: [number, number], b: [number, number], n: number, seed: number, h0 = 0.04, gap = 0) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    if (gap && Math.abs(t - 0.5) < gap) continue;
    const h = h0 + hash2(i, 1, seed) * h0 * 0.8, ry = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2;
    F.box(0.034, h, 0.016, x, 0, z, i % 2 ? P1.coral : P0.basaltL, ry);
  }
}

/** Planche sculptée dressée (unu) : sobre, ajourée de crans, coiffée de chevrons, ses ligatures */
function unu(F: Fr, u: number, w: number, h: number, lash = false) {
  F.box(0.026, h, 0.01, u, 0, w, P1.carved);
  for (let k = 1; k < 4; k++) F.box(0.03, 0.008, 0.012, u, h * (k / 4.4), w, P1.carvedD);
  F.add(new THREE.CircleGeometry(0.018, 3).rotateZ(Math.PI / 2), u, h + 0.012, w + 0.006, P1.carvedD);
  if (lash) for (let k = 0; k < 2; k++) F.box(0.03, 0.01, 0.013, u, h * 0.3 + k * 0.03, w, k % 2 ? P2.lashRed : P2.lashBlack);
}

/** L'estrade aux offrandes (fata) : quatre perches, plateau, feuilles et fruits, étoffe de tapa pendue */
function fata(F: Fr, u: number, w: number, h = 0.16) {
  for (const [a, b] of [[-0.04, -0.03], [0.04, -0.03], [-0.04, 0.03], [0.04, 0.03]]) F.cyl(0.005, 0.006, h, 4, u + a, 0, w + b, P0.postD);
  F.box(0.11, 0.008, 0.08, u, h, w, P0.bamboo);
  F.box(0.1, 0.004, 0.07, u, h + 0.008, w, LEAF);
  for (let k = 0; k < 3; k++) F.sphere(0.012, u - 0.03 + k * 0.03, h + 0.02, w, [COCO, 0xd8b040, 0x8ab04a][k]);
  F.box(0.07, 0.06, 0.003, u, h - 0.06, w + 0.031, P0.tapa);
  for (let k = 0; k < 3; k++) F.add(new THREE.CircleGeometry(0.008, 3), u - 0.02 + k * 0.02, h - 0.03, w + 0.033, k % 2 ? P0.tapaBrown : P0.tapaBlack);
}

/** Un fanion de tapa sur sa perche, qui ondule */
function tapaPennant(F: Fr, u: number, w: number, h: number, c2 = P0.tapaBrown) {
  F.cyl(0.005, 0.007, h, 4, u, 0, w, P1.carved);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.01, z], [0, 1, 0], 0.4, 0.6);
  sw.box(0.004, 0.12, 0.04, 0.006, -0.13, 0.02, P0.tapa, F.ry);
  sw.box(0.005, 0.02, 0.04, 0.006, -0.04, 0.02, c2, F.ry);
}

function temple1(F: Fr, o: ModelOpts) {
  const seed = 2100 + o.v;
  sand(F, seed, 4, 0.45);
  // la cour pavée de corail, bordée de pierres dressées, ouverte devant
  F.box(0.84, 0.012, 0.66, 0, 0, 0.06, P0.basalt);
  F.box(0.8, 0.014, 0.62, 0, 0, 0.06, P1.coral);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if ((i * 3 + j) % 4 === 0) F.box(0.1, 0.003, 0.1, -0.33 + i * 0.11, 0.014, -0.18 + j * 0.11, P1.coralD);
  standingStones(F, [-0.41, -0.26], [-0.41, 0.38], 7, seed);
  standingStones(F, [0.41, -0.26], [0.41, 0.38], 7, seed + 1);
  standingStones(F, [-0.41, 0.39], [0.41, 0.39], 9, seed + 2, 0.035, 0.16);
  // au fond, l'ahu : la plateforme de basalte à deux gradins, ses planches sculptées dressées
  paepae(F, 0, -0.32, 0.72, 0.16, 0.07, seed, P1.coralD, false);
  F.box(0.54, 0.05, 0.09, 0, 0.07, -0.34, P0.basalt);
  F.box(0.53, 0.006, 0.08, 0, 0.12, -0.34, P1.coral);
  for (let k = 0; k < 5; k++) unu(F.sub(0, 0.126, 0), -0.2 + k * 0.1, -0.35, 0.2 + (k === 2 ? 0.1 : Math.abs(k - 2) === 1 ? 0.05 : 0));
  for (let k = 0; k < 6; k++) F.box(0.05, 0.03, 0.004, -0.25 + k * 0.1, 0.075, -0.294, k % 2 ? P0.basaltL : dark(P0.basalt, 0.85));
  // l'estrade aux offrandes, la natte où s'assoient les anciens, le grand arbre du lieu
  fata(F, 0.26, -0.12);
  // le petit fare des gardiens du lieu, sur ses poteaux, dans un coin de la cour
  const H = F.sub(-0.28, 0.014, 0.18);
  for (const [a, b] of stadium(0.1, 0.07, 1)) H.cyl(0.006, 0.007, 0.12, 4, a, 0, b, P0.post);
  H.box(0.2, 0.004, 0.13, 0, 0, 0, P1.mat);
  fareRoof(H, 0, 0.12, 0, 0.1, 0.1, 0.14, { segs: 3 });
  tapa(H, 0, 0.1, 0.071, 0.12, 0.018);
  F.box(0.22, 0.004, 0.12, -0.1, 0.014, -0.08, P1.mat);
  F.fig(-0.16, -0.1, cloth(1, 2), 0, true, 'idle', 0.014);
  F.fig(-0.04, -0.1, cloth(1, 4), 0, true, 'idle', 0.014);
  F.fig(0.14, 0.1, cloth(1, 1), Math.PI * 0.9, false, 'idle', 0.014);
  bigTree(F, -0.38, -0.4, 1.35);
  // l'entrée : deux poteaux sculptés, deux torches, les fanions de tapa ; le chemin de sable, palmiers et tiaré
  for (const s of [-1, 1]) { carvedPost(F, s * 0.1, 0.45, 0.2, 0.012); torch(F, s * 0.2, 0.46, 0.18); }
  for (const s of [-1, 1]) tapaPennant(F, s * 0.44, -0.3, 0.32);
  F.fig(0.04, 0.46, cloth(1, 3), Math.PI, false);
  F.palm(0.44, 0.44, 0.55);
  F.palm(0.46, -0.44, 0.6);
  bush(F, -0.44, 0.44, 0.8, 0xf4f0e8);
  bush(F, 0.3, 0.46, 0.7, 0xf4f0e8);
  // les nattes roulées des anciens près du fare, les calebasses d'eau au pied de l'estrade
  rolledMats(F.sub(0, 0.014, 0), -0.22, 0.31, 0, 3);
  gourds(F.sub(0, 0.014, 0), 0.32, 0.02, 3, seed);
}

function temple2(F: Fr, o: ModelOpts) {
  // le grand marae du pā : pas une maison mais une cour sacrée de pierre, comme le marae de l'âge 1, en plus grand. Au
  // fond, l'ahu de basalte à trois gradins et sa rangée de grands poteaux rouges sculptés, plus hauts que toute maison
  // du pā ; la cour pavée bordée de pierres dressées ; l'autel ; la petite maison du prêtre ; devant, la porte rouge.
  // Tout reste sobre : les têtes sculptées sont des gardiens, rien de grimaçant
  const seed = 2200 + o.v;
  sand(F, seed, 3, 0.46);
  // la cour de corail en damier de basalte, ses rangs de pierres dressées, ouverts devant pour la porte
  F.box(0.88, 0.014, 0.74, 0, 0, 0.01, P1.coral);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) if ((i + j) % 3 === 0) F.box(0.1, 0.003, 0.1, -0.36 + i * 0.12, 0.014, -0.24 + j * 0.11, P0.basaltL);
  standingStones(F, [-0.43, -0.3], [-0.43, 0.36], 8, seed, 0.05);
  standingStones(F, [0.43, -0.3], [0.43, 0.36], 8, seed + 1, 0.05);
  standingStones(F, [-0.43, 0.39], [0.43, 0.39], 11, seed + 2, 0.045, 0.16);
  // l'ahu : trois gradins de basalte de plus en plus étroits, leurs pierres de parement claires
  for (let k = 0; k < 3; k++) {
    const wd = 0.84 - k * 0.14, d = 0.2 - k * 0.04, z = -0.34 + k * 0.012, y = 0.014 + k * 0.055;
    F.box(wd, 0.055, d, 0, y, z, k % 2 ? P0.basaltL : P0.basalt);
    for (let i = 0; i < Math.round(wd / 0.08); i++) F.box(0.06, 0.035, 0.004, -wd / 2 + 0.04 + i * 0.08, y + 0.01, z + d / 2 + 0.002, (i + k) % 2 ? P0.basaltL : dark(P0.basalt, 0.85));
  }
  // sur l'ahu, les cinq grands poteaux rouges (pou), entre eux les planches sculptées : le plus haut au milieu, têtes de gardiens, yeux de nacre,
  // ligatures noires et rouges
  const top = 0.014 + 3 * 0.055;
  for (let k = 0; k < 5; k++) {
    const x = -0.28 + k * 0.14, h = 0.24 + (2 - Math.abs(k - 2)) * 0.09;
    F.box(0.036, h, 0.03, x, top, -0.32, PA.red);
    F.sphere(0.026, x, top + h + 0.016, -0.32, PA.redD, 1.1);
    for (const sx of [-1, 1]) F.add(new THREE.CircleGeometry(0.006, 5), x + sx * 0.009, top + h + 0.02, -0.297, P1.nacre);
    for (const [y, c] of [[0.3, P2.lashBlack], [0.36, P2.lashRed], [0.62, P2.lashBlack]] as [number, number][]) F.box(0.04, 0.012, 0.034, x, top + h * y, -0.32, c);
    for (let j = 0; j < 2; j++) F.add(new THREE.TorusGeometry(0.01, 0.003, 3, 6), x, top + h * (0.46 + j * 0.1), -0.304, P1.nacre);
  }
  for (let k = 0; k < 4; k++) unu(F.sub(0, top, 0), -0.21 + k * 0.14, -0.33, 0.14 + (k % 3 ? 0.04 : 0), true);
  // les fanions de tapa sur leurs hautes perches, aux deux bouts de l'ahu
  for (const s of [-1, 1]) tapaPennant(F, s * 0.44, -0.42, 0.52, P2.lashRed);
  // l'autel au milieu de la cour : les pierres dressées, le poteau court, l'estrade aux offrandes, le prêtre debout
  const A = F.sub(0, 0.014, 0);
  for (let k = 0; k < 4; k++) A.box(0.03, 0.06 + (k % 2) * 0.04, 0.02, -0.26 + k * 0.035, 0, -0.08, k % 2 ? P0.basaltL : P0.basalt, 0.2);
  A.box(0.028, 0.18, 0.024, -0.12, 0, -0.1, PA.red); A.sphere(0.02, -0.12, 0.2, -0.1, PA.redD, 1.1);
  fata(A, 0.18, -0.1);
  A.fig(0.0, -0.14, cloth(2, 1), Math.PI, false, 'cheer');
  // les fidèles assis en rangs face à l'ahu, leurs nattes, les calebasses d'eau
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) A.fig(-0.2 + i * 0.1 + r * 0.05, 0.06 + r * 0.09, cloth(2, i + r), 0, true);
  A.box(0.5, 0.004, 0.2, 0, 0, 0.1, P1.mat);
  gourds(A, 0.32, 0.12, 3, seed);
  // la petite maison du prêtre, tournée vers la cour, et le grenier des objets sacrés
  whare(A, -0.32, 0.22, { wd: 0.14, d: 0.16, h: 0.08, porch: 0.04, ry: Math.PI / 2, eyes: false });
  pataka(A, 0.33, 0.26, -Math.PI / 2, 0.6);
  // la porte sculptée rouge (waharoa) dans le rang de pierres de devant, ses têtes, son linteau ; les torches
  for (const sx of [-1, 1]) {
    F.box(0.03, 0.3, 0.025, sx * 0.1, 0, 0.42, PA.red);
    F.sphere(0.02, sx * 0.1, 0.32, 0.42, PA.redD, 1.2);
    for (const y of [0.12, 0.22]) F.add(new THREE.CircleGeometry(0.005, 5), sx * 0.1, y, 0.434, P1.nacre);
    torch(F, sx * 0.2, 0.46, 0.2);
  }
  F.box(0.24, 0.025, 0.025, 0, 0.28, 0.42, PA.redD);
  F.box(0.04, 0.04, 0.012, 0, 0.3, 0.434, PA.red);
  F.fig(0.04, 0.47, cloth(2, 4), Math.PI, false);
  // les arbres aux fleurs rouges du rivage aux coins de devant
  for (const sx of [-1, 1]) redTree(F, sx * 0.45, 0.45, 0.65);
}
/** Arbre du rivage aux fleurs rouges (comme le pōhutukawa) : tronc tordu, houppier large, fleurs */
function redTree(F: Fr, u: number, w: number, s = 1) {
  F.cyl(0.018 * s, 0.03 * s, 0.16 * s, 5, u, 0, w, 0x6a5440);
  for (const [dx, dy, dz, r] of [[0, 0.2, 0, 0.09], [-0.06, 0.17, 0.03, 0.07], [0.06, 0.18, -0.02, 0.07]]) F.sphere(r * s, u + dx * s, dy * s, w + dz * s, 0x3f6a32, 0.7);
  for (let k = 0; k < 6; k++) F.sphere(0.018 * s, u + Math.cos(k * 1.1) * 0.07 * s, (0.2 + (k % 3) * 0.025) * s, w + Math.sin(k * 1.1) * 0.06 * s, 0xb83a2a);
}

function temple3(F: Fr, o: ModelOpts) {
  const seed = 2300 + o.v, roofC = [P3.paintRust, P3.paintGreen, P3.paintBlue][o.v % 3];
  // la plateforme de corail, l'enclos de chaux et ses piliers d'entrée
  paepae(F, 0, -0.04, 0.8, 0.76, 0.04, seed, P1.coral, false);
  for (const s of [-1, 1]) {
    F.box(0.03, 0.05, 0.86, s * 0.46, 0, 0.0, P3.lime);
    F.box(0.28, 0.05, 0.03, s * 0.32, 0, 0.44, P3.lime);
    F.box(0.05, 0.1, 0.05, s * 0.18, 0, 0.44, P3.lime); F.box(0.06, 0.012, 0.06, s * 0.18, 0.1, 0.44, P3.limeD);
  }
  F.box(0.95, 0.05, 0.03, 0, 0, -0.44, P3.lime);
  // la nef ovale de chaux de corail, le long de l'axe ; son toit de tôle peinte arrondi aux deux bouts
  const N = F.sub(0, 0.04, -0.12, Math.PI / 2);
  shell(N, 0, 0, 0, 0.4, [[0.19, 0], [0.19, 0.27]], P3.lime, { segs: 4 });
  shell(N, 0, 0, 0, 0.4, [[0.195, 0], [0.195, 0.035]], P3.limeD, { segs: 4 });
  tapa(F, -0.191, 0.27, -0.12, 0.38, 0.024, Math.PI / 2);
  tapa(F, 0.191, 0.27, -0.12, 0.38, 0.024, -Math.PI / 2);
  ironRoof(N.sub(0, 0.27, 0), 0.4, 0.25, 0.24, roofC);
  // les fenêtres en arc de chaque côté, leurs volets ; les contreforts de chaux entre elles
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const z = -0.31 + k * 0.12, W = F.sub(s * 0.192, 0.04, z, s * Math.PI / 2);
    W.box(0.045, 0.11, 0.006, 0, 0.07, 0, P3.win, 0, true);
    W.add(new THREE.CircleGeometry(0.0225, 6, 0, Math.PI), 0, 0.18, 0.003, P3.win, 0, true);
    W.box(0.06, 0.008, 0.01, 0, 0.065, 0.004, P3.limeD);
    if (k < 3) W.box(0.025, 0.12, 0.03, -0.06, 0, 0.012, P3.limeD);
  }
  // le clocher devant : tour carrée de chaux, l'abat-son, la cloche, la flèche peinte et sa croix
  const T = F.sub(0, 0.04, 0.18);
  T.box(0.18, 0.46, 0.15, 0, 0, 0, P3.lime);
  T.box(0.19, 0.02, 0.16, 0, 0.22, 0, P3.limeD); T.box(0.2, 0.025, 0.17, 0, 0.46, 0, P3.limeD);
  for (const [s, ry] of [[1, 0], [-1, 0], [1, Math.PI / 2], [-1, Math.PI / 2]] as [number, number][]) {
    const B = T.sub(ry ? s * 0.091 : 0, 0.33, ry ? 0 : s * 0.076, ry);
    B.box(0.07, 0.08, 0.006, 0, 0, 0, 0x3a3026);
    B.add(new THREE.CircleGeometry(0.035, 6, 0, Math.PI), 0, 0.08, 0.002, 0x3a3026);
  }
  T.cyl(0.02, 0.028, 0.045, 6, 0, 0.34, 0, 0xb08a3a);
  T.add(new THREE.ConeGeometry(0.135, 0.24, 4).rotateY(Math.PI / 4).translate(0, 0.12, 0), 0, 0.485, 0, roofC);
  // la flèche en tôle : ses rangs de feuilles, ses arêtiers, le coyau qui déborde
  for (let k = 0; k < 4; k++) { const r = 0.137 * (1 - (k * 0.055) / 0.24); T.add(new THREE.CylinderGeometry(r * 0.94, r + 0.003, 0.012, 4).rotateY(Math.PI / 4), 0, 0.49 + k * 0.055, 0, dark(roofC, 0.82)); }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) strut(T, [sx * 0.0955, 0.485, sz * 0.0955], [0, 0.725, 0], 0.005, dark(roofC, 0.7));
  T.add(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 4).rotateY(Math.PI / 4), 0, 0.48, 0, dark(roofC, 0.65));
  T.box(0.008, 0.09, 0.008, 0, 0.72, 0, P3.lime); T.box(0.05, 0.008, 0.008, 0, 0.78, 0, P3.lime);
  // le portail : porte de bois sculpté, frise de tapa peinte, marches
  T.box(0.07, 0.12, 0.01, 0, 0, 0.076, P1.carvedD);
  T.add(new THREE.CircleGeometry(0.035, 6, 0, Math.PI), 0, 0.12, 0.0815, P1.carvedD);
  tapa(T, 0, 0.18, 0.078, 0.17, 0.022);
  // la rosace au-dessus du portail, ses rayons
  T.add(new THREE.CircleGeometry(0.026, 8), 0, 0.27, 0.077, P3.win, 0, true);
  for (let k = 0; k < 4; k++) T.box(0.05, 0.004, 0.004, 0, 0.268, 0.079, P3.limeD, 0, false, (k * Math.PI) / 4);
  T.box(0.12, 0.02, 0.06, 0, -0.04, 0.1, P1.coralD);
  // la vie : les fidèles en blanc qui arrivent, l'aïeule sur le banc, les réverbères, hibiscus et palmiers
  for (let i = 0; i < 4; i++) F.fig(-0.06 + (i % 2) * 0.12, 0.3 + Math.floor(i / 2) * 0.08, i % 2 ? P3.lime : cloth(3, i), Math.PI, false);
  F.box(0.14, 0.02, 0.04, 0.3, 0.04, 0.2, P0.post); F.box(0.14, 0.04, 0.008, 0.3, 0.06, 0.18, P0.post);
  F.fig(0.3, 0.21, cloth(3, 2), 0, true, 'idle', 0.04);
  for (const s of [-1, 1]) { F.cyl(0.005, 0.007, 0.2, 4, s * 0.24, 0.04, 0.36, P3.iron); F.box(0.02, 0.025, 0.02, s * 0.24, 0.24, 0.36, LAMP, 0, true); }
  bush(F, -0.32, 0.3, 0.8); bush(F, -0.34, 0.12, 0.7, 0xf4f0e8); bush(F, 0.36, 0.38, 0.7, 0xe0a040);
  F.palm(-0.4, -0.4, 0.6);
  F.palm(0.4, -0.3, 0.55);
  // le presbytère de chaux sous son toit de tôle, sa véranda, à côté de la nef
  const H = F.sub(0.33, 0.04, -0.05);
  H.box(0.14, 0.13, 0.16, 0, 0, 0, P3.lime);
  H.box(0.04, 0.05, 0.006, 0, 0.05, 0.081, P3.win, 0, true);
  ironRoof(H.sub(0, 0.13, 0), 0.08, 0.1, 0.1, P3.paintGreen);
  for (const z of [-0.06, 0.06]) H.box(0.006, 0.12, 0.006, -0.1, 0, z, P1.carved);
  H.add(new THREE.BoxGeometry(0.06, 0.006, 0.16).translate(-0.03, 0, 0), -0.07, 0.12, 0, P3.paintGreen, 0, false, 0.25);
  // la cloche de la fête au bout de la nef, les couronnes de fleurs posées sur les marches, les fidèles assis sur le parvis
  for (let k = 0; k < 3; k++) F.add(new THREE.TorusGeometry(0.014, 0.005, 3, 8).rotateX(Math.PI / 2), -0.05 + k * 0.05, 0.026, 0.3, [0xd8484a, 0xf4f0e8, 0xe0a040][k]);
  // le jardin de tiaré et d'hibiscus le long de l'enclos
  for (let k = 0; k < 3; k++) bush(F, -0.42 + k * 0.07, -0.22, 0.55, k % 2 ? 0xf4f0e8 : 0xd8484a);
  // les vélos des fidèles contre l'enclos, la plate-bande devant le presbytère, l'allée de dalles jusqu'au portail
  const B = F.sub(0, 0.04, 0);
  bike(B, 0.36, 0.32, 0x3e6aa8, 0.2); bike(B, 0.4, 0.28, 0xd8484a, 0.3);
  flowerBed(B, 0.32, 0.08, 0.16, 0.06, seed);
  stonePath(B, [[0, 0.42], [0, 0.3]], seed, P1.coralD, 0.05);
  kid(B, -0.2, 0.36, cloth(3, 1), 0.6);
}

/**
 * Une case de côtes de bois lamellé, comme celles du Centre Tjibaou : un cœur de béton et de verre, ses côtes dressées
 * en demi-couronne ouverte devant, plus hautes au dos, qui se recourbent vers le centre, et leurs lisses
 */
function ribCase(F: Fr, u: number, w: number, R: number, H: number, n: number) {
  const G = F.sub(u, 0, w);
  G.cyl(R * 0.72, R * 0.76, H * 0.42, 8, 0, 0, 0, P4.concrete);
  G.cyl(R * 0.73, R * 0.73, H * 0.12, 8, 0, H * 0.18, 0, P4.glass, true);
  G.add(new THREE.ConeGeometry(R * 0.78, H * 0.22, 8).translate(0, H * 0.11, 0), 0, H * 0.42, 0, P4.glulamD);
  // le toit du cœur en bardeaux de bois : trois rangs qui débordent l'un sur l'autre, l'égout
  for (let k = 0; k < 3; k++) { const f = k / 3, r = R * 0.78 * (1 - f); G.add(new THREE.CylinderGeometry(r * 0.86, r + 0.006, H * 0.03, 8), 0, H * (0.42 + 0.22 * f), 0, k % 2 ? P4.glulam : dark(P4.glulamD, 0.9)); }
  for (let i = 0; i < n; i++) {
    // de l'avant gauche à l'avant droit, en passant par le dos
    const a = Math.PI * (0.62 + (i / (n - 1)) * 1.76), x = Math.cos(a), z = Math.sin(a);
    const back = (1 - z) / 2, h = H * (0.62 + back * 0.38), k = 0.74;
    slat(G, [x * R, 0, z * R], [x * R, h * k, z * R], 0.022, 0.012, P4.glulam);
    slat(G, [x * R, h * k, z * R], [x * R * 0.55, h, z * R * 0.55], 0.02, 0.012, P4.glulam);
  }
  for (const y of [0.3, 0.55, 0.78]) G.add(new THREE.TorusGeometry(R + 0.006, 0.005, 3, 12, Math.PI * 1.76).rotateX(Math.PI / 2).rotateY(-Math.PI * 0.62), 0, H * y, 0, P4.glulamD);
}

function temple4(F: Fr, o: ModelOpts) {
  // la pelouse, l'allée de béton, le grand motif de tapa incrusté dans le parvis
  F.box(0.98, 0.01, 0.98, 0, 0, 0, 0x8ab86a);
  F.box(0.16, 0.004, 0.5, 0, 0.01, 0.24, P4.concreteD);
  F.box(0.8, 0.004, 0.2, 0, 0.01, 0.08, P4.concrete);
  for (let i = 0; i < 9; i++) flatTri(F, -0.32 + i * 0.08, 0.016, 0.08 + (i % 2 ? 0.03 : -0.03), 0.03, i % 2 ? P0.tapaBrown : P0.tapaBlack, i % 2 === 0);
  // la galerie basse qui relie les cases : béton, verre, toit de bois
  F.box(0.86, 0.12, 0.14, 0, 0.01, -0.12, P4.concrete);
  F.box(0.84, 0.07, 0.006, 0, 0.03, -0.049, P4.glass, 0, true);
  for (let k = 0; k < 9; k++) F.box(0.008, 0.07, 0.01, -0.4 + k * 0.1, 0.03, -0.045, P4.glulam);
  F.box(0.9, 0.014, 0.2, 0, 0.13, -0.11, P4.glulam);
  // les trois cases de côtes dressées, de hauteurs différentes
  const v = o.v % 2;
  ribCase(F, -0.28, -0.3, 0.13, v ? 0.5 : 0.62, 11);
  ribCase(F, 0.04, -0.33, 0.16, v ? 0.8 : 0.74, 13);
  ribCase(F, 0.32, -0.28, 0.12, v ? 0.56 : 0.46, 11);
  // la scène en plein air à gauche : gradins de gazon et de bois, le plancher, l'auvent de toile tendu sur deux mâts
  const S = F.sub(-0.34, 0, 0.16);
  for (let k = 0; k < 3; k++) S.box(0.2 - k * 0.02, 0.025, 0.035, 0, 0.01 + k * 0.025, 0.07 - k * 0.035, k % 2 ? P4.glulam : 0x7aa85c);
  S.box(0.18, 0.02, 0.08, 0, 0.01, -0.06, P4.glulamD);
  for (const x of [-0.08, 0.08]) S.cyl(0.004, 0.004, 0.16, 4, x, 0.01, -0.1, P4.steel);
  S.add(new THREE.BoxGeometry(0.2, 0.004, 0.1).rotateX(0.25), 0, 0.16, -0.06, P0.tapa);
  S.fig(-0.03, -0.06, cloth(4, 1), 0, false, 'cheer', 0.03);
  S.fig(0.04, -0.06, cloth(4, 3), 0, false, 'idle', 0.03);
  // le jardin des plantes du pays le long de la galerie : massifs, fougères, le chemin de dalles
  for (let k = 0; k < 6; k++) bush(F, -0.4 + k * 0.16, -0.02, 0.5, k % 3 === 1 ? 0xd8484a : k % 3 === 2 ? 0xf4f0e8 : undefined);
  for (let k = 0; k < 7; k++) F.box(0.05, 0.006, 0.04, 0.1 + k * 0.04, 0.01, 0.18 + (k % 2) * 0.02, P4.concrete, k * 0.3);
  // la pirogue sculptée posée sur ses tréteaux, devant l'entrée
  const C = F.sub(0.1, 0, 0.3);
  for (const x of [-0.07, 0.07]) C.box(0.012, 0.03, 0.05, x, 0.01, 0, P4.steel);
  C.add(new THREE.CylinderGeometry(0.022, 0.016, 0.24, 6, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI), 0, 0.06, 0, P0.postD);
  C.box(0.012, 0.06, 0.012, 0.12, 0.04, 0, P0.post);
  // devant : la sculpture de bois (un poteau sobre), le bassin, les visiteurs, bancs, réverbères, palmiers colonnaires
  carvedPost(F, -0.2, 0.22, 0.24, 0.014);
  F.box(0.2, 0.02, 0.1, 0.24, 0.01, 0.26, P4.concreteD); F.box(0.18, 0.004, 0.08, 0.24, 0.03, 0.26, WATER);
  for (let i = 0; i < 5; i++) F.fig(-0.3 + i * 0.13, 0.1 + (i % 2) * 0.06, cloth(4, i), i % 2 ? Math.PI : 0.6, false, 'idle', 0.014);
  F.fig(0.0, 0.36, cloth(4, 2), Math.PI, false, 'idle', 0.014);
  for (const x of [-0.36, 0.36]) { F.box(0.12, 0.018, 0.035, x, 0.02, 0.4, P4.glulam); F.box(0.12, 0.03, 0.006, x, 0.038, 0.385, P4.glulamD); }
  for (const x of [-0.15, 0.15]) { F.cyl(0.004, 0.006, 0.2, 4, x, 0.01, 0.44, P4.steel); F.box(0.03, 0.01, 0.03, x, 0.21, 0.44, LAMP, 0, true); }
  for (const [x, z, h] of [[-0.46, 0.3, 0.5], [-0.46, -0.46, 0.5], [0.46, -0.46, 0.55]]) F.palm(x, z, h);
  bush(F, -0.42, 0.42, 0.8); bush(F, 0.42, 0.42, 0.8, 0xf4f0e8);
  // les vélos des visiteurs au bout de l'allée, les enfants qui courent sur la pelouse
  bike(F, 0.04, 0.46, 0x3e6aa8, Math.PI / 2); bike(F, 0.09, 0.46, 0xe0b04a, Math.PI / 2);
  kid(F, -0.12, 0.3, cloth(4, 3), 0.8); kid(F, 0.3, 0.12, cloth(4, 1), -2.2, 'cheer');
}

function temple5(F: Fr, o: ModelOpts) {
  // le socle rond de nacre, le bassin qui le ceinture, le compas d'étoiles : piliers de nacre en couronne et leurs feux
  F.box(0.98, 0.02, 0.98, 0, 0, 0, P5.shellD);
  shell(F, 0, 0.02, 0, 0, [[0.46, 0], [0.46, 0.03]], P5.shell, { segs: 10, cap: 'top' });
  shell(F, 0, 0.05, 0, 0, [[0.44, 0], [0.44, 0.004]], WATER, { segs: 10, cap: 'top' });
  shell(F, 0, 0.05, 0, 0, [[0.34, 0], [0.34, 0.012]], P5.weave, { segs: 10, cap: 'top' });
  F.add(new THREE.TorusGeometry(0.3, 0.006, 3, 24).rotateX(Math.PI / 2), 0, 0.064, 0, P5.neon, 0, 'neon');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, big = i % 4 === 0, r = 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
    F.cyl(0.01, 0.014, big ? 0.16 : 0.09, 5, x, 0.05, z, P5.shell);
    F.sphere(big ? 0.014 : 0.009, x, 0.05 + (big ? 0.17 : 0.1), z, big ? P5.neon2 : P5.neon, 1, 'neon');
    F.box(0.006, 0.004, big ? 0.18 : 0.08, Math.cos(a) * (0.3 - (big ? 0.09 : 0.04)), 0.064, Math.sin(a) * (0.3 - (big ? 0.09 : 0.04)), big ? P5.neon2 : P5.neon, Math.PI / 2 - a, 'neon');
  }
  // la grande coque tressée nacrée sur ses pilotis, et une seconde, plus petite, qui la croise : le dôme des étoiles
  for (const [a, b] of stadium(0.16, 0.18, 2)) F.cyl(0.012, 0.016, 0.16, 5, a, 0.064, b, P5.shellD);
  nacreShell(F, 0, 0.22, 0, 0.18, 0.28, 0.3);
  nacreShell(F, 0, 0.4, 0, 0.08, 0.18, 0.22, P5.weave, { ry: Math.PI / 2 });
  // les nervures tressées qui l'enserrent
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; F.add(new THREE.TorusGeometry(0.24, 0.005, 3, 10, Math.PI).scale(1.3, 1.15, 1), 0, 0.32, 0, P5.shellD, a); }
  // au sommet, le mât, l'étoile de nacre et son anneau ; trois voiles solaires autour
  F.cyl(0.007, 0.009, 0.26, 4, 0, 0.6, 0, P5.shellD);
  F.add(new THREE.OctahedronGeometry(0.04, 0), 0, 0.9, 0, P5.neon2, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.065, 0.005, 3, 12), 0, 0.9, 0, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.065, 0.005, 3, 12), 0, 0.9, 0, P5.neon, Math.PI / 2, 'neon');
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; solarSail(F, Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.34 - 0.04, 0.3, -a); }
  // la passerelle d'entrée, les jardins d'algues et de taros, les visiteurs
  F.box(0.08, 0.012, 0.18, 0, 0.05, 0.36, P5.shell);
  for (let i = 0; i < 6; i++) { const a = Math.PI * (0.15 + i * 0.14); F.sphere(0.03, Math.cos(a) * 0.46, 0.04, -Math.sin(a) * 0.46, i % 2 ? P5.algae : TARO, 0.6); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.4; F.fig(Math.cos(a) * 0.36, Math.sin(a) * 0.36, cloth(5, i), -a - Math.PI / 2, false, i % 3 ? 'idle' : 'cheer', 0.064); }
  F.palm(-0.46, 0.46, 0.55);
  F.palm(0.46, 0.46, 0.5);
  // les lanternes de coquillage le long de la passerelle, les jardins de coraux dans le bassin
  for (const s of [-1, 1]) for (const z of [0.3, 0.43]) shellLamp(F.sub(0, 0.05, 0), s * 0.06, z, 0.16);
  const W = F.sub(0, 0.05, 0);
  coralGarden(W, 0.28, 0.27, 0.05, 5100 + o.v, 7);
  coralGarden(W, -0.3, -0.25, 0.05, 5200 + o.v, 7);
}

// ---------- L'atelier ----------

/** Herminette de basalte emmanchée : manche coudé, lame, ligature de fibre */
function adze(F: Fr, u: number, v: number, w: number, ry: number, s = 1) {
  const G = F.sub(u, v, w, ry);
  G.box(0.01 * s, 0.09 * s, 0.01 * s, 0, 0, 0, P0.post);
  G.box(0.012 * s, 0.012 * s, 0.05 * s, 0, 0.085 * s, 0.02 * s, P0.postD);
  G.box(0.012 * s, 0.008 * s, 0.045 * s, 0, 0.098 * s, 0.025 * s, P0.basalt);
  G.box(0.016 * s, 0.014 * s, 0.014 * s, 0, 0.088 * s, 0.006 * s, P0.sennit);
}

function workshop0(F: Fr, o: ModelOpts) {
  K.workGround(F.p, 2400 + o.v, [[-0.2, -0.22, 0.2], [0.1, 0.1, 0.18], [0.3, -0.3, 0.1]], { patches: 6, flints: 10, pebbles: 6, ferns: 3, chips: 6, chip: P0.basaltL });
  // l'appentis de palmes : haut au dos, bas devant, sur ses perches (la maison, elle, est une hutte ronde)
  const G = F.sub(-0.16, 0, -0.2);
  for (const x of [-0.2, 0.2]) { G.cyl(0.01, 0.012, 0.22, 4, x, 0, 0.13, P0.postD); G.cyl(0.01, 0.012, 0.38, 4, x, 0, -0.15, P0.postD); }
  const ang = Math.atan2(0.17, 0.28);
  for (let r = 0; r < 4; r++) {
    const t = (r + 0.5) / 4;
    G.add(new THREE.BoxGeometry(0.5 - (r % 2) * 0.02, 0.018, 0.1).rotateX(ang), 0, 0.38 - t * 0.17 + 0.012 + r * 0.004, -0.155 + t * 0.29, r % 2 ? P0.thatchD : P0.thatch);
  }
  for (let k = 0; k < 11; k++) G.box(0.03, 0.04, 0.006, -0.22 + k * 0.044, 0.19 - (k % 3) * 0.008, 0.16, k % 2 ? P0.thatch : P0.thatchD);
  G.rod(0.012, 0.52, 0, 0.395, -0.16, P0.thatchD);
  // sous l'abri : l'établi bas, les ébauches de lames en rang, les manches qui attendent
  G.box(0.2, 0.04, 0.07, 0, 0, -0.02, P0.post);
  for (let k = 0; k < 5; k++) G.box(0.022, 0.01, 0.05, -0.08 + k * 0.04, 0.04, -0.02, k % 2 ? P0.basalt : P0.basaltL, 0.1);
  for (let k = 0; k < 4; k++) G.add(new THREE.BoxGeometry(0.01, 0.13, 0.01).translate(0, 0.065, 0), 0.12 + k * 0.012, 0, -0.08, P0.post, 0, false, -0.25);
  G.fig(0.05, 0.07, cloth(0, 1), Math.PI, true);
  // la meule dormante : la dalle creusée de rainures, l'eau dans une coque de coco, le polisseur à genoux
  F.box(0.16, 0.04, 0.1, 0.12, 0, 0.06, P0.basaltL);
  for (let k = 0; k < 3; k++) F.box(0.1, 0.004, 0.008, 0.12, 0.04, 0.03 + k * 0.025, dark(P0.basalt, 0.7));
  F.box(0.08, 0.002, 0.03, 0.12, 0.041, 0.08, WATER);
  F.cyl(0.025, 0.018, 0.02, 6, 0.24, 0, 0.1, COCO); F.cyl(0.021, 0.021, 0.003, 6, 0.24, 0.018, 0.1, WATER);
  F.fig(0.12, 0.15, cloth(0, 3), Math.PI, true);
  // le râtelier des herminettes finies, emmanchées et liées
  for (const s of [-1, 1]) carvedPost(F, 0.3 + s * 0.1, -0.32, 0.34, 0.009);
  for (const y of [0.15, 0.29]) F.rod(0.005, 0.24, 0.3, y, -0.32, P0.post);
  for (let k = 0; k < 4; k++) { adze(F, 0.24 + k * 0.04, 0.03, -0.31, 0, 1.1); adze(F, 0.24 + k * 0.04, 0.17, -0.31, 0, 1.1); }
  // le tas de rognons de basalte, l'apprenti qui en apporte, la natte des lames finies, les cordes de fibre
  for (let k = 0; k < 6; k++) F.add(new THREE.DodecahedronGeometry(0.022 + (k % 3) * 0.006, 0), 0.38 + (k % 3) * 0.03 - 0.03, 0.02 + (k > 3 ? 0.02 : 0), 0.0 + (k % 2) * 0.04, k % 2 ? P0.basalt : P0.basaltL, k);
  F.fig(0.36, 0.2, cloth(0, 4), -2.4);
  F.box(0.16, 0.004, 0.1, -0.2, 0, 0.2, P1.mat);
  for (let k = 0; k < 4; k++) adze(F, -0.26 + k * 0.04, 0.004, 0.2, 0, 0.8);
  for (let k = 0; k < 2; k++) F.add(new THREE.TorusGeometry(0.02, 0.006, 3, 8).rotateX(Math.PI / 2), -0.36, 0.006 + k * 0.01, 0.06, P0.sennit);
  F.fig(-0.32, 0.28, cloth(0, 2), 0.6, false);
  umu(F, -0.4, -0.04);
  F.palm(0.44, 0.38, 0.55);
  F.palm(-0.44, -0.44, 0.6);
  cocos(F, 0.0, 0.4, 5);
  // le chien couché au soleil, les poules qui picorent les éclats, les calebasses d'eau
  dog(F, 0.18, 0.32, 2.6, 0xc8a070, true);
  hen(F, -0.08, 0.3, 0.6); hen(F, 0.0, 0.25, -1.2, 0xe8dcc0);
  gourds(F, -0.06, 0.06, 3, 2400 + o.v);
}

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

/** Toit en dents de scie (n sheds le long de x) : les pans vitrés tournés vers -x, comme l'usine des repères */
function sawtooth(F: Fr, u: number, v: number, w: number, W: number, D: number, n: number, h: number, roof: number) {
  const s = W / n;
  for (let i = 0; i < n; i++) {
    const x0 = u - W / 2 + i * s;
    F.box(0.006, h, D, x0 + 0.003, v, w, P3.win, 0, true);
    const L = Math.hypot(s, h), rz = -Math.atan2(h, s);
    F.add(new THREE.BoxGeometry(L, 0.008, D).translate(L / 2, 0, 0).rotateZ(rz), x0, v + h, w, roof);
    // la tôle : ses nervures dans le sens de la pente, le joint des feuilles, la rouille qui coule, le faîtage
    const n = Math.round(D / 0.034);
    for (let k = 0; k <= n; k++) F.add(new THREE.BoxGeometry(L, 0.006, 0.006).translate(L / 2, 0.006, -D / 2 + (k * D) / n).rotateZ(rz), x0, v + h, w, dark(roof, k % 2 ? 0.86 : 0.92));
    F.add(new THREE.BoxGeometry(0.006, 0.006, D).translate(L * 0.5, 0.006, 0).rotateZ(rz), x0, v + h, w, dark(roof, 0.78));
    for (let k = 0; k < 2; k++) F.add(new THREE.BoxGeometry(L * 0.5, 0.004, 0.022).translate(L * 0.72, 0.007, -D / 2 + hash2(i, k, 41) * D).rotateZ(rz), x0, v + h, w, P3.ironRust);
    F.add(new THREE.BoxGeometry(0.012, 0.012, D + 0.01), x0 + 0.004, v + h + 0.004, w, dark(roof, 0.7));
  }
}

function workshop3(F: Fr, o: ModelOpts) {
  const v = o.v, paint = [P3.paintRust, P3.paintGreen, P3.paintBlue][v % 3];
  // la cour de terre battue et de corail
  F.box(0.98, 0.012, 0.98, 0, 0, 0, 0xc8b898);
  sand(F, 2700 + v, 3, 0.4, P1.coral);
  // la halle de chaux de corail : soubassement de basalte, hautes fenêtres, pilastres, frise de tapa peinte
  const hx = -0.12, hz = -0.16, HW = 0.62, HD = 0.46, H = 0.3;
  F.box(HW, H, HD, hx, 0, hz, P3.lime);
  F.box(HW + 0.01, 0.05, HD + 0.01, hx, 0, hz, P0.basalt);
  for (let i = 0; i < 5; i++) {
    const x = hx - HW / 2 + 0.08 + i * ((HW - 0.16) / 4);
    F.box(0.06, 0.15, 0.006, x, 0.08, hz + HD / 2, P3.win, 0, true);
    F.add(new THREE.CircleGeometry(0.03, 6, 0, Math.PI), x, 0.23, hz + HD / 2 + 0.002, P3.win, 0, true);
    F.box(0.02, H, 0.012, x + (HW - 0.16) / 8, 0, hz + HD / 2, P3.limeD);
  }
  for (let i = 0; i < 4; i++) F.box(0.006, 0.15, 0.06, hx - HW / 2, 0.08, hz - HD / 2 + 0.08 + i * 0.1, P3.win, 0, true);
  tapa(F, hx, H - 0.035, hz + HD / 2 + 0.004, HW - 0.02, 0.024);
  F.box(HW + 0.02, 0.02, HD + 0.02, hx, H, hz, P3.limeD);
  sawtooth(F, hx, H + 0.02, hz, HW, HD - 0.04, 4, 0.12, paint);
  // la grande porte et son enseigne, le quai de chargement
  F.box(0.14, 0.17, 0.008, hx + 0.2, 0, hz + HD / 2 + 0.002, P1.carvedD);
  F.box(0.2, 0.012, 0.08, hx + 0.2, 0.17, hz + HD / 2 + 0.04, paint);
  // la cheminée de corail à bagues de tôle, sa fumée ; la citerne de tôle sur ses pieds
  F.cyl(0.035, 0.05, 0.78, 8, 0.32, 0, -0.34, P3.limeD);
  for (const k of [0.3, 0.6, 0.95]) F.cyl(0.05 - k * 0.012, 0.05 - k * 0.012, 0.03, 8, 0.32, 0.78 * k - 0.02, -0.34, P3.ironRust);
  F.smoke(0.32, 0.82, -0.34, 2);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.box(0.012, 0.3, 0.012, -0.36 + a * 0.06, 0, 0.3 + b * 0.06, P3.iron);
  F.cyl(0.09, 0.09, 0.12, 8, -0.36, 0.3, 0.3, P3.ironRust);
  F.cyl(0.0, 0.1, 0.06, 8, -0.36, 0.42, 0.3, dark(P3.ironRust, 0.8));
  // le bureau du contremaître : chaux, toit de tôle arrondi, véranda à poteaux sculptés
  const B = F.sub(0.34, 0, 0.08);
  B.box(0.2, 0.16, 0.16, 0, 0, 0, P3.lime);
  B.box(0.05, 0.06, 0.006, -0.05, 0.06, 0.081, P3.win, 0, true); B.box(0.04, 0.11, 0.006, 0.05, 0, 0.081, P1.carvedD);
  ironRoof(B.sub(0, 0.16, 0), 0.08, 0.12, 0.12, P3.paintGreen);
  for (const x of [-0.08, 0.08]) carvedPost(B, x, 0.13, 0.14, 0.007, false);
  // la cour : la voie étroite, le wagonnet de coprah, les sacs, le tas de noix, les ouvriers, les palmiers
  for (const s of [-1, 1]) F.box(0.84, 0.008, 0.008, -0.04, 0.012, 0.3 + s * 0.03, 0x5a5a5e);
  for (let i = 0; i < 9; i++) F.box(0.018, 0.006, 0.09, -0.42 + i * 0.1, 0.012, 0.3, 0x6a5040);
  F.box(0.14, 0.06, 0.08, -0.06, 0.03, 0.3, 0x5a4a3e); F.box(0.12, 0.03, 0.06, -0.06, 0.09, 0.3, P3.copra);
  for (let k = 0; k < 6; k++) F.sphere(0.03, 0.08 + (k % 3) * 0.06, 0.02 + Math.floor(k / 3) * 0.04, 0.42, P3.copra, 0.7);
  cocos(F, -0.3, 0.42, 7);
  F.fig(0.0, 0.42, cloth(3, v), Math.PI, false);
  F.fig(0.2, 0.2, cloth(3, v + 2), -0.4, false, 'cheer');
  F.fig(-0.2, 0.18, cloth(3, v + 1), 2.6, false);
  F.cyl(0.005, 0.007, 0.24, 4, 0.12, 0, 0.12, P3.iron); F.box(0.02, 0.025, 0.02, 0.12, 0.24, 0.12, LAMP, 0, true);
  F.palm(-0.46, -0.46, 0.65);
  F.palm(0.46, 0.46, 0.55);
  // les conduites de tôle qui courent de la halle à la citerne, et la presse à huile sous son auvent, contre le pignon
  for (const y of [0.12, 0.18]) F.add(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5).rotateX(Math.PI / 2), hx - HW / 2 - 0.02, y, hz + HD / 2 + 0.1, y < 0.15 ? P3.ironRust : P3.iron);
  const S = F.sub(hx - HW / 2 - 0.05, 0, hz - 0.08);
  for (const z of [-0.06, 0.06]) S.box(0.008, 0.18, 0.008, -0.02, 0, z, P3.iron);
  S.add(new THREE.BoxGeometry(0.08, 0.006, 0.16).translate(-0.04, 0, 0), 0.02, 0.18, 0, paint, 0, false, 0.25);
  S.cyl(0.03, 0.03, 0.08, 8, 0, 0, 0, P3.iron); S.cyl(0.034, 0.034, 0.01, 8, 0, 0.08, 0, dark(P3.iron, 0.7));
  S.cyl(0.004, 0.004, 0.08, 4, 0, 0.09, 0, P3.iron);
  for (let k = 0; k < 3; k++) S.cyl(0.018, 0.018, 0.04, 6, -0.02, 0, 0.09 + k * 0.04, 0x7a5a3a);
  // les tonneaux d'huile alignés, les caisses, la clôture de chaux le long de la rue
  for (let k = 0; k < 5; k++) F.cyl(0.022, 0.022, 0.05, 7, -0.42 + k * 0.05, 0.012, 0.12, k % 2 ? 0x7a5a3a : 0x6a4a30);
  for (let k = 0; k < 3; k++) F.box(0.05, 0.05, 0.05, 0.3 + (k % 2) * 0.05, 0.012 + Math.floor(k / 2) * 0.05, 0.36, 0xb89060, 0.2 * k);
  for (let i = 0; i < 8; i++) F.box(0.016, 0.06, 0.012, -0.44 + i * 0.1, 0.012, 0.47, P3.lime);
  F.box(0.8, 0.01, 0.008, -0.06, 0.05, 0.47, P3.lime);
  bush(F, 0.24, 0.44, 0.6, 0xe0a040);
  // le vélo du contremaître contre son bureau, les poules qui picorent la coprah tombée, le chien de la cour
  bike(F, 0.45, 0.26, 0x3e6aa8, Math.PI / 2);
  hen(F, -0.16, 0.42, 0.6); hen(F, -0.1, 0.38, -2, 0xe8dcc0);
  dog(F, 0.2, 0.36, 2.2, 0x5a4a3e, true);
}

function workshop4(F: Fr, o: ModelOpts) {
  const v = o.v, wood = v % 2 === 0, roofC = wood ? P4.glulam : P4.concrete, side = v % 2 ? 1 : -1;
  // le parvis, le socle
  F.box(0.98, 0.012, 0.98, 0, 0, 0, P4.concreteD);
  F.box(0.5, 0.004, 0.3, 0, 0.012, 0.34, P4.concrete);
  // les bureaux sur deux étages : béton blanc, bandeaux vitrés, brise-soleil de lattes de bois lamellé
  const G = F.sub(0, 0.012, -0.12);
  const HH = 0.64;
  G.box(0.7, HH, 0.42, 0, 0, 0, P4.concrete);
  for (const y of [0.04, 0.2, 0.36, 0.52]) {
    G.box(0.66, 0.11, 0.006, 0, y, 0.212, P4.glass, 0, true);
    G.box(0.006, 0.11, 0.38, side * 0.352, y, 0, P4.glass, 0, true);
    G.box(0.72, 0.014, 0.44, 0, y + 0.12, 0, P4.concreteD);
  }
  for (let k = 0; k < 14; k++) G.box(0.01, HH - 0.06, 0.02, -0.325 + k * 0.05, 0.03, 0.232, P4.glulam);
  // le grand toit en coque, inspiré du fale, ses côtes de bois sous l'avancée
  hullRoof(G, 0, HH, 0, 0.38, 0.3, 0.16, roofC, wood ? P4.glulamD : P4.concreteD);
  for (const [a, b] of stadium(0.38, 0.29, 3)) G.add(new THREE.BoxGeometry(0.012, 0.012, 0.1).translate(0, 0, -0.05), a, HH - 0.01, b, P4.glulamD, Math.atan2(a, b));
  const S = G.sub(0, HH, -0.1);
  for (const s of [-1, 1]) S.add(new THREE.BoxGeometry(0.16, 0.008, 0.08), s * 0.1, 0.13, 0, P4.solar, 0, false, 0, -0.3);
  // le bouquet de côtes dressées au pignon, et le grand motif de tapa sur le mur aveugle de l'autre pignon
  for (let k = 0; k < 5; k++) G.box(0.016, HH + 0.06 + (2 - Math.abs(k - 2)) * 0.07, 0.012, side * 0.38, 0, -0.12 + k * 0.06, P4.glulam);
  for (const y of [0.25, 0.5]) G.box(0.012, 0.012, 0.26, side * 0.38, y, 0, P4.glulamD);
  const T = G.sub(-side * 0.356, 0, 0, -side * Math.PI / 2);
  T.box(0.32, 0.5, 0.004, 0, 0.06, 0, P0.tapa);
  for (let k = 0; k < 5; k++) for (const [y, up] of [[0.12, true], [0.22, false], [0.34, true], [0.46, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.028, 3), -0.12 + k * 0.06, y, 0.004, (k + (up ? 0 : 1)) % 2 ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  for (const y of [0.28, 0.4]) T.box(0.3, 0.012, 0.005, 0, y, 0, P0.tapaBrown);
  // l'entrée : l'auvent de bois, la porte vitrée ; les vélos, la voiture, les palmiers en jardinières, les employés
  G.box(0.24, 0.012, 0.1, 0, 0.17, 0.26, P4.glulam);
  for (const s of [-1, 1]) G.box(0.01, 0.17, 0.01, s * 0.11, 0, 0.3, P4.steel);
  for (let k = 0; k < 3; k++) bike(F, -0.38 + k * 0.035, 0.3, [0x3e6aa8, 0xd8484a, 0xe0b04a][k], Math.PI / 2);
  car(F, 0.34, 0.3, Math.PI / 2, P3.paintBlue);
  for (const x of [-0.42, 0.42]) { F.cyl(0.04, 0.035, 0.05, 7, x, 0.012, -0.42, P4.concreteD); F.palm(x, -0.42, 0.6); }
  for (const x of [-0.2, 0.2]) { F.cyl(0.03, 0.025, 0.04, 7, x, 0.012, 0.44, P4.concreteD); bush(F, x, 0.44, 0.7, x < 0 ? 0xd8484a : 0xf4f0e8); }
  F.fig(-0.1, 0.36, cloth(4, v), Math.PI, false, 'idle', 0.016);
  F.fig(0.08, 0.32, cloth(4, v + 2), 0.4, false, 'idle', 0.016);
  F.fig(-0.24, 0.24, cloth(4, v + 1), 2.4, false, 'idle', 0.016);
  F.cyl(0.004, 0.006, 0.22, 4, -0.3, 0.012, 0.44, P4.steel); F.box(0.03, 0.01, 0.03, -0.3, 0.232, 0.44, LAMP, 0, true);
  // les bancs du parvis à l'ombre des palmiers, l'enfant qui attend sa mère, les plates-bandes
  bench(F, -0.42, 0.1, Math.PI / 2); bench(F, 0.42, 0.06, -Math.PI / 2);
  kid(F, -0.06, 0.4, cloth(4, 3), 0, 'idle');
  flowerBed(F.sub(0, 0.012, 0), 0.0, -0.44, 0.4, 0.06, 2900 + v, P4.concrete);
}

/** Étages de la tour de bureaux selon son rang dans la ligne d'horizon (ceux de la tour européenne) */
function workshop5(F: Fr, o: ModelOpts) {
  const v = o.v;
  // le parvis de nacre, le bassin et son anneau du compas d'étoiles
  F.box(0.96, 0.014, 0.9, 0, 0, 0.02, P5.shellD);
  F.box(0.86, 0.004, 0.2, 0, 0.014, 0.35, WATER);
  // la grande voûte ouverte : des arches de nacre tressée en file, des pannes qui les lient, le sol des ateliers dessous
  // (la tour-récif des maisons monte, l'atelier s'étale)
  const xs = [-0.36, -0.22, -0.08, 0.06, 0.2, 0.34], R = 0.3, cz = -0.1;
  for (const [k, x] of xs.entries()) F.add(new THREE.TorusGeometry(R, 0.014, 3, 10, Math.PI).rotateY(Math.PI / 2).scale(1, 1.25, 1), x, 0.014, cz, k % 2 ? P5.shell : P5.weave);
  for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI; F.rod(0.007, 0.74, 0, 0.014 + Math.sin(a) * R * 1.25, cz + Math.cos(a) * R, i % 2 ? P5.shellD : P5.weave); }
  // deux travées couvertes de verre perle, qui luisent ; les autres restent à jour
  for (const x of [-0.15, 0.13]) for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * Math.PI, a1 = ((i + 1) / 5) * Math.PI, g = new THREE.BufferGeometry();
    const P = (a: number, dx: number) => [dx, Math.sin(a) * R * 1.25 - 0.004, Math.cos(a) * R - 0.004 * Math.cos(a)];
    const q = [P(a0, -0.07), P(a1, -0.07), P(a1, 0.07), P(a0, -0.07), P(a1, 0.07), P(a0, 0.07)].flat();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
    F.add(g, x, 0.014, cz, P5.pearlGlass, 0, true);
  }
  F.add(new THREE.TorusGeometry(0.32, 0.005, 3, 12, Math.PI).rotateY(Math.PI / 2).scale(1, 1.25, 1), 0.41, 0.014, cz, P5.neon, 0, 'neon');
  // sous la voûte : les établis allumés, la coque qu'on tresse, les artisans
  for (const x of [-0.28, 0.26]) { F.box(0.14, 0.05, 0.06, x, 0.014, -0.28, P5.shell); F.box(0.12, 0.006, 0.05, x, 0.064, -0.28, P5.pearlGlass, 0, true); }
  F.add(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8).rotateZ(Math.PI / 2).scale(1, 0.7, 1), -0.02, 0.2, cz, P5.weave);
  for (const s of [-1, 1]) F.add(new THREE.ConeGeometry(0.05, 0.12, 8).rotateZ(-s * Math.PI / 2).scale(1, 0.7, 1), -0.02 + s * 0.27, 0.2, cz, P5.weave);
  F.fig(-0.2, -0.02, cloth(5, v), Math.PI * 0.8, false, 'cheer', 0.014);
  F.fig(0.18, 0.0, cloth(5, v + 2), -0.4, false, 'idle', 0.014);
  F.fig(0.26, -0.2, cloth(5, v + 1), Math.PI, false, 'cheer', 0.014);
  // la grue de nacre qui tient la coque en l'air pendant qu'on la tresse : son mât, sa flèche, ses câbles
  strut(F, [0.44, 0.014, -0.42], [0.44, 0.7, -0.42], 0.016, P5.shellD, 6);
  strut(F, [0.44, 0.68, -0.42], [-0.02, 0.62, cz], 0.01, P5.shell);
  for (const s of [-1, 1]) F.box(0.003, 0.38, 0.003, -0.02 + s * 0.16, 0.24, cz, P5.neon, 0, 'neon');
  F.add(new THREE.OctahedronGeometry(0.018, 0), 0.44, 0.73, -0.42, P5.neon2, 0, 'neon');
  solarSail(F, -0.44, 0.014, -0.42, 0.4, v * 0.7 + 0.4);
  // le parvis : bancs courbes, palmiers, passants, coraux et lanternes de coquillage
  for (const s of [-1, 1]) { F.box(0.14, 0.03, 0.05, s * 0.3, 0.014, 0.2, P5.shell); F.palm(s * 0.46, 0.06, 0.55); }
  F.fig(0.06, 0.24, cloth(5, v + 3), 0.4, false, 'idle', 0.014);
  coralGarden(F.sub(0, 0.018, 0), -0.3, 0.37, 0.06, 3000 + v, 7);
  coralGarden(F.sub(0, 0.018, 0), 0.32, 0.38, 0.06, 3001 + v, 7);
  for (const s of [-1, 1]) shellLamp(F.sub(0, 0.014, 0), s * 0.44, 0.24, 0.22);
}

// ---------- Le champ ----------

function farm0(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 2800 + v;
  K.workGround(F.p, seed, [[0.25, 0.25, 0.12]], { patches: 5, ferns: 3, pebbles: 3, tint: 0x8a6a4a });
  // les buttes d'ignames en rangs, chacune avec sa perche où grimpe la liane
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = -0.33 + i * 0.16 + (j % 2) * 0.04, z = -0.34 + j * 0.16, h = 0.18 + hash2(i, j, seed) * 0.06;
    F.sphere(0.055, x, 0, z, 0x7a5a3a, 0.5);
    F.cyl(0.004, 0.005, h, 3, x, 0.01, z, P0.postD);
    for (let k = 0; k < 3; k++) F.sphere(0.018, x + Math.cos(k * 2.1) * 0.012, 0.05 + k * h * 0.28, z + Math.sin(k * 2.1) * 0.012, k % 2 ? LEAF : 0x4f8a3e, 0.8);
  }
  // les bananiers au bord du jardin
  banana(F, -0.42, 0.2, 0.22, 0.3); banana(F, 0.42, -0.42, 0.2, 1.1);
  // le petit abri de palmes où l'on garde les paniers d'ignames, la récolte en tas
  const G = F.sub(0.26, 0, 0.26);
  for (const [a, b] of [[-0.06, -0.05], [0.06, -0.05], [-0.06, 0.05], [0.06, 0.05]]) G.cyl(0.005, 0.006, 0.13, 4, a, 0, b, P0.postD);
  fareRoof(G, 0, 0.13, 0, 0.06, 0.09, 0.1, { ridge: false, segs: 3 });
  K.wickerBasket(F.p, ...F.at(0.24, 0.26), 0x8a5a3a, 0.7);
  for (let k = 0; k < 5; k++) F.add(new THREE.IcosahedronGeometry(0.016, 0).scale(1.8, 0.8, 0.8), 0.04 + (k % 3) * 0.035, 0.01 + Math.floor(k / 3) * 0.014, 0.38, 0x8a5a3a, k);
  // la jardinière au bâton à fouir, l'enfant qui porte le panier
  F.fig(-0.12, 0.2, cloth(0, v), 0.3, false, 'cheer');
  F.add(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 3).rotateZ(0.4), -0.08, 0.06, 0.22, P0.post);
  F.fig(0.08, 0.26, cloth(0, v + 2), -0.8, false);
  if (v % 2) F.palm(-0.44, -0.44, 0.55);
  // la truie noire et ses petits qui retournent la terre au bord du jardin, les poules, les calebasses d'eau
  pig(F, -0.28, 0.38, 0.4); pig(F, -0.2, 0.44, -0.6, 0x7a5444);
  hen(F, 0.36, 0.02, 1.2); hen(F, 0.42, 0.08, -0.4, 0xe8dcc0);
  gourds(F, 0.4, 0.42, 3, seed);
}

/** Une diguette de terre autour d'un bassin (x de u - wd/2 à u + wd/2) */
function dike(F: Fr, u: number, v: number, w: number, wd: number, d: number, c = 0x7a6a4a) {
  F.box(wd + 0.03, 0.025, 0.015, u, v, w - d / 2 - 0.008, c); F.box(wd + 0.03, 0.025, 0.015, u, v, w + d / 2 + 0.008, c);
  F.box(0.015, 0.025, d, u - wd / 2 - 0.008, v, w, c); F.box(0.015, 0.025, d, u + wd / 2 + 0.008, v, w, c);
}

/** Le canal d'irrigation bordé de pierres, le long de z, de w0 à w1 */
function channel(F: Fr, u: number, v: number, w0: number, w1: number) {
  const L = Math.abs(w1 - w0), w = (w0 + w1) / 2;
  F.box(0.05, 0.012, L, u, v, w, 0x5a4a3a);
  F.box(0.03, 0.004, L, u, v + 0.012, w, WATER);
  for (let i = 0; i < Math.round(L / 0.075); i++) for (const s of [-1, 1]) F.box(0.016, 0.018, 0.05, u + s * 0.026, v, Math.min(w0, w1) + 0.03 + i * 0.075, (i + s) % 2 ? P0.basalt : P0.basaltL, hash2(i, s, 7) * 0.3);
}

/**
 * Un bassin de taros des grandes tarodières : la boue, l'eau qui brille, les taros en rangs moins serrés que le carré de
 * taros du kit (assez légers pour en mettre trois sur une case), quelques feuilles plus claires
 */
function paddy(F: Fr, u: number, v: number, w: number, wd: number, d: number, seed: number) {
  F.box(wd, 0.012, d, u, v, w, 0x4a3e30);
  F.box(wd - 0.02, 0.002, d - 0.02, u, v + 0.012, w, WATER);
  const nx = Math.max(2, Math.round(wd / 0.085)), nz = Math.max(1, Math.round(d / 0.085));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = u - wd / 2 + ((i + 0.5) * wd) / nx + ((j % 2) - 0.5) * 0.02, z = w - d / 2 + ((j + 0.5) * d) / nz, h = 0.045 + hash2(i, j, seed) * 0.035;
    F.cyl(0.003, 0.003, h, 3, x, v + 0.01, z, 0x6a8a4a);
    F.add(new THREE.ConeGeometry(0.032, 0.02, 4).rotateX(0.5), x, v + 0.01 + h, z, (i + j) % 3 ? TARO : 0x6aa04a, hash2(i, j + 7, seed) * 6);
  }
}

function farm1(F: Fr, o: ModelOpts) {
  // reprise des rizières des Jadéens (aField) : bassins à diguettes, rangs de pousses, cabane de garde sur pilotis ; ici
  // des taros dans la boue noyée, un canal bordé de basalte et un grenier de palmes
  const v = o.v, seed = 2900 + v, n = 2 + (v % 2), W = 0.66, D = 0.7;
  F.box(0.96, 0.01, 0.96, 0, 0, 0, 0x8a7a5a);
  for (let i = 0; i < n; i++) {
    const z = -D / 2 + (D / n) * (i + 0.5) - 0.08, d = D / n - 0.06;
    dike(F, -0.08, 0.01, z, W, d);
    paddy(F, -0.08, 0.01, z, W, d, seed + i);
  }
  channel(F, 0.36, 0.01, -0.46, 0.3);
  for (let i = 0; i < n; i++) F.box(0.06, 0.004, 0.02, 0.29, 0.02, -D / 2 + (D / n) * (i + 0.5) - 0.08, WATER);
  // le tarodier dans l'eau jusqu'aux genoux, celui qui rapporte la récolte au bout de sa perche
  F.fig(-0.2, -0.1, cloth(1, v), 0.4, false, 'cheer');
  F.fig(0.2, 0.38, cloth(1, v + 2), -1.4, false);
  F.rod(0.004, 0.18, 0.2, 0.1, 0.38, P0.post, 0.2);
  for (const s of [-1, 1]) K.wickerBasket(F.p, ...F.at(0.2 + s * 0.08, 0.36), TARO, 0.5);
  // le grenier sur pilotis (ou l'abri de palmes), le bananier, la pirogue du canal
  if (v % 2 === 0) granary(F, 0.36, 0.38, P0.thatchD);
  else { banana(F, 0.38, 0.4, 0.2, 0.7); umu(F, -0.38, 0.4); }
  banana(F, -0.44, 0.42, 0.18, 1.6);
  F.palm(0.44, -0.44, 0.6);
  // les poules sur la diguette, le chien qui garde la récolte, les calebasses d'eau des tarodiers
  hen(F, -0.1, 0.32, 0.4); hen(F, -0.04, 0.36, -1.8, 0xe8dcc0);
  dog(F, -0.26, 0.32, 0.3, 0xc8a070, true);
  gourds(F, 0.02, 0.43, 3, seed);
}

function farm2(F: Fr, o: ModelOpts) {
  // les jardins en terrasses du pā : trois terrasses de terre plantées de patates douces, le bassin de taros en bas,
  // le cellier enterré à petit pignon, le grenier sur poteau, la palissade derrière
  const v = o.v, seed = 3000 + v;
  F.box(0.96, 0.01, 0.96, 0, 0, 0, 0x8a7a5a);
  palisade(F, [[-0.47, -0.47], [0.47, -0.47]], 0.13, 0.078, 5);
  const levels = [0.11, 0.06];
  levels.forEach((h, k) => {
    const z = -0.32 + k * 0.22;
    terrace(F, -0.08, z, 0.72, 0.2, h, seed + k, false);
    kumara(F.sub(0, h + 0.008, 0), -0.08, z, 6, 2, seed + k);
  });
  paddy(F, -0.14, 0.012, 0.2, 0.4, 0.15, seed);
  dike(F, -0.14, 0.012, 0.2, 0.4, 0.15, 0x6a5a44);
  // le cellier des patates douces : le petit pignon sur sa fosse, sa porte basse
  whare(F, 0.34, 0.38, { wd: 0.14, d: 0.12, h: 0.02, eyes: false, roof: PA.reedD });
  pataka(F, 0.38, -0.32, -0.4, 0.7);
  // les jardiniers au bâton à fouir, la porteuse de paniers, le tas de patates douces
  F.fig(-0.26, -0.3, cloth(2, v + 1), 0.6, false, 'cheer', 0.118);
  F.fig(0.06, -0.1, cloth(2, v + 3), -0.4, false, 'cheer', 0.068);
  F.fig(0.1, 0.38, cloth(2, v), Math.PI, false);
  K.wickerBasket(F.p, ...F.at(0.18, 0.42), 0x7a5a6a, 0.55);
  for (let k = 0; k < 4; k++) F.add(new THREE.IcosahedronGeometry(0.014, 0).scale(1.4, 0.9, 0.9), -0.4 + (k % 3) * 0.03, 0.014, 0.42 + Math.floor(k / 3) * 0.03, 0x8a4a5a, k);
  banana(F, -0.44, 0.42, 0.18, 0.4);
}

function farm3(F: Fr, o: ModelOpts) {
  const v = o.v, paint = [P3.paintGreen, P3.paintBlue][v % 2], seed = 3100 + v;
  K.workGround(F.p, seed, [[0, -0.1, 0.3]], { patches: 4, pebbles: 2, tint: 0xb8a070 });
  // le séchoir : la table de lattes sur ses poteaux, la coprah étalée, le toit de tôle peinte qui roule sur ses rails
  const T = F.sub(-0.04, 0, -0.1);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) for (const z of [-0.12, 0.12]) T.box(0.016, 0.12, 0.016, x, 0, z, P0.postD);
  T.box(0.66, 0.012, 0.28, 0, 0.12, 0, P0.post);
  for (let i = 0; i < 20; i++) { const x = -0.3 + (i % 10) * 0.066, z = i < 10 ? -0.06 : 0.06; T.add(new THREE.SphereGeometry(0.018, 5, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2, 0.5, 1), x, 0.132, z + (i % 2) * 0.02, i % 3 ? P3.copra : 0xf0ead8); }
  for (const z of [-0.15, 0.15]) T.box(1.0, 0.01, 0.012, 0.16, 0.13, z, P3.iron);
  // (le toit est roulé à moitié : la coprah sèche au soleil, il revient sur elle à la pluie)
  const R = T.sub(0.34, 0.16, 0);
  for (const s of [-1, 1]) R.add(new THREE.BoxGeometry(0.36, 0.008, 0.18).translate(0, 0, s * 0.09), 0, 0.06, 0, paint, 0, false, 0, 0);
  for (const s of [-1, 1]) { R.add(new THREE.BoxGeometry(0.37, 0.008, 0.18).translate(0, 0, s * 0.085), 0, 0.03, 0, paint, 0, false, 0, -s * 0.35); }
  // les nervures de la tôle, les joints, la rouille, le faîtage du toit roulant
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 6; k++) R.add(new THREE.BoxGeometry(0.006, 0.006, 0.18).translate(-0.18 + k * 0.06, 0.006, s * 0.085), 0, 0.03, 0, dark(paint, k % 2 ? 0.86 : 0.92), 0, false, 0, -s * 0.35);
    R.add(new THREE.BoxGeometry(0.37, 0.006, 0.006).translate(0, 0.006, s * 0.09), 0, 0.03, 0, dark(paint, 0.78), 0, false, 0, -s * 0.35);
    for (let k = 0; k < 2; k++) R.add(new THREE.BoxGeometry(0.024, 0.004, 0.1).translate(-0.1 + k * 0.17, 0.007, s * 0.12), 0, 0.03, 0, P3.ironRust, 0, false, 0, -s * 0.35);
  }
  R.rod(0.01, 0.38, 0, 0.065, 0, dark(paint, 0.7));
  for (const x of [-0.17, 0.17]) for (const s of [-1, 1]) R.box(0.012, 0.03, 0.012, x, -0.03, s * 0.15, P3.iron);
  // le fumoir de chaux sous la table (le foyer), sa fumée
  T.box(0.12, 0.06, 0.08, -0.2, 0, 0, P3.lime); T.box(0.04, 0.03, 0.004, -0.2, 0, 0.041, 0xff8a2a, 0, true);
  F.smoke(-0.24, 0.18, -0.1, 1);
  // la cour : sacs de coprah et leur balance, la charrette, les ouvriers qui fendent les noix, les cocotiers
  for (let k = 0; k < 5; k++) F.sphere(0.035, -0.32 + (k % 3) * 0.07, 0.02 + Math.floor(k / 3) * 0.045, 0.3, P3.copra, 0.75);
  F.cyl(0.004, 0.004, 0.16, 3, -0.1, 0, 0.34, P3.iron); F.box(0.08, 0.004, 0.004, -0.1, 0.16, 0.34, P3.iron); F.box(0.04, 0.004, 0.04, -0.13, 0.1, 0.34, P3.iron);
  F.box(0.14, 0.05, 0.1, 0.28, 0.05, 0.32, P0.post);
  for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 8).rotateX(Math.PI / 2), 0.28, 0.045, 0.32 + s * 0.06, P0.postD);
  F.rod(0.006, 0.16, 0.42, 0.05, 0.32, P0.post);
  cocos(F, 0.1, 0.42, 7);
  F.fig(0.06, 0.28, cloth(3, v), Math.PI * 0.8, false, 'cheer');
  F.fig(-0.2, 0.42, cloth(3, v + 2), 0.4, true);
  // le magasin à coprah, où l'on garde les sacs avant le bateau : sur pilotis bas contre l'humidité, murs de planches
  // chaulées, toit de tôle peinte, la porte coulissante, l'escalier, la lampe, la bascule devant
  const M = F.sub(0.2, 0, -0.36);
  for (const x of [-0.2, 0, 0.2]) for (const z of [-0.09, 0.09]) M.box(0.025, 0.06, 0.025, x, 0, z, P0.postD);
  M.box(0.44, 0.012, 0.22, 0, 0.06, 0, P0.post);
  M.box(0.42, 0.18, 0.2, 0, 0.072, 0, P3.lime);
  for (let k = 0; k < 6; k++) M.box(0.004, 0.18, 0.004, -0.2 + k * 0.08, 0.072, 0.101, P3.limeD);
  M.box(0.1, 0.13, 0.006, 0.06, 0.072, 0.102, paint);
  M.box(0.12, 0.006, 0.01, 0.07, 0.205, 0.104, P3.iron);
  M.box(0.04, 0.04, 0.006, -0.12, 0.15, 0.102, P3.win, 0, true);
  ironRoof(M.sub(0, 0.252, 0), 0.32, 0.13, 0.13, paint);
  for (let k = 0; k < 3; k++) M.box(0.08, 0.012, 0.03, 0.06, k * 0.02, 0.13 + (2 - k) * 0.03, P0.post);
  M.box(0.02, 0.025, 0.02, -0.04, 0.2, 0.11, LAMP, 0, true);
  // la bascule : son plateau, sa colonne, le fléau ; les sacs qui attendent
  M.box(0.08, 0.012, 0.08, -0.12, 0, 0.18, P3.iron); M.box(0.012, 0.16, 0.012, -0.16, 0, 0.18, P3.iron); M.box(0.08, 0.006, 0.006, -0.13, 0.16, 0.18, P3.iron);
  for (let k = 0; k < 3; k++) M.sphere(0.03, -0.12 + (k - 1) * 0.02, 0.03 + k * 0.03, 0.18, P3.copra, 0.75);
  // le tas de bourres et de coques fendues, la hache, le billot
  for (let k = 0; k < 4; k++) F.add(new THREE.IcosahedronGeometry(0.018, 0).scale(1.3, 0.6, 0.9), -0.42 + (k % 4) * 0.03, 0.01 + Math.floor(k / 4) * 0.012, 0.3 - (k % 3) * 0.025, k % 2 ? COCO : 0x9a7a4a, k);
  F.cyl(0.03, 0.032, 0.05, 7, -0.28, 0, 0.18, P0.postD);
  F.rod(0.004, 0.06, -0.28, 0.07, 0.18, P0.post);
  // la clôture de piquets chaulés du côté de la route, la lampe tempête à l'angle
  for (let k = 0; k < 9; k++) F.box(0.01, 0.06, 0.01, -0.44 + k * 0.11, 0, 0.47, P3.lime);
  for (const y of [0.02, 0.045]) F.box(0.9, 0.006, 0.006, 0, y, 0.47, P3.limeD);
  F.cyl(0.004, 0.005, 0.18, 4, 0.45, 0, 0.47, P0.postD); F.box(0.02, 0.025, 0.02, 0.45, 0.18, 0.47, LAMP, 0, true);
  // le contremaître et son carnet
  F.fig(0.2, 0.14, cloth(3, v + 1), -0.6, false, 'idle');
  bush(F, -0.12, -0.44, 0.6); bush(F, 0.1, -0.44, 0.5, 0xd8484a);
  dog(F, 0.36, 0.2, -2.4, 0x5a4a3e, true);
  hen(F, -0.42, 0.4, 0.4); hen(F, -0.36, 0.43, -2, 0xe8dcc0);
  F.palm(-0.44, -0.42, 0.62);
  F.palm(0.45, 0.1, 0.55);
  if (v % 2) F.palm(-0.44, 0.1, 0.5);
}

// ---------- Le point d'eau ----------

function well0(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 3200 + v;
  sand(F, seed, 3, 0.4);
  // la source : un creux d'eau claire entre les pierres de basalte moussues, les fougères
  F.add(new THREE.CircleGeometry(0.17, 9).rotateX(-Math.PI / 2).scale(1.3, 1, 1), 0, 0.006, -0.06, 0x4a6a6a);
  F.add(new THREE.CircleGeometry(0.15, 9).rotateX(-Math.PI / 2).scale(1.3, 1, 1), 0, 0.01, -0.06, WATER);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2, r = 0.17 + hash2(i, 1, seed) * 0.03; F.add(new THREE.DodecahedronGeometry(0.03 + hash2(i, 2, seed) * 0.02, 0).scale(1, 0.6, 1), Math.cos(a) * r * 1.3, 0.01, Math.sin(a) * r - 0.06, i % 3 ? P0.basalt : 0x4f6a3e, i); }
  for (const [x, z] of [[-0.3, -0.24], [0.3, -0.28], [-0.12, -0.3]]) for (let k = 0; k < 4; k++) F.add(new THREE.ConeGeometry(0.012, 0.1, 3).translate(0, 0.05, 0).rotateZ(0.5), x, 0, z, 0x4f8a3e, k * 1.6);
  // au fond, l'eau qui sourd entre deux blocs, guidée par une demi-tige de bambou ; les pierres plates pour s'approcher
  for (const s of [-1, 1]) F.add(new THREE.DodecahedronGeometry(0.06, 0).scale(1, 1.2, 0.8), s * 0.06, 0.04, -0.27, P0.basalt, s);
  F.add(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 5).rotateX(Math.PI / 2 - 0.35), 0, 0.09, -0.21, P0.bamboo);
  F.box(0.01, 0.06, 0.01, 0, 0.02, -0.16, WATER);
  for (let k = 0; k < 3; k++) F.add(new THREE.CylinderGeometry(0.04, 0.045, 0.014, 6), -0.06 + k * 0.03, 0.004, 0.14 + k * 0.08, P0.basaltL, k);
  // la natte de palmes tressées où l'on pose calebasses et noix
  F.box(0.14, 0.004, 0.1, -0.22, 0, 0.3, P1.mat, 0.3);
  cocos(F, -0.24, 0.3, 4);
  // les calebasses et les bambous à eau, la femme qui puise à genoux, l'enfant qui attend
  for (let k = 0; k < 3; k++) gourd(F, 0.18 + k * 0.05, 0.16 + (k % 2) * 0.03);
  for (let k = 0; k < 3; k++) F.add(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5).translate(0, 0.1, 0), -0.28 + k * 0.025, 0, 0.18, P0.bamboo, 0, false, 0.2 + k * 0.05);
  F.fig(0.0, 0.14, cloth(0, v), Math.PI, true);
  F.fig(0.14, 0.3, cloth(0, v + 2), Math.PI * 0.8, false);
  F.palm(-0.38, 0.32, 0.55);
  if (v % 2) F.palm(0.42, -0.4, 0.5); else banana(F, 0.4, -0.38, 0.18);
  bush(F, 0.38, 0.38, 0.7, 0xf4f0e8);
  // le cochon qui vient boire, les poules, le chien couché, les nattes roulées à l'ombre
  pig(F, 0.38, 0.1, 2.8);
  hen(F, -0.04, 0.42, 0.6); hen(F, 0.04, 0.44, -1.4, 0xe8dcc0);
  dog(F, 0.3, -0.12, 2.2, 0xc8a070, true);
  rolledMats(F, -0.38, 0.08, Math.PI / 2, 3);
  // le bambou qui amène l'eau d'en haut, posé sur des fourches de plus en plus hautes vers la colline, et le poteau gardien
  const pts: V3[] = [[0, 0.12, -0.24], [0.12, 0.2, -0.34], [0.24, 0.28, -0.42], [0.36, 0.36, -0.46]];
  for (let i = 1; i < pts.length; i++) {
    const [x, y, z] = pts[i];
    for (const s of [-1, 1]) strut(F, [x, 0, z], [x + s * 0.02, y, z], 0.007, P0.postD);
  }
  for (let i = 0; i + 1 < pts.length; i++) strut(F, pts[i], pts[i + 1], 0.011, P0.bamboo, 5);
  carvedPost(F, -0.3, -0.3, 0.42, 0.018);
}

function well1(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 3300 + v;
  sand(F, seed, 3, 0.4);
  // le mur de basalte d'où sort la source, la gouttière de bambou, le bassin dallé sur sa plateforme
  paepae(F, 0, 0.0, 0.62, 0.44, 0.04, seed, P1.coralD, false);
  F.box(0.5, 0.2, 0.08, 0, 0, -0.28, P0.basalt);
  for (let i = 0; i < 6; i++) F.box(0.075, 0.04, 0.006, -0.19 + i * 0.076, 0.04 + (i % 2) * 0.08, -0.239, P0.basaltL);
  F.box(0.52, 0.02, 0.1, 0, 0.2, -0.28, P0.basaltL);
  F.box(0.3, 0.04, 0.18, 0, 0.04, -0.12, P0.basaltL);
  F.box(0.27, 0.004, 0.15, 0, 0.078, -0.12, WATER);
  F.add(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 5).rotateX(Math.PI / 2 - 0.25), 0, 0.15, -0.2, P0.bamboo);
  F.box(0.012, 0.06, 0.012, 0, 0.08, -0.13, WATER);
  // le trop-plein qui file vers les jardins
  F.box(0.04, 0.008, 0.3, 0.2, 0.04, 0.12, WATER);
  for (const s of [-1, 1]) F.box(0.01, 0.02, 0.3, 0.2 + s * 0.025, 0.04, 0.12, P0.basaltL);
  // le poteau sculpté gardien et sa frise de tapa ; les gens qui puisent, les calebasses
  carvedPost(F, -0.27, -0.14, 0.24, 0.012);
  tapa(F, 0, 0.18, -0.239, 0.36, 0.024);
  F.fig(-0.08, 0.0, cloth(1, v), Math.PI, true, 'idle', 0.04);
  F.fig(0.1, 0.04, cloth(1, v + 2), Math.PI * 0.9, false, 'idle', 0.04);
  F.fig(-0.1, 0.34, cloth(1, v + 3), Math.PI, false);
  for (let k = 0; k < 3; k++) gourd(F.sub(0, 0.04, 0), -0.2 + k * 0.04, 0.1);
  // les abords : taros nourris par le trop-plein, fougères, palmier, tiaré
  taroPatch(F, 0.3, 0.36, 0.2, 0.12, seed);
  for (const [x, z] of [[-0.36, -0.36], [0.42, -0.08]]) for (let k = 0; k < 4; k++) F.add(new THREE.ConeGeometry(0.012, 0.1, 3).translate(0, 0.05, 0).rotateZ(0.5), x, 0, z, 0x4f8a3e, k * 1.6);
  F.palm(-0.42, 0.3, 0.55);
  bush(F, 0.42, -0.1, 0.7, 0xf4f0e8);
  // le petit abri de palmes au coin du bassin, où l'on pose les calebasses à l'ombre ; ses deux poteaux
  const A = F.sub(0.38, 0, -0.3);
  for (const [a, b] of [[-0.05, -0.04], [0.05, -0.04], [-0.05, 0.04], [0.05, 0.04]]) A.cyl(0.005, 0.006, 0.13, 4, a, 0, b, P0.post);
  fareRoof(A, 0, 0.13, 0, 0.06, 0.09, 0.1, { segs: 3 });
  A.box(0.1, 0.004, 0.08, 0, 0.05, 0, P0.bamboo);
  for (let k = 0; k < 3; k++) gourd(A.sub(0, 0.054, 0), -0.03 + k * 0.03, 0, k % 2 ? COCO : 0xc8a060);
  // la pierre plate où l'on lave, l'étoffe qui sèche dessus ; le chemin de dalles ; les bananiers derrière le mur
  F.box(0.12, 0.03, 0.08, -0.34, 0, 0.12, P0.basaltL, 0.3);
  F.box(0.08, 0.004, 0.06, -0.34, 0.03, 0.12, P0.tapa, 0.3);
  for (let k = 0; k < 4; k++) F.add(new THREE.CylinderGeometry(0.03, 0.034, 0.01, 6), -0.02 + (k % 2) * 0.03, 0, 0.26 + k * 0.06, P0.basaltL, k);
  banana(F, -0.18, -0.42, 0.22, 0.2); banana(F, 0.16, -0.42, 0.2, 1.3);
  for (let k = 0; k < 6; k++) F.sphere(0.02, -0.24 + k * 0.1, 0.205, -0.28, k % 2 ? 0x4f7a3a : 0x5f8a42, 0.6);
  // le linge qu'on a lavé, sur une corde au bout du chemin ; le porteur et ses calebasses à la palanche
  clothesLine(F, -0.28, 0.44, 0, 0.28, [P0.tapa, 0xd8484a, 0xf4f0e8, P0.tapaBrown]);
  F.fig(0.06, 0.3, cloth(1, v + 1), 0.2, false);
  F.box(0.004, 0.004, 0.16, 0.06, 0.1, 0.3, P0.bamboo, Math.PI / 2);
  for (const s of [-1, 1]) gourd(F.sub(0, 0.04, 0), 0.06 + s * 0.075, 0.3, COCO);
  // les pierres posées en gué sur le trop-plein, le muret de pierres sèches du côté du jardin
  for (let k = 0; k < 3; k++) F.cyl(0.018, 0.02, 0.05, 6, 0.2, 0, 0.0 + k * 0.1, P0.basaltL);
  for (let k = 0; k < 12; k++) F.add(new THREE.IcosahedronGeometry(0.022, 0).scale(1.3, 0.7, 1), 0.46, 0.012 + Math.floor(k / 6) * 0.018, -0.04 + (k % 6) * 0.06, P0.basalt, k);
  F.palm(0.44, 0.44, 0.5);
  // la poule qui gratte au bout du chemin, le chien couché à l'ombre du mur
  hen(F, 0.1, 0.44, 0.8);
  dog(F, -0.42, -0.04, 0.3, 0x5a4a3e, true);
}

function well2(F: Fr, o: ModelOpts) {
  // la citerne du pā : la cuve ronde de pierre sur la terrasse de terre, sous un abri à pignon ouvert, la palissade derrière
  const v = o.v, seed = 3400 + v;
  sand(F, seed, 3, 0.42);
  terrace(F, 0, -0.06, 0.66, 0.6, 0.04, seed);
  palisade(F, [[-0.47, 0.1], [-0.47, -0.47], [0.47, -0.47], [0.47, 0.1]], 0.13, 0.055, 6);
  const G = F.sub(0, 0.048, -0.1);
  G.cyl(0.15, 0.16, 0.1, 10, 0, 0, 0, P0.basaltL);
  for (const y of [0.03, 0.065]) G.cyl(0.162, 0.162, 0.006, 10, 0, y, 0, P0.basalt);
  G.cyl(0.17, 0.17, 0.018, 10, 0, 0.1, 0, P1.carvedD);
  G.cyl(0.13, 0.13, 0.004, 10, 0, 0.104, 0, WATER);
  whare(G, 0, 0, { wd: 0.44, d: 0.4, h: 0.22, open: true });
  // la perche à balancier et son seau de bois, la corde de fibre ; le chéneau de bambou qui amène la pluie
  G.box(0.02, 0.18, 0.02, 0.26, 0, 0.12, P0.postD);
  G.add(new THREE.BoxGeometry(0.4, 0.012, 0.012), 0.16, 0.19, 0.12, P0.post, -0.6, false, 0.25);
  G.box(0.003, 0.1, 0.003, 0.0, 0.12, 0.0, P0.sennit);
  G.cyl(0.02, 0.016, 0.03, 6, 0.0, 0.11, 0.0, P1.carved);
  F.add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 5).rotateZ(Math.PI / 2 - 0.15), -0.3, 0.24, -0.1, P0.bamboo);
  // l'étagère des calebasses, les porteurs d'eau à la palanche, les marches, l'arbre en fleurs, les patates douces
  F.box(0.2, 0.006, 0.05, -0.28, 0.14, 0.12, P0.post); for (const x of [-0.37, -0.19]) F.box(0.01, 0.14, 0.01, x, 0.048, 0.12, P0.postD);
  for (let k = 0; k < 4; k++) gourd(F.sub(0, 0.146, 0), -0.35 + k * 0.045, 0.12, k % 2 ? 0xc8a060 : COCO);
  F.fig(0.12, 0.16, cloth(2, v), Math.PI, false, 'idle', 0.048);
  F.fig(-0.16, 0.2, cloth(2, v + 2), 0.6, false, 'idle', 0.048);
  F.fig(0.2, 0.42, cloth(2, v + 1), -1.4, false);
  F.rod(0.004, 0.2, 0.2, 0.11, 0.42, P0.post, Math.PI / 2 - 1.4);
  redTree(F, 0.4, 0.36, 0.7);
  kumara(F, -0.3, 0.4, 3, 1, seed);
  // le cochon et les poules au pied de la terrasse, le chien couché près des calebasses
  pig(F, 0.02, 0.38, 0.4);
  hen(F, 0.4, 0.2, 1.2); hen(F, 0.42, 0.27, -0.6, 0xe8dcc0);
  dog(F, -0.42, 0.22, 0.4, 0xc8a070, true);
}

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  switch (kind) {
    case 'temple': if (age < 1) return false; [temple1, temple2, temple3, temple4, temple5][age - 1](F, o); return true;
    case 'workshop': [workshop0, workshop1, workshop2, workshop3, workshop4, workshop5][age](F, o); return true;
    case 'farm': if (age > 3) return false; [farm0, farm1, farm2, farm3][age](F, o); return true;
    case 'well': if (age > 2) return false; [well0, well1, well2][age](F, o); return true;
  }
  void size;
  return false;
}
