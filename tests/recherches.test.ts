import { describe, it, expect, beforeAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { Sim } from '../src/sim/sim';
import { Expeditions } from '../src/sim/expeditions';
import { Agents } from '../src/sim/agents';
import { MISSIONS } from '../src/sim/missions';
import { KINDS, KindId } from '../src/build/catalog';
import { perkYield } from '../src/sim/legacy';
import { tr, setLang } from '../src/i18n';
import '../src/i18n/en';
import {
  RESEARCHES, ResearchId, researchOffers, startResearch, stepResearch, researchLeft, lineDone, lineOfKind, readResearchState, newResearchState,
  researchEmpty, researchYield, researchHousing, researchHealth, researchFields, researchWork, researchRisk, researchCraft,
} from '../src/sim/research';

/** Un monde plat avec ces bâtiments posés en rang, à cet âge */
function flat(list: [KindId, number][] = []) {
  const w = new World();
  w.heights.fill(1);
  let x = 6;
  for (const [k, age] of list) { w.place(k, x, 10, 0, true, age, false); x += KINDS[k].size + 1; }
  return w;
}
const doneAll = (w: World, ids: ResearchId[]) => { w.research.done.push(...ids); };

describe('recherches de l’école et du laboratoire', () => {
  beforeAll(() => setMapSize(96));

  it('la liste : des ids uniques, des durées et des âges sensés, des paliers dans la même lignée', () => {
    expect(new Set(RESEARCHES.map((r) => r.id)).size).toBe(RESEARCHES.length);
    for (const r of RESEARCHES) {
      expect(r.days).toBeGreaterThan(0);
      expect(r.line === 'school' ? r.age <= 2 : r.age >= 3).toBe(true);
      if (r.need) expect(RESEARCHES.find((x) => x.id === r.need)!.line).toBe(r.line);
      // pas de « ; » dans les textes du jeu
      for (const t of [r.name, r.bonus, r.text]) expect(t).not.toContain(';');
    }
    expect(lineOfKind('school')).toBe('school');
    expect(lineOfKind('lab')).toBe('lab');
    expect(lineOfKind('research')).toBe('lab');
    expect(lineOfKind('house')).toBeNull();
  });

  it('la carte propose trois recherches adaptées à l’âge, les plus récentes d’abord', () => {
    const s = newResearchState();
    expect(researchOffers(s, 'school', 0).map((r) => r.id)).toEqual(['wood1', 'stone1', 'huts']);
    expect(researchOffers(s, 'lab', 2)).toEqual([]);
    expect(researchOffers(s, 'school', 2).map((r) => r.id)).toEqual(['forge', 'irrigation', 'herbs']);
    // un palier vient après le précédent
    s.done.push('wood1');
    expect(researchOffers(s, 'school', 2).map((r) => r.id)).toEqual(['wood2', 'forge', 'irrigation']);
    expect(researchOffers(newResearchState(), 'lab', 5).map((r) => r.id)).toEqual(['robots', 'kilns', 'fertilizer']);
  });

  it('on en lance une par lignée, elle avance avec les jours, se met en pause sans son bâtiment, finit', () => {
    const s = newResearchState();
    expect(startResearch(s, 'irrigation', 0)).toBe(false); // un âge à venir
    expect(startResearch(s, 'metal', 5)).toBe(false); // pas parmi les trois proposées
    expect(startResearch(s, 'robots', 5)).toBe(true);
    expect(startResearch(s, 'huts', 0)).toBe(true);
    expect(startResearch(s, 'wood1', 0)).toBe(false); // l'école cherche déjà
    // sans laboratoire, la métallurgie attend ; l'école avance
    expect(stepResearch(s, 1, (l) => l === 'school')).toEqual([]);
    expect(s.cur.lab!.t).toBe(0);
    expect(researchLeft(s, 'school')).toMatchObject({ k: 0.5, days: 1 });
    const done = stepResearch(s, 1.01, () => true);
    expect(done.map((r) => r.id)).toEqual(['huts']);
    expect(s.cur.lab!.t).toBeCloseTo(1.01);
    expect(s.done).toEqual(['huts']);
    expect(s.cur.school).toBeUndefined();
    expect(researchLeft(s, 'school')).toBeNull();
    // une recherche faite ne se propose plus
    expect(researchOffers(s, 'school', 0).map((r) => r.id)).toEqual(['wood1', 'stone1']);
    expect(lineDone(s, 'school')).toBe(false);
    s.done.push(...RESEARCHES.filter((r) => r.line === 'school').map((r) => r.id));
    expect(lineDone(s, 'school')).toBe(true);
  });

  it('sans recherche, rien ne change : chaque bonus vaut 1 ou 0', () => {
    const w = flat();
    for (const k of Object.keys(KINDS) as KindId[]) {
      expect(researchYield(w, k)).toBe(1);
      expect(researchHousing(w, k)).toBe(0);
      expect(researchHealth(w, k)).toBe(1);
      expect(perkYield(w, k)).toBe(1);
    }
    expect(researchFields(w)).toBe(1);
    expect(researchWork(w)).toBe(1);
    expect(researchRisk(w)).toBe(1);
    expect(researchCraft(w)).toBe(1);
    // et une vieille partie sans le champ `research` (ou un objet sans lui) non plus
    expect(perkYield({ exp: { perks: [] } }, 'lumber')).toBe(1);
  });

  it('la production : bois, pierre, minerai, briques, et la robotique pour tous', () => {
    const w = flat();
    doneAll(w, ['wood1', 'stone1']);
    expect(perkYield(w, 'lumber')).toBeCloseTo(1.15);
    expect(perkYield(w, 'quarry')).toBeCloseTo(1.15);
    doneAll(w, ['wood2', 'stone2', 'metal', 'kilns']);
    expect(researchYield(w, 'lumber')).toBeCloseTo(1.3);
    expect(researchYield(w, 'quarry')).toBeCloseTo(1.3);
    expect(researchYield(w, 'mine')).toBeCloseTo(1.2);
    expect(researchYield(w, 'brickworks')).toBeCloseTo(1.2);
    doneAll(w, ['robots']);
    expect(researchYield(w, 'lumber')).toBeCloseTo(1.45);
    expect(researchYield(w, 'mine')).toBeCloseTo(1.35);
    expect(researchYield(w, 'farm')).toBe(1);
    // (le bonus se cumule aux savoir-faire des expéditions)
    w.exp.perks.push('sulfur');
    expect(perkYield(w, 'mine')).toBeCloseTo(1.3 * 1.35);
  });

  it('les maisons logent un habitant de plus par palier, et seulement elles', () => {
    const w = flat([['house', 0], ['house', 0], ['farm', 0]]);
    const sim = new Sim(w);
    sim.update(0, 1);
    const cap = sim.housing.cap;
    expect(cap).toBe(6);
    doneAll(w, ['huts']);
    sim.recalc();
    expect(sim.housing.cap).toBe(cap + 2);
    doneAll(w, ['concrete']);
    sim.recalc();
    expect(sim.housing.cap).toBe(cap + 4);
    expect(researchHousing(w, 'manor')).toBe(2);
    expect(researchHousing(w, 'arcology')).toBe(0);
  });

  it('les soins des lieux de soins et la récolte des champs', () => {
    const w = flat([['health', 1]]);
    const sim = new Sim(w);
    sim.update(0, 1);
    const he = sim.health.cap;
    expect(he).toBe(45);
    doneAll(w, ['herbs']);
    sim.recalc();
    sim.update(0, 1);
    expect(sim.health.cap).toBeCloseTo(45 * 1.2);
    doneAll(w, ['vaccines']);
    expect(researchHealth(w, 'health')).toBeCloseTo(1.4);
    expect(researchHealth(w, 'temple')).toBe(1);
    doneAll(w, ['irrigation', 'fertilizer']);
    expect(researchFields(w)).toBeCloseTo(1.3);
  });

  it('les expéditions : plus sûres avec la radio, plus rapides sur place, l’équipement plus vite fabriqué', () => {
    const w = flat();
    const ex = new Expeditions(w, new Agents(w), () => 100);
    const c = MISSIONS[0].choices[0], base = ex.riskOf(c);
    doneAll(w, ['radio']);
    expect(ex.riskOf(c)).toBeCloseTo(base * 0.9);
    doneAll(w, ['maps']);
    expect(researchWork(w)).toBeCloseTo(1.15);
    doneAll(w, ['engines']);
    expect(researchWork(w)).toBeCloseTo(1.3);
    // la fabrication : une seconde de travail en vaut 1,25 avec la forge
    const s = w.exp;
    s.craft.push('spear');
    const g = s.craft[0];
    const before = s.gear[g] ?? 0;
    s.craftT = 0;
    doneAll(w, ['forge']);
    expect(researchCraft(w)).toBe(1.25);
    ex.craftStep(1);
    expect(s.craftT).toBeCloseTo(1.25);
    expect(s.gear[g] ?? 0).toBe(before);
  });

  it('sauvegarde : en cours et finies se gardent, une vieille partie se charge sans recherche', () => {
    const w = flat();
    expect('research' in (w.toJSON() as object)).toBe(false);
    w.research.done.push('wood1', 'huts');
    w.research.cur.school = { id: 'irrigation', t: 0.7 };
    const w2 = new World();
    w2.fromJSON(JSON.parse(JSON.stringify(w.toJSON())));
    expect(w2.research.done).toEqual(['wood1', 'huts']);
    expect(w2.research.cur.school).toEqual({ id: 'irrigation', t: 0.7 });
    // une vieille sauvegarde (sans le champ) : aucune recherche
    const old = JSON.parse(JSON.stringify(flat().toJSON()));
    delete old.research;
    const w3 = new World();
    w3.fromJSON(old);
    expect(researchEmpty(w3.research)).toBe(true);
    // une sauvegarde abîmée : ce qui ne se comprend pas est laissé
    expect(readResearchState({ done: ['wood1', 'nope', 'wood1'], cur: { school: { id: 'metal', t: 1 }, lab: { id: 'metal', t: -3 } } }))
      .toEqual({ done: ['wood1'], cur: { lab: { id: 'metal', t: 0 } } });
    expect(readResearchState(null)).toEqual(newResearchState());
  });

  it('tous les textes ont leur anglais', () => {
    setLang('en', false);
    try {
      for (const r of RESEARCHES) for (const t of [r.name, r.bonus, r.text]) if (!['Irrigation', 'Forge', 'Radio'].includes(t)) expect(tr(t)).not.toBe(t);
      for (const t of ['Recherches de l’école', 'Recherches du laboratoire', 'Choisir une recherche', 'Recherche finie : {name}', 'Recherches faites ({n})', '{pct} % · encore {t}']) expect(tr(t)).not.toBe(t);
    } finally { setLang('fr', false); }
  });
});
