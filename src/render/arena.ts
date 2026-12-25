import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { currentCiv } from '../civ';
import { championsModel } from './champions';
import { colosseumModel } from './colosseum';
import { Fr, type V3 } from './frame';

/**
 * L'arène (3 × 3), le grand bâtiment des loisirs, à chaque âge, façon maquette : le Colisée dans `colosseum.ts`, les quatre âges
 * suivants dans `champions.ts`. Même plan à tous les âges : l'enceinte au milieu de la parcelle, son entrée face à +z sur un
 * parvis, deux combattants au centre, la foule tout autour (la ola, si le moteur l'anime).
 * Ici, l'aiguillage des âges et ce que partagent les modèles et le tournoi : les champions des cinq âges (`drawChampion`), l'aire
 * du combat (`arenaBout`). Les aides du moteur de modèles (pièces qui se balancent ou tournent, fumée, personnages animés)
 * arrivent par `ArenaKit` pour ne pas importer models.ts
 */
export interface ArenaKit {
  sway: (pivot: V3, axis: V3, amp: number, freq: number) => Parts;
  turn: (pivot: V3, axis: V3, speed: number) => Parts;
  smoke: (x: number, y: number, z: number, kind: number) => void;
  /** Facultatif : balancement régulier, qui ne dépend pas du vent (les coups des boxeurs) ; à défaut, `sway` */
  swing?: (pivot: V3, axis: V3, amp: number, freq: number) => Parts;
  /** Facultatif : personnage animé (`animPart` de models.ts : la ola des gradins) ; à défaut, la foule est figée */
  fan?: (draw: (q: Parts) => void, pivot: V3, axis: V3, amp: number, freq: number, phase: number, bounce?: number) => void;
  /** Facultatif : la version de loin (`colosseum.ts`, `champions.ts`) */
  far?: () => Parts;
}

const PI = Math.PI;
const dk = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();

/**
 * Ovale centré en (0, cz) de la parcelle, de demi-grand axe r le long de x et r × ez le long de z : murs, gradins et anneaux.
 * Les sommets tombent aux mêmes angles pour toutes les pièces (décalés d'un demi-pan, pour qu'un pan fasse face à l'entrée)
 */
export class Oval {
  readonly t0: number;
  constructor(readonly f: Fr, readonly cz: number, readonly ez: number, readonly seg: number) { this.t0 = PI / seg; }
  x(r: number, t: number) { return Math.sin(t) * r; }
  z(r: number, t: number) { return this.cz + Math.cos(t) * r * this.ez; }
  /** Orientation de la normale sortante à l'angle t (0 : vers +z) */
  ry(t: number) { return Math.atan2(this.ez * Math.sin(t), Math.cos(t)); }
  /** Mur sans dessus ni dessous ; `inward` : vu de l'intérieur (podium, fond des gradins) */
  band(r: number, h: number, y: number, color: number, glow: Glow = false, inward = false, t0 = this.t0, tl = 2 * PI, seg = this.seg) {
    this.f.add(new THREE.CylinderGeometry(r, r, h, seg, 1, true, t0, tl).translate(0, h / 2, 0).scale(inward ? -1 : 1, 1, this.ez), 0, y, this.cz, color, glow);
  }
  /** Pente de gradins vue d'en haut, du rayon r0 (en bas, y0) au rayon r1 (en haut, y1) */
  slope(r0: number, y0: number, r1: number, y1: number, color: number, glow: Glow = false, t0 = this.t0, tl = 2 * PI, seg = this.seg) {
    this.f.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, true, t0, tl).translate(0, (y1 - y0) / 2, 0).scale(-1, 1, this.ez), 0, y0, this.cz, color, glow);
  }
  /** Anneau plat tourné vers le ciel (disque si r0 = 0) */
  flat(r0: number, r1: number, y: number, color: number, glow: Glow = false) {
    const g = r0 > 0 ? new THREE.RingGeometry(r0, r1, this.seg, 1, this.t0) : new THREE.CircleGeometry(r1, this.seg, this.t0);
    this.f.add(g.rotateX(-PI / 2).scale(1, 1, this.ez), 0, y, this.cz, color, glow);
  }
}

interface FighterO { skin: number; shorts: number; glove: number; hair: number; legs?: number; boots?: number }
/**
 * Combattant en garde, tourné de `ry` (face à +z du repère) : jambes écartées, culotte, torse nu ; ses deux bras frappent (pièces
 * qui se balancent autour de l'épaule, chacune à son rythme)
 */
function fighter(f: Fr, kit: ArenaKit, x: number, y: number, z: number, ry: number, o: FighterO, seed: number) {
  const g = f.sub(x, z, ry), legs = o.legs ?? o.skin;
  g.box(0.02, 0.07, 0.022, -0.02, y, -0.014, legs); g.box(0.02, 0.07, 0.022, 0.02, y, 0.014, legs);
  if (o.boots) { g.box(0.024, 0.022, 0.03, -0.02, y, -0.01, o.boots); g.box(0.024, 0.022, 0.03, 0.02, y, 0.018, o.boots); }
  g.box(0.058, 0.03, 0.036, 0, y + 0.062, 0, o.shorts);
  g.box(0.056, 0.056, 0.034, 0, y + 0.09, 0.004, o.skin);
  g.box(0.03, 0.032, 0.03, 0, y + 0.146, 0.008, o.skin);
  g.box(0.032, 0.012, 0.032, 0, y + 0.174, 0.006, o.hair);
  const r = f.ry + ry, fx = Math.sin(r), fz = Math.cos(r), ax: V3 = [Math.cos(r), 0, -Math.sin(r)], mk = kit.swing ?? kit.sway;
  for (const s of [-1, 1]) {
    const sw = mk(g.w(s * 0.036, y + 0.13, 0.008), ax, 0.35, 1.1 + 0.35 * s + 0.15 * seed);
    sw.box(0.018, 0.018, 0.06, fx * 0.03, -0.018, fz * 0.03, o.skin, r);
    sw.box(0.026, 0.026, 0.028, fx * 0.066, -0.022, fz * 0.066, o.glove, r);
  }
}

/**
 * Un champion des Mahina (le tournoi d'une partie mahina) : lutteur torse nu au pagne de tapa ou de rouge sourd et au chignon,
 * les mains nues, aux premiers âges ; dès l'Industriel, boxeur au sulu à liseré, aux couleurs de bleu de nuit ou de rouille.
 * Jamais de chevalier ni de ceste : les Mahina luttent
 */
function mahinaChampion(f: Fr, kit: ArenaKit, a: number, side: 0 | 1) {
  const skin = side ? 0x8e5e40 : 0xa8724c, hair = 0x1e1a18;
  if (a <= 2) {
    const pagne = side ? (a === 2 ? 0x8e3a24 : 0x7a3f22) : (a === 2 ? 0x24466e : 0xe9dcc0);
    fighter(f, kit, 0, 0, 0, 0, { skin, shorts: pagne, glove: skin, hair }, side);
    // le chignon, la ceinture de sennit, le collier de dents
    f.box(0.018, 0.016, 0.018, 0, 0.184, -0.004, hair);
    f.box(0.06, 0.008, 0.038, 0, 0.088, 0, 0xc8a878);
    f.box(0.04, 0.006, 0.006, 0, 0.135, 0.022, 0xf2ead8);
    return;
  }
  const sulu = side ? 0x9a4a32 : 0x24466e;
  fighter(f, kit, 0, 0, 0, 0, { skin, shorts: sulu, glove: a === 3 ? 0x5a3a28 : sulu, hair, boots: a === 4 ? 0xf4f0e8 : undefined }, side);
  f.box(0.06, 0.008, 0.038, 0, 0.088, 0, 0xf4f0e8);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* MOYEN ÂGE : LES LICES D'UN TOURNOI                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------ */
interface KnightO { coat: number; c1: number; c2: number }
/** Chevalier au galop, lance baissée (face à +z du repère, la barrière à sa gauche, en +x) : cheval caparaçonné, armure, écu */
function knight(f: Fr, x: number, z: number, ry: number, o: KnightO) {
  const g = f.sub(x, z, ry), MAIL = 0xa8aeb6, dc = dk(o.coat, 0.7);
  // le cheval : corps, caparaçon frangé aux armoiries, encolure couverte, chanfrein, jambes au galop, queue
  g.box(0.07, 0.075, 0.2, 0, 0.1, 0, o.coat);
  g.box(0.088, 0.07, 0.22, 0, 0.072, -0.005, o.c1);
  g.box(0.09, 0.012, 0.222, 0, 0.068, -0.005, o.c2);
  g.box(0.088, 0.06, 0.03, 0, 0.075, 0.11, o.c1);
  for (const s of [-1, 1]) { g.box(0.004, 0.035, 0.05, s * 0.045, 0.095, -0.05, o.c2); g.box(0.005, 0.012, 0.05, s * 0.0455, 0.107, -0.05, o.c1); }
  g.tube([0, 0.15, 0.08], [0, 0.225, 0.14], 0.023, o.c1, false, 5);
  g.tube([0, 0.228, 0.14], [0, 0.19, 0.215], 0.018, o.c1, false, 5);
  g.cone(0.01, 0.04, 4, 0, 0.235, 0.15, o.c2);
  g.tube([0.02, 0.1, 0.07], [0.02, 0.0, 0.15], 0.01, dc, false, 4); g.tube([-0.02, 0.1, 0.07], [-0.02, 0.035, 0.13], 0.01, dc, false, 4);
  g.tube([0.02, 0.1, -0.07], [0.02, 0.0, -0.15], 0.01, dc, false, 4); g.tube([-0.02, 0.1, -0.07], [-0.02, 0.0, -0.09], 0.01, dc, false, 4);
  g.tube([0, 0.15, -0.1], [0, 0.1, -0.17], 0.012, dk(o.coat, 0.5), false, 4);
  // le cavalier : jambes, surcot, heaume à cimier, écu à gauche, lance sous le bras droit
  for (const s of [-1, 1]) g.box(0.016, 0.06, 0.05, s * 0.046, 0.1, 0.0, MAIL);
  g.box(0.05, 0.07, 0.04, 0, 0.165, -0.01, o.c1);
  g.box(0.052, 0.016, 0.042, 0, 0.2, -0.01, o.c2);
  g.box(0.016, 0.016, 0.06, -0.034, 0.19, 0.02, MAIL);
  g.cyl(0.018, 0.02, 0.045, 6, 0, 0.235, -0.01, 0xb8bec6);
  g.box(0.03, 0.006, 0.004, 0, 0.258, 0.01, 0x1a1a1e);
  g.cone(0.012, 0.05, 4, 0, 0.28, -0.012, o.c2);
  g.box(0.006, 0.07, 0.055, 0.04, 0.14, 0.01, o.c2); g.box(0.007, 0.016, 0.056, 0.0405, 0.17, 0.01, o.c1); g.box(0.007, 0.07, 0.014, 0.0405, 0.14, 0.01, o.c1);
  g.tube([-0.03, 0.18, -0.08], [0.12, 0.215, 0.44], 0.007, o.c2, false, 5);
  g.ball(0.016, -0.0075, 0.185, 0.0, MAIL);
}

/** Robot de combat (face à +z du repère) : jambes d'acier, torse blindé à réacteur, visière lumineuse ; une scie circulaire qui
 * tourne au bras droit, une masse qui frappe au bras gauche */
function robot(f: Fr, kit: ArenaKit, x: number, z: number, ry: number, c1: number, c2: number, eye: number, seed: number) {
  const g = f.sub(x, z, ry), r = f.ry + ry, fx = Math.sin(r), fz = Math.cos(r), ax: V3 = [Math.cos(r), 0, -Math.sin(r)], DK = 0x2a2e38;
  for (const s of [-1, 1]) {
    g.box(0.05, 0.022, 0.08, s * 0.045, 0.02, 0.01, DK);
    g.box(0.04, 0.07, 0.045, s * 0.045, 0.04, 0, c1);
    g.box(0.034, 0.06, 0.04, s * 0.045, 0.11, -0.005, c2);
    g.ball(0.032, s * 0.09, 0.28, 0, c2);
  }
  g.box(0.11, 0.035, 0.06, 0, 0.165, 0, DK);
  g.box(0.14, 0.1, 0.09, 0, 0.2, 0, c1);
  g.box(0.1, 0.05, 0.01, 0, 0.225, 0.046, c2);
  g.ball(0.018, 0, 0.25, 0.05, eye, 'neon');
  g.box(0.06, 0.045, 0.055, 0, 0.3, 0.005, c2);
  g.box(0.05, 0.012, 0.006, 0, 0.318, 0.034, eye, 'neon');
  g.tube([0.02, 0.345, 0], [0.03, 0.39, -0.01], 0.003, DK, false, 3); g.ball(0.008, 0.03, 0.39, -0.01, eye, 'neon');
  // bras droit : la scie
  g.box(0.03, 0.07, 0.03, -0.1, 0.19, 0, DK);
  g.box(0.032, 0.032, 0.09, -0.1, 0.18, 0.05, c1);
  const hub = g.w(-0.13, 0.196, 0.1), saw = kit.turn(hub, ax, 1.5);
  const qy = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...ax));
  const qz = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...ax));
  saw.add(new THREE.CylinderGeometry(0.058, 0.058, 0.006, 10).applyQuaternion(qy), 0, 0, 0, 0xc8d0d8);
  saw.add(new THREE.TorusGeometry(0.062, 0.006, 3, 10).applyQuaternion(qz), 0, 0, 0, 0xff8a3a, 0, 'neon');
  saw.add(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6).applyQuaternion(qy), 0, 0, 0, DK);
  // bras gauche : la masse
  const sw = (kit.swing ?? kit.sway)(g.w(0.1, 0.25, 0), ax, 0.4, 0.9 + 0.2 * seed);
  sw.box(0.03, 0.03, 0.12, fx * 0.06, -0.04, fz * 0.06, DK, r);
  sw.box(0.07, 0.05, 0.05, fx * 0.13, -0.062, fz * 0.13, c2, r);
  sw.box(0.072, 0.01, 0.052, fx * 0.13, -0.042, fz * 0.13, eye, r, 'neon');
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* L'AIGUILLAGE                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------ */
export function arena(p: Parts, age: number, kit: ArenaKit, noFighters = false, v = 0) {
  const a = Math.min(5, Math.max(1, age));
  if (a > 1) { championsModel(p, a, kit, noFighters, v); return; }
  colosseumModel(p, kit, noFighters, v);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* LE TOURNOI (render/shows/tourney.ts)                                                                                */
/* ------------------------------------------------------------------------------------------------------------------ */
/** Le combat de l'âge : aux poings (pugilat, lutte, boxe), la joute à cheval, les robots */
export type BoutKind = 'fist' | 'joust' | 'robot';

/**
 * Où se tient le combat de l'arène à cet âge (repère du modèle) : le centre (`cz`), la hauteur du sol (`y`, le ring), la
 * demi-largeur de l'aire (`half`), les deux couloirs de la joute (`lanes`, de part et d'autre de la lice), la sorte de combat,
 * les couleurs des deux champions (pour le tableau), et les gradins (anneaux de l'ovale : rayon et hauteur, ou rangées droites)
 */
export function arenaBout(age: number): { kind: BoutKind; cz: number; y: number; half: number; lanes: [number, number]; colors: [number, number] } {
  const a = Math.min(5, Math.max(1, age));
  // chez les Mahina, pas de joute à cheval : les champions luttent au centre de l'arène des champions (`mahina/maquette/arena.ts`)
  if (a === 2 && currentCiv() === 'polynesiens') return { kind: 'fist', cz: -0.08, y: 0.004, half: 0.4, lanes: [0, 0], colors: [0x24466e, 0x8e3a24] };
  if (a === 1) return { kind: 'fist', cz: -0.06, y: 0.004, half: 0.42, lanes: [0, 0], colors: [0x3a6ab8, 0xb8402e] };
  if (a === 2) return { kind: 'joust', cz: -0.08, y: 0, half: 0.72, lanes: [0.06, -0.22], colors: [0x2a4a9a, 0xb8302a] };
  if (a === 3) return { kind: 'fist', cz: -0.22, y: 0.076, half: 0.2, lanes: [0, 0], colors: [0x3a8a4a, 0xc8302a] };
  if (a === 4) return { kind: 'fist', cz: -0.12, y: 0.066, half: 0.18, lanes: [0, 0], colors: [0xd8352e, 0x2a5ab8] };
  return { kind: 'robot', cz: -0.08, y: 0.03, half: 0.34, lanes: [0, 0], colors: [0xd84a2a, 0x2a6ad8] };
}

/**
 * Dessine l'un des deux champions de l'arène à cet âge (0 ou 1, aux couleurs du modèle), à l'origine, face à +z : pugiliste,
 * chevalier en selle, lutteur, boxeur ou robot. Les pièces qui frappent (bras, masse, scie) passent par le kit comme dans le
 * modèle : la scène du tournoi en fait des pièces qu'elle anime elle-même
 */
export function drawChampion(p: Parts, age: number, kit: ArenaKit, side: 0 | 1) {
  const f = new Fr(p, 0, 0, 0, 1, 0), a = Math.min(5, Math.max(1, age));
  if (a <= 4 && currentCiv() === 'polynesiens') { mahinaChampion(f, kit, a, side); return; }
  if (a === 1) {
    const pug: FighterO = { skin: 0xc89870, shorts: 0xf2eee2, glove: 0x6a4228, hair: 0x2a2018 };
    fighter(f, kit, 0, 0, 0, 0, side ? { ...pug, skin: 0xe0b08a, shorts: 0xb8402e, hair: 0x6a4a30 } : { ...pug, shorts: 0x3a6ab8 }, side);
  } else if (a === 2) {
    knight(f, 0, 0, 0, side ? { coat: 0x5a3a28, c1: 0xb8302a, c2: 0xf2ead2 } : { coat: 0xf0ece4, c1: 0x2a4a9a, c2: 0xf2c23a });
  } else if (a === 3) {
    const brawler: FighterO = { skin: 0xe8b894, shorts: 0xf2ead2, legs: 0x2a2a3a, glove: 0xe8b894, hair: 0x3a2618, boots: 0x2a2018 };
    fighter(f, kit, 0, 0, 0, 0, side ? { ...brawler, skin: 0xc89870, shorts: 0xc8302a, legs: 0x4a3a2a, glove: 0xc89870, hair: 0x1a1a1e } : { ...brawler, shorts: 0x3a8a4a }, side);
  } else if (a === 4) {
    fighter(f, kit, 0, 0, 0, 0, side ? { skin: 0xf0c8a4, shorts: 0x2a5ab8, glove: 0x2a5ab8, hair: 0xd8b060, boots: 0x2a2a30 } : { skin: 0xc89870, shorts: 0xd8352e, glove: 0xd8352e, hair: 0x1a1a1e, boots: 0xf4f4f0 }, side);
  } else {
    robot(f, kit, 0, 0, 0, side ? 0x2a6ad8 : 0xd84a2a, side ? 0x3a3a46 : 0xe8ecf0, side ? 0x4ae8ff : 0xffe24a, side);
  }
}
