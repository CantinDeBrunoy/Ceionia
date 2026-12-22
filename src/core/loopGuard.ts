/**
 * Garde de la boucle du jeu : une erreur qui revient à chaque image figeait l'écran sans un mot (audit du 22 déc. 2026). Une
 * erreur isolée n'arrête rien. `STUCK` images ratées de suite (une seconde environ) : le jeu s'arrête et le dit au joueur.
 * Logique pure (testable)
 */
export const STUCK = 60;

/** Le message d'une erreur, court et sur une ligne (console, mesure d'audience) */
export function errorText(e: unknown): string {
  const s = e instanceof Error ? `${e.name}: ${e.message}` : String(e ?? '');
  return s.replace(/\s+/g, ' ').trim().slice(0, 120);
}

export class LoopGuard {
  private row = 0;
  private said = new Set<string>();

  /** Une image menée à bien */
  ok() { this.row = 0; }

  /** Une image ratée : `fresh`, l'erreur n'a pas encore été vue ; `stop`, le jeu ne s'en remet pas (dit une seule fois) */
  fail(e: unknown): { text: string; fresh: boolean; stop: boolean } {
    const text = errorText(e), fresh = !this.said.has(text);
    this.said.add(text);
    return { text, fresh, stop: ++this.row === STUCK };
  }
}
