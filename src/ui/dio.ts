import { currentCiv } from '../civ';

/**
 * Missions dessinées en diorama (`public/expeditions/dio-{id}.webp`, îlot isométrique sur fond transparent) : l'îlot est posé
 * à cheval sur le bord gauche de la carte. Toutes les missions en ont un ; une mission ajoutée sans diorama garde l'image
 * dans son cadre
 */
export const MISSION_DIO = new Set([
  'herd', 'berries', 'flint', 'honey', 'mammoth', 'seeds', 'horses', 'fishing', 'springs', 'pugilat', 'kraken', 'portal',
  'megalodon', 'mine', 'wolf', 'fair', 'brewer', 'dragon', 'caravel', 'spice', 'railway', 'coal', 'motorcar', 'flight', 'oil',
  'galleon', 'summit', 'reef', 'stars', 'games', 'trawl', 'seafarm', 'rocket', 'moon', 'colony', 'allywar', 'envoys', 'truce',
  'obsidian', 'ascent', 'eruption', 'stag', 'isleFair', 'isleRebuild', 'isleSmiths', 'isleRegatta', 'isleSpy', 'isleDefector',
  'isleSabotage', 'isleSeeds',
]);
/**
 * Les missions dont les Mahina ont leur propre diorama (`dio-{id}-mahina.webp`) : les cinq expéditions remplacées (bible
 * `docs/civ-polynesiens.md`, section 10). Les autres gardent celui des Européens
 */
export const MAHINA_DIO = new Set(['mammoth', 'dragon', 'stag', 'wolf', 'caravel']);

/** Le diorama d'une mission pour le peuple joué */
export function dioSrc(id: string): string {
  return currentCiv() === 'polynesiens' && MAHINA_DIO.has(id) ? `./expeditions/dio-${id}-mahina.webp` : `./expeditions/dio-${id}.webp`;
}

/** Repli d'une balise `<img>` : si le diorama du peuple manque, celui des Européens */
export function dioFallback(id: string): string {
  const eu = `./expeditions/dio-${id}.webp`;
  return dioSrc(id) === eu ? '' : ` onerror="this.onerror=null;this.src='${eu}'"`;
}
