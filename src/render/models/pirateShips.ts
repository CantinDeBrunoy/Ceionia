import { Parts } from '../parts';
import type { WarshipModel } from '../warships';
import type { WarshipKind } from '../../sim/navalConflict';
import { lairShip, shipAnim, scaleAnim, STEAM_FUNNEL_Z } from './pirate';
import { SHIP_LAIR_K, FLAG_K } from '../../world/pirateLair';
import { septiPirogue } from './septiPirogue';
import type { V3 } from '../frame';

/**
 * Les navires de combat de l'île des pirates (`docs/histoire-pirates-mahina.md`, vague 5), à la place de ceux des Sablais et
 * des Jadéens quand la carte est celle des pirates (`warshipModel`) :
 * - les Écumeurs : les navires amarrés du repaire, ramenés à la taille des navires de guerre (une case) et prêts au combat :
 *   le brigantin rapiécé (Médiéval), le vapeur de tôle à roues (Industriel), la vedette rouillée (Moderne), l'hydroglisseur
 *   de ferraille (Futuriste) ;
 * - les Septi : la pirogue double de guerre (Médiéval), puis leurs navires d'aujourd'hui (`septiWarship`).
 * Proue vers +z, flottaison à y = 0
 */

/** Les navires du repaire sont dessinés pour 4 cases de long : ramenés à une */
const K = 0.24;

const AGE: Record<WarshipKind, number> = { galley: 2, dhow: 2, junk: 2, frigate: 3, ironclad: 3, launch: 4, hover: 5 };

/**
 * Un navire de combat des Écumeurs : celui du repaire, réduit, ses tireurs et sa cheminée au bon endroit. `flag` : le
 * vaisseau amiral de Coque-Noire, en tête de chaque bataille. Les marins gardent leur taille d'avant l'agrandissement des
 * navires (voir `SHIP_LAIR_K`)
 */
export function pirateWarship(p: Parts, kind: WarshipKind, flag = false): Partial<WarshipModel> {
  const a = AGE[kind], q = new Parts();
  // (la variante : deux dessins à l'Industriel, la frégate et le cuirassé deviennent deux vapeurs différents)
  // (le pavillon et les marins à part, animés par le shader des foules : `crowd`)
  const anim = shipAnim(() => lairShip(q, a, kind === 'ironclad' ? 7 : 3, flag ? 1.4 : 1.3, 4, flag, 1 / (flag ? FLAG_K : SHIP_LAIR_K)));
  for (const g of q.body) p.body.push(g.scale(K, K, K));
  for (const g of q.glow) p.glow.push(g.scale(K, K, K));
  const deck = 0.42 * K;
  const muzzles: V3[] = a === 2 ? [[0.07, deck + 0.04, 0.2], [-0.07, deck + 0.04, -0.05], [0.06, deck + 0.06, -0.3], [-0.06, deck + 0.04, 0.3]]
    : a === 3 ? [[0.16, deck - 0.02, 0.1], [-0.16, deck - 0.02, -0.1], [0.16, deck - 0.02, -0.25], [-0.16, deck - 0.02, 0.25]]
    : [[0, deck + 0.04, 0.3]];
  return { muzzles, funnel: a === 3 ? [0, deck + 1.43 * K, STEAM_FUNNEL_Z * K] : null, crowd: anim && scaleAnim(anim, K) };
}

/** Un navire de combat des Septi au Médiéval : la pirogue double de guerre, ses guerriers à bord */
export function septiWarCanoe(p: Parts): Partial<WarshipModel> {
  septiPirogue(p, 0, 0, 0, 0, 1, { crew: 4, seed: 1 });
  return { muzzles: [[0.12, 0.1, 0.2], [-0.12, 0.1, 0], [0.12, 0.1, -0.2]] };
}
