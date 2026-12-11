import type { KindId } from './build/catalog';

/**
 * Le peuple joué (voir `docs/civ-polynesiens.md`) : l'Europe de toujours, ou les Mahina (`polynesiens`), la première
 * civilisation jouable en plus d'elle. Seuls les dessins, les noms et l'ambiance changent : les règles du jeu restent les
 * mêmes. Le peuple se choisit au lancement d'une partie et ne change plus (`World.civ`, sauvé ; absent : l'Europe)
 */
export type Civ = 'europe' | 'polynesiens';
export const CIVS: readonly Civ[] = ['europe', 'polynesiens'];

/**
 * Le nom affiché d'un peuple et son origine, montrée entre parenthèses à côté : « Les Ceioniens (Europe) ». Dans les menus,
 * on ne dit pas « Europe » pour le peuple (décision de l'auteur, 11 déc. 2026). Le code garde `europe`
 */
export const CIV_NAME: Record<Civ, string> = { europe: 'Les Ceioniens', polynesiens: 'Les Mahina' };
export const CIV_ORIGIN: Record<Civ, string> = { europe: 'Europe', polynesiens: 'Polynésie' };

/**
 * Le choix du peuple s'ouvre à tous dans la fenêtre de la nouvelle partie quand les vagues 1 à 3 des Mahina sont faites
 * (décision de l'auteur, 11 déc. 2026). D'ici là, il n'existe qu'au bac à sable
 */
export const CIV_OPEN = false;

/** Le peuple d'une partie neuve : celui choisi, au bac à sable seulement tant que son choix n'est pas ouvert à tous */
export const peopleOf = (difficulty: string | undefined, civ: Civ): Civ => (difficulty === 'sandbox' || CIV_OPEN ? civ : 'europe');

/** clé du `localStorage` : '1' quand une partie mahina a été lancée ou rechargée sur ce navigateur (absente : jamais) */
const MAHINA_PLAYED_KEY = 'village-lowpoly:mahina-jouee';
/**
 * La pastille « Nouveau » du peuple des Mahina (sur son bouton et sur « Nouvelle partie ») : pour que les anciens joueurs
 * sachent où cliquer (demande de l'auteur, 11 déc. 2026). Elle s'en va dès qu'ils ont joué une partie mahina
 */
export function mahinaIsNew(): boolean { try { return localStorage.getItem(MAHINA_PLAYED_KEY) !== '1'; } catch { return false; } }
export function markMahinaPlayed() { try { localStorage.setItem(MAHINA_PLAYED_KEY, '1'); } catch { /* sans stockage */ } }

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

/** Les fichiers des vagues des Mahina (`src/civ-mahina/vagueN.ts`), chacun avec ses paires dessinées et ses noms */
type Wave = { DONE: Partial<Record<KindId, number[]>>; NAMES: Partial<Record<KindId, string[]>> };
const WAVES = Object.values(import.meta.glob<Wave>('./civ-mahina/vague*.ts', { eager: true }));

/**
 * Les noms des bâtiments des Mahina, par âge, pour les sortes qui en changent (une case vide : le nom européen reste).
 * Chaque vague ajoute ceux de ses bâtiments (la bible, section 5) dans son fichier : un nom mahina sur un modèle encore
 * européen tromperait. Localisés dans `i18n/data.ts`
 */
export const MAHINA_NAMES: Partial<Record<KindId, string[]>> = Object.assign({}, ...WAVES.map((w) => w.NAMES));

/**
 * Les paires sorte × âge que les Mahina ont déjà dessinées (`models/mahina/vagueN.ts`). Les autres prennent le modèle
 * européen à la palette du peuple (`civTint`). Sert à l'aiguillage, au test de couverture et à la planche. Deux vagues
 * peuvent dessiner la même sorte à des âges différents : leurs âges s'ajoutent
 */
export const CIV_DONE: Record<Exclude<Civ, 'europe'>, Partial<Record<KindId, number[]>>> = { polynesiens: {} };
for (const w of WAVES) for (const [k, ages] of Object.entries(w.DONE) as [KindId, number[]][]) {
  const d = CIV_DONE.polynesiens;
  d[k] = [...new Set([...(d[k] ?? []), ...ages])].sort((x, y) => x - y);
}

/** La paire a son modèle propre chez ce peuple */
export const civDone = (c: Civ, kind: KindId, age: number) => c !== 'europe' && !!CIV_DONE[c][kind]?.includes(age);
