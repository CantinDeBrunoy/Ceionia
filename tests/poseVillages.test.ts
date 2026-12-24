import { describe, it, expect, beforeAll } from 'vitest';
import { World, N, STREET_MIN, setMapSize } from '../src/world/world';
import { sampleCurve } from '../src/world/curves';
import { BROKEN, sharpest } from '../src/build/access';
import { Building, KINDS, KindId, midX, midZ, sizeOf } from '../src/build/catalog';
import { Pose, beforeDoor, cellsUnder, distTo, frontDir, poseOf } from '../src/build/pose';
import { aimAt } from '../src/build/snap';
import { autoRoad, clearYaw } from '../src/build/autoroads';
import { mulberry32 } from '../src/core/rng';

beforeAll(() => setMapSize(96));
function plain(): World {
  const w = new World();
  w.heights.fill(1);
  w.updateVis();
  return w;
}
const put = (w: World, kind: KindId, cx: number, cz: number, yaw: number) => w.place(kind, 0, 0, 0, false, 0, false, false, { cx, cz, yaw, s: KINDS[kind].size });
/** Distance du pas de la porte à la rue la plus proche */
function doorGap(w: World, b: Building) {
  const [x, z] = beforeDoor(poseOf(b), 0.5);
  let d = Infinity;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const l = w.roadPoints(w.ci(Math.floor(x) + dx, Math.floor(z) + dz)); for (let i = 0; i + 1 < l.length; i += 2) d = Math.min(d, Math.hypot(l[i] - x, l[i + 1] - z)); }
  return d;
}
/** Combien de réseaux de routes sur la carte ? */
function nets(w: World) {
  const seen = new Set<number>();
  let n = 0;
  for (let k = 0; k < N * N; k++) {
    if (!w.road[k] || seen.has(k)) continue;
    n++; seen.add(k);
    for (const todo = [k]; todo.length;) { const c = todo.pop()!; for (const q of [c - 1, c + 1, c - N, c + N]) if (w.road[q] && !seen.has(q)) { seen.add(q); todo.push(q); } }
  }
  return n;
}

const VILLAGE: KindId[] = ['house', 'house', 'farm', 'house', 'workshop', 'house', 'house', 'temple', 'house', 'baths', 'house', 'house', 'school', 'house', 'workshop', 'house', 'house', 'health', 'house', 'house'];
/** Un village posé au hasard comme un joueur le ferait : chaque bâtiment à `gap` cases d'un autre (ou de la rue), l'entrée à peu près vers le plus proche */
function village(seed: number, gap: [number, number], street: boolean) {
  const w = plain(), rnd = mulberry32(seed);
  if (street) { const l: number[] = []; for (let i = 0; i <= 40; i++) l.push(28 + i, 48 + 5 * Math.sin(i / 6.4)); w.addCurve(l); }
  for (const kind of VILLAGE) for (let t = 0, s = KINDS[kind].size; t < 60; t++) {
    const all = [...w.buildings.values()], g = gap[0] + rnd() * (gap[1] - gap[0]);
    let x = 48, z = 48, near = 12, look = rnd() * Math.PI * 2;
    if (street) { x = 30 + rnd() * 36; z = 48 + 5 * Math.sin((x - 28) / 6.4) + (rnd() < 0.5 ? 1 : -1) * (s / 2 + g); }
    else if (all.length) { const o = all[Math.floor(rnd() * all.length)], a = rnd() * Math.PI * 2, d = (sizeOf(o) + s) / 2 + g; x = midX(o) + Math.cos(a) * d; z = midZ(o) + Math.sin(a) * d; }
    if (Math.abs(x - 48) > 24 || Math.abs(z - 48) > 24) continue;
    const toward = (tx: number, tz: number) => { const d = Math.hypot(tx - x, tz - z); if (d < near) { near = d; look = Math.atan2(tx - x, tz - z); } };
    w.road.forEach((v, k) => { if (v) toward((k % N) + 0.5, Math.floor(k / N) + 0.5); });
    if (near === 12) for (const o of all) toward(midX(o), midZ(o));
    const a = aimAt(w, s, x, z, 0, look + (rnd() - 0.5) * 0.8);
    if (w.canPlace(kind, 0, 0, s, a.pose) !== null) continue;
    autoRoad(w, w.place(kind, 0, 0, 0, false, 0, false, false, a.by === 'road' ? a.pose : { ...a.pose, yaw: clearYaw(w, a.pose) }));
    break;
  }
  return w;
}

describe('les chemins automatiques d’un village posé librement', () => {
  for (const [name, gap, street] of [['le long d’une rue', [0.6, 1.4], true], ['à quelques cases d’une rue', [2.4, 8], true], ['aéré, sans rue', [2, 5], false], ['serré, sans rue', [0.3, 2], false]] as [string, [number, number], boolean][])
    it(`${name} : une rue à chaque porte, rien dans les murs, aucun angle cassé`, () => {
      let doors = 0, broken = 0, curves = 0;
      for (let seed = 1; seed <= 15; seed++) {
        const w = village(seed, gap, street), all = [...w.buildings.values()], poses = all.map(poseOf);
        expect(all.length).toBe(VILLAGE.length);
        for (const c of w.curves) {
          curves++;
          if (sharpest(c.pts) > BROKEN + 0.1) broken++;
          for (let l = sampleCurve(c.pts), i = 0; i + 1 < l.length; i += 2) for (const p of poses) if (distTo(p, l[i], l[i + 1]) < STREET_MIN - 0.02) throw new Error(`graine ${seed} : un chemin contre un mur en ${l[i]}, ${l[i + 1]}`);
        }
        for (const b of all) if (doorGap(w, b) > 0.75) doors++;
      }
      // (une porte sur trois cents peut rester enfermée dans une cour, bâtie après elle)
      expect(doors).toBeLessThanOrEqual(1);
      expect(broken).toBeLessThanOrEqual(curves * 0.01);
    });

  it('le tout premier bâtiment, tourné ailleurs, reçoit son chemin dès qu’une rue arrive', () => {
    const w = plain(), a = put(w, 'house', 40, 40, Math.PI * 1.1);
    expect(autoRoad(w, a)).toBe(0);
    // le second se relie à la rue que le joueur a tracée un peu plus loin ; le premier aussi
    w.addCurve([30, 47, 40, 46, 52, 47]);
    expect(autoRoad(w, put(w, 'house', 45, 42, 0.2))).toBeGreaterThan(0);
    expect(doorGap(w, a)).toBeLessThan(0.1);
    expect(nets(w)).toBe(1);
  });

  it('entouré de maisons, le réseau ne se rejoint plus : les suivantes se relient entre elles', () => {
    const w = plain();
    w.addCurve([46, 48, 50, 48]);
    // un anneau de maisons mur contre mur autour de la rue
    for (let i = 0, n = 25; i < n; i++) { const a = (i / n) * Math.PI * 2; put(w, 'house', 48 + 4 * Math.cos(a), 48 + 4 * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a))); }
    const b = put(w, 'house', 57, 48, 0);
    expect(autoRoad(w, b)).toBe(0);
    const c = put(w, 'house', 60, 50, Math.PI);
    expect(autoRoad(w, c)).toBeGreaterThan(0);
    expect(doorGap(w, b)).toBeLessThan(0.1);
    expect(doorGap(w, c)).toBeLessThan(0.1);
  });

  it('il rejoint une impasse avant son bout, par le côté : un carrefour, pas un coude, et le bout reste devant la porte', () => {
    const w = plain(), curve = () => w.curves[w.curves.length - 1].pts, tip = () => { const p = curve(), m = p.length; return Math.hypot(p[m - 2] - 48, p[m - 1] - 48); };
    w.addCurve([38, 48, 48, 48]);
    const at = put(w, 'house', 49, 48, -Math.PI / 2);
    expect(beforeDoor(poseOf(at), 0.5)[0]).toBeCloseTo(48);
    // au-delà du bout de la rue, et sur le côté : tout droit, il arriverait en biais sur ce bout
    autoRoad(w, put(w, 'house', 49.5, 52, Math.PI));
    expect(tip()).toBeGreaterThan(0.8);
    expect(tip()).toBeLessThan(3);
    expect(curve()[curve().length - 1]).toBeCloseTo(48, 1);
    expect(at.kind).toBe('house');
  });
  it('dans l’axe d’une impasse, il la prolonge', () => {
    const w = plain();
    w.addCurve([38, 48, 48, 48]);
    autoRoad(w, put(w, 'house', 53, 48, -Math.PI / 2));
    const p = w.curves[w.curves.length - 1].pts;
    expect(Math.hypot(p[p.length - 2] - 48, p[p.length - 1] - 48)).toBeLessThan(0.3);
  });
  it('un hameau de trois bâtiments se relie au village en courbe, pas en escalier', () => {
    const w = plain();
    w.addCurve([30, 56, 48, 57, 66, 56]);
    for (const [x, z, yaw] of [[44, 38, 0.4], [47.5, 39.5, 5.6], [45, 43.2, 3.3]]) autoRoad(w, put(w, 'house', x, z, yaw));
    expect(nets(w)).toBe(1);
    for (let k = 0; k < N * N; k++) if (w.road[k]) expect(w.curveAt(k)).toBeDefined();
  });
});

describe('la porte d’un bâtiment qu’on pose', () => {
  it('au bout d’une impasse déjà fermée, la maison se pose contre le mur d’à côté, ou sous la souris', () => {
    const w = plain(), s = KINDS.baths.size, x = 48 + s / 2 + 0.75;
    put(w, 'baths', 48, 44, 0);
    w.addCurve([36, 48.5, 44, 48, 48, 44 + s / 2 + 0.5]);
    // contre le flanc des thermes : la rue est tout près, mais n'a pas de place pour elle à cet endroit
    let n = 0;
    for (let z = 43.4; z < 45.3; z += 0.1) { const a = aimAt(w, 1, x, z); expect(w.canPlace('house', 0, 0, 1, a.pose), `en ${z}`).toBeNull(); if (a.by === 'wall') n++; }
    expect(n).toBeGreaterThan(5);
  });

  it('ne reste pas face à un mur : elle passe du côté dégagé, un quart de tour plus loin', () => {
    const w = plain();
    w.addCurve([30, 52, 60, 52]);
    put(w, 'workshop', 44, 44, 0);
    const p: Pose = { cx: 45.75, cz: 44, yaw: -Math.PI / 2, s: 1 }, yaw = clearYaw(w, p), f = frontDir(yaw);
    // (l'atelier est à sa gauche : elle regardait son mur)
    expect(Math.abs(f[0] + 1)).toBeGreaterThan(0.5);
    expect(clearYaw(w, { ...p, yaw })).toBe(yaw);
    // et dégagée, elle ne bouge pas
    expect(clearYaw(w, { ...p, yaw: 0.3 })).toBe(0.3);
  });

  it('garde libre la case devant elle, et de quoi y passer', () => {
    // une petite maison à cheval sur quatre cases en prend une, jamais celle de sa porte
    for (let yaw = 0; yaw < 6.28; yaw += 0.1) {
      const w = plain(), b = put(w, 'house', 48, 48, yaw), [x, z] = beforeDoor(poseOf(b), 0.5);
      expect(w.cellsOf(b)).not.toContain(w.ci(Math.floor(x), Math.floor(z)));
      expect(cellsUnder(poseOf(b)).length).toBeGreaterThan(1);
    }
    const w = plain(), b = put(w, 'house', 48, 48, 0.3), [x, z] = beforeDoor(poseOf(b), 0.5), f = frontDir(0.3);
    const facing = (d: number): Pose => ({ cx: x + f[0] * (d + 0.5), cz: z + f[1] * (d + 0.5), yaw: 0.3, s: 1 });
    expect(w.canPlace('house', 0, 0, 1, facing(0.3))).not.toBeNull();
    expect(w.canPlace('house', 0, 0, 1, facing(0.42))).toBeNull();
  });
});
