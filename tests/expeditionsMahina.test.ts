import { describe, it, expect, afterEach } from 'vitest';
import '../src/i18n/data';
import '../src/i18n/en';
import { setCiv } from '../src/civ';
import { MISSIONS, perkName, effectSummary } from '../src/sim/missions';
import { KINDS } from '../src/build/catalog';
import { kindOffered, missionOffered } from '../src/sim/diplomacy';
import { unlockingMission } from '../src/sim/wishes';
import { Expeditions } from '../src/sim/expeditions';
import { EVENTS } from '../src/sim/events';
import { MAHINA_EVENTS, MAHINA_LEGACY, MAHINA_MISSIONS, MAHINA_PERKS, MAHINA_RETOLD, MAHINA_SWAPPED } from '../src/sim/missionsMahina';
import { i18nDuplicates, i18nEntries, setLang } from '../src/i18n';
import { World } from '../src/world/world';
import { trophiesWon } from '../src/render/trophies';

/**
 * Les expéditions des Mahina (vague 12, `docs/civ-polynesiens.md`) : cinq missions européennes ont un équivalent de même rôle
 * (même âge, statut, récompenses, difficulté, déblocage), seuls l'histoire, la bête, la scène, les textes et le trophée changent
 */

afterEach(() => { setCiv('europe'); setLang('fr', false); });

const mission = (id: string) => MISSIONS.find((m) => m.id === id)!;
/** Les textes d'une mission, lus par ses accesseurs (titre, intro, chaque choix) */
const TEXT = ['label', 'text', 'doing', 'winText', 'loseText'] as const;
function texts(id: string): string[] {
  const m = mission(id);
  return [m.title, m.intro, ...m.choices.flatMap((c) => TEXT.map((k) => c[k] as string))];
}
/** Tout ce qui n'est pas un texte : le rôle de la mission (âge, statut, récompenses, difficulté, déblocage) */
function role(id: string) {
  const m = mission(id);
  return JSON.stringify({
    id: m.id, age: m.age, mandatory: m.mandatory, legendary: (m as { legendary?: unknown }).legendary, unlocks: m.unlocks, requires: m.requires,
    choices: m.choices.map((c) => ({ party: c.party, work: c.work, risk: c.risk, danger: c.danger, carry: c.carry, win: c.win, lose: c.lose, scene: c.scene, variant: c.variant })),
  });
}

describe('les expéditions des Mahina', () => {
  it('cinq missions ont leur équivalent : le moa, le Pouākai, la raie géante, les sangliers, le grand voyage', () => {
    expect([...MAHINA_SWAPPED].sort()).toEqual(['caravel', 'dragon', 'mammoth', 'stag', 'wolf']);
    // le kraken et le mégalodon restent pour tous
    for (const id of ['kraken', 'megalodon']) expect(MAHINA_SWAPPED as readonly string[]).not.toContain(id);
  });

  it('même âge, statut, récompenses, difficulté et déblocage que leur équivalent européen', () => {
    for (const id of MAHINA_SWAPPED) {
      setCiv('europe');
      const eu = role(id);
      setCiv('polynesiens');
      expect(role(id), id).toBe(eu);
      expect(mission(id).choices.length).toBe(MAHINA_MISSIONS[id].choices.length);
    }
  });

  it('les textes, l’icône changent avec le peuple, et reviennent en Europe', () => {
    for (const id of MAHINA_SWAPPED) {
      setCiv('europe');
      const eu = texts(id), icon = mission(id).icon;
      setCiv('polynesiens');
      const ma = texts(id);
      expect(ma[0]).toBe(MAHINA_MISSIONS[id].title);
      expect(mission(id).icon).not.toBe(icon);
      // le titre, l'intro et chaque issue racontent une autre histoire
      expect(ma[0]).not.toBe(eu[0]);
      expect(ma[1]).not.toBe(eu[1]);
      setCiv('europe');
      expect(texts(id)).toEqual(eu);
      expect(mission(id).icon).toBe(icon);
    }
    // les autres missions ne bougent pas
    setCiv('europe');
    const k = texts('kraken');
    setCiv('polynesiens');
    expect(texts('kraken')).toEqual(k);
  });

  it('la raie géante se chasse en mer, dans le lagon ; le cerf blanc reste en forêt', () => {
    setCiv('europe');
    expect(mission('stag').choices.map((c) => c.dest)).toEqual(['forest', 'forest']);
    expect(mission('stag').choices.some((c) => c.sea)).toBe(false);
    setCiv('polynesiens');
    for (const c of mission('stag').choices) { expect(c.dest).toBe('river'); expect(c.sea).toBe(true); }
  });

  it('les savoir-faire gagnés gardent leur id, seul leur nom change', () => {
    setCiv('polynesiens');
    for (const [id, name] of Object.entries(MAHINA_PERKS)) expect(perkName(id)).toBe(name);
    const won = effectSummary(mission('mammoth').choices[0].win);
    expect(won).toContain('plumes de moa');
    setCiv('europe');
    expect(perkName('stag')).not.toBe(MAHINA_PERKS.stag);
  });

  it('les imprévus de ces expéditions ont leur version mahina', () => {
    for (const id of Object.keys(MAHINA_EVENTS)) {
      const e = EVENTS.find((x) => x.id === id)!;
      setCiv('europe');
      const eu = [e.title, e.text, ...e.options.map((o) => o.label)];
      setCiv('polynesiens');
      const ma = [e.title, e.text, ...e.options.map((o) => o.label)];
      expect(ma[0], id).not.toBe(eu[0]);
      expect(ma.length).toBe(eu.length);
    }
  });

  it('sauvegarde : une expédition faite compte pour son équivalent, dans les deux sens', () => {
    for (const [from, to] of [['europe', 'polynesiens'], ['polynesiens', 'europe']] as const) {
      const w = new World();
      w.civ = from;
      w.exp.done.push('mammoth', 'dragon', 'stag', 'wolf', 'caravel');
      w.exp.tries.mammoth = [2, 1, 1, 0];
      w.exp.perks.push('stag', 'furs');
      const d = JSON.parse(JSON.stringify(w.toJSON()));
      const w2 = new World();
      w2.fromJSON(d);
      w2.civ = to;
      setCiv(to);
      // la même clé : réussie dans une partie, réussie dans l'autre ; la mesure des essais (`exp.tries`) garde ses clés
      for (const id of MAHINA_SWAPPED) expect(w2.exp.done).toContain(mission(id).id);
      expect(w2.exp.tries.mammoth).toEqual([2, 1, 1, 0]);
      expect(trophiesWon(w2.exp)).toEqual(expect.arrayContaining(['mammoth', 'dragon', 'stag']));
    }
  });

  it('textes sans « ; », en français et en anglais, tous traduits sans doublon', () => {
    const all: string[] = [];
    for (const m of Object.values(MAHINA_MISSIONS)) all.push(m.title, m.intro, ...m.choices.flatMap((c) => TEXT.map((k) => c[k])));
    for (const e of Object.values(MAHINA_EVENTS)) all.push(e.title, e.text, ...e.options.flatMap((o) => [o.label, o.text].filter((x): x is string => !!x)));
    all.push(...Object.values(MAHINA_PERKS));
    const en = i18nEntries();
    for (const fr of all) {
      expect(fr, fr).not.toContain(';');
      const t = en.get(fr);
      expect(t, `sans traduction : ${fr}`).toBeDefined();
      expect(t!, t).not.toContain(';');
    }
    expect(i18nDuplicates()).toEqual([]);
    // en anglais, la partie mahina lit bien les textes traduits
    setLang('en', false);
    setCiv('polynesiens');
    expect(mission('mammoth').title).toBe(en.get(MAHINA_MISSIONS.mammoth.title));
  });
});

describe('les missions racontées à la mahina (lot du 12 déc. 2026)', () => {
  const RETOLD = ['herd', 'flint', 'honey', 'seeds', 'pugilat', 'mine', 'brewer', 'spice', 'railway', 'coal', 'motorcar', 'flight', 'oil'];
  /** Le rôle, sans l'espèce des bêtes ramenées (des cochons chez les Mahina) */
  const roleNoHerd = (id: string) => role(id).replace(/"kinds":\[[^\]]*\]/g, '"kinds":[n]');

  it('treize missions ont leurs textes mahina, avec les mêmes choix', () => {
    expect(Object.keys(MAHINA_RETOLD).sort()).toEqual([...RETOLD].sort());
    for (const id of RETOLD) expect(MAHINA_RETOLD[id].choices.length, id).toBe(mission(id).choices.length);
  });

  it('mêmes règles, mêmes gains, même déblocage : seuls les textes et l’icône changent', () => {
    for (const id of RETOLD) {
      setCiv('europe');
      const eu = roleNoHerd(id), t = texts(id);
      setCiv('polynesiens');
      expect(roleNoHerd(id), id).toBe(eu);
      expect(mission(id).title).toBe(MAHINA_RETOLD[id].title);
      expect(texts(id).join('|'), id).not.toBe(t.join('|'));
    }
    setCiv('europe');
    expect(mission('seeds').title).toBe('Le blé des collines');
  });

  it('apprivoiser des bêtes : des cochons, autant de bêtes qu’en Europe, pas de moutons', () => {
    const herd = () => mission('herd').choices.map((c) => c.win.flatMap((e) => (e.t === 'herd' ? e.kinds : [])));
    const eu = herd();
    setCiv('polynesiens');
    const ma = herd();
    expect(ma.map((k) => k.length)).toEqual(eu.map((k) => k.length));
    expect(new Set(ma.flat())).toEqual(new Set(['pig']));
    expect(effectSummary(mission('herd').choices[0].win)).not.toMatch(/mouton/);
    // (le même tableau d'une lecture à l'autre)
    expect(mission('herd').choices[0].win).toBe(mission('herd').choices[0].win);
    setCiv('europe');
    expect(herd()).toEqual(eu);
  });

  it('les bâtiments ouverts citent le titre mahina, l’européen revient en Europe', () => {
    setCiv('polynesiens');
    expect(KINDS.apiary.perk).toContain('« La sève du cocotier »');
    expect(KINDS.mine.perk).toContain('« La carrière de basalte »');
    expect(KINDS.tavern.perk).toContain('« Le maître du kava »');
    expect(KINDS.refinery.perk).toContain('« L’or noir du lagon »');
    expect(perkName('seeds')).toBe('boutures de taro : champs +30 %');
    setLang('en', false);
    expect(KINDS.mine.perk).toContain('“The Basalt Quarry”');
    setLang('fr', false);
    setCiv('europe');
    expect(KINDS.mine.perk).toContain('« Le filon de la montagne »');
  });

  it('textes sans « ; », tous traduits', () => {
    const en = i18nEntries();
    for (const m of Object.values(MAHINA_RETOLD)) {
      for (const fr of [m.title, m.intro, ...m.choices.flatMap((c) => TEXT.map((k) => c[k]))]) {
        expect(fr, fr).not.toContain(';');
        expect(en.get(fr), `sans traduction : ${fr}`).toBeDefined();
        expect(en.get(fr)!, fr).not.toContain(';');
      }
    }
    for (const fr of Object.values(MAHINA_LEGACY)) expect(en.get(fr), fr).toBeDefined();
    expect(i18nDuplicates()).toEqual([]);
  });
});

describe('les cartes de déblocage d’une partie mahina', () => {
  it('l’enclos, la taverne, l’écurie, la statue et la mare ont leur nom mahina là où l’européen jurait', () => {
    setCiv('polynesiens');
    expect(KINDS.pen.names.slice(2, 4)).toEqual(['Parc aux cochons', 'Porcherie de la plantation']);
    expect(KINDS.tavern.names[3]).toBe('Fale du kava');
    expect(KINDS.stable.names.slice(2)).toEqual(['Cour des chevaux du pā', 'Écurie de la plantation', 'Ranch des paniolos', 'Manège de nacre']);
    expect(KINDS.statue.names[3]).toBe('Statue du navigateur');
    expect(KINDS.pond.names[2]).toBe('Étang du pā');
    setLang('en', false);
    expect(KINDS.pen.names[2]).toBe('Pig yard');
    setLang('fr', false);
    setCiv('europe');
    expect(KINDS.pen.names.slice(2, 4)).toEqual(['Bergerie', 'Étable']);
  });
});

describe('les jongleurs et le cirque restent aux Européens', () => {
  it('chez les Mahina, ni la mission ni le cirque ne sont proposés, ni réclamés par une envie', () => {
    const w = new World();
    expect(missionOffered(w, 'fair')).toBe(true);
    expect(kindOffered(w, 'circus')).toBe(true);
    expect(unlockingMission(w, 'circus', 2)?.id).toBe('fair');
    setCiv('polynesiens');
    expect(missionOffered(w, 'fair')).toBe(false);
    expect(kindOffered(w, 'circus')).toBe(false);
    expect(unlockingMission(w, 'circus', 2)).toBeNull();
    // (les autres restent : le rucher, l'arène)
    expect(kindOffered(w, 'arena')).toBe(true);
    expect(missionOffered(w, 'pugilat')).toBe(true);
  });

  it('une équipe des jongleurs déjà en route dans une ancienne partie reste dans la liste', () => {
    const w = new World();
    setCiv('polynesiens');
    const ex = new Expeditions(w, null as never, () => 100);
    expect(ex.list(2).some((m) => m.id === 'fair')).toBe(false);
    ex.active.push({ m: mission('fair') } as never);
    expect(ex.list(2).some((m) => m.id === 'fair')).toBe(true);
  });
});
