import { currentCiv } from '../civ';
import { MAHINA_FOLK_SKINS, MAHINA_HAIRS } from './civFolk';
import { hash2 } from '../core/rng';

/**
 * Les petits personnages figés des modèles (`person` de frame.ts, `figure` de models.ts) dans une partie mahina : teint et
 * cheveux des Mahina, et leur tenue de l'âge. Jusqu'au Médiéval, jambes et bras nus, pagne de tapa, buste nu ou drapé ;
 * à l'Industriel, chemise et sulu ; ensuite, chemise et sulu ou pantalon. `getModel` donne l'âge du modèle qu'il dessine
 * (`setFigureAge`). Les Européens et les peuples des îles ne passent pas par ici.
 */
let figAge = 1, figOn = true;
/** L'âge du modèle que dessine `getModel` ; `on` faux : un modèle des zones d'un allié, qui garde ses figurants à lui */
export function setFigureAge(age: number, on = true) { figAge = age; figOn = on; }

/** La tenue d'un figurant mahina */
export interface FigLook {
  skin: number; hair: number;
  /** le buste et les bras */
  torso: number; arm: number;
  /** les jambes (nues : la peau) */
  legs: number;
  /** pagne (court) ou sulu (long), ou rien */
  wrap: number | null; long: boolean;
  /** chignon, fleur à l'oreille */
  bun: boolean; flower: number | null;
}

const TAPAS = [0xe9dcc0, 0xdcc8a0, 0xe0c898, 0xb8583a, 0x7a3f22, 0x3a2a22];
const SULUS = [0x24466e, 0x5a4a3a, 0x4a4a52, 0x7a3f22];
const FLOWERS = [0xf6f2e6, 0xf2c84a, 0xd8503a];

const lum = (c: number) => (0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255;

/** La tenue mahina d'un figurant posé en (x, z), ou null hors d'une partie mahina */
export function mahinaLook(x: number, z: number, body: number, hair: number | undefined, legs: number | undefined): FigLook | null {
  if (!figOn || currentCiv() !== 'polynesiens') return null;
  const i = Math.round(x * 53 + 700), j = Math.round(z * 47 + 700);
  const h = hash2(i, j, 61), h2 = hash2(i, j, 62), h3 = hash2(i, j, 63);
  const skin = MAHINA_FOLK_SKINS[Math.floor(h * MAHINA_FOLK_SKINS.length)];
  // des cheveux déjà sombres restent, les autres (blonds, gris, casquettes) deviennent noirs
  const hr = hair !== undefined && lum(hair) < 0.2 ? hair : MAHINA_HAIRS[Math.floor(h2 * MAHINA_HAIRS.length)];
  const bun = h3 > 0.72, flower = h3 > 0.88 ? FLOWERS[Math.floor(h * 3)] : null;
  if (figAge <= 2) {
    // buste nu (la couleur du rôle passe au pagne) ou drapé de tapa
    const bare = h2 < 0.5;
    return { skin, hair: hr, torso: bare ? skin : body, arm: skin, legs: skin, wrap: bare ? body : TAPAS[Math.floor(h3 * TAPAS.length)], long: false, bun, flower };
  }
  const sulu = figAge === 3 || h3 < 0.5;
  return { skin, hair: hr, torso: body, arm: body, legs: sulu ? skin : legs ?? 0x3c3c48, wrap: sulu ? SULUS[Math.floor(h2 * SULUS.length)] : null, long: true, bun, flower };
}

/** Le chapeau d'un figurant mahina : pāpale tressé, coiffe de plumes, casque à crête (mahiole), ou celui du modèle (`keep` : le casque de chantier des derniers âges, ou pas de chapeau) */
export type MahinaHat = 'papale' | 'plumes' | 'mahiole' | 'keep';
export function mahinaHatOf(hat: string | undefined): MahinaHat {
  if (hat === 'top' || hat === 'cap' || hat === 'brim') return 'papale';
  if (hat === 'cone') return 'plumes';
  if (hat === 'helmet' && figAge <= 2) return 'mahiole';
  return 'keep';
}
/**
 * Pour tous les autres figurants des modèles (foules des gradins, acteurs, baigneurs, cochers…), dessinés par leurs propres
 * aides : chaque teint européen devient un teint mahina, et jusqu'au Médiéval le pantalon gris foncé devient un pareu de
 * tapa brun. Rien d'autre ne porte ces couleurs exactes dans les modèles
 */
const SWAP_SKINS: [number, number][] = [
  [0xe8b894, 0xa8744e], [0xf0c8a4, 0xc08a62], [0xc89870, 0x9a6a44], [0xa87850, 0x8a5a3a],
  [0xf6d6bc, 0xcc966e], [0xf0c8a8, 0xb47e58], [0xdeaa86, 0x9a6a44],
];
const SWAPS = [0, 1, 2, 3, 4, 5].map((age) => new Map<number, number>(age <= 2 ? [...SWAP_SKINS, [0x3c3c48, 0x7a3f22]] : SWAP_SKINS));
/** L'échange des teints d'un modèle de l'âge `age`, ou null hors d'une partie mahina (ou pour un modèle d'allié) */
export function skinSwapOf(age: number, on: boolean): Map<number, number> | null {
  return on && currentCiv() === 'polynesiens' ? SWAPS[Math.max(0, Math.min(5, age))] : null;
}
export const PAPALE = 0xd8c08a, PAPALE_BAND = 0x7a3f22, FEATHER_R = 0xc83a2a, FEATHER_Y = 0xf2c23a;
