import { describe, it, expect, afterEach } from 'vitest';
import { setCiv } from '../src/civ';
import { baseAgeGeo, mahinaBase, MAHINA_BASE_MAX } from '../src/render/hellBaseAges';
import { wallPartsAged, gatePartsAged } from '../src/render/hellWallAges';
import { WALL_E, WALL_W, WALL_N, WALL_S } from '../src/render/hellBase';

const KINDS = ['camp', 'post', 'smithy', 'infirmary', 'tower', 'brazier'] as const;
const verts = (g: { attributes: { position: { count: number } } }) => g.attributes.position.count;

describe('la base avancée des Enfers dans une partie mahina', () => {
  afterEach(() => setCiv('europe'));

  it('aux âges 1 et 2, chaque bâtiment a sa forme mahina, avec feu, drapeau et assez de détail', () => {
    for (let age = 1; age <= MAHINA_BASE_MAX; age++) {
      for (const kind of KINDS) {
        setCiv('europe');
        const eu = baseAgeGeo(kind, age)!;
        setCiv('polynesiens');
        expect(mahinaBase(age)).toBe(true);
        const ma = baseAgeGeo(kind, age)!;
        expect(verts(ma.solid), `${kind} âge ${age}`).not.toBe(verts(eu.solid));
        expect(verts(ma.solid), `${kind} âge ${age}`).toBeGreaterThan(kind === 'brazier' ? 400 : 2500);
        expect(ma.flag !== null || kind === 'brazier' || kind === 'smithy', `${kind} âge ${age} : drapeau`).toBe(true);
        if (kind === 'camp' || kind === 'brazier') expect(ma.fire, `${kind} âge ${age} : feu`).toBeGreaterThan(0);
      }
    }
  });

  it('à partir de l’Industriel, la base redevient celle de tous (comme les remparts du village)', () => {
    for (let age = MAHINA_BASE_MAX + 1; age <= 5; age++) {
      setCiv('polynesiens');
      expect(mahinaBase(age)).toBe(false);
      const ma = baseAgeGeo('camp', age)!;
      setCiv('europe');
      expect(verts(ma.solid)).toBe(verts(baseAgeGeo('camp', age)!.solid));
    }
  });

  it('murs et portes : une forme mahina gardée à part de l’européenne, raccordée de même', () => {
    for (let age = 1; age <= MAHINA_BASE_MAX; age++) {
      setCiv('europe');
      const euWall = wallPartsAged(age, WALL_E | WALL_W), euGate = gatePartsAged(age);
      setCiv('polynesiens');
      const line = wallPartsAged(age, WALL_E | WALL_W), corner = wallPartsAged(age, WALL_N | WALL_E), cross = wallPartsAged(age, WALL_N | WALL_E | WALL_S | WALL_W);
      expect(line).not.toBe(euWall);
      expect(verts(cross.solid)).toBeGreaterThan(verts(line.solid));
      // un bras va jusqu'au bord de la case (x = 0,5), pour rejoindre le voisin sans couture
      line.solid.computeBoundingBox(); corner.solid.computeBoundingBox();
      expect(line.solid.boundingBox!.max.x).toBeCloseTo(0.5, 2);
      expect(line.solid.boundingBox!.min.x).toBeCloseTo(-0.5, 2);
      const gate = gatePartsAged(age);
      expect(gate).not.toBe(euGate);
      // le battant pivote sur sa charnière : il part de x = 0 et s'étend vers +x sur 0,7
      gate.leaf.computeBoundingBox();
      expect(gate.leaf.boundingBox!.max.x).toBeLessThanOrEqual(0.75);
      expect(gate.leaf.boundingBox!.min.x).toBeGreaterThanOrEqual(-0.01);
    }
  });
});
