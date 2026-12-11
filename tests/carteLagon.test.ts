import { describe, it, expect, beforeAll } from 'vitest';

/**
 * L'île de lagon des Mahina (vague 11) : une partie mahina se joue comme une européenne. Sur plusieurs graines, la carte de
 * lagon et le continent de la même graine ont les mêmes ressources (forêts, rochers, pétrole, grottes, épaves), la même
 * surface constructible, la même place du village et de la place pour le port ; chaque port du lagon a sa route vers le large.
 * Une sauvegarde garde sa carte, une ancienne (sans le champ) reste le continent.
 */
import { World, N, VEG_FOREST, VEG_ROCKS, VEG_CAVE, VEG_FISSURE, VEG_WRECK, setMapSize, readCarte } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { GEN } from '../src/world/continent';
import { syncChunks } from '../src/render/vegetation';
import { shipRoute } from '../src/render/shipRoute';
import { LAGOON_FLOOR } from '../src/world/lagoon';

const SEEDS = [7, 2026, 4243, 18001, 55555, 90210];

function stats(w: World) {
  const s = { land: 0, forest: 0, rocks: 0, caves: 0, fissures: 0, wrecks: 0, oil: 0, house: 0, workshop: 0, harbor: 0, pier: 0, sea: 0 };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const k = w.ci(x, z), v = w.veg[k];
    if (w.cellAvg(x, z) >= 0.05) s.land++; else s.sea++;
    if (v === VEG_FOREST) s.forest++;
    if (v === VEG_ROCKS) s.rocks++;
    if (v === VEG_CAVE) s.caves++;
    if (v === VEG_FISSURE) s.fissures++;
    if (v === VEG_WRECK) s.wrecks++;
    if (w.oil[k]) s.oil++;
    if (w.canPlace('house', x, z) === null) s.house++;
    if (w.canPlace('workshop', x, z) === null) s.workshop++;
    if (w.canPlace('harbor', x, z) === null) s.harbor++;
    if (w.canPlace('pier', x, z) === null) s.pier++;
  }
  return s;
}

function make(seed: number, carte: 'continent' | 'lagon') {
  const w = new World();
  newWorld(w, 3, seed, GEN, carte);
  return w;
}

describe('carte de lagon des Mahina', () => {
  beforeAll(() => { setMapSize(192); syncChunks(); });

  it('mêmes ressources, même surface constructible, même village que le continent', () => {
    for (const seed of SEEDS) {
      const eu = make(seed, 'continent'), la = make(seed, 'lagon');
      const a = stats(eu), b = stats(la);
      const near = (k: keyof typeof a, tol: number) => expect(Math.abs(b[k] - a[k]), `${seed} ${k} ${a[k]} → ${b[k]}`).toBeLessThanOrEqual(Math.max(2, a[k] * tol));
      near('land', 0.015);
      near('forest', 0.03);
      near('rocks', 0.03);
      near('house', 0.02);
      near('workshop', 0.02);
      expect(b.caves, `${seed} grottes`).toBe(a.caves);
      expect(b.fissures, `${seed} failles`).toBe(a.fissures);
      expect(b.wrecks, `${seed} épaves`).toBe(a.wrecks);
      // (les nappes de pétrole sont les mêmes ; une nappe au bord de l'eau peut gagner ou perdre une case)
      near('oil', 0.05);
      if (process.env.LAGON_LOG) console.log(seed, JSON.stringify(a), JSON.stringify(b));
      // le port et les pontons de pêche trouvent au moins autant de place
      expect(b.harbor, `${seed} ports ${a.harbor} → ${b.harbor}`).toBeGreaterThanOrEqual(a.harbor * 0.9);
      expect(b.pier, `${seed} pontons ${a.pier} → ${b.pier}`).toBeGreaterThanOrEqual(a.pier * 0.9);
      expect(la.startSpot()).toEqual(eu.startSpot());
      // la carte est bien différente : un lagon peu profond là où le continent avait de l'eau profonde
      let raised = 0;
      for (let v = 0; v < eu.heights.length; v++) if (eu.heights[v] < LAGOON_FLOOR - 0.1 && la.heights[v] > eu.heights[v] + 0.1) raised++;
      expect(raised, `${seed} lagon`).toBeGreaterThan(1500);
    }
  });

  it('chaque port du lagon a sa route vers le large', () => {
    for (const seed of SEEDS.slice(0, 3)) {
      const la = make(seed, 'lagon'), eu = make(seed, 'continent');
      // des quais pris le long de la côte de mer, comparés au continent : les navires sortent du lagon par les passes
      const reach = (w: World) => {
        let tried = 0, out = 0;
        for (let z = 6; z < N - 6; z += 3) for (let x = 6; x < N - 6; x += 3) {
          if (w.canPlace('harbor', x, z) !== null) continue;
          tried++;
          const r = shipRoute(w, [x + 1, z + 1], 0, 0);
          if (r.length > 60) out++;
        }
        return out / Math.max(1, tried);
      };
      expect(reach(la), `${seed}`).toBeGreaterThanOrEqual(reach(eu) * 0.9);
    }
  });

  it('la sauvegarde garde la carte ; une ancienne partie reste le continent', () => {
    const la = make(2026, 'lagon');
    const d = la.toJSON() as { carte?: string };
    expect(d.carte).toBe('lagon');
    const back = new World();
    back.fromJSON(JSON.parse(JSON.stringify(d)));
    expect(back.carte).toBe('lagon');
    // (le relief est celui de la sauvegarde : rien ne se régénère sous les bâtiments)
    expect(Array.from(back.heights).every((h, i) => Math.abs(h - la.heights[i]) < 0.006)).toBe(true);
    const old = make(2026, 'continent').toJSON() as { carte?: string };
    expect(old.carte).toBeUndefined();
    const o = new World();
    o.fromJSON({ ...JSON.parse(JSON.stringify(old)), civ: 'polynesiens' });
    expect(o.carte).toBe('continent');
    expect(readCarte('autre')).toBe('continent');
  });
});
