import { describe, it, expect, beforeAll } from 'vitest';
import { setMapSize, World } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { GEN } from '../src/world/continent';
import { War } from '../src/sim/war';
import { BaseEvent } from '../src/sim/hellBase';
import { troopStats, troopKit, TroopKind } from '../src/sim/army';
import { nextGoal } from '../src/sim/objective';

/**
 * La zone 5 (Forêt de cristaux) au Moderne, avec une armée raisonnable (testeur des Enfers, 27 nov. 2026 : infranchissable avec
 * 21 troupes, les contre-attaques de 37 à 46 démons reprenaient les zones derrière l'armée). Les zones 1 à 4 conquises, le camp
 * dressé sur les ruines de la forteresse 4 (avec infirmerie, forge et caserne avancée), l'armée part à l'assaut de l'objectif à
 * chaque sortie, comme un joueur qui fait un clic droit sur le 🎯
 */
describe('l’équilibre de la zone 5 au Moderne', () => {
  beforeAll(() => setMapSize(192));
  const AGE = 4, MIX: TroopKind[] = ['soldier', 'soldier', 'archer', 'knight'];
  const tick = (war: War, s: number, until: () => boolean) => { for (let i = 0; i < s * 10; i++) { war.update(0.1, AGE); if (until()) return true; } return false; };

  function front(n: number, seed: number) {
    const w = new World();
    newWorld(w, 3, seed, GEN);
    w.difficulty = 'normal';
    w.portalWoken = true;
    w.wood = w.stone = w.ore = 1e6;
    const war = new War(w);
    war.wake(); war.welcome(AGE); war.hellInView = true;
    war.army.troops.length = 0;
    for (let i = 0; i < n; i++) {
      const k = MIX[i % 4], st = troopStats(k, AGE);
      war.army.troops.push({ id: war.army.nextId++, kind: k, hp: st.hp, maxHp: st.hp, where: 'hell', heal: 0, gear: [...troopKit(k, AGE).gear], gift: true });
    }
    tick(war, 1, () => false);
    const f = war.faction!, b = war.base!;
    for (let z = 1; z <= 4; z++) { for (const s of f.standing(z)) if (s.side === 'hell') f.damage(s, 1e6, -1); for (const u of f.garrison(z)) u.hp = 0; }
    tick(war, 1, () => false);
    const camp = b.camp(4)!;
    for (const k of ['infirmary', 'smithy', 'post'] as const) { const p = b.spotNear(k, camp.site.x, camp.site.z - 3, 8); if (p) b.build(k, p[0], p[1]); }
    for (const u of war.troopsIn(f)) { u.x = camp.site.x; u.z = camp.site.z - 2; }
    // (les événements de la base, avant que la guerre en fasse des nouvelles)
    const seen: BaseEvent[] = [], push = b.events.push.bind(b.events);
    b.events.push = (...es: BaseEvent[]) => { seen.push(...es); return push(...es); };
    return { war, f, b, seen };
  }

  function siege(n: number, seed: number) {
    const { war, f, seen } = front(n, seed);
    const fort = f.standing(5).find((s) => s.kind === 'fortress')!;
    let sorties = 0, t = 0, ready = true, goal = '';
    tick(war, 1800, () => {
      t += 0.1;
      if (fort.down) return true;
      const us = war.troopsIn(f), idle = us.every((u) => !u.order && u.state === 'idle');
      if (ready && us.length >= n * 0.8 && idle) {
        sorties++; ready = false;
        const g = nextGoal(f, [us[0].x, us[0].z]); goal = `${g.kind}${g.x}`;
        f.order(us.map((u) => u.id), { kind: 'attack', x: g.x!, z: g.z! });
      } else if (!ready && us.length) {
        const g = nextGoal(f, [us[0].x, us[0].z]), key = `${g.kind}${g.x}`;
        if (key !== goal) { goal = key; f.order(us.map((u) => u.id), { kind: 'attack', x: g.x!, z: g.z! }); }
      }
      if (us.length < n * 0.3 || (us.length && idle)) ready = true;
      return false;
    });
    return { won: fort.down, sorties, t, seen };
  }

  // mesuré le 10 déc. 2026 (deux mondes) : 8 troupes, 8 sorties ; 10 : 7 et 8 ; 12 : 4 ; 16 : 2 et 3 ; 21 : 1 et 2. Avant, avec
  // 10 troupes, 8 à 11 sorties et la zone 4 reperdue deux ou trois fois pendant le siège
  for (const seed of [2026, 7]) for (const [n, most] of [[10, 10], [21, 3]]) it(`${n} troupes passent la zone 5 en ${most} sorties au plus, sans perdre la zone 4 (monde ${seed})`, () => {
    const r = siege(n, seed);
    expect(r.won).toBe(true);
    expect(r.sorties).toBeLessThanOrEqual(most);
    expect(r.seen.some((e) => e.type === 'zoneLost')).toBe(false);
  }, 120000);

  it('vingt et une troupes au camp de la zone 4 repoussent les contre-attaques (elles en avaient 1,5 fois la puissance)', () => {
    for (const seed of [2026, 7]) {
      const { war, seen } = front(21, seed);
      tick(war, 1000, () => false);
      expect(seen.filter((e) => e.type === 'counterEnd').length, `monde ${seed}`).toBeGreaterThanOrEqual(2);
      expect(seen.some((e) => e.type === 'zoneLost'), `monde ${seed}`).toBe(false);
    }
  }, 120000);
});
