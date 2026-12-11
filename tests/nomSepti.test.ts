import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/i18n/data';
import '../src/i18n/en';
import { i18nEntries, setLang, tr } from '../src/i18n';
import { CIV_NAME, setCiv } from '../src/civ';

/** Les fichiers .ts d'un dossier, sous-dossiers compris */
function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? tsFiles(p) : p.endsWith('.ts') ? [p] : [];
  });
}

/**
 * Le peuple polynésien s'appelle les Septi dans le jeu (bible `docs/civ-polynesiens.md`, section 5) : « Mahina », son
 * ancien nom, ne reste que dans le code (identifiants, fichiers, commentaires)
 */
describe('le nom des Septi', () => {
  afterEach(() => { setCiv('europe'); setLang('fr'); });

  it('le choix du peuple dit « Les Septi », en français et en anglais', () => {
    expect(tr(CIV_NAME.polynesiens)).toBe('Les Septi');
    setLang('en');
    expect(tr(CIV_NAME.polynesiens)).toBe('The Septi');
  });

  it('aucun texte traduit ne contient « Mahina », ni en français ni en anglais', () => {
    const bad = [...i18nEntries()].filter(([fr, en]) => /mahina/i.test(fr) || /mahina/i.test(en));
    expect(bad).toEqual([]);
  });

  it('aucun texte affiché écrit dans le code ne contient « Mahina »', () => {
    // (les chaînes du code, hors commentaires, chemins de fichiers et clés : `-mahina.webp`, `civ-mahina`, `mahina|`…)
    const bad: string[] = [];
    for (const f of [...tsFiles('src'), ...tsFiles('worker')]) {
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const m of code.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) {
        // (les identifiants du code dans un gabarit : `${mahinaBase(age)}`)
        const s = m[2].replace(/\$\{[^}]*\}/g, '').replace(/[\w./-]*mahina[\w./|-]*/gi, (w) => (/[-_/.|:]/.test(w) ? '' : w));
        if (/mahina/i.test(s)) bad.push(`${f} : ${m[2]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
