import { currentCiv } from '../civ';
import { pirateTale } from '../sim/tale';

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
 * `docs/civ-polynesiens.md`, section 10), puis les 34 du 12 déc. 2026. Les autres (les jongleurs, la paix, les visites des
 * îles) gardent celui des Européens
 */
export const MAHINA_DIO = new Set([
  'mammoth', 'dragon', 'stag', 'wolf', 'caravel',
  'allywar', 'ascent', 'berries', 'brewer', 'coal', 'colony', 'eruption', 'fishing', 'flight', 'flint', 'galleon', 'games',
  'herd', 'honey', 'horses', 'kraken', 'megalodon', 'mine', 'moon', 'motorcar', 'obsidian', 'oil', 'portal', 'pugilat',
  'railway', 'reef', 'rocket', 'seafarm', 'seeds', 'spice', 'springs', 'stars', 'summit', 'trawl',
]);

/**
 * Les visites dont la carte pirate a son propre diorama (`dio-{id}-pirates.webp`) : la fête des perles, les maîtres plongeurs,
 * la crique espionnée, les plants repris (retour de l'auteur, 12 déc. 2026). Les quatre fichiers sont là : pas de repli
 */
export const PIRATE_DIO = new Set(['isleFair', 'isleSmiths', 'isleSpy', 'isleSeeds']);

/** Le diorama d'une mission pour le peuple joué (la carte pirate d'abord) */
export function dioSrc(id: string): string {
  if (pirateTale() && PIRATE_DIO.has(id)) return `./expeditions/dio-${id}-pirates.webp`;
  return currentCiv() === 'polynesiens' && MAHINA_DIO.has(id) ? `./expeditions/dio-${id}-mahina.webp` : `./expeditions/dio-${id}.webp`;
}

/** Repli d'une balise `<img>` : si le diorama mahina manque, celui des Européens (ceux de la carte pirate n'en ont pas besoin) */
export function dioFallback(id: string): string {
  if (pirateTale() && PIRATE_DIO.has(id)) return '';
  const eu = `./expeditions/dio-${id}.webp`;
  return dioSrc(id) === eu ? '' : ` onerror="this.onerror=null;this.src='${eu}'"`;
}
