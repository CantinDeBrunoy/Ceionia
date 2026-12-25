import { describe, it, expect } from 'vitest';
import { World, N, STREET_MIN, STREET_NEAR, VEG_FOREST } from '../src/world/world';
import { KINDS, KindId, Building, isFree, midX, midZ, sizeOf, yawOf } from '../src/build/catalog';
import { Pose, beforeDoor, cellsDeep, cellsUnder, distTo, gapBetween, gridPose, overlaps, poseOf, vertsUnder } from '../src/build/pose';
import { sampleCurve } from '../src/world/curves';
import { rangeOf, reaches } from '../src/sim/coverage';
import { planRoad } from '../src/build/freeRoad';
import { mulberry32 } from '../src/core/rng';

/** Une plaine sans rien, à un de hauteur */
function plain(): World {
  const w = new World();
  w.heights.fill(1);
  w.updateVis();
  return w;
}
const pose = (cx: number, cz: number, yaw: number, s = 1): Pose => ({ cx, cz, yaw, s });
/** Pose un bâtiment librement, comme l'outil : seulement si l'endroit le permet */
function put(w: World, kind: KindId, cx: number, cz: number, yaw: number, age = 0): Building {
  const p = pose(cx, cz, yaw, KINDS[kind].size);
  expect(w.canPlace(kind, 0, 0, p.s, p)).toBeNull();
  return w.place(kind, 0, 0, 0, false, age, false, false, p);
}
const cells = (w: World, id: number) => [...w.occ.keys()].filter((k) => w.occ[k] === id);

describe('la géométrie d’une pose', () => {
  it('sur la grille, elle redonne exactement les cases, les sommets et les murs mitoyens', () => {
    for (const s of [1, 2, 3, 4, 6]) for (const rot of [0, 1, 2, 3]) {
      const p = gridPose(10, 20, s, rot);
      expect(cellsUnder(p)).toHaveLength(s * s);
      expect(cellsDeep(p)).toEqual(cellsUnder(p));
      expect(cellsUnder(p)[0]).toEqual([10, 20]);
      expect(vertsUnder(p)).toHaveLength((s + 1) * (s + 1));
      expect(overlaps(p, gridPose(10 + s, 20, s))).toBe(false);
      expect(overlaps(p, gridPose(10 + s - 1, 20 + s - 1, s))).toBe(true);
    }
  });
  it('tournée, deux carrés se touchent sans se mordre là où leurs boîtes se recouvrent', () => {
    const a = pose(10, 10, Math.PI / 4), b = pose(10.8, 10.8, Math.PI / 4);
    expect(overlaps(a, b)).toBe(false);
    expect(gapBetween(a, b)).toBeCloseTo(0.8 * Math.SQRT2 - 1, 5);
    expect(overlaps(a, pose(10.6, 10.6, Math.PI / 4))).toBe(true);
    expect(distTo(a, 10, 10)).toBeCloseTo(-0.5, 5);
    expect(distTo(a, 10 + Math.SQRT1_2 + 0.3, 10)).toBeCloseTo(0.3, 5);
  });
});

describe('un bâtiment posé librement', () => {
  it('garde son centre et son cap, et tient toujours une case au moins', () => {
    const w = plain();
    let n = 0;
    for (let i = 0; i < 24; i++) for (const kind of ['house', 'workshop', 'baths', 'gather'] as KindId[]) {
      const x = 12 + (i % 12) * 8 + i * 0.137, z = 12 + n++ * 1.6 + i * 0.071, yaw = i * 0.27;
      const p = pose(x, z, yaw, KINDS[kind].size);
      if (w.canPlace(kind, 0, 0, p.s, p) !== null) continue;
      const b = w.place(kind, 0, 0, 0, false, 0, false, false, p);
      expect(isFree(b)).toBe(true);
      expect(Math.hypot(midX(b) - x, midZ(b) - z)).toBeLessThan(0.01);
      expect(Math.abs(Math.sin(yawOf(b) - yaw))).toBeLessThan(0.001);
      const mine = cells(w, b.id);
      expect(mine.length).toBeGreaterThan(0);
      expect([...w.cellsOf(b)].sort((p, q) => p - q)).toEqual(mine);
      expect(mine).toContain(w.entryCell(b));
      w.removeBuilding(b.id);
      expect(cells(w, b.id)).toEqual([]);
    }
    expect(w.occ.some((v) => v !== 0)).toBe(false);
    expect(w.foot.some((v) => v !== 0)).toBe(false);
  });

  it('refuse de mordre un voisin, libre ou de la grille, et les accepte mitoyens', () => {
    const w = plain(), yaw = 0.6, f = [Math.sin(yaw), Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)];
    put(w, 'house', 30, 30, yaw);
    const at = (d: number, e = 0) => pose(30 + r[0] * d + f[0] * e, 30 + r[1] * d + f[1] * e, yaw);
    expect(w.canPlace('house', 0, 0, 1, at(1))).toBeNull();
    expect(w.canPlace('house', 0, 0, 1, at(0.9))).not.toBeNull();
    // devant sa porte : on n'y bâtit pas
    expect(w.canPlace('house', 0, 0, 1, at(0, 1.05))).not.toBeNull();
    // un bâtiment de la grille ne se pose pas sur la case qu'il traverse
    expect(w.canPlace('house', 29, 29)).not.toBeNull();
    w.place('house', 40, 40, 0, false, 0, false);
    expect(w.canPlace('house', 0, 0, 1, pose(41.72, 40.5, Math.PI / 4))).toBeNull();
    expect(w.canPlace('house', 0, 0, 1, pose(41.6, 40.5, Math.PI / 4))).not.toBeNull();
  });

  it('se colle à une rue en courbe, jamais dessus', () => {
    const w = plain(), pts: number[] = [];
    for (let i = 0; i <= 30; i++) pts.push(50 + 12 * Math.cos(i / 20), 50 + 12 * Math.sin(i / 20));
    w.addCurve(pts);
    for (let i = 3; i < 26; i++) {
      const a = i / 20, yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
      const b = pose(50 + 13 * Math.cos(a), 50 + 13 * Math.sin(a), yaw);
      expect(w.roadGap(b)).toBeGreaterThan(STREET_NEAR);
      expect(w.canPlace('house', 0, 0, 1, b)).toBeNull();
      const on = pose(50 + 12.7 * Math.cos(a), 50 + 12.7 * Math.sin(a), yaw);
      expect(w.canPlace('house', 0, 0, 1, on)).not.toBeNull();
    }
    // toute une rangée, porte contre rue : chaque maison a sa case, aucune n'est une route
    let n = 0;
    for (let a = 0.15; a < 1.3; a += 1.02 / 12.5) {
      const p = pose(50 + 13 * Math.cos(a), 50 + 13 * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a)));
      if (w.canPlace('house', 0, 0, 1, p) !== null) continue;
      const b = w.place('house', 0, 0, 0, false, 0, false, false, p);
      n++;
      expect(cells(w, b.id).length).toBeGreaterThan(0);
      for (const k of cells(w, b.id)) expect(w.road[k]).toBe(0);
      expect(w.doorCellOf(b)).toBeGreaterThanOrEqual(0);
    }
    expect(n).toBeGreaterThan(10);
  });

  it('laisse passer une rue contre lui, pas à travers', () => {
    const w = plain(), b = put(w, 'workshop', 60, 60, Math.PI / 4);
    const [x0, z0, x1, z1] = [50, 50, 70, 70];
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const d = distTo(poseOf(b), x + 0.5, z + 0.5);
      if (d < 0.2) expect(w.canRoad(x, z)).toBe(false);
      if (d >= STREET_MIN + 0.01) expect(w.canRoad(x, z)).toBe(true);
    }
  });

  it('une route tracée à la main se faufile entre des maisons de travers, jamais dans un mur', () => {
    let roads = 0;
    for (const seed of [1, 2, 3]) {
      const w = plain(), rnd = mulberry32(seed), KIND: KindId[] = ['house', 'farm', 'house', 'workshop', 'house', 'temple'];
      for (let i = 0; i < 300; i++) {
        const kind = KIND[i % KIND.length], p = pose(34 + rnd() * 28, 34 + rnd() * 28, rnd() * Math.PI * 2, KINDS[kind].size);
        if (w.canPlace(kind, 0, 0, p.s, p) === null) w.place(kind, 0, 0, 0, false, 0, false, false, p);
      }
      for (let t = 0; t < 40; t++) {
        const plan = planRoad(w, 30 + rnd() * 36, 30 + rnd() * 36, 30 + rnd() * 36, 30 + rnd() * 36);
        if (plan.why) continue;
        roads++;
        for (let l = sampleCurve(plan.pts), i = 0; i + 1 < l.length; i += 2) expect(w.freeDist(l[i], l[i + 1])).toBeGreaterThan(STREET_MIN - 0.02);
      }
    }
    expect(roads).toBeGreaterThan(60);
  });
  it('aplanit son sol, sans toucher à celui d’un voisin', () => {
    const w = plain();
    for (let z = 0; z <= N; z++) for (let x = 0; x <= N; x++) w.heights[w.vi(x, z)] = 1 + x * 0.05;
    w.updateVis();
    const a = put(w, 'workshop', 60.3, 60.2, 0.5), ga = w.groundOf(a);
    for (const [x, z] of vertsUnder(poseOf(a))) expect(w.h(x, z)).toBeCloseTo(ga, 5);
    const b = put(w, 'house', 60.3 + Math.cos(0.5) * 1.5, 60.2 - Math.sin(0.5) * 1.5, 0.5);
    for (const [x, z] of vertsUnder(poseOf(a))) expect(w.h(x, z)).toBeCloseTo(ga, 5);
    w.updateVis();
    // le sol affiché est plat sous tout le bâtiment, coins compris
    for (const [u, v] of [[0, 0], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]]) {
      const x = 60.3 + u * Math.cos(0.5) + v * Math.sin(0.5), z = 60.2 - u * Math.sin(0.5) + v * Math.cos(0.5);
      expect(Math.abs(w.surfaceAt(x, z) - ga)).toBeLessThan(0.06);
    }
    expect(w.groundOf(b)).toBeCloseTo(w.h(Math.round(midX(b)), Math.round(midZ(b))), 5);
  });

  it('défriche ce qu’il touche', () => {
    const w = plain();
    for (let z = 55; z < 66; z++) for (let x = 55; x < 66; x++) w.setVeg(x, z, VEG_FOREST);
    const b = put(w, 'workshop', 60, 60, Math.PI / 4);
    for (const [x, z] of cellsUnder(poseOf(b))) { expect(w.veg[w.ci(x, z)]).toBe(0); expect(w.setVeg(x, z, VEG_FOREST)).toBe(false); }
  });

  it('tourne d’un quart de tour sur place, et s’améliore en gardant sa façade', () => {
    const w = plain(), b = put(w, 'house', 60, 60, 0.4);
    w.rotateBuilding(b.id, b.rot + 1);
    expect(yawOf(b)).toBeCloseTo(0.4 + Math.PI / 2, 2);
    expect(cells(w, b.id).length).toBeGreaterThan(0);
    const g = put(w, 'gather', 80, 80, 0.4), room = w.upgradeRoom(g.id, 'forum');
    expect(room).not.toBeNull();
    const front = beforeDoor(poseOf(g), 0), f = w.upgrade(g.id, 'forum')!;
    expect(f.kind).toBe('forum');
    expect(yawOf(f)).toBeCloseTo(0.4, 2);
    expect(Math.hypot(beforeDoor(poseOf(f), 0)[0] - front[0], beforeDoor(poseOf(f), 0)[1] - front[1])).toBeLessThan(0.05);
  });
});

describe('autour d’un bâtiment libre', () => {
  it('ramassé puis lâché, il revient à sa place, même si une rue passe maintenant tout près', () => {
    const w = plain(), b = put(w, 'house', 40.5, 40.5, 0.3), p = poseOf(b);
    // une rue droite à 0,36 de son mur du fond : permise à une rue, trop près pour une pose neuve
    const back = (u: number) => { const d = 0.5 + 0.36; return [p.cx - Math.sin(p.yaw) * d + Math.cos(p.yaw) * u, p.cz - Math.cos(p.yaw) * d - Math.sin(p.yaw) * u]; };
    w.addCurve([-4, -2, 0, 2, 4].flatMap(back));
    w.removeBuilding(b.id);
    expect(w.roadGap(p)).toBeGreaterThan(STREET_MIN);
    expect(w.roadGap(p)).toBeLessThan(STREET_NEAR);
    expect(w.canPlace('house', 0, 0, 1, p)).not.toBeNull();
    expect(w.fitsBack(p)).toBe(true);
    // la place prise entre-temps, il ne revient pas
    w.place('house', 40, 40, 0, false, 0, false);
    expect(w.fitsBack(p)).toBe(false);
  });

  it('deux portes face à face : l’un démoli, la case devant l’autre reste gardée', () => {
    const w = plain(), a = put(w, 'house', 40.5, 40.5, 0.02), k = w.doorCellOf(a);
    const c = put(w, 'house', 40.5, 42.55, Math.PI + 0.02);
    expect(w.doorCellOf(c)).toBe(k);
    w.removeBuilding(c.id);
    expect(w.doorOf(k % N, Math.floor(k / N))?.id).toBe(a.id);
    w.removeBuilding(a.id);
    expect(w.doorOf(k % N, Math.floor(k / N))).toBeUndefined();
  });

  it('le port est à la hauteur de son quai, tourné d’un côté ou de l’autre, et n’abaisse pas ses voisins', () => {
    for (const rot of [0, 1, 2, 3]) {
      const w = plain();
      // (la mer du côté où regarde le quai)
      const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][rot];
      for (let z = 0; z <= N; z++) for (let x = 0; x <= N; x++) { const d = (x - 41.5) * f[0] + (z - 41.5) * f[1]; w.heights[z * (N + 1) + x] = d > 1 ? -0.6 : 0.3; }
      w.updateVis();
      const b = w.place('harbor', 40, 40, rot, false, 0, false);
      expect(w.groundOf(b)).toBeCloseTo(Math.max(...w.footHeights(b)), 5);
      expect(w.groundOf(b)).toBeGreaterThan(0);
    }
  });

  it('la portée d’un poste se compte de centre à centre, comme son cercle', () => {
    const w = plain(), s = put(w, 'fire', 40.4, 40.4, 0.4), h = put(w, 'house', 46.3, 40.6, 1.1), d = Math.hypot(midX(s) - midX(h), midZ(s) - midZ(h));
    expect(reaches(s, h)).toBe(d <= rangeOf(s));
    const r = rangeOf(s), far = put(w, 'house', 40.4 + r + 0.02, 40.4, 0.2), near = { ...far, px: 40.4 + r - 0.02 };
    expect(reaches(s, far)).toBe(false);
    expect(reaches(s, near)).toBe(true);
  });
});

describe('la sauvegarde d’une pose libre', () => {
  it('se relit à l’identique, cases comprises', () => {
    const w = plain(), pts: number[] = [];
    for (let i = 0; i <= 30; i++) pts.push(50 + 12 * Math.cos(i / 20), 50 + 12 * Math.sin(i / 20));
    w.addCurve(pts);
    for (let a = 0.15; a < 1.3; a += 1.1 / 12.5) { const p = pose(50 + 13 * Math.cos(a), 50 + 13 * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a))); if (!w.canPlace('house', 0, 0, 1, p)) w.place('house', 0, 0, 0, false, 0, false, false, p); }
    w.place('house', 20, 20, 1, true, 0, false);
    const d = JSON.parse(JSON.stringify(w.toJSON())), v = new World();
    v.fromJSON(d);
    const plainOf = (q: World) => [...q.buildings.values()].map(({ id: _, ...b }) => b);
    expect(plainOf(v)).toEqual(plainOf(w));
    expect([...v.occ].map((o) => (o ? 1 : 0))).toEqual([...w.occ].map((o) => (o ? 1 : 0)));
    expect([...v.foot]).toEqual([...w.foot]);
    // une seconde sauvegarde redit la même chose
    expect(v.toJSON().buildings).toEqual(w.toJSON().buildings);
  });

  it('une ligne d’avant reste sur la grille, une ligne abîmée y revient', () => {
    const w = plain();
    w.place('house', 20, 20, 1, true, 0, false);
    const d = JSON.parse(JSON.stringify(w.toJSON()));
    expect(d.buildings[0].length).toBeLessThan(10);
    const v = new World();
    v.fromJSON(d);
    expect([...v.buildings.values()].every((b) => !isFree(b))).toBe(true);
    d.buildings[0] = ['house', 20, 20, 1, 1, 0, 0, 0, 0, 9000, 9000, 500];
    const u = new World();
    u.fromJSON(d);
    expect([...u.buildings.values()][0]).toMatchObject({ x: 20, z: 20, rot: 1 });
    expect([...u.buildings.values()].every((b) => !isFree(b))).toBe(true);
  });

  it('l’annulation rend les cases', () => {
    const w = plain(), s0 = w.snapshot(), b = put(w, 'workshop', 60, 60, 0.7), s1 = w.snapshot(), occ = [...w.occ], foot = [...w.foot];
    w.restore(s0);
    expect(w.occ.some((v) => v)).toBe(false);
    w.restore(s1);
    expect([...w.occ]).toEqual(occ);
    expect([...w.foot]).toEqual(foot);
    expect(sizeOf(w.buildings.get(b.id)!)).toBe(2);
    expect(sampleCurve([0, 0, 1, 0]).length).toBe(22);
  });
});
