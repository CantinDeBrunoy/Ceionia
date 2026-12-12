/**
 * Ce que montre un tir des batailles à terre (`BattleUnits.playEvents`) : la flèche, la pierre de fronde, l'arme à feu, la
 * roquette, le plasma, le drone, le boulet ou le mousquet. Fonction pure, choisie d'après le tireur (retour de l'auteur, 12 déc.
 * 2026 : les pirates tiraient des flèches, et la flotte alliée des flèches de feu).
 * - nos troupes : selon leur rôle et l'âge, comme avant ;
 * - la flotte (alliée, ou les batteries côtières, `source` -1) : un boulet ;
 * - au repaire des pirates : leurs bâtiments tirent des boulets, leurs tireurs au mousquet (au néon au Futuriste) ;
 * - une partie mahina : le frondeur et les tours lancent une pierre ;
 * - sinon (les archers des Européens, les démons) : la flèche, de feu pour les démons. Les archers européens ne changent pas
 */
export type ShotLook = 'drone' | 'plasma' | 'rocket' | 'gun' | 'musket' | 'ball' | 'stone' | 'arrow';

export interface Shooter {
  /** le camp du tireur (absent : la flotte, au large) */
  side?: 'player' | 'hell';
  /** le genre de l'unité (absent : un bâtiment, ou la flotte) */
  kind?: string;
  /** un bâtiment qui tire (une tour, le repaire) */
  building?: boolean;
  /** la flotte : la source -1 de la simulation */
  fleet?: boolean;
  age: number;
  mahina: boolean;
  /** la bataille du repaire des pirates */
  pirates: boolean;
  /** un tir de feu (les démons) */
  fire: boolean;
}

export function shotLook(s: Shooter): ShotLook {
  if (s.fleet) return 'ball';
  const k = s.kind, a = s.age;
  if (s.side === 'player' && k && !s.building) {
    if (k === 'archer' && a >= 5) return 'drone';
    if (k === 'cavalry' && a >= 5) return 'plasma';
    if (k === 'knight' && a >= 4) return 'rocket';
    if (((k === 'archer' || k === 'soldier') && a >= 3) || (k === 'cavalry' && a >= 4)) return 'gun';
  }
  if (s.pirates && s.side === 'hell') return s.building ? 'ball' : 'musket';
  if (!s.fire && s.mahina && (s.building || (s.side === 'player' && k === 'archer'))) return 'stone';
  return 'arrow';
}
