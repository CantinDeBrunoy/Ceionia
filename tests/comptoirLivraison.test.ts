import { describe, it, expect } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { Expeditions } from '../src/sim/expeditions';
import { Agents } from '../src/sim/agents';
import { YIELD } from '../src/sim/economy';
import { flowOfBuilding, ledgerOf } from '../src/sim/ledger';
import { PASSIVE, TRADE_RES, passiveChoices, passiveOf, readTradeState, saveTradeState } from '../src/sim/trade';

/** Un monde plat, et (avec `post`) un comptoir de cet âge */
function flat(post: number | null = 2) {
  setMapSize(192);
  const w = new World();
  w.heights.fill(1);
  const b = post === null ? null : w.place('tradepost', 40, 40, 0, true, post, false);
  return { w, b, ex: new Expeditions(w, new Agents(w), () => 100, () => 0.5) };
}

describe('comptoir : la livraison de chaque jour', () => {
  it('rien de choisi : rien n’arrive', () => {
    const { w, ex } = flat();
    const wood = w.wood;
    for (let t = 0; t < 100; t++) ex.update(1);
    expect(w.wood).toBe(wood);
    expect(ex.daily().wood).toBe(0);
  });

  it('la ressource choisie arrive chaque jour, au fil des heures', () => {
    const { w, ex } = flat(2);
    w.trade.passive = 'wood';
    const wood = w.wood;
    expect(ex.daily().wood).toBe(8);
    for (let t = 0; t < 50; t++) ex.update(1);
    expect(w.wood - wood).toBeCloseTo(4, 5);
    for (let t = 0; t < 50; t++) ex.update(1);
    expect(w.wood - wood).toBeCloseTo(8, 5);
  });

  it('le choix se change à tout moment : la livraison suit', () => {
    const { w, ex } = flat(3);
    w.trade.passive = 'stone';
    const s0 = w.stone, o0 = w.ore;
    for (let t = 0; t < 100; t++) ex.update(1);
    expect(w.stone - s0).toBeCloseTo(9, 5);
    w.trade.passive = 'ore';
    for (let t = 0; t < 100; t++) ex.update(1);
    expect(w.stone - s0).toBeCloseTo(9, 5);
    expect(w.ore - o0).toBeCloseTo(5, 5);
  });

  it('le carburant arrive aussi (il n’a pas de producteur dans la boucle des matériaux)', () => {
    const { w, ex } = flat(4);
    w.trade.passive = 'fuel';
    for (let t = 0; t < 100; t++) ex.update(1);
    expect(w.fuel).toBeCloseTo(3, 5);
  });

  it('pas de comptoir, pas de livraison ; deux comptoirs livrent une seule fois', () => {
    const none = flat(null);
    none.w.trade.passive = 'wood';
    expect(none.ex.daily().wood).toBe(0);
    const { w, ex } = flat(2);
    w.place('tradepost', 60, 60, 0, true, 2, false);
    w.trade.passive = 'wood';
    expect(ex.daily().wood).toBe(8);
    expect(ledgerOf(w, 'wood').prod).toEqual([{ kind: 'tradepost', n: 1, v: 8 }]);
  });

  it('la fiche du comptoir et le livre de la ressource disent la même chose que la production', () => {
    const { w, b, ex } = flat(5);
    w.trade.passive = 'brick';
    expect(flowOfBuilding(w, b!)).toEqual({ brick: 8 });
    expect(ledgerOf(w, 'brick').net).toBe(ex.daily().brick);
  });

  it('les ressources proposées suivent l’âge du comptoir, et l’or n’en fait jamais partie', () => {
    expect(passiveChoices(2)).toEqual(['wood', 'stone', 'ore']);
    expect(passiveChoices(3)).toEqual(['wood', 'stone', 'ore', 'brick']);
    expect(passiveChoices(4)).toEqual(TRADE_RES);
    expect(TRADE_RES as string[]).not.toContain('gold');
  });

  it('un petit producteur : jamais plus que la moitié du producteur de la même époque', () => {
    const maker = { wood: YIELD.lumber!.wood!, stone: YIELD.quarry!.stone!, ore: YIELD.mine!.ore!, brick: YIELD.brickworks!.brick! } as const;
    for (const r of ['wood', 'stone', 'ore', 'brick'] as const)
      for (let a = 2; a <= 5; a++) expect(passiveOf(r, a), `${r} âge ${a}`).toBeLessThanOrEqual(maker[r][a] / 2);
    expect(PASSIVE.fuel[5]).toBeLessThanOrEqual(4);
  });
});

describe('comptoir : la sauvegarde', () => {
  it('le choix est gardé', () => {
    const { w } = flat(2);
    w.trade.passive = 'ore';
    const r = new World();
    r.fromJSON(JSON.parse(JSON.stringify(w.toJSON())));
    expect(r.trade.passive).toBe('ore');
  });

  it('une vieille sauvegarde (sans le champ) se charge sans rien de choisi ; une valeur inconnue est ignorée', () => {
    expect(readTradeState({ v: 2, sat: { wood: 0.1 } }, true).passive).toBeUndefined();
    expect(readTradeState(undefined).passive).toBeUndefined();
    expect(readTradeState({ v: 2, sat: {}, passive: 'gold' }, true).passive).toBeUndefined();
    expect(saveTradeState(readTradeState({ v: 2, sat: {} }))).not.toHaveProperty('passive');
  });
});
