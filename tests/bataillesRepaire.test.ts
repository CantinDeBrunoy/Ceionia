import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N } from '../src/world/archipelago';
import { RivalBattle, BATTLE_LIMIT, EPIC_CAP, SCHEMES, type BattleKind, type EpicOpts } from '../src/sim/rivalBattle';
import { corpsTroops } from '../src/sim/campaign';
import { GARRISON_MEN } from '../src/sim/concession';
import { newDiplo } from '../src/sim/diplomacy';
import { lairTown } from '../src/world/lairTown';
import { lairPlan } from '../src/world/pirateLair';
import { inPoly } from '../src/world/rivalTown';
import { setTale, REAVERS } from '../src/sim/tale';

/**
 * Les batailles à terre de l'île des pirates (`docs/histoire-pirates-mahina.md`) : le repaire de Coque-Noire tient lieu de ville
 * (`world/lairTown.ts`). Le débarquement sur la plage extérieure, tenir le camp, le village sur pilotis, la tour, puis la
 * bataille du repaire (la porte de la gorge, les remparts, la Grande Épave) : chacune se joue jusqu'au bout et se gagne sans
 * ordre, sur plusieurs cartes
 */
const SEEDS = [2026, 7, 42];
const cache = new Map<number, World>();
function pirates(seed: number) {
  if (!cache.has(seed)) {
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = seed;
    newWorld(w, CONTINENT, seed, GEN_ARCH, 'continent', false, false, 'pirates');
    w.isles!.kind = 'pirates';
    cache.set(seed, w);
  }
  return cache.get(seed)!;
}
beforeAll(() => { setMapSize(ARCH_N); });
afterAll(() => { setMapSize(MAIN_N); setTale(null); });

const run = (b: RivalBattle) => {
  let max = 0;
  for (let t = 0; t < BATTLE_LIMIT + 10 && !b.outcome; t += 0.25) { b.step(0.25); max = Math.max(max, b.living()); b.news.length = 0; }
  return max;
};

describe('le repaire comme ville', () => {
  it.each(SEEDS)('graine %i : la porte de la gorge sur les remparts, la Grande Épave dedans, le port et la tour dehors', (seed) => {
    const w = pirates(seed), t = lairTown(w, REAVERS)!, lp = lairPlan(w)!;
    expect(t).not.toBeNull();
    expect(lairTown(w, 'asie')).toBeNull();
    const gate = lp.lots.find((l) => l.kind === 'gate')!, hulk = lp.lots.find((l) => l.kind === 'hulk')!;
    expect(t.gates.filter((g) => g !== null).length).toBe(1);
    const [a, b] = [t.wall[0], t.wall[1]];
    expect(Math.hypot((a[0] + b[0]) / 2 - gate.x, (a[1] + b[1]) / 2 - gate.z)).toBeLessThan(0.01);
    expect(inPoly(hulk.x, hulk.z, t.wall)).toBe(true);
    expect(inPoly(t.points.port[0], t.points.port[1], t.wall)).toBe(false);
    expect(t.points.tour).toBeDefined();
    expect(inPoly(t.points.tour![0], t.points.tour![1], t.wall)).toBe(false);
  }, 60000);
});

describe('les batailles à terre du repaire', () => {
  beforeAll(() => setTale({ isles: { kind: 'pirates' } } as any));
  const KINDS: [BattleKind, number][] = [['landing', 2], ['defend', 2], ['port', 3], ['tour', 3]];

  it.each(SEEDS)('graine %i : le débarquement, le camp, le port, la tour se gagnent sans ordre', (seed) => {
    const w = pirates(seed);
    for (const [kind, age] of KINDS) {
      const held = kind === 'landing' ? [] : kind === 'defend' ? ['plage'] : ['plage', ...(kind === 'tour' ? ['port'] : [])];
      const troops = corpsTroops(newDiplo(), age, 0);
      const b = new RivalBattle(w, REAVERS, age, false, troops, [], undefined, { kind, held: held as any, raid: kind === 'defend' ? 2 : 0 });
      run(b);
      expect(b.outcome, `${seed} ${kind}`).toBe('won');
    }
  }, 240000);

  it.each(SEEDS)('graine %i : la bataille du repaire se gagne sans ordre, chaque plan, sous la limite d’unités', (seed) => {
    const w = pirates(seed), corps = () => corpsTroops(newDiplo(), 4, GARRISON_MEN);
    for (const scheme of SCHEMES) {
      const epic: EpicOpts = { scheme, sea: 'won', air: scheme === 'force', battery: scheme === 'siege' };
      const b = new RivalBattle(w, REAVERS, 4, false, corps(), [], undefined, { kind: 'epic', held: ['plage', 'port', 'tour'], epic });
      expect(b.plan).toEqual(['passage', 'remparts', 'palais']);
      const max = run(b);
      expect(b.outcome, `${seed} ${scheme}`).toBe('won');
      expect(max).toBeLessThanOrEqual(EPIC_CAP);
    }
  }, 240000);
});
