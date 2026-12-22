/** Les morceaux communs au jeu et à l’accueil : fenêtres, choix de la langue, de la difficulté et du peuple, réglage des graphismes */
import { loadLang } from '../i18n/load';
import { tr, getLang, setLang, PLAYER_LANGS, type Lang } from '../i18n';
import { type Civ, CIVS, CIV_NAME, CIV_OPEN, CIV_ORIGIN, MAHINA_AGES, mahinaIsNew } from '../civ';
import { AGES } from '../build/catalog';
import { Quality } from '../save/save';
import { Difficulty, DIFFICULTIES, DIFF_TEXT, DEFAULT_DIFFICULTY } from '../sim/difficulty';
import { ic } from './icons';

export const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;

/** Un texte dans un attribut HTML entre guillemets */
export const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Les boutons du réglage des graphismes (paramètres du jeu, options de l'accueil) */
export const qualityBtns = (now: Quality) => ([['auto', tr('Auto')], ['high', tr('Haute')], ['medium', tr('Normale')], ['low', tr('Réduite')]] as const)
  .map(([k, l]) => `<button type="button" data-q="${k}" class="${now === k ? 'active' : ''}" aria-pressed="${now === k}">${l}</button>`).join('');
/** Un niveau de qualité en une phrase ; `light` : « Auto » est passé de lui-même en mode léger */
export const qualitySay = (qual: Quality, light: boolean) => (qual === 'auto' && light
  ? tr('Le jeu ramait au départ : il est passé en mode léger, avec les réglages de « Réduite ». Cliquez de nouveau sur « Auto » pour refaire l’essai.')
  : qual === 'auto' ? tr('S’ajuste tout seul : part du plus beau, baisse par paliers si le jeu saccade, et remonte quand tout redevient fluide.')
  : qual === 'high' ? tr('Tout au plus beau, avec le halo lumineux des lampes et des feux la nuit. Pour un ordinateur solide.')
  : qual === 'medium' ? tr('Sans halo de nuit. Ombres, détails au loin et particules un peu allégés.')
  : tr('Le mode léger : sans halo ni brume, moins d’herbe et de bêtes, ombres et détails au loin réduits. Il s’allège encore si le jeu saccade. Pour un petit ordinateur ou un portable sur batterie.'));

/** Noms des langues, chacun dans sa propre langue */
const LANG_NAME: Record<Lang, string> = { fr: 'Français', en: 'English', id: 'Bahasa Indonesia' };
/** Le drapeau de chaque langue, en SVG (3 sur 2) : France, Royaume-Uni, Indonésie */
export const LANG_FLAG: Record<Lang, string> = {
  fr: '<svg viewBox="0 0 3 2" preserveAspectRatio="none"><rect width="1" height="2" fill="#0055a4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ef4135"/></svg>',
  en: '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice"><clipPath id="flagUkT"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath>'
    + '<rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/>'
    + '<path d="M0,0L60,30M60,0L0,30" clip-path="url(#flagUkT)" stroke="#c8102e" stroke-width="4"/>'
    + '<path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#c8102e" stroke-width="6"/></svg>',
  id: '<svg viewBox="0 0 3 2" preserveAspectRatio="none"><rect width="3" height="1" fill="#ce1126"/><rect y="1" width="3" height="1" fill="#fff"/></svg>',
};
/**
 * Sélecteur de langue (menu principal et réglages) : un bouton par langue proposée aux joueurs (`PLAYER_LANGS`), celle en cours est
 * enfoncée ; une langue cachée mise par la console (`setLang('id')`) a aussi le sien
 */
export function langPicker(cur: Lang, cls = '') {
  const langs = PLAYER_LANGS.includes(cur) ? PLAYER_LANGS : [...PLAYER_LANGS, cur];
  return `<div class="row langPick ${cls}" role="group" aria-label="${tr('Langue')}">${langs.map((l) => `<button type="button" data-lang="${l}" class="${l === cur ? 'active' : ''}" aria-pressed="${l === cur}" lang="${l}"><span class="flag" aria-hidden="true">${LANG_FLAG[l] ?? ''}</span>${LANG_NAME[l]}</button>`).join('')}</div>`;
}
/**
 * Passe à la langue `l` quand ses textes sont arrivés, puis `after` redessine. D'ici là, les boutons de langue de `box` attendent :
 * un second clic redessinait l'accueil deux fois. Rien ne change si les textes ne viennent pas, ou si `box` a été fermé entre-temps
 */
export async function changeLang(l: Lang, box: HTMLElement, after?: (l: Lang) => void) {
  const btns = box.querySelectorAll<HTMLButtonElement>('[data-lang], .mIdYes');
  btns.forEach((b) => { b.disabled = true; });
  const ok = await loadLang(l);
  btns.forEach((b) => { b.disabled = false; });
  if (!ok || !box.isConnected) return;
  setLang(l);
  after?.(l);
}
/** Branche le sélecteur : un clic change la langue (mémorisée) ; `after` redessine l'écran (en jeu, la page recharge d'elle-même) */
export function bindLangPicker(root: HTMLElement, after?: (l: Lang) => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) => (b.onclick = () => {
    const l = b.dataset.lang as Lang;
    if (l !== getLang()) void changeLang(l, root, after);
  }));
}

/** Confirmation dans le jeu (le confirm() natif est bloqué dans certains navigateurs intégrés) */
export function confirmBox(root: HTMLElement, message: string, ok = 'Confirmer'): Promise<boolean> {
  ok = tr(ok);
  message = tr(message);
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.style.zIndex = '40';
    ov.innerHTML = `<div class="modal panel" style="max-width:380px"><p></p><div class="row"><span class="grow"></span><button data-r="0">${tr('Annuler')}</button><button data-r="1" class="active">${ok}</button></div></div>`;
    $('p', ov).textContent = message;
    const done = (r: boolean) => { ov.remove(); resolve(r); };
    ov.querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => done(b.dataset.r === '1')));
    ov.addEventListener('pointerdown', (e) => { if (e.target === ov) done(false); });
    root.appendChild(ov);
  });
}

/** Les boutons de choix de l'âge de départ (bac à sable) : `data-a` porte l'âge, `aria-pressed` celui qui est choisi, les noms du peuple `civ` */
const ageButtons = (cls: string, pick: number, civ: Civ) => AGES.map((_, i) => `<button type="button" class="${cls}" data-a="${i}" aria-pressed="${i === pick}"><span class="ageNm">${ageNameOf(i, civ)}</span></button>`).join('');
/**
 * Le choix du peuple d'une nouvelle partie (`src/civ.ts`) : une rangée de boutons (`data-c`), sous le titre « Peuple ». Au bac
 * à sable seulement, tant que `CIV_OPEN` est faux. Le nom des âges des boutons voisins (`[data-a]`) suit le peuple choisi
 */
const civRow = (pick: Civ) => `<div class="civRow"><span>${tr('Peuple')}</span><div class="civBtns">${CIVS.map((c) => `<button type="button" class="civBtn" data-c="${c}" aria-pressed="${c === pick}">${tr(CIV_NAME[c])} <small class="civOr">(${tr(CIV_ORIGIN[c])})</small>${c === 'polynesiens' && mahinaIsNew() ? newTag() : ''}</button>`).join('')}</div></div>`;
/** La petite étiquette dorée « Nouveau » d'un peuple pas encore joué (`mahinaIsNew`) */
export const newTag = () => `<span class="newTag">${tr('Nouveau')}</span>`;
/** Le nom d'un âge chez un peuple (les Mahina ont les leurs) */
export const ageNameOf = (i: number, civ: Civ) => (civ === 'polynesiens' ? MAHINA_AGES[i].name : AGES[i].name);
/** Branche la rangée des peuples de `box` : `on` reçoit le peuple choisi ; les boutons des âges prennent ses noms */
function bindCivRow(box: HTMLElement, on: (c: Civ) => void) {
  box.querySelectorAll<HTMLButtonElement>('.civBtn').forEach((b) => (b.onclick = () => {
    const c = b.dataset.c as Civ;
    box.querySelectorAll('.civBtn').forEach((x) => x.setAttribute('aria-pressed', `${x === b}`));
    box.querySelectorAll<HTMLElement>('[data-a] .ageNm').forEach((x) => { x.textContent = ageNameOf(+x.closest<HTMLElement>('[data-a]')!.dataset.a!, c); });
    on(c);
  }));
}

/**
 * Choix de la difficulté d'une nouvelle partie : trois cartes (celle de `current` choisie d'avance), puis « Commencer » ;
 * `note` prévient de ce qui sera écrasé. Au bac à sable, on choisit aussi l'âge de départ (`age` d'avance).
 * Rend la difficulté et l'âge choisis, ou null si le joueur renonce
 */
export function chooseDifficulty(root: HTMLElement, opts: { current?: Difficulty; age?: number; civ?: Civ; note?: string; ok?: string } = {}): Promise<{ d: Difficulty; age: number; civ: Civ } | null> {
  const T = DIFF_TEXT;
  let pick: Difficulty = opts.current ?? DEFAULT_DIFFICULTY, age = opts.age ?? 0, civ: Civ = opts.civ ?? 'europe';
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.style.zIndex = '40';
    ov.innerHTML = `<div class="modal panel diffpick"><div class="mtitle"><h3>${ic('target', 22)} ${T.choose}</h3></div><p class="hint">${T.chooseSub}</p>
      <div class="diffs">${DIFFICULTIES.map((d) => `<button class="diff ${d}" data-d="${d}" aria-pressed="${d === pick}"><b>${ic(T.icon[d], 30, 1.6)}</b><strong>${T.name[d]}</strong><em>${T.tagline[d]}</em><ul>${T.points[d].map((x) => `<li>${x}</li>`).join('')}</ul></button>`).join('')}</div>
      ${CIV_OPEN ? civRow(civ) : ''}<div class="pickAges" ${pick === 'sandbox' ? '' : 'hidden'}>${CIV_OPEN ? '' : civRow(civ)}<span>${T.startAge}</span><div class="ageBtns">${ageButtons('ageBtn', age, civ)}</div></div>
      ${opts.note ? `<p class="hint warn">${ic('alert', 14, 2)}${opts.note}</p>` : ''}
      <div class="row foot"><span class="grow"></span><button data-r="0">${T.cancel}</button><button data-r="1" class="active">${opts.ok ?? T.start}</button></div></div>`;
    const done = (r: { d: Difficulty; age: number; civ: Civ } | null) => { ov.remove(); resolve(r); };
    // l'âge de départ et le peuple ne comptent qu'au bac à sable
    const res = (d: Difficulty) => ({ d, age: d === 'sandbox' ? age : 0, civ: d === 'sandbox' || CIV_OPEN ? civ : 'europe' as Civ });
    bindCivRow(ov, (c) => { civ = c; });
    const sel = () => { ov.querySelectorAll<HTMLElement>('[data-d]').forEach((x) => x.setAttribute('aria-pressed', `${x.dataset.d === pick}`)); $('.pickAges', ov).hidden = pick !== 'sandbox'; };
    ov.querySelectorAll<HTMLButtonElement>('[data-d]').forEach((b) => {
      b.onclick = () => { pick = b.dataset.d as Difficulty; sel(); };
      b.ondblclick = () => done(res(b.dataset.d as Difficulty));
    });
    ov.querySelectorAll<HTMLButtonElement>('.ageBtn').forEach((b) => {
      b.onclick = () => { age = +b.dataset.a!; ov.querySelectorAll('.ageBtn').forEach((x) => x.setAttribute('aria-pressed', `${x === b}`)); };
    });
    ov.querySelectorAll<HTMLButtonElement>('[data-r]').forEach((b) => (b.onclick = () => done(b.dataset.r === '1' ? res(pick) : null)));
    ov.addEventListener('pointerdown', (e) => { if (e.target === ov) done(null); });
    root.appendChild(ov);
  });
}

/** Fenêtre du jeu : titre, contenu, bouton de fermeture ; se ferme aussi d'un clic à côté */
/** `sticky` : une fenêtre qu'on ne peut pas écarter (ni croix, ni clic à côté, ni Échap) : seule sa propre réponse la ferme */
export function modal(root: HTMLElement, cls: string, title: string, body: string, onClose?: () => void, sticky = false): { ov: HTMLElement; close: () => void } {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="modal panel ${cls}"><div class="mtitle"><h3>${title}</h3><button class="x" title="${tr('Fermer')}" aria-label="${tr('Fermer')}">${ic('close', 16, 2)}</button></div>${body}</div>`;
  root.appendChild(ov);
  // Échap ferme la fenêtre du dessus (voir closeTop)
  (ov as HTMLElement & { close?: () => void }).close = () => { if (!sticky) close(); };
  const close = () => { if (!ov.isConnected) return; ov.remove(); onClose?.(); };
  if (sticky) { ov.classList.add('sticky'); $('.x', ov).remove(); return { ov, close }; }
  ov.addEventListener('pointerdown', (e) => { if (e.target === ov) close(); });
  $('.x', ov).onclick = close;
  return { ov, close };
}
