import { describe, it, expect } from 'vitest';
import { shotLook, type Shooter } from '../src/render/shotLook';
import { shipWeapon, WEAPON, warshipKind } from '../src/sim/navalConflict';
import { REAVERS, SEPTI } from '../src/sim/tale';

/**
 * Les boulets (retour de l'auteur, 12 déc. 2026) : au repaire, les bâtiments des pirates tirent des boulets et leurs tireurs au
 * mousquet ; la flotte alliée bombarde au boulet ; les navires pirates tirent au canon dès le Médiéval. Les archers européens
 * ne changent pas, ni dégâts, ni portées, ni cadences (rien de la simulation n'est touché)
 */
const base: Shooter = { age: 2, mahina: false, pirates: false, fire: false };

describe('ce que montre un tir à terre', () => {
  it('au repaire : boulets des bâtiments, mousquets des tireurs (au néon au Futuriste : le même coup de feu)', () => {
    const p = { ...base, mahina: true, pirates: true };
    expect(shotLook({ ...p, side: 'hell', building: true })).toBe('ball');
    expect(shotLook({ ...p, side: 'hell', kind: 'archer' })).toBe('musket');
    expect(shotLook({ ...p, side: 'hell', kind: 'archer', age: 5 })).toBe('musket');
    // nos frondeurs et nos tours mahina gardent leur pierre
    expect(shotLook({ ...p, side: 'player', kind: 'archer' })).toBe('stone');
    expect(shotLook({ ...p, side: 'player', building: true })).toBe('stone');
  });

  it('la flotte (source -1) : un boulet, sur toutes les cartes', () => {
    expect(shotLook({ ...base, fleet: true, fire: true })).toBe('ball');
    expect(shotLook({ ...base, fleet: true, fire: true, mahina: true, pirates: true })).toBe('ball');
  });

  it('les archers européens et les démons ne changent pas', () => {
    expect(shotLook({ ...base, side: 'hell', kind: 'archer' })).toBe('arrow');
    expect(shotLook({ ...base, side: 'hell', kind: 'archer', fire: true })).toBe('arrow');
    expect(shotLook({ ...base, side: 'hell', building: true, fire: true })).toBe('arrow');
    expect(shotLook({ ...base, side: 'player', kind: 'archer' })).toBe('arrow');
    expect(shotLook({ ...base, side: 'player', kind: 'archer', age: 3 })).toBe('gun');
    expect(shotLook({ ...base, side: 'player', kind: 'knight', age: 4 })).toBe('rocket');
    expect(shotLook({ ...base, side: 'player', kind: 'cavalry', age: 5 })).toBe('plasma');
    expect(shotLook({ ...base, side: 'player', kind: 'archer', age: 5 })).toBe('drone');
    // (les démons d'une partie mahina hors du repaire : flèches de feu)
    expect(shotLook({ ...base, mahina: true, side: 'hell', kind: 'archer', fire: true })).toBe('arrow');
  });
});

describe('les navires pirates au canon dès le Médiéval', () => {
  it('Coque-Noire tire au canon, les Septi et les Européens gardent leurs flèches au Médiéval', () => {
    const k = warshipKind(REAVERS, 2);
    expect(WEAPON[k]).toBe('arrows');
    expect(shipWeapon(k, REAVERS, true)).toBe('cannon');
    expect(shipWeapon(warshipKind(SEPTI, 2), SEPTI, true)).toBe('arrows');
    expect(shipWeapon(k, REAVERS, false)).toBe('arrows');
    // (les âges suivants : leur arme, inchangée)
    expect(shipWeapon(warshipKind(REAVERS, 4), REAVERS, true)).toBe('guns');
  });
});
