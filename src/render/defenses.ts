import { Parts } from './parts';
import { TEAM_FLAG } from './teamPaint';

/**
 * Ce que les remparts empruntent au moteur de modèles (cheminées, pièces qui se balancent, tuyaux, toits), passé par `DefKit`
 * pour ne pas importer models.ts, et le drapeau du village planté dessus. La caserne est dans `barracks.ts`, la tour de garde
 * dans `watchtower.ts`.
 */
type V3 = [number, number, number];
export interface DefKit {
  sway: (pivot: V3, axis: V3, amp: number, freq: number) => Parts;
  smoke: (x: number, y: number, z: number, kind: number) => void;
  turn: (pivot: V3, axis: V3, speed: number) => Parts;
  pipe: (p: Parts, a: V3, b: V3, r: number, color: number) => void;
  roof: (p: Parts, x: number, y: number, z: number, o: { w: number; d: number; h: number; color: number; wall: number; ry?: number; len?: number; dx?: number; ov?: number; tiles?: boolean; courses?: boolean; rows?: boolean }) => void;
}

const GOLD = 0xe8c66a;

/** Drapeau du village : mât, boule dorée, toile au blason du joueur qui flotte au vent */
export function flag(p: Parts, kit: DefKit, x: number, y: number, z: number, h: number, w = 0.16, ht = 0.09, pole = 0x7a6355) {
  p.cyl(0.008, 0.011, h, 5, x, y, z, pole);
  p.sphere(0.017, x, y + h + 0.008, z, GOLD);
  const f = kit.sway([x, 0, z], [0, 1, 0], 0.35, 0.9), top = y + h - 0.015;
  // la toile un peu plus longue que l'ancienne oriflamme (sa queue) : l'emblème et la forme du blason s'y dessinent
  f.box(w + 0.03, ht, 0.006, (w + 0.03) / 2 + 0.008, top - ht, 0, TEAM_FLAG);
}
