import type { MahinaMaquettes } from '../maquette';
import { home } from '../houses/kit';
import { coral } from '../houses/coral';
import { lagoons } from '../houses/lagoons';
import { marae } from '../houses/marae';
import { reef } from '../houses/reef';
import { shores } from '../houses/shores';
import { voyages } from '../houses/voyages';

/**
 * La maison des Mahina (1 × 1) à la norme de détail (lot 12h, 24 déc. 2026). Un fichier par âge dans `mahina/houses/`, les pièces
 * communes dans `houses/kit.ts`. Six formes par âge, simples neuf fois sur dix, et deux petites scènes (`o.scene`)
 */
export const MODELS: MahinaMaquettes = { house: { size: 1, cap: 3200, ages: { 0: (p, K, _, o) => shores(home(p, K, o)), 1: (p, K, _, o) => marae(home(p, K, o)), 2: (p, K, _, o) => voyages(home(p, K, o)), 3: (p, K, _, o) => coral(home(p, K, o)), 4: (p, K, _, o) => lagoons(home(p, K, o)), 5: (p, K, _, o) => reef(home(p, K, o)) } } };
