/**
 * Les tests d'équilibre de la guerre rejoués sur la carte pirate (docs/histoire-pirates-mahina.md, vague 4, critère de fin),
 * avec le récit des Septi et des Écumeurs (`sim/tale.ts`) : les batailles navales telles quelles, et le fil de la guerre aux
 * côtés des Septi, du Médiéval à la chute du repaire. Les batailles à terre ne se jouent pas encore sur l'île des Écumeurs :
 * le repaire n'est pas une ville rivale (`townPlans` la saute), voir le `todo` en bas
 */
import './pirates/taleOn';
import './batailleNavale.test';
import { describe, it, expect } from 'vitest';
import { newDiplo, chooseAlly, choosePath, applyDiplo, battleReady, loseAllyBattle, claimVictory, chooseVictors, tributePerDay, rivalTownState, SEPTI, REAVERS, WAR_SPOILS, RETRY_DAYS, VICTORS_TRIBUTE, REBUILD_GOLD, RUIN_DAYS, type DiploState } from '../src/sim/diplomacy';
import { sagaSteps, chapterDone, chapterItem, stepSaga, stepNow, seaWon, CHAPTER_LABELS, CONFLICT_LABEL, type SagaCtx } from '../src/sim/saga';
import { nextBattle, campaignResult, corpsMax, RAID_FIRST } from '../src/sim/campaign';
import { lairRoles } from '../src/world/pirateLair';

const DAY = 100;
const world = (d: DiploState = newDiplo()) => ({ isles: {} as any, diplo: d, exp: { done: [] as string[], clock: 0 }, gold: 0 }) as any;
const kinds = (c: Record<string, number> = {}): SagaCtx => ({ count: (k) => c[k] ?? 0 });
function win(w: any, age: number) {
  const k = nextBattle(w.diplo, w.exp.clock, age);
  expect(k).not.toBeNull();
  if (k === 'assault') { expect(claimVictory(w)).toBe(true); return k; }
  campaignResult(w.diplo, k!, true, corpsMax(w.diplo, age), w.exp.clock, DAY, age);
  return k;
}

describe('la carte pirate : la guerre aux côtés des Septi', () => {
  it('se joue du Médiéval au Moderne, l’escorte des pirogues en plus, jusqu’à la chute du repaire', () => {
    const w = world();
    expect(chooseAlly(w.diplo, REAVERS)).toBe(false);
    expect(chooseAlly(w.diplo, SEPTI)).toBe(true);
    expect(choosePath(w.diplo, 'peace')).toBe(false);
    expect(choosePath(w.diplo, 'war')).toBe(true);
    // au Médiéval : les éclaireurs, la passe, la plage, l'escorte, le camp tenu
    expect(chapterItem(w, 3)).toMatchObject({ label: CHAPTER_LABELS[2], have: 0, need: 5 });
    w.exp.done.push('allywar'); applyDiplo(w.diplo, 'landing');
    expect(stepNow(w, 2)).toMatchObject({ id: 'strait', go: 'naval' });
    seaWon(w.diplo, 'strait');
    expect(win(w, 2)).toBe('landing');
    expect(stepNow(w, 2)).toMatchObject({ id: 'convoy', go: 'naval' });
    seaWon(w.diplo, 'convoy');
    w.exp.clock = RAID_FIRST * DAY;
    expect(nextBattle(w.diplo, w.exp.clock, 2)).toBe('defend');
    campaignResult(w.diplo, 'defend', true, corpsMax(w.diplo, 2), w.exp.clock, DAY, 2);
    expect(chapterDone(w, 2)).toBe(true);
    expect(stepSaga(w, 2)).toBe(2);
    // à l'Industriel : le blocus de la crique, le mouillage, la tour à canons, le fort
    expect(stepNow(w, 3)).toMatchObject({ id: 'blockade', go: 'naval' });
    seaWon(w.diplo, 'blockade');
    expect(win(w, 3)).toBe('port');
    expect(win(w, 3)).toBe('tour');
    expect(stepSaga(w, 3, kinds({ fort: 1 }))).toBe(3);
    // au Moderne : la ville de garnison, puis la bataille du repaire
    expect(chapterItem(w, 5, kinds({ fort: 1 }))).toMatchObject({ label: CONFLICT_LABEL, need: 2 });
    expect(win(w, 4)).toBe('assault');
    expect(w.diplo.conflict).toBe('won');
    // (l'escorte n'est qu'au Médiéval)
    expect(sagaSteps(w).filter((s) => s.id === 'convoy').map((s) => s.age)).toEqual([2]);
  });

  it('la défaite : retraite, nouvel essai après le délai ; la victoire verse le butin', () => {
    const w = { diplo: newDiplo(), gold: 0 };
    chooseAlly(w.diplo, SEPTI); choosePath(w.diplo, 'war');
    applyDiplo(w.diplo, 'landing');
    expect(battleReady(w.diplo, 0)).toBe(true);
    expect(loseAllyBattle(w.diplo, 100, 130)).toBe(true);
    expect(battleReady(w.diplo, 100 + RETRY_DAYS * 130 - 1)).toBe(false);
    expect(battleReady(w.diplo, 100 + RETRY_DAYS * 130)).toBe(true);
    expect(claimVictory(w)).toBe(true);
    expect(w.gold).toBe(WAR_SPOILS.loot);
  });

  it('la carte des vainqueurs : un port des Septi (vite relevé) ou le butin rendu (le tribut) ; le repaire suit', () => {
    for (const v of ['rebuild', 'tribute'] as const) {
      const w = { diplo: newDiplo(), gold: 0 };
      chooseAlly(w.diplo, SEPTI); choosePath(w.diplo, 'war'); applyDiplo(w.diplo, 'landing');
      expect(claimVictory(w, 50)).toBe(true);
      expect(chooseVictors(w.diplo, v)).toBe(true);
      expect(tributePerDay(w.diplo)).toBe(v === 'tribute' ? WAR_SPOILS.tribute * VICTORS_TRIBUTE : REBUILD_GOLD);
      const [r, p] = RUIN_DAYS[v], late = 50 + (r + p + 0.1) * DAY, st = rivalTownState(w.diplo, late, DAY);
      expect(st).toBe('intact');
      expect(lairRoles(w.diplo, st).has('port')).toBe(v === 'rebuild');
      expect(lairRoles(w.diplo, rivalTownState(w.diplo, 50, DAY)).has('port')).toBe(false);
    }
  });

  it.todo('les batailles à terre (plage, mouillage, tour à canons, défense du camp, assaut) sur l’île des Écumeurs : le repaire n’est pas encore une ville rivale pour `RivalBattle`');
});
