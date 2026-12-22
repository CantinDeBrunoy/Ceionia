import { describe, expect, it } from 'vitest';
import { i18nDicts, i18nMissing } from '../src/i18n';

/**
 * Les dictionnaires arrivent après le code (`src/i18n/load.ts`) : un texte passé à `tr` pendant l'import d'un module, et gardé
 * dans une constante, resterait en français dans toutes les langues. `tr` note chaque texte sans traduction : sans aucun
 * dictionnaire, tout texte demandé à l'import se retrouve dans cette liste
 */
const MODULES = import.meta.glob(['../src/**/*.ts', '!../src/main.ts', '!../src/i18n/en/**', '!../src/i18n/id/**']);

describe('aucun texte traduit avant les dictionnaires', () => {
  it('importer le jeu ne demande aucune traduction', async () => {
    const failed: string[] = [];
    for (const [p, load] of Object.entries(MODULES)) await load().catch(() => { failed.push(p); });
    expect(i18nDicts('en').size, 'un module importe un dictionnaire').toBe(0);
    expect(i18nMissing('en')).toEqual([]);
    // (les modules qui touchent la page dès l'import ne se vérifient pas ici : ils doivent rester rares)
    expect(failed).toEqual([]);
  });
});
