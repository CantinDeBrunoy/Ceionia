import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { getModel } from '../src/render/models';
import { Parts } from '../src/render/parts';
import { KINDS } from '../src/build/catalog';
import { civDone, setCiv } from '../src/civ';
import { MAHINA_MAQUETTES } from '../src/render/models/mahina/maquette';

/**
 * Les bâtiments mahina refaits à la norme de détail (`src/render/models/mahina/maquette/`) : les mêmes exigences que nos
 * bâtiments façon maquette (`maquette.test.ts`). Rien à ajouter ici pour un nouveau modèle : la liste vient des fichiers
 */
let missing = 0;
for (const m of ['add', 'water'] as const) {
  const orig = Parts.prototype[m] as (...a: unknown[]) => void;
  Parts.prototype[m] = function (this: Parts, ...a: unknown[]) { if (!Number.isFinite(a[4])) missing++; orig.apply(this, a); } as never;
}
const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
/** Plafond de près selon l'emprise, sauf plafond à lui (`cap`, pour le fort) */
const CAP: Record<number, number> = { 1: 6500, 2: 6500, 3: 9500, 4: 12500, 6: 12500 };
// ce que ces bâtiments avancent sur l'eau (le ponton), de loin
const OVER: Record<string, number> = { pier: 0.35, harbor: 1.4 };

afterEach(() => setCiv('europe'));

describe('bâtiments mahina à la norme de détail', () => {
  it('chaque sorte dans un seul fichier, à la taille du catalogue, pour des paires que les Mahina ont à eux', () => {
    expect(new Set(MAHINA_MAQUETTES.map(([k]) => k)).size).toBe(MAHINA_MAQUETTES.length);
    for (const [k, m] of MAHINA_MAQUETTES) {
      expect(m.size, k).toBe(KINDS[k].size);
      for (const a of Object.keys(m.ages)) expect(civDone('polynesiens', k, +a), `${k} à l’âge ${a} : à déclarer dans src/civ-mahina`).toBe(true);
    }
  });

  for (const [kind, { size, ages, cap = CAP[size] }] of MAHINA_MAQUETTES)
    it(`${kind} : sous ${cap} triangles de près, une version de loin légère, sur sa parcelle`, () => {
      setCiv('polynesiens');
      for (const age of Object.keys(ages).map(Number))
        for (let v = 5; v >= 0; v--) {
          missing = 0;
          const m = getModel(kind, age, { v, L: false, R: false, F: true }), label = `${kind} à l’âge ${age}, variante ${v}`;
          const near = tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0) + tris(m.rotor?.geo);
          expect(missing, `${label} : pièces sans couleur`).toBe(0);
          expect(near, label).toBeLessThan(cap);
          expect(m.far, label).toBeTruthy();
          expect(tris(m.far!.body) + tris(m.far!.glow), label).toBeLessThan(Math.min(1500, near / 4));
          const p = m.far!.body.attributes.position;
          for (let i = 0; i < p.count; i++) expect(Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))), label).toBeLessThan(size / 2 + 0.02 + (OVER[kind] ?? 0));
        }
    });
});
