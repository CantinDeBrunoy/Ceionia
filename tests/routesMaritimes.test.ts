import { describe, it, expect, afterAll } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N } from '../src/world/archipelago';
import { facingRoadRot } from '../src/build/placement';
import type { Building } from '../src/build/catalog';
import { mulberry32 } from '../src/core/rng';
import { MISSIONS } from '../src/sim/missions';
import { Expeditions } from '../src/sim/expeditions';
import { Agents } from '../src/sim/agents';
import {
  cargoOf, closeRoute, destOpen, lightRoute, unlightRoute, litPath, openRoute, readRoutes, routeDests, routePath, routeWhy, stepRoutes, tripSeconds,
  expeditionDest, forgetRoutePaths, CARGO_ALLY, CARGO_ISLE, LIT_RISK, REF_LEN, type Cargo,
} from '../src/sim/seaRoutes';

/**
 * Les routes de la mer (docs/routes-maritimes.md) : la route de commerce d'un port, la route éclairée d'un phare. Que du
 * bonus : sans route, rien ne change ; une route fermée en cours de retour livre sa cargaison ; une vieille sauvegarde se
 * charge sans route
 */

afterAll(() => setMapSize(192));

let cached: World | null = null;
/** L'archipel de la graine 11 (carte de 384), l'allié choisi : les Sablais */
function archipel() {
  if (!cached) {
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = 11;
    newWorld(w, CONTINENT, 11, GEN_ARCH);
    w.updateVis();
    cached = w;
  }
  const w = cached;
  setMapSize(ARCH_N);
  Object.assign(w.diplo, { met: ['orient', 'asie'], ally: 'orient', path: null, conflict: 'open', post: false });
  w.diplo.saga.truce = false;
  w.diplo.camp.held = [];
  w.routes = []; w.lit = [];
  for (const r of ['wood', 'stone', 'ore', 'brick', 'fuel', 'gold'] as const) w[r] = 0;
  return w;
}

/** Un port sur la côte de l'île principale, d'où le cargo gagne l'île alliée (et un phare près de lui) */
function harbor(w: World): Building {
  const f = w.isles!.main;
  for (const b of w.buildings.values()) if (b.kind === 'harbor' && routePath(w, b, 'orient')) return b;
  for (let z = f.z + 10; z < f.z + f.n - 10; z += 4) for (let x = f.x + 10; x < f.x + f.n - 10; x += 4) {
    if (w.canPlace('harbor', x, z) !== null) continue;
    const b = w.place('harbor', x, z, facingRoadRot(w, 'harbor', x, z, 0), true, 2, false);
    if (routePath(w, b, 'orient') && routePath(w, b, 'asie')) return b;
    w.removeBuilding(b.id);
  }
  throw new Error('pas de port');
}
function tower(w: World, near: Building): Building {
  for (const b of w.buildings.values()) if (b.kind === 'lighthouse') return b;
  for (let d = 3; d < 30; d++) for (const [dx, dz] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]]) {
    const x = near.x + dx, z = near.z + dz;
    if (w.canPlace('lighthouse', x, z) !== null) continue;
    const b = w.place('lighthouse', x, z, 0, true, 2, false);
    if (litPath(w, b, 'orient')) return b;
    w.removeBuilding(b.id);
  }
  throw new Error('pas de phare');
}
const total = (w: World) => w.wood + w.stone + w.ore + w.brick + w.fuel + w.gold;

describe('les gains d’une route', () => {
  it('chez l’allié, de l’or seulement (le comptoir ne livre jamais d’or) ; selon l’âge et la distance', () => {
    expect(cargoOf('orient', 'orient', 2, REF_LEN)).toEqual({ gold: CARGO_ALLY.gold![0] });
    expect(cargoOf('orient', 'orient', 5, REF_LEN)).toEqual({ gold: CARGO_ALLY.gold![3] });
    // (deux fois plus loin : deux fois plus ; au-delà, plafonné ; tout près, au moins 60 %)
    expect(cargoOf('orient', 'orient', 3, REF_LEN * 2).gold).toBe(CARGO_ALLY.gold![1] * 2);
    expect(cargoOf('orient', 'orient', 3, REF_LEN * 5).gold).toBe(CARGO_ALLY.gold![1] * 2);
    expect(cargoOf('orient', 'orient', 3, 10).gold).toBe(Math.round(CARGO_ALLY.gold![1] * 0.6));
    // chez le rival : sa spécialité et un peu d'or ; les Sablais, du minerai (et du carburant au Moderne)
    const rival = cargoOf('orient', 'asie', 4, REF_LEN);
    expect(rival.ore).toBeGreaterThan(0); expect(rival.fuel).toBeGreaterThan(0); expect(rival.gold).toBeGreaterThan(0);
    expect(cargoOf('orient', 'asie', 2, REF_LEN).fuel).toBeUndefined();
    expect(cargoOf('asie', 'orient', 3, REF_LEN)).toMatchObject({ wood: 14, brick: 6 });
    // une petite île : du bois et de la pierre
    expect(cargoOf('i0', 'orient', 2, REF_LEN)).toEqual({ wood: CARGO_ISLE.wood![0], stone: CARGO_ISLE.stone![0] });
    // aux grandes vitesses, au rythme de l'économie (`ecoPace`)
    expect(cargoOf('i0', 'orient', 2, REF_LEN, 0.5)).toEqual({ wood: CARGO_ISLE.wood![0] / 2, stone: CARGO_ISLE.stone![0] / 2 });
  });

  it('les îles ouvertes : l’allié et les petites îles ; le rival après ses émissaires, la trêve, la paix ou son port pris', () => {
    const w = archipel();
    expect(routeDests(w)).toEqual(['orient', 'asie', ...w.isles!.small.map((_, i) => `i${i}`)]);
    expect(destOpen(w, 'orient')).toBe(true);
    expect(destOpen(w, 'i0')).toBe(true);
    expect(destOpen(w, 'asie')).toBe(false);
    w.diplo.post = true; expect(destOpen(w, 'asie')).toBe(true); w.diplo.post = false;
    w.diplo.saga.truce = true; expect(destOpen(w, 'asie')).toBe(true); w.diplo.saga.truce = false;
    w.diplo.camp.held = ['plage', 'port']; expect(destOpen(w, 'asie')).toBe(true); w.diplo.camp.held = [];
    w.diplo.conflict = 'won'; expect(destOpen(w, 'asie')).toBe(true); w.diplo.conflict = 'open';
    // sans allié, ni l'une ni l'autre des villes
    w.diplo.ally = null;
    expect(destOpen(w, 'orient')).toBe(false);
    expect(routeDests(w).length).toBe(w.isles!.small.length);
  });
});

describe('la route de commerce d’un port', { timeout: 300000 }, () => {
  it('le cargo fait l’aller et le retour, et rapporte sa cargaison au quai', () => {
    forgetRoutePaths();
    const w = archipel(), b = harbor(w), p = routePath(w, b, 'orient')!;
    expect(p.len).toBeGreaterThan(40);
    // (avant le Médiéval, non)
    expect(routeWhy(w, b, 'orient', 1)).toMatch(/Médiéval/);
    expect(openRoute(w, b, 'orient', 2)).toBeNull();
    expect(w.routes).toEqual([{ port: b.id, dest: 'orient', leg: 'load', s: 0 }]);
    const want = cargoOf('orient', 'orient', 2, p.len), trip = tripSeconds(p.len, 2, false);
    let t = 0, legs = new Set<string>(), got: Cargo | null = null;
    for (; t < trip * 2 && !got; t += 0.5) {
      const d = stepRoutes(w, 0.5, 2);
      legs.add(w.routes[0].leg);
      if (d.length) got = d[0].cargo;
    }
    expect([...legs].sort()).toEqual(['back', 'load', 'out', 'stay']);
    expect(got).toEqual(want);
    expect(w.gold).toBe(want.gold);
    // (le voyage dure ce que dit la fiche, à un pas près)
    expect(Math.abs(t - trip)).toBeLessThan(1.01);
    // un pas énorme (vitesse ×8, image lente) ne saute pas de cargaison : chaque voyage livre
    w.gold = 0;
    const n = stepRoutes(w, trip * 3 + 1, 2).length;
    expect(n).toBeGreaterThanOrEqual(2);
  });

  it('une route par port : en changer ou la fermer en cours de retour livre la cargaison (rien ne se perd)', () => {
    const w = archipel(), b = harbor(w), p = routePath(w, b, 'orient')!;
    openRoute(w, b, 'orient', 2);
    w.routes[0].leg = 'back'; w.routes[0].s = p.len / 2;
    expect(openRoute(w, b, 'i0', 2) ?? routeWhy(w, b, 'i0', 2)).toBeNull();
    expect(w.routes.length).toBe(1);
    expect(w.routes[0].dest).toBe('i0');
    expect(w.gold).toBe(cargoOf('orient', 'orient', 2, p.len).gold);
    // fermée à l'aller : rien à livrer, rien de perdu
    const before = total(w);
    expect(closeRoute(w, b.id, 2)).toBeNull();
    expect(w.routes).toEqual([]);
    expect(total(w)).toBe(before);
    // le port démoli : la route s'oublie (sa cargaison en retour livrée)
    openRoute(w, b, 'orient', 2);
    w.routes[0].leg = 'back';
    const id = b.id;
    w.removeBuilding(id);
    const d = stepRoutes(w, 0.1, 2);
    expect(w.routes).toEqual([]);
    expect(d.length).toBe(1);
  });

  it('sans route, rien ne change : ni stock, ni risque, ni traversée des expéditions', () => {
    const w = archipel();
    w.gold = 7; w.wood = 3;
    for (let i = 0; i < 100; i++) expect(stepRoutes(w, 1, 3)).toEqual([]);
    expect(w.gold).toBe(7); expect(w.wood).toBe(3);
  });
});

describe('la route éclairée d’un phare', { timeout: 300000 }, () => {
  it('les cargos de la route vont plus vite, ceux des autres routes non', () => {
    forgetRoutePaths();
    const w = archipel(), b = harbor(w), t = tower(w, b), p = routePath(w, b, 'orient')!;
    expect(lightRoute(w, t, 'orient', 2)).toBeNull();
    const slow = tripSeconds(p.len, 2, false), fast = tripSeconds(p.len, 2, true);
    expect(fast).toBeLessThan(slow);
    openRoute(w, b, 'orient', 2);
    let tt = 0;
    while (tt < slow * 2 && !stepRoutes(w, 0.5, 2).length) tt += 0.5;
    expect(Math.abs(tt + 0.5 - fast)).toBeLessThan(1.01);
    // un seul phare par route, une route par phare
    expect(w.lit.length).toBe(1);
    expect(lightRoute(w, t, 'i0', 2)).toBeNull();
    expect(w.lit).toEqual([{ tower: t.id, dest: 'i0' }]);
  });

  it('les expéditions vers l’île éclairée : risque ×0,8 et traversée plus courte ; les autres ne changent pas', () => {
    const w = archipel(), b = harbor(w), t = tower(w, b);
    const ex = new Expeditions(w, new Agents(w), () => 100, mulberry32(3));
    const fair = MISSIONS.find((m) => m.id === 'isleFair')!.choices[0], spy = MISSIONS.find((m) => m.id === 'isleSpy')!.choices[0];
    expect(expeditionDest(w, 'isleFair', fair)).toBe('orient');
    expect(expeditionDest(w, 'isleSpy', spy)).toBe('asie');
    const r0 = ex.riskOf(fair), s0 = ex.riskOf(spy);
    lightRoute(w, t, 'orient', 2);
    expect(ex.riskOf(fair)).toBeCloseTo(r0 * LIT_RISK, 10);
    expect(ex.riskOf(spy)).toBeCloseTo(s0, 10);
    // la traversée de la visite : plus courte d'un quart sur la route éclairée
    const home = [w.isles!.main.x + 96, w.isles!.main.z + 96] as [number, number];
    const cross = (ex as unknown as { peaceCrossing(d: [number, number], c: unknown): number }).peaceCrossing(home, fair);
    expect(cross).toBeGreaterThan(50);
    // éteinte, le risque revient ; le phare démoli, la route s'éteint d'elle-même
    unlightRoute(w, t.id);
    expect(ex.riskOf(fair)).toBeCloseTo(r0, 10);
    lightRoute(w, t, 'orient', 2);
    w.removeBuilding(t.id);
    stepRoutes(w, 0.1, 2);
    expect(w.lit).toEqual([]);
  });
});

describe('la sauvegarde', { timeout: 300000 }, () => {
  it('les routes et les routes éclairées sont gardées ; une vieille sauvegarde se charge sans route', () => {
    const w = archipel(), b = harbor(w), t = tower(w, b);
    openRoute(w, b, 'orient', 2);
    w.routes[0].leg = 'out'; w.routes[0].s = 12.34;
    lightRoute(w, t, 'orient', 2);
    const d = JSON.parse(JSON.stringify(w.toJSON()));
    expect(d.routes.length).toBe(1);
    expect(d.lit.length).toBe(1);
    const back = new World();
    back.seed = 11;
    back.fromJSON(d);
    expect(back.routes.length).toBe(1);
    const r = back.routes[0], port = back.buildings.get(r.port)!;
    expect(port.kind).toBe('harbor');
    expect([port.x, port.z]).toEqual([b.x, b.z]);
    expect(r).toMatchObject({ dest: 'orient', leg: 'out', s: 12.3 });
    expect(back.buildings.get(back.lit[0].tower)!.kind).toBe('lighthouse');
    expect(back.lit[0].dest).toBe('orient');
    // une vieille sauvegarde : ni `routes` ni `lit`
    delete d.routes; delete d.lit;
    const old = new World();
    old.seed = 11;
    old.fromJSON(d);
    expect(old.routes).toEqual([]);
    expect(old.lit).toEqual([]);
    // et des valeurs abîmées sont oubliées, pas plantées
    expect(readRoutes({ routes: [{ p: 9999, d: 'orient' }, { p: 0, d: 'mars' }, null], lit: [{ t: -1, d: 'i0' }] }, [1, 2])).toEqual({ routes: [], lit: [] });
  });
});

describe('les textes en anglais', () => {
  it('chaque texte des routes de la mer a sa traduction, sans « ; » ni mot français', async () => {
    const { setLang, i18nMissing, i18nResetMissing, tr } = await import('../src/i18n');
    await import('../src/i18n/en');
    const { readFileSync } = await import('node:fs');
    const keys = new Set<string>();
    for (const f of ['src/sim/seaRoutes.ts', 'src/ui/ui.ts', 'src/main.ts']) {
      const src = readFileSync(f, 'utf8');
      // (seulement les textes des routes : ceux des blocs écrits pour elles)
      const part = f.endsWith('ui.ts') ? src.slice(src.indexOf('private gameSpan'), src.indexOf('private fleetBlock')) : f.endsWith('main.ts') ? src.slice(src.indexOf('private stepRoutes'), src.indexOf('Le temps qui passe pour la flotte')) : src;
      for (const m of part.matchAll(/tr\('([^']+)'/g)) keys.add(m[1]);
    }
    for (const n of ['l’île aux Palmes', 'l’île aux Coraux', 'l’île aux Mouettes']) keys.add(n);
    expect(keys.size).toBeGreaterThan(40);
    for (const k of keys) expect(k.includes(';'), k).toBe(false);
    setLang('en', false);
    i18nResetMissing();
    const FRENCH = /\b(le|la|les|des|du|une|et|ou|pour|vous|votre|pas|est|avec|dans|sur|au|aux|vers)\b|[àâçéèêëîïôûùü]/i;
    const bad = [...keys].filter((k) => FRENCH.test(tr(k, { isle: 'X', what: 'Y', where: 'Z', t: '1 h', gain: 'G', s: 1, r: 2, h: 1, d: 1, a: 'a', b: 'b' })));
    expect(i18nMissing()).toEqual([]);
    expect(bad).toEqual([]);
    setLang('fr', false);
  });
});
