import { describe, expect, it } from 'vitest';
import { onItch } from '../src/audience';
import { rateDue, rateProgress, readRate, RATE_AFTER, RATE_AGAIN, RATE_STEPS, type RateMemo, type RateState } from '../src/ui/rateCard';
import { Sim, ageKey } from '../src/sim/sim';
import { World } from '../src/world/world';

const memo = (m: Partial<RateMemo> = {}): RateMemo => ({ t: 0, n: 0, at: 0, done: false, ...m });
const game = (s: Partial<RateState> = {}): RateState => ({ age: 1, sandbox: false, steps: 0, ...s });

describe('la carte « Noter le jeu »', () => {
  it('ne concerne que le jeu servi par itch.io', () => {
    expect(onItch('https://html.itch.zone/html/123/index.html')).toBe(true);
    expect(onItch('https://html-classic.itch.zone/html/123/index.html')).toBe(true);
    expect(onItch('https://ceionia.cantin-roquier.workers.dev/')).toBe(false);
    expect(onItch('https://pasitch.io/')).toBe(false);
    expect(onItch('http://localhost:5173/')).toBe(false);
  });

  it('à l’Antiquité, attend deux conditions de plus, quel que soit le temps de jeu', () => {
    expect(rateDue(memo({ t: 99999 }), game({ steps: RATE_STEPS - 1 }))).toBe(false);
    expect(rateDue(memo({ t: 60 }), game({ steps: RATE_STEPS }))).toBe(true);
    expect(rateDue(memo({ t: 99999 }), game({ age: 0, steps: 5 }))).toBe(false);
  });

  it('ce qui était déjà rempli en arrivant ne compte pas (en Facile, des bâtiments de la Préhistoire)', () => {
    expect(rateProgress(['house', 'farm'], ['house', 'farm'])).toBe(0);
    expect(rateProgress(['house', 'farm', 'temple', 'pop'], ['house', 'farm'])).toBe(2);
    // une condition perdue puis retrouvée n'en fait pas une de plus
    expect(rateProgress(['house'], ['house', 'pop'])).toBe(0);
  });

  it('au bac à sable et au-delà de l’Antiquité, après 20 minutes de jeu', () => {
    for (const s of [game({ sandbox: true, age: 0 }), game({ sandbox: true, age: 1 }), game({ age: 2 }), game({ age: 5 })]) {
      expect(rateDue(memo({ t: RATE_AFTER - 1 }), s)).toBe(false);
      expect(rateDue(memo({ t: RATE_AFTER }), s)).toBe(true);
    }
  });

  it('revient une seule fois, une heure de jeu plus tard, et jamais après une note', () => {
    const s = game({ steps: 5 }), shown = memo({ t: 500, n: 1, at: 500 });
    expect(rateDue(shown, s)).toBe(false);
    expect(rateDue({ ...shown, t: 500 + RATE_AGAIN - 1 }, s)).toBe(false);
    expect(rateDue({ ...shown, t: 500 + RATE_AGAIN }, s)).toBe(true);
    expect(rateDue({ ...shown, t: 500 + RATE_AGAIN, done: true }, s)).toBe(false);
    expect(rateDue(memo({ t: 1e6, n: 2, at: 500 }), s)).toBe(false);
  });

  it('lit un état absent ou abîmé comme celui d’un joueur neuf', () => {
    for (const t of [null, '', '{', 'null', '[]', '{"t":"x","n":-3,"done":1}']) expect(readRate(t)).toEqual(memo());
    expect(readRate('{"t":1200,"n":1,"at":900,"done":false}')).toEqual({ t: 1200, n: 1, at: 900, done: false });
  });

  it('les conditions relevées à l’arrivée suivent la sauvegarde, une ancienne partie n’en a pas', () => {
    const w = new World();
    expect('rateBase' in w.toJSON()).toBe(false);
    w.rateBase = ['house', 'pop'];
    const d = JSON.parse(JSON.stringify(w.toJSON())), r = new World();
    r.fromJSON(d);
    expect(r.rateBase).toEqual(['house', 'pop']);
    delete d.rateBase;
    r.fromJSON(d);
    expect(r.rateBase).toBeNull();
  });

  it('en Facile, arriver à l’Antiquité avec des bâtiments qui comptent déjà ne montre pas la carte', () => {
    const w = new World();
    w.difficulty = 'easy';
    const sim = new Sim(w);
    sim.age = 1;
    sim.counts = { house: 30, farm: 9, well: 9 };
    const met = () => sim.ageProgress()!.items.filter((i) => i.have >= i.need).map(ageKey);
    const base = met();
    expect(base.length).toBeGreaterThan(0);
    expect(rateProgress(met(), base)).toBe(0);
    const left = sim.ageProgress()!.items.filter((i) => i.kind && i.have < i.need);
    for (const i of left.slice(0, 2)) sim.counts[i.kind!] = i.need;
    expect(rateProgress(met(), base)).toBe(2);
  });
});
