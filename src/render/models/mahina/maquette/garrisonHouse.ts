import type { MahinaMaquettes } from '../maquette';
import { home } from '../houses/kit';
import { quarters4 } from '../houses/quarters4';
import { quarters5 } from '../houses/quarters5';

/**
 * La maison de la garnison des Mahina (1 × 1, âges 4 et 5) à la norme de détail (lot 12h, 24 déc. 2026). Douze variantes par âge,
 * six formes en deux couleurs, et deux petites scènes (`o.scene`) : `houses/quarters4.ts` et `houses/quarters5.ts`
 */
export const MODELS: MahinaMaquettes = { garrisonHouse: { size: 1, cap: 3200, ages: { 4: (p, K, _, o) => quarters4(home(p, K, o)), 5: (p, K, _, o) => quarters5(home(p, K, o)) } } };
