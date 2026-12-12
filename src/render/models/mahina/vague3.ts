import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { COCO, Fr, K, LAMP, P0, P1, P2, P3, P4, P5, WATER, bush, carvedPost, cloth, cocos, dark, drum, fareBody, fareRoof, hullRoof, ironRoof, nacreShell, paepae, sand, shell, solarSail, stadium, stilts, tapa, tapaFrame, taroPatch, torch, umu, vaa } from './kit';
import { PA, doubleCanoe as paCanoe, palisade, pataka, whare } from './pa';
import { bike, breadfruit, canoeOnTrestles, clothesLine, coralGarden, dog, fishNet, flowerBed, gourds as ipu, hen, kid, pig, rolledMats, shellLamp, surfboards } from './vie';

/**
 * Vague 3 des Mahina : les passages d'âge et les monuments. Le lieu de soins (du camp du guérisseur à la clinique des
 * cités-récifs, sauf le Moderne, recoloré), l'école aux six âges (du cercle des anciens sous le grand arbre à l'école des
 * navigateurs et son compas d'étoiles, jusqu'au campus nacré), la résidence du grand chef qu'on garde à travers les âges
 * (palais du roi, puis musée des voyages), la râperie de coco et l'huilerie de coprah. Toutes en 2 × 2 : origine au centre
 * du lot, façade vers +z, le lot va de -1 à 1. Paires et noms : `src/civ-mahina/vague3.ts`
 */

const SKIN = 0x8e5e40, SOIL = 0x5a4632, OIL = 0xd8b04a;

// ---------- Petites pièces de la vague ----------

/** Cordyline (ti), la plante des jardins de remèdes : tige fine, touffe de feuilles pourpres ou vertes */
function ti(F: Fr, u: number, w: number, h = 0.14, red = true) {
  F.cyl(0.004, 0.005, h, 3, u, 0, w, P0.postD);
  const c = red ? 0x6e2c3a : 0x4f8a3e;
  F.add(new THREE.ConeGeometry(0.03, 0.06, 5), u, h - 0.01, w, c);
  F.add(new THREE.ConeGeometry(0.024, 0.04, 5).rotateX(Math.PI), u, h - 0.012, w, dark(c, 0.8));
}

/** Carré de plantes qui soignent : bordure de pierres, terre sombre, cordylines, noni à fruits pâles, touffes d'herbes */
function herbBed(F: Fr, u: number, w: number, wd: number, d: number, seed: number, edge = P0.basalt) {
  F.box(wd, 0.025, d, u, 0, w, edge);
  F.box(wd - 0.03, 0.006, d - 0.03, u, 0.025, w, SOIL);
  const nx = Math.max(2, Math.round(wd / 0.1)), nz = Math.max(1, Math.round(d / 0.1));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = u - wd / 2 + ((i + 0.5) * wd) / nx, z = w - d / 2 + ((j + 0.5) * d) / nz, k = (i + j * 2 + seed) % 4;
    const G = F.sub(0, 0.03, 0);
    if (k === 0) ti(G, x, z, 0.1 + hash2(i, j, seed) * 0.05, (i + j) % 2 === 0);
    else if (k === 1) { G.sphere(0.03, x, 0.02, z, 0x4f8a3e, 0.8); G.sphere(0.01, x + 0.02, 0.035, z + 0.01, 0xd8d27a); }
    else G.add(new THREE.ConeGeometry(0.022, 0.04, 4), x, 0.02, z, k === 2 ? 0x6fa35a : 0x8fbf6a, i + j);
  }
}

/** Un malade allongé sur sa natte, sous une étoffe de tapa (couché le long de l'axe local x, tourné de ry) */
function patient(F: Fr, u: number, w: number, ry: number, c: number, v = 0) {
  const G = F.sub(u, v, w, ry);
  G.box(0.17, 0.004, 0.08, 0, 0, 0, P1.mat);
  G.box(0.11, 0.026, 0.05, -0.012, 0.004, 0, c);
  G.box(0.1, 0.004, 0.052, -0.012, 0.03, 0, dark(c, 0.85));
  G.sphere(0.02, 0.062, 0.022, 0, SKIN);
  G.box(0.03, 0.01, 0.04, 0.07, 0.004, 0, P0.tapa);
}

/** Planche à piler et son pilon de basalte, la pâte des remèdes ; le bol de bois sculpté (kumete) à côté */
function pounder(F: Fr, u: number, w: number, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.14, 0.014, 0.07, 0, 0, 0, P0.post);
  G.sphere(0.022, 0.02, 0.016, 0, 0x9ab06a, 0.5);
  G.cyl(0.011, 0.02, 0.045, 6, -0.03, 0.014, 0.0, P0.basalt);
  G.sphere(0.014, -0.03, 0.06, 0, P0.basalt);
  kumete(G, 0.1, 0.02, 0x8fbf6a);
}

function kumete(F: Fr, u: number, w: number, fill: number, r = 0.032) {
  F.cyl(r, r * 0.65, 0.024, 7, u, 0, w, P1.carved);
  F.cyl(r * 0.88, r * 0.88, 0.003, 7, u, 0.023, w, fill);
}

/** Calebasses et tubes de bambou alignés (eau, huile, remèdes) */
function gourds(F: Fr, u: number, w: number, n: number, fill = 0xc8a060) {
  for (let i = 0; i < n; i++) {
    const x = u + (i - (n - 1) / 2) * 0.05;
    if (i % 2) { F.cyl(0.012, 0.012, 0.09 + (i % 3) * 0.02, 5, x, 0, w, P0.bamboo); F.cyl(0.013, 0.013, 0.006, 5, x, 0.04, w, P0.postD); }
    else { F.sphere(0.024, x, 0.022, w, fill, 1.1); F.cyl(0.007, 0.009, 0.03, 4, x, 0.045, w, fill); }
  }
}

/** Le compas d'étoiles des navigateurs : un cercle de pierres, quatre plus hautes aux points cardinaux, une au centre */
function starCompass(F: Fr, u: number, w: number, r: number, n = 16, v = 0) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, big = i % (n / 4) === 0;
    F.box(big ? 0.03 : 0.022, big ? 0.09 : 0.04, big ? 0.028 : 0.02, u + Math.cos(a) * r, v, w + Math.sin(a) * r, i % 2 ? P0.basalt : P0.basaltL, -a);
  }
  F.sphere(0.03, u, v + 0.012, w, P0.basaltL, 0.6);
}

/** Le grand arbre de l'ombre (un banian) : tronc, racines aériennes, frondaison large */
function bigTree(F: Fr, u: number, w: number, s = 1) {
  F.cyl(0.05 * s, 0.08 * s, 0.5 * s, 7, u, 0, w, 0x6e5a44);
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, r = (0.12 + (k % 2) * 0.08) * s; F.cyl(0.007, 0.01, 0.42 * s, 3, u + Math.cos(a) * r, 0, w + Math.sin(a) * r, 0x7a6650); }
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9, r = k === 0 ? 0 : 0.24 * s;
    F.sphere((k === 0 ? 0.26 : 0.2) * s, u + Math.cos(a) * r, (0.52 + (k % 3) * 0.06) * s, w + Math.sin(a) * r * 0.85, k % 2 ? 0x4f7f3a : 0x5e8f42, 0.62);
  }
}

/** Réverbère de l'âge de la vapeur : fût noir, lanterne qui luit la nuit, chapeau */
function gasLamp(F: Fr, u: number, w: number, h = 0.34) {
  F.cyl(0.006, 0.01, h, 4, u, 0, w, P2.lashBlack);
  F.box(0.034, 0.045, 0.034, u, h, w, LAMP, 0, true);
  F.add(new THREE.ConeGeometry(0.03, 0.025, 4), u, h + 0.058, w, P2.lashBlack, Math.PI / 4);
}

/** Lampadaire du Moderne : mât d'acier, tête plate */
function modernLamp(F: Fr, u: number, w: number, h = 0.36) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P4.steel);
  F.box(0.05, 0.014, 0.05, u, h, w, LAMP, 0, true);
}

/** Les côtes de bois lamellé qui enjambent un toit en coque (`hullRoof` du kit, même profil), à chaque x de `xs` */
function hullRibs(G: Fr, u: number, v: number, w: number, xs: number[], R: number, H: number, c = P4.glulamD) {
  const prof = [[R, 0], [R * 0.9, H * 0.32], [R * 0.58, H * 0.73], [R * 0.2, H * 0.95], [0, H]];
  for (const x of xs) for (const t of [-1, 1]) for (let k = 0; k + 1 < prof.length; k++) {
    const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], dz = t * (r1 - r0), dy = y1 - y0, L = Math.hypot(dz, dy);
    G.add(new THREE.BoxGeometry(0.016, 0.012, L).translate(0, 0.008, L / 2), u + x, v + y0, w + t * (r0 + 0.004), c, 0, false, 0, Math.atan2(-dy, dz));
  }
}

/** Bannière aux couleurs du blason sur son mât, qui ondule */
function banner(F: Fr, u: number, w: number, h = 0.6, pole = P1.carved) {
  F.cyl(0.01, 0.012, h, 4, u, 0, w, pole);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.35, 0.7);
  sw.box(0.02, 0.24, 0.08, 0.012, -0.25, 0.04, TEAM_BANNER); sw.box(0.022, 0.012, 0.08, 0.012, -0.03, 0.04, TEAM_B);
}

/** Mât et drapeau de l'île (à partir de la vapeur) */
function flag(F: Fr, u: number, w: number, h = 0.8, pole = P3.lime) {
  F.cyl(0.008, 0.011, h, 4, u, 0, w, pole);
  F.sphere(0.014, u, h, w, OIL);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.5, 0.7);
  sw.box(0.18, 0.11, 0.004, 0.09, -0.11, 0, TEAM_FLAG);
}

/** Corde à linge : deux perches, la corde, les draps qui ondulent */
function laundry(F: Fr, u: number, w: number, ry: number, c = P3.lime) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) G.cyl(0.006, 0.008, 0.22, 4, s * 0.16, 0, 0, P0.postD);
  G.rod(0.002, 0.32, 0, 0.21, 0, P0.sennit);
  const [x, z] = F.at(u, w), R = F.ry + ry, sw = K.sway([x, F.y + 0.21, z], [Math.cos(R), 0, -Math.sin(R)], 0.15, 0.9);
  for (let k = 0; k < 3; k++) { const d = -0.1 + k * 0.1; sw.add(new THREE.BoxGeometry(0.08, 0.1, 0.004).translate(0, -0.05, 0), d * Math.cos(R), 0, -d * Math.sin(R), k === 1 ? P0.tapa : c, R); }
}

/** Banc de bois peint ou de lattes, son dossier */
function bench(F: Fr, u: number, w: number, ry: number, c: number) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.2, 0.012, 0.05, 0, 0.035, 0, c);
  G.box(0.2, 0.04, 0.008, 0, 0.05, -0.024, c);
  for (const s of [-1, 1]) G.box(0.012, 0.035, 0.04, s * 0.085, 0, 0, dark(c, 0.7));
}

// ---------- Le lieu de soins ----------

function health0(F: Fr) {
  const seed = 3000;
  sand(F, seed, 9, 0.82);
  // le fare de palmes jusqu'au sol, où l'on garde les malades la nuit
  // la hutte à vapeur des remèdes, à la place d'une maison : dôme bas de nattes sur ses arceaux, l'entrée, les pierres
  // chaudes devant, la vapeur
  F.add(new THREE.SphereGeometry(0.2, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.8, 1), -0.5, 0, -0.56, P1.mat);
  for (let k = 0; k < 4; k++) { const dx = (k - 1.5) * 0.12, f = Math.sqrt(1 - (dx / 0.26) ** 2); F.add(new THREE.TorusGeometry(0.2 * f, 0.006, 3, 8, Math.PI).scale(1, 0.8, 1), -0.5 + dx, 0, -0.56, P0.postD, Math.PI / 2); }
  F.box(0.08, 0.09, 0.02, -0.5, 0, -0.37, 0x2e2420);
  for (let i = 0; i < 5; i++) F.sphere(0.022, -0.62 + i * 0.05, 0.006, -0.28, i % 2 ? P0.basalt : P0.basaltL, 0.7);
  F.smoke(-0.5, 0.17, -0.56, 1);
  // l'abri ouvert du guérisseur : poteaux, natte, malade allongé qu'il masse, l'autre assise qui attend
  const S = F.sub(0.38, 0, -0.38);
  for (const [a, b] of stadium(0.3, 0.25, 2)) S.cyl(0.011, 0.012, 0.2, 5, a, 0, b, P0.post);
  S.add(new THREE.CircleGeometry(0.26, 9).rotateX(-Math.PI / 2).scale(1.5, 1, 1), 0, 0.006, 0, P1.mat);
  fareRoof(S, 0, 0.2, 0, 0.3, 0.34, 0.32);
  patient(S, -0.1, 0.02, 0.1, P0.tapa);
  S.fig(-0.1, -0.1, cloth(0, 2), 0.1, true);
  patient(S, 0.16, -0.04, -0.2, P0.tapaBrown);
  S.fig(0.2, 0.14, cloth(0, 4), Math.PI * 0.9, true);
  kumete(S, 0.02, 0.12, 0x8fbf6a);
  // le feu des tisanes : la pierre chaude, le bol de coco qui fume ; le four de terre
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; F.sphere(0.022, -0.08 + Math.cos(a) * 0.07, 0.006, 0.1 + Math.sin(a) * 0.07, i % 2 ? P0.basalt : P0.basaltL, 0.6); }
  F.box(0.05, 0.02, 0.05, -0.08, 0.004, 0.1, 0xff8a2a, 0.4, true);
  F.flame(-0.08, 0.02, 0.1, 0.8);
  F.sphere(0.025, -0.08, 0.05, 0.1, COCO, 0.7);
  F.smoke(-0.08, 0.1, 0.1, 0);
  umu(F, -0.82, -0.1);
  // le jardin des remèdes, clos de bambou ; la femme qui pile les feuilles ; le séchoir des herbes
  herbBed(F, 0.5, 0.52, 0.66, 0.46, seed);
  for (let i = 0; i < 8; i++) F.cyl(0.007, 0.007, 0.1 + (i % 2) * 0.02, 4, 0.14 + i * 0.1, 0, 0.8, P0.bamboo);
  F.rod(0.005, 0.72, 0.5, 0.07, 0.8, P0.postD);
  pounder(F, -0.3, 0.42, 0.2);
  F.fig(-0.32, 0.52, cloth(0, 1), Math.PI, true);
  { const [x, z] = F.at(-0.72, 0.4); K.dryingRack(F.p, x, z, 0.4, false); }
  for (let k = 0; k < 5; k++) F.add(new THREE.ConeGeometry(0.02, 0.07, 4).rotateZ(Math.PI), -0.82 + k * 0.05, 0.24, 0.4, [0x8fbf6a, 0x6fa35a, 0x6e2c3a][k % 3]);
  // la vie : un enfant qui apporte des feuilles, l'étoffe qui sèche, les cocos, les palmiers
  F.fig(0.0, 0.72, cloth(0, 3), -0.4, false, 'run');
  K.wickerBasket(F.p, ...F.at(0.08, 0.62), 0x6fa35a, 0.8);
  tapaFrame(F, -0.75, 0.78, 0.3);
  cocos(F, 0.82, -0.05, 6);
  F.palm(-0.88, -0.75, 0.72);
  F.palm(0.86, -0.82, 0.62);
  F.palm(0.88, 0.2, 0.55);
  bush(F, -0.5, 0.8, 1.1, 0xf4f0e8);
  // (seconde passe) les pierres plates du chemin entre le fare et l'abri, la natte où sèchent les feuilles cueillies,
  // la haie de cordylines le long du fare, la conque qui appelle le guérisseur
  for (let i = 0; i < 6; i++) F.add(new THREE.CircleGeometry(0.04, 6).rotateX(-Math.PI / 2), -0.36 + i * 0.1, 0.008, -0.16 + Math.sin(i) * 0.04, i % 2 ? P0.basaltL : P0.basalt, i);
  F.box(0.24, 0.004, 0.14, 0.1, 0.004, 0.36, P1.mat, 0.3);
  for (let k = 0; k < 8; k++) F.add(new THREE.CircleGeometry(0.018, 4).rotateX(-Math.PI / 2).scale(1.6, 1, 0.7), 0.02 + (k % 4) * 0.05, 0.009, 0.33 + Math.floor(k / 4) * 0.06, k % 3 ? 0x6fa35a : 0x6e2c3a, 0.3 + k);
  for (let i = 0; i < 3; i++) ti(F, -0.86 + i * 0.12, -0.32, 0.12 + (i % 2) * 0.04, i % 2 === 0);
  F.add(new THREE.ConeGeometry(0.022, 0.07, 5).rotateZ(Math.PI / 2), -0.62, 0.02, -0.24, P1.nacre, 0.4);
  // (passe de vie) le cochon qui fouille près des noix
  pig(F, 0.6, 0.1, 2.0);
}

function health1(F: Fr) {
  const seed = 3010;
  sand(F, seed, 6, 0.85);
  // pas de fare ovale comme la maison : le long appentis des malades, ouvert devant, son toit plat de palmes qui penche
  // vers l'avant sur ses poteaux sculptés, la frise de tapa, les malades sur leurs nattes, la guérisseuse qui pile
  const G = F.sub(-0.22, 0, -0.5);
  G.box(0.86, 0.006, 0.46, 0, 0, 0, P1.mat);
  for (let k = 0; k < 4; k++) { const x = -0.4 + k * 0.2667; carvedPost(G, x, -0.22, 0.34, 0.012, false); G.cyl(0.01, 0.012, 0.22, 5, x, 0, 0.22, P0.post); }
  G.add(new THREE.BoxGeometry(0.96, 0.03, 0.56), 0, 0.28, 0, P0.thatch, 0, false, 0, 0.22);
  G.add(new THREE.BoxGeometry(0.98, 0.03, 0.04), 0, 0.2, 0.27, P0.thatchD);
  G.box(0.86, 0.2, 0.012, 0, 0.02, -0.225, P1.mat);
  tapa(G, 0, 0.17, 0.238, 0.6, 0.026);
  for (const [x, r, c] of [[-0.26, 0.1, P0.tapa], [-0.04, -0.1, P0.tapaBrown], [0.2, 0.1, P0.tapa]] as [number, number, number][]) patient(G, x, -0.06, Math.PI / 2 + r, c, 0.006);
  G.fig(0.34, 0.06, cloth(1, 2), Math.PI / 2, true);
  pounder(G, 0.02, 0.16, -0.3);
  G.fig(0.1, 0.24, cloth(1, 4), Math.PI, true);
  F.box(0.5, 0.05, 0.5, 0.64, 0, -0.5, P0.basalt);
  F.box(0.42, 0.004, 0.42, 0.64, 0.05, -0.5, WATER);
  for (let i = 0; i < 8; i++) F.box(0.06, 0.03, 0.05, 0.43 + i * 0.06, 0.05, -0.25, i % 2 ? P0.basaltL : P0.basalt);
  F.fig(0.7, -0.22, cloth(1, 1), Math.PI, true, 'idle', 0.05);
  F.sphere(0.06, 0.82, 0.05, -0.72, P0.basaltL, 0.5);
  // les carrés de remèdes devant, les séchoirs, la cuisine
  herbBed(F, -0.5, 0.48, 0.6, 0.36, seed);
  herbBed(F, 0.2, 0.48, 0.6, 0.36, seed + 1);
  F.box(0.12, 0.004, 0.86, -0.15, 0.002, 0.48, P1.coral);
  { const [x, z] = F.at(0.7, 0.05); K.dryingRack(F.p, x, z, Math.PI / 2, false); }
  for (let k = 0; k < 4; k++) F.add(new THREE.ConeGeometry(0.02, 0.07, 4).rotateZ(Math.PI), 0.7, 0.24, -0.04 + k * 0.05, [0x8fbf6a, 0x6e2c3a, 0x6fa35a][k % 3]);
  umu(F, -0.85, -0.05);
  gourds(F, 0.62, 0.86, 5);
  // les torches de l'entrée, les palmiers, l'étoffe qui sèche, la porteuse d'eau
  for (const s of [-1, 1]) torch(F, -0.22 + s * 0.2, 0.0, 0.3);
  F.fig(0.45, 0.82, cloth(1, 3), -2.2);
  tapaFrame(F, -0.85, 0.85, 0.5);
  F.palm(-0.9, -0.85, 0.75);
  F.palm(-0.92, 0.3, 0.62);
  F.palm(0.9, -0.92, 0.55);
  // (seconde passe) le banc de pierre au bord du bassin, les pas japonais jusqu'à l'eau, la haie de cordylines du
  // paepae, le grand bol sur son pied, l'hibiscus au coin
  F.box(0.22, 0.04, 0.06, 0.64, 0, -0.14, P0.basaltL);
  for (let i = 0; i < 4; i++) F.add(new THREE.CircleGeometry(0.04, 6).rotateX(-Math.PI / 2), 0.34 + i * 0.09, 0.008, -0.04 - i * 0.05, i % 2 ? P1.coral : P1.coralD, i);
  for (let i = 0; i < 6; i++) ti(F, -0.82 + i * 0.1, -0.92, 0.12 + (i % 2) * 0.04, i % 2 === 1);
  F.cyl(0.012, 0.02, 0.06, 5, -0.62, 0, -0.14, P1.carvedD);
  kumete(F.sub(0, 0.06, 0), -0.62, -0.14, WATER, 0.045);
  bush(F, 0.86, 0.48, 1.2);
  bush(F, 0.62, 0.62, 0.9, 0xf4f0e8);
  // (passe de vie) le chien couché
  dog(F, 0.0, 0.2, 0.4, 0x8a6a4a, true);
  // la hutte à vapeur des remèdes : le dôme de nattes sur ses arceaux, l'entrée, les pierres chaudes, la vapeur
  F.add(new THREE.SphereGeometry(0.17, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2, 0.9, 1), -0.5, 0, 0.06, P1.mat);
  for (let k = 0; k < 3; k++) { const dx = (k - 1) * 0.11, f = Math.sqrt(1 - (dx / 0.21) ** 2); F.add(new THREE.TorusGeometry(0.17 * f, 0.006, 3, 8, Math.PI).scale(1, 0.9, 1), -0.5 + dx, 0, 0.06, P0.postD, Math.PI / 2); }
  F.box(0.07, 0.08, 0.02, -0.5, 0, 0.23, 0x2e2420);
  for (let i = 0; i < 4; i++) F.sphere(0.02, -0.58 + i * 0.05, 0.006, 0.28, i % 2 ? P0.basalt : P0.basaltL, 0.7);
  F.smoke(-0.5, 0.15, 0.06, 1);
}

function health2(F: Fr) {
  const seed = 3020;
  sand(F, seed, 5, 0.85);
  // le lieu du guérisseur, sans maison : le grand bassin d'eau chaude cerclé de basalte, sa vapeur, ceux qui s'y baignent
  const cx = -0.34, cz = -0.3;
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; F.sphere(0.04, cx + Math.cos(a) * 0.4, 0.01, cz + Math.sin(a) * 0.3, i % 2 ? P0.basalt : P0.basaltL, 0.7); }
  F.add(new THREE.CircleGeometry(0.38, 16).rotateX(-Math.PI / 2).scale(1, 1, 0.76), cx, 0.018, cz, 0x6aa8a0);
  F.add(new THREE.CircleGeometry(0.2, 12).rotateX(-Math.PI / 2).scale(1, 1, 0.76), cx + 0.06, 0.02, cz - 0.04, 0x8cc4b8);
  for (const [a, b] of [[-0.1, 0.06], [0.14, -0.1], [-0.2, -0.12]] as [number, number][]) F.smoke(cx + a, 0.03, cz + b, 1);
  for (const [a, b, r] of [[-0.16, 0.12, 2.6], [0.18, 0.08, -2.2], [0.02, -0.16, 0.2]] as [number, number, number][]) F.fig(cx + a, cz + b, cloth(2, a * 9), r, true, 'idle', -0.04);
  F.box(0.16, 0.03, 0.08, cx, 0, cz + 0.33, P0.basaltL);
  // l'abri ouvert des malades à côté : le pignon sur ses poteaux, les nattes, deux malades sous leur tapa, la guérisseuse
  const H = F.sub(0.46, 0, -0.44);
  whare(H, 0, 0, { wd: 0.46, d: 0.62, h: 0.3, open: true, eyes: false, roof: PA.reedD });
  H.box(0.42, 0.006, 0.58, 0, 0, 0, P1.mat);
  patient(H, -0.09, -0.08, Math.PI / 2, P0.tapa, 0.006);
  patient(H, 0.09, -0.08, Math.PI / 2, P0.tapaBrown, 0.006);
  patient(H, 0.0, 0.14, 0, P0.tapa, 0.006);
  H.fig(0.14, 0.2, cloth(2, 1), Math.PI, true, 'idle', 0.006);
  kumete(H, -0.12, 0.2, 0x8fbf6a);
  rolledMats(H, 0.12, -0.24, 0, 3);
  // la palissade basse derrière, le grenier aux herbes sur son poteau, le séchoir des plantes
  palisade(F, [[-0.95, -0.95], [0.95, -0.95]], 0.17, 0.1, 6);
  pataka(F, 0.84, 0.0, -0.4, 0.9);
  // le haut séchoir des herbes : trois longues perches liées en haut, les bottes de plantes pendues à trois hauteurs
  const T = F.sub(-0.8, 0, 0.16), top: [number, number, number] = [0, 0.74, 0];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; pole(T, [Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14], top, 0.009, P0.postD); }
  T.box(0.026, 0.03, 0.026, 0, 0.72, 0, P0.sennit);
  for (let k = 0; k < 6; k++) { const a = k * 1.05, r = 0.03 + (k % 3) * 0.025; T.add(new THREE.ConeGeometry(0.02, 0.07, 4).rotateZ(Math.PI), Math.cos(a) * r, 0.62 - (k % 3) * 0.16, Math.sin(a) * r, [0x8fbf6a, 0x6e2c3a, 0x6fa35a][k % 3]); }
  // le jardin des plantes qui soignent, la guérisseuse qui pile les remèdes, les calebasses, le chemin vers le bassin
  herbBed(F, 0.36, 0.42, 0.6, 0.24, seed);
  herbBed(F, 0.36, 0.72, 0.6, 0.24, seed + 2, P0.basaltL);
  pounder(F, -0.4, 0.42, 0.2);
  F.fig(-0.42, 0.52, cloth(2, 4), Math.PI, true);
  ipu(F, -0.62, 0.46, 3, seed);
  for (let i = 0; i < 5; i++) F.add(new THREE.CircleGeometry(0.04, 6).rotateX(-Math.PI / 2), -0.2 + i * 0.02, 0.008, 0.16 + i * 0.12, i % 2 ? P0.basaltL : P0.basalt, i);
  for (let i = 0; i < 5; i++) ti(F, -0.86 + i * 0.1, 0.84, 0.12 + (i % 2) * 0.04, i % 2 === 0);
  F.fig(0.0, 0.86, cloth(2, 3), 2.8);
  hen(F, 0.12, 0.2, 1.2);
  dog(F, -0.1, 0.32, 0.6, 0xc8a070, true);
  umu(F, 0.86, -0.42);
  F.palm(-0.92, -0.86, 0.72);
  breadfruit(F, -0.86, 0.6, 0.4, 2);
  bush(F, 0.88, 0.88, 1);
}

function health3(F: Fr, v: number) {
  // les toits de tôle peints en bleu, pour qu'il ne se confonde pas avec les maisons aux toits rouille
  const ROOF_W = P3.paintBlue;
  const seed = 3030, paint = [P3.paintGreen, P3.limeD, P3.paintRust][v % 3];
  // le parvis de corail ; l'hôpital en pavillons autour d'une cour plantée, comme on les bâtissait sous les tropiques
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P1.coral);
  paepae(F, 0, -0.68, 0.74, 0.5, 0.05, seed, P1.coral, false);
  // le pavillon d'entrée au fond : chaux de corail, frise de tapa, toit de tôle arrondi, l'enseigne à la croix
  const G = F.sub(0, 0.05, -0.7);
  G.box(0.6, 0.36, 0.36, 0, 0, 0, P3.lime);
  G.box(0.62, 0.035, 0.38, 0, 0, 0, P3.limeD);
  tapa(G, 0, 0.32, 0.183, 0.56, 0.028);
  ironRoof(G.sub(0, 0.36, 0), 0.3, 0.27, 0.26, ROOF_W);
  for (const x of [-0.2, 0.2]) for (const y of [0.05, 0.19]) {
    G.box(0.07, 0.1, 0.01, x, y, 0.181, P3.win, 0, true);
    for (const t of [-1, 1]) G.box(0.03, 0.1, 0.008, x + t * 0.052, y, 0.183, P3.paintGreen);
  }
  G.box(0.12, 0.2, 0.012, 0, 0, 0.182, P1.carvedD);
  G.box(0.16, 0.09, 0.008, 0, 0.22, 0.186, P3.paintBlue);
  G.box(0.07, 0.018, 0.004, 0, 0.256, 0.191, P3.lime); G.box(0.018, 0.07, 0.004, 0, 0.23, 0.191, P3.lime);
  G.box(0.3, 0.05, 0.1, 0, -0.05, 0.25, P1.coralD);
  // les deux salles des malades, de part et d'autre de la cour, leurs vérandas sur poteaux sculptés tournées vers elle
  for (const s of [-1, 1]) {
    const W = F.sub(s * 0.62, 0.012, -0.12, Math.PI / 2), ws = -s;
    W.box(0.92, 0.04, 0.32, 0, 0, 0, P1.coralD);
    W.box(0.86, 0.24, 0.26, 0, 0.04, 0, P3.lime);
    tapa(W, 0, 0.24, ws * 0.131, 0.84, 0.024, ws < 0 ? Math.PI : 0);
    ironRoof(W.sub(0, 0.28, 0), 0.6, 0.22, 0.2, ROOF_W);
    for (let k = 0; k < 4; k++) {
      const x = -0.3 + k * 0.2;
      for (const t of [-1, 1]) W.box(0.07, 0.1, 0.01, x, 0.11, t * 0.131, P3.win, 0, true);
      W.box(0.022, 0.1, 0.006, x + 0.05, 0.11, ws * 0.134, P3.paintGreen);
    }
    W.box(0.86, 0.012, 0.12, 0, 0.04, ws * 0.19, P0.post);
    for (let k = 0; k < 3; k++) carvedPost(W.sub(0, 0.04, 0), -0.4 + k * 0.4, ws * 0.245, 0.2, 0.009, false);
    W.add(new THREE.BoxGeometry(0.9, 0.01, 0.15).translate(0, 0, 0.075), 0, 0.26, ws * 0.13, paint, ws < 0 ? Math.PI : 0, false, 0, 0.3);
    W.fig(-0.2, ws * 0.18, P3.lime, ws < 0 ? Math.PI : 0, true, 'idle', 0.05);
    W.fig(0.2, ws * 0.2, cloth(3, s + 2), ws < 0 ? Math.PI * 0.9 : 0.1, true, 'idle', 0.05);
    // la galerie couverte qui mène au pavillon d'entrée
    F.box(0.18, 0.012, 0.12, s * 0.39, 0.012, -0.6, P0.post);
    for (const x of [0.32, 0.46]) for (const z of [-0.66, -0.54]) F.box(0.012, 0.2, 0.012, s * x, 0.012, z, P3.lime);
    F.box(0.2, 0.01, 0.16, s * 0.39, 0.21, -0.6, paint);
  }
  // la cour : allée de corail, la citerne de pluie au milieu, massifs d'hibiscus et de tiaré, bancs, réverbères
  F.box(0.14, 0.004, 1.2, 0, 0.012, 0.3, P1.coralD);
  for (const s of [-1, 1]) {
    F.box(0.22, 0.01, 0.5, s * 0.2, 0.012, 0.12, 0x7fae5e);
    bush(F, s * 0.2, 0.0, 1); bush(F, s * 0.2, 0.24, 1, 0xe0a040);
    bench(F, s * 0.2, 0.48, -s * Math.PI / 2, P3.paintGreen);
    gasLamp(F, s * 0.12, 0.66);
  }
  F.cyl(0.06, 0.07, 0.04, 8, 0, 0.012, -0.28, P1.coralD);
  F.cyl(0.05, 0.05, 0.004, 8, 0, 0.052, -0.28, WATER);
  // les soignantes en blanc, un malade qu'on mène, la civière à bras, le mât au drapeau de l'île, la grille de devant
  F.fig(0.04, 0.2, P3.lime, 2.6);
  F.fig(-0.04, 0.42, P3.lime, 0.1);
  F.fig(0.06, 0.46, cloth(3, 3), 0.1);
  F.fig(-0.2, 0.6, cloth(3, 1), -1.5, true);
  const C = F.sub(0.36, 0, 0.78, 0.3);
  C.box(0.2, 0.012, 0.07, 0, 0.06, 0, P3.lime); for (const s of [-1, 1]) C.rod(0.005, 0.28, 0, 0.06, s * 0.035, P0.post);
  for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 8).rotateX(Math.PI / 2), 0.04, 0.05, s * 0.05, P2.lashBlack);
  flag(F, -0.36, 0.84);
  for (let i = 0; i < 14; i++) { const x = -0.92 + i * 0.142; if (Math.abs(x) < 0.12) continue; F.box(i % 3 === 0 ? 0.035 : 0.01, i % 3 === 0 ? 0.12 : 0.09, i % 3 === 0 ? 0.035 : 0.01, x, 0.012, 0.94, i % 3 === 0 ? P3.lime : P2.lashBlack); }
  for (const s of [-1, 1]) F.box(0.8, 0.01, 0.01, s * 0.52, 0.08, 0.94, P2.lashBlack);
  // derrière : la citerne de tôle, le linge qui sèche, le four qui fume ; les palmiers
  F.cyl(0.08, 0.08, 0.2, 8, 0.66, 0, -0.84, P3.iron);
  for (const h of [0.06, 0.13]) F.cyl(0.082, 0.082, 0.006, 8, 0.66, h, -0.84, dark(P3.iron, 0.8));
  laundry(F, -0.62, -0.86, 0.1);
  umu(F, 0.88, -0.6);
  F.palm(-0.92, -0.92, 0.74);
  F.palm(0.92, -0.92, 0.66);
  F.palm(-0.92, 0.66, 0.6);
}

function health5(F: Fr) {
  // le socle nacré, les bassins de soins à l'eau perle, les jardins d'algues en gradins
  F.box(1.96, 0.03, 1.96, 0, 0, 0, P5.shellD);
  F.box(1.84, 0.004, 0.7, 0, 0.03, 0.5, WATER);
  for (const s of [-1, 1]) shell(F, s * 0.62, 0.03, -0.62, 0.2, [[0.26, 0], [0.26, 0.05]], P5.weave, { segs: 4, cap: 'top' });
  for (const s of [-1, 1]) shell(F, s * 0.62, 0.08, -0.62, 0.2, [[0.24, 0], [0.24, 0.016]], P5.algae, { segs: 4 });
  // le pavillon central : coque nacrée sur ses pilotis, sa bande de verre qui luit, son anneau de néon
  stilts(F, 0, -0.32, 0.46, 0.22, 0.28, P5.shellD, 0.014);
  nacreShell(F, 0, 0.3, -0.32, 0.46, 0.32, 0.36);
  // au-dessus, la lentille de verre perle et le haut mât à la croix de lumière, qu'on voit de loin
  shell(F, 0, 0.62, -0.32, 0.3, [[0.3, 0], [0.22, 0.08], [0, 0.12]], P5.pearlGlass, { segs: 6, glow: true });
  F.cyl(0.008, 0.012, 0.5, 4, 0, 0.72, -0.32, P5.shellD);
  F.box(0.16, 0.04, 0.012, 0, 1.1, -0.32, P5.neon2, 0, 'neon'); F.box(0.04, 0.16, 0.012, 0, 1.04, -0.32, P5.neon2, 0, 'neon');
  for (let k = 0; k < 2; k++) F.add(new THREE.TorusGeometry(0.1 - k * 0.03, 0.004, 3, 12).rotateX(Math.PI / 2), 0, 0.88 + k * 0.1, -0.32, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.42, 0.007, 3, 22).rotateX(Math.PI / 2).scale(1.5, 1, 1), 0, 0.27, -0.32, P5.neon, 0, 'neon');
  // l'enseigne : la croix de lumière nacrée sur son disque, au-dessus de l'entrée
  F.add(new THREE.CircleGeometry(0.07, 10), 0, 0.56, 0.005, P5.pearlGlass, 0, true);
  F.box(0.08, 0.02, 0.006, 0, 0.55, 0.008, P5.neon2, 0, 'neon'); F.box(0.02, 0.08, 0.006, 0, 0.52, 0.008, P5.neon2, 0, 'neon');
  F.box(0.16, 0.012, 0.36, 0, 0.29, 0.06, P5.pearlGlass, 0, true);
  // deux nacelles de repos au-dessus des bassins, reliées par des passerelles de verre perle
  for (const s of [-1, 1]) {
    stilts(F, s * 0.62, 0.42, 0.08, 0.13, 0.2, P5.shellD, 0.01);
    nacreShell(F, s * 0.62, 0.2, 0.42, 0.08, 0.17, 0.2, P5.weave, { ry: 0.4 * s });
    F.box(0.34, 0.016, 0.07, s * 0.36, 0.28, 0.08, P5.pearlGlass, s * 0.6, true);
    F.add(new THREE.TorusGeometry(0.2, 0.005, 3, 14).rotateX(Math.PI / 2), s * 0.62, 0.034, 0.42, P5.neon, 0, 'neon');
    solarSail(F, s * 0.85, 0.03, -0.88, 0.62, s * 0.5);
  }
  // les baigneurs dans les bassins, les soignants, les promeneurs, les palmiers en jardinières
  for (const [x, z] of [[-0.3, 0.62], [0.28, 0.7], [-0.82, 0.74]] as [number, number][]) F.fig(x, z, cloth(5, x * 9), 0.4, true, 'idle', 0.0);
  F.fig(0.0, 0.22, P5.shell, 0, false, 'idle', 0.03);
  F.fig(0.12, 0.18, cloth(5, 3), -0.6, false, 'idle', 0.03);
  for (const s of [-1, 1]) { F.fig(s * 0.62, -0.62, cloth(5, s + 2), s, true, 'idle', 0.096); }
  for (const [x, z] of [[-0.9, 0.06], [0.9, 0.06]] as [number, number][]) { F.cyl(0.07, 0.06, 0.06, 7, x, 0.03, z, P5.shell); F.palm(x, z, 0.62); }
  for (const s of [-1, 1]) { F.cyl(0.006, 0.008, 0.32, 4, s * 0.3, 0.03, 0.18, P5.shellD); F.sphere(0.02, s * 0.3, 0.36, 0.18, P5.neon2, 1, 'neon'); }
  // (seconde passe) les jardins de remèdes sur les gradins (cordylines, noni, algues), les lanternes de nacre qui
  // flottent sur les bassins, la margelle-promenade, la voile d'ombre au-dessus des baigneurs, la navette
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, x = s * 0.62 + Math.cos(a) * 0.2, z = -0.62 + Math.sin(a) * 0.12;
    if (i % 2) ti(F.sub(0, 0.096, 0), x, z, 0.1, i % 4 === 1); else F.add(new THREE.ConeGeometry(0.024, 0.05, 4), x, 0.096, z, P5.algae, i);
  }
  for (let i = 0; i < 6; i++) { const h = (k: number) => hash2(i, k, 3050); F.sphere(0.018, -0.8 + h(1) * 1.6, 0.05, 0.22 + h(2) * 0.56, P5.neon2, 0.6, 'neon'); }
  F.box(1.88, 0.02, 0.04, 0, 0.03, 0.87, P5.shell);
  F.box(0.04, 0.02, 0.7, -0.92, 0.03, 0.5, P5.shell);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, 0, -0.1, 0.3, 0, -0.1, 0, 0.04, 0.24, -0.3, 0, -0.1, 0, 0.04, 0.24, 0.3, 0, -0.1], 3));
  F.add(g, 0.0, 0.46, 0.62, P5.weave);
  for (const [x, z] of [[-0.3, 0.52], [0.3, 0.52], [0, 0.86]] as [number, number][]) F.cyl(0.005, 0.006, 0.46, 4, x, 0.03, z, P5.shellD);
  vaa(F.sub(0, 0.034, 0), 0.6, 0.72, 0.4, 0.26, P5.shellD);
  // (passe de vie) les jardins de coraux dans les bassins, les lanternes de nacre sur la margelle, les planches de surf,
  // les enfants sur le ponton, le massif de fleurs derrière le pavillon
  const D = F.sub(0, 0.03, 0);
  coralGarden(D, -0.12, 0.5, 0.12, 3051, 7);
  coralGarden(D, 0.32, 0.3, 0.1, 3052, 6);
  for (const x of [-0.7, -0.25, 0.25, 0.7]) shellLamp(D, x, 0.9, 0.24);
  surfboards(D, 0.72, 0.06, 0, 3);
  kid(D, -0.5, 0.08, cloth(5, 1), 0.4, 'run'); kid(D, -0.62, 0.1, cloth(5, 3), -1.2, 'cheer');
  flowerBed(D, 0, -0.84, 0.36, 0.12, 3053, P5.shell);
}

// ---------- L'école ----------

function school0(F: Fr) {
  const seed = 3100;
  sand(F, seed, 9, 0.82);
  // le grand arbre de l'ombre où les anciens enseignent
  bigTree(F, -0.42, -0.42, 1.4);
  // le grand poteau sculpté (pou) des ancêtres, près de l'ancien : on le voit de loin
  carvedPost(F, 0.36, -0.3, 0.72, 0.03);
  // le cercle de pierres où l'on s'assoit, l'ancien adossé à sa pierre dossier, les enfants autour
  const cx = 0.12, cz = 0.18, r = 0.42;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.3;
    if (Math.abs(a - Math.PI * 1.5) < 0.25) continue;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    F.sphere(0.03, x, 0.012, z, i % 2 ? P0.basalt : P0.basaltL, 0.55);
    if (i % 3 !== 2) F.fig(x, z, cloth(0, i), -Math.PI / 2 - a, true);
  }
  F.box(0.12, 0.04, 0.08, cx, 0, cz - r, P0.basaltL);
  F.box(0.12, 0.18, 0.035, cx, 0, cz - r - 0.05, P0.basalt);
  F.fig(cx, cz - r + 0.01, cloth(0, 4), 0, true);
  // au milieu, dessinés dans le sable : les étoiles du ciel de la nuit, leurs chemins, et la pirogue taillée qui sert de modèle
  for (let i = 0; i < 12; i++) { const h = (k: number) => hash2(i, k, seed); F.add(new THREE.CircleGeometry(0.012, 5).rotateX(-Math.PI / 2), cx - 0.22 + h(1) * 0.44, 0.012, cz - 0.2 + h(2) * 0.36, P0.tapa); }
  for (let i = 0; i < 4; i++) F.box(0.18, 0.002, 0.006, cx - 0.1 + i * 0.05, 0.011, cz - 0.04 + (i % 2) * 0.08, dark(P0.sand, 0.75), 0.4 + i * 0.5);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.sphere(0.012, cx + Math.cos(a) * 0.26, 0.006, cz + Math.sin(a) * 0.26, P1.nacre, 0.5); }
  vaa(F, cx + 0.1, cz + 0.1, 0.4, 0.18);
  // le fare des anciens derrière, l'étoffe qui sèche, le tambour, les torches du soir
  fareRoof(F, 0.56, 0, -0.58, 0.2, 0.24, 0.44);
  F.box(0.1, 0.12, 0.03, 0.56, 0, -0.33, 0x2e2420);
  tapaFrame(F, 0.84, -0.1, Math.PI / 2);
  drum(F, -0.12, -0.12, 0.12);
  for (const [x, z] of [[-0.42, 0.7], [0.66, 0.7]] as [number, number][]) torch(F, x, z, 0.3);
  // les abords : cocos, four de terre, une mère et son petit qui écoutent, les palmiers
  cocos(F, -0.78, 0.3, 6);
  umu(F, -0.8, 0.72);
  F.fig(-0.6, 0.42, cloth(0, 1), 0.8);
  F.fig(-0.66, 0.5, cloth(0, 3), 0.8, true);
  F.palm(0.2, -0.92, 0.66);
  F.palm(0.9, -0.85, 0.7);
  F.palm(-0.9, 0.0, 0.55);
  // (seconde passe) la terre battue sous le cercle ; l'abri où l'on apprend à tresser les nattes, ses rouleaux de
  // pandanus ; le tronc qu'on creuse en pirogue, l'herminette ; le râtelier des pagaies
  K.trampled(F.p, ...F.at(cx, cz), 0.5, seed, F.y);
  const S = F.sub(-0.66, 0, -0.84);
  for (const [a, b] of [[-0.14, -0.06], [0.14, -0.06], [-0.14, 0.08], [0.14, 0.08]] as [number, number][]) S.cyl(0.008, 0.01, 0.16, 4, a, 0, b, P0.postD);
  fareRoof(S, 0, 0.16, 0.01, 0.2, 0.14, 0.14, { ridge: false, segs: 3 });
  S.box(0.26, 0.004, 0.16, 0, 0, 0.01, P1.mat);
  for (let k = 0; k < 3; k++) S.rod(0.016, 0.1, -0.08 + k * 0.08, 0.016, 0.12, P1.mat, Math.PI / 2);
  S.fig(0, 0.02, cloth(0, 2), 0.3, true);
  const L = F.sub(0.66, 0, 0.42, 0.5);
  L.rod(0.045, 0.46, 0, 0.045, 0, 0x9a7452);
  L.box(0.3, 0.01, 0.05, 0.02, 0.088, 0, 0x6a4e36);
  for (let i = 0; i < 6; i++) L.box(0.02, 0.006, 0.012, -0.1 + i * 0.04, 0.004, 0.08 + (i % 2) * 0.03, 0xd8b88a, i);
  L.fig(0.04, 0.12, cloth(0, 1), Math.PI, false, 'cheer');
  L.box(0.012, 0.012, 0.1, 0.2, 0.09, 0.03, P0.post, 0.5);
  for (const s of [-1, 1]) L.cyl(0.006, 0.008, 0.2, 4, -0.36, 0, s * 0.06, P0.postD);
  for (let k = 0; k < 4; k++) L.add(new THREE.BoxGeometry(0.012, 0.22, 0.03).translate(0, 0.11, 0), -0.34, 0, -0.06 + k * 0.04, P0.post, 0, false, 0.2);
  // (passe de vie) le cochon, le chien couché devant le fare, le filet qui sèche, les enfants qui jouent hors du cercle
  pig(F, -0.6, 0.9, 0.4);
  dog(F, 0.4, -0.24, 0.3, 0xc8a070, true);
  fishNet(F, 0.12, 0.9, 0, 0.22);
  kid(F, 0.3, 0.76, cloth(0, 2), 0.6, 'run');
  kid(F, 0.4, 0.84, cloth(0, 4), -2.4, 'cheer');
}

function school1(F: Fr) {
  const seed = 3110;
  sand(F, seed, 6, 0.85);
  // pas de fare : les leçons sous une grande natte d'ombre tendue à plat sur six poteaux sculptés, les élèves assis
  F.box(1.1, 0.008, 0.5, -0.12, 0, -0.56, P1.coralD);
  const G = F.sub(-0.12, 0.008, -0.56);
  for (const x of [-0.46, 0, 0.46]) for (const z of [-0.2, 0.2]) carvedPost(G, x, z, 0.3, 0.014, false);
  G.box(1.0, 0.006, 0.4, 0, 0, 0, P1.mat);
  G.add(new THREE.BoxGeometry(1.04, 0.012, 0.48), 0, 0.3, 0, P0.tapa, 0, false, 0, 0.08);
  for (const s of [-1, 1]) G.box(1.06, 0.02, 0.016, 0, 0.29 - s * 0.02, s * 0.24, P0.tapaBrown);
  tapa(G, 0, 0.25, 0.245, 0.8, 0.026);
  for (let i = 0; i < 5; i++) G.fig(-0.32 + i * 0.16, -0.02 + (i % 2) * 0.06, cloth(1, i), 0, true);
  G.fig(0.42, 0.06, cloth(1, 3), -0.6, false, 'cheer');
  // au mur du fond : la natte des chemins d'étoiles
  G.box(0.3, 0.16, 0.006, -0.1, 0.04, -0.19, P1.mat);
  for (let k = 0; k < 6; k++) G.box(0.012, 0.012, 0.004, -0.22 + k * 0.05, 0.08 + (k % 3) * 0.035, -0.186, P0.tapaBlack);
  // devant : le compas d'étoiles, le maître navigateur au centre qui montre l'horizon, les élèves debout
  const cx = 0.12, cz = 0.34;
  F.add(new THREE.CircleGeometry(0.47, 16).rotateX(-Math.PI / 2), cx, 0.005, cz, P0.sand);
  F.add(new THREE.CircleGeometry(0.43, 16).rotateX(-Math.PI / 2), cx, 0.007, cz, dark(P0.sand, 0.92));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.006, 0.002, 0.38, cx + Math.cos(a) * 0.2, 0.009, cz + Math.sin(a) * 0.2, P1.coralD, Math.PI / 2 - a); }
  starCompass(F, cx, cz, 0.4, 16);
  starCompass(F, cx, cz, 0.44, 16);
  F.fig(cx, cz, cloth(1, 4), 0.6, false, 'cheer');
  for (let i = 0; i < 3; i++) { const a = 1.9 + i * 0.6; F.fig(cx + Math.cos(a) * 0.2, cz + Math.sin(a) * 0.2, cloth(1, i + 2), -Math.PI / 2 - a); }
  // la pirogue d'étude sur ses chevalets, la vraie tirée sur le sable, les pagaies
  vaa(F, -0.62, 0.42, 0.25, 0.3);
  for (const s of [-1, 1]) F.box(0.03, 0.04, 0.12, -0.62 + s * 0.08, 0, 0.42 + s * 0.02, P0.postD, 0.25);
  // la pirogue double d'étude, voile dressée, sur ses chevalets : on la voit de loin
  for (const s of [-1, 1]) F.box(0.03, 0.06, 0.16, 0.66 + s * 0.12, 0, -0.18, P0.postD, Math.PI / 2 + 0.2);
  paCanoe(F.sub(0, 0.06, 0), 0.66, -0.18, Math.PI / 2 + 0.2, 0.46);
  // les torches, la cuisine, les cocos, l'étoffe qui sèche, les palmiers
  for (const s of [-1, 1]) torch(F, -0.12 + s * 0.2, -0.2, 0.3);
  umu(F, -0.86, -0.06);
  cocos(F, -0.84, 0.82, 6);
  tapaFrame(F, -0.4, 0.88, 0);
  F.palm(-0.9, -0.88, 0.78);
  F.palm(-0.9, 0.42, 0.66);
  F.palm(0.88, -0.86, 0.6);
  // (seconde passe) la calebasse d'eau du voyage, les paniers de vivres qu'on apprend à charger, la natte des cordes,
  // un buisson de tiaré
  gourds(F, 0.72, 0.74, 3);
  K.wickerBasket(F.p, ...F.at(0.84, 0.56), COCO, 0.8);
  K.wickerBasket(F.p, ...F.at(0.62, 0.9), 0xd8b040, 0.7);
  for (let k = 0; k < 3; k++) F.add(new THREE.TorusGeometry(0.03, 0.008, 3, 8).rotateX(Math.PI / 2), 0.3 + k * 0.07, 0.008, 0.92, P0.sennit);
  bush(F, 0.88, 0.22, 1.1, 0xf4f0e8);
  // (passe de vie) le chien couché, l'enfant qui court
  dog(F, 0.68, 0.44, -0.8, 0xc8a070, true);
  kid(F, -0.36, 0.7, cloth(1, 1), 0.4, 'run');
}

function school2(F: Fr) {
  const seed = 3120;
  sand(F, seed, 5, 0.85);
  // l'école des navigateurs, en plein air : le grand compas d'étoiles de pierres, deux cercles, la croix des points
  // cardinaux tracée dans le sable, le maître au centre et les élèves assis autour
  const cx = 0.08, cz = 0.1;
  F.add(new THREE.CircleGeometry(0.58, 18).rotateX(-Math.PI / 2), cx, 0.005, cz, P0.sand);
  starCompass(F, cx, cz, 0.54, 24);
  starCompass(F, cx, cz, 0.3, 12);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.006, 0.002, i % 2 ? 0.2 : 0.46, cx + Math.cos(a) * (i % 2 ? 0.18 : 0.06), 0.009, cz + Math.sin(a) * (i % 2 ? 0.18 : 0.06), dark(P0.sand, 0.72), Math.PI / 2 - a); }
  F.fig(cx, cz, cloth(2, 4), 0.6, false, 'cheer');
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.4; F.fig(cx + Math.cos(a) * 0.42, cz + Math.sin(a) * 0.42, cloth(2, i), -Math.PI / 2 - a, true); }
  // derrière, l'abri ouvert des leçons : le pignon sur ses poteaux, les nattes, les gourdes et les cordes à nœuds des
  // routes de mer, les deux poteaux gardiens
  const G = F.sub(0.0, 0, -0.74);
  whare(G, 0, 0, { wd: 0.7, d: 0.36, h: 0.2, open: true });
  G.box(0.66, 0.006, 0.32, 0, 0, 0, P1.mat);
  for (let k = 0; k < 5; k++) G.cyl(0.003, 0.003, 0.12, 3, -0.24 + k * 0.06, 0.06, -0.15, P0.sennit);
  G.box(0.34, 0.004, 0.004, -0.12, 0.18, -0.15, P0.postD);
  rolledMats(G, 0.2, -0.04, 0, 3);
  for (const s of [-1, 1]) carvedPost(F, s * 0.44, -0.5, 0.36, 0.022);
  // la grande pirogue double en modèle sur ses chevalets, à gauche ; le grenier sur poteau ; la palissade derrière
  for (const s of [-1, 1]) F.box(0.03, 0.07, 0.16, -0.6 + s * 0.13, 0, 0.74, P0.postD, 0.3);
  paCanoe(F.sub(0, 0.07, 0), -0.6, 0.74, 0.3, 0.5);
  F.fig(-0.36, 0.82, cloth(2, 2), Math.PI * 1.1);
  pataka(F, -0.76, -0.56, 0.4, 1);
  palisade(F, [[-0.95, -0.2], [-0.95, -0.95], [0.95, -0.95], [0.95, -0.4]], 0.18, 0.1, 6);
  // autour : les tambours, la conque d'appel, le four, les paniers, les enfants, le chien, les bannières
  drum(F, 0.62, -0.5, 0.12);
  F.add(new THREE.ConeGeometry(0.022, 0.07, 5).rotateZ(Math.PI / 2), 0.38, 0.02, -0.46, P1.nacre, 0.4);
  umu(F, 0.84, 0.2);
  K.wickerBasket(F.p, ...F.at(0.84, 0.4), COCO, 0.8);
  kid(F, 0.68, 0.76, cloth(2, 3), 0.8, 'run');
  dog(F, 0.5, 0.66, -0.4, 0xc8a070, true);
  for (const s of [-1, 1]) banner(F, s * 0.84, -0.84, 0.62);
  F.palm(-0.9, 0.2, 0.72);
  breadfruit(F, 0.86, -0.7, 0.44, 3);
}

function school3(F: Fr, v: number) {
  const seed = 3130, paint = [P3.paintGreen, P3.paintBlue, P3.paintRust][v % 3];
  // la cour de l'école, sa marelle et son compas d'étoiles peint au sol
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P0.sand);
  paepae(F, 0, -0.5, 1.5, 0.66, 0.05, seed, P1.coral, false);
  F.box(0.26, 0.05, 0.08, 0, 0, -0.13, P1.coralD);
  // l'école de chaux de corail : frise de tapa sous l'égout, toit de tôle arrondi, la cloche sous son petit toit
  const G = F.sub(0, 0.05, -0.56);
  G.box(1.2, 0.3, 0.38, 0, 0, 0, P3.lime);
  G.box(1.22, 0.035, 0.4, 0, 0, 0, P3.limeD);
  tapa(G, 0, 0.26, 0.193, 1.16, 0.028);
  ironRoof(G.sub(0, 0.3, 0), 0.9, 0.28, 0.26, paint);
  for (const x of [-0.46, -0.28, -0.1, 0.1, 0.28, 0.46]) {
    if (Math.abs(x) < 0.12) continue;
    G.box(0.09, 0.13, 0.01, x, 0.09, 0.191, P3.win, 0, true);
    G.box(0.1, 0.012, 0.014, x, 0.085, 0.195, P3.limeD);
  }
  G.box(0.14, 0.2, 0.012, 0, 0, 0.192, P1.carvedD);
  G.box(0.2, 0.05, 0.01, 0, 0.21, 0.196, paint);
  // la véranda, le tableau noir sous l'auvent, le maître et ses élèves
  G.box(1.2, 0.012, 0.14, 0, 0, 0.26, P0.post);
  for (let k = 0; k < 4; k++) carvedPost(G, -0.55 + k * 0.3667, 0.32, 0.21, 0.01, false);
  G.add(new THREE.BoxGeometry(1.24, 0.01, 0.18).translate(0, 0, 0.09), 0, 0.235, 0.19, paint, 0, false, 0, 0.3);
  G.box(0.2, 0.12, 0.01, -0.3, 0.06, 0.205, 0x2c3a34);
  for (let k = 0; k < 3; k++) G.box(0.12 - k * 0.03, 0.005, 0.003, -0.32, 0.1 + k * 0.025, 0.211, P3.lime);
  G.fig(-0.2, 0.26, cloth(3, 1), Math.PI * 0.1);
  // le clocher : deux poteaux sculptés, la cloche, le petit toit de palmes arrondi
  const B = F.sub(0.74, 0, -0.2);
  for (const s of [-1, 1]) carvedPost(B, s * 0.06, 0, 0.4, 0.012, false);
  B.rod(0.008, 0.16, 0, 0.38, 0, P0.postD);
  B.add(new THREE.CylinderGeometry(0.016, 0.03, 0.045, 7), 0, 0.34, 0, 0xb08a3a);
  fareRoof(B, 0, 0.4, 0, 0.08, 0.08, 0.08, { ridge: false, segs: 3 });
  // la cour : les enfants qui jouent en rond, la marelle, le compas d'étoiles peint, le mât au drapeau
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; F.fig(0.36 + Math.cos(a) * 0.16, 0.5 + Math.sin(a) * 0.16, cloth(3, i), -a, false, i % 2 ? 'cheer' : 'run'); }
  for (let k = 0; k < 5; k++) F.box(0.07, 0.002, 0.07, -0.34 + (k === 3 ? 0.04 : 0) - (k === 2 ? 0.04 : 0), 0.013, 0.3 + k * 0.09, P3.lime);
  F.fig(-0.34, 0.68, cloth(3, 2), 0.2, false, 'run');
  F.add(new THREE.TorusGeometry(0.18, 0.006, 3, 18).rotateX(Math.PI / 2), -0.42, 0.014, -0.02, P3.lime);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; F.box(0.006, 0.002, k % 2 ? 0.06 : 0.12, -0.42 + Math.cos(a) * 0.12, 0.014, -0.02 + Math.sin(a) * 0.12, P3.lime, Math.PI / 2 - a); }
  flag(F, 0.0, 0.86);
  // la clôture de chaux, les bancs, le banian, le réverbère, le vélo du maître
  for (let i = 0; i < 9; i++) F.box(0.03, 0.08, 0.03, -0.9 + i * 0.1, 0, 0.92, P3.lime);
  F.box(0.82, 0.014, 0.012, -0.5, 0.06, 0.92, P3.lime);
  for (let i = 0; i < 4; i++) F.box(0.03, 0.08, 0.03, 0.6 + i * 0.1, 0, 0.92, P3.lime);
  F.box(0.32, 0.014, 0.012, 0.75, 0.06, 0.92, P3.lime);
  bench(F, 0.72, 0.18, -Math.PI / 2, paint);
  bigTree(F, -0.82, 0.32, 0.8);
  gasLamp(F, 0.24, 0.0);
  F.box(0.12, 0.05, 0.012, 0.56, 0.02, 0.0, P2.lashBlack, 0.3);
  for (const s of [-1, 1]) F.add(new THREE.TorusGeometry(0.03, 0.004, 3, 8), 0.56 + s * 0.05 * Math.cos(0.3), 0.032, -s * 0.05 * Math.sin(0.3), P2.lashBlack, 0.3);
  F.palm(-0.9, -0.88, 0.72);
  F.palm(0.92, -0.86, 0.66);
  bush(F, 0.9, 0.62, 1.1);
  // (seconde passe) le jardin de l'école : taros et bordure de corail, l'arrosoir ; le petit fare de palmes où l'ancien
  // raconte encore les étoiles ; la citerne ; les ardoises posées sur le banc
  F.box(0.56, 0.02, 0.24, 0.5, 0, 0.74, P1.coral);
  taroPatch(F.sub(0, 0.02, 0), 0.5, 0.74, 0.5, 0.18, seed);
  F.cyl(0.02, 0.024, 0.04, 6, 0.82, 0, 0.74, P3.iron);
  F.fig(0.3, 0.86, cloth(3, 4), 0, false, 'idle');
  const S = F.sub(-0.5, 0, 0.62);
  for (const [a2, b2] of [[-0.12, -0.08], [0.12, -0.08], [-0.12, 0.08], [0.12, 0.08]] as [number, number][]) S.cyl(0.008, 0.01, 0.18, 4, a2, 0, b2, P0.postD);
  fareRoof(S, 0, 0.18, 0, 0.16, 0.15, 0.16, { segs: 3 });
  S.box(0.26, 0.004, 0.18, 0, 0, 0, P1.mat);
  for (let i = 0; i < 3; i++) S.fig(-0.08 + i * 0.08, 0.04, cloth(3, i + 1), Math.PI, true);
  S.fig(0, -0.06, cloth(3, 0), 0, true);
  F.cyl(0.07, 0.07, 0.18, 8, -0.6, 0, -0.86, P3.iron);
  F.cyl(0.072, 0.072, 0.006, 8, -0.6, 0.12, -0.86, dark(P3.iron, 0.8));
  for (let k = 0; k < 3; k++) F.box(0.04, 0.004, 0.03, 0.66 + k * 0.05, 0.05, 0.18, 0x2c3a34, Math.PI / 2);
}

function school4(F: Fr) {
  // l'université : pelouse et allées ; le bâtiment des cours sous son grand toit en coque de béton blanc, enjambé de côtes
  // de bois lamellé, sa façade de lattes ; l'amphithéâtre rond couronné de lattes dressées ; le théâtre de plein air
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  F.box(1.3, 0.03, 0.62, -0.3, 0, -0.62, P4.concreteD);
  F.box(0.24, 0.004, 1.1, 0.3, 0.012, 0.4, P4.concrete);
  F.box(1.9, 0.004, 0.2, 0, 0.012, 0.88, P4.concrete);
  const G = F.sub(-0.3, 0.03, -0.64);
  G.box(1.1, 0.26, 0.4, 0, 0, 0, P4.concrete);
  G.box(1.0, 0.2, 0.01, 0, 0.03, 0.202, P4.glass, 0, true);
  for (let k = 0; k < 25; k++) G.box(0.01, 0.2, 0.03, -0.48 + k * 0.04, 0.03, 0.225, P4.glulam);
  for (const y of [0.02, 0.23]) G.box(1.04, 0.014, 0.04, 0, y, 0.225, P4.glulamD);
  // la grande frise de tapa sur le pignon
  const T = G.sub(-0.551, 0, 0, -Math.PI / 2);
  T.box(0.3, 0.18, 0.004, 0, 0.04, 0, P0.tapa);
  for (let k = 0; k < 5; k++) for (const [y, up] of [[0.09, true], [0.17, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.026, 3), -0.104 + k * 0.052, y, 0.004, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  hullRoof(G, 0, 0.26, 0, 0.72, 0.3, 0.22, P4.concrete, P4.concreteD);
  hullRibs(G, 0, 0.26, 0, [-0.33, -0.11, 0.11, 0.33], 0.3, 0.22);
  for (const s of [-1, 1]) G.add(new THREE.BoxGeometry(0.18, 0.008, 0.1), s * 0.22, 0.42, -0.12, P4.solar, 0, false, 0, -0.45);
  // l'amphithéâtre rond : tambour de béton, bande de verre, couronne de lattes de bois dressées, petit toit en coque
  const A = F.sub(0.56, 0.012, -0.46);
  A.cyl(0.24, 0.26, 0.26, 12, 0, 0, 0, P4.concrete);
  A.cyl(0.244, 0.244, 0.07, 12, 0, 0.12, 0, P4.glass, true);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; A.box(0.02, 0.4 + (i % 3) * 0.06, 0.014, Math.cos(a) * 0.272, 0, Math.sin(a) * 0.272, P4.glulam, Math.PI / 2 - a); }
  shell(A, 0, 0.26, 0, 0, [[0.27, 0], [0.19, 0.06], [0, 0.09]], P4.glulam, { segs: 6 });
  A.box(0.1, 0.14, 0.03, 0, 0, 0.25, P4.glass, 0, true);
  // le théâtre de plein air : gradins en arc, la scène, les étudiants assis, celle qui parle
  const cx = -0.4, cz = -0.22;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.14 + (i / 6) * 0.72), r = 0.3 + j * 0.1;
    F.box(0.12 + j * 0.03, 0.025 * (j + 1), 0.08, cx + Math.cos(a) * r, 0.012, cz + Math.sin(a) * r, j % 2 ? P4.concrete : P4.concreteD, Math.PI / 2 - a);
  }
  F.box(0.34, 0.03, 0.14, cx, 0.012, cz - 0.02, P4.glulamD);
  F.fig(cx, cz - 0.02, cloth(4, 3), 0, false, 'cheer', 0.042);
  for (let i = 0; i < 7; i++) { const j = i % 3, a = Math.PI * (0.2 + (i / 6) * 0.6), r = 0.3 + j * 0.1; F.fig(cx + Math.cos(a) * r, cz + Math.sin(a) * r, cloth(4, i), -Math.PI / 2 - a + Math.PI, true, 'idle', 0.012 + 0.025 * (j + 1)); }
  // les étudiants qui passent, bancs, vélos, lampadaires, la pirogue du club, palmiers, massifs
  for (let i = 0; i < 4; i++) F.fig(0.26 + (i % 2) * 0.1, 0.1 + i * 0.2, cloth(4, i + 2), i % 2 ? 0 : Math.PI);
  F.fig(-0.5, 0.86, cloth(4, 1), Math.PI / 2);
  for (const [x, z] of [[0.56, 0.36], [0.56, 0.62]] as [number, number][]) bench(F, x, z, -Math.PI / 2, P4.glulam);
  for (let k = 0; k < 4; k++) { const x = 0.06 + k * 0.07; F.box(0.012, 0.05, 0.1, x, 0.012, -0.1, P2.lashBlack); F.add(new THREE.TorusGeometry(0.026, 0.004, 3, 8).rotateY(Math.PI / 2), x, 0.04, -0.06, P2.lashBlack); }
  for (const [x, z] of [[0.16, 0.2], [0.44, 0.2], [0.16, 0.7], [0.44, 0.7]] as [number, number][]) modernLamp(F, x, z);
  vaa(F, 0.7, 0.86, 0, 0.42, P4.glulamD);
  for (const [x, z, h] of [[-0.9, -0.1, 0.72], [-0.9, 0.62, 0.66], [0.9, 0.06, 0.62]] as [number, number, number][]) { F.cyl(0.06, 0.05, 0.05, 7, x, 0, z, P4.concreteD); F.palm(x, z, h); }
  bush(F, -0.66, 0.48, 1); bush(F, -0.14, 0.48, 1, 0xf4f0e8); bush(F, 0.88, 0.36, 1.1);
  for (let i = 0; i < 6; i++) ti(F, -0.86 + i * 0.1, -0.24, 0.12, i % 2 === 0);
  // (passe de vie) les vélos des étudiants au râtelier, les planches du club de surf,
  // le massif devant l'amphithéâtre, les enfants
  for (let k = 0; k < 3; k++) bike(F, 0.1 + k * 0.08, -0.0, cloth(4, k), Math.PI / 2);
  surfboards(F, 0.86, 0.6, -Math.PI / 2, 3);
  flowerBed(F, -0.4, 0.66, 0.26, 0.1, 3140);
  kid(F, 0.62, 0.16, cloth(4, 2), 0.4, 'run'); kid(F, 0.7, 0.2, cloth(4, 4), -2.2, 'cheer');
}

function school5(F: Fr) {
  // le campus des cités-récifs : socle nacré, bassin, et le planétarium des navigateurs, longue coque nacrée que
  // ceinturent les anneaux du compas d'étoiles en néon violet (une coque, jamais une coupole)
  F.box(1.96, 0.03, 1.96, 0, 0, 0, P5.shellD);
  F.box(0.6, 0.004, 1.9, 0.68, 0.03, 0, WATER);
  for (let k = 0; k < 2; k++) {
    shell(F, -0.3, 0.03 + k * 0.05, -0.35, 0.5, [[0.5 - k * 0.1, 0], [0.5 - k * 0.1, 0.05]], k ? P5.weave : P5.shell, { segs: 6, cap: 'top' });
    shell(F, -0.3, 0.07 + k * 0.05, -0.35, 0.5, [[0.48 - k * 0.1, 0], [0.48 - k * 0.1, 0.014]], P5.algae, { segs: 6 });
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; F.add(new THREE.ConeGeometry(0.022, 0.04, 4), -0.3 + Math.cos(a) * 0.68 * (Math.abs(Math.cos(a)) > 0.3 ? 1 : 0.9), 0.084, -0.35 + Math.sin(a) * 0.44, 0x4f8a3e, a); }
  nacreShell(F, -0.3, 0.13, -0.35, 0.44, 0.28, 0.32);
  shell(F, -0.3, 0.45, -0.35, 0.44, [[0.19, 0], [0.1, 0.05], [0, 0.065]], P5.pearlGlass, { segs: 5, glow: true });
  F.add(new THREE.TorusGeometry(0.5, 0.008, 3, 26).rotateX(Math.PI / 2).scale(1.35, 1, 1), -0.3, 0.3, -0.35, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.46, 0.006, 3, 24).rotateX(Math.PI / 2 + 0.3).scale(1.35, 1, 1), -0.3, 0.44, -0.35, P5.neon2, 0, 'neon');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.sphere(0.016, -0.3 + Math.cos(a) * 0.64, 0.6 + (i % 2) * 0.08, -0.35 + Math.sin(a) * 0.4, P5.neon2, 1, 'neon'); }
  // l'aile des salles : pas de tour comme les maisons, une longue coque tressée couchée sur pilotis au-dessus du bassin,
  // sa passerelle, et la rangée de voiles solaires dressées sur son dos
  stilts(F, 0.66, -0.36, 0.34, 0.12, 0.16, P5.shellD, 0.012);
  nacreShell(F, 0.66, 0.16, -0.36, 0.34, 0.16, 0.2, P5.weave, { ry: Math.PI / 2 });
  F.box(0.24, 0.016, 0.08, 0.36, 0.22, -0.36, P5.pearlGlass, 0, true);
  for (let k = 0; k < 3; k++) solarSail(F, 0.66, 0.36, -0.7 + k * 0.32, 0.34, 0.6);
  // la place du savoir : la carte des étoiles qui luit dans le sol, les étudiants, les jardins, les voiles solaires
  F.add(new THREE.CircleGeometry(0.28, 14).rotateX(-Math.PI / 2), -0.2, 0.034, 0.56, P5.pearlGlass);
  F.add(new THREE.TorusGeometry(0.26, 0.006, 3, 18).rotateX(Math.PI / 2), -0.2, 0.036, 0.56, P5.neon, 0, 'neon');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, l = i % 2 ? 0.08 : 0.16; F.box(0.008, 0.004, l, -0.2 + Math.cos(a) * (0.26 - l / 2), 0.036, 0.56 + Math.sin(a) * (0.26 - l / 2), i % 2 ? P5.neon : P5.neon2, Math.PI / 2 - a, 'neon'); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; F.fig(-0.2 + Math.cos(a) * 0.36, 0.56 + Math.sin(a) * 0.3, cloth(5, i), -Math.PI / 2 - a, true, 'idle', 0.03); }
  F.fig(-0.2, 0.56, cloth(5, 2), 0.3, false, 'cheer', 0.036);
  for (const [x, z] of [[0.3, 0.3], [0.2, 0.86], [-0.7, 0.36]] as [number, number][]) F.fig(x, z, cloth(5, x * 7), 1.2, false, 'idle', 0.03);
  vaa(F, 0.7, 0.5, Math.PI / 2, 0.42, P5.shellD);
  for (const [x, z] of [[-0.9, 0.88], [-0.9, -0.9]] as [number, number][]) { F.cyl(0.07, 0.06, 0.06, 7, x, 0.03, z, P5.shell); F.palm(x, z, 0.66); }
  solarSail(F, 0.4, 0.03, 0.9, 0.5, -0.4);
  // (passe de vie) les jardins de coraux du bassin, les lanternes de nacre, les planches de surf, les enfants
  const D = F.sub(0, 0.03, 0);
  coralGarden(D, 0.7, 0.08, 0.16, 3150, 9);
  coralGarden(D, 0.7, 0.84, 0.1, 3151, 5);
  for (const [x, z] of [[0.3, 0.6], [-0.66, 0.84], [0.3, 0.04]] as [number, number][]) shellLamp(D, x, z, 0.26);
  surfboards(D, 0.34, 0.9, 0, 3);
  kid(D, 0.36, 0.4, cloth(5, 2), 0.8, 'run'); kid(D, 0.04, 0.26, cloth(5, 4), -2.0, 'cheer');
}

// ---------- La résidence du grand chef, qu'on garde à travers les âges ----------

/** Les trois gradins de basalte de la résidence, l'escalier ; rend la hauteur du dessus */
function chiefBase(F: Fr, seed: number, top = P1.coralD, tiers = 3): number {
  const T: [number, number, number, number][] = [[1.84, 1.36, -0.22, 0.07], [1.44, 1.0, -0.36, 0.07], [1.04, 0.7, -0.46, 0.07]];
  let y = 0;
  for (let i = 0; i < tiers; i++) {
    const [wd, d, w, h] = T[i];
    paepae(F.sub(0, y, 0), 0, w, wd, d, h, seed + i, i === tiers - 1 ? top : P0.basaltL, false);
    F.box(wd + 0.008, 0.012, d + 0.008, 0, y + h - 0.012, w, i % 2 ? P1.coral : P1.coralD);
    F.box(0.26 - i * 0.02, 0.07, 0.07, 0, y, w + d / 2 + 0.035, P0.basaltL);
    y += h;
  }
  return y;
}

/** Les deux grands poteaux gardiens au pied de l'escalier : sobres, gardés à tous les âges */
function guardians(F: Fr, h = 0.46) {
  for (const s of [-1, 1]) carvedPost(F, s * 0.24, 0.6, h, 0.026);
}

/** Plumes rouges et jaunes des grands chefs, corail blanc de la cour du marae */
const FEATHER_R = 0xb8302a, FEATHER_Y = 0xf0c040, CORAL_W = 0xece6d6;

/** Kāhili : l'étendard de plumes des chefs, un haut cylindre de plumes rouges et jaunes au bout de sa perche */
function kahili(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P1.carvedD);
  F.cyl(0.03, 0.026, h * 0.22, 7, u, h * 0.8, w, FEATHER_R);
  F.cyl(0.032, 0.032, 0.014, 7, u, h * 0.86, w, FEATHER_Y);
  F.sphere(0.024, u, h * 1.02, w, FEATHER_R, 0.8);
}

/** La flamme de plumes : une perche sculptée et sa longue bande rouge à liserés jaunes qui flotte au vent */
function featherStreamer(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.008, 0.01, h, 4, u, 0, w, P1.carvedD);
  F.sphere(0.016, u, h, w, FEATHER_Y);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.03, z], [0, 1, 0], 0.4, 0.8);
  sw.box(0.012, 0.32, 0.05, 0.01, -0.33, 0.03, FEATHER_R);
  for (const y of [-0.33, -0.18, -0.03]) sw.box(0.014, 0.014, 0.052, 0.01, y, 0.03, FEATHER_Y);
}

/** Un tiki de pierre : le corps trapu, la grosse tête, les yeux de nacre */
function stoneTiki(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.03, 0.034, h * 0.55, 6, u, 0, w, P0.basaltL);
  F.box(0.07, h * 0.42, 0.06, u, h * 0.55, w, P0.basaltL);
  F.box(0.074, 0.012, 0.064, u, h * 0.95, w, P0.basalt);
  for (const s of [-1, 1]) F.box(0.022, 0.016, 0.004, u + s * 0.018, h * 0.8, w + 0.031, P1.nacre);
  F.box(0.04, 0.012, 0.006, u, h * 0.66, w + 0.031, P0.basalt);
}

/** Un garde du chef, debout, sa cape de plumes rouges bordée de jaune sur le dos et sa lance */
function capedGuard(F: Fr, u: number, w: number, ry: number, up = 0) {
  F.fig(u, w, cloth(2, 3), ry, false, 'idle', up);
  const G = F.sub(u, up, w, ry);
  G.box(0.07, 0.09, 0.014, 0, 0.1, -0.03, FEATHER_R);
  G.box(0.074, 0.014, 0.016, 0, 0.1, -0.03, FEATHER_Y);
  G.cyl(0.004, 0.004, 0.3, 4, 0.04, 0, 0.02, P1.carvedD);
}

/**
 * Le marae du grand chef (Médiéval), sur le modèle de Mahaiatea (refait le 12 déc. 2026, l'auteur : « on dirait une
 * maison sur une colline ») : une large pyramide de six gradins bas de basalte, chaque marche coiffée de corail taillé,
 * l'escalier du milieu et ses tiki, la grande maison du chef au toit de palmes très haut, la cour de corail blanc
 */
function landmark2(F: Fr) {
  const seed = 3200, h = 0.065, w0 = -0.22;
  F.box(1.96, 0.01, 1.96, 0, 0, 0, CORAL_W);
  // les six gradins : le bloc de basalte, la marche de corail taillé qui le coiffe, les joints des pierres sur la face
  let y = 0.01;
  for (let i = 0; i < 6; i++) {
    const wd = 1.8 - i * 0.2, d = 1.38 - i * 0.16, front = w0 + d / 2;
    F.box(wd, h, d, 0, y, w0, i % 2 ? P0.basalt : dark(P0.basalt, 1.12));
    F.box(wd + 0.008, 0.012, d + 0.008, 0, y + h - 0.012, w0, i % 2 ? P1.coral : P1.coralD);
    const n = Math.round(wd / 0.26);
    for (let k = 1; k < n; k++) {
      const x = -wd / 2 + (k * wd) / n + (hash2(k, i, seed) - 0.5) * 0.04;
      if (Math.abs(x) < 0.14) continue;
      F.box(0.006, h - 0.016, 0.004, x, y + 0.004, front + 0.001, dark(P0.basalt, 0.7));
    }
    for (const s of [-1, 1]) F.box(0.004, h - 0.016, d * 0.5, s * (wd / 2 + 0.001), y + 0.004, w0 + (hash2(s, i, seed) - 0.5) * d * 0.3, dark(P0.basalt, 0.7));
    // l'escalier du milieu : une demi-marche de corail devant chaque gradin, ses deux rampes de basalte
    F.box(0.2, h * 0.5, 0.04, 0, y, front + 0.02, P1.coral);
    for (const s of [-1, 1]) F.box(0.03, h + 0.02, 0.08, s * 0.115, y, front + 0.01, P0.basaltL);
    y += h;
  }
  const top = y, wt = w0, front0 = w0 + 0.69;
  // les deux tiki de pierre au pied de l'escalier, les deux kāhili qui l'encadrent en haut
  for (const s of [-1, 1]) stoneTiki(F, s * 0.17, front0 + 0.08, 0.2);
  for (const s of [-1, 1]) kahili(F.sub(0, top, 0), s * 0.32, wt + 0.24, 0.42);
  // au sommet, la grande maison du chef : murs bas de bambou, poteaux sculptés, l'immense toit de palmes à deux pans
  // très raide, ses débords profonds, le faîtage lié de rouge et de noir ; la véranda devant, la frise de tapa
  const H = F.sub(0, top, wt - 0.06);
  H.box(0.62, 0.008, 0.46, 0, 0, 0.04, P1.mat);
  fareBody(H, 0.5, 0.11, 0.14, P0.bamboo, 0x2a2220, { roof: P0.thatch, R: 0.2, H: 0.6, lash: [P2.lashRed, P2.lashBlack], posts: P1.carved });
  for (const x of [-0.3, -0.1, 0.1, 0.3]) carvedPost(H, x, 0.2, 0.15, 0.012, false);
  tapa(H, 0, 0.12, 0.206, 0.7, 0.024);
  for (const s of [-1, 1]) { H.box(0.03, 0.06, 0.02, s * 0.3, 0.6, 0, P1.carvedD); H.sphere(0.018, s * 0.3, 0.65, 0, FEATHER_R); }
  // le chef sous la véranda, sa cape de plumes ; l'orateur à côté
  capedGuard(H, 0.02, 0.2, 0);
  H.fig(-0.16, 0.22, cloth(2, 1), 0.3, false, 'cheer');
  // sur les marches : deux gardes en cape de plumes, deux porteurs d'offrandes qui montent, les musiciens au pied
  for (const s of [-1, 1]) capedGuard(F, s * 0.2, w0 + 0.43, 0, 0.01 + h * 3);
  for (const [z, k] of [[front0 - 0.06, 1], [front0 - 0.22, 3]] as [number, number][]) {
    const up = 0.01 + h * k;
    F.fig(0.02, z, cloth(2, 2 + k), Math.PI, false, 'idle', up);
    F.box(0.06, 0.03, 0.05, 0.02, up + 0.24, z, P0.bamboo);
    F.sphere(0.022, 0.02, up + 0.28, z, 0xe0a040);
  }
  for (const s of [-1, 1]) { drum(F, s * 0.34, front0 + 0.12, 0.1); F.fig(s * 0.42, front0 + 0.14, cloth(2, 4 + s), -s * 1.2, true); }
  // la cour : les pierres dressées (unu) en rang, les flammes de plumes, les torches, les deux pirogues de cérémonie
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = s * (0.42 + i * 0.13), hh = 0.12 + hash2(i, s, seed) * 0.06;
    F.box(0.05, hh, 0.022, x, 0, front0 + 0.05, i % 2 ? P0.basaltL : P1.coral, (hash2(i, s + 3, seed) - 0.5) * 0.2);
  }
  for (const s of [-1, 1]) { featherStreamer(F, s * 0.92, front0 + 0.04, 0.62); featherStreamer(F, s * 0.92, w0 - 0.4, 0.55); }
  for (const s of [-1, 1]) { torch(F, s * 0.26, front0 + 0.22, 0.28); torch(F, s * 0.6, 0.86, 0.26); }
  for (const s of [-1, 1]) {
    canoeOnTrestles(F, s * 0.6, front0 + 0.3, 0, 0.6, P1.carved);
    // la haute proue et la poupe sculptées, relevées, et leur bande blanche de corail
    for (const e of [-1, 1]) F.box(0.016, 0.1, 0.03, s * 0.6 + e * 0.27, 0.07, front0 + 0.3, P1.carvedD, 0, false, -e * 0.35);
    F.box(0.4, 0.008, 0.044, s * 0.6, 0.08, front0 + 0.3, P1.nacre);
  }
  F.box(0.24, 0.004, 1 - front0, 0, 0.01, (front0 + 1) / 2, P1.coralD);
  // les palmiers aux angles de la cour
  for (const s of [-1, 1]) F.palm(s * 0.88, 0.86, 0.7);
}

function landmark3(F: Fr, v: number) {
  const seed = 3200, roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v % 3];
  // la cour du palais, sur les mêmes gradins de basalte que la résidence du grand chef
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  const y = chiefBase(F, seed, P1.coral);
  // le palais : deux étages de chaux et de bois peint, galeries sur tout le tour, toit de tôle arrondi aux deux bouts
  const G = F.sub(0, y, -0.5);
  G.box(0.86, 0.2, 0.3, 0, 0, 0, P3.lime);
  G.box(0.8, 0.18, 0.26, 0, 0.2, 0, P3.lime);
  G.box(0.98, 0.014, 0.5, 0, 0.2, 0.02, P0.post);
  for (const yy of [0, 0.2]) for (const x of [-0.27, -0.09, 0.09, 0.27]) {
    G.box(0.06, 0.11, 0.008, x, yy + 0.04, 0.152 - yy * 0.1, P3.win, 0, true);
    for (const t of [-1, 1]) G.box(0.026, 0.11, 0.006, x + t * 0.046, yy + 0.04, 0.154 - yy * 0.1, P3.paintGreen);
  }
  // les galeries : poteaux fins, balustrade, et la frise de tapa peinte sous l'égout
  for (let k = 0; k < 8; k++) { const x = -0.46 + k * 0.1314; G.box(0.014, 0.2, 0.014, x, 0, 0.26, P3.lime); G.box(0.012, 0.18, 0.012, x, 0.214, 0.26, P3.lime); }
  G.box(0.94, 0.04, 0.008, 0, 0.234, 0.264, P3.limeD);
  for (let k = 0; k < 18; k++) G.box(0.006, 0.04, 0.006, -0.44 + k * 0.052, 0.214, 0.264, P3.lime);
  G.add(new THREE.BoxGeometry(1.0, 0.01, 0.14).translate(0, 0, 0.07), 0, 0.2, 0.2, roof, 0, false, 0, 0.25);
  tapa(G, 0, 0.36, 0.133, 0.78, 0.026);
  ironRoof(G.sub(0, 0.38, 0), 0.62, 0.32, 0.26, roof);
  // le pavillon d'entrée, plus haut, et son petit toit arrondi ; la porte, l'escalier
  G.box(0.2, 0.46, 0.08, 0, 0, 0.17, P3.lime);
  G.box(0.21, 0.02, 0.09, 0, 0.44, 0.17, P3.limeD);
  ironRoof(G.sub(0, 0.46, 0.17), 0.06, 0.12, 0.14, roof);
  G.box(0.08, 0.15, 0.01, 0, 0, 0.212, P1.carvedD);
  G.box(0.06, 0.08, 0.008, 0, 0.26, 0.212, P3.win, 0, true);
  // le drapeau de l'île au sommet du pavillon
  flag(G, 0, 0.17, 0.32 + 0.6, P3.lime);
  // la cour : les poteaux gardiens d'autrefois, les gardes à la porte, la grille de chaux et de fer, les réverbères,
  // les massifs, l'allée et les palmiers en rang
  guardians(F, 0.42);
  for (const s of [-1, 1]) F.fig(s * 0.12, 0.7, cloth(3, 1), 0);
  F.box(0.24, 0.004, 0.34, 0, 0.012, 0.8, P1.coralD);
  for (let i = 0; i < 16; i++) { const x = -0.92 + i * 0.123; if (Math.abs(x) < 0.16) continue; F.box(i % 4 === 0 ? 0.04 : 0.012, i % 4 === 0 ? 0.14 : 0.1, i % 4 === 0 ? 0.04 : 0.012, x, 0, 0.94, i % 4 === 0 ? P3.lime : P2.lashBlack); }
  F.box(0.76, 0.01, 0.01, -0.55, 0.08, 0.94, P2.lashBlack); F.box(0.76, 0.01, 0.01, 0.55, 0.08, 0.94, P2.lashBlack);
  for (const s of [-1, 1]) { F.box(0.06, 0.2, 0.06, s * 0.16, 0, 0.94, P3.lime); gasLamp(F, s * 0.16, 0.94, 0.3); }
  for (const s of [-1, 1]) { bush(F, s * 0.5, 0.74, 1.2); bush(F, s * 0.72, 0.62, 1, 0xf4f0e8); bush(F, s * 0.32, 0.8, 0.9, 0xe0a040); }
  for (const [x, z, h] of [[-0.92, -0.6, 0.82], [0.92, -0.6, 0.82], [-0.92, 0.2, 0.74], [0.92, 0.2, 0.74]] as [number, number, number][]) F.palm(x, z, h);
  F.fig(-0.6, 0.86, cloth(3, 3), 2.4); F.fig(0.46, 0.86, cloth(3, 4), -0.6);
  F.fig(0.3, -0.06 + 0.0, cloth(3, 2), 0.3, false, 'idle', y);
  // (passe de vie) le massif de fleurs sur le gradin du bas, le vélo du messager, le chien du palais, les enfants
  flowerBed(F.sub(0, 0.07, 0), -0.58, 0.32, 0.24, 0.1, 3200);
  bike(F, 0.62, 0.8, roof, 0.4);
  dog(F, 0.24, 0.5, -0.6);
  kid(F, -0.36, 0.6, cloth(3, 2), 0.6, 'run'); kid(F, -0.26, 0.64, cloth(3, 4), -2.4, 'cheer');
}

/** La grande pirogue double sous sa verrière : l'objet que le musée garde */
function museumHall(F: Fr, glass: number, roofC: number, edge: number) {
  const G = F.sub(0, 0, 0);
  G.box(1.1, 0.3, 0.44, 0, 0, 0, glass, 0, true);
  for (let k = 0; k < 9; k++) G.box(0.016, 0.3, 0.46, -0.54 + k * 0.135, 0, 0, edge);
  G.box(1.12, 0.03, 0.46, 0, 0, 0, edge);
  paCanoe(G.sub(0, 0.03, 0), 0, 0.04, 0, 0.62);
  hullRoof(G, 0, 0.3, 0, 0.66, 0.34, 0.22, roofC, edge);
}

function landmark4(F: Fr) {
  const seed = 3200;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // les gradins de basalte d'autrefois, devenus le parvis du musée
  const y = chiefBase(F, seed, P4.concreteD, 2);
  // le musée des voyages : la grande verrière sous son toit en coque de bois lamellé, la pirogue double dedans
  const G = F.sub(-0.12, y, -0.48);
  museumHall(G, P4.glass, P4.glulam, P4.glulamD);
  hullRibs(G, 0, 0.3, 0, [-0.22, 0, 0.22], 0.34, 0.22);
  // la grande frise de tapa sur l'aile pleine, à gauche
  G.box(0.2, 0.3, 0.4, -0.64, 0, 0, P4.concrete);
  const T = G.sub(-0.64, 0, 0.201);
  T.box(0.18, 0.24, 0.004, 0, 0.03, 0, P0.tapa);
  for (let k = 0; k < 3; k++) for (const [yy, up] of [[0.09, true], [0.16, false], [0.23, true]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.026, 3), -0.055 + k * 0.055, yy, 0.004, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le bouquet de côtes de bois dressées, à droite, comme une case du Centre Tjibaou
  const R = F.sub(0.72, y, -0.56);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (0.06 + (i / 7) * 0.88), x = Math.cos(a) * 0.16, z = -Math.sin(a) * 0.14, h = 1.1 + Math.sin(a) * 0.5 - (i % 2) * 0.1;
    R.box(0.024, h, 0.018, x, 0, z, P4.glulam, -a + Math.PI / 2);
  }
  R.cyl(0.13, 0.13, 0.26, 8, 0, 0, -0.04, P4.concrete);
  shell(R, 0, 0.26, -0.04, 0, [[0.15, 0], [0.1, 0.05], [0, 0.07]], P4.glulam, { segs: 4 });
  // le parvis : les poteaux gardiens gardés, le guichet, les visiteurs, la pirogue à balancier exposée dehors
  guardians(F, 0.42);
  F.box(0.16, 0.14, 0.1, 0.62, 0, 0.62, P4.concrete);
  F.box(0.18, 0.016, 0.12, 0.62, 0.14, 0.62, P4.glulamD);
  F.box(0.1, 0.05, 0.008, 0.62, 0.07, 0.674, P4.glass, 0, true);
  for (const [x, z, r] of [[-0.3, 0.74, 0], [0.18, 0.82, Math.PI], [0.42, 0.7, 2.2], [-0.62, 0.62, 0.8], [0.0, 0.3, 0], [0.12, 0.2, 0.5]] as [number, number, number][]) F.fig(x, z, cloth(4, x * 11), r, false, 'idle', z < 0.4 ? y : 0);
  // la grande pirogue double, voile hissée, sur ses chevalets de béton devant le musée
  paCanoe(F.sub(0, 0.05, 0), -0.5, 0.8, 0.15, 0.6);
  for (const s of [-1, 1]) F.box(0.05, 0.05, 0.24, -0.5 + s * 0.16, 0, 0.8 - s * 0.024, P4.concreteD, 0.15);
  F.box(0.12, 0.06, 0.012, -0.12, 0, 0.92, P4.glulamD);
  // le petit car des visiteurs, les bancs, les lampadaires, les palmiers en jardinières
  const C = F.sub(0.6, 0, 0.86, 0);
  C.box(0.42, 0.13, 0.16, 0, 0.03, 0, P3.paintBlue);
  C.box(0.42, 0.05, 0.162, 0, 0.1, 0, P4.glass, 0, true);
  C.box(0.42, 0.012, 0.164, 0, 0.06, 0, P4.concrete);
  for (const x of [-0.13, 0.13]) for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateX(Math.PI / 2), x, 0.03, s * 0.08, P2.lashBlack);
  for (const s of [-1, 1]) { bench(F, s * 0.36, 0.48, 0, P4.glulam); modernLamp(F, s * 0.16, 0.9); }
  for (const [x, z, h] of [[-0.92, -0.86, 0.8], [0.92, -0.9, 0.74], [-0.92, 0.3, 0.7]] as [number, number, number][]) { F.cyl(0.06, 0.05, 0.05, 7, x, 0, z, P4.concreteD); F.palm(x, z, h); }
  bush(F, -0.88, 0.66, 1.1); bush(F, 0.36, 0.92, 1, 0xf4f0e8);
  // (seconde passe) les cordylines au bord du gradin, les drapeaux aux couleurs de l'île, l'affiche de l'exposition
  for (let i = 0; i < 6; i++) ti(F, -0.86 + i * 0.1, 0.5, 0.12, i % 2 === 0);
  for (const x of [0.34, 0.5]) flag(F, x, 0.5, 0.6, P4.steel);
  F.box(0.12, 0.16, 0.01, 0.82, 0.03, 0.56, P0.tapa);
  for (let k = 0; k < 3; k++) F.add(new THREE.CircleGeometry(0.02, 3), 0.78 + k * 0.04, 0.12, 0.566, k % 2 ? P0.tapaBrown : P0.tapaBlack, 0, false, Math.PI / 2);
  F.box(0.012, 0.03, 0.012, 0.82, 0, 0.56, P4.steel);
  // (passe de vie) la pirogue exposée sur ses tréteaux, le vélo d'un visiteur, le chien, les enfants
  canoeOnTrestles(F.sub(0, 0.07, 0), 0.5, 0.3, 0, 0.3, P1.carved);
  bike(F, -0.8, 0.88, cloth(4, 1), 0.3);
  dog(F, -0.12, 0.62, 0.8);
  kid(F, 0.0, 0.66, cloth(4, 2), 0.4, 'run'); kid(F, 0.1, 0.7, cloth(4, 4), -2.2, 'cheer');
}

/**
 * Voile en pince de crabe, celle des grandes pirogues : deux vergues qui s'ouvrent du pied vers le ciel, la toile
 * creusée entre elles, l'échancrure en haut. Tissée en bandes (bleu nuit, tressage, verre perle), les vergues de
 * nacre bordées de néon. Dessinée des deux côtés, pour être vue de partout
 */
function crabSail(F: Fr, u: number, v: number, w: number, h: number, wd: number, ry: number) {
  const G = F.sub(u, v, w, ry), NS = 5, NT = 6;
  const Lb = (t: number): [number, number] => [-wd * 0.32 * t - wd * 0.07 * Math.sin(Math.PI * t), h * t];
  const Rb = (t: number): [number, number] => [wd * 0.68 * t + wd * 0.1 * Math.sin(Math.PI * t), h * 0.84 * t];
  const P = (si: number, ti: number): number[] => {
    const s = si / NS, t = ti / NT, l = Lb(t), r = Rb(t);
    return [l[0] + (r[0] - l[0]) * s, l[1] + (r[1] - l[1]) * s - h * 0.22 * t * t * t * Math.sin(Math.PI * s), 0.07 * wd * Math.sin(Math.PI * s) * Math.sin(Math.PI * t)];
  };
  for (let ti = 0; ti < NT; ti++) {
    const pos: number[] = [];
    for (let si = 0; si < NS; si++) {
      const a = P(si, ti), b = P(si + 1, ti), c = P(si + 1, ti + 1), d = P(si, ti + 1);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.add(g, 0, 0, 0, ti === 1 ? P5.pearlGlass : ti === 3 || ti === 5 ? P1.nightBlue : ti % 2 ? P5.weave : P5.shell, 0, ti === 1);
  }
  // les deux vergues de nacre, en quatre tronçons courbes, leur bout de néon
  for (const E of [Lb, Rb]) for (let k = 0; k < 4; k++) {
    const [x0, y0] = E(k / 4), [x1, y1] = E((k + 1) / 4);
    pole(G, [x0, y0, 0], [x1, y1, 0], 0.012, k === 3 ? P5.neon : P5.shellD);
  }
}

/**
 * Le Musée des voyages, monument des Cités-Récifs : une immense pirogue double de nacre posée au-dessus d'un bassin,
 * dont les deux coques abritent les galeries, sous deux voiles géantes en pince de crabe qu'on voit de toute l'île.
 * Devant, le compas d'étoiles et la vraie pirogue d'origine. Pas une tour : la tour-récif, c'est la maison
 */
function landmark5(F: Fr) {
  const seed = 3200;
  F.box(1.96, 0.02, 1.96, 0, 0, 0, P5.shellD);
  // le premier gradin de basalte, gardé comme une relique, et le bassin de lagon sur lequel la pirogue semble flotter
  const y0 = chiefBase(F.sub(0, 0.02, 0), seed, P5.shellD, 1) + 0.02;
  F.box(1.62, 0.02, 0.86, 0, y0, -0.24, P5.shell);
  F.box(1.54, 0.006, 0.78, 0, y0 + 0.02, -0.24, WATER);
  // les deux coques : longues, galbées, leurs bandes de galeries en verre perle, leurs proues relevées et sculptées
  const yH = y0 + 0.2, zc = -0.24, gap = 0.22, Lh = 1.0;
  for (const sz of [-1, 1]) {
    const z = zc + sz * gap;
    shell(F, 0, yH, z, Lh, [[0.04, 0], [0.1, 0.06], [0.115, 0.14], [0.11, 0.18]], P5.shell, { segs: 4 });
    shell(F, 0, yH + 0.09, z, Lh, [[0.112, 0], [0.114, 0.035]], P5.pearlGlass, { segs: 4, glow: true });
    shell(F, 0, yH + 0.06, z, Lh, [[0.104, 0], [0.108, 0.008]], P5.neon, { segs: 4, glow: 'neon' });
    for (const sx of [-1, 1]) {
      // la proue et la poupe qui se relèvent en manu, leur tête sculptée, l'œil de nacre
      const x = sx * (Lh / 2 + 0.1);
      pole(F, [sx * (Lh / 2 + 0.02), yH + 0.12, z], [x, yH + 0.38, z], 0.035, P5.shellD);
      F.sphere(0.04, x + sx * 0.01, yH + 0.4, z, P5.weave, 1.3);
      F.sphere(0.012, x + sx * 0.03, yH + 0.41, z + 0.03 * sz, P1.nacre);
    }
    // les pylônes qui la portent au-dessus de l'eau
    for (const x of [-0.36, 0, 0.36]) F.cyl(0.016, 0.024, 0.2, 5, x, y0 + 0.02, z, P5.shellD);
  }
  // le pont entre les coques, ses lisses de néon, la petite case de pont (le fale du navigateur), ses lanternes
  F.box(0.92, 0.018, gap * 2 + 0.06, 0, yH + 0.18, zc, P5.weave);
  for (let k = 0; k < 7; k++) F.box(0.006, 0.02, gap * 2 + 0.06, -0.42 + k * 0.14, yH + 0.18, zc, P5.shellD);
  for (const sz of [-1, 1]) F.box(0.92, 0.004, 0.004, 0, yH + 0.24, zc + sz * (gap + 0.03), P5.neon, 0, 'neon');
  nacreShell(F, 0.06, yH + 0.198, zc, 0.12, 0.1, 0.12, P5.weave, { neon: false });
  for (const x of [-0.38, 0.4]) { F.cyl(0.004, 0.004, 0.08, 3, x, yH + 0.2, zc + 0.24, P5.shellD); F.sphere(0.014, x, yH + 0.29, zc + 0.24, P5.neon2, 1, 'neon'); }
  // les deux voiles géantes, la grande à l'arrière ; leurs mâts, les haubans de lumière, la flamme du blason au sommet
  const deck = yH + 0.2;
  for (const [x, h, wd, ry] of [[-0.22, 1.08, 0.62, 0.35], [0.26, 1.32, 0.72, 0.25]] as [number, number, number, number][]) {
    crabSail(F, x, deck, zc, h, wd, ry);
    F.cyl(0.012, 0.016, h * 0.5, 5, x, deck, zc, P5.shellD);
    for (const sz of [-1, 1]) pole(F, [x, deck + h * 0.48, zc], [x + 0.05, deck, zc + sz * (gap + 0.02)], 0.003, P5.neon2);
  }
  {
    const tip = F.sub(0.26, deck, zc, 0.25), tx = -0.72 * 0.32 - 0.0, ty = 1.32;
    tip.box(0.004, 0.1, 0.004, tx, ty, 0, P5.shellD);
    tip.box(0.1, 0.05, 0.004, tx + 0.05, ty + 0.05, 0, TEAM_FLAG);
  }
  // le parvis : le compas d'étoiles de pierres et de néon, la pirogue d'origine sur son socle au centre
  const cz = 0.62;
  F.add(new THREE.CircleGeometry(0.32, 16).rotateX(-Math.PI / 2), 0, 0.022, cz, P5.shell);
  F.add(new THREE.TorusGeometry(0.3, 0.006, 3, 20).rotateX(Math.PI / 2), 0, 0.026, cz, P5.neon, 0, 'neon');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.026, i % 2 ? 0.03 : 0.06, 0.026, Math.cos(a) * 0.27, 0.022, cz + Math.sin(a) * 0.27, i % 2 ? P5.shellD : P0.basalt); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.005, 0.004, i % 2 ? 0.1 : 0.2, Math.cos(a) * 0.12, 0.026, cz + Math.sin(a) * 0.12, P5.neon2, Math.PI / 2 - a, 'neon'); }
  F.box(0.36, 0.04, 0.14, 0, 0.022, cz, P5.shellD);
  F.box(0.34, 0.004, 0.12, 0, 0.062, cz, P5.pearlGlass, 0, true);
  paCanoe(F.sub(0, 0.064, 0), 0, cz, 0, 0.3, { sail: false });
  // les poteaux gardiens d'autrefois de part et d'autre de l'escalier, les visiteurs, les enfants
  for (const s of [-1, 1]) carvedPost(F.sub(0, 0.02, 0), s * 0.22, 0.32, 0.42, 0.026);
  for (const [x, z, r] of [[-0.36, 0.66, 0.6], [0.36, 0.7, -0.6], [0.12, 0.92, Math.PI], [-0.62, 0.3, 1.0], [0.6, 0.36, -1.2], [-0.2, 0.86, 2.4]] as [number, number, number][]) F.fig(x, z, cloth(5, x * 13), r, false, 'idle', 0.02);
  F.fig(-0.1, -0.24, cloth(5, 3), 1.2, false, 'cheer', yH + 0.2);
  F.fig(0.36, -0.2, cloth(5, 1), -2.0, false, 'idle', yH + 0.2);
  kid(F.sub(0, 0.02, 0), -0.46, 0.62, cloth(5, 2), 0.4, 'run'); kid(F.sub(0, 0.02, 0), 0.46, 0.58, cloth(5, 4), -2.2, 'cheer');
  // les bassins des côtés et leurs coraux, les palmiers sur leurs bacs, les lanternes de nacre, la nacelle de la boutique
  for (const s of [-1, 1]) { F.box(0.3, 0.03, 0.36, s * 0.78, 0.02, 0.66, P5.shell); F.box(0.26, 0.004, 0.32, s * 0.78, 0.05, 0.66, WATER); coralGarden(F.sub(0, 0.05, 0), s * 0.78, 0.66, 0.09, 3220 + s, 5); }
  for (const [x, z] of [[-0.9, 0.2], [0.88, -0.86]] as [number, number][]) { F.cyl(0.07, 0.06, 0.06, 7, x, 0.02, z, P5.shell); F.palm(x, z, 0.66); }
  for (const [x, z] of [[-0.5, 0.36], [0.5, 0.36], [-0.5, 0.9], [0.5, 0.9]] as [number, number][]) shellLamp(F.sub(0, 0.02, 0), x, z, 0.26);
  stilts(F, 0.66, 0.24, 0.06, 0.1, 0.14, P5.shellD, 0.009);
  nacreShell(F, 0.66, 0.15, 0.24, 0.06, 0.11, 0.12, P5.weave, { ry: -0.5 });
  surfboards(F.sub(0, 0.02, 0), -0.7, 0.92, 0, 3);
}

// ---------- La râperie de coco et l'huilerie de coprah ----------

/** Le tabouret à râper : l'assise, la planche inclinée et sa dent de nacre ; le bol dessous */
function grater(F: Fr, u: number, w: number, ry: number) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.06, 0.03, 0.05, -0.03, 0, 0, P0.post);
  G.add(new THREE.BoxGeometry(0.1, 0.012, 0.03).translate(0.05, 0, 0), 0.0, 0.03, 0, P0.post, 0, false, 0.35);
  G.box(0.012, 0.012, 0.024, 0.098, 0.064, 0, P1.nacre);
  kumete(G, 0.11, 0, P0.tapa, 0.026);
}

/** Claie de bambou où sèche le coprah : les demi-noix, chair au ciel */
function copraRack(F: Fr, u: number, w: number, ry: number, len = 0.4, flesh = P0.tapa) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) for (const t of [-1, 1]) G.cyl(0.006, 0.007, 0.08, 4, s * len * 0.45, 0, t * 0.06, P0.postD);
  G.box(len, 0.008, 0.14, 0, 0.08, 0, P0.bamboo);
  const n = Math.round(len / 0.05);
  for (let i = 0; i < n; i++) for (const t of [-1, 1]) {
    const x = -len / 2 + (i + 0.5) * (len / n), z = t * 0.035;
    G.sphere(0.02, x, 0.088, z, COCO, 0.5);
    G.add(new THREE.CircleGeometry(0.016, 6).rotateX(-Math.PI / 2), x, 0.099, z, flesh);
  }
}

/** Une perche droite d'un point à un autre (repère local), pour les trépieds et les pilons penchés */
function pole(F: Fr, a: [number, number, number], b: [number, number, number], r: number, c: number) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, 4).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Mortier de bois et son long pilon penché, celle qui pile debout à côté */
function mortar(F: Fr, u: number, w: number, ry: number, k: number) {
  const G = F.sub(u, 0, w, ry);
  G.cyl(0.04, 0.034, 0.08, 7, 0, 0, 0, P1.carved);
  G.cyl(0.032, 0.032, 0.004, 7, 0, 0.08, 0, P0.tapa);
  pole(G, [0, 0.06, 0], [0.05, 0.34, 0], 0.008, P0.post);
  G.fig(0.09, 0, cloth(2, k), -Math.PI / 2, false, k % 2 ? 'cheer' : 'idle');
}

function mill2(F: Fr) {
  const seed = 3300;
  sand(F, seed, 8, 0.85);
  // la râperie à ciel ouvert, sans maison : la grande aire de séchage de terre battue, ses nattes en rangs, les demi-noix
  // de coprah chair au soleil
  F.box(1.24, 0.006, 0.74, -0.2, 0, -0.44, dark(P0.sand, 0.85));
  for (let i = 0; i < 4; i++) F.box(1.12, 0.004, 0.13, -0.2, 0.006, -0.7 + i * 0.17, i % 2 ? P1.mat : dark(P1.mat, 0.9));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {
    const x = -0.68 + j * 0.16 + (i % 2) * 0.05, z = -0.7 + i * 0.17;
    F.sphere(0.022, x, 0.01, z, COCO, 0.45);
    F.add(new THREE.CircleGeometry(0.017, 5).rotateX(-Math.PI / 2), x, 0.021, z, P0.tapa);
  }
  F.fig(-0.4, -0.52, cloth(2, 2), 0.4, false, 'idle');
  F.fig(0.1, -0.36, cloth(2, 4), -2.2, true);
  // le grand trépied où l'on tord la fibre pour presser la crème de coco : trois hautes perches, la corde, le paquet de
  // fibre, le bol de bois dessous, les deux qui tordent
  const P = F.sub(0.62, 0, -0.32), top: [number, number, number] = [0, 0.78, 0];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.3; pole(P, [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], top, 0.011, P0.postD); }
  P.box(0.03, 0.03, 0.03, 0, 0.76, 0, P0.sennit);
  P.cyl(0.003, 0.003, 0.36, 3, 0, 0.42, 0, P0.sennit);
  P.cyl(0.018, 0.026, 0.12, 6, 0, 0.3, 0, P0.sennit);
  P.cyl(0.006, 0.006, 0.18, 3, 0, 0.34, 0, P0.postD);
  kumete(P, 0, 0, OIL, 0.05);
  for (const s of [-1, 1]) P.fig(s * 0.1, 0.02, cloth(2, s + 2), s > 0 ? -Math.PI / 2 : Math.PI / 2, false, 'cheer');
  // devant : les mortiers où l'on pile la pulpe, celles qui râpent assises sous l'auvent de palmes plat, les noix
  for (const [x, z, r, k] of [[-0.62, 0.26, 0.3, 1], [-0.34, 0.4, -0.2, 2], [-0.06, 0.26, 0.5, 3]] as [number, number, number, number][]) mortar(F, x, z, r, k);
  const A = F.sub(0.42, 0, 0.5);
  for (const [a, b] of [[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.14], [0.2, 0.14]] as [number, number][]) A.cyl(0.008, 0.01, 0.22, 4, a, 0, b, P0.postD);
  A.box(0.48, 0.016, 0.36, 0, 0.22, 0, P0.thatch);
  A.box(0.5, 0.03, 0.006, 0, 0.2, 0.18, P0.thatchD);
  for (let i = 0; i < 3; i++) { const x = -0.12 + i * 0.12; grater(A, x, -0.02, -Math.PI / 2); A.fig(x, -0.08, cloth(2, i), 0, true); }
  copraRack(F, -0.4, 0.74, 0.0, 0.36);
  cocos(F, 0.84, 0.36, 9);
  F.fig(0.06, 0.84, cloth(2, 2), 0.2, false, 'run');
  K.wickerBasket(F.p, ...F.at(0.16, 0.8), COCO, 0.8);
  // derrière : la palissade, la pirogue chargée de noix, les cocotiers et le grimpeur ; 
  palisade(F, [[-0.95, -0.2], [-0.95, -0.95], [0.3, -0.95]], 0.18, 0.1, 6);
  vaa(F, 0.66, -0.86, 0.1, 0.34);
  for (let k = 0; k < 4; k++) F.sphere(0.02, 0.58 + k * 0.05, 0.06, -0.86, COCO);
  F.palm(0.9, 0.06, 0.72);
  F.fig(0.91, 0.1, cloth(2, 1), Math.PI, false, 'idle', 0.32);
  // le grenier à coprah sur ses hauts pilotis, hors d'atteinte des rats : plancher de bambou, sacs, toit de palmes à pignon
  const L = F.sub(-0.76, 0, 0.02);
  for (const a of [-0.12, 0.12]) for (const b of [-0.09, 0.09]) { L.cyl(0.012, 0.014, 0.4, 5, a, 0, b, P0.postD); L.cyl(0.03, 0.03, 0.008, 6, a, 0.3, b, P1.nacre); }
  L.box(0.32, 0.016, 0.24, 0, 0.4, 0, P0.bamboo);
  L.box(0.28, 0.12, 0.2, 0, 0.416, 0, P1.mat);
  fareRoof(L, 0, 0.536, 0, 0.12, 0.18, 0.18, { segs: 3 });
  for (let k = 0; k < 5; k++) L.add(new THREE.BoxGeometry(0.012, 0.012, 0.11).translate(0, 0, 0.055), 0.14, 0.03 + k * 0.08, 0.13, P0.post, 0, false, 0, -0.35);
}

function mill3(F: Fr, v: number) {
  const seed = 3310, roof = [P3.paintGreen, dark(P3.paintGreen, 0.85), P3.paintGreen][v % 3];
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P1.coralD);
  // l'huilerie : grand corps de chaux de corail, toit de tôle peinte en vert, frise de tapa, grandes portes
  const G = F.sub(-0.14, 0.012, -0.5);
  G.box(1.08, 0.34, 0.46, 0, 0, 0, P3.lime);
  G.box(1.1, 0.04, 0.48, 0, 0, 0, P3.limeD);
  tapa(G, 0, 0.3, 0.233, 1.04, 0.028);
  ironRoof(G.sub(0, 0.34, 0), 0.78, 0.32, 0.28, roof);
  for (const x of [-0.42, -0.26, 0.26, 0.42]) { G.box(0.08, 0.13, 0.01, x, 0.12, 0.231, P3.win, 0, true); G.box(0.09, 0.012, 0.014, x, 0.115, 0.235, P3.limeD); }
  G.box(0.26, 0.24, 0.012, 0, 0, 0.232, dark(roof, 0.8));
  G.box(0.24, 0.22, 0.006, 0.02, 0, 0.24, P2.lashBlack);
  G.box(0.3, 0.05, 0.01, 0, 0.25, 0.236, roof);
  // dans l'ouverture : les cuves d'huile qui luisent, l'ouvrier
  G.cyl(0.05, 0.05, 0.1, 7, -0.04, 0, 0.18, P3.iron); G.cyl(0.046, 0.046, 0.004, 7, -0.04, 0.1, 0.18, OIL, true);
  G.fig(0.07, 0.3, cloth(3, 1), 0.4);
  // la salle des machines : le volant qui tourne, la cheminée qui fume
  const M = F.sub(0.66, 0.012, -0.5);
  M.box(0.3, 0.24, 0.3, 0, 0, 0, P3.limeD);
  ironRoof(M.sub(0, 0.24, 0), 0.08, 0.18, 0.12, dark(P3.paintGreen, 0.8));
  M.add(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 12).rotateX(Math.PI / 2), 0.0, 0.14, 0.17, P2.lashBlack);
  M.add(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 6).rotateX(Math.PI / 2), 0.0, 0.14, 0.17, P3.iron);
  for (let k = 0; k < 4; k++) M.add(new THREE.BoxGeometry(0.18, 0.008, 0.006), 0, 0.14, 0.18, P3.iron, 0, false, k * Math.PI / 4);
  M.cyl(0.05, 0.065, 0.92, 8, 0.06, 0, -0.06, P3.lime);
  for (const h of [0.3, 0.6, 0.88]) M.cyl(0.058, 0.058, 0.03, 8, 0.06, h, -0.06, P3.paintRust);
  M.smoke(0.06, 0.98, -0.06, 2);
  // devant : les séchoirs à coprah sous leurs toits de tôle qui roulent sur des rails, les sacs, les fûts, la charrette
  for (const [x, open] of [[-0.56, 0.2], [0.04, -0.14]] as [number, number][]) {
    const D = F.sub(x, 0.012, 0.32);
    for (const s of [-1, 1]) D.box(0.52, 0.012, 0.012, 0, 0.1, s * 0.12, P3.iron);
    for (const t of [-1, 1]) for (const s of [-1, 1]) D.box(0.014, 0.1, 0.014, t * 0.24, 0, s * 0.12, P0.postD);
    D.box(0.5, 0.01, 0.22, 0, 0.1, 0, P0.postD);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) D.sphere(0.016, -0.22 + i * 0.055, 0.112, -0.07 + j * 0.07, (i + j) % 3 ? P3.copra : dark(P3.copra, 0.8), 0.45);
    D.add(new THREE.BoxGeometry(0.3, 0.01, 0.3).translate(0, 0, 0), open, 0.2, 0, P3.iron, 0, false, 0.0, 0);
    D.box(0.3, 0.012, 0.01, open, 0.19, 0.15, dark(P3.iron, 0.8));
    D.box(0.3, 0.012, 0.01, open, 0.19, -0.15, dark(P3.iron, 0.8));
  }
  F.fig(-0.3, 0.56, cloth(3, 2), Math.PI, false, 'cheer');
  F.fig(0.3, 0.6, cloth(3, 4), -2.6);
  // les sacs de coprah empilés, les fûts d'huile, la charrette à bras, le réverbère, le peseur et sa bascule
  for (let i = 0; i < 6; i++) F.sphere(0.045, 0.56 + (i % 3) * 0.08, 0.035 + Math.floor(i / 3) * 0.06, 0.06, P3.copra, 0.7);
  for (let i = 0; i < 4; i++) { const x = 0.56 + (i % 2) * 0.1, z = 0.66 + Math.floor(i / 2) * 0.1; F.cyl(0.04, 0.04, 0.1, 8, x, 0, z, i % 2 ? P3.paintRust : P3.iron); F.cyl(0.042, 0.042, 0.008, 8, x, 0.05, z, dark(P3.iron, 0.7)); }
  const C = F.sub(-0.66, 0, 0.84, 0.4);
  C.box(0.22, 0.05, 0.14, 0, 0.06, 0, P0.post);
  for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 8).rotateX(Math.PI / 2), 0, 0.06, s * 0.08, P0.postD);
  C.rod(0.005, 0.2, 0.18, 0.08, 0.05, P0.post); C.rod(0.005, 0.2, 0.18, 0.08, -0.05, P0.post);
  for (let k = 0; k < 3; k++) C.sphere(0.04, -0.06 + k * 0.06, 0.13, 0, P3.copra, 0.7);
  gasLamp(F, 0.3, 0.2);
  F.box(0.08, 0.06, 0.08, 0.86, 0, 0.24, P3.iron); F.cyl(0.006, 0.006, 0.12, 4, 0.86, 0.06, 0.24, P3.iron); F.box(0.08, 0.006, 0.02, 0.86, 0.18, 0.24, P3.iron);
  F.fig(0.84, 0.36, cloth(3, 3), Math.PI);
  F.palm(-0.92, -0.92, 0.8);
  F.palm(-0.92, 0.3, 0.7);
  F.palm(0.3, -0.94, 0.66);
  // (seconde passe) les rails du wagonnet qui part vers le port, son wagonnet de sacs
  for (const t of [-1, 1]) F.box(0.012, 0.008, 1.0, 0.36 + t * 0.05, 0.012, 0.4, P3.iron);
  for (let k = 0; k < 9; k++) F.box(0.14, 0.008, 0.02, 0.36, 0.008, -0.06 + k * 0.11, P0.postD);
  F.box(0.14, 0.06, 0.18, 0.36, 0.04, 0.82, P3.paintRust);
  for (let k = 0; k < 3; k++) F.sphere(0.035, 0.36, 0.11, 0.76 + k * 0.06, P3.copra, 0.7);
  for (let i = 0; i < 6; i++) { const h = (k: number) => hash2(i, k, seed); F.sphere(0.02, -0.86 + h(1) * 0.12, 0.012, 0.56 + h(2) * 0.1, COCO); }
  // (passe de vie) les poules qui picorent les miettes de coprah, le chien couché, le vélo du peseur, le linge derrière
  hen(F, -0.6, 0.62, 0.6); hen(F, -0.52, 0.68, -1.8, 0xe8e0d0);
  dog(F, 0.06, 0.84, 0.4, 0xc8a070, true);
  bike(F, 0.72, 0.4, roof, -0.4);
  clothesLine(F, -0.3, -0.86, 0, 0.3);
}

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  if (size < 2) return false;
  switch (kind) {
    case 'health':
      if (age === 4) return false;
      [health0, health1, health2, (G: Fr) => health3(G, o.v), () => false, health5][age](F);
      return true;
    case 'school': [school0, school1, school2, (G: Fr) => school3(G, o.v), school4, school5][age](F); return true;
    case 'landmark':
      if (age < 2) return false;
      [landmark2, (G: Fr) => landmark3(G, o.v), landmark4, landmark5][age - 2](F);
      return true;
    case 'mill':
      if (age < 2 || age > 3) return false;
      if (age === 2) mill2(F); else mill3(F, o.v);
      return true;
  }
  return false;
}


