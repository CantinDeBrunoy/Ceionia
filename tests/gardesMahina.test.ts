import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { setCiv, civDone } from '../src/civ';
import { mahinaKit } from '../src/render/civSoldiers';
import { makeSoldier, type SoldierRole } from '../src/render/soldiers';
import { makeFolk } from '../src/render/folk';
import { getModel } from '../src/render/models';
import type { Kit } from '../src/render/soldiers';
import { KINDS } from '../src/build/catalog';
import '../src/i18n/data';

/**
 * Les gardes et les décors d'un village mahina (12 déc. 2026, vus par l'auteur) : le guet, la police et les veilleurs du feu
 * ont leur tenue des îles jusqu'aux chefferies, puis l'uniforme au blason ; le pêcheur des barques, son pāpale ; le dallage
 * et les bancs, leur dessin à eux. Les Européens ne changent pas
 */
const EU = { leg: 0, boot: 0, hip: 0, torso: 0, arm: 0, hand: 0, dress() {}, head() {}, right() {}, left() {} } as Kit;

/** Les couleurs d'un maillage (pour comparer deux tenues) */
function colors(o: THREE.Object3D) {
  const out = new Set<string>();
  o.traverse((m) => {
    const g = (m as THREE.Mesh).geometry as THREE.BufferGeometry | undefined, c = g?.getAttribute?.('color');
    if (c) for (let i = 0; i < c.count; i += 7) out.add(`${c.getX(i).toFixed(2)},${c.getY(i).toFixed(2)},${c.getZ(i).toFixed(2)}`);
  });
  return [...out].sort().join('|');
}

describe('les gardes et les décors des Mahina', () => {
  afterEach(() => setCiv('europe'));

  it('le guet, la police et les veilleurs du feu ont leur tenue mahina à chaque âge', () => {
    for (let era = 0; era <= 5; era++) {
      for (const role of ['gendarme', 'police', 'soldier', 'spearman'] as SoldierRole[]) expect(mahinaKit(role, era, EU), `${role} ${era}`).not.toBeNull();
      // (les veilleurs du feu jusqu'aux chefferies ; les pompiers d'après gardent leur tenue)
      expect(mahinaKit('vigil', era, EU) !== null, `vigil ${era}`).toBe(era <= 2);
    }
    expect(mahinaKit('miner', 2, EU)).toBeNull();
  });

  it('une patrouille du guet n’a plus la tenue européenne dans une partie mahina, et l’Europe garde la sienne', () => {
    for (const [role, era] of [['gendarme', 0], ['gendarme', 2], ['vigil', 1], ['vigil', 2], ['police', 3]] as [SoldierRole, number][]) {
      const eu = colors(makeSoldier(era, 0, true, role).root);
      setCiv('polynesiens');
      const ma = colors(makeSoldier(era, 0, true, role).root);
      setCiv('europe');
      expect(ma, `${role} ${era}`).not.toBe(eu);
      expect(colors(makeSoldier(era, 0, true, role).root), `${role} ${era} (Europe)`).toBe(eu);
    }
  });

  it('le pêcheur des barques est habillé en mahina', () => {
    for (const age of [1, 4]) {
      const eu = colors(makeFolk({ age, v: 5, role: 'fisher' }).root);
      setCiv('polynesiens');
      expect(colors(makeFolk({ age, v: 5, role: 'fisher' }).root), `${age}`).not.toBe(eu);
      setCiv('europe');
    }
  });

  it('le dallage et les bancs ont leur dessin à chaque âge, sans changer de sorte', () => {
    for (let age = 0; age <= 5; age++) for (const kind of ['paving', 'bench'] as const) {
      expect(civDone('polynesiens', kind, age), `${kind} ${age}`).toBe(true);
      expect(civDone('europe', kind, age)).toBe(false);
      const eu = getModel(kind, age, { v: 1 });
      setCiv('polynesiens');
      const ma = getModel(kind, age, { v: 1 });
      setCiv('europe');
      expect(ma, `${kind} ${age}`).not.toBe(eu);
      // (un décor posé par centaines : léger)
      const g = ma.body, tris = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
      expect(tris, `${kind} ${age}`).toBeLessThan(kind === 'paving' ? 1500 : 3000);
    }
  });

  it('la place des chants : sa fiche parle de chants et de danses, sans « ; », l’européenne ne change pas', () => {
    const eu = KINDS.theater.desc;
    setCiv('polynesiens');
    const ma = KINDS.theater.desc;
    setCiv('europe');
    expect(KINDS.theater.desc).toBe(eu);
    expect(ma).not.toBe(eu);
    expect(ma).toMatch(/Chants/);
    expect(ma).not.toMatch(/;|[Tt]ragédie|opéra/);
  });

  it('l’arène du Médiéval : « Arène des champions », sans pirogues ni chevaliers, l’européenne ne change pas', () => {
    const eu = { name: KINDS.arena.names[2], desc: KINDS.arena.desc };
    setCiv('polynesiens');
    const ma = { name: KINDS.arena.names[2], desc: KINDS.arena.desc };
    setCiv('europe');
    expect(KINDS.arena.names[2]).toBe(eu.name);
    expect(KINDS.arena.desc).toBe(eu.desc);
    expect(ma.name).toBe('Arène des champions');
    expect(ma.desc).not.toMatch(/;|chevalier|pirogue/);
  });
});
