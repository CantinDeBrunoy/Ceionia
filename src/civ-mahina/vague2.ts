import type { KindId } from '../build/catalog';

/**
 * Vague 2 des Mahina (modèles : `render/models/mahina/maquette/`) : le lieu de culte, l'atelier, le champ et le point d'eau.
 * Une case vide : le nom européen reste. La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  temple: [1, 2, 3, 4, 5], workshop: [0, 1, 2, 3, 4, 5], farm: [0, 1, 2, 3], well: [0, 1, 2],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  temple: ['', 'Marae', 'Grand marae', 'Temple de corail', '', 'Dôme des étoiles'],
  workshop: ['Tailleur d’herminettes', 'Atelier de tapa', 'Atelier des sculpteurs', '', '', ''],
  farm: ['Jardin d’ignames', 'Champ de taro', 'Jardins en terrasses', 'Séchoir à coprah', '', ''],
  well: ['', 'Source captée', 'Citerne de pierre', '', '', ''],
};
