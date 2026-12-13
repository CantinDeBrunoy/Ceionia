import { souffle } from './souffle';
import { it, expect, afterAll, afterEach } from 'vitest';
import { World, MOUNTAIN_H, SEA, N, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { mulberry32 } from '../src/core/rng';
import { Expeditions } from '../src/sim/expeditions';
import { Agents } from '../src/sim/agents';
import { ISLE_MISSIONS } from '../src/sim/isleMissions';
import { ExpeditionView } from '../src/render/expeditionView';
import { setTale, SEPTI } from '../src/sim/diplomacy';
import { routePath, openRoute, quayOf, forgetRoutePaths } from '../src/sim/seaRoutes';
import type { Building } from '../src/build/catalog';

/**
 * Retour de l'auteur (12 déc. 2026) : il avait un port au bord d'une grande baie, sa route de commerce vers l'île des Septi
 * marchait (« Le cargo en route vers l'île »), et « Les plants volés aux Septi » échouait cinq fois avec « Aucune route par la
 * mer ne mène à l'île… ». La visite partait d'une côte choisie à part. Elle part maintenant du port, par le trajet du cargo :
 * si le cargo y va, l'équipe aussi. Sans port qui gagne l'île, le bouton est grisé et dit pourquoi
 */

function stubCanvas() {
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' };
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
}

afterAll(() => setMapSize(192));
afterEach(() => { setTale(null); forgetRoutePaths(); });

/** Une partie à l'île des pirates (graine 2026), alliée aux Septi, un village sur l'île principale */
function pirates() {
  setMapSize(384);
  const w = new World();
  w.seed = 2026;
  newWorld(w, CONTINENT, 2026, GEN_ARCH, 'continent', false, false, 'pirates');
  setTale(w);
  w.updateVis();
  const free = (x: number, z: number) => w.cellSlope(x, z) < 0.25 && w.cellAvg(x, z) > 0.4 && w.cellAvg(x, z) < MOUNTAIN_H - 0.4 && !w.occ[w.ci(x, z)] && !w.isWet(x, z) && !w.lake[w.ci(x, z)];
  const main = w.isles!.main;
  let at: [number, number] | null = null;
  for (let z = main.z + 20; z < main.z + main.n - 20 && !at; z += 2) for (let x = main.x + 20; x < main.x + main.n - 20 && !at; x += 2) {
    let ok = true;
    for (let dz = 0; dz < 6 && ok; dz++) for (let dx = 0; dx < 6 && ok; dx++) if (!w.inCells(x + dx, z + dz) || !free(x + dx, z + dz)) ok = false;
    if (ok) at = [x, z];
  }
  for (const [dx, dz] of [[0, 0], [2, 0], [0, 2], [2, 2], [4, 0], [4, 2]]) {
    const k = w.ci(at![0] + dx, at![1] + dz);
    w.veg[k] = 0; w.decor[k] = 0;
    if (w.canPlace('house', at![0] + dx, at![1] + dz) === null) w.place('house', at![0] + dx, at![1] + dz, 0, true, 2, false);
  }
  Object.assign(w.diplo, { met: ['orient', 'asie'], ally: SEPTI, conflict: 'open' });
  return { w, home: at! };
}

/** Le port de notre île le plus proche du village dont le cargo gagne l'île des Septi */
function harborToSepti(w: World, home: [number, number]): Building {
  const main = w.isles!.main, spots: [number, number, number][] = [];
  for (let z = main.z; z < main.z + main.n; z++) for (let x = main.x; x < main.x + main.n; x++) if (w.canPlace('harbor', x, z) === null) spots.push([x, z, Math.hypot(x - home[0], z - home[1])]);
  spots.sort((a, b) => a[2] - b[2]);
  for (const [x, z] of spots) {
    const b = w.place('harbor', x, z, 0, true, 2, false)!;
    if (routePath(w, b, SEPTI)) return b;
    w.removeBuilding(b.id);
  }
  throw new Error('aucun port vers les Septi');
}

const team = (w: World) => {
  const agents = new Agents(w);
  for (let i = 0; i < 20; i++) agents.update(0.1, 10, 2, false, 40, 0);
  const ex = new Expeditions(w, agents, () => 100, mulberry32(7));
  ex.pop = () => 60; ex.missing = () => [];
  return { agents, ex };
};

const SEEDS = ISLE_MISSIONS.filter((m) => m.id === 'isleSeeds' || m.id === 'isleSpy');

it('sans port, ou avec un port sur un lac, la visite par mer ne part pas et dit pourquoi', { timeout: 300000 }, async () => {
  await souffle();
  const { w, home } = pirates(), { ex } = team(w);
  expect(SEEDS.length).toBe(2);
  for (const m of SEEDS) {
    expect(ex.why(m, m.choices[0])).toBe('⚓ Il faut un port qui donne sur le large.');
    expect(ex.start(m, 0, 2)).toBeNull();
  }
  // un port dont l'eau est fermée (toute la mer de notre île changée en lac) : il ne donne pas sur le large
  const b = harborToSepti(w, home);
  for (let k = 0; k < N * N; k++) if (w.inMain(k % N, Math.floor(k / N)) && w.cellAvg(k % N, Math.floor(k / N)) < -0.1) { w.lake[k] = 1; w.lakeLevel[k] = SEA; }
  w.visVersion++;
  forgetRoutePaths();
  expect(routePath(w, b, SEPTI)).toBeNull();
  for (const m of SEEDS) expect(ex.why(m, m.choices[0])).toBe('⚓ Votre port ne donne pas sur le large.');
  // (une équipe relancée après un rechargement n'est pas bloquée : elle part de la côte, comme avant)
  expect(ex.why(SEEDS[0], SEEDS[0].choices[0], true)).toBeNull();
});

it('un port avec sa route de commerce vers les Septi : « Les plants volés » et « Espionner la crique » partent de lui et trouvent leur route', { timeout: 600000 }, async () => {
  stubCanvas();
  await souffle();
  const { w, home } = pirates(), b = harborToSepti(w, home);
  // la route de commerce de l'auteur, ouverte
  expect(openRoute(w, b, SEPTI, 2)).toBeNull();
  const bad: string[] = [];
  for (const m of SEEDS) for (let ci = 0; ci < m.choices.length; ci++) {
    const { agents, ex } = team(w);
    expect(ex.why(m, m.choices[ci])).toBeNull();
    const a = ex.start(m, ci, 2);
    if (!a) { bad.push(`${m.id}/${ci} : refusée`); continue; }
    if (a.port !== b.id) bad.push(`${m.id}/${ci} : ne part pas du port`);
    const q = quayOf(b).at;
    if (Math.hypot(a.dest[0] - q[0], a.dest[1] - q[1]) > 6) bad.push(`${m.id}/${ci} : rassemblement loin du quai`);
    const view = new ExpeditionView(w, agents, ex);
    view.update(0.05);
    const sc = (view as unknown as { shows: Map<number, { scene: { scout: { route: [number, number][] } | null } | null }> }).shows.get(a.id)?.scene;
    if (a.noRoute || !sc?.scout) bad.push(`${m.id}/${ci} : aucune route par la mer`);
    ex.active.length = 0;
  }
  expect(bad.join('\n')).toBe('');
});

it('« Les plants volés » et « Espionner la crique », jouées de bout en bout : l’équipe atteint le repaire et rentre avec son récit', { timeout: 900000 }, async () => {
  stubCanvas();
  await souffle();
  const { w, home } = pirates();
  harborToSepti(w, home);
  const bad: string[] = [];
  for (const m of SEEDS) {
    const { agents, ex } = team(w);
    let told = '';
    ex.onReport = (r) => { told = JSON.stringify(r); };
    const view = new ExpeditionView(w, agents, ex);
    const a = ex.start(m, 0, 2)!;
    let post: [number, number] | null = null, best = Infinity;
    for (let i = 0; i < 12000 && ex.active.includes(a); i++) {
      agents.update(0.1, 10, 2, false, 40, 0); ex.update(0.1); view.update(0.1);
      if (a.wait) ex.decide(a, 0);
      const sc = (view as unknown as { shows: Map<number, { scene: { scout: { post: [number, number] } | null } | null }> }).shows.get(a.id)?.scene;
      if (sc?.scout) post = sc.scout.post;
      if (post && a.phase === 'work') for (const [x, z] of agents.partyPositions(a.party)) best = Math.min(best, Math.hypot(x - post[0], z - post[1]));
    }
    if (a.noRoute) bad.push(`${m.id} : sans route`);
    else if (!post) bad.push(`${m.id} : pas de lieu de visite`);
    else if (best > 1.5 && m.choices[0].visit!.at !== 'offport') bad.push(`${m.id} : l'équipe n'a pas atteint le lieu (${best.toFixed(1)} cases)`);
    if (ex.active.includes(a)) bad.push(`${m.id} : jamais finie (${a.phase})`);
    else if (!told || told.includes('Aucune route')) bad.push(`${m.id} : récit manquant ou d'échec sans route`);
    ex.active.length = 0;
  }
  expect(bad.join('\n')).toBe('');
});
