import { describe, it, expect, afterAll } from 'vitest';
import { World, N, setMapSize, BIOME_TROPICAL } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN, GEN_ARCH } from '../src/world/continent';
import { ARCH_N, MAIN_N, archLayout } from '../src/world/archipelago';

/**
 * Pas de tropiques sur l'île d'une nouvelle partie européenne (`World.noTropic`, `docs/vegetation-biomes.md`) : le pendant de
 * l'île mahina, sans tempéré. Le tropical ne vient que du pinceau, et une partie d'avant garde exactement son terrain
 */
const SEED = 11;

function made(noTropic: boolean, n = MAIN_N, gen = GEN) {
  setMapSize(n);
  const w = new World();
  w.seed = SEED;
  newWorld(w, CONTINENT, SEED, gen, 'continent', noTropic);
  return w;
}
/** les cases tropicales de terre dans le cadre de l'île principale */
const tropicsIn = (w: World, main = true) => {
  let n = 0;
  for (let k = 0; k < N * N; k++) {
    const x = k % N, z = Math.floor(k / N);
    if (w.biome[k] === BIOME_TROPICAL && !w.isWaterCell(x, z) && w.inMain(x, z) === main) n++;
  }
  return n;
};
/** la partie telle que le jeu la recharge (`main.ts` : la carte et la graine, puis la sauvegarde) */
const reload = (w: World) => {
  const r = new World();
  r.mapId = w.mapId; r.seed = w.seed;
  r.fromJSON(JSON.parse(JSON.stringify(w.toJSON())));
  r.computeBiomes();
  return r;
};

describe('l’île européenne sans tropiques', () => {
  afterAll(() => setMapSize(192));

  it('une partie d’avant (sans le champ) garde ses tropiques, et le même terrain une fois rechargée', () => {
    const w = made(false);
    expect(tropicsIn(w)).toBeGreaterThan(500);
    expect(w.toJSON()).not.toHaveProperty('noTropic');
    // (la sauvegarde arrondit le relief au centième : on compare deux chargements, comme d'une session à l'autre)
    const r = reload(w), r2 = reload(r);
    expect(r.noTropic).toBe(false);
    expect(tropicsIn(r)).toBeGreaterThan(500);
    expect(Array.from(r2.biome)).toEqual(Array.from(r.biome));
    expect(Array.from(r2.veg)).toEqual(Array.from(r.veg));
  });

  it('une nouvelle partie européenne n’a plus de tropiques sur son île, aussi une fois rechargée', () => {
    const w = made(true);
    expect(tropicsIn(w)).toBe(0);
    expect(w.toJSON()).toHaveProperty('noTropic', 1);
    const r = reload(w), r2 = reload(r);
    expect(r.noTropic).toBe(true);
    expect(tropicsIn(r)).toBe(0);
    expect(Array.from(r2.biome)).toEqual(Array.from(r.biome));
  });

  it('le pinceau des biomes y met encore des tropiques (le terraformage)', () => {
    const w = made(true);
    let k = 0;
    while (w.isWaterCell(k % N, Math.floor(k / N)) || !w.playable(k % N, Math.floor(k / N))) k++;
    expect(w.paintBiome(k % N, Math.floor(k / N), BIOME_TROPICAL)).toBe(true);
    w.computeBiomes();
    expect(w.biome[k]).toBe(BIOME_TROPICAL);
    expect(reload(w).biome[k]).toBe(BIOME_TROPICAL);
  });

  it('sur l’archipel, seule l’île principale change : les autres îles gardent leur climat', () => {
    const a = made(false, ARCH_N, GEN_ARCH), b = made(true, ARCH_N, GEN_ARCH);
    expect(archLayout(SEED, ARCH_N).main).toBeTruthy();
    expect(tropicsIn(b)).toBe(0);
    expect(tropicsIn(b, false)).toBe(tropicsIn(a, false));
  });
});
