import { describe, it, expect, afterEach } from 'vitest';
import { setTale, SEPTI, REAVERS } from '../src/sim/tale';
import { peopleRole } from '../src/render/peopleSoldiers';
import { makeSoldier } from '../src/render/soldiers';
import { warshipModel } from '../src/render/warships';
import { warshipKind } from '../src/sim/navalConflict';
import { triCount } from '../src/render/townModels';
import { Parts } from '../src/render/parts';
import { septiPirogue } from '../src/render/models/septiPirogue';
import { blackhull } from '../src/render/models/pirate';

/**
 * L'équipage et les navires de l'île des pirates (docs/histoire-pirates-mahina.md, vague 5) : les Écumeurs et les Septi en
 * soldats, à chaque époque, leurs navires de combat par âge, la pirogue double de l'escorte, Coque-Noire
 */
const pirates = () => setTale({ isles: { kind: 'pirates' } } as any);
afterEach(() => setTale(null));

describe('les combattants', () => {
  it('sur la carte pirate, les Écumeurs et les Septi ; ailleurs, les Sablais et les Jadéens', () => {
    expect(peopleRole(REAVERS, false)).toBe('orient');
    pirates();
    expect(peopleRole(REAVERS, false)).toBe('reaver');
    expect(peopleRole(REAVERS, true)).toBe('reaverArcher');
    expect(peopleRole(SEPTI, false)).toBe('septi');
    expect(peopleRole(SEPTI, true)).toBe('septiArcher');
  });

  it.each(['reaver', 'reaverArcher', 'septi', 'septiArcher'] as const)('%s : une tenue à chaque époque', (role) => {
    for (let age = 0; age <= 5; age++) {
      const s = makeSoldier(age, 1, false, role);
      expect(s.root.children.length, `${role} ${age}`).toBeGreaterThan(0);
    }
  });
});

describe('les navires', () => {
  it('les navires des Écumeurs et des Septi remplacent ceux des deux peuples, à chaque âge', () => {
    for (let age = 2; age <= 5; age++) for (const people of [REAVERS, SEPTI]) {
      setTale(null);
      const plain = warshipModel(warshipKind(people, age, 0), people);
      pirates();
      const m = warshipModel(warshipKind(people, age, 0), people);
      expect(m.body, `${people} ${age}`).not.toBe(plain.body);
      expect(m.muzzles.length).toBeGreaterThan(0);
      const t = triCount(m.body);
      expect(t, `${people} ${age}`).toBeGreaterThan(100);
      expect(t, `${people} ${age}`).toBeLessThan(6000);
    }
  });

  it('le vaisseau amiral de Coque-Noire : son propre modèle, plus grand, sur la carte pirate seulement', () => {
    for (let age = 2; age <= 5; age++) {
      setTale(null);
      const k = warshipKind(REAVERS, age, 0);
      expect(warshipModel(k, REAVERS, true).body).toBe(warshipModel(k, REAVERS).body);
      pirates();
      const flag = warshipModel(k, REAVERS, true), ship = warshipModel(k, REAVERS);
      expect(flag.body, `${age}`).not.toBe(ship.body);
      expect(triCount(flag.body), `${age}`).toBeLessThan(8000);
      // (les Septi n'ont pas de vaisseau amiral)
      expect(warshipModel(warshipKind(SEPTI, age, 0), SEPTI, true).body).toBe(warshipModel(warshipKind(SEPTI, age, 0), SEPTI).body);
    }
  });

  it('la pirogue double des Septi : une case de long, sous 2 500 triangles', () => {
    const p = new Parts();
    septiPirogue(p, 0, 0, 0, 0, 1, { crew: 4 });
    const g = p.build(false).body;
    g.computeBoundingBox();
    const b = g.boundingBox!;
    expect(b.max.z - b.min.z).toBeGreaterThan(0.9);
    expect(b.max.z - b.min.z).toBeLessThan(1.25);
    expect(triCount(g)).toBeLessThan(2500);
  });

  it('Coque-Noire se dessine à chaque âge', () => {
    for (let a = 2; a <= 5; a++) { const p = new Parts(); blackhull(p, a, 0, 0, 0, 0); expect(p.body.length).toBeGreaterThan(20); }
  });
});

describe('les navires des Écumeurs bougent', () => {
  it('leur pavillon et leurs marins sont à part, animés par le shader des foules, à chaque âge et au repaire', async () => {
    const { lairAnimGeo } = await import('../src/render/pirateLair');
    pirates();
    for (const kind of ['galley', 'frigate', 'ironclad', 'launch', 'hover'] as const) for (const lead of [false, true]) {
      const c = warshipModel(kind, REAVERS, lead).crowd;
      expect(c, kind).not.toBeNull();
      for (const at of ['aPivot', 'aAxis', 'aAnim', 'color', 'normal']) expect(c!.attributes[at], at).toBeDefined();
    }
    expect(warshipModel('galley', SEPTI).crowd).toBeNull();
    for (let a = 2; a <= 5; a++) {
      expect(lairAnimGeo('ship', a, 1, 1.3, 4)).not.toBeNull();
      expect(lairAnimGeo('flagship', a, 0, 1.4, 4)).not.toBeNull();
    }
    expect(lairAnimGeo('hulk', 2, 0, 4, 4)).toBeNull();
    setTale(null);
    expect(warshipModel('galley', 'orient').crowd).toBeNull();
  });
});
