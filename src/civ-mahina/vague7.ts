import type { KindId } from '../build/catalog';

/**
 * Vague 7 des Mahina (modèles : `render/models/mahina/vague7.ts`) : le futur et la défense. L'arcologie-récif, l'institut de
 * recherche, la ferme perlière, la gare centrale, les petites gares et la gare maglev, puis la tour de garde, la caserne, le
 * rempart et sa porte de l'Antiquité et des pā. Une case vide : le nom européen reste. La traduction anglaise des noms va dans
 * `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  arcology: [5], research: [5], offshore: [5], terminal: [3], station: [3, 4, 5], maglev: [5],
  watchtower: [1, 2], barracks: [1, 2], wall: [1, 2], gate: [1, 2],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  arcology: ['', '', '', '', '', 'Arcologie-récif'],
  wall: ['', '', 'Remblai du pā', '', '', ''],
  gate: ['', '', 'Porte du pā', '', '', ''],
};
