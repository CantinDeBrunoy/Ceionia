import { tr } from '../i18n';
import { MIN_FLEET } from './fleet';

/**
 * La conque de la passe (l'île des pirates, retour n° 3 de l'auteur, 12 déc. 2026) : à la place de la bataille navale de la
 * passe, les Écumeurs fondent sur les pêcheurs septi, une conque sonne et l'on choisit comment les sauver. Une carte à choix
 * et un récit, sans bataille en temps réel. L'étape garde son id (`strait`) : les sauvegardes n'y voient rien.
 * - **la flotte** : il faut `MIN_FLEET` navires de guerre à flot ; presque sûr, et les Septi nous remercient en or ;
 * - **les pirogues des Septi** : sans navire ; risqué, mais réussi, les Septi se battront à nos côtés (`boons.allies`) ;
 * - **la fuite vers la côte** : toujours possible, les pêcheurs sont saufs, rien de plus.
 * Raté, on retente après le délai d'une défaite en mer (`seaLost`). Règles pures
 */

export type ConchPick = 'fleet' | 'canoes' | 'flee';
export const CONCH_PICKS: ConchPick[] = ['fleet', 'canoes', 'flee'];

/** Les chances de réussite de chaque choix */
export const CONCH_CHANCE: Record<ConchPick, number> = { fleet: 0.9, canoes: 0.55, flee: 1 };
/** L'or des Septi quand notre flotte sauve leurs pêcheurs */
export const CONCH_GOLD = 40;
/** Les alliés gagnés quand leurs pirogues l'emportent (`addBoon`, borné par `BOON_MAX`) : des guerriers septi de plus aux batailles */
export const CONCH_ALLIES = 2;

/** Pourquoi ce choix ne se prend pas (null : il se prend) */
export function conchWhy(pick: ConchPick, afloat: number): string | null {
  if (pick === 'fleet' && afloat < MIN_FLEET) return tr('il faut au moins {m} navires de guerre à flot ({n}/{m})', { m: MIN_FLEET, n: afloat });
  return null;
}

export interface ConchResult { won: boolean; gold: number; allies: number }

/** Le dénouement d'un choix ; `roll` : un tirage entre 0 et 1 */
export function playConch(pick: ConchPick, roll: number): ConchResult {
  const won = roll < CONCH_CHANCE[pick];
  return { won, gold: won && pick === 'fleet' ? CONCH_GOLD : 0, allies: won && pick === 'canoes' ? CONCH_ALLIES : 0 };
}

/** Le récit du dénouement : un titre et une phrase */
export function conchTale(pick: ConchPick, won: boolean): [string, string] {
  if (pick === 'fleet') return won
    ? [tr('Les pêcheurs sont saufs'), tr('Nos navires ont chassé les Écumeurs de la passe. Les Septi nous offrent {n} or.', { n: CONCH_GOLD })]
    : [tr('Les Écumeurs ont filé'), tr('Ils ont emmené deux pirogues avant l’arrivée de notre flotte. Elle reprendra la passe dans un jour.')];
  if (pick === 'canoes') return won
    ? [tr('Les Septi ont tenu'), tr('Leurs pirogues ont repoussé les Écumeurs. Leurs guerriers se battront à nos côtés.')]
    : [tr('Les pirogues ont reculé'), tr('Les Écumeurs étaient trop nombreux. Les Septi se refont et retenteront dans un jour.')];
  return [tr('Les pêcheurs sont à terre'), tr('Ils ont gagné la côte à temps, filets perdus. La passe est libre.')];
}
