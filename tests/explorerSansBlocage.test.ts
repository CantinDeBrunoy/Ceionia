import { describe, it, expect } from 'vitest';
import { expandOrUndo } from '../src/world/expand';

/**
 * « Explorer le monde » ne reste jamais bloqué sur la brume (vu par l'auteur, 12 déc. 2026 : brume blanche, la musique de la
 * traversée, plus rien) : une étape du passage qui lève une erreur (l'agrandissement, la sauvegarde refusée) rend la main à
 * la partie (`Game.exploreWorld`)
 */
describe('Explorer le monde sans blocage', () => {
  it('tout passe : le résultat, et rien à défaire', () => {
    let undone = false;
    expect(expandOrUndo(() => 42, () => { undone = true; })).toBe(42);
    expect(undone).toBe(false);
  });

  it('une étape lève une erreur : la suite ne se fait pas, et la partie est remise en état avec cette erreur', () => {
    const done: string[] = [];
    let got: unknown = null;
    const r = expandOrUndo(() => {
      done.push('sauvegarde lue');
      throw new Error('sauvegarde refusée');
      // (jamais atteint : le rechargement)
    }, (e) => { got = e; done.push('partie reprise'); });
    expect(r).toBeNull();
    expect(done).toEqual(['sauvegarde lue', 'partie reprise']);
    expect((got as Error).message).toBe('sauvegarde refusée');
  });
});
