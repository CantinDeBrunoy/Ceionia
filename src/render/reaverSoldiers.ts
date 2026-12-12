import * as THREE from 'three';
import { Parts } from './parts';
import { Kit, archerKit, spear, longRifle, dark, registerKits } from './soldiers';

/**
 * Les combattants de l'île des pirates (`docs/histoire-pirates-mahina.md`, vague 5), une tenue par époque, inscrits comme
 * rôles de troupe (`registerKits`) : les Écumeurs de Coque-Noire (`reaver`, `reaverArcher`) et les guerriers des Septi
 * (`septi`, `septiArcher`). `peopleRole` (`peopleSoldiers.ts`) les choisit sur la carte pirate. Les Écumeurs : bandeaux et
 * tricornes, ceintures rouges, toile rapiécée, sabres d'abordage, puis mousquets, puis tôle et néon vert pâle. Les Septi : le
 * pagne de tapa, le curcuma et l'ocre, le soleil sur les boucliers, la nacre ; puis la toile ocre et le soleil d'or
 */

// (la peau : la couleur que `makeSoldier` remplace par le teint du soldat ; les Septi prennent ceux des Mahina)
const SKIN = 0xe8b894, SKIN_S = SKIN, LEATHER = 0x4a3426, STEEL = 0xb8bec6, BLACK = 0x1e1e22;
// les Écumeurs
const TAR = 0x2c2826, RED = 0x8a2e24, CANVAS = 0xc4baa4, CANVAS_D = 0x9c968a, COAT = 0x3a3036, BONE = 0xece6d6, RUST = 0x8c4c2c, NEON = 0x9cf2b4, GOLD = 0xd8b04a;
// les Septi
const TURMERIC = 0xe0a42c, OCHRE = 0xa8532e, OCHRE_D = 0x7a3a22, CORAL = 0xf2e8d4, ALGAE = 0x355e44, TAPA = 0xe9dcc0, SUN = 0xffbf48;

/** Sabre d'abordage : poignée, coquille de laiton, lame large et courte, un peu courbe */
function cutlass(p: Parts) {
  p.box(0.01, 0.024, 0.01, 0, -0.014, 0, LEATHER);
  p.add(new THREE.SphereGeometry(0.014, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.002, 0.004, GOLD);
  p.add(new THREE.BoxGeometry(0.004, 0.07, 0.016), 0, 0.04, 0.003, STEEL);
  p.add(new THREE.BoxGeometry(0.004, 0.03, 0.013), 0, 0.085, 0.012, STEEL, 0, false, 0, 0.4);
}
/** Pistolet à silex à la ceinture, ou en main gauche */
function pistol(p: Parts, y = -0.03) {
  p.box(0.012, 0.03, 0.014, 0, y, 0, 0x6a4a2a);
  p.box(0.007, 0.007, 0.05, 0, y + 0.012, 0.022, 0x5a5a5e);
}
/** Bandeau noué : le tour de tête, ses deux pans sur la nuque */
function bandana(p: Parts, c: number) {
  p.sphere(0.033, 0, 0.238, 0, c, 1, 0.6);
  p.box(0.068, 0.012, 0.068, 0, 0.228, 0, c);
  for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.008, 0.03, 0.004), s * 0.008, 0.21, -0.034, c, 0, false, s * 0.3);
}
/** Tricorne : la calotte et ses trois bords relevés, une plume */
function tricorn(p: Parts, c: number, feather?: number) {
  p.cyl(0.03, 0.032, 0.03, 8, 0, 0.238, 0, c);
  for (let k = 0; k < 3; k++) p.add(new THREE.BoxGeometry(0.06, 0.022, 0.008).translate(0, 0, 0.034), 0, 0.244, 0, c, (k * 2 * Math.PI) / 3, false, 0, -0.35);
  if (feather !== undefined) p.add(new THREE.BoxGeometry(0.006, 0.05, 0.012), 0.022, 0.27, -0.01, feather, 0, false, -0.5);
}
/** Ceinture rouge nouée, le nœud et ses pans sur la hanche */
function sash(p: Parts, c = RED, y = 0.115) {
  p.box(0.088, 0.02, 0.062, 0, y, 0, c);
  p.box(0.014, 0.034, 0.006, 0.03, y - 0.024, 0.031, c);
}
/** Pièces rapiécées sur une toile : trois carrés d'autres couleurs */
function patches(p: Parts, z = 0.029) {
  p.box(0.018, 0.016, 0.003, -0.022, 0.16, z, CANVAS_D);
  p.box(0.014, 0.014, 0.003, 0.02, 0.08, z, RED);
  p.box(0.012, 0.018, 0.003, 0.024, 0.18, z, 0x5a6a3a);
}

// ---------- Les Écumeurs ----------

const deckhand: Kit = {
  leg: CANVAS, boot: LEATHER, hip: CANVAS, torso: 0xe8e0cc, arm: SKIN, hand: SKIN, hold: 'blade',
  dress(p) {
    // chemise ouverte, gilet de toile goudronnée, ceinture rouge, pantalon rapiécé
    p.box(0.08, 0.1, 0.054, 0, 0.11, 0, 0xe8e0cc);
    for (const s of [-1, 1]) p.box(0.03, 0.09, 0.058, s * 0.026, 0.12, 0, TAR);
    sash(p);
    patches(p, 0.03);
    // la bouteille à la ceinture, le grappin roulé sur l'épaule
    p.cyl(0.009, 0.011, 0.03, 6, -0.042, 0.08, 0.012, 0x3a6a3a);
    p.add(new THREE.TorusGeometry(0.03, 0.006, 4, 10), 0, 0.15, -0.035, 0xb09a72);
  },
  shin: (p) => p.box(0.032, 0.03, 0.036, 0, -0.08, 0, CANVAS_D),
  sleeve: (p) => p.box(0.027, 0.008, 0.031, 0, -0.056, 0, LEATHER),
  head(p) { bandana(p, RED); p.sphere(0.006, -0.034, 0.21, 0, GOLD); },
  right: (p) => cutlass(p),
  left: (p) => pistol(p),
};

const corsair: Kit = {
  ...deckhand, torso: TAR, hip: CANVAS_D,
  dress(p) {
    // casaque de cuir goudronné sur la chemise, baudrier en travers, deux pistolets, ceinture rouge
    p.box(0.082, 0.12, 0.056, 0, 0.09, 0, TAR);
    p.box(0.03, 0.06, 0.058, 0, 0.16, 0, 0xe8e0cc);
    p.add(new THREE.BoxGeometry(0.012, 0.12, 0.004), 0, 0.14, 0.031, LEATHER, 0, false, -0.6);
    sash(p);
    for (const s of [-1, 1]) { p.box(0.01, 0.026, 0.012, s * 0.022, 0.1, 0.034, 0x6a4a2a); p.box(0.006, 0.006, 0.03, s * 0.022, 0.12, 0.045, 0x5a5a5e); }
    // l'os de poisson brodé (l'Arête) sur le dos
    p.box(0.006, 0.06, 0.003, 0, 0.14, -0.03, BONE);
    for (const y of [0.12, 0.14, 0.16]) p.box(0.03, 0.004, 0.003, 0, y, -0.03, BONE);
  },
  head(p) { tricorn(p, TAR); p.box(0.03, 0.006, 0.004, 0.006, 0.225, 0.034, BLACK); },
};

const gunner: Kit = {
  ...corsair, hold: 'rifle', torso: COAT, arm: COAT,
  dress(p) {
    // long manteau sombre à revers rouges, gilet, poire à poudre, cartouchière
    p.box(0.084, 0.13, 0.058, 0, 0.08, 0, COAT);
    for (const s of [-1, 1]) { p.box(0.02, 0.15, 0.06, s * 0.034, 0.06, 0, COAT); p.box(0.008, 0.08, 0.061, s * 0.014, 0.15, 0, RED); }
    sash(p, RED, 0.1);
    p.add(new THREE.ConeGeometry(0.009, 0.036, 5).rotateZ(1.1), 0.036, 0.1, 0.03, BONE);
    p.add(new THREE.BoxGeometry(0.012, 0.11, 0.004), 0, 0.15, 0.031, LEATHER, 0, false, 0.62);
  },
  sleeve: (p) => p.box(0.028, 0.012, 0.032, 0, -0.054, 0, RED),
  head(p) { tricorn(p, BLACK, RED); },
  right: (p) => longRifle(p, { wood: 0x6a4a2a, metal: 0x5a5a5e, len: 0.18 }),
  left() {},
};

const raider: Kit = {
  leg: 0x3a3a40, boot: BLACK, hip: 0x3a3a40, torso: 0x4a5a4a, arm: 0x4a5a4a, hand: BLACK, hold: 'rifle',
  dress(p) {
    // treillis dépareillé, gilet pare-balles rapiécé de tôle, foulard rouge, chargeurs
    p.box(0.08, 0.1, 0.055, 0, 0.11, 0, 0x4a5a4a);
    p.box(0.086, 0.07, 0.062, 0, 0.14, 0, 0x3a3a40);
    p.box(0.03, 0.03, 0.003, 0.02, 0.15, 0.032, RUST);
    for (const x of [-0.02, 0, 0.02]) p.box(0.012, 0.02, 0.008, x, 0.12, 0.034, 0x2a2a2e);
    p.box(0.06, 0.016, 0.06, 0, 0.198, 0, RED);
    sash(p, BLACK, 0.105);
  },
  shin: (p) => p.box(0.033, 0.014, 0.037, 0, -0.06, 0.002, 0x2a2a2e),
  sleeve: (p) => p.box(0.026, 0.008, 0.03, 0, -0.056, 0, RED),
  head(p) { bandana(p, BLACK); p.box(0.07, 0.01, 0.004, 0, 0.226, 0.034, RED); p.box(0.016, 0.012, 0.004, -0.012, 0.212, 0.034, BLACK); },
  right: (p) => longRifle(p, { wood: 0x3c3a36, metal: 0x2a2a2e, len: 0.17 }),
  left() {},
};

const scrapper: Kit = {
  leg: 0x3a3a40, boot: 0x2a2a2e, hip: RUST, torso: 0x5a5a5e, arm: 0x4a4a50, hand: 0x2a2a2e, hold: 'rifle',
  dress(p) {
    // armure de ferraille rivetée (plaques rouillées, tôle), câbles, cellules vert pâle
    p.box(0.084, 0.1, 0.058, 0, 0.11, 0, 0x5a5a5e);
    for (const [x, y, c] of [[-0.022, 0.16, RUST], [0.02, 0.12, 0x7e868a], [-0.016, 0.1, 0xa0623a]] as [number, number, number][]) p.box(0.034, 0.03, 0.004, x, y, 0.031, c);
    for (const s of [-1, 1]) p.box(0.034, 0.02, 0.06, s * 0.05, 0.19, 0, RUST);
    p.box(0.006, 0.05, 0.004, 0.032, 0.14, 0.033, NEON, 0, 'neon');
    p.box(0.05, 0.07, 0.026, 0, 0.13, -0.044, 0x4a4a50);
  },
  shin: (p) => { p.box(0.034, 0.02, 0.01, 0, -0.054, 0.016, RUST); p.box(0.004, 0.024, 0.004, 0, -0.076, 0.019, NEON, 0, 'neon'); },
  sleeve: (p) => p.box(0.028, 0.026, 0.032, 0, -0.062, 0, RUST),
  head(p) {
    // casque de récupération, sa visière à fente vert pâle, la crête de pointes
    p.sphere(0.036, 0, 0.234, 0, 0x5a5a5e, 1);
    p.box(0.05, 0.008, 0.006, 0, 0.232, 0.033, NEON, 0, 'neon');
    for (let k = 0; k < 3; k++) p.add(new THREE.ConeGeometry(0.006, 0.02, 4), 0, 0.27, -0.016 + k * 0.016, RUST);
  },
  right: (p) => { p.box(0.014, 0.026, 0.074, 0, -0.005, 0.022, 0x4a4a50); p.box(0.016, 0.01, 0.03, 0, -0.008, 0.01, NEON, 0, 'neon'); p.box(0.005, 0.005, 0.05, 0, 0, 0.078, 0x2a2a2e); },
  left() {},
};

const REAVERS = [deckhand, deckhand, corsair, gunner, raider, scrapper];
const REAVER_ARCHERS = [
  archerKit({ tunic: CANVAS, hood: RED, leg: CANVAS_D, boot: LEATHER, arm: SKIN, shoulder: TAR, bow: 0x5a3a22, string: 0xe8e0cc }),
  // (à l'Antiquité, le pistolet à la place de l'arc : les pirates ne tirent pas à l'arc, retour de l'auteur du 12 déc. 2026)
  { ...deckhand, hold: 'rifle' as const, right: (p: Parts) => pistol(p) },
  { ...gunner, torso: TAR, arm: SKIN, head: corsair.head },
  gunner,
  { ...raider, right: (p: Parts) => longRifle(p, { wood: 0x3c3a36, metal: 0x2a2a2e, len: 0.21, scope: true }) },
  scrapper,
];

// ---------- Les Septi ----------

/** Bouclier de bois peint au soleil des Septi, ovale */
function sunShield(p: Parts, face = OCHRE, sun = TURMERIC) {
  p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 10).rotateZ(Math.PI / 2).scale(1, 1.35, 1), 0.01, -0.035, 0.008, face);
  p.add(new THREE.CylinderGeometry(0.016, 0.016, 0.004, 8).rotateZ(Math.PI / 2), 0.016, -0.035, 0.008, sun);
  for (let k = 0; k < 8; k++) p.add(new THREE.BoxGeometry(0.003, 0.012, 0.004).translate(0, 0.022, 0), 0.016, -0.035, 0.008, sun, 0, false, 0, (k * Math.PI) / 4);
}
/** Collier de nacre, une plaque au milieu */
function nacre(p: Parts) {
  p.box(0.06, 0.006, 0.01, 0, 0.198, 0.026, CORAL);
  p.add(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 8).rotateX(Math.PI / 2), 0, 0.185, 0.031, 0xf6ead0);
}

const tapaWarrior: Kit = {
  leg: SKIN_S, boot: SKIN_S, hip: TAPA, torso: SKIN_S, arm: SKIN_S, hand: SKIN_S, hold: 'spear',
  dress(p) {
    // le pagne de tapa à dents curcuma et ocre, la ceinture tressée, le torse peint d'une bande ocre, la nacre
    p.box(0.084, 0.05, 0.058, 0, 0.06, 0, TAPA);
    for (let k = 0; k < 5; k++) p.add(new THREE.ConeGeometry(0.008, 0.014, 3).rotateX(Math.PI), -0.032 + k * 0.016, 0.035, 0.03, k % 2 ? OCHRE : TURMERIC);
    p.box(0.088, 0.012, 0.062, 0, 0.09, 0, 0xd8a85a);
    p.box(0.07, 0.014, 0.004, 0, 0.15, 0.028, OCHRE);
    nacre(p);
  },
  shin: (p) => p.box(0.033, 0.008, 0.037, 0, -0.07, 0, TURMERIC),
  sleeve: (p) => p.box(0.027, 0.008, 0.031, 0, -0.03, 0, OCHRE),
  head(p) {
    // les cheveux noués en chignon, le bandeau curcuma et sa plume
    p.box(0.066, 0.02, 0.066, 0, 0.236, 0, 0x1e1814);
    p.sphere(0.016, 0, 0.262, -0.012, 0x1e1814);
    p.box(0.068, 0.01, 0.068, 0, 0.228, 0, TURMERIC);
    p.add(new THREE.BoxGeometry(0.006, 0.04, 0.012), 0.02, 0.26, -0.024, OCHRE, 0, false, -0.4);
  },
  right: (p) => spear(p, 0x6a4a2a, 0xd8d0c0),
  left: (p) => sunShield(p),
};

const septiRifle: Kit = {
  leg: OCHRE_D, boot: LEATHER, hip: OCHRE_D, torso: TAPA, arm: TAPA, hand: SKIN_S, hold: 'rifle',
  dress(p) {
    // chemise de tapa blanchie, gilet ocre, ceinture curcuma, cartouchière de fibre tressée, la nacre
    p.box(0.08, 0.1, 0.055, 0, 0.11, 0, TAPA);
    for (const s of [-1, 1]) p.box(0.028, 0.09, 0.058, s * 0.026, 0.12, 0, OCHRE);
    p.box(0.088, 0.014, 0.062, 0, 0.1, 0, TURMERIC);
    p.add(new THREE.BoxGeometry(0.012, 0.11, 0.004), 0, 0.15, 0.031, 0xd8a85a, 0, false, 0.62);
    nacre(p);
  },
  sleeve: (p) => p.box(0.027, 0.008, 0.031, 0, -0.056, 0, TURMERIC),
  head(p) { p.box(0.066, 0.02, 0.066, 0, 0.236, 0, 0x1e1814); p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 10), 0, 0.25, 0, 0xd8b878); p.cyl(0.028, 0.03, 0.02, 8, 0, 0.252, 0, 0xd8b878); p.box(0.06, 0.006, 0.06, 0, 0.255, 0, OCHRE); },
  right: (p) => longRifle(p, { wood: 0x8a5a32, metal: 0x6a6a6e, len: 0.18, band: TURMERIC }),
  left() {},
};

const septiNow: Kit = {
  leg: 0x8a6a3a, boot: 0x4a3a28, hip: 0x8a6a3a, torso: 0xa8844a, arm: 0xa8844a, hand: 0x4a3a28, hold: 'rifle',
  dress(p) {
    // treillis ocre clair, gilet à poches, le soleil cousu sur la poitrine, foulard curcuma
    p.box(0.08, 0.1, 0.055, 0, 0.11, 0, 0xa8844a);
    p.box(0.086, 0.07, 0.062, 0, 0.14, 0, 0x8a6a3a);
    for (const x of [-0.022, 0.022]) p.box(0.018, 0.022, 0.008, x, 0.15, 0.034, 0x6a5232);
    p.add(new THREE.CylinderGeometry(0.01, 0.01, 0.003, 8).rotateX(Math.PI / 2), -0.022, 0.17, 0.036, SUN);
    p.box(0.06, 0.016, 0.06, 0, 0.198, 0, TURMERIC);
    p.box(0.056, 0.064, 0.026, 0, 0.13, -0.045, 0x7a5a32);
  },
  shin: (p) => p.box(0.033, 0.01, 0.037, 0, -0.078, 0.002, 0x4a3a28),
  sleeve: (p) => p.box(0.026, 0.008, 0.03, 0, -0.056, 0, TURMERIC),
  head(p) { p.sphere(0.032, 0, 0.252, 0, 0x8a6a3a, 1, 0.75); p.box(0.07, 0.006, 0.07, 0, 0.247, 0, 0x8a6a3a); p.box(0.07, 0.008, 0.07, 0, 0.255, 0, OCHRE); },
  right: (p) => longRifle(p, { wood: 0x3c3a36, metal: 0x2a2a2e, len: 0.17 }),
  left() {},
};

const shellGuard: Kit = {
  leg: 0xf2e4c8, boot: 0x6a5232, hip: 0xf2e4c8, torso: 0xf6ead0, arm: 0xeadcbc, hand: 0x6a5232, hold: 'rifle',
  dress(p) {
    // armure de nacre (plaques en écailles), le soleil d'or lumineux sur le plastron, ceinture tressée
    p.box(0.082, 0.1, 0.056, 0, 0.11, 0, 0xf2e4c8);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) p.box(0.022, 0.016, 0.004, -0.024 + k * 0.024, 0.1 + r * 0.026, 0.03, (r + k) % 2 ? 0xf6ead0 : 0xdcc8a4);
    p.add(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 10).rotateX(Math.PI / 2), 0, 0.18, 0.033, SUN, 0, 'neon');
    p.box(0.09, 0.012, 0.066, 0, 0.09, 0, 0xd8a85a);
    for (const s of [-1, 1]) p.box(0.034, 0.024, 0.06, s * 0.05, 0.19, 0, dark(TURMERIC, 0.9));
  },
  shin: (p) => p.box(0.034, 0.018, 0.01, 0, -0.054, 0.016, TURMERIC),
  sleeve: (p) => { p.box(0.028, 0.028, 0.032, 0, -0.062, 0, 0xeadcbc); p.box(0.029, 0.004, 0.033, 0, -0.044, 0, SUN, 0, 'neon'); },
  head(p) {
    p.sphere(0.037, 0, 0.232, 0, 0xf6ead0, 1);
    for (let k = 0; k < 7; k++) p.add(new THREE.ConeGeometry(0.006, 0.022, 3), Math.cos((k / 6) * Math.PI) * 0.03, 0.268 + Math.sin((k / 6) * Math.PI) * 0.01, -0.006, TURMERIC);
    p.box(0.046, 0.004, 0.004, 0, 0.228, 0.04, SUN, 0, 'neon');
  },
  right: (p) => { p.box(0.014, 0.026, 0.074, 0, -0.005, 0.022, 0xeadcbc); p.box(0.016, 0.01, 0.03, 0, -0.008, 0.01, SUN, 0, 'neon'); p.box(0.005, 0.005, 0.05, 0, 0, 0.078, 0x6a5232); },
  left() {},
};

const SEPTI = [tapaWarrior, tapaWarrior, tapaWarrior, septiRifle, septiNow, shellGuard];
const SEPTI_ARCHERS = [
  archerKit({ tunic: TAPA, hood: TURMERIC, leg: SKIN_S, boot: SKIN_S, arm: SKIN_S, shoulder: OCHRE, bow: 0x6a4a2a, string: 0xe8e0cc }),
  archerKit({ tunic: TAPA, hood: TURMERIC, leg: SKIN_S, boot: SKIN_S, arm: SKIN_S, shoulder: OCHRE, bow: 0x6a4a2a, string: 0xe8e0cc }),
  archerKit({ tunic: TAPA, hood: OCHRE, leg: SKIN_S, boot: SKIN_S, arm: SKIN_S, shoulder: ALGAE, bow: 0x5a3a22, string: 0xe8e0cc }),
  septiRifle,
  { ...septiNow, right: (p: Parts) => longRifle(p, { wood: 0x3c3a36, metal: 0x2a2a2e, len: 0.21, scope: true }) },
  shellGuard,
];

registerKits('reaver', REAVERS);
registerKits('reaverArcher', REAVER_ARCHERS);
registerKits('septi', SEPTI);
registerKits('septiArcher', SEPTI_ARCHERS);
