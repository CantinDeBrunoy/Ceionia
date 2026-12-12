import { describe, it, expect, beforeAll } from 'vitest';
import { World, N, VEG_FOREST, VEG_ROCKS, VEG_CAVE, VEG_FISSURE, VEG_VOLCANO, MOUNTAIN_H, BIOME_DESERT, setMapSize } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { GEN } from '../src/world/continent';
import { syncChunks } from '../src/render/vegetation';
import { shipRoute } from '../src/render/shipRoute';
import { LAGOON_FLOOR } from '../src/world/lagoon';
import { HIGH_ISLE } from '../src/world/highIsland';

/**
 * L'île haute des Mahina (`World.highIsle`, `world/highIsland.ts`) : un relief à elle (pic, crêtes et vallées, baies et caps),
 * mais le même équilibre que le continent européen de la graine : la terre, les forêts, les rochers, la place pour bâtir, la
 * montagne des mines, la place du village et celle de la chute d'eau, l'île du portail, des ports qui rejoignent le large.
 * Une sauvegarde garde son relief ; une partie mahina d'avant (sans le champ) garde l'île de lagon d'avant. La version 2
 * (`HIGH_ISLE`, une nouvelle partie) agrandit l'île de `HIGH_GROW` ; la version 1 reste l'île d'avant, à l'identique
 */
const SEEDS = [7, 2026, 4243, 18001, 55555, 90210];

function stats(w: World) {
  const s = { land: 0, forest: 0, rocks: 0, caves: 0, house: 0, workshop: 0, harbor: 0, high: 0, mine: 0, desert: 0 };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const k = w.ci(x, z), v = w.veg[k];
    if (w.cellAvg(x, z) >= 0.05) s.land++;
    if (w.cellAvg(x, z) >= MOUNTAIN_H) s.high++;
    if (v === VEG_FOREST) s.forest++;
    if (v === VEG_ROCKS) s.rocks++;
    if (v === VEG_CAVE || v === VEG_FISSURE) s.caves++;
    if (w.inMain(x, z) && w.biome[k] === BIOME_DESERT && w.cellAvg(x, z) >= 0.05) s.desert++;
    if (w.canPlace('house', x, z) === null) s.house++;
    if (w.canPlace('workshop', x, z) === null) s.workshop++;
    if (w.canPlace('harbor', x, z) === null) s.harbor++;
    if (w.canPlace('mine', x, z) === null) s.mine++;
  }
  return s;
}

const make = (seed: number, carte: 'continent' | 'lagon', high: number | boolean = false) => {
  const w = new World();
  newWorld(w, 3, seed, GEN, carte, false, high);
  return w;
};

describe('l’île haute des Mahina', () => {
  beforeAll(() => { setMapSize(192); syncChunks(); });

  it('un relief à elle, le même équilibre que le continent de la graine', () => {
    for (const seed of SEEDS) {
      const eu = make(seed, 'continent'), old = make(seed, 'lagon'), hi = make(seed, 'lagon', true);
      expect(hi.highIsle).toBe(1);
      const a = stats(eu), b = stats(hi);
      if (process.env.ILE_LOG) console.log(seed, JSON.stringify(a), JSON.stringify(b));
      const near = (k: keyof typeof a, tol: number) => expect(Math.abs(b[k] - a[k]), `${seed} ${k} ${a[k]} → ${b[k]}`).toBeLessThanOrEqual(Math.max(3, a[k] * tol));
      near('land', 0.04);
      near('house', 0.1);
      near('workshop', 0.15);
      near('forest', 0.2);
      // de la montagne pour les mines, des rochers pour les carrières, des grottes pour les expéditions
      expect(b.mine, `${seed} mines`).toBeGreaterThan(40);
      expect(b.rocks, `${seed} rochers`).toBeGreaterThan(a.rocks * 0.6);
      expect(b.caves, `${seed} grottes`).toBeGreaterThan(0);
      expect(b.desert, `${seed} désert`).toBe(0);
      expect(b.harbor, `${seed} ports`).toBeGreaterThan(a.harbor * 0.5);
      // un relief bien à elle : loin de celui de l'île de lagon d'avant
      let moved = 0;
      for (let v = 0; v < hi.heights.length; v++) if (Math.abs(hi.heights[v] - old.heights[v]) > 1) moved++;
      expect(moved, `${seed} relief`).toBeGreaterThan(hi.heights.length * 0.25);
      // le pic et son cratère, le lagon, la place du village, la chute d'eau, l'île du portail
      let crater = 0;
      for (let k = 0; k < N * N; k++) if (hi.veg[k] === VEG_VOLCANO) crater++;
      expect(crater, `${seed} cratère`).toBeGreaterThan(0);
      let lagoon = 0;
      for (let v = 0; v < hi.heights.length; v++) if (Math.abs(hi.heights[v] - LAGOON_FLOOR) < 0.08) lagoon++;
      expect(lagoon, `${seed} lagon`).toBeGreaterThan(1500);
      const [sx, sz] = hi.startSpot();
      expect(Math.hypot(sx - N / 2, sz - N / 2), `${seed} village`).toBeLessThan(12);
      expect(hi.giant, `${seed} chute d'eau`).toBeGreaterThanOrEqual(0);
      expect(hi.portal, `${seed} portail`).not.toBeNull();
    }
  });

  it('la version 2 (une nouvelle partie) : l’île plus grande de 15 à 20 %, le reste au rendez-vous', () => {
    expect(HIGH_ISLE).toBe(2);
    for (const seed of SEEDS) {
      const v1 = make(seed, 'lagon', 1), v2 = make(seed, 'lagon', HIGH_ISLE);
      expect(v2.highIsle).toBe(2);
      const a = stats(v1), b = stats(v2);
      for (const k of ['land', 'house'] as const) {
        expect(b[k] / a[k], `${seed} ${k} ${a[k]} → ${b[k]}`).toBeGreaterThan(1.13);
        expect(b[k] / a[k], `${seed} ${k} ${a[k]} → ${b[k]}`).toBeLessThan(1.22);
      }
      expect(b.mine, `${seed} mines`).toBeGreaterThan(40);
      expect(b.caves, `${seed} grottes`).toBeGreaterThan(0);
      expect(b.desert, `${seed} désert`).toBe(0);
      let crater = 0, lagoon = 0;
      for (let k = 0; k < N * N; k++) if (v2.veg[k] === VEG_VOLCANO) crater++;
      for (let v = 0; v < v2.heights.length; v++) if (Math.abs(v2.heights[v] - LAGOON_FLOOR) < 0.08) lagoon++;
      expect(crater, `${seed} cratère`).toBeGreaterThan(0);
      expect(lagoon, `${seed} lagon`).toBeGreaterThan(1500);
      const [sx, sz] = v2.startSpot();
      expect(Math.hypot(sx - N / 2, sz - N / 2), `${seed} village`).toBeLessThan(12);
      expect(v2.giant, `${seed} chute d'eau`).toBeGreaterThanOrEqual(0);
      expect(v2.portal, `${seed} portail`).not.toBeNull();
      // (la mer borde encore la carte : l'île ne touche pas le bord)
      for (let i = 0; i < N; i++) for (const [x, z] of [[i, 0], [i, N - 1], [0, i], [N - 1, i]]) expect(v2.cellAvg(x, z), `${seed} bord`).toBeLessThan(0);
    }
  });

  it('les ports du lagon rejoignent le large', () => {
    for (const seed of SEEDS.slice(0, 3)) {
      const hi = make(seed, 'lagon', HIGH_ISLE);
      let tried = 0, out = 0;
      for (let z = 6; z < N - 6; z += 3) for (let x = 6; x < N - 6; x += 3) {
        if (hi.canPlace('harbor', x, z) !== null) continue;
        tried++;
        if (shipRoute(hi, [x + 1, z + 1], 0, 0).length > 60) out++;
      }
      expect(out / Math.max(1, tried), `${seed}`).toBeGreaterThan(0.6);
    }
  });

  it('la sauvegarde garde l’île haute ; une partie mahina d’avant garde son île de lagon', () => {
    const hi = make(2026, 'lagon', true);
    const d = JSON.parse(JSON.stringify(hi.toJSON()));
    expect(d.highIsle).toBe(1);
    const back = new World();
    back.mapId = 3; back.seed = 2026;
    back.fromJSON(d);
    expect(back.highIsle).toBe(1);
    expect(Array.from(back.heights).every((h, i) => Math.abs(h - hi.heights[i]) < 0.006)).toBe(true);
    // une île de lagon d'avant : pas de champ, le relief de sa sauvegarde, tel quel
    const old = make(2026, 'lagon'), od = JSON.parse(JSON.stringify(old.toJSON()));
    expect(od.highIsle).toBeUndefined();
    const ob = new World();
    ob.mapId = 3; ob.seed = 2026;
    ob.fromJSON(od);
    expect(ob.highIsle).toBe(0);
    expect(Array.from(ob.heights).every((h, i) => Math.abs(h - old.heights[i]) < 0.006)).toBe(true);
    // l'île agrandie se sauve en version 2 ; une île haute d'avant (version 1) se recharge en version 1, son relief tel quel,
    // et le générateur la refait à l'identique (le monde agrandi compare la carte à celle de la graine)
    const v2 = make(2026, 'lagon', HIGH_ISLE), d2 = JSON.parse(JSON.stringify(v2.toJSON()));
    expect(d2.highIsle).toBe(2);
    const b2 = new World();
    b2.mapId = 3; b2.seed = 2026;
    b2.fromJSON(d2);
    expect(b2.highIsle).toBe(2);
    expect(Array.from(b2.heights).every((h, i) => Math.abs(h - v2.heights[i]) < 0.006)).toBe(true);
    const again = make(2026, 'lagon', back.highIsle);
    expect(Array.from(again.heights).every((h, i) => Math.abs(h - hi.heights[i]) < 1e-6)).toBe(true);
  });
});
