import { describe, it, expect } from 'vitest';
import { lairGeo } from '../src/render/pirateLair';
import { triCount } from '../src/render/townModels';

/**
 * Le port des Septi (retour n° 17 de l'auteur, variante B, 12 déc. 2026) : la Grande Épave porte la halle de leur marché, les
 * cabanes deviennent des fare, les pontons ont leurs pêcheurs et leurs filets
 */
describe('le port des Septi', () => {
  it('l’épave, les pontons et les cabanes changent de visage à chaque âge, au plus quatre fois plus lourds (la crique entière : 20 000 triangles de plus au pire)', () => {
    for (const a of [2, 3, 4, 5]) for (const [k, w, d] of [['hulk', 1, 1], ['pier', 0.6, 3], ['shack', 1.1, 1.1]] as const) {
      const before = triCount(lairGeo(k, a, 1, w, d)), after = triCount(lairGeo(k, a, 1, w, d, 'intact', true));
      expect(after, `${k} ${a}`).not.toBe(before);
      expect(after, `${k} ${a}`).toBeLessThan(before * 4);
    }
  });
});
