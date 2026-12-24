import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { getModel, setModelAlly } from '../src/render/models';
import { setTale } from '../src/story/tale';
import { KINDS, type KindId } from '../src/build/catalog';

/**
 * Les bâtiments du joueur chez son allié, au style de chacun des trois alliés (les Septi : la place `asie`, sur la carte des
 * pirates). Les plafonds de triangles et la version de loin sont vérifiés par `maquette.test.ts`
 */
const ALLIED: KindId[] = ['allyBarracks', 'allyShipyard', 'allyHospital', 'merchantPort', 'exchangeHall', 'commonSchool', 'dispensary', 'researchCenter', 'gamesSite'];

describe('modèles de la concession', () => {
  for (const kind of ALLIED)
    it(`${kind} : sans NaN, sur sa parcelle, sans dalle pleine, chez les trois alliés`, () => {
      const size = KINDS[kind].size;
      for (const ally of ['orient', 'asie', 'septi']) {
        setModelAlly(ally === 'orient' ? 'orient' : 'asie');
        setTale(ally === 'septi' ? { isles: { kind: 'pirates' } } as never : null);
        try {
          for (let age = KINDS[kind].minAge; age <= 5; age++) {
            const m = getModel(kind, age, { v: 0, L: false, R: false, F: true }), label = `${kind}, ${ally}, âge ${age}`;
            let out = 0, nan = false;
            for (const g of [m.body, m.glow, m.crowd, ...(m.sways ?? []).flatMap((w) => [w.geo, w.glow])]) {
              if (!g) continue;
              for (const n of ['position', 'color']) { const a = g.attributes[n]?.array as Float32Array | undefined; if (a) for (const x of a) if (!Number.isFinite(x)) nan = true; }
              if (g !== m.body) continue;
              const pos = g.attributes.position;
              for (let i = 0; i < pos.count; i++) out = Math.max(out, Math.abs(pos.getX(i)) - size / 2, Math.abs(pos.getZ(i)) - size / 2);
            }
            expect(nan, label).toBe(false);
            expect(out, label).toBeLessThan(0.16);
            // pas de socle plat : aucun grand triangle tourné vers le ciel au ras du sol
            const pos = m.body.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
            let big = 0;
            for (let t = 0; t + 2 < pos.count; t += 3) {
              a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); c.fromBufferAttribute(pos, t + 2);
              if ((a.y + b.y + c.y) / 3 > 0.03) continue;
              const n = b.clone().sub(a).cross(c.clone().sub(a));
              if (n.y > 0) big = Math.max(big, n.length() / 2 / (size * size));
            }
            expect(big, label).toBeLessThan(0.03);
          }
        } finally { setModelAlly(null); setTale(null); }
      }
    });
});
