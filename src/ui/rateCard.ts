/**
 * La carte « Noter le jeu » : une petite invitation à noter Ceionia, seulement dans la version jouée sur itch.io (décision de
 * l'auteur, 16 déc. 2026). Elle se montre en haut à droite, sans pause, dans un moment calme :
 * - à l'Antiquité, quand le joueur a rempli 2 conditions de plus vers le Médiéval depuis son arrivée (`rateProgress`) ;
 * - au bac à sable, et dans une partie déjà au-delà de l'Antiquité, après 20 minutes de jeu ;
 * - une seconde et dernière fois, une heure de jeu plus tard, si le joueur n'a pas cliqué sur « Noter le jeu ».
 * Le temps de jeu et ce qui a été montré sont retenus par joueur, dans le navigateur, pas dans la sauvegarde
 */
import { tr } from '../i18n';
import { pic } from './pics';

export const RATE_URL = 'https://cantindebrunoy.itch.io/ceionia/rate';
const KEY = 'ceionia.noter';
/** conditions de plus à remplir à l'Antiquité */
export const RATE_STEPS = 2;
/** secondes de jeu avant la carte, au bac à sable et au-delà de l'Antiquité */
export const RATE_AFTER = 20 * 60;
/** secondes de jeu entre la première carte et la seconde */
export const RATE_AGAIN = 60 * 60;
/** la carte sans réponse s'en va d'elle-même au bout de ce temps à l'écran (secondes) */
export const RATE_STAY = 120;
/** le temps de jeu s'écrit à ce rythme (secondes) */
const SAVE_EVERY = 15;

/** `t` : secondes de jeu du joueur ; `n` : combien de fois la carte s'est montrée ; `at` : `t` à la dernière ; `done` : il a cliqué « Noter » */
export interface RateMemo { t: number; n: number; at: number; done: boolean }
/** Ce que la carte regarde de la partie ; `steps` : conditions remplies depuis l'arrivée à l'Antiquité */
export interface RateState { age: number; sandbox: boolean; steps: number }

/** La carte est-elle due maintenant ? */
export function rateDue(m: RateMemo, s: RateState): boolean {
  if (m.done || m.n >= 2) return false;
  if (m.n === 1) return m.t - m.at >= RATE_AGAIN;
  if (s.sandbox || s.age > 1) return m.t >= RATE_AFTER;
  return s.age === 1 && s.steps >= RATE_STEPS;
}

/** Combien de conditions remplies maintenant ne l'étaient pas à l'arrivée à l'Antiquité (`base`) */
export const rateProgress = (met: readonly string[], base: readonly string[]) => met.filter((k) => !base.includes(k)).length;

/** Ce que le navigateur a retenu ; illisible ou absent : un joueur neuf */
export function readRate(text: string | null): RateMemo {
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  try {
    const d = JSON.parse(text ?? '') as Partial<RateMemo> | null;
    return { t: n(d?.t), n: Math.floor(n(d?.n)), at: n(d?.at), done: d?.done === true };
  } catch { return { t: 0, n: 0, at: 0, done: false }; }
}

export interface RateHost {
  root: HTMLElement;
  state(): RateState;
  /** rien d'autre à l'écran, et le joueur n'est pas en plein geste : la carte peut paraître */
  calm(): boolean;
  /** une fenêtre, une fiche ou une cinématique tient l'écran : la carte déjà là se cache en attendant */
  covered(): boolean;
  click(): void;
}

export class RateCard {
  el: HTMLElement;
  private memo: RateMemo;
  private stay = 0;
  private unsaved = 0;
  private on = false;

  constructor(private host: RateHost) {
    this.memo = this.read();
    this.el = document.createElement('div');
    this.el.id = 'rateCard';
    this.el.hidden = true;
    this.el.setAttribute('role', 'status');
    host.root.appendChild(this.el);
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('.go, .no');
      if (!b) return;
      this.host.click();
      // (le lien s'ouvre de lui-même dans un nouvel onglet : un vrai lien passe là où `window.open` serait bloqué)
      if (b.classList.contains('go')) { this.memo.done = true; this.write(); }
      this.close();
    });
  }

  private read() { try { return readRate(localStorage.getItem(KEY)); } catch { return readRate(null); } }
  private write() { this.unsaved = 0; try { localStorage.setItem(KEY, JSON.stringify({ ...this.memo, t: Math.round(this.memo.t), at: Math.round(this.memo.at) })); } catch { /* sans stockage */ } }

  /** Appelée quatre fois par seconde, `dt` en secondes réelles */
  update(dt: number) {
    const m = this.memo;
    if (this.on) {
      if (!this.tuck() && (this.stay += dt) >= RATE_STAY) this.close();
    }
    if (m.done || (m.n >= 2 && !this.on)) return;
    m.t += dt;
    if ((this.unsaved += dt) >= SAVE_EVERY) this.write();
    if (!this.on && rateDue(m, this.host.state()) && this.host.calm()) this.show();
  }

  private show() {
    const m = this.memo;
    m.n++; m.at = m.t;
    // (notée dès qu'elle paraît : la page rechargée sans réponse ne la remontre pas tout de suite)
    this.write();
    this.on = true; this.stay = 0;
    this.el.innerHTML = `<span class="ico">${pic('⭐', 28)}</span><div><h4>${tr('Un avis sur Ceionia ?')}</h4><p>${tr('Une note sur itch.io aide d’autres joueurs à découvrir le jeu.')}</p>
      <div class="acts"><a class="go" href="${RATE_URL}" target="_blank" rel="noopener">${tr('Noter le jeu')}</a><button type="button" class="no">${m.n > 1 ? tr('Non merci') : tr('Plus tard')}</button></div></div>`;
    this.el.hidden = false;
    this.tuck();
  }

  /** Se cache si sa place est prise (invisible seulement : sa place se mesure toujours, voir `touches`) ; true si cachée */
  private tuck() {
    const hide = this.host.covered();
    this.el.style.visibility = hide ? 'hidden' : '';
    return hide;
  }

  /** Cet élément, s'il est à l'écran, touche-t-il la carte ? */
  touches(e: Element | null) {
    if (!this.on || !e) return false;
    const a = this.el.getBoundingClientRect(), b = e.getBoundingClientRect();
    return b.width > 0 && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top;
  }

  private close() { this.on = false; this.el.hidden = true; }
}
