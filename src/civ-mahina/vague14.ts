import type { KindId } from '../build/catalog';

/**
 * Vague 14 des Mahina (modèles : `render/models/mahina/vague14.ts`) : deux décorations restées européennes, vues par l'auteur
 * le 12 déc. 2026 dans un village mahina, le dallage de marbre et les bancs de pierre. Le dallage devient un paepae de basalte
 * sur gravier de corail (et un plancher de bois à l'Industriel), les bancs des rondins et des planches posés sur des souches
 * ou des pierres. Tous les âges. La sorte ne change pas (les sauvegardes non plus), seul le dessin dépend du peuple. Une case
 * vide : le nom européen reste. La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  paving: [0, 1, 2, 3, 4, 5], bench: [0, 1, 2, 3, 4, 5],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  paving: ['', 'Paepae', 'Paepae', 'Plancher de bois', 'Dalles de basalte', 'Dalles de nacre'],
  bench: ['', 'Banc de planches', 'Banc sur pierres', 'Banc de bois', 'Banc de bois lamellé', 'Banc de nacre'],
};
