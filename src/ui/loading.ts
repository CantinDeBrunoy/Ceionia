import { tr } from '../i18n';
import { VoyageFilm } from './voyage';
import { OpeningFilm } from './opening';
import type { Civ } from '../civ';
import { openFilmsFor } from '../openingCine';
import { voyFilmsFor } from '../voyageCine';

/** les sommets au-dessus du titre (vectoriels, nets à toute taille) : une ombre décalée, puis le crème */
const PEAK_SHAPES = [
    'M695,355 L835,185 L888,246 L828,302 Z',
    'M905,236 L1010,105 L1146,272 L1088,262 L1052,256 L1014,280 L962,250 Z',
    'M1160,266 L1190,243 L1258,340 L1218,300 L1176,292 Z',
    'M628,410 Q1000,296 1348,415 Q1000,332 628,410 Z',
];
const drawPeaks = (fill: string, dx: number, dy: number) => PEAK_SHAPES.map((d) => `<path d="${d}" fill="${fill}" transform="translate(${dx} ${dy})"/>`).join('');
/** le logo de l'accueil et du chargement : les sommets au-dessus du titre « Ceionia » */
export const LOGO_PEAKS = `<svg class="mPeaks" viewBox="610 95 760 330" aria-hidden="true">${drawPeaks('#bfa992', 3, 5)}${drawPeaks('#fbf4e8', 0, 0)}</svg>`;

/** l'ampoule devant le conseil */
const BULB = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 5a5.5 5.5 0 0 0-3.3 9.9c.6.5.8 1.1.8 1.8v.3h5v-.3c0-.7.3-1.3.8-1.8A5.5 5.5 0 0 0 12 5z"/><path d="M12 1.5v1.2M4.6 4.6l.9.9M19.4 4.6l-.9.9M2.5 11h1.3M21.5 11h-1.3"/></svg>';

/**
 * La vidéo du fond animé de l'accueil (dans public/menu/, sans extension) : la WebM (VP9, 0,7 Mo) d'abord, le MP4 (H.264, 1,1 Mo)
 * pour un navigateur qui ne lit pas la WebM ; vide : l'image fixe `fond.webp` sert seule
 */
export const MENU_VIDEO = 'fond';

/**
 * Le fond de l'accueil et du chargement, classe `cls` : la vidéo en boucle, sans le son, sur l'image fixe en attendant
 * qu'elle démarre ; l'image seule si `video` est faux (le chargement) ou si le système demande moins d'animations.
 * Le chargement d'une partie mahina (`civ`) a son image, peinte dans la même manière : le lagon et le village de
 * l'île, `fond-mahina.webp` (l'accueil et sa vidéo restent ceux de tous)
 */
export function menuBg(cls: string, video = true, civ: Civ = 'europe'): string {
  if (!video && civ === 'polynesiens') return `<img class="${cls}" src="./menu/fond-mahina.webp" alt="" decoding="async">`;
  const still = !video || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return MENU_VIDEO && !still
    ? `<video class="${cls}" poster="./menu/fond.webp" muted loop autoplay playsinline preload="auto" disablepictureinpicture aria-hidden="true"><source src="./menu/${MENU_VIDEO}.webm" type="video/webm"><source src="./menu/${MENU_VIDEO}.mp4" type="video/mp4"></video>`
    : `<img class="${cls}" src="./menu/fond.webp" alt="" decoding="async">`;
}

/** Conseils montrés pendant le chargement, un à la fois (textes français, traduits à l'affichage) */
export const LOAD_TIPS = [
  'Planifiez bien vos constructions pour une ville prospère.',
  'Le village grandit quand ses besoins sont comblés : nourriture, eau, logement, travail.',
  'Clic droit pour tourner la vue, molette pour zoomer.',
  'R tourne le bâtiment que vous tenez en main.',
  'Les expéditions débloquent de nouveaux bâtiments.',
  'P : le mode photo, pour admirer votre village.',
  'Cliquez sur une condition de l’âge suivant pour trouver ce qui manque.',
  'Sculptez le relief, creusez des lacs, faites naître des montagnes.',
];
/** L'avancée de la barre une fois les modèles chargés (le reste : le monde, les shaders, les premières images) */
export const MODELS_K = 0.2;
/** Temps d'affichage d'un conseil (ms) */
const TIP_MS = 4500;

/**
 * Écran de chargement : sur le paysage de l'accueil, voilé de clair au centre, l'emblème, le nom du jeu, l'étape en cours,
 * une barre et un conseil qui change. Il couvre la vue pendant le chargement des modèles et la préparation du monde
 * (construction, shaders du jour et de la nuit, premières images), puis s'efface en fondu : la partie tourne déjà dessous.
 * En mode traversée (`voyage`, le monde qui s'agrandit), il n'a ni emblème ni conseil : c'est le film de la cinématique
 * « Explorer le monde » (`VoyageFilm`, la brume dessous ; l'avancée en mince filet doré). En mode ouverture (`opening`, une
 * partie neuve), c'est le film de la cinématique d'ouverture (`OpeningFilm`, la nuée dessous). Prêt avant la fin du film, il
 * attend qu'il finisse (classe `ready`) avant de s'effacer
 */
export class LoadingScreen {
  readonly el: HTMLElement;
  private label: HTMLElement;
  private bar: HTMLElement;
  /** avancée affichée (la barre ne recule jamais) */
  private k = 0;
  private tipTimer = 0;
  /** le film de la traversée (mode `voyage`) ou de l'ouverture (mode `opening`) */
  readonly film: VoyageFilm | OpeningFilm | null = null;

  /**
   * `voyage` : la traversée (`true`) ou l'ouverture d'une partie neuve (`'opening'`) ; `hold` (la traversée, avant le
   * rechargement) : la brume seule, le film attend la page d'après ; `civ` : le peuple de la partie, dont le film joue (le
   * film européen tant que le sien manque)
   */
  constructor(root: HTMLElement, voyage: boolean | 'opening' = false, hold = false, civ: Civ = 'europe') {
    const el = (this.el = document.createElement('div'));
    el.id = 'loadScreen';
    el.setAttribute('role', 'status');
    if (voyage === 'opening') {
      el.className = 'opening';
      this.film = new OpeningFilm(el, `${LOGO_PEAKS}<h1>Ceionia</h1>`, openFilmsFor(civ));
      this.label = el.querySelector('.ldStep')!;
      this.bar = el.querySelector('.ldBar i')!;
      root.appendChild(el);
      return;
    }
    if (voyage) {
      el.className = 'voyage';
      const film = (this.film = new VoyageFilm(el, hold, voyFilmsFor(civ)));
      film.onProgress = () => this.draw();
      this.label = el.querySelector('.ldStep')!;
      this.bar = el.querySelector('.ldBar i')!;
      root.appendChild(el);
      return;
    }
    el.innerHTML = `${menuBg('ldBg', false, civ)}<div class="ldBox">${LOGO_PEAKS}<h1>Ceionia</h1><p class="ldStep"></p><div class="ldBar"><i></i></div><p class="ldTip">${BULB}<span></span></p></div>`;
    this.label = el.querySelector('.ldStep')!;
    this.bar = el.querySelector('.ldBar i')!;
    // un conseil au hasard, puis le suivant toutes les quelques secondes
    const tip = el.querySelector<HTMLElement>('.ldTip span')!;
    let i = Math.floor(Math.random() * LOAD_TIPS.length);
    const show = () => { tip.textContent = tr(LOAD_TIPS[i % LOAD_TIPS.length]); i++; };
    show();
    this.tipTimer = window.setInterval(show, TIP_MS);
    root.appendChild(el);
  }

  /** Étape en cours (texte français, traduit ici ; `detail` ajouté tel quel) et avancée de la barre, de 0 à 1 */
  step(label: string, k: number, detail = '') {
    const text = detail ? `${tr(label)} ${detail}` : tr(label);
    if (this.label.textContent !== text) this.label.textContent = text;
    this.k = Math.max(this.k, Math.min(1, k));
    this.draw();
    // (l'ouverture : avant le film, son vrai chargement montre les modèles, qui vont jusqu'à `MODELS_K`)
    if (this.film instanceof OpeningFilm) this.film.models(text, this.k / MODELS_K);
  }

  /** La barre ; la traversée, tant que son film n'est pas parti : les modèles et le téléchargement du film ensemble */
  private draw() {
    const f = this.film, k = f instanceof VoyageFilm && !f.rolled ? (MODELS_K * (Math.min(1, this.k / MODELS_K) + f.fileK)) / 2 : this.k;
    this.bar.style.width = `${Math.round(k * 1000) / 10}%`;
  }

  /** La scène est prête : l'écran s'efface en fondu, puis disparaît (`now` : tout de suite, sans fondu) */
  done(now = false) {
    clearInterval(this.tipTimer);
    if (this.film && !now && !this.el.classList.contains('ready')) {
      // (la traversée, l'ouverture : le film va au bout, ou jusqu'à « Passer », avant que l'écran ne s'efface)
      this.k = 1;
      this.bar.style.width = '100%';
      this.el.classList.add('ready');
      this.film.whenDone(() => this.done());
      return;
    }
    this.film?.dispose();
    if (now) { this.el.remove(); return; }
    this.k = 1;
    this.bar.style.width = '100%';
    this.el.classList.add('out');
    setTimeout(() => this.el.remove(), 600);
  }
}

/** Attend que le navigateur ait affiché l'écran (avant un long calcul qui le figerait sans qu'on l'ait vu) */
export const painted = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
