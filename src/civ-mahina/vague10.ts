import type { KindId } from '../build/catalog';

/**
 * Vague 10 des Mahina (modèles : `render/models/mahina/vague10.ts`) : « le commun qui jure ». Les sortes qui, recolorées,
 * restaient clairement européennes ont leur modèle propre : tout l'Industriel d'abord, puis la gare et les tours du
 * Futuriste, puis les restes des premiers âges. Une case vide : le nom européen reste. La traduction anglaise des noms va
 * dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  tavern: [3], barber: [3], lab: [3], lumber: [3], watchtower: [3], wall: [3], gate: [3], fountain: [3],
  police: [3], fire: [3], stable: [3], barracks: [3], tradepost: [3], pen: [3], mine: [3], brickworks: [3], baths: [3],
  cemetery: [3], theater: [3], senate: [3], embassy: [3], acropolis: [3, 4, 5], triumph: [4, 5],
};

export const NAMES: Partial<Record<KindId, string[]>> = {};
