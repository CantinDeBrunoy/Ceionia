import { describe, it, expect, afterEach } from 'vitest';
import { setTale } from '../src/sim/tale';
import { VOY_ACT2, VOY_ACT2_PIRATES, voyAct, voyCaptionAt, voyVeilAt, actTotal } from '../src/voyageCine';
import { PIRATE_ISLE } from '../src/world/archipelago';
import { isleKindFor } from '../src/world/expand';
import { tr, setLang } from '../src/i18n';
import '../src/i18n/en/pirates';

/** Le survol d'arrivée de l'île des pirates et l'interrupteur (docs/histoire-pirates-mahina.md, vague 6) */
afterEach(() => setTale(null));

describe("le survol de l'île des pirates", () => {
  it('ses plans sur la carte pirate, ceux des deux îles ailleurs', () => {
    expect(voyAct()).toBe(VOY_ACT2);
    setTale({ isles: { kind: 'pirates' } } as any);
    expect(voyAct()).toBe(VOY_ACT2_PIRATES);
    expect(VOY_ACT2_PIRATES.map((p) => p.id)).toEqual(['lair', 'cove', 'asie', 'home']);
    expect(actTotal(VOY_ACT2_PIRATES)).toBeLessThan(30);
  });

  it('ses bandeaux : le repaire, la crique, les Septi, jamais les Sablais ni les Jadéens', () => {
    const seen: string[] = [];
    for (let t = 0; t < actTotal(VOY_ACT2_PIRATES); t += 0.25) {
      const c = voyCaptionAt(VOY_ACT2_PIRATES, t);
      if (c && !seen.includes(c.text)) seen.push(c.text);
    }
    expect(seen).toEqual(['Une île de falaises grises', 'Une crique fermée par les rochers', 'Une île verte, son lagon et sa chute']);
    for (const s of seen) expect(s).not.toMatch(/mosquée|pagode|jonque|Sablais|Jadéens/);
  });

  it('un fondu au noir à chaque coupe de ses plans', () => {
    expect(voyVeilAt(7, true, VOY_ACT2_PIRATES).black).toBeCloseTo(1);
    expect(voyVeilAt(13.5, true, VOY_ACT2_PIRATES).black).toBeCloseTo(1);
    expect(voyVeilAt(3.5, true, VOY_ACT2_PIRATES).black).toBe(0);
  });

  it('ses textes en anglais', () => {
    setLang('en', false);
    try { for (const t of ['Une île de falaises grises', 'Leurs navires y guettent la passe', 'Les Septi, un peuple de pêcheurs']) expect(tr(t)).not.toBe(t); }
    finally { setLang('fr', false); }
  });
});

describe("l'interrupteur", () => {
  it("est ouvert : une partie polynésienne reçoit l'île des pirates, une partie européenne garde les deux îles rivales", () => {
    expect(PIRATE_ISLE).toBe(true);
    expect(isleKindFor({ civ: 'polynesiens' })).toBe('pirates');
    expect(isleKindFor({ civ: 'europe' })).toBeUndefined();
  });
});
