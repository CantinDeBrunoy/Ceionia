import type { World } from './world';
import { SEA, N } from './world';
import { mulberry32 } from '../core/rng';
import { zoneSite, septiFalls, type RivalIsle, type SeptiLake } from './archipelago';
import { townPlan, type TownPlan } from './rivalTown';
import { campaignLots } from './townCampaign';

/**
 * Les terres des Septi, hors de leur village (`docs/iles.md`) : des hameaux de pêcheurs sur la plage du lagon, des cases dans
 * les clairières, un hameau au bord du lac, les sentiers de terre qui les relient au village ; un marae sur un promontoire,
 * une tour de guet en haut de la colline, un tiki dans la forêt ; des pêcheurs en pirogue dans le lagon. Tout se tire de la
 * graine et du relief affiché, une fois par carte : rien n'est sauvegardé. Le dessin : `render/septiLands.ts`
 */

/** Ce qu'on pose (`models/septiLands.ts`) : une case, une tarodière, un objet des terres */
export type LandKind = 'house' | 'garden' | 'canoe' | 'rack' | 'nets' | 'oven' | 'grove' | 'folk' | 'marae' | 'watch' | 'tiki' | 'boat' | 'lakeCanoe';
/** Un objet posé : son centre, son cap (sa façade vers +z tournée de `rot`), sa variante, son emprise (cases) */
export interface LandSpot { kind: LandKind; x: number; z: number; rot: number; v: number; w: number; d: number }
/** Un groupe d'objets : sa sorte et son centre (d'où part le sentier) */
export interface Hamlet { kind: 'fishers' | 'clearing' | 'lake' | 'marae' | 'watch' | 'tiki' | 'house'; x: number; z: number }
export interface SeptiLands {
  isle: RivalIsle;
  lake: SeptiLake | null;
  falls: { x: number; z: number; gap: number } | null;
  hamlets: Hamlet[];
  spots: LandSpot[];
  /** les sentiers, du hameau jusqu'au village (points sur le sol, tous les 0,5 case environ) */
  paths: [number, number][][];
}

/** Emprise des objets (cases) */
const SIZE: Record<LandKind, [number, number]> = {
  house: [1.2, 1.1], garden: [1.4, 1.2], canoe: [1.6, 0.9], rack: [1, 0.5], nets: [0.8, 0.4], oven: [0.4, 0.4],
  grove: [1, 1], folk: [0.3, 0.3], marae: [2.6, 2], watch: [1, 1], tiki: [1.4, 1.4], boat: [1.2, 0.6], lakeCanoe: [1.2, 0.6],
};

const cache = new WeakMap<RivalIsle, SeptiLands>();

/** Les terres de l'île des Septi (null : la carte ne l'a pas) */
export function septiLands(w: World): SeptiLands | null {
  const q = w.isles?.rivals.find((r) => r.lagoon);
  if (!q || !w.isles) return null;
  let out = cache.get(q);
  if (!out) { out = drawLands(w, q); cache.set(q, out); }
  return out;
}

/** Le sol du relief (sommets de la carte, entre eux à plat) : le même au générateur, en jeu et dans les tests */
export function groundAt(w: World, x: number, z: number) {
  const X = Math.max(0, Math.min(N - 1e-3, x)), Z = Math.max(0, Math.min(N - 1e-3, z)), cx = Math.floor(X), cz = Math.floor(Z), u = X - cx, v = Z - cz;
  return (w.h(cx, cz) * (1 - u) + w.h(cx + 1, cz) * u) * (1 - v) + (w.h(cx, cz + 1) * (1 - u) + w.h(cx + 1, cz + 1) * u) * v;
}

function drawLands(w: World, q: RivalIsle): SeptiLands {
  const rnd = mulberry32(w.seed * 733 + 59), R = (a: number, b: number) => a + (b - a) * rnd();
  const h = (x: number, z: number) => groundAt(w, x, z);
  const lake = q.lagoon!.lake ?? null, falls = lake ? septiFalls(lake) : null;
  const zs = zoneSite(w.seed, q, w.isles!.main), plan: TownPlan = townPlan(w, q), camp = campaignLots(w, plan);
  const spots: LandSpot[] = [], hamlets: Hamlet[] = [], paths: [number, number][][] = [];

  /** Le point est-il libre : sur l'île, hors du village, de ses lots de campagne, de la concession, du lac et de la chute */
  const clear = (x: number, z: number, m = 0) => {
    if (Math.hypot(x - plan.x, z - plan.z) < plan.r + 6 + m) return false;
    if (Math.hypot(x - zs.x, z - zs.z) < zs.r + 7 + m) return false;
    if (camp.some((l) => Math.hypot(l.x - x, l.z - z) < Math.max(l.w, l.d) / 2 + 1.5 + m)) return false;
    if (lake && Math.hypot(x - lake.x, z - lake.z) < lake.r * 1.4 + 0.6 + m) return false;
    if (falls && Math.hypot(x - falls.x, z - falls.z) < 3.4 + m) return false;
    return true;
  };
  /** Le sol sous un objet : sa hauteur la plus basse, la plus haute */
  const ground = (x: number, z: number, wd: number, d: number, rot: number) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    let lo = Infinity, hi = -Infinity;
    for (const [u, v] of [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
      const y = h(x + u * wd * c + v * d * s, z - u * wd * s + v * d * c);
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    return [lo, hi];
  };
  /** Pose un objet s'il tient : sur la terre (ou l'eau pour une pirogue au large), à plat, sans chevaucher un autre */
  const put = (kind: LandKind, x: number, z: number, rot: number, v = Math.floor(rnd() * 1000)) => {
    const [wd, d] = SIZE[kind];
    if (kind !== 'boat' && !clear(x, z)) return false;
    const [lo, hi] = ground(x, z, wd, d, rot);
    if (kind === 'boat') { if (hi > SEA - 0.2) return false; }
    else if (kind === 'canoe') { if (lo < SEA + 0.06 || hi > 1.4) return false; }
    else if (kind === 'lakeCanoe') { if (hi - lo > 0.6) return false; }
    else if (lo < SEA + 0.18 || hi - lo > (kind === 'folk' || kind === 'oven' ? 0.5 : 0.42)) return false;
    const rad = Math.max(wd, d) / 2;
    for (const o of spots) if (Math.hypot(o.x - x, o.z - z) < rad + Math.max(o.w, o.d) / 2 - 0.15) return false;
    spots.push({ kind, x, z, rot, v, w: wd, d });
    return true;
  };
  /** Pose autour d'un point (u le long de `dir`, l de côté), quelques essais en bougeant un peu */
  const near = (kind: LandKind, cx: number, cz: number, dir: number, u: number, l: number, rot: number, tries = 6) => {
    const c = Math.cos(dir), s = Math.sin(dir);
    for (let i = 0; i < tries; i++) {
      const du = u + (i ? R(-0.8, 0.8) : 0), dl = l + (i ? R(-0.8, 0.8) : 0);
      if (put(kind, cx + c * du - s * dl, cz + s * du + c * dl, rot + (i ? R(-0.3, 0.3) : 0))) return true;
    }
    return false;
  };
  /** Cap d'un objet dont la façade (+z) regarde dans la direction `dir` */
  const facing = (dir: number) => Math.atan2(Math.cos(dir), Math.sin(dir));
  const farFrom = (x: number, z: number, d: number) => hamlets.every((o) => Math.hypot(o.x - x, o.z - z) > d);

  // ---- la côte : pour chaque cap vu du centre de l'île, la plage (le sable juste au-dessus de l'eau) ----
  const coast: { a: number; x: number; z: number; t: number }[] = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let last = -1;
    for (let t = 4; t < q.r * 1.6; t += 0.5) if (h(q.x + c * t, q.z + s * t) > SEA + 0.25) last = t; else if (last > 0 && t - last > 2) break;
    if (last > 0) coast.push({ a, x: q.x + c * last, z: q.z + s * last, t: last });
  }
  const order = coast.map((_, i) => i).sort(() => rnd() - 0.5);

  // ---- le marae, sur le promontoire le plus avancé ----
  const proms = [...coast].sort((a, b) => b.t - a.t);
  for (const p of proms.slice(0, 20)) {
    const c = Math.cos(p.a), s = Math.sin(p.a), x = p.x - c * 2.4, z = p.z - s * 2.4;
    if (!clear(x, z, 2) || !put('marae', x, z, facing(p.a))) continue;
    hamlets.push({ kind: 'marae', x, z });
    near('grove', x, z, p.a, -1.3, 1.9, 0);
    near('grove', x, z, p.a, -1.1, -2.0, 0);
    near('folk', x, z, p.a, 1.3, 0.6, facing(p.a + Math.PI));
    break;
  }

  // ---- les hameaux de pêcheurs, sur la plage du lagon ----
  let fishers = 0;
  for (const i of order) {
    if (fishers >= 3) break;
    const p = coast[i], c = Math.cos(p.a), s = Math.sin(p.a), x = p.x - c * 3.4, z = p.z - s * 3.4;
    if (!clear(x, z, 2) || !farFrom(x, z, 16)) continue;
    const n0 = spots.length;
    let houses = 0;
    for (const [u, l] of [[0, -1.6], [-0.4, 0.4], [0.2, 2.4], [-2.2, -0.6]]) if (near('house', x, z, p.a, u + R(-0.5, 0.4), l + R(-0.3, 0.3), facing(p.a) + R(-0.5, 0.5))) houses++;
    if (houses < 2) { spots.length = n0; continue; }
    hamlets.push({ kind: 'fishers', x, z });
    fishers++;
    // les pirogues tirées sur le sable, la proue vers l'eau ; le séchoir à poissons, les filets
    for (const l of [-1.2, 1.4]) near('canoe', p.x, p.z, p.a, -0.5, l, facing(p.a) + R(-0.3, 0.3), 8);
    near('rack', x, z, p.a, 1.6, R(-2.5, -1.5), facing(p.a + Math.PI / 2));
    near('nets', x, z, p.a, 2.0, R(1.5, 2.5), facing(p.a + Math.PI / 2) + R(-0.4, 0.4));
    near('oven', x, z, p.a, -1.6, R(-0.5, 0.5), 0);
    near('grove', x, z, p.a, -2.6, R(2, 3), 0);
    near('grove', x, z, p.a, -2.4, R(-3, -2), 0);
    for (let k = 0; k < 2; k++) near('folk', x, z, p.a, R(0, 2), R(-2, 2), R(0, 6.28));
  }

  // ---- les pêcheurs en pirogue, dans le lagon ----
  let boats = 0;
  for (const i of order) {
    if (boats >= 4) break;
    const p = coast[i], c = Math.cos(p.a), s = Math.sin(p.a);
    if (Math.hypot(p.x - plan.x, p.z - plan.z) < plan.r + 10 || Math.hypot(p.x - zs.x, p.z - zs.z) < zs.r + 10) continue;
    if (spots.some((o) => o.kind === 'boat' && Math.hypot(o.x - p.x, o.z - p.z) < 14)) continue;
    const t = R(3.5, 6);
    if (put('boat', p.x + c * t, p.z + s * t, R(0, 6.28))) boats++;
  }

  // ---- le hameau du lac, sur la rive en face de la chute, à côté du déversoir ----
  if (lake) {
    // (les deux rives d'abord ; sinon, l'île réduite de la troisième version, d'autres places autour du lac, sans tirage de plus
    // tant que les deux rives suffisent : les cartes d'avant ne changent pas)
    const more: [number, number, number][] = [];
    for (const k of [0.4, 1.5, 1.9, 2.3]) for (const side of [1, -1]) more.push([side * k, 2.4, 8], [side * k, 4.5, 8]);
    let tries = 0;
    for (const side of [1, -1, ...more.map(() => 0)]) {
      const alt = tries >= 2 ? more[tries - 2] : null;
      tries++;
      const a = lake.a + Math.PI + (alt ? alt[0] : side * R(0.7, 1.1)), c = Math.cos(a), s = Math.sin(a), d = lake.r * 1.4 + (alt ? alt[1] : 2.4);
      const x = lake.x + c * d, z = lake.z + s * d;
      if (!farFrom(x, z, alt ? alt[2] : 10)) continue;
      const n0 = spots.length;
      let houses = 0;
      for (const [u, l] of [[0.3, -1.5], [0, 0.3], [0.4, 2], [-1.6, -0.6]]) if (near('house', x, z, a, u + R(-0.3, 0.3), l, facing(a + Math.PI) + R(-0.5, 0.5))) houses++;
      if (houses < 2) { spots.length = n0; continue; }
      hamlets.push({ kind: 'lake', x, z });
      near('garden', x, z, a, 2.3, R(-1, 1), facing(a + Math.PI) + R(-0.3, 0.3));
      near('garden', x, z, a, 1.8, R(2, 3), facing(a + Math.PI) + R(-0.3, 0.3));
      const sx = lake.x + c * (lake.r * 1.15 + 0.3), sz = lake.z + s * (lake.r * 1.15 + 0.3);
      spots.push({ kind: 'lakeCanoe', x: sx, z: sz, rot: facing(a + Math.PI), v: Math.floor(rnd() * 1000), w: 1.2, d: 0.6 });
      near('oven', x, z, a, 1, R(-0.4, 0.4), 0);
      near('grove', x, z, a, 1.2, R(-3, -2.4), 0);
      for (let k = 0; k < 2; k++) near('folk', x, z, a, R(-1.2, 0), R(-1.5, 1.5), R(0, 6.28));
      break;
    }
  }

  // ---- les cases des clairières ----
  let clearings = 0;
  for (let i = 0; i < 120 && clearings < 3; i++) {
    const a = rnd() * Math.PI * 2, t = q.r * R(0.32, 0.72), x = q.x + Math.cos(a) * t, z = q.z + Math.sin(a) * t;
    if (!clear(x, z, 2) || !farFrom(x, z, 15)) continue;
    const [lo, hi] = ground(x, z, 4, 4, 0);
    if (lo < SEA + 0.5 || hi - lo > 1) continue;
    const n0 = spots.length;
    let houses = 0;
    const dir = rnd() * 6.28;
    for (const [u, l] of [[0, -1.4], [0.5, 0.6], [-1.5, 0], [-1.2, 2]]) if (near('house', x, z, dir, u, l, rnd() * 6.28)) houses++;
    if (houses < 2) { spots.length = n0; continue; }
    hamlets.push({ kind: 'clearing', x, z });
    clearings++;
    near('garden', x, z, dir, 2.2, R(-1, 1), dir + R(-0.3, 0.3));
    near('oven', x, z, dir, 1.1, R(-0.3, 0.3), 0);
    near('grove', x, z, dir, -1.5, R(1.8, 2.6), 0);
    near('folk', x, z, dir, R(0.5, 1.5), R(-1, 1), R(0, 6.28));
  }

  // ---- la tour de guet, en haut de la colline ----
  let top: [number, number, number] | null = null;
  for (let dz = -q.r * 0.35; dz <= q.r * 0.35; dz += 1.5)
    for (let dx = -q.r * 0.35; dx <= q.r * 0.35; dx += 1.5) {
      const x = q.x + dx, z = q.z + dz, y = h(x, z);
      if ((!top || y > top[2]) && clear(x, z, 1.5) && ground(x, z, 1.4, 1.4, 0)[1] - ground(x, z, 1.4, 1.4, 0)[0] < 0.4) top = [x, z, y];
    }
  if (top && put('watch', top[0], top[1], R(0, 6.28))) {
    hamlets.push({ kind: 'watch', x: top[0], z: top[1] });
    near('folk', top[0], top[1], 0, 1, 0.6, R(0, 6.28));
  }

  // ---- les sentiers : de chaque hameau au bord du village, en ondulant ; ils contournent le lac et la concession ----
  const goes = (x: number, z: number) => h(x, z) > SEA + 0.15 && (!lake || Math.hypot(x - lake.x, z - lake.z) > lake.r * 1.35) && Math.hypot(x - zs.x, z - zs.z) > zs.r + 3;
  const trail = (pts: [number, number][], seed: number): [number, number][] | null => {
    const out: [number, number][] = [];
    for (let j = 0; j < pts.length - 1; j++) {
      const [ax, az] = pts[j], [bx, bz] = pts[j + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(L / 0.5));
      const nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let i = j ? 1 : 0; i <= n; i++) {
        const t = i / n, wob = Math.sin(t * Math.PI) * (Math.sin(t * L * 0.35 + seed) * 1.1 + Math.sin(t * L * 0.9 + seed * 2) * 0.35);
        const x = ax + (bx - ax) * t + nx * wob, z = az + (bz - az) * t + nz * wob;
        if (!goes(x, z)) return null;
        out.push([x, z]);
      }
    }
    return out;
  };
  // (les plus proches du village d'abord ; les suivants rejoignent le sentier le plus proche s'il est plus près que le village :
  // un réseau qui se ramifie, pas des rayons)
  const byNear = [...hamlets.entries()].sort(([, a], [, b]) => Math.hypot(a.x - plan.x, a.z - plan.z) - Math.hypot(b.x - plan.x, b.z - plan.z));
  for (const [hi, hm] of byNear) {
    const a = Math.atan2(hm.z - plan.z, hm.x - plan.x);
    let gx = plan.x + Math.cos(a) * (plan.r + 1.5), gz = plan.z + Math.sin(a) * (plan.r + 1.5), best = Math.hypot(gx - hm.x, gz - hm.z) * 0.8;
    for (const p of paths) for (let i = 0; i < p.length; i += 4) {
      const d = Math.hypot(p[i][0] - hm.x, p[i][1] - hm.z);
      if (d < best && d > 3) { best = d; gx = p[i][0]; gz = p[i][1]; }
    }
    // tout droit, ou par un détour autour du centre de l'île (d'un côté ou de l'autre)
    const mid = (k: number): [number, number] => {
      const ma = Math.atan2((hm.z + gz) / 2 - q.z, (hm.x + gx) / 2 - q.x) + k, mr = Math.hypot((hm.x + gx) / 2 - q.x, (hm.z + gz) / 2 - q.z) + Math.abs(k) * 12;
      return [q.x + Math.cos(ma) * mr, q.z + Math.sin(ma) * mr];
    };
    // (et autour du lac, par un côté ou par l'autre)
    const around = (sd: number): [number, number] => {
      if (!lake) return mid(sd * 0.7);
      const b = Math.atan2(hm.z - lake.z, hm.x - lake.x) + sd * 1.4, d = lake.r * 1.4 + 3;
      return [lake.x + Math.cos(b) * d, lake.z + Math.sin(b) * d];
    };
    const routes: [number, number][][] = [[[hm.x, hm.z], [gx, gz]], [[hm.x, hm.z], mid(0.35), [gx, gz]], [[hm.x, hm.z], mid(-0.35), [gx, gz]],
      [[hm.x, hm.z], around(1), [gx, gz]], [[hm.x, hm.z], around(-1), [gx, gz]], [[hm.x, hm.z], mid(0.7), [gx, gz]], [[hm.x, hm.z], mid(-0.7), [gx, gz]]];
    for (const route of routes) {
      const p = trail(route, hi * 3.7 + 1);
      if (p) { paths.push(p); break; }
    }
  }
  // ---- les cases isolées au bord des sentiers, et les promeneurs ----
  let alone = 0, walkers = 0;
  paths.forEach((p, pi) => {
    for (let i = 24; i < p.length - 12; i += 34) {
      const [x, z] = p[i], [x2, z2] = p[i + 1], a = Math.atan2(z2 - z, x2 - x), side = (i + pi) % 2 ? 1 : -1;
      if (alone < 9) {
        const hx = x - Math.sin(a) * 1.9 * side, hz = z + Math.cos(a) * 1.9 * side;
        if (farFrom(hx, hz, 6) && put('house', hx, hz, facing(Math.atan2(z - hz, x - hx)) + R(-0.3, 0.3))) {
          alone++;
          hamlets.push({ kind: 'house', x: hx, z: hz });
          near(rnd() < 0.5 ? 'garden' : 'grove', hx, hz, a, R(-1.6, -1.2), side * 0.6, a + R(-0.3, 0.3));
        }
      }
      const [wx, wz] = p[i + 8] ?? p[i];
      if (walkers < 12 && put('folk', wx, wz, R(0, 6.28))) walkers++;
    }
  });

  // ---- le tiki : au bord du plus long sentier, dans la forêt ----
  const long = [...paths].sort((a, b) => b.length - a.length)[0];
  if (long && long.length > 20) {
    for (const f of [0.55, 0.45, 0.65, 0.35]) {
      const i = Math.floor(long.length * f), [x, z] = long[i], [x2, z2] = long[Math.min(long.length - 1, i + 1)];
      const a = Math.atan2(z2 - z, x2 - x), sx = x - Math.sin(a) * 1.3, sz = z + Math.cos(a) * 1.3;
      if (put('tiki', sx, sz, facing(Math.atan2(z - sz, x - sx)))) { hamlets.push({ kind: 'tiki', x: sx, z: sz }); break; }
    }
  }
  return { isle: q, lake, falls, hamlets, spots, paths };
}

/** Les cases à dégager (ni forêt ni rochers) : sous les objets, le long des sentiers, le lac et le pied de la chute */
export function landsCells(w: World, L: SeptiLands): Set<number> {
  const out = new Set<number>();
  const disc = (x: number, z: number, r: number) => {
    for (let cz = Math.floor(z - r); cz <= Math.ceil(z + r); cz++)
      for (let cx = Math.floor(x - r); cx <= Math.ceil(x + r); cx++)
        if (w.inCells(cx, cz) && Math.hypot(cx + 0.5 - x, cz + 0.5 - z) < r) out.add(w.ci(cx, cz));
  };
  // (une vraie clairière autour de chaque hameau et de chaque lieu, que la forêt ne mange pas)
  const R = { fishers: 4.2, clearing: 4.2, lake: 4.2, marae: 3.4, watch: 2.4, tiki: 2.2, house: 2.2 };
  for (const hm of L.hamlets) disc(hm.x, hm.z, R[hm.kind]);
  for (const s of L.spots) if (s.kind !== 'boat') disc(s.x, s.z, Math.max(s.w, s.d) * 0.6 + 1);
  for (const p of L.paths) for (let i = 0; i < p.length; i += 2) disc(p[i][0], p[i][1], 0.9);
  if (L.lake) disc(L.lake.x, L.lake.z, L.lake.r * 1.4 + 0.5);
  if (L.falls) disc(L.falls.x, L.falls.z, 3);
  return out;
}
