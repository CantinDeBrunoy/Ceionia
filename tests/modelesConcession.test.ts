import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { getModel, setModelAlly } from '../src/render/models';
import { setTale } from '../src/sim/tale';
import { KINDS, type KindId } from '../src/build/catalog';

/**
 * Les bâtiments du joueur chez son allié, au style de chacun des trois alliés (les Septi : la place `asie`, sur la carte des
 * pirates). Les plafonds de triangles et la version de loin sont vérifiés par `maquette.test.ts`
 */
const ALLIED: KindId[] = ['allyBarracks', 'allyShipyard', 'allyHospital', 'merchantPort', 'exchangeHall', 'commonSchool', 'dispensary', 'researchCenter', 'gamesSite'];

describe('modèles de la concession', () => {
  for (const kind of ALLIED)
    it(`${kind} : sans NaN, sur sa parcelle, sans dalle verte, chez les trois alliés`, () => {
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
            // pas de dalle verte sous le bâtiment (retour de l'auteur, nov. 2026) : une cour pavée ou en terre battue est un sol
            // utile, un grand triangle vert au ras du sol est un socle
            const pos = m.body.attributes.position, col = m.body.attributes.color, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
            let green = 0;
            for (let t = 0; t + 2 < pos.count; t += 3) {
              a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); c.fromBufferAttribute(pos, t + 2);
              if ((a.y + b.y + c.y) / 3 > 0.03 || col.getY(t) < 1.15 * Math.max(col.getX(t), col.getZ(t))) continue;
              const n = b.clone().sub(a).cross(c.clone().sub(a));
              if (n.y > 0) green = Math.max(green, n.length() / 2 / (size * size));
            }
            expect(green, label).toBeLessThan(0.03);
          }
        } finally { setModelAlly(null); setTale(null); }
      }
    });
});
