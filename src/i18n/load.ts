/**
 * Les dictionnaires, chargés à la demande : chacun pèse environ 0,7 Mo de textes, et le jeu les téléchargeait tous les deux avant
 * de s'ouvrir, même en français (audit du 22 déc. 2026). `boot` attend ceux de la langue du joueur, l'accueil ceux de la
 * langue qu'il choisit, et le reste vient au calme (`loadRest` : la recherche trouve un nom tapé dans une autre langue).
 * L'accroche des noms de fichiers dans la page est dans `vite.config.ts` (`langPreload`)
 */
import { CHAIN, TARGET_LANGS, setLang, type Lang, type TargetLang } from './index';

const FILES: Record<TargetLang, () => Promise<unknown>> = { en: () => import('./en'), id: () => import('./id') };
const got = new Map<TargetLang, Promise<void>>();

function loadDict(l: TargetLang): Promise<void> {
  let p = got.get(l);
  if (!p) {
    // (un dictionnaire qui ne vient pas n'empêche pas de jouer : le texte se replie, et on pourra réessayer)
    p = FILES[l]().then(() => {}, (e) => { got.delete(l); console.warn('Dictionnaire', l, e); });
    got.set(l, p);
  }
  return p;
}

/** Les textes d'une langue et de sa langue de repli ; à attendre avant `setLang` */
export const loadLang = (l: Lang): Promise<void> => Promise.all(CHAIN[l].map(loadDict)).then(() => {});
/** Tous les autres dictionnaires, une fois la partie lancée */
export const loadRest = (): Promise<void> => TARGET_LANGS.reduce((p, l) => p.then(() => loadDict(l)), Promise.resolve());

// (à la console, `setLang('id')` charge ses textes d'abord)
if (typeof window !== 'undefined') Object.assign(window, { setLang: (l: Lang) => loadLang(l).then(() => setLang(l)) });
