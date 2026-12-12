import { World, N, GIANT_R, VEG_FOREST, VEG_ROCKS, BIOME_TEMPERATE, BIOME_TAIGA, MOUNTAIN_H } from './world';
import { hash2 } from '../core/rng';
import { KINDS } from '../build/catalog';

/**
 * Le grand arbre : un seul sur la carte, un vieux camphrier immense sous lequel Damaris joue avec son chien Captain (vue :
 * `render/giantTree.ts`). Il se pose à la génération, dans un coin de prairie dégagé loin de la place du village ; une partie
 * commencée avant lui le reçoit au chargement, sur une place libre. Son emprise (`World.giantCells`, rayon `GIANT_R`) est un
 * décor : ni bâtiment, ni route, ni plantation, ni relief retouché, et ni la gomme ni la démolition ne le rasent
 */

/** Marge libre autour de l'emprise, à la pose : le jeu de Damaris et de Captain, et un peu d'air autour de la couronne */
export const GIANT_ROOM = 4;
/** Distance minimale à la place du village (cases), et celle où l'on cesse de préférer plus loin */
export const GIANT_FAR = 34, GIANT_FAR_MAX = 70;
/** Hauteurs du sol acceptées (une prairie, pas la plage, pas la montagne) et pente la plus forte sous l'emprise */
const LOW = 0.45, HIGH = MOUNTAIN_H - 0.4, STEEP = 0.4;

/** Le cœur du village : sa place (ou le premier bâtiment), sinon l'endroit où une partie neuve le commencerait */
export function villageHome(w: World): [number, number] {
  let first: [number, number] | null = null;
  for (const b of w.buildings.values()) {
    const s = KINDS[b.kind]?.size ?? 1;
    if (b.kind === 'gather') return [b.x + s / 2, b.z + s / 2];
    first ??= [b.x + s / 2, b.z + s / 2];
  }
  if (first) return first;
  const [sx, sz] = w.startSpot(), S = KINDS.gather.size;
  return [sx + S / 2, sz + S / 2];
}

/**
 * La case (cx, cz) peut-elle porter le grand arbre ? Sur l'île principale, loin du bord ; une prairie tempérée ou de taïga,
 * assez plate, hors de l'eau ; ni bâtiment, ni route, ni champ, ni décor unique, ni pétrole sur l'emprise et sa marge
 */
export function giantFits(w: World, cx: number, cz: number): boolean {
  const R = GIANT_R + GIANT_ROOM, r = Math.ceil(R);
  if (cx - r < 2 || cz - r < 2 || cx + r > N - 3 || cz + r > N - 3) return false;
  const k0 = w.ci(cx, cz), b = w.biome[k0];
  if (b !== BIOME_TEMPERATE && b !== BIOME_TAIGA) return false;
  for (let z = cz - r; z <= cz + r; z++)
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.hypot(x - cx, z - cz);
      if (d > R) continue;
      const k = w.ci(x, z);
      if (!w.inMain(x, z) || w.onPortalIsland(x, z)) return false;
      if (w.occ[k] || w.road[k] || w.decor[k] || w.lake[k] || w.rift[k] || w.paving[k]) return false;
      const v = w.veg[k];
      if (v && v !== VEG_FOREST && v !== VEG_ROCKS) return false;
      const a = w.cellAvg(x, z);
      if (a < LOW || w.isWet(x, z)) return false;
      if (d <= GIANT_R + 1) {
        // (sous la couronne : un sol presque plat, sans rocaille ni pétrole ni eau proche)
        if (a > HIGH || w.cellSlope(x, z) > STEEP || w.oil[k] || w.waterDist[k] < 3) return false;
      }
    }
  return true;
}

/**
 * La montée la plus forte autour de (x, z), au-delà de l'emprise (de 4,5 à 6,5 cases) : son angle et ce qu'elle gagne de
 * hauteur. La chute d'eau des Mahina s'adosse à une pente de l'île, falaise vers l'amont (retour de l'auteur, 12 déc. 2026)
 */
export function giantUphill(w: World, x: number, z: number): { a: number; rise: number } {
  // (les hauteurs des cases, pas le relief affiché : à la génération, il n'est pas encore calculé)
  const h = (px: number, pz: number) => { const cx = Math.floor(px), cz = Math.floor(pz); return w.inCells(cx, cz) ? w.cellAvg(cx, cz) : 0; };
  const h0 = h(x, z);
  let a = 0, rise = -Infinity;
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2;
    let s = 0;
    for (const d of [4.5, 5.5, 6.5]) s += h(x + Math.cos(t) * d, z + Math.sin(t) * d);
    if (s / 3 - h0 > rise) { rise = s / 3 - h0; a = t; }
  }
  return { a, rise };
}

/** La chute d'eau (partie mahina, ou île de lagon) plutôt que le camphrier */
const fallsHere = (w: World) => w.civ === 'polynesiens' || w.carte === 'lagon';

/** Note d'une place (plus petite : meilleure) : une prairie dégagée, plate, loin du village mais pas au bout du monde */
function score(w: World, cx: number, cz: number, home: [number, number]): number {
  let wood = 0, rough = 0;
  for (let z = cz - 6; z <= cz + 6; z++)
    for (let x = cx - 6; x <= cx + 6; x++) {
      if (!w.inCells(x, z) || Math.hypot(x - cx, z - cz) > 6) continue;
      if (w.veg[w.ci(x, z)] === VEG_FOREST) wood++;
      if (Math.hypot(x - cx, z - cz) <= GIANT_R + 1) rough += w.cellSlope(x, z);
    }
  const far = Math.hypot(cx + 0.5 - home[0], cz + 0.5 - home[1]);
  // (une lisière à quelques cases ne gêne pas : c'est même joli ; une forêt tout autour, si)
  // (la chute d'eau : une place au pied d'une pente, qui monte d'au moins une hauteur derrière elle)
  const slope = fallsHere(w) ? Math.min(1.2, Math.max(0, giantUphill(w, cx + 0.5, cz + 0.5).rise - 0.15)) * 20 : 0;
  return Math.max(0, wood - 12) * 0.6 + rough * 1.5 - slope + Math.max(0, far - GIANT_FAR_MAX) * 0.3 + hash2(cx, cz, w.seed + 1951) * 6;
}

/**
 * Pose le grand arbre s'il n'en a pas : la meilleure place libre, à `GIANT_FAR` cases au moins du village (à défaut, plus près,
 * jusqu'à 18). Ses cases perdent leurs arbres et leurs rochers. Vrai s'il a trouvé sa place. Toujours la même pour une même
 * carte (la note tirée de la graine, pas d'un tirage à la suite)
 */
export function placeGiantTree(w: World): boolean {
  if (w.giant >= 0) return true;
  // (au chargement, avant le premier relief affiché : biomes, distances à l'eau et emprises ne sont pas encore calculés)
  w.computeBiomes();
  w.computeDecor();
  const home = villageHome(w);
  for (const near of [GIANT_FAR, 24, 18]) {
    let best = -1, bs = Infinity;
    for (let cz = 2; cz < N - 2; cz += 2)
      for (let cx = 2; cx < N - 2; cx += 2) {
        if (Math.hypot(cx + 0.5 - home[0], cz + 0.5 - home[1]) < near || !giantFits(w, cx, cz)) continue;
        const s = score(w, cx, cz, home);
        if (s < bs) { bs = s; best = w.ci(cx, cz); }
      }
    if (best < 0) continue;
    w.giant = best;
    for (const k of w.giantCells()) if (w.veg[k] === VEG_FOREST || w.veg[k] === VEG_ROCKS) w.veg[k] = 0;
    w.computeDecor();
    const cx = best % N, cz = Math.floor(best / N), r = Math.ceil(GIANT_R) + 2;
    w.markVeg(cx - r, cz - r, cx + r, cz + r);
    w.vegDirty = true;
    w.version++;
    return true;
  }
  return false;
}

/** Centre du grand arbre (coordonnées du monde), ou null */
export function giantCenter(w: World): [number, number] | null {
  return w.giant < 0 ? null : [(w.giant % N) + 0.5, Math.floor(w.giant / N) + 0.5];
}
