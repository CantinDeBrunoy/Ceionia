import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SkipGate, SKIP_ASK, SKIP_SAME, pressTime, skipAsk } from '../src/ui/skipAsk';

/** Tous les fichiers .ts de `src` */
function sources(dir = 'src'): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('passer une cinématique en deux temps', () => {
  it('le premier appui demande, le second passe', () => {
    const g = new SkipGate();
    expect(g.press(10)).toBe('ask');
    expect(g.press(11)).toBe('go');
    // passé : un nouvel appui redemande
    expect(g.press(12)).toBe('ask');
  });

  it('le même geste (pointerdown puis click, double-clic) ne confirme pas', () => {
    const g = new SkipGate();
    expect(g.press(5)).toBe('ask');
    expect(g.press(5 + SKIP_SAME / 2)).toBe('same');
    expect(g.press(5 + SKIP_SAME + 0.01)).toBe('go');
  });

  it('la demande expire : trop tard, on redemande', () => {
    const g = new SkipGate();
    expect(g.press(0)).toBe('ask');
    expect(g.press(SKIP_ASK + 0.5)).toBe('ask');
    expect(g.press(SKIP_ASK + 1)).toBe('go');
  });

  it('le double de l’appui qui passe ne redemande pas', () => {
    const g = new SkipGate();
    expect(g.press(1)).toBe('ask');
    expect(g.press(2)).toBe('go');
    expect(g.press(2 + SKIP_SAME / 2)).toBe('same');
  });

  it('le moment d’un appui est celui de son événement, pas celui de son traitement', () => {
    expect(pressTime({ timeStamp: 1500 } as Event, 9000)).toBe(1.5);
    // sans événement, ou un horodatage hors d'usage (nul, dans le futur) : maintenant
    expect(pressTime(undefined, 9000)).toBe(9);
    expect(pressTime({ timeStamp: 0 } as Event, 9000)).toBe(9);
    expect(pressTime({ timeStamp: 5e12 } as Event, 9000)).toBe(9);
  });

  // un bouton et une racine de page réduits à ce que `skipAsk` touche
  function fakeCine() {
    const classes = new Set<string>();
    const btn = {
      innerHTML: 'Passer', textContent: 'Passer', title: '',
      classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
      removeAttribute: () => { btn.title = ''; },
    };
    const root = { querySelector: () => btn } as unknown as HTMLElement;
    let passed = 0;
    const g = globalThis as { window?: unknown };
    g.window ??= { setTimeout: () => 0 };
    return { ask: skipAsk(root, () => { passed++; }), passed: () => passed, asking: () => classes.has('ask') };
  }
  const ev = (type: string, ms: number) => ({ type, timeStamp: ms }) as Event;

  it('deux clics faits pendant que la page est figée, traités ensemble à la fin : le second passe', () => {
    // (le jeu se bâtit derrière le film : clics à 1 s et 2 s, traités tous les quatre vers 4 s)
    const c = fakeCine();
    vi.spyOn(performance, 'now').mockReturnValue(4000);
    c.ask(ev('pointerdown', 1000)); c.ask(ev('click', 1080));
    expect(c.passed()).toBe(0);
    expect(c.asking()).toBe(true);
    c.ask(ev('pointerdown', 2000)); c.ask(ev('click', 2080));
    expect(c.passed()).toBe(1);
    vi.restoreAllMocks();
  });

  it('le click du bouton après le pointerdown du fond n’est pas un second appui, même la souris tenue longtemps', () => {
    const c = fakeCine();
    vi.spyOn(performance, 'now').mockReturnValue(10000);
    c.ask(ev('pointerdown', 1000)); c.ask(ev('click', 1000 + (SKIP_SAME + 0.5) * 1000));
    expect(c.passed()).toBe(0);
    // le second appui passe, et son click ne relance pas la question
    c.ask(ev('pointerdown', 3000)); c.ask(ev('click', 3100));
    expect(c.passed()).toBe(1);
    expect(c.asking()).toBe(false);
    // un bouton branché au seul click (sans pointerdown du fond) compte chaque clic
    const d = fakeCine();
    d.ask(ev('click', 1000)); d.ask(ev('click', 2000));
    expect(d.passed()).toBe(1);
    vi.restoreAllMocks();
  });

  it('chaque cinématique qui a un bouton « Passer » passe par la demande, Échap compris', () => {
    const files = sources().filter((p) => /class="(kc-skip|tc-skip|skip)\b/.test(readFileSync(p, 'utf8')));
    expect(files.length).toBeGreaterThanOrEqual(8);
    for (const p of files) {
      const s = readFileSync(p, 'utf8');
      expect(s, p).toMatch(/skipAsk\(/);
      // chaque appui donne son événement (son moment, et s'il suit un pointerdown déjà compté)
      expect(s, p).not.toMatch(/\bask\(\)/);
      // plus aucun gestionnaire de clic ou de touche qui passe d'un coup
      expect(s, p).not.toMatch(/(pointerdown|onclick)[^\n]*this\.skip\(\)/);
      expect(s, p).not.toMatch(/stopImmediatePropagation\(\);\s*\n\s*this\.skip\(\);/);
    }
  });
});
