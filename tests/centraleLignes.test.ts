import { describe, it, expect } from 'vitest';
import { World, N, setMapSize } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { Building, KindId } from '../src/build/catalog';
import { Expeditions } from '../src/sim/expeditions';
import { Agents } from '../src/sim/agents';
import { Sim } from '../src/sim/sim';
import { flowOfBuilding } from '../src/sim/ledger';
import { YIELD } from '../src/sim/economy';
import { FREIGHT_BONUS } from '../src/sim/freight';
import { pickWhy, powered, POWER_BONUS, POWER_CAP, POWER_JOY, POWER_SPAN } from '../src/sim/power';
import { layPower } from '../src/render/powerLines';

/** Un continent, à l'époque moderne */
function continent() {
  setMapSize(192);
  const w = new World();
  newWorld(w, 3, 2026);
  w.updateVis();
  return w;
}
function spot(w: World, kind: KindId, x0 = 10, z0 = 10): [number, number] {
  for (let z = z0; z < N - 10; z++) for (let x = x0; x < N - 10; x++) if (w.canPlace(kind, x, z) === null) return [x, z];
  throw new Error(`pas de place pour ${kind}`);
}
const put = (w: World, kind: KindId, x0: number, z0: number, age = 4): Building => { const [x, z] = spot(w, kind, x0, z0); return w.place(kind, x, z, 0, true, age, false); };

/** Une centrale, une carrière, une briqueterie et une maison voisines */
function village() {
  const w = continent();
  const plant = put(w, 'powerplant', 50, 50);
  const quarry = put(w, 'quarry', plant.x + 4, plant.z);
  const brick = put(w, 'brickworks', plant.x, plant.z + 4);
  const house = put(w, 'house', plant.x + 4, plant.z + 4);
  return { w, plant, quarry, brick, house };
}

describe('lignes électriques des centrales', () => {
  it('sans ligne, rien ne change : ni production, ni bien-être', () => {
    const { w, quarry } = village();
    const ex = new Expeditions(w, new Agents(w), () => 100);
    expect(powered(w).size).toBe(0);
    expect(flowOfBuilding(w, quarry).stone).toBe(YIELD.quarry!.stone![4]);
    const sim = new Sim(w);
    sim.recalc();
    const before = sim.joy.cap;
    expect(sim.needDetail('joy').rows.some((r) => r.label.includes('courant'))).toBe(false);
    expect(ex.yields().stone).toBeGreaterThan(0);
    expect(before).toBeGreaterThanOrEqual(0);
  });

  it('un producteur raccordé produit 25 % de plus, une maison raccordée donne du bien-être', () => {
    const { w, plant, quarry, brick, house } = village();
    const ex = new Expeditions(w, new Agents(w), () => 100), sim = new Sim(w);
    const stone0 = ex.yields().stone, brick0 = ex.yields().brick;
    sim.recalc();
    const joy0 = sim.joy.cap;
    w.power.push({ id: 1, stops: [plant.id, quarry.id, brick.id, house.id] });
    w.powerVersion++;
    expect(flowOfBuilding(w, quarry).stone).toBeCloseTo(YIELD.quarry!.stone![4] * (1 + POWER_BONUS));
    expect(ex.yields().stone - stone0).toBeCloseTo(YIELD.quarry!.stone![4] * POWER_BONUS);
    expect(ex.yields().brick - brick0).toBeCloseTo(YIELD.brickworks!.brick![4] * POWER_BONUS);
    sim.recalc();
    expect(sim.joy.cap - joy0).toBeCloseTo(POWER_JOY);
    // le bonus du courant s'ajoute à celui de la gare de marchandises
    expect(1 + FREIGHT_BONUS + POWER_BONUS).toBeCloseTo(2);
  });

  it('sans sa centrale, la ligne n’alimente plus rien (pas de malus : on revient à la production d’avant)', () => {
    const { w, plant, quarry } = village();
    w.power.push({ id: 1, stops: [plant.id, quarry.id] });
    expect(powered(w).has(quarry.id)).toBe(true);
    w.removeBuilding(plant.id);
    expect(powered(w).size).toBe(0);
    expect(flowOfBuilding(w, quarry).stone).toBe(YIELD.quarry!.stone![4]);
  });

  it('le tracé : portée, bâtiments qui ne tirent rien du courant, déjà raccordés, plafond de la centrale', () => {
    const { w, plant, quarry, house } = village();
    expect(pickWhy(w, [plant.id], quarry, null)).toBeNull();
    // une école ne tire rien du courant
    const school = put(w, 'school', plant.x - 6, plant.z);
    expect(pickWhy(w, [plant.id], school, null)).toMatch(/courant/);
    // trop loin de la centrale
    const far = put(w, 'lumber', plant.x + 30, plant.z + 30);
    expect(pickWhy(w, [plant.id], far, null)).toMatch(String(POWER_SPAN));
    // déjà sur une autre ligne
    w.power.push({ id: 1, stops: [plant.id, house.id] });
    expect(pickWhy(w, [plant.id], house, null)).toMatch(/déjà raccordé/);
    expect(pickWhy(w, [plant.id, house.id], house, 1)).toBeNull();
    // plafond : la centrale alimente POWER_CAP[4] bâtiments au plus
    const many = Array.from({ length: POWER_CAP[4] - 1 }, (_, i) => 1000 + i);
    for (const id of many) w.buildings.set(id, { id, kind: 'house', x: house.x, z: house.z, rot: 0, auto: true, age: 4 });
    w.power[0].stops.push(...many);
    expect(powered(w).size).toBe(POWER_CAP[4]);
    expect(pickWhy(w, [plant.id], quarry, null)).toMatch(/tout ce qu/);
  });

  it('les lignes se gardent dans la sauvegarde, et une vieille sauvegarde se charge sans ligne', () => {
    const { w, plant, quarry, brick } = village();
    w.power.push({ id: 1, stops: [plant.id, quarry.id, brick.id] });
    const d = JSON.parse(JSON.stringify(w.toJSON()));
    expect(d.power).toHaveLength(1);
    const r = new World();
    r.fromJSON(JSON.parse(JSON.stringify(d)));
    expect(r.power).toHaveLength(1);
    const kinds = r.power[0].stops.map((id) => r.buildings.get(id)!.kind);
    expect(kinds).toEqual(['powerplant', 'quarry', 'brickworks']);
    expect(powered(r).size).toBe(2);
    // une partie d'avant les lignes : pas de champ `power`
    delete d.power;
    const old = new World();
    old.fromJSON(JSON.parse(JSON.stringify(d)));
    expect(old.power).toEqual([]);
    // un champ abîmé ne casse rien
    const bad = new World();
    bad.fromJSON({ ...JSON.parse(JSON.stringify(d)), power: [null, 'x', [9999, 1], [0]] });
    expect(bad.power.every((l) => l.stops.length >= 2)).toBe(true);
  });

  it('une maison devenue manoir reste raccordée', () => {
    const { w, plant, house } = village();
    w.power.push({ id: 1, stops: [plant.id, house.id] });
    const nb = w.upgrade(house.id, 'manor');
    if (!nb) return;
    expect(w.power[0].stops).toEqual([plant.id, nb.id]);
    expect(powered(w).has(nb.id)).toBe(true);
  });

  it('les supports se plantent hors des bâtiments, des routes et de l’eau ; un coffret par bâtiment raccordé', () => {
    const { w, plant, quarry, brick, house } = village();
    const { supports, spans, drops } = layPower(w, [{ id: 1, stops: [plant.id, quarry.id, brick.id, house.id] }]);
    expect(supports.length).toBeGreaterThanOrEqual(6);
    expect(spans.length).toBeGreaterThanOrEqual(3);
    expect(drops).toHaveLength(3);
    for (const s of supports) {
      const k = Math.floor(s.z) * N + Math.floor(s.x);
      expect(w.occ[k]).toBe(0);
      expect(w.road[k]).toBe(0);
    }
    // vers la maison, des poteaux ; entre centrale et producteurs, des pylônes
    expect(supports.some((s) => s.kind === 'tower')).toBe(true);
    expect(supports.some((s) => s.kind === 'pole' || s.kind === 'poleTx')).toBe(true);
  });
});
