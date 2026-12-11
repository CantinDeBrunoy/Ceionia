import type { KindId } from '../build/catalog';

/**
 * Vague 3 des Mahina (modèles : `render/models/mahina/vague3.ts`) : les passages d'âge et les monuments. Lieux de soins,
 * écoles, résidence du grand chef devenue musée, râperie de coco devenue huilerie. Une case vide : le nom européen reste.
 * La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  health: [0, 1, 2, 3, 5], school: [0, 1, 2, 3, 4, 5], landmark: [2, 3, 4, 5], mill: [2, 3],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  health: ['', 'Fare des remèdes', 'Maison des soins', '', '', ''],
  school: ['', 'École des navigateurs', 'Maison du savoir', '', '', ''],
  // (le musée garde son nom au Futuriste : il n'y a pas de château chez les Mahina)
  landmark: ['', '', 'Résidence du grand chef', 'Palais du roi', 'Musée des voyages', 'Musée des voyages'],
  mill: ['', '', 'Râperie de coco', 'Huilerie de coprah', '', ''],
};
