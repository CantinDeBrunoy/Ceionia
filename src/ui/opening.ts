import { tr } from '../i18n';
import { type CineFilm, OPEN_FALLBACK, OPEN_FILM, openFallbackPlan, openFilmCaptionAt } from '../openingCine';
import { KINGDOM_TEXT } from './kingdom';
import { FILM_WAIT, PLAY_AHEAD, WHOLE_WAIT, bufferedFrom0, filmChain, firstFrames } from './filmLoad';
import { skipAsk } from './skipAsk';

/**
 * Le film de la cinématique d'ouverture (partition dans `openingCine.ts`) : deux plans faits par l'auteur avec Gemini
 * (`public/ouverture/`, WebM puis MP4 de secours). Il tient lieu d'écran de chargement d'une partie neuve. D'abord un vrai
 * chargement (l'emblème sur la nuée, les modèles et le début du film), puis le film part (`roll`) dès qu'il en est arrivé
 * assez pour jouer sans s'arrêter, et le jeu ne se bâtit derrière lui qu'une fois le film arrivé tout entier (`loaded`) :
 * la construction fige le fil principal, qui fait aussi venir la vidéo (voir `filmLoad.ts`). Sans vidéo (fichiers absents,
 * illisibles, ou trop lents à venir), le fondu de remplacement : l'image de l'accueil qui s'approche lentement, les mêmes
 * bandeaux, puis la nuée. Fini avant que la partie ne soit prête, il laisse la nuée et ses nuages de papier jusqu'au bout ;
 * le plan en direct (`openingStage.ts`) s'ouvre sur la même nuée
 */

/** La nuée sous le film : ce qui reste quand il est fini (styles « La cinématique d'ouverture » de `style.css`) */
const CLOUDS = '<div class="opSky" aria-hidden="true"><i class="opPuff p0"></i><i class="opPuff p1"></i><i class="opPuff p2"></i></div>';
/**
 * Le fondu de remplacement : l'image du film, qui s'approche (l'image de l'accueil retouchée sans village ni maison, une
 * vallée sauvage ; le lagon chez les Mahina). Son image manque : la vallée
 */
const STILL = '<div class="opStill" aria-hidden="true"><img alt="" decoding="async"></div>';

type Caption = { text: string; sub?: string; delay: number; dur: number };

export class OpeningFilm {
  readonly video: HTMLVideoElement;
  private cap: HTMLElement;
  private sub: HTMLElement;
  private skipped = false;
  private ended = false;
  /** le fondu de remplacement joue (à la place de la vidéo), et sa minuterie de fin */
  private plating = false;
  private plateTimer = 0;
  private onEnd: (() => void)[] = [];
  private keyHandler: (e: KeyboardEvent) => void;
  /** le film peut partir (faux : pas de film, le fondu de remplacement) ; il est arrivé tout entier */
  private file: Promise<boolean>;
  private fileOk: (ok: boolean) => void = () => {};
  private given = false;
  private whole: Promise<void>;
  private wholeOk: () => void = () => {};
  private lateTimer = 0;
  /** l'avancée du vrai chargement : les modèles (null : déjà chargés), le film */
  private modelsK: number | null = null;
  private modelsLabel = '';
  private fileK = 0;
  private loadStep: HTMLElement;
  private loadBar: HTMLElement;
  /** le film dont le fichier est essayé, puis celui qui joue : ses bandeaux et l'image de son fondu de remplacement */
  film: CineFilm;
  private still: HTMLImageElement;
  private stillBad = false;

  /**
   * `box` : l'emblème et le nom du jeu (ceux de l'écran de chargement), posés au-dessus de l'avancée du vrai chargement. Le
   * film se télécharge tout de suite, mais ne part qu'à l'appel de `roll`. `films` : celui du peuple joué, puis le film
   * européen de repli (`openFilmsFor`) : un fichier qui manque passe au suivant, et les bandeaux suivent le film qui joue
   */
  constructor(private el: HTMLElement, box = '', films: readonly CineFilm[] = [OPEN_FILM]) {
    this.film = films[0] ?? OPEN_FILM;
    el.classList.add('wait');
    el.innerHTML = `${CLOUDS}${STILL}<video class="opFilm gone" muted playsinline preload="none" disablepictureinpicture aria-hidden="true"></video>
      <div class="kc-bar t"></div><div class="kc-bar b"></div><div class="kc-cap"><b></b><small></small></div>
      <button class="kc-skip opSkip" type="button">${KINGDOM_TEXT.skip}</button><div class="ldBar opFilet"><i></i></div><p class="ldStep" hidden></p>
      <div class="opLoad">${box}<p class="opLoadStep"></p><div class="opLoadBar"><i></i></div></div>`;
    this.video = el.querySelector('video')!;
    this.cap = el.querySelector('.kc-cap b')!;
    this.sub = el.querySelector('.kc-cap small')!;
    this.loadStep = el.querySelector('.opLoadStep')!;
    this.loadBar = el.querySelector('.opLoadBar i')!;
    this.still = el.querySelector('.opStill img')!;
    // (l'image du peuple manque : la vallée, et le fondu de remplacement prendra les bandeaux européens qui vont avec)
    this.still.onerror = () => { if (this.still.getAttribute('src') !== OPEN_FILM.still) { this.stillBad = true; this.still.src = OPEN_FILM.still!; } };
    this.still.src = this.film.still ?? OPEN_FILM.still!;
    const v = this.video;
    v.addEventListener('ended', () => this.finish());
    v.addEventListener('timeupdate', () => this.paint());
    // (le film en flux : la WebM, puis le MP4 de secours ; trop lent à venir, le fondu de remplacement)
    this.file = new Promise((ok) => { this.fileOk = ok; });
    this.whole = new Promise((ok) => { this.wholeOk = ok; });
    // (le fichier d'un film manque : le site rend la page du jeu, que la vidéo ne sait pas lire, et l'erreur passe au suivant)
    const urls = filmChain(films, (t) => v.canPlayType(t));
    let next = 0;
    const load = () => {
      if (next >= urls.length) { this.give(false); return; }
      const u = urls[next++];
      this.film = u.film;
      v.src = u.url;
      v.load();
    };
    v.preload = 'auto';
    v.addEventListener('error', () => { if (!this.given) load(); else if (!this.ended) this.plate(); });
    for (const e of ['progress', 'canplaythrough', 'suspend', 'loadeddata']) v.addEventListener(e, () => this.watch());
    this.lateTimer = window.setTimeout(() => this.give(false), FILM_WAIT);
    load();
    this.drawLoad();
    // (en deux temps : le premier appui demande « Vraiment passer ? », voir `skipAsk`)
    const ask = skipAsk(el, () => this.skip());
    el.querySelector<HTMLButtonElement>('.opSkip')!.onclick = (e) => { e.stopPropagation(); ask(e); };
    // (pendant le vrai chargement, un clic ne passe rien : le joueur vient de cliquer pour lancer la partie)
    el.addEventListener('pointerdown', (e) => { if (!el.classList.contains('wait')) ask(e); });
    this.keyHandler = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' && e.code !== 'Space') return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) ask(e);
    };
    window.addEventListener('keydown', this.keyHandler, true);
  }

  /** Le film est fini (ou passé) : il ne reste que la nuée */
  get done() { return this.ended; }
  /** Le joueur l'a passé : le plan en direct ne se jouera pas non plus */
  get wasSkipped() { return this.skipped; }
  /** Le fondu de remplacement a joué à la place de la vidéo */
  get plated() { return this.plating; }

  /** Appelé une fois le film fini (tout de suite s'il l'est déjà) */
  whenDone(f: () => void) { if (this.ended) f(); else this.onEnd.push(f); }

  /** L'avancée du chargement des modèles (`k` de 0 à 1), montrée avec celle du film tant qu'il n'est pas parti */
  models(label: string, k: number) {
    this.modelsK = k;
    this.modelsLabel = label;
    this.drawLoad();
  }

  /** Ce qui est arrivé du film : l'avancée du chargement ; assez pour partir ; tout entier */
  private watch() {
    const v = this.video, dur = v.duration;
    if (!(dur > 0)) return;
    const got = bufferedFrom0(v.buffered), all = got >= dur - 0.3;
    this.fileK = Math.min(1, got / dur);
    this.drawLoad();
    if (all) this.wholeOk();
    if (all || (v.readyState >= 4 && got >= Math.min(dur, PLAY_AHEAD))) this.give(true);
  }

  /** Le film peut partir, ou non (illisible, trop lent : le fondu de remplacement) */
  private give(ok: boolean) {
    if (this.given) return;
    this.given = true;
    clearTimeout(this.lateTimer);
    if (!ok) { this.stopLoad(); this.wholeOk(); }
    this.fileOk(ok);
  }

  /** Le téléchargement du film s'arrête (passé, remplacé, fini) */
  private stopLoad() {
    this.wholeOk();
    if (!this.video.getAttribute('src')) return;
    this.video.removeAttribute('src');
    this.video.load();
  }

  /**
   * Tenu quand le film est arrivé tout entier (ou qu'il n'y en a pas, qu'il est fini, ou au bout de `WHOLE_WAIT`) : la
   * construction du monde peut alors prendre le fil principal sans affamer la vidéo
   */
  loaded(): Promise<void> {
    return Promise.race([this.whole, new Promise<void>((ok) => window.setTimeout(ok, WHOLE_WAIT))]);
  }

  /**
   * Le film part : dès qu'il en est arrivé assez, il démarre, ses bandeaux sont posés, et la promesse se tient quand ses premières
   * images sont à l'écran. Le jeu peut alors se bâtir derrière lui : ses longs calculs ne figent plus la vidéo. Sans film,
   * le fondu de remplacement part de même
   */
  async roll(): Promise<void> {
    const ok = await this.file;
    this.el.classList.remove('wait');
    if (this.ended) return;
    if (!ok) { this.plate(); await firstFrames(null, 300); return; }
    const v = this.video;
    try { await v.play(); } catch { this.plate(); await firstFrames(null, 300); return; }
    if (this.ended) return;
    v.classList.remove('gone');
    // (les bandeaux en animations CSS, réglés sur la vidéo : ils passent même quand le jeu calcule)
    const at = v.currentTime || 0;
    this.animCaptions(this.film.captions.map((c) => ({ text: c.text, sub: c.sub, delay: c.at - at, dur: c.dur })));
    await firstFrames(v);
  }

  /** « Passer » : le film s'arrête sur la nuée ; le chargement, lui, va au bout */
  skip() {
    if (this.skipped) return;
    this.skipped = true;
    this.finish();
  }

  /** L'avancée du vrai chargement, avant le film : les modèles et le film ensemble */
  private drawLoad() {
    const m = this.modelsK, k = m === null ? this.fileK : (Math.min(1, m) + this.fileK) / 2;
    this.loadBar.style.width = `${Math.round(k * 1000) / 10}%`;
    const text = m !== null && m < 1 ? this.modelsLabel : tr('Chargement de la cinématique…');
    if (this.loadStep.textContent !== text) this.loadStep.textContent = text;
  }

  /** Les bandeaux en animations CSS (`delay` en secondes depuis maintenant) : ils passent même quand le fil principal est pris */
  private animCaptions(list: Caption[]) {
    for (const c of list) {
      const d = document.createElement('div');
      d.className = 'kc-cap opCapAnim';
      d.style.animation = `opCap ${c.dur}s linear ${c.delay}s both`;
      d.innerHTML = '<b></b><small></small>';
      d.querySelector('b')!.textContent = tr(c.text);
      d.querySelector('small')!.textContent = c.sub ? tr(c.sub) : '';
      this.el.appendChild(d);
    }
    this.paint();
  }

  /**
   * Le fondu de remplacement, à la place de la vidéo : l'image de l'accueil qui s'approche, les bandeaux, puis la nuée, tout
   * en animations CSS réglées d'avance (`openFallbackPlan`) : elles jouent même pendant la construction du monde
   */
  private plate() {
    if (this.ended || this.plating) return;
    this.plating = true;
    this.video.pause();
    this.stopLoad();
    this.video.classList.add('gone');
    this.el.classList.remove('wait');
    if (this.stillBad) this.film = OPEN_FILM;
    const still = this.film.still ?? OPEN_FILM.still!;
    if (this.still.getAttribute('src') !== still) this.still.src = still;
    const p = openFallbackPlan(this.film), el = this.el;
    this.animCaptions(p.captions);
    el.style.setProperty('--opCloudAt', `${p.cloudAt}s`);
    el.style.setProperty('--opCloudDur', `${p.cloudDur}s`);
    el.classList.add('plate');
    this.plateTimer = window.setTimeout(() => this.finish(), OPEN_FALLBACK * 1000);
  }

  private finish() {
    if (this.ended) return;
    this.ended = true;
    this.give(false);
    this.stopLoad();
    clearTimeout(this.plateTimer);
    this.video.pause();
    this.video.classList.add('gone');
    this.el.classList.remove('wait');
    this.el.classList.add('ended');
    this.paint();
    for (const f of this.onEnd.splice(0)) f();
  }

  /**
   * Le bandeau tenu par le temps de la vidéo : aucun quand les bandeaux animés sont posés (le film parti, ou le fondu de
   * remplacement), ni une fois fini
   */
  private paint() {
    const c = this.ended || this.el.querySelector('.opCapAnim') ? null : openFilmCaptionAt(this.video.currentTime || 0, this.film);
    const text = c ? tr(c.text) : '', sub = c?.sub ? tr(c.sub) : '';
    if (this.cap.textContent !== text) this.cap.textContent = text;
    if (this.sub.textContent !== sub) this.sub.textContent = sub;
    (this.cap.parentElement as HTMLElement).style.opacity = c ? String(c.alpha) : '0';
  }

  /** L'écran s'en va : on rend les touches et la mémoire du film */
  dispose() {
    clearTimeout(this.plateTimer);
    clearTimeout(this.lateTimer);
    window.removeEventListener('keydown', this.keyHandler, true);
    this.stopLoad();
  }
}
