import type { KindId } from './build/catalog';

/**
 * Le peuple joué (voir `docs/civ-polynesiens.md`) : l'Europe de toujours, ou les Mahina (`polynesiens`), la première
 * civilisation jouable en plus d'elle. Seuls les dessins, les noms et l'ambiance changent : les règles du jeu restent les
 * mêmes. Le peuple se choisit au lancement d'une partie et ne change plus (`World.civ`, sauvé ; absent : l'Europe)
 */
export type Civ = 'europe' | 'polynesiens';
export const CIVS: readonly Civ[] = ['europe', 'polynesiens'];

/** Le nom affiché d'un peuple */
export const CIV_NAME: Record<Civ, string> = { europe: 'Europe', polynesiens: 'Les Mahina' };

/**
 * Le choix du peuple s'ouvre à tous dans la fenêtre de la nouvelle partie quand les vagues 1 à 3 des Mahina sont faites
 * (décision de l'auteur, 11 déc. 2026). D'ici là, il n'existe qu'au bac à sable
 */
export const CIV_OPEN = false;

/** Relit le peuple d'une sauvegarde (absent ou inconnu : l'Europe) */
export const readCiv = (v: unknown): Civ => (CIVS.includes(v as Civ) ? (v as Civ) : 'europe');

/**
 * Le peuple de la partie en cours, posé par `Game` au chargement (comme l'allié des modèles). Les modèles, les noms des âges
 * et ceux des bâtiments le lisent
 */
let civ: Civ = 'europe';
export const currentCiv = () => civ;
export function setCiv(c: Civ) { civ = c; }

/**
 * Les âges des Mahina : leur nom et leur phrase, à la place de ceux de l'Europe dans une partie mahina (décision de
 * l'auteur, 11 déc. 2026 : « le nom mahina », seul). Ailleurs (conditions, tutoriel, mesure), l'âge reste son index.
 * Localisés dans `i18n/data.ts`
 */
export const MAHINA_AGES: { name: string; tagline: string }[] = [
  { name: 'Les Premiers Rivages', tagline: 'Pirogues et fare de palmes' },
  { name: 'Le Temps des Chefferies', tagline: 'Paepae, marae et tarodières' },
  { name: 'L’Âge des Grands Voyages', tagline: 'Pirogues doubles, grands voyages et pā' },
  { name: 'L’Âge de la Vapeur', tagline: 'Corail, coprah et vapeurs' },
  { name: 'Le Temps des Lagons', tagline: 'Grands toits de bois, béton et lagons' },
  { name: 'Les Cités-Récifs', tagline: 'Cités-récifs, nacre et voiles solaires' },
];

/**
 * Les noms des bâtiments des Mahina, par âge, pour les sortes qui en changent (une case vide : le nom européen reste).
 * Chaque vague ajoute ceux de ses bâtiments (la bible, section 5) : un nom mahina sur un modèle encore européen tromperait.
 * Localisés dans `i18n/data.ts`
 */
export const MAHINA_NAMES: Partial<Record<KindId, string[]>> = {
  // vague 1
  house: ['Fare de palmes', 'Fare sur paepae', 'Fare pote’e', 'Maison de corail', 'Résidence à grand toit', 'Tour-récif'],
  gather: ['', 'Place des danses', 'Grande place des fêtes', 'Marché couvert', '', ''],
  lumber: ['', 'Coupe des cocotiers', '', '', '', ''],
  quarry: ['', 'Taille du basalte', 'Carrière de corail', '', '', ''],
};

/**
 * Les paires sorte × âge que les Mahina ont déjà dessinées (`models/civ-polynesiens.ts`). Les autres prennent le modèle
 * européen à la palette du peuple (`MAHINA_TINT`). Sert à l'aiguillage, au test de couverture et à la planche
 */
export const CIV_DONE: Record<Exclude<Civ, 'europe'>, Partial<Record<KindId, number[]>>> = {
  polynesiens: {
    // vague 1
    house: [0, 1, 2, 3, 4, 5], gather: [0, 1, 2, 3, 4, 5], lumber: [0, 1, 2], quarry: [0, 1, 2],
  },
};

/** La paire a son modèle propre chez ce peuple */
export const civDone = (c: Civ, kind: KindId, age: number) => c !== 'europe' && !!CIV_DONE[c][kind]?.includes(age);
