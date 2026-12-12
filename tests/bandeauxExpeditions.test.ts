import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { expBanner } from '../src/ui/expBanner';

/** Les bandeaux des fenêtres des expéditions : celui de chaque âge, aux couleurs du peuple joué (style validé le 12 déc. 2026) */
describe('le bandeau des expéditions', () => {
  it('un bandeau par âge et par peuple, et le fichier existe', () => {
    for (let age = 0; age <= 5; age++) {
      expect(expBanner(age, 'europe')).toBe(`./expeditions/banniere-${age}.webp`);
      expect(expBanner(age, 'polynesiens')).toBe(`./expeditions/banniere-mahina-${age}.webp`);
      for (const civ of ['europe', 'polynesiens'] as const) expect(existsSync(`public/${expBanner(age, civ).slice(2)}`), `${civ} ${age}`).toBe(true);
    }
  });

  it('un âge hors des bornes prend le plus proche', () => {
    expect(expBanner(-1, 'europe')).toBe('./expeditions/banniere-0.webp');
    expect(expBanner(9, 'polynesiens')).toBe('./expeditions/banniere-mahina-5.webp');
  });
});
