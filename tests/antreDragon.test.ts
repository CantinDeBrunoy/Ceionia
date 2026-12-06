import { it, expect } from 'vitest';

/**
 * L'antre du dragon (retour de l'auteur, 17 nov. 2026 : le dragon juché sur une crête, la grotte au fond du ravin, la troupe
 * sur le plateau). Sur plusieurs cartes, la gueule de l'antre et le dragon sont au niveau de la troupe.
 */
import { World, N, MOUNTAIN_H, setMapSize, SEA } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { mulberry32 } from '../src/core/rng';
import { MISSIONS } from '../src/sim/missions';
import { Expeditions, ActiveExpedition, reliefAround, LAIR_RELIEF } from '../src/sim/expeditions';
import { Agents } from '../src/sim/agents';
import { ExpeditionView } from '../src/render/expeditionView';

function stubCanvas() {
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' };
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
}
function village(age: number, seed = 2026) {
  setMapSize(192);
  const w = new World();
  newWorld(w, 3, seed);
  w.updateVis();
  const ok = (x: number, z: number) => w.cellSlope(x, z) < 0.2 && !w.veg[w.ci(x, z)] && !w.decor[w.ci(x, z)] && w.canPlace('house', x, z) === null;
  let at: [number, number] | null = null;
  for (let z = 10; z < N - 10 && !at; z++) for (let x = 10; x < N - 10 && !at; x++)
    if (w.cellAvg(x, z) > 0.6 && w.cellAvg(x, z) < MOUNTAIN_H - 0.4 && [-1, 0, 1].every((dz) => [-1, 0, 1].every((dx) => ok(x + dx, z + dz)))) at = [x, z];
  const [x, z] = at!;
  for (const [dx, dz] of [[0, 0], [2, 0], [0, 2], [2, 2], [4, 0], [4, 2]]) if (w.canPlace('house', x + dx, z + dz) === null) w.place('house', x + dx, z + dz, 0, true, age, false);
  const agents = new Agents(w);
  for (let i = 0; i < 20; i++) agents.update(0.1, 10, age, false, 40, 0);
  const ex = new Expeditions(w, agents, () => 100, mulberry32(age + 1));
  ex.pop = () => 60; ex.missing = () => [];
  w.isles = { main: { x: 0, z: 0, n: N }, rivals: [], small: [] };
  w.diplo.met = ['orient', 'asie']; w.diplo.ally = 'orient'; w.diplo.path = 'peace';
  return { w, agents, ex, view: new ExpeditionView(w, agents, ex) };
}


it('l’antre du dragon, la bête et la troupe sont sur le même replat', { timeout: 900000 }, () => {
  stubCanvas();
  const bad: string[] = [];
  for (const seed of [2026, 11, 3, 4, 9]) {
    const v = village(2, seed), w = v.w, m = MISSIONS.find((x) => x.id === 'dragon')!;
    m.choices.forEach((_, ci) => {
      for (const g of v.agents.agents) g.rest = 0;
      w.exp.done = w.exp.done.filter((id) => id !== m.id);
      const a = v.ex.start(m, ci, 2);
      if (!a) return;
      let d: { mouth: [number, number]; home: [number, number] } | null = null;
      for (let i = 0; i < 40000 && v.ex.active.includes(a) && !d; i++) {
        v.agents.update(0.05, 10, 2, false, 40, 0); v.ex.update(0.05); if (a.wait) v.ex.decide(a, 0); v.view.update(0.05);
        d = (v.view as unknown as { shows: Map<number, { scene: { dragon: typeof d } | null }> }).shows.get(a.id)?.scene?.dragon ?? null;
      }
      expect(d, `graine ${seed}, choix ${ci}`).not.toBeNull();
      const hT = w.hAt(a.dest[0], a.dest[1]), hM = w.hAt(d!.mouth[0], d!.mouth[1]), hH = w.hAt(d!.home[0], d!.home[1]);
      if (Math.abs(hM - hT) > 0.4 || Math.abs(hH - hT) > 0.4) bad.push(`graine ${seed}, choix ${ci} : troupe ${hT.toFixed(2)}, gueule ${hM.toFixed(2)}, dragon ${hH.toFixed(2)}`);
      v.ex.active.splice(v.ex.active.indexOf(a), 1);
    });
  }
  expect(bad.join('\n')).toBe('');
});

/** Fait tourner l'expédition jusqu'au combat, troupe en place ; rend le dragon de la scène (ou null) */
function untilFight(v: ReturnType<typeof village>, a: ActiveExpedition) {
  type Lair = { mouth: [number, number]; home: [number, number]; act: string };
  let d: Lair | null = null;
  for (let i = 0; i < 40000 && v.ex.active.includes(a); i++) {
    v.agents.update(0.05, 10, 2, false, 40, 0); v.ex.update(0.05); if (a.wait) v.ex.decide(a, 0); v.view.update(0.05);
    d = (v.view as unknown as { shows: Map<number, { scene: { dragon: Lair | null } | null }> }).shows.get(a.id)?.scene?.dragon ?? null;
    if (d && a.phase === 'work' && a.t > a.c.work * 0.4) break;
  }
  return d;
}

/**
 * La grotte à flanc de volcan (retour de l'auteur, 6 déc. 2026 : la grotte au pied du volcan, le dragon et l'équipe passaient à
 * moitié dans la montagne). On dresse une pente raide autour de la grotte choisie : l'équipe descend sur le replat le plus
 * proche, et la gueule, le dragon et chaque membre de la troupe restent au niveau de l'équipe.
 */
it('au pied d’une pente raide, le dragon et la troupe se battent sur le replat devant la grotte', { timeout: 900000 }, () => {
  stubCanvas();
  const v = village(2), w = v.w, m = MISSIONS.find((x) => x.id === 'dragon')!;
  // la grotte que visera l'équipe
  const find = (v.ex as unknown as { findDest: (k: string, b: [number, number]) => [number, number] | null }).findDest.bind(v.ex);
  const [dx, dz] = find('cave', v.ex.base()!)!, e = w.outpostEntrance(Math.floor(dx), Math.floor(dz), 1);
  expect(e).toBeGreaterThanOrEqual(0);
  // une prairie plate autour de la grotte, et un cône de volcan derrière elle : la grotte et la case de l'équipe sont sur son
  // flanc (0,8 de pente par case), comme dans la partie de l'auteur
  const ex = (e % N) + 0.5, ez = Math.floor(e / N) + 0.5, l = Math.hypot(ex - dx, ez - dz) || 1;
  const px = ex + ((ex - dx) / l) * 3, pz = ez + ((ez - dz) / l) * 3;
  for (let z = 0; z <= N; z++) for (let x = 0; x <= N; x++) {
    const i = w.vi(x, z), t = Math.min(1, Math.max(0, (13 - Math.hypot(x - ex, z - ez)) / 3));
    w.heights[i] = w.heights[i] * (1 - t) + 1 * t + Math.max(0, 5 - Math.hypot(x - px, z - pz) * 0.8);
  }
  w.updateVis();
  expect(reliefAround(w, dx, dz)).toBeGreaterThan(LAIR_RELIEF * 2);
  const a = v.ex.start(m, 0, 2)!;
  expect(a).not.toBeNull();
  expect(reliefAround(w, a.dest[0], a.dest[1])).toBeLessThanOrEqual(LAIR_RELIEF);
  // pas trop loin de la grotte : on la voit derrière l'antre
  expect(Math.hypot(a.dest[0] - ex, a.dest[1] - ez)).toBeLessThan(10);
  const d = untilFight(v, a);
  expect(d).not.toBeNull();
  const hT = w.hAt(a.dest[0], a.dest[1]), off: string[] = [];
  const check = (what: string, x: number, z: number) => { const h = w.hAt(x, z); if (Math.abs(h - hT) > LAIR_RELIEF) off.push(`${what} : ${h.toFixed(2)} (équipe ${hT.toFixed(2)})`); };
  check('gueule', d!.mouth[0], d!.mouth[1]);
  check('dragon', d!.home[0], d!.home[1]);
  v.agents.partyPositions(a.party).forEach(([x, z], i) => check(`membre ${i}`, x, z));
  expect(off.join('\n')).toBe('');
  // l'antre tourne le dos au volcan : sa gueule est du côté de la pente, la troupe du côté de la plaine
  const [tx, tz] = a.dest;
  expect((d!.mouth[0] - tx) * (px - tx) + (d!.mouth[1] - tz) * (pz - tz)).toBeGreaterThan(0);
});
