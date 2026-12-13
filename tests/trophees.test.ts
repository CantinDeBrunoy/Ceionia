import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { World, setMapSize } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { Parts } from '../src/render/parts';
import { TROPHIES, Trophies, trophiesWon, trophyParts, trophySlot, slotAt } from '../src/render/trophies';
import type { Building } from '../src/build/catalog';
import { setCiv } from '../src/civ';
import { getModel } from '../src/render/models';

describe('les trophées de la grande place', () => {
  it('un trophée par gros monstre vaincu, et seulement ceux-là', () => {
    expect(trophiesWon({ done: [], perks: [] })).toEqual([]);
    expect(trophiesWon({ done: ['herd', 'mammoth'], perks: ['furs'] })).toEqual(['mammoth']);
    // le kraken et le mégalodon : chacun son expédition, chacun son trophée
    expect(trophiesWon({ done: ['mammoth', 'kraken'], perks: ['furs', 'kraken'] })).toEqual(['mammoth', 'kraken']);
    expect(trophiesWon({ done: ['kraken', 'megalodon'], perks: ['megalodon', 'kraken'] })).toEqual(['kraken', 'megalodon']);
    // une ancienne sauvegarde : le « monstre des mers » (le mégalodon) compte le kraken réussi, mais pas son trophée
    expect(trophiesWon({ done: ['kraken', 'megalodon'], perks: ['megalodon'] })).toEqual(['megalodon']);
    // le dragon, quand son expédition existera
    expect(trophiesWon({ done: ['dragon'], perks: [] })).toEqual(['dragon']);
  });

  it('chacun a sa place, distincte, sur la place de chaque âge, loin du cœur et du bord', () => {
    for (let age = 0; age <= 5; age++) {
      const pts = TROPHIES.map((id) => trophySlot(id, age));
      for (const [i, [x, z]] of pts.entries()) {
        expect(Math.max(Math.abs(x), Math.abs(z)), `${age} ${TROPHIES[i]}`).toBeLessThan(1.3);
        expect(Math.hypot(x, z), `${age} ${TROPHIES[i]}`).toBeGreaterThan(0.8);
        for (const [j, q] of pts.entries()) if (j > i) expect(Math.hypot(x - q[0], z - q[1])).toBeGreaterThan(0.5);
      }
    }
  });

  it('un trophée de plus que de places prévues ne se pose pas sur un autre', () => {
    for (let age = 0; age <= 5; age++) {
      const pts = [0, 1, 2, 3, 4, 5, 6].map((i) => slotAt(i, age));
      for (const [i, [x, z]] of pts.entries()) {
        expect(Math.hypot(x, z), `${age} ${i}`).toBeGreaterThan(0.8);
        for (const [j, q] of pts.entries()) if (j > i) expect(Math.hypot(x - q[0], z - q[1]), `${age} ${i} ${j}`).toBeGreaterThan(0.35);
      }
    }
  });

  it('les trophées des Mahina : à des places dégagées de leur place des fêtes, la raie, grande peau sur son chevalet, devant', () => {
    try {
      setCiv('polynesiens');
      for (let age = 0; age <= 5; age++) {
        // ce que la place des fêtes mahina élève autour d'un point (hors grandes pièces du sol)
        const g = getModel('gather', age, { v: 0, L: false, R: false, F: false }).body;
        const pos = g.attributes.position, n = g.index ? g.index.count : pos.count, vi = (i: number) => (g.index ? g.index.getX(i) : i);
        const top = (sx: number, sz: number, r: number) => {
          let t = 0;
          for (let i = 0; i < n; i += 3) {
            let x0 = 9, x1 = -9, z0 = 9, z1 = -9, y = -9;
            for (let k = 0; k < 3; k++) { const v = vi(i + k), x = pos.getX(v), z = pos.getZ(v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); y = Math.max(y, pos.getY(v)); }
            if (x1 - x0 > 1.2 || z1 - z0 > 1.2) continue;
            if (x0 < sx + r && x1 > sx - r && z0 < sz + r && z1 > sz - r) t = Math.max(t, y);
          }
          return t;
        };
        for (const [id, r] of [['stag', 0.3], ['mammoth', 0.2], ['dragon', 0.2]] as const) {
          const [x, z] = trophySlot(id, age);
          expect(top(x, z, r), `${age} ${id}`).toBeLessThan(0.3);
        }
        expect(trophySlot('stag', age)[1], `${age}`).toBeGreaterThan(0.6);
        const pts = TROPHIES.map((id) => trophySlot(id, age));
        for (const [i, [px, pz]] of pts.entries()) {
          expect(Math.max(Math.abs(px), Math.abs(pz)), `${age} ${TROPHIES[i]}`).toBeLessThan(1.3);
          for (const [j, q] of pts.entries()) if (j > i) expect(Math.hypot(px - q[0], pz - q[1]), `${age} ${TROPHIES[i]} ${TROPHIES[j]}`).toBeGreaterThan(0.5);
        }
        const p = new Parts();
        trophyParts(p, 'stag', age);
        const b = p.build().body;
        b.computeBoundingBox();
        const bb = b.boundingBox!;
        // plus haute et plus large qu'un autre trophée, pour qu'on la voie du premier coup d'œil
        expect(bb.max.y, `${age}`).toBeGreaterThan(0.6);
        expect(bb.max.x - bb.min.x, `${age}`).toBeGreaterThan(0.5);
        expect(bb.max.x - bb.min.x, `${age}`).toBeLessThan(0.8);
      }
    } finally { setCiv('europe'); }
  });

  it('chaque trophée tient sur son socle, à hauteur d’un petit monument', () => {
    for (const id of TROPHIES) for (let age = 0; age <= 5; age++) {
      const p = new Parts();
      trophyParts(p, id, age);
      const g = p.build().body;
      g.computeBoundingBox();
      const b = g.boundingBox!;
      expect(b.max.x - b.min.x, `${id} ${age}`).toBeLessThan(0.42);
      expect(b.max.z - b.min.z, `${id} ${age}`).toBeLessThan(0.42);
      expect(b.max.y, `${id} ${age}`).toBeGreaterThan(0.25);
      expect(b.max.y, `${id} ${age}`).toBeLessThan(0.7);
      expect(b.min.y, `${id} ${age}`).toBeGreaterThan(-0.05);
    }
  });

  it('se posent sur la place, et se refont quand un trophée s’ajoute', () => {
    setMapSize(192);
    const w = new World();
    newWorld(w, 3, 2026);
    w.updateVis();
    const plaza = { id: 7, kind: 'gather', x: 40, z: 50, rot: 1, auto: false, age: 2 } as Building;
    const t = new Trophies(w);
    t.sync(plaza, ['mammoth']);
    expect(t.group.children.length).toBe(1);
    const m = t.group.children[0] as THREE.Mesh;
    expect(t.group.position.x).toBe(41.5);
    expect(t.group.position.z).toBe(51.5);
    expect(m.position.y).toBeGreaterThan(w.h(40, 50) - 0.2);
    t.sync(plaza, ['mammoth']);
    expect(t.group.children[0]).toBe(m);
    t.sync(plaza, ['mammoth', 'megalodon']);
    expect(t.group.children.length).toBe(2);
    t.sync(null, ['mammoth', 'megalodon']);
    expect(t.group.children.length).toBe(0);
  });
});
