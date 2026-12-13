import { describe, it, expect, afterEach } from 'vitest';
import { newDiplo, readDiplo, chooseAlly, choosePath, canChangePath, applyDiplo, claimVictory, chooseVictors, peopleName, isleName, plunder, plunderGoods, PLUNDER_DAYS, setTale, SEPTI, REAVERS, type DiploState } from '../src/sim/diplomacy';
import { sagaSteps, chapterDone, chapterItem, stepNow, seaWon, CHAPTER_LABELS } from '../src/sim/saga';
import { nextBattle, campaignResult, corpsMax, RAID_FIRST } from '../src/sim/campaign';
import { chapterTitle, stepTitle } from '../src/sim/diploRoad';
import { peoplesView } from '../src/sim/peoples';
import { NavalBattle, playNaval, MERCHANT_GAIN, type NavalChoice } from '../src/sim/navalBattle';

/**
 * Le récit et les règles de l'île des pirates (docs/histoire-pirates-mahina.md, vague 4) : les Septi qu'on aide, les Écumeurs
 * qu'on va chercher, une seule voie, l'escorte des pirogues sans perte d'or, les pillages en décor, la carte des vainqueurs
 */
const DAY = 100;
const world = (d: DiploState = newDiplo()) => ({ isles: {} as any, diplo: d, exp: { done: [] as string[], clock: 0 }, gold: 0 }) as any;
const pirates = () => setTale({ isles: { kind: 'pirates' } } as any);
const ctx = { age: 2, tradeOpen: false, postReady: true, canExplore: true, dayLen: DAY };
const NAMES = /Sablais|Jadéens|Sables|Jade/;

afterEach(() => setTale(null));

describe('l’île des pirates : les noms', () => {
  it('les Septi et les Écumeurs, leurs îles ; les deux îles d’aujourd’hui hors de cette carte', () => {
    pirates();
    expect(peopleName(SEPTI)).toBe('les Septi');
    expect(peopleName(REAVERS)).toBe('les Écumeurs');
    expect(isleName(SEPTI)).toBe('l’île des Septi');
    expect(isleName(REAVERS)).toBe('l’île des Écumeurs');
    setTale({ isles: {} } as any);
    expect(peopleName('orient')).toBe('les Sablais');
    expect(isleName('asie')).toBe('l’île de Jade');
  });

  it('les chapitres et leurs étapes portent les noms de la guerre aux pirates', () => {
    pirates();
    expect([2, 3, 4].map((a) => chapterTitle('war', a as 2 | 3 | 4))).toEqual(['La plage des pillards', 'Le blocus de la crique', 'La chute du repaire']);
    const d = { ally: SEPTI } as any;
    expect(stepTitle('strait', d)).toBe('Les pêcheurs de la passe');
    expect(stepTitle('port', d)).toBe('Le mouillage extérieur');
    expect(stepTitle('tour', d)).toBe('La tour à canons de l’éperon');
    expect(stepTitle('assault', d)).toBe('La bataille du repaire');
    expect(stepTitle('convoy', d)).toBe('L’escorte des pirogues septi');
  });
});

describe('l’île des pirates : la rencontre et la voie unique', () => {
  it('on aide les Septi, jamais les Écumeurs ; l’heure de la rencontre est notée', () => {
    pirates();
    const d = newDiplo();
    expect(chooseAlly(d, REAVERS, 50)).toBe(false);
    expect(chooseAlly(d, SEPTI, 50)).toBe(true);
    expect(d).toMatchObject({ ally: SEPTI, metAt: 50 });
  });

  it('une seule voie, la guerre, et l’on n’en change pas', () => {
    pirates();
    const d = newDiplo();
    chooseAlly(d, SEPTI);
    expect(choosePath(d, 'peace')).toBe(false);
    expect(choosePath(d, 'war')).toBe(true);
    expect(d.path).toBe('war');
    expect(canChangePath(d)).toBe(false);
    expect(choosePath(d, 'peace')).toBe(false);
  });

  it('une ancienne sauvegarde se relit : sans heure de rencontre, -1', () => {
    expect(readDiplo({ ally: 'asie', path: 'war' }).metAt).toBe(-1);
    expect(readDiplo({ ally: 'asie', metAt: 120 }).metAt).toBe(120);
  });
});

describe('l’île des pirates : l’escorte des pirogues septi', () => {
  it('au Médiéval, après le débarquement et avant de tenir le camp ; absente des deux îles d’aujourd’hui', () => {
    const plain = world();
    chooseAlly(plain.diplo, 'orient'); choosePath(plain.diplo, 'war');
    expect(sagaSteps(plain).some((s) => s.id === 'convoy')).toBe(false);
    pirates();
    const w = world();
    chooseAlly(w.diplo, SEPTI); choosePath(w.diplo, 'war');
    expect(sagaSteps(w).filter((s) => s.age === 2).map((s) => s.id)).toEqual(['allywar', 'strait', 'plage', 'convoy', 'camp']);
    expect(chapterItem(w, 3)).toMatchObject({ label: CHAPTER_LABELS[2], have: 0, need: 5 });
    // le chapitre se joue : les éclaireurs, la passe, le débarquement, l'escorte, puis la première sortie repoussée
    w.exp.done.push('allywar'); applyDiplo(w.diplo, 'landing');
    seaWon(w.diplo, 'strait');
    const k = nextBattle(w.diplo, 0, 2)!;
    campaignResult(w.diplo, k, true, corpsMax(w.diplo, 2), 0, DAY, 2);
    expect(stepNow(w, 2)).toMatchObject({ id: 'convoy', go: 'naval' });
    seaWon(w.diplo, 'convoy');
    expect(stepNow(w, 2)!.id).toBe('camp');
    w.exp.clock = RAID_FIRST * DAY;
    campaignResult(w.diplo, 'defend', true, corpsMax(w.diplo, 2), w.exp.clock, DAY, 2);
    expect(chapterDone(w, 2)).toBe(true);
  });

  it('mêmes chiffres que l’escorte d’aujourd’hui, mais une pirogue coulée ne coûte rien', () => {
    let sunk = 0;
    // (un seul navire d'escorte qui s'éloigne pour attirer les pillards : des pirogues coulent)
    for (let seed = 1; seed <= 12; seed++) for (const [hulls, picks] of [[[1, 1], ['tight', 'repel']], [[1], ['scout', 'lure']]] as [number[], NavalChoice[]][]) {
      const a = playNaval(new NavalBattle('convoy', 2, hulls, { seed }), picks);
      const b = playNaval(new NavalBattle('convoy', 2, hulls, { seed, spare: true }), picks);
      expect(b.outcome).toBe(a.outcome);
      expect(b.goldWon).toBe(a.goldWon);
      expect(b.goldLost).toBe(0);
      if (a.goldLost > 0) sunk++;
      if (b.outcome === 'won') expect(b.goldWon % MERCHANT_GAIN).toBe(0);
    }
    // (des pirogues coulent bien dans ces parties : sans la règle, elles auraient coûté de l'or)
    expect(sunk).toBeGreaterThan(0);
  });
});

describe('l’île des pirates : les pillages en décor et le compte du butin', () => {
  it('un pillage dès la rencontre, puis un tous les deux jours, arrêté à la chute du repaire', () => {
    pirates();
    const d = newDiplo();
    expect(plunder(d, 0, DAY)).toBe(0);
    chooseAlly(d, SEPTI, 300);
    expect(plunder(d, 300, DAY)).toBe(1);
    expect(plunder(d, 300 + PLUNDER_DAYS * DAY * 3, DAY)).toBe(4);
    expect(plunderGoods(4)).toEqual({ nets: 12, canoes: 4, pearls: 48 });
    d.path = 'war'; d.conflict = 'won'; d.wonAt = 300 + PLUNDER_DAYS * DAY;
    expect(plunder(d, 9999, DAY)).toBe(2);
  });

  it('rien ne quitte nos stocks : les pillages ne touchent ni à l’or ni aux ressources', () => {
    pirates();
    const w = world();
    w.gold = 77;
    chooseAlly(w.diplo, SEPTI, 0);
    plunder(w.diplo, 50 * DAY, DAY);
    expect(w.gold).toBe(77);
  });
});

describe('l’île des pirates : le panneau « Peuples »', () => {
  it('avant la rencontre : les Septi d’abord, Amicaux et pillés, un seul geste « Les aider » ; les Écumeurs Hostiles', () => {
    pirates();
    const v = peoplesView(world(), ctx);
    expect(v.cards.map((c) => c.people)).toEqual([SEPTI, REAVERS]);
    const [s, r] = v.cards;
    expect(s).toMatchObject({ role: 'free', mood: 3, status: 'Pillés par les Écumeurs' });
    expect(s.gestures.find((g) => g.on)).toMatchObject({ id: 'ally', label: 'Les aider', go: 'ally' });
    expect(r).toMatchObject({ role: 'free', mood: 0, status: 'Ils pillent les Septi' });
    expect(r.gestures.every((g) => !g.on)).toBe(true);
  });

  it('la guerre : les Écumeurs Hostiles, pas de paix, le butin compté ; puis Neutres ou Méfiants, le butin rendu', () => {
    pirates();
    const w = world();
    chooseAlly(w.diplo, SEPTI, 0); choosePath(w.diplo, 'war');
    w.exp.clock = PLUNDER_DAYS * DAY * 2;
    let r = peoplesView(w, ctx).cards[1];
    expect(r).toMatchObject({ people: REAVERS, role: 'rival', mood: 0, status: 'En guerre contre vous' });
    expect(r.gestures.find((g) => g.id === 'peace')).toMatchObject({ on: false, why: 'Pas de paix avec des pillards' });
    expect(r.boons![0]).toBe('Butin pris aux Septi : 9 filets, 3 pirogues, 36 perles');
    expect(claimVictory(w, w.exp.clock)).toBe(true);
    expect(chooseVictors(w.diplo, 'rebuild')).toBe(true);
    r = peoplesView(w, ctx).cards[1];
    expect(r).toMatchObject({ mood: 2, status: 'Vaincus : la crique est un port des Septi' });
    expect(r.boons![0]).toBe('Le butin pris aux Septi leur est revenu.');
    const t = world();
    chooseAlly(t.diplo, SEPTI, 0); choosePath(t.diplo, 'war'); claimVictory(t, 0); chooseVictors(t.diplo, 'tribute');
    expect(peoplesView(t, ctx).cards[1]).toMatchObject({ mood: 1 });
  });

  it('aucun texte du panneau ne parle des Sablais ni des Jadéens', () => {
    pirates();
    const w = world();
    const texts = (v: ReturnType<typeof peoplesView>) => JSON.stringify(v.cards);
    expect(texts(peoplesView(w, ctx))).not.toMatch(NAMES);
    chooseAlly(w.diplo, SEPTI, 0); choosePath(w.diplo, 'war');
    expect(texts(peoplesView(w, ctx))).not.toMatch(NAMES);
    expect(texts(peoplesView(w, { ...ctx, age: 3 }))).not.toMatch(NAMES);
  });
});
