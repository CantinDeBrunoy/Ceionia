import { beforeEach, describe, expect, it } from 'vitest';
import { World, setMapSize } from '../src/world/world';
import { RoadView } from '../src/render/roads';

beforeEach(() => setMapSize(48));
/** Les traits peints sur les routes modernes d'un terrain (milieu de chaque triangle), avec les routes de `f` */
function traits(f: (w: World) => void, slope = 0) {
  const w = new World();
  for (let i = 0; i < w.heights.length; i++) w.heights[i] = 1 + (i % 49) * slope;
  w.updateVis();
  f(w);
  const v = new RoadView(w);
  v.rebuild(4, 0);
  const p = (v as unknown as { marks: { geometry: { attributes: { position: { array: Float32Array } } } } }).marks.geometry.attributes.position.array, out: [number, number][] = [];
  for (let i = 0; i < p.length; i += 9) out.push([(p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3]);
  return { at: (x: number, z: number, rx: number, rz: number) => out.filter(([a, b]) => Math.abs(a - x) < rx && Math.abs(b - z) < rz).length, w, p };
}

describe('les traits peints des routes modernes en courbe', () => {
  it('au carrefour, ceux de la rue qui arrive s’arrêtent, et la ligne de rive de l’autre s’ouvre', () => {
    const { at } = traits((w) => { w.addCurve([16, 20, 28, 20]); w.addCurve([22.3, 26, 22.3, 20]); });
    // la rue droite : son axe et sa rive d'en face continuent, sa rive de ce côté s'ouvre
    expect(at(22.3, 20, 0.6, 0.02)).toBeGreaterThan(0);
    expect(at(22.3, 19.72, 0.25, 0.02)).toBeGreaterThan(3);
    expect(at(22.3, 20.28, 0.22, 0.02)).toBe(0);
    // rien de l'autre rue sur sa chaussée, ni axe ni rives, mais elles vont jusqu'à elle
    expect(at(22.3, 20.13, 0.35, 0.1)).toBe(0);
    expect(at(22.02, 20.5, 0.03, 0.15)).toBeGreaterThan(1);
  });
  it('une rue qui arrive en biais ouvre la rive sur toute sa largeur, d’un côté comme de l’autre', () => {
    for (const dx of [4, -4]) {
      const { at } = traits((w) => { w.addCurve([14, 20, 30, 20]); w.addCurve([22.3 + dx, 26, 22.3, 20]); });
      // (largeur de l'ouverture : la chaussée qui arrive, coupée en biais par la ligne de rive)
      const k = Math.hypot(dx, 6) / 6, mid = 22.3 + (0.28 * dx) / 6;
      expect(at(mid, 20.28, 0.27 * k, 0.02), `en biais, ${dx}`).toBe(0);
      expect(at(mid - 0.5 * k, 20.28, 0.12, 0.02)).toBeGreaterThan(1);
      expect(at(mid + 0.5 * k, 20.28, 0.12, 0.02)).toBeGreaterThan(1);
      for (let x = 21; x < 24; x += 0.1) expect(at(x, 19.72, 0.08, 0.02)).toBeGreaterThan(0);
    }
  });
  it('deux rues qui se croisent laissent le milieu nu', () => {
    const { at } = traits((w) => { w.addCurve([16, 20.2, 28, 20.2]); w.addCurve([22.3, 26, 22.3, 14]); });
    expect(at(22.3, 20.2, 0.26, 0.26)).toBe(0);
    expect(at(22.3, 21, 0.4, 0.4)).toBeGreaterThan(0);
  });
  it('une rue qui en prolonge une autre garde ses lignes d’un seul tenant', () => {
    const { at } = traits((w) => { w.addCurve([16, 20.2, 22.3, 20.2]); w.addCurve([28, 20.2, 22.3, 20.2]); });
    for (const z of [19.92, 20.48]) for (let x = 18; x < 26; x += 0.1) expect(at(x, z, 0.08, 0.02), `en ${x}, ${z}`).toBeGreaterThan(0);
  });
  it('une courbe qui arrive sur une rue droite de la grille ne lui coupe pas ses lignes', () => {
    const { at } = traits((w) => { for (let x = 14; x <= 30; x++) w.setRoad(x, 20, true); w.addCurve([22.5, 26, 22.5, 20.5]); });
    for (let x = 16; x < 28; x += 0.5) expect(at(x, 20.22, 0.3, 0.03), `rive en ${x}`).toBeGreaterThan(0);
    expect(at(22.5, 20.78, 0.2, 0.03)).toBe(0);
    expect(at(22.5, 20.65, 0.1, 0.1)).toBe(0);
  });
  it('sur une pente, chaque trait touche le sol à ses deux bouts', () => {
    const { p, w } = traits((v) => { v.addCurve([16, 20.2, 28, 22.2]); }, 0.05);
    let n = 0;
    for (let i = 0; i < p.length; i += 3) { n++; expect(Math.abs(p[i + 1] - w.hAt(p[i], p[i + 2]) - 0.024)).toBeLessThan(0.004); }
    expect(n).toBeGreaterThan(100);
  });
});
