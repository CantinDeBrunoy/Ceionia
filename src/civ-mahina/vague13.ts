import type { KindId } from '../build/catalog';

/**
 * Vague 13 des Mahina (modèles : `render/models/mahina/vague13.ts`) : le commun encore recoloré, redessiné (décision de
 * l'auteur du 11 déc. 2026). L'usine automobile et la raffinerie de l'Industriel au Futuriste, la concorde du Médiéval au
 * Futuriste, la mine du Médiéval, le port, le phare, les remparts et la tour de l'ambassade du Moderne, la caserne du
 * Futuriste, le refuge et le château d'eau du Moderne et du Futuriste, la statue du Moderne. Une case vide : le nom européen
 * reste. La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  carworks: [3, 4, 5], refinery: [3, 4, 5], concord: [2, 3, 4, 5], mine: [2], harbor: [4], lighthouse: [4], wall: [4], gate: [4],
  embassy: [4], barracks: [5], alpine: [4, 5], watertower: [4, 5], statue: [4],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  mine: ['', '', 'Grotte aux herminettes', '', '', ''],
  concord: ['', '', 'Cercle de la paix', '', '', ''],
  refinery: ['', '', '', '', '', 'Raffinerie d’algues'],
  alpine: ['', '', '', '', 'Station de la vallée', 'Station des crêtes'],
};
