import { it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

/** Une langue qui ne se télécharge pas (page d'une version remplacée, réseau coupé) : le jeu garde celle d'avant */
vi.mock('../src/i18n/id', () => { throw new Error('404'); });

it('une langue absente est dite absente, et le français n’attend rien', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { loadLang } = await import('../src/i18n/load');
  expect(await loadLang('id')).toBe(false);
  expect(await loadLang('en')).toBe(true);
  expect(await loadLang('fr')).toBe(true);
  warn.mockRestore();
});

it('les mots des réglages choisis par une condition sont traduits dans les deux langues', () => {
  // (le contrôle des textes ne voit pas une clé donnée par une variable : « Aucune » manquait)
  for (const l of ['en', 'id']) {
    const dict = readFileSync(`src/i18n/${l}/menu.ts`, 'utf8');
    for (const k of ['Aucune', 'Fines', 'Moyennes', 'Grossières', 'Oui', 'Non']) expect(dict, `${l} ${k}`).toContain(`'${k}': `);
  }
});
