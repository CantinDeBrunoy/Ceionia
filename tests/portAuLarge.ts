import type { World } from '../src/world/world';
import type { Building } from '../src/build/catalog';
import { routePath } from '../src/sim/seaRoutes';

/**
 * Un port sur notre île, au plus près du village, dont le cargo gagne chacune des îles des peuples : les visites par mer et
 * les pourparlers partent de lui (voir `Expeditions.seaStart`). Pour les tests des expéditions vers les îles
 */
export function portAuLarge(w: World, home: [number, number]): Building {
  const main = w.isles!.main, spots: [number, number, number][] = [];
  for (let z = main.z; z < main.z + main.n; z++) for (let x = main.x; x < main.x + main.n; x++) if (w.canPlace('harbor', x, z) === null) spots.push([x, z, Math.hypot(x - home[0], z - home[1])]);
  spots.sort((a, b) => a[2] - b[2]);
  for (const [x, z] of spots.slice(0, 400)) {
    const b = w.place('harbor', x, z, 0, true, 2, false);
    if (!b) continue;
    if (w.isles!.rivals.every((q) => routePath(w, b, q.people))) return b;
    w.removeBuilding(b.id);
  }
  throw new Error('aucun port ne gagne les îles');
}
