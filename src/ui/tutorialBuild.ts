import { KindId } from '../build/catalog';
import { fmt } from '../i18n';
import { POWER_BONUS } from '../sim/power';
import type { Chapter, Step, StepText } from './tutorial';
import { CHAPTER_TEXT } from './tutorialChapters';

/**
 * Les deux petits chapitres de la pose d'un bâtiment (12 déc. 2026, retours n° 5 et n° 11 de l'auteur) : un geste, une fiche,
 * un bonus. Lancés une fois, au premier bâtiment posé (`Game.buildTip`), jamais par-dessus un autre chapitre.
 * - « Les recherches » (l'école) : ouvrir la fiche, choisir une recherche, ce qu'elle donne ;
 * - « Le courant » (la centrale) : ouvrir la fiche, tirer une première ligne, ce qu'elle donne.
 * Le marqueur doré est celui de la première ligne de train (`Game.railPinAt`) : il se pose sur le bâtiment à cliquer.
 */

/** Ce que les chapitres lisent et font dans la partie (fourni par le jeu, voir `main.ts`) */
export interface BuildHost {
  root: HTMLElement;
  /** le bâtiment qui a lancé le chapitre (null : plus là) ; le marqueur doré posé sur lui (null : aucun) */
  target(): number | null;
  pin(id: number | null): Element | null;
  /** le genre du bâtiment dont la fiche est ouverte (null : aucune) ; celui en main */
  selected(): KindId | null;
  holding(): KindId | null;
  drop(): void;
  /** une recherche de l'école est en cours */
  researching(): boolean;
  /** le tracé d'une ligne électrique est ouvert ; le nombre de lignes du village */
  powerEditing(): boolean;
  powerLines(): number;
  /** le joueur n'est pas au village */
  away(): boolean;
}

const step = (id: string, t: StepText, s: Omit<Step, 'id' | 't'>): Step => ({ id, t, ...s });

export function buildChapters(h: BuildHost): { school: Chapter; power: Chapter } {
  const S = CHAPTER_TEXT.school, P = CHAPTER_TEXT.power, q = (s: string) => h.root.querySelector(s);
  /** la fiche ouverte est celle du bâtiment du chapitre : sinon le marqueur doré le montre */
  const open = (k: KindId, then: () => Element | null) => () => (h.selected() === k ? then() : h.pin(h.target()));
  const quiet = () => { h.pin(null); return null; };
  let lines0 = 0;
  const school: Step[] = [
    step('schoolOpen', S.open, {
      begin: () => { if (h.holding()) h.drop(); },
      check: () => [h.selected() === 'school'],
      // (la fiche ouverte : le marqueur doré tombait sur son bouton « Déplacer », la bulle montre la fiche)
      anchor: open('school', () => { h.pin(null); return q('#selCard'); }),
    }),
    step('schoolPick', S.pick, {
      check: () => [h.researching()],
      // (la carte des trois recherches ouverte : la bulle montre la carte, pas le bouton devenu « Annuler »)
      anchor: open('school', () => { h.pin(null); return q('#selCard .research .rpick') ?? q('#selCard .research [data-act="rpick"]') ?? q('#selCard .research'); }),
    }),
    step('schoolDone', S.done, {
      read: true, check: () => [],
      anchor: () => { h.pin(null); return h.selected() === 'school' ? q('#selCard .research') : null; },
    }),
  ];
  const power: Step[] = [
    step('powerOpen', P.open, {
      begin: () => { if (h.holding()) h.drop(); lines0 = h.powerLines(); },
      check: () => [h.selected() === 'powerplant' || h.powerEditing() || h.powerLines() > lines0],
      anchor: open('powerplant', () => { h.pin(null); return q('#selCard'); }),
    }),
    step('powerLine', P.line, {
      begin: () => { lines0 = h.powerLines(); },
      check: () => [h.powerEditing() || h.powerLines() > lines0, h.powerLines() > lines0],
      // la fiche : « Nouvelle ligne » ; pendant le tracé : « Valider » (la bulle ne cache pas le panneau)
      anchor: () => {
        if (h.powerEditing()) { h.pin(null); return q('#railEdit [data-r="ok"]'); }
        return open('powerplant', () => { h.pin(null); return q('#selCard [data-act="pnew"]'); })();
      },
    }),
    step('powerDone', P.done, {
      read: true, check: () => [],
      text: () => fmt(P.done.text, { p: Math.round(POWER_BONUS * 100) }),
      anchor: quiet,
    }),
  ];
  const away = () => h.away();
  return {
    school: { title: () => S.title, steps: school, away },
    power: { title: () => P.title, steps: power, away },
  };
}
