import { KINDS, type KindId } from './catalog';

/**
 * Le prologue (voir docs/tutoriel.md, « Le prologue ») : le clan nomade s'installe. Le joueur choisit au lancement d'une
 * partie d'être guidé (`prologue`) ou non (`none`) ; le premier feu, la hutte et le point d'eau se posent sur des marques
 * au sol, le HUD réduit à ce que l'étape demande. Le campement continue ensuite comme le début de la vraie partie
 */
export type Guide = 'prologue' | 'none';

/** Le choix lu d'une sauvegarde ou d'un lancement (null : une partie d'avant le prologue, le tutoriel de toujours) */
export const readGuide = (v: unknown): Guide | null => (v === 'prologue' || v === 'none' ? v : null);

/** Les étapes du tutoriel que le prologue met en scène, dans l'ordre (mêmes identifiants : sauvegarde et mesure les lisent) */
export const PROLOGUE_STEPS = ['welcome', 'camera', 'fire', 'habitat'] as const;

/** Les bâtiments posés sur une marque */
export type SpotKind = 'gather' | 'house' | 'well';
export interface Spot { kind: SpotKind; x: number; z: number }

/**
 * Distance (en cases) sous laquelle le bâtiment en main vient se poser de lui-même sur sa marque. Une case : le joueur qui
 * vise la marque la trouve, celui qui veut bâtir à côté le peut (à 3 cases, et la pose refusée ailleurs, le prologue imposait
 * sa place, l'auteur l'a refusé le 9 déc. 2026)
 */
export const SNAP = 1;

interface SpotWorld {
  startSpot(): [number, number];
  canPlace(kind: KindId, x: number, z: number): string | null;
  buildings: { values(): Iterable<{ kind: KindId; x: number; z: number }> };
  /** la végétation par case (arbres, rochers…) et l'indice d'une case : une marque préfère l'herbe nue */
  veg?: ArrayLike<number>;
  ci?(x: number, z: number): number;
}

/** Les cases d'une emprise, avec une case de marge (la place des chemins) */
const around = (x: number, z: number, s: number, set: Set<string>) => {
  for (let j = -1; j <= s; j++) for (let i = -1; i <= s; i++) set.add(`${x + i},${z + j}`);
};

/**
 * Les marques du prologue : le feu de camp sur la place de départ (`startSpot`, ou le feu déjà posé), la hutte à deux cases
 * de lui, le point d'eau à deux cases de la hutte. Chacun sur une case libre, sans toucher l'autre ni sa marge (les chemins
 * passent). Un bâtiment déjà posé garde sa place. null : pas de place (la marque manque, la pose reste libre)
 */
export function prologueSpots(w: SpotWorld): Record<SpotKind, Spot | null> {
  const has = (k: SpotKind) => { for (const b of w.buildings.values()) if (b.kind === k) return b; return null; };
  const f = has('gather'), [fx, fz] = f ? [f.x, f.z] : w.startSpot(), S = KINDS.gather.size;
  const taken = new Set<string>();
  const bare = (x: number, z: number) => !w.veg || !w.ci || !w.veg[w.ci(x, z)];
  around(fx, fz, S, taken);
  const near = (k: SpotKind, cx: number, cz: number, r: number): Spot | null => {
    const b = has(k);
    if (b) return { kind: k, x: b.x, z: b.z };
    // l'anneau à `r` cases du centre visé, puis un peu plus loin ; à distance égale, le côté sud (face à la vue de départ).
    // D'abord l'herbe nue (une marque dans la forêt se voyait mal, essai du 9 déc. 2026), puis n'importe quelle case libre
    for (const nude of [true, false])
      for (let d = r; d <= r + 4; d++) {
        const ring: [number, number][] = [];
        for (let dz = -d; dz <= d; dz++) for (let dx = -d; dx <= d; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === d) ring.push([cx + dx, cz + dz]);
        ring.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz) || b[1] - a[1] || a[0] - b[0]);
        for (const [x, z] of ring) {
          if (taken.has(`${x},${z}`) || (nude && !bare(x, z)) || w.canPlace(k, x, z) !== null) continue;
          around(x, z, 1, taken);
          return { kind: k, x, z };
        }
      }
    return null;
  };
  const fire: Spot = { kind: 'gather', x: fx, z: fz };
  // (le centre du feu de camp : la hutte à deux cases de son bord)
  const house = near('house', fx + 1, fz + 1, 3);
  const well = house ? near('well', house.x, house.z, 2) : null;
  return { gather: fire, house, well };
}

/** Où poser un bâtiment en main : sur sa marque s'il en est assez près, sinon là où vise la souris */
export function snapTo(spot: Spot | null, kind: KindId, o: { x: number; z: number }): { x: number; z: number } {
  if (!spot || spot.kind !== kind || Math.max(Math.abs(o.x - spot.x), Math.abs(o.z - spot.z)) > SNAP) return o;
  return { x: spot.x, z: spot.z };
}
