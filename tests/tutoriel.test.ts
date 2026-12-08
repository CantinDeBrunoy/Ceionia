import { describe, it, expect } from 'vitest';
import { TUTO_TEXT, tutoGear, guidedState, guidedMode, parseState, startsOn, stepIndex, chapterDue, setAside, writeGuidedState, tutorialOn } from '../src/ui/tutorial';
import { saveSlot, loadSlot, openSlot, deleteSlot, setGuided, resumeGuided, guidedOn, hasHome, type SaveData } from '../src/save/save';
import { mapDef } from '../src/world/mapgen';
import { DEFAULT_DIFFICULTY } from '../src/sim/difficulty';
import { isZoned } from '../src/build/zones';

describe('tutoriel : une phrase simple par étape', () => {
  it('chaque étape tient en une phrase courte', () => {
    for (const [id, st] of Object.entries(TUTO_TEXT.steps)) {
      const t = (st as { text: string }).text;
      expect(t.length, id).toBeLessThan(120);
      // une seule phrase : pas de point au milieu du texte
      expect(t.replace(/«[^»]*»/g, '').slice(0, -1).includes('. '), id).toBe(false);
    }
  });

  it('commence par le but du jeu', () => {
    const ids = Object.keys(TUTO_TEXT.steps);
    expect(ids[0]).toBe('welcome');
    expect(TUTO_TEXT.steps.welcome.text).toMatch(/village/);
  });

  it('les expéditions : ouvrir et lancer, sans suivre l’équipe à l’œil', () => {
    const t = TUTO_TEXT.steps.expeditions.tasks;
    expect(t).toEqual(['Ouvrir les expéditions', 'Lancer une expédition']);
    expect(t.join().includes('{eye}')).toBe(false);
  });

  it('le bûcheron et le pierrier ont une zone d’emplacements à montrer', () => {
    expect(isZoned('lumber')).toBe(true);
    expect(isZoned('quarry')).toBe(true);
  });
});

describe('tutoriel : l’équipement avant les expéditions', () => {
  it('fait fabriquer la pièce de « La grande cueillette » en forêt : la lance à la Préhistoire', () => {
    expect(tutoGear(0, () => false)).toBe('spear');
    expect(tutoGear(1, () => false)).toBe('bow');
    const ids = Object.keys(TUTO_TEXT.steps);
    expect(ids.indexOf('gear')).toBe(ids.indexOf('expeditions') - 1);
  });
});

describe('tutoriel : nouvelle partie guidée', () => {
  it('rejoue tout depuis la première étape, chapitres compris, même désactivé à l’accueil', () => {
    const s = parseState(JSON.parse(JSON.stringify(guidedState())))!;
    expect(s.off).toBeUndefined();
    expect(startsOn(s, true)).toBe(true);
    expect(setAside(s)).toBe(false);
    expect(stepIndex(s, Object.keys(TUTO_TEXT.steps))).toBe(0);
    expect(chapterDue(s, 'hell')).toBe(true);
  });

  it('garde le mode de la partie, sauf le bac à sable qui passe au mode conseillé', () => {
    expect(guidedMode('easy')).toBe('easy');
    expect(guidedMode('normal')).toBe('normal');
    expect(guidedMode('sandbox')).toBe(DEFAULT_DIFFICULTY);
  });
});

describe('tutoriel : la partie guidée vit à part', () => {
  const store = new Map<string, string>(), session = new Map<string, string>();
  const writes: string[] = [];
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { writes.push(k); store.set(k, v); },
    removeItem: (k: string) => { writes.push(k); store.delete(k); },
  };
  (globalThis as any).sessionStorage = {
    getItem: (k: string) => session.get(k) ?? null,
    setItem: (k: string, v: string) => void session.set(k, v),
    removeItem: (k: string) => void session.delete(k),
  };
  const MAP = 3, REAL = `village-lowpoly:v1:slot:${MAP}`, TUTO = 'village-lowpoly:v1:tutorial';
  const save = (pop: number): SaveData => ({ v: 1, map: MAP, seed: 7, world: { n: mapDef(MAP)!.sizes[0], heights: [] }, age: 1, pop, seasonT: 0, hour: 8, settings: {} as SaveData['settings'], savedAt: 1 });

  it('le vrai village n’est jamais écrit pendant la partie guidée, et se recharge intact', () => {
    store.clear(); session.clear(); setGuided(false);
    saveSlot(save(42));
    store.set(TUTO, JSON.stringify({ on: false, step: 0, end: 'done', off: true }));
    const real = store.get(REAL), tuto = store.get(TUTO);
    writes.length = 0;
    // ce que fait `Game.guidedGame`, puis une partie qui se joue, se sauve et se recommence
    setGuided(true);
    deleteSlot(MAP);
    writeGuidedState();
    expect(openSlot(MAP).save).toBeNull();
    expect(tutorialOn()).toBe(true);
    saveSlot(save(5));
    expect(loadSlot(MAP)!.pop).toBe(5);
    expect(hasHome(MAP)).toBe(true);
    expect(writes).not.toContain(REAL);
    expect(writes).not.toContain(TUTO);
    // un rechargement dans l'onglet (langue, carte graphique) garde la partie guidée
    expect(resumeGuided(true)).toBe(true);
    expect(loadSlot(MAP)!.pop).toBe(5);
    // le retour, ou l'accueil : le vrai village et son tutoriel tels qu'ils étaient
    setGuided(false);
    expect(store.get(REAL)).toBe(real);
    expect(store.get(TUTO)).toBe(tuto);
    expect(loadSlot(MAP)!.pop).toBe(42);
    expect(tutorialOn()).toBe(false);
  });

  it('au lancement suivant, ou par l’accueil, c’est le vrai village qui reprend', () => {
    setGuided(true);
    expect(resumeGuided(false)).toBe(false);
    expect(guidedOn()).toBe(false);
    expect(session.size).toBe(0);
    // (un nouvel onglet : rien dans sessionStorage, même relancé de lui-même)
    expect(resumeGuided(true)).toBe(false);
  });

  it('sans vrai village, le retour mène à l’accueil', () => {
    store.clear();
    setGuided(true);
    saveSlot(save(5));
    expect(hasHome(MAP)).toBe(false);
    setGuided(false);
  });
});
