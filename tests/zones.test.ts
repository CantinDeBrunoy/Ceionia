import { describe, it, expect } from 'vitest';
import { World, N, setMapSize, MOUNTAIN_H } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { KINDS, KindId } from '../src/build/catalog';
import { ZONED, ZoneScan, zoneOrigins, isZoned, nearestCell, nearestSpot } from '../src/build/zones';
import { footprintOrigin } from '../src/build/placement';

/** Le continent des tests, toujours la même graine */
function continent() {
  setMapSize(192);
  const w = new World();
  newWorld(w, 3, 2026);
  w.updateVis();
  return w;
}

describe('emplacements des bâtiments à terrain précis', () => {
  const w = continent();

  it('la liste suit les règles de canPlace : ports, ponton, mine, club alpin, carrière, bûcheron, puits', () => {
    // (et les défenses de l'île du portail : tour de garde, caserne)
    expect(Object.keys(ZONED).sort()).toEqual(['alpine', 'fishmarket', 'harbor', 'lighthouse', 'lumber', 'mine', 'offshore', 'oilwell', 'pier', 'quarry', 'shipyard']);
    expect(isZoned('house')).toBe(false);
  });

  it('chaque emprise trouvée se pose, et elle respecte la contrainte du bâtiment', { timeout: 60000 }, () => {
    for (const kind of ['harbor', 'mine', 'lumber', 'pier'] as KindId[]) {
      const at = zoneOrigins(w, kind), s = KINDS[kind].size;
      expect(at.length, kind).toBeGreaterThan(0);
      for (const k of at) {
        const x = k % N, z = Math.floor(k / N);
        expect(w.canPlace(kind, x, z)).toBeNull();
        if (kind === 'mine') expect(w.flatTarget(x, z, s)).toBeGreaterThanOrEqual(MOUNTAIN_H);
        if (kind === 'harbor' || kind === 'pier') expect(w.nearWater(x, z, s)).toBe(true);
      }
    }
  });

  it('la recherche par tranches trouve les mêmes emprises que d’un seul tenant', () => {
    const sc = new ZoneScan(w, 'mine');
    let frames = 0;
    while (!sc.step(2000)) frames++;
    expect(frames).toBeGreaterThan(1);
    expect(sc.origins).toBe(zoneOrigins(w, 'mine').length);
    // les cases éclairées couvrent exactement les emprises valides
    const s = KINDS.mine.size, cells = new Uint8Array(N * N);
    for (const k of zoneOrigins(w, 'mine')) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) cells[k + j * N + i] = 1;
    expect(Array.from(sc.cells)).toEqual(Array.from(cells));
  });

  it('sans emplacement, le message dit ce qui manque', () => {
    const flat = new World();
    const sc = new ZoneScan(flat, 'mine');
    while (!sc.step(5000));
    expect(sc.origins).toBe(0);
    expect(sc.emptyMessage('Mine')).toMatch(/^Aucun emplacement pour « Mine » : il faut une montagne\./);
  });
  it('« Montrer un endroit possible » : la case de la zone la plus proche de la vue (testeur débutant, 26 nov. 2026)', () => {
    const sc = new ZoneScan(w, 'mine');
    while (!sc.step(5000));
    expect(sc.origins).toBeGreaterThan(0);
    const at = nearestCell(sc.cells, N / 2, N / 2)!;
    expect(sc.cells[at[1] * N + at[0]]).toBe(1);
    // aucune case de la zone n'est plus près
    const d = Math.hypot(at[0] - N / 2, at[1] - N / 2);
    for (let k = 0; k < sc.cells.length; k++) if (sc.cells[k]) expect(Math.hypot((k % N) - N / 2, Math.floor(k / N) - N / 2)).toBeGreaterThanOrEqual(d - 1e-9);
    expect(nearestCell(new Uint8Array(N * N), 3, 3)).toBeNull();
  });
  it('« Montrer un endroit possible » : la vue arrive sur le centre d’une emprise où le fantôme se pose (essai des Enfers, 13 déc. 2026)', () => {
    for (const kind of ['mine', 'shipyard', 'harbor', 'lumber'] as KindId[]) {
      const sc = new ZoneScan(w, kind);
      while (!sc.step(5000));
      if (!sc.origins) continue;
      const s = KINDS[kind].size;
      for (const [x, z] of [[N / 2, N / 2], [10, 10], [N - 20, 30]]) {
        const at = nearestSpot(sc.list, s, x, z)!;
        const o = footprintOrigin(kind, at[0], at[1]);
        expect(w.canPlace(kind, o.x, o.z), kind).toBeNull();
        // un autre, plus loin : jamais le même
        const next = nearestSpot(sc.list, s, at[0], at[1], 3);
        if (next) expect(Math.hypot(next[0] - at[0], next[1] - at[1])).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
