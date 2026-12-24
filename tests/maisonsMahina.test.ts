import { describe, it, expect, afterEach } from 'vitest';
import type * as THREE from 'three';
import { getModel } from '../src/render/models';
import { setCiv } from '../src/civ';
import { MAHINA_MAQUETTES } from '../src/render/models/mahina/maquette';

/**
 * Les maisons des Mahina, le bâtiment le plus nombreux de leur village, dans tous leurs voisinages, avec et sans scène, et la
 * maison de leur garnison : le
 * plafond de nos maisons (3 200 triangles de près, 250 de loin), rien d'animé, une fumée au plus, tout dans la case. Leur point d'eau a une pièce qui bouge
 */
const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
const agesOf = (kind: string) => Object.keys(MAHINA_MAQUETTES.find(([k]) => k === kind)![1].ages).map(Number);
/** Le plafond de nos maisons, rien d'animé, une fumée au plus, tout dans la case */
function check(m: ReturnType<typeof getModel>, label: string) {
  expect(tris(m.body) + tris(m.glow), label).toBeLessThan(3200);
  expect(tris(m.far!.body) + tris(m.far!.glow), label).toBeLessThanOrEqual(250);
  expect((m.sways ?? []).length + tris(m.crowd) + tris(m.rotor?.geo), `${label} : rien n’y bouge`).toBe(0);
  expect(m.smoke.length / 4, label).toBeLessThanOrEqual(1);
  for (const g of [m.body, m.far!.body]) { g.computeBoundingBox(); const b = g.boundingBox!; expect(Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), label).toBeLessThan(0.52); }
}
afterEach(() => setCiv('europe'));

describe('les maisons des Mahina', () => {
  for (const age of agesOf('house'))
    it(`âge ${age} : sous 3 200 triangles de près et 250 de loin, dans tous les voisinages`, () => {
      setCiv('polynesiens');
      for (const scene of [false, true]) for (let v = 0; v < 6; v++) for (let q = 0; q < 8; q++) for (const row of age === 2 ? [0, 1, 2, 3] : [0]) for (const tier of age === 5 ? [0, 1, 2, 3] : [0])
        check(getModel('house', age, { v, L: !!(q & 1), R: !!(q & 2), F: !!(q & 4), row, tier, scene }), `variante ${v}, voisins ${q}, rang ${row}, hauteur ${tier}${scene ? ', scène' : ''}`);
    });
  for (const age of agesOf('garrisonHouse'))
    it(`la maison de la garnison, âge ${age} : les mêmes plafonds, sur ses douze variantes`, () => {
      setCiv('polynesiens');
      for (const scene of [false, true]) for (let v = 0; v < 12; v++) check(getModel('garrisonHouse', age, { v, scene }), `variante ${v}${scene ? ', scène' : ''}`);
    });
  for (const age of agesOf('well'))
    it(`le point d’eau, âge ${age} : sous 3 000 triangles de près et 250 de loin, une seule pièce animée`, () => {
      setCiv('polynesiens');
      for (let v = 0; v < 3; v++) {
        const m = getModel('well', age, { v }), sways = m.sways ?? [];
        expect(tris(m.body) + tris(m.glow) + sways.reduce((n, w) => n + tris(w.geo) + tris(w.glow), 0), `variante ${v}`).toBeLessThan(3000);
        expect(tris(m.far!.body) + tris(m.far!.glow), `variante ${v}`).toBeLessThanOrEqual(250);
        expect([sways.length, m.smoke.length], `variante ${v}`).toEqual([1, 0]);
        for (const g of [m.body, m.far!.body]) { g.computeBoundingBox(); const b = g.boundingBox!; expect(Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), `variante ${v}`).toBeLessThan(0.52); }
      }
    });
});
