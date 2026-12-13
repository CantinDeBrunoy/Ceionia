import type { World } from '../world/world';
import type { Building } from '../build/catalog';
import { sizeOf } from '../build/catalog';
import type { People } from '../world/archipelago';
import { townPlan } from '../world/rivalTown';
import { tr } from '../i18n';
import { archipelagoOn, isleOf, isleName, rivalOf, rivalPost } from './diplomacy';
import { openSea, nearestWater, waterPath, SHALLOW } from './navalConflict';
import { shipRoute } from '../render/shipRoute';

/**
 * Les routes de la mer (voir docs/routes-maritimes.md) : depuis la fiche d'un port, on ouvre une route de commerce vers une
 * île de l'archipel. Le cargo du port fait vraiment le trajet : il charge au quai, part, décharge sur l'île, revient et
 * verse sa cargaison au retour. Depuis la fiche d'un phare, on éclaire la route d'une île : ses cargos vont plus vite, et
 * les expéditions qui s'y rendent sont plus sûres et plus rapides. Que du bonus : sans route, rien ne change, et une route
 * fermée ou changée en cours de retour livre sa cargaison aussitôt (rien ne se perd, aucun cargo ne coule)
 */

/** Une île où mène une route : l'île d'un peuple (sa ville et son port), ou une petite île de l'archipel (`i` + son numéro) */
export type RouteDest = People | `i${number}`;
/** Les étapes d'un voyage : chargement au quai, aller, déchargement sur l'île, retour */
export type RouteLeg = 'load' | 'out' | 'stay' | 'back';
/**
 * Une route de commerce : son port (numéro de bâtiment), son île, l'étape du cargo et où il en est (secondes passées au quai
 * ou sur l'île, cases parcourues en mer)
 */
export interface SeaRoute { port: number; dest: RouteDest; leg: RouteLeg; s: number }
/** Une route éclairée : le phare (numéro de bâtiment) et l'île vers laquelle son feu guide les navires */
export interface LitRoute { tower: number; dest: RouteDest }

/** Une route par port (le cargo du port fait le trajet ; pour plus de routes, plus de ports) */
export const ROUTES_PER_PORT = 1;
/** Une route éclairée par phare */
export const LIT_PER_TOWER = 1;
/** Les routes s'ouvrent au Médiéval (l'âge du port qui reçoit la flotte, et du phare) */
export const ROUTE_AGE = 2;
/** Secondes de jeu au quai pour charger, sur l'île pour décharger et reprendre une cargaison */
export const LOAD_S = 20, STAY_S = 14;
/** Allure du cargo (cases par seconde de jeu), par âge : la voile, le vapeur, le porte-conteneurs, le cargo à foils */
export const CARGO_SPEED = [1.4, 1.4, 1.6, 2.2, 3, 3.6];
/** Une route éclairée : ses cargos vont ×1,25 plus vite, ses expéditions risquent ×0,8 et traversent ×1,25 plus vite */
export const LIT_SPEED = 1.25, LIT_RISK = 0.8, LIT_SAIL = 1.25;
/** Longueur de référence d'une route (cases, aller) : à cette distance, la cargaison vaut le barème ; ×0,6 à ×2 selon la distance */
export const REF_LEN = 150, DIST_MIN = 0.6, DIST_MAX = 2;

/** Ce que rapporte une route : des ressources du village (l'or compris) */
export type Cargo = Partial<Record<'wood' | 'stone' | 'ore' | 'brick' | 'fuel' | 'gold', number>>;
type Table = Partial<Record<keyof Cargo, number[]>>;
/**
 * Barème d'un voyage, du Médiéval (indice 0) au Futuriste, à la longueur de référence :
 * - chez l'allié, de l'or (le marché de son port). Le comptoir livre déjà une ressource par jour : la route rapporte
 *   ce qu'il ne donne jamais ;
 * - chez le rival (une fois les émissaires reçus, la trêve, le conflit réglé ou son port pris), sa spécialité et un peu
 *   d'or : du minerai (et du carburant au Moderne) chez les Sablais, du bois et des briques chez les Jadéens ;
 * - sur une petite île, du bois des tropiques et de la pierre de corail
 */
export const CARGO_ALLY: Table = { gold: [4, 6, 8, 10] };
export const CARGO_RIVAL: Record<People, Table> = {
  orient: { ore: [5, 8, 12, 15], fuel: [0, 0, 4, 6], gold: [2, 3, 4, 5] },
  asie: { wood: [12, 14, 16, 18], brick: [0, 6, 9, 12], gold: [2, 3, 4, 5] },
};
export const CARGO_ISLE: Table = { wood: [14, 18, 24, 30], stone: [10, 14, 18, 24] };

/** Les îles de l'archipel où l'on peut mener une route (dans l'ordre : l'allié, le rival, les petites îles) */
export function routeDests(w: Pick<World, 'isles' | 'diplo'>): RouteDest[] {
  if (!archipelagoOn(w) || !w.isles) return [];
  const out: RouteDest[] = [];
  const ally = w.diplo.ally;
  if (ally) out.push(ally, rivalOf(ally));
  w.isles.small.forEach((_, i) => out.push(`i${i}`));
  return out;
}

const SMALL_NAMES = ['l’île aux Palmes', 'l’île aux Coraux', 'l’île aux Mouettes', 'l’île aux Tortues'];
/** Le nom d'une île de route (« l'île de Jade », « l'île aux Palmes ») */
export function destName(d: RouteDest) {
  if (d === 'orient' || d === 'asie') return isleName(d);
  return tr(SMALL_NAMES[+d.slice(1) % SMALL_NAMES.length]);
}
/** Le peuple d'une île de route (null : une petite île) */
export const destPeople = (d: RouteDest): People | null => (d === 'orient' || d === 'asie' ? d : null);

/**
 * L'île est-elle ouverte au commerce ? L'allié, dès qu'il est choisi ; le rival, une fois les émissaires reçus (son comptoir),
 * la trêve signée, le conflit réglé (la paix, la victoire, un traité) ou son port pris ; une petite île, dès l'archipel ouvert
 */
export function destOpen(w: Pick<World, 'isles' | 'diplo'>, d: RouteDest) {
  if (!archipelagoOn(w) || !w.isles) return false;
  const p = destPeople(d), dp = w.diplo;
  if (!p) return +d.slice(1) < w.isles.small.length;
  if (!dp.ally) return false;
  if (p === dp.ally) return true;
  return !!rivalPost(w) || dp.saga.truce || dp.conflict !== 'open' || dp.camp.held.includes('port');
}

/** Pourquoi une île n'est pas (encore) ouverte au commerce ; null : elle l'est */
export function destWhy(w: Pick<World, 'isles' | 'diplo'>, d: RouteDest, age: number): string | null {
  if (!archipelagoOn(w)) return tr('Il faut d’abord explorer le monde.');
  if (age < ROUTE_AGE) return tr('Les routes de la mer s’ouvrent au Médiéval.');
  if (destOpen(w, d)) return null;
  const p = destPeople(d);
  if (p && !w.diplo.ally) return tr('Choisissez d’abord votre allié.');
  return w.diplo.path === 'war' ? tr('En guerre : prenez d’abord leur port.') : tr('Il faut d’abord recevoir leurs émissaires.');
}

/** Le barème d'une île */
function tableOf(d: RouteDest): Table {
  const p = destPeople(d);
  return !p ? CARGO_ISLE : CARGO_RIVAL[p];
}

/**
 * La cargaison d'un voyage : le barème de l'île à l'âge du port (l'allié ne donne que de l'or), selon la longueur de la route
 * (`len`, cases, l'aller) et le rythme de l'économie (`pace`, voir `ecoPace`). Au moins une unité de chaque ressource du barème
 */
export function cargoOf(d: RouteDest, ally: People | null, age: number, len: number, pace = 1): Cargo {
  const t = destPeople(d) === ally && ally ? CARGO_ALLY : tableOf(d), i = Math.max(0, Math.min(3, age - ROUTE_AGE));
  const k = Math.max(DIST_MIN, Math.min(DIST_MAX, len / REF_LEN)) * pace, out: Cargo = {};
  for (const [r, by] of Object.entries(t) as [keyof Cargo, number[]][]) {
    const base = by[i] ?? 0;
    if (base > 0) out[r] = Math.max(1, Math.round(base * k));
  }
  return out;
}

/** L'allure du cargo d'une route (cases par seconde de jeu), éclairée ou non */
export const cargoSpeed = (age: number, lit: boolean) => CARGO_SPEED[Math.max(0, Math.min(5, age))] * (lit ? LIT_SPEED : 1);
/** La durée d'un voyage complet (secondes de jeu) : charger, l'aller, décharger, le retour */
export const tripSeconds = (len: number, age: number, lit: boolean) => LOAD_S + STAY_S + (2 * len) / cargoSpeed(age, lit);

// ---------- Le trajet sur l'eau ----------

type P = [number, number];
/** Un trajet de route : les points (un tous les demi-cases) du quai du port à l'île, et sa longueur (cases) */
export interface RoutePath { pts: P[]; len: number }

const seaCache = { key: -1, sea: null as Uint8Array | null };
/** La mer reliée au large (eau peu profonde comprise), refaite quand le relief change */
function seaOf(w: World) {
  if (seaCache.key !== w.visVersion || !seaCache.sea || seaCache.sea.length !== w.lake.length) { seaCache.key = w.visVersion; seaCache.sea = openSea(w, SHALLOW); }
  return seaCache.sea;
}

/**
 * Le quai d'un port (là où accoste son navire de commerce, voir `Transports`) et la direction du quai vers l'eau (comme
 * `harborBerths`)
 */
export function quayOf(b: Building): { at: P; f: P } {
  const s = sizeOf(b), big = s >= 3, cx = b.x + s / 2, cz = b.z + s / 2, r = (b.rot * Math.PI) / 2, co = Math.cos(r), si = Math.sin(r);
  const lx = big ? -0.32 : 0, lz = big ? 1.76 : 1.38;
  return { at: [cx + lx * co + lz * si, cz - lx * si + lz * co], f: [si, co] };
}

/** Le mouillage d'une île : devant le quai de la ville d'un peuple (devant la passe de la crique des pirates), au plus près de la côte d'une petite île */
export function destAnchor(w: World, d: RouteDest): P | null {
  if (!w.isles) return null;
  const sea = seaOf(w), p = destPeople(d);
  if (p) {
    const isle = isleOf(w, p);
    if (!isle) return null;
    // l'île des pirates : devant la passe de sa crique, la seule entrée, dans l'eau reliée au large (son port est au fond)
    if (isle.cove) { const m = isle.cove.mouth; return nearestWater(w, m.x, m.z, SHALLOW, 1, 24, sea) ?? nearestWater(w, m.x, m.z, SHALLOW, 0, 40, sea); }
    const q = townPlan(w, isle).points.port;
    return nearestWater(w, q[0], q[1], SHALLOW, 1, 24, sea) ?? nearestWater(w, q[0], q[1], SHALLOW, 0, 40, sea);
  }
  const q = w.isles.small[+d.slice(1)];
  return q ? nearestWater(w, q.x, q.z, SHALLOW, 1, Math.ceil(q.r * 2.2) + 6, sea) : null;
}

const paths = new Map<string, RoutePath | null>();
/**
 * Le trajet du cargo d'un port vers une île : le chenal du port vers le large (`shipRoute`), jusqu'à la mer reliée au large,
 * puis le chemin sur l'eau jusqu'au mouillage de l'île (`waterPath`). Null si le port n'a pas de passage par la mer (un lac,
 * une lagune fermée) ou si l'île est hors d'atteinte. Gardé tant que le port, l'île et le relief ne changent pas
 */
export function routePath(w: World, port: Building, d: RouteDest): RoutePath | null {
  const key = `${w.seed}|${port.x}|${port.z}|${port.rot}|${sizeOf(port)}|${d}|${w.visVersion}`;
  if (paths.has(key)) return paths.get(key)!;
  if (paths.size > 64) paths.clear();
  const out = computePath(w, port, d);
  paths.set(key, out);
  return out;
}
/** (tests) oublie les trajets gardés */
export function forgetRoutePaths() { paths.clear(); seaCache.key = -1; seaCache.sea = null; }

function computePath(w: World, port: Building, d: RouteDest): RoutePath | null {
  if (!w.isles) return null;
  const sea = seaOf(w), { at, f } = quayOf(port), n = Math.round(Math.sqrt(w.lake.length));
  const lane = shipRoute(w, at, f[0], f[1]);
  const inSea = ([x, z]: P) => { const cx = Math.floor(x), cz = Math.floor(z); return cx >= 0 && cz >= 0 && cx < n && cz < n && sea[cz * n + cx] === 1; };
  const i = lane.findIndex(inSea);
  if (i < 0) return null;
  const goal = destAnchor(w, d);
  if (!goal) return null;
  const mid = waterPath(w, lane[i], goal, SHALLOW, 0.5);
  if (!mid) return null;
  const pts: P[] = [...lane.slice(0, i), ...mid];
  let len = 0;
  for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return { pts, len };
}

/**
 * La route éclairée d'un phare : de la mer au pied du phare (la mer reliée au large la plus proche, 12 cases au plus)
 * jusqu'au mouillage de l'île. Null si le phare ne voit pas la mer ouverte ou si l'île est hors d'atteinte
 */
export function litPath(w: World, tower: Building, d: RouteDest): RoutePath | null {
  const key = `lit|${w.seed}|${tower.x}|${tower.z}|${d}|${w.visVersion}`;
  if (paths.has(key)) return paths.get(key)!;
  if (paths.size > 64) paths.clear();
  let out: RoutePath | null = null;
  const s = sizeOf(tower), start = w.isles ? nearestWater(w, tower.x + s / 2, tower.z + s / 2, SHALLOW, 0, 12, seaOf(w)) : null, goal = start ? destAnchor(w, d) : null;
  const pts = start && goal ? waterPath(w, start, goal, SHALLOW, 0.5) : null;
  if (pts) {
    let len = 0;
    for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    out = { pts, len };
  }
  paths.set(key, out);
  return out;
}

/** Le point du trajet à `s` cases du quai, et le cap de la route à cet endroit (vers l'île) */
export function pointAt(p: RoutePath, s: number): { x: number; z: number; dir: number } {
  const pts = p.pts;
  let rest = Math.max(0, s);
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1], [bx, bz] = pts[k], l = Math.hypot(bx - ax, bz - az);
    if (rest <= l || k === pts.length - 1) { const u = l ? Math.min(1, rest / l) : 1; return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, dir: Math.atan2(bx - ax, bz - az) }; }
    rest -= l;
  }
  return { x: pts[0][0], z: pts[0][1], dir: 0 };
}

// ---------- Ouvrir, fermer, éclairer ----------

const portsOf = (w: Pick<World, 'buildings'>) => [...w.buildings.values()].filter((b) => b.kind === 'harbor');

/** La route d'un port (une seule ; null : aucune) */
export const routeOf = (w: Pick<World, 'routes'>, port: number) => w.routes.find((r) => r.port === port) ?? null;
/** La route éclairée d'un phare (null : aucune) */
export const litOf = (w: Pick<World, 'lit'>, tower: number) => w.lit.find((l) => l.tower === tower) ?? null;
/** L'île est-elle sur une route éclairée par un phare debout ? */
export const isLit = (w: Pick<World, 'lit' | 'buildings'>, d: RouteDest) => w.lit.some((l) => l.dest === d && w.buildings.get(l.tower)?.kind === 'lighthouse');

/** Pourquoi on ne peut pas ouvrir cette route depuis ce port ; null : on peut */
export function routeWhy(w: World, port: Building, d: RouteDest, age: number): string | null {
  if (port.kind !== 'harbor') return '';
  const why = destWhy(w, d, age);
  if (why) return why;
  if (!routePath(w, port, d)) return tr('Pas de passage par la mer depuis ce port jusqu’à cette île.');
  return null;
}

/**
 * Ouvre (ou change) la route d'un port. Le cargo qui rentrait chargé livre d'abord sa cargaison (rien ne se perd) ; le
 * nouveau voyage commence au quai. Renvoie ce qui l'empêche, ou null
 */
export function openRoute(w: World, port: Building, d: RouteDest, age: number, pace = 1): string | null {
  const why = routeWhy(w, port, d, age);
  if (why !== null) return why;
  const old = routeOf(w, port.id);
  if (old?.dest === d) return null;
  if (old) closeRoute(w, port.id, age, pace);
  w.routes.push({ port: port.id, dest: d, leg: 'load', s: 0 });
  return null;
}

/** Ferme la route d'un port : un cargo qui rentrait chargé livre sa cargaison aussitôt. Renvoie ce qu'il a livré */
export function closeRoute(w: World, port: number, age: number, pace = 1): Cargo | null {
  const r = routeOf(w, port);
  if (!r) return null;
  w.routes = w.routes.filter((x) => x !== r);
  if (r.leg !== 'back') return null;
  const b = w.buildings.get(port), p = b ? routePath(w, b, r.dest) : null;
  const c = cargoOf(r.dest, w.diplo.ally, Math.max(age, b?.age ?? 0), p?.len ?? REF_LEN, pace);
  deliver(w, c);
  return c;
}

/** Éclaire (ou change) la route d'un phare. Renvoie ce qui l'empêche, ou null */
export function lightRoute(w: World, tower: Building, d: RouteDest, age: number): string | null {
  if (tower.kind !== 'lighthouse') return '';
  const why = destWhy(w, d, age);
  if (why) return why;
  if (w.lit.some((l) => l.dest === d && l.tower !== tower.id && w.buildings.get(l.tower)?.kind === 'lighthouse')) return tr('Un autre phare éclaire déjà cette route.');
  if (!litPath(w, tower, d)) return tr('Ce phare ne voit pas de passage par la mer jusqu’à cette île.');
  w.lit = w.lit.filter((l) => l.tower !== tower.id);
  w.lit.push({ tower: tower.id, dest: d });
  return null;
}
/** Éteint la route d'un phare */
export function unlightRoute(w: World, tower: number) { w.lit = w.lit.filter((l) => l.tower !== tower); }

/** Verse une cargaison dans les stocks du village */
export function deliver(w: World, c: Cargo) {
  for (const [r, n] of Object.entries(c) as [keyof Cargo, number][]) w[r] += n;
}

/** Une cargaison livrée : le port, l'île, ce qu'elle rapporte */
export interface Delivery { port: number; dest: RouteDest; cargo: Cargo }

/**
 * Le temps qui passe pour les routes (`dt` : secondes de jeu ; `pace` : le rythme de l'économie, voir `ecoPace`). Le cargo
 * charge, part, décharge, revient ; à son retour au quai, sa cargaison entre dans les stocks. Une route dont le port a
 * disparu, dont l'île s'est fermée ou n'a plus de passage s'oublie (son cargo, s'il rentrait chargé, livre d'abord). Les
 * routes éclairées dont le phare a disparu s'éteignent. Renvoie les cargaisons livrées
 */
export function stepRoutes(w: World, dt: number, age: number, pace = 1): Delivery[] {
  const out: Delivery[] = [];
  if (w.lit.length) w.lit = w.lit.filter((l) => w.buildings.get(l.tower)?.kind === 'lighthouse');
  if (!w.routes.length) return out;
  for (const r of [...w.routes]) {
    const b = w.buildings.get(r.port);
    const p = b?.kind === 'harbor' && destOpen(w, r.dest) ? routePath(w, b, r.dest) : null;
    if (!b || !p) {
      // (le port démoli, l'île fermée, le passage coupé : la route s'oublie, sa cargaison en retour est livrée)
      const c = closeRoute(w, r.port, age, pace);
      if (c && Object.keys(c).length) out.push({ port: r.port, dest: r.dest, cargo: c });
      continue;
    }
    const a = Math.max(age, b.age), v = cargoSpeed(a, isLit(w, r.dest));
    let t = dt;
    // (un pas peut franchir plusieurs étapes aux grandes vitesses)
    for (let guard = 0; t > 0 && guard < 8; guard++) {
      if (r.leg === 'load' || r.leg === 'stay') {
        const need = (r.leg === 'load' ? LOAD_S : STAY_S) - r.s;
        if (t < need) { r.s += t; t = 0; break; }
        t -= need; r.s = 0; r.leg = r.leg === 'load' ? 'out' : 'back';
      } else {
        const need = (p.len - r.s) / v;
        if (t < need) { r.s += t * v; t = 0; break; }
        t -= need; r.s = 0;
        if (r.leg === 'out') r.leg = 'stay';
        else {
          const c = cargoOf(r.dest, w.diplo.ally, a, p.len, pace);
          deliver(w, c);
          out.push({ port: r.port, dest: r.dest, cargo: c });
          r.leg = 'load';
        }
      }
    }
  }
  return out;
}

/** Secondes de jeu avant le retour du cargo au quai (sa cargaison livrée) ; null sans trajet */
export function returnIn(w: World, r: SeaRoute, age: number): number | null {
  const b = w.buildings.get(r.port), p = b ? routePath(w, b, r.dest) : null;
  if (!b || !p) return null;
  const v = cargoSpeed(Math.max(age, b.age), isLit(w, r.dest)), sail = p.len / v;
  if (r.leg === 'load') return LOAD_S - r.s + sail + STAY_S + sail;
  if (r.leg === 'out') return (p.len - r.s) / v + STAY_S + sail;
  if (r.leg === 'stay') return STAY_S - r.s + sail;
  return (p.len - r.s) / v;
}

/**
 * Où est le cargo d'une route : sa place sur le trajet (cases depuis le quai), s'il va vers l'île, et s'il est chargé (au
 * retour, et sur l'île une fois déchargé et rechargé)
 */
export function cargoAt(r: SeaRoute, len: number): { s: number; outbound: boolean; laden: boolean; moored: 'quay' | 'isle' | null } {
  if (r.leg === 'load') return { s: 0, outbound: true, laden: false, moored: 'quay' };
  if (r.leg === 'out') return { s: Math.min(len, r.s), outbound: true, laden: false, moored: null };
  if (r.leg === 'stay') return { s: len, outbound: false, laden: r.s > STAY_S / 2, moored: 'isle' };
  return { s: Math.max(0, len - r.s), outbound: false, laden: true, moored: null };
}

/** L'île vers laquelle va une expédition en mer (pour la route éclairée) : celle du peuple qu'elle visite ; null sinon */
export function expeditionDest(w: Pick<World, 'diplo'>, missionId: string, c: { visit?: { to: 'ally' | 'rival' }; variant?: string }): RouteDest | null {
  const ally = w.diplo.ally;
  if (!ally) return null;
  if (c.visit) return c.visit.to === 'ally' ? ally : rivalOf(ally);
  // les pourparlers et les éclaireurs vont chez le rival (pas ceux qui se tiennent sur une petite île ou à bord, au milieu)
  if (['envoys', 'truce', 'allywar'].includes(missionId) && c.variant !== 'islet' && c.variant !== 'ship') return rivalOf(ally);
  return null;
}

// ---------- Sauvegarde ----------

const DESTS = /^(orient|asie|i\d)$/;
/**
 * Les routes et les routes éclairées à sauvegarder : le port et le phare par leur rang dans la liste des bâtiments (les
 * numéros changent au chargement), l'étape du cargo et où il en est. Rien à écrire sans route
 */
export function saveRoutes(w: Pick<World, 'routes' | 'lit'>, order: Map<number, number>) {
  const routes = w.routes.filter((r) => order.has(r.port)).map((r) => ({ p: order.get(r.port)!, d: r.dest, l: r.leg, s: Math.round(r.s * 10) / 10 }));
  const lit = w.lit.filter((l) => order.has(l.tower)).map((l) => ({ t: order.get(l.tower)!, d: l.dest }));
  return { ...(routes.length ? { routes } : {}), ...(lit.length ? { lit } : {}) };
}

/** Relit les routes d'une sauvegarde (`ids` : le numéro de chaque rang de bâtiment). Une ancienne sauvegarde n'en a pas */
export function readRoutes(d: { routes?: unknown; lit?: unknown }, ids: number[]): { routes: SeaRoute[]; lit: LitRoute[] } {
  const routes: SeaRoute[] = [], lit: LitRoute[] = [];
  const id = (i: unknown) => (Number.isInteger(i) && (i as number) >= 0 && (i as number) < ids.length && ids[i as number] > 0 ? ids[i as number] : -1);
  for (const r of Array.isArray(d.routes) ? d.routes : []) {
    const port = id(r?.p);
    if (port < 0 || typeof r?.d !== 'string' || !DESTS.test(r.d) || routes.some((x) => x.port === port)) continue;
    const leg: RouteLeg = ['load', 'out', 'stay', 'back'].includes(r.l) ? r.l : 'load';
    routes.push({ port, dest: r.d as RouteDest, leg, s: Math.max(0, +r.s || 0) });
  }
  for (const l of Array.isArray(d.lit) ? d.lit : []) {
    const tower = id(l?.t);
    if (tower < 0 || typeof l?.d !== 'string' || !DESTS.test(l.d) || lit.some((x) => x.tower === tower)) continue;
    lit.push({ tower, dest: l.d as RouteDest });
  }
  return { routes, lit };
}

/** Les ports qui ont une route (le navire de commerce du port est alors le cargo de la route : `Transports` le laisse) */
export const routedPorts = (w: Pick<World, 'routes' | 'buildings'>) => new Set(w.routes.filter((r) => w.buildings.get(r.port)?.kind === 'harbor').map((r) => r.port));
/** (pour les fiches) le nombre de ports du village */
export const portCount = (w: Pick<World, 'buildings'>) => portsOf(w).length;
