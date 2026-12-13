import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N, SEPTI_LAND, ISLES_V2, archLayout, zoneSite } from '../src/world/archipelago';
import { concession, ZONE_MIN } from '../src/world/concession';
import { townPlans } from '../src/world/rivalTown';
import { DEEP } from '../src/sim/navalConflict';

/**
 * L'île des Septi (partie mahina, `docs/histoire-pirates-mahina.md`, vague 2) : le peuple ami, à la place de l'île rivale du
 * peuple asiatique ; neuve, basse, fermée d'un lagon et de son récif, ouvert de passes, des motu sur le récif ; leur village
 * et la concession, que les navires du large atteignent
 */
const SEEDS = [2026, 7, 42, 123, 999];
const cache = new Map<number, World>();
function carte(seed: number) {
  if (!cache.has(seed)) {
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = seed;
    newWorld(w, CONTINENT, seed, GEN_ARCH, 'continent', false, false, 'pirates');
    cache.set(seed, w);
  }
  return cache.get(seed)!;
}
afterAll(() => setMapSize(MAIN_N));
const septi = (w: World) => w.isles!.rivals.find((q) => q.lagoon)!;

/** Les cases d'eau où naviguent les escadres (`DEEP`) reliées au bord de la carte, par un côté */
function openSea(w: World) {
  const n = ARCH_N, m = new Uint8Array(n * n), q: number[] = [];
  const push = (x: number, z: number) => {
    if (x < 0 || z < 0 || x >= n || z >= n) return;
    const k = z * n + x;
    if (!m[k] && !w.lake[k] && w.cellAvg(x, z) < DEEP) { m[k] = 1; q.push(k); }
  };
  for (let i = 0; i < n; i++) { push(i, 0); push(i, n - 1); push(0, i); push(n - 1, i); }
  while (q.length) {
    const k = q.pop()!, x = k % n, z = Math.floor(k / n);
    push(x + 1, z); push(x - 1, z); push(x, z + 1); push(x, z - 1);
  }
  return m;
}
/** Une case de mer ouverte à moins de `r` cases de (x, z) */
const seaNear = (sea: Uint8Array, x: number, z: number, r: number) => {
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const a = Math.floor(x + dx), b = Math.floor(z + dz);
    if (a >= 0 && b >= 0 && a < ARCH_N && b < ARCH_N && sea[b * ARCH_N + a]) return true;
  }
  return false;
};

describe('L’île des Septi', () => {
  it('à la place de l’île rivale du peuple asiatique, à côté de l’île des pirates ; trois passes, des motu', () => {
    for (const seed of SEEDS) {
      const a = archLayout(seed, ARCH_N), p = archLayout(seed, ARCH_N, 'pirates');
      expect(p.rivals).toHaveLength(2);
      const sp = p.rivals.find((q) => q.lagoon)!, pi = p.rivals.find((q) => q.cove)!;
      expect(sp.people).toBe('asie');
      expect(pi.people).toBe('orient');
      const [o, s] = ['orient', 'asie'].map((pe) => a.rivals.find((q) => q.people === pe)!);
      expect(Math.hypot(sp.x - s.x, sp.z - s.z)).toBeLessThan(Math.hypot(sp.x - o.x, sp.z - o.z));
      expect(sp.lagoon!.passes).toHaveLength(3);
      expect(sp.lagoon!.motu.length).toBeGreaterThanOrEqual(4);
      // (ni petite île, ni toute petite île dans le lagon)
      for (const q of p.small) expect(Math.hypot(q.x - sp.x, q.z - sp.z)).toBeGreaterThan(sp.r + sp.lagoon!.reef);
    }
  });

  it('un bras de mer entre l’île des Septi et l’île des pirates : 15 cases au moins d’eau profonde, d’un centre à l’autre', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), sp = septi(w), pi = w.isles!.rivals.find((q) => q.cove)!;
      let run = 0, best = 0;
      for (let u = 0; u <= 1; u += 0.002) {
        const h = w.cellAvg(Math.floor(sp.x + (pi.x - sp.x) * u), Math.floor(sp.z + (pi.z - sp.z) * u));
        run = h < DEEP ? run + 1 : 0;
        best = Math.max(best, run);
      }
      expect(best * 0.002 * Math.hypot(pi.x - sp.x, pi.z - sp.z), `graine ${seed}`).toBeGreaterThan(15);
    }
  });

  it('sa terre fait environ 0,7 fois une île rivale (lagon et motu non compris), loin du bord de la carte', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septi(w), L = q.lagoon!;
      let land = 0;
      for (let z = 0; z < ARCH_N; z++)
        for (let x = 0; x < ARCH_N; x++) {
          if (Math.hypot(x - q.x, z - q.z) > q.r * 1.6 || L.motu.some((m) => Math.hypot(x - m.x, z - m.z) < m.r * 2)) continue;
          if (w.cellAvg(x, z) < 0.08) continue;
          land++;
          expect(Math.min(x, z, ARCH_N - 1 - x, ARCH_N - 1 - z), `graine ${seed}, ${x} ${z}`).toBeGreaterThanOrEqual(6);
        }
      expect(land / (SEPTI_LAND * ISLES_V2), `graine ${seed}`).toBeGreaterThan(0.85);
      expect(land / (SEPTI_LAND * ISLES_V2), `graine ${seed}`).toBeLessThan(1.15);
    }
  });

  it('basse : une colline au centre, le reste sous 1,6', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septi(w);
      let top = 0, high = 0, all = 0;
      for (let z = Math.floor(q.z - q.r); z < q.z + q.r; z++)
        for (let x = Math.floor(q.x - q.r); x < q.x + q.r; x++) {
          const h = w.cellAvg(x, z);
          if (h < 0.08) continue;
          all++;
          top = Math.max(top, h);
          if (h > 1.6 && Math.hypot(x - q.x, z - q.z) > q.r * 0.45) high++;
        }
      expect(top, `graine ${seed}`).toBeGreaterThan(1.8);
      // (3,5 % : l'île réduite d'un quart garde la falaise de sa cascade à sa taille, retour de l'auteur, 12 déc. 2026)
      expect(high / all, `graine ${seed}`).toBeLessThan(0.035);
    }
  });

  it('le lagon : une eau navigable entre la côte et la crête du récif, qui fait presque tout le tour', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septi(w);
      let ring = 0, lagoon = 0;
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        let t = 0;
        while (t < q.r * 2 && w.cellAvg(Math.floor(q.x + c * t), Math.floor(q.z + s * t)) >= 0.08) t += 0.5;
        // (au-delà de la côte : le lagon, puis la crête, puis le large)
        let deep = 0, crest = false;
        for (let u = t + 1; u < t + q.lagoon!.reef + 8; u += 0.5) {
          const h = w.cellAvg(Math.floor(q.x + c * u), Math.floor(q.z + s * u));
          if (h < DEEP && !crest) deep++;
          if (h > -0.2 && h < 0.08 && u > t + q.lagoon!.reef * 0.6) crest = true;
        }
        if (deep >= 6) lagoon++;
        if (crest) ring++;
      }
      expect(lagoon / 72, `graine ${seed}`).toBeGreaterThan(0.6);
      expect(ring / 72, `graine ${seed}`).toBeGreaterThan(0.6);
    }
  });

  it('les navires du large atteignent le port du village et la concession, par les passes', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septi(w), sea = openSea(w), plan = townPlans(w).find((p) => p.people === q.people)!;
      expect(plan).toBeDefined();
      expect(seaNear(sea, plan.points.port[0], plan.points.port[1], 3), `graine ${seed}, port`).toBe(true);
      const z = concession(w, q)!;
      expect(z).not.toBeNull();
      expect(z.cells.size).toBeGreaterThanOrEqual(ZONE_MIN);
      expect([...z.shore].some((k) => seaNear(sea, k % ARCH_N, Math.floor(k / ARCH_N), 2)), `graine ${seed}, concession`).toBe(true);
    }
  });

  it('la limite de la concession : une chaîne de buttes, pas une tranchée d’eau à travers l’île', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septi(w), z0 = zoneSite(seed, q, archLayout(seed, ARCH_N, 'pirates').main), v = q.village;
      expect(z0.limit).toBe('ridge');
      // (le long de la ligne de la limite, autour du passage : la terre d'un seul tenant sur 15 cases au moins ; une ria
      // n'y laisserait que les trois cases du passage)
      const land: boolean[] = [], t0 = -z0.half - 6;
      for (let t = t0; t <= z0.half + 6; t += 0.5) {
        const x = v.x + z0.ux * z0.d0 - z0.uz * t, z = v.z + z0.uz * z0.d0 + z0.ux * t;
        // (une mare (`lake`) n'est pas une tranchée)
        land.push(w.cellAvg(Math.floor(x), Math.floor(z)) > 0.08 || !!w.lake[w.ci(Math.floor(x), Math.floor(z))]);
      }
      const i0 = Math.round((z0.pass - t0) * 2);
      let a = i0, b = i0;
      while (a > 0 && land[a - 1]) a--;
      while (b < land.length - 1 && land[b + 1]) b++;
      expect(land[i0], `graine ${seed}`).toBe(true);
      expect((b - a) / 2, `graine ${seed}`).toBeGreaterThan(15);
    }
  });

  it('les motu : des îlots de sable hors de l’eau, sur la crête du récif', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septi(w);
      for (const m of q.lagoon!.motu) expect(w.cellAvg(Math.floor(m.x), Math.floor(m.z)), `graine ${seed}, motu ${m.x.toFixed(0)} ${m.z.toFixed(0)}`).toBeGreaterThan(0.15);
    }
  });

  it('une ville, celle des Septi ; aucune sur l’île des pirates', () => {
    const w = carte(2026), plans = townPlans(w), q = septi(w);
    expect(plans).toHaveLength(1);
    expect(plans[0].x).toBe(q.village.x);
    expect(plans[0].z).toBe(q.village.z);
  });

  it('la sauvegarde rend la même île, son lagon compris', () => {
    const w = carte(2026), d = JSON.parse(JSON.stringify(w.toJSON()));
    const back = new World();
    back.seed = 2026;
    back.fromJSON(d);
    expect(back.isles!.rivals).toEqual(w.isles!.rivals);
    const q = septi(w);
    for (const m of q.lagoon!.motu) expect(back.cellAvg(Math.floor(m.x), Math.floor(m.z))).toBeCloseTo(w.cellAvg(Math.floor(m.x), Math.floor(m.z)), 1);
  });
});
