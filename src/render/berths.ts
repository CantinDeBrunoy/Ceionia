import * as THREE from 'three';
import { World, SEA } from '../world/world';
import { Building, sizeOf } from '../build/catalog';
import { shipRoute } from './shipRoute';

/**
 * Les postes d'amarrage d'un port (voir docs/trafic.md, « Navires à quai ») : des places sur l'eau devant le quai et à ses
 * côtés, parallèles au quai, hors du chenal de son navire de commerce et de la jetée. Notre flotte de guerre y est abritée
 * (les premiers postes, `FleetMoorings`), les navires des chantiers et de la pêche y accostent (les suivants, `SeaTraffic`).
 * Chaque poste a son chenal vers le large (`shipRoute`) : un poste sans chenal assez long n'en a pas, ses navires y restent
 */
export interface Berth {
  /** le poste (monde), le cap du navire à quai (le long du quai) */
  x: number; z: number; quay: number;
  /** le chenal du poste vers le large (monde, un point tous les demi-cases ; vide : pas de sortie) */
  path: THREE.Vector3[];
}

/** Un poste : 2,1 cases le long du quai, 0,8 en travers (nos navires et les galions font ~1,9 de long, 0,7 de large) */
const SLOT_L = 2.1, SLOT_W = 0.8;
/** Les postes : à tant de cases au plus devant le quai, et de ses bouts (au-delà, ce serait un mouillage, pas le port) */
const REACH_Z = 2.8, REACH_X = 1.6;
/** Au plus tant de postes par port */
const MAX_BERTHS = 7;
/** L'eau d'un poste : ni trop près de la grève, ni sous un pont, ni sur une case bâtie (ponton) */
const BERTH_WATER = -0.15;
/** Un chenal de moins de tant de points (six cases) ne mène nulle part : on n'en sort pas */
export const MIN_PATH = 12;

const cache = new Map<number, { key: string; berths: Berth[] }>();

/** Les postes du port `b`, du plus près du quai au plus loin (gardés tant que le port et le terrain ne changent pas) */
export function harborBerths(w: World, b: Building): Berth[] {
  // (les postes des ports d'avant, plus petit numéro, sont pris : deux ports voisins ne se partagent pas une place)
  const before = harborsOf(w).filter((o) => o.id < b.id && Math.abs(o.x - b.x) < 16 && Math.abs(o.z - b.z) < 16);
  const key = `${b.x}|${b.z}|${b.rot}|${b.small ? 1 : 0}|${w.visVersion}|${before.map((o) => `${o.id}:${o.x}:${o.z}:${o.rot}`).join(',')}`;
  const c = cache.get(b.id);
  if (c && c.key === key) return c.berths;
  const berths = findBerths(w, b, before.flatMap((o) => harborBerths(w, o)));
  cache.set(b.id, { key, berths });
  return berths;
}

/** Le repère du port : son centre, son cap (le quai regarde vers +z local), de local vers le monde */
function frame(b: Building) {
  const s = sizeOf(b), cx = b.x + s / 2, cz = b.z + s / 2, r = b.rot * Math.PI / 2, co = Math.cos(r), si = Math.sin(r);
  return { s, r, toWorld: (lx: number, lz: number): [number, number] => [cx + lx * co + lz * si, cz - lx * si + lz * co] };
}

function findBerths(w: World, b: Building, taken: Berth[]): Berth[] {
  const { s, r, toWorld } = frame(b), big = s >= 3, quayZ = s / 2;
  const wet = (x: number, z: number) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!w.inCells(cx, cz)) return false;
    const k = w.ci(cx, cz);
    return (w.lake[k] === 1 || w.cellAvg(cx, cz) < BERTH_WATER) && !w.foot[k] && w.bridgeY(cx, cz) === null;
  };
  // le chenal du navire de commerce du port (voir `Transports`) : on n'y amarre rien, il passerait au travers
  const fb = toWorld(big ? -0.3 : 0, big ? 1.8 : 1.38), fx = Math.sin(r), fz = Math.cos(r);
  const lane = shipRoute(w, fb, fx, fz).slice(0, 40);
  const spots: { lx: number; lz: number; score: number }[] = [];
  // (au plus près du quai : trois rangs devant lui, et à peine plus large que le port)
  for (let lz = quayZ + 1.05; lz <= quayZ + REACH_Z; lz += 0.85)
    for (let lx = -(quayZ + REACH_X); lx <= quayZ + REACH_X; lx += 0.5) {
      // la jetée du grand port, à droite du quai
      if (big && lz < 3.3 && Math.abs(lx - 1.3) < 1.4) continue;
      // tout le poste sur l'eau
      let ok = true;
      for (const [dx, dz] of [[-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [0, -0.32], [0, 0.32]]) if (!wet(...toWorld(lx + dx, lz + dz))) { ok = false; break; }
      if (!ok) continue;
      // loin du chenal du navire de commerce
      const a = toWorld(lx - 1, lz), c = toWorld(lx + 1, lz);
      if (lane.some(([px, pz]) => segDist(px, pz, a, c) < 0.75)) continue;
      // loin des postes d'un port voisin (un poste fait 2,1 de long : deux centres à moins de 2,2, ils se touchent)
      const [x, z] = toWorld(lx, lz);
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < 2.2)) continue;
      spots.push({ lx, lz, score: lz - quayZ + 0.45 * Math.abs(lx) });
    }
  spots.sort((p, q) => p.score - q.score);
  const out: Berth[] = [], kept: { lx: number; lz: number }[] = [];
  for (const p of spots) {
    if (kept.length >= MAX_BERTHS) break;
    if (kept.some((k) => Math.abs(k.lx - p.lx) < SLOT_L && Math.abs(k.lz - p.lz) < SLOT_W)) continue;
    kept.push(p);
    const [x, z] = toWorld(p.lx, p.lz), path = shipRoute(w, [x, z], fx, fz);
    out.push({ x, z, quay: r + Math.PI / 2, path: path.length > MIN_PATH ? path.map(([px, pz]) => new THREE.Vector3(px, 0, pz)) : [] });
  }
  return out;
}

/** Distance du point (px, pz) au segment a-c */
function segDist(px: number, pz: number, a: [number, number], c: [number, number]) {
  const dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2)) : 0;
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}

/** Les ports du village, dans l'ordre de leur numéro (l'ordre où la flotte les remplit, voir `harbored`) */
export const harborsOf = (w: World) => [...w.buildings.values()].filter((b) => b.kind === 'harbor').sort((a, b) => a.id - b.id);

/** La hauteur de l'eau en (x, z) : la mer, ou le niveau du lac */
export function waterAt(w: World, x: number, z: number) {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (!w.inCells(cx, cz)) return SEA;
  const k = w.ci(cx, cz);
  return w.lake[k] ? w.lakeLevel[k] : SEA;
}

/**
 * Un navire qui va et vient entre son poste et le large : à quai (`docked`), il appareille, suit le chenal (`out`), se fond
 * à l'horizon (`away`, caché), revient (`in`) et s'amarre de nouveau. Le cap : le long du quai à quai, puis dans l'axe du
 * chenal, proue vers où il va. `fade` : sur ses derniers points, il rapetisse (il ne disparaît pas d'un coup)
 */
export interface Sailing { state: 'docked' | 'out' | 'away' | 'in'; t: number; s: number; heading: number }
export const FADE = 8;
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));

/**
 * Un pas du navire `v` (vitesse en points du chemin par seconde ; `dock` et `away` : combien de temps il reste à quai, au
 * large). Écrit sa position dans `at` et renvoie sa taille (0 … 1 ; 0 : caché). Sans chenal, il reste à quai
 */
export function stepSailing(v: Sailing, b: Berth, dt: number, speed: number, at: THREE.Vector3, dock: () => number, away: () => number): number {
  const path = b.path, L = path.length - 1;
  v.t -= dt;
  if (L < 2) { v.state = 'docked'; }
  else if (v.state === 'docked') { if (v.t <= 0) { v.state = 'out'; v.s = 0; } }
  else if (v.state === 'out' || v.state === 'in') {
    v.s += dt * speed * (v.state === 'out' ? 1 : -1);
    if (v.state === 'out' && v.s >= L) { v.state = 'away'; v.t = away(); }
    if (v.state === 'in' && v.s <= 0) { v.state = 'docked'; v.s = 0; v.t = dock(); }
  } else if (v.t <= 0) { v.state = 'in'; v.s = L; }
  if (v.state === 'away') return 0;
  // (le long du quai, dans le sens le plus proche de son cap)
  const q = Math.abs(wrap(b.quay - v.heading)) < Math.PI / 2 ? b.quay : b.quay + Math.PI;
  if (v.state === 'docked' || L < 2) {
    at.set(b.x, 0, b.z);
    v.heading += wrap(q - v.heading) * Math.min(1, dt * 1.5);
    return 1;
  }
  const i = Math.max(0, Math.min(L - 1, Math.floor(v.s))), f = Math.max(0, Math.min(1, v.s - i)), a = path[i], c = path[Math.min(L, i + 1)];
  at.lerpVectors(a, c, f);
  const ahead = Math.atan2(c.x - a.x, c.z - a.z), along = v.state === 'in' ? ahead + Math.PI : ahead;
  // (au départ et à l'arrivée, il tourne du quai vers le chenal sur le premier point)
  const want = v.s < 1 ? q + wrap(along - q) * v.s : along;
  v.heading += wrap(want - v.heading) * Math.min(1, dt * 1.5);
  return L > 2 * FADE ? Math.max(0.001, Math.min(1, (L - v.s) / FADE)) : 1;
}
