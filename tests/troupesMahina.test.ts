import { describe, it, expect, afterEach } from 'vitest';
import '../src/i18n/data';
import '../src/i18n/en';
import { setCiv } from '../src/civ';
import { TROOPS, troopForm, troopLabel, SLING } from '../src/sim/army';
import { setLang } from '../src/i18n';

/** Les noms des troupes d'une partie mahina (bible `docs/civ-polynesiens.md`, section 10) : frondeurs et guerriers */
describe('les troupes des Mahina', () => {
  afterEach(() => { setCiv('europe'); setLang('fr'); });

  it('le frondeur et le guerrier remplacent l’archer et le chevalier, en français et en anglais', () => {
    setCiv('polynesiens');
    expect(TROOPS.archer.plural).toBe('Frondeurs');
    expect(TROOPS.knight.name).toBe('Guerrier');
    expect(troopForm('archer', 1).plural).toBe('Frondeurs');
    expect(TROOPS.knight.desc).not.toContain(';');
    setLang('en');
    expect(TROOPS.archer.plural).toBe('Slingers');
    expect(TROOPS.knight.plural).toBe('Warriors');
  });

  it('les Européens gardent leurs noms, et les formes des âges suivants restent communes', () => {
    expect(TROOPS.archer.plural).toBe('Archers');
    expect(TROOPS.knight.plural).toBe('Chevaliers');
    setCiv('polynesiens');
    expect(troopForm('archer', 3).name).toBe('Tirailleur');
    expect(troopLabel('archer', 3)).toBe('Tirailleur (ex-frondeur)');
    expect(TROOPS.soldier.name).toBe('Soldat');
  });

  it('le frondeur a une pierre pour picto, pas l’arc de l’archer', () => {
    expect(troopForm('archer', 1).icon).toBe('🏹');
    setCiv('polynesiens');
    expect(troopForm('archer', 1).icon).toBe(SLING);
    expect(troopForm('archer', 2).icon).toBe(SLING);
    expect(troopForm('archer', 3).icon).not.toBe(SLING);
  });
});
