import type { KindId } from '../build/catalog';

/**
 * Vague 6 des Mahina (modèles : `render/models/mahina/vague6.ts`) : les loisirs et la vie publique. Le théâtre, l'arène, les
 * thermes, la plateforme des chefs, le marché, le fare des conteurs, le cimetière et le monument de la victoire. Une case
 * vide : le nom européen reste. La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  theater: [1, 2, 4], arena: [1, 2], baths: [1, 2], acropolis: [1, 2], forum: [1, 2, 3], tavern: [2], cemetery: [0, 1], triumph: [2, 3],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  theater: ['', 'Place des chants', 'Maison des danses', '', '', ''],
  arena: ['', 'Terrain de lutte', 'Arène des champions', '', '', ''],
  baths: ['', 'Bassins d’eau douce', 'Bains de source', '', '', ''],
  acropolis: ['', 'Plateforme des chefs', 'Plateforme des chefs', 'Plateforme des chefs', 'Plateforme des chefs', 'Plateforme des chefs'],
  forum: ['', 'Marché du rivage', '', '', '', ''],
  // (l'Industriel : le fale du kava de la vague 10, plus une brasserie, 12 déc. 2026)
  tavern: ['', '', 'Fare des conteurs', 'Fale du kava', '', ''],
  triumph: ['', '', 'Trilithe de la victoire', '', '', ''],
  cemetery: ['', 'Paepae des ancêtres', '', '', '', ''],
};
