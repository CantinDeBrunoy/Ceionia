import type { KindId } from '../build/catalog';

/**
 * Vague 1 des Mahina (modèles : `render/models/mahina/maquette/`) : les paires sorte × âge dessinées et les noms des
 * bâtiments qui changent (une case vide : le nom européen reste). Chaque vague a son fichier `vagueN.ts` ici, sur ce
 * modèle : `src/civ.ts` les réunit tous, sans liste à tenir. La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  house: [0, 1, 2, 3, 4, 5], gather: [0, 1, 2, 3, 4, 5], lumber: [0, 1, 2], quarry: [0, 1, 2],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  house: ['Fare de palmes', 'Fare sur paepae', 'Maison du pā', 'Maison de corail', 'Résidence à grand toit', 'Tour-récif'],
  gather: ['', 'Place des danses', 'Grande place des fêtes', 'Marché couvert', '', ''],
  lumber: ['', 'Coupe des cocotiers', 'Chantier des pirogues', '', '', ''],
  quarry: ['', 'Taille du basalte', 'Carrière de corail', '', '', ''],
};
