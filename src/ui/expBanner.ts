import type { Civ } from '../civ';

/**
 * Le bandeau des fenêtres des expéditions (et du tracé des voies) : le paysage de l'âge du village, vu de haut, en low-poly.
 * Celui des Mahina dans une partie mahina (`banniere-mahina-{âge}.webp`), sinon celui des Européens (`banniere-{âge}.webp`).
 * Style validé par l'auteur le 12 déc. 2026. Fonction pure : le peuple est passé par l'appelant
 */
export function expBanner(age: number, civ: Civ): string {
  const a = Math.max(0, Math.min(5, Math.round(age) || 0));
  return `./expeditions/banniere-${civ === 'polynesiens' ? 'mahina-' : ''}${a}.webp`;
}
