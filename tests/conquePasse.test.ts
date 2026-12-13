import { describe, it, expect, afterEach } from 'vitest';
import '../src/i18n/data';
import { setTale, newDiplo, SEPTI, chooseAlly, choosePath, applyDiplo, WAR_MISSION } from '../src/sim/diplomacy';
import { roadView, type RoadCtx } from '../src/sim/diploRoad';
import { seaLost } from '../src/sim/saga';
import { CONCH_ALLIES, CONCH_CHANCE, CONCH_GOLD, CONCH_PICKS, conchTale, conchWhy, playConch } from '../src/sim/conch';
import { MIN_FLEET } from '../src/sim/fleet';

/**
 * La conque de la passe (retour n° 3 de l'auteur, 12 déc. 2026) : sur l'île des pirates, la bataille navale de la passe devient
 * le sauvetage des pêcheurs septi, une carte à choix et un récit
 */
const pirates = () => setTale({ isles: { kind: 'pirates' } } as any);
afterEach(() => setTale(null));

describe('la conque de la passe', () => {
  it('la flotte demande des navires, les pirogues et la fuite non', () => {
    expect(conchWhy('fleet', MIN_FLEET - 1)).toMatch(/navires de guerre/);
    expect(conchWhy('fleet', MIN_FLEET)).toBeNull();
    expect(conchWhy('canoes', 0)).toBeNull();
    expect(conchWhy('flee', 0)).toBeNull();
  });

  it('chaque choix a son prix : la flotte rapporte de l’or, les pirogues des alliés, la fuite rien, et seule la fuite est sûre', () => {
    expect(playConch('fleet', 0)).toEqual({ won: true, gold: CONCH_GOLD, allies: 0 });
    expect(playConch('canoes', 0)).toEqual({ won: true, gold: 0, allies: CONCH_ALLIES });
    expect(playConch('flee', 0.999)).toEqual({ won: true, gold: 0, allies: 0 });
    expect(playConch('fleet', 0.95).won).toBe(false);
    expect(playConch('canoes', 0.6).won).toBe(false);
    expect(CONCH_CHANCE.fleet).toBeGreaterThan(CONCH_CHANCE.canoes);
    for (const p of CONCH_PICKS) for (const won of [true, false]) {
      const [t, l] = conchTale(p, won);
      expect(t.length && l.length, p).toBeTruthy();
      expect(`${t} ${l}`, p).not.toContain(';');
    }
  });

  it('sur la carte pirate, l’étape de la passe s’ouvre sans flotte, et dit quand les Septi retenteront', () => {
    pirates();
    const w = { isles: {} as any, diplo: newDiplo(), exp: { done: [WAR_MISSION] as string[], clock: 0 } } as any;
    chooseAlly(w.diplo, SEPTI);
    choosePath(w.diplo, 'war');
    applyDiplo(w.diplo, 'landing');
    const ctx: RoadCtx = { running: () => false, dayLen: 100, age: 2, fleet: { afloat: 0, arming: 0 } };
    const step = () => roadView(w, ctx)!.steps.find((s) => s.id === 'strait')!;
    expect(step().title).toBe('Les pêcheurs de la passe');
    expect(step().go).toBe('naval');
    seaLost(w.diplo, 0, 100, 1);
    expect(step().sub).toBe('les Septi se refont : encore un jour');
    // (hors de cette carte : la bataille du bras de mer demande toujours des navires)
    setTale(null);
    const e = { isles: {} as any, diplo: newDiplo(), exp: { done: [WAR_MISSION] as string[], clock: 0 } } as any;
    chooseAlly(e.diplo, 'orient');
    choosePath(e.diplo, 'war');
    applyDiplo(e.diplo, 'landing');
    expect(roadView(e, ctx)!.steps.find((s) => s.id === 'strait')!.go).toBe('fleet');
  });
});
