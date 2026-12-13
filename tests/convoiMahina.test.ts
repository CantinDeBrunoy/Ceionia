import { describe, it, expect, afterEach } from 'vitest';
import { setCiv } from '../src/civ';
import { cartRig } from '../src/render/traffic';
import '../src/i18n/data';

/**
 * Le convoi des routes (12 déc. 2026, retour de l'auteur) : chez les Mahina, ni roue ni charrette, un cheval de bât mené à
 * la longe par un homme qui marche devant. Les Européens gardent leur charrette et son charretier assis
 */
describe('le convoi des Mahina', () => {
  afterEach(() => setCiv('europe'));

  it('un cheval de bât mené à la longe, à chaque âge des attelages', () => {
    for (const age of [0, 1, 2, 3]) {
      const eu = cartRig(age, age);
      expect(eu.wheels.length).toBe(2);
      expect(eu.walker).toBeFalsy();
    }
    setCiv('polynesiens');
    for (const age of [0, 1, 2, 3]) {
      const r = cartRig(age, age);
      expect(r.wheels.length).toBe(0);
      expect(r.walker).toBe(true);
      // l'homme marche devant le cheval
      expect(r.driver.root.position.z).toBeGreaterThan(0.2);
      expect(r.driver.root.position.y).toBe(0);
    }
  });
});
