import type { World } from '../world/world';
import { smallIsleCells, type RivalIsle } from '../world/archipelago';
import { tr } from '../i18n';
import { KINDS } from '../build/catalog';
import { archipelagoOn, isleOf, isleName, onRival } from './diplomacy';
import { townCells, townPlan } from '../world/rivalTown';
import { inAllyZone, inFront, rivalZone } from './concession';
import { zoneOf } from '../world/concession';

/**
 * Bâtir chez l'allié. Avec l'archipel et un allié choisi, le joueur bâtit aussi sur l'île de son allié, hors de la ville de
 * décor (remparts, lots, champs, port et rues de `townPlan`) : routes, relief, plantations et biomes suivent la même règle
 * (`World.playable`). L'île de l'autre peuple reste interdite.
 * Les petites îles (`small` de l'archipel, sans peuple) se bâtissent dès que l'archipel est ouvert (demande de l'auteur du
 * 27 nov. 2026 : la grande île entre l'allié et le rival) : elles ne sont à personne, nul n'a à les céder. Les toutes
 * petites îles (rochers, îlots, atolls) restent du décor.
 * Le lien entre les îles : les ports suffisent, sans route continue. Chaque île a son réseau de routes ; les ressources
 * et les besoins sont communs (ils n'ont pas de portée), les habitants ne traversent pas la mer
 */

type Land = Pick<World, 'isles' | 'diplo' | 'seed' | 'inCells' | 'ci'>;

/** La petite île de cette case, sa terre et l'eau qui la borde (son numéro dans `isles.small`, -1 : aucune) */
export function smallIsleAt(w: Pick<World, 'isles' | 'seed' | 'inCells' | 'ci'>, x: number, z: number): number {
  if (!w.isles || !w.isles.small.length || !w.inCells(x, z)) return -1;
  // (le côté de la carte : `ci(0, 1)`)
  const k = w.ci(x, z), m = smallIsleCells(w.isles, w.seed, w.ci(0, 1));
  return m[k] ?? -1;
}

/**
 * L'île d'une case, pour les routes automatiques (chaque île a son réseau) : 0 l'île principale, 1 + son numéro une petite
 * île, -1 ailleurs (chez l'allié, dans la tête de pont)
 */
export function landOf(w: Pick<World, 'isles' | 'seed' | 'inCells' | 'ci' | 'inMain'>, x: number, z: number): number {
  if (w.inMain(x, z)) return 0;
  const i = smallIsleAt(w, x, z);
  return i >= 0 ? i + 1 : -1;
}

/** L'île de l'allié (null sans archipel ou sans allié) */
export function allyIsle(w: Pick<World, 'isles' | 'diplo'>): RivalIsle | null {
  return archipelagoOn(w) && w.diplo.ally ? isleOf(w, w.diplo.ally) : null;
}

/** La case est-elle dans la ville de décor de l'allié ? */
export function inAllyTown(w: Land, x: number, z: number) {
  const isle = allyIsle(w);
  if (!isle || !w.inCells(x, z)) return false;
  return townCells(w as World, townPlan(w as World, isle)).has(w.ci(x, z));
}

/**
 * La case est-elle jouable hors de l'île principale ? Les petites îles, la concession de l'allié (la zone bornée qu'il nous
 * cède, décision de l'auteur du 24 nov. 2026 : avant, toute son île hors de sa ville), et la tête de pont chez le rival une
 * fois la plage prise (voir `sim/concession.ts`). La terre est vérifiée à part
 */
export function allyLand(w: Land, x: number, z: number) {
  return smallIsleAt(w, x, z) >= 0 || inAllyZone(w as World, x, z) || inFront(w as World, x, z);
}

/** Pourquoi le joueur ne bâtit pas sur cette case hors de son île (null : il y bâtit) ; à n'appeler qu'hors de l'île principale */
export function awayWhy(w: Land, x: number, z: number): string | null {
  if (smallIsleAt(w, x, z) >= 0) return null;
  // la concession, son eau du bord comprise : d'abord, comme `allyLand` (retour de l'auteur, 12 déc. 2026 : le port posé dans
  // la concession des Septi était refusé, « hors de votre île », ses cases d'eau tombant hors des cercles de l'île)
  if (inAllyZone(w as World, x, z)) return null;
  const isle = allyIsle(w);
  if (isle && nearAlly(isle, x + 0.5, z + 0.5)) {
    if (inAllyZone(w as World, x, z)) return null;
    return inAllyTown(w, x, z) ? tr('C’est la ville de vos alliés : on ne bâtit chez eux que dans la concession, la zone bornée qu’ils nous cèdent') : tr('Chez votre allié, on ne bâtit que dans la concession, la zone bornée qu’il nous cède');
  }
  const front = rivalZone(w as World);
  if (front && w.inCells(x, z) && front.cells.has(w.ci(x, z))) return inFront(w as World, x, z) ? null : tr('La tête de pont s’ouvre une fois la plage de l’île rivale prise (la voie de la guerre)');
  if (archipelagoOn(w) && !w.diplo.ally && w.isles!.rivals.some((r) => onRival(r, x + 0.5, z + 0.5))) return tr('Choisissez d’abord votre allié : vous bâtirez sur son île');
  return tr('Hors de votre île, on ne bâtit que sur les petites îles libres et chez votre allié');
}

/** Un point de l'île alliée où poser la vue pour y bâtir : le milieu de la concession (ou le lobe le plus loin de la ville) */
export function allyView(w: Pick<World, 'isles' | 'diplo'>): { x: number; z: number } | null {
  const isle = allyIsle(w);
  if (!isle) return null;
  const zone = zoneOf(w as World, isle.people);
  if (zone) return { x: zone.x, z: zone.z };
  const v = isle.village, lobe = [...isle.lobes].sort((a, b) => Math.hypot(b.x - v.x, b.z - v.z) - Math.hypot(a.x - v.x, a.z - v.z))[0];
  return lobe ? { x: lobe.x, z: lobe.z } : { x: v.x, z: v.z };
}

/**
 * Où poser le port chez l'allié : l'emprise valable (`canPlace`) la plus proche de notre île, son centre (null : aucune). On
 * n'examine que le carré qui entoure l'île (une vingtaine de milliers d'emprises, quelques dizaines de millisecondes) : à
 * appeler à la demande, pas à chaque image. La vue y va (`Game.goAlly`), la balise ⚓ la marque (`SpotBeacon`)
 */
export function allyHarborSpot(w: World): { x: number; z: number } | null {
  const isle = allyIsle(w);
  if (!isle) return null;
  const s = KINDS.harbor.size, m = w.isles!.main, hx = m.x + m.n / 2, hz = m.z + m.n / 2;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const l of isle.lobes) { x0 = Math.min(x0, l.x - l.r); x1 = Math.max(x1, l.x + l.r); z0 = Math.min(z0, l.z - l.r); z1 = Math.max(z1, l.z + l.r); }
  let best: { x: number; z: number } | null = null, bd = Infinity;
  for (let z = Math.floor(z0) - 4; z < z1 + 4; z++)
    for (let x = Math.floor(x0) - 4; x < x1 + 4; x++) {
      const d = Math.hypot(x + s / 2 - hx, z + s / 2 - hz);
      if (d >= bd || !w.inCells(x, z) || w.canPlace('harbor', x, z) !== null) continue;
      bd = d; best = { x: x + s / 2, z: z + s / 2 };
    }
  return best;
}

/** Le point est-il sur l'île de l'allié ou dans son lagon, jusqu'au récif ? */
function nearAlly(isle: RivalIsle, px: number, pz: number) {
  const m = 3 + (isle.lagoon?.reef ?? 0);
  return isle.lobes.some((l) => Math.hypot(px - l.x, pz - l.z) <= l.r + m);
}

/**
 * Le port refusé chez l'allié (une case hors de la concession) : on dit où le poser. Null : l'emprise n'est pas chez l'allié
 * (le refus ordinaire vaut)
 */
export function harborAwayWhy(w: Land, x: number, z: number, s: number): string | null {
  const isle = allyIsle(w), ally = w.diplo.ally;
  if (!isle || !ally) return null;
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (nearAlly(isle, x + i + 0.5, z + j + 0.5)) return tr('Posez le port au bord de l’eau, dans l’espace réservé sur {isle}', { isle: isleName(ally) });
  return null;
}

/** Le bâtiment est-il sur l'île de l'allié ? (son coin et son coin opposé) */
export function onAllyIsle(w: Pick<World, 'isles' | 'diplo'>, x: number, z: number, s = 1) {
  const isle = allyIsle(w);
  return !!isle && onRival(isle, x + 0.5, z + 0.5) && onRival(isle, x + s - 0.5, z + s - 0.5);
}

/**
 * Le port compte-t-il comme celui de l'allié ? Sur son île, ou au bord de son lagon, jusqu'au récif (retour de l'auteur, 12 déc.
 * 2026 : un port posé sur la rive du lagon des Septi ne comptait pas, ses coins tombaient hors des cercles de l'île)
 */
export function harborAtAlly(w: Pick<World, 'isles' | 'diplo'>, x: number, z: number, s = KINDS.harbor.size) {
  const isle = allyIsle(w);
  if (!isle) return false;
  // (dans la concession, eau du bord comprise, comme la pose : la pose et la condition sont d'accord)
  let zone = !!(w as World).inCells;
  for (let j = 0; j < s && zone; j++) for (let i = 0; i < s && zone; i++) if (!inAllyZone(w as World, x + i, z + j)) zone = false;
  return zone || (nearAlly(isle, x + 0.5, z + 0.5) && nearAlly(isle, x + s - 0.5, z + s - 0.5));
}

/** Ce qui manque encore chez l'allié pour la suite : son port, notre comptoir (vide : rien ; sans allié, rien non plus) */
export function allyPostMissing(w: Pick<World, 'isles' | 'diplo' | 'buildings'>): ('harbor' | 'tradepost')[] {
  if (!allyIsle(w)) return [];
  let harbor = false, post = false;
  for (const b of w.buildings.values()) {
    if (b.kind === 'tradepost') post = true;
    else if (b.kind === 'harbor' && harborAtAlly(w, b.x, b.z, KINDS.harbor.size)) harbor = true;
  }
  return [...(harbor ? [] : ['harbor' as const]), ...(post ? [] : ['tradepost' as const])];
}

/**
 * L'installation chez l'allié est-elle faite ? Un allié choisi, un port sur son île et un comptoir (il ne se pose que là).
 * Lue par la diplomatie : la carte de la paix ou de la guerre s'ouvre ensuite
 */
export function allyPostReady(w: Pick<World, 'isles' | 'diplo' | 'buildings'>): boolean {
  return !!allyIsle(w) && allyPostMissing(w).length === 0;
}

/**
 * Ce qui manque chez l'allié, dit exactement : quel bâtiment (son nom à l'âge du village) et sur quelle île. Un port chez nous
 * ne compte pas : on le dit (retour de l'auteur, 12 déc. 2026 : son port avait la route vers les Septi, et le message lui
 * semblait faux). `short` : pour le panneau des peuples. Null : rien ne manque
 */
export function allyPostWhy(w: Pick<World, 'isles' | 'diplo' | 'buildings'>, age: number, short = false): string | null {
  const miss = allyPostMissing(w), ally = w.diplo.ally;
  if (!miss.length || !ally) return null;
  const isle = isleName(ally), port = miss.includes('harbor'), post = miss.includes('tradepost');
  if (short) return port && post ? tr('Il manque un port et le comptoir sur {isle}', { isle }) : port ? tr('Il manque un port sur {isle}', { isle }) : tr('Il manque le comptoir sur {isle}', { isle });
  const name = (k: 'harbor' | 'tradepost') => tr('« {name} »', { name: KINDS[k].names[Math.max(age, KINDS[k].minAge)] });
  const home = [...w.buildings.values()].some((b) => b.kind === 'harbor');
  if (port && post) return tr('Il manque {harbor} et {post} sur {isle}.', { harbor: name('harbor'), post: name('tradepost'), isle });
  if (port) return home
    ? tr('Il manque {harbor} sur {isle} : votre port chez vous ne compte pas, il en faut un sur leur île.', { harbor: name('harbor'), isle })
    : tr('Il manque {harbor} sur {isle}.', { harbor: name('harbor'), isle });
  return tr('Il manque {post} sur {isle}.', { post: name('tradepost'), isle });
}

/** Pourquoi le comptoir ne se pose pas ici (null : il se pose) : seulement sur l'île de l'allié */
export function tradepostWhy(w: Pick<World, 'isles' | 'diplo'>, x: number, z: number, s: number): string | null {
  if (!archipelagoOn(w)) return tr('Le comptoir se bâtit chez un peuple allié : explorez d’abord le monde');
  const ally = w.diplo.ally;
  if (!ally) return tr('Le comptoir se bâtit chez votre allié : choisissez-le d’abord');
  if (!onAllyIsle(w, x, z, s)) return tr('Le comptoir se bâtit sur l’île de votre allié ({isle})', { isle: isleName(ally) });
  return null;
}
