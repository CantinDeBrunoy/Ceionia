import type { KindId } from '../build/catalog';

/**
 * Vague 5 des Mahina (modèles : `render/models/mahina/maquette/`) : les services et les maisons du chef. L'enclos des bêtes,
 * la maison du chef, les guetteurs, le poste des gardes, la maison des explorateurs et le lieu du conseil. Une case vide :
 * le nom européen reste. La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  pen: [0, 1, 2], manor: [2, 3, 4, 5], fire: [0, 1, 2], police: [1, 2], explorers: [2, 3], senate: [1, 2, 4],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  manor: ['', '', 'Fare du chef', 'Maison du chef', '', ''],
  senate: ['', 'Maison du conseil', 'Fale fono', '', '', ''],
  fire: ['', 'Poste des vigies', '', '', '', ''],
  // (le parc des cochons du pā, puis la porcherie de la vague 10, plus une bergerie ni une étable : 12 déc. 2026)
  pen: ['', '', 'Parc aux cochons', 'Porcherie de la plantation', '', ''],
};
