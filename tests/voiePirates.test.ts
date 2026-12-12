import { describe, it, expect, afterEach } from 'vitest';
import { setCiv } from '../src/civ';
import { pirateWay, waysHtml, worldWayPic, PIRATES_PIC } from '../src/ui/ways';
import { popupPics } from '../src/ui/preload';
import { existsSync } from 'node:fs';
import { tr, setLang } from '../src/i18n';
import '../src/i18n/en';

/**
 * La voie « Explorer le monde » d'une partie mahina mène à l'île des pirates : elle s'appelle « Affronter les pirates »
 * (retour de l'auteur, 12 déc. 2026). Une partie européenne garde « Explorer le monde » et ses deux îles
 */
const free = { hell: 'open', world: 'open' } as const;
afterEach(() => { setCiv('europe'); setLang('fr', false); });

describe('la voie des pirates', () => {
  it('une partie mahina : « Affronter les pirates », les Écumeurs et les Septi', () => {
    setCiv('polynesiens');
    expect(pirateWay()).toBe(true);
    const h = waysHtml(free as any);
    expect(h).toContain('Affronter les pirates');
    expect(h).toContain('Les Écumeurs de Coque-Noire pillent les Septi');
    expect(h).toContain('L’île des pirates et celle des Septi');
    expect(h).not.toContain('Explorer le monde');
    expect(h).not.toContain('deux grandes îles');
  });

  it('une partie européenne : « Explorer le monde » et ses deux îles, comme avant', () => {
    setCiv('europe');
    expect(pirateWay()).toBe(false);
    const h = waysHtml(free as any);
    expect(h).toContain('Explorer le monde');
    expect(h).toContain('Deux îles et leurs villes');
    expect(h).not.toContain('pirates');
  });

  it('chaque texte a sa traduction anglaise, sans « ; »', () => {
    const fr = [
      'Affronter les pirates', 'Affronter les pirates ?', 'Les Écumeurs de Coque-Noire pillent les Septi. Prenez la mer pour les défendre : la carte s’agrandit.',
      'Les Écumeurs de Coque-Noire pillent les Septi.', 'Le monde s’agrandit : votre île reste telle quelle, et la mer s’ouvre sur l’île des pirates, celle des Septi et quelques îlots.',
      'prendre la mer pour défendre les Septi', 'Les Écumeurs de Coque-Noire pillent les Septi, un peuple de pêcheurs. Prenez la mer pour les défendre.',
      'L’île des pirates et celle des Septi', 'Une alliance, de l’or, une guerre', 'Le monde s’est agrandi : l’île des pirates et celle des Septi sont là, au large.',
    ];
    setLang('en', false);
    for (const t of fr) {
      expect(t).not.toContain(';');
      const en = tr(t);
      expect(en, t).not.toBe(t);
      expect(en).not.toContain(';');
    }
    setCiv('polynesiens');
    expect(waysHtml(free as any)).toContain('Face the pirates');
  });

  it('l’image des pirates : sur la voie et dans le grand choix d’une partie mahina, chargée d’avance ; la caravelle ailleurs', () => {
    expect(existsSync('public/ui/pirates-choix.webp')).toBe(true);
    setCiv('polynesiens');
    expect(worldWayPic()).toBe(PIRATES_PIC);
    expect(waysHtml(free as any)).toContain(PIRATES_PIC);
    expect(popupPics()).toContain(PIRATES_PIC);
    setCiv('europe');
    expect(worldWayPic()).not.toBe(PIRATES_PIC);
    expect(popupPics()).not.toContain(PIRATES_PIC);
  });
});
