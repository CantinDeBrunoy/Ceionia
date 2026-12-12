import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { setCiv } from '../src/civ';
import { getModel } from '../src/render/models';
import { mahinaLook, setFigureAge, skinSwapOf } from '../src/render/figCiv';
import { MAHINA_FOLK_SKINS } from '../src/render/civFolk';
import type { KindId } from '../src/build/catalog';
import '../src/i18n/data';

/**
 * Les petits personnages figés des bâtiments (12 déc. 2026, vus par l'auteur) : dans une partie mahina, plus aucun teint
 * européen ni pantalon gris aux premiers âges. Les Européens ne changent pas
 */
const EU_SKIN = new THREE.Color(0xe8b894), GREY = new THREE.Color(0x3c3c48);

/** Combien de sommets du modèle (corps et personnages animés) portent la couleur `c` */
function count(kind: KindId, age: number, c: THREE.Color) {
  const m = getModel(kind, age, { v: 0, L: false, R: false, F: false });
  let n = 0;
  for (const g of [m.body, m.crowd]) {
    const col = g?.getAttribute('color');
    if (col) for (let i = 0; i < col.count; i++) if (Math.abs(col.getX(i) - c.r) + Math.abs(col.getY(i) - c.g) + Math.abs(col.getZ(i) - c.b) < 1e-4) n++;
  }
  return n;
}

describe('les figurants des bâtiments mahina', () => {
  afterEach(() => setCiv('europe'));

  it('une partie mahina n’a plus de teint européen, ni de pantalon gris jusqu’au Médiéval', () => {
    const cases: [KindId, number][] = [['forum', 1], ['theater', 1], ['school', 3], ['farm', 0]];
    for (const [k, a] of cases) expect(count(k, a, EU_SKIN), `${k} ${a} en Europe`).toBeGreaterThan(0);
    setCiv('polynesiens');
    for (const [k, a] of cases) expect(count(k, a, EU_SKIN), `${k} ${a} chez les Mahina`).toBe(0);
    expect(count('forum', 1, GREY)).toBe(0);
  });

  it('teint, tenue et chapeaux des Mahina selon l’âge', () => {
    expect(mahinaLook(0.3, 0.2, 0xff0000, 0xc8a070, undefined)).toBeNull();
    setCiv('polynesiens');
    setFigureAge(1);
    const early = mahinaLook(0.3, 0.2, 0xff0000, 0xc8a070, undefined)!;
    expect(MAHINA_FOLK_SKINS).toContain(early.skin);
    expect(early.legs).toBe(early.skin);
    expect(early.wrap).not.toBeNull();
    expect(early.hair).not.toBe(0xc8a070);
    setFigureAge(3);
    const steam = mahinaLook(0.3, 0.2, 0xff0000, 0x1a1614, undefined)!;
    expect(steam.torso).toBe(0xff0000);
    expect(steam.long).toBe(true);
    expect(steam.hair).toBe(0x1a1614);
    // un modèle des zones d'un allié garde ses figurants
    setFigureAge(1, false);
    expect(mahinaLook(0.3, 0.2, 0xff0000, undefined, undefined)).toBeNull();
    expect(skinSwapOf(1, false)).toBeNull();
    expect(skinSwapOf(1, true)!.get(0x3c3c48)).toBeDefined();
    expect(skinSwapOf(3, true)!.get(0x3c3c48)).toBeUndefined();
    setFigureAge(1);
  });
});
