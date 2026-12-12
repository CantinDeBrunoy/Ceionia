import { describe, it, expect, afterEach } from 'vitest';
import '../src/i18n/data';
import '../src/i18n/en';
import { setLang, tr } from '../src/i18n';
import { CIV_NAME } from '../src/civ';

/**
 * Notre peuple polynésien s'appelle les Mahina (bible `docs/civ-polynesiens.md`, section 5). « Les Septi » est un autre
 * peuple, ami, de l'histoire de l'île pirate : un renommage par malentendu a été défait le 12 déc. 2026 (section 11)
 */
describe('le nom des Mahina', () => {
  afterEach(() => setLang('fr'));

  it('le choix du peuple dit « Les Mahina », en français et en anglais', () => {
    expect(CIV_NAME.polynesiens).toBe('Les Mahina');
    expect(tr(CIV_NAME.polynesiens)).toBe('Les Mahina');
    setLang('en');
    expect(tr(CIV_NAME.polynesiens)).toBe('The Mahina');
  });

  it('aucun peuple jouable ne s’appelle les Septi (le peuple ami de l’île pirate)', () => {
    expect(Object.values(CIV_NAME).filter((n) => /Septi/.test(n))).toEqual([]);
  });
});
