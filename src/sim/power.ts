import { Building, KindId, KINDS } from '../build/catalog';
import { FREIGHT_KINDS, gap } from './freight';
import { tr } from '../i18n';

/**
 * Les lignes électriques (demande de l'auteur, 10 déc. 2026 : des bâtiments qui changent la partie, comme la gare). Depuis la
 * fiche d'une centrale, le joueur tire une ligne de bâtiment en bâtiment ; les bâtiments raccordés en tirent un bonus. Rien
 * que du bonus : sans ligne, tout marche comme avant, pas de panne, pas de surcharge, pas d'entretien
 */

/** Ligne électrique : `stops[0]` est la centrale, puis les bâtiments raccordés dans l'ordre où le câble les relie */
export interface PowerLine { id: number; stops: number[] }

/** Ce qui donne le courant */
export const PLANT_KINDS: KindId[] = ['powerplant'];
export const isPlant = (b: Building) => PLANT_KINDS.includes(b.kind);

/** Production en plus d'un producteur raccordé (s'ajoute au bonus de la gare de marchandises : 1 + 0,75 + 0,25) */
export const POWER_BONUS = 0.25;
/** Fabrication de l'équipement plus rapide avec un atelier (ou une usine automobile) raccordé */
export const POWER_CRAFT = 0.25;
/** Bien-être d'une maison raccordée (l'arcologie, qui loge une ville entière, en donne davantage) */
export const POWER_JOY = 1, POWER_JOY_ARCO = 4;
/** Cases vides au plus entre deux bâtiments qui se suivent sur une ligne (d'un bord à l'autre, comme la gare) */
export const POWER_SPAN = 10;
/** Bâtiments qu'une centrale alimente au plus, toutes ses lignes ensemble : centrale électrique, puis centrale à hydrogène */
export const POWER_CAP = [8, 8, 8, 8, 8, 12];
export const powerCap = (plant: Building) => POWER_CAP[Math.min(5, Math.max(0, plant.age))];

/** Les producteurs que le courant fait produire plus (les mêmes que sert le train de marchandises) */
export const POWER_PROD: KindId[] = FREIGHT_KINDS;
/** Les ateliers : le courant y fait fabriquer l'équipement plus vite */
export const POWER_SHOP: KindId[] = ['workshop', 'carworks'];
/** Les logements : le courant leur donne un peu de bien-être */
export const POWER_HOME: KindId[] = ['house', 'manor', 'arcology'];

/** Ce que le courant apporte à ce genre de bâtiment (null : rien, il ne se raccorde pas) */
export function powerUse(kind: KindId): 'prod' | 'shop' | 'home' | null {
  return POWER_PROD.includes(kind) ? 'prod' : POWER_SHOP.includes(kind) ? 'shop' : POWER_HOME.includes(kind) ? 'home' : null;
}

/** Le minimum du monde que lit ce module */
interface PowerWorld { power: PowerLine[]; buildings: Map<number, Building> }

/**
 * Les bâtiments raccordés et la centrale qui les alimente. Une ligne dont la centrale a disparu n'alimente rien ; un arrêt
 * démoli est sauté ; au-delà de ce qu'alimente sa centrale, les derniers raccordés ne comptent pas (la règle du tracé l'empêche,
 * mais une vieille ligne ou une centrale redescendue pourrait en avoir trop)
 */
export function powered(w: PowerWorld): Map<number, Building> {
  const out = new Map<number, Building>(), used = new Map<number, number>();
  for (const l of w.power) {
    const plant = w.buildings.get(l.stops[0]);
    if (!plant || !isPlant(plant)) continue;
    for (const id of l.stops.slice(1)) {
      const b = w.buildings.get(id);
      if (!b || out.has(id) || !powerUse(b.kind)) continue;
      const n = used.get(plant.id) ?? 0;
      if (n >= powerCap(plant)) break;
      used.set(plant.id, n + 1);
      out.set(id, plant);
    }
  }
  return out;
}

/** Bâtiments que cette centrale alimente déjà (toutes ses lignes) ; `skip` : une ligne à ne pas compter (celle qu'on modifie) */
export function plantLoad(w: PowerWorld, plant: number, skip: number | null = null) {
  let n = 0;
  for (const l of w.power) if (l.stops[0] === plant && l.id !== skip) n += l.stops.slice(1).filter((id) => { const b = w.buildings.get(id); return !!b && !!powerUse(b.kind); }).length;
  return n;
}

/** La ligne où ce bâtiment est raccordé (pas la centrale elle-même), ou undefined */
export const lineOfStop = (w: PowerWorld, id: number) => w.power.find((l) => l.stops.indexOf(id) > 0);

/** Production en plus de ce bâtiment par le courant : `POWER_BONUS` pour un producteur raccordé, 0 sinon */
export function powerBonus(w: PowerWorld, b: Building, on = powered(w)) {
  return POWER_PROD.includes(b.kind) && on.has(b.id) ? POWER_BONUS : 0;
}

/** Bien-être que donne le courant à ce logement raccordé (0 sinon) */
export function powerJoy(b: Building, on: Map<number, Building>) {
  return POWER_HOME.includes(b.kind) && on.has(b.id) ? (b.kind === 'arcology' ? POWER_JOY_ARCO : POWER_JOY) : 0;
}

/** Le village a-t-il un atelier raccordé ? (l'équipement se fabrique plus vite) */
export function shopPowered(w: PowerWorld) {
  for (const [id] of powered(w)) { const b = w.buildings.get(id); if (b && POWER_SHOP.includes(b.kind)) return true; }
  return false;
}

/**
 * Pourquoi ce bâtiment ne peut pas s'ajouter à la ligne en cours de tracé (null : il le peut). `stops` : la ligne jusqu'ici,
 * centrale en tête ; `line` : la ligne qu'on modifie (null : une nouvelle)
 */
export function pickWhy(w: PowerWorld, stops: number[], b: Building, line: number | null): string | null {
  const plant = w.buildings.get(stops[0]), name = powerName(b);
  if (!plant) return tr('La centrale a disparu.');
  if (isPlant(b)) return tr('Une centrale ne se raccorde pas à une autre : choisissez des producteurs, des ateliers ou des maisons.');
  if (!powerUse(b.kind)) return tr('{name} ne tire rien du courant : raccordez un producteur, un atelier ou des maisons.', { name });
  const other = lineOfStop(w, b.id);
  if (other && other.id !== line) return tr('{name} est déjà raccordé.', { name });
  const last = w.buildings.get(stops[stops.length - 1]);
  if (last && gap(last, b) > POWER_SPAN) return tr('Trop loin : {n} cases au plus entre deux bâtiments de la ligne.', { n: POWER_SPAN });
  const load = plantLoad(w, plant.id, line) + stops.slice(1).length;
  if (load >= powerCap(plant)) return tr('La centrale alimente déjà {n} bâtiments, tout ce qu’elle peut.', { n: powerCap(plant) });
  return null;
}

/** Nom court d'un bâtiment (le nom de son âge) */
export const powerName = (b: Building) => KINDS[b.kind].names[Math.max(b.age, KINDS[b.kind].minAge)];

/** Copie d'une ligne (annuler, sauvegarde) */
export const copyPower = (l: PowerLine): PowerLine => ({ id: l.id, stops: [...l.stops] });
