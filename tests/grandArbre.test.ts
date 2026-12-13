import { describe, it, expect } from 'vitest';
import { World, N, setMapSize, VEG_FOREST, VEG_GIANT, GIANT_R, BIOME_TEMPERATE, BIOME_TAIGA } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { GEN } from '../src/world/continent';
import { placeGiantTree, villageHome, giantCenter, GIANT_FAR, fallsFrame, fallsFeed, NOTCH_R } from '../src/world/giantTree';
import { Streams } from '../src/render/streams';
import { HIGH_ISLE } from '../src/world/highIsland';
import { sculpt } from '../src/world/terraform';
import { KINDS } from '../src/build/catalog';
import { giantTreeGeo, damarisLook, DAMARIS_SKIN, DAMARIS_HAIR, GiantTreeView, DAMARIS_ID, GIANT_ID } from '../src/render/giantTree';
import { giantFallsGeo, POOL_U, POOL_R, CLIFF_H, HILL_K } from '../src/render/giantFalls';
import { seasonOf } from '../src/render/season';
import { folkTraits } from '../src/render/folk';
import { setCiv } from '../src/civ';

/** Une partie neuve du continent (générateur des nouvelles parties), relief affiché calculé */
function fresh(seed: number) {
  setMapSize(192);
  const w = new World();
  newWorld(w, 3, seed, GEN);
  w.updateVis();
  return w;
}

describe('le grand arbre', () => {
  it('se pose à la génération, loin de la place du village, sur une prairie plate hors de l’eau', () => {
    for (const seed of [2026, 7, 31337, 4242, 99]) {
      const w = fresh(seed);
      expect(w.giant, `graine ${seed}`).toBeGreaterThanOrEqual(0);
      const [gx, gz] = giantCenter(w)!, [sx, sz] = w.startSpot(), S = KINDS.gather.size;
      expect(Math.hypot(gx - sx - S / 2, gz - sz - S / 2)).toBeGreaterThanOrEqual(GIANT_FAR - 1);
      const cx = Math.floor(gx), cz = Math.floor(gz);
      expect([BIOME_TEMPERATE, BIOME_TAIGA]).toContain(w.biome[w.ci(cx, cz)]);
      for (const k of w.giantCells()) {
        const x = k % N, z = Math.floor(k / N);
        expect(w.isWet(x, z)).toBe(false);
        expect(w.cellSlope(x, z)).toBeLessThanOrEqual(0.4);
        expect(w.veg[k]).not.toBe(VEG_FOREST);
        expect(w.decor[k]).toBe(VEG_GIANT);
        expect(w.occ[k] || w.road[k] || w.lake[k] || w.oil[k]).toBeFalsy();
      }
      expect(w.giantCells().length).toBeGreaterThan(Math.PI * GIANT_R * GIANT_R * 0.8);
    }
  });

  it('une même graine le pose toujours au même endroit', () => {
    expect(fresh(2026).giant).toBe(fresh(2026).giant);
  });

  it('il est unique : ni bâtiment, ni route, ni plantation, ni gomme, ni pinceau de relief', () => {
    const w = fresh(2026), [gx, gz] = giantCenter(w)!, cx = Math.floor(gx), cz = Math.floor(gz);
    expect(w.canPlace('house', cx + 1, cz)).toBe('Le grand arbre est ici');
    expect(w.canRoad(cx, cz + 2)).toBe(false);
    expect(w.setVeg(cx + 2, cz, VEG_FOREST)).toBe(false);
    expect(w.erase(cx, cz + 1)).toBe(false);
    expect(w.pavingWhy(cx - 1, cz)).toBe('Le grand arbre est ici');
    const before = Array.from(w.heights);
    sculpt(w, 'raise', gx, gz, 2, 0.05, { target: 0 });
    sculpt(w, 'lower', gx + 1, gz, 1, 0.05, { target: 0 });
    for (const k of w.giantCells()) {
      const x = k % N, z = Math.floor(k / N);
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const v = (z + dz) * (N + 1) + x + dx; expect(w.heights[v]).toBe(before[v]); }
    }
    // une seconde pose ne fait rien : il est déjà là
    const k = w.giant;
    expect(placeGiantTree(w)).toBe(true);
    expect(w.giant).toBe(k);
  });

  it('il se garde dans la sauvegarde', () => {
    const w = fresh(31337), d = JSON.parse(JSON.stringify(w.toJSON()));
    expect(d.giant).toBe(w.giant);
    const w2 = new World();
    w2.fromJSON(d);
    expect(w2.giant).toBe(w.giant);
    // (les emprises se refont avec le relief affiché, au chargement)
    w2.updateVis();
    expect(w2.decor[w.giant]).toBe(VEG_GIANT);
  });

  it('une ancienne partie (sans lui) se charge, puis le reçoit sur une place libre, loin de son village', () => {
    const w = fresh(4242);
    // un village : la place, quelques maisons et une route autour
    const [sx, sz] = w.startSpot();
    w.place('gather', sx, sz, 0, false, 0);
    for (let i = 0; i < 4; i++) if (w.canPlace('house', sx + 4 + i, sz) === null) w.place('house', sx + 4 + i, sz, 0, false, 0);
    const d = JSON.parse(JSON.stringify(w.toJSON()));
    delete d.giant;
    const old = new World();
    old.fromJSON(d);
    expect(old.giant).toBe(-1);
    expect(old.decor.includes(VEG_GIANT)).toBe(false);
    expect(old.buildings.size).toBe(w.buildings.size);
    // (comme au chargement : avant le premier relief affiché)
    expect(placeGiantTree(old)).toBe(true);
    const [gx, gz] = giantCenter(old)!, [hx, hz] = villageHome(old);
    expect(Math.hypot(gx - hx, gz - hz)).toBeGreaterThanOrEqual(18);
    for (const k of old.giantCells()) expect(old.occ[k] || old.road[k]).toBeFalsy();
    // (et il reste ensuite à sa place, d'un chargement à l'autre)
    const again = new World();
    again.fromJSON(JSON.parse(JSON.stringify(old.toJSON())));
    expect(again.giant).toBe(old.giant);
  });

  it('une valeur abîmée dans la sauvegarde ne casse rien : il cherche une place', () => {
    const w = fresh(99), d = JSON.parse(JSON.stringify(w.toJSON()));
    for (const bad of [-5, 1e9, 'x', 3.5, null]) {
      d.giant = bad;
      const w2 = new World();
      expect(() => w2.fromJSON(d)).not.toThrow();
      expect(w2.giant).toBe(-1);
    }
  });
});

describe('son modèle, Damaris et Captain', () => {
  it('le modèle est riche, et plusieurs fois plus haut que les arbres de la forêt', () => {
    const g = giantTreeGeo(() => 0, 0.5);
    const tris = (x: THREE.BufferGeometry) => x.attributes.position.count / 3;
    const crown = g.crowns.reduce((n, c) => n + tris(c), 0);
    expect(tris(g.bark)).toBeGreaterThan(1500);
    expect(crown).toBeGreaterThan(3000);
    expect(tris(g.rope)).toBeGreaterThan(500);
    expect(tris(g.paper)).toBeGreaterThan(20);
    expect(tris(g.floor) + tris(g.ferns)).toBeGreaterThan(100);
    let top = 0;
    for (const c of g.crowns) { c.computeBoundingBox(); top = Math.max(top, c.boundingBox!.max.y); }
    // (un feuillu de la forêt fait à peu près 1 de haut)
    expect(top).toBeGreaterThan(4.5);
    expect(g.seatR).toBeGreaterThan(0.5);
  });

  it('Damaris est une femme à la peau blanche bronzée, brune, toujours la même', () => {
    const v = damarisLook();
    expect(folkTraits(v, false)).toMatchObject({ woman: true, old: false, skin: DAMARIS_SKIN, hair: DAMARIS_HAIR });
    expect(damarisLook()).toBe(v);
  });

  it('chez les Mahina, Damaris est une jeune femme du tirage mahina, trouvée sans boucle sans fin', () => {
    // (ce teint n'existe pas chez les Mahina : la recherche tournait sans fin et figeait le chargement d'une partie mahina)
    setCiv('polynesiens');
    try {
      const v = damarisLook();
      expect(typeof v).toBe('number');
      expect(folkTraits(v, false)).toMatchObject({ woman: true, old: false });
      expect(damarisLook()).toBe(v);
    } finally { setCiv('europe'); }
    expect(folkTraits(damarisLook(), false)).toMatchObject({ skin: DAMARIS_SKIN, hair: DAMARIS_HAIR });
  });
});


describe('la chute d’eau des Mahina, à la place du grand camphrier', () => {
  /** Les triangles d'une géométrie (indexée ou non) */
  const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  /** Une vue du grand arbre sur une partie neuve, dans le peuple donné, après quelques secondes de jeu */
  function viewOf(civ: 'europe' | 'polynesiens', night = false) {
    const w = fresh(2026);
    w.civ = civ;
    setCiv(civ);
    const v = new GiantTreeView(w);
    for (let i = 0; i < 80; i++) v.update(0.1, seasonOf(1), 1, night);
    return { w, v };
  }
  const shaders = (v: GiantTreeView) => {
    const keys: string[] = [];
    v.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) keys.push(m.customProgramCacheKey()); });
    return keys;
  };

  it('en mahina, la vue construit la chute d’eau, en Europe le camphrier', () => {
    try {
      const m = viewOf('polynesiens');
      expect(m.v.present).toBe(true);
      expect(m.v.waterfall).toBe(true);
      expect(shaders(m.v)).toContain('giantFalls-fall');
      expect(shaders(m.v)).toContain('giantFalls-pool');
      const e = viewOf('europe');
      expect(e.v.present).toBe(true);
      expect(e.v.waterfall).toBe(false);
      expect(shaders(e.v).some((k) => k.startsWith('giantFalls'))).toBe(false);
      // (même place, même emprise : les règles ne changent pas)
      expect(m.w.giant).toBe(e.w.giant);
      expect(m.w.canPlace('house', m.w.giant % N + 1, Math.floor(m.w.giant / N))).toBe('La chute d’eau est ici');
      expect(e.w.canPlace('house', e.w.giant % N + 1, Math.floor(e.w.giant / N))).toBe('Le grand arbre est ici');
    } finally { setCiv('europe'); }
  });

  it('dans une nouvelle partie mahina, elle naît d’une vallée : une marche, la rivière d’amont, le torrent du bassin (retour n° 22)', () => {
    // (le document que réclament les nuages d'embruns des torrents)
    (globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
    expect(NOTCH_R).toBeCloseTo(GIANT_R + 0.45);
    for (const seed of [555, 123]) {
      setMapSize(192);
      const w = new World();
      newWorld(w, 3, seed, GEN, 'lagon', false, HIGH_ISLE);
      w.updateVis();
      const f = fallsFrame(w)!;
      expect(f).not.toBeNull();
      // la marche : l'encoche plus haute que le bassin
      expect(w.hAt(...f.notch) - w.hAt(f.cx, f.cz)).toBeGreaterThan(0.8);
      // la rivière d'amont descend jusqu'à l'encoche
      const feed = fallsFeed(w, f);
      expect(feed.length).toBeGreaterThan(8);
      expect(feed[feed.length - 1]).toEqual(f.notch);
      expect(w.hAt(...feed[0])).toBeGreaterThan(w.hAt(...f.notch));
      // le torrent qui part du bout du ruisseau, et aucun torrent sur la chute
      const st = new Streams(w, null) as unknown as { steps(): Generator<void>; covers(k: number): boolean };
      for (const _ of st.steps()) { /* d'un coup */ }
      let out = 0, over = 0;
      for (let z = -6; z <= 6; z++)
        for (let x = -6; x <= 6; x++) {
          const cx = Math.floor(f.outlet[0]) + x, cz = Math.floor(f.outlet[1]) + z, d = Math.hypot(cx + 0.5 - f.cx, cz + 0.5 - f.cz);
          if (!st.covers(cz * N + cx)) continue;
          if (d > NOTCH_R + 1.5) out++;
          if (d < GIANT_R - 1) over++;
        }
      expect(out).toBeGreaterThan(2);
      expect(over).toBe(0);
      // la sauvegarde garde le cap de l'amont ; une partie d'avant n'en a pas
      const d = JSON.parse(JSON.stringify(w.toJSON()));
      const w2 = new World();
      w2.fromJSON(d);
      expect(w2.giantFall).toBeCloseTo(w.giantFall!, 2);
      delete d.giantFall;
      w2.fromJSON(d);
      expect(w2.giantFall).toBeNull();
      expect(fallsFrame(w2)).toBeNull();
    }
  }, 60000);

  it('la chute née du relief tient dans l’emprise, sans colline, son ruisseau jusqu’au bord', () => {
    const f = giantFallsGeo(() => 0, 0.4, 7, false, { k: 0.5, side: -1, out: 0.8 });
    for (const g of [f.rock, f.falls, f.ferns, ...f.greens]) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThanOrEqual(GIANT_R + 0.6);
    }
    f.falls.computeBoundingBox();
    expect(f.falls.boundingBox!.max.y).toBeLessThan(CLIFF_H * 0.5 + 0.2);
  });

  it('elle tient dans l’emprise, plus légère que le camphrier, et le bassin laisse la place de Damaris', () => {
    const f = giantFallsGeo(() => 0, 0.4, 7), t = giantTreeGeo(() => 0, 0.4, 7);
    const all = (o: object) => Object.values(o).flat().filter((g): g is THREE.BufferGeometry => !!g && typeof g === 'object' && 'attributes' in g);
    const n = (o: object) => all(o).reduce((a, g) => a + tris(g), 0);
    expect(n(f)).toBeLessThan(n(t));
    for (const g of all(f)) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThanOrEqual(GIANT_R + 0.6);
    }
    f.rock.computeBoundingBox();
    expect(f.rock.boundingBox!.max.y).toBeGreaterThan(CLIFF_H * HILL_K * 0.9);
    // (Damaris s'assied le soir au bord du bassin, pas dedans ; elle joue devant, hors de l'eau)
    expect(f.seatR).toBeGreaterThan(POOL_U + POOL_R);
  });

  it('la nuit, Damaris s’assied au bord du bassin, hors de l’eau ; une sauvegarde mahina se recharge avec sa chute d’eau', () => {
    try {
      const { w, v } = viewOf('polynesiens', true);
      expect(v.doing()).toBe('night');
      const [cx, cz] = v.posOf(GIANT_ID)!, [dx, dz] = v.posOf(DAMARIS_ID)!;
      expect(Math.hypot(dx - cx, dz - cz)).toBeGreaterThan(POOL_R + POOL_U);
      const d = JSON.parse(JSON.stringify(w.toJSON()));
      const w2 = new World();
      w2.fromJSON(d);
      expect(w2.civ).toBe('polynesiens');
      expect(w2.giant).toBe(w.giant);
      w2.updateVis();
      const v2 = new GiantTreeView(w2);
      v2.update(0.1, seasonOf(3), 1, false);
      expect(v2.waterfall).toBe(true);
    } finally { setCiv('europe'); }
  });
});

import type * as THREE from 'three';
