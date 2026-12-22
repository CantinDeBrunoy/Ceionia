import { describe, it, expect } from 'vitest';
import { TUTO_TEXT, tutoGear, guidedMode, tutorialOn } from '../src/ui/tutorial';
import { prologueSpots, snapTo, readGuide, PROLOGUE_STEPS, SNAP } from '../src/build/prologue';
import { KINDS } from '../src/build/catalog';
import { World } from '../src/world/world';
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

describe('tutoriel : le prologue', () => {
  it('met en scène les quatre premières étapes, avec leurs identifiants (sauvegarde et mesure les lisent)', () => {
    expect([...PROLOGUE_STEPS]).toEqual(Object.keys(TUTO_TEXT.steps).slice(0, 4));
    for (const id of PROLOGUE_STEPS) expect(Object.keys(TUTO_TEXT.prologue)).toContain(id);
  });

  it('ses textes : une phrase courte, sans point-virgule', () => {
    for (const [id, st] of Object.entries(TUTO_TEXT.prologue)) {
      const t = typeof st === 'string' ? st : st.text;
      if (typeof st !== 'string') expect(t.length, id).toBeLessThan(120);
      expect(t.includes(';'), id).toBe(false);
    }
  });

  it('le choix du lancement est sauvé avec la partie ; une partie d’avant n’en a pas', () => {
    const w = new World();
    expect(w.toJSON()).not.toHaveProperty('guide');
    w.guide = 'prologue';
    const w2 = new World();
    w2.fromJSON(w.toJSON());
    expect(w2.guide).toBe('prologue');
    const old = w.toJSON() as Record<string, unknown>;
    delete old.guide;
    const w3 = new World();
    w3.fromJSON(old);
    expect(w3.guide).toBeNull();
  });

  it('le choix du lancement se relit : prologue, sans guide, ou rien (une partie d’avant)', () => {
    expect(readGuide('prologue')).toBe('prologue');
    expect(readGuide('none')).toBe('none');
    expect(readGuide(undefined)).toBeNull();
    expect(readGuide('autre')).toBeNull();
  });

  // un terrain plat de 40 × 40, sans rien : tout se pose dans la carte
  const flat = (taken: { kind: 'gather' | 'house' | 'well'; x: number; z: number }[] = []) => ({
    startSpot: () => [18, 18] as [number, number],
    canPlace: (k: keyof typeof KINDS, x: number, z: number) => {
      const s = KINDS[k].size;
      if (x < 0 || z < 0 || x + s > 40 || z + s > 40) return 'hors carte';
      for (const b of taken) { const bs = KINDS[b.kind].size; if (x < b.x + bs && x + s > b.x && z < b.z + bs && z + s > b.z) return 'occupé'; }
      return null;
    },
    buildings: { values: () => taken },
  });
  const gap = (a: { x: number; z: number }, as: number, b: { x: number; z: number }, bs: number) =>
    Math.max(b.x - (a.x + as), a.x - (b.x + bs), b.z - (a.z + as), a.z - (b.z + bs));

  it('les marques : le feu sur la place de départ, la hutte et le point d’eau tout près, séparés d’une case au moins', () => {
    const sp = prologueSpots(flat());
    expect(sp.gather).toEqual({ kind: 'gather', x: 18, z: 18 });
    const h = sp.house!, wl = sp.well!;
    expect(gap(sp.gather, 3, h, 1)).toBeGreaterThanOrEqual(1);
    expect(gap(sp.gather, 3, h, 1)).toBeLessThanOrEqual(2);
    expect(gap(h, 1, wl, 1)).toBeGreaterThanOrEqual(1);
    expect(gap(sp.gather, 3, wl, 1)).toBeGreaterThanOrEqual(1);
    // toujours les mêmes : la mise en scène est prévue d'avance
    expect(prologueSpots(flat())).toEqual(sp);
  });

  it('les marques évitent les arbres et les rochers quand l’herbe nue est proche', () => {
    const free = prologueSpots(flat());
    // des arbres sur les cases que prenaient la hutte et le point d'eau
    const veg = new Uint8Array(40 * 40);
    veg[free.house!.z * 40 + free.house!.x] = 1;
    veg[free.well!.z * 40 + free.well!.x] = 1;
    const sp = prologueSpots({ ...flat(), veg, ci: (x: number, z: number) => z * 40 + x });
    expect(sp.house).not.toEqual(free.house);
    expect(veg[sp.house!.z * 40 + sp.house!.x]).toBe(0);
    expect(veg[sp.well!.z * 40 + sp.well!.x]).toBe(0);
  });

  it('un bâtiment déjà posé garde sa place, et les marques suivantes se calent sur lui', () => {
    const sp = prologueSpots(flat([{ kind: 'gather', x: 10, z: 12 }, { kind: 'house', x: 15, z: 12 }]));
    expect(sp.gather).toEqual({ kind: 'gather', x: 10, z: 12 });
    expect(sp.house).toEqual({ kind: 'house', x: 15, z: 12 });
    expect(gap(sp.house!, 1, sp.well!, 1)).toBeGreaterThanOrEqual(1);
  });

  it('le bâtiment en main vient se poser sur sa marque de près, pas de loin, et pas un autre', () => {
    const spot = { kind: 'house' as const, x: 10, z: 10 };
    expect(snapTo(spot, 'house', { x: 10 + SNAP, z: 9 })).toEqual({ x: 10, z: 10 });
    expect(snapTo(spot, 'house', { x: 11 + SNAP, z: 10 })).toEqual({ x: 11 + SNAP, z: 10 });
    expect(snapTo(spot, 'well', { x: 11, z: 10 })).toEqual({ x: 11, z: 10 });
    expect(snapTo(null, 'house', { x: 11, z: 10 })).toEqual({ x: 11, z: 10 });
  });

  it('rejoué au bac à sable : au mode conseillé, sinon au mode de la partie', () => {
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
  const save = (pop: number): SaveData => ({ v: 1, map: MAP, seed: 7, world: { n: mapDef(MAP)!.sizes[0], heights: new Array((mapDef(MAP)!.sizes[0] + 1) ** 2).fill(0) }, age: 1, pop, seasonT: 0, hour: 8, settings: {} as SaveData['settings'], savedAt: 1 });

  it('le vrai village n’est jamais écrit pendant la partie guidée, et se recharge intact', () => {
    store.clear(); session.clear(); setGuided(false);
    saveSlot(save(42));
    store.set(TUTO, JSON.stringify({ on: false, step: 0, end: 'done', off: true }));
    const real = store.get(REAL), tuto = store.get(TUTO);
    writes.length = 0;
    // ce que fait `Game.guidedGame`, puis une partie qui se joue, se sauve et se recommence
    setGuided(true);
    deleteSlot(MAP);
    expect(openSlot(MAP).save).toBeNull();
    // (le tutoriel de la partie guidée a sa propre clé : celui du vrai village, désactivé, ne la touche pas)
    expect(tutorialOn()).toBe(true);
    localStorage.setItem(`${TUTO}:guidee`, JSON.stringify({ on: true, step: 2 }));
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
