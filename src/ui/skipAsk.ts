import { tr } from '../i18n';

/**
 * Passer une cinématique en deux temps (retour de l'auteur, 26 nov. 2026 : un clic de trop la coupait pour de bon). Le
 * premier appui (clic, Échap, Espace) demande : le bouton « Passer » devient « Vraiment passer ? » pendant `SKIP_ASK`
 * secondes. Un second appui dans ce délai passe. Un appui à moins de `SKIP_SAME` du précédent est le même geste (un
 * double-clic) : il ne confirme pas
 */
export const SKIP_ASK = 4, SKIP_SAME = 0.3;

/** La règle seule, sans page : `press(moment de l'appui en s)` rend « go » (passer), « ask » (demander) ou « same » (même geste) */
export class SkipGate {
  /** la demande en cours (-Infinity : aucune), et le dernier appui compté */
  private at = -Infinity;
  private last = -Infinity;
  press(now: number): 'go' | 'ask' | 'same' {
    // (mesuré depuis le dernier appui compté, celui qui passe compris : son double ne redemande pas)
    if (now - this.last < SKIP_SAME) return 'same';
    this.last = now;
    if (now - this.at <= SKIP_ASK) { this.at = -Infinity; return 'go'; }
    this.at = now;
    return 'ask';
  }
}

/**
 * Le moment de l'appui, en secondes : celui de l'événement (`timeStamp`), pas celui où on le traite. Pendant que le jeu se
 * bâtit derrière le film, la page se fige quelques secondes : les clics faits entre-temps arrivent ensemble à la fin. Mesurés
 * à leur traitement, deux clics espacés d'une seconde tombaient à quelques millisecondes et passaient pour le même geste :
 * « Passer » ne passait jamais (retour de l'auteur, 9 déc. 2026). Sans événement (ou un horodatage hors d'usage), maintenant
 */
export function pressTime(e?: Event | null, now = performance.now()): number {
  const t = e?.timeStamp;
  return (typeof t === 'number' && t > 0 && t <= now + 1 ? t : now) / 1000;
}

/**
 * Branche la règle sur le bouton « Passer » d'une cinématique (`.kc-skip`, `.tc-skip` ou `.skip` dans `root`) : la
 * fonction rendue s'appelle à chaque appui, avec son événement, et appelle `go` au second. Le `click` qui suit un
 * `pointerdown` déjà compté (le fond écoute le `pointerdown`, le bouton le `click`) n'est pas un second appui, même la
 * souris tenue longtemps
 */
export function skipAsk(root: HTMLElement, go: () => void): (e?: Event) => void {
  const gate = new SkipGate();
  const btn = root.querySelector<HTMLElement>('.kc-skip, .tc-skip, .skip');
  const label = btn?.innerHTML ?? '';
  let timer = 0, down = false;
  const calm = () => { clearTimeout(timer); timer = 0; if (btn) { btn.innerHTML = label; btn.classList.remove('ask'); btn.removeAttribute('title'); } };
  return (e?: Event) => {
    if (e?.type === 'pointerdown') down = true;
    else if (e?.type === 'click' && down) { down = false; return; }
    const now = performance.now(), at = pressTime(e, now);
    const r = gate.press(at);
    if (r === 'go') { calm(); go(); return; }
    if (r === 'same' || !btn) return;
    clearTimeout(timer);
    btn.textContent = tr('Vraiment passer ?');
    btn.title = tr('Voulez-vous vraiment passer la cinématique ? Cliquez encore pour confirmer.');
    btn.classList.add('ask');
    // (le délai court depuis l'appui : traité en retard, il en reste moins)
    timer = window.setTimeout(calm, Math.max(0, SKIP_ASK * 1000 - (now - at * 1000)));
  };
}
