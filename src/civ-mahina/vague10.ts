import type { KindId } from '../build/catalog';

/**
 * Vague 10 des Mahina (modèles : `render/models/mahina/vague10.ts`) : « le commun qui jure ». Les sortes qui, recolorées,
 * restaient clairement européennes ont leur modèle propre : tout l'Industriel d'abord, puis la gare et les tours du
 * Futuriste, puis les restes des premiers âges. Une case vide : le nom européen reste. La traduction anglaise des noms va
 * dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  tavern: [3, 4, 5], barber: [1, 2, 3, 5], lab: [3, 5], lumber: [3], watchtower: [3, 5], wall: [3, 5], gate: [3, 5], fountain: [1, 2, 3],
  police: [3, 5], fire: [3, 5], stable: [1, 2, 3, 4, 5], barracks: [3], tradepost: [2, 3], pen: [3, 4, 5], mine: [3], brickworks: [3], baths: [3, 5],
  cemetery: [3], theater: [3, 5], senate: [3, 5], embassy: [2, 3], acropolis: [3, 4, 5], triumph: [4, 5], terminal: [4, 5],
  alpine: [3], statue: [3, 5], watertower: [3],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  // (dès l'âge 2, des noms qui disent ce que montrent les modèles, plus l'écurie, le haras et le centre équestre : 12 déc. 2026)
  stable: ['', 'Abri des chevaux', 'Cour des chevaux du pā', 'Écurie de la plantation', 'Ranch des paniolos', 'Manège de nacre'],
  fountain: ['', 'Source captée', 'Bassin du pā', '', '', ''],
  tradepost: ['', '', 'Place des échanges', 'Magasin de coprah', '', ''],
  embassy: ['', '', 'Maison des hôtes', '', '', ''],
  barber: ['', 'Abri du coiffeur', 'Terrasse du coiffeur', 'Boutique du coiffeur', '', 'Salon sous voile'],
  alpine: ['', '', '', 'Refuge de la vallée', '', ''],
  watertower: ['', '', '', 'Citerne du village', '', ''],
};
