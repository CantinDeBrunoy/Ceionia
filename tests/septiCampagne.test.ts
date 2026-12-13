import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { townModel, triCount } from '../src/render/townModels';
import { WAR_LOTS, type WarLot } from '../src/render/models/townWar';
import { S } from '../src/render/models/septi';
import { P1, P5 } from '../src/render/models/mahina/kit';

/**
 * Les lots de la campagne du nouveau monde chez les Septi (`models/septiWar.ts`) : chaque lot, à chaque âge, propre, dans le
 * budget et l'emprise des lots des autres peuples (`villesPeuples.test.ts`), autre que l'allure asiatique, aux couleurs des
 * Septi (ocre, curcuma), sans le bleu de nuit ni le néon violet des Mahina
 */
const KINDS: [WarLot, number, number, number][] = [
  ['bastion', 2, 1.8, 3000], ['quayBattery', 1.8, 1, 2000], ['casemate', 1.3, 1.1, 2500], ['coastGun', 1.6, 1.6, 2500], ['wire', 2.2, 0.6, 2500],
  ['radarMast', 0.8, 0.8, 1500], ['pontoon', 0.8, 2.2, 2000], ['guardPost', 1.2, 1, 2000], ['bridge', 3, 0.8, 3000], ['avenue', 8, 0.9, 3500],
  ['mast3', 1, 1, 1500], ['ourFlags', 0.4, 0.4, 600],
];
const hexes = (g: THREE.BufferGeometry) => {
  const c = g.attributes.color, out = new Set<number>(), col = new THREE.Color();
  for (let i = 0; i < c.count; i++) out.add(col.setRGB(c.getX(i), c.getY(i), c.getZ(i)).getHex());
  return out;
};
const colors = (g: THREE.BufferGeometry) => Array.from((g.attributes.color?.array ?? []) as Float32Array).join(',');

describe('La campagne chez les Septi', () => {
  it('chaque lot, à chaque âge : propre, dans son budget et son lot, différent du peuple asiatique', () => {
    expect(KINDS.map((k) => k[0]).sort()).toEqual([...WAR_LOTS].sort());
    const box = new THREE.Box3();
    for (const [kind, w, d, cap] of KINDS)
      for (let age = 2; age <= 5; age++) {
        const g = townModel('septi', kind, age, 1, w, d), at = `${kind}, âge ${age}`;
        expect((g.attributes.position.array as Float32Array).every((x) => Number.isFinite(x)), at).toBe(true);
        expect(triCount(g), at).toBeLessThanOrEqual(cap);
        expect(triCount(g), at).toBeGreaterThan(20);
        box.setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute);
        expect(box.max.x - box.min.x, `${at} : large`).toBeLessThanOrEqual(w + 1.2);
        expect(box.max.z - box.min.z, `${at} : profond`).toBeLessThanOrEqual(d + 1.2);
        expect(colors(g), at).not.toBe(colors(townModel('asie', kind, age, 1, w, d)));
      }
  });

  it('aux couleurs des Septi : l’ocre ou le curcuma partout, ni le bleu de nuit ni le néon violet des Mahina', () => {
    const tone = (c: number) => new THREE.Color(c).getHex();
    // (les sommets sont ombrés : on cherche la teinte de l'ocre ou du curcuma, bien saturée, à n'importe quelle clarté)
    const hsl = (c: number) => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 });
    const septi = [S.ochre, S.turmeric].map(hsl);
    const isSepti = (c: number) => { const x = hsl(c); return x.s > 0.45 && x.l > 0.15 && septi.some((y) => Math.abs(x.h - y.h) < 0.012); };
    for (const [kind, w, d] of KINDS)
      for (let age = 2; age <= 5; age++) {
        const h = hexes(townModel('septi', kind, age, 1, w, d)), at = `${kind}, âge ${age}`;
        if (kind !== 'ourFlags') expect([...h].some(isSepti), at).toBe(true);
        expect(h.has(tone(P1.nightBlue)), at).toBe(false);
        expect(h.has(tone(P5.neon)), at).toBe(false);
      }
  });
});
