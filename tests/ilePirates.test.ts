import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN, GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N, PIRATE_ISLE, PIRATE_RING_LAND, ISLES_V2, archLayout, readIsleKind, isleSize } from '../src/world/archipelago';
import { expandWorld, isleKindFor } from '../src/world/expand';
import { concession, ZONE_MIN } from '../src/world/concession';
import { townPlans } from '../src/world/rivalTown';
import { DEEP } from '../src/sim/navalConflict';

/**
 * L'île des pirates (partie mahina, `docs/histoire-pirates-mahina.md`, vague 1) : une île neuve, à la place de l'île rivale du
 * peuple oriental (l'autre place est celle des Septi) ; sa crique navigable reliée au large par la passe ; sa plage extérieure (la tête de pont) et la gorge ; la
 * sorte d'archipel gardée dans la sauvegarde ; l'interrupteur fermé
 */
const SEEDS = [2026, 7, 42, 123, 999];
const cache = new Map<number, World>();
function pirates(seed: number) {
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
/** L'île des pirates d'une carte */
const pir = (w: World) => w.isles!.rivals.find((q) => q.cove)!;

/** Les cases d'eau profonde (`DEEP`, celle des escadres) reliées au bord de la carte, par un côté */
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

describe('L’île des pirates', () => {
  it('l’interrupteur est ouvert : une partie mahina qui s’agrandit reçoit l’île des pirates, une partie européenne les deux îles rivales', () => {
    expect(PIRATE_ISLE).toBe(true);
    expect(isleKindFor({ civ: 'polynesiens' })).toBe('pirates');
    expect(isleKindFor({})).toBeUndefined();
    expect(isleKindFor({ civ: 'europe' })).toBeUndefined();
    expect(readIsleKind('pirates')).toBe('pirates');
    expect(readIsleKind(undefined)).toBeUndefined();
    expect(readIsleKind('orient')).toBeUndefined();
  });

  it('l’île des pirates prend la place de l’île rivale du peuple oriental ; l’île principale ne bouge pas', () => {
    for (const seed of SEEDS) {
      const a = archLayout(seed, ARCH_N), p = archLayout(seed, ARCH_N, 'pirates');
      expect(a.kind).toBeUndefined();
      expect(a.rivals).toHaveLength(2);
      expect(p.kind).toBe('pirates');
      const pi = p.rivals.find((q) => q.cove)!;
      expect(pi).toBeDefined();
      expect(pi.people).toBe('orient');
      expect(p.main).toEqual(a.main);
      // (plus près de la place du peuple oriental que de l'autre)
      const [o, s] = ['orient', 'asie'].map((pe) => a.rivals.find((q) => q.people === pe)!);
      expect(Math.hypot(pi.x - o.x, pi.z - o.z)).toBeLessThan(Math.hypot(pi.x - s.x, pi.z - s.z));
      // (ni petite île sur elle, ni la passe ou la plage dans le cadre de l'île principale)
      const q = pi;
      for (const s of p.small) expect(Math.hypot(s.x - q.x, s.z - q.z)).toBeGreaterThan(q.r);
      for (const pt of [q.cove!.mouth, q.cove!.beach, q.cove!.k])
        expect(pt.x < p.main.x || pt.z < p.main.z || pt.x > p.main.x + p.main.n || pt.z > p.main.z + p.main.n).toBe(true);
    }
  });

  it('sa terre fait environ 0,58 fois une île rivale : 40 % de moins que la première version, puis un quart de moins (crique non comprise)', () => {
    for (const seed of SEEDS) {
      const w = pirates(seed), q = pir(w), c = q.cove!, f = w.isles!.main;
      let land = 0;
      for (let z = 0; z < ARCH_N; z++)
        for (let x = 0; x < ARCH_N; x++) {
          if (x >= f.x && z >= f.z && x < f.x + f.n && z < f.z + f.n) continue;
          if (Math.hypot(x - q.x, z - q.z) > q.r * 1.3 || Math.hypot(x - c.k.x, z - c.k.z) < c.k.r) continue;
          if (w.cellAvg(x, z) >= 0.08) land++;
        }
      expect(land / (PIRATE_RING_LAND * ISLES_V2)).toBeGreaterThan(0.88);
      // (toute sa terre loin du bord de la carte)
      for (let z = 0; z < ARCH_N; z++)
        for (let x = 0; x < ARCH_N; x++)
          if (Math.min(x, z, ARCH_N - 1 - x, ARCH_N - 1 - z) < 6 && Math.hypot(x - q.x, z - q.z) < q.r * 1.6) expect(w.cellAvg(x, z), `graine ${seed}, ${x} ${z}`).toBeLessThan(0.08);
      expect(land / (PIRATE_RING_LAND * ISLES_V2)).toBeLessThan(1.12);
    }
  });

  it('amincie, elle garde sa crique (place et taille), réduite d’un quart elle la réduit aussi ; une sauvegarde des versions d’avant garde son île', () => {
    for (const seed of SEEDS) {
      const thin = archLayout(seed, ARCH_N, 'pirates'), wide = archLayout(seed, ARCH_N, 'pirates', 0), v1 = archLayout(seed, ARCH_N, 'pirates', 1);
      const a = thin.rivals.find((q) => q.cove)!, b = wide.rivals.find((q) => q.cove)!, c1 = v1.rivals.find((q) => q.cove)!;
      expect(thin.size).toBe(2);
      expect(thin.thin).toBeUndefined();
      expect(v1.thin).toBe(true);
      expect(v1.size).toBeUndefined();
      expect(wide.thin).toBeUndefined();
      expect(wide.size).toBeUndefined();
      expect(a.r).toBeLessThan(c1.r * 0.95);
      expect(c1.r).toBeLessThan(b.r * 0.85);
      // (la troisième version : l'île réduite tout entière, sa crique aussi)
      expect(a.cove!.k.r).toBeCloseTo(c1.cove!.k.r * Math.sqrt(ISLES_V2), 6);
      // (amincie, la même crique : sa taille, et sa place à quelques cases près, la grande île étant ramenée loin du bord de la carte)
      expect(c1.cove!.k.r).toBe(b.cove!.k.r);
      expect(Math.hypot(c1.cove!.k.x - b.cove!.k.x, c1.cove!.k.z - b.cove!.k.z)).toBeLessThan(16);
      expect(Math.hypot(a.cove!.k.x - c1.cove!.k.x, a.cove!.k.z - c1.cove!.k.z)).toBeLessThan(16);
      // (l'île des Septi : la même dans les deux premières versions, plus petite dans la troisième)
      const sa = v1.rivals.find((q) => q.lagoon)!, sb = wide.rivals.find((q) => q.lagoon)!, s2 = thin.rivals.find((q) => q.lagoon)!;
      expect([sa.x, sa.z, sa.r, sa.village]).toEqual([sb.x, sb.z, sb.r, sb.village]);
      expect(s2.r).toBeLessThan(sa.r * 0.92);
    }
    expect(isleSize({ kind: 'pirates' })).toBe(0);
    expect(isleSize({ thin: true })).toBe(1);
    expect(isleSize({ size: 2 })).toBe(2);
    expect(isleSize(null)).toBe(0);
  });

  it('la crique est une eau profonde, reliée au large par la passe ; le plateau est haut', () => {
    for (const seed of SEEDS) {
      const w = pirates(seed), c = pir(w).cove!, sea = openSea(w);
      expect(sea[Math.floor(c.k.z) * ARCH_N + Math.floor(c.k.x)], `graine ${seed}, crique : ${w.cellAvg(Math.floor(c.k.x), Math.floor(c.k.z)).toFixed(2)}`).toBe(1);
      // (le long de la passe, de la crique au large : toujours de l'eau profonde)
      for (let u = 0; u <= 1; u += 0.02) {
        const x = Math.floor(c.k.x + (c.mouth.x - c.k.x) * u), z = Math.floor(c.k.z + (c.mouth.z - c.k.z) * u);
        expect(sea[z * ARCH_N + x], `graine ${seed}, passe à ${u.toFixed(2)} : ${w.cellAvg(x, z).toFixed(2)}`).toBe(1);
      }
      // (le plateau, entre la crique et la mer, du côté opposé à la passe : haut)
      const ux = c.k.x - c.mouth.x, uz = c.k.z - c.mouth.z, d = Math.hypot(ux, uz), t = c.k.r + 8;
      expect(w.cellAvg(Math.floor(c.k.x + (ux / d) * t), Math.floor(c.k.z + (uz / d) * t))).toBeGreaterThan(2.5);
    }
  });

  it('le port tient sur son replat au bord de la crique, la gorge descend du port à la plage extérieure', () => {
    for (const seed of SEEDS) {
      const w = pirates(seed), c = pir(w).cove!;
      expect(w.cellAvg(Math.floor(c.port.x), Math.floor(c.port.z))).toBeCloseTo(1.3, 0);
      for (let u = 0; u <= 1; u += 0.05) {
        const x = Math.floor(c.port.x + (c.beach.x - c.port.x) * u), z = Math.floor(c.port.z + (c.beach.z - c.port.z) * u);
        const h = w.cellAvg(x, z);
        expect(h).toBeGreaterThan(0.08);
        expect(h).toBeLessThan(1.8);
      }
    }
  });

  it('la tête de pont : la plage extérieure, une zone assez grande, au bord de l’eau', () => {
    for (const seed of SEEDS) {
      const w = pirates(seed), q = pir(w), z = concession(w, q);
      expect(z).not.toBeNull();
      expect(z!.cells.size).toBeGreaterThanOrEqual(ZONE_MIN);
      expect(z!.shore.size).toBeGreaterThan(0);
      expect(Math.hypot(z!.x - q.cove!.beach.x, z!.z - q.cove!.beach.z)).toBeLessThan(q.cove!.beach.r * 1.5);
    }
  });

  it('pas de ville rivale sur l’île des pirates (son décor est le repaire) : la seule ville est celle des Septi', () => {
    const w = pirates(2026), plans = townPlans(w);
    expect(plans).toHaveLength(1);
    expect(plans[0].x).toBe(w.isles!.rivals.find((q) => q.lagoon)!.village.x);
  });

  it('la sauvegarde garde la sorte d’archipel ; sans elle, les deux îles rivales', () => {
    const w = pirates(2026), d = JSON.parse(JSON.stringify(w.toJSON()));
    expect(d.isles.kind).toBe('pirates');
    const back = new World();
    back.seed = 2026;
    back.fromJSON(d);
    expect(back.isles!.kind).toBe('pirates');
    expect(back.isles!.rivals).toEqual(w.isles!.rivals);
    const c = pir(w).cove!;
    for (const p of [c.k, c.port, c.beach]) expect(back.cellAvg(Math.floor(p.x), Math.floor(p.z))).toBeCloseTo(w.cellAvg(Math.floor(p.x), Math.floor(p.z)), 1);
    // (la troisième version se relit comme telle ; une sauvegarde de la deuxième, `thin`, garde son île amincie)
    expect(d.isles.size).toBe(2);
    const v1 = new World();
    v1.seed = 2026;
    v1.fromJSON({ ...d, isles: { ...d.isles, size: undefined, thin: true } });
    expect(v1.isles!.thin).toBe(true);
    expect(v1.isles!.rivals).toEqual(archLayout(2026, ARCH_N, 'pirates', 1).rivals);
    // (une partie d'aujourd'hui, déjà dans l'archipel : sa sauvegarde n'a pas de sorte)
    delete d.isles.kind;
    const old = new World();
    old.seed = 2026;
    old.fromJSON(d);
    expect(old.isles!.kind).toBeUndefined();
    expect(old.isles!.rivals.map((q) => q.people).sort()).toEqual(['asie', 'orient']);
  });

  it('une partie mahina qui s’agrandit reçoit l’île des pirates, une partie européenne garde les deux îles rivales', () => {
    const seed = 4242;
    setMapSize(MAIN_N);
    const w = new World();
    w.seed = seed;
    newWorld(w, CONTINENT, seed, GEN);
    const europe = JSON.parse(JSON.stringify(w.toJSON()));
    const shut = expandWorld(europe, CONTINENT, seed);
    expect(shut.isles.kind).toBeUndefined();
    expect(shut.isles.rivals).toHaveLength(2);
    setMapSize(MAIN_N);
    w.civ = 'polynesiens';
    const old = JSON.parse(JSON.stringify(w.toJSON()));
    const open = expandWorld(old, CONTINENT, seed);
    expect(open.isles.kind).toBe('pirates');
    expect(open.isles.rivals.map((q: { cove?: unknown; lagoon?: unknown }) => (q.cove ? 'pirates' : q.lagoon ? 'septi' : '?'))).toEqual(['pirates', 'septi']);
    const e = new World();
    e.seed = seed;
    e.fromJSON(JSON.parse(JSON.stringify(open)));
    expect(e.isles!.kind).toBe('pirates');
    expect(e.civ).toBe('polynesiens');
  });
});
