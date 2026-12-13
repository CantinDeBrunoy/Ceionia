import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import '../src/i18n/data';
import { setCiv } from '../src/civ';
import { makeFolk, folkTraits } from '../src/render/folk';
import { MAHINA_FOLK_SKINS } from '../src/render/civFolk';
import { citizenName, firstName, familyName } from '../src/sim/citizens';

/**
 * Les habitants des Mahina (vague 9, docs/civ-polynesiens.md) : leur tenue se construit à chaque âge, pour chaque sorte
 * d'habitant, sous un budget proche des Européens, et leurs prénoms et noms sont les leurs
 */

const tris = (r: THREE.Object3D) => { let n = 0; r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += m.geometry.attributes.position.count / 3; }); return n; };

describe('Habitants des Mahina', () => {
  afterEach(() => setCiv('europe'));

  it('se construisent à chaque âge, hommes, femmes, enfants, aux champs, les jours de fête, et le tambour', () => {
    setCiv('polynesiens');
    for (let age = 0; age <= 5; age++) for (let v = 0; v < 40; v++) {
      for (const look of [{ woman: false }, { woman: true }, { child: true }, { farmer: true }, { festive: true }]) {
        const f = makeFolk({ age, v, ...look });
        expect(f.legs.length).toBe(2);
        expect(tris(f.root)).toBeLessThan(1600);
      }
      expect(tris(makeFolk({ age, v, role: 'drummer' }).root)).toBeGreaterThan(0);
    }
  });

  it('ont le teint des Mahina, et les Européens gardent le leur', () => {
    setCiv('polynesiens');
    for (let v = 0; v < 30; v++) expect(MAHINA_FOLK_SKINS).toContain(folkTraits(v, false).skin);
    setCiv('europe');
    expect(Array.from({ length: 30 }, (_, v) => folkTraits(v, false).skin).some((s) => !MAHINA_FOLK_SKINS.includes(s))).toBe(true);
  });

  it('portent des prénoms et des noms mahina, selon l’âge, et le même genre', () => {
    setCiv('europe');
    const eu = firstName(7, 2, false);
    setCiv('polynesiens');
    expect(firstName(7, 2, false)).not.toBe(eu);
    expect(familyName(3, 0)).toMatch(/^(de la|du) /);
    expect(citizenName(1, 2, 1, true).split(' ').length).toBeGreaterThanOrEqual(2);
    // le genre du prénom ne change pas avec le peuple : un prénom de femme reste à la même place (rangs impairs)
    for (let age = 0; age <= 5; age++) expect(firstName(11, age, true)).not.toBe(firstName(11, age, false));
  });
});
