import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N } from '../src/world/archipelago';
import { RivalBattle, withTanks, TANK_AGE, TANK_SHARE, type BattleKind } from '../src/sim/rivalBattle';
import { corpsTroops } from '../src/sim/campaign';
import { newDiplo } from '../src/sim/diplomacy';
import { setTale, REAVERS } from '../src/sim/tale';

/**
 * En jeu, nos troupes sans ordre tiennent leur place (`step(dt, false, false)`) : l'assaut du port ne se gagne plus sans un
 * clic (retour de l'auteur du 12 déc. 2026). Le camp attaqué se défend encore de lui-même. Envoyées sur l'objectif (`auto`,
 * ce que fait un joueur), elles gagnent comme avant
 */
function carte(seed: number, pirates: boolean) {
  setMapSize(ARCH_N);
  const w = new World();
  w.seed = seed;
  if (pirates) { newWorld(w, CONTINENT, seed, GEN_ARCH, 'continent', false, false, 'pirates'); w.isles!.kind = 'pirates'; }
  else newWorld(w, CONTINENT, seed, GEN_ARCH);
  return w;
}
const bataille = (w: World, pirates: boolean, kind: BattleKind) => {
  return new RivalBattle(w, pirates ? REAVERS : 'asie', 3, false, corpsTroops(newDiplo(), 3, 0), [], undefined, { kind, held: ['plage'], raid: kind === 'defend' ? 2 : 0 });
};
/** Joue `s` secondes ; `auto` : les troupes marchent sur l'objectif (les choix, s'il y en a, pris par défaut) */
const joue = (b: RivalBattle, s: number, auto: boolean) => { for (let t = 0; t < s && !b.outcome; t += 0.25) { b.step(0.25, auto, true); b.news.length = 0; } };

describe('la bataille sans ordre', () => {
  afterAll(() => { setMapSize(MAIN_N); setTale(null); });

  it.each([[2026, true], [11, false]] as [number, boolean][])('graine %i (pirates : %s) : le port ne tombe pas sans ordre, il tombe les troupes envoyées', (seed, pirates) => {
    setTale(pirates ? ({ isles: { kind: 'pirates' } } as any) : null);
    const w = carte(seed, pirates);
    const sans = bataille(w, pirates, 'port');
    const nous = sans.troops().length;
    joue(sans, 300, false);
    expect(sans.outcome).not.toBe('won');
    expect(sans.current).toBe('port');
    // (elles ne se sont pas fait tuer à attendre : elles tiennent et se défendent)
    expect(sans.troops().length).toBeGreaterThan(nous * 0.5);
    const avec = bataille(w, pirates, 'port');
    joue(avec, 300, true);
    expect(avec.outcome).toBe('won');
  }, 120000);

  it('la tour et le mouillage extérieur ne tombent pas sans un seul ordre, même avec un gros corps (retour n° 10)', () => {
    setTale({ isles: { kind: 'pirates' } } as any);
    const w = carte(2026, true);
    for (const kind of ['port', 'tour'] as BattleKind[]) {
      const b = new RivalBattle(w, REAVERS, 3, false, corpsTroops(newDiplo(), 3, 40), [], undefined, { kind, held: ['plage'], raid: 0 });
      joue(b, 300, false);
      expect(b.outcome, kind).not.toBe('won');
      expect(b.current, kind).toBe(kind);
    }
  }, 120000);

  it('le camp attaqué se défend de lui-même', () => {
    setTale(null);
    const b = bataille(carte(11, false), false, 'defend');
    joue(b, 300, false);
    expect(b.outcome).toBe('won');
  }, 120000);
});

describe('les chars de l’armée moderne', () => {
  it('dès le Moderne, un char pour huit fantassins, en plus, en tête', () => {
    const corps = corpsTroops(newDiplo(), 4, 20);
    const t = withTanks(corps, TANK_AGE);
    const melee = corps.filter((k) => k === 'knight').length;
    expect(t.filter((k) => k === 'cavalry').length).toBe(Math.round(melee / TANK_SHARE));
    expect(t.length).toBe(corps.length + Math.round(melee / TANK_SHARE));
    expect(t[0]).toBe('cavalry');
    expect(withTanks(corps, TANK_AGE - 1)).toEqual(corps);
    expect(withTanks(t, TANK_AGE)).toEqual(t);
  });

  it('la bataille du repaire au Moderne débarque ses chars', () => {
    setTale({ isles: { kind: 'pirates' } } as any);
    const b = new RivalBattle(carte(2026, true), REAVERS, 4, false, corpsTroops(newDiplo(), 4, 20), [], undefined, { kind: 'epic', held: ['plage', 'port', 'tour'], epic: { scheme: 'force', sea: 'won', air: false, battery: false } });
    expect(b.troops().filter((u) => u.kind === 'cavalry').length).toBeGreaterThan(0);
  }, 120000);
});
