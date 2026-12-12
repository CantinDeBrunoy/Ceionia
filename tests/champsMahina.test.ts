import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { World, N, setMapSize, VEG_FIELD, SEA } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { VegView, cropOf, syncChunks, type Crop } from '../src/render/vegetation';
import { makeSeasonState } from '../src/render/season';

/**
 * Les champs d'une partie mahina (12 déc. 2026, l'auteur) : pas de blé en Polynésie. À la Préhistoire, le jardin d'ignames et
 * de kūmara en buttes, puis des tarodières, bassins d'eau à diguettes où pousse le taro. Aussi léger que le blé
 */

/** Le continent des tests, avec un grand champ de 12 × 12 cases sur la terre ferme */
function farmland() {
  setMapSize(192);
  syncChunks();
  const w = new World();
  newWorld(w, 3, 2026);
  w.updateVis();
  let n = 0;
  for (let z = 60; z < N - 60 && n < 144; z++) for (let x = 60; x < N - 60 && n < 144; x++) {
    const k = w.ci(x, z);
    if (w.occ[k] || w.road[k] || w.h[k] <= SEA + 0.3) continue;
    w.veg[k] = VEG_FIELD; n++;
  }
  return { w, n };
}

/** Ce que la végétation dessine : instances et triangles, par géométrie */
function drawn(crop: Crop, growth = 1) {
  const { w, n } = farmland();
  const veg = new VegView(w);
  veg.setCrop(crop);
  const s = makeSeasonState();
  s.growth = growth;
  veg.applySeason(s);
  const geos = new Map<THREE.BufferGeometry, number>();
  let tris = 0, inst = 0;
  veg.group.traverse((o) => {
    if (!(o instanceof THREE.InstancedMesh) || !o.count) return;
    geos.set(o.geometry, (geos.get(o.geometry) ?? 0) + o.count);
    const g = o.geometry, t = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    tris += t * o.count; inst += o.count;
  });
  return { geos, tris, inst, n };
}

describe('les champs des Mahina', () => {
  it('le blé chez les Européens, les buttes à la Préhistoire mahina, le taro ensuite', () => {
    expect(cropOf('europe', 0)).toBe('wheat');
    expect(cropOf('europe', 4)).toBe('wheat');
    expect(cropOf('polynesiens', 0)).toBe('mounds');
    for (let a = 1; a <= 5; a++) expect(cropOf('polynesiens', a)).toBe('taro');
  });

  it('chaque culture dessine ses propres pièces, et pas plus lourd que le blé', () => {
    const wheat = drawn('wheat'), mounds = drawn('mounds'), taro = drawn('taro');
    expect(wheat.n).toBe(144);
    // (une géométrie se reconnaît à son nombre de sommets : chaque vue a les siennes)
    const keys = (d: ReturnType<typeof drawn>) => new Set([...d.geos.keys()].map((g) => g.getAttribute('position').count));
    const kw = keys(wheat), km = keys(mounds), kt = keys(taro);
    // des géométries à elles (les pièces communes du reste de la carte se retrouvent dans les trois)
    expect([...km].some((u) => !kw.has(u))).toBe(true);
    expect([...kt].some((u) => !kw.has(u) && !km.has(u))).toBe(true);
    // les triangles de plus que la carte sans culture (le blé, sur le même champ) : le taro et les buttes en font moins
    expect(taro.tris).toBeLessThan(wheat.tris);
    expect(mounds.tris).toBeLessThan(wheat.tris);
  });

  it('sans pousses (l’hiver), plus de taro, mais les bassins restent', () => {
    const summer = drawn('taro'), bare = drawn('taro', 0);
    expect(bare.inst).toBeLessThan(summer.inst);
    // (un bassin par case du champ, au moins)
    expect(bare.inst).toBeGreaterThanOrEqual(144);
  });

  it('le talus d’une marche a la hauteur de la marche et ne couvre pas le bassin d’en bas', () => {
    const { w } = farmland();
    const veg = new VegView(w);
    veg.setCrop('taro');
    veg.applySeason(makeSeasonState());
    // (la couche du talus : celle dont chaque instance est étirée en hauteur)
    const m = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    let banks = 0;
    veg.group.traverse((o) => {
      if (!(o instanceof THREE.InstancedMesh) || !o.count) return;
      const box = (o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox))!;
      if (!(box.min.y < -0.9 && box.max.z > 0.9)) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); m.decompose(pos, q, sc);
        banks++;
        expect(sc.z).toBeLessThanOrEqual(0.24 + 1e-6);
        expect(sc.y).toBeGreaterThan(0.06);
      }
    });
    expect(banks).toBeGreaterThan(0);
  });
});
