import { describe, it, expect, afterEach } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tr, trf, trs, t, registerKeys, plural, nplural, fmt, setLang, getLang, onLangChange, registerDict, i18nMissing, i18nResetMissing, i18nDuplicates, i18nEntries, i18nDicts, colon, pct, decimalSep, textLang, bothLangs, browserLang, firstLang, suggestIndonesian, LANGS, PLAYER_LANGS, INDONESIAN_OPEN } from '../src/i18n';
import '../src/i18n/en';
import '../src/i18n/id';

afterEach(() => setLang('fr', false));

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');

describe('i18n : langue et traduction', () => {
  it('le français est la langue par défaut hors navigateur, et tr rend la source', () => {
    expect(getLang()).toBe('fr');
    registerDict('test', { 'Bonjour tout le monde': 'Hello everyone', '{n} habitants disponibles': '{n} inhabitants available' });
    expect(tr('Bonjour tout le monde')).toBe('Bonjour tout le monde');
    expect(tr('{n} habitants disponibles', { n: 3 })).toBe('3 habitants disponibles');
  });

  it('en anglais, tr rend la traduction, les placeholders sont remplis, une clé manquante reste en français', () => {
    registerDict('test', { 'Bonjour tout le monde': 'Hello everyone', '{n} habitants disponibles': '{n} inhabitants available' });
    setLang('en', false);
    expect(tr('Bonjour tout le monde')).toBe('Hello everyone');
    expect(trf('{n} habitants disponibles', { n: 3 })).toBe('3 inhabitants available');
    expect(tr('Phrase sans traduction {x}', { x: 1 })).toBe('Phrase sans traduction 1');
    expect(i18nMissing()).toContain('Phrase sans traduction {x}');
    expect(trs(['Bonjour tout le monde'])).toEqual(['Hello everyone']);
  });

  it('les évènements de changement de langue sont émis une fois par changement', () => {
    const seen: string[] = [];
    const off = onLangChange((l) => seen.push(l));
    setLang('en', false); setLang('en', false); setLang('fr', false);
    off(); setLang('en', false);
    expect(seen).toEqual(['en', 'fr']);
  });

  it('pluriel : en français 0 et 1 au singulier, en anglais seul 1', () => {
    registerDict('test', { habitant: 'inhabitant', habitants: 'inhabitants' });
    expect(nplural(0, 'habitant', 'habitants')).toBe('0 habitant');
    expect(plural(2, 'habitant', 'habitants')).toBe('habitants');
    setLang('en', false);
    expect(nplural(0, 'habitant', 'habitants')).toBe('0 inhabitants');
    expect(nplural(1, 'habitant', 'habitants')).toBe('1 inhabitant');
  });

  it('clés stables et fmt', () => {
    registerKeys({ 'test.k': { fr: 'Salut {a}', en: 'Hi {a}' } });
    expect(t('test.k', { a: 'Zoé' })).toBe('Salut Zoé');
    setLang('en', false);
    expect(t('test.k', { a: 'Zoé' })).toBe('Hi Zoé');
    expect(t('inconnue')).toBe('inconnue');
    expect(fmt('{a}-{b}', { a: 1 })).toBe('1-{b}');
  });
});

describe('i18n : l’indonésien et le repli', () => {
  it('repli id → en → fr : l’indonésien s’il existe, sinon l’anglais, sinon le français', () => {
    registerDict('test', { 'Essai repli A': 'Fallback test A', 'Essai repli B': 'Fallback test B', 'Essai {n} repli': 'Test {n} fallback' });
    registerDict('test-id', { 'Essai repli A': 'Uji cadangan A', 'Essai {n} repli': 'Uji {n} cadangan' }, 'id');
    setLang('id', false);
    expect(getLang()).toBe('id');
    expect(tr('Essai repli A')).toBe('Uji cadangan A');
    expect(tr('Essai {n} repli', { n: 2 })).toBe('Uji 2 cadangan');
    expect(tr('Essai repli B')).toBe('Fallback test B');
    expect(tr('Essai repli C sans rien')).toBe('Essai repli C sans rien');
    expect(textLang('Essai repli A')).toBe('id');
    expect(textLang('Essai repli B')).toBe('en');
    expect(textLang('Essai repli C sans rien')).toBe('fr');
    // la liste des manques, en indonésien, compte ce qui n'a pas d'indonésien (même s'il a de l'anglais)
    expect(i18nMissing()).toContain('Essai repli B');
    expect(i18nMissing()).not.toContain('Essai repli A');
    expect(i18nMissing('en')).not.toContain('Essai repli B');
    // l'anglais et le français ne voient pas l'indonésien
    setLang('en', false);
    expect(tr('Essai repli A')).toBe('Fallback test A');
    setLang('fr', false);
    expect(tr('Essai repli A')).toBe('Essai repli A');
    expect(bothLangs('Essai repli A')).toEqual(['Essai repli A', 'Fallback test A', 'Uji cadangan A']);
  });

  it('pluriel en indonésien : le même mot aux deux formes, et le repli anglais garde le bon nombre', () => {
    registerDict('test', { 'pomme': 'apple', 'pommes': 'apples', 'poire': 'pear', 'poires': 'pears' });
    registerDict('test-id', { 'pomme': 'apel', 'pommes': 'apel' }, 'id');
    setLang('id', false);
    expect(nplural(1, 'pomme', 'pommes')).toBe('1 apel');
    expect(nplural(12, 'pomme', 'pommes')).toBe('12 apel');
    expect(nplural(0, 'poire', 'poires')).toBe('0 pears');
    expect(nplural(1, 'poire', 'poires')).toBe('1 pear');
  });

  it('écriture : deux-points, pourcentage et décimales de chaque langue', () => {
    expect([colon(), pct(20), decimalSep()]).toEqual([' : ', '20 %', ',']);
    setLang('en', false);
    expect([colon(), pct(20), decimalSep()]).toEqual([': ', '20%', '.']);
    setLang('id', false);
    expect([colon(), pct(20), decimalSep()]).toEqual([': ', '20%', ',']);
  });

  it('clés stables : l’indonésien, sinon l’anglais', () => {
    registerKeys({ 'test.id': { fr: 'Salut', en: 'Hi', id: 'Halo' }, 'test.en': { fr: 'Passer', en: 'Skip' } });
    setLang('id', false);
    expect(t('test.id')).toBe('Halo');
    expect(t('test.en')).toBe('Skip');
  });

  it('tant que l’indonésien est caché : pas de bouton, pas de détection par le navigateur, mais setLang marche', () => {
    expect(LANGS).toContain('id');
    expect(PLAYER_LANGS.includes('id')).toBe(INDONESIAN_OPEN);
    expect(browserLang('fr-FR')).toBe('fr');
    expect(browserLang('en-US')).toBe('en');
    expect(browserLang('de-DE')).toBe(null);
    expect(browserLang('id-ID')).toBe(INDONESIAN_OPEN ? 'id' : null);
    expect(browserLang('in')).toBe(INDONESIAN_OPEN ? 'id' : null);
    setLang('id', false);
    expect(getLang()).toBe('id');
  });

  it('premier lancement : la première langue du navigateur proposée, sinon l’anglais', () => {
    expect(firstLang(['fr-FR', 'en'])).toBe('fr');
    expect(firstLang(['en-GB'])).toBe('en');
    expect(firstLang(['ja-JP'])).toBe('en');
    expect(firstLang(['br', 'fr-FR', 'en'])).toBe('fr');
    expect(firstLang([''])).toBe('en');
    expect(firstLang([])).toBe('en');
  });

  it('l’indonésien proposé à l’accueil : à l’heure de l’Indonésie ou parmi les langues, sans langue choisie ni refus', () => {
    expect(suggestIndonesian('en', null, 'Asia/Jakarta', ['en-US'], false)).toBe(INDONESIAN_OPEN);
    expect(suggestIndonesian('en', null, 'Asia/Makassar', ['en'], false)).toBe(INDONESIAN_OPEN);
    expect(suggestIndonesian('en', null, 'Europe/Paris', ['en-US', 'id'], false)).toBe(INDONESIAN_OPEN);
    expect(suggestIndonesian('en', null, 'Europe/Paris', ['en-US'], false)).toBe(false);
    expect(suggestIndonesian('id', null, 'Asia/Jakarta', ['id'], false)).toBe(false);
    expect(suggestIndonesian('en', 'en', 'Asia/Jakarta', ['en'], false)).toBe(false);
    expect(suggestIndonesian('en', null, 'Asia/Jakarta', ['en'], true)).toBe(false);
  });

  it('les noms des habitants : la liste anglaise en indonésien', async () => {
    const { firstName } = await import('../src/sim/citizens');
    setLang('en', false);
    const en = [1, 2, 3].map((i) => firstName(i, 2, i % 2 === 0));
    setLang('id', false);
    expect([1, 2, 3].map((i) => firstName(i, 2, i % 2 === 0))).toEqual(en);
  });

  it('les zones des Enfers : « the » en anglais et en repli anglais, sans article en indonésien', async () => {
    const { zoneThe, zoneOf, HELL_ZONES } = await import('../src/world/hell');
    setLang('en', false);
    const the = zoneThe(1);
    expect(the.startsWith('the ')).toBe(true);
    setLang('fr', false);
    const fr = HELL_ZONES[1].name;
    setLang('id', false);
    // l'indonésien a son propre nom de zone, sans article anglais
    expect(zoneThe(1)).not.toMatch(/^the /);
    expect(zoneThe(1)).toBe(zoneOf(1));
    expect(zoneThe(1)).not.toBe(fr);
  });
});

describe('i18n : dictionnaires', () => {
  it('chaque entrée garde les mêmes placeholders en français et en anglais', () => {
    const bad = [...i18nEntries()].filter(([fr, en]) => holes(fr) !== holes(en)).map(([fr]) => fr);
    expect(bad).toEqual([]);
  });

  it('chaque entrée indonésienne garde les mêmes placeholders, n’est pas vide et traduit une clé de l’anglais', () => {
    const id = [...i18nEntries('id')];
    expect(id.filter(([fr, v]) => holes(fr) !== holes(v)).map(([fr]) => fr)).toEqual([]);
    expect(id.filter(([, v]) => !v.trim()).map(([fr]) => fr)).toEqual([]);
    // l'indonésien se traduit depuis l'anglais : une clé inconnue de l'anglais est une faute de frappe (le texte resterait en anglais)
    expect(id.filter(([fr]) => !i18nEntries().has(fr)).map(([fr]) => fr)).toEqual([]);
  });

  it('aucune traduction vide, aucune clé en double entre dictionnaires', () => {
    expect([...i18nEntries()].filter(([, en]) => !en.trim()).map(([fr]) => fr)).toEqual([]);
    const dup = i18nDuplicates().filter((d) => d.second !== 'test' && d.first !== 'test');
    for (const d of dup) console.warn(`i18n : clé en double (${d.first} / ${d.second}) : ${d.key}`);
    expect(dup).toEqual([]);
    expect(i18nDicts().size).toBeGreaterThan(0);
    const dupId = i18nDuplicates().filter((d) => d.lang === 'id' && !d.first.startsWith('test') && !d.second.startsWith('test'));
    expect(dupId).toEqual([]);
  });
});

/** Les littéraux passés à tr()/trf()/plural() dans src/, trouvés dans le code (sans lancer le jeu) */
function scan() {
  const found: { file: string; text: string; interpolated: boolean }[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { if (f !== 'i18n') walk(p); continue; }
      if (!p.endsWith('.ts')) continue;
      const src = readFileSync(p, 'utf8');
      for (const m of src.matchAll(/(?<![\w.$])(?:tr|trf)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
        const raw = m[2];
        const text = m[1] === '`' ? raw : raw.replace(/\\(['"\\])/g, '$1');
        found.push({ file: p, text, interpolated: m[1] === '`' && raw.includes('${') });
      }
    }
  };
  walk('src');
  return found;
}

describe('i18n : données localisées', () => {
  it('les noms par âge, les âges, les saisons et DIFF_TEXT suivent la langue', async () => {
    const { KINDS, AGES, SEASONS, BUILD_CATS } = await import('../src/build/catalog');
    const { DIFF_TEXT } = await import('../src/sim/difficulty');
    registerDict('test', { Hutte: 'Hut', 'Maison antique': 'Ancient house' });
    expect(KINDS.house.names[0]).toBe('Hutte');
    expect(SEASONS[0]).toBe('Printemps');
    expect(DIFF_TEXT.name.easy).toBe('Facile');
    expect(DIFF_TEXT.play('easy')).toBe('Jouer en Facile');
    setLang('en', false);
    expect(KINDS.house.names.slice(0, 2)).toEqual(['Hut', 'Ancient house']);
    expect(AGES[0].name).toBe('Prehistory');
    expect(SEASONS[1]).toBe('Summer');
    expect(BUILD_CATS[0].label).toBe('Housing');
    expect(DIFF_TEXT.name.easy).toBe('Easy');
    expect(DIFF_TEXT.play('easy')).toBe('Play Easy');
    expect(DIFF_TEXT.points.sandbox.length).toBe(3);
    setLang('fr', false);
    expect(KINDS.house.names[0]).toBe('Hutte');
  });
});

describe('i18n : couverture', () => {
  it('aucun tr() ne contient d\'interpolation ${…} : il faut un placeholder {n} et des params', () => {
    expect(scan().filter((f) => f.interpolated).map((f) => `${f.file} : ${f.text}`)).toEqual([]);
  });

  it('textes de tr() sans traduction anglaise (informatif ; I18N_STRICT=1 pour échouer)', () => {
    i18nResetMissing();
    const miss = [...new Set(scan().filter((f) => !f.interpolated && !i18nEntries().has(f.text)).map((f) => f.text))];
    if (miss.length) console.info(`i18n : ${miss.length} texte(s) sans traduction anglaise, ex. :\n  ${miss.slice(0, 15).join('\n  ')}`);
    if (process.env.I18N_STRICT) expect(miss).toEqual([]);
    else expect(Array.isArray(miss)).toBe(true);
  });

  it('couverture indonésienne : entrées de l’anglais sans indonésien (informatif)', () => {
    const en = i18nEntries(), id = i18nEntries('id');
    const done = [...en.keys()].filter((k) => id.has(k)).length;
    console.info(`i18n : indonésien ${done} / ${en.size} entrées traduites (${Math.round((100 * done) / Math.max(1, en.size))} %)`);
    expect(done).toBeLessThanOrEqual(en.size);
  });
});
