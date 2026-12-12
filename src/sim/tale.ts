import type { World } from '../world/world';
import type { IsleKind, People } from '../world/archipelago';

/**
 * La sorte d'archipel de la partie en cours (`isles.kind`), pour les noms, les textes et les quelques règles de l'île des
 * pirates (docs/histoire-pirates-mahina.md) : posée au chargement et à chaque pas de la diplomatie (`setTale`). Dans une
 * partie de l'île des pirates, `orient` est l'île des Écumeurs (les pirates) et `asie` celle des Septi (le peuple ami) : on
 * aide les Septi, il n'y a qu'une voie, la guerre. C'est la carte, pas le peuple joué, qui choisit
 */
let tale: IsleKind | undefined;
export function setTale(w: Pick<World, 'isles'> | null) { tale = w?.isles?.kind; }
export const pirateTale = () => tale === 'pirates';
/** Les places des deux peuples dans une partie de l'île des pirates */
export const SEPTI: People = 'asie', REAVERS: People = 'orient';
