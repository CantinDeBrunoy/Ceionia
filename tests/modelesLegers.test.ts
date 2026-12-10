import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// @ts-expect-error (outil en JavaScript, sans types)
import { readGlb } from '../tools/allege-glb.mjs';

/**
 * Les modèles allégés par `tools/allege-glb.mjs` (10 déc. 2026) : chaque fichier reste un glb bien formé, et ceux sans
 * image se lisent avec le chargeur de three.js, animations comprises
 */
const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const BYTES: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const files = readdirSync('public/models').filter((f) => f.endsWith('.glb'));

describe('modèles allégés', () => {
  it('chaque accesseur tient dans sa vue, chaque vue dans le tampon', () => {
    for (const f of files) {
      const { json, bin } = readGlb(readFileSync(`public/models/${f}`));
      for (const v of json.bufferViews) expect((v.byteOffset ?? 0) + v.byteLength, f).toBeLessThanOrEqual(bin.length);
      for (const a of json.accessors) {
        const v = json.bufferViews[a.bufferView], size = SIZE[a.type] * BYTES[a.componentType];
        expect((a.byteOffset ?? 0) + (a.count - 1) * (v.byteStride ?? size) + size, f).toBeLessThanOrEqual(v.byteLength);
      }
      // (une clé de temps par valeur, pour les pistes linéaires de position, rotation et échelle)
      for (const an of json.animations ?? []) for (const c of an.channels) {
        const s = an.samplers[c.sampler];
        if ((s.interpolation ?? 'LINEAR') === 'LINEAR' && c.target.path !== 'weights') expect(json.accessors[s.input].count, f).toBe(json.accessors[s.output].count);
      }
    }
  });

  it('les bêtes animées se lisent, avec toutes leurs animations', async () => {
    for (const n of ['cow', 'horse', 'fox', 'dog', 'spider']) {
      const buf = readFileSync(`public/models/${n}.glb`);
      const gltf = await new Promise<{ animations: { name: string; duration: number }[] }>((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res as never, rej));
      expect(gltf.animations.length, n).toBeGreaterThanOrEqual(5);
      for (const a of gltf.animations) expect(a.duration, `${n} ${a.name}`).toBeGreaterThan(0);
    }
  });
});
