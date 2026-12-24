import * as THREE from 'three';
import { Parts, type Glow } from '../parts';
import type { People } from '../../world/archipelago';
import { TEAM_A, TEAM_FLAG } from '../teamPaint';
import { Fr, person, tubeW, type ModelKit } from '../frame';
import { O, Face, bay, door, mosaic, merlons, mashrabiya, dome, finial, cypress, dark } from './oriental';
import { A, hipRoof as asianRoof, lantern as asianLantern, rail as asianRail, type RoofO } from './asian';
import { Fr as MFr, P0, P1, P3, P4, shell, hullRoof, nacreShell } from './mahina/kit';

/**
 * Le style du peuple allié, pour les bâtiments que le joueur bâtit chez lui (la concession, voir `docs/iles.md` et
 * `docs/diplomatie.md`) : sable, faïence turquoise, arcs brisés et coupoles chez les Sablais (`orient`), brique grise, laque
 * rouge et toits courbes chez les Jadéens (`asie`), chaux de corail, curcuma et toits arrondis chez les Septi. Palettes,
 * ailes, toits, lanternes, soldats, drapeaux. Les bâtiments eux-mêmes sont façon maquette, un fichier chacun : `allybarracks.ts`,
 * `allyshipyard.ts`, `allyhospital.ts`, `merchantport.ts`, `exchange.ts`, `gamessite.ts`, `commonschool.ts`, `dispensary.ts`,
 * `researchcenter.ts`. Les aides du moteur (pièces qui se balancent ou tournent, fumée, personnages animés) arrivent par
 * `ConcessionKit`, pour ne pas importer models.ts
 */

/** Attitude d'un personnage animé (comme `Pose` de models.ts) */
export type Pose = 'idle' | 'cheer' | 'run';
/**
 * Le kit des modèles de la concession : celui de l'arène (`ARENA_KIT`), plus le personnage animé de models.ts (`figure`)
 * et la mise à la taille d'un enfant (`lifeSize`). Sans `figure`, des personnages figés (`person` de frame.ts)
 */
export interface ConcessionKit extends ModelKit {
  figure?: (p: Parts, x: number, z: number, body: number, ry?: number, sit?: boolean, hair?: number, pose?: Pose, up?: number) => void;
  life?: (p: Parts, x: number, y: number, z: number, draw: () => void, k?: number) => void;
  /**
   * notre côté de l'école commune, dessiné par le peuple que joue le village (les Mahina, `mahina/vague8.ts`) : il remplace
   * notre aile européenne, son préau et notre arbre. L'aile de l'allié, le porche et la cour restent
   */
  ourSide?: (p: Parts, age: number) => void;
}

type V3 = [number, number, number];
const PI = Math.PI;

// ---------- Les Septi (l'île des pirates) ----------

/**
 * Chez les Septi (l'allié de l'île des pirates, `docs/histoire-pirates-mahina.md`), la concession garde ses bâtiments (la
 * cour, les soldats alliés, la cale, les brancards, nos deux drapeaux) mais se bâtit à leur manière (choix de l'auteur, 13
 * déc. 2026) : la place `asie` du code, dessinée avec leurs couleurs (curcuma, ocre rouge, blanc de corail) et les toits
 * arrondis des Mahina (palmes dorées, puis tôle ocre, coque de béton, coque de nacre) au lieu des toits courbes et de la
 * laque rouge des Jadéens. Posé par `getModel` avant chaque dessin d'un bâtiment de la concession (`setConcessionSepti`)
 */
let septi = false, sAge = 2;
/** Les couleurs des Septi (celles de `S` de `septi.ts`, recopiées pour ne pas tirer leur village jusqu'ici) */
const SP = { turmeric: 0xe0a42c, turmericL: 0xf0c45a, ochre: 0xa8532e, ochreD: 0x7a3a22, coral: 0xf2e8d4, algae: 0x355e44, gold: 0xffbf48, thatch: 0xc9a050 };
/** La palette « asiatique » vue chez les Septi : la laque rouge devient l'ocre, l'or le curcuma, le papier une natte claire */
const SEPTI_A: typeof A = {
  ...A, red: SP.ochre, redDark: SP.ochreD, gold: SP.turmeric, paper: 0xf0d89a, beam: P1.carved, stone: P0.basaltL,
  bamboo: P0.bamboo, tile: SP.thatch, tileG: SP.thatch, tileB: SP.thatch, darkwood: P0.postD, timber: P0.post, pine: 0x5f8f3e,
  pink: SP.gold, cyan: SP.gold, lacquer: SP.ochre, beamB: SP.ochreD, maple: SP.ochre, amber: SP.turmericL, plaster: SP.coral, lantern: 0xffd08a,
};
/** La palette asiatique du dessin en cours : celle des Jadéens, ou celle des Septi */
export let AS: typeof A = A;
/** L'allié dessiné en ce moment est-il septi ? (sa place dans le code est `asie`) */
export const isSepti = () => septi;
/** Dessine la concession à la septi (vrai sur la carte de l'île des pirates) ; `age` : l'âge du bâtiment, pour ses toits */
export function setConcessionSepti(on: boolean, age = 2) { septi = on; sAge = age; AS = on ? SEPTI_A : A; }

/** Le toit d'une aile : courbe chez les Jadéens, arrondi aux deux bouts chez les Septi (palmes, tôle, béton, nacre selon l'âge) */
export function hipRoof(p: Parts, w: number, d: number, h: number, x: number, y: number, z: number, col: number, ry = 0, o: RoofO = {}) {
  if (!septi) { asianRoof(p, w, d, h, x, y, z, col, ry, o); return; }
  const along = w >= d, m = Math.abs(w - d), R = Math.min(w, d) / 2, F = new MFr(p, x, y - 0.01, z, ry + (along ? 0 : PI / 2));
  const H = Math.max(h, R * (sAge <= 2 ? 0.95 : 0.7));
  if (sAge <= 3) {
    // (allégé pour tenir le budget de la concession : la couverture, son égout, deux rangs, le faîtage lié)
    const c = sAge <= 2 ? SP.thatch : SP.ochre, lo = dark(c, 0.78);
    const Ht = sAge <= 2 ? H : H * 0.85;
    shell(F, 0, 0, 0, m, sAge <= 2 ? [[R, 0], [0, Ht]] : [[R, 0], [R * 0.45, Ht * 0.62], [0, Ht]], dark(c, 0.88), { segs: 4 });
    shell(F, 0, -0.02, 0, m, [[R + 0.015, 0], [R * 0.75, Ht * 0.25]], lo, { segs: 4 });
    for (const f of [0.35, 0.65]) shell(F, 0, Ht * f, 0, m, [[R * (1 - f) + 0.008, 0], [R * (1 - f) - 0.012, 0.02]], f < 0.5 ? c : dark(c, 0.94), { segs: 4 });
    const L = m + 0.08;
    F.rod(0.01, L, 0, Ht + 0.012, 0, P0.postD);
    for (let i = 0; i <= Math.max(2, Math.round(L / 0.1)); i++) F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 5).rotateZ(PI / 2), -L / 2 + 0.03 + (i * (L - 0.06)) / Math.max(2, Math.round(L / 0.1)), Ht + 0.012, 0, i % 2 ? SP.turmeric : SP.ochreD);
  }
  else if (sAge === 4) hullRoof(F, 0, 0, 0, m, R, H * 0.7, 0xefe0c6, 0xcfbb98);
  else {
    nacreShell(F, 0, 0, 0, m, R * 0.96, H * 0.8, 0xf6ead0, { neon: false });
    p.add(new THREE.TorusGeometry(Math.min(w, d) * 0.3, 0.008, 3, 12).rotateX(PI / 2), x, y + H * 0.82, z, SP.gold, 0, 'neon');
  }
}
/** Lanterne de papier chez les Jadéens ; chez les Septi, la lampe de bancoulier : une coupe de bois et sa flamme */
export function lantern(p: Parts, x: number, y: number, z: number, r = 0.04) {
  if (!septi) { asianLantern(p, x, y, z, r); return; }
  p.cyl(r * 0.7, r * 0.45, r * 0.8, 6, x, y - r * 0.6, z, P1.carved);
  p.sphere(r * 0.55, x, y + r * 0.35, z, 0xffc070, 0, 1.4);
  p.add(new THREE.IcosahedronGeometry(r * 0.4, 0), x, y + r * 0.4, z, 0xffd08a, 0, true);
}
/** Garde-corps : balustrade chez les Jadéens, perche liée d'ocre chez les Septi */
export function rail(p: Parts, len: number, x: number, y: number, z: number, ry = 0, col = A.marble, h = 0.07, step = 0.24) {
  if (!septi) { asianRail(p, len, x, y, z, ry, col, h, step); return; }
  const c = Math.cos(ry), s = Math.sin(ry), n = Math.max(2, Math.round(len / step));
  p.add(new THREE.CylinderGeometry(0.008, 0.008, len, 4).rotateZ(PI / 2), x, y + h, z, P0.post, ry);
  for (let i = 0; i <= n; i++) { const u = -len / 2 + (i * len) / n; p.cyl(0.006, 0.007, h, 4, x + u * c, y, z - u * s, P0.postD); p.cyl(0.01, 0.01, 0.01, 4, x + u * c, y + h - 0.006, z - u * s, SP.ochre); }
}

// ---------- Palettes ----------

/** Palette de l'allié à un âge (comme `pal` de landmarks.ts, plus le sol, le bois et le drapeau) */
export interface Pal {
  wall: number; trim: number; brick: number; roof: number; accent: number; accent2: number; glass: number; neon: number; metal: number;
  ground: number; ground2: number; wood: number; flag: number; arch: boolean;
}
export function pal(people: People, age: number): Pal {
  const or = people === 'orient';
  if (septi && !or) return septiPal(age);
  if (age <= 2) return or
    ? { wall: O.white, trim: O.stone, brick: O.mudL, roof: 0x8a6a58, accent: O.turq, accent2: O.cobalt, glass: O.win, neon: O.turqL, metal: 0x4a4e54, ground: 0xdcc69a, ground2: 0xcdb487, wood: O.wood, flag: 0x2aa8a0, arch: true }
    : { wall: AS.plaster, trim: AS.stone, brick: 0x8e8278, roof: AS.tile, accent: AS.red, accent2: AS.tileG, glass: AS.win, neon: AS.amber, metal: 0x3e4248, ground: 0xb8b0a0, ground2: 0xa8a294, wood: AS.timber, flag: 0xc0392e, arch: false };
  if (age === 3) return or
    ? { wall: O.cream, trim: O.stone, brick: 0xc8946a, roof: 0x8a6a58, accent: O.turq, accent2: O.cobalt, glass: O.win, neon: O.turqL, metal: 0x4a4e54, ground: 0xd8c49a, ground2: 0xc9b38a, wood: O.wood, flag: 0x2aa8a0, arch: true }
    : { wall: 0xe6dccb, trim: 0xb8b2a8, brick: 0x8e8278, roof: AS.tileG, accent: AS.red, accent2: AS.tile, glass: AS.win, neon: AS.amber, metal: 0x3e4248, ground: 0xb4aea2, ground2: 0xa29c90, wood: AS.timber, flag: 0xc0392e, arch: false };
  if (age === 4) return or
    ? { wall: O.concrete, trim: O.sand, brick: 0xd8cbb0, roof: 0xb8bcc0, accent: O.turq, accent2: O.gold, glass: 0x8fb0c4, neon: O.turqL, metal: 0x9aa3a8, ground: 0xd4ccbc, ground2: 0xc4bcac, wood: O.wood, flag: 0x2aa8a0, arch: true }
    : { wall: AS.concrete, trim: AS.concreteD, brick: 0xa8a29a, roof: 0x9aa0a6, accent: AS.red, accent2: AS.tileG, glass: 0x9ec0b8, neon: AS.pink, metal: AS.steel, ground: 0xc4c2bc, ground2: 0xb4b2ac, wood: AS.timber, flag: 0xc0392e, arch: false };
  return or
    ? { wall: O.marble, trim: 0xdfe6e6, brick: 0xeef2f2, roof: 0xd8dee0, accent: O.turqD, accent2: O.gold, glass: O.glass, neon: O.turqL, metal: 0xc9ced0, ground: 0xe6e4dc, ground2: 0xd6d4cc, wood: O.wood, flag: 0x2aa8a0, arch: true }
    : { wall: 0xf2f0ea, trim: 0xd8d8d0, brick: 0xe8e6e0, roof: AS.tileB, accent: AS.red, accent2: AS.tileG, glass: AS.glass, neon: AS.cyan, metal: 0xc8ccd0, ground: 0xe2e0da, ground2: 0xd2d0ca, wood: AS.timber, flag: 0xc0392e, arch: false };
}

/** La palette des Septi à un âge : chaux de corail et bois, palmes dorées, curcuma et ocre, puis béton crème, puis nacre et or */
function septiPal(age: number): Pal {
  const base = { accent: SP.ochre, accent2: SP.turmeric, neon: SP.gold, wood: P0.post, flag: SP.ochre, arch: false };
  if (age <= 2) return { ...base, wall: SP.coral, trim: P1.carved, brick: P0.basaltL, roof: SP.thatch, glass: 0xf0d89a, metal: P0.postD, ground: 0xe0d2a8, ground2: 0xd2c294 };
  if (age === 3) return { ...base, wall: 0xf4e2c0, trim: 0xdcc49e, brick: P0.basaltL, roof: SP.ochre, glass: 0xb4c4a4, metal: 0x6a6660, ground: 0xdccca4, ground2: 0xcfbe94 };
  if (age === 4) return { ...base, wall: 0xefe0c6, trim: 0xcfbb98, brick: 0xd8c8a8, roof: 0xefe0c6, glass: 0x8fb8a4, metal: 0x9aa3a8, ground: 0xd8ccb4, ground2: 0xc8bca4 };
  return { ...base, wall: 0xf6ead0, trim: 0xdcc8a4, brick: 0xe8cf9c, roof: 0xf6ead0, glass: 0xeadcae, metal: 0xd8ccb8, ground: 0xe6dcc8, ground2: 0xd6ccb8 };
}

/** Nos couleurs à un âge (celles de nos bâtiments, `C` de models.ts) */
export interface Ours { wall: number; trim: number; roof: number; win: number; door: number; accent: number; neon: number }
export function ours(age: number): Ours {
  // (sur l'île des pirates, notre moitié est mahina : chaux de corail, tôle peinte en vert, bois lamellé, nacre. Jamais de turquoise, la couleur des Sablais)
  if (septi) {
    if (age <= 3) return { wall: 0xece0c4, trim: P1.carved, roof: P3.paintGreen, win: 0x9db4c6, door: P0.postD, accent: 0xc8553d, neon: 0xffe2a0 };
    if (age === 4) return { wall: 0xe8e0cc, trim: 0xc8bea8, roof: P4.glulam, win: 0x86b8cc, door: 0x3a4a5a, accent: 0xc8553d, neon: 0xffe2a0 };
    return { wall: 0xf4efe6, trim: 0xdcd6ca, roof: 0xd8e8e4, win: 0x9fd8e6, door: 0x5a6a7a, accent: 0x86c4b8, neon: 0x6ae4ff };
  }
  if (age <= 2) return { wall: 0xf4e8d0, trim: 0xcfcac2, roof: 0xe39a86, win: 0x9db4c6, door: 0x7a5a48, accent: 0x7a6355, neon: 0xffb15c };
  if (age === 3) return { wall: 0xc98a72, trim: 0xf4e8d0, roof: 0x8e9bb4, win: 0x9db4c6, door: 0x3f5a4a, accent: 0xa85e50, neon: 0xffe2a0 };
  if (age === 4) return { wall: 0xe6e2da, trim: 0xc4c0b8, roof: 0x9a9aa0, win: 0x86b8cc, door: 0x3a4a5a, accent: 0xd8786c, neon: 0xffe2a0 };
  return { wall: 0xf4f4f0, trim: 0xdcdcd8, roof: 0x8fcf7e, win: 0x9fd8e6, door: 0x5a6a7a, accent: 0x86c4b8, neon: 0x6ae4ff };
}

const SKINS = [0xe8b894, 0xc89870, 0xf0c8a4, 0xa87850];
const HAIRS = [0x4a3426, 0x2a2a2e, 0x8a5a30, 0x1e1e22];
const RED_CROSS = 0xd8302a;
/** L'élément `i` d'une liste, en boucle */
export const pick = <T,>(a: T[], i: number) => a[((Math.round(i) % a.length) + a.length) % a.length];

// ---------- Personnages ----------

/** Un habitant (animé si le kit le permet) ; `sit` : assis, `up` : posé plus haut */
export function who(p: Parts, kit: ConcessionKit, x: number, z: number, body: number, ry = 0, o: { sit?: boolean; hair?: number; pose?: Pose; up?: number } = {}) {
  const hair = o.hair ?? pick(HAIRS, Math.round(x * 37 + z * 53));
  if (kit.figure) { kit.figure(p, x, z, body, ry, !!o.sit, hair, o.pose ?? 'idle', o.up ?? 0); return; }
  person(new Fr(p), x, z, ry, body, { y: (o.up ?? 0) + (o.sit ? -0.03 : 0), hair, arms: o.pose === 'cheer' ? 'up' : 'down' });
}
/** Un enfant (les trois quarts d'un habitant) */
export function kid(p: Parts, kit: ConcessionKit, x: number, z: number, body: number, ry = 0, pose: Pose = 'idle') {
  const hair = pick(HAIRS, Math.round(x * 41 + z * 29));
  if (kit.figure && kit.life) { kit.life(p, x, 0.012, z, () => kit.figure!(p, x, z, body, ry, false, hair, pose, 0), 0.72); return; }
  person(new Fr(p, x, z, 0, 0.72), 0, 0, ry, body, { hair, arms: pose === 'cheer' ? 'up' : 'down' });
}

/** La tenue d'un soldat allié : tunique, ceinture, coiffe, jambes, arme */
export interface Troop { coat: number; sash: number; hat: 'turban' | 'cone' | 'beret' | 'helmet'; hatC: number; legs: number; arm: 'spear' | 'rifle' | 'pulse'; neon?: number }
export function troop(people: People, age: number): Troop {
  if (people === 'orient') {
    if (age <= 2) return { coat: 0xd8b47a, sash: 0x2fa8a0, hat: 'turban', hatC: 0xf2ece0, legs: 0xf2ece0, arm: 'spear' };
    if (age === 3) return { coat: 0xf2ece0, sash: 0x2fa8a0, hat: 'turban', hatC: 0x2fa8a0, legs: 0x2a3e6a, arm: 'rifle' };
    if (age === 4) return { coat: 0xc8a870, sash: 0x8a7a50, hat: 'beret', hatC: 0x2fa8a0, legs: 0xb89a62, arm: 'rifle' };
    return { coat: 0xeef0ee, sash: 0x8a9096, hat: 'helmet', hatC: 0xeef0ee, legs: 0xc8ccd0, arm: 'pulse', neon: O.turqL };
  }
  // les guerriers septi : pagne de tapa et lance, puis gilet ocre et fusil, treillis ocre clair, armure de nacre au soleil
  if (septi) {
    if (age <= 2) return { coat: 0xd8a85a, sash: SP.ochre, hat: 'beret', hatC: 0x2a221e, legs: 0xf2e8d4, arm: 'spear' };
    if (age === 3) return { coat: SP.ochre, sash: SP.turmeric, hat: 'beret', hatC: SP.turmeric, legs: 0xf2e8d4, arm: 'rifle' };
    if (age === 4) return { coat: 0xc8a06a, sash: SP.ochreD, hat: 'helmet', hatC: 0xa88a5a, legs: 0xb89060, arm: 'rifle' };
    return { coat: 0xf6ead0, sash: SP.turmeric, hat: 'helmet', hatC: 0xf6ead0, legs: 0xdcc8a4, arm: 'pulse', neon: SP.gold };
  }
  if (age <= 2) return { coat: 0xb02a22, sash: 0x24201e, hat: 'cone', hatC: 0xd8c080, legs: 0x24201e, arm: 'spear' };
  if (age === 3) return { coat: 0x24201e, sash: 0xb02a22, hat: 'cone', hatC: 0xd8c080, legs: 0x24201e, arm: 'rifle' };
  if (age === 4) return { coat: 0x3a8a6a, sash: 0x2a3a30, hat: 'helmet', hatC: 0x3a5a4a, legs: 0x2a3a30, arm: 'rifle' };
  return { coat: 0x24201e, sash: 0x3a3a40, hat: 'helmet', hatC: 0x2a2a30, legs: 0x2a2a30, arm: 'pulse', neon: AS.pink };
}

/**
 * Soldat allié à l'exercice, tourné de `ry` : jambes, tunique et ceinture, tête et coiffe, l'arme au bras droit. Le kit
 * l'anime (le buste qui se balance, le bras de l'arme qui se lève et s'abaisse, `phase` le décale de ses voisins)
 */
export function soldier(p: Parts, kit: ConcessionKit, people: People, age: number, x: number, z: number, ry: number, phase: number) {
  const t = troop(people, age), c = Math.cos(ry), s = Math.sin(ry), skin = pick(SKINS, Math.round(phase * 3));
  const at = (q: Parts) => new Fr(q, x, z, ry);
  const g = at(p);
  g.box(0.02, 0.07, 0.022, -0.014, 0, 0, t.legs); g.box(0.02, 0.07, 0.022, 0.014, 0, 0, t.legs);
  const torso = (q: Parts) => {
    const f = at(q);
    f.box(0.056, 0.075, 0.036, 0, 0.068, 0, t.coat);
    f.box(0.058, 0.014, 0.038, 0, 0.082, 0, t.sash, t.neon !== undefined ? 'neon' : false);
    f.box(0.032, 0.032, 0.032, 0, 0.143, 0, skin);
    f.box(0.016, 0.055, 0.018, -0.037, 0.083, 0, t.coat); f.box(0.018, 0.018, 0.02, -0.037, 0.068, 0, skin);
    if (t.hat === 'turban') { f.cyl(0.022, 0.019, 0.024, 6, 0, 0.168, 0, t.hatC); f.cone(0.016, 0.018, 4, 0, 0.192, 0, t.hatC); }
    else if (t.hat === 'cone') f.cone(0.046, 0.034, 6, 0, 0.17, 0, t.hatC);
    else if (t.hat === 'beret') f.box(0.038, 0.012, 0.038, 0.004, 0.175, 0, t.hatC);
    else f.ball(0.024, 0, 0.17, 0, t.hatC, false, 1, 0.8, 1);
  };
  const arm = (q: Parts) => {
    const f = at(q);
    f.box(0.016, 0.055, 0.018, 0.037, 0.083, 0, t.coat); f.box(0.018, 0.018, 0.02, 0.037, 0.068, 0.004, skin);
    if (t.arm === 'spear') { f.cyl(0.004, 0.004, 0.32, 4, 0.04, 0.02, 0.016, 0x6b4a30); f.cone(0.008, 0.03, 4, 0.04, 0.34, 0.016, 0xc4cad2); if (people === 'asie') f.ball(0.01, 0.04, 0.33, 0.016, septi ? SP.turmeric : 0xc0392e); }
    else {
      f.box(0.01, 0.15, 0.014, 0.04, 0.04, 0.016, t.arm === 'pulse' ? 0xd8dce0 : 0x5a3e2c);
      f.box(0.006, 0.05, 0.006, 0.04, 0.19, 0.016, 0xc4cad2);
      if (t.neon !== undefined) f.box(0.012, 0.03, 0.016, 0.04, 0.1, 0.016, t.neon, 'neon');
    }
  };
  if (!kit.fan) { torso(p); arm(p); return; }
  kit.fan(torso, [x, 0.012, z], [s, 0, c], 0.03, 0.5, phase, 0.003);
  const sh: V3 = [x + 0.037 * c, 0.012 + 0.135, z - 0.037 * s];
  kit.fan(arm, sh, [c, 0, -s], 0.32, 0.5, phase, 0.003);
}

// ---------- Drapeaux ----------

/** Mât et sa pomme ; rend le haut */
export function mast(p: Parts, x: number, z: number, h: number, col: number, y = 0) {
  p.cyl(0.006, 0.009, h, 5, x, y, z, col);
  p.sphere(0.011, x, y + h + 0.008, z, O.gold);
  return y + h;
}
/** Un de nos drapeaux (au blason du village), qui flotte au vent */
export function ourFlag(p: Parts, kit: ConcessionKit, x: number, z: number, h: number, col: number, k = 1, y = 0) {
  const top = mast(p, x, z, h, col, y);
  kit.sway([x, top - 0.01, z], [0, 1, 0], 0.35, 0.8 + x * 0.1).box(0.16 * k, 0.1 * k, 0.004, 0.08 * k, -0.1 * k, 0, TEAM_FLAG);
}
/** Le drapeau de l'allié : coupole blanche et épi d'or sur le turquoise, ou deux toits verts sur le rouge laqué */
export function allyFlag(p: Parts, kit: ConcessionKit, people: People, x: number, z: number, h: number, col: number, k = 1, y = 0) {
  const top = mast(p, x, z, h, col, y), f = kit.sway([x, top - 0.01, z], [0, 1, 0], 0.35, 0.75 + z * 0.1);
  const c = pal(people, 3);
  f.box(0.16 * k, 0.1 * k, 0.004, 0.08 * k, -0.1 * k, 0, c.flag);
  f.box(0.16 * k, 0.008 * k, 0.005, 0.08 * k, -0.1 * k, 0, 0xd9a955);
  if (people === 'orient') {
    f.box(0.05 * k, 0.014 * k, 0.006, 0.08 * k, -0.07 * k, 0, 0xf4e6c4);
    f.add(new THREE.CircleGeometry(0.022 * k, 6, 0, PI), 0.08 * k, -0.056 * k, 0.0032, 0xf8f6f0);
    f.add(new THREE.CircleGeometry(0.022 * k, 6, 0, PI).rotateY(PI), 0.08 * k, -0.056 * k, -0.0032, 0xf8f6f0);
    f.box(0.006 * k, 0.012 * k, 0.006, 0.08 * k, -0.034 * k, 0, 0xe8b84a);
  } else if (septi) {
    // le soleil des îles : un disque curcuma et ses rayons, sur l'ocre
    for (const z of [0.0032, -0.0032]) {
      f.add(new THREE.CircleGeometry(0.022 * k, 10).rotateY(z < 0 ? PI : 0), 0.08 * k, -0.05 * k, z, SP.turmeric);
      for (let i = 0; i < 8; i++) f.add(new THREE.PlaneGeometry(0.006 * k, 0.012 * k).translate(0, 0.031 * k, 0).rotateZ((i * PI) / 4).rotateY(z < 0 ? PI : 0), 0.08 * k, -0.05 * k, z * 1.2, SP.turmericL);
    }
  } else for (const [y0, w] of [[-0.04, 0.09], [-0.07, 0.07]]) f.box(w * k, 0.014 * k, 0.006, 0.08 * k, y0 * k, 0, 0x2f7a5a);
}
/** Nos deux drapeaux côte à côte (le leur à gauche, le nôtre à droite), le long de x */
export function twoFlags(p: Parts, kit: ConcessionKit, people: People, x: number, z: number, h: number, gap: number, col: number, k = 1, y = 0) {
  allyFlag(p, kit, people, x - gap / 2, z, h, col, k, y);
  ourFlag(p, kit, x + gap / 2, z, h, col, k, y);
}

// ---------- Végétation ----------

/** Pin aux étages de feuillage plats */
export function pine(p: Parts, x: number, z: number, h: number, seed = 0) {
  p.cyl(0.022, 0.035, h * 0.7, 5, x, 0, z, 0x5e4130);
  for (let i = 0; i < 3; i++) {
    const a = seed + i * 2.1, r = h * (0.24 - i * 0.05), ox = Math.sin(a) * h * 0.1, oz = Math.cos(a) * h * 0.1;
    p.cyl(r * 0.7, r, h * 0.09, 7, x + ox, h * (0.42 + i * 0.2), z + oz, i % 2 ? dark(AS.pine, 1.12) : AS.pine);
  }
}
/** Touffe de bambous */
export function bamboo(p: Parts, x: number, z: number, h: number, seed = 0) {
  for (let j = 0; j < 4; j++) {
    const a = seed + j * 1.7, ox = Math.sin(a) * 0.045, oz = Math.cos(a) * 0.045, hh = h * (0.8 + (j % 2) * 0.2);
    p.cyl(0.009, 0.01, hh, 4, x + ox, 0, z + oz, AS.bamboo);
    p.sphere(0.045, x + ox, hh - 0.02, z + oz, dark(AS.bamboo, 0.85), 0, 1.6);
  }
}
/** Notre arbre : tronc et feuillage en trois boules */
export function ourTree(p: Parts, x: number, z: number, h: number, col = 0x8fbf72) {
  p.cyl(0.02, 0.03, h * 0.45, 5, x, 0, z, 0x7a6355);
  p.sphere(h * 0.24, x, h * 0.58, z, col, 0, 0.85);
  p.sphere(h * 0.16, x + h * 0.12, h * 0.5, z + h * 0.06, dark(col, 0.9), 0, 0.85);
}
/** Une palme : lame pliée sur sa nervure, qui monte puis retombe, visible des deux côtés (plus courte que celle d'oriental.ts) */
function frond(L: number, k: number) {
  const w = 0.035, up = L * 0.4 * k, B = [0, 0, 0], M = [0, up + 0.01, L * 0.8], ML = [-w, up - 0.008, L * 0.75], MR = [w, up - 0.008, L * 0.75];
  const T = [0, up - L * 0.5 * k, L * 1.4], tri = [B, M, ML, B, MR, M, ML, M, T, M, MR, T];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...tri, ...tri.slice().reverse()].flat()), 3));
  return g;
}
/** Palmier de cour : stipe un peu penché, couronne de sept palmes courtes (il reste sur la parcelle), régime de dattes */
export function palmTree(p: Parts, x: number, z: number, h: number, seed: number, dates = true) {
  const lean = (((seed * 7) % 5) - 2) * 0.04, dir = seed * 1.7, lx = Math.cos(dir) * lean, lz = Math.sin(dir) * lean;
  p.add(new THREE.CylinderGeometry(0.022, 0.034, h, 5).translate(0, h / 2, 0), x, 0, z, 0x8a6a48, 0, false, -lx, lz);
  const tx = x + Math.sin(lx) * h, tz = z + Math.sin(lz) * h, ty = h * Math.cos(lean);
  p.add(new THREE.CylinderGeometry(0.03, 0.026, 0.03, 5, 1, true), tx, ty - 0.05, tz, 0x6e5438);
  p.sphere(0.034, tx, ty, tz, 0x6e5438);
  const L = 0.1 + h * 0.1;
  for (let i = 0; i < 7; i++) p.add(frond(L, i % 2 ? 0.8 : 1).rotateY((i / 7) * PI * 2 + seed), tx, ty, tz, i % 2 ? 0x5f9442 : dark(0x5f9442, 1.15));
  if (dates) p.sphere(0.03, tx + Math.sin(seed) * 0.04, ty - 0.05, tz + Math.cos(seed) * 0.04, 0xb5652a, 0, 1.4);
}
/** L'arbre de l'allié : palmier (un cyprès sur trois) chez les Orientaux, pin (ou bambous) chez les Asiatiques */
export function tree(p: Parts, people: People, x: number, z: number, h: number, seed: number) {
  if (people === 'orient') { if (seed % 3 === 2) cypress(p, x, z, h * 0.8); else palmTree(p, x, z, h, seed, seed % 2 === 0); }
  else if (septi) palmTree(p, x, z, h * 1.1, seed, false);
  else if (seed % 3 === 2) bamboo(p, x, z, h * 0.8, seed); else pine(p, x, z, h, seed);
}
/** Massif bas fleuri */
export function shrub(p: Parts, x: number, z: number, r: number, seed: number, col = 0x6f9a4a) {
  p.sphere(r, x, r * 0.6, z, col, 0, 0.75);
  p.sphere(r * 0.6, x + r * 0.6, r * 0.5, z - r * 0.3, dark(col, 0.88), 0, 0.75);
  p.sphere(r * 0.22, x - r * 0.3, r * 1.1, z + r * 0.4, pick([0xd8577a, 0xe8c14a, 0xf2efe6, 0xb85ac0], seed));
}

// ---------- Sol et mobilier ----------

/**
 * Dallage d'un rectangle : des dalles plates (deux triangles chacune) de deux teintes, séparées par un joint où le sol du
 * jeu se voit ; jamais une dalle pleine
 */
export function tiles(p: Parts, x0: number, z0: number, x1: number, z1: number, cell: number, c1: number, c2: number, y = 0.014) {
  const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
    p.add(new THREE.PlaneGeometry(dx - 0.012, dz - 0.012).rotateX(-PI / 2), x0 + dx * (i + 0.5), y + h * 0.002, z0 + dz * (j + 0.5), h < 0.5 ? c1 : c2);
  }
}
/** Lampadaire selon le peuple et l'âge, allumé la nuit */
export function lamp(p: Parts, people: People, age: number, x: number, z: number, h = 0.36) {
  const c = pal(people, age);
  if (age >= 5) { p.cyl(0.012, 0.016, h * 0.7, 6, x, 0, z, c.trim); p.add(new THREE.TorusGeometry(0.03, 0.006, 3, 10).rotateX(PI / 2), x, h * 0.7, z, c.neon, 0, 'neon'); p.sphere(0.014, x, h * 0.72, z, 0xffffff); return; }
  if (age === 4) { p.cyl(0.006, 0.008, h, 5, x, 0, z, c.metal); p.box(0.07, 0.012, 0.03, x + 0.03, h, z, c.metal); p.box(0.05, 0.006, 0.02, x + 0.04, h - 0.004, z, 0xfff0c0, 0, true); return; }
  p.cyl(0.006, 0.012, h + 0.03, 5, x, 0, z, c.metal);
  if (people === 'asie') { p.box(0.05, 0.006, 0.006, x + 0.02, h + 0.01, z, c.metal); lantern(p, x + 0.04, h - 0.03, z, 0.024); return; }
  p.cyl(0.018, 0.014, 0.045, 6, x, h + 0.02, z, 0xffe2a0, true);
  p.cone(0.026, 0.03, 6, x, h + 0.065, z, age <= 2 ? O.darkwood : O.gold);
}
/** Torche sur sa hampe (Médiéval) */
export function torch(p: Parts, x: number, z: number, h = 0.26) {
  p.cyl(0.006, 0.008, h, 4, x, 0, z, O.darkwood);
  p.cyl(0.014, 0.01, 0.03, 5, x, h, z, 0x3a3a3e);
  p.cone(0.014, 0.04, 5, x, h + 0.03, z, 0xffa040, true);
}
/** Caisse (et sa sangle) */
export function crate(p: Parts, x: number, z: number, s: number, col: number, y = 0, ry = 0, mark?: number) {
  p.box(s, s * 0.8, s, x, y, z, col, ry);
  p.box(s + 0.004, s * 0.12, s + 0.004, x, y + s * 0.34, z, dark(col, 0.7), ry);
  if (mark !== undefined) { const f = new Face(p, ry, x + Math.sin(ry) * (s / 2 + 0.003), z + Math.cos(ry) * (s / 2 + 0.003)); f.plane(s * 0.5, s * 0.16, 0, y + s * 0.4, 0, mark); f.plane(s * 0.16, s * 0.5, 0, y + s * 0.4, 0.001, mark); }
}
/** Tonneau cerclé */
export function barrel(p: Parts, x: number, z: number, col = 0x8a5a3a, y = 0) {
  p.cyl(0.032, 0.028, 0.08, 7, x, y, z, col);
  p.add(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 7, 1, true), x, y + 0.02, z, 0x3a3a3e);
  p.add(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 7, 1, true), x, y + 0.062, z, 0x3a3a3e);
}
/** Sac de toile */
export function sack(p: Parts, x: number, z: number, col = 0xd8c8a0, y = 0, ry = 0) {
  p.add(new THREE.IcosahedronGeometry(0.035, 0).scale(1.2, 0.8, 0.9), x, y + 0.028, z, col, ry);
}
/** Ballot de marchandises ficelé */
export function bale(p: Parts, x: number, z: number, col: number, y = 0, ry = 0) {
  p.box(0.11, 0.07, 0.08, x, y, z, col, ry);
  p.box(0.008, 0.074, 0.084, x, y, z, 0x6a5038, ry);
}
/** Banc */
export function bench(p: Parts, x: number, z: number, ry: number, col: number) {
  p.box(0.16, 0.014, 0.05, x, 0.045, z, col, ry);
  p.box(0.16, 0.04, 0.01, x - Math.sin(ry) * 0.024, 0.06, z - Math.cos(ry) * 0.024, col, ry);
  for (const u of [-0.06, 0.06]) p.box(0.012, 0.045, 0.04, x + u * Math.cos(ry), 0, z - u * Math.sin(ry), 0x4a4a50, ry);
}
/** Croix rouge sur fond blanc, sur une face (enseigne) */
export function crossSign(f: Face, u: number, y: number, s: number, n = 0.004, lit = false) {
  f.plane(s, s, u, y, n, 0xf8f6f0, lit);
  f.plane(s * 0.7, s * 0.22, u, y, n + 0.003, RED_CROSS);
  f.plane(s * 0.22, s * 0.7, u, y, n + 0.004, RED_CROSS);
}
/** Brancard (et son malade couché, sa couverture) */
export function stretcher(p: Parts, x: number, z: number, ry: number, y = 0.06, blanket = 0x6a8ac8) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const u of [-0.03, 0.03]) p.box(0.006, 0.006, 0.3, x + u * c, y, z - u * s, 0x7a5a40, ry);
  p.box(0.06, 0.004, 0.22, x, y + 0.004, z, 0xe8e2d4, ry);
  p.box(0.05, 0.022, 0.15, x, y + 0.008, z + 0.02 * c, blanket, ry);
  p.box(0.03, 0.026, 0.03, x - 0.07 * s, y + 0.008, z - 0.07 * c, 0xe8b894, ry);
  if (y > 0.03) for (const u of [-0.03, 0.03]) for (const w of [-0.1, 0.1]) p.box(0.008, y, 0.008, x + u * c + w * s, 0, z - u * s + w * c, 0x5a5a60, ry);
}

// ---------- Toits, ailes ----------

/** Toit à deux pans de nos bâtiments, faîtage le long de x : pignons au mur, deux versants qui débordent, rangs, faîtage */
export function gableRoof(p: Parts, x: number, y: number, z: number, w: number, d: number, h: number, roof: number, wall: number) {
  p.gable(w, h, d, x, y, z, wall);
  const a = Math.atan2(h, d / 2), L = Math.hypot(h, d / 2) + 0.05;
  for (const s of [-1, 1]) {
    p.add(new THREE.BoxGeometry(w + 0.08, 0.02, L).rotateX(s * a), x, y + h / 2 - 0.004, z + s * d / 4, roof);
    for (const t of [0.3, 0.62]) p.add(new THREE.BoxGeometry(w + 0.08, 0.008, 0.014).rotateX(s * a), x, y + h * t + 0.012, z + s * (d / 2) * (1 - t), dark(roof, 0.84));
  }
  p.box(w + 0.09, 0.024, 0.03, x, y + h - 0.006, z, dark(roof, 0.74));
}

/** Positions de `n` baies régulières sur `len`, sans celles qui tombent sur la porte */
export function spread(len: number, n: number, skip?: number, gap = 0.12) {
  const out: number[] = [];
  for (let i = 0; i < n; i++) { const u = -len / 2 + (len / n) * (i + 0.5); if (skip === undefined || Math.abs(u - skip) > gap) out.push(u); }
  return out;
}

/** Fenêtres d'une face au style de l'allié : arc brisé, croisée de papier, ou baie vitrée moderne ; allumées la nuit */
export function allyWindows(f: Face, us: number[], y: number, ww: number, wh: number, people: People, age: number, sill = true) {
  const c = pal(people, age);
  for (const u of us) {
    if (age >= 4) {
      f.plane(ww + 0.024, wh + 0.024, u, y + wh / 2, 0.004, c.trim);
      f.plane(ww, wh, u, y + wh / 2, 0.008, c.glass, true);
      f.plane(0.008, wh, u, y + wh / 2, 0.011, age >= 5 ? c.trim : c.metal);
    } else if (people === 'orient') {
      bay(f, u, y, ww, wh, 'pointed', c.glass, { frame: c.trim, glow: true, seg: 4 });
      if (sill) f.box(ww + 0.03, 0.012, 0.02, u, y - 0.012, 0.01, c.trim); else f.plane(ww + 0.03, 0.014, u, y - 0.006, 0.008, c.trim);
      if (age === 2) f.plane(0.006, wh * 0.7, u, y + wh * 0.38, 0.012, O.darkwood);
    } else {
      f.plane(ww + 0.03, wh + 0.03, u, y + wh / 2, 0.004, AS.redDark);
      f.plane(ww, wh, u, y + wh / 2, 0.008, AS.paper, true);
      f.plane(ww, 0.007, u, y + wh * 0.5, 0.011, AS.redDark);
      f.plane(0.007, wh, u, y + wh / 2, 0.011, AS.redDark);
    }
  }
}

/** Options d'une aile : étages, hauteur d'étage, porte (position le long de la façade), fenêtres par étage devant et sur les côtés */
export interface WingO { floors?: number; fh?: number; door?: number; win?: number; side?: number; roof?: boolean; mash?: boolean; band?: boolean; back?: boolean }

/**
 * Une aile au style de l'allié, w × d, centrée en (x, z), façade vers +z : socle, murs, bandeaux d'étage, fenêtres allumées,
 * porte ; chez les Orientaux corniche et merlons (Médiéval, Industriel), frise de faïence, moucharabieh, puis garde-corps
 * et liseré de lumière ; chez les Asiatiques colonnes laquées, poutre peinte et toit courbe (sans toit : `roof` faux).
 * Rend le haut des murs
 */
export function allyWing(p: Parts, people: People, age: number, x: number, z: number, w: number, d: number, o: WingO = {}): number {
  const c = pal(people, age), or = people === 'orient', fl = o.floors ?? 1, fh = o.fh ?? 0.3, h = fl * fh + 0.04;
  p.box(w, h, d, x, 0, z, c.wall);
  p.box(w + 0.025, 0.05, d + 0.025, x, 0, z, age >= 4 ? c.trim : dark(c.trim, 0.9));
  const F = new Face(p, 0, x, z + d / 2), L = new Face(p, -PI / 2, x - w / 2, z), R = new Face(p, PI / 2, x + w / 2, z), B = new Face(p, PI, x, z - d / 2);
  const nw = o.win ?? Math.max(2, Math.round(w / 0.24)), ns = o.side ?? Math.max(1, Math.round(d / 0.3));
  const ww = age >= 4 ? 0.12 : 0.08, wh = Math.min(fh * 0.55, 0.17);
  for (let f = 0; f < fl; f++) {
    const y = 0.07 + f * fh;
    allyWindows(F, spread(w - 0.12, nw, f === 0 ? o.door : undefined, 0.13), y, ww, wh, people, age);
    for (const S of [L, R]) allyWindows(S, spread(d - 0.12, ns), y, ww, wh, people, age, false);
    if (o.back) allyWindows(B, spread(w - 0.12, Math.max(1, nw - 1)), y, ww, wh, people, age, false);
    if (f > 0) for (const [S, len] of [[F, w], [L, d], [R, d]] as const) S.plane(len, 0.022, 0, y - 0.035, 0.003, or ? c.trim : age <= 3 ? AS.beam : c.trim);
  }
  // la porte
  if (o.door !== undefined) {
    const u = o.door;
    if (age >= 4) { F.plane(0.2, 0.22, u, 0.13, 0.004, c.trim); F.plane(0.16, 0.2, u, 0.12, 0.008, c.glass, true); F.plane(0.006, 0.2, u, 0.12, 0.011, c.metal); F.box(0.3, 0.02, 0.14, u, 0.24, 0.07, c.trim); }
    else if (or) door(F, u, 0.12, 0.2, 'pointed', c.trim, O.darkwood, { step: c.trim });
    else { F.plane(0.17, 0.22, u, 0.13, 0.004, AS.redDark); F.plane(0.13, 0.19, u, 0.115, 0.008, AS.red); F.plane(0.006, 0.19, u, 0.115, 0.011, AS.redDark); F.box(0.2, 0.025, 0.06, u, 0, 0.03, AS.stone); }
  }
  if (or) {
    // corniche, faïence, merlons, puis garde-corps et liseré
    p.box(w + 0.04, 0.03, d + 0.04, x, h, z, c.trim);
    if (age >= 3 && o.band !== false) mosaic(F, 0, w - 0.06, h - 0.045, 0.045, age >= 4 ? [c.accent, O.white, O.gold] : [O.turq, O.white, O.cobalt]);
    if (age <= 3) { merlons(F, w, h + 0.03, c.wall, age === 2 ? 'step' : 'round', 0.3, 0.07, 0.03); for (const S of [L, R]) merlons(S, d, h + 0.03, c.wall, 'tooth', 0.3, 0.05, 0.03); }
    else {
      for (const [S, len] of [[F, w], [L, d], [R, d], [B, w]] as const) S.box(len + 0.04, 0.05, 0.02, 0, h + 0.03, -0.01, c.wall);
      if (age >= 5) p.box(w + 0.05, 0.012, d + 0.05, x, h + 0.08, z, c.neon, 0, 'neon');
    }
    if (o.mash && age === 3 && fl >= 2) mashrabiya(F, (o.door ?? 0) + 0.001, 0.07 + fh + 0.02, 0.16, 0.16);
    return h + 0.03;
  }
  // chez les Asiatiques : poutre peinte et filet d'or, colonnes laquées devant, toit courbe
  p.box(w + 0.03, 0.05, d + 0.03, x, h - 0.05, z, age <= 3 ? AS.beam : age === 4 ? c.accent : c.trim);
  p.box(w + 0.035, 0.01, d + 0.035, x, h - 0.03, z, AS.gold);
  if (age <= 3) for (const u of spread(w, Math.max(2, Math.round(w / 0.32)) + 1).map((v, i, a) => (i === 0 ? -w / 2 : i === a.length - 1 ? w / 2 : v)))
    p.add(new THREE.CylinderGeometry(0.02, 0.023, h - 0.05, 6, 1, true).translate(0, (h - 0.05) / 2, 0), x + u, 0.05, z + d / 2 + 0.03, AS.red);
  if (o.roof === false) { p.box(w + 0.02, 0.03, d + 0.02, x, h, z, c.trim); return h + 0.03; }
  const rh = age === 4 ? 0.12 : Math.min(0.34, d * 0.45);
  hipRoof(p, w + 0.2, d + 0.2, rh, x, h, z, c.roof, 0, { lod: true, rows: age === 4 ? 0 : 1, step: 0.12, hips: age !== 4, ...(age >= 5 ? { glow: 'neon' as Glow, edge: c.neon, t: 0.02 } : {}) });
  return h + rh;
}

/**
 * Une aile à notre style, w × d, centrée en (x, z), façade vers +z : enduit clair et colombages sous un toit de tuiles
 * (Médiéval), brique et cordons sous l'ardoise (Industriel), béton et bandeau vitré (Moderne), blanc, verre et toit vert
 * (Futuriste). Rend le haut des murs
 */
export function ourWing(p: Parts, kit: ConcessionKit, age: number, x: number, z: number, w: number, d: number, o: WingO = {}): number {
  const c = ours(age), fl = o.floors ?? 1, fh = o.fh ?? 0.28, h = fl * fh + 0.04;
  p.box(w, h, d, x, 0, z, c.wall);
  p.box(w + 0.02, 0.05, d + 0.02, x, 0, z, age >= 4 ? c.trim : 0x9d9890);
  const F = new Face(p, 0, x, z + d / 2), sides = [new Face(p, -PI / 2, x - w / 2, z), new Face(p, PI / 2, x + w / 2, z)];
  const nw = o.win ?? Math.max(2, Math.round(w / 0.22)), ns = o.side ?? Math.max(1, Math.round(d / 0.3));
  if (age <= 3) {
    for (let f = 0; f < fl; f++) {
      const y = 0.08 + f * fh, wh = Math.min(0.14, fh * 0.5);
      for (const [S, us] of [[F, spread(w - 0.1, nw, f === 0 ? o.door : undefined)], ...sides.map((S) => [S, spread(d - 0.1, ns)] as const)] as const) for (const u of us) {
        S.plane(0.08, wh, u, y + wh / 2, 0.006, c.win, true);
        S.plane(0.006, wh, u, y + wh / 2, 0.009, c.trim);
        if (age === 2) for (const sh of [-1, 1]) S.plane(0.03, wh, u + sh * 0.056, y + wh / 2, 0.006, 0x3a6a5a);
        else S.plane(0.1, 0.02, u, y + wh + 0.01, 0.007, c.trim);
        if (S === F) S.box(0.1, 0.012, 0.022, u, y - 0.012, 0.011, c.trim); else S.plane(0.1, 0.014, u, y - 0.006, 0.008, c.trim);
      }
      if (f > 0) F.plane(w, 0.02, 0, y - 0.03, 0.004, age === 2 ? c.accent : c.trim);
    }
    if (age === 2) for (let i = 0; i <= 4; i++) F.plane(0.018, h - 0.06, -w / 2 + 0.01 + ((w - 0.02) * i) / 4, h / 2 + 0.03, 0.005, c.accent);
    gableRoof(p, x, h, z, w + 0.04, d + 0.06, Math.min(0.26, d * 0.5), c.roof, c.wall);
    if (age === 3) { const cx = x + w * 0.3; p.box(0.06, 0.24, 0.06, cx, h, z - d * 0.2, c.accent); p.box(0.075, 0.02, 0.075, cx, h + 0.24, z - d * 0.2, c.trim); kit.smoke(cx, h + 0.28, z - d * 0.2, 0); }
  } else {
    // bandeaux vitrés recoupés de meneaux, joint creux sous le toit plat, couvertine
    for (let f = 0; f < fl; f++) {
      const y = 0.1 + f * fh;
      p.box(w + 0.01, fh * 0.48, d + 0.01, x, y, z, c.win, 0, true);
      for (const u of spread(w, Math.max(3, Math.round(w / 0.14)))) F.plane(0.012, fh * 0.48, u, y + fh * 0.24, 0.008, c.trim);
    }
    p.box(w + 0.03, 0.035, d + 0.03, x, h, z, c.trim);
    p.box(w * 0.18, h - 0.06, 0.012, x - w / 2 + w * 0.12, 0.05, z + d / 2 + 0.002, c.accent);
    if (age >= 5) { p.box(w - 0.04, 0.03, d - 0.04, x, h + 0.035, z, c.roof); p.box(w + 0.035, 0.012, d + 0.035, x, h + 0.01, z, c.neon, 0, 'neon'); }
  }
  if (o.door !== undefined) {
    const u = o.door;
    F.plane(0.16, 0.22, u, 0.13, 0.004, c.trim);
    F.plane(0.12, 0.2, u, 0.12, 0.008, age >= 4 ? c.win : c.door, age >= 4);
    F.box(0.22, 0.016, 0.1, u, 0.24, 0.05, age >= 4 ? c.trim : c.accent);
    F.box(0.2, 0.02, 0.06, u, 0, 0.03, 0xcfcac2);
  }
  return h;
}

/** Coupole sur son tambour (Orientaux), turquoise, puis blanche ou dorée, puis de verre ; rend le sommet */
export function drumDome(p: Parts, age: number, x: number, y: number, z: number, r: number) {
  const c = pal('orient', age);
  p.cyl(r * 1.05, r * 1.08, r * 0.5, 8, x, y, z, c.wall);
  for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + PI / 4; p.box(0.04, r * 0.3, 0.004, x + Math.sin(a) * r * 1.06, y + r * 0.1, z + Math.cos(a) * r * 1.06, c.glass, a, true); }
  const col = age <= 3 ? O.turq : age === 4 ? O.gold : O.glass;
  dome(p, r, r * 0.95, x, y + r * 0.5, z, col, 'persian', 8, age >= 5, age === 3 ? O.turqD : undefined);
  if (age >= 5) p.add(new THREE.TorusGeometry(r * 1.06, 0.01, 3, 12).rotateX(PI / 2), x, y + r * 0.5, z, c.neon, 0, 'neon');
  finial(p, x, y + r * 1.45, z, r * 2);
  return y + r * 1.45;
}
