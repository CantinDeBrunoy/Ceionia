import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize, SEA_FLOOR } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN } from '../src/world/continent';
import { ARCH_N, MAIN_N, archLayout } from '../src/world/archipelago';
import { expandWorld, repairSea } from '../src/world/expand';
import { LAGOON_FLOOR } from '../src/world/lagoon';

/**
 * La mer autour de l'île agrandie (retour de l'auteur du 12 déc. 2026) : sur la vue d'ensemble, un carré d'eau d'une autre
 * teinte entourait l'île de départ (la pleine mer du cadre restait au fond du continent, -1,2, celle de l'archipel est à -1),
 * et le lagon turquoise des Mahina s'arrêtait net au bord de ce carré
 */
const SEED = 7, S0 = MAIN_N + 1, S = ARCH_N + 1;
function partie(carte: 'lagon' | 'continent') {
  setMapSize(MAIN_N);
  const w = new World();
  w.seed = SEED;
  newWorld(w, CONTINENT, SEED, GEN, carte, carte === 'continent', carte === 'lagon');
  const old = JSON.parse(JSON.stringify(w.toJSON()));
  if (carte === 'lagon') old.civ = 'polynesiens';
  return { w, old, f: archLayout(SEED, ARCH_N, carte === 'lagon' ? 'pirates' : undefined).main };
}
/** les sommets de pleine mer du cadre, loin de toute terre (6 sommets alentour sous -0,98 sur l'ancienne carte) */
function farSea(old: any) {
  const out: [number, number][] = [];
  // (hors des 12 cases du bord, où la mer se fond dans celle de la carte neuve, ses hauts-fonds compris)
  for (let z = 12; z <= MAIN_N - 12; z += 2)
    for (let x = 12; x <= MAIN_N - 12; x += 2) {
      let ok = true;
      for (let dz = -6; dz <= 6 && ok; dz += 2) for (let dx = -6; dx <= 6 && ok; dx += 2) {
        const a = x + dx, b = z + dz;
        if (a >= 0 && b >= 0 && a <= MAIN_N && b <= MAIN_N && old.heights[b * S0 + a] / 100 > -0.98) ok = false;
      }
      if (ok) out.push([x, z]);
    }
  return out;
}

describe('la mer de l’île agrandie rejoint celle de l’archipel', () => {
  afterAll(() => setMapSize(192));

  it.each(['continent', 'lagon'] as const)('carte %s : la pleine mer du cadre est au fond du large, comme autour', (carte) => {
    const { old, f } = partie(carte);
    const far = farSea(old);
    expect(far.length).toBeGreaterThan(30);
    const d = expandWorld(old, CONTINENT, SEED);
    expect(d.seaLevel).toBe(1);
    for (const [x, z] of far) expect(Math.abs(d.heights[(z + f.z) * S + x + f.x] / 100 - SEA_FLOOR)).toBeLessThan(0.05);
    // la terre n'a pas bougé d'un centième
    for (let z = 0; z <= MAIN_N; z++) for (let x = 0; x <= MAIN_N; x++) if (old.heights[z * S0 + x] >= 0) expect(d.heights[(z + f.z) * S + x + f.x]).toBe(old.heights[z * S0 + x]);
    // la sauvegarde agrandie garde sa marque
    const e = new World();
    e.seed = SEED;
    e.fromJSON(JSON.parse(JSON.stringify(d)));
    expect(e.seaLevel).toBe(1);
    expect((e.toJSON() as any).seaLevel).toBe(1);
  }, 60000);

  it('l’île de lagon : le lagon passe le bord de l’ancienne carte, sans s’y arrêter en ligne droite', () => {
    const { old, f } = partie('lagon');
    const d = expandWorld(old, CONTINENT, SEED);
    // hors de l'ancienne carte, à 1 à 6 cases du bord : du lagon (avant, rien que la mer du large, à -1), sur plusieurs côtés
    const lag = (v: number) => v / 100 > LAGOON_FLOOR - 0.12 && v < 0;
    const sides = [0, 0, 0, 0];
    for (let z = f.z - 6; z <= f.z + MAIN_N + 6; z++)
      for (let x = f.x - 6; x <= f.x + MAIN_N + 6; x++) {
        const out = Math.max(f.x - x, x - f.x - MAIN_N, f.z - z, z - f.z - MAIN_N);
        if (out < 1 || !lag(d.heights[z * S + x])) continue;
        sides[x < f.x ? 0 : x > f.x + MAIN_N ? 1 : z < f.z ? 2 : 3]++;
      }
    expect(sides.reduce((a, b) => a + b, 0)).toBeGreaterThan(100);
    expect(sides.filter((n) => n > 10).length).toBeGreaterThanOrEqual(2);
  }, 60000);

  it('une partie agrandie avant le 12 déc. 2026 est réparée une fois au chargement (`repairSea`)', () => {
    const { old, f } = partie('lagon');
    const d = expandWorld(old, CONTINENT, SEED);
    // l'ancien agrandissement : la pleine mer du cadre au fond du continent (-1,2), pas de marque
    const before = { ...d, heights: d.heights.slice() };
    delete before.seaLevel;
    const far = farSea(old);
    for (const [x, z] of far) before.heights[(z + f.z) * S + x + f.x] = -120;
    const r = repairSea(before, SEED);
    expect(r.seaLevel).toBe(1);
    for (const [x, z] of far) expect(Math.abs(r.heights[(z + f.z) * S + x + f.x] / 100 - SEA_FLOOR)).toBeLessThan(0.05);
    for (let v = 0; v < S * S; v++) if (before.heights[v] >= 0) expect(r.heights[v]).toBe(before.heights[v]);
    // une fois marquée, plus rien à faire
    expect(repairSea(r, SEED)).toBe(r);
  }, 60000);
});
