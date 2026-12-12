import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { townModel, townWall, townSmoke, triCount } from '../src/render/townModels';
import { SEPTI_TINT, septiKin, sunDisc } from '../src/render/models/septi';
import { Parts } from '../src/render/parts';
import { Fr } from '../src/render/models/mahina/kit';
import { civDone } from '../src/civ';
import type { TownKind } from '../src/world/rivalTown';

/**
 * Le village des Septi (`models/septi.ts`, `docs/iles.md`) : chaque sorte de lot à chaque âge, dans son emprise et dans le
 * budget de triangles des villes, aux couleurs des Septi (curcuma, ocre), sans le bleu de nuit ni le néon violet des Mahina
 */
const LOTS: [TownKind, number, number, number][] = [
  ['house', 1.2, 1.1, 1300], ['workshop', 1.2, 1.1, 1300], ['garden', 4, 4, 2500], ['field', 3, 2.5, 2500], ['tower', 1, 1, 1000],
  ['gate', 2.4, 1.4, 1500], ['paifang', 1.8, 0.5, 1400], ['teahouse', 1.8, 1.6, 3000],
  ['temple', 5, 5, 11000], ['palace', 6, 5, 11000], ['market', 4, 4, 7500], ['port', 4, 3.5, 8000],
  ['factory', 3.2, 2.4, 6500], ['station', 3.6, 1.8, 6500], ['skyscraper', 2.4, 2.4, 6500], ['arcology', 5, 5, 11000],
];
const hexes = (g: THREE.BufferGeometry) => {
  const c = g.attributes.color, out = new Set<number>(), col = new THREE.Color();
  for (let i = 0; i < c.count; i += 3) out.add(col.setRGB(c.getX(i), c.getY(i), c.getZ(i)).getHex());
  return out;
};

describe('Le village des Septi', () => {
  it('chaque lot, à chaque âge : un modèle dans son emprise et dans son budget', () => {
    for (const [kind, w, d, max] of LOTS)
      for (let a = 1; a <= 5; a++)
        for (const v of kind === 'house' || kind === 'workshop' ? [0, 1, 2, 3, 5, 7] : [0, 1, 2]) {
          const g = townModel('septi', kind, a, v, w, d), at = `${kind}, âge ${a}, variante ${v}`;
          expect(triCount(g), at).toBeGreaterThan(60);
          expect(triCount(g), at).toBeLessThanOrEqual(max);
          g.computeBoundingBox();
          const b = g.boundingBox!;
          if (kind === 'port') continue;
          expect(2 * Math.max(-b.min.x, b.max.x), at).toBeLessThanOrEqual(w + 0.6);
          expect(2 * Math.max(-b.min.z, b.max.z), at).toBeLessThanOrEqual(d + 0.6);
        }
  });

  it('les monuments sont ceux des Mahina, pour une sorte et un âge qu’ils ont dessinés', () => {
    for (const [kind] of LOTS)
      for (let a = 1; a <= 5; a++) {
        const k = septiKin(kind, a);
        if (k) expect(civDone('polynesiens', k.kind, k.age), `${kind} ${a} → ${k.kind} ${k.age}`).toBe(true);
      }
  });

  it('les remparts : un pan par âge, léger', () => {
    for (let a = 1; a <= 5; a++) {
      const n = triCount(townWall('septi', a, 1.6));
      expect(n, `âge ${a}`).toBeGreaterThan(60);
      expect(n, `âge ${a}`).toBeLessThan(600);
    }
  });

  it('leurs couleurs : du curcuma et de l’ocre, ni le bleu de nuit ni le néon violet des Mahina', () => {
    for (const a of [1, 3, 5]) {
      const all = new Set<number>();
      for (const kind of ['temple', 'house', 'gate', 'port'] as TownKind[]) for (const c of hexes(townModel('septi', kind, a, 0, 5, 5))) all.add(c);
      for (const bad of [0x24466e, 0x9a8cff]) expect(all.has(bad), `âge ${a}`).toBe(false);
    }
    // (les sentinelles du blason du joueur prennent le curcuma et l'ocre)
    expect(SEPTI_TINT.get(-1100)).toBe(0xe0a42c);
    expect(SEPTI_TINT.get(-2100)).toBe(0xa8532e);
    // (et leurs propres couleurs ne bougent pas)
    expect(SEPTI_TINT.get(0xa8532e)).toBeUndefined();
    expect(SEPTI_TINT.get(0xe0a42c)).toBeUndefined();
  });

  it('leur soleil est le « ra » du blason : seize rayons autour d’un disque, d’un rayon 1, chaque face tournée vers son côté', () => {
    const p = new Parts();
    sunDisc(new Fr(p), 0, 0, 0, 1, 0xffffff, 0, 0.01);
    const g = p.build(false).body.toNonIndexed(), pos = g.attributes.position;
    g.computeBoundingBox();
    expect(g.boundingBox!.max.x).toBeCloseTo(1, 1);
    expect(g.boundingBox!.min.y).toBeGreaterThan(-1.01);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      expect(Math.sign(n.z)).toBe(Math.sign(a.z));
    }
  });

  it('les fumées des usines suivent le modèle repris', () => {
    for (let a = 3; a <= 5; a++) for (const [x, y, z] of townSmoke('septi', 'factory', a)) {
      expect(Math.abs(x)).toBeLessThan(3);
      expect(y).toBeGreaterThan(0);
      expect(Math.abs(z)).toBeLessThan(3);
    }
  });
});
