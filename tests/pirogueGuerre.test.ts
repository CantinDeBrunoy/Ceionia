import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { setCiv } from '../src/civ';
import { boatGeo, galleyGeo } from '../src/render/expeditionScenes';

/**
 * Dans une partie mahina, la galère européenne des expéditions armées (kraken, mégalodon, portail) et de la traversée des
 * recrues vers l'île du portail devient la pirogue double de guerre (`warCanoe` de `civShips.ts`), à la même taille sur l'eau
 */
const box = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; };
const tris = (g: THREE.BufferGeometry) => g.attributes.position.count / 3;

describe('la pirogue double de guerre des Mahina', () => {
  afterEach(() => setCiv('europe'));

  it('remplace la galère chez les Mahina, pas chez les Européens ; plus grande au Médiéval', () => {
    setCiv('europe');
    const eu = galleyGeo(), euBig = galleyGeo(true);
    expect(euBig).toBe(eu);
    setCiv('polynesiens');
    const waka = galleyGeo(), big = galleyGeo(true);
    expect(waka).not.toBe(eu);
    expect(boatGeo('galley')).toBe(waka);
    expect(big).not.toBe(waka);
    expect(tris(big)).toBeGreaterThan(tris(waka));
    for (const g of [waka, big]) expect(tris(g)).toBeLessThan(3500);
  });

  it('garde la taille de la galère sur l’eau : même longueur à peu près, même largeur, le pont à la hauteur des sièges', () => {
    setCiv('europe');
    const e = box(galleyGeo());
    setCiv('polynesiens');
    for (const big of [false, true]) {
      const m = box(galleyGeo(big)), len = (b: THREE.Box3) => b.max.z - b.min.z, wid = (b: THREE.Box3) => b.max.x - b.min.x;
      // la coque tient dans la longueur de la galère, à 30 % près (la pagaie de gouverne dépasse à la poupe)
      expect(len(m) / len(e)).toBeGreaterThan(0.8);
      expect(len(m) / len(e)).toBeLessThan(1.45);
      expect(wid(m) / wid(e)).toBeLessThan(1.1);
      expect(m.min.y).toBeLessThan(0);
    }
  });
});
