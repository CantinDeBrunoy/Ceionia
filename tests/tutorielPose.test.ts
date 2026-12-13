import { describe, it, expect } from 'vitest';
import { buildChapters, type BuildHost } from '../src/ui/tutorialBuild';
import { chapterDue } from '../src/ui/tutorial';

/** un hôte factice : une école et une centrale qu'on fait avancer à la main */
function host() {
  const s = { sel: null as string | null, research: false, edit: false, lines: 0, pins: [] as (number | null)[] };
  const h: BuildHost = {
    root: { querySelector: () => null } as unknown as HTMLElement,
    target: () => 5, pin: (id) => { s.pins.push(id); return null; },
    selected: () => s.sel as never, holding: () => null, drop: () => {},
    researching: () => s.research, powerEditing: () => s.edit, powerLines: () => s.lines, away: () => false,
  };
  return { s, c: buildChapters(h) };
}

describe('tutoriel : la pose de l’école et de la centrale', () => {
  it('l’école : la fiche, une recherche lancée, puis ce qu’elle donne', () => {
    const { s, c } = host();
    expect(c.school.steps.map((x) => x.id)).toEqual(['schoolOpen', 'schoolPick', 'schoolDone']);
    const [open, pick] = c.school.steps;
    // le marqueur doré montre l'école posée tant que sa fiche n'est pas ouverte
    open.anchor();
    expect(s.pins.at(-1)).toBe(5);
    expect(open.check()).toEqual([false]);
    s.sel = 'school';
    expect(open.check()).toEqual([true]);
    expect(pick.check()).toEqual([false]);
    s.research = true;
    expect(pick.check()).toEqual([true]);
  });

  it('la centrale : la fiche, « Nouvelle ligne », une ligne validée', () => {
    const { s, c } = host();
    expect(c.power.steps.map((x) => x.id)).toEqual(['powerOpen', 'powerLine', 'powerDone']);
    const [open, line, done] = c.power.steps;
    expect(open.check()).toEqual([false]);
    s.sel = 'powerplant';
    expect(open.check()).toEqual([true]);
    line.begin!();
    expect(line.check()).toEqual([false, false]);
    s.edit = true;
    expect(line.check()).toEqual([true, false]);
    s.edit = false; s.lines = 1;
    expect(line.check()).toEqual([true, true]);
    expect(done.text!()).toMatch(/25 %/);
  });

  it('une fois par partie, pas si le tutoriel est mis de côté', () => {
    expect(chapterDue({ on: false, step: 0, end: 'done' }, 'school')).toBe(true);
    expect(chapterDue({ on: false, step: 0, end: 'done', seen: ['power'] }, 'power')).toBe(false);
    expect(chapterDue({ on: false, step: 3, end: 'skip' }, 'school')).toBe(false);
  });
});
