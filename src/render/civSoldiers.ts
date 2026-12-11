import * as THREE from 'three';
import type { Parts } from './parts';
import type { Kit, SoldierRole } from './soldiers';
import { TEAM_A, TEAM_B, TEAM_EMBLEM, isTeam, teamShade } from './teamPaint';

/**
 * Les soldats des Mahina (vague 7, bible `docs/civ-polynesiens.md` section 10) : seuls les dessins changent, les rôles et
 * leurs règles restent ceux de `soldiers.ts`, qui demande ici la tenue d'un rôle quand la partie est mahina. Aux premiers
 * âges, des guerriers en pagne de tapa ou en jupe de lanières, le chignon noué d'un bandeau au blason : massue au poing pour
 * le fantassin, lance de bois dur barbelée pour le lancier, fronde pour le frondeur (à la place de l'archer), long bâton
 * sculpté et cape de plumes pour le champion des pā. Pas de peinture de guerre. Dès l'Industriel, des uniformes aux couleurs
 * du blason : vareuse et sulu (la jupe droite des îles) à liseré, chapeau tressé, puis béret, puis l'armure de nacre à liseré
 * violet du Futuriste. Les armes de ces âges (fusil, lance-roquettes, canon à impulsions) restent celles de l'Europe
 */

/** Le teint des guerriers mahina (le visage, les bras et les jambes nus en prennent un, selon le soldat) */
export const MAHINA_SKINS = [0xa8744e, 0xb07a52, 0x9a6a44, 0xb8845a];
/** (la couleur de peau que `makeSoldier` remplace par le teint du soldat) */
const SKIN = 0xe8b894;
const BODY = 0xa8744e, HAIR = 0x1e1814, TAPA = 0xe8dcc0, TAPA_B = 0x7a4a2e, SENNIT = 0xb8955a, WOOD = 0x5a3a24, WOOD_L = 0x8a6038;
const FLAX = 0x8a6a3a, FEATHER = 0xf0ece0, WHITE = 0xf0ece0, NACRE = 0xe8e4f0, NACRE_D = 0xb8b0c8, NEON = 0x9a8cff, LEATHER = 0x5a3e2c;
const dark = (c: number, k: number) => (isTeam(c) ? teamShade(c, k) : new THREE.Color(c).multiplyScalar(k).getHex());

// ---------- Les pièces ----------

/** Le buste nu, les épaules, la ceinture de bourre de coco tressée */
function bareChest(p: Parts) {
  p.box(0.078, 0.1, 0.052, 0, 0.1, 0, BODY);
  p.box(0.088, 0.024, 0.056, 0, 0.18, 0, BODY);
  p.box(0.084, 0.01, 0.058, 0, 0.132, 0, SENNIT);
}

/** Le pagne de tapa (malo, pāreu) : crème, sa bande brune, le pan qui pend devant */
function tapaWrap(p: Parts, band = TAPA_B) {
  p.box(0.086, 0.05, 0.06, 0, 0.09, 0, TAPA);
  p.box(0.087, 0.008, 0.061, 0, 0.096, 0, band);
  p.box(0.03, 0.05, 0.006, 0, 0.07, 0.031, TAPA);
  for (const x of [-0.008, 0.008]) p.box(0.006, 0.006, 0.007, x, 0.08, 0.031, band);
}

/** La jupe de lanières de lin roulé (piupiu) des guerriers des pā : bandes verticales, deux tons */
function flaxKilt(p: Parts) {
  p.box(0.084, 0.012, 0.058, 0, 0.13, 0, TEAM_A);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, x = Math.sin(a) * 0.044, z = Math.cos(a) * 0.031;
    p.box(0.014, 0.07, 0.008, x, 0.062, z, k % 3 ? FLAX : dark(FLAX, 0.55), a);
  }
}

/** L'écharpe aux couleurs du blason, en travers de la poitrine */
function sash(p: Parts, c = TEAM_A) {
  p.add(new THREE.BoxGeometry(0.012, 0.11, 0.004), 0, 0.155, 0.028, c, 0, false, -0.62);
  p.add(new THREE.BoxGeometry(0.012, 0.11, 0.004), 0, 0.155, -0.028, dark(c, 0.8), 0, false, 0.62);
}

/** Les cheveux noués en chignon, le bandeau au blason ; `plume` : une plume blanche et noire piquée dans le chignon */
function topknot(p: Parts, plume = false) {
  p.box(0.044, 0.012, 0.044, 0, 0.234, -0.002, HAIR);
  p.box(0.044, 0.03, 0.01, 0, 0.212, -0.019, HAIR);
  p.add(new THREE.IcosahedronGeometry(0.014, 0), 0, 0.258, -0.008, HAIR);
  p.box(0.047, 0.006, 0.047, 0, 0.238, -0.002, TEAM_B);
  p.box(0.008, 0.014, 0.004, 0.017, 0.232, -0.026, TEAM_B);
  if (plume) {
    p.add(new THREE.BoxGeometry(0.006, 0.05, 0.012), 0.008, 0.282, -0.012, FEATHER, 0, false, -0.3, -0.3);
    p.add(new THREE.BoxGeometry(0.006, 0.02, 0.0125), 0.014, 0.3, -0.02, HAIR, 0, false, -0.3, -0.3);
  }
}

/** Le collier de dents ou de coquillages */
function necklace(p: Parts) {
  p.box(0.05, 0.006, 0.046, 0, 0.196, 0.002, SENNIT);
  for (const x of [-0.016, 0, 0.016]) p.box(0.006, 0.012, 0.004, x, 0.188, 0.026, WHITE);
}

/** Massue de bois dur sculptée (le manche dans la main, la tête large au bout) */
function club(p: Parts) {
  p.box(0.012, 0.03, 0.012, 0, -0.01, 0, SENNIT);
  p.box(0.012, 0.07, 0.012, 0, 0.03, 0, WOOD);
  p.box(0.03, 0.05, 0.016, 0, 0.085, 0, WOOD);
  p.box(0.032, 0.006, 0.018, 0, 0.07, 0, dark(WOOD, 0.6));
  p.box(0.032, 0.006, 0.018, 0, 0.1, 0, dark(WOOD, 0.6));
  p.add(new THREE.ConeGeometry(0.017, 0.016, 4), 0, 0.118, 0, WOOD, Math.PI / 4);
}

/** Lance de bois dur, la pointe barbelée taillée dans le bois, un toupet de fibres sous la pointe */
function woodSpear(p: Parts) {
  p.cyl(0.004, 0.005, 0.3, 4, 0, -0.1, 0, WOOD_L);
  p.add(new THREE.ConeGeometry(0.007, 0.05, 4), 0, 0.225, 0, WOOD);
  for (const y of [0.19, 0.205]) for (const s of [-1, 1]) p.add(new THREE.ConeGeometry(0.003, 0.012, 3).rotateZ(s * 2.6), s * 0.006, y, 0, WOOD);
  p.box(0.012, 0.012, 0.012, 0, 0.17, 0, TEAM_B);
}

/** Le long bâton sculpté du champion (taiaha) : la pale plate en bas, la tête à langue tirée en haut, le collier de plumes */
function taiaha(p: Parts) {
  p.cyl(0.005, 0.005, 0.32, 5, 0, -0.12, 0, WOOD);
  p.box(0.022, 0.07, 0.006, 0, -0.14, 0, WOOD);
  p.box(0.014, 0.03, 0.012, 0, 0.21, 0, dark(WOOD, 0.8));
  p.add(new THREE.ConeGeometry(0.005, 0.03, 4), 0, 0.24, 0, dark(WOOD, 0.8));
  for (const s of [-1, 1]) p.box(0.003, 0.004, 0.004, s * 0.004, 0.218, 0.007, NACRE);
  p.add(new THREE.CylinderGeometry(0.012, 0.008, 0.02, 6), 0, 0.185, 0, FEATHER);
  p.box(0.013, 0.008, 0.013, 0, 0.176, 0, TEAM_B);
}

// ---------- Les tenues des premiers âges ----------

/** Le fantassin : pagne de tapa (puis jupe de lanières aux pā), écharpe au blason, massue */
function warrior(era: number): Kit {
  return {
    leg: SKIN, boot: BODY, hip: TAPA, torso: BODY, arm: SKIN, hand: SKIN, hold: 'blade',
    dress(p) {
      bareChest(p);
      if (era >= 2) flaxKilt(p); else tapaWrap(p);
      sash(p);
      necklace(p);
    },
    shin(p) { p.box(0.032, 0.006, 0.036, 0, -0.04, 0, SENNIT); },
    sleeve(p) { p.box(0.026, 0.008, 0.03, 0, -0.012, 0, SENNIT); },
    head(p) { topknot(p, era >= 1); },
    right: club,
    left() { /* la main gauche est libre : pas de bouclier chez les Mahina */ },
  };
}

/** Le lancier : même tenue, la lance barbelée, un petit poignard de dents de requin à la ceinture */
function spearWarrior(era: number): Kit {
  const w = warrior(era);
  return {
    ...w, hold: 'spear',
    dress(p) { w.dress(p); p.add(new THREE.BoxGeometry(0.01, 0.04, 0.006), -0.046, 0.11, 0.01, WOOD, 0, false, 0, 0.3); },
    right: woodSpear,
  };
}

/** Le frondeur (à la place de l'archer) : la fronde de fibre tressée dans la main droite, la bourse de pierres rondes à gauche */
function slinger(era: number): Kit {
  const w = warrior(era);
  return {
    ...w, hold: 'blade',
    dress(p) {
      w.dress(p);
      // la bourse de pierres à la hanche, la fronde de rechange enroulée autour de la tête
      p.box(0.026, 0.03, 0.018, 0.046, 0.09, 0.012, SENNIT);
      for (const x of [0.04, 0.052]) p.add(new THREE.IcosahedronGeometry(0.006, 0), x, 0.108, 0.012, 0x4a4744);
    },
    head(p) { topknot(p, false); p.box(0.048, 0.004, 0.048, 0, 0.245, -0.002, SENNIT); },
    right(p) {
      // les deux cordons de la fronde, la poche de cuir au bout, la pierre dedans
      p.box(0.003, 0.09, 0.003, -0.004, 0.04, 0, SENNIT);
      p.box(0.003, 0.09, 0.003, 0.004, 0.04, 0, SENNIT);
      p.box(0.016, 0.012, 0.01, 0, 0.09, 0, LEATHER);
      p.add(new THREE.IcosahedronGeometry(0.007, 0), 0, 0.098, 0, 0x4a4744);
    },
    left(p) {
      // trois pierres dans la main gauche
      for (const [x, y] of [[0, 0], [0.008, 0.006], [-0.006, 0.008]]) p.add(new THREE.IcosahedronGeometry(0.007, 0), x, y, 0.01, 0x4a4744);
    },
  };
}

/** Le champion des pā (le rôle du chevalier) : cape de plumes aux couleurs du blason, jupe de lanières, long bâton sculpté */
function champion(): Kit {
  const w = warrior(2);
  return {
    ...w, hold: 'spear',
    dress(p) {
      bareChest(p);
      flaxKilt(p);
      // la cape de plumes (kahu huruhuru) : elle tombe des épaules dans le dos, rangs de plumes, bordure au blason
      p.box(0.1, 0.15, 0.01, 0, 0.055, -0.034, FEATHER);
      for (let k = 0; k < 4; k++) p.box(0.102, 0.008, 0.012, 0, 0.07 + k * 0.034, -0.034, k % 2 ? dark(FLAX, 0.8) : TAPA_B);
      p.box(0.104, 0.014, 0.013, 0, 0.05, -0.034, TEAM_A);
      for (const s of [-1, 1]) p.box(0.016, 0.03, 0.05, s * 0.05, 0.18, -0.004, FEATHER);
      p.box(0.06, 0.012, 0.05, 0, 0.198, 0, TEAM_A);
      necklace(p);
      // le pendentif de jade vert (hei-tiki) sur la poitrine
      p.box(0.012, 0.016, 0.004, 0, 0.165, 0.028, 0x4a8a5a);
    },
    head(p) { topknot(p, true); p.add(new THREE.BoxGeometry(0.006, 0.05, 0.012), -0.01, 0.282, -0.012, FEATHER, 0, false, 0.3, -0.3); },
    right: taiaha,
  };
}

// ---------- Les uniformes, de l'Industriel au Futuriste ----------

/**
 * L'uniforme d'une époque sur l'arme européenne du même rôle (`eu` : sa tenue, dont on garde l'arme et le geste) : vareuse et
 * sulu à liseré aux couleurs du blason ; chapeau tressé à l'Industriel, béret au Moderne, armure de nacre au Futuriste
 */
function uniform(eu: Kit, era: number): Kit {
  const nacre = era >= 5, coat = nacre ? NACRE : TEAM_A;
  return {
    ...eu,
    leg: nacre ? NACRE_D : SKIN, boot: nacre ? 0x4a4458 : era >= 4 ? 0x2a2622 : LEATHER, hip: nacre ? NACRE_D : WHITE, torso: coat, arm: coat, hand: nacre ? NACRE_D : SKIN,
    dress(p) {
      // la vareuse, ses boutons, la ceinture, le sulu qui descend aux genoux et son liseré
      p.box(0.082, 0.09, 0.056, 0, 0.12, 0, coat);
      p.box(0.09, 0.026, 0.06, 0, 0.18, 0, nacre ? NACRE_D : coat);
      for (const y of [0.13, 0.155, 0.18]) p.box(0.006, 0.006, 0.004, 0, y, 0.029, nacre ? NEON : 0xd8c080, 0, nacre ? 'neon' : false);
      p.box(0.086, 0.012, 0.06, 0, 0.115, 0, nacre ? 0x4a4458 : era >= 4 ? 0x2a2622 : LEATHER);
      p.box(0.088, 0.075, 0.062, 0, 0.045, 0, nacre ? NACRE_D : era >= 4 ? 0x3a3e46 : WHITE);
      p.box(0.09, 0.008, 0.064, 0, 0.046, 0, nacre ? NEON : TEAM_B, 0, nacre ? 'neon' : false);
      // le col et ses pattes, l'écharpe de tapa en sautoir (la marque des îles), l'écusson au blason sur l'épaule
      p.box(0.05, 0.012, 0.048, 0, 0.198, 0.002, nacre ? NACRE_D : TEAM_B);
      if (!nacre) p.add(new THREE.BoxGeometry(0.01, 0.11, 0.004), 0, 0.15, 0.03, TAPA, 0, false, -0.62);
      p.box(0.012, 0.016, 0.004, -0.046, 0.17, 0.02, TEAM_EMBLEM);
      if (nacre) for (const s of [-1, 1]) { p.add(new THREE.IcosahedronGeometry(0.024, 0).scale(1, 0.7, 1), s * 0.05, 0.195, 0, NACRE); p.box(0.004, 0.06, 0.004, s * 0.03, 0.14, 0.03, NEON, 0, 'neon'); }
    },
    shin(p) {
      if (nacre) { p.box(0.034, 0.02, 0.012, 0, -0.045, 0.016, NACRE); p.box(0.035, 0.004, 0.013, 0, -0.035, 0.017, NEON, 0, 'neon'); }
      else if (era >= 4) p.box(0.033, 0.03, 0.036, 0, -0.07, 0, 0x2a2622);
      else for (const y of [-0.07, -0.056]) p.box(0.032, 0.005, 0.036, 0, y, 0, LEATHER);
    },
    sleeve(p) { p.box(0.026, 0.008, 0.03, 0, -0.06, 0, nacre ? NEON : TEAM_B, 0, nacre ? 'neon' : false); },
    head(p) {
      if (nacre) {
        // le casque de nacre en coquille, la visière violette, la crête
        p.add(new THREE.IcosahedronGeometry(0.031, 1).scale(1, 0.9, 1.05), 0, 0.236, -0.002, NACRE);
        p.box(0.044, 0.01, 0.006, 0, 0.226, 0.026, NEON, 0, 'neon');
        p.box(0.008, 0.016, 0.05, 0, 0.268, -0.004, NACRE_D);
      } else if (era >= 4) {
        // le béret au blason, l'insigne
        p.box(0.046, 0.012, 0.046, 0, 0.236, -0.002, HAIR);
        p.add(new THREE.CylinderGeometry(0.028, 0.026, 0.012, 8).scale(1, 1, 1).rotateZ(0.25), 0.004, 0.247, 0, TEAM_A);
        p.box(0.008, 0.008, 0.004, -0.012, 0.245, 0.024, TEAM_EMBLEM);
      } else {
        // le chapeau de pandanus tressé à large bord, son ruban au blason
        p.cyl(0.042, 0.042, 0.005, 8, 0, 0.234, 0, 0xd8c08a);
        p.cyl(0.024, 0.026, 0.022, 8, 0, 0.238, 0, 0xc8b07a);
        p.cyl(0.0265, 0.0265, 0.007, 8, 0, 0.24, 0, TEAM_B);
      }
    },
  };
}

/**
 * La tenue mahina d'un rôle de troupe à l'époque `era` (`eu` : celle de l'Europe, dont les âges des uniformes gardent l'arme),
 * ou null : ce rôle garde la tenue commune (gendarmes, pompiers, mineurs, soignants, et les soldats des îles rivales)
 */
export function mahinaKit(role: SoldierRole, era: number, eu: Kit): Kit | null {
  if (role !== 'soldier' && role !== 'spearman' && role !== 'archer' && role !== 'knight' && role !== 'gunner' && role !== 'rifleman') return null;
  if (era >= 3) return cached(`${role}|${era}`, () => uniform(eu, era));
  if (role === 'archer') return cached(`archer|${era}`, () => slinger(era));
  if (role === 'knight') return cached('knight', champion);
  if (role === 'spearman') return cached(`spear|${era}`, () => spearWarrior(era));
  return cached(`warrior|${era}`, () => warrior(era));
}
const KITS = new Map<string, Kit>();
function cached(key: string, make: () => Kit) {
  let k = KITS.get(key);
  if (!k) { k = make(); KITS.set(key, k); }
  return k;
}
