import { describe, it, expect } from 'vitest';
import { World, N, STREET, STREET_MIN } from '../src/world/world';
import { KINDS, KindId, Building, isFree, midX, yawOf } from '../src/build/catalog';
import { distTo, gapBetween, poseOf, toWorld } from '../src/build/pose';
import { aimAt } from '../src/build/snap';
import { autoRoad } from '../src/build/autoroads';
import { Agents } from '../src/sim/agents';

function plain(): World {
  const w = new World();
  w.heights.fill(1);
  w.updateVis();
  return w;
}
/** Une rue en arc de cercle : centre, rayon, de l'angle a0 à l'angle a1 */
function arc(w: World, cx: number, cz: number, r: number, a0: number, a1: number) {
  const pts: number[] = [], n = Math.ceil((Math.abs(a1 - a0) * r) / 0.5);
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push(cx + r * Math.cos(a), cz + r * Math.sin(a)); }
  w.addCurve(pts);
}
/** Pose là où l'outil le propose, s'il le peut */
function drop(w: World, kind: KindId, x: number, z: number): Building | null {
  const a = aimAt(w, KINDS[kind].size, x, z);
  return w.canPlace(kind, 0, 0, a.pose.s, a.pose) === null ? w.place(kind, 0, 0, 0, false, 0, false, false, a.pose) : null;
}
/** Angle entre deux caps, ramené entre 0 et π */
const turnBetween = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe('la pose au fil des rues', () => {
  it('le long d’une rue droite : à la bonne distance, face à elle, des deux côtés', () => {
    const w = plain();
    for (let x = 30; x < 50; x++) w.setRoad(x, 40, true);
    for (const kind of ['house', 'workshop', 'baths'] as KindId[]) for (const side of [1, -1]) {
      const s = KINDS[kind].size, a = aimAt(w, s, 40.3, 40.5 + side * (s / 2 + 0.9));
      expect(a.by).toBe('road');
      expect(Math.abs(a.pose.cz - 40.5)).toBeCloseTo(STREET + s / 2, 1);
      expect(turnBetween(a.pose.yaw, side > 0 ? Math.PI : 0)).toBeLessThan(0.02);
      expect(w.canPlace(kind, 0, 0, s, a.pose)).toBeNull();
    }
  });

  it('le long d’une courbe : la façade suit la rue, dehors comme dedans, et la porte y donne', () => {
    const w = plain();
    arc(w, 60, 60, 14, 0.1, 1.5);
    let n = 0;
    for (const out of [1, -1]) for (let a = 0.25; a < 1.35; a += 0.11) {
      const r = 14 + out * 1.3, b = aimAt(w, 1, 60 + r * Math.cos(a), 60 + r * Math.sin(a));
      expect(b.by).toBe('road');
      const mid = Math.atan2(b.pose.cz - 60, b.pose.cx - 60), look = Math.atan2(-out * Math.cos(mid), -out * Math.sin(mid));
      expect(turnBetween(b.pose.yaw, look)).toBeLessThan(0.12);
      expect(w.roadGap(b.pose)).toBeGreaterThan(STREET - 0.06);
      if (w.canPlace('house', 0, 0, 1, b.pose) === null) { const h = w.place('house', 0, 0, 0, false, 0, false, false, b.pose); n++; expect(autoRoad(w, h)).toBe(0); }
    }
    expect(n).toBeGreaterThan(14);
  });

  it('des clics approximatifs font une rangée : mitoyens, sans se mordre', () => {
    const w = plain(), put: Building[] = [];
    arc(w, 60, 60, 20, 0.1, 1.5);
    for (let a = 0.25; a < 1.35; a += 1.15 / 21.2) { const b = drop(w, 'house', 60 + 21.2 * Math.cos(a), 60 + 21.2 * Math.sin(a)); if (b) put.push(b); }
    expect(put.length).toBeGreaterThan(12);
    let close = 0;
    for (let i = 1; i < put.length; i++) { const g = gapBetween(poseOf(put[i - 1]), poseOf(put[i])); expect(g).toBeGreaterThan(-0.02); if (g < 0.06) close++; }
    expect(close / (put.length - 1)).toBeGreaterThan(0.7);
  });

  it('sur une place prise, le suivant glisse à côté plutôt que d’être refusé', () => {
    const w = plain();
    for (let x = 30; x < 50; x++) w.setRoad(x, 40, true);
    expect(drop(w, 'house', 40, 41.6)).not.toBeNull();
    const b = drop(w, 'house', 40.1, 41.6);
    expect(b).not.toBeNull();
    expect(Math.abs(midX(b!) - 40)).toBeGreaterThan(0.95);
  });

  it('loin des rues : contre le voisin, dans son alignement ; seul, juste sous la souris', () => {
    const w = plain(), a = aimAt(w, 2, 60.37, 61.21, 0, 0.8);
    expect(a.by).toBeNull();
    expect([a.pose.cx, a.pose.cz]).toEqual([60.37, 61.21]);
    const b = w.place('workshop', 0, 0, 0, false, 0, false, false, a.pose);
    const c = aimAt(w, 2, 60.37 + 2.1 * Math.cos(0.8), 61.21 - 2.1 * Math.sin(0.8));
    expect(c.by).toBe('wall');
    expect(turnBetween(c.pose.yaw, yawOf(b))).toBeLessThan(0.002);
    expect(gapBetween(poseOf(b), c.pose)).toBeLessThan(0.03);
    expect(w.canPlace('workshop', 0, 0, 2, c.pose)).toBeNull();
  });
});

describe('la pose libre sur une pente', () => {
  it('des voisins qui se touchent ont le même niveau, et le sol affiché est plat sous leurs coins', () => {
    const w = new World();
    for (let z = 0; z <= N; z++) for (let x = 0; x <= N; x++) w.heights[w.vi(x, z)] = 1 + Math.max(0, x - 40) * 0.22 + Math.max(0, z - 40) * 0.1;
    w.updateVis();
    arc(w, 55, 55, 12, 0.1, 1.5);
    const put: Building[] = [];
    for (const r of [13.2, 10.8]) for (let a = 0.2; a < 1.4; a += 0.6 / r) { const b = drop(w, put.length % 3 === 2 ? 'workshop' : 'house', 55 + r * Math.cos(a), 55 + r * Math.sin(a)); if (b) put.push(b); }
    expect(put.length).toBeGreaterThan(12);
    w.updateVis();
    let off = 0, n = 0;
    for (const b of put) {
      const p = poseOf(b), g = w.groundOf(b), h = (p.s / 2) * 0.95;
      for (const o of put) if (o !== b && gapBetween(p, poseOf(o)) < 0.1) expect(Math.abs(w.groundOf(o) - g)).toBeLessThan(0.45);
      for (const [u, v] of [[h, h], [-h, h], [h, -h], [-h, -h], [0, 0]]) { const [x, z] = toWorld(p, u, v); n++; if (Math.abs(w.surfaceAt(x, z) - g) > 0.15) off++; }
    }
    expect(off / n).toBeLessThan(0.05);
  });
});

describe('le chemin d’accès d’un bâtiment posé librement', () => {
  it('part de sa porte et rejoint la rue, sans traverser personne', () => {
    for (const yaw of [0, 0.5, 1.2, 2.4, 3.9, 5.5]) {
      const w = plain();
      for (let x = 20; x < 60; x++) w.setRoad(x, 40, true);
      const p = { cx: 40.3, cz: 47.2, yaw, s: 2 };
      expect(w.canPlace('workshop', 0, 0, 2, p)).toBeNull();
      const b = w.place('workshop', 0, 0, 0, false, 0, false, false, p), n = autoRoad(w, b);
      expect(n).toBeGreaterThan(0);
      expect(n).toBeLessThan(20);
      expect(turnBetween(yawOf(b), yaw)).toBeLessThan(0.002);
      const door = w.doorCellOf(b);
      expect(w.road[door]).toBe(1);
      // d'un seul tenant jusqu'à la grand-rue
      const seen = new Set([door]), todo = [door];
      while (todo.length) { const k = todo.pop()!; for (const q of [k - 1, k + 1, k - N, k + N]) if (w.road[q] && !seen.has(q)) { seen.add(q); todo.push(q); } }
      expect(seen.has(40 * N + 25)).toBe(true);
      for (let k = 0; k < N * N; k++) if (w.road[k]) for (const l = w.roadPoints(k), i = [0]; i[0] + 1 < l.length; i[0] += 2) expect(distTo(poseOf(b), l[i[0]], l[i[0] + 1])).toBeGreaterThan(STREET_MIN - 0.12);
    }
  });
});

describe('les habitants et la pose libre', () => {
  it('vont à la case d’entrée de chaque bâtiment, par des points hors des murs', () => {
    const w = plain(), put: Building[] = [];
    arc(w, 60, 60, 16, 0.1, 1.5);
    for (let a = 0.2; a < 1.4; a += 1.1 / 17.2) for (const r of [17.2, 14.8]) { const b = drop(w, 'house', 60 + r * Math.cos(a), 60 + r * Math.sin(a)); if (b) put.push(b); }
    const g = drop(w, 'workshop', 78, 78);
    if (g) { autoRoad(w, g); put.push(g); }
    expect(put.length).toBeGreaterThan(20);
    const agents = new Agents(w);
    for (const from of [put[0], put[put.length >> 1]]) for (const to of put) {
      if (from === to) continue;
      const start = w.entryCell(from), goal = w.entryCell(to), path = agents.findPath(start, goal);
      expect(path, `${from.id} → ${to.id}`).not.toBeNull();
      const { cells, pts } = agents.smoothPath(path!, (start % N) + 0.5, Math.floor(start / N) + 0.5, start);
      for (let i = 0; i < cells.length - 1; i++) {
        const [x, z] = Number.isNaN(pts[i * 2]) ? w.passPoint(cells, i) : [pts[i * 2], pts[i * 2 + 1]];
        for (const b of put) if (b !== from && b !== to && distTo(poseOf(b), x, z) < 0) throw new Error(`dans le mur de ${b.id} en ${x}, ${z}`);
      }
    }
  });

  it('un village posé librement vit : personne ne reste bloqué ni ne plante', () => {
    const w = plain();
    arc(w, 60, 60, 16, 0.1, 1.5);
    let i = 0;
    for (let a = 0.2; a < 1.4; a += 1.1 / 17.2) for (const r of [17.4, 14.6]) { const b = drop(w, i++ % 4 === 3 ? 'workshop' : 'house', 60 + r * Math.cos(a), 60 + r * Math.sin(a)); if (b) { expect(isFree(b)).toBe(true); autoRoad(w, b); } }
    const agents = new Agents(w), moved = new Set<number>(), was = new Map<number, [number, number]>();
    for (let t = 0; t < 900; t++) {
      agents.update(0.1, 8 + t / 100, 1, false, 40, 0);
      for (const p of agents.agents) { const q = was.get(p.id); if (q && Math.hypot(q[0] - p.x, q[1] - p.z) > 1e-3) moved.add(p.id); was.set(p.id, [p.x, p.z]); expect(Number.isFinite(p.x + p.z)).toBe(true); }
    }
    expect(agents.agents.length).toBeGreaterThan(5);
    expect(moved.size).toBeGreaterThan(agents.agents.length / 3);
  });
});
