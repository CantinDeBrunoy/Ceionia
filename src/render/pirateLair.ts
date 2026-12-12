import * as THREE from 'three';
import type { World } from '../world/world';
import { N, VEG_FOREST, VEG_ROCKS, SEA } from '../world/world';
import { GeoBatch } from './batch';
import { mats, mergeLit, crowdMat } from './materials';
import { Parts } from './parts';
import { lairPlan, lairCells, lairCampLots, lairRoles, lairScale, PORT_SWAP, QUAY_H, type LairLot, type LairPlan, type LairKind, type LairWhen } from '../world/pirateLair';
import { lairModel, lairSmoke, setSeptiFlags, shipAnim } from './models/pirate';
import { withState, type TownState } from './townRuins';
import { RuinSmoke } from './isleRuins';
import { rivalAge } from './rivalTowns';
import { rivalTownState, type DiploState } from '../sim/diplomacy';
import { hash2 } from '../core/rng';

/**
 * Le repaire de Coque-Noire, en décor sur l'île des pirates (partie mahina, `docs/histoire-pirates-mahina.md`, vague 3) : le
 * plan vient de `world/pirateLair.ts`, les modèles de `models/pirate.ts`. Comme les villes rivales (`rivalTowns.ts`) : un
 * seul lot (`GeoBatch`, matériau `mats.lit`, fenêtres et lanternes allumées la nuit), l'âge du village (au moins le
 * Médiéval), et après la victoire la ruine puis la reconstruction (`rivalTownState`). Au changement d'âge ou d'état, tout se
 * refait d'un coup
 */

/** Distance de la caméra sous laquelle les fumées se dessinent */
const SMOKE_DIST = 300;

const cache = new Map<string, THREE.BufferGeometry>();
/** Les pièces animées des navires amarrés (pavillon, marins : `crowdMat`), à la même clé que leur lot */
const animCache = new Map<string, THREE.BufferGeometry | null>();
const lairKey = (kind: LairKind, a: number, vv: number, qw: number, qd: number, state: TownState, septi: boolean) => `${kind}|${a}|${vv}|${qw}|${qd}|${state}${septi ? '|septi' : ''}`;

/** Géométrie d'un lot du repaire à un âge, dans un état (fondue, en cache) */
export function lairGeo(kind: LairKind, age: number, v: number, w: number, d: number, state: TownState = 'intact', septi = false) {
  const a = Math.max(2, Math.min(5, age)), vv = v % 6, qw = Math.round(w * 5) / 5, qd = Math.round(d * 5) / 5;
  const key = lairKey(kind, a, vv, qw, qd, state, septi);
  let g = cache.get(key);
  if (g) return g;
  const p = new Parts();
  // (le port des Septi : leurs bannières à la place des pavillons des Écumeurs)
  setSeptiFlags(septi);
  // (un navire intact : son pavillon et ses marins à part, animés)
  const ship = (kind === 'ship' || kind === 'flagship') && state === 'intact';
  try {
    if (ship) animCache.set(key, shipAnim(() => lairModel(p, kind, a, vv, qw, qd)));
    else lairModel(p, kind, a, vv, qw, qd);
  } finally { setSeptiFlags(false); }
  const built = p.build(), { body, glow } = withState(built.body, built.glow, state, vv * 13 + kind.length, kind === 'rampart', 'orient');
  g = mergeLit(body, glow) ?? body;
  cache.set(key, g);
  return g;
}

/** Les pièces animées d'un lot du repaire (le pavillon et les marins d'un navire intact), ou null */
export function lairAnimGeo(kind: LairKind, age: number, v: number, w: number, d: number, state: TownState = 'intact', septi = false) {
  lairGeo(kind, age, v, w, d, state, septi);
  const a = Math.max(2, Math.min(5, age));
  return animCache.get(lairKey(kind, a, v % 6, Math.round(w * 5) / 5, Math.round(d * 5) / 5, state, septi)) ?? null;
}

/** L'état d'un lot du repaire vaincu : la porte, l'épave, les remparts et les tours d'abord ; les navires coulés */
export function lairLotState(lot: LairLot, st: 'ruin' | 'repair' | 'intact' | null): TownState {
  if (!st || st === 'intact') return 'intact';
  if (lot.kind === 'ruin' || lot.kind === 'pier' || lot.kind === 'loot' || 'when' in lot) return 'intact';
  // (un navire coulé n'a pas d'échafaudage : il revient neuf)
  if ((lot.kind === 'ship' || lot.kind === 'flagship') && st === 'repair') return 'intact';
  const hit = lot.kind === 'gate' || lot.kind === 'hulk' || lot.kind === 'gunTower' || lot.kind === 'bastion' || lot.kind === 'lighthouse' || hash2(Math.round(lot.x * 3), Math.round(lot.z * 3), 63) < 0.5;
  return hit ? st : 'intact';
}

export class PirateLair {
  readonly group = new THREE.Group();
  readonly plan: LairPlan | null;
  private batch = new GeoBatch(mats.lit, 512, 1 << 20);
  /** les pavillons et les marins des navires amarrés, animés par le shader des foules */
  private crowd = new GeoBatch(crowdMat, 32, 1 << 14);
  private crowdPieces: { inst: number; geo: THREE.BufferGeometry }[] = [];
  private pieces: { inst: number; geo: THREE.BufferGeometry }[] = [];
  private smoke = new RuinSmoke(0x5a5550);
  private key = '';
  private state: 'ruin' | 'repair' | 'intact' | null = null;
  /** Ce qui est vrai de la campagne au repaire (`lairRoles`) : la guerre, la victoire, le port des Septi */
  private roles = new Set<LairWhen>();

  constructor(private world: World) {
    this.plan = lairPlan(world);
    this.group.add(this.batch.mesh, this.crowd.mesh);
    this.group.add(this.smoke.group);
    if (this.plan) this.markGround(this.plan);
  }

  /** Les cases du repaire : ni forêt, ni rocaille, ni herbe (`World.town`, ajouté au masque des villes s'il y en a un) */
  private markGround(plan: LairPlan) {
    const w = this.world, mask = w.town ?? new Uint8Array(N * N);
    for (const k of lairCells(w, plan)) {
      mask[k] = 1;
      if (w.veg[k] === VEG_FOREST || w.veg[k] === VEG_ROCKS) { const x = k % N, z = Math.floor(k / N); w.veg[k] = 0; w.markVeg(x, z, x, z); }
    }
    w.town = mask;
    const c = plan.isle, R = Math.ceil(c.r * 1.3);
    w.markVeg(Math.floor(c.x - R), Math.floor(c.z - R), Math.ceil(c.x + R), Math.ceil(c.z + R));
    w.vegDirty = true;
  }

  /** La campagne : vaincu, le repaire passe par la ruine puis la reconstruction */
  setCampaign(d: Pick<DiploState, 'path' | 'conflict' | 'victors' | 'wonAt'>, clock: number, dayLen: number) {
    this.state = rivalTownState(d, clock, dayLen);
    this.roles = lairRoles(d, this.state);
  }

  /** Les lots à dessiner à cet âge : ceux du plan (moins le butin et les navires dans le port des Septi), et ceux de la campagne */
  lotsAt(age: number): LairLot[] {
    if (!this.plan) return [];
    const port = this.roles.has('port');
    return [
      ...this.plan.lots.filter((l) => !(port && PORT_SWAP.has(l.kind))),
      ...lairCampLots(this.plan).filter((l) => l.from <= age && this.roles.has(l.when)),
    ];
  }

  /** Hauteur où poser un lot : sur l'eau, le niveau de la mer ; à terre, le point médian de son emprise */
  private footing(l: LairLot) {
    if (l.water) return SEA;
    if (l.kind === 'quay' || l.kind === 'battery') return QUAY_H - 0.02;
    const c = Math.cos(l.rot), s = Math.sin(l.rot), hs: number[] = [];
    for (const [u, v] of [[0, 0], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) {
      const lx = u * l.w, lz = v * l.d;
      hs.push(this.world.hAt(l.x + lx * c + lz * s, l.z - lx * s + lz * c));
    }
    hs.sort((a, b) => a - b);
    // (la cabane en nid se tient sur le bord du plateau, le rempart sur sa crête)
    return l.kind === 'nest' || l.kind === 'rampart' ? hs[hs.length - 1] - 0.05 : hs[2];
  }

  private build(age: number) {
    for (const pc of this.pieces) this.batch.remove(pc.inst, pc.geo);
    this.pieces = [];
    for (const pc of this.crowdPieces) this.crowd.remove(pc.inst, pc.geo);
    this.crowdPieces = [];
    this.smoke.clear();
    if (!this.plan) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    let id = 0;
    for (const l of this.lotsAt(age)) {
      const st = lairLotState(l, this.state);
      // (les navires coulés pendant la ruine)
      if ((l.kind === 'ship' || l.kind === 'flagship') && st === 'ruin') continue;
      const k = lairScale(l.kind), geo = lairGeo(l.kind, age, l.v, l.w / k, l.d / k, st, this.roles.has('port')), inst = this.batch.add(geo);
      if (inst < 0) continue;
      const y = this.footing(l);
      this.batch.setMatrix(inst, m.compose(new THREE.Vector3(l.x, y, l.z), q.setFromAxisAngle(up, l.rot), one.set(k, k, k)));
      this.pieces.push({ inst, geo });
      if (st !== 'intact') continue;
      const anim = lairAnimGeo(l.kind, age, l.v, l.w / k, l.d / k, st, this.roles.has('port')), ai = anim ? this.crowd.add(anim) : -1;
      if (ai >= 0) { this.crowd.setMatrix(ai, m); this.crowdPieces.push({ inst: ai, geo: anim! }); }
      const c = Math.cos(l.rot), s = Math.sin(l.rot);
      for (const [lx, ly, lz] of lairSmoke(l.kind, age)) this.smoke.start(id++, l.x + (lx * c + lz * s) * k, y + ly * k, l.z + (-lx * s + lz * c) * k, 0.55);
    }
    this.buildGround(age);
  }

  /**
   * Le sol du replat du port, drapé sur le relief : terre battue (Médiéval), planches et pavés (Industriel), béton
   * (Moderne), dalles de tôle rouillée (Futuriste). Les bords s'effilochent sur l'herbe
   */
  private buildGround(age: number) {
    if (this.ground) { this.batch.remove(this.ground.inst, this.ground.geo); this.ground.geo.dispose(); this.ground = null; }
    const pl = this.plan!, P = pl.cove.port, st = 0.5, pos: number[] = [], w = this.world;
    const base = new THREE.Color([0, 0, 0xa08c70, 0x8e8272, 0x9a9890, 0x8a6e5a][age]), road = new THREE.Color([0, 0, 0x7a5c3e, 0x8a8a86, 0x5e6066, 0x6a6e70][age]);
    const inside = (x: number, z: number) => {
      const d = Math.hypot(x - P.x, z - P.z), edge = P.r - 0.6 + 1.2 * hash2(Math.round(x * 2), Math.round(z * 2), 7);
      return d < edge && w.hAt(x, z) > 0.9;
    };
    const pt = (x: number, z: number) => [x, w.hAt(x, z) + 0.03, z];
    for (let z = Math.floor((P.z - P.r - 1) / st) * st; z < P.z + P.r + 1; z += st)
      for (let x = Math.floor((P.x - P.r - 1) / st) * st; x < P.x + P.r + 1; x += st) {
        if (!inside(x + st / 2, z + st / 2)) continue;
        const a = pt(x, z), b = pt(x, z + st), c = pt(x + st, z + st), d = pt(x + st, z);
        pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    // le chemin de planches (puis de pavés, de béton, de tôle) de la porte de la gorge à la Grande Épave
    const nGround = pos.length, gate = pl.lots.find((l) => l.kind === 'gate'), hk = pl.lots.find((l) => l.kind === 'hulk');
    if (gate && hk) {
      const L = Math.hypot(hk.x - gate.x, hk.z - gate.z), ux = (hk.x - gate.x) / L, uz = (hk.z - gate.z) / L, hw = 0.6;
      for (let t = 0.6; t < L - 2; t += 0.5) {
        const x0 = gate.x + ux * t, z0 = gate.z + uz * t, x1 = x0 + ux * 0.5, z1 = z0 + uz * 0.5, P2 = (x: number, z: number) => [x, w.hAt(x, z) + 0.05, z];
        pos.push(...P2(x0 - uz * hw, z0 + ux * hw), ...P2(x1 + uz * hw, z1 - ux * hw), ...P2(x0 + uz * hw, z0 - ux * hw));
        pos.push(...P2(x0 - uz * hw, z0 + ux * hw), ...P2(x1 - uz * hw, z1 + ux * hw), ...P2(x1 + uz * hw, z1 - ux * hw));
      }
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const col = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) {
      const path = i >= nGround, c = path ? road : base, k = (path ? 0.92 : 0.86) + hash2(Math.round(pos[i] * 2), Math.round(pos[i + 2] * 2), 79) * (path ? 0.1 : 0.2);
      col[i] = c.r * k; col[i + 1] = c.g * k; col[i + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const lit = mergeLit(g, null) ?? g;
    if (lit !== g) g.dispose();
    const inst = this.batch.add(lit);
    if (inst < 0) { lit.dispose(); return; }
    this.batch.setMatrix(inst, new THREE.Matrix4());
    this.ground = { inst, geo: lit };
  }
  private ground: { inst: number; geo: THREE.BufferGeometry } | null = null;

  update(dt: number, age: number, eye?: THREE.Vector3) {
    const a = rivalAge(age), key = `${a}|${this.state}|${[...this.roles].join()}`;
    if (key !== this.key) { this.key = key; this.build(a); }
    const p = this.plan?.isle, near = p && eye ? Math.hypot(eye.x - p.x, eye.z - p.z) : 0;
    this.smoke.group.visible = near < SMOKE_DIST;
    if (this.smoke.group.visible) this.smoke.update(dt);
  }

  dispose() {
    this.group.remove(this.batch.mesh, this.crowd.mesh);
    this.batch.mesh.dispose();
    this.crowd.mesh.dispose();
    this.smoke.clear();
  }
}
