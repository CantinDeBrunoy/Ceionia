import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize, SEA, BIOME_TROPICAL } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N, zoneSite } from '../src/world/archipelago';
import { septiLands, groundAt } from '../src/world/septiLands';
import { townPlan } from '../src/world/rivalTown';
import { SeptiLandsView } from '../src/render/septiLands';
import { RuinSmoke } from '../src/render/isleRuins';

/**
 * Les terres des Septi, hors de leur village (`world/septiLands.ts`, `render/septiLands.ts`, `docs/iles.md`) : le lac des
 * hauteurs et sa cascade, les hameaux, les sentiers, le marae, la tour de guet, le tiki, les pêcheurs du lagon ; un budget de
 * triangles tenu
 */
const SEEDS = [2026, 7, 42, 999];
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

describe('Les terres des Septi', () => {
  it('un lac dans les hauteurs : un creux tenu par sa rive, la colline derrière la cascade en pentes douces, le déversoir en face', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), L = septiLands(w)!, lk = L.lake!;
      expect(lk, `graine ${seed}`).toBeTruthy();
      const at = (a: number, d: number) => groundAt(w, lk.x + Math.cos(a) * d, lk.z + Math.sin(a) * d);
      const bottom = groundAt(w, lk.x, lk.z);
      // (la rive, sauf au déversoir, est au-dessus du fond d'au moins 0,4)
      let low = Infinity;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        if (Math.cos(a - lk.a) < -0.8) continue;
        low = Math.min(low, Math.max(at(a, lk.r * 1.25), at(a, lk.r * 1.5)));
      }
      expect(low - bottom, `graine ${seed}`).toBeGreaterThan(0.4);
      // derrière la cascade, la colline monte d'au moins une case et demie au-dessus du pied de la chute
      const f = L.falls!, foot = groundAt(w, f.x, f.z), back = groundAt(w, f.x + Math.cos(lk.a) * 3, f.z + Math.sin(lk.a) * 3);
      expect(back - foot, `graine ${seed}`).toBeGreaterThan(1.2);
      expect(Math.abs(foot - (bottom + 0.75)), `graine ${seed} : le pied de la chute au niveau de l'eau`).toBeLessThan(0.5);
      // (la colline et la rive en pentes douces, sauf contre la falaise : pas de roche à nu autour du lac)
      for (let z = Math.floor(lk.z - lk.r * 3); z < lk.z + lk.r * 3; z++) for (let x = Math.floor(lk.x - lk.r * 3); x < lk.x + lk.r * 3; x++)
        if (Math.hypot(x + 0.5 - f.x, z + 0.5 - f.z) > 4 && Math.hypot(x + 0.5 - lk.x, z + 0.5 - lk.z) < lk.r * 3)
          expect(w.cellSlope(x, z), `graine ${seed} (${x}, ${z})`).toBeLessThan(1.2);
    }
  });

  it('des hameaux, des cases isolées, des lieux à voir, tous hors du village, de la concession et du lac', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), L = septiLands(w)!, q = L.isle, plan = townPlan(w, q), zs = zoneSite(seed, q, w.isles!.main);
      const kinds = L.hamlets.map((h) => h.kind);
      expect(kinds.filter((k) => k === 'fishers').length, `graine ${seed}`).toBeGreaterThanOrEqual(2);
      for (const k of ['marae', 'lake', 'clearing', 'watch', 'tiki', 'house'] as const) expect(kinds, `graine ${seed}`).toContain(k);
      expect(L.spots.filter((s) => s.kind === 'house').length, `graine ${seed}`).toBeGreaterThanOrEqual(25);
      expect(L.spots.filter((s) => s.kind === 'folk').length, `graine ${seed}`).toBeGreaterThanOrEqual(12);
      for (const s of L.spots) {
        if (s.kind === 'boat') { expect(groundAt(w, s.x, s.z), `graine ${seed} : pirogue sur l'eau`).toBeLessThan(SEA - 0.2); continue; }
        expect(Math.hypot(s.x - plan.x, s.z - plan.z), `graine ${seed} : ${s.kind} hors du village`).toBeGreaterThan(plan.r + 5);
        expect(Math.hypot(s.x - zs.x, s.z - zs.z), `graine ${seed} : ${s.kind} hors de la concession`).toBeGreaterThan(zs.r + 6);
        if (s.kind !== 'lakeCanoe') expect(Math.hypot(s.x - L.lake!.x, s.z - L.lake!.z), `graine ${seed} : ${s.kind} hors du lac`).toBeGreaterThan(L.lake!.r * 1.3);
        expect(groundAt(w, s.x, s.z), `graine ${seed} : ${s.kind} sur la terre`).toBeGreaterThan(SEA);
      }
    }
  });

  it('des sentiers de terre, sur la terre, qui partent des hameaux', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), L = septiLands(w)!;
      expect(L.paths.length, `graine ${seed}`).toBeGreaterThanOrEqual(6);
      for (const p of L.paths) for (const [x, z] of p) expect(groundAt(w, x, z)).toBeGreaterThan(SEA + 0.1);
      // (chaque hameau, le marae et la tour ont leur sentier)
      for (const h of L.hamlets.filter((h) => h.kind !== 'tiki' && h.kind !== 'house'))
        expect(L.paths.some((p) => Math.hypot(p[0][0] - h.x, p[0][1] - h.z) < 0.5), `graine ${seed} : ${h.kind}`).toBe(true);
    }
  });

  it('une île tropicale jusqu’au récif : ni sapins, ni bouleaux, ni neige sur ses hauteurs ni sur ses motu', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septiLands(w)!.isle;
      let land = 0, other = 0;
      for (let z = Math.floor(q.z - q.r * 1.4); z < q.z + q.r * 1.4; z++) for (let x = Math.floor(q.x - q.r * 1.4); x < q.x + q.r * 1.4; x++) {
        if (!w.inCells(x, z) || w.inMain(x, z) || w.cellAvg(x, z) < SEA + 0.05 || Math.hypot(x - q.x, z - q.z) > q.r * 1.1) continue;
        land++;
        if (w.biome[w.ci(x, z)] !== BIOME_TROPICAL) other++;
      }
      expect(land, `graine ${seed}`).toBeGreaterThan(3000);
      expect(other, `graine ${seed}`).toBe(0);
    }
  });

  it('les buttes de la limite de la concession en pentes douces : pas de roche à nu qui balafre la forêt', () => {
    for (const seed of SEEDS) {
      const w = carte(seed), q = septiLands(w)!.isle, z0 = zoneSite(seed, q, w.isles!.main), v = q.village;
      for (let z = Math.floor(q.z - q.r); z < q.z + q.r; z++) for (let x = Math.floor(q.x - q.r); x < q.x + q.r; x++) {
        if (!w.inCells(x, z)) continue;
        const al = (x + 0.5 - v.x) * z0.ux + (z + 0.5 - v.z) * z0.uz - z0.d0, sd = -(x + 0.5 - v.x) * z0.uz + (z + 0.5 - v.z) * z0.ux;
        if (Math.abs(al) > 7 || Math.abs(sd) > z0.half || w.cellAvg(x, z) < 0.6) continue;
        expect(w.cellSlope(x, z), `graine ${seed} (${x}, ${z})`).toBeLessThan(1.05);
      }
    }
  });

  it('moins de 40 000 triangles, de l’Antiquité au Futuriste', () => {
    const start = RuinSmoke.prototype.start;
    RuinSmoke.prototype.start = () => {};
    try {
      const w = carte(2026);
      w.markTerrainAll();
      const v = new SeptiLandsView(w);
      for (const a of [2, 3, 4, 5]) {
        v.update(0.1, a);
        expect(v.triangles, `âge ${a}`).toBeGreaterThan(20000);
        expect(v.triangles, `âge ${a}`).toBeLessThan(40000);
      }
      v.dispose();
    } finally { RuinSmoke.prototype.start = start; }
  });
});
