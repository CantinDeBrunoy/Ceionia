import { describe, it, expect, afterEach } from 'vitest';
import type * as THREE from 'three';
import { getModel } from '../src/render/models';
import { setCiv } from '../src/civ';
import { MAHINA_MAQUETTES } from '../src/render/models/mahina/maquette';

/**
 * Les maisons des Mahina, le bâtiment le plus nombreux de leur village, dans tous leurs voisinages, avec et sans scène : le
 * plafond de nos maisons (3 200 triangles de près, 250 de loin), rien d'animé, une fumée au plus, tout dans la case
 */
const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
const AGES = Object.keys(MAHINA_MAQUETTES.find(([k]) => k === 'house')![1].ages).map(Number);
afterEach(() => setCiv('europe'));

describe('les maisons des Mahina', () => {
  for (const age of AGES)
    it(`âge ${age} : sous 3 200 triangles de près et 250 de loin, dans tous les voisinages`, () => {
      setCiv('polynesiens');
      for (const scene of [false, true]) for (let v = 0; v < 6; v++) for (let q = 0; q < 8; q++) for (const row of age === 2 ? [0, 1, 2, 3] : [0]) for (const tier of age === 5 ? [0, 1, 2, 3] : [0]) {
        const label = `variante ${v}, voisins ${q}, rang ${row}, hauteur ${tier}${scene ? ', scène' : ''}`, m = getModel('house', age, { v, L: !!(q & 1), R: !!(q & 2), F: !!(q & 4), row, tier, scene });
        expect(tris(m.body) + tris(m.glow), label).toBeLessThan(3200);
        expect(tris(m.far!.body) + tris(m.far!.glow), label).toBeLessThanOrEqual(250);
        expect((m.sways ?? []).length + tris(m.crowd) + tris(m.rotor?.geo), `${label} : rien n’y bouge`).toBe(0);
        expect(m.smoke.length / 4, label).toBeLessThanOrEqual(1);
        for (const g of [m.body, m.far!.body]) { g.computeBoundingBox(); const b = g.boundingBox!; expect(Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), label).toBeLessThan(0.52); }
      }
    });
});
