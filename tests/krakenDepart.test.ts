import { describe, it, expect, beforeAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N } from '../src/world/archipelago';
import { HIGH_ISLE } from '../src/world/highIsland';
import { syncChunks } from '../src/render/vegetation';
import { Agents } from '../src/sim/agents';
import { Expeditions, OFFING_LEVELS } from '../src/sim/expeditions';
import { mulberry32 } from '../src/core/rng';

/**
 * La chasse au kraken est obligatoire pour quitter l'Antiquité, et elle se fait en haute mer : sans une côte ouverte sur le
 * large à portée du village, elle ne part pas (`lastFail`) et la partie est bloquée. Une partie neuve en a donc toujours une,
 * chez les Européens comme chez les Mahina
 */
// (vu le 23 déc. 2026 sur huit graines par peuple, toutes au premier niveau d'exigence ; trois suffisent à la suite, chaque île prend 3 s)
const SEEDS = [7, 4243, 90210];

function shore(seed: number, mahina: boolean) {
  const w = new World();
  newWorld(w, 3, seed, GEN_ARCH, mahina ? 'lagon' : 'continent', !mahina, mahina ? HIGH_ISLE : 0);
  w.updateVis();
  const [sx, sz] = w.startSpot();
  w.place('gather', sx, sz, 0);
  const ex = new Expeditions(w, new Agents(w), () => 100, mulberry32(seed)) as unknown as {
    findDest(kind: string, base: [number, number], loose: boolean, sea: boolean, len: number, hunt: number): [number, number] | null;
  };
  for (let lv = 0; lv < OFFING_LEVELS.length; lv++) {
    const d = ex.findDest('river', [sx + 1.5, sz + 1.5], false, true, 5, lv);
    if (d) return { lv, far: Math.round(Math.hypot(d[0] - sx, d[1] - sz)) };
  }
  return null;
}

describe('la chasse au kraken peut toujours partir', () => {
  beforeAll(() => { setMapSize(ARCH_N); syncChunks(); });
  for (const people of ['europe', 'mahina']) {
    it(`partie neuve, ${people} : une côte ouverte sur la haute mer`, () => {
      for (const seed of SEEDS) {
        const s = shore(seed, people === 'mahina');
        if (process.env.KRAKEN_LOG) console.log(people, seed, JSON.stringify(s));
        expect(s, `${people}, graine ${seed}`).not.toBeNull();
      }
    }, 120_000);
  }
});
