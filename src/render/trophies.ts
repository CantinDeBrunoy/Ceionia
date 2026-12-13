import * as THREE from 'three';
import type { World } from '../world/world';
import { Building, sizeOf } from '../build/catalog';
import { Parts } from './parts';
import { mats } from './materials';
import { tube } from './festivities';
import { currentCiv } from '../civ';

/**
 * Les trophées de la grande place : un par gros monstre vaincu, posé sur son socle (pierre brute à la Préhistoire, marbre à
 * l'Antiquité, pierre taillée au Moyen Âge, plaque de bronze ensuite, liseré lumineux à l'âge futuriste) : les défenses du
 * mammouth en arche au-dessus de son crâne, le tentacule du kraken qui s'enroule près de son bec, la dent du mégalodon devant
 * sa mâchoire, le crâne cornu du dragon, les bois dorés du cerf blanc sur leur écusson. Ils ne font pas partie du modèle de la place : on les pose par-dessus, aux places
 * que laisse libres le décor de son âge
 */

/** Les trophées possibles, dans l'ordre (chacun a sa place sur la place du village) ; un nouveau monstre s'ajoute au bout */
export const TROPHIES = ['mammoth', 'kraken', 'megalodon', 'dragon', 'hellking', 'stag', 'starstone'] as const;
export type TrophyId = (typeof TROPHIES)[number];

/**
 * Les trophées gagnés : une mission de ce nom réussie (le mammouth, le dragon), ou le trophée rapporté (les dents du mégalodon,
 * le tentacule du kraken : seulement celui-là, car une ancienne sauvegarde compte le kraken réussi quand son « monstre des mers »
 * était le mégalodon ; la pierre étoilée : le premier fer céleste ramassé après une pluie de météorites)
 */
const BY_PERK = new Set<string>(['kraken', 'megalodon', 'starstone']);
export function trophiesWon(s: { done: readonly string[]; perks: readonly string[] }): TrophyId[] {
  return TROPHIES.filter((id) => (s.done.includes(id) && !BY_PERK.has(id)) || s.perks.includes(id));
}

/**
 * Où poser chaque trophée sur la place, selon l'âge de la place (repère de son modèle, du milieu, en cases) : entre son cœur et
 * son pourtour, là où ne sont ni bancs, ni étals, ni statues, ni habitants
 */
const SLOTS: [number, number][][] = [
  [[0.92, 0.3], [-0.95, 0.22], [0.32, -0.86], [-0.08, 0.95], [-0.6, -0.75]],
  [[-0.85, 0.72], [0.78, 0.82], [-0.88, -0.72], [0.95, -0.72], [0.05, -0.95]],
  [[-0.75, 0.85], [0.85, 0.45], [-0.75, -0.45], [0.82, -0.62], [0.1, 0.95]],
  [[-0.25, -0.94], [0.94, -0.15], [-0.94, 0.15], [-0.2, 0.94], [0.62, 0.72]],
  [[0.78, -0.78], [-0.8, -0.62], [0.6, 0.8], [-0.86, 0.3], [-0.25, 0.92]],
  [[0.6, -0.65], [-0.65, 0.6], [0.66, 0.52], [-0.62, -0.66], [0, -0.92]],
];
/**
 * Les places des trois trophées des Mahina sur leur place des fêtes, par âge : leur place commune tombait sous les bâtiments de
 * la place mahina (retour de l'auteur, 12 déc. 2026 : « le trophée de la raie est invisible », sous la grande maison du pā ;
 * le moa et le Pouākai aussi, à certains âges). Choisies là où le modèle de la place est bas, loin des autres trophées ; la
 * raie, la plus large, au bord de l'entrée, devant. `tests/trophees.test.ts` vérifie qu'elles restent dégagées
 */
export const MAHINA_SLOTS: Partial<Record<TrophyId, [number, number][]>> = {
  stag: [[0, 1.2], [0, 1.2], [-0.9, 1], [0, 0.8], [-1.1, 0.7], [1.2, 0.8]],
  mammoth: [[-0.7, 0.8], [-0.85, 0.72], [-0.4, 0.7], [0.9, -1.1], [1.2, -0.5], [-0.9, -1.2]],
  dragon: [[1.2, -0.7], [0.95, -0.72], [0.8, 1.2], [-1, -1.1], [-0.7, 0.3], [-1.2, 0.9]],
};
export function trophySlot(id: TrophyId, age: number): [number, number] {
  const ma = currentCiv() === 'polynesiens' ? MAHINA_SLOTS[id] : undefined;
  if (ma) return ma[Math.max(0, Math.min(5, age))];
  return slotAt(TROPHIES.indexOf(id), age);
}
/** La place du trophée de rang `i` (exportée pour les tests) */
export function slotAt(i: number, age: number): [number, number] {
  const s = SLOTS[Math.max(0, Math.min(5, age))];
  if (i < s.length) return s[i];
  // un trophée de plus que de places prévues (à ajouter dans SLOTS) : sur le pourtour, là où il y a le plus d'espace entre les autres
  // (un modulo le posait sur le premier)
  const used = s.concat(Array.from({ length: i - s.length }, (_, j) => slotAt(s.length + j, age)));
  let best: [number, number] = [0.9, 0], far = -1;
  for (let k = 0; k < 48; k++) {
    const p: [number, number] = [Math.cos((k / 48) * Math.PI * 2) * 0.9, Math.sin((k / 48) * Math.PI * 2) * 0.9];
    const d = Math.min(...used.map(([x, z]) => Math.hypot(x - p[0], z - p[1])));
    if (d > far) { far = d; best = p; }
  }
  return best;
}

/** l'orientation de la vue d'ensemble (voir CameraRig.reset) */
const VIEW_YAW = 0.75;

const IVORY =0xeee2c4, IVORY_TIP = 0xf8f2e2, BONE = 0xd8ccb0;

/** Le socle, à la mode de l'âge de la place ; rend la hauteur de son dessus */
function plinth(p: Parts, age: number, w: number): number {
  if (age === 0) {
    // une dalle de pierre brute, posée sur deux pierres plus petites
    p.add(new THREE.IcosahedronGeometry(w * 0.62, 0).scale(1, 0.22, 0.8), 0, 0.04, 0, 0x8a857c);
    for (const s of [-1, 1]) p.add(new THREE.IcosahedronGeometry(w * 0.16, 0), s * w * 0.32, 0.02, w * 0.3, 0x9d978d);
    return 0.07;
  }
  const stone = [0, 0xe9e2d4, 0xa8a090, 0xb8b0a0, 0xc8c4bc, 0xf4f6f8][age], trim = [0, 0xd8ccb4, 0x8a8478, 0x9a9282, 0x9a9ea6, 0xe2e6ec][age];
  p.box(w + 0.04, 0.025, w + 0.04, 0, 0, 0, trim);
  p.box(w, 0.07, w, 0, 0.025, 0, stone);
  p.box(w + 0.02, 0.014, w + 0.02, 0, 0.095, 0, trim);
  // la plaque, du côté qu'on regarde : de pierre gravée, de bronze dès l'âge industriel ; un liseré de lumière à l'âge futuriste
  if (age >= 3 && age <= 4) p.box(w * 0.5, 0.035, 0.006, 0, 0.042, w / 2 + 0.002, age === 3 ? 0xb08a3a : 0x8a8f96);
  else if (age === 5) p.box(w + 0.004, 0.006, w + 0.004, 0, 0.06, 0, 0x40e8ff, 0, 'neon');
  else p.box(w * 0.5, 0.03, 0.004, 0, 0.045, w / 2 + 0.001, trim);
  return 0.109;
}

/** Une pièce courbe, le long des points donnés, d'un rayon r0 (au premier point) à r1 (au dernier) */
function curve(p: Parts, pts: number[][], r0: number, r1: number, color: (k: number) => number, seg = 6) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = i / (pts.length - 1), b = (i + 1) / (pts.length - 1);
    // chaque tronçon déborde un peu sur le suivant : pas de jour aux coudes
    const q = pts[i + 1], o = pts[i], e = [q[0] + (q[0] - o[0]) * 0.12, q[1] + (q[1] - o[1]) * 0.12, q[2] + (q[2] - o[2]) * 0.12];
    tube(p, o, e, r0 + (r1 - r0) * a, r0 + (r1 - r0) * b, color(a), seg);
  }
}

/** Les défenses du mammouth : deux grandes défenses d'ivoire en arche, croisées au sommet, au-dessus du crâne ; une peau laineuse */
function mammoth(p: Parts, age: number) {
  const y = plinth(p, age, 0.3);
  // la peau laineuse, jetée sur le socle
  p.add(new THREE.BoxGeometry(0.24, 0.012, 0.2), 0, y, 0.01, 0x6a4a30, 0.15);
  for (let i = 0; i < 7; i++) p.add(new THREE.IcosahedronGeometry(0.026, 0).scale(1, 0.5, 1), -0.1 + i * 0.033, y + 0.008, 0.11 - (i % 2) * 0.02, i % 2 ? 0x5a3e28 : 0x7a5638);
  // le crâne : un dôme bosselé, deux orbites, la base des défenses
  p.add(new THREE.IcosahedronGeometry(0.07, 1).scale(1, 0.9, 0.85), 0, y + 0.07, -0.01, BONE);
  p.add(new THREE.IcosahedronGeometry(0.045, 0).scale(1.2, 0.8, 1), 0, y + 0.13, -0.03, BONE);
  for (const s of [-1, 1]) {
    p.sphere(0.014, s * 0.035, y + 0.09, 0.05, 0x3a3028);
    p.cyl(0.026, 0.03, 0.04, 7, s * 0.05, y + 0.03, 0.04, BONE);
  }
  // les défenses : elles partent vers l'avant, se relèvent et se recourbent l'une vers l'autre
  for (const s of [-1, 1]) {
    const pts: number[][] = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9, a = t * Math.PI * 1.05;
      pts.push([s * (0.05 + Math.sin(a) * 0.1 - t * t * 0.1), y + 0.05 + (1 - Math.cos(a)) * 0.17, 0.05 + Math.sin(a * 0.9) * 0.08 - t * 0.05]);
    }
    curve(p, pts, 0.024, 0.006, (k) => (k > 0.8 ? IVORY_TIP : IVORY), 7);
  }
}

/** Le tentacule du kraken : il sort du socle, monte et s'enroule en crosse, ses ventouses au dedans ; le bec noir à son pied */
function kraken(p: Parts, age: number) {
  const y = plinth(p, age, 0.3), skin = 0x8a3a58, belly = 0xd89aa8;
  const pts: number[][] = [];
  for (let k = 0; k <= 16; k++) {
    const t = k / 16, a = t * t * Math.PI * 2.4, r = 0.09 * (1 - t * 0.55);
    // il monte en s'inclinant vers l'arrière, puis s'enroule sur lui-même au sommet
    pts.push([-0.04 + Math.sin(a) * r * t * 1.4, y + 0.02 + Math.min(t, 0.72) * 0.5 - Math.max(0, t - 0.72) * 0.25 + Math.cos(a) * r * t * 0.6, -0.04 - Math.cos(a) * r * t * 1.2 + t * 0.04]);
  }
  curve(p, pts, 0.05, 0.008, (k) => (k > 0.5 ? 0x9a4a68 : skin), 7);
  // les ventouses, sur la face qu'on regarde
  for (let k = 1; k < 14; k++) {
    const a = pts[k], r = 0.05 + (0.008 - 0.05) * (k / 16);
    p.add(new THREE.CylinderGeometry(r * 0.38, r * 0.42, r * 0.2, 7).rotateX(Math.PI / 2), a[0], a[1], a[2] + r * 0.9, belly);
  }
  // le bec, à deux mandibules crochues, posé devant
  for (const s of [-1, 1]) p.add(new THREE.ConeGeometry(0.03, 0.08, 5).rotateX(s * 0.9 + Math.PI / 2), 0.07, y + 0.035, 0.07 + s * 0.012, 0x2a2024, 0.4);
  // la vague d'écume à son pied (âge 0 et 1 : algues)
  for (let i = 0; i < 5; i++) p.add(new THREE.IcosahedronGeometry(0.02, 0).scale(1.3, 0.5, 1), -0.1 + i * 0.045, y + 0.004, -0.08 + (i % 2) * 0.03, age <= 1 ? 0x4a6a3a : 0xe8f0f2);
}

/** La dent du mégalodon : une dent triangulaire géante, dentelée, dressée devant un arc de mâchoire et ses rangées de dents */
function megalodon(p: Parts, age: number) {
  const y = plinth(p, age, 0.3);
  // l'arc de la mâchoire, derrière : la gencive grise et ses dents
  const jaw = new THREE.TorusGeometry(0.12, 0.016, 5, 14, Math.PI).scale(1, 1.15, 0.8);
  p.add(jaw, 0, y + 0.005, -0.07, 0xc8b89a);
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI, x = Math.cos(a) * 0.12, h = Math.sin(a) * 0.138;
    p.add(new THREE.ConeGeometry(0.012, 0.035, 3).translate(0, -0.02, 0).rotateZ(a - Math.PI / 2 + Math.PI), x * 0.88, y + 0.005 + h * 0.88, -0.06, IVORY_TIP);
  }
  // la grande dent : un triangle aux flancs bombés, épais au milieu, sa racine sombre
  const sh = new THREE.Shape();
  sh.moveTo(-0.075, 0); sh.quadraticCurveTo(-0.06, 0.12, 0, 0.24); sh.quadraticCurveTo(0.06, 0.12, 0.075, 0); sh.lineTo(-0.075, 0);
  const tooth = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.006, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -0.011);
  p.add(tooth, 0, y + 0.045, 0.03, IVORY_TIP);
  // la racine : la couronne brune en V, et l'étrier qui la tient
  p.add(new THREE.BoxGeometry(0.17, 0.05, 0.05), 0, y + 0.025, 0.03, 0x6a5040);
  for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.012, 0.09, 0.012), s * 0.08, y + 0.045, 0.03, age >= 3 ? 0x5a5e66 : 0x4a3424, 0, false, s * 0.25);
  // la dentelure des bords
  for (let k = 1; k < 8; k++) {
    const t = k / 8, w = 0.075 * (1 - t) + 0.006 * t * (1 - t) * 4;
    for (const s of [-1, 1]) p.add(new THREE.ConeGeometry(0.006, 0.012, 3).rotateZ(-s * Math.PI / 2), s * (w + 0.008), y + 0.045 + t * 0.235, 0.03, IVORY);
  }
}

/** Le crâne du dragon : le crâne allongé, ses mâchoires ouvertes, ses crocs et ses cornes recourbées vers l'arrière */
function dragon(p: Parts, age: number) {
  const y = plinth(p, age, 0.32), bone = 0xd8d0b8, horn = 0x3a3430;
  p.add(new THREE.IcosahedronGeometry(0.08, 1).scale(0.9, 0.75, 1.1), 0, y + 0.08, -0.04, bone);
  p.add(new THREE.BoxGeometry(0.09, 0.05, 0.16).translate(0, 0, 0.08), 0, y + 0.08, 0.02, bone, 0, false, 0, -0.15);
  p.add(new THREE.BoxGeometry(0.08, 0.025, 0.15).translate(0, 0, 0.075), 0, y + 0.035, 0.02, 0xc8c0a8, 0, false, 0, 0.12);
  for (const s of [-1, 1]) {
    p.sphere(0.018, s * 0.045, y + 0.11, 0.03, 0x2a1e18);
    for (let k = 0; k < 3; k++) p.cone(0.008, 0.035, 4, s * 0.035, y + 0.035, 0.06 + k * 0.035, IVORY_TIP);
    const pts: number[][] = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([s * (0.05 + t * 0.07), y + 0.12 + Math.sin(t * 2) * 0.08, -0.06 - t * 0.14]); }
    curve(p, pts, 0.018, 0.004, () => horn, 5);
  }
}

/**
 * La couronne du roi des Enfers (la chute de son royaume) : un anneau d'or hérissé de pointes, deux cornes noires recourbées,
 * un rubis qui luit, posée sur un coussin pourpre
 */
function hellking(p: Parts, age: number) {
  const y = plinth(p, age, 0.3), gold = 0xe8b84a, horn = 0x2a1a20;
  // le coussin, ses glands d'or aux coins
  p.add(new THREE.IcosahedronGeometry(0.11, 1).scale(1.1, 0.32, 1.1), 0, y + 0.03, 0, 0x6a2a8a);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.sphere(0.014, sx * 0.09, y + 0.025, sz * 0.09, gold);
  // l'anneau et ses pointes
  const cy = y + 0.055;
  p.add(new THREE.CylinderGeometry(0.075, 0.068, 0.055, 12, 1, true), 0, cy + 0.0275, 0, gold);
  p.add(new THREE.TorusGeometry(0.072, 0.008, 4, 14).rotateX(Math.PI / 2), 0, cy + 0.003, 0, gold);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    p.cone(0.014, 0.05 + (i % 2) * 0.02, 4, Math.sin(a) * 0.07, cy + 0.05, Math.cos(a) * 0.07, gold);
  }
  // les deux cornes, de part et d'autre, qui se relèvent vers l'arrière
  for (const s of [-1, 1]) {
    const pts: number[][] = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([s * (0.07 + t * 0.07), cy + 0.03 + Math.sin(t * 1.9) * 0.13, -t * 0.04]); }
    curve(p, pts, 0.016, 0.004, () => horn, 5);
  }
  // le rubis, devant, et deux petites pierres violettes
  p.add(new THREE.OctahedronGeometry(0.02, 0), 0, cy + 0.03, 0.078, 0xff3a6a, 0, true);
  for (const s of [-1, 1]) p.sphere(0.009, s * 0.045, cy + 0.028, 0.062, 0xb050e0);
}

/**
 * Les bois du cerf blanc : sa tête blanche, mufle vers le bas, montée sur un écusson de bois sombre, et ses bois immenses et
 * dorés, en lyre, hérissés d'andouillers, qui débordent largement de l'écusson
 */
function stag(p: Parts, age: number) {
  const y = plinth(p, age, 0.3), wood = age >= 3 ? 0x4a3226 : 0x5a3e28, gold = 0xe2c98a, tip = 0xfff1c4, white = 0xf4f1e8;
  // le pied et l'écusson, arrondi en bas, liseré clair
  p.box(0.035, 0.12, 0.03, 0, y, -0.03, wood);
  p.box(0.15, 0.17, 0.024, 0, y + 0.1, -0.035, wood);
  p.add(new THREE.CylinderGeometry(0.075, 0.075, 0.024, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), 0, y + 0.1, -0.035, wood);
  p.box(0.158, 0.012, 0.028, 0, y + 0.268, -0.035, 0xc8a868);
  // la tête : chanfrein qui descend vers le mufle gris, yeux sombres, oreilles
  p.add(new THREE.IcosahedronGeometry(0.05, 1).scale(0.75, 1.25, 0.8), 0, y + 0.19, 0.0, white);
  p.add(new THREE.IcosahedronGeometry(0.03, 1).scale(0.85, 1, 0.9), 0, y + 0.13, 0.02, 0xd9d2c4);
  p.sphere(0.009, 0, y + 0.115, 0.042, 0x3a302c);
  for (const s of [-1, 1]) {
    p.sphere(0.009, s * 0.03, y + 0.2, 0.03, 0x1a1412);
    p.add(new THREE.IcosahedronGeometry(0.022, 0).scale(1.6, 0.6, 0.4), s * 0.065, y + 0.235, 0.0, white, 0, false, s * 0.5);
  }
  // les bois : le merrain monte en s'écartant, revient un peu vers l'intérieur ; andouillers vers l'avant et le haut
  for (const s of [-1, 1]) {
    const beam: number[][] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      beam.push([s * (0.025 + Math.sin(t * 2.2) * 0.14), y + 0.235 + t * 0.32, 0.005 + Math.sin(t * 3) * 0.03]);
    }
    curve(p, beam, 0.013, 0.004, (k) => (k > 0.7 ? tip : gold), 6);
    for (const [t, dx, dy, dz] of [[0.12, 0.01, 0.05, 0.06], [0.3, 0.035, 0.07, 0.05], [0.5, 0.05, 0.08, 0.03], [0.68, 0.025, 0.08, 0.035], [0.85, -0.03, 0.07, 0.03]]) {
      const k = Math.min(7, Math.floor(t * 8)), b = beam[k];
      curve(p, [b, [b[0] + s * dx * 0.5, b[1] + dy * 0.55, b[2] + dz * 0.5], [b[0] + s * dx, b[1] + dy, b[2] + dz]], 0.007, 0.002, (q) => (q > 0.5 ? tip : gold), 5);
    }
  }
}

/**
 * La pierre étoilée : le premier fer céleste ramassé après une pluie de météorites, un bloc de métal sombre et facetté, veiné
 * d'un bleu froid qui luit la nuit, posé dans une coupe de pierre sur son socle
 */
function starstone(p: Parts, age: number) {
  const y = plinth(p, age, 0.26), iron = 0x3c4150, dark = 0x2a2d38, vein = 0x6fa8ff;
  // la coupe : un anneau bas de pierres taillées
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    p.add(new THREE.DodecahedronGeometry(0.03, 0).scale(1.2, 0.7, 1), Math.cos(a) * 0.075, y + 0.015, Math.sin(a) * 0.075, 0x8d877d, a);
  }
  // le bloc, de biais, et deux éclats plus petits à ses pieds
  p.add(new THREE.OctahedronGeometry(0.07, 0).scale(1, 1.25, 0.85), 0, y + 0.1, 0, iron, 0.4, false, 0.25);
  p.add(new THREE.DodecahedronGeometry(0.045, 0), 0.03, y + 0.15, -0.01, dark, 1.1);
  for (const [x, z, r] of [[0.06, 0.03, 0.022], [-0.055, 0.035, 0.018]]) p.add(new THREE.OctahedronGeometry(r, 0), x, y + 0.03, z, iron, x * 20);
  // les veines bleues, qui luisent de leur propre couleur
  for (const [x, yy, z, ry, rz] of [[0.035, 0.1, 0.035, 0.6, 0.9], [-0.03, 0.13, 0.03, -0.5, -0.7], [0.0, 0.07, 0.05, 0.1, 0.2]])
    p.box(0.05, 0.006, 0.006, x, y + yy, z, vein, ry, 'neon', rz);
}

// ---------- Les trophées des Mahina (la bible, section 10 : les expéditions remplacées) ----------

/** Le socle des Mahina : un bloc de basalte sur un lit de galets blancs ; une dalle de corail taillé dès l'âge 2 */
function ahu(p: Parts, age: number, w: number): number {
  if (age <= 1) {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; p.add(new THREE.IcosahedronGeometry(0.022, 0).scale(1, 0.5, 1), Math.cos(a) * w * 0.55, 0.008, Math.sin(a) * w * 0.5, 0xeae6dc); }
    p.add(new THREE.DodecahedronGeometry(w * 0.5, 0).scale(1, 0.22, 0.85), 0, 0.03, 0, 0x3a3c40);
    return 0.06;
  }
  return plinth(p, age, w);
}

/**
 * Le trophée du moa : son crâne au bec court, dressé sur la longue colonne de son cou, une cape de plumes brunes jetée sur le
 * socle, et devant, son œuf géant (plus gros qu'une tête d'homme) dans un anneau de fibre tressée
 */
function moaTrophy(p: Parts, age: number) {
  const y = ahu(p, age, 0.3), feather = [0x6e4a2c, 0x8e6640, 0x4e3420];
  // la cape de plumes : des rangs de longues plumes plates qui se chevauchent, liseré de fibre rouge en haut
  for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++)
    p.add(new THREE.IcosahedronGeometry(0.02, 1).scale(0.75, 0.08, 2.4), -0.105 + i * 0.03 + (r % 2) * 0.015, y + 0.003 + r * 0.002, 0.075 - r * 0.026, feather[(i + r) % 3], 0.15 * Math.sin(i * 3 + r));
  p.box(0.24, 0.006, 0.008, 0, y + 0.012, -0.03, 0xa83a28);
  // la colonne du cou : vertèbres empilées qui se courbent, le crâne au sommet
  const neck: number[][] = [];
  for (let k = 0; k <= 8; k++) { const t = k / 8; neck.push([-0.04, y + 0.02 + t * 0.28, -0.06 + Math.sin(t * 2.6) * 0.06]); }
  for (let k = 0; k < 8; k++) { const a = neck[k]; p.add(new THREE.CylinderGeometry(0.016 - k * 0.0008, 0.018 - k * 0.0008, 0.026, 6), a[0], a[1] + 0.017, a[2], BONE); }
  const top = neck[8];
  p.add(new THREE.IcosahedronGeometry(0.03, 1).scale(0.85, 0.75, 1.1), top[0], top[1] + 0.02, top[2] + 0.01, BONE);
  p.add(new THREE.ConeGeometry(0.016, 0.05, 5).rotateX(Math.PI / 2).scale(1, 0.6, 1), top[0], top[1] + 0.012, top[2] + 0.055, 0xcdb88c);
  for (const s of [-1, 1]) p.sphere(0.008, top[0] + s * 0.02, top[1] + 0.026, top[2] + 0.02, 0x3a3028);
  // l'œuf, couché dans son anneau tressé
  p.add(new THREE.TorusGeometry(0.04, 0.009, 5, 12).rotateX(Math.PI / 2), 0.07, y + 0.012, 0.04, 0xb89a62);
  p.add(new THREE.IcosahedronGeometry(0.05, 2).scale(0.82, 0.8, 1.1), 0.07, y + 0.05, 0.04, 0xeee6d2, 0.5);
}

/**
 * Les serres du Pouākai : ses deux grandes pattes jaunes dressées, serres ouvertes et crochues comme des poignards, et
 * derrière elles ses deux plus grandes plumes d'aile en éventail, barrées de clair ; le crâne au bec crochu à leur pied
 */
function pouakaiTrophy(p: Parts, age: number) {
  const y = ahu(p, age, 0.32), yellow = 0xd8b040, claw = 0x1c1814;
  // l'éventail des grandes plumes, derrière
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.32, len = 0.32 - Math.abs(i) * 0.03;
    p.add(new THREE.IcosahedronGeometry(1, 1).scale(0.028, len / 2, 0.006).translate(0, len / 2, 0), Math.sin(a) * 0.02, y + 0.02, -0.08, i % 2 ? 0x2e2018 : 0x4a3424, 0, false, -a);
    p.add(new THREE.BoxGeometry(0.05, 0.008, 0.008).translate(0, len * 0.6, 0), Math.sin(a) * 0.02, y + 0.02, -0.074, 0xd8ccb4, 0, false, -a);
  }
  // les deux pattes, la jambe emplumée en bas, le tarse jaune, les serres qui s'ouvrent vers le haut et vers l'avant
  for (const s of [-1, 1]) {
    const x = s * 0.06, base = [x, y + 0.01, 0.0];
    p.add(new THREE.IcosahedronGeometry(0.035, 0).scale(1, 0.8, 1), x, y + 0.02, -0.01, 0x2e2018);
    const top = [x + s * 0.02, y + 0.17, 0.02];
    tube(p, base, top, 0.014, 0.012, yellow, 6);
    for (const [a, up] of [[-0.6, 0.06], [0, 0.07], [0.6, 0.06], [Math.PI, 0.05]]) {
      const tip = [top[0] + Math.sin(a) * 0.05, top[1] + up, top[2] + Math.cos(a) * 0.05];
      curve(p, [top, [top[0] + Math.sin(a) * 0.03, top[1] + up * 0.4, top[2] + Math.cos(a) * 0.03], tip], 0.008, 0.006, () => yellow, 4);
      curve(p, [tip, [tip[0] + Math.sin(a) * 0.012, tip[1] + 0.02, tip[2] + Math.cos(a) * 0.012], [tip[0] + Math.sin(a) * 0.004, tip[1] + 0.034, tip[2] + Math.cos(a) * 0.004]], 0.006, 0.0015, () => claw, 4);
    }
  }
  // le crâne au bec crochu, couché devant
  p.add(new THREE.IcosahedronGeometry(0.035, 1).scale(0.9, 0.8, 1.1), 0.0, y + 0.03, 0.1, BONE);
  curve(p, [[0, y + 0.035, 0.13], [0, y + 0.03, 0.17], [0, y + 0.01, 0.185]], 0.014, 0.003, (k) => (k > 0.6 ? 0x3a3028 : 0xe2b848), 5);
}

/**
 * La raie géante prise (refaite le 12 déc. 2026 : l'ancien dard sur sa dalle ne se voyait pas) : sa grande peau séchée,
 * tendue à plat sur un haut chevalet de perches en A liées de fibre rouge, le dos sombre tacheté de clair bien face à la vue,
 * la queue qui pend ; à côté, son dard dentelé dressé au sommet d'un poteau sculpté. Plus haute et plus large que les autres
 * trophées : on la voit du premier coup d'œil, à l'entrée de la place (`MAHINA_SLOTS`)
 */
function rayTrophy(p: Parts, age: number) {
  const y = ahu(p, age, 0.36), pole = 0xd8c08a, lash = 0xb8302a, skin = 0x2e3a48, rim = 0xe8e2d4, spot = 0xd8e0e4, carved = 0x6b4a32;
  // la peau penche en arrière, comme sur un chevalet : on la voit de côté comme d'en haut. `lean` couche une pièce posée
  // dans le plan de la peau (x, hauteur sur la peau, épaisseur) autour de son milieu
  const W = 0.27, cy = y + 0.33, tilt = 0.5, ct = Math.cos(tilt), st0 = Math.sin(tilt);
  const lean = (g: THREE.BufferGeometry, x: number, v: number, d: number) => g.translate(x, v, d).rotateX(-tilt);
  const at = (v: number): [number, number] => [cy + v * ct, -v * st0];
  // le chevalet : de chaque côté une perche devant et une derrière, liées en haut ; la traverse du haut, celle du bas
  const [ty, tz] = at(0.21), [by, bz] = at(-0.17);
  for (const s of [-1, 1]) {
    tube(p, [s * W, y, bz + 0.05], [s * (W - 0.04), ty + 0.02, tz], 0.008, 0.007, pole, 5);
    tube(p, [s * W, y, tz - 0.12], [s * (W - 0.04), ty + 0.02, tz], 0.008, 0.007, pole, 5);
    p.box(0.022, 0.014, 0.022, s * (W - 0.04), ty + 0.005, tz, lash);
  }
  tube(p, [-W + 0.02, ty + 0.01, tz], [W - 0.02, ty + 0.01, tz], 0.007, 0.007, pole, 5);
  tube(p, [-W + 0.01, by, bz + 0.012], [W - 0.01, by, bz + 0.012], 0.006, 0.006, pole, 5);
  // la peau : le losange aux ailes pointues, son liseré de ventre clair, tendu entre les perches par des liens rouges
  const sh = new THREE.Shape(), wing = (sx: number) => [[sx * 0.24, 0.02], [sx * 0.08, -0.09]];
  sh.moveTo(0, 0.2);
  for (const [x, z] of [[0.08, 0.13], ...wing(1), [0, -0.16], ...wing(-1).reverse(), [-0.08, 0.13]]) sh.lineTo(x, z);
  sh.lineTo(0, 0.2);
  const back = new THREE.ShapeGeometry(sh);
  p.add(lean(back.clone().scale(1.08, 1.08, 1), 0, 0, -0.006), 0, cy, 0, rim);
  p.add(lean(back, 0, 0, 0), 0, cy, 0, skin);
  for (let i = 0; i < 18; i++) {
    const x = Math.sin(i * 2.4) * 0.15 * ((i % 5) / 5 + 0.2), v = Math.cos(i * 1.7) * 0.1 * ((i % 4) / 4 + 0.2);
    p.add(lean(new THREE.CircleGeometry(0.008 + (i % 3) * 0.003, 6), x, v, 0.002), 0, cy, 0, spot);
  }
  // les deux lobes de la tête, et la queue qui pend du bas de la peau jusqu'au sol
  for (const s of [-1, 1]) p.add(lean(new THREE.CircleGeometry(0.014, 5), s * 0.02, 0.205, 0.001), 0, cy, 0, skin);
  const [qy, qz] = at(-0.16);
  tube(p, [0, qy, qz], [0.03, y + 0.02, qz + 0.1], 0.007, 0.002, skin, 4);
  // les liens rouges aux quatre pointes
  for (const [x, v] of [[-0.23, 0.02], [0.23, 0.02], [0, 0.2], [0, -0.15]] as [number, number][]) p.add(lean(new THREE.BoxGeometry(0.014, 0.014, 0.012), x, v, 0.002), 0, cy, 0, lash);
  // le dard : au sommet d'un poteau sculpté à côté du chevalet, dentelé, liés de fibre rouge
  const px = W + 0.1, ph = 0.36;
  p.cyl(0.016, 0.019, ph, 6, px, y, 0.04, carved);
  for (let k = 1; k < 4; k++) p.cyl(0.02, 0.02, 0.014, 6, px, y + ph * (k / 4.2), 0.04, 0x4a3324);
  p.cyl(0.022, 0.022, 0.02, 6, px, y + ph, 0.04, lash);
  const st = new THREE.Shape();
  st.moveTo(-0.012, 0); st.lineTo(0, 0.2); st.lineTo(0.012, 0); st.lineTo(-0.012, 0);
  p.add(new THREE.ExtrudeGeometry(st, { depth: 0.006, bevelEnabled: false }).translate(0, 0, -0.003), px, y + ph + 0.02, 0.04, IVORY_TIP);
  for (let k = 1; k < 7; k++) for (const s of [-1, 1]) p.add(new THREE.ConeGeometry(0.003, 0.01, 3).rotateZ(Math.PI + s * 0.5), px + s * (0.012 * (1 - k / 7) + 0.003), y + ph + 0.02 + (k / 7) * 0.2, 0.04, BONE);
  // des coquillages au pied
  for (const [x, z, c] of [[0.12, 0.11, 0xe8dcd4], [-0.14, 0.1, 0xf0c8b0], [0.02, 0.13, 0xbcd8d8]] as number[][]) p.add(new THREE.SphereGeometry(0.018, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), x, y, z, c, x * 9);
}

const DRAW: Record<TrophyId, (p: Parts, age: number) => void> = { mammoth, kraken, megalodon, dragon, hellking, stag, starstone };
/** Dans une partie mahina, trois trophées changent avec leurs expéditions : le moa, le Pouākai et la raie géante */
const DRAW_MAHINA: Partial<Record<TrophyId, (p: Parts, age: number) => void>> = { mammoth: moaTrophy, dragon: pouakaiTrophy, stag: rayTrophy };

/** Ajoute à `p` le trophée de ce monstre, posé en (0, 0, 0), sa face (sa plaque) vers +z, pour une place de cet âge */
export function trophyParts(p: Parts, id: TrophyId, age: number) { ((currentCiv() === 'polynesiens' && DRAW_MAHINA[id]) || DRAW[id])(p, Math.max(0, Math.min(5, age))); }

/**
 * Les trophées posés sur la grande place : on les refait seulement quand la place change (déplacée, d'un autre âge, le terrain
 * dessous) ou qu'un trophée s'ajoute
 */
export class Trophies {
  group = new THREE.Group();
  private key = '';
  /** chaque trophée posé : son maillage, sa hauteur de repos et la sienne (la mise en scène de son arrivée le fait monter de terre) */
  private placed = new Map<TrophyId, { m: THREE.Mesh; y: number; h: number; wx: number; wz: number }>();
  /** décalage en hauteur de chaque trophée (négatif : encore sous terre), gardé si la place se refait */
  private offs = new Map<TrophyId, number>();
  constructor(private world: World) {}

  /** Décale ce trophée en hauteur (0 : à sa place) */
  lift(id: TrophyId, dy: number) {
    if (dy) this.offs.set(id, dy); else this.offs.delete(id);
    const t = this.placed.get(id);
    if (t) t.m.position.y = t.y + dy;
  }

  /** Où est ce trophée dans le monde (son pied) et sa hauteur ; null s'il n'est pas posé */
  where(id: TrophyId): { x: number; y: number; z: number; h: number } | null {
    const t = this.placed.get(id);
    if (!t) return null;
    return { x: t.wx, y: t.y, z: t.wz, h: t.h };
  }

  sync(plaza: Building | null, ids: readonly TrophyId[]) {
    const w = this.world, s = plaza ? sizeOf(plaza) : 0;
    const hs: number[] = [];
    if (plaza) for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) hs.push(w.h(plaza.x + i, plaza.z + j));
    const key = plaza && ids.length ? `${currentCiv()}|${plaza.id}|${plaza.x},${plaza.z}|${plaza.rot}|${plaza.age}|${ids.join(',')}|${hs.map((h) => h.toFixed(3)).join(',')}` : '';
    if (key === this.key) return;
    this.key = key;
    this.clear();
    if (!plaza || !ids.length) return;
    // la hauteur de la place, comme la pose la vue des bâtiments : elle épouse une pente, sinon elle se pose à mi-hauteur
    hs.sort((a, b) => a - b);
    const lo = hs[0], mid = hs.length >> 1, median = hs.length % 2 ? hs[mid] : (hs[mid - 1] + hs[mid]) / 2;
    const draped = hs[hs.length - 1] - lo > 0.03, base = Math.max(lo, median - 0.08);
    const cx = plaza.x + s / 2, cz = plaza.z + s / 2, ry = (plaza.rot * Math.PI) / 2;
    this.group.position.set(cx, 0, cz);
    this.group.rotation.y = ry;
    for (const id of ids) {
      const [x, z] = trophySlot(id, plaza.age), p = new Parts();
      trophyParts(p, id, plaza.age);
      const { body, glow } = p.build();
      const m = new THREE.Mesh(body, mats.body);
      m.castShadow = m.receiveShadow = true;
      // (x, z) dans le repère de la place, tournée comme elle
      const wx = cx + x * Math.cos(ry) + z * Math.sin(ry), wz = cz - x * Math.sin(ry) + z * Math.cos(ry);
      const y = (draped ? w.surfaceAt(wx, wz) : base) + 0.01;
      body.computeBoundingBox();
      this.placed.set(id, { m, y, h: body.boundingBox ? body.boundingBox.max.y : 1, wx, wz });
      m.position.set(x, y + (this.offs.get(id) ?? 0), z);
      // tous tournés du même côté, vers la vue d'ensemble (la caméra regarde le village depuis ce côté-là) : on voit la dent
      // de face, et non sa tranche
      m.rotation.y = VIEW_YAW - ry;
      if (glow) { const g = new THREE.Mesh(glow, mats.glow); m.add(g); }
      this.group.add(m);
    }
  }

  private clear() {
    this.placed.clear();
    for (const o of [...this.group.children]) {
      this.group.remove(o);
      o.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); });
    }
  }
}
