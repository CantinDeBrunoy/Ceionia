import type { KindId } from '../build/catalog';

/**
 * Vague 4 des Mahina (modèles : `render/models/mahina/vague4.ts`, navires : `render/models/civShips.ts`) : la mer, le coin de
 * pêche, le port, le chantier des va'a, le feu de la passe et la halle aux poissons. Une case vide : le nom européen reste. La
 * traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  pier: [0, 1, 2, 3, 5], harbor: [1, 2, 3, 5], shipyard: [2, 3, 5], lighthouse: [2, 3, 5], fishmarket: [2, 3, 5],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  pier: ['', 'Ponton des pirogues', 'Parc à poissons', '', '', ''],
  harbor: ['', 'Mouillage des pirogues', 'Port des pirogues doubles', '', '', 'Port-récif'],
  shipyard: ['', '', 'Chantier des va’a', '', '', ''],
  lighthouse: ['', '', 'Feu de la passe', '', '', ''],
  fishmarket: ['', '', '', '', 'Marché du lagon', ''],
};
