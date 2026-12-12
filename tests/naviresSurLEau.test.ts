import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N, type People } from '../src/world/archipelago';
import { NavalBattle, type NavalChoice, type NavalKind } from '../src/sim/navalBattle';
import { navalFrame, navalWater } from '../src/render/navalBattleView';

/**
 * Les navires de la bataille navale restent sur l'eau (retours de l'auteur du 12 déc. 2026 : nos pirogues entraient dans l'île
 * des Écumeurs, et à la Vapeur, « par le large », nos cinq navires restaient coincés dans le sol). Sur la carte des pirates
 * et sur celle des deux îles rivales, chaque bataille, à chaque âge, par chaque approche : tant qu'il n'a pas fui, aucun navire
 * n'est jamais sur une case de terre
 */
const ARCHS: [string, number, 'pirates' | undefined][] = [['pirates', 93940, 'pirates'], ['pirates', 7, 'pirates'], ['pirates', 4242, 'pirates'], ['deux îles', 7, undefined], ['deux îles', 4242, undefined]];

describe('les navires de la bataille navale restent sur l’eau', () => {
  afterAll(() => setMapSize(192));
  it.each(ARCHS)('carte %s, graine %i', (_, seed, kind) => {
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = seed;
    newWorld(w, CONTINENT, seed, GEN_ARCH, 'continent', false, false, kind);
    for (const ally of ['asie', 'orient'] as People[]) {
      const rival: People = ally === 'asie' ? 'orient' : 'asie';
      for (const nk of ['strait', 'blockade', 'convoy', 'isles'] as NavalKind[]) {
        const f = navalFrame(w, nk, ally, rival);
        expect(f).not.toBeNull();
        const at = (x: number, z: number) => [f!.cx + (f!.ux * x - f!.uz * z) * f!.k, f!.cz + (f!.uz * x + f!.ux * z) * f!.k];
        for (const age of [2, 3, 4, 5])
          for (const first of nk === 'convoy' ? ['tight', 'scout'] : ['line', 'crescent', age <= 2 ? 'wind' : 'wide']) {
            const b = new NavalBattle(nk, age, [1, 1, 1, 1, 1], { seed: age, allies: 2 });
            const dry: string[] = [];
            for (let t = 0; t < 400 && !b.outcome; t += 0.25) {
              if (b.waiting) { const want = b.waiting === 1 ? (first as NavalChoice) : b.options().find((o) => !o.why)!.id; if (!b.choose(want)) b.choose(b.options().find((o) => !o.why)!.id); }
              b.step(0.25);
              for (const s of b.ships) {
                if (s.fled || s.sunk) continue;
                const [x, z] = at(s.x, s.z);
                if (!navalWater(w, x, z)) dry.push(`${nk} ${ally} âge ${age} ${first} : ${s.side} ${s.slot} à ${x.toFixed(0)}, ${z.toFixed(0)} (t ${t})`);
              }
            }
            expect(dry.slice(0, 3)).toEqual([]);
          }
      }
    }
  }, 120000);
});
