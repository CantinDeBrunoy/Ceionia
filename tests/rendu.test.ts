import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { World, N, setMapSize, VEG_FOREST, MAX_H, MIN_H } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { raiseVolcano, volcanoRadius } from '../src/world/terraform';
import { KINDS, KIND_ORDER, KindId, sizeOf } from '../src/build/catalog';
import { getModel, ZOO_RESIDENTS } from '../src/render/models';
import { BEAST_KINDS } from '../src/render/beasts';
import { HUMAN } from '../src/render/assets';
import { VegView, WALL_GAP, syncChunks } from '../src/render/vegetation';
import { BuildingView, skylineTier } from '../src/render/buildings';
import { Atmosphere } from '../src/render/atmosphere';
import type { Environment } from '../src/render/env';
import type { AudioEngine } from '../src/audio/audio';
import type { GameTime } from '../src/core/time';
import { makeSeasonState } from '../src/render/season';

/** Le continent des tests, toujours la même graine */
function continent() {
  setMapSize(192);
  syncChunks();
  const w = new World();
  newWorld(w, 3, 2026);
  w.updateVis();
  return w;
}

/**
 * Plafond de triangles d'un modèle selon son emprise : 3 000 pour une case, 4 500 en 2 × 2, 6 500 en 3 × 3 (la place du
 * village : à peine plus de 700 par case)
 */
const CAP: Record<number, number> = { 1: 3000, 2: 4500, 3: 6500 };

/** Portée d'une géométrie autour de son axe vertical */
function reach(g: THREE.BufferGeometry) {
  const p = g.attributes.position;
  let r = 0;
  for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i)));
  return r;
}

describe('rendu', () => {
  it('les modèles restent sur leur parcelle (à la marge près que les arbres laissent libre), à tous les âges', () => {
    // le ponton et le port s'avancent sur l'eau, où rien ne pousse
    const water: KindId[] = ['pier', 'harbor'];
    for (const kind of KIND_ORDER) {
      if (water.includes(kind)) continue;
      const s = KINDS[kind].size;
      for (let age = KINDS[kind].minAge; age < 6; age++)
        for (let v = 0; v < 6; v++) {
          const p = getModel(kind, age, { v, L: false, R: false, F: v % 2 === 0 }).body.attributes.position;
          let out = 0;
          for (let i = 0; i < p.count; i++) out = Math.max(out, Math.abs(p.getX(i)) - s / 2, Math.abs(p.getZ(i)) - s / 2);
          expect(out, `${kind} à l’âge ${age}`).toBeLessThan(WALL_GAP);
        }
    }
  }, 60000);

  it('aucun arbre ne traverse un bâtiment, même quand le temple antique devient une église au Moyen Âge', () => {
    const w = continent();
    // le temple au milieu des bois : la place la plus boisée tout autour
    let best: [number, number] = [0, 0], most = -1;
    for (let z = 20; z < N - 20; z++)
      for (let x = 20; x < N - 20; x++) {
        if (w.canPlace('temple', x, z) !== null) continue;
        let n = 0;
        for (let dz = -1; dz <= 2; dz++) for (let dx = -1; dx <= 2; dx++) if (w.veg[w.ci(x + dx, z + dz)] === VEG_FOREST) n++;
        if (n > most) { most = n; best = [x, z]; }
      }
    expect(most).toBeGreaterThan(8);
    const temple = w.place('temple', best[0], best[1], 0, true, 1, false);
    // quelques maisons à l'orée de la même forêt
    for (const [dx, dz] of [[-3, 0], [3, 1], [0, 3]]) if (w.canPlace('house', best[0] + dx, best[1] + dz) === null) w.place('house', best[0] + dx, best[1] + dz, 0, true, 1, false);
    const veg = new VegView(w);
    veg.applySeason(makeSeasonState());
    // le passage au Moyen Âge : l'église remplace le temple sur la même emprise
    temple.age = 2;
    const blds = [...w.buildings.values()];
    for (const b of blds) for (let j = 0; j < sizeOf(b); j++) for (let i = 0; i < sizeOf(b); i++) expect(w.veg[w.ci(b.x + i, b.z + j)]).toBe(0);
    // chaque arbre (tout ce qui monte à plus de 30 cm) : sa cime ne touche ni l'emprise ni la marge qui l'entoure
    const m = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    let trees = 0;
    veg.group.traverse((o) => {
      if (!(o instanceof THREE.InstancedMesh) || !o.count) return;
      o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox!.max.y < 0.3) return;
      const r0 = reach(o.geometry);
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        m.decompose(pos, q, sc);
        const r = r0 * Math.max(sc.x, sc.z);
        for (const b of blds) {
          const s = sizeOf(b);
          const qx = Math.max(b.x - WALL_GAP, Math.min(b.x + s + WALL_GAP, pos.x)), qz = Math.max(b.z - WALL_GAP, Math.min(b.z + s + WALL_GAP, pos.z));
          if (Math.hypot(pos.x - qx, pos.z - qz) > r + 3) continue;
          trees++;
          expect(Math.hypot(pos.x - qx, pos.z - qz), `${b.kind} en ${b.x}, ${b.z}`).toBeGreaterThanOrEqual(r - 1e-4);
        }
      }
    });
    expect(trees).toBeGreaterThan(20);
  });
});

describe('personnages', () => {
  it('les personnages des bâtiments agrandis (atelier d’avant les bureaux) gardent la taille des habitants', () => {
    // les ouvriers de l'atelier : posé sur quatre cases, il est dessiné pour une puis agrandi, eux non
    // (le temple dès le Moyen Âge, l'éolienne et les bureaux, façon maquette et dessinés pour 2 × 2, ne sont plus agrandis)
    for (const age of [2, 3]) {
      const box = (small: boolean, what: 'crowd' | 'body') => {
        const g = getModel('workshop', age, { v: 0, L: false, R: false, F: true, small })[what]!;
        g.computeBoundingBox();
        return g.boundingBox!.max.y;
      };
      expect(box(false, 'body') / box(true, 'body'), `atelier agrandi à l’âge ${age}`).toBeGreaterThan(1.5);
      expect(box(false, 'crowd')).toBeGreaterThan(HUMAN * 0.8);
      expect(box(false, 'crowd')).toBeLessThan(HUMAN * 1.1);
      expect(box(false, 'crowd')).toBeCloseTo(box(true, 'crowd'), 2);
    }
  });

  it('le temple façon maquette (âges 2 à 5) est dessiné à la taille de ses quatre cases, et tient en petit sur une seule', () => {
    for (let age = 2; age <= 5; age++) {
      const size = (small: boolean) => {
        const g = getModel('temple', age, { v: 0, L: false, R: false, F: true, small }).body;
        g.computeBoundingBox();
        return g.boundingBox!;
      };
      const [big, small] = [size(false), size(true)];
      expect(big.max.x - big.min.x, `largeur à l’âge ${age}`).toBeGreaterThan(1.7);
      expect(big.max.x, `à l’âge ${age}`).toBeLessThan(1.05);
      expect(small.max.x - small.min.x, `petit, à l’âge ${age}`).toBeLessThan(1.05);
    }
  });

  it('la place du village remplit ses 3 × 3 cases à chaque âge, sans géants, sous le plafond ; l’ancienne reste d’une case', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    for (let age = 0; age < 6; age++)
      for (let v = 0; v < 3; v++) {
        const m = getModel('gather', age, { v, L: false, R: false, F: true });
        const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
        if (!m.far) expect(n, `place à l’âge ${age}`).toBeLessThan(CAP[3]);
        // elle s'étend bien sur toute sa parcelle (pas un modèle d'une case au milieu de trois)
        m.body.computeBoundingBox();
        const bb = m.body.boundingBox!;
        expect(Math.min(bb.max.x, -bb.min.x, bb.max.z, -bb.min.z), `place à l’âge ${age}`).toBeGreaterThan(1.25);
        // ses habitants, au milieu agrandi comme autour, ont la taille de ceux qui marchent
        m.crowd!.computeBoundingBox();
        expect(m.crowd!.boundingBox!.max.y, `place à l’âge ${age}`).toBeLessThan(HUMAN * 1.25);
        expect(m.crowd!.boundingBox!.max.y, `place à l’âge ${age}`).toBeGreaterThan(HUMAN * 0.8);
        // le feu de camp d'une ancienne partie, resté en 1 × 1 : le modèle d'une case
        const old = getModel('gather', age, { v, L: false, R: false, F: true, small: true }).body;
        old.computeBoundingBox();
        expect(old.boundingBox!.max.x).toBeLessThan(0.5 + WALL_GAP);
      }
  });
});

describe('maisons et tours', () => {
  /** Une rangée de n maisons accolées, façade au sud, à l'âge voulu ; leurs fiches (clés de modèle) dans l'ordre */
  function terrace(n: number, age: number) {
    const w = continent(), view = new BuildingView(w);
    let x0 = 0, z0 = 0;
    find: for (let z = 20; z < N - 20; z++) for (let x = 20; x < N - 20; x++) {
      for (let i = 0; i < n; i++) if (w.canPlace('house', x + i, z) !== null) continue find;
      x0 = x; z0 = z; break find;
    }
    const ids: number[] = [];
    for (let i = 0; i < n; i++) ids.push(w.place('house', x0 + i, z0, 0, false, age, false).id);
    return ids.map((id) => { const [, , , lrf, row] = view.entries.get(id)!.key.split('|'); return { L: lrf[0] === '1', R: lrf[1] === '1', row }; });
  }

  it('une longue rangée se découpe en blocs de trois maisons au plus, chacun d’une seule couleur de toit', () => {
    const row = terrace(10, 2);
    let len = 1;
    for (let i = 1; i < row.length; i++) {
      // deux voisines s'accordent : accolées des deux côtés, ou séparées par une ruelle
      expect(row[i].L).toBe(row[i - 1].R);
      if (row[i].L) { len++; expect(row[i].row).toBe(row[i - 1].row); }
      else { len = 1; expect(row[i].row).not.toBe(row[i - 1].row); }
      expect(len).toBeLessThanOrEqual(3);
    }
    expect(row.filter((h) => h.L).length).toBeGreaterThan(3);
  });

  it('les maisons du Moyen Âge, aussi détaillées que l’hôtel-Dieu, restent légères : il y en a beaucoup dans un village', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    for (let v = 0; v < 6; v++)
      for (const [L, R, F] of [[false, false, true], [false, false, false], [true, false, true], [true, true, true]]) {
        const m = getModel('house', 2, { v, L, R, F, row: v % 4 });
        expect(tris(m.body) + tris(m.glow), `variante ${v}, ${+L}${+R}${+F}`).toBeLessThan(3000);
      }
  });

  it('la Préhistoire (les six huttes), les puits, l’éclairage et les bâtiments antiques enrichis restent sous le plafond (3 000 triangles par case, 4 500 en 2 × 2)', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    const cases: [KindId, number][] = [];
    for (const kind of KIND_ORDER) if (KINDS[kind].minAge === 0) cases.push([kind, 0]);
    for (const age of [0, 1, 2, 3]) cases.push(['well', age], ['lamp', age]);
    cases.push(['health', 1], ['senate', 1], ['school', 1], ['workshop', 2], ['fire', 2]);
    for (const [kind, age] of cases)
      for (let v = 0; v < (kind === 'house' && age === 0 ? 6 : 3); v++) {
        const m = getModel(kind, age, { v, L: false, R: false, F: true });
        const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + tris(m.rotor?.geo) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
        if (!m.far) expect(n, `${kind} à l’âge ${age}, variante ${v}`).toBeLessThan(CAP[KINDS[kind].size]);
      }
  });

  it('les bâtiments de la Préhistoire (et l’atelier, le bûcheron, la carrière, le rucher antiques) ne reposent pas sur un disque de terre plat', () => {
    // un socle plat se trahit par de grands triangles tournés vers le ciel au ras du sol (les taches de terre battue sont
    // petites) ; l'enclos garde son pré, qui est son sol
    const cases: [KindId, number][] = [];
    for (const kind of KIND_ORDER) if (KINDS[kind].minAge === 0 && kind !== 'pen') cases.push([kind, 0]);
    cases.push(['workshop', 1], ['lumber', 1], ['quarry', 1], ['apiary', 1]);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (const [kind, age] of cases)
      for (let v = 0; v < (kind === 'house' && age === 0 ? 6 : 3); v++) {
        const pos = getModel(kind, age, { v, L: false, R: false, F: true }).body.attributes.position, s = KINDS[kind].size;
        let big = 0;
        for (let t = 0; t + 2 < pos.count; t += 3) {
          a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); c.fromBufferAttribute(pos, t + 2);
          if ((a.y + b.y + c.y) / 3 > 0.03) continue;
          const n = b.clone().sub(a).cross(c.clone().sub(a));
          if (n.y <= 0) continue;
          big = Math.max(big, n.length() / 2 / (s * s));
        }
        expect(big, `${kind} à l’âge ${age}, variante ${v}`).toBeLessThan(0.03);
      }
  });

  it('les bâtiments « Night City » de l’âge futuriste restent sous le plafond (3 000 triangles par case, 4 500 en 2 × 2)', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    const kinds: KindId[] = ['health', 'fire', 'police', 'barber', 'manor', 'theater', 'lab', 'farm', 'temple', 'research', 'vfarm'];
    for (const kind of kinds)
      for (let v = 0; v < 3; v++) {
        const m = getModel(kind, 5, { v, L: false, R: false, F: true });
        const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + tris(m.rotor?.geo) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
        if (!m.far) expect(n, `${kind}, variante ${v}`).toBeLessThan(CAP[KINDS[kind].size]);
      }
  });

  it('les parcs à la française, les maisons modernes et les bâtiments modernes enrichis restent sous le plafond', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    const cases: [KindId, number][] = [['gather', 3], ['gather', 4], ['gather', 5], ['house', 4], ['temple', 4], ['health', 4], ['theater', 4], ['fire', 4], ['police', 4],
      // l'hôpital, l'opéra, la caserne et le poste de police de l'âge industriel, allégés puis enrichis
      ['health', 3], ['theater', 3], ['fire', 3], ['police', 3]];
    for (const [kind, age] of cases)
      for (let v = 0; v < 6; v++) for (const F of [true, false]) {
        const m = getModel(kind, age, { v, L: false, R: false, F });
        const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + tris(m.rotor?.geo) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
        if (!m.far) expect(n, `${kind} à l’âge ${age}, variante ${v}`).toBeLessThan(CAP[KINDS[kind].size]);
      }
  });

  it('le cosmodrome, refait en détail, reste sous 800 triangles par case (l’aéroport est passé façon maquette : maquette.test.ts)', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    for (const [kind, age] of [['spaceport', 5]] as [KindId, number][]) {
      const m = getModel(kind, age, { v: 0, L: false, R: false, F: true });
      const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
      expect(n, `${kind} à l’âge ${age}`).toBeLessThan(800 * KINDS[kind].size ** 2);
    }
  });

  it('le Sénat, détaillé sur ses quatre faces à chaque âge (fronton sculpté, abside, beffroi, jardin), reste léger', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    for (let age = 1; age < 6; age++) {
      const m = getModel('senate', age, { v: 0, L: false, R: false, F: true });
      const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
      // à l'Antiquité, le plafond des 2 × 2 ; ensuite, le palais et son jardin restent sous celui d'une 3 × 3 et demie
      if (!m.far) expect(n, `âge ${age}`).toBeLessThan(age === 1 ? CAP[2] : 7500);
    }
  });

  it('le château d’eau, détaillé à chaque âge, reste sous 4 000 triangles (girouette, drone et personnages compris)', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    for (let age = 3; age < 6; age++) {
      const m = getModel('watertower', age, { v: 0, L: false, R: false, F: true });
      const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
      if (!m.far) expect(n, `âge ${age}`).toBeLessThan(4000);
    }
  });

  it('le zoo (3 × 3) reste sous 3 000 triangles par case, et chaque pensionnaire a ses places dans la parcelle', () => {
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    expect(KINDS.zoo.size).toBe(3);
    expect(KINDS.zoo.minAge).toBe(4);
    for (const age of [4, 5]) {
      const m = getModel('zoo', age, { v: 0, L: false, R: false, F: true });
      const n = tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0);
      expect(n, `âge ${age}`).toBeLessThan(3000 * 9);
      expect(n, `âge ${age}`).toBeGreaterThan(4000);
    }
    // éléphant, girafe, ours, crocodile, tortue et lézard
    expect(new Set(ZOO_RESIDENTS.map((r) => r.kind)).size).toBe(6);
    for (const r of ZOO_RESIDENTS) {
      expect(BEAST_KINDS.has(r.kind)).toBe(true);
      for (const [x, z] of r.spots) { expect(Math.abs(x)).toBeLessThan(1.4); expect(Math.abs(z)).toBeLessThan(1.4); }
    }
  });

  it('Night City : à l’âge futuriste, les bâtiments sont nettement plus hauts qu’à l’âge moderne, sans écraser leurs voisins', () => {
    const top = (kind: KindId, age: number, tier?: number) => {
      let h = 0;
      for (let v = 0; v < 6; v++) {
        const g = getModel(kind, age, { v, L: false, R: false, F: v % 2 === 0, tier }).body;
        g.computeBoundingBox();
        h = Math.max(h, g.boundingBox!.max.y);
      }
      return h;
    };
    // de 1,5 à 3,5 fois la hauteur moderne (le dôme des arts remplace un clocher déjà haut : il le dépasse seulement)
    for (const kind of ['health', 'police', 'fire', 'tavern', 'barber', 'lab', 'manor', 'theater', 'baths', 'school', 'farm', 'watertower', 'carworks'] as KindId[]) {
      const k = top(kind, 5) / top(kind, 4);
      expect(k, kind).toBeGreaterThan(1.5);
      expect(k, kind).toBeLessThan(3.5);
    }
    expect(top('temple', 5)).toBeGreaterThan(top('temple', 4) * 1.3);
    // les maisons deviennent de vraies tours, même au plus bas de la ligne d'horizon ; les bureaux aussi
    const house4 = top('house', 4);
    expect(top('house', 5, 0)).toBeGreaterThan(house4 * 1.6);
    expect(top('house', 5, 3)).toBeLessThan(house4 * 4.2);
    expect(top('workshop', 5, 0)).toBeGreaterThan(top('workshop', 4) * 1.8);
    // l'arcologie, l'icône de l'âge, domine les plus hauts gratte-ciel
    expect(top('arcology', 5)).toBeGreaterThan(top('house', 5, 3) * 1.3);
    // les gratte-ciel restent légers : 3 000 triangles pour les immeubles et les tours, 4 000 pour les grandes tours et les
    // gratte-ciel (moins nombreux), passerelles et enseignes comprises
    const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
    for (let tier = 0; tier < 4; tier++) for (let v = 0; v < 6; v++) for (const [L, R] of [[false, false], [true, true]]) {
      const m = getModel('house', 5, { v, L, R, F: v % 2 === 0, tier });
      expect(tris(m.body) + tris(m.glow), `rang ${tier}, variante ${v}`).toBeLessThan(tier < 2 ? 3000 : 4000);
    }
  });

  it('les tours futuristes n’ont pas toutes la même hauteur : la ville a une ligne d’horizon', () => {
    const tops = new Set<number>();
    let lo = Infinity, hi = 0;
    for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z += 7) {
      const tier = skylineTier(x, z), g = getModel('house', 5, { v: (x * 7 + z) % 6, L: false, R: false, F: true, tier }).body;
      g.computeBoundingBox();
      const h = Math.round(g.boundingBox!.max.y * 10) / 10;
      tops.add(h); lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    expect(tops.size).toBeGreaterThan(6);
    expect(hi / lo).toBeGreaterThan(2);
  });
});

describe('ciel', () => {
  it('pas d’arc-en-ciel sous la neige : ni quand la pluie tourne à la neige, ni quand il se met à neiger pendant qu’il brille', () => {
    const w = continent();
    const atm = new Atmosphere(w, null as unknown as AudioEngine);
    const focus = new THREE.Vector3(100, 0, 100), cam = new THREE.PerspectiveCamera(50, 1.5, 0.1, 500);
    cam.position.set(100, 30, 130); cam.lookAt(focus);
    // (pas d'orage : la pluie reste sous le seuil des éclairs)
    const env = { weatherKind: 'clear', wantKind: 'clear', weatherK: 0, rainK: 0, daylight: 1, night: 0, show: { rain: true, snow: true, fog: true }, shownRain: 0, shownFog: 0, shownOvercast: 0 } as unknown as Environment;
    const time = { hour: 11, season: 1, days: 3, frac: 0.3 } as unknown as GameTime, s = makeSeasonState();
    const bowT = () => (atm as unknown as { bowT: number }).bowT;
    // le temps qu'il fait, celui qui vient, et l'avancée de la transition
    const run = (sec: number, kind: string, want: string, k: number) => {
      Object.assign(env, { weatherKind: kind, wantKind: want, weatherK: k, rainK: kind === 'rain' ? k * 0.5 : 0, shownRain: kind === 'rain' ? k : 0, shownOvercast: kind === 'clear' ? 0 : k });
      for (let t = 0; t < sec; t += 0.1) atm.update(0.1, time, s, env, cam, focus);
    };
    // la pluie cesse, le soleil revient : l'arc-en-ciel
    run(3, 'rain', 'rain', 1); run(1, 'rain', 'clear', 0.3); run(1, 'clear', 'clear', 0);
    expect(bowT()).toBeGreaterThan(30);
    // il se met à neiger : il s'efface en quelques secondes
    run(1, 'clear', 'snow', 0); run(7, 'snow', 'snow', 1);
    expect(bowT()).toBe(0);
    // la pluie tourne à la neige : il ne paraît pas
    run(3, 'rain', 'rain', 1); run(2, 'rain', 'snow', 0.3);
    expect(bowT()).toBe(0);
    run(10, 'snow', 'snow', 1);
    expect(bowT()).toBe(0);
  });

  it('l’arc-en-ciel se tient derrière l’île, jamais devant, et s’efface quand on la voit de très loin', () => {
    const w = continent();
    const atm = new Atmosphere(w, null as unknown as AudioEngine);
    const env = { weatherKind: 'clear', wantKind: 'clear', weatherK: 0, rainK: 0, daylight: 1, night: 0, show: { rain: true, snow: true, fog: true }, shownRain: 0, shownFog: 0, shownOvercast: 0 } as unknown as Environment;
    const time = { hour: 11, season: 1, days: 3, frac: 0.3 } as unknown as GameTime, s = makeSeasonState();
    const bow = (atm as unknown as { bow: THREE.Mesh }).bow;
    const focus = new THREE.Vector3(N / 2, 0, N / 2), cam = new THREE.PerspectiveCamera(38, 1.5, 0.1, 2000);
    // vue basse qui montre le ciel, à une distance donnée du milieu de l'île
    const look = (d: number) => {
      cam.position.set(N / 2, d * Math.sin(0.15), N / 2 + d * Math.cos(0.15)); cam.lookAt(focus); cam.updateMatrixWorld();
      (atm as unknown as { bowT: number }).bowT = 30;
      atm.update(0.1, time, s, env, cam, focus);
    };
    for (const d of [0.3 * N, N, 1.3 * N]) {
      look(d);
      expect(bow.visible).toBe(true);
      // plus loin que le bord de l'île vu d'ici (le relief le cache au lieu qu'il passe devant)
      expect(Math.hypot(bow.position.x - cam.position.x, bow.position.z - cam.position.z)).toBeGreaterThan(d + N / 2);
    }
    // l'île vue comme un plateau flottant : plus d'arc-en-ciel autour d'elle
    look(2.4 * N);
    expect(bow.visible).toBe(false);
  });
});

/** L'ancienne forme du volcan (cône lisse), telle qu'elle était avant les ravines des grands volcans */
function oldVolcano(world: World, wx: number, wz: number, radius: number) {
  wx = Math.min(N - 1, Math.floor(wx)) + 0.5; wz = Math.min(N - 1, Math.floor(wz)) + 0.5;
  const R = volcanoRadius(radius), H = R * 1.6, crater = Math.max(1.5, R * 0.25), pit = 1.2 + H * 0.1;
  const base = Math.max(0.3, world.cellAvg(Math.min(N - 1, Math.floor(wx)), Math.min(N - 1, Math.floor(wz))));
  const rim = base + H * Math.pow(1 - (crater + 0.8) / R, 1.6), inner = crater - Math.min(0.6, Math.max(0, (R - 9) * 0.1));
  for (let z = Math.max(0, Math.floor(wz - R)); z <= Math.min(N, Math.ceil(wz + R)); z++)
    for (let x = Math.max(0, Math.floor(wx - R)); x <= Math.min(N, Math.ceil(wx + R)); x++) {
      const d = Math.hypot(x - wx, z - wz);
      if (d > R) continue;
      const i = world.vi(x, z), h = world.heights[i];
      const nh = d < inner ? rim - pit * Math.min(1, (1 - (d / inner) ** 2) * 1.6) : d < crater ? rim : Math.max(h, Math.min(rim, base + H * Math.pow(1 - d / R, 1.6)));
      world.heights[i] = Math.min(MAX_H, Math.max(MIN_H, nh));
    }
}

describe('volcan', () => {
  it('le volcan de la carte et les volcans des petits pinceaux gardent exactement leur forme', () => {
    const w = continent();
    for (const [x, z, r] of [[60, 60, 1], [100, 120, 3], [140, 60, 5.5]]) {
      const ref = w.heights.slice();
      raiseVolcano(w, x, z, r);
      const before = w.heights.slice();
      w.heights.set(ref);
      oldVolcano(w, x, z, r);
      expect(Array.from(w.heights)).toEqual(Array.from(before));
    }
  });

  it('un grand volcan a un cratère net, des ravines sur ses flancs et pas de sommet écrêté', () => {
    const w = continent();
    const x = 100, z = 100, r = 8, R = volcanoRadius(r);
    raiseVolcano(w, x, z, r);
    // (le relief affiché, lissé : c'est lui qui doit garder les ravines)
    w.updateVis();
    const at = (d: number, a: number) => w.hAt(x + 0.5 + Math.cos(a) * d, z + 0.5 + Math.sin(a) * d);
    let top = -Infinity;
    for (let j = z - R; j <= z + R; j++) for (let i = x - R; i <= x + R; i++) top = Math.max(top, w.h(i, j));
    // le bord reste sous le plafond du relief : plus de dôme plat
    expect(top).toBeLessThan(MAX_H - 0.5);
    // le cratère : un fond bien plus bas que le bord
    let rim = -Infinity;
    for (let a = 0; a < 6.28; a += 0.2) rim = Math.max(rim, at(R * 0.22, a));
    expect(rim - w.hAt(x + 0.5, z + 0.5)).toBeGreaterThan(2.5);
    // à mi-pente, des ravines et des arêtes : la hauteur varie nettement en faisant le tour
    let lo = Infinity, hi = -Infinity;
    for (let a = 0; a < 6.28; a += 0.05) { const h = at(R * 0.5, a); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    expect(hi - lo).toBeGreaterThan(1.2);
    // et les flancs sont concaves : à mi-chemin du bord au pied, bien moins haut qu'un cône droit
    const mid = at((R * 0.22 + R) / 2, 0.3), foot = at(R, 0.3);
    expect(mid).toBeLessThan((rim + foot) / 2);
  });
});
