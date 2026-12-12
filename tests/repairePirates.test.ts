import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N } from '../src/world/archipelago';
import { lairPlan, lairCells, lairScale, type LairKind } from '../src/world/pirateLair';
import { lairGeo, lairLotState } from '../src/render/pirateLair';
import { triCount } from '../src/render/townModels';

/**
 * Le repaire de Coque-Noire (`docs/histoire-pirates-mahina.md`, vague 3) : son plan sur l'île des pirates, ses pièces à
 * chaque âge, ses budgets de triangles, ses états après la victoire
 */
const SEEDS = [2026, 7, 42, 123, 999];
const cache = new Map<number, World>();
function pirates(seed: number) {
  if (!cache.has(seed)) {
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = seed;
    newWorld(w, CONTINENT, seed, GEN_ARCH, 'continent', false, false, 'pirates');
    cache.set(seed, w);
  }
  return cache.get(seed)!;
}
afterAll(() => setMapSize(MAIN_N));

/** Le plus de triangles d'une pièce, par sorte (la Grande Épave est la plus grande : six cases de long, neuf une fois agrandie) */
const BUDGET: Partial<Record<LairKind, number>> = { hulk: 9000, flagship: 6000, ship: 4000, gate: 4500, ruin: 4500, lighthouse: 3000, gunTower: 3000 };

describe('Le repaire de Coque-Noire', () => {
  it('pas de repaire sans île des pirates', () => {
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = 2026;
    newWorld(w, CONTINENT, 2026, GEN_ARCH, 'continent');
    expect(lairPlan(w)).toBeNull();
  }, 120000);

  it.each(SEEDS)('graine %i : toutes les pièces, chacune à sa place', (seed) => {
    const w = pirates(seed), plan = lairPlan(w)!;
    expect(plan).not.toBeNull();
    const n: Record<string, number> = {};
    for (const l of plan.lots) n[l.kind] = (n[l.kind] ?? 0) + 1;
    expect(n.hulk).toBe(1);
    expect(n.gate).toBe(1);
    expect(n.lighthouse).toBe(1);
    expect(n.gunTower).toBeGreaterThanOrEqual(1);
    expect(n.ruin).toBe(1);
    expect(n.pier).toBeGreaterThanOrEqual(2);
    expect(n.ship).toBeGreaterThanOrEqual(2);
    // le vaisseau amiral de Coque-Noire, devant la Grande Épave (retour de l'auteur, 12 déc. 2026)
    expect(n.flagship).toBe(1);
    expect(n.stilt).toBeGreaterThanOrEqual(5);
    expect(n.shack).toBeGreaterThanOrEqual(10);
    expect(n.quay).toBeGreaterThanOrEqual(3);
    expect(n.walk).toBeGreaterThanOrEqual(5);
    expect(n.rampart).toBeGreaterThanOrEqual(25);
    const h = (x: number, z: number) => w.cellAvg(Math.floor(x), Math.floor(z));
    for (const l of plan.lots) {
      // sur l'eau : les pilotis, les pontons, les navires ; à terre : le reste (l'épave et les passerelles tiennent le bord)
      if (l.kind === 'stilt' || l.kind === 'pier' || l.kind === 'ship' || l.kind === 'flagship') expect(h(l.x, l.z), `${l.kind} ${l.x},${l.z}`).toBeLessThan(0.1);
      else if (!l.water && l.kind !== 'quay') expect(h(l.x, l.z), `${l.kind} ${l.x},${l.z}`).toBeGreaterThan(0.5);
    }
    // le repaire ne mord ni sur la passe, ni sur la plage de la tête de pont
    const c = plan.cove;
    for (const l of plan.lots) expect(Math.hypot(l.x - c.beach.x, l.z - c.beach.z), `${l.kind} ${seed}`).toBeGreaterThan(c.beach.r * 0.6);
    expect(lairCells(w, plan).length).toBeGreaterThan(100);
  }, 120000);

  it('le plan ne dépend que de la graine', () => {
    const a = lairPlan(pirates(42))!.lots.map((l) => `${l.kind}${l.x.toFixed(2)}${l.z.toFixed(2)}`);
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = 42;
    newWorld(w, CONTINENT, 42, GEN_ARCH, 'continent', false, false, 'pirates');
    expect(lairPlan(w)!.lots.map((l) => `${l.kind}${l.x.toFixed(2)}${l.z.toFixed(2)}`)).toEqual(a);
  }, 120000);

  it('chaque pièce à chaque âge tient dans son budget, et le repaire dans celui d’une ville', () => {
    const plan = lairPlan(pirates(2026))!;
    for (const a of [2, 3, 4, 5]) {
      let total = 0;
      const seen = new Set<string>();
      for (const l of plan.lots) {
        const t = triCount(lairGeo(l.kind, a, l.v, l.w / lairScale(l.kind), l.d / lairScale(l.kind)));
        total += t;
        if (seen.has(l.kind)) continue;
        seen.add(l.kind);
        expect(t, `${l.kind} à l'âge ${a}`).toBeGreaterThan(20);
        expect(t, `${l.kind} à l'âge ${a}`).toBeLessThan(BUDGET[l.kind] ?? 3000);
      }
      expect(total).toBeLessThan(100000);
    }
  }, 120000);

  it('vaincu : la ruine frappe la porte, l’épave, les tours ; les navires reviennent neufs', () => {
    const plan = lairPlan(pirates(2026))!, by = (k: LairKind) => plan.lots.find((l) => l.kind === k)!;
    for (const k of ['gate', 'hulk', 'lighthouse', 'gunTower'] as LairKind[]) {
      expect(lairLotState(by(k), 'ruin')).toBe('ruin');
      expect(lairLotState(by(k), 'repair')).toBe('repair');
      expect(lairLotState(by(k), null)).toBe('intact');
    }
    expect(lairLotState(by('ruin'), 'ruin')).toBe('intact');
    for (const s of plan.lots.filter((l) => l.kind === 'ship')) expect(lairLotState(s, 'repair')).toBe('intact');
    // la géométrie en ruine se fait à chaque âge
    for (const a of [2, 5]) expect(triCount(lairGeo('hulk', a, 1, 2.6, 6.2, 'ruin'))).toBeGreaterThan(100);
  }, 120000);
});
