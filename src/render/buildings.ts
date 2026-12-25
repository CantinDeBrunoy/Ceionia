import { beamGeometry, beamMaterial } from './beacon';
import * as THREE from 'three';
import { World, WorldListener } from '../world/world';
import { Building, KINDS, sizeOf, isRampart, isLinear, isDecor, isFree, midX, midZ, yawOf } from '../build/catalog';
import { poseOf, rightDir } from '../build/pose';
import { getModel, ModelOpts } from './models';
import { rampartMask } from '../build/rampart';
import { linearMask } from '../build/decor';
import { mats, crowdMat, CROWD, mergeLit } from './materials';
import { GeoBatch } from './batch';
import { hash2 } from '../core/rng';
import { Simplex } from '../world/noise';
import { facingRoadRot } from '../build/placement';
import { wind } from './wind';

const FRONT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const RIGHT = [[1, 0], [0, -1], [-1, 0], [0, 1]];
/** Maisons accolées par bloc, au plus */
const BLOCK = 3;

/**
 * Ligne d'horizon de l'âge futuriste : rang d'une tour (0 immeuble bas … 3 gratte-ciel), tiré de sa place. Un bruit lent fait
 * des quartiers de grandes tours (le centre d'affaires) et d'autres plus bas ; un tirage propre à chaque case y mêle des
 * hauteurs voisines différentes, si bien que la ville a une vraie silhouette et plus une rangée de clones
 */
const skyline = new Simplex(4171);
export function skylineTier(x: number, z: number) {
  const s = 0.5 + skyline.noise2(x * 0.07, z * 0.07) * 0.4 + (hash2(x, z, 41) - 0.5) * 0.75;
  return s < 0.36 ? 0 : s < 0.62 ? 1 : s < 0.86 ? 2 : 3;
}

/** La maison de cette case porte-t-elle une petite scène ? Une sur dix (choix de l'auteur, 24 déc. 2026) : plus, on revoyait toujours les mêmes */
export const houseScene = (x: number, z: number) => hash2(x, z, 61) < 0.1;

/** Au passage d'âge, tout le village change de modèle en tant de secondes au plus */
const EVO_ALL = 4.5;

interface Entry {
  b: Building;
  group: THREE.Group;
  body: THREE.Mesh;
  glow: THREE.Mesh | null;
  key: string;
  /** cheminées du modèle affiché (repère du bâtiment) */
  smoke: number[];
  anim: null | { type: 'pop' | 'evolve' | 'fall'; t: number; swapped: boolean; to: number };
  /** fondation sous les murs quand le sol de l'emprise n'est pas plat, et sa hauteur */
  plinth: THREE.Mesh | null;
  plinthH: number;
  /** ailes du moulin, pales de l'éolienne, qui tournent autour de leur moyeu */
  rotor: THREE.Mesh | null;
  spin: { axis: THREE.Vector3; speed: number; phase: number } | null;
  /** faisceau tournant d'un phare (voir `beacon.ts`), sa vitesse et son angle */
  beam?: { mesh: THREE.Mesh; speed: number; phase: number } | null;
  /** drapeaux, enseignes, linge, cloches qui se balancent (dans le lot des pièces mobiles quand elles y entrent) */
  sways: ({ mesh: THREE.Mesh; axis: THREE.Vector3; amp: number; freq: number; phase: number; spin?: number; steady?: boolean } & Slot)[];
  /** personnages animés du bâtiment (dans le lot des personnages : `crowdSlot`) */
  crowd: THREE.Mesh | null;
  crowdSlot: Slot;
  /** tête tournée face au vent (éolienne, roue de pompage) : son pivot, sa tête, le cap du rotor, déjà orientée ou non */
  turn: THREE.Group | null;
  vane: THREE.Mesh | null;
  face: number;
  aimed: boolean;
  /** murs de soutènement du port côté terre et terre-plein qui couvre le talus, et pour quel terrain */
  /** lieu de rencontre posé sur la pente : son modèle épouse le sol (géométries propres à ce bâtiment), et pour quel sol */
  draped?: { key: string; body: THREE.BufferGeometry; glow: THREE.BufferGeometry | null; crowd: THREE.BufferGeometry | null } | null;
  /** instance du corps dans le lot des corps (-1 : dessiné par `body`), sa géométrie dans le lot, place à y recopier */
  inst: number;
  shown: THREE.BufferGeometry | null;
  moved: boolean;
  /**
   * modèle à deux versions (`Model.far`) : le corps de près, celui de loin, celui qui est affiché, et si les deux sont gardés
   * dans le lot des corps (`GeoBatch.hold`) : la bascule ne recopie alors aucune géométrie
   */
  lod?: { near: THREE.BufferGeometry; far: THREE.BufferGeometry; isFar: boolean; held: boolean } | null;
}

/** Place d'un maillage dans un lot : son instance (-1 : hors du lot) et la géométrie qu'elle y montre */
interface Slot { inst: number; shown: THREE.BufferGeometry | null }

/**
 * Met `geo` dans le lot à la place `s` (l'y ajoute ou change sa géométrie) ; avec null, ou si `geo` n'y entre pas, l'en retire.
 * Rend vrai si la géométrie est dans le lot (sinon, au maillage de la dessiner lui-même)
 */
function slot(batch: GeoBatch, s: Slot, geo: THREE.BufferGeometry | null): boolean {
  if (geo) {
    if (s.inst >= 0 && s.shown && batch.swap(s.inst, s.shown, geo)) { s.shown = geo; return true; }
    if (s.inst < 0) { const id = batch.add(geo); if (id >= 0) { s.inst = id; s.shown = geo; return true; } }
  }
  if (s.inst >= 0) { batch.remove(s.inst, s.shown!); s.inst = -1; s.shown = null; }
  return false;
}

/**
 * Déforme une copie du modèle pour qu'il épouse le sol : chaque sommet monte ou descend de l'écart entre le sol sous lui et
 * la hauteur où le bâtiment est posé (repère du bâtiment, centre (cx, cz), tourné de `ry`)
 */
function drape(geo: THREE.BufferGeometry, w: World, cx: number, cz: number, ry: number, base: number) {
  const out = geo.clone(), p = out.attributes.position, c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < p.count; i++) {
    const lx = p.getX(i), lz = p.getZ(i);
    p.setY(i, p.getY(i) + w.hAt(cx + lx * c + lz * s, cz - lx * s + lz * c) - base);
  }
  p.needsUpdate = true;
  // les personnages pivotent autour de pieds qui suivent le sol eux aussi
  const pv = out.attributes.aPivot;
  if (pv) for (let i = 0; i < pv.count; i++) { const lx = pv.getX(i), lz = pv.getZ(i); pv.setY(i, pv.getY(i) + w.hAt(cx + lx * c + lz * s, cz - lx * s + lz * c) - base); }
  out.computeVertexNormals();
  return out;
}

/** Pierre sombre des fondations */
const PLINTH_MAT = new THREE.MeshStandardMaterial({ color: 0x7d766c, roughness: 1, flatShading: true });
/** Butte de terre sous un enclos posé en pente */
const EARTH_MAT = new THREE.MeshStandardMaterial({ color: 0x8a6f52, roughness: 1, flatShading: true });
/** Butte de terre battue sous les huttes et les abris des premiers âges (pas de fondation de pierre) */
const MOUND_MAT = new THREE.MeshStandardMaterial({ color: 0x9c7c58, roughness: 1, flatShading: true });
/** Pied rocheux de l'acropole : son rocher se prolonge jusqu'au sol, jamais une fondation de pierre taillée */
const ROCK_MAT = new THREE.MeshStandardMaterial({ color: 0xa8906a, roughness: 1, flatShading: true });

/**
 * Emprise au sol d'un modèle (centre et demi-largeurs de ses sommets les plus bas) : la fondation se glisse dessous, à sa
 * mesure, au lieu d'un carré fixe qui dépasserait en dalle grise autour d'un puits ou d'une petite maison
 */
const footCache = new WeakMap<THREE.BufferGeometry, [number, number, number, number]>();
function footprint(g: THREE.BufferGeometry): [number, number, number, number] {
  let f = footCache.get(g);
  if (f) return f;
  const pos = g.attributes.position;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0.06) continue;
    const x = pos.getX(i), z = pos.getZ(i);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  f = x0 > x1 ? [0, 0, 0.4, 0.4] : [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];
  footCache.set(g, f);
  return f;
}

/**
 * Corps et lumières d'un modèle fondus en un maillage (`mats.lit`), un par paire de géométries partagées : chaque bâtiment
 * (et chaque pièce qui se balance avec ses ampoules) ne coûte plus qu'un appel de dessin au lieu de deux
 */
const litCache = new WeakMap<THREE.BufferGeometry, { glow: THREE.BufferGeometry | null; geo: THREE.BufferGeometry | null }>();
/** `body` seul (sans `glow`) : mis au format `lit`, sans lumière, pour entrer dans le lot des corps */
function litOf(body: THREE.BufferGeometry, glow: THREE.BufferGeometry | null | undefined) {
  glow ??= null;
  const known = litCache.get(body);
  if (known && known.glow === glow) return known.geo;
  const geo = mergeLit(body, glow);
  litCache.set(body, { glow, geo });
  return geo;
}

/**
 * Âge que doit prendre un bâtiment : celui du village, jamais sous l'âge où sa sorte apparaît. Au bac à sable, redescendre
 * d'âge le fait donc redescendre aussi (joutes au Médiéval, pas un palais de la boxe) ; une sorte trop récente (le Colisée
 * à la Préhistoire) garde son premier modèle
 */
export function targetAge(b: Pick<Building, 'kind'>, worldAge: number) { return Math.max(worldAge, KINDS[b.kind].minAge); }

const easeOutBack =(t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

/** Distance (cases, plus deux fois celle de la vue) au-delà de laquelle les pièces qui flottent au vent ne sont plus animées */
const SWAY_FAR = 60;
/**
 * Un modèle qui a une version de loin (`Model.far`) la prend quand la caméra est à plus de `lodDist` × `LOD_K` cases de
 * lui (à la vue habituelle, 34 cases, la Haute garde le détail sur une trentaine de cases autour du centre, la Réduite
 * prend partout la version de loin) (`lodDist` : la distance des arbres détaillés du réglage graphique, 48 en Haute ; en Réduite,
 * 0,6 fois la sienne, voir `Game.applyQuality`). `LOD_GAP` : une case de marge de part et d'autre du seuil, pour qu'un
 * bâtiment posé sur la frontière ne saute pas d'une version à l'autre quand la vue glisse
 */
const LOD_K = 1, LOD_GAP = 1;

export class BuildingView implements WorldListener {
  group = new THREE.Group();
  entries = new Map<number, Entry>();
  private evoTimer = 0;
  private lodT = 0;
  /** distance des détails (la même que celle des arbres détaillés, posée par `Game.applyQuality`) */
  lodDist = 48;
  private q = new THREE.Quaternion();
  onPlaced: ((b: Building) => void) | null = null;
  /** les bâtiments dessinés sans leurs personnages du milieu, le temps d'un spectacle (le tournoi de l'arène, voir shows.ts) */
  bare = new Set<number>();
  /**
   * Les corps de tous les bâtiments (lumières comprises), leurs pièces qui se balancent ou tournent, leurs personnages :
   * trois lots dessinés chacun en un seul appel (voir `show`), au lieu d'un maillage (et de son ombre) par pièce
   */
  private batch = new GeoBatch(mats.lit, 512, 1 << 19);
  private swayBatch = new GeoBatch(mats.lit, 256, 1 << 16);
  private crowdBatch = new GeoBatch(crowdMat, 128, 1 << 16);

  constructor(private world: World) {
    this.group.add(this.batch.mesh, this.swayBatch.mesh, this.crowdBatch.mesh);
    world.listeners.push(this);
    this.onReset();
  }

  private disposeEntry(e: Entry) {
    this.group.remove(e.group); e.plinth?.geometry.dispose(); this.undrape(e);
    slot(this.batch, e, null);
    this.setLod(e, null);
    slot(this.crowdBatch, e.crowdSlot, null);
    for (const sw of e.sways) slot(this.swayBatch, sw, null);
  }

  /**
   * Le corps affiché : au format `lit`, il entre dans le lot des corps (le maillage du bâtiment reste, caché, pour porter sa
   * place) ; sinon le maillage du bâtiment le dessine lui-même
   */
  private show(e: Entry, geo: THREE.BufferGeometry, lit: boolean) {
    e.body.geometry = geo;
    e.body.material = lit ? mats.lit : mats.body;
    e.body.visible = !slot(this.batch, e, lit ? geo : null);
    e.moved = true;
  }

  /**
   * Les deux corps d'un modèle à version de loin (null : aucun). Tous deux restent dans le lot des corps tant qu'ils servent :
   * sinon, à chaque bascule, la géométrie quittée en sortait et celle prise y était recopiée (sommets envoyés à la carte
   * graphique, lot tassé ou agrandi en entier de temps en temps), d'où un à-coup quand beaucoup de bâtiments basculent ensemble
   */
  private setLod(e: Entry, near: THREE.BufferGeometry | null, far: THREE.BufferGeometry | null = null) {
    const old = e.lod;
    e.lod = null;
    if (near && far) {
      // garder les nouveaux avant de rendre les anciens : une géométrie commune ne quitte pas le lot entre les deux
      let held = this.batch.hold(near);
      if (held && !this.batch.hold(far)) { this.batch.drop(near); held = false; }
      e.lod = { near, far, isFar: false, held };
    }
    if (old?.held) { this.batch.drop(old.near); this.batch.drop(old.far); }
  }

  /** Les personnages affichés (null : aucun), dans leur lot si possible */
  private showCrowd(e: Entry, geo: THREE.BufferGeometry | null) {
    if (e.crowd) { if (geo) e.crowd.geometry = geo; e.crowd.visible = !!geo && !slot(this.crowdBatch, e.crowdSlot, geo); }
    if (!geo) slot(this.crowdBatch, e.crowdSlot, null);
    e.moved = true;
  }

  /** Recopie dans les lots la place des corps qui ont bougé (et de ceux qui s'animent ou se tournent face au vent) */
  private syncBatch() {
    for (const e of this.entries.values()) {
      if (!(e.moved || e.anim || (e.turn && e.body.parent === e.turn))) continue;
      e.moved = false;
      if (e.inst >= 0) { e.body.updateWorldMatrix(true, false); this.batch.setMatrix(e.inst, e.body.matrixWorld); }
      const c = e.crowdSlot;
      if (c.inst >= 0 && e.crowd) { e.crowd.updateWorldMatrix(true, false); this.crowdBatch.setMatrix(c.inst, e.crowd.matrixWorld); }
    }
  }


  /** Rend au bâtiment son modèle partagé (et libère sa copie déformée) */
  private undrape(e: Entry) {
    if (!e.draped) return;
    e.draped.body.dispose(); e.draped.glow?.dispose(); e.draped.crowd?.dispose();
    e.draped = null;
  }

  onReset() {
    for (const e of this.entries.values()) this.disposeEntry(e);
    this.entries.clear();
    this.ruined.clear();
    for (const b of this.world.buildings.values()) this.create(b, false);
    this.refreshAll();
  }

  onAdd(b: Building, animate: boolean) {
    this.create(b, animate);
    this.refreshNear(b);
    if (animate && this.onPlaced) this.onPlaced(b);
  }

  onRemove(b: Building) {
    const e = this.entries.get(b.id);
    if (e) { this.disposeEntry(e); this.entries.delete(b.id); }
    this.ruined.delete(b.id);
    this.refreshNear(b);
  }

  onChange(b: Building) { this.refresh(b); }

  private create(b: Building, animate: boolean) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BufferGeometry(), mats.body);
    body.castShadow = true; body.receiveShadow = true;
    group.add(body);
    const e: Entry = { b, group, body, glow: null, key: '', smoke: [], anim: animate ? { type: 'pop', t: 0, swapped: true, to: b.age } : null, plinth: null, plinthH: 0, rotor: null, spin: null, sways: [], crowd: null, turn: null, vane: null, face: 0, aimed: false, inst: -1, shown: null, moved: true, crowdSlot: { inst: -1, shown: null } };
    if (animate) group.scale.setScalar(0.001);
    this.group.add(group);
    this.entries.set(b.id, e);
    this.refresh(b);
  }

  private opts(b: Building): ModelOpts {
    // six variantes, douze pour la maison de la garnison : ses six façades en deux couleurs
    const o: ModelOpts = { v: Math.floor(hash2(b.x, b.z, 7) * (b.kind === 'garrisonHouse' ? 12 : 6)), L: false, R: false, F: false, small: !!b.small };
    if (this.bare.has(b.id)) o.bare = true;
    if (b.kind === 'house' || b.kind === 'workshop') o.tier = skylineTier(b.x, b.z);
    // une petite scène sur une maison sur dix, au hasard de la case (stable d'une partie rechargée à l'autre)
    if (b.kind === 'house' || b.kind === 'garrisonHouse') o.scene = houseScene(b.x, b.z);
    if (isRampart(b.kind)) { o.mask = rampartMask(this.world, b); return o; }
    // haies et clôtures : les côtés où elles rejoignent leurs voisines (le modèle se tourne lui-même)
    if (isLinear(b.kind)) { o.mask = linearMask(this.world, b); return o; }
    if (b.kind !== 'house') return o;
    const w = this.world;
    if (isFree(b)) return this.freeRow(b, o);
    const f = FRONT[b.rot], r = RIGHT[b.rot];
    const isHouse = (x: number, z: number) => { const n = w.buildingAt(x, z); return !!n && n.kind === 'house' && n.rot === b.rot; };
    // les maisons accolées forment des blocs de trois au plus, séparés par une ruelle : une longue rangée ne devient plus une
    // caserne. Les blocs sont calés sur une grille propre à chaque rangée (une maison ajoutée au bout ne redécoupe pas toute la
    // rue), et chacun a sa couleur de toit, la même d'une maison à l'autre
    const line = b.x * f[0] + b.z * f[1], pos = b.x * r[0] + b.z * r[1] + Math.floor(hash2(line, b.rot, 23) * BLOCK);
    const at = ((pos % BLOCK) + BLOCK) % BLOCK, blk = Math.floor(pos / BLOCK);
    o.R = at < BLOCK - 1 && isHouse(b.x + r[0], b.z + r[1]);
    o.L = at > 0 && isHouse(b.x - r[0], b.z - r[1]);
    // d'un bloc au suivant, la couleur change toujours (d'un ou de trois crans sur quatre)
    o.row = (((Math.floor(hash2(line, b.rot, 29) * 4) + blk + 2 * Math.floor(hash2(blk, line, 31) * 2)) % 4) + 4) % 4;
    const fx = b.x + f[0], fz = b.z + f[1];
    o.F = w.inCells(fx, fz) && w.road[w.ci(fx, fz)] === 1;
    return o;
  }

  /**
   * De même pour une maison posée librement : elle s'accole à ses voisines quand elles sont dans son alignement, mur contre mur
   * (une rue droite) ; dans une courbe, chacune reste seule. Les blocs se comptent le long de la rangée
   */
  private freeRow(b: Building, o: ModelOpts): ModelOpts {
    const w = this.world, yaw = yawOf(b), r = rightDir(yaw), x = midX(b), z = midZ(b), along = (n: Building) => Math.floor((midX(n) * r[0] + midZ(n) * r[1] + hash2(Math.round(yaw * 10), 5, 23) * BLOCK) / BLOCK);
    const blk = along(b), beside = (sg: number) => w.neighbours(poseOf(b), 0.05).some((n) => n.id !== b.id && n.kind === 'house' && isFree(n) && sizeOf(n) === sizeOf(b)
      && Math.cos(yawOf(n) - yaw) > 0.998 && Math.hypot(midX(n) - x - r[0] * sg * sizeOf(b), midZ(n) - z - r[1] * sg * sizeOf(b)) < 0.12 && along(n) === blk);
    o.R = beside(1); o.L = beside(-1);
    o.row = (((Math.floor(hash2(Math.round(yaw * 10), 7, 29) * 4) + blk + 2 * Math.floor(hash2(blk, Math.round(yaw * 10), 31) * 2)) % 4) + 4) % 4;
    const door = w.doorCellOf(b);
    o.F = door >= 0 && w.road[door] === 1;
    return o;
  }

  /** Oriente automatiquement vers la route voisine */
  private autoRot(b: Building) {
    if (!b.auto || isFree(b)) return;
    b.rot = facingRoadRot(this.world, b.kind, b.x, b.z, b.rot, sizeOf(b));
  }

  refresh(b: Building) {
    const e = this.entries.get(b.id);
    if (!e) return;
    this.autoRot(b);
    const o = this.opts(b);
    const m = getModel(b.kind, b.age, o);
    const key = `${b.kind}|${b.age}|${o.v}|${+o.L}${+o.R}${+o.F}|${o.row ?? ''}|${o.tier ?? ''}|${o.mask ?? ''}${o.bare ? '|bare' : ''}${o.scene ? '|s' : ''}`;
    // corps et lumières en un seul maillage quand ils se fondent, dessiné avec tous les autres dans le lot des corps (sinon,
    // deux maillages à part comme avant)
    const lit = litOf(m.body, m.glow), bodyG = lit ?? m.body, glowG = lit ? null : m.glow;
    if (key !== e.key) {
      e.key = key;
      this.undrape(e);
      this.show(e, bodyG, !!lit);
      const farLit = lit && m.far ? litOf(m.far.body, m.far.glow) : null;
      this.setLod(e, bodyG, farLit);
      e.smoke = m.smoke;
      if (glowG) {
        if (!e.glow) { e.glow = new THREE.Mesh(glowG, mats.glow); e.glow.castShadow = false; e.group.add(e.glow); }
        e.glow.geometry = glowG;
        e.glow.visible = true;
      } else if (e.glow) e.glow.visible = false;
      if (m.rotor) {
        if (!e.rotor) { e.rotor = new THREE.Mesh(m.rotor.geo, mats.body); e.rotor.castShadow = true; e.group.add(e.rotor); }
        e.rotor.geometry = m.rotor.geo;
        e.rotor.position.set(...m.rotor.pivot);
        e.rotor.visible = true;
        e.spin = { axis: new THREE.Vector3(...m.rotor.axis), speed: m.rotor.speed * (0.85 + hash2(b.x, b.z, 11) * 0.3), phase: hash2(b.x, b.z, 12) * 6.28 };
      } else if (e.rotor) { e.rotor.visible = false; e.spin = null; }
      // le faisceau du phare : pas d'ombre, pas de lot (matériau additif à part), il tourne dans `update`
      if (m.beam) {
        if (!e.beam) { const mesh = new THREE.Mesh(beamGeometry(), beamMaterial(m.beam.color)); mesh.castShadow = mesh.receiveShadow = false; mesh.renderOrder = 2; e.group.add(mesh); e.beam = { mesh, speed: 0, phase: hash2(b.x, b.z, 15) * 6.28 }; }
        e.beam.mesh.material = beamMaterial(m.beam.color);
        e.beam.mesh.position.set(...m.beam.pivot);
        e.beam.mesh.visible = true;
        e.beam.speed = m.beam.speed * Math.PI * 2;
      } else if (e.beam) { e.beam.mesh.visible = false; e.beam.speed = 0; }
      // les pièces qui se balancent, chacune à son rythme
      for (const sw of e.sways) { e.group.remove(sw.mesh); slot(this.swayBatch, sw, null); }
      e.sways = (m.sways ?? []).map((sw, i) => {
        // les ampoules d'un manège (les néons d'un hologramme) tournent avec lui, fondues dans son maillage si possible ; la
        // pièce entre dans le lot des pièces mobiles (son maillage, caché, porte sa place et son angle)
        const swLit = litOf(sw.geo, sw.glow);
        const mesh = new THREE.Mesh(swLit ?? sw.geo, swLit ? mats.lit : mats.body);
        mesh.castShadow = true;
        mesh.position.set(...sw.pivot);
        mesh.userData.pivot = sw.pivot;
        e.group.add(mesh);
        if (sw.glow && !swLit) mesh.add(new THREE.Mesh(sw.glow, mats.glow));
        const s: Slot = { inst: -1, shown: null };
        mesh.visible = !slot(this.swayBatch, s, swLit);
        return { mesh, ...s, axis: new THREE.Vector3(...sw.axis).normalize(), amp: sw.amp, freq: sw.freq * (0.85 + hash2(b.x + i, b.z, 13) * 0.3), phase: hash2(b.x, b.z + i, 14) * 6.28, spin: sw.spin, steady: sw.steady };
      });
      // les personnages du bâtiment, animés
      if (m.crowd && !e.crowd) { e.crowd = new THREE.Mesh(m.crowd, crowdMat); e.crowd.castShadow = true; e.group.add(e.crowd); }
      this.showCrowd(e, m.crowd ?? null);
      // tête face au vent : le rotor et la tête (ou tout le modèle) pendus à un pivot sur l'axe du mât
      const v = m.vane;
      if (v) {
        if (!e.turn) { e.turn = new THREE.Group(); e.group.add(e.turn); e.aimed = false; }
        const t = e.turn, hang = (o: THREE.Object3D, x: number, y: number, z: number) => { t.add(o); o.position.set(x - v.pivot[0], y, z - v.pivot[1]); };
        t.position.set(v.pivot[0], 0, v.pivot[1]);
        if (v.whole) { hang(e.body, 0, 0, 0); if (e.glow) hang(e.glow, 0, 0, 0); }
        if (v.geo) {
          if (!e.vane) { e.vane = new THREE.Mesh(v.geo, mats.body); e.vane.castShadow = true; }
          e.vane.geometry = v.geo;
          e.vane.visible = true;
          hang(e.vane, 0, 0, 0);
        } else if (e.vane) e.vane.visible = false;
        if (e.rotor && m.rotor) hang(e.rotor, ...m.rotor.pivot);
        e.face = v.face;
      } else if (e.turn) {
        e.group.add(e.body);
        if (e.glow) e.group.add(e.glow);
        if (e.rotor) { e.group.add(e.rotor); if (m.rotor) e.rotor.position.set(...m.rotor.pivot); }
        if (e.vane) { e.vane.removeFromParent(); e.vane = null; }
        e.group.remove(e.turn);
        e.turn = null;
      }
    }
    const s = sizeOf(b), w = this.world;
    // le lampadaire et le ponton se posent au plus bas de leur emprise, sans socle : leurs petits objets s'enfoncent à peine
    // du côté haut. Les bâtiments à murs se posent à la hauteur médiane (un coin isolé plus
    // bas, tenu par un voisin, ne les soulève pas tout entiers) ; là où le sol descend, une fondation en retrait sous les murs
    const hs = w.footHeights(b), X = midX(b), Z = midZ(b);
    hs.sort((p, q) => p - q);
    // (les décorations aussi : au plus bas de leur case, sans socle ; le sol les borde du côté où il monte)
    const low = isDecor(b.kind) || b.kind === 'pier', open = low || b.kind === 'gather';
    // l'enclos a un sol continu (son pré) : il se pose au plus haut de son emprise pour que le terrain ne le traverse pas,
    // sur une butte de terre à sa largeur
    const raised = b.kind === 'pen' || b.kind === 'stable';
    // aux premiers âges, pas de fondation : la hutte s'enfonce un peu côté pente, sur une petite butte de terre
    const early = b.age <= 1 && !raised;
    const rocky = b.kind === 'acropolis';
    const mid = hs.length >> 1, lo = hs[0], median = hs.length % 2 ? hs[mid] : (hs[mid - 1] + hs[mid]) / 2;
    // le lieu de rencontre (feu, agora, marché, parc) ne descend jamais bien au-dessous de la médiane : sur une forte pente, posé
    // au plus bas, le marché s'enfonçait presque en entier ; il garde alors un socle du côté où le sol descend
    // sur une pente, le lieu de rencontre (feu, agora, marché, parc, place) épouse le sol : pelouse, dalles et bancs suivent le
    // terrain, sans socle qui le hisse au-dessus de la place voisine
    const drapes = b.kind === 'gather' && hs[hs.length - 1] - lo > 0.03;
    // le port se pose à la hauteur de son quai (son bord descend au fond du bassin), sans socle
    const quay = b.kind === 'harbor';
    const base = quay ? hs[hs.length - 1] : low ? lo : drapes ? median : open ? Math.max(lo, median - 0.08) : raised ? hs[hs.length - 1] : early ? (median + lo) / 2 : median;
    e.group.position.set(X, base, Z);
    const ph = low || drapes || quay || base - lo < 0.03 ? 0 : base - lo + 0.05;
    if (drapes) {
      const dk = `${e.key}|${yawOf(b)}|${hs.join(',')}`;
      if (e.draped?.key !== dk) {
        this.undrape(e);
        const ry = yawOf(b);
        e.draped = { key: dk, body: drape(bodyG, w, X, Z, ry, base), glow: glowG ? drape(glowG, w, X, Z, ry, base) : null, crowd: m.crowd ? drape(m.crowd, w, X, Z, ry, base) : null };
        this.show(e, e.draped.body, !!lit);
        if (e.glow && e.draped.glow) e.glow.geometry = e.draped.glow;
        if (e.crowd && e.draped.crowd) this.showCrowd(e, e.draped.crowd);
      }
    } else if (e.draped) {
      this.undrape(e);
      this.show(e, bodyG, !!lit);
      if (e.glow && glowG) e.glow.geometry = glowG;
      if (e.crowd && m.crowd) this.showCrowd(e, m.crowd);
    }
    // la hauteur et la sorte de socle (butte ou fondation) : refait quand l'une ou l'autre change
    const pk = ph + (early && ph > 0 ? 100 : 0) + (rocky && ph > 0 ? 200 : 0);
    if (Math.abs(pk - e.plinthH) > 1e-3) {
      e.plinthH = pk;
      if (e.plinth) { e.group.remove(e.plinth); e.plinth.geometry.dispose(); e.plinth = null; }
      if (ph > 0) {
        const wd = s * (raised ? 0.92 : rocky ? 0.95 : 0.8);
        // butte ronde aux flancs en pente aux premiers âges (et pied rocheux de l'acropole) ; ensuite une fondation de pierre
        // juste sous les murs, à la mesure du modèle (ronde sous un puits), qui ne dépasse jamais en dalle autour
        let geo: THREE.BufferGeometry;
        if (early || rocky) geo = new THREE.CylinderGeometry(wd * 0.48, wd * 0.48 + ph * 0.9, ph, rocky ? 13 : 9).translate(0, 0.01 - ph / 2, 0);
        else if (raised) geo = new THREE.BoxGeometry(wd, ph, wd).translate(0, 0.01 - ph / 2, 0);
        else {
          const [fx, fz, hx, hz] = footprint(m.body), cap = wd / 2;
          geo = b.kind === 'well'
            ? new THREE.CylinderGeometry(Math.min(cap, Math.max(hx, hz) * 0.94), Math.min(cap, Math.max(hx, hz) * 0.94), ph, 12).translate(fx, -0.005 - ph / 2, fz)
            : new THREE.BoxGeometry(Math.min(cap, hx * 0.96) * 2, ph, Math.min(cap, hz * 0.96) * 2).translate(fx, -0.005 - ph / 2, fz);
        }
        e.plinth = new THREE.Mesh(geo, raised ? EARTH_MAT : rocky ? ROCK_MAT : early ? MOUND_MAT : PLINTH_MAT);
        e.plinth.receiveShadow = e.plinth.castShadow = true;
        e.group.add(e.plinth);
      }
    }
    // un rempart s'oriente par son masque (le modèle se tourne lui-même) : sa rotation de bâtiment, prise face à la route, l'annulerait
    e.group.rotation.y = isRampart(b.kind) || isLinear(b.kind) ? 0 : yawOf(b);
    e.moved = true;
    const off = b.kind === 'lamp' ? 0.32 : 0;
    if (!m.vane?.whole) {
      e.body.position.set(off, 0, off);
      if (e.glow) e.glow.position.set(off, 0, off);
      if (e.crowd) e.crowd.position.set(off, 0, off);
      // les pièces qui se balancent (flamme de la torche, lanterne pendue) suivent le lampadaire dans son coin de case
      for (const sw of e.sways) { const pv = sw.mesh.userData.pivot as [number, number, number]; sw.mesh.position.set(pv[0] + off, pv[1], pv[2] + off); }
    }
  }

  refreshNear(b: Building) {
    // un rempart posé ou démoli peut fermer ou ouvrir une enceinte : le côté intérieur de tous les remparts se recalcule
    if (isRampart(b.kind) || b.kind === 'watchtower') {
      for (const n of this.world.buildings.values()) if (n.id !== b.id && isRampart(n.kind)) this.refresh(n);
    }
    // (un bâtiment libre : ses voisins au mur près ; un voisin libre d'un bâtiment de la grille ne dépend pas de lui)
    if (isFree(b)) { for (const n of this.world.neighbours(poseOf(b), 0.3)) if (n.id !== b.id) this.refresh(n); return; }
    const s = sizeOf(b);
    for (let dz = -1; dz <= s; dz++)
      for (let dx = -1; dx <= s; dx++) {
        const n = this.world.buildingAt(b.x + dx, b.z + dz);
        if (n && n.id !== b.id) this.refresh(n);
      }
  }

  refreshAll() { for (const e of this.entries.values()) this.refresh(e.b); }

  /**
   * Bâtit d'avance, un bâtiment par pas, les modèles qu'auront les bâtiments à l'âge `age` (gardés en cache par `getModel`).
   * Au passage d'âge, chaque bâtiment qui évolue trouve son modèle tout fait : 15 à 20 ms de moins à l'image de son évolution
   */
  *prepareAge(age: number): Generator<void, void, void> {
    for (const e of [...this.entries.values()]) {
      const to = targetAge(e.b, age);
      if (to === e.b.age || this.ruined.has(e.b.id) || !this.entries.has(e.b.id)) continue;
      getModel(e.b.kind, to, this.opts(e.b));
      yield;
    }
  }

  /** Haut du modèle affiché (y monde) : les flammes d'un incendie se posent sur le toit, pas dans les murs ; null si inconnu */
  topOf(id: number) {
    const e = this.entries.get(id);
    if (!e) return null;
    e.body.updateWorldMatrix(true, false);
    return this.topBox.setFromObject(e.body).max.y;
  }
  private topBox = new THREE.Box3();

  /** Bâtiments abattus (les défenses de l'île pendant une incursion) : ils ne s'affichent plus, leurs ruines les remplacent */
  private ruined = new Set<number>();
  /** Abat un bâtiment (il s'affaisse et disparaît) ou le relève (il resurgit) */
  setRuined(id: number, on: boolean) {
    const e = this.entries.get(id);
    if (!e || this.ruined.has(id) === on) return;
    if (on) { this.ruined.add(id); e.anim = { type: 'fall', t: 0, swapped: true, to: e.b.age }; }
    else { this.ruined.delete(id); e.anim = { type: 'pop', t: 0, swapped: true, to: e.b.age }; e.group.scale.setScalar(0.001); }
  }

  /** Cheminées de tous les bâtiments en monde : (x, y, z, sorte) à la suite */
  chimneys(out: number[]) {
    out.length = 0;
    const v = new THREE.Vector3();
    for (const e of this.entries.values()) {
      if (!e.smoke.length || e.anim || this.ruined.has(e.b.id)) continue;
      e.group.updateMatrixWorld();
      for (let i = 0; i < e.smoke.length; i += 4) {
        v.set(e.smoke[i] + e.body.position.x, e.smoke[i + 1], e.smoke[i + 2] + e.body.position.z).applyMatrix4(e.group.matrixWorld);
        out.push(v.x, v.y, v.z, e.smoke[i + 3]);
      }
    }
    return out;
  }

  /** Appelé quand le relief change : replace verticalement */
  syncHeights() {
    for (const e of this.entries.values()) { e.group.position.y = this.world.groundOf(e.b); e.moved = true; }
  }

  private swayT = 0;

  /** `view` : point visé et distance de la vue ; au-delà de `SWAY_FAR`, drapeaux, enseignes et linge ne sont plus animés (trop petits pour qu'on le voie) */
  update(dt: number, worldAge: number, view?: { x: number; z: number; dist: number }) {
    // drapeaux, enseignes et linge flottent, plus fort quand le vent forcit ; les cloches branlent à leur rythme
    this.swayT += dt;
    CROWD.time.value += dt;
    const gust = 0.55 + wind.speed * 0.9;
    // les manèges tournent sans fin, à leur vitesse
    const far = view ? SWAY_FAR + view.dist * 2 : Infinity;
    for (const e of this.entries.values()) {
      if (!e.sways.length || (view && Math.abs(e.b.x - view.x) + Math.abs(e.b.z - view.z) > far)) continue;
      for (const sw of e.sways) {
        sw.mesh.quaternion.setFromAxisAngle(sw.axis, sw.spin ? this.swayT * sw.spin * 6.28 + sw.phase : (Math.sin(this.swayT * sw.freq * 6.28 + sw.phase) + (sw.steady ? 0 : Math.sin(this.swayT * sw.freq * 11.3 + sw.phase * 2) * 0.3)) * sw.amp * (sw.steady ? 1 : gust));
        if (sw.inst >= 0) { sw.mesh.updateWorldMatrix(true, false); this.swayBatch.setMatrix(sw.inst, sw.mesh.matrixWorld); }
      }
    }
    // de loin, la version simple des modèles qui en ont une (quatre fois par seconde suffit)
    this.lodT -= dt;
    if (view && this.lodT <= 0) {
      this.lodT = 0.25;
      const r = this.lodDist * LOD_K, d2 = view.dist * view.dist, out = (r + LOD_GAP) ** 2 - d2, back = Math.max(0, r - LOD_GAP) ** 2 - d2;
      for (const e of this.entries.values()) {
        const l = e.lod;
        if (!l || e.draped || e.anim) continue;
        const dx = midX(e.b) - view.x, dz = midZ(e.b) - view.z, far = dx * dx + dz * dz > (l.isFar ? back : out);
        if (far !== l.isFar) { l.isFar = far; this.show(e, far ? l.far : l.near, true); }
      }
    }
    // les ailes et les pales tournent, chaque moulin à son rythme (les éoliennes plus vite quand le vent forcit) ; les
    // éoliennes et les roues de pompage se tournent lentement face au vent, le rotor du côté d'où il vient
    for (const e of this.entries.values()) {
      if (e.turn) {
        const want = wind.heading + Math.PI - e.group.rotation.y - e.face, d = Math.atan2(Math.sin(want - e.turn.rotation.y), Math.cos(want - e.turn.rotation.y));
        e.turn.rotation.y += e.aimed ? Math.sign(d) * Math.min(Math.abs(d), dt * 0.35) : d;
        e.aimed = true;
      }
      if (e.beam?.mesh.visible) { e.beam.phase += dt * e.beam.speed; e.beam.mesh.rotation.y = e.beam.phase; }
      if (!e.rotor || !e.spin) continue;
      e.spin.phase += dt * e.spin.speed * (e.turn ? 0.4 + wind.speed * 1.2 : 1);
      e.rotor.quaternion.copy(this.q.setFromAxisAngle(e.spin.axis, e.spin.phase));
    }
    this.evoTimer -= dt;
    if (this.evoTimer <= 0) {
      // au passage d'âge, le plus proche de la vue d'abord, et tout le village en `EVO_ALL` secondes au plus (une évolution
      // toutes les 0,06 s, plus vite s'il y a beaucoup de bâtiments) : la vue du passage d'âge montre la transformation
      let next: Entry | null = null, best = Infinity, left = 0;
      for (const e of this.entries.values()) {
        if (e.anim || e.b.age === targetAge(e.b, worldAge) || this.ruined.has(e.b.id)) continue;
        left++;
        const d = view ? Math.hypot(e.b.x - view.x, e.b.z - view.z) : 0;
        if (d < best) { best = d; next = e; }
      }
      this.evoTimer = Math.min(0.06, EVO_ALL / Math.max(1, left));
      if (next) next.anim = { type: 'evolve', t: 0, swapped: false, to: targetAge(next.b, worldAge) };
    }
    for (const e of this.entries.values()) {
      const a = e.anim;
      if (!a) continue;
      a.t += dt;
      // la dernière image de l'animation doit aussi passer dans le lot
      e.moved = true;
      if (a.type === 'fall') {
        // abattu : il s'affaisse sur lui-même, puis ne reste que sa ruine
        const k = Math.min(1, a.t / 0.45);
        e.group.scale.set(1 + 0.12 * k, Math.max(0.001, 1 - k * k), 1 + 0.12 * k);
        if (k >= 1) { e.anim = null; e.group.scale.setScalar(0.001); }
      } else if (a.type === 'pop') {
        const k = Math.min(1, a.t / 0.5);
        e.group.scale.setScalar(Math.max(0.001, easeOutBack(k)));
        if (k >= 1) { e.anim = null; e.group.scale.setScalar(1); }
      } else {
        if (a.t < 0.3) { const k = a.t / 0.3; e.group.scale.set(1 + 0.1 * k, Math.max(0.05, 1 - k * 0.95), 1 + 0.1 * k); }
        else {
          if (!a.swapped) { a.swapped = true; this.world.evolve(e.b, a.to); this.refresh(e.b); }
          const k = Math.min(1, (a.t - 0.3) / 0.5);
          const s = Math.max(0.001, easeOutBack(k));
          e.group.scale.set(s, s, s);
          if (k >= 1) { e.anim = null; e.group.scale.setScalar(1); }
        }
      }
    }
    this.syncBatch();
  }
}
