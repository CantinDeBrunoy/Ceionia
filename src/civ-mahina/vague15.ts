import type { KindId } from '../build/catalog';

/**
 * Vague 15 des Mahina (modèles : `render/models/mahina/vague15.ts`) : le fare des ailes, terrain des deltaplanes, à la place de l'aérodrome
 * (retour de l'auteur du 12 déc. 2026). La sorte ne change pas (les sauvegardes non plus), seul le dessin dépend du peuple
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  aerodrome: [3, 4, 5],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  aerodrome: ['', '', '', 'Fare des ailes', 'Club des ailes', 'Envol de nacre'],
};
