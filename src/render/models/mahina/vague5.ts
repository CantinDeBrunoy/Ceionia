import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { COCO, Fr, K, LAMP, P0, P1, P2, P3, P4, P5, TARO, WATER, bush, carvedPost, cloth, cocos, dark, drum, fareRoof, hullRoof, ironRoof, nacreShell, paepae, sand, shell, solarSail, stadium, stilts, tapa, tapaFrame, taroPatch, torch, umu, vaa } from './kit';
import { PA, doubleCanoe as paCanoe, kumara, palisade, pataka, terrace, whare } from './pa';
import { bike, breadfruit, canoeOnTrestles, car, coralGarden, dog, flowerBed, gourds as ipu, hammock, hen, kavaBowl, kid, pig, rolledMats, shellLamp, stonePath, surfboards } from './vie';

/**
 * Vague 5 des Mahina : les services et les maisons du chef. L'enclos des bêtes (cochons, poules et chiens, les bêtes des
 * îles), la maison du chef aux âges 2 à 5 (la plus belle maison de son âge, jamais la silhouette de la maison), les
 * guetteurs et leurs vigies, le poste des gardes, la maison des explorateurs (les voyageurs qui partent avec plantes et
 * bêtes), et le lieu du conseil : fale fono rond de l'Antiquité, grande maison ouverte du conseil au pā, fale fono moderne
 * sous son dôme. Toutes en 2 × 2 : origine au centre du lot, façade vers +z, le lot va de -1 à 1. Paires et noms :
 * `src/civ-mahina/vague5.ts`
 */

const MUD = 0x5a4434, SKIN = 0x8e5e40, BIRD = 0x23201f, OIL = 0xd8b04a;

// ---------- Petites pièces de la vague ----------

/** Une perche droite d'un point à un autre (repère local), pour les trépieds, les échelles et les tours liées */
function pole(F: Fr, a: [number, number, number], b: [number, number, number], r: number, c: number) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, 4).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Un triangle plein vu des deux côtés (pignons, fanions) */
function tri2(F: Fr, a: number[], b: number[], c: number[], col: number, u = 0, v = 0, w = 0, ry = 0) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3));
  F.add(g, u, v, w, col, ry);
}

/**
 * Abri en A, son toit de palmes jusqu'au sol (faîte le long de x, longueur len, demi-largeur hw, hauteur h) : deux pans en
 * rangs de bottes de teintes inégales, le pignon de nattes au fond, l'avant ouvert, la perche du faîte qui dépasse
 */
function aFrame(F: Fr, u: number, w: number, ry: number, len: number, hw: number, h: number, seed: number, c = P0.thatch) {
  const G = F.sub(u, 0, w, ry), L = Math.hypot(hw, h), a = Math.atan2(h, hw), rows = 4;
  const tints = [c, dark(c, 0.86), new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.5).getHex(), dark(c, 0.93)];
  for (const s of [-1, 1]) {
    const nY = hw / L, nZ = (s * h) / L;
    G.add(new THREE.BoxGeometry(len, 0.016, L).rotateX(s * a), 0, h / 2, (s * hw) / 2, dark(c, 0.78));
    for (let j = 0; j < rows; j++) {
      const t = (j + 0.5) / rows, y = h * (1 - t), z = s * hw * t, off = 0.012 + j * 0.002;
      for (let x = -len / 2, i = 0; x < len / 2 - 0.01; i++) {
        const hh = (k: number) => hash2(i, j * 9 + k + (s > 0 ? 0 : 50), seed), bw = Math.min(0.05 + hh(1) * 0.05, len / 2 - x);
        G.add(new THREE.BoxGeometry(bw - 0.004, 0.012, L / rows + 0.03).rotateX(s * a), x + bw / 2, y + nY * off, z + nZ * off, tints[Math.floor(hh(2) * tints.length)]);
        x += bw;
      }
    }
  }
  tri2(G, [-len / 2 + 0.01, 0, -hw], [-len / 2 + 0.01, 0, hw], [-len / 2 + 0.01, h, 0], P1.mat);
  G.rod(0.011, len + 0.1, 0, h + 0.012, 0, P0.postD);
  for (const s of [-1, 1]) G.box(0.012, h + 0.03, 0.012, (s * len) / 2, 0, 0, P0.post);
}

/** Appentis de palmes sur trois poteaux, penché vers l'arrière (le long de x, ouvert vers +z) */
function leanTo(F: Fr, u: number, w: number, ry: number, len: number, d: number, h: number, c = P0.thatch) {
  const G = F.sub(u, 0, w, ry), a = Math.atan2(h * 0.55, d), L = Math.hypot(h * 0.55, d);
  for (let k = 0; k < 3; k++) { const x = -len / 2 + 0.02 + (k * (len - 0.04)) / 2; G.cyl(0.01, 0.012, h, 5, x, 0, d / 2, P0.post); G.cyl(0.009, 0.011, h * 0.45, 5, x, 0, -d / 2, P0.postD); }
  G.add(new THREE.BoxGeometry(len + 0.06, 0.02, L + 0.04).rotateX(a), 0, h * 0.72, 0, c);
  for (let k = 0; k < 3; k++) G.add(new THREE.BoxGeometry(len + 0.07, 0.014, 0.05).rotateX(a), 0, h * 0.45 + 0.012 + k * h * 0.2, d / 2 - 0.03 - k * d * 0.36, k % 2 ? dark(c, 0.86) : new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.4).getHex());
  G.box(len + 0.06, 0.04, 0.012, 0, h - 0.03, d / 2 + 0.02, dark(c, 0.7));
}

/** Petit cochon (les porcelets qui suivent la truie) */
function piglet(F: Fr, u: number, w: number, ry = 0, c = 0x6a4a3a) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.IcosahedronGeometry(0.016, 0).scale(1.4, 0.85, 0.9), 0, 0.018, 0, c);
  G.sphere(0.01, 0.024, 0.02, 0, c);
  G.box(0.005, 0.01, 0.005, 0, 0, 0, dark(c, 0.7));
}

/** Frégate apprivoisée (les messagers des voyageurs) : corps noir, longues ailes coudées, queue fourchue, gorge rouge */
function frigate(F: Fr, u: number, v: number, w: number, ry = 0, open = false) {
  const G = F.sub(u, v, w, ry);
  G.box(0.036, 0.016, 0.016, 0, 0.004, 0, BIRD);
  G.box(0.012, 0.012, 0.012, 0.022, 0.016, 0, P0.tapaBlack);
  G.box(0.014, 0.003, 0.003, 0.034, 0.018, 0, 0x7a7068);
  G.box(0.008, 0.008, 0.008, 0.016, 0.002, 0, 0xb8302a);
  G.box(0.024, 0.002, 0.012, -0.028, 0.012, 0, BIRD);
  // les ailes : ouvertes en vol, en long coude, ou repliées le long du corps
  if (open) G.add(new THREE.BoxGeometry(0.012, 0.003, 0.14), 0, 0.018, 0, BIRD, 0, false, 0, 0.0);
  else G.box(0.034, 0.006, 0.022, -0.004, 0.014, 0, dark(BIRD, 1.3));
}

function birdPerch(F: Fr, u: number, w: number, ry: number, seed: number, len = 0.36, h = 0.4) {
  // le perchoir des frégates : deux poteaux sculptés, la perche entre eux, les oiseaux posés en rang, un qui s'envole
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) { carvedPost(G, (s * len) / 2, 0, h, 0.012, false); G.box(0.026, 0.03, 0.026, (s * len) / 2, h, 0, PA.red); }
  G.rod(0.006, len + 0.04, 0, h - 0.03, 0, P0.postD);
  for (let k = 0; k < 4; k++) frigate(G, -len * 0.36 + k * len * 0.24, h - 0.024, 0, Math.PI / 2 + (hash2(k, 1, seed) - 0.5) * 0.8);
  frigate(G, len * 0.3, h + 0.2, 0.1, 1.2 + hash2(3, 2, seed), true);
}

/** Le mât des voyageurs : haut poteau, sa petite voile en pince de crabe qui dit le vent, la flamme rouge qui ondule */
function voyageMast(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.012, 0.018, h, 5, u, 0, w, P1.carved);
  for (let k = 1; k < 4; k++) F.cyl(0.02, 0.02, 0.014, 5, u, h * (k / 5), w, PA.red);
  tri2(F, [0, h * 0.62, 0], [0.2, h * 0.98, 0], [-0.02, h * 1.02, 0], P2.sail, u, 0, w, 0.5);
  F.sphere(0.02, u, h + 0.02, w, PA.redD, 1.2);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h, z], [0, 1, 0], 0.5, 0.8);
  sw.box(0.16, 0.024, 0.004, 0.08, -0.03, 0, PA.red);
}

/** Conque d'appel sur son support (on souffle dedans pour donner l'alerte) */
function conch(F: Fr, u: number, v: number, w: number, ry = 0) {
  const G = F.sub(u, v, w, ry);
  G.add(new THREE.ConeGeometry(0.02, 0.07, 6).rotateZ(Math.PI / 2), 0, 0.02, 0, P1.nacre);
  G.add(new THREE.ConeGeometry(0.014, 0.03, 5).rotateZ(-Math.PI / 2), -0.044, 0.02, 0, 0xe0b8a0);
  G.box(0.03, 0.006, 0.02, 0.01, 0, 0, P0.postD);
}

/** Râtelier de lances : deux montants, la traverse, les lances debout, la massue appuyée */
function spearRack(F: Fr, u: number, w: number, ry: number, n = 5, h = 0.4) {
  const G = F.sub(u, 0, w, ry), len = 0.04 * n + 0.04;
  for (const s of [-1, 1]) G.box(0.014, h * 0.55, 0.014, (s * len) / 2, 0, 0, P1.carved);
  G.box(len + 0.02, 0.012, 0.016, 0, h * 0.5, 0, P1.carvedD);
  G.box(len, 0.01, 0.03, 0, 0.004, 0, P0.postD);
  for (let k = 0; k < n; k++) {
    const x = -len / 2 + 0.04 + k * 0.04;
    G.cyl(0.004, 0.004, h, 3, x, 0.01, 0, P0.post);
    G.add(new THREE.ConeGeometry(0.008, 0.04, 4), x, h + 0.03, 0, P0.basalt);
  }
  G.add(new THREE.BoxGeometry(0.024, 0.16, 0.012).translate(0, 0.08, 0), len / 2 + 0.02, 0, 0.02, P1.carvedD, 0, false, -0.25);
}

/**
 * Poteau du rāhui : le haut poteau qui dit qu'un lieu ou une récolte est protégée pour un temps, ses bottes de feuilles
 * liées et sa bande de tapa. Un signe respecté de tous, que les gardes font tenir
 */
function rahui(F: Fr, u: number, w: number, h = 0.7) {
  F.cyl(0.012, 0.016, h, 5, u, 0, w, P1.carvedD);
  for (let k = 0; k < 3; k++) F.cyl(0.018, 0.018, 0.012, 5, u, h * (0.55 + k * 0.14), w, P0.sennit);
  for (let k = 0; k < 4; k++) { const a = k * 1.6; F.add(new THREE.ConeGeometry(0.022, 0.09, 4).rotateZ(Math.PI + Math.cos(a) * 0.4).rotateX(Math.sin(a) * 0.4), u + Math.cos(a) * 0.016, h * 0.86, w + Math.sin(a) * 0.016, k % 2 ? 0x4f8a3e : 0x6e2c3a); }
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h * 0.78, z], [0, 1, 0], 0.3, 0.6);
  sw.box(0.012, 0.18, 0.05, 0.014, -0.19, 0.0, P0.tapa);
  sw.box(0.013, 0.02, 0.05, 0.014, -0.08, 0.0, P0.tapaBrown);
  sw.box(0.013, 0.02, 0.05, 0.014, -0.15, 0.0, P0.tapaBlack);
}

/** Bannière aux couleurs du blason sur son mât, qui ondule */
function banner(F: Fr, u: number, w: number, h = 0.6, pole2 = P1.carved) {
  F.cyl(0.01, 0.012, h, 4, u, 0, w, pole2);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.35, 0.7);
  sw.box(0.02, 0.24, 0.08, 0.012, -0.25, 0.04, TEAM_BANNER); sw.box(0.022, 0.012, 0.08, 0.012, -0.03, 0.04, TEAM_B);
}

/** Mât et drapeau de l'île (à partir de la vapeur) */
function flag(F: Fr, u: number, w: number, h = 0.8, pole2 = P3.lime) {
  F.cyl(0.008, 0.011, h, 4, u, 0, w, pole2);
  F.sphere(0.014, u, h, w, OIL);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.5, 0.7);
  sw.box(0.18, 0.11, 0.004, 0.09, -0.11, 0, TEAM_FLAG);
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

/** Banc de bois peint ou de lattes, son dossier */
function seat(F: Fr, u: number, w: number, ry: number, c: number, len = 0.2) {
  const G = F.sub(u, 0, w, ry);
  G.box(len, 0.012, 0.05, 0, 0.035, 0, c);
  G.box(len, 0.04, 0.008, 0, 0.05, -0.024, c);
  for (const s of [-1, 1]) G.box(0.012, 0.035, 0.04, s * (len / 2 - 0.015), 0, 0, dark(c, 0.7));
}

/** Bananier : tronc tendre, grandes feuilles qui retombent, le régime */
function banana(F: Fr, u: number, w: number, h = 0.36, seed = 1) {
  F.cyl(0.016, 0.022, h, 5, u, 0, w, 0x7a8a4a);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.27 + seed;
    F.add(new THREE.BoxGeometry(0.2, 0.004, 0.06).translate(0.1, 0, 0), u, h, w, k % 2 ? 0x5f9a44 : 0x6fae4e, a, false, -0.35 - (k % 3) * 0.12);
  }
  F.cyl(0.012, 0.02, 0.07, 5, u + 0.03, h - 0.1, w, 0x9ab84a);
}

/** Auge de bois creusée (un bout de tronc), ses demi-noix et ses épluchures */
function trough(F: Fr, u: number, w: number, ry = 0, len = 0.24) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.CylinderGeometry(0.03, 0.03, len, 6).rotateZ(Math.PI / 2).scale(1, 0.7, 1), 0, 0.02, 0, P0.post);
  G.box(len - 0.03, 0.004, 0.032, 0, 0.04, 0, 0x6e5a3a);
  for (let k = 0; k < 4; k++) G.sphere(0.011, -len * 0.3 + k * len * 0.2, 0.042, (k % 2) * 0.01 - 0.005, k % 2 ? COCO : P0.tapa, 0.6);
}

/** Hommes qui portent sur l'épaule une perche et deux calebasses d'eau */
function carrier(F: Fr, u: number, w: number, ry: number, c: number) {
  F.fig(u, w, c, ry, false, 'run');
  const G = F.sub(u, 0, w, ry);
  G.rod(0.004, 0.18, 0, 0.13, 0, P0.bamboo, Math.PI / 2);
  for (const s of [-1, 1]) { G.sphere(0.018, 0, 0.075, s * 0.08, 0xb8904a, 1.1); G.box(0.002, 0.04, 0.002, 0, 0.09, s * 0.08, P0.sennit); }
}

/** Râtelier des batteurs de feu : palmes vertes liées en balais, appuyées sur une traverse, et les seaux de bambou */
function beaters(F: Fr, u: number, w: number, ry: number, n = 5) {
  const G = F.sub(u, 0, w, ry), len = n * 0.045;
  for (const s of [-1, 1]) G.cyl(0.006, 0.007, 0.2, 4, (s * len) / 2, 0, 0, P0.postD);
  G.rod(0.005, len + 0.02, 0, 0.19, 0, P0.postD);
  for (let k = 0; k < n; k++) {
    const x = -len / 2 + 0.022 + k * 0.045;
    G.add(new THREE.BoxGeometry(0.006, 0.24, 0.006).translate(0, 0.12, 0), x, 0, 0.03, P0.post, 0, false, 0, -0.18);
    G.add(new THREE.ConeGeometry(0.026, 0.08, 4).rotateX(Math.PI), x, 0.06, 0.038, k % 2 ? 0x5f9a44 : 0x7aa858, 0.4);
  }
  for (let k = 0; k < 3; k++) { G.cyl(0.014, 0.014, 0.08, 5, -len / 2 + 0.03 + k * 0.05, 0, -0.05, P0.bamboo); G.cyl(0.015, 0.015, 0.006, 5, -len / 2 + 0.03 + k * 0.05, 0.05, -0.05, P0.postD); }
}

/** Tas de sable corallien pour étouffer le feu, ses coquilles de coco qui servent de pelles */
function sandHeap(F: Fr, u: number, w: number, s = 1) {
  F.add(new THREE.ConeGeometry(0.08 * s, 0.07 * s, 7), u, 0.035 * s, w, P0.sand);
  F.add(new THREE.ConeGeometry(0.05 * s, 0.04 * s, 6), u + 0.07 * s, 0.02 * s, w + 0.03, dark(P0.sand, 0.9));
  F.sphere(0.014, u - 0.07 * s, 0.006, w + 0.04, COCO, 0.5);
}

/** Bûcher du signal : cercle de pierres, rondins croisés, palmes vertes dessus pour la fumée */
function pyre(F: Fr, u: number, w: number, lit: boolean, s = 1) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; F.sphere(0.022 * s, u + Math.cos(a) * 0.1 * s, 0.006, w + Math.sin(a) * 0.1 * s, i % 2 ? P0.basalt : P0.basaltL, 0.7); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; F.add(new THREE.CylinderGeometry(0.008, 0.01, 0.18 * s, 4).translate(0, 0.09 * s, 0), u, 0, w, P0.postD, a, false, 0.32); }
  for (let k = 0; k < 4; k++) F.add(new THREE.ConeGeometry(0.03 * s, 0.1 * s, 4), u + Math.cos(k * 1.6) * 0.02, 0.1 * s, w + Math.sin(k * 1.6) * 0.02, k % 2 ? 0x5f9a44 : 0x7aa858, k, false, 0.5);
  if (lit) { F.flame(u, 0.05, w, 1.1 * s); F.smoke(u, 0.2 * s, w, 2); }
}

/** Le gong de bois des pā (pahū) : deux hauts poteaux, la traverse, la longue planche suspendue, le maillet */
function gong(F: Fr, u: number, w: number, ry: number, h = 0.62) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) { G.box(0.03, h, 0.026, s * 0.13, 0, 0, PA.red); G.sphere(0.02, s * 0.13, h + 0.02, 0, PA.redD, 1.2); G.add(new THREE.CircleGeometry(0.005, 5), s * 0.13 + 0.006, h + 0.024, 0.02, P1.nacre); }
  G.box(0.32, 0.03, 0.03, 0, h - 0.06, 0, PA.redD);
  for (const s of [-1, 1]) G.box(0.003, 0.08, 0.003, s * 0.07, h - 0.14, 0, P0.sennit);
  G.box(0.22, 0.05, 0.03, 0, h - 0.2, 0, P1.carved);
  for (let k = 0; k < 5; k++) G.box(0.022, 0.04, 0.004, -0.088 + k * 0.044, h - 0.195, 0.016, k % 2 ? PA.red : P1.carvedD);
  G.add(new THREE.BoxGeometry(0.008, 0.12, 0.008).translate(0, 0.06, 0), 0.16, 0, 0.03, P0.post, 0, false, -0.4);
}

/** Coffre de voyage cerclé de fer, son couvercle */
function chest(F: Fr, u: number, w: number, ry: number, c = 0x6a4a30) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.1, 0.05, 0.06, 0, 0, 0, c);
  G.add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.6, 1), 0, 0.05, 0, dark(c, 0.85));
  for (const x of [-0.035, 0.035]) G.box(0.008, 0.07, 0.064, x, 0, 0, P2.lashBlack);
}

/** Paquets de vivres pour la traversée : feuilles de bananier liées (fruit à pain séché), calebasses, noix */
function provisions(F: Fr, u: number, w: number, seed: number, n = 6) {
  for (let k = 0; k < n; k++) {
    const h = (q: number) => hash2(k, q, seed), x = u + (h(1) - 0.5) * 0.14, z = w + (h(2) - 0.5) * 0.12;
    if (k % 3 === 0) { F.sphere(0.02, x, 0.018, z, 0xb8904a, 1.05); F.cyl(0.005, 0.006, 0.016, 4, x, 0.036, z, 0x8a6a34); }
    else if (k % 3 === 1) { F.box(0.05, 0.03, 0.04, x, 0, z, 0x6f9a48, h(3) * 3); F.box(0.052, 0.004, 0.006, x, 0.016, z, P0.sennit, h(3) * 3); }
    else F.sphere(0.02, x, 0.016, z, COCO);
  }
}

/** Panier de jeunes plants (taro, fruit à pain, cordylines) qu'on emporte pour planter sur l'île nouvelle */
function plants(F: Fr, u: number, w: number, s = 1) {
  F.cyl(0.035 * s, 0.026 * s, 0.04 * s, 7, u, 0, w, P1.mat);
  for (let k = 0; k < 4; k++) { const a = k * 1.57; F.add(new THREE.ConeGeometry(0.018 * s, 0.05 * s, 4).rotateX(0.4), u + Math.cos(a) * 0.012, 0.05 * s, w + Math.sin(a) * 0.012, k % 2 ? TARO : 0x6fae4e, a); }
}

/** Un garde debout, sa lance plantée à côté de lui */
function guard(F: Fr, u: number, w: number, ry: number, c: number, h = 0.32, up = 0) {
  F.fig(u, w, c, ry, false, 'idle', up);
  const G = F.sub(u, up, w, ry);
  G.cyl(0.004, 0.004, h, 3, 0.04, 0, 0, P0.post);
  G.add(new THREE.ConeGeometry(0.008, 0.04, 4), 0.04, h + 0.02, 0, P0.basalt);
}

/** Deux qui s'exercent au bâton (taiaha), face à face */
function sparring(F: Fr, u: number, w: number, ry: number, c1: number, c2: number) {
  const G = F.sub(u, 0, w, ry);
  G.fig(-0.07, 0, c1, Math.PI / 2, false, 'run');
  G.fig(0.07, 0, c2, -Math.PI / 2, false, 'cheer');
  G.add(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 3), -0.02, 0.14, 0.02, P1.carved, 0, false, 1.0);
  G.add(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 3), 0.03, 0.16, -0.02, P1.carved, 0, false, -0.7);
  G.sphere(0.008, 0.11, 0.24, -0.02, PA.red);
}

/** Pierre du juge : la grande dalle, le dossier dressé, la natte */
function judgeSeat(F: Fr, u: number, w: number, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.2, 0.05, 0.12, 0, 0, 0, P0.basaltL);
  G.box(0.2, 0.16, 0.04, 0, 0, -0.07, P0.basalt);
  G.box(0.16, 0.004, 0.09, 0, 0.05, 0.005, P1.mat);
}

// ---------- L'enclos des bêtes ----------

function pen0(F: Fr) {
  const seed = 5000;
  sand(F, seed, 8, 0.85);
  // l'enclos de branchages : pieux plantés en ovale, branches tressées entre eux, une ouverture devant fermée d'une barre
  const cx = -0.12, cz = -0.12, rx = 0.66, rz = 0.52, n = 30;
  F.add(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2).scale(rx - 0.03, 1, rz - 0.03), cx, 0.004, cz, dark(P0.sand, 0.78));
  const at = (i: number): [number, number] => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; };
  for (let i = 0; i < n; i++) {
    const [x, z] = at(i), [x2, z2] = at(i + 1), gate = i >= 6 && i <= 8;
    F.cyl(0.008, 0.01, 0.16 + hash2(i, 1, seed) * 0.05, 4, x, 0, z, i % 2 ? P0.postD : P0.post);
    if (gate) continue;
    const len = Math.hypot(x2 - x, z2 - z), r = Math.atan2(-(z2 - z), x2 - x);
    for (const y of [0.06, 0.13]) F.add(new THREE.BoxGeometry(len + 0.02, 0.014, 0.01), (x + x2) / 2, y + hash2(i, y * 100, seed) * 0.012, (z + z2) / 2, [P0.bamboo, P0.thatchD, P0.post][(i + Math.round(y * 50)) % 3], r, false, (hash2(i, 3, seed) - 0.5) * 0.12);
  }
  { const [x, z] = at(7); F.rod(0.006, 0.22, x, 0.09, z, P0.post, 0.5); }
  // la mare de boue où se vautrent les cochons, l'auge creusée dans un tronc, la truie et ses porcelets, le verrat noir
  F.add(new THREE.CircleGeometry(0.16, 9).rotateX(-Math.PI / 2).scale(1.4, 1, 1), -0.32, 0.007, -0.22, MUD);
  F.add(new THREE.CircleGeometry(0.08, 7).rotateX(-Math.PI / 2).scale(1.3, 1, 1), -0.3, 0.009, -0.22, 0x6a7468);
  pig(F, -0.36, -0.2, 0.5, 0x3a2e2a);
  pig(F, -0.06, 0.06, 2.6, 0x8a5a3a);
  pig(F, 0.24, -0.14, -0.6, 0x5a3e34);
  for (let k = 0; k < 4; k++) piglet(F, 0.0 + k * 0.05, 0.16 + (k % 2) * 0.03, 2.6 + k * 0.3, k % 2 ? 0x8a5a3a : 0x5a3a2e);
  trough(F, 0.26, 0.12, 0.3);
  // l'abri des bêtes au fond, en appentis de palmes ; la litière de feuilles sèches
  leanTo(F, -0.14, -0.54, 0, 0.56, 0.24, 0.26);
  F.box(0.5, 0.008, 0.2, -0.14, 0.004, -0.54, 0xb8a060);
  pig(F, -0.26, -0.52, 0.2, 0x3a2e2a);
  // l'arbre mort où dorment les poules, haut et fourchu, l'échelle de branches ; les poules en bas qui grattent
  const T = F.sub(0.72, 0, -0.62);
  T.cyl(0.022, 0.034, 0.62, 5, 0, 0, 0, 0x8a7a66);
  for (const [a, y, l] of [[0.4, 0.3, 0.26], [2.4, 0.42, 0.22], [4.2, 0.54, 0.2], [1.4, 0.6, 0.16]] as [number, number, number][]) {
    pole(T, [0, y, 0], [Math.cos(a) * l, y + l * 0.7, Math.sin(a) * l], 0.008, 0x8a7a66);
    hen(T, Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.6, a, k3(a)) ;
  }
  T.add(new THREE.BoxGeometry(0.02, 0.4, 0.01).translate(0, 0.2, 0), 0.08, 0, 0.06, P0.post, 0, false, 0.35);
  for (const [x, z, r] of [[0.5, -0.38, 0.4], [0.62, -0.3, 2.2]] as [number, number, number][]) hen(F, x, z, r, r > 1 ? 0xe8e0d0 : 0xa8643a);
  // devant : la femme qui apporte un panier de noix, l'homme qui fend les cocos à l'herminette, l'enfant qui court après
  // un porcelet échappé, le chien
  F.fig(0.2, 0.62, cloth(0, 1), Math.PI, false, 'run');
  F.fig(0.58, 0.46, cloth(0, 2), -2.4, true);
  F.box(0.12, 0.04, 0.06, 0.52, 0, 0.4, P0.post);
  cocos(F, 0.66, 0.34, 5);
  kid(F, -0.5, 0.62, cloth(0, 3), 0.8, 'run');
  piglet(F, -0.4, 0.7, 0.6, 0x5a3a2e);
  dog(F, -0.66, 0.4, 1.2, 0xc8a070);
  // les bananiers et les taros qui nourrissent l'enclos, le four de terre, le feu, les palmiers
  for (const [x, z, h] of [[-0.86, -0.36, 0.4], [-0.84, 0.0, 0.34]] as [number, number, number][]) banana(F, x, z, h, x * 7);
  taroPatch(F, 0.62, 0.84, 0.44, 0.16, seed);
  umu(F, -0.78, 0.82);
  F.palm(0.9, 0.1, 0.72);
  F.palm(-0.62, -0.88, 0.66);
  F.palm(0.36, -0.9, 0.6);
  // le panier de nourriture pendu au poteau, hors d'atteinte des cochons ; les calebasses ; l'étoffe qui sèche
  F.cyl(0.008, 0.01, 0.32, 4, 0.5, 0, 0.12, P0.postD);
  F.rod(0.005, 0.1, 0.54, 0.31, 0.12, P0.postD);
  F.cyl(0.03, 0.022, 0.05, 6, 0.58, 0.24, 0.12, P1.mat);
  ipu(F, -0.3, 0.84, 3, seed);
  tapaFrame(F, -0.86, 0.5, 0.6);
  bush(F, 0.88, 0.56, 1, 0xf4f0e8);
}

function k3(a: number) { return [0xa8643a, 0xe8e0d0, 0x5a3a2a][Math.abs(Math.round(a * 3)) % 3]; }

function pen1(F: Fr) {
  const seed = 5010;
  sand(F, seed, 7, 0.86);
  // deux enclos ronds de pierres sèches, comme on les bâtissait sur les îles : murets de basalte en deux assises, l'entrée
  // fermée de barres de bois, la boue dedans
  const pens: [number, number, number][] = [[-0.42, -0.36, 0.38], [0.36, -0.42, 0.32]];
  pens.forEach(([cx, cz, r], p) => {
    F.add(new THREE.CircleGeometry(r - 0.02, 14).rotateX(-Math.PI / 2), cx, 0.005, cz, dark(P0.sand, 0.72));
    F.add(new THREE.CircleGeometry(r * 0.4, 8).rotateX(-Math.PI / 2).scale(1.3, 1, 1), cx - 0.05, 0.008, cz + 0.02, MUD);
    const n = Math.round(r * 46);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (Math.abs(a - Math.PI / 2) < 0.28) continue;
      const h = hash2(i, p, seed);
      F.box(0.07, 0.06, 0.06, cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r, h > 0.5 ? P0.basalt : dark(P0.basalt, 0.85), -a);
      F.box(0.064, 0.05, 0.054, cx + Math.cos(a + 0.06) * r, 0.06, cz + Math.sin(a + 0.06) * r, h > 0.3 ? P0.basaltL : P0.basalt, -a + 0.2);
    }
    for (const y of [0.04, 0.09]) F.rod(0.006, 0.18, cx, y, cz + r, P0.post);
    for (const s of [-1, 1]) F.cyl(0.012, 0.014, 0.14, 5, cx + s * 0.1, 0, cz + r, P1.carved);
    // l'auge de pierre creuse
    F.box(0.14, 0.04, 0.07, cx + r * 0.35, 0, cz - r * 0.35, P0.basaltL);
    F.box(0.11, 0.004, 0.045, cx + r * 0.35, 0.04, cz - r * 0.35, 0x8a7a4a);
  });
  pig(F, -0.5, -0.4, 0.4, 0x3a2e2a); pig(F, -0.32, -0.26, 2.2, 0x8a5a3a); pig(F, -0.48, -0.56, -1.2, 0x5a3e34);
  for (let k = 0; k < 3; k++) piglet(F, -0.28 + k * 0.04, -0.46 - (k % 2) * 0.03, 1.4 + k * 0.4, 0x6a4a3a);
  pig(F, 0.3, -0.4, 1.0, 0x5a3e34); pig(F, 0.46, -0.48, -2.4, 0x3a2e2a);
  // le poulailler sur ses hauts pieux, hors d'atteinte des chiens : plancher, cage de bambou tressé, petit toit de palmes
  // arrondi, la perche à encoches où montent les poules
  const H = F.sub(0.66, 0, 0.1);
  for (const [a, b] of [[-0.07, -0.06], [0.07, -0.06], [-0.07, 0.06], [0.07, 0.06]] as [number, number][]) H.cyl(0.009, 0.011, 0.3, 4, a, 0, b, P0.postD);
  H.box(0.2, 0.014, 0.16, 0, 0.3, 0, P0.post);
  for (let k = 0; k < 7; k++) { H.box(0.006, 0.1, 0.006, -0.08 + k * 0.027, 0.314, 0.07, P0.bamboo); H.box(0.006, 0.1, 0.006, -0.08 + k * 0.027, 0.314, -0.07, P0.bamboo); }
  for (const s of [-1, 1]) H.box(0.006, 0.1, 0.14, s * 0.088, 0.314, 0, P0.bamboo);
  fareRoof(H, 0, 0.414, 0, 0.06, 0.13, 0.14, { segs: 3, fringe: false });
  H.add(new THREE.BoxGeometry(0.018, 0.36, 0.01).translate(0, 0.18, 0), 0.02, 0, 0.13, P0.post, 0, false, 0.25);
  hen(H, 0.03, 0.0, 0.4, 0xe8e0d0);
  for (const [x, z, r, c] of [[0.5, 0.26, 0.4, 0xa8643a], [0.62, 0.32, 2.4, 0xe8e0d0], [0.82, 0.28, -1.0, 0x5a3a2a]] as [number, number, number, number][]) hen(F, x, z, r, c);
  // le poteau sculpté de l'entrée du domaine, le muret bas de basalte qui ferme le fond, la planche où l'on pile le taro
  // pour les bêtes, la gardienne qui pile, le porcher à son bâton
  carvedPost(F, -0.06, 0.2, 0.52, 0.02);
  for (let i = 0; i < 16; i++) F.box(0.11, 0.05 + hash2(i, 5, seed) * 0.03, 0.07, -0.92 + i * 0.12, 0, -0.92, i % 3 ? P0.basalt : P0.basaltL, (hash2(i, 6, seed) - 0.5) * 0.2);
  F.box(0.18, 0.016, 0.08, -0.36, 0, 0.18, P0.post);
  F.sphere(0.024, -0.33, 0.026, 0.18, 0x9a8a7a, 0.5);
  F.cyl(0.01, 0.02, 0.05, 6, -0.4, 0.016, 0.18, P0.basalt);
  F.fig(-0.36, 0.28, cloth(1, 1), Math.PI, true);
  F.fig(0.06, -0.04, cloth(1, 2), -0.4);
  F.add(new THREE.BoxGeometry(0.006, 0.3, 0.006).translate(0, 0.15, 0), 0.1, 0, -0.04, P0.post, 0, false, 0.2);
  // la fosse où fermente le fruit à pain, couverte de feuilles et de pierres ; les taros ; les arbres à pain
  F.sphere(0.12, -0.62, 0.0, 0.26, 0x5f8a3e, 0.35);
  for (let k = 0; k < 6; k++) { const a = k * 1.05; F.sphere(0.024, -0.62 + Math.cos(a) * 0.1, 0.02, 0.26 + Math.sin(a) * 0.08, k % 2 ? P0.basalt : P0.basaltL, 0.7); }
  taroPatch(F, 0.0, 0.8, 0.42, 0.14, seed);
  F.box(0.5, 0.02, 0.03, 0.0, 0, 0.7, P0.basaltL);
  breadfruit(F, -0.84, 0.66, 0.46, 1);
  F.palm(-0.88, -0.1, 0.7);
  F.palm(0.9, 0.84, 0.6);
  // la vie : les enfants qui donnent les épluchures, le chien couché, les calebasses, l'étoffe qui sèche
  kid(F, 0.2, 0.28, cloth(1, 3), -0.4, 'cheer');
  kid(F, 0.36, 0.42, cloth(1, 4), 2.0, 'run');
  dog(F, -0.18, 0.46, 0.6, 0x8a6a4a, true);
  dog(F, 0.62, 0.58, -2.0, 0xc8a070);
  ipu(F, -0.86, 0.32, 3, seed);
  rolledMats(F, -0.12, 0.44, 0.4, 3);
  bush(F, -0.18, 0.88, 1, 0xd8484a);
  bush(F, 0.4, 0.9, 0.9, 0xf4f0e8);
}

function pen2(F: Fr) {
  const seed = 5020, th = 0.08;
  sand(F, seed, 6, 0.86);
  // la terrasse basse du fond, la palissade du pā qui ferme le parc des cochons
  terrace(F, 0, -0.5, 1.84, 0.86, th, seed, false);
  palisade(F, [[-0.95, -0.3], [-0.95, -0.95], [0.95, -0.95], [0.95, -0.3]], 0.24, 0.12, 5);
  const T = F.sub(0, th, 0);
  // le parc : sa clôture de pieux liés, la boue, la truie, le verrat, les porcelets, l'auge
  palisade(T, [[-0.8, -0.12], [-0.1, -0.12], [-0.1, -0.86]], 0.12, 0.14, 4);
  T.add(new THREE.CircleGeometry(0.2, 9).rotateX(-Math.PI / 2).scale(1.5, 1, 1), -0.5, 0.009, -0.44, MUD);
  pig(T, -0.6, -0.4, 0.6, 0x3a2e2a); pig(T, -0.32, -0.6, 2.2, 0x8a5a3a); pig(T, -0.48, -0.22, -0.6, 0x5a3e34);
  for (let k = 0; k < 4; k++) piglet(T, -0.24 + k * 0.04, -0.34 - (k % 2) * 0.03, 1.4 + k * 0.4, 0x6a4a3a);
  trough(T, -0.3, -0.16, 0.0, 0.3);
  // les deux fosses à kūmara, où l'on garde la récolte et les bêtes ne vont pas : leurs toits à pignon posés à même la
  // terre, planches de rive rouges, la porte basse devant
  whare(T, 0.36, -0.6, { wd: 0.4, d: 0.44, h: 0.03, roof: PA.reedD, eyes: false });
  // le pātaka sur son poteau, les réserves de la maison
  pataka(F, 0.78, 0.0, -0.5, 1.1);
  // la cour des poules sous l'arbre, leur clôture de roseaux, le perchoir
  for (let i = 0; i < 12; i++) F.box(0.006, 0.07, 0.006, -0.82 + i * 0.05, 0, 0.18, P2.palisade);
  F.rod(0.004, 0.56, -0.55, 0.06, 0.18, P0.sennit);
  for (const [x, z, r, c] of [[-0.7, 0.3, 0.4, 0xa8643a], [-0.56, 0.4, 2.4, 0xe8e0d0], [-0.42, 0.3, -1.0, 0x5a3a2a]] as [number, number, number, number][]) hen(F, x, z, r, c);
  F.cyl(0.006, 0.007, 0.16, 4, -0.82, 0, 0.42, P0.postD); F.rod(0.004, 0.14, -0.76, 0.15, 0.42, P0.postD);
  // les buttes de kūmara devant, celui qui les bine, la porteuse de paniers, le chien, les enfants
  kumara(F, 0.24, 0.62, 4, 2, seed);
  F.fig(0.0, 0.76, cloth(2, 2), 0.4, false, 'cheer');
  F.fig(0.56, 0.32, cloth(2, 1), -2.6, false, 'run');
  F.fig(-0.06, 0.16, cloth(2, 4), Math.PI * 0.85, false, 'idle', th);
  kid(F, -0.2, 0.36, cloth(2, 3), -0.6, 'run');
  piglet(F, -0.12, 0.44, 0.4, 0x5a3a2e);
  dog(F, 0.36, 0.2, 0.8, 0x8a6a4a, true);
  // le grand poteau sculpté de l'entrée, les arbres, le four qui fume
  carvedPost(F, -0.02, 0.0, 0.6, 0.024);
  for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5).rotateZ(Math.PI / 2), s * 0.2, th * 0.5, -0.04, P0.postD);
  umu(F, 0.86, 0.5);
  F.palm(-0.9, 0.86, 0.74);
  F.palm(0.9, 0.9, 0.62);
  ipu(F, 0.78, 0.24, 3, seed);
}

// ---------- La maison du chef ----------

/** Panneaux sculptés rouges (poupou) et panneaux tressés (tukutuku) en alternance, le long de l'axe local x */
function poupou(F: Fr, u: number, v: number, w: number, len: number, h: number, ry = 0) {
  const G = F.sub(u, v, w, ry), n = Math.max(2, Math.round(len / 0.08));
  for (let k = 0; k < n; k++) {
    const x = -len / 2 + (k + 0.5) * (len / n), red = k % 2 === 0;
    G.box(len / n - 0.006, h, 0.008, x, 0, 0, red ? PA.red : P0.tapa);
    if (red) { for (let j = 0; j < 2; j++) G.box(0.022, 0.03, 0.012, x, h * (0.26 + j * 0.42), 0.006, PA.redD); G.box(0.012, 0.004, 0.004, x, h * 0.32, 0.014, P1.nacre); }
    else for (let j = 0; j < 3; j++) G.box(len / n - 0.016, 0.006, 0.004, x, h * (0.2 + j * 0.3), 0.006, j % 2 ? P2.lashBlack : P0.tapaBrown);
  }
}

function manor2(F: Fr) {
  const seed = 5200, th = 0.08, th2 = 0.12;
  sand(F, seed, 5, 0.86);
  // la cour basse du chef sur sa terrasse, la clôture de poteaux sculptés reliés d'une corde devant ; au fond, la terrasse
  // haute où se dresse sa maison (pas la petite maison du pā : la plus grande, la plus haute et la plus sculptée)
  terrace(F, 0, -0.3, 1.86, 1.24, th, seed, true);
  for (let i = 0; i < 12; i++) { const x = -0.88 + i * 0.16; if (Math.abs(x) < 0.12) continue; F.cyl(0.011, 0.013, 0.16, 5, x, 0, 0.34, P1.carved); F.box(0.026, 0.03, 0.026, x, 0.16, 0.34, PA.red); }
  for (const s of [-1, 1]) F.rod(0.003, 0.76, s * 0.5, 0.12, 0.34, P0.sennit);
  const T = F.sub(0, th, 0);
  terrace(T, -0.1, -0.62, 1.24, 0.6, th2, seed + 1, true);
  const U = T.sub(0, th2, 0), hx = -0.1, hz = -0.64;
  // la grande maison : un pignon très large et très haut, le porche profond, les panneaux rouges sculptés et tressés
  const top = whare(U, hx, hz, { wd: 1.0, d: 0.56, h: 0.3, porch: 0.18 });
  const fw = hz - 0.28 + 0.38 + 0.006;
  poupou(U, hx - 0.39, 0.012, fw, 0.16, 0.26);
  poupou(U, hx + 0.035, 0.012, fw, 0.1, 0.26);
  poupou(U, hx + 0.395, 0.012, fw, 0.15, 0.26);
  for (const s of [-1, 1]) poupou(U, hx + s * 0.482, 0.012, hz + 0.28 - 0.09, 0.16, 0.26, s * -Math.PI / 2);
  // le grand poteau du faîte, sa tête ; le chef assis sous le porche et son bâton d'orateur
  U.cyl(0.012, 0.014, 0.16, 5, hx, top, hz - 0.18, PA.red);
  U.sphere(0.026, hx, top + 0.18, hz - 0.18, PA.redD, 1.2);
  U.fig(hx - 0.06, hz + 0.18, cloth(2, 1), 0, true);
  U.cyl(0.005, 0.005, 0.28, 3, hx - 0.01, 0, hz + 0.2, P1.carvedD);
  U.sphere(0.012, hx - 0.01, 0.29, hz + 0.2, PA.red);
  U.fig(hx + 0.14, hz + 0.18, cloth(2, 4), 0.2, true);
  // les marches de la terrasse haute entre deux torches ; le four qui fume derrière
  for (const s of [-1, 1]) torch(T, hx + s * 0.22, -0.28, 0.32);
  umu(T, 0.66, -0.72);
  // la cour basse : le pātaka sculpté (les réserves du chef), les femmes qui tressent sur les nattes, les présents
  pataka(T, 0.7, -0.14, -0.3, 1.35);
  for (let k = 0; k < 3; k++) T.box(0.03, 0.04, 0.03, 0.7, 0.04 + k * 0.06, -0.14 + 0.028, k % 2 ? PA.redD : PA.red);
  T.box(0.36, 0.004, 0.16, -0.5, 0.002, -0.08, P1.mat, 0.1);
  T.fig(-0.58, -0.06, cloth(2, 2), 0.3, true); T.fig(-0.42, -0.08, cloth(2, 3), -0.3, true);
  rolledMats(T, 0.3, -0.12, 0.3, 3);
  ipu(T, -0.82, -0.24, 4, seed);
  for (let k = 0; k < 4; k++) T.box(0.14, 0.03, 0.03, 0.34 + (k % 2) * 0.02, k * 0.03, 0.08, P0.postD, 0.1);
  // devant : le haut poteau sculpté (pou) et la bannière du chef, la pirogue du chef sur ses tréteaux, ceux qui apportent
  // des présents
  carvedPost(F, -0.78, 0.5, 0.86, 0.034);
  banner(F, 0.86, 0.36, 0.9);
  kumara(F, 0.5, 0.66, 4, 2, seed);
  canoeOnTrestles(F, -0.4, 0.7, 0.1, 0.44, P1.carved);
  F.box(0.014, 0.12, 0.02, -0.6, 0.06, 0.73, PA.red, 0.1, false, -0.3);
  for (const [x, z, r, k] of [[0.08, 0.6, Math.PI, 1], [0.18, 0.72, Math.PI * 0.9, 3]] as [number, number, number, number][]) { F.fig(x, z, cloth(2, k), r, false, 'run'); F.box(0.05, 0.03, 0.04, x, 0.16, z - 0.03, 0xb87a4a); }
  kid(F, 0.3, 0.46, cloth(2, 3), -1.2, 'run');
  dog(F, 0.0, 0.44, 0.4, 0xc8a070, true);
  F.palm(-0.92, -0.92, 0.8); F.palm(0.92, -0.9, 0.7);
  bush(F, 0.36, 0.92, 1); bush(F, -0.66, 0.92, 1, 0xf4f0e8);
}

function manor3(F: Fr, v: number) {
  // jamais rouille, la couleur des toits des maisons : vert ou bleu de nuit
  const seed = 5300, roof = [P3.paintGreen, P3.paintBlue, dark(P3.paintGreen, 0.82)][v % 3];
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // la maison du chef : un plan en U sur un grand paepae de basalte (pas le corps unique de la maison) ; deux ailes qui
  // avancent, une cour entre elles, et au milieu le pavillon d'entrée à étage, couronné de son toit arrondi et de son mât
  paepae(F, 0, -0.42, 1.5, 0.92, 0.07, seed, P1.coral, false);
  const G = F.sub(0, 0.07, -0.42);
  // le corps du fond
  G.box(0.78, 0.28, 0.3, 0, 0, -0.26, P3.lime);
  G.box(0.8, 0.026, 0.32, 0, 0, -0.26, P3.limeD);
  tapa(G, 0, 0.245, -0.108, 0.74, 0.024);
  ironRoof(G.sub(0, 0.28, -0.26), 0.5, 0.21, 0.22, roof);
  // les deux ailes, leurs toits arrondis tournés vers la cour, leurs fenêtres à volets
  for (const s of [-1, 1]) {
    const W = G.sub(s * 0.5, 0, -0.06, Math.PI / 2);
    W.box(0.68, 0.28, 0.28, 0, 0, 0, P3.lime);
    W.box(0.7, 0.026, 0.3, 0, 0, 0, P3.limeD);
    tapa(W, 0, 0.245, -s * 0.142, 0.64, 0.024, s > 0 ? Math.PI : 0);
    ironRoof(W.sub(0, 0.28, 0), 0.46, 0.2, 0.2, roof);
    for (const x of [-0.2, 0.0, 0.2]) {
      W.box(0.07, 0.12, 0.01, x, 0.08, -s * 0.141, P3.win, 0, true);
      for (const t of [-1, 1]) W.box(0.028, 0.12, 0.006, x + t * 0.05, 0.08, -s * 0.145, roof);
    }
    // le pignon de l'aile sur la façade : fenêtre et frise
    W.box(0.01, 0.12, 0.08, -0.341, 0.08, 0, P3.win, 0, true);
  }
  // la véranda entre les ailes, ses poteaux sculptés et son auvent de tôle
  G.box(0.72, 0.014, 0.2, 0, 0, -0.02, P0.post);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) carvedPost(G.sub(0, 0.014, 0), x, 0.07, 0.25, 0.009, false);
  G.add(new THREE.BoxGeometry(0.76, 0.01, 0.22).translate(0, 0, 0.11), 0, 0.265, -0.11, roof, 0, false, 0, 0.22);
  for (const x of [-0.3, 0.3]) { G.box(0.07, 0.12, 0.01, x, 0.08, -0.109, P3.win, 0, true); }
  G.fig(-0.22, 0.0, cloth(3, 1), 0, true, 'idle', 0.014);
  G.fig(0.24, -0.02, cloth(3, 2), -0.3, true, 'idle', 0.014);
  // le pavillon d'entrée à étage, au milieu : porte sculptée, balcon sur poteaux, fenêtres, toit arrondi, épi et drapeau
  const P = G.sub(0, 0, -0.1);
  P.box(0.24, 0.5, 0.22, 0, 0, 0, P3.lime);
  P.box(0.26, 0.02, 0.24, 0, 0.27, 0, P3.limeD);
  P.box(0.09, 0.18, 0.012, 0, 0, 0.11, P1.carvedD);
  P.box(0.11, 0.02, 0.014, 0, 0.18, 0.112, PA.red);
  for (const t of [-1, 1]) P.box(0.05, 0.12, 0.01, t * 0.065, 0.32, 0.111, P3.win, 0, true);
  P.box(0.3, 0.012, 0.1, 0, 0.28, 0.15, P0.post);
  for (let k = 0; k < 7; k++) P.box(0.006, 0.06, 0.006, -0.14 + k * 0.0467, 0.292, 0.196, P3.lime);
  P.box(0.3, 0.01, 0.01, 0, 0.35, 0.196, P3.limeD);
  ironRoof(P.sub(0, 0.5, 0), 0.03, 0.17, 0.2, roof);
  P.cyl(0.004, 0.006, 0.1, 4, 0, 0.7, 0, P2.lashBlack);
  P.sphere(0.014, 0, 0.8, 0, OIL);
  P.fig(0.06, 0.16, P3.lime, 0, false, 'idle', 0.292);
  // la cour entre les ailes : le dallage de corail, la citerne ronde de chaux, les massifs, le perron et ses vases
  G.box(0.62, 0.004, 0.3, 0, 0, 0.22, P1.coralD);
  G.cyl(0.06, 0.07, 0.05, 8, 0, 0, 0.24, P3.limeD); G.cyl(0.052, 0.052, 0.004, 8, 0, 0.05, 0.24, WATER);
  for (const s of [-1, 1]) { G.sphere(0.04, s * 0.2, 0.02, 0.24, 0x4f8a3e, 0.8); G.sphere(0.012, s * 0.2, 0.055, 0.25, s > 0 ? 0xd8484a : 0xf4f0e8); }
  for (let k = 0; k < 3; k++) F.box(0.3 - k * 0.03, 0.025 * (3 - k), 0.06, 0, 0, -0.42 + 0.46 + 0.03 + (2 - k) * 0.055, k % 2 ? P1.coral : P3.limeD);
  for (const s of [-1, 1]) { F.cyl(0.03, 0.022, 0.06, 6, s * 0.2, 0.07, 0.03, P3.lime); F.sphere(0.034, s * 0.2, 0.15, 0.03, 0xd8484a, 0.8); }
  // le jardin : la grille de chaux et de fer, la porte entre deux piliers et leurs réverbères, l'allée, les massifs
  for (let i = 0; i < 16; i++) { const x = -0.92 + i * 0.123; if (Math.abs(x) < 0.14) continue; F.box(i % 4 === 0 ? 0.04 : 0.012, i % 4 === 0 ? 0.14 : 0.1, i % 4 === 0 ? 0.04 : 0.012, x, 0, 0.94, i % 4 === 0 ? P3.lime : P2.lashBlack); }
  F.box(0.76, 0.01, 0.01, -0.54, 0.08, 0.94, P2.lashBlack); F.box(0.76, 0.01, 0.01, 0.54, 0.08, 0.94, P2.lashBlack);
  for (const s of [-1, 1]) { F.box(0.06, 0.2, 0.06, s * 0.14, 0, 0.94, P3.lime); gasLamp(F, s * 0.14, 0.94, 0.3); }
  F.box(0.2, 0.004, 0.42, 0, 0.012, 0.72, P1.coralD);
  flowerBed(F, -0.5, 0.62, 0.28, 0.1, seed, P3.limeD);
  flowerBed(F, 0.5, 0.62, 0.28, 0.1, seed + 1, P3.limeD);
  // les poteaux gardiens d'autrefois de part et d'autre de l'allée : le chef garde la mémoire des anciens
  for (const s of [-1, 1]) carvedPost(F, s * 0.2, 0.36, 0.4, 0.02);
  // la vie : la charrette de régimes, le visiteur, les enfants, le chien, le linge derrière
  const C = F.sub(0.56, 0, 0.3, -0.5);
  C.box(0.2, 0.05, 0.13, 0, 0.06, 0, P0.post);
  for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 8).rotateX(Math.PI / 2), 0, 0.055, s * 0.075, P0.postD);
  C.rod(0.005, 0.18, 0.17, 0.08, 0.045, P0.post); C.rod(0.005, 0.18, 0.17, 0.08, -0.045, P0.post);
  for (let k = 0; k < 3; k++) C.add(new THREE.CylinderGeometry(0.02, 0.026, 0.07, 6).rotateZ(Math.PI / 2), -0.05 + k * 0.05, 0.13, 0, 0x8fae4a);
  F.fig(0.1, 0.56, cloth(3, 3), Math.PI);
  dog(F, -0.1, 0.5, -0.6);
  for (const [x, z, h] of [[-0.92, -0.9, 0.82], [0.92, 0.2, 0.74]] as [number, number, number][]) F.palm(x, z, h);
  bush(F, -0.86, 0.76, 1.1);
}

/** Les côtes de bois lamellé qui enjambent un toit en coque (même profil que `hullRoof`), à chaque x de `xs` */
function hullRibs(G: Fr, u: number, v: number, w: number, xs: number[], R: number, H: number, c = P4.glulamD) {
  const prof = [[R, 0], [R * 0.9, H * 0.32], [R * 0.58, H * 0.73], [R * 0.2, H * 0.95], [0, H]];
  for (const x of xs) for (const t of [-1, 1]) for (let k = 0; k + 1 < prof.length; k++) {
    const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], dz = t * (r1 - r0), dy = y1 - y0, L = Math.hypot(dz, dy);
    G.add(new THREE.BoxGeometry(0.016, 0.012, L).translate(0, 0.008, L / 2), u + x, v + y0, w + t * (r0 + 0.004), c, 0, false, 0, Math.atan2(-dy, dz));
  }
}

/** Pavillon de la villa : murs de verre entre montants de bois, toit en coque, brise-soleil de lattes sur un flanc */
function pavilion(F: Fr, u: number, w: number, wd: number, d: number, h: number, roofC: number, edge: number, ribs: number) {
  const G = F.sub(u, 0, w);
  G.box(wd, h, d, 0, 0, 0, P4.glass, 0, true);
  const n = Math.max(3, Math.round(wd / 0.1));
  for (let k = 0; k <= n; k++) for (const t of [-1, 1]) G.box(0.014, h, 0.012, -wd / 2 + (k * wd) / n, 0, t * (d / 2 + 0.002), P4.glulamD);
  G.box(wd + 0.02, 0.02, d + 0.02, 0, 0, 0, P4.concreteD);
  for (let k = 0; k < 7; k++) G.box(0.008, h, 0.02, wd / 2 + 0.014, 0, -d / 2 + 0.04 + (k * (d - 0.08)) / 6, P4.glulam);
  const R = d / 2 + 0.08;
  hullRoof(G, 0, h, 0, Math.max(0.02, wd - d), R, 0.2, roofC, edge);
  if (ribs) hullRibs(G, 0, h, 0, Array.from({ length: ribs }, (_, i) => (i - (ribs - 1) / 2) * 0.16), R, 0.2);
}

function manor4(F: Fr) {
  const seed = 5400;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // la villa : trois pavillons sous leurs toits en coque, reliés par des terrasses de bois autour d'un bassin, l'un sur
  // pilotis au-dessus de l'eau (pas la résidence à un seul grand toit : c'est la maison)
  F.box(1.6, 0.02, 0.5, -0.1, 0.012, -0.44, P4.glulamD);
  for (let k = 0; k < 16; k++) F.box(0.004, 0.002, 0.5, -0.88 + k * 0.1, 0.032, -0.44, dark(P4.glulamD, 0.85));
  // le pavillon du séjour, le plus grand, sur son socle de basalte : la maison du chef garde la pierre des anciens
  F.box(0.86, 0.06, 0.46, -0.44, 0.032, -0.5, P0.basalt);
  for (let k = 0; k < 7; k++) F.box(0.11, 0.03, 0.006, -0.8 + k * 0.12, 0.045, -0.268, k % 2 ? P0.basaltL : dark(P0.basalt, 0.85));
  pavilion(F.sub(0, 0.092, 0), -0.44, -0.5, 0.8, 0.38, 0.3, P4.glulam, P4.glulamD, 4);
  pavilion(F.sub(0, 0.032, 0), 0.42, -0.6, 0.4, 0.28, 0.2, P4.concrete, P4.concreteD, 0);
  // le grand motif de tapa sur le mur plein du second pavillon
  const T = F.sub(0.42, 0.032, -0.6 + 0.145);
  T.box(0.3, 0.17, 0.006, 0, 0.02, 0, P0.tapa);
  for (let k = 0; k < 5; k++) for (const [yy, up] of [[0.07, true], [0.14, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.022, 3), -0.12 + k * 0.06, yy, 0.005, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le bassin, sa margelle, les coraux au fond ; le petit pavillon ouvert sur pilotis au bout du bassin
  F.box(0.86, 0.03, 0.46, -0.06, 0.012, 0.2, P4.concrete);
  F.box(0.8, 0.004, 0.4, -0.06, 0.04, 0.2, WATER);
  coralGarden(F.sub(0, 0.03, 0), -0.3, 0.22, 0.12, seed, 5);
  const S = F.sub(0.56, 0, 0.22);
  stilts(S, 0, 0, 0.1, 0.12, 0.1, P4.glulamD, 0.01, 2);
  S.box(0.34, 0.016, 0.28, 0, 0.1, 0, P4.glulam);
  for (const [a, b] of stadium(0.1, 0.12, 1)) S.cyl(0.009, 0.009, 0.18, 4, a, 0.116, b, P4.glulamD);
  hullRoof(S, 0, 0.296, 0, 0.1, 0.17, 0.14, P4.glulam, P4.glulamD);
  hammock(S.sub(0, 0.116, 0), 0, 0, 0, 0.2, 0xd8786c, false);
  // les terrasses de bois qui relient tout, les transats, le parasol
  F.box(0.2, 0.02, 0.36, -0.6, 0.012, -0.08, P4.glulamD);
  F.box(0.3, 0.02, 0.12, 0.3, 0.012, -0.12, P4.glulamD);
  for (const x of [-0.3, -0.12]) { F.box(0.06, 0.02, 0.15, x, 0.032, -0.08, P3.lime); F.add(new THREE.BoxGeometry(0.06, 0.006, 0.07), x, 0.06, -0.15, P3.lime, 0, false, 0, -0.6); }
  F.cyl(0.004, 0.004, 0.24, 4, 0.06, 0.03, -0.12, P4.steel);
  F.add(new THREE.ConeGeometry(0.14, 0.05, 8), 0.06, 0.27, -0.12, 0xd8786c);
  // le carport et ses panneaux solaires, la voiture, les vélos
  const C = F.sub(-0.64, 0, 0.66);
  for (const [a, b] of [[-0.18, -0.14], [0.18, -0.14], [-0.18, 0.14], [0.18, 0.14]] as [number, number][]) C.cyl(0.008, 0.008, 0.2, 4, a, 0, b, P4.steel);
  C.box(0.42, 0.014, 0.34, 0, 0.2, 0, P4.glulamD);
  for (let k = 0; k < 6; k++) C.box(0.016, 0.02, 0.36, -0.19 + k * 0.076, 0.214, 0, P4.glulam);
  { const [x, z] = F.at(-0.64, 0.66); K.solar(F.p, x, 0.236, z, 2, 0.16, 0.12); }
  car(F, -0.64, 0.66, Math.PI / 2, P3.paintBlue);
  bike(F, -0.3, 0.86, 0xd8786c, 0.2);
  // la famille : les enfants dans le bassin, la mère sur le transat, le père au four, le chien ; la pirogue, les planches
  F.fig(-0.1, 0.18, cloth(4, 2), 0.4, false, 'cheer', -0.03);
  F.fig(0.1, 0.26, cloth(4, 4), -2.0, false, 'idle', -0.03);
  F.fig(-0.3, -0.06, cloth(4, 1), Math.PI, true, 'idle', 0.03);
  umu(F, 0.84, -0.1);
  F.fig(0.74, -0.04, cloth(4, 3), 1.2);
  dog(F, 0.22, -0.02, 2.0, 0xc8a070, true);
  vaa(F, 0.3, 0.72, -0.2, 0.36, P3.paintRust);
  surfboards(F, 0.66, -0.94, 0, 3);
  // le jardin : frangipaniers, hibiscus, palmiers, lampadaires, la haie de cordylines du fond
  for (const [x, z, h] of [[-0.92, -0.92, 0.84], [0.92, -0.92, 0.76], [0.92, 0.6, 0.7], [-0.92, 0.2, 0.66]] as [number, number, number][]) F.palm(x, z, h);
  for (const [x, z, c] of [[-0.86, 0.5, 0xf4f0e8], [0.86, 0.32, 0xd8484a], [0.6, 0.6, 0xf0c848]] as [number, number, number][]) bush(F, x, z, 1.2, c);
  for (const x of [-0.2, 0.4]) modernLamp(F, x, 0.5, 0.3);
  for (let i = 0; i < 14; i++) F.add(new THREE.ConeGeometry(0.022, 0.08, 4), -0.86 + i * 0.13, 0.012, -0.96, i % 2 ? 0x6e2c3a : 0x4f8a3e, i);
  stonePath(F, [[-0.4, 0.94], [-0.36, 0.5], [-0.5, 0.06]], seed, P4.concreteD, 0.08);
}

function manor5(F: Fr) {
  const seed = 5500;
  F.box(1.96, 0.02, 1.96, 0, 0, 0, P5.shellD);
  // la villa bioclimatique : une large coque nacrée basse posée sur ses pilotis au-dessus du jardin, son toit de jardins
  // (pas une tour de coques : c'est la maison), et la haute voile solaire qui l'alimente
  const y0 = 0.02;
  stilts(F, -0.14, -0.4, 0.46, 0.3, 0.14 + y0, P5.shellD, 0.014, 2);
  nacreShell(F, -0.14, y0 + 0.14, -0.4, 0.5, 0.42, 0.28);
  shell(F, -0.14, y0 + 0.42, -0.4, 0.5, [[0.29, 0], [0.24, 0.03], [0, 0.04]], P5.algae, { segs: 4 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.2 : 0.12; F.add(new THREE.ConeGeometry(0.03, 0.07, 4), -0.14 + Math.cos(a) * (r + 0.2 * Math.abs(Math.cos(a))), y0 + 0.44, -0.4 + Math.sin(a) * r * 0.8, i % 3 ? TARO : 0x4f8a3e, a); }
  for (let k = 0; k < 3; k++) F.sphere(0.04, -0.3 + k * 0.16, y0 + 0.47, -0.4, 0x4a8a3e, 0.8);
  // l'escalier de nacre qui descend au jardin, la terrasse devant
  for (let k = 0; k < 4; k++) F.box(0.16, 0.012, 0.05, -0.14, y0 + 0.13 - k * 0.035, -0.04 + k * 0.05, P5.shell);
  F.box(0.6, 0.02, 0.2, -0.14, y0, 0.22, P5.shell);
  // les voiles solaires
  solarSail(F, 0.66, y0, -0.72, 1.0, -0.4);
  solarSail(F, -0.86, y0, -0.82, 0.6, 0.6);
  // la nacelle des invités, plus petite, sur ses pilotis ; sa passerelle
  stilts(F, 0.64, -0.12, 0.06, 0.1, 0.22, P5.shellD, 0.01, 2);
  nacreShell(F, 0.64, y0 + 0.22, -0.12, 0.08, 0.14, 0.16, P5.weave, { ry: 0.4 });
  F.box(0.4, 0.012, 0.06, 0.36, y0 + 0.2, -0.22, P5.shell, 0.4);
  // le jardin bioclimatique : terrasses en arc d'algues et de taros, le bassin d'eau de pluie et ses coraux, l'éolienne
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.55 + (i / 8) * 0.4), R = 0.5 + r * 0.14, x = 0.2 + Math.cos(a) * R, z = 0.18 + Math.sin(a) * R * 0.7;
    F.box(0.12, 0.03 + (2 - r) * 0.02, 0.1, x, y0, z, r % 2 ? P5.shell : P5.weave, -a);
    F.add(new THREE.ConeGeometry(0.026, 0.06, 4), x, y0 + 0.03 + (2 - r) * 0.02, z, (i + r) % 2 ? TARO : P5.algae, i);
  }
  F.cyl(0.24, 0.26, 0.04, 12, 0.46, y0, 0.46, P5.shell);
  F.add(new THREE.CircleGeometry(0.22, 12).rotateX(-Math.PI / 2), 0.46, y0 + 0.042, 0.46, WATER);
  coralGarden(F.sub(0, y0 + 0.02, 0), 0.46, 0.46, 0.14, seed, 8);
  F.add(new THREE.TorusGeometry(0.24, 0.006, 3, 20).rotateX(Math.PI / 2), 0.46, y0 + 0.044, 0.46, P5.neon, 0, 'neon');
  const W = F.sub(0.86, y0, 0.0);
  W.cyl(0.008, 0.012, 0.56, 5, 0, 0, 0, P5.shellD);
  for (let k = 0; k < 3; k++) W.add(new THREE.BoxGeometry(0.006, 0.2, 0.05).translate(0.04, 0, 0), 0, 0.5, 0, P5.shell, (k * Math.PI * 2) / 3, false, 0.15);
  W.sphere(0.012, 0, 0.62, 0, P5.neon2, 1, 'neon');
  // la vie : la famille sur la terrasse, les enfants au bassin, le chien, la capsule, les lanternes de nacre, les palmiers
  F.fig(-0.3, 0.2, cloth(5, 1), 0.4, true, 'idle', y0 + 0.02);
  F.fig(-0.02, 0.24, cloth(5, 2), -0.6, false, 'idle', y0 + 0.02);
  kid(F, 0.2, 0.36, cloth(5, 3), 0.6, 'run'); kid(F, 0.28, 0.62, cloth(5, 4), -2.2, 'cheer');
  dog(F, 0.0, 0.5, 1.0, 0xc8a070);
  car(F, -0.62, 0.72, 0.2, P5.shell);
  for (const [x, z] of [[-0.4, 0.42], [0.1, 0.84], [-0.86, 0.36]] as [number, number][]) shellLamp(F.sub(0, y0, 0), x, z, 0.26);
  for (const [x, z, h] of [[-0.92, 0.88, 0.7], [0.92, 0.86, 0.64], [0.92, -0.92, 0.76]] as [number, number, number][]) { F.cyl(0.06, 0.05, 0.05, 7, x, y0, z, P5.shell); F.palm(x, z, h); }
  hammock(F.sub(0, y0, 0), -0.62, 0.1, 0.4, 0.22, P5.neon2);
  surfboards(F.sub(0, y0, 0), -0.88, -0.2, Math.PI / 2, 3);
  vaa(F.sub(0, y0, 0), 0.0, 0.86, 0.1, 0.26, P5.shell);
}

// ---------- Les guetteurs ----------

/** Tour de guet de quatre perches liées qui se resserrent vers le haut, son plancher, l'échelle, le garde-corps */
function lashedTower(F: Fr, u: number, w: number, h: number, base: number, top: number, floors: number[]) {
  const G = F.sub(u, 0, w);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]) pole(G, [a * base, 0, b * base], [a * top, h + 0.12, b * top], 0.013, P0.postD);
  for (const y of floors) {
    const r = base + (top - base) * (y / (h + 0.12));
    for (const [a, b, ry] of [[0, -r, 0], [0, r, 0], [-r, 0, Math.PI / 2], [r, 0, Math.PI / 2]] as [number, number, number][]) G.rod(0.007, r * 2 + 0.04, a, y, b, P0.post, ry);
    // les ligatures en croix sur deux faces, sous chaque plancher
    for (const s of [-1, 1]) pole(G, [-r, y - 0.18, s * r], [r, y, s * r], 0.005, P0.sennit);
  }
  const t = top + 0.01;
  G.box(t * 2 + 0.08, 0.016, t * 2 + 0.08, 0, h, 0, P0.post);
  for (const [a, b, ry] of [[0, -t - 0.03, 0], [0, t + 0.03, 0], [-t - 0.03, 0, Math.PI / 2], [t + 0.03, 0, Math.PI / 2]] as [number, number, number][]) { G.rod(0.005, t * 2 + 0.06, a, h + 0.08, b, P0.postD, ry); }
  G.add(new THREE.BoxGeometry(0.03, h * 1.02, 0.012).translate(0, (h * 1.02) / 2, 0), 0.02, 0, base + 0.08, P0.post, 0, false, 0.08);
  return G;
}

function fire0(F: Fr) {
  const seed = 5600;
  sand(F, seed, 8, 0.85);
  // le tertre de rochers où se dresse la tour des guetteurs : quatre perches liées, le plancher, l'abri de palmes au sommet,
  // celui qui veille et sa conque
  for (let i = 0; i < 14; i++) { const h = (k: number) => hash2(i, k, seed), a = h(1) * Math.PI * 2, r = 0.08 + h(2) * 0.24; F.sphere(0.05 + h(3) * 0.05, -0.42 + Math.cos(a) * r, 0.0, -0.42 + Math.sin(a) * r, h(4) > 0.5 ? P0.basalt : P0.basaltL, 0.7); }
  const G = lashedTower(F.sub(0, 0.04, 0), -0.42, -0.42, 0.94, 0.17, 0.11, [0.36, 0.68]);
  fareRoof(G, 0, 0.94 + 0.2, 0, 0.04, 0.18, 0.18, { segs: 3 });
  for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]] as [number, number][]) G.cyl(0.006, 0.006, 0.2, 4, a, 0.95, b, P0.postD);
  G.fig(0.02, 0.04, cloth(0, 2), 0.6, false, 'idle', 0.956);
  conch(G, -0.06, 1.03, -0.02, 0.6);
  // le bûcher du signal sur sa pointe de rochers, prêt : palmes vertes pour la fumée
  pyre(F, 0.5, -0.62, false, 1.1);
  for (let i = 0; i < 5; i++) F.sphere(0.06, 0.4 + i * 0.06, 0.0, -0.78 + (i % 2) * 0.05, i % 2 ? P0.basalt : P0.basaltL, 0.6);
  // l'appentis où dorment ceux qui ne veillent pas, leurs nattes, le dormeur, le tambour d'alarme
  leanTo(F, 0.32, -0.12, 0, 0.5, 0.26, 0.26);
  F.box(0.44, 0.006, 0.22, 0.32, 0.004, -0.12, P1.mat);
  rolledMats(F, 0.48, -0.16, 0, 3);
  { const S = F.sub(0.18, 0, -0.1); S.box(0.16, 0.02, 0.05, 0, 0.004, 0, P0.tapa); S.sphere(0.02, 0.08, 0.016, 0, SKIN); }
  drum(F, 0.04, 0.12, 0.14);
  F.fig(0.0, 0.2, cloth(0, 4), 2.6, true);
  // l'eau pour le feu : les tubes de bambou pleins rangés debout, les calebasses, la fosse et ses tas de sable, les
  // batteurs de palmes
  for (let k = 0; k < 10; k++) F.cyl(0.013, 0.013, 0.14 + (k % 3) * 0.03, 5, -0.82 + (k % 5) * 0.03, 0, 0.18 + Math.floor(k / 5) * 0.03, P0.bamboo);
  F.rod(0.006, 0.2, -0.76, 0.12, 0.24, P0.postD);
  for (const s of [-1, 1]) F.cyl(0.006, 0.007, 0.15, 4, -0.76 + s * 0.1, 0, 0.24, P0.postD);
  ipu(F, -0.6, 0.36, 4, seed);
  F.add(new THREE.CircleGeometry(0.12, 8).rotateX(-Math.PI / 2).scale(1.4, 1, 1), 0.4, 0.006, 0.42, dark(P0.sand, 0.7));
  sandHeap(F, 0.66, 0.36); sandHeap(F, 0.22, 0.52, 0.8);
  beaters(F, 0.62, 0.0, -0.3, 5);
  // les guetteurs : celui qui arrive en courant avec la nouvelle, celle qui porte l'eau, l'enfant au pied du tertre
  carrier(F, -0.2, 0.62, 0.6, cloth(0, 1));
  F.fig(0.3, 0.74, cloth(0, 3), -2.6, false, 'run');
  kid(F, -0.62, 0.0, cloth(0, 2), 1.0, 'cheer');
  dog(F, -0.12, -0.06, 0.4, 0xc8a070, true);
  // le feu de garde, le chemin de pierres, les palmiers, l'étoffe et les filets
  pyre(F, -0.1, 0.36, true, 0.6);
  stonePath(F, [[-0.08, 0.6], [-0.24, 0.2], [-0.3, -0.12]], seed, P0.basaltL, 0.1);
  F.palm(0.9, 0.86, 0.72); F.palm(-0.9, -0.9, 0.6); F.palm(0.88, -0.2, 0.66); F.palm(-0.86, 0.82, 0.58);
  tapaFrame(F, 0.62, 0.86, 0.3);
  cocos(F, -0.42, 0.82, 6);
  banana(F, -0.9, 0.54, 0.36, 2);
  bush(F, 0.88, 0.48, 1, 0xf4f0e8);
}

function fire1(F: Fr) {
  const seed = 5610;
  sand(F, seed, 7, 0.86);
  // le poste des vigies : un haut tertre de basalte en trois gradins, la petite plate-forme de veille au sommet sous son
  // toit de palmes plat, le panier de feu du signal sur son mât
  const T: [number, number, number][] = [[0.76, 0.66, 0.14], [0.56, 0.48, 0.14], [0.36, 0.32, 0.16]];
  let y = 0;
  T.forEach(([wd, d, h], i) => { paepae(F.sub(0, y, 0), -0.44, -0.44, wd, d, h, seed + i, P0.basaltL, false); y += h; });
  for (let k = 0; k < 6; k++) F.box(0.12, 0.022, 0.05, -0.44, k * 0.074, -0.44 + 0.33 - k * 0.03, k % 2 ? P0.basaltL : P0.basalt);
  const G = F.sub(-0.44, y, -0.44);
  for (const [a, b] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]] as [number, number][]) carvedPost(G, a, b, 0.24, 0.01, false);
  G.box(0.34, 0.03, 0.3, 0, 0.24, 0, P0.thatch);
  G.box(0.36, 0.02, 0.32, 0, 0.262, 0, P0.thatchD);
  tapa(G, 0, 0.21, 0.152, 0.3, 0.026);
  G.fig(0.04, 0.0, cloth(1, 2), 0.7);
  conch(G, -0.08, 0.1, 0.06, 0.4);
  G.cyl(0.008, 0.012, 0.56, 4, 0.13, 0, -0.12, P0.postD);
  G.cyl(0.04, 0.026, 0.05, 6, 0.13, 0.56, -0.12, P2.lashBlack);
  G.flame(0.13, 0.6, -0.12, 0.9);
  // le bassin de pierre où l'eau est gardée pour le feu, amenée d'en haut par une gouttière de bambou sur ses fourches
  F.box(0.42, 0.08, 0.3, 0.46, 0, -0.5, P0.basalt);
  F.box(0.36, 0.004, 0.24, 0.46, 0.08, -0.5, WATER);
  for (let i = 0; i < 6; i++) F.box(0.07, 0.025, 0.05, 0.27 + i * 0.075, 0.08, -0.34, i % 2 ? P0.basaltL : P0.basalt);
  for (let k = 0; k < 4; k++) { const z = -0.66 - k * 0.1, h = 0.12 + k * 0.06; F.cyl(0.006, 0.008, h, 4, 0.52, 0, z, P0.postD); F.box(0.03, 0.006, 0.006, 0.52, h, z, P0.postD); }
  pole(F, [0.52, 0.12, -0.6], [0.52, 0.32, -0.98], 0.012, P0.bamboo);
  F.smoke(0.52, 0.08, -0.62, 0);
  // les calebasses rangées au bord du bassin, les batteurs de palmes, les tas de sable, le tambour d'alarme
  ipu(F, 0.2, -0.24, 4, seed);
  beaters(F, 0.76, -0.12, -Math.PI / 2, 5);
  sandHeap(F, 0.24, 0.16); sandHeap(F, 0.42, 0.22, 0.8);
  drum(F, -0.06, 0.06, 0.16);
  drum(F, 0.04, 0.0, 0.12);
  F.fig(0.02, 0.14, cloth(1, 4), Math.PI, true);
  // les vigies : celui qui monte au tertre, la porteuse d'eau, le coureur qui part prévenir, l'enfant
  F.fig(-0.44, -0.04, cloth(1, 3), Math.PI, false, 'idle', 0.14);
  carrier(F, 0.18, 0.5, -0.8, cloth(1, 1));
  F.fig(-0.3, 0.64, cloth(1, 2), 0.3, false, 'run');
  kid(F, -0.62, 0.36, cloth(1, 3), 2.0, 'run');
  // les torches de l'entrée, le poteau sculpté, le chemin, les arbres, les taros
  for (const s of [-1, 1]) torch(F, -0.44 + s * 0.24, -0.04, 0.3);
  carvedPost(F, 0.0, 0.42, 0.56, 0.022);
  stonePath(F, [[-0.1, 0.94], [-0.2, 0.5], [-0.44, 0.0]], seed, P0.basaltL, 0.08);
  taroPatch(F, 0.52, 0.76, 0.6, 0.24, seed);
  breadfruit(F, -0.86, 0.7, 0.44, 1);
  F.palm(0.9, -0.88, 0.74); F.palm(-0.9, -0.92, 0.64); F.palm(0.92, 0.3, 0.6);
  dog(F, 0.0, 0.32, 1.6, 0x8a6a4a, true);
  tapaFrame(F, -0.78, 0.3, 1.2);
  bush(F, -0.4, 0.88, 1); bush(F, 0.88, 0.5, 0.9, 0xf4f0e8);
}

function fire2(F: Fr) {
  const seed = 5620, th = 0.08;
  sand(F, seed, 6, 0.86);
  // la terrasse du fond et la palissade du pā ; la haute tour de guet à deux planchers, l'abri à pignon tout en haut, le
  // panier de feu du signal ; le guetteur et sa conque
  terrace(F, 0, -0.56, 1.84, 0.74, th, seed, true);
  palisade(F, [[-0.95, -0.2], [-0.95, -0.95], [0.95, -0.95], [0.95, -0.2]], 0.26, 0.12, 5);
  const B = F.sub(0, th, 0);
  const G = lashedTower(B, -0.46, -0.6, 1.16, 0.16, 0.12, [0.42, 0.8]);
  whare(G.sub(0, 1.176, 0), 0, 0, { wd: 0.24, d: 0.28, h: 0.12, open: true, eyes: false, roof: PA.reedD });
  G.fig(0.04, 0.06, cloth(2, 2), 0.4, false, 'idle', 1.176);
  conch(G, -0.07, 1.25, 0.08, 0.4);
  G.cyl(0.008, 0.012, 0.3, 4, 0.16, 1.17, -0.16, P0.postD);
  G.cyl(0.04, 0.026, 0.05, 6, 0.16, 1.47, -0.16, P2.lashBlack);
  G.flame(0.16, 1.51, -0.16, 0.9);
  // la citerne de pierre creusée dans la terrasse, la chaîne de ceux qui se passent les calebasses jusqu'au toit qui fume,
  // les batteurs de palmes, le sable
  B.box(0.4, 0.012, 0.3, 0.34, 0, -0.6, P0.basalt);
  B.box(0.34, 0.004, 0.24, 0.34, 0.012, -0.6, WATER);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; B.sphere(0.03, 0.34 + Math.cos(a) * 0.2, 0.01, -0.6 + Math.sin(a) * 0.15, i % 2 ? P0.basalt : P0.basaltL, 0.6); }
  // la perche à balancier qui puise
  B.cyl(0.012, 0.014, 0.26, 5, 0.6, 0, -0.66, P0.postD);
  pole(B, [0.42, 0.14, -0.58], [0.84, 0.36, -0.74], 0.007, P0.post);
  B.sphere(0.02, 0.84, 0.36, -0.74, P0.basalt);
  beaters(B, 0.74, -0.34, -Math.PI / 2, 4);
  // la chaîne d'eau, de la citerne à l'abri à pignon qui a pris feu (un toit roussi qui fume, qu'on arrose)
  const chain: [number, number][] = [[0.34, -0.3], [0.26, 0.04], [0.08, 0.36]];
  chain.forEach(([x, z], i) => { F.fig(x, z, cloth(2, i), i % 2 ? 0.8 : -2.4, false, i % 2 ? 'cheer' : 'idle', z < -0.18 ? th : 0); F.sphere(0.016, x + 0.04, (z < -0.18 ? th : 0) + 0.16, z + 0.02, 0xb8904a); });
  const S = F.sub(-0.32, 0, 0.56);
  whare(S, 0, 0, { wd: 0.3, d: 0.32, h: 0.14, open: true, eyes: false, roof: dark(PA.reed, 0.6) });
  S.smoke(0.0, 0.26, 0.0, 2);
  S.fig(0.16, 0.06, cloth(2, 3), 1.4, false, 'cheer');
  sandHeap(F, -0.66, 0.36); sandHeap(F, -0.04, 0.72, 0.8);
  // le pātaka, le tambour, les gardes au pied de la tour, la porte de la terrasse
  pataka(B, 0.0, -0.52, 0.3, 0.9);
  drum(B, -0.16, -0.32, 0.14);
  B.fig(-0.26, -0.3, cloth(2, 4), 0.4);
  kumara(F, 0.6, 0.66, 4, 2, seed);
  F.palm(0.92, 0.86, 0.74); F.palm(-0.92, 0.88, 0.64);
  dog(F, 0.6, 0.2, 2.2, 0xc8a070);
  kid(F, -0.62, 0.72, cloth(2, 2), 0.4, 'run');
  bush(F, 0.24, 0.9, 1);
}

// ---------- Le poste des gardes ----------

function police1(F: Fr) {
  const seed = 5700;
  sand(F, seed, 6, 0.86);
  // la cour dallée de corail, son muret bas de basalte ; deux abris en A des gardes qui se font face de part et d'autre
  // du chemin (pas de fare sur paepae : c'est la maison) ; au fond, la pierre du juge où l'ancien règle les querelles
  F.box(1.5, 0.01, 1.2, 0, 0, -0.24, P1.coral);
  for (let i = 0; i < 18; i++) F.box(0.08, 0.004, 0.08, -0.68 + (i % 6) * 0.27, 0.01, -0.7 + Math.floor(i / 6) * 0.3, i % 2 ? P1.coralD : dark(P1.coral, 0.94), hash2(i, 1, seed));
  const wall: [number, number][] = [];
  for (let i = 0; i < 18; i++) wall.push([-0.76 + i * 0.09, -0.86]);
  for (let i = 0; i < 12; i++) { wall.push([-0.78, -0.82 + i * 0.09]); wall.push([0.78, -0.82 + i * 0.09]); }
  wall.forEach(([x, z], i) => F.box(0.09, 0.07 + hash2(i, 2, seed) * 0.03, 0.07, x, 0, z, i % 3 ? P0.basalt : P0.basaltL, (hash2(i, 3, seed) - 0.5) * 0.3));
  for (const s of [-1, 1]) aFrame(F, s * 0.46, -0.3, s > 0 ? Math.PI : 0, 0.42, 0.18, 0.36, seed + s);
  for (const s of [-1, 1]) {
    F.box(0.36, 0.004, 0.3, s * 0.46, 0.01, -0.3, P1.mat);
    rolledMats(F, s * 0.46, -0.44, 0, 2);
    F.fig(s * 0.46, -0.24, cloth(1, s + 2), s > 0 ? -Math.PI / 2 : Math.PI / 2, true, 'idle', 0.01);
  }
  judgeSeat(F, 0, -0.66);
  F.fig(0, -0.62, cloth(1, 1), 0, true, 'idle', 0.05);
  F.cyl(0.005, 0.005, 0.3, 3, 0.07, 0.05, -0.6, P1.carvedD);
  for (const [x, r, k] of [[-0.1, 2.6, 2], [0.1, -2.6, 4]] as [number, number, number][]) F.fig(x, -0.34, cloth(1, k), r, true, 'idle', 0.01);
  // le poteau du rāhui que les gardes font respecter, le râtelier des lances, la conque, le tambour, les torches
  rahui(F, 0.34, -0.7, 0.76);
  spearRack(F, -0.4, -0.72, 0, 5);
  conch(F, 0.12, 0.004, -0.8);
  drum(F, -0.2, -0.76, 0.14);
  for (const s of [-1, 1]) torch(F, s * 0.2, 0.3, 0.32);
  // l'entrée : deux poteaux sculptés, la corde tendue entre eux, les deux gardes à la lance ; ceux qui font la ronde
  for (const s of [-1, 1]) carvedPost(F, s * 0.2, 0.42, 0.5, 0.022);
  F.rod(0.003, 0.4, 0, 0.3, 0.42, P0.sennit);
  for (const s of [-1, 1]) guard(F, s * 0.3, 0.5, 0, cloth(1, 2));
  guard(F, 0.66, 0.6, -1.0, cloth(1, 4));
  guard(F, -0.7, 0.24, 2.2, cloth(1, 2));
  // dehors : ceux qui attendent d'être entendus, assis, le chien, les enfants, les palmiers, l'arbre à pain, les taros
  F.fig(-0.12, 0.72, cloth(1, 3), Math.PI, true);
  F.fig(0.04, 0.76, cloth(1, 1), Math.PI * 0.9, true);
  F.fig(0.46, 0.84, cloth(1, 4), -2.4);
  kid(F, -0.46, 0.7, cloth(1, 2), 0.4, 'run');
  dog(F, 0.18, 0.66, -0.6, 0x8a6a4a, true);
  ipu(F, -0.62, 0.52, 3, seed);
  taroPatch(F, 0.62, 0.86, 0.5, 0.16, seed);
  F.palm(-0.92, -0.92, 0.8); F.palm(0.92, -0.92, 0.72); F.palm(0.92, 0.28, 0.66);
  breadfruit(F, -0.86, 0.28, 0.44, 2);
  bush(F, 0.66, 0.36, 1);
}

function police2(F: Fr) {
  const seed = 5710, th = 0.08;
  sand(F, seed, 6, 0.86);
  // la terrasse des gardes au fond, la palissade ; la haute plate-forme de garde du pā sur ses six poteaux, d'où l'on voit
  // toute la cour, son abri à pignon et ses gardes (pas une maison : un poste ouvert, en l'air)
  terrace(F, 0, -0.56, 1.84, 0.74, th, seed, true);
  palisade(F, [[-0.95, -0.2], [-0.95, -0.95], [0.95, -0.95], [0.95, -0.2]], 0.26, 0.12, 5);
  const B = F.sub(0, th, 0), P = B.sub(0.36, 0, -0.6), ph = 0.36;
  for (const x of [-0.3, 0, 0.3]) for (const z of [-0.15, 0.15]) { P.cyl(0.014, 0.016, ph, 5, x, 0, z, P1.carved); P.box(0.03, 0.04, 0.03, x, ph - 0.06, z, PA.red); }
  for (const z of [-0.15, 0.15]) pole(P, [-0.3, 0.04, z], [0.0, ph - 0.04, z], 0.006, P0.sennit);
  P.box(0.72, 0.022, 0.38, 0, ph, 0, P0.post);
  for (let k = 0; k < 8; k++) P.box(0.006, 0.004, 0.36, -0.315 + k * 0.09, ph + 0.022, 0, P0.postD);
  for (const [a, b, ry, l] of [[0, 0.19, 0, 0.72], [0.36, 0, Math.PI / 2, 0.38], [-0.36, 0, Math.PI / 2, 0.38]] as [number, number, number, number][]) P.rod(0.005, l, a, ph + 0.1, b, PA.redD, ry);
  for (let k = 0; k < 9; k++) P.box(0.008, 0.1, 0.008, -0.34 + k * 0.085, ph + 0.022, 0.19, P0.postD);
  whare(P.sub(0.16, ph + 0.022, -0.02), 0, 0, { wd: 0.3, d: 0.3, h: 0.14, open: true, eyes: false, roof: PA.reedD });
  P.add(new THREE.BoxGeometry(0.03, ph * 1.15, 0.014).translate(0, (ph * 1.15) / 2, 0), -0.4, 0, 0.12, P0.post, 0, false, 0.3);
  guard(P, -0.16, 0.08, 0, cloth(2, 2), 0.3, ph + 0.022);
  guard(P, 0.16, 0.06, 0.3, cloth(2, 4), 0.3, ph + 0.022);
  spearRack(B, 0.36, -0.86, 0, 6, 0.34);
  // le gong de bois entre ses deux hauts poteaux rouges, qui appelle les gardes ; le poteau du rāhui
  gong(B, -0.44, -0.66, 0, 0.7);
  B.fig(-0.28, -0.56, cloth(2, 3), -0.6);
  rahui(B, -0.84, -0.4, 0.8);
  // la cour d'exercice : deux paires qui s'exercent au bâton, le maître qui les regarde, le râtelier des bâtons
  sparring(F, -0.36, 0.1, 0.2, cloth(2, 1), cloth(2, 4));
  sparring(F, 0.2, 0.26, -0.3, cloth(2, 2), cloth(2, 0));
  F.fig(-0.06, -0.06, cloth(2, 3), Math.PI, false, 'idle');
  F.cyl(0.005, 0.005, 0.3, 3, 0.0, 0, -0.06, P1.carvedD);
  spearRack(F, 0.7, 0.0, -Math.PI / 2, 4, 0.3);
  F.add(new THREE.CircleGeometry(0.3, 10).rotateX(-Math.PI / 2).scale(1.6, 1, 1), -0.06, 0.006, 0.18, dark(P0.sand, 0.82));
  // l'ancien qui juge assis sur son banc sculpté, ceux qui l'écoutent ; les torches
  const J = F.sub(-0.6, 0, 0.56);
  J.box(0.24, 0.05, 0.08, 0, 0, 0, P1.carved);
  J.box(0.26, 0.1, 0.02, 0, 0.05, -0.04, PA.red);
  for (let k = 0; k < 3; k++) J.add(new THREE.CircleGeometry(0.005, 5), -0.08 + k * 0.08, 0.12, -0.028, P1.nacre);
  J.fig(0, 0.0, cloth(2, 1), 0, true, 'idle', 0.05);
  J.fig(-0.06, 0.18, cloth(2, 2), Math.PI, true);
  J.fig(0.08, 0.2, cloth(2, 4), Math.PI * 0.9, true);
  for (const s of [-1, 1]) torch(F, s * 0.24, -0.16, 0.34);
  // la porte : deux poteaux sculptés, les gardes à la lance ; dehors les kūmara, le chien, les enfants, les palmiers
  for (const s of [-1, 1]) { carvedPost(F, s * 0.14, 0.86, 0.52, 0.024); guard(F, s * 0.26, 0.82, 0, cloth(2, 2)); }
  kumara(F, 0.62, 0.66, 4, 3, seed);
  kid(F, 0.36, 0.62, cloth(2, 2), -0.6, 'cheer');
  dog(F, -0.24, 0.66, 0.8, 0xc8a070, true);
  F.palm(0.92, 0.9, 0.72); F.palm(-0.92, 0.88, 0.62);
  bush(F, 0.0, 0.92, 1);
}

// ---------- La maison des explorateurs ----------

function explorers2(F: Fr) {
  const seed = 5800, th = 0.08;
  sand(F, seed, 6, 0.86);
  // le lieu du départ : la terrasse du fond et sa palissade, la longue maison ouverte où s'entassent les vivres de la
  // traversée, les hauts perchoirs des frégates qui portent les messages, la grande pirogue double qu'on charge
  terrace(F, -0.1, -0.6, 1.66, 0.7, th, seed, true);
  palisade(F, [[-0.95, -0.5], [-0.95, -0.95], [0.75, -0.95]], 0.24, 0.13, 5);
  const B = F.sub(0, th, 0);
  whare(B, -0.36, -0.62, { wd: 0.4, d: 0.86, h: 0.22, open: true, ry: Math.PI / 2, roof: PA.reedD });
  provisions(B, -0.6, -0.62, seed, 7);
  provisions(B, -0.26, -0.64, seed + 1, 6);
  for (let k = 0; k < 3; k++) plants(B, -0.08 + (k % 2) * 0.06, -0.54 - k * 0.06, 1);
  chest(B, -0.06, -0.78, 0.2);
  B.fig(-0.44, -0.5, cloth(2, 2), 0.3, true);
  // l'ancien navigateur qui dit la route, son bâton levé vers le large ; ceux qui l'écoutent
  B.fig(0.3, -0.42, cloth(2, 1), 0.6, false, 'cheer');
  B.cyl(0.005, 0.005, 0.32, 3, 0.36, 0, -0.42, P1.carvedD);
  for (const [x, z, r] of [[0.18, -0.26, 2.8], [0.4, -0.24, -2.6]] as [number, number, number][]) B.fig(x, z, cloth(2, x * 10), r, true);
  voyageMast(F, 0.86, -0.36, 1.06);
  birdPerch(B, 0.5, -0.72, 0.3, seed);
  // la grande pirogue double qu'on charge sur ses rouleaux de bois : la voile dressée, les plants dans l'abri, le cochon
  // qu'on hisse, ceux qui portent les paniers
  for (let k = 0; k < 4; k++) F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 5).rotateX(Math.PI / 2), 0.0 + k * 0.16, 0.014, 0.52, P0.postD, 0.25);
  paCanoe(F.sub(0, 0.03, 0), 0.22, 0.52, 0.25, 0.76);
  plants(F.sub(0, 0.09, 0), 0.32, 0.46, 0.8);
  plants(F.sub(0, 0.09, 0), 0.12, 0.58, 0.8);
  pig(F.sub(0, 0.09, 0), 0.38, 0.6, 0.4, 0x3a2e2a);
  for (const [x, z, r, k] of [[-0.22, 0.32, 2.2, 1], [0.58, 0.22, -2.2, 4]] as [number, number, number, number][]) { F.fig(x, z, cloth(2, k), r, false, 'run'); F.sphere(0.022, x, 0.2, z, 0x6f9a48); }
  F.fig(0.66, 0.66, cloth(2, 2), -1.6, false, 'cheer');
  // le chemin vers la plage, les coffres et les calebasses qui attendent, les poules en cage, les palmiers
  chest(F, -0.62, 0.38, 0.6);
  const C = F.sub(-0.74, 0, 0.62);
  C.box(0.12, 0.08, 0.08, 0, 0, 0, P0.bamboo);
  for (let k = 0; k < 5; k++) C.box(0.004, 0.08, 0.084, -0.05 + k * 0.025, 0, 0, P0.postD);
  hen(C, 0, 0, 0.4, 0xa8643a);
  carvedPost(F, 0.08, -0.16, 0.46, 0.022);
  dog(F, -0.3, 0.86, 1.2, 0xc8a070);
  F.palm(0.92, 0.9, 0.74); F.palm(-0.92, 0.9, 0.66);
}

function explorers3(F: Fr, v: number) {
  const seed = 5810, roof = [P3.paintBlue, P3.paintGreen, P3.paintRust][v % 3];
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P1.coralD);
  // la compagnie : un long corps de chaux sous son toit de tôle arrondi, et sa tour carrée de la salle des cartes,
  // couronnée d'une lanterne vitrée où l'on lit le temps et le ciel (pas une maison : un bureau et sa tour)
  const G = F.sub(0.14, 0.012, -0.52);
  G.box(0.94, 0.3, 0.4, 0, 0, 0, P3.lime);
  G.box(0.96, 0.03, 0.42, 0, 0, 0, P3.limeD);
  tapa(G, 0, 0.26, 0.203, 0.9, 0.026);
  ironRoof(G.sub(0, 0.3, 0), 0.6, 0.3, 0.26, roof);
  for (const x of [-0.32, -0.16, 0.16, 0.32]) {
    G.box(0.07, 0.14, 0.01, x, 0.07, 0.201, P3.win, 0, true);
    for (const t of [-1, 1]) G.box(0.03, 0.14, 0.006, x + t * 0.052, 0.07, 0.205, P3.paintGreen);
  }
  G.box(0.14, 0.22, 0.012, 0, 0, 0.202, P1.carvedD);
  // le porche à poteaux sculptés et sa marquise, l'enseigne de la boussole
  G.box(0.36, 0.014, 0.14, 0, 0, 0.27, P0.post);
  for (const s of [-1, 1]) carvedPost(G, s * 0.16, 0.33, 0.24, 0.01, false);
  G.add(new THREE.BoxGeometry(0.4, 0.01, 0.16).translate(0, 0, 0.08), 0, 0.25, 0.2, roof, 0, false, 0, 0.2);
  G.add(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 12).rotateX(Math.PI / 2), 0, 0.33, 0.206, P0.tapa);
  for (let k = 0; k < 4; k++) G.box(0.006, 0.08, 0.004, 0, 0.33, 0.212, k % 2 ? P2.lashBlack : P2.lashRed, 0, false, (k * Math.PI) / 4);
  // la tour carrée, ses fenêtres, son balcon, la lanterne octogonale vitrée, la girouette et l'anémomètre
  const T = F.sub(-0.52, 0.012, -0.5);
  T.box(0.28, 0.82, 0.28, 0, 0, 0, P3.lime);
  for (const y of [0.3, 0.58]) T.box(0.3, 0.02, 0.3, 0, y, 0, P3.limeD);
  for (const y of [0.12, 0.38, 0.62]) for (const [a, b, r] of [[0, 0.141, 0], [0.141, 0, Math.PI / 2]] as [number, number, number][]) T.box(0.06, 0.12, 0.008, a, y, b, P3.win, r, true);
  tapa(T, 0, 0.78, 0.142, 0.26, 0.026);
  T.box(0.36, 0.016, 0.36, 0, 0.82, 0, P0.post);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; T.box(0.008, 0.06, 0.008, Math.cos(a) * 0.17, 0.836, Math.sin(a) * 0.17, P2.lashBlack); }
  T.add(new THREE.TorusGeometry(0.17, 0.005, 3, 8).rotateX(Math.PI / 2), 0, 0.89, 0, P2.lashBlack);
  T.cyl(0.11, 0.11, 0.16, 8, 0, 0.836, 0, P3.win, true);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; T.box(0.01, 0.16, 0.01, Math.cos(a) * 0.112, 0.836, Math.sin(a) * 0.112, P3.lime); }
  T.add(new THREE.ConeGeometry(0.14, 0.12, 8), 0, 1.056, 0, roof, Math.PI / 8);
  T.cyl(0.004, 0.004, 0.2, 3, 0, 1.11, 0, P2.lashBlack);
  T.box(0.08, 0.004, 0.004, 0, 1.28, 0, P2.lashBlack, 0.4);
  T.add(new THREE.ConeGeometry(0.012, 0.04, 3).rotateZ(-Math.PI / 2), 0.05, 1.27, 0, P2.lashBlack, 0.4);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; T.rod(0.002, 0.05, Math.cos(a) * 0.025, 1.22, Math.sin(a) * 0.025, P2.lashBlack, -a); T.sphere(0.008, Math.cos(a) * 0.05, 1.22, Math.sin(a) * 0.05, P3.iron); }
  // la lunette sur le balcon et celui qui observe
  T.add(new THREE.CylinderGeometry(0.008, 0.012, 0.12, 5).rotateZ(1.1), 0.12, 0.9, 0.12, P3.iron);
  T.fig(0.12, 0.08, cloth(3, 2), 0.8, false, 'idle', 0.836);
  // le mât de signaux : la vergue, la drisse et ses pavillons, le drapeau de l'île au sommet
  const M = F.sub(0.8, 0, 0.06);
  M.cyl(0.01, 0.016, 1.24, 5, 0, 0, 0, P3.lime);
  M.rod(0.006, 0.36, 0, 0.92, 0, P2.lashBlack);
  flag(M, 0, 0, 1.24, P3.lime);
  const cols = [0xd8484a, P3.lime, P3.paintBlue, 0xe0b04a, P2.lashBlack, 0xd8484a];
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; M.box(0.004, 0.04, 0.04, s * 0.18 * (1 - t) + s * 0.02, 0.9 - t * 0.8, s * t * 0.05, cols[(k + (s > 0 ? 2 : 0)) % cols.length]); }
  for (const s of [-1, 1]) pole(M, [s * 0.18, 0.92, 0], [s * 0.02, 0.0, s * 0.06], 0.002, P0.sennit);
  // la cour : la rose des vents incrustée dans le dallage, les malles et les caisses qu'on charge, le grand globe céleste
  // sur son pied, la charrette des bagages, la pirogue de la dernière expédition sur ses tréteaux
  const R = F.sub(-0.08, 0.012, 0.34);
  R.add(new THREE.CircleGeometry(0.24, 16).rotateX(-Math.PI / 2), 0, 0.002, 0, P1.coral);
  R.add(new THREE.RingGeometry(0.2, 0.23, 16).rotateX(-Math.PI / 2), 0, 0.004, 0, P1.carvedD);
  for (let k = 0; k < 8; k++) R.add(new THREE.CircleGeometry(0.05, 3).rotateX(-Math.PI / 2).scale(0.5, 1, k % 2 ? 2.2 : 3.6).translate(0, 0, k % 2 ? 0.08 : 0.12), 0, 0.005 + k * 0.0002, 0, k % 2 ? P0.tapaBrown : P2.lashBlack, (k * Math.PI) / 4);
  for (const [x, z, r, c] of [[0.36, 0.0, 0.3, 0x6a4a30], [0.46, 0.08, -0.4, 0x8a5a3a], [0.4, 0.14, 1.2, P3.paintBlue]] as [number, number, number, number][]) chest(F, x, z, r, c);
  for (let i = 0; i < 5; i++) F.box(0.1, 0.08, 0.08, -0.72 + (i % 3) * 0.11, Math.floor(i / 3) * 0.08, 0.06, P0.post, hash2(i, 2, seed) * 0.3);
  F.cyl(0.012, 0.03, 0.14, 6, 0.42, 0.012, 0.52, P1.carvedD);
  F.sphere(0.08, 0.42, 0.24, 0.52, P1.nightBlue);
  F.add(new THREE.TorusGeometry(0.09, 0.006, 3, 14), 0.42, 0.24, 0.52, OIL, 0.5);
  for (let k = 0; k < 5; k++) F.sphere(0.008, 0.42 + Math.cos(k * 1.3) * 0.07, 0.24 + Math.sin(k * 2.1) * 0.05, 0.52 + 0.04, P5.neon2);
  canoeOnTrestles(F, -0.5, 0.72, 0.1, 0.44, P1.carved);
  const C = F.sub(0.7, 0, 0.7, -0.4);
  C.box(0.2, 0.05, 0.13, 0, 0.06, 0, P0.post);
  for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 8).rotateX(Math.PI / 2), 0, 0.055, s * 0.075, P0.postD);
  C.rod(0.005, 0.18, 0.17, 0.08, 0.045, P0.post); C.rod(0.005, 0.18, 0.17, 0.08, -0.045, P0.post);
  chest(C, -0.03, 0, 0.1); C.box(0.07, 0.05, 0.06, 0.06, 0.11, 0, 0x8a5a3a);
  // les explorateurs qui partent et ceux qui reviennent, en chemises du Pacifique ; le réverbère, les palmiers, le banc
  for (const [x, z, r, k, p] of [[0.2, 0.3, 2.8, 1, 'idle'], [0.3, 0.42, -2.4, 3, 'cheer'], [-0.2, 0.62, 0.4, 2, 'run'], [0.6, 0.4, -1.2, 4, 'idle']] as [number, number, number, number, 'idle' | 'cheer' | 'run'][]) F.fig(x, z, cloth(3, k), r, false, p);
  F.fig(0.14, -0.12, P3.lime, Math.PI * 0.1, false, 'idle', 0.012);
  gasLamp(F, -0.36, 0.3); gasLamp(F, 0.24, 0.86);
  seat(F, -0.2, 0.92, Math.PI, P3.paintGreen);
  for (const [x, z, h] of [[-0.92, -0.9, 0.8], [0.92, -0.9, 0.72], [-0.92, 0.4, 0.7], [0.92, 0.84, 0.62]] as [number, number, number][]) F.palm(x, z, h);
  bike(F, -0.84, 0.86, roof, 0.4);
  dog(F, 0.0, 0.62, -0.6, 0xc8a070, true);
  bush(F, 0.6, -0.12, 1, 0xf4f0e8); bush(F, -0.3, -0.12, 1);
  // (seconde passe) la véranda le long de la compagnie, ses poteaux sculptés ; la table où l'on étudie la carte des îles ;
  // l'abri à lattes des instruments du temps
  G.box(0.94, 0.012, 0.12, 0, 0, 0.27, P0.post);
  for (const x of [-0.44, -0.28, 0.28, 0.44]) carvedPost(G, x, 0.32, 0.25, 0.009, false);
  G.add(new THREE.BoxGeometry(0.96, 0.01, 0.14).translate(0, 0, 0.07), 0, 0.25, 0.2, roof, 0, false, 0, 0.2);
  const D = F.sub(-0.1, 0.012, -0.02);
  D.box(0.22, 0.012, 0.12, 0, 0.07, 0, P0.post);
  for (const s of [-1, 1]) D.box(0.012, 0.07, 0.1, s * 0.09, 0, 0, P0.postD);
  D.box(0.18, 0.002, 0.1, 0, 0.082, 0, P0.tapa);
  for (let k = 0; k < 5; k++) D.box(0.014, 0.003, 0.01, -0.06 + k * 0.03, 0.084, (k % 2) * 0.03 - 0.015, P1.nightBlue);
  D.fig(-0.16, 0.0, cloth(3, 1), -Math.PI / 2, true); D.fig(0.16, 0.0, cloth(3, 4), Math.PI / 2, true);
  const S = F.sub(0.62, 0.012, -0.12);
  for (const [a, b] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]] as [number, number][]) S.box(0.008, 0.14, 0.008, a, 0, b, P3.lime);
  S.box(0.09, 0.08, 0.09, 0, 0.14, 0, P3.lime);
  for (let k = 0; k < 3; k++) S.box(0.092, 0.004, 0.004, 0, 0.155 + k * 0.022, 0.046, P3.limeD);
  S.box(0.1, 0.012, 0.1, 0, 0.22, 0, P3.limeD);
}

// ---------- Le lieu du conseil ----------

function senate1(F: Fr) {
  const seed = 5900;
  sand(F, seed, 5, 0.86);
  // le fale fono : la longue maison ovale du conseil, ouverte de tous côtés (pas le fare rond à murs de nattes : c'est la
  // maison), son grand toit de palmes sur une rangée de poteaux, sur sa plate-forme de corail à deux gradins. Chaque chef
  // s'assied à son poteau ; au milieu, le bol de kava
  paepae(F, 0, -0.34, 1.6, 1.0, 0.05, seed, P1.coral, true);
  paepae(F.sub(0, 0.05, 0), 0, -0.38, 1.36, 0.78, 0.04, seed + 1, P1.coral, false);
  const G = F.sub(0, 0.09, -0.38), m = 0.6;
  const ring = stadium(m, 0.34, 4);
  for (let k = 1; k < 3; k++) for (const t of [-1, 1]) ring.push([-m / 2 + (k * m) / 3, t * 0.34]);
  for (const [a, b] of ring) G.cyl(0.013, 0.015, 0.24, 5, a, 0, b, P1.carved);
  for (const x of [-0.2, 0.2]) G.cyl(0.02, 0.024, 0.56, 6, x, 0, 0, P1.carvedD);
  G.rod(0.012, 0.5, 0, 0.52, 0, P1.carvedD);
  fareRoof(G, 0, 0.24, 0, m, 0.46, 0.42, { segs: 5 });
  // les stores de nattes roulés sous l'égout, entre les poteaux
  for (const [a, b] of ring) G.add(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 5).rotateZ(Math.PI / 2), a, 0.2, b * 1.04, P1.mat, Math.abs(b) > 0.3 ? 0 : Math.PI / 2);
  // les chefs assis à leurs poteaux, tournés vers le milieu ; le bol de kava et celui qui le sert ; l'orateur debout
  G.box(0.86, 0.004, 0.5, 0, 0.002, 0, P1.mat);
  ring.forEach(([a, b], i) => { if (i % 2) return; const x = a * 0.86, z = b * 0.82; G.fig(x, z, cloth(1, i), Math.atan2(-x, -z), true); });
  kavaBowl(G, 0, 0.02, 0, 1);
  G.fig(0.0, 0.14, cloth(1, 1), Math.PI, true);
  G.fig(0.3, 0.2, cloth(1, 3), -2.4, false, 'cheer');
  G.cyl(0.005, 0.005, 0.32, 3, 0.35, 0, 0.2, P1.carvedD);
  // le malae devant : la place nue bordée de pierres blanches, où l'on se tient avant d'entrer ; les nattes fines pliées
  // qu'on offre ; les tambours
  for (let i = 0; i < 9; i++) F.box(0.05, 0.03, 0.04, -0.8 + i * 0.2, 0, 0.92, P1.coral);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.box(0.04, 0.03, 0.05, s * 0.82, 0, 0.32 + i * 0.2, P1.coral);
  for (let k = 0; k < 4; k++) F.box(0.12, 0.012, 0.08, -0.5 + (k % 2) * 0.02, k * 0.012, 0.56, k % 2 ? P1.mat : dark(P1.mat, 0.88));
  F.fig(-0.36, 0.62, cloth(1, 4), Math.PI, false, 'idle');
  F.fig(-0.22, 0.7, cloth(1, 2), Math.PI * 0.9, false, 'idle');
  F.fig(0.3, 0.6, cloth(1, 3), Math.PI, false, 'idle');
  for (const s of [-1, 1]) drum(F, s * 0.6, 0.3, 0.14);
  // les deux poteaux sculptés du chemin, les torches, l'offrande de cochon et de taros sur sa natte
  for (const s of [-1, 1]) { carvedPost(F, s * 0.18, 0.36, 0.62, 0.026); torch(F, s * 0.34, 0.3, 0.32); }
  F.box(0.22, 0.004, 0.14, 0.48, 0.004, 0.72, P1.mat);
  pig(F, 0.44, 0.72, 0.3, 0x3a2e2a);
  for (let k = 0; k < 4; k++) F.sphere(0.02, 0.54 + (k % 2) * 0.04, 0.02, 0.68 + Math.floor(k / 2) * 0.05, 0x8a6a5a, 1.2);
  // les grands arbres à pain derrière, les palmiers, la haie de cordylines, les enfants qui regardent de loin
  breadfruit(F, -0.88, -0.88, 0.5, 1); breadfruit(F, 0.88, -0.88, 0.48, 2);
  F.palm(-0.92, 0.3, 0.74); F.palm(0.92, 0.4, 0.66);
  for (let i = 0; i < 8; i++) F.add(new THREE.ConeGeometry(0.024, 0.08, 4), -0.9 + i * 0.05, 0, 0.66 - i * 0.02, i % 2 ? 0x6e2c3a : 0x4f8a3e, i);
  dog(F, -0.66, 0.84, 0.6, 0x8a6a4a, true);
  bush(F, 0.0, 0.98, 1, 0xf4f0e8);
}

/**
 * Long abri bas du conseil, sans murs : un seul pan de palmes en rangs de bottes, haut devant (côté place, +z local) et bas
 * derrière, les poteaux rouges sculptés devant, les poteaux bruns derrière, la planche de rive rouge et ses yeux de nacre
 */
function councilShed(F: Fr, u: number, w: number, ry: number, len: number, d: number, hF: number, hB: number, seed: number) {
  const G = F.sub(u, 0, w, ry), a = Math.atan2(hF - hB, d), L = Math.hypot(hF - hB, d), c = P0.thatch;
  const tints = [c, dark(c, 0.86), new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.45).getHex(), dark(c, 0.93)];
  const n = Math.max(2, Math.round(len / 0.26));
  for (let k = 0; k <= n; k++) {
    const x = -len / 2 + 0.03 + (k * (len - 0.06)) / n;
    G.box(0.026, hF, 0.024, x, 0, d / 2, PA.red);
    G.sphere(0.014, x, hF * 0.62, d / 2 + 0.012, PA.redD, 1.2);
    G.cyl(0.01, 0.012, hB, 5, x, 0, -d / 2, P1.carvedD);
  }
  G.add(new THREE.BoxGeometry(len + 0.08, 0.016, L + 0.06).rotateX(-a), 0, (hF + hB) / 2 + 0.01, 0, dark(c, 0.78));
  const ny = Math.cos(a), nz = -Math.sin(a), rows = 2;
  for (let j = 0; j < rows; j++) {
    const t = (j + 0.5) / rows, y = hB + t * (hF - hB) + 0.01, z = -d / 2 + t * d, off = 0.012 + j * 0.003;
    for (let x = -len / 2 - 0.04, i = 0; x < len / 2 + 0.03; i++) {
      const hh = (q: number) => hash2(i, j * 9 + q, seed), bw = Math.min(0.08 + hh(1) * 0.07, len / 2 + 0.04 - x);
      G.add(new THREE.BoxGeometry(bw - 0.005, 0.014, L / rows + 0.035).rotateX(-a), x + bw / 2, y + ny * off, z + nz * off, tints[Math.floor(hh(2) * tints.length)]);
      x += bw;
    }
  }
  // la planche de rive rouge sous l'égout, ses yeux de nacre ; les nattes fines au sol
  G.box(len + 0.08, 0.034, 0.012, 0, hF - 0.03, d / 2 + 0.032, PA.red);
  for (let k = 0; k < 5; k++) G.add(new THREE.CircleGeometry(0.006, 5), -len * 0.4 + k * len * 0.2, hF - 0.013, d / 2 + 0.04, P1.nacre);
  G.box(len - 0.04, 0.005, d - 0.02, 0, 0, 0, P1.mat);
}

function senate2(F: Fr) {
  const seed = 5910, th = 0.08;
  sand(F, seed, 6, 0.86);
  // la terrasse du conseil et sa palissade aux coins ; pas de maison : une place ouverte, le malae, entourée sur trois côtés
  // de longs abris bas sans murs où s'assoient les anciens. Au fond, la tribune de pierre des orateurs ; devant, le très
  // haut poteau sculpté aux bannières qu'on voit de loin
  terrace(F, 0, -0.3, 1.84, 1.3, th, seed, true);
  palisade(F, [[-0.95, -0.4], [-0.95, -0.95], [-0.4, -0.95]], 0.26, 0.11, 5);
  palisade(F, [[0.4, -0.95], [0.95, -0.95], [0.95, -0.4]], 0.26, 0.11, 5);
  const T = F.sub(0, th, 0);
  councilShed(T, 0, -0.74, 0, 1.36, 0.3, 0.3, 0.16, seed);
  for (const s of [-1, 1]) councilShed(T, s * 0.72, -0.18, -s * Math.PI / 2, 0.66, 0.28, 0.27, 0.15, seed + s);
  // le malae : terre battue claire bordée de pierres blanches
  T.box(0.96, 0.004, 0.7, 0, 0, -0.22, P0.sand);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; T.box(0.04, 0.022, 0.035, Math.cos(a) * 0.5, 0, -0.22 + Math.sin(a) * 0.37, P1.coral, a); }
  // la tribune des orateurs : deux gradins de basalte, les marches, le panneau sculpté derrière ; l'orateur debout, son bâton
  T.box(0.44, 0.08, 0.26, 0, 0, -0.44, P0.basalt);
  T.box(0.32, 0.06, 0.18, 0, 0.08, -0.47, P0.basaltL);
  T.box(0.16, 0.04, 0.06, 0, 0, -0.28, P0.basaltL);
  T.box(0.4, 0.024, 0.006, 0, 0.03, -0.308, PA.red);
  for (let k = 0; k < 5; k++) T.add(new THREE.CircleGeometry(0.006, 5), -0.16 + k * 0.08, 0.042, -0.304, P1.nacre);
  poupou(T, 0, 0.14, -0.55, 0.3, 0.22);
  T.fig(0, -0.45, cloth(2, 1), 0, false, 'cheer', 0.14);
  T.cyl(0.005, 0.005, 0.34, 3, 0.05, 0.14, -0.45, P1.carved);
  T.sphere(0.01, 0.05, 0.48, -0.45, PA.red);
  // les anciens assis sous les abris, tournés vers la tribune et la place ; le bol de kava et celui qui le sert
  const elders: [number, number][] = [[-0.4, -0.72], [0.4, -0.72], [-0.68, -0.34], [-0.68, -0.04], [0.68, -0.34], [0.68, -0.04]];
  elders.forEach(([x, z], i) => T.fig(x, z, cloth(2, i), Math.atan2(-x * 0.6, -0.22 - z + (z < -0.6 ? 0.3 : 0)), true));
  kavaBowl(T, 0.2, -0.16, 0, 1);
  T.fig(0.26, -0.08, cloth(2, 5), -2.4, true);
  // le haut poteau des ancêtres : figures empilées, la tête rouge, la vergue et ses deux bannières, les flammes de tapa
  const px = -0.62, pz = 0.16, ph = 1.42;
  carvedPost(T, px, pz, ph, 0.042);
  for (let k = 0; k < 3; k++) { T.sphere(0.05, px, 0.3 + k * 0.32, pz + 0.02, k % 2 ? PA.red : P1.carvedD, 0.9); for (const t of [-1, 1]) T.add(new THREE.CircleGeometry(0.008, 5), px + t * 0.018, 0.32 + k * 0.32, pz + 0.068, P1.nacre); }
  T.sphere(0.05, px, ph + 0.03, pz, PA.red, 1.3);
  T.box(0.4, 0.024, 0.024, px, ph - 0.2, pz, PA.redD);
  for (const t of [-1, 1]) {
    const [x, z] = T.at(px + t * 0.16, pz), sw = K.sway([x, T.y + ph - 0.21, z], [0, 1, 0], 0.35, 0.7);
    sw.box(0.1, 0.32, 0.012, 0, -0.33, 0, t < 0 ? TEAM_BANNER : P0.tapa);
    sw.box(0.102, 0.02, 0.014, 0, -0.06, 0, TEAM_B);
    sw.box(0.102, 0.016, 0.014, 0, -0.24, 0, P0.tapaBlack);
  }
  for (const t of [-1, 1]) { const [x, z] = T.at(px, pz + t * 0.03), sw = K.sway([x, T.y + ph + 0.04, z], [0, 1, 0], 0.5, 0.9); sw.box(0.012, 0.2, 0.03, 0, -0.2, 0, t < 0 ? PA.red : P0.tapa); }
  // de l'autre côté, la bannière du conseil, les tambours qui appellent, les torches de l'entrée
  banner(T, 0.64, 0.18, 0.9);
  for (const s of [-1, 1]) drum(T, s * 0.34, 0.2, 0.13);
  for (const s of [-1, 1]) torch(F, s * 0.2, 0.46, 0.32);
  // ceux qui montent au conseil, les présents de nattes, le chemin ; les palmiers, l'enfant, le chien
  stonePath(F, [[0.0, 0.96], [0.0, 0.4]], seed, P0.basaltL, 0.11);
  for (const [x, z, r, k] of [[-0.1, 0.64, Math.PI, 3], [0.1, 0.74, Math.PI, 4]] as [number, number, number, number][]) F.fig(x, z, cloth(2, k), r);
  for (let k = 0; k < 4; k++) F.box(0.12, 0.012, 0.08, 0.5 + (k % 2) * 0.02, k * 0.012, 0.62, k % 2 ? P1.mat : dark(P1.mat, 0.88));
  F.palm(-0.92, 0.9, 0.74); F.palm(0.92, 0.88, 0.66);
  kid(F, 0.74, 0.84, cloth(2, 3), -2.4, 'idle');
  dog(F, -0.3, 0.58, 0.6, 0xc8a070, true);
}

function senate4(F: Fr) {
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // le fale fono moderne, comme le Parlement d'Apia : la salle ovale vitrée, la colonnade blanche tout autour, le grand dôme
  // en coque de bardeaux de bois comme le toit d'un fale, la lanterne au sommet ; sur son socle de marches
  const y0 = 0.012;
  shell(F, 0, y0, -0.34, 0.24, [[0.7, 0], [0.7, 0.05]], P4.concreteD, { segs: 7, cap: 'top' });
  shell(F, 0, y0 + 0.05, -0.34, 0.24, [[0.62, 0], [0.62, 0.04]], P4.concrete, { segs: 7, cap: 'top' });
  const G = F.sub(0, y0 + 0.09, -0.34);
  shell(G, 0, 0, 0, 0.24, [[0.42, 0], [0.42, 0.28]], P4.glass, { segs: 6, glow: true });
  for (const [a, b] of stadium(0.24, 0.425, 6)) G.box(0.01, 0.28, 0.01, a, 0, b, P4.glulamD);
  for (const [a, b] of stadium(0.24, 0.55, 7)) { G.cyl(0.018, 0.02, 0.3, 6, a, 0, b, P4.concrete); G.cyl(0.026, 0.026, 0.02, 6, a, 0.28, b, P4.concreteD); }
  shell(G, 0, 0.3, 0, 0.24, [[0.6, 0], [0.6, 0.03]], P4.concreteD, { segs: 7 });
  const prof = [[0.64, 0], [0.56, 0.12], [0.42, 0.26], [0.24, 0.36], [0, 0.4]];
  shell(G, 0, 0.33, 0, 0.24, prof, P4.glulam, { segs: 7 });
  // les rangs de bardeaux du dôme, plus sombres
  for (let k = 1; k < prof.length - 1; k++) shell(G, 0, 0.33 + prof[k][1] - 0.012, 0, 0.24, [[prof[k][0] + 0.006, 0], [prof[k][0] - 0.01, 0.016]], dark(P4.glulam, 0.82), { segs: 7 });
  shell(G, 0, 0.33 + 0.06, 0, 0.24, [[0.61, 0], [0.59, 0.016]], dark(P4.glulam, 0.88), { segs: 7 });
  // la lanterne et sa flèche de lumière
  G.cyl(0.08, 0.09, 0.08, 8, 0, 0.72, 0, P4.glass, true);
  shell(G, 0, 0.8, 0, 0, [[0.11, 0], [0.06, 0.05], [0, 0.07]], P4.concrete, { segs: 4 });
  G.cyl(0.006, 0.01, 0.2, 4, 0, 0.86, 0, P4.steel);
  // l'entrée : l'escalier, les deux poteaux sculptés gardés de l'ancienne maison du conseil, le grand panneau de tapa
  for (let k = 0; k < 3; k++) F.box(0.42 - k * 0.06, 0.03 * (3 - k), 0.06, 0, y0, 0.36 + (2 - k) * 0.06 - 0.06, P4.concrete);
  for (const s of [-1, 1]) carvedPost(F.sub(0, y0, 0), s * 0.3, 0.42, 0.56, 0.026);
  const T = G.sub(0, 0, 0.43);
  T.box(0.22, 0.16, 0.006, 0, 0.06, 0, P0.tapa);
  for (let k = 0; k < 4; k++) for (const [yy, up] of [[0.1, true], [0.17, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.02, 3), -0.075 + k * 0.05, yy, 0.005, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le parvis : le bassin en croissant devant, la rangée des drapeaux, le dallage à motifs de tapa, les bancs, les lampadaires
  F.box(1.4, 0.004, 0.5, 0, y0, 0.66, P4.concreteD);
  for (let k = 0; k < 9; k++) F.add(new THREE.CircleGeometry(0.03, 3).rotateX(-Math.PI / 2), -0.56 + k * 0.14, y0 + 0.006, 0.58, k % 2 ? P0.tapaBrown : P0.tapaBlack, k % 2 ? 0 : Math.PI);
  for (const s of [-1, 1]) {
    F.box(0.4, 0.03, 0.2, s * 0.44, y0, 0.76, P4.concrete);
    F.box(0.36, 0.004, 0.16, s * 0.44, y0 + 0.03, 0.76, WATER);
    seat(F, s * 0.44, 0.94, Math.PI, P4.glulam);
    modernLamp(F, s * 0.72, 0.56, 0.34);
  }
  for (const x of [-0.24, 0, 0.24]) flag(F, x, 0.96, 0.7, P4.steel);
  // les élus et les visiteurs, le petit car, les palmiers dans leurs jardinières, les jardins de cordylines
  for (const [x, z, r, k] of [[-0.14, 0.5, 2.8, 1], [0.12, 0.54, -2.6, 2], [0.0, 0.66, 0.2, 3], [-0.5, 0.56, 1.2, 4], [0.56, 0.52, -1.0, 5]] as [number, number, number, number][]) F.fig(x, z, cloth(4, k), r);
  F.fig(0.1, 0.3, cloth(4, 0), Math.PI, false, 'idle', y0 + 0.05);
  car(F, 0.72, -0.86, 0, P3.paintBlue);
  for (const [x, z, h] of [[-0.9, -0.9, 0.8], [-0.9, 0.24, 0.72], [0.9, 0.24, 0.7], [0.9, -0.5, 0.76]] as [number, number, number][]) { F.cyl(0.06, 0.05, 0.05, 7, x, 0, z, P4.concreteD); F.palm(x, z, h); }
  for (let i = 0; i < 10; i++) F.add(new THREE.ConeGeometry(0.022, 0.08, 4), -0.86 + i * 0.05, 0, -0.62 + (i % 2) * 0.04, i % 2 ? 0x6e2c3a : 0x4f8a3e, i);
  bush(F, -0.7, 0.86, 1.1, 0xf4f0e8); bush(F, 0.7, 0.86, 1.1);
  bike(F, -0.36, 0.86, cloth(4, 2), 0.2);
  // (seconde passe) le petit fale du conseil d'autrefois, gardé au jardin, rond et ouvert sous son toit de palmes ; les
  // tentures de tapa entre les colonnes de la façade ; les élus qui discutent sur les marches
  const O = F.sub(-0.66, 0.012, -0.36);
  O.cyl(0.2, 0.22, 0.03, 9, 0, 0, 0, P1.coral);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; O.cyl(0.01, 0.012, 0.16, 5, Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15, P1.carved); }
  fareRoof(O, 0, 0.19, 0, 0, 0.21, 0.2, { segs: 4, fringe: false });
  O.fig(0.0, 0.0, cloth(4, 2), 0.4, true, 'idle', 0.03);
  for (const [a, b] of stadium(0.24, 0.55, 7)) if (b > 0.3) G.box(0.05, 0.18, 0.004, a * 0.93, 0.08, b * 0.93, (Math.round(a * 10) % 2) ? P0.tapaBrown : P0.tapa, Math.atan2(a, b));
  for (const [x, z, r] of [[-0.08, 0.4, 0.5], [0.06, 0.44, -2.4]] as [number, number, number][]) F.fig(x, z, cloth(4, x * 30), r, false, 'idle', y0 + 0.05);
}

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  if (size < 2) return false;
  switch (kind) {
    case 'pen':
      if (age > 2) return false;
      [pen0, pen1, pen2][age](F);
      return true;
    case 'manor':
      if (age < 2) return false;
      [manor2, (G: Fr) => manor3(G, o.v), manor4, manor5][age - 2](F);
      return true;
    case 'fire':
      if (age > 2) return false;
      [fire0, fire1, fire2][age](F);
      return true;
    case 'police':
      if (age < 1 || age > 2) return false;
      if (age === 1) police1(F); else police2(F);
      return true;
    case 'explorers':
      if (age < 2 || age > 3) return false;
      if (age === 2) explorers2(F); else explorers3(F, o.v);
      return true;
    case 'senate':
      if (age === 1) senate1(F);
      else if (age === 2) senate2(F);
      else if (age === 4) senate4(F);
      else return false;
      return true;
  }
  return false;
}
