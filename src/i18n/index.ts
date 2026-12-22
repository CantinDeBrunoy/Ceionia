/**
 * Langue du jeu (français, anglais, indonésien). Approche « français source » : le code garde ses textes français et les enveloppe
 * de `tr('texte français')` ; dans une autre langue, `tr` cherche ce texte exact dans les dictionnaires de la langue
 * (src/i18n/en/*.ts, src/i18n/id/*.ts), puis dans ceux de sa langue de repli (l'anglais), et rend le français tel quel en dernier.
 * Voir src/i18n/README.md pour la convention.
 */
export type Lang = 'fr' | 'en' | 'id';
/** Les langues que le code connaît : `setLang` les accepte toutes, même une langue pas encore proposée aux joueurs */
export const LANGS: readonly Lang[] = ['fr', 'en', 'id'];
/**
 * L'indonésien est-il proposé aux joueurs (son bouton dans le sélecteur, la langue du navigateur) ? Caché tant que son dictionnaire
 * était vide (ouvert le 14 déc. 2026, une fois traduit) : `false` le cacherait de nouveau. `setLang('id')` dans la console marche dans les deux cas, pour les essais
 */
export const INDONESIAN_OPEN = true;
/** Les langues proposées aux joueurs : les boutons du sélecteur et la détection par la langue du navigateur */
export const PLAYER_LANGS: readonly Lang[] = LANGS.filter((l) => l !== 'id' || INDONESIAN_OPEN);
export const LANG_KEY = 'ceionia.lang';
/** Les langues traduites (toutes sauf la source), chacune avec ses dictionnaires */
export type TargetLang = Exclude<Lang, 'fr'>;
export const TARGET_LANGS: readonly TargetLang[] = ['en', 'id'];
/**
 * Où `tr` cherche un texte, dans l'ordre : la langue elle-même, puis l'anglais. Le français, la source, vient toujours en dernier.
 * L'indonésien se traduit depuis l'anglais : un texte pas encore traduit s'affiche en anglais, jamais en français
 */
export const CHAIN: Record<Lang, readonly TargetLang[]> = { fr: [], en: ['en'], id: ['id', 'en'] };

/**
 * L'écriture de chaque langue : le deux-points, l'espace avant « % », le séparateur décimal, et quand un nombre prend le singulier
 * (en français 0 et 1, en anglais seul 1 ; en indonésien le nom ne varie pas, la règle anglaise sert au repli vers l'anglais)
 */
const STYLE: Record<Lang, { colon: string; pctSpace: boolean; decimal: string; one: (n: number) => boolean }> = {
  fr: { colon: ' : ', pctSpace: true, decimal: ',', one: (n) => Math.abs(n) < 2 },
  en: { colon: ': ', pctSpace: false, decimal: '.', one: (n) => Math.abs(n) === 1 },
  id: { colon: ': ', pctSpace: false, decimal: ',', one: (n) => Math.abs(n) === 1 },
};

const isLang = (v: unknown): v is Lang => (LANGS as readonly unknown[]).includes(v);

/** La langue du navigateur, si elle est proposée aux joueurs (`in` est l'ancien code de l'indonésien) */
export function browserLang(code: string): Lang | null {
  const l = code.slice(0, 2).toLowerCase();
  const m = l === 'in' ? 'id' : l;
  return (PLAYER_LANGS as readonly string[]).includes(m) ? (m as Lang) : null;
}

/**
 * La langue du premier lancement : la première des langues du navigateur que le jeu propose, dans l'ordre du joueur, sinon
 * l'anglais (un navigateur en japonais ouvrait le jeu en français jusqu'à la 0.1.4)
 */
export function firstLang(codes: readonly string[]): Lang {
  for (const c of codes) {
    const l = browserLang(c);
    if (l) return l;
  }
  return 'en';
}

/** Les fuseaux horaires de l'Indonésie (heure de l'Ouest, du Centre et de l'Est) */
export const ID_ZONES: readonly string[] = ['Asia/Jakarta', 'Asia/Pontianak', 'Asia/Makassar', 'Asia/Jayapura'];
/** Le joueur a refusé la proposition de l'indonésien à l'accueil */
export const ID_HINT_KEY = 'ceionia.saranId';

/**
 * Proposer l'indonésien à l'accueil ? Seulement si le joueur n'a encore choisi aucune langue (`saved` vide), que le jeu s'est
 * ouvert dans une autre, que l'indonésien est proposé, et que l'ordinateur est à l'heure de l'Indonésie ou que l'indonésien est
 * dans ses langues (après une autre). Beaucoup d'Indonésiens ont un navigateur en anglais : le 18 déc. 2026, un joueur
 * d'Indonésie a eu le jeu en anglais
 */
export function suggestIndonesian(cur: Lang, saved: string | null, zone: string, codes: readonly string[], refused: boolean): boolean {
  if (!INDONESIAN_OPEN || cur === 'id' || saved || refused) return false;
  return ID_ZONES.includes(zone) || codes.some((c) => browserLang(c) === 'id');
}

/** La même question, posée au navigateur de cette page */
export function suggestIndonesianHere(): boolean {
  try {
    return suggestIndonesian(lang, localStorage.getItem(LANG_KEY), Intl.DateTimeFormat().resolvedOptions().timeZone ?? '',
      navigator.languages?.length ? navigator.languages : [navigator.language || ''], localStorage.getItem(ID_HINT_KEY) === '1');
  } catch { return false; }
}

/** Langue de départ : celle mémorisée, sinon celle du premier lancement ; hors navigateur (les tests), 'fr' */
function detect(): Lang {
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
    if (isLang(saved)) return saved;
  } catch { /* stockage indisponible */ }
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
    return firstLang(navigator.languages?.length ? navigator.languages : [navigator.language || '']);
  }
  return 'fr';
}

let lang: Lang = detect();
/** change à chaque changement de langue ou de dictionnaire : invalide les textes localisés gardés en mémoire */
let version = 0;
const listeners = new Set<(l: Lang) => void>();
const applyHtmlLang = () => { if (typeof document !== 'undefined') document.documentElement.lang = lang; };
applyHtmlLang();

export const getLang = (): Lang => lang;
/** Le deux-points de la langue : avec une espace insécable devant en français (« Nom : valeur »), collé ailleurs (« Name: value ») */
export const colon = (): string => STYLE[lang].colon;
/** Un pourcentage : « 20 % » en français (espace avant le signe), « 20% » en anglais et en indonésien */
export const pct = (n: number): string => (STYLE[lang].pctSpace ? `${n} %` : `${n}%`);
/** Le séparateur décimal : la virgule en français et en indonésien (« 2,4 »), le point en anglais (« 2.4 ») */
export const decimalSep = (): string => STYLE[lang].decimal;

/** Change la langue (mémorisée, <html lang> à jour) et prévient les abonnés ; sans effet si elle ne change pas */
export function setLang(l: Lang, persist = true) {
  if (!isLang(l) || l === lang) return;
  lang = l;
  version++;
  if (persist) { try { localStorage.setItem(LANG_KEY, l); } catch { /* ignoré */ } }
  applyHtmlLang();
  for (const f of [...listeners]) f(l);
}

/** S'abonne aux changements de langue ; rend la fonction qui se désabonne */
export function onLangChange(fn: (l: Lang) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

// ---------------- Dictionnaires ----------------
/** par langue traduite : texte français exact -> traduction, tous dictionnaires confondus */
const DICT: Record<TargetLang, Map<string, string>> = { en: new Map(), id: new Map() };
/** par langue : nom du dictionnaire qui possède chaque clé (pour repérer les doublons) */
const OWNER: Record<TargetLang, Map<string, string>> = { en: new Map(), id: new Map() };
const duplicates: { key: string; first: string; second: string; a?: string; b?: string; lang: TargetLang }[] = [];
/** par langue : textes passés à tr() sans traduction dans cette langue */
const missing: Record<TargetLang, Set<string>> = { en: new Set(), id: new Set() };

/**
 * Enregistre un dictionnaire { 'texte français': 'traduction' } d'une langue (l'anglais par défaut), appelé à l'import par chaque
 * fichier de src/i18n/en/ et src/i18n/id/
 */
export function registerDict(name: string, dict: Record<string, string>, l: TargetLang = 'en') {
  const map = DICT[l], owner = OWNER[l];
  for (const k of Object.keys(dict)) {
    const first = owner.get(k);
    if (first === undefined) owner.set(k, name);
    else if (map.get(k) !== dict[k]) duplicates.push({ key: k, first, second: name, a: map.get(k), b: dict[k], lang: l });
    map.set(k, dict[k]);
    missing[l].delete(k);
  }
  version++;
}
/** Clés présentes dans plusieurs dictionnaires d'une même langue avec des valeurs différentes (la dernière enregistrée l'emporte) */
export const i18nDuplicates = () => duplicates.slice();
/** Les dictionnaires chargés d'une langue : nom -> nombre d'entrées (pour les tests et le débogage) */
export function i18nDicts(l: TargetLang = 'en'): Map<string, number> {
  const out = new Map<string, number>();
  for (const o of OWNER[l].values()) out.set(o, (out.get(o) ?? 0) + 1);
  return out;
}
/** Toutes les entrées d'une langue (l'anglais par défaut) : texte français -> traduction */
export const i18nEntries = (l: TargetLang = 'en'): ReadonlyMap<string, string> => DICT[l];
/** La langue dans laquelle `tr` rend ce texte français maintenant : la langue courante, sa langue de repli, ou 'fr' */
export function textLang(fr: string): Lang {
  for (const c of CHAIN[lang]) if (DICT[c].has(fr)) return c;
  return 'fr';
}

/** Remplace les {nom} d'un modèle par les valeurs données (un {nom} sans valeur reste tel quel) */
export function fmt(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

/**
 * Traduit un texte français source : dans la langue courante, sinon dans sa langue de repli (l'anglais), sinon le français tel quel
 * (placeholders {n} remplis dans tous les cas).
 * Le texte doit être un littéral SANS interpolation `${…}` : pour une valeur variable, un placeholder {n} et `params`.
 */
export function tr(fr: string, params?: Record<string, string | number>): string {
  if (!fr) return fr;
  let s = fr;
  const chain = CHAIN[lang];
  // en français, on note quand même les textes sans anglais (la couverture se mesure sur l'anglais)
  const own = chain[0] ?? 'en';
  for (const c of chain) {
    const e = DICT[c].get(fr);
    if (e !== undefined) { s = e; break; }
  }
  if (!DICT[own].has(fr)) missing[own].add(fr);
  return params ? fmt(s, params) : s;
}
/** Même chose que tr avec des placeholders (nom explicite pour les textes à variables) */
export const trf = tr;
/** Traduit chaque texte d'une liste (SEASONS, noms par âge, points d'une fiche…) */
export const trs = (list: readonly string[]): string[] => list.map((x) => tr(x));

// ---------------- Données localisées ----------------
/**
 * Remplace des champs de texte d'un objet de données (nom, description, liste de noms par âge, ou les indices d'un tableau) par des
 * accesseurs qui rendent la traduction dans la langue courante : tout le code qui lit `KINDS.house.names[age]` ou `SEASONS[i]`
 * reçoit la bonne langue sans changer. En français les valeurs d'origine sont rendues telles quelles.
 * À appeler une fois, à la fin du fichier qui définit les données : `localize(KINDS.house, ['names', 'desc'])`
 */
export function localize<T extends object>(o: T, fields: readonly (keyof T | number)[]): T {
  for (const f of fields) {
    const raw = (o as Record<PropertyKey, unknown>)[f as PropertyKey];
    if (typeof raw !== 'string' && !Array.isArray(raw)) continue;
    { let m = RAW.get(o); if (!m) RAW.set(o, (m = new Map())); m.set(f as PropertyKey, raw as string | string[]); }
    let cache: { v: number; val: unknown } | null = null;
    Object.defineProperty(o, f as PropertyKey, {
      enumerable: true, configurable: true,
      get() {
        if (lang === 'fr') return raw;
        if (!cache || cache.v !== version) cache = { v: version, val: typeof raw === 'string' ? tr(raw) : (raw as string[]).map((x) => tr(x)) };
        return cache.val;
      },
      set(v) { Object.defineProperty(o, f as PropertyKey, { value: v, writable: true, enumerable: true, configurable: true }); },
    });
  }
  return o;
}

/** les textes français d'origine des champs localisés (la recherche cherche dans toutes les langues) */
const RAW = new WeakMap<object, Map<PropertyKey, string | string[]>>();
/**
 * Un texte dans toutes les langues, sans doublon : le champ `f` d'un objet localisé (son français d'origine et ses traductions),
 * ou un texte français passé à `tr`. Sert à la recherche, qui trouve un nom tapé en français comme en anglais ou en indonésien
 */
export function bothLangs(fr: string): string[] {
  const out = [fr];
  for (const l of TARGET_LANGS) { const e = DICT[l].get(fr); if (e && !out.includes(e)) out.push(e); }
  return out;
}
export function bothOf(o: object, f: PropertyKey): string[] {
  const raw = RAW.get(o)?.get(f) ?? (o as Record<PropertyKey, unknown>)[f];
  const list = typeof raw === 'string' ? [raw] : Array.isArray(raw) ? (raw as string[]) : [];
  return [...new Set(list.filter(Boolean).flatMap(bothLangs))];
}

// ---------------- Clés stables (rares) ----------------
type Keyed = { fr: string; en: string } & Partial<Record<Lang, string>>;
const KEYED = new Map<string, Keyed>();
/** Textes à clé stable : { 'menu.title': { fr: '…', en: '…', id: '…' } } (préférer tr() ; pour les textes réutilisés sous un identifiant) */
export function registerKeys(entries: Record<string, Keyed>) { for (const k of Object.keys(entries)) KEYED.set(k, entries[k]); }
/** Texte d'une clé stable dans la langue courante, avec le même repli que `tr` (la clé elle-même si elle est inconnue) */
export function t(key: string, params?: Record<string, string | number>): string {
  const e = KEYED.get(key);
  let s = e ? e.fr : key;
  if (e) for (const c of CHAIN[lang]) { const v = e[c]; if (v !== undefined) { s = v; break; } }
  return fmt(s, params);
}

// ---------------- Pluriels ----------------
/**
 * Mot au singulier ou au pluriel selon la langue : en français 0 et 1 sont au singulier, en anglais (et en indonésien) seul 1 l'est.
 * Les deux formes françaises sont traduites par le dictionnaire (`'habitant': 'inhabitant'`, `'habitants': 'inhabitants'`).
 * En indonésien le nom ne varie pas : le dictionnaire donne le même mot aux deux formes (`'habitant': 'penduduk'`,
 * `'habitants': 'penduduk'`) ; une forme qui manque se replie sur l'anglais, au bon nombre.
 * Rend le mot seul : `${n} ${plural(n, 'habitant', 'habitants')}`
 */
export function plural(n: number, one: string, many: string): string {
  return tr(STYLE[lang].one(n) ? one : many);
}
/** Le nombre et le mot : « 1 habitant », « 12 habitants » / « 1 inhabitant », « 12 inhabitants » */
export const nplural = (n: number, one: string, many: string) => `${n} ${plural(n, one, many)}`;

// ---------------- Couverture ----------------
/**
 * Les textes français passés à tr() depuis le lancement (jeu ou tests) qui n'ont pas de traduction dans une langue : par défaut celle
 * en cours (l'anglais quand on joue en français)
 */
export function i18nMissing(l: TargetLang = lang === 'fr' ? 'en' : lang): string[] { return [...missing[l]].sort(); }
/** Vide les listes (pour mesurer une zone à la fois) */
export function i18nResetMissing() { for (const l of TARGET_LANGS) missing[l].clear(); }

if (typeof window !== 'undefined') Object.assign(window, { i18nMissing, i18nDuplicates, setLang, getLang });
