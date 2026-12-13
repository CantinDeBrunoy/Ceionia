import type { World } from './world';
import type { People } from './archipelago';
import type { TownPlan } from './rivalTown';
import { lairPlan, type LairLot } from './pirateLair';

/**
 * Le repaire de Coque-Noire vu comme une ville, pour les batailles à terre de l'île des pirates (`RivalBattle`,
 * `docs/histoire-pirates-mahina.md`) : la ville n'a ni lots ni rues (le repaire se dessine seul, `render/pirateLair.ts`),
 * seulement ses points et ses remparts.
 * - les remparts : un octogone autour du replat du port, de la porte de la gorge (le milieu d'un côté, la seule porte) jusqu'au
 *   delà de la Grande Épave, au bord de la crique ;
 * - le palais : la Grande Épave, où Coque-Noire tient sa dernière garde ;
 * - le port : les maisons sur pilotis du tour de la crique, hors les murs, les plus proches de la plage ;
 * - la tour : le bastion ou la tour à canons le plus proche de la plage, hors les murs ;
 * - la plage : la plage extérieure (la bataille débarque sur celle de la zone, à côté).
 * Les points en cases du monde ; null sans île des pirates
 */
export function lairTown(w: World, people?: People): TownPlan | null {
  const lp = lairPlan(w);
  if (!lp || (people && lp.isle.people !== people)) return null;
  const c = lp.cove, gate = lp.lots.find((l) => l.kind === 'gate'), hulk = lp.lots.find((l) => l.kind === 'hulk');
  if (!gate || !hulk) return null;
  // l'octogone : son centre entre la porte et l'épave (plus près de l'épave), la porte au milieu de son premier côté
  const gx = gate.x, gz = gate.z, hx = hulk.x, hz = hulk.z;
  const cx = gx + (hx - gx) * 0.6, cz = gz + (hz - gz) * 0.6, rho = Math.hypot(gx - cx, gz - cz), R = rho / Math.cos(Math.PI / 8);
  const a0 = Math.atan2(gz - cz, gx - cx);
  const wall: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = a0 - Math.PI / 8 + (i * Math.PI) / 4;
    wall.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]);
  }
  const gates: (number | null)[] = wall.map((_, i) => (i === 0 ? 0 : null));
  const out = (l: { x: number; z: number }) => Math.hypot(l.x - cx, l.z - cz) > R + 1;
  const bx = c.beach.x, bz = c.beach.z, byBeach = (a: LairLot, b: LairLot) => Math.hypot(a.x - bx, a.z - bz) - Math.hypot(b.x - bx, b.z - bz);
  const stilt = lp.lots.filter((l) => (l.kind === 'stilt' || l.kind === 'walk') && out(l)).sort(byBeach)[0];
  const tower = lp.lots.filter((l) => (l.kind === 'bastion' || l.kind === 'gunTower') && out(l) && Math.hypot(l.x - gx, l.z - gz) < 30).sort(byBeach)[0];
  const shack = lp.lots.find((l) => l.kind === 'shack');
  const port: [number, number] = stilt ? [stilt.x, stilt.z] : [c.port.x, c.port.z];
  const seaAng = Math.atan2(hz - c.port.z, hx - c.port.x);
  return {
    people: lp.isle.people, x: c.port.x, z: c.port.z, seaAng, seaDist: Math.hypot(hx - c.port.x, hz - c.port.z), r: rho,
    lots: [], streets: [], plazas: [], wall, gates,
    points: {
      plage: [bx, bz], port, remparts: wall, portes: [[gx, gz]], palais: [hx, hz], temple: [c.port.x, c.port.z],
      marche: shack ? [shack.x, shack.z] : [c.port.x, c.port.z], ...(tower ? { tour: [tower.x, tower.z] as [number, number] } : {}),
    },
  };
}
