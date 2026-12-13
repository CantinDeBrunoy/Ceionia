import * as THREE from 'three';
import type { World } from '../world/world';
import { VEG_FOREST, VEG_ROCKS, SEA, N } from '../world/world';
import { septiLands, landsCells, type LandSpot, type SeptiLands } from '../world/septiLands';
import { SEPTI_FALLS } from '../world/archipelago';
import { GeoBatch } from './batch';
import { mats, mergeLit } from './materials';
import { landGeo, LAND_SCALE, LAND_VARIANTS } from './models/septiLands';
import { giantFallsGeo, fallsWaterMat, SPLASH_U } from './giantFalls';
import { RuinSmoke } from './isleRuins';

/**
 * Les terres des Septi, hors de leur village (`world/septiLands.ts`, `docs/iles.md`) : les hameaux, leurs sentiers, le marae,
 * la tour de guet, le tiki, les pêcheurs du lagon, la cascade du lac (la chute d'eau des Mahina en plus petit, `giantFalls.ts`).
 * Tout dans un seul lot de géométries (`GeoBatch`, un appel de dessin), sauf l'eau de la cascade (deux maillages animés) et
 * les fumées des fours. L'eau du lac et son ruisseau sont ceux des eaux de montagne (`streams.ts`). Les cases suivent l'âge des modèles
 * du village
 */

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
/** Distance de la caméra sous laquelle les fumées montent */
const SMOKE_DIST = 120;

export class SeptiLandsView {
  group = new THREE.Group();
  private batch = new GeoBatch(mats.lit, 512, 1 << 18);
  private pieces: { inst: number; geo: THREE.BufferGeometry; own: boolean }[] = [];
  private smoke = new RuinSmoke(0xeeeae2, 0.32);
  /** la bruine au pied de la chute */
  private mist = new RuinSmoke(0xf2fafa, 0.45);
  private water: THREE.Mesh[] = [];
  private time = { value: 0 };
  private flow = { value: 0.45 };
  private age = -1;
  private visVersion = -1;
  /** niveau de l'eau où la chute est posée */
  private waterY = NaN;
  private geos = new Map<string, THREE.BufferGeometry | null>();
  readonly lands: SeptiLands | null;

  constructor(private world: World) {
    this.lands = septiLands(world);
    this.group.add(this.batch.mesh, this.smoke.group, this.mist.group);
    if (this.lands) this.clearGround(this.lands);
  }

  /** Ni forêt ni rochers sous les hameaux, le long des sentiers, dans le lac et au pied de la chute (comme les villes) */
  private clearGround(L: SeptiLands) {
    const w = this.world;
    for (const k of landsCells(w, L))
      if (w.veg[k] === VEG_FOREST || w.veg[k] === VEG_ROCKS) { const x = k % N, z = Math.floor(k / N); w.veg[k] = 0; w.markVeg(x, z, x, z); w.vegDirty = true; }
    // (les sentiers : ni herbe haute ni cailloux dessus, comme les rues des villes, `World.town`)
    const town = w.town ?? new Uint8Array(N * N);
    const bare = (x: number, z: number) => { const cx = Math.floor(x), cz = Math.floor(z); if (w.inCells(cx, cz)) { town[w.ci(cx, cz)] = 1; w.markVeg(cx, cz, cx, cz); } };
    for (const p of L.paths) for (const [x, z] of p) bare(x, z);
    // (et sur le marae, au pied de la tour, autour du tiki)
    for (const s of L.spots) if (s.kind === 'marae' || s.kind === 'watch' || s.kind === 'tiki')
      for (let dz = -s.d / 2 - 0.5; dz <= s.d / 2 + 0.5; dz += 0.5) for (let dx = -s.w / 2 - 0.5; dx <= s.w / 2 + 0.5; dx += 0.5) bare(s.x + dx, s.z + dz);
    w.town = town;
    w.vegDirty = true;
  }

  private h(x: number, z: number) { return this.world.hAt(x, z); }

  /** La géométrie d'un objet : un lot du village (à l'âge de ses modèles) ou un objet des terres, en cache */
  private geoOf(s: LandSpot, age: number) {
    const key = s.kind === 'house' ? `${s.kind}|${age}|${s.v % LAND_VARIANTS}` : `${s.kind}|${s.v % LAND_VARIANTS}`;
    if (this.geos.has(key)) return this.geos.get(key)!;
    const b = landGeo(s.kind, s.v % LAND_VARIANTS, age).build();
    const g = mergeLit(b.body, b.glow), k = LAND_SCALE[s.kind];
    if (g && k) g.scale(k, k, k);
    this.geos.set(key, g);
    return g;
  }

  /** Hauteur où poser un objet : au-dessus de la plus grande part de son emprise (l'eau pour une pirogue du lagon) */
  private yOf(s: LandSpot) {
    if (s.kind === 'boat') return SEA + 0.01;
    const c = Math.cos(s.rot), n = Math.sin(s.rot), hs: number[] = [];
    for (const [u, v] of [[0, 0], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) hs.push(this.h(s.x + u * s.w * c + v * s.d * n, s.z - u * s.w * n + v * s.d * c));
    hs.sort((a, b) => a - b);
    return s.kind === 'garden' ? hs[2] - 0.01 : Math.max(hs[2], hs[4] - 0.18);
  }

  private add(geo: THREE.BufferGeometry, x: number, y: number, z: number, rot: number, k = 1, own = false) {
    const inst = this.batch.add(geo);
    if (inst < 0) { if (own) geo.dispose(); return; }
    _q.setFromAxisAngle(_up, rot); _p.set(x, y, z); _s.set(k, k, k);
    this.batch.setMatrix(inst, _m.compose(_p, _q, _s));
    this.pieces.push({ inst, geo, own });
  }

  /** Tout se repose : à un nouvel âge des modèles, ou quand le relief change */
  private build(age: number) {
    for (const pc of this.pieces) { this.batch.remove(pc.inst, pc.geo); if (pc.own) pc.geo.dispose(); }
    this.pieces = [];
    for (const m of this.water) { this.group.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    this.water = [];
    this.smoke.clear();
    this.mist.clear();
    const L = this.lands;
    if (!L) return;
    let sid = 0;
    for (const s of L.spots) {
      const g = this.geoOf(s, age);
      if (!g) continue;
      const y = this.yOf(s);
      this.add(g, s.x, y, s.z, s.rot);
      // (la fumée des fours : un mince filet)
      if (s.kind === 'oven') this.smoke.start(sid++, s.x, y + 0.08, s.z, 0.18);
    }
    const trail = this.trails(L);
    if (trail) this.add(trail, 0, 0, 0, 0, 1, true);
    if (L.falls && L.lake) this.buildFalls(L.falls, this.waterY = this.waterLevel(L));
  }

  /** Les sentiers : des rubans de terre battue drapés sur le relief, de largeur changeante */
  private trails(L: SeptiLands) {
    const pos: number[] = [], col: number[] = [], nor: number[] = [], c = new THREE.Color();
    L.paths.forEach((p, pi) => {
      for (let i = 0; i < p.length - 1; i++) {
        const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / len, nz = (bx - ax) / len;
        const wa = 0.42 + 0.12 * Math.sin(i * 0.7 + pi), wb = 0.42 + 0.12 * Math.sin((i + 1) * 0.7 + pi);
        const q = [[ax + nx * wa, az + nz * wa], [ax - nx * wa, az - nz * wa], [bx - nx * wb, bz - nz * wb], [bx + nx * wb, bz + nz * wb]];
        const y = q.map(([x, z]) => this.h(x, z) + 0.025);
        c.setHex(i % 5 === 2 ? 0xcab184 : 0xd8c49a);
        for (const t of [0, 2, 1, 0, 3, 2]) { pos.push(q[t][0], y[t], q[t][1]); nor.push(0, 1, 0); col.push(c.r, c.g, c.b); }
      }
    });
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const out = mergeLit(g, null);
    if (out !== g) g.dispose();
    return out;
  }

  /**
   * La cascade : la chute d'eau des Mahina à l'échelle `SEPTI_FALLS`, sa pierre et son feuillage dans le lot, son eau animée
   * à part. Elle tombe dans une anse du lac (`septiLake`) : son pied est à la surface de l'eau, l'écume flotte dessus
   */
  private buildFalls(f: { x: number; z: number; gap: number }, water: number) {
    const k = SEPTI_FALLS, foot = water;
    const geo = giantFallsGeo((x, z) => (this.h(f.x + x * k, f.z + z * k) - foot) / k, f.gap, 31, true);
    // (le feuillage prend la palette du grand arbre de l'été, que la chute des Mahina reçoit de son matériau ; les fougères, un vert de fougère)
    const tints = [0x91bf4f, 0x7bb239, 0x68a236, 0xa7c663].map((c) => new THREE.Color(c)), fern = new THREE.Color(0x5f9a3e);
    const parts: [THREE.BufferGeometry, THREE.Color | null][] = [[geo.rock, null], ...geo.greens.map((g, i) => [g, tints[i % 4]] as [THREE.BufferGeometry, THREE.Color]), [geo.ferns, fern]];
    for (const [g, tint] of parts) {
      const n = g.attributes.position.count;
      if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      if (tint) { const a = g.attributes.color; for (let i = 0; i < n; i++) a.setXYZ(i, a.getX(i) * tint.r, a.getY(i) * tint.g, a.getZ(i) * tint.b); }
      if (!g.attributes.normal) g.computeVertexNormals();
      const m = mergeLit(g, null);
      if (m !== g) g.dispose();
      if (m) this.add(m, f.x, foot, f.z, 0, k, true);
    }
    for (const [g, kind] of [[geo.falls, 'fall'], [geo.pool, 'foam']] as const) {
      const mesh = new THREE.Mesh(g, fallsWaterMat(kind, this.time, this.flow));
      mesh.position.set(f.x, foot, f.z);
      mesh.scale.setScalar(k);
      mesh.castShadow = false;
      mesh.renderOrder = kind === 'foam' ? 3 : 2;
      this.group.add(mesh);
      this.water.push(mesh);
    }
    // la bruine où le voile frappe l'eau
    const u = SPLASH_U * k;
    this.mist.start(0, f.x + Math.cos(f.gap) * u, foot, f.z + Math.sin(f.gap) * u, 0.3);
  }

  /** Niveau de l'eau du lac des Septi : celui de `Streams` (`World.lakeLevel`) une fois calculé, sinon le rebord du creux */
  private waterLevel(L: SeptiLands) {
    const lk = L.lake!, w = this.world, k = w.ci(Math.floor(lk.x), Math.floor(lk.z));
    return w.lake[k] ? w.lakeLevel[k] : (lk.y ?? this.h(lk.x, lk.z) + 1) - 0.15;
  }

  /** Nombre de triangles dessinés (pour les tests et le budget) */
  get triangles() {
    let t = 0;
    for (const pc of this.pieces) t += (pc.geo.index ? pc.geo.index.count : pc.geo.attributes.position.count) / 3;
    for (const m of this.water) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    return Math.round(t);
  }

  /** `age` : l'âge des modèles du village (`rivalAge`) ; `eye` : la caméra */
  update(dt: number, age: number, eye?: THREE.Vector3) {
    // (l'eau du lac arrive après : `Streams` la calcule par petits bouts ; la chute se repose à sa surface)
    const L0 = this.lands;
    if (L0?.lake && L0.falls && Math.abs(this.waterLevel(L0) - this.waterY) > 0.01) this.visVersion = -1;
    if (age !== this.age || this.world.visVersion !== this.visVersion) {
      this.age = age; this.visVersion = this.world.visVersion;
      this.build(age);
    }
    this.time.value += dt;
    const L = this.lands;
    const near = !!eye && !!L && Math.hypot(eye.x - L.isle.x, eye.y, eye.z - L.isle.z) < SMOKE_DIST + L.isle.r;
    this.smoke.group.visible = this.mist.group.visible = near;
    if (near) { this.smoke.update(dt); this.mist.update(dt); }
  }

  dispose() {
    for (const pc of this.pieces) if (pc.own) pc.geo.dispose();
    for (const m of this.water) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    for (const g of this.geos.values()) g?.dispose();
    this.batch.mesh.dispose();
    this.smoke.clear();
    this.mist.clear();
  }
}
