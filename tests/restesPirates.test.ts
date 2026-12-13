import { describe, it, expect, afterEach, afterAll } from 'vitest';
import { existsSync } from 'node:fs';
import '../src/i18n/data';
import { missionOffered } from '../src/sim/diplomacy';
import { setTale, newDiplo, RAIDER_GOLD, SEPTI, pirateTale, chooseAlly, choosePath, applyDiplo, WAR_MISSION } from '../src/sim/diplomacy';
import { roadView, type RoadCtx } from '../src/sim/diploRoad';
import { campaignResult, RAID_FIRST } from '../src/sim/campaign';
import { seaWon } from '../src/sim/saga';
import { MISSIONS } from '../src/sim/missions';
import { PIRATE_ISLE_TEXT, isleBoons } from '../src/sim/isleMissions';
import { dioSrc, dioFallback, PIRATE_DIO } from '../src/ui/dio';
import { KINDS } from '../src/build/catalog';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N } from '../src/world/archipelago';
import { lairPlan, lairCampLots, lairRoles } from '../src/world/pirateLair';
import { lairGeo } from '../src/render/pirateLair';
import { triCount } from '../src/render/townModels';
import { Parts } from '../src/render/parts';
import { reaversBell } from '../src/render/models/bell';

/**
 * Les restes du récit de l'île des pirates (docs/histoire-pirates-mahina.md, vague 4) : les textes des visites, la cloche du
 * repaire, les lots de la campagne autour du repaire, l'or d'un pillard coulé
 */
const pirates = () => setTale({ isles: { kind: 'pirates' } } as any);
const NAMES = /Sablais|Jadéens|Sables|Jade|foire de nos alliés/i;
afterEach(() => setTale(null));
afterAll(() => setMapSize(MAIN_N));

describe('les visites sur la carte pirate', () => {
  it('chaque visite a ses textes septi, et les retrouve hors de cette carte', () => {
    const fair = MISSIONS.find((m) => m.id === 'isleFair')!, before = fair.title;
    pirates();
    expect(fair.title).toBe('La fête des Septi');
    for (const id of Object.keys(PIRATE_ISLE_TEXT)) {
      const m = MISSIONS.find((x) => x.id === id)!;
      const all = [m.title, m.intro, ...m.choices.flatMap((c) => [c.label, c.text, c.doing, c.winText, c.loseText])].join(' ');
      expect(all, id).not.toMatch(NAMES);
      expect(m.choices.length).toBe(PIRATE_ISLE_TEXT[id].choices.length);
    }
    setTale(null);
    expect(fair.title).toBe(before);
  });

  it('les plants volés : pas d’effet « pour la paix » sur cette carte, des troupes alliées à la place (retour de l’auteur, 12 déc. 2026)', () => {
    const seeds = MISSIONS.find((m) => m.id === 'isleSeeds')!, peace = (m: typeof seeds) => m.choices.flatMap((c) => [...c.win, ...c.lose]).filter((e) => e.t === 'boon' && e.kind === 'peace');
    expect(peace(seeds).length).toBeGreaterThan(0);
    pirates();
    for (const id of Object.keys(PIRATE_ISLE_TEXT)) expect(peace(MISSIONS.find((m) => m.id === id)!), id).toEqual([]);
    const allies = seeds.choices.map((c) => c.win.find((e) => e.t === 'boon' && e.kind === 'allies'));
    expect(allies).toEqual([{ t: 'boon', kind: 'allies', n: 2 }, { t: 'boon', kind: 'allies', n: 3 }]);
    expect(seeds.intro).toMatch(/champs de taro des Septi/);
    setTale(null);
    expect(seeds.choices[0].win.some((e) => e.t === 'boon' && e.kind === 'allies')).toBe(false);
    // (la fonction pure : la défaite ne donne rien de plus)
    expect(isleBoons('isleSeeds', 1, [], false)).toEqual([]);
  });

  it('les quatre visites ont leur diorama pirate, ses fichiers sont là, sans repli européen', () => {
    expect([...PIRATE_DIO].sort()).toEqual(['isleFair', 'isleSeeds', 'isleSmiths', 'isleSpy']);
    expect(dioSrc('isleSpy')).toBe('./expeditions/dio-isleSpy.webp');
    pirates();
    expect(dioSrc('isleSpy')).toBe('./expeditions/dio-isleSpy-pirates.webp');
    expect(dioFallback('isleSpy')).toBe('');
    for (const id of PIRATE_DIO) expect(existsSync(`public/expeditions/dio-${id}-pirates.webp`), id).toBe(true);
    expect(dioSrc('isleRegatta')).toBe('./expeditions/dio-isleRegatta.webp');
  });
});

describe('pas de paix avec les Écumeurs', () => {
  it('les émissaires, l’ambassade de la paix et la candidature des Jeux ne sont jamais proposés sur la carte pirate, même réussis', () => {
    const d = newDiplo();
    d.ally = 'asie'; d.conflict = 'open'; d.path = 'peace';
    const w = { isles: { kind: 'pirates', rivals: [{}] }, diplo: d, exp: { done: ['envoys'] } } as any;
    // (hors de la carte pirate, la voie de la paix les propose)
    expect(missionOffered(w, 'envoys')).toBe(true);
    expect(missionOffered(w, 'truce')).toBe(true);
    expect(missionOffered(w, 'gamesBid')).toBe(true);
    pirates();
    expect(missionOffered(w, 'envoys')).toBe(false);
    expect(missionOffered(w, 'truce')).toBe(false);
    expect(missionOffered(w, 'gamesBid')).toBe(false);
  });
});

describe('la cloche du repaire', () => {
  it('le monument de la victoire s’appelle la cloche du repaire sur la carte pirate, l’obélisque ailleurs', () => {
    pirates();
    expect(KINDS.triumph.names[2]).toBe('Cloche du repaire');
    expect(KINDS.triumph.desc).toMatch(/cloche/);
    setTale(null);
    expect(KINDS.triumph.names[2]).toBe('Obélisque de la victoire');
  });

  it.each([2, 3, 4, 5])('âge %i : dessinée, sous 9 000 triangles', (a) => {
    const p = new Parts();
    reaversBell(p, a, { figure: () => {}, palmTree: () => {}, cobbles: () => {} });
    const t = triCount(p.build().body);
    expect(t).toBeGreaterThan(800);
    expect(t).toBeLessThan(9000);
  });
});

describe('la campagne autour du repaire', () => {
  setMapSize(ARCH_N);
  const w = new World();
  w.seed = 2026;
  newWorld(w, CONTINENT, 2026, GEN_ARCH, 'continent', false, false, 'pirates');
  const plan = lairPlan(w)!;

  it('la guerre : barricades, batteries, projecteurs ; la victoire : les bannières ; le port : marché et pirogues', () => {
    const lots = lairCampLots(plan), n = (k: string, when: string) => lots.filter((l) => l.kind === k && l.when === when).length;
    expect(n('barricade', 'war')).toBeGreaterThanOrEqual(2);
    expect(n('battery', 'war')).toBeGreaterThanOrEqual(1);
    expect(n('searchlight', 'war')).toBeGreaterThanOrEqual(1);
    expect(n('septiFlag', 'won')).toBeGreaterThanOrEqual(2);
    expect(n('septiMarket', 'port')).toBe(plan.lots.filter((l) => l.kind === 'loot').length);
    expect(n('septiCanoe', 'port')).toBe(plan.lots.filter((l) => l.kind === 'ship' || l.kind === 'flagship').length);
    // (le plan du repaire ne change pas)
    expect(lairPlan(w)!.lots.length).toBe(plan.lots.length);
  }, 120000);

  it('les rôles suivent la campagne : la guerre, puis la victoire, puis le port des Septi dès la reconstruction', () => {
    const d = newDiplo();
    expect([...lairRoles(d, null)]).toEqual([]);
    d.path = 'war';
    expect([...lairRoles(d, null)]).toEqual(['war']);
    d.conflict = 'won'; d.victors = 'rebuild';
    expect([...lairRoles(d, 'ruin')]).toEqual(['won']);
    expect([...lairRoles(d, 'repair')]).toEqual(['won', 'port']);
    expect([...lairRoles(d, 'intact')]).toEqual(['won', 'port']);
    d.victors = 'tribute';
    expect([...lairRoles(d, 'intact')]).toEqual(['won']);
  });

  it.each(['barricade', 'battery', 'searchlight', 'septiFlag', 'septiMarket', 'septiCanoe'] as const)('%s : dessiné à chaque âge, sous 4 000 triangles', (k) => {
    for (const a of [2, 3, 4, 5]) {
      const t = triCount(lairGeo(k, a, 3, k === 'barricade' ? 3.2 : 1.2, k === 'septiCanoe' ? 2.6 : 1.1));
      expect(t, `${k} ${a}`).toBeGreaterThan(40);
      expect(t, `${k} ${a}`).toBeLessThan(4000);
    }
  });
});

describe('les patrouilles', () => {
  it('un pillard coulé rapporte un peu d’or', () => {
    expect(RAIDER_GOLD).toBeGreaterThan(0);
    expect(RAIDER_GOLD).toBeLessThan(10);
  });
});

describe('les petits restes', () => {
  it('le port des Septi : leurs bannières à la place des pavillons des Écumeurs (une autre géométrie, autant de pièces)', () => {
    for (const k of ['shack', 'hulk', 'stilt'] as const) {
      const pir = lairGeo(k, 3, 1, k === 'hulk' ? 2.6 : 1.1, k === 'hulk' ? 6.2 : 1.1), sep = lairGeo(k, 3, 1, k === 'hulk' ? 2.6 : 1.1, k === 'hulk' ? 6.2 : 1.1, 'intact', true);
      expect(sep, k).not.toBe(pir);
      if (k === 'hulk') expect(triCount(sep)).not.toBe(triCount(pir));
    }
  });

  it('les plants volés : leur icône, le nom du savoir-faire, l’incident de la cale, sur la carte pirate seulement', async () => {
    const { perkName } = await import('../src/sim/missions');
    const { EVENTS } = await import('../src/sim/events');
    const m = MISSIONS.find((x) => x.id === 'isleSeeds')!, e = EVENTS.find((x) => x.id === 'gardener')!;
    const icon = m.icon, perk = perkName('isleSeeds'), title = e.title;
    pirates();
    expect(m.icon).toBe('🌱');
    expect(m.icon).not.toBe(icon);
    expect(perkName('isleSeeds')).toMatch(/taro/);
    expect(e.title).toBe('Le gardien de la cale vous voit');
    expect(e.options[1].label).toMatch(/tonneaux/);
    for (const t of [e.title, e.text, ...e.options.flatMap((o) => [o.label, o.text])]) expect(t).not.toMatch(/;/);
    setTale(null);
    expect(m.icon).toBe(icon);
    expect(perkName('isleSeeds')).toBe(perk);
    expect(e.title).toBe(title);
  });
});

describe('les sorties des Écumeurs contre le camp', () => {
  // (l'essai complet de l'arc, 12 déc. 2026 : la carte de la sortie disait « Une sortie rivale fond sur notre camp »)
  const camp = () => {
    const w = { isles: {} as any, diplo: newDiplo(), exp: { done: [WAR_MISSION] as string[], clock: 0 } } as any;
    chooseAlly(w.diplo, pirateTale() ? SEPTI : 'orient');
    choosePath(w.diplo, 'war');
    applyDiplo(w.diplo, 'landing');
    seaWon(w.diplo, 'strait');
    campaignResult(w.diplo, 'landing', true, [12, 9], 0, 100);
    return w;
  };
  const ctx: RoadCtx = { running: () => false, dayLen: 100, age: 2, fleet: { afloat: 3, arming: 0 } };

  it('la feuille de route nomme les Écumeurs, et garde la sortie rivale hors de cette carte', () => {
    pirates();
    const w = camp();
    expect(roadView(w, ctx)!.notes.join(' ')).toMatch(/Prochaine sortie des Écumeurs d’ici un jour/);
    w.exp.clock = RAID_FIRST * 100;
    expect(roadView(w, ctx)!.alert).toBe('Les Écumeurs fondent sur notre camp');
    setTale(null);
    const e = camp();
    e.exp.clock = RAID_FIRST * 100;
    expect(roadView(e, ctx)!.alert).toBe('Une sortie rivale fond sur notre camp');
  });
});
