import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeEach } from 'vitest';
import { saveSlot, loadSlot, claimSlot, slotTaken, isTabKey, setGuided, SaveData } from '../src/save/save';
import { LoopGuard, STUCK, errorText } from '../src/core/loopGuard';
import { softGpu, chipOf, weakGpu } from '../src/render/gpu';

/** Audit du 22 déc. 2026 : deux onglets sur le même village, une erreur à chaque image, un navigateur sans carte graphique */

const store = new Map<string, string>();
const TAB = 'village-lowpoly:v1:onglet:3';
const save = (pop: number) => ({ v: 1, map: 3, seed: 1, world: { n: 192, heights: new Array(193 * 193).fill(0) }, age: 0, pop, seasonT: 0, hour: 9, settings: {}, savedAt: 1 }) as unknown as SaveData;

describe('deux onglets sur le même village', () => {
  beforeEach(() => {
    store.clear();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
    };
    setGuided(false);
  });

  it('l’onglet qui a perdu la partie n’écrase plus ce que fait l’autre', () => {
    claimSlot(3);
    expect(saveSlot(save(10))).toBe(true);
    // (un autre onglet ouvre le village, et y joue)
    store.set(TAB, 'un-autre-onglet');
    store.set('village-lowpoly:v1:slot:3', JSON.stringify(save(200)));
    expect(slotTaken(3)).toBe(true);
    expect(saveSlot(save(11))).toBe(false);
    expect(loadSlot(3)!.pop).toBe(200);
    // « Reprendre ici » : il la reprend
    claimSlot(3);
    expect(slotTaken(3)).toBe(false);
    expect(saveSlot(save(201))).toBe(true);
  });

  it('personne d’inscrit (une partie d’avant) : l’écriture marche comme avant', () => {
    expect(slotTaken(3)).toBe(false);
    expect(saveSlot(save(5))).toBe(true);
  });

  it('le navigateur refuse d’inscrire l’onglet : un ancien identifiant ne fait pas croire la partie prise ailleurs', () => {
    store.set(TAB, 'un-onglet-d-hier');
    const ls = (globalThis as unknown as { localStorage: { setItem: (k: string, v: string) => void } }).localStorage;
    ls.setItem = () => { throw new Error('QuotaExceededError'); };
    claimSlot(3);
    expect(slotTaken(3)).toBe(false);
  });

  it('la partie guidée d’un onglet ne gêne pas le vrai village de l’autre', () => {
    store.set(TAB, 'un-autre-onglet');
    setGuided(true);
    claimSlot(3);
    expect(saveSlot(save(3))).toBe(true);
    expect(store.get(TAB)).toBe('un-autre-onglet');
    expect(isTabKey(TAB, 3)).toBe(false);
    setGuided(false);
    expect(isTabKey(TAB, 3)).toBe(true);
    expect(isTabKey(null, 3)).toBe(false);
  });
});

describe('une erreur dans la boucle du jeu', () => {
  it('isolée, elle n’arrête rien et ne se dit qu’une fois', () => {
    const g = new LoopGuard();
    expect(g.fail(new TypeError('x'))).toEqual({ text: 'TypeError: x', fresh: true, stop: false });
    g.ok();
    for (let i = 0; i < 500; i++) { expect(g.fail(new TypeError('x'))).toMatchObject({ fresh: false, stop: false }); g.ok(); }
  });
  it('à chaque image, le jeu s’arrête au bout d’une seconde, une seule fois', () => {
    const g = new LoopGuard();
    let stops = 0;
    for (let i = 1; i <= STUCK * 3; i++) if (g.fail('panne').stop) { stops++; expect(i).toBe(STUCK); }
    expect(stops).toBe(1);
  });
  it('un message court, sur une ligne', () => {
    expect(errorText(new Error('a\n  b'))).toBe('Error: a b');
    expect(errorText('é'.repeat(400)).length).toBe(120);
    expect(errorText(undefined)).toBe('');
  });
});

describe('la sorte de puce graphique', () => {
  it('sans carte graphique, modeste ou solide', () => {
    const chip = (r: string) => chipOf(r, weakGpu(r));
    expect(chip('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe('soft');
    expect(chip('ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('soft');
    expect(chip('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('weak');
    expect(chip('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('strong');
    expect(softGpu('')).toBe(false);
  });
});

describe('l’accueil sans carte graphique', () => {
  it('l’avertissement n’a pas la classe de la proposition de l’indonésien (le menu y cherche ses deux boutons)', () => {
    const menu = readFileSync('src/ui/menu.ts', 'utf8');
    expect(menu.match(/class="[^"]*\bmSoft\b[^"]*"/g)).toEqual(['class="mSoft"']);
    // la seule balise de la proposition est celle qui porte les boutons
    expect(menu.match(/class="[^"]*\bmIdHint\b[^"]*"/g)).toHaveLength(1);
  });
});
