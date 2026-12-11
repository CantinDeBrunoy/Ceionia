import { describe, it, expect, afterAll } from 'vitest';
import '../src/i18n/data';
import { setCiv } from '../src/civ';
import { ourShipModel } from '../src/render/models/ourShips';
import { vesselModel } from '../src/render/seaTraffic';
import { cargoModel } from '../src/render/models/cargoShips';

/**
 * Les navires des Mahina (vague 4, docs/civ-polynesiens.md) : notre flotte, nos bateaux de pêche et de commerce et nos cargos
 * changent de dessin quand le village joue les Mahina, dans le budget de nos navires (3 500 triangles, ou celui du cargo européen),
 * et l'Europe ne bouge pas
 */

const tris = (g: { attributes: { position: { count: number } } } | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
const LOOKS = ['galleon', 'ironclad', 'destroyer'] as const;
const KINDS = ['caravel', 'galleon', 'steamer', 'cargo', 'hydro'] as const;

afterAll(() => setCiv('europe'));

describe('navires des Mahina', () => {
  it('dans le budget de nos navires, et autres que ceux de l’Europe', () => {
    setCiv('europe');
    const eu = {
      war: LOOKS.map((l) => tris(ourShipModel(l).body)),
      sea: KINDS.map((k) => tris(vesselModel(k).geo)),
      cargo: [2, 3, 4, 5].map((a) => tris(cargoModel(a, ['wood']).geo)),
    };
    setCiv('polynesiens');
    LOOKS.forEach((l, i) => {
      const m = ourShipModel(l), n = tris(m.body) + tris(m.glow);
      expect(n).toBeLessThanOrEqual(3500);
      expect(tris(m.body)).not.toBe(eu.war[i]);
    });
    KINDS.forEach((k, i) => {
      for (const fish of [false, true]) expect(tris(vesselModel(k, true, fish).geo)).toBeLessThanOrEqual(3500);
      expect(tris(vesselModel(k).geo)).not.toBe(eu.sea[i]);
    });
    // (les navires des autres îles gardent leur dessin)
    expect(tris(vesselModel('caravel', false).geo)).toBe(tris((setCiv('europe'), vesselModel('caravel', false)).geo));
    setCiv('polynesiens');
    [2, 3, 4, 5].forEach((a, i) => {
      const g = cargoModel(a, ['wood']);
      // (le cargo n'a pas le budget des navires de guerre : l'européen monte à 7 200 triangles chargé de bois)
      expect(tris(g.geo) + tris(g.glow)).toBeLessThanOrEqual(Math.max(3500, eu.cargo[i]));
      expect(tris(g.geo)).not.toBe(eu.cargo[i]);
    });
  });

  it('l’Europe retrouve ses navires après une partie mahina', () => {
    setCiv('europe');
    const before = LOOKS.map((l) => tris(ourShipModel(l).body));
    setCiv('polynesiens');
    LOOKS.forEach((l) => ourShipModel(l));
    setCiv('europe');
    expect(LOOKS.map((l) => tris(ourShipModel(l).body))).toEqual(before);
  });
});
