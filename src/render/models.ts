import * as THREE from 'three';
import { schoolSignParts } from './models/schoolSign';
import { reaversBell, type BellKit } from './models/bell';
import { pirateTale } from '../sim/tale';
import { Parts, setTint, setKinTint, setSkinSwap, type Glow } from './parts';
import { TEAM_A, TEAM_B, TEAM_BANNER, TEAM_EMBLEM, TEAM_FLAG, TEAM_FLAG_R } from './teamPaint';
import { discWater, rectWater, ringWater, splashWater, splashRing, fallWater, curtainWater, sheetWater, waterTint } from './buildingWater';
import { KindId, KINDS, smallSize, isRampart, isLinear } from '../build/catalog';
import { decorModel, DecorKit } from './decor';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeFit, hasModel, ModelName } from './assets';
import { hash2 } from '../core/rng';
import { drawRocket } from './rocket';
import { defTower, defBarracks, type DefKit } from './defenses';
import { circus, type CircusKit } from './circus';
import { arena, type ArenaKit } from './arena';
import { explorersHouse } from './explorers';
import { cemetery } from './cemetery';
import type { ModelKit } from './frame';
import { quarryModel } from './quarry';
import { sawmillModel } from './sawmill';
import { apiaryModel } from './apiary';
import { windmillModel } from './windmill';
import { guardPostModel } from './guardpost';
import { aeroModel } from './aero';
import { campusModel } from './campus';
import { turbineModel, type TurbineKit } from './turbine';
import { mineModel } from './mine';
import { oilwellModel } from './oilwell';
import { carworksModel } from './carworks';
import { officeModel } from './office';
import { harborModel } from './harbor';
import { tradepostModel } from './tradepost';
import { shipyardModel } from './shipyard';
import { heliportModel } from './heliport';
import { stationModel } from './station';
import { tavernModel } from './tavern';
import { bathsModel } from './baths';
// façon maquette, lot 3 : commerces et loisirs
// façon maquette, lot 4 : services
import { policeModel } from './police';
import { fireModel } from './fire';
// façon maquette, lot 5 : campagne
// façon maquette, transports et eau
import { maglevModel } from './maglev';
import { airportModel } from './airport';
import { pierModel } from './pier';
import { racetrack } from './racetrack';
import { powerplant } from './powerplant';
import { rampartWall, rampartGate } from './ramparts';
import { rod, shipHull } from './models/orientShips';
import { frontInfirmary, frontForge, fortModel, coastBattery, garrisonBarracks, milHospital, soldierClub, garrisonHouse, milHeliport, radarStation, type FrontKit } from './models/frontline';
import { allyBarracks, allyShipyard, allyHospital, merchantPort, exchangeHall, commonSchool, dispensary, researchCenter, gamesSite, setConcessionSepti, type ConcessionKit } from './models/concession';
import type { People } from '../world/archipelago';
import { currentCiv, civDone, setCiv } from '../civ';
import { mahinaLook, setFigureAge, skinSwapOf } from './figCiv';
import { civRecolor, mahinaModel, type MahinaKit } from './models/civ-polynesiens';
import { civFreighter } from './models/civShips';

/**
 * Bâtiments importés (CC0), par sorte puis par âge : leurs variantes ; null ou absent, le modèle procédural. Il ne reste que
 * les petites fermes antiques de Quaternius : les chaumières, forges, églises, moulins, châteaux, immeubles et bureaux des
 * packs KayKit et Kenney, d'un autre style que le reste, ont laissé la place aux modèles dessinés
 */
const IMPORTED: Partial<Record<KindId, (ModelName[] | null)[]>> = {
  farm: [null, ['a_farm', 'a_farm2']],
};
/** Part de la case occupée par un modèle importé (sa plus grande largeur) ; les maisons laissent une ruelle entre voisines */
const FIT: Partial<Record<KindId, number>> = { well: 0.62, mill: 0.9, landmark: 0.95, house: 0.84 };
/**
 * Rangs d'un toit importé : sur chaque pan incliné, des baguettes à hauteurs régulières, d'un ton plus sombre que le pan
 * (ardoises, tuiles ou bottes de chaume en rangs), là où le modèle n'a qu'une grande face lisse
 */
function roofLines(g: THREE.BufferGeometry, step: number): THREE.BufferGeometry | null {
  const pos = g.attributes.position, col = g.attributes.color, out: THREE.BufferGeometry[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), cc = new THREE.Color();
  const m = new THREE.Matrix4(), ax = new THREE.Vector3(), az = new THREE.Vector3();
  for (let t = 0; t < pos.count; t += 3) {
    a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); c.fromBufferAttribute(pos, t + 2);
    n.subVectors(b, a).cross(c.clone().sub(a));
    const area = n.length() / 2;
    n.normalize();
    if (n.y < 0.3 || n.y > 0.93 || area < 0.0015) continue;
    if (col) cc.fromBufferAttribute(col, t).multiplyScalar(0.78); else cc.setRGB(0.4, 0.4, 0.45);
    const lo = Math.min(a.y, b.y, c.y), hi = Math.max(a.y, b.y, c.y);
    for (let h = Math.ceil(lo / step + 0.3) * step; h < hi - step * 0.3; h += step) {
      const pts: THREE.Vector3[] = [];
      for (const [p, q] of [[a, b], [b, c], [c, a]]) if ((p.y - h) * (q.y - h) < 0) pts.push(p.clone().lerp(q, (h - p.y) / (q.y - p.y)));
      if (pts.length < 2) continue;
      const len = pts[0].distanceTo(pts[1]);
      if (len < 0.02) continue;
      ax.subVectors(pts[1], pts[0]).normalize();
      az.crossVectors(ax, n).normalize();
      const box = new THREE.BoxGeometry(len, 0.006, 0.014).toNonIndexed();
      box.applyMatrix4(m.makeBasis(ax, n, az).setPosition(pts[0].clone().add(pts[1]).multiplyScalar(0.5).addScaledVector(n, 0.004)));
      for (const name of Object.keys(box.attributes)) if (!(name in g.attributes)) box.deleteAttribute(name);
      if (col) box.setAttribute('color', new THREE.BufferAttribute(new Float32Array(box.attributes.position.count * 3).map((_, i) => [cc.r, cc.g, cc.b][i % 3]), 3));
      if (Object.keys(g.attributes).some((name) => !(name in box.attributes))) continue;
      out.push(box);
    }
  }
  return out.length ? mergeGeometries(out, false) : null;
}

/** Modèle importé de la sorte et de l'âge, s'il y en a : façade vers +z, à l'échelle de la case ; fumée au sommet des ateliers */

/**
 * Abords des modèles importés qui, seuls sur l'herbe, faisaient pauvres : margelle dallée, auge, seaux et porteuse d'eau au
 * puits ; caisses, tonneaux et chalands à l'étal du marché ; épouvantail, gerbes,
 * poules et fermier à la petite ferme
 */
function importedExtras(p: Parts, kind: KindId, age: number) {
  if (kind === 'well' && (age === 1 || age === 2)) {
    p.cyl(0.42, 0.43, 0.008, 14, 0, 0, 0, age === 1 ? 0xd9cdb6 : 0xb8b0a0);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; p.box(0.08, 0.004, 0.05, Math.sin(a) * 0.36, 0.008, Math.cos(a) * 0.36, dark(age === 1 ? 0xd9cdb6 : 0xb8b0a0, 0.86 + (i % 3) * 0.06), a); }
    p.box(0.22, 0.06, 0.08, 0.3, 0.008, 0.32, C.stone, -0.6); waterRect(p, 0.3, 0.06 + 0.006, 0.32, 0.19, 0.06, -0.6);
    for (const [x, z] of [[-0.34, 0.2], [-0.4, 0.1]]) { p.cyl(0.025, 0.02, 0.04, 7, x, 0.008, z, C.wood); p.cyl(0.026, 0.026, 0.005, 7, x, 0.03, z, C.darkwood); }
    figure(p, -0.28, 0.34, age === 1 ? 0xf2ead8 : 0x8a5a3a, 2.4, false, 0x2a2420);
    p.cyl(0.016, 0.022, 0.05, 7, -0.24, 0.1, 0.3, age === 1 ? C.terracotta : 0x9a7a5a);
    for (const [x, z, c] of [[0.38, -0.3, 0xf2a6c8], [0.34, -0.38, 0xf2d24a]] as number[][]) p.sphere(0.03, x, 0.02, z, c, 0, 0.7);
  } else if (kind === 'gather' && age === 2) {
    for (const [x, z] of [[0.4, 0.4], [-0.4, 0.38]]) { p.cyl(0.04, 0.04, 0.09, 8, x, 0, z, 0x9a6a44); for (const y of [0.02, 0.07]) p.cyl(0.042, 0.042, 0.008, 8, x, y, z, C.darkwood); }
    p.box(0.08, 0.07, 0.08, 0.32, 0, 0.44, 0xb48a5e, 0.3); p.sphere(0.035, -0.32, 0.03, 0.44, 0xd8c49a, 0, 0.8);
    p.box(0.1, 0.06, 0.07, -0.42, 0, -0.38, C.wood); for (let k = 0; k < 2; k++) p.sphere(0.014, -0.44 + k * 0.03, 0.07, -0.38, C.white);
    figure(p, 0.15, 0.42, 0x3a5a9a, Math.PI); figure(p, -0.12, 0.44, 0xb8443a, Math.PI + 0.3);
    p.cyl(0.03, 0.022, 0.03, 8, -0.09, 0.08, 0.4, 0xc8a070);
  } else if (kind === 'farm' && age === 1) {
    p.cyl(0.006, 0.008, 0.26, 4, 0.38, 0, 0.32, C.darkwood); p.box(0.14, 0.012, 0.012, 0.38, 0.2, 0.32, C.darkwood);
    p.box(0.04, 0.06, 0.03, 0.38, 0.15, 0.32, 0xc8a070); p.sphere(0.022, 0.38, 0.23, 0.32, 0xe8d6b0); p.cone(0.035, 0.03, 6, 0.38, 0.245, 0.32, 0xd8b860);
    for (const [x, z] of [[-0.38, -0.36], [-0.3, -0.4], [-0.34, -0.3]]) p.cone(0.035, 0.11, 6, x, 0, z, 0xe0c060);
    for (let k = 0; k < 4; k++) { const x = -0.32 + (k % 2) * 0.07, z = 0.34 + Math.floor(k / 2) * 0.06; p.box(0.025, 0.022, 0.035, x, 0, z, C.white, k); p.box(0.01, 0.01, 0.01, x, 0.022, z + 0.015, 0xd84a3e); }
    figure(p, 0.2, 0.4, 0x8a6a4a, Math.PI);
  }
}

function importedModel(kind: KindId, age: number, v: number, size: number): Model | null {
  const names = IMPORTED[kind]?.[age]?.filter(hasModel);
  if (!names?.length) return null;
  const name = names[v % names.length], key = `m|${kind}|${age}|${name}|${size}`;
  const known = cache.get(key);
  if (known) return known;
  let body = bakeFit(name, size * (FIT[kind] ?? 0.92), 0);
  if (!body) return null;
  // autour des modèles importés posés seuls (le puits, l'étal du marché, la petite ferme) : des abords dessinés
  let glow: THREE.BufferGeometry | null = null;
  const ex = new Parts();
  importedExtras(ex, kind, age);
  if (ex.body.length) { const b = ex.build(); body = mergeGeometries([body, b.body], false) ?? body; glow = b.glow; }
  // les toits des maisons prennent des rangs d'ardoises, de tuiles ou de chaume
  if (kind === 'house') { const lines = roofLines(body, 0.032); if (lines) body = mergeGeometries([body, lines], false) ?? body; }
  const m: Model = { body, glow, smoke: [], rotor: null, vane: null };
  cache.set(key, m);
  return m;
}

export const C = {
  cream: 0xf4e8d0, pink: 0xf1c9c4, mint: 0xcde8d6, sky: 0xcfe2f0, butter: 0xf8e5a6, lav: 0xd8cdea, white: 0xf7f3ec,
  terracotta: 0xe39a86, thatch: 0xdcc080, slate: 0x8e9bb4, brown: 0xb48a68, red: 0xd8786c, teal: 0x86c4b8,
  wood: 0xb08968, darkwood: 0x7a6355, stone: 0xcfcac2, darkstone: 0x9d9890, dirt: 0xcdb08a, gold: 0xe8c66a,
  green: 0x9ccf92, darkgreen: 0x7fb87f, door: 0x7a5a48, win: 0x9db4c6, brick: 0xd98f80, darkbrick: 0xb4685c,
  glass: 0xbfe0ee, roofdark: 0x6f7c96, metal: 0x9aa3ad, flame: 0xffb15c, water: 0x8fd0e0, hide: 0xd9b99b,
};
const WALLS = [C.cream, C.pink, C.mint, C.sky, C.butter, C.lav];
const ROOFS = [C.terracotta, C.teal, C.red, C.slate, C.brown, C.thatch];

export interface ModelOpts {
  v: number; L: boolean; R: boolean; F: boolean;
  /** resté en 1 × 1 (ancienne partie) */
  small?: boolean;
  /** maisons : variante du bloc de maisons accolées, commune à tout le bloc (la couleur de son toit) */
  row?: number;
  /** tours de l'âge futuriste : rang dans la ligne d'horizon, de 0 (immeuble bas) à 3 (gratte-ciel) */
  tier?: number;
  /** remparts : les côtés reliés à un autre pan (WALL_N, E, S, W de hellBase.ts), pour se raccorder aux voisins */
  mask?: number;
  /** sans ses personnages du milieu, le temps d'un spectacle qui a les siens (les combattants de l'arène, voir shows.ts) */
  bare?: boolean;
}

/** Bâtiments passés en 2 × 2 dont le modèle procédural est dessiné pour une case : on l'agrandit d'autant */
const UPSCALE: KindId[] = ['temple', 'workshop', 'mill'];
const UP = 1.85;
/** Agrandissement du modèle : ceux d'UPSCALE sur 2 × 2 ; le forum, dessiné pour 2 × 2, passé en 3 × 3 avec la place du village */
const upOf = (kind: KindId, size: number) => (size === 2 && UPSCALE.includes(kind) ? UP : size === 3 && kind === 'forum' ? 1.5 : 1);
/** Géométries d'un bâtiment, et sommets de ses cheminées (x, y, z, sorte : 0 foyer, 1 feu de bois, 2 forge ou usine) */
export interface Model {
  body: THREE.BufferGeometry; glow: THREE.BufferGeometry | null; smoke: number[];
  /** pièce qui tourne (ailes, pales) : centrée sur son moyeu `pivot`, autour de `axis`, à `speed` radians par seconde */
  rotor?: { geo: THREE.BufferGeometry; pivot: [number, number, number]; axis: [number, number, number]; speed: number } | null;
  /**
   * tête qui se tourne face au vent (éolienne, roue de pompage) autour de l'axe vertical `pivot` (x, z) : le rotor y est
   * accroché, avec la tête `geo` (gouvernail, nacelle) ou tout le modèle (`whole`) ; `face` : cap du rotor dans le modèle
   */
  vane?: { pivot: [number, number]; face: number; whole: boolean; geo: THREE.BufferGeometry | null } | null;
  /** pièces qui se balancent (drapeaux, bannières, enseignes pendues, linge, cloches) autour d'un axe passant par `pivot` */
  sways?: { geo: THREE.BufferGeometry; glow?: THREE.BufferGeometry | null; pivot: [number, number, number]; axis: [number, number, number]; amp: number; freq: number; spin?: number; steady?: boolean }[];
  /** personnages animés (voir `animPart`) : une seule géométrie, que le shader des foules anime */
  crowd?: THREE.BufferGeometry | null;
  /** faisceau tournant d'un phare (voir `beacon.ts`) : le cœur de la lanterne, la couleur, la vitesse (tours par seconde) */
  beam?: { pivot: [number, number, number]; color: number; speed: number } | null;
  /** version simplifiée vue de loin (corps et lumières, même repère), prise par `BuildingView` au-delà de `lodDist` */
  far?: { body: THREE.BufferGeometry; glow: THREE.BufferGeometry | null } | null;
}

/**
 * Sol du modèle en cours : la plupart des bâtiments n'ont plus de dalle pleine (un aplat gris sur toute la parcelle) ; le vrai
 * sol (herbe, sable du biome) se voit entre leurs détails, et le modèle descend d'autant pour ne pas flotter
 */
let sinkOut = 0;
function sink(h: number) { sinkOut = Math.max(sinkOut, h); }
/** Pièces de la version de loin du modèle en cours (`Model.far`), si le modèle en dessine une */
let farOut: Parts | null = null;
function farParts() { return (farOut ??= new Parts()); }

/**
 * Pièces du modèle en cours qui se balancent : dessinées autour de leur `pivot` (en 0, 0, 0), elles oscillent autour de `axis`
 * d'au plus `amp` radians, `freq` fois par seconde environ (plus fort quand le vent forcit)
 */
let swayOut: { p: Parts; pivot: [number, number, number]; axis: [number, number, number]; amp: number; freq: number; spin?: number; steady?: boolean }[] = [];
function sway(pivot: [number, number, number], axis: [number, number, number], amp: number, freq: number) {
  const s = { p: new Parts(), pivot, axis, amp, freq };
  swayOut.push(s);
  return s.p;
}
/** Pièce qui se balance comme un manège (bateau pirate, nacelle), à son rythme, sans dépendre du vent */
function swing(pivot: [number, number, number], axis: [number, number, number], amp: number, freq: number) {
  const s = { p: new Parts(), pivot, axis, amp, freq, steady: true };
  swayOut.push(s);
  return s.p;
}
/**
 * Personnages animés du modèle en cours : chaque pièce (corps et tête, bras, jambes) est dessinée à part, avec son pivot, son
 * axe, l'amplitude, la fréquence et la phase de son balancement et la hauteur de son rebond ; le shader des foules les anime
 * (`crowdMat`). Elles sont réunies dans `Model.crowd`. Seuls les personnages posés sur le modèle lui-même s'animent (pas ceux
 * d'une pièce qui tourne ou se balance déjà)
 */
let crowdOut: THREE.BufferGeometry[] = [];
let mainParts: Parts | null = null;
type V3 = [number, number, number];
function animPart(draw: (q: Parts) => void, pivot: V3, axis: V3, amp: number, freq: number, phase: number, bounce = 0) {
  const q = new Parts();
  draw(q);
  if (!q.body.length) return;
  const g = q.build(false).body, n = g.attributes.position.count;
  const piv = new Float32Array(n * 3), ax = new Float32Array(n * 3), an = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { piv.set(pivot, i * 3); ax.set(axis, i * 3); an.set([amp, freq, phase, bounce], i * 4); }
  g.setAttribute('aPivot', new THREE.BufferAttribute(piv, 3));
  g.setAttribute('aAxis', new THREE.BufferAttribute(ax, 3));
  g.setAttribute('aAnim', new THREE.BufferAttribute(an, 4));
  crowdOut.push(g);
}
/**
 * Échelle des personnages du modèle en cours : un modèle dessiné pour une case puis agrandi (UPSCALE) les dessine d'autant
 * plus petits, pour qu'une fois agrandis ils gardent la taille des habitants qui marchent (le prêtre et la fidèle du temple
 * antique, le technicien de l'éolienne)
 */
let lifeK = 1, lifeIn = false;
/**
 * Dessine (`draw`) des personnages, une bête, un véhicule à la taille des habitants, réduits autour de leur pied (x, y, z) dans
 * un modèle agrandi ; `k` : agrandit en plus un dessin fait plus petit qu'un habitant (le potier à son tour). Les pièces animées
 * suivent (pivots, rebonds) ; un personnage dans un groupe déjà ramené à la bonne taille n'est pas réduit deux fois
 */
function lifeSize(p: Parts, x: number, y: number, z: number, draw: () => void, k = 1) {
  if (lifeIn) { draw(); return; }
  const nb = p.body.length, ng = p.glow.length, nc = crowdOut.length;
  lifeIn = true;
  draw();
  lifeIn = false;
  const s = k * lifeK;
  if (Math.abs(s - 1) < 1e-6) return;
  const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
  for (const g of [...p.body.slice(nb), ...p.glow.slice(ng)]) g.applyMatrix4(m);
  const v = new THREE.Vector3();
  for (const g of crowdOut.slice(nc)) {
    g.applyMatrix4(m);
    const pv = g.attributes.aPivot, an = g.attributes.aAnim;
    for (let i = 0; i < pv.count; i++) { v.fromBufferAttribute(pv, i).applyMatrix4(m); pv.setXYZ(i, v.x, v.y, v.z); an.setW(i, an.getW(i) * s); }
  }
}
/**
 * Dessine (`draw`) un morceau du modèle en cours autour de l'origine, puis le pose en (x, z), tourné de `ry` et agrandi `k`
 * fois : ses personnages gardent la taille des habitants (dessinés d'autant plus petits, voir lifeSize) ; modèles importés,
 * cheminées, foules animées et pièces qui se balancent ou tournent suivent. Sert à reprendre un modèle d'une case au milieu
 * d'une grande place, ou à tourner un étal vers elle
 */
function placed(p: Parts, x: number, z: number, ry: number, k: number, draw: () => void) {
  const nb = p.body.length, ng = p.glow.length, na = attachOut.length, nc = crowdOut.length, ns = smokeOut.length, nw = swayOut.length, k0 = lifeK;
  lifeK = k0 / k;
  draw();
  lifeK = k0;
  const rot = new THREE.Matrix4().makeRotationY(ry), local = rot.clone().multiply(new THREE.Matrix4().makeScale(k, k, k));
  const m = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(local), v = new THREE.Vector3();
  for (const g of [...p.body.slice(nb), ...p.glow.slice(ng), ...attachOut.slice(na)]) g.applyMatrix4(m);
  for (const g of crowdOut.slice(nc)) {
    g.applyMatrix4(m);
    const pv = g.attributes.aPivot, ax = g.attributes.aAxis, an = g.attributes.aAnim;
    for (let i = 0; i < pv.count; i++) {
      v.fromBufferAttribute(pv, i).applyMatrix4(m); pv.setXYZ(i, v.x, v.y, v.z);
      v.fromBufferAttribute(ax, i).applyMatrix4(rot); ax.setXYZ(i, v.x, v.y, v.z);
      an.setW(i, an.getW(i) * k);
    }
  }
  for (let i = ns; i + 3 < smokeOut.length; i += 4) { v.set(smokeOut[i], smokeOut[i + 1], smokeOut[i + 2]).applyMatrix4(m); smokeOut[i] = v.x; smokeOut[i + 1] = v.y; smokeOut[i + 2] = v.z; }
  // une pièce qui se balance est dessinée autour de son pivot : elle tourne et grandit sur place, le pivot se déplace
  for (const sw of swayOut.slice(nw)) {
    for (const g of [...sw.p.body, ...sw.p.glow]) g.applyMatrix4(local);
    sw.pivot = v.set(...sw.pivot).applyMatrix4(m).toArray() as [number, number, number];
    sw.axis = v.set(...sw.axis).applyMatrix4(rot).toArray() as [number, number, number];
  }
}

/** Attitude d'un personnage : il flâne et discute (et gesticule), il acclame bras levés, il court sur place */
type Pose = 'idle' | 'cheer' | 'run';

/** Pièce du modèle en cours qui tourne sans fin autour de `axis` passant par `pivot`, à `speed` tours par seconde (manèges) */
function turning(pivot: [number, number, number], axis: [number, number, number], speed: number) {
  const s = { p: new Parts(), pivot, axis, amp: 0, freq: 0, spin: speed };
  swayOut.push(s);
  return s.p;
}

/** Cheminées du modèle en cours de construction */
let smokeOut: number[] = [];
function smoke(x: number, y: number, z: number, kind: number) { smokeOut.push(x, y, z, kind); }

/** Modèles importés posés sur la parcelle du modèle en cours (ex. la tour de guet KayKit de la caserne médiévale) */
let attachOut: THREE.BufferGeometry[] = [];
/** Pose une variante du modèle importé, large de `width`, en (x, z) ; false s'il n'est pas chargé */
function attach(names: ModelName[], v: number, width: number, x: number, z: number, ry = 0, remap?: (c: THREE.Color) => void, sy = 1, skip?: RegExp): boolean {
  const ok = names.filter(hasModel);
  const g = ok.length ? bakeFit(ok[v % ok.length], width, ry, remap, skip) : null;
  if (!g) return false;
  attachOut.push(g.scale(1, sy, 1).translate(x, 0, z));
  return true;
}

/** Recolore le rouge vif d'un modèle importé (toiles, tuiles) : peaux tannées, chaume… pour la Préhistoire */
const unRed = (to: number) => {
  const t = new THREE.Color(to);
  return (c: THREE.Color) => { if (c.r > c.g * 1.6 && c.r > c.b * 1.6) { const l = c.r * 0.6 + 0.55; c.copy(t).multiplyScalar(Math.min(1.15, l)); } };
};

/** Le dessus du dernier modèle posé (faces tournées vers le ciel au-dessus de `minY`) prend une couleur, nuancée face à face */
function recolorTop(minY: number, color: number) {
  const g = attachOut[attachOut.length - 1], pos = g.attributes.position, col = g.attributes.color, c = new THREE.Color();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let t = 0; t < pos.count; t += 3) {
    a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); d.fromBufferAttribute(pos, t + 2);
    if ((a.y + b.y + d.y) / 3 < minY || b.clone().sub(a).cross(d.clone().sub(a)).normalize().y < 0.3) continue;
    c.setHex(color).multiplyScalar(0.9 + ((t / 3) % 5) * 0.04);
    for (let j = 0; j < 3; j++) col.setXYZ(t + j, c.r, c.g, c.b);
  }
}


/** Soulève le dernier modèle posé (sur un dallage, un socle) */
const lift = (h: number) => { attachOut[attachOut.length - 1].translate(0, h, 0); };

/** Marbre trop blanc : une pierre crème, plus chaude */
const toMarble = (c: THREE.Color) => { if (c.r > 0.85 && c.g > 0.85 && c.b > 0.85) c.setRGB(0.95, 0.91, 0.82); };

/**
 * Toit de tuiles sur le dernier modèle posé : ses pans (faces inclinées au-dessus de `minY`) prennent la couleur des tuiles,
 * puis on y pose des rangées de tuiles couvre-joints, un faîtage, des antéfixes le long des égouts et des acrotères aux angles
 */
function tileRoof(p: Parts, minY: number, color: number) {
  const g = attachOut[attachOut.length - 1], pos = g.attributes.position, col = g.attributes.color, c = new THREE.Color(color);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let t = 0; t < pos.count; t += 3) {
    a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); d.fromBufferAttribute(pos, t + 2);
    if ((a.y + b.y + d.y) / 3 < minY) continue;
    const ny = Math.abs(b.clone().sub(a).cross(d.clone().sub(a)).normalize().y);
    if (ny < 0.3) continue;
    for (let j = 0; j < 3; j++) col.setXYZ(t + j, c.r, c.g, c.b);
    // les pans inclinés donnent l'emprise du toit, l'égout et le faîte
    if (ny > 0.95) continue;
    for (const v of [a, b, d]) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
  }
  if (x0 > x1) return;
  // faîtage le long du plus grand côté ; u le long du faîtage, v en travers des pans
  const alongX = x1 - x0 >= z1 - z0;
  const [u0, u1, v0, v1] = alongX ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const vc = (v0 + v1) / 2, half = (v1 - v0) / 2, rise = y1 - y0, slope = Math.atan2(rise, half), len = Math.hypot(rise, half);
  const at = (u: number, y: number, v: number): [number, number, number] => (alongX ? [u, y, v] : [v, y, u]);
  const tileC = dark(color, 0.84), capC = dark(color, 0.74), marble = 0xf2ead8;
  const n = Math.max(4, Math.round((u1 - u0) / 0.045));
  for (const side of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const u = u0 + 0.012 + ((u1 - u0 - 0.024) * i) / n, [x, y, z] = at(u, (y0 + y1) / 2 + 0.008, vc + (side * half) / 2);
      if (alongX) p.add(new THREE.BoxGeometry(0.011, 0.011, len * 0.98), x, y, z, tileC, 0, false, 0, side * slope);
      else p.add(new THREE.BoxGeometry(len * 0.98, 0.011, 0.011), x, y, z, tileC, 0, false, -side * slope, 0);
      // antéfixes de marbre au bout d'une rangée sur deux
      if (i % 2 === 0) { const [ex, ey, ez] = at(u, y0 - 0.004, vc + side * half); p.box(0.014, 0.022, 0.014, ex, ey, ez, marble); }
    }
  // faîtage
  const [rx, ry, rz] = at((u0 + u1) / 2, y1 - 0.004, vc);
  p.box(alongX ? u1 - u0 : 0.03, 0.018, alongX ? 0.03 : u1 - u0, rx, ry, rz, capC);
  // acrotères : palmettes aux deux bouts du faîte, petits socles aux angles
  for (const u of [u0 + 0.01, u1 - 0.01]) {
    const [ax, ay, az] = at(u, y1, vc);
    p.cone(0.022, 0.05, 5, ax, ay, az, marble);
    for (const side of [-1, 1]) { const [cx, cy, cz] = at(u, y0, vc + side * half * 0.96); p.sphere(0.014, cx, cy + 0.014, cz, marble); }
  }
}

// ---------- Antiquité : le sol au pied des bâtiments (dallages, degrés, mosaïques, parterres, statues, jarres, étals) ----------

const MARBLE = 0xeee4d0, TRAVERTINE = 0xd8ccb4;

/** Joints d'un dallage posé à la hauteur y, de (x0, z0) à (x1, z1), en dalles de `step` : fines lignes sombres croisées */
function flagJoints(p: Parts, x0: number, z0: number, x1: number, z1: number, y: number, step: number, color = 0xb8ab92) {
  for (let x = x0 + step; x < x1 - 0.01; x += step) p.box(0.004, 0.002, z1 - z0, x, y, (z0 + z1) / 2, color);
  for (let z = z0 + step, r = 0; z < z1 - 0.01; z += step, r++) p.box(x1 - x0, 0.002, 0.004, (x0 + x1) / 2, y, z, color);
}

/** Degrés de marbre (`n` marches) qui montent de y à y + h vers -z, larges de w, la première marche en z */
function steps(p: Parts, x: number, y: number, z: number, w: number, h: number, n = 3, ry = 0) {
  const s = Math.sin(ry), c = Math.cos(ry);
  // chaque marche va de son nez jusqu'au mur, n × 3 cm derrière la première
  for (let k = 0; k < n; k++) { const d = 0.03 * (n - k), u = -(k + n) * 0.015; p.box(w, (h * (k + 1)) / n, d, x + u * s, y, z + u * c, k % 2 ? MARBLE : dark(MARBLE, 0.94), ry); }
}

/**
 * Mosaïque posée à plat (w × d) : bordure à la grecque de tesselles alternées, champ clair, rosace centrale à deux couronnes
 * et quatre motifs aux coins
 */
function mosaic(p: Parts, x: number, y: number, z: number, w: number, d: number, ry = 0, tint = 0xb8553a) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u: number, v: number): [number, number] => [x + u * c + v * s, z - u * s + v * c];
  p.add(new THREE.BoxGeometry(w, 0.003, d), x, y, z, 0xf2e8d2, ry);
  const n = Math.max(4, Math.round(w / 0.04)), m = Math.max(3, Math.round(d / 0.04));
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const [px, pz] = at(-w / 2 + (i + 0.5) * (w / n), e * (d / 2 - 0.012)); p.add(new THREE.BoxGeometry(w / n - 0.004, 0.004, 0.018), px, y + 0.001, pz, i % 2 ? 0x2a2a30 : tint, ry); }
  for (let i = 1; i < m - 1; i++) for (const e of [-1, 1]) { const [px, pz] = at(e * (w / 2 - 0.012), -d / 2 + (i + 0.5) * (d / m)); p.add(new THREE.BoxGeometry(0.018, 0.004, d / m - 0.004), px, y + 0.001, pz, i % 2 ? tint : 0x2a2a30, ry); }
  const r = Math.min(w, d) * 0.3;
  p.add(new THREE.CircleGeometry(r, 12).rotateX(-Math.PI / 2), x, y + 0.0025, z, 0x3a6a8a, ry);
  p.add(new THREE.CircleGeometry(r * 0.68, 8).rotateX(-Math.PI / 2), x, y + 0.003, z, 0xd8a03a, ry + 0.4);
  p.add(new THREE.CircleGeometry(r * 0.3, 6).rotateX(-Math.PI / 2), x, y + 0.0035, z, tint, ry);
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [px, pz] = at(u * (w / 2 - 0.05), v * (d / 2 - 0.05)); p.add(new THREE.BoxGeometry(0.03, 0.004, 0.03), px, y + 0.001, pz, 0x6a8a5a, ry + Math.PI / 4); }
}

/** Parterre bordé d'une margelle de pierre : terre, buissons taillés, fleurs, un petit cyprès au milieu si `tall` */
function parterre(p: Parts, x: number, y: number, z: number, w: number, d: number, seed: number, tall = false) {
  for (const e of [-1, 1]) { p.box(w, 0.03, 0.016, x, y, z + e * (d / 2 - 0.008), TRAVERTINE); p.box(0.016, 0.03, d, x + e * (w / 2 - 0.008), y, z, TRAVERTINE); }
  p.box(w - 0.03, 0.022, d - 0.03, x, y, z, 0x7a5a3e);
  const n = Math.max(2, Math.round((w * d) / 0.02));
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash2(i, k, seed), px = x + (h(1) - 0.5) * (w - 0.06), pz = z + (h(2) - 0.5) * (d - 0.06);
    if (i % 3 === 0) p.sphere(0.012, px, y + 0.034, pz, [0xd84a6e, 0xf2d24a, 0xf2f0ea, 0xb87ad8][i % 4]);
    else p.sphere(0.022 + h(3) * 0.01, px, y + 0.03, pz, h(4) > 0.5 ? 0x6f9a52 : 0x5a8a46, 0, 0.8);
  }
  if (tall) cypress(p, x, z, 0.2);
}

/** Statue de marbre sur son socle mouluré : le personnage drapé, un bras levé, tourné vers `ry` */
function statue(p: Parts, x: number, y: number, z: number, ry = 0, s = 1) {
  p.box(0.08 * s, 0.02 * s, 0.08 * s, x, y, z, TRAVERTINE, ry); p.box(0.062 * s, 0.08 * s, 0.062 * s, x, y + 0.02 * s, z, MARBLE, ry); p.box(0.074 * s, 0.014 * s, 0.074 * s, x, y + 0.1 * s, z, TRAVERTINE, ry);
  const t = y + 0.114 * s;
  p.cyl(0.018 * s, 0.026 * s, 0.1 * s, 7, x, t, z, 0xf4ecdc);
  p.cyl(0.02 * s, 0.018 * s, 0.03 * s, 7, x, t + 0.1 * s, z, 0xf4ecdc);
  p.sphere(0.014 * s, x, t + 0.142 * s, z, 0xf4ecdc);
  p.add(new THREE.BoxGeometry(0.012 * s, 0.07 * s, 0.012 * s).translate(0, 0.035 * s, 0), x + Math.cos(ry) * 0.022 * s, t + 0.115 * s, z - Math.sin(ry) * 0.022 * s, 0xf4ecdc, ry, false, -0.4);
  p.add(new THREE.BoxGeometry(0.03 * s, 0.07 * s, 0.01 * s), x - Math.cos(ry) * 0.012 * s, t + 0.04 * s, z + Math.sin(ry) * 0.012 * s, 0xe8dcc8, ry, false, 0.15);
}

/**
 * Fronton sculpté sur un pignon déjà dessiné (base large de `w` à hauteur y, sommet à y + h, face vers +z en z) : corniches
 * rampantes et horizontale en relief ; au tympan, une figure assise au centre sous une couronne dorée, deux debout, deux
 * allongées dans les angles ; acrotères dorés aux angles
 */
function pediment(p: Parts, x: number, y: number, z: number, w: number, h: number, stone: number, relief = 0xe6dcc6, gold = C.gold, back = 0xa8604a) {
  const a = Math.atan2(h, w / 2), len = Math.hypot(w / 2, h) + 0.02, k = h / 0.22, d = z + 0.008;
  // le fond peint du tympan, d'où se détachent les figures
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2 + 0.04, 0, 0, w / 2 - 0.04, 0, 0, 0, h - 0.025, 0], 3));
  p.add(tri, x, y, z + 0.003, back);
  p.add(slab(w + 0.05, 0.022, 0.04, F_PZ | F_PY | F_PX | F_NX), x, y - 0.011, z + 0.012, stone);
  for (const s of [-1, 1]) p.add(slab(len, 0.02, 0.04, F_PZ | F_PY), x + (s * w) / 4, y + h / 2 + 0.008, z + 0.012, stone, 0, false, -s * a);
  // la figure assise et sa couronne, les deux debout, les deux allongées
  p.add(slab(0.05 * k, 0.07 * k, 0.012, F_PZ | F_PY | F_PX | F_NX), x, y + 0.035 * k, d, relief);
  p.add(slab(0.03 * k, 0.04 * k, 0.012, F_PZ | F_PY), x, y + 0.085 * k, d + 0.002, relief);
  p.sphere(0.013 * k, x, y + 0.115 * k, d, relief);
  p.add(new THREE.TorusGeometry(0.016 * k, 0.003 * k, 3, 8), x, y + 0.15 * k, d, gold);
  for (const s of [-1, 1]) {
    const u = w * 0.17;
    p.add(slab(0.022 * k, 0.07 * k, 0.012, F_PZ | F_PX | F_NX), x + s * u, y + 0.035 * k, d, relief, 0, false, s * 0.08);
    p.sphere(0.011 * k, x + s * u - s * 0.004, y + 0.08 * k, d, relief);
    p.add(slab(0.11 * k, 0.022 * k, 0.012, F_PZ | F_PY), x + s * w * 0.34, y + 0.012 * k, d, relief, 0, false, -s * 0.12);
    p.sphere(0.01 * k, x + s * w * 0.4, y + 0.028 * k, d, relief);
    p.cone(0.016 * k, 0.05 * k, 4, x + (s * w) / 2, y + 0.01, z + 0.012, gold);
  }
}

/** Amphores : debout, appuyées l'une à l'autre, une couchée (tirée de `k` pour varier) */
function amphorae(p: Parts, x: number, y: number, z: number, k = 0) {
  const one = (px: number, pz: number, c: number, tilt = 0) => {
    p.add(new THREE.CylinderGeometry(0.024, 0.008, 0.09, 8).translate(0, 0.045, 0), px, y, pz, c, 0, false, tilt);
    p.add(new THREE.CylinderGeometry(0.008, 0.016, 0.03, 6).translate(0, 0.105, 0), px, y, pz, c, 0, false, tilt);
    p.add(new THREE.BoxGeometry(0.036, 0.006, 0.006).translate(0, 0.1, 0), px, y, pz, dark(c, 0.85), 0, false, tilt);
  };
  one(x, z, C.terracotta); one(x + 0.04, z + 0.02, 0xc8865a, -0.2); one(x - 0.02, z + 0.045, 0xb8704e, 0.1 * (k % 3));
  p.add(new THREE.CylinderGeometry(0.024, 0.008, 0.1, 8).rotateZ(Math.PI / 2), x + 0.03, y + 0.024, z - 0.05, 0xa8603e, k * 0.7);
}

/** Banc de marbre : deux pieds sculptés, l'assise */
function marbleBench(p: Parts, x: number, y: number, z: number, ry = 0) {
  for (const e of [-1, 1]) p.box(0.026, 0.036, 0.05, x + e * 0.055 * Math.cos(ry), y, z - e * 0.055 * Math.sin(ry), TRAVERTINE, ry);
  p.box(0.15, 0.014, 0.06, x, y + 0.036, z, MARBLE, ry);
}

/** Vasque d'eau lustrale de marbre sur son pied : la coupe, l'eau qui ride */
function lustral(p: Parts, x: number, y: number, z: number) {
  p.cyl(0.03, 0.036, 0.016, 8, x, y, z, TRAVERTINE); p.cyl(0.014, 0.02, 0.07, 8, x, y + 0.016, z, MARBLE);
  p.cyl(0.055, 0.02, 0.03, 12, x, y + 0.086, z, MARBLE);
  waterPool(p, x, y + 0.114, z, 0.046, 10, false);
}

/** Muret de pierres de taille, couronné d'une tablette, de (x0, z0) à (x1, z1) */
function muret(p: Parts, x0: number, z0: number, x1: number, z1: number, y = 0, h = 0.06) {
  const len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), n = Math.max(1, Math.round(len / 0.16));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; p.box(len / n - 0.004, h, 0.04, x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, dark(TRAVERTINE, 0.88 + hash2(i, n, 760) * 0.12), ry); }
  p.box(len + 0.01, 0.012, 0.05, (x0 + x1) / 2, y + h, (z0 + z1) / 2, MARBLE, ry);
}

/** Cyprès : tronc court, flamme vert sombre */
function cypress(p: Parts, x: number, z: number, h = 0.24) {
  p.cyl(0.012, 0.016, 0.05, 5, x, 0, z, C.wood);
  p.cone(h * 0.19, h, 6, x, 0.04, z, C.darkgreen);
}

/** Le bois orange vif du Survival Kit de Kenney devient un bois brun, patiné */
const toWood = (c: THREE.Color) => {
  if (c.r > 0.35 && c.r > c.g * 1.25 && c.g > c.b * 1.3) { const l = 0.55 + c.r * 0.5; c.setRGB(0.42 * l, 0.27 * l, 0.16 * l); }
};
/** Poulailler rouge et blanc des fermes modernes, en bois brut pour les premiers âges */
const toTimber = (c: THREE.Color) => {
  if (c.r > c.g * 1.4) { const l = 0.6 + c.r * 0.4; c.setRGB(0.5 * l, 0.34 * l, 0.22 * l); }
  else if (c.r > 0.8 && c.g > 0.8 && c.b > 0.8) c.setRGB(0.78, 0.66, 0.5);
};
/** Couchages : la natte verte devient une fourrure brune, le coussin une peau claire */
const toFur = (c: THREE.Color) => {
  if (c.g > c.r * 1.15) { if (c.r + c.g + c.b > 1.9) c.setRGB(0.86, 0.78, 0.64); else c.setRGB(0.5, 0.36, 0.24); }
};

/** Assombrit une couleur (sous-faces, bordures) */
const dark = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const SHUTTERS = [C.teal, C.red, C.darkgreen, C.slate];

/** Faces d'une plaquette (voir `slab`) : devant (+z), derrière (-z), dessus (+y), côtés (+x, -x) */
const F_PZ = 1, F_NZ = 2, F_PY = 4, F_PX = 8, F_NX = 16;
const SLAB_FACES: [number, number[][]][] = [
  [F_PZ, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
  [F_NZ, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
  [F_PY, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]],
  [F_PX, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]],
  [F_NX, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
];
/**
 * Plaquette (w × h × d, centrée) réduite à ses faces vues : une pierre posée sur un mur n'a besoin que de son devant et de
 * son dessus, une ardoise de son dessus et de son bord à l'égout ; deux triangles par face au lieu des douze d'une boîte
 */
function slab(w: number, h: number, d: number, faces: number): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [f, q] of SLAB_FACES) {
    if (!(faces & f)) continue;
    for (const k of [0, 1, 2, 0, 2, 3]) pos.push((q[k][0] * w) / 2, (q[k][1] * h) / 2, (q[k][2] * d) / 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

interface RoofOpts {
  /** largeur des murs (le long du faîtage, x local) et profondeur (z local) */
  w: number; d: number; h: number;
  color: number; wall: number;
  ry?: number;
  /** longueur des pans (débords compris) et décalage de leur centre le long du faîtage */
  len?: number; dx?: number;
  /** débord à l'égout */
  ov?: number;
  /** rangées de tuiles couvre-joints sur les pans */
  tiles?: boolean;
  /** rangs d'ardoises ou de bardeaux, pièce par pièce, de l'égout au faîte */
  courses?: boolean;
  /** les mêmes rangs, plus légers : une baguette sombre en travers du pan à chaque rang (les maisons, nombreuses) */
  rows?: boolean;
}

/** Toit à deux pans épais avec débords ; les pignons gardent la couleur des murs */
function roof(p: Parts, x: number, y: number, z: number, o: RoofOpts) {
  const ry = o.ry ?? 0, len = o.len ?? o.w + 0.12, dx = o.dx ?? 0, ov = o.ov ?? 0.07, t = 0.035;
  p.gable(o.w, o.h, o.d, x, y, z, o.wall, ry);
  const hd = o.d / 2, a = Math.atan2(o.h, hd);
  for (const sg of [1, -1]) {
    const sl = Math.hypot(hd, o.h) + ov;
    const cy = o.h / 2 + Math.cos(a) * t / 2 - Math.sin(a) * ov / 2, cz = sg * (hd / 2 + Math.sin(a) * t / 2 + Math.cos(a) * ov / 2);
    p.add(new THREE.BoxGeometry(len, t, sl).rotateX(sg * a).translate(dx, cy, cz).rotateY(ry), x, y, z, o.color);
    if (o.courses) {
      // rangs décalés, chaque pièce un peu plus claire ou plus sombre : le pan prend le grain des ardoises
      const rows = Math.max(3, Math.round(sl / 0.042)), rl = sl / rows;
      for (let j = 0; j < rows; j++)
        for (let u = -len / 2 + (j % 2 ? 0.035 : 0), i = 0; u < len / 2 - 0.01; i++) {
          const pw = Math.min(0.07 + hash2(j, i, 31) * 0.06, len / 2 - u);
          // (le dessus seulement : ses bords n'ont que l'épaisseur d'une ardoise, les teintes suffisent à marquer les rangs)
          const pg = slab(pw - 0.006, 0.007, rl + 0.004, F_PY).translate(dx + u + pw / 2, t / 2 + 0.0035, -sl / 2 + (j + 0.5) * rl);
          p.add(pg.rotateX(sg * a).translate(0, cy, cz).rotateY(ry), x, y, z, dark(o.color, 0.84 + hash2(i, j, 33 + sg) * 0.24));
          u += pw;
        }
    }
    if (o.rows) {
      const rows = Math.max(3, Math.round(sl / 0.058));
      for (let j = 1; j < rows; j++) {
        const rg = new THREE.BoxGeometry(len, 0.007, 0.012).translate(dx, t / 2 + 0.0035, -sl / 2 + (j * sl) / rows);
        p.add(rg.rotateX(sg * a).translate(0, cy, cz).rotateY(ry), x, y, z, dark(o.color, 0.8));
      }
    }
    if (!o.tiles) continue;
    // couvre-joints posés sur le pan, de l'égout au faîte
    const ny = Math.cos(a) * (t / 2 + 0.0055), nz = sg * Math.sin(a) * (t / 2 + 0.0055);
    const n = Math.max(3, Math.round(len / 0.045));
    for (let i = 0; i <= n; i++) {
      const tg = slab(0.011, 0.011, sl, F_PY | F_PX | F_NX).rotateX(sg * a).translate(dx - len / 2 + 0.015 + (i * (len - 0.03)) / n, cy + ny, cz + nz);
      p.add(tg.rotateY(ry), x, y, z, dark(o.color, 0.84));
    }
  }
  p.add(new THREE.BoxGeometry(len, 0.03, 0.06).translate(dx, o.h + 0.012, 0).rotateY(ry), x, y, z, dark(o.color, 0.82));
}

/** Colonne à l'antique : base, fût, chapiteau */
function column(p: Parts, x: number, z: number, h: number, y = 0, r = 0.032, seg = 8) {
  p.cyl(r * 1.35, r * 1.45, 0.025, seg, x, y, z, C.stone);
  // (le fût sans ses disques : la base et le chapiteau les cachent)
  p.add(new THREE.CylinderGeometry(r * 0.92, r * 1.06, h - 0.05, seg, 1, true).translate(0, (h - 0.05) / 2, 0), x, y + 0.025, z, 0xf2ead8);
  p.cyl(r * 1.3, r, 0.012, seg, x, y + h - 0.037, z, C.stone);
  p.box(r * 2.5, 0.025, r * 2.5, x, y + h - 0.025, z, C.stone);
}

/**
 * Toit d'un seul pan, en tuiles : dalle inclinée de (w × d), rangées de couvre-joints dans le sens de la pente, faîtage en
 * haut, antéfixes au bas. Pente le long de z (vers -z quand tilt > 0) ou, avec alongX, le long de x
 */
function tiledShed(p: Parts, x: number, y: number, z: number, w: number, d: number, tilt: number, alongX = false) {
  const tc = dark(C.terracotta, 0.84), cap = dark(C.terracotta, 0.74);
  if (!alongX) {
    p.add(new THREE.BoxGeometry(w, 0.025, d), x, y, z, C.terracotta, 0, false, 0, -tilt);
    const n = Math.max(3, Math.round(w / 0.047));
    for (let i = 0; i <= n; i++) p.add(slab(0.011, 0.011, d, F_PY | F_PX | F_NX), x - w / 2 + 0.015 + (i * (w - 0.03)) / n, y + 0.0185, z, tc, 0, false, 0, -tilt);
    p.box(w, 0.016, 0.026, x, y + 0.004 + (d / 2) * Math.sin(tilt), z + d / 2 * Math.cos(tilt), cap);
    for (let i = 0; i <= n; i += 2) p.box(0.012, 0.02, 0.012, x - w / 2 + 0.015 + (i * (w - 0.03)) / n, y - 0.02 - (d / 2) * Math.sin(tilt), z - d / 2 * Math.cos(tilt), 0xf2ead8);
  } else {
    p.add(new THREE.BoxGeometry(w, 0.025, d), x, y, z, C.terracotta, 0, false, tilt);
    const n = Math.max(3, Math.round(d / 0.047));
    for (let i = 0; i <= n; i++) p.add(slab(w, 0.011, 0.011, F_PY | F_PZ | F_NZ), x, y + 0.0185, z - d / 2 + 0.015 + (i * (d - 0.03)) / n, tc, 0, false, tilt);
  }
}

/** Rondin couché le long de x */
function log(p: Parts, len: number, r: number, x: number, y: number, z: number, ry = 0, color = C.wood) {
  p.add(new THREE.CylinderGeometry(r, r, len, 6).rotateZ(Math.PI / 2), x, y + r, z, color, ry);
}

/**
 * Maison de l'époque moderne, façade vers +z, de x0 à x1 (accolée à ses voisines L, R) : maison cube à l'étage bardé de bois
 * en porte-à-faux, grandes baies, panneaux solaires ; pavillon enduit au toit d'ardoise, bow-window et garage ; petit
 * immeuble à balcons vitrés, boutique et son store en rez-de-chaussée, toit-terrasse planté
 */
function modernHouse(p: Parts, o: ModelOpts, x0: number, x1: number, cx: number, d: number, zc: number) {
  const kind = o.v % 3, w = x1 - x0, zf = zc + d / 2;
  const render = [0xf4f0e8, 0xe8e0d4, 0xdfe6ea, 0xf0e2d0][o.v % 4], accent = [0xb07a4e, 0x3c4a54, 0xc8643a, 0x6a8a6a][(o.v >> 1) % 4];
  const frame = 0x3a4048, glass = 0x9fc4dc;
  p.box(w + 0.02, 0.03, d + 0.08, cx, 0, zc, 0xb8b4ac);
  if (kind === 0) {
    // rez-de-chaussée enduit sur un socle sombre, étage bardé de bois qui avance sur la rue
    p.box(w, 0.3, d, cx, 0.03, zc, render);
    p.box(w + 0.006, 0.03, d + 0.006, cx, 0.03, zc, 0x6a6e72);
    const ux = cx + (o.v % 2 ? 0.03 : -0.03), uw = w * 0.9, uz = zc + 0.02, ud = d + 0.04;
    p.box(uw, 0.28, ud, ux, 0.33, uz, accent);
    // le bardage : lames verticales sur la façade et les pignons libres, joint creux sous l'étage, sous-face éclairée
    for (let x = ux - uw / 2 + 0.03; x < ux + uw / 2 - 0.01; x += 0.04) p.box(0.006, 0.28, 0.004, x, 0.33, uz + ud / 2 + 0.001, dark(accent, 0.82));
    for (const s of [-1, 1]) if (s < 0 ? !o.L : !o.R) for (let z = uz - ud / 2 + 0.03; z < uz + ud / 2 - 0.01; z += 0.04) p.box(0.004, 0.28, 0.006, ux + s * (uw / 2 + 0.001), 0.33, z, dark(accent, 0.82));
    p.box(uw + 0.004, 0.012, ud + 0.004, ux, 0.322, uz, 0x3a3e44);
    for (const x of [ux - uw * 0.3, ux + uw * 0.05]) p.box(0.03, 0.004, 0.03, x, 0.318, zf + 0.025, 0xfff1c9, 0, true);
    // la grande baie : cadre sombre, vitrage en trois, imposte, appui de pierre
    const bx = cx - w * 0.16, bw = w * 0.44;
    p.box(bw + 0.02, 0.21, 0.012, bx, 0.065, zf + 0.004, frame); p.box(bw, 0.18, 0.014, bx, 0.08, zf + 0.005, glass, 0, true);
    for (const k of [-1, 1]) p.box(0.006, 0.18, 0.016, bx + k * bw / 6, 0.08, zf + 0.006, frame);
    p.box(bw, 0.006, 0.016, bx, 0.22, zf + 0.006, frame);
    p.box(bw + 0.04, 0.012, 0.03, bx, 0.06, zf + 0.012, 0xd8d4cc);
    // la porte : bâti, vantail de bois à jour vitré, poignée barre, deux marches, auvent de béton à deux spots, numéro
    const dx = cx + w * 0.3;
    p.box(0.1, 0.21, 0.012, dx, 0.03, zf + 0.004, frame);
    p.box(0.08, 0.19, 0.014, dx, 0.035, zf + 0.005, 0x8a5a3a);
    p.box(0.018, 0.16, 0.016, dx - 0.025, 0.05, zf + 0.006, glass, 0, true);
    p.box(0.004, 0.07, 0.006, dx + 0.025, 0.09, zf + 0.014, 0xc4cad2);
    for (let k = 0; k < 2; k++) p.box(0.14 - k * 0.03, 0.012, 0.05 - k * 0.02, dx, 0.03 + k * 0.012 - 0.012, zf + 0.025 - k * 0.01, 0xc8c4bc);
    p.box(0.15, 0.014, 0.08, dx, 0.25, zf + 0.04, 0xd8d4cc); p.box(0.15, 0.004, 0.08, dx, 0.264, zf + 0.04, frame);
    for (const k of [-1, 1]) p.box(0.012, 0.004, 0.012, dx + k * 0.04, 0.248, zf + 0.06, 0xfff1c9, 0, true);
    p.box(0.03, 0.02, 0.004, dx + 0.07, 0.18, zf + 0.008, 0x2a2e34); p.box(0.018, 0.01, 0.004, dx + 0.07, 0.185, zf + 0.01, C.white);
    for (const s of [-1, 1]) { p.box(0.08, 0.04, 0.04, cx + s * w * 0.18 + 0.05, 0.03, zf + 0.04, 0x6a6a6e); p.sphere(0.03, cx + s * w * 0.18 + 0.05, 0.08, zf + 0.04, 0x6fa85a, 0, 0.8); }
    // le bandeau vitré de l'étage : montants, appui, garde-corps de verre
    p.box(uw * 0.7, 0.12, 0.012, ux, 0.41, uz + ud / 2 + 0.004, frame); p.box(uw * 0.68, 0.1, 0.014, ux, 0.42, uz + ud / 2 + 0.005, glass, 0, true);
    for (let k = 1; k < 4; k++) p.box(0.006, 0.1, 0.016, ux - uw * 0.34 + k * uw * 0.17, 0.42, uz + ud / 2 + 0.006, frame);
    p.box(uw * 0.72, 0.01, 0.03, ux, 0.405, uz + ud / 2 + 0.014, 0xd8dce2);
    p.box(uw * 0.66, 0.05, 0.004, ux, 0.415, uz + ud / 2 + 0.03, 0xbfe0ee); p.box(uw * 0.66, 0.006, 0.008, ux, 0.465, uz + ud / 2 + 0.03, 0x8a8f96);
    // pignons libres : une fenêtre en bas, une en haut
    for (const s of [-1, 1]) if (s < 0 ? !o.L : !o.R) {
      const ry = s * Math.PI / 2;
      wallWindows(p, cx + s * (w / 2 + 0.004), zc + 0.06, 0.1, 0.1, ry, 1, 0.07, 0.11, frame);
      wallWindows(p, ux + s * (uw / 2 + 0.006), uz - 0.04, 0.1, 0.4, ry, 1, 0.09, 0.1, frame);
    }
    // acrotère et sa couvertine, panneaux solaires sur leurs cadres, lanterneau, ventilations
    p.box(uw + 0.02, 0.03, ud + 0.02, ux, 0.61, uz, dark(render, 0.9));
    // (le toit : gravier gris ou toiture végétale, ceint de la couvertine)
    p.box(uw - 0.01, 0.004, ud - 0.01, ux, 0.64, uz, o.v % 2 ? 0x8aa86a : 0x9a9a94);
    if (o.v % 2) for (let k = 0; k < 5; k++) p.box(0.05, 0.006, 0.05, ux - uw * 0.38 + hash2(o.v, k, 7) * uw * 0.76, 0.642, uz + 0.1 + hash2(k, o.v, 9) * 0.1, [0xa8b86a, 0x6f9a5a, 0xc8b86a][k % 3], k);
    for (const s of [-1, 1]) { p.box(uw + 0.03, 0.02, 0.016, ux, 0.64, uz + s * (ud / 2 + 0.007), 0xc8c8c4); p.box(0.016, 0.02, ud + 0.03, ux + s * (uw / 2 + 0.007), 0.64, uz, 0xc8c8c4); }
    for (let k = 0; k < 3; k++) {
      const x = ux - uw * 0.3 + k * uw * 0.3;
      p.add(new THREE.BoxGeometry(uw * 0.26, 0.008, 0.16), x, 0.66, zc - 0.06, 0x2a3a6a, 0, false, 0, -0.35);
      for (let j = 0; j < 3; j++) p.add(new THREE.BoxGeometry(0.003, 0.009, 0.16), x - uw * 0.09 + j * uw * 0.09, 0.661, zc - 0.06, 0x8a9ab8, 0, false, 0, -0.35);
      p.box(0.006, 0.05, 0.006, x, 0.636, zc - 0.11, 0x8a8f96);
    }
    p.box(0.1, 0.03, 0.08, ux + uw * 0.22, 0.636, uz + 0.14, 0xd8dce2); p.box(0.09, 0.006, 0.07, ux + uw * 0.22, 0.666, uz + 0.14, glass, 0, true);
    for (const x of [ux - uw * 0.36, ux - uw * 0.28]) { p.cyl(0.008, 0.008, 0.05, 5, x, 0.636, uz + 0.16, 0x8a8f96); p.cyl(0.012, 0.012, 0.006, 5, x, 0.686, uz + 0.16, 0x5d6168); }
    p.box(0.08, 0.06, 0.06, x0 + 0.08, 0.03, zc - d / 2 + 0.04, 0xd8dce2); p.box(0.05, 0.05, 0.004, x0 + 0.08, 0.035, zc - d / 2 + 0.071, 0x8a8f96);
  } else if (kind === 1) {
    // pavillon enduit, toit d'ardoise sombre, bow-window, porte vitrée, garage à porte sectionnelle
    const h = 0.4;
    p.box(w, h - 0.03, d, cx, 0.03, zc, render);
    roof(p, cx, h, zc, { w, d, h: 0.24, color: 0x4f5966, wall: render, courses: true });
    p.box(w * 0.34, 0.2, 0.08, cx - w * 0.2, 0.06, zf + 0.04, render); p.box(w * 0.32, 0.16, 0.084, cx - w * 0.2, 0.08, zf + 0.04, glass, 0, true);
    for (const s of [-1, 0, 1]) p.box(0.006, 0.16, 0.086, cx - w * 0.2 + s * w * 0.1, 0.08, zf + 0.04, C.white);
    p.box(w * 0.36, 0.012, 0.1, cx - w * 0.2, 0.26, zf + 0.045, 0x4f5966);
    if (w > 0.6) { p.box(0.22, 0.17, 0.012, cx + w * 0.26, 0.03, zf + 0.004, 0xe8e4dc); for (let k = 0; k < 5; k++) p.box(0.22, 0.004, 0.014, cx + w * 0.26, 0.05 + k * 0.032, zf + 0.005, 0xc4c0b8); }
    else { p.box(0.09, 0.2, 0.012, cx + w * 0.22, 0.03, zf + 0.004, 0x5a3e2c); p.box(0.05, 0.1, 0.014, cx + w * 0.22, 0.12, zf + 0.005, glass, 0, true); }
    windows(p, [cx - w * 0.2, cx + w * 0.22], 0.31, zf + 0.004, 0.08, 0.08, C.white);
    p.cyl(0.014, 0.014, 0.12, 6, cx + w * 0.3, h + 0.1, zc - 0.08, 0x8a8f96); p.cyl(0.02, 0.02, 0.01, 6, cx + w * 0.3, h + 0.22, zc - 0.08, 0x5d6168);
  } else {
    // petit immeuble : boutique au rez-de-chaussée (vitrine, store rayé, enseigne), deux étages à balcons vitrés, toit-terrasse
    const tall = !o.L && !o.R, ww = tall ? Math.min(w, 0.66) : w, H = 1.0, shop = of3(o.v, [0xd84a3e, 0x3c7fd8, 0x4fa860, 0xf2c23a]);
    p.box(ww, 0.27, d, cx, 0.03, zc, 0x5d6168);
    p.box(ww * 0.8, 0.17, 0.012, cx, 0.06, zf + 0.004, glass, 0, true); p.box(0.006, 0.17, 0.014, cx + ww * 0.15, 0.06, zf + 0.005, 0x3a4048);
    for (let k = 0; k < 6; k++) p.add(new THREE.BoxGeometry(ww * 0.84 / 6, 0.008, 0.09), cx - ww * 0.42 + (k + 0.5) * (ww * 0.84 / 6), 0.25, zf + 0.045, k % 2 ? C.white : shop, 0, false, 0, 0.35);
    p.box(ww * 0.5, 0.04, 0.012, cx, 0.27, zf + 0.004, shop); for (let k = 0; k < 6; k++) p.box(0.02, 0.02, 0.004, cx - ww * 0.18 + k * ww * 0.07, 0.28, zf + 0.012, C.white);
    p.box(ww, H - 0.3, d, cx, 0.3, zc, render);
    for (let f = 0; f < 2; f++) {
      const y = 0.36 + f * 0.33;
      for (const s of [-1, 1]) {
        const x = cx + s * ww * 0.24;
        p.box(ww * 0.34, 0.2, 0.012, x, y, zf + 0.004, frame); p.box(ww * 0.3, 0.18, 0.014, x, y + 0.01, zf + 0.005, glass, 0, true);
        p.box(ww * 0.4, 0.014, 0.08, x, y - 0.014, zf + 0.04, 0xd8dce2);
        p.box(ww * 0.4, 0.07, 0.004, x, y, zf + 0.079, 0xbfe0ee); p.box(ww * 0.4, 0.006, 0.006, x, y + 0.07, zf + 0.079, 0x8a8f96);
      }
      p.box(0.05, 0.3, 0.006, cx, y - 0.03, zf + 0.003, accent);
    }
    p.box(ww + 0.02, 0.03, d + 0.02, cx, H, zc, dark(render, 0.88));
    p.box(ww * 0.5, 0.04, d * 0.5, cx - ww * 0.15, H + 0.03, zc - 0.05, 0x7fb87f); p.sphere(0.05, cx - ww * 0.25, H + 0.09, zc - 0.05, 0x6fa85a, 0, 0.9);
    p.cyl(0.05, 0.05, 0.09, 8, cx + ww * 0.25, H + 0.03, zc - 0.1, 0x8a8f96); p.cone(0.055, 0.03, 8, cx + ww * 0.25, H + 0.12, zc - 0.1, 0x5d6168);
    p.cyl(0.004, 0.004, 0.2, 4, cx + ww * 0.35, H + 0.03, zc + 0.12, 0x8a8f96);
    // la boutique : piliers sombres, porte vitrée, enseigne en drapeau, deux bacs de buis
    for (const s of [-1, 1]) p.box(0.03, 0.27, 0.02, cx + s * (ww / 2 - 0.015), 0.03, zf + 0.006, 0x3a4048);
    p.box(0.07, 0.19, 0.016, cx + ww * 0.3, 0.03, zf + 0.008, 0x3a4048); p.box(0.05, 0.17, 0.018, cx + ww * 0.3, 0.04, zf + 0.009, glass, 0, true);
    p.box(0.004, 0.06, 0.006, cx + ww * 0.3 - 0.018, 0.1, zf + 0.019, 0xc4cad2);
    p.box(0.006, 0.006, 0.05, cx - ww / 2 + 0.03, 0.24, zf + 0.03, 0x3a4048); p.box(0.008, 0.05, 0.05, cx - ww / 2 + 0.03, 0.18, zf + 0.06, shop); p.box(0.01, 0.03, 0.03, cx - ww / 2 + 0.03, 0.19, zf + 0.06, C.white);
    for (const s of [-1, 1]) { p.box(0.05, 0.04, 0.05, cx + s * ww * 0.36, 0.03, zf + 0.07, 0x6a6a6e); p.sphere(0.03, cx + s * ww * 0.36, 0.09, zf + 0.07, 0x5a8a4e, 0, 0.9); }
    // les étages : bandeau entre chaque, meneau au milieu des baies, jardinière fleurie sur les balcons, climatiseur
    for (let f = 0; f < 3; f++) p.box(ww + 0.008, 0.016, d + 0.008, cx, 0.3 + f * 0.33, zc, dark(render, 0.86));
    for (let f = 0; f < 2; f++) {
      const y = 0.36 + f * 0.33;
      for (const s of [-1, 1]) {
        const x = cx + s * ww * 0.24;
        p.box(0.006, 0.18, 0.016, x, y + 0.01, zf + 0.006, frame);
        p.box(ww * 0.14, 0.02, 0.02, x + s * ww * 0.1, y + 0.07, zf + 0.06, 0x8a6040);
        for (let k = 0; k < 3; k++) p.box(0.016, 0.016, 0.016, x + s * ww * 0.1 - 0.025 + k * 0.025, y + 0.09, zf + 0.06, [C.pink, 0xd84a3e, C.butter, 0x6fa85a][(k + f + o.v) % 4], k);
      }
    }
    p.box(0.06, 0.04, 0.03, cx - ww * 0.42, 0.62, zf + 0.016, 0xd8dce2); p.box(0.04, 0.03, 0.004, cx - ww * 0.42, 0.625, zf + 0.032, 0x8a8f96);
    // pignons libres : fenêtres des deux étages
    for (const s of [-1, 1]) if (s < 0 ? !o.L : !o.R) for (let f = 0; f < 2; f++) wallWindows(p, cx + s * (ww / 2 + 0.004), zc, d * 0.7, 0.36 + f * 0.33, s * Math.PI / 2, 2, 0.07, 0.14, frame);
    // le toit-terrasse : couvertine, édicule de l'escalier, garde-corps, antenne parabolique
    p.box(ww + 0.03, 0.008, d + 0.03, cx, H + 0.03, zc, 0xc8c8c4);
    p.box(0.14, 0.12, 0.12, cx + ww * 0.12, H + 0.03, zc + 0.12, dark(render, 0.92)); p.box(0.06, 0.09, 0.004, cx + ww * 0.12, H + 0.03, zc + 0.181, 0x3a4048);
    p.box(0.16, 0.01, 0.14, cx + ww * 0.12, H + 0.15, zc + 0.12, dark(render, 0.8));
    for (const s of [-1, 1]) p.box(0.004, 0.05, d * 0.9, cx + s * (ww / 2 - 0.01), H + 0.038, zc, 0x8a8f96);
    p.box(ww - 0.02, 0.004, 0.004, cx, H + 0.088, zf - 0.01, 0x8a8f96);
    p.add(new THREE.SphereGeometry(0.03, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-1.1), cx - ww * 0.36, H + 0.08, zc + 0.14, 0xe8e8e4); p.box(0.006, 0.05, 0.006, cx - ww * 0.36, H + 0.03, zc + 0.14, 0x8a8f96);
  }
  // le dos sur le jardin : baie coulissante et bandeau vitré de l'étage, fenêtres du pavillon, bandeaux des appartements
  const zb = zc - d / 2 - 0.006;
  if (kind === 0) { ribbonWindows(p, cx + w * 0.12, zb, w * 0.4, 0.05, Math.PI, 0.2, frame); ribbonWindows(p, cx, zb, w * 0.55, 0.39, Math.PI, 0.1, frame); }
  else if (kind === 1) { wallWindows(p, cx, zb, w * 0.8, 0.13, Math.PI, 2, 0.09, 0.11, C.white); p.add(slab(0.09, 0.2, 0.01, F_PZ).translate(0, 0.1, 0), cx, 0.03, zb, 0x5a3e2c, Math.PI); }
  else for (let f = 0; f < 2; f++) ribbonWindows(p, cx, zb, Math.min(w, 0.66) * 0.8, 0.37 + f * 0.33, Math.PI, 0.16, frame);
  modernYard(p, o, x0, x1, cx, d, zc, kind === 0 ? cx + w * 0.3 : kind === 1 ? (w > 0.6 ? cx - w * 0.2 : cx + w * 0.22) : cx, kind);
}
const of3 = (v: number, a: number[]) => a[(v >> 2) % a.length];

/**
 * Les abords d'une maison moderne : allée de dalles jusqu'à la porte, applique allumée la nuit, boîte aux lettres, poubelles
 * de tri, descente d'eau pluviale ; devant (quand la maison ne donne pas sur la rue) la pelouse, le massif fleuri, l'arbuste,
 * la voiture garée ou le vélo ; derrière, la terrasse de bois, sa table, ses chaises et son parasol, le barbecue, la
 * balançoire ou le trampoline des enfants, la haie du fond ; un habitant qui jardine ou qui rentre
 */
function modernYard(p: Parts, o: ModelOpts, x0: number, x1: number, cx: number, d: number, zc: number, doorX: number, kind: number) {
  const zf = zc + d / 2, zb = zc - d / 2, w = x1 - x0, h = (k: number) => hash2(o.v, k, 211);
  // l'allée de dalles, l'applique, la boîte aux lettres
  for (let k = 0; k < 4; k++) p.box(0.08, 0.006, 0.05, doorX + (k % 2 ? 0.01 : -0.01), 0.03, zf + 0.09 + k * 0.07, 0xd2ccc0);
  p.box(0.02, 0.03, 0.016, doorX + 0.07, kind === 2 ? 0.2 : 0.17, zf + 0.012, 0x3a4048); p.box(0.014, 0.018, 0.012, doorX + 0.07, kind === 2 ? 0.205 : 0.175, zf + 0.02, 0xfff1c9, 0, true);
  p.box(0.012, 0.09, 0.012, doorX + 0.1, 0.03, zf + 0.36, 0x3a4048); p.box(0.04, 0.03, 0.05, doorX + 0.1, 0.12, zf + 0.36, [0x3a6ab8, 0xf2c23a, 0xd84a3e, 0x4fa860][o.v % 4]);
  // les poubelles de tri contre le mur, la descente d'eau pluviale
  if (!o.R) {
    for (const [k, c] of [[0, 0x4f8a4a], [1, 0xe8c040]] as number[][]) { p.box(0.045, 0.07, 0.05, x1 - 0.04 - k * 0.055, 0.03, zf + 0.04, c); p.box(0.047, 0.008, 0.052, x1 - 0.04 - k * 0.055, 0.1, zf + 0.04, dark(c, 0.75)); }
    p.cyl(0.006, 0.006, kind === 2 ? 0.98 : kind === 1 ? 0.38 : 0.6, 5, x1 - 0.008, 0.03, zf + 0.008, 0x8a8f96);
  }
  // devant : pelouse, massif fleuri, arbuste, la voiture ou le vélo
  if (!o.F) {
    p.box(w * 0.9, 0.004, 0.24, cx, 0.03, zf + 0.15, 0x8fcf7e);
    for (let k = 0; k < 4; k++) p.box(0.026, 0.026, 0.026, x0 + 0.08 + k * 0.045, 0.034, zf + 0.06, [C.pink, C.butter, 0xd84a3e, C.lav, C.white][(k + o.v) % 5], k * 0.7);
    p.box(0.2, 0.012, 0.05, x0 + 0.15, 0.03, zf + 0.06, 0x6a5040);
    { tree(p, x0 + 0.12, zf + 0.2, 0.55, [0x6fa85a, 0x8ab85a][o.v % 2]); if (kind !== 1) bike(p, doorX - 0.12, zf + 0.08, [0x3c7fd8, 0xd84a3e][o.v % 2], Math.PI / 2, 0.03); }
    if (o.v % 2) figure(p, cx - w * 0.1, zf + 0.22, [0x3a6ab8, 0xd8786c, 0x6a8a4a][o.v % 3], h(1) * 6, false, 0x4a3426);
  }
  // derrière : la terrasse de bois, la table et ses chaises, le parasol, le barbecue
  const tz = zb - 0.1, tx = cx + (o.v % 2 ? -0.1 : 0.1), back = kind !== 1 || o.F;
  if (back) {
  p.box(Math.min(0.44, w * 0.7), 0.014, 0.16, tx, 0.03, tz + 0.02, 0xa8784e);
  for (let k = 0; k < 6; k++) p.box(0.004, 0.015, 0.16, tx - 0.18 + k * 0.07, 0.03, tz + 0.02, 0x8a6040);
  p.cyl(0.04, 0.04, 0.008, 10, tx, 0.085, tz, C.white); p.cyl(0.006, 0.006, 0.04, 4, tx, 0.044, tz, 0x8a8f96);
  for (const s of [-1, 1]) { p.box(0.03, 0.012, 0.03, tx + s * 0.07, 0.065, tz, 0xe8e4dc); p.box(0.03, 0.035, 0.006, tx + s * 0.085, 0.065, tz, 0xe8e4dc, Math.PI / 2); }
  p.cyl(0.003, 0.003, 0.16, 4, tx, 0.093, tz, 0x8a8f96); p.cone(0.09, 0.04, 8, tx, 0.24, tz, [0xf28a3c, 0x3c7fd8, 0xe8e4dc][o.v % 3]);
  p.cyl(0.018, 0.012, 0.05, 6, tx + 0.17, 0.044, tz + 0.04, 0x2a2a2e); p.cyl(0.024, 0.024, 0.01, 8, tx + 0.17, 0.094, tz + 0.04, 0x2a2a2e);
  }
  // les jeux des enfants : balançoire ou trampoline, au fond ; la haie du fond
  const gx = cx - (o.v % 2 ? -0.24 : 0.24) * Math.min(1, w / 0.72);
  if (kind === 1) { /* le pavillon a déjà son jardin devant */ } else if ((o.v >> 1) % 2) {
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.008, 0.18, 0.008), gx + s * 0.07, 0.03, zb - 0.12, 0xd84a3e, 0, false, s * 0.15);
    p.box(0.16, 0.008, 0.008, gx, 0.2, zb - 0.12, 0xd84a3e);
    const sw = sway([gx, 0.2, zb - 0.12], [1, 0, 0], 0.25, 0.6);
    for (const s of [-1, 1]) sw.box(0.002, 0.13, 0.002, s * 0.02, -0.15, 0, 0x8a8f96);
    sw.box(0.05, 0.008, 0.025, 0, -0.15, 0, 0x3c7fd8);
  } else {
    p.cyl(0.08, 0.08, 0.008, 12, gx, 0.07, zb - 0.12, 0x2a2a2e); p.add(new THREE.TorusGeometry(0.08, 0.008, 4, 12).rotateX(Math.PI / 2), gx, 0.074, zb - 0.12, 0x3c7fd8);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; p.box(0.006, 0.04, 0.006, gx + Math.cos(a) * 0.075, 0.03, zb - 0.12 + Math.sin(a) * 0.075, 0x8a8f96); }
  }
  p.box(w * 0.94, 0.07, 0.045, cx, 0.03, -0.47, 0x4f7a46);
  for (let k = 0; k < 4; k++) p.sphere(0.03, x0 + w * (0.15 + k * 0.23), 0.1, -0.47, dark(0x5a8a4e, 0.9 + h(k + 5) * 0.2), 0, 0.6);
}

/**
 * Église de village romane : nef de pierre aux contreforts et vitraux, toit d'ardoise en rangs, abside ronde au chevet, clocher-
 * porche à abat-sons, cadran et flèche octogonale, croix et coq dorés ; porte en plein cintre sur ses marches ; le cimetière,
 * ses croix et son if, derrière un muret
 */
function villageChurch(p: Parts) {
  const st = 0xd8d0c2, dk = 0xb8ae9e, sl = 0x6f7c96;
  sink(0.012);
  // la nef et ses contreforts, ses vitraux
  p.box(0.44, 0.34, 0.62, -0.06, 0.012, -0.1, st);
  for (const s of [-1, 1]) {
    stones(p, -0.06 + s * 0.22, -0.1, 0.62, 0.012, 0.35, s * Math.PI / 2, dk, 0.5, 520 + s);
    for (const z of [-0.36, -0.16, 0.04]) { p.box(0.05, 0.24, 0.06, -0.06 + s * 0.245, 0.012, z, dk); p.add(new THREE.BoxGeometry(0.05, 0.06, 0.06), -0.06 + s * 0.245, 0.26, z, dk, 0, false, s * 0.6); }
    [-0.26, -0.06].forEach((z, j) => { p.box(0.012, 0.13, 0.05, -0.06 + s * 0.222, 0.13, z, j ? 0x6a7ad8 : 0xd84a3e, 0, true); p.add(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), -0.06 + s * 0.222, 0.26, z, dk); });
  }
  roof(p, -0.06, 0.352, -0.1, { w: 0.62, d: 0.44, h: 0.26, color: sl, wall: st, ry: Math.PI / 2, ov: 0.03, courses: true });
  // l'abside ronde au chevet, son toit en cul-de-four (elle ne déborde pas de la parcelle : les arbres voisins restent dehors)
  p.cyl(0.15, 0.15, 0.28, 12, -0.06, 0.012, -0.39, st); p.cone(0.165, 0.16, 12, -0.06, 0.29, -0.39, sl);
  for (const a of [-0.6, 0, 0.6]) p.box(0.01, 0.1, 0.03, -0.06 + Math.sin(a) * 0.151, 0.12, -0.39 - Math.cos(a) * 0.151, 0x6a7ad8, a, true);
  // le clocher-porche : tour de pierre, abat-sons, cadran, flèche, croix et coq
  const tx = -0.06, tz = 0.3;
  p.box(0.26, 0.74, 0.26, tx, 0.012, tz, st);
  for (const s of [-1, 1]) stones(p, tx + s * 0.13, tz, 0.26, 0.012, 0.75, s * Math.PI / 2, dk, 0.55, 530 + s);
  stones(p, tx, tz + 0.13, 0.26, 0.3, 0.75, 0, dk, 0.55, 533);
  for (const [qx, qz] of [[-1, 1], [1, 1]]) quoins(p, tx + qx * 0.13, tz + qz * 0.13, 0.012, 0.74, qx, qz, 0xe9e2d4);
  for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const ox = tx + nx * 0.131, oz = tz + nz * 0.131, ry = Math.atan2(nx, nz);
    p.box(0.08, 0.12, 0.012, ox, 0.56, oz, 0x2a2622, ry);
    for (let k = 0; k < 4; k++) p.box(0.08, 0.008, 0.016, ox, 0.575 + k * 0.026, oz, 0x8a6a4a, ry);
  }
  p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14).rotateX(Math.PI / 2), tx, 0.426, tz + 0.132, 0xf2ece0);
  p.box(0.004, 0.035, 0.004, tx, 0.42, tz + 0.14, 0x2a2622); p.box(0.026, 0.004, 0.004, tx + 0.01, 0.426, tz + 0.14, 0x2a2622);
  p.box(0.28, 0.03, 0.28, tx, 0.75, tz, dk);
  p.cone(0.17, 0.5, 8, tx, 0.78, tz, sl);
  p.box(0.012, 0.12, 0.012, tx, 1.26, tz, C.gold); p.box(0.06, 0.012, 0.012, tx, 1.33, tz, C.gold);
  p.add(new THREE.ConeGeometry(0.012, 0.04, 4).rotateZ(Math.PI / 2), tx + 0.01, 1.39, tz, C.gold);
  // la porte en plein cintre et ses marches, l'œil-de-bœuf au-dessus
  p.box(0.09, 0.15, 0.014, tx, 0.04, tz + 0.132, 0x5a3e2c); p.add(new THREE.CylinderGeometry(0.045, 0.045, 0.016, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), tx, 0.19, tz + 0.132, 0x5a3e2c);
  p.add(new THREE.TorusGeometry(0.058, 0.012, 4, 12, Math.PI), tx, 0.19, tz + 0.136, dk);
  for (let k = 0; k < 3; k++) p.box(0.2 - k * 0.04, 0.014, 0.045, tx, 0.012 + k * 0.014, tz + 0.155 + 0.035 * (2 - k), 0xcfc8ba);
  p.add(new THREE.TorusGeometry(0.03, 0.008, 4, 12), tx, 0.3, tz + 0.133, dk); p.add(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 10).rotateX(Math.PI / 2), tx, 0.3, tz + 0.132, 0xb48ad8, 0, true);
  // le cimetière : muret, croix et stèles, l'if
  p.box(0.012, 0.05, 0.6, 0.38, 0.012, -0.05, dk); p.box(0.2, 0.05, 0.012, 0.29, 0.012, -0.35, dk);
  for (const [x, z, k] of [[0.24, -0.25, 0], [0.32, -0.12, 1], [0.24, 0.0, 1], [0.32, 0.12, 0]] as number[][]) {
    if (k) { p.box(0.012, 0.07, 0.012, x, 0.012, z, 0x9a9488); p.box(0.04, 0.012, 0.012, x, 0.06, z, 0x9a9488); }
    else { p.box(0.04, 0.05, 0.012, x, 0.012, z, 0x9a9488); p.box(0.03, 0.004, 0.06, x, 0.012, z + 0.03, 0x7fa86a); }
  }
  p.cyl(0.015, 0.02, 0.06, 5, 0.3, 0.012, 0.26, C.darkwood); p.cone(0.07, 0.24, 7, 0.3, 0.07, 0.26, 0x3f6a46);
  // d'autres tombes : tertres herbus, croix de bois, une dalle couchée, la lanterne des morts sur sa colonnette
  for (const [x, z, k] of [[0.2, -0.18, 2], [0.28, -0.05, 1], [0.2, 0.08, 2], [0.32, -0.3, 1], [0.17, -0.3, 3]] as number[][]) {
    p.box(0.035, 0.012, 0.07, x, 0.012, z + 0.035, 0x6f9a5a);
    if (k === 1) { p.box(0.008, 0.06, 0.008, x, 0.012, z, C.darkwood); p.box(0.032, 0.008, 0.008, x, 0.05, z, C.darkwood); }
    else if (k === 2) { p.box(0.035, 0.045, 0.01, x, 0.012, z, 0xa8a294); p.add(new THREE.CircleGeometry(0.0175, 6, 0, Math.PI), x, 0.057, z + 0.001, 0xa8a294); }
    else p.box(0.05, 0.016, 0.09, x, 0.012, z + 0.03, 0xb8b2a4);
  }
  p.cyl(0.012, 0.014, 0.18, 6, 0.33, 0.012, -0.2, dk); p.box(0.03, 0.04, 0.03, 0.33, 0.19, -0.2, 0xffd890, 0, true); p.pyramid(0.04, 0.04, 0.04, 0.33, 0.23, -0.2, dk);
  for (const z of [-0.3, -0.12, 0.06]) p.box(0.016, 0.016, 0.016, 0.38, 0.062, z, dk);
  // le calvaire sur ses degrés, le tilleul et son banc, la lanterne de la porte
  const cx = -0.34, cz = 0.32;
  for (let k = 0; k < 2; k++) p.box(0.09 - k * 0.03, 0.02, 0.09 - k * 0.03, cx, 0.012 + k * 0.02, cz, dk);
  p.box(0.014, 0.16, 0.014, cx, 0.052, cz, st); p.box(0.06, 0.014, 0.014, cx, 0.17, cz, st);
  p.cyl(0.012, 0.018, 0.12, 5, -0.36, 0.012, -0.3, C.wood); p.sphere(0.1, -0.36, 0.2, -0.3, 0x6f9a4a, 0, 0.85);
  bench(p, -0.36, -0.18, Math.PI / 2);
  p.box(0.006, 0.006, 0.03, tx + 0.07, 0.2, tz + 0.145, 0x3c3c40); p.box(0.022, 0.03, 0.022, tx + 0.07, 0.165, tz + 0.16, 0xffd890, 0, true);
  // fleurs le long de la nef, le curé sur le parvis, les paroissiennes qui arrivent, l'enfant de chœur
  for (let i = 0; i < 5; i++) p.sphere(0.018, -0.31, 0.03, -0.32 + i * 0.1, [C.pink, C.butter, C.lav, 0xd84a3e, 0xffffff][i], 0, 0.8);
  figure(p, tx + 0.13, tz + 0.17, 0x1e1e24, 0.2, false, 0x8a8a8a);
  figure(p, tx - 0.15, tz + 0.2, 0x6a4a7a, 2.6, false, 0xe8e0d0);
  figure(p, tx + 0.22, tz + 0.12, 0x3a6ab8, -2.2, false, 0x4a3426);
  figure(p, tx - 0.2, tz + 0.12, 0xece4d4, 0.6, false, 0xc8a070);
}

/**
 * Château fort (deux cases) : courtines crénelées et leur chemin de ronde, quatre tours rondes à mâchicoulis et toits en
 * poivrière et leurs bannières, châtelet d'entrée à deux tourelles, herse et pont-levis, donjon carré à meurtrières flanqué
 * d'une échauguette ; dans la cour, le puits, une charrette, des bottes de paille
 */
function castle(p: Parts) {
  const st = 0xc8c0b0, dk = 0xa89e8c, roofC = 0x5d6a80, banner = TEAM_A;
  p.cyl(0.9, 0.96, 0.06, 4, 0, 0, 0, 0x8fb87e, false, Math.PI / 4);
  const merlons = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(len / 0.1)), ry = Math.atan2(x1 - x0, z1 - z0);
    for (let k = 0; k <= n; k += 2) { const t = k / n; p.add(slab(0.05, 0.05, 0.05, F_PZ | F_NZ | F_PX | F_NX | F_PY), x0 + (x1 - x0) * t, y + 0.025, z0 + (z1 - z0) * t, st, ry); }
  };
  // les courtines, crénelées, et leur chemin de ronde
  for (const [x, z, w, d] of [[0, -0.78, 1.4, 0.16], [-0.78, 0, 0.16, 1.4], [0.78, 0, 0.16, 1.4]] as number[][]) {
    p.box(w, 0.42, d, x, 0.06, z, st);
    p.box(w, 0.012, d, x, 0.48, z, dk);
    if (w > d) { stones(p, x, z - d / 2, w, 0.06, 0.48, Math.PI, dk, 0.2, 600); merlons(x - w / 2, z + d / 2 - 0.02, x + w / 2, z + d / 2 - 0.02, 0.48); merlons(x - w / 2, z - d / 2 + 0.02, x + w / 2, z - d / 2 + 0.02, 0.48); }
    else { const sx = Math.sign(x); stones(p, x + sx * w / 2, z, d, 0.06, 0.48, sx * Math.PI / 2, dk, 0.2, 610 + sx); merlons(x + w / 2 - 0.02, z - d / 2, x + w / 2 - 0.02, z + d / 2, 0.48); merlons(x - w / 2 + 0.02, z - d / 2, x - w / 2 + 0.02, z + d / 2, 0.48); }
  }
  // la façade avant, de part et d'autre du châtelet
  for (const s of [-1, 1]) {
    const x = s * 0.48;
    p.box(0.44, 0.42, 0.16, x, 0.06, 0.78, st);
    stones(p, x, 0.86, 0.44, 0.06, 0.48, 0, dk, 0.2, 620 + s);
    merlons(x - 0.22, 0.84, x + 0.22, 0.84, 0.48); merlons(x - 0.22, 0.72, x + 0.22, 0.72, 0.48);
    for (const z of [0.86]) p.box(0.012, 0.06, 0.004, x, 0.26, z + 0.001, 0x2a2622);
  }
  // les tours rondes, leurs mâchicoulis, leurs toits en poivrière, leurs bannières
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {
    p.cyl(0.19, 0.21, 0.66, 12, x, 0.06, z, st);
    for (let k = 0; k < 3; k++) p.box(0.012, 0.07, 0.004, x + Math.sin(k * 2.1) * 0.195, 0.28 + k * 0.1, z + Math.cos(k * 2.1) * 0.195, 0x2a2622, k * 2.1);
    p.cyl(0.235, 0.2, 0.06, 12, x, 0.66, z, dk);
    for (let k = 0; k < 12; k += 2) p.box(0.05, 0.05, 0.05, x + Math.sin(k * 0.5236) * 0.215, 0.72, z + Math.cos(k * 0.5236) * 0.215, st, k * 0.5236);
    p.cone(0.25, 0.42, 12, x, 0.74, z, roofC);
    p.cyl(0.005, 0.005, 0.16, 4, x, 1.14, z, C.darkwood); p.box(0.004, 0.06, 0.1, x, 1.24, z + 0.05, TEAM_FLAG);
  }
  // le châtelet d'entrée : deux tourelles, la herse, le pont-levis, les blasons
  for (const s of [-1, 1]) {
    p.cyl(0.1, 0.11, 0.62, 10, s * 0.16, 0.06, 0.82, st);
    p.cyl(0.125, 0.1, 0.05, 10, s * 0.16, 0.62, 0.82, dk);
    p.cone(0.14, 0.28, 10, s * 0.16, 0.67, 0.82, roofC);
    p.box(0.05, 0.06, 0.006, s * 0.16, 0.34, 0.925, TEAM_EMBLEM);
  }
  p.box(0.22, 0.48, 0.18, 0, 0.06, 0.8, st);
  merlons(-0.11, 0.88, 0.11, 0.88, 0.54);
  p.box(0.12, 0.2, 0.012, 0, 0.06, 0.891, 0x2a2622);
  for (let k = 0; k < 4; k++) p.box(0.006, 0.18, 0.006, -0.045 + k * 0.03, 0.12, 0.897, 0x4a4a4e);
  for (let k = 0; k < 4; k++) p.box(0.12, 0.006, 0.006, 0, 0.14 + k * 0.035, 0.897, 0x4a4a4e);
  p.box(0.14, 0.014, 0.24, 0, 0.06, 1.0, C.wood); for (let k = 0; k < 5; k++) p.box(0.14, 0.004, 0.006, 0, 0.074, 0.9 + k * 0.05, C.darkwood);
  for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.004, 0.004, 0.3), s * 0.06, 0.2, 0.96, 0x3c3c40, 0, false, 0, -0.55);
  // le donjon carré, ses meurtrières, ses créneaux, son échauguette, sa bannière
  p.box(0.5, 0.88, 0.5, 0, 0.06, -0.18, st);
  for (const s of [-1, 1]) stones(p, s * 0.25, -0.18, 0.5, 0.06, 0.94, s * Math.PI / 2, dk, 0.2, 640 + s);
  stones(p, 0, 0.07, 0.5, 0.06, 0.94, 0, dk, 0.2, 643);
  for (const y of [0.3, 0.55, 0.78]) for (const x of [-0.12, 0.12]) p.box(0.016, 0.07, 0.004, x, y, 0.071, 0x2a2622);
  p.box(0.54, 0.03, 0.54, 0, 0.94, -0.18, dk);
  merlons(-0.25, 0.06, 0.25, 0.06, 0.97); merlons(-0.25, -0.42, 0.25, -0.42, 0.97); merlons(-0.25, -0.42, -0.25, 0.06, 0.97); merlons(0.25, -0.42, 0.25, 0.06, 0.97);
  p.cyl(0.07, 0.04, 0.2, 8, 0.25, 0.82, 0.06, st); p.cone(0.09, 0.2, 8, 0.25, 1.02, 0.06, roofC);
  p.cyl(0.006, 0.006, 0.3, 4, -0.1, 0.97, -0.3, C.darkwood); p.box(0.005, 0.1, 0.16, -0.1, 1.15, -0.22, TEAM_FLAG);
  // la cour : le puits, une charrette, des bottes de paille
  p.cyl(0.07, 0.07, 0.07, 10, -0.45, 0.06, 0.35, C.stone); waterPool(p, -0.45, 0.13 + 0.005, 0.35, 0.055, 10, false);
  for (const s of [-1, 1]) p.box(0.012, 0.14, 0.012, -0.45 + s * 0.06, 0.13, 0.35, C.darkwood); p.box(0.14, 0.012, 0.012, -0.45, 0.27, 0.35, C.darkwood);
  p.box(0.16, 0.05, 0.1, 0.45, 0.1, 0.35, C.wood); for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 8).rotateZ(Math.PI / 2), 0.45 + s * 0.085, 0.1, 0.35, C.darkwood);
  for (const [x, z] of [[0.5, 0.15], [0.42, 0.12]]) p.cyl(0.04, 0.04, 0.06, 8, x, 0.06, z, 0xd8c06a);
  // le chemin de terre battue de la porte au donjon, l'escalier de bois qui monte à sa porte haute
  p.box(0.14, 0.004, 0.62, 0, 0.06, 0.4, 0xa8906a);
  p.box(0.08, 0.14, 0.012, 0, 0.36, 0.072, 0x5a4030);
  for (let k = 0; k < 5; k++) p.box(0.1, 0.012, 0.05, 0, 0.06 + k * 0.06, 0.32 - k * 0.05, C.wood);
  for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.01, 0.01, 0.4), s * 0.05, 0.25, 0.22, C.darkwood, 0, false, 0, 0.83);
  // la forge sous son appentis contre la courtine : foyer qui rougeoie, enclume, le forgeron
  const fx = -0.6, fz = -0.3;
  for (const z of [fz - 0.14, fz + 0.14]) p.box(0.02, 0.22, 0.02, fx + 0.1, 0.06, z, C.darkwood);
  p.add(new THREE.BoxGeometry(0.26, 0.014, 0.34), fx, 0.3, fz, 0x8a5a44, 0, false, -0.35);
  p.box(0.12, 0.08, 0.12, fx - 0.04, 0.06, fz - 0.06, C.darkstone); p.box(0.07, 0.015, 0.07, fx - 0.04, 0.14, fz - 0.06, 0xff7a2a, 0, true); smoke(fx - 0.04, 0.4, fz - 0.06, 1);
  p.cyl(0.025, 0.03, 0.05, 7, fx + 0.04, 0.06, fz + 0.06, C.wood); p.box(0.05, 0.025, 0.02, fx + 0.04, 0.11, fz + 0.06, 0x3c3c40);
  figure(p, fx + 0.12, fz + 0.08, 0x5a4a3a, -Math.PI / 2, false, 0x2a1e18, 'idle', 0.048);
  // l'écurie du seigneur contre l'autre courtine, le destrier caparaçonné aux couleurs du château, son écuyer
  const sx = 0.6, sz = -0.3;
  for (const z of [sz - 0.16, sz + 0.16]) p.box(0.02, 0.22, 0.02, sx - 0.1, 0.06, z, C.darkwood);
  p.add(new THREE.BoxGeometry(0.26, 0.014, 0.38), sx, 0.3, sz, 0x8a5a44, 0, false, 0.35);
  for (const [x, z] of [[sx + 0.05, sz - 0.1], [sx + 0.07, sz + 0.02]]) p.cyl(0.035, 0.035, 0.05, 7, x, 0.06, z, 0xd8c06a);
  horse(p, sx - 0.16, sz + 0.24, Math.PI, 0xe8e0d0, 0.06);
  p.box(0.11, 0.05, 0.062, sx - 0.16, 0.13, sz + 0.24, banner); p.box(0.112, 0.012, 0.064, sx - 0.16, 0.13, sz + 0.24, TEAM_B);
  figure(p, sx - 0.3, sz + 0.3, 0x8a6a4a, 0.4, false, 0xc8a070, 'idle', 0.048);
  // la quintaine où s'exercent les cavaliers : poteau, bras tournant, écu et sac de sable
  p.box(0.025, 0.24, 0.025, 0.22, 0.06, 0.52, C.darkwood);
  { const q = spinner([0.22, 0.29, 0.52], [0, 1, 0], 0.4); q.box(0.24, 0.016, 0.016, 0.0, 0, 0, C.wood); q.box(0.06, 0.07, 0.01, -0.12, -0.04, 0, TEAM_EMBLEM); q.add(new THREE.IcosahedronGeometry(0.025, 0).scale(1, 1.3, 1), 0.12, -0.04, 0, 0xc8b890); }
  // la garnison : les guetteurs sur le chemin de ronde et leurs piques, les torches de la porte
  for (const [x, z, r] of [[-0.78, 0.05, Math.PI / 2], [0.78, -0.25, -Math.PI / 2], [0.3, -0.78, Math.PI], [0.5, 0.76, 0]] as number[][]) {
    figure(p, x, z, 0x6a6a72, r, false, 0x8a8f96, 'idle', 0.49);
    p.cyl(0.004, 0.004, 0.3, 4, x + Math.cos(r) * 0.04, 0.49, z - Math.sin(r) * 0.04, C.wood);
  }
  for (const s of [-1, 1]) { p.box(0.008, 0.06, 0.008, s * 0.09, 0.3, 0.9, C.darkwood); flame(s * 0.09, 0.36, 0.9, 0.5); }
}

function house(p: Parts, age: number, o: ModelOpts) {
  const wall = WALLS[o.v % 6], roofC = ROOFS[(o.v * 5 + 2) % 6];
  if (age === 0) { prehistoricHut(p, o.v); return; }
  const x0 = -0.36 - (o.L ? 0.14 : 0), x1 = 0.36 + (o.R ? 0.14 : 0);
  const w = x1 - x0, cx = (x0 + x1) / 2, d = 0.5, zc = -0.04;
  const zf = zc + d / 2 + 0.006;
  const rw = w + (o.L ? 0 : 0.08) + (o.R ? 0 : 0.08), rcx = cx + ((o.R ? 0 : 0.08) - (o.L ? 0 : 0.08)) / 2;
  if (age === 4) { modernHouse(p, o, x0, x1, cx, d, zc); return; }
  if (age === 2) { medievalHouse(p, o, x0, x1, cx, d, zc, rw, rcx); return; }
  if (age === 3) { industrialHouse(p, o, x0, x1, cx, d, zc, rw, rcx); return; }
  if (age === 1) { antiqueHouse(p, o, x0, x1, cx, d, zc, rw, rcx); return; }
  const h = age === 3 ? 0.55 : 0.32;
  const wc = age === 3 ? C.brick : wall;
  const rc = age === 3 ? C.slate : roofC;
  const frame = age === 3 ? C.white : C.wood;
  // soubassement de pierre, murs, toit
  p.box(w + 0.03, 0.05, d + 0.03, cx, 0, zc, age === 3 ? C.darkstone : C.stone);
  p.box(w, h - 0.05, d, cx, 0.05, zc, wc);
  const roofH = age === 3 ? 0.3 : 0.22;
  roof(p, cx, h, zc, { w, d, h: roofH, color: rc, wall: wc, len: rw, dx: rcx - cx });
  // cheminée
  if (age === 3) {
    p.box(0.09, 0.32, 0.09, rcx + rw * 0.25, h + 0.05, zc, C.darkbrick);
    p.box(0.11, 0.03, 0.11, rcx + rw * 0.25, h + 0.37, zc, C.darkstone);
    smoke(rcx + rw * 0.25, h + 0.42, zc, 0);
  } else if (o.v % 2 === 0) {
    p.box(0.08, roofH + 0.1, 0.08, rcx + rw * 0.27, h, zc - 0.1, C.stone);
    p.box(0.1, 0.025, 0.1, rcx + rw * 0.27, h + roofH + 0.1, zc - 0.1, C.darkstone);
    smoke(rcx + rw * 0.27, h + roofH + 0.15, zc - 0.1, 0);
  }
  // porte : encadrement, battant, marche
  p.box(0.155, 0.215, 0.014, cx, 0, zf - 0.003, frame);
  p.box(0.12, 0.19, 0.02, cx, 0, zf, C.door);
  p.box(0.2, 0.025, 0.07, cx, 0, zf + 0.035, C.stone);
  // fenêtres : cadre, vitre (s'allume la nuit), appui, volets au Moyen Âge
  const win = (x: number, y: number) => {
    p.box(0.135, 0.155, 0.014, x, y - 0.018, zf - 0.003, frame);
    p.box(0.1, 0.12, 0.02, x, y, zf, C.win, 0, true);
    p.box(0.16, 0.022, 0.045, x, y - 0.03, zf + 0.012, frame);
  };
  const floors = age === 3 ? [0.14, 0.36] : [0.14];
  const off = 0.23;
  for (const y of floors)
    for (const sx of [-off, off]) {
      const wx = cx + sx * (w > 0.9 ? 1.2 : 1);
      if (Math.abs(wx - x0) < 0.1 || Math.abs(wx - x1) < 0.1) continue;
      win(wx, y);
    }
  if (age === 3) win(cx, 0.36);
  // jardinet clôturé quand la maison ne donne pas sur une route
  if (!o.F) {
    for (let i = 0; i < 5; i++) p.box(0.03, 0.1, 0.03, -0.4 + i * 0.2, 0, 0.46, C.wood);
    p.box(0.84, 0.025, 0.02, 0, 0.06, 0.46, C.wood);
    p.sphere(0.045, -0.2, 0.03, 0.37, C.pink, 0, 0.8);
    p.sphere(0.04, 0.24, 0.03, 0.36, C.butter, 0, 0.8);
    p.sphere(0.05, 0.36, 0.03, 0.33, C.darkgreen, 0, 0.8);
  }
}

/**
 * L'arrière d'une maison de rangée (de l'Antiquité à l'âge industriel), vu depuis la rue de derrière : porte de service et
 * sa marche, descente d'eau (dès le Moyen Âge), et selon la maison un bûcher sous son appentis, un tonneau de pluie et des
 * caisses, un potager et son seau, ou une corde à linge où sèchent draps et chemises ; du lierre sur une maison sur trois.
 * `zb` : le mur arrière, `H` : sa hauteur ; `yard` : faux quand la maison a déjà son jardin derrière
 */
function houseBack(p: Parts, o: ModelOpts, age: number, x0: number, x1: number, zb: number, H: number, frame: number, yard = true) {
  const w = x1 - x0, cx = (x0 + x1) / 2, side = o.v % 2 ? 1 : -1, wood = age === 1 ? 0x6a4a34 : [0x5a4434, 0x3a4a5a, 0x4a5a3a][o.v % 3];
  const dx = cx + side * w * (w > 0.9 ? 0.16 : 0.3), z = zb - 0.004;
  p.add(slab(0.1, 0.18, 0.01, F_PZ).translate(0, 0.09, 0), dx, 0.02, z, wood, Math.PI);
  p.add(slab(0.12, 0.195, 0.006, F_PZ | F_PY).translate(0, 0.0975, 0), dx, 0.02, z + 0.002, frame, Math.PI);
  p.box(0.14, 0.02, 0.05, dx, 0, zb - 0.025, C.stone);
  // la descente d'eau à l'angle libre (ou contre la porte, au milieu d'une rangée)
  const px = !o.R ? x1 - 0.025 : !o.L ? x0 + 0.025 : dx - side * 0.1;
  if (age >= 2) downpipe(p, px, zb - 0.012, H, age === 2 ? 0x7a6a5a : 0x5a6268);
  if (o.v % 3 === 0) ivy(p, cx, zb - 0.002, side * w * 0.42, H * 0.9, Math.PI, 900 + o.v);
  if (!yard) return;
  const k = (o.v + age) % 4, yx = cx - side * w * 0.12, yz = zb - 0.12;
  if (k === 0) {
    // le bûcher : bûches rangées sous un appentis de planches contre le mur
    for (let i = 0; i < 6; i++) log(p, 0.2, 0.02, yx, (i > 3 ? 0.04 : 0) + (i > 5 ? 0.04 : 0), zb - 0.04 - (i % 4) * 0.04, 0, i % 2 ? 0x8a6a48 : 0x9a7652);
    for (const s of [-1, 1]) p.box(0.014, 0.17, 0.014, yx + s * 0.12, 0, zb - 0.17, wood);
    p.add(new THREE.BoxGeometry(0.28, 0.012, 0.18), yx, 0.18, zb - 0.09, age === 1 ? C.terracotta : age === 2 ? 0x8a6a48 : C.slate, 0, false, 0, -0.35);
  } else if (k === 1) {
    // le tonneau de pluie sous la gouttière, des caisses empilées, un balai
    p.cyl(0.04, 0.04, 0.1, 8, px - (px > cx ? 0.06 : -0.06), 0, zb - 0.05, 0x9a6a44);
    p.cyl(0.042, 0.042, 0.008, 8, px - (px > cx ? 0.06 : -0.06), 0.05, zb - 0.05, C.darkwood);
    p.box(0.08, 0.06, 0.07, yx, 0, yz, 0xb48a5e, 0.2); p.box(0.07, 0.05, 0.06, yx + 0.01, 0.06, yz, 0xc49a6a, -0.1); p.box(0.07, 0.06, 0.06, yx + 0.1, 0, yz + 0.03, 0xa47a4e, 0.5);
    p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4).translate(0, 0.1, 0), yx - 0.1, 0, zb - 0.02, C.wood, 0, false, 0, -0.25);
    p.cone(0.02, 0.05, 5, yx - 0.1, 0, zb - 0.055, 0xd8c070);
  } else if (k === 2) {
    // le potager : terre retournée, rangs de salades et de choux, le seau
    p.box(0.34, 0.01, 0.14, yx, 0, yz - 0.02, 0x7a5a42);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) p.cone(0.02, 0.03, 4, yx - 0.13 + i * 0.065, 0.01, yz - 0.065 + r * 0.045, r === 1 ? 0x8ab85a : 0x5f9a4a);
    p.cyl(0.024, 0.02, 0.04, 7, yx + 0.21, 0, yz, age >= 3 ? C.metal : 0x8a6a48);
  } else {
    // la corde à linge entre deux perches : draps et chemises qui sèchent au vent
    const lx0 = cx - w * 0.36, lx1 = cx + w * 0.36, lz = zb - 0.16;
    for (const x of [lx0, lx1]) p.cyl(0.006, 0.008, 0.24, 4, x, 0, lz, C.wood);
    p.box(lx1 - lx0, 0.003, 0.003, cx, 0.235, lz, 0xe8e2d4);
    const line = sway([cx, 0.235, lz], [1, 0, 0], 0.25, 0.9);
    [[-0.18, 0.1, 0.09, 0xf4f0e6], [-0.04, 0.06, 0.07, [0x7a9ac8, 0xd8786c, 0xc8b878][o.v % 3]], [0.09, 0.1, 0.1, 0xece6d8]].forEach(([u, cw, ch, c]) =>
      line.add(slab(cw * w, ch, 0.004, F_PZ | F_NZ).translate(0, -ch / 2, 0), u * w, 0, 0, c));
  }
}

// ---------- Vie du campement préhistorique : petits objets posés autour des huttes et des abris ----------

/** Séchoir : deux perches fourchues et leur traverse, lanières de viande ou poissons pendus */
function dryingRack(p: Parts, x: number, z: number, ry: number, fish = false) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u: number): [number, number] => [x + u * c, z - u * s];
  for (const u of [-0.12, 0.12]) { const [px, pz] = at(u); p.cyl(0.009, 0.011, 0.22, 4, px, 0, pz, C.darkwood); p.add(new THREE.BoxGeometry(0.006, 0.05, 0.006), px + 0.008, 0.22, pz, C.darkwood, ry, false, 0.4); }
  p.add(new THREE.BoxGeometry(0.28, 0.012, 0.012), x, 0.21, z, C.wood, ry);
  for (let k = 0; k < 5; k++) {
    const [px, pz] = at(-0.09 + k * 0.045);
    if (fish) { p.add(new THREE.BoxGeometry(0.016, 0.07, 0.006), px, 0.165, pz, 0xb8c2c8, ry); p.add(new THREE.ConeGeometry(0.014, 0.025, 3), px, 0.125, pz, 0x9aa4aa, ry, false, Math.PI); }
    else p.add(new THREE.BoxGeometry(0.018, 0.08 + (k % 2) * 0.02, 0.006), px, 0.16 - (k % 2) * 0.01, pz, k % 2 ? 0x9a3a2a : 0x7a2a22, ry);
  }
}

/** Peau tendue sur son cadre de perches, lacée, tenue par une jambe de force */
function hideFrame(p: Parts, x: number, z: number, ry: number) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const u of [-0.1, 0.1]) p.box(0.012, 0.24, 0.012, x + u * c, 0, z - u * s, C.darkwood, ry);
  for (const y of [0.03, 0.21]) p.add(new THREE.BoxGeometry(0.22, 0.012, 0.012), x, y, z, C.darkwood, ry);
  p.add(new THREE.BoxGeometry(0.17, 0.15, 0.006), x, 0.12, z, C.hide, ry);
  p.add(new THREE.BoxGeometry(0.09, 0.07, 0.007), x, 0.12, z, dark(C.hide, 0.82), ry);
  for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.004, 0.004, 0.012), x + (-0.075 + k * 0.05) * c, 0.205, z - (-0.075 + k * 0.05) * s, 0x5a4636, ry);
  p.add(new THREE.BoxGeometry(0.008, 0.24, 0.008).translate(0, 0.12, 0), x + s * 0.07, 0, z + c * 0.07, C.darkwood, ry, false, 0, -0.35);
}

/** Foyer : cercle de pierres, braises qui rougeoient, broche sur deux fourches et sa pièce de viande ; il fume */
function hearth(p: Parts, x: number, z: number, ry = 0) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; p.sphere(0.022, x + Math.cos(a) * 0.065, 0.008, z + Math.sin(a) * 0.065, i % 2 ? C.stone : C.darkstone, 0, 0.7); }
  p.box(0.06, 0.02, 0.06, x, 0.004, z, 0x3a2a22); p.box(0.04, 0.03, 0.04, x, 0.01, z, C.flame, 0.5, true);
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const u of [-0.08, 0.08]) p.cyl(0.006, 0.007, 0.13, 4, x + u * c, 0, z - u * s, C.darkwood);
  p.add(new THREE.BoxGeometry(0.2, 0.008, 0.008), x, 0.13, z, C.wood, ry);
  p.add(new THREE.BoxGeometry(0.05, 0.03, 0.03), x, 0.118, z, 0x8a3a26, ry);
  smoke(x, 0.14, z, 1);
}

/** Panier tressé, plein de baies ou de grains */
function wickerBasket(p: Parts, x: number, z: number, fill: number, s = 1) {
  p.cyl(0.04 * s, 0.03 * s, 0.05 * s, 7, x, 0, z, 0xb08a58);
  p.cyl(0.042 * s, 0.042 * s, 0.008 * s, 7, x, 0.05 * s, z, 0x8a6a40);
  for (let k = 0; k < 5; k++) p.sphere(0.012 * s, x + Math.cos(k * 1.3) * 0.018 * s, 0.05 * s, z + Math.sin(k * 1.3) * 0.018 * s, fill, 0);
}

/** Meule à grain : la pierre plate creusée et la molette */
function quern(p: Parts, x: number, z: number, ry = 0) {
  p.add(new THREE.BoxGeometry(0.13, 0.03, 0.08), x, 0.015, z, C.darkstone, ry);
  p.add(new THREE.BoxGeometry(0.1, 0.006, 0.05), x, 0.032, z, 0xd9c49a, ry);
  p.add(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 6).rotateZ(Math.PI / 2), x, 0.05, z, C.stone, ry);
}

/** Lances appuyées contre un mur ou une perche, pointes de silex */
function spears(p: Parts, x: number, z: number, ry: number, n = 2) {
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * 0.04, px = x + u * Math.cos(ry), pz = z - u * Math.sin(ry);
    p.add(new THREE.CylinderGeometry(0.005, 0.006, 0.36, 4).translate(0, 0.18, 0), px, 0, pz, C.wood, ry, false, 0, -0.2);
    p.add(new THREE.ConeGeometry(0.012, 0.04, 4).translate(0, 0.38, 0), px, 0, pz, C.darkstone, ry, false, 0, -0.2);
  }
}

/** Crâne d'aurochs et ses cornes, accroché au-dessus d'une porte */
function skull(p: Parts, x: number, y: number, z: number, ry = 0) {
  p.add(new THREE.BoxGeometry(0.05, 0.04, 0.03), x, y, z, 0xf0e8d8, ry);
  for (const s2 of [-1, 1]) p.add(new THREE.ConeGeometry(0.01, 0.07, 4).rotateZ(-s2 * 1.2), x + s2 * 0.045 * Math.cos(ry), y + 0.02, z - s2 * 0.045 * Math.sin(ry), 0xe8dcc0, ry);
}

/** Pots de terre cuite, un peu de travers */
function pots(p: Parts, x: number, z: number, n = 2) {
  for (let k = 0; k < n; k++) { const px = x + (k % 2) * 0.06, pz = z + Math.floor(k / 2) * 0.06 - (k % 2) * 0.02; p.cyl(0.03 - k * 0.003, 0.024, 0.055, 7, px, 0, pz, k % 2 ? 0x9c6445 : 0xb5764f); p.cyl(0.024, 0.03, 0.012, 7, px, 0.055, pz, 0x8a5a3e); }
}

// ---------- Préhistoire : sol piétiné, branchages, os, outils de silex, paillasses, fumoirs, gens du campement ----------

const BONE = 0xece2cc, FLINT = 0x5e5a54, FUR = 0x6a4a34, OCHRE = 0xb5553c;
/** Tuniques de peau et de fourrure des gens de la Préhistoire */
const HIDES = [0xb8946c, 0x8a6a4a, 0xc9a77c, 0x7a5a3e, 0xa07a52];

/**
 * Sol piétiné autour d'un abri : plaques de terre battue plus ou moins sombres qui se chevauchent, traces de pas et
 * cailloux ; `r` : rayon de la zone
 */
function trampled(p: Parts, x: number, z: number, r: number, seed: number, y = 0) {
  for (let i = 0; i < 5; i++) {
    const h = (k: number) => hash2(i, k, seed), a = h(1) * 6.283, d = r * 0.5 * h(2);
    p.add(new THREE.CircleGeometry(r * (0.32 + h(3) * 0.3), 7).rotateX(-Math.PI / 2).scale(1.35, 1, 0.8), x + Math.cos(a) * d, y + 0.003 + i * 0.0007, z + Math.sin(a) * d, dark(C.dirt, 0.7 + h(4) * 0.18), h(5) * 3);
  }
  for (let i = 0; i < 6; i++) {
    const h = (k: number) => hash2(i, k, seed + 1), a = h(1) * 6.283, d = r * (0.3 + h(2) * 0.6);
    if (i < 3) p.box(0.016, 0.002, 0.026, x + Math.cos(a) * d, y + 0.007, z + Math.sin(a) * d, dark(C.dirt, 0.55), a);
    else p.sphere(0.01 + h(3) * 0.01, x + Math.cos(a) * d, y + 0.006, z + Math.sin(a) * d, h(4) > 0.5 ? C.stone : C.darkstone, 0, 0.5);
  }
}

/** Clôture de branchages entre deux points : pieux de travers, branches tressées entre eux, un rameau feuillu par endroits */
function branchFence(p: Parts, x0: number, z0: number, x1: number, z1: number, seed: number, h = 0.13) {
  const len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), n = Math.max(1, Math.round(len / 0.12));
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = hash2(i, 1, seed);
    pole(p, 0.007, h * (0.85 + k * 0.35), x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, i % 2 ? C.darkwood : 0x6a5040, (k - 0.5) * 0.25, (hash2(i, 2, seed) - 0.5) * 0.25);
  }
  for (let j = 0; j < 3; j++) p.add(new THREE.CylinderGeometry(0.005, 0.006, len * 1.04, 4).rotateZ(Math.PI / 2), (x0 + x1) / 2, h * (0.3 + j * 0.25), (z0 + z1) / 2, j % 2 ? 0x8a6a48 : C.darkwood, ry, false, (hash2(j, 3, seed) - 0.5) * 0.12);
  for (let i = 0; i < n; i += 2) { const t = (i + 0.5) / n; p.sphere(0.022, x0 + (x1 - x0) * t, h * 0.75, z0 + (z1 - z0) * t, i % 4 ? 0x6f8a4a : 0x8a9a52, 0, 0.6); }
}

/**
 * Sol d'un campement préhistorique sur toute la parcelle (de -`half` à `half`) : grandes plaques de terre battue qui se
 * chevauchent, sentier de traces de pas vers la porte (en `door`, ou aucun), ornière d'un traîneau, herbes folles et
 * touffes jaunies, cailloux, éclats de silex, brindilles, os rongés, lambeau de peau, cendres d'un vieux feu et ses
 * tisons. Rien ne pousse dans les cercles `busy` ([x, z, r] : la hutte, l'abri, les objets posés). Pièces très légères
 * (tétraèdres, cônes ouverts, disques), pour tenir sous le plafond de triangles ; `tufts` : touffes d'herbe au plus (les
 * huttes, plus chargées, en sèment moins)
 */
function campGround(p: Parts, seed: number, busy: number[][] = [], door: [number, number] | null = [0, 0.5], half = 0.47, y = 0, tufts = 14) {
  const h = (i: number, k: number) => hash2(i, k, seed);
  const free = (x: number, z: number, m = 0) => Math.abs(x) < half && Math.abs(z) < half && busy.every(([bx, bz, r]) => Math.hypot(x - bx, z - bz) > r + m);
  const spot = (i: number, m = 0): [number, number] | null => {
    for (let t = 0; t < 6; t++) { const x = (h(i, 40 + t) * 2 - 1) * half, z = (h(i, 50 + t) * 2 - 1) * half; if (free(x, z, m)) return [x, z]; }
    return null;
  };
  // terre battue : larges plaques irrégulières, plus ou moins sombres (sous les objets aussi : c'est le sol du camp)
  for (let i = 0; i < 6; i++) {
    // (la plaque reste dans la parcelle, quelle que soit sa rotation)
    const r = 0.1 + h(i, 3) * 0.1, sx = 1.2 + h(i, 4) * 0.4, room = Math.max(0, half + 0.02 - r * sx);
    const x = (h(i, 1) * 2 - 1) * room, z = (h(i, 2) * 2 - 1) * room;
    p.add(new THREE.CircleGeometry(r, 6).rotateX(-Math.PI / 2).scale(sx, 1, 0.75), x, y + 0.0015 + i * 0.0004, z, dark(C.dirt, 0.68 + h(i, 5) * 0.28), h(i, 6) * 3);
  }
  // le sentier : des pas qui mènent à la porte depuis le bord de la parcelle, et l'ornière d'un traîneau de branches
  if (door) {
    const [dx, dz] = door, ex = dx * 0.6 + (h(0, 7) - 0.5) * 0.3, ez = half, n = 8;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = dx + (ex - dx) * t, z = dz + (ez - dz) * t, a = Math.atan2(ex - dx, ez - dz), s = k % 2 ? 1 : -1;
      p.add(new THREE.CircleGeometry(0.011, 5).rotateX(-Math.PI / 2).scale(0.7, 1, 1.4), x + Math.cos(a) * 0.014 * s, y + 0.0045, z - Math.sin(a) * 0.014 * s, dark(C.dirt, 0.52), a);
    }
  }
  const [tx, tz] = [(h(1, 8) * 2 - 1) * half * 0.5, (h(1, 9) * 2 - 1) * half * 0.5], ta = h(1, 10) * 3;
  for (const s of [-1, 1]) p.add(new THREE.PlaneGeometry(0.008, 0.34).rotateX(-Math.PI / 2), tx + Math.cos(ta) * 0.03 * s, y + 0.004, tz - Math.sin(ta) * 0.03 * s, dark(C.dirt, 0.6), ta);
  // herbes folles : touffes de trois brins penchés, vertes ou jaunies, surtout vers les bords
  for (let i = 0; i < tufts; i++) {
    const at = spot(100 + i, 0.03);
    if (!at) continue;
    const [x, z] = at, c = [0x7f9e4a, 0x9aa852, 0xb8b060, 0x6f8e44][i % 4], tall = 0.05 + h(i, 11) * 0.05;
    for (let k = 0; k < 3; k++) p.add(new THREE.CylinderGeometry(0, 0.009, tall * (1 - k * 0.15), 3, 1, true).translate(0, tall / 2, 0), x + (k - 1) * 0.01, y, z + ((k * 7) % 3 - 1) * 0.008, c, k * 2.1, false, (k - 1) * 0.35, (h(i, 12 + k) - 0.5) * 0.5);
  }
  // cailloux et éclats de silex
  for (let i = 0; i < 12; i++) {
    const at = spot(200 + i, 0.01);
    if (!at) continue;
    const r = 0.008 + h(i, 20) * 0.014;
    p.add(new THREE.TetrahedronGeometry(r, 0).scale(1.3, 0.55, 1), at[0], y + r * 0.3, at[1], i % 4 === 0 ? FLINT : dark(C.stone, 0.72 + h(i, 21) * 0.3), h(i, 22) * 6);
  }
  // brindilles et branches mortes, os rongés
  for (let i = 0; i < 5; i++) {
    const at = spot(300 + i, 0.03);
    if (!at) continue;
    const bone = i >= 3;
    p.add(new THREE.CylinderGeometry(0.003, 0.004, bone ? 0.05 : 0.07 + h(i, 30) * 0.05, 3, 1, true).rotateZ(Math.PI / 2), at[0], y + 0.005, at[1], bone ? BONE : i % 2 ? C.darkwood : 0x8a6a48, h(i, 31) * 6);
    if (bone) for (const e of [-1, 1]) p.add(new THREE.TetrahedronGeometry(0.007, 0), at[0] + e * 0.025 * Math.cos(h(i, 31) * 6), y + 0.006, at[1] - e * 0.025 * Math.sin(h(i, 31) * 6), 0xe2d6bc, e);
  }
  // lambeau de peau oublié, cendres d'un vieux feu et ses tisons noircis
  const hide = spot(400, 0.05);
  if (hide) p.add(new THREE.CircleGeometry(0.035, 5).rotateX(-Math.PI / 2).scale(1.4, 1, 0.8), hide[0], y + 0.005, hide[1], HIDES[seed % HIDES.length], h(4, 40) * 3);
  const ash = spot(401, 0.06);
  if (ash) {
    p.add(new THREE.CircleGeometry(0.04, 6).rotateX(-Math.PI / 2), ash[0], y + 0.005, ash[1], 0x9a948a);
    for (let k = 0; k < 3; k++) p.add(new THREE.CylinderGeometry(0.004, 0.005, 0.04, 3, 1, true).rotateZ(Math.PI / 2), ash[0] + (k - 1) * 0.012, y + 0.008, ash[1] + ((k * 2) % 3 - 1) * 0.01, 0x3a302a, k * 1.1);
  }
}

/** Ce que `workGround` sème autour d'un atelier ou d'un camp (des nombres : combien) */
interface WorkGround {
  /** demi-côté de la zone (de -half à half), hauteur du sol */
  half?: number; y?: number;
  /** petites taches de terre battue, et leur teinte (terre, argile, poussière de pierre…) */
  patches?: number; tint?: number;
  stumps?: number; ferns?: number;
  /** copeaux de bois (ou tessons, de la couleur `chip`), éclats de silex, cailloux */
  chips?: number; chip?: number; flints?: number; pebbles?: number;
  fagots?: number;
}

/**
 * Abords d'un bâtiment sans dalle sous lui : le vrai sol se voit entre quelques petites taches de terre battue
 * irrégulières (jamais un disque plein), souches, fougères, copeaux, éclats de silex, cailloux et fagots, selon le métier.
 * Rien dans les cercles `busy` ([x, z, r]). Pièces très légères (cônes ouverts, tétraèdres, disques à 5 ou 6 côtés)
 */
function workGround(p: Parts, seed: number, busy: number[][], o: WorkGround) {
  const half = o.half ?? 0.46, y = o.y ?? 0, h = (i: number, k: number) => hash2(i, k, seed);
  const free = (x: number, z: number, m: number) => Math.abs(x) < half - m && Math.abs(z) < half - m && busy.every(([bx, bz, r]) => Math.hypot(x - bx, z - bz) > r + m);
  const spot = (i: number, m: number, inside = false): [number, number] | null => {
    for (let t = 0; t < 8; t++) {
      const x = (h(i, 60 + t) * 2 - 1) * half, z = (h(i, 70 + t) * 2 - 1) * half;
      // les taches de terre se posent aussi sous les objets (c'est le sol qu'on piétine autour d'eux)
      if (inside ? Math.abs(x) < half - m && Math.abs(z) < half - m : free(x, z, m)) return [x, z];
    }
    return null;
  };
  // terre battue : petites taches irrégulières de deux ou trois tons, qui se chevauchent par endroits
  for (let i = 0; i < (o.patches ?? 0); i++) {
    const r = (0.05 + h(i, 1) * 0.06) * Math.max(1, half / 0.46), at = spot(500 + i, r * 1.3, true);
    if (!at) continue;
    p.add(new THREE.CircleGeometry(r, 5 + (i % 2)).rotateX(-Math.PI / 2).scale(1.2 + h(i, 2) * 0.6, 1, 0.7 + h(i, 3) * 0.3), at[0], y + 0.002 + (i % 4) * 0.0005, at[1], dark(o.tint ?? C.dirt, 0.66 + h(i, 4) * 0.3), h(i, 5) * 3);
  }
  // souches : le tronc scié, sa tranche claire, deux racines qui plongent
  for (let i = 0; i < (o.stumps ?? 0); i++) {
    const at = spot(600 + i, 0.05);
    if (!at) continue;
    const r = 0.03 + h(i, 10) * 0.015, ht = 0.03 + h(i, 11) * 0.03;
    p.cyl(r, r * 1.2, ht, 7, at[0], y, at[1], 0x6a4a30);
    p.cyl(r * 0.92, r * 0.92, 0.003, 7, at[0], y + ht, at[1], 0xd2b080);
    for (let k = 0; k < 2; k++) { const a = h(i, 12) * 6.283 + k * 2.6; p.add(new THREE.CylinderGeometry(0, 0.009, 0.05, 3, 1, true).rotateZ(Math.PI / 2), at[0] + Math.cos(a) * r * 1.4, y + 0.006, at[1] - Math.sin(a) * r * 1.4, 0x5a3e28, a, false, 0.25); }
  }
  // fougères : six frondes en éventail, aplaties, d'un vert plus ou moins sombre
  for (let i = 0; i < (o.ferns ?? 0); i++) {
    const at = spot(700 + i, 0.04);
    if (!at) continue;
    const c = [0x5f8a3e, 0x6f9a48, 0x7fa250][i % 3], len = 0.06 + h(i, 20) * 0.04;
    for (let k = 0; k < 6; k++) p.add(new THREE.CylinderGeometry(0, 0.011, len, 3, 1, true).scale(1, 1, 0.3).translate(0, len / 2, 0), at[0], y, at[1], dark(c, 0.9 + (k % 2) * 0.12), (k / 6) * 6.283 + h(i, 21), false, 0.95 + (k % 2) * 0.3);
  }
  // copeaux (ou tessons), éclats de silex, cailloux
  for (let i = 0; i < (o.chips ?? 0); i++) {
    const at = spot(800 + i, 0.01);
    if (at) p.add(new THREE.TetrahedronGeometry(0.008 + h(i, 30) * 0.006, 0).scale(1.6, 0.3, 1), at[0], y + 0.003, at[1], dark(o.chip ?? 0xd8b88a, 0.85 + h(i, 31) * 0.2), h(i, 32) * 6);
  }
  for (let i = 0; i < (o.flints ?? 0); i++) {
    const at = spot(900 + i, 0.01);
    if (at) p.add(new THREE.OctahedronGeometry(0.007 + h(i, 40) * 0.006, 0).scale(1.4, 0.35, 1), at[0], y + 0.003, at[1], h(i, 41) > 0.5 ? FLINT : 0x8a8478, h(i, 42) * 6);
  }
  for (let i = 0; i < (o.pebbles ?? 0); i++) {
    const at = spot(1000 + i, 0.015);
    if (at) p.add(new THREE.DodecahedronGeometry(0.012 + h(i, 50) * 0.014, 0).scale(1.2, 0.55, 1), at[0], y + 0.004, at[1], dark(C.stone, 0.7 + h(i, 51) * 0.3), h(i, 52) * 6);
  }
  for (let i = 0; i < (o.fagots ?? 0); i++) {
    const at = spot(1100 + i, 0.12);
    if (at) fagot(p, at[0], at[1], h(i, 60) * 3);
  }
}

/** Tas d'os : os longs aux têtes renflées, côtes en arc, un crâne de cerf et ses bois */
function bonePile(p: Parts, x: number, z: number, ry = 0, antlers = true) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const [u, w, a] of [[-0.03, 0.0, 0.3], [0.02, 0.03, -0.5], [0.0, -0.03, 1.2]]) {
    const bx = x + u * c + w * s, bz = z - u * s + w * c;
    p.add(new THREE.CylinderGeometry(0.005, 0.005, 0.08, 4).rotateZ(Math.PI / 2), bx, 0.016, bz, BONE, ry + a);
    for (const e of [-1, 1]) p.sphere(0.009, bx + e * 0.04 * Math.cos(ry + a), 0.016, bz - e * 0.04 * Math.sin(ry + a), 0xe2d6bc);
  }
  for (let k = 0; k < 3; k++) p.add(new THREE.TorusGeometry(0.035, 0.004, 3, 6, Math.PI), x + (0.05 + k * 0.018) * c, 0.012, z - (0.05 + k * 0.018) * s, BONE, ry + Math.PI / 2);
  if (!antlers) return;
  const hx = x - 0.06 * c, hz = z + 0.06 * s;
  p.add(new THREE.BoxGeometry(0.03, 0.022, 0.05), hx, 0.012, hz, 0xf0e8d8, ry);
  for (const e of [-1, 1]) {
    p.add(new THREE.CylinderGeometry(0.003, 0.004, 0.07, 3).translate(0, 0.035, 0), hx + e * 0.012 * c, 0.02, hz - e * 0.012 * s, 0xc8b08a, ry, false, -e * 0.5);
    p.add(new THREE.CylinderGeometry(0.0025, 0.003, 0.03, 3).translate(0, 0.015, 0), hx + e * 0.03 * c, 0.05, hz - e * 0.03 * s, 0xc8b08a, ry, false, e * 0.3);
  }
}

/** Outils de silex étalés sur une peau : bifaces, lames, grattoir, percuteur de galet, bois de cerf du tailleur, nucléus */
function flintKit(p: Parts, x: number, z: number, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u: number, w: number): [number, number] => [x + u * c + w * s, z - u * s + w * c];
  p.add(new THREE.CircleGeometry(0.075, 7).rotateX(-Math.PI / 2).scale(1.4, 1, 0.9), x, 0.013, z, C.hide, ry);
  for (let k = 0; k < 5; k++) {
    const [px, pz] = at(-0.07 + k * 0.035, (k % 2) * 0.025 - 0.012);
    p.add(new THREE.OctahedronGeometry(0.014, 0).scale(1, 0.35, k % 2 ? 1.8 : 1.3), px, 0.017, pz, k % 3 ? FLINT : 0x7a7066, ry + k * 0.4);
  }
  const [hx, hz] = at(0.1, 0.03); p.sphere(0.016, hx, 0.012, hz, 0xb8b0a0, 0, 0.75);
  const [ax, az] = at(0.09, -0.04); p.add(new THREE.CylinderGeometry(0.005, 0.007, 0.09, 4).rotateZ(Math.PI / 2), ax, 0.01, az, 0xc8b08a, ry + 0.3);
  const [nx, nz] = at(-0.11, 0.05); p.add(new THREE.DodecahedronGeometry(0.02, 0), nx, 0.016, nz, 0x4a4640, 0.7);
}

/** Paillasse : lit de paille et de fougères bordé d'un rondin, fourrure jetée dessus, rouleau de peau pour la tête */
function pallet(p: Parts, x: number, z: number, ry = 0, fur = FUR) {
  const c = Math.cos(ry), s = Math.sin(ry);
  p.add(new THREE.BoxGeometry(0.22, 0.018, 0.11), x, 0.009, z, 0xd8bc78, ry);
  p.add(new THREE.BoxGeometry(0.15, 0.012, 0.115), x + 0.03 * c, 0.022, z - 0.03 * s, fur, ry, false, 0.02);
  p.add(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 6).rotateX(Math.PI / 2), x - 0.085 * c, 0.03, z + 0.085 * s, C.hide, ry);
  p.add(new THREE.CylinderGeometry(0.012, 0.012, 0.23, 5).rotateZ(Math.PI / 2), x + 0.065 * s, 0.012, z + 0.065 * c, C.darkwood, ry);
}

/**
 * Fumoir : trois perches liées au sommet, une traverse où pendent poissons et lanières de viande, le feu couvert qui
 * rougeoie dessous et sa fumée
 */
function smokeRack(p: Parts, x: number, z: number, ry = 0) {
  for (const a of [0, 2.1, 4.2]) pole(p, 0.007, 0.32, x + Math.cos(a + ry) * 0.09, z + Math.sin(a + ry) * 0.09, C.darkwood, -Math.sin(a + ry) * 0.28, Math.cos(a + ry) * 0.28);
  p.add(new THREE.BoxGeometry(0.16, 0.008, 0.008), x, 0.2, z, C.wood, ry);
  for (let k = 0; k < 4; k++) {
    const u = -0.06 + k * 0.04, px = x + u * Math.cos(ry), pz = z - u * Math.sin(ry);
    p.add(new THREE.BoxGeometry(0.016, 0.06, 0.006), px, 0.165, pz, k % 2 ? 0x8a5a3a : 0xa8b0b4, ry);
  }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; p.sphere(0.014, x + Math.cos(a) * 0.04, 0.006, z + Math.sin(a) * 0.04, C.darkstone, 0, 0.6); }
  p.cyl(0.03, 0.035, 0.012, 6, x, 0, z, 0x3a2a22); p.box(0.03, 0.012, 0.03, x, 0.008, z, 0xff8a3a, 0.4, true);
  smoke(x, 0.22, z, 1);
}

/** Outre de peau gonflée d'eau, son col lié */
function waterSkin(p: Parts, x: number, z: number, ry = 0) {
  p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.3, 0.8, 1), x, 0.022, z, 0x9a7a52, ry);
  p.add(new THREE.CylinderGeometry(0.008, 0.01, 0.025, 5).rotateZ(Math.PI / 2), x + 0.045 * Math.cos(ry), 0.03, z - 0.045 * Math.sin(ry), 0x7a5a3e, ry);
}

/** Fagot de branches liées, couché */
function fagot(p: Parts, x: number, z: number, ry = 0) {
  for (let k = 0; k < 5; k++) p.add(new THREE.CylinderGeometry(0.006, 0.007, 0.2, 4).rotateZ(Math.PI / 2), x + (k % 3 - 1) * 0.012 * Math.sin(ry), 0.008 + (k > 2 ? 0.012 : 0), z + (k % 3 - 1) * 0.012 * Math.cos(ry), k % 2 ? 0x8a6a48 : C.darkwood, ry + (k - 2) * 0.05);
  for (const u of [-0.05, 0.05]) p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 6).rotateZ(Math.PI / 2), x + u * Math.cos(ry), 0.014, z - u * Math.sin(ry), 0xc8a070, ry + Math.PI / 2);
}

/** Habitant de la Préhistoire, vêtu de peaux (la couleur selon `k`), les cheveux sombres ou roux */
function caveFolk(p: Parts, x: number, z: number, ry: number, k: number, pose: Pose = 'idle', up = 0) {
  figure(p, x, z, HIDES[k % HIDES.length], ry, false, k % 3 === 2 ? 0x8a4a2a : 0x2a2018, pose, up);
}
/** Le même, assis (sur un rondin, une pierre, à 7 cm du sol, plus `up`) */
function caveSeated(p: Parts, x: number, z: number, ry: number, k: number, up = 0) {
  figure(p, x, z, HIDES[k % HIDES.length], ry, true, k % 3 === 2 ? 0x8a4a2a : 0x2a2018, 'idle', up);
}

// ---------- Huttes : chaume ébouriffé, peaux posées sur les toits, mains peintes ----------

/** Peaux et fourrures qui sèchent sur les toits, quand elles ne servent pas de couvertures */
const PELTS = [0x8a6a4a, 0xa88660, 0x6e5038, 0xc9a77c];

/**
 * Cône de chaume ébouriffé, base en `y` : il est coupé en pans de teintes voisines (`cols` : des bottes de paille d'âges
 * différents, ravaudées), ses points bougent un peu (le même écart pour un même point : pas de fente entre deux pans) et
 * le bord de l'égout s'effiloche
 */
function shaggyCone(p: Parts, r: number, h: number, seg: number, x: number, y: number, z: number, cols: number[], seed: number, jit = 0.025) {
  const n = cols.length, per = Math.max(2, Math.round(seg / n)), off = hash2(seed, 1, 77) * Math.PI * 2;
  for (let k = 0; k < n; k++) {
    const g = new THREE.ConeGeometry(r, h, per, 2, false, off + (k / n) * Math.PI * 2, (Math.PI * 2) / n).translate(0, h / 2, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      if (py > h - 1e-4 || (Math.abs(px) < 1e-4 && Math.abs(pz) < 1e-4)) continue;
      const ix = Math.round(px * 1000), iz = Math.round(pz * 1000), iy = Math.round(py * 1000);
      const f = 1 + ((hash2(ix, iz, seed + iy) - 0.5) * 2 * jit) / r;
      pos.setXYZ(i, px * f, py + (hash2(iz, ix, seed + 7 + iy) - 0.5) * jit * (py < 1e-4 ? 1.6 : 0.8), pz * f);
    }
    p.add(g, x, y, z, cols[k]);
  }
}

/** Frange de paille qui pend sous l'égout d'un toit rond : une jupe dentelée de `n` mèches, accrochée en `y` */
function strawFringe(p: Parts, r: number, y: number, len: number, n: number, x: number, z: number, color: number, seed: number) {
  const g = new THREE.CylinderGeometry(r * 0.98, r * 1.03, len, n * 2, 1, true).translate(0, -len / 2, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < -len / 2) {
    const j = Math.round((Math.atan2(pos.getX(i), pos.getZ(i)) / (Math.PI * 2)) * n * 2);
    pos.setY(i, j % 2 ? -len * (0.3 + hash2(j, 3, seed) * 0.25) : -len * (0.85 + hash2(j, 4, seed) * 0.3));
  }
  p.add(g, x, y, z, color);
}

/**
 * Pose à plat sur la pente d'un toit (ou d'une paroi) une pièce dessinée couchée (face vers +y) : `a` l'azimut
 * (0 = façade, vers +z), `slope` la pente (0 = à plat, π/2 = paroi verticale), centre en (x, y, z)
 */
function onSlope(p: Parts, g: THREE.BufferGeometry, a: number, slope: number, x: number, y: number, z: number, color: number) {
  p.add(g.rotateX(slope).rotateY(a), x, y, z, color);
}

/** Main peinte à l'ocre ou au kaolin sur une paroi : la paume et quatre doigts, à plat (face vers +z), tournée de `ry` */
function handprint(p: Parts, x: number, y: number, z: number, ry: number, color: number, tilt = 0) {
  const g: THREE.BufferGeometry[] = [new THREE.CircleGeometry(0.011, 5).scale(1, 1.1, 1)];
  for (let k = 0; k < 4; k++) g.push(new THREE.PlaneGeometry(0.0045, 0.014 - Math.abs(k - 1.5) * 0.002).translate(-0.0075 + k * 0.005, 0.017, 0));
  g.push(new THREE.PlaneGeometry(0.004, 0.011).rotateZ(0.9).translate(-0.013, 0.004, 0));
  for (const q of g) p.add(q.rotateX(-tilt).rotateY(ry), x, y, z, color);
}

/** Bois de cerf cloués au-dessus d'une porte (face vers +z, tournés de `ry`) : le massacre, deux merrains, leurs andouillers */
function antlers(p: Parts, x: number, y: number, z: number, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  p.add(new THREE.BoxGeometry(0.035, 0.022, 0.02), x, y, z, 0xece2cc, ry);
  for (const e of [-1, 1]) {
    const bx = x + e * 0.02 * c, bz = z - e * 0.02 * s;
    p.add(new THREE.CylinderGeometry(0.0035, 0.005, 0.1, 3).translate(0, 0.05, 0), bx, y + 0.005, bz, 0xc8b08a, ry, false, -e * 0.75);
    for (const [t, l, k] of [[0.035, 0.035, 0.1], [0.065, 0.03, -0.25]]) {
      const tx = bx + e * Math.sin(0.75) * t * c, tz = bz - e * Math.sin(0.75) * t * s;
      p.add(new THREE.CylinderGeometry(0.0025, 0.003, l, 3).translate(0, l / 2, 0), tx, y + 0.005 + Math.cos(0.75) * t, tz, 0xd8c49e, ry, false, -e * k);
    }
  }
}

/**
 * Toit de chaume à deux pans posé en rangs : sous la paille, un pan plein ; dessus, `rows` rangs de bottes de longueurs
 * et de teintes inégales qui se chevauchent, le rang de l'égout effiloché ; le faîtage le long de x
 */
function thatchRoof(p: Parts, x: number, y: number, z: number, w: number, d: number, h: number, len: number, ov: number, straw: number, wall: number, seed: number, rows = 4) {
  p.gable(w, h, d, x, y, z, wall);
  const hd = d / 2, a = Math.atan2(h, hd), t = 0.03, sl = Math.hypot(hd, h) + ov, rl = sl / rows;
  for (const sg of [1, -1]) {
    const cy = h / 2 + (Math.cos(a) * t) / 2 - (Math.sin(a) * ov) / 2, cz = sg * (hd / 2 + (Math.sin(a) * t) / 2 + (Math.cos(a) * ov) / 2);
    p.add(new THREE.BoxGeometry(len, t, sl).rotateX(sg * a).translate(0, cy, cz), x, y, z, dark(straw, 0.8));
    for (let j = 0; j < rows; j++)
      for (let u = -len / 2, i = 0; u < len / 2 - 0.01; i++) {
        const hh = (k: number) => hash2(i, j * 7 + k + (sg > 0 ? 0 : 50), seed);
        const pw = Math.min(0.08 + hh(1) * 0.08, len / 2 - u), dep = rl * (j === 0 ? 1.1 + hh(2) * 0.35 : 1.1 + hh(2) * 0.3);
        const zl = sg * (sl / 2 - (j + 0.5) * rl - (j === 0 ? (dep - rl) / 2 : 0));
        const g = slab(pw - 0.004, 0.02, dep, F_PY | (sg > 0 ? F_PZ : F_NZ)).rotateZ((hh(5) - 0.5) * 0.08).rotateX(sg * (hh(6) - 0.5) * 0.06).translate(u + pw / 2, t / 2 + 0.01 + j * 0.013 + hh(7) * 0.005, zl);
        p.add(g.rotateX(sg * a).translate(0, cy, cz), x, y, z, dark(straw, 0.8 + hh(3) * 0.3 - (rows - 1 - j) * 0.03));
        u += pw;
      }
    // des mèches qui débordent de l'égout, plus claires ou plus sombres
    for (let i = 0; i < 7; i++) {
      const hh = (k: number) => hash2(i, k + (sg > 0 ? 0 : 50), seed + 3), ml = 0.04 + hh(1) * 0.04;
      const g = new THREE.CylinderGeometry(0, 0.007, ml, 3, 1, true).translate(0, ml / 2, 0).rotateX(sg * (Math.PI / 2 + (hh(2) - 0.5) * 0.5));
      p.add(g.translate((i / 6 - 0.5) * len * 0.9 + (hh(3) - 0.5) * 0.06, t / 2 + 0.006, sg * (sl / 2 - 0.01)).rotateX(sg * a).translate(0, cy, cz), x, y, z, dark(straw, 0.8 + hh(4) * 0.35));
    }
  }
}

/**
 * Hutte de la Préhistoire, six variantes (`v` de 0 à 5) : hutte ronde de clayonnage au chaume neuf (0) ou hutte ronde de
 * torchis au vieux chaume grisé et moussu (3), maison longue au toit de chaume en rangs (1) ou de roseaux lestés de
 * perches et de pierres (4), tipi de peaux cousues sur son armature de perches (2), hutte d'os de mammouth couverte de
 * fourrures (5). Autour : foyer, séchoirs, peaux tendues, outils, bois, poteries et le sol piétiné du campement
 */
function prehistoricHut(p: Parts, v: number) {
  const alt = v >= 3, shape = v % 3, wattle = 0xc59f72, stake = 0x7a5a3e, ochre = 0xb5553c, kaolin = 0xeee4d0;
  const ring = (n: number, r: number, y: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.3; p.sphere(0.03 + (i % 3) * 0.006, Math.cos(a) * r, y, Math.sin(a) * r, i % 2 ? C.stone : C.darkstone, 0, 0.6); } };
  if (shape === 0) {
    // hutte ronde : mur de clayonnage cerclé et ses pieux, ou de torchis ; chaume en deux couches ébouriffées et leurs
    // franges, liens de corde, toupet au faîte et perches croisées
    const straw = alt ? [0xb8a47c, 0xa9966e, 0xc2ae88] : [0xdcbc6c, 0xd0ae60, 0xe4c880], strawDark = dark(straw[0], 0.78);
    const wallC = alt ? 0xb08660 : wattle;
    ring(12, 0.34, 0.01);
    p.cyl(0.3, 0.32, 0.26, 10, 0, 0, -0.02, wallC);
    if (!alt) {
      for (const y of [0.07, 0.17]) p.add(new THREE.CylinderGeometry(0.316 - y * 0.06, 0.318 - y * 0.06, 0.03, 10, 1, true), 0, y, -0.02, dark(wattle, 0.75));
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.31; p.cyl(0.011, 0.013, 0.3, 4, Math.cos(a) * 0.318, 0, Math.sin(a) * 0.318 - 0.02, stake); }
    } else {
      // torchis : le pied plus sombre, éclaboussé de boue, une ceinture de perches liées à mi-hauteur
      p.add(new THREE.CylinderGeometry(0.322, 0.326, 0.05, 10, 1, true), 0, 0.025, -0.02, dark(wallC, 0.8));
      p.add(new THREE.CylinderGeometry(0.31, 0.312, 0.012, 10, 1, true), 0, 0.15, -0.02, C.darkwood);
    }
    // les mains peintes de la famille, de part et d'autre de la porte, et une ligne de points
    for (const [a, y, c] of [[0.42, 0.13, ochre], [0.55, 0.08, alt ? kaolin : ochre], [-0.45, 0.12, alt ? ochre : kaolin], [-0.6, 0.16, ochre]] as number[][])
      { const r = 0.323 - (y / 0.26) * 0.02; handprint(p, Math.sin(a) * r, y, Math.cos(a) * r - 0.02, a, c, 0.077); }
    for (let k = 0; k < 5; k++) { const a = 0.75 + k * 0.12; p.add(new THREE.CircleGeometry(0.006, 4).rotateY(a), Math.sin(a) * 0.308, 0.2, Math.cos(a) * 0.308 - 0.02, ochre); }
    shaggyCone(p, 0.48, 0.44, 12, 0, 0.2, -0.02, straw, 600 + v, 0.03);
    strawFringe(p, 0.47, 0.205, 0.05, 12, 0, -0.02, strawDark, 640 + v);
    shaggyCone(p, 0.31, 0.27, 9, 0, 0.42, -0.02, straw.map((c) => dark(c, 0.92)), 650 + v, 0.022);
    strawFringe(p, 0.3, 0.425, 0.035, 9, 0, -0.02, dark(strawDark, 0.95), 660 + v);
    for (const [r, y] of [[0.2, 0.52], [0.12, 0.6]]) p.add(new THREE.CylinderGeometry(r - 0.01, r, 0.014, 9, 1, true), 0, y, -0.02, 0x6a5038);
    p.cone(0.13, 0.16, 7, 0, 0.6, -0.02, strawDark);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 4), s * 0.03, 0.78, -0.02, C.darkwood, 0, false, s * 0.38);
    smoke(0, 0.8, -0.02, 1);
    // sur le toit : une fourrure qui sèche, ou (vieux chaume) des plaques de mousse et une peau lestée de deux pierres
    const lay = (a: number, rr: number, g: THREE.BufferGeometry, c: number) => onSlope(p, g, a, Math.atan2(0.44, 0.48), Math.sin(a) * rr, 0.2 + 0.44 * (1 - rr / 0.48) + 0.012, Math.cos(a) * rr - 0.02, c);
    lay(-2.3, 0.38, new THREE.CylinderGeometry(0.09, 0.09, 0.008, 6).scale(1.3, 1, 1), PELTS[v % PELTS.length]);
    if (alt) {
      for (const [a, rr, s] of [[2.2, 0.36, 0.06], [-1.2, 0.42, 0.045], [1.0, 0.4, 0.04]]) lay(a, rr, new THREE.CylinderGeometry(s, s * 1.1, 0.01, 5).scale(1.4, 1, 1), [0x6f7e44, 0x7d8a4a, 0x8a9452][Math.round(a + 3) % 3]);
      for (const e of [-1, 1]) p.sphere(0.022, Math.sin(-2.3 + e * 0.35) * 0.43, 0.22, Math.cos(-2.3 + e * 0.35) * 0.43 - 0.02, C.darkstone, 0, 0.8);
    }
    // porte : deux montants, linteau, ouverture sombre, peau roulée au-dessus ; crâne d'aurochs ou bois de cerf
    for (const s of [-1, 1]) p.cyl(0.011, 0.013, 0.23, 4, s * 0.075, 0, 0.3, C.darkwood);
    p.box(0.18, 0.025, 0.05, 0, 0.21, 0.29, C.darkwood);
    p.box(0.12, 0.2, 0.03, 0, 0, 0.3, 0x3d2c22);
    p.add(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 6).rotateZ(Math.PI / 2), 0, 0.19, 0.32, C.hide);
    if (alt) antlers(p, 0, 0.24, 0.32); else skull(p, 0, 0.27, 0.31);
    // herbes qui sèchent, séchoir à viande, foyer, panier de baies (ou pots, chez les anciens)
    for (let k = 0; k < 3; k++) p.box(0.012, 0.05, 0.012, -0.13 + k * 0.025, 0.2, 0.31, [0x7fae5a, 0x9a8a4a, 0x6f9e4e][k]);
    dryingRack(p, -0.34, -0.32, 0.7);
    hearth(p, 0.3, -0.36, 0.3);
    if (alt) pots(p, -0.42, 0.08, 3); else wickerBasket(p, -0.4, 0.1, 0xb8323a);
  } else if (shape === 1) {
    // maison longue : murs bas de clayonnage tressé, toit qui descend presque au sol (chaume en rangs, ou roseaux sombres
    // lestés de perches et de pierres), cornes de perches aux pignons
    const straw = alt ? 0xae9462 : 0xd6b466, strawDark = dark(straw, 0.78);
    p.box(0.66, 0.035, 0.44, 0, 0, -0.04, C.darkstone);
    p.box(0.62, 0.17, 0.4, 0, 0.03, -0.04, wattle);
    for (const z of [0.161, -0.241]) {
      for (let x = -0.27; x <= 0.28; x += 0.135) p.box(0.016, 0.2, 0.016, x, 0.02, z, stake);
      for (const y of [0.08, 0.15]) p.box(0.62, 0.012, 0.006, 0, y, z + (z > 0 ? 0.001 : -0.001), dark(wattle, 0.75));
    }
    thatchRoof(p, 0, 0.2, -0.04, 0.62, 0.4, 0.36, 0.78, 0.12, straw, wattle, 670 + v);
    // (le dessus de la paille, à la hauteur `f` du pan : chaque rang monte d'un cran)
    const ang = Math.atan2(0.36, 0.2), at = (f: number) => 0.2 + f * 0.36 + (0.09 + 0.013 * Math.min(3, Math.floor(f * 4))) / Math.cos(ang);
    // le faîtage : un boudin de paille (ou de mottes) lié de cinq cordes, posé sur la jonction des pans
    p.box(0.8, 0.06, 0.12, 0, 0.6, -0.04, alt ? 0x6f6a3e : strawDark);
    for (let k = 0; k < 5; k++) p.box(0.012, 0.066, 0.13, -0.32 + k * 0.16, 0.597, -0.04, 0x5a4636);
    for (const s of [-1, 1]) for (const k of [-1, 1]) p.add(new THREE.CylinderGeometry(0.01, 0.012, 0.22, 4), s * 0.37, 0.68, -0.04 + k * 0.03, C.darkwood, 0, false, 0, k * 0.5);
    if (alt) {
      // perches couchées en travers des pans, liées aux pignons, pierres pendues à leurs bouts
      for (const s of [-1, 1]) for (const f of [0.35, 0.7]) {
        const yy = at(f) + 0.008, zz = -0.04 + s * (1 - f) * 0.2;
        p.add(new THREE.CylinderGeometry(0.009, 0.01, 0.84, 4).rotateZ(Math.PI / 2), 0, yy, zz, C.darkwood);
        if (f < 0.5) for (const e of [-1, 1]) { p.box(0.004, 0.06, 0.004, e * 0.41, yy - 0.06, zz, 0x5a4636); p.sphere(0.022, e * 0.41, yy - 0.075, zz, C.darkstone, 0, 0.8); }
      }
    }
    // une peau qui sèche sur le pan avant, une fourrure clouée au pignon
    onSlope(p, new THREE.CylinderGeometry(0.08, 0.08, 0.008, 6).scale(1.4, 1, 1), 0, ang, 0.16, at(0.4) + 0.006, -0.04 + 0.6 * 0.2, PELTS[(v + 1) % PELTS.length]);
    if (!alt) onSlope(p, new THREE.CylinderGeometry(0.06, 0.07, 0.025, 6).scale(1.3, 1, 1), Math.PI, ang, -0.15, at(0.55) + 0.01, -0.04 - 0.45 * 0.2, 0x6f7a44);
    p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 6).scale(1, 1, 1.2).rotateZ(Math.PI / 2), 0.315, 0.31, -0.04, PELTS[(v + 2) % PELTS.length]);
    smoke(0.18, 0.66, -0.04, 1);
    p.box(0.13, 0.17, 0.03, 0, 0.02, 0.165, 0x3d2c22);
    for (const s of [-1, 1]) p.box(0.02, 0.2, 0.025, s * 0.075, 0.02, 0.172, C.darkwood);
    p.box(0.19, 0.025, 0.04, 0, 0.19, 0.17, C.darkwood);
    // (la porte est sous l'égout) : les bois de cerf et les mains peintes vont sur le pignon ouest
    antlers(p, -0.322, 0.34, -0.04, -Math.PI / 2);
    handprint(p, -0.312, 0.12, 0.04, -Math.PI / 2, ochre); handprint(p, -0.312, 0.1, -0.1, -Math.PI / 2, alt ? kaolin : ochre); handprint(p, -0.312, 0.13, -0.17, -Math.PI / 2, ochre);
    // séchoir à poissons, peau tendue, foyer, meule, lances contre le mur
    dryingRack(p, 0.3, 0.34, 0, true);
    hideFrame(p, -0.38, -0.38, 0.4);
    hearth(p, 0.42, -0.08, 1.2);
    quern(p, -0.42, 0.06, 0.4);
    spears(p, -0.2, 0.19, 0, 3);
  } else if (!alt) {
    // tipi : trois lés de peau cousus (la couture lacée sur le devant), bandes d'ocre, armature de perches qui dépassent en
    // gerbe, oreilles à fumée ouvertes, rabat de la porte relevé
    const R = 0.3, H = 0.62, beta = Math.atan2(R, H), cols = [C.hide, dark(C.hide, 0.9), 0xe4cbab];
    ring(10, 0.3, 0.01);
    for (let k = 0; k < 3; k++) p.add(new THREE.ConeGeometry(R, H, 3, 1, true, (k / 3) * Math.PI * 2, (Math.PI * 2) / 3), 0, 0.31, -0.02, cols[k]);
    for (const [y, r, c] of [[0.1, 0.26, ochre], [0.15, 0.24, 0x7a5a3e], [0.36, 0.13, ochre]] as [number, number, number][]) p.add(new THREE.CylinderGeometry(r - 0.012, r, 0.028, 9, 1, true), 0, y, -0.02, c);
    // les perches : du sol, contre la toile, jusqu'à la gerbe au-dessus du sommet
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI / 7) * (2 * i + 1), bx = Math.sin(a) * R * 1.05, bz = Math.cos(a) * R * 1.05, top = H + 0.16, L = Math.hypot(R * 1.05 * (top / H), top);
      const g = new THREE.CylinderGeometry(0.006, 0.008, L, 4).translate(0, L / 2, 0);
      p.add(g.rotateX(-Math.atan2(R * 1.05, H)).rotateY(a), bx, 0, bz - 0.02, i % 2 ? C.darkwood : 0x6a5040);
    }
    // la couture du devant et ses chevilles, les oreilles à fumée
    for (let k = 0; k < 5; k++) { const y = 0.24 + k * 0.06, r = R * (1 - y / H); p.add(new THREE.BoxGeometry(0.004, 0.004, 0.02).rotateX(-beta), 0, y, r - 0.02 + 0.003, 0xd8c8a8); }
    for (const e of [-1, 1]) p.add(new THREE.BoxGeometry(0.06, 0.12, 0.006).translate(0, 0.06, 0).rotateX(-beta + 0.3).rotateY(e * 0.32), e * 0.025, H - 0.13, R * 0.2 - 0.005, dark(C.hide, 0.85));
    smoke(0, 0.7, -0.02, 1);
    p.add(new THREE.BoxGeometry(0.11, 0.2, 0.01).translate(0, 0.1, 0), 0, 0, 0.255, 0x3d2c22, 0, false, 0, -0.45);
    p.add(new THREE.BoxGeometry(0.07, 0.18, 0.01).translate(0, 0.09, 0), 0.07, 0, 0.25, C.hide, -0.5, false, 0, -0.45);
    // soleils peints à l'ocre, mains, piquets qui tiennent la toile
    for (const [a, y, c] of [[0.6, 0.24, 0xd8a03a], [-0.6, 0.24, 0xd8a03a], [2.4, 0.3, 0xd8a03a], [-2.2, 0.2, 0xd8a03a], [1.6, 0.42, 0x3a2a22], [-1.4, 0.4, 0x3a2a22]]) {
      const r = R * (1 - y / H) + 0.003;
      p.add(new THREE.CircleGeometry(0.022, 6).rotateX(-beta).rotateY(a), Math.sin(a) * r, y, Math.cos(a) * r - 0.02, c);
    }
    for (const [a, y] of [[1.0, 0.27], [-1.05, 0.29]]) handprint(p, Math.sin(a) * (R * (1 - y / H) + 0.003), y, Math.cos(a) * (R * (1 - y / H) + 0.003) - 0.02, a, 0x7a2a22, beta);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; p.box(0.012, 0.03, 0.012, Math.cos(a) * 0.31, 0, Math.sin(a) * 0.31 - 0.02, C.darkwood); }
  } else {
    // hutte d'os de mammouth : un dôme de fourrures cousues, tenu par des arceaux de perches, le pied cerclé de mâchoires
    // et d'os longs empilés, deux défenses en arche devant la porte, le crâne au-dessus, le trou à fumée au sommet
    const R = 0.32, cols = [0x8a6a4a, 0x9c7a56, 0x7a5a3e];
    for (let k = 0; k < 3; k++) {
      const g = new THREE.SphereGeometry(R, 3, 4, (k / 3) * Math.PI * 2, (Math.PI * 2) / 3, 0, Math.PI / 2).scale(1, 1.15, 1);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i); if (py > R * 1.1) continue; const f = 1 + (hash2(Math.round(px * 1000), Math.round(pz * 1000), 690 + Math.round(py * 1000)) - 0.5) * 0.12; pos.setXYZ(i, px * f, py, pz * f); }
      p.add(g, 0, 0.03, -0.02, cols[k]);
    }
    p.add(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 7, 1, true), 0, 0.385, -0.02, 0x3a2a22);
    smoke(0, 0.42, -0.02, 1);
    for (const a of [0.5, 1.6, 2.7]) p.add(new THREE.TorusGeometry(R + 0.01, 0.007, 3, 7, Math.PI).scale(1, 1.15, 1), 0, 0.03, -0.02, C.darkwood, a);
    // le pied : mâchoires de mammouth tête-bêche, os longs couchés dessus
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + 0.24;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue;
      p.add(new THREE.OctahedronGeometry(0.045, 0).scale(1.3, 0.75, 0.7), Math.sin(a) * 0.335, 0.03, Math.cos(a) * 0.335 - 0.02, i % 3 ? BONE : 0xdcd0b4, a + (i % 2) * Math.PI);
      if (i % 2) p.add(new THREE.CylinderGeometry(0.012, 0.014, 0.16, 3).rotateZ(Math.PI / 2), Math.sin(a) * 0.32, 0.075, Math.cos(a) * 0.32 - 0.02, 0xe2d6bc, a + Math.PI / 2);
    }
    // l'entrée : un petit porche de peau, les deux défenses en arche, le crâne
    p.box(0.13, 0.17, 0.08, 0, 0, 0.29, cols[1]);
    p.box(0.09, 0.14, 0.02, 0, 0, 0.33, 0x3d2c22);
    for (const e of [-1, 1]) p.add(new THREE.TorusGeometry(0.13, 0.013, 4, 7, Math.PI * 0.62).rotateZ(e > 0 ? 0 : Math.PI - Math.PI * 0.62), e * -0.06, 0.02, 0.345, 0xf0e6cc);
    p.add(new THREE.IcosahedronGeometry(0.04, 0).scale(1.2, 0.9, 0.8), 0, 0.22, 0.33, 0xece2cc);
    for (const e of [-1, 1]) p.sphere(0.009, e * 0.018, 0.225, 0.36, 0x2a2018);
  }
  // la vie autour de la hutte : sol piétiné devant la porte, un habitant, os, outils, paillasse qu'on aère, coupe-vent de
  // branchages au fond
  trampled(p, 0, 0.3, 0.24, 600 + shape);
  if (shape === 0) {
    caveFolk(p, 0.36, -0.2, -2.78, v);
    flintKit(p, 0.05, 0.42, 0.2); caveSeated(p, 0.2, 0.42, -1.57, v + 1);
    pallet(p, -0.42, -0.08, Math.PI / 2);
    bonePile(p, 0.42, 0.04, 0.6);
    branchFence(p, -0.16, -0.47, 0.18, -0.47, 610);
  } else if (shape === 1) {
    caveFolk(p, 0.05, 0.36, 0.4, v);
    pallet(p, -0.3, 0.38, 0, 0x8a6a4a);
    bonePile(p, 0.42, -0.36, 2.2);
    waterSkin(p, 0.14, 0.24, 0.8);
    branchFence(p, -0.15, -0.45, 0.3, -0.45, 611);
  } else {
    caveFolk(p, 0.17, 0.4, 0.3, v);
    flintKit(p, -0.4, 0.04, Math.PI / 2);
    bonePile(p, 0.2, 0.44, 0.4, false);
    smokeRack(p, 0.04, -0.42, 0.3);
    spears(p, -0.22, 0.14, 0.6, 2);
    hideFrame(p, -0.38, -0.32, -0.5);
    dryingRack(p, 0.36, -0.3, -0.8);
    pots(p, 0.4, 0.12, 3);
  }
  // bois empilé, pot de terre, peau étendue devant
  log(p, 0.2, 0.026, 0.3, 0, 0.28, 0.5); log(p, 0.2, 0.026, 0.34, 0, 0.22, 0.5); log(p, 0.2, 0.026, 0.32, 0.046, 0.25, 0.5);
  p.cyl(0.035, 0.028, 0.06, 7, -0.28, 0, 0.3, 0xb5764f); p.cyl(0.03, 0.035, 0.015, 7, -0.28, 0.06, 0.3, 0x9c6445);
  p.add(new THREE.CircleGeometry(0.1, 7).rotateX(-Math.PI / 2).scale(1.3, 1, 0.9), -0.12, 0.005, 0.38, PELTS[v % PELTS.length]);
  // le sol du campement tout autour : terre battue, sentier vers la porte, herbes, cailloux, os, cendres
  const body = shape === 1 ? [[-0.2, -0.04, 0.27], [0.2, -0.04, 0.27]] : [[0, -0.02, 0.37]];
  campGround(p, 620 + v, [...body, [0.32, 0.25, 0.1], [-0.28, 0.3, 0.06], [-0.12, 0.38, 0.1], [0.4, -0.3, 0.12], [-0.38, -0.34, 0.12]], [0, 0.3], 0.47, 0, 8);
}

/**
 * Maison du Moyen Âge : rez-de-chaussée de pierre aux angles chaînés, étage à colombages en encorbellement, toit raide
 * bleu-vert, bleu ou de tuile ; selon la variante, une tourelle d'angle à toit pointu ou une lucarne
 */
/**
 * Maison de l'Antiquité, qui s'accole à ses voisines en rangée : domus aux murs enduits (bandeau rouge en soubassement,
 * porte cloutée entre deux pilastres, fenêtres hautes à barreaux, toit de tuiles et sa cheminée de l'âtre, amphores à la
 * porte, treille et ses raisins), taberna à étage (comptoir de marbre et ses jarres, amphores sur l'étagère, volets repliés,
 * enseigne peinte, toile tendue, balcon de bois à l'étage) ou maison blanche à la grecque (porte et volets bleus, toit en
 * terrasse et son parapet, demi-toit de tuiles, pots de fleurs, escalier extérieur) ; devant, si elle ne donne pas sur la
 * rue, une cour fermée d'un muret, son olivier ou son cyprès
 */
function antiqueHouse(p: Parts, o: ModelOpts, x0: number, x1: number, cx: number, d: number, zc: number, rw: number, rcx: number) {
  const kind = o.v % 3, w = x1 - x0, zf = zc + d / 2, side = o.v % 2 ? 1 : -1;
  const plaster = kind === 2 ? 0xf6f2ea : [0xf0e4c8, 0xe8c89a, 0xf0dcb0, 0xead2a8, 0xe2b48a, 0xf2e6cc][o.v % 6];
  const red = 0xa8443a, wood = 0x6a4a34, stoneC = 0xd8d0c0;
  const H = kind === 1 ? 0.46 : 0.3;
  // soubassement de pierre, murs enduits, corniche
  p.box(w + 0.012, 0.04, d + 0.012, cx, 0, zc, stoneC);
  p.box(w, H - 0.04, d, cx, 0.04, zc, plaster);
  for (let y = 0.1; y < H - 0.03; y += 0.07) p.box(w, 0.004, 0.006, cx, y, zf + 0.002, dark(plaster, 0.93));
  // fenêtre haute et étroite à barreaux (ou à volets de bois)
  const slit = (x: number, y: number, shut = 0) => {
    p.box(0.05, 0.07, 0.012, x, y, zf + 0.003, 0x3a2c24);
    p.box(0.06, 0.012, 0.03, x, y - 0.012, zf + 0.01, stoneC);
    if (shut) for (const s of [-1, 1]) p.box(0.03, 0.075, 0.008, x + s * 0.042, y - 0.003, zf + 0.008, shut);
    else for (const dx of [-0.012, 0.012]) p.box(0.005, 0.07, 0.006, x + dx, y, zf + 0.012, 0x2a2a2e);
  };
  if (kind === 0) {
    // domus : soubassement peint en rouge, porte cloutée entre deux pilastres, fenêtres hautes à barreaux
    p.box(w, 0.07, 0.006, cx, 0.04, zf + 0.002, red);
    const dx = cx;
    for (const s of [-1, 1]) { p.box(0.025, 0.24, 0.025, dx + s * 0.08, 0.04, zf + 0.01, 0xf4eee0); p.box(0.034, 0.02, 0.03, dx + s * 0.08, 0.28, zf + 0.01, 0xf4eee0); }
    p.box(0.2, 0.025, 0.03, dx, 0.28, zf + 0.012, 0xf4eee0);
    p.box(0.13, 0.22, 0.016, dx, 0.04, zf + 0.004, wood);
    p.box(0.004, 0.22, 0.02, dx, 0.04, zf + 0.008, dark(wood, 0.7));
    for (let k = 0; k < 6; k++) p.box(0.008, 0.008, 0.006, dx + (k % 2 ? 0.03 : -0.03), 0.08 + Math.floor(k / 2) * 0.06, zf + 0.014, C.gold);
    p.box(0.17, 0.03, 0.06, dx, 0, zf + 0.03, stoneC);
    for (const s of [-1, 1]) slit(cx + s * w * 0.32, 0.18);
    // amphores à la porte
    for (const [s, h] of [[-1, 0.07], [1, 0.06]]) { p.cyl(0.018, 0.03, h, 8, dx + s * 0.15, 0.01, zf + 0.05, C.terracotta); p.cyl(0.01, 0.016, 0.03, 6, dx + s * 0.15, 0.01 + h, zf + 0.05, C.terracotta); }
  } else if (kind === 1) {
    // taberna : grande baie de la boutique, comptoir de marbre et ses jarres, étagère d'amphores, volets repliés, enseigne
    const bx = cx - side * w * 0.12, bw = w * 0.55;
    p.box(bw, 0.2, 0.012, bx, 0.04, zf + 0.003, 0x2a221c);
    p.box(bw * 0.8, 0.09, 0.08, bx, 0.04, zf + 0.04, 0xece6da); p.box(bw * 0.82, 0.014, 0.09, bx, 0.13, zf + 0.04, 0xf8f4ec);
    for (const k of [-1, 1]) p.cyl(0.02, 0.02, 0.008, 8, bx + k * bw * 0.2, 0.14, zf + 0.04, 0x8a4a2a);
    for (let k = 0; k < 4; k++) p.cyl(0.014, 0.02, 0.05, 6, bx - bw * 0.3 + k * bw * 0.2, 0.16, zf + 0.008, [C.terracotta, 0xc8a070][k % 2]);
    for (const s of [-1, 1]) p.box(0.02, 0.2, 0.05, bx + s * (bw / 2 + 0.012), 0.04, zf + 0.02, wood);
    p.box(bw, 0.035, 0.008, bx, 0.25, zf + 0.004, red); for (let k = 0; k < 6; k++) p.box(0.02, 0.016, 0.004, bx - bw * 0.35 + k * bw * 0.14, 0.26, zf + 0.009, 0xf4eee0);
    p.add(new THREE.BoxGeometry(bw + 0.04, 0.008, 0.12), bx, 0.235, zf + 0.06, 0xe8dcc0, 0, false, 0, 0.35);
    // porte de l'escalier qui monte au logement, à côté
    p.box(0.08, 0.18, 0.014, cx + side * w * 0.33, 0.04, zf + 0.004, wood);
    // l'étage : fenêtres à volets, balcon de bois sur ses poutres
    for (const sx of [-0.22, 0.22]) slit(cx + sx * (w > 0.9 ? 1.25 : 1), 0.34, 0x7a5a3a);
    p.box(w * 0.86, 0.014, 0.08, cx, 0.29, zf + 0.04, wood);
    for (let k = 0; k <= 4; k++) p.box(0.016, 0.016, 0.08, cx - w * 0.4 + k * w * 0.2, 0.275, zf + 0.04, dark(wood, 0.8));
    p.box(w * 0.86, 0.01, 0.01, cx, 0.36, zf + 0.078, wood);
    for (let x = -w * 0.42; x <= w * 0.42 + 1e-6; x += 0.05) p.box(0.008, 0.07, 0.008, cx + x, 0.3, zf + 0.078, wood);
  } else {
    // maison blanche : porte et volets bleus, pots de géraniums ; un bougainvillier grimpe de la porte jusqu'au parapet
    const blue = [0x3a6ab8, 0x2e8aa8][o.v % 2];
    p.box(0.11, 0.2, 0.016, cx + side * w * 0.2, 0.04, zf + 0.004, blue);
    p.box(0.15, 0.03, 0.06, cx + side * w * 0.2, 0, zf + 0.03, stoneC);
    slit(cx - side * w * 0.18, 0.16, blue);
    if (w > 0.8) slit(cx + side * w * 0.42, 0.18, blue);
    for (const dx of [-0.05, 0.05]) { p.cyl(0.018, 0.013, 0.03, 6, cx - side * w * 0.18 + dx, 0.115, zf + 0.022, C.terracotta); p.sphere(0.02, cx - side * w * 0.18 + dx, 0.15, zf + 0.022, 0xd84a3e, 0, 0.8); }
    // auvent de tuiles sur deux consoles au-dessus de la porte, banc de pierre contre le mur, soubassement peint
    const doorX = cx + side * w * 0.2;
    p.add(new THREE.BoxGeometry(0.19, 0.02, 0.11), doorX, 0.27, zf + 0.05, C.terracotta, 0, false, 0, 0.45);
    for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.011, 0.011, 0.11), doorX - 0.08 + k * 0.04, 0.283, zf + 0.05, dark(C.terracotta, 0.84), 0, false, 0, 0.45);
    for (const s of [-1, 1]) p.box(0.012, 0.03, 0.06, doorX + s * 0.08, 0.235, zf + 0.03, wood);
    p.box(0.13, 0.03, 0.045, cx - side * w * 0.4, 0, zf + 0.025, stoneC);
    p.box(w, 0.035, 0.006, cx, 0.04, zf + 0.002, blue);
    const bx = cx + side * (w * 0.2 + 0.09);
    p.cyl(0.008, 0.012, 0.28, 5, bx, 0, zf + 0.014, 0x6a4a34);
    for (let k = 0; k < 7; k++) p.sphere(0.026 + (k % 3) * 0.006, bx + Math.sin(k * 2.3) * 0.035 - side * k * 0.012, 0.1 + k * 0.032, zf + 0.018, [0xd8459a, 0xe868b0, 0xc83a8a][k % 3], 0, 0.75);
  }
  if (kind === 2) {
    // toit en terrasse : parapet blanc, demi-toit de tuiles au fond, pots sur la terrasse ; escalier extérieur au bout de la rangée
    p.box(w, 0.012, d, cx, H, zc, 0xe8e2d4);
    for (const z of [zf - 0.02, zc - d / 2 + 0.02]) p.box(w, 0.05, 0.03, cx, H, z, plaster);
    for (const s of [-1, 1]) if (s < 0 ? !o.L : !o.R) p.box(0.03, 0.05, d, s < 0 ? x0 + 0.015 : x1 - 0.015, H, zc, plaster);
    tiledShed(p, rcx, H + 0.07, zc - d / 4, rw, d / 2 + 0.04, 0.32);
    for (const dx of [-0.15, 0.1]) { p.cyl(0.025, 0.018, 0.04, 6, cx + dx, H + 0.012, zf - 0.08, C.terracotta); p.sphere(0.03, cx + dx, H + 0.07, zf - 0.08, 0x5f9a4a, 0, 0.9); }
    if (!o.R) for (let k = 0; k < 6; k++) p.box(0.07, 0.03, 0.06, x1 + 0.035, k * 0.05, zf - 0.04 - k * 0.06, plaster);
    // une maison sur deux : treille sur la terrasse, poteaux, perches et feuilles de vigne
    if (o.v % 2 === 0) {
      const px = [cx - w * 0.3, cx + w * 0.3], pz = [zc + 0.02, zf - 0.05];
      for (const x of px) for (const z of pz) p.box(0.014, 0.17, 0.014, x, H + 0.012, z, wood);
      for (const x of px) p.box(0.016, 0.016, pz[1] - pz[0] + 0.04, x, H + 0.18, (pz[0] + pz[1]) / 2, wood);
      for (let k = 0; k < 5; k++) p.box(w * 0.64, 0.01, 0.012, cx, H + 0.195, pz[0] + k * (pz[1] - pz[0]) / 4, wood);
      for (let k = 0; k < 7; k++) p.sphere(0.035, cx - w * 0.27 + k * w * 0.09, H + 0.21, (pz[0] + pz[1]) / 2 + Math.sin(k * 1.9) * 0.05, k % 2 ? 0x6f9a4a : 0x5f8a3e, 0, 0.45);
    }
  } else {
    roof(p, cx, H, zc, { w, d, h: 0.14, color: C.terracotta, wall: plaster, len: rw, dx: rcx - cx, tiles: true });
    // conduit de l'âtre qui fume
    const chx = x1 - 0.1;
    p.box(0.07, 0.16, 0.07, chx, H + 0.02, zc - 0.08, plaster); p.box(0.09, 0.02, 0.09, chx, H + 0.18, zc - 0.08, C.terracotta);
    smoke(chx, H + 0.22, zc - 0.08, 0);
  }
  // l'arrière et les pignons ne sont plus des murs nus : enduit rayé, petites fenêtres hautes à appui de pierre
  const zb = zc - d / 2;
  for (let y = 0.1; y < H - 0.03; y += 0.07) p.box(w, 0.004, 0.006, cx, y, zb - 0.002, dark(plaster, 0.93));
  for (const sx of w > 0.9 ? [-0.32, 0, 0.32] : [-0.18, 0.18]) {
    p.box(0.05, 0.06, 0.012, cx + sx * w, H * 0.62, zb - 0.003, 0x3a2c24);
    p.box(0.06, 0.012, 0.03, cx + sx * w, H * 0.62 - 0.012, zb - 0.01, stoneC);
  }
  houseBack(p, o, 1, x0, x1, zb, H, stoneC, kind !== 0);
  for (const [s, x] of [[-1, x0], [1, x1]] as [number, number][]) {
    if (s < 0 ? o.L : o.R) continue;
    p.box(0.012, 0.06, 0.05, x + s * 0.003, H * 0.62, zc, 0x3a2c24);
    // chaînes d'angle blanches de la domus et de la boutique
    if (kind !== 2) for (const z of [zf - 0.012, zb + 0.012]) p.box(0.03, H - 0.04, 0.03, x - s * 0.01, 0.04, z, 0xf4eee0);
  }
  if (kind !== 2) {
    // frise peinte sous la corniche : bandeau ocre et sa grecque rouge sombre
    p.box(w, 0.026, 0.006, cx, H - 0.05, zf + 0.004, 0xd09a4a);
    for (let x = x0 + 0.03; x < x1 - 0.02; x += 0.045) p.box(0.02, 0.012, 0.004, x, H - 0.043 + (Math.round((x - x0) / 0.045) % 2) * 0.006, zf + 0.008, 0x8a3428);
  }
  if (kind === 0) {
    // le jardin de la domus, derrière : muret enduit, figuier, banc de pierre et jarre
    p.box(w - 0.04, 0.07, 0.025, cx, 0, zb - 0.17, plaster);
    for (const s of [-1, 1]) if (s < 0 ? !o.L : !o.R) p.box(0.025, 0.07, 0.17, s < 0 ? x0 + 0.03 : x1 - 0.03, 0, zb - 0.085, plaster);
    tree(p, cx - side * w * 0.22, zb - 0.09, 0.75, 0x6f9a4a);
    p.box(0.12, 0.03, 0.04, cx + side * w * 0.18, 0, zb - 0.07, stoneC);
    p.cyl(0.02, 0.03, 0.07, 8, cx + side * w * 0.34, 0, zb - 0.1, C.terracotta);
  }
  // treille sur le flanc libre de la domus : poteaux, perches, feuilles de vigne et grappes
  if (kind === 0 && !o.R && !o.F) {
    for (const z of [zf + 0.02, zf + 0.2]) p.box(0.016, 0.24, 0.016, x1 - 0.04, 0, z, wood);
    p.box(0.016, 0.016, 0.22, x1 - 0.04, 0.24, zf + 0.11, wood);
    for (let k = 0; k < 5; k++) p.sphere(0.035, x1 - 0.06 - (k % 2) * 0.05, 0.25, zf + 0.03 + k * 0.045, 0x5f9a4a, 0, 0.6);
    for (const z of [zf + 0.08, zf + 0.16]) p.sphere(0.014, x1 - 0.05, 0.215, z, 0x6a3a8a, 0, 1.4);
  }
  // cour sur l'avant quand la maison ne donne pas sur la rue : muret enduit, passage, olivier ou cyprès
  if (!o.F) {
    const gx = kind === 2 ? cx + side * w * 0.2 : cx + (kind === 1 ? side * w * 0.33 : 0);
    p.box(w, 0.006, 0.17, cx, 0, zf + 0.1, kind === 2 ? 0xe8e2d4 : 0xcdb890);
    for (const [a, b] of [[x0, gx - 0.07], [gx + 0.07, x1]] as [number, number][]) if (b - a > 0.02) p.box(b - a, 0.08, 0.03, (a + b) / 2, 0, zf + 0.18, kind === 2 ? plaster : stoneC);
    if (o.v % 2) cypress(p, cx - side * w * 0.32, zf + 0.1, 0.26);
    else tree(p, cx - side * w * 0.32, zf + 0.1, 0.8, 0x8aa86a);
  }
}

/**
 * Maison de l'âge industriel, qui s'accole à ses voisines en rangée : maison ouvrière de brique (bandeau, linteaux et appuis
 * de pierre, fenêtres à guillotine, porte à imposte et sa marche, souche de cheminée aux pots de terre sur le mur mitoyen,
 * parfois une lucarne), maison de ville en pierre blonde (chaînes d'angle, persiennes, balcon de fer forgé, toit mansardé à
 * lucarnes, corniche) ou maison à boutique (devanture peinte et sa vitrine éclairée, enseigne, store rayé, jardinières à
 * l'étage) ; devant, si elle ne donne pas sur la rue, une courette et sa grille de fonte
 */
function industrialHouse(p: Parts, o: ModelOpts, x0: number, x1: number, cx: number, d: number, zc: number, rw: number, rcx: number) {
  const kind = o.v % 3, w = x1 - x0, zf = zc + d / 2, H = 0.5;
  const stone = 0xe8dfcc, white = 0xf2efe6, iron = 0x2a2a2e;
  const brick = [0xa85e50, 0x9a5446, 0xb06a52, 0x96584a, 0xa86452, 0x9e5a4c][o.v % 6];
  const wall = kind === 1 ? [0xe2d6bc, 0xd8c8a8][o.v % 2] : brick;
  const doorC = [0x2c4a3e, 0x6a2a2a, 0x2a3a5a, 0x3a3a3e, 0x5a2a4a, 0x2c4a3e][o.v % 6];
  const side = o.v % 2 ? 1 : -1, spread = w > 0.9 ? 1.25 : 1;
  // fenêtre à guillotine : cadre blanc, vitres (allumées la nuit), traverse et meneau, appui et linteau de pierre
  const sash = (x: number, y: number, ww = 0.09, hh = 0.13, shutters = 0) => {
    p.box(ww + 0.02, hh + 0.02, 0.012, x, y - 0.01, zf + 0.002, white);
    p.box(ww, hh, 0.016, x, y, zf + 0.004, C.win, 0, true);
    p.box(ww, 0.008, 0.02, x, y + hh * 0.5, zf + 0.008, white); p.box(0.006, hh, 0.02, x, y, zf + 0.008, white);
    p.box(ww + 0.05, 0.018, 0.04, x, y - 0.028, zf + 0.012, stone);
    p.box(ww + 0.04, 0.028, 0.018, x, y + hh + 0.006, zf + 0.006, stone);
    if (kind !== 1) p.box(0.022, 0.03, 0.02, x, y + hh + 0.004, zf + 0.01, white);
    if (shutters) for (const s of [-1, 1]) { p.box(ww * 0.5, hh + 0.01, 0.008, x + s * (ww * 0.75 + 0.012), y - 0.005, zf + 0.008, shutters); for (let k = 1; k < 5; k++) p.box(ww * 0.5, 0.004, 0.012, x + s * (ww * 0.75 + 0.012), y - 0.005 + k * (hh / 5), zf + 0.01, dark(shutters, 0.8)); }
  };
  // porte à imposte : encadrement, battant, imposte vitrée, heurtoir, marche
  const door = (x: number) => {
    p.box(0.15, 0.24, 0.012, x, 0.04, zf + 0.002, kind === 1 ? stone : white);
    p.box(0.11, 0.18, 0.02, x, 0.04, zf + 0.004, doorC);
    for (const y of [0.08, 0.15]) p.box(0.08, 0.05, 0.004, x, y, zf + 0.015, dark(doorC, 0.85));
    archTop(p, x, 0.225, zf + 0.008, 0.05, C.win, true);
    p.box(0.012, 0.012, 0.01, x + 0.03, 0.13, zf + 0.018, C.gold);
    p.box(0.17, 0.04, 0.07, x, 0, zf + 0.035, 0x9a948a);
  };
  // soubassement, murs, bandeau, corniche
  p.box(w + 0.012, 0.05, d + 0.012, cx, 0, zc, 0x7a6e64);
  p.box(w, H - 0.05, d, cx, 0.05, zc, wall);
  if (kind !== 1) stones(p, cx, zf, w, 0.05, H, 0, dark(brick, 0.85), 0.38, 450 + o.v);
  else {
    for (let y = 0.1; y < H - 0.03; y += 0.06) p.box(w, 0.004, 0.006, cx, y, zf + 0.002, dark(wall, 0.9));
    if (!o.L) quoins(p, x0, zf, 0.05, H, -1, 1, 0xf2ead8);
    if (!o.R) quoins(p, x1, zf, 0.05, H, 1, 1, 0xf2ead8);
  }
  p.box(w + 0.01, 0.022, d + 0.012, cx, 0.255, zc, kind === 1 ? 0xf2ead8 : dark(brick, 0.72));
  p.box(w + 0.02, 0.03, d + 0.03, cx, H - 0.025, zc, kind === 1 ? 0xf2ead8 : stone);
  // l'arrière : fenêtres à guillotine aux deux niveaux, porte de la cour, et la vie de la cour (voir houseBack)
  const zb = zc - d / 2;
  wallWindows(p, cx - side * w * 0.2, zb - 0.002, 0.1, 0.09, Math.PI, 1, 0.08, 0.12, white);
  wallWindows(p, cx, zb - 0.002, w * 0.9, 0.31, Math.PI, w > 0.9 ? 3 : 2, 0.08, 0.13, white);
  houseBack(p, o, 3, x0, x1, zb, H, white);
  // souche de cheminée sur le mur mitoyen de droite, pots de terre cuite, fumée
  const chx = x1 - 0.07;
  const top = kind === 1 ? H + 0.36 : H + 0.34;
  p.box(0.1, top - H + 0.02, 0.15, chx, H - 0.02, zc - 0.02, kind === 1 ? 0xd8c8a8 : dark(brick, 0.9));
  p.box(0.12, 0.025, 0.17, chx, top, zc - 0.02, stone);
  for (const dz of [-0.045, 0, 0.045]) p.cyl(0.013, 0.017, 0.05, 6, chx, top + 0.025, zc - 0.02 + dz, 0xc0704a);
  smoke(chx, top + 0.09, zc - 0.02, 0);
  if (kind === 1) {
    // maison de ville : hautes fenêtres à persiennes, balcon de fer forgé, porte au milieu, toit mansardé et ses lucarnes
    const sh = [0x7a8a96, 0x5a7a5a][o.v % 2];
    for (const sx of [-0.22, 0.22]) { sash(cx + sx * spread, 0.09, 0.08, 0.14, sh); sash(cx + sx * spread, 0.3, 0.08, 0.15, sh); }
    door(cx);
    p.box(w * 0.78, 0.014, 0.06, cx, 0.285, zf + 0.03, stone);
    p.box(w * 0.78, 0.008, 0.008, cx, 0.35, zf + 0.058, iron);
    for (let x = -w * 0.38; x <= w * 0.38 + 1e-6; x += 0.035) p.box(0.005, 0.06, 0.005, cx + x, 0.29, zf + 0.058, iron);
    for (const s of [-1, 1]) p.box(0.006, 0.06, 0.06, cx + s * w * 0.39, 0.29, zf + 0.03, iron);
    for (const sg of [1, -1]) p.add(new THREE.BoxGeometry(rw, 0.21, 0.03), rcx, H + 0.09, zc + sg * (d / 2 - 0.05), C.slate, 0, false, 0, -sg * 0.32);
    p.box(rw - 0.04, 0.025, d - 0.16, rcx, H + 0.19, zc, dark(C.slate, 0.85));
    p.box(rw, 0.02, d + 0.05, rcx, H + 0.005, zc, 0xf2ead8);
    for (const s of [-1, 1]) if (s < 0 ? !o.L : !o.R) p.box(0.02, 0.2, d - 0.1, s < 0 ? x0 + 0.02 : x1 - 0.02, H, zc, C.slate);
    for (const sx of [-0.2, 0.2]) {
      const x = cx + sx * spread;
      p.box(0.08, 0.1, 0.06, x, H + 0.04, zf - 0.03, 0xf2ead8); p.box(0.05, 0.065, 0.004, x, H + 0.06, zf + 0.002, C.win, 0, true);
      p.gable(0.09, 0.04, 0.07, x, H + 0.14, zf - 0.03, C.slate);
    }
  } else {
    if (kind === 2) {
      // boutique : devanture peinte, vitrine éclairée et ses marchandises, porte vitrée, enseigne, store rayé
      const shop = [0x2c4a3e, 0x6a2a2a, 0x2a3a5a][o.v % 3], gold = C.gold;
      p.box(w * 0.92, 0.22, 0.03, cx, 0.03, zf + 0.012, shop);
      p.box(w * 0.55, 0.13, 0.012, cx - side * w * 0.12, 0.07, zf + 0.03, C.win, 0, true);
      for (let k = 0; k < 4; k++) p.box(0.03, 0.025, 0.02, cx - side * w * 0.12 - w * 0.2 + k * w * 0.13, 0.075, zf + 0.022, [0xd84a3e, 0xf2c23a, 0x3c7fd8, 0x4fa860][(k + o.v) % 4]);
      p.box(0.09, 0.17, 0.012, cx + side * w * 0.3, 0.035, zf + 0.03, dark(shop, 0.8)); p.box(0.06, 0.09, 0.004, cx + side * w * 0.3, 0.1, zf + 0.037, C.win, 0, true);
      p.box(w * 0.8, 0.05, 0.014, cx, 0.2, zf + 0.03, dark(shop, 0.75));
      for (let k = 0; k < 7; k++) p.box(0.022, 0.026, 0.004, cx - 0.1 + k * 0.033, 0.212, zf + 0.039, gold);
      const awn = [0xd84a3e, 0x3a6ab8, 0x4fa860][(o.v + 1) % 3];
      for (let k = 0; k < 8; k++) p.add(new THREE.BoxGeometry((w * 0.86) / 8 + 0.002, 0.008, 0.13), cx - w * 0.43 + (k + 0.5) * (w * 0.86) / 8, 0.17, zf + 0.09, k % 2 ? white : awn, 0, false, 0, 0.5);
      for (const sx of [-0.22, 0.22]) {
        const x = cx + sx * spread;
        sash(x, 0.3);
        p.box(0.11, 0.025, 0.035, x, 0.272, zf + 0.03, 0x6a4a34);
        for (let k = 0; k < 3; k++) p.sphere(0.014, x - 0.035 + k * 0.035, 0.302, zf + 0.03, [0xd84a3e, 0xf2a6c8, 0xf2d24a][k], 0, 0.9);
      }
    } else {
      // maison ouvrière : la porte d'un côté, une fenêtre de l'autre, deux à l'étage
      door(cx + side * w * 0.27);
      sash(cx - side * w * 0.16, 0.09, 0.11, 0.13);
      for (const sx of [-0.22, 0.22]) sash(cx + sx * spread, 0.31);
      p.box(0.03, 0.04, 0.006, cx + side * w * 0.27 + side * 0.1, 0.17, zf + 0.004, 0x2a5aa8);
    }
    roof(p, cx, H, zc, { w, d, h: 0.24, color: C.slate, wall, len: rw, dx: rcx - cx, courses: true });
    // une lucarne à fronton sur une maison sur deux
    if (o.v % 2 === 0) {
      const lx = cx - side * w * 0.05, lz = zf - 0.08, ly = H;
      p.box(0.1, 0.14, 0.1, lx, ly, lz, wall); p.box(0.06, 0.07, 0.004, lx, ly + 0.05, lz + 0.052, C.win, 0, true);
      p.box(0.07, 0.012, 0.02, lx, ly + 0.038, lz + 0.056, stone);
      p.gable(0.1, 0.05, 0.12, lx, ly + 0.14, lz + 0.01, C.slate);
    }
  }
  // courette sur l'avant, quand la maison ne donne pas sur la rue : dalles, grille de fonte et son portillon, pot de fleurs
  if (!o.F) {
    p.box(w, 0.008, 0.16, cx, 0, zf + 0.1, 0xb8b0a0);
    for (let x = x0 + 0.02; x <= x1 - 0.02 + 1e-6; x += 0.05) { if (Math.abs(x - (cx + side * w * 0.27)) < 0.07) continue; p.box(0.006, 0.09, 0.006, x, 0, zf + 0.18, iron); p.cone(0.006, 0.014, 4, x, 0.09, zf + 0.18, iron); }
    p.box(w, 0.008, 0.008, cx, 0.07, zf + 0.18, iron);
    p.cyl(0.022, 0.016, 0.03, 6, cx - side * w * 0.3, 0.008, zf + 0.09, C.terracotta); p.sphere(0.024, cx - side * w * 0.3, 0.045, zf + 0.09, 0xd84a3e, 0, 0.8);
  }
}

/**
 * Maison du Moyen Âge, à la manière de l'hôtel-Dieu, accolée à ses voisines en bloc d'un seul toit : rez-de-chaussée de
 * moellons et chaînes d'angle, plancher dont les solives dépassent sous l'étage en encorbellement, pans de bois (croix de
 * Saint-André, petites croix sous les fenêtres), fenêtres à croisée et volets, pignons à colombages et poinçon, toit à rangs
 * d'ardoises et son épi, lucarne, cheminée de pierre. Trois façons : maison bourgeoise (porte cintrée dans la pierre, banc
 * sous la fenêtre, pot de fleurs, jardinières à l'étage, tourelle d'angle sur son cul-de-lampe au bout du bloc), échoppe sur la
 * rue (volet du bas rabattu en étal, chargé de pains ou d'étoffes, volet du haut relevé en auvent, enseigne pendue à sa
 * potence) ou maison d'artisan (bûches rangées sous l'encorbellement, billot et sa hache, tonneau et seau à la porte, lucarne
 * du grenier et sa poulie) ; devant, si elle ne donne pas sur la rue, un jardinet clos
 */
function medievalHouse(p: Parts, o: ModelOpts, x0: number, x1: number, cx: number, d: number, zc: number, rw: number, rcx: number) {
  const w = x1 - x0, kind = o.v % 3, side = o.v % 2 ? 1 : -1, shop = kind === 1 && o.F;
  const stone = [0xd3cbbd, 0xc6beb0][o.v % 2], wall = [0xf4ead8, 0xf1e4cc, 0xf6efe2][o.v % 3];
  // un bloc de maisons accolées garde un seul toit, d'une seule couleur (pas de bandes bleu, vert, rouge d'une maison à l'autre)
  const rc = [0x5f9a94, 0x6f86c4, 0x5f8f7a, 0xb06a52][(o.row ?? o.v) % 4], beam = C.darkwood, shutter = SHUTTERS[o.v % 4];
  const g0 = 0.25, h = 0.54, jet = 0.04, iron = 0x3a3a3e, lintel = dark(stone, 0.8);
  // nu du rez-de-chaussée sur la rue (zw), devant de ses portes et fenêtres (zf0), nu de l'étage en encorbellement (zu)
  const zw = zc + d / 2, zf0 = zw + 0.006, zu = zw + jet, zb = zc - d / 2;
  const free = (s: number) => (s < 0 ? !o.L : !o.R);
  // fenêtre à croisée : cadre de bois, vitres (allumées la nuit), meneau et traverse, appui ; volets ouverts ; `f` : -1 sur l'arrière
  const win = (x: number, y: number, z: number, ww: number, hh: number, sh = false, f = 1) => {
    p.box(ww + 0.024, hh + 0.024, 0.012, x, y - 0.012, z - f * 0.004, beam);
    p.box(ww, hh, 0.016, x, y, z, C.win, 0, true);
    p.box(0.008, hh, 0.006, x, y, z + f * 0.01, beam); p.box(ww, 0.008, 0.006, x, y + hh * 0.6, z + f * 0.01, beam);
    p.box(ww + 0.036, 0.014, 0.03, x, y - 0.02, z + f * 0.006, y < g0 ? lintel : beam);
    if (sh) for (const s of [-1, 1]) p.box(ww * 0.5, hh + 0.01, 0.008, x + s * (ww * 0.75 + 0.014), y - 0.005, z + f * 0.006, shutter);
  };
  // porte de planches cloutée sous son linteau de pierre, et sa marche
  const door = (x: number) => {
    p.box(0.16, 0.175, 0.012, x, 0.04, zf0 - 0.004, lintel);
    p.box(0.12, 0.165, 0.016, x, 0.04, zf0, C.door);
    for (const dx of [-0.03, 0.03]) p.box(0.004, 0.165, 0.018, x + dx, 0.04, zf0, dark(C.door, 0.8));
    p.box(0.014, 0.014, 0.012, x - side * 0.035, 0.11, zf0 + 0.012, iron);
    p.box(0.18, 0.025, 0.07, x, 0, zf0 + 0.035, C.stone);
  };

  // socle, rez-de-chaussée de moellons ; aux bouts du bloc, moellons du pignon et chaîne d'angle sur la rue
  p.box(w + 0.03, 0.04, d + 0.03, cx, 0, zc, C.darkstone);
  p.box(w, g0 - 0.04, d, cx, 0.04, zc, stone);
  stones(p, cx, zw, w, 0.04, g0 - 0.02, 0, stone, 0.55, 600 + o.v);
  for (const s of [-1, 1]) {
    if (!free(s)) continue;
    const x = s < 0 ? x0 : x1;
    stones(p, x, zc, d, 0.04, g0 - 0.02, (s * Math.PI) / 2, stone, 0.3, 610 + o.v + s);
    quoins(p, x, zw, 0.04, g0 - 0.02, s, 1);
  }
  // plancher de l'étage : sa sablière tout autour, les abouts des solives qui portent l'encorbellement sur la rue
  p.box(w + 0.012, 0.024, d + 2 * jet + 0.012, cx, g0 - 0.012, zc, beam);
  for (let x = x0 + 0.04; x < x1 - 0.02; x += 0.075) p.box(0.018, 0.02, jet, x, g0 - 0.032, zw + jet / 2, dark(beam, 0.88));

  // étage en encorbellement : enduit clair entre les pans de bois, une travée sur deux percée d'une fenêtre à volets (une
  // petite croix sous son appui), les autres en croix de Saint-André
  p.box(w, h - g0, d + 2 * jet, cx, g0, zc, wall);
  const n = w > 0.95 ? 7 : 5, bay = w / n, opening = (i: number) => Math.min(i, n - 1 - i) % 2 === 1;
  timbers(p, cx, zu + 0.004, w, g0, h, 0, n, (i) => !opening(i), beam);
  const ups: number[] = [];
  for (let i = 0; i < n; i++) if (opening(i)) ups.push(x0 + (i + 0.5) * bay);
  const bw = bay - 0.03, bh = 0.056, ba = Math.atan2(bh, bw), bl = Math.hypot(bw, bh) * 0.92;
  for (const x of ups) {
    win(x, 0.35, zu + 0.008, 0.08, 0.1, true);
    for (const sg of [1, -1]) p.add(new THREE.BoxGeometry(bl, 0.012, 0.01), x, g0 + 0.022 + bh / 2, zu + 0.004, beam, 0, false, sg * ba);
  }
  // l'arrière, plus simple : trois travées de pans de bois, une fenêtre au milieu, une autre en bas
  timbers(p, cx, zb - jet - 0.004, w, g0, h, Math.PI, 3, (i) => i !== 1, beam);
  win(cx, 0.35, zb - jet - 0.008, 0.08, 0.09, false, -1);
  win(cx - side * w * 0.25, 0.1, zb - 0.006, 0.07, 0.08, false, -1);
  houseBack(p, o, 2, x0, x1, zb, g0, lintel);
  // pignons aux bouts du bloc : pans de bois et petite fenêtre, poinçon et contrefiches sous le faîte, épi de faîtage
  for (const s of [-1, 1]) {
    if (!free(s)) continue;
    const x = (s < 0 ? x0 : x1) + s * 0.004;
    timbers(p, x, zc, d + 2 * jet, g0, h, (s * Math.PI) / 2, 3, (i) => i !== 1, beam);
    p.box(0.012, 0.114, 0.094, x + s * 0.002, 0.338, zc, beam);
    p.box(0.012, 0.09, 0.07, x + s * 0.006, 0.35, zc, C.win, 0, true);
    p.box(0.03, 0.014, 0.1, x + s * 0.01, 0.33, zc, beam);
    p.box(0.012, 0.4, 0.022, x, h, zc, beam);
    for (const sg of [-1, 1]) p.add(new THREE.BoxGeometry(0.012, 0.27, 0.018), x, h + 0.11, zc + sg * 0.09, beam, 0, false, 0, -sg * 0.69);
    p.cone(0.012, 0.07, 4, rcx + (s * rw) / 2 - s * 0.012, h + 0.45, zc, iron);
  }
  roof(p, cx, h, zc, { w, d: d + 2 * jet, h: 0.42, color: rc, wall, len: rw, dx: rcx - cx, ov: 0.09, rows: true });

  // lucarne à fleur de façade sous son petit toit : fenêtre à croisée, ou porte du grenier, sa poutre de levage et son sac
  const dormer = (x: number, hoist: boolean) => {
    const dz = zu - 0.08;
    p.box(0.13, 0.18, 0.16, x, h + 0.02, dz, wall);
    for (const s of [-1, 1]) p.box(0.018, 0.18, 0.012, x + s * 0.056, h + 0.02, zu + 0.004, beam);
    if (hoist) {
      p.box(0.08, 0.11, 0.012, x, h + 0.07, zu + 0.004, C.door);
      p.box(0.016, 0.016, 0.13, x, h + 0.175, zu + 0.05, beam);
      p.box(0.003, 0.15, 0.003, x, h + 0.028, zu + 0.105, 0x8a7a5a);
      p.sphere(0.024, x, h + 0.02, zu + 0.105, 0xc8b48a, 0, 1.3);
    } else win(x, h + 0.09, zu + 0.008, 0.06, 0.07);
    roof(p, x, h + 0.2, dz, { w: 0.16, d: 0.13, h: 0.08, color: rc, wall, ry: Math.PI / 2, len: 0.2, ov: 0.025 });
  };
  // tourelle d'angle sur son cul-de-lampe (au bout du bloc), ou lucarne
  const corner = kind === 0 ? (!o.R ? x1 - 0.02 : !o.L ? x0 + 0.02 : null) : null;
  if (corner !== null) {
    const tz = zw + jet - 0.04;
    p.cyl(0.07, 0.012, 0.09, 8, corner, g0 - 0.15, tz, stone);
    p.cyl(0.085, 0.07, h - g0 + 0.16, 8, corner, g0 - 0.06, tz, wall);
    p.add(new THREE.CylinderGeometry(0.088, 0.088, 0.025, 8, 1, true), corner, g0 + 0.02, tz, beam);
    p.add(new THREE.CylinderGeometry(0.088, 0.088, 0.025, 8, 1, true), corner, h + 0.06, tz, beam);
    p.box(0.05, 0.07, 0.02, corner, h - 0.06, tz + 0.08, C.win, 0, true);
    p.cone(0.115, 0.34, 8, corner, h + 0.1, tz, rc);
    p.sphere(0.018, corner, h + 0.45, tz, C.gold);
  } else dormer(cx, kind === 2);
  // cheminée de pierre : bandeau, chaperon, deux mitrons de terre cuite
  if (o.v % 2 === 0) {
    const chx = rcx + rw * 0.28, chz = zc - 0.12, top = h + 0.52;
    p.box(0.1, top - h + 0.1, 0.1, chx, h - 0.1, chz, stone);
    p.box(0.116, 0.02, 0.116, chx, top - 0.09, chz, dark(stone, 0.86));
    p.box(0.12, 0.03, 0.12, chx, top, chz, C.darkstone);
    for (const dx of [-0.024, 0.024]) p.cyl(0.013, 0.017, 0.045, 6, chx + dx, top + 0.03, chz, 0xb4685c);
    smoke(chx, top + 0.09, chz, 0);
  }

  if (shop) {
    // échoppe : la baie de la boutique sous son linteau, le volet du bas rabattu en étal sur deux consoles, chargé de pains ou
    // d'étoffes, celui du haut relevé en auvent ; la porte du logis à côté ; l'enseigne pendue à sa potence, au coin de l'étage
    const bx = cx - side * w * 0.14, sw = Math.min(0.3, w * 0.4);
    door(cx + side * w * 0.3);
    p.box(sw, 0.12, 0.012, bx, 0.055, zf0 - 0.002, 0x2a221c);
    p.box(sw + 0.04, 0.022, 0.016, bx, 0.175, zf0, beam);
    for (const s of [-1, 1]) p.box(0.02, 0.135, 0.016, bx + s * (sw / 2 + 0.01), 0.04, zf0, beam);
    p.box(sw, 0.014, 0.08, bx, 0.055, zw + 0.046, C.wood);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.012, 0.012, 0.065), bx + s * sw * 0.4, 0.035, zw + 0.03, beam, 0, false, 0, -0.64);
    for (let k = 0; k < 4; k++) {
      const x = bx - sw * 0.36 + k * sw * 0.24;
      if (o.v % 2) p.sphere(0.022, x, 0.078, zw + 0.046, [0xd8a050, 0xc88a3e][k % 2], 0, 0.6);
      else p.add(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6).rotateX(Math.PI / 2), x, 0.083, zw + 0.046, [0xa83a3a, 0x3a5a9a, 0x5a8a4a, 0xd8b860][k]);
    }
    p.add(new THREE.BoxGeometry(sw + 0.01, 0.01, 0.09), bx, 0.2, zw + 0.045, dark(C.wood, 0.9), 0, false, 0, -0.3);
    const sx = cx - side * (w / 2 - 0.045);
    p.box(0.008, 0.008, 0.15, sx, 0.36, zu + 0.075, iron);
    p.add(new THREE.BoxGeometry(0.006, 0.006, 0.11), sx, 0.33, zu + 0.05, iron, 0, false, 0, -0.5);
    for (const dz of [0.06, 0.12]) p.box(0.004, 0.02, 0.004, sx, 0.34, zu + dz, iron);
    p.box(0.01, 0.08, 0.09, sx, 0.26, zu + 0.09, [0x8a2a2a, 0x2a4a7a][o.v % 2]);
    if (o.v % 2) p.sphere(0.022, sx, 0.3, zu + 0.09, C.gold, 0, 0.6);
    else for (const sg of [-1, 1]) p.add(new THREE.BoxGeometry(0.016, 0.05, 0.008), sx, 0.3, zu + 0.09, C.gold, 0, false, 0, sg * 0.5);
  } else if (kind === 2) {
    // maison d'artisan : la porte d'un côté, une fenêtre ; bûches rangées sous l'encorbellement, billot et sa hache, tonneau
    // et seau à la porte
    const dx = cx + side * w * 0.22, lx = cx - side * (w / 2 - 0.07);
    door(dx);
    win(cx - side * w * 0.06, 0.1, zf0, 0.08, 0.09);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < (r === 2 ? 2 : 3); i++)
        p.add(new THREE.CylinderGeometry(0.017, 0.017, 0.07, 6).rotateX(Math.PI / 2), lx + (i - (r === 2 ? 0.5 : 1)) * 0.036, 0.017 + r * 0.03, zw + 0.05, dark(0xb08968, 0.8 + ((r + i) % 3) * 0.1));
    // (le billot sur la rue seulement : le jardinet a ses massifs)
    const kx = lx + side * 0.1;
    if (o.F) {
      p.cyl(0.03, 0.034, 0.045, 7, kx, 0, zw + 0.13, C.wood); p.cyl(0.028, 0.028, 0.004, 7, kx, 0.045, zw + 0.13, 0xd8b88a);
      p.add(new THREE.BoxGeometry(0.008, 0.008, 0.07), kx + 0.01, 0.07, zw + 0.12, beam, 0, false, 0, 0.7);
      p.box(0.006, 0.025, 0.02, kx + 0.01, 0.045, zw + 0.145, C.metal);
    }
    const tx = dx + side * 0.13;
    p.cyl(0.032, 0.032, 0.085, 8, tx, 0, zw + 0.05, 0x9a6a44);
    for (const y of [0.018, 0.062]) p.cyl(0.034, 0.034, 0.006, 8, tx, y, zw + 0.05, beam);
    p.cyl(0.018, 0.014, 0.03, 6, tx, 0, zw + 0.11, 0x8a7a68);
  } else {
    // maison bourgeoise : porte cintrée dans son encadrement de pierre, fenêtres à croisée de part et d'autre, banc sous l'une,
    // pot de fleurs à la porte ; jardinières fleuries sous les fenêtres de l'étage
    p.box(0.15, 0.11, 0.012, cx, 0.04, zf0 - 0.004, lintel); archTop(p, cx, 0.15, zf0 - 0.004, 0.07, lintel);
    p.box(0.11, 0.11, 0.016, cx, 0.04, zf0, C.door); archTop(p, cx, 0.15, zf0, 0.055, C.door);
    for (const dx of [-0.028, 0.028]) p.box(0.004, 0.15, 0.018, cx + dx, 0.04, zf0, dark(C.door, 0.8));
    p.box(0.014, 0.014, 0.012, cx + side * 0.03, 0.11, zf0 + 0.012, iron);
    p.box(0.18, 0.025, 0.07, cx, 0, zf0 + 0.035, C.stone);
    const k = w > 0.9 ? 1.2 : 1;
    for (const sx of [-0.22, 0.22]) { const x = cx + sx * k; if (x - 0.08 > x0 && x + 0.08 < x1) win(x, 0.1, zf0, 0.08, 0.09); }
    const bx = cx + side * 0.22 * k;
    if (bx - 0.08 > x0 && bx + 0.08 < x1) {
      p.box(0.13, 0.012, 0.04, bx, 0.055, zw + 0.036, C.wood);
      for (const s of [-1, 1]) p.box(0.012, 0.055, 0.03, bx + s * 0.05, 0, zw + 0.036, beam);
    }
    p.cyl(0.02, 0.015, 0.035, 6, cx - side * 0.115, 0, zw + 0.04, C.terracotta); p.sphere(0.026, cx - side * 0.115, 0.05, zw + 0.04, 0x5f9a4a, 0, 0.9);
    if (kind === 0) for (const x of ups) {
      p.box(0.1, 0.028, 0.035, x, 0.296, zu + 0.028, C.wood);
      for (let j = 0; j < 3; j++) p.sphere(0.017, x - 0.032 + j * 0.032, 0.33, zu + 0.028, [0xd84a5a, 0xf2d24a, 0xf2a6c8, 0x5f9a4a][(j + o.v) % 4], 0, 0.8);
    }
  }
  // jardinet clôturé quand la maison ne donne pas sur une route
  if (!o.F) {
    for (let i = 0; i < 5; i++) p.box(0.03, 0.1, 0.03, -0.4 + i * 0.2, 0, 0.46, C.wood);
    p.box(0.84, 0.025, 0.02, 0, 0.06, 0.46, C.wood);
    p.sphere(0.045, -0.2, 0.03, 0.37, C.pink, 0, 0.8);
    p.sphere(0.05, 0.36, 0.03, 0.33, C.darkgreen, 0, 0.8);
  }
}

/** Botte de foin ronde couchée */
function bale(p: Parts, x: number, z: number, ry = 0) {
  p.add(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 9).rotateX(Math.PI / 2), x, 0.075, z, C.gold, ry);
}
/** Meule de foin */
function stack(p: Parts, x: number, z: number, s = 1) {
  p.cyl(0.11 * s, 0.15 * s, 0.14 * s, 7, x, 0, z, C.thatch);
  p.cone(0.12 * s, 0.16 * s, 7, x, 0.14 * s, z, C.gold);
}
/** Clôture de piquets entre deux points */
function fence(p: Parts, x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 0.16));
  for (let i = 0; i <= n; i++) p.box(0.022, 0.12, 0.022, x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n, C.wood);
  const ry = -Math.atan2(z1 - z0, x1 - x0);
  for (const y of [0.04, 0.09]) p.box(len, 0.018, 0.012, (x0 + x1) / 2, y, (z0 + z1) / 2, C.wood, ry);
}
/** Enclos (2 × 2) : un pré clôturé, porte devant, abri au fond à gauche, auge et foin ; les bêtes vivent à part (PenView) */
function pen(p: Parts, age: number) {
  const R = 0.88, grass = age === 0 ? 0x9cb86a : 0x8cbf6c, mud = dark(C.dirt, 0.78);
  sink(0.012);
  // pré : touffes plus vertes ou jaunies, sentier piétiné de la porte à l'abri, boue et flaque autour de l'auge
  for (const [x, z, r, k] of [[0.3, -0.12, 0.24, 1.1], [-0.38, 0.32, 0.2, 0.9], [0.6, 0.2, 0.16, 1.06], [-0.1, -0.3, 0.14, 0.94], [0.1, 0.5, 0.12, 1.12], [-0.6, -0.05, 0.13, 0.88], [0.66, -0.2, 0.1, 0.92], [-0.3, 0.7, 0.1, 1.08]] as number[][])
    p.cyl(r, r * 0.92, 0.004, 9, x, 0.012, z, dark(grass, k));
  p.box(0.26, 0.005, 1.05, -0.2, 0.012, 0.3, dark(C.dirt, 0.9), 0.32);
  p.cyl(0.22, 0.2, 0.005, 10, 0.45, 0.012, 0.52, mud);
  p.cyl(0.07, 0.065, 0.004, 8, 0.22, 0.017, 0.62, 0x6fa8c0);
  // herbes folles et fleurs
  // (à la Préhistoire, le sol du campement : boue piétinée, herbes, cailloux, os, plus légers)
  if (age === 0) {
    const busy = [[-0.5, -0.56, 0.3], [0.45, 0.56, 0.2], [-0.15, -0.5, 0.15], [0.55, -0.5, 0.15], [0, 0.62, 0.08], [-0.62, 0.12, 0.08]];
    campGround(p, 630, busy, [0, 0.2], 0.8, 0.012);
  }
  for (let i = 0; i < (age === 0 ? 0 : 40); i++) {
    const x = Math.sin(i * 2.39) * 0.74, z = Math.cos(i * 1.71 + i * 0.13) * 0.74;
    if (x < -0.1 && z < -0.25) continue;
    if (i % 5 === 0) p.sphere(0.014, x, 0.03, z, [0xf2e27a, 0xffffff, 0xd88ab8][i % 3]);
    else p.cone(0.016, 0.06, 4, x, 0.012, z, dark(grass, 0.78));
  }
  // cailloux, seau
  for (const [x, z, r] of [[0.68, -0.68, 0.03], [0.74, -0.6, 0.022], [-0.72, 0.68, 0.026]]) p.sphere(r, x, 0.015, z, C.stone, 0, 0.6);
  p.cyl(0.035, 0.028, 0.06, 7, 0.24, 0.012, 0.48, age >= 3 ? C.metal : C.darkwood);
  // clôture : branchages, piquets, pierre sèche au Moyen Âge, barrières blanches ensuite
  const wall = age === 2, post = age >= 3 ? C.white : age === 0 ? C.darkwood : C.wood;
  const side = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0);
    if (wall) { p.box(len, 0.09, 0.07, (x0 + x1) / 2, 0, (z0 + z1) / 2, C.darkstone, ry); p.box(len, 0.03, 0.08, (x0 + x1) / 2, 0.09, (z0 + z1) / 2, C.stone, ry); return; }
    if (age === 0) { branchFence(p, x0, z0, x1, z1, 680 + Math.round((x0 + z1) * 10), 0.17); return; }
    const n = Math.max(1, Math.round(len / 0.2));
    for (let i = 0; i <= n; i++) p.box(0.026, age === 0 ? 0.15 : 0.13, 0.026, x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n, post);
    for (const y of age === 0 ? [0.05, 0.1, 0.13] : [0.05, 0.1]) p.box(len, 0.018, 0.014, (x0 + x1) / 2, y, (z0 + z1) / 2, post, ry + (age === 0 ? (y - 0.09) * 0.4 : 0));
  };
  side(-R, -R, R, -R); side(R, -R, R, R); side(-R, -R, -R, R);
  side(-R, R, -0.24, R); side(0.24, R, R, R);
  // portail : deux battants ouverts vers l'extérieur ; dès l'Antiquité, un linteau et une lanterne qui luit la nuit
  for (const s of [-1, 1]) {
    p.box(0.035, age === 0 ? 0.2 : 0.24, 0.035, s * 0.25, 0, R, wall ? C.darkstone : post);
    p.box(0.014, 0.1, 0.13, s * 0.27, 0.025, R + 0.07, wall ? C.wood : post, s * 0.35);
    p.box(0.014, 0.018, 0.13, s * 0.27, 0.06, R + 0.07, wall ? C.darkwood : post, s * 0.35, false, s * 0.6);
  }
  if (age >= 1) {
    p.box(0.56, 0.03, 0.045, 0, 0.24, R, wall ? C.darkstone : post);
    p.box(0.012, 0.05, 0.012, 0.25, 0.19, R + 0.035, C.darkwood);
    p.box(0.035, 0.045, 0.035, 0.25, 0.15, R + 0.035, C.flame, 0, true);
  }
  // abri : appentis de branchages, cabane de bois, écurie à colombages, grange ouverte
  const sx = -0.5, sz = -0.56;
  if (age === 2 && attach(['f_stable'], 0, 0.64, sx, sz - 0.04)) { /* écurie importée */ }
  else if (age >= 3 && attach(['f_barn'], 0, 0.62, sx, sz - 0.02)) { /* grange importée */ }
  else if (age === 0) {
    // appentis de perches fourchues couvert de branchages et de peaux, paroi de clayonnage au fond, litière de fougères ;
    // devant, le berger appuyé sur son bâton, le sol boueux piétiné par les bêtes, os et outre
    for (const [x, z] of [[-0.2, 0.15], [0.2, 0.15], [-0.2, -0.15], [0.2, -0.15]]) { pole(p, 0.014, z > 0 ? 0.27 : 0.37, sx + x, sz + z, C.darkwood); p.add(new THREE.BoxGeometry(0.006, 0.05, 0.006), sx + x + 0.01, z > 0 ? 0.27 : 0.37, sz + z, C.darkwood, 0, false, 0.4); }
    const tilt = Math.atan2(0.1, 0.3);
    p.add(new THREE.BoxGeometry(0.5, 0.025, 0.44), sx, 0.315, sz, 0x6f8a4a, 0, false, 0, tilt);
    for (let k = 0; k < 5; k++) p.add(new THREE.CylinderGeometry(0.008, 0.008, 0.48, 4).rotateZ(Math.PI / 2), sx, 0.338 + (k - 2) * 0.028, sz - (k - 2) * 0.085, k % 2 ? C.darkwood : 0x8a6a48, 0, false, 0, tilt);
    for (const [x, z, w] of [[-0.08, -0.06, 0.2], [0.1, 0.06, 0.16]]) p.add(new THREE.BoxGeometry(w, 0.008, 0.16), sx + x, 0.345 - z * 0.33, sz + z, x < 0 ? C.hide : 0xa07a52, 0.1, false, 0, tilt);
    for (let k = 0; k < 6; k++) p.box(0.014, 0.3, 0.012, sx - 0.18 + k * 0.07, 0, sz - 0.17, k % 2 ? 0x8a6a48 : C.darkwood);
    for (const y of [0.08, 0.17, 0.26]) p.box(0.42, 0.012, 0.016, sx, y, sz - 0.17, 0x9a7a52);
    p.box(0.36, 0.02, 0.24, sx, 0, sz, 0xb8a060);
    caveFolk(p, 0.0, 0.62, Math.PI + 0.4, 1);
    pole(p, 0.006, 0.26, 0.05, 0.6, C.wood, 0, -0.12);
    trampled(p, 0.0, 0.66, 0.24, 681, 0.012); trampled(p, 0.3, 0.3, 0.26, 682, 0.012);
    bonePile(p, -0.62, 0.12, 1.2, false);
    waterSkin(p, -0.66, -0.2, 0.6);
  } else if (age === 1 && attach(['f_hut'], 0, 0.54, sx, sz - 0.02, Math.PI / 2)) {
    // toit de chaume et son faîtage de paille ; dessous la meule et les sacs de grain
    recolorTop(0.16, C.thatch);
    p.box(0.5, 0.03, 0.05, sx, 0.345, sz - 0.02, dark(C.thatch, 0.82));
    stack(p, sx - 0.1, sz - 0.04, 0.55);
    for (const [x, z] of [[0.14, -0.06], [0.2, 0.02], [0.17, -0.01]]) p.sphere(0.035, sx + x, 0.035, sz + z, 0xd9c4a0, 0, 1.15);
    // devant : la mangeoire pleine de grain, le tas de bûches, la fourche contre le poteau, la lanterne sur son piquet
    p.box(0.26, 0.06, 0.08, sx + 0.1, 0, sz + 0.25, C.darkwood); p.box(0.22, 0.012, 0.06, sx + 0.1, 0.05, sz + 0.25, C.gold);
    for (let k = 0; k < 5; k++) log(p, 0.18, 0.022, sx - 0.17 + (k > 2 ? 0.0 : 0), k > 2 ? 0.038 : 0, sz + 0.23 + (k > 2 ? (k - 3) * 0.045 + 0.022 : k * 0.045));
    p.box(0.012, 0.3, 0.012, sx + 0.34, 0, sz + 0.12, C.wood, 0, false, 0.25);
    p.box(0.012, 0.008, 0.05, sx + 0.266, 0.29, sz + 0.12, C.metal);
    for (const d of [-0.02, 0, 0.02]) p.box(0.006, 0.05, 0.006, sx + 0.266, 0.29, sz + 0.12 + d, C.metal);
    p.box(0.016, 0.28, 0.016, sx + 0.3, 0, sz + 0.27, C.darkwood);
    p.box(0.03, 0.04, 0.03, sx + 0.3, 0.28, sz + 0.27, C.flame, 0, true);
    p.pyramid(0.045, 0.03, 0.045, sx + 0.3, 0.32, sz + 0.27, C.metal);
  } else if (age <= 2) {
    const wallC = age === 1 ? C.wood : C.stone;
    p.box(0.52, 0.26, 0.36, sx, 0, sz, wallC);
    roof(p, sx, 0.26, sz, { w: 0.52, d: 0.36, h: 0.18, color: age === 1 ? C.thatch : C.slate, wall: wallC, ov: 0.05 });
    p.box(0.16, 0.18, 0.02, sx, 0, sz + 0.185, C.darkwood);
  } else {
    p.box(0.56, 0.34, 0.4, sx, 0, sz, 0xb4473c);
    roof(p, sx, 0.34, sz, { w: 0.56, d: 0.4, h: 0.2, color: C.roofdark, wall: 0xb4473c, ov: 0.05 });
    p.box(0.2, 0.24, 0.02, sx, 0, sz + 0.205, C.white);
  }
  // auge d'eau, râtelier à foin contre l'abri, foin et brins éparpillés
  p.box(0.34, 0.07, 0.11, 0.45, 0, 0.56, C.darkwood); waterRect(p, 0.45, 0.065 + 0.01, 0.56, 0.3, 0.08, 0);
  for (const x of [-0.24, -0.06]) p.box(0.022, 0.2, 0.022, x, 0, -0.5, C.darkwood);
  p.box(0.22, 0.02, 0.1, -0.15, 0.08, -0.52, C.darkwood);
  for (let i = 0; i < 6; i++) p.box(0.012, 0.12, 0.012, -0.24 + i * 0.036, 0.09, -0.47, C.wood, 0, false, 0.25);
  p.box(0.18, 0.07, 0.06, -0.15, 0.1, -0.53, C.gold);
  for (let i = 0; i < 7; i++) p.box(0.06, 0.004, 0.012, -0.15 + Math.sin(i * 1.9) * 0.14, 0.013, -0.38 + Math.cos(i * 2.3) * 0.08, C.gold, i * 0.9);
  // le coin du fond à droite : foin, gerbes et, dès l'Antiquité, le poulailler (bois brut avant l'âge industriel)
  if (age === 0) stack(p, 0.55, -0.5, 0.7);
  else {
    bale(p, 0.28, -0.6, 0.3); bale(p, 0.4, -0.44, 1.2);
    if (!attach(['f_coop'], 0, 0.28, 0.62, -0.6, -Math.PI / 2, age < 3 ? toTimber : undefined)) stack(p, 0.66, -0.66, 0.55);
  }
  attach(['f_hay'], 0, 0.1, 0.12, -0.7); attach(['f_hay'], 0, 0.085, 0.2, -0.76, 1.3);
  // un banc le long de la clôture, une barrique d'eau à partir du Moyen Âge
  if (age >= 1) attach(['f_bench'], 0, 0.26, -0.7, 0.5, Math.PI / 2);
  if (age >= 2) attach(['f_barrel'], 0, 0.1, 0.72, 0.22);
}

/** Charrette chargée de foin (orientée selon x) */
function cart(p: Parts, x: number, z: number) {
  p.box(0.24, 0.04, 0.14, x, 0.07, z, C.wood);
  for (const s of [-1, 1]) {
    p.box(0.24, 0.05, 0.012, x, 0.11, z + s * 0.065, C.wood);
    p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8).rotateX(Math.PI / 2), x, 0.06, z + s * 0.085, C.darkwood);
    p.box(0.16, 0.014, 0.014, x + 0.19, 0.07, z + s * 0.04, C.wood);
  }
  p.box(0.2, 0.06, 0.11, x, 0.11, z, C.gold);
}

function farm(p: Parts, age: number) {
  if (age === 0) {
    // grenier sur pilotis, séchoir à gerbes, meules
    const gx = -0.18, gz = -0.18;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.035, 0.15, 0.035, gx + a * 0.11, 0, gz + b * 0.11, C.darkwood);
    p.box(0.3, 0.03, 0.3, gx, 0.15, gz, C.wood);
    p.cyl(0.13, 0.13, 0.16, 7, gx, 0.18, gz, C.hide);
    p.cone(0.27, 0.1, 7, gx, 0.3, gz, dark(C.thatch, 0.7));
    p.cone(0.26, 0.28, 7, gx, 0.33, gz, C.thatch);
    p.box(0.03, 0.3, 0.03, 0.08, 0, 0.14, C.wood); p.box(0.03, 0.3, 0.03, 0.42, 0, 0.14, C.wood);
    p.box(0.38, 0.025, 0.025, 0.25, 0.28, 0.14, C.wood);
    for (let i = 0; i < 4; i++) p.cyl(0.035, 0.02, 0.13, 5, 0.13 + i * 0.08, 0.15, 0.14, C.gold);
    stack(p, 0.3, -0.24); stack(p, 0.02, 0.36, 0.75);
    p.cyl(0.05, 0.04, 0.06, 6, -0.32, 0, 0.3, C.brown);
    // meule et sa farine, paniers de grain, haie de branches au fond, bâton à fouir, oiseau qui picore
    quern(p, -0.38, 0.06, 0.5);
    wickerBasket(p, 0.38, 0.38, C.gold); wickerBasket(p, 0.28, 0.43, C.gold, 0.8);
    branchFence(p, -0.44, -0.45, 0.45, -0.45, 620, 0.15);
    p.add(new THREE.BoxGeometry(0.008, 0.3, 0.008).translate(0, 0.15, 0), 0.46, 0, 0.1, C.wood, 0, false, 0.25);
    // aire de battage piétinée, grain étalé sur une peau, la femme à la meule, le batteur devant le séchoir, faucille de
    // silex sur la peau, outre d'eau
    trampled(p, 0.08, 0.1, 0.32, 621);
    p.add(new THREE.CircleGeometry(0.09, 8).rotateX(-Math.PI / 2).scale(1.45, 1, 0.8), -0.16, 0.008, 0.18, C.hide, 0.2);
    for (let k = 0; k < 10; k++) p.box(0.012, 0.004, 0.012, -0.16 + Math.cos(k * 2.4) * 0.08 * (k % 3 + 1) / 3, 0.011, 0.18 + Math.sin(k * 2.4) * 0.04 * (k % 3 + 1) / 3, k % 2 ? C.gold : 0xd8b860, k);
    p.add(new THREE.TorusGeometry(0.035, 0.005, 3, 6, Math.PI * 0.8), -0.06, 0.012, 0.22, C.wood, 0.4, false, 0, -Math.PI / 2);
    for (let k = 0; k < 3; k++) p.box(0.008, 0.004, 0.006, -0.06 + Math.cos(k * 0.8) * 0.035, 0.012, 0.22 - Math.sin(k * 0.8) * 0.035, FLINT);
    caveSeated(p, -0.38, 0.16, Math.PI, 2);
    caveFolk(p, 0.2, 0.27, Math.PI, 0);
    waterSkin(p, 0.44, 0.0, 1.2);
    campGround(p, 625, [[-0.18, -0.18, 0.2], [0.25, 0.14, 0.12], [0.3, -0.24, 0.12], [0.02, 0.36, 0.1], [-0.38, 0.06, 0.08], [0.34, 0.4, 0.08], [-0.16, 0.18, 0.1]], [0.1, 0.2]);
  } else if (age === 1) {
    // ferme de bois et chaume, meule, charrette, enclos
    p.box(0.5, 0.04, 0.34, -0.08, 0, -0.22, C.stone);
    p.box(0.46, 0.2, 0.3, -0.08, 0.04, -0.22, C.wood);
    roof(p, -0.08, 0.24, -0.22, { w: 0.46, d: 0.3, h: 0.2, color: C.thatch, wall: C.wood });
    p.box(0.1, 0.15, 0.02, -0.08, 0, -0.065, C.door);
    p.box(0.08, 0.07, 0.02, -0.24, 0.1, -0.065, C.win, 0, true);
    stack(p, 0.34, -0.22);
    cart(p, 0.1, 0.24);
    fence(p, -0.45, 0.44, 0.45, 0.44); fence(p, -0.45, 0.06, -0.45, 0.44);
  } else if (age === 2) {
    // grange rouge à pignon sur rue : soubassement de pierre, planches à couvre-joints, angles blancs, toit de bardeaux,
    // porte en croix, fenil ouvert sur le foin sous sa poulie, girouette ; fenêtre éclairée sur le côté, lanterne à la porte
    const bx = -0.06, bz = -0.16, W = 0.56, D = 0.38, H = 0.3, red2 = dark(C.red, 0.82);
    p.box(0.6, 0.05, 0.42, bx, 0, bz, C.stone);
    stones(p, bx, bz + 0.21, 0.6, 0, 0.05, 0, C.stone, 0.85, 1);
    dressBack(p, 2, bx, bz, W, D, 0.05, H, 65, 0, 0.5, C.white);
    for (const s of [-1, 1]) stones(p, bx + s * 0.3, bz, 0.42, 0, 0.05, s * Math.PI / 2, C.stone, 0.85, 2 + s);
    p.box(W, H, D, bx, 0.05, bz, C.red);
    roof(p, bx, 0.35, bz, { w: D, d: W, h: 0.3, color: C.darkbrick, wall: C.red, ry: Math.PI / 2, len: 0.48, courses: true });
    const zf = bz + D / 2 + 0.006;
    // couvre-joints : sur les pignons (jusque sous le toit), sur les longs pans
    for (let u = -W / 2 + 0.035; u < W / 2 - 0.02; u += 0.052) {
      const top = 0.35 + 0.3 * (1 - Math.abs(u) / (W / 2)) - 0.02;
      for (const s of [-1, 1]) {
        const y0 = s > 0 && Math.abs(u) < 0.12 ? 0.3 : 0.05;
        p.box(0.012, top - y0, 0.008, bx + u, y0, bz + s * (D / 2 + 0.003), red2);
      }
    }
    for (let v = -D / 2 + 0.04; v < D / 2 - 0.02; v += 0.052) for (const s of [-1, 1]) p.box(0.008, H, 0.012, bx + s * (W / 2 + 0.003), 0.05, bz + v, red2);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.024, H, 0.024, bx + sx * W / 2, 0.05, bz + sz * D / 2, C.white);
    for (const s of [-1, 1]) p.box(0.012, 0.02, D + 0.02, bx + s * (W / 2 + 0.004), 0.33, bz, C.white);
    // porte de grange à deux battants, croix blanches
    p.box(0.22, 0.25, 0.014, bx, 0.05, zf - 0.003, C.white);
    p.box(0.2, 0.22, 0.02, bx, 0.05, zf, dark(C.red, 0.78));
    p.box(0.008, 0.22, 0.024, bx, 0.05, zf, C.white);
    for (const d of [-0.05, 0.05]) for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.2, 0.014, 0.01), bx + d, 0.16, zf + 0.012, C.white, 0, false, s * 1.1);
    // fenil : ouverture sombre sur le foin, poutre et poulie
    p.box(0.14, 0.13, 0.014, bx, 0.39, zf - 0.002, C.white);
    p.box(0.11, 0.1, 0.016, bx, 0.405, zf, 0x3c3028);
    p.box(0.1, 0.045, 0.02, bx, 0.405, zf + 0.002, C.gold);
    p.box(0.024, 0.024, 0.12, bx, 0.56, zf + 0.04, C.darkwood);
    p.cyl(0.016, 0.016, 0.01, 8, bx, 0.535, zf + 0.085, C.metal);
    p.box(0.004, 0.09, 0.004, bx, 0.45, zf + 0.085, 0xc9b48a);
    // girouette au faîte
    p.box(0.008, 0.1, 0.008, bx, 0.66, bz + 0.12, C.darkwood);
    p.box(0.1, 0.008, 0.008, bx, 0.74, bz + 0.12, C.darkwood, 0.6);
    p.box(0.035, 0.03, 0.008, bx, 0.75, bz + 0.12, 0x3c3530, 0.6);
    // fenêtre éclairée sur le côté, lanterne près de la porte
    p.box(0.014, 0.1, 0.11, bx + W / 2 + 0.004, 0.17, bz - 0.04, C.white);
    p.box(0.02, 0.08, 0.09, bx + W / 2 + 0.006, 0.18, bz - 0.04, C.win, 0, true);
    p.box(0.006, 0.08, 0.008, bx + W / 2 + 0.017, 0.18, bz - 0.04, C.darkwood); p.box(0.006, 0.008, 0.09, bx + W / 2 + 0.017, 0.22, bz - 0.04, C.darkwood);
    p.box(0.012, 0.012, 0.05, bx + 0.15, 0.27, zf + 0.02, C.darkwood);
    p.box(0.032, 0.042, 0.032, bx + 0.15, 0.22, zf + 0.04, C.flame, 0, true);
    p.pyramid(0.045, 0.025, 0.045, bx + 0.15, 0.262, zf + 0.04, 0x3c3530);
    // devant : terre battue jonchée de paille, fourche contre le mur ; bottes, meule, clôture
    p.cyl(0.17, 0.18, 0.006, 10, bx, 0, zf + 0.13, dark(C.dirt, 0.82));
    for (let i = 0; i < 7; i++) p.box(0.05, 0.004, 0.006, bx - 0.12 + hash2(i, 1, 51) * 0.24, 0.007, zf + 0.06 + hash2(i, 2, 51) * 0.16, C.gold, hash2(i, 3, 51) * 3);
    p.add(new THREE.BoxGeometry(0.01, 0.3, 0.01).translate(0, 0.15, 0), bx - 0.2, 0, zf + 0.07, C.wood, 0, false, 0, -0.2);
    for (const d of [-0.016, 0, 0.016]) p.add(new THREE.BoxGeometry(0.005, 0.05, 0.005).translate(0, 0.025, 0), bx - 0.2 + d, 0.29, zf + 0.012, C.metal, 0, false, 0, -0.2);
    bale(p, 0.33, -0.28, 0.3); bale(p, 0.33, -0.1, -0.2); bale(p, 0.3, 0.2, 1.2);
    fence(p, -0.45, 0.44, 0.45, 0.44);
    stack(p, -0.32, 0.26, 0.8);
  } else if (age === 3) {
    // grange de planches à angles blancs et portes en croix, silo et son échelle, éolienne de pompage, auge, boîte aux lettres
    const bx = -0.14, bz = -0.18, red = 0xb4473c, zf = bz + 0.17;
    p.box(0.48, 0.05, 0.38, bx, 0, bz, C.darkstone);
    stones(p, bx, bz + 0.19, 0.48, 0, 0.05, 0, C.darkstone, 0.8, 330);
    p.box(0.44, 0.28, 0.34, bx, 0.05, bz, red);
    roof(p, bx, 0.33, bz, { w: 0.44, d: 0.34, h: 0.2, color: C.roofdark, wall: red, len: 0.52, courses: true });
    dressBack(p, 3, bx, bz, 0.44, 0.35, 0.05, 0.33, 75, 0, 0.5);
    for (let u = -0.2; u <= 0.2; u += 0.045) for (const s of [-1, 1]) p.add(slab(0.01, 0.28, 0.008, (s > 0 ? F_PZ : F_NZ) | F_PX | F_NX), bx + u, 0.19, bz + s * 0.173, dark(red, 0.82));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.02, 0.28, 0.02, bx + sx * 0.22, 0.05, bz + sz * 0.17, C.white);
    p.box(0.46, 0.02, 0.36, bx, 0.33, bz, C.white);
    p.box(0.18, 0.21, 0.014, bx, 0.05, zf + 0.004, C.white); p.box(0.16, 0.19, 0.016, bx, 0.05, zf + 0.008, dark(red, 0.78));
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.22, 0.012, 0.008), bx, 0.145, zf + 0.018, C.white, 0, false, s * 0.86);
    p.box(0.008, 0.19, 0.02, bx, 0.05, zf + 0.012, C.white);
    p.box(0.09, 0.07, 0.014, bx, 0.36, zf + 0.004, C.white); p.box(0.07, 0.05, 0.016, bx, 0.37, zf + 0.007, 0x3c3028); p.box(0.07, 0.02, 0.018, bx, 0.37, zf + 0.008, C.gold);
    p.cyl(0.11, 0.11, 0.58, 10, 0.3, 0, -0.22, C.metal);
    for (const y of [0.08, 0.2, 0.32, 0.44, 0.55]) p.cyl(0.113, 0.113, 0.012, 10, 0.3, y, -0.22, dark(C.metal, 0.8));
    p.sphere(0.11, 0.3, 0.58, -0.22, C.metal, 1, 0.6); p.cyl(0.015, 0.015, 0.03, 6, 0.3, 0.68, -0.22, dark(C.metal, 0.8));
    for (const s of [-1, 1]) p.box(0.006, 0.56, 0.006, 0.3 + s * 0.025, 0.02, -0.105, dark(C.metal, 0.7));
    for (let y = 0.06; y < 0.58; y += 0.05) p.box(0.05, 0.005, 0.005, 0.3, y, -0.105, dark(C.metal, 0.7));
    p.add(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6).rotateZ(1.05), 0.12, 0.5, -0.22, dark(C.metal, 0.85));
    // éolienne de pompage : pylône d'acier, roue à pales qui tourne, gouvernail, réservoir
    const wx = 0.36, wz = 0.3;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add(new THREE.BoxGeometry(0.01, 0.46, 0.01).translate(0, 0.23, 0), wx + dx * 0.045, 0, wz + dz * 0.045, 0x8a8f96, 0, false, -dx * 0.09, dz * 0.09);
    for (const y of [0.12, 0.26]) p.box(0.08 - y * 0.12, 0.006, 0.08 - y * 0.12, wx, y, wz, 0x8a8f96);
    // la tête (carter et gouvernail) se tourne face au vent, la roue devant
    const hd = vane(wx, wz, 0);
    hd.box(0.03, 0.03, 0.06, wx, 0.45, wz, 0x6a6f78); hd.add(new THREE.BoxGeometry(0.004, 0.06, 0.08), wx, 0.46, wz - 0.07, 0xd84a3e);
    hd.box(0.006, 0.006, 0.07, wx, 0.465, wz - 0.03, 0x6a6f78);
    const r = spinner([wx, 0.47, wz + 0.04], [0, 0, 1], 2.2);
    for (let i = 0; i < 12; i++) r.add(new THREE.BoxGeometry(0.018, 0.08, 0.004).translate(0, 0.05, 0).rotateZ((i / 12) * Math.PI * 2), 0, 0, 0, C.white);
    r.add(new THREE.TorusGeometry(0.075, 0.004, 3, 16), 0, 0, 0, 0x8a8f96);
    p.cyl(0.07, 0.07, 0.06, 10, wx - 0.12, 0, wz + 0.1, 0x6a7a8a); waterPool(p, wx - 0.12, 0.058 + 0.006, wz + 0.1, 0.062, 10);
    // bottes, tracteur, boîte aux lettres
    bale(p, -0.3, 0.25, 0.2); bale(p, -0.14, 0.3, -0.1);
    // la locomobile à vapeur (orientée selon x) : chaudière verte cerclée de laiton, foyer, haute cheminée qui fume, grandes
    // roues motrices à l'arrière, volant d'entraînement, toit de tôle sur ses montants ; le mécanicien à son poste
    { const lx = 0.1, lz = 0.2, green = 0x3f6a4a;
      p.add(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 9).rotateZ(Math.PI / 2), lx + 0.02, 0.11, lz, green);
      for (const d of [-0.05, 0.03, 0.11]) p.add(new THREE.CylinderGeometry(0.047, 0.047, 0.008, 9).rotateZ(Math.PI / 2), lx + d, 0.11, lz, 0xc8a050);
      p.box(0.06, 0.1, 0.09, lx - 0.1, 0.05, lz, 0x2a2a2e); p.box(0.03, 0.02, 0.006, lx - 0.1, 0.08, lz + 0.046, 0xff8a3a, 0, true);
      p.cyl(0.014, 0.018, 0.13, 6, lx + 0.1, 0.15, lz, 0x2a2a2e); p.cyl(0.02, 0.016, 0.012, 6, lx + 0.1, 0.28, lz, 0x2a2a2e); smoke(lx + 0.1, 0.32, lz, 2);
      for (const s of [-1, 1]) {
        p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.016, 10).rotateX(Math.PI / 2), lx - 0.09, 0.07, lz + s * 0.07, 0x5a3a2a);
        p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 8).rotateX(Math.PI / 2), lx + 0.09, 0.04, lz + s * 0.055, 0x5a3a2a);
      }
      p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10).rotateX(Math.PI / 2), lx, 0.15, lz - 0.06, 0x2a2a2e);
      for (const [dx, dz] of [[-0.12, -0.05], [-0.12, 0.05], [0.1, -0.05], [0.1, 0.05]]) p.box(0.006, 0.14, 0.006, lx + dx, 0.16, lz + dz, 0x2a2a2e);
      p.box(0.26, 0.008, 0.13, lx - 0.01, 0.3, lz, 0x5d6878);
      figure(p, lx - 0.15, lz + 0.02, 0x3a4a5a, Math.PI / 2, false, 0x2a1e18);
    }
    // les bidons de lait sur leur quai, les poules, la fermière au tablier, la vache à l'attache, la palissade blanche
    p.box(0.14, 0.04, 0.08, -0.38, 0, 0.04, C.wood);
    for (let k = 0; k < 3; k++) { p.cyl(0.018, 0.02, 0.06, 7, -0.43 + k * 0.045, 0.04, 0.04, 0xc8ccd2); p.cyl(0.01, 0.012, 0.015, 6, -0.43 + k * 0.045, 0.1, 0.04, 0xa8acb4); }
    for (const [x, z, c] of [[-0.05, 0.42, 0xf4f0e8], [0.02, 0.38, 0xb8743a], [-0.12, 0.4, 0xf4f0e8]] as number[][]) { p.box(0.025, 0.02, 0.016, x, 0.012, z, c); p.box(0.008, 0.008, 0.006, x + 0.016, 0.027, z, 0xd84a3e); }
    figure(p, -0.22, 0.4, 0x8a5a7a, 0.4, false, 0xc8a070); p.box(0.04, 0.05, 0.004, -0.215, 0.09, 0.42, C.white);
    { const cx = -0.4, cz = -0.38;
      p.box(0.14, 0.07, 0.06, cx, 0.07, cz, C.white); for (const [dx, dz] of [[0.03, 0.02], [-0.04, -0.015]]) p.box(0.04, 0.05, 0.062, cx + dx, 0.085, cz + dz * 0, 0x2a2420);
      p.box(0.05, 0.045, 0.04, cx + 0.09, 0.1, cz, C.white); p.box(0.02, 0.02, 0.03, cx + 0.12, 0.1, cz, 0xe8b0a0);
      for (const [dx, dz] of [[-0.05, -0.02], [-0.05, 0.02], [0.05, -0.02], [0.05, 0.02]]) p.box(0.015, 0.07, 0.015, cx + dx, 0, cz + dz, C.white);
      p.box(0.008, 0.06, 0.008, cx - 0.075, 0.07, cz, 0x2a2420); }
    for (let x = 0.2; x <= 0.46; x += 0.05) p.box(0.012, 0.08, 0.012, x, 0, 0.46, C.white);
    p.box(0.27, 0.012, 0.008, 0.33, 0.06, 0.46, C.white);
    p.box(0.01, 0.12, 0.01, -0.42, 0, 0.44, C.wood); p.box(0.05, 0.035, 0.03, -0.42, 0.12, 0.44, 0x4a6aa8); p.box(0.004, 0.025, 0.012, -0.393, 0.14, 0.45, 0xd84a3e);
  } else {
    // serre : soubassement, parois et toit de verre sur des montants blancs, rangées de plantes sur leurs tablettes et
    // lampes de culture qui s'allument la nuit, porte coulissante ; cuve d'eau, caisses de légumes, brouette, bacs de culture
    const glass = 0xcfeaf0, frame = 0xf2f2ee;
    p.box(0.84, 0.05, 0.6, 0, 0, -0.1, C.stone);
    // parois de verre (elles luisent la nuit, aux lampes de culture) ; la façade est ouverte au-dessus d'une plinthe vitrée
    p.box(0.8, 0.22, 0.012, 0, 0.05, -0.38, glass, 0, true);
    for (const sx of [-1, 1]) p.box(0.012, 0.22, 0.56, sx * 0.4, 0.05, -0.1, glass, 0, true);
    p.box(0.8, 0.07, 0.012, 0, 0.05, 0.18, glass, 0, true);
    p.gable(0.8, 0.16, 0.56, 0, 0.27, -0.1, 0xdff3f6);
    for (let i = 0; i < 7; i++) { const x = -0.4 + i * (0.8 / 6); p.box(0.014, 0.22, 0.58, x, 0.05, -0.1, frame); p.add(new THREE.BoxGeometry(0.014, 0.012, 0.33).translate(0, 0, 0.165), x, 0.43, -0.1, frame, 0, false, 0, 0.52); p.add(new THREE.BoxGeometry(0.014, 0.012, 0.33).translate(0, 0, -0.165), x, 0.43, -0.1, frame, 0, false, 0, -0.52); }
    p.box(0.82, 0.016, 0.58, 0, 0.16, -0.1, frame);
    p.box(0.82, 0.02, 0.02, 0, 0.43, -0.1, frame);
    // à l'intérieur : tablettes, plantes en rangs, lampes de culture
    for (const z of [-0.26, -0.1, 0.06]) {
      p.box(0.68, 0.012, 0.08, 0, 0.12, z, C.wood);
      for (let i = 0; i < 9; i++) p.sphere(0.026, -0.3 + i * 0.075, 0.15, z, [C.darkgreen, 0x7cc46a, 0x9ccf62][(i + Math.round(z * 10)) % 3], 0, 1.1);
      for (const i of [1, 4, 7]) p.sphere(0.012, -0.3 + i * 0.075, 0.18, z + 0.012, 0xd84a3e, 0);
      p.box(0.62, 0.008, 0.02, 0, 0.36, z, 0xffd8f0, 0, true);
    }
    p.box(0.14, 0.18, 0.012, 0.2, 0.05, 0.185, 0xe8f6fa); p.box(0.004, 0.18, 0.016, 0.2, 0.05, 0.19, frame);
    // dehors : cuve d'eau, caisses de légumes, brouette, bacs de culture
    p.cyl(0.06, 0.06, 0.16, 10, -0.36, 0, 0.3, 0x3c7fd8); p.cyl(0.062, 0.062, 0.01, 10, -0.36, 0.16, 0.3, 0x2e5a9a);
    for (const [x, c] of [[-0.2, 0xd84a3e], [-0.11, 0xf2a03c], [-0.155, 0x7cc46a]] as [number, number][]) { const y = x === -0.155 ? 0.05 : 0; p.box(0.08, 0.05, 0.06, x, y, 0.32, C.wood); for (let k = 0; k < 3; k++) p.sphere(0.014, x - 0.022 + k * 0.022, y + 0.055, 0.32, c, 0); }
    p.box(0.1, 0.04, 0.07, 0.1, 0.04, 0.34, 0x4f8a5a); p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(Math.PI / 2), 0.04, 0.02, 0.34, 0x2a2a2a);
    for (const sd of [-1, 1]) p.add(new THREE.BoxGeometry(0.008, 0.008, 0.1), 0.15, 0.05, 0.34 + sd * 0.03, C.darkwood, 0, false, 0, 0.4);
    for (const x of [0.3]) { p.box(0.16, 0.06, 0.12, x, 0, 0.32, C.wood); p.box(0.14, 0.03, 0.1, x, 0.06, 0.32, C.darkgreen); for (let k = 0; k < 3; k++) p.sphere(0.015, x - 0.04 + k * 0.04, 0.1, 0.32, 0xf2a03c, 0); }
  }
  // la serre : carrés potagers surélevés, arrosoir, cagettes de récolte et le maraîcher
  if (age >= 4) {
    for (const [x, z] of [[0.22, 0.3], [-0.06, 0.34]]) {
      p.box(0.2, 0.05, 0.12, x, 0.012, z, 0x8a6a44); p.box(0.18, 0.01, 0.1, x, 0.062, z, 0x6a4a34);
      for (let k = 0; k < 6; k++) p.sphere(0.018, x - 0.065 + (k % 3) * 0.065, 0.08, z - 0.025 + Math.floor(k / 3) * 0.05, k % 2 ? 0x6aa84a : 0x8ac85a, 0, 0.8);
    }
    p.cyl(0.02, 0.025, 0.04, 7, 0.4, 0.012, 0.2, 0x4fa860); p.box(0.04, 0.006, 0.006, 0.43, 0.04, 0.2, 0x4fa860, 0.6);
    figure(p, 0.38, 0.38, 0x4fa860, -2.6);
  }
}

/** Teinte de l'eau des bassins (le shader l'éclaircit au bord et l'assombrit au milieu) */
const WATER = 0x4fa2c2;
/** Eau d'un puits ou d'un tonneau : plus sombre, sans écume au bord */
const WELL_WATER = 0x3f88a8;
/**
 * Eau d'un bassin, d'une vasque, d'un puits, à la hauteur `y` : nappe ronde (à `seg` pans, tournée de `ry`) que le shader de
 * l'eau anime (`addWater`, `buildingWater.ts`) : vaguelettes, reflets du ciel, clair et mousseux au bord, plus sombre au milieu.
 * `foam` faux : eau calme et sombre (puits, tonneau, bassine), sans liseré d'écume
 */
function waterPool(p: Parts, x: number, y: number, z: number, r: number, seg = 12, foam = true, ry = 0, color = foam ? WATER : WELL_WATER) {
  // (1,5 mm au-dessus de `y` : une vasque dont le dessus est à la même hauteur ne perce pas l'eau)
  p.water(discWater(r, seg, foam ? 0 : 0.03, ry), x, y + 0.0015, z, color);
}
/** La même eau dans un bassin rectangulaire (w × d), tourné de `ry` */
function waterRect(p: Parts, x: number, y: number, z: number, w: number, d: number, ry = 0, foam = true, color = foam ? WATER : WELL_WATER) {
  p.water(rectWater(w, d, foam ? 0 : 0.03), x, y + 0.0015, z, color, ry);
}
/**
 * Jet d'eau qui monte de (x, y, z) et retombe en gerbe : colonne d'eau, filets qui retombent, gouttes, le tout parcouru de
 * stries qui filent (le shader). `pool` : la distance au bord de la nappe où il retombe (le jet sort de l'eau) ; une tache
 * d'écume tourne alors autour de son pied, de la teinte de la nappe
 */
function waterJet(p: Parts, x: number, y: number, z: number, h: number, pool?: number, color = WATER) {
  const jet = 0xd8f2fa;
  p.water(fallWater(new THREE.CylinderGeometry(0.004, 0.009, h, 5).translate(0, h / 2, 0), 0, h), x, y, z, jet);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * 6.283;
    p.water(fallWater(new THREE.CylinderGeometry(0.0025, 0.004, h * 0.55, 4).translate(0, -h * 0.27, 0), 0, -h * 0.55), x + Math.cos(a) * 0.012, y + h, z + Math.sin(a) * 0.012, jet, 0, Math.sin(a) * 0.5, -Math.cos(a) * 0.5);
    p.water(fallWater(new THREE.OctahedronGeometry(0.005, 0), -0.02, 0.02), x + Math.cos(a) * h * 0.3, y + h * 0.4, z + Math.sin(a) * h * 0.3, 0xf2fbff);
  }
  p.water(fallWater(new THREE.IcosahedronGeometry(0.012, 0), 0.012, -0.012), x, y + h, z, 0xf2fbff);
  if (pool !== undefined) p.water(splashWater(Math.min(pool * 0.8, Math.max(0.025, h * 0.5)), 10), x, y + 0.003, z, waterTint(color, pool));
}

/**
 * Puits de l'Antiquité : cour dallée, margelle de marbre en grand appareil sur son degré, eau sombre ; deux colonnes portent
 * l'architrave, le treuil et sa manivelle, sous un petit toit de tuiles ; corde et seau de bronze, hydries sur la margelle,
 * amphores debout et couchée, vigne qui grimpe à une colonne et ses grappes, la porteuse d'eau
 */
function antiqueWell(p: Parts) {
  sink(0.012);
  const B = 0.012, marble = 0xeee4d0, stone = 0xd8ccb4;
  // dallage : grandes dalles aux joints sombres, un peu de jeu de teintes
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) p.box(0.168, B, 0.168, -0.36 + i * 0.18, 0, -0.36 + k * 0.18, dark(stone, 0.9 + hash2(i, k, 740) * 0.12));
  p.cyl(0.28, 0.3, 0.025, 12, 0, B, 0, dark(stone, 0.95)); p.cyl(0.27, 0.27, 0.004, 12, 0, B + 0.025, 0, marble);
  // margelle : trois assises de blocs décalés, couronnement mouluré
  const R = 0.19, n = 10;
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      p.box(0.118, 0.054, 0.05, Math.cos(a) * R, B + 0.029 + row * 0.056, Math.sin(a) * R, dark(marble, 0.86 + hash2(i, row, 741) * 0.14), -a + Math.PI / 2);
    }
  p.add(new THREE.TorusGeometry(R, 0.03, 4, 14).rotateX(Math.PI / 2), 0, B + 0.2, 0, marble);
  p.add(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 0.06, 12, 1, true).scale(-1, 1, 1).translate(0, 0.03, 0), 0, B + 0.14, 0, 0x2a3a40);
  waterPool(p, 0, B + 0.16, 0, R - 0.03, 12, false);
  // colonnes, architrave, toit de tuiles
  for (const s of [-1, 1]) column(p, s * 0.27, 0, 0.42, B + 0.025, 0.026);
  p.box(0.62, 0.035, 0.07, 0, B + 0.445, 0, marble); p.box(0.64, 0.012, 0.08, 0, B + 0.48, 0, dark(marble, 0.9));
  roof(p, 0, B + 0.492, 0, { w: 0.62, d: 0.2, h: 0.09, color: C.terracotta, wall: marble, rows: true, len: 0.7, ov: 0.04 });
  // treuil : le rouleau sur ses paliers, la manivelle, la corde enroulée qui descend au seau de bronze
  for (const s of [-1, 1]) p.box(0.03, 0.06, 0.03, s * 0.2, B + 0.39, 0, dark(marble, 0.85));
  p.add(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 8).rotateZ(Math.PI / 2), 0, B + 0.42, 0, C.darkwood);
  for (let k = 0; k < 3; k++) p.add(new THREE.TorusGeometry(0.024, 0.005, 3, 6).rotateY(Math.PI / 2), -0.04 + k * 0.014, B + 0.42, 0, 0xc8b08a);
  p.add(new THREE.BoxGeometry(0.008, 0.07, 0.008).translate(0, -0.035, 0), 0.25, B + 0.42, 0, C.metal); p.add(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 4).rotateZ(Math.PI / 2), 0.27, B + 0.355, 0, C.darkwood);
  p.box(0.004, 0.2, 0.004, -0.02, B + 0.2, 0.02, 0xc8b08a);
  p.cyl(0.032, 0.026, 0.05, 8, -0.02, B + 0.16, 0.02, 0xb8843a); p.add(new THREE.TorusGeometry(0.03, 0.003, 3, 8, Math.PI), -0.02, B + 0.21, 0.02, 0x8a6a3a);
  // hydries sur la margelle et au pied, amphores, seau posé
  const hydria = (x: number, y: number, z: number, c: number) => { p.cyl(0.024, 0.018, 0.05, 8, x, y, z, c); p.sphere(0.026, x, y + 0.05, z, c, 0, 0.8); p.cyl(0.012, 0.018, 0.025, 8, x, y + 0.065, z, c); p.add(new THREE.TorusGeometry(0.012, 0.003, 3, 6, Math.PI), x + 0.022, y + 0.06, z, dark(c, 0.8), 0, false, -Math.PI / 2); };
  hydria(0.12, B + 0.23, 0.13, 0xb8704e); hydria(0.33, B, 0.3, 0xc07a52); hydria(0.39, B, 0.22, 0x9c5a3e);
  for (const [x, z] of [[-0.36, -0.36], [-0.28, -0.4]]) if (!attach(['a_amphora'], 0, 0.1, x, z)) { p.cyl(0.03, 0.012, 0.14, 8, x, B, z, C.terracotta); p.cyl(0.012, 0.018, 0.04, 8, x, B + 0.14, z, C.terracotta); }
  p.add(new THREE.CylinderGeometry(0.028, 0.014, 0.15, 8).rotateZ(Math.PI / 2), -0.38, B + 0.03, -0.22, C.terracotta, 0.4);
  // vigne : le cep tordu qui grimpe à la colonne de gauche et file sur l'architrave, feuilles et grappes
  for (let k = 0; k < 4; k++) p.add(new THREE.CylinderGeometry(0.008, 0.01, 0.12, 4), -0.3 + (k % 2) * 0.012, B + 0.03 + k * 0.1, 0.02, 0x6a4a30, 0, false, (k % 2 ? 0.3 : -0.3));
  for (let k = 0; k < 9; k++) p.sphere(0.03 - (k % 3) * 0.004, -0.3 + k * 0.045 - (k > 5 ? 0.1 : 0), B + 0.47 + (k % 2) * 0.02 - (k < 3 ? 0.16 - k * 0.05 : 0), 0.04 - (k % 2) * 0.05, k % 2 ? 0x6f9a4a : 0x5a8a3e, 0, 0.7);
  for (const [x, y] of [[-0.24, 0.42], [-0.08, 0.43], [0.06, 0.44]]) for (let k = 0; k < 4; k++) p.add(new THREE.OctahedronGeometry(0.01, 0), x + (k % 2) * 0.01, B + y - k * 0.011, 0.065, 0x5a2a5a);
  // la porteuse d'eau, une hydrie sur l'épaule ; un massif de lauriers dans le coin
  figure(p, 0.3, 0.12, 0xf2ead8, -2.2, false, 0x2a2420);
  hydria(0.33, B + 0.17, 0.1, 0xb8704e);
  for (const [x, z, r] of [[0.38, -0.36, 0.05], [0.33, -0.4, 0.04]]) p.sphere(r, x, B + r * 0.8, z, 0x6f8a5a, 0, 0.9);
}

/**
 * Puits couvert du Moyen Âge : margelle de moellons irréguliers, couronnée de pierres de taille ; bâti de chêne à deux poteaux
 * contreventés, toit d'ardoises à deux pans ; treuil et sa roue, corde, seau cerclé de fer qui pend ; auge de pierre
 * pleine, seaux, pavés tout autour, la puiseuse
 */
function medievalWell(p: Parts) {
  sink(0.012);
  const B = 0.012, grey = 0xa8a296;
  cobbles(p, -0.46, -0.46, 0.46, 0.46, 0x9d9890, 0, 750, 0.15, 0.11);
  p.cyl(0.29, 0.3, B, 12, 0, 0, 0, 0x8a857c);
  const R = 0.2, n = 9;
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) * 0.5 + hash2(i, row, 751) * 0.2) / n) * Math.PI * 2, h = 0.04 + hash2(i, row, 752) * 0.012;
      p.add(new THREE.BoxGeometry(0.11 + hash2(i, row, 754) * 0.03, h, 0.05), Math.cos(a) * R, B + 0.022 + row * 0.046, Math.sin(a) * R, dark(grey, 0.78 + hash2(i, row, 753) * 0.26), -a + Math.PI / 2);
    }
  p.add(new THREE.CylinderGeometry(R - 0.02, R - 0.01, 0.2, 10, 1, true).scale(-1, 1, 1).translate(0, 0.1, 0), 0, B, 0, dark(grey, 0.7));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.box(0.13, 0.03, 0.07, Math.cos(a) * (R + 0.005), B + 0.2, Math.sin(a) * (R + 0.005), dark(C.stone, 0.92 + (i % 3) * 0.04), -a + Math.PI / 2); }
  p.add(new THREE.CylinderGeometry(R - 0.035, R - 0.035, 0.05, 10, 1, true).scale(-1, 1, 1).translate(0, 0.025, 0), 0, B + 0.15, 0, 0x2a3a40);
  waterPool(p, 0, B + 0.17, 0, R - 0.045, 10, false);
  // bâti de chêne, contrefiches, toit d'ardoises
  const oak = 0x6a5040;
  for (const s of [-1, 1]) {
    p.box(0.045, 0.52, 0.045, s * 0.25, B, 0, oak);
    p.box(0.07, 0.04, 0.12, s * 0.25, B, 0, dark(grey, 0.85));
    for (const e of [-1, 1]) p.add(new THREE.BoxGeometry(0.018, 0.16, 0.018), s * 0.25, B + 0.07, e * 0.06, oak, 0, false, 0, e * 0.6);
    p.add(new THREE.BoxGeometry(0.018, 0.13, 0.018), s * 0.21, B + 0.48, 0, oak, 0, false, s * 0.7);
  }
  p.box(0.6, 0.04, 0.05, 0, B + 0.52, 0, oak);
  roof(p, 0, B + 0.56, 0, { w: 0.56, d: 0.34, h: 0.2, color: C.slate, wall: oak, rows: true, len: 0.66, ov: 0.05 });
  // treuil : rouleau, roue à rayons du côté droit, corde, seau cerclé
  p.add(new THREE.CylinderGeometry(0.026, 0.026, 0.46, 8).rotateZ(Math.PI / 2), 0, B + 0.4, 0, C.darkwood);
  for (let k = 0; k < 3; k++) p.add(new THREE.TorusGeometry(0.028, 0.005, 3, 6).rotateY(Math.PI / 2), -0.05 + k * 0.014, B + 0.4, 0, 0xc8b08a);
  p.add(new THREE.TorusGeometry(0.08, 0.008, 4, 12).rotateY(Math.PI / 2), 0.3, B + 0.4, 0, C.darkwood);
  for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.008, 0.16, 0.008), 0.3, B + 0.4, 0, C.darkwood, 0, false, 0, (k * Math.PI) / 4);
  p.box(0.004, 0.17, 0.004, 0.01, B + 0.24, 0.0, 0xc8b08a);
  p.cyl(0.034, 0.028, 0.055, 8, 0.01, B + 0.19, 0, 0x8a6a48);
  for (const y of [0.2, 0.235]) p.cyl(0.035, 0.035, 0.006, 8, 0.01, B + y, 0, 0x3c3c40);
  p.add(new THREE.TorusGeometry(0.032, 0.003, 3, 8, Math.PI), 0.01, B + 0.245, 0, 0x3c3c40);
  // auge de pierre pleine d'eau, seaux, pavés, la puiseuse
  p.box(0.3, 0.08, 0.12, -0.24, B, 0.34, grey);
  waterRect(p, -0.24, B + 0.084, 0.34, 0.25, 0.075, 0, false);
  for (const [x, z] of [[0.3, 0.3], [0.36, 0.22]]) { p.cyl(0.028, 0.022, 0.05, 8, x, B, z, 0x8a6a48); p.cyl(0.029, 0.029, 0.005, 8, x, B + 0.03, z, 0x3c3c40); }
  figure(p, 0.16, 0.3, 0x8a5a3a, Math.PI + 0.4, false, 0x4a3426);
  for (const [x, z, c] of [[-0.4, -0.38, 0xd84a3e], [-0.36, -0.42, 0xf2d24a], [0.4, -0.4, 0x8a6abf]] as number[][]) { p.sphere(0.03, x, B + 0.02, z, 0x6f9e5a, 0, 0.7); p.sphere(0.012, x, B + 0.05, z, c); }
}

function well(p: Parts, age: number) {
  // Préhistoire : margelle de pierre, seau et petit toit de chaume (puits de Quaternius, tuiles recolorées)
  if (age === 0 && attach(['p_well'], 0, 0.6, 0, 0, Math.PI, unRed(C.thatch))) {
    // sol piétiné et humide autour de la margelle (des taches de boue, pas un disque plein), eau sombre sous son rebord
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, d = 0.2 + (i % 3) * 0.04; p.add(new THREE.CircleGeometry(0.07 + (i % 2) * 0.03, 6).rotateX(-Math.PI / 2).scale(1.5, 1, 0.8), Math.cos(a) * d, 0.002 + i * 0.0004, Math.sin(a) * d, dark(C.dirt, 0.62 + (i % 3) * 0.08), a + Math.PI / 2); }
    waterPool(p, 0, 0.17 + 0.012, 0.052, 0.155, 14);
    // jarres à eau, auge creusée dans un tronc, touffes de roseaux, pierres plates pour ne pas patauger
    pots(p, 0.3, 0.22, 3);
    p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 7).rotateZ(Math.PI / 2), -0.3, 0.035, 0.26, C.wood);
    waterRect(p, -0.3, 0.06 + 0.012, 0.26, 0.18, 0.05, 0, false);
    for (const [x, z] of [[-0.36, -0.3], [0.34, -0.34], [-0.4, 0.0]]) for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.008, 0.1 + k * 0.012, 0.008).translate(0, 0.05, 0), x + Math.cos(k * 1.7) * 0.025, 0, z + Math.sin(k * 1.7) * 0.025, k % 2 ? 0x6f9e4e : 0x8aae5a, 0, false, Math.cos(k) * 0.2);
    for (const [x, z] of [[0.05, 0.38], [0.14, 0.44], [-0.06, 0.43]]) p.sphere(0.03, x, 0.004, z, C.stone, 0, 0.35);
    // la porteuse d'eau et son outre, une autre outre qui attend, la flaque boueuse, coupe-vent de branchages au fond
    trampled(p, 0, 0.36, 0.16, 660, 0);
    caveFolk(p, -0.15, 0.38, Math.PI - 0.3, 2);
    p.add(new THREE.IcosahedronGeometry(0.026, 0).scale(1.3, 0.8, 1), -0.19, 0.09, 0.4, 0x9a7a52);
    waterSkin(p, 0.23, 0.4, 0.4);
    p.add(new THREE.CircleGeometry(0.06, 8).rotateX(-Math.PI / 2).scale(1.4, 1, 0.8), 0.16, 0.01, 0.3, 0x5a8aa0, 0.4);
    branchFence(p, -0.24, -0.44, 0.22, -0.45, 661, 0.12);
    const busy = [[0, 0, 0.36], [0.32, 0.24, 0.1], [-0.3, 0.26, 0.13], [-0.15, 0.38, 0.06], [0.23, 0.4, 0.05], [0, -0.45, 0.06]];
    campGround(p, 632, busy, [0, 0.32]);
    // fougères qui aiment l'eau, cailloux
    workGround(p, 646, busy, { ferns: 3, pebbles: 4 });
    return;
  }
  if (age === 1) { antiqueWell(p); return; }
  if (age === 2) { medievalWell(p); return; }
  if (age <= 2) {
    p.cyl(0.22, 0.24, 0.2, 8, 0, 0, 0, C.stone);
    waterPool(p, 0, 0.19 + 0.02, 0, 0.17, 8);
    if (age === 0) { p.box(0.03, 0.4, 0.03, -0.2, 0, 0, C.wood); p.box(0.03, 0.4, 0.03, 0.2, 0, 0, C.wood); p.box(0.44, 0.03, 0.03, 0, 0.4, 0, C.wood); }
    else {
      p.box(0.04, 0.42, 0.04, -0.21, 0, 0, C.wood); p.box(0.04, 0.42, 0.04, 0.21, 0, 0, C.wood);
      if (age === 1) p.gable(0.56, 0.18, 0.42, 0, 0.4, 0, C.terracotta);
      else p.pyramid(0.56, 0.24, 0.5, 0, 0.4, 0, C.slate, 0);
      p.box(0.07, 0.07, 0.07, 0, 0.22, 0.0, C.wood);
    }
  } else if (age === 3) {
    // la place de la pompe : pavés, une femme qui pompe, des seaux, un banc, un réverbère
    p.cyl(0.44, 0.45, 0.008, 14, 0, 0, 0, 0xb8b0a0);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; p.box(0.08, 0.004, 0.05, Math.sin(a) * 0.38, 0.008, Math.cos(a) * 0.38, dark(0xb8b0a0, 0.86 + (i % 3) * 0.06), a); }
    figure(p, -0.28, -0.08, 0x6a4a6a, Math.PI / 2, false, 0x4a3426);
    for (const [x, z] of [[0.28, 0.32], [0.36, 0.26]]) p.cyl(0.03, 0.025, 0.05, 8, x, 0.008, z, C.metal);
    p.box(0.2, 0.02, 0.06, -0.3, 0.05, 0.32, C.wood, 0.4); for (const d of [-0.07, 0.07]) p.box(0.015, 0.05, 0.05, -0.3 + d * Math.cos(0.4), 0.008, 0.32 - d * Math.sin(0.4), 0x3c4a44, 0.4);
    lampPost(p, 0.34, -0.32, 0.32);
    // la pompe de fonte sur son auge de pierre : socle mouluré, fût cannelé à bagues, chapiteau et son pommeau, balancier
    // courbe et sa poignée, bec et son goulot, seau suspendu ; l'auge à margelle, l'eau, le trop-plein ; une rigole pavée
    const iron = 0x2c3a34, gilt = 0xc8a24a, stone = 0xb8b2a4;
    p.box(0.42, 0.1, 0.2, 0.0, 0, 0.1, stone);
    for (const s of [-1, 1]) { p.box(0.44, 0.025, 0.022, 0, 0.1, 0.1 + s * 0.09, dark(stone, 0.92)); p.box(0.022, 0.025, 0.2, s * 0.21, 0.1, 0.1, dark(stone, 0.92)); }
    for (const s of [-1, 1]) p.box(0.06, 0.03, 0.22, s * 0.16, 0, 0.1, dark(stone, 0.8));
    waterRect(p, 0.0, 0.1 + 0.02, 0.1, 0.38, 0.16, 0);
    p.box(0.1, 0.04, 0.1, -0.12, 0, -0.1, dark(stone, 0.85));
    p.cyl(0.05, 0.06, 0.05, 8, -0.12, 0.04, -0.1, iron); p.cyl(0.045, 0.045, 0.012, 8, -0.12, 0.09, -0.1, gilt);
    p.cyl(0.032, 0.04, 0.34, 8, -0.12, 0.1, -0.1, iron);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; p.box(0.004, 0.3, 0.004, -0.12 + Math.cos(a) * 0.034, 0.12, -0.1 + Math.sin(a) * 0.034, dark(iron, 1.3)); }
    for (const y of [0.22, 0.42]) p.cyl(0.04, 0.04, 0.012, 8, -0.12, y, -0.1, gilt);
    p.cyl(0.05, 0.036, 0.04, 8, -0.12, 0.44, -0.1, iron); p.cyl(0.04, 0.05, 0.02, 8, -0.12, 0.48, -0.1, iron);
    p.sphere(0.022, -0.12, 0.52, -0.1, gilt);
    // le bec qui avance au-dessus de l'auge, et son goulot
    p.add(new THREE.CylinderGeometry(0.014, 0.018, 0.16, 6).rotateX(Math.PI / 2 - 0.25), -0.12, 0.33, -0.02, iron);
    p.cyl(0.012, 0.016, 0.03, 6, -0.12, 0.29, 0.06, iron);
    p.cyl(0.004, 0.006, 0.17, 4, -0.12, 0.12, 0.065, 0xcfeff8);
    // le balancier : levier courbe articulé sur le chapiteau, sa poignée
    rod(p, [-0.12, 0.47, -0.1], [-0.02, 0.5, -0.16], 0.008, iron);
    rod(p, [-0.02, 0.5, -0.16], [0.08, 0.44, -0.2], 0.007, iron);
    p.add(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 6).rotateX(Math.PI / 2), 0.085, 0.44, -0.2, 0x6a4a32);
    rod(p, [-0.09, 0.47, -0.12], [-0.08, 0.38, -0.13], 0.005, iron);
    // le seau accroché au crochet du bec
    p.cyl(0.03, 0.024, 0.05, 8, -0.04, 0.1, 0.12, C.metal); p.add(new THREE.TorusGeometry(0.026, 0.002, 3, 8, Math.PI), -0.04, 0.15, 0.12, C.metal);
  } else {
    // fontaine de la place : dallage en couronnes, bassin octogonal à margelle, vasques étagées, jets en gerbe vers le
    // centre, lumières sous l'eau la nuit, bancs tournés vers elle, bornes lumineuses, jardinières fleuries
    const rim = 0xf2ece0, jet = 0xcdeef7;
    p.cyl(0.47, 0.47, 0.012, 16, 0, 0, 0, 0xd8d2c4);
    p.cyl(0.41, 0.41, 0.004, 16, 0, 0.012, 0, 0xc8c0b0);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; p.box(0.004, 0.003, 0.06, Math.cos(a) * 0.44, 0.012, Math.sin(a) * 0.44, 0xb8b0a0, -a); }
    p.cyl(0.32, 0.34, 0.1, 8, 0, 0.016, 0, 0xe8e2d4, false, Math.PI / 8);
    // margelle en anneau (le bassin plein laissait l'eau dessous, invisible), eau dégradée qui ride, lumières sous l'eau
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.box(0.27, 0.022, 0.05, Math.cos(a) * 0.3, 0.112, Math.sin(a) * 0.3, rim, -a + Math.PI / 2); }
    waterPool(p, 0, 0.122, 0, 0.29, 8, true, Math.PI / 8);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; p.box(0.024, 0.004, 0.024, Math.cos(a) * 0.24, 0.12, Math.sin(a) * 0.24, 0xbfe8ff, 0, true); }
    // vasques et jet central
    p.cyl(0.05, 0.07, 0.16, 8, 0, 0.1, 0, rim);
    p.cyl(0.16, 0.06, 0.045, 12, 0, 0.255, 0, rim);
    waterPool(p, 0, 0.292 + 0.008, 0, 0.14, 12);
    p.cyl(0.03, 0.04, 0.12, 8, 0, 0.3, 0, rim);
    p.cyl(0.085, 0.035, 0.03, 10, 0, 0.415, 0, rim);
    waterPool(p, 0, 0.44 + 0.006, 0, 0.07, 10);
    p.water(fallWater(new THREE.CylinderGeometry(0.01, 0.018, 0.16, 6).translate(0, 0.08, 0), 0, 0.16), 0, 0.44, 0, jet);
    p.water(fallWater(new THREE.IcosahedronGeometry(0.028, 1), 0.03, -0.03), 0, 0.61, 0, 0xe4f6ff);
    // les vasques débordent : rideaux d'eau d'une vasque à l'autre, l'écume tourne à leur pied ; gerbes de la margelle vers le centre
    p.water(curtainWater(0.085, 0.095, 0.145, 10), 0, 0.3, 0, jet);
    p.water(splashRing(0.095, 0.02, 12), 0, 0.303, 0, waterTint(WATER, 0.045));
    p.water(curtainWater(0.16, 0.172, 0.178, 12), 0, 0.122, 0, jet);
    p.water(splashRing(0.172, 0.035, 16), 0, 0.125, 0, waterTint(WATER, 0.118));
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      p.water(fallWater(new THREE.CylinderGeometry(0.005, 0.009, 0.17, 4).translate(0, 0.085, 0), 0, 0.17).rotateZ(0.62).rotateY(-a), Math.cos(a) * 0.29, 0.11, Math.sin(a) * 0.29, jet);
    }
    // bancs, bornes lumineuses, jardinières
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 0.405, z = Math.sin(a) * 0.405;
      p.box(0.14, 0.018, 0.045, x, 0.04, z, C.wood, -a + Math.PI / 2);
      for (const d of [-0.05, 0.05]) p.box(0.016, 0.03, 0.04, x - Math.sin(a) * d, 0.012, z + Math.cos(a) * d, 0x5d6878, -a + Math.PI / 2);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2, x = Math.cos(a) * 0.43, z = Math.sin(a) * 0.43;
      if (i % 2) { p.cyl(0.012, 0.014, 0.08, 6, x, 0.012, z, 0x5d6878); p.cyl(0.016, 0.016, 0.016, 6, x, 0.09, z, 0xffe2a0, true); }
      else { p.box(0.08, 0.05, 0.08, x, 0.012, z, 0x8a8a8a); for (let k = 0; k < 4; k++) p.sphere(0.018, x + (k % 2 ? 0.018 : -0.018), 0.075, z + (k < 2 ? 0.018 : -0.018), [C.pink, C.butter, 0xd84a3e, C.lav][k], 0, 0.8); }
    }
  }
}

/**
 * Toit de la forge médiévale : ardoises posées en rangs, débord sur les pignons et leurs planches de rive, bouts des
 * chevrons sous l'égout, faîtage de tuiles faîtières en selle ; la grande cheminée de pierre (bandeaux, souche plus étroite
 * noircie de suie, solin au passage du toit, chapeau de pierre sur quatre piles) qui fume
 */
function forgeRoof(p: Parts) {
  const x = 0.08, y = 0.36, z = -0.12, w = 0.56, d = 0.42, h = 0.28, ov = 0.09, len = w + 0.16, slate = 0x7f8798;
  roof(p, x, y, z, { w, d, h, color: slate, wall: C.stone, ov, len, courses: true });
  const hd = d / 2, a = Math.atan2(h, hd), sl = Math.hypot(hd, h) + ov;
  // planches de rive le long des pignons, sous le bord des ardoises
  for (const sg of [1, -1]) for (const e of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.014, 0.03, sl).rotateX(sg * a);
    p.add(g, x + e * (len / 2 - 0.004), y + h / 2 - (Math.sin(a) * ov) / 2 - 0.014, z + sg * (hd / 2 + (Math.cos(a) * ov) / 2), C.darkwood);
  }
  // bouts des chevrons qui dépassent sous l'égout, devant et derrière
  for (const sg of [1, -1]) for (let k = 0; k < 7; k++) {
    const cx = x - w / 2 + 0.03 + (k * (w - 0.06)) / 6;
    p.add(new THREE.BoxGeometry(0.018, 0.022, 0.08).rotateX(sg * a), cx, y - 0.02, z + sg * (hd + 0.02), dark(C.darkwood, 0.9));
  }
  // faîtage : tuiles faîtières en selle, l'une après l'autre, plus sombres
  for (let k = 0; k < 9; k++) p.add(new THREE.BoxGeometry(len / 9 - 0.004, 0.034, 0.034).rotateX(Math.PI / 4), x - len / 2 + (k + 0.5) * (len / 9), y + h + 0.038, z, dark(slate, 0.72 + (k % 2) * 0.06));
  // la cheminée : fût de pierre et ses bandeaux, solin, souche plus étroite noircie, chapeau sur quatre piles
  const cx = 0.28, cz = -0.2, stone = C.darkstone;
  p.box(0.14, 0.62, 0.14, cx, 0.04, cz, stone);
  for (const yy of [0.2, 0.42]) p.box(0.15, 0.022, 0.15, cx, yy, cz, dark(stone, 0.85));
  p.box(0.17, 0.02, 0.17, cx, 0.52, cz, 0x5a5a60);
  p.box(0.15, 0.03, 0.15, cx, 0.66, cz, 0x8a857c);
  p.box(0.12, 0.12, 0.12, cx, 0.69, cz, dark(stone, 0.9));
  p.box(0.122, 0.04, 0.122, cx, 0.77, cz, 0x3a3634);
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.022, 0.05, 0.022, cx + u * 0.045, 0.81, cz + v * 0.045, stone);
  p.box(0.16, 0.02, 0.16, cx, 0.86, cz, 0x8a857c);
  p.pyramid(0.15, 0.05, 0.15, cx, 0.88, cz, dark(slate, 0.8));
  smoke(cx, 0.84, cz, 2);
}

/**
 * Appentis de la forge : quatre planches de teintes inégales, disjointes, sur deux chevrons et une sablière, la planche de
 * rive devant, deux pierres qui lestent les planches contre le vent
 */
function forgeLeanTo(p: Parts) {
  const cx = -0.21, cz = 0.24, tilt = 0.22, y = 0.32;
  for (const x of [-0.38, -0.04]) p.add(new THREE.BoxGeometry(0.022, 0.03, 0.34), x, y - 0.03, cz, C.darkwood, 0, false, 0, tilt);
  p.box(0.42, 0.03, 0.03, cx, y - 0.04, 0.36, C.darkwood);
  for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.078, 0.016, 0.32), cx - 0.16 + k * 0.08, y, cz, [C.wood, 0xa07a5a, 0xb89070, 0x9a7458, 0xa8805e][k], 0, false, (k % 2 ? 1 : -1) * 0.02, tilt);
  p.add(new THREE.BoxGeometry(0.42, 0.04, 0.012), cx, y - 0.04, cz + 0.16, dark(C.wood, 0.75), 0, false, 0, tilt);
  for (const [dx, dz] of [[-0.1, 0.02], [0.09, -0.06]]) p.sphere(0.022, cx + dx, y + 0.02 - dz * Math.sin(tilt), cz + dz, C.darkstone, 0, 0.6);
}

function workshop(p: Parts, age: number, o: ModelOpts) {
  if (age === 0 && hasModel('p_roof')) {
    // atelier du tailleur de pierre : appentis de bois, établi dessous, meule, blocs à tailler, rondins, éclats au sol (pas de
    // disque de terre sous l'atelier : le pré se voit entre les taches de terre battue)
    attach(['p_roof'], 0, 0.36, -0.22, -0.26, 0, toWood, 0.6);
    attach(['p_workbench'], 0, 0.24, 0.02, 0.04, 0, toWood);
    attach(['p_grind'], 0, 0.2, 0.28, -0.18, -0.7, toWood);
    attach(['p_stone'], 0, 0.12, 0.3, 0.24, 0.4);
    attach(['p_stone'], 0, 0.09, 0.16, 0.34, 1.2);
    attach(['p_logs'], 0, 0.26, -0.26, 0.28, 0.35);
    for (let i = 0; i < 8; i++) p.sphere(0.016, 0.05 + Math.cos(i * 2.3) * 0.12, 0.008, 0.26 + Math.sin(i * 2.3) * 0.06, i % 2 ? C.stone : C.darkstone, 0, 0.5);
    // peau étalée où sèchent les outils de silex taillés, haches emmanchées, billot du tailleur, lances, foyer
    p.add(new THREE.CircleGeometry(0.09, 7).rotateX(-Math.PI / 2).scale(1.3, 1, 0.9), -0.3, 0.012, 0.0, C.hide);
    for (let k = 0; k < 5; k++) p.add(new THREE.ConeGeometry(0.012, 0.035, 3).rotateZ(Math.PI / 2), -0.36 + k * 0.03, 0.02, -0.01 + (k % 2) * 0.03, k % 2 ? C.darkstone : 0x6a6660, k);
    for (const z of [-0.08, -0.13]) { p.add(new THREE.BoxGeometry(0.1, 0.008, 0.008), -0.22, 0.02, z, C.wood, 0.3); p.box(0.025, 0.02, 0.03, -0.18, 0.012, z - 0.012, C.darkstone, 0.3); }
    p.cyl(0.04, 0.045, 0.06, 7, -0.06, 0, -0.38, C.wood); p.cyl(0.038, 0.038, 0.004, 7, -0.06, 0.06, -0.38, 0xd8b88a);
    spears(p, 0.4, -0.05, 1.4, 3);
    hearth(p, 0.38, 0.4);
    // le tailleur assis à l'établi, l'apprenti qui le regarde ; éclats de débitage tout autour, rognons de silex bruts en
    // tas, outils finis sur leur peau, coupe-vent de branchages au fond, sol piétiné
    trampled(p, 0.02, 0.16, 0.26, 690, 0);
    caveSeated(p, 0.02, 0.17, Math.PI, 3);
    caveFolk(p, -0.36, 0.16, 1.9, 2);
    for (let i = 0; i < 18; i++) {
      const h = (k: number) => hash2(i, k, 691), a = h(1) * 6.283, d = 0.05 + h(2) * 0.16;
      p.add(new THREE.OctahedronGeometry(0.006 + h(3) * 0.006, 0).scale(1.4, 0.35, 1), 0.04 + Math.cos(a) * d, 0.009, 0.2 + Math.sin(a) * d * 0.7, h(4) > 0.5 ? FLINT : 0x8a8478, a);
    }
    for (let k = 0; k < 5; k++) p.add(new THREE.DodecahedronGeometry(0.022 - k * 0.002, 0), 0.43 + (k % 2) * 0.03 - 0.015, 0.02 + (k > 2 ? 0.025 : 0), 0.13 + (k % 3) * 0.025, k % 2 ? 0x4a4640 : 0x6a6458, k);
    flintKit(p, -0.02, 0.42, 0.1);
    branchFence(p, 0.08, -0.46, 0.44, -0.42, 692, 0.14);
    const busy = [[-0.22, -0.26, 0.2], [0.02, 0.1, 0.2], [0.28, -0.18, 0.1], [0.24, 0.28, 0.1], [-0.26, 0.28, 0.14], [-0.3, 0, 0.1], [-0.06, -0.38, 0.06], [0.4, -0.05, 0.06], [0.38, 0.4, 0.1]];
    campGround(p, 633, busy, null);
    // autour : éclats de silex jusque dans l'herbe, rognons et cailloux, souche, fougères au pied du coupe-vent, fagot
    workGround(p, 642, busy, { patches: 3, flints: 16, pebbles: 6, stumps: 1, ferns: 5, fagots: 1 });
  } else if (age === 0) {
    p.cone(0.38, 0.5, 5, -0.12, 0, -0.1, C.hide);
    p.box(0.16, 0.1, 0.12, 0.28, 0, 0.2, C.darkstone); p.box(0.1, 0.06, 0.08, 0.28, 0.1, 0.2, C.stone);
    p.box(0.04, 0.34, 0.04, -0.34, 0, 0.3, C.wood); p.box(0.04, 0.34, 0.04, 0.0, 0, 0.3, C.wood); p.box(0.4, 0.03, 0.03, -0.17, 0.32, 0.3, C.wood);
    p.box(0.1, 0.1, 0.02, -0.12, 0, 0.12, C.win, 0, true);
  } else if (age === 1) {
    // atelier du potier : maison de terre au toit de tuiles et son auvent, étagères de pots qui sèchent, le potier à son tour,
    // fosse d'argile et auge, four en ruche qui rougeoie et son bois, amphores couchées et debout, tessons, étal des vases
    const clay = 0xb8704e, raw = 0xd9b48a, mud = 0xe6d2ae;
    // pas de disque de terre sous l'atelier : taches de terre battue et d'argile dans le pré, tessons, cailloux, touffes
    workGround(p, 654, [[-0.14, -0.3, 0.2], [0.31, -0.24, 0.16], [-0.02, 0.08, 0.1], [-0.33, 0.39, 0.08], [0.16, 0.22, 0.14]], { patches: 8, chips: 8, chip: clay, pebbles: 4, ferns: 2 });
    for (const [x, z, r] of [[-0.3, 0.22, 0.12], [0.0, 0.08, 0.09], [0.3, -0.1, 0.08]]) p.add(new THREE.CircleGeometry(r, 8).rotateX(-Math.PI / 2), x, 0.004, z, dark(clay, 1.08));
    p.box(0.6, 0.22, 0.24, -0.14, 0.01, -0.33, mud);
    dressBack(p, 1, -0.14, -0.33, 0.6, 0.24, 0.01, 0.23, 56, 2, 0.54, 0xc8a070);
    roof(p, -0.14, 0.23, -0.33, { w: 0.6, d: 0.24, h: 0.1, color: C.terracotta, wall: mud, tiles: true, ov: 0.03 });
    p.box(0.1, 0.15, 0.01, 0.06, 0.01, -0.206, 0x5a4434);
    tiledShed(p, -0.14, 0.205, -0.13, 0.6, 0.16, -0.3);
    for (const x of [-0.42, 0.14]) p.box(0.02, 0.18, 0.02, x, 0.01, -0.06, C.darkwood);
    // étagères sous l'auvent, chargées de pots crus et cuits
    for (const y of [0.06, 0.13]) {
      p.box(0.36, 0.01, 0.05, -0.21, y, -0.185, C.wood);
      for (let i = 0; i < 6; i++) {
        const x = -0.36 + i * 0.06, c = (i + y * 10) % 3 < 1 ? clay : raw;
        if (i % 2) p.cyl(0.014, 0.018, 0.034, 6, x, y + 0.01, -0.185, c);
        else { p.sphere(0.018, x, y + 0.028, -0.185, c, 0, 0.9); p.cyl(0.008, 0.01, 0.014, 6, x, y + 0.04, -0.185, c); }
      }
    }
    for (const x of [-0.39, -0.03]) p.box(0.012, 0.14, 0.04, x, 0.01, -0.185, C.darkwood);
    // le potier à son tour : il tourne un vase, la roue lancée du pied (dessiné à 1/1,6 d'un habitant, il est ramené à sa
    // taille avec sa roue, quand l'atelier grandit aussi)
    const wx = -0.02, wz = 0.06;
    lifeSize(p, wx, 0.01, wz + 0.04, () => {
      p.cyl(0.035, 0.04, 0.02, 8, wx, 0.01, wz, C.darkwood); p.cyl(0.006, 0.006, 0.03, 4, wx, 0.03, wz, C.darkwood);
      p.cyl(0.04, 0.04, 0.008, 10, wx, 0.055, wz, C.wood);
      p.cyl(0.016, 0.022, 0.036, 8, wx, 0.063, wz, raw); p.cyl(0.019, 0.016, 0.008, 8, wx, 0.099, wz, raw);
      p.cyl(0.02, 0.02, 0.04, 6, wx, 0.01, wz + 0.08, C.wood);
      p.box(0.034, 0.042, 0.024, wx, 0.05, wz + 0.082, 0xc8a070);
      p.box(0.02, 0.02, 0.02, wx, 0.092, wz + 0.08, 0xe8b894); p.box(0.022, 0.007, 0.022, wx, 0.112, wz + 0.08, 0x4a3426);
      for (const d of [-1, 1]) { p.box(0.008, 0.008, 0.045, wx + d * 0.016, 0.075, wz + 0.05, 0xe8b894); p.box(0.01, 0.022, 0.012, wx + d * 0.01, 0.03, wz + 0.05, 0x6a5440); }
    }, 1.6);
    // fosse d'argile, motte, pelle plantée, auge d'eau
    p.cyl(0.11, 0.1, 0.012, 9, -0.3, 0.005, 0.22, 0x8a5038);
    p.sphere(0.06, -0.33, 0.025, 0.2, clay, 0, 0.6); p.sphere(0.03, -0.24, 0.02, 0.25, dark(clay, 0.9), 0, 0.7);
    p.add(new THREE.BoxGeometry(0.008, 0.13, 0.008), -0.22, 0.075, 0.16, C.wood, 0, false, 0.35); p.box(0.03, 0.04, 0.006, -0.2, 0.01, 0.16, C.metal, 0, false, 0.35);
    p.box(0.14, 0.04, 0.06, -0.33, 0.01, 0.39, C.wood); waterRect(p, -0.33, 0.046 + 0.004, 0.39, 0.12, 0.045, 0, false);
    // le four en ruche : cerclage de brique, gueule qui rougeoie, cheminée qui fume ; le bois de chauffe à côté
    p.cyl(0.11, 0.12, 0.12, 10, 0.31, 0.01, -0.28, 0xb4624a);
    p.sphere(0.11, 0.31, 0.13, -0.28, 0xa8573f, 1, 0.75);
    for (const y of [0.05, 0.1]) p.add(new THREE.TorusGeometry(0.116, 0.007, 4, 12).rotateX(Math.PI / 2), 0.31, y, -0.28, dark(0xb4624a, 0.82));
    p.cyl(0.025, 0.03, 0.07, 6, 0.31, 0.19, -0.28, 0x8a4a38);
    p.box(0.08, 0.065, 0.015, 0.31, 0.01, -0.172, 0x5a3426); p.box(0.055, 0.045, 0.012, 0.31, 0.012, -0.166, C.flame, 0, true);
    smoke(0.31, 0.27, -0.28, 1);
    for (let k = 0; k < 7; k++) log(p, 0.16, 0.016, 0.31, 0.01 + (k > 3 ? 0.03 : 0), -0.11 + (k % 4) * 0.034 + (k > 3 ? 0.017 : 0));
    // planche où sèchent les pots crus, sur deux pierres
    for (const x of [0.06, 0.26]) p.box(0.04, 0.03, 0.05, x, 0.01, 0.22, C.stone);
    p.box(0.26, 0.012, 0.06, 0.16, 0.04, 0.22, C.wood);
    for (let i = 0; i < 5; i++) { const x = 0.06 + i * 0.05; if (i % 2) p.cyl(0.016, 0.01, 0.014, 7, x, 0.052, 0.22, raw); else p.cyl(0.012, 0.016, 0.03, 6, x, 0.052, 0.22, raw); }
    // amphores couchées en pile, d'autres debout ; tessons au rebut
    for (const [x, y, z] of [[0.34, 0.03, 0.06], [0.34, 0.03, 0.11], [0.34, 0.03, 0.16], [0.34, 0.068, 0.085], [0.34, 0.068, 0.135]]) {
      p.add(new THREE.CylinderGeometry(0.02, 0.012, 0.09, 7).rotateZ(Math.PI / 2), x, y, z, clay);
      p.add(new THREE.CylinderGeometry(0.008, 0.01, 0.03, 6).rotateZ(Math.PI / 2), x - 0.058, y, z, clay);
    }
    attach(['a_amphora'], 0, 0.06, 0.42, 0.3);
    attach(['a_amphora'], 0, 0.055, 0.36, 0.38, 0.6);
    for (let i = 0; i < 9; i++) p.add(new THREE.TetrahedronGeometry(0.014, 0), -0.4 + Math.cos(i * 2.4) * 0.035, 0.016, -0.04 + Math.sin(i * 2.4) * 0.03, i % 2 ? clay : dark(clay, 0.85), i);
    // l'étal des vases au bord de la rue
    p.box(0.22, 0.012, 0.08, -0.02, 0.07, 0.4, C.wood); for (const d of [-0.09, 0.09]) p.box(0.012, 0.06, 0.06, -0.02 + d, 0.01, 0.4, C.darkwood);
    if (attach(['a_vases'], 0, 0.16, -0.02, 0.4)) lift(0.082);
    else for (let i = 0; i < 4; i++) p.cyl(0.014, 0.018, 0.05, 7, -0.09 + i * 0.045, 0.082, 0.4, i % 2 ? clay : 0x2f3a44);
    attach(['a_jug'], 0, 0.05, 0.12, 0.42);
    // le sol de l'atelier : terre foncée détrempée de barbotine autour du tour et de la fosse, traces de pas vers l'étal
    for (const [x, z, r, k] of [[-0.02, 0.1, 0.1, 0.62], [-0.2, 0.3, 0.07, 0.66], [0.2, 0.34, 0.06, 0.7], [0.4, -0.02, 0.07, 0.72], [-0.42, 0.06, 0.06, 0.7], [0.1, -0.02, 0.06, 0.68]])
      p.add(new THREE.CircleGeometry(r, 7).rotateX(-Math.PI / 2).scale(1.3, 1, 0.8), x, 0.0045 + k * 0.001, z, dark(C.dirt, k), x * 7);
    for (let k = 0; k < 6; k++) p.add(new THREE.CircleGeometry(0.01, 5).rotateX(-Math.PI / 2).scale(0.7, 1, 1.4), -0.1 + (k % 2) * 0.03 + k * 0.012, 0.0065, 0.2 + k * 0.045, dark(C.dirt, 0.5), 0.2);
    // un second banc de travail : planche sur tréteaux, pains d'argile, boudins, estèque et fil à couper
    p.box(0.15, 0.012, 0.05, 0.14, 0.05, 0.035, C.wood);
    for (const x of [0.08, 0.2]) p.box(0.012, 0.04, 0.04, x, 0.01, 0.035, C.darkwood);
    for (const [x, z] of [[0.1, 0.03], [0.14, 0.045]]) p.box(0.03, 0.018, 0.022, x, 0.062, z, clay, x * 9);
    p.add(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 5).rotateZ(Math.PI / 2), 0.18, 0.07, 0.03, clay, 0.3);
    p.box(0.02, 0.003, 0.012, 0.19, 0.064, 0.05, C.wood, 0.5);
    // tas d'argile brute et pains empilés en pyramide, un fil pour les couper
    p.sphere(0.035, 0.24, 0.012, 0.34, dark(clay, 0.95), 0, 0.55); p.sphere(0.02, 0.28, 0.01, 0.33, clay, 0, 0.6);
    for (const [x, y, z] of [[0.2, 0.012, 0.275], [0.246, 0.012, 0.28], [0.222, 0.03, 0.278]]) p.box(0.04, 0.018, 0.03, x, y, z, clay, 0.1);
    // bassine d'eau où le potier trempe ses mains, éponge posée sur le bord
    p.cyl(0.04, 0.032, 0.03, 9, -0.12, 0.012, 0.29, 0x9a6a44); waterPool(p, -0.12, 0.012 + 0.03, 0.29, 0.034, 8, false);
    p.sphere(0.012, -0.095, 0.045, 0.3, 0xe8d8a8, 0, 0.6);
    // rangée de jarres et de pots crus qui sèchent sur des planches posées à terre, le long du bord gauche
    for (const z of [0.0, 0.17]) { p.box(0.05, 0.008, 0.12, -0.44, 0.012, z + 0.06, C.wood); }
    for (let i = 0; i < 8; i++) {
      const z = 0.01 + i * 0.02 + (i > 3 ? 0.04 : 0), c = i % 3 === 0 ? clay : raw;
      if (i % 2) { p.sphere(0.017, -0.44, 0.032, z, c, 0, 0.9); p.cyl(0.008, 0.01, 0.014, 6, -0.44, 0.044, z, c); }
      else p.cyl(0.012, 0.016, 0.035, 6, -0.44, 0.02, z, c);
    }
    // pots qui sèchent à l'air sur le muret du fond, à côté du four : jarre au col haut, cruche, bol
    p.cyl(0.02, 0.026, 0.07, 7, 0.45, 0.012, 0.19, clay); p.cyl(0.011, 0.015, 0.03, 6, 0.45, 0.082, 0.19, clay);
    p.cyl(0.018, 0.012, 0.03, 7, 0.4, 0.012, 0.22, raw); p.cyl(0.02, 0.012, 0.016, 7, 0.45, 0.012, 0.0, raw);
    // tessons, boulettes d'argile et copeaux de tournassage éparpillés
    for (let i = 0; i < 14; i++) {
      const h = (k: number) => hash2(i, k, 811), x = (h(1) * 2 - 1) * 0.44, z = (h(2) * 2 - 1) * 0.44;
      if (Math.hypot(x - 0.31, z + 0.28) < 0.15 || (z < -0.2 && x > -0.45 && x < 0.17)) continue;
      if (i % 3 === 0) p.sphere(0.009 + h(3) * 0.005, x, 0.016, z, i % 2 ? clay : raw, 0, 0.55);
      else if (i % 3 === 1) p.add(new THREE.TetrahedronGeometry(0.009 + h(3) * 0.006, 0).scale(1.4, 0.4, 1), x, 0.016, z, i % 2 ? clay : dark(clay, 0.8), h(4) * 6);
      else p.box(0.03 + h(3) * 0.02, 0.002, 0.004, x, 0.0135, z, raw, h(4) * 6);
    }
    for (let i = 0; i < 6; i++) p.add(new THREE.TorusGeometry(0.012, 0.0025, 3, 6, Math.PI * 1.5).rotateX(Math.PI / 2), -0.06 + i * 0.018, 0.0145 + (i % 2) * 0.002, 0.14 + (i % 3) * 0.01, dark(raw, 0.95), i);
  } else if (age === 2) {
    // forge : maison de pierre au toit d'ardoise et grande cheminée, appentis où rougeoie le foyer, enclume et tonneau devant
    p.box(0.58, 0.04, 0.44, 0.08, 0, -0.12, C.darkstone); p.box(0.56, 0.32, 0.42, 0.08, 0.04, -0.12, C.stone);
    forgeRoof(p);
    p.box(0.12, 0.2, 0.02, 0.16, 0.04, 0.1, C.door); p.box(0.09, 0.08, 0.02, -0.06, 0.16, 0.1, C.win, 0, true);
    dressBack(p, 2, 0.08, -0.12, 0.56, 0.42, 0.04, 0.36, 64, 1, 0.54);
    // l'appareil de pierre, les chaînages d'angle, les volets, l'enseigne au fer à cheval
    stones(p, 0.08, 0.09, 0.56, 0.04, 0.36, 0, dark(C.stone, 0.88), 0.5, 700);
    stones(p, 0.36, -0.12, 0.42, 0.04, 0.36, Math.PI / 2, dark(C.stone, 0.88), 0.5, 701);
    for (const x of [-0.2, 0.36]) quoins(p, x, 0.09, 0.04, 0.36, x < 0 ? -1 : 1, 1);
    for (const s of [-1, 1]) p.box(0.03, 0.08, 0.008, -0.06 + s * 0.06, 0.16, 0.112, 0x5a6a4a);
    p.box(0.008, 0.008, 0.08, 0.3, 0.3, 0.13, C.darkwood); p.box(0.004, 0.04, 0.004, 0.33, 0.27, 0.17, 0x3c3c40);
    p.add(new THREE.TorusGeometry(0.022, 0.006, 4, 10, Math.PI * 1.4), 0.33, 0.235, 0.17, 0x55595f, 0, false, Math.PI * 0.8);
    // appentis de planches sur deux poteaux
    for (const x of [-0.38, -0.04]) p.box(0.03, 0.3, 0.03, x, 0, 0.36, C.darkwood);
    forgeLeanTo(p);
    // foyer maçonné, braises, hotte
    p.box(0.2, 0.12, 0.14, -0.22, 0, 0.17, C.darkstone); p.box(0.14, 0.02, 0.09, -0.22, 0.12, 0.17, C.flame, 0, true);
    p.pyramid(0.17, 0.13, 0.13, -0.22, 0.18, 0.15, 0x6f6a64);
    // enclume sur billot, tonneau d'eau
    p.cyl(0.04, 0.045, 0.07, 7, 0.08, 0, 0.32, C.darkwood); p.box(0.09, 0.03, 0.04, 0.08, 0.07, 0.32, 0x55595f); p.box(0.04, 0.02, 0.03, 0.135, 0.08, 0.32, 0x55595f);
    p.cyl(0.045, 0.04, 0.09, 8, 0.24, 0, 0.3, 0x9a6a44); waterPool(p, 0.24, 0.09 + 0.005, 0.3, 0.04, 8, false);
    // le râtelier d'outils contre le mur
    p.box(0.012, 0.16, 0.012, -0.32, 0.04, 0.1, C.darkwood); p.box(0.12, 0.012, 0.012, -0.32, 0.16, 0.1, C.darkwood);
    for (let k = 0; k < 3; k++) p.box(0.006, 0.1, 0.006, -0.36 + k * 0.04, 0.06, 0.106, 0x55595f);
    // la vie de la forge : sol de terre battue noirci de scories, la flamme qui danse sur les braises, le grand soufflet de
    // cuir et sa perche, le forgeron qui frappe et les étincelles, l'apprenti au soufflet, pinces et marteaux sur l'enclume,
    // le bac de trempe, la meule à aiguiser, le tas de charbon, les barres de fer, les fers à cheval pendus, une roue cerclée
    // qui attend, le cheval attaché qui attend d'être ferré
    const iron = 0x4a4a4e;
    trampled(p, -0.06, 0.3, 0.3, 860);
    for (let i = 0; i < 10; i++) p.sphere(0.008, -0.2 + hash2(i, 1, 861) * 0.4, 0.004, 0.2 + hash2(i, 2, 861) * 0.25, 0x2a2826, 0, 0.5);
    flame(-0.22, 0.13, 0.17, 0.75);
    for (let k = 0; k < 5; k++) p.add(new THREE.DodecahedronGeometry(0.012, 0), -0.27 + k * 0.025, 0.128, 0.15 + (k % 2) * 0.03, k % 2 ? 0xff7a2a : 0x8a2a14, k, k % 2 === 1);
    // soufflet : deux planches en poire, le cuir plissé, la buse vers le foyer, la perche et sa chaîne
    for (const y of [0.02, 0.07]) p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 7).scale(1, 1, 1.5), -0.4, y, 0.26, C.wood);
    for (let k = 0; k < 3; k++) p.add(new THREE.CylinderGeometry(0.046 - k * 0.002, 0.046 - k * 0.002, 0.014, 7).scale(1, 1, 1.5), -0.4, 0.032 + k * 0.014, 0.26, k % 2 ? 0x5a3a24 : 0x6a4a30);
    p.add(new THREE.CylinderGeometry(0.006, 0.01, 0.08, 5).rotateX(Math.PI / 2), -0.37, 0.045, 0.2, iron, 0.5);
    p.add(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 4).translate(0, 0.18, 0), -0.46, 0, 0.32, C.darkwood, 0, false, -0.7);
    p.box(0.003, 0.08, 0.003, -0.41, 0.1, 0.27, 0x3c3c40);
    figure(p, -0.44, 0.36, 0x6a5a4a, 0.5, false, 0x8a5a3a);
    // le forgeron au tablier de cuir qui frappe le fer rouge, les étincelles ; marteaux et pinces sur le billot
    figure(p, 0.08, 0.42, 0x5a4a3a, Math.PI, false, 0x2a2420, 'cheer');
    p.box(0.04, 0.05, 0.012, 0.08, 0.06, 0.398, 0x6a4a30);
    p.box(0.03, 0.008, 0.012, 0.06, 0.1, 0.32, 0xff7a2a, 0, true);
    for (let k = 0; k < 6; k++) p.add(new THREE.OctahedronGeometry(0.004, 0), 0.06 + Math.cos(k * 1.9) * 0.04, 0.12 + (k % 3) * 0.02, 0.32 + Math.sin(k * 1.9) * 0.03, 0xffc060, 0, true);
    p.add(new THREE.BoxGeometry(0.006, 0.006, 0.07), 0.13, 0.102, 0.3, iron, 0.4); p.box(0.02, 0.012, 0.012, 0.15, 0.1, 0.27, iron);
    // bac de trempe plein, meule sur son bâti, charbon, barres de fer
    p.box(0.16, 0.05, 0.07, -0.2, 0, 0.45, C.darkwood); waterRect(p, -0.2, 0.052, 0.45, 0.14, 0.05, 0, false);
    p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10).rotateX(Math.PI / 2), 0.4, 0.09, 0.14, 0xa8a296);
    for (const s of [-1, 1]) p.box(0.012, 0.09, 0.012, 0.4 + s * 0.03, 0, 0.14, C.darkwood);
    p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 4).rotateZ(Math.PI / 2), 0.4, 0.09, 0.14, iron);
    p.box(0.03, 0.03, 0.03, 0.4, 0.035, 0.18, 0x9a6a44);
    p.cone(0.07, 0.06, 7, -0.42, 0, 0.02, 0x24221f); p.cone(0.04, 0.04, 6, -0.36, 0, 0.0, 0x2e2c28);
    for (let k = 0; k < 5; k++) p.box(0.12, 0.006, 0.006, 0.24, 0.004 + (k > 2 ? 0.006 : 0), 0.46 + (k % 3) * 0.009, 0x5a5a60);
    // fers à cheval pendus à la planche du mur, roue cerclée appuyée, le cheval attaché à son anneau
    p.box(0.14, 0.04, 0.008, -0.06, 0.24, 0.104, C.darkwood);
    for (let k = 0; k < 4; k++) p.add(new THREE.TorusGeometry(0.01, 0.003, 3, 6, Math.PI * 1.4), -0.11 + k * 0.032, 0.25, 0.11, iron, 0, false, Math.PI * 0.8);
    p.add(new THREE.TorusGeometry(0.06, 0.008, 4, 12), 0.38, 0.065, -0.02, 0x7a5636, Math.PI / 2 - 0.2, false, 0, 0.15);
    p.add(new THREE.TorusGeometry(0.062, 0.003, 3, 12), 0.384, 0.065, -0.02, iron, Math.PI / 2 - 0.2, false, 0, 0.15);
    for (let k = 0; k < 3; k++) p.add(new THREE.BoxGeometry(0.004, 0.12, 0.004), 0.38, 0.065, -0.02, 0x7a5636, Math.PI / 2 - 0.2, false, (k * Math.PI) / 3, 0.15);
    lifeSize(p, 0.44, 0, 0.38, () => {
      const hx = 0.44, hz = 0.38, coat = 0x7a4a2a;
      p.box(0.05, 0.06, 0.15, hx, 0.065, hz, coat);
      for (const [u, w] of [[-0.016, -0.05], [0.016, -0.05], [-0.016, 0.05], [0.016, 0.05]]) p.box(0.014, 0.07, 0.014, hx + u, 0, hz + w, dark(coat, 0.8));
      p.add(new THREE.BoxGeometry(0.03, 0.07, 0.03), hx, 0.13, hz - 0.08, coat, 0, false, 0, 0.5);
      p.box(0.03, 0.03, 0.06, hx, 0.15, hz - 0.11, coat);
      p.box(0.012, 0.05, 0.03, hx, 0.11, hz - 0.06, 0x2a2018);
      p.add(new THREE.BoxGeometry(0.008, 0.07, 0.008), hx, 0.07, hz + 0.08, 0x2a2018, 0, false, 0, -0.5);
    }, 1.35);
  } else if (age === 3) {
    // usine de brique : grande halle aux toits en dents de scie vitrés, haute cheminée cerclée, bureaux à l'avant ; et sa cour
    sink(0.012);
    const brick = 0xa85e50, hx = -0.08, hz = -0.16, W = 0.62, D = 0.42, H = 0.24;
    p.box(W, H, D, hx, 0.012, hz, brick);
    dressBack(p, 3, hx, hz, W, D, 0.012, 0.252, 73, 2, 0);
    stones(p, hx, hz + D / 2, W, 0.012, H, 0, dark(brick, 0.86), 0.45, 370);
    stones(p, hx - W / 2, hz, D, 0.012, H, -Math.PI / 2, dark(brick, 0.86), 0.45, 371);
    for (const x of [hx - W / 2, hx + W / 2]) quoins(p, x, hz + D / 2, 0.012, H, x < hx ? -1 : 1, 1, 0xd8d0c0);
    p.box(W + 0.02, 0.02, D + 0.02, hx, H, hz, 0xd8d0c0);
    for (let i = 0; i < 4; i++) {
      const x = hx - W / 2 + (i + 0.5) * (W / 4);
      p.add(new THREE.BoxGeometry(W / 4 + 0.01, 0.012, D + 0.02).translate(0, 0.045, 0), x, H + 0.01, hz, 0x5d6878, 0, false, 0.5);
      p.box(0.01, 0.085, D, x + W / 8 - 0.004, H + 0.012, hz, C.glass, 0, true);
      for (let k = 0; k < 4; k++) p.box(0.012, 0.085, 0.008, x + W / 8 - 0.002, H + 0.012, hz - D / 2 + (k + 0.5) * (D / 4), 0x3c4a54);
    }
    windows(p, [hx - 0.22, hx - 0.07, hx + 0.22], 0.08, hz + D / 2 + 0.01, 0.08, 0.1, 0xd8d0c0);
    p.box(0.13, 0.17, 0.016, hx + 0.08, 0.012, hz + D / 2 + 0.006, 0x4a5a64); for (let y = 0.04; y < 0.17; y += 0.03) p.box(0.13, 0.004, 0.018, hx + 0.08, y, hz + D / 2 + 0.008, 0x3a4a54);
    p.add(new THREE.BoxGeometry(0.18, 0.01, 0.08), hx + 0.08, 0.2, hz + D / 2 + 0.04, 0x5d6878, 0, false, 0, 0.25);
    // haute cheminée de brique cerclée de fer, qui fume
    p.cyl(0.035, 0.055, 0.86, 10, 0.3, 0.012, -0.34, brick);
    for (const y of [0.3, 0.55, 0.78]) p.cyl(0.046 - y * 0.012, 0.046 - y * 0.012, 0.014, 10, 0.3, y, -0.34, 0x3c3c40);
    p.cyl(0.045, 0.04, 0.03, 10, 0.3, 0.86, -0.34, 0xd8d0c0);
    smoke(0.3, 0.92, -0.34, 2);
    // bureaux sur deux niveaux, enseigne
    p.box(0.22, 0.3, 0.16, -0.3, 0.012, 0.12, 0xd8c8a8); p.box(0.24, 0.02, 0.18, -0.3, 0.31, 0.12, 0x5d6878);
    windows(p, [-0.35, -0.25], 0.06, 0.205, 0.05, 0.07, C.white); windows(p, [-0.35, -0.25], 0.19, 0.205, 0.05, 0.07, C.white);
    p.box(0.2, 0.045, 0.01, -0.3, 0.33, 0.12, C.cream); for (let k = 0; k < 5; k++) p.box(0.022, 0.025, 0.004, -0.37 + k * 0.035, 0.34, 0.127, 0x3c3530);
    const tx = 0.36, tz = -0.3;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add(new THREE.BoxGeometry(0.014, 0.32, 0.014).translate(0, 0.16, 0), tx + dx * 0.05, 0.012, tz + 0.18 + dz * 0.05, 0x4a5560, 0, false, -dx * 0.08, dz * 0.08);
    p.cyl(0.075, 0.075, 0.1, 10, tx, 0.32, tz + 0.18, 0x8a6a4a); for (const y of [0.34, 0.39]) p.cyl(0.077, 0.077, 0.008, 10, tx, y, tz + 0.18, 0x4a4a4a);
    p.cone(0.085, 0.05, 10, tx, 0.42, tz + 0.18, 0x5d6878);
    for (let i = 0; i < 9; i++) p.box(0.1, 0.008, 0.02, 0.4, 0.012, -0.05 + i * 0.06, C.darkwood);
    for (const s of [-1, 1]) p.box(0.006, 0.01, 0.52, 0.4 + s * 0.03, 0.02, 0.19, C.metal);
    p.box(0.08, 0.07, 0.17, 0.4, 0.04, 0.24, 0x8a3a2e); p.box(0.085, 0.01, 0.18, 0.4, 0.11, 0.24, 0x5a2a22);
    for (const d of [-0.05, 0.05]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(Math.PI / 2), 0.4 + s * 0.035, 0.03, 0.24 + d, 0x2a2a2a);
    for (const [x, z, r] of [[0.15, 0.3, 0], [0.22, 0.34, 0.5], [0.17, 0.38, 1.1]]) p.box(0.06, 0.05, 0.06, x, 0.012, z, 0xb48a5e, r);
    for (const [x, z] of [[-0.05, 0.36], [0.02, 0.38]]) { p.cyl(0.026, 0.026, 0.06, 8, x, 0.012, z, 0x6a7a8a); p.cyl(0.027, 0.027, 0.006, 8, x, 0.04, z, 0x3c3c40); }
    p.cone(0.11, 0.09, 8, -0.36, 0.012, 0.3, 0x2a2826);
    p.box(0.012, 0.16, 0.012, -0.32, 0.012, 0.44, 0x3c4a44); p.box(0.012, 0.16, 0.012, -0.12, 0.012, 0.44, 0x3c4a44);
    p.box(0.22, 0.05, 0.01, -0.22, 0.14, 0.44, C.cream); for (let k = 0; k < 5; k++) p.box(0.022, 0.025, 0.004, -0.29 + k * 0.035, 0.152, 0.447, 0x3c3530);
    p.cyl(0.005, 0.007, 0.2, 5, 0.06, 0.012, 0.44, 0x3c4a44); p.box(0.025, 0.03, 0.025, 0.06, 0.21, 0.44, 0xffe2a0, 0, true);
    // la cour pavée, la grille sur la rue de part et d'autre du portail et ses deux vantaux ouverts
    cobbles(p, -0.48, 0.06, 0.33, 0.47, 0x9d9890, 0.012, 372, 0.06, 0.045);
    for (const [x0, x1] of [[-0.48, -0.33], [-0.11, 0.33]] as number[][]) {
      p.box(x1 - x0, 0.03, 0.03, (x0 + x1) / 2, 0.012, 0.46, 0xa85e50);
      for (let x = x0 + 0.02; x < x1 - 0.01; x += 0.03) p.add(slab(0.006, 0.09, 0.006, F_PZ | F_NZ | F_PX | F_NX), x, 0.087, 0.46, 0x3c4a44);
      p.box(x1 - x0, 0.006, 0.006, (x0 + x1) / 2, 0.12, 0.46, 0x3c4a44);
    }
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.1, 0.11, 0.006), -0.22 + s * 0.13, 0.067, 0.42, 0x3c4a44, s * 0.9);
    // la potence de chargement devant la halle, la caisse qui pend au palan ; les lanterneaux de la halle qui fument
    p.box(0.016, 0.3, 0.016, 0.22, 0.012, 0.1, 0x4a5560); p.box(0.016, 0.016, 0.16, 0.22, 0.3, 0.16, 0x4a5560);
    p.add(new THREE.BoxGeometry(0.01, 0.01, 0.17), 0.22, 0.22, 0.13, 0x4a5560, 0, false, 0, -0.8);
    p.box(0.003, 0.1, 0.003, 0.22, 0.2, 0.23, 0x2a2a2a); p.box(0.05, 0.045, 0.05, 0.22, 0.155, 0.23, 0xb48a5e);
    for (const x of [hx - 0.16, hx + 0.16]) { p.cyl(0.018, 0.018, 0.05, 6, x, H + 0.1, hz - 0.1, 0x5d6878); p.cone(0.025, 0.02, 6, x, H + 0.15, hz - 0.1, 0x3c3c40); smoke(x, H + 0.2, hz - 0.1, 0); }
    // l'horloge des bureaux, la sirène sur le toit de la halle
    p.add(new THREE.CircleGeometry(0.025, 10), -0.3, 0.27, 0.2045, C.white); p.add(new THREE.RingGeometry(0.025, 0.031, 10), -0.3, 0.27, 0.205, 0x3c3c40);
    p.box(0.002, 0.018, 0.003, -0.3, 0.27, 0.207, 0x1e1e22); p.box(0.012, 0.002, 0.003, -0.295, 0.27, 0.207, 0x1e1e22);
    p.cyl(0.004, 0.004, 0.08, 4, hx - W / 2 + 0.05, H + 0.02, hz + 0.1, 0x3c3c40); p.cone(0.018, 0.03, 6, hx - W / 2 + 0.05, H + 0.1, hz + 0.1, 0x8a8f96);
    // la sortie des ouvriers à la grille, le contremaître en chapeau melon, le charretier et son cheval attelé au fardier
    for (const [x, z, c, r] of [[-0.2, 0.36, 0x3a4a6a, 0.2], [-0.26, 0.3, 0x5a4a3a, -0.4], [-0.14, 0.28, 0x4a5a4a, 0.6], [0.0, 0.16, 0x2a2a30, -1.2]] as number[][]) figure(p, x, z, c, r, false, r < -1 ? 0x1e1e22 : 0x4a3426);
    p.box(0.16, 0.025, 0.08, 0.06, 0.05, 0.3, 0x6f5640);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 8).rotateX(Math.PI / 2), 0.06, 0.047, 0.3 + s * 0.045, 0x3c2a20);
    for (const [x, r] of [[0.02, 0.2], [0.09, -0.3]] as number[][]) p.box(0.05, 0.04, 0.05, x, 0.075, 0.3, 0xb48a5e, r);
    lifeSize(p, -0.07, 0.012, 0.3, () => horse(p, -0.07, 0.3, Math.PI, 0x6a4a36));
    for (const s of [-1, 1]) p.box(0.1, 0.006, 0.006, -0.03, 0.08, 0.3 + s * 0.02, C.wood);
  } else if (age === 3) {
    p.box(0.8, 0.36, 0.6, 0, 0, 0.02, C.brick);
    for (const x of [-0.27, 0, 0.27]) p.gable(0.27, 0.13, 0.62, x, 0.36, 0.02, C.slate);
    p.cyl(0.06, 0.08, 0.75, 8, 0.3, 0.3, -0.18, C.darkbrick); p.cyl(0.07, 0.07, 0.04, 8, 0.3, 1.0, -0.18, C.darkstone);
    smoke(0.3, 1.06, -0.18, 2);
    for (const x of [-0.26, 0, 0.26]) p.box(0.14, 0.12, 0.02, x, 0.12, 0.33, C.win, 0, true);
  }
}

// ---------- Parcs et places : jardins à la française ----------

/** Arbre taillé : tronc, couronne en cube, en boule ou en cône (if), à la hauteur y */
function clipped(p: Parts, x: number, z: number, shape: 'cube' | 'ball' | 'cone', s = 1, y = 0.012, leaf = 0x4f8a4e) {
  if (shape === 'cone') { p.cyl(0.03 * s, 0.035 * s, 0.03, 6, x, y, z, 0x9a8a72); p.cone(0.05 * s, 0.2 * s, 7, x, y + 0.02, z, leaf); p.cone(0.03 * s, 0.08 * s, 6, x, y + 0.19 * s, z, dark(leaf, 1.08)); return; }
  p.cyl(0.006 * s, 0.009 * s, 0.13 * s, 5, x, y, z, 0x6a5040);
  if (shape === 'cube') { p.box(0.11 * s, 0.1 * s, 0.11 * s, x, y + 0.12 * s, z, leaf); p.box(0.1 * s, 0.012, 0.1 * s, x, y + 0.22 * s, z, dark(leaf, 1.1)); }
  else { p.sphere(0.065 * s, x, y + 0.17 * s, z, leaf, 1); }
}

/**
 * Parterre à la française (w × d) centré en (x, z), à la hauteur y : bordure de buis taillé, broderie de buis en croix de
 * Saint-André autour d'une boule, compartiments fleuris de deux couleurs, gravier tout autour
 */
function parterreFr(p: Parts, x: number, z: number, w: number, d: number, seed: number, y = 0.012, flowers = [0xd84a5a, 0xf2d25a]) {
  const box = 0x4f8a4e, hh = 0.028;
  p.box(w, 0.006, d, x, y, z, 0x7a5a42);
  // les compartiments fleuris, d'une couleur sur deux
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(w / 2 - 0.03, 0.012, d / 2 - 0.03, x + sx * w / 4, y + 0.006, z + sz * d / 4, flowers[((sx * sz > 0 ? 1 : 0) + seed) % 2]);
  // la bordure, la croix et le sautoir de buis, la boule au centre
  for (const s of [-1, 1]) { p.box(w, hh, 0.016, x, y, z + s * (d / 2 - 0.008), box); p.box(0.016, hh, d, x + s * (w / 2 - 0.008), y, z, box); }
  p.box(w - 0.02, hh * 0.8, 0.012, x, y, z, box); p.box(0.012, hh * 0.8, d - 0.02, x, y, z, box);
  p.box(0.05, hh * 1.4, 0.05, x, y, z, dark(box, 1.06), Math.PI / 4);
}

/**
 * Fontaine à la française en (x, z), de rayon r : bassin octogonal à margelle de pierre claire et son eau, piédestal, vasque
 * et sa petite eau, gerbe centrale, couronne de jets qui retombent dans le bassin, quatre bornes et leurs mascarons
 */
function fountainFr(p: Parts, x: number, z: number, r: number, y = 0.012, stone = 0xe8e0cc) {
  p.cyl(r + 0.03, r + 0.035, 0.04, 8, x, y, z, dark(stone, 0.9), false, Math.PI / 8);
  p.add(new THREE.TorusGeometry(r + 0.016, 0.016, 3, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8), x, y + 0.046, z, stone);
  waterPool(p, x, y + 0.046, z, r, 10);
  p.cyl(0.03, 0.045, 0.12, 8, x, y + 0.04, z, stone); p.cyl(0.05, 0.03, 0.02, 8, x, y + 0.16, z, stone);
  p.cyl(r * 0.42, r * 0.2, 0.04, 10, x, y + 0.17, z, stone); waterPool(p, x, y + 0.209, z, r * 0.38, 10);
  p.cyl(0.016, 0.022, 0.06, 6, x, y + 0.2, z, stone); p.sphere(0.02, x, y + 0.26, z, stone);
  waterJet(p, x, y + 0.27, z, 0.12);
  // la vasque déborde : un rideau d'eau tombe dans le bassin, l'écume tourne à son pied
  p.water(curtainWater(r * 0.42, r * 0.46, 0.165, 10), x, y + 0.046, z, 0xd8f2fa);
  p.water(splashRing(r * 0.46, Math.min(0.03, r * 0.2), 16), x, y + 0.049, z, waterTint(WATER, r * 0.54));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3, jx = x + Math.cos(a) * r * 0.82, jz = z + Math.sin(a) * r * 0.82;
    p.water(fallWater(new THREE.CylinderGeometry(0.0025, 0.004, r * 0.5, 4).translate(0, r * 0.25, 0), 0, r * 0.5), jx, y + 0.05, jz, 0xd8f2fa, 0, Math.sin(a) * 0.7, -Math.cos(a) * 0.7);
  }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; p.box(0.03, 0.05, 0.03, x + Math.cos(a) * (r + 0.03), y + 0.05, z + Math.sin(a) * (r + 0.03), stone, -a); }
}

/** Réverbère à gaz des parcs, léger : fût de fonte, lanterne allumée la nuit, chapeau */
function gasLamp(p: Parts, x: number, z: number, h = 0.3, y = 0.012) {
  p.cyl(0.006, 0.01, h, 4, x, y, z, 0x2e3632);
  p.box(0.03, 0.04, 0.03, x, y + h, z, 0xffe2a0, 0, true);
  p.pyramid(0.044, 0.03, 0.044, x, y + h + 0.04, z, 0x2e3632);
}

/** Banc de parc à pieds de fonte et lattes de bois peint, le long de x une fois tourné de ry (dossier vers -z) */
function parkBench(p: Parts, x: number, z: number, ry = 0, wood = 0x5a8a5a, y = 0.012) {
  const c = Math.cos(ry), s = Math.sin(ry), iron = 0x2e3632;
  for (const d of [-0.06, 0.06]) { p.box(0.01, 0.045, 0.045, x + c * d, y, z - s * d, iron, ry); p.box(0.01, 0.06, 0.01, x + c * d - s * 0.02, y + 0.04, z - s * d - c * 0.02, iron, ry); }
  p.box(0.15, 0.008, 0.036, x - s * 0.002, y + 0.045, z - c * 0.002, wood, ry);
  p.box(0.15, 0.03, 0.006, x - s * 0.024, y + 0.068, z - c * 0.024, wood, ry);
}

function gather(p: Parts, age: number, o: ModelOpts) {
  if (age === 0) {
    p.cyl(0.14, 0.15, 0.015, 8, 0, 0, 0, dark(C.dirt, 0.55));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; p.sphere(0.055, Math.cos(a) * 0.19, 0.02, Math.sin(a) * 0.19, i % 2 ? C.darkstone : C.stone, 0, 0.7); }
    p.box(0.3, 0.05, 0.05, 0, 0.02, 0, C.darkwood, 0.6); p.box(0.3, 0.05, 0.05, 0, 0.02, 0, C.wood, -0.6);
    p.cone(0.1, 0.28, 5, 0, 0.05, 0, C.flame, true);
    smoke(0, 0.36, 0, 1);
    log(p, 0.32, 0.04, 0, 0, -0.38); log(p, 0.32, 0.04, -0.34, 0, 0.17, 1.1); log(p, 0.32, 0.04, 0.34, 0, 0.17, -1.1);
    // la veillée : sol battu tout autour, peaux jetées sur les rondins, le clan assis qui écoute le conteur debout, broche
    // et sa pièce de viande au-dessus des flammes, os rongés, tambour de peau, réserve de bois, outres
    trampled(p, 0, 0, 0.44, 670);
    for (const [x, z, r] of [[-0.06, -0.38, 0], [-0.3, 0.24, 1.1]]) p.add(new THREE.BoxGeometry(0.12, 0.006, 0.09), x, 0.082, z, FUR, r);
    caveSeated(p, -0.08, -0.38, 0, 0, 0.01); caveSeated(p, 0.08, -0.38, -0.2, 2, 0.01);
    caveSeated(p, -0.34, 0.17, 2.03, 1, 0.01); caveSeated(p, 0.36, 0.2, -2.03, 4, 0.01);
    caveFolk(p, 0.02, 0.42, Math.PI, 3, 'cheer');
    for (const s of [-1, 1]) { p.cyl(0.006, 0.007, 0.2, 4, s * 0.16, 0, 0.02, C.darkwood); p.add(new THREE.BoxGeometry(0.006, 0.04, 0.006), s * 0.165, 0.2, 0.02, C.darkwood, 0, false, s * 0.5); }
    p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.38, 4).rotateZ(Math.PI / 2), 0, 0.2, 0.02, C.wood);
    p.add(new THREE.IcosahedronGeometry(0.035, 0).scale(1.5, 0.8, 0.9), 0, 0.2, 0.02, 0x8a3a26);
    bonePile(p, 0.26, -0.22, 0.8, false);
    p.cyl(0.045, 0.04, 0.07, 8, -0.4, 0, -0.26, 0x8a6a4a); p.cyl(0.046, 0.046, 0.006, 8, -0.4, 0.07, -0.26, 0xe0d0b0);
    p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 3).rotateZ(1.1), -0.36, 0.09, -0.22, C.darkwood);
    fagot(p, 0.42, -0.1, Math.PI / 2); fagot(p, 0.36, -0.12, Math.PI / 2 + 0.3);
    waterSkin(p, -0.2, 0.4, 0.5);
  } else if (age === 1 && attach(['a_plaza'], 0, 0.86, 0, -0.02)) {
    // agora : la place dallée à fontaine remplit la parcelle ; sur les dalles des coins du fond l'étal du marchand et ses
    // jarres, sur celles de devant deux bancs de marbre tournés vers la fontaine. Rien ne déborde sur la rue
    const top = 0.03;
    if (attach(['a_stall'], 0, 0.19, 0.33, -0.35, -0.78)) lift(top);
    if (attach(['a_pot'], 0, 0.06, -0.37, -0.3)) lift(top);
    if (attach(['a_jug'], 0, 0.045, -0.3, -0.38, 0.8)) lift(top);
    if (attach(['a_amphora'], 0, 0.05, -0.38, -0.39)) lift(top);
    for (const [x, r] of [[0.34, Math.PI / 4], [-0.34, -Math.PI / 4]]) {
      for (const d of [-0.055, 0.055]) p.box(0.03, 0.04, 0.06, x + Math.cos(r) * d, top, 0.31 - Math.sin(r) * d, C.stone, r);
      p.box(0.16, 0.018, 0.07, x, top + 0.04, 0.31, 0xf2ead8, r);
    }
    // des citoyens en toge discutent près de la fontaine ; un marchand derrière son étal
    for (const [x, z, c, r] of [[0.1, 0.4, 0xf2ead8, Math.PI], [-0.08, 0.42, 0xe9e2d4, 2.6], [0.38, 0.05, 0xc8a0d8, -1.6], [0.36, -0.24, 0xb8443a, Math.PI]] as number[][]) figure(p, x, z, c, r);
    // deux oliviers dans leurs bacs de pierre, et un brasero de bronze qui fume entre les bancs
    for (const [x, z] of [[-0.24, -0.21], [0.25, 0.245]]) {
      p.cyl(0.055, 0.05, 0.045, 10, x, top, z, 0xd8ccb4); p.cyl(0.048, 0.048, 0.006, 10, x, top + 0.045, z, 0x7a5a42);
      p.cyl(0.01, 0.016, 0.1, 5, x, top + 0.045, z, 0x7a6450);
      for (const [dx, dy, dz, r] of [[0, 0.16, 0, 0.06], [0.04, 0.13, 0.025, 0.045], [-0.035, 0.135, -0.02, 0.042]]) p.sphere(r, x + dx, top + dy, z + dz, 0x8aa070, 0, 0.7);
    }
    for (let k = 0; k < 3; k++) { const a = k * 2.094; p.box(0.006, 0.08, 0.006, -0.22 + Math.cos(a) * 0.02, top, 0.22 + Math.sin(a) * 0.02, 0xa8783a); }
    p.cyl(0.032, 0.018, 0.025, 8, -0.22, top + 0.08, 0.22, 0xb88a42); p.cone(0.02, 0.05, 5, -0.22, top + 0.1, 0.22, C.flame, true);
    smoke(-0.22, top + 0.16, 0.22, 1);
  } else if (age === 1) {
    p.cyl(0.46, 0.46, 0.04, 12, 0, 0, 0, 0xe6dccb);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; p.cyl(0.04, 0.045, 0.34, 6, Math.cos(a) * 0.34, 0.04, Math.sin(a) * 0.34, C.white); }
    p.box(0.14, 0.14, 0.14, 0, 0.04, 0, C.stone); p.sphere(0.07, 0, 0.2, 0, C.white, 1);
    p.box(0.3, 0.05, 0.1, 0, 0.04, 0.3, C.stone); p.box(0.3, 0.05, 0.1, 0, 0.04, -0.3, C.stone);
  } else if (age === 2) {
    // marché : étals de bois sous des auvents rayés à lambrequin, fruits, caisses et tonneaux
    const cols = [0xd8584e, 0x4f7fc4, 0x6fae6a];
    for (const [x, z] of [[0.38, 0.32], [-0.4, 0.3]]) { p.cyl(0.05, 0.045, 0.1, 8, x, 0, z, 0x9a6a44); p.cyl(0.052, 0.052, 0.008, 8, x, 0.04, z, C.darkwood); }
    [[-0.22, -0.2], [0.22, -0.2], [0, 0.2]].forEach(([x, z], i) => {
      p.box(0.3, 0.1, 0.16, x, 0, z, C.wood);
      for (const sx of [-0.14, 0.14]) { p.box(0.022, 0.32, 0.022, x + sx, 0, z - 0.08, C.darkwood); p.box(0.022, 0.25, 0.022, x + sx, 0, z + 0.08, C.darkwood); }
      for (let k = 0; k < 4; k++) {
        const sxk = x - 0.13 + k * 0.087, col = k % 2 ? 0xf4e8d0 : cols[i];
        p.add(new THREE.BoxGeometry(0.088, 0.012, 0.26), sxk, 0.29, z, col, 0, false, 0, 0.27);
        for (const t of [-0.022, 0.022]) p.add(new THREE.ConeGeometry(0.022, 0.04, 3).rotateZ(Math.PI), sxk + t, 0.21, z + 0.125, col);
      }
      for (const [fx, fc] of [[-0.08, C.red], [0, C.gold], [0.08, 0x7cc46a]] as [number, number][]) p.sphere(0.035, x + fx, 0.12, z + 0.02, fc, 0, 0.8);
      p.box(0.07, 0.06, 0.07, x + 0.18, 0, z + 0.12, 0xb48a5e, 0.4);
      // la marchande derrière son étal, la meule de fromage, les miches, le panier posé au pied
      figure(p, x - 0.05, z - 0.13, [0x8a3a3a, 0x3a5a7a, 0x5a6a3a][i], 0, false, [0xe8e0d0, 0x4a3426, 0xc8a070][i]);
      if (i === 0) { p.cyl(0.035, 0.035, 0.03, 8, x + 0.1, 0.1, z - 0.03, 0xf2d27a); p.cyl(0.03, 0.03, 0.025, 8, x + 0.1, 0.13, z - 0.03, 0xe8c45a); }
      else if (i === 1) for (let k = 0; k < 3; k++) p.add(new THREE.IcosahedronGeometry(0.022, 0).scale(1.4, 0.7, 0.9), x - 0.1 + k * 0.035, 0.11, z - 0.04, 0xc8904a, k * 0.4);
      else for (let k = 0; k < 3; k++) p.add(new THREE.BoxGeometry(0.05, 0.012, 0.02), x - 0.08 + k * 0.04, 0.105, z - 0.04, 0x9ab8c8, k * 0.3);
      p.cyl(0.03, 0.025, 0.035, 7, x - 0.18, 0.005, z + 0.1, 0xb08a5a); p.sphere(0.022, x - 0.18, 0.04, z + 0.1, [0xd84a3e, 0x7cc46a, 0xf2a03a][i], 0, 0.7);
    });
    // la place pavée sous les étals, le caniveau du milieu
    cobbles(p, -0.47, -0.47, 0.47, 0.47, 0xb8ae9a, 0, 77, 0.11, 0.08);
    // les chalands : une ménagère au panier, un moine, un paysan et son enfant, le crieur
    for (const [x, z, c, r, h] of [[0.38, 0.02, 0x6a4a7a, -1.8, 0xe8e0d0], [-0.36, 0.0, 0x4a3a2a, 1.6, 0x8a7a6a], [0.18, 0.42, 0x8a6a4a, Math.PI + 0.3, 0x2a1e18], [-0.22, 0.44, 0x3a6ab8, Math.PI - 0.4, 0xc8a070]] as number[][]) figure(p, x, z, c, r, false, h);
    p.cyl(0.024, 0.02, 0.03, 7, 0.35, 0.07, 0.05, 0xb08a5a);
    // la cage aux poules, les sacs de grain, la brouette de choux
    p.box(0.12, 0.07, 0.09, -0.4, 0.005, -0.42, C.wood); for (let k = 0; k < 5; k++) p.add(slab(0.006, 0.07, 0.006, F_PZ | F_PX | F_NX), -0.45 + k * 0.025, 0.04, -0.37, C.darkwood);
    p.box(0.025, 0.02, 0.016, -0.4, 0.075, -0.42, 0xf4f0e8); p.box(0.008, 0.008, 0.006, -0.385, 0.09, -0.42, 0xd84a3e);
    for (const [x, z, r] of [[0.4, -0.42, 0.2], [0.44, -0.36, -0.5], [0.36, -0.37, 1]] as number[][]) p.add(new THREE.IcosahedronGeometry(0.028, 0).scale(0.9, 1.3, 0.8).translate(0, 0.035, 0), x, 0, z, 0xd8c8a0, r);
    p.box(0.1, 0.035, 0.08, 0.4, 0.04, 0.16, 0x8a6a4a); p.add(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 7).rotateZ(Math.PI / 2), 0.45, 0.025, 0.16, C.darkwood);
    for (const s of [-1, 1]) p.box(0.1, 0.008, 0.008, 0.31, 0.06, 0.16 + s * 0.03, C.wood);
    for (const d of [-0.025, 0.02]) p.sphere(0.022, 0.4 + d, 0.085, 0.16, 0x7cb45a, 0, 0.8);
  } else if (age === 3) {
    // le parc à la française : allées de gravier blond en croix et en rond-point autour de la fontaine, bordées de pierre ;
    // quatre parterres de broderie aux compartiments fleuris ; ifs taillés en cône aux angles, tilleuls taillés en cube le
    // long des bords ; bancs de fonte, réverbères à gaz, deux statues dans l'axe ; promeneurs, nourrice et landau, enfant au
    // cerceau, pigeons
    const gravel = 0xe8dcc0, edge = 0xd2c8b0;
    sink(0.008);
    p.box(0.94, 0.004, 0.13, 0, 0.008, 0, gravel); p.box(0.13, 0.004, 0.94, 0, 0.008, 0, gravel);
    p.cyl(0.235, 0.235, 0.004, 16, 0, 0.008, 0, gravel);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { p.box(0.006, 0.008, 0.24, s * 0.068, 0.008, e * 0.35, edge); p.box(0.24, 0.008, 0.006, e * 0.35, 0.008, s * 0.068, edge); }
    fountainFr(p, 0, 0, 0.15, 0.012);
    const fl = [[0xd84a5a, 0xf2d25a], [0xb48ae0, 0xf4f2ee], [0xf28a5e, 0xd84a5a], [0xf2d25a, 0x8a6ad8]];
    let k = 0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      parterreFr(p, sx * 0.29, sz * 0.29, 0.2, 0.2, k, 0.012, fl[(k + o.v) % 4]);
      clipped(p, sx * 0.43, sz * 0.43, 'cone', 0.85);
      clipped(p, sx * 0.29, sz * 0.44, 'cube', 0.75);
      gasLamp(p, sx * 0.158, sz * 0.158, 0.26);
      k++;
    }
    // les bancs le long de l'allée nord-sud, tournés vers elle
    for (const sx of [-1, 1]) parkBench(p, sx * 0.1, sx * 0.36, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    // les deux statues sur leurs socles dans l'axe est-ouest
    statue(p, 0.4, 0.012, 0, -Math.PI / 2, 1.1);
    p.box(0.06, 0.06, 0.06, -0.4, 0.012, 0, 0xd8d0bc); p.cyl(0.02, 0.032, 0.06, 8, -0.4, 0.072, 0, 0xe8e0cc); p.sphere(0.024, -0.4, 0.14, 0, 0x6fa85a);
    // les promeneurs : un couple, un homme assis qui lit, la nourrice et son landau, l'enfant au cerceau
    figure(p, 0.03, 0.3, 0x8a3a5a, Math.PI, false, 0x8a5a3a);
    seated(p, 0.1, 0.06, -0.36, -Math.PI / 2, 0x5a4a6a);
    figure(p, 0.03, -0.27, 0x2a3a5a, 0.2, false, 0x2a2420);
    p.box(0.05, 0.035, 0.07, 0.03, 0.03, -0.2, 0x2a2e3a); p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 0.03, 0.065, -0.225, 0x2a2e3a);
    for (const s of [-1, 1]) p.box(0.006, 0.026, 0.07, 0.03 + s * 0.027, 0.012, -0.2, 0x1e1e22);
    figure(p, -0.25, 0.04, 0xd84a3e, 1.2, false, 0xc8a070, 'run');
    p.add(new THREE.TorusGeometry(0.03, 0.003, 3, 12), -0.2, 0.04, 0.06, 0xa8783a, 1.2);
    for (let i = 0; i < 2; i++) { const x = 0.16 + hash2(i, 1, 78) * 0.1, z = -0.06 + hash2(i, 2, 78) * 0.12, r = hash2(i, 3, 78) * 6; p.add(new THREE.IcosahedronGeometry(0.011, 0).scale(1, 0.8, 1.4), x, 0.02, z, i % 2 ? 0x8a8f9a : 0xa8acb4, r); }  } else {
    // la place : dalles claires, bassin et ses jets, arbres en bacs, bancs, lampadaires, passants
    p.box(0.92, 0.01, 0.92, 0, 0, 0, 0xe2ded6);
    for (let i = 0; i < 7; i++) { p.box(0.92, 0.003, 0.006, 0, 0.01, -0.42 + i * 0.14, 0xc8c4bc); p.box(0.006, 0.003, 0.92, -0.42 + i * 0.14, 0.01, 0, 0xc8c4bc); }
    p.box(0.34, 0.04, 0.34, 0, 0.01, 0, 0xb8bcc4); waterRect(p, 0, 0.046 + 0.006, 0, 0.3, 0.3, 0);
    for (const [x, z] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08], [0, 0]]) { const h = x || z ? 0.1 : 0.16; p.water(fallWater(new THREE.CylinderGeometry(0.004, 0.009, h, 4).translate(0, h / 2, 0), 0, h), x, 0.05, z, 0xcfeaf4); }
    for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) { p.box(0.13, 0.06, 0.13, x, 0.01, z, 0x8a8a8a); clipped(p, x, z, 'cube', 1.35, 0.07, 0x5a9452); }
    // deux parterres géométriques de lavande et de rosiers, bordés de buis
    parterreFr(p, 0.27, -0.2, 0.15, 0.14, o.v, 0.01, [0x9a7ad8, 0xf2f0ea]); parterreFr(p, -0.31, 0.22, 0.15, 0.14, o.v + 1, 0.01, [0xd84a6e, 0x9a7ad8]);
    for (const [x, z, r] of [[0, 0.3, 0], [0, -0.3, Math.PI], [0.3, 0, Math.PI / 2]] as number[][]) { p.box(0.2, 0.02, 0.06, x, 0.05, z, C.white, r); for (const d of [-0.07, 0.07]) p.box(0.02, 0.04, 0.05, x + (r === Math.PI / 2 ? 0 : d), 0.01, z + (r === Math.PI / 2 ? d : 0), 0x6b7280, r); }
    for (const x of [-0.42, 0.42]) { p.cyl(0.007, 0.007, 0.34, 5, x, 0.01, 0, 0x8a9098); p.box(0.05, 0.01, 0.05, x, 0.35, 0, 0xfff1c9, 0, true); }
    figure(p, -0.2, 0.18, 0xd8786c, 2.8); figure(p, 0.18, 0.2, 0x3a6ab8, -2.4); seated(p, -0.04, 0.07, -0.3, Math.PI, 0x6a8a4a);
    // margelle blanche où l'on s'assoit, spots sous l'eau, couronne de petits jets ; fleurs au pied des arbres
    for (const s of [-1, 1]) { p.box(0.36, 0.012, 0.03, 0, 0.05, s * 0.17, 0xf4f2ee); p.box(0.03, 0.012, 0.31, s * 0.17, 0.05, 0, 0xf4f2ee); }
    for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) p.box(0.02, 0.004, 0.02, x, 0.05, z, 0xbfe8ff, 0, true);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.water(fallWater(new THREE.CylinderGeometry(0.003, 0.006, 0.06, 4).translate(0, 0.06 / 2, 0), 0, 0.06), Math.cos(a) * 0.11, 0.05, Math.sin(a) * 0.11, 0xcfeaf4); }
    for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) for (let k = 0; k < 4; k++) p.sphere(0.014, x + (k % 2 ? 0.045 : -0.045), 0.074, z + (k < 2 ? 0.045 : -0.045), [C.pink, C.butter, 0xd84a3e, C.lav][k]);
    // kiosque à café : chariot vert, comptoir, percolateur, parasol, ardoise ; le barista et son client
    p.box(0.15, 0.09, 0.09, -0.3, 0.02, -0.12, 0x3f7a5a); p.box(0.17, 0.01, 0.1, -0.3, 0.11, -0.12, 0xd8d6d0);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8).rotateX(Math.PI / 2), -0.3 + s * 0.05, 0.03, -0.07, 0x2a2a2e);
    p.box(0.04, 0.045, 0.035, -0.33, 0.12, -0.13, 0xc4cad2); p.cyl(0.008, 0.008, 0.02, 6, -0.27, 0.12, -0.11, C.white);
    p.cyl(0.005, 0.005, 0.26, 4, -0.24, 0.12, -0.12, C.metal); p.cone(0.12, 0.05, 8, -0.24, 0.36, -0.12, 0xf4ecd8);
    p.add(new THREE.BoxGeometry(0.05, 0.07, 0.006), -0.2, 0.01, -0.03, 0x2e3438, 0, false, 0, -0.2); p.box(0.03, 0.003, 0.004, -0.2, 0.05, -0.024, C.white);
    figure(p, -0.4, -0.14, 0x2a2a2e, Math.PI / 2, false, 0x4a3426);
    figure(p, -0.18, -0.15, 0xf2c23a, -Math.PI / 2, false, 0x8a5a3a);
    // borne d'information à écran, corbeille, pigeons qui picorent, musicien de rue et son étui ouvert
    p.box(0.06, 0.16, 0.025, 0.18, 0.01, -0.42, 0x2e3c48); p.box(0.045, 0.07, 0.004, 0.18, 0.09, -0.406, 0x9de0ff, 0, true);
    p.cyl(0.02, 0.018, 0.06, 8, 0.12, 0.01, 0.33, 0x5d6878);
    for (let k = 0; k < 5; k++) { const x = -0.14 + hash2(k, 1, 77) * 0.12, z = 0.36 + hash2(k, 2, 77) * 0.08, r = hash2(k, 3, 77) * 6; p.add(new THREE.IcosahedronGeometry(0.012, 0).scale(1, 0.8, 1.4), x, 0.022, z, k % 2 ? 0x8a8f9a : 0xa8acb4, r); p.sphere(0.007, x + Math.sin(r) * 0.014, 0.034, z + Math.cos(r) * 0.014, 0x6a6f7a); }
    figure(p, 0.24, 0.42, 0x8a3a6a, Math.PI + 0.4, false, 0x2a2420);
    p.add(new THREE.BoxGeometry(0.02, 0.07, 0.008), 0.26, 0.09, 0.4, 0x8a5a3a, -0.5, false, 0.9);
    p.box(0.08, 0.012, 0.04, 0.2, 0.01, 0.32, 0x2a2a2e); p.box(0.07, 0.004, 0.03, 0.2, 0.022, 0.32, 0xb8322c);
  }
}

// ---------- La place du village (3 × 3) : le cœur du village, à chaque âge ----------

/** Cap d'un personnage posé en (x, z) qui regarde le milieu de la place */
const faceIn = (x: number, z: number) => Math.atan2(-x, -z);
/** Un enfant (plus petit qu'un habitant), posé en (x, z) */
function kidAt(p: Parts, x: number, z: number, body: number, ry: number, pose: Pose = 'idle', hair = 0x4a3426) {
  lifeSize(p, x, 0, z, () => figure(p, x, z, body, ry, false, hair, pose), 0.72);
}

/**
 * La place du village, sur ses 3 × 3 cases, sans porte ni façade : on y arrive de tous côtés. Au milieu, le lieu de rencontre
 * de l'âge (le dessin d'une case, agrandi, ses personnages à la taille des habitants : le feu du clan, la fontaine de l'agora,
 * les étals du marché, le parc à la française, la place et son bassin, l'agora holographique) ; tout autour, la place
 * elle-même et sa vie : pierres levées, fumoirs et peaux du campement ; portique, statues et tribune de l'agora ; étals,
 * charrette et croix du marché ; allées, kiosque à musique et tilleuls du parc ; arbres, terrasse de café, jeux et vélos de la
 * place ; pylônes, jardinières et bancs lumineux de l'agora holographique ; et partout des habitants
 */
function gatherPlaza(p: Parts, age: number, o: ModelOpts) {
  const H = 1.47;
  if (age === 0) {
    // le grand feu du clan au milieu ; le sol battu tout autour
    trampled(p, 0, 0, 1.05, 671);
    trampled(p, 0.5, -0.45, 0.6, 673);
    placed(p, 0, 0, 0, 1.35, () => gather(p, 0, o));
    // le cercle de pierres levées, ouvert de tous côtés
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.31, r = 1.27 + hash2(i, 1, 680) * 0.08, h = 0.15 + hash2(i, 2, 680) * 0.17, w = 0.06 + hash2(i, 3, 680) * 0.03;
      p.add(new THREE.BoxGeometry(w, h, w * 0.75).translate(0, h / 2, 0), Math.cos(a) * r, 0, Math.sin(a) * r, i % 3 ? C.darkstone : 0x8a857c, -a, false, (hash2(i, 4, 680) - 0.5) * 0.18);
      p.sphere(w * 0.45, Math.cos(a) * r, h, Math.sin(a) * r, 0x8a9a6a, 0, 0.4);
    }
    // quatre torches plantées aux angles du cercle
    for (const [x, z] of [[-0.98, -0.98], [0.98, -0.98], [-0.98, 0.98], [0.98, 0.98]]) {
      pole(p, 0.008, 0.3, x, z, C.darkwood);
      p.cyl(0.02, 0.014, 0.03, 5, x, 0.29, z, 0x6a4a34);
      p.cone(0.022, 0.07, 5, x, 0.315, z, C.flame, true);
    }
    // le mât totem au fond : têtes peintes à l'ocre, ramure de cerf au sommet
    const tx = 0, tz = -1.05;
    p.cyl(0.032, 0.038, 0.14, 6, tx, 0, tz, 0x8a6a4a); p.cyl(0.036, 0.032, 0.1, 6, tx, 0.14, tz, OCHRE); p.cyl(0.03, 0.036, 0.1, 6, tx, 0.24, tz, 0x6a5040);
    for (const y of [0.18, 0.28]) { p.box(0.05, 0.012, 0.012, tx, y, tz + 0.033, 0x2a2018); for (const s of [-1, 1]) p.box(0.01, 0.01, 0.01, tx + s * 0.013, y + 0.022, tz + 0.034, BONE); }
    for (const s of [-1, 1]) { p.add(new THREE.CylinderGeometry(0.004, 0.006, 0.12, 3).translate(0, 0.06, 0), tx + s * 0.02, 0.34, tz, 0xc8b08a, 0, false, -s * 0.6); p.add(new THREE.CylinderGeometry(0.003, 0.004, 0.05, 3).translate(0, 0.025, 0), tx + s * 0.06, 0.4, tz, 0xc8b08a, 0, false, s * 0.2); }
    // les fumoirs à viande et à poisson, le cadre où sèche une peau que l'on gratte
    smokeRack(p, -1.02, 0.62, 0.4);
    smokeRack(p, 1.0, -0.62, -0.3);
    const fx = 0.3, fz = 1.06;
    for (const s of [-1, 1]) pole(p, 0.008, 0.26, fx + s * 0.13, fz, C.darkwood);
    p.add(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 4).rotateZ(Math.PI / 2), fx, 0.25, fz, C.wood);
    p.add(new THREE.BoxGeometry(0.22, 0.2, 0.008), fx, 0.14, fz, C.hide, 0, false, 0.04);
    caveFolk(p, fx, fz - 0.12, Math.PI, 4);
    // le tailleur de silex assis devant ses outils, les paillasses, les fagots, les os et les outres
    flintKit(p, -0.76, -0.74, 0.5);
    caveSeated(p, -0.7, -0.6, Math.PI + 0.3, 2);
    pallet(p, -1.18, -0.12, Math.PI / 2); pallet(p, 1.15, -0.02, -Math.PI / 2, 0x8a6a4a);
    fagot(p, 0.55, -1.15, 0.2); fagot(p, 0.62, -1.08, 0.5);
    bonePile(p, -0.42, -1.18, 0.3);
    waterSkin(p, 0.58, 1.12, 0.4); waterSkin(p, 0.64, 1.18, 1.6);
    // le joueur de tambour, le chasseur qui rentre sa lance à l'épaule, les enfants qui courent autour du cercle
    caveSeated(p, -0.5, 1.02, faceIn(-0.5, 1.02), 1);
    p.cyl(0.035, 0.03, 0.06, 7, -0.44, 0, 0.94, 0x8a6a4a); p.cyl(0.036, 0.036, 0.004, 7, -0.44, 0.06, 0.94, 0xe0d0b0);
    caveFolk(p, 1.16, -1.06, faceIn(1.16, -1.06), 0);
    pole(p, 0.004, 0.36, 1.2, -1.04, C.darkwood, 0.2, -0.35, 0.05);
    p.add(new THREE.ConeGeometry(0.01, 0.04, 3), 1.32, 0.38, -0.98, FLINT, 0, false, -0.35);
    kidAt(p, -1.12, 0.92, HIDES[2], 2.4, 'run', 0x8a4a2a);
    kidAt(p, 1.12, 0.62, HIDES[3], 0.3, 'run');
    return;
  }
  if (age === 1) {
    // l'agora : un dallage de travertin d'un bord à l'autre, liseré de marbre ; la fontaine au milieu
    p.box(2.94, 0.01, 2.94, 0, 0, 0, 0xe2d6c0);
    flagJoints(p, -H, -H, H, H, 0.0105, 0.245, 0xc4b69c);
    for (const s of [-1, 1]) { p.box(2.94, 0.006, 0.03, 0, 0.01, s * 1.455, MARBLE); p.box(0.03, 0.006, 2.94, s * 1.455, 0.01, 0, MARBLE); }
    placed(p, 0, 0, 0, 1.5, () => gather(p, 1, o));
    // le portique (stoa) au fond : colonnade, mur des boutiques, entablement et toit de tuiles ; des jarres à l'abri
    for (let i = 0; i < 7; i++) column(p, -1.2 + i * 0.4, -1.1, 0.42, 0.01, 0.03, 6);
    p.box(2.7, 0.46, 0.05, 0, 0.01, -1.42, 0xe9e2d4);
    for (const x of [-0.8, 0, 0.8]) p.box(0.14, 0.22, 0.01, x, 0.01, -1.39, 0x5a4a3a);
    p.box(2.74, 0.05, 0.4, 0, 0.42, -1.25, MARBLE);
    p.add(new THREE.BoxGeometry(2.78, 0.03, 0.46), 0, 0.5, -1.25, C.terracotta, 0, false, 0, 0.22);
    for (let i = 0; i < 16; i++) p.add(new THREE.BoxGeometry(0.012, 0.012, 0.46), -1.33 + i * 0.177, 0.52, -1.25, dark(C.terracotta, 0.82), 0, false, 0, 0.22);
    amphorae(p, -0.95, 0.01, -1.3); amphorae(p, 0.62, 0.01, -1.32, 1);
    figure(p, -0.6, -1.28, 0xc8a0d8, 0, false, 0x2a2420);
    // la tribune de l'orateur et son public
    p.box(0.26, 0.05, 0.22, 1.08, 0.01, 0.0, MARBLE); p.box(0.2, 0.04, 0.16, 1.1, 0.06, 0.0, TRAVERTINE);
    actor(p, 1.12, 0.1, 0.0, -Math.PI / 2, 0xf2ead8);
    for (const [x, z, c] of [[0.8, -0.22, 0xf2ead8], [0.78, 0.2, 0xe9e2d4], [0.84, 0.36, 0xb8443a]] as number[][]) figure(p, x, z, c, Math.atan2(1.1 - x, -z));
    // statues sur leurs socles aux deux angles de devant, cyprès, bancs de marbre et leurs promeneurs
    statue(p, -1.22, 0.01, 1.22, faceIn(-1.22, 1.22), 1.5);
    statue(p, 1.22, 0.01, 1.22, faceIn(1.22, 1.22), 1.5);
    for (const [x, z] of [[-1.3, 0.55], [-1.3, -0.62], [1.3, 0.62], [1.3, -0.6]]) cypress(p, x, z, 0.34);
    marbleBench(p, -1.12, 0.01, 0.0, Math.PI / 2); seated(p, -1.11, 0.05, -0.04, Math.PI / 2, 0xf2ead8, 0xd8d4cc);
    marbleBench(p, 0.0, 0.01, 1.2, 0); seated(p, 0.05, 0.05, 1.2, Math.PI, 0xd8a03a);
    for (const [x, z, c, r] of [[-0.4, 1.12, 0xe9e2d4, 2.6], [-0.28, 1.2, 0x3a5a9a, -2.8], [0.55, -0.92, 0xf2ead8, 0.4]] as number[][]) figure(p, x, z, c, r);
    return;
  }
  if (age === 2) {
    // le marché : pavés tout autour des étals du milieu
    // (sous les pavés, la terre battue des joints : la place est pleine, sans herbe entre les pierres)
    const pave = 0xb8ae9a, c = 0.58;
    p.box(2.94, 0.004, 2.94, 0, 0, 0, 0x8a7a62);
    cobbles(p, -H, -H, H, -c, pave, 0.004, 701, 0.16, 0.11); cobbles(p, -H, c, H, H, pave, 0.004, 702, 0.16, 0.11);
    cobbles(p, -H, -c, -c, c, pave, 0.004, 703, 0.16, 0.11); cobbles(p, c, -c, H, c, pave, 0.004, 704, 0.16, 0.11);
    // les étals du milieu, à peine agrandis : à la taille de ceux du pourtour
    placed(p, 0, 0, 0, 1.18, () => gather(p, 2, o));
    const folk = [0x8a3a3a, 0x3a5a7a, 0x5a6a3a, 0x6a4a7a, 0xb8843a, 0x4a3a2a];
    // des étals sous leurs auvents rayés, tournés vers la place : deux au nord, un au sud
    placed(p, -0.78, -1.12, 0, 1, () => { awning(p, 0, 0, 0.34, 0xd8584e, 0xf4e8d0); stall(p, 0, 0.02, [0xd84a3e, 0x8ab84a, 0xf2a03a], folk[0], 0.3); });
    placed(p, 0.78, -1.12, 0, 1, () => { awning(p, 0, 0, 0.34, 0x4f7fc4, 0xf4e8d0); stall(p, 0, 0.02, [0xf2d27a, 0xe8c45a, 0xd8c49a], folk[1], 0.3); });
    placed(p, 0.0, 1.12, Math.PI, 1, () => { awning(p, 0, 0, 0.34, 0x6fae6a, 0xf4e8d0); stall(p, 0, 0.02, [0x9ab8c8, 0xc8904a, 0xf2f0ea], folk[2], 0.3); });
    // la charrette de choux et son cheval, à l'est
    horse(p, 1.18, -0.3, Math.PI / 2, 0x7a5236, 0);
    p.box(0.14, 0.05, 0.24, 1.18, 0.07, 0.05, C.wood);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.016, 8).rotateZ(Math.PI / 2), 1.18 + s * 0.08, 0.06, 0.08, C.darkwood);
    for (const s of [-1, 1]) p.box(0.008, 0.008, 0.2, 1.18 + s * 0.04, 0.09, -0.15, C.wood);
    for (let k = 0; k < 5; k++) p.sphere(0.028, 1.15 + (k % 2) * 0.05, 0.14, -0.03 + k * 0.04, 0x7cb45a, 0, 0.8);
    figure(p, 1.32, 0.3, 0x8a6a4a, -Math.PI / 2, false, 0x2a1e18);
    // la croix du marché sur ses marches, à l'ouest ; le ménestrel et son luth, ceux qui l'écoutent
    p.box(0.24, 0.035, 0.24, -1.14, 0, 0.1, C.stone); p.box(0.17, 0.035, 0.17, -1.14, 0.035, 0.1, C.stone);
    p.cyl(0.016, 0.022, 0.3, 6, -1.14, 0.07, 0.1, C.stone); p.box(0.1, 0.018, 0.018, -1.14, 0.3, 0.1, C.stone);
    seated(p, -1.12, 0.07, 0.24, Math.PI / 2, 0x6a3a8a, 0xc8a070);
    p.add(new THREE.BoxGeometry(0.024, 0.008, 0.06), -1.09, 0.1, 0.24, 0x9a6a3a, 0.5);
    for (const [x, z, r] of [[-0.82, 0.32, -1.6], [-0.86, 0.48, -2.0]] as number[][]) figure(p, x, z, folk[3 + (x > -0.84 ? 1 : 0)], r);
    // les tilleuls des angles, tonneaux, cageots, les poules qui picorent, les chalands
    for (const [x, z] of [[-1.24, -1.24], [1.24, -1.24], [-1.24, 1.24], [1.24, 1.24]]) tree(p, x, z, 1.7, 0x7fae6a);
    for (const [x, z] of [[-1.3, -0.5], [-1.2, -0.56]]) { p.cyl(0.04, 0.04, 0.1, 8, x, 0, z, 0x9a6a44); for (const y of [0.02, 0.07]) p.cyl(0.042, 0.042, 0.008, 8, x, y, z, C.darkwood); }
    p.box(0.1, 0.07, 0.08, 0.5, 0, 1.3, 0xb48a5e, 0.3); p.box(0.08, 0.06, 0.08, 0.6, 0, 1.24, C.wood, -0.2);
    for (const [x, z, r] of [[-0.35, -0.82, 0.4], [-0.28, -0.88, 2.1], [0.4, 0.9, 1.2]] as number[][]) { p.box(0.025, 0.022, 0.035, x, 0, z, C.white, r); p.box(0.01, 0.01, 0.01, x + Math.sin(r) * 0.015, 0.022, z + Math.cos(r) * 0.015, 0xd84a3e); }
    for (const [x, z, c, r] of [[0.5, -0.82, folk[4], 0.3], [-0.3, 1.0, folk[5], 2.9], [0.98, 0.78, folk[3], -2.4], [-0.95, -0.82, 0x3a6ab8, 0.7]] as number[][]) figure(p, x, z, c, r);
    return;
  }
  if (age === 3) {
    // le parc à la française : la pelouse et le grand parterre du milieu, l'allée de ceinture et les quatre allées qui y
    // mènent depuis chaque bord (on entre de partout)
    const gravel = 0xe8dcc0, edge = 0xd2c8b0, leaf = 0x5f9a56;
    sink(0.008);
    placed(p, 0, 0, 0, 1.5, () => gather(p, 3, o));
    for (const s of [-1, 1]) {
      p.box(2.06, 0.004, 0.18, 0, 0.009, s * 0.94, gravel); p.box(0.18, 0.004, 2.06, s * 0.94, 0.009, 0, gravel);
      p.box(0.2, 0.004, 0.62, 0, 0.009, s * 1.16, gravel); p.box(0.62, 0.004, 0.2, s * 1.16, 0.009, 0, gravel);
      for (const e of [-1, 1]) { p.box(2.06, 0.008, 0.008, 0, 0.009, s * (0.94 + e * 0.09), edge); p.box(0.008, 0.008, 2.06, s * (0.94 + e * 0.09), 0.009, 0, edge); }
    }
    // les tilleuls taillés en rideau tout autour, les réverbères à gaz aux angles de l'allée et au bout des allées
    for (const s of [-1, 1]) for (const u of [-0.9, -0.55, 0.55, 0.9]) { clipped(p, u, s * 1.3, 'cube', 0.95, 0.008, leaf); clipped(p, s * 1.3, u, 'cube', 0.95, 0.008, leaf); }
    for (const [x, z] of [[-0.94, -0.94], [0.94, -0.94], [-0.94, 0.94], [0.94, 0.94]]) gasLamp(p, x, z, 0.3);
    for (const s of [-1, 1]) { gasLamp(p, 0.16, s * 1.36, 0.28); gasLamp(p, s * 1.36, -0.16, 0.28); }
    // le kiosque à musique, dans l'angle du nord-ouest : socle, colonnettes de fonte, toit en pavillon, la fanfare
    const kx = -1.2, kz = -1.2;
    p.cyl(0.21, 0.22, 0.06, 8, kx, 0, kz, 0xd8d0bc); p.cyl(0.215, 0.215, 0.008, 8, kx, 0.06, kz, 0xb8a888);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.cyl(0.006, 0.006, 0.2, 4, kx + Math.cos(a) * 0.18, 0.066, kz + Math.sin(a) * 0.18, 0x3f6a5a); }
    p.cone(0.25, 0.12, 8, kx, 0.266, kz, 0x3f6a5a); p.sphere(0.014, kx, 0.39, kz, C.gold);
    seated(p, kx - 0.06, 0.07, kz + 0.04, 0.6, 0x2a3a6a, 0x2a2420); seated(p, kx + 0.07, 0.07, kz - 0.02, 1.2, 0x2a3a6a, 0x4a3426);
    p.add(new THREE.TorusGeometry(0.02, 0.006, 4, 8), kx + 0.02, 0.15, kz + 0.1, C.gold, 0.6);
    // la buvette dans l'angle du sud-est : petit pavillon à toit rayé, guéridons
    const bx = 1.2, bz = 1.2;
    p.box(0.2, 0.16, 0.16, bx, 0, bz, 0xf2ead8); p.box(0.12, 0.08, 0.005, bx, 0.06, bz - 0.083, 0xffe2a0, 0, true);
    for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.06, 0.008, 0.22), bx - 0.09 + k * 0.06, 0.18, bz, k % 2 ? 0xf4e8d0 : 0xb8443a, 0, false, 0, 0.25);
    for (const [x, z] of [[0.92, 1.24], [1.24, 0.92]]) { p.cyl(0.03, 0.03, 0.005, 8, x, 0.06, z, C.white); p.cyl(0.004, 0.004, 0.06, 4, x, 0, z, 0x2e3632); }
    seated(p, 0.92, 0.04, 1.18, Math.PI, 0x8a3a5a, 0x8a5a3a);
    // un massif fleuri et une statue dans les deux autres angles
    p.cyl(0.18, 0.19, 0.03, 10, 1.22, 0, -1.22, 0x7a5a42);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; p.sphere(0.03, 1.22 + Math.cos(a) * 0.12, 0.04, -1.22 + Math.sin(a) * 0.12, [0xd84a5a, 0xf2d25a, 0xf4f2ee][k % 3], 0, 0.8); }
    clipped(p, 1.22, -1.22, 'ball', 0.9, 0.03, leaf);
    statue(p, -1.22, 0.008, 1.22, faceIn(-1.22, 1.22), 1.4);
    // les bancs de l'allée de ceinture, et les promeneurs
    for (const [x, z, r] of [[0.48, -1.07, 0], [-0.48, 1.07, Math.PI], [-1.07, 0.48, Math.PI / 2], [1.07, -0.48, -Math.PI / 2]] as number[][]) parkBench(p, x, z, r);
    seated(p, 0.48, 0.05, -1.06, 0, 0x5a4a6a);
    for (const [x, z, c, r, h] of [[0.94, 0.4, 0x8a3a5a, Math.PI, 0x8a5a3a], [0.92, 0.5, 0x2a2e3a, Math.PI, 0x2a2420], [-0.94, -0.45, 0x6a7a4a, 0, 0x4a3426], [0.3, 0.95, 0x3a4a6a, -Math.PI / 2, 0x2a2420]] as number[][]) figure(p, x, z, c, r, false, h);
    kidAt(p, -0.62, 0.95, 0xd84a3e, 1.4, 'run', 0xc8a070);
    return;
  }
  if (age === 4) {
    // la place : un dallage clair d'un bord à l'autre ; le bassin et ses jets au milieu
    p.box(2.94, 0.01, 2.94, 0, 0, 0, 0xe2ded6);
    for (let i = 1; i < 10; i++) { const u = -H + i * 0.294; p.box(2.94, 0.003, 0.006, 0, 0.01, u, 0xc8c4bc); p.box(0.006, 0.003, 2.94, u, 0.01, 0, 0xc8c4bc); }
    placed(p, 0, 0, 0, 1.5, () => gather(p, 4, o));
    // les arbres dans leurs grilles tout autour, les bancs entre eux, les lampadaires aux angles
    for (const [x, z] of [[-1.2, -0.48], [-1.2, 0.48], [1.2, -0.48], [1.2, 0.48], [-0.48, -1.2], [0.48, -1.2], [-0.48, 1.2], [0.48, 1.2]]) {
      p.box(0.18, 0.006, 0.18, x, 0.01, z, 0x5d6168);
      tree(p, x, z, 1.5, 0x6fa85a);
    }
    for (const [x, z, r] of [[0, -1.18, 0], [0, 1.18, Math.PI], [-1.18, 0, Math.PI / 2], [1.18, 0, -Math.PI / 2]] as number[][]) bench(p, x, z, r);
    seated(p, 0.04, 0.05, 1.17, Math.PI, 0x3a6ab8); seated(p, -1.17, 0.05, -0.04, Math.PI / 2, 0xd8786c, 0x8a5a3a);
    for (const [x, z] of [[-0.95, -0.95], [0.95, 0.95]]) lampPost(p, x, z, 0.34);
    // la terrasse du café, à l'angle du nord-est : guéridons, parasols, consommateurs
    for (const [x, z] of [[1.08, -1.25], [1.28, -1.02]]) {
      p.cyl(0.035, 0.035, 0.006, 8, x, 0.07, z, C.white); p.cyl(0.004, 0.004, 0.07, 4, x, 0.01, z, 0x3c3c40);
      p.cyl(0.004, 0.004, 0.24, 4, x, 0.01, z, C.metal); p.cone(0.15, 0.05, 8, x, 0.25, z, x > 1.2 ? 0xd84a3e : 0xf4ecd8);
      seated(p, x - 0.07, 0.05, z, Math.PI / 2, x > 1.2 ? 0x2a2a2e : 0xf2c23a, 0x4a3426);
    }
    seated(p, 1.08, 0.05, -1.17, Math.PI, 0x8a3a6a, 0x2a2420);
    // les jeux d'enfants, au sud-est : toboggan, balançoire, l'enfant qui court
    p.box(0.05, 0.14, 0.05, 1.3, 0.01, 1.05, 0xd84a3e); p.add(new THREE.BoxGeometry(0.05, 0.008, 0.24), 1.3, 0.08, 1.2, 0xf2c23a, 0, false, 0, 0.62);
    for (const s of [-1, 1]) pole(p, 0.006, 0.2, 1.0 + s * 0.12, 1.34, 0x3a6ab8);
    p.add(new THREE.CylinderGeometry(0.005, 0.005, 0.26, 4).rotateZ(Math.PI / 2), 1.0, 0.2, 1.34, 0x3a6ab8);
    for (const s of [-1, 1]) { p.box(0.004, 0.13, 0.004, 1.0 + s * 0.05, 0.07, 1.34, 0x8a8f96); p.box(0.05, 0.006, 0.03, 1.0 + s * 0.05, 0.065, 1.34, 0x2a2a2e); }
    kidAt(p, 0.86, 1.12, 0xf2c23a, -2.2, 'run');
    // les vélos au sud-ouest, une sculpture au nord-ouest, et les passants
    bike(p, -1.3, 1.0, 0x3a6ab8, 0); bike(p, -1.18, 1.02, 0xd84a3e, 0);
    p.box(0.12, 0.03, 0.12, -1.18, 0.01, -1.18, 0x8a8f96); p.add(new THREE.TorusGeometry(0.08, 0.018, 6, 12), -1.18, 0.14, -1.18, 0xd8a03a, 0.7);
    for (const [x, z, c, r] of [[0.32, -0.92, 0x2a2a2e, 0.3], [-0.85, 0.82, 0xf2c23a, -2.6], [0.9, 0.3, 0x3a6ab8, -1.4], [-0.6, -1.0, 0x8a3a6a, 2.8]] as number[][]) figure(p, x, z, c, r, false, 0x2a2420);
    return;
  }
  // l'agora holographique, un jardin plus qu'une place (la place moderne est toute dallée) : pelouse menthe, le parvis rond
  // de nacre et ses quatre allées lumineuses vers les bords, le globe au milieu
  sink(0.01);
  p.cyl(1.0, 1.0, 0.014, 32, 0, 0, 0, 0xf2f6f8);
  for (const r of [0, Math.PI / 2]) {
    p.box(0.36, 0.013, 2.94, 0, 0, 0, 0xf2f6f8, r);
    for (const s of [-1, 1]) p.box(0.012, 0.004, 0.42, r ? s * 1.22 : 0, 0.013, r ? 0 : s * 1.22, NEONS[(o.v + 2) % 4], r, 'neon');
  }
  for (const s of [-1, 1]) { p.box(2.9, 0.004, 0.012, 0, 0.012, s * 1.42, NEONS[(o.v + 1) % 4], 0, 'neon'); p.box(0.012, 0.004, 2.9, s * 1.42, 0.012, 0, NEONS[(o.v + 1) % 4], 0, 'neon'); }
  neonRing(p, 1.0, 0.016, 0, 0, NEONS[o.v % 4], 0.008, 32);
  placed(p, 0, 0, 0, 1.5, () => futureGather(p, o));
  // dans les quatre pelouses : arbres-lumière (tronc blanc, ombelle qui luit), massifs hexagonaux aux bulbes phosphorescents
  for (const [x, z, k] of [[-1.22, -0.42, 0], [-0.42, -1.22, 1], [1.22, 0.42, 2], [0.42, 1.22, 3], [1.22, -0.42, 1], [-1.22, 0.42, 3]] as number[][]) {
    p.cyl(0.018, 0.03, 0.42, 6, x, 0.01, z, F.white);
    p.add(new THREE.CylinderGeometry(0.17, 0.07, 0.04, 9), x, 0.42, z, F.white);
    p.add(new THREE.IcosahedronGeometry(0.18, 1).scale(1, 0.55, 1), x, 0.48, z, NEONS[(k + o.v) % 4], 0, 'neon');
    neonRing(p, 0.08, 0.016, x, z, NEONS[(k + o.v + 1) % 4], 0.008, 12);
  }
  for (const [x, z, k] of [[0.9, -1.25, 0], [-0.9, 1.25, 2]] as number[][]) {
    p.cyl(0.2, 0.21, 0.09, 6, x, 0.01, z, F.white); p.cyl(0.185, 0.185, 0.01, 6, x, 0.1, z, 0x34404a);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + k; p.sphere(0.06, x + Math.cos(a) * 0.08, 0.14, z + Math.sin(a) * 0.08, [0x2fbf8a, 0x7a62d8, 0x26a6b8][i], 0, 0.75); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1 + k; p.cyl(0.004, 0.005, 0.16, 4, x + Math.cos(a) * 0.05, 0.1, z + Math.sin(a) * 0.05, 0x3a9a6a); p.add(new THREE.IcosahedronGeometry(0.026, 0), x + Math.cos(a) * 0.05, 0.27, z + Math.sin(a) * 0.05, NEONS[(i + k) % 4], 0, 'neon'); }
  }
  // les pylônes aux quatre angles : fût blanc, liserés et panneau holographique qui flotte
  for (const [x, z] of [[-1.18, -1.18], [1.18, -1.18], [-1.18, 1.18], [1.18, 1.18]]) {
    p.cyl(0.04, 0.05, 0.4, 8, x, 0.012, z, F.white);
    p.box(0.006, 0.36, 0.006, x + 0.04, 0.03, z, NEONS[(o.v + 2) % 4], 0, 'neon');
    p.box(0.16, 0.1, 0.006, x, 0.44, z, NEONS[(o.v + 3) % 4], faceIn(x, z), 'neon');
    p.sphere(0.03, x, 0.42, z, F.white);
  }
  // les bancs courbes dans les pelouses, tournés vers le globe
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4 - 0.28;
    p.add(new THREE.TorusGeometry(1.24, 0.03, 4, 6, 0.56).rotateX(Math.PI / 2), 0, 0.05, 0, F.white, -a);
    p.add(new THREE.TorusGeometry(1.24, 0.004, 3, 6, 0.56).rotateX(Math.PI / 2), 0, 0.02, 0, NEONS[k % 4], -a, 'neon');
  }
  seated(p, Math.cos(Math.PI / 4) * 1.2, 0.07, Math.sin(Math.PI / 4) * 1.2, faceIn(0.85, 0.85), 0x9fe8f0, 0x2a2420);
  seated(p, -Math.cos(Math.PI / 4) * 1.2, 0.07, -Math.sin(Math.PI / 4) * 1.2, faceIn(-0.85, -0.85), 0xd8c8f4);
  // le drone de la place qui fait sa ronde, et ses passants
  circlingDrone(0, 0.85, 0, 1.0, 0.07);
  for (const [x, z, c, r] of [[0.95, -0.4, 0xf4f6f8, -1.2], [-0.45, 0.98, 0x9fe8f0, 2.6], [-1.0, -0.6, 0xd8c8f4, 1.0], [0.62, 0.95, 0xffc8f0, -2.4]] as number[][]) figure(p, x, z, c, r, false, 0x2a2420);
}

function temple(p: Parts, age: number) {
  if (age === 1 && attach(['a_temple'], 0, 0.86, 0, -0.03, 0, toMarble, 1, /mat25/)) {
    // temple grec : marbre crème, toit de tuiles au-dessus des colonnes, cyprès aux angles du parvis
    tileRoof(p, 0.4, C.terracotta);
    p.box(0.94, 0.012, 0.86, 0, 0, 0, 0xd9cdb6);
    // les joints des grandes dalles du parvis, le liseré de marbre à son bord
    flagJoints(p, -0.47, -0.43, 0.47, 0.43, 0.0125, 0.094, 0xbfb29a);
    for (const s of [-1, 1]) { p.box(0.94, 0.006, 0.014, 0, 0.012, s * 0.423, MARBLE); p.box(0.014, 0.006, 0.86, s * 0.463, 0.012, 0, MARBLE); }
    for (const x of [-0.42, 0.42]) cypress(p, x, 0.38);
    // l'escalier monte du parvis au soubassement ; deux trépieds de bronze y brûlent l'encens ; des offrandes au pied des
    // marches, un prêtre en toge et une fidèle qui apporte une amphore
    for (let k = 0; k < 4; k++) p.box(0.4 - k * 0.012, 0.1 - k * 0.022, 0.03, 0, 0.012, 0.332 + k * 0.026, k % 2 ? 0xece4d2 : 0xe2d8c4);
    for (const s of [-1, 1]) {
      const x = s * 0.29, z = 0.39;
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.13).rotateX(0.18).rotateY(a), x + Math.cos(a) * 0.016, 0.075, z + Math.sin(a) * 0.016, 0xa8783a); }
      p.cyl(0.038, 0.02, 0.03, 8, x, 0.13, z, 0xb88a42);
      p.cone(0.026, 0.06, 5, x, 0.155, z, C.flame, true);
      smoke(x, 0.22, z, 1);
    }
    for (const [x, c] of [[-0.12, C.terracotta], [0.13, 0xc8a070]] as [number, number][]) { p.cyl(0.016, 0.024, 0.045, 7, x, 0.012, 0.41, c); p.cyl(0.009, 0.014, 0.02, 6, x, 0.057, 0.41, c); }
    p.sphere(0.02, 0.06, 0.025, 0.415, 0xe8c050, 0, 0.7);
    figure(p, 0, 0.29, 0xf2ead8, 0, false, 0xd8d4cc, 'idle', 0.1); figure(p, 0.17, 0.41, 0xb8443a, Math.PI + 0.4);
  } else if (age === 1) {
    p.box(0.88, 0.06, 0.74, 0, 0, 0, C.stone); p.box(0.78, 0.06, 0.64, 0, 0.06, 0, 0xe6dccb);
    for (const [x, z] of [[-0.3, 0.22], [0.3, 0.22], [-0.3, -0.22], [0.3, -0.22], [0, 0.22], [0, -0.22]]) p.cyl(0.045, 0.05, 0.36, 7, x, 0.12, z, C.white);
    p.box(0.74, 0.04, 0.6, 0, 0.48, 0, C.white);
    p.gable(0.8, 0.2, 0.68, 0, 0.52, 0, C.terracotta, 0);
    p.box(0.16, 0.2, 0.2, 0, 0.12, -0.05, C.stone);
    p.box(0.08, 0.1, 0.02, 0, 0.14, 0.06, C.win, 0, true);
  } else if (age === 2) {
    villageChurch(p);
  } else if (age === 3) {
    // cathédrale gothique : façade à deux tours et rosace, nef et bas-côtés, arcs-boutants, transept, flèche à la croisée, abside
    const st = 0xd8d0c2, sl = 0x6f7c96, glass = 0x6a7ad8, rose = 0xb48ad8;
    sink(0.012);
    for (let i = 0; i < 18; i++) p.box(0.1, 0.004, 0.1, -0.42 + (i % 6) * 0.17, 0.012, 0.3 + Math.floor(i / 6) * 0.06, dark(0xd9d2c4, 0.9 + (i % 3) * 0.04));
    // nef et bas-côtés
    p.box(0.28, 0.36, 0.52, 0, 0.012, -0.1, st);
    for (const s of [-1, 1]) stones(p, s * 0.14, -0.1, 0.52, 0.22, 0.37, s * Math.PI / 2, st, 0.4, 310 + s);
    roof(p, 0, 0.372, -0.1, { w: 0.52, d: 0.28, h: 0.2, color: sl, wall: st, ry: Math.PI / 2, len: 0.56, ov: 0.03, courses: true });
    for (const s of [-1, 1]) {
      p.box(0.1, 0.2, 0.52, s * 0.19, 0.012, -0.1, st);
      p.add(new THREE.BoxGeometry(0.13, 0.015, 0.54), s * 0.2, 0.232, -0.1, sl, 0, false, -s * 0.35);
      for (const z of [-0.3, -0.06, 0.06]) {
        // fenêtres hautes et basses à vitraux, contrefort, arc-boutant et pinacle
        p.box(0.012, 0.075, 0.035, s * 0.141, 0.26, z, glass, 0, true); p.box(0.012, 0.06, 0.03, s * 0.241, 0.08, z, glass, 0, true);
        p.box(0.035, 0.28, 0.04, s * 0.3, 0.012, z, st); p.cone(0.024, 0.08, 4, s * 0.3, 0.29, z, st);
        p.add(new THREE.BoxGeometry(0.17, 0.02, 0.025), s * 0.22, 0.31, z, st, 0, false, -s * 0.36);
      }
    }
    // transept, rosaces des croisillons, tour et flèche de la croisée
    p.box(0.6, 0.36, 0.14, 0, 0.012, -0.2, st);
    roof(p, 0, 0.372, -0.2, { w: 0.6, d: 0.14, h: 0.1, color: sl, wall: st, len: 0.62, ov: 0.02, courses: true });
    for (const s of [-1, 1]) {
      p.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12).rotateZ(Math.PI / 2), s * 0.301, 0.24, -0.2, rose, 0, true);
      p.add(new THREE.TorusGeometry(0.047, 0.008, 4, 12).rotateY(Math.PI / 2), s * 0.304, 0.24, -0.2, st);
    }
    p.box(0.13, 0.12, 0.13, 0, 0.5, -0.2, st);
    for (const [dx, dz, w, d] of [[0, 0.066, 0.05, 0.01], [0.066, 0, 0.01, 0.05]]) for (const s of [-1, 1]) p.box(w, 0.07, d, dx * s, 0.52, -0.2 + dz * s, 0x2a2622);
    p.cone(0.085, 0.36, 8, 0, 0.62, -0.2, sl);
    p.box(0.01, 0.07, 0.01, 0, 0.97, -0.2, C.gold); p.box(0.04, 0.01, 0.01, 0, 1.01, -0.2, C.gold);
    // abside au chevet
    p.cyl(0.14, 0.14, 0.36, 10, 0, 0.012, -0.36, st);
    p.cone(0.16, 0.16, 10, 0, 0.372, -0.36, sl);
    for (const a of [-0.9, 0, 0.9]) p.box(0.035, 0.075, 0.012, Math.sin(Math.PI + a) * 0.141, 0.22, -0.36 + Math.cos(Math.PI + a) * 0.141, glass, Math.PI + a, true);
    // façade : deux tours carrées à balustrade et pinacles, galerie des rois, rosace, portails
    for (const s of [-1, 1]) {
      const x = s * 0.17;
      p.box(0.13, 0.66, 0.13, x, 0.012, 0.2, st);
      stones(p, x, 0.265, 0.13, 0.03, 0.67, 0, st, 0.45, 320 + s);
      quoins(p, x + s * 0.065, 0.265, 0.03, 0.67, s, 1, 0xece4d4);
      for (const y of [0.3, 0.52]) p.box(0.14, 0.015, 0.14, x, y, 0.2, 0xece4d4);
      p.box(0.035, 0.12, 0.012, x - 0.025, 0.56, 0.266, 0x2a2622); p.box(0.035, 0.12, 0.012, x + 0.025, 0.56, 0.266, 0x2a2622);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.cone(0.012, 0.07, 4, x + dx * 0.058, 0.672, 0.2 + dz * 0.058, st);
      p.box(0.14, 0.02, 0.14, x, 0.672, 0.2, st);
      p.box(0.05, 0.1, 0.012, x, 0.012, 0.266, C.door); p.gable(0.014, 0.035, 0.06, x, 0.112, 0.266, st, Math.PI / 2);
    }
    p.box(0.21, 0.5, 0.08, 0, 0.012, 0.2, st); p.gable(0.21, 0.12, 0.08, 0, 0.512, 0.2, st);
    for (let i = 0; i < 7; i++) p.box(0.018, 0.035, 0.008, -0.075 + i * 0.025, 0.27, 0.242, 0x5a5048);
    p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 14).rotateX(Math.PI / 2), 0, 0.38, 0.241, rose, 0, true);
    p.add(new THREE.TorusGeometry(0.062, 0.01, 4, 14), 0, 0.38, 0.246, st);
    for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.11, 0.006, 0.006).rotateZ((k * Math.PI) / 4), 0, 0.38, 0.248, st);
    p.box(0.1, 0.16, 0.014, 0, 0.012, 0.241, C.door); p.gable(0.02, 0.07, 0.13, 0, 0.172, 0.243, st, Math.PI / 2);
    p.box(0.07, 0.04, 0.006, 0, 0.18, 0.252, C.gold);
    // parvis : réverbères, bancs, arbres
    for (const s of [-1, 1]) {
      p.cyl(0.006, 0.008, 0.2, 5, s * 0.32, 0.012, 0.36, 0x3c4a44); p.box(0.025, 0.03, 0.025, s * 0.32, 0.21, 0.36, 0xffe2a0, 0, true);
      p.box(0.1, 0.012, 0.03, s * 0.32, 0.03, 0.44, C.wood); for (const d of [-0.04, 0.04]) p.box(0.008, 0.03, 0.025, s * 0.32 + d, 0.012, 0.44, 0x3c4a44);
      tree(p, s * 0.42, 0.18, 0.8, 0x8fbf72);
    }
  } else {
    // église moderne : nef blanche à lames de béton sous un grand toit d'ardoise à joints debout, verrière de vitraux
    // colorés et grande croix en façade, auvent et perron, abside au chevet, chapelle basse, campanile ajouré (abat-sons,
    // horloge, deux cloches, croix dorée), parvis dallé entouré d'un muret fleuri, statue sur son socle, arbres, bancs,
    // réverbères, panneau d'affichage et vélos
    const white = 0xf2f0ea, roofC = 0x5d6878, glassC = [0xd84a5a, 0x3c7fd8, 0xe8c66a, 0x4fa860, 0x9a5ad8];
    sink(0.02);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) p.box(0.075, 0.003, 0.075, -0.24 + i * 0.09, 0.02, 0.27 + j * 0.08, (i + j) % 2 ? 0xd2ccc0 : 0xdcd6ca);
    // nef, lames de béton, toit à joints debout, abside
    p.box(0.42, 0.3, 0.6, -0.06, 0.02, -0.1, white);
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) p.box(0.03, 0.3, 0.02, -0.06 + sx * 0.222, 0.02, -0.37 + k * 0.105, 0xe4e2dc);
    p.gable(0.66, 0.2, 0.48, -0.06, 0.32, -0.1, roofC, Math.PI / 2);
    for (let k = 0; k < 7; k++) for (const sx of [-1, 1]) p.add(new THREE.BoxGeometry(0.31, 0.008, 0.008).rotateZ(-sx * 0.695), -0.06 + sx * 0.12, 0.427, -0.4 + k * 0.1, 0x7d8a9a);
    p.box(0.02, 0.02, 0.66, -0.06, 0.515, -0.1, 0x7d8a9a);
    p.cyl(0.14, 0.14, 0.26, 10, -0.06, 0.02, -0.4, white);
    p.cone(0.15, 0.1, 10, -0.06, 0.28, -0.4, roofC);
    for (let i = 0; i < 3; i++) { const a = Math.PI + (i - 1) * 0.6; p.box(0.02, 0.12, 0.012, -0.06 + Math.sin(a) * 0.142, 0.1, -0.4 + Math.cos(a) * 0.142, glassC[i + 1], a, true); }
    // pignon de façade, verrière de vitraux, grande croix en relief, auvent, perron, portes
    p.gable(0.02, 0.2, 0.42, -0.06, 0.32, 0.205, white, Math.PI / 2);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const x = -0.06 + (i - 2) * 0.05, y = 0.12 + j * 0.06, top = 0.32 + 0.2 * (1 - Math.abs(i - 2) / 2.6);
      if (y + 0.05 < top && !(i === 2)) p.box(0.042, 0.052, 0.012, x, y, 0.205, glassC[(i + j * 2) % glassC.length], 0, true);
    }
    for (let i = -3; i <= 3; i++) { const dx = i * 0.05 + (i > 0 ? -0.025 : i < 0 ? 0.025 : 0); p.box(0.006, 0.31 - Math.abs(dx) * 0.95, 0.016, -0.06 + dx, 0.1, 0.21, 0x5d6878); }
    p.box(0.03, 0.34, 0.02, -0.06, 0.12, 0.218, C.white); p.box(0.16, 0.03, 0.02, -0.06, 0.34, 0.218, C.white);
    p.box(0.12, 0.09, 0.016, -0.06, 0.02, 0.212, C.door); p.box(0.003, 0.09, 0.018, -0.06, 0.02, 0.214, 0x5a4232);
    for (const sx of [-1, 1]) p.box(0.006, 0.02, 0.008, -0.06 + sx * 0.012, 0.06, 0.222, C.gold);
    p.add(new THREE.BoxGeometry(0.22, 0.012, 0.1), -0.06, 0.12, 0.25, roofC, 0, false, 0, 0.08);
    for (const sx of [-1, 1]) p.box(0.008, 0.1, 0.008, -0.06 + sx * 0.1, 0.02, 0.29, 0x5d6878);
    for (let k = 0; k < 2; k++) p.box(0.26 + k * 0.04, 0.01, 0.04, -0.06, 0.02 - k * 0.0, 0.24 + k * 0.035, 0xd2ccc0);
    // fentes de lumière sur les côtés
    for (const sx of [-1, 1]) for (const z of [-0.32, -0.21, -0.1, 0.01, 0.12]) p.box(0.012, 0.2, 0.025, -0.06 + sx * 0.212, 0.06, z + 0.05, glassC[Math.abs(Math.round(z * 100)) % 5], 0, true);
    // chapelle basse
    p.box(0.16, 0.16, 0.24, -0.36, 0.02, -0.22, 0xe8e4dc); p.box(0.18, 0.02, 0.26, -0.36, 0.18, -0.22, roofC);
    p.box(0.012, 0.1, 0.05, -0.441, 0.05, -0.22, glassC[1], 0, true); p.box(0.05, 0.08, 0.012, -0.36, 0.02, -0.098, C.door);
    // campanile ajouré : fût, horloge, abat-sons, deux cloches, toit, croix
    const tx = 0.3, tz = -0.24;
    p.box(0.13, 0.5, 0.13, tx, 0.02, tz, white);
    for (const sx of [-1, 1]) p.box(0.012, 0.5, 0.135, tx + sx * 0.06, 0.02, tz, 0xe4e2dc);
    for (let y = 0.1; y < 0.36; y += 0.12) p.box(0.02, 0.07, 0.012, tx, y, tz + 0.066, glassC[1], 0, true);
    p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 14).rotateX(Math.PI / 2), tx, 0.44, tz + 0.068, C.white);
    p.box(0.004, 0.025, 0.004, tx, 0.445, tz + 0.074, 0x2a2a2a); p.box(0.018, 0.004, 0.004, tx + 0.006, 0.44, tz + 0.074, 0x2a2a2a);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.022, 0.16, 0.022, tx + dx * 0.054, 0.52, tz + dz * 0.054, white);
    for (const [ry, dx, dz] of [[0, 0, 1], [0, 0, -1], [Math.PI / 2, 1, 0], [Math.PI / 2, -1, 0]] as [number, number, number][]) for (let k = 0; k < 3; k++) p.add(new THREE.BoxGeometry(0.08, 0.008, 0.02), tx + dx * 0.058, 0.55 + k * 0.035, tz + dz * 0.058, 0x8a96a2, ry, false, 0, 0.5);
    // les deux cloches sonnent à toute volée pour la noce : joug, cloche évasée, battant
    p.box(0.1, 0.008, 0.008, tx, 0.65, tz, 0x5a4a3a);
    for (const [bx, r, ph] of [[-0.022, 0.03, 0.55], [0.026, 0.022, 0.7]]) {
      const b = swing([tx + bx, 0.645, tz], [1, 0, 0], 0.5, ph);
      b.box(0.01, 0.012, r * 1.4, 0, -0.008, 0, 0x5a4a3a);
      b.cyl(r * 0.45, r, r * 1.5, 10, 0, -0.012 - r * 1.5, 0, C.gold);
      b.cyl(r * 1.05, r * 1.05, 0.004, 10, 0, -0.014 - r * 1.5, 0, dark(C.gold, 0.8));
      b.sphere(r * 0.25, 0, -0.016 - r * 1.6, 0, 0x6a5a3a);
    }
    p.box(0.15, 0.025, 0.15, tx, 0.68, tz, roofC); p.pyramid(0.14, 0.06, 0.14, tx, 0.705, tz, roofC);
    p.box(0.012, 0.14, 0.012, tx, 0.765, tz, C.gold); p.box(0.07, 0.012, 0.012, tx, 0.85, tz, C.gold);
    // parvis : muret fleuri, statue sur son socle, arbres, bancs, réverbères, panneau d'affichage, vélos
    for (const sx of [-1, 1]) { p.box(0.3, 0.05, 0.03, -0.06 + sx * 0.3, 0.02, 0.46, 0xd2ccc0); for (let k = 0; k < 6; k++) p.sphere(0.02, -0.06 + sx * (0.18 + k * 0.045), 0.08, 0.46, [C.pink, C.butter, 0xd84a3e, C.lav, C.white, 0xe8a83c][k], 0, 0.8); }
    p.box(0.06, 0.08, 0.06, 0.22, 0.02, 0.32, 0xd2ccc0); p.box(0.03, 0.08, 0.025, 0.22, 0.1, 0.32, 0xf2f2f2); p.sphere(0.016, 0.22, 0.2, 0.32, 0xf2f2f2); p.cone(0.03, 0.06, 6, 0.22, 0.1, 0.32, 0x8fb8e4);
    for (const x of [-0.4, 0.38]) tree(p, x, 0.3, 0.7);
    for (const x of [-0.26, 0.08]) { p.box(0.1, 0.014, 0.035, x, 0.045, 0.4, C.wood); p.box(0.1, 0.035, 0.008, x, 0.06, 0.418, C.wood); for (const d of [-0.035, 0.035]) p.box(0.012, 0.025, 0.03, x + d, 0.02, 0.4, 0x5d6878); }
    for (const x of [-0.44, 0.44]) { p.cyl(0.006, 0.008, 0.2, 5, x, 0.02, 0.2, 0x5d6878); p.box(0.025, 0.025, 0.025, x, 0.22, 0.2, 0xffe2a0, 0, true); }
    p.box(0.01, 0.12, 0.01, -0.36, 0.02, 0.0, 0x5d6878); p.box(0.1, 0.07, 0.01, -0.36, 0.1, 0.0, 0x8a6a4a); p.box(0.08, 0.05, 0.004, -0.36, 0.11, 0.006, 0xf2ece0);
    for (let k = 0; k < 3; k++) { const x = 0.34 + k * 0.05; for (const d of [-0.025, 0.025]) p.add(new THREE.TorusGeometry(0.02, 0.004, 4, 10).rotateY(Math.PI / 2), x, 0.04, -0.07 + d, 0x3c3c40); p.box(0.004, 0.004, 0.05, x, 0.05, -0.07, [0xd8553c, 0x3c7fd8, 0x4fa860][k]); }
    // la noce sur le perron : les mariés sous la pluie de riz et de pétales, les invités qui les acclament, la voiture
    // blanche enrubannée qui les attend ; les bacs fleuris de part et d'autre de la porte
    figure(p, -0.085, 0.3, 0xf8f6f2, 0, false, 0xc8a070, 'idle', 0.02);
    lifeSize(p, -0.085, 0.02, 0.3, () => p.add(new THREE.ConeGeometry(0.034, 0.08, 8).translate(0, 0.04, 0), -0.085, 0.02, 0.3, 0xf8f6f2));
    figure(p, -0.035, 0.3, 0x2a2e38, 0, false, 0x3a2a20, 'idle', 0.02);
    for (const [x, z, c, hc] of [[-0.24, 0.37, 0x9a5ad8, 0x2a2420], [0.12, 0.38, 0x3c7fd8, 0x8a5a3a], [-0.16, 0.43, 0xe8a83c, 0xc8a070], [0.05, 0.43, 0xd8786c, 0x2a2420]] as number[][]) figure(p, x, z, c, Math.PI + (x < -0.06 ? 0.5 : -0.5), false, hc, 'cheer', 0.02);
    for (let k = 0; k < 14; k++) p.box(0.006, 0.006, 0.006, -0.06 + (hash2(k, 1, 251) - 0.5) * 0.24, 0.2 + hash2(k, 2, 251) * 0.12, 0.34 + hash2(k, 3, 251) * 0.06, k % 3 ? 0xffffff : C.pink, hash2(k, 4, 251) * 3);
    lifeSize(p, 0.33, 0.02, 0.12, () => {
      car(p, 0.33, 0.12, 0, 0xf4f2ee, 0.02);
      for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.006, 0.004, 0.24), 0.33 + s * 0.03, 0.14, 0.12, 0xffffff, 0, false, s * 0.6);
      p.sphere(0.022, 0.33, 0.15, 0.25, 0xffffff, 0, 0.7);
    });
    for (const sx of [-1, 1]) { p.box(0.05, 0.04, 0.05, -0.06 + sx * 0.12, 0.02, 0.25, 0xd2ccc0); for (const d of [-0.012, 0.012]) p.sphere(0.018, -0.06 + sx * 0.12 + d, 0.07, 0.25, d < 0 ? C.white : C.pink, 0, 0.8); }
    // les projecteurs au sol qui éclairent la façade la nuit
    for (const sx of [-1, 1]) { p.box(0.025, 0.015, 0.02, -0.06 + sx * 0.17, 0.02, 0.24, 0x3c3c40); p.box(0.02, 0.006, 0.004, -0.06 + sx * 0.17, 0.03, 0.229, 0xfff1c9, 0, true); }
  }
}

function mill(p: Parts, age: number) {
  if (age === 2) {
    // moulin à vent : tour octogonale à colombages sur socle de pierre, chapeau conique de bardeaux, quatre ailes en treillis
    p.cyl(0.28, 0.3, 0.08, 8, 0, 0, 0, C.stone);
    p.cyl(0.2, 0.26, 0.64, 8, 0, 0.08, 0, C.cream);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.add(new THREE.BoxGeometry(0.024, 0.65, 0.02), Math.cos(a) * 0.232, 0.4, Math.sin(a) * 0.232, C.darkwood, -a, false, 0.094); }
    for (const [y, r] of [[0.3, 0.244], [0.56, 0.222]]) p.add(new THREE.CylinderGeometry(r, r, 0.028, 8, 1, true), 0, y, 0, C.darkwood);
    p.cyl(0.235, 0.235, 0.035, 8, 0, 0.72, 0, C.darkwood);
    p.cone(0.28, 0.32, 8, 0, 0.755, 0, 0x8a5a44);
    p.sphere(0.022, 0, 1.08, 0, C.darkwood);
    p.box(0.1, 0.16, 0.02, 0, 0.08, 0.262, C.door); p.box(0.07, 0.08, 0.02, 0, 0.42, 0.226, C.win, 0, true);
    // ailes : un longeron, une toile tendue d'un côté, un treillis. Elles étaient dessinées sur le corps du moulin, donc
    // figées : elles forment maintenant la pièce qui tourne (spinner), autour de l'arbre qui sort du chapeau
    const hub = [0, 0.64, 0.3];
    p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8).rotateX(Math.PI / 2), hub[0], hub[1], hub[2] - 0.04, C.darkwood);
    const r = spinner([hub[0], hub[1], hub[2]], [0, 0, 1], 0.7);
    r.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8).rotateX(Math.PI / 2), 0, 0, 0.01, dark(C.darkwood, 0.85));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      r.add(new THREE.BoxGeometry(0.022, 0.6, 0.02).translate(0, 0.33, 0), 0, 0, 0, C.wood, 0, false, a);
      r.add(new THREE.BoxGeometry(0.12, 0.42, 0.008).translate(0.07, 0.4, -0.006), 0, 0, 0, 0xf4ead8, 0, false, a);
      r.add(new THREE.BoxGeometry(0.012, 0.44, 0.012).translate(0.135, 0.4, 0), 0, 0, 0, C.wood, 0, false, a);
      for (let j = 0; j < 4; j++) r.add(new THREE.BoxGeometry(0.15, 0.01, 0.012).translate(0.065, 0.22 + j * 0.12, 0.004), 0, 0, 0, C.wood, 0, false, a);
    }
    // la butte herbue sous le moulin, le chemin de terre jusqu'à la porte et ses marches de bois
    p.cyl(0.4, 0.46, 0.03, 12, 0, 0, 0, 0x7aa65a);
    p.box(0.12, 0.004, 0.24, 0, 0.03, 0.38, dark(C.dirt, 0.95));
    for (let k = 0; k < 2; k++) p.box(0.12, 0.025 + k * 0.025, 0.04, 0, 0.03, 0.31 - k * 0.035, C.wood);
    // rangs de bardeaux sur le chapeau, galerie de planches à mi-hauteur et son garde-corps
    for (const t of [0.25, 0.5, 0.75]) p.add(new THREE.CylinderGeometry(0.28 * (1 - t) + 0.006, 0.28 * (1 - t) + 0.006, 0.01, 8, 1, true), 0, 0.755 + 0.32 * t, 0, dark(0x8a5a44, 0.78));
    p.add(new THREE.CylinderGeometry(0.31, 0.31, 0.016, 8, 1, false, -Math.PI * 0.35, Math.PI * 0.7), 0, 0.3, 0, C.wood);
    for (let i = 0; i < 6; i++) { const a = -Math.PI * 0.3 + (i / 5) * Math.PI * 0.6; p.box(0.008, 0.07, 0.008, Math.sin(a) * 0.3, 0.316, Math.cos(a) * 0.3, C.darkwood); }
    p.add(new THREE.TorusGeometry(0.3, 0.005, 3, 8, Math.PI * 0.62).rotateX(Math.PI / 2).rotateY(-Math.PI * 0.19), 0, 0.385, 0, C.darkwood);
    // la queue du chapeau qui le tourne face au vent, appuyée au sol sur sa roue
    p.add(new THREE.BoxGeometry(0.02, 0.02, 0.5), 0.0, 0.45, -0.36, C.darkwood, 0, false, 0, -1.1);
    p.box(0.016, 0.21, 0.016, 0, 0.03, -0.47, C.darkwood); p.box(0.05, 0.02, 0.05, 0, 0.03, -0.47, C.stone);
    // la charrette du paysan et son âne, les sacs de grain qui attendent, la meule de rechange contre le mur, le meunier enfariné
    for (const [x, y, z, r] of [[0.2, 0.03, 0.28, 0.3], [0.25, 0.03, 0.24, -0.4], [0.22, 0.065, 0.26, 0.9], [0.3, 0.03, 0.3, 1.2]] as number[][])
      p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(0.9, 1.3, 0.8).translate(0, 0.035, 0), x, y, z, 0xd8c8a0, r);
    p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10).rotateX(Math.PI / 2).rotateZ(0.2), -0.24, 0.1, 0.18, C.stone, 0.6);
    lifeSize(p, 0.1, 0.03, 0.36, () => figure(p, 0.1, 0.36, 0xece4d4, 0.3, false, 0xe8e0d0, 'idle', 0.03));
    p.box(0.16, 0.05, 0.1, -0.16, 0.07, 0.42, 0x8a6a4a);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 8).rotateX(Math.PI / 2), -0.16, 0.07, 0.42 + s * 0.058, C.darkwood);
    for (const [dx, r] of [[-0.04, 0.4], [0.03, -0.2]]) p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.2, 0.8, 0.9), -0.16 + dx, 0.13, 0.42, 0xd8c8a0, r);
    for (const s of [-1, 1]) p.box(0.12, 0.008, 0.008, -0.29, 0.09, 0.42 + s * 0.03, C.wood);
    lifeSize(p, -0.34, 0.03, 0.42, () => horse(p, -0.34, 0.42, Math.PI, 0x8a8078, 0.03));
    // poules qui picorent le grain tombé, carré de choux, piquets de la clôture
    for (const [x, z, c] of [[0.36, -0.1, 0xf4f0e8], [0.4, -0.02, 0xb8743a], [0.32, 0.05, 0xf4f0e8]] as number[][]) { p.box(0.025, 0.02, 0.016, x, 0.035, z, c); p.box(0.008, 0.008, 0.006, x + 0.016, 0.05, z, 0xd84a3e); }
    for (let i = 0; i < 6; i++) p.sphere(0.022, -0.36 + (i % 3) * 0.06, 0.045, -0.24 + Math.floor(i / 3) * 0.07, i % 2 ? 0x6fa35a : 0x8fbf6a, 0, 0.7);
    for (let i = 0; i < 7; i++) p.box(0.012, 0.07, 0.012, -0.46 + i * 0.05, 0.03, -0.34, C.darkwood);
    p.box(0.32, 0.01, 0.01, -0.31, 0.08, -0.34, C.wood);
  } else if (age === 3) {
    // minoterie à vapeur : haut moulin de brique sur trois niveaux (bandeaux de pierre, fenêtres cintrées, lucarne et potence
    // du monte-sacs), salle des machines à grandes baies, haute cheminée cerclée de fer qui fume ; quai de chargement, sacs
    // de farine, tas de charbon, enseigne
    sink(0.012);
    const brick = 0xa85e50, band = 0xe2d8c4, mx = -0.1, mz = -0.1, W = 0.46, D = 0.36, H = 0.5;
    p.box(W, H, D, mx, 0.012, mz, brick);
    stones(p, mx, mz + D / 2, W, 0.012, H, 0, dark(brick, 0.86), 0.4, 380);
    stones(p, mx - W / 2, mz, D, 0.012, H, -Math.PI / 2, dark(brick, 0.86), 0.4, 381);
    for (const x of [mx - W / 2, mx + W / 2]) quoins(p, x, mz + D / 2, 0.012, H, x < mx ? -1 : 1, 1, band);
    for (const y of [0.18, 0.34]) p.box(W + 0.016, 0.018, D + 0.016, mx, y, mz, band);
    for (const [y, h] of [[0.06, 0.09], [0.215, 0.09], [0.37, 0.08]]) {
      for (const x of [mx - 0.15, mx + 0.15]) { p.box(0.07, h, 0.02, x, y, mz + D / 2 + 0.004, C.win, 0, true); archTop(p, x, y + h, mz + D / 2 + 0.006, 0.035, band); p.box(0.008, h, 0.006, x, y, mz + D / 2 + 0.016, C.darkwood); }
      for (const z of [mz - 0.1, mz + 0.06]) p.box(0.02, h, 0.06, mx - W / 2 - 0.004, y, z, C.win, 0, true);
    }
    // porte de chargement de chaque niveau au milieu de la façade, la potence et le sac qui monte
    for (const y of [0.04, 0.2, 0.36]) p.box(0.09, 0.12, 0.016, mx, y, mz + D / 2 + 0.004, 0x5a4636);
    p.box(0.012, 0.012, 0.14, mx, 0.5, mz + D / 2 + 0.06, C.darkwood); p.box(0.012, 0.08, 0.012, mx, 0.43, mz + D / 2 + 0.006, C.darkwood);
    p.box(0.003, 0.12, 0.003, mx, 0.38, mz + D / 2 + 0.12, 0x3a3030);
    p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1, 1.3, 0.9), mx, 0.35, mz + D / 2 + 0.12, 0xf0ead8);
    roof(p, mx, H + 0.012, mz, { w: W, d: D, h: 0.16, color: C.slate, wall: brick, len: W + 0.06, courses: true });
    p.box(0.1, 0.1, 0.1, mx, H + 0.03, mz + D / 2 - 0.06, brick); p.pyramid(0.12, 0.06, 0.12, mx, H + 0.13, mz + D / 2 - 0.06, C.slate);
    // salle des machines : brique, grandes baies cintrées, toit de zinc, lanterneau
    const ex = 0.25, ez = -0.12, EW = 0.2, ED = 0.3, EH = 0.26;
    p.box(EW, EH, ED, ex, 0.012, ez, brick);
    stones(p, ex, ez + ED / 2, EW, 0.012, EH, 0, dark(brick, 0.86), 0.4, 382);
    for (const z of [ez - 0.08, ez + 0.06]) { p.box(0.02, 0.15, 0.07, ex + EW / 2 + 0.004, 0.05, z, C.win, 0, true); archTop(p, ex + EW / 2 + 0.006, 0.2, z, 0.035, band); }
    p.box(0.08, 0.16, 0.02, ex, 0.05, ez + ED / 2 + 0.004, C.win, 0, true); archTop(p, ex, 0.21, ez + ED / 2 + 0.006, 0.04, band);
    roof(p, ex, EH + 0.012, ez, { w: ED, d: EW, h: 0.08, color: 0x7d8a96, wall: brick, ry: Math.PI / 2, len: ED + 0.04 });
    p.box(0.05, 0.03, 0.16, ex, EH + 0.09, ez, 0x7d8a96); p.box(0.052, 0.018, 0.14, ex, EH + 0.075, ez, C.glass, 0, true);
    // haute cheminée de brique, cerclée de fer, couronnée, qui fume
    p.box(0.1, 0.08, 0.1, 0.32, 0.012, -0.36, brick);
    p.cyl(0.032, 0.05, 0.9, 10, 0.32, 0.09, -0.36, brick);
    for (const y of [0.35, 0.6, 0.85]) p.cyl(0.05 - y * 0.017, 0.05 - y * 0.017, 0.012, 10, 0.32, y, -0.36, 0x3c3c40);
    p.cyl(0.044, 0.036, 0.04, 10, 0.32, 0.99, -0.36, band);
    smoke(0.32, 1.06, -0.36, 2);
    // quai de chargement : plancher, sacs de farine empilés, balance, enseigne de la minoterie
    p.box(0.42, 0.06, 0.12, mx, 0.012, mz + D / 2 + 0.07, C.darkwood);
    for (let i = 0; i < 7; i++) p.box(0.012, 0.062, 0.012, mx - 0.2 + i * 0.066, 0.012, mz + D / 2 + 0.128, dark(C.darkwood, 0.8));
    for (const [x, y, z, r] of [[-0.24, 0.075, 0.17, 0.2], [-0.18, 0.075, 0.18, -0.3], [-0.21, 0.11, 0.175, 0.1], [0.0, 0.075, 0.17, 1.4], [0.06, 0.075, 0.18, 0.4]])
      p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.2, 0.75, 0.9), x, y, z, 0xf0ead8, r);
    p.box(0.26, 0.05, 0.012, mx, 0.42, mz + D / 2 + 0.024, 0x2c3e4a); for (let k = 0; k < 9; k++) p.box(0.016, 0.022, 0.004, mx - 0.1 + k * 0.025, 0.433, mz + D / 2 + 0.032, C.gold);
    // charbon de la chaudière, brouette, tonneaux ; pavés de la cour
    p.cone(0.09, 0.07, 7, 0.3, 0.012, 0.14, 0x2a2826); p.cone(0.05, 0.04, 6, 0.38, 0.012, 0.2, 0x34322f);
    p.box(0.07, 0.03, 0.05, 0.2, 0.04, 0.3, 0x6a5a4a, 0.4); p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(Math.PI / 2), 0.24, 0.03, 0.33, 0x3c3c40);
    for (const [x, z] of [[0.42, -0.08], [0.42, 0.0]]) { p.cyl(0.03, 0.03, 0.07, 8, x, 0.012, z, 0x8a5a3a); p.cyl(0.031, 0.031, 0.006, 8, x, 0.05, z, 0x3c3c40); }
    cobbles(p, -0.46, 0.18, 0.46, 0.46, 0x9d9890, 0.012, 383);
    lampPost(p, 0.38, 0.4, 0.3);
  } else {
    // éolienne : socle de béton, mât blanc à brides et bande verte au pied, porte et son palier ; la nacelle se tourne face au
    // vent et le rotor à trois pales (bouts rouges) tourne devant, feu de balisage au sommet ; poste de livraison, aire de
    // grutage, chemin de gravier, camionnette du technicien casqué, moutons qui paissent au pied
    p.cyl(0.2, 0.22, 0.03, 8, 0, 0, 0, 0xc8c4bc);
    p.cyl(0.14, 0.17, 0.05, 10, 0, 0.03, 0, C.stone);
    p.cyl(0.03, 0.06, 1.0, 10, 0, 0.08, 0, C.white);
    p.cyl(0.061, 0.062, 0.03, 10, 0, 0.08, 0, 0x6fa85a); p.cyl(0.059, 0.061, 0.02, 10, 0, 0.11, 0, 0x9ccf92);
    for (const y of [0.42, 0.75]) { const r = 0.06 - ((y - 0.08) / 1.0) * 0.03 + 0.003; p.cyl(r, r, 0.012, 10, 0, y, 0, 0xd8dce2); }
    p.box(0.035, 0.065, 0.012, 0, 0.1, 0.058, 0x5d6878);
    p.box(0.08, 0.008, 0.05, 0, 0.096, 0.085, 0x8a8f96); p.box(0.03, 0.06, 0.03, 0, 0.03, 0.1, 0x8a8f96);
    for (const s of [-1, 1]) p.box(0.004, 0.04, 0.05, s * 0.04, 0.104, 0.085, 0xd8dce2);
    p.box(0.012, 0.012, 0.012, 0, 1.125, 0, 0xff3a3a, 0, true);
    // la nacelle et le cône du moyeu se tournent face au vent, le rotor devant
    const hd = vane(0, 0, 0);
    hd.box(0.1, 0.1, 0.24, 0, 1.02, 0.0, C.white); hd.box(0.102, 0.012, 0.242, 0, 1.06, 0.0, 0xd8dce2);
    hd.box(0.04, 0.02, 0.06, 0, 1.12, -0.07, 0xc4cad2); hd.cyl(0.004, 0.004, 0.05, 4, 0, 1.12, -0.11, 0x9aa3ad);
    hd.box(0.03, 0.015, 0.03, 0.02, 1.15, -0.11, 0x9aa3ad, 0.5);
    const r = spinner([0, 1.07, 0.15], [0, 0, 1], 1.4);
    r.add(new THREE.ConeGeometry(0.05, 0.1, 10).rotateX(Math.PI / 2), 0, 0, 0.04, C.white);
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      r.add(new THREE.CylinderGeometry(0.008, 0.028, 0.52, 4).scale(1, 1, 0.3).rotateY(0.3).translate(0, 0.3, 0).rotateZ(a), 0, 0, 0, C.white);
      r.add(new THREE.CylinderGeometry(0.006, 0.009, 0.06, 4).scale(1, 1, 0.3).rotateY(0.3).translate(0, 0.54, 0).rotateZ(a), 0, 0, 0, 0xd84a3e);
    }
    // poste de livraison : caisson clair à ouïes, pancarte jaune ; câble enterré jusqu'au mât
    p.box(0.12, 0.08, 0.08, -0.26, 0.0, 0.16, 0xd8dcd4); p.box(0.13, 0.01, 0.09, -0.26, 0.08, 0.16, 0x8a8f96);
    for (let k = 0; k < 4; k++) p.box(0.016, 0.04, 0.004, -0.3 + k * 0.026, 0.02, 0.201, 0xa8aeb6);
    p.box(0.025, 0.025, 0.004, -0.22, 0.05, 0.202, 0xf2c23a);
    p.box(0.2, 0.004, 0.02, -0.15, 0.0, 0.1, 0x8a7a68, -0.5);
    // aire de grutage et chemin de gravier vers la route, la camionnette, le technicien
    p.box(0.3, 0.008, 0.22, 0.24, 0.0, 0.16, 0xb8b2a6);
    p.box(0.12, 0.006, 0.24, 0.24, 0.0, 0.39, 0xc4bcae);
    // (la camionnette et les moutons, comme le technicien, gardent la taille des habitants quand l'éolienne grandit)
    lifeSize(p, 0.26, 0.008, 0.16, () => { car(p, 0.26, 0.16, Math.PI / 2, C.white, 0.008); p.box(0.2, 0.016, 0.004, 0.26, 0.047, 0.226, 0x2c7a5a); });
    figure(p, 0.05, 0.27, 0xf28a3c, -2.4, false, 0xf2f2ee);
    // moutons qui paissent
    for (const [x, z, ry] of [[-0.3, -0.3, 0.6], [-0.18, -0.4, -0.4], [0.3, -0.28, 2.2]]) lifeSize(p, x, 0, z, () => {
      p.add(new THREE.IcosahedronGeometry(0.04, 0).scale(1, 0.75, 1.35), x, 0.05, z, 0xf2efe6, ry);
      p.box(0.025, 0.025, 0.035, x + Math.sin(ry) * 0.06, 0.04, z + Math.cos(ry) * 0.06, 0x3c3530, ry);
      for (const [u, w] of [[-0.02, -0.03], [0.02, -0.03], [-0.02, 0.03], [0.02, 0.03]]) p.box(0.008, 0.03, 0.008, x + u * Math.cos(ry) + w * Math.sin(ry), 0, z - u * Math.sin(ry) + w * Math.cos(ry), 0x3c3530);
    });
  }
}

/**
 * Le monument de la victoire (2 × 2, la guerre des deux îles gagnée aux côtés de notre allié), sur une esplanade pavée que
 * traverse l'avenue. Au Médiéval, un obélisque de pierre claire gravé de frises, à bague et pyramidion dorés, sur un socle à
 * degrés orné de couronnes de laurier ; à ses pieds les trophées pris à l'ennemi (boucliers rouges, lances, un casque sur sa
 * hampe), deux gardes, des cyprès et des massifs. Dès l'Industriel, il devient un arc de triomphe : deux piles à colonnes
 * engagées et reliefs sculptés, la voûte à caissons, la clé ornée d'une couronne, l'attique et sa frise dorée sous un char
 * attelé de quatre chevaux, des statues aux angles ; réverbères le long de l'avenue, bancs et promeneurs. À l'époque moderne,
 * la flamme du souvenir brûle sous l'arche, cerclée de bornes et d'une chaîne, et les visiteurs la photographient
 */
function triumph(p: Parts, age: number) {
  const STONE = 0xeee6d4, PALE = 0xf7f1e4, SHADE = dark(0xeee6d4, 0.8), FOE = 0xc0392e, OURS = TEAM_A, ALLY = 0x2aa8a0, LAUREL = 0x5f8f4a;
  sink(0.012);
  // l'esplanade pavée, sa bordure, et l'avenue d'avant en arrière
  p.box(1.42, 0.012, 1.42, 0, 0.002, 0, dark(STONE, 0.86));
  cobbles(p, -0.68, -0.68, 0.68, 0.68, 0xe2d6bc, 0.012, 7);
  cobbles(p, -0.2, -0.95, 0.2, -0.7, 0xd4c6a8, 0.006, 8);
  cobbles(p, -0.2, 0.7, 0.2, 0.95, 0xd4c6a8, 0.006, 9);
  // aux quatre coins, des massifs bordés de buis et leurs fleurs
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]] as [number, number][]) {
    p.cyl(0.1, 0.11, 0.03, 8, x, 0.012, z, 0x8fcf7e);
    for (let k = 0; k < 5; k++) p.sphere(0.018, x + Math.cos(k * 1.3) * 0.06, 0.05, z + Math.sin(k * 1.3) * 0.06, [C.pink, 0xd84a3e, C.butter, C.lav, C.white][k], 0, 0.8);
  }
  for (const s of [-1, 1]) { hedge(p, s * 0.82, 0, 0.06, 0.9, 0.06, 0.012); }
  // une couronne de laurier : un anneau vert et son nœud doré
  const wreath = (x: number, y: number, z: number, r: number, ry = 0) => {
    p.add(new THREE.TorusGeometry(r, r * 0.28, 4, 12), x, y, z, LAUREL, ry);
    p.box(r * 0.5, r * 0.5, r * 0.3, x, y - r - r * 0.1, z, C.gold, ry);
  };
  if (age < 3) {
    // le socle à trois degrés, ses couronnes de laurier, la plaque gravée
    p.box(0.66, 0.05, 0.66, 0, 0.012, 0, STONE);
    p.box(0.5, 0.05, 0.5, 0, 0.062, 0, PALE);
    p.box(0.36, 0.13, 0.36, 0, 0.112, 0, STONE);
    p.box(0.38, 0.02, 0.38, 0, 0.242, 0, SHADE);
    for (const [ry, dx, dz] of [[0, 0, 1], [Math.PI / 2, 1, 0], [0, 0, -1], [Math.PI / 2, -1, 0]] as [number, number, number][]) wreath(dx * 0.183, 0.18, dz * 0.183, 0.035, ry);
    p.box(0.16, 0.05, 0.006, 0, 0.12, 0.182, C.gold);
    // l'obélisque effilé : sa bague dorée, ses frises gravées sur les quatre faces, son pyramidion
    p.add(new THREE.CylinderGeometry(0.085, 0.13, 0.95, 4).rotateY(Math.PI / 4).translate(0, 0.475, 0), 0, 0.262, 0, PALE);
    p.box(0.19, 0.025, 0.19, 0, 0.262, 0, C.gold);
    for (let k = 0; k < 5; k++) {
      const y = 0.38 + k * 0.15, half = 0.13 - (0.045 * (y - 0.262)) / 0.95;
      for (const [ry, dx, dz] of [[0, 0, 1], [Math.PI / 2, 1, 0], [0, 0, -1], [Math.PI / 2, -1, 0]] as [number, number, number][]) {
        p.box(half * 0.9, 0.008, 0.004, dx * half * 0.99, y, dz * half * 0.99, SHADE, ry);
        p.box(0.012, 0.05, 0.004, dx * half * 0.99, y + 0.02, dz * half * 0.99, SHADE, ry);
      }
    }
    p.pyramid(0.12, 0.1, 0.12, 0, 1.212, 0, C.gold);
    p.sphere(0.012, 0, 1.32, 0, C.gold);
    // les trophées pris à l'ennemi : des tas de boucliers rouges, deux lances croisées derrière chacun
    for (const [x, z, r] of [[-0.42, 0.24, 0.3], [0.42, 0.24, -0.3], [-0.42, -0.32, -0.4], [0.42, -0.32, 0.4]] as [number, number, number][]) {
      for (let k = 0; k < 3; k++) p.add(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 10).rotateX(Math.PI / 2 - 0.35), x + k * 0.045 - 0.045, 0.07 + k * 0.012, z, k % 2 ? FOE : 0xa83226, r);
      for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.005, 0.005, 0.32, 4), x, 0.16, z - 0.05, C.darkwood, r, false, s * 0.5);
    }
    // un trophée d'armes : un casque et une cuirasse ennemis sur leur hampe
    p.cyl(0.006, 0.008, 0.36, 5, 0.3, 0.012, 0.42, C.darkwood);
    p.box(0.07, 0.08, 0.04, 0.3, 0.24, 0.42, FOE); p.sphere(0.03, 0.3, 0.35, 0.42, 0x9aa3ad, 0, 0.9); p.box(0.08, 0.008, 0.008, 0.3, 0.31, 0.42, C.darkwood);
    // les cyprès de part et d'autre, deux gardes à l'entrée de l'avenue
    for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) cypress(p, s * 0.62, z, 0.26);
    figure(p, -0.27, 0.66, OURS, 0); figure(p, 0.27, 0.66, OURS, 0);
    for (const s of [-1, 1]) p.cyl(0.004, 0.004, 0.2, 4, s * 0.27 + s * 0.035, 0.012, 0.66, C.darkwood);
    figure(p, 0.5, -0.1, ALLY, -2.2); figure(p, 0.58, -0.02, C.butter, -2.6, false, 0x6a4a2a);
  } else {
    // l'arc : deux piles, chacune avec ses colonnes engagées, ses reliefs, sa corniche
    const W = 0.34, H = 0.62, D = 0.42, GAP = 0.32, spring = 0.07 + H * 0.62;
    for (const s of [-1, 1]) {
      const x = s * (GAP / 2 + W / 2);
      p.box(W + 0.05, 0.05, D + 0.05, x, 0.012, 0, STONE);
      p.box(W, H, D, x, 0.062, 0, PALE);
      for (const fz of [-1, 1]) {
        for (const cx of [-0.11, 0.11]) p.add(new THREE.CylinderGeometry(0.022, 0.025, H - 0.06, 8, 1, false, 0, Math.PI).rotateY(fz > 0 ? 0 : Math.PI), x + cx, 0.062 + (H - 0.06) / 2, fz * (D / 2), PALE);
        // les reliefs : un cadre et ses personnages en léger relief
        p.box(0.16, 0.2, 0.006, x, 0.16, fz * (D / 2 + 0.002), SHADE);
        for (let k = 0; k < 3; k++) { p.box(0.022, 0.07, 0.008, x - 0.05 + k * 0.05, 0.19, fz * (D / 2 + 0.005), PALE); p.sphere(0.012, x - 0.05 + k * 0.05, 0.27, fz * (D / 2 + 0.006), PALE); }
        p.box(0.16, 0.05, 0.006, x, 0.42, fz * (D / 2 + 0.002), SHADE);
        wreath(x, 0.445, fz * (D / 2 + 0.008), 0.018);
      }
      p.box(W + 0.02, 0.022, D + 0.02, x, spring, 0, STONE);
    }
    // la voûte : l'arche, ses caissons, sa clé couronnée
    p.add(new THREE.TorusGeometry(GAP / 2, 0.045, 6, 12, Math.PI).scale(1, 1, D / 0.09), 0, spring, 0, PALE);
    p.box(GAP, 0.12, D, 0, 0.062 + H - 0.12, 0, PALE);
    for (let k = 0; k < 3; k++) p.box(GAP * 0.7, 0.003, 0.08, 0, spring + GAP / 2 - 0.01, -0.13 + k * 0.13, SHADE);
    for (const fz of [-1, 1]) { p.box(0.05, 0.07, 0.01, 0, spring + GAP / 2 - 0.03, fz * (D / 2 + 0.003), STONE); wreath(0, spring + GAP / 2 + 0.06, fz * (D / 2 + 0.01), 0.03); }
    // l'attique : sa frise dorée, son inscription, sa corniche
    const top = 0.062 + H;
    p.box(GAP + W * 2 + 0.07, 0.04, D + 0.07, 0, top, 0, STONE);
    p.box(GAP + W * 2, 0.17, D, 0, top + 0.04, 0, PALE);
    for (const fz of [-1, 1]) {
      p.box(GAP + W * 2 - 0.1, 0.05, 0.006, 0, top + 0.09, fz * (D / 2 + 0.002), C.gold);
      for (let k = 0; k < 9; k++) p.box(0.04, 0.012, 0.004, -0.4 + k * 0.1, top + 0.105, fz * (D / 2 + 0.006), SHADE);
    }
    p.box(GAP + W * 2 + 0.05, 0.025, D + 0.05, 0, top + 0.21, 0, STONE);
    // le char de la victoire et ses quatre chevaux, tout d'or ; une statue à chaque angle de l'attique
    const q = top + 0.235;
    p.box(0.12, 0.06, 0.1, 0, q, -0.04, C.gold);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10).rotateZ(Math.PI / 2), s * 0.065, q + 0.03, -0.06, C.gold);
    for (let k = 0; k < 4; k++) {
      const hx = -0.09 + k * 0.06;
      p.box(0.026, 0.055, 0.1, hx, q + 0.025, 0.08, C.gold);
      p.box(0.02, 0.045, 0.03, hx, q + 0.075, 0.14, C.gold, 0, false, -0.5);
      for (const lz of [0.04, 0.12]) p.box(0.008, 0.04, 0.008, hx, q - 0.012, lz, C.gold);
    }
    p.box(0.025, 0.1, 0.025, 0, q + 0.06, -0.06, C.gold); p.sphere(0.016, 0, q + 0.17, -0.06, C.gold);
    for (const sx of [-1, 1]) for (const fz of [-1, 1]) { p.box(0.05, 0.03, 0.05, sx * 0.47, q - 0.01, fz * 0.17, STONE); p.box(0.022, 0.08, 0.022, sx * 0.47, q + 0.02, fz * 0.17, PALE); p.sphere(0.014, sx * 0.47, q + 0.11, fz * 0.17, PALE); }
    // à l'époque moderne : la flamme du souvenir sous l'arche, ses bornes et sa chaîne ; des visiteurs qui la photographient
    if (age >= 4) {
      p.cyl(0.075, 0.085, 0.025, 10, 0, 0.012, 0, 0x6a6a72);
      p.cone(0.04, 0.12, 6, 0, 0.037, 0, C.flame, true); p.cone(0.022, 0.08, 5, 0.01, 0.04, 0.01, 0xffe08a, true);
      for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; p.cyl(0.008, 0.01, 0.06, 6, Math.cos(a) * 0.13, 0.012, Math.sin(a) * 0.13, 0x3a3a40); }
      p.add(new THREE.TorusGeometry(0.13, 0.003, 3, 18).rotateX(Math.PI / 2), 0, 0.06, 0, 0x3a3a40);
      figure(p, 0.12, 0.42, C.red, Math.PI); figure(p, -0.1, 0.46, C.sky, Math.PI, false, 0xc8a060);
      p.box(0.02, 0.014, 0.01, 0.12, 0.2, 0.395, 0x2a2a30);
    } else {
      figure(p, 0.1, 0.4, OURS, Math.PI); figure(p, -0.12, -0.42, ALLY, 0);
    }
    // l'avenue bordée de réverbères, des bancs et des promeneurs
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) lampPost(p, s * 0.26, z);
    for (const s of [-1, 1]) bench(p, s * 0.55, 0.58, 0);
    figure(p, 0.55, 0.62, C.lav, Math.PI, true); figure(p, -0.6, -0.3, C.mint, 1.2);
    for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) tree(p, s * 0.68, z, 0.9);
  }
  // les bannières de notre village et de l'allié aux quatre coins de l'esplanade
  for (const [x, z, col] of [[-0.68, 0.84, OURS], [0.68, 0.84, ALLY], [-0.68, -0.84, ALLY], [0.68, -0.84, OURS]] as [number, number, number][]) {
    p.cyl(0.007, 0.009, 0.62, 5, x, 0.012, z, C.metal);
    p.sphere(0.012, x, 0.645, z, C.gold);
    const f = sway([x, 0.6, z], [0, 1, 0], 0.25, 0.7);
    // la nôtre au blason du village (emblème, forme), celle de l'allié à son liseré d'or
    f.box(0.004, 0.1, 0.13, 0, -0.1, 0.065, col === OURS ? TEAM_FLAG : col);
    if (col !== OURS) f.box(0.005, 0.02, 0.13, 0, -0.1, 0.065, C.gold);
  }
  // des braseros de part et d'autre du monument (au Médiéval), puis des vasques fleuries
  for (const x of [-0.5, 0.5]) {
    if (age < 3) { p.cyl(0.03, 0.02, 0.1, 6, x, 0.012, 0.3, 0x5a5048); p.cone(0.025, 0.06, 5, x, 0.112, 0.3, C.flame, true); }
    else { p.cyl(0.05, 0.035, 0.06, 8, x, 0.012, -0.62, STONE); for (let k = 0; k < 4; k++) p.sphere(0.018, x + Math.cos(k * 1.6) * 0.025, 0.08, -0.62 + Math.sin(k * 1.6) * 0.025, [C.pink, 0xd84a3e, C.butter, C.lav][k]); }
  }
}

/**
 * L'ambassade (2 × 2, la paix des deux îles), derrière sa grille et son jardin. Au Médiéval, une demeure de pierre à toit de
 * tuiles et cheminées, perron, portique de quatre colonnes et fronton armorié, fenêtres à volets, trois bannières des peuples
 * réconciliés sur la façade, deux gardes à la porte, des émissaires des trois peuples qui conversent dans la cour. À
 * l'Industriel, le palais des nations : étage de plus, dôme vert-de-gris à lanternon, horloge au fronton, réverbères, fontaine
 * devant. Dès l'époque moderne, le siège des nations unies : la haute lame de verre (meneaux, planchers, couronnement), la
 * salle de l'assemblée basse à toit courbe et coupole, l'esplanade et son bassin, la sphère et le revolver noué, l'arc des
 * mâts aux couleurs des nations, des délégués et des visiteurs ; à l'âge futuriste, un globe holographique au-dessus du bassin
 */
function embassy(p: Parts, age: number) {
  const STONE = 0xeee6d4, PALE = 0xf7f1e4, SHADE = dark(0xeee6d4, 0.8), OURS = TEAM_A, ALLY = 0x2aa8a0, OTHER = 0xc0392e;
  const FLAGS = [TEAM_FLAG, ALLY, OTHER, 0xe8c04a, 0x6aa84f, 0x8e5bb4, 0xe0803a, 0xf2f2f2, 0x2a2a30];
  sink(0.012);
  // une rangée de mâts, un drapeau par peuple ; `arc` : en demi-cercle autour d'un point
  const mast = (x: number, z: number, h: number, col: number, k: number) => {
    p.cyl(0.006, 0.008, h, 5, x, 0.012, z, C.metal);
    p.sphere(0.01, x, h + 0.02, z, C.gold);
    const f = sway([x, h - 0.03, z], [0, 1, 0], 0.25, 0.7 + k * 0.05);
    f.box(0.004, 0.08, 0.11, 0, -0.08, 0.055, col);
  };
  if (age < 4) {
    // la cour pavée, l'allée, la grille et son portail, le jardin
    cobbles(p, -0.62, 0.22, 0.62, 0.62, 0xe2d6bc, 0.012, 11);
    cobbles(p, -0.16, 0.62, 0.16, 0.95, 0xd4c6a8, 0.006, 12);
    for (const s of [-1, 1]) {
      p.box(0.7, 0.03, 0.03, s * 0.55, 0.012, 0.86, STONE);
      for (let k = 0; k < 12; k++) p.box(0.006, 0.12, 0.006, s * (0.22 + k * 0.058), 0.042, 0.86, 0x2c2c32);
      p.box(0.7, 0.008, 0.008, s * 0.55, 0.15, 0.86, 0x2c2c32);
      p.box(0.06, 0.2, 0.06, s * 0.19, 0.012, 0.86, STONE); p.sphere(0.03, s * 0.19, 0.24, 0.86, C.gold);
      hedge(p, s * 0.78, 0.4, 0.22, 0.4, 0.06, 0.012);
      tree(p, s * 0.78, -0.62, 1);
      for (let k = 0; k < 3; k++) p.sphere(0.018, s * (0.66 + k * 0.08), 0.05, 0.7, [C.pink, 0xd84a3e, C.butter][k], 0, 0.8);
    }
    // la demeure : soubassement, murs, chaînages d'angle, corniche, toit, cheminées
    const hh = age >= 3 ? 0.44 : 0.34, top = 0.05 + hh;
    p.box(1.3, 0.04, 0.72, 0, 0.012, -0.12, STONE);
    p.box(1.2, hh, 0.6, 0, 0.05, -0.15, PALE);
    for (const sx of [-1, 1]) for (let k = 0; k < Math.floor(hh / 0.06); k++) p.box(0.04, 0.03, 0.61, sx * 0.59, 0.06 + k * 0.06, -0.15, k % 2 ? STONE : SHADE);
    if (age >= 3) p.box(1.22, 0.012, 0.62, 0, 0.27, -0.15, STONE);
    p.box(1.26, 0.03, 0.66, 0, top, -0.15, STONE);
    if (age < 3) {
      // le toit de tuiles en croupe, ses rangs de tuiles et son faîtage
      p.pyramid(1.28, 0.24, 0.68, 0, top + 0.03, -0.15, C.terracotta);
      for (let k = 1; k < 4; k++) p.box(1.28 * (1 - k * 0.22), 0.006, 0.68 * (1 - k * 0.22) + 0.004, 0, top + 0.03 + k * 0.053, -0.15, dark(C.terracotta, 0.85));
      for (const sx of [-0.36, 0.36]) { p.box(0.07, 0.16, 0.07, sx, top + 0.06, -0.3, STONE); p.box(0.08, 0.02, 0.08, sx, top + 0.22, -0.3, SHADE); }
    }
    // le portique : quatre colonnes, l'entablement, le fronton et ses armoiries
    for (let k = 0; k < 4; k++) column(p, -0.24 + k * 0.16, 0.2, top - 0.05, 0.05, 0.028);
    p.box(0.62, 0.035, 0.16, 0, top - 0.01, 0.2, STONE);
    // (le fronton : un triangle de pierre, en relief sur l'entablement, son tympan plus sombre)
    const gable = (w: number, h: number, d: number) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0); return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); };
    p.add(gable(0.66, 0.15, 0.16), 0, top + 0.025, 0.12, STONE);
    p.add(gable(0.54, 0.1, 0.01), 0, top + 0.04, 0.275, SHADE);
    p.sphere(0.03, 0, top + 0.075, 0.29, C.gold, 0, 1.1);
    if (age >= 3) { p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 12).rotateX(Math.PI / 2), 0, top + 0.13, 0.286, C.white); p.box(0.003, 0.022, 0.003, 0, top + 0.12, 0.292, 0x2a2a30); }
    // les marches du perron, la porte et ses fenêtres hautes à volets
    for (let k = 0; k < 3; k++) p.box(0.66 - k * 0.04, 0.016, 0.08, 0, 0.012 + k * 0.016, 0.33 - k * 0.04, STONE);
    p.box(0.11, 0.17, 0.006, 0, 0.05, 0.152, C.door); p.sphere(0.006, 0.03, 0.13, 0.156, C.gold);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) for (const y of age >= 3 ? [0.12, 0.31] : [0.13]) {
      const x = s * (0.4 + k * 0.13);
      p.box(0.06, 0.11, 0.006, x, y, 0.152, C.win);
      for (const sh of [-1, 1]) p.box(0.022, 0.11, 0.004, x + sh * 0.042, y, 0.153, 0x3a6a5a);
      p.box(0.07, 0.012, 0.012, x, y + 0.115, 0.155, STONE);
    }
    // les bannières des trois peuples sur la façade
    [OURS, ALLY, OTHER].forEach((col, k) => { const x = -0.48 + k * 0.48; if (Math.abs(x) < 0.1) return; p.box(0.08, 0.16, 0.004, x, top - 0.2, 0.155, col === OURS ? TEAM_BANNER : col); p.box(0.09, 0.012, 0.01, x, top - 0.04, 0.156, C.gold); });
    if (age >= 3) {
      // le palais des nations : un tambour à fenêtres, le dôme vert-de-gris, son lanternon
      p.cyl(0.18, 0.19, 0.13, 14, 0, top + 0.03, -0.15, PALE);
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; p.box(0.03, 0.06, 0.004, Math.sin(a) * 0.187, top + 0.07, -0.15 + Math.cos(a) * 0.187, C.win, a); }
      p.add(new THREE.SphereGeometry(0.18, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, top + 0.16, -0.15, 0x7fb3a3);
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; p.add(new THREE.TorusGeometry(0.18, 0.004, 3, 10, Math.PI / 2).rotateY(a).rotateZ(Math.PI / 2), 0, top + 0.16, -0.15, dark(0x7fb3a3, 0.8)); }
      p.cyl(0.03, 0.035, 0.06, 8, 0, top + 0.33, -0.15, PALE); p.cone(0.03, 0.05, 8, 0, top + 0.39, -0.15, 0x7fb3a3); p.cone(0.008, 0.05, 5, 0, top + 0.44, -0.15, C.gold);
      // devant : la fontaine, des réverbères le long de l'allée
      fountainFr(p, 0, 0.5, 0.09);
      for (const s of [-1, 1]) lampPost(p, s * 0.24, 0.74);
    } else for (const s of [-1, 1]) { p.cyl(0.02, 0.016, 0.07, 6, s * 0.36, 0.012, 0.38, 0x5a5048); p.cone(0.018, 0.04, 5, s * 0.36, 0.082, 0.38, C.flame, true); }
    // les gardes à la porte, et les émissaires des trois peuples qui conversent dans la cour
    figure(p, -0.1, 0.4, OURS, 0); figure(p, 0.1, 0.4, OURS, 0);
    figure(p, -0.38, 0.5, ALLY, 0.9); figure(p, -0.27, 0.56, OTHER, -2.2, false, 0x222222); figure(p, 0.4, 0.5, C.lav, -1.2, false, 0x9a7050);
    for (let k = 0; k < 3; k++) mast(-0.25 + k * 0.25, 0.78, 0.5, FLAGS[k], k);
  } else {
    // l'esplanade dallée et sa bordure de gazon
    p.box(1.7, 0.012, 1.0, 0, 0.004, 0.36, 0xd8d4cc);
    for (let k = 0; k < 7; k++) p.box(1.7, 0.002, 0.004, 0, 0.017, -0.12 + k * 0.15, dark(0xd8d4cc, 0.9));
    // la lame de verre du secrétariat : vitrage, meneaux, planchers, pignons de pierre, couronnement technique
    const W = 0.6, H = age >= 5 ? 1.75 : 1.55, D = 0.2, x0 = -0.3, z0 = -0.5, GLASS = age >= 5 ? 0x9fd8e6 : 0x86b8cc;
    p.box(W + 0.06, 0.05, D + 0.06, x0, 0.012, z0, 0xe6e2da);
    p.box(W, H, D, x0, 0.06, z0, GLASS);
    for (let k = 1; k < 10; k++) for (const s of [-1, 1]) p.box(0.005, H, 0.004, x0 - W / 2 + (k * W) / 10, 0.06, z0 + s * (D / 2 + 0.001), 0xe6eef2);
    for (let f = 1; f < Math.floor(H / 0.075); f++) for (const s of [-1, 1]) p.box(W, 0.004, 0.004, x0, 0.06 + f * 0.075, z0 + s * (D / 2 + 0.002), dark(GLASS, 0.75));
    for (const s of [-1, 1]) p.box(0.025, H, D + 0.012, x0 + s * (W / 2), 0.06, z0, 0xf0ece4);
    p.box(W + 0.02, 0.06, D + 0.02, x0, 0.06 + H, z0, 0xf0ece4);
    p.box(W * 0.6, 0.05, D * 0.6, x0, 0.12 + H, z0, 0xd8d4cc);
    for (const s of [-1, 1]) p.cyl(0.004, 0.004, 0.1, 4, x0 + s * 0.12, 0.17 + H, z0, C.metal);
    p.sphere(0.01, x0 + 0.12, 0.27 + H, z0, 0xff3a2a);
    // la salle de l'assemblée : basse et longue, à toit courbe et petite coupole, son entrée vitrée
    p.box(0.62, 0.2, 0.38, 0.45, 0.012, -0.32, PALE);
    p.add(new THREE.CylinderGeometry(0.19, 0.19, 0.62, 16, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.4, 1), 0.45, 0.212, -0.32, 0xd8d4cc);
    p.add(new THREE.SphereGeometry(0.065, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.45, 0.28, -0.32, 0xc8ccd2);
    p.box(0.3, 0.12, 0.006, 0.45, 0.012, -0.128, 0x86b8cc);
    for (let k = 0; k < 6; k++) p.box(0.004, 0.12, 0.008, 0.31 + k * 0.056, 0.012, -0.126, 0xe6eef2);
    // le bassin et la fontaine de l'esplanade
    p.box(0.5, 0.03, 0.24, 0.1, 0.012, 0.12, 0xe6e2da);
    waterPool(p, 0.1, 0.042, 0.12, 0.1, 12);
    p.box(0.46, 0.006, 0.2, 0.1, 0.038, 0.12, C.water);
    for (let k = 0; k < 5; k++) p.cone(0.008, 0.05, 4, -0.08 + k * 0.09, 0.04, 0.12, 0xdff2fa);
    // la sphère dans la sphère, et le revolver noué sur son socle
    p.box(0.08, 0.06, 0.08, -0.62, 0.012, 0.3, 0x9a9aa0);
    p.add(new THREE.IcosahedronGeometry(0.06, 1), -0.62, 0.13, 0.3, 0xc0a060);
    p.box(0.06, 0.05, 0.06, 0.62, 0.012, 0.34, 0x5a5a60);
    p.box(0.1, 0.03, 0.03, 0.62, 0.062, 0.34, 0x3a3a40); p.add(new THREE.TorusGeometry(0.022, 0.012, 5, 10), 0.66, 0.08, 0.34, 0x3a3a40);
    // à l'âge futuriste : le globe holographique au-dessus du bassin
    if (age >= 5) { p.add(new THREE.IcosahedronGeometry(0.08, 1), 0.1, 0.3, 0.12, 0x6ae4ff, 0, 'neon'); p.add(new THREE.TorusGeometry(0.1, 0.004, 3, 20).rotateX(Math.PI / 2), 0.1, 0.3, 0.12, 0x6ae4ff, 0, 'neon'); }
    // l'arc des mâts aux couleurs des nations, devant l'esplanade
    for (let k = 0; k < 9; k++) { const a = Math.PI * (0.15 + (k * 0.7) / 8); mast(Math.cos(a) * 0.8 * -1, 0.55 + Math.sin(a) * 0.3, 0.5, FLAGS[k], k); }
    // des arbres, des bancs, des délégués et des visiteurs
    for (const [x, z] of [[-0.82, -0.2], [-0.82, -0.62], [0.82, 0.05], [0.82, 0.32]] as [number, number][]) tree(p, x, z, 0.9);
    bench(p, -0.4, 0.42, Math.PI); bench(p, 0.55, 0.0, Math.PI / 2);
    figure(p, -0.1, 0.35, OURS, 0.4); figure(p, -0.02, 0.38, ALLY, -2.4, false, 0x222222); figure(p, 0.35, 0.4, OTHER, Math.PI, false, 0x8a6040);
    figure(p, -0.4, 0.46, C.butter, Math.PI, true); figure(p, 0.62, 0.62, C.sky, 2.6);
    for (const s of [-1, 1]) lampPost(p, s * 0.22, 0.86);
  }
}

/**
 * Le monument de la concorde (2 × 2, voir la diplomatie de l'archipel) : sur une place ronde, trois piliers, un par peuple,
 * se tiennent sous un même anneau doré. Le nôtre est une colonne de pierre ; celui des Sablais, un fût blanc à bandeau
 * turquoise coiffé d'un bulbe doré ; celui des Jadéens, un pilier laqué de rouge sous deux petits toits verts. Au centre,
 * une vasque et la colombe ; autour, trois mâts aux couleurs des trois peuples, des massifs fleuris et quelques promeneurs.
 * Les réverbères arrivent à l'époque moderne (l'âge futuriste ajoute ses rehauts habituels, `futureExtras`)
 */
function concord(p: Parts, age: number) {
  const STONE = 0xe8e0cf, PALE = 0xf4efe4, TURQ = 0x2aa8a0, LACQ = 0xc0392e, JADE = 0x2f7a5a;
  sink(0.012);
  // la place ronde, sa bordure et l'allée vers l'avant
  p.cyl(0.78, 0.8, 0.03, 24, 0, 0, 0, STONE);
  p.add(new THREE.TorusGeometry(0.79, 0.014, 3, 24).rotateX(Math.PI / 2), 0, 0.03, 0, dark(STONE, 0.85));
  p.box(0.3, 0.014, 0.2, 0, 0.012, 0.86, 0xe2d6bc);
  // les trois piliers, à 120° les uns des autres (le nôtre face à l'allée)
  const R = 0.36, H = 0.62, at = (k: number) => { const a = Math.PI / 2 + k * (Math.PI * 2) / 3; return [Math.cos(a) * R, Math.sin(a) * R] as [number, number]; };
  {
    const [x, z] = at(0);
    p.box(0.14, 0.05, 0.14, x, 0.03, z, PALE);
    column(p, x, z, H - 0.08, 0.08, 0.045);
    p.box(0.13, 0.04, 0.13, x, H, z, PALE);
  }
  {
    const [x, z] = at(1);
    p.cyl(0.07, 0.075, 0.05, 8, x, 0.03, z, PALE);
    p.cyl(0.05, 0.05, H - 0.1, 8, x, 0.08, z, 0xf8f6f0);
    for (const y of [0.22, 0.44]) p.cyl(0.054, 0.054, 0.03, 8, x, y, z, TURQ);
    p.cyl(0.06, 0.06, 0.03, 8, x, H - 0.02, z, TURQ);
    p.sphere(0.05, x, H + 0.04, z, C.gold, 1, 1.15);
    p.cone(0.014, 0.05, 6, x, H + 0.09, z, C.gold);
  }
  {
    const [x, z] = at(2);
    p.box(0.13, 0.05, 0.13, x, 0.03, z, 0x7a6a5a);
    p.cyl(0.045, 0.045, H - 0.1, 8, x, 0.08, z, LACQ);
    for (const [y, r] of [[0.36, 0.11], [H - 0.02, 0.09]] as [number, number][]) {
      p.cone(r, 0.05, 4, x, y, z, JADE, false, Math.PI / 4);
      p.box(0.012, 0.012, 0.012, x, y + 0.05, z, C.gold);
    }
    p.cone(0.012, 0.06, 6, x, H + 0.04, z, C.gold);
  }
  // l'anneau doré qui les unit
  p.add(new THREE.TorusGeometry(R, 0.022, 4, 28).rotateX(Math.PI / 2), 0, H + 0.035, 0, C.gold);
  // au centre : la vasque, son jet d'eau et la colombe sur sa stèle
  p.cyl(0.13, 0.14, 0.05, 14, 0, 0.03, 0, PALE);
  p.add(new THREE.TorusGeometry(0.13, 0.01, 3, 14).rotateX(Math.PI / 2), 0, 0.08, 0, PALE);
  waterPool(p, 0, 0.078, 0, 0.12, 14);
  p.cyl(0.025, 0.035, 0.32, 6, 0, 0.03, 0, PALE);
  p.sphere(0.03, 0, 0.38, 0, C.white, 0, 0.8);
  p.sphere(0.016, 0, 0.395, 0.03, C.white);
  for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.09, 0.006, 0.035), s * 0.045, 0.39, -0.005, C.white, 0, false, s * 0.45);
  // les mâts aux couleurs des trois peuples, entre les piliers
  [TEAM_FLAG, TURQ, LACQ].forEach((col, k) => {
    const a = Math.PI / 2 + Math.PI / 3 + k * (Math.PI * 2) / 3, x = Math.cos(a) * 0.68, z = Math.sin(a) * 0.68;
    p.cyl(0.007, 0.009, 0.62, 5, x, 0.03, z, C.metal);
    p.sphere(0.012, x, 0.65, z, C.gold);
    const f = sway([x, 0.6, z], [0, 1, 0], 0.25, 0.7);
    f.box(0.004, 0.1, 0.13, 0, -0.1, 0.065, col);
  });
  // massifs fleuris aux coins, bancs et promeneurs
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {
    p.cyl(0.1, 0.11, 0.03, 8, x, 0.012, z, 0x8fcf7e);
    for (let k = 0; k < 5; k++) p.sphere(0.018, x + Math.cos(k * 1.3) * 0.06, 0.05, z + Math.sin(k * 1.3) * 0.06, [C.pink, 0xd84a3e, C.butter, C.lav, C.white][k], 0, 0.8);
  }
  for (const s of [-1, 1]) { p.box(0.16, 0.025, 0.05, s * 0.5, 0.05, 0.62, C.wood); p.box(0.16, 0.05, 0.012, s * 0.5, 0.075, 0.645, C.wood); }
  figure(p, -0.2, 0.55, 0x3a5a9a, Math.PI);
  figure(p, 0.24, 0.5, TURQ, -2.6);
  figure(p, 0.08, -0.6, LACQ, 0.4);
  if (age >= 4) for (const s of [-1, 1]) lampPost(p, s * 0.2, 0.84);
  // le dallage : joints rayonnants et un anneau intérieur plus clair ; au pied de chaque pilier, la plaque de bronze du traité
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; p.box(0.004, 0.002, 0.5, Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.5, dark(STONE, 0.86), Math.PI / 2 - a); }
  p.add(new THREE.RingGeometry(0.2, 0.26, 24).rotateX(-Math.PI / 2), 0, 0.031, 0, 0xf4ecda);
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + k * (Math.PI * 2) / 3, x = Math.cos(a) * 0.48, z = Math.sin(a) * 0.48;
    p.add(new THREE.BoxGeometry(0.1, 0.03, 0.006).rotateX(-0.6), x, 0.04, z, 0x8a6a3a, Math.PI / 2 - a);
  }
  // une haie basse taillée autour de la place, ouverte sur l'allée ; arbres d'alignement ; massifs le long de l'allée
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) < 0.03 || (Math.sin(a) > 0.95)) continue; p.box(0.2, 0.05, 0.05, Math.cos(a) * 0.88, 0.012, Math.sin(a) * 0.88, 0x5f9a4e, Math.PI / 2 - a); }
  for (const [x, z] of [[-0.88, 0.0], [0.88, 0.0], [0, -0.9]]) tree(p, x, z, 0.7);
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) p.sphere(0.02, sx * 0.19, 0.03, 0.78 + k * 0.05, [C.pink, C.butter, 0xd84a3e][k], 0, 0.8);
  // pigeons sur le dallage, une enfant qui leur jette du grain, le panneau qui raconte la paix
  for (let k = 0; k < 6; k++) { const a = k * 1.1, x = 0.3 + Math.cos(a) * 0.08, z = 0.25 + Math.sin(a) * 0.06; p.add(new THREE.IcosahedronGeometry(0.012, 0).scale(1, 0.8, 1.5), x, 0.04, z, k % 2 ? 0x9a9aa4 : 0x7a7a86, a); }
  figure(p, 0.38, 0.36, 0xf2a6c8, -2.4, false, 0x8a5a3a);
  p.box(0.012, 0.12, 0.012, -0.3, 0.012, 0.86, 0x5a5a60); p.box(0.14, 0.09, 0.012, -0.3, 0.1, 0.86, 0x3a4a5a); p.box(0.12, 0.07, 0.004, -0.3, 0.11, 0.867, 0xe8e0cf);
}

/**
 * Le château, gardé à travers les âges : le château médiéval, restauré à l'âge industriel (bannières, jardin à la française,
 * allée de gravier, réverbères), château-musée à l'époque moderne (guichet, panneau d'information, projecteurs qui
 * l'illuminent la nuit, car de touristes, bancs)
 */
function landmark(p: Parts, age: number, v = 0) {
  if (age >= 3) {
    sink(0.012);
    landmark(p, 2);
    // allée de gravier jusqu'à la porte, parterres bordés de buis, bannières aux couleurs du village
    p.box(0.34, 0.014, 0.46, 0, 0.012, 0.72, 0xe2d6bc);
    for (const sx of [-1, 1]) {
      p.box(0.5, 0.014, 0.34, sx * 0.5, 0.012, 0.74, 0x8fcf7e);
      hedge(p, sx * 0.5, 0.58, 0.5, 0.04, 0.05, 0.026); hedge(p, sx * 0.5, 0.9, 0.5, 0.04, 0.05, 0.026);
      for (let k = 0; k < 4; k++) p.sphere(0.02, sx * (0.32 + k * 0.12), 0.04, 0.74, [C.pink, 0xd84a3e, C.butter, C.lav][k], 0, 0.8);
      p.cyl(0.007, 0.009, 0.7, 5, sx * 0.24, 0.012, 0.5, C.metal);
      p.box(0.005, 0.16, 0.1, sx * 0.24, 0.5, 0.55, TEAM_BANNER); p.box(0.006, 0.012, 0.1, sx * 0.24, 0.648, 0.55, TEAM_B);
    }
    if (age === 3) for (const sx of [-1, 1]) { p.cyl(0.012, 0.012, 0.38, 5, sx * 0.2, 0.012, 0.92, 0x3c4a44); p.box(0.04, 0.05, 0.04, sx * 0.2, 0.39, 0.92, 0xffe2a0, 0, true); p.box(0.05, 0.014, 0.05, sx * 0.2, 0.44, 0.92, 0x3c4a44); }
    else {
      // guichet, panneau d'information, projecteurs au pied des murs, car de touristes, bancs
      p.box(0.2, 0.16, 0.14, 0.62, 0.012, 0.5, 0xe8e4dc); p.box(0.22, 0.02, 0.16, 0.62, 0.17, 0.5, 0x3a6ab8); p.box(0.12, 0.06, 0.012, 0.62, 0.08, 0.572, C.glass, 0, true);
      p.box(0.1, 0.12, 0.012, -0.3, 0.06, 0.9, 0x3a5a4a); p.box(0.012, 0.06, 0.012, -0.3, 0.012, 0.9, 0x3c3c40);
      for (const [x, z] of [[-0.6, 0.34], [0.6, 0.3], [-0.2, 0.36], [0.2, 0.36]]) { p.box(0.04, 0.03, 0.04, x, 0.012, z, 0x3c3c40); p.box(0.03, 0.02, 0.012, x, 0.04, z - 0.02, 0xfff1c9, 0, true); }
      p.box(0.18, 0.13, 0.46, -0.72, 0.03, 0.5, 0xf2c23a); p.box(0.182, 0.05, 0.4, -0.72, 0.1, 0.5, 0xcfe2f0); p.box(0.184, 0.02, 0.46, -0.72, 0.06, 0.5, 0x3a6ab8);
      for (const z of [0.36, 0.64]) for (const s2 of [-1, 1]) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateZ(Math.PI / 2), -0.72 + s2 * 0.09, 0.03, z, 0x2e2a2c);
      for (const x of [0.3, 0.8]) { p.box(0.16, 0.02, 0.05, x, 0.06, 0.86, C.wood); for (const d2 of [-0.06, 0.06]) p.box(0.014, 0.04, 0.04, x + d2, 0.02, 0.86, C.metal); }
    }
    return;
  }
  if (age === 2) castle(p);
}

/** Gare centrale (2 × 2) : la grande gare de brique de l'âge industriel, la gare centrale à verrière de l'époque moderne */
function terminal(p: Parts, age: number) {
  if (age === 3) {
    // gare : bâtiment des voyageurs en brique à pavillon central et horloge, tour de l'horloge, quai sous marquise de fonte,
    // voie où s'arrêtent les trains des lignes, bancs, réverbères, chariot à bagages
    const brick = 0xb4685c, bz = -0.55, W = 1.36, D = 0.46, H = 0.46, zf = bz + D / 2;
    sink(0.03);
    p.box(W, H, D, -0.16, 0.03, bz, brick);
    stones(p, -0.16, zf, W, 0.03, H + 0.03, 0, dark(brick, 0.86), 0.45, 380);
    for (const x of [-0.16 - W / 2, -0.16 + W / 2]) quoins(p, x, zf, 0.03, H + 0.03, x < -0.16 ? -1 : 1, 1);
    for (const y of [0.03, 0.27, H + 0.02]) p.box(W + 0.02, 0.025, D + 0.02, -0.16, y, bz, C.cream);
    roof(p, -0.16, H + 0.03, bz, { w: W, d: D, h: 0.22, color: C.slate, wall: brick, courses: true });
    for (const x of [-0.7, -0.5, -0.3, 0.0, 0.2, 0.4]) { windows(p, [x], 0.08, zf + 0.01, 0.08, 0.14, C.cream); p.gable(0.014, 0.035, 0.1, x, 0.234, zf + 0.005, C.cream, Math.PI / 2); windows(p, [x], 0.32, zf + 0.01, 0.07, 0.09, C.cream); }
    // pavillon central : fronton, horloge, enseigne, grande porte
    p.box(0.3, 0.6, 0.08, -0.15, 0.03, zf + 0.03, C.cream); p.gable(0.32, 0.12, 0.1, -0.15, 0.63, zf + 0.03, C.slate);
    p.cyl(0.06, 0.06, 0.012, 14, -0.15, 0.52, zf + 0.075, C.white); p.add(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 14).rotateX(Math.PI / 2), -0.15, 0.52, zf + 0.078, C.white);
    p.box(0.005, 0.045, 0.004, -0.15, 0.52, zf + 0.087, 0x2a2a2a); p.box(0.035, 0.005, 0.004, -0.137, 0.52, zf + 0.087, 0x2a2a2a);
    p.box(0.22, 0.045, 0.01, -0.15, 0.42, zf + 0.075, 0x3f5a4a); for (let k = 0; k < 4; k++) p.box(0.03, 0.025, 0.004, -0.205 + k * 0.037, 0.43, zf + 0.081, C.gold);
    p.box(0.14, 0.26, 0.02, -0.15, 0.03, zf + 0.075, 0x4a3a2e); p.gable(0.02, 0.05, 0.16, -0.15, 0.29, zf + 0.075, C.cream, Math.PI / 2);
    // tour de l'horloge
    const tx = 0.66;
    p.box(0.26, 1.02, 0.26, tx, 0.03, bz, dark(brick, 0.9));
    stones(p, tx, bz + 0.13, 0.26, 0.03, 1.05, 0, dark(brick, 0.78), 0.45, 381);
    for (const y of [0.5, 0.95]) p.box(0.29, 0.025, 0.29, tx, y, bz, C.cream);
    for (const [dx, dz, ry] of [[0, 0.131, 0], [0.131, 0, Math.PI / 2]]) {
      p.add(new THREE.CylinderGeometry(0.075, 0.075, 0.014, 14).rotateX(Math.PI / 2).rotateY(ry), tx + dx, 0.82, bz + dz, C.white);
      p.add(new THREE.BoxGeometry(0.006, 0.06, 0.004).rotateY(ry), tx + dx * 1.06, 0.84, bz + dz * 1.06, 0x2a2a2a);
    }
    p.pyramid(0.34, 0.26, 0.34, tx, 1.05, bz, C.slate); p.box(0.01, 0.1, 0.01, tx, 1.31, bz, C.gold);
    farPlatform(p, false);
    // quai et marquise de fonte, voie (les trains des lignes s'y arrêtent)
    p.box(1.9, 0.08, 0.36, 0, 0.03, -0.12, C.stone); p.box(1.9, 0.014, 0.04, 0, 0.11, 0.04, 0xece4d4);
    for (let i = 0; i < 6; i++) { const x = -0.8 + i * 0.32; p.cyl(0.012, 0.016, 0.34, 6, x, 0.11, 0.0, 0x3f6a4a); p.add(new THREE.BoxGeometry(0.1, 0.012, 0.012), x, 0.43, 0.0, 0x3f6a4a, 0, false, 0.6); }
    p.add(new THREE.BoxGeometry(1.86, 0.016, 0.44), 0, 0.46, -0.12, C.slate, 0, false, 0, 0.12);
    for (let k = 0; k < 6; k++) p.add(new THREE.BoxGeometry(1.86, 0.006, 0.03).translate(0, 0.011, -0.19 + k * 0.075), 0, 0.46, -0.12, dark(C.slate, k % 2 ? 0.86 : 1.05), 0, false, 0, 0.12);
    for (let x = -0.92; x <= 0.92; x += 0.1) p.box(0.04, 0.016, 0.24, x, 0.03, 0.34, C.darkwood);
    for (const z of [0.28, 0.4]) p.box(1.9, 0.02, 0.014, 0, 0.046, z, C.metal);
    // bancs, réverbères, chariot à bagages, bacs de fleurs
    for (const x of [-0.6, 0.0]) { p.box(0.16, 0.02, 0.05, x, 0.15, -0.2, C.wood); for (const d of [-0.06, 0.06]) p.box(0.016, 0.04, 0.04, x + d, 0.11, -0.2, 0x3c4a44); }
    for (const x of [-0.85, -0.3, 0.3, 0.85]) { p.cyl(0.007, 0.009, 0.3, 5, x, 0.11, 0.0, 0x3c4a44); p.box(0.035, 0.04, 0.035, x, 0.41, 0.0, 0xffe2a0, 0, true); }
    p.box(0.12, 0.03, 0.07, 0.3, 0.15, -0.22, C.wood); for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateX(Math.PI / 2), 0.3 + s * 0.04, 0.13, -0.22 + s * 0.0, C.darkwood);
    for (const [x, c] of [[0.24, 0x8a5a3a], [0.32, 0x4a6aa8]] as [number, number][]) p.box(0.05, 0.035, 0.035, x, 0.18, -0.22, c);
    for (const x of [-0.9, 0.1]) { p.box(0.14, 0.04, 0.05, x, 0.03, zf + 0.12, C.wood); for (let k = 0; k < 4; k++) p.sphere(0.018, x - 0.045 + k * 0.03, 0.08, zf + 0.12, [C.pink, C.butter, 0xd84a3e, C.lav][k], 0, 0.8); }
  } else {
    // gare centrale moderne : grand hall de pierre claire sous une voûte de zinc, verrière en arc sur le quai, tour de
    // l'horloge effilée, quai sous un auvent ondulé porté par des piliers en arbre, voie devant (comme à la gare)
    const stone = 0xebe6dc, zinc = 0x7d8fa0, steel = 0x5d6878, glass = 0x9cc8dc;
    sink(0.03);
    platformTrack(p, 0.03, true);
    farPlatform(p, true);
    p.box(1.9, 0.08, 0.38, 0, 0.03, -0.03, 0xc8c4bc);
    p.box(1.9, 0.004, 0.03, 0, 0.11, 0.14, 0xf2c84b);
    // le hall : socle, pilastres, corniche, voûte et ses côtes
    const hz = -0.6, hd = 0.62, hw = 1.5, hh = 0.42;
    p.box(hw, hh, hd, -0.12, 0.03, hz, stone);
    p.box(hw + 0.04, 0.05, hd + 0.04, -0.12, 0.03, hz, dark(stone, 0.86));
    p.box(hw + 0.04, 0.035, hd + 0.04, -0.12, 0.03 + hh, hz, dark(stone, 0.92));
    for (let i = 0; i < 7; i++) p.box(0.04, hh - 0.05, 0.02, -0.82 + i * 0.233, 0.08, hz + hd / 2 + 0.01, dark(stone, 0.94));
    p.add(new THREE.CylinderGeometry(0.31, 0.31, hw, 10, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), -0.12, 0.03 + hh + 0.035, hz, zinc);
    for (let i = 0; i < 6; i++) p.add(new THREE.TorusGeometry(0.312, 0.012, 4, 12, Math.PI).rotateY(Math.PI / 2), -0.82 + i * 0.28, 0.03 + hh + 0.035, hz, steel);
    // verrière en arc au-dessus de l'entrée, côté quai, et ses meneaux
    p.add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), -0.12, 0.2, hz + hd / 2 + 0.012, glass, 0, true);
    for (let k = -2; k <= 2; k++) p.box(0.012, 0.27 * Math.cos(Math.asin(Math.min(1, Math.abs(k) / 3))) + 0.0, 0.012, -0.12 + k * 0.09, 0.2, hz + hd / 2 + 0.026, steel);
    p.box(0.56, 0.17, 0.02, -0.12, 0.03, hz + hd / 2 + 0.012, glass, 0, true);
    for (let k = -2; k <= 2; k++) p.box(0.012, 0.17, 0.014, -0.12 + k * 0.13, 0.03, hz + hd / 2 + 0.026, steel);
    p.box(0.6, 0.012, 0.02, -0.12, 0.2, hz + hd / 2 + 0.026, steel);
    // fenêtres hautes des ailes, enseigne lumineuse
    for (const x of [-0.7, -0.52, 0.28, 0.46]) { p.box(0.1, 0.22, 0.012, x, 0.12, hz + hd / 2 + 0.012, glass, 0, true); p.box(0.11, 0.012, 0.016, x, 0.34, hz + hd / 2 + 0.014, steel); }
    p.box(0.42, 0.05, 0.012, -0.12, 0.5, hz + hd / 2 + 0.02, 0x2e3c48); p.box(0.36, 0.024, 0.004, -0.12, 0.513, hz + hd / 2 + 0.028, 0xfff0c0, 0, true);
    // façade arrière, côté parvis : hautes fenêtres, porte vitrée sous un auvent, pignons des ailes
    const bz = hz - hd / 2 - 0.012;
    for (const x of [-0.72, -0.5, 0.26, 0.48]) { p.box(0.1, 0.24, 0.012, x, 0.1, bz, glass, 0, true); p.box(0.11, 0.012, 0.016, x, 0.35, bz - 0.002, steel); }
    p.box(0.36, 0.22, 0.012, -0.12, 0.03, bz, glass, 0, true);
    for (let k = -1; k <= 1; k++) p.box(0.012, 0.22, 0.016, -0.12 + k * 0.12, 0.03, bz - 0.004, steel);
    p.add(new THREE.BoxGeometry(0.5, 0.014, 0.14), -0.12, 0.27, bz - 0.06, steel, 0, false, 0, 0.12);
    p.box(0.3, 0.04, 0.012, -0.12, 0.31, bz - 0.004, 0x2e3c48); p.box(0.25, 0.02, 0.004, -0.12, 0.32, bz - 0.012, 0xfff0c0, 0, true);
    for (const sx of [-1, 1]) p.box(0.012, hh - 0.05, 0.36, -0.12 + sx * (hw / 2 + 0.006), 0.08, hz, dark(stone, 0.94));
    for (const sx of [-1, 1]) for (const z of [-0.75, -0.6, -0.45]) p.box(0.012, 0.18, 0.08, -0.12 + sx * (hw / 2 + 0.008), 0.14, z, glass, 0, true);
    // tour de l'horloge, effilée, horloges sur deux faces, flèche
    const tx = 0.78, tz = -0.62;
    p.box(0.2, 1.15, 0.2, tx, 0.03, tz, stone);
    for (let y = 0.2; y < 0.95; y += 0.18) p.box(0.04, 0.1, 0.012, tx, y, tz + 0.106, glass, 0, true);
    p.box(0.24, 0.03, 0.24, tx, 1.0, tz, dark(stone, 0.9));
    for (const [dx, dz, ry] of [[0, 0.101, 0], [0.101, 0, Math.PI / 2]]) {
      p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 16).rotateX(Math.PI / 2).rotateY(ry), tx + dx, 1.08, tz + dz, C.white);
      p.add(new THREE.BoxGeometry(0.006, 0.05, 0.004).rotateY(ry), tx + dx * 1.07, 1.095, tz + dz * 1.07, 0x2a2a2a);
      p.add(new THREE.BoxGeometry(0.04, 0.006, 0.004).rotateY(ry), tx + dx * 1.07 + (ry ? 0 : 0.012), 1.08, tz + dz * 1.07 + (ry ? 0.012 : 0), 0x2a2a2a);
    }
    p.box(0.22, 0.02, 0.22, tx, 1.15, tz, dark(stone, 0.9));
    p.pyramid(0.2, 0.22, 0.2, tx, 1.17, tz, zinc);
    p.cyl(0.006, 0.006, 0.14, 4, tx, 1.39, tz, C.gold);
    // auvent ondulé du quai, porté par des piliers en arbre
    for (let i = 0; i < 4; i++) {
      const x = -0.72 + i * 0.48;
      p.cyl(0.016, 0.022, 0.24, 6, x, 0.11, -0.04, steel);
      for (const a of [-0.5, 0.5]) p.add(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 4).translate(0, 0.07, 0), x, 0.33, -0.04, steel, 0, false, a, 0);
      for (const a of [-0.5, 0.5]) p.add(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4).translate(0, 0.06, 0), x, 0.33, -0.04, steel, 0, false, 0, a);
    }
    for (let k = 0; k < 8; k++) p.add(new THREE.BoxGeometry(0.24, 0.016, 0.44), -0.84 + k * 0.24, 0.45 + (k % 2 ? 0.02 : -0.01), -0.04, k % 2 ? 0xf2f2ee : 0xe2e6ea, 0, false, 0, (k % 2 ? 1 : -1) * 0.06);
    p.box(1.9, 0.015, 0.02, 0, 0.44, 0.18, 0xf2c84b);
    // sur le quai : écrans des départs, bancs, distributeur, réverbères, arbres en bac
    for (const x of [-0.45, 0.45]) { p.box(0.01, 0.12, 0.01, x, 0.31, -0.04, steel); p.box(0.18, 0.06, 0.014, x, 0.33, -0.04, 0x2e3c48); p.box(0.15, 0.035, 0.004, x, 0.343, -0.031, 0xffb84a, 0, true); }
    for (const x of [-0.7, -0.2, 0.2]) p.box(0.16, 0.02, 0.05, x, 0.15, -0.16, 0x8a96a2);
    p.box(0.07, 0.14, 0.05, 0.7, 0.11, -0.16, 0xd8553c); p.box(0.04, 0.03, 0.006, 0.7, 0.2, -0.132, 0x9de0ff, 0, true);
    for (const x of [-0.92, 0.92]) { p.box(0.1, 0.06, 0.1, x, 0.11, -0.12, 0x8a8a8a); p.cyl(0.01, 0.012, 0.08, 5, x, 0.17, -0.12, C.darkwood); p.sphere(0.06, x, 0.3, -0.12, C.darkgreen, 1); }
    // parvis derrière : bacs fleuris, drapeaux, vélos
    for (const x of [-0.6, 0.35]) { p.box(0.22, 0.05, 0.08, x, 0.03, -0.95, 0x8a8a8a); for (let k = 0; k < 5; k++) p.sphere(0.02, x - 0.08 + k * 0.04, 0.09, -0.95, [C.pink, C.butter, 0xd84a3e, C.lav, C.white][k], 0, 0.8); }
    for (let k = 0; k < 3; k++) { const x = -0.95 + k * 0.08; p.cyl(0.005, 0.005, 0.5, 4, x, 0.03, -0.28, 0xd8dde2); p.box(0.06, 0.04, 0.004, x + 0.03, 0.47, -0.28, [0x3c7fd8, C.white, 0xd8553c][k]); }
  }
}

/**
 * Gare centrale (3 × 3), à la façon de Saint-Pancras : sur la rue (+z), l'hôtel de brique rouge à fenêtres gothiques, bandeaux
 * de pierre claire, toit d'ardoise à lucarnes et pinacles, sa haute tour de l'horloge à flèche et une tour plus petite ;
 * derrière, la grande halle : murs de brique à arcades aveugles, arcs de fonte en ogive surbaissée portant la couverture
 * (ardoise en bas, verrière à claire-voie en haut, lanterneau au faîte), pignon vitré au-dessus de la sortie des trains (-z).
 * Sous la halle, trois voies en cul-de-sac (x = -0.9, 0, 0.9 : voir `LANE`) et leurs butoirs, quais entre elles, le hall des
 * voyageurs devant les butoirs (horloge suspendue, bancs, chariots, voyageurs). À l'époque moderne, les arcs sont repeints
 * bleu ciel, les quais bordés de jaune, écrans des départs et boutiques sous les arcades du hall
 */
function terminalBig(p: Parts, age: number) {
  const modern = age >= 4, brick = 0xb4685c, stoneC = 0xe9dcc4, slate = 0x5a6470;
  const rib = modern ? 0x8fbcdc : 0x5a3e34, bar = modern ? 0xc8d6e2 : 0x4a3a32, cover = modern ? 0xa9bccb : 0x7d8a96;
  sink(0.03);
  const Y = 0.03, ZB = -1.48, ZF = 0.66, HZ0 = 0.86;
  // le sol de la halle et du hall
  p.box(2.96, 0.012, ZF - ZB + 0.24, 0, Y - 0.012, (ZB + ZF + 0.24) / 2, modern ? 0xcfcac0 : 0x9a948a);
  // les trois voies et leurs butoirs
  for (const x of [-0.9, 0, 0.9]) {
    p.box(0.36, 0.012, ZF - ZB, x, Y - 0.006, (ZB + ZF) / 2, 0xa39a8e);
    for (let z = ZB + 0.04; z < ZF; z += 0.1) p.box(0.24, 0.016, 0.04, x, Y, z, modern ? 0xb8b4ac : C.darkwood);
    for (const d of [-0.06, 0.06]) p.box(0.014, 0.02, ZF - ZB, x + d, Y + 0.016, (ZB + ZF) / 2, C.metal);
    p.box(0.26, 0.1, 0.05, x, Y, ZF + 0.02, 0x3c3c40);
    p.box(0.3, 0.05, 0.03, x, Y + 0.08, ZF + 0.005, 0xd8553c);
    for (const d of [-0.08, 0.08]) p.box(0.05, 0.03, 0.03, x + d, Y + 0.1, ZF - 0.01, C.white);
  }
  // quais entre les voies et le long des murs, bord peint
  for (const [x, w] of [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]] as [number, number][]) {
    p.box(w, 0.08, ZF - ZB - 0.06, x, Y, (ZB + ZF) / 2 + 0.03, modern ? 0xc8c4bc : C.stone);
    for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) p.box(0.03, 0.004, ZF - ZB - 0.06, x + (s * (w / 2 - 0.02)), Y + 0.08, (ZB + ZF) / 2 + 0.03, modern ? 0xf2c84b : 0xece4d4);
  }
  // le hall des voyageurs, devant les butoirs
  p.box(2.96, 0.08, HZ0 - ZF + 0.02, 0, Y, (ZF + HZ0) / 2, modern ? 0xd8d2c6 : C.stone);
  // murs de la halle : brique, arcades aveugles, pilastres, couronnement de pierre
  const L = HZ0 - ZB, zc = (HZ0 + ZB) / 2, WH = 0.34;
  for (const s of [-1, 1]) {
    p.box(0.06, WH, L, s * 1.46, Y, zc, brick);
    p.box(0.08, 0.03, L, s * 1.46, Y + WH, zc, stoneC);
    for (let k = 0; k < 7; k++) {
      const z = ZB + 0.18 + k * 0.33;
      p.box(0.012, 0.2, 0.16, s * 1.493, Y + 0.06, z, dark(brick, 0.62));
      p.add(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), s * 1.493, Y + 0.26, z, dark(brick, 0.62));
      p.box(0.07, WH + 0.02, 0.05, s * 1.47, Y, z + 0.165, dark(brick, 0.86));
    }
  }
  // la halle : arcs de fonte en ogive, couverture d'ardoise en bas, verrière à claire-voie en haut, lanterneau au faîte
  const R = 1.44, y0 = Y + WH + 0.02, HA = 0.78, n = 14;
  const arc: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = -1 + (2 * i) / n; arc.push([u * R, y0 + HA * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.16 * Math.abs(u))]); }
  const seg = (a: [number, number], b: [number, number], z: number, t: number, d: number, color: number, out = 0, glow = false) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), th = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = -Math.sin(th) * out, ny = Math.cos(th) * out;
    p.add(new THREE.BoxGeometry(len + 0.004, t, d), (a[0] + b[0]) / 2 + nx, (a[1] + b[1]) / 2 + ny, z, color, 0, glow, th);
  };
  for (let z = ZB + 0.02; z <= HZ0 + 1e-6; z += (L - 0.04) / 7) for (let i = 0; i < n; i++) seg(arc[i], arc[i + 1], z, z < ZB + 0.1 ? 0.05 : 0.035, 0.03, rib);
  for (let i = 0; i < n; i++) {
    const u = Math.abs(-1 + (2 * i + 1) / n);
    if (u > 0.5) seg(arc[i], arc[i + 1], zc, 0.014, L, cover, 0.02);
    else for (const f of [0.25, 0.75]) { const a = arc[i], b = arc[i + 1], m: [number, number] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; p.box(0.012, 0.012, L, m[0], m[1] + 0.01, zc, bar); }
    if (u <= 0.5) seg(arc[i], arc[i + 1], zc, 0.01, 0.02, bar, 0.015);
  }
  // rangs de verrière pâle de part et d'autre (on voit les trains entre eux), lanterneau vitré au faîte
  for (const i of [4, 9]) seg(arc[i], arc[i + 1], zc, 0.012, L, modern ? 0xd4e6f0 : 0xa8bcc4, 0.022);
  p.box(0.16, 0.08, L, 0, arc[n / 2][1] + 0.01, zc, bar);
  p.add(new THREE.BoxGeometry(0.2, 0.012, L), 0, arc[n / 2][1] + 0.1, zc, slate);
  // pignon au-dessus de la sortie des trains : arc renforcé, poutre, meneaux vitrés (le passage reste libre sous la poutre)
  const yt = Y + 0.6;
  p.box(2.88, 0.04, 0.04, 0, yt, ZB + 0.02, rib);
  for (let x = -1.2; x <= 1.21; x += 0.2) {
    const u = x / R, top = y0 + HA * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.16 * Math.abs(u));
    if (top - yt > 0.04) p.box(0.016, top - yt, 0.016, x, yt, ZB + 0.02, bar);
  }
  for (let x = -1.1; x <= 1.11; x += 0.4) { const u = x / R, top = y0 + HA * Math.sqrt(1 - u * u) * (1 - 0.16 * Math.abs(u)); if (top - yt > 0.1) p.box(0.18, (top - yt) * 0.6, 0.006, x + 0.1, yt + 0.03, ZB + 0.012, modern ? 0xd4e6f0 : 0xa8bcc4, 0, true); }
  // sur les quais : réverbères, bancs, horloge suspendue au-dessus du hall, chariots à bagages, voyageurs
  for (const x of [-0.45, 0.45]) for (const z of [-1.1, -0.4, 0.3]) {
    p.cyl(0.008, 0.01, 0.3, 5, x, Y + 0.08, z, modern ? 0x5d6878 : 0x3c4a44);
    p.box(0.035, 0.04, 0.035, x, Y + 0.38, z, 0xffe2a0, 0, true);
    p.box(0.05, 0.02, 0.14, x, Y + 0.13, z + 0.2, modern ? 0x8a96a2 : C.wood);
  }
  p.cyl(0.006, 0.006, 0.3, 4, 0, Y + 0.62, ZF + 0.1, 0x3c3c40);
  p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 14).rotateX(Math.PI / 2), 0, Y + 0.56, ZF + 0.1, C.gold);
  for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 14).rotateX(Math.PI / 2), 0, Y + 0.56, ZF + 0.1 + s * 0.017, C.white);
  for (const [x, z] of [[-1.3, 0.2], [1.3, -0.6]] as number[][]) { p.box(0.12, 0.03, 0.07, x, Y + 0.13, z, C.wood); for (const [c, d] of [[0x8a5a3a, -0.03], [0x4a6aa8, 0.03]] as number[][]) p.box(0.05, 0.035, 0.035, x + d, Y + 0.16, z, c); }
  const coats = [0x3a4a6a, 0x8a3a3a, 0x4a6a4a, 0x6a5a3a, 0x2f3a4a, 0xb08a3a];
  [[-0.5, -0.8, 1.6], [0.4, -0.2, -1.4], [-0.38, 0.45, 3], [0.55, 0.4, 0.2], [-1.25, -0.4, 0.5], [0.15, 0.76, 2.4], [-0.6, 0.78, -0.3], [1.0, 0.75, 0.9]]
    .forEach(([x, z, ry], i) => figure(p, x, z, coats[i % coats.length], ry, false, i % 2 ? 0x2a2420 : 0x7a5a3a, 'idle', 0.1));
  if (modern) {
    // écrans des départs, boutiques sous les arcades du hall
    p.box(0.012, 0.16, 0.012, -0.9, Y + 0.08, ZF + 0.1, 0x5d6878); p.box(0.5, 0.1, 0.016, -0.9, Y + 0.24, ZF + 0.1, 0x2e3c48); p.box(0.46, 0.07, 0.004, -0.9, Y + 0.255, ZF + 0.11, 0xffb84a, 0, true);
    for (const x of [0.75, 1.2]) { p.box(0.36, 0.2, 0.02, x, Y + 0.08, HZ0 - 0.02, 0x2e3c48); p.box(0.32, 0.14, 0.006, x, Y + 0.1, HZ0 - 0.032, 0xfff1c9, 0, true); }
  }
  // l'hôtel sur la rue : brique rouge, trois étages de fenêtres gothiques, bandeaux de pierre, toit d'ardoise et lucarnes
  const hz = 1.13, D = 0.5, H = 0.62, zf = hz + D / 2;
  p.box(2.96, H, D, 0, Y, hz, brick);
  stones(p, 0, zf, 2.96, Y, Y + H, 0, dark(brick, 0.86), 0.4, 512);
  for (const y of [Y, Y + 0.22, Y + 0.42, Y + H - 0.01]) p.box(2.98, 0.025, D + 0.02, 0, y, hz, stoneC);
  roof(p, 0, Y + H, hz, { w: 2.96, d: D, h: 0.3, color: slate, wall: brick, courses: true, len: 2.98, ov: 0.03 });
  const xs = [-1.32, -1.1, -0.88, -0.66, -0.44, 0.4, 0.62, 0.84];
  for (const [y, h] of [[Y + 0.05, 0.12], [Y + 0.27, 0.11], [Y + 0.47, 0.09]] as number[][]) {
    windows(p, xs, y, zf + 0.01, 0.08, h, stoneC);
    for (const x of xs) p.gable(0.1, 0.04, 0.03, x, y + h + 0.012, zf + 0.012, stoneC);
  }
  // lucarnes à pignon et pinacles
  for (const x of [-1.1, -0.66, 0.62]) { p.box(0.14, 0.12, 0.1, x, Y + H + 0.02, zf - 0.08, brick); p.gable(0.16, 0.08, 0.12, x, Y + H + 0.14, zf - 0.08, slate, Math.PI / 2); windows(p, [x], Y + H + 0.04, zf - 0.025, 0.06, 0.07, stoneC); }
  for (let x = -1.4; x <= 0.5; x += 0.47) { p.cyl(0.02, 0.025, 0.08, 6, x, Y + H, zf - 0.01, stoneC); p.cone(0.025, 0.1, 6, x, Y + H + 0.08, zf - 0.01, slate); }
  // le porche central : grand arc de pierre, porte, marquise
  const ex = -0.02;
  p.box(0.4, 0.4, 0.06, ex, Y, zf + 0.03, stoneC);
  p.box(0.24, 0.26, 0.02, ex, Y, zf + 0.065, 0x4a3a2e);
  p.add(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), ex, Y + 0.26, zf + 0.065, 0x4a3a2e);
  p.gable(0.44, 0.14, 0.08, ex, Y + 0.4, zf + 0.03, stoneC, Math.PI / 2);
  p.add(new THREE.BoxGeometry(0.6, 0.014, 0.16), ex, Y + 0.32, zf + 0.14, modern ? 0x3a4a5a : 0x3f5a4a, 0, false, 0, -0.12);
  p.box(0.36, 0.05, 0.012, ex, Y + 0.44, zf + 0.075, 0x3f5a4a); for (let k = 0; k < 6; k++) p.box(0.03, 0.025, 0.004, ex - 0.1 + k * 0.04, Y + 0.452, zf + 0.082, C.gold);
  // la tour de l'horloge, haute et fine, horloges sur trois faces, flèche d'ardoise et ses clochetons
  const tx = 1.16, tz = 1.12, TW = 0.34, TH = 1.62;
  p.box(TW, TH, TW, tx, Y, tz, dark(brick, 0.95));
  stones(p, tx, tz + TW / 2, TW, Y, Y + TH, 0, dark(brick, 0.8), 0.45, 513);
  for (const y of [Y + 0.42, Y + 0.85, Y + 1.15, Y + TH]) p.box(TW + 0.03, 0.025, TW + 0.03, tx, y, tz, stoneC);
  for (const y of [Y + 0.5, Y + 0.68, Y + 0.93]) windows(p, [tx], y, tz + TW / 2 + 0.01, 0.06, 0.12, stoneC);
  for (const [dx, dz, ry] of [[0, TW / 2 + 0.006, 0], [-TW / 2 - 0.006, 0, -Math.PI / 2], [TW / 2 + 0.006, 0, Math.PI / 2]] as number[][]) {
    p.add(new THREE.CylinderGeometry(0.11, 0.11, 0.014, 18).rotateX(Math.PI / 2).rotateY(ry), tx + dx, Y + 1.38, tz + dz, C.white, 0, true);
    p.add(new THREE.CylinderGeometry(0.122, 0.122, 0.01, 18).rotateX(Math.PI / 2).rotateY(ry), tx + dx * 0.99, Y + 1.38, tz + dz * 0.99, C.gold);
    p.add(new THREE.BoxGeometry(0.008, 0.075, 0.006).rotateY(ry), tx + dx * 1.05, Y + 1.41, tz + dz * 1.05, 0x2a2a2a);
    p.add(new THREE.BoxGeometry(0.055, 0.008, 0.006).rotateY(ry), tx + dx * 1.05, Y + 1.38, tz + dz * 1.05, 0x2a2a2a);
  }
  p.pyramid(TW + 0.02, 0.5, TW + 0.02, tx, Y + TH + 0.02, tz, slate);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.cyl(0.02, 0.025, 0.08, 6, tx + dx * TW / 2, Y + TH + 0.02, tz + dz * TW / 2, stoneC); p.cone(0.026, 0.12, 6, tx + dx * TW / 2, Y + TH + 0.1, tz + dz * TW / 2, slate); }
  p.box(0.01, 0.14, 0.01, tx, Y + TH + 0.5, tz, C.gold);
  // la petite tour, de l'autre côté de la façade
  const sx = -1.3;
  p.box(0.24, 0.92, 0.24, sx, Y, 1.2, dark(brick, 0.95));
  for (const y of [Y + 0.42, Y + 0.92]) p.box(0.27, 0.025, 0.27, sx, y, 1.2, stoneC);
  windows(p, [sx], Y + 0.6, 1.2 + 0.13, 0.06, 0.14, stoneC);
  p.pyramid(0.26, 0.34, 0.26, sx, Y + 0.94, 1.2, slate);
  // réverbères du parvis
  for (const x of [-0.5, 0.45]) { p.cyl(0.008, 0.01, 0.34, 5, x, Y, 1.5 - 0.05, 0x3c4a44); p.box(0.04, 0.05, 0.04, x, Y + 0.34, 1.45, 0xffe2a0, 0, true); }
}

/** Croix rouge sur fond blanc, face à +z, centrée en (x, y, z) */
function redCross(p: Parts, x: number, y: number, z: number, s = 1) {
  p.box(0.16 * s, 0.16 * s, 0.015, x, y - 0.08 * s, z, C.white);
  p.box(0.11 * s, 0.035 * s, 0.01, x, y - 0.0175 * s, z + 0.01, 0xd84a3e);
  p.box(0.035 * s, 0.11 * s, 0.01, x, y - 0.055 * s, z + 0.01, 0xd84a3e);
}

/** Rangée de fenêtres éclairées la nuit sur la façade z : encadrement, appui, croisée de bois qui partage les carreaux */
function windows(p: Parts, xs: number[], y: number, z: number, w = 0.08, h = 0.1, frame = 0xece4d4) {
  // (les faces vues seulement : la vitre et la croisée de face, l'encadrement de face et dessus, l'appui sur trois côtés)
  for (const x of xs) {
    p.add(slab(w, h, 0.02, F_PZ), x, y + h / 2, z, C.win, 0, true);
    p.add(slab(w + 0.022, h + 0.022, 0.014, F_PZ | F_PY), x, y + h / 2, z - 0.005, frame);
    p.add(slab(w + 0.034, 0.014, 0.034, F_PZ | F_PY | F_PX | F_NX), x, y - 0.009, z + 0.004, frame);
    p.add(slab(0.008, h, 0.006, F_PZ), x, y + h / 2, z + 0.012, C.darkwood);
    p.add(slab(w, 0.008, 0.006, F_PZ | F_PY), x, y + h * 0.55 + 0.004, z + 0.012, C.darkwood);
  }
}

/**
 * Fenêtres régulières sur un mur de côté ou de dos (les façades n'étaient pas les seules à en avoir) : `n` baies sur la face
 * de centre (cx, cz) tournée selon ry (0 : vers +z, π/2 : vers +x, π : vers -z, -π/2 : vers -x), large de `len`, l'appui à
 * hauteur y ; vitre éclairée la nuit, encadrement, appui, croisée ; `shutters` : volets ouverts de cette couleur ; `arch` :
 * un cintre au-dessus. Seules les faces vues sont dessinées
 */
function wallWindows(p: Parts, cx: number, cz: number, len: number, y: number, ry: number, n: number, w = 0.07, h = 0.1, frame = 0xece4d4, shutters = -1, arch = false) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < n; i++) {
    const u = -len / 2 + (len * (i + 0.5)) / n, x = cx + u * c, z = cz - u * s;
    p.add(slab(w, h, 0.01, F_PZ).translate(0, h / 2, 0.003), x, y, z, C.win, ry, true);
    p.add(slab(w + 0.02, h + 0.02, 0.008, F_PZ).translate(0, h / 2, 0), x, y, z, frame, ry);
    p.add(slab(w + 0.03, 0.012, 0.026, F_PZ | F_PY).translate(0, -0.006, 0.006), x, y, z, frame, ry);
    p.add(slab(0.006, h, 0.004, F_PZ).translate(0, h / 2, 0.01), x, y, z, C.darkwood, ry);
    if (arch) p.add(new THREE.CylinderGeometry(w / 2 + 0.01, w / 2 + 0.01, 0.008, 4, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, h, 0.004), x, y, z, frame, ry);
    if (shutters >= 0) for (const e of [-1, 1]) p.add(slab(w / 2, h, 0.006, F_PZ | F_PX | F_NX).translate(e * (w * 0.75 + 0.012), h / 2, 0.006), x, y, z, shutters, ry);
  }
}

/**
 * Habille le dos et les côtés nus d'un corps de bâtiment rectangulaire (centre cx, cz, large de w le long de x, profond de d,
 * murs de y0 à y1, façade vers +z) : fenêtres à l'époque (petites baies hautes de l'Antiquité, croisées à volets du Moyen
 * Âge, fenêtres blanches ensuite) sur le dos et les côtés de `sides` (-1 : gauche, 1 : droite, 2 : les deux, 0 : aucun),
 * descentes d'eau aux angles du dos, lierre ; et contre le dos, s'il reste de la place jusqu'au bord de la parcelle (`half`),
 * une cour de service : amphores et bûcher, tonneaux et caisses, ou bidons, caisses et tas de charbon
 */
function dressBack(p: Parts, age: number, cx: number, cz: number, w: number, d: number, y0: number, y1: number, seed: number, sides = 2, half = 1, frame = -1) {
  const fr = frame >= 0 ? frame : age === 1 ? 0xe8dcc4 : age === 2 ? C.darkwood : age >= 4 ? 0xd8dde2 : 0xf2efe6;
  const [ww, wh] = age === 1 ? [0.05, 0.08] : age === 2 ? [0.06, 0.09] : [0.07, 0.11];
  const sh = age === 2 ? SHUTTERS[seed % 4] : -1, zb = cz - d / 2;
  // (à l'époque moderne, un bandeau vitré par étage, tous les 22 cm)
  const floors = age >= 4 ? Array.from({ length: Math.max(1, Math.floor((y1 - y0) / 0.22)) }, (_, k) => y0 + 0.08 + k * 0.22)
    : y1 - y0 > 0.42 ? [y0 + (y1 - y0) * 0.2, y0 + (y1 - y0) * 0.62] : [y0 + (y1 - y0) * (age === 1 ? 0.5 : 0.35)];
  for (const y of floors) {
    if (age >= 4) {
      ribbonWindows(p, cx, zb - 0.006, w * 0.88, y, Math.PI, 0.12, fr);
      for (const s of [-1, 1]) if (sides === 2 || sides === s) ribbonWindows(p, cx + s * (w / 2 + 0.006), cz, d * 0.8, y, (s * Math.PI) / 2, 0.12, fr);
      continue;
    }
    wallWindows(p, cx, zb - 0.006, w * 0.9, y, Math.PI, Math.max(1, Math.round(w / 0.26)), ww, wh, fr, sh);
    for (const s of [-1, 1]) if (sides === 2 || sides === s) wallWindows(p, cx + s * (w / 2 + 0.006), cz, d * 0.8, y, (s * Math.PI) / 2, Math.max(1, Math.round(d / 0.3)), ww, wh, fr, sh);
  }
  if (age >= 2) for (const s of [-1, 1]) downpipe(p, cx + s * (w / 2 - 0.02), zb - 0.012, y1, age === 2 ? 0x7a6a5a : 0x5a6268, y0);
  if (seed % 2 === 0) ivy(p, cx, zb - 0.002, w * 0.38, (y1 - y0) * 0.8 + y0, Math.PI, seed);
  // la cour de service, s'il reste de la place derrière
  const room = zb + half;
  if (room < 0.15) return;
  const yz = zb - Math.min(0.1, room / 2), yx = cx - w * 0.25;
  if (age === 1) {
    amphorae(p, yx, y0, yz, seed);
    for (let i = 0; i < 5; i++) log(p, 0.18, 0.02, cx + w * 0.22, y0 + (i > 2 ? 0.04 : 0), zb - 0.04 - (i % 3) * 0.042, 0, i % 2 ? 0x8a6a48 : 0x9a7652);
  } else {
    const metal = age >= 3;
    for (const [dx, dz] of [[0, 0], [0.085, 0.02]]) { p.cyl(0.035, 0.035, 0.09, 8, yx + dx, y0, yz + dz, metal ? 0x5a6a5a : 0x9a6a44); p.cyl(0.037, 0.037, 0.008, 8, yx + dx, y0 + 0.045, yz + dz, metal ? 0x3a4a3a : C.darkwood); }
    p.box(0.08, 0.06, 0.07, cx + w * 0.2, y0, yz, 0xb48a5e, 0.2); p.box(0.07, 0.05, 0.06, cx + w * 0.2 + 0.01, y0 + 0.06, yz, 0xc49a6a, -0.1);
    if (metal) p.cone(0.08, 0.06, 6, cx + w * 0.32, y0, yz + 0.01, 0x2e2e32);
    else for (let i = 0; i < 4; i++) log(p, 0.16, 0.02, cx + w * 0.34 + (i % 3) * 0.042 + (i > 2 ? 0.021 : 0), y0 + (i > 2 ? 0.04 : 0), zb - 0.1, Math.PI / 2, 0x8a6a48);
  }
}

/**
 * Bandeau vitré d'un étage moderne sur un mur (face de centre cx, cz tournée selon ry, voir wallWindows) : la vitre éclairée
 * la nuit, haute de h, son appui et ses montants tous les 10 cm
 */
function ribbonWindows(p: Parts, cx: number, cz: number, len: number, y: number, ry: number, h = 0.12, frame = 0xd8dde2) {
  const c = Math.cos(ry), s = Math.sin(ry);
  p.add(slab(len, h, 0.01, F_PZ).translate(0, h / 2, 0.003), cx, y, cz, C.glass, ry, true);
  p.add(slab(len + 0.02, 0.012, 0.022, F_PZ | F_PY).translate(0, -0.006, 0.006), cx, y, cz, frame, ry);
  const n = Math.max(1, Math.round(len / 0.1));
  for (let k = 1; k < n; k++) { const u = -len / 2 + (len * k) / n; p.add(slab(0.008, h, 0.006, F_PZ).translate(0, h / 2, 0.01), cx + u * c, y, cz - u * s, frame, ry); }
}

/** Descente d'eau le long d'un mur : tuyau de la gouttière (à hauteur y1) jusqu'au sol, coude et sabot au pied */
function downpipe(p: Parts, x: number, z: number, y1: number, color = 0x6a6e72, y0 = 0) {
  p.add(new THREE.CylinderGeometry(0.008, 0.008, y1 - y0, 4, 1, true), x, (y0 + y1) / 2, z, color);
  p.add(slab(0.024, 0.016, 0.024, F_PY | F_PZ | F_NZ | F_PX | F_NX), x, y1 - 0.008, z, color);
}

/**
 * Lierre ou vigne vierge qui grimpe sur un mur : touffes de feuillage aplaties contre la face de centre (cx, cz) tournée
 * selon ry, de plus en plus clairsemées vers le haut (jusqu'à y1), autour de u0 (position le long du mur)
 */
function ivy(p: Parts, cx: number, cz: number, u0: number, y1: number, ry: number, seed: number, leaf = 0x4f7f3e) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < 7; i++) {
    const t = i / 7, u = u0 + (hash2(i, 1, seed) - 0.5) * 0.12 * (1 + t), y = 0.02 + t * (y1 - 0.04), r = 0.035 - t * 0.012;
    p.add(new THREE.OctahedronGeometry(r, 0).scale(1.3, 1, 0.45), cx + u * c + s * 0.01, y, cz - u * s + c * 0.01, dark(leaf, 0.85 + hash2(i, 2, seed) * 0.3), ry);
  }
}

/**
 * Moellons d'un mur : rangs décalés de pierres de longueurs et de teintes variées, en léger relief, sur la face de centre
 * (cx, cz) tournée selon ry (0 : vers +z), large de `len`, de y0 à y1 ; `fill` : part des pierres posées
 */
function stones(p: Parts, cx: number, cz: number, len: number, y0: number, y1: number, ry: number, color: number, fill = 0.6, seed = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), rh = 0.042;
  for (let r = 0; y0 + r * rh + 0.02 < y1; r++) {
    const y = y0 + r * rh, hh = Math.min(rh, y1 - y) - 0.007;
    for (let u = -len / 2 + (r % 2 ? 0.035 : 0.004), i = 0; u < len / 2 - 0.02; i++) {
      const sw = Math.min(0.05 + hash2(r, i, seed) * 0.06, len / 2 - u), m = u + sw / 2;
      // (son devant et son dessus seulement : les côtés n'ont que l'épaisseur du relief)
      if (hash2(i, r, seed + 1) < fill) p.add(slab(sw - 0.007, hh, 0.008, F_PZ | F_PY).translate(0, hh / 2, 0), cx + m * c, y + 0.0035, cz - m * s, dark(color, 0.86 + hash2(r + 9, i, seed + 2) * 0.2), ry);
      u += sw;
    }
  }
}

/** Chaîne d'angle : pierres de taille alternées, longues sur une face puis sur l'autre ; (sx, sz) : côtés vers l'extérieur */
function quoins(p: Parts, x: number, z: number, y0: number, y1: number, sx: number, sz: number, color = 0xe9e2d4) {
  // (les deux faces tournées vers l'extérieur et le dessus : le reste est dans le mur)
  const faces = F_PY | (sx > 0 ? F_PX : F_NX) | (sz > 0 ? F_PZ : F_NZ);
  for (let i = 0, y = y0; y + 0.03 < y1; i++, y += 0.055) {
    const a = i % 2 ? 0.085 : 0.05, b = i % 2 ? 0.05 : 0.085;
    p.add(slab(a, 0.047, b, faces), x - sx * (a / 2 - 0.006), y + 0.004 + 0.0235, z - sz * (b / 2 - 0.006), color);
  }
}

/**
 * Pans de bois sur une face (centre cx, cz, tournée selon ry) : poteaux, sablières, et dans les travées que `braced` retient
 * des décharges en croix de Saint-André
 */
function timbers(p: Parts, cx: number, cz: number, len: number, y0: number, y1: number, ry: number, n: number, braced: (i: number) => boolean = () => true, color = C.darkwood) {
  const c = Math.cos(ry), s = Math.sin(ry), h = y1 - y0, bay = len / n;
  // (pièces plaquées sur le mur : leur face arrière ne se voit jamais)
  for (let i = 0; i <= n; i++) { const u = -len / 2 + i * bay; p.add(slab(0.024, h, 0.012, F_PZ | F_PY | F_PX | F_NX), cx + u * c, y0 + h / 2, cz - u * s, color, ry); }
  for (const y of [y0, y1 - 0.022]) p.add(slab(len, 0.022, 0.012, F_PZ | F_PY), cx, y + 0.011, cz, color, ry);
  const dl = Math.hypot(bay, h) * 0.94, ang = Math.atan2(h, bay);
  for (let i = 0; i < n; i++) {
    if (!braced(i)) continue;
    const u = -len / 2 + (i + 0.5) * bay;
    for (const sg of [1, -1]) p.add(slab(dl, 0.018, 0.01, F_PZ | F_PY), cx + u * c, y0 + h / 2, cz - u * s, color, ry, false, sg * ang);
  }
}

/** Haie taillée : un bloc de buis bosselé de touffes un peu plus claires ou plus sombres */
function hedge(p: Parts, x: number, z: number, w: number, d: number, h = 0.07, y = 0.03) {
  p.box(w, h, d, x, y, z, C.darkgreen);
  const n = Math.max(1, Math.round(Math.max(w, d) / 0.1)), along = w >= d;
  for (let i = 0; i < n; i++) {
    const u = -0.5 + (i + 0.5) / n;
    p.sphere(Math.min(w, d) * 0.5 + 0.008, x + (along ? u * w : 0), y + h, z + (along ? 0 : u * d), dark(C.darkgreen, 0.9 + hash2(i, n, 41) * 0.2), 0, 0.55);
  }
}

/** Pavés en rangs décalés sur un rectangle (x0..x1, z0..z1) posé à la hauteur y, d'une teinte qui varie d'une pierre à l'autre */
function cobbles(p: Parts, x0: number, z0: number, x1: number, z1: number, color: number, y: number, seed: number, w = 0.1, d = 0.07) {
  for (let r = 0, z = z0 + d / 2; z < z1 - d / 2 + 0.001; r++, z += d + 0.012)
    for (let i = 0, x = x0 + w / 2 + (r % 2 ? w / 2 : 0); x < x1 - w / 2 + 0.001; i++, x += w + 0.012)
      // (le dessus seul : un pavé n'a que cinq millimètres de relief)
      p.add(slab(w, 0.005, d, F_PY), x, y + 0.0025, z, dark(color, 0.84 + hash2(i, r, seed) * 0.2));
}

/** Herbe au bord de la parcelle : touffes et fleurs semées le long des quatre bords, là où `ok` le permet */
function verge(p: Parts, n: number, seed: number, y: number, ok: (x: number, z: number) => boolean = () => true) {
  for (let i = 0; i < n; i++) {
    const u = -0.86 + hash2(i, 1, seed) * 1.72, v = 0.87 - hash2(i, 3, seed) * 0.06;
    const [x, z] = ([[u, v], [u, -v], [v, u], [-v, u]] as [number, number][])[Math.floor(hash2(i, 2, seed) * 4)];
    if (!ok(x, z)) continue;
    p.sphere(0.022 + hash2(i, 4, seed) * 0.016, x, y, z, hash2(i, 5, seed) < 0.5 ? 0x8ab86a : 0x9fc87a, 0, 0.5);
    if (hash2(i, 6, seed) < 0.35) p.sphere(0.01, x + 0.01, y + 0.02, z, [0xf2a6c8, 0xf2d24a, 0xffffff, 0xc8a0d8][i % 4]);
  }
}

/** Pieu, mât, poteau : cylindre fin incliné de (rx, rz) */
function pole(p: Parts, r: number, h: number, x: number, z: number, color: number, rx = 0, rz = 0, y = 0) {
  p.add(new THREE.CylinderGeometry(r, r * 1.2, h, 5).translate(0, h / 2, 0), x, y, z, color, 0, false, rz, rx);
}

/** Petit arbre rond sur son tronc */
function tree(p: Parts, x: number, z: number, s = 1, leaf = C.darkgreen) {
  p.cyl(0.018 * s, 0.024 * s, 0.14 * s, 5, x, 0, z, C.wood);
  p.sphere(0.1 * s, x, 0.2 * s, z, leaf, 0, 0.9);
}

/** Cercle de pierres et flammes d'un feu (avec sa fumée) */
function campfire(p: Parts, x: number, z: number, s = 1) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; p.sphere(0.03 * s, x + Math.cos(a) * 0.085 * s, 0.01, z + Math.sin(a) * 0.085 * s, i % 2 ? C.darkstone : C.stone, 0, 0.7); }
  p.cone(0.045 * s, 0.12 * s, 5, x, 0.02, z, C.flame, true);
  smoke(x, 0.16 * s, z, 1);
}

/** Lieux de soins (2 × 2) : camp du guérisseur, asclépiéion, hôtel-Dieu, hôpital en U, centre hospitalier */
/**
 * Cheval attelé ou à l'attache, tourné vers +x quand ry = 0 : corps, encolure tendue, tête, crinière, quatre jambes, queue,
 * sellette du harnais ; y : le sol sous ses sabots
 */
function horse(p: Parts, x: number, z: number, ry: number, coat = 0x7a5236, y = 0.012) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (u: number, w: number): [number, number] => [x + u * c + w * s, z - u * s + w * c];
  const part = (w: number, h: number, d: number, u: number, v: number, yy: number, color: number, rz = 0) => {
    const [px, pz] = P(u, v);
    p.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), px, y + yy, pz, color, ry, false, rz);
  };
  const dark2 = dark(coat, 0.8), mane = 0x2a1e18;
  part(0.15, 0.065, 0.052, 0, 0, 0.075, coat);
  part(0.04, 0.075, 0.036, 0.08, 0, 0.11, coat, -0.6);
  part(0.065, 0.03, 0.03, 0.12, 0, 0.16, dark2);
  part(0.05, 0.014, 0.012, 0.07, 0, 0.175, mane, -0.6);
  for (const [u, v] of [[-0.055, -0.017], [-0.055, 0.017], [0.055, -0.017], [0.055, 0.017]]) part(0.015, 0.08, 0.015, u, v, -0.005, dark2);
  part(0.01, 0.06, 0.012, -0.08, 0, 0.07, mane, 0.25);
  part(0.06, 0.012, 0.058, 0, 0, 0.138, 0x3c2a20);
}

function health(p: Parts, age: number) {
  if (age === 0) {
    // deux huttes de peaux, un grand séchoir à herbes, la marmite sur le feu, nattes des malades, carrés de simples (sans
    // disque de terre sous le camp : le pré se voit entre les taches de terre battue)
    // tentes de peaux (Survival Kit de Kenney, toiles recolorées), sinon huttes coniques
    const tents = attach(['p_tent'], 0, 0.62, -0.44, -0.46, 0.25, unRed(C.hide)) && attach(['p_tent'], 0, 0.5, 0.46, -0.52, -0.4, unRed(0xc9a98a));
    if (!tents) {
      p.cone(0.36, 0.64, 7, -0.46, 0, -0.44, C.hide); p.add(new THREE.ConeGeometry(0.12, 0.28, 3), -0.46, 0.14, -0.1, C.darkwood);
      for (const a of [-0.25, 0.25]) pole(p, 0.008, 0.24, -0.46 + a * 0.1, -0.44, C.wood, 0, a, 0.58);
      p.cone(0.28, 0.5, 6, 0.46, 0, -0.52, 0xc9a98a); p.add(new THREE.ConeGeometry(0.09, 0.22, 3), 0.46, 0.11, -0.26, C.darkwood);
    }
    for (const x of [0.02, 0.4, 0.78]) p.box(0.03, 0.44, 0.03, x, 0, 0.1, C.wood);
    p.box(0.8, 0.025, 0.025, 0.4, 0.42, 0.1, C.wood);
    for (let i = 0; i < 9; i++) p.add(new THREE.ConeGeometry(0.03, 0.12, 5).rotateZ(Math.PI), 0.06 + i * 0.085, 0.35, 0.1, [0x8fbf6a, 0x6fa35a, C.lav][i % 3]);
    // le feu et sa marmite de tisanes (modèle de Kenney), la flamme luit la nuit et fume
    if (attach(['p_campfire'], 0, 0.3, -0.22, 0.32, 0, toWood)) {
      p.cone(0.035, 0.09, 5, -0.22, 0.015, 0.32, C.flame, true);
      smoke(-0.22, 0.2, 0.32, 1);
    } else {
      campfire(p, -0.22, 0.32);
      for (const a of [0, 2.1, 4.2]) pole(p, 0.007, 0.3, -0.22 + Math.cos(a) * 0.09, 0.32 + Math.sin(a) * 0.09, C.darkwood, -Math.sin(a) * 0.3, Math.cos(a) * 0.3);
      p.sphere(0.06, -0.22, 0.17, 0.32, 0x4a4440, 0, 0.8);
    }
    // couchages des malades, seau d'eau
    for (const [x, z] of [[-0.62, 0.02], [-0.66, 0.3]]) if (!attach(['p_bedroll'], 0, 0.28, x, z, Math.PI / 2, toFur)) { p.box(0.3, 0.015, 0.16, x + 0.04, 0, z, C.hide); p.box(0.07, 0.04, 0.12, x - 0.08, 0.015, z, 0xe8dcc0); }
    if (!attach(['p_bucket'], 0, 0.09, 0.12, 0.6)) { p.cyl(0.05, 0.04, 0.07, 7, 0.12, 0, 0.6, C.darkstone); pole(p, 0.008, 0.12, 0.13, 0.6, C.wood, 0, -0.4, 0.05); }
    for (const [x, z, c] of [[0.45, 0.55, 0x8fbf6a], [0.68, 0.55, C.lav], [0.45, 0.76, 0x6fa35a], [0.68, 0.76, 0xd8c060]] as [number, number, number][]) {
      p.box(0.18, 0.03, 0.16, x, 0, z, dark(C.dirt, 0.7));
      for (const d of [-0.05, 0.05]) p.sphere(0.035, x + d, 0.04, z + d * 0.6, c, 0, 0.7);
    }
    log(p, 0.36, 0.035, 0.05, 0, 0.4, 0.4);
    // le guérisseur penché sur un malade couché sous sa fourrure, la femme qui broie les simples au mortier, bols de
    // tisane, herbes qui fument dans une coupe (les fumigations), crânes et amulettes d'os au poteau, sol piétiné, haie de
    // branchages autour du jardin des simples
    trampled(p, -0.2, 0.2, 0.42, 700, 0); trampled(p, 0.3, -0.1, 0.3, 701, 0);
    pallet(p, -0.3, 0.66, 0.1); caveSeated(p, -0.32, 0.66, 0.1, 2, -0.05);
    caveFolk(p, -0.12, 0.62, -1.7, 4);
    p.cyl(0.03, 0.022, 0.035, 7, 0.3, 0, 0.27, 0x8a7a68); p.cyl(0.024, 0.024, 0.004, 7, 0.3, 0.035, 0.27, 0x6f9e4e);
    p.add(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4), 0.31, 0.05, 0.27, C.wood, 0, false, 0.4);
    caveSeated(p, 0.39, 0.29, -1.7, 0);
    for (const [x, z] of [[0.12, 0.3], [0.16, 0.26]]) { p.cyl(0.02, 0.014, 0.016, 7, x, 0, z, 0xb5764f); p.cyl(0.016, 0.016, 0.003, 7, x, 0.015, z, 0x9aa06a); }
    p.cyl(0.03, 0.02, 0.025, 7, 0.0, 0, -0.12, C.darkstone); p.box(0.03, 0.01, 0.03, 0.0, 0.022, -0.12, 0xff8a3a, 0.4, true); smoke(0.0, 0.05, -0.12, 0);
    pole(p, 0.012, 0.42, 0.88 - 0.1, -0.06, C.darkwood);
    skull(p, 0.78, 0.38, -0.04, 0); for (let k = 0; k < 3; k++) p.box(0.006, 0.05, 0.006, 0.76 + k * 0.02, 0.27, -0.045, k % 2 ? BONE : 0xc8a070);
    branchFence(p, 0.33, 0.44, 0.85, 0.44, 702, 0.1); branchFence(p, 0.33, 0.44, 0.33, 0.86, 703, 0.1);
    const busy = [[-0.44, -0.46, 0.34], [0.46, -0.52, 0.3], [-0.22, 0.32, 0.15], [-0.62, 0.02, 0.16], [-0.66, 0.3, 0.16], [0.6, 0.66, 0.3], [-0.3, 0.66, 0.16], [0.05, 0.4, 0.12], [0.3, 0.27, 0.1], [0.12, 0.6, 0.06]];
    campGround(p, 636, busy, [-0.1, 0.5], 0.84, 0); campGround(p, 637, busy, null, 0.84, 0);
    // fougères et simples sauvages au bord du camp, souche, fagots pour le feu des tisanes
    workGround(p, 643, busy, { half: 0.84, patches: 8, ferns: 7, stumps: 1, fagots: 2, pebbles: 5 });
  } else if (age === 1) {
    // sanctuaire d'Asclépios : temple à colonnes, portique, bassin de l'eau sacrée, cyprès et jardin des simples
    p.box(1.76, 0.05, 1.16, 0, 0, -0.36, C.stone); p.box(1.66, 0.05, 1.06, 0, 0.05, -0.36, 0xe6dccb);
    if (attach(['a_temple'], 0, 1.0, -0.4, -0.42, 0, toMarble, 1, /mat25/)) tileRoof(p, 0.46, C.terracotta);
    else {
      p.box(0.66, 0.4, 0.5, -0.38, 0.1, -0.56, C.white);
      for (let i = 0; i < 4; i++) p.cyl(0.035, 0.04, 0.4, 7, -0.62 + i * 0.16, 0.1, -0.2, C.white);
      p.box(0.74, 0.05, 0.84, -0.38, 0.5, -0.42, C.white);
      p.gable(0.86, 0.18, 0.76, -0.38, 0.55, -0.42, C.terracotta, Math.PI / 2);
      p.box(0.12, 0.2, 0.02, -0.38, 0.1, -0.305, C.door);
    }
    // portique couvert
    p.box(0.62, 0.32, 0.08, 0.48, 0.1, -0.82, 0xe6dccb);
    for (let i = 0; i < 4; i++) p.cyl(0.03, 0.034, 0.32, 7, 0.22 + i * 0.17, 0.1, -0.5, C.white);
    p.add(new THREE.BoxGeometry(0.7, 0.025, 0.42), 0.48, 0.44, -0.66, C.terracotta, 0, false, 0, -0.12);
    for (let i = 0; i <= 14; i++) p.add(new THREE.BoxGeometry(0.011, 0.011, 0.42), 0.15 + i * 0.0471, 0.459, -0.66, dark(C.terracotta, 0.84), 0, false, 0, -0.12);
    p.box(0.7, 0.016, 0.026, 0.48, 0.452 + 0.21 * Math.sin(0.12), -0.66 + 0.21, dark(C.terracotta, 0.74));
    for (const x of [0.32, 0.62]) p.box(0.2, 0.05, 0.08, x, 0.1, -0.72, C.stone);
    // bassin sacré
    // (margelle de marbre, eau dégradée qui ride, jet qui retombe de la colonnette)
    p.box(0.96, 0.07, 0.36, -0.05, 0, 0.45, C.stone);
    p.box(0.98, 0.014, 0.38, -0.05, 0.07, 0.45, MARBLE);
    waterRect(p, -0.05, 0.088, 0.45, 0.86, 0.26);
    p.cyl(0.03, 0.04, 0.16, 6, -0.05, 0.07, 0.45, C.white); p.sphere(0.03, -0.05, 0.25, 0.45, C.white);
    waterJet(p, -0.05, 0.27, 0.45, 0.08);
    for (const x of [-0.42, 0.32]) { p.cyl(0.02, 0.024, 0.03, 6, x, 0.084, 0.45, MARBLE); waterJet(p, x, 0.11, 0.45, 0.05); }
    // l'allée dallée du bassin au temple, ses degrés, la mosaïque au serpent, les statues d'Asclépios et d'Hygie, bancs des
    // malades qui attendent, vasque lustrale, amphores d'offrandes, muret côté rue
    for (let k = 0; k < 4; k++) p.box(0.2, 0.006, 0.07, -0.38, 0, 0.66 + k * 0.075, dark(TRAVERTINE, 0.92 + (k % 2) * 0.06));
    steps(p, -0.38, 0, 0.27, 0.3, 0.1, 3);
    mosaic(p, -0.38, 0.1, 0.115, 0.3, 0.1, 0, 0x3a7a5a);
    statue(p, -0.75, 0.1, 0.06, 0.4); statue(p, 0.0, 0.1, 0.06, -0.4);
    marbleBench(p, 0.28, 0.1, 0.06, 0); seated(p, 0.25, 0.15, 0.08, 0, 0xc8a0d8);
    lustral(p, 0.62, 0.1, 0.08);
    mosaic(p, 0.5, 0.1, -0.19, 0.52, 0.3, 0, 0xb8553a);
    for (const x of [0.3, 0.64]) parterre(p, x, 0.1, -0.4, 0.16, 0.08, 795 + Math.round(x * 10));
    amphorae(p, -0.72, 0, 0.72, 2);
    for (const s of [-1, 1]) muret(p, -0.38 + s * 0.14, 0.92, -0.38 + s * 0.48, 0.92);
    for (const x of [-0.86, 0.86]) { p.cyl(0.02, 0.025, 0.1, 5, x, 0, 0.46, C.wood); p.cone(0.09, 0.42, 6, x, 0.08, 0.46, C.darkgreen); }
    for (const [x, c] of [[0.55, 0x8fbf6a], [0.72, C.lav]] as [number, number][]) { p.box(0.14, 0.04, 0.24, x, 0, 0.78, C.darkwood); p.sphere(0.04, x, 0.05, 0.72, c, 0, 0.7); p.sphere(0.04, x, 0.05, 0.84, c, 0, 0.7); }
    // bâton au serpent devant le temple
    p.box(0.08, 0.06, 0.08, -0.38, 0.1, 0.0, C.stone);
    p.cyl(0.01, 0.01, 0.32, 5, -0.38, 0.16, 0.0, C.gold);
    for (const y of [0.28, 0.36, 0.43]) p.add(new THREE.TorusGeometry(0.022, 0.006, 4, 8).rotateX(Math.PI / 2), -0.38, y, 0.0, 0x6fa35a);
  } else if (age === 2) {
    // hôtel-Dieu : grande salle des malades (pierre et colombages), chapelle et clocher, jardin clos de simples autour d'un puits
    sink(0.03);
    p.box(1.36, 0.3, 0.55, -0.18, 0.03, -0.6, C.stone);
    stones(p, -0.18, -0.325, 1.36, 0.03, 0.33, 0, C.stone, 0.55, 11);
    stones(p, -0.86, -0.6, 0.55, 0.03, 0.33, -Math.PI / 2, C.stone, 0.55, 12);
    quoins(p, -0.86, -0.325, 0.03, 0.33, -1, 1);
    // étage en encorbellement : pans de bois, une travée sur deux en croix, l'autre percée d'une fenêtre
    p.box(1.4, 0.26, 0.59, -0.18, 0.33, -0.6, C.cream);
    p.box(1.42, 0.02, 0.61, -0.18, 0.325, -0.6, C.darkwood);
    timbers(p, -0.18, -0.302, 1.4, 0.345, 0.59, 0, 8, (i) => i % 2 === 1);
    timbers(p, -0.882, -0.6, 0.59, 0.345, 0.59, -Math.PI / 2, 3, (i) => i !== 1);
    roof(p, -0.18, 0.59, -0.6, { w: 1.4, d: 0.59, h: 0.4, color: 0x8a5a44, wall: C.cream, courses: true });
    for (const x of [-0.56, 0.18]) {
      p.box(0.13, 0.18, 0.17, x, 0.62, -0.415, C.cream);
      roof(p, x, 0.8, -0.415, { w: 0.17, d: 0.13, h: 0.07, color: 0x8a5a44, wall: C.cream, ry: Math.PI / 2, len: 0.21, ov: 0.025 });
      windows(p, [x], 0.69, -0.325, 0.06, 0.07, C.darkwood);
    }
    p.box(0.09, 0.32, 0.09, -0.66, 0.78, -0.74, C.stone); p.box(0.11, 0.025, 0.11, -0.66, 1.1, -0.74, C.darkstone);
    smoke(-0.66, 1.16, -0.74, 0);
    p.box(0.14, 0.22, 0.02, -0.18, 0.03, -0.32, C.door);
    p.box(0.18, 0.025, 0.04, -0.18, 0.25, -0.31, C.darkwood);
    windows(p, [-0.72, -0.46, 0.1, 0.34], 0.12, -0.32, 0.07, 0.1); windows(p, [-0.7925, -0.4425, -0.0925, 0.2575], 0.39, -0.29, 0.06, 0.09, C.darkwood);
    // le dos de la grande salle : pans de bois et fenêtres à l'étage, fenêtres en bas, descentes d'eau ; la chapelle percée au chevet
    timbers(p, -0.18, -0.898, 1.4, 0.345, 0.59, Math.PI, 8, (i) => i % 2 === 0);
    wallWindows(p, -0.2675, -0.897, 1.4, 0.4, Math.PI, 4, 0.06, 0.09, C.darkwood, SHUTTERS[1]);
    wallWindows(p, -0.18, -0.877, 1.3, 0.12, Math.PI, 4, 0.06, 0.09, C.darkwood);
    for (const x of [-0.86, 0.48]) downpipe(p, x, -0.89, 0.33, 0x7a6a5a, 0.03);
    wallWindows(p, 0.7, -0.912, 0.2, 0.18, Math.PI, 1, 0.06, 0.16, C.stone, -1, true);
    // chapelle à contreforts et clocher de pierre
    p.box(0.36, 0.48, 0.66, 0.7, 0.03, -0.58, C.stone);
    stones(p, 0.88, -0.58, 0.66, 0.03, 0.51, Math.PI / 2, C.stone, 0.5, 13);
    for (const z of [-0.8, -0.5]) { p.box(0.05, 0.32, 0.06, 0.905, 0.03, z, C.darkstone); p.add(new THREE.BoxGeometry(0.05, 0.02, 0.085), 0.9, 0.36, z, C.darkstone, 0, false, 0.6); }
    roof(p, 0.7, 0.51, -0.58, { w: 0.66, d: 0.36, h: 0.26, color: C.slate, wall: C.stone, ry: Math.PI / 2, courses: true });
    p.box(0.18, 0.86, 0.18, 0.7, 0.03, -0.18, C.stone); p.pyramid(0.24, 0.34, 0.24, 0.7, 0.89, -0.18, C.slate);
    stones(p, 0.7, -0.09, 0.18, 0.03, 0.89, 0, C.stone, 0.5, 14);
    stones(p, 0.79, -0.18, 0.18, 0.03, 0.89, Math.PI / 2, C.stone, 0.5, 15);
    for (const x of [0.61, 0.79]) quoins(p, x, -0.09, 0.03, 0.89, x > 0.7 ? 1 : -1, 1);
    p.box(0.21, 0.025, 0.21, 0.7, 0.56, -0.18, C.darkstone);
    p.box(0.012, 0.09, 0.012, 0.7, 1.22, -0.18, C.gold); p.box(0.05, 0.012, 0.012, 0.7, 1.27, -0.18, C.gold);
    p.box(0.08, 0.1, 0.02, 0.7, 0.66, -0.085, 0x3c3530); p.sphere(0.03, 0.7, 0.66, -0.12, C.gold, 0, 1.2);
    p.box(0.08, 0.16, 0.02, 0.7, 0.2, -0.085, C.win, 0, true);
    p.box(0.1, 0.18, 0.012, 0.7, 0.19, -0.094, 0xece4d4); p.gable(0.014, 0.05, 0.1, 0.7, 0.37, -0.092, 0xece4d4, Math.PI / 2);
    p.box(0.008, 0.16, 0.006, 0.7, 0.2, -0.073, C.darkwood);
    // jardin clos : haies de buis, carrés de simples bordés de planches, allées de gravier, puits au milieu
    for (const [x, z, w, d] of [[-0.48, 0.86, 0.8, 0.05], [0.48, 0.86, 0.8, 0.05], [-0.86, 0.32, 0.05, 1.04], [0.86, 0.32, 0.05, 1.04]]) hedge(p, x, z, w, d, 0.08);
    p.box(0.08, 0.006, 1.0, 0, 0.03, 0.34, 0xe9dfca); p.box(1.6, 0.006, 0.08, 0, 0.03, 0.34, 0xe9dfca);
    for (const [x, z, c] of [[-0.5, 0.12, 0x8fbf6a], [0.5, 0.12, C.lav], [-0.5, 0.56, 0xd8c060], [0.5, 0.56, 0x6fa35a]] as [number, number, number][]) {
      p.box(0.42, 0.045, 0.3, x, 0.03, z, C.wood);
      p.box(0.39, 0.046, 0.27, x, 0.03, z, dark(C.dirt, 0.72));
      for (const dz of [-0.07, 0.07]) for (const d of [-0.14, -0.047, 0.047, 0.14]) p.sphere(0.034, x + d, 0.085, z + dz, dark(c, 0.92 + hash2(d * 100, dz * 100, 61) * 0.16), 0, 0.75);
    }
    p.cyl(0.11, 0.12, 0.12, 8, 0, 0.03, 0.34, C.stone); waterPool(p, 0, 0.15 + 0.01, 0.34, 0.08, 8);
    for (const x of [-0.1, 0.1]) p.box(0.025, 0.24, 0.025, x, 0.03, 0.34, C.wood);
    p.gable(0.26, 0.1, 0.2, 0, 0.27, 0.34, C.slate);
    // bannière à croix rouge
    p.cyl(0.009, 0.009, 0.6, 4, -0.7, 0.03, 0.62, C.darkwood);
    { const f = sway([-0.7, 0, 0.62], [0, 1, 0], 0.3, 0.9); f.box(0.12, 0.15, 0.006, 0.06, 0.45, 0, C.white); f.box(0.08, 0.025, 0.008, 0.06, 0.51, 0.002, 0xd84a3e); f.box(0.025, 0.08, 0.008, 0.06, 0.475, 0.002, 0xd84a3e); }
  } else if (age === 3) {
    // hôpital de brique en U : corps central à fronton et horloge, deux ailes, cour plantée et fontaine, grille et ambulances à cheval
    sink(0.025);
    p.box(0.92, 0.62, 0.44, 0, 0.03, -0.66, C.brick); p.box(0.94, 0.035, 0.46, 0, 0.33, -0.66, C.cream);
    roof(p, 0, 0.65, -0.66, { w: 0.92, d: 0.44, h: 0.22, color: C.slate, wall: C.brick, courses: true });
    stones(p, 0, -0.439, 0.92, 0.03, 0.65, 0, dark(C.brick, 0.86), 0.32, 350);
    for (const x of [-0.46, 0.46]) quoins(p, x, -0.44, 0.03, 0.65, x < 0 ? -1 : 1, 1);
    for (const x of [-0.3, 0.3]) { p.box(0.07, 0.22, 0.07, x, 0.75, -0.78, 0xa85e50); p.box(0.085, 0.025, 0.085, x, 0.97, -0.78, C.cream); smoke(x, 1.0, -0.78, 0); }
    // mât au drapeau à croix rouge, bancs et massifs de fleurs dans la cour, réverbères au portail
    p.cyl(0.008, 0.01, 0.7, 5, -0.24, 0.03, -0.36, C.metal); { const f = sway([-0.24, 0, -0.36], [0, 1, 0], 0.35, 1.1); f.box(0.006, 0.1, 0.15, 0, 0.6, 0.075, C.white); f.box(0.008, 0.025, 0.06, 0, 0.64, 0.075, 0xd84a3e); f.box(0.008, 0.07, 0.02, 0, 0.617, 0.075, 0xd84a3e); }
    for (const x of [-0.24, 0.24]) { p.box(0.16, 0.02, 0.05, x, 0.07, 0.1, C.wood); for (const d of [-0.06, 0.06]) p.box(0.016, 0.045, 0.04, x + d, 0.025, 0.1, 0x3c4a44); }
    for (let i = 0; i < 10; i++) p.add(new THREE.OctahedronGeometry(0.026, 0).scale(1, 0.8, 1), -0.45 + (i % 5) * 0.225, 0.05, i < 5 ? -0.3 : 0.15, [C.pink, C.butter, C.lav, 0xd84a3e][i % 4]);
    for (const s of [-1, 1]) { p.cyl(0.007, 0.009, 0.3, 5, s * 0.26, 0.025, 0.86, 0x3c4a44); p.box(0.04, 0.045, 0.04, s * 0.26, 0.32, 0.86, 0xffe2a0, 0, true); }
    p.box(0.34, 0.78, 0.1, 0, 0.03, -0.41, C.cream); p.gable(0.36, 0.16, 0.12, 0, 0.81, -0.41, C.slate);
    p.cyl(0.055, 0.055, 0.012, 12, 0, 0.66, -0.355, C.white); p.box(0.005, 0.04, 0.004, 0, 0.675, -0.348, C.darkwood); p.box(0.03, 0.005, 0.004, 0.012, 0.66, -0.348, C.darkwood);
    p.box(0.14, 0.24, 0.02, 0, 0.03, -0.355, C.door); redCross(p, 0, 0.52, -0.352, 0.85);
    for (const s of [-1, 1]) {
      p.box(0.36, 0.52, 0.88, s * 0.72, 0.03, -0.3, C.brick); p.box(0.38, 0.035, 0.9, s * 0.72, 0.29, -0.3, C.cream);
      roof(p, s * 0.72, 0.55, -0.3, { w: 0.88, d: 0.36, h: 0.2, color: C.slate, wall: C.brick, ry: Math.PI / 2, rows: true });
      stones(p, s * 0.54, -0.3, 0.88, 0.03, 0.55, -s * Math.PI / 2, dark(C.brick, 0.86), 0.2, 352 + s);
      stones(p, s * 0.72, 0.14, 0.36, 0.03, 0.55, 0, dark(C.brick, 0.86), 0.2, 354 + s);
      quoins(p, s * 0.54, 0.14, 0.03, 0.55, -s, 1); quoins(p, s * 0.9, 0.14, 0.03, 0.55, s, 1);
      for (const y of [0.1, 0.36]) {
        for (const z of [-0.6, -0.36, -0.12]) p.add(slab(0.07, 0.1, 0.02, F_PZ), s * 0.535, 0.08 + y, z, C.win, -s * Math.PI / 2, true);
        p.add(slab(0.07, 0.1, 0.02, F_PZ), s * 0.72, 0.08 + y, 0.145, C.win, 0, true);
      }
      for (const x of [0.3, 0.18]) windows(p, [s * x], 0.13 + (x === 0.3 ? 0 : 0.26), -0.43, 0.07, 0.1);
      windows(p, [s * 0.3], 0.39, -0.43, 0.07, 0.1);
      // le flanc extérieur de l'aile, percé comme sur la cour
      for (const y of [0.13, 0.39]) wallWindows(p, s * 0.906, -0.3, 0.8, y, (s * Math.PI) / 2, 3, 0.07, 0.1, 0xf2efe6);
    }
    // le dos du corps central : deux étages de fenêtres, descentes d'eau, porte de service
    dressBack(p, 3, 0, -0.66, 0.92, 0.44, 0.03, 0.65, 71, 0, 1);
    p.box(0.12, 0.2, 0.012, 0, 0.03, -0.887, 0x3f5a4a);
    p.box(1.0, 0.02, 0.5, 0, 0.025, -0.08, C.green);
    p.cyl(0.1, 0.11, 0.05, 10, 0, 0.03, -0.08, C.stone); waterPool(p, 0, 0.075 + 0.01, -0.08, 0.08, 10); p.cyl(0.015, 0.02, 0.12, 5, 0, 0.08, -0.08, C.stone);
    for (const x of [-0.36, 0.36]) tree(p, x, -0.08, 0.9);
    // grille et portail, deux charrettes d'ambulance
    // (barreaux réduits à leurs faces vues)
    for (let x = -0.9; x <= 0.9; x += 0.075) if (Math.abs(x) > 0.16) p.add(slab(0.012, 0.11, 0.012, F_PZ | F_NZ | F_PX | F_NX), x, 0.08, 0.9, 0x3c4a44);
    for (const s of [-1, 1]) {
      p.box(0.74, 0.012, 0.012, s * 0.53, 0.1, 0.9, 0x3c4a44); p.box(0.05, 0.16, 0.05, s * 0.18, 0.025, 0.9, C.cream);
      p.box(0.064, 0.02, 0.064, s * 0.18, 0.185, 0.9, C.stone); p.sphere(0.022, s * 0.18, 0.225, 0.9, C.stone);
    }
    // ambulances à cheval : caisse blanche à croix rouge, bâche d'ardoise, roues à rayons, brancards et cheval attelé
    for (const [x, sd] of [[-0.5, -1], [0.45, 1]] as [number, number][]) {
      p.box(0.18, 0.11, 0.11, x, 0.07, 0.55, C.white); p.box(0.19, 0.02, 0.12, x, 0.18, 0.55, C.slate); p.box(0.05, 0.035, 0.005, x, 0.12, 0.608, 0xd84a3e);
      for (const d of [-0.07, 0.07]) {
        for (const z of [0.6, 0.5]) p.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 7).rotateX(Math.PI / 2), x + d, 0.045, z, C.darkwood);
        // rayons et moyeu peints sur la roue côté rue
        for (const a of [0, Math.PI / 2]) p.add(slab(0.075, 0.008, 0.004, F_PZ), x + d, 0.045, 0.607, C.wood, 0, false, a);
      }
      p.box(0.006, 0.006, 0.13, x, 0.045, 0.55, C.darkwood);
      for (const dz of [-0.035, 0.035]) p.box(0.16, 0.008, 0.008, x + sd * 0.16, 0.09, 0.55 + dz, C.wood);
      horse(p, x + sd * 0.2, 0.55, sd > 0 ? 0 : Math.PI, 0x7a5236, 0.025);
    }
    // perron de pierre au pied du pavillon d'entrée, lanternes de part et d'autre de la porte, marquise de fonte et de verre
    steps(p, 0, 0.03, -0.31, 0.26, 0.05, 3);
    for (const s of [-1, 1]) { p.box(0.012, 0.012, 0.04, s * 0.11, 0.22, -0.345, 0x3c3c40); p.box(0.03, 0.045, 0.03, s * 0.11, 0.18, -0.325, 0xffe2a0, 0, true); p.cone(0.024, 0.025, 4, s * 0.11, 0.225, -0.325, 0x3c3c40); }
    p.add(new THREE.BoxGeometry(0.22, 0.01, 0.1), 0, 0.29, -0.31, 0x9fc4dc, 0, false, 0, 0.25);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.006, 0.006, 0.1), s * 0.1, 0.296, -0.31, 0x3c3c40, 0, false, 0, 0.25);
    // lucarnes sur le grand toit, épi de faîtage et paratonnerre
    for (const x of [-0.3, 0.3]) {
      p.box(0.1, 0.12, 0.08, x, 0.66, -0.47, C.cream); p.gable(0.12, 0.06, 0.1, x, 0.78, -0.47, C.slate, Math.PI / 2);
      p.add(slab(0.06, 0.07, 0.01, F_PZ), x, 0.725, -0.427, C.win, 0, true);
    }
    p.box(0.008, 0.12, 0.008, 0, 0.97, -0.41, 0x3c3c40); p.sphere(0.012, 0, 1.09, -0.41, C.gold);
    // la sœur hospitalière à cornette blanche qui pousse un fauteuil roulant, le médecin en redingote à sa sacoche, un convalescent
    // sur le banc de la cour
    figure(p, 0.16, -0.24, 0x2a3a5a, 0.3, false, C.white);
    p.box(0.07, 0.012, 0.06, 0.18, 0.06, -0.15, 0x6a4a36); p.box(0.07, 0.06, 0.01, 0.18, 0.066, -0.18, 0x6a4a36);
    for (const s of [-1, 1]) p.add(new THREE.TorusGeometry(0.028, 0.005, 4, 8).rotateY(Math.PI / 2), 0.18 + s * 0.04, 0.055, -0.15, 0x3c3c40);
    seated(p, 0.18, 0.07, -0.14, 0, 0xd8d4cc, 0x8a7a6a);
    figure(p, -0.3, 0.38, 0x1e1e24, 0.8, false, 0x5a4434); p.box(0.04, 0.03, 0.02, -0.27, 0.06, 0.4, 0x3c2a20);
    seated(p, -0.24, 0.09, 0.1, 0, 0xc8d4e4, 0xc8a070);
  } else {
    // centre hospitalier : grand bloc blanc à bandeaux vitrés, tour, héliport sur le toit, auvent, parking et ambulances
    sink(0.03);
    p.box(1.4, 0.8, 0.72, -0.2, 0.03, -0.5, C.white);
    for (const y of [0.14, 0.36, 0.58]) p.box(1.34, 0.12, 0.02, -0.2, y, -0.135, 0x9fd0e4, 0, true);
    p.box(1.44, 0.04, 0.76, -0.2, 0.83, -0.5, 0xe4e2dc);
    p.box(0.42, 1.2, 0.56, 0.68, 0.03, -0.55, 0xe8eef2);
    for (const x of [0.56, 0.68, 0.8]) p.box(0.06, 1.0, 0.02, x, 0.12, -0.265, 0x9fd0e4, 0, true);
    p.box(0.46, 0.04, 0.6, 0.68, 1.23, -0.55, 0xe4e2dc);
    // le dos et le flanc du bloc, le dos de la tour : bandeaux vitrés, descentes d'eau
    dressBack(p, 4, -0.2, -0.5, 1.4, 0.72, 0.03, 0.83, 75, -1, 0);
    for (let k = 0; k < 5; k++) ribbonWindows(p, 0.68, -0.836, 0.36, 0.11 + k * 0.22, Math.PI, 0.12);
    p.box(0.26, 0.26, 0.02, 0.68, 0.88, -0.255, C.white); p.box(0.18, 0.06, 0.012, 0.68, 0.98, -0.243, 0xd84a3e); p.box(0.06, 0.18, 0.012, 0.68, 0.92, -0.243, 0xd84a3e);
    p.cyl(0.3, 0.3, 0.015, 16, -0.45, 0.87, -0.5, 0x8a8f96);
    for (const dx of [-0.07, 0.07]) p.box(0.03, 0.006, 0.18, -0.45 + dx, 0.888, -0.5, C.white);
    p.box(0.14, 0.006, 0.03, -0.45, 0.888, -0.5, C.white);
    // auvent d'entrée et porte vitrée
    p.box(0.56, 0.03, 0.34, 0.1, 0.27, 0.0, C.white); for (const x of [-0.14, 0.34]) p.cyl(0.014, 0.014, 0.24, 5, x, 0.03, 0.15, C.metal);
    p.box(0.26, 0.2, 0.02, 0.1, 0.03, -0.135, 0x86c4d8);
    // parking et ambulances
    p.box(1.5, 0.012, 0.5, -0.15, 0.03, 0.58, 0x6f747a);
    for (let x = -0.8; x <= 0.5; x += 0.26) p.box(0.012, 0.004, 0.3, x, 0.043, 0.58, C.white);
    for (const x of [-0.67, -0.15]) {
      p.box(0.15, 0.11, 0.24, x, 0.045, 0.58, C.white); p.box(0.15, 0.08, 0.08, x, 0.045, 0.74, C.white);
      p.box(0.152, 0.02, 0.24, x, 0.105, 0.58, 0xd84a3e); p.box(0.04, 0.025, 0.04, x, 0.16, 0.66, 0x6aa8ff, 0, true);
      for (const z of [0.5, 0.72]) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8).rotateZ(Math.PI / 2), x, 0.035, z, 0x3c3c40);
    }
    for (const x of [0.45, 0.8]) tree(p, x, 0.62, 0.9);
    tree(p, -0.86, 0.1, 0.8);
    // meneaux des bandeaux vitrés, fenêtres des côtés et de la tour
    for (let x = -0.86; x <= 0.46; x += 0.11) for (const y of [0.14, 0.36, 0.58]) p.box(0.012, 0.12, 0.024, x, y, -0.133, 0xd8dde2);
    for (const y of [0.14, 0.36, 0.58]) p.box(0.02, 0.12, 0.6, -0.905, y, -0.5, 0x9fd0e4, 0, true);
    for (let y = 0.14; y < 1.1; y += 0.16) p.box(0.02, 0.09, 0.4, 0.895, y, -0.55, 0x9fd0e4, 0, true);
    // toit : groupes de ventilation, cage d'escalier, balises de l'héliport, manche à air
    for (const [x, z] of [[0.05, -0.7], [0.22, -0.7], [0.05, -0.36]]) { p.box(0.12, 0.07, 0.1, x, 0.87, z, 0xb8bcc2); p.cyl(0.03, 0.03, 0.012, 8, x, 0.94, z, 0x5d6878); }
    p.box(0.16, 0.12, 0.14, 0.28, 0.87, -0.4, 0xe4e2dc);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.box(0.025, 0.012, 0.025, -0.45 + Math.cos(a) * 0.28, 0.885, -0.5 + Math.sin(a) * 0.28, i % 2 ? 0x8aff8a : 0xffe2a0, 0, true); }
    p.cyl(0.005, 0.005, 0.18, 4, -0.82, 0.87, -0.8, 0x9aa3ad);
    p.add(new THREE.ConeGeometry(0.025, 0.1, 6).rotateZ(Math.PI / 2), -0.77, 1.03, -0.8, 0xf28a3c);
    // enseigne des urgences au-dessus de l'auvent, bandeau rouge, bornes, mâts et drapeaux, banc
    p.box(0.46, 0.06, 0.02, 0.1, 0.32, 0.17, 0xd84a3e); p.box(0.38, 0.03, 0.006, 0.1, 0.335, 0.181, 0xfff4e0, 0, true);
    p.box(0.562, 0.02, 0.342, 0.1, 0.3, 0.0, 0xd84a3e);
    for (const x of [-0.24, -0.34, 0.5, 0.6]) p.cyl(0.012, 0.012, 0.06, 6, x, 0.03, 0.22, 0x5d6878);
    for (const x of [-0.6, -0.5, -0.4]) { p.cyl(0.005, 0.005, 0.5, 4, x, 0.03, 0.12, 0xd8dde2); p.box(0.07, 0.045, 0.004, x + 0.035, 0.47, 0.12, TEAM_FLAG); }
    p.box(0.16, 0.02, 0.05, 0.62, 0.07, 0.05, C.wood); for (const d of [-0.06, 0.06]) p.box(0.016, 0.04, 0.04, 0.62 + d, 0.03, 0.05, 0x5d6878);
    // haie du parking, passage piéton, voitures des visiteurs
    hedge(p, -0.15, 0.86, 1.5, 0.06, 0.06);
    for (let k = 0; k < 5; k++) p.box(0.04, 0.004, 0.14, 0.24 + k * 0.07, 0.036, 0.22, C.white);
    for (const [x, c] of [[0.27, 0x3c7fd8], [0.53, 0xe8c66a]] as [number, number][]) { p.box(0.14, 0.06, 0.22, x, 0.045, 0.58, c); p.box(0.12, 0.05, 0.12, x, 0.105, 0.56, 0xcfe2f0); }
    // les ambulanciers et leur brancard derrière l'ambulance, l'infirmière qui pousse un fauteuil roulant sous l'auvent, les
    // visiteurs, un patient sur le banc ; arceaux et vélos du personnel
    figure(p, -0.48, 0.4, 0xf28a3c, 1.4, false, 0x2a2420, 'idle', 0.03); figure(p, -0.28, 0.42, 0xf28a3c, -1.6, false, 0x8a5a3a, 'idle', 0.03);
    p.box(0.14, 0.012, 0.05, -0.38, 0.1, 0.41, C.white); p.box(0.1, 0.01, 0.04, -0.38, 0.112, 0.41, 0x6aa8ff);
    for (const d of [-0.05, 0.05]) p.box(0.008, 0.055, 0.04, -0.38 + d, 0.045, 0.41, C.metal);
    figure(p, 0.1, -0.02, C.white, 0, false, 0x4a3426, 'idle', 0.02);
    for (const s of [-1, 1]) p.add(new THREE.TorusGeometry(0.03, 0.006, 4, 10).rotateY(Math.PI / 2), 0.1 + s * 0.035, 0.06, 0.07, 0x3c3c40);
    p.box(0.06, 0.012, 0.05, 0.1, 0.075, 0.07, 0x2c4a7a); p.box(0.06, 0.05, 0.008, 0.1, 0.087, 0.045, 0x2c4a7a);
    seated(p, 0.1, 0.087, 0.075, 0, 0x8ab8d8, 0xd8d4cc);
    figure(p, 0.4, 0.28, 0x8a3a6a, 2.6, false, 0x2a2420, 'idle', 0.02); figure(p, -0.02, 0.26, 0x4fa860, -2.9, false, 0xc8a070, 'idle', 0.02);
    seated(p, 0.6, 0.09, 0.05, 0, 0x8ab8d8, 0x8a8f96);
    for (let k = 0; k < 3; k++) bike(p, 0.72 + k * 0.07, 0.3, [0x3c7fd8, 0x4fa860, C.white][k], 0, 0.03);
    // l'hélicoptère du SAMU posé sur l'héliport du toit : cabine rouge et blanche, verrière, poutre de queue, patins, pales
    { const hx = -0.45, hy = 0.89, hz = -0.5;
      p.add(new THREE.SphereGeometry(0.06, 10, 6).scale(1, 0.85, 1.6), hx, hy + 0.07, hz, 0xd84a3e);
      p.add(new THREE.SphereGeometry(0.045, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1.3), hx, hy + 0.08, hz + 0.05, 0x9fc4dc);
      p.box(0.122, 0.02, 0.16, hx, hy + 0.05, hz, C.white);
      p.add(new THREE.CylinderGeometry(0.012, 0.02, 0.2, 6).rotateX(Math.PI / 2), hx, hy + 0.09, hz - 0.17, C.white);
      p.box(0.006, 0.06, 0.04, hx, hy + 0.08, hz - 0.26, 0xd84a3e);
      for (const s of [-1, 1]) { p.box(0.006, 0.006, 0.2, hx + s * 0.05, hy + 0.012, hz, 0x3c3c40); for (const d of [-0.05, 0.05]) p.box(0.006, 0.03, 0.006, hx + s * 0.045, hy + 0.012, hz + d, 0x3c3c40); }
      p.cyl(0.008, 0.008, 0.03, 5, hx, hy + 0.12, hz, 0x3c3c40);
      for (let k = 0; k < 4; k++) p.box(0.34, 0.004, 0.02, hx, hy + 0.15, hz, 0x2a2a2e, k * Math.PI / 4 + 0.3);
      p.box(0.03, 0.03, 0.04, hx + 0.03, hy + 0.06, hz + 0.11, 0xd84a3e); }
    // les fenêtres des chambres qui s'allument une à une sur la façade de la tour, les stores des bandeaux vitrés
    for (let y = 0.2; y < 1.1; y += 0.16) for (const x of [0.56, 0.68, 0.8]) if ((Math.round(y * 50) + Math.round(x * 30)) % 3 === 0) p.box(0.05, 0.05, 0.004, x, y, -0.262, 0xffe8b8, 0, true);
    for (let x = -0.82; x <= 0.42; x += 0.22) p.box(0.08, 0.04, 0.004, x, 0.62, -0.132, 0xe8e4dc);  }
}

/** Écoles (2 × 2) : cercle des anciens, académie à portiques, école du monastère, école communale, université */
function school(p: Parts, age: number) {
  if (age === 0) {
    // grand cercle de rondins autour du feu, pierres levées peintes, totem, auvent de peau de l'ancien (sans disque de terre
    // sous le cercle : le sol battu de `trampled` et du campement suffit)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; log(p, 0.3, 0.04, Math.cos(a) * 0.5, 0, 0.05 + Math.sin(a) * 0.5, -a + Math.PI / 2); }
    campfire(p, 0, 0.05, 1.2);
    for (const [x, z, h, r] of [[-0.48, -0.72, 0.42, 0.08], [0, -0.82, 0.55, -0.04], [0.48, -0.72, 0.38, 0.1]] as [number, number, number, number][]) {
      p.box(0.18, h, 0.08, x, 0, z, C.stone, -x * 0.5, false, r);
      for (const [dx, dy, c] of [[-0.04, 0.7, 0xb4553a], [0.03, 0.5, 0xc98a3c], [0.02, 0.82, 0x6b4a3a]] as [number, number, number][]) p.box(0.04, 0.03, 0.005, x + dx, h * dy, z + 0.045, c, -x * 0.5);
    }
    // totem : têtes peintes empilées, ailes
    for (const [y, c] of [[0, 0xa07050], [0.16, 0xc9853c], [0.32, 0x8a5a44]] as [number, number][]) p.cyl(0.055, 0.06, 0.16, 6, -0.72, y, 0.5, c);
    p.box(0.3, 0.04, 0.04, -0.72, 0.4, 0.5, 0xb4553a); p.cone(0.06, 0.08, 6, -0.72, 0.48, 0.5, 0xd8c060);
    for (const x of [0.5, 0.86]) p.box(0.03, 0.34, 0.03, x, 0, 0.5, C.wood);
    p.add(new THREE.BoxGeometry(0.44, 0.012, 0.3), 0.68, 0.33, 0.42, C.hide, 0, false, 0, -0.25);
    p.box(0.2, 0.015, 0.14, 0.68, 0, 0.4, 0xd9b99b);
    // la leçon : le sol battu du cercle, les enfants et les anciens assis sur les rondins face au feu, l'ancien debout qui
    // raconte en montrant les pierres peintes ; sous l'auvent, l'ancienne qui peint à l'ocre ; pots d'ocre, tambour, os
    trampled(p, 0, 0.05, 0.62, 710, 0);
    for (const i of [0, 2, 3, 5, 6]) {
      const a = (i / 8) * Math.PI * 2 + 0.2, x = Math.cos(a) * 0.5, z = 0.05 + Math.sin(a) * 0.5;
      caveSeated(p, x, z, Math.atan2(-x, 0.05 - z), i, 0.01);
    }
    caveFolk(p, 0.2, -0.32, Math.PI + 0.5, 3, 'cheer');
    caveSeated(p, 0.62, 0.42, -0.4, 4, -0.06);
    for (const [x, z, c] of [[0.76, 0.36, OCHRE], [0.8, 0.42, 0xd8a03a], [0.74, 0.46, 0x3a2a22]] as number[][]) { p.cyl(0.018, 0.014, 0.025, 6, x, 0, z, 0x9c6445); p.cyl(0.015, 0.015, 0.003, 6, x, 0.024, z, c); }
    p.cyl(0.05, 0.045, 0.08, 8, -0.42, 0, -0.38, 0x8a6a4a); p.cyl(0.051, 0.051, 0.006, 8, -0.42, 0.08, -0.38, 0xe0d0b0);
    bonePile(p, 0.74, -0.3, 2.4);
    pallet(p, -0.66, -0.5, 0.6, 0x8a6a4a);
    const busy = [[0, 0.05, 0.62], [-0.48, -0.72, 0.13], [0, -0.82, 0.13], [0.48, -0.72, 0.13], [-0.72, 0.5, 0.1], [0.68, 0.42, 0.26], [-0.42, -0.38, 0.07], [0.74, -0.3, 0.1], [-0.66, -0.5, 0.16]];
    campGround(p, 638, busy, [0, 0.55], 0.84, 0); campGround(p, 639, busy, null, 0.84, 0);
    // fougères et souches au bord du cercle, fagots pour la veillée, cailloux
    workGround(p, 644, busy, { half: 0.84, patches: 6, ferns: 7, stumps: 2, fagots: 2, pebbles: 6 });
  } else if (age === 1) {
    // académie : portiques en U autour d'une cour dallée, colonnes à chapiteaux et toits de tuiles, oliviers, statue,
    // bancs, cadran solaire
    p.box(1.84, 0.05, 1.84, 0, 0, 0, C.stone); p.box(1.74, 0.02, 1.74, 0, 0.05, 0, 0xe6dccb);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) if ((i + k) % 2) p.add(slab(0.17, 0.004, 0.17, F_PY), -0.36 + i * 0.18, 0.072, -0.36 + k * 0.2, 0xd7cab2);
    // portique du fond : mur, colonnade, architrave, toit de tuiles
    p.box(1.6, 0.36, 0.08, 0, 0.07, -0.8, 0xe6dccb);
    for (let i = 0; i < 7; i++) column(p, -0.66 + i * 0.22, -0.5, 0.34, 0.07);
    p.box(1.42, 0.035, 0.07, 0, 0.405, -0.5, 0xeee4d0);
    tiledShed(p, 0, 0.45, -0.66, 1.72, 0.42, 0.12);
    for (const s of [-1, 1]) {
      // portiques des côtés
      p.box(0.08, 0.36, 1.0, s * 0.8, 0.07, -0.2, 0xe6dccb);
      for (let i = 0; i < 4; i++) column(p, s * 0.5, -0.2 + i * 0.2, 0.34, 0.07);
      p.box(0.07, 0.035, 0.7, s * 0.5, 0.405, 0.1, 0xeee4d0);
      tiledShed(p, s * 0.66, 0.45, 0.06, 0.42, 1.04, -s * 0.12, true);
    }
    // cour : oliviers, statue sur son socle, bancs tournés vers elle, cadran solaire
    const olive = (c: THREE.Color) => { if (c.g > c.r * 1.15) c.setRGB(0.5, 0.58, 0.38); };
    for (const x of [-0.26, 0.26]) if (!attach(['tree_round'], 0, 0.3, x, -0.18, x * 4, olive)) { p.cyl(0.03, 0.045, 0.24, 5, x, 0.07, -0.18, C.darkwood); p.sphere(0.15, x, 0.38, -0.18, 0x9ab07a, 0, 0.75); }
    if (!attach(['a_statue'], 0, 0.2, 0, 0.42, Math.PI)) { p.box(0.12, 0.12, 0.12, 0, 0.07, 0.42, C.stone); p.cyl(0.035, 0.045, 0.2, 6, 0, 0.19, 0.42, C.white); p.sphere(0.04, 0, 0.43, 0.42, C.white); }
    // bancs de marbre : siège sur deux pieds
    for (const [x, z, r] of [[-0.3, 0.42, Math.PI / 2], [0.3, 0.42, Math.PI / 2], [0, 0.18, 0]] as number[][]) {
      for (const d of [-0.09, 0.09]) p.box(0.04, 0.05, 0.08, x + Math.cos(r) * d, 0.07, z - Math.sin(r) * d, C.stone, r);
      p.box(0.26, 0.022, 0.09, x, 0.12, z, 0xf2ead8, r);
    }
    p.cyl(0.06, 0.07, 0.1, 6, 0.42, 0.07, 0.68, C.stone); p.cyl(0.08, 0.08, 0.01, 8, 0.42, 0.17, 0.68, C.white); p.add(new THREE.ConeGeometry(0.02, 0.07, 3), 0.42, 0.2, 0.68, C.gold);
    // la mosaïque au milieu de la cour, les élèves sur les bancs et le maître qui marche en parlant, parterre fleuri devant,
    // amphores sous le portique, degrés de l'entrée
    mosaic(p, 0, 0.072, -0.06, 0.34, 0.2, 0, 0x3a5a8a);
    seated(p, -0.3, 0.142, 0.38, Math.PI / 2, 0xf2ead8); seated(p, 0.3, 0.142, 0.46, -Math.PI / 2, 0xc8a0d8); seated(p, 0.05, 0.142, 0.18, 0, 0xe9e2d4, 0x8a5a3a);
    figure(p, -0.1, 0.3, 0xf2ead8, 0.6, false, 0xd8d4cc, 'idle', 0.058);
    parterre(p, -0.42, 0.07, 0.7, 0.34, 0.14, 800);
    amphorae(p, -0.68, 0.07, -0.02, 2);
    steps(p, 0, 0, 0.98, 0.4, 0.05, 2);
    // le dos et les flancs des portiques : petites baies des salles d'étude, cour de service derrière
    dressBack(p, 1, 0, -0.27, 1.68, 1.14, 0.07, 0.43, 60, 2, 1);
  } else if (age === 2) {
    // école du monastère : grande salle de pierre, haut clocher, galerie de cloître, jardin de buis et puits
    sink(0.03);
    p.box(1.24, 0.4, 0.52, -0.22, 0.03, -0.62, C.cream);
    stones(p, -0.22, -0.36, 1.24, 0.03, 0.43, 0, C.cream, 0.18, 21);
    for (const x of [-0.84, 0.4]) { p.box(0.05, 0.4, 0.54, x, 0.03, -0.62, C.stone); quoins(p, x + (x < 0 ? -0.025 : 0.025), -0.35, 0.03, 0.43, x < 0 ? -1 : 1, 1); }
    stones(p, -0.865, -0.62, 0.54, 0.03, 0.43, -Math.PI / 2, C.stone, 0.6, 22);
    roof(p, -0.22, 0.43, -0.62, { w: 1.24, d: 0.52, h: 0.42, color: 0x6b7f8f, wall: C.cream, courses: true });
    // fenêtres hautes à arc brisé au-dessus de la galerie, contreforts entre elles
    windows(p, [-0.62, -0.38, -0.06, 0.18], 0.2, -0.355, 0.06, 0.13);
    dressBack(p, 2, -0.22, -0.62, 1.24, 0.52, 0.03, 0.43, 59, 0, 1);
    for (const x of [-0.62, -0.38, -0.06, 0.18]) p.gable(0.014, 0.045, 0.082, x, 0.341, -0.36, 0xece4d4, Math.PI / 2);
    for (const x of [-0.74, -0.5, -0.22, 0.06, 0.3]) p.box(0.04, 0.28, 0.045, x, 0.03, -0.338, C.stone);
    // clocher : pierres appareillées, chaînes d'angle, cordons, abat-sons, croix
    p.box(0.26, 1.1, 0.26, 0.66, 0.03, -0.66, C.stone);
    stones(p, 0.66, -0.53, 0.26, 0.03, 1.13, 0, C.stone, 0.5, 23);
    stones(p, 0.79, -0.66, 0.26, 0.03, 1.13, Math.PI / 2, C.stone, 0.5, 24);
    for (const x of [0.53, 0.79]) quoins(p, x, -0.53, 0.03, 1.13, x > 0.66 ? 1 : -1, 1);
    for (const y of [0.45, 0.76]) p.box(0.29, 0.025, 0.29, 0.66, y, -0.66, C.darkstone);
    for (const [dx, dz, w, d] of [[0, 0.135, 0.1, 0.02], [0.135, 0, 0.02, 0.1]]) {
      p.box(w, 0.14, d, 0.66 + dx, 0.82, -0.66 + dz, 0x3c3530);
      for (const y of [0.85, 0.89, 0.93]) p.box(w * 0.9 + 0.004, 0.008, d * 0.9 + 0.004, 0.66 + dx * 1.04, y, -0.66 + dz * 1.04, C.darkwood);
    }
    p.pyramid(0.34, 0.42, 0.34, 0.66, 1.13, -0.66, 0x6b7f8f); p.sphere(0.035, 0.66, 0.86, -0.58, C.gold, 0, 1.2);
    p.box(0.012, 0.1, 0.012, 0.66, 1.53, -0.66, C.gold); p.box(0.055, 0.012, 0.012, 0.66, 1.59, -0.66, C.gold);
    p.box(0.1, 0.18, 0.02, 0.66, 0.03, -0.525, C.door); p.gable(0.016, 0.05, 0.12, 0.66, 0.21, -0.522, C.darkstone, Math.PI / 2);
    // galerie de cloître : colonnettes à chapiteau, arcades, cordon de pierre, appentis d'ardoises
    for (let i = 0; i < 6; i++) {
      const x = -0.8 + i * 0.22;
      p.box(0.05, 0.02, 0.05, x, 0.03, -0.2, C.darkstone);
      p.cyl(0.02, 0.023, 0.13, 6, x, 0.05, -0.2, C.stone);
      p.box(0.05, 0.02, 0.05, x, 0.17, -0.2, C.stone);
      if (i < 5) p.add(new THREE.TorusGeometry(0.11, 0.014, 4, 9, Math.PI), x + 0.11, 0.19, -0.2, C.stone);
    }
    p.box(1.2, 0.03, 0.05, -0.25, 0.29, -0.2, C.stone);
    p.add(new THREE.BoxGeometry(1.24, 0.025, 0.27), -0.25, 0.335, -0.27, 0x6b7f8f, 0, false, 0, 0.2);
    for (let j = 0; j < 6; j++) {
      const l = -0.11 + j * 0.044;
      p.add(new THREE.BoxGeometry(1.24, 0.007, 0.04).translate(0, 0.016, l), -0.25, 0.335, -0.27, dark(0x6b7f8f, j % 2 ? 0.88 : 1.04), 0, false, 0, 0.2);
    }
    // jardin : quatre parterres bordés de buis, simples et fleurs, if taillé au milieu, allées de gravier, puits couvert
    p.box(0.08, 0.006, 0.76, -0.1, 0.03, 0.41, 0xe9dfca); p.box(1.0, 0.006, 0.08, -0.1, 0.03, 0.41, 0xe9dfca);
    for (const [x, z, fc] of [[-0.42, 0.2, C.lav], [0.22, 0.2, C.pink], [-0.42, 0.62, C.butter], [0.22, 0.62, C.lav]] as [number, number, number][]) {
      for (const [hx, hz, hw, hd] of [[x, z - 0.12, 0.4, 0.04], [x, z + 0.12, 0.4, 0.04], [x - 0.18, z, 0.04, 0.2], [x + 0.18, z, 0.04, 0.2]]) hedge(p, hx, hz, hw, hd, 0.05);
      p.box(0.32, 0.03, 0.2, x, 0.03, z, dark(C.dirt, 0.72));
      for (const dz of [-0.05, 0.05]) for (const d of [-0.11, -0.06, 0.06, 0.11]) p.sphere(0.026, x + d, 0.075, z + dz, Math.abs(d) > 0.08 ? fc : 0x8fbf6a, 0, 0.8);
      p.cone(0.035, 0.12, 6, x, 0.05, z, dark(C.darkgreen, 0.85));
    }
    p.cyl(0.08, 0.09, 0.1, 8, -0.1, 0.03, 0.41, C.stone); waterPool(p, -0.1, 0.122 + 0.012, 0.41, 0.06, 8);
    p.add(new THREE.TorusGeometry(0.075, 0.014, 4, 10).rotateX(Math.PI / 2), -0.1, 0.13, 0.41, C.darkstone);
    for (const x of [-0.17, -0.03]) p.box(0.02, 0.2, 0.02, x, 0.12, 0.41, C.wood);
    p.box(0.16, 0.012, 0.012, -0.1, 0.3, 0.41, C.wood);
    p.gable(0.2, 0.07, 0.18, -0.1, 0.31, 0.41, 0x6b7f8f);
    p.box(0.02, 0.13, 0.02, 0.66, 0.03, 0.3, C.darkwood); p.add(new THREE.BoxGeometry(0.1, 0.012, 0.08), 0.66, 0.17, 0.3, 0x9a3a32, 0, false, 0, -0.4);
    tree(p, 0.68, 0.7, 1.1);
    // le sol : pelouse du jardin sous les parterres, cour pavée devant le clocher, herbe et fleurs le long des bords
    p.box(1.08, 0.004, 0.86, -0.1, 0.03, 0.41, 0x9cc888);
    cobbles(p, 0.46, -0.5, 0.88, 0.9, 0xcfc3aa, 0.03, 41);
    verge(p, 40, 42, 0.034, (x, z) => x < 0.44 || z < -0.5);
    // ruches de paille et banc du frère apiculteur, moines au travail et à la lecture
    for (const z of [0.12, 0.28]) skep(p, -0.8, 0.03, z, 0.05);
    p.box(0.06, 0.03, 0.2, -0.72, 0.06, -0.02, C.wood);
    figure(p, -0.68, 0.38, 0x6a4a34, Math.PI / 2); figure(p, 0.56, 0.42, 0x6a4a34, Math.PI); figure(p, -0.38, -0.1, 0x5a4030, 0.4);
    p.box(0.008, 0.008, 0.16, -0.62, 0.12, 0.42, C.wood, 0.5);
  } else if (age === 3) {
    // école communale : bâtiment de brique à clocheton et horloge, préau, cour fermée, marelle, mât au drapeau, platanes
    sink(0.025);
    p.box(1.3, 0.48, 0.5, -0.24, 0.025, -0.64, 0xc98a72); p.box(1.32, 0.03, 0.52, -0.24, 0.26, -0.64, C.cream);
    roof(p, -0.24, 0.505, -0.64, { w: 1.3, d: 0.5, h: 0.24, color: C.slate, wall: 0xc98a72, courses: true });
    // briques, chaînes d'angle et cordon de pierre, linteaux, cheminées qui fument
    stones(p, -0.24, -0.389, 1.3, 0.025, 0.505, 0, dark(0xc98a72, 0.86), 0.3, 340);
    stones(p, -0.89, -0.64, 0.5, 0.025, 0.505, -Math.PI / 2, dark(0xc98a72, 0.86), 0.3, 341);
    for (const x of [-0.89, 0.41]) quoins(p, x, -0.39, 0.025, 0.505, x < 0 ? -1 : 1, 1);
    dressBack(p, 3, -0.24, -0.64, 1.3, 0.5, 0.025, 0.505, 69, 2, 1);
    for (const y of [0.08, 0.32]) for (const x of [-0.78, -0.62, -0.46, -0.02, 0.14, 0.3]) p.box(0.1, 0.018, 0.024, x, y + 0.135, -0.385, C.cream);
    for (const x of [-0.7, 0.22]) { p.box(0.07, 0.24, 0.07, x, 0.62, -0.72, 0xa85e50); p.box(0.085, 0.025, 0.085, x, 0.86, -0.72, C.cream); smoke(x, 0.9, -0.72, 0); }
    p.box(0.3, 0.6, 0.08, -0.24, 0.025, -0.37, 0xc98a72); p.gable(0.32, 0.14, 0.1, -0.24, 0.625, -0.37, C.slate);
    p.box(0.24, 0.05, 0.012, -0.24, 0.27, -0.325, C.cream); for (let k = 0; k < 5; k++) p.box(0.026, 0.028, 0.006, -0.31 + k * 0.035, 0.282, -0.318, 0x3c3530);
    p.cyl(0.055, 0.055, 0.012, 12, -0.24, 0.5, -0.325, C.white); p.box(0.005, 0.04, 0.004, -0.24, 0.515, -0.318, C.darkwood); p.box(0.03, 0.005, 0.004, -0.228, 0.5, -0.318, C.darkwood);
    p.box(0.12, 0.13, 0.12, -0.24, 0.72, -0.64, C.white); p.pyramid(0.16, 0.14, 0.16, -0.24, 0.85, -0.64, C.roofdark);
    p.box(0.12, 0.2, 0.02, -0.24, 0.025, -0.325, C.door);
    for (const y of [0.08, 0.32]) windows(p, [-0.78, -0.62, -0.46, -0.02, 0.14, 0.3], y, -0.385, 0.08, 0.12);
    // préau
    for (const [x, z] of [[0.5, -0.5], [0.86, -0.5], [0.5, 0.0], [0.86, 0.0]]) p.box(0.03, 0.3, 0.03, x, 0.025, z, C.darkwood);
    p.add(new THREE.BoxGeometry(0.48, 0.025, 0.66), 0.68, 0.34, -0.25, C.slate, 0, false, -0.1);
    for (let k = 0; k < 9; k++) p.add(new THREE.BoxGeometry(0.48, 0.007, 0.02).translate(0, 0.016, -0.3 + k * 0.075), 0.68, 0.34, -0.25, dark(C.slate, k % 2 ? 0.86 : 1.04), 0, false, -0.1);
    p.box(0.3, 0.05, 0.07, 0.68, 0.025, -0.25, C.wood);
    for (const z of [-0.45, -0.05]) { p.box(0.22, 0.02, 0.06, 0.68, 0.07, z, C.wood); for (const d of [-0.09, 0.09]) p.box(0.02, 0.05, 0.05, 0.68 + d, 0.025, z, 0x3c4a44); }
    for (const s of [-1, 1]) { p.cyl(0.007, 0.009, 0.3, 5, s * 0.16, 0.025, 0.86, 0x3c4a44); p.box(0.04, 0.045, 0.04, s * 0.16, 0.32, 0.86, 0xffe2a0, 0, true); }
    // cour : marelle, grille, mât, arbres
    for (let i = 0; i < 4; i++) p.box(0.07, 0.003, 0.07, -0.2, 0.027, 0.0 + i * 0.09, C.white);
    p.cyl(0.008, 0.008, 0.7, 5, -0.82, 0.025, 0.25, C.metal); p.box(0.14, 0.08, 0.005, -0.75, 0.62, 0.25, TEAM_FLAG);
    for (let x = -0.9; x <= 0.9; x += 0.08) if (Math.abs(x - 0.0) > 0.12) p.box(0.012, 0.1, 0.012, x, 0.025, 0.9, C.white);
    for (const s of [-1, 1]) p.box(0.78, 0.012, 0.012, s * 0.51, 0.1, 0.9, C.white);
    for (const [x, z] of [[0.5, 0.5], [0.3, 0.75], [-0.6, 0.65]]) tree(p, x, z, 1.15, 0x8fbf72);
    // la cour sablée, la fontaine à boire et son bassin, les cartables jetés au pied du préau, la bicyclette de l'instituteur
    p.box(1.76, 0.002, 1.12, 0, 0.025, 0.31, 0xd8ccae);
    p.cyl(0.05, 0.06, 0.07, 8, 0.12, 0.025, -0.22, C.stone); waterPool(p, 0.12, 0.095 + 0.004, -0.22, 0.04, 8, false);
    p.cyl(0.012, 0.014, 0.14, 6, 0.12, 0.095, -0.26, 0x3f6a4a); p.box(0.01, 0.01, 0.03, 0.12, 0.21, -0.245, 0x3f6a4a);
    for (const [x, z, c, r] of [[0.46, 0.06, 0x6a4a2a, 0.3], [0.52, 0.08, 0x3a4a6a, -0.4], [0.49, 0.12, 0x8a3a2a, 1.2]] as number[][]) p.box(0.04, 0.03, 0.015, x, 0.027, z, c, r);
    bike(p, 0.0, 0.84, 0x1e1e22, Math.PI / 2, 0.025);
    // l'instituteur en blouse noire qui sonne la cloche sur le perron, les élèves qui jouent : la ronde, la corde à sauter, la
    // marelle, les deux qui se poursuivent, et sous le préau deux qui bavardent
    figure(p, -0.1, -0.3, 0x1e1e24, 0.3, false, 0x8a8a8a);
    p.cone(0.012, 0.02, 6, -0.07, 0.14, -0.28, C.gold);
    const kid = (x: number, z: number, c: number, r: number, pose: Pose = 'idle', hair = 0x4a3426) => lifeSize(p, x, 0.025, z, () => figure(p, x, z, c, r, false, hair, pose, 0.013), 0.72);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; kid(-0.45 + Math.cos(a) * 0.09, 0.3 + Math.sin(a) * 0.09, [0x3a5a9a, 0xd84a3e, 0x6a8a4a, 0xf2c23a, 0x8a5a8a][k], -a - Math.PI / 2, 'cheer', k % 2 ? 0xc8a070 : 0x4a3426); }
    kid(0.12, 0.42, 0x3a5a9a, 0); kid(0.32, 0.42, 0xd84a3e, Math.PI); kid(0.22, 0.42, 0xf2c23a, Math.PI / 2, 'run', 0xc8a070);
    p.add(new THREE.TorusGeometry(0.1, 0.003, 3, 10, Math.PI).rotateZ(Math.PI), 0.22, 0.12, 0.42, 0xe8dcc0);
    kid(-0.2, 0.36, 0x6a8a4a, Math.PI, 'run');
    kid(-0.05, 0.6, 0x8a5a3a, -0.6, 'run', 0xc8a070); kid(0.06, 0.66, 0x3a6a8a, -0.8, 'run');
    for (const [x, z, r] of [[0.62, -0.3, Math.PI / 2], [0.74, -0.32, -Math.PI / 2]] as number[][]) kid(x, z, [0xd8a03a, 0x4a6aa8][x > 0.7 ? 1 : 0], r);
  } else {
    // université : grand portique à colonnes cannelées sur un perron, fronton sculpté et ses statues, bannières des
    // expositions, coupole de la bibliothèque sur un tambour à colonnade, ailes à pilastres et toits de cuivre, parvis avec
    // bassin à jets, allée bordée de sculptures, de bancs et de réverbères, pelouses, haies et massifs
    const stone = 0xf2eee6, trim = 0xe0dad0, copper = 0x6fa898, glassC = 0x9fd0e4;
    sink(0.04);
    // corps central : soubassement, murs, corniche, frise
    p.box(1.04, 0.06, 0.54, 0, 0.04, -0.62, trim);
    p.box(1.0, 0.5, 0.5, 0, 0.1, -0.62, stone);
    p.box(1.04, 0.035, 0.54, 0, 0.58, -0.62, trim);
    dressBack(p, 3, 0, -0.62, 1.0, 0.5, 0.1, 0.58, 77, 0, 1);
    // perron et colonnade : bases, fûts cannelés, chapiteaux, architrave, frise à triglyphes, fronton sculpté
    for (let k = 0; k < 4; k++) p.box(0.9 - k * 0.04, 0.016, 0.1, 0, 0.04 + k * 0.016, -0.18 - k * 0.035, trim);
    for (let i = 0; i < 6; i++) {
      const x = -0.3 + i * 0.12;
      p.box(0.07, 0.02, 0.07, x, 0.1, -0.3, trim);
      p.cyl(0.03, 0.034, 0.42, 10, x, 0.12, -0.3, stone);
      for (let f = 0; f < 4; f++) p.box(0.006, 0.4, 0.004, x + Math.cos(f * 1.57 + 0.4) * 0.031, 0.13, -0.3 + Math.sin(f * 1.57 + 0.4) * 0.031, trim);
      p.box(0.075, 0.025, 0.075, x, 0.54, -0.3, trim);
    }
    p.box(0.8, 0.05, 0.16, 0, 0.565, -0.3, stone);
    for (let i = 0; i < 9; i++) p.box(0.022, 0.034, 0.006, -0.36 + i * 0.09, 0.573, -0.218, i % 2 ? trim : 0xd2cabe);
    p.gable(0.18, 0.16, 0.84, 0, 0.615, -0.3, trim, Math.PI / 2);
    p.gable(0.012, 0.11, 0.7, 0, 0.625, -0.205, 0xd8d0c4, Math.PI / 2);
    for (const [x, h] of [[-0.2, 0.04], [-0.1, 0.06], [0, 0.08], [0.1, 0.06], [0.2, 0.04]] as [number, number][]) p.box(0.04, h, 0.012, x, 0.63, -0.2, 0xc8c0b4);
    for (const sx of [-1, 1]) { p.box(0.04, 0.012, 0.04, sx * 0.41, 0.615, -0.3, trim); p.box(0.025, 0.07, 0.025, sx * 0.41, 0.627, -0.3, 0xb8b4ac); p.sphere(0.014, sx * 0.41, 0.705, -0.3, 0xb8b4ac); }
    p.box(0.03, 0.03, 0.03, 0, 0.775, -0.3, trim); p.box(0.02, 0.07, 0.02, 0, 0.805, -0.3, 0xb8b4ac);
    // portes et fenêtres derrière la colonnade, bannières des expositions
    p.box(0.14, 0.24, 0.02, 0, 0.1, -0.365, C.door); p.gable(0.02, 0.04, 0.16, 0, 0.34, -0.365, trim, Math.PI / 2);
    for (const x of [-0.3, -0.18, 0.18, 0.3]) { p.box(0.07, 0.16, 0.012, x, 0.16, -0.367, glassC, 0, true); p.box(0.08, 0.012, 0.016, x, 0.33, -0.367, trim); }
    for (const [x, c] of [[-0.24, 0xc8382e], [0.24, 0x3c5aa8], [-0.12, 0xe8a83c], [0.12, 0x4f8a5a]] as [number, number][]) {
      p.box(0.06, 0.24, 0.006, x, 0.26, -0.25, c); p.box(0.04, 0.03, 0.007, x, 0.4, -0.25, C.white); p.box(0.05, 0.004, 0.007, x, 0.31, -0.25, C.white);
      p.box(0.07, 0.008, 0.008, x, 0.5, -0.25, 0x8a8f96);
    }
    p.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 14).rotateX(Math.PI / 2), 0, 0.68, -0.205, C.white);
    p.box(0.004, 0.03, 0.004, 0, 0.685, -0.198, 0x2a2a2a); p.box(0.022, 0.004, 0.004, 0.008, 0.68, -0.198, 0x2a2a2a);
    // coupole : tambour à colonnade, dôme de cuivre à côtes, lanternon et sa flèche dorée
    p.cyl(0.24, 0.24, 0.05, 16, 0, 0.615, -0.66, trim);
    p.cyl(0.2, 0.2, 0.16, 16, 0, 0.665, -0.66, stone);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.cyl(0.014, 0.014, 0.15, 6, Math.cos(a) * 0.225, 0.665, -0.66 + Math.sin(a) * 0.225, stone); }
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; p.box(0.03, 0.08, 0.012, Math.cos(a) * 0.202, 0.69, -0.66 + Math.sin(a) * 0.202, glassC, -a + Math.PI / 2, true); }
    p.cyl(0.245, 0.245, 0.03, 16, 0, 0.815, -0.66, trim);
    p.sphere(0.215, 0, 0.84, -0.66, copper, 1, 0.75);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.add(new THREE.TorusGeometry(0.217, 0.006, 3, 10, Math.PI / 2).rotateZ(Math.PI / 2).rotateY(a), 0, 0.84, -0.66, 0xe4e2dc); }
    p.cyl(0.045, 0.045, 0.07, 8, 0, 1.0, -0.66, stone); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.box(0.01, 0.05, 0.004, Math.cos(a) * 0.046, 1.01, -0.66 + Math.sin(a) * 0.046, glassC, -a + Math.PI / 2, true); }
    p.sphere(0.05, 0, 1.07, -0.66, copper, 1, 0.7); p.cone(0.02, 0.1, 5, 0, 1.1, -0.66, C.gold);
    // ailes : soubassement, pilastres, fenêtres encadrées sur deux niveaux, corniche, toit de cuivre en croupe, verrière
    for (const sx of [-1, 1]) {
      const x0 = sx * 0.72;
      p.box(0.4, 0.05, 0.78, x0, 0.04, -0.48, trim);
      p.box(0.38, 0.42, 0.76, x0, 0.09, -0.48, 0xf0ece4);
      p.box(0.4, 0.03, 0.78, x0, 0.5, -0.48, trim);
      p.pyramid(0.4, 0.12, 0.78, x0, 0.53, -0.48, copper, 0);
      p.box(0.16, 0.012, 0.4, x0, 0.6, -0.48, glassC, 0, true);
      for (const x of [x0 - 0.17, x0 - 0.06, x0 + 0.06, x0 + 0.17]) p.box(0.022, 0.4, 0.014, x, 0.09, -0.095, trim);
      for (const y of [0.13, 0.31]) for (const x of [x0 - 0.115, x0, x0 + 0.115]) {
        p.box(0.07, 0.11, 0.012, x, y, -0.097, glassC, 0, true);
        p.box(0.085, 0.014, 0.018, x, y + 0.11, -0.097, trim); p.box(0.08, 0.01, 0.022, x, y - 0.01, -0.097, trim);
      }
      for (const y of [0.13, 0.31]) for (const z of [-0.75, -0.6, -0.45, -0.3, -0.18]) p.box(0.012, 0.11, 0.07, sx * 0.906, y, z, glassC, 0, true);
      for (let k = 0; k < 9; k++) p.box(0.014, 0.04, 0.014, x0 - 0.17 + k * 0.0425, 0.53, -0.1, C.white);
      p.box(0.38, 0.012, 0.02, x0, 0.57, -0.1, C.white);
      p.box(0.1, 0.2, 0.014, x0, 0.09, -0.098, C.door); p.gable(0.016, 0.04, 0.12, x0, 0.29, -0.098, trim, Math.PI / 2);
    }
    // parvis : pelouses, allée dallée, bassin à jets, sculptures sur socles, bancs, réverbères, haies, massifs, drapeaux, vélos
    for (const sx of [-1, 1]) p.box(0.58, 0.012, 0.74, sx * 0.4, 0.04, 0.5, C.green);
    p.box(0.22, 0.014, 0.8, 0, 0.043, 0.48, 0xd8d0c0);
    for (let k = 0; k < 8; k++) p.box(0.22, 0.003, 0.006, 0, 0.057, 0.12 + k * 0.1, 0xc8c0b0);
    p.cyl(0.13, 0.14, 0.05, 12, 0, 0.04, 0.5, trim); waterPool(p, 0, 0.085 + 0.006, 0.5, 0.115, 12);
    p.cyl(0.02, 0.03, 0.1, 8, 0, 0.08, 0.5, trim); p.water(fallWater(new THREE.CylinderGeometry(0.005, 0.008, 0.08, 5).translate(0, 0.08 / 2, 0), 0, 0.08), 0, 0.18, 0.5, 0xcdeef7); p.water(fallWater(new THREE.IcosahedronGeometry(0.018, 1), 0.02, -0.02), 0, 0.27, 0.5, 0xe4f6ff);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.water(fallWater(new THREE.CylinderGeometry(0.003, 0.006, 0.09, 4).translate(0, 0.045, 0), 0, 0.09).rotateZ(0.6).rotateY(-a), Math.cos(a) * 0.11, 0.09, 0.5 + Math.sin(a) * 0.11, 0xcdeef7); }
    for (const [x, z, kind] of [[-0.16, 0.22, 0], [0.16, 0.22, 1], [-0.16, 0.8, 1], [0.16, 0.8, 0]] as [number, number, number][]) {
      p.box(0.06, 0.08, 0.06, x, 0.04, z, trim);
      if (kind) { p.sphere(0.03, x, 0.15, z, 0xb8b4ac, 1, 1.2); p.box(0.02, 0.03, 0.02, x, 0.12, z, 0xb8b4ac); }
      else { p.add(new THREE.TorusKnotGeometry(0.022, 0.007, 24, 4), x, 0.16, z, 0x9aa3ad); }
    }
    for (const z of [0.35, 0.65]) for (const sx of [-1, 1]) { p.box(0.05, 0.014, 0.12, sx * 0.15, 0.06, z, C.wood); for (const d of [-0.04, 0.04]) p.box(0.04, 0.02, 0.012, sx * 0.15, 0.044, z + d, 0x5d6878); }
    for (const z of [0.15, 0.5, 0.85]) for (const sx of [-1, 1]) { p.cyl(0.006, 0.008, 0.24, 5, sx * 0.125, 0.04, z, 0x3c4a44); p.box(0.03, 0.035, 0.03, sx * 0.125, 0.28, z, 0xffe2a0, 0, true); }
    for (const sx of [-1, 1]) {
      hedge(p, sx * 0.62, 0.86, 0.6, 0.05, 0.06, 0.04); hedge(p, sx * 0.9, 0.5, 0.05, 0.7, 0.06, 0.04);
      for (let k = 0; k < 6; k++) p.sphere(0.028, sx * 0.3, 0.06, 0.18 + k * 0.12, [C.pink, C.butter, 0xd84a3e, C.lav, C.white, 0xe8a83c][k], 0, 0.8);
      for (const [x, z] of [[0.5, 0.32], [0.5, 0.68], [0.75, 0.5]]) tree(p, sx * x, z, x > 0.6 ? 0.9 : 1.05);
    }
    for (const x of [-0.06, 0.06]) { p.cyl(0.005, 0.005, 0.55, 4, x, 0.04, 0.9, 0xd8dde2); p.box(0.07, 0.045, 0.004, x + 0.035, 0.53, 0.9, TEAM_FLAG); }
    for (let k = 0; k < 4; k++) { const x = 0.62 + k * 0.07; for (const d of [-0.03, 0.03]) p.add(new THREE.TorusGeometry(0.025, 0.005, 4, 10).rotateY(Math.PI / 2), x, 0.07, 0.06 + d, 0x3c3c40); p.box(0.005, 0.005, 0.06, x, 0.08, 0.06, [0xd8553c, 0x3c7fd8, 0x4fa860, 0xe8c66a][k]); }
  }
}

/** Le poste des vigiles de l'Antiquité (2 × 2) ; les autres âges des pompiers sont dans `fire.ts` */
function firehouse(p: Parts) {
  // poste des vigiles : tour de guet de pierre au toit de tuiles, caserne tuilée, grande citerne, amphores d'eau,
  // râtelier de seaux, échelle, tonneaux
  sink(0.025);
  for (let i = 0; i < 9; i++) p.box(0.2, 0.004, 0.2, -0.7 + (i % 3) * 0.24, 0.025, 0.1 + Math.floor(i / 3) * 0.24, (i % 2) ? 0xd0c2a6 : 0xcabd9f);
  if (!attach(['a_tower'], 0, 0.66, -0.5, -0.46, Math.PI)) {
    p.cyl(0.24, 0.27, 0.92, 9, -0.5, 0.025, -0.46, C.stone);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; p.box(0.08, 0.08, 0.06, -0.5 + Math.cos(a) * 0.24, 0.94, -0.46 + Math.sin(a) * 0.24, C.stone, -a); }
    p.cone(0.3, 0.26, 9, -0.5, 1.0, -0.46, C.terracotta);
  }
  // échelle appuyée à la tour
  for (const x of [-0.07, 0.07]) p.box(0.016, 0.62, 0.016, -0.18 + x, 0.025, -0.2, C.wood, 0, false, 0);
  for (let k = 0; k < 7; k++) p.box(0.15, 0.012, 0.012, -0.18, 0.08 + k * 0.08, -0.2, C.wood);
  // caserne
  p.box(0.74, 0.32, 0.4, 0.42, 0.025, -0.58, C.cream);
  p.box(0.76, 0.04, 0.42, 0.42, 0.025, -0.58, 0xd9cdb8);
  roof(p, 0.42, 0.345, -0.58, { w: 0.74, d: 0.4, h: 0.2, color: C.terracotta, wall: C.cream, tiles: true });
  p.box(0.1, 0.17, 0.02, 0.42, 0.025, -0.375, C.door); windows(p, [0.2, 0.64], 0.15, -0.375, 0.07, 0.08);
  dressBack(p, 1, 0.42, -0.58, 0.74, 0.4, 0.025, 0.345, 57, 1, 1);
  // citerne : margelle épaisse, eau, bec de bronze
  p.cyl(0.3, 0.32, 0.16, 14, 0.4, 0.025, 0.32, C.stone);
  p.add(new THREE.TorusGeometry(0.29, 0.03, 4, 18).rotateX(Math.PI / 2), 0.4, 0.19, 0.32, 0xe6dccb);
  waterPool(p, 0.4, 0.184 + 0.012, 0.32, 0.27, 14);
  p.box(0.04, 0.04, 0.12, 0.4, 0.14, 0.66, 0xb08a4a);
  // amphores d'eau
  for (const [x, z, r] of [[-0.72, 0.22, 0], [-0.6, 0.34, 1], [-0.76, 0.44, 2], [-0.62, 0.56, 3]] as number[][])
    if (!attach(['a_amphora'], 0, 0.08, x, z, r)) { p.cyl(0.055, 0.035, 0.16, 8, x, 0.025, z, C.terracotta); waterPool(p, x, 0.185 + 0.005, z, 0.03, 8, false); }
  // râtelier de seaux
  p.box(0.42, 0.02, 0.03, -0.12, 0.28, 0.7, C.wood); for (const x of [-0.32, 0.08]) p.box(0.02, 0.28, 0.02, x, 0.025, 0.7, C.wood);
  for (let i = 0; i < 4; i++) if (!attach(['p_bucket'], 0, 0.07, -0.26 + i * 0.09, 0.71)) p.cyl(0.028, 0.022, 0.06, 6, -0.26 + i * 0.09, 0.2, 0.72, 0x9a6a44);
  for (const [x, z] of [[0.86, -0.2], [0.78, -0.12]]) attach(['f_barrel'], 0, 0.1, x, z);
}

/** Pièce qui tourne du modèle en cours (roues d'un chevalement, coupole, abeilles) : ses pièces, posées autour de son moyeu */
interface Spin { p: Parts; pivot: [number, number, number]; axis: [number, number, number]; speed: number }
/** Faisceau du phare en cours (voir `Model.beam`) */
let beamOut: { pivot: [number, number, number]; color: number; speed: number } | null = null;
let spinOut: Spin | null = null;
function spinner(pivot: [number, number, number], axis: [number, number, number], speed: number) {
  spinOut = { p: new Parts(), pivot, axis, speed };
  return spinOut.p;
}
/** Tête du modèle en cours qui se tourne face au vent autour de l'axe vertical (x, z), le rotor `face` (cap) en avant */
let vaneOut: { p: Parts; pivot: [number, number]; face: number } | null = null;
function vane(x: number, z: number, face: number) {
  vaneOut = { p: new Parts(), pivot: [x, z], face };
  return vaneOut.p;
}

/** Abeilles qui tournent autour des ruches, centrées en (x, y, z) */
function bees(x: number, y: number, z: number, n = 12) {
  const b = spinner([x, y, z], [0, 1, 0], 1.3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39, r = 0.1 + (i % 4) * 0.06, h = Math.sin(i * 1.7) * 0.07;
    b.sphere(0.013, Math.cos(a) * r, h, Math.sin(a) * r, 0xf0c040);
    b.box(0.006, 0.014, 0.014, Math.cos(a) * r, h - 0.007, Math.sin(a) * r, 0x3c3028);
  }
}

/** Clôture de paddock : piquets et lisses entre deux points */
function rails(p: Parts, x0: number, z0: number, x1: number, z1: number, color: number, n = 2) {
  const len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), k = Math.max(1, Math.round(len / 0.22));
  for (let i = 0; i <= k; i++) p.box(0.026, 0.16, 0.026, x0 + ((x1 - x0) * i) / k, 0, z0 + ((z1 - z0) * i) / k, color);
  for (let j = 0; j < n; j++) p.box(len, 0.018, 0.014, (x0 + x1) / 2, 0.06 + j * (0.08 / Math.max(1, n - 1)), (z0 + z1) / 2, color, ry);
}

/**
 * Écurie (2 × 2) : la longue bâtisse des stalles au fond, et devant le paddock où vivent les chevaux ramenés (voir PenView) :
 * auge, râtelier, selle sur la lisse, obstacles au centre équestre
 */
function stable(p: Parts, age: number) {
  const R = 0.88, grass = 0x8cbf6c, sand = age >= 4 ? 0xe8d6ad : dark(C.dirt, 0.96);
  sink(0.012);
  p.box(1.7, 0.006, 1.1, 0, 0.012, 0.32, sand);
  for (let i = 0; i < 10; i++) {
    const r = 0.04 + hash2(i, 1, 71) * 0.06;
    p.cyl(r, r + 0.01, 0.003, 7, -0.72 + hash2(i, 2, 71) * 1.44, 0.018, -0.12 + hash2(i, 3, 71) * 0.86, dark(sand, 0.88 + hash2(i, 4, 71) * 0.16));
  }
  for (let i = 0; i < 22; i++) p.cone(0.016, 0.06, 4, -0.86 + i * 0.082, 0.012, -0.86 + (i % 3) * 0.02, dark(grass, 0.78));
  // paddock : lisses de bois, blanches au haras ; portail entrouvert
  const post = age >= 3 ? C.white : C.wood, nr = age === 1 ? 2 : 3;
  rails(p, -R, -0.26, -R, R, post, nr); rails(p, R, -0.26, R, R, post, nr);
  rails(p, -R, R, -0.24, R, post, nr); rails(p, 0.24, R, R, R, post, nr);
  for (const s of [-1, 1]) p.box(0.04, 0.24, 0.04, s * 0.24, 0, R, age >= 3 ? C.white : C.darkwood);
  // le battant, ouvert vers l'intérieur autour de son gond
  const ga = 1.2, gl = 0.44, gc = Math.cos(ga), gs = Math.sin(ga);
  for (const y of [0.06, 0.14]) p.box(gl, 0.018, 0.014, 0.24 - (gl / 2) * gc, y, R - (gl / 2) * gs, post, -ga);
  for (const t of [0.02, gl - 0.02]) p.box(0.02, 0.12, 0.02, 0.24 - t * gc, 0.04, R - t * gs, post);
  p.add(new THREE.BoxGeometry(Math.hypot(gl, 0.08) * 0.95, 0.014, 0.012), 0.24 - (gl / 2) * gc, 0.1, R - (gl / 2) * gs, post, -ga, false, 0.18);
  // la bâtisse : soubassement, murs selon l'âge, portes de stalles, toit
  const H = [0, 0.34, 0.42, 0.4, 0.38][age], bz = -0.56, W = 1.5, D = 0.5, zf = bz + D / 2;
  const wall = age === 1 ? C.wood : age === 2 ? C.cream : age === 3 ? C.brick : 0xc9a27a;
  const roofC = age === 1 ? C.thatch : age === 2 ? 0x8a5a44 : age === 3 ? C.slate : 0x5d6878;
  p.box(W + 0.04, 0.05, D + 0.04, 0, 0, bz, age >= 3 ? C.darkstone : C.stone);
  p.box(W, H - 0.05, D, 0, 0.05, bz, wall);
  if (age === 1 || age === 4) {
    // planches à couvre-joints
    for (let u = -W / 2 + 0.03; u < W / 2; u += 0.05) for (const s of [-1, 1]) p.box(0.012, H - 0.05, 0.008, u, 0.05, bz + s * (D / 2 + 0.003), dark(wall, 0.84));
  } else if (age === 2) {
    stones(p, 0, zf, W, 0.05, 0.27, 0, C.stone, 0.75, 81);
    p.box(W + 0.02, 0.02, D + 0.02, 0, 0.26, bz, C.darkwood);
    timbers(p, 0, zf + 0.002, W, 0.27, H, 0, 10, (i) => i % 3 !== 1);
    for (const s of [-1, 1]) timbers(p, s * (W / 2 + 0.002), bz, D, 0.27, H, s * Math.PI / 2, 3);
  } else {
    stones(p, 0, zf, W, 0.05, H, 0, dark(C.brick, 0.9), 0.4, 82);
    for (const s of [-1, 1]) quoins(p, s * W / 2, zf, 0.05, H, s, 1);
    p.box(W + 0.03, 0.025, D + 0.03, 0, H - 0.03, bz, C.white);
  }
  roof(p, 0, H, bz, { w: W, d: D, h: 0.26, color: roofC, wall, len: W + 0.12, ov: 0.08, courses: true });
  dressBack(p, age, 0, bz, W, D, 0.05, H, 66, 2, 1);
  const door = age === 3 ? 0x3f7a5a : age === 4 ? 0x5a6470 : C.darkwood, frame = age >= 3 ? C.white : dark(C.wood, 0.75);
  for (const x of [-0.6, -0.3, 0.3, 0.6]) {
    // porte de stalle en deux : le bas fermé en croix, le haut ouvert sur la pénombre, une barre de fer
    p.box(0.19, 0.23, 0.012, x, 0.04, zf + 0.002, frame);
    p.box(0.16, 0.2, 0.012, x, 0.05, zf + 0.005, 0x2e2620);
    p.box(0.16, 0.1, 0.014, x, 0.05, zf + 0.009, door);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.17, 0.01, 0.006), x, 0.1, zf + 0.017, frame, 0, false, s * 0.55);
    for (const d of [-0.04, 0, 0.04]) p.box(0.006, 0.09, 0.006, x + d, 0.155, zf + 0.008, C.metal);
  }
  // porte de l'allée, fer à cheval, lanternes
  p.box(0.24, 0.29, 0.012, 0, 0.04, zf + 0.002, frame);
  p.box(0.21, 0.26, 0.016, 0, 0.05, zf + 0.006, door);
  p.box(0.006, 0.26, 0.02, 0, 0.05, zf + 0.008, frame);
  p.add(new THREE.TorusGeometry(0.026, 0.007, 4, 10, Math.PI * 1.5).rotateZ(Math.PI * 0.75), 0, 0.31, zf + 0.012, C.gold);
  for (const s of [-1, 1]) { p.box(0.012, 0.012, 0.04, s * 0.15, 0.27, zf + 0.02, C.darkwood); p.box(0.03, 0.04, 0.03, s * 0.15, 0.22, zf + 0.035, C.flame, 0, true); }
  if (age === 1) p.box(W + 0.14, 0.035, 0.07, 0, H + 0.26, bz, dark(C.thatch, 0.82));
  if (age >= 2 && age <= 3) {
    // lanternon d'aération sur le faîte, horloge au haras, girouette
    p.box(0.13, 0.12, 0.13, 0, H + 0.24, bz, age === 3 ? C.white : C.wood);
    for (const s of [-1, 1]) p.box(0.006, 0.08, 0.1, s * 0.068, H + 0.26, bz, 0x3c3530);
    p.pyramid(0.19, 0.11, 0.19, 0, H + 0.36, bz, roofC);
    if (age === 3) { p.cyl(0.04, 0.04, 0.01, 12, 0, H + 0.3, bz + 0.07, C.white); p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12).rotateX(Math.PI / 2), 0, H + 0.3, bz + 0.07, C.white); p.box(0.004, 0.025, 0.004, 0, H + 0.3, bz + 0.078, 0x3c3530); }
    p.box(0.008, 0.1, 0.008, 0, H + 0.47, bz, C.darkwood); p.box(0.09, 0.03, 0.006, 0, H + 0.53, bz, 0x3c3530);
  }
  if (age === 4) {
    // panneaux solaires sur le pan avant, bandeau de fenêtres hautes
    const a = Math.atan2(0.26, D / 2);
    for (const x of [-0.5, -0.25, 0.25, 0.5]) p.add(new THREE.BoxGeometry(0.2, 0.012, 0.16), x, H + 0.155, bz + 0.12, 0x2c3e66, 0, false, 0, a);
    windows(p, [-0.45, -0.15, 0.15, 0.45], 0.27, zf + 0.01, 0.09, 0.05, C.white);
  }
  // auge, râtelier à foin contre la lisse, selle sur la barrière, montoir, bottes
  const trough = age === 1 ? C.darkwood : age === 2 ? C.stone : C.metal;
  p.box(0.34, 0.07, 0.11, 0.6, 0.012, 0.66, trough); waterRect(p, 0.6, 0.075 + 0.01, 0.66, 0.3, 0.08, 0);
  for (const z of [0.14, 0.44]) p.box(0.022, 0.22, 0.022, -0.8, 0.012, z, C.darkwood);
  p.box(0.06, 0.02, 0.32, -0.8, 0.2, 0.29, C.darkwood);
  for (let i = 0; i < 6; i++) p.box(0.012, 0.13, 0.012, -0.78, 0.08, 0.16 + i * 0.05, C.wood, 0, false, -0.3);
  p.box(0.07, 0.1, 0.26, -0.79, 0.1, 0.29, C.gold);
  p.box(0.09, 0.035, 0.07, -0.55, 0.15, R, 0x7a4a2e); p.box(0.07, 0.012, 0.08, -0.55, 0.185, R, 0x5e3a24);
  for (const s of [-1, 1]) p.box(0.008, 0.06, 0.008, -0.55 + s * 0.035, 0.09, R + 0.03, C.metal);
  if (age >= 2) { p.box(0.1, 0.05, 0.1, 0.26, 0.012, zf + 0.09, C.stone); p.box(0.1, 0.05, 0.05, 0.26, 0.06, zf + 0.065, C.stone); }
  bale(p, -0.62, -0.2, 0.2); bale(p, 0.72, -0.2, 1.5);
  if (age === 4) {
    // obstacles du manège : chandeliers blancs, barres rayées, bacs de fleurs
    for (const [x, z, ry] of [[-0.42, 0.44, 0], [0.22, 0.1, 0.6]] as number[][]) {
      for (const s of [-1, 1]) p.box(0.03, 0.16, 0.03, x + Math.cos(ry) * s * 0.15, 0.012, z - Math.sin(ry) * s * 0.15, C.white, ry);
      for (let k = 0; k < 4; k++) p.box(0.075, 0.018, 0.018, x + Math.cos(ry) * (-0.11 + k * 0.075), 0.11, z - Math.sin(ry) * (-0.11 + k * 0.075), k % 2 ? C.white : 0xd84a3e, ry);
      for (const s of [-1, 1]) { p.box(0.06, 0.03, 0.04, x + Math.cos(ry) * s * 0.2, 0.012, z - Math.sin(ry) * s * 0.2, C.darkgreen, ry); p.sphere(0.014, x + Math.cos(ry) * s * 0.2, 0.05, z - Math.sin(ry) * s * 0.2, C.pink); }
    }
  }
}

/** Ruche de paille (panier tressé) posée en (x, y, z), son trou de vol vers +z */
function skep(p: Parts, x: number, y: number, z: number, r = 0.06) {
  p.add(new THREE.SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1), x, y, z, C.thatch);
  for (const h of [0.25, 0.5, 0.72]) p.add(new THREE.TorusGeometry(r * Math.sqrt(1 - h * h) + 0.002, 0.006, 3, 10).rotateX(Math.PI / 2), x, y + h * r * 1.3, z, dark(C.thatch, 0.78));
  p.box(0.024, 0.014, 0.01, x, y, z + r - 0.004, 0x2a2018);
}

/** Ruche à cadres : pieds, corps, hausse, toit de tôle, planche d'envol */
function boxHive(p: Parts, x: number, z: number, body: number, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u: number, v: number): [number, number] => [x + u * c + v * s, z - u * s + v * c];
  for (const u of [-0.045, 0.045]) { const [a, b] = at(u, 0); p.box(0.02, 0.05, 0.14, a, 0, b, C.darkwood, ry); }
  p.box(0.13, 0.1, 0.15, x, 0.05, z, body, ry);
  p.box(0.13, 0.055, 0.15, x, 0.15, z, dark(body, 0.9), ry);
  p.box(0.15, 0.02, 0.17, x, 0.205, z, C.metal, ry);
  const [ex, ez] = at(0, 0.077), [lx, lz] = at(0, 0.09);
  p.box(0.08, 0.012, 0.006, ex, 0.06, ez, 0x2a2018, ry);
  p.box(0.1, 0.008, 0.03, lx, 0.052, lz, C.wood, ry);
}

/** Rucher (1 × 1) de la Préhistoire et des âges modernes : des ruches dans un pré fleuri, et leurs abeilles qui tournent autour.
 * L'Antiquité, le Moyen Âge et l'âge industriel sont façon maquette (apiary.ts) */
function apiary(p: Parts, age: number) {
  const grass = age === 0 ? 0x9cb86a : 0x8cbf6c, FL = [0xf2e27a, 0xffffff, 0xd88ab8, 0xb9a6e6, 0xf29a6a];
  // aux premiers âges, pas de disque d'herbe : les fleurs poussent dans le pré, entre fougères et taches de terre
  if (age >= 2) sink(0.012);
  else workGround(p, 647 + age, [[-0.2, -0.12, 0.12], [0.05, -0.22, 0.12], [0.25, -0.06, 0.12], [0, -0.2, age ? 0.36 : 0], [0.36, 0.17, 0.08], [0.24, 0.22, 0.08], [-0.32, 0.28, 0.1]], { patches: 4, ferns: 3, stumps: age ? 0 : 1, pebbles: 3 });
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4, r = 0.2 + (i % 7) * 0.035, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z < 0.05 && Math.abs(x) < 0.34 && r < 0.36) continue;
    p.cone(0.012, 0.05, 4, x, 0.012, z, dark(grass, 0.8));
    p.sphere(0.014, x, 0.06, z, FL[i % 5]);
  }
  if (age === 0) {
    // troncs creux posés sur des pierres plates, couverts d'une lauze
    for (const [x, z] of [[-0.2, -0.12], [0.05, -0.22], [0.25, -0.06]]) {
      p.cyl(0.09, 0.1, 0.03, 7, x, 0, z, C.stone);
      p.cyl(0.065, 0.07, 0.22, 8, x, 0.03, z, C.darkwood);
      for (const y of [0.08, 0.17]) p.cyl(0.072, 0.072, 0.012, 8, x, y, z, dark(C.darkwood, 0.8));
      p.cyl(0.085, 0.08, 0.025, 7, x, 0.25, z, C.darkstone);
      p.box(0.025, 0.02, 0.01, x, 0.1, z + 0.066, 0x2a2018);
    }
    log(p, 0.3, 0.035, -0.12, 0, 0.22, 0.4);
    p.cyl(0.04, 0.035, 0.05, 7, 0.2, 0.012, 0.2, C.brown); p.cyl(0.03, 0.03, 0.006, 7, 0.2, 0.06, 0.2, C.gold);
    bees(0.03, 0.2, -0.12);
    // le chemin piétiné, la récolteuse et sa torche d'herbes qui enfume les abeilles, rayons de miel sur une pierre plate,
    // coupe-vent de branchages derrière les troncs
    trampled(p, 0.1, 0.32, 0.14, 630, 0);
    caveFolk(p, 0.36, 0.17, -2.7, 4);
    p.add(new THREE.CylinderGeometry(0.008, 0.012, 0.09, 5), 0.31, 0.13, 0.13, 0xb89a5a, 0, false, 0.6, 0.3);
    p.sphere(0.012, 0.285, 0.17, 0.115, 0xff8a3a); smoke(0.28, 0.19, 0.11, 0);
    p.cyl(0.07, 0.075, 0.018, 7, -0.32, 0.012, 0.28, C.stone);
    for (const [x, z, r] of [[-0.34, 0.27, 0.3], [-0.29, 0.3, -0.4], [-0.33, 0.31, 1.2]]) p.add(new THREE.BoxGeometry(0.05, 0.012, 0.035), x, 0.034, z, 0xe8b040, r);
    for (let k = 0; k < 4; k++) p.sphere(0.006, -0.36 + k * 0.025, 0.044, 0.28, 0xf2c860);
    branchFence(p, -0.32, -0.38, 0.36, -0.36, 631, 0.11);
  } else {
    // ruches de toutes les couleurs dans la prairie, petite miellerie au bardage de bois et son enseigne
    [[-0.28, 0.06, 0xf2c84b, 0.3], [-0.06, 0.16, 0x8cc4e8, 0.1], [0.16, 0.2, 0x9fd8b8, -0.1], [0.32, 0.06, 0xf0a8b8, -0.3]].forEach(([x, z, c, r]) => boxHive(p, x, z, c, r));
    p.box(0.38, 0.26, 0.24, -0.04, 0.012, -0.3, C.white);
    for (let u = -0.17; u < 0.16; u += 0.04) p.box(0.012, 0.26, 0.006, -0.04 + u, 0.012, -0.177, C.wood);
    p.box(0.42, 0.025, 0.28, -0.04, 0.27, -0.3, 0x5d6878);
    p.box(0.08, 0.16, 0.012, 0.06, 0.012, -0.172, C.glass, 0, true);
    windows(p, [-0.13], 0.12, -0.172, 0.08, 0.07, C.white);
    p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 6).rotateX(Math.PI / 2), -0.04, 0.225, -0.17, C.gold);
    bees(0.02, 0.22, 0.1);
    // la miellerie : toit végétalisé et son panneau solaire, store rayé au-dessus de la porte
    p.box(0.38, 0.012, 0.24, -0.04, 0.295, -0.3, 0x7aa85a); for (let k = 0; k < 5; k++) p.sphere(0.02, -0.18 + k * 0.07, 0.305, -0.3 + (k % 2 ? 0.05 : -0.04), k % 2 ? 0xd8c84a : 0x8ab86a, 0, 0.5);
    solar(p, 0.08, 0.307, -0.36, 1, 0.12, 0.09);
    for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.03, 0.008, 0.08), 0.015 + k * 0.03, 0.2, -0.13, k % 2 ? C.white : 0xf2c84b, 0, false, 0, 0.45);
    // l'étal du miel : table, pots dorés à couvercle blanc, parasol jaune ; la cliente
    p.box(0.16, 0.012, 0.08, 0.32, 0.08, -0.22, C.wood); for (const d of [-0.065, 0.065]) p.box(0.012, 0.07, 0.07, 0.32 + d, 0.012, -0.22, C.darkwood);
    for (let k = 0; k < 6; k++) { const x = 0.26 + (k % 3) * 0.05, z = -0.24 + Math.floor(k / 3) * 0.04; p.cyl(0.012, 0.012, 0.024, 7, x, 0.092, z, 0xe8a83a); p.cyl(0.013, 0.013, 0.006, 7, x, 0.116, z, C.white); }
    p.cyl(0.004, 0.004, 0.28, 4, 0.4, 0.012, -0.26, C.metal); p.cone(0.11, 0.045, 8, 0.4, 0.29, -0.26, 0xf2c84b);
    figure(p, 0.32, -0.1, 0xb45ad8, Math.PI, false, 0x8a5a3a);
    // l'apiculteur en combinaison blanche et chapeau à voile sort un cadre de ruche, son enfumoir à ses pieds
    figure(p, -0.06, 0.32, C.white, Math.PI, false, 0xf2f2e8);
    p.box(0.05, 0.04, 0.006, -0.06, 0.1, 0.28, 0xd8a03a); p.box(0.056, 0.006, 0.008, -0.06, 0.14, 0.28, C.wood);
    p.cyl(0.014, 0.014, 0.04, 7, 0.02, 0.012, 0.34, C.metal); p.cone(0.014, 0.02, 7, 0.02, 0.052, 0.34, C.metal);
    // lavandes au fond, abreuvoir des abeilles, l'enseigne sur son poteau
    for (const [x, z] of [[-0.38, -0.08], [-0.36, -0.18], [-0.31, -0.27], [-0.4, 0.02]]) { p.sphere(0.035, x, 0.04, z, 0x8a9a6a, 0, 0.8); for (let k = 0; k < 5; k++) p.cone(0.006, 0.05, 4, x + Math.cos(k * 1.3) * 0.022, 0.05, z + Math.sin(k * 1.3) * 0.022, 0x9a7ad8); }
    p.cyl(0.04, 0.045, 0.03, 9, 0.22, 0.012, 0.36, C.stone); waterPool(p, 0.22, 0.04 + 0.004, 0.36, 0.033, 9, false);
    for (let k = 0; k < 3; k++) p.sphere(0.008, 0.21 + k * 0.012, 0.045, 0.35 + (k % 2) * 0.015, C.darkstone);
    p.box(0.012, 0.2, 0.012, -0.3, 0.012, 0.36, C.darkwood); p.box(0.13, 0.06, 0.012, -0.3, 0.16, 0.37, C.wood);
    for (let k = 0; k < 4; k++) p.box(0.02, 0.026, 0.004, -0.345 + k * 0.03, 0.177, 0.378, 0x8a5a2a);
  }
}

/**
 * Thermes de l'Antiquité (2 × 2) : bassin romain fumant entre deux portiques, caldarium à coupole (les âges suivants sont dans
 * `baths.ts`)
 */
function baths(p: Parts) {
  const marble = 0xf2ead8;
  sink(0.03);
  for (let i = 0; i < 16; i++) p.box(0.2, 0.004, 0.2, -0.75 + (i % 4) * 0.5 + (Math.floor(i / 4) % 2) * 0.25, 0.03, -0.1 + Math.floor(i / 4) * 0.3, dark(0xe9e2d4, 0.93));
  // natatio : margelle de marbre, fond de mosaïque, eau qui fume, marches
  const pz = 0.34, pw = 0.86, pd = 0.54;
  for (const s of [-1, 1]) { p.box(pw + 0.1, 0.07, 0.05, 0, 0.03, pz + s * (pd / 2 + 0.025), marble); p.box(0.05, 0.07, pd, s * (pw / 2 + 0.025), 0.03, pz, marble); }
  p.box(pw, 0.01, pd, 0, 0.03, pz, 0x4f9fb4);
  waterRect(p, 0, 0.093, pz, pw, pd);
  for (const s of [-1, 1]) p.box(pw + 0.11, 0.012, 0.06, 0, 0.1, pz + s * (pd / 2 + 0.025), MARBLE);
  for (const s of [-1, 1]) p.box(0.06, 0.012, pd, s * (pw / 2 + 0.025), 0.1, pz, MARBLE);
  // jets des mufles de lion, à chaque bout du bassin
  for (const s of [-1, 1]) {
    p.box(0.04, 0.04, 0.03, s * (pw / 2 + 0.03), 0.11, pz, 0xc8a24a);
    p.water(fallWater(new THREE.CylinderGeometry(0.004, 0.006, 0.08, 4).translate(0, -0.04, 0), 0, -0.08), s * (pw / 2 + 0.005), 0.13, pz, 0xd8f2fa, 0, -s * 1.1);
    p.water(splashWater(0.04, 10), s * (pw / 2 - 0.066), 0.096, pz, waterTint(WATER, 0.066));
  }
  for (let k = 0; k < 2; k++) p.box(0.22, 0.02, 0.05, 0, 0.04 + k * 0.022, pz + pd / 2 - 0.03 - k * 0.04, marble);
  smoke(-0.2, 0.12, pz, 0); smoke(0.22, 0.12, pz - 0.1, 0);
  // portiques de part et d'autre, toits de tuiles penchés vers le bassin
  for (const s of [-1, 1]) {
    for (const z of [0.0, 0.25, 0.5, 0.75]) column(p, s * 0.62, z, 0.32, 0.03);
    tiledShed(p, s * 0.68, 0.37, 0.38, 0.3, 0.92, s * 0.25, true);
    p.box(0.24, 0.035, 0.07, s * 0.62, 0.03, 0.38, marble, Math.PI / 2);
  }
  // caldarium : murs de brique, corniche de marbre, toit de tuiles, coupole sur son tambour, porche à fronton
  const bz = -0.6;
  p.box(1.5, 0.42, 0.46, 0, 0.03, bz, C.brick);
  stones(p, 0, bz + 0.23, 1.5, 0.03, 0.45, 0, dark(C.brick, 0.88), 0.45, 91);
  p.box(1.54, 0.03, 0.5, 0, 0.42, bz, marble);
  roof(p, 0, 0.45, bz, { w: 1.5, d: 0.46, h: 0.16, color: C.terracotta, wall: C.brick, tiles: true });
  p.cyl(0.3, 0.3, 0.16, 16, 0, 0.45, bz, C.cream);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.box(0.05, 0.08, 0.012, Math.sin(a) * 0.302, 0.48, bz + Math.cos(a) * 0.302, C.win, a, true); }
  p.add(new THREE.SphereGeometry(0.3, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.61, bz, 0xeadcc0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.add(new THREE.TorusGeometry(0.302, 0.008, 3, 8, Math.PI / 2).rotateY(a), 0, 0.61, bz, dark(0xeadcc0, 0.86)); }
  p.cyl(0.05, 0.05, 0.03, 8, 0, 0.9, bz, C.stone);
  windows(p, [-0.55, -0.32, 0.32, 0.55], 0.15, bz + 0.235, 0.07, 0.13, marble);
  for (const s of [-1, 1]) column(p, s * 0.13, bz + 0.3, 0.3, 0.03, 0.028);
  p.box(0.36, 0.035, 0.12, 0, 0.33, bz + 0.29, marble); p.gable(0.38, 0.08, 0.12, 0, 0.365, bz + 0.29, marble);
  p.box(0.14, 0.22, 0.02, 0, 0.03, bz + 0.235, 0x6a4a3a);
  p.box(0.08, 0.62, 0.08, 0.66, 0.03, -0.8, C.brick); smoke(0.66, 0.68, -0.8, 1);
  // au dos du caldarium : fenêtres, la gueule rougeoyante du foyer (praefurnium) et son bois, amphores d'huile
  dressBack(p, 1, 0, -0.6, 1.5, 0.46, 0.03, 0.45, 55, 2, 1);
  p.box(0.1, 0.08, 0.012, 0.52, 0.03, -0.836, 0x3a2a22); p.box(0.07, 0.05, 0.006, 0.52, 0.035, -0.843, C.flame, 0, true);
  for (const s of [-1, 1]) { if (attach(['a_statue'], 0, 0.13, s * 0.44, 0.74, Math.PI)) lift(0.03); cypress(p, s * 0.82, 0.82, 0.3); }
  // bordure de mosaïque noire et blanche autour du bassin
  for (let i = 0; i < 21; i++) for (const s of [-1, 1]) p.box(0.034, 0.004, 0.034, -0.48 + i * 0.048, 0.032, pz + s * (pd / 2 + 0.085), i % 2 ? 0x2f3a44 : 0xf2ead8);
  // les baigneurs : têtes et épaules hors de l'eau, d'autres assis sur la margelle, les pieds dans le bassin
  const skin = 0xe8b894, hair = [0x4a3426, 0x2a2420, 0x8a5a3a, 0xc8a070];
  [[-0.25, 0.24], [0.06, 0.44], [0.28, 0.2], [-0.06, 0.16], [0.32, 0.46]].forEach(([x, z], i) => {
    p.box(0.075, 0.02, 0.036, x, 0.088, z, skin); p.box(0.022, 0.012, 0.022, x, 0.106, z, skin);
    p.sphere(0.02, x, 0.13, z, skin); p.sphere(0.02, x + 0.004, 0.141, z - 0.004, hair[i % 4], 0, 0.45);
  });
  for (const [x, c] of [[-0.3, C.white], [0.3, 0xd8a03a]] as [number, number][]) seated(p, x, 0.1, pz + pd / 2 + 0.01, Math.PI, c, hair[x > 0 ? 2 : 0]);
  // sous les portiques : bancs de marbre et baigneurs qui bavardent ; lauriers-roses en pot
  for (const s of [-1, 1]) {
    p.box(0.06, 0.04, 0.52, s * 0.79, 0.03, 0.38, marble);
    for (const [z, c, h] of [[0.2, C.white, 1], [0.48, s > 0 ? 0xc8a0d8 : 0x86c4b8, 3]] as [number, number, number][]) seated(p, s * 0.79, 0.07, z, -s * Math.PI / 2, c, hair[h]);
    p.cyl(0.03, 0.024, 0.05, 7, s * 0.55, 0.03, -0.1, C.terracotta); p.sphere(0.05, s * 0.55, 0.12, -0.1, C.darkgreen, 0, 0.9);
    for (let k = 0; k < 4; k++) p.sphere(0.012, s * 0.55 + Math.cos(k * 1.7) * 0.035, 0.14 + (k % 2) * 0.02, -0.1 + Math.sin(k * 1.7) * 0.035, 0xf2a6c8);
  }
  for (const [x, z, c, r] of [[0.16, 0.82, C.white, 2.6], [-0.2, 0.86, 0xd8786c, 0.4], [-0.4, -0.25, C.white, 1.2]] as number[][]) figure(p, x, z, c, r);
  // le serviteur porte une amphore d'huile vers la chaufferie
  figure(p, 0.5, -0.22, 0xb48a68, -1.2); p.sphere(0.026, 0.48, 0.22, -0.24, C.terracotta, 0, 1.4);
  // la vasque au milieu du parvis
  p.cyl(0.03, 0.04, 0.08, 8, 0, 0.03, 0.82, marble); p.cyl(0.1, 0.06, 0.03, 12, 0, 0.11, 0.82, marble);
  waterPool(p, 0, 0.138, 0.82, 0.088, 12); waterJet(p, 0, 0.138, 0.82, 0.07, 0.088);
  // la chaufferie : gueule du foyer qui rougeoie, bûches empilées ; amphores d'huile près de la porte
  p.box(0.07, 0.06, 0.014, 0.66, 0.03, -0.755, C.flame, 0, true);
  for (let k = 0; k < 7; k++) log(p, 0.18, 0.022, 0.8, 0.03 + (k > 3 ? 0.04 : 0), -0.64 + (k % 4) * 0.046 + (k > 3 ? 0.023 : 0));
  for (const x of [-0.32, -0.26]) { p.sphere(0.03, x, 0.08, bz + 0.29, C.terracotta, 0, 1.5); p.cyl(0.01, 0.016, 0.04, 6, x, 0.12, bz + 0.29, C.terracotta); }
}

/** Grumes empilées en pyramide (couchées le long de x), sections claires aux bouts */
function logPile(p: Parts, x: number, z: number, n: number, len: number, ry = 0) {
  const r = 0.035;
  let k = 0;
  for (let row = 0; row < n; row++)
    for (let i = 0; i < n - row; i++, k++) {
      const u = (i - (n - row - 1) / 2) * r * 2.05, y = r + row * r * 1.75;
      const ox = Math.sin(ry) * u, oz = Math.cos(ry) * u;
      p.add(new THREE.CylinderGeometry(r, r, len, 7).rotateZ(Math.PI / 2), x + ox, y, z + oz, dark(0x7a5636, 0.9 + hash2(k, 1, 77) * 0.2), ry);
      for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.004, 7).rotateZ(Math.PI / 2), x + ox + Math.cos(ry) * s * len / 2, y, z + oz - Math.sin(ry) * s * len / 2, 0xd8b88a, ry);
    }
}

/**
 * Bûcherons (en forêt) : abri de rondins et billot à la Préhistoire. Les âges suivants sont façon maquette (`sawmill.ts`)
 */
function lumber(p: Parts, age: number) {
  // aux premiers âges, pas de disque d'herbe : les copeaux tombent dans le pré, entre souches, fougères et terre battue
  if (age >= 2) sink(0.012);
  else workGround(p, 650 + age, [[-0.08, -0.22, 0.28], [0.3, 0.3, 0.07], [-0.34, 0.28, 0.07], [0.36, -0.06, 0.07], [0.12, 0.28, 0.08], [-0.3, 0.06, 0.1]], { patches: 6, ferns: 4, stumps: 2, chips: 10, pebbles: 3 });
  for (let i = 0; i < 14; i++) p.cyl(0.012, 0.016, 0.004, 5, -0.4 + hash2(i, 2, 78) * 0.8, 0.012, -0.4 + hash2(i, 3, 78) * 0.8, 0xc8a878);
  // souches et billot à la hache
  for (const [x, z] of [[0.3, 0.3], [-0.34, 0.28], [0.36, -0.06]]) { p.cyl(0.05, 0.06, 0.06, 8, x, 0.012, z, 0x7a5636); p.cyl(0.046, 0.046, 0.004, 8, x, 0.072, z, 0xd8b88a); }
  p.cyl(0.06, 0.065, 0.1, 8, 0.12, 0.012, 0.28, 0x7a5636); p.cyl(0.056, 0.056, 0.004, 8, 0.12, 0.112, 0.28, 0xd8b88a);
  p.add(new THREE.BoxGeometry(0.012, 0.14, 0.012), 0.14, 0.17, 0.28, C.darkwood, 0, false, -0.5);
  p.add(new THREE.BoxGeometry(0.05, 0.035, 0.008), 0.11, 0.115, 0.28, C.metal, 0, false, -0.5);
  if (age <= 1) {
    // appentis de rondins couvert de branchages (puis de planches), grumes, fagots
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.02, 0.022, 0.42, 6).translate(0, 0.21, 0), s * 0.2, 0.012, -0.24, C.darkwood, 0, false, 0, -0.35);
    p.add(new THREE.BoxGeometry(0.5, 0.02, 0.32), 0, 0.3, -0.18, age === 0 ? 0x6f8a4a : C.wood, 0, false, 0, -0.75);
    logPile(p, -0.08, -0.22, 3, 0.36);
    for (let k = 0; k < 3; k++) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6).rotateZ(Math.PI / 2), -0.3, 0.04 + k * 0.035, 0.05 + (k % 2) * 0.03, 0x8a6a3a, 0.5);
    if (age === 0) {
      // le bûcheron à son billot, l'autre qui rapporte une branche sur l'épaule ; hache de pierre plantée dans une souche,
      // fagots, lanières d'écorce qui sèchent, copeaux, sol piétiné
      trampled(p, 0.04, 0.16, 0.3, 640, 0);
      caveFolk(p, 0.12, 0.41, Math.PI, 1);
      caveFolk(p, -0.15, 0.17, 1.1, 3);
      p.add(new THREE.CylinderGeometry(0.014, 0.018, 0.34, 5).rotateZ(Math.PI / 2), -0.15, 0.16, 0.17, 0x7a5636, 1.1 - Math.PI / 2, false, 0.15);
      p.add(new THREE.BoxGeometry(0.01, 0.12, 0.01).translate(0, 0.06, 0), -0.34, 0.07, 0.28, C.darkwood, 0, false, 0.4);
      p.add(new THREE.OctahedronGeometry(0.02, 0).scale(1.4, 0.8, 0.5), -0.31, 0.08, 0.28, FLINT, 0, false, 0.4);
      fagot(p, 0.05, 0.06, 0.3); fagot(p, 0.22, 0.12, -0.9);
      for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.1, 0.004, 0.022), -0.16 + k * 0.03, 0.014 + k * 0.001, 0.36, k % 2 ? 0x6a4a34 : 0x8a6a4a, 0.3 + k * 0.4);
      for (let k = 0; k < 8; k++) p.box(0.014, 0.004, 0.008, 0.12 + Math.cos(k * 2.2) * 0.07, 0.013, 0.28 + Math.sin(k * 2.2) * 0.07, 0xd8b88a, k);
      campGround(p, 634, [[-0.12, -0.22, 0.2], [0.12, -0.22, 0.2], [0.3, 0.3, 0.07], [-0.34, 0.28, 0.07], [0.36, -0.06, 0.07], [0.12, 0.3, 0.1], [-0.3, 0.08, 0.1], [0.12, 0.1, 0.13], [-0.15, 0.17, 0.08]], [0, 0.0], 0.44, 0);
    }
  }
}

/**
 * Carrière (près des rochers, dans la montagne) : tas de pierres et pic à la Préhistoire ; front de taille en gradins,
 * blocs équarris et chèvre de levage ; treuil à vapeur, rails et wagonnet ; engins jaunes et tas de gravier ensuite
 */
/** Le pierrier de la Préhistoire (les autres âges : `quarry.ts`, façon maquette) */
function quarry(p: Parts, age: number) {
  const rock = 0xa8a296, cut = 0xc8c2b4;
  // aux premiers âges, pas de disque de poussière : le carreau se perd dans le pré, en taches de poussière de pierre et de
  // terre, cailloux et quelques fougères au bord
  if (age >= 2) p.cyl(0.46, 0.47, 0.012, 14, 0, 0, 0, 0xb0a890);
  else workGround(p, 652 + age, [[0, -0.3, 0.2], [-0.22, 0.12, 0.12], [0.22, 0.2, 0.1]], { patches: 7, tint: 0xb0a890, pebbles: 6, ferns: 3 });
  // front de taille : rochers anguleux au fond, entaillés de gradins aux arêtes nettes (plus nombreux avec les âges)
  for (let i = 0; i < 6; i++) {
    const h = (k: number) => hash2(i, k, 402);
    p.add(new THREE.DodecahedronGeometry(0.13 + h(1) * 0.05, 0).scale(1, 0.9 + h(2) * 0.5, 0.75), -0.36 + i * 0.145, 0.1 + h(3) * 0.06, -0.33 + h(4) * 0.05, dark(rock, 0.82 + h(5) * 0.16), h(6) * 3);
  }
  // gradins taillés bloc par bloc (pas une dalle d'un seul tenant), plus nombreux avec les âges
  const steps = age === 0 ? 1 : age <= 2 ? 2 : 3;
  for (let k = 0; k < steps; k++) {
    const wd = 0.56 - k * 0.14, n = Math.max(3, Math.round(wd / 0.09));
    for (let i = 0; i < n; i++) {
      const h = (q: number) => hash2(i, k * 7 + q, 403), bw = wd / n;
      p.box(bw - 0.006, 0.09 + h(1) * 0.025, 0.12 + h(2) * 0.04, -0.04 + k * 0.03 - wd / 2 + bw * (i + 0.5), 0.012 + k * 0.1, -0.2 - k * 0.05 + (h(3) - 0.5) * 0.02, dark(cut, 0.9 + h(4) * 0.12 - k * 0.04));
    }
  }
  // gravillons et poussière sur le carreau
  for (let i = 0; i < 16; i++) p.cyl(0.02 + hash2(i, 8, 79) * 0.03, 0.03 + hash2(i, 8, 79) * 0.03, 0.004, 6, -0.38 + hash2(i, 9, 79) * 0.76, 0.012, -0.05 + hash2(i, 10, 79) * 0.48, dark(0xb0a890, 0.82 + hash2(i, 11, 79) * 0.2));
  // blocs taillés, éclats
  for (const [x, z, s] of [[-0.28, 0.12, 1], [-0.16, 0.2, 0.8], [-0.22, 0.04, 0.7]]) p.box(0.1 * s, 0.07 * s, 0.08 * s, x, 0.012, z, cut, x * 3);
  if (age >= 1) p.box(0.09, 0.06, 0.07, -0.21, 0.08, 0.13, cut, 0.4);
  for (let i = 0; i < 10; i++) p.add(new THREE.IcosahedronGeometry(0.018 + hash2(i, 4, 79) * 0.015, 0), -0.4 + hash2(i, 5, 79) * 0.8, 0.02, -0.05 + hash2(i, 6, 79) * 0.45, dark(rock, 0.8 + hash2(i, 7, 79) * 0.2));
  if (age === 0) {
    p.add(new THREE.BoxGeometry(0.012, 0.16, 0.012), 0.2, 0.07, 0.2, C.darkwood, 0, false, 0.8);
    p.box(0.06, 0.02, 0.014, 0.25, 0.13, 0.2, C.darkstone, 0, false, 0.8);
    // le pierrier : le casseur accroupi qui frappe au percuteur, l'autre qui tire le traîneau chargé de pierres, tas de
    // pierres triées, coins de bois et pics en bois de cerf, panier de galets, sol piétiné
    trampled(p, 0.08, 0.2, 0.28, 650, 0.012);
    caveSeated(p, -0.06, 0.12, -2.4, 1);
    p.sphere(0.018, -0.1, 0.06, 0.08, 0xb8b0a0, 0, 0.75);
    caveFolk(p, 0.4, 0.36, 0.5, 3);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.008, 0.008, 0.3), 0.32 + s * 0.04, 0.03, 0.2, C.darkwood, 0.5, false, 0, -0.18);
    for (let k = 0; k < 3; k++) p.add(new THREE.BoxGeometry(0.1, 0.006, 0.012), 0.32 - Math.sin(0.5) * (k - 1) * 0.07, 0.03 + (1 - k) * 0.012, 0.2 - Math.cos(0.5) * (k - 1) * 0.07, C.wood, 0.5);
    for (const [x, z] of [[0.3, 0.16], [0.34, 0.13], [0.32, 0.2]]) p.add(new THREE.DodecahedronGeometry(0.025, 0), x, 0.06, z, cut, x * 9);
    for (let k = 0; k < 6; k++) p.add(new THREE.DodecahedronGeometry(0.028 - k * 0.002, 0), 0.38 + (k % 3) * 0.035 - 0.035, 0.03 + Math.floor(k / 3) * 0.04, -0.06 + (k % 2) * 0.03, dark(cut, 0.9 + k * 0.03), k);
    for (let k = 0; k < 3; k++) p.add(new THREE.ConeGeometry(0.008, 0.05, 4).rotateZ(Math.PI / 2), -0.38 + k * 0.03, 0.01, 0.3, 0xb8946c, k * 0.5);
    p.add(new THREE.CylinderGeometry(0.004, 0.006, 0.14, 4).rotateZ(Math.PI / 2), -0.3, 0.012, 0.38, 0xc8b08a, -0.4);
    p.add(new THREE.CylinderGeometry(0.003, 0.004, 0.05, 3).rotateZ(Math.PI / 2), -0.27, 0.012, 0.355, 0xc8b08a, 0.6);
    wickerBasket(p, 0.06, 0.38, 0xb8b0a0);
    campGround(p, 635, [[-0.3, -0.28, 0.18], [0, -0.28, 0.18], [0.3, -0.28, 0.18], [-0.22, 0.12, 0.12], [0.38, -0.03, 0.08], [0.32, 0.2, 0.13], [0.06, 0.38, 0.06], [-0.34, 0.32, 0.07], [-0.06, 0.12, 0.07]], [0.1, 0.2], 0.44, 0);
  }
}

/** Voie d'un quai (le long de x, en z = 0.34, comme à la gare) : ballast, traverses, rails ; `y` : dessus de la dalle */
function platformTrack(p: Parts, y: number, modern: boolean) {
  p.box(1.9, 0.012, 0.36, 0, y - 0.006, 0.34, 0xa39a8e);
  for (let x = -0.92; x <= 0.92; x += 0.1) p.box(0.04, 0.016, 0.24, x, y, 0.34, modern ? 0xb8b4ac : C.darkwood);
  for (const z of [0.28, 0.4]) p.box(1.9, 0.02, 0.014, 0, y + 0.016, z, C.metal);
}

/** Quai d'en face, de l'autre côté de la voie : bord peint, abri, bancs tournés vers la voie, réverbères */
function farPlatform(p: Parts, modern: boolean) {
  const steel = 0x5d6878;
  p.box(1.9, 0.08, 0.32, 0, 0.03, 0.74, modern ? 0xc8c4bc : C.stone);
  p.box(1.9, 0.004, 0.03, 0, 0.11, 0.6, modern ? 0xf2c84b : 0xece4d4);
  if (modern) {
    p.box(0.5, 0.012, 0.2, 0.3, 0.33, 0.78, 0xdde4ea);
    for (const x of [0.07, 0.53]) p.box(0.012, 0.22, 0.012, x, 0.11, 0.86, steel);
    p.box(0.46, 0.18, 0.006, 0.3, 0.13, 0.875, C.glass, 0, true);
  } else {
    for (const x of [0.08, 0.52]) p.cyl(0.01, 0.012, 0.22, 6, x, 0.11, 0.82, 0x3f6a4a);
    p.add(new THREE.BoxGeometry(0.54, 0.014, 0.22), 0.3, 0.34, 0.78, 0x8a5a44, 0, false, 0, -0.18);
  }
  for (const x of [0.2, 0.42]) { p.box(0.14, 0.02, 0.045, x, 0.15, 0.82, modern ? 0x8a96a2 : C.wood); p.box(0.14, 0.05, 0.01, x, 0.17, 0.845, modern ? 0x8a96a2 : C.wood); }
  for (const x of [-0.85, -0.3, 0.85]) { p.cyl(0.007, 0.009, 0.28, 5, x, 0.11, 0.8, modern ? steel : 0x3c4a44); p.box(0.035, 0.035, 0.035, x, 0.39, 0.8, 0xffe2a0, 0, true); }
  for (const x of [-0.65, -0.48]) { p.box(0.1, 0.06, 0.1, x, 0.11, 0.8, 0x8a8a8a); p.sphere(0.06, x, 0.22, 0.8, C.darkgreen, 1); }
  p.box(0.01, 0.2, 0.01, -0.1, 0.11, 0.86, steel); p.box(0.16, 0.05, 0.012, -0.1, 0.29, 0.86, modern ? 0x2e3c48 : C.white);
  if (modern) p.box(0.13, 0.026, 0.004, -0.1, 0.302, 0.853, 0xffb84a, 0, true); else p.box(0.12, 0.018, 0.014, -0.1, 0.305, 0.86, 0x3f5a4a);
}

/** Observatoire (1 × 1) : tour blanche à coupole d'argent qui tourne lentement, fente ouverte sur la lunette ; annexe et antenne */
function observatory(p: Parts) {
  sink(0.012);
  p.cyl(0.3, 0.32, 0.06, 16, 0, 0.012, -0.08, C.stone);
  p.cyl(0.26, 0.26, 0.3, 16, 0, 0.07, -0.08, C.white);
  p.cyl(0.275, 0.275, 0.02, 16, 0, 0.36, -0.08, C.metal);
  windows(p, [0], 0.16, 0.18, 0.06, 0.08, C.metal);
  const d = spinner([0, 0.37, -0.08], [0, 1, 0], 0.08);
  d.add(new THREE.SphereGeometry(0.26, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0, 0xc8ced6);
  for (let k = 0; k < 6; k++) {
    const e = 0.12 + k * 0.25;
    d.add(new THREE.BoxGeometry(0.08, 0.075, 0.02).rotateX(-e), 0, 0.262 * Math.sin(e), 0.262 * Math.cos(e), 0x2a2e38);
  }
  d.add(new THREE.CylinderGeometry(0.032, 0.04, 0.42, 8).rotateX(Math.PI / 2 - 0.75), 0, 0.2 * Math.sin(0.75), 0.2 * Math.cos(0.75), C.white);
  d.add(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 8).rotateX(Math.PI / 2 - 0.75), 0, 0.41 * Math.sin(0.75), 0.41 * Math.cos(0.75), 0x2a2e38);
  // annexe, antenne parabolique, banc, allée
  p.box(0.3, 0.2, 0.22, 0.28, 0.012, 0.26, C.white); p.box(0.32, 0.02, 0.24, 0.28, 0.21, 0.26, C.metal);
  p.box(0.07, 0.14, 0.012, 0.2, 0.012, 0.372, 0x3f5a6a); windows(p, [0.34], 0.08, 0.372, 0.06, 0.06, C.metal);
  p.cyl(0.008, 0.01, 0.12, 5, 0.28, 0.23, 0.22, C.metal);
  p.add(new THREE.SphereGeometry(0.07, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(-0.9), 0.28, 0.36, 0.24, C.white);
  p.box(0.12, 0.004, 0.36, -0.1, 0.014, 0.3, 0xd2ccc0);
  p.box(0.16, 0.025, 0.05, -0.32, 0.06, 0.3, C.wood); for (const s of [-1, 1]) p.box(0.02, 0.06, 0.05, -0.32 + s * 0.06, 0.012, 0.3, C.metal);
  tree(p, -0.36, -0.36, 0.9);
  // la lunette des curieux sur son trépied, le panneau des constellations, deux arbres, et un astronome qui y regarde
  p.add(new THREE.CylinderGeometry(0.018, 0.024, 0.2, 8).rotateX(-0.9), -0.36, 0.2, -0.36, 0xd8d6d0);
  for (const a of [0, 2.1, 4.2]) p.add(new THREE.BoxGeometry(0.008, 0.18, 0.008), -0.36 + Math.sin(a) * 0.04, 0.09, -0.36 + Math.cos(a) * 0.04, 0x3c3c40, 0, false, Math.cos(a) * 0.25, Math.sin(a) * 0.25);
  figure(p, -0.3, -0.25, 0x3a5a9a, Math.PI + 0.7);
  p.box(0.12, 0.09, 0.008, 0.38, 0.1, -0.3, 0x1a2440); for (const [x, y] of [[0.35, 0.13], [0.38, 0.16], [0.41, 0.12], [0.37, 0.11]]) p.box(0.008, 0.008, 0.004, x, y, -0.295, 0xf2e2a0, 0, true);
  for (const d of [-0.05, 0.05]) p.box(0.008, 0.18, 0.008, 0.38 + d, 0.012, -0.3, 0x6b7280);
  tree(p, 0.42, -0.08, 0.9); tree(p, -0.42, 0.08, 0.85);
  // coursive au pied de la coupole et son garde-corps, hublots éclairés autour de la tour, échelle de service au dos
  p.cyl(0.31, 0.31, 0.012, 16, 0, 0.34, -0.08, 0x8a8f96);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; p.box(0.006, 0.05, 0.006, Math.sin(a) * 0.305, 0.352, -0.08 + Math.cos(a) * 0.305, 0xc4cad2); }
  p.add(new THREE.TorusGeometry(0.305, 0.004, 3, 24).rotateX(Math.PI / 2), 0, 0.4, -0.08, 0xc4cad2);
  for (const a of [0.9, 1.7, 2.5, -0.9, -1.7, -2.5]) {
    p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8).rotateX(Math.PI / 2), Math.sin(a) * 0.262, 0.24, -0.08 + Math.cos(a) * 0.262, C.win, a, true);
    p.add(new THREE.TorusGeometry(0.022, 0.005, 3, 10), Math.sin(a) * 0.264, 0.24, -0.08 + Math.cos(a) * 0.264, C.metal, a);
  }
  for (const s of [-1, 1]) p.box(0.006, 0.28, 0.006, s * 0.022, 0.07, -0.346, 0x8a8f96);
  for (let y = 0.1; y < 0.34; y += 0.035) p.box(0.044, 0.005, 0.005, 0, y, -0.346, 0x8a8f96);
  // l'annexe : bandeau et lettres lumineuses, anémomètre qui tourne sur le toit
  p.box(0.2, 0.03, 0.006, 0.3, 0.165, 0.374, 0x1a2440); for (let k = 0; k < 5; k++) p.box(0.022, 0.016, 0.004, 0.23 + k * 0.035, 0.172, 0.378, 0xcfe8ff, 0, true);
  p.cyl(0.004, 0.005, 0.13, 4, 0.4, 0.23, 0.33, C.metal);
  { const an = turning([0.4, 0.36, 0.33], [0, 1, 0], 0.9); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; an.box(0.05, 0.004, 0.004, Math.cos(a) * 0.025, 0, -Math.sin(a) * 0.025, C.metal, a); an.sphere(0.009, Math.cos(a) * 0.05, 0.0, -Math.sin(a) * 0.05, C.white); } }
  // bornes lumineuses le long de l'allée, massif au pied de la tour, la famille venue voir les étoiles
  for (const z of [0.2, 0.33, 0.46]) { p.cyl(0.01, 0.012, 0.06, 6, -0.025, 0.012, z, 0x5d6878); p.cyl(0.013, 0.013, 0.014, 6, -0.025, 0.07, z, 0xfff1c9, true); }
  [[-0.95, 0xb9a6e6], [-0.8, 0x5f9a4a], [-0.66, 0xf2a6c8], [0.12, 0xf2d24a], [0.26, 0x5f9a4a]].forEach(([a, c]) => p.sphere(0.022, Math.sin(a) * 0.34, 0.03, -0.08 + Math.cos(a) * 0.34, c, 0, 0.7));
  figure(p, -0.06, 0.36, 0x6a8a4a, Math.PI + 0.3, false, 0x2a2420);
  figure(p, -0.13, 0.44, 0xf2c23a, Math.PI - 0.2, false, 0x8a5a3a, 'cheer');
}

/**
 * Flamme qui danse au vent, posée en (x, y, z) : un cœur de braise sombre, la flamme orangée et son cœur jaune qui luisent
 * (et vacillent la nuit), deux étincelles ; le tout ondule autour de son pied
 */
function flame(x: number, y: number, z: number, s = 1) {
  const f = sway([x, y, z], [1, 0, 0.5], 0.14, 1.4);
  f.cyl(0.022 * s, 0.018 * s, 0.014 * s, 6, 0, -0.006 * s, 0, 0x3a2418);
  f.cone(0.034 * s, 0.12 * s, 6, 0, 0.004 * s, 0, 0xff8a2a, true);
  f.cone(0.02 * s, 0.08 * s, 5, 0, 0.006 * s, 0, 0xffe08a, true);
  f.add(new THREE.ConeGeometry(0.012 * s, 0.05 * s, 4), 0.02 * s, 0.07 * s, 0.01 * s, 0xff7a20, 0, true, -0.4);
  for (const [u, v, w] of [[0.012, 0.15, -0.006], [-0.01, 0.18, 0.008]]) f.add(new THREE.OctahedronGeometry(0.004 * s, 0), u * s, v * s, w * s, 0xffc060, 0, true);
}

/**
 * Éclairage de rue, d'un âge à l'autre : torche de résine plantée dans un cairn, brasero de bronze sur son trépied, lanterne
 * de fer forgé pendue à sa potence, lampadaire à gaz de fonte, lampadaire à LED
 */
function lamp(p: Parts, age: number) {
  if (age === 0) {
    // torche : cairn de pierres sèches, manche de bois noueux lié de lanières, fourche qui serre le fagot de résine, flamme
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.4; p.add(new THREE.DodecahedronGeometry(0.026 + (i % 3) * 0.006, 0), Math.cos(a) * 0.055, 0.016, Math.sin(a) * 0.055, i % 2 ? C.stone : C.darkstone, a); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 1.2; p.add(new THREE.DodecahedronGeometry(0.022, 0), Math.cos(a) * 0.028, 0.046, Math.sin(a) * 0.028, C.darkstone, a); }
    p.cyl(0.013, 0.018, 0.42, 6, 0, 0.01, 0, 0x7a5636);
    for (const [y, r] of [[0.12, 0.3], [0.27, -0.2]]) p.add(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 4).rotateZ(Math.PI / 2), 0, y, 0, 0x6a4a30, r, false, 0.5);
    for (const y of [0.18, 0.2, 0.33, 0.35]) p.cyl(0.0175, 0.0175, 0.008, 6, 0, y, 0, 0x4a3426);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.006, 0.008, 0.08, 4).translate(0, 0.04, 0), s * 0.006, 0.42, 0, 0x7a5636, 0, false, -s * 0.35);
    p.cyl(0.03, 0.02, 0.07, 6, 0, 0.42, 0, 0x5a3a24);
    for (const y of [0.44, 0.47]) p.cyl(0.031, 0.031, 0.006, 6, 0, y, 0, 0xb8945a);
    p.cyl(0.032, 0.03, 0.014, 6, 0, 0.49, 0, 0x2a1a12);
    flame(0, 0.5, 0, 1.2);
    // l'éclat sur les pierres et un rondin pour s'asseoir
    log(p, 0.14, 0.018, 0.1, 0, -0.06, 0.8, 0x8a6a48);
  } else if (age === 1) {
    // brasero : socle de marbre mouluré, trépied de bronze aux pattes de lion, vasque à godrons et sa lèvre, braises, flamme
    p.box(0.15, 0.03, 0.15, 0, 0, 0, 0xd8ccb4); p.box(0.13, 0.012, 0.13, 0, 0.03, 0, 0xeee4d0); p.box(0.11, 0.014, 0.11, 0, 0.042, 0, 0xd8ccb4);
    const bronze = 0xb8843a, patina = 0x7a9a7a;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * 6.283;
      p.add(new THREE.CylinderGeometry(0.006, 0.008, 0.27, 5).translate(0, 0.135, 0), Math.cos(a) * 0.04, 0.056, Math.sin(a) * 0.04, bronze, -a, false, 0.16);
      p.sphere(0.011, Math.cos(a) * 0.046, 0.062, Math.sin(a) * 0.046, dark(bronze, 0.8), 0, 0.8);
      p.add(new THREE.TorusGeometry(0.014, 0.003, 3, 6, Math.PI), Math.cos(a) * 0.022, 0.2, Math.sin(a) * 0.022, bronze, -a + Math.PI / 2);
    }
    p.add(new THREE.TorusGeometry(0.03, 0.004, 3, 8).rotateX(Math.PI / 2), 0, 0.15, 0, bronze);
    p.cyl(0.075, 0.03, 0.06, 10, 0, 0.3, 0, bronze);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; p.box(0.006, 0.05, 0.008, Math.cos(a) * 0.055, 0.305, Math.sin(a) * 0.055, patina, -a, false, 0); }
    p.add(new THREE.TorusGeometry(0.075, 0.007, 4, 12).rotateX(Math.PI / 2), 0, 0.36, 0, dark(bronze, 0.9));
    for (let k = 0; k < 6; k++) p.add(new THREE.DodecahedronGeometry(0.014, 0), Math.cos(k) * 0.035, 0.355, Math.sin(k) * 0.035, k % 2 ? 0xff7a2a : 0x8a2a14, k, k % 2 === 1);
    flame(-0.015, 0.36, 0.01, 1.1); flame(0.025, 0.355, -0.015, 0.8);
  } else if (age === 2) {
    // lanterne : socle de pierre, poteau de chêne équarri chanfreiné, potence de fer forgé à volute et sa jambe de force ;
    // la lanterne pend à son anneau et se balance : cage de fer, vitres de corne qui luisent, chapeau pointu, bougie
    p.box(0.1, 0.05, 0.1, 0, 0, 0, C.stone); p.box(0.08, 0.012, 0.08, 0, 0.05, 0, C.darkstone);
    p.box(0.04, 0.5, 0.04, 0, 0.06, 0, C.darkwood); p.cyl(0.03, 0.03, 0.5, 4, 0, 0.06, 0, dark(C.darkwood, 0.85), false, Math.PI / 4);
    p.pyramid(0.05, 0.04, 0.05, 0, 0.56, 0, 0x3a3436);
    const iron = 0x2e2a2c;
    p.box(0.16, 0.01, 0.01, 0.08, 0.52, 0, iron);
    p.add(new THREE.BoxGeometry(0.008, 0.13, 0.008), 0.05, 0.47, 0, iron, 0, false, -0.9);
    p.add(new THREE.TorusGeometry(0.022, 0.004, 3, 8, Math.PI * 1.5), 0.07, 0.5, 0, iron, 0, false, 0.4);
    p.add(new THREE.TorusGeometry(0.014, 0.003, 3, 8, Math.PI * 1.5), 0.115, 0.538, 0, iron, 0, false, 2.2);
    for (const y of [0.2, 0.3]) p.box(0.044, 0.008, 0.044, 0, y, 0, iron);
    const l = swing([0.15, 0.515, 0], [0, 0, 1], 0.06, 0.45);
    l.add(new THREE.TorusGeometry(0.01, 0.002, 3, 6), 0, -0.006, 0, iron);
    l.box(0.004, 0.03, 0.004, 0, -0.04, 0, iron);
    l.pyramid(0.08, 0.05, 0.08, 0, -0.07, 0, iron); l.cyl(0.006, 0.006, 0.012, 4, 0, -0.026, 0, iron);
    l.box(0.07, 0.008, 0.07, 0, -0.078, 0, iron);
    for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) l.box(0.007, 0.09, 0.007, u * 0.032, -0.168, w * 0.032, iron);
    l.box(0.058, 0.08, 0.058, 0, -0.163, 0, 0xffd890, 0, true);
    for (const r of [0, Math.PI / 2]) l.box(0.072, 0.004, 0.004, 0, -0.125, 0, iron, r);
    l.box(0.072, 0.012, 0.072, 0, -0.18, 0, iron);
    l.cone(0.02, 0.02, 4, 0, -0.2, 0, iron, false, Math.PI / 4);
  } else if (age === 3) {
    // lampadaire à gaz : socle de fonte à pans et moulures, fût cannelé à bagues, traverse de l'allumeur, lanterne à six
    // vitres qui luisent, chapeau en pagode et son fleuron, bec de gaz au cœur
    const cast = 0x2c3a34, gilt = 0xc8a24a;
    p.cyl(0.06, 0.07, 0.04, 8, 0, 0, 0, cast); p.cyl(0.045, 0.058, 0.05, 8, 0, 0.04, 0, cast); p.cyl(0.05, 0.05, 0.012, 8, 0, 0.09, 0, dark(cast, 0.8));
    p.cyl(0.026, 0.034, 0.12, 8, 0, 0.1, 0, cast);
    p.cyl(0.016, 0.022, 0.42, 8, 0, 0.22, 0, cast);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; p.box(0.004, 0.36, 0.004, Math.cos(a) * 0.019, 0.24, Math.sin(a) * 0.019, dark(cast, 1.25)); }
    for (const y of [0.22, 0.4, 0.62]) p.cyl(0.026, 0.026, 0.014, 8, 0, y, 0, y === 0.4 ? gilt : dark(cast, 0.8));
    p.box(0.14, 0.01, 0.012, 0, 0.6, 0, cast); for (const s of [-1, 1]) p.sphere(0.008, s * 0.07, 0.605, 0, cast);
    p.cyl(0.03, 0.016, 0.03, 8, 0, 0.64, 0, cast); p.cyl(0.042, 0.03, 0.012, 6, 0, 0.67, 0, cast);
    p.cyl(0.05, 0.036, 0.11, 6, 0, 0.682, 0, 0xfff1c9, true);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + Math.PI / 6; p.add(new THREE.BoxGeometry(0.005, 0.115, 0.005), Math.cos(a) * 0.043, 0.737, Math.sin(a) * 0.043, cast, 0, false, Math.cos(a) * 0.12, -Math.sin(a) * 0.12); }
    p.cyl(0.056, 0.056, 0.012, 6, 0, 0.792, 0, cast);
    p.cyl(0.012, 0.064, 0.05, 6, 0, 0.804, 0, cast); p.cyl(0.014, 0.014, 0.025, 6, 0, 0.854, 0, cast);
    p.sphere(0.012, 0, 0.885, 0, gilt);
  } else {
    // lampadaire de la ville : socle, fût à manchon sombre, crosse et tête à LED ; bannière de la fête qui flotte à sa potence,
    // suspension fleurie, corbeille
    p.cyl(0.045, 0.05, 0.03, 8, 0, 0, 0, 0x5d6168);
    p.cyl(0.02, 0.03, 0.65, 6, 0, 0, 0, C.metal); p.cyl(0.032, 0.035, 0.16, 6, 0, 0.03, 0, 0x4a5058);
    p.box(0.18, 0.025, 0.04, 0.07, 0.65, 0, C.metal); p.box(0.1, 0.02, 0.05, 0.14, 0.64, 0, 0xfaf6e6, 0, true);
    p.box(0.12, 0.014, 0.06, 0.14, 0.66, 0, 0x5d6168);
    p.box(0.07, 0.008, 0.008, -0.035, 0.52, 0, 0x5d6168);
    { const f = sway([-0.045, 0.516, 0], [1, 0, 0], 0.14, 0.9); f.box(0.055, 0.16, 0.004, -0.014, -0.165, 0, TEAM_BANNER); }
    p.box(0.008, 0.008, 0.07, 0, 0.42, 0.035, 0x5d6168); p.box(0.004, 0.04, 0.004, 0, 0.38, 0.07, 0x3c3c40);
    p.cyl(0.032, 0.02, 0.03, 8, 0, 0.35, 0.07, 0x3c4a44);
    for (let k = 0; k < 6; k++) p.sphere(0.014, Math.cos(k * 1.05) * 0.024, 0.385, 0.07 + Math.sin(k * 1.05) * 0.024, [0xf2a6c8, 0xd84a3e, 0xf2d24a][k % 3]);
    for (const a of [0.6, 2.6, 4.4]) p.box(0.006, 0.05, 0.006, Math.cos(a) * 0.03, 0.31, 0.07 + Math.sin(a) * 0.03, 0x5f9a4a);
    p.cyl(0.022, 0.019, 0.06, 8, 0, 0.06, -0.045, 0x3f6a4a); p.cyl(0.024, 0.024, 0.008, 8, 0, 0.12, -0.045, 0x2e4a38);
  }
}

/**
 * Coin de pêche de la Préhistoire : radeau de rondins, séchoir à poissons, pirogue tirée sur la berge, panier. Les âges
 * suivants sont la jetée façon maquette (pier.ts)
 */
function pier(p: Parts, age: number, o: ModelOpts) {
  // poisson pendu tête en haut : corps fuselé, queue en éventail en bas
  const fish = (x: number, y: number, z: number, c: number, ry = 0) => {
    p.add(new THREE.IcosahedronGeometry(0.026, 1).scale(0.4, 1.45, 0.85), x, y, z, c, ry);
    p.add(new THREE.ConeGeometry(0.022, 0.03, 4).scale(0.35, 1, 1).translate(0, -0.042, 0), x, y, z, c, ry);
  };
  if (age === 0) {
    // radeau de trois rondins qui s'avance sur l'eau
    for (const x of [-0.075, 0, 0.075]) p.add(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 7).rotateX(Math.PI / 2), x, 0.03, 0.5, x ? C.wood : dark(C.wood, 0.9));
    p.box(0.24, 0.025, 0.03, 0, 0.06, 0.24, C.darkwood); p.box(0.24, 0.025, 0.03, 0, 0.06, 0.76, C.darkwood);
    // séchoir en A : deux croisillons, une perche, des poissons pendus
    for (const x of [-0.2, 0.06]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.009, 0.011, 0.3, 5).translate(0, 0.15, 0), x, 0, -0.22 + s * 0.035, C.darkwood, 0, false, 0, -s * 0.22);
    p.add(new THREE.CylinderGeometry(0.009, 0.009, 0.32, 5).rotateZ(Math.PI / 2), -0.07, 0.28, -0.22, C.darkwood);
    [0xc8d4dc, 0xe8925a, 0xc8d4dc, 0xd8b28c].forEach((c, k) => fish(-0.17 + k * 0.065, 0.225, -0.22, c));
    // canne à pêche plantée au bout du radeau, la ligne dans l'eau
    p.add(new THREE.CylinderGeometry(0.004, 0.006, 0.4, 4).translate(0, 0.2, 0), 0.09, 0.05, 0.8, C.darkwood, 0, false, 0, 0.55);
    p.add(new THREE.CylinderGeometry(0.0015, 0.0015, 0.3, 3).translate(0, -0.15, 0), 0.09, 0.38, 1.02, 0xeeeeee);
    // pirogue tirée sur la berge, sa pagaie, un panier de pêche
    p.add(new THREE.IcosahedronGeometry(1, 1).scale(0.065, 0.035, 0.2), 0.24, 0.035, -0.06, dark(C.wood, 0.75));
    p.add(new THREE.IcosahedronGeometry(1, 1).scale(0.048, 0.012, 0.16), 0.24, 0.066, -0.06, dark(C.darkwood, 0.7));
    p.add(new THREE.BoxGeometry(0.012, 0.012, 0.24), 0.3, 0.02, 0.06, C.wood, 0.4); p.add(new THREE.BoxGeometry(0.05, 0.008, 0.07), 0.35, 0.02, 0.17, C.wood, 0.4);
    p.cyl(0.05, 0.038, 0.07, 8, -0.32, 0, 0.12, 0xc9a46a); p.cyl(0.052, 0.052, 0.012, 8, -0.32, 0.07, 0.12, 0x9a7452);
    fish(-0.32, 0.085, 0.12, 0xe8925a, 1.2);
    // pierres du foyer où l'on fume le poisson
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; p.sphere(0.025, 0.06 + Math.cos(a) * 0.06, 0.01, -0.02 + Math.sin(a) * 0.06, k % 2 ? C.stone : C.darkstone, 0, 0.6); }
    smoke(0.06, 0.06, -0.02, 1);
    p.box(0.03, 0.012, 0.03, 0.06, 0.004, -0.02, 0xff8a3a, 0.4, true);
    // le pêcheur assis au bout du radeau, celle qui vide les poissons sur une pierre plate ; harpons et nasse d'osier,
    // filet qui sèche sur deux piquets, arêtes, sol piétiné de la berge
    trampled(p, -0.05, -0.05, 0.3, 730);
    caveSeated(p, 0.0, 0.66, 0, 1, -0.0);
    caveFolk(p, -0.16, 0.0, 0.8, 2);
    p.cyl(0.05, 0.055, 0.02, 7, -0.08, 0, 0.06, C.stone); p.add(new THREE.IcosahedronGeometry(0.02, 0).scale(0.5, 0.4, 1.4), -0.08, 0.026, 0.06, 0xc8d4dc, 0.6);
    for (const x of [-0.42, -0.38]) {
      p.add(new THREE.CylinderGeometry(0.004, 0.005, 0.36, 4).translate(0, 0.18, 0), x, 0, -0.06, C.wood, 0.3, false, 0.15, 0);
      p.add(new THREE.ConeGeometry(0.008, 0.03, 4).translate(0, 0.37, 0), x, 0, -0.06, BONE, 0.3, false, 0.15, 0);
    }
    p.add(new THREE.CylinderGeometry(0.03, 0.045, 0.12, 8, 1, true).rotateZ(Math.PI / 2), -0.3, 0.045, -0.36, 0xb8945a, 0.4);
    for (const x of [0.22, 0.42]) pole(p, 0.006, 0.2, x, -0.38, C.darkwood);
    p.box(0.2, 0.13, 0.004, 0.32, 0.06, -0.38, 0x8a7a5a);
    for (let k = 0; k < 4; k++) p.box(0.2, 0.003, 0.006, 0.32, 0.075 + k * 0.03, -0.376, 0x6a5a40);
    for (let k = 0; k < 2; k++) p.add(new THREE.BoxGeometry(0.05, 0.003, 0.012), -0.2 + k * 0.03, 0.006, 0.18, BONE, k);
    return;
  }
}

const cache = new Map<string, Model>();

/** Poteau du barbier : rayures rouges et bleues en hélice sur fond blanc, qui tournent sur elles-mêmes ; coiffes dorées, potence au mur */
function barberPole(p: Parts, x: number, y: number, z: number, h: number) {
  p.cyl(0.026, 0.026, 0.018, 8, x, y - 0.018, z, C.gold);
  p.cyl(0.026, 0.026, 0.018, 8, x, y + h, z, C.gold);
  p.sphere(0.02, x, y + h + 0.03, z, C.gold);
  for (const t of [0.2, 0.8]) p.box(0.01, 0.01, 0.05, x, y + h * t, z - 0.03, C.metal);
  const sp = spinner([x, y, z], [0, 1, 0], 1.8), n = Math.round(h / 0.009), dh = h / n;
  sp.cyl(0.019, 0.019, h, 10, 0, 0, 0, C.white);
  for (let i = 0; i < n; i++) for (const [c, o] of [[0xd84a3e, 0], [0x3c6ab8, Math.PI]] as [number, number][]) {
    const a = i * 0.42 + o;
    sp.box(0.014, dh + 0.003, 0.006, Math.sin(a) * 0.0195, i * dh, Math.cos(a) * 0.0195, c, a);
  }
}

/** Petit personnage figé (client, barbier) : jambes, buste, tête et cheveux ; `sit` : assis ; `up` : posé plus haut (quai, estrade) */
function figure(p: Parts, x: number, z: number, body: number, ry = 0, sit = false, hair = 0x4a3426, pose: Pose = 'idle', up = 0) {
  // dans un modèle agrandi : à la taille des habitants
  if (lifeK !== 1 && !lifeIn) { lifeSize(p, x, up, z, () => figure(p, x, z, body, ry, sit, hair, pose, up)); return; }
  const c = Math.cos(ry), s = Math.sin(ry), P = (u: number, w: number): [number, number] => [x + u * c + w * s, z - u * s + w * c];
  const y0 = (sit ? 0.07 : 0.012) + up;
  // dans une partie mahina : teint, cheveux et tenue des Mahina de l'âge (figCiv.ts) ; le pagne ou le sulu sur les hanches
  const m = mahinaLook(x, z, body, hair, undefined);
  const skin = m?.skin ?? 0xe8b894, legs = m?.legs ?? 0x3c3c48, torso = m?.torso ?? body, arm = m?.arm ?? body;
  hair = m?.hair ?? hair;
  const lap = m?.wrap ?? legs;
  const wrap = (q: Parts) => { if (m?.wrap != null && !sit) { const [px, pz] = P(0, 0); q.box(0.058, m.long ? 0.05 : 0.032, 0.038, px, 0.012 + up + (m.long ? 0.022 : 0.042), pz, m.wrap, ry); } };
  const extras = (q: Parts) => {
    if (!m) return;
    const hy = y0 + (sit ? 0.112 : 0.172);
    if (m.bun) { const [bx, bz] = P(0, -0.014); q.box(0.018, 0.016, 0.016, bx, hy + 0.004, bz, hair, ry); }
    if (m.flower !== null) { const [fx, fz] = P(0.019, 0.004); q.box(0.01, 0.01, 0.01, fx, hy - 0.008, fz, m.flower, ry); }
  };
  if (p !== mainParts) {
    if (!sit) for (const u of [-0.014, 0.014]) { const [px, pz] = P(u, 0); p.box(0.02, 0.07, 0.022, px, 0.012 + up, pz, legs, ry); }
    else { const [px, pz] = P(0, 0.03); p.box(0.05, 0.02, 0.06, px, 0.07 + up, pz, lap, ry); }
    wrap(p);
    { const [px, pz] = P(0, 0); p.box(0.055, 0.07, 0.035, px, y0 + (sit ? 0.01 : 0.07), pz, torso, ry); }
    { const [px, pz] = P(0, 0); p.box(0.032, 0.032, 0.032, px, y0 + (sit ? 0.085 : 0.145), pz, skin, ry); p.box(0.034, 0.012, 0.034, px, y0 + (sit ? 0.112 : 0.172), pz, hair, ry); extras(p); }
    return;
  }
  // chacun à son rythme : il discute en gesticulant, lève le bras, ou se balance d'un pied sur l'autre
  const right: V3 = [c, 0, -s], fwd: V3 = [s, 0, c];
  const h = hash2(Math.round(x * 97 + 500), Math.round(z * 89 + 500), 23), ph = h * 6.28, f = 0.35 + h * 0.4;
  const run = pose === 'run', cheer = pose === 'cheer', fq = run ? 1.5 + h * 0.4 : cheer ? 1.2 + h * 0.6 : f, bob = run ? 0.012 : 0;
  // jambes
  if (!sit) for (const [i, u] of [[0, -0.014], [1, 0.014]]) {
    const [px, pz] = P(u, 0);
    const leg = (q: Parts) => q.box(0.02, 0.07, 0.022, px, 0.012 + up, pz, legs, ry);
    if (run) animPart(leg, [px, 0.082 + up, pz], right, 0.55, fq, ph + i * Math.PI, bob); else leg(p);
  } else { const [px, pz] = P(0, 0.03); p.box(0.05, 0.02, 0.06, px, 0.07 + up, pz, lap, ry); }
  // corps et tête : il se balance (de côté debout, d'avant en arrière assis)
  const [tx, tz] = P(0, 0), ysh = y0 + (sit ? 0.075 : 0.135);
  animPart((q) => {
    wrap(q);
    q.box(0.055, 0.07, 0.035, tx, y0 + (sit ? 0.01 : 0.07), tz, torso, ry);
    q.box(0.032, 0.032, 0.032, tx, y0 + (sit ? 0.085 : 0.145), tz, skin, ry);
    q.box(0.034, 0.012, 0.034, tx, y0 + (sit ? 0.112 : 0.172), tz, hair, ry);
    extras(q);
  }, [tx, y0, tz], sit ? right : fwd, run ? 0.04 : sit ? 0.05 : 0.045, fq, ph, bob);
  // bras : pendants (ils gesticulent en parlant), levés pour acclamer ou saluer, ou qui battent la course
  const talk = !run && !cheer && h < 0.5, wave = !run && !cheer && !sit && h > 0.82;
  for (const [i, u] of [[0, -0.037], [1, 0.037]]) {
    const [ax, az] = P(u, 0), up = cheer || (wave && i === 1);
    animPart((q) => {
      if (up) { q.box(0.016, 0.06, 0.018, ax, ysh, az, arm, ry); q.box(0.018, 0.018, 0.02, ax, ysh + 0.058, az, skin, ry); }
      else { q.box(0.016, 0.055, 0.018, ax, ysh - 0.055, az, arm, ry); q.box(0.018, 0.018, 0.02, ax, ysh - 0.07, az, skin, ry); }
    }, [ax, ysh, az], up ? fwd : right, run ? 0.75 : up ? 0.35 : talk && i === 1 ? 0.45 : 0.07, run ? fq : up ? fq * 1.4 : talk ? 0.9 + h : f, ph + (run ? (i ? 0 : Math.PI) : i * 0.9), bob);
  }
}

/**
 * Coiffeur (1 case) : échoppe du barbier romain sous son auvent (le client assis sous son linge, le barbier au rasoir), boutique
 * du barbier-chirurgien à colombages et son bassin de cuivre pendu, salon de barbier en brique à vitrine et store rayé, salon
 * de coiffure vitré à l'enseigne de néon ; dès le Moyen Âge, le poteau rayé tourne à côté de la porte
 */
function barber(p: Parts, age: number) {
  sink(0.012);
  if (age <= 1) {
    p.box(0.62, 0.32, 0.42, 0, 0.012, -0.2, C.cream);
    roof(p, 0, 0.332, -0.2, { w: 0.62, d: 0.42, h: 0.15, color: C.terracotta, wall: C.cream, tiles: true });
    p.box(0.38, 0.24, 0.02, 0, 0.012, 0.012, 0x5a4434);
    for (const x of [-0.25, 0.25]) column(p, x, 0.2, 0.26, 0.012, 0.018);
    p.add(new THREE.BoxGeometry(0.58, 0.012, 0.24), 0, 0.27, 0.12, 0xd8c09a, 0, false, 0, 0.28);
    for (let k = 0; k < 7; k++) p.add(new THREE.BoxGeometry(0.08, 0.012, 0.02), -0.24 + k * 0.08, 0.238, 0.235, k % 2 ? 0xd8c09a : 0xb8322c);
    // sol de mosaïque en damier sous l'auvent
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) p.box(0.078, 0.003, 0.068, -0.24 + i * 0.08, 0.012, 0.05 + j * 0.07, (i + j) % 2 ? 0x2f3a44 : 0xf2ead8);
    // enseigne peinte au-dessus de l'entrée, miroir de bronze poli, étagère des rasoirs et des peignes
    p.box(0.3, 0.04, 0.008, 0, 0.255, 0.016, 0xf2e2b8); for (let k = 0; k < 9; k++) p.box(0.018, 0.02, 0.004, -0.11 + k * 0.028, 0.265, 0.021, 0x8a3a2a);
    p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 12).rotateX(Math.PI / 2), -0.25, 0.17, 0.016, C.gold); p.box(0.01, 0.05, 0.006, -0.25, 0.09, 0.016, dark(C.gold, 0.7));
    p.box(0.1, 0.008, 0.03, 0.25, 0.15, 0.026, C.wood);
    for (let k = 0; k < 4; k++) p.box(0.006, 0.03 + (k % 2) * 0.01, 0.01, 0.215 + k * 0.022, 0.158, 0.026, k % 2 ? C.metal : 0xe8dcc0);
    // le client assis sur son tabouret, drapé de blanc ; le barbier lui rase la joue ; des mèches tombées par terre
    p.cyl(0.03, 0.035, 0.07, 6, 0.04, 0.012, 0.13, C.wood);
    figure(p, 0.04, 0.13, C.white, 0, true);
    p.box(0.075, 0.06, 0.06, 0.04, 0.03, 0.15, C.white);
    figure(p, -0.06, 0.12, 0xb8322c, Math.PI / 2);
    p.box(0.028, 0.006, 0.008, -0.015, 0.16, 0.13, C.metal);
    for (let i = 0; i < 10; i++) p.box(0.012, 0.002, 0.004, 0.04 + Math.cos(i * 2.2) * 0.07, 0.016, 0.13 + Math.sin(i * 2.2) * 0.05, 0x4a3426, i);
    // brasero et chaudron d'eau chaude, bassin sur sa table
    p.cyl(0.028, 0.018, 0.05, 6, 0.16, 0.012, 0.05, 0x3c3c40); p.cyl(0.024, 0.024, 0.006, 6, 0.16, 0.062, 0.05, C.flame, true);
    p.cyl(0.02, 0.016, 0.028, 8, 0.16, 0.068, 0.05, dark(C.gold, 0.85));
    p.box(0.08, 0.06, 0.06, 0.2, 0.012, 0.17, C.wood); p.cyl(0.03, 0.022, 0.02, 8, 0.2, 0.072, 0.17, C.gold);
    // serviettes qui sèchent sur une corde tendue entre la colonne et le mur
    p.box(0.004, 0.004, 0.19, -0.25, 0.225, 0.105, 0x9a8a70);
    for (const [z, c] of [[0.06, C.white], [0.11, 0xd8c09a], [0.16, C.white]] as [number, number][]) p.box(0.008, 0.06, 0.04, -0.25, 0.165, z, c);
    p.sphere(0.04, -0.36, 0.06, 0.28, C.terracotta, 0, 1.4); p.cyl(0.012, 0.02, 0.04, 6, -0.36, 0.1, 0.28, C.terracotta);
    p.box(0.24, 0.02, 0.07, 0.3, 0.06, 0.36, C.stone); for (const d of [-0.09, 0.09]) p.box(0.04, 0.05, 0.06, 0.3 + d, 0.012, 0.36, C.darkstone);
    figure(p, 0.3, 0.36, 0x6a8ac8, Math.PI, true);
    // on attend son tour en refaisant le monde : un autre client assis, un voisin debout, le chien couché
    figure(p, 0.22, 0.36, 0xd8a03a, Math.PI, true, 0x8a5a3a);
    figure(p, 0.12, 0.42, 0x86c4b8, -Math.PI / 2);
    p.box(0.07, 0.025, 0.03, -0.02, 0.012, 0.4, 0xa87a50); p.box(0.03, 0.03, 0.028, 0.03, 0.02, 0.4, 0xa87a50); p.box(0.012, 0.012, 0.03, -0.065, 0.02, 0.4, 0xa87a50);
    // plantes en pot de part et d'autre de l'échoppe, cruche d'eau
    for (const x of [-0.42, 0.42]) { p.cyl(0.03, 0.022, 0.05, 7, x, 0.012, 0.06, C.terracotta); p.sphere(0.045, x, 0.1, 0.06, C.darkgreen, 0, 0.9); }
    p.cyl(0.018, 0.024, 0.05, 7, -0.3, 0.012, 0.32, C.terracotta); p.cyl(0.008, 0.012, 0.02, 6, -0.3, 0.062, 0.32, C.terracotta);
  } else if (age === 2) {
    p.box(0.6, 0.24, 0.44, 0, 0.012, -0.18, C.stone);
    stones(p, 0, 0.042, 0.6, 0.012, 0.25, 0, C.darkstone, 0.55, 203);
    p.box(0.64, 0.22, 0.48, 0, 0.252, -0.18, C.cream);
    timbers(p, 0, 0.062, 0.64, 0.262, 0.47, 0, 4);
    roof(p, 0, 0.472, -0.18, { w: 0.64, d: 0.48, h: 0.26, color: 0x7a5a4a, wall: C.cream, courses: true });
    windows(p, [-0.17], 0.08, 0.052, 0.12, 0.1); windows(p, [-0.18, 0.18], 0.31, 0.072, 0.07, 0.08);
    p.box(0.1, 0.19, 0.02, 0.13, 0.012, 0.052, C.door);
    // enseigne : le bassin de cuivre pendu à sa potence
    p.box(0.012, 0.012, 0.16, 0.26, 0.42, 0.13, C.darkwood);
    {
      const f = sway([0.26, 0.42, 0.19], [0, 0, 1], 0.22, 0.7);
      for (const d of [-0.03, 0.03]) f.box(0.003, 0.04, 0.003, d, -0.04, 0, 0x3c3c40);
      f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.008, 12).rotateX(Math.PI / 2), 0, -0.08, 0, C.gold);
      f.add(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8).rotateX(Math.PI / 2), 0, -0.105, 0, dark(C.gold, 0.8));
    }
    barberPole(p, -0.3, 0.04, 0.1, 0.22);
    p.box(0.22, 0.02, 0.07, -0.05, 0.06, 0.32, C.wood); for (const d of [-0.08, 0.08]) p.box(0.02, 0.05, 0.06, -0.05 + d, 0.012, 0.32, C.darkwood);
    p.cyl(0.035, 0.03, 0.05, 8, 0.36, 0.012, 0.3, C.darkwood); waterPool(p, 0.36, 0.06 + 0.004, 0.3, 0.031, 8, false);
  } else if (age === 3) {
    const brick = 0xb4685c;
    p.box(0.66, 0.48, 0.46, 0, 0.012, -0.18, brick);
    stones(p, 0, 0.052, 0.66, 0.012, 0.49, 0, dark(brick, 0.86), 0.45, 204);
    for (const y of [0.26, 0.48]) p.box(0.68, 0.025, 0.48, 0, y, -0.18, C.cream);
    roof(p, 0, 0.49, -0.18, { w: 0.66, d: 0.46, h: 0.16, color: C.slate, wall: brick, courses: true });
    // devanture de bois peint : vitrine, porte vitrée, bandeau aux lettres d'or
    p.box(0.5, 0.24, 0.012, -0.03, 0.012, 0.056, 0x2f4a3e);
    p.box(0.3, 0.16, 0.012, -0.09, 0.05, 0.064, C.glass, 0, true);
    p.box(0.08, 0.19, 0.012, 0.15, 0.012, 0.064, C.glass, 0, true);
    p.box(0.52, 0.04, 0.016, -0.03, 0.225, 0.064, 0x2f4a3e); for (let k = 0; k < 7; k++) p.box(0.025, 0.02, 0.006, -0.18 + k * 0.045, 0.234, 0.074, C.gold);
    windows(p, [-0.18, 0.18], 0.31, 0.052, 0.08, 0.11, C.cream);
    for (let k = 0; k < 7; k++) p.add(new THREE.BoxGeometry(0.075, 0.01, 0.13), -0.255 + k * 0.075, 0.25, 0.12, k % 2 ? C.white : 0xc85a4e, 0, false, 0, 0.45);
    barberPole(p, 0.28, 0.05, 0.08, 0.18);
    p.box(0.22, 0.02, 0.07, -0.1, 0.06, 0.3, C.darkwood); for (const d of [-0.08, 0.08]) p.box(0.02, 0.05, 0.06, -0.1 + d, 0.012, 0.3, 0x3c3c40);
    figure(p, -0.1, 0.3, 0x5a6a8a, Math.PI, true, 0x2a2a2e);
    p.cyl(0.035, 0.03, 0.06, 7, 0.36, 0.012, 0.3, C.terracotta); p.sphere(0.045, 0.36, 0.1, 0.3, C.darkgreen, 0, 0.9);
  } else {
    const wall = 0xf1d4cc, trim = 0xffffff;
    p.box(0.66, 0.56, 0.46, 0, 0.012, -0.18, wall);
    p.box(0.68, 0.03, 0.48, 0, 0.572, -0.18, trim);
    p.box(0.68, 0.02, 0.48, 0, 0.3, -0.18, trim);
    // grande vitrine : miroirs et fauteuils éclairés derrière, montants fins, porte vitrée
    p.box(0.54, 0.24, 0.012, -0.03, 0.03, 0.056, C.glass, 0, true);
    for (const x of [-0.3, -0.12, 0.06, 0.24]) p.box(0.012, 0.25, 0.016, x, 0.025, 0.062, 0xd8d6d0);
    // enseigne de néon : les ciseaux (deux anneaux, deux lames croisées) et le bandeau
    p.box(0.46, 0.06, 0.012, -0.03, 0.31, 0.058, 0x3a3440);
    for (const x of [-0.2, -0.15]) p.add(new THREE.TorusGeometry(0.016, 0.004, 4, 10), x, 0.34, 0.068, 0xff7ab8, 0, true);
    for (const r of [0.6, -0.6]) p.add(new THREE.BoxGeometry(0.07, 0.006, 0.004), -0.12, 0.34, 0.068, 0xff7ab8, 0, true, r);
    for (let k = 0; k < 5; k++) p.box(0.03, 0.022, 0.004, -0.02 + k * 0.045, 0.325, 0.066, 0x9ae8ff, 0, true);
    windows(p, [-0.2, 0.0, 0.2], 0.38, 0.052, 0.1, 0.13, trim);
    barberPole(p, 0.3, 0.06, 0.08, 0.2);
    // banc, plantes, trottinette
    p.box(0.22, 0.02, 0.07, -0.12, 0.06, 0.3, C.white); for (const d of [-0.08, 0.08]) p.box(0.02, 0.05, 0.06, -0.12 + d, 0.012, 0.3, C.metal);
    for (const x of [-0.4, 0.4]) { p.cyl(0.035, 0.03, 0.07, 7, x, 0.012, 0.14, 0xe8e4dc); p.sphere(0.05, x, 0.12, 0.14, C.darkgreen, 0, 1.1); }
    p.box(0.012, 0.012, 0.12, 0.2, 0.02, 0.34, 0x3c7fd8); p.box(0.008, 0.12, 0.008, 0.2, 0.02, 0.4, 0x3c3c40); p.box(0.06, 0.008, 0.008, 0.2, 0.14, 0.4, 0x3c3c40);
    // porte vitrée et sa poignée, store droit au-dessus de la vitrine, lambrequin
    p.box(0.15, 0.235, 0.006, 0.15, 0.025, 0.065, 0x7a9aac); p.box(0.006, 0.05, 0.008, 0.09, 0.12, 0.07, C.metal);
    p.add(new THREE.BoxGeometry(0.58, 0.01, 0.12), -0.03, 0.282, 0.115, 0x3a3440, 0, false, 0, 0.25); p.box(0.58, 0.026, 0.006, -0.03, 0.255, 0.173, 0x3a3440);
    for (let k = 0; k < 8; k++) p.box(0.03, 0.004, 0.004, -0.27 + k * 0.07, 0.268, 0.177, 0xf1d4cc);
    // l'étage : garde-corps devant les fenêtres, jardinières fleuries ; climatiseur au flanc, parabole et ventilation sur le toit
    for (const x of [-0.2, 0.0, 0.2]) {
      p.box(0.14, 0.006, 0.006, x, 0.43, 0.082, 0x3c3c40); for (let k = 0; k < 5; k++) p.box(0.004, 0.05, 0.004, x - 0.06 + k * 0.03, 0.38, 0.082, 0x3c3c40);
      p.box(0.12, 0.02, 0.025, x, 0.432, 0.09, 0xe8e4dc); for (let k = 0; k < 4; k++) p.sphere(0.012, x - 0.045 + k * 0.03, 0.458, 0.09, [0xff7ab8, C.white, 0xd84a3e, 0xf2c23a][k], 0, 0.8);
    }
    p.box(0.04, 0.06, 0.09, 0.35, 0.36, -0.22, 0xe8eaee); p.add(new THREE.CylinderGeometry(0.022, 0.022, 0.004, 10).rotateZ(Math.PI / 2), 0.372, 0.39, -0.22, 0x5d6168);
    hvac(p, 0.14, 0.602, -0.3, 0.12);
    p.cyl(0.004, 0.006, 0.06, 4, -0.2, 0.602, -0.34, C.metal); p.add(new THREE.SphereGeometry(0.045, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(0.9), -0.2, 0.66, -0.33, C.white);
    // chevalet des tarifs sur le trottoir, la coiffeuse sur le pas de la porte, le client qui attend sur le banc
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.07, 0.1, 0.006).translate(0, 0.05, 0), 0.02, 0.012, 0.2 + s * 0.012, 0x2e3438, 0, false, 0, -s * 0.22);
    for (let k = 0; k < 3; k++) p.box(0.04, 0.004, 0.004, 0.02, 0.05 + k * 0.022, 0.228, C.white);
    figure(p, 0.15, 0.12, 0x2a2a2e, 0.4, false, 0xd8a03a);
    seated(p, -0.16, 0.08, 0.3, 0, 0x6a8a4a, 0x4a3426);
  }
  // le dos et les côtés de l'échoppe : fenêtres, descentes d'eau, lierre
  if (age <= 1) dressBack(p, 1, 0, -0.2, 0.62, 0.42, 0.012, 0.33, 41, 2, 0.5);
  else if (age === 2) dressBack(p, 2, 0, -0.18, 0.6, 0.44, 0.012, 0.25, 42, 2, 0.5);
  else dressBack(p, age, 0, -0.18, 0.66, 0.46, 0.012, age === 3 ? 0.49 : 0.572, 43, age === 3 ? 2 : -1, 0.5);
  // devant l'échoppe : pavés (puis dalles, puis carrelage), clients qui attendent, pots de fleurs, un vélo à l'âge moderne
  if (age === 2) {
    cobbles(p, -0.46, 0.08, 0.46, 0.46, 0xc8bba2, 0.012, 201, 0.07, 0.05);
    figure(p, 0.3, 0.3, 0x6a8a4a, -2.4); figure(p, 0.18, 0.4, 0x8a5a8a, 2.6, false, 0xc8a070);
    for (const x of [-0.4, 0.42]) { p.cyl(0.03, 0.022, 0.05, 7, x, 0.012, 0.1, C.terracotta); p.sphere(0.04, x, 0.09, 0.1, C.darkgreen, 0, 0.9); }
  } else if (age >= 3) {
    cobbles(p, -0.46, 0.1, 0.46, 0.46, age >= 4 ? 0xd8d4cc : 0xc0bcb4, 0.012, 202, 0.14, 0.11);
    figure(p, 0.28, 0.36, age >= 4 ? 0xd8786c : 0x3c3c48, Math.PI, false, 0x4a3426);
    if (age === 3) lampPost(p, -0.4, 0.4, 0.32);
    else {
      for (const s of [-1, 1]) p.add(new THREE.TorusGeometry(0.035, 0.006, 4, 12), -0.3 + s * 0.045, 0.047, 0.36, 0x2a2a2e, Math.PI / 2);
      p.box(0.1, 0.006, 0.006, -0.3, 0.07, 0.36, 0xd84a3e, Math.PI / 2);
    }
  }
}

/** Anneau elliptique couché (lignes d'une piste, bordures) : demi-axes rx, rz, épaisseur w, à la hauteur y */
function ellipseRing(p: Parts, rx: number, rz: number, y: number, w: number, color: number, x = 0, z = 0) {
  p.add(new THREE.TorusGeometry(1, w, 3, 48).rotateX(Math.PI / 2).scale(rx, 1, rz), x, y, z, color);
}

/**
 * Avion de ligne, nez vers +z, posé à y (roues au sol), à l'échelle S : fuselage blanc à liseré bleu, rangée de hublots
 * allumés, pare-brise du poste de pilotage, portes ; ailes en flèche et leurs winglets, volets, deux réacteurs sous les
 * ailes (nacelle, soufflante sombre, pylône) ; dérive en flèche aux couleurs du village, plan fixe ; train d'atterrissage ;
 * feux de position rouge et vert, feu à éclats blanc, gyrophare rouge
 */
export function airliner(p: Parts, x: number, y: number, z: number, ry = 0, S = 1.75) {
  const q = new Parts(), W = 0xf4f2ee, BLUE = 0x3a6ab8, GREY = 0xc8ccd2;
  const A = (g: THREE.BufferGeometry, u: number, v: number, w: number, color: number, glow: boolean | 'neon' = false) => q.add(g, u, v, w, color, 0, glow);
  // le fuselage, le nez, le cône de queue relevé, le ventre
  A(new THREE.CylinderGeometry(0.05, 0.05, 0.56, 12).rotateX(Math.PI / 2), 0, 0.1, 0, W);
  A(new THREE.SphereGeometry(0.05, 12, 6).scale(1, 0.95, 1.8), 0, 0.098, 0.28, W);
  A(new THREE.CylinderGeometry(0.05, 0.016, 0.2, 12).rotateX(-Math.PI / 2 + 0.12), 0, 0.112, -0.37, W);
  A(new THREE.CylinderGeometry(0.046, 0.046, 0.4, 10).rotateX(Math.PI / 2).scale(1, 0.6, 1), 0, 0.078, 0.02, GREY);
  // le liseré bleu, les hublots qui s'allument, le pare-brise, les portes
  for (const s of [-1, 1]) {
    A(new THREE.BoxGeometry(0.004, 0.012, 0.62), s * 0.05, 0.088, -0.02, BLUE);
    for (let k = 0; k < 14; k++) A(new THREE.BoxGeometry(0.004, 0.011, 0.012), s * 0.0505, 0.112, -0.24 + k * 0.034, 0xcfe2f0, true);
    A(new THREE.BoxGeometry(0.03, 0.014, 0.022), s * 0.026, 0.125, 0.355, 0x2a3440);
    for (const w of [0.24, -0.27]) { A(new THREE.BoxGeometry(0.004, 0.05, 0.026), s * 0.0505, 0.08, w, 0xb8bcc2); A(new THREE.BoxGeometry(0.005, 0.006, 0.006), s * 0.0505, 0.1, w + 0.008, 0x8a8f96); }
  }
  A(new THREE.BoxGeometry(0.05, 0.016, 0.02), 0, 0.132, 0.345, 0x2a3440);
  // les ailes en flèche : le plan, le bord d'attaque clair, les volets, les winglets et leurs feux
  for (const s of [-1, 1]) {
    const wing = (g: THREE.BufferGeometry) => g.translate(s * 0.19, 0, 0).rotateY(s * 0.42);
    A(wing(new THREE.BoxGeometry(0.36, 0.012, 0.11)), 0, 0.072, 0.03, 0xe4e2dc);
    A(wing(new THREE.BoxGeometry(0.34, 0.014, 0.018).translate(0, 0, 0.055)), 0, 0.072, 0.03, 0xf4f4f4);
    A(wing(new THREE.BoxGeometry(0.2, 0.006, 0.03).translate(-s * 0.04, 0.008, -0.05)), 0, 0.072, 0.03, 0xb8bcc2);
    const tx = s * 0.36 * Math.cos(0.42), tz = 0.03 - 0.36 * Math.sin(0.42);
    A(new THREE.BoxGeometry(0.006, 0.05, 0.04).translate(0, 0.025, 0), tx, 0.078, tz, BLUE);
    A(new THREE.BoxGeometry(0.012, 0.01, 0.012), tx, 0.078, tz + 0.02, s > 0 ? 0x3aff7a : 0xff4a3a, true);
    // le réacteur : nacelle, soufflante, cône d'échappement, pylône
    const ex = s * 0.15, ez = 0.13 - 0.15 * Math.tan(0.42);
    A(new THREE.CylinderGeometry(0.03, 0.026, 0.13, 10).rotateX(Math.PI / 2), ex, 0.04, ez, 0xd8dce2);
    A(new THREE.CylinderGeometry(0.031, 0.031, 0.012, 10).rotateX(Math.PI / 2), ex, 0.04, ez + 0.06, GREY);
    A(new THREE.CircleGeometry(0.025, 10), ex, 0.04, ez + 0.067, 0x2a2e36);
    A(new THREE.ConeGeometry(0.016, 0.04, 8).rotateX(-Math.PI / 2), ex, 0.04, ez - 0.08, 0x6a6e74);
    A(new THREE.BoxGeometry(0.008, 0.03, 0.08), ex, 0.06, ez - 0.01, 0xd8dce2);
  }
  // l'empennage : dérive en flèche aux couleurs du village, plan fixe, feu à éclats
  A(new THREE.BoxGeometry(0.012, 0.15, 0.1).translate(0, 0.075, 0).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, -0.6, 0)), 0, 0.13, -0.36, BLUE);
  A(new THREE.BoxGeometry(0.013, 0.03, 0.08).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, -0.6, 0)), 0, 0.22, -0.4, 0xe8c66a);
  for (const s of [-1, 1]) A(new THREE.BoxGeometry(0.13, 0.008, 0.06).translate(s * 0.065, 0, 0).rotateY(s * 0.5), 0, 0.12, -0.4, 0xe4e2dc);
  A(new THREE.BoxGeometry(0.01, 0.01, 0.01), 0, 0.12, -0.475, 0xffffff, true);
  // le train : roues sous le nez et sous les ailes, jambes
  A(new THREE.BoxGeometry(0.008, 0.04, 0.008), 0, 0.02, 0.24, 0x3c3c40);
  A(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 8).rotateZ(Math.PI / 2), 0, 0.012, 0.24, 0x1e1e22);
  for (const s of [-1, 1]) {
    A(new THREE.BoxGeometry(0.01, 0.05, 0.01), s * 0.06, 0.025, -0.02, 0x3c3c40);
    for (const w of [-0.035, -0.005]) A(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 8).rotateZ(Math.PI / 2), s * 0.06, 0.016, w, 0x1e1e22);
  }
  // les gyrophares rouges, dessus et dessous
  A(new THREE.BoxGeometry(0.012, 0.008, 0.012), 0, 0.154, 0.02, 0xff4a3a, true);
  A(new THREE.BoxGeometry(0.012, 0.008, 0.012), 0, 0.05, -0.08, 0xff4a3a, true);
  const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(S, S, S));
  for (const g of q.body) { g.applyMatrix4(m); g.computeVertexNormals(); p.body.push(g); }
  for (const g of q.glow) { g.applyMatrix4(m); g.computeVertexNormals(); p.glow.push(g); }
}
/**
 * Navire marchand de l'époque, proue vers +z, ligne de flottaison à y = 0 : cogue à voile carrée rayée et châteaux crénelés
 * (Moyen Âge), vapeur à coque noire, ligne de flottaison rouge, hublots, passerelle blanche, haute cheminée rayée, mâts de
 * charge, canots sur leurs bossoirs (âge industriel), porte-conteneurs à bulbe, château blanc à la poupe et ses piles de
 * conteneurs (époque moderne) ; renvoie le haut de sa cheminée
 */
export function freighter(p: Parts, age: number, ours = true): [number, number, number] | null {
  // (une partie mahina : leur navire de l'époque, voir civShips.ts)
  if (ours && currentCiv() === 'polynesiens') return civFreighter(p, age);
  /** coque effilée : pont de largeur w, profondeur d sous la flottaison, longueur L ; proue en pointe, poupe arrondie */
  const hull = (w: number, d: number, L: number, top: number, color: number, band: number | null, deck: number) => {
    // flancs droits au-dessus, carène plus étroite en dessous
    p.add(new THREE.BoxGeometry(w, top + d * 0.45, L), 0, (top - d * 0.45) / 2, 0, color);
    p.add(new THREE.BoxGeometry(w * 0.66, d * 0.6, L * 0.96), 0, -d * 0.7, 0, color);
    // la proue en coin, la poupe arrondie
    p.add(new THREE.ConeGeometry(w * 0.71, w, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, (d + top) / w, 1), 0, (top - d) / 2, L / 2 + w / 2 - 0.01, color);
    p.add(new THREE.CylinderGeometry(w / 2 * 0.7, w / 2 * 0.5, d + top, 10, 1, false, Math.PI / 2, Math.PI), 0, (top - d) / 2, -L / 2, color);
    if (band !== null) p.box(w * 1.01, 0.03, L, 0, -0.035, 0, band);
    p.box(w * 0.94, 0.012, L + w * 0.3, 0, top, 0, deck);
  };
  if (age <= 1) {
    // birème (Antiquité) : coque longue et basse, éperon de bronze, œil peint, deux rangs de rames, mât à voile carrée crème
    // rayée d'ocre, poupe relevée en volute (aphlaste), deux rames-gouvernails, bordage de boucliers ronds
    hull(0.18, 0.08, 0.5, 0.06, 0x6e4a32, 0x2e2a28, 0xa8845c);
    for (let k = 0; k < 3; k++) p.box(0.185, 0.007, 0.52, 0, -0.04 + k * 0.03, 0, dark(0x6e4a32, 0.84 - k * 0.05));
    // l'éperon de bronze à la proue, à fleur d'eau ; l'œil peint de chaque côté
    p.add(new THREE.ConeGeometry(0.03, 0.14, 5).rotateX(Math.PI / 2), 0, -0.02, 0.4, 0xb08a3a);
    for (const s of [-1, 1]) { p.sphere(0.018, s * 0.093, 0.03, 0.3, C.white, 0, 0.5); p.sphere(0.009, s * 0.097, 0.03, 0.305, 0x1e1e22, 0, 0.6); }
    // la proue qui se relève, la poupe en volute (aphlaste) et sa petite cabine
    p.add(new THREE.BoxGeometry(0.05, 0.12, 0.04), 0, 0.09, 0.34, 0x6e4a32, 0, false, 0, 0.5);
    for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.03, 0.05, 0.03), 0, 0.12 + k * 0.035, -0.29 - k * 0.012 + (k > 2 ? 0.04 : 0), dark(0x6e4a32, 1 - k * 0.04), 0, false, 0, -0.3 + k * 0.45);
    p.box(0.12, 0.05, 0.09, 0, 0.065, -0.2, 0x8a6040); p.box(0.13, 0.01, 0.1, 0, 0.115, -0.2, 0xb04a32);
    // deux rangs de rames, de chaque bord, qui plongent dans l'eau
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
      const z = -0.12 + k * 0.055;
      for (const [y, r] of [[0.045, 0.62], [0.015, 0.5]] as number[][]) {
        const len = 0.17;
        p.add(new THREE.BoxGeometry(0.006, 0.006, len).rotateY(Math.PI / 2).rotateZ(-s * r).translate(s * (0.09 + (len / 2) * Math.cos(r)), y - (len / 2) * Math.sin(r), z), 0, 0, 0, 0x8a6a4a);
      }
    }
    // les boucliers ronds le long du bordage
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) p.add(new THREE.CylinderGeometry(0.018, 0.018, 0.005, 8).rotateZ(Math.PI / 2), s * 0.094, 0.075, -0.1 + k * 0.06, k % 2 ? 0xb8322c : 0xd8b860);
    // le mât, la vergue, la voile carrée crème rayée d'ocre, la hune ; les deux rames-gouvernails à la poupe
    p.cyl(0.009, 0.011, 0.5, 6, 0, 0.06, 0.03, 0x5a3e2e);
    p.box(0.36, 0.01, 0.01, 0, 0.5, 0.035, 0x5a3e2e);
    const sail = [0xf2e6d0, 0xc8823a];
    for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.32, 0.055, 0.008), 0, 0.235 + k * 0.055, 0.045, sail[k % 2], 0, false, 0, -0.05);
    p.box(0.3, 0.008, 0.008, 0, 0.22, 0.05, 0x5a3e2e);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.008, 0.2, 0.012), s * 0.09, 0.02, -0.3, 0x7a5a3e, 0, false, s * 0.3, -0.5);
    // l'étai avant et l'étai arrière
    p.add(new THREE.BoxGeometry(0.003, 0.003, 0.5), 0, 0.33, 0.2, 0x3a3030, 0, false, 0, 0.95);
    p.add(new THREE.BoxGeometry(0.003, 0.003, 0.42), 0, 0.36, -0.13, 0x3a3030, 0, false, 0, -1.0);
    return null;
  }
  if (age <= 2) {
    // cogue : coque de bois ventrue, châteaux avant et arrière crénelés, mât, voile carrée rayée, hune, pavillon
    hull(0.26, 0.1, 0.42, 0.07, 0x7a5236, null, 0xa07850);
    for (let k = 0; k < 4; k++) p.box(0.27, 0.008, 0.46, 0, -0.06 + k * 0.035, 0, dark(0x7a5236, 0.8 - k * 0.04));
    p.box(0.24, 0.1, 0.12, 0, 0.07, -0.2, 0x8a6040); p.box(0.25, 0.012, 0.13, 0, 0.17, -0.2, 0x6a4430);
    p.box(0.2, 0.08, 0.09, 0, 0.07, 0.24, 0x8a6040); p.box(0.21, 0.012, 0.1, 0, 0.15, 0.24, 0x6a4430);
    for (const [z, n] of [[-0.2, 5], [0.24, 4]] as number[][]) for (let k = 0; k < n; k++) for (const s of [-1, 1]) p.box(0.02, 0.025, 0.02, s * 0.11, z > 0 ? 0.16 : 0.18, z - 0.05 + k * (0.1 / (n - 1)), 0x6a4430);
    p.cyl(0.011, 0.014, 0.66, 6, 0, 0.07, 0.01, 0x5a3e2e);
    const sail = [0xf2e6d0, 0xb8322c];
    for (let k = 0; k < 6; k++) p.add(new THREE.BoxGeometry(0.42, 0.055, 0.01), 0, 0.27 + k * 0.055, 0.03, sail[k % 2], 0, false, 0, -0.06);
    p.box(0.46, 0.012, 0.012, 0, 0.6, 0.03, 0x5a3e2e); p.box(0.4, 0.012, 0.012, 0, 0.26, 0.04, 0x5a3e2e);
    p.cyl(0.03, 0.025, 0.04, 6, 0, 0.66, 0.01, 0x6a4430);
    if (ours) p.box(0.07, 0.04, 0.004, 0.035, 0.74, 0.01, TEAM_FLAG); else { p.box(0.07, 0.04, 0.004, 0.035, 0.74, 0.01, 0x3a6ab8); p.box(0.07, 0.012, 0.005, 0.035, 0.75, 0.01, 0xe8c66a); }
    for (const s of [-1, 1]) { p.add(new THREE.BoxGeometry(0.003, 0.003, 0.5), s * 0.1, 0.38, 0.0, 0x3a3030, 0, false, 0, s * 0.0); p.add(new THREE.BoxGeometry(0.003, 0.62, 0.003), s * 0.08, 0.38, -0.12, 0x3a3030, 0, false, s * 0.13); }
    for (const z of [-0.08, 0.06]) p.box(0.06, 0.05, 0.06, 0.05, 0.08, z, 0x9a6a44);
    return null;
  }
  // le bastingage : une lisse le long du plat-bord, des deux bords, de za à zb
  const rail = (h: ReturnType<typeof shipHull>, za: number, zb: number, col: number) => {
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      const z0 = za + ((zb - za) * k) / 6, z1 = za + ((zb - za) * (k + 1)) / 6;
      rod(p, [s * h.beam(z0) * 0.97, h(z0) + 0.022, z0], [s * h.beam(z1) * 0.97, h(z1) + 0.022, z1], 0.0022, col);
    }
  };
  // un point du flanc, à la hauteur y, en z (pour y poser hublots et sabords)
  const flank = (h: ReturnType<typeof shipHull>, s: number, y: number, z: number) => s * h.beam(z) * (0.92 + (0.08 * y) / h(z)) * 1.012;
  // cheminée inclinée vers l'arrière : fût, bague, chapeau ; rend sa bouche
  const funnel = (x: number, y: number, z: number, r: number, h: number, body: number, ring: number, cap: number, rake = -0.15): [number, number, number] => {
    p.add(new THREE.CylinderGeometry(r, r * 1.12, h, 10).translate(0, h / 2, 0).scale(1, 1, 1.3), x, y, z, body, 0, false, 0, rake);
    p.add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, h * 0.2, 10).translate(0, h * 0.72, 0).scale(1, 1, 1.3), x, y, z, ring, 0, false, 0, rake);
    p.add(new THREE.CylinderGeometry(r * 1.03, r * 1.03, h * 0.06, 10).translate(0, h * 0.97, 0).scale(1, 1, 1.3), x, y, z, cap, 0, false, 0, rake);
    return [x, y + h * Math.cos(rake), z + h * Math.sin(rake)];
  };
  // canot de sauvetage (coque blanche, bâche) sur ses deux bossoirs
  const lifeboat = (x: number, y: number, z: number, cover: number) => {
    p.add(new THREE.CylinderGeometry(0.018, 0.018, 0.075, 6, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.8, 1), x, y + 0.016, z, C.white);
    p.box(0.03, 0.008, 0.07, x, y + 0.016, z, cover);
    for (const dz of [-0.03, 0.03]) rod(p, [x * 0.82, y - 0.03, z + dz], [x, y + 0.04, z + dz], 0.0025, 0x8a8f96);
  };
  if (age === 3) {
    // vapeur : coque noire galbée, carène rouge, liston blanc, hublots ; rouf et passerelle blancs à ailerons, cheminée inclinée
    // à bague rouge, manches à air, canots sur bossoirs, deux mâts de charge et leurs bômes, panneaux de cale, bastingage
    const h = shipHull(p, { L: 0.84, B: 0.25, depth: 0.12, top: 0.07, bow: 0.05, stern: 0.025, transom: 0.7, fine: 1.05, under: 0xa8322a, side: 0x1e1e22, band: C.white, deck: 0x9a7a5a, inner: 0x3a3a3e, wales: [0.045], waleCol: 0x2e2e34 });
    for (const s of [-1, 1]) for (let k = 0; k < 10; k++) {
      const z = -0.3 + k * 0.064;
      p.add(new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 6).rotateZ(Math.PI / 2), flank(h, s, 0.03, z), 0.03, z, 0xffe2a0);
    }
    rail(h, -0.4, 0.38, C.white);
    // le rouf, le pont des embarcations, la passerelle vitrée à ailerons
    const dy = h(-0.05) - 0.022;
    p.box(0.17, 0.075, 0.24, 0, dy, -0.06, C.white);
    p.box(0.2, 0.01, 0.27, 0, dy + 0.075, -0.06, 0x8a8f96);
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) p.box(0.004, 0.022, 0.024, s * 0.086, dy + 0.03, -0.16 + k * 0.04, 0x86c4d8);
    p.box(0.15, 0.06, 0.1, 0, dy + 0.085, 0.02, C.white);
    p.box(0.26, 0.008, 0.05, 0, dy + 0.13, 0.04, C.white);
    p.box(0.17, 0.01, 0.12, 0, dy + 0.145, 0.02, 0x8a8f96);
    for (let k = 0; k < 5; k++) p.box(0.022, 0.024, 0.004, -0.05 + k * 0.025, dy + 0.11, 0.071, 0x86c4d8);
    p.cyl(0.003, 0.003, 0.08, 4, 0, dy + 0.155, 0.0, 0x8a8f96);
    // la cheminée, les manches à air
    const top = funnel(0, dy + 0.085, -0.12, 0.036, 0.25, 0x1e1e22, 0xb8322c, 0x111114);
    for (const s of [-1, 1]) {
      p.cyl(0.008, 0.009, 0.06, 6, s * 0.05, dy + 0.085, -0.02 - 0.15 * (s + 1) / 2, C.white);
      p.add(new THREE.CylinderGeometry(0.014, 0.01, 0.022, 6, 1, true).rotateX(Math.PI / 2 - 0.4), s * 0.05, dy + 0.15, -0.012 - 0.15 * (s + 1) / 2, C.white);
    }
    // les canots
    for (const s of [-1, 1]) for (const z of [-0.03, -0.14]) lifeboat(s * 0.11, dy + 0.085, z, 0xc86a3a);
    // les mâts de charge, leurs bômes, l'étai entre eux ; les panneaux de cale ; le pavillon de poupe
    for (const z of [0.24, -0.3]) {
      const y0 = h(z) - 0.022, f = z > 0 ? -1 : 1;
      p.cyl(0.007, 0.01, 0.4, 6, 0, y0, z, 0x6a4a34);
      p.cyl(0.014, 0.014, 0.01, 6, 0, y0 + 0.28, z, 0x6a4a34);
      rod(p, [0, y0 + 0.04, z], [0, y0 + 0.17, z + f * 0.15], 0.004, 0x6a4a34);
      rod(p, [0, y0 + 0.38, z], [0, y0 + 0.17, z + f * 0.15], 0.0015, 0x3a3030);
      for (const s of [-1, 1]) rod(p, [0, y0 + 0.36, z], [s * h.beam(z - 0.03) * 0.98, h(z - 0.03), z - 0.03], 0.0015, 0x3a3030);
    }
    rod(p, [0, h(0.24) + 0.36, 0.24], [0, h(-0.3) + 0.36, -0.3], 0.0015, 0x3a3030);
    rod(p, [0, h(0.24) + 0.36, 0.24], [0, h(0.42) + 0.01, 0.42], 0.0015, 0x3a3030);
    for (const [z, c] of [[0.17, 0x9a6a44], [0.31, 0x6a7a5a], [-0.24, 0x8a5a3a]] as number[][]) {
      p.box(0.12, 0.02, 0.08, 0, h(z) - 0.022, z, 0x5a4a3a);
      p.box(0.11, 0.005, 0.07, 0, h(z) - 0.002, z, c);
    }
    p.box(0.03, 0.04, 0.02, 0.07, h(0.3) - 0.022, 0.3, 0x5a4a3a);
    p.cyl(0.003, 0.003, 0.08, 4, 0, h(-0.42) - 0.01, -0.42, 0x8a8f96);
    p.box(0.004, 0.035, 0.06, 0, h(-0.42) + 0.035, -0.45, ours ? TEAM_FLAG_R : 0x2c4a9a);
    for (const s of [-1, 1]) p.box(0.006, 0.03, 0.006, s * h.beam(0.36) * 1.02, h(0.36) - 0.05, 0.36, 0x2a2a2c, 0, false, s * 0.25);
    return top;
  }
  // porte-conteneurs : coque bleu nuit galbée à bulbe, carène rouge, liston blanc, gaillard d'avant et brise-lames, piles de
  // conteneurs sur leurs panneaux, château blanc à la poupe (passerelle à ailerons, vitres, mât de radar), cheminée, canot
  // de sauvetage orange sur sa rampe
  const h = shipHull(p, { L: 1.18, B: 0.32, depth: 0.12, top: 0.085, bow: 0.04, stern: 0.02, transom: 0.86, fine: 0.75, under: 0xa8322a, side: 0x23305a, band: C.white, deck: 0x5d6878, inner: 0x4a5260, wales: [0.05], waleCol: 0x1a2440 });
  p.add(new THREE.IcosahedronGeometry(0.04, 1).scale(0.8, 0.7, 1.6), 0, -0.075, 0.53, 0xa8322a);
  rail(h, -0.58, 0.5, C.white);
  for (const s of [-1, 1]) p.box(0.004, 0.02, 0.16, flank(h, s, 0.055, 0.1), 0.045, 0.1, C.white);
  // le gaillard d'avant, son brise-lames, le mât de proue
  p.box(0.22, 0.03, 0.1, 0, h(0.5) - 0.022, 0.5, 0x5d6878);
  for (const s of [-1, 1]) p.box(0.15, 0.04, 0.008, s * 0.07, h(0.44) - 0.02, 0.44, C.white, s * 0.35);
  p.cyl(0.004, 0.006, 0.14, 5, 0, h(0.5) + 0.008, 0.5, 0xf2c23a);
  p.cyl(0.012, 0.014, 0.02, 6, -0.06, h(0.52) + 0.008, 0.52, 0x3a3c40); p.cyl(0.012, 0.014, 0.02, 6, 0.06, h(0.52) + 0.008, 0.52, 0x3a3c40);
  // les conteneurs : huit rangées sur leurs panneaux de cale, trois de front, deux ou trois de haut
  const cols = [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0xf28a3c, 0x8a5ad8, 0xe8e4dc, 0x2a8a8a];
  for (let i = 0; i < 8; i++) {
    const z = -0.33 + i * 0.1, y0 = h(z) - 0.022;
    p.box(0.29, 0.02, 0.094, 0, y0, z, 0x4a5260);
    for (let j = 0; j < 3; j++) for (let k = 0; k < 2 + ((i + j) % 2) - (i === 7 ? 1 : 0); k++) {
      const c = cols[(i * 3 + j * 5 + k * 2) % cols.length];
      p.box(0.086, 0.056, 0.092, (j - 1) * 0.092, y0 + 0.02 + k * 0.058, z, k % 2 ? dark(c, 0.9) : c);
    }
  }
  // le château : six étages blancs à rangs de vitres, la passerelle débordante, ses ailerons, le mât de radar
  const sz = -0.46, sy = h(sz) - 0.022;
  p.box(0.26, 0.25, 0.13, 0, sy, sz, C.white);
  for (let k = 0; k < 5; k++) p.box(0.22, 0.016, 0.004, 0, sy + 0.04 + k * 0.04, sz + 0.066, 0x2a3440);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) p.box(0.004, 0.016, 0.09, s * 0.131, sy + 0.04 + k * 0.04, sz, 0x2a3440);
  p.box(0.36, 0.035, 0.11, 0, sy + 0.25, sz + 0.01, C.white);
  p.box(0.34, 0.018, 0.004, 0, sy + 0.258, sz + 0.066, 0x2a3440);
  p.box(0.37, 0.008, 0.12, 0, sy + 0.285, sz + 0.01, 0x8a8f96);
  p.cyl(0.004, 0.006, 0.12, 5, 0, sy + 0.29, sz - 0.01, 0x9aa3ad);
  p.box(0.08, 0.006, 0.012, 0, sy + 0.37, sz - 0.01, 0x3a3c40);
  p.sphere(0.008, 0, sy + 0.415, sz - 0.01, 0xff3a2a);
  // la cheminée derrière le château, le canot de sauvetage orange sur sa rampe à la poupe
  const top = funnel(0, sy + 0.2, sz - 0.08, 0.034, 0.16, 0x23305a, 0xb8322c, 0x111114, -0.08);
  p.box(0.07, 0.006, 0.1, 0, h(-0.57) + 0.02, -0.56, 0x8a8f96, 0, false, 0);
  p.add(new THREE.CapsuleGeometry(0.02, 0.05, 2, 6).rotateX(Math.PI / 2 + 0.35), 0, h(-0.57) + 0.05, -0.56, 0xf28a3c);
  return top;
}

/**
 * Port (2 × 2), le quai tourné vers l'eau (+z) : au Moyen Âge, quai de planches sur pilotis, entrepôt à colombages, grue à
 * roue de bois qui tourne, tonneaux et ballots ; port de commerce de l'âge industriel, quai de pierre, entrepôts de brique,
 * grue à vapeur qui pivote, caisses et sacs ; port à conteneurs ensuite, grand hangar, piles de conteneurs, portique et
 * grue mobile, capitainerie et son mât
 */
function harbor(p: Parts, age: number) {
  p.box(1.9, 0.02, 1.9, 0, 0, 0, age <= 2 ? 0xb8a890 : age === 3 ? 0xa8a39a : 0xb8b4ac);
  // bord du quai au-dessus de l'eau, bittes d'amarrage
  if (age <= 2) {
    p.box(1.9, 0.03, 0.34, 0, -0.01, 1.08, C.wood);
    for (let k = 0; k < 15; k++) p.box(0.006, 0.032, 0.34, -0.93 + k * 0.133, -0.009, 1.08, C.darkwood);
    for (let x = -0.85; x <= 0.86; x += 0.34) for (const z of [0.95, 1.22]) p.cyl(0.025, 0.025, 0.5, 6, x, -0.5, z, C.darkwood);
  } else {
    p.box(1.9, 0.1, 0.3, 0, -0.08, 1.07, C.stone);
    stones(p, 0, 1.22, 1.9, -0.3, 0.02, 0, C.darkstone, 0.55, 231);
    p.box(1.9, 0.4, 0.12, 0, -0.42, 1.16, C.darkstone);
  }
  for (let x = -0.8; x <= 0.81; x += 0.4) { p.cyl(0.026, 0.032, 0.05, 7, x, 0.02, 1.15, 0x3c3c40); p.cyl(0.034, 0.034, 0.012, 7, x, 0.07, 1.15, 0x3c3c40); }
  if (age <= 2) {
    // entrepôt à colombages, grande porte, poulie de levage
    p.box(1.0, 0.36, 0.6, -0.35, 0.02, -0.55, C.cream);
    timbers(p, -0.35, -0.25, 1.0, 0.03, 0.37, 0, 6);
    roof(p, -0.35, 0.38, -0.55, { w: 1.0, d: 0.6, h: 0.3, color: 0x8a5a44, wall: C.cream, courses: true });
    p.box(0.22, 0.24, 0.02, -0.35, 0.02, -0.245, C.door);
    p.box(0.012, 0.012, 0.12, -0.35, 0.56, -0.2, C.darkwood);
    // grue de bois à roue de marche : mât, flèche, la roue qui tourne
    p.box(0.06, 0.55, 0.06, 0.5, 0.02, 0.6, C.darkwood);
    p.add(new THREE.BoxGeometry(0.04, 0.04, 0.6), 0.5, 0.6, 0.78, C.darkwood, 0, false, 0, -0.5);
    p.box(0.004, 0.36, 0.004, 0.5, 0.4, 1.02, 0x5a4636);
    const wh = spinner([0.36, 0.2, 0.55], [1, 0, 0], 0.6);
    wh.add(new THREE.TorusGeometry(0.16, 0.02, 4, 16).rotateY(Math.PI / 2), 0, 0, 0, C.wood);
    for (let k = 0; k < 4; k++) wh.add(new THREE.BoxGeometry(0.012, 0.32, 0.012), 0, 0, 0, C.darkwood, 0, false, 0, (k * Math.PI) / 4);
    for (const [x, z] of [[0.1, 0.5], [0.2, 0.62], [0.16, 0.38], [-0.2, 0.4]]) { p.cyl(0.04, 0.04, 0.09, 8, x, 0.02, z, 0x9a6a44); for (const y of [0.04, 0.08]) p.cyl(0.042, 0.042, 0.008, 8, x, y, z, 0x6f5640); }
    for (const [x, z] of [[-0.55, 0.45], [-0.7, 0.55]]) p.sphere(0.06, x, 0.07, z, 0xd9c4a0, 0, 0.8);
  } else if (age === 3) {
    // deux entrepôts de brique à pignons, portes, rails du quai, grue à vapeur qui pivote
    const brick = 0xb4685c;
    for (const x of [-0.5, 0.35]) {
      p.box(0.7, 0.44, 0.6, x, 0.02, -0.55, brick);
      stones(p, x, -0.25, 0.7, 0.02, 0.45, 0, dark(brick, 0.86), 0.45, 232 + x * 10);
      roof(p, x, 0.46, -0.55, { w: 0.6, d: 0.7, h: 0.2, ry: Math.PI / 2, color: C.slate, wall: brick, courses: true });
      p.box(0.24, 0.3, 0.02, x, 0.02, -0.245, 0x3f5a4a);
      windows(p, [x - 0.22, x + 0.22], 0.28, -0.245, 0.06, 0.08, C.cream);
    }
    for (const z of [0.72, 0.82]) p.box(1.9, 0.01, 0.014, 0, 0.022, z, 0x8a8e96);
    p.box(0.26, 0.04, 0.26, 0.55, 0.02, 0.62, 0x3c3c40);
    const cr = spinner([0.55, 0.06, 0.62], [0, 1, 0], 0.22);
    cr.box(0.2, 0.18, 0.2, 0, 0, 0, 0x2c3e6a); cr.box(0.22, 0.02, 0.22, 0, 0.18, 0, 0x2a2a2e);
    cr.cyl(0.02, 0.025, 0.14, 6, -0.05, 0.2, -0.05, 0x2a2a2e);
    cr.add(new THREE.BoxGeometry(0.04, 0.04, 0.7), 0, 0.42, 0.32, 0xb8322c, 0, false, 0, -0.55);
    cr.box(0.004, 0.3, 0.004, 0, 0.38, 0.62, 0x2a2a2e); cr.box(0.06, 0.04, 0.06, 0, 0.34, 0.62, 0x9a6a44);
    for (const [x, z] of [[0.0, 0.5], [-0.12, 0.46], [-0.06, 0.6], [-0.6, 0.5], [-0.5, 0.62]]) p.box(0.09, 0.08, 0.09, x, 0.02, z, 0xb48a5e, x * 3);
    for (const [x, z] of [[0.15, 0.3], [0.25, 0.34]]) p.sphere(0.05, x, 0.06, z, 0xd9c4a0, 0, 0.8);
    p.cyl(0.012, 0.012, 0.38, 5, -0.85, 0.02, 0.3, 0x3c4a44); p.box(0.04, 0.05, 0.04, -0.85, 0.4, 0.3, 0xffe2a0, 0, true);
  } else {
    // grand hangar de tôle, capitainerie, piles de conteneurs, portique à conteneurs, grue mobile qui pivote
    p.box(0.9, 0.42, 0.62, -0.45, 0.02, -0.6, 0x8a9aaa);
    for (let x = -0.88; x < 0; x += 0.06) p.box(0.008, 0.42, 0.63, x, 0.02, -0.6, 0x7a8a9a);
    p.add(new THREE.BoxGeometry(0.94, 0.03, 0.66), -0.45, 0.47, -0.6, 0x6a7a8a, 0, false, 0, -0.08);
    p.box(0.3, 0.32, 0.02, -0.45, 0.02, -0.285, 0x5d6878);
    p.box(0.22, 0.3, 0.22, 0.72, 0.02, -0.72, 0xf4f2ee); p.box(0.24, 0.06, 0.24, 0.72, 0.32, -0.72, C.glass, 0, true); p.box(0.25, 0.02, 0.25, 0.72, 0.38, -0.72, 0x3a6ab8);
    p.cyl(0.006, 0.008, 0.6, 5, 0.86, 0.02, -0.55, C.metal); p.box(0.004, 0.08, 0.12, 0.86, 0.5, -0.5, TEAM_FLAG);
    const cols = [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0xf28a3c, 0x8a5ad8, 0xe8e4dc];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 1 + ((i * 7 + j * 3) % 3); k++)
      p.box(0.24, 0.1, 0.1, 0.25 + j * 0.26 - 0.26, 0.02 + k * 0.102, -0.1 + i * 0.11, cols[(i * 5 + j * 3 + k) % cols.length]);
    // portique : deux jambes, la poutre qui avance au-dessus de l'eau, le chariot et son conteneur
    for (const x of [-0.75, -0.35]) for (const z of [0.55, 0.85]) p.box(0.03, 0.75, 0.03, x, 0.02, z, 0x3c7fd8);
    for (const x of [-0.75, -0.35]) p.box(0.04, 0.04, 0.9, x, 0.77, 0.9, 0x3c7fd8);
    p.box(0.44, 0.04, 0.04, -0.55, 0.77, 0.55, 0x3c7fd8);
    p.box(0.44, 0.05, 0.08, -0.55, 0.72, 1.15, 0xf2c23a); p.box(0.004, 0.2, 0.004, -0.55, 0.52, 1.15, 0x2a2a2e); p.box(0.24, 0.1, 0.1, -0.55, 0.42, 1.15, 0xd84a3e);
    const cr = spinner([0.6, 0.06, 0.6], [0, 1, 0], 0.25);
    cr.box(0.18, 0.14, 0.18, 0, 0, 0, 0xf2c23a); cr.box(0.08, 0.1, 0.08, 0.05, 0.14, -0.05, 0x9fc4dc);
    cr.add(new THREE.BoxGeometry(0.03, 0.03, 0.8), 0, 0.42, 0.34, 0xf2c23a, 0, false, 0, -0.7);
    cr.box(0.003, 0.25, 0.003, 0, 0.47, 0.66, 0x2a2a2e);
    p.box(0.3, 0.06, 0.3, 0.6, 0.02, 0.6, 0x3c3c40);
  }
}

/** Aéroport (3 × 3) : piste et ses marques, balisage lumineux, voie de circulation, aire de stationnement et son avion, aérogare vitrée et passerelle, tour de contrôle, hangar, manche à air, parking */
/** Les aires de l'héliport (repère du bâtiment : centre de l'emprise, façade vers +z) où se posent ses hélicoptères */
export const HELIPADS: [number, number, number][] = [[-0.45, 0.06, 0.35], [0.45, 0.06, 0.35]];

/**
 * Phare (2 × 2) : sur son rocher au bord de l'eau, une tour élancée qui s'affine vers le haut, sa galerie, sa lanterne et sa
 * girouette, et le faisceau tournant (`beamOut`, voir `beacon.ts`). Moyen Âge : tour de pierre claire en assises à cordons,
 * meurtrières, parapet crénelé sur corbeaux, salle du feu ouverte aux quatre vents (quatre piliers, arcs) où brûle un grand
 * feu, toit de pierre en cône ; industriel : bandes rouges et blanches, galerie de fonte à balustres, lanterne vitrée à
 * montants et sa lentille de Fresnel, coupole de cuivre rouge ; moderne : béton blanc à deux bandes rouges, coupole sombre,
 * antennes et radar ; futur : fût blanc lisse cerclé de lumière. Perron, porte en plein cintre, logis du gardien, enclos,
 * ponton, barques, bouées, mouettes (pas d'eau dessinée : celle du jeu s'y raccorde)
 */
function lighthouse(p: Parts, age: number) {
  const X = -0.2, Z = -0.15, fut = age >= 5, old = age <= 2, ind = age === 3, mod = age === 4;
  // (une tour élancée : près de huit fois plus haute que large au pied, la lanterne et sa coupole par-dessus)
  const h = old ? 1.45 : ind ? 1.6 : mod ? 1.65 : 1.8, base = 0.2;
  const r0 = fut ? 0.18 : 0.21, r1 = fut ? 0.08 : 0.1;
  const rad = (y: number) => r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - base) / (h - base)));
  // le sol, la grève de galets sur le bord gauche (sèche : l'eau est celle du jeu), les galets du rivage
  sink(0.012);
  p.box(0.5, 0.02, 1.9, -0.7, 0, 0, fut ? 0xdfe6ec : old ? 0xb8ab8a : 0xc9bd9c);
  for (let i = 0; i < 9; i++) p.sphere(0.04 + (i % 3) * 0.012, -0.44 + ((i * 37) % 7) * 0.012, 0.0, -0.9 + i * 0.22, i % 2 ? 0xd6c9a4 : 0xc2b48e, 0, 0.5);
  // le rocher : amas de blocs sous la tour, des rochers épars
  for (const [x, z, r] of [[X, Z, 0.5], [X + 0.3, Z + 0.22, 0.28], [X - 0.32, Z + 0.1, 0.24], [X + 0.05, Z - 0.42, 0.26], [X + 0.4, Z - 0.2, 0.2], [X - 0.25, Z - 0.3, 0.22], [-0.52, 0.0, 0.14], [-0.62, -0.62, 0.12]])
    p.sphere(r, x, 0.0, z, dark(C.darkstone, 0.88 + Math.abs((x * 7) % 1) * 0.1), 1, 0.5);
  // le soubassement : un socle à pans de pierre taillée sur le rocher, son bandeau, quelques moellons qui saillent
  const foot = old ? 0x9a9488 : ind ? 0x8a3a2e : 0xb8b4ac, stoneT = 0xd6cfc0;
  p.cyl(0.28, 0.31, base, old ? 8 : 16, X, 0, Z, foot);
  p.cyl(0.29, 0.29, 0.02, old ? 8 : 16, X, base - 0.02, Z, dark(foot, 1.18));
  for (let i = 0; i < 9; i++) { const a = i * 0.7; p.box(0.05, 0.03, 0.03, X + Math.sin(a) * 0.285, 0.03 + (i % 3) * 0.05, Z + Math.cos(a) * 0.285, dark(foot, 0.85 + (i % 3) * 0.1), a); }
  // le fût, élancé et qui s'affine : pierre claire en assises au Moyen Âge (cordons tous les deux tronçons), bandes rouges et
  // blanches à l'âge industriel et moderne, blanc lisse au futur
  const n = 10, seg = old ? 8 : 16;
  const RED = 0xc8392c, WHITE = 0xf4f2ec;
  for (let i = 0; i < n; i++) {
    const ya = base + (i * (h - base)) / n, yb = base + ((i + 1) * (h - base)) / n;
    const band = Math.floor(i / 2) % 2 === 1;
    const col = old ? dark(stoneT, 0.9 + ((i * 53) % 7) * 0.02) : ind ? (band ? RED : WHITE) : mod ? (i === 3 || i === 4 || i === 7 || i === 8 ? RED : 0xf2f4f6) : 0xf6f8fa;
    p.cyl(rad(yb), rad(ya), yb - ya + 0.002, seg, X, ya, Z, col, false, old ? Math.PI / 8 : 0);
    if (old && i % 2 === 0 && i > 0) p.cyl(rad(ya) + 0.01, rad(ya) + 0.012, 0.016, seg, X, ya - 0.006, Z, 0xb8b0a0, false, Math.PI / 8);
  }
  if (old) for (let i = 0; i < 18; i++) { const a = i * 2.3, y = base + 0.06 + ((i * 0.37) % 1) * (h - base - 0.15); p.box(0.04, 0.022, 0.016, X + Math.sin(a) * (rad(y) + 0.004), y, Z + Math.cos(a) * (rad(y) + 0.004), dark(stoneT, 0.72 + (i % 4) * 0.07), a); }
  if (fut) for (const k of [0.25, 0.5, 0.75]) p.add(new THREE.TorusGeometry(rad(base + k * (h - base)) + 0.004, 0.006, 3, 20).rotateX(Math.PI / 2), X, base + k * (h - base), Z, 0x6ae4ff, 0, 'neon');
  // fenêtres qui montent en spirale (meurtrières au Moyen Âge) : encadrement, vitre allumée la nuit
  for (let i = 0; i < 6; i++) {
    const y = base + 0.1 + (i * (h - base - 0.3)) / 5, a = 0.7 + i * 1.25, r = rad(y) + 0.004, wx = X + Math.sin(a) * r, wz = Z + Math.cos(a) * r;
    if (old) { p.box(0.03, 0.07, 0.014, wx, y - 0.01, wz, 0xb8b0a0, a); p.box(0.014, 0.05, 0.02, wx, y, wz, C.win, a, true); }
    else { p.box(0.044, 0.06, 0.016, wx, y - 0.005, wz, ind ? WHITE : 0x4a4f58, a); p.box(0.03, 0.044, 0.02, wx, y + 0.003, wz, fut ? 0x6ae4ff : C.win, a, fut ? 'neon' : true); }
  }
  // la porte en plein cintre, son perron et ses marches, la lanterne de porche
  const dz = Z + 0.3;
  const doorC = old ? C.darkwood : ind ? 0x2c4a9a : 0x4a4f58;
  p.box(0.1, 0.15, 0.03, X, 0.005, dz - 0.02, doorC);
  p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), X, 0.155, dz - 0.015, doorC);
  p.add(new THREE.TorusGeometry(0.06, 0.012, 3, 8, Math.PI), X, 0.155, dz - 0.005, dark(foot, 1.15));
  for (let k = 0; k < 3; k++) p.box(0.2 - k * 0.03, 0.02 * (3 - k), 0.07, X, 0, dz + 0.02 + k * 0.05, k % 2 ? dark(foot, 1.12) : foot);
  for (const s of [-1, 1]) p.box(0.016, 0.07, 0.15, X + s * 0.11, 0, dz + 0.05, dark(foot, 0.9));
  p.box(0.014, 0.02, 0.014, X + 0.09, 0.15, dz + 0.02, 0xffd86b, 0, true);
  // la galerie sous la lanterne : corbeaux, plate-forme, balustrade (créneaux et mâchicoulis au Moyen Âge)
  const top = h, rg = r1 + 0.09, metal = ind ? 0x2e3238 : mod ? 0x5a6068 : fut ? 0xe8eef4 : C.darkstone;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.add(new THREE.BoxGeometry(0.03, 0.05, 0.05).translate(0, 0, 0.025), X + Math.sin(a) * r1, top - 0.06, Z + Math.cos(a) * r1, old ? 0xb8b0a0 : metal, a, false, 0, -0.5); }
  p.cyl(rg, r1 + 0.02, 0.03, old ? 8 : 16, X, top - 0.02, Z, old ? 0xb8b0a0 : metal, false, old ? Math.PI / 8 : 0);
  if (old) {
    // parapet crénelé : huit merlons, une meurtrière dans chacun
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      p.box(0.075, 0.07, 0.03, X + Math.sin(a) * (rg - 0.015), top + 0.01, Z + Math.cos(a) * (rg - 0.015), stoneT, a);
      const b = a + Math.PI / 8;
      p.box(0.06, 0.03, 0.028, X + Math.sin(b) * (rg - 0.015), top + 0.01, Z + Math.cos(b) * (rg - 0.015), dark(stoneT, 0.92), b);
    }
  } else {
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; p.box(0.006, 0.07, 0.006, X + Math.sin(a) * (rg - 0.006), top + 0.01, Z + Math.cos(a) * (rg - 0.006), metal); }
    p.add(new THREE.TorusGeometry(rg - 0.006, 0.006, 3, 20).rotateX(Math.PI / 2), X, top + 0.08, Z, metal);
    p.add(new THREE.TorusGeometry(rg - 0.006, 0.003, 3, 20).rotateX(Math.PI / 2), X, top + 0.045, Z, metal);
  }
  // la lanterne : son cœur (là où naît le faisceau) à `ly`
  const lb = top + 0.01, LH = old ? 0.17 : 0.16, LR = old ? 0.09 : 0.085, ly = lb + LH * 0.5;
  const beamCol = old ? 0xffc070 : fut ? 0xbff4ff : 0xfff0c8;
  if (old) {
    // salle du feu de pierre : quatre piliers, arcs ouverts aux quatre vents, le brasero et son grand feu au milieu,
    // toit de pierre en cône à pans, son épi, la girouette
    p.cyl(LR + 0.01, LR + 0.012, 0.02, 8, X, lb, Z, 0xb8b0a0, false, Math.PI / 8);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; p.box(0.04, LH, 0.04, X + Math.sin(a) * LR, lb + 0.02, Z + Math.cos(a) * LR, stoneT, a); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; p.add(new THREE.CylinderGeometry(LR * 0.72, LR * 0.72, 0.03, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), X + Math.sin(a) * LR, lb + LH + 0.02, Z + Math.cos(a) * LR, stoneT, a); }
    p.cyl(LR + 0.025, LR + 0.025, 0.03, 8, X, lb + LH + 0.02, Z, 0xb8b0a0, false, Math.PI / 8);
    p.cone(LR + 0.04, 0.2, 8, X, lb + LH + 0.05, Z, 0x6a7080, false, Math.PI / 8);
    p.sphere(0.014, X, lb + LH + 0.26, Z, C.gold);
    p.cyl(0.05, 0.035, 0.04, 8, X, lb + 0.02, Z, C.metal);
    p.cone(0.045, 0.1, 6, X, lb + 0.06, Z, C.flame, true);
    p.cone(0.025, 0.12, 5, X, lb + 0.06, Z, 0xffe08a, true);
    smoke(X, lb + LH + 0.3, Z, 1);
  } else {
    // salle de la lanterne : soubassement plein, vitrage à montants (sans vitre pleine : on voit la lentille), corniche, coupole
    // (cuivre rouge à l'âge industriel, sombre ensuite, blanche au futur), ventilateur en boule, paratonnerre
    const dome = ind ? 0xb8452e : fut ? 0xf2f6fa : 0x3a3f48, frame = ind ? 0x2e3238 : fut ? 0xdde8f0 : 0x4a4f58;
    p.cyl(LR + 0.008, LR + 0.012, 0.04, 16, X, lb, Z, ind ? WHITE : frame);
    p.cyl(LR, LR, LH - 0.04, 12, X, lb + 0.04, Z, fut ? 0xbff4ff : 0xcfe6ee, true);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.box(0.007, LH - 0.04, 0.007, X + Math.sin(a) * (LR + 0.002), lb + 0.04, Z + Math.cos(a) * (LR + 0.002), frame); }
    p.add(new THREE.TorusGeometry(LR + 0.003, 0.004, 3, 16).rotateX(Math.PI / 2), X, lb + 0.04 + (LH - 0.04) / 2, Z, frame);
    // la lentille de Fresnel : anneaux de verre doré étagés autour du foyer
    for (let k = 0; k < 5; k++) { const yy = lb + 0.055 + k * 0.018, rr = 0.045 - Math.abs(k - 2) * 0.008; p.cyl(rr, rr, 0.012, 10, X, yy, Z, 0xffe8a0, true); }
    p.sphere(0.022, X, ly, Z, 0xfffaf0);
    p.cyl(LR + 0.022, LR + 0.012, 0.02, 16, X, lb + LH, Z, dome);
    p.add(new THREE.SphereGeometry(LR + 0.012, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), X, lb + LH + 0.02, Z, dome);
    p.cyl(0.016, 0.02, 0.03, 8, X, lb + LH + LR + 0.02, Z, dome); p.sphere(0.024, X, lb + LH + LR + 0.06, Z, dome);
    // la petite passerelle autour de la lanterne (pour laver les vitres) et sa main courante
    p.add(new THREE.TorusGeometry(LR + 0.03, 0.003, 3, 16).rotateX(Math.PI / 2), X, lb + 0.07, Z, frame);
  }
  // le paratonnerre et la girouette (flèche, coq ou étoile, et ses points cardinaux) qui s'oriente au vent
  const rodY = lb + LH + (old ? 0.27 : LR + 0.08);
  p.cyl(0.003, 0.003, 0.16, 4, X, rodY, Z, C.metal);
  p.cone(0.007, 0.025, 4, X, rodY + 0.16, Z, C.gold);
  p.box(0.08, 0.003, 0.003, X, rodY + 0.06, Z, C.metal); p.box(0.003, 0.003, 0.08, X, rodY + 0.06, Z, C.metal);
  {
    const v = sway([X, 0, Z], [0, 1, 0], 0.5, 0.5);
    v.box(0.08, 0.01, 0.003, 0, rodY + 0.1, 0, C.gold); v.cone(0.012, 0.026, 4, 0.05, rodY + 0.1, 0, C.gold);
    v.box(0.026, 0.026, 0.003, -0.045, rodY + 0.1, 0, C.gold);
  }
  // le faisceau tournant (voir beacon.ts) : un tour en 10 à 14 secondes selon l'âge
  beamOut = { pivot: [X, ly, Z], color: beamCol, speed: old ? 0.07 : fut ? 0.1 : 0.085 };
  // les marques propres à chaque âge
  if (mod) {
    // mât d'antennes, balise rouge, radar sur la galerie
    p.cyl(0.004, 0.004, 0.2, 4, X + 0.12, top + 0.01, Z - 0.08, C.metal);
    p.box(0.09, 0.004, 0.004, X + 0.12, top + 0.15, Z - 0.08, C.metal); p.box(0.06, 0.004, 0.004, X + 0.12, top + 0.19, Z - 0.08, C.metal);
    p.sphere(0.01, X + 0.12, top + 0.21, Z - 0.08, 0xff5a4a, 0);
    p.box(0.1, 0.012, 0.02, X - 0.13, top + 0.06, Z + 0.06, 0xe8ecf0, 0.6);
  }
  if (fut) for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.16, 0.006, 0.08), X + s * 0.24, top + 0.02, Z, 0x2a4a8a, 0, false, s * 0.35);
  // le logis du gardien : murs, soubassement, toit, auvent, porte, fenêtres à volets, cheminée qui fume, perron
  const gx = 0.52, gz = 0.5;
  if (!fut) {
    const wall = old ? C.cream : ind ? 0xf4f0e8 : 0xe8e8e4, roof = old ? C.thatch : ind ? 0xc8402e : C.slate;
    p.box(0.5, 0.025, 0.38, gx, 0.0, gz, old ? C.darkstone : 0x9a9fa6);
    p.box(0.46, 0.22, 0.34, gx, 0.012, gz, wall);
    p.gable(0.54, 0.18, 0.42, gx, 0.232, gz, roof);
    if (old) for (let i = 0; i < 5; i++) p.box(0.52, 0.006, 0.01, gx, 0.236 + i * 0.03, gz + 0.205 - i * 0.034, dark(roof, 1.1));
    else for (let i = 0; i < 5; i++) p.box(0.54, 0.004, 0.01, gx, 0.24 + i * 0.03, gz + 0.2 - i * 0.034, dark(roof, 0.88));
    p.box(0.07, 0.13, 0.02, gx - 0.1, 0.012, gz + 0.175, C.door);
    p.gable(0.14, 0.05, 0.07, gx - 0.1, 0.145, gz + 0.19, roof, Math.PI / 2 * 0);
    for (const s of [0.06, 0.16]) {
      p.box(0.07, 0.07, 0.016, gx + s, 0.075, gz + 0.175, 0xf4f0e8);
      p.box(0.052, 0.052, 0.02, gx + s, 0.084, gz + 0.176, C.win, 0, true);
      for (const t of [-1, 1]) p.box(0.02, 0.07, 0.01, gx + s + t * 0.047, 0.075, gz + 0.178, C.green);
    }
    p.box(0.05, 0.16, 0.05, gx + 0.15, 0.3, gz - 0.05, C.darkbrick); p.box(0.065, 0.015, 0.065, gx + 0.15, 0.455, gz - 0.05, dark(C.darkbrick, 0.8));
    smoke(gx + 0.15, 0.47, gz - 0.05, 0);
    p.box(0.09, 0.02, 0.06, gx - 0.1, 0.0, gz + 0.22, 0xb8b4ac);
    // tonneau d'eau de pluie, tas de bûches, échelle appuyée
    p.cyl(0.035, 0.04, 0.08, 8, gx + 0.3, 0.0, gz + 0.12, C.wood); p.cyl(0.037, 0.037, 0.008, 8, gx + 0.3, 0.075, gz + 0.12, C.metal);
    for (let i = 0; i < 6; i++) p.cyl(0.012, 0.012, 0.08, 5, gx + 0.3 + (i % 3) * 0.026, (i > 2 ? 0.022 : 0.0), gz - 0.08, C.wood, false, 0);
    for (const s of [-1, 1]) p.box(0.007, 0.2, 0.007, gx - 0.23, 0, gz + s * 0.03, C.wood, 0, false, 0.1);
    if (ind) { p.cyl(0.006, 0.006, 0.14, 4, gx - 0.28, 0, gz + 0.2, 0x2e3238); p.sphere(0.02, gx - 0.28, 0.14, gz + 0.2, 0xffe08a, 0); p.box(0.02, 0.025, 0.02, gx - 0.28, 0.135, gz + 0.2, 0xffd86b, 0, true); }
    if (mod) {
      for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.2, 0.008, 0.16), gx + s * 0.1, 0.33, gz + 0.1, 0x2a4a8a, 0, false, 0, 0.8);
    }
  } else {
    // module blanc à dôme de verre, liseré néon, arbre à lumière
    p.cyl(0.28, 0.3, 0.14, 14, gx, 0.0, gz, 0xe8eef4);
    p.cone(0.29, 0.14, 14, gx, 0.14, gz, 0xc4ccd6);
    p.add(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), gx, 0.2, gz, 0xbfefff, 0, true);
    p.add(new THREE.TorusGeometry(0.3, 0.007, 4, 24).rotateX(Math.PI / 2), gx, 0.04, gz, 0x6ae4ff, 0, 'neon');
    p.box(0.1, 0.1, 0.02, gx - 0.12, 0.0, gz + 0.28, 0x6ae4ff, 0.4, 'neon');
    p.cyl(0.006, 0.006, 0.3, 5, gx + 0.3, 0.0, gz - 0.28, C.metal);
    p.sphere(0.03, gx + 0.3, 0.32, gz - 0.28, 0x6ae4ff, 0);
    p.add(new THREE.IcosahedronGeometry(0.035, 0), gx + 0.3, 0.32, gz - 0.28, 0x6ae4ff, 0, 'neon');
  }
  // le mât du drapeau, près du logis : le drapeau flotte
  p.cyl(0.006, 0.008, 0.5, 5, 0.85, 0.0, 0.1, C.metal);
  p.sphere(0.012, 0.85, 0.5, 0.1, C.gold);
  { const f = sway([0.85, 0, 0.1], [0, 1, 0], 0.4, 0.8); f.box(0.2, 0.11, 0.004, 0.1, 0.38, 0, TEAM_FLAG); }
  // l'enclos : potager derrière le logis, clôture de piquets et lisses, rangs de légumes, quelques poules
  const ex = 0.6, ez = -0.4, ew = 0.62, ed = 0.46;
  p.box(ew - 0.06, 0.008, ed - 0.06, ex, 0.012, ez, old ? 0x6b4a2e : 0x5e4630);
  for (let i = 0; i < 5; i++) { p.box(ew - 0.12, 0.014, 0.025, ex, 0.018, ez - 0.16 + i * 0.08, 0x3f2e1e); for (let j = 0; j < 6; j++) p.sphere(0.022, ex - 0.22 + j * 0.088, 0.03, ez - 0.16 + i * 0.08, i % 2 ? 0x6fa85a : 0xd8863a, 0, 0.8); }
  for (const [cx, cz, w, d] of [[ex, ez - ed / 2, ew, 0.012], [ex, ez + ed / 2, ew, 0.012], [ex - ew / 2, ez, 0.012, ed], [ex + ew / 2, ez, 0.012, ed]]) {
    p.box(w, 0.012, d, cx, 0.05, cz, C.wood); p.box(w, 0.012, d, cx, 0.09, cz, C.wood);
  }
  for (let i = 0; i <= 6; i++) for (const e of [-1, 1]) {
    p.box(0.014, 0.12, 0.014, ex - ew / 2 + (i * ew) / 6, 0.0, ez + e * ed / 2, C.darkwood);
    if (i % 3 === 0) p.box(0.014, 0.12, 0.014, ex + e * ew / 2, 0.0, ez - ed / 2 + (i * ed) / 6, C.darkwood);
  }
  p.box(0.04, 0.03, 0.034, ex + 0.2, 0.012, ez + 0.1, 0xf4f0e8); p.box(0.03, 0.012, 0.016, ex + 0.2, 0.042, ez + 0.1, 0xd84a3e);
  p.box(0.024, 0.02, 0.028, ex - 0.25, 0.012, ez - 0.05, 0xa8663a);
  // le ponton de planches sur la grève, l'échelle, les bittes, les bouées, les caisses et le filet
  const pc = fut ? 0xdfe6ec : old ? C.wood : 0x8a6a48;
  p.box(0.55, 0.022, 0.12, -0.6, 0.025, 0.55, pc);
  for (let i = 0; i < 6; i++) p.box(0.004, 0.003, 0.11, -0.84 + i * 0.09, 0.047, 0.55, dark(pc, 0.8));
  for (const x of [-0.84, -0.72, -0.6, -0.48]) for (const s of [-1, 1]) p.cyl(0.011, 0.011, 0.07, 5, x, 0.0, 0.55 + s * 0.05, C.darkwood);
  for (const x of [-0.86, -0.4]) p.cyl(0.014, 0.017, 0.035, 6, x, 0.047, 0.5, 0x3a3f48);
  for (const s of [-1, 1]) p.box(0.008, 0.1, 0.008, -0.86, 0.0, 0.55 + s * 0.035, C.metal);
  for (let k = 0; k < 4; k++) p.box(0.04, 0.006, 0.008, -0.86, 0.01 + k * 0.02, 0.55, C.metal);
  p.add(new THREE.TorusGeometry(0.022, 0.009, 4, 10), -0.44, 0.075, 0.45, 0xd84a3e, 0);
  p.add(new THREE.TorusGeometry(0.02, 0.009, 4, 10).rotateX(Math.PI / 2), -0.5, 0.05, 0.62, 0xf4f4f0, 0);
  p.add(new THREE.TorusGeometry(0.03, 0.01, 4, 10).rotateX(Math.PI / 2), 0.25, 0.03, 0.9 - 0.2, 0xd84a3e, 0);
  p.cyl(0.02, 0.02, 0.02, 8, -0.2, 0.012, 0.85, 0xd84a3e); p.cyl(0.018, 0.018, 0.008, 8, -0.2, 0.032, 0.85, 0xf4f4f0); p.sphere(0.016, -0.2, 0.04, 0.85, 0xd84a3e, 0);
  p.sphere(0.02, 0.0, 0.026, 0.82, 0xf4f4f0, 0); p.sphere(0.02, 0.05, 0.026, 0.86, 0xd84a3e, 0);
  for (const [x, z, k] of [[-0.38, 0.3, 0], [-0.32, 0.32, 1], [-0.35, 0.28, 2]]) p.box(0.065, 0.045 + (k === 2 ? 0.0 : 0.0), 0.05, x, 0.012 + (k === 2 ? 0.045 : 0), z, k % 2 ? 0x8a6a48 : 0xa8804f, k * 0.3);
  p.cyl(0.03, 0.032, 0.06, 8, -0.28, 0.012, 0.42, C.wood);
  for (let i = 0; i < 5; i++) p.box(0.006, 0.05, 0.006, -0.1 + i * 0.03, 0.0, 0.62, C.darkwood);
  p.box(0.13, 0.002, 0.07, -0.04, 0.05, 0.62, 0xb8ab92); p.box(0.13, 0.002, 0.01, -0.04, 0.05, 0.62, 0xb8ab92, 0.0);
  // la barque tirée à sec près du ponton, calée sur deux chantiers : bois et voile carrée, coque de tôle, vedette, canot lisse
  const bx = -0.72, bz = 0.8, hullc = fut ? 0xf2f6fa : mod ? 0xf4f4f0 : ind ? 0x3a3f48 : 0x9a6a44;
  for (const dz of [-0.1, 0.1]) p.box(0.14, 0.02, 0.025, bx, 0.012, bz + dz, C.darkwood);
  p.add(new THREE.IcosahedronGeometry(1, 1).scale(0.07, 0.035, 0.22), bx, 0.038, bz, hullc, 0.0);
  p.add(new THREE.IcosahedronGeometry(1, 0).scale(0.052, 0.012, 0.19), bx, 0.058, bz, dark(hullc, 0.6), 0.0);
  p.box(0.12, 0.012, 0.014, bx, 0.058, bz - 0.04, C.wood); p.box(0.12, 0.012, 0.014, bx, 0.058, bz + 0.05, C.wood);
  if (old || ind) { p.cyl(0.004, 0.004, 0.24, 4, bx, 0.058, bz - 0.01, C.darkwood); p.box(0.14, 0.12, 0.004, bx, 0.12, bz - 0.01, old ? 0xf0e8d0 : 0xeae4d6); p.box(0.14, 0.012, 0.005, bx, 0.17, bz - 0.01, 0xd84a3e); }
  else p.box(0.06, 0.05, 0.08, bx, 0.06, bz + 0.02, fut ? 0xbfefff : 0x7fa0b8, 0, true);
  p.box(0.004, 0.004, 0.2, bx + 0.05, 0.02, bz - 0.2 + 0.12, 0xb8ab92);
  // la barque tirée sur la grève, à sec : coque retournée, rames, filet
  p.add(new THREE.IcosahedronGeometry(1, 1).scale(0.07, 0.035, 0.2), 0.0, 0.032, 0.45 + 0.0, 0x8a5a38, 0.5);
  p.box(0.012, 0.012, 0.22, 0.04, 0.05, 0.4, C.wood, 0.5); p.box(0.012, 0.012, 0.2, -0.04, 0.05, 0.46, C.wood, 0.5);
  // des mouettes : sur la lanterne, sur le toit, sur une bitte, au sol
  const gull = (x: number, y: number, z: number, ry = 0) => {
    const co = Math.cos(ry), si = Math.sin(ry), P = (u: number, hh: number): [number, number, number] => [x + co * u, y + hh, z - si * u];
    p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.5, 0.85, 0.9), ...P(0, 0.03), 0xf4f4f0, ry);
    p.add(new THREE.BoxGeometry(0.06, 0.008, 0.05), ...P(-0.005, 0.054), 0x9aa3ad, ry);
    p.add(new THREE.ConeGeometry(0.01, 0.034, 3).rotateZ(Math.PI / 2 + 0.2), ...P(-0.05, 0.044), 0x6a727c, ry);
    p.add(new THREE.IcosahedronGeometry(0.017, 0), ...P(0.043, 0.055), 0xf4f4f0, ry);
    p.add(new THREE.ConeGeometry(0.006, 0.02, 4).rotateZ(-Math.PI / 2), ...P(0.064, 0.052), 0xf2c23a, ry);
  };
  gull(X + rg - 0.02, top + 0.0, Z + 0.0, 0.8);
  gull(gx + 0.1, 0.4 - 0.02, gz + 0.0, 2.5);
  gull(-0.86, 0.047, 0.52, 0.2);
  gull(-0.1, 0.01, 0.95, 1.0);
  // quelques buissons et des herbes hautes
  for (const [x, z] of [[0.82, -0.8], [0.15, -0.75], [-0.1, 0.85], [0.88, 0.8]]) p.sphere(0.06, x, 0.02, z, 0x6fa85a, 0, 0.8);
  for (const [x, z] of [[0.3, 0.1], [0.28, 0.12], [0.1, -0.7]]) p.cone(0.012, 0.07, 4, x, 0.0, z, 0x8ab86a);
}

/**
 * Halle aux poissons (2 × 2) : au fond la halle (poteaux, tables à glace, rail à crochets, balance qui oscille, tonneaux de
 * saumure, blocs de glace) et son annexe ; devant, trois étals sous auvent rayé, filet qui sèche, séchoir, caisses de poissons
 * empilées, enseigne qui balance, pavé mouillé, mouettes et chat. Moyen Âge : soubassement de pierre, colombage, chaume,
 * fumoir de pierre et charrette. Industriel : brique, toit de zinc nervuré, lanterneau-horloge, cheminée de fumoir. Moderne :
 * béton, quai de chargement, chambre froide et camion frigorifique. Futur : verrière en arc, viviers lumineux, convoyeur,
 * hologramme et drone
 */
function fishmarket(p: Parts, age: number) {
  const fut = age >= 5, old = age <= 2, g = 0.032;
  const post = old ? C.darkwood : age === 3 ? C.darkbrick : age === 4 ? 0xa8aeb6 : 0xdde8f0;
  const wallC = old ? 0x8a6a48 : age === 3 ? C.brick : age === 4 ? 0xcfd4da : 0xbfe0ee;
  const baseC = old ? 0x8a8f96 : age === 3 ? 0x8a8478 : age === 4 ? 0x9aa0a8 : 0xc8d4dc;
  const tableC = old ? C.wood : age === 3 ? 0xa8aeb6 : age === 4 ? 0xd8dce2 : 0xeef4f8;
  const A1 = old ? 0xc8453a : age === 3 ? 0x2f5f9a : age === 4 ? 0x1f7ac0 : 0x6ae4ff, A2 = old ? 0xf2e8d0 : 0xf4f2ee;
  const FC = [0xc8d4dc, 0xe8925a, 0x6a8ab8, 0xd8b28c, 0xd8564a];
  // la forme d'un poisson : corps aplati, queue en éventail, nageoire dorsale ; tourné de ry autour de y
  const fish = (x: number, y: number, z: number, c: number, ry = 0, s = 1, glow: boolean = false) => {
    const co = Math.cos(ry), si = Math.sin(ry);
    p.add(new THREE.IcosahedronGeometry(0.03 * s, 1).scale(1.5, 0.5, 0.6), x, y, z, c, ry, glow);
    p.add(new THREE.ConeGeometry(0.02 * s, 0.04 * s, 4).rotateZ(-Math.PI / 2), x - co * 0.058 * s, y, z + si * 0.058 * s, dark(c, 0.88), ry, glow);
    p.add(new THREE.ConeGeometry(0.012 * s, 0.022 * s, 3), x - co * 0.005 * s, y + 0.016 * s, z + si * 0.005 * s, dark(c, 0.8), ry, glow);
  };
  // une caisse (bois, puis plastique) garnie de glace et de poissons ; `n` poissons en dessus
  const crate = (x: number, y: number, z: number, ry = 0, n = 3) => {
    const c = old ? C.wood : age === 3 ? 0xa88a64 : age === 4 ? 0x3c7fd8 : 0xeef4f8;
    p.box(0.15, 0.07, 0.1, x, y, z, c, ry);
    for (const s of [-1, 1]) p.box(0.152, 0.012, 0.102, x, y + 0.05 + (s > 0 ? 0 : -0.04), z, dark(c, 0.8), ry);
    p.box(0.13, 0.012, 0.08, x, y + 0.07, z, 0xe4f2fa, ry);
    for (let i = 0; i < n; i++) fish(x + (i - (n - 1) / 2) * 0.04 * Math.cos(ry), y + 0.09, z - (i - (n - 1) / 2) * 0.04 * Math.sin(ry) + (i % 2 ? 0.015 : -0.015), FC[(i + Math.round(x * 10)) % 5], ry, 0.8);
  };
  const barrel = (x: number, z: number, c = 0x8a5a3a, open = true) => {
    p.cyl(0.05, 0.05, 0.11, 8, x, g, z, c);
    for (const y of [0.012, 0.085]) p.cyl(0.054, 0.054, 0.01, 8, x, g + y, z, 0x4a3a2c);
    if (open) p.cyl(0.044, 0.044, 0.006, 8, x, g + 0.108, z, 0x6a8aa8);
  };
  // un étal : table, plateau de glace garni, auvent rayé incliné, valance festonnée, ardoise du prix
  const stall = (x: number, z: number, seed: number) => {
    p.box(0.4, 0.025, 0.22, x, g + 0.11, z, tableC);
    p.box(0.4, 0.1, 0.012, x, g + 0.012, z + 0.1, dark(tableC, 0.85));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.02, 0.11, 0.02, x + sx * 0.18, g, z + sz * 0.09, dark(tableC, 0.8));
    p.box(0.36, 0.014, 0.18, x, g + 0.135, z, fut ? 0x6ae4ff : 0xdff0f8, 0, fut ? 'neon' : false);
    p.box(0.37, 0.02, 0.012, x, g + 0.135, z + 0.09, tableC);
    for (let i = 0; i < 8; i++) fish(x - 0.14 + (i % 4) * 0.093, g + 0.158, z + (i < 4 ? -0.045 : 0.04), FC[(i + seed) % 5], (i % 3 - 1) * 0.15, 0.9);
    p.box(0.07, 0.04, 0.008, x + 0.12, g + 0.15, z + 0.112, 0xf4f2ee, 0.2, false, 0.15);
    p.box(0.05, 0.004, 0.009, x + 0.12, g + 0.17, z + 0.114, 0x2a2420, 0.2, false, 0.15);
    for (const sx of [-1, 1]) {
      p.box(0.018, 0.34, 0.018, x + sx * 0.19, g, z - 0.1, post);
      p.box(0.018, 0.24, 0.018, x + sx * 0.19, g, z + 0.13, post);
    }
    const tilt = Math.atan2(0.1, 0.25), len = Math.hypot(0.1, 0.25);
    for (let i = 0; i < 6; i++) {
      const cx = x - 0.2 + (i + 0.5) * (0.4 / 6), c = i % 2 ? A2 : A1;
      p.add(new THREE.BoxGeometry(0.4 / 6, 0.012, len + 0.02), cx, g + 0.29, z + 0.015, c, 0, false, 0, tilt);
      p.box(0.4 / 6, 0.03, 0.01, cx, g + 0.215, z + 0.145, c);
      p.add(new THREE.ConeGeometry(0.4 / 12, 0.02, 4).rotateX(Math.PI), cx, g + 0.205, z + 0.145, c, Math.PI / 4);
    }
    if (!old) p.box(0.4, 0.008, 0.012, x, g + 0.305, z - 0.1, fut ? 0x6ae4ff : dark(A1, 0.85), 0, fut ? 'neon' : false);
  };
  // un filet de pêche tendu entre deux piquets : cordes, mailles, flotteurs
  const net = (x0: number, x1: number, z: number) => {
    const w = x1 - x0, cx = (x0 + x1) / 2, rope = 0xb89a68;
    for (const x of [x0, x1]) p.cyl(0.011, 0.014, 0.34, 5, x, g, z, C.darkwood);
    p.box(w, 0.008, 0.008, cx, g + 0.31, z, rope);
    for (let i = 0; i <= Math.round(w / 0.045); i++) p.box(0.004, 0.2 - hash2(i, 3, 77) * 0.06, 0.004, x0 + 0.02 + i * 0.045, g + 0.11 + hash2(i, 3, 77) * 0.06, z, rope);
    for (const y of [0.17, 0.23, 0.28]) p.box(w - 0.02, 0.004, 0.004, cx, g + y, z, rope, 0, false, y === 0.23 ? 0.02 : -0.02);
    for (let i = 0; i < 5; i++) p.sphere(0.014, x0 + 0.04 + i * (w - 0.08) / 4, g + 0.3, z + 0.012, i % 2 ? 0xe8662a : 0xf2f2ee);
  };
  // un séchoir à poissons : deux montants, deux perches, poissons ouverts accrochés par la queue
  const rack = (x: number, z: number) => {
    for (const s of [-1, 1]) p.box(0.016, 0.3, 0.016, x + s * 0.2, g, z, C.darkwood);
    for (const y of [0.3, 0.2]) p.box(0.42, 0.01, 0.012, x, g + y, z, C.wood);
    for (let i = 0; i < 9; i++) {
      const y = i % 2 ? 0.2 : 0.3, c = i % 3 === 0 ? 0xa8683a : i % 3 === 1 ? 0xc89a62 : 0x8a8a8a;
      p.box(0.022, 0.08, 0.008, x - 0.17 + i * 0.043, g + y - 0.08, z, c);
      p.box(0.014, 0.012, 0.008, x - 0.17 + i * 0.043, g + y - 0.003, z, dark(c, 0.8));
    }
  };
  // une mouette perchée (son bec vers +x tourné de ry)
  const gull = (x: number, y: number, z: number, ry = 0) => {
    const co = Math.cos(ry), si = Math.sin(ry), P = (u: number, h: number): [number, number, number] => [x + co * u, y + h, z - si * u];
    p.add(new THREE.IcosahedronGeometry(0.035, 0).scale(1.5, 0.85, 0.9), ...P(0, 0.035), 0xf4f4f0, ry);
    p.add(new THREE.BoxGeometry(0.07, 0.01, 0.06), ...P(-0.005, 0.062), 0x9aa3ad, ry);
    p.add(new THREE.ConeGeometry(0.012, 0.04, 3).rotateZ(Math.PI / 2 + 0.2), ...P(-0.06, 0.05), 0x6a727c, ry);
    p.add(new THREE.IcosahedronGeometry(0.02, 0), ...P(0.05, 0.065), 0xf4f4f0, ry);
    p.add(new THREE.ConeGeometry(0.007, 0.024, 4).rotateZ(-Math.PI / 2), ...P(0.075, 0.062), 0xf2c23a, ry);
    p.add(new THREE.BoxGeometry(0.006, 0.03, 0.006), ...P(0, 0.015), 0xe8a23a, ry);
  };
  // le chat du marché, assis, queue enroulée
  const cat = (x: number, z: number, ry: number) => {
    const co = Math.cos(ry), si = Math.sin(ry), P = (u: number, w: number): [number, number] => [x + co * u + si * w, z - si * u + co * w];
    p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.1, 1.1, 0.8), x, g + 0.03, z, 0xd8884a, ry);
    p.sphere(0.022, P(0.02, 0)[0], g + 0.07, P(0.02, 0)[1], 0xd8884a);
    for (const w of [-0.012, 0.012]) p.cone(0.008, 0.02, 3, P(0.025, w)[0], g + 0.085, P(0.025, w)[1], 0xb86a30);
    p.add(new THREE.TorusGeometry(0.022, 0.007, 3, 8, Math.PI * 1.4), P(-0.03, 0.02)[0], g + 0.02, P(-0.03, 0.02)[1], 0xd8884a, ry + Math.PI / 2, false, 0, Math.PI / 2);
  };

  // ---- le sol : herbe, dallage de pavés, taches de glace (pas de flaques : aucune eau dessinée)
  sink(0.012);
  p.box(1.84, 0.02, 1.76, 0, 0.012, 0.02, dark(baseC, 0.82));
  if (fut) {
    p.box(1.8, 0.008, 1.72, 0, g, 0.02, baseC);
    for (const s of [-1, 1]) p.box(0.012, 0.004, 1.5, 0.72 + s * 0.09, g + 0.008, 0.1, 0x6ae4ff, 0, 'neon');
    for (let k = 0; k < 5; k++) p.box(1.7, 0.004, 0.006, 0, g + 0.008, -0.7 + k * 0.4, 0xa8b8c4);
  } else {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) p.box(0.19, 0.008, 0.19, -0.8 + i * 0.2, g, -0.8 + j * 0.2, dark(baseC, 0.88 + hash2(i, j, 31) * 0.22));
  }
  for (const [x, z] of [[-0.64, 0.5], [-0.2, 0.5], [0.24, 0.5]]) p.box(0.14, 0.004, 0.08, x + 0.05, g + 0.008, z + 0.04, 0xeaf6fc, 0.2);

  // ---- la halle : murs du fond et de gauche, soubassement, charpente, toit
  const x0 = -0.88, x1 = 0.45, W = x1 - x0, cx = (x0 + x1) / 2, zb = -0.88, zf = -0.1, D = zf - zb, cz = (zb + zf) / 2, wh = 0.42, top = g + wh;
  p.box(W, wh, 0.04, cx, g, zb + 0.02, wallC);
  p.box(0.04, wh, D, x0 + 0.02, g, cz, wallC);
  p.box(0.04, wh, D, x1 - 0.02, g, cz, wallC);
  if (old) {
    // soubassement de pierre, colombage, fenêtres allumées
    p.box(W + 0.02, 0.14, 0.05, cx, g, zb + 0.02, C.darkstone);
    p.box(0.05, 0.14, D + 0.01, x0 + 0.02, g, cz, C.darkstone);
    for (let i = 0; i <= 6; i++) p.box(0.025, wh - 0.14, 0.012, x0 + 0.06 + i * ((W - 0.12) / 6), g + 0.14, zb + 0.046, C.darkwood);
    p.box(W, 0.02, 0.014, cx, g + 0.32, zb + 0.046, C.darkwood);
    for (let i = 0; i <= 4; i++) p.box(0.012, wh - 0.14, 0.025, x0 - 0.002, g + 0.14, zb + 0.06 + i * ((D - 0.12) / 4), C.darkwood);
    for (const z of [-0.7, -0.45]) p.box(0.012, 0.09, 0.07, x0 - 0.004, g + 0.2, z, C.win, 0, true);
  } else if (age === 3) {
    p.box(W + 0.02, 0.1, 0.05, cx, g, zb + 0.02, 0x8a8478);
    p.box(0.05, 0.1, D + 0.01, x0 + 0.02, g, cz, 0x8a8478);
    for (let i = 0; i <= 6; i++) p.box(0.04, wh, 0.02, x0 + 0.04 + i * ((W - 0.08) / 6), g, zb + 0.05, C.darkbrick);
    for (const z of [-0.75, -0.5, -0.25]) { p.box(0.012, 0.14, 0.07, x0 - 0.004, g + 0.2, z, C.win, 0, true); p.box(0.016, 0.02, 0.09, x0 - 0.006, g + 0.34, z, 0xd8d2c4); }
  } else if (age === 4) {
    p.box(W + 0.02, 0.03, 0.05, cx, g, zb + 0.02, 0x8a8f96);
    for (const z of [-0.78, -0.5, -0.22]) p.box(0.012, 0.1, 0.12, x0 - 0.004, g + 0.24, z, 0x6a90b8);
    p.box(0.014, 0.02, D, x0 - 0.004, g + 0.38, cz, 0x1f7ac0);
  } else {
    for (let i = 0; i <= 6; i++) p.box(0.016, wh, 0.016, x0 + 0.04 + i * ((W - 0.08) / 6), g, zb + 0.05, 0xf4f8fb);
    for (let i = 0; i <= 3; i++) p.box(0.016, wh, 0.016, x0 - 0.002, g, zb + 0.08 + i * ((D - 0.16) / 3), 0xf4f8fb);
  }
  // poteaux de la façade ouverte et sa poutre
  for (const x of [x0 + 0.03, -0.55, -0.2, 0.15, x1 - 0.03]) p.box(0.05, wh, 0.05, x, g, zf, post);
  p.box(W, 0.045, 0.06, cx, top - 0.045, zf, post);
  if (old) for (const x of [-0.55, -0.2, 0.15]) for (const s of [-1, 1]) p.box(0.03, 0.03, 0.05, x + s * 0.06, top - 0.075, zf, post, 0, false, s * 0.8);
  // le toit
  const rh = 0.3, ang = Math.atan2(rh, (D + 0.16) / 2), slope = Math.hypot((D + 0.16) / 2, rh);
  if (old) {
    p.gable(W + 0.16, rh, D + 0.16, cx, top, cz, C.thatch);
    for (const f of [0.22, 0.45, 0.68]) for (const s of [-1, 1]) p.box(W + 0.16, 0.012, 0.03, cx, top + rh * f + 0.002, cz + s * ((D + 0.16) / 2) * (1 - f), dark(C.thatch, 0.9 - f * 0.1), 0, false, 0);
    p.box(W + 0.18, 0.03, 0.04, cx, top + rh - 0.005, cz, C.darkwood);
    for (const s of [-1, 1]) p.box(0.016, 0.1, 0.016, cx + s * (W / 2 + 0.07), top + rh - 0.03, cz, C.darkwood, 0, false, s * 0.5);
    // lanterne de la poutre
    p.cyl(0.003, 0.003, 0.05, 3, 0.15, top - 0.1, zf + 0.04, 0x3a3030); p.box(0.03, 0.04, 0.03, 0.15, top - 0.14, zf + 0.04, 0xffd68a, 0, true);
  } else if (age === 3) {
    p.gable(W + 0.12, rh, D + 0.16, cx, top, cz, 0x9aa6b2);
    for (let i = 0; i <= 12; i++) for (const s of [-1, 1])
      p.add(new THREE.BoxGeometry(0.014, 0.012, slope), cx - W / 2 - 0.04 + i * ((W + 0.08) / 12), top + rh / 2 + 0.006, cz + s * ((D + 0.16) / 4), 0xb4bec8, 0, false, 0, s * ang);
    p.box(W + 0.14, 0.025, 0.035, cx, top + rh - 0.004, cz, 0x6a727c);
    // lanterneau à horloge au faîte
    p.box(0.14, 0.12, 0.12, cx + 0.1, top + rh - 0.01, cz, C.darkbrick);
    p.pyramid(0.18, 0.1, 0.16, cx + 0.1, top + rh + 0.11, cz, 0x6a727c);
    p.cyl(0.04, 0.04, 0.012, 12, cx + 0.1, top + rh + 0.03, cz + 0.062, C.white, false, 0); p.box(0.008, 0.032, 0.006, cx + 0.1, top + rh + 0.038, cz + 0.07, 0x2a2420);
    p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12).rotateX(Math.PI / 2), cx + 0.1, top + rh + 0.075, cz + 0.064, C.white);
    p.box(0.008, 0.032, 0.006, cx + 0.1, top + rh + 0.06, cz + 0.072, 0x2a2420);
    p.box(0.026, 0.008, 0.006, cx + 0.112, top + rh + 0.073, cz + 0.072, 0x2a2420);
    p.box(0.14, 0.02, 0.1, cx - 0.35, top + rh - 0.12, cz - 0.1, 0x6a727c);
  } else if (age === 4) {
    p.box(W + 0.12, 0.05, D + 0.14, cx, top, cz, 0xc4c8ce);
    p.box(W + 0.12, 0.05, 0.012, cx, top + 0.05, cz + D / 2 + 0.07, 0xa8aeb6);
    p.box(W + 0.12, 0.05, 0.012, cx, top + 0.05, cz - D / 2 - 0.07, 0xa8aeb6);
    for (const [x, z] of [[-0.6, -0.55], [-0.3, -0.45], [0.05, -0.6]]) { p.box(0.14, 0.08, 0.12, x, top + 0.05, z, 0xe8ecf0); p.cyl(0.04, 0.04, 0.006, 8, x, top + 0.13, z, 0x3a3f48); }
    for (let i = 0; i < 3; i++) p.add(new THREE.BoxGeometry(0.2, 0.01, 0.14), -0.7 + i * 0.25, top + 0.1, -0.3, 0x2a4a8a, 0, false, 0, 0.3);
    p.box(W + 0.12, 0.02, 0.014, cx, top - 0.02, zf + 0.075, 0x1f7ac0);
    p.box(0.5, 0.07, 0.014, -0.2, top + 0.04, zf + 0.076, 0xf4f4f0);
    p.box(0.42, 0.03, 0.01, -0.2, top + 0.06, zf + 0.085, 0x1f7ac0, 0, true);
  } else {
    // verrière en arc, ses nervures et ses liserés lumineux
    p.add(new THREE.CylinderGeometry(1, 1, W + 0.08, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, rh, (D + 0.1) / 2), cx, top, cz, 0xbfe0ee);
    for (let i = 0; i <= 5; i++) p.add(new THREE.TorusGeometry(1, 0.012, 3, 14, Math.PI).rotateY(Math.PI / 2).scale(1, rh + 0.005, (D + 0.1) / 2 + 0.005), x0 - 0.02 + i * ((W + 0.04) / 5), top, cz, 0xf4f8fb);
    for (const s of [-1, 1]) p.box(W + 0.08, 0.012, 0.012, cx, top, cz + s * ((D + 0.1) / 2), 0x6ae4ff, 0, 'neon');
    p.box(W + 0.08, 0.012, 0.012, cx, top + rh, cz, 0x6ae4ff, 0, 'neon');
    // enseigne à l'avant de l'arc
    p.box(0.5, 0.07, 0.012, -0.2, top + 0.02, zf + 0.1, 0x2e3440);
    p.box(0.46, 0.05, 0.014, -0.2, top + 0.03, zf + 0.1, 0x4ff0ff, 0, 'neon');
    fish(-0.2, top + 0.055, zf + 0.112, 0x2e3440, 0, 1.2);
  }

  // ---- l'intérieur : tables à glace, rail à crochets, balance qui oscille, saumure, blocs de glace, caisses
  const hook = (x: number, y: number, z: number, c: number) => { p.box(0.005, 0.04, 0.005, x, y - 0.04, z, 0x6a727c); p.box(0.016, 0.005, 0.005, x + 0.006, y - 0.042, z, 0x6a727c); fish(x, y - 0.075, z, c, Math.PI / 2 + 0.2, 0.9); };
  p.box(1.1, 0.012, 0.012, -0.35, top - 0.06, -0.72, old ? C.darkwood : 0x8a8f96);
  for (const x of [-0.9, 0.2]) p.box(0.012, 0.06, 0.012, x + 0.04, top - 0.12, -0.72, old ? C.darkwood : 0x8a8f96);
  for (let i = 0; i < 8; i++) hook(-0.85 + i * 0.14, top - 0.06, -0.72, FC[i % 5]);
  for (const [x, z] of [[-0.55, -0.4], [-0.12, -0.4]]) {
    p.box(0.4, 0.13, 0.22, x, g, z, tableC);
    p.box(0.38, 0.014, 0.2, x, g + 0.13, z, fut ? 0x6ae4ff : 0xdff0f8, 0, fut ? 'neon' : false);
    for (let i = 0; i < 5; i++) fish(x - 0.14 + i * 0.07, g + 0.152, z + (i % 2 ? 0.04 : -0.04), FC[(i + Math.round(x * 10)) % 5], 0.1 * i, 0.85);
  }
  barrel(-0.8, -0.8); barrel(-0.7, -0.8, 0x6a4a34); barrel(-0.75, -0.7, 0x8a5a3a);
  for (let i = 0; i < 3; i++) p.add(new THREE.IcosahedronGeometry(0.05, 0).scale(1, 0.5, 1), -0.75 + (i - 1) * 0.02, g + 0.118 + i * 0.002, -0.7, 0xc8d4dc, i);
  for (const [x, y, z] of [[0.3, 0, -0.78], [0.3, 0.07, -0.78], [0.18, 0, -0.78]]) crate(x, g + y, z, 0.05);
  for (let k = 0; k < 3; k++) p.box(0.09, 0.07, 0.08, 0.38, g + k * 0.07, -0.55, 0xdceaf4, 0.12 * k);
  // la balance : montant fixe, fléau et plateaux qui oscillent
  p.box(0.014, 0.24, 0.014, 0.1, g, -0.42, C.darkwood);
  p.box(0.06, 0.008, 0.04, 0.1, g, -0.42, C.darkwood);
  const bal = swing([0.1, g + 0.25, -0.42], [0, 0, 1], 0.1, 0.3);
  bal.box(0.26, 0.01, 0.01, 0, -0.005, 0, old ? C.darkwood : 0x6a727c);
  bal.box(0.01, 0.025, 0.01, 0, 0.005, 0, 0x6a727c);
  for (const s of [-1, 1]) {
    bal.box(0.003, 0.1, 0.003, s * 0.12, -0.105, 0, 0x6a727c);
    bal.cyl(0.05, 0.035, 0.014, 8, s * 0.12, -0.12, 0, C.metal);
  }
  fish(-0.02, g + 0.0 + 0.25 - 0.12 + 0.02, -0.42, 0xc8d4dc, 0, 0.9);
  p.box(0.025, 0.02, 0.025, 0.22, g + 0.13, -0.42, 0x3a3f48);

  // ---- l'annexe : fumoir (pierre, brique), chambre froide, viviers ; à l'avant, étals, filet, séchoir, caisses
  const ax = 0.7;
  if (old) {
    p.box(0.36, 0.3, 0.36, ax, g, -0.66, C.stone);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) p.box(0.06 + (i % 2) * 0.02, 0.012, 0.012, ax - 0.15 + i * 0.07, g + 0.03 + j * 0.12, -0.478, C.darkstone);
    p.gable(0.44, 0.14, 0.44, ax, g + 0.3, -0.66, C.darkwood, Math.PI / 2);
    p.box(0.07, 0.2, 0.07, ax + 0.1, g + 0.34, -0.74, C.darkstone);
    p.box(0.09, 0.02, 0.09, ax + 0.1, g + 0.54, -0.74, 0x6a6a68);
    smoke(ax + 0.1, g + 0.58, -0.74, 1);
    p.box(0.1, 0.18, 0.012, ax - 0.04, g, -0.476, 0x2a2420);
    p.box(0.07, 0.012, 0.014, ax - 0.04, g + 0.1, -0.474, 0xff8a3a, 0, true);
    for (let i = 0; i < 3; i++) p.add(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6).rotateZ(Math.PI / 2), ax + 0.12, g + 0.018 + (i === 2 ? 0.034 : 0), -0.42 + (i === 2 ? 0.015 : i * 0.036), 0x8a6a48);
  } else if (age === 3) {
    p.box(0.34, 0.26, 0.34, ax - 0.02, g, -0.68, C.brick);
    for (let k = 0; k < 4; k++) p.box(0.34, 0.01, 0.35, ax - 0.02, g + 0.05 + k * 0.06, -0.68, C.darkbrick);
    p.add(new THREE.BoxGeometry(0.4, 0.02, 0.4), ax - 0.02, g + 0.28, -0.68, 0x9aa6b2, 0, false, 0.12);
    p.box(0.09, 0.17, 0.012, ax - 0.05, g, -0.505, 0x2a2420);
    p.cyl(0.032, 0.045, 0.62, 8, ax + 0.12, g, -0.78, C.darkbrick);
    p.cyl(0.04, 0.034, 0.03, 8, ax + 0.12, g + 0.62, -0.78, 0x3a3f48);
    for (const y of [0.2, 0.4]) p.cyl(0.048, 0.048, 0.01, 8, ax + 0.12, g + y, -0.78, 0x3a3f48);
    smoke(ax + 0.12, g + 0.68, -0.78, 2);
    p.box(0.1, 0.07, 0.012, ax + 0.1, g + 0.12, -0.508, C.win, 0, true);
  } else if (age === 4) {
    // chambre froide : caisson isolé, porte frigorifique à rideau, groupes de froid sur le toit
    p.box(0.4, 0.38, 0.4, ax - 0.02, g, -0.68, 0xe8ecf0);
    p.box(0.42, 0.02, 0.42, ax - 0.02, g + 0.38, -0.68, 0xb8bcc2);
    p.box(0.16, 0.26, 0.012, ax - 0.04, g, -0.478, 0x9aa0a8);
    p.box(0.12, 0.22, 0.014, ax - 0.04, g, -0.472, 0x6a9ac8);
    for (let k = 0; k < 5; k++) p.box(0.002, 0.2, 0.016, ax - 0.09 + k * 0.025, g + 0.01, -0.466, 0xdff0f8);
    p.box(0.012, 0.05, 0.02, ax + 0.04, g + 0.1, -0.47, 0x3a3f48);
    p.box(0.1, 0.04, 0.008, ax + 0.1, g + 0.26, -0.478, 0x1f7ac0); p.box(0.07, 0.016, 0.01, ax + 0.1, g + 0.27, -0.474, 0xf4f4f0);
    for (const dx of [-0.08, 0.08]) { p.box(0.12, 0.06, 0.12, ax - 0.02 + dx, g + 0.4, -0.7, 0xc4c8ce); p.cyl(0.04, 0.04, 0.006, 8, ax - 0.02 + dx, g + 0.46, -0.7, 0x3a3f48); }
  } else {
    // viviers cylindriques lumineux (verre et néon), tuyauterie vers la halle
    for (const [x, z] of [[ax - 0.08, -0.68], [ax + 0.12, -0.5]]) {
      p.cyl(0.15, 0.15, 0.3, 14, x, g, z, 0xbfe0ee);
      p.cyl(0.13, 0.13, 0.26, 14, x, g + 0.02, z, 0x4ff0ff, 'neon');
      p.cyl(0.16, 0.16, 0.014, 14, x, g + 0.3, z, 0xdde8f0);
      p.cyl(0.16, 0.16, 0.014, 14, x, g, z, 0xdde8f0);
      p.add(new THREE.TorusGeometry(0.15, 0.007, 3, 16).rotateX(Math.PI / 2), x, g + 0.16, z, 0x2e3440);
    }
    p.box(0.18, 0.02, 0.02, ax - 0.18, g + 0.12, -0.55, 0x8a96a2);
    p.box(0.02, 0.02, 0.3, ax - 0.27, g + 0.12, -0.65, 0x8a96a2);
  }

  // l'avant : trois étals, deux clients, le marchand
  stall(-0.64, 0.3, 0); stall(-0.2, 0.3, 2); stall(0.24, 0.3, 4);
  figure(p, -0.2, 0.1, old ? 0xe8e0c8 : 0x2a6ab0, 0.1);
  figure(p, -0.42, 0.56, 0xa8443a, Math.PI + 0.2);
  figure(p, 0.04, 0.58, 0x4a7a3a, Math.PI - 0.3);
  if (age <= 3) { net(-0.88, -0.48, 0.82); rack(0.1, 0.82); }
  else if (age === 4) { for (let i = 0; i < 3; i++) { p.box(0.3, 0.03, 0.24, 0.0 - 0.04 * i + 0.08, g, 0.8, 0xc4a068, i * 0.1); p.box(0.3, 0.018, 0.26, -0.14 + 0.08 * i, g + 0.03, 0.8, 0xc4a068); } for (let i = 0; i < 4; i++) crate(-0.3 + i * 0.17, g + 0.05, 0.8, 0, 4); net(-0.88, -0.5, 0.82); }
  else { holoBoard(p, 0.05, g, 0.8, 0.55, 0.2, 0x6ae4ff, 0, 3); fish(0.05, g + 0.17, 0.82, 0xffffff, 0, 1.5, true); }
  // charrette (Moyen Âge, industriel), camion frigorifique (moderne), convoyeur (futur)
  const wheel = (x: number, y: number, z: number, r: number, c: number, w = 0.02) => p.add(new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2), x, y, z, c);
  if (age <= 3) {
    p.box(0.3, 0.04, 0.2, 0.72, g + 0.1, 0.4, old ? C.wood : 0x8a6a48);
    for (const s of [-1, 1]) { p.box(0.012, 0.06, 0.2, 0.72 + s * 0.15, g + 0.14, 0.4, C.darkwood); p.box(0.3, 0.06, 0.012, 0.72, g + 0.14, 0.4 + s * 0.1, C.darkwood); }
    p.box(0.012, 0.012, 0.22, 0.72 + 0.12, g + 0.12, 0.62, C.darkwood); p.box(0.012, 0.012, 0.22, 0.72 - 0.12, g + 0.12, 0.62, C.darkwood);
    wheel(0.72 - 0.17, g + 0.07, 0.4, 0.07, old ? C.darkwood : 0x3a3f48, 0.016); wheel(0.72 + 0.17, g + 0.07, 0.4, 0.07, old ? C.darkwood : 0x3a3f48, 0.016);
    p.box(0.26, 0.012, 0.16, 0.72, g + 0.14, 0.4, 0xdff0f8);
    for (let i = 0; i < 5; i++) fish(0.64 + (i % 3) * 0.07, g + 0.17 + (i > 2 ? 0.02 : 0), 0.36 + (i % 2) * 0.08, FC[i], (i % 3) * 0.4, 0.9);
  } else if (age === 4) {
    p.box(0.3, 0.05, 0.62, 0.72, g + 0.05, 0.38, 0x3a3f48);
    p.box(0.3, 0.3, 0.48, 0.72, g + 0.1, 0.24, 0xf4f6f8);
    p.box(0.31, 0.03, 0.48, 0.72, g + 0.2, 0.24, 0x1f7ac0);
    p.box(0.22, 0.05, 0.08, 0.72, g + 0.4, 0.06, 0xc4c8ce); p.cyl(0.025, 0.025, 0.006, 8, 0.72, g + 0.45, 0.06, 0x3a3f48);
    p.box(0.3, 0.2, 0.18, 0.72, g + 0.1, 0.62, 0x1f7ac0);
    p.box(0.26, 0.07, 0.01, 0.72, g + 0.2, 0.71, 0x9db4c6);
    for (const s of [-1, 1]) { p.box(0.04, 0.02, 0.01, 0.72 + s * 0.1, g + 0.13, 0.712, 0xffffcc, 0, true); fish(0.72 + s * 0.157, g + 0.25, 0.26, 0x1f7ac0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 1.3); }
    for (const z of [0.1, 0.34, 0.62]) for (const s of [-1, 1]) wheel(0.72 + s * 0.16, g + 0.055, z, 0.055, 0x1c1f24, 0.04);
  } else {
    // convoyeur : tapis sombre, rails lumineux, bacs de poissons, bras robotisé en bout de ligne
    p.box(0.1, 0.03, 0.9, 0.72, g + 0.1, 0.4, 0x2e3440);
    for (const s of [-1, 1]) p.box(0.012, 0.03, 0.9, 0.72 + s * 0.06, g + 0.1, 0.4, 0x6ae4ff, 0, 'neon');
    for (const z of [0.0, 0.3, 0.6, 0.85]) { p.box(0.14, 0.022, 0.022, 0.72, g + 0.08, z - 0.02, 0x8a96a2); for (const s of [-1, 1]) p.box(0.02, 0.08, 0.02, 0.72 + s * 0.06, g, z - 0.02, 0xdde8f0); }
    for (const z of [0.08, 0.38, 0.62]) { p.box(0.08, 0.04, 0.1, 0.72, g + 0.13, z, 0x4ff0ff, 0, 'neon'); fish(0.72, g + 0.185, z, 0xffffff, Math.PI / 2, 0.9, true); }
    p.cyl(0.04, 0.05, 0.05, 8, 0.86, g, 0.84, 0xdde8f0);
    p.box(0.03, 0.2, 0.03, 0.86, g + 0.05, 0.84, 0xf4f8fb);
    p.add(new THREE.BoxGeometry(0.03, 0.2, 0.03), 0.8, g + 0.24, 0.84, 0xf4f8fb, 0, false, 1.1);
    p.box(0.04, 0.04, 0.04, 0.74, g + 0.3, 0.84, 0x6ae4ff, 0, 'neon');
  }
  // caisses empilées (poissons à l'air) à l'angle avant, tonneaux et ancre
  crate(0.45, g, 0.8, 0.15); crate(0.45, g + 0.07, 0.8, -0.1, 2); crate(0.28, g, 0.86, -0.2, 4);
  if (age <= 3) { barrel(-0.86, 0.6, 0x8a5a3a, false); barrel(-0.86, 0.5, 0x6a4a34, false); }
  // l'enseigne qui balance : un poisson peint (bois), émaillé (industriel) ou en caisson lumineux (moderne) ; futur : hologramme tournant
  if (!fut) {
    const sg = sway([0.45, top + 0.01, zf + 0.12], [0, 0, 1], 0.14, 0.55);
    sg.box(0.003, 0.05, 0.003, -0.05, -0.05, 0, 0x3a3030); sg.box(0.003, 0.05, 0.003, 0.05, -0.05, 0, 0x3a3030);
    sg.box(0.15, 0.1, 0.014, 0, -0.15, 0, age === 4 ? 0x1f7ac0 : old ? C.wood : 0x2f5f9a);
    for (const s of [-1, 1]) fish(0, -0.15 + 0.03, s * 0.012, 0xf4f2ee, 0, 1.4);
    p.box(0.16, 0.012, 0.02, 0.45, top, zf + 0.12, post); p.box(0.012, 0.012, 0.12, 0.45, top, zf + 0.06, post);
  } else {
    p.cyl(0.05, 0.06, 0.04, 10, -0.86, g, 0.2, 0xdde8f0);
    p.add(new THREE.TorusGeometry(0.045, 0.006, 3, 12).rotateX(Math.PI / 2), -0.86, g + 0.07, 0.2, 0x6ae4ff, 0, 'neon');
    const hg = turning([-0.86, g + 0.19, 0.2], [0, 1, 0], 0.4);
    hg.add(new THREE.IcosahedronGeometry(0.04, 1).scale(1.5, 0.5, 0.6), 0, 0, 0, 0x4ff0ff, 0, 'neon');
    hg.add(new THREE.ConeGeometry(0.025, 0.05, 4).rotateZ(-Math.PI / 2), -0.075, 0, 0, 0x4ff0ff, 0, 'neon');
    // drone de livraison
    p.box(0.08, 0.025, 0.08, 0.3, g + 0.6, 0.55, 0xf4f8fb);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.box(0.1, 0.006, 0.006, 0.3 + dx * 0.04, g + 0.63, 0.55 + dz * 0.04, 0x6a727c, Math.PI / 4 * dx * dz); p.cyl(0.03, 0.03, 0.004, 8, 0.3 + dx * 0.065, g + 0.64, 0.55 + dz * 0.065, 0xa8b8c4); }
    p.box(0.05, 0.03, 0.05, 0.3, g + 0.57, 0.55, 0x4ff0ff, 0, 'neon');
  }
  // lampadaire
  if (!fut) {
    p.box(0.014, 0.3, 0.014, -0.9, g, 0.04, old ? C.darkwood : 0x3a3f48);
    p.box(0.05, 0.06, 0.05, -0.9, g + 0.3, 0.04, 0xffd68a, 0, true);
    p.pyramid(0.07, 0.04, 0.07, -0.9, g + 0.36, 0.04, old ? C.darkwood : 0x3a3f48);
  }
  // mouettes et chat
  gull(cx - 0.05, top + rh * (old ? 1 : age === 3 ? 1 : 0) + (age === 4 ? 0.1 : 0.02), cz, 0.4);
  if (!fut) gull(0.45, g + 0.07 * 2 + 0.07 + 0.02, 0.8, 2.2);
  gull(-0.5, g + 0.01, 0.7, 0.8); gull(0.58, g + 0.01, 0.86, 3.6);
  if (fut) gull(x0 + 0.1, top + 0.0, zf, 1.2); else cat(0.5, 0.64, 2.4);
  if (age >= 4) gull(0.9, g + 0.01, 0.2, 3);
}

/**
 * Ferme marine (3 × 3) : une aire de béton où s'alignent enclos d'élevage, algues et coquillages. À gauche, la plateforme principale
 * sur pilotis (béton et acier, garde-corps, liseré de sécurité) porte le bâtiment de contrôle vitré et son radar, les
 * conteneurs frigorifiques, les réservoirs, le silo d'aliments et son tapis roulant qui file sur pilotis jusqu'aux cages ;
 * la grue de service (palan, filet) décharge le bateau-nourrisseur tiré au sec (cordages, défenses) ; à droite, l'hélisurface en
 * encorbellement, la passerelle vers l'éolienne et son transformateur. Sur le terre-plein de béton (aucune eau dessinée) : enclos
 * circulaires aux flotteurs jaunes (filet), tables à coquillages et séchoirs à algues, semelles au pied des pilotis,
 * ouvriers en gilet, drone qui rôde, mouettes. Âge 5 : modules blancs hexagonaux aux liserés cyan, serre sous dôme de culture,
 * bras robotisé, hologramme, cages hexagonales, drones-nourrisseurs et seconde éolienne
 */
function offshore(p: Parts, age: number) {
  const fut = age >= 5;
  const steel = fut ? 0xdde8f0 : 0xf2c23a, mod = fut ? 0xf2f6fa : 0xd8dce2, dk = fut ? 0x8a96a2 : 0x5d6168, conc = fut ? 0xdfe6ec : 0x9a9fa6;
  const acc = fut ? 0x6ae4ff : 0xf28a3c, cageC = fut ? 0xf4f8fb : 0xf2c23a, glass = fut ? 0xcdeef6 : 0xa8d4e6, pile = fut ? 0xe8eef3 : 0x8a8f96;
  const nz: Glow = fut ? 'neon' : false, lamp: Glow = fut ? 'neon' : true;
  const D = 0.56, cx = -0.35, cz = -0.45, PW = 1.3, PD = 1.0, wy = 0.04, BY = D + 0.05, BX = -0.1;
  const hose = fut ? 0x6ae4ff : 0x2f7fd0;
  // barre fine d'un point à l'autre (haubans, entretoises, escaliers, cordages)
  const rod = (q: Parts, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, t: number, c: number, glow: Glow = false) => {
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, L = Math.hypot(dx, dy, dz);
    q.add(new THREE.BoxGeometry(t, t, L).rotateX(-Math.asin(dy / L)).rotateY(Math.atan2(dx, dz)), (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, c, 0, glow);
  };
  // un poisson (cap +x tourné de ry) : corps aplati, queue, nageoire dorsale
  const fish = (q: Parts, x: number, y: number, z: number, c: number, ry = 0, s = 1, glow: Glow = false) => {
    const co = Math.cos(ry), si = Math.sin(ry);
    q.add(new THREE.IcosahedronGeometry(0.03 * s, 1).scale(1.5, 0.5, 0.6), x, y, z, c, ry, glow);
    q.add(new THREE.ConeGeometry(0.02 * s, 0.04 * s, 4).rotateZ(-Math.PI / 2), x - co * 0.058 * s, y, z + si * 0.058 * s, dark(c, 0.88), ry, glow);
    q.add(new THREE.ConeGeometry(0.012 * s, 0.022 * s, 3), x - co * 0.005 * s, y + 0.016 * s, z + si * 0.005 * s, dark(c, 0.8), ry, glow);
  };
  const silver = [0xc8d4dc, 0xe8925a, 0x9db4c6, 0xdfe6ec, 0xd8b28c];
  // une mouette perchée (bec vers +x tourné de ry)
  const gull = (x: number, y: number, z: number, ry = 0) => {
    const co = Math.cos(ry), si = Math.sin(ry), P = (u: number, h: number): [number, number, number] => [x + co * u, y + h, z - si * u];
    p.add(new THREE.IcosahedronGeometry(0.03, 0).scale(1.5, 0.85, 0.9), ...P(0, 0.03), 0xf4f4f0, ry);
    p.add(new THREE.BoxGeometry(0.06, 0.008, 0.05), ...P(-0.005, 0.054), 0x9aa3ad, ry);
    p.add(new THREE.ConeGeometry(0.01, 0.034, 3).rotateZ(Math.PI / 2 + 0.2), ...P(-0.05, 0.044), 0x6a727c, ry);
    p.add(new THREE.IcosahedronGeometry(0.017, 0), ...P(0.043, 0.055), 0xf4f4f0, ry);
    p.add(new THREE.ConeGeometry(0.006, 0.02, 4).rotateZ(-Math.PI / 2), ...P(0.064, 0.052), 0xf2c23a, ry);
  };
  // la semelle de béton au pied d'un pilotis ou d'un piquet
  const foam = (x: number, z: number, r: number) => p.add(new THREE.TorusGeometry(r, 0.008, 3, 10).rotateX(Math.PI / 2), x, wy + 0.004, z, 0xb4b8bc);
  // un ouvrier en gilet orange et casque jaune, sur le pont
  const worker = (x: number, z: number, ry: number) => figure(p, x, z, fut ? 0xffa31a : 0xff7a1a, ry, false, 0xffd23a, 'idle', D - 0.012);

  // ── le terre-plein : dalle de béton sur le pré (pas d'eau dessinée), joints de dilatation, ombre de la plateforme
  sink(0.012);
  p.cyl(1.4, 1.4, 0.03, 18, 0, 0, 0, 0x8a8f96);
  p.cyl(1.34, 1.34, 0.01, 18, 0, 0.03, 0, 0xb4b8bc);
  p.box(PW + 0.14, 0.0015, PD + 0.14, cx + 0.1, wy + 0.003, cz + 0.08, 0x9a9fa6);
  for (let i = -3; i <= 3; i++) {
    const w = 2 * Math.sqrt(Math.max(0.01, 1.34 * 1.34 - (i * 0.4) * (i * 0.4)));
    p.box(0.006, 0.002, w, i * 0.4, wy + 0.0015, 0, 0x9a9fa6); p.box(w, 0.002, 0.006, 0, wy + 0.0015, i * 0.4, 0x9a9fa6);
  }

  // ── la plateforme principale : pilotis, entretoises, caillebotis, liseré de sécurité
  const pxs = [-0.95, -0.35, 0.25], pzs = [-0.9, 0.0];
  for (const x of pxs) for (const z of pzs) {
    p.cyl(0.045, 0.06, D - 0.08, 8, x, 0, z, pile);
    p.cyl(0.066, 0.066, 0.03, 8, x, 0.3, z, steel);
    foam(x, z, 0.085);
  }
  for (const z of pzs) p.box(1.2, 0.02, 0.02, -0.35, 0.2, z, dk);
  for (const x of pxs) p.box(0.02, 0.02, 0.9, x, 0.2, -0.45, dk);
  rod(p, -0.95, 0.2, 0.0, -0.35, 0.45, 0.0, 0.014, dk); rod(p, -0.35, 0.2, 0.0, 0.25, 0.45, 0.0, 0.014, dk);
  rod(p, 0.25, 0.2, 0.0, 0.25, 0.45, -0.45, 0.014, dk); rod(p, -0.95, 0.2, -0.9, -0.95, 0.45, -0.45, 0.014, dk);
  p.box(PW, 0.05, PD, cx, D - 0.07, cz, dk);
  p.box(PW - 0.02, 0.02, PD - 0.02, cx, D - 0.02, cz, conc);
  for (const s of [-1, 1]) {
    p.box(PW - 0.04, 0.004, 0.014, cx, D, cz + s * (PD / 2 - 0.02), steel, 0, nz);
    p.box(0.014, 0.004, PD - 0.04, cx + s * (PW / 2 - 0.02), D, cz, steel, 0, nz);
  }
  for (let i = 0; i < 8; i++) p.box(0.004, 0.003, PD - 0.1, -0.95 + i * 0.17, D, cz, dark(conc, 0.88));
  for (const [x, z] of [[-0.45, -0.1], [0.05, -0.1]]) p.cyl(0.03, 0.03, 0.004, 8, x, D, z, dark(conc, 0.7));
  // garde-corps tout autour (ouvert sur l'hélisurface, la passerelle de l'éolienne, la descente et le tapis)
  const gap = (x: number, z: number) =>
    (x > 0.29 && ((z > -0.4 && z < 0.1) || (z > -0.78 && z < -0.62))) || (z > 0.04 && ((x > -0.7 && x < -0.54) || (x > -0.17 && x < -0.03)));
  const rail = (ax1: number, az1: number, ax2: number, az2: number) => {
    const n = Math.max(1, Math.round(Math.hypot(ax2 - ax1, az2 - az1) / 0.12)), ry = Math.atan2(ax2 - ax1, az2 - az1), len = Math.hypot(ax2 - ax1, az2 - az1) / n;
    for (let i = 0; i <= n; i++) { const x = ax1 + ((ax2 - ax1) * i) / n, z = az1 + ((az2 - az1) * i) / n; if (!gap(x, z)) p.box(0.012, 0.08, 0.012, x, D, z, steel); }
    for (let i = 0; i < n; i++) {
      const mx = ax1 + ((ax2 - ax1) * (i + 0.5)) / n, mz = az1 + ((az2 - az1) * (i + 0.5)) / n;
      if (gap(mx, mz)) continue;
      p.box(0.01, 0.01, len, mx, D + 0.075, mz, steel, ry); p.box(0.008, 0.008, len, mx, D + 0.04, mz, steel, ry);
    }
  };
  const x0 = cx - PW / 2 + 0.02, x1 = cx + PW / 2 - 0.02, z0 = cz - PD / 2 + 0.02, z1 = cz + PD / 2 - 0.02;
  rail(x0, z0, x1, z0); rail(x0, z1, x1, z1); rail(x0, z0, x0, z1); rail(x1, z0, x1, z1);
  // feux de position aux angles : ambre, cyan au futur
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) p.box(0.022, 0.022, 0.022, x, D + 0.08, z, fut ? 0x6ae4ff : 0xffb15c, 0, lamp);
  // bouées de sauvetage et bittes d'amarrage
  p.add(new THREE.TorusGeometry(0.03, 0.009, 4, 10), -0.62, D + 0.06, z1 - 0.01, 0xf4f2ee);
  p.add(new THREE.TorusGeometry(0.03, 0.009, 4, 10), 0.1, D + 0.06, z1 - 0.01, 0xd84a3e);
  for (const z of [-0.5, -0.2]) { p.cyl(0.014, 0.018, 0.04, 6, x0 + 0.04, D, z, 0x3a3f48); p.cyl(0.022, 0.016, 0.01, 6, x0 + 0.04, D + 0.04, z, 0x3a3f48); }

  // ── le bâtiment de contrôle : rez-de-pont, passerelle vitrée, toit, mât, radar qui tourne
  const bx = -0.38, bz = -0.76;
  p.box(0.5, 0.16, 0.26, bx, D, bz, mod);
  p.box(0.51, 0.03, 0.27, bx, D, bz, dk);
  p.box(0.51, 0.012, 0.27, bx, D + 0.1, bz, fut ? 0x6ae4ff : 0xf2c23a, 0, nz);
  for (let i = 0; i < 3; i++) { p.box(0.08, 0.06, 0.004, bx - 0.18 + i * 0.12, D + 0.065, bz + 0.13, dk); p.box(0.065, 0.045, 0.006, bx - 0.18 + i * 0.12, D + 0.072, bz + 0.132, C.win, 0, true); }
  p.box(0.006, 0.05, 0.07, bx - 0.252, D + 0.072, bz, C.win, 0, true);
  p.box(0.066, 0.11, 0.008, bx + 0.2, D, bz + 0.132, fut ? 0x2a4a8a : 0x1f7ac0); p.box(0.024, 0.04, 0.01, bx + 0.2, D + 0.05, bz + 0.135, C.win, 0, true);
  p.box(0.1, 0.012, 0.06, bx + 0.2, D, bz + 0.16, dk); p.box(0.09, 0.008, 0.04, bx + 0.2, D + 0.125, bz + 0.15, dk);
  p.add(new THREE.TorusGeometry(0.024, 0.007, 4, 10), bx - 0.22, D + 0.115, bz + 0.133, 0xd84a3e);
  p.box(0.52, 0.012, 0.28, bx, D + 0.16, bz, dk);
  p.box(0.07, 0.04, 0.05, bx + 0.17, D + 0.172, bz - 0.06, 0xc8ccd2); p.cyl(0.018, 0.018, 0.004, 8, bx + 0.17, D + 0.212, bz - 0.06, 0x3a3f48);
  const gb = bx - 0.04;
  p.box(0.34, 0.1, 0.2, gb, D + 0.172, bz, glass);
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) p.box(0.012, 0.1, 0.012, gb + sx * 0.166, D + 0.172, bz + sz * 0.096, dk);
  p.box(0.3, 0.05, 0.006, gb, D + 0.195, bz + 0.1, C.win, 0, true);
  for (const s of [-1, 1]) p.box(0.006, 0.05, 0.16, gb + s * 0.171, D + 0.195, bz, C.win, 0, true);
  p.box(0.38, 0.012, 0.24, gb, D + 0.272, bz, mod);
  for (const s of [-1, 1]) p.box(0.03, 0.016, 0.016, gb + s * 0.13, D + 0.262, bz + 0.126, 0xfff1c9, 0, true);
  p.cyl(0.006, 0.008, 0.22, 4, bx + 0.1, D + 0.284, bz - 0.05, dk);
  p.box(0.09, 0.006, 0.006, bx + 0.1, D + 0.42, bz - 0.05, dk); p.box(0.06, 0.006, 0.006, bx + 0.1, D + 0.46, bz - 0.05, dk);
  p.box(0.016, 0.016, 0.016, bx + 0.1, D + 0.5, bz - 0.05, 0xff3a2a, 0, true);
  p.cyl(0.008, 0.01, 0.03, 6, gb - 0.08, D + 0.284, bz, dk);
  { const r = turning([gb - 0.08, D + 0.33, bz], [0, 1, 0], 1.4); r.box(0.16, 0.008, 0.014, 0, 0, 0, 0xc8ccd2); r.box(0.014, 0.02, 0.014, 0.08, 0, 0, dk); }

  // ── les conteneurs frigorifiques : cannelures, bandeau, groupe de froid ; au futur, panneaux solaires sur le toit
  const reefer = (x: number, y: number, z: number) => {
    p.box(0.28, 0.11, 0.12, x, y, z, 0xeef2f5);
    for (let i = 0; i < 6; i++) p.box(0.005, 0.1, 0.004, x - 0.12 + i * 0.048, y + 0.005, z + 0.061, 0xd0d6dc);
    p.box(0.282, 0.02, 0.122, x, y + 0.04, z, fut ? 0x6ae4ff : 0x1f7ac0, 0, nz);
    p.box(0.03, 0.09, 0.1, x + 0.155, y + 0.01, z, 0xc8ccd2);
    p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 8).rotateZ(Math.PI / 2), x + 0.173, y + 0.055, z, 0x3a3f48);
    p.box(0.012, 0.012, 0.004, x + 0.155, y + 0.09, z + 0.052, 0x3aff7a, 0, true);
  };
  reefer(-0.79, D, -0.84); reefer(-0.77, D + 0.11, -0.84); reefer(-0.79, D, -0.7);
  if (fut) for (const x of [-0.84, -0.7]) p.add(new THREE.BoxGeometry(0.12, 0.006, 0.1), x, D + 0.225, -0.84, 0x2a4a9a);
  else p.box(0.1, 0.02, 0.08, -0.79, D + 0.11, -0.7, 0xe8832a);

  // ── les réservoirs, le silo d'aliments, les tuyauteries
  const tank = (x: number, z: number, h: number) => {
    const c = fut ? 0xf2f6fa : 0xe4e8ee;
    p.cyl(0.08, 0.08, 0.012, 10, x, D, z, dk);
    p.cyl(0.075, 0.075, h, 10, x, D + 0.012, z, c);
    p.cyl(0.078, 0.078, 0.014, 10, x, D + 0.012 + h * 0.55, z, acc, nz);
    p.sphere(0.075, x, D + 0.012 + h, z, c, 1, 0.35);
    p.cyl(0.006, 0.006, 0.05, 4, x, D + 0.012 + h + 0.02, z, dk);
    p.box(0.012, h, 0.004, x + 0.078, D + 0.012, z, dk, 0.4);
  };
  tank(0.15, -0.78, 0.2); tank(0.15, -0.56, 0.16);
  // le silo sur ses pieds, sa trémie au-dessus du tapis
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.012, 0.1, 0.012, BX + dx * 0.06, D, -0.5 + dz * 0.06, dk);
  p.cyl(0.075, 0.02, 0.07, 10, BX, D + 0.1, -0.5, 0xc8ccd2);
  p.cyl(0.075, 0.075, 0.2, 10, BX, D + 0.17, -0.5, fut ? 0xf2f6fa : 0xe4e8ee);
  p.cyl(0.078, 0.078, 0.016, 10, BX, D + 0.25, -0.5, acc, nz);
  p.cone(0.08, 0.07, 10, BX, D + 0.37, -0.5, dk);
  p.cyl(0.006, 0.006, 0.08, 4, BX + 0.03, D + 0.42, -0.5, dk);
  p.box(0.012, 0.28, 0.005, BX + 0.077, D + 0.1, -0.5, dk); for (let k = 0; k < 5; k++) p.box(0.02, 0.004, 0.008, BX + 0.077, D + 0.13 + k * 0.05, -0.5, dk);
  p.cyl(0.012, 0.016, 0.04, 6, BX, D + 0.06, -0.5, 0xc8ccd2);
  // tuyauterie : collecteur le long du bord est (eau et incendie), branchements aux réservoirs, descente à l'eau le long d'un pilotis
  const pipeX = 0.27;
  p.box(0.022, 0.022, 0.84, pipeX, D + 0.03, -0.45, hose);
  p.box(0.022, 0.022, 0.84, pipeX - 0.026, D + 0.03, -0.45, 0xd84a3e);
  for (const z of [-0.78, -0.56]) { p.box(0.1, 0.02, 0.02, 0.2, D + 0.04, z, hose); p.cyl(0.018, 0.018, 0.014, 6, 0.255, D + 0.032, z, dk); }
  for (const z of [-0.8, -0.5, -0.2]) { p.box(0.012, 0.03, 0.012, pipeX, D, z, dk); p.box(0.012, 0.03, 0.012, pipeX - 0.026, D, z, dk); }
  p.cyl(0.013, 0.013, D - wy + 0.02, 6, pipeX + 0.02, wy, 0.0, hose);
  p.box(0.022, 0.022, 0.04, pipeX + 0.01, D + 0.03, 0.0, hose);
  p.cyl(0.03, 0.03, 0.04, 8, pipeX + 0.02, wy + 0.02, 0.0, dk);
  p.box(0.07, 0.014, 0.012, -0.5, D + 0.01, -0.62, hose);

  // ── le tapis roulant d'alimentation : du silo aux cages, sur pilotis ; trémie intermédiaire ; poissons qui voyagent
  const bz0 = -0.42, bz1 = 0.8, bl = bz1 - bz0, bm = (bz0 + bz1) / 2;
  p.box(0.012, 0.03, bl, BX - 0.038, BY - 0.03, bm, dk); p.box(0.012, 0.03, bl, BX + 0.038, BY - 0.03, bm, dk);
  p.box(0.07, 0.01, bl, BX, BY - 0.002, bm, 0x2e3440);
  for (const s of [-1, 1]) p.box(0.008, 0.03, bl, BX + s * 0.04, BY, bm, steel);
  if (fut) for (const s of [-1, 1]) p.box(0.006, 0.006, bl, BX + s * 0.046, BY + 0.03, bm, 0x6ae4ff, 0, 'neon');
  for (let z = bz0 + 0.04; z < bz1; z += 0.1) p.box(0.07, 0.005, 0.012, BX, BY + 0.008, z, 0x4a5058);
  for (const z of [-0.35, -0.15, 0.05]) { p.box(0.012, BY - D - 0.03, 0.012, BX - 0.03, D, z, dk); p.box(0.012, BY - D - 0.03, 0.012, BX + 0.03, D, z, dk); }
  for (const z of [0.2, 0.4, 0.6, 0.78]) {
    p.cyl(0.018, 0.026, BY - wy - 0.03, 6, BX, wy, z, pile);
    p.box(0.12, 0.012, 0.012, BX, BY - 0.04, z, dk);
    foam(BX, z, 0.045);
  }
  for (const [z, i] of [[0.12, 0], [0.5, 1], [0.66, 2], [-0.2, 3]] as [number, number][]) fish(p, BX, BY + 0.035, z, silver[i], -Math.PI / 2, 0.75, fut);
  p.cyl(0.035, 0.012, 0.05, 6, BX, BY - 0.045, 0.79, steel);
  for (const [dx, dz, y] of [[0.0, 0.0, 0.1], [0.012, 0.01, 0.07], [-0.01, 0.0, 0.045]]) p.sphere(0.007, BX + dx, y, 0.8 + dz, 0xd8b060);
  // la trémie à mi-course : entonnoir sur son portique, au-dessus du tapis
  for (const s of [-1, 1]) p.box(0.012, 0.1, 0.012, BX + s * 0.07, BY, 0.34, dk);
  p.box(0.16, 0.012, 0.012, BX, BY + 0.1, 0.34, dk);
  p.cyl(0.055, 0.018, 0.06, 8, BX, BY + 0.04, 0.34, fut ? 0xf2f6fa : 0xc8ccd2);
  p.box(0.018, 0.018, 0.018, BX + 0.05, BY + 0.1, 0.34, 0x3aff7a, 0, true);

  // ── les panneaux solaires (en rangée au pont, ou sur les conteneurs au futur) ; la serre sous dôme, le bras, l'hologramme
  const panel = (x: number, y: number, z: number, tilt: number) => {
    p.add(new THREE.BoxGeometry(0.13, 0.004, 0.1), x, y, z, 0xc8ccd2, 0, false, 0, tilt);
    p.add(new THREE.BoxGeometry(0.115, 0.006, 0.085), x, y + 0.003, z, 0x2a4a9a, 0, false, 0, tilt);
    for (const dx of [-0.02, 0.02]) p.add(new THREE.BoxGeometry(0.003, 0.008, 0.085), x + dx, y + 0.004, z, 0x7a96d0, 0, false, 0, tilt);
    p.add(new THREE.BoxGeometry(0.115, 0.008, 0.003), x, y + 0.004, z, 0x7a96d0, 0, false, 0, tilt);
  };
  if (!fut) {
    for (const x of [-0.62, -0.48, -0.34]) { panel(x, D + 0.075, -0.32, 0.5); p.box(0.012, 0.07, 0.012, x, D, -0.36, dk); p.box(0.012, 0.04, 0.012, x, D, -0.28, dk); }
  } else {
    // module hexagonal et sa serre : ossature de dôme, rangs de plantes, lampes de culture ; sas
    const gx = -0.5, gz = -0.3;
    p.cyl(0.25, 0.26, 0.03, 6, gx, D, gz, mod, false, Math.PI / 6);
    p.add(new THREE.TorusGeometry(0.25, 0.006, 3, 6).rotateX(Math.PI / 2), gx, D + 0.03, gz, 0x6ae4ff, 0, 'neon');
    for (let k = 0; k < 4; k++) p.add(new THREE.TorusGeometry(0.2, 0.005, 3, 10, Math.PI), gx, D + 0.03, gz, 0xdde8f0, (k * Math.PI) / 4);
    for (const h of [0.07, 0.13]) p.add(new THREE.TorusGeometry(0.2 * Math.cos(Math.asin(h / 0.2)), 0.004, 3, 12).rotateX(Math.PI / 2), gx, D + 0.03 + h, gz, 0xdde8f0);
    for (let i = -2; i <= 2; i++) for (const j of [-0.09, 0.07]) { p.sphere(0.025, gx + i * 0.07, D + 0.05, gz + j, i % 2 ? 0x7fd88f : 0x5fc8a0, 0, 0.9); p.cone(0.012, 0.04, 4, gx + i * 0.07, D + 0.07, gz + j, 0xa8e8a8); }
    p.box(0.3, 0.008, 0.02, gx, D + 0.17, gz - 0.02, 0xff6af0, 0, 'neon');
    p.box(0.07, 0.07, 0.03, gx, D + 0.03, gz + 0.215, mod); p.box(0.04, 0.05, 0.008, gx, D + 0.04, gz + 0.232, 0x6ae4ff, 0, 'neon');
    // le bras robotisé qui charge le tapis : socle, deux segments, poignet, pince et sa caisse
    p.cyl(0.04, 0.05, 0.05, 8, 0.12, D, -0.15, mod); p.add(new THREE.TorusGeometry(0.042, 0.005, 3, 10).rotateX(Math.PI / 2), 0.12, D + 0.05, -0.15, 0x6ae4ff, 0, 'neon');
    const arm = sway([0.12, D + 0.06, -0.15], [0, 1, 0], 0.55, 0.28);
    arm.box(0.03, 0.1, 0.03, 0, 0, 0, 0xf2f6fa); arm.sphere(0.026, 0, 0.11, 0, 0xdde8f0, 1);
    rod(arm, 0, 0.11, 0, -0.1, 0.07, 0, 0.022, 0xf2f6fa);
    arm.sphere(0.018, -0.1, 0.07, 0, 0x6ae4ff, 1, 1); arm.box(0.03, 0.02, 0.012, -0.11, 0.02, 0, 0xdde8f0);
    arm.box(0.012, 0.05, 0.012, -0.1, 0.03, 0.02, 0xdde8f0); arm.box(0.012, 0.05, 0.012, -0.1, 0.03, -0.02, 0xdde8f0);
    arm.box(0.06, 0.04, 0.045, -0.1, 0.0, 0, 0xeef4f8); fish(arm, -0.1, 0.045, 0, 0xffffff, 0, 0.7, true);
    // l'hologramme d'un banc de poissons au-dessus de son projecteur
    p.cyl(0.03, 0.04, 0.04, 8, 0.12, D, -0.34, mod); p.add(new THREE.TorusGeometry(0.032, 0.005, 3, 10).rotateX(Math.PI / 2), 0.12, D + 0.04, -0.34, 0x6ae4ff, 0, 'neon');
    const hg = turning([0.12, D + 0.17, -0.34], [0, 1, 0], 0.8);
    for (let k = 0; k < 3; k++) { const a = k * 2.1; fish(hg, Math.cos(a) * 0.05, Math.sin(k * 1.7) * 0.03, -Math.sin(a) * 0.05, 0x4ff0ff, a + Math.PI / 2, 0.8, true); }
    hg.add(new THREE.TorusGeometry(0.07, 0.003, 3, 12).rotateX(Math.PI / 2), 0, -0.06, 0, 0x6ae4ff, 0, 'neon');
  }
  // caisses de poisson empilées au bord du tapis (bleues, ou blanches au futur)
  for (const [x, y, z, r] of [[-0.27, 0, -0.1, 0.1], [-0.27, 0.07, -0.1, -0.06], [-0.26, 0, 0.0, 0.0]] as number[][]) {
    const c = fut ? 0xeef4f8 : 0x3c7fd8;
    p.box(0.15, 0.065, 0.1, x, D + y, z, c, r); p.box(0.152, 0.012, 0.102, x, D + y + 0.03, z, dark(c, 0.8), r);
    p.box(0.13, 0.01, 0.08, x, D + y + 0.065, z, 0xe4f2fa, r);
  }
  // le canot de sauvetage sur son berceau, côté mer
  p.box(0.2, 0.02, 0.06, -0.78, D, -0.08, dk);
  p.add(new THREE.IcosahedronGeometry(1, 1).scale(0.1, 0.035, 0.05), -0.78, D + 0.045, -0.08, 0xf28a3c);
  p.box(0.12, 0.01, 0.02, -0.78, D + 0.065, -0.08, 0xf4f2ee);

  // ── la grue de service : fût, tourelle qui pivote, flèche haubanée, palan et filet qui pend sur le bateau
  const kx = -0.85, kz = -0.35;
  p.cyl(0.045, 0.06, 0.1, 8, kx, D, kz, steel); p.cyl(0.07, 0.07, 0.012, 8, kx, D, kz, dk);
  const cr = sway([kx, D + 0.1, kz], [0, 1, 0], 0.4, 0.14);
  cr.cyl(0.05, 0.05, 0.02, 8, 0, 0, 0, dk);
  cr.box(0.07, 0.055, 0.07, 0.03, 0.02, 0, steel); cr.box(0.006, 0.03, 0.04, -0.008, 0.035, 0, C.win, 0, true);
  cr.box(0.016, 0.2, 0.016, 0.0, 0.02, 0.0, steel);
  rod(cr, 0.0, 0.18, 0, -0.3, 0.1, 0, 0.018, steel);
  rod(cr, 0.0, 0.2, 0, -0.3, 0.1, 0, 0.005, dk); rod(cr, 0.0, 0.2, 0, 0.1, 0.05, 0, 0.005, dk);
  cr.box(0.08, 0.05, 0.07, 0.1, 0.0, 0, 0x5d6168);
  cr.box(0.012, 0.012, 0.012, 0.0, 0.22, 0, 0xff3a2a, 0, true);
  cr.box(0.004, 0.36, 0.004, -0.3, -0.28, 0, 0x3a3030);
  cr.box(0.03, 0.04, 0.024, -0.3, -0.32, 0, steel); cr.add(new THREE.TorusGeometry(0.012, 0.003, 3, 8, Math.PI * 1.5), -0.3, -0.335, 0, dk);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(cr, -0.3, -0.34, 0, -0.3 + dx * 0.04, -0.4, dz * 0.04, 0.003, 0x3a3030);
  cr.add(new THREE.IcosahedronGeometry(1, 1).scale(0.05, 0.04, 0.05), -0.3, -0.42, 0, 0xe8832a);
  cr.add(new THREE.TorusGeometry(0.045, 0.003, 3, 10).rotateX(Math.PI / 2), -0.3, -0.41, 0, dark(0xe8832a, 0.7));
  fish(cr, -0.3, -0.37, 0.0, 0xc8d4dc, 0.4, 0.6);

  // ── le bateau-nourrisseur tiré au sec contre la plateforme : coque, pont, timonerie vitrée, cuve à granulés, défenses, cordages
  const ax = -1.15, az = -0.35;
  // posé à sec sur un berceau de bois
  for (const dz of [-0.12, 0.0, 0.12]) p.box(0.2, 0.02, 0.025, ax, wy, az + dz, C.darkwood);
  const bt = sway([ax, wy + 0.02, az], [0, 0, 1], 0.006, 0.35);
  bt.add(new THREE.IcosahedronGeometry(1, 1).scale(0.075, 0.05, 0.2), 0, 0.012, 0, fut ? 0xf2f6fa : 0x1f7ac0);
  bt.add(new THREE.IcosahedronGeometry(1, 1).scale(0.077, 0.012, 0.202), 0, 0.03, 0, fut ? 0x6ae4ff : 0xf4f2ee, 0, nz);
  bt.box(0.11, 0.008, 0.28, 0, 0.044, 0, 0xb8bcc2);
  bt.box(0.1, 0.07, 0.08, 0, 0.052, -0.1, 0xf4f2ee); bt.box(0.104, 0.012, 0.09, 0, 0.122, -0.1, dk);
  bt.box(0.09, 0.025, 0.006, 0, 0.09, -0.059, C.win, 0, true); bt.box(0.006, 0.025, 0.05, 0.051, 0.09, -0.1, C.win, 0, true);
  bt.cyl(0.004, 0.005, 0.1, 4, 0.0, 0.134, -0.1, dk); bt.box(0.012, 0.012, 0.012, 0.0, 0.234, -0.1, 0xff3a2a, 0, true);
  bt.cyl(0.035, 0.035, 0.06, 8, 0, 0.052, 0.04, 0xe4e8ee); bt.cone(0.037, 0.03, 8, 0, 0.112, 0.04, fut ? 0x6ae4ff : 0xf2c23a);
  bt.add(new THREE.TorusGeometry(0.02, 0.005, 3, 8, Math.PI), 0.03, 0.095, 0.1, dk, 0, false, 0.4);
  bt.box(0.05, 0.03, 0.04, -0.02, 0.052, 0.12, 0x3c7fd8);
  bt.box(0.012, 0.012, 0.012, 0, 0.056, 0.19, 0x3aff7a, 0, true);
  for (const z of [-0.08, 0.04, 0.14]) bt.sphere(0.014, 0.077, 0.03, z, 0x2a2e34);
  figure(bt, 0.0, 0.14, 0xff7a1a, 2.4, false, 0xffd23a, 'idle', 0.04);
  for (const [bx2, bz2, tz] of [[-1.1, -0.2, 0.0], [-1.1, -0.5, -0.9]] as number[][]) rod(p, bx2, wy + 0.07, bz2, -0.95, D - 0.08, tz, 0.004, 0xd8d4cc);
  foam(ax + 0.04, az + 0.1, 0.1);
  gull(ax, wy + 0.17, az - 0.1, 1.4);

  // ── l'hélisurface en encorbellement : disque, croix, anneau, feux verts, filet de sécurité, poteau de manche à air
  const hx = 0.58, hz = -0.1;
  p.cyl(0.011, 0.014, D - 0.05, 6, 0.5, 0, 0.14, pile);
  p.cyl(0.05, 0.05, 0.016, 8, 0.5, 0.3, 0.14, steel); foam(0.5, 0.14, 0.07);
  rod(p, 0.5, 0.31, 0.14, 0.34, D - 0.06, 0.08, 0.016, dk); rod(p, 0.5, 0.31, 0.14, 0.68, D - 0.06, hz, 0.016, dk);
  p.box(0.38, 0.03, 0.06, hx - 0.05, D - 0.065, hz, dk); p.box(0.06, 0.03, 0.4, hx, D - 0.065, hz, dk);
  p.cyl(0.27, 0.27, 0.03, fut ? 6 : 14, hx, D - 0.03, hz, fut ? 0x6a727c : 0x3a3f48, false, fut ? Math.PI / 6 : 0);
  p.add(new THREE.TorusGeometry(0.23, 0.005, 3, fut ? 6 : 16).rotateX(Math.PI / 2), hx, D + 0.002, hz, fut ? 0x6ae4ff : 0xf2c23a, 0, nz);
  p.box(0.04, 0.003, 0.15, hx - 0.045, D, hz, C.white); p.box(0.04, 0.003, 0.15, hx + 0.045, D, hz, C.white); p.box(0.13, 0.003, 0.035, hx, D, hz, C.white);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.box(0.015, 0.012, 0.015, hx + Math.cos(a) * 0.255, D, hz + Math.sin(a) * 0.255, 0x3aff7a, 0, true); }
  p.add(new THREE.TorusGeometry(0.285, 0.005, 3, 14).rotateX(Math.PI / 2), hx, D - 0.012, hz, acc, 0, nz);
  p.cyl(0.005, 0.006, 0.18, 4, hx + 0.24, D, hz - 0.15, dk);
  { const ws = sway([hx + 0.24, D + 0.17, hz - 0.15], [0, 1, 0], 0.5, 0.5); ws.add(new THREE.ConeGeometry(0.018, 0.08, 6).rotateZ(Math.PI / 2), 0.04, 0, 0, 0xf28a3c); ws.add(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 6).rotateZ(Math.PI / 2), 0.045, 0, 0, C.white); }
  if (fut) { p.box(0.07, 0.025, 0.07, hx + 0.06, D + 0.06, hz + 0.05, 0xf4f8fb); p.box(0.05, 0.03, 0.05, hx + 0.06, D + 0.03, hz + 0.05, 0x6ae4ff, 0, 'neon'); }

  // ── la passerelle vers l'éolienne, le module de l'éolienne (pilotis, transformateur, garde-corps) et la tour
  const tx = 1.0, tz = -0.72, tpz = -0.7;
  p.box(0.5, 0.02, 0.09, 0.55, D - 0.04, tpz, dk);
  for (const s of [-1, 1]) { p.box(0.5, 0.008, 0.008, 0.55, D + 0.03, tpz + s * 0.04, steel); p.box(0.5, 0.008, 0.008, 0.55, D - 0.005, tpz + s * 0.04, steel); for (let i = 0; i < 5; i++) p.box(0.01, 0.07, 0.01, 0.34 + i * 0.12, D - 0.04, tpz + s * 0.04, steel); }
  for (const x of [0.45, 0.65]) { p.cyl(0.014, 0.02, D - 0.04 - wy, 6, x, wy, tpz, pile); foam(x, tpz, 0.045); }
  p.cyl(0.24, 0.24, 0.03, 8, tx, D - 0.05, tz + 0.02, conc, false, Math.PI / 8);
  p.cyl(0.24, 0.24, 0.02, 8, tx, D - 0.07, tz + 0.02, dk, false, Math.PI / 8);
  p.add(new THREE.TorusGeometry(0.235, 0.005, 3, 8).rotateX(Math.PI / 2), tx, D - 0.018, tz + 0.02, steel, Math.PI / 8, nz);
  for (const [dx, dz] of [[-0.13, -0.1], [0.13, -0.1], [0.0, 0.17]]) { p.cyl(0.035, 0.045, D - 0.07 - wy, 8, tx + dx, wy, tz + dz, pile); foam(tx + dx, tz + dz, 0.07); }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; p.box(0.01, 0.06, 0.01, tx + Math.sin(a) * 0.225, D - 0.02, tz + 0.02 + Math.cos(a) * 0.225, steel); }
  p.box(0.09, 0.08, 0.07, tx + 0.13, D - 0.02, tz + 0.1, mod); p.box(0.092, 0.012, 0.072, tx + 0.13, D + 0.06, tz + 0.1, dk); p.box(0.02, 0.012, 0.004, tx + 0.13, D + 0.02, tz + 0.137, 0xfff1c9, 0, true);
  p.box(0.018, 0.012, 0.018, tx + 0.13, D + 0.072, tz + 0.1, 0xff3a2a, 0, true);
  const turbine = (x: number, z: number, y0: number, tower: number, bl: number, speed: number) => {
    p.cyl(0.022, 0.04, tower, 8, x, y0, z, C.white);
    const ny = y0 + tower;
    p.box(0.07, 0.06, 0.14, x, ny - 0.03, z, C.white);
    const rot = turning([x, ny, z + 0.09], [0, 0, 1], speed);
    for (let i = 0; i < 3; i++) rot.box(0.035, bl, 0.012, 0, 0, 0, fut ? 0xf2f6fa : C.white, 0, nz, (i * Math.PI * 2) / 3);
    rot.sphere(0.03, 0, -0.015, 0, C.white);
    p.box(0.014, 0.014, 0.014, x, ny + 0.04, z, 0xff3a2a, 0, true);
  };
  p.cyl(0.044, 0.044, 0.02, 8, tx - 0.03, D - 0.02, tz, dk);
  turbine(tx - 0.03, tz, D - 0.02, fut ? 1.4 : 1.15, fut ? 0.65 : 0.5, fut ? 0.3 : 0.22);
  if (fut) {
    // la seconde, plus petite, sur son pilotis isolé
    p.cyl(0.03, 0.04, 0.3, 8, 1.2, 0, -0.15, pile); foam(1.2, -0.15, 0.07);
    p.cyl(0.07, 0.07, 0.025, 6, 1.2, 0.3, -0.15, mod);
    p.cyl(0.044, 0.044, 0.02, 8, 1.2, 0.325, -0.15, dk);
    turbine(1.2, -0.15, 0.325, 0.72, 0.32, 0.4);
  }

  // ── les cages d'élevage : flotteurs jaunes (ou blancs hexagonaux), garde-corps sur potences, filet vu en transparence
  // (disque clair, rayons et mailles), banc de poissons qui tourne dedans
  const cage = (x: number, z: number, i: number) => {
    const seg = fut ? 6 : 16, nst = fut ? 6 : 8;
    p.add(new THREE.TorusGeometry(0.2, 0.022, 4, seg).rotateX(Math.PI / 2), x, 0.052, z, cageC);
    p.add(new THREE.TorusGeometry(0.2, 0.006, 3, seg).rotateX(Math.PI / 2), x, 0.07, z, 0x6ae4ff, 0, nz);
    p.add(new THREE.TorusGeometry(0.15, 0.011, 3, seg).rotateX(Math.PI / 2), x, 0.05, z, dk);
    for (let k = 0; k < nst; k++) { const a = (k / nst) * Math.PI * 2; p.box(0.008, 0.07, 0.008, x + Math.cos(a) * 0.2, 0.07, z + Math.sin(a) * 0.2, steel); }
    p.add(new THREE.TorusGeometry(0.2, 0.004, 3, seg).rotateX(Math.PI / 2), x, 0.135, z, dk);
    foam(x, z, 0.225);
    // le fond de l'enclos : dalle claire sans eau, filet (rayons et mailles) en transparence
    p.cyl(0.165, 0.165, 0.002, 14, x, wy + 0.004, z, 0xc8ccd0);
    for (let k = 0; k < 4; k++) p.box(0.33, 0.002, 0.005, x, wy + 0.0065, z, 0x8a8478, (k * Math.PI) / 4);
    for (const r of [0.06, 0.115]) p.add(new THREE.TorusGeometry(r, 0.0035, 3, 14).rotateX(Math.PI / 2), x, wy + 0.0075, z, 0x8a8478);
  };
  cage(-0.75, 0.85, 0); cage(-0.1, 0.95, 1); cage(0.5, 0.9, 2);
  gull(-0.55, 0.13, 0.85, 0.5);

  // ── les tables à coquillages : cadre flottant, piquets, poches d'huîtres en rangs, coquilles ; descente depuis le pont
  const table = (x: number, z: number) => {
    for (const s of [-1, 1]) { p.box(0.4, 0.016, 0.018, x, wy + 0.006, z + s * 0.1, steel); p.box(0.018, 0.016, 0.2, x + s * 0.2, wy + 0.006, z, steel); p.box(0.01, 0.12, 0.01, x + s * 0.2, wy, z - 0.1, C.darkwood); p.box(0.01, 0.12, 0.01, x + s * 0.2, wy, z + 0.1, C.darkwood); }
    for (let i = 0; i < 6; i++) for (const j of [-0.055, 0.055]) {
      p.box(0.045, 0.02, 0.07, x - 0.15 + i * 0.06, wy + 0.012, z + j, i % 2 ? 0x4a5058 : 0x5a6068);
      if ((i + (j > 0 ? 1 : 0)) % 3 === 0) p.add(new THREE.ConeGeometry(0.014, 0.01, 5).scale(1, 0.5, 1), x - 0.15 + i * 0.06, wy + 0.036, z + j, 0xf2ead8);
    }
    p.box(0.4, 0.004, 0.006, x, wy + 0.045, z, 0x3a3f48);
    foam(x - 0.2, z, 0.04); foam(x + 0.2, z, 0.04);
  };
  table(-0.55, 0.42); table(0.38, 0.42);
  // descente du pont à la première table : limons, marches, mains courantes, palier flottant
  {
    const sx = -0.62;
    for (const s of [-1, 1]) { rod(p, sx + s * 0.045, D, 0.07, sx + s * 0.045, wy + 0.04, 0.34, 0.012, dk); rod(p, sx + s * 0.052, D + 0.06, 0.07, sx + s * 0.052, wy + 0.1, 0.34, 0.008, steel); }
    for (let k = 0; k < 9; k++) { const t = k / 8; p.box(0.1, 0.006, 0.02, sx, D - t * (D - wy - 0.05) - 0.004, 0.09 + t * 0.24, 0xb8bcc2); }
    p.box(0.22, 0.016, 0.1, sx, wy + 0.01, 0.38, steel);
  }

  // ── les séchoirs à algues : deux piquets, une corde tendue, rideaux d'algues qui pendent, fanion
  for (const lx of [0.82, 1.0]) {
    for (const z of [0.17, 0.83]) { p.cyl(0.008, 0.01, 0.17, 5, lx, wy, z, C.darkwood); foam(lx, z, 0.03); p.box(0.02, 0.014, 0.004, lx + 0.01, wy + 0.15, z, 0xd84a3e); }
    p.box(0.005, 0.005, 0.66, lx, wy + 0.14, 0.5, 0x6a5a44);
    for (let k = 0; k < 6; k++) {
      const z = 0.25 + k * 0.1, hh = 0.07 + (k % 3) * 0.012;
      p.box(0.012, hh, 0.03, lx, wy + 0.135 - hh, z, k % 3 ? 0x6a8a3a : 0x8a6a34);
    }
  }

  // ── le drone qui rôde (relevés, puis livraisons) : corps, bras, hélices ; deux au futur, avec leur caisse
  const drone = (q: Parts, x: number, y: number, z: number, crate: boolean) => {
    q.box(0.08, 0.025, 0.08, x, y, z, 0xf4f8fb);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      q.box(0.11, 0.006, 0.006, x + dx * 0.04, y + 0.018, z + dz * 0.04, 0x6a727c, (Math.PI / 4) * dx * dz);
      q.cyl(0.032, 0.032, 0.004, 8, x + dx * 0.068, y + 0.026, z + dz * 0.068, 0xa8b8c4);
    }
    q.box(0.045, 0.02, 0.045, x, y - 0.012, z, fut ? 0x6ae4ff : 0xf28a3c, 0, nz);
    if (crate) { q.box(0.05, 0.04, 0.05, x, y - 0.055, z, 0xeef4f8); q.box(0.052, 0.01, 0.052, x, y - 0.045, z, 0x6ae4ff, 0, 'neon'); }
  };
  {
    const d1 = turning([-0.2, D + 0.62, -0.3], [0, 1, 0], 0.22); drone(d1, 0.5, 0, 0, fut);
    if (fut) { const d2 = turning([-0.1, D + 0.4, 0.45], [0, 1, 0], -0.3); drone(d2, 0.62, 0, 0, true); }
  }

  // ── les ouvriers : à la grue, au tapis, sur la passerelle, au bord de l'hélisurface
  worker(-0.7, -0.5, 1.6); worker(-0.22, -0.2, 3.2); worker(0.5, -0.7, 1.5); worker(0.12, -0.02, 0.5);
  // mouettes : au toit du bâtiment, sur le silo, au garde-corps, sur la bitte, au bord de l'hélisurface
  gull(bx + 0.18, D + 0.172, bz + 0.09, 0.6); gull(BX, D + 0.435, -0.5, 2.2); gull(-0.3, D + 0.08, z1 - 0.01, 3.5);
  gull(x0 + 0.04, D + 0.04, -0.5, 0.2); gull(hx + 0.12, D + 0.003, hz + 0.08, 2.4);
}

/**
 * Château d'eau (1 case, porte vers +z) : la tour de brique de l'âge industriel (voir brickWatertower) ; ensuite, château
 * d'eau de béton en corolle sur son fût cannelé, bandeau aux couleurs du village, porte d'acier sous son auvent, meurtrières
 * de l'escalier, garde-corps autour de la coupole, antennes-relais et faisceau hertzien, feu ; à son pied, le local des pompes
 * (ouïes, armoire électrique, plaque « eau potable »), l'allée de béton, la clôture et son portail coulissant, un arbre. À
 * l'âge futuriste, voir futureWatertower
 */
function watertower(p: Parts, age: number) {
  sink(0.012);
  if (age <= 3) { brickWatertower(p); return; }
  const X = -0.08, Z = -0.08, steel = 0x8a8f96;
  // le local des pompes : porte, ouïes d'aération, plaque bleue, applique, armoire électrique et regard ; la clôture
  p.box(0.22, 0.16, 0.18, 0.26, 0.012, 0.24, 0xe8e4dc); p.box(0.24, 0.02, 0.2, 0.26, 0.17, 0.24, 0x5d6878);
  p.box(0.06, 0.11, 0.008, 0.22, 0.012, 0.334, C.door); p.box(0.03, 0.012, 0.012, 0.22, 0.135, 0.338, 0xfff1c9, 0, true);
  p.box(0.06, 0.05, 0.006, 0.32, 0.06, 0.332, 0xb8bcc2); for (let k = 0; k < 4; k++) p.box(0.056, 0.004, 0.008, 0.32, 0.07 + k * 0.011, 0.334, steel);
  p.box(0.05, 0.02, 0.004, 0.32, 0.13, 0.334, 0x2a6ab8); p.box(0.03, 0.006, 0.004, 0.32, 0.137, 0.336, C.white);
  p.box(0.05, 0.09, 0.03, 0.08, 0.012, 0.3, 0xc8ccc4); p.box(0.004, 0.07, 0.004, 0.08, 0.022, 0.316, steel);
  p.box(0.08, 0.008, 0.08, -0.28, 0.012, 0.2, 0x8a8f96);
  // (devant, la clôture s'ouvre sur l'allée de béton qui mène à la porte : deux poteaux et le portail coulissant tiré de côté)
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { if (s > 0 && (k === 3 || k === 4)) continue; p.box(0.008, 0.08, 0.008, -0.38 + k * 0.095, 0.012, s * 0.4, steel); p.box(0.008, 0.08, 0.008, s * 0.4, 0.012, -0.38 + k * 0.095, steel); }
  for (const s of [-1, 1]) p.box(0.008, 0.008, 0.8, s * 0.4, 0.07, 0, steel);
  p.box(0.8, 0.008, 0.008, 0, 0.07, -0.4, steel); p.box(0.26, 0.008, 0.008, -0.27, 0.07, 0.4, steel); p.box(0.42, 0.008, 0.008, 0.19, 0.07, 0.4, steel);
  for (const x of [-0.14, -0.02]) p.box(0.016, 0.1, 0.016, x, 0.012, 0.4, 0x5d6878);
  p.box(0.13, 0.06, 0.006, 0.06, 0.03, 0.39, 0x6a8a6a); p.box(0.13, 0.008, 0.01, 0.06, 0.09, 0.39, 0x5d6878);
  p.box(0.1, 0.004, 0.36, X, 0.012, 0.22, 0xc8c4bc);
  // le fût de béton cannelé, la corolle, son bandeau et sa frise, la coupole, les antennes et le feu
  p.cyl(0.07, 0.1, 0.7, 12, X, 0.012, Z, 0xe8e4dc);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.box(0.02, 0.7, 0.02, X + Math.sin(a) * 0.085, 0.012, Z + Math.cos(a) * 0.085, 0xd8d4cc, a); }
  p.cyl(0.3, 0.08, 0.24, 18, X, 0.7, Z, 0xf0ece4);
  p.cyl(0.305, 0.3, 0.1, 18, X, 0.94, Z, 0x3a6ab8);
  for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; p.box(0.03, 0.02, 0.006, X + Math.sin(a) * 0.305, 0.98, Z + Math.cos(a) * 0.305, k % 2 ? 0xf2c23a : C.white, a); }
  p.sphere(0.3, X, 1.04, Z, 0xf0ece4, 1, 0.25);
  for (const [dx, dz] of [[0.12, 0.05], [-0.1, -0.12]]) { p.cyl(0.005, 0.005, 0.18, 4, X + dx, 1.06, Z + dz, steel); p.box(0.03, 0.05, 0.012, X + dx, 1.16, Z + dz, 0xd8dce2); }
  p.box(0.022, 0.022, 0.022, X, 1.15, Z, 0xff4a3a, 0, true);
  // la porte d'acier, sa marche, son auvent de béton et son applique ; les meurtrières de l'escalier, allumées la nuit
  p.box(0.05, 0.16, 0.012, X, 0.012, 0.022, 0x5d6878); p.box(0.004, 0.012, 0.006, X + 0.014, 0.09, 0.03, 0xd8dce2);
  p.box(0.08, 0.016, 0.05, X, 0.004, 0.045, 0xbcb8b0);
  p.box(0.09, 0.01, 0.06, X, 0.18, 0.045, 0xd8d4cc); p.box(0.03, 0.006, 0.016, X, 0.174, 0.05, 0xfff1c9, 0, true);
  for (const [a, y] of [[0.5, 0.26], [0.5, 0.42], [-0.5, 0.34], [-0.5, 0.5]]) {
    const r = 0.1 - ((y - 0.012) / 0.7) * 0.03 + 0.002;
    p.box(0.014, 0.05, 0.006, X + Math.sin(a) * r, y, Z + Math.cos(a) * r, C.win, a, true);
  }
  // le garde-corps autour de la coupole, trois antennes-relais en panneaux et la parabole du faisceau hertzien
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; p.box(0.005, 0.05, 0.005, X + Math.sin(a) * 0.288, 1.05, Z + Math.cos(a) * 0.288, steel); }
  p.add(new THREE.TorusGeometry(0.288, 0.004, 3, 20).rotateX(Math.PI / 2), X, 1.1, Z, steel);
  for (const a of [0.7, 2.8, 4.9]) {
    const [x, z] = [X + Math.sin(a) * 0.235, Z + Math.cos(a) * 0.235];
    p.cyl(0.005, 0.005, 0.16, 4, x, 1.07, z, steel);
    p.box(0.032, 0.11, 0.014, x + Math.sin(a) * 0.012, 1.1, z + Math.cos(a) * 0.012, 0xf4f2ee, a);
  }
  p.cyl(0.006, 0.006, 0.07, 4, X - 0.02, 1.1, Z + 0.14, steel);
  p.add(new THREE.SphereGeometry(0.04, 8, 3, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(Math.PI / 2 + 0.2), X - 0.02, 1.17, Z + 0.15, 0xf4f2ee);
  // un arbre et deux massifs au pied de la tour
  tree(p, -0.3, 0.3, 0.75);
  for (const [x, z] of [[0.05, -0.32], [-0.33, -0.28]]) p.sphere(0.05, x, 0.04, z, 0x6fa85a, 0, 0.7);
}

/**
 * Château d'eau de l'âge industriel : tour octogonale de brique sur son socle de pierre à glacis, lésènes aux angles,
 * bandeaux de brique claire, losanges de brique sombre, fenêtres cintrées encadrées de pierre et œil-de-bœuf, que l'escalier
 * allume la nuit ; porche à fronton, porte cintrée et son imposte, date sur son cartouche, lanterne ; corniche en
 * encorbellement, coursive sur consoles de fer et son garde-corps, cuve d'acier rivetée (cerclages, couvre-joints, nom de la
 * ville sur un cartouche), toit de zinc à côtes, lanternon à ouïes, épi, girouette et paratonnerre ; échelle à crinoline,
 * conduite qui descend à la vanne de son regard. Au pied : la maison du gardien (soubassement de pierre, chaînes d'angle,
 * toit d'ardoise, cheminée qui fume, plaque émaillée du service des eaux), la cour de gravier, le muret à grille et le
 * portail entre ses piliers coiffés de lanternes
 */
function brickWatertower(p: Parts) {
  const TX = -0.08, TZ = -0.08, y0 = 0.012, k8 = Math.PI / 8, cos8 = Math.cos(k8);
  const brick = 0xa85e50, light = 0xe6d6b4, stone = 0xc4baa8, iron = 0x2e3436, zinc = 0x8e99a4, tank = 0x6a9282, green = 0x2c4a3e;
  // point à la distance r de l'axe de la tour, du côté a (0 : la façade, vers +z ; π/2 : vers +x)
  const at = (a: number, r: number): [number, number] => [TX + Math.sin(a) * r, TZ + Math.cos(a) * r];
  // le fût s'affine en montant : rayon à ses angles, distance de ses faces à l'axe
  const S0 = 0.142, S1 = 0.68, R0 = 0.185, R1 = 0.165;
  const rad = (y: number) => R0 + ((y - S0) / (S1 - S0)) * (R1 - R0), apo = (y: number) => rad(y) * cos8;
  // tronc d'octogone, une face tournée vers chaque côté a = k π/4
  const oct = (rb: number, rt: number, h: number, y: number, c: number) => p.cyl(rt, rb, h, 8, TX, y, TZ, c, false, k8);
  // tronc de cône sans fonds, quand on ne les voit pas (le fût, la cuve, le toit) : autant de triangles de gagnés
  const shell = (rb: number, rt: number, h: number, seg: number, y: number, c: number, ry = 0) => p.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, true).translate(0, h / 2, 0), TX, y, TZ, c, ry);
  // demi-disque d'un arc plein cintre, tourné vers +z
  const half = (r: number, d: number) => new THREE.CylinderGeometry(r, r, d, 6, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);

  // la cour de gravier autour de la tour, l'allée du portail à la porte
  const gravel = 0xd6cab0;
  p.cyl(0.3, 0.3, 0.004, 8, TX, y0, TZ, gravel, false, k8);
  p.box(0.12, 0.004, 0.2, TX, y0, 0.3, gravel);
  // le socle de pierre, son assise marquée et son glacis
  shell(0.228, 0.222, 0.1, 8, y0, stone, k8);
  shell(0.229, 0.229, 0.005, 8, 0.06, dark(stone, 0.78), k8);
  oct(0.222, 0.19, 0.03, y0 + 0.1, dark(stone, 0.92));
  // le fût de brique, son assise sombre, ses lésènes qui suivent le fruit des faces, ses bandeaux de brique claire
  shell(R0, R1, S1 - S0, 8, S0, brick, k8);
  oct(R0 + 0.01, R0 + 0.01, 0.022, S0, dark(brick, 0.72));
  const tilt = Math.atan2(R0 - R1, S1 - S0), LH = 0.62 - S0;
  for (let k = 0; k < 8; k++)
    p.add(new THREE.BoxGeometry(0.03, LH, 0.018).translate(0, LH / 2, 0).rotateX(-tilt).translate(0, 0, R0 - 0.004), TX, S0, TZ, dark(brick, 0.86), k8 + (k * Math.PI) / 4);
  for (const y of [0.31, 0.5]) oct(rad(y) + 0.014, rad(y + 0.026) + 0.014, 0.026, y, light);
  // losanges de brique sombre entre les bandeaux, sur les faces sans fenêtre ni échelle ni conduite
  for (const k of [1, 3, 5, 6]) { const a = (k * Math.PI) / 4, [x, z] = at(a, apo(0.41) + 0.002); p.add(new THREE.BoxGeometry(0.034, 0.034, 0.008), x, 0.41, z, dark(brick, 0.66), a, false, Math.PI / 4); }
  // fenêtres cintrées : encadrement et clé de pierre claire, vitres allumées la nuit, appui
  const arched = (a: number, y: number, w: number, h: number) => {
    const r = apo(y + h / 2);
    let [x, z] = at(a, r + 0.002);
    p.box(w + 0.026, h + 0.006, 0.008, x, y - 0.006, z, light, a); p.add(half(w / 2 + 0.013, 0.008), x, y + h, z, light, a);
    [x, z] = at(a, r + 0.006);
    p.box(w, h, 0.006, x, y, z, C.win, a, true); p.add(half(w / 2, 0.006), x, y + h, z, C.win, a, true);
    [x, z] = at(a, r + 0.008);
    p.box(0.014, 0.018, 0.01, x, y + h + w / 2 + 0.002, z, light, a);
    [x, z] = at(a, r + 0.012);
    p.box(w + 0.03, 0.012, 0.026, x, y - 0.016, z, stone, a);
  };
  arched(0, 0.36, 0.05, 0.08); arched(Math.PI, 0.36, 0.05, 0.08);
  arched(Math.PI / 4, 0.2, 0.04, 0.07); arched(-Math.PI / 2, 0.2, 0.04, 0.07);
  // l'œil-de-bœuf au-dessus de la fenêtre de la façade
  { const [x, z] = at(0, apo(0.57) + 0.004); p.add(new THREE.CylinderGeometry(0.024, 0.024, 0.006, 8).rotateX(Math.PI / 2), x, 0.57, z, C.win, 0, true); p.add(new THREE.TorusGeometry(0.029, 0.007, 3, 8), x, 0.57, z, light); }
  // le porche en avant-corps : socle de pierre, fronton couvert de zinc, porte cintrée verte et son imposte vitrée, clé,
  // marche, date de la construction sur son cartouche, lanterne pendue à sa potence
  const pz = TZ + 0.17, pd = 0.11, pw = 0.14, ph = 0.27, zf = pz + pd / 2;
  p.box(pw + 0.012, 0.1, pd + 0.006, TX, y0, pz, stone);
  p.box(pw, ph - 0.1, pd, TX, y0 + 0.1, pz, brick);
  p.box(pw + 0.016, 0.018, pd + 0.012, TX, y0 + ph - 0.018, pz, light);
  roof(p, TX, y0 + ph, pz, { w: pd + 0.012, d: pw + 0.016, h: 0.06, color: zinc, wall: light, ry: Math.PI / 2, len: pd + 0.03, ov: 0.015 });
  p.box(0.09, 0.15, 0.008, TX, y0, zf + 0.002, light); p.add(half(0.045, 0.008), TX, y0 + 0.15, zf + 0.002, light);
  p.box(0.068, 0.14, 0.012, TX, y0, zf + 0.004, green);
  for (const s of [-1, 1]) p.box(0.024, 0.05, 0.004, TX + s * 0.017, y0 + 0.03, zf + 0.011, dark(green, 0.75));
  p.add(half(0.034, 0.01), TX, y0 + 0.14, zf + 0.005, C.win, 0, true);
  p.box(0.016, 0.02, 0.012, TX, y0 + 0.188, zf + 0.004, light);
  p.box(0.12, 0.018, 0.05, TX, 0, zf + 0.022, stone);
  p.box(0.07, 0.026, 0.006, TX, 0.218, zf + 0.002, light);
  for (let k = 0; k < 4; k++) p.box(0.007, 0.014, 0.004, TX - 0.021 + k * 0.014, 0.224, zf + 0.006, dark(brick, 0.55));
  p.box(0.036, 0.006, 0.006, TX + pw / 2 + 0.018, 0.215, zf - 0.03, iron);
  p.box(0.004, 0.012, 0.004, TX + pw / 2 + 0.03, 0.203, zf - 0.03, iron);
  p.box(0.022, 0.03, 0.022, TX + pw / 2 + 0.03, 0.172, zf - 0.03, 0xffe2a0, 0, true);
  p.pyramid(0.032, 0.018, 0.032, TX + pw / 2 + 0.03, 0.2, zf - 0.03, iron);
  // la corniche en encorbellement : une assise qui s'évase, puis la tablette de pierre
  shell(rad(0.62) + 0.006, rad(0.62) + 0.026, 0.048, 8, 0.62, brick, k8);
  shell(0.205, 0.218, 0.022, 8, 0.668, light, k8);
  // la coursive sur ses consoles de fer, son garde-corps
  p.cyl(0.3, 0.3, 0.014, 16, TX, 0.69, TZ, 0x5a6064);
  // (chaque console part du mur sous la corniche, au droit d'une lésène, et monte jusqu'au bord de la coursive)
  const CL = Math.hypot(0.135, 0.11);
  for (let k = 0; k < 8; k++) p.add(new THREE.BoxGeometry(0.012, 0.012, CL).rotateX(-Math.atan2(0.11, 0.135)).translate(0, 0.635, 0.2225), TX, 0, TZ, iron, (k * Math.PI) / 4 + k8);
  for (let k = 0; k < 8; k++) { const [x, z] = at(((k + 0.5) / 8) * Math.PI * 2, 0.292); p.box(0.006, 0.07, 0.006, x, 0.704, z, iron); }
  p.add(new THREE.TorusGeometry(0.292, 0.005, 3, 16).rotateX(Math.PI / 2), TX, 0.774, TZ, iron);
  // la lampe de la coursive, au débouché de l'échelle : on voit le château d'eau de loin, la nuit
  { const [x, z] = at(Math.PI / 2 + 0.3, 0.292); p.box(0.02, 0.026, 0.02, x, 0.78, z, 0xffe2a0, 0, true); p.pyramid(0.03, 0.016, 0.03, x, 0.806, z, iron); }
  // la cuve d'acier rivetée : cerclages, couvre-joints, cornière du haut ; le nom de la ville peint sur un cartouche
  const T0 = 0.704, TH = 0.25, TR = 0.25;
  shell(TR, TR, TH, 16, T0, tank);
  for (const y of [0.76, 0.83]) p.add(new THREE.CylinderGeometry(TR + 0.004, TR + 0.004, 0.012, 16, 1, true), TX, y + 0.006, TZ, dark(tank, 0.74));
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) * Math.PI) / 4, [x, z] = at(a, TR + 0.001); p.box(0.008, TH, 0.006, x, T0, z, dark(tank, 1.14), a); }
  shell(TR + 0.008, TR + 0.008, 0.016, 16, T0 + TH - 0.014, dark(tank, 0.66));
  p.add(new THREE.CylinderGeometry(TR + 0.005, TR + 0.005, 0.068, 5, 1, true, -0.33, 0.66), TX, 0.886, TZ, 0x2a2f33);
  p.add(new THREE.CylinderGeometry(TR + 0.007, TR + 0.007, 0.054, 5, 1, true, -0.3, 0.6), TX, 0.886, TZ, 0xf0e6cc);
  for (let k = 0; k < 5; k++) { const a = -0.2 + k * 0.1, [x, z] = at(a, TR + 0.009); p.box(0.016, k === 2 ? 0.02 : 0.026, 0.004, x, 0.873, z, 0x8a2a24, a); }
  // le toit de zinc à côtes ; le lanternon à ouïes, son chapeau, l'épi, la girouette et le paratonnerre
  const RE = T0 + TH, RH = 0.15, RB = 0.29, RT = 0.06, RL = Math.hypot(RB - RT, RH);
  shell(RB, RT, RH, 16, RE, zinc);
  for (let k = 0; k < 8; k++) p.add(new THREE.BoxGeometry(0.008, 0.008, RL).rotateX(Math.atan2(RH, RB - RT)).translate(0, RE + RH / 2 + 0.004, (RB + RT) / 2 + 0.002), TX, 0, TZ, dark(zinc, 0.8), (k / 8) * Math.PI * 2);
  const LY = RE + RH;
  shell(0.045, 0.045, 0.07, 8, LY, zinc, k8);
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, [x, z] = at(a, 0.043); p.box(0.028, 0.044, 0.006, x, LY + 0.013, z, 0x3a4048, a); }
  shell(0.066, 0, 0.07, 8, LY + 0.07, dark(zinc, 0.85), k8);
  p.sphere(0.014, TX, LY + 0.15, TZ, C.gold);
  p.cyl(0.003, 0.004, 0.14, 4, TX, LY + 0.14, TZ, iron);
  { const v = sway([TX, LY + 0.24, TZ], [0, 1, 0], 0.5, 0.15); v.box(0.09, 0.006, 0.004, 0.012, 0, 0, iron); v.box(0.026, 0.022, 0.003, 0.05, -0.008, 0, iron); v.add(new THREE.ConeGeometry(0.01, 0.02, 4).rotateZ(Math.PI / 2), -0.04, 0.003, 0, iron); }
  // l'échelle de service et sa crinoline jusqu'à la coursive, ses pattes au mur
  const la = Math.PI / 2, [lx, lz] = at(la, 0.24), tx = Math.cos(la), tz = -Math.sin(la);
  for (const s of [-1, 1]) p.box(0.008, 0.69 - y0, 0.008, lx + tx * s * 0.026, y0, lz + tz * s * 0.026, iron, la);
  for (let y = 0.07; y < 0.69; y += 0.078) p.box(0.052, 0.006, 0.006, lx, y, lz, iron, la);
  for (const y of [0.2, 0.46]) { const [x, z] = at(la, 0.2); p.box(0.006, 0.006, 0.08, x, y, z, iron, la); }
  for (const y of [0.5, 0.62]) p.add(new THREE.TorusGeometry(0.036, 0.003, 3, 6, Math.PI).rotateX(Math.PI / 2), lx, y, lz, iron, la);
  { const [x, z] = at(la, 0.276); p.box(0.004, 0.16, 0.004, x, 0.48, z, iron); }
  // la conduite qui descend de la cuve : brides, colliers au mur, et la vanne à volant sur son regard de pierre
  const pa = -Math.PI / 4, [px, pz2] = at(pa, 0.235);
  p.cyl(0.016, 0.016, 0.66, 6, px, 0.04, pz2, dark(tank, 0.82));
  for (const y of [0.26, 0.5]) p.cyl(0.023, 0.023, 0.012, 6, px, y, pz2, iron);
  for (const y of [0.36, 0.6]) { const [x, z] = at(pa, 0.2); p.box(0.012, 0.01, 0.06, x, y, z, iron, pa); }
  p.box(0.09, 0.03, 0.09, px, y0, pz2, stone, pa);
  { const [x, z] = at(pa, 0.27); p.box(0.006, 0.006, 0.04, (x + px) / 2, 0.12, (z + pz2) / 2, iron, pa); p.add(new THREE.TorusGeometry(0.02, 0.004, 3, 6), x, 0.12, z, 0xb8402c, pa); p.box(0.04, 0.004, 0.004, x, 0.12, z, 0xb8402c, pa); }
  // la maison du gardien et de ses pompes, au fond de la cour (elle ne cache pas le porche) : soubassement de pierre, brique
  // et chaînes d'angle, bandeau, toit d'ardoise, cheminée qui fume, porte cintrée, fenêtres, plaque émaillée bleue du service
  // des eaux, pot de géraniums, gravier devant la porte
  const hx = 0.26, hz = -0.27, hw = 0.2, hd = 0.15, hh = 0.2, hf = hz + hd / 2;
  p.box(hw + 0.012, 0.035, hd + 0.012, hx, y0, hz, dark(stone, 0.82));
  p.box(hw, hh - 0.035, hd, hx, y0 + 0.035, hz, brick);
  p.box(hw + 0.01, 0.014, hd + 0.01, hx, y0 + hh - 0.026, hz, light);
  // (chaînes d'angle étroites, faute de place entre la porte, la fenêtre et les angles)
  for (const s of [-1, 1]) for (let i = 0, y = y0 + 0.04; y + 0.03 < y0 + hh - 0.026; i++, y += 0.038) {
    const a = i % 2 ? 0.026 : 0.014, b = i % 2 ? 0.014 : 0.026;
    p.box(a, 0.032, b, hx + s * (hw / 2 - a / 2 + 0.004), y, hf - b / 2 + 0.004, light);
  }
  roof(p, hx, y0 + hh, hz, { w: hw, d: hd, h: 0.1, color: C.slate, wall: brick, rows: true });
  p.box(0.04, 0.14, 0.05, hx + 0.06, y0 + hh, hz - 0.03, brick); p.box(0.05, 0.012, 0.06, hx + 0.06, y0 + hh + 0.14, hz - 0.03, light);
  p.cyl(0.009, 0.012, 0.03, 6, hx + 0.06, y0 + hh + 0.152, hz - 0.03, 0xc0704a);
  smoke(hx + 0.06, y0 + hh + 0.2, hz - 0.03, 0);
  const dx = hx - 0.045;
  p.box(0.1, 0.004, 0.08, dx, y0, hf + 0.04, gravel);
  p.box(0.068, 0.1, 0.008, dx, y0, hf + 0.002, light); p.add(half(0.034, 0.008), dx, y0 + 0.1, hf + 0.002, light);
  p.box(0.05, 0.09, 0.012, dx, y0, hf + 0.004, green); p.add(half(0.025, 0.01), dx, y0 + 0.09, hf + 0.005, C.win, 0, true);
  p.box(0.08, 0.014, 0.04, dx, 0, hf + 0.02, stone);
  p.box(0.068, 0.028, 0.003, dx, 0.152, hf + 0.002, C.white); p.box(0.06, 0.02, 0.004, dx, 0.156, hf + 0.004, 0x2a4a9a);
  p.box(0.044, 0.006, 0.003, dx, 0.163, hf + 0.007, C.white);
  windows(p, [hx + 0.045], 0.07, hf + 0.002, 0.045, 0.06, light);
  p.box(0.065, 0.014, 0.012, hx + 0.045, 0.142, hf + 0.004, light);
  p.box(0.012, 0.06, 0.045, hx + hw / 2 + 0.002, 0.075, hz, C.win, 0, true); p.box(0.008, 0.074, 0.06, hx + hw / 2, 0.068, hz, light);
  p.cyl(0.016, 0.012, 0.026, 6, dx + 0.05, 0, hf + 0.03, C.terracotta); p.sphere(0.02, dx + 0.05, 0.035, hf + 0.03, 0xd84a3e, 0, 0.8);
  // le mur de pierre autour de la cour, côté rue un mur bahut et sa grille de fer entre deux piliers d'angle ; le portail
  // ouvert entre deux piliers de brique coiffés de lanternes
  const E = 0.4, g0 = TX - 0.08, g1 = TX + 0.08;
  const wall = (x0: number, z0: number, x1: number, z1: number, grille: boolean) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(z0 - z1, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = grille ? 0.034 : 0.064;
    p.box(len, h, 0.028, cx, y0, cz, stone, ry); p.box(len + 0.008, 0.01, 0.036, cx, y0 + h, cz, light, ry);
    if (!grille) return;
    const n = Math.max(2, Math.round(len / 0.07));
    for (let i = 1; i < n; i++) p.box(0.005, 0.07, 0.005, x0 + ((x1 - x0) * i) / n, y0 + 0.044, z0 + ((z1 - z0) * i) / n, iron);
    p.box(len, 0.006, 0.006, cx, y0 + 0.108, cz, iron, ry);
  };
  wall(-E, -E, E, -E, false); wall(-E, -E, -E, E, false); wall(E, -E, E, E, false); wall(-E, E, g0 - 0.022, E, true); wall(g1 + 0.022, E, E, E, true);
  for (const x of [-E, E]) { p.box(0.044, 0.12, 0.044, x, y0, E, brick); p.box(0.054, 0.012, 0.054, x, y0 + 0.12, E, light); }
  for (const x of [g0 - 0.022, g1 + 0.022]) {
    p.box(0.044, 0.15, 0.044, x, y0, E, brick); p.box(0.056, 0.014, 0.056, x, y0 + 0.15, E, light);
    p.box(0.02, 0.028, 0.02, x, y0 + 0.164, E, 0xffe2a0, 0, true); p.pyramid(0.03, 0.018, 0.03, x, y0 + 0.192, E, iron);
  }
  for (const s of [-1, 1]) {
    // les vantaux, ouverts vers la cour
    const hgx = s < 0 ? g0 : g1, ry = s < 0 ? 1.2 : Math.PI - 1.2, ux = Math.cos(ry), uz = -Math.sin(ry), L = 0.075;
    for (const y of [0.03, 0.1]) p.box(L, 0.006, 0.006, hgx + (ux * L) / 2, y0 + y, E + (uz * L) / 2, iron, ry);
    for (let i = 1; i < 3; i++) p.box(0.005, 0.075, 0.005, hgx + (ux * L * i) / 3, y0 + 0.03, E + (uz * L * i) / 3, iron);
  }
  // le jardinet : la borne-fontaine de fonte qui coule dans son bassin de pierre, des massifs de fleurs le long du mur, un
  // arbre ; le gardien
  const fx = 0.2, fz = 0.22;
  p.cyl(0.03, 0.034, 0.03, 6, fx, y0, fz, green); p.cyl(0.016, 0.02, 0.1, 6, fx, y0 + 0.03, fz, green);
  p.cyl(0.024, 0.024, 0.012, 6, fx, y0 + 0.1, fz, C.gold); p.sphere(0.02, fx, y0 + 0.13, fz, green);
  p.box(0.008, 0.008, 0.032, fx, y0 + 0.085, fz + 0.03, C.gold);
  p.cyl(0.042, 0.038, 0.03, 6, fx, y0, fz + 0.06, stone); waterPool(p, fx, y0 + 0.027 + 0.004, fz + 0.06, 0.034, 6, false);
  tree(p, -0.3, 0.3, 0.75);
  for (const [x, z, c] of [[0.3, 0.355, 0xd84a3e], [0.355, 0.3, 0xf2d24a], [0.12, 0.355, 0xf2a6c8], [-0.34, 0.12, 0xc8a0d8]] as [number, number, number][]) p.sphere(0.03, x, 0.03, z, c, 0, 0.7);
  figure(p, 0.1, 0.26, 0x3a5a8a, 0.9, false, 0x2a2420);
}

/** Aéroport d'une ancienne partie, resté en 3 × 3 faute de place pour s'agrandir */
function airport(p: Parts) {
  p.box(2.84, 0.012, 2.84, 0, 0, 0, 0x9ccf92);
  p.box(2.84, 0.014, 0.52, 0, 0.012, 0.8, 0x5d6169);
  for (let x = -1.2; x <= 1.21; x += 0.24) p.box(0.12, 0.004, 0.016, x, 0.027, 0.8, C.white);
  for (const sx of [-1, 1]) { for (let k = 0; k < 6; k++) p.box(0.1, 0.004, 0.03, sx * 1.3, 0.027, 0.62 + k * 0.072, C.white); p.box(0.03, 0.004, 0.44, sx * 1.12, 0.027, 0.8, C.white); }
  for (let x = -1.38; x <= 1.39; x += 0.23) for (const z of [0.555, 1.045]) p.box(0.016, 0.012, 0.016, x, 0.026, z, 0xfff1c9, 0, true);
  p.box(0.18, 0.014, 0.6, 0.95, 0.012, 0.25, 0x5d6169); p.box(0.012, 0.004, 0.6, 0.95, 0.027, 0.25, 0xf2c23a);
  p.box(1.7, 0.014, 0.66, 0.4, 0.012, -0.22, 0xb8b4ac);
  for (const x of [-0.1, 0.5]) p.box(0.012, 0.004, 0.5, x, 0.027, -0.22, 0xf2c23a);
  airliner(p, 0.2, 0.012, -0.28, Math.PI / 2, 1.35);
  // aérogare : longue façade vitrée, toit en vague, passerelle d'embarquement
  p.box(1.1, 0.3, 0.46, -0.78, 0.012, -1.0, 0xe8eaee);
  p.box(1.0, 0.2, 0.012, -0.78, 0.06, -0.765, C.glass, 0, true);
  for (let k = 0; k <= 8; k++) p.box(0.012, 0.21, 0.016, -1.28 + k * 0.125, 0.055, -0.762, 0xd8dde2);
  p.add(new THREE.BoxGeometry(1.2, 0.03, 0.56), -0.78, 0.33, -1.0, 0xf4f2ee, 0, false, 0, 0.1);
  p.box(0.5, 0.05, 0.02, -0.78, 0.25, -0.758, 0x3a6ab8); for (let k = 0; k < 8; k++) p.box(0.04, 0.026, 0.006, -0.95 + k * 0.05, 0.262, -0.748, 0xffe8b0, 0, true);
  p.box(0.08, 0.08, 0.36, -0.45, 0.12, -0.6, 0xd8dde2); p.box(0.04, 0.12, 0.04, -0.45, 0.012, -0.44, 0x8a8f96);
  // tour de contrôle, vigie vitrée, antenne et son feu
  p.cyl(0.07, 0.09, 0.85, 8, 1.15, 0.012, -1.1, 0xd8d6d0);
  p.cyl(0.14, 0.11, 0.12, 8, 1.15, 0.86, -1.1, C.glass, true);
  p.cyl(0.15, 0.15, 0.03, 8, 1.15, 0.98, -1.1, 0x5d6878);
  p.cyl(0.006, 0.006, 0.2, 4, 1.15, 1.01, -1.1, 0x9aa3ad); p.box(0.02, 0.02, 0.02, 1.15, 1.21, -1.1, 0xff4a3a, 0, true);
  // hangar, manche à air, parking et camion-citerne
  p.box(0.6, 0.34, 0.5, 0.45, 0.012, -1.05, 0xb8c2cc); p.add(new THREE.BoxGeometry(0.64, 0.03, 0.54), 0.45, 0.36, -1.05, 0x8a96a2, 0, false, 0, 0.06);
  p.box(0.46, 0.28, 0.02, 0.45, 0.012, -0.795, 0x6a7a8a);
  p.cyl(0.006, 0.006, 0.4, 4, -1.3, 0.012, 0.4, 0x9aa3ad); p.add(new THREE.ConeGeometry(0.028, 0.12, 6).rotateZ(Math.PI / 2), -1.24, 0.38, 0.4, 0xf28a3c);
  p.box(0.6, 0.012, 0.36, -0.9, 0.012, -0.5, 0x6f747a);
  for (const [x, c] of [[-1.1, 0xd84a3e], [-0.95, 0x3c7fd8], [-0.8, 0xf4f2ee]] as [number, number][]) { p.box(0.1, 0.05, 0.18, x, 0.024, -0.5, c); p.box(0.08, 0.04, 0.08, x, 0.074, -0.52, 0xcfe2f0); }
  p.box(0.12, 0.08, 0.26, 1.2, 0.024, -0.3, C.white); p.cyl(0.05, 0.05, 0.18, 8, 1.2, 0.08, -0.36, 0xd8dde2);
  for (const x of [-1.35, 1.35]) tree(p, x, -1.35, 0.9);
}

/** Petit sportif figé : jambes, maillot (couleur), tête */
function athlete(p: Parts, x: number, z: number, shirt: number, ry = 0) { figure(p, x, z, shirt, ry, false, 0x4a3426, 'run'); }

/** Projecteur d'éclairage sur son mât (époque moderne), la rampe tournée vers le centre */
function floodlight(p: Parts, x: number, z: number, h = 0.7) {
  p.cyl(0.012, 0.016, h, 5, x, 0.012, z, 0x9aa3ad);
  p.box(0.12, 0.06, 0.03, x, h, z, 0x5d6878, Math.atan2(-x, -z));
  p.box(0.1, 0.04, 0.012, x - Math.sin(Math.atan2(x, z)) * 0.018, h + 0.01, z - Math.cos(Math.atan2(x, z)) * 0.018, 0xfff4d8, Math.atan2(-x, -z), true);
}

/** Gradins en marches, sièges de couleur (toit à l'époque moderne), le long de x, face à +z */
function bleachers(p: Parts, x: number, z: number, w: number, rows: number, age: number) {
  const seat = age >= 4 ? [0x3a6ab8, 0xf2c23a] : [C.wood, C.darkwood];
  for (let r = 0; r < rows; r++) {
    p.box(w, 0.05 * (r + 1), 0.08, x, 0.012, z - r * 0.08, age >= 4 ? 0xd8d6d0 : 0x9a7452);
    p.box(w - 0.02, 0.012, 0.05, x, 0.012 + 0.05 * (r + 1), z - r * 0.08 + 0.01, seat[r % 2]);
  }
  if (age >= 4) { p.box(w + 0.04, 0.02, rows * 0.08 + 0.06, x, 0.05 * rows + 0.18, z - (rows - 1) * 0.04, C.white); for (const sx of [-1, 1]) p.box(0.02, 0.05 * rows + 0.18, 0.02, x + sx * (w / 2), 0.012, z - rows * 0.08, 0x9aa3ad); }
}

/** Stade (2 × 2) : piste d'athlétisme et ses couloirs (cendrée, puis tartan rouge), pelouse et terrain, sautoir, haies, tribune, coureurs, projecteurs */
function stadium(p: Parts, age: number) {
  p.box(1.9, 0.012, 1.9, 0, 0, 0, 0x8fc47e);
  p.add(new THREE.CylinderGeometry(1, 1, 0.01, 40).scale(0.9, 1, 0.66), 0, 0.017, 0.1, age >= 4 ? 0xc85a44 : 0xb88a6a);
  p.add(new THREE.CylinderGeometry(1, 1, 0.01, 40).scale(0.68, 1, 0.44), 0, 0.02, 0.1, 0x6fb85e);
  for (let k = 1; k < 6; k++) ellipseRing(p, 0.68 + k * 0.037, 0.44 + k * 0.037, 0.024, 0.003, 0xf4f2ee, 0, 0.1);
  // pelouse rayée, lignes du terrain, buts
  for (let k = 0; k < 6; k++) p.box(0.14, 0.004, 0.6, -0.42 + k * 0.17, 0.026, 0.1, k % 2 ? 0x64aa54 : 0x74bc62);
  p.box(0.006, 0.006, 0.6, 0, 0.028, 0.1, C.white); ellipseRing(p, 0.1, 0.1, 0.028, 0.004, C.white, 0, 0.1);
  for (const sx of [-1, 1]) { p.box(0.02, 0.06, 0.016, sx * 0.55, 0.026, 0.0, C.white); p.box(0.02, 0.06, 0.016, sx * 0.55, 0.026, 0.2, C.white); p.box(0.02, 0.016, 0.22, sx * 0.55, 0.08, 0.1, C.white); }
  // sautoir de sable, tapis de saut en hauteur, haies sur la ligne droite
  p.box(0.3, 0.01, 0.08, -0.25, 0.02, -0.6, 0xe8d8a8); p.box(0.14, 0.04, 0.1, 0.4, 0.02, -0.58, 0x3a6ab8);
  for (let k = 0; k < 4; k++) { p.box(0.004, 0.05, 0.004, -0.3 + k * 0.18, 0.02, 0.73, C.white); p.box(0.05, 0.012, 0.006, -0.3 + k * 0.18, 0.065, 0.73, C.white); }
  // (les coureurs ne viennent dans les couloirs que pour une course, voir render/shows/race.ts)
  bleachers(p, 0, -0.75, 1.3, 3, age);
  if (age >= 4) { for (const [x, z] of [[-0.88, -0.6], [0.88, -0.6], [-0.88, 0.8], [0.88, 0.8]]) floodlight(p, x, z, 0.8); p.box(0.3, 0.14, 0.02, 0, 0.62, -0.95, 0x2a2a2e); p.box(0.26, 0.1, 0.006, 0, 0.64, -0.938, 0xffd27a, 0, true); }
}

/** Aplatissement de l'ovale d'un stade : le petit axe (z) vaut OV fois le grand (x) */
const OV = 0.82;
/**
 * Solide de révolution elliptique : le profil (rayon, hauteur) tourne autour de l'axe vertical de t0 à t1, en ovale (z aplati
 * de OV). Sert aux gradins, murs et toits annulaires des stades ; le sens des faces se déduit de l'aire du profil
 */
function ovalLoft(p: Parts, prof: [number, number][], color: number, n = 48, t0 = 0, t1 = Math.PI * 2, glow: boolean | 'neon' = false) {
  let area = 0;
  for (let i = 0; i < prof.length; i++) { const a = prof[i], b = prof[(i + 1) % prof.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const pos: number[] = [];
  const P = (j: number, i: number) => { const t = t0 + ((t1 - t0) * i) / n; return [prof[j][0] * Math.cos(t), prof[j][1], OV * prof[j][0] * Math.sin(t)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < prof.length; j++) {
    const j2 = (j + 1) % prof.length, A = P(j, i), B = P(j2, i), C = P(j2, i + 1), D = P(j, i + 1);
    if (area < 0) pos.push(...A, ...D, ...C, ...A, ...C, ...B); else pos.push(...A, ...C, ...D, ...A, ...B, ...C);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  p.add(g, 0, 0, 0, color, 0, glow);
}
/** Bande d'un ovale, de ra à rb, face visible vers le haut : les sièges d'une marche */
function ovalBand(p: Parts, ra: number, rb: number, y: number, color: number, n = 48) {
  const pos: number[] = [];
  const P = (r: number, i: number) => { const t = (i / n) * Math.PI * 2; return [r * Math.cos(t), y, OV * r * Math.sin(t)]; };
  for (let i = 0; i < n; i++) { const A = P(ra, i), B = P(ra, i + 1), C = P(rb, i + 1), D = P(rb, i); pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  p.add(g, 0, 0, 0, color);
}
/** Poutre ou câble tendu entre deux points : boîte fine orientée de a vers b */
function stay(p: Parts, a: [number, number, number], b: [number, number, number], w: number, color: number, glow: boolean | 'neon' = false) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.BoxGeometry(w, len, w).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  p.add(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, color, 0, glow);
}

/**
 * Stade de football (3 × 3, ou son plan réduit sur 2 × 2), qui grandit avec les âges : à l'âge industriel, stade de brique à
 * anneau de gradins de bois et tribune d'honneur couverte de bois ; à l'époque moderne, grand stade ovale à trois niveaux de
 * gradins, façade à nervures, toit annulaire suspendu par des haubans à des mâts, projecteurs, grands tableaux, parvis,
 * passerelles, foule animée ; à l'âge futuriste, toit rétractable (volets repliés), liserés et écrans holographiques.
 * Pelouse rayée, lignes et buts partout ; aucune piste d'athlétisme
 */
function stadiumFoot(p: Parts, age: number) {
  sink(0.012);
  const old = age < 4, fut = age >= 5, y0 = 0.012, TAU = Math.PI * 2;
  const cx = (r: number, t: number) => r * Math.cos(t), cz = (r: number, t: number) => OV * r * Math.sin(t);
  // orientation d'une pièce posée sur l'ovale : son axe x suit le rayon (rad), ou sa face regarde la pelouse (face)
  const rad = (t: number) => -Math.atan2(OV * Math.sin(t), Math.cos(t));
  const face = (t: number) => Math.atan2(-Math.cos(t), -OV * Math.sin(t));
  const concrete = old ? 0xa8714f : 0xd8d6d0;
  // le sol : gazon (âge industriel) ou parvis dallé ; carrés de verdure aux angles
  // (au premier âge, pas de dalle d'herbe : le terrain du jeu ; ensuite, le parvis dallé)
  if (old) sink(0.012); else p.box(2.92, 0.012, 2.92, 0, 0, 0, fut ? 0xdde4ec : 0xcfcac2);
  if (!old) for (const s of [-1, 1]) for (const t of [-1, 1]) p.box(0.3, 0.03, 0.3, s * 1.3, y0, t * 1.3, 0x7fb87f);
  // la pelouse rayée, ses lignes, ses surfaces, ses buts, ses drapeaux de coin
  const hx = old ? 0.55 : 0.62, hz = old ? 0.36 : 0.4, r0 = old ? 0.86 : 0.9;
  p.add(new THREE.CylinderGeometry(1, 1, 0.01, 48).scale(r0, 1, r0 * OV), 0, y0, 0, old ? 0x6f9a52 : 0x5aa04c);
  const bands = 10;
  for (let k = 0; k < bands; k++) p.box((2 * hx) / bands, 0.004, 2 * hz, -hx + ((k + 0.5) * 2 * hx) / bands, y0 + 0.01, 0, k % 2 ? 0x5fa84e : 0x74bc62);
  const L = (w: number, d: number, x: number, z: number) => p.box(w, 0.004, d, x, y0 + 0.014, z, C.white);
  L(2 * hx, 0.01, 0, -hz); L(2 * hx, 0.01, 0, hz); L(0.01, 2 * hz, -hx, 0); L(0.01, 2 * hz, hx, 0); L(0.01, 2 * hz, 0, 0);
  ellipseRing(p, 0.13, 0.13, y0 + 0.016, 0.004, C.white);
  for (const sx of [-1, 1]) {
    L(0.2, 0.01, sx * (hx - 0.1), -0.2); L(0.2, 0.01, sx * (hx - 0.1), 0.2); L(0.01, 0.4, sx * (hx - 0.2), 0); L(0.08, 0.01, sx * (hx - 0.04), -0.09); L(0.08, 0.01, sx * (hx - 0.04), 0.09);
    for (const dz of [-0.09, 0.09]) p.box(0.012, 0.07, 0.012, sx * hx, y0 + 0.01, dz, C.white);
    p.box(0.012, 0.012, 0.19, sx * hx, y0 + 0.08, 0, C.white); p.box(0.05, 0.07, 0.19, sx * (hx + 0.03), y0 + 0.01, 0, 0xdfe4ea);
  }
  for (const [x, z] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) { p.cyl(0.003, 0.003, 0.08, 4, x, y0, z, C.white); sway([x, y0 + 0.08, z], [0, 1, 0], 0.5, 1.3).box(0.026, 0.02, 0.003, 0.014, 0, 0, 0xf2c23a); }
  // (pelouse vide : les joueurs n'y entrent que pour un match, lancé de la fiche du stade, voir render/shows/football.ts ;
  // des joueurs figés s'y seraient mêlés aux joueurs animés)

  // les gradins : marches pleines, sièges en bandes, spectateurs en points colorés ; chaque secteur se lève à son tour (la ola)
  const palette = old ? [0xd84a3e, 0xe8c07a, 0x3a6ab8, 0xf4f2ee, 0x6a8a52] : [0x3a6ab8, 0xf4f2ee, 0xd84a3e, 0x3a6ab8, 0xf2c23a, 0x2a4a8a];
  const tier = (rIn: number, yb: number, rows: number, dr: number, dy: number, seatA: number, seatB: number, sectors: number, thin = 1) => {
    const prof: [number, number][] = [[rIn, y0]];
    for (let s = 0; s < rows; s++) prof.push([rIn + s * dr, yb + (s + 1) * dy], [rIn + (s + 1) * dr, yb + (s + 1) * dy]);
    prof.push([rIn + rows * dr, y0]);
    ovalLoft(p, prof, concrete);
    for (let s = 0; s < rows; s++) ovalBand(p, rIn + s * dr + 0.004, rIn + (s + 1) * dr - 0.004, yb + (s + 1) * dy + 0.003, s % 2 ? seatA : seatB);
    const per = TAU / sectors;
    for (let q = 0; q < sectors; q++) {
      const ta = q * per, draw = (g: Parts) => {
        for (let s = 0; s < rows; s++) {
          const r = rIn + (s + 0.55) * dr, y = yb + (s + 1) * dy + 0.004, steps = Math.max(2, Math.round((r * per) / (0.05 * thin)));
          for (let i = 0; i < steps; i++) {
            if (hash2(q * 97 + i, s * 13 + Math.round(rIn * 100), 61) < 0.14) continue;
            const t = ta + ((i + 0.5) / steps) * per;
            g.box(0.026, 0.034, 0.02, cx(r, t), y, cz(r, t), palette[Math.floor(hash2(q * 31 + i, s, 62) * palette.length)], rad(t));
            g.box(0.018, 0.016, 0.018, cx(r, t), y + 0.036, cz(r, t), hash2(q + i, s, 63) < 0.5 ? 0xe8b894 : 0x4a3426);
          }
        }
      };
      const tm = ta + per / 2, rm = rIn + (rows * dr) / 2;
      if (p === mainParts) animPart(draw, [cx(rm, tm), yb, cz(rm, tm)], [0, 0, 1], 0, 0.3, -tm * 1.5, 0.012); else draw(p);
    }
  };

  if (old) {
    // un anneau de gradins de bois, mur de brique à arcades, tribune d'honneur couverte (côté nord)
    tier(r0, y0, 6, 0.045, 0.028, C.wood, C.darkwood, 16);
    const ro = r0 + 6 * 0.045;
    ovalLoft(p, [[ro, y0], [ro, 0.3], [ro + 0.06, 0.3], [ro + 0.06, y0]], C.brick);
    ovalLoft(p, [[ro - 0.01, 0.3], [ro - 0.01, 0.33], [ro + 0.07, 0.33], [ro + 0.07, 0.3]], C.darkbrick);
    for (let k = 0; k < 40; k++) { const t = (k + 0.5) * (TAU / 40); p.box(0.02, 0.13, 0.034, cx(ro + 0.062, t), y0, cz(ro + 0.062, t), C.darkbrick, rad(t)); }
    for (let k = 0; k <= 8; k++) { const t = Math.PI * (1.18 + (k * 0.64) / 8); p.box(0.024, 0.46, 0.024, cx(ro + 0.02, t), y0, cz(ro + 0.02, t), C.darkwood); }
    ovalLoft(p, [[r0 + 0.1, 0.5], [ro + 0.1, 0.42], [ro + 0.1, 0.45], [r0 + 0.1, 0.53]], 0x8a5a44, 16, Math.PI * 1.18, Math.PI * 1.82);
    for (let k = 0; k < 8; k++) { const t = Math.PI * (1.2 + (k * 0.6) / 7); p.box(0.05, 0.03, 0.008, cx(ro + 0.1, t), 0.4, cz(ro + 0.1, t), k % 2 ? C.white : 0x3a6ab8, face(t)); }
    // tableau d'affichage de bois, entrée, réverbères, drapeaux, passants
    for (const dz of [-0.14, 0.14]) p.box(0.02, 0.3, 0.02, -1.26, y0, dz, C.darkwood);
    p.box(0.03, 0.14, 0.34, -1.26, 0.26, 0, 0x2c3a30);
    for (let k = 0; k < 4; k++) p.box(0.006, 0.06, 0.05, -1.243, 0.3, -0.12 + k * 0.08, C.white);
    p.box(0.4, 0.22, 0.1, 0, y0, 1.12, 0xa85e50); p.box(0.46, 0.03, 0.14, 0, 0.23, 1.12, 0x8a5a44); p.box(0.1, 0.12, 0.01, 0, 0.04, 1.171, C.door); p.box(0.3, 0.05, 0.006, 0, 0.17, 1.171, C.gold);
    for (const s of [-1, 1]) lampPost(p, s * 0.5, 1.2, 0.34);
    [[-1.15, 0.8, 0xd84a3e], [1.15, 0.8, 0x3a6ab8], [-1.15, -0.8, 0x3a6ab8], [1.15, -0.8, 0xd84a3e]].forEach(([x, z, c]) => { p.cyl(0.004, 0.004, 0.3, 4, x, y0, z, C.metal); sway([x, 0.3, z], [0, 1, 0], 0.4, 1.1).box(0.1, 0.06, 0.004, 0.05, 0, 0, c); });
    [[-0.3, 1.25, 0xd84a3e, 0.3], [0.25, 1.3, 0x3a6ab8, 2.5], [0.6, 1.2, 0xf2c23a, 1]].forEach(([x, z, c, r]) => figure(p, x, z, c, r));
    return;
  }

  // grand stade : trois niveaux séparés de passages
  tier(r0, y0, 5, 0.032, 0.028, 0xf4f2ee, 0x3a6ab8, 20);
  ovalLoft(p, [[1.06, y0], [1.06, 0.17], [1.1, 0.17], [1.1, y0]], 0xbcb8b0);
  tier(1.1, 0.19, 5, 0.026, 0.03, 0xf4f2ee, 0xd84a3e, 24, 1.1);
  ovalLoft(p, [[1.23, y0], [1.23, 0.34], [1.26, 0.34], [1.26, y0]], 0xbcb8b0);
  tier(1.26, 0.36, 5, 0.022, 0.034, 0xf4f2ee, 0x3a6ab8, 12, 1.3);
  const rf = 1.37, neon = fut ? 'neon' : false;
  // façade : mur, nervures verticales en saillie, bandeaux (lumineux au futur)
  ovalLoft(p, [[rf, y0], [rf, 0.6], [rf + 0.04, 0.6], [rf + 0.04, y0]], fut ? 0xe4eef6 : 0xe6e2da);
  for (let k = 0; k < 56; k++) { const t = (k + 0.5) * (TAU / 56); p.box(0.024, 0.6, 0.03, cx(rf + 0.05, t), y0, cz(rf + 0.05, t), fut ? 0xc8dbe8 : 0xc4c0b8, rad(t)); }
  for (const [a, b] of [[0.2, 0.24], [0.5, 0.54]]) ovalLoft(p, [[rf - 0.005, a], [rf - 0.005, b], [rf + 0.07, b], [rf + 0.07, a]], fut ? 0x4ab8e0 : 0x3a6ab8, 48, 0, TAU, neon);
  // le toit annulaire (la « soucoupe »), sa couronne, ses mâts, haubans et projecteurs
  const ri = 1.2, ro2 = 1.47;
  ovalLoft(p, [[ri, 0.86], [ro2, 0.78], [ro2, 0.81], [ri, 0.89]], C.white);
  ellipseRing(p, ri, ri * OV, 0.89, 0.012, 0x9aa3ad); ellipseRing(p, ro2, ro2 * OV, 0.81, 0.01, 0x9aa3ad);
  for (let k = 0; k < 24; k++) { const t = (k + 0.5) * (TAU / 24); stay(p, [cx(ri, t), 0.88, cz(ri, t)], [cx(ro2, t), 0.8, cz(ro2, t)], 0.008, 0xbcc4cc); }
  const NM = 16;
  for (let k = 0; k < NM; k++) {
    const t = (k + 0.5) * (TAU / NM), mx = cx(ro2 + 0.005, t), mz = cz(ro2 + 0.005, t), top = 1.12;
    p.cyl(0.011, 0.016, top - y0, 5, mx, y0, mz, fut ? 0xf0f4f8 : 0x9aa3ad);
    for (const dt of [-0.1, 0.1]) stay(p, [mx, top, mz], [cx(ri, t + dt), 0.89, cz(ri, t + dt)], 0.005, 0xd0d6dc);
    stay(p, [mx, top, mz], [cx(ro2, t), 0.81, cz(ro2, t)], 0.005, 0xd0d6dc);
    p.box(0.07, 0.035, 0.02, mx - cx(0.04, t), top - 0.03, mz - cz(0.04, t), 0x5d6878, face(t));
    p.box(0.06, 0.025, 0.008, mx - cx(0.06, t), top - 0.03, mz - cz(0.06, t), fut ? 0x9ae8ff : 0xfff4d8, face(t), fut ? 'neon' : true);
  }
  // grands tableaux d'affichage suspendus au toit aux deux bouts, face à la pelouse
  for (const s of [-1, 1]) {
    for (const dz of [-0.12, 0.12]) p.box(0.012, 0.1, 0.012, s * 1.17, 0.77, dz, 0x9aa3ad);
    p.box(0.035, 0.15, 0.4, s * 1.16, 0.64, 0, 0x2a2a2e);
    p.box(0.006, 0.12, 0.36, s * 1.14, 0.655, 0, fut ? 0x9ae8ff : 0xffd27a, 0, fut ? 'neon' : true);
  }
  if (fut) {
    // volets du toit rétractable repliés aux deux bouts, rails lumineux ; écrans holographiques, ballon et anneau flottants
    for (const [a, b] of [[-0.62, 0.62], [Math.PI - 0.62, Math.PI + 0.62]]) {
      ovalLoft(p, [[ri + 0.02, 0.9], [ro2 - 0.04, 0.9], [ro2 - 0.04, 0.94], [ri + 0.02, 0.94]], 0xe4eef6, 16, a, b);
      for (const e of [a, b]) stay(p, [cx(ri + 0.02, e), 0.9, cz(ri + 0.02, e)], [cx(ro2 - 0.04, e), 0.9, cz(ro2 - 0.04, e)], 0.012, 0x4ab8e0, 'neon');
    }
    ellipseRing(p, ri, ri * OV, 0.915, 0.008, 0x4ab8e0);
    for (const [x, z] of [[-0.5, -0.58], [0.5, -0.58], [-0.5, 0.58], [0.5, 0.58]]) { p.box(0.14, 0.01, 0.14, x, y0 + 0.1, z, 0x2a3a4a); p.box(0.004, 0.18, 0.16, x, y0 + 0.11, z, 0x7ae8ff, z < 0 ? 0.4 : -0.4, 'neon'); }
    p.add(new THREE.TorusGeometry(0.2, 0.006, 4, 24).rotateX(Math.PI / 2), 0, 0.55, 0, 0x7ae8ff, 0, 'neon');
    p.add(new THREE.IcosahedronGeometry(0.035, 1), 0, 0.55, 0, 0xffffff, 0, 'neon');
  } else {
    // fanions au sommet de quatre mâts
    [[0, 0x3a6ab8], [4, 0xf4f2ee], [8, 0xd84a3e], [12, 0x3a6ab8]].forEach(([k, c]) => { const t = (k + 0.5) * (TAU / NM); sway([cx(ro2 + 0.005, t), 1.12, cz(ro2 + 0.005, t)], [0, 1, 0], 0.4, 1.2).box(0.1, 0.05, 0.004, 0.05, 0, 0, c); });
  }
  // passerelles : quatre ponts entre le parvis et les passages, garde-corps et piles
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const a = [sx * 1.0, sz * 0.8], b = [sx * 1.4, sz * 1.38], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    p.box(len, 0.02, 0.1, mx, 0.34, mz, 0xe8e4dc, ry);
    for (const off of [-0.05, 0.05]) p.box(len, 0.014, 0.008, mx - (dz / len) * off, 0.4, mz + (dx / len) * off, 0x9aa3ad, ry);
    for (const f of [0.55, 0.9]) p.box(0.02, 0.32, 0.02, a[0] + dx * f, y0, a[1] + dz * f, 0x9aa3ad);
  }
  // entrée principale : escalier, portique et enseigne lumineuse, guichets
  for (let k = 0; k < 4; k++) p.box(0.9, 0.03 * (k + 1), 0.06, 0, y0, 1.4 - k * 0.05, 0xe8e4dc);
  for (const s of [-1, 1]) { p.box(0.07, 0.34, 0.07, s * 0.42, y0, 1.24, fut ? 0xf0f4f8 : 0xd8d6d0); p.box(0.2, 0.14, 0.12, s * 0.7, y0, 1.3, fut ? 0xe4eef6 : 0xe8eaee); p.box(0.1, 0.05, 0.01, s * 0.7, 0.07, 1.361, C.glass, 0, true); }
  p.box(0.92, 0.07, 0.1, 0, 0.34, 1.24, fut ? 0x4ab8e0 : 0x3a6ab8);
  for (let k = 0; k < 8; k++) p.box(0.06, 0.035, 0.006, -0.28 + k * 0.08, 0.355, 1.292, fut ? 0xbff4ff : 0xffe8b0, 0, fut ? 'neon' : true);
  // mâts à drapeaux sur le parvis, passants
  ([[-0.7, 1.42], [-0.35, 1.44], [0.35, 1.44], [0.7, 1.42], [-1.44, 0.2], [1.44, 0.2], [-1.44, -0.3], [1.44, -0.3]] as number[][]).forEach(([x, z]) => {
    p.cyl(0.005, 0.006, 0.42, 5, x, y0, z, 0xbcc4cc); sway([x, 0.42, z], [0, 1, 0], 0.45, 1.2).box(0.1, 0.06, 0.004, 0.05, 0, 0, TEAM_FLAG);
  });
  ([[-0.2, 1.1, 0xd84a3e, 0.3], [0.1, 1.15, 0x3a6ab8, 2.5], [0.55, 1.12, 0xf2c23a, 1], [-0.6, 1.14, 0x4fa860, 0.4], [-1.2, 1.2, 0x3a6ab8, 1], [1.15, 1.1, 0xf4f2ee, 2]] as number[][]).forEach(([x, z, c, r]) => figure(p, x, z, c, r));
}

/** Terrain de basket (1 case) : bitume peint, lignes et raquettes, deux paniers, grillage, joueurs, ballon */
function basket(p: Parts) {
  p.box(0.98, 0.012, 0.98, 0, 0, 0, 0x6f747a);
  p.box(0.84, 0.006, 0.56, 0, 0.012, 0, 0xd8743a);
  for (const sx of [-1, 1]) { p.box(0.2, 0.007, 0.2, sx * 0.32, 0.012, 0, 0x3a6ab8); ellipseRing(p, 0.18, 0.18, 0.02, 0.003, C.white, sx * 0.42, 0); }
  p.box(0.006, 0.006, 0.56, 0, 0.02, 0, C.white); ellipseRing(p, 0.07, 0.07, 0.02, 0.003, C.white);
  for (const sx of [-1, 1]) {
    p.box(0.014, 0.3, 0.014, sx * 0.47, 0.012, 0, 0x3c3c40); p.box(0.04, 0.012, 0.012, sx * 0.45, 0.3, 0, 0x3c3c40);
    p.box(0.008, 0.08, 0.12, sx * 0.43, 0.27, 0, C.white);
    p.add(new THREE.TorusGeometry(0.022, 0.004, 4, 10).rotateX(Math.PI / 2), sx * 0.4, 0.27, 0, 0xf2783a);
  }
  for (const [x, z] of [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]]) p.box(0.01, 0.2, 0.01, x, 0.012, z, 0x5d6878);
  for (const z of [-0.48, 0.48]) p.box(0.96, 0.15, 0.004, 0, 0.05, z, 0x8a8f96);
  [[-0.15, 0.1, 0xf2c23a], [0.1, -0.12, 0xd84a3e], [0.25, 0.1, 0xf2c23a], [-0.3, -0.1, 0xd84a3e]].forEach(([x, z, c], i) => athlete(p, x, z, c, i % 2 ? -1.2 : 1.2));
  p.sphere(0.014, 0.12, 0.2, -0.1, 0xd8743a);
  // fresque de couleurs vives sur le grillage du fond, projecteurs aux angles
  [[-0.36, 0.1, 0.12, 0xf2c23a], [-0.2, 0.08, 0.16, 0x3c7fd8], [-0.02, 0.11, 0.1, 0xd84a3e], [0.14, 0.07, 0.18, 0x4fa860], [0.32, 0.1, 0.14, 0xb45ad8]].forEach(([x, y, w, c]) => p.box(w, 0.08, 0.006, x, y, -0.476, c));
  for (const [x, y] of [[-0.28, 0.12], [-0.1, 0.1], [0.06, 0.13], [0.24, 0.09]]) p.sphere(0.022, x, y, -0.473, C.white, 0, 0.4);
  floodlight(p, -0.47, -0.47, 0.42); floodlight(p, 0.47, 0.47, 0.42);
  // le long de la ligne de touche : banc des remplaçants, gourdes, sac de sport, ballon de rechange ; une petite foule assise
  bench(p, -0.18, 0.4, Math.PI); bench(p, 0.12, 0.4, Math.PI);
  seated(p, -0.22, 0.064, 0.4, Math.PI, 0xd84a3e); seated(p, -0.14, 0.064, 0.4, Math.PI, 0xd84a3e, 0x8a5a3a); seated(p, 0.12, 0.064, 0.4, Math.PI, 0xf2c23a, 0x2a2420);
  for (const x of [0.24, 0.27]) { p.cyl(0.008, 0.008, 0.035, 6, x, 0.012, 0.36, x < 0.26 ? 0x3c7fd8 : 0x4fa860); p.cyl(0.005, 0.005, 0.008, 6, x, 0.047, 0.36, C.white); }
  p.box(0.08, 0.04, 0.035, 0.36, 0.012, 0.4, 0x2a2a2e); p.box(0.08, 0.008, 0.008, 0.36, 0.052, 0.4, 0xd84a3e);
  p.sphere(0.014, 0.4, 0.026, 0.33, 0xd8743a);
}

/**
 * Court de tennis (1 case) : terre battue à l'âge industriel (abords de gazon, haie, spectateurs en canotier sous l'ombrelle),
 * court en dur bleu ensuite (projecteurs) ; lignes, filet et poteaux, chaise d'arbitre, grillage ajouré au fond, bancs,
 * joueurs et leurs raquettes, balle
 */
function tennis(p: Parts, age: number) {
  const modern = age >= 4;
  sink(0.012);
  p.box(0.92, 0.006, 0.62, 0, 0.012, 0, modern ? 0x4f9a5a : 0xc8784a);
  p.box(0.86, 0.006, 0.44, 0, 0.014, 0, modern ? 0x3a6ab8 : 0xd8845a);
  const L = (w: number, d: number, x: number, z: number) => p.box(w, 0.004, d, x, 0.02, z, C.white);
  L(0.86, 0.008, 0, -0.22); L(0.86, 0.008, 0, 0.22); L(0.86, 0.008, 0, -0.17); L(0.86, 0.008, 0, 0.17); L(0.008, 0.44, -0.43, 0); L(0.008, 0.44, 0.43, 0);
  L(0.008, 0.34, -0.22, 0); L(0.008, 0.34, 0.22, 0); L(0.44, 0.008, 0, 0);
  // filet : mailles sombres, bande blanche, poteaux
  p.box(0.006, 0.055, 0.5, 0, 0.018, 0, 0x2a2a2e); p.box(0.008, 0.01, 0.5, 0, 0.072, 0, C.white);
  for (const z of [-0.26, 0.26]) p.cyl(0.008, 0.008, 0.075, 5, 0, 0.012, z, 0x3c4a44);
  // chaise d'arbitre haute, et l'arbitre
  for (const [dx, dz] of [[-0.02, -0.02], [0.02, -0.02], [-0.02, 0.02], [0.02, 0.02]]) p.box(0.008, 0.16, 0.008, dx, 0.012, 0.34 + dz, modern ? 0x4a5560 : C.darkwood);
  p.box(0.06, 0.012, 0.06, 0, 0.17, 0.34, modern ? 0x3a6ab8 : C.wood); figure(p, 0, 0.34, modern ? 0x2a2a2e : C.white, Math.PI, true);
  // grillage ajouré au fond des deux côtés : poteaux, lisses, fils, toile brise-vent basse
  for (const x of [-0.47, 0.47]) {
    for (let k = 0; k <= 8; k++) p.box(0.01, 0.24, 0.01, x, 0.012, -0.46 + k * 0.115, 0x3c4a44);
    for (const y of [0.25, 0.17, 0.1]) p.box(0.006, 0.006, 0.93, x, y, 0, 0x5d6878);
    for (let k = 0; k < 24; k++) p.box(0.003, 0.24, 0.003, x, 0.012, -0.45 + k * 0.039, 0x7a8a96);
    p.box(0.004, 0.08, 0.92, x, 0.012, 0, modern ? 0x2e5a3e : 0x3e6a4a);
  }
  // le long des côtés : bancs, sac de balles, et à l'âge industriel une haie et deux spectateurs sous l'ombrelle
  for (const s of [-1, 1]) { p.box(0.16, 0.012, 0.04, s * 0.22, 0.05, 0.43, modern ? 0xf4f2ee : C.wood); for (const d of [-0.06, 0.06]) p.box(0.01, 0.04, 0.03, s * 0.22 + d, 0.012, 0.43, 0x3c3c40); }
  p.box(0.04, 0.03, 0.03, 0.12, 0.012, 0.43, 0xf2c23a);
  if (!modern) {
    hedge(p, 0, -0.45, 0.9, 0.04, 0.06, 0.012);
    figure(p, -0.3, -0.38, 0xe8e2d4, 0, true); figure(p, -0.22, -0.38, 0xc8a0d8, 0, true);
    p.cyl(0.003, 0.003, 0.2, 3, -0.26, 0.012, -0.36, 0x3a3030); p.cone(0.07, 0.04, 8, -0.26, 0.2, -0.36, 0xf2e6f0);
    for (const x of [-0.3, -0.22]) p.cyl(0.024, 0.024, 0.006, 8, x, 0.2, -0.38, 0xe8d8a0);
  } else for (const z of [-0.47, 0.47]) for (const x of [-0.45, 0.45]) floodlight(p, x, z, 0.36);
  // les joueurs, raquette en main, la balle en l'air
  const racket = (x: number, z: number, s: number) => { p.box(0.006, 0.006, 0.05, x + s * 0.03, 0.1, z, 0x5a4636); p.add(new THREE.TorusGeometry(0.018, 0.004, 3, 8).rotateY(Math.PI / 2), x + s * 0.03, 0.1, z + s * 0.04, modern ? 0x2a2a2e : 0xb08968); };
  figure(p, -0.32, -0.08, C.white, Math.PI / 2); racket(-0.32, -0.08, 1);
  figure(p, 0.3, 0.1, modern ? 0xf2c23a : C.white, -Math.PI / 2); racket(0.3, 0.1, -1);
  p.sphere(0.009, -0.1, 0.16, 0.0, 0xd8f040);
  if (modern) {
    // spectateurs sur les bancs, chariot à balles, glacière, serviette ; tableau des scores au grillage
    seated(p, -0.26, 0.062, 0.43, Math.PI, 0x3a6ab8); seated(p, -0.18, 0.062, 0.43, Math.PI, 0xf2a6c8, 0x8a5a3a); seated(p, 0.26, 0.062, 0.43, Math.PI, 0x4fa860, 0x2a2420);
    p.box(0.05, 0.05, 0.04, 0.38, 0.03, 0.4, 0x8a8f96); for (let k = 0; k < 6; k++) p.sphere(0.008, 0.365 + (k % 3) * 0.015, 0.08, 0.39 + Math.floor(k / 3) * 0.02, 0xd8f040);
    for (const d of [-0.02, 0.02]) p.box(0.004, 0.03, 0.004, 0.38 + d, 0.012, 0.4, 0x5d6878);
    p.box(0.05, 0.035, 0.035, -0.38, 0.012, 0.42, 0x3c7fd8); p.box(0.05, 0.008, 0.035, -0.38, 0.047, 0.42, C.white);
    p.box(0.06, 0.004, 0.03, 0.19, 0.063, 0.43, C.white, 0.3);
    p.box(0.012, 0.1, 0.16, -0.465, 0.17, -0.3, 0x2a2a2e); for (let k = 0; k < 4; k++) p.box(0.004, 0.03, 0.025, -0.457, 0.2, -0.36 + k * 0.04, k < 2 ? 0xffd27a : 0x9de0ff, 0, true);
  }
}

/**
 * Parc aquatique (2 × 2) : grand bassin, rivière à bouées, tour aux toboggans géants qui serpentent jusqu'à l'eau, bassin à
 * vagues et sa plage, transats et parasols, palmiers, baigneurs et bouées
 */
function waterpark(p: Parts) {
  p.box(1.9, 0.012, 1.9, 0, 0, 0, 0xe8e0d0);
  p.box(0.9, 0.03, 0.6, -0.35, 0.0, 0.4, 0x2a8ab8); waterRect(p, -0.35, 0.034, 0.4, 0.86, 0.56, 0, true, 0x48b4d8);
  p.box(0.92, 0.04, 0.02, -0.35, 0.0, 0.1, C.white); p.box(0.92, 0.04, 0.02, -0.35, 0.0, 0.71, C.white);
  // rivière à bouées : un anneau d'eau entre deux margelles, et ses bouées
  ellipseRing(p, 0.62, 0.62, 0.0, 0.09, 0xd8d6d0, 0.45, -0.35); p.water(ringWater(0.555, 0.685, 40), 0.45, 0.082, -0.35, 0x48b4d8);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3, x = 0.45 + Math.cos(a) * 0.62, z = -0.35 + Math.sin(a) * 0.62; p.add(new THREE.TorusGeometry(0.035, 0.013, 4, 10).rotateX(Math.PI / 2), x, 0.105, z, [0xf2c23a, 0xd84a3e, 0x3c7fd8][k % 3]); p.sphere(0.016, x, 0.12, z, 0xe8b894); }
  // tour et toboggans en spirale, aux couleurs vives, jusqu'au bassin
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.02, 0.62, 0.02, -0.55 + dx * 0.08, 0.012, -0.55 + dz * 0.08, 0xd8d6d0);
  p.box(0.22, 0.03, 0.22, -0.55, 0.62, -0.55, 0xf2c23a); p.cone(0.16, 0.12, 4, -0.55, 0.65, -0.55, 0xd84a3e, false, Math.PI / 4);
  for (const [col, off, r] of [[0xd84a3e, 0, 0.22], [0x3c7fd8, Math.PI, 0.3]] as [number, number, number][]) {
    for (let k = 0; k < 22; k++) {
      const t = k / 22, a = off + t * Math.PI * 3, y = 0.6 * (1 - t) + 0.04, x = -0.55 + Math.cos(a) * r, z = -0.55 + Math.sin(a) * r + t * 0.75;
      p.add(new THREE.BoxGeometry(0.07, 0.035, 0.09), x, y, z, col, -a);
      if (k % 4 === 0) p.box(0.012, y, 0.012, x, 0.012, z, 0xd8d6d0);
    }
  }
  // baigneurs, bouées, transats, parasols, palmiers
  for (const [x, z, c] of [[-0.5, 0.3, 0xf2c23a], [-0.2, 0.5, 0xd84a3e], [-0.6, 0.55, 0x4fa860], [0.2, -0.0, 0xf28a3c], [0.8, -0.5, 0xb45ad8]] as [number, number, number][]) {
    p.add(new THREE.TorusGeometry(0.028, 0.01, 4, 10).rotateX(Math.PI / 2), x, 0.035, z, c); p.sphere(0.016, x, 0.05, z, 0xe8b894);
  }
  for (let k = 0; k < 5; k++) { const x = 0.2 + k * 0.15; p.add(new THREE.BoxGeometry(0.06, 0.012, 0.14), x, 0.05, 0.75, [0xd84a3e, 0x3c7fd8, 0xf2c23a][k % 3], 0, false, 0, -0.25); }
  for (const x of [0.3, 0.6]) { p.cyl(0.005, 0.005, 0.26, 4, x, 0.012, 0.6, C.metal); p.cone(0.11, 0.05, 8, x, 0.26, 0.6, x < 0.5 ? 0xf2785a : 0x8cc4e8); }
  for (const [x, z] of [[0.85, 0.85], [-0.88, 0.85], [0.85, 0.2]]) { p.cyl(0.015, 0.025, 0.4, 5, x, 0.012, z, 0x9a7452); for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.2, 0.01, 0.05).translate(0.1, 0, 0), x, 0.41, z, 0x5fa84a, (k / 5) * Math.PI * 2, false, -0.3); }
  // bassin à vagues : rouleaux d'écume au fond, crocodile gonflable ; tour du maître-nageur et son parasol rouge
  for (let k = 0; k < 3; k++) p.box(0.8, 0.008, 0.02, -0.35, 0.034, 0.15 + k * 0.05, k % 2 ? 0xe8f6fa : 0xf4fbfd);
  p.add(new THREE.IcosahedronGeometry(1, 1).scale(0.03, 0.02, 0.12), -0.36, 0.04, 0.4, 0x6ac85a); p.add(new THREE.IcosahedronGeometry(1, 0).scale(0.022, 0.016, 0.04), -0.36, 0.05, 0.52, 0x6ac85a);
  for (const s of [-1, 1]) p.sphere(0.008, -0.36 + s * 0.012, 0.066, 0.54, C.white);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.01, 0.24, 0.01, 0.18 + dx * 0.04, 0.012, 0.35 + dz * 0.04, C.white);
  p.box(0.11, 0.012, 0.11, 0.18, 0.25, 0.35, 0xd84a3e); seated(p, 0.18, 0.262, 0.35, -Math.PI / 2, 0xd84a3e, 0x8a5a3a);
  p.cyl(0.004, 0.004, 0.2, 4, 0.21, 0.262, 0.33, C.metal); p.cone(0.08, 0.04, 8, 0.21, 0.46, 0.33, 0xd84a3e);
  for (let y = 0.06; y < 0.24; y += 0.05) p.box(0.006, 0.006, 0.08, 0.23, y, 0.35, C.white);
  // le snack et son store ; les douches ; l'arche d'entrée et ses tourniquets
  p.box(0.18, 0.14, 0.12, 0.78, 0.012, 0.42, 0xf2c23a); p.box(0.16, 0.05, 0.006, 0.78, 0.07, 0.357, 0xffe8b0, 0, true);
  for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.036, 0.008, 0.08), 0.708 + k * 0.036, 0.15, 0.34, k % 2 ? C.white : 0x3c7fd8, 0, false, 0, -0.4);
  p.box(0.2, 0.02, 0.14, 0.78, 0.152, 0.42, 0x3c7fd8);
  for (const x of [0.0, 0.08]) { p.cyl(0.005, 0.005, 0.24, 4, x, 0.012, 0.86, C.metal); p.box(0.03, 0.006, 0.012, x, 0.25, 0.84, C.metal); p.cyl(0.025, 0.025, 0.004, 8, x, 0.012, 0.84, 0x8a8f96); }
  for (const s of [-1, 1]) p.box(0.05, 0.36, 0.05, -0.4 + s * 0.2, 0.012, 0.9, 0x3c7fd8);
  p.box(0.48, 0.07, 0.06, -0.4, 0.37, 0.9, C.white); for (let k = 0; k < 5; k++) p.box(0.05, 0.035, 0.006, -0.52 + k * 0.06, 0.388, 0.932, [0x3c7fd8, 0x4fc8e8, 0x3c7fd8, 0x4fc8e8, 0x3c7fd8][k], 0, true);
  for (const x of [-0.48, -0.32]) { p.box(0.03, 0.08, 0.06, x, 0.012, 0.9, 0x8a8f96); p.box(0.05, 0.006, 0.006, x + 0.03, 0.07, 0.9, C.metal); }
  // les baigneurs en maillot sur les plages : au snack, aux douches, vers l'entrée ; un enfant qui court
  for (const [x, z, c, r] of [[0.72, 0.31, 0xf28aa8, 2.6], [0.86, 0.3, 0x3c7fd8, -2.8], [-0.18, 0.02, 0xf2c23a, 0.3], [0.04, 0.78, 0x4fa860, 2.8], [-0.4, 0.8, 0xd84a3e, Math.PI]] as number[][]) figure(p, x, z, c, r, false, 0x4a3426);
  figure(p, 0.42, 0.45, 0xb45ad8, 2.2, false, 0xc8a070, 'run');
}

/** Pied de la tour des toboggans du grand parc aquatique : les deux spirales s'enroulent autour */
const SLIDE_HUB: [number, number] = [-0.75, -1.0];

/**
 * Les toboggans du grand parc aquatique, du départ en haut à l'arrivée dans le bassin de réception (repère du bâtiment) :
 * le kamikaze, tout droit depuis sa tour (genre 0, on y descend à plat dos), la spirale aux bouées (1) et la grande spirale
 * aux radeaux (2), enroulées en sens contraire autour de la tour
 */
export function slidePaths(): { pts: THREE.Vector3[]; kind: number }[] {
  const [hx, hz] = SLIDE_HUB, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const helix = (r: number, a0: number, a1: number) => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = a0 + (a1 - a0) * t; out.push(V(hx + Math.cos(a) * r, 0.9 - 0.78 * t, hz + Math.sin(a) * r)); }
    return out;
  };
  const run = (x: number) => [V(x, 0.1, -0.85), V(x, 0.076, -0.62), V(x, 0.07, -0.42)];
  return [
    { kind: 0, pts: [V(-1.38, 0.92, -0.87), V(-1.38, 0.88, -0.83), V(-1.38, 0.62, -0.72), V(-1.38, 0.32, -0.6), V(-1.38, 0.14, -0.5), V(-1.38, 0.08, -0.41), V(-1.38, 0.07, -0.3)] },
    { kind: 1, pts: [...helix(0.27, 2 * Math.PI, -Math.PI), ...run(hx - 0.27)] },
    { kind: 2, pts: [...helix(0.4, Math.PI, 4 * Math.PI), ...run(hx + 0.4)] },
  ];
}

/** Gouttière d'un toboggan le long d'une ligne brisée : fond, bords et leur liseré blanc */
function slideRun(p: Parts, pts: THREE.Vector3[], w: number, color: number) {
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1], d = b.clone().sub(a), len = d.length(), yaw = Math.atan2(d.x, d.z), pitch = Math.asin(d.y / len);
    const put = (g: THREE.BufferGeometry, c: number) => p.add(g.rotateX(-pitch).rotateY(yaw), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, c);
    put(new THREE.BoxGeometry(w, 0.01, len + 0.012), color);
    for (const s of [-1, 1]) {
      put(new THREE.BoxGeometry(0.01, 0.035, len + 0.012).translate((s * w) / 2, 0.015, 0), color);
      put(new THREE.BoxGeometry(0.014, 0.006, len + 0.012).translate((s * w) / 2, 0.034, 0), C.white);
    }
  }
}

/** Palmier : stipe penché, cinq palmes ; dessiné en (x, z), haut de h */
function palmTree(p: Parts, x: number, z: number, h: number, y0 = 0.012) {
  p.add(new THREE.CylinderGeometry(0.015, 0.025, h, 5).translate(0, h / 2, 0), x, y0, z, 0x9a7452, 0, false, 0.08);
  const tx = x - h * 0.08;
  for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.2, 0.01, 0.05).translate(0.1, 0, 0), tx, y0 + h, z, 0x5fa84a, (k / 5) * Math.PI * 2 + x, false, -0.3);
  p.sphere(0.025, tx, y0 + h - 0.02, z, 0x7a5a32);
}

/**
 * Grand parc aquatique (3 × 3) : la tour aux toboggans — deux spirales enroulées en sens contraire autour d'elle, la spirale
 * aux bouées et la grande spirale aux radeaux, et le kamikaze qui plonge de sa propre tour reliée par une passerelle — où
 * descendent les baigneurs (animés à part), jusqu'au bassin de réception ; la piscine à vagues, sa machine, son écume qui
 * va et vient, ses nageurs, sa plage, ses transats et le maître-nageur ; la rivière à bouées qui fait le tour d'une île
 * de jeux d'eau (château aux mini-toboggans, grand seau qui bascule, champignon fontaine, palmiers) et ses deux
 * passerelles ; la vague de surf et son surfeur ; l'entrée en arc et ses tourniquets, les cabines, les douches, la paillote
 * et ses tables, palmiers, lampadaires, et la foule en maillot
 */
function waterparkBig(p: Parts) {
  sink(0.012);
  const y0 = 0.012, rim = 0xf4f2ee, sun = [0xd84a3e, 0xf2c23a, 0x4a5ad8, 0x4fa860, 0xb45ad8, 0xf28a3c];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  p.box(2.92, 0.012, 2.92, 0, 0, 0, 0xe8e0d0);
  /** Bassin rectangulaire : l'eau, quatre margelles, des spots sous l'eau qui s'allument le soir */
  const pool = (x: number, z: number, w: number, d: number, water: number) => {
    p.water(rectWater(w, d), x, y0 + 0.028, z, water);
    for (const s of [-1, 1]) { p.box(w + 0.06, 0.042, 0.03, x, y0, z + s * (d / 2 + 0.015), rim); p.box(0.03, 0.042, d, x + s * (w / 2 + 0.015), y0, z, rim); }
    for (let k = 0; k < Math.floor(w / 0.3); k++) p.box(0.03, 0.01, 0.004, x - w / 2 + 0.15 + k * 0.3, y0 + 0.029, z - d / 2 + 0.002, 0x9ae8ff, 0, true);
  };

  // ---- la tour des toboggans, la tour du kamikaze et leur passerelle
  const [hx, hz] = SLIDE_HUB, levels = [y0, 0.24, 0.47, 0.7, 0.88];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.022, 1.12, 0.022, hx + sx * 0.11, y0, hz + sz * 0.11, rim);
  for (let i = 1; i < levels.length; i++) p.box(i === levels.length - 1 ? 0.3 : 0.25, 0.02, i === levels.length - 1 ? 0.3 : 0.25, hx, levels[i], hz, 0xf2c23a);
  for (let i = 0; i + 1 < levels.length; i++) {
    const rise = levels[i + 1] - levels[i], ang = Math.atan2(rise, 0.2), s = i % 2 ? 1 : -1;
    p.add(new THREE.BoxGeometry(0.07, 0.012, Math.hypot(rise, 0.2)).rotateX(s * ang), hx + s * 0.05, (levels[i] + levels[i + 1]) / 2 + 0.01, hz, 0xd8d6d0);
  }
  for (const [dx, dz, w, d] of [[0, -0.15, 0.3, 0.006], [0, 0.15, 0.3, 0.006], [-0.15, 0, 0.006, 0.3], [0.15, 0, 0.006, 0.3]]) p.box(w, 0.05, d, hx + dx, 0.9, hz + dz, rim);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.014, 0.22, 0.014, hx + sx * 0.13, 0.9, hz + sz * 0.13, rim);
  p.cone(0.25, 0.16, 4, hx, 1.12, hz, 0xd84a3e, false, Math.PI / 4);
  p.cyl(0.004, 0.004, 0.14, 3, hx, 1.28, hz, C.metal); p.box(0.07, 0.04, 0.004, hx + 0.035, 1.37, hz, 0xf2c23a);
  p.box(0.16, 0.02, 0.12, hx + 0.21, 0.88, hz, 0xf2c23a);
  const kx = -1.38, kz = -0.95;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.018, 1.05, 0.018, kx + sx * 0.06, y0, kz + sz * 0.06, rim);
  p.box(0.16, 0.02, 0.16, kx, 0.88, kz, 0xf2c23a); p.cone(0.13, 0.1, 4, kx, 1.06, kz, 0xf2c23a, false, Math.PI / 4);
  for (let y = 0.2; y < 0.88; y += 0.17) p.box(0.13, 0.008, 0.13, kx, y, kz, 0xd8d6d0);
  p.box(0.45, 0.02, 0.09, (kx + hx) / 2 - 0.02, 0.88, -0.98, 0xf2c23a);
  // garde-corps de la passerelle, ouvert là où part la grande spirale
  p.box(0.45, 0.04, 0.006, (kx + hx) / 2 - 0.02, 0.9, -0.935, rim);
  for (const [x0, x1] of [[-1.31, -1.24], [-1.08, -0.86]]) p.box(x1 - x0, 0.04, 0.006, (x0 + x1) / 2, 0.9, -1.025, rim);
  // les toboggans, leurs poteaux, et sous les spirales les bras tendus depuis la tour (là où ils ne croisent pas l'autre)
  const slides = slidePaths(), widths = [0.08, 0.085, 0.13], colors = [0xf2c23a, 0xd84a3e, 0x4a5ad8];
  slides.forEach((s, i) => slideRun(p, s.pts, widths[i], colors[i]));
  const near = (x: number, y: number, z: number, self: number) => slides.some((s, i) => i !== self && s.pts.some((q) => Math.hypot(q.x - x, q.z - z) < 0.09 && Math.abs(q.y - y) < 0.08));
  slides.forEach((s, i) => s.pts.forEach((q, k) => {
    const onHelix = i > 0 && k <= 40;
    if (!onHelix) { if (q.y > 0.09 && k % 2 === 0) p.box(0.016, q.y - y0 - 0.012, 0.016, q.x, y0, q.z, 0xd8d6d0); return; }
    if (k % 4 !== 2) return;
    const dx = q.x - hx, dz = q.z - hz, r = Math.hypot(dx, dz), y = q.y - 0.03;
    for (let t = 0.4; t < 1; t += 0.12) if (near(hx + (dx * t), y, hz + (dz * t), i)) return;
    p.add(new THREE.BoxGeometry(0.014, 0.014, r - 0.11).translate(0, 0, (r - 0.11) / 2 + 0.11), hx, y, hz, 0xd8d6d0, Math.atan2(dx, dz));
  }));
  // le bassin de réception, ses lignes d'eau, des baigneurs qui remontent
  pool(-0.82, -0.35, 1.22, 0.46, 0x3aa8d8);
  for (const x of [-1.2, -0.88, -0.55]) for (let k = 0; k < 7; k++) p.sphere(0.01, x, y0 + 0.03, -0.55 + k * 0.065, k % 2 ? C.white : 0xd84a3e);
  for (const [x, z, c] of [[-1.05, -0.2, 0xf2c23a], [-0.7, -0.22, 0xd84a3e], [-0.4, -0.25, 0x4fa860]] as number[][]) { p.add(new THREE.TorusGeometry(0.028, 0.01, 4, 10).rotateX(Math.PI / 2), x, y0 + 0.032, z, c); p.sphere(0.016, x, y0 + 0.05, z, 0xe8b894); }

  // ---- la piscine à vagues : sa machine, l'eau du plus profond au plus clair, l'écume et les nageurs qui vont et viennent, la plage
  const wx = -0.775;
  p.box(1.31, 0.17, 0.13, wx, y0, 0.005, rim);
  for (let k = 0; k < 6; k++) p.box(0.14, 0.05, 0.006, wx - 0.5 + k * 0.2, y0 + 0.02, 0.072, 0x3a4250);
  for (let k = 0; k < 13; k++) p.box(0.1, 0.03 + (k % 2) * 0.025, 0.006, wx - 0.6 + k * 0.1, y0 + 0.09, 0.072, k % 2 ? 0x3c7fd8 : 0x7ad8ee);
  p.box(1.33, 0.02, 0.15, wx, y0 + 0.17, 0.005, 0xf2c23a);
  p.water(rectWater(1.25, 1.02), wx, y0 + 0.028, 0.59, 0x3eaad4);
  for (const s of [-1, 1]) p.box(0.03, 0.042, 1.04, wx + s * 0.64, y0, 0.59, rim);
  p.box(1.31, 0.03, 0.36, wx, y0, 1.28, 0xead8b0);
  for (let k = 0; k < 4; k++) p.box(0.03, 0.01, 0.004, wx - 0.45 + k * 0.3, y0 + 0.029, 0.074, 0x9ae8ff, 0, true);
  const W = swing([wx, -4, 0.6], [1, 0, 0], 0.012, 0.22), wy = 4 + y0 + 0.031;
  for (const z of [-0.3, -0.05, 0.2]) { W.box(1.2, 0.005, 0.03, 0, wy, z, 0xf4fbfd); W.box(1.1, 0.004, 0.02, 0.03, wy, z + 0.04, 0xe8f6fa); }
  [[-0.42, -0.2], [-0.15, 0.02], [0.3, -0.25], [0.48, 0.15], [-0.28, 0.33], [0.1, 0.28], [-0.5, 0.12]].forEach(([x, z], k) => {
    W.add(new THREE.TorusGeometry(0.028, 0.01, 4, 10).rotateX(Math.PI / 2), x, wy + 0.002, z, sun[k % sun.length]); W.sphere(0.016, x, wy + 0.02, z, 0xe8b894);
  });
  W.add(new THREE.IcosahedronGeometry(1, 1).scale(0.03, 0.02, 0.12), -0.05, wy + 0.01, -0.15, 0x6ac85a); W.sphere(0.022, 0.25, wy + 0.016, 0.38, 0xf2c23a, 1);
  // le maître-nageur sur sa chaise haute, les transats, les parasols, des baigneurs au soleil
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.01, 0.24, 0.01, -0.2 + dx * 0.04, y0, 1.22 + dz * 0.04, C.white);
  p.box(0.11, 0.012, 0.11, -0.2, 0.25, 1.22, 0xd84a3e); seated(p, -0.2, 0.262, 1.22, Math.PI, 0xd84a3e, 0x8a5a3a);
  p.cyl(0.004, 0.004, 0.2, 4, -0.17, 0.262, 1.2, C.metal); p.cone(0.08, 0.04, 8, -0.17, 0.46, 1.2, 0xd84a3e);
  for (let k = 0; k < 7; k++) { const x = -1.36 + k * 0.15; p.add(new THREE.BoxGeometry(0.06, 0.012, 0.14), x, y0 + 0.05, 1.37, sun[k % sun.length], 0, false, 0, -0.25); if (k % 3 === 1) seated(p, x, y0 + 0.05, 1.36, Math.PI, sun[(k + 2) % sun.length]); }
  for (const [x, c] of [[-1.2, 0xf2785a], [-0.9, 0x8cc4e8], [-0.6, 0xf2c23a]] as number[][]) { p.cyl(0.005, 0.005, 0.26, 4, x, y0, 1.25, C.metal); p.cone(0.11, 0.05, 8, x, 0.27, 1.25, c); }

  // ---- la rivière à bouées autour de l'île, ses bouées qui tournent, ses passerelles
  const rx = 0.75, rz = -0.2;
  p.water(ringWater(0.5, 0.66, 48), rx, y0 + 0.026, rz, 0x3eaad4);
  for (const r of [0.5, 0.66]) p.add(new THREE.TorusGeometry(r, 0.022, 4, 48).rotateX(Math.PI / 2), rx, y0 + 0.02, rz, rim);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; p.box(0.03, 0.01, 0.004, rx + Math.cos(a) * 0.69, y0 + 0.02, rz + Math.sin(a) * 0.69, 0x9ae8ff, -a + Math.PI / 2, true); }
  const R = turning([rx, y0 + 0.03, rz], [0, 1, 0], 0.02);
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2, x = Math.cos(a) * 0.58, z = Math.sin(a) * 0.58;
    R.add(new THREE.TorusGeometry(0.036, 0.014, 4, 12).rotateX(Math.PI / 2), x, 0.006, z, sun[k % sun.length]);
    if (k % 4 === 3) continue;
    R.box(0.03, 0.03, 0.03, x, 0.008, z, sun[(k + 3) % sun.length], -a); R.sphere(0.016, x, 0.05, z, 0xe8b894);
  }
  /** Passerelle en dos d'âne au-dessus de la rivière, dans l'axe z : marches de part et d'autre, tablier, garde-corps */
  const footbridge = (z: number) => {
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.box(0.14, 0.04 + k * 0.045, 0.04, rx, y0, z + s * (0.17 - k * 0.04), C.white);
    p.box(0.14, 0.022, 0.2, rx, 0.15, z, 0xb08968);
    for (const sx of [-1, 1]) { p.box(0.008, 0.06, 0.2, rx + sx * 0.07, 0.172, z, C.white); for (const dz of [-0.09, 0.09]) p.box(0.012, 0.15, 0.012, rx + sx * 0.07, y0 + 0.02, z + dz, C.white); }
  };
  footbridge(rz + 0.58); footbridge(rz - 0.58);
  // l'île : pelouse, aire de jeux d'eau ; le château aux deux mini-toboggans et son grand seau qui bascule ; le champignon fontaine
  p.cyl(0.47, 0.47, 0.02, 40, rx, y0, rz, 0x8fcf7e);
  waterPool(p, rx, y0 + 0.024, rz, 0.2, 24, true, 0, 0x62c4e2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.018, 0.62, 0.018, rx + sx * 0.12, y0, rz + sz * 0.12, 0xf2c23a);
  p.box(0.28, 0.02, 0.28, rx, 0.22, rz, 0x4fa860); p.box(0.28, 0.02, 0.28, rx, 0.42, rz, 0xd84a3e); p.box(0.28, 0.02, 0.28, rx, 0.62, rz, 0x4fa860);
  for (const y of [0.24, 0.44, 0.64]) for (const s of [-1, 1]) p.box(0.28, 0.04, 0.006, rx, y, rz + s * 0.14, 0xf4f2ee);
  for (const s of [-1, 1]) p.box(0.02, 0.24, 0.02, rx + s * 0.09, 0.64, rz, 0xd84a3e);
  p.box(0.22, 0.025, 0.025, rx, 0.86, rz, 0xd84a3e);
  p.cyl(0.006, 0.006, 0.08, 4, rx, 0.78, rz, C.metal);
  const B = swing([rx, 0.8, rz], [1, 0, 0], 0.55, 0.12);
  B.cyl(0.075, 0.055, 0.1, 10, 0, -0.1, 0, 0xf2c23a); B.cyl(0.077, 0.077, 0.012, 10, 0, -0.005, 0, 0xd84a3e); B.water(discWater(0.068, 10), 0, -0.008, 0, 0x48b4d8);
  for (const s of [-1, 1]) B.box(0.006, 0.03, 0.006, s * 0.075, -0.02, 0, C.metal);
  slideRun(p, [V(rx + 0.14, 0.245, rz), V(rx + 0.2, 0.22, rz), V(rx + 0.36, 0.08, rz + 0.02), V(rx + 0.42, 0.045, rz + 0.03)], 0.06, 0x4fa860);
  slideRun(p, [V(rx - 0.13, 0.445, rz - 0.03), V(rx - 0.2, 0.39, rz - 0.07), V(rx - 0.28, 0.24, rz - 0.04), V(rx - 0.33, 0.12, rz + 0.04), V(rx - 0.35, 0.05, rz + 0.12)], 0.06, 0xf28a3c);
  for (let k = 0; k < 4; k++) p.box(0.06, 0.006, 0.012, rx, 0.04 + k * 0.045, rz + 0.155, 0xd8d6d0);
  const mx = rx - 0.25, mz = rz - 0.27;
  p.cyl(0.02, 0.03, 0.16, 8, mx, y0 + 0.02, mz, rim);
  p.add(new THREE.SphereGeometry(0.11, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), mx, 0.19, mz, 0xf28aa8);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.sphere(0.014, mx + Math.cos(a) * 0.065, 0.225, mz + Math.sin(a) * 0.065, C.white); }
  p.add(new THREE.CylinderGeometry(0.105, 0.12, 0.16, 16, 1, true), mx, y0 + 0.1, mz, 0x9ad8f0);
  palmTree(p, rx + 0.28, rz - 0.3, 0.38, y0 + 0.02); palmTree(p, rx - 0.3, rz + 0.25, 0.42, y0 + 0.02); palmTree(p, rx + 0.3, rz + 0.27, 0.34, y0 + 0.02);
  figure(p, rx + 0.42, rz + 0.12, 0xf2c23a, 0.4, false, 0xc8a070, 'run', 0.02);
  figure(p, rx - 0.12, rz + 0.3, 0xd84a3e, 2.4, false, 0x4a3426, 'cheer', 0.02);
  figure(p, rx + 0.06, rz - 0.2, 0x3a6ab8, 1.2, false, 0x2a2420, 'cheer', 0.02);
  figure(p, rx - 0.05, rz - 0.36, 0xb45ad8, -0.6, false, 0x8a5a3a, 'idle', 0.02);

  // ---- la vague de surf : sa rampe d'eau qui file, l'écume en haut, le surfeur qui taille sa courbe, les curieux
  const sx = 0.85, sz = -1.2;
  p.box(0.66, 0.17, 0.04, sx, y0, -1.4, rim);
  for (const s of [-1, 1]) p.box(0.04, 0.17, 0.4, sx + s * 0.31, y0, sz, rim);
  p.box(0.66, 0.045, 0.03, sx, y0, -0.995, rim);
  for (const [w, x, z, d] of [[0.68, sx, -1.4, 0.05], [0.05, sx - 0.31, sz, 0.42], [0.05, sx + 0.31, sz, 0.42]]) p.box(w, 0.015, d, x, y0 + 0.17, z, 0x3a4a9a);
  p.water(fallWater(new THREE.PlaneGeometry(0.58, 0.4).rotateX(-Math.PI / 2 + 0.3), 0.06, -0.06), sx, y0 + 0.09, sz, 0x62c4e2);
  p.add(new THREE.CylinderGeometry(0.022, 0.022, 0.58, 8).rotateZ(Math.PI / 2), sx, y0 + 0.15, -1.37, 0xf4fbfd);
  for (let k = 0; k < 5; k++) { const zz = sz + 0.06 - (k % 3) * 0.05; p.box(0.1, 0.004, 0.012, sx - 0.24 + k * 0.12, y0 + 0.089 - (zz - sz) * 0.31, zz, 0xf4fbfd, 0.2 * (k - 2)); }
  const S = sway([sx + 0.04, y0 + 0.088, sz + 0.02], [0, 1, 0], 0.5, 0.35);
  S.box(0.04, 0.008, 0.12, 0, 0, 0, 0xf2c23a, 0.3); figure(S, 0, 0, 0x3a6ab8, 0.3 + Math.PI / 2, false, 0xc8a070);
  p.box(0.32, 0.07, 0.01, sx, y0 + 0.185, -1.4, 0x2a2a3a); for (let k = 0; k < 4; k++) p.box(0.05, 0.035, 0.004, sx - 0.105 + k * 0.07, y0 + 0.203, -1.394, 0x9ae8ff, 0, true);
  for (const [x, c] of [[0.6, 0xd84a3e], [0.75, 0x4fa860], [1.08, 0xf2c23a]] as number[][]) figure(p, x, -0.95, c, Math.PI, false, 0x4a3426, x > 1 ? 'cheer' : 'idle');

  // ---- l'allée et l'entrée : arc et vagues lumineuses, guichet, tourniquets ; les cabines, les douches ; la paillote
  p.box(0.24, 0.004, 0.94, rx, y0, 0.96, 0xd8cfc0);
  for (const s of [-1, 1]) { p.box(0.07, 0.5, 0.07, rx + s * 0.27, y0, 1.4, rim); p.sphere(0.045, rx + s * 0.27, 0.55, 1.4, 0x3c7fd8); }
  p.add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), rx, 0.47, 1.4, 0x3c7fd8);
  for (let k = 0; k <= 10; k++) { const a = Math.PI * (k / 10); p.box(0.03, 0.03, 0.006, rx - Math.cos(a) * 0.25, 0.47 + Math.sin(a) * 0.25, 1.433, k % 2 ? 0x9ae8ff : C.white, 0, true); }
  for (let k = 0; k < 5; k++) p.box(0.05, 0.04, 0.006, rx - 0.12 + k * 0.06, 0.6, 1.432, [0x9ae8ff, 0xffe2a0][k % 2], 0, true);
  for (const x of [rx - 0.12, rx + 0.12]) { p.box(0.03, 0.08, 0.06, x, y0, 1.3, 0x8a8f96); p.box(0.05, 0.006, 0.006, x + 0.03, 0.07, 1.3, C.metal); }
  p.box(0.16, 0.16, 0.12, rx + 0.42, y0, 1.32, rim); p.box(0.18, 0.025, 0.14, rx + 0.42, 0.17, 1.32, 0xd84a3e); p.box(0.1, 0.06, 0.006, rx + 0.42, 0.09, 1.252, 0xffe8b0, 0, true);
  p.box(0.3, 0.16, 0.24, 0.3, y0, 0.75, rim); p.box(0.32, 0.02, 0.26, 0.3, 0.17, 0.75, 0xd8d6d0);
  for (let k = 0; k < 4; k++) p.box(0.05, 0.12, 0.006, 0.19 + k * 0.074, y0, 0.872, sun[k]);
  for (let k = 0; k < 2; k++) p.add(new THREE.BoxGeometry(0.11, 0.008, 0.08), 0.24 + k * 0.12, 0.195, 0.72, 0x2c3e5a, 0, false, 0, 0.3);
  for (const x of [0.1, 0.18]) { p.cyl(0.005, 0.005, 0.24, 4, x, y0, 1.1, C.metal); p.box(0.03, 0.006, 0.012, x, 0.25, 1.08, C.metal); p.cyl(0.025, 0.025, 0.004, 8, x, y0, 1.08, 0x8a8f96); }
  figure(p, 0.1, 1.08, 0xf28aa8, 0.2, false, 0x4a3426);
  p.box(0.32, 0.15, 0.2, 1.18, y0, 0.72, 0xb08968); p.box(0.28, 0.05, 0.006, 1.18, 0.09, 0.823, 0xffe8b0, 0, true);
  p.box(0.34, 0.03, 0.06, 1.18, 0.07, 0.85, 0x8a6448);
  p.pyramid(0.46, 0.16, 0.34, 1.18, 0.162, 0.72, 0xd8b86a);
  for (const [x, z, c] of [[0.98, 1.04, 0xd84a3e], [1.22, 1.1, 0x3c7fd8], [1.38, 0.96, 0xf2c23a]] as number[][]) {
    p.cyl(0.05, 0.05, 0.008, 10, x, 0.07, z, C.white); p.cyl(0.006, 0.006, 0.07, 4, x, y0, z, C.metal);
    p.cyl(0.004, 0.004, 0.26, 4, x, 0.078, z, C.metal); p.cone(0.1, 0.05, 8, x, 0.3, z, c);
    seated(p, x - 0.06, y0 + 0.03, z, Math.PI / 2, sun[Math.round(x * 10) % sun.length]); seated(p, x + 0.06, y0 + 0.03, z, -Math.PI / 2, sun[Math.round(z * 10) % sun.length], 0x8a5a3a);
  }
  for (const [x, z] of [[0.62, 0.62], [0.88, 1.18]]) lampPost(p, x, z, 0.3);
  palmTree(p, 1.4, 0.45, 0.42); palmTree(p, 0.03, 1.42, 0.4); palmTree(p, 1.42, 1.42, 0.36); palmTree(p, -0.05, -1.25, 0.44); palmTree(p, 1.4, -0.75, 0.38);
  for (const [x, z, c, r, pose] of [[0.68, 1.22, 0xf2c23a, Math.PI, 'idle'], [0.82, 1.18, 0x3a6ab8, Math.PI, 'idle'], [0.72, 0.62, 0xd84a3e, Math.PI, 'idle'], [0.84, 0.9, 0x4fa860, 0.3, 'idle'], [1.12, 0.88, 0xf28aa8, 0.2, 'cheer'], [-0.08, -0.3, 0xb45ad8, -Math.PI / 2, 'cheer'], [0.42, 1.2, 0xf2c23a, 2.6, 'run']] as [number, number, number, number, Pose][]) figure(p, x, z, c, r, false, 0x4a3426, pose);
  figure(p, hx + 0.05, hz - 0.02, 0xf28a3c, 0.4, false, 0x4a3426, 'idle', 0.25); figure(p, hx - 0.05, hz + 0.03, 0x4fa860, 2.2, false, 0x2a2420, 'idle', 0.48); figure(p, hx + 0.06, hz + 0.05, 0xd84a3e, -1.2, false, 0xc8a070, 'cheer', 0.9);
}

/**
 * Parc d'attractions (2 × 2) : fête foraine de l'âge industriel (carrousel qui tourne sous son chapiteau rayé, grande roue,
 * baraques à frites et à confiseries, guirlandes) ; parc d'attractions ensuite (grande roue qui tourne et ses nacelles,
 * montagnes russes et leur train, tour de chute, carrousel, porte d'entrée et ballons)
 */
function funfair(p: Parts, age: number) {
  sink(0.012);
  const wheel = (wp: Parts, r: number, n: number, ox: number, oy: number, oz: number) => {
    wp.add(new THREE.TorusGeometry(r, 0.012, 4, 24), ox, oy, oz, 0xf4f2ee);
    wp.add(new THREE.TorusGeometry(r * 0.3, 0.01, 4, 12), ox, oy, oz, 0xf4f2ee);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      wp.add(new THREE.BoxGeometry(0.008, r, 0.008).translate(0, r / 2, 0), ox, oy, oz, 0xd8d6d0, 0, false, a);
      wp.box(0.05, 0.05, 0.05, ox - Math.sin(a) * r, oy + Math.cos(a) * r - 0.025, oz, [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860][k % 4]);
    }
  };
  // grande roue : pieds en A, et la roue (qui tourne à l'époque moderne)
  const wx = -0.5, wz = -0.55, wy = 0.6, wr = 0.42;
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) p.add(new THREE.BoxGeometry(0.02, 0.66, 0.02).translate(0, 0.33, 0), wx + sx * 0.15, 0.012, wz + sz * 0.06, 0xd8d6d0, 0, false, sx * 0.24);
  if (age >= 4) wheel(spinner([wx, wy, wz], [0, 0, 1], 0.25), wr, 10, 0, 0, 0);
  else wheel(p, wr, 10, wx, wy, wz);
  // carrousel : plateau, chevaux de bois, chapiteau rayé (il tourne à la fête foraine)
  const cx = 0.45, cz = 0.4;
  const car = age < 4 ? spinner([cx, 0.012, cz], [0, 1, 0], 0.8) : p;
  const ox = age < 4 ? 0 : cx, oz = age < 4 ? 0 : cz;
  car.cyl(0.3, 0.3, 0.03, 16, ox, 0, oz, 0xe8c66a);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, x = ox + Math.cos(a) * 0.22, z = oz + Math.sin(a) * 0.22; car.cyl(0.004, 0.004, 0.24, 4, x, 0.03, z, C.gold); car.box(0.03, 0.05, 0.08, x, 0.08, z, [C.white, 0x8a5a3a, 0xd84a3e, 0x3c7fd8][k % 4], -a); }
  for (let k = 0; k < 12; k++) car.add(new THREE.ConeGeometry(0.34, 0.14, 12, 1, true, (k / 12) * Math.PI * 2, Math.PI / 6), ox, 0.34, oz, k % 2 ? 0xd84a3e : C.white);
  car.cyl(0.03, 0.03, 0.3, 6, ox, 0.03, oz, C.gold);
  // baraques : frites, confiserie, chamboule-tout, sous leurs auvents rayés ; guirlandes de lampions
  for (const [x, z, c] of [[0.6, -0.4, 0xd84a3e], [0.3, -0.75, 0x3c7fd8], [-0.15, 0.75, 0x4fa860]] as [number, number, number][]) {
    p.box(0.26, 0.18, 0.16, x, 0.012, z, C.cream);
    for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.055, 0.01, 0.12), x - 0.11 + k * 0.055, 0.2, z + 0.06, k % 2 ? C.white : c, 0, false, 0, 0.35);
    p.box(0.2, 0.06, 0.012, x, 0.1, z + 0.081, 0xffe2a0, 0, true);
  }
  for (let k = 0; k < 10; k++) { const t = k / 9, x = -0.9 + t * 1.8, y = 0.42 - Math.sin(t * Math.PI) * 0.06; p.box(0.012, 0.012, 0.012, x, y, 0.95, [0xffe2a0, 0xff9a6a, 0x9ae8ff][k % 3], 0, true); }
  for (const x of [-0.9, 0.9]) p.cyl(0.008, 0.008, 0.44, 4, x, 0.012, 0.95, 0x3c4a44);
  if (age >= 4) {
    // montagnes russes : la voie sur ses pylônes, une boucle, le train ; tour de chute ; porte d'entrée et ballons
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 40; k++) { const t = (k / 40) * Math.PI * 2; pts.push(new THREE.Vector3(-0.05 + Math.cos(t) * 0.75, 0.15 + 0.32 * Math.max(0, Math.sin(t * 2 + 0.6)) + 0.15 * Math.sin(t * 3), 0.25 + Math.sin(t) * 0.55)); }
    for (let k = 0; k < 40; k++) {
      const a = pts[k], b = pts[k + 1], d = b.clone().sub(a), len = d.length();
      const g = new THREE.BoxGeometry(0.05, 0.012, len).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
      p.add(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 0xd84a3e);
      if (k % 3 === 0) p.box(0.012, a.y, 0.012, a.x, 0.012, a.z, 0xd8d6d0);
    }
    for (let k = 0; k < 3; k++) { const a = pts[6 + k * 2]; p.box(0.06, 0.04, 0.08, a.x, a.y + 0.012, a.z, [0xf2c23a, 0x3c7fd8, 0x4fa860][k]); }
    p.box(0.04, 1.0, 0.04, 0.85, 0.012, -0.8, 0xd8d6d0); p.cyl(0.08, 0.08, 0.05, 10, 0.85, 0.6, -0.8, 0xf2c23a); p.box(0.03, 0.03, 0.03, 0.85, 1.01, -0.8, 0xff4a3a, 0, true);
    for (const sx of [-1, 1]) p.box(0.06, 0.42, 0.06, -0.55 + sx * 0.22, 0.012, 0.85, 0xb45ad8);
    p.box(0.52, 0.08, 0.08, -0.55, 0.43, 0.85, 0xf2c23a); for (let k = 0; k < 6; k++) p.box(0.04, 0.03, 0.006, -0.68 + k * 0.05, 0.455, 0.892, 0xffe8b0, 0, true);
    for (const [x, c] of [[-0.85, 0xd84a3e], [-0.8, 0xf2c23a], [-0.88, 0x3c7fd8]] as [number, number][]) { p.box(0.002, 0.3, 0.002, x, 0.1, 0.7, 0x2a2a2e); p.sphere(0.03, x, 0.42, 0.7, c, 1, 1.2); }
  }
  // à la fête foraine : chaises volantes, barbe à papa, guirlande de lampions, et la foule
  if (age === 3) {
    p.cyl(0.015, 0.02, 0.5, 6, -0.45, 0.012, 0.25, C.white); p.cone(0.16, 0.08, 10, -0.45, 0.48, 0.25, 0xd84a3e);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, x = -0.45 + Math.cos(a) * 0.2, z = 0.25 + Math.sin(a) * 0.2;
      p.add(new THREE.BoxGeometry(0.004, 0.2, 0.004), -0.45 + Math.cos(a) * 0.17, 0.4, 0.25 + Math.sin(a) * 0.17, 0x9aa3ad, 0, false, Math.cos(a) * 0.25, -Math.sin(a) * 0.25);
      p.box(0.03, 0.02, 0.03, x, 0.27, z, [0xf2c23a, 0x3c7fd8][k % 2], -a);
    }
    p.box(0.1, 0.07, 0.06, 0.05, 0.012, 0.05, C.white); p.sphere(0.03, 0.05, 0.12, 0.05, 0xf2a6c8, 0, 0.9);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(Math.PI / 2), 0.05 + s * 0.05, 0.03, 0.05, 0x3c3c40);
    for (let k = 0; k <= 10; k++) { const x = -0.85 + k * 0.17; p.sphere(0.014, x, 0.42 - Math.sin((k / 10) * Math.PI) * 0.05, 0.88, [0xffd68a, 0xff8a7a, 0x8ac8ff][k % 3]); }
    for (const x of [-0.86, 0.86]) p.cyl(0.006, 0.008, 0.44, 4, x, 0.012, 0.88, C.darkwood);
    for (const [x, z, c, r] of [[0.15, 0.2, 0x8a3a3a, 2.4], [-0.1, -0.1, 0x3a5a9a, 0.6], [0.0, 0.55, 0xd8a03a, Math.PI], [-0.2, 0.6, 0x6a8a4a, 2.9]] as number[][]) figure(p, x, z, c, r);
  }
}

/** Gare du bas du télésiège sur la station de montagne (repère du bâtiment) : le moyeu de sa grande roue */
export const ALPINE_LIFT: [number, number, number] = [0.55, 0.36, 0.45];

/**
 * Club alpin (2 × 2, en montagne) : chalet de pierre et de bois, pignon en façade sous un grand toit débordant, balcon
 * fleuri de géraniums, cheminée qui fume, mât aux couleurs du club, râtelier de skis de bois, cordes et piolets, poteau
 * indicateur jaune, terrasse, luge et bois de chauffe. À l'époque moderne, station de montagne : chalet-restaurant vitré et
 * sa terrasse aux transats, gare du bas du télésiège dont la grande roue tourne, skis de toutes les couleurs, dameuse,
 * panneau des pistes, manche à air
 */
function alpine(p: Parts, age: number) {
  sink(0.012);
  for (let i = 0; i < 10; i++) p.sphere(0.03 + hash2(i, 5, 212) * 0.04, -0.9 + hash2(i, 6, 212) * 1.8, 0.012, -0.9 + hash2(i, 7, 212) * 0.3 + (i % 2) * 1.5, C.darkstone, 0, 0.6);
  // poteau indicateur jaune des sentiers, sa marque blanche et rouge
  p.cyl(0.012, 0.014, 0.4, 5, 0.78, 0.012, 0.66, C.metal);
  [[0.35, 0.4], [0.29, -0.6], [0.23, 2.2]].forEach(([y, r]) => {
    p.add(new THREE.BoxGeometry(0.16, 0.04, 0.008).translate(0.08, 0, 0), 0.78, y, 0.66, 0xf2c23a, r);
    p.add(new THREE.BoxGeometry(0.03, 0.012, 0.009).translate(0.13, 0, 0), 0.78, y + 0.004, 0.66, 0xd84a3e, r);
  });
  if (age <= 3) {
    const wood = 0xa0704a, roofC = 0x6a564a, bw = 0.94, bd = 0.64, cx = -0.2, cz = -0.4, fz = cz + bd / 2;
    p.box(bw, 0.22, bd, cx, 0.012, cz, C.stone);
    stones(p, cx, fz, bw, 0.012, 0.23, 0, C.darkstone, 0.55, 211);
    p.box(bw + 0.02, 0.3, bd + 0.02, cx, 0.232, cz, wood);
    for (let y = 0.26; y < 0.53; y += 0.045) p.box(bw + 0.026, 0.008, bd + 0.026, cx, y, cz, dark(wood, 0.82));
    roof(p, cx, 0.532, cz, { w: bd + 0.02, d: bw + 0.02, h: 0.34, ry: Math.PI / 2, color: roofC, wall: wood, ov: 0.13, len: bd + 0.26, courses: true });
    // pignon : fenêtres à volets verts, œil-de-bœuf, balcon de planches découpées et ses géraniums
    windows(p, [cx - 0.22, cx, cx + 0.22], 0.3, fz + 0.012, 0.08, 0.1, C.cream);
    for (const x of [cx - 0.22, cx, cx + 0.22]) for (const d of [-1, 1]) p.box(0.03, 0.11, 0.01, x + d * 0.06, 0.295, fz + 0.016, 0x3f7a5a);
    p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10).rotateX(Math.PI / 2), cx, 0.66, fz + 0.012, C.win, 0, true);
    p.box(bw - 0.06, 0.02, 0.14, cx, 0.255, fz + 0.07, wood);
    for (let k = 0; k <= 16; k++) p.box(0.018, 0.08, 0.008, cx - (bw - 0.08) / 2 + (k * (bw - 0.08)) / 16, 0.275, fz + 0.135, dark(wood, 0.9));
    p.box(bw - 0.06, 0.014, 0.012, cx, 0.355, fz + 0.135, dark(wood, 0.8));
    for (let k = 0; k < 3; k++) { const x = cx - 0.3 + k * 0.3; p.box(0.16, 0.03, 0.035, x, 0.37, fz + 0.14, C.terracotta); for (let j = 0; j < 4; j++) p.sphere(0.014, x - 0.055 + j * 0.037, 0.405, fz + 0.145, j % 2 ? 0xd84a3e : 0x5f9a4a, 0, 0.8); }
    // rez-de-chaussée : porte, fenêtres, cordes lovées et piolets au mur, cheminée
    p.box(0.12, 0.19, 0.02, cx, 0.012, fz + 0.002, C.door);
    windows(p, [cx - 0.3, cx + 0.3], 0.06, fz + 0.012, 0.08, 0.09, C.stone);
    for (const z of [cz - 0.15, cz + 0.05]) p.add(new THREE.TorusGeometry(0.035, 0.008, 4, 10).rotateY(Math.PI / 2), cx + bw / 2 + 0.012, 0.15, z, z > cz ? 0xd84a3e : 0x3c7fd8);
    for (const d of [-0.04, 0.04]) { p.box(0.008, 0.12, 0.008, cx + bw / 2 + 0.014, 0.05, cz + 0.2 + d, C.darkwood); p.box(0.008, 0.008, 0.04, cx + bw / 2 + 0.014, 0.165, cz + 0.2 + d, C.metal); }
    p.box(0.08, 0.24, 0.08, cx + 0.22, 0.6, cz - 0.15, C.stone); smoke(cx + 0.22, 0.86, cz - 0.15, 1);
    // mât du club (bleu et or), râtelier de skis de bois, luge, bois de chauffe, terrasse
    p.cyl(0.008, 0.01, 0.82, 5, 0.6, 0.012, -0.7, C.metal);
    p.box(0.004, 0.09, 0.15, 0.6, 0.72, -0.62, TEAM_FLAG);
    p.box(0.3, 0.014, 0.02, 0.4, 0.2, 0.02, C.darkwood); for (const d of [-0.14, 0.14]) p.box(0.016, 0.21, 0.016, 0.4 + d, 0.012, 0.02, C.darkwood);
    for (let k = 0; k < 5; k++) p.add(new THREE.BoxGeometry(0.018, 0.34, 0.006), 0.29 + k * 0.055, 0.17, 0.05, k % 2 ? C.wood : dark(C.wood, 0.85), 0, false, 0, -0.18);
    p.box(0.07, 0.02, 0.18, -0.62, 0.04, 0.3, C.wood); for (const d of [-0.03, 0.03]) p.box(0.008, 0.035, 0.2, -0.62 + d, 0.012, 0.3, C.darkwood);
    logPile(p, -0.78, -0.55, 3, 0.28, Math.PI / 2);
    p.box(0.6, 0.025, 0.36, 0.2, 0.012, 0.5, C.wood);
    p.box(0.2, 0.02, 0.1, 0.2, 0.1, 0.5, C.darkwood); for (const s of [-1, 1]) p.box(0.2, 0.02, 0.05, 0.2, 0.065, 0.5 + s * 0.1, C.wood);
    p.cyl(0.006, 0.006, 0.3, 4, 0.2, 0.037, 0.5, C.metal); p.cone(0.14, 0.06, 8, 0.2, 0.3, 0.5, 0xd84a3e);
  } else {
    // chalet-restaurant : socle de pierre, bardage, grande façade vitrée, toit à faible pente qui déborde, enseigne
    const cx = -0.3, cz = -0.42, bw = 1.0, bd = 0.7, fz = cz + bd / 2;
    p.box(bw, 0.16, bd, cx, 0.012, cz, C.stone);
    stones(p, cx, fz, bw, 0.012, 0.17, 0, C.darkstone, 0.55, 213);
    p.box(bw, 0.34, bd, cx, 0.172, cz, 0x8a6446);
    for (let x = -bw / 2 + 0.03; x < bw / 2; x += 0.06) p.box(0.008, 0.34, bd + 0.008, cx + x, 0.172, cz, dark(0x8a6446, 0.85));
    p.box(bw - 0.12, 0.26, 0.012, cx, 0.2, fz + 0.004, C.glass, 0, true);
    for (let k = 0; k <= 6; k++) p.box(0.012, 0.27, 0.018, cx - (bw - 0.12) / 2 + (k * (bw - 0.12)) / 6, 0.195, fz + 0.008, 0x3c3c40);
    p.add(new THREE.BoxGeometry(bw + 0.14, 0.035, bd + 0.16), cx, 0.54, cz, 0x9aa0a8, 0, false, 0, -0.12);
    p.add(new THREE.BoxGeometry(bw + 0.15, 0.012, 0.03), cx, 0.512, fz + 0.075, 0x6a6f78, 0, false, 0, -0.12);
    p.box(0.44, 0.05, 0.012, cx, 0.47, fz + 0.012, 0x3c3c40); for (let k = 0; k < 7; k++) p.box(0.04, 0.026, 0.006, cx - 0.15 + k * 0.05, 0.482, fz + 0.02, 0xffe8b0, 0, true);
    // terrasse de bois, transats rayés et parasols
    p.box(bw, 0.03, 0.34, cx, 0.012, fz + 0.2, C.wood);
    for (const [x, c] of [[-0.65, 0xd84a3e], [-0.45, 0x3c7fd8], [-0.25, 0xf2c23a], [-0.05, 0x4fa860]] as [number, number][]) {
      p.add(new THREE.BoxGeometry(0.07, 0.012, 0.16), x, 0.07, fz + 0.24, c, 0, false, 0, -0.25);
      p.add(new THREE.BoxGeometry(0.07, 0.012, 0.08), x, 0.1, fz + 0.14, c, 0, false, 0, 0.9);
      for (const d of [-0.03, 0.03]) p.box(0.006, 0.05, 0.006, x + d, 0.042, fz + 0.3, C.metal);
    }
    for (const x of [-0.55, -0.15]) { p.cyl(0.006, 0.006, 0.3, 4, x, 0.042, fz + 0.3, C.metal); p.cone(0.12, 0.05, 8, x, 0.33, fz + 0.3, x < -0.3 ? 0xf2785a : 0x8cc4e8); }
    // gare du bas du télésiège : dalle, piliers rouges, toit, moteur et grande roue horizontale qui tourne
    const [lx, ly, lz] = ALPINE_LIFT;
    p.box(0.52, 0.03, 0.52, lx, 0.012, lz, 0xb8b4ac);
    for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) p.box(0.03, ly + 0.06, 0.03, lx + dx, 0.042, lz + dz, 0xd04a3e);
    p.box(0.48, 0.03, 0.48, lx, ly + 0.1, lz, 0xd04a3e);
    p.box(0.12, 0.06, 0.12, lx, ly + 0.04, lz, 0x5d6878);
    p.box(0.3, 0.012, 0.08, lx, 0.15, lz + 0.24, 0x8a8f96);
    const wh = spinner([lx, ly, lz], [0, 1, 0], 3.3);
    wh.add(new THREE.TorusGeometry(0.13, 0.012, 4, 20).rotateX(Math.PI / 2), 0, 0, 0, 0x3c3c40);
    for (let k = 0; k < 4; k++) wh.add(new THREE.BoxGeometry(0.26, 0.008, 0.008), 0, 0, 0, 0x8a8f96, (k * Math.PI) / 4);
    // skis de toutes les couleurs sur leur râtelier, dameuse rouge, panneau des pistes, manche à air
    p.box(0.34, 0.014, 0.02, 0.05, 0.2, 0.25, C.metal); for (const d of [-0.16, 0.16]) p.box(0.016, 0.21, 0.016, 0.05 + d, 0.012, 0.25, C.metal);
    [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0xb45ad8, 0xff7ab8].forEach((c, k) => p.add(new THREE.BoxGeometry(0.018, 0.34, 0.006), -0.08 + k * 0.05, 0.17, 0.28, c, 0, false, 0, -0.18));
    p.box(0.22, 0.1, 0.34, -0.55, 0.05, 0.55, 0xd84a3e); p.box(0.18, 0.08, 0.14, -0.55, 0.15, 0.5, 0xcfe2f0);
    for (const s of [-1, 1]) p.box(0.06, 0.07, 0.4, -0.55 + s * 0.13, 0.012, 0.55, 0x3c3c40);
    p.box(0.34, 0.08, 0.03, -0.55, 0.02, 0.76, 0xe8e4dc);
    p.cyl(0.01, 0.01, 0.34, 5, 0.85, 0.012, 0.2, C.metal);
    [0x4fa860, 0x3c7fd8, 0xd84a3e, 0x2a2a2e].forEach((c, k) => p.add(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 10).rotateX(Math.PI / 2), 0.85, 0.32 - k * 0.06, 0.212, c));
    p.cyl(0.005, 0.005, 0.5, 4, -0.85, 0.012, -0.1, 0x9aa3ad);
    p.add(new THREE.ConeGeometry(0.025, 0.1, 6).rotateZ(Math.PI / 2), -0.8, 0.48, -0.1, 0xf28a3c);
    // cheminée de pierre qui fume
    p.box(0.1, 0.2, 0.1, cx - 0.3, 0.46, cz - 0.15, C.stone); p.box(0.12, 0.02, 0.12, cx - 0.3, 0.66, cz - 0.15, C.darkstone); smoke(cx - 0.3, 0.7, cz - 0.15, 1);
    // le loueur de skis : chalet-kiosque, guichet éclairé et son comptoir, store orange, skis et planches contre le mur, un client
    p.box(0.18, 0.18, 0.3, 0.8, 0.012, -0.36, 0xa0704a); p.box(0.22, 0.02, 0.34, 0.8, 0.192, -0.36, 0x6a564a);
    p.box(0.006, 0.07, 0.14, 0.712, 0.1, -0.42, 0xffe8b0, 0, true); p.box(0.04, 0.012, 0.16, 0.69, 0.09, -0.42, C.wood);
    p.add(new THREE.BoxGeometry(0.08, 0.008, 0.18), 0.67, 0.18, -0.42, 0xf28a3c, 0, false, 0.4);
    [0x3c7fd8, 0xd84a3e, 0x2a2a2e, 0x4fa860].forEach((c, k) => p.add(new THREE.BoxGeometry(0.006, 0.2, k % 2 ? 0.04 : 0.018).translate(0, 0.1, 0), 0.69, 0.012, -0.3 + k * 0.026, c, 0, false, -0.08));
    figure(p, 0.6, -0.44, 0xf28a3c, Math.PI / 2, false, 0x2a2420);
    // la dameuse a sa motoneige ; les promeneurs qui attendent le télésiège, bâtons en main
    p.box(0.07, 0.04, 0.14, -0.28, 0.03, 0.62, 0xf2c23a); p.box(0.05, 0.03, 0.06, -0.28, 0.07, 0.6, 0x2a2a2e);
    p.add(new THREE.BoxGeometry(0.05, 0.04, 0.006), -0.28, 0.09, 0.68, 0x9fc4dc, 0, false, 0, -0.5);
    for (const s of [-1, 1]) p.box(0.008, 0.008, 0.16, -0.28 + s * 0.03, 0.012, 0.62, 0x3c3c40);
    for (const [x, z, c, r] of [[0.36, 0.8, 0xd84a3e, Math.PI], [0.5, 0.82, 0x3c7fd8, Math.PI - 0.2], [0.64, 0.8, 0xf2c23a, Math.PI + 0.2]]) {
      figure(p, x, z, c, r, false, 0xf2f2ee);
      for (const d of [-0.04, 0.04]) p.add(new THREE.CylinderGeometry(0.002, 0.002, 0.12, 3).translate(0, 0.06, 0), x + d, 0.012, z + 0.01, 0x8a8f96, 0, false, -d * 3);
    }
    // les clients au soleil sur la terrasse, le serveur et son plateau
    for (const x of [-0.65, -0.25]) seated(p, x, 0.09, fz + 0.24, 0, [0xb45ad8, 0x4fa860][x < -0.4 ? 0 : 1], 0x8a5a3a);
    figure(p, -0.36, fz + 0.12, C.white, 0.6, false, 0x2a2420); p.box(0.06, 0.004, 0.06, -0.33, 0.13, fz + 0.14, C.metal);
  }
}

/** Personnage debout à la hauteur y (sur une scène, une tribune) : longue robe, tête ou masque */
function actor(p: Parts, x: number, y: number, z: number, ry: number, robe: number, head = 0xe8b894) {
  if (lifeK !== 1 && !lifeIn) { lifeSize(p, x, y, z, () => actor(p, x, y, z, ry, robe, head)); return; }
  const draw = (q: Parts) => { q.box(0.05, 0.1, 0.034, x, y, z, robe, ry); q.box(0.06, 0.012, 0.04, x, y + 0.085, z, dark(robe, 0.85), ry); q.box(0.032, 0.032, 0.032, x, y + 0.1, z, head, ry); };
  if (p !== mainParts) { draw(p); return; }
  // l'acteur se balance en déclamant, un bras qui accompagne la tirade
  const c = Math.cos(ry), s = Math.sin(ry), h = hash2(Math.round(x * 97 + 500), Math.round(z * 89 + 500), 29), ph = h * 6.28;
  animPart(draw, [x, y, z], [s, 0, c], 0.07, 0.45 + h * 0.3, ph);
  const ax = x + c * 0.034, az = z - s * 0.034;
  animPart((q) => { q.box(0.014, 0.05, 0.016, ax, y + 0.035, az, robe, ry); q.box(0.016, 0.016, 0.018, ax, y + 0.02, az, head, ry); }, [ax, y + 0.085, az], [c, 0, -s], 0.6, 0.6 + h * 0.4, ph + 1);
}

/** Spectateur assis à la hauteur y (gradin, banc) */
function seated(p: Parts, x: number, y: number, z: number, ry: number, body: number, hair = 0x4a3426) {
  if (lifeK !== 1 && !lifeIn) { lifeSize(p, x, y, z, () => seated(p, x, y, z, ry, body, hair)); return; }
  const draw = (q: Parts) => { q.box(0.042, 0.045, 0.03, x, y, z, body, ry); q.box(0.026, 0.026, 0.026, x, y + 0.045, z, 0xe8b894, ry); q.box(0.028, 0.01, 0.028, x, y + 0.071, z, hair, ry); };
  if (p !== mainParts) { draw(p); return; }
  // le spectateur se penche, rit, certains trépignent
  const h = hash2(Math.round(x * 97 + 500), Math.round(z * 89 + 500), 31);
  animPart(draw, [x, y, z], [Math.cos(ry), 0, -Math.sin(ry)], 0.06, 0.3 + h * 0.5, h * 6.28, h > 0.7 ? 0.008 : 0);
}

/**
 * Arc en plein cintre tourné vers +z (baie éclairée, arcade) : un demi-disque posé sur le haut d'un rectangle (sa seule face
 * avant, au nu de la baie qu'il coiffe : huit triangles)
 */
function archTop(p: Parts, x: number, y: number, z: number, r: number, color: number, glow = false) {
  p.add(new THREE.CircleGeometry(r, 8, 0, Math.PI), x, y, z + 0.006, color, 0, glow);
}

/** Réverbère à globe : fût sombre, lanterne allumée la nuit */
function lampPost(p: Parts, x: number, z: number, h = 0.32) {
  // socle de fonte mouluré, fût et sa bague, console, lanterne à vitres qui luisent sous son chapeau, fleuron
  const cast = 0x3c4a44;
  p.cyl(0.024, 0.03, 0.03, 6, x, 0, z, cast); p.cyl(0.02, 0.02, 0.008, 6, x, 0.03, z, dark(cast, 0.8));
  p.cyl(0.009, 0.014, h - 0.02, 6, x, 0.038, z, cast);
  p.cyl(0.015, 0.015, 0.01, 6, x, h * 0.55, z, dark(cast, 0.8));
  p.cyl(0.02, 0.01, 0.018, 6, x, h + 0.008, z, cast);
  p.cyl(0.028, 0.02, 0.05, 6, x, h + 0.026, z, 0xffe2a0, true);
  p.cyl(0.006, 0.034, 0.024, 6, x, h + 0.076, z, cast);
  p.sphere(0.007, x, h + 0.106, z, cast);
}

/**
 * Voiture moderne garée, l'avant vers +z une fois tournée de ry, posée à la hauteur y : caisse, habitacle vitré et son toit,
 * roues, phares (allumés la nuit) et feux arrière
 */
function car(p: Parts, x: number, z: number, ry: number, body: number, y = 0.012) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u: number, w: number): [number, number] => [x + u * c + w * s, z - u * s + w * c];
  let [px, pz] = at(0, 0);
  p.box(0.13, 0.05, 0.26, px, y + 0.022, pz, body, ry);
  [px, pz] = at(0, -0.015);
  p.box(0.116, 0.045, 0.14, px, y + 0.072, pz, 0x9fc4dc, ry); p.box(0.12, 0.008, 0.12, px, y + 0.117, pz, body, ry);
  for (const [u, w] of [[-0.06, 0.08], [0.06, 0.08], [-0.06, -0.08], [0.06, -0.08]]) { [px, pz] = at(u, w); p.add(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8).rotateZ(Math.PI / 2), px, y + 0.026, pz, 0x1e1e22, ry); }
  for (const u of [-0.042, 0.042]) {
    [px, pz] = at(u, 0.131); p.box(0.026, 0.012, 0.004, px, y + 0.052, pz, 0xfff1c9, ry, true);
    [px, pz] = at(u, -0.131); p.box(0.026, 0.012, 0.004, px, y + 0.052, pz, 0xc8302c, ry);
  }
}

/** Panneaux solaires en rangée le long de x sur un toit plat à la hauteur y, inclinés comme ceux de la villa : montants, cellules */
function solar(p: Parts, x: number, y: number, z: number, n: number, w = 0.14, d = 0.1) {
  for (let k = 0; k < n; k++) {
    const px = x + (k - (n - 1) / 2) * (w + 0.02);
    p.box(0.008, 0.03, 0.008, px, y, z, 0x8a8f96);
    p.add(new THREE.BoxGeometry(w, 0.008, d), px, y + 0.03, z, 0x2a3a6a, 0, false, 0, -0.3);
    for (let j = 1; j < 3; j++) p.add(new THREE.BoxGeometry(0.004, 0.009, d), px - w / 2 + (j * w) / 3, y + 0.03, z, 0x8a9ab8, 0, false, 0, -0.3);
  }
}

/** Groupe de ventilation posé sur un toit à la hauteur y : caisson à ouïes, grille ronde du ventilateur */
function hvac(p: Parts, x: number, y: number, z: number, w = 0.12) {
  p.box(w, 0.06, w * 0.8, x, y, z, 0xb8bcc2);
  for (let k = 1; k < 4; k++) p.box(0.004, 0.044, w * 0.8 + 0.004, x - w / 2 + (k * w) / 4, y + 0.008, z, 0x8a8f96);
  p.cyl(w * 0.3, w * 0.3, 0.01, 10, x, y + 0.06, z, 0x5d6168);
}

/** Banc public : lattes de bois sur pieds d'acier et dossier, le long de x une fois tourné de ry (dossier vers -z), à la hauteur y */
function bench(p: Parts, x: number, z: number, ry = 0, y = 0.012) {
  const c = Math.cos(ry), s = Math.sin(ry);
  p.box(0.16, 0.012, 0.05, x, y + 0.04, z, C.wood, ry);
  p.box(0.16, 0.04, 0.01, x - s * 0.022, y + 0.052, z - c * 0.022, C.wood, ry);
  for (const d of [-0.065, 0.065]) p.box(0.01, 0.04, 0.044, x + c * d, y, z - s * d, 0x5d6878, ry);
}

/** Vélo garé : roues, cadre de couleur, selle et guidon, dans l'axe z une fois tourné de ry, à la hauteur y */
function bike(p: Parts, x: number, z: number, color: number, ry = 0, y = 0.012) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const d of [-0.04, 0.04]) p.add(new THREE.TorusGeometry(0.028, 0.005, 4, 10).rotateY(Math.PI / 2), x + s * d, y + 0.03, z + c * d, 0x2a2a2e, ry);
  p.box(0.006, 0.006, 0.08, x, y + 0.042, z, color, ry);
  p.box(0.006, 0.035, 0.006, x - s * 0.015, y + 0.03, z - c * 0.015, color, ry);
  p.box(0.012, 0.006, 0.02, x - s * 0.015, y + 0.066, z - c * 0.015, 0x2a2a2e, ry);
  p.box(0.036, 0.005, 0.005, x + s * 0.035, y + 0.07, z + c * 0.035, 0x3c3c40, ry);
}

/** Jardinière de béton (w × d) posée à la hauteur y : sa terre et ses arbustes ronds */
function planter(p: Parts, x: number, z: number, w: number, d: number, y = 0.012) {
  p.box(w, 0.05, d, x, y, z, 0x9a968e); p.box(w - 0.016, 0.004, d - 0.016, x, y + 0.05, z, 0x6a5040);
  const n = Math.max(1, Math.round(Math.max(w, d) / 0.075)), along = w >= d;
  for (let i = 0; i < n; i++) {
    const u = -0.5 + (i + 0.5) / n;
    p.sphere(Math.min(w, d) * 0.42, x + (along ? u * w : 0), y + 0.07, z + (along ? 0 : u * d), dark(0x6fa85a, 0.88 + hash2(i, n, 43) * 0.22), 0, 0.8);
  }
}

/**
 * Temple grec de marbre posé à la hauteur y : soubassement à trois degrés, péristyle (nx colonnes sur les longs côtés, le long
 * de x ; nz en façade), cella, entablement à triglyphes, frontons et toit de tuiles ; faîtage le long de x
 */
function greekTemple(p: Parts, x: number, y: number, z: number, w: number, d: number, h: number, nx: number, nz: number) {
  const marble = 0xf2ead8, st = 0.025;
  for (let k = 0; k < 3; k++) p.box(w + 0.1 - k * 0.04, st, d + 0.1 - k * 0.04, x, y + k * st, z, k % 2 ? 0xe9e2d4 : marble);
  const y0 = y + 3 * st, r = Math.min(w / nx, d / nz) * 0.22, ix = w / 2 - r * 1.6, iz = d / 2 - r * 1.6;
  for (let i = 0; i < nx; i++) for (const s of [-1, 1]) column(p, x - ix + (2 * ix * i) / (nx - 1), z + s * iz, h, y0, r);
  for (let j = 1; j < nz - 1; j++) for (const s of [-1, 1]) column(p, x + s * ix, z - iz + (2 * iz * j) / (nz - 1), h, y0, r);
  p.box(w * 0.66, h * 0.92, d * 0.5, x, y0, z, 0xe2d8c4);
  p.box(w, 0.04, d, x, y0 + h, z, marble);
  p.box(w, 0.035, d, x, y0 + h + 0.04, z, 0xe6dccb);
  for (let i = 0; i < nx * 2; i++) for (const s of [-1, 1]) p.box(0.012, 0.03, 0.006, x - ix + (ix * i) / nx, y0 + h + 0.042, z + s * (d / 2 + 0.002), dark(0xe6dccb, 0.7));
  const ty = y0 + h + 0.075;
  roof(p, x, ty, z, { w, d, h: d * 0.26, color: C.terracotta, wall: marble, tiles: true, len: w + 0.04, ov: 0.03 });
  for (const s of [-1, 1]) p.cone(0.022, 0.05, 5, x + s * (w / 2 + 0.01), ty + d * 0.26, z, marble);
}

/**
 * Théâtre (2 × 2) : théâtre antique (gradins en demi-cercle, orchestre, scène à colonnes, acteurs masqués et public),
 * tréteaux du Moyen Âge sur la place (rideau rayé, bancs, roulotte de la troupe), opéra à coupole et statues dorées, puis
 * salle de spectacle moderne sous sa coque d'aluminium, foyer vitré et enseigne lumineuse
 */
function theater(p: Parts, age: number) {
  const marble = 0xf2ead8, crowd = [0xd8786c, 0x86c4b8, 0xf2ead8, 0xe8c66a, 0x8e9bb4, 0xb48a68];
  if (age <= 1) {
    // dallage de la parcelle, d'une pierre plus grise que le sable alentour
    sink(0.02);
    const cz = 0.1, T = 7, rowC = [0xebe2d0, 0xd3c7ae], stair = 0xf8f3e8, wall = 0xbcae90;
    // l'orchestre : cercle de marbre bordé de pierre sombre, l'autel de Dionysos et sa flamme au centre
    p.cyl(0.335, 0.335, 0.012, 28, 0, 0.02, cz, 0x9d927c);
    p.cyl(0.305, 0.305, 0.016, 28, 0, 0.02, cz, 0xf0e8d8);
    p.cyl(0.035, 0.04, 0.05, 8, 0, 0.036, cz, marble); p.cone(0.018, 0.035, 5, 0, 0.086, cz, C.flame, true);
    // les gradins : sept rangs en demi-cercle, une teinte par rang (deux rangs voisins alternent), trois escaliers en relief,
    // murs de soutènement aux deux bouts, et le public assis face à la scène
    for (let k = 0; k < T; k++) {
      const r = 0.38 + k * 0.07, n = Math.ceil((Math.PI * r) / 0.06), dphi = Math.PI / n, top = 0.032 * (k + 1);
      for (let i = 0; i < n; i++) {
        const f = Math.PI / 2 + (i + 0.5) * dphi;
        p.box(2 * r * Math.sin(dphi / 2) * 1.06, top, 0.074, Math.sin(f) * r, 0.02, cz + Math.cos(f) * r, rowC[k % 2], f);
      }
      for (const j of [1, 2, 3]) { const f = Math.PI / 2 + (j * Math.PI) / 4; p.box(0.05, 0.006, 0.074, Math.sin(f) * r, 0.02 + top, cz + Math.cos(f) * r, stair, f); }
      for (const sd of [-1, 1]) p.box(0.07, top + 0.01, 0.035, sd * r, 0.02, cz + 0.004, wall);
      for (let i = 0; i < 7; i++) {
        if (k === 0 || hash2(k, i, 51) < 0.4) continue;
        const f = Math.PI / 2 + Math.PI * (0.06 + 0.88 * ((i + 0.5 * hash2(i, k, 52)) / 7));
        if ([1, 2, 3].some((j) => Math.abs(f - Math.PI / 2 - (j * Math.PI) / 4) < 0.08)) continue;
        seated(p, Math.sin(f) * r, 0.02 + top, cz + Math.cos(f) * r, f + Math.PI, crowd[(i * 3 + k) % crowd.length]);
      }
    }
    // le mur d'enceinte qui ferme le haut des gradins
    { const r = 0.86, n = 30, dphi = Math.PI / n; for (let i = 0; i < n; i++) { const f = Math.PI / 2 + (i + 0.5) * dphi; p.box(2 * r * Math.sin(dphi / 2) * 1.05, 0.29, 0.03, Math.sin(f) * r, 0.02, cz + Math.cos(f) * r, wall, f); } }
    // la scène : bâtiment de scène à deux niveaux (colonnade en haut, trois portes), ailes à fronton, avant-scène à colonnes
    const st = 0xe9e2d4;
    p.box(1.26, 0.28, 0.18, 0, 0.02, 0.59, st);
    stones(p, 0, 0.68, 1.26, 0.02, 0.3, 0, 0xe2d8c4, 0.4, 61);
    roof(p, 0, 0.3, 0.59, { w: 1.28, d: 0.2, h: 0.05, color: C.terracotta, wall: marble, tiles: true, ov: 0.02 });
    for (const x of [-0.24, 0, 0.24]) { p.box(0.07, 0.12, 0.012, x, 0.14, 0.494, 0x4a3a2c); p.box(0.09, 0.014, 0.016, x, 0.26, 0.494, marble); }
    for (let i = 0; i < 8; i++) column(p, -0.42 + i * 0.12, 0.486, 0.15, 0.14, 0.011);
    for (const [x, c] of [[-0.36, 0xb8604a], [-0.12, 0x6a8ab8], [0.12, 0x6a8ab8], [0.36, 0xb8604a]] as [number, number][]) p.box(0.06, 0.08, 0.006, x, 0.16, 0.497, c);
    // les masques de la comédie et de la tragédie au-dessus de la porte du milieu
    for (const [x, c] of [[-0.024, C.white], [0.024, C.gold]] as [number, number][]) { p.add(new THREE.SphereGeometry(0.022, 8, 6).scale(0.85, 1, 0.35), x, 0.282, 0.492, c); p.box(0.006, 0.005, 0.004, x - 0.007, 0.286, 0.5, 0x2a2622); p.box(0.006, 0.005, 0.004, x + 0.007, 0.286, 0.5, 0x2a2622); }
    for (const sd of [-1, 1]) {
      p.box(0.16, 0.28, 0.14, sd * 0.56, 0.02, 0.43, st);
      roof(p, sd * 0.56, 0.3, 0.43, { w: 0.14, d: 0.16, h: 0.06, color: C.terracotta, wall: marble, tiles: true, ry: Math.PI / 2, ov: 0.02 });
      // les passages couverts entre les gradins et la scène
      for (const x of [0.66, 0.8]) p.box(0.035, 0.22, 0.04, sd * x, 0.02, 0.3, marble);
      p.box(0.2, 0.035, 0.06, sd * 0.73, 0.24, 0.3, marble);
    }
    p.box(0.96, 0.12, 0.12, 0, 0.02, 0.44, marble);
    p.box(0.94, 0.09, 0.006, 0, 0.025, 0.378, 0x8a7a64);
    for (let i = 0; i < 9; i++) column(p, -0.44 + i * 0.11, 0.372, 0.12, 0.02, 0.012);
    actor(p, -0.14, 0.14, 0.44, Math.PI, 0x8a4a8a, 0xf2ead8);
    actor(p, 0.16, 0.14, 0.45, Math.PI, 0xd8a03a, 0xe8c66a);
    // le chœur, en blanc, danse dans l'orchestre autour de l'autel
    for (let i = 0; i < 5; i++) { const t = Math.PI * (0.1 + i * 0.2); actor(p, Math.cos(t) * 0.18, 0.036, cz + Math.sin(t) * 0.12, t, 0xf2ead8, 0xf2ead8); }
    p.box(0.12, 0.16, 0.012, 0, 0.02, 0.686, C.door);
    for (const [x, z] of [[-0.86, -0.84], [0.86, -0.84], [-0.86, 0.84], [0.86, 0.84]]) cypress(p, x, z, 0.3);
  } else if (age === 2) {
    sink(0.02);
    // tréteaux : l'estrade de planches sur ses chevalets, le rideau rayé tendu entre deux mâts, l'enseigne de la troupe
    p.box(1.0, 0.14, 0.42, 0, 0.02, -0.45, C.wood);
    for (let k = 0; k < 9; k++) p.box(0.004, 0.003, 0.42, -0.45 + k * 0.112, 0.16, -0.45, C.darkwood);
    for (const x of [-0.42, -0.14, 0.14, 0.42]) for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.016, 0.17, 0.016), x, 0.09, -0.25, C.darkwood, 0, false, s * 0.45);
    for (const s of [-1, 1]) p.box(0.03, 0.62, 0.03, s * 0.5, 0.02, -0.64, C.darkwood);
    p.box(1.04, 0.03, 0.03, 0, 0.62, -0.64, C.darkwood);
    for (let k = 0; k < 8; k++) p.box(0.122, 0.44, 0.012, -0.427 + k * 0.122, 0.17, -0.63, k % 2 ? 0xe8c66a : 0xb8443a);
    for (const s of [-1, 1]) p.box(0.12, 0.42, 0.02, s * 0.44, 0.17, -0.27, 0xb8443a);
    p.box(1.0, 0.04, 0.03, 0, 0.58, -0.27, 0xb8443a);
    p.box(0.46, 0.1, 0.02, 0, 0.66, -0.64, 0x3a5a9a); p.box(0.5, 0.012, 0.024, 0, 0.66, -0.64, C.gold); p.box(0.5, 0.012, 0.024, 0, 0.75, -0.64, C.gold);
    actor(p, -0.15, 0.16, -0.42, 0, 0x6a8ad8);
    actor(p, 0.18, 0.16, -0.46, 0, 0xd8a03a, 0xe8b894);
    p.cone(0.02, 0.04, 4, 0.18, 0.302, -0.46, 0xd84a3e);
    // mâts à fanions, torches de part et d'autre de l'estrade
    for (const s of [-1, 1]) {
      p.cyl(0.008, 0.01, 0.78, 5, s * 0.66, 0.02, -0.3, C.darkwood);
      sway([s * 0.66, 0, -0.3], [0, 1, 0], 0.45, 1.3).box(0.012, 0.08, 0.1, 0, 0.68, 0.05, TEAM_FLAG);
      p.cyl(0.008, 0.01, 0.3, 5, s * 0.55, 0.02, -0.18, C.darkwood);
      p.cone(0.02, 0.05, 5, s * 0.55, 0.32, -0.18, C.flame, true);
    }
    // bancs face à l'estrade, et leur public
    for (let row = 0; row < 4; row++)
      for (const x of [-0.34, 0.34]) {
        const z = 0.02 + row * 0.2;
        p.box(0.5, 0.02, 0.06, x, 0.07, z, C.wood);
        for (const d of [-0.2, 0.2]) p.box(0.02, 0.05, 0.05, x + d, 0.02, z, C.darkwood);
        for (let i = 0; i < 3; i++) if (hash2(row, i + (x > 0 ? 5 : 0), 53) < 0.65) seated(p, x - 0.16 + i * 0.16, 0.09, z, Math.PI, crowd[(row * 3 + i) % crowd.length]);
      }
    // la roulotte de la troupe, sa bâche rayée
    p.box(0.22, 0.12, 0.36, 0.72, 0.06, 0.52, C.wood);
    for (let k = 0; k < 4; k++) p.add(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), 0.72, 0.18, 0.39 + k * 0.088, k % 2 ? 0xe8d6b0 : 0xc8643a);
    for (const z of [0.4, 0.64]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8).rotateZ(Math.PI / 2), 0.72 + s * 0.12, 0.05, z, C.darkwood);
    tree(p, -0.82, 0.82, 1.1); tree(p, -0.84, -0.3, 1.0);
    // les pavés de la place
    for (let i = 0; i < 32; i++) p.box(0.14, 0.004, 0.1, -0.72 + (i % 8) * 0.19 + (Math.floor(i / 8) % 2) * 0.09, 0.02, -0.08 + Math.floor(i / 8) * 0.24, dark(0xcdbf9f, 0.86 + hash2(i, 4, 96) * 0.12));
    // décors peints sur l'estrade : un arbre, une tour de château, le trône du roi ; chandelles de la rampe
    p.cyl(0.006, 0.006, 0.2, 4, -0.38, 0.16, -0.58, C.darkwood); p.add(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 10).rotateX(Math.PI / 2), -0.38, 0.38, -0.575, 0x5a9a4a);
    p.box(0.12, 0.3, 0.012, 0.38, 0.16, -0.58, 0xa8a49c); for (let k = 0; k < 3; k++) p.box(0.03, 0.03, 0.012, 0.34 + k * 0.04, 0.46, -0.58, 0xa8a49c); p.box(0.04, 0.06, 0.004, 0.38, 0.26, -0.573, 0x2a2622);
    p.box(0.08, 0.05, 0.06, 0.02, 0.16, -0.58, C.gold); p.box(0.08, 0.12, 0.012, 0.02, 0.16, -0.61, C.gold); p.box(0.05, 0.02, 0.05, 0.02, 0.21, -0.58, 0xb8443a);
    for (let k = 0; k < 7; k++) { const x = -0.42 + k * 0.14; p.cyl(0.006, 0.006, 0.025, 5, x, 0.16, -0.25, C.white); p.cone(0.007, 0.018, 4, x, 0.185, -0.25, C.flame, true); }
    // le bouffon jongle
    for (let k = 0; k < 3; k++) p.sphere(0.012, 0.18 + (k - 1) * 0.035, 0.34 + (k % 2) * 0.04, -0.46, [0xd84a3e, 0x3a6ab8, 0xf2d24a][k]);
    // guirlande de lanternes entre les mâts
    for (let k = 0; k <= 8; k++) { const x = -0.6 + k * 0.15, y = 0.62 - Math.sin((k / 8) * Math.PI) * 0.08; p.box(0.025, 0.035, 0.025, x, y, -0.3, 0xffd68a, 0, true); }
    // les musiciens au pied de l'estrade : luth et tambourin
    figure(p, -0.62, -0.06, 0x6a8a4a, 0.3); p.sphere(0.03, -0.6, 0.11, -0.02, 0xa8784a, 0, 0.5); p.box(0.008, 0.008, 0.07, -0.6, 0.12, 0.03, C.darkwood);
    figure(p, 0.62, -0.06, 0x8a3a5a, -0.3); p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 10).rotateX(Math.PI / 2), 0.6, 0.12, -0.01, 0xe8d6b0);
    // le marchand de cervoise : tonneaux, comptoir, chopes
    for (const z of [0.42, 0.52]) { p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 8).rotateZ(Math.PI / 2), -0.76, 0.06, z, C.wood); for (const d of [-0.03, 0.03]) p.add(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 8).rotateZ(Math.PI / 2), -0.76 + d, 0.06, z, C.darkwood); }
    p.box(0.1, 0.07, 0.24, -0.64, 0.02, 0.47, C.wood); for (let k = 0; k < 3; k++) p.cyl(0.01, 0.01, 0.02, 6, -0.64, 0.09, 0.4 + k * 0.06, 0x8a5a3a);
    figure(p, -0.7, 0.62, 0x7a5a48, Math.PI / 2);
    // bottes de paille où l'on s'assoit, et ceux qui regardent debout derrière les bancs
    for (const [x, z] of [[0.5, 0.86], [0.66, 0.84]]) { p.box(0.14, 0.06, 0.08, x, 0.02, z, 0xe0c060); p.box(0.14, 0.004, 0.08, x, 0.08, z, 0xc8a848); }
    for (const [x, c] of [[-0.42, 0x8a5a3a], [-0.22, 0x3a5a9a], [0.0, 0xb8443a], [0.22, 0x6a8a4a], [0.38, 0xd8a03a]] as [number, number][]) figure(p, x, 0.84, c, Math.PI);
  } else if (age === 3) {
    sink(0.02);
    const st = 0xe8dcc4, copper = 0x6fb39a, cream = 0xf4ead6;
    // la cage de scène au fond, son toit de cuivre et l'Apollon doré au faîte
    p.box(1.1, 0.85, 0.36, 0, 0.02, -0.66, st);
    roof(p, 0, 0.87, -0.66, { w: 1.12, d: 0.36, h: 0.16, color: copper, wall: st, ov: 0.03 });
    dressBack(p, 3, 0, -0.66, 1.1, 0.36, 0.02, 0.87, 71, 0, 0);
    p.cyl(0.012, 0.02, 0.08, 5, 0, 1.02, -0.66, C.gold); p.sphere(0.024, 0, 1.12, -0.66, C.gold);
    // la salle, ronde sous sa coupole de cuivre et sa couronne d'or
    p.cyl(0.42, 0.42, 0.62, 18, 0, 0.02, -0.3, st);
    p.add(new THREE.SphereGeometry(0.44, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), 0, 0.64, -0.3, copper);
    p.cone(0.05, 0.08, 8, 0, 0.86, -0.3, C.gold);
    // la façade : arcades éclairées, loggia à colonnes jumelées, attique et ses groupes dorés
    p.box(1.5, 0.5, 0.5, 0, 0.02, 0.2, st);
    for (let i = 0; i < 7; i++) {
      const x = -0.6 + i * 0.2;
      p.box(0.11, 0.13, 0.012, x, 0.06, 0.452, 0xffe2a0, 0, true);
      archTop(p, x, 0.19, 0.452, 0.055, 0xffe2a0, true);
      p.box(0.06, 0.1, 0.012, x, 0.32, 0.452, 0xffe2a0, 0, true);
      if (i < 6) for (const d of [-0.02, 0.02]) column(p, x + 0.1 + d, 0.47, 0.2, 0.275, 0.012, 5);
    }
    for (const y of [0.25, 0.48]) p.box(1.54, 0.025, 0.54, 0, y, 0.2, cream);
    p.box(1.5, 0.1, 0.48, 0, 0.505, 0.2, st);
    p.box(1.5, 0.03, 0.48, 0, 0.6, 0.2, copper);
    for (const s of [-1, 1]) { p.box(0.08, 0.05, 0.08, s * 0.7, 0.63, 0.4, cream); p.cyl(0.018, 0.028, 0.09, 6, s * 0.7, 0.68, 0.4, C.gold); p.sphere(0.022, s * 0.7, 0.79, 0.4, C.gold); }
    p.cone(0.06, 0.12, 6, 0, 0.63, 0.4, C.gold);
    // les marches, les réverbères, une colonne Morris et ses affiches
    for (let k = 0; k < 3; k++) p.box(1.3 + k * 0.04, 0.04 - k * 0.013, 0.05, 0, 0.02, 0.475 + k * 0.05, cream);
    for (const s of [-1, 1]) lampPost(p, s * 0.62, 0.74);
    p.cyl(0.05, 0.05, 0.22, 10, -0.82, 0.02, 0.8, 0x3f6a4a);
    p.cyl(0.052, 0.052, 0.12, 10, -0.82, 0.07, 0.8, 0xf2e2b8);
    p.sphere(0.052, -0.82, 0.25, 0.8, 0x3f6a4a, 0, 0.6);
    tree(p, 0.82, 0.8, 1.1);
    // Pégases dorés aux angles de la cage de scène
    for (const s of [-1, 1]) {
      p.box(0.06, 0.035, 0.1, s * 0.5, 0.88, -0.6, C.gold); p.add(new THREE.BoxGeometry(0.022, 0.07, 0.03), s * 0.5, 0.92, -0.55, C.gold, 0, false, 0, -0.5);
      for (const w of [-1, 1]) p.add(new THREE.BoxGeometry(0.1, 0.008, 0.05), s * 0.5 + w * 0.05, 0.94, -0.61, C.gold, 0, false, w * 0.6);
    }
    // médaillons dorés et bustes entre les arcades, œils-de-bœuf du tambour de la coupole
    for (let i = 0; i < 6; i++) { const x = -0.5 + i * 0.2; p.add(new THREE.CircleGeometry(0.03, 10), x, 0.43, 0.453, C.gold); p.sphere(0.016, x, 0.43, 0.46, 0xe8dcc0); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.add(new THREE.CircleGeometry(0.025, 8).rotateY(a), Math.sin(a) * 0.423, 0.52, -0.3 + Math.cos(a) * 0.423, 0xffe2a0, 0, true); }
    // pavillons latéraux et leurs petites coupoles
    for (const s of [-1, 1]) {
      p.box(0.22, 0.46, 0.38, s * 0.87, 0.02, 0.06, st);
      for (const z of [-0.04, 0.12]) { p.box(0.012, 0.12, 0.06, s * 0.981, 0.08, z, 0xffe2a0, 0, true); archTop(p, s * 0.981, 0.2, z, 0.03, cream); }
      p.box(0.24, 0.025, 0.4, s * 0.87, 0.48, 0.06, cream);
      p.add(new THREE.SphereGeometry(0.1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), s * 0.87, 0.5, 0.06, copper); p.sphere(0.018, s * 0.87, 0.62, 0.06, C.gold);
    }
    // bannières rouges des représentations, statues de bronze au pied des marches
    for (const s of [-1, 1]) {
      const f = sway([s * 0.42, 0.47, 0.458], [1, 0, 0], 0.08, 0.5); f.box(0.07, 0.2, 0.006, 0, -0.1, 0, 0xb8322c); f.box(0.07, 0.02, 0.008, 0, -0.19, 0, C.gold); f.box(0.04, 0.04, 0.008, 0, -0.07, 0, C.gold);
      p.box(0.07, 0.08, 0.07, s * 0.7, 0.02, 0.56, cream); figure(p, s * 0.7, 0.56, 0x5a7a6a, s > 0 ? -2.6 : 2.6);
    }
    // balustrade dorée sur l'attique, marquise de verre et de fonte au-dessus des trois portes du milieu, affiches des
    // pavillons, lanterne du pavillon, et le contrôleur en livrée à la porte
    p.add(slab(1.44, 0.012, 0.02, F_PZ | F_PY), 0, 0.705, 0.43, C.gold);
    for (let i = 0; i < 17; i++) p.add(slab(0.012, 0.07, 0.012, F_PZ | F_PX | F_NX), -0.68 + i * 0.085, 0.665, 0.432, cream);
    p.add(new THREE.BoxGeometry(0.66, 0.012, 0.16), 0, 0.235, 0.53, 0x9fc4dc, 0, false, 0, 0.12);
    p.add(slab(0.67, 0.02, 0.006, F_PZ | F_PY), 0, 0.225, 0.612, 0x2a2a2e);
    for (const x of [-0.32, 0, 0.32]) p.add(new THREE.BoxGeometry(0.008, 0.008, 0.17), x, 0.245, 0.53, 0x2a2a2e, 0, false, 0, 0.12);
    for (const s of [-1, 1]) {
      p.add(slab(0.12, 0.17, 0.004, F_PZ), s * 0.87, 0.22, 0.252, s > 0 ? 0xf2d27a : 0xe8b8a0);
      p.add(slab(0.09, 0.04, 0.005, F_PZ), s * 0.87, 0.26, 0.254, 0xb8322c);
      p.box(0.012, 0.012, 0.04, s * 0.87, 0.4, 0.26, 0x2a2a2e); p.box(0.03, 0.04, 0.03, s * 0.87, 0.355, 0.28, 0xffe2a0, 0, true);
    }
    figure(p, 0.1, 0.5, 0x8a2a2a, 0.1, false, 0x2a2420); p.cyl(0.02, 0.02, 0.012, 6, 0.1, 0.184, 0.5, 0x8a2a2a);
    // le fiacre à la porte, et les spectateurs en tenue de soirée
    p.box(0.1, 0.08, 0.16, -0.42, 0.06, 0.86, 0x2c4a3e); p.box(0.11, 0.015, 0.17, -0.42, 0.14, 0.86, 0x1e1e22);
    for (const [dx, dz, r] of [[-0.06, -0.05, 0.035], [0.06, -0.05, 0.035], [-0.06, 0.06, 0.028], [0.06, 0.06, 0.028]]) p.add(new THREE.TorusGeometry(r, 0.006, 3, 10).rotateY(Math.PI / 2), -0.42 + dx, r + 0.02, 0.86 + dz, 0x2a2a2e);
    p.box(0.05, 0.06, 0.14, -0.42, 0.06, 1.0, 0x3e3434); p.box(0.03, 0.05, 0.04, -0.42, 0.11, 1.07, 0x3e3434);
    for (const [x, z, c, r] of [[-0.2, 0.68, 0x1e1e22, Math.PI], [-0.12, 0.72, 0xb8322c, 2.9], [0.18, 0.7, 0x1e1e22, 3.2], [0.26, 0.74, 0x6a3a8a, 3.0], [0.02, 0.84, 0x2a2a2e, 0.2]] as number[][]) figure(p, x, z, c, r);
  } else {
    sink(0.02);
    // la salle sous sa coque d'aluminium, posée en biais sur un socle blanc
    p.box(1.3, 0.42, 0.9, 0, 0.02, -0.3, C.white);
    p.add(new THREE.CylinderGeometry(0.5, 0.5, 1.4, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 1), 0, 0.44, -0.3, 0xc8ccd2);
    for (let k = 0; k < 7; k++) p.add(new THREE.TorusGeometry(0.5, 0.006, 3, 12, Math.PI).rotateY(Math.PI / 2).scale(1, 0.55, 1), -0.6 + k * 0.2, 0.44, -0.3, 0xa8aeb6);
    // foyer vitré, auvent, enseigne lumineuse
    p.box(1.4, 0.3, 0.3, 0, 0.02, 0.32, C.glass, 0, true);
    for (let k = 0; k <= 10; k++) p.box(0.01, 0.3, 0.012, -0.7 + k * 0.14, 0.02, 0.475, C.metal);
    dressBack(p, 4, 0, -0.3, 1.3, 0.9, 0.02, 0.44, 79, 2, 0);
    p.box(1.5, 0.025, 0.46, 0, 0.32, 0.36, C.white);
    p.box(0.62, 0.08, 0.02, 0, 0.35, 0.6, 0x2a2a2e);
    for (let k = 0; k < 7; k++) p.box(0.05, 0.04, 0.006, -0.2 + k * 0.066, 0.37, 0.612, 0xcfe8ff, 0, true);
    for (const [x, c] of [[-0.55, 0xd84a3e], [0.55, 0xf2c23a]] as [number, number][]) p.box(0.14, 0.26, 0.008, x, 0.04, 0.481, c);
    // parvis : arbres, bancs, passants qui entrent
    for (const s of [-1, 1]) { tree(p, s * 0.78, 0.78, 1.2); p.box(0.22, 0.03, 0.07, s * 0.5, 0.05, 0.8, C.wood); }
    for (const [x, z, c] of [[-0.2, 0.7, 0xd8786c], [0.05, 0.62, 0x3a6ab8], [0.25, 0.76, 0xf2c23a]] as [number, number, number][]) figure(p, x, z, c, Math.PI);
    // la cage de scène qui dépasse de la coque, son bardage sombre et sa ventilation
    p.box(0.6, 0.86, 0.3, 0, 0.02, -0.72, 0x5d6878);
    for (let k = 0; k < 9; k++) p.box(0.008, 0.86, 0.304, -0.26 + k * 0.065, 0.02, -0.72, 0x4a5462);
    p.box(0.62, 0.02, 0.32, 0, 0.88, -0.72, 0x3c4450); hvac(p, 0.12, 0.9, -0.74, 0.14);
    // spots sous l'auvent, mâts aux drapeaux qui flottent sur le côté, colonne d'affiches
    for (let k = 0; k < 8; k++) p.box(0.03, 0.006, 0.03, -0.63 + k * 0.18, 0.314, 0.54, 0xfff1c9, 0, true);
    [0xd84a3e, 0xf2c23a, 0x3a6ab8].forEach((c, k) => {
      const z = -0.3 + k * 0.2;
      p.cyl(0.006, 0.008, 0.72, 5, -0.86, 0.02, z, C.metal);
      sway([-0.86, 0, z], [0, 1, 0], 0.4, 1.1).box(0.004, 0.1, 0.14, 0, 0.6, 0.07, c);
    });
    p.cyl(0.05, 0.05, 0.24, 10, -0.86, 0.02, 0.48, 0x2e5a3e); p.cyl(0.052, 0.052, 0.13, 10, -0.86, 0.07, 0.48, 0xf2e2b8);
    for (const [a, c] of [[0.4, 0xd84a3e], [1.4, 0x3a6ab8], [-0.6, 0xf2c23a]]) p.box(0.04, 0.09, 0.004, -0.86 + Math.sin(a) * 0.053, 0.09, 0.48 + Math.cos(a) * 0.053, c, a);
    p.sphere(0.052, -0.86, 0.26, 0.48, 0x2e5a3e, 0, 0.6);
    // dans le foyer : les lustres allumés, le grand escalier, le bar, le public de l'entracte
    for (const x of [-0.4, 0, 0.4]) { p.cyl(0.002, 0.002, 0.06, 3, x, 0.26, 0.32, 0x8a8f96); p.add(new THREE.OctahedronGeometry(0.035, 0), x, 0.24, 0.32, 0xfff1c9, 0, true); }
    for (let k = 0; k < 6; k++) p.box(0.3 - k * 0.02, 0.025, 0.04, 0.42, 0.02 + k * 0.025, 0.24 + k * 0.03, k % 2 ? 0xb8322c : 0xa82a24);
    p.box(0.3, 0.07, 0.06, -0.42, 0.02, 0.22, 0x3a2a22); p.box(0.32, 0.01, 0.07, -0.42, 0.09, 0.22, 0xd8c8a0);
    for (const [x, z, c, r] of [[-0.5, 0.3, 0x2a2a2e, 0.3], [-0.36, 0.33, 0x8a2a4a, -0.4], [0.0, 0.38, 0xd8b04a, -2.4]] as number[][]) figure(p, x, z, c, r, false, 0x2a2420, 'idle', 0.02);
    // le tapis rouge jusqu'à la rue, ses potelets dorés et leurs cordons, les photographes et leurs flashs
    p.box(0.22, 0.004, 0.42, 0, 0.022, 0.68, 0xb8322c);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) { p.cyl(0.006, 0.01, 0.07, 4, s * 0.14, 0.02, 0.52 + k * 0.11, C.gold); p.box(0.016, 0.012, 0.016, s * 0.14, 0.09, 0.52 + k * 0.11, C.gold); }
      for (let k = 0; k < 3; k++) p.add(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 3).rotateX(Math.PI / 2), s * 0.14, 0.075, 0.575 + k * 0.11, 0x8a1a1a);
      figure(p, s * 0.24, 0.64, 0x2a2a2e, s > 0 ? -Math.PI / 2 : Math.PI / 2, false, 0x4a3426, 'idle', 0.02);
      p.box(0.025, 0.02, 0.02, s * 0.215, 0.15, 0.64, 0x1e1e22); p.box(0.012, 0.012, 0.004, s * 0.2, 0.17, 0.64, 0xffffff, 0, true);
    }
    // la terrasse sur le toit du foyer : bacs plantés, guirlande de lampions, gens qui prennent l'air
    for (const x of [-0.6, -0.2, 0.2, 0.6]) { p.box(0.1, 0.04, 0.06, x, 0.345, 0.52, 0x9a968e); p.sphere(0.04, x, 0.4, 0.52, 0x6fa85a, 0, 0.8); }
    for (let k = 0; k < 10; k++) p.box(0.012, 0.012, 0.012, -0.63 + k * 0.14, 0.42 - Math.abs(Math.sin(k * 1.57)) * 0.02, 0.55, BULBS[k % BULBS.length], 0, true);
    figure(p, -0.4, 0.45, 0x6a3a8a, 0.4, false, 0xc8a070, 'idle', 0.345);
    // les projecteurs au pied de la coque, qui l'éclairent la nuit
    for (const s of [-1, 1]) for (const z of [-0.55, -0.1]) { p.box(0.025, 0.02, 0.03, s * 0.74, 0.02, z, 0x3c3c40); p.box(0.004, 0.006, 0.024, s * 0.727, 0.034, z, 0xfff1c9, 0, true); }
    // sculpture de l'anneau rouge sur son socle, le taxi qui dépose, les spectateurs qui arrivent
    p.box(0.1, 0.05, 0.1, -0.6, 0.02, 0.6, 0xd8d6d0); p.add(new THREE.TorusGeometry(0.07, 0.018, 6, 16), -0.6, 0.15, 0.6, 0xd84a3e, 0.6);
    car(p, 0.0, 0.88, Math.PI / 2, 0x2a2a2e, 0.02); p.box(0.04, 0.02, 0.06, 0.0, 0.145, 0.88, 0xfff4b0, 0, true);
    for (const [x, z, c, r] of [[-0.42, 0.66, 0x6a3a8a, 2.8], [-0.34, 0.72, 0x1e1e22, 3.3], [0.42, 0.64, 0xb8322c, -2.8], [0.2, 0.9, 0xf2ead8, 2.2]] as number[][]) figure(p, x, z, c, r);
  }
}

/**
 * Acropole (3 × 3) : le rocher calcaire et ses strates, buissons et éboulis au pied, oliviers ; le mur d'enceinte, l'escalier où
 * monte une procession, les propylées et leurs torches, le temple d'Athéna Niké sur son bastion ; le grand temple de marbre
 * (métopes peintes, frontons sculptés), l'Érechthéion et son portique des caryatides, l'olivier sacré, le grand autel et son
 * feu, Athéna Promachos, statues votives et visiteurs ; projecteurs la nuit à l'époque moderne
 */
function acropolis(p: Parts, age: number) {
  const rock = 0xc9b18a, rockDark = 0xa8906a, marble = 0xf2ead8, top = 0.34, cz = -0.05, bronze = 0x8a6a3a;
  const robes = [0xf2ead8, 0xd8786c, 0x86c4b8, 0xe8c66a, 0xc8a0d8];
  // tablier d'éboulis et de terre sèche au pied du rocher, cailloux, touffes et buissons
  p.cyl(1.4, 1.4, 0.012, 18, 0, 0, 0, 0xbfae8a);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + hash2(i, 1, 72) * 0.2, r = 1.33 + hash2(i, 2, 72) * 0.05;
    if (Math.cos(a) > 0.86) continue;
    p.add(new THREE.DodecahedronGeometry(0.025 + hash2(i, 3, 72) * 0.03, 0), Math.sin(a) * r, 0.012, Math.cos(a) * r, dark(rock, 0.8 + hash2(i, 4, 72) * 0.2), a);
  }
  // le rocher : socle plus large, flancs abrupts, une strate plus sombre, blocs éboulés (sauf devant l'escalier)
  p.cyl(1.32, 1.38, 0.1, 13, 0, 0.012, cz, rockDark, false, 0.2);
  p.cyl(1.2, 1.32, top - 0.1, 11, 0, 0.11, cz, rock);
  p.cyl(1.285, 1.29, 0.03, 11, 0, 0.18, cz, dark(rock, 0.84));
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.2, r = 1.3 + hash2(i, 3, 71) * 0.06;
    if (Math.cos(a) > 0.8) continue;
    p.add(new THREE.DodecahedronGeometry(0.1 + hash2(i, 5, 71) * 0.07, 0).scale(1, 0.75, 1), Math.sin(a) * r, 0.07, cz + Math.cos(a) * r, dark(rock, 0.86 + hash2(i, 7, 71) * 0.16), a);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.5, r = 1.27;
    if (Math.cos(a) > 0.75) continue;
    p.sphere(0.04 + hash2(i, 9, 73) * 0.03, Math.sin(a) * r, 0.22 + hash2(i, 8, 73) * 0.08, cz + Math.cos(a) * r, i % 2 ? 0x8aa86a : 0x9fb57a, 0, 0.75);
  }
  // oliviers et cyprès au pied du rocher
  for (const [x, z] of [[-1.28, 1.15], [1.3, -1.25], [-1.32, -0.95]]) { p.add(new THREE.CylinderGeometry(0.014, 0.022, 0.12, 5), x, 0.07, z, C.wood, 0, false, 0.25); p.sphere(0.1, x + 0.03, 0.17, z, 0x9fb58a, 0, 0.65); p.sphere(0.06, x - 0.06, 0.15, z + 0.04, 0x8aa87a, 0, 0.7); }
  for (const [x, z] of [[1.3, 1.25], [-1.3, -1.3], [-0.55, 1.33], [0.55, 1.33], [1.36, 0.3]]) cypress(p, x, z, 0.32);
  // le dessus : dallage et ses joints
  p.cyl(1.18, 1.18, 0.012, 11, 0, top + 0.012, cz, 0xe6dccb);
  const py = top + 0.024;
  for (let i = 0; i < 9; i++) { const z = -0.85 + i * 0.2, hw = Math.sqrt(Math.max(0, 1.08 * 1.08 - (z - cz) * (z - cz))); p.box(2 * hw, 0.003, 0.006, 0, py, z, 0xd6cab4); }
  // le mur d'enceinte, ouvert devant les propylées
  const ap = 1.18 * Math.cos(Math.PI / 11), len = 2 * 1.18 * Math.sin(Math.PI / 11);
  for (let i = 0; i < 11; i++) {
    const t = ((i + 0.5) / 11) * Math.PI * 2;
    if (Math.cos(t) > 0.8) continue;
    p.box(len * 1.02, 0.08, 0.05, Math.sin(t) * ap, top + 0.012, cz + Math.cos(t) * ap, 0xd8cdb8, t);
    p.box(len * 1.02, 0.012, 0.06, Math.sin(t) * ap, top + 0.092, cz + Math.cos(t) * ap, 0xe9e2d4, t);
  }
  // l'escalier monumental et sa procession (porteurs d'offrandes, un bœuf blanc)
  for (let k = 0; k < 8; k++) p.box(0.52, (k + 1) * 0.043, 0.06, 0, 0.012, 1.38 - k * 0.05, k % 2 ? 0xe0d6c4 : 0xe9e2d4);
  for (const sd of [-1, 1]) p.box(0.04, 0.36, 0.42, sd * 0.28, 0.012, 1.2, 0xd8cdb8);
  [[-0.1, 1], [0.08, 3], [-0.06, 5], [0.1, 6]].forEach(([x, k], i) => actor(p, x, 0.012 + (k + 1) * 0.043, 1.38 - k * 0.05, Math.PI, robes[i % robes.length]));
  p.box(0.05, 0.05, 0.1, 0.1, 0.012 + 3 * 0.043, 1.27, C.white); p.box(0.03, 0.03, 0.03, 0.1, 0.052 + 3 * 0.043, 1.2, C.white);
  // les propylées : six colonnes, fronton tourné vers la ville, deux ailes couvertes, torches de part et d'autre
  for (let i = 0; i < 6; i++) column(p, -0.3 + i * 0.12, 0.95, 0.26, py, 0.022);
  p.box(0.74, 0.04, 0.16, 0, py + 0.26, 0.92, marble);
  p.gable(0.16, 0.08, 0.76, 0, py + 0.3, 0.92, marble, Math.PI / 2);
  for (const sd of [-1, 1]) {
    p.box(0.26, 0.22, 0.2, sd * 0.52, py, 0.86, 0xe9e2d4);
    roof(p, sd * 0.52, py + 0.22, 0.86, { w: 0.26, d: 0.2, h: 0.06, color: C.terracotta, wall: marble, tiles: true, ov: 0.02 });
    p.cyl(0.008, 0.01, 0.16, 5, sd * 0.36, py, 1.02, C.darkwood); p.cone(0.018, 0.04, 5, sd * 0.36, py + 0.16, 1.02, C.flame, true);
  }
  // le temple d'Athéna Niké, sur son bastion à droite des propylées
  p.box(0.22, 0.03, 0.16, 0.7, py, 0.58, marble);
  for (const x of [0.62, 0.67, 0.73, 0.78]) column(p, x, 0.65, 0.14, py + 0.03, 0.011);
  p.box(0.16, 0.12, 0.1, 0.7, py + 0.03, 0.54, 0xe9e2d4);
  roof(p, 0.7, py + 0.17, 0.57, { w: 0.15, d: 0.22, h: 0.05, color: C.terracotta, wall: marble, tiles: true, ry: Math.PI / 2, ov: 0.02 });
  // le grand temple, long côté vers la ville : métopes peintes en bleu et rouge, frontons sculptés, porte de la cella
  greekTemple(p, -0.2, py, -0.35, 1.2, 0.6, 0.3, 13, 6);
  const fy = py + 0.075 + 0.3 + 0.042;
  for (let i = 0; i < 24; i++) for (const sd of [-1, 1]) p.box(0.022, 0.024, 0.004, -0.73 + i * 0.046, fy, -0.35 + sd * 0.302, i % 2 ? 0x3a5a9a : 0xb8443a);
  for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) {
    const zz = -0.35 + (i - 2) * 0.08, h = 0.06 - Math.abs(i - 2) * 0.017;
    p.box(0.012, h, 0.03, -0.2 + sd * 0.605, fy + 0.04, zz, i === 2 ? C.gold : 0xf8f4ea);
  }
  p.box(0.012, 0.14, 0.08, 0.205, py + 0.075, -0.35, 0x4a3a2c);
  // l'Érechthéion et son portique des caryatides
  p.box(0.36, 0.22, 0.26, 0.72, py, -0.52, 0xe9e2d4);
  roof(p, 0.72, py + 0.22, -0.52, { w: 0.38, d: 0.28, h: 0.07, color: C.terracotta, wall: marble, tiles: true, ov: 0.02 });
  for (let i = 0; i < 4; i++) column(p, 0.94, -0.62 + i * 0.065, 0.22, py, 0.014);
  p.box(0.2, 0.06, 0.1, 0.66, py, -0.33, marble);
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 0.04;
    p.cyl(0.011, 0.016, 0.11, 6, x, py + 0.06, -0.31, marble);
    p.sphere(0.012, x, py + 0.18, -0.31, marble);
    p.box(0.026, 0.012, 0.026, x, py + 0.19, -0.31, 0xe6dccb);
  }
  p.box(0.22, 0.025, 0.12, 0.66, py + 0.2, -0.33, marble);
  // l'olivier sacré, noueux
  p.add(new THREE.CylinderGeometry(0.014, 0.022, 0.12, 5), 0.62, py + 0.06, -0.14, C.wood, 0, false, 0.2);
  p.sphere(0.085, 0.64, py + 0.16, -0.14, 0x9fb58a, 0, 0.65); p.sphere(0.05, 0.57, py + 0.14, -0.1, 0x8aa87a, 0, 0.7);
  // le grand autel, son feu, deux prêtres
  p.box(0.16, 0.05, 0.1, 0.0, py, 0.22, marble); p.box(0.18, 0.012, 0.12, 0.0, py + 0.05, 0.22, 0xe6dccb);
  p.cone(0.03, 0.06, 5, 0.0, py + 0.062, 0.22, C.flame, true); smoke(0, py + 0.14, 0.22, 1);
  actor(p, -0.12, py, 0.24, Math.PI / 2, C.white, 0xe8b894); actor(p, 0.12, py, 0.2, -Math.PI / 2, 0xe8c66a, 0xe8b894);
  // Athéna Promachos : bouclier, lance à pointe dorée, cimier rouge
  p.box(0.1, 0.1, 0.1, 0.36, py, 0.4, marble);
  p.cyl(0.02, 0.032, 0.2, 6, 0.36, py + 0.1, 0.4, bronze);
  p.sphere(0.022, 0.36, py + 0.32, 0.4, bronze);
  p.cone(0.012, 0.04, 4, 0.36, py + 0.34, 0.4, 0xd84a3e);
  p.add(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 10).rotateX(Math.PI / 2), 0.33, py + 0.2, 0.43, bronze);
  p.cyl(0.004, 0.004, 0.36, 4, 0.4, py + 0.1, 0.4, bronze); p.cone(0.008, 0.03, 4, 0.4, py + 0.46, 0.4, C.gold);
  // statues votives sur leurs socles, le long de la voie sacrée ; des visiteurs
  for (const [x, z, c] of [[-0.35, 0.55, marble], [-0.55, 0.42, bronze], [0.2, 0.6, marble], [-0.75, 0.22, bronze]] as number[][]) {
    p.box(0.06, 0.06, 0.06, x, py, z, 0xe6dccb); p.cyl(0.012, 0.018, 0.08, 6, x, py + 0.06, z, c); p.sphere(0.014, x, py + 0.155, z, c);
  }
  [[-0.1, 0.62, 0.3], [0.05, 0.45, 2.4], [-0.45, 0.15, 1.2], [0.5, 0.1, 3.6], [-0.95, 0.15, 0.8]].forEach(([x, z, r], i) => actor(p, x, py, z, r, robes[(i + 2) % robes.length]));
  if (age >= 4) for (const [x, z] of [[-1.25, 0.6], [1.25, 0.6], [0, -1.38]]) floodlight(p, x, z, 0.12);
}

/** Étal de marché : table sur tréteaux, denrées de couleur dessus, marchand derrière (face à +z) */
function stall(p: Parts, x: number, z: number, goods: number[], seller: number, w = 0.26) {
  p.box(w, 0.012, 0.12, x, 0.08, z, C.wood);
  for (const d of [-1, 1]) p.box(0.012, 0.06, 0.1, x + d * (w / 2 - 0.02), 0.02, z, C.darkwood);
  for (let i = 0; i < 6; i++) p.sphere(0.017, x - w / 2 + 0.03 + (i % 3) * ((w - 0.06) / 2), 0.106, z - 0.025 + Math.floor(i / 3) * 0.05, goods[i % goods.length], 0, 0.85);
  figure(p, x, z - 0.11, seller, 0);
}

/** Auvent de toile rayée, penché vers +z, sur deux perches */
function awning(p: Parts, x: number, z: number, w: number, a: number, b: number, y = 0.26) {
  for (const d of [-1, 1]) p.box(0.01, y, 0.01, x + d * (w / 2 - 0.01), 0.02, z + 0.08, C.darkwood);
  const n = Math.max(3, Math.round(w / 0.06));
  for (let i = 0; i < n; i++) p.add(new THREE.BoxGeometry(w / n, 0.008, 0.2), x - w / 2 + (i + 0.5) * (w / n), y + 0.02, z, i % 2 ? a : b, 0, false, 0, 0.3);
}

/**
 * Forum (2 × 2), qui devient le marché du village : forum romain (basilique, portiques et leurs boutiques, tribune aux
 * harangues et son public, fontaine, colonne triomphale, arc, statue équestre, charrette d'amphores) ; halle du marché à
 * charpente au Moyen Âge (étals sous le grand toit, croix du marché, auvents rayés) ; halles de fer et de verre à l'âge
 * industriel ; marché couvert sous une toiture en vagues à l'époque moderne (étals de cagettes, camion-restaurant, parasols)
 */
function forum(p: Parts, age: number) {
  const trav = 0xe6dccb, marble = 0xf2ead8, bronze = 0x8a6a3a;
  const fruit = [0xf2a03a, 0xd84a3e, 0x8ab84a, 0xf2d24a], folk = [0xb8443a, 0x3a5a9a, 0x6a8a4a, 0xd8a03a, 0x8a5a8a, 0xe8dcc0];
  if (age <= 1) {
    sink(0.02);
    for (let i = 0; i < 30; i++) p.box(0.25, 0.004, 0.17, -0.62 + (i % 6) * 0.25, 0.02, -0.12 + Math.floor(i / 6) * 0.18, dark(trav, 0.9 + hash2(i, 1, 81) * 0.1));
    // la basilique au fond : nef haute, colonnade, fronton au milieu, trois portes
    p.box(1.5, 0.3, 0.42, 0, 0.02, -0.62, 0xe9e2d4);
    p.box(1.5, 0.12, 0.22, 0, 0.32, -0.62, 0xe9e2d4);
    for (let k = 0; k < 8; k++) p.box(0.06, 0.05, 0.01, -0.63 + k * 0.18, 0.36, -0.506, 0x5a4a3a);
    roof(p, 0, 0.44, -0.62, { w: 1.52, d: 0.24, h: 0.08, color: C.terracotta, wall: marble, tiles: true, ov: 0.03 });
    for (const x of [-0.34, 0, 0.34]) p.box(0.08, 0.17, 0.01, x, 0.02, -0.405, 0x5a4a3a);
    for (let i = 0; i < 9; i++) column(p, -0.68 + i * 0.17, -0.38, 0.3, 0.02, 0.022);
    p.box(1.5, 0.04, 0.08, 0, 0.32, -0.38, marble);
    p.gable(0.08, 0.09, 0.42, 0, 0.36, -0.38, marble, Math.PI / 2);
    // portiques de part et d'autre : boutiques sous l'abri, tentures entre les colonnes, marchands derrière leurs comptoirs
    for (const s of [-1, 1]) {
      for (const z of [-0.2, 0.05, 0.3, 0.55]) column(p, s * 0.62, z, 0.32, 0.02, 0.025);
      p.box(0.04, 0.32, 0.92, s * 0.86, 0.02, 0.18, 0xe9e2d4);
      tiledShed(p, s * 0.72, 0.37, 0.18, 0.3, 0.94, s * 0.25, true);
      [-0.08, 0.18, 0.42].forEach((z, j) => {
        p.box(0.1, 0.06, 0.16, s * 0.74, 0.02, z, C.wood);
        for (let i = 0; i < 4; i++) p.sphere(0.017, s * 0.74 + (i % 2 ? 0.025 : -0.025), 0.095, z - 0.04 + Math.floor(i / 2) * 0.06, fruit[(i + j) % fruit.length], 0, 0.85);
        figure(p, s * 0.82, z, folk[(j + (s > 0 ? 3 : 0)) % folk.length], -s * Math.PI / 2);
      });
      for (const z of [0.075, 0.425]) p.box(0.006, 0.07, 0.2, s * 0.62, 0.24, z, s > 0 ? 0xb8443a : 0xd8a03a);
      p.cyl(0.02, 0.014, 0.06, 6, s * 0.76, 0.02, 0.62, 0xc8643a);
    }
    // la tribune aux harangues, ses éperons de navires, l'orateur et son public
    p.box(0.42, 0.1, 0.16, 0, 0.02, 0.12, marble);
    for (const x of [-0.15, -0.05, 0.05, 0.15]) p.add(new THREE.ConeGeometry(0.02, 0.06, 4).rotateX(Math.PI / 2), x, 0.07, 0.22, bronze);
    actor(p, 0, 0.12, 0.1, 0, 0xf2ead8);
    p.box(0.06, 0.012, 0.036, 0, 0.18, 0.1, 0xb8443a);
    for (const [x, z, c] of [[-0.2, 0.32, 0xf2ead8], [-0.07, 0.36, 0xe9e2d4], [0.07, 0.33, 0xf2ead8], [0.2, 0.37, 0xc8a0d8], [-0.13, 0.47, 0xf2ead8], [0.13, 0.48, 0xd8786c]] as number[][]) figure(p, x, z, c, Math.PI);
    // fontaine
    p.cyl(0.09, 0.1, 0.05, 12, 0.22, 0.02, -0.14, marble); p.add(new THREE.TorusGeometry(0.088, 0.008, 3, 12).rotateX(Math.PI / 2), 0.22, 0.07, -0.14, MARBLE);
    waterPool(p, 0.22, 0.072, -0.14, 0.08, 12); p.cyl(0.012, 0.018, 0.1, 6, 0.22, 0.02, -0.14, marble); waterJet(p, 0.22, 0.12, -0.14, 0.06);
    // colonne triomphale à frise en spirale, sa statue
    p.box(0.11, 0.08, 0.11, 0.45, 0.02, 0.72, marble);
    for (let k = 0; k < 8; k++) p.cyl(0.035, 0.035, 0.06, 8, 0.45, 0.1 + k * 0.06, 0.72, k % 2 ? 0xe9e2d4 : 0xdcd2bf, false, k * 0.4);
    p.box(0.09, 0.02, 0.09, 0.45, 0.58, 0.72, marble);
    p.cyl(0.014, 0.02, 0.07, 6, 0.45, 0.6, 0.72, bronze); p.sphere(0.016, 0.45, 0.69, 0.72, bronze);
    // arc de triomphe à l'entrée
    for (const s of [-1, 1]) p.box(0.1, 0.32, 0.12, -0.45 + s * 0.12, 0.02, 0.74, marble);
    p.box(0.36, 0.1, 0.12, -0.45, 0.32, 0.74, marble);
    p.add(new THREE.TorusGeometry(0.07, 0.014, 4, 10, Math.PI), -0.45, 0.25, 0.8, 0xe6dccb);
    for (let k = 0; k < 5; k++) p.box(0.03, 0.025, 0.006, -0.53 + k * 0.04, 0.36, 0.802, 0x5a4a3a);
    p.box(0.16, 0.05, 0.06, -0.45, 0.42, 0.74, bronze);
    // statue équestre
    p.box(0.12, 0.1, 0.2, -0.5, 0.02, 0.2, marble);
    p.box(0.05, 0.06, 0.15, -0.5, 0.18, 0.2, bronze);
    for (const [dx, dz] of [[-0.018, -0.05], [0.018, -0.05], [-0.018, 0.05], [0.018, 0.05]]) p.box(0.014, 0.06, 0.014, -0.5 + dx, 0.12, 0.2 + dz, bronze);
    p.box(0.03, 0.05, 0.035, -0.5, 0.22, 0.27, bronze);
    p.box(0.035, 0.07, 0.03, -0.5, 0.24, 0.19, bronze); p.sphere(0.016, -0.5, 0.33, 0.19, bronze);
    // la charrette d'amphores et son âne
    p.box(0.18, 0.05, 0.1, 0.12, 0.05, 0.8, C.wood);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.015, 8).rotateX(Math.PI / 2), 0.12, 0.04, 0.8 + s * 0.058, C.darkwood);
    for (let i = 0; i < 3; i++) p.add(new THREE.CylinderGeometry(0.018, 0.012, 0.08, 7).rotateZ(Math.PI / 2), 0.12, 0.12, 0.77 + i * 0.03, 0xc8643a);
    p.box(0.1, 0.05, 0.04, 0.3, 0.06, 0.8, 0x8a8278); for (const [dx, dz] of [[-0.03, -0.012], [-0.03, 0.012], [0.03, -0.012], [0.03, 0.012]]) p.box(0.01, 0.05, 0.01, 0.3 + dx, 0.012, 0.8 + dz, 0x6a645c);
    p.box(0.04, 0.04, 0.03, 0.37, 0.1, 0.8, 0x8a8278);
    for (const [x, z, c, r] of [[-0.2, -0.2, 0xf2ead8, 0], [0.32, 0.56, 0xe9e2d4, 2.6], [-0.15, 0.66, 0xd8a03a, 0.6]] as number[][]) figure(p, x, z, c, r);
    for (const s of [-1, 1]) cypress(p, s * 0.84, 0.84, 0.26);
  } else if (age === 2) {
    sink(0.02);
    for (let i = 0; i < 40; i++) p.box(0.14, 0.004, 0.1, -0.78 + (i % 8) * 0.22 + (Math.floor(i / 8) % 2) * 0.11, 0.02, 0.3 + Math.floor(i / 8) * 0.13, dark(0xcdbf9f, 0.88 + hash2(i, 3, 85) * 0.12));
    // la halle : poteaux de chêne sur dés de pierre, entraits et liens, grand toit de tuiles brunes
    const xs = [-0.66, -0.22, 0.22, 0.66], zs = [-0.72, -0.36, 0.0];
    for (const x of xs) for (const z of zs) {
      p.box(0.07, 0.05, 0.07, x, 0.02, z, C.stone);
      p.box(0.045, 0.3, 0.045, x, 0.07, z, C.darkwood);
      for (const d of [-1, 1]) p.add(new THREE.BoxGeometry(0.12, 0.016, 0.016), x + d * 0.05, 0.32, z, C.darkwood, 0, false, d * 0.7);
    }
    for (const z of zs) p.box(1.42, 0.03, 0.035, 0, 0.36, z, C.darkwood);
    for (const x of xs) p.box(0.035, 0.03, 0.78, x, 0.39, -0.36, C.darkwood);
    roof(p, 0, 0.42, -0.36, { w: 1.5, d: 0.92, h: 0.46, color: 0x9a5a44, wall: C.wood, courses: true, ov: 0.08 });
    // sous la halle : étals de blé, fromages, choux, pains, draps ; sacs empilés près des poteaux
    [[-0.44, -0.52, [0xf2e2a8, 0xe8d088]], [0, -0.52, [0xf2d24a, 0xe8c66a]], [0.44, -0.52, [0x8ab84a, 0x6a9a3a]], [-0.44, -0.16, [0xb8804a, 0xc8945a]], [0, -0.16, [0xb8443a, 0x3a5a9a, 0xe8dcc0]], [0.44, -0.16, [0xd84a3e, 0xf2a03a]]]
      .forEach(([x, z, g], i) => stall(p, x as number, z as number, g as number[], folk[i % folk.length]));
    for (const [x, z] of [[-0.6, -0.62], [0.6, -0.3], [-0.26, 0.04]]) for (let k = 0; k < 3; k++) p.sphere(0.03, x + (k % 2) * 0.04, 0.04 + (k > 1 ? 0.04 : 0), z + (k === 1 ? 0.03 : 0), 0xd8c49a, 0, 0.8);
    // fanions tendus devant la halle
    { const f = sway([0, 0.345, 0.02], [1, 0, 0], 0.3, 1.1); for (let i = 0; i < 12; i++) f.add(new THREE.ConeGeometry(0.018, 0.045, 3).rotateX(Math.PI), -0.62 + i * 0.113, -0.025, 0, [0xb8443a, 0xe8c66a, 0x3a5a9a][i % 3]); }
    // la place : croix du marché sur ses marches, étals sous auvents rayés, cageots de poules, tonneaux, chalands
    p.box(0.18, 0.03, 0.18, 0, 0.02, 0.55, C.stone); p.box(0.13, 0.03, 0.13, 0, 0.05, 0.55, C.stone);
    p.cyl(0.015, 0.02, 0.24, 6, 0, 0.08, 0.55, C.stone); p.box(0.08, 0.016, 0.016, 0, 0.28, 0.55, C.stone);
    for (const [x, a, b, g] of [[-0.55, 0xb8443a, 0xf2ead8, [0xd84a3e, 0x8ab84a]], [0.55, 0x3a6ab8, 0xf2d24a, [0x9aa8b8, 0xc8d4dc]]] as [number, number, number, number[]][]) { awning(p, x, 0.5, 0.32, a, b); stall(p, x, 0.52, g, folk[x > 0 ? 1 : 4], 0.28); }
    for (let i = 0; i < 2; i++) { p.box(0.1, 0.06, 0.07, -0.3 + i * 0.11, 0.02, 0.8, C.wood); for (let k = 0; k < 2; k++) p.sphere(0.016, -0.32 + i * 0.11 + k * 0.03, 0.09, 0.8, C.white, 0, 0.8); }
    for (const x of [0.62, 0.72]) { p.cyl(0.035, 0.035, 0.08, 8, x, 0.02, 0.8, C.wood); for (const y of [0.035, 0.085]) p.cyl(0.037, 0.037, 0.008, 8, x, y, 0.8, C.darkwood); }
    for (const [x, z, c, r] of [[-0.22, 0.38, 0xb8443a, 2.8], [0.2, 0.34, 0x6a8a4a, 3.4], [0.14, 0.72, 0x3a5a9a, 0.4], [-0.1, 0.66, 0xd8a03a, 2.0], [0.3, 0.12, 0x8a5a8a, 1.0]] as number[][]) figure(p, x, z, c, r);
  } else if (age === 3) {
    sink(0.02);
    const iron = 0x3f6a5a, zinc = 0x7f8ea8, brick = 0xa8604e;
    // le pavillon : soubassement de brique, colonnes de fonte, verrières, toit de zinc et lanterneau vitré
    for (const [w, d, x, z] of [[1.44, 0.03, 0, 0.18], [1.44, 0.03, 0, -0.78], [0.03, 0.96, -0.72, -0.3], [0.03, 0.96, 0.72, -0.3]]) p.box(w, 0.08, d, x, 0.02, z, brick);
    for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) for (const z of [-0.78, -0.3, 0.18]) p.cyl(0.014, 0.018, 0.42, 6, x, 0.02, z, iron);
    p.box(1.42, 0.32, 0.008, 0, 0.1, 0.18, C.glass, 0, true);
    for (const x of [-0.72, 0.72]) p.box(0.008, 0.32, 0.96, x, 0.1, -0.3, C.glass, 0, true);
    for (let i = 0; i <= 8; i++) p.box(0.01, 0.32, 0.012, -0.72 + i * 0.18, 0.1, 0.186, iron);
    p.box(1.46, 0.025, 1.0, 0, 0.42, -0.3, iron);
    roof(p, 0, 0.445, -0.3, { w: 1.5, d: 1.04, h: 0.16, color: zinc, wall: iron, ov: 0.04, tiles: true });
    p.box(1.3, 0.1, 0.26, 0, 0.56, -0.3, C.glass, 0, true);
    for (let i = 0; i <= 10; i++) p.box(0.008, 0.1, 0.27, -0.65 + i * 0.13, 0.56, -0.3, iron);
    roof(p, 0, 0.66, -0.3, { w: 1.34, d: 0.3, h: 0.07, color: zinc, wall: iron, ov: 0.03 });
    // l'entrée : grande verrière en éventail, horloge, marquise de fonte
    archTop(p, 0, 0.42, 0.19, 0.2, C.glass, true);
    for (let i = 0; i < 5; i++) p.add(new THREE.BoxGeometry(0.006, 0.2, 0.006), 0, 0.42 + 0.1 * Math.cos((i - 2) * 0.6), 0.196, iron, 0, false, (i - 2) * 0.6);
    p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 14).rotateX(Math.PI / 2), 0, 0.5, 0.2, C.white);
    p.box(0.5, 0.012, 0.16, 0, 0.3, 0.27, iron); for (const s of [-1, 1]) p.cyl(0.008, 0.01, 0.28, 5, s * 0.23, 0.02, 0.34, iron);
    // devant : marchandes de fleurs, charrette de légumes et son cheval, réverbères, colonne Morris, chalands
    for (const [x, c] of [[-0.5, [0xf2a6c8, 0xf2d24a, 0xd84a3e]], [0.5, [0xf2ead8, 0xc8a0d8, 0xf2a03a]]] as [number, number[]][]) {
      for (let i = 0; i < 6; i++) { p.cyl(0.018, 0.014, 0.04, 6, x - 0.1 + (i % 3) * 0.1, 0.02, 0.42 + Math.floor(i / 3) * 0.08, C.terracotta); p.sphere(0.024, x - 0.1 + (i % 3) * 0.1, 0.075, 0.42 + Math.floor(i / 3) * 0.08, c[i % 3], 0, 0.8); }
      figure(p, x + 0.18, 0.46, x > 0 ? 0x3a5a9a : 0x8a3a3a, Math.PI);
    }
    p.box(0.2, 0.05, 0.1, -0.15, 0.06, 0.74, C.wood); for (let i = 0; i < 6; i++) p.sphere(0.02, -0.22 + (i % 3) * 0.07, 0.13, 0.72 + Math.floor(i / 3) * 0.04, [0x8ab84a, 0xf2a03a, 0xd84a3e][i % 3], 0, 0.85);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 8).rotateX(Math.PI / 2), -0.15, 0.045, 0.74 + s * 0.058, C.darkwood);
    p.box(0.06, 0.07, 0.16, 0.06, 0.08, 0.74, 0x7a5a48); p.box(0.04, 0.06, 0.05, 0.06, 0.13, 0.84, 0x7a5a48); for (const [dx, dz] of [[-0.02, -0.05], [0.02, -0.05], [-0.02, 0.05], [0.02, 0.05]]) p.box(0.012, 0.07, 0.012, 0.06 + dx, 0.012, 0.74 + dz, 0x5a4234);
    for (const s of [-1, 1]) lampPost(p, s * 0.8, 0.3);
    p.cyl(0.05, 0.05, 0.22, 10, 0.75, 0.02, 0.8, 0x3f6a4a); p.cyl(0.052, 0.052, 0.12, 10, 0.75, 0.07, 0.8, 0xf2e2b8); p.sphere(0.052, 0.75, 0.25, 0.8, 0x3f6a4a, 0, 0.6);
    for (const [x, z, c, r] of [[-0.3, 0.6, 0x3c3c48, 3.0], [0.28, 0.66, 0x8a3a3a, 0.4], [0.36, 0.3, 0x5a5a6a, 2.2]] as number[][]) figure(p, x, z, c, r);
    // crête de fonte et épis dorés au faîte du lanterneau, enseigne des halles au-dessus de la marquise
    for (let i = 0; i <= 12; i++) p.cone(0.008, 0.035, 4, -0.6 + i * 0.1, 0.735, -0.3, iron);
    for (const s of [-1, 1]) { p.cyl(0.006, 0.006, 0.08, 4, s * 0.67, 0.73, -0.3, iron); p.sphere(0.016, s * 0.67, 0.82, -0.3, C.gold); }
    p.box(0.34, 0.06, 0.012, 0, 0.345, 0.2, 0x2c4a3e); for (let k = 0; k < 6; k++) p.box(0.03, 0.03, 0.004, -0.125 + k * 0.05, 0.36, 0.208, C.gold);
    // de chaque côté, sous un auvent rayé : la poissonnière (glace et poissons), le fromager (meules), le boucher (jambons pendus)
    for (const s of [-1, 1]) {
      p.add(new THREE.BoxGeometry(0.16, 0.012, 0.8), s * 0.82, 0.3, -0.3, s > 0 ? 0xd84a3e : 0x3a6ab8, 0, false, s * 0.3);
      for (let k = 0; k < 8; k++) p.box(0.17, 0.014, 0.05, s * 0.82, 0.302, -0.65 + k * 0.1, k % 2 ? C.white : s > 0 ? 0xd84a3e : 0x3a6ab8, 0, false, s * 0.3);
      for (const z of [-0.68, 0.06]) p.cyl(0.006, 0.006, 0.28, 4, s * 0.9, 0.02, z, iron);
      p.box(0.12, 0.08, 0.66, s * 0.82, 0.02, -0.3, C.wood);
    }
    p.box(0.1, 0.012, 0.3, -0.82, 0.1, -0.5, 0xe8f2f6); for (let k = 0; k < 6; k++) p.add(new THREE.IcosahedronGeometry(0.016, 0).scale(2.2, 0.6, 1), -0.82, 0.115, -0.62 + k * 0.05, 0x9aa8b4);
    for (let k = 0; k < 4; k++) p.cyl(0.03, 0.03, 0.03, 10, -0.82, 0.1, -0.12 + k * 0.07, 0xf2d26a);
    for (let k = 0; k < 4; k++) { p.cyl(0.002, 0.002, 0.08, 3, 0.86, 0.2, -0.6 + k * 0.08, 0x3a3030); p.add(new THREE.IcosahedronGeometry(0.022, 0).scale(1, 1.6, 1), 0.86, 0.18, -0.6 + k * 0.08, 0xb8644a); }
    for (let k = 0; k < 3; k++) p.box(0.06, 0.04, 0.05, 0.8, 0.1, -0.15 + k * 0.08, [0xd84a3e, 0xf2a03a, 0x8ab84a][k]);
    figure(p, -0.62, -0.4, 0xe8e2d4, -Math.PI / 2); figure(p, 0.62, -0.3, 0xf4f2ee, Math.PI / 2);
    // fontaine Wallace de fonte verte, chalands au panier, diable chargé de cageots
    p.cyl(0.05, 0.06, 0.04, 8, -0.84, 0.02, 0.78, 0x2e5a44); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; p.cyl(0.008, 0.008, 0.12, 4, -0.84 + Math.cos(a) * 0.03, 0.06, 0.78 + Math.sin(a) * 0.03, 0x2e5a44); }
    p.add(new THREE.SphereGeometry(0.05, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), -0.84, 0.18, 0.78, 0x2e5a44); p.sphere(0.012, -0.84, 0.24, 0.78, 0x2e5a44);
    for (const [x, z, c, r] of [[-0.05, 0.42, 0x6a4a8a, 0.3], [0.12, 0.88, 0xd8a03a, 2.8], [-0.45, 0.9, 0x5a7a4a, 0]] as number[][]) { figure(p, x, z, c, r); p.cyl(0.02, 0.016, 0.03, 6, x + 0.035 * Math.cos(r), 0.08, z - 0.035 * Math.sin(r), 0xc8a060); }
    p.box(0.08, 0.1, 0.06, 0.55, 0.02, 0.42, 0xb48a5e); p.box(0.07, 0.06, 0.05, 0.55, 0.12, 0.42, 0xa07a50); for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 8).rotateZ(Math.PI / 2), 0.55 + s * 0.045, 0.04, 0.46, 0x3c3c40);
  } else {
    sink(0.02);
    const steel = 0x9aa3ad;
    // la toiture en vagues sur ses poteaux d'acier, l'enseigne lumineuse sur sa rive
    for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) for (const z of [-0.78, 0.2]) p.cyl(0.012, 0.014, 0.44, 6, x, 0.02, z, steel);
    for (let i = 0; i < 5; i++) p.add(new THREE.BoxGeometry(0.38, 0.02, 1.16), -0.72 + i * 0.36, 0.48 + (i % 2) * 0.04, -0.29, i % 2 ? 0xd8c8a8 : 0xf2f0ea, 0, false, (i % 2 ? 1 : -1) * 0.11);
    p.box(0.5, 0.06, 0.012, 0, 0.42, 0.29, 0x2a2a2e); for (let k = 0; k < 6; k++) p.box(0.05, 0.035, 0.005, -0.15 + k * 0.06, 0.432, 0.298, 0xcfe8ff, 0, true);
    // sous la toiture : étals de cagettes colorées et leurs marchands
    for (const z of [-0.6, -0.25, 0.05]) for (const x of [-0.45, 0.05, 0.5]) {
      p.box(0.3, 0.06, 0.14, x, 0.02, z, C.white);
      for (let i = 0; i < 4; i++) { p.box(0.065, 0.025, 0.11, x - 0.105 + i * 0.07, 0.08, z, C.wood); p.box(0.055, 0.008, 0.1, x - 0.105 + i * 0.07, 0.105, z, fruit[(i + Math.round(x * 10) + Math.round(z * 10)) & 3]); }
      figure(p, x + 0.18, z - 0.06, folk[(Math.abs(Math.round(x * 10) + Math.round(z * 10)) + 2) % folk.length], Math.PI / 2);
    }
    // devant : camion-restaurant, tables sous parasols, arbres en bac, vélos, chalands et leurs sacs
    p.box(0.3, 0.16, 0.13, -0.55, 0.05, 0.6, 0xf2c23a); p.box(0.1, 0.1, 0.13, -0.36, 0.05, 0.6, 0xf2c23a); p.box(0.07, 0.05, 0.12, -0.33, 0.1, 0.6, 0xcfe2f0);
    p.box(0.18, 0.06, 0.006, -0.57, 0.12, 0.667, 0x2a2a2e, 0, true); p.add(new THREE.BoxGeometry(0.22, 0.008, 0.08), -0.57, 0.2, 0.7, 0xd84a3e, 0, false, 0, 0.4);
    for (const s of [-1, 1]) for (const z of [0.55, 0.65]) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.015, 8).rotateX(Math.PI / 2), -0.55 + s * 0.11, 0.035, z, 0x2a2a2e);
    for (const [x, c] of [[0.15, 0xd84a3e], [0.5, 0x3a6ab8]] as [number, number][]) { p.cyl(0.05, 0.05, 0.008, 10, x, 0.08, 0.66, C.white); p.cyl(0.006, 0.006, 0.08, 4, x, 0.02, 0.66, steel); p.cyl(0.005, 0.005, 0.28, 4, x, 0.02, 0.66, steel); p.cone(0.15, 0.07, 8, x, 0.26, 0.66, c); for (const d of [-1, 1]) p.box(0.04, 0.05, 0.04, x + d * 0.08, 0.02, 0.66, C.wood); }
    for (const s of [-1, 1]) { p.box(0.12, 0.08, 0.12, s * 0.8, 0.02, 0.82, 0x8a8a8a); tree(p, s * 0.8, 0.82, 1.0); }
    for (let i = 0; i < 3; i++) { p.add(new THREE.TorusGeometry(0.025, 0.004, 4, 10), 0.75, 0.045, 0.4 + i * 0.07, 0x2a2a2e, Math.PI / 2); p.add(new THREE.TorusGeometry(0.025, 0.004, 4, 10), 0.75, 0.045, 0.45 + i * 0.07, 0x2a2a2e, Math.PI / 2); }
    for (const [x, z, c, r] of [[-0.1, 0.42, 0xd8786c, 2.8], [0.3, 0.38, 0x3a6ab8, 3.4], [0.02, 0.78, 0x6a8a4a, 0.3], [-0.25, 0.3, 0xf2c23a, 1.6]] as number[][]) { figure(p, x, z, c, r); p.box(0.03, 0.04, 0.012, x + 0.035, 0.05, z, 0xe8dcc0, r); }
  }
}

/**
 * Sénat (2 × 2) : curie romaine de brique à fronton, portes de bronze, Victoire dorée et enseignes à l'aigle ; palais communal
 * à arcades et son beffroi à horloge au Moyen Âge ; puis palais à coupole et péristyle, jardin à la française, drapeaux et
 * projecteurs à l'époque moderne
 */
function senate(p: Parts, age: number) {
  const marble = 0xf2ead8;
  if (age <= 1) {
    sink(0.02);
    for (let i = 0; i < 12; i++) p.box(0.26, 0.004, 0.18, -0.38 + (i % 4) * 0.25, 0.02, 0.32 + Math.floor(i / 4) * 0.2, dark(0xe0d6c4, 0.9 + hash2(i, 2, 82) * 0.1));
    // la curie : haute salle de brique, façade enduite, fronton de tuiles, trois grandes baies, portes de bronze
    const brick = 0xc98a6a, stucco = 0xf0e4cc;
    p.box(0.9, 0.62, 0.8, 0, 0.02, -0.25, brick);
    for (const s of [-1, 1]) stones(p, s * 0.45, -0.25, 0.8, 0.02, 0.64, s * Math.PI / 2, dark(brick, 0.9), 0.45, 83 + s);
    p.box(0.92, 0.62, 0.014, 0, 0.02, 0.155, stucco);
    roof(p, 0, 0.64, -0.25, { w: 0.82, d: 0.94, h: 0.22, color: C.terracotta, wall: stucco, tiles: true, ry: Math.PI / 2, ov: 0.04 });
    for (const x of [-0.22, 0, 0.22]) { p.box(0.1, 0.13, 0.012, x, 0.4, 0.164, 0x5a4a3a); archTop(p, x, 0.53, 0.164, 0.05, 0x5a4a3a); }
    p.box(0.94, 0.03, 0.03, 0, 0.36, 0.17, marble);
    for (let k = 0; k < 4; k++) p.box(0.035, 0.03, 0.006, -0.06 + k * 0.04, 0.6, 0.164, 0x8a6a3a);
    p.box(0.2, 0.26, 0.02, 0, 0.1, 0.163, marble); p.box(0.16, 0.24, 0.014, 0, 0.1, 0.172, 0x9a7a44);
    p.box(0.004, 0.24, 0.016, 0, 0.1, 0.18, 0x6a5430);
    for (let k = 0; k < 4; k++) p.box(0.5 + k * 0.04, 0.025 * (4 - k), 0.05, 0, 0.02, 0.19 + k * 0.05, marble);
    // la Victoire dorée au sommet du fronton
    p.cone(0.02, 0.07, 5, 0, 0.86, 0.15, C.gold); p.sphere(0.014, 0, 0.94, 0.15, C.gold);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.05, 0.006, 0.025), s * 0.03, 0.9, 0.14, C.gold, 0, false, s * 0.5);
    // enseignes à l'aigle de part et d'autre des marches
    for (const s of [-1, 1]) {
      const x = s * 0.38;
      p.cyl(0.006, 0.008, 0.5, 5, x, 0.02, 0.42, C.darkwood);
      { const f = sway([x, 0.46, 0.425], [1, 0, 0], 0.18, 0.8); f.box(0.08, 0.1, 0.006, 0, -0.1, 0, TEAM_BANNER); f.box(0.08, 0.012, 0.008, 0, -0.006, 0, TEAM_B); }
      p.box(0.02, 0.025, 0.02, x, 0.52, 0.42, C.gold); for (const t of [-1, 1]) p.add(new THREE.BoxGeometry(0.04, 0.006, 0.016), x + t * 0.022, 0.545, 0.42, C.gold, 0, false, t * 0.5);
    }
    for (const s of [-1, 1]) { cypress(p, s * 0.76, -0.72, 0.3); tree(p, s * 0.76, 0.76, 0.9, 0x6f9f6a); }
    for (const [x, z, c, r] of [[-0.3, 0.62, 0xf2ead8, 0.3], [-0.18, 0.7, 0xf2ead8, 2.8], [0.3, 0.58, 0xe9e2d4, 3.6], [0.48, 0.74, 0xf2ead8, 1.4]] as number[][]) figure(p, x, z, c, r);
    // au pied de la curie : statues des grands hommes sur leurs socles, parterres le long des murs, muret qui ferme la
    // place côté rue, bancs de marbre
    for (const s of [-1, 1]) { statue(p, s * 0.62, 0.02, 0.3, s > 0 ? -0.6 : 0.6); parterre(p, s * 0.68, 0.02, -0.3, 0.2, 0.5, 790 + s); }
    for (const s of [-1, 1]) muret(p, s * 0.86, 0.88, s * 0.2, 0.88, 0.02);
    marbleBench(p, 0.55, 0.02, 0.55, Math.PI / 2); marbleBench(p, -0.55, 0.02, 0.55, Math.PI / 2);
    // la façade ordonnancée : pilastres à chapiteaux aux deux niveaux, fronton sculpté (le Sénat entre deux génies, les
    // fleuves allongés dans les angles), inscription dorée sous la corniche
    for (const [xs, y0, y1] of [[[-0.42, -0.14, 0.14, 0.42], 0.02, 0.36], [[-0.42, -0.11, 0.11, 0.42], 0.39, 0.62]] as [number[], number, number][])
      for (const x of xs) {
        p.add(slab(0.036, y1 - y0, 0.016, F_PZ | F_PX | F_NX), x, (y0 + y1) / 2, 0.168, marble);
        p.add(slab(0.05, 0.02, 0.024, F_PZ | F_PY | F_PX | F_NX), x, y1 - 0.01, 0.17, marble);
      }
    pediment(p, 0, 0.645, 0.16, 0.92, 0.2, marble, 0xe2d4b8);
    for (let k = 0; k < 9; k++) p.add(slab(0.022, 0.016, 0.004, F_PZ), -0.16 + k * 0.04, 0.38, 0.188, C.gold);
    // les côtés : hautes baies cintrées, corniche sous le toit, descentes d'eau aux angles, lierre au pied du mur
    for (const s of [-1, 1]) {
      wallWindows(p, s * 0.458, -0.25, 0.7, 0.36, s * Math.PI / 2, 3, 0.07, 0.14, marble, -1, true);
      p.add(slab(0.03, 0.025, 0.84, F_PY | (s > 0 ? F_PX : F_NX)), s * 0.46, 0.625, -0.25, marble);
      downpipe(p, s * 0.462, -0.64, 0.62, 0x8a6a4a, 0.02);
      ivy(p, s * 0.452, -0.25, 0.28, 0.5, s * Math.PI / 2, 795 + s);
    }
    // au dos : l'abside en hémicycle sous son toit de tuiles, ses baies, la porte de service ; jarres et bois pour l'hiver
    p.add(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 10, 1, false, Math.PI / 2, Math.PI), 0, 0.25, -0.65, brick);
    p.add(new THREE.CylinderGeometry(0.02, 0.25, 0.14, 10, 1, false, Math.PI / 2, Math.PI), 0, 0.55, -0.65, C.terracotta);
    for (const a of [-0.7, 0, 0.7]) wallWindows(p, Math.sin(Math.PI + a) * 0.222, -0.65 + Math.cos(Math.PI + a) * 0.222, 0.1, 0.28, Math.PI + a, 1, 0.045, 0.1, marble, -1, true);
    for (const s of [-1, 1]) { p.box(0.08, 0.17, 0.012, s * 0.33, 0.02, -0.656, 0x5a4a3a); p.add(slab(0.11, 0.02, 0.02, F_NZ | F_PY), s * 0.33, 0.2, -0.66, marble); }
    amphorae(p, 0.3, 0.02, -0.82, 2); amphorae(p, -0.36, 0.02, -0.8, 1);
    for (let k = 0; k < 4; k++) log(p, 0.16, 0.022, 0.52, 0.02 + (k > 2 ? 0.04 : 0), -0.84 + (k % 3) * 0.045, Math.PI / 2, 0x8a6a48);
  } else if (age === 2) {
    sink(0.02);
    // le palais communal : arcades au rez-de-chaussée, baies gothiques à l'étage, créneaux, toit d'ardoise
    const st = C.stone, W = 1.2, zf = -0.3 + 0.275;
    p.box(W, 0.5, 0.55, -0.15, 0.02, -0.3, st);
    stones(p, -0.15, zf + 0.002, W, 0.24, 0.5, 0, st, 0.5, 84);
    for (let i = 0; i < 5; i++) { const x = -0.63 + i * 0.24; p.box(0.14, 0.13, 0.014, x, 0.02, zf + 0.002, 0x4a4038); archTop(p, x, 0.15, zf + 0.002, 0.07, 0x4a4038); }
    p.box(W + 0.02, 0.025, 0.57, -0.15, 0.23, -0.3, 0xece4d4);
    for (let i = 0; i < 5; i++) { const x = -0.63 + i * 0.24; p.box(0.07, 0.12, 0.014, x, 0.29, zf + 0.004, C.win, 0, true); p.add(new THREE.ConeGeometry(0.036, 0.06, 4).rotateY(Math.PI / 4).scale(1, 1, 0.3), x, 0.41, zf + 0.004, C.win, 0, true); }
    roof(p, -0.15, 0.52, -0.33, { w: W - 0.06, d: 0.48, h: 0.24, color: C.slate, wall: st, courses: true });
    for (const x of [-0.5, 0.2]) { p.box(0.07, 0.2, 0.006, x, 0.25, zf + 0.012, TEAM_BANNER); p.box(0.07, 0.016, 0.008, x, 0.44, zf + 0.012, TEAM_B); }
    // le beffroi : horloge, chambre des cloches, flèche et girouette dorée
    const bx = 0.6, bz = -0.36;
    p.box(0.26, 1.0, 0.26, bx, 0.02, bz, st);
    stones(p, bx, bz + 0.131, 0.26, 0.02, 1.0, 0, st, 0.5, 85);
    quoins(p, bx + 0.13, bz + 0.13, 0.02, 1.0, 1, 1, 0xece4d4); quoins(p, bx - 0.13, bz + 0.13, 0.02, 1.0, -1, 1, 0xece4d4);
    p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 14).rotateX(Math.PI / 2), bx, 0.72, bz + 0.136, C.white);
    p.box(0.008, 0.05, 0.006, bx, 0.72, bz + 0.145, 0x2a2622); p.box(0.04, 0.008, 0.006, bx + 0.018, 0.72, bz + 0.145, 0x2a2622);
    for (const [dx, dz, w, d] of [[0, 0.131, 0.08, 0.01], [0.131, 0, 0.01, 0.08], [0, -0.131, 0.08, 0.01], [-0.131, 0, 0.01, 0.08]]) p.box(w, 0.12, d, bx + dx, 0.84, bz + dz, 0x2a2622);
    p.box(0.3, 0.03, 0.3, bx, 1.02, bz, 0xece4d4);
    p.pyramid(0.28, 0.42, 0.28, bx, 1.05, bz, C.slate);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.cone(0.02, 0.12, 4, bx + dx * 0.13, 1.05, bz + dz * 0.13, C.slate);
    p.box(0.008, 0.1, 0.008, bx, 1.47, bz, C.gold); p.box(0.06, 0.02, 0.006, bx + 0.02, 1.53, bz, C.gold);
    // la place : un puits, des échevins et le crieur
    p.cyl(0.08, 0.09, 0.08, 10, -0.5, 0.02, 0.5, C.stone); waterPool(p, -0.5, 0.09 + 0.01, 0.5, 0.07, 10);
    for (const s of [-1, 1]) p.box(0.012, 0.18, 0.012, -0.5 + s * 0.07, 0.1, 0.5, C.darkwood);
    p.box(0.16, 0.012, 0.012, -0.5, 0.28, 0.5, C.darkwood);
    for (const [x, z, c, r] of [[0.1, 0.35, 0x3a5a9a, 0.4], [0.22, 0.42, 0xb8443a, 2.8], [0.4, 0.62, 0x6a8a4a, 3.6], [-0.2, 0.7, 0xd8a03a, 0]] as number[][]) figure(p, x, z, c, r);
    tree(p, 0.78, 0.78, 1.1); tree(p, -0.82, -0.2, 1.0);
    // la place pavée et sa rose de pierre, bancs le long des arcades, bacs fleuris, panneau des proclamations, bannière de la commune
    cobbles(p, -0.86, 0.0, 0.86, 0.86, 0xc8bba2, 0.02, 71);
    p.cyl(0.18, 0.18, 0.006, 16, 0.12, 0.022, 0.42, 0x9d927c); p.cyl(0.15, 0.15, 0.008, 16, 0.12, 0.022, 0.42, 0xe6dccb);
    for (let k = 0; k < 8; k++) p.box(0.012, 0.004, 0.26, 0.12, 0.03, 0.42, 0x9d927c, (k * Math.PI) / 8);
    for (const x of [-0.6, -0.12]) { p.box(0.2, 0.025, 0.06, x, 0.05, 0.05, C.stone); for (const d of [-0.07, 0.07]) p.box(0.03, 0.03, 0.05, x + d, 0.02, 0.05, C.darkstone); }
    seated(p, -0.62, 0.075, 0.05, 0, 0x3a5a9a); seated(p, -0.1, 0.075, 0.05, 0, 0x8a3a3a);
    for (const x of [-0.84, 0.36]) { p.box(0.1, 0.06, 0.1, x, 0.02, 0.06, C.stone); p.sphere(0.05, x, 0.1, 0.06, C.darkgreen, 0, 0.8); for (let k = 0; k < 3; k++) p.sphere(0.014, x - 0.025 + k * 0.025, 0.14, 0.08, [0xd84a3e, 0xf2d24a, 0xf2a6c8][k]); }
    for (const d of [-0.08, 0.08]) p.box(0.016, 0.24, 0.016, 0.55 + d, 0.02, 0.2, C.darkwood);
    p.box(0.2, 0.12, 0.012, 0.55, 0.12, 0.2, C.wood); for (const [dx, c] of [[-0.05, 0xf2ead8], [0.04, 0xe8dcc0]] as [number, number][]) p.box(0.06, 0.08, 0.004, 0.55 + dx, 0.135, 0.208, c);
    p.cyl(0.008, 0.01, 0.62, 5, 0.42, 0.02, 0.66, C.darkwood); { const f = sway([0.42, 0, 0.67], [0, 1, 0], 0.4, 1); f.box(0.004, 0.16, 0.12, 0, 0.44, 0.06, TEAM_FLAG); }
    verge(p, 26, 72, 0.025, (x, z) => z > -0.02 && !(x > 0.6 && z > 0.6));
    // la façade : balcon des proclamations sur consoles au-dessus de l'arcade du milieu, écus peints de la commune entre
    // les baies, corniche à modillons sous le toit ; le lion de la ville sur sa colonne
    p.box(0.26, 0.02, 0.09, -0.15, 0.25, zf + 0.045, 0xece4d4);
    for (let k = 0; k < 7; k++) p.add(new THREE.CylinderGeometry(0.006, 0.008, 0.05, 4, 1, true), -0.26 + k * 0.037, 0.295, zf + 0.085, 0xece4d4);
    p.box(0.26, 0.012, 0.012, -0.15, 0.32, zf + 0.085, 0xece4d4);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.02, 0.05, 0.06).translate(0, -0.025, 0), -0.15 + s * 0.1, 0.25, zf + 0.03, st, 0, false, 0, -0.5);
    for (const [x, c] of [[-0.27, TEAM_B], [-0.03, TEAM_A], [0.21, TEAM_B]] as [number, number][]) {
      p.add(slab(0.05, 0.05, 0.008, F_PZ | F_PY), x, 0.345, zf + 0.006, c);
      p.add(new THREE.ConeGeometry(0.025, 0.03, 4).rotateZ(Math.PI).rotateY(Math.PI / 4).scale(1, 1, 0.3), x, 0.305, zf + 0.006, c);
      p.add(slab(0.014, 0.035, 0.004, F_PZ), x, 0.34, zf + 0.012, x < 0 && x > -0.1 ? TEAM_B : TEAM_A);
    }
    for (let k = 0; k < 13; k++) p.add(slab(0.018, 0.018, 0.03, F_PZ | F_PX | F_NX), -0.72 + k * 0.095, 0.505, zf + 0.012, 0xece4d4);
    p.cyl(0.03, 0.035, 0.36, 8, -0.78, 0.02, 0.42, 0xece4d4); p.box(0.08, 0.025, 0.08, -0.78, 0.38, 0.42, 0xece4d4);
    p.box(0.07, 0.035, 0.03, -0.78, 0.405, 0.42, C.gold, 0.4); p.sphere(0.02, -0.75, 0.45, 0.43, C.gold); p.add(slab(0.05, 0.035, 0.004, F_PZ | F_NZ), -0.8, 0.45, 0.42, C.gold, 0.4);
    // les côtés et le dos : baies à l'étage, petites fenêtres grillagées en bas, porte de service, descentes d'eau ;
    // derrière, l'appentis du concierge, son bois, ses tonneaux et la charrette à bras
    wallWindows(p, -0.758, -0.3, 0.5, 0.29, -Math.PI / 2, 2, 0.07, 0.12, 0xece4d4);
    wallWindows(p, -0.758, -0.3, 0.5, 0.08, -Math.PI / 2, 2, 0.05, 0.06, 0xece4d4);
    wallWindows(p, -0.15, -0.583, W - 0.1, 0.29, Math.PI, 5, 0.07, 0.12, 0xece4d4);
    wallWindows(p, -0.15, -0.583, W - 0.1, 0.08, Math.PI, 4, 0.05, 0.06, 0xece4d4);
    p.box(0.1, 0.17, 0.012, 0.3, 0.02, -0.586, 0x5a4434);
    for (const x of [-0.74, 0.44]) downpipe(p, x, -0.585, 0.5, 0x6a6e72, 0.02);
    p.box(0.42, 0.18, 0.2, -0.45, 0.02, -0.7, C.wood);
    p.add(new THREE.BoxGeometry(0.48, 0.02, 0.26), -0.45, 0.23, -0.71, C.slate, 0, false, 0, -0.3);
    p.box(0.1, 0.14, 0.012, -0.45, 0.02, -0.806, C.darkwood);
    for (let k = 0; k < 5; k++) log(p, 0.18, 0.022, -0.12, 0.02 + (k > 2 ? 0.04 : 0), -0.66 - (k % 3) * 0.045, Math.PI / 2, 0x8a6a48);
    for (const [x, z] of [[0.1, -0.75], [0.18, -0.8]]) { p.cyl(0.04, 0.04, 0.09, 8, x, 0.02, z, 0x9a6a44); p.cyl(0.042, 0.042, 0.008, 8, x, 0.065, z, C.darkwood); }
    // la tour : horloge aussi du côté de la place, chaîne d'angle au dos
    p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 14).rotateZ(Math.PI / 2), bx + 0.136, 0.72, bz, C.white);
    p.box(0.006, 0.05, 0.008, bx + 0.145, 0.72, bz, 0x2a2622);
    quoins(p, bx + 0.13, bz - 0.13, 0.02, 1.0, 1, -1, 0xece4d4);
  } else {
    sink(0.02);
    const st = 0xe8dcc4, cream = 0xf4ead6, dome = age >= 4 ? 0x6fb39a : 0x6f8a9e;
    // jardin à la française : pelouses, massifs fleuris, bassin et son jet
    for (const s of [-1, 1]) {
      p.box(0.62, 0.012, 0.5, s * 0.5, 0.02, 0.56, 0x8fc47e);
      for (const z of [0.4, 0.72]) p.box(0.5, 0.02, 0.05, s * 0.5, 0.03, z, s > 0 ? 0xf2a6b8 : 0xf2d26a);
    }
    p.cyl(0.14, 0.15, 0.05, 14, 0, 0.02, 0.56, C.stone); waterPool(p, 0, 0.06 + 0.01, 0.56, 0.12, 14);
    waterJet(p, 0, 0.0715, 0.56, 0.12, 0.12);
    // le palais : deux étages de hautes fenêtres, corniche et balustrade
    p.box(1.6, 0.42, 0.5, 0, 0.02, -0.4, st);
    for (const y of [0.2, 0.44]) p.box(1.64, 0.025, 0.54, 0, y, -0.4, cream);
    const xs = [-0.7, -0.58, -0.46, 0.46, 0.58, 0.7];
    windows(p, xs, 0.06, -0.142, 0.06, 0.1, cream); windows(p, xs, 0.26, -0.142, 0.06, 0.12, cream);
    for (let k = 0; k < 27; k++) p.add(slab(0.012, 0.04, 0.012, F_PZ | F_PX | F_NX), -0.78 + k * 0.06, 0.485, -0.15, cream);
    p.box(1.62, 0.012, 0.02, 0, 0.505, -0.15, cream);
    // le péristyle et son fronton, les marches
    p.box(0.66, 0.06, 0.2, 0, 0.02, -0.07, cream);
    for (let i = 0; i < 6; i++) column(p, -0.25 + i * 0.1, -0.03, 0.38, 0.08, 0.022, 6);
    p.box(0.66, 0.04, 0.2, 0, 0.46, -0.07, cream);
    p.gable(0.2, 0.12, 0.66, 0, 0.5, -0.07, cream, Math.PI / 2);
    for (let k = 0; k < 3; k++) p.box(0.5, 0.06 - k * 0.02, 0.05, 0, 0.02, 0.055 + k * 0.05, cream);
    // la coupole sur son tambour à colonnettes, la lanterne et le drapeau
    p.cyl(0.22, 0.22, 0.16, 16, 0, 0.45, -0.4, cream);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.cyl(0.008, 0.008, 0.14, 4, Math.sin(a) * 0.235, 0.46, -0.4 + Math.cos(a) * 0.235, C.white); }
    p.add(new THREE.SphereGeometry(0.24, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.61, -0.4, dome);
    for (let i = 0; i < 8; i++) p.add(new THREE.TorusGeometry(0.242, 0.006, 3, 6, Math.PI / 2).rotateY((i / 8) * Math.PI * 2), 0, 0.61, -0.4, dark(dome, 0.85));
    p.cyl(0.04, 0.04, 0.08, 8, 0, 0.84, -0.4, cream); p.cone(0.045, 0.06, 8, 0, 0.92, -0.4, dome);
    p.cyl(0.004, 0.004, 0.2, 4, 0, 0.98, -0.4, C.metal); { const f = sway([0, 0, -0.4], [0, 1, 0], 0.45, 1.2); f.box(0.09, 0.055, 0.004, 0.047, 1.12, 0, TEAM_FLAG); }
    for (const s of [-1, 1]) lampPost(p, s * 0.34, 0.2);
    // les drapeaux de part et d'autre du palais (dès l'âge industriel), les projecteurs ensuite
    for (const s of [-1, 1]) { p.cyl(0.005, 0.005, 0.42, 4, s * 0.82, 0.02, 0.05, C.metal); p.sphere(0.008, s * 0.82, 0.44, 0.05, C.gold); sway([s * 0.82, 0, 0.05], [0, 1, 0], 0.4, 1.2).box(0.1, 0.06, 0.004, 0.05, 0.36, 0, TEAM_FLAG); }
    if (age >= 4) for (const [x, z] of [[-0.75, 0.84], [0.75, 0.84]]) floodlight(p, x, z, 0.1);
    // le fronton sculpté du péristyle, l'inscription dorée de l'entablement, la statue de la Loi au sommet ; deux lions
    // couchés de part et d'autre des marches
    pediment(p, 0, 0.5, 0.03, 0.66, 0.12, cream, 0xf4eee0, C.gold, 0x8a9cae);
    for (let k = 0; k < 7; k++) p.add(slab(0.022, 0.018, 0.004, F_PZ), -0.12 + k * 0.04, 0.48, 0.034, C.gold);
    p.cyl(0.012, 0.02, 0.06, 6, 0, 0.62, -0.07, 0xe8e2d4); p.sphere(0.012, 0, 0.69, -0.07, 0xe8e2d4); p.box(0.004, 0.08, 0.004, 0.018, 0.64, -0.07, C.gold, 0, false, -0.2);
    for (const s of [-1, 1]) {
      const x = s * 0.32, z = 0.1;
      p.box(0.1, 0.05, 0.14, x, 0.02, z, cream);
      p.box(0.06, 0.04, 0.11, x, 0.07, z - 0.005, 0xd8ccb2); p.sphere(0.032, x, 0.12, z + 0.04, 0xcfc2a6, 0, 1.1);
      p.box(0.034, 0.03, 0.03, x, 0.1, z + 0.065, 0xd8ccb2); for (const d of [-0.016, 0.016]) p.box(0.014, 0.012, 0.03, x + d, 0.07, z + 0.06, 0xd8ccb2);
    }
    // les côtés et le dos ont aussi leurs deux étages de fenêtres, leurs descentes d'eau ; au fond, le jardin privé : buis
    // taillés en cône, allée, banc
    for (const s of [-1, 1]) { wallWindows(p, s * 0.802, -0.4, 0.44, 0.06, s * Math.PI / 2, 2, 0.06, 0.1, cream); wallWindows(p, s * 0.802, -0.4, 0.44, 0.26, s * Math.PI / 2, 2, 0.06, 0.12, cream); }
    wallWindows(p, 0, -0.652, 1.5, 0.06, Math.PI, 7, 0.06, 0.1, cream); wallWindows(p, 0, -0.652, 1.5, 0.26, Math.PI, 7, 0.06, 0.12, cream);
    p.box(0.12, 0.17, 0.012, 0, 0.02, -0.658, 0x4a5a6a);
    for (const x of [-0.79, 0.79]) downpipe(p, x, -0.66, 0.46, 0x5a6268, 0.02);
    for (const x of [-0.6, -0.3, 0.3, 0.6]) clipped(p, x, -0.84, 'cone', 0.9, 0.02);
    p.box(0.7, 0.012, 0.08, 0, 0.02, -0.84, 0xe2d6bc); parkBench(p, 0, -0.78, Math.PI, 0x3c4a44, 0.02);
    for (const [x, z, c, r] of [[-0.12, 0.25, 0x3c3c48, 3.1], [0.16, 0.3, 0x5a5a6a, 2.9], [0.3, 0.86, 0xd8786c, 0.6]] as number[][]) figure(p, x, z, c, r);
    // allée de gravier jusqu'aux marches, buis taillés autour des pelouses, statues sur leurs socles aux angles du jardin
    p.box(0.22, 0.014, 0.82, 0, 0.022, 0.5, 0xe2d6bc);
    for (const s of [-1, 1]) {
      hedge(p, s * 0.5, 0.31, 0.62, 0.035, 0.05, 0.02); hedge(p, s * 0.5, 0.81, 0.62, 0.035, 0.05, 0.02);
      for (const z of [0.36, 0.76]) { p.box(0.06, 0.08, 0.06, s * 0.78, 0.02, z, cream); figure(p, s * 0.78, z, 0xe8e2d4, s > 0 ? -1.6 : 1.6); }
    }
    // grille de fer forgé aux pointes dorées, portail, guérites rayées et leurs gardes
    for (let i = 0; i <= 32; i++) { const x = -0.96 + i * 0.06; if (Math.abs(x) < 0.13) continue; p.add(slab(0.008, 0.16, 0.008, F_PZ | F_NZ | F_PX | F_NX), x, 0.1, 0.93, 0x2a2a2e); p.cone(0.008, 0.02, 3, x, 0.18, 0.93, C.gold); }
    for (const y of [0.05, 0.16]) for (const s of [-1, 1]) p.box(0.82, 0.008, 0.01, s * 0.55, y, 0.93, 0x2a2a2e);
    for (const s of [-1, 1]) { p.box(0.04, 0.24, 0.04, s * 0.14, 0.02, 0.93, cream); p.sphere(0.024, s * 0.14, 0.28, 0.93, C.gold); p.box(0.1, 0.006, 0.01, s * 0.06, 0.2, 0.93, C.gold, 0, false, s * 0.2); }
    for (const s of [-1, 1]) {
      p.box(0.08, 0.2, 0.08, s * 0.24, 0.02, 0.98, C.white); for (const y of [0.06, 0.14]) p.box(0.082, 0.025, 0.082, s * 0.24, y, 0.98, s > 0 ? 0xd84a3e : 0x3a6ab8);
      p.pyramid(0.1, 0.06, 0.1, s * 0.24, 0.22, 0.98, 0x3a6ab8); figure(p, s * 0.34, 1.0, 0x2c3e6a, 0);
    }
    // horloge au fronton, statues sur la balustrade du palais
    p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 14).rotateX(Math.PI / 2), 0, 0.53, 0.035, C.white); p.box(0.004, 0.03, 0.004, 0, 0.54, 0.04, 0x2a2a2e);
    for (const x of [-0.75, -0.5, 0.5, 0.75]) { p.box(0.03, 0.06, 0.03, x, 0.52, -0.16, 0xe8e2d4); p.sphere(0.014, x, 0.6, -0.16, 0xe8e2d4); }
  }
}

/** Les Tours : quatre immeubles modernes, un par quart de la parcelle de 2 × 2, de hauteurs différentes */
/** Rangée de spectateurs assis (buste et tête) de x0 à x1, tournés vers +z (ou vers -z si `back`) ; quelques places vides */
function crowd(p: Parts, x0: number, x1: number, y: number, z: number, seed: number, back = false, gap = 0.065) {
  const shirts = [0xd84a3e, 0x3a6ab8, 0xf2c23a, 0xf4f2ee, 0x4fa860, 0x8a3a8a, 0x3c3c48, 0xe8885a];
  for (let x = x0, i = 0; x <= x1 + 1e-6; x += gap, i++) {
    if (hash2(i, seed, 71) < 0.16) continue;
    const draw = (q: Parts) => {
      q.box(0.034, 0.042, 0.024, x, y, z, shirts[Math.floor(hash2(i, seed, 72) * shirts.length)]);
      q.box(0.022, 0.022, 0.022, x, y + 0.048, z + (back ? 0.003 : -0.003), 0xe8b894);
      q.box(0.024, 0.008, 0.024, x, y + 0.068, z, hash2(i, seed, 73) < 0.5 ? 0x4a3426 : 0x2a2a2e);
    };
    // les supporters se lèvent l'un après l'autre : la ola fait le tour de la tribune
    if (p === mainParts) animPart(draw, [x, y, z], [1, 0, 0], 0.04, 0.3, -x * 3 + seed * 0.7, 0.016); else draw(p);
  }
}

/**
 * Grand stade (3 × 3) : piste d'athlétisme à six couloirs autour d'un terrain rayé et de ses buts, tribune d'honneur couverte
 * et pleine (charpente de bois à l'âge industriel, auvent d'acier ensuite), gradins de virage, tableau d'affichage, sautoir,
 * tapis de saut en hauteur, haies, coureurs dans les couloirs ; esplanade, porte d'entrée et guichets, drapeaux au vent,
 * pylônes d'éclairage à l'époque moderne
 */
function stadiumBig(p: Parts, age: number) {
  sink(0.012);
  const modern = age >= 4, y0 = 0.012, cz = -0.08;
  sink(0.012);
  p.box(2.92, 0.008, 0.42, 0, y0, 1.25, modern ? 0xc8c4bc : 0xd8c8a8);
  // la piste et ses couloirs, la pelouse rayée et ses lignes
  p.add(new THREE.CylinderGeometry(1, 1, 0.01, 56).scale(1.24, 1, 0.84), 0, 0.017, cz, modern ? 0xc85a44 : 0xb88a6a);
  p.add(new THREE.CylinderGeometry(1, 1, 0.01, 56).scale(0.94, 1, 0.54), 0, 0.02, cz, 0x6fb85e);
  for (let k = 1; k < 7; k++) ellipseRing(p, 0.94 + k * 0.043, 0.54 + k * 0.043, 0.024, 0.003, 0xf4f2ee, 0, cz);
  for (let k = 0; k < 7; k++) p.box(0.2, 0.004, 0.6, -0.6 + k * 0.2, 0.026, cz, k % 2 ? 0x64aa54 : 0x74bc62);
  const L = (w: number, d: number, x: number, z: number) => p.box(w, 0.004, d, x, 0.029, z, C.white);
  L(1.4, 0.01, 0, cz - 0.3); L(1.4, 0.01, 0, cz + 0.3); L(0.01, 0.6, -0.7, cz); L(0.01, 0.6, 0.7, cz); L(0.01, 0.6, 0, cz);
  ellipseRing(p, 0.11, 0.11, 0.03, 0.004, C.white, 0, cz);
  for (const sx of [-1, 1]) {
    L(0.01, 0.34, sx * 0.52, cz); L(0.18, 0.01, sx * 0.61, cz - 0.17); L(0.18, 0.01, sx * 0.61, cz + 0.17);
    for (const dz of [-0.09, 0.09]) p.box(0.014, 0.08, 0.014, sx * 0.71, 0.026, cz + dz, C.white);
    p.box(0.014, 0.014, 0.2, sx * 0.71, 0.1, cz, C.white); p.box(0.05, 0.08, 0.19, sx * 0.735, 0.026, cz, 0xdfe4ea);
  }
  // ligne de départ, haies sur l'autre ligne droite
  for (let k = 0; k < 6; k++) p.box(0.012, 0.004, 0.04, 0.5, 0.026, cz + 0.565 + k * 0.043, C.white);
  // (pas de coureurs figés dans les couloirs : ils n'y viennent que pour une course, lancée de la fiche, voir render/shows/race.ts)
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = -0.45 + i * 0.3, z = cz - 0.585 - k * 0.043; p.box(0.004, 0.05, 0.004, x, 0.026, z - 0.015, C.white); p.box(0.004, 0.05, 0.004, x, 0.026, z + 0.015, C.white); p.box(0.006, 0.012, 0.036, x, 0.07, z, k % 2 ? C.white : 0x2a2a2e); }
  // sautoir de sable et sa piste d'élan (dans le virage gauche), tapis du saut en hauteur et sa barre (virage droit)
  p.box(0.06, 0.006, 0.34, -0.86, 0.026, cz + 0.05, modern ? 0xc85a44 : 0xb88a6a); p.box(0.1, 0.01, 0.16, -0.86, 0.026, cz - 0.2, 0xe8d8a8);
  p.box(0.16, 0.05, 0.1, 0.86, 0.026, cz, 0x3a6ab8); for (const s of [-1, 1]) p.box(0.008, 0.11, 0.008, 0.86 + s * 0.09, 0.026, cz + 0.06, C.white); p.box(0.18, 0.006, 0.006, 0.86, 0.13, cz + 0.06, 0xf2c23a);
  figure(p, 0.86, cz + 0.2, 0xd84a3e, Math.PI); figure(p, -0.86, cz + 0.22, 0x3a6ab8, Math.PI);
  // la tribune d'honneur, pleine, et son toit
  const sx0 = -1.05, sx1 = 1.05, sz = -1.0, rows = 6;
  for (let r = 0; r < rows; r++) {
    p.box(sx1 - sx0, 0.05 * (r + 1), 0.08, 0, y0, sz - r * 0.08, modern ? 0xd8d6d0 : 0x9a7452);
    p.box(sx1 - sx0 - 0.02, 0.012, 0.05, 0, y0 + 0.05 * (r + 1), sz - r * 0.08 + 0.01, modern ? (r % 2 ? 0x3a6ab8 : 0xf2c23a) : (r % 2 ? C.wood : C.darkwood));
    crowd(p, sx0 + 0.05, sx1 - 0.05, y0 + 0.05 * (r + 1) + 0.012, sz - r * 0.08 + 0.01, 300 + r);
  }
  p.box(sx1 - sx0 + 0.04, 0.42, 0.04, 0, y0, sz - rows * 0.08 - 0.01, modern ? 0xd8d6d0 : 0x8a6448);
  for (const s of [-1, 1]) p.box(0.04, 0.42, rows * 0.08 + 0.06, s * (sx1 + 0.02), y0, sz - (rows - 1) * 0.04, modern ? 0xd8d6d0 : 0x8a6448);
  if (modern) {
    // auvent d'acier en porte-à-faux, sa ferme triangulée, ses projecteurs
    p.add(new THREE.BoxGeometry(2.2, 0.025, 0.66), 0, 0.5, sz - 0.2, C.white, 0, false, 0, 0.12);
    for (let i = 0; i <= 6; i++) p.add(new THREE.BoxGeometry(0.014, 0.014, 0.66), -1.05 + i * 0.35, 0.53, sz - 0.2, 0x9aa3ad, 0, false, 0, 0.12);
    for (let i = 0; i < 8; i++) p.box(0.06, 0.02, 0.02, -0.9 + i * 0.26, 0.47, sz + 0.08, 0xfff4d8, 0, true);
  } else {
    // charpente de bois sur poteaux, toit à un pan, lambrequin peint
    for (let i = 0; i <= 6; i++) p.box(0.022, 0.5, 0.022, -1.02 + i * 0.34, y0, sz + 0.04, C.darkwood);
    p.add(new THREE.BoxGeometry(2.16, 0.025, 0.66), 0, 0.53, sz - 0.22, 0x8a5a44, 0, false, 0, -0.1);
    for (let i = 0; i < 27; i++) p.box(0.06, 0.04, 0.008, -1.04 + i * 0.08, 0.48, sz + 0.11, i % 2 ? TEAM_B : TEAM_A);
    for (const s of [-1, 0, 1]) { p.cyl(0.005, 0.005, 0.3, 4, s * 0.7, 0.55, sz - 0.2, C.metal); sway([s * 0.7, 0.55, sz - 0.2], [0, 1, 0], 0.4, 1.1).box(0.12, 0.07, 0.004, 0.06, 0.24, 0, TEAM_FLAG); }
  }
  // gradins de virage, en face, plus bas
  for (let r = 0; r < 3; r++) {
    p.box(1.4, 0.04 * (r + 1), 0.07, 0, y0, 0.86 + r * 0.07, modern ? 0xd8d6d0 : 0x9a7452);
    crowd(p, -0.62, 0.62, y0 + 0.04 * (r + 1), 0.86 + r * 0.07, 330 + r, true, 0.08);
  }
  // tableau d'affichage, au bout du virage gauche
  for (const dz of [-0.2, 0.2]) p.box(0.03, 0.42, 0.03, -1.36, y0, cz + dz, modern ? 0x9aa3ad : C.darkwood);
  p.box(0.04, 0.22, 0.5, -1.36, 0.32, cz, modern ? 0x2a2a2e : 0x2c3a30);
  if (modern) p.box(0.006, 0.18, 0.44, -1.338, 0.34, cz, 0xffd27a, 0, true);
  else for (let k = 0; k < 4; k++) p.box(0.006, 0.06, 0.06, -1.338, 0.4, cz - 0.15 + k * 0.1, C.white);
  // l'entrée : porte et son fronton, guichets, réverbères ou pylônes
  for (const s of [-1, 1]) { p.box(0.1, 0.36, 0.1, s * 0.32, y0, 1.32, modern ? 0xd8d6d0 : 0xa85e50); p.box(0.3, 0.16, 0.14, s * 0.62, y0, 1.3, modern ? 0xe8eaee : 0xd8c8a8); p.box(0.1, 0.06, 0.01, s * 0.62, 0.08, 1.371, C.glass, 0, true); p.box(0.32, 0.02, 0.16, s * 0.62, 0.17, 1.3, modern ? 0x3a6ab8 : 0x8a5a44); }
  p.box(0.74, 0.08, 0.12, 0, 0.37, 1.32, modern ? 0x3a6ab8 : 0xe8dcc4);
  for (let k = 0; k < 6; k++) p.box(0.05, 0.035, 0.006, -0.15 + k * 0.06, 0.39, 1.382, modern ? 0xffe8b0 : C.gold, 0, modern);
  for (const [x, z, c, r] of [[-0.12, 1.18, 0xd84a3e, 0], [0.1, 1.12, 0x3a6ab8, 3], [0.5, 1.15, 0x4fa860, 2], [-0.6, 1.12, 0xf2c23a, 0.4]] as number[][]) figure(p, x, z, c, r);
  if (modern) for (const [x, z] of [[-1.38, -1.38], [1.38, -1.38], [-1.38, 1.05], [1.38, 1.05]]) floodlight(p, x, z, 1.1);
  else for (const s of [-1, 1]) lampPost(p, s * 1.1, 1.3, 0.32);
}

/** Voie des montagnes russes de la grande fête foraine (repère du bâtiment) : une boucle de collines, plus hautes à l'époque moderne ; le train la parcourt (`Fairground`) */
export function coasterPath(modern: boolean): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k < 64; k++) {
    const t = (k / 64) * Math.PI * 2;
    const y = 0.12 + (modern ? 0.66 : 0.46) * Math.max(0, Math.sin(t + 0.3)) ** 2 + 0.14 * Math.max(0, Math.sin(t * 3 + 1.2));
    pts.push(new THREE.Vector3(0.88 + Math.cos(t) * 0.5, y, -0.45 + Math.sin(t) * 0.82));
  }
  return pts;
}
/** Tour de chute de l'époque moderne (repère du bâtiment) : son pied, sa hauteur ; la nacelle y monte et tombe (`Fairground`) */
export const DROP_TOWER = { x: 0, z: -0.95, h: 1.55 };

/** Ampoule de guirlande, qui s'allume la nuit */
const bulb = (q: Parts, x: number, y: number, z: number, c: number, s = 0.018) => q.box(s, s, s, x, y, z, c, 0, true);
const BULBS = [0xffe2a0, 0xff9a6a, 0x9ae8ff, 0xfff4d0, 0xff8ad8];

/**
 * Grande fête foraine (3 × 3) : grande roue qui tourne, ses nacelles et ses ampoules ; carrousel aux chevaux de bois sous son
 * chapiteau rayé bordé de lumières ; chaises volantes (tour de chute à l'époque moderne) ; bateau pirate qui se balance ;
 * autos tamponneuses qui tournent sous leur auvent illuminé ; montagnes russes de bois sur leurs tréteaux (d'acier ensuite)
 * et leur gare, où le train file ; baraques de tir, de confiserie, de frites et de chamboule-tout ; porte illuminée et
 * guichet ; guirlandes d'ampoules le long de l'allée ; marchand de ballons, barbe à papa, et la foule qui s'amuse
 */
function funfairBig(p: Parts, age: number) {
  sink(0.012);
  const modern = age >= 4, y0 = 0.012;
  sink(0.012);
  const alley = modern ? 0xb8b4ac : 0xd8c49a;
  p.box(0.42, 0.006, 2.9, 0, y0, 0.05, alley); p.box(2.9, 0.006, 0.3, 0, y0, -0.2, alley);
  for (let k = 0; k < 40; k++) p.box(0.03, 0.004, 0.02, -1.4 + hash2(k, 3, 81) * 2.8, y0 + 0.006, -1.4 + hash2(k, 4, 81) * 2.8, [0xd84a3e, 0xf2c23a, 0x3c7fd8, 0xf4f2ee][k % 4]);
  // grande roue : pieds en A, cabine du forain ; la roue, ses rayons, ses nacelles et ses ampoules tournent
  const wx = -0.85, wz = -0.95, wy = 0.76, wr = 0.56, frame = modern ? 0xf4f2ee : 0xd8d0c0;
  for (const dz of [-0.1, 0.1]) for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.03, 0.82, 0.03).translate(0, 0.41, 0), wx + s * 0.32, y0, wz + dz, frame, 0, false, s * 0.4);
  p.box(0.3, 0.14, 0.16, wx, y0, wz + 0.24, modern ? 0x3a6ab8 : 0x8a3a3a); p.box(0.32, 0.02, 0.18, wx, 0.15, wz + 0.24, C.gold);
  const W = turning([wx, wy, wz], [0, 0, 1], 0.035);
  for (const dz of [-0.07, 0.07]) { W.add(new THREE.TorusGeometry(wr, 0.012, 4, 36), 0, 0, dz, frame); W.add(new THREE.TorusGeometry(wr * 0.35, 0.01, 4, 16), 0, 0, dz, frame); }
  W.add(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 10).rotateX(Math.PI / 2), 0, 0, 0, 0x9aa3ad);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, gx = -Math.sin(a) * wr, gy = Math.cos(a) * wr;
    for (const dz of [-0.07, 0.07]) W.add(new THREE.BoxGeometry(0.01, wr, 0.01).translate(0, wr / 2, 0), 0, 0, dz, 0xd8d6d0, 0, false, a);
    W.box(0.08, 0.065, 0.11, gx, gy - 0.075, 0, [0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0xb45ad8, 0xf28a3c][k % 6]);
    W.box(0.09, 0.014, 0.12, gx, gy - 0.012, 0, C.white);
    W.box(0.022, 0.022, 0.022, gx, gy - 0.035, 0, 0xe8b894);
  }
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; for (const dz of [-0.075, 0.075]) bulb(W, -Math.sin(a) * wr, Math.cos(a) * wr, dz, BULBS[k % BULBS.length], 0.016); }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.26; bulb(W, -Math.sin(a) * wr * 0.6, Math.cos(a) * wr * 0.6, 0.075, BULBS[(k + 2) % BULBS.length], 0.014); }
  // carrousel : socle et marches, plateau tournant, chevaux de bois sur leurs barres, colonne à miroirs, chapiteau rayé
  // bordé d'ampoules, fanion au sommet
  const cx = 0.78, cz = 0.9;
  p.cyl(0.46, 0.48, 0.03, 24, cx, y0, cz, 0xb8a888);
  const R = turning([cx, y0 + 0.03, cz], [0, 1, 0], 0.11);
  R.cyl(0.43, 0.43, 0.03, 24, 0, 0, 0, 0xe8c66a);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, rr = k % 2 ? 0.33 : 0.24, x = Math.cos(a) * rr, z = Math.sin(a) * rr, col = [C.white, 0x8a5a3a, 0xd84a3e, 0x3c7fd8, 0x2a2a2e, 0xf2c23a][k % 6];
    R.cyl(0.005, 0.005, 0.38, 4, x, 0.03, z, C.gold);
    const hy = 0.1 + (k % 3) * 0.03;
    R.box(0.032, 0.045, 0.1, x, hy, z, col, -a); R.box(0.022, 0.045, 0.03, x + Math.cos(a + Math.PI / 2) * 0.05, hy + 0.035, z + Math.sin(a + Math.PI / 2) * 0.05, col, -a);
    for (const d of [-0.03, 0.03]) R.box(0.008, 0.05, 0.008, x + Math.cos(a + Math.PI / 2) * d, hy - 0.045, z + Math.sin(a + Math.PI / 2) * d, dark(col, 0.8), -a);
    if (k % 3 === 0) { R.box(0.03, 0.035, 0.025, x, hy + 0.045, z, [0x3a6ab8, 0xd84a3e, 0x4fa860][k % 3], -a); R.box(0.02, 0.02, 0.02, x, hy + 0.08, z, 0xe8b894, -a); }
  }
  R.cyl(0.07, 0.08, 0.4, 10, 0, 0.03, 0, 0xd84a3e); for (let k = 0; k < 10; k++) R.box(0.03, 0.06, 0.004, Math.cos((k / 10) * Math.PI * 2) * 0.072, 0.18, Math.sin((k / 10) * Math.PI * 2) * 0.072, 0xcfe2f0, -(k / 10) * Math.PI * 2 + Math.PI / 2);
  for (let k = 0; k < 16; k++) R.add(new THREE.ConeGeometry(0.47, 0.2, 16, 1, true, (k / 16) * Math.PI * 2, Math.PI / 8), 0, 0.53, 0, k % 2 ? 0xd84a3e : C.white);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; R.box(0.12, 0.05, 0.01, Math.cos(a) * 0.46, 0.4, Math.sin(a) * 0.46, k % 2 ? C.gold : 0xd84a3e, -a + Math.PI / 2); bulb(R, Math.cos(a) * 0.47, 0.44, Math.sin(a) * 0.47, BULBS[k % BULBS.length]); }
  R.cyl(0.006, 0.006, 0.14, 4, 0, 0.63, 0, C.gold); R.box(0.08, 0.05, 0.004, 0.04, 0.73, 0, 0xf2c23a);
  if (!modern) {
    // chaises volantes : mât fixe, couronne qui tourne, chaises lancées vers l'extérieur
    const kx = 0.0, kz = -0.95;
    p.cyl(0.03, 0.045, 0.62, 8, kx, y0, kz, C.white); p.cyl(0.13, 0.14, 0.04, 12, kx, y0, kz, 0xb8a888);
    const S = turning([kx, 0, kz], [0, 1, 0], 0.2);
    S.cyl(0.2, 0.2, 0.04, 14, 0, 0.62, 0, 0xd84a3e); S.cone(0.23, 0.13, 14, 0, 0.66, 0, 0xf2c23a);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; bulb(S, Math.cos(a) * 0.205, 0.64, Math.sin(a) * 0.205, BULBS[k % BULBS.length], 0.015); }
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      S.add(new THREE.BoxGeometry(0.004, 0.27, 0.004), ca * 0.26, 0.49, sa * 0.26, 0x9aa3ad, 0, false, ca * 0.55, -sa * 0.55);
      S.box(0.04, 0.02, 0.04, ca * 0.33, 0.34, sa * 0.33, [0xf2c23a, 0x3c7fd8, 0x4fa860, 0xd84a3e][k % 4], -a);
      S.box(0.024, 0.035, 0.02, ca * 0.33, 0.36, sa * 0.33, [0x3a6ab8, 0x8a3a3a, 0xf4f2ee][k % 3], -a); S.box(0.018, 0.018, 0.018, ca * 0.33, 0.4, sa * 0.33, 0xe8b894, -a);
    }
  } else {
    // tour de chute : pylône, anneau de sièges qui monte et tombe (animé à part), feux au sommet
    const { x: tx, z: tz, h } = DROP_TOWER;
    p.box(0.08, h, 0.08, tx, y0, tz, 0xd8d6d0); for (let k = 0; k < 10; k++) p.box(0.09, 0.008, 0.09, tx, 0.1 + k * 0.15, tz, 0x9aa3ad);
    p.cyl(0.12, 0.14, 0.05, 10, tx, y0, tz, 0x3c3c40); p.cyl(0.07, 0.07, 0.06, 8, tx, h, tz, 0xf2c23a);
    for (let k = 0; k < 8; k++) bulb(p, tx + Math.cos(k) * 0.06, h + 0.02 + (k % 2) * 0.03, tz + Math.sin(k) * 0.06, k % 2 ? 0xff4a3a : 0xffe2a0, 0.02);
    for (let k = 0; k < 12; k++) bulb(p, tx + 0.042, 0.15 + k * 0.12, tz + 0.042, BULBS[k % BULBS.length], 0.014);
  }
  // bateau pirate qui se balance entre ses deux portiques en A
  const bx = -0.9, bz = 0.2, by = 0.62;
  for (const dz of [-0.13, 0.13]) for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.03, 0.68, 0.03).translate(0, 0.34, 0), bx + s * 0.28, y0, bz + dz, 0x5a4a3a, 0, false, s * 0.42);
  p.box(0.04, 0.04, 0.3, bx, by - 0.02, bz, 0x5a4a3a);
  const B = swing([bx, by, bz], [0, 0, 1], 0.7, 0.2);
  for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.02, 0.44, 0.02).translate(0, -0.22, 0), 0, 0, 0, 0x8a8f96, 0, false, s * 0.55);
  B.box(0.66, 0.1, 0.18, 0, -0.48, 0, 0x8a5a3a); B.box(0.68, 0.025, 0.2, 0, -0.39, 0, 0xd8c09a);
  for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.12, 0.16, 0.18), s * 0.36, -0.42, 0, 0x8a5a3a, 0, false, s * 0.6);
  B.cyl(0.008, 0.008, 0.26, 4, 0, -0.39, 0, 0x5a4a3a); B.box(0.16, 0.12, 0.004, 0.0, -0.2, 0, 0x2a2a2e); B.box(0.04, 0.04, 0.006, 0, -0.18, 0, C.white);
  for (let k = 0; k < 7; k++) { B.box(0.026, 0.03, 0.02, -0.27 + k * 0.09, -0.37, -0.04, [0xd84a3e, 0x3a6ab8, 0xf2c23a, 0x4fa860][k % 4]); B.box(0.02, 0.02, 0.02, -0.27 + k * 0.09, -0.33, -0.04, 0xe8b894); }
  for (let k = 0; k < 8; k++) bulb(B, -0.3 + k * 0.086, -0.43, 0.095, BULBS[k % BULBS.length], 0.014);
  // autos tamponneuses : piste, bordure rayée, auvent sur ses poteaux et son plafond d'ampoules ; les autos tournent
  const rx = -0.62, rz = 0.95;
  p.box(0.74, 0.02, 0.52, rx, y0, rz, 0x3c3c44);
  for (let k = 0; k < 20; k++) { const t = k / 20, along = t < 0.5; p.box(along ? 0.074 : 0.03, 0.04, along ? 0.03 : 0.052, along ? rx - 0.37 + (k % 10) * 0.074 + 0.037 : rx + (k < 15 ? -0.37 : 0.37), y0 + 0.02, along ? rz + (k < 5 ? -0.26 : 0.26) : rz - 0.26 + (k % 5) * 0.104 + 0.052, k % 2 ? 0xf2c23a : 0x2a2a2e); }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.02, 0.32, 0.02, rx + dx * 0.36, y0, rz + dz * 0.25, 0x9aa3ad);
  p.box(0.8, 0.03, 0.58, rx, 0.33, rz, modern ? 0x3a6ab8 : 0xd84a3e); p.box(0.82, 0.05, 0.6, rx, 0.36, rz, C.white);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) bulb(p, rx - 0.3 + i * 0.12, 0.325, rz - 0.19 + j * 0.125, BULBS[(i + j) % BULBS.length], 0.014);
  for (let k = 0; k < 9; k++) p.box(0.06, 0.03, 0.005, rx - 0.24 + k * 0.06, 0.4, rz + 0.302, BULBS[k % BULBS.length], 0, true);
  const T = turning([rx, y0 + 0.02, rz], [0, 1, 0], 0.13);
  for (const [r, a, col] of [[0.1, 0, 0xd84a3e], [0.2, 1.3, 0x3c7fd8], [0.15, 2.6, 0xf2c23a], [0.21, 3.8, 0x4fa860], [0.08, 5.0, 0xb45ad8]] as number[][]) {
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85;
    T.box(0.07, 0.035, 0.09, x, 0.005, z, col, -a); T.add(new THREE.TorusGeometry(0.048, 0.008, 3, 10).rotateX(Math.PI / 2), x, 0.012, z, 0x2a2a2e);
    T.cyl(0.003, 0.003, 0.26, 3, x, 0.04, z - 0.03, 0x9aa3ad); T.box(0.026, 0.03, 0.022, x, 0.04, z, 0x3a3a48, -a); T.box(0.02, 0.02, 0.02, x, 0.075, z, 0xe8b894, -a);
  }
  // montagnes russes : la voie sur ses tréteaux de bois (sur ses piliers d'acier ensuite), sa gare à la descente
  const pts = coasterPath(modern), rail = modern ? 0xd84a3e : 0x6a4a34, prop = modern ? 0x3c6ab8 : 0x9a7452;
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k], b = pts[(k + 1) % pts.length], d = b.clone().sub(a), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.012, 0.012, len + 0.004).applyQuaternion(q), (a.x + b.x) / 2 + side.x * s * 0.028, (a.y + b.y) / 2 + 0.01, (a.z + b.z) / 2 + side.z * s * 0.028, rail);
    p.add(new THREE.BoxGeometry(0.075, 0.008, 0.016).applyQuaternion(q), a.x, a.y, a.z, modern ? 0x5d6878 : 0x5a4232);
    if (k % 2 === 0) {
      p.box(0.014, a.y, 0.014, a.x, y0, a.z, prop);
      if (!modern && a.y > 0.2) for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.008, a.y * 0.9, 0.008), a.x + s * 0.04, y0, a.z, prop, 0, false, s * 0.25);
      if (k % 4 === 0) bulb(p, a.x, a.y + 0.03, a.z, BULBS[(k / 4) % BULBS.length], 0.014);
    }
  }
  let low = 0;
  for (let k = 1; k < pts.length; k++) if (pts[k].y < pts[low].y) low = k;
  { const a = pts[low], b = pts[(low + 1) % pts.length], ry = Math.atan2(b.x - a.x, b.z - a.z);
    p.box(0.18, a.y - 0.01, 0.34, a.x - Math.cos(ry) * 0.11, y0, a.z + Math.sin(ry) * 0.11, modern ? 0xe8eaee : 0xd8c8a8, ry);
    p.box(0.2, 0.02, 0.36, a.x - Math.cos(ry) * 0.11, 0.36, a.z + Math.sin(ry) * 0.11, rail, ry);
    for (const s of [-1, 1]) p.box(0.016, 0.36 - a.y, 0.016, a.x - Math.cos(ry) * 0.18, a.y, a.z + Math.sin(ry) * 0.18 + s * 0.15, 0x9aa3ad, ry); }
  // baraques le long de l'allée : tir, confiserie, frites, chamboule-tout
  const stall = (x: number, z: number, c: number, kind: number) => {
    p.box(0.36, 0.2, 0.2, x, y0, z, modern ? 0xf4f2ee : C.cream);
    for (let k = 0; k < 6; k++) p.add(new THREE.BoxGeometry(0.06, 0.01, 0.14), x - 0.15 + k * 0.06, 0.22, z + 0.12, k % 2 ? C.white : c, 0, false, 0, 0.35);
    p.box(0.36, 0.05, 0.03, x, y0, z + 0.1, 0x8a6448);
    p.box(0.3, 0.05, 0.01, x, 0.26, z + 0.06, 0xffe2a0, 0, true);
    for (let k = 0; k < 6; k++) bulb(p, x - 0.15 + k * 0.06, 0.205, z + 0.19, BULBS[(k + kind) % BULBS.length], 0.012);
    if (kind === 0) for (let k = 0; k < 4; k++) { p.add(new THREE.CylinderGeometry(0.025, 0.025, 0.006, 10).rotateX(Math.PI / 2), x - 0.12 + k * 0.08, 0.15, z + 0.101, C.white); p.add(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 8).rotateX(Math.PI / 2), x - 0.12 + k * 0.08, 0.15, z + 0.103, 0xd84a3e); }
    else if (kind === 1) for (let k = 0; k < 6; k++) p.sphere(0.022, x - 0.12 + (k % 3) * 0.12, 0.08 + Math.floor(k / 3) * 0.05, z + 0.11, [0xf2a6c8, 0xf8e05a, 0x9ae8ff][k % 3]);
    else if (kind === 2) for (let k = 0; k < 5; k++) p.add(new THREE.ConeGeometry(0.014, 0.04, 6).rotateX(Math.PI), x - 0.1 + k * 0.05, 0.09, z + 0.11, 0xf2d24a);
    else for (const [dx, dy] of [[-0.03, 0], [0, 0], [0.03, 0], [-0.015, 0.03], [0.015, 0.03], [0, 0.06]]) p.cyl(0.012, 0.012, 0.028, 6, x + dx, 0.07 + dy, z + 0.11, [0xd84a3e, 0xc4cad2, 0x3c7fd8][Math.round(dy * 33) % 3]);
    figure(p, x + 0.1, z + 0.3, [0x3a5a9a, 0x8a3a3a, 0x4a6a3a, 0x5a5a6a][kind], Math.PI, false, 0x4a3426, 'cheer');
  };
  stall(-0.42, -0.48, 0xd84a3e, 0); stall(0.18, -0.48, 0xf2a6c8, 1); stall(0.3, 0.3, 0xf2c23a, 2); stall(-0.32, 0.5, 0x4fa860, 3);
  // porte d'entrée illuminée, enseigne, guichet
  for (const s of [-1, 1]) { p.box(0.09, 0.56, 0.09, s * 0.3, y0, 1.38, modern ? 0xb45ad8 : 0x8a3a3a); p.sphere(0.05, s * 0.3, 0.6, 1.38, C.gold); }
  p.add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(0), 0, 0.5, 1.38, modern ? 0xf2c23a : 0xe8c66a);
  for (let k = 0; k <= 12; k++) { const a = Math.PI * (k / 12); bulb(p, -Math.cos(a) * 0.31, 0.5 + Math.sin(a) * 0.31, 1.42, BULBS[k % BULBS.length], 0.022); }
  for (let k = 0; k < 7; k++) p.box(0.05, 0.05, 0.006, -0.18 + k * 0.06, 0.6, 1.415, modern ? 0xb45ad8 : 0xd84a3e, 0, true);
  p.box(0.18, 0.18, 0.14, -0.45, y0, 1.32, modern ? 0xf4f2ee : 0xd8c8a8); p.box(0.2, 0.03, 0.16, -0.45, 0.19, 1.32, 0xd84a3e); p.box(0.1, 0.06, 0.006, -0.45, 0.1, 1.393, 0xffe2a0, 0, true);
  // guirlandes d'ampoules le long de l'allée, sur leurs mâts
  for (const s of [-1, 1]) {
    for (const z of [-0.05, 0.6, 1.25]) p.cyl(0.008, 0.01, 0.48, 4, s * 0.22, y0, z, C.darkwood);
    for (let k = 0; k <= 26; k++) { const t = k / 26, seg = Math.floor(t * 2 - 1e-6), u = t * 2 - seg; bulb(p, s * 0.22, 0.47 - Math.sin(u * Math.PI) * 0.07, -0.05 + t * 1.3, BULBS[k % BULBS.length], 0.016); }
  }
  for (let k = 0; k <= 10; k++) { const t = k / 10; bulb(p, -0.22 + t * 0.44, 0.47 - Math.sin(t * Math.PI) * 0.05, 0.6, BULBS[(k + 1) % BULBS.length], 0.016); }
  // marchand de ballons (les ballons se balancent au vent), barbe à papa, et la foule
  figure(p, 0.12, 1.05, 0x6a4a8a, Math.PI);
  { const f = sway([0.15, 0.16, 1.05], [1, 0, 0.3], 0.18, 0.5);
    for (const [dx, dz, c] of [[0, 0, 0xd84a3e], [0.05, 0.02, 0xf2c23a], [-0.04, 0.03, 0x3c7fd8], [0.02, -0.04, 0x4fa860], [-0.02, -0.02, 0xb45ad8]] as number[][]) { f.box(0.002, 0.26, 0.002, dx, 0, dz, 0x2a2a2e); f.sphere(0.032, dx, 0.28, dz, c, 1, 1.2); } }
  p.box(0.12, 0.08, 0.07, -0.12, y0, 0.78, C.white); p.sphere(0.035, -0.12, 0.13, 0.78, 0xf2a6c8, 0, 0.9); p.cyl(0.004, 0.004, 0.2, 3, -0.08, 0.09, 0.78, C.metal); p.cone(0.06, 0.04, 8, -0.08, 0.29, 0.78, 0xd84a3e);
  for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(Math.PI / 2), -0.12 + s * 0.06, 0.03, 0.78, 0x3c3c40);
  const folk: [number, number, number, number, Pose][] = [
    [0.08, 0.3, 0x8a3a3a, 2.4, 'idle'], [-0.1, 0.05, 0x3a5a9a, 0.6, 'idle'], [0.06, -0.22, 0xd8a03a, Math.PI, 'cheer'], [-0.08, 0.42, 0x6a8a4a, 2.9, 'idle'],
    [0.1, 0.62, 0xd84a3e, 0.3, 'idle'], [-0.06, 1.2, 0x3c3c48, 0, 'idle'], [-0.55, 0.42, 0x5a5a6a, Math.PI, 'cheer'], [-0.6, -0.12, 0xe8885a, Math.PI / 2, 'cheer'],
    [0.45, -0.18, 0xf2c23a, -Math.PI / 2, 'cheer'], [0.5, 0.62, 0x4fa860, 0.8, 'cheer'], [-0.05, 0.85, 0xb45ad8, 1.6, 'idle'], [0.1, -0.05, 0x3a6ab8, -2.6, 'idle'],
    [-0.25, 1.15, 0x8a5a3a, 0.4, 'idle'], [0.38, 1.12, 0xd8786c, -0.5, 'cheer'],
  ];
  for (const [x, z, c, r, pose] of folk) figure(p, x, z, c, r, false, 0x4a3426, pose);
}

/**
 * Laboratoire (1 case) : maison de brique à toit mansardé et serre de verre, bobine de Tesla sur son socle qui crépite,
 * paratonnerre, table aux fioles colorées et le savant en blouse ; centre de recherche vitré à l'époque moderne, son antenne
 * parabolique qui tourne, panneaux solaires
 */
function lab(p: Parts, age: number) {
  sink(0.012);
  const y0 = 0.012;
  if (age >= 4) {
    // centre de recherche : deux niveaux vitrés derrière des brise-soleil blancs, nez de plancher, aileron de couleur, auvent
    // d'entrée et son enseigne lumineuse ; sur le toit, panneaux solaires, cheminées d'extraction, ventilation et mât d'antenne
    // à feu rouge ; l'antenne parabolique qui tourne, la cuve d'azote givrée et sa conduite ; devant, le parvis dallé, la
    // double hélice de l'ADN, un arbre, un banc, des vélos, les chercheurs en blouse et un visiteur
    const wall = 0xe8eaee, fin = 0x2ab0b0;
    p.box(0.98, 0.006, 0.46, 0, 0.006, 0.25, 0xd8d4cc);
    for (let k = 0; k < 7; k++) p.box(0.004, 0.003, 0.46, -0.42 + k * 0.14, 0.012, 0.25, 0xc4c0b8);
    p.box(0.62, 0.4, 0.4, -0.1, y0, -0.18, wall);
    p.box(0.6, 0.3, 0.012, -0.1, 0.06, 0.024, C.glass, 0, true); for (let k = 0; k <= 6; k++) p.box(0.012, 0.3, 0.016, -0.4 + k * 0.1, 0.06, 0.026, 0xd8dde2);
    dressBack(p, 4, -0.1, -0.18, 0.62, 0.4, y0, y0 + 0.4, 81, 2, 0.5);
    p.box(0.64, 0.05, 0.016, -0.1, y0, 0.024, 0x6a7078);
    p.box(0.64, 0.022, 0.04, -0.1, 0.2, 0.034, 0xf4f6f8);
    for (const y of [0.25, 0.285, 0.32]) p.box(0.6, 0.008, 0.045, -0.1, y, 0.058, C.white);
    p.box(0.035, 0.43, 0.05, 0.195, y0, 0.03, fin);
    // entrée : porte vitrée éclairée, auvent en porte-à-faux, enseigne et ses lettres
    p.box(0.1, 0.13, 0.008, -0.25, y0 + 0.04, 0.034, 0x9fc4dc, 0, true);
    p.box(0.24, 0.014, 0.13, -0.25, 0.175, 0.095, 0xf4f6f8);
    p.box(0.22, 0.035, 0.008, -0.25, 0.19, 0.162, 0x2a3a4a); for (let k = 0; k < 3; k++) p.box(0.03, 0.022, 0.004, -0.29 + k * 0.04, 0.197, 0.168, 0x9de0ff, 0, true);
    // toit : acrotère bleu, panneaux solaires, cheminées d'extraction, ventilation, antenne
    p.box(0.64, 0.025, 0.42, -0.1, 0.41, -0.18, 0x5a5d62);
    for (let k = 0; k < 3; k++) p.add(new THREE.BoxGeometry(0.16, 0.012, 0.12), -0.3 + k * 0.18, 0.46, -0.2, 0x2c3e5a, 0, false, 0, 0.35);
    for (let k = 0; k < 3; k++) for (let j = 1; j < 4; j++) p.add(new THREE.BoxGeometry(0.004, 0.013, 0.12), -0.38 + k * 0.18 + j * 0.04, 0.46, -0.2, 0x8a9ab8, 0, false, 0, 0.35);
    for (const x of [-0.06, 0.04]) { p.cyl(0.014, 0.014, 0.16, 6, x, 0.435, -0.34, 0xc4cad2); p.cyl(0.022, 0.022, 0.012, 6, x, 0.595, -0.34, 0x5d6168); }
    hvac(p, -0.32, 0.435, -0.34, 0.1);
    p.cyl(0.004, 0.006, 0.22, 4, 0.15, 0.435, -0.04, 0x9aa3ad); p.box(0.012, 0.012, 0.012, 0.15, 0.655, -0.04, 0xff4a3a, 0, true);
    // antenne parabolique sur son fût, qui tourne lentement
    p.cyl(0.02, 0.03, 0.2, 6, 0.32, y0, -0.25, 0xd8dde2);
    p.cyl(0.075, 0.075, 0.02, 10, 0.32, 0.2, -0.25, 0x9aa3ad);
    const D = turning([0.32, 0.21, -0.25], [0, 1, 0], 0.05);
    D.add(new THREE.SphereGeometry(0.12, 12, 4, 0, Math.PI * 2, 0, 1.1).rotateX(-1.1), 0, 0.06, 0, C.white); D.cyl(0.006, 0.006, 0.12, 4, 0, 0.06, 0.06, 0x9aa3ad);
    // cuve d'azote givrée sur ses pieds, conduite jusqu'au mur
    for (const [dx, dz] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]]) p.box(0.008, 0.04, 0.008, 0.4 + dx, y0, 0.0 + dz, 0x8a8f96);
    p.cyl(0.045, 0.045, 0.2, 10, 0.4, y0 + 0.04, 0.0, 0xf4f6f8); p.sphere(0.045, 0.4, y0 + 0.24, 0.0, 0xf4f6f8, 1, 0.5);
    for (const y of [0.1, 0.18]) p.cyl(0.047, 0.047, 0.01, 10, 0.4, y, 0.0, 0xc4d4e0);
    p.box(0.19, 0.012, 0.012, 0.305, 0.17, 0.0, 0x9aa3ad); p.box(0.03, 0.03, 0.006, 0.4, 0.13, 0.046, 0xf2c23a);
    // la double hélice de l'ADN sur son socle : deux brins de perles, leurs barreaux blancs
    p.cyl(0.05, 0.055, 0.03, 10, 0.3, y0, 0.3, 0xb8bcc4);
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7, y = y0 + 0.05 + k * 0.028, cx = Math.cos(a) * 0.032, cz = Math.sin(a) * 0.032;
      p.sphere(0.011, 0.3 + cx, y, 0.3 + cz, 0x3a8ad8); p.sphere(0.011, 0.3 - cx, y, 0.3 - cz, 0xd84a8a);
      p.box(0.064, 0.004, 0.004, 0.3, y, 0.3, C.white, -a);
    }
    // parvis : arbre, jardinière, banc, vélos ; les chercheurs en blouse (l'un tient son bloc-notes) et un visiteur qui entre
    tree(p, -0.4, 0.3, 0.8); planter(p, 0.0, 0.1, 0.2, 0.05);
    bench(p, -0.18, 0.42, 0);
    bike(p, 0.08, 0.38, 0xd8553c); bike(p, 0.15, 0.38, 0x3c7fd8);
    figure(p, 0.13, 0.22, C.white, 3); p.box(0.03, 0.04, 0.006, 0.12, 0.1, 0.19, 0x3c4a54);
    figure(p, 0.42, 0.18, C.white, -2.2, false, 0x8a5a3a);
    figure(p, -0.25, 0.2, 0x3a6ab8, Math.PI, false, 0x2a2420);
    return;
  }
  const brick = 0xa85e50;
  p.box(0.5, 0.3, 0.36, -0.12, y0, -0.2, brick);
  stones(p, -0.12, -0.02, 0.5, y0, 0.3, 0, dark(brick, 0.86), 0.4, 395);
  windows(p, [-0.3, -0.12, 0.06], 0.1, -0.012, 0.07, 0.12, 0xe2d8c4);
  p.box(0.08, 0.15, 0.012, -0.12, y0, -0.014, 0x4a3a30);
  // toit mansardé d'ardoise, ses lucarnes, le paratonnerre
  p.add(new THREE.CylinderGeometry(0.2, 0.3, 0.12, 4, 1).rotateY(Math.PI / 4).scale(1.18, 1, 0.85), -0.12, 0.37, -0.2, C.slate);
  for (const x of [-0.24, 0]) { p.box(0.06, 0.06, 0.04, x, 0.36, -0.03, 0xe2d8c4); p.box(0.04, 0.04, 0.004, x, 0.37, -0.01, C.win, 0, true); }
  p.cyl(0.004, 0.004, 0.18, 4, 0.0, 0.43, -0.25, 0x9aa3ad); p.sphere(0.012, 0.0, 0.61, -0.25, C.gold);
  // serre de verre accolée
  p.box(0.2, 0.2, 0.3, 0.27, y0, -0.24, C.glass, 0, true);
  for (let k = 0; k <= 4; k++) p.box(0.204, 0.204, 0.008, 0.27, y0, -0.39 + k * 0.075, 0x3c4a44);
  p.gable(0.2, 0.08, 0.3, 0.27, 0.212, -0.24, C.glass, Math.PI / 2);
  for (let k = 0; k < 4; k++) p.sphere(0.03, 0.22 + (k % 2) * 0.1, 0.06, -0.33 + k * 0.06, 0x4f8a44, 0, 0.9);
  // bobine de Tesla qui crépite (éclairs figés qui luisent) sur son socle de pierre
  p.box(0.12, 0.05, 0.12, 0.28, y0, 0.22, C.stone);
  p.cyl(0.028, 0.028, 0.2, 10, 0.28, 0.06, 0.22, 0xc87a3a); for (let k = 0; k < 8; k++) p.cyl(0.031, 0.031, 0.006, 10, 0.28, 0.07 + k * 0.022, 0.22, 0xe8a060);
  p.add(new THREE.TorusGeometry(0.045, 0.016, 6, 14).rotateX(Math.PI / 2), 0.28, 0.28, 0.22, 0xc4cad2);
  for (const [a, l] of [[0.4, 0.09], [2.4, 0.07], [4.2, 0.1]]) { p.add(new THREE.BoxGeometry(l, 0.006, 0.006), 0.28 + Math.cos(a) * 0.07, 0.29, 0.22 + Math.sin(a) * 0.07, 0xb8e0ff, -a, true, 0.4); }
  // table aux fioles colorées, le savant en blouse blanche, l'enseigne
  p.box(0.18, 0.012, 0.08, -0.2, 0.08, 0.22, C.wood); for (const s of [-1, 1]) p.box(0.012, 0.07, 0.06, -0.2 + s * 0.08, y0, 0.22, C.darkwood);
  for (const [dx, c] of [[-0.06, 0x7aff8a], [-0.02, 0xd86aff], [0.03, 0xffb84a], [0.07, 0x6ac8ff]] as number[][]) { p.cyl(0.012, 0.016, 0.03, 6, -0.2 + dx, 0.092, 0.22, c); p.cyl(0.004, 0.004, 0.02, 4, -0.2 + dx, 0.122, 0.22, 0xe8f2f6); }
  figure(p, -0.2, 0.33, C.white, Math.PI);
  p.box(0.22, 0.05, 0.01, -0.12, 0.25, -0.012, 0x2c3e4a); for (let k = 0; k < 6; k++) p.box(0.022, 0.025, 0.004, -0.2 + k * 0.032, 0.262, -0.005, C.gold);
}

/**
 * Aérodrome (3 × 3) : prairie et piste d'herbe tondue, balises, manche à air au vent, hangar de bois à voûte (de métal ensuite)
 * et son biplan à l'hélice qui tourne (avion de tourisme à l'époque moderne), mât d'amarrage du dirigeable, aire des
 * montgolfières, club-house et sa terrasse, fûts d'essence, curieux derrière la barrière
 */
function aerodrome(p: Parts, age: number) {
  sink(0.012);
  const modern = age >= 4, y0 = 0.012;
  sink(0.012);
  // piste d'herbe tondue (bitume à l'époque moderne) et ses balises
  p.box(2.7, 0.006, 0.5, 0, y0, 0.75, modern ? 0x5d6169 : 0x7fbc6a);
  if (modern) for (let x = -1.2; x <= 1.21; x += 0.24) p.box(0.12, 0.004, 0.02, x, y0 + 0.006, 0.75, C.white);
  else for (let k = 0; k < 9; k++) p.box(0.3, 0.004, 0.5, -1.2 + k * 0.3, y0 + 0.003, 0.75, k % 2 ? 0x86c272 : 0x78b464);
  for (let x = -1.3; x <= 1.31; x += 0.26) for (const z of [0.48, 1.02]) p.box(0.04, 0.02, 0.04, x, y0, z, modern ? 0xfff1c9 : C.white, 0, modern);
  // manche à air au bout de son mât, qui flotte
  p.cyl(0.006, 0.006, 0.42, 4, 1.3, y0, 0.3, 0x9aa3ad);
  { const f = sway([1.3, 0.42, 0.3], [0, 1, 0], 0.5, 0.6); f.add(new THREE.ConeGeometry(0.035, 0.18, 8, 1, true).rotateZ(Math.PI / 2), 0.09, 0, 0, 0xf28a3c); for (const d of [0.05, 0.12]) f.add(new THREE.CylinderGeometry(0.03 - d * 0.1, 0.03 - d * 0.1, 0.02, 8, 1, true).rotateZ(Math.PI / 2), d, 0, 0, C.white); }
  // hangar à voûte, grand ouvert, et l'avion devant
  const gx = -0.75, gz = -0.85;
  p.add(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 16, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), gx, y0, gz, modern ? 0xb8c2cc : 0x8a6448);
  for (let k = 0; k <= 4; k++) p.add(new THREE.TorusGeometry(0.425, 0.01, 3, 16, Math.PI), gx, y0, gz - 0.44 + k * 0.22, modern ? 0x8a96a2 : 0x5a4232);
  p.add(new THREE.CircleGeometry(0.4, 16, 0, Math.PI), gx, y0, gz - 0.449, modern ? 0x9aa6b2 : 0x6a4c36);
  p.add(new THREE.CircleGeometry(0.36, 16, 0, Math.PI), gx, y0, gz + 0.452, 0x2a2622);
  const ax = -0.75, az = -0.15;
  if (!modern) {
    // biplan de toile : fuselage, deux ailes et leurs mâts, empennage, roues, hélice qui tourne
    p.box(0.07, 0.07, 0.42, ax, 0.1, az, 0xd8c8a0); p.box(0.05, 0.04, 0.1, ax, 0.16, az - 0.02, 0x5a4a3a);
    for (const y of [0.1, 0.24]) p.box(0.62, 0.012, 0.11, ax, y, az + 0.08, 0xc8b890);
    for (const s of [-1, 1]) for (const dz of [0.04, 0.12]) p.box(0.008, 0.14, 0.008, ax + s * 0.24, 0.1, az + dz, 0x5a4a3a);
    p.box(0.2, 0.01, 0.07, ax, 0.12, az - 0.2, 0xc8b890); p.box(0.01, 0.08, 0.07, ax, 0.12, az - 0.2, 0xd84a3e);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 10).rotateZ(Math.PI / 2), ax + s * 0.06, 0.03, az + 0.12, 0x2a2a2e);
    p.box(0.1, 0.006, 0.006, ax, 0.04, az + 0.12, 0x5a4a3a);
    const pr = turning([ax, 0.1, az + 0.22], [0, 0, 1], 3);
    pr.box(0.2, 0.02, 0.008, 0, 0, 0, 0x6a4a34); pr.cyl(0.014, 0.014, 0.02, 6, 0, -0.01, 0, 0x9aa3ad);
    figure(p, ax + 0.2, az + 0.25, 0x6a4a34, Math.PI);
  } else {
    // avion de tourisme à aile haute
    p.box(0.08, 0.08, 0.36, ax, 0.08, az, C.white); p.box(0.06, 0.05, 0.1, ax, 0.14, az + 0.06, 0x86c4d8);
    p.box(0.64, 0.012, 0.1, ax, 0.17, az + 0.04, C.white); p.box(0.66, 0.008, 0.02, ax, 0.165, az + 0.06, 0xd84a3e);
    p.box(0.2, 0.01, 0.06, ax, 0.11, az - 0.18, C.white); p.box(0.01, 0.08, 0.07, ax, 0.11, az - 0.18, 0x3a6ab8);
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10).rotateZ(Math.PI / 2), ax + s * 0.06, 0.025, az + 0.04, 0x2a2a2e);
    const pr = turning([ax, 0.09, az + 0.19], [0, 0, 1], 3);
    pr.box(0.16, 0.016, 0.006, 0, 0, 0, 0x2a2a2e);
  }
  // mât d'amarrage du dirigeable : treillis, plate-forme, cône d'amarrage, échelle
  const mx = 0.95, mz = -0.95;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add(new THREE.BoxGeometry(0.014, 1.0, 0.014).translate(0, 0.5, 0), mx + dx * 0.07, y0, mz + dz * 0.07, modern ? 0xd8dde2 : 0x5a5a62, 0, false, -dx * 0.05, dz * 0.05);
  for (let k = 1; k < 6; k++) p.box(0.16 - k * 0.01, 0.008, 0.16 - k * 0.01, mx, k * 0.17, mz, modern ? 0xd8dde2 : 0x5a5a62);
  p.box(0.12, 0.016, 0.12, mx, 1.0, mz, modern ? 0xd8dde2 : 0x5a5a62); p.cone(0.03, 0.06, 6, mx, 1.02, mz, modern ? 0xd84a3e : C.gold);
  // aire des montgolfières : rond de terre battue, nacelles et brûleurs au sol, enveloppe couchée qu'on déploie
  const bx = 0.75, bz = 0.05;
  p.cyl(0.36, 0.36, 0.006, 20, bx, y0, bz, 0xcdb890);
  for (const [dx, dz] of [[-0.18, 0.12], [0.16, -0.1]]) { p.box(0.08, 0.06, 0.08, bx + dx, y0, bz + dz, 0xb08a5a); p.box(0.084, 0.01, 0.084, bx + dx, y0 + 0.06, bz + dz, 0x6a4c36); }
  for (let k = 0; k < 6; k++) p.add(new THREE.IcosahedronGeometry(0.06, 0).scale(1.6, 0.25, 1), bx + 0.0 + k * 0.05, y0 + 0.01, bz + 0.18 - k * 0.04, [0xd84a3e, 0xf2c23a][k % 2], 0.6);
  for (const [x, z, c, r] of [[bx - 0.3, bz + 0.2, 0x8a3a3a, 1.2], [bx + 0.3, bz - 0.25, 0x3a5a8a, -2]] as number[][]) figure(p, x, z, c, r);
  // club-house, sa terrasse, son drapeau ; fûts d'essence
  p.box(0.5, 0.24, 0.3, -0.05, y0, -1.1, modern ? 0xe8eaee : 0xd8c8a8);
  windows(p, [-0.2, -0.05, 0.1], 0.08, -0.946, 0.07, 0.09, C.white);
  if (modern) p.box(0.52, 0.03, 0.32, -0.05, 0.25, -1.1, 0x5a5d62); else roof(p, -0.05, 0.252, -1.1, { w: 0.5, d: 0.3, h: 0.12, color: 0xb8644a, wall: 0xd8c8a8, tiles: true });
  for (const x of [-0.2, 0.1]) { p.cyl(0.04, 0.04, 0.006, 8, x, 0.08, -0.82, C.white); p.cyl(0.005, 0.005, 0.07, 4, x, y0, -0.82, 0x3c3c40); p.cyl(0.003, 0.003, 0.18, 3, x, 0.08, -0.82, 0x3c3c40); p.cone(0.07, 0.04, 8, x, 0.25, -0.82, x < 0 ? 0xd84a3e : 0xf2c23a); }
  p.cyl(0.004, 0.004, 0.5, 4, 0.3, y0, -1.1, C.metal); sway([0.3, 0.5, -1.1], [0, 1, 0], 0.4, 1.1).box(0.1, 0.06, 0.004, 0.05, 0, 0, TEAM_FLAG);
  for (const [x, z] of [[-0.25, -0.45], [-0.18, -0.48], [-0.22, -0.38]]) { p.cyl(0.026, 0.026, 0.07, 8, x, y0, z, 0xb83a32); p.cyl(0.027, 0.027, 0.006, 8, x, y0 + 0.05, z, 0x3c3c40); }
  // barrière blanche et les curieux
  for (let k = 0; k <= 12; k++) p.box(0.01, 0.06, 0.01, -1.4 + k * 0.233, y0, 1.35, C.white);
  p.box(2.8, 0.01, 0.01, 0, y0 + 0.05, 1.35, C.white);
  for (const [x, c] of [[-0.6, 0xd84a3e], [-0.45, 0x3a6ab8], [0.2, 0xf2c23a], [0.35, 0x6a4a8a], [0.9, 0x4a6a3a]] as number[][]) figure(p, x, 1.42, c, Math.PI);
}

/**
 * Manoir (2 × 2) : logis de pierre à haut toit d'ardoise, tour ronde coiffée en poivrière, aile à colombages, cheminées qui
 * fument, jardin clos de buis et sa fontaine, portail ; hôtel particulier à l'âge industriel (façade de pierre blonde,
 * toit mansardé et ses lucarnes, fronton, perron, grille dorée, cour de gravier, parterres, fiacre) ; villa contemporaine à
 * l'époque moderne (étage bardé de bois en porte-à-faux, baies vitrées, toit végétalisé, garage, piscine à débordement,
 * cuisine d'été, jardin paysager)
 */
function manor(p: Parts, age: number) {
  sink(0.012);
  const y0 = 0.012;
  if (age >= 4) {
    // la villa contemporaine : rez-de-chaussée tout vitré sous un étage bardé de bois en porte-à-faux, toit végétalisé et
    // panneaux solaires, garage et borne de recharge ; piscine à débordement, plage de bois, transats, parasol, cuisine
    // d'été et brasero ; jardin paysager, clôture à lames et portail ; la famille au bord de l'eau
    const render = 0xf4f2ee, clad = 0x8a5a3a, dk = 0x2e3238, glass = 0x9fc4dc;
    p.box(1.9, 0.006, 1.9, 0, y0, 0, 0x8fc47e);
    for (let k = 0; k < 8; k++) p.box(1.9, 0.002, 0.12, 0, y0 + 0.006, 0.36 + k * 0.075, k % 2 ? 0x86bc76 : 0x96cc86);
    // le rez-de-chaussée : socle enduit, grandes baies et leurs montants, le salon qu'on voit dedans
    p.box(1.0, 0.3, 0.56, -0.25, y0, -0.5, render);
    p.box(0.92, 0.26, 0.012, -0.25, y0 + 0.02, -0.218, glass, 0, true);
    for (let k = 0; k <= 6; k++) p.box(0.008, 0.26, 0.016, -0.71 + k * 0.153, y0 + 0.02, -0.214, dk);
    p.box(0.3, 0.05, 0.12, -0.45, y0, -0.32, 0x6a7a8a); p.box(0.3, 0.06, 0.03, -0.45, y0 + 0.05, -0.37, 0x6a7a8a);
    p.cyl(0.004, 0.004, 0.16, 4, -0.15, y0, -0.32, dk); p.cone(0.03, 0.03, 8, -0.15, y0 + 0.16, -0.32, 0xf2e2b0, true);
    // l'étage en porte-à-faux, son bardage, son bandeau vitré, son balcon de verre
    p.box(0.82, 0.25, 0.64, 0.05, 0.31, -0.5, clad);
    for (let x = -0.35; x < 0.46; x += 0.035) p.box(0.006, 0.25, 0.004, x, 0.31, -0.178, dark(clad, 0.8));
    p.box(0.62, 0.11, 0.012, 0.05, 0.38, -0.175, dk); p.box(0.6, 0.09, 0.014, 0.05, 0.39, -0.174, glass, 0, true);
    p.box(0.5, 0.012, 0.2, -0.55, 0.31, -0.12, 0xd8d6d0); p.box(0.5, 0.07, 0.006, -0.55, 0.32, -0.02, 0xbfe0ee); p.box(0.5, 0.006, 0.008, -0.55, 0.39, -0.02, 0x8a8f96);
    // le toit végétalisé, ses panneaux solaires, le puits de lumière
    p.box(0.84, 0.02, 0.66, 0.05, 0.56, -0.5, 0xd8d6d0);
    p.box(0.74, 0.012, 0.56, 0.05, 0.58, -0.5, 0x6fa85a);
    for (let k = 0; k < 3; k++) { p.add(new THREE.BoxGeometry(0.2, 0.008, 0.14), -0.2 + k * 0.24, 0.62, -0.62, 0x2a3a6a, 0, false, 0, -0.3); for (let j = 0; j < 3; j++) p.add(new THREE.BoxGeometry(0.004, 0.009, 0.14), -0.27 + k * 0.24 + j * 0.07, 0.621, -0.62, 0x8a9ab8, 0, false, 0, -0.3); }
    p.box(0.14, 0.03, 0.14, 0.3, 0.59, -0.38, 0xbfe0ee, 0, true);
    // le garage, sa porte à lames de bois, la borne, la voiture, l'allée
    p.box(0.42, 0.26, 0.5, 0.62, y0, -0.52, 0xd8d6d0); p.box(0.44, 0.02, 0.52, 0.62, 0.27, -0.52, dk);
    p.box(0.34, 0.2, 0.012, 0.62, y0, -0.264, 0xa87a50); for (let k = 0; k < 7; k++) p.box(0.34, 0.004, 0.014, 0.62, y0 + 0.02 + k * 0.026, -0.263, 0x8a5a3a);
    p.box(0.03, 0.08, 0.02, 0.86, y0, -0.24, dk); p.box(0.02, 0.02, 0.004, 0.86, y0 + 0.05, -0.229, 0x3aff7a, 0, true);
    p.box(0.36, 0.006, 0.8, 0.62, y0, 0.15, 0xb8b4ac);
    p.box(0.15, 0.07, 0.28, 0.62, y0 + 0.03, 0.0, 0x2a2e34); p.box(0.13, 0.055, 0.16, 0.62, y0 + 0.1, -0.01, 0x9fc4dc);
    for (const z of [-0.09, 0.09]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateZ(Math.PI / 2), 0.62 + s * 0.075, y0 + 0.03, z, 0x1e1e22);
    for (const s of [-1, 1]) p.box(0.026, 0.012, 0.004, 0.62 + s * 0.05, y0 + 0.07, 0.141, 0xfff1c9, 0, true);
    // la piscine à débordement, sa margelle, ses spots, son échelle, la bouée flamant
    p.box(0.98, 0.03, 0.5, -0.3, y0, 0.3, 0xe8e2d4);
    p.box(0.88, 0.012, 0.4, -0.3, y0 + 0.025, 0.3, 0x3f8fb8); waterRect(p, -0.3, y0 + 0.038, 0.3, 0.88, 0.4, 0, true, 0x4cb6d8);
    p.box(0.88, 0.016, 0.02, -0.3, y0, 0.56, 0xd8e4ea); p.water(sheetWater(0.88, 0.022, 0.012), -0.3, y0 + 0.016, 0.502, 0xbfe8f4);
    for (let k = 0; k < 4; k++) p.box(0.03, 0.006, 0.006, -0.66 + k * 0.24, y0 + 0.02, 0.501, 0xe8f8ff, 0, true);
    for (const s of [-1, 1]) p.add(new THREE.TorusGeometry(0.03, 0.004, 3, 8, Math.PI), 0.12, y0 + 0.04, 0.2 + s * 0.04, 0xc4cad2, Math.PI / 2);
    p.add(new THREE.TorusGeometry(0.04, 0.014, 5, 12).rotateX(Math.PI / 2), -0.45, y0 + 0.04, 0.32, 0xf28aa8);
    p.cyl(0.006, 0.006, 0.05, 4, -0.41, y0 + 0.04, 0.32, 0xf28aa8); p.sphere(0.012, -0.41, y0 + 0.09, 0.33, 0xf28aa8);
    // la plage de bois, les transats et leurs serviettes, le parasol
    p.box(0.98, 0.012, 0.18, -0.3, y0, 0.0, 0xb08968); for (let k = 0; k < 12; k++) p.box(0.004, 0.013, 0.18, -0.77 + k * 0.08, y0, 0.0, 0x8a6a4a);
    for (const [x, c] of [[-0.62, 0xf2c23a], [-0.42, 0x3a6ab8]] as number[][]) {
      p.box(0.07, 0.012, 0.14, x, y0 + 0.03, 0.01, C.white); p.add(new THREE.BoxGeometry(0.07, 0.012, 0.06), x, y0 + 0.06, -0.08, C.white, 0, false, 0, 0.7);
      p.box(0.05, 0.004, 0.1, x, y0 + 0.042, 0.02, c);
    }
    p.cyl(0.005, 0.005, 0.26, 4, -0.52, y0, 0.08, C.metal); p.cone(0.15, 0.05, 8, -0.52, y0 + 0.26, 0.08, 0xf4f2ee);
    // la cuisine d'été et sa table, le brasero
    p.box(0.26, 0.08, 0.07, 0.15, y0, -0.06, 0x5d6168); p.box(0.27, 0.01, 0.08, 0.15, y0 + 0.08, -0.06, 0xd8d6d0);
    p.box(0.06, 0.03, 0.05, 0.08, y0 + 0.09, -0.06, 0x2a2a2e);
    p.box(0.2, 0.012, 0.1, 0.15, y0 + 0.06, 0.12, 0xb08968); for (const s of [-1, 1]) for (const d of [-0.06, 0.06]) p.box(0.03, 0.04, 0.03, 0.15 + d, y0, 0.12 + s * 0.08, dk);
    p.cyl(0.04, 0.035, 0.03, 10, 0.32, y0, 0.32, 0x3c3c40); p.cone(0.025, 0.04, 6, 0.32, y0 + 0.03, 0.32, 0xff9a3a, true);
    // le jardin : haies, cyprès, oliviers en pots, graminées, pas japonais, massifs
    hedge(p, -0.3, 0.88, 1.2, 0.05, 0.08, y0);
    for (const x of [-0.9, 0.36]) { p.cyl(0.02, 0.03, 0.1, 5, x, y0, -0.9, C.darkwood); p.cone(0.07, 0.4, 7, x, y0 + 0.08, -0.9, 0x3f6a46); }
    for (const [x, z] of [[-0.88, 0.1], [0.38, 0.5]]) { p.cyl(0.05, 0.04, 0.06, 8, x, y0, z, 0xd8c8b0); p.cyl(0.008, 0.01, 0.1, 4, x, y0 + 0.06, z, 0x7a6355); p.sphere(0.07, x, y0 + 0.2, z, 0x9ab07a, 0, 0.75); }
    for (let k = 0; k < 6; k++) p.cone(0.03, 0.08, 5, -0.9 + k * 0.05, y0, 0.62 + (k % 2) * 0.04, 0xc8c47a);
    for (let k = 0; k < 4; k++) p.box(0.08, 0.006, 0.06, 0.36, y0, 0.66 + k * 0.08, 0xd8d0c0);
    for (const [x, z, c] of [[-0.2, 0.68, C.pink], [-0.05, 0.7, 0xd84a3e], [0.1, 0.68, C.lav]] as number[][]) p.sphere(0.035, x, y0 + 0.02, z, c, 0, 0.7);
    // la clôture à lames, le portail, la boîte aux lettres, les bornes lumineuses
    for (let k = 0; k < 26; k++) { const x = -0.94 + k * 0.05; if (Math.abs(x - 0.36) < 0.07 || Math.abs(x - 0.62) < 0.18) continue; p.box(0.03, 0.1, 0.008, x, y0, 0.94, 0x5a4a3a); }
    p.box(0.04, 0.06, 0.03, 0.85, y0 + 0.05, 0.92, dk);
    for (const x of [0.3, 0.42]) { p.box(0.016, 0.05, 0.016, x, y0, 0.92, dk); p.box(0.018, 0.01, 0.018, x, y0 + 0.05, 0.92, 0xfff1c9, 0, true); }
    tree(p, -0.86, -0.38, 0.7);
    // la famille : au transat, à la plancha, un enfant au bord de l'eau
    seated(p, -0.62, y0 + 0.03, 0.02, Math.PI, 0xd84a3e);
    figure(p, 0.15, -0.14, 0x3a6ab8, 0, false, 0x4a3426, 'idle');
    figure(p, -0.05, 0.08, 0xf2c23a, Math.PI, false, 0x8a5a3a, 'cheer');
    return;
  }
  if (age === 3) {
    // hôtel particulier : corps de logis à deux étages, toit mansardé, lucarnes, fronton et perron
    const st = 0xe8dcc4, cream = 0xf4ead6, x0 = 0, z0 = -0.45, W = 1.4, D = 0.5, H = 0.44;
    p.box(W, H, D, x0, y0, z0, st);
    for (const y of [0.2, H - 0.02]) p.box(W + 0.03, 0.025, D + 0.03, x0, y, z0, cream);
    dressBack(p, 3, x0, z0, W, D, y0, H, 68, 2, 1);
    const xs = [-0.55, -0.38, -0.21, 0.21, 0.38, 0.55];
    windows(p, xs, 0.05, z0 + D / 2 + 0.01, 0.07, 0.12, cream); windows(p, xs, 0.25, z0 + D / 2 + 0.01, 0.07, 0.12, cream);
    for (const x of xs) for (const s of [-1, 1]) p.box(0.02, 0.12, 0.006, x + s * 0.055, 0.25, z0 + D / 2 + 0.014, 0x5a7a8a);
    p.add(new THREE.CylinderGeometry(0.62, 0.78, 0.2, 4, 1).rotateY(Math.PI / 4).scale(1.27, 1, 0.42), x0, H + y0 + 0.1, z0, C.slate);
    p.box(1.0, 0.04, 0.18, x0, H + 0.21, z0, dark(C.slate, 0.85));
    for (const x of [-0.45, -0.15, 0.15, 0.45]) { p.box(0.08, 0.1, 0.06, x, H + 0.04, z0 + 0.23, cream); p.box(0.05, 0.06, 0.004, x, H + 0.05, z0 + 0.262, C.win, 0, true); p.gable(0.08, 0.04, 0.06, x, H + 0.14, z0 + 0.23, C.slate); }
    for (const s of [-1, 1]) { p.box(0.08, 0.16, 0.08, s * 0.55, H + 0.15, z0, st); p.box(0.1, 0.02, 0.1, s * 0.55, H + 0.31, z0, cream); smoke(s * 0.55, H + 0.36, z0, 1); }
    p.box(0.36, H + 0.04, 0.06, x0, y0, z0 + D / 2 + 0.02, cream);
    p.gable(0.4, 0.1, 0.08, x0, H + 0.05, z0 + D / 2 + 0.02, cream);
    p.box(0.12, 0.2, 0.012, x0, 0.04, z0 + D / 2 + 0.054, 0x4a3a30); archTop(p, x0, 0.24, z0 + D / 2 + 0.054, 0.06, C.glass, true);
    for (let k = 0; k < 3; k++) p.box(0.3 - k * 0.04, 0.03, 0.05, x0, y0 + k * 0.02, z0 + D / 2 + 0.08 + k * 0.04, cream);
    // cour de gravier, parterres bordés de buis, grille dorée et son portail, fiacre, réverbères
    p.box(0.5, 0.008, 0.9, 0, y0, 0.45, 0xe2d6bc);
    for (const s of [-1, 1]) {
      p.box(0.55, 0.012, 0.6, s * 0.62, y0, 0.45, 0x8fc47e);
      hedge(p, s * 0.62, 0.17, 0.55, 0.035, 0.05, 0.02); hedge(p, s * 0.62, 0.73, 0.55, 0.035, 0.05, 0.02);
      for (let k = 0; k < 5; k++) p.sphere(0.022, s * (0.42 + k * 0.1), 0.04, 0.45, [C.pink, 0xd84a3e, C.butter, C.lav, 0xf2a6c8][k], 0, 0.8);
      lampPost(p, s * 0.28, 0.85, 0.3);
    }
    for (let i = 0; i <= 30; i++) { const x = -0.95 + i * 0.0633; if (Math.abs(x) < 0.2) continue; p.box(0.008, 0.16, 0.008, x, y0, 0.95, 0x2a2a2e); p.cone(0.008, 0.02, 4, x, 0.17, 0.95, C.gold); }
    for (const s of [-1, 1]) { p.box(0.05, 0.22, 0.05, s * 0.22, y0, 0.95, st); p.sphere(0.03, s * 0.22, 0.26, 0.95, cream); p.box(0.4, 0.008, 0.01, s * 0.6, 0.06, 0.95, 0x2a2a2e); }
    p.box(0.1, 0.08, 0.16, 0.08, 0.06, 0.32, 0x2c4a3e); p.box(0.11, 0.015, 0.17, 0.08, 0.14, 0.32, 0x1e1e22);
    for (const [dx, dz] of [[-0.06, -0.05], [0.06, -0.05], [-0.06, 0.06], [0.06, 0.06]]) p.add(new THREE.TorusGeometry(0.03, 0.006, 3, 10).rotateY(Math.PI / 2), 0.08 + dx, 0.05, 0.32 + dz, 0x2a2a2e);
    p.box(0.05, 0.06, 0.14, 0.08, 0.06, 0.46, 0x3e3434); p.box(0.03, 0.05, 0.04, 0.08, 0.11, 0.53, 0x3e3434);
    for (const [x, z, c, r] of [[-0.12, 0.2, 0x2a2a2e, 0.2], [-0.05, 0.6, 0x8a3a5a, 3]] as number[][]) figure(p, x, z, c, r);
    return;
  }
  // manoir : logis de pierre à haut toit, tour ronde en poivrière, aile à colombages, jardin clos
  const stone = 0xd8d0c0, x0 = -0.15, z0 = -0.45;
  p.box(1.0, 0.36, 0.5, x0, y0, z0, stone);
  stones(p, x0, z0 + 0.25, 1.0, y0, 0.36, 0, dark(stone, 0.86), 0.45, 401);
  roof(p, x0, 0.372, z0, { w: 1.0, d: 0.5, h: 0.32, color: C.slate, wall: stone, courses: true });
  dressBack(p, 2, x0, z0, 1.0, 0.5, y0, 0.372, 67, 0, 1);
  windows(p, [x0 - 0.3, x0 - 0.1, x0 + 0.1, x0 + 0.3], 0.18, z0 + 0.26, 0.06, 0.1, 0xece4d4);
  p.box(0.12, 0.18, 0.016, x0, y0, z0 + 0.255, 0x5a4434); archTop(p, x0, 0.19, z0 + 0.258, 0.06, 0x5a4434);
  for (const x of [x0 - 0.38, x0 + 0.38]) { p.box(0.09, 0.22, 0.09, x, 0.5, z0, stone); smoke(x, 0.74, z0, 1); }
  for (const x of [x0 - 0.2, x0 + 0.2]) { p.box(0.08, 0.1, 0.08, x, 0.42, z0 + 0.16, stone); p.box(0.05, 0.06, 0.004, x, 0.43, z0 + 0.201, C.win, 0, true); p.gable(0.08, 0.06, 0.08, x, 0.52, z0 + 0.16, C.slate); }
  // tour ronde en poivrière à l'angle, girouette
  p.cyl(0.16, 0.17, 0.6, 12, x0 + 0.55, y0, z0 + 0.2, stone);
  for (const y of [0.18, 0.4]) p.box(0.02, 0.07, 0.04, x0 + 0.55, y, z0 + 0.37, C.win, 0, true);
  p.cone(0.21, 0.42, 12, x0 + 0.55, 0.61, z0 + 0.2, C.slate);
  p.cyl(0.004, 0.004, 0.1, 4, x0 + 0.55, 1.02, z0 + 0.2, 0x3c3c40); p.box(0.06, 0.03, 0.004, x0 + 0.58, 1.1, z0 + 0.2, C.gold);
  // aile à colombages
  p.box(0.36, 0.28, 0.36, x0 - 0.62, y0, z0 + 0.05, C.cream);
  for (const x of [-0.14, 0, 0.14]) p.box(0.02, 0.28, 0.006, x0 - 0.62 + x, y0, z0 + 0.233, C.darkwood);
  p.box(0.36, 0.02, 0.006, x0 - 0.62, 0.14, z0 + 0.233, C.darkwood);
  for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.02, 0.16, 0.006), x0 - 0.62 + s * 0.07, 0.14, z0 + 0.234, C.darkwood, 0, false, s * 0.6);
  roof(p, x0 - 0.62, 0.292, z0 + 0.05, { w: 0.36, d: 0.36, h: 0.2, color: 0x8a5a44, wall: C.cream, ry: Math.PI / 2, courses: true });
  // jardin clos : murets, allées, buis, fontaine, portail
  p.box(1.9, 0.006, 1.0, 0, y0, 0.45, 0x8fc47e);
  for (const [w, d, x, z] of [[1.9, 0.05, 0, 0.95], [0.05, 0.98, -0.95, 0.46], [0.05, 0.98, 0.95, 0.46]]) p.box(w, 0.1, d, x, y0, z, stone);
  p.box(0.2, 0.008, 0.9, 0, y0 + 0.006, 0.47, 0xe2d6bc); p.box(1.6, 0.008, 0.16, 0, y0 + 0.006, 0.5, 0xe2d6bc);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { hedge(p, sx * 0.5, 0.5 + sz * 0.25, 0.5, 0.2, 0.06, 0.02); p.sphere(0.04, sx * 0.5, 0.06, 0.5 + sz * 0.25, 0x5f9a4a, 0, 1.2); }
  p.cyl(0.13, 0.14, 0.05, 12, 0, y0, 0.5, stone); waterPool(p, 0, 0.06 + 0.008, 0.5, 0.11, 12); p.cyl(0.015, 0.02, 0.12, 6, 0, 0.06, 0.5, stone); p.cyl(0.04, 0.03, 0.02, 8, 0, 0.18, 0.5, stone);
  for (const s of [-1, 1]) { p.box(0.07, 0.2, 0.07, s * 0.14, y0, 0.95, stone); p.sphere(0.03, s * 0.14, 0.24, 0.95, stone); }
  p.box(0.2, 0.14, 0.012, 0, y0, 0.95, C.darkwood);
  tree(p, 0.75, 0.25, 0.8); figure(p, -0.3, 0.68, 0x8a3a5a, 2.6); figure(p, 0.3, 0.3, 0x5a6a3a, -0.6);
}

// ---------------- Âge futuriste ----------------

/** Blanc nacré, verre bleu-vert (sombre, pour que l'eau des toits ne s'y trompe pas), acier, végétation, néons */
const F = {
  white: 0xf4f6f8, pearl: 0xe2e8ec, glass: 0x6e9ab0, glass2: 0x8aa8a4, smoke: 0x2e3e50, steel: 0x8a929c, dark: 0x3a4250,
  leaf: 0x6fc87a, leaf2: 0x58b068, neon: 0x5af0ff, pink: 0xff5ad8, mint: 0x7affc0, gold: 0xffd25a, warm: 0xfff1c9,
};
const NEONS = [F.neon, F.pink, F.mint, F.gold];
/** Hauteur des tours d'habitation futuristes selon leur rang dans la ligne d'horizon (immeuble bas, tour, grande tour, gratte-ciel) */
export const FUTURE_HOUSE_H = [2.0, 2.7, 3.4, 3.9];

/** Anneau lumineux couché, de rayon r, à la hauteur y */
function neonRing(p: Parts, r: number, y: number, x: number, z: number, color: number, tube = 0.006, seg = 28) {
  p.add(new THREE.TorusGeometry(r, tube, 4, seg).rotateX(Math.PI / 2), x, y, z, color, 0, 'neon');
}

/** Jardin suspendu posé à la hauteur y : pelouse, arbustes ronds et un arbre */
function skyGarden(p: Parts, x: number, y: number, z: number, r: number, seed: number) {
  p.cyl(r, r, 0.014, 10, x, y, z, F.leaf2);
  for (let k = 0; k < 4; k++) { const a = seed + k * 1.57; p.sphere(0.028 + (k % 2) * 0.012, x + Math.cos(a) * r * 0.65, y + 0.03, z + Math.sin(a) * r * 0.65, k % 2 ? F.leaf : F.leaf2, 0, 0.8); }
  p.cyl(0.008, 0.01, 0.07, 5, x, y + 0.014, z, C.wood);
  p.sphere(0.05, x, y + 0.1, z, F.leaf, 0, 1.1);
}

/** Petit drone (rotors, ventre lumineux), dessiné en (x, y, z), cap `ry` ; une caisse sous le ventre s'il livre */
function drone(p: Parts, x: number, y: number, z: number, ry = 0, crate = false) {
  p.box(0.05, 0.016, 0.05, x, y, z, F.dark, ry);
  p.box(0.03, 0.006, 0.03, x, y - 0.006, z, F.neon, ry, 'neon');
  for (let k = 0; k < 4; k++) {
    const a = ry + Math.PI / 4 + k * Math.PI / 2, rx = x + Math.sin(a) * 0.04, rz = z + Math.cos(a) * 0.04;
    p.box(0.03, 0.006, 0.006, (x + rx) / 2, y + 0.006, (z + rz) / 2, F.steel, a + Math.PI / 2);
    p.cyl(0.018, 0.018, 0.003, 8, rx, y + 0.014, rz, 0xd8dce2);
  }
  if (crate) { p.box(0.008, 0.03, 0.008, x, y - 0.03, z, F.steel); p.box(0.04, 0.03, 0.04, x, y - 0.06, z, 0xd8b04a, ry); }
}

/** Un drone qui tourne autour de (x, z) à la hauteur y, à `r` du centre, un tour toutes les 1 / speed secondes */
function circlingDrone(x: number, y: number, z: number, r: number, speed: number, crate = false) {
  drone(turning([x, y, z], [0, 1, 0], speed), r, 0, 0, Math.PI, crate);
}

/** Enseigne holographique qui tourne lentement au-dessus d'un toit : le projecteur, et son panneau et son anneau de lumière */
function holoSign(x: number, y: number, z: number, s: number, color: number) {
  const q = turning([x, y, z], [0, 1, 0], 0.08);
  q.cyl(0.05 * s, 0.07 * s, 0.014, 12, 0, -0.03 * s, 0, F.white);
  q.cyl(0.04 * s, 0.04 * s, 0.004, 12, 0, -0.03 * s + 0.014, 0, color, 'neon');
  q.box(0.2 * s, 0.09 * s, 0.004, 0, 0.02 * s, 0, color, 0, 'neon');
  q.box(0.16 * s, 0.012 * s, 0.006, 0, 0.06 * s, 0, F.white, 0, 'neon');
  q.add(new THREE.TorusGeometry(0.13 * s, 0.005, 4, 24), 0, 0.065 * s, 0, color, 0, 'neon');
}

/**
 * Vitre allumée posée à plat sur une façade (normale de cap ry), base à la hauteur y : deux triangles au lieu des douze d'une
 * boîte, ce qui laisse aux tours de la nuit leurs centaines de fenêtres sans alourdir la ville
 */
function pane(p: Parts, w: number, h: number, x: number, y: number, z: number, color: number, ry: number, glow: Glow) {
  p.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.003), x, y, z, color, ry, glow);
}

/** Fenêtres allumées la nuit sur une façade plane (normale de cap `ry`), au hasard réglé par `seed` */
function lights(p: Parts, cx: number, cz: number, ry: number, half: number, y0: number, y1: number, step: number, seed: number) {
  const ux = Math.cos(ry), uz = -Math.sin(ry);
  for (let y = y0; y < y1; y += step) for (let u = -half + 0.04; u < half - 0.02; u += 0.07) {
    if (Math.abs(Math.round(u * 40) * 7 + Math.round(y * 30) * 3 + seed) % 5 > 1) continue;
    pane(p, 0.045, 0.055, cx + ux * u, y, cz + uz * u, F.warm, ry, true);
  }
}

/**
 * Socle commun des tours d'habitation : boutiques vitrées sur toute la largeur (les tours accolées forment une rue), auvent
 * blanc, liseré lumineux, enseigne ; jardinet devant quand la tour ne donne pas sur une route
 */
function towerPodium(p: Parts, o: ModelOpts, x0: number, x1: number, cx: number, d: number, zc: number, accent: number) {
  const w = x1 - x0, zf = zc + d / 2;
  p.box(w + 0.02, 0.03, d + 0.08, cx, 0, zc, 0xd8dde2);
  p.box(w, 0.2, d, cx, 0.03, zc, F.pearl);
  p.box(w * 0.86, 0.13, 0.012, cx, 0.05, zf + 0.004, F.glass, 0, true);
  p.box(w + 0.02, 0.016, 0.1, cx, 0.2, zf + 0.04, F.white);
  p.box(w, 0.006, 0.006, cx, 0.196, zf + 0.09, accent, 0, 'neon');
  p.box(0.16, 0.03, 0.006, cx + w * 0.22, 0.215, zf + 0.004, accent, 0, 'neon');
  p.box(0.09, 0.16, 0.014, cx - w * 0.28, 0.03, zf + 0.006, F.smoke);
  // vitrines : montants, porte coulissante et ses deux vantaux, bornes lumineuses, bacs plantés, arceaux à vélos, affiche
  for (let k = 1; k < 6; k++) p.box(0.006, 0.13, 0.016, cx - w * 0.43 + (k * w * 0.86) / 6, 0.05, zf + 0.006, F.white);
  p.box(0.004, 0.14, 0.016, cx - w * 0.28, 0.03, zf + 0.015, F.steel);
  for (const s of [-1, 1]) p.box(0.04, 0.13, 0.004, cx - w * 0.28 + s * 0.022, 0.035, zf + 0.016, F.glass2, 0, true);
  p.box(w * 0.86, 0.01, 0.02, cx, 0.03, zf + 0.012, F.dark);
  for (const s of [-1, 1]) {
    p.box(0.06, 0.04, 0.05, cx + s * w * 0.4, 0.03, zf + 0.06, F.white); p.sphere(0.028, cx + s * w * 0.4, 0.085, zf + 0.06, F.leaf, 0, 0.8);
    p.cyl(0.008, 0.008, 0.06, 6, cx + s * w * 0.12, 0.03, zf + 0.09, F.white); p.cyl(0.009, 0.009, 0.01, 6, cx + s * w * 0.12, 0.09, zf + 0.09, accent, 'neon');
  }
  for (let k = 0; k < 3; k++) p.add(new THREE.TorusGeometry(0.018, 0.003, 3, 8, Math.PI), cx + w * 0.05 + k * 0.03, 0.03, zf + 0.07, F.steel, Math.PI / 2);
  p.box(0.05, 0.08, 0.006, cx + w * 0.33, 0.07, zf + 0.008, CYBER[(o.v + 1) % 4], 0, 'neon');
  p.box(0.04, 0.06, 0.007, cx + w * 0.33, 0.08, zf + 0.009, F.smoke);
  if (!o.F) {
    p.box(w * 0.9, 0.006, 0.12, cx, 0.03, zf + 0.12, 0x8fcf7e);
    hedge(p, cx + w * 0.2, zf + 0.17, w * 0.4, 0.04, 0.05, 0.03);
    tree(p, cx - w * 0.3, zf + 0.16, 0.6, F.leaf);
  }
}

/**
 * Flèche d'un gratte-ciel : socle blanc, mât effilé cerclé d'anneaux lumineux de plus en plus petits, feu rouge à la pointe.
 * Les plus hautes tours se reconnaissent de loin, la nuit aussi
 */
function spire(p: Parts, x: number, y: number, z: number, h: number, accent: number) {
  p.cyl(0.07, 0.09, 0.06, 8, x, y, z, F.white);
  p.cyl(0.008, 0.04, h, 8, x, y + 0.06, z, F.pearl);
  for (let k = 0; k < 3; k++) neonRing(p, 0.06 - k * 0.014, y + 0.14 + k * h * 0.22, x, z, accent, 0.005, 14);
  p.sphere(0.016, x, y + h + 0.07, z, 0xff4a3a);
}

/**
 * Tour d'habitation futuriste, trois allures : tour ronde aux balcons blancs en anneaux, plantés un étage sur trois, et son
 * jardin sur le toit ; tour en quinconce aux étages qui tournent l'un sur l'autre, terrasses plantées et aire des drones ;
 * tour à ailerons courbes et jardin suspendu à mi-hauteur. Toutes sur un socle de boutiques ; les gratte-ciel portent une flèche
 */
function futureHouse(p: Parts, o: ModelOpts) {
  const x0 = -0.36 - (o.L ? 0.14 : 0), x1 = 0.36 + (o.R ? 0.14 : 0);
  const w = x1 - x0, cx = (x0 + x1) / 2, d = 0.5, zc = -0.04;
  // la hauteur suit le rang de la tour dans la ligne d'horizon (immeuble bas, tour, grande tour, gratte-ciel), nuancée d'une
  // maison à l'autre : plus de rangées de clones à la même hauteur
  // (« Night City » : de vraies tours, de 1,6 à 3,2 fois la maison moderne (et la flèche des gratte-ciel), sans toucher à l'emprise d'une case)
  const tier = o.tier ?? 1, H = FUTURE_HOUSE_H[tier] + ((o.v >> 1) % 3) * 0.12;
  const kind = o.v % 3, accent = NEONS[(o.v >> 1) % 4], y0 = 0.23;
  towerPodium(p, o, x0, x1, cx, d, zc, accent);
  // les tours accolées se tiennent par une passerelle vitrée, chacune en dessine la moitié jusqu'à la limite de sa case
  if (o.L) skyBridge(p, x0, zc, cx, zc, 1.05, accent);
  if (o.R) skyBridge(p, cx, zc, x1, zc, 1.05, accent);
  // l'enseigne verticale de la rue, accrochée au flanc de la tour, une maison sur deux
  if (o.v % 2) vSign(p, cx + 0.3, 0.32, zc + 0.12, 0.5 + tier * 0.12, CYBER[o.v % 4], Math.PI / 2, o.v);
  if (kind === 0) {
    // les gratte-ciel s'affinent en gradins vers le haut
    const r0 = 0.21, step = tier === 3 ? y0 + (H - y0) * 0.62 : Infinity, rAt = (y: number) => (y > step ? r0 * 0.78 : r0);
    p.cyl(r0, r0, Math.min(H, step) - y0, 12, cx, y0, zc, F.glass);
    if (step < H) { p.cyl(r0 + 0.04, r0 + 0.04, 0.03, 12, cx, step, zc, F.white); p.cyl(r0 * 0.78, r0 * 0.78, H - step, 12, cx, step, zc, F.glass); }
    // nervures blanches du haut en bas, une sur deux plus saillante
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785 + 0.2, t = k % 2 ? 0.014 : 0.024;
      p.box(0.016, Math.min(H, step) - y0, t, cx + Math.cos(a) * r0, y0, zc + Math.sin(a) * r0, F.white, Math.PI / 2 - a);
      if (step < H && k % 2 === 0) p.box(0.014, H - step, t, cx + Math.cos(a) * r0 * 0.78, step, zc + Math.sin(a) * r0 * 0.78, F.white, Math.PI / 2 - a);
    }
    for (let y = y0 + 0.14, i = 0; y < H - 0.05; y += 0.15, i++) {
      const r = rAt(y);
      p.cyl(r + 0.055, r + 0.055, 0.02, 10, cx, y, zc, F.white);
      // garde-corps de verre un étage sur deux, sur trois aux gratte-ciel (les tours sont nombreuses : rester sobre en triangles)
      if (tier < 3 ? i % 2 : i % 3 === 1) p.add(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.035, 10, 1, true).translate(0, 0.0375, 0), cx, y, zc, 0xbfe0ee);
      if (i % 4 === 1) p.add(new THREE.CylinderGeometry(r + 0.052, r + 0.052, 0.006, 10, 1, true), cx, y + 0.07, zc, accent, 0, 'neon');
      if ((i + o.v) % 3 === 0) for (let k = 0; k < 3; k++) { const a = k * 2.1 + i; p.sphere(0.026, cx + Math.cos(a) * (r + 0.035), y + 0.035, zc + Math.sin(a) * (r + 0.035), F.leaf, 0, 0.8); }
      for (let k = 0; k < 8; k++) if ((k * 3 + i * 5 + o.v) % 7 < 2) { const a = k * 0.785 + 0.4; pane(p, 0.05, 0.07, cx + Math.cos(a) * (r + 0.002), y - 0.1, zc + Math.sin(a) * (r + 0.002), F.warm, Math.PI / 2 - a, true); }
    }
    const r = rAt(H);
    p.cyl(r + 0.05, r + 0.04, 0.05, 12, cx, H, zc, F.white);
    neonRing(p, r + 0.05, H + 0.025, cx, zc, accent);
    if (tier === 3) spire(p, cx, H + 0.05, zc, 0.8, accent);
    else {
      skyGarden(p, cx, H + 0.05, zc, r, o.v);
      p.cyl(0.006, 0.012, 0.32, 5, cx + r * 0.55, H + 0.05, zc - 0.06, F.steel); p.sphere(0.012, cx + r * 0.55, H + 0.38, zc - 0.06, 0xff4a3a);
    }
  } else if (kind === 1) {
    const fw = Math.min(0.5, w * 0.72), fd = 0.38, n = Math.max(6, Math.round((H - y0) / 0.15));
    let top = y0;
    for (let i = 0; i < n; i++) {
      const y = y0 + i * 0.15, ry = Math.sin(i * 0.8 + o.v) * 0.32, dx = Math.sin(i * 1.3 + o.v) * 0.025;
      p.box(fw, 0.12, fd, cx + dx, y, zc, F.glass, ry);
      p.box(fw + 0.04, 0.03, fd + 0.04, cx + dx, y + 0.12, zc, F.white, ry);
      lights(p, cx + dx + Math.sin(ry) * (fd / 2 + 0.003), zc + Math.cos(ry) * (fd / 2 + 0.003), ry, fw / 2, y + 0.03, y + 0.06, 0.1, i * 7 + o.v);
      // montants sombres sur les deux grandes faces ; un balcon vitré un étage sur deux, de face, un côté puis l'autre
      for (const fz of [1, -1]) for (let k = 1; k < 4; k++) {
        const u = -fw / 2 + (k * fw) / 4, ff = fz * (fd / 2 + 0.004);
        pane(p, 0.008, 0.12, cx + dx + Math.cos(ry) * u + Math.sin(ry) * ff, y, zc - Math.sin(ry) * u + Math.cos(ry) * ff, F.dark, fz > 0 ? ry : ry + Math.PI, false);
      }
      if (i % 2 === 0 && i > 0) {
        const u = (i % 4 ? 1 : -1) * fw * 0.22, bz = fd / 2 + 0.035;
        const bx = cx + dx + Math.cos(ry) * u + Math.sin(ry) * bz, bzz = zc - Math.sin(ry) * u + Math.cos(ry) * bz;
        p.box(fw * 0.4, 0.012, 0.07, bx, y, bzz, F.white, ry);
        p.box(fw * 0.4, 0.04, 0.004, bx + Math.sin(ry) * 0.033, y + 0.012, bzz + Math.cos(ry) * 0.033, 0xbfe0ee, ry);
        p.sphere(0.018, bx - Math.cos(ry) * fw * 0.14, y + 0.03, bzz + Math.sin(ry) * fw * 0.14, F.leaf2, 0, 0.9);
      }
      if (i % 3 === 1) for (const s of [-1, 1]) p.sphere(0.03, cx + dx + Math.cos(ry) * s * fw * 0.42, y + 0.17, zc - Math.sin(ry) * s * fw * 0.42, F.leaf, 0, 0.8);
      top = y + 0.15;
    }
    p.cyl(0.15, 0.15, 0.02, 12, cx, top, zc, F.dark);
    neonRing(p, 0.13, top + 0.024, cx, zc, accent, 0.005);
    if (tier === 3) spire(p, cx, top + 0.02, zc, 0.75, accent);
    else {
      p.box(0.012, 0.004, 0.08, cx - 0.03, top + 0.021, zc, F.white); p.box(0.012, 0.004, 0.08, cx + 0.03, top + 0.021, zc, F.white); p.box(0.06, 0.004, 0.012, cx, top + 0.021, zc, F.white);
      drone(p, cx + 0.07, top + 0.035, zc + 0.06, 0.5);
    }
  } else {
    const tw = Math.min(0.44, w * 0.6), td = 0.34, mid = y0 + (H - y0) * 0.55;
    p.box(tw, mid - 0.1 - y0, td, cx, y0, zc, F.glass);
    p.box(tw, H - mid - 0.05, td, cx, mid + 0.05, zc, F.glass);
    for (let y = y0 + 0.13; y < H - 0.02; y += 0.13) if (Math.abs(y - mid) > 0.12) p.box(tw + 0.012, 0.014, td + 0.012, cx, y, zc, F.white);
    lights(p, cx, zc + td / 2 + 0.004, 0, tw / 2, y0 + 0.04, H - 0.06, 0.13, o.v);
    lights(p, cx, zc - td / 2 - 0.004, Math.PI, tw / 2, y0 + 0.04, H - 0.06, 0.13, o.v + 3);
    // meneaux sur les deux faces, balcons à garde-corps de verre tous les trois étages, de part et d'autre du jardin
    for (const fz of [1, -1]) for (let k = 1; k < 6; k++) {
      const u = -tw / 2 + (k * tw) / 6;
      pane(p, 0.007, mid - 0.1 - y0, cx + u, y0, zc + fz * (td / 2 + 0.005), F.dark, fz > 0 ? 0 : Math.PI, false);
      pane(p, 0.007, H - mid - 0.05, cx + u, mid + 0.05, zc + fz * (td / 2 + 0.005), F.dark, fz > 0 ? 0 : Math.PI, false);
    }
    for (let y = y0 + 0.26, i = 0; y < H - 0.1; y += 0.39, i++) {
      if (Math.abs(y - mid) < 0.2) continue;
      const bx = cx + (i % 2 ? 0.08 : -0.08);
      p.box(tw * 0.42, 0.012, 0.07, bx, y, zc + td / 2 + 0.035, F.white);
      p.box(tw * 0.42, 0.04, 0.004, bx, y + 0.012, zc + td / 2 + 0.068, 0xbfe0ee);
      p.box(0.06, 0.02, 0.02, bx - tw * 0.12, y + 0.012, zc + td / 2 + 0.05, F.leaf2);
    }
    p.box(0.12, 0.07, 0.1, cx + tw * 0.25, H + 0.035, zc - td * 0.25, F.pearl);
    for (let k = 0; k < 3; k++) p.cyl(0.012, 0.012, 0.03, 6, cx - tw * 0.3 + k * 0.035, H + 0.035, zc - td * 0.3, F.steel);
    // le jardin suspendu : dalle, colonnes blanches, arbres
    p.box(tw + 0.08, 0.03, td + 0.08, cx, mid - 0.1, zc, F.white);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.cyl(0.01, 0.01, 0.15, 6, cx + sx * tw * 0.45, mid - 0.07, zc + sz * td * 0.42, F.white);
    skyGarden(p, cx, mid - 0.07, zc, Math.min(tw, td) * 0.45, o.v);
    // ailerons courbes de part et d'autre, toit blanc, panneaux solaires
    for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.035, 0.035, H - y0, 8, 1, false, s > 0 ? 0 : Math.PI, Math.PI).translate(0, (H - y0) / 2, 0), cx + s * tw / 2, y0, zc, F.white);
    p.box(tw + 0.03, 0.035, td + 0.03, cx, H, zc, F.white);
    if (tier === 3) spire(p, cx, H + 0.035, zc, 0.7, accent);
    else for (let k = 0; k < 2; k++) p.add(new THREE.BoxGeometry(tw * 0.38, 0.008, 0.14), cx - tw * 0.2 + k * tw * 0.4, H + 0.06, zc, 0x2a3a6a, 0, false, 0, -0.3);
    p.box(tw + 0.034, 0.006, 0.006, cx, H + 0.015, zc + td / 2 + 0.015, accent, 0, 'neon');
  }
}

/**
 * Ferme hydroponique : dôme de verre aux arceaux blancs, tour de cultures en étagères sous leurs lampes roses, cuve d'eau,
 * caisses de récolte et le drone épandeur qui tourne au-dessus
 */
function futureFarm(p: Parts) {
  p.cyl(0.3, 0.32, 0.04, 14, -0.1, 0, -0.06, F.pearl);
  p.add(new THREE.SphereGeometry(0.28, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), -0.1, 0.04, -0.06, 0xd0ece4);
  for (let k = 0; k < 3; k++) p.add(new THREE.TorusGeometry(0.283, 0.007, 3, 16, Math.PI), -0.1, 0.04, -0.06, F.white, k * Math.PI / 3);
  neonRing(p, 0.3, 0.045, -0.1, -0.06, F.pink, 0.005);
  p.box(0.08, 0.13, 0.012, -0.1, 0.04, 0.22, F.smoke);
  // la tour de cultures : huit étagères vertes sous leurs lampes (deux fois la hauteur d'avant)
  const tx = 0.27, tz = 0.12, NL = 7, TT = 0.06 + NL * 0.13;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.012, TT, 0.012, tx + sx * 0.09, 0, tz + sz * 0.09, F.white);
  for (let k = 0; k < NL; k++) {
    const y = 0.06 + k * 0.13;
    p.box(0.19, 0.012, 0.19, tx, y, tz, F.white);
    for (let j = 0; j < 3; j++) p.box(0.17, 0.03, 0.04, tx, y + 0.012, tz - 0.06 + j * 0.06, j % 2 ? F.leaf : F.leaf2);
    p.box(0.17, 0.006, 0.17, tx, y + 0.1, tz, F.pink, 0, 'neon');
  }
  p.box(0.21, 0.02, 0.21, tx, TT, tz, F.white);
  p.cyl(0.004, 0.008, 0.2, 4, tx, TT + 0.02, tz, F.steel); p.sphere(0.012, tx, TT + 0.23, tz, 0xff4a3a);
  // cuve, panneaux solaires, caisses
  p.cyl(0.06, 0.06, 0.18, 10, 0.3, 0, -0.3, 0xc4cad2); p.cyl(0.062, 0.062, 0.012, 10, 0.3, 0.18, -0.3, F.steel);
  for (let k = 0; k < 2; k++) p.add(new THREE.BoxGeometry(0.2, 0.008, 0.1), -0.25 + k * 0.22, 0.1, 0.36, 0x2a3a6a, 0, false, 0, 0.35);
  for (let k = 0; k < 2; k++) { p.box(0.08, 0.04, 0.08, 0.05 + k * 0.1, 0, 0.36, 0xc8a060); p.box(0.07, 0.012, 0.07, 0.05 + k * 0.1, 0.04, 0.36, F.leaf); }
  circlingDrone(0, 0.75, 0, 0.32, 0.1);
  // sous le dôme, les rangs de cultures et leurs lampes ; l'entrée et son sas, son liseré
  for (let k = 0; k < 4; k++) { p.box(0.36 - Math.abs(k - 1.5) * 0.08, 0.03, 0.05, -0.1, 0.04, -0.2 + k * 0.09, k % 2 ? F.leaf : F.leaf2); p.box(0.3 - Math.abs(k - 1.5) * 0.08, 0.004, 0.01, -0.1, 0.16, -0.2 + k * 0.09, F.pink, 0, 'neon'); }
  p.box(0.12, 0.15, 0.06, -0.1, 0.04, 0.24, F.white); p.box(0.13, 0.006, 0.006, -0.1, 0.19, 0.27, F.pink, 0, 'neon');
  // dehors : bacs de culture en plein air et leurs arceaux d'arrosage, robot qui récolte, allée de dalles, bornes
  for (let k = 0; k < 3; k++) {
    const x = -0.38 + k * 0.12;
    p.box(0.09, 0.04, 0.26, x, 0, -0.3 + 0.02, F.white); p.box(0.08, 0.02, 0.24, x, 0.04, -0.28, k === 1 ? 0xd8b04a : F.leaf2);
    for (let j = 0; j < 3; j++) p.sphere(0.018, x, 0.07, -0.37 + j * 0.08, k === 1 ? 0xf2c23a : F.leaf, 0, 0.9);
  }
  p.add(new THREE.TorusGeometry(0.2, 0.005, 3, 10, Math.PI), -0.26, 0.04, -0.4, F.steel); p.add(new THREE.TorusGeometry(0.2, 0.005, 3, 10, Math.PI), -0.26, 0.04, -0.16, F.steel);
  p.box(0.4, 0.004, 0.004, -0.26, 0.24, -0.28, F.steel, Math.PI / 2);
  p.box(0.05, 0.03, 0.07, -0.2, 0.0, -0.06 + 0.4, F.white); p.box(0.03, 0.03, 0.03, -0.2, 0.03, -0.04 + 0.4, F.dark); p.box(0.02, 0.006, 0.02, -0.2, 0.06, -0.04 + 0.4, F.mint, 0, 'neon');
  rod(p, [-0.2, 0.05, 0.33], [-0.24, 0.1, 0.3], 0.004, F.steel);
  for (let k = 0; k < 4; k++) p.box(0.06, 0.004, 0.06, -0.1, 0, 0.3 + k * 0.05, 0xd8dde2);
  for (const x of [0.12, 0.42]) { p.cyl(0.008, 0.01, 0.06, 6, x, 0, 0.2, F.white); p.cyl(0.009, 0.009, 0.008, 6, x, 0.06, 0.2, F.pink, 'neon'); }
  figure(p, 0.1, 0.0, 0xe8e8f0, 1.2, false, 0x4a3426);
}

/**
 * Capteur de brume : mât blanc haubané et ses deux filets tendus sur leurs cadres, qui boivent le brouillard ; gouttière qui
 * mène l'eau au bassin cerclé de lumière ; fontaine à boire, bancs courbes, bacs plantés, borne d'information holographique
 * et deux habitants qui viennent boire ; dalles autour
 */
function futureWell(p: Parts) {
  p.cyl(0.44, 0.45, 0.012, 16, 0, 0, 0, 0xd8dde2);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.box(0.004, 0.002, 0.1, Math.cos(a) * 0.38, 0.012, Math.sin(a) * 0.38, 0xb8c0c8, -a); }
  p.cyl(0.24, 0.26, 0.06, 14, 0, 0.012, 0, F.pearl);
  waterPool(p, 0, 0.062 + 0.012, 0, 0.2, 14);
  neonRing(p, 0.245, 0.074, 0, 0, F.neon, 0.006);
  p.cyl(0.018, 0.026, 0.72, 8, 0, 0.06, 0, F.white);
  for (const y of [0.3, 0.5]) p.cyl(0.03, 0.03, 0.012, 8, 0, y, 0, F.steel);
  for (const s of [-1, 1]) {
    // le cadre du filet, la toile (deux pans, l'un plus clair), la gouttière qui recueille les gouttes
    p.box(0.004, 0.34, 0.2, s * 0.06, 0.3, 0, 0xd8e4ea, 0, false, s * 0.08);
    for (const y of [0.3, 0.64]) p.box(0.012, 0.012, 0.21, s * (0.06 + (y - 0.47) * 0.08), y, 0, F.steel);
    for (const z of [-0.105, 0.105]) p.add(new THREE.BoxGeometry(0.01, 0.35, 0.01), s * 0.06, 0.3 + 0.175, z, F.steel, 0, false, s * 0.08);
    for (let k = 1; k < 4; k++) p.add(new THREE.BoxGeometry(0.005, 0.34, 0.003), s * 0.061, 0.47, -0.105 + k * 0.0525, 0xb8c8d0, 0, false, s * 0.08);
    p.box(0.024, 0.012, 0.22, s * 0.075, 0.286, 0, F.white);
    rod(p, [s * 0.075, 0.29, 0.11], [s * 0.16, 0.08, 0.16], 0.005, F.white);
    // les haubans du mât, ancrés dans la margelle
    rod(p, [0, 0.74, 0], [s * 0.22, 0.072, s * 0.1], 0.0015, 0x8a929c);
  }
  p.cyl(0.04, 0.03, 0.04, 8, 0, 0.77, 0, F.white); p.sphere(0.02, 0, 0.82, 0, F.neon);
  // la fontaine à boire, son filet d'eau
  p.box(0.05, 0.08, 0.05, 0.3, 0.012, 0.18, F.white); p.box(0.06, 0.012, 0.06, 0.3, 0.092, 0.18, F.pearl);
  p.cyl(0.004, 0.004, 0.03, 4, 0.3, 0.1, 0.165, 0xcfeff8); p.box(0.04, 0.004, 0.004, 0.3, 0.06, 0.205, F.neon, 0, 'neon');
  // bancs courbes, bacs plantés, borne holographique
  for (const a of [2.3, 3.9]) {
    p.add(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 10, 1, false, a, 0.6), 0, 0.05, 0, F.white);
    p.add(new THREE.CylinderGeometry(0.34, 0.34, 0.006, 10, 1, false, a, 0.6), 0, 0.044, 0, F.neon, 0, 'neon');
    for (const d of [0.08, 0.52]) p.box(0.02, 0.04, 0.03, Math.sin(a + d) * 0.34, 0.012, Math.cos(a + d) * 0.34, F.pearl, a + d);
  }
  for (const [x, z] of [[-0.32, -0.28], [0.34, -0.26]]) { p.cyl(0.06, 0.05, 0.06, 8, x, 0.012, z, F.white); p.sphere(0.05, x, 0.1, z, F.leaf, 0, 0.9); p.sphere(0.03, x + 0.03, 0.14, z, F.leaf2, 0, 0.9); }
  p.cyl(0.014, 0.02, 0.12, 6, -0.3, 0.012, 0.22, F.white);
  p.box(0.08, 0.06, 0.004, -0.3, 0.15, 0.22, F.neon, 0.6, 'neon'); p.box(0.06, 0.008, 0.005, -0.3, 0.19, 0.22, F.white, 0.6, 'neon');
  figure(p, 0.22, 0.24, 0xe8e8f0, 2.2, false, 0x2a2420);
  figure(p, -0.1, 0.36, 0x3a6ab8, 3.4, false, 0x8a5a3a);
}

/**
 * Château d'eau futuriste (1 case, entrée vers +z) : globe à demi plein d'une eau claire qui luit la nuit sous sa calotte de
 * verre, ceint de méridiens blancs et d'un anneau lumineux, porté par trois jambes blanches en vrille autour d'une gaine
 * vitrée que parcourent deux filets de lumière ; couronne de pétales solaires, mât et feu ; au pied, le pavillon de
 * traitement au toit planté, le bassin et son jet d'eau, la place dallée et son liseré ; un drone fait sa ronde
 */
function futureWatertower(p: Parts) {
  const X = -0.08, Z = -0.08, accent = F.neon;
  // la place dallée, son liseré lumineux, une pelouse
  p.box(0.86, 0.012, 0.86, 0, 0, 0, 0xd8dde2);
  p.box(0.26, 0.006, 0.22, 0.27, 0.012, -0.3, 0x8fcf7e);
  for (const s of [-1, 1]) { p.box(0.84, 0.006, 0.008, 0, 0.014, s * 0.42, accent, 0, 'neon'); p.box(0.008, 0.006, 0.84, s * 0.42, 0.014, 0, accent, 0, 'neon'); }
  // le pied : socle blanc cerclé de lumière, la gaine vitrée, sa porte et ses filets lumineux, ses anneaux blancs
  p.cyl(0.2, 0.22, 0.05, 16, X, 0.012, Z, F.white);
  neonRing(p, 0.212, 0.064, X, Z, accent, 0.005);
  // (tout monte : le globe passe d'un mètre de jeu à 1,6)
  const GY = 1.6, GR = 0.26, ks = GY / 1.0;
  p.cyl(0.055, 0.055, GY - 0.3, 12, X, 0.06, Z, F.glass);
  for (const s of [-1, 1]) p.box(0.01, GY - 0.34, 0.01, X + s * 0.054, 0.07, Z, accent, 0, 'neon');
  for (const y of [0.22, 0.38, 0.56, 0.74, 0.92, 1.1]) p.cyl(0.064, 0.064, 0.014, 12, X, y, Z, F.white);
  p.box(0.04, 0.1, 0.008, X, 0.062, Z + 0.054, F.smoke); p.box(0.05, 0.006, 0.01, X, 0.164, Z + 0.054, accent, 0, 'neon');
  // trois jambes blanches en vrille, de leur pied au globe, nouées à mi-hauteur par un anneau
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5, pt = (b: number, r: number, y: number): V3 => [X + Math.sin(b) * r, y, Z + Math.cos(b) * r];
    pipeRun(p, [pt(a, 0.19, 0.05), pt(a + 0.6, 0.13, 0.27 * ks), pt(a + 1.2, 0.12, 0.42 * ks), pt(a + 1.8, 0.15, GY - 0.21)], 0.02, F.white);
  }
  p.add(new THREE.TorusGeometry(0.12, 0.012, 4, 18).rotateX(Math.PI / 2), X, 0.42 * ks, Z, F.white);
  neonRing(p, 0.12, 0.42 * ks - 0.018, X, Z, accent, 0.004);
  // le globe : l'eau claire qui luit la nuit dans sa moitié basse, la calotte de verre, les méridiens, la ceinture et son anneau
  p.add(new THREE.SphereGeometry(GR, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), X, GY, Z, 0x3cc4e8, 0, 'neon');
  p.add(new THREE.SphereGeometry(GR, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), X, GY, Z, 0xb4d4e0);
  for (let k = 0; k < 3; k++) p.add(new THREE.TorusGeometry(GR + 0.003, 0.005, 3, 20), X, GY, Z, F.white, (k * Math.PI) / 3);
  p.cyl(GR + 0.012, GR + 0.012, 0.03, 16, X, GY - 0.015, Z, F.white);
  neonRing(p, GR + 0.014, GY + 0.022, X, Z, accent);
  // la couronne : disque blanc, six pétales solaires ouverts vers le ciel, le mât et son feu
  p.cyl(0.07, 0.09, 0.03, 12, X, GY + GR - 0.02, Z, F.white);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    p.add(new THREE.BoxGeometry(0.07, 0.006, 0.11).rotateX(-0.35).translate(0, GY + GR + 0.02, 0.12), X, 0, Z, 0x2a3a6a, a);
    p.add(new THREE.BoxGeometry(0.006, 0.008, 0.11).rotateX(-0.35).translate(0, GY + GR + 0.022, 0.12), X, 0, Z, F.white, a);
  }
  p.cyl(0.005, 0.01, 0.2, 5, X, GY + GR, Z, F.steel);
  p.add(new THREE.IcosahedronGeometry(0.014, 0), X, GY + GR + 0.21, Z, 0xff4a3a, 0, true);
  // le pavillon de traitement : murs blancs arrondis, baie vitrée allumée la nuit, porte, toit planté et son liseré
  const vx = 0.25, vz = 0.23;
  p.box(0.16, 0.13, 0.15, vx, 0.012, vz, F.white);
  for (const s of [-1, 1]) p.cyl(0.075, 0.075, 0.13, 10, vx + s * 0.08, 0.012, vz, F.white);
  p.box(0.15, 0.06, 0.006, vx, 0.05, vz + 0.076, F.glass2, 0, true);
  p.box(0.04, 0.1, 0.01, vx, 0.012, vz + 0.078, F.smoke);
  p.box(0.16, 0.014, 0.15, vx, 0.142, vz, F.leaf2);
  for (const s of [-1, 1]) p.cyl(0.075, 0.075, 0.014, 10, vx + s * 0.08, 0.142, vz, F.leaf2);
  for (const [dx, dz] of [[-0.09, -0.02], [0.02, 0.03], [0.1, -0.03]]) p.sphere(0.032, vx + dx, 0.17, vz + dz, F.leaf, 0, 0.8);
  p.box(0.17, 0.006, 0.006, vx, 0.138, vz + 0.077, accent, 0, 'neon');
  // le bassin, son jet d'eau et son anneau de lumière ; un banc blanc éclairé par-dessous, une promeneuse
  const bx = -0.27, bz = 0.26;
  p.cyl(0.12, 0.125, 0.03, 16, bx, 0.012, bz, F.pearl);
  waterPool(p, bx, 0.038 + 0.006, bz, 0.105, 16);
  neonRing(p, 0.122, 0.045, bx, bz, accent, 0.004);
  p.cyl(0.004, 0.01, 0.1, 6, bx, 0.04, bz, 0xcfeff8); p.sphere(0.02, bx, 0.14, bz, 0xe4f6fb, 0, 0.7);
  p.box(0.13, 0.034, 0.03, 0.05, 0.012, 0.36, F.pearl); p.box(0.17, 0.016, 0.05, 0.05, 0.046, 0.36, F.white);
  p.box(0.12, 0.004, 0.034, 0.05, 0.013, 0.36, accent, 0, 'neon');
  figure(p, -0.1, 0.3, 0x3a6ab8, 0.6, false, 0x2a2420);
  circlingDrone(X, 0.9, Z, 0.38, 0.07);
}

/**
 * Luminaire holographique : socle blanc cerclé de lumière et son bac planté, mât fin à bagues, console qui porte l'anneau de
 * lumière flottant et son globe, caméra et capteur, oriflamme lumineuse qui ondule, borne de recharge au pied
 */
function futureLamp(p: Parts) {
  p.cyl(0.06, 0.07, 0.03, 10, 0, 0, 0, F.white);
  neonRing(p, 0.064, 0.031, 0, 0, F.neon, 0.004, 14);
  p.cyl(0.05, 0.045, 0.05, 8, 0, 0.03, 0, F.pearl);
  for (let k = 0; k < 5; k++) { const a = k * 1.26; p.sphere(0.016, Math.cos(a) * 0.03, 0.09, Math.sin(a) * 0.03, k % 2 ? F.leaf : F.leaf2, 0, 0.9); }
  p.cyl(0.012, 0.018, 0.6, 6, 0, 0.08, 0, F.white);
  for (const y of [0.22, 0.42]) p.cyl(0.02, 0.02, 0.012, 6, 0, y, 0, F.steel);
  p.box(0.004, 0.24, 0.004, 0.016, 0.24, 0, F.neon, 0, 'neon');
  p.box(0.09, 0.012, 0.016, 0.04, 0.66, 0, F.white);
  p.add(new THREE.TorusGeometry(0.07, 0.008, 4, 16).rotateX(Math.PI / 2), 0.085, 0.62, 0, F.neon, 0, 'neon');
  p.sphere(0.035, 0.085, 0.62, 0, 0xfaf6e6);
  p.add(new THREE.IcosahedronGeometry(0.03, 0), 0.085, 0.62, 0, 0xfaf6e6, 0, true);
  // la cage de verre du globe : six côtes blanches, une coupe nacrée dessous, un chapeau en disque
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.box(0.004, 0.09, 0.004, 0.085 + Math.cos(a) * 0.046, 0.575, Math.sin(a) * 0.046, F.white); }
  p.cyl(0.05, 0.03, 0.014, 10, 0.085, 0.565, 0, F.pearl); p.cyl(0.058, 0.044, 0.012, 10, 0.085, 0.666, 0, F.white); p.cyl(0.012, 0.018, 0.02, 6, 0.085, 0.678, 0, F.pearl);
  p.box(0.014, 0.014, 0.022, -0.016, 0.6, 0.012, F.dark); p.box(0.008, 0.008, 0.004, -0.016, 0.6, 0.024, 0xff4a3a, 0, true);
  { const f = sway([-0.016, 0.52, 0], [0, 1, 0], 0.2, 0.7); f.box(0.004, 0.13, 0.05, 0, -0.07, -0.03, F.pink, 0, 'neon'); f.box(0.005, 0.02, 0.05, 0, -0.02, -0.03, F.white); }
  p.box(0.04, 0.09, 0.03, 0.09, 0, 0.06, F.white); p.box(0.03, 0.02, 0.004, 0.09, 0.06, 0.076, F.mint, 0, 'neon');
}

/**
 * Agora holographique : place ronde dallée de blanc, cercles lumineux, globe de lumière qui tourne sur son socle, bancs
 * courbes, arbres en bacs, habitants qui flânent et discutent
 */
function futureGather(p: Parts, o: ModelOpts) {
  p.cyl(0.44, 0.46, 0.02, 18, 0, 0, 0, F.pearl);
  for (const r of [0.2, 0.36]) neonRing(p, r, 0.022, 0, 0, NEONS[o.v % 4], 0.004, 18);
  // le bassin rond au pied du globe, sa margelle blanche, ses jets que la nuit teinte de néon
  p.cyl(0.18, 0.185, 0.035, 14, 0, 0.02, 0, F.white);
  waterPool(p, 0, 0.055, 0, 0.16, 10);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.add(new THREE.CylinderGeometry(0.002, 0.004, 0.11, 4).translate(0, 0.055, 0), Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14, k % 2 ? 0xbff8ff : 0xffc8f0, 0, 'neon', -Math.sin(a) * 0.45, Math.cos(a) * 0.45); }
  // les parterres géométriques entre les bancs : buis taillé, fleurs, liseré lumineux
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + 0.5 + 1.6, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3;
    parterreFr(p, x, z, 0.13, 0.13, k + o.v, 0.02, [[0xff8ad8, 0xf4f6f8], [0x9fe8f0, 0xb48ae0], [0xffd25a, 0xff8ad8]][k]);
    p.box(0.136, 0.004, 0.136, x, 0.02, z, NEONS[(k + o.v) % 4], 0, 'neon');
  }
  p.cyl(0.06, 0.08, 0.1, 10, 0, 0.02, 0, F.white);
  const g = turning([0, 0.3, 0], [0, 1, 0], 0.12);
  for (let k = 0; k < 4; k++) g.add(new THREE.TorusGeometry(0.12, 0.005, 3, 16), 0, 0, 0, F.neon, k * Math.PI / 4, 'neon');
  g.add(new THREE.TorusGeometry(0.12, 0.005, 3, 16).rotateX(Math.PI / 2), 0, 0, 0, F.neon, 0, 'neon');
  g.sphere(0.05, 0, 0, 0, F.mint);
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + 0.5;
    p.add(new THREE.TorusGeometry(0.3, 0.02, 4, 10, 0.7).rotateX(Math.PI / 2), 0, 0.05, 0, F.white, a);
    clipped(p, Math.cos(a + 1) * 0.33, Math.sin(a + 1) * 0.33, 'ball', 1.1, 0.07, F.leaf2);
    p.cyl(0.05, 0.05, 0.05, 8, Math.cos(a + 1) * 0.33, 0.02, Math.sin(a + 1) * 0.33, F.white);
  }
  for (const [x, z, c, r] of [[-0.02, 0.38, 0x9fe8f0, 0.4], [0.24, -0.16, 0xd8c8f4, 2.3], [0.1, 0.27, 0xf4f6f8, -0.3]] as number[][]) figure(p, x, z, c, r);
}

/**
 * Dôme des arts (dessiné pour une case, agrandi sur ses quatre) : trois coques blanches en éventail sur leur socle, verrières
 * fumées entre elles, liserés lumineux ; bassin miroir devant, arbres et parvis
 */
function futureTemple(p: Parts) {
  p.box(0.92, 0.04, 0.82, 0, 0, -0.04, F.pearl);
  // les coques s'élancent en voiles trois fois plus hautes que larges ; derrière elles, l'aiguille lumineuse se voit de loin
  for (const [x, z, r, a, sy] of [[-0.2, -0.12, 0.3, 0.2, 3.1], [0.08, -0.08, 0.25, -0.1, 3.0], [0.3, -0.02, 0.18, -0.4, 2.8]] as number[][]) {
    p.add(new THREE.SphereGeometry(r, 12, 6, 0, Math.PI, 0, Math.PI / 2).scale(1, sy, 1.2), x, 0.04, z, F.white, a + Math.PI / 2);
    p.add(new THREE.CircleGeometry(r * 0.96, 10, 0, Math.PI).scale(1, sy, 1), x, 0.04, z, F.smoke, a + Math.PI * 1.5);
    p.add(new THREE.TorusGeometry(r, 0.006, 3, 14, Math.PI).scale(1, sy, 1), x, 0.04, z, F.neon, a + Math.PI / 2, 'neon');
  }
  spire(p, -0.32, 0.04, -0.34, 1.25, F.neon);
  waterRect(p, 0, 0.04 + 0.012, 0.26, 0.6, 0.2, 0);
  p.box(0.62, 0.02, 0.012, 0, 0.04, 0.36, F.white); p.box(0.62, 0.02, 0.012, 0, 0.04, 0.16, F.white);
  for (const s of [-1, 1]) tree(p, s * 0.4, 0.3, 0.6, F.leaf);
  // au pied de chaque coque, un socle de verre allumé
  for (const [x, z, r] of [[-0.2, -0.12, 0.3, 0.2, 3.1], [0.08, -0.08, 0.25, -0.1, 3.0], [0.3, -0.02, 0.18, -0.4, 2.8]] as number[][]) {
    p.cyl(r * 0.9, r * 0.95, 0.03, 10, x, 0.04, z, F.glass2, true);
  }
  // le parvis : marches devant le bassin, bornes lumineuses, bancs, une sculpture sur son socle, les visiteurs
  for (let k = 0; k < 3; k++) p.box(0.66 - k * 0.04, 0.012, 0.04, 0, 0.04 - k * 0.013, 0.39 + k * 0.03, F.white);
  for (const x of [-0.36, -0.12, 0.12, 0.36]) { p.cyl(0.01, 0.012, 0.06, 6, x, 0.04, 0.12, F.white); p.cyl(0.011, 0.011, 0.01, 6, x, 0.1, 0.12, F.neon, 'neon'); }
  for (const s of [-1, 1]) { p.box(0.12, 0.02, 0.04, s * 0.38, 0.05, 0.05, F.white); p.box(0.1, 0.004, 0.03, s * 0.38, 0.046, 0.05, F.neon, 0, 'neon'); }
  p.box(0.06, 0.08, 0.06, 0.4, 0.04, -0.3, F.pearl);
  p.add(new THREE.TorusKnotGeometry(0.035, 0.008, 24, 4), 0.4, 0.17, -0.3, 0xd8a840);
  for (const [x, z, c, r] of [[-0.1, 0.42, 0xf4f6f8, 0.3], [0.2, 0.4, 0x3a6ab8, 2.8], [0.05, 0.14, 0xff8ad8, 1.4]] as number[][]) figure(p, x, z, c, r);
}

/**
 * Arcologie (3 × 3) : trois gradins de verre en couronnes, chacun bordé de blanc et planté sur sa terrasse ; au centre la
 * grande tour aux nervures blanches, ses jardins suspendus, l'anneau lumineux et la flèche ; deux tours sœurs reliées par des
 * passerelles ; l'anneau du maglev à mi-hauteur sur ses pylônes, où file une rame ; des drones tout autour
 */
function arcology(p: Parts, v: number) {
  const accent = NEONS[v % 4];
  p.box(2.92, 0.012, 2.92, 0, 0, 0, 0xd8dde2);
  for (let i = 0; i < 3; i++) {
    const r = 1.3 - i * 0.27, y = 0.012 + i * 0.26;
    p.cyl(r, r, 0.22, 20, 0, y, 0, F.glass);
    for (let k = 0; k < 20; k++) if ((k + i * 3) % 4 === 0) { const a = (k / 20) * Math.PI * 2; p.box(0.08, 0.06, 0.006, Math.cos(a) * (r + 0.003), y + 0.08, Math.sin(a) * (r + 0.003), F.warm, Math.PI / 2 - a, true); }
    p.cyl(r + 0.03, r + 0.03, 0.04, 20, 0, y + 0.22, 0, F.white);
    p.cyl(r - 0.03, r - 0.03, 0.012, 20, 0, y + 0.26, 0, F.leaf2);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + i; p.sphere(0.05, Math.cos(a) * (r - 0.1), y + 0.3, Math.sin(a) * (r - 0.1), k % 2 ? F.leaf : F.leaf2, 0, 0.8); }
  }
  // la grande tour, l'icône de l'âge : elle domine de loin les gratte-ciel d'habitation (3,9 au plus, flèche comprise moins de 5)
  const H = 6.0, R = 0.4, y0 = 0.8;
  p.cyl(R * 0.82, R, H - y0, 14, 0, y0, 0, F.glass);
  for (let y = y0 + 0.2; y < H; y += 0.2) p.cyl(R - (y - y0) / (H - y0) * R * 0.18 + 0.012, R - (y - y0) / (H - y0) * R * 0.18 + 0.012, 0.016, 14, 0, y, 0, F.white);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.add(new THREE.BoxGeometry(0.05, H - y0, 0.1).translate(0, (H - y0) / 2, 0), Math.cos(a) * (R * 0.92), y0, Math.sin(a) * (R * 0.92), F.white, Math.PI / 2 - a); }
  for (let k = 0; k < 14; k++) for (let y = y0 + 0.1; y < H - 0.1; y += 0.2) if ((k * 5 + Math.round(y * 10) * 3 + v) % 6 < 2) { const a = (k / 14) * Math.PI * 2 + 0.2, rr = R - (y - y0) / (H - y0) * R * 0.18 + 0.002; pane(p, 0.06, 0.07, Math.cos(a) * rr, y, Math.sin(a) * rr, F.warm, Math.PI / 2 - a, true); }
  for (const y of [2.0, 3.4, 4.8]) {
    p.cyl(R + 0.12, R + 0.1, 0.04, 14, 0, y, 0, F.white);
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + y; p.sphere(k % 3 ? 0.04 : 0.06, Math.cos(a) * (R + 0.04), y + 0.07, Math.sin(a) * (R + 0.04), k % 2 ? F.leaf : F.leaf2, 0, 1.1); }
  }
  p.cyl(0.18, R * 0.82 + 0.02, 0.18, 14, 0, H, 0, F.white);
  neonRing(p, R * 0.82 + 0.03, H + 0.02, 0, 0, accent, 0.012);
  p.cyl(0.01, 0.04, 0.8, 6, 0, H + 0.18, 0, F.steel); p.sphere(0.022, 0, H + 1.0, 0, 0xff4a3a);
  // les tours sœurs et leurs passerelles
  for (const [x, z, h] of [[-0.72, -0.45, 3.6], [0.66, 0.54, 2.9]]) {
    p.cyl(0.18, 0.2, h - 0.53, 10, x, 0.53, z, F.glass);
    for (let y = 0.72; y < h; y += 0.18) p.cyl(0.215, 0.215, 0.014, 10, x, y, z, F.white);
    p.cyl(0.22, 0.2, 0.08, 10, x, h, z, F.white); skyGarden(p, x, h + 0.08, z, 0.15, x);
    const yb = h * 0.62, len = Math.hypot(x, z) - R - 0.15, a = Math.atan2(x, z);
    p.add(new THREE.BoxGeometry(0.1, 0.08, len).translate(0, 0, len / 2), Math.sin(a) * R, yb, Math.cos(a) * R, F.white, a);
    p.add(new THREE.BoxGeometry(0.104, 0.04, len).translate(0, 0, len / 2), Math.sin(a) * R, yb + 0.02, Math.cos(a) * R, F.glass2, a, true);
  }
  // l'anneau du maglev, ses pylônes et sa rame
  const RM = 1.12, YM = 1.35;
  p.add(new THREE.TorusGeometry(RM, 0.03, 4, 40).rotateX(Math.PI / 2).scale(1, 0.6, 1), 0, YM, 0, F.white);
  neonRing(p, RM, YM - 0.02, 0, 0, F.neon, 0.006);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; p.cyl(0.025, 0.04, YM - 0.27, 6, Math.cos(a) * RM, 0.27, Math.sin(a) * RM, F.white); }
  const train = turning([0, YM + 0.04, 0], [0, 1, 0], 0.09);
  for (let k = 0; k < 3; k++) {
    const a = k * 0.13, x = Math.cos(a) * RM, z = Math.sin(a) * RM;
    train.add(new THREE.SphereGeometry(0.05, 8, 4).scale(1, 0.7, k === 0 ? 2.8 : 2.4), x, 0.02, z, F.white, -a);
    train.add(new THREE.BoxGeometry(0.09, 0.02, 0.18), x, 0.03, z, F.smoke, -a);
    train.add(new THREE.BoxGeometry(0.1, 0.006, 0.2), x, -0.005, z, F.neon, -a, 'neon');
  }
  circlingDrone(0, 3.9, 0, 1.2, 0.05, true);
  circlingDrone(0, 5.0, 0, 0.75, -0.07);
  holoSign(0.66, 3.22, 0.54, 1.3, accent);
  for (const [x, z, c, r] of [[1.25, 1.2, 0x9fe8f0, 0.4], [-1.2, 1.25, 0xd8c8f4, 2.3], [0.3, 1.38, 0xf4f6f8, -0.3], [-0.4, 1.36, 0xa8f0d0, 1.2]] as number[][]) figure(p, x, z, c, r);
}

/** Ferme verticale : tour de verre aux étages verts sous leurs lampes roses, éolienne et panneaux au sommet, drone de livraison */
function vfarm(p: Parts) {
  p.box(0.86, 0.012, 0.86, 0, 0, 0, 0xd8dde2);
  const n = 16, w = 0.5;
  for (let i = 0; i < n; i++) {
    const y = 0.012 + i * 0.16, ry = 0;
    p.box(w, 0.13, w, 0, y, -0.04, 0xa8c8b8, ry);
    for (const s of [-1, 1]) p.box(w * 0.86, 0.04, 0.03, 0, y + 0.02, -0.04 + s * (w / 2 - 0.005), i % 2 ? F.leaf : F.leaf2, ry);
    p.box(w * 0.9, 0.006, 0.01, 0, y + 0.1, -0.04 + w / 2 + 0.002, F.pink, ry, 'neon');
    p.box(w + 0.04, 0.03, w + 0.04, 0, y + 0.13, -0.04, F.white, ry);
  }
  const top = 0.012 + n * 0.16;
  const turbine = spinner([0, top + 0.2, -0.04], [0, 1, 0], 1.6);
  for (let k = 0; k < 3; k++) turbine.add(new THREE.BoxGeometry(0.012, 0.3, 0.06), Math.cos(k * 2.094) * 0.1, 0, Math.sin(k * 2.094) * 0.1, F.white, -k * 2.094, false, 0.25);
  p.cyl(0.012, 0.012, 0.36, 6, 0, top, -0.04, F.steel);
  for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.18, 0.008, 0.36), s * 0.14, top + 0.04, -0.04, 0x2a3a6a, 0, false, s * 0.3);
  p.box(0.2, 0.12, 0.012, 0, 0.012, 0.215, F.smoke);
  for (let k = 0; k < 3; k++) { p.box(0.07, 0.05, 0.07, -0.28 + k * 0.09, 0.012, 0.34, 0xc8a060); p.box(0.06, 0.014, 0.06, -0.28 + k * 0.09, 0.062, 0.34, k % 2 ? 0xd84a3e : F.leaf); }
  circlingDrone(0, 1.6, -0.04, 0.42, 0.08, true);
  // montants blancs aux quatre angles de la tour, l'escalier de secours au flanc, le monte-charge
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.02, top - 0.012, 0.02, sx * (w / 2 + 0.01), 0.012, -0.04 + sz * (w / 2 + 0.01), F.white);
  for (let i = 0; i < n; i += 2) { p.box(0.08, 0.008, 0.1, w / 2 + 0.05, 0.012 + i * 0.16 + 0.13, -0.1, F.steel); rod(p, [w / 2 + 0.03, 0.012 + i * 0.16 + 0.13, -0.15], [w / 2 + 0.07, 0.012 + (i + 2) * 0.16 + 0.13, -0.05], 0.004, F.steel); }
  p.box(0.004, top - 0.04, 0.1, w / 2 + 0.092, 0.012, -0.1, 0xbfe0ee);
  p.box(0.08, top - 0.1, 0.08, -w / 2 - 0.04, 0.012, 0.1, 0xbfe0ee); p.box(0.07, 0.06, 0.07, -w / 2 - 0.04, 0.6, 0.1, F.white);
  // l'étal de la récolte devant l'entrée, sa marchande, son auvent ; bacs plantés, vélo cargo
  p.box(0.22, 0.06, 0.08, 0.22, 0.012, 0.33, F.white); for (let k = 0; k < 4; k++) p.sphere(0.018, 0.14 + k * 0.05, 0.085, 0.33, [0xd84a3e, F.leaf, 0xf2c23a, 0xf28a3c][k], 0, 0.8);
  for (const s of [-1, 1]) p.cyl(0.004, 0.004, 0.16, 4, 0.22 + s * 0.1, 0.012, 0.37, F.steel);
  p.add(new THREE.BoxGeometry(0.24, 0.006, 0.12), 0.22, 0.17, 0.35, F.mint, 0, false, 0, 0.2);
  figure(p, 0.22, 0.25, 0x3a6ab8, 0, false, 0x2a2420);
  for (const x of [-0.38, 0.38]) { p.box(0.08, 0.05, 0.08, x, 0.012, -0.36, F.pearl); p.sphere(0.04, x, 0.08, -0.36, F.leaf, 0, 0.9); }
  bike(p, 0.38, 0.12, 0x5af0ff, 0.3);
}

/**
 * Centrale à fusion (3 × 3) : le tokamak dans sa halle ouverte, l'enceinte en anneau percée de hublots où brille le plasma,
 * les bobines aimantées qui l'enserrent ; deux tours de refroidissement qui fument, le poste de commande, les pylônes
 */
function fusion(p: Parts) {
  p.box(2.92, 0.012, 2.92, 0, 0, 0, 0xc8ccd0);
  const tx = -0.35, tz = -0.2, R = 0.62;
  // la halle : socle, colonnes, toit en anneau
  p.cyl(1.0, 1.04, 0.12, 20, tx, 0.012, tz, F.pearl);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; p.cyl(0.03, 0.03, 0.78, 6, tx + Math.cos(a) * 0.96, 0.13, tz + Math.sin(a) * 0.96, F.white); }
  p.add(new THREE.TorusGeometry(0.96, 0.07, 4, 24).rotateX(Math.PI / 2).scale(1, 0.6, 1), tx, 0.92, tz, F.white);
  neonRing(p, 0.96, 0.88, tx, tz, F.pink, 0.008);
  // l'enceinte en anneau, par tronçons, le plasma qui brille entre eux ; les bobines
  const ty = 0.42;
  p.add(new THREE.TorusGeometry(R, 0.07, 8, 40).rotateX(Math.PI / 2), tx, ty, tz, F.pink, 0, 'neon');
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    p.add(new THREE.TorusGeometry(R, 0.15, 8, 6, (Math.PI * 2) / 8 * 0.72).rotateX(Math.PI / 2), tx, ty, tz, 0xd8dce2, -a);
    const b = a + (Math.PI * 2) / 8 * 0.86;
    p.add(new THREE.TorusGeometry(0.2, 0.03, 4, 12), tx + Math.cos(b) * R, ty, tz + Math.sin(b) * R, 0x3a6ab8, -b);
  }
  p.cyl(0.24, 0.3, 0.5, 12, tx, 0.13, tz, F.steel); p.cyl(0.12, 0.12, 0.08, 10, tx, 0.63, tz, F.dark);
  // tours de refroidissement et leur vapeur
  for (const [x, z] of [[1.05, -0.85], [1.05, 0.05]]) {
    p.cyl(0.22, 0.3, 0.9, 14, x, 0.012, z, 0xe8eaec);
    p.cyl(0.235, 0.22, 0.12, 14, x, 0.91, z, 0xd8dce0);
    p.cyl(0.302, 0.302, 0.03, 14, x, 0.1, z, 0xc4c8cc);
    smoke(x, 1.05, z, 0);
  }
  // poste de commande, transformateurs, pylônes et lignes
  p.box(0.8, 0.3, 0.36, -0.3, 0.012, 1.05, F.white); p.box(0.76, 0.12, 0.364, -0.3, 0.12, 1.05, F.glass, 0, true);
  p.box(0.82, 0.03, 0.38, -0.3, 0.31, 1.05, F.pearl); holoSign(-0.3, 0.42, 1.05, 1, F.pink);
  for (let k = 0; k < 3; k++) { p.box(0.14, 0.14, 0.12, 0.55 + k * 0.2, 0.012, 1.05, 0x8a929c); for (let j = 0; j < 3; j++) p.cyl(0.008, 0.008, 0.06, 5, 0.51 + k * 0.2 + j * 0.04, 0.15, 1.05, 0xd8c8a8); }
  for (const z of [0.55, 1.25]) { p.box(0.03, 0.9, 0.03, 1.35, 0.012, z, F.steel); p.box(0.3, 0.02, 0.02, 1.35, 0.85, z, F.steel); }
  for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.7, 3).rotateX(Math.PI / 2), 1.35 + s * 0.14, 0.84, 0.9, 0x3c3c40);
  for (const [x, z, c, r] of [[0.2, 1.35, 0xf4f6f8, 0.5], [-0.7, 1.35, 0x9fe8f0, -0.4]] as number[][]) figure(p, x, z, c, r);
}

/** Où se dresse la fusée sur le pas de tir du cosmodrome (repère du modèle) : la scène de lancement l'y pose */
export const SPACEPAD: [number, number, number] = [-0.85, 0.13, -0.75];

/** Mât en treillis de hauteur h posé en (x, y0, z), de section `s` : quatre montants, ceintures et croisillons */
function lattice(p: Parts, x: number, y0: number, z: number, s: number, h: number, color: number, brace = 0xd8d8d8, step = 0.2) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.02, h, 0.02, x + sx * s / 2, y0, z + sz * s / 2, color);
  for (let y = y0 + step; y < y0 + h; y += step) {
    for (const sz of [-1, 1]) p.box(s, 0.01, 0.01, x, y, z + sz * s / 2, brace);
    for (const sx of [-1, 1]) p.box(0.01, 0.01, s, x + sx * s / 2, y, z, brace);
    const k = Math.round((y - y0) / step) % 2 ? 1 : -1, L = Math.hypot(s, step);
    for (const sz of [-1, 1]) p.add(new THREE.BoxGeometry(0.007, L, 0.007), x, y - step / 2, z + sz * s / 2, brace, 0, false, k * Math.atan2(s, step));
    for (const sx of [-1, 1]) p.add(new THREE.BoxGeometry(0.007, L, 0.007), x + sx * s / 2, y - step / 2, z, brace, 0, false, 0, -k * Math.atan2(s, step));
  }
}

/** Camion (avant vers +x une fois tourné de ry) : cabine, châssis et roues ; `load` dessine son chargement sur le plateau */
function truck(p: Parts, x: number, z: number, ry: number, cab: number, len: number, load?: (cx: number, cz: number) => void) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u: number): [number, number] => [x + u * c, z - u * s];
  let [px, pz] = at(len / 2 - 0.05);
  p.box(0.09, 0.08, 0.11, px, 0.03, pz, cab, ry); p.box(0.02, 0.035, 0.1, px + c * 0.045, 0.07, pz - s * 0.045, 0x9fc4dc, ry);
  [px, pz] = at(-0.03);
  p.box(len - 0.1, 0.02, 0.1, px, 0.035, pz, 0x3c3c40, ry);
  for (let u = -len / 2 + 0.06; u < len / 2; u += Math.max(0.08, (len - 0.1) / 4)) {
    [px, pz] = at(u);
    for (const d of [-0.05, 0.05]) p.add(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 8).rotateX(Math.PI / 2), px - s * d, 0.026, pz - c * d, 0x1e1e22, ry);
  }
  if (load) { [px, pz] = at(-0.05); load(px, pz); }
}

/**
 * Cosmodrome (4 × 4, entrée vers +z) : le grand pas de tir octogonal, sa tranchée des flammes et son déflecteur, le château
 * d'eau du déluge, la tour ombilicale en treillis rouge, ses bras d'accès, son ascenseur et sa grue, les paratonnerres, les
 * sphères d'ergols et leurs conduites, les projecteurs. Le hall d'assemblage, haut comme une cathédrale, ses portes hautes
 * entrouvertes sur un étage, son emblème et ses nervures ; sur la voie des chenilles, le transbordeur qui mène au pas de tir
 * la grande fusée debout. Le petit pas de tir de la fusée-sonde et son portique ; la grande antenne de poursuite, les
 * radômes, le champ d'antennes ; le centre de contrôle et sa salle vitrée ; la route des convois (étage couché sur sa
 * remorque, citerne, car des astronautes), le parking et les visiteurs
 */
function spaceport(p: Parts) {
  const APRON = 0xc4c8cc, ROAD = 0x5a5e64, TOWER = 0xc8443a, CONC = 0xd8dadc;
  // le sol : herbe rase (le vrai sol) entre les dalles, la voie des chenilles, les routes
  sink(0.006);
  const [px, , pz] = SPACEPAD;
  p.box(2.1, 0.008, 0.5, -0.05, 0.006, pz, 0x9a8a72);
  for (const d of [-0.15, 0.15]) p.box(2.1, 0.01, 0.13, -0.05, 0.006, pz + d, 0xb4a88e);
  p.box(3.9, 0.008, 0.3, 0, 0.006, 1.75, ROAD);
  for (let x = -1.8; x < 1.9; x += 0.25) p.box(0.12, 0.002, 0.016, x, 0.014, 1.75, 0xf2f2f2);
  p.box(0.24, 0.008, 1.0, 0.45, 0.006, 1.1, ROAD);
  // le pas de tir : la dalle octogonale, le socle de la fusée, la tranchée des flammes et son déflecteur
  p.cyl(0.66, 0.74, 0.13, 8, px, 0.006, pz, CONC, false, Math.PI / 8);
  p.cyl(0.62, 0.62, 0.006, 8, px, 0.136, pz, APRON, false, Math.PI / 8);
  p.cyl(0.18, 0.2, 0.012, 12, px, 0.136, pz, 0x3a3a3e);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; p.box(0.05, 0.04, 0.05, px + Math.cos(a) * 0.22, 0.136, pz + Math.sin(a) * 0.22, 0x5a5e64); }
  neonRing(p, 0.64, 0.144, px, pz, F.gold, 0.006);
  p.box(0.42, 0.14, 0.34, px - 0.66, 0.0, pz, 0x4a4e54); p.box(0.36, 0.02, 0.3, px - 0.66, 0.13, pz, 0x2a2a2e);
  p.add(new THREE.BoxGeometry(0.3, 0.02, 0.32), px - 0.52, 0.09, pz, 0x6a6e74, 0, false, -0.5);
  p.box(0.2, 0.006, 0.4, px - 0.95, 0.006, pz, 0x5a5048);
  // les conduites d'ergols, des sphères au socle
  const spheres: [number, number, number][] = [[0.0, -1.66, 0xf4f2ee], [0.36, -1.66, 0xe8eaee]];
  for (const [sx, sz] of spheres) gasSphere(p, sx, sz, 0.14, 0.006);
  p.add(new THREE.TorusGeometry(0.14, 0.008, 3, 18).rotateX(Math.PI / 2), 0.36, 0.2, -1.66, 0xd8443a);
  pipeRun(p, [[0.0, 0.05, -1.48], [0.0, 0.05, -1.3], [px + 0.3, 0.05, -1.3], [px + 0.3, 0.05, pz - 0.5]], 0.018, 0xd8d8d8);
  pipeRun(p, [[0.36, 0.08, -1.48], [0.36, 0.08, -1.26], [px + 0.36, 0.08, -1.26], [px + 0.36, 0.08, pz - 0.5]], 0.014, 0xe8c040);
  // la tour ombilicale derrière la fusée : treillis rouge, cabine d'ascenseur, bras d'accès, plateformes, grue et feu
  const tx = px, tz = pz - 0.44, TH = 2.4;
  lattice(p, tx, 0.136, tz, 0.2, TH, TOWER);
  p.box(0.07, 0.1, 0.07, tx + 0.13, 0.7, tz, 0xf2c23a);
  p.box(0.012, TH, 0.012, tx + 0.13, 0.136, tz - 0.03, 0x9aa0a8);
  for (const [y, len] of [[0.7, 0.26], [1.15, 0.24], [1.55, 0.22], [1.95, 0.2]] as number[][]) {
    p.box(0.26, 0.012, 0.26, tx, y - 0.02, tz, 0x9aa0a8);
    p.box(0.05, 0.04, len, tx, y, tz + 0.1 + len / 2, 0x9aa0a8); p.box(0.07, 0.06, 0.04, tx, y - 0.01, tz + 0.12 + len, F.dark);
    p.box(0.054, 0.006, len, tx, y + 0.04, tz + 0.1 + len / 2, 0xf2c23a);
  }
  p.box(0.26, 0.05, 0.26, tx, TH + 0.136, tz, TOWER);
  { const cr = turning([tx, TH + 0.19, tz], [0, 1, 0], 0.01); cr.box(0.04, 0.12, 0.04, 0, 0, 0, 0xf2c23a); cr.box(0.62, 0.035, 0.035, 0.18, 0.12, 0, 0xf2c23a); cr.box(0.08, 0.06, 0.06, -0.14, 0.09, 0, 0x5a5e64); cr.box(0.004, 0.2, 0.004, 0.45, -0.08, 0, 0x3c3c40); }
  p.sphere(0.02, tx, TH + 0.36, tz, 0xff4a3a);
  // le château d'eau du déluge
  { const wx = -1.62, wz = -1.55; for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.cyl(0.012, 0.016, 0.9, 5, wx + sx * 0.12, 0.006, wz + sz * 0.12, 0x8a929c); p.cyl(0.17, 0.17, 0.32, 14, wx, 0.9, wz, 0xe8eaee); p.cone(0.18, 0.08, 14, wx, 1.22, wz, 0xd8dce2); p.cyl(0.172, 0.172, 0.04, 14, wx, 1.0, wz, 0x3a6ab8); pipeRun(p, [[wx, 0.9, wz], [wx, 0.05, wz + 0.1], [px - 0.4, 0.05, pz - 0.3]], 0.016, 0x8a929c); }
  // les paratonnerres et les projecteurs
  for (const [x, z] of [[px - 0.6, pz - 0.6], [px + 0.62, pz - 0.5], [px - 0.55, pz + 0.62]]) { p.cyl(0.008, 0.02, 2.4, 5, x, 0.006, z, 0xd8d8d8); p.cyl(0.002, 0.004, 0.2, 3, x, 2.4, z, 0x8a929c); p.sphere(0.014, x, 2.6, z, 0xff4a3a); }
  for (const [x, z] of [[px + 0.75, pz + 0.55], [px - 0.8, pz + 0.3]]) floodlight(p, x, z, 0.8);
  // le hall d'assemblage, ses portes hautes entrouvertes (vers le pas de tir), ses nervures, son emblème
  const hx = 1.2, hz = -0.9, HH = 2.0, hw = 1.1, hd = 1.2;
  p.box(hw, HH, hd, hx, 0.006, hz, 0xe4e6e8);
  p.box(hw + 0.02, 0.05, hd + 0.02, hx, HH, hz, 0xc8ccd0);
  for (let z = hz - hd / 2 + 0.1; z < hz + hd / 2; z += 0.2) for (const s of [-1, 1]) p.box(0.02, HH, 0.03, hx + s * (hw / 2 + 0.008), 0.006, z, 0xc8ccd0);
  for (let x = hx - hw / 2 + 0.1; x < hx + hw / 2; x += 0.2) p.box(0.03, HH, 0.02, x, 0.006, hz + hd / 2 + 0.008, 0xc8ccd0);
  // les portes : deux vantaux hauts striés, entrouverts sur l'étage dressé dans le hall
  const dx = hx - hw / 2 - 0.012;
  p.box(0.006, HH * 0.86, 0.5, dx - 0.004, 0.006, hz, 0x1a1c20);
  for (const s of [-1, 1]) {
    p.box(0.02, HH * 0.86, 0.14, dx - 0.01, 0.006, hz + s * 0.2, 0x8a929c);
    for (let y = 0.15; y < HH * 0.86; y += 0.15) p.box(0.024, 0.01, 0.14, dx - 0.012, y, hz + s * 0.2, 0x6a7280);
  }
  p.cyl(0.11, 0.11, 1.3, 14, dx + 0.2, 0.06, hz, F.white);
  for (const y of [0.4, 0.95]) p.cyl(0.112, 0.112, 0.05, 14, dx + 0.2, y, hz, 0x26262a);
  for (const y of [0.5, 1.0, 1.4]) p.box(0.08, 0.016, 0.34, dx + 0.06, y, hz, 0xf2c23a);
  p.box(0.12, HH * 0.86 + 0.04, 0.02, dx - 0.01, 0.006, hz - 0.29, 0x9aa0a8); p.box(0.12, HH * 0.86 + 0.04, 0.02, dx - 0.01, 0.006, hz + 0.29, 0x9aa0a8);
  // l'emblème sur la façade (vers +z) et le drapeau peint, le liseré lumineux, la grue du toit
  p.box(0.4, 0.4, 0.008, hx - 0.2, 1.3, hz + hd / 2 + 0.02, TEAM_EMBLEM);
  p.box(0.3, 0.28, 0.008, hx + 0.32, 1.12, hz + hd / 2 + 0.02, TEAM_BANNER);
  p.box(hw, 0.012, 0.008, hx, 0.3, hz + hd / 2 + 0.024, F.neon, 0, 'neon');
  for (const [x, z] of [[hx + 0.2, hz - 0.3], [hx + 0.35, hz + 0.25]]) hvac(p, x, HH + 0.05, z, 0.14);
  // l'annexe basse des bureaux du hall
  p.box(0.6, 0.4, 0.4, hx + 0.1, 0.006, hz + hd / 2 + 0.24, 0xd8dce2);
  for (const y of [0.1, 0.24]) p.box(0.58, 0.08, 0.006, hx + 0.1, y, hz + hd / 2 + 0.442, 0x9fd0e4, 0, true);
  // le transbordeur à chenilles et la grande fusée debout qui part vers le pas de tir
  const cx = 0.22, cz = pz;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    p.box(0.16, 0.07, 0.12, cx + sx * 0.18, 0.006, cz + sz * 0.18, 0x5a5e64);
    for (let u = -0.06; u <= 0.06; u += 0.03) p.box(0.01, 0.072, 0.124, cx + sx * 0.18 + u, 0.006, cz + sz * 0.18, 0x3a3c40);
  }
  p.box(0.56, 0.1, 0.56, cx, 0.076, cz, 0x8a929c);
  p.box(0.6, 0.02, 0.6, cx, 0.176, cz, 0x6a7280);
  for (const s of [-1, 1]) p.box(0.08, 0.06, 0.08, cx + s * 0.25, 0.196, cz + 0.25, 0xd8dce2);
  drawRocket(p, 'moon', cx, 0.196, cz);
  lattice(p, cx + 0.2, 0.196, cz - 0.2, 0.08, 1.55, 0xd8443a, 0xd8d8d8, 0.25);
  for (const y of [0.9, 1.4]) p.box(0.03, 0.03, 0.14, cx + 0.14, y, cz - 0.12, 0x9aa0a8, -0.8);
  // le petit pas de tir de la fusée-sonde et son portique
  const sx = 1.38, sz = 0.88;
  p.cyl(0.22, 0.24, 0.06, 8, sx, 0.006, sz, CONC, false, Math.PI / 8);
  drawRocket(p, 'probe', sx, 0.066, sz);
  lattice(p, sx + 0.15, 0.066, sz, 0.08, 1.15, 0x8a929c, 0xc8ccd0, 0.23);
  for (const y of [0.55, 0.95]) p.box(0.1, 0.02, 0.03, sx + 0.08, y, sz, 0xf2c23a);
  // la grande antenne de poursuite, tournée vers le ciel, qui suit lentement la fusée
  const ax = 0.6, az = 0.45;
  p.cyl(0.12, 0.16, 0.2, 8, ax, 0.006, az, 0xd8dce2); p.cyl(0.05, 0.07, 0.2, 8, ax, 0.206, az, 0xc8ccd0);
  {
    const dish = turning([ax, 0.44, az], [0, 1, 0], 0.02);
    for (const s of [-1, 1]) dish.box(0.03, 0.14, 0.06, s * 0.1, -0.04, 0, 0xc8ccd0);
    dish.add(new THREE.CylinderGeometry(0.34, 0.1, 0.12, 16).translate(0, 0.08, 0).rotateX(-0.8), 0, 0.02, 0, F.white);
    dish.add(new THREE.CircleGeometry(0.31, 16).rotateX(-Math.PI / 2).translate(0, 0.141, 0).rotateX(-0.8), 0, 0.02, 0, 0xd8dce2);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; dish.add(new THREE.CylinderGeometry(0.004, 0.004, 0.26, 3).rotateX(-0.8 + Math.cos(a) * 0.5).rotateZ(Math.sin(a) * 0.5), Math.sin(a) * 0.06, 0.15, 0.06, 0x8a929c); }
    dish.sphere(0.02, 0, 0.24, 0.2, 0x8a929c);
  }
  // les radômes et le champ d'antennes
  for (const [x, z, r] of [[-1.62, 0.15, 0.2], [-1.62, 0.62, 0.15], [-1.25, 0.32, 0.12]]) { p.cyl(r * 0.9, r, r * 0.6, 10, x, 0.006, z, 0xd8dce2); p.add(new THREE.IcosahedronGeometry(r, 1).scale(1, 1, 1), x, r * 0.6 + r * 0.7, z, F.white); }
  for (let k = 0; k < 4; k++) { const x = 0.9 + k * 0.16, z = 1.38; p.cyl(0.004, 0.008, 0.5 + (k % 2) * 0.2, 4, x, 0.006, z, 0x9aa0a8); for (const y of [0.3, 0.45]) p.box(0.1, 0.006, 0.006, x, y + (k % 2) * 0.1, z, 0x9aa0a8); }
  // le centre de contrôle : deux étages, la salle vitrée en saillie qui regarde le pas de tir, paraboles, enseigne
  const ccx = -0.6, ccz = 1.18;
  p.box(1.1, 0.34, 0.46, ccx, 0.006, ccz, F.white);
  for (const y of [0.05, 0.19]) p.box(1.06, 0.1, 0.006, ccx, y, ccz + 0.232, 0x9fd0e4, 0, true);
  p.add(new THREE.BoxGeometry(0.5, 0.16, 0.24), ccx + 0.1, 0.36, ccz - 0.08, 0x6a9ab8, 0, true, 0, 0);
  p.box(0.54, 0.02, 0.28, ccx + 0.1, 0.52, ccz - 0.08, F.white); p.box(0.54, 0.02, 0.28, ccx + 0.1, 0.34, ccz - 0.08, F.white);
  p.box(1.12, 0.02, 0.48, ccx, 0.346, ccz, 0xd8dce2);
  for (const [x, a] of [[ccx - 0.38, 0.6], [ccx + 0.45, -0.5]]) { p.cyl(0.01, 0.016, 0.18, 6, x, 0.36, ccz + 0.05, F.steel); p.add(new THREE.SphereGeometry(0.11, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(Math.PI).rotateX(-0.8), x, 0.64, ccz + 0.05, F.white, a); }
  holoSign(ccx - 0.1, 0.66, ccz + 0.1, 1.0, F.neon);
  // la route des convois : l'étage couché sur sa remorque, la citerne d'ergols, le car des astronautes
  truck(p, 0.9, 1.7, 0, 0xf2f2f2, 0.62, (lx, lz) => { p.add(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 12).rotateZ(Math.PI / 2), lx, 0.12, lz, F.white); p.add(new THREE.CylinderGeometry(0.077, 0.077, 0.04, 12).rotateZ(Math.PI / 2), lx + 0.1, 0.12, lz, 0x26262a); for (const s of [-1, 1]) p.box(0.02, 0.05, 0.1, lx + s * 0.15, 0.045, lz, 0x6a7280); });
  truck(p, -0.1, 1.8, Math.PI, 0x3a6ab8, 0.44, (lx, lz) => { p.add(new THREE.CapsuleGeometry(0.05, 0.22, 3, 8).rotateZ(Math.PI / 2), lx, 0.1, lz, 0xe8eaee); p.add(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 8).rotateZ(Math.PI / 2), lx, 0.1, lz, 0xd8443a); });
  // le car des astronautes et leur petite troupe en scaphandre blanc
  p.box(0.3, 0.1, 0.12, 0.45, 0.02, 1.3, F.white); p.box(0.28, 0.035, 0.124, 0.45, 0.07, 1.3, 0x9fd0e4, 0, true);
  for (const d of [-0.1, 0.1]) p.add(new THREE.CylinderGeometry(0.024, 0.024, 0.13, 8).rotateX(Math.PI / 2), 0.45 + d, 0.026, 1.3, 0x1e1e22);
  for (let k = 0; k < 3; k++) figure(p, 0.3 + k * 0.08, 1.12, F.white, 0.2, false, 0xe8eaee);
  // le parking et les visiteurs
  p.box(0.6, 0.006, 0.3, -1.5, 0.006, 1.3, ROAD);
  for (const [x, c] of [[-1.67, 0x3c7fd8], [-1.5, 0xe8c66a], [-1.33, 0xd8584e]] as number[][]) car(p, x, 1.3, 0, c, 0.012);
  for (const [x, z, c, r] of [[ccx - 0.2, ccz + 0.36, 0xf4f6f8, 0], [ccx + 0.25, ccz + 0.38, 0x9fe8f0, 0.5], [-0.3, 0.9, 0xf2c23a, 2.4], [-0.15, 0.95, 0xd8786c, -2.6]] as number[][]) figure(p, x, z, c, r);
  // la clôture du côté route
  for (let x = -1.9; x < 1.95; x += 0.3) p.cyl(0.006, 0.006, 0.1, 4, x, 0.006, 1.55, 0x9aa0a8);
  p.box(3.8, 0.006, 0.004, 0, 0.09, 1.55, 0x9aa0a8);
}

/**
 * Institut de recherche : anneau blanc des laboratoires autour d'une sphère de verre sur sa tige, où tourne l'ordinateur
 * quantique dans ses anneaux de lumière ; parabole, pelouse, chercheurs
 */
function research(p: Parts) {
  p.box(1.9, 0.012, 1.9, 0, 0, 0, 0xd8dde2);
  p.cyl(0.5, 0.5, 0.012, 16, 0, 0.012, 0, 0x8fcf7e);
  p.add(new THREE.TorusGeometry(0.62, 0.14, 6, 28).rotateX(Math.PI / 2).scale(1, 0.9, 1), 0, 0.16, 0, F.white);
  p.add(new THREE.TorusGeometry(0.62, 0.142, 6, 28, Math.PI * 2).rotateX(Math.PI / 2).scale(1, 0.32, 1), 0, 0.16, 0, F.glass, 0, true);
  neonRing(p, 0.62, 0.29, 0, 0, F.neon, 0.008);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; p.box(0.12, 0.012, 0.5, Math.cos(a) * 0.3, 0.012, Math.sin(a) * 0.3, F.pearl, Math.PI / 2 - a); }
  // la sphère, hissée deux fois plus haut sur sa tige de verre où monte l'ascenseur
  const SY = 1.6;
  p.cyl(0.04, 0.07, SY - 0.22, 8, 0, 0.012, 0, F.white);
  p.cyl(0.06, 0.06, SY - 0.5, 8, 0, 0.3, 0, 0x8ac8e8, true);
  for (let y = 0.5; y < SY - 0.3; y += 0.3) neonRing(p, 0.065, y, 0, 0, F.neon, 0.004, 12);
  p.sphere(0.26, 0, SY, 0, 0xd0ece4, 1);
  const q = turning([0, SY, 0], [0, 1, 0], 0.15);
  q.add(new THREE.TorusGeometry(0.33, 0.008, 4, 28), 0, 0, 0, F.neon, 0, 'neon');
  q.add(new THREE.TorusGeometry(0.33, 0.008, 4, 28), 0, 0, 0, F.pink, Math.PI / 2, 'neon');
  q.add(new THREE.TorusGeometry(0.36, 0.006, 4, 28).rotateX(Math.PI / 2), 0, 0, 0, F.mint, 0, 'neon');
  for (let k = 0; k < 3; k++) q.sphere(0.025, Math.cos(k * 2.094) * 0.36, 0, Math.sin(k * 2.094) * 0.36, F.white);
  p.cyl(0.012, 0.02, 0.3, 6, 0.75, 0.012, -0.7, F.steel);
  p.add(new THREE.SphereGeometry(0.16, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(Math.PI).rotateX(-0.9), 0.75, 0.42, -0.7, F.white, 0.8);
  for (const s of [-1, 1]) tree(p, s * 0.75, 0.72, 0.7, F.leaf);
  for (const [x, z, c, r] of [[0.3, 0.8, 0xf4f6f8, 0.4], [-0.25, 0.85, 0xf4f6f8, 2.8]] as number[][]) figure(p, x, z, c, r);
  // l'anneau : montants blancs sur son bandeau de verre, quatre entrées sous leurs auvents
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; p.box(0.01, 0.12, 0.02, Math.cos(a) * 0.765, 0.1, Math.sin(a) * 0.765, F.white, Math.PI / 2 - a); }
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 0.8, z = Math.sin(a) * 0.8;
    p.box(0.16, 0.012, 0.1, x, 0.2, z, F.white, Math.PI / 2 - a); p.box(0.08, 0.12, 0.012, Math.cos(a) * 0.772, 0.03, Math.sin(a) * 0.772, F.smoke, Math.PI / 2 - a);
    p.box(0.1, 0.004, 0.012, Math.cos(a) * 0.79, 0.16, Math.sin(a) * 0.79, F.neon, Math.PI / 2 - a, 'neon');
  }
  // la cour : allées en croix, bassin, bancs, arbres ; dehors, les allées vers les entrées, bornes, vélos, robots livreurs
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    for (let d = 0.84; d < 0.95; d += 0.05) p.box(0.1, 0.004, 0.04, Math.cos(a) * d, 0.012, Math.sin(a) * d, F.pearl, Math.PI / 2 - a);
    p.cyl(0.008, 0.01, 0.06, 6, Math.cos(a + 0.2) * 0.9, 0.012, Math.sin(a + 0.2) * 0.9, F.white); p.cyl(0.009, 0.009, 0.01, 6, Math.cos(a + 0.2) * 0.9, 0.072, Math.sin(a + 0.2) * 0.9, F.neon, 'neon');
  }
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; tree(p, Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.45, F.leaf2); p.box(0.1, 0.02, 0.035, Math.cos(a + 1) * 0.36, 0.03, Math.sin(a + 1) * 0.36, F.white, Math.PI / 2 - a - 1); }
  for (const [x, z] of [[0.55, 0.62], [-0.6, -0.55]]) { p.box(0.05, 0.04, 0.06, x, 0.012, z, F.white); p.box(0.03, 0.006, 0.03, x, 0.054, z, F.neon, 0, 'neon'); for (const s of [-1, 1]) p.cyl(0.012, 0.012, 0.01, 6, x + s * 0.03, 0.012, z, F.dark); }
  for (let k = 0; k < 3; k++) bike(p, -0.7 + k * 0.06, 0.62, [0x3c7fd8, 0xd84a3e, 0xf2c23a][k], 0.3);
}

/**
 * Voiture volante (vers +z) : coque en goutte, verrière fumée, aileron, ceinture lumineuse, réacteurs arrière, patins qui
 * brillent dessous ; `stage` 0 = châssis nu et sa batterie, 1 = coque brute, 2 = finie ; `rz` l'incline dans les virages
 */
function flyCar(p: Parts, x: number, y: number, z: number, ry: number, body: number, stage = 2, rz = 0) {
  const put = (g: THREE.BufferGeometry, color: number, glow: boolean | 'neon' = false) => p.add(g, x, y, z, color, ry, glow, rz);
  for (const s of [-1, 1]) {
    put(new THREE.BoxGeometry(0.03, 0.014, 0.2).translate(s * 0.05, 0.007, 0), F.dark);
    put(new THREE.BoxGeometry(0.026, 0.004, 0.18).translate(s * 0.05, -0.001, 0), 0x9ff8ff, 'neon');
  }
  if (stage === 0) {
    put(new THREE.BoxGeometry(0.12, 0.016, 0.24).translate(0, 0.022, 0), F.steel);
    put(new THREE.BoxGeometry(0.09, 0.03, 0.08).translate(0, 0.045, -0.04), F.dark);
    put(new THREE.BoxGeometry(0.06, 0.004, 0.05).translate(0, 0.062, -0.04), F.mint, 'neon');
    for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.022, 0.026, 0.06, 8).rotateX(Math.PI / 2).translate(s * 0.07, 0.04, -0.09), F.steel);
    return;
  }
  put(new THREE.SphereGeometry(0.1, 10, 6).scale(0.78, 0.42, 1.45).translate(0, 0.05, 0), stage === 1 ? 0xc4c8cc : body);
  put(new THREE.BoxGeometry(0.162, 0.01, 0.17).translate(0, 0.036, 0), stage === 1 ? F.steel : F.neon, stage === 1 ? false : 'neon');
  for (const s of [-1, 1]) {
    put(new THREE.CylinderGeometry(0.022, 0.026, 0.06, 8).rotateX(Math.PI / 2).translate(s * 0.085, 0.05, -0.09), F.white);
    put(new THREE.CylinderGeometry(0.016, 0.016, 0.004, 8).rotateX(Math.PI / 2).translate(s * 0.085, 0.05, -0.121), F.neon, stage === 2 ? 'neon' : false);
  }
  if (stage === 1) return;
  put(new THREE.SphereGeometry(0.06, 8, 5).scale(1, 0.75, 1.5).translate(0, 0.085, -0.012), 0x2a3a4e);
  put(new THREE.BoxGeometry(0.004, 0.035, 0.06).translate(0, 0.1, -0.12), body === F.white ? 0xe8553c : F.white);
  for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.04, 0.012, 0.006).translate(s * 0.04, 0.05, 0.142), F.warm, true);
}

/**
 * Bras robot de la chaîne : socle à liseré lumineux, deux segments blancs, rotules sombres et la pince où crépitent les
 * étincelles ; il plonge vers +z (dir 1) ou vers -z (dir -1) et se balance au rythme du travail
 */
function robotArm(p: Parts, x: number, z: number, y0: number, dir: number, freq: number) {
  p.cyl(0.03, 0.04, 0.04, 8, x, y0, z, F.white);
  p.cyl(0.032, 0.032, 0.006, 8, x, y0 + 0.04, z, F.neon, 'neon');
  const A = swing([x, y0 + 0.05, z], [1, 0, 0], 0.2, freq), a1 = 0.45 * dir, a2 = 2.1 * dir;
  A.sphere(0.022, 0, 0, 0, F.dark);
  A.add(new THREE.BoxGeometry(0.026, 0.15, 0.026).translate(0, 0.075, 0), 0, 0, 0, F.white, 0, false, 0, a1);
  A.sphere(0.018, 0, 0.1355, 0.0652 * dir, F.dark);
  A.add(new THREE.BoxGeometry(0.02, 0.12, 0.02), 0, 0.1052, 0.117 * dir, F.white, 0, false, 0, a2);
  A.box(0.03, 0.02, 0.03, 0, 0.065, 0.1688 * dir, F.dark);
  A.add(new THREE.IcosahedronGeometry(0.012, 0), 0, 0.058, 0.178 * dir, F.gold, 0, 'neon');
}

/**
 * Usine de voitures volantes (2 × 2, âge futuriste) : la halle de montage sous sa voûte nacrée à nervures lumineuses, ouverte
 * sur la chaîne où les bras robots assemblent les voitures (châssis nu, coque brute, voiture finie) ; l'entrepôt des
 * batteries et son toit où se posent les drones de livraison ; la vitrine où une voiture tourne sur son plateau sous un
 * anneau suspendu ; les aires de stationnement lumineuses ; le circuit d'essai aérien, où deux voitures tournent en sens
 * contraire autour du pylône et passent dans leurs anneaux
 */
function skyCarworks(p: Parts) {
  p.box(1.94, 0.012, 1.94, 0, 0, 0, 0xd8dde2);
  const y0 = 0.012;
  // la halle : murs, sol, voûte et ses nervures, poutre de façade à liseré, piliers
  const hx = -0.3, hz = -0.625, W = 1.3, D = 0.65, H = 0.34;
  p.box(W, H, 0.06, hx, y0, -0.92, F.white);
  for (const x of [hx - W / 2 + 0.03, hx + W / 2 - 0.03]) p.box(0.06, H, D, x, y0, hz, F.white);
  p.box(W - 0.06, 0.006, D - 0.04, hx, y0, hz, 0xc4cad2);
  p.add(new THREE.CylinderGeometry(D / 2 + 0.02, D / 2 + 0.02, W + 0.02, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.4, 1), hx, y0 + H, hz, F.pearl);
  for (let k = 0; k < 5; k++) p.add(new THREE.TorusGeometry(D / 2 + 0.021, 0.005, 3, 18, Math.PI).rotateY(Math.PI / 2).scale(1, 0.4, 1), hx - 0.52 + k * 0.26, y0 + H + 0.001, hz, F.neon, 0, 'neon');
  p.box(W, 0.035, 0.035, hx, y0 + H - 0.03, -0.3, F.white);
  p.box(W, 0.006, 0.006, hx, y0 + H - 0.02, -0.281, F.pink, 0, 'neon');
  for (const x of [-0.6, -0.17, 0.2]) p.cyl(0.012, 0.012, H - 0.03, 6, x, y0, -0.31, F.white);
  // au fond de la halle, les écrans de contrôle de chaque poste
  for (const x of [-0.75, -0.38, -0.01]) { p.box(0.18, 0.09, 0.006, x, 0.17, -0.886, F.dark); p.box(0.15, 0.05, 0.004, x, 0.19, -0.882, [F.neon, F.mint, F.gold][Math.round((x + 0.75) / 0.37)], 0, 'neon'); }
  // la chaîne : le tapis et ses liserés, les trois postes (châssis, coque, voiture finie) et leurs bras robots
  const cz = -0.6;
  p.box(1.15, 0.03, 0.12, hx - 0.02, y0, cz, F.dark);
  for (const s of [-1, 1]) p.box(1.15, 0.006, 0.006, hx - 0.02, y0 + 0.03, cz + s * 0.063, F.neon, 0, 'neon');
  const stations: [number, number, number][] = [[-0.75, 0, F.white], [-0.38, 1, F.white], [-0.01, 2, 0xff7ab8]];
  stations.forEach(([x, stage, c], i) => {
    flyCar(p, x, y0 + 0.032, cz, Math.PI / 2, c, stage);
    robotArm(p, x - 0.04, cz - 0.17, y0, 1, 0.4 + i * 0.13);
    if (i < 2) robotArm(p, x + 0.05, cz + 0.17, y0, -1, 0.55 + i * 0.11);
  });
  holoSign(hx, 0.62, hz, 1.2, F.pink);
  // l'entrepôt des batteries : bloc nacré à vitrage éclairé, toit-hélistation des drones, piles de batteries devant
  // (l'entrepôt des batteries monte en tour de six niveaux, les drones se posent sur son toit)
  const ex = 0.68, ez = -0.68, EH = 1.1;
  p.box(0.5, EH, 0.5, ex, y0, ez, F.pearl);
  for (let y = 0.07; y < EH - 0.1; y += 0.18) {
    p.box(0.44, 0.1, 0.006, ex, y, ez + 0.253, F.glass, 0, true);
    p.box(0.006, 0.1, 0.44, ex - 0.253, y, ez, F.glass, 0, true);
    p.box(0.504, 0.006, 0.504, ex, y + 0.13, ez, F.mint, 0, 'neon');
  }
  for (let k = 0; k <= 4; k++) p.box(0.008, EH - 0.1, 0.01, ex - 0.22 + k * 0.11, 0.07, ez + 0.256, F.steel);
  p.box(0.52, 0.02, 0.52, ex, y0 + EH, ez, F.white);
  p.cyl(0.17, 0.17, 0.01, 16, ex, y0 + EH + 0.02, ez, F.dark);
  neonRing(p, 0.17, y0 + EH + 0.032, ex, ez, F.mint, 0.005);
  drone(p, ex - 0.04, y0 + EH + 0.05, ez + 0.02, 0.5);
  circlingDrone(0.15, 0.78, -0.45, 0.55, 0.07, true);
  for (const [x, z, n] of [[0.5, -0.33, 3], [0.62, -0.33, 2], [0.86, -0.36, 3]] as number[][]) for (let k = 0; k < n; k++) {
    p.box(0.09, 0.045, 0.07, x, y0 + k * 0.046, z, F.white);
    p.box(0.091, 0.008, 0.071, x, y0 + k * 0.046 + 0.02, z, F.mint, 0, 'neon');
  }
  // la vitrine : socle rond et son liseré, le plateau qui tourne et sa voiture, l'anneau suspendu sur ses trois mâts
  const vx = -0.55, vz = 0.4;
  p.cyl(0.3, 0.32, 0.05, 20, vx, y0, vz, F.pearl);
  neonRing(p, 0.305, y0 + 0.052, vx, vz, F.neon, 0.005);
  const T = turning([vx, y0 + 0.05, vz], [0, 1, 0], 0.06);
  T.cyl(0.21, 0.21, 0.012, 20, 0, 0, 0, F.white);
  flyCar(T, 0, 0.04, 0, 0.6, 0xffd25a);
  for (const a of [0.6, 2.7, 4.8]) p.cyl(0.01, 0.012, 0.42, 6, vx + Math.cos(a) * 0.29, y0 + 0.05, vz + Math.sin(a) * 0.29, F.white);
  p.add(new THREE.TorusGeometry(0.3, 0.022, 4, 32).rotateX(Math.PI / 2), vx, y0 + 0.48, vz, F.white);
  neonRing(p, 0.3, y0 + 0.46, vx, vz, F.pink, 0.005);
  p.box(0.004, 0.08, 0.12, vx + 0.34, y0 + 0.08, vz + 0.12, F.neon, 0.4, 'neon');
  p.cyl(0.012, 0.012, 0.08, 6, vx + 0.34, y0, vz + 0.12, F.white);
  // les aires de stationnement : galettes sombres cerclées de lumière, une voiture posée, une autre qui attend son pilote
  for (const [z, c] of [[0.12, 0x7affc0], [0.62, F.white]] as number[][]) {
    p.cyl(0.13, 0.13, 0.006, 18, -0.05, y0, z, 0x4a5260);
    neonRing(p, 0.125, y0 + 0.008, -0.05, z, F.gold, 0.004);
    flyCar(p, -0.05, y0 + 0.035, z, 0, c);
  }
  // le circuit d'essai aérien : l'aire et ses repères, le pylône et ses bagues de lumière, les bras et leurs anneaux, les deux
  // voitures qui tournent en sens contraire et s'inclinent dans le virage
  const tx = 0.5, tz = 0.42, R1 = 0.34, R2 = 0.24, h1 = 0.42, h2 = 0.72;
  p.cyl(0.38, 0.38, 0.006, 28, tx, y0, tz, 0x4a5260);
  neonRing(p, 0.36, y0 + 0.008, tx, tz, F.neon, 0.004);
  for (const r of [0, Math.PI / 2]) p.box(0.5, 0.002, 0.016, tx, y0 + 0.006, tz, F.white, r);
  p.cyl(0.024, 0.05, 1.0, 8, tx, y0, tz, F.white);
  for (const y of [0.25, 0.55, 0.85]) neonRing(p, 0.04 - y * 0.015, y, tx, tz, F.neon, 0.005);
  p.cyl(0.07, 0.05, 0.05, 10, tx, 1.0, tz, F.pearl); p.add(new THREE.IcosahedronGeometry(0.02, 1), tx, 1.07, tz, 0xff4a3a, 0, true);
  for (const [r, h, a] of [[R1, h1, 0], [R2, h2, Math.PI]] as number[][]) {
    const hxr = tx + Math.cos(a) * r, len = r - 0.03;
    p.box(len, 0.014, 0.014, tx + Math.cos(a) * (0.03 + len / 2), h - 0.06, tz, F.white);
    p.add(new THREE.TorusGeometry(0.1, 0.009, 4, 24), hxr, h + 0.05, tz, F.white);
    p.add(new THREE.TorusGeometry(0.1, 0.004, 4, 24), hxr, h + 0.05, tz + 0.004, F.pink, 0, 'neon');
  }
  flyCar(turning([tx, h1, tz], [0, 1, 0], 0.16), R1, 0, 0, Math.PI, 0xff5a5a, 2, -0.3);
  flyCar(turning([tx, h2, tz], [0, 1, 0], -0.12), R2, 0, 0, 0, 0x5aa8ff, 2, 0.3);
  // les abords : arbres en bacs, ingénieurs en blanc, un client devant la vitrine, le pilote d'essai qui salue
  for (const [x, z] of [[-0.9, 0.9], [0.9, -0.15]]) { p.cyl(0.05, 0.05, 0.05, 8, x, y0, z, F.white); tree(p, x, z, 0.55, F.leaf); }
  figure(p, -0.2, -0.2, F.white, 0.4);
  figure(p, 0.3, -0.18, F.white, -2.4);
  figure(p, -0.22, 0.88, 0x8a5ad8, -2.2);
  figure(p, -0.62, 0.82, 0x3a6ab8, Math.PI, false, 0x2a2420);
  figure(p, 0.12, 0.62, 0xf2c23a, -Math.PI / 2, false, 0x4a3426, 'cheer');
}

/**
 * À l'âge futuriste, un bâtiment sans modèle à lui garde celui de l'époque moderne, rehaussé : liseré lumineux autour de son
 * pied, enseigne holographique qui tourne au-dessus du toit, et sur les grands bâtiments un drone qui fait sa ronde
 */
function futureExtras(p: Parts, kind: KindId, size: number) {
  if (!p.body.length) return;
  const box = new THREE.Box3(), b = new THREE.Box3();
  for (const g of p.body) { g.computeBoundingBox(); b.copy(g.boundingBox!); box.union(b); }
  const lim = size / 2 - 0.03, x0 = Math.max(-lim, box.min.x), x1 = Math.min(lim, box.max.x), z0 = Math.max(-lim, box.min.z), z1 = Math.min(lim, box.max.z);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, top = box.max.y, h = (kind.charCodeAt(0) * 7 + kind.length * 3) % 4, color = NEONS[h];
  if (box.min.y > -0.03 && kind !== 'pier' && kind !== 'harbor') {
    p.box(x1 - x0, 0.006, 0.008, cx, 0.014, z1, color, 0, 'neon'); p.box(x1 - x0, 0.006, 0.008, cx, 0.014, z0, color, 0, 'neon');
    p.box(0.008, 0.006, z1 - z0, x0, 0.014, cz, color, 0, 'neon'); p.box(0.008, 0.006, z1 - z0, x1, 0.014, cz, color, 0, 'neon');
    // le totem d'enseigne verticale au coin de la parcelle, côté rue, comme dans les rues de la nuit
    const th = Math.min(0.6, 0.28 + size * 0.1), tx = x1 - 0.04, tz = z1 - 0.04;
    p.box(0.02, th, 0.02, tx, 0, tz, NC.steel);
    vSign(p, tx, th * 0.3, tz, th * 0.7, CYBER[(h + 1) % 4], -Math.PI / 2, h);
  }
  const s = Math.min(1.4, 0.6 + size * 0.3);
  holoSign(cx, top + 0.08 * s, cz, s, color);
  if (size >= 2) circlingDrone(cx, Math.max(0.5, top * 0.8), cz, Math.max(x1 - x0, z1 - z0) * 0.55, 0.06 + h * 0.01);
}

// ---------------- Âge futuriste : les quartiers « Night City » ----------------

/**
 * Palette des rues de la nuit : verre sombre et béton noirci, que relèvent les néons roses, cyan, violets et ambrés, la
 * lumière chaude des fenêtres et des touches claires (auvents, bacs plantés) pour que la ville reste accueillante
 */
const NC = {
  glass: 0x4c6a88, glass2: 0x5a7896, dark: 0x2e3440, slab: 0x262b34, steel: 0x6a7280, concrete: 0x6e747e, pave: 0x6c727c,
  pink: 0xff4fc8, cyan: 0x4ff0ff, violet: 0xa46aff, amber: 0xffb84a, red: 0xff4a5a, blue: 0x4a8aff, warm: 0xffe2b0, light: 0xd8dde2,
};
const CYBER = [NC.pink, NC.cyan, NC.violet, NC.amber];

/** Fenêtres de la nuit sur une façade (normale de cap ry) : surtout chaudes, quelques-unes roses ou cyan derrière leurs stores */
function cyberLights(p: Parts, cx: number, cz: number, ry: number, half: number, y0: number, y1: number, step: number, seed: number) {
  const ux = Math.cos(ry), uz = -Math.sin(ry);
  for (let y = y0; y < y1; y += step) for (let u = -half + 0.04; u < half - 0.03; u += 0.075) {
    const h = hash2(Math.round(u * 50) + seed * 13, Math.round(y * 40), 977);
    if (h > 0.28) continue;
    pane(p, 0.045, 0.05, cx + ux * u, y, cz + uz * u, h < 0.05 ? NC.pink : h < 0.1 ? NC.cyan : NC.warm, ry, h < 0.1 ? 'neon' : true);
  }
}

/**
 * Tour « Night City » posée en (x, y0, z) : verre sombre en gradins qui se retirent vers l'arrière (−z), nez de dalle noirs à
 * chaque étage, arêtes de néon en façade, fenêtres qui s'allument la nuit et bandeaux lumineux sur les flancs ; chaque retrait
 * porte sa corniche et son liseré. Au toit, ventilation, antenne et feu rouge. Rend la hauteur du toit et sa profondeur
 */
function cyberTower(p: Parts, x: number, y0: number, z: number, w: number, d: number, h: number, accent: number, seed: number, tiers = 3): { top: number; zc: number; w: number; d: number } {
  const share = tiers === 1 ? [1] : tiers === 2 ? [0.62, 0.38] : [0.48, 0.32, 0.2];
  let y = y0, cw = w, cd = d, zc = z;
  for (let t = 0; t < tiers; t++) {
    const th = h * share[t], zf = zc + cd / 2;
    p.box(cw, th, cd, x, y, zc, t % 2 ? NC.glass2 : NC.glass);
    for (let f = y + 0.12; f < y + th - 0.04; f += 0.12) {
      p.box(cw + 0.01, 0.012, cd + 0.01, x, f, zc, NC.slab);
      // les flancs : un bandeau de lumière par étage, d'une couleur sur deux
      if ((Math.round(f * 25) + seed + t) % 3 === 0) for (const s of [-1, 1]) p.box(0.004, 0.03, cd * 0.7, x + s * (cw / 2 + 0.004), f - 0.06, zc, s > 0 ? accent : NC.warm, 0, s > 0 ? 'neon' : true);
    }
    for (const s of [-1, 1]) p.box(0.01, th, 0.01, x + s * cw / 2, y, zf, accent, 0, 'neon');
    cyberLights(p, x, zf + 0.003, 0, cw / 2, y + 0.04, y + th - 0.05, 0.12, seed + t * 7);
    y += th;
    p.box(cw + 0.03, 0.024, cd + 0.03, x, y, zc, NC.dark);
    p.box(cw + 0.034, 0.008, 0.006, x, y + 0.008, zf + 0.017, accent, 0, 'neon');
    y += 0.024;
    if (t < tiers - 1) { const nd = cd * 0.74; zc -= (cd - nd) * 0.4; cd = nd; cw *= 0.78; }
  }
  hvac(p, x - cw * 0.22, y, zc, Math.min(0.12, cw * 0.35));
  p.cyl(0.005, 0.01, 0.3, 4, x + cw * 0.28, y, zc - cd * 0.2, NC.steel); p.sphere(0.012, x + cw * 0.28, y + 0.31, zc - cd * 0.2, 0xff4a3a);
  return { top: y, zc, w: cw, d: cd };
}

/**
 * Enseigne verticale accrochée à une façade (normale de cap ry, l'enseigne s'avance vers la rue) : potences d'acier, caisson
 * sombre, panneau de néon et idéogrammes clairs qui se lisent des deux côtés
 */
function vSign(p: Parts, x: number, y: number, z: number, h: number, color: number, ry = 0, seed = 0) {
  const s = Math.sin(ry), c = Math.cos(ry), ox = x + s * 0.045, oz = z + c * 0.045;
  for (const yy of [y + 0.02, y + h - 0.03]) p.box(0.01, 0.01, 0.04, x + s * 0.02, yy, z + c * 0.02, NC.steel, ry);
  p.box(0.014, h, 0.064, ox, y, oz, NC.dark, ry);
  p.box(0.018, h - 0.024, 0.052, ox, y + 0.012, oz, color, ry, 'neon');
  for (let yy = y + 0.03, k = 0; yy < y + h - 0.05; yy += 0.045, k++) {
    const g = hash2(k, seed, 983);
    p.box(0.022, 0.012 + g * 0.012, 0.016 + g * 0.018, ox, yy, oz, 0xffffff, ry, 'neon');
  }
  for (const yy of [y - 0.006, y + h]) p.box(0.02, 0.008, 0.07, ox, yy, oz, NC.steel, ry);
}

/** Panneau holographique (w × h) sur ses deux pieds, face vers le cap ry : cadre sombre, image de néon, bandes de texte claires */
function holoBoard(p: Parts, x: number, y: number, z: number, w: number, h: number, color: number, ry = 0, seed = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const u of [-w * 0.35, w * 0.35]) p.box(0.014, 0.06, 0.014, x + c * u, y, z - s * u, NC.steel, ry);
  p.box(w, h, 0.018, x, y + 0.06, z, NC.dark, ry);
  p.box(w - 0.02, h - 0.02, 0.022, x, y + 0.07, z, color, ry, 'neon');
  for (let k = 0; k < 3; k++) { const g = hash2(k, seed, 985); p.box((w - 0.06) * (0.4 + g * 0.5), 0.012, 0.024, x - c * (w * 0.1) * (g - 0.5), y + 0.09 + k * (h - 0.06) / 3, z + s * (w * 0.1) * (g - 0.5), 0xffffff, ry, 'neon'); }
}

/** Passerelle vitrée entre deux tours, de (x0, z0) à (x1, z1) à la hauteur y : tablier sombre, verrière allumée, liseré dessous */
function skyBridge(p: Parts, x0: number, z0: number, x1: number, z1: number, y: number, accent: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  p.box(0.1, 0.02, L, mx, y, mz, NC.dark, ry);
  p.box(0.084, 0.056, L, mx, y + 0.02, mz, 0x8ac8e8, ry, true);
  p.box(0.1, 0.014, L, mx, y + 0.076, mz, NC.dark, ry);
  p.box(0.008, 0.006, L, mx, y - 0.005, mz, accent, ry, 'neon');
}

/** Rideau de « pluie de lumière » sous le bord d'un auvent, centré en (x, y, z), large de w le long du cap ry : fils de néon de longueurs inégales */
function lightRain(p: Parts, x: number, y: number, z: number, w: number, ry: number, color: number, seed = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), n = Math.max(3, Math.round(w / 0.035));
  for (let i = 0; i < n; i++) {
    const u = -w / 2 + (i + 0.5) * (w / n), L = 0.05 + hash2(i, seed, 991) * 0.11;
    p.box(0.003, L, 0.003, x + c * u, y - L, z - s * u, i % 3 ? color : 0xffffff, 0, 'neon');
  }
}

/** Bouche de vapeur sur un toit ou un trottoir : caisson à grille et son panache */
function steamVent(p: Parts, x: number, y: number, z: number) {
  p.box(0.06, 0.03, 0.06, x, y, z, NC.steel);
  for (const d of [-0.016, 0, 0.016]) p.box(0.006, 0.004, 0.05, x + d, y + 0.03, z, NC.slab);
  smoke(x, y + 0.05, z, 1);
}

/**
 * Sol des parcelles « Night City » (w × d, centré en (x, z)) : dalles sombres, flaques où se reflètent les néons, liseré
 * lumineux sur le bord côté rue (+z), bornes lumineuses
 */
function cyberGround(p: Parts, x: number, z: number, w: number, d: number, accent: number, seed: number) {
  p.box(w, 0.012, d, x, 0, z, NC.pave);
  for (let u = -w / 2 + 0.12; u < w / 2 - 0.05; u += 0.24) p.box(0.006, 0.002, d - 0.02, x + u, 0.012, z, 0x4a4f58);
  p.box(w - 0.02, 0.004, 0.008, x, 0.012, z + d / 2 - 0.01, accent, 0, 'neon');
  for (let k = 0; k < 3; k++) {
    const g = hash2(k, seed, 987), px = x + (g - 0.5) * w * 0.8, pz = z + d / 2 - 0.08 - hash2(k, seed, 988) * 0.12;
    p.add(new THREE.CircleGeometry(0.035 + g * 0.03, 8).rotateX(-Math.PI / 2).scale(1.6, 1, 1), px, 0.0135, pz, k % 2 ? 0x4a3a6a : 0x2a4a62);
  }
}

/** Arbre des rues de la nuit : bac de béton cerclé de lumière, tronc fin, couronne ronde d'un vert vif */
function cyberTree(p: Parts, x: number, z: number, accent: number, s = 1, y = 0.012) {
  p.cyl(0.05 * s, 0.05 * s, 0.04, 8, x, y, z, NC.concrete);
  p.add(new THREE.TorusGeometry(0.052 * s, 0.003, 3, 10).rotateX(Math.PI / 2), x, y + 0.042, z, accent, 0, 'neon');
  p.cyl(0.006, 0.009, 0.14 * s, 5, x, y + 0.04, z, 0x4a3a2e);
  p.sphere(0.07 * s, x, y + 0.04 + 0.17 * s, z, F.leaf, 0, 0.9);
  p.sphere(0.045 * s, x + 0.03 * s, y + 0.04 + 0.13 * s, z + 0.02 * s, F.leaf2, 0, 0.9);
}

/**
 * Clinique de la nuit (2 × 2, entrée vers +z) : tour de verre sombre en gradins à la grande croix de néon menthe, aile des
 * soins reliée par une passerelle, aire des ambulances volantes sur son toit (l'une s'y pose, l'autre fait sa ronde), croix
 * holographique qui tourne au sommet ; auvent clair et sa pluie de lumière, enseigne verticale, jardin de soins planté, patients
 */
function futureHealth(p: Parts, v: number) {
  const mint = 0x5affb0, accent = [NC.cyan, mint, NC.violet][v % 3];
  cyberGround(p, 0, 0, 1.92, 1.92, accent, 31 + v);
  const T = cyberTower(p, -0.4, 0.012, -0.38, 0.86, 0.74, 2.7, accent, 40 + v);
  // la grande croix menthe en façade, dans son caisson
  const zf = -0.38 + 0.37 + 0.012;
  p.box(0.36, 0.36, 0.012, -0.4, 0.42, zf - 0.004, NC.dark);
  p.box(0.3, 0.09, 0.014, -0.4, 0.555, zf, mint, 0, 'neon'); p.box(0.09, 0.3, 0.014, -0.4, 0.45, zf, mint, 0, 'neon');
  // la croix holographique qui tourne au-dessus du toit
  const q = turning([-0.4, T.top + 0.32, T.zc], [0, 1, 0], 0.1);
  q.box(0.2, 0.06, 0.012, 0, -0.03, 0, mint, 0, 'neon'); q.box(0.06, 0.2, 0.012, 0, -0.1, 0, mint, 0, 'neon');
  q.add(new THREE.TorusGeometry(0.16, 0.005, 4, 20), 0, 0, 0, mint, 0, 'neon');
  p.cyl(0.05, 0.07, 0.03, 10, -0.4 - T.w * 0.05, T.top, T.zc, NC.steel);
  // l'aile des soins, ses bandeaux vitrés, l'aire des ambulances sur le toit
  const wx = 0.5, wz = -0.42, wh = 0.82;
  p.box(0.82, wh, 0.82, wx, 0.012, wz, NC.glass2);
  for (let y = 0.1; y < wh - 0.06; y += 0.14) { p.box(0.8, 0.06, 0.006, wx, y, wz + 0.413, 0x9ad8ff, 0, true); p.box(0.006, 0.06, 0.6, wx + 0.413, y, wz, NC.warm, 0, true); }
  p.box(0.86, 0.024, 0.86, wx, wh + 0.012, wz, NC.dark);
  p.box(0.86, 0.008, 0.006, wx, wh + 0.02, wz + 0.433, accent, 0, 'neon');
  p.cyl(0.3, 0.3, 0.012, 16, wx, wh + 0.036, wz, 0x2a2e36);
  neonRing(p, 0.3, wh + 0.05, wx, wz, mint, 0.005);
  for (const dx of [-0.06, 0.06]) p.box(0.026, 0.004, 0.2, wx + dx, wh + 0.048, wz, 0xf4f6f8);
  p.box(0.12, 0.004, 0.026, wx, wh + 0.048, wz, 0xf4f6f8);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.box(0.02, 0.012, 0.02, wx + Math.cos(a) * 0.34, wh + 0.036, wz + Math.sin(a) * 0.34, k % 2 ? mint : NC.warm, 0, 'neon'); }
  steamVent(p, wx + 0.33, wh + 0.036, wz - 0.33);
  flyCar(p, wx + 0.02, wh + 0.07, wz + 0.02, 0.3, F.white);
  { const a = turning([0.1, wh + 0.6, -0.1], [0, 1, 0], 0.045); flyCar(a, 0.62, 0, 0, Math.PI, F.white, 2, 0.25); }
  skyBridge(p, -0.4 + 0.43, -0.25, wx - 0.41, -0.25, 0.3, accent); skyBridge(p, -0.4 + 0.43, -0.5, wx - 0.41, -0.5, wh - 0.22, accent);
  // l'auvent clair de l'entrée, ses portes, sa pluie de lumière ; l'enseigne verticale
  p.box(0.7, 0.024, 0.3, -0.35, 0.3, 0.12, NC.light);
  p.box(0.7, 0.008, 0.006, -0.35, 0.296, 0.27, mint, 0, 'neon');
  for (const x of [-0.66, -0.04]) p.cyl(0.01, 0.01, 0.29, 5, x, 0.012, 0.25, NC.steel);
  lightRain(p, -0.35, 0.296, 0.27, 0.6, 0, mint, v);
  p.box(0.3, 0.2, 0.01, -0.35, 0.012, zf, 0x9ad8ff, 0, true);
  vSign(p, -0.83, 0.5, -0.05, 1.0, NC.cyan, -Math.PI / 2, v);
  // le jardin de soins : pelouse, bacs plantés, bancs, une infirmière qui pousse un fauteuil, un robot de soins, un patient
  p.box(0.74, 0.006, 0.42, 0.5, 0.012, 0.5, 0x7ac87a);
  for (const [x, z] of [[0.24, 0.36], [0.76, 0.36], [0.76, 0.7]]) cyberTree(p, x, z, accent, 1.1);
  bench(p, 0.45, 0.72, Math.PI); bench(p, 0.22, 0.66, Math.PI * 0.75);
  seated(p, 0.45, 0.06, 0.72, Math.PI, 0x9ad8ff, 0xd8d4cc);
  figure(p, 0.3, 0.52, F.white, 2.4, false, 0x2a2420);
  for (const s of [-1, 1]) p.add(new THREE.TorusGeometry(0.026, 0.005, 4, 10).rotateY(Math.PI / 2), 0.37 + s * 0.03, 0.04, 0.47, 0x3c3c40);
  p.box(0.055, 0.012, 0.05, 0.37, 0.07, 0.47, mint); seated(p, 0.37, 0.07, 0.47, 2.4, 0x6a5aa8);
  // le robot de soins : corps blanc en goutte, visière lumineuse
  p.cyl(0.02, 0.03, 0.08, 8, -0.02, 0.012, 0.55, F.white); p.sphere(0.026, -0.02, 0.11, 0.55, F.white); p.box(0.03, 0.008, 0.006, -0.02, 0.112, 0.575, NC.cyan, 0, 'neon');
  figure(p, -0.6, 0.55, 0x3a6ab8, 0.3, false, 0x8a5a3a); figure(p, -0.15, 0.78, NC.violet, -2.6, false, 0x2a2420);
}

/**
 * Salon de coiffure de la nuit (1 case, vitrine vers +z) : vitrine allumée, fauteuil et miroir holographique, le coiffeur et
 * sa cliente ; les grands ciseaux de néon rose en enseigne, le poteau rayé lumineux qui tourne, un étage de verre sombre,
 * l'enseigne verticale et les plantes de la devanture
 */
function futureBarber(p: Parts, v: number) {
  const accent = [NC.pink, NC.cyan, NC.violet][v % 3];
  cyberGround(p, 0, 0, 0.94, 0.94, accent, 121 + v);
  p.box(0.72, 0.3, 0.5, 0, 0.012, -0.14, NC.concrete);
  p.box(0.66, 0.24, 0.01, 0, 0.03, 0.115, 0x9ad8ff, 0, true);
  for (const x of [-0.22, 0.22]) p.box(0.012, 0.25, 0.014, x, 0.03, 0.118, NC.dark);
  // fauteuil, miroir holographique, coiffeur et cliente derrière la vitrine
  p.box(0.08, 0.05, 0.08, -0.1, 0.012, 0.05, NC.dark); p.box(0.08, 0.06, 0.016, -0.1, 0.062, 0.012, NC.dark);
  seated(p, -0.1, 0.06, 0.05, Math.PI, 0xf4f6f8, 0xc8a070);
  figure(p, 0.04, 0.04, NC.dark, -2.4, false, 0xff8ad8);
  p.box(0.12, 0.16, 0.006, -0.1, 0.08, -0.15, accent, 0, 'neon'); p.box(0.1, 0.14, 0.008, -0.1, 0.09, -0.148, 0xd8f4ff, 0, 'neon');
  // l'enseigne : les ciseaux de néon au-dessus de la vitrine
  p.box(0.74, 0.1, 0.03, 0, 0.3, 0.1, NC.dark);
  for (const s of [-1, 1]) {
    p.add(new THREE.BoxGeometry(0.16, 0.012, 0.012), 0.02, 0.35, 0.12, accent, 0, 'neon', s * 0.45);
    p.add(new THREE.TorusGeometry(0.022, 0.005, 4, 10), -0.08, 0.35 + s * 0.035, 0.12, accent, 0, 'neon');
  }
  for (const x of [0.14, 0.2, 0.26]) p.box(0.04, 0.012, 0.012, x, 0.33 + (x - 0.2) * 0.2, 0.12, 0xffffff, 0, 'neon');
  // le poteau rayé lumineux qui tourne
  for (const y of [0.062, 0.26]) p.cyl(0.026, 0.026, 0.018, 8, 0.3, y, 0.16, NC.steel);
  p.box(0.01, 0.01, 0.04, 0.3, 0.16, 0.13, NC.steel);
  const sp = turning([0.3, 0.08, 0.16], [0, 1, 0], 0.5);
  sp.cyl(0.019, 0.019, 0.18, 8, 0, 0, 0, 0xf4f6f8, 'neon');
  for (let i = 0; i < 6; i++) sp.add(new THREE.BoxGeometry(0.042, 0.012, 0.042), 0, 0.02 + i * 0.028, 0, i % 2 ? NC.blue : NC.red, 0, 'neon', 0.5);
  // l'étage de verre sombre, l'enseigne verticale, la devanture plantée
  const T = cyberTower(p, 0, 0.312, -0.18, 0.66, 0.4, 1.2, accent, 130 + v, 2);
  holoBoard(p, 0, T.top, T.zc, 0.28, 0.14, CYBER[(v + 1) % 4], 0, v + 5);
  vSign(p, -0.37, 0.36, 0.0, 0.7, CYBER[(v + 2) % 4], -Math.PI / 2, v + 17);
  for (const x of [-0.36, 0.38]) cyberTree(p, x, 0.34, accent, 0.8);
  p.add(new THREE.BoxGeometry(0.76, 0.012, 0.16), 0, 0.27, 0.22, NC.light, 0, false, 0, -0.15);
  lightRain(p, 0, 0.255, 0.3, 0.7, 0, accent, v + 1);
  figure(p, 0.15, 0.38, 0x3a6ab8, 2.8, false, 0x2a2420);
}

/**
 * Villa sur le toit de la ville (2 × 2, vers +z) : trois dalles claires en porte-à-faux qui tournent l'une sur l'autre,
 * baies de verre sombre allumées la nuit, liserés de néon sous chaque dalle, piscine à débordement sur la terrasse haute,
 * palmiers et jardin, voiture volante sur son aire, holo de bienvenue ; mur d'enceinte lumineux
 */
function futureManor(p: Parts, v: number) {
  const accent = CYBER[v % 4];
  // le jardin : pelouse, allée sombre, mur bas lumineux
  p.box(1.92, 0.012, 1.92, 0, 0, 0, 0x6fb86a);
  p.box(0.3, 0.004, 0.9, 0.3, 0.012, 0.5, NC.pave);
  for (const [x, z, w, d] of [[0, 0.94, 1.9, 0.04], [-0.94, 0, 0.04, 1.9], [0.94, 0, 0.04, 1.9]]) { p.box(w, 0.08, d, x, 0.012, z, NC.concrete); p.box(w, 0.006, d + 0.004, x, 0.094, z, accent, 0, 'neon'); }
  // la villa coiffe une tour de verre sombre (le penthouse de Night City) : fût aux nez de dalle noirs, fenêtres de la nuit,
  // arêtes de néon, hall vitré, ascenseur de verre sur le flanc
  const P = 0.8;
  p.box(0.92, P - 0.012, 0.58, 0, 0.012, -0.32, NC.glass);
  for (let y = 0.16; y < P - 0.04; y += 0.12) p.box(0.93, 0.012, 0.59, 0, y, -0.32, NC.slab);
  cyberLights(p, 0, -0.32 + 0.293, 0, 0.44, 0.2, P - 0.05, 0.12, 200 + v);
  for (const s of [-1, 1]) p.box(0.01, P - 0.012, 0.01, s * 0.46, 0.012, -0.03, accent, 0, 'neon');
  p.box(0.4, 0.14, 0.006, 0, 0.012, -0.027, 0x9ad8ff, 0, true);
  p.cyl(0.05, 0.05, P + 0.25, 8, 0.5, 0.012, -0.3, 0x8ac8e8, true); p.cyl(0.056, 0.056, 0.02, 8, 0.5, P + 0.262, -0.3, NC.dark);
  // les trois dalles en porte-à-faux
  const lv = [[0, P, -0.3, 1.2, 0.8, 0], [0.18, P + 0.3, -0.38, 1.0, 0.7, 0.18], [-0.1, P + 0.6, -0.42, 0.8, 0.6, -0.12]];
  for (const [x, y, z, w, d, ry] of lv) {
    p.box(w * 0.86, 0.26, d * 0.8, x, y + 0.012, z, NC.glass, ry);
    p.box(w, 0.04, d, x, y + 0.272, z, NC.light, ry);
    p.box(w + 0.004, 0.006, d + 0.004, x, y + 0.268, z, accent, ry, 'neon');
    cyberLights(p, x + Math.sin(ry) * (d * 0.4 + 0.004), z + Math.cos(ry) * (d * 0.4 + 0.004), ry, w * 0.43, y + 0.06, y + 0.25, 0.1, Math.round(y * 10) + v);
  }
  // la piscine à débordement sur la terrasse du milieu, son liseré
  { const [x, y, z, , d, ry] = lv[1]; p.box(0.42, 0.04, 0.18, x + 0.2, y + 0.312, z + d * 0.32, NC.light, ry); waterRect(p, x + 0.2, y + 0.354, z + d * 0.32, 0.38, 0.14, ry); }
  // terrasse haute : salon, palmier en bac
  { const [x, y, z] = lv[2]; palmTree(p, x - 0.28, z + 0.1, 0.32, y + 0.312); p.box(0.14, 0.03, 0.06, x + 0.1, y + 0.312, z + 0.14, F.white); }
  // l'aire de la voiture volante et sa voiture
  p.cyl(0.2, 0.2, 0.012, 14, -0.56, 0.012, 0.5, NC.dark); neonRing(p, 0.2, 0.026, -0.56, 0.5, accent, 0.004);
  flyCar(p, -0.56, 0.04, 0.5, 0.6, [F.white, 0xd83a7a, 0x3a6ab8][v % 3]);
  // le jardin : palmiers, massifs, holo de bienvenue, promeneurs
  for (const [x, z] of [[0.78, 0.2], [0.75, 0.68], [-0.8, -0.1]]) palmTree(p, x, z, 0.36);
  for (const [x, z] of [[0.05, 0.55], [0.55, 0.42]]) { p.sphere(0.05, x, 0.04, z, F.leaf, 0, 0.7); p.sphere(0.03, x + 0.06, 0.03, z + 0.03, 0xff8ad8, 0, 0.8); }
  holoSign(0.3, 0.2, 0.86, 0.7, accent);
  figure(p, 0.35, 0.3, F.white, 2.8, false, 0x2a2420); figure(p, -0.25, 0.62, accent, 0.6, false, 0xc8a070);
}

/**
 * Salle des hologrammes (2 × 2, entrée vers +z) : grande coque de verre sombre en biseau, façade-écran aux cadres de néon,
 * danseuse holographique géante qui tourne au-dessus de la marquise, marquise à ampoules et sa pluie de lumière, enseignes
 * verticales, file d'attente, food-truck volant
 */
function futureTheater(p: Parts, v: number) {
  const accent = CYBER[v % 4], other = CYBER[(v + 1) % 4];
  cyberGround(p, 0, 0, 1.92, 1.92, accent, 141 + v);
  // la coque en biseau : un grand volume, et son toit qui monte vers l'arrière
  // (la coque monte de 0,6 à 1, la cage de scène se dresse derrière : près de deux fois la salle de cinéma moderne)
  const CH = 1.0;
  p.box(1.5, CH, 1.1, 0, 0.012, -0.3, NC.glass);
  p.add(new THREE.BoxGeometry(1.54, 0.05, 1.2), 0, CH + 0.08, -0.3, NC.dark, 0, false, 0, 0.12);
  for (const s of [-1, 1]) p.box(0.012, CH, 0.012, s * 0.75, 0.012, 0.25, accent, 0, 'neon');
  for (let y = 0.7; y < CH - 0.05; y += 0.12) for (const s of [-1, 1]) p.box(0.004, 0.03, 0.7, s * 0.754, y, -0.4, s > 0 ? accent : other, 0, 'neon');
  // l'écran géant au-dessus des trois panneaux, la cage de scène et son écran
  p.box(1.3, 0.3, 0.012, 0, 0.64, 0.252, NC.dark); p.box(1.26, 0.26, 0.014, 0, 0.66, 0.254, accent, 0, 'neon');
  for (let k = 0; k < 2; k++) p.box(0.9 - k * 0.3, 0.02, 0.016, -0.1 + k * 0.2, 0.72 + k * 0.1, 0.255, 0xffffff, 0, 'neon');
  p.box(0.9, 0.72, 0.42, 0, CH + 0.06, -0.63, NC.glass2);
  p.box(0.94, 0.03, 0.46, 0, CH + 0.78, -0.63, NC.dark);
  p.box(0.6, 0.36, 0.012, 0, CH + 0.26, -0.414, other, 0, 'neon');
  for (const s of [-1, 1]) p.box(0.01, 0.72, 0.01, s * 0.45, CH + 0.06, -0.42, accent, 0, 'neon');
  cyberLights(p, 0, -0.42, 0, 0.44, CH + 0.12, CH + 0.72, 0.12, 150 + v);
  // la façade-écran : trois panneaux de néon dans leurs cadres
  for (const [x, w, c] of [[-0.48, 0.4, other], [0, 0.5, accent], [0.48, 0.4, other]] as number[][]) {
    p.box(w, 0.3, 0.012, x, 0.3, 0.252, NC.dark);
    p.box(w - 0.03, 0.27, 0.014, x, 0.315, 0.254, c, 0, 'neon');
    for (let k = 0; k < 3; k++) p.box((w - 0.08) * (0.5 + hash2(k, x * 10, 143) * 0.5), 0.014, 0.016, x, 0.35 + k * 0.07, 0.255, 0xffffff, 0, 'neon');
  }
  // la marquise à ampoules et sa pluie de lumière
  p.box(1.2, 0.04, 0.3, 0, 0.24, 0.4, NC.light);
  for (let x = -0.56; x <= 0.56; x += 0.08) p.box(0.016, 0.016, 0.016, x, 0.23, 0.55, BULBS[Math.round(x * 12 + 7) % BULBS.length], 0, true);
  lightRain(p, 0, 0.23, 0.55, 1.1, 0, accent, v);
  for (const x of [-0.56, 0.56]) p.cyl(0.012, 0.012, 0.23, 5, x, 0.012, 0.52, NC.steel);
  p.box(0.5, 0.18, 0.01, 0, 0.012, 0.254, 0x9ad8ff, 0, true);
  // la danseuse holographique qui tourne, sur son anneau de projection
  p.cyl(0.24, 0.27, 0.04, 12, 0, CH + 0.13, -0.02, NC.steel); neonRing(p, 0.24, CH + 0.175, 0, -0.02, accent, 0.005);
  const q = turning([0, CH + 0.18, -0.02], [0, 1, 0], 0.14), K = 1.8;
  q.box(0.06 * K, 0.18 * K, 0.04 * K, 0, 0.12 * K, 0, accent, 0, 'neon'); q.sphere(0.035 * K, 0, 0.34 * K, 0, 0xffffff);
  q.add(new THREE.ConeGeometry(0.09 * K, 0.14 * K, 8).translate(0, 0.07 * K, 0), 0, 0.05 * K, 0, other, 0, 'neon');
  for (const s of [-1, 1]) { q.add(new THREE.BoxGeometry(0.02 * K, 0.16 * K, 0.02 * K).translate(0, 0.08 * K, 0), s * 0.04 * K, 0.26 * K, 0, accent, 0, 'neon', -s * 2.4); q.box(0.02 * K, 0.12 * K, 0.02 * K, s * 0.022 * K, 0, 0, accent, 0, 'neon'); }
  q.add(new THREE.TorusGeometry(0.2 * K, 0.004, 4, 20).rotateX(Math.PI / 2), 0, 0.12 * K, 0, 0xffffff, 0, 'neon');
  vSign(p, -0.76, 0.26, 0.05, 0.7, other, -Math.PI / 2, v + 19); vSign(p, 0.76, 0.26, 0.05, 0.7, accent, Math.PI / 2, v + 23);
  // la file d'attente, le food-truck volant, les arbres
  for (let k = 0; k < 5; k++) figure(p, -0.5 + k * 0.1, 0.72 + (k % 2) * 0.03, [NC.violet, 0x3a6ab8, F.white, 0xd8786c, NC.dark][k], Math.PI * 0.95, false, [0x2a2420, 0xff8ad8, 0x8a5a3a, 0x2a2420, 0x5af0ff][k]);
  flyCar(p, 0.6, 0.03, 0.75, -Math.PI / 2, 0xf2c23a);
  p.add(new THREE.BoxGeometry(0.08, 0.006, 0.06), 0.6, 0.16, 0.75, 0xff8ad8, 0, 'neon');
  for (const x of [-0.85, 0.85]) cyberTree(p, x, 0.82, accent);
  steamVent(p, 0.5, 0.012, -0.7 + 0.86);
}

/**
 * Laboratoire de la nuit (1 case) : tour hexagonale de verre sombre, ses colonnes de liquide lumineux, la serre de culture
 * rose, la parabole et son feu ; chercheurs en blouse
 */
function futureLab(p: Parts, v: number) {
  const accent = [NC.cyan, 0x5affb0, NC.violet][v % 3];
  cyberGround(p, 0, 0, 0.94, 0.94, accent, 161 + v);
  // la tour, près de deux fois plus haute que l'étage du laboratoire moderne ; à mi-hauteur, la salle blanche en surplomb
  const LH = 1.6;
  p.cyl(0.24, 0.26, LH, 6, -0.08, 0.012, -0.12, NC.glass);
  for (let y = 0.15; y < LH; y += 0.15) p.cyl(0.255, 0.255, 0.014, 6, -0.08, y, -0.12, NC.slab);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.box(0.01, LH, 0.01, -0.08 + Math.cos(a) * 0.25, 0.012, -0.12 + Math.sin(a) * 0.25, accent, 0, 'neon'); }
  cyberLights(p, -0.08, -0.12 + 0.218, 0, 0.11, 0.08, LH - 0.04, 0.15, 170 + v);
  p.box(0.26, 0.2, 0.3, 0.2, 0.92, -0.14, NC.dark); p.box(0.004, 0.08, 0.26, 0.332, 0.98, -0.14, accent, 0, 'neon');
  p.box(0.24, 0.006, 0.006, 0.2, 0.92, 0.012, accent, 0, 'neon'); p.box(0.006, 0.006, 0.28, 0.33, 0.92, -0.14, accent, 0, 'neon');
  // les colonnes de liquide
  for (const x of [0.25, 0.34]) { p.cyl(0.03, 0.03, 0.4, 8, x, 0.012, 0.0, 0x3cc4e8, 'neon'); p.cyl(0.034, 0.034, 0.02, 8, x, 0.412, 0.0, NC.steel); p.cyl(0.034, 0.034, 0.02, 8, x, 0.012, 0.0, NC.steel); }
  // la serre rose
  p.box(0.26, 0.14, 0.2, 0.26, 0.012, -0.3, 0xd0ece4); p.box(0.24, 0.006, 0.18, 0.26, 0.13, -0.3, NC.pink, 0, 'neon');
  // toit : parabole et feu
  p.cyl(0.2, 0.22, 0.03, 6, -0.08, LH + 0.012, -0.12, NC.dark);
  p.cyl(0.008, 0.012, 0.12, 5, -0.08, LH + 0.04, -0.12, NC.steel);
  p.add(new THREE.SphereGeometry(0.1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(Math.PI).rotateX(-0.8), -0.08, LH + 0.22, -0.12, F.white, 0.6);
  p.sphere(0.012, -0.08, LH + 0.3, -0.12, 0xff4a3a);
  vSign(p, -0.33, 0.25, 0.0, 0.7, accent, -Math.PI / 2, v + 29);
  figure(p, 0.15, 0.3, F.white, 2.6, false, 0x2a2420); figure(p, 0.3, 0.26, F.white, -2.2, false, 0xc8a070);
  cyberTree(p, -0.36, 0.36, accent);
}

/** Les bâtiments qui ont, à l'âge futuriste, un modèle à eux (les autres prennent celui de l'époque moderne, rehaussé) ; vrai s'il est dessiné */
function futureModel(p: Parts, kind: KindId, o: ModelOpts, size: number): boolean {
  switch (kind) {
    case 'house': futureHouse(p, o); return true;
    case 'workshop': officeModel(p, 5, MAQUETTE_KIT, o.v, o.tier ?? 1); return true;
    case 'well': futureWell(p); return true;
    case 'watertower': futureWatertower(p); return true;
    case 'lamp': futureLamp(p); return true;
    case 'hedge': case 'fence': case 'flowerbed': case 'bench': case 'statue': case 'paving': case 'fountain': case 'pond': case 'coralpool': decorModel(p, kind, 5, o.v, o.mask ?? 0, DECOR_KIT); return true;
    case 'gather': if (size >= 3) gatherPlaza(p, 5, o); else futureGather(p, o); return true;
    case 'temple': futureTemple(p); return true;
    case 'arcology': arcology(p, o.v); return true;
    case 'fusion': fusion(p); return true;
    case 'spaceport': spaceport(p); return true;
    case 'maglev': maglevModel(p, MAQUETTE_KIT, o.v); return true;
    case 'shipyard': shipyardModel(p, 5, MAQUETTE_KIT, o.v); return true;
    case 'heliport': heliportModel(p, 5, MAQUETTE_KIT, o.v); return true;
    case 'lighthouse': lighthouse(p, 5); return true;
    case 'fishmarket': fishmarket(p, 5); return true;
    case 'offshore': offshore(p, 5); return true;
    case 'carworks': skyCarworks(p); return true;
    case 'tavern': tavernModel(p, 5, MAQUETTE_KIT, o.v); return true;
    case 'manor': futureManor(p, o.v); return true;
    case 'baths': bathsModel(p, 5, MAQUETTE_KIT, o.v); return true;
    case 'zoo': zooBig(p, 5); return true;
    case 'circus': sink(0.012); circus(p, 5, CIRCUS_KIT); return true;
    case 'explorers': sink(0.012); explorersHouse(p, 5, ARENA_KIT); return true;
    case 'cemetery': sink(0.012); cemetery(p, 5, ARENA_KIT); return true;
    case 'racetrack': sink(0.012); racetrack(p, 5, ARENA_KIT); return true;
    case 'powerplant': sink(0.012); powerplant(p, 5, ARENA_KIT); return true;
    // façon maquette, lot 3 : commerces et loisirs
    case 'barber': futureBarber(p, o.v); return true;
    case 'theater': futureTheater(p, o.v); return true;
    case 'arena': sink(0.012); arena(p, 5, ARENA_KIT, !!o.bare); return true;
    // façon maquette, lot 4 : services
    case 'police': onParcel(p, size, (K) => policeModel(p, 5, K, o.v)); return true;
    case 'fire': onParcel(p, size, (K) => fireModel(p, 5, K, o.v)); return true;
    case 'lab': futureLab(p, o.v); return true;
    case 'health': if (size < 2) return false; futureHealth(p, o.v); return true;
    case 'school': if (size < 2) return false; campusModel(p, MAQUETTE_KIT, o.v); return true;
    case 'research': research(p); return true;
    // façon maquette, lot 5 : campagne
    case 'farm': futureFarm(p); return true;
    case 'vfarm': vfarm(p); return true;
    case 'watchtower': defTower(p, 5, DEF_KIT); return true;
    case 'barracks': defBarracks(p, 5, DEF_KIT); return true;
    case 'wall': rampartWall(p, 5, o.mask ?? 0, DEF_KIT); return true;
    case 'gate': rampartGate(p, 5, o.mask ?? 0, DEF_KIT); return true;
  }
  return false;
}

/** Tuyau droit de rayon r tendu entre deux points */
function pipe(p: Parts, a: V3, b: V3, r: number, color: number) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  if (L < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, L, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  p.add(g, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2, color);
}

/** Tuyauterie qui suit une ligne brisée, un coude arrondi à chaque angle */
function pipeRun(p: Parts, pts: V3[], r: number, color: number) {
  for (let i = 1; i < pts.length; i++) {
    pipe(p, pts[i - 1], pts[i], r, color);
    if (i < pts.length - 1) p.sphere(r * 1.15, ...pts[i], color);
  }
}

/**
 * Grand réservoir de stockage : cuve peinte (blanche par défaut) cerclée de couleur, toit en cône aplati et son garde-corps,
 * escalier qui tourne autour ; `stripes` : des bandes alternées (cuve blanche et rouge, comme un phare)
 */
function oilTank(p: Parts, x: number, z: number, r: number, h: number, y0: number, band = 0x3a6ab8, body = 0xeceae4, roof = 0xd8d4cc, stripes = 0) {
  p.cyl(r, r, h, 18, x, y0, z, body);
  for (let k = 0; k < stripes; k++) p.cyl(r * 1.008, r * 1.008, h / (stripes * 2 + 1), 18, x, y0 + ((2 * k + 1) * h) / (stripes * 2 + 1), z, band);
  if (!stripes) p.cyl(r * 1.01, r * 1.01, 0.03, 18, x, y0 + h * 0.66, z, band);
  p.cyl(r * 0.78, r * 1.01, 0.05, 18, x, y0 + h, z, roof);
  p.add(new THREE.TorusGeometry(r * 0.98, 0.004, 3, 18).rotateX(Math.PI / 2), x, y0 + h + 0.03, z, 0x8a8f96);
  for (let k = 0; k < 7; k++) {
    const a = 0.4 + k * 0.32;
    p.box(0.05, 0.008, 0.026, x + Math.cos(a) * (r + 0.014), y0 + 0.03 + (k / 6) * (h - 0.04), z + Math.sin(a) * (r + 0.014), 0x5d6878, Math.PI / 2 - a);
  }
}

/** Sphère de gaz sur ses pieds, et sa ceinture bleue */
function gasSphere(p: Parts, x: number, z: number, r: number, y0: number) {
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.cyl(0.012, 0.014, r * 1.3, 5, x + Math.cos(a) * r * 0.82, y0, z + Math.sin(a) * r * 0.82, 0x8a8f96); }
  p.sphere(r, x, y0 + r * 1.35, z, 0xf4f2ee, 2);
  p.add(new THREE.TorusGeometry(r, 0.008, 3, 18).rotateX(Math.PI / 2), x, y0 + r * 1.35, z, 0x3a6ab8);
}

/** Colonne de distillation : fût d'acier clair sur son socle, passerelles à garde-corps jaune, échelle, dôme et feu rouge au sommet */
function distillColumn(p: Parts, x: number, z: number, r: number, h: number, y0: number, band = 0) {
  p.cyl(r * 1.3, r * 1.35, 0.06, 10, x, y0, z, 0x9d9890);
  p.cyl(r, r, h, 12, x, y0 + 0.06, z, 0xf2f0ea);
  p.sphere(r, x, y0 + 0.06 + h, z, 0xf2f0ea, 1, 0.6);
  // (la bande de couleur, sous le dôme, et un liseré au pied)
  if (band) { p.cyl(r * 1.02, r * 1.02, 0.1, 12, x, y0 + h - 0.06, z, band); p.cyl(r * 1.02, r * 1.02, 0.04, 12, x, y0 + 0.12, z, band); }
  for (let y = 0.3; y < h - 0.05; y += 0.28) {
    p.cyl(r + 0.05, r + 0.05, 0.012, 12, x, y0 + 0.06 + y, z, 0x5d6878);
    p.add(new THREE.TorusGeometry(r + 0.05, 0.004, 3, 14).rotateX(Math.PI / 2), x, y0 + 0.06 + y + 0.045, z, 0xf2c23a);
  }
  p.box(0.03, h, 0.008, x, y0 + 0.06, z + r + 0.012, 0x5d6878);
  p.box(0.018, 0.018, 0.018, x, y0 + 0.06 + h + r * 0.55, z, 0xff4a3a, 0, true);
}

/** Camion-citerne le long de x, la cabine rouge vers +x */
function tanker(p: Parts, x: number, z: number, y0: number) {
  p.box(0.42, 0.02, 0.1, x, y0 + 0.03, z, 0x3c3c40);
  p.box(0.12, 0.1, 0.13, x + 0.2, y0 + 0.03, z, 0xd84a3e);
  p.box(0.012, 0.05, 0.11, x + 0.262, y0 + 0.08, z, C.glass, 0, true);
  p.add(new THREE.CylinderGeometry(0.065, 0.065, 0.3, 12).rotateZ(Math.PI / 2), x - 0.05, y0 + 0.115, z, 0xeceef0);
  p.add(new THREE.CylinderGeometry(0.067, 0.067, 0.03, 12).rotateZ(Math.PI / 2), x - 0.05, y0 + 0.115, z, 0x3a6ab8);
  for (const wx of [x + 0.2, x - 0.06, x - 0.15]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateX(Math.PI / 2), wx, y0 + 0.03, z + s * 0.065, 0x2a2a2e);
}

/** Cuve de tôle rivetée : virole brune, bandes de joint et rangs de rivets, toit conique, cerceau de fer, échelle */
function rivetTank(p: Parts, x: number, z: number, r: number, h: number, y0: number, body = 0x5a4636) {
  p.cyl(r * 1.06, r * 1.08, 0.03, 16, x, y0, z, 0x8a7a68);
  p.cyl(r, r, h, 16, x, y0 + 0.03, z, body);
  const rows = 3;
  for (let k = 0; k <= rows; k++) {
    const y = y0 + 0.03 + (k * (h - 0.012)) / rows;
    p.cyl(r * 1.012, r * 1.012, 0.012, 16, x, y, z, dark(body, 0.68));
    // rivets : une couronne de petites têtes rondes sur chaque joint
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + k * 0.2; p.box(0.012, 0.012, 0.012, x + Math.cos(a) * r * 1.02, y + 0.012, z + Math.sin(a) * r * 1.02, 0x2a241e, -a); }
  }
  p.cone(r * 1.04, 0.13, 16, x, y0 + 0.03 + h, z, dark(body, 0.8));
  p.cyl(0.02, 0.02, 0.03, 6, x, y0 + 0.03 + h + 0.12, z, 0x2a241e);
  p.box(0.012, h, 0.03, x + r * 0.98, y0 + 0.03, z + 0.02, 0x2a241e);
  for (let k = 0; k < 6; k++) p.box(0.034, 0.008, 0.02, x + r * 1.0, y0 + 0.06 + (k / 5) * (h - 0.06), z + 0.02, 0x4a4a4e);
}

/** Alambic de cuivre : fourneau de brique et sa gueule rougeoyante, chaudière ventrue, chapiteau, col de cygne */
function copperStill(p: Parts, x: number, z: number, y0: number, cop = 0xb8703a) {
  p.box(0.22, 0.1, 0.2, x, y0, z, 0x9a4a38);
  p.box(0.07, 0.05, 0.012, x, y0 + 0.01, z + 0.1, 0xff7a2a, 0, true);
  p.box(0.09, 0.01, 0.02, x, y0, z + 0.105, 0x2a2a2e);
  p.sphere(0.11, x, y0 + 0.19, z, cop, 1, 0.9);
  p.add(new THREE.TorusGeometry(0.11, 0.008, 3, 14).rotateX(Math.PI / 2), x, y0 + 0.19, z, dark(cop, 0.7));
  p.cone(0.06, 0.1, 10, x, y0 + 0.27, z, dark(cop, 1.12));
  p.sphere(0.015, x, y0 + 0.38, z, cop);
  pipeRun(p, [[x, y0 + 0.38, z], [x + 0.06, y0 + 0.44, z - 0.03], [x + 0.14, y0 + 0.4, z - 0.06], [x + 0.14, y0 + 0.16, z - 0.06]], 0.008, cop);
}

/** Baril de bois cerclé de fer, couché le long de z (ou debout) */
function oilBarrel(p: Parts, x: number, y: number, z: number, lying = true, c = 0x8a5a36) {
  const parts = [new THREE.CylinderGeometry(0.03, 0.03, 0.085, 8), new THREE.CylinderGeometry(0.0325, 0.0325, 0.008, 8).translate(0, -0.026, 0), new THREE.CylinderGeometry(0.0325, 0.0325, 0.008, 8).translate(0, 0.026, 0)];
  const cols = [c, 0x2a2a2e, 0x2a2a2e];
  parts.forEach((q, i) => { if (lying) q.rotateX(Math.PI / 2); p.add(q, x, y + 0.03, z, cols[i]); });
}

/** Wagon-citerne : cuve noire rivetée sur son châssis de bois et ses roues de fonte, tampons aux deux bouts, le long de x */
function tankWagon(p: Parts, x: number, z: number, y0: number, body = 0x2e2a26) {
  p.box(0.5, 0.025, 0.12, x, y0 + 0.045, z, 0x6a4a30);
  p.add(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 14).rotateZ(Math.PI / 2), x, y0 + 0.125, z, body);
  for (const k of [-0.12, 0, 0.12]) p.add(new THREE.CylinderGeometry(0.073, 0.073, 0.012, 14).rotateZ(Math.PI / 2), x + k, y0 + 0.125, z, 0x4a4036);
  p.cyl(0.02, 0.02, 0.025, 6, x, y0 + 0.19, z, 0x2a2a2e);
  for (const dx of [-0.17, 0.17]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 10).rotateX(Math.PI / 2), x + dx, y0 + 0.032, z + s * 0.062, 0x1e1e22);
  for (const s of [-1, 1]) { p.box(0.03, 0.02, 0.02, x + s * 0.27, y0 + 0.05, z - 0.03, 0x3c3c40); p.box(0.03, 0.02, 0.02, x + s * 0.27, y0 + 0.05, z + 0.03, 0x3c3c40); }
}

/**
 * Raffinerie de l'âge industriel (3 × 3), façon fin XIXe : parc de cuves de tôle rivetée dans leur cuvette de brique ; la
 * distillerie de brique rouge, sous son toit d'ardoise sombre, ses alambics de cuivre sur leurs fourneaux et deux hautes
 * cheminées de brique qui crachent une fumée noire ; passerelle de bois et de fer sur poutrelles en treillis qui porte les
 * tuyaux de fonte ; derrick de bois d'un puits à côté ; torchère à gaz ; voie ferrée et wagons-citernes, barils, charrette
 * à cheval, bureau de brique, ouvriers à casquette, lampadaires à gaz
 */
function refineryIndustrial(p: Parts) {
  sink(0.012);
  const y0 = 0.012, brick = 0xa04a38, iron = 0x2e2c2a, cast = 0x3a3836, rust = 0x7a4a34, cop = 0xb8703a, roofC = 0x4a5650;
  // sol : terre noircie de suie et de brut, ornières, flaques de brut
  for (const [x, z, r, sx, k] of [[0, 0, 1.3, 1.1, 1], [-0.8, -0.8, 0.6, 1.1, 0.9], [0.9, -0.3, 0.5, 1, 0.94], [0.1, 0.6, 0.55, 1.5, 1.05], [-1.1, 0.5, 0.35, 1, 0.9]] as number[][])
    p.add(new THREE.CylinderGeometry(r, r * 0.96, 0.004, 14).scale(sx, 1, 1), x, y0 + 0.002, z, dark(0x85755c, k));
  for (let k = 0; k < 16; k++) { const x = -1.3 + hash2(k, 3, 711) * 2.6, z = -1.3 + hash2(k, 7, 713) * 2.5; p.box(0.03, 0.01, 0.024, x, y0, z, dark(0x55483a, 0.8 + hash2(k, 9, 717) * 0.3), k); }
  for (const [x, z, r, sx] of [[-0.1, -0.2, 0.09, 1.7], [-1.25, 0.15, 0.07, 1.3], [0.7, 0.2, 0.06, 1.8]]) p.add(new THREE.CircleGeometry(r, 10).rotateX(-Math.PI / 2).scale(sx, 1, 1), x, y0 + 0.007, z, 0x16110d);
  // parc de cuves : cuvette de briques, trois cuves de tôle rivetée
  const bx = -0.78, bz = -0.78, bw = 1.3;
  for (const s of [-1, 1]) { p.box(bw, 0.05, 0.035, bx, y0, bz + (s * bw) / 2, brick); p.box(0.035, 0.05, bw, bx + (s * bw) / 2, y0, bz, brick); }
  p.box(bw - 0.03, 0.005, bw - 0.03, bx, y0, bz, 0x4a3e32);
  rivetTank(p, -1.1, -1.1, 0.27, 0.42, y0);
  rivetTank(p, -0.48, -1.1, 0.24, 0.36, y0, 0x4a3a2e);
  rivetTank(p, -1.1, -0.48, 0.2, 0.3, y0, 0x3e3830);
  // gazomètre : cloche de tôle dans sa cuve, sur ses guides en poutrelles
  p.cyl(0.18, 0.18, 0.1, 14, -0.46, y0, -0.46, 0x4a4036);
  p.cyl(0.165, 0.165, 0.2, 14, -0.46, y0 + 0.1, -0.46, 0x3e3830);
  p.cone(0.17, 0.05, 14, -0.46, y0 + 0.3, -0.46, 0x2e2a26);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.box(0.012, 0.36, 0.012, -0.46 + Math.cos(a) * 0.2, y0, -0.46 + Math.sin(a) * 0.2, iron); }
  p.add(new THREE.TorusGeometry(0.2, 0.006, 3, 14).rotateX(Math.PI / 2), -0.46, y0 + 0.36, -0.46, iron);
  // la distillerie : bâtisse de brique, fenêtres cintrées éclairées, toit d'ardoise gris-vert sombre, lanterneau
  const dx = 0.3, dz = -0.95, dw = 0.95, dd = 0.5, dh = 0.34, df = dz + dd / 2;
  p.box(dw, dh, dd, dx, y0, dz, brick);
  stones(p, dx, df, dw, y0, dh, 0, dark(brick, 0.84), 0.5, 740);
  p.box(dw + 0.02, 0.025, dd + 0.02, dx, y0, dz, 0x6a5a4a);
  for (const x of [dx - 0.3, dx, dx + 0.3]) { p.box(0.09, 0.14, 0.012, x, y0 + 0.14, df + 0.004, 0xffd488, 0, true); archTop(p, x, y0 + 0.28, df + 0.006, 0.045, 0xe2d8c4); p.box(0.01, 0.14, 0.014, x, y0 + 0.14, df + 0.008, iron); }
  roof(p, dx, y0 + dh, dz, { w: dw, d: dd, h: 0.17, color: roofC, wall: brick, len: dw + 0.1, courses: true });
  p.box(0.22, 0.05, 0.1, dx - 0.1, y0 + dh + 0.14, dz, 0x2a2a2e);
  p.cyl(0.02, 0.02, 0.08, 6, dx + 0.2, y0 + dh + 0.14, dz + 0.04, iron); smoke(dx + 0.2, y0 + dh + 0.26, dz + 0.04, 0);
  // deux hautes cheminées de brique, coniques, cerclées de fer, couronne de pierre
  for (const [cx, cz, ch] of [[dx + 0.58, -1.2, 1.55], [dx - 0.52, -1.28, 1.25]] as number[][]) {
    p.box(0.2, 0.12, 0.2, cx, y0, cz, dark(brick, 0.85));
    p.cyl(0.045, 0.085, ch, 12, cx, y0 + 0.12, cz, dark(brick, 0.9));
    for (const y of [0.3, 0.62, 0.96, ch - 0.18]) p.cyl(0.082 - y * 0.024, 0.082 - y * 0.024, 0.016, 12, cx, y0 + y, cz, iron);
    p.cyl(0.058, 0.046, 0.05, 12, cx, y0 + ch + 0.08, cz, 0xd8c8a8);
    smoke(cx, y0 + ch + 0.16, cz, 2);
  }
  // les alambics de cuivre devant, sur leurs fourneaux
  for (const x of [dx - 0.34, dx - 0.02, dx + 0.3]) copperStill(p, x, -0.55, y0, cop);
  // passerelle et rack sur poutrelles en treillis : fers, croix de Saint-André, platelage de planches, garde-corps de fer,
  // tuyaux de fonte à brides qui filent vers les cuves, les alambics et le derrick
  const rz = 0.02, rh = 0.3;
  for (let x = -1.2; x <= 1.31; x += 0.3) {
    for (const d of [-0.1, 0.1]) p.box(0.022, rh, 0.022, x, y0, rz + d, iron);
    p.box(0.022, 0.022, 0.22, x, y0 + rh, rz, iron);
    p.box(0.022, 0.022, 0.22, x, y0 + 0.14, rz, iron);
    if (x < 1.2) {
      pipe(p, [x, y0 + 0.02, rz - 0.1], [x + 0.3, y0 + rh - 0.01, rz - 0.1], 0.006, iron);
      pipe(p, [x + 0.3, y0 + 0.02, rz - 0.1], [x, y0 + rh - 0.01, rz - 0.1], 0.006, iron);
      pipe(p, [x, y0 + 0.02, rz + 0.1], [x + 0.3, y0 + rh - 0.01, rz + 0.1], 0.006, iron);
    }
  }
  for (let x = -1.35; x < 1.4; x += 0.1) p.box(0.09, 0.012, 0.24, x, y0 + rh + 0.022, rz, C.wood);
  for (const d of [-0.115, 0.115]) { p.box(2.8, 0.012, 0.012, 0.05, y0 + rh + 0.12, rz + d, iron); for (let x = -1.3; x <= 1.4; x += 0.28) p.box(0.012, 0.1, 0.012, x, y0 + rh + 0.034, rz + d, iron); }
  [[cast, 0.02], [rust, 0.05], [cast, 0.08]].forEach(([c, d], k) => {
    pipe(p, [-1.34, y0 + rh + 0.05, rz - 0.07 + d], [1.42, y0 + rh + 0.05, rz - 0.07 + d], 0.018, c);
    for (let x = -1.2; x < 1.4; x += 0.35 + k * 0.02) p.cyl(0.024, 0.024, 0.012, 8, x, y0 + rh + 0.044, rz - 0.07 + d, 0x8a7a68);
  });
  pipeRun(p, [[0.14, y0 + rh + 0.05, rz - 0.07], [0.14, y0 + rh + 0.05, -0.38], [0.14, y0 + 0.22, -0.38]], 0.014, cast);
  pipeRun(p, [[-0.48, y0 + 0.05, -0.82], [-0.48, y0 + 0.05, -0.1], [-0.48, y0 + rh + 0.05, rz - 0.07]], 0.016, cast);
  pipeRun(p, [[-0.85, y0 + 0.05, -0.48], [-0.85, y0 + 0.05, -0.1], [-0.85, y0 + rh + 0.05, rz - 0.04]], 0.016, rust);
  for (const x of [-0.85, -0.48]) for (let z = -0.62; z <= -0.15; z += 0.16) p.box(0.09, 0.03, 0.03, x, y0, z, 0x6a4a30);
  // derrick de bois d'un puits de pétrole : pylône à quatre jambes qui s'amincit, traverses et croix, couronne, poulie, câble,
  // cabane de la machine à vapeur et sa cheminée
  const wx = 1.1, wz = -0.42, wh = 1.3, half = (t: number) => 0.16 - 0.125 * t;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pipe(p, [wx + sx * 0.16, y0, wz + sz * 0.16], [wx + sx * 0.035, y0 + wh, wz + sz * 0.035], 0.012, 0x6a4a30);
  for (const t of [0.2, 0.45, 0.7, 0.92]) {
    const h = half(t);
    for (const [a, b, c2, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) pipe(p, [wx + a * h, y0 + wh * t, wz + b * h], [wx + c2 * h, y0 + wh * t, wz + d * h], 0.007, 0x7a5a3c);
    if (t < 0.9) {
      const h2 = half(t + 0.22);
      pipe(p, [wx - h, y0 + wh * t, wz + h], [wx + h2, y0 + wh * (t + 0.22), wz + h2], 0.006, 0x6a4a30);
      pipe(p, [wx + h, y0 + wh * t, wz + h], [wx - h2, y0 + wh * (t + 0.22), wz + h2], 0.006, 0x6a4a30);
    }
  }
  p.box(0.11, 0.05, 0.11, wx - 0.055, y0 + wh, wz - 0.055, 0x4a3a2c);
  p.cyl(0.03, 0.03, 0.02, 8, wx, y0 + wh + 0.05, wz, iron);
  pipe(p, [wx, y0 + wh, wz], [wx, y0 + 0.05, wz], 0.003, 0x1e1e22);
  p.box(0.06, 0.07, 0.06, wx - 0.03, y0, wz - 0.03, 0x3a3a3e);
  p.box(0.26, 0.2, 0.22, wx + 0.38, y0, wz + 0.05, C.wood);
  for (let k = 1; k < 9; k++) p.box(0.004, 0.2, 0.004, wx + 0.38 - 0.13 + k * 0.029, y0, wz + 0.164, C.darkwood);
  roof(p, wx + 0.38, y0 + 0.2, wz + 0.05, { w: 0.26, d: 0.22, h: 0.09, color: roofC, wall: C.wood, len: 0.3 });
  p.cyl(0.016, 0.02, 0.2, 8, wx + 0.46, y0 + 0.2, wz + 0.1, iron); smoke(wx + 0.46, y0 + 0.42, wz + 0.1, 2);
  p.box(0.07, 0.07, 0.012, wx + 0.35, y0 + 0.02, wz + 0.165, 0xffb35a, 0, true);
  pipeRun(p, [[wx, y0 + 0.02, wz + 0.08], [wx - 0.2, y0 + 0.02, wz + 0.4], [0.9, y0 + 0.02, 0.0], [0.6, y0 + 0.02, rz]], 0.012, cast);
  // torchère à gaz : cheminée de tôle haubanée, la flamme jaune danse au sommet
  const fx = -1.2, fz = 0.62, fh = 1.1;
  p.cyl(0.03, 0.04, fh, 8, fx, y0, fz, iron);
  for (const y of [0.3, 0.6, 0.9]) p.cyl(0.036, 0.036, 0.01, 8, fx, y0 + y, fz, rust);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.3; pipe(p, [fx + Math.cos(a) * 0.3, y0, fz + Math.sin(a) * 0.3], [fx, y0 + fh * 0.85, fz], 0.0035, 0x1e1e22); }
  const F = sway([fx, y0 + fh, fz], [1, 0, 0], 0.18, 1.3);
  F.cyl(0.04, 0.03, 0.02, 6, 0, 0, 0, iron);
  F.add(new THREE.IcosahedronGeometry(0.07, 0).scale(1, 0.8, 1), 0, 0.07, 0, 0xff7a2a, 0, true);
  F.cone(0.08, 0.28, 7, 0, 0.02, 0, 0xff8a3a, true);
  F.cone(0.05, 0.38, 6, 0.01, 0.04, 0, 0xffc04a, true);
  smoke(fx, y0 + fh + 0.45, fz, 2);
  // bureau de brique du contremaître : toit d'ardoise grise (rien de bleu), cheminée, porte, enseigne à la goutte
  p.box(0.5, 0.24, 0.32, 0.95, y0, 0.62, brick);
  stones(p, 0.95, 0.78, 0.5, y0, 0.24, 0, dark(brick, 0.84), 0.5, 760);
  windows(p, [0.8, 1.1], y0 + 0.09, 0.783, 0.07, 0.09, 0xe2d8c4);
  p.box(0.08, 0.15, 0.012, 0.95, y0, 0.783, 0x2a2a2e);
  roof(p, 0.95, y0 + 0.24, 0.62, { w: 0.5, d: 0.32, h: 0.12, color: roofC, wall: brick, len: 0.6, courses: true });
  p.cyl(0.018, 0.022, 0.16, 6, 1.12, y0 + 0.3, 0.55, brick); smoke(1.12, y0 + 0.5, 0.55, 0);
  p.box(0.2, 0.07, 0.012, 0.95, y0 + 0.26, 0.785, 0x2c2420); p.sphere(0.02, 0.88, y0 + 0.3, 0.792, 0x0a0806, 0, 1.3);
  // voie ferrée et wagons-citernes noirs ; un tas de charbon
  const tz = 1.2;
  for (let x = -1.4; x <= 1.4; x += 0.1) p.box(0.04, 0.012, 0.2, x, y0, tz, 0x4a3a2c);
  for (const d of [-0.07, 0.07]) p.box(2.9, 0.014, 0.014, 0, y0 + 0.012, tz + d, 0x6a6a70);
  tankWagon(p, -0.7, tz, y0 + 0.012); tankWagon(p, -0.12, tz, y0 + 0.012, 0x3a2e24);
  p.box(0.06, 0.02, 0.02, -0.41, y0 + 0.06, tz, 0x3c3c40);
  p.sphere(0.12, 0.62, y0 - 0.02, 1.0, 0x1c1c1e, 1, 0.6); p.sphere(0.07, 0.72, y0 - 0.01, 0.95, 0x2a2a2c, 1, 0.6);
  // barils de bois empilés (pyramide de 6), charrette à cheval qui en charge
  for (const [x, y] of [[-1.28, 0], [-1.2, 0], [-1.12, 0], [-1.24, 0.055], [-1.16, 0.055], [-1.2, 0.11]]) oilBarrel(p, x, y0 + y, 0.98);
  for (const [x, z] of [[-1.3, 0.78], [-1.24, 0.82], [-1.34, 0.86]]) oilBarrel(p, x, y0, z, false);
  cart(p, -0.45, 0.62); horse(p, -0.2, 0.62, 0, 0x5a3a26);
  for (const k of [0, 1, 2]) oilBarrel(p, -0.5 + k * 0.05, y0 + 0.13, 0.62, false);
  // ouvriers à casquette et gilet sombres, lampadaires à gaz
  for (const [x, z, c, r] of [[-0.6, 0.9, 0x5a4a3a, 0.6], [0.4, -0.22, 0x3a3a3e, 2.2], [0.62, 0.95, 0x6a5a48, Math.PI], [0.2, 0.4, 0x3a4a5a, -1.2]] as number[][]) figure(p, x, z, c, r, false, 0x2a2420);
  for (const [x, z] of [[-0.7, 1.0], [0.3, 1.0], [1.38, 0.1], [-0.05, -0.2]]) lampPost(p, x, z, 0.34);
}

/**
 * Raffinerie moderne (3 × 3, âges 4 et 5) : parc de grands réservoirs blancs dans leur cuvette de rétention et sphère de gaz, au fond à gauche ;
 * colonnes de distillation et leurs passerelles reliées par des tuyaux, four et ses cheminées qui fument, échangeurs, au
 * fond à droite ; rack de tuyaux de couleur qui court d'un bout à l'autre ; haute torchère haubanée et sa flamme qui danse ;
 * salle de contrôle vitrée, poste de chargement où un camion-citerne fait le plein, ouvriers casqués, lampadaires
 */
function refineryModern(p: Parts) {
  sink(0.012);
  const y0 = 0.012, steel = 0x5d6878, red = 0xd84a3e, blue = 0x3a6ab8, white = 0xf4f2ee, gravel = 0xd9cfb6;
  // pas de grande dalle : l'herbe reste, avec des aires de gravier sous les installations (taches aux tons variés), une
  // petite route d'accès devant, jusqu'au poste de chargement
  for (const [x, z, r, sx, k] of [[0.82, -0.85, 0.6, 1.05, 1], [0.86, -0.38, 0.4, 1.25, 1.04], [-0.25, 0.62, 0.42, 1.4, 1.02],
    [0.9, 0.62, 0.38, 1.3, 1.06], [-1.15, 0.6, 0.28, 1, 1.03]] as number[][])
    p.add(new THREE.CylinderGeometry(r, r * 0.97, 0.004, 14).scale(sx, 1, 1), x, y0 + 0.002, z, dark(gravel, k));
  // gravillons épars, un peu plus foncés
  for (let k = 0; k < 16; k++) { const x = -1.3 + hash2(k, 3, 611) * 2.6, z = -1.3 + hash2(k, 7, 613) * 2.5; p.box(0.03, 0.01, 0.024, x, y0, z, dark(gravel, 0.8 + hash2(k, 9, 617) * 0.12), k); }
  p.box(1.9, 0.006, 0.3, -0.5, y0, 1.24, 0x5d6169);
  p.box(1.9, 0.004, 0.34, -0.5, y0 - 0.001, 1.24, 0xb4ae9e);
  for (let x = -1.3; x <= 0.31; x += 0.26) p.box(0.12, 0.003, 0.02, x, y0 + 0.006, 1.24, C.white);
  // flaques de brut luisantes, près du parc et du poste de chargement
  for (const [x, z, r, sx] of [[-0.12, -0.2, 0.09, 1.6], [-1.3, 0.2, 0.07, 1.3], [0.05, 0.92, 0.06, 1.8]]) p.add(new THREE.CircleGeometry(r, 10).rotateX(-Math.PI / 2).scale(sx, 1, 1), x, y0 + 0.007, z, 0x1c1814);
  // parc de stockage : cuvette de rétention (muret de béton, sol de gravier), trois grands réservoirs peints, une sphère de gaz
  const bx = -0.78, bz = -0.78, bw = 1.3;
  for (const s of [-1, 1]) { p.box(bw, 0.05, 0.03, bx, y0, bz + (s * bw) / 2, 0xd8d4cc); p.box(0.03, 0.05, bw, bx + (s * bw) / 2, y0, bz, 0xd8d4cc); }
  p.box(bw - 0.03, 0.005, bw - 0.03, bx, y0, bz, 0xddd5c0);
  oilTank(p, -1.1, -1.1, 0.27, 0.44, y0, white, red, 0xf4f2ee);
  oilTank(p, -0.48, -1.1, 0.27, 0.44, y0, red, white, 0xd8d4cc, 2);
  oilTank(p, -1.1, -0.48, 0.22, 0.34, y0, white, blue, 0xeceae4);
  gasSphere(p, -0.46, -0.46, 0.18, y0);
  // colonnes de distillation blanches à bande de couleur, reliées en haut par des tuyaux
  distillColumn(p, 0.45, -1.0, 0.1, 1.45, y0, red);
  distillColumn(p, 0.85, -1.15, 0.075, 1.05, y0, blue);
  distillColumn(p, 1.2, -0.95, 0.065, 0.8, y0, 0xf2c23a);
  pipeRun(p, [[0.55, y0 + 1.2, -1.0], [0.7, y0 + 1.2, -1.0], [0.79, y0 + 0.95, -1.12]], 0.014, 0xc4cad2);
  pipeRun(p, [[0.92, y0 + 0.7, -1.12], [1.05, y0 + 0.7, -1.12], [1.15, y0 + 0.6, -0.98]], 0.012, 0xf2c23a);
  // four de chauffe : caisson de brique et sa ceinture d'acier, deux cheminées rayées rouge et blanc qui fument ; échangeurs
  // couchés sur leurs berceaux
  p.box(0.4, 0.32, 0.28, 0.75, y0, -0.45, 0xc0583f);
  p.box(0.41, 0.04, 0.29, 0.75, y0 + 0.14, -0.45, steel);
  p.box(0.42, 0.03, 0.3, 0.75, y0 + 0.32, -0.45, 0x3c3c40);
  for (const x of [0.67, 0.83]) p.box(0.06, 0.05, 0.012, x, y0 + 0.04, -0.304, 0xff7a2a, 0, true);
  for (const x of [0.65, 0.85]) {
    for (let k = 0; k < 4; k++) p.cyl(0.033 - k * 0.0013, 0.035 - k * 0.0013, 0.1125, 8, x, y0 + 0.35 + k * 0.1125, -0.45, k % 2 ? white : red);
    p.cyl(0.036, 0.036, 0.02, 8, x, y0 + 0.78, -0.45, 0x3c3c40); smoke(x, y0 + 0.82, -0.45, 2);
  }
  for (const z of [-0.55, -0.38]) {
    for (const x of [1.12, 1.36]) p.box(0.04, 0.06, 0.1, x, y0, z, 0x9d9890);
    p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10).rotateZ(Math.PI / 2), 1.24, y0 + 0.1, z, 0xd8dde2);
  }
  // rack de tuyaux de couleur, d'un bout à l'autre, et ce qui en part vers les réservoirs et les colonnes
  const rz = 0.02, rh = 0.3;
  for (let x = -1.2; x <= 1.31; x += 0.3) {
    for (const dz of [-0.08, 0.08]) p.box(0.025, rh, 0.025, x, y0, rz + dz, steel);
    for (const y of [0.18, rh - 0.02]) p.box(0.025, 0.02, 0.2, x, y0 + y, rz, steel);
  }
  [0xf2c23a, 0x4fa860, 0xd84a3e, 0xc4cad2, 0x3a6ab8].forEach((c, k) => pipe(p, [-1.32, y0 + rh + 0.016, rz - 0.07 + k * 0.035], [1.42, y0 + rh + 0.016, rz - 0.07 + k * 0.035], 0.014, c));
  for (const k of [0, 1]) pipe(p, [-1.32, y0 + 0.216, rz - 0.04 + k * 0.08], [1.42, y0 + 0.216, rz - 0.04 + k * 0.08], 0.016, k ? 0x8a8f96 : 0xc4cad2);
  pipeRun(p, [[0.41, y0 + rh + 0.016, -0.05], [0.41, y0 + rh + 0.016, -0.88], [0.41, y0 + 0.95, -0.88]], 0.014, 0xf2c23a);
  pipeRun(p, [[1.2, y0 + rh + 0.016, 0.02], [1.2, y0 + 0.45, -0.2], [1.2, y0 + 0.45, -0.86]], 0.012, 0x4fa860);
  pipeRun(p, [[-0.48, y0 + 0.05, -0.82], [-0.48, y0 + 0.05, -0.1], [-0.48, y0 + 0.216, -0.06]], 0.016, 0xc4cad2);
  pipeRun(p, [[-0.85, y0 + 0.05, -0.48], [-0.85, y0 + 0.05, -0.1], [-0.85, y0 + 0.216, -0.06]], 0.016, 0x8a8f96);
  // torchère : haut fût cerclé de rouge sur son trépied de poutrelles ; la flamme danse au sommet et fume
  const fx = -1.18, fz = 0.62, fh = 1.9;
  // (le fût rayé rouge et blanc, comme une cheminée qu'on voit de loin)
  for (let k = 0; k < 6; k++) p.cyl(0.04 - ((k + 1) * 0.01) / 6, 0.04 - (k * 0.01) / 6, fh / 6, 8, fx, y0 + (k * fh) / 6, fz, k % 2 ? white : red);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.3;
    pipe(p, [fx + Math.cos(a) * 0.24, y0, fz + Math.sin(a) * 0.24], [fx + Math.cos(a) * 0.035, y0 + 1.15, fz + Math.sin(a) * 0.035], 0.008, steel);
  }
  for (const y of [0.4, 0.8]) p.add(new THREE.TorusGeometry(0.24 - (0.205 * y) / 1.15, 0.005, 3, 6).rotateX(Math.PI / 2), fx, y0 + y, fz, steel);
  p.cyl(0.05, 0.035, 0.06, 8, fx, y0 + fh, fz, 0x3c3c40);
  p.box(0.02, 0.02, 0.02, fx + 0.04, y0 + 1.0, fz, 0xff4a3a, 0, true);
  const F = sway([fx, y0 + fh + 0.06, fz], [1, 0, 0], 0.18, 1.3);
  F.cyl(0.032, 0.032, 0.012, 6, 0, -0.006, 0, 0x3c3c40);
  F.add(new THREE.IcosahedronGeometry(0.1, 0).scale(1, 0.8, 1), 0, 0.07, 0, 0xff7a2a, 0, true);
  F.cone(0.11, 0.36, 7, 0, 0.02, 0, 0xff8a3a, true);
  F.cone(0.08, 0.5, 6, 0.02, 0.04, -0.01, 0xffa040, true);
  F.cone(0.055, 0.34, 6, -0.01, 0.06, 0.01, 0xffe27a, true);
  for (const [a, h] of [[0.5, 0.24], [2.6, 0.2], [4.4, 0.27]]) F.add(new THREE.ConeGeometry(0.04, h, 5).translate(0, h / 2, 0), Math.cos(a) * 0.06, 0.08, Math.sin(a) * 0.06, 0xff9a3a, 0, true, -Math.cos(a) * 0.5, Math.sin(a) * 0.5);
  smoke(fx, y0 + fh + 0.6, fz, 2);
  // salle de contrôle : bandeau vitré, toit bleu, porte, antenne, enseigne à la goutte de pétrole
  p.box(0.62, 0.26, 0.34, 0.9, y0, 0.6, 0xeceef0);
  p.box(0.58, 0.08, 0.012, 0.92, y0 + 0.13, 0.774, C.glass, 0, true);
  p.box(0.64, 0.03, 0.36, 0.9, y0 + 0.26, 0.6, 0x4a4e54);
  p.box(0.08, 0.12, 0.012, 0.68, y0, 0.774, 0x2a2a2e);
  p.cyl(0.006, 0.006, 0.22, 4, 1.12, y0 + 0.29, 0.52, 0x9aa3ad);
  p.box(0.26, 0.1, 0.016, 0.95, y0 + 0.29, 0.66, C.white);
  p.sphere(0.028, 0.86, y0 + 0.34, 0.672, 0x1c1814, 0, 1.3);
  p.box(0.12, 0.02, 0.004, 0.99, y0 + 0.33, 0.67, 0x3a6ab8);
  // poste de chargement : auvent jaune sur ses poteaux, bras de chargement, le camion-citerne qui fait le plein
  const lx = -0.25, lz = 0.62;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.025, 0.3, 0.025, lx + sx * 0.3, y0, lz + sz * 0.2, steel);
  p.box(0.7, 0.025, 0.48, lx, y0 + 0.3, lz, 0xf2c23a);
  for (const sx of [-0.15, 0.15]) p.box(0.1, 0.01, 0.03, lx + sx, y0 + 0.29, lz, 0xfff4d8, 0, true);
  pipeRun(p, [[lx + 0.05, y0 + 0.216, 0.1], [lx + 0.05, y0 + 0.26, 0.5], [lx + 0.05, y0 + 0.2, 0.6]], 0.012, 0x6a6e74);
  tanker(p, lx, lz, y0);
  // au sol : une cuve couchée jaune sur ses berceaux, des fûts bleus, rouges et jaunes, une palette de caisses ; la conduite
  // posée sur traverses qui longe le parc de stockage
  p.add(new THREE.CylinderGeometry(0.08, 0.08, 0.38, 12).rotateZ(Math.PI / 2), 0.3, y0 + 0.11, 1.0, 0xf2c23a);
  for (const s of [-1, 1]) { p.add(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI).rotateY(s * Math.PI / 2), 0.3 + s * 0.19, y0 + 0.11, 1.0, 0xf2c23a); p.box(0.04, 0.06, 0.16, 0.3 + s * 0.12, y0, 1.0, 0x8a8f96); }
  p.box(0.39, 0.012, 0.012, 0.3, y0 + 0.185, 1.0, 0x3c3c40);
  for (const [x, z, c] of [[-1.32, 0.26, blue], [-1.24, 0.23, blue], [-1.28, 0.32, red], [-1.38, 0.34, 0xf2c23a], [0.62, 1.12, red], [0.7, 1.08, blue], [0.66, 1.2, blue]] as number[][]) {
    p.cyl(0.03, 0.03, 0.08, 8, x, y0, z, c);
    p.cyl(0.031, 0.031, 0.007, 8, x, y0 + 0.074, z, dark(c, 0.7));
  }
  p.box(0.16, 0.02, 0.13, 1.25, y0, 0.12, C.wood);
  for (const [x, z, h] of [[1.21, 0.09, 0.07], [1.29, 0.09, 0.06], [1.24, 0.16, 0.07]]) p.box(0.07, h, 0.06, x, y0 + 0.02, z, 0xc8955a);
  for (const x of [-0.85, -0.48]) for (let z = -0.62; z <= -0.15; z += 0.16) p.box(0.09, 0.03, 0.03, x, y0, z, 0x8a6a4a);
  // ouvriers en combinaison et casque, lampadaires
  for (const [x, z, c, r] of [[-0.62, 0.98, 0xf28a3c, 0.6], [0.2, -0.22, 0xf28a3c, 2.2], [0.42, 0.95, 0x3a5a8a, Math.PI], [-0.05, 0.4, 0xf28a3c, -1.2]] as number[][]) figure(p, x, z, c, r, false, 0xf2c23a);
  for (const [x, z] of [[-0.7, 1.0], [0.3, 1.0], [1.38, -0.12], [-0.05, -0.2]]) lampPost(p, x, z, 0.34);
}

/**
 * Pile de briques cuites, posées en croisé : chaque rang tourne d'un quart de tour sur le précédent, sur sa palette de bois ;
 * `rows` rangs de huit briques (l'empreinte fait deux briques de long)
 */
function brickPile(p: Parts, x: number, z: number, rows: number, color: number, ry = 0, seed = 0) {
  const L = 0.056, W = 0.027, H = 0.024, c = Math.cos(ry), s = Math.sin(ry);
  p.box(L * 2 + 0.03, 0.016, L * 2 + 0.02, x, 0.012, z, C.wood, ry);
  for (const o of [-0.045, 0, 0.045]) p.box(L * 2 + 0.032, 0.006, 0.014, x + o * s, 0.01, z + o * c, dark(C.wood, 0.8), ry);
  for (let r = 0; r < rows; r++) {
    const turn = r % 2 === 1;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
      // rang pair : briques couchées dans le sens de x (deux de long, quatre de large) ; rang impair : dans celui de z
      const u = (i - 0.5) * L, w = (j - 1.5) * W, lx = turn ? w : u, lz = turn ? u : w;
      p.box(turn ? W - 0.003 : L - 0.003, H - 0.003, turn ? L - 0.003 : W - 0.003, x + lx * c + lz * s, 0.028 + r * H, z - lx * s + lz * c, dark(color, 0.9 + hash2(r * 8 + i * 4 + j, seed, 481) * 0.18), ry);
    }
  }
}

/**
 * Briqueterie (2 × 2) : le four à briques (maçonnerie rouge, trois gueules de feu qui rougeoient la nuit, frettes de fer) et sa
 * très haute cheminée cerclée qui fume ; le séchoir à claire-voie (poteaux, lattes, claies garnies de briques crues roses) ;
 * le hangar de moulage aux fenêtres éclairées ; le tas d'argile et sa flaque, la pelle plantée ; piles de briques cuites,
 * charrette chargée, ouvriers ; à l'époque moderne : four-tunnel sous tôle, cheminée d'acier rayée, toits plats
 */
function brickworks(p: Parts, age: number) {
  sink(0.012);
  const modern = age >= 4, y0 = 0.012, red = 0xa85e50, fired = 0xb4553f, raw = 0xdba67f, iron = 0x3c3c40;
  // sol : terre battue, ornières, flaques d'argile
  for (const [x, z, r, k] of [[0, 0, 0.62, 1], [-0.5, 0.45, 0.4, 0.94], [0.55, 0.5, 0.36, 1.08], [0.45, -0.5, 0.42, 0.9], [-0.5, -0.5, 0.4, 1.04], [0.0, 0.85, 0.3, 0.96]] as number[][])
    p.cyl(r, r * 0.94, 0.004, 12, x, y0, z, dark(0xc4a67e, k));
  p.box(1.8, 0.004, 0.2, 0, y0 + 0.002, -0.02, dark(0xc4a67e, 0.82));
  p.box(0.2, 0.004, 0.9, -0.1, y0 + 0.002, 0.45, dark(0xc4a67e, 0.82));
  // le four : massif de brique (ou tôle et béton), ses frettes de fer, ses trois gueules, les bouches de tirage sur la voûte
  const kx = 0.45, kz = -0.52, kw = 0.8, kd = 0.6, kh = 0.46, kf = kz + kd / 2;
  p.box(kw, kh, kd, kx, y0, kz, modern ? 0xdfe3e8 : red);
  if (modern) {
    p.box(kw + 0.01, 0.05, kd + 0.01, kx, y0 + 0.2, kz, 0x3a6ab8);
    for (let k = 1; k < 6; k++) p.box(0.006, kh, 0.006, kx - kw / 2 + (k * kw) / 6, y0, kf + 0.004, 0xb4bac2);
  } else stones(p, kx, kf, kw, y0, kh, 0, dark(red, 0.84), 0.5, 410);
  p.box(kw + 0.04, 0.03, kd + 0.04, kx, y0 + kh, kz, modern ? 0x8a9098 : 0x7a6a62);
  for (const dx of [-0.34, 0.34]) p.box(0.022, kh + 0.03, kd + 0.03, kx + dx, y0, kz, iron);
  for (const dx of [-0.17, 0, 0.17]) {
    const x = kx + dx;
    p.box(0.1, 0.12, 0.014, x, y0 + 0.008, kf + 0.004, 0x241a16);
    archTop(p, x, y0 + 0.128, kf + 0.004, 0.05, 0x241a16);
    p.box(0.07, 0.06, 0.012, x, y0 + 0.012, kf + 0.012, 0xff7a2a, 0, true);
    archTop(p, x, y0 + 0.072, kf + 0.012, 0.035, 0xffa040, true);
    p.box(0.12, 0.014, 0.03, x, y0 + 0.004, kf + 0.026, iron);
  }
  for (const [x, z] of [[-0.24, -0.1], [0.0, 0.08], [0.24, -0.1], [-0.12, 0.12], [0.12, -0.28], [-0.24, -0.28]]) {
    p.cyl(0.026, 0.03, 0.026, 6, kx + x * 1.2, y0 + kh + 0.03, kz + z * 0.9, iron);
    p.box(0.03, 0.006, 0.03, kx + x * 1.2, y0 + kh + 0.056, kz + z * 0.9, 0xff7a2a, 0, true);
  }
  // la cheminée : plinthe, fût conique cerclé de fer, rangs clairs près du sommet, couronne ; le carneau qui la relie au four
  const cx = kx, cz = -0.9, ch = 1.42;
  p.box(0.22, 0.1, 0.22, cx, y0, cz, modern ? 0xb4bac2 : dark(red, 0.9));
  p.cyl(0.05, 0.085, ch, 12, cx, y0 + 0.1, cz, modern ? 0xf4f6f8 : red);
  for (const y of [0.3, 0.62, 0.94, 1.2]) p.cyl(0.082 - y * 0.026, 0.082 - y * 0.026, 0.016, 12, cx, y0 + y, cz, modern ? 0xd84a3e : iron);
  if (modern) for (const y of [1.28, 1.36]) p.cyl(0.052, 0.052, 0.05, 12, cx, y0 + y - 0.02, cz, 0xd84a3e);
  else for (const y of [1.28, 1.34]) p.cyl(0.056, 0.056, 0.028, 12, cx, y0 + y, cz, 0xd8c0a0);
  p.cyl(0.062, 0.05, 0.05, 12, cx, y0 + ch + 0.08, cz, iron);
  p.box(0.12, 0.1, 0.16, cx, y0 + kh + 0.03, kz - kd / 2 + 0.02, dark(red, 0.8));
  smoke(cx, y0 + ch + 0.16, cz, 2);
  // le séchoir à claire-voie : poteaux, lattes sur les côtés et au fond, toit sur chevrons, trois claies de briques crues
  const sx = -0.5, sz = -0.5, sw = 0.8, sd = 0.56, sh = 0.36;
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 1]) p.box(0.03, sh, 0.03, sx + dx * (sw / 2 - 0.015), y0, sz + dz * (sd / 2 - 0.015), C.wood);
  for (let k = 0; k < 15; k++) { const x = sx - sw / 2 + 0.05 + k * 0.05; p.box(0.014, sh - 0.02, 0.01, x, y0 + 0.01, sz - sd / 2 + 0.01, dark(C.wood, 0.86)); }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) p.box(0.01, sh - 0.02, 0.014, sx + s * (sw / 2 - 0.015), y0 + 0.01, sz - sd / 2 + 0.05 + k * 0.055, dark(C.wood, 0.86));
  for (const y of [0.05, 0.15, 0.25]) {
    p.box(sw - 0.04, 0.01, sd - 0.06, sx, y0 + y, sz, C.darkwood);
    // des briques crues posées de chant, en deux rangées, avec des vides où l'on a déjà enfourné
    for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) {
      if (hash2(i + r * 12, Math.round(y * 100), 483) < 0.12) continue;
      p.box(0.046, 0.044, 0.026, sx - sw / 2 + 0.075 + i * 0.056, y0 + y + 0.01, sz - 0.1 + r * 0.17, dark(raw, 0.92 + hash2(i, r + y * 10, 484) * 0.16));
    }
  }
  if (modern) p.box(sw + 0.1, 0.03, sd + 0.1, sx, y0 + sh, sz, 0x5a5d62);
  else roof(p, sx, y0 + sh, sz, { w: sw, d: sd, h: 0.14, color: C.brown, wall: C.wood, len: sw + 0.12, rows: true });
  // le hangar de moulage : planches, porte, fenêtres éclairées, toit d'ardoise (plat et métallique de nos jours), tuyau de poêle
  const hx = -0.55, hz = 0.46, hw = 0.72, hd = 0.46, hh = 0.28, hf = hz + hd / 2;
  p.box(hw, hh, hd, hx, y0, hz, modern ? 0xe8eaee : 0xc9a878);
  if (!modern) for (let k = 1; k < 14; k++) p.box(0.006, hh, 0.006, hx - hw / 2 + (k * hw) / 14, y0, hf + 0.003, dark(0xc9a878, 0.82));
  windows(p, [hx - 0.24, hx + 0.24], y0 + 0.1, hf + 0.006, 0.09, 0.1, modern ? 0xb4bac2 : 0xece4d4);
  p.box(0.11, 0.18, 0.014, hx, y0, hf + 0.004, 0x4a3a30);
  p.box(0.16, 0.03, 0.02, hx, y0 + 0.2, hf + 0.012, 0x2c3e4a);
  for (let k = 0; k < 3; k++) p.box(0.034, 0.02, 0.004, hx - 0.05 + k * 0.05, y0 + 0.205, hf + 0.024, C.gold);
  if (modern) p.box(hw + 0.04, 0.035, hd + 0.04, hx, y0 + hh, hz, 0x5a5d62);
  else roof(p, hx, y0 + hh, hz, { w: hw, d: hd, h: 0.14, color: 0x4a5650, wall: 0xc9a878, len: hw + 0.1, courses: true });
  p.cyl(0.014, 0.014, 0.13, 6, hx + 0.22, y0 + hh + 0.05, hz - 0.1, iron);
  smoke(hx + 0.22, y0 + hh + 0.2, hz - 0.1, 0);
  // devant le hangar : table de moulage, briques crues qui sèchent au sol, seau d'eau
  p.box(0.3, 0.012, 0.12, hx + 0.02, y0 + 0.09, hz + 0.37, C.wood);
  for (const dx of [-0.13, 0.13]) p.box(0.02, 0.09, 0.1, hx + 0.02 + dx, y0, hz + 0.37, C.darkwood);
  for (let i = 0; i < 3; i++) p.box(0.046, 0.026, 0.026, hx - 0.05 + i * 0.06, y0 + 0.102, hz + 0.37, raw);
  p.box(0.07, 0.016, 0.052, hx + 0.12, y0 + 0.102, hz + 0.37, C.darkwood);
  for (let i = 0; i < 8; i++) p.box(0.05, 0.024, 0.026, hx - 0.3 + (i % 4) * 0.062, y0, hz + 0.58 + Math.floor(i / 4) * 0.04, dark(raw, 0.94 + hash2(i, 3, 485) * 0.12));
  p.cyl(0.02, 0.016, 0.034, 8, hx + 0.34, y0, hz + 0.34, C.wood); waterPool(p, hx + 0.34, y0 + 0.032 + 0.004, hz + 0.34, 0.016, 8, false);
  // le tas d'argile : buttes jaune-orangé, sa flaque, la pelle plantée, la brouette
  p.sphere(0.24, 0.62, y0 - 0.06, 0.46, 0xb8704a, 1, 0.55);
  p.sphere(0.14, 0.76, y0 - 0.03, 0.36, 0x9a5a3c, 1, 0.6);
  p.sphere(0.12, 0.5, y0 - 0.03, 0.58, 0xc98458, 1, 0.5);
  p.cyl(0.13, 0.12, 0.006, 10, 0.34, y0, 0.66, 0x8a5238); p.cyl(0.1, 0.09, 0.004, 10, 0.34, y0 + 0.004, 0.66, 0x7a9aa8);
  p.box(0.012, 0.22, 0.012, 0.7, y0 + 0.05, 0.56, C.darkwood, 0, false, 0.35);
  p.box(0.045, 0.06, 0.008, 0.66, y0 + 0.04, 0.56, C.metal, 0, false, 0.35);
  p.box(0.12, 0.04, 0.08, 0.88, y0 + 0.05, 0.7, 0x5d6878, 0.3);
  p.box(0.1, 0.03, 0.06, 0.88, y0 + 0.09, 0.7, 0xb8704a, 0.3);
  p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8).rotateX(Math.PI / 2), 0.96, y0 + 0.03, 0.66, 0x2a2a2e, 0.3);
  // piles de briques cuites, en croisé
  brickPile(p, -0.08, 0.2, 6, fired, 0.1, 1);
  brickPile(p, 0.1, 0.22, 4, fired, -0.08, 2);
  brickPile(p, 0.3, 0.2, 5, dark(fired, 0.94), 0.06, 3);
  brickPile(p, 0.8, 0.12, 3, fired, 0.5, 4);
  // la charrette chargée de briques et ses brancards ; un ouvrier la tire
  const ax = 0.0, az = 0.82;
  p.box(0.3, 0.02, 0.17, ax, y0 + 0.06, az, C.wood);
  for (const s of [-1, 1]) { p.box(0.3, 0.05, 0.012, ax, y0 + 0.08, az + s * 0.085, C.wood); p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 10).rotateX(Math.PI / 2), ax - 0.02, y0 + 0.06, az + s * 0.1, C.darkwood); p.box(0.2, 0.012, 0.012, ax + 0.24, y0 + 0.06, az + s * 0.045, C.wood); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) p.box(0.05, 0.024, 0.026, ax - 0.1 + i * 0.052, y0 + 0.08 + r * 0.026, az - 0.03 + j * 0.06, dark(fired, 0.92 + hash2(i + r * 5, j, 486) * 0.16));
  figure(p, ax + 0.4, az - 0.01, 0x8a5a3a, -1.57);
  // ouvriers : l'enfourneur devant les gueules, un briquetier à la table, le contremaître au tas d'argile
  figure(p, kx - 0.1, kf + 0.14, 0x3a5a8a, 0.2, false, 0x2a2420);
  figure(p, hx + 0.1, hz + 0.5, 0x8a3a3a, 3.1, false, 0x4a3426);
  figure(p, 0.46, 0.44, 0x5a6a4a, 2.4, false, 0x2a2420);
  // lampadaires aux deux coins de la cour
  lampPost(p, -0.92, 0.92, 0.34);
  lampPost(p, 0.9, -0.12, 0.34);
}


/**
 * Emplacements du zoo (3 × 3, repère du modèle, avant = +z) : où se tient chaque bête (voir ZooView) ; x, z, cap, taille de
 * la bête et les autres places où elle va se poster. Les bêtes sont des acteurs animés, posés sur ces enclos
 */
export interface ZooResident { kind: 'elephant' | 'giraffe' | 'bear' | 'croc' | 'turtle' | 'lizard'; coat: number; size: number; y: number; spots: [number, number][]; face: number }
export const ZOO_FLOOR = 0.014;
export const ZOO_RESIDENTS: ZooResident[] = [
  // l'enclos de l'éléphant (fond à gauche), sa mère et son petit
  { kind: 'elephant', coat: 0, size: 0.8, y: ZOO_FLOOR, spots: [[-0.98, -1.0], [-0.86, -0.86], [-1.08, -0.9]], face: 0.5 },
  { kind: 'elephant', coat: 2, size: 0.5, y: ZOO_FLOOR, spots: [[-0.72, -1.14], [-0.8, -1.0], [-0.66, -0.98]], face: -0.4 },
  // le bassin des crocodiles (fond au milieu) : deux sur la berge de sable
  { kind: 'croc', coat: 0, size: 0.55, y: ZOO_FLOOR, spots: [[-0.22, -0.9], [-0.3, -0.96]], face: 1.2 },
  { kind: 'croc', coat: 1, size: 0.5, y: ZOO_FLOOR, spots: [[0.24, -0.9], [0.18, -0.96]], face: -1.9 },
  // la savane des girafes (fond à droite)
  { kind: 'giraffe', coat: 0, size: 0.75, y: ZOO_FLOOR, spots: [[0.95, -1.02], [0.82, -0.9], [1.08, -0.94]], face: 2.4 },
  { kind: 'giraffe', coat: 1, size: 0.55, y: ZOO_FLOOR, spots: [[0.75, -1.2], [0.7, -1.06]], face: 0.6 },
  // les ours (milieu à gauche)
  { kind: 'bear', coat: 0, size: 0.8, y: ZOO_FLOOR, spots: [[-0.84, -0.04], [-0.72, -0.18], [-0.94, 0.1]], face: -0.6 },
  { kind: 'bear', coat: 1, size: 0.55, y: ZOO_FLOOR, spots: [[-1.02, -0.22], [-0.9, -0.3]], face: 0.9 },
  // la mare aux tortues et les rochers aux lézards (milieu à droite)
  { kind: 'turtle', coat: 0, size: 0.9, y: ZOO_FLOOR, spots: [[0.7, -0.02], [0.62, 0.08]], face: 0.5 },
  { kind: 'turtle', coat: 1, size: 0.7, y: ZOO_FLOOR, spots: [[0.92, 0.1], [0.84, 0.16]], face: -1.0 },
  { kind: 'lizard', coat: 0, size: 0.8, y: ZOO_FLOOR + 0.03, spots: [[1.2, 0.1]], face: 2.0 },
  { kind: 'lizard', coat: 1, size: 0.8, y: ZOO_FLOOR + 0.03, spots: [[1.34, 0.0]], face: -2.2 },
];

/**
 * Zoo (3 × 3) : cinq enclos clôturés autour des allées — au fond l'éléphant et son petit dans leur parc de sable (mare,
 * rochers, abreuvoir, tronc à gratter), le bassin des crocodiles et sa berge, la savane des girafes aux acacias plats et sa
 * plate-forme où l'on tend une branche aux girafes ; au milieu, la fosse aux ours (grotte de rochers, mare, pin) et le jardin
 * des reptiles (mare aux tortues, pierres chaudes, maison vitrée aux terrariums) ; devant, l'entrée (portique, guichets,
 * tourniquets), la fontaine de la place, le kiosque aux glaces et ses tables sous parasol, le local des soigneurs, sa
 * voiturette et le foin, des visiteurs partout et le soigneur et son seau. Les bêtes elles-mêmes sont des acteurs animés
 * (ZooView, `ZOO_RESIDENTS`) ; à l'époque futuriste, des néons, des arbres lumineux et un toit solaire
 */
function zooBig(p: Parts, age: number) {
  sink(0.012);
  const y0 = 0.012, F = 0.016, future = age >= 5;
  const steel = 0x56636f, sand = 0xdcc89a, savanna = 0xd2c07e, path = 0xe9dfc2, rockA = 0x9a968e, rockB = 0xbab6ac, hedge = 0x5e9a58;
  const bodies = [0xd84a3e, 0x3a6ab8, 0xf2c23a, 0x4fa860, 0xb45ad8, 0xf28a3c, 0x3aa8d8];
  sink(0.012);
  const floor = (x0: number, z0: number, x1: number, z1: number, c: number) => p.box(x1 - x0, 0.004, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, c);
  /** Clôture entre deux points : piquets et lisses (`rails`), ou barreaux serrés (`bars`) sous une lisse haute */
  const rail = (x0: number, z0: number, x1: number, z1: number, h = 0.12, col = steel, rails = 2, bars = false) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / (bars ? 0.05 : 0.14))), ry = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (bars) p.box(0.008, h, 0.008, x0 + (x1 - x0) * t, F, z0 + (z1 - z0) * t, col);
      else p.box(0.016, h, 0.016, x0 + (x1 - x0) * t, F, z0 + (z1 - z0) * t, col);
    }
    for (let k = 1; k <= rails; k++) p.box(len, 0.011, 0.009, (x0 + x1) / 2, F + (h * k) / rails - 0.011, (z0 + z1) / 2, col, ry);
  };
  /** Enclos rectangulaire clôturé, avec une porte de `gate` de large au milieu de `gx` sur le côté avant (z1) */
  const pen = (x0: number, z0: number, x1: number, z1: number, gx: number, col: number, bars = false, h = 0.12) => {
    rail(x0, z0, x1, z0, h, col, 2, bars); rail(x0, z0, x0, z1, h, col, 2, bars); rail(x1, z0, x1, z1, h, col, 2, bars);
    rail(x0, z1, gx - 0.07, z1, h, col, 2, bars); rail(gx + 0.07, z1, x1, z1, h, col, 2, bars);
    // la porte : deux battants, le cadenas
    p.box(0.014, h + 0.03, 0.014, gx - 0.07, F, z1, col); p.box(0.014, h + 0.03, 0.014, gx + 0.07, F, z1, col);
    p.box(0.14, 0.01, 0.01, gx, F + h + 0.018, z1, col); p.box(0.012, 0.014, 0.012, gx + 0.03, F + 0.05, z1 + 0.01, 0xe8c66a);
  };
  /** Rocher : blocs écrasés et un peu tournés */
  const rock = (x: number, z: number, s: number, c = rockA, y = F) => {
    p.add(new THREE.IcosahedronGeometry(s, 0).scale(1, 0.65, 0.85), x, y + s * 0.45, z, c, x * 7);
    p.add(new THREE.IcosahedronGeometry(s * 0.55, 0).scale(1, 0.7, 0.9), x + s * 0.8, y + s * 0.25, z + s * 0.3, dark(c, 1.1), z * 5);
  };
  /** Acacia de savane : tronc penché, couronne plate en deux étages */
  const acacia = (x: number, z: number, h: number) => {
    p.add(new THREE.CylinderGeometry(0.012, 0.022, h, 5).translate(0, h / 2, 0), x, F, z, 0x7a5a3a, 0, false, 0.12);
    p.add(new THREE.CylinderGeometry(0.17, 0.12, 0.035, 8).translate(0, 0, 0), x - h * 0.12, F + h, z, 0x6a9a48);
    p.add(new THREE.CylinderGeometry(0.11, 0.1, 0.03, 8), x - h * 0.12 + 0.03, F + h + 0.03, z - 0.02, 0x7aae52);
  };
  /** Pin : trois étages de cônes sur un tronc */
  const pine = (x: number, z: number, s: number) => {
    p.cyl(0.012 * s, 0.018 * s, 0.1 * s, 5, x, F, z, 0x6a4a34);
    for (let k = 0; k < 3; k++) p.cone((0.1 - k * 0.025) * s, 0.12 * s, 7, x, F + (0.07 + k * 0.07) * s, z, k % 2 ? 0x3f7a48 : 0x34683c);
  };
  /** Bassin rond bordé de pierre, eau au-dessus du bord */
  const pond = (x: number, z: number, r: number) => {
    p.cyl(r + 0.03, r + 0.035, 0.04, 14, x, F, z, rockB);
    waterPool(p, x, F + 0.04 + 0.006, z, r, 14);
  };
  /** Caisse de foin et de fruits, abreuvoir... */
  const hay = (x: number, z: number, ry = 0) => { p.box(0.1, 0.05, 0.06, x, F, z, 0xd8b84a, ry); p.box(0.1, 0.012, 0.062, x, F + 0.05, z, 0xe4c85a, ry); };
  const trough = (x: number, z: number, ry = 0) => { p.box(0.16, 0.035, 0.05, x, F, z, 0x7a6355, ry); p.box(0.14, 0.006, 0.036, x, F + 0.035, z, 0x4a8ab8, ry); };

  // ---- les allées : l'avenue de l'entrée à la place, la grande traverse et celle de derrière, la place de la fontaine
  floor(-0.16, 0.5, 0.16, 1.46, path);
  floor(-1.44, 0.24, 1.44, 0.5, path);
  floor(-1.44, -0.7, 1.44, -0.52, path);
  floor(-0.16, -0.52, 0.16, 0.24, path);
  for (let k = 0; k < 8; k++) p.box(0.2, 0.002, 0.012, -0.16 + (k % 2) * 0.12, F, 0.56 + k * 0.11, dark(path, 0.94), 0);
  // l'entrée : dalles rayées, bordures
  for (const sx of [-1, 1]) { p.box(0.014, 0.012, 0.96, sx * 0.17, y0, 0.98, 0xbfb59a); p.box(0.014, 0.012, 0.18, sx * 0.9, y0, 0.37, 0xbfb59a, Math.PI / 2); }

  // ---- le parc de l'éléphant (fond à gauche)
  floor(-1.44, -1.44, -0.52, -0.7, sand);
  pen(-1.44, -1.44, -0.52, -0.7, -0.78, steel, true, 0.13);
  pond(-1.2, -1.22, 0.16);
  p.cyl(0.2, 0.19, 0.004, 9, -0.9, F, -0.9, dark(sand, 0.82));
  rock(-1.34, -0.86, 0.07); rock(-1.3, -1.4, 0.06, rockB); rock(-0.6, -1.36, 0.07);
  p.cyl(0.018, 0.02, 0.2, 6, -0.58, F, -0.86, 0x6a4a34); p.cyl(0.018, 0.02, 0.2, 6, -0.54, F, -0.92, 0x6a4a34);
  p.add(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 5).rotateZ(Math.PI / 2), -0.56, F + 0.2, -0.89, 0x6a4a34, 0.3);
  acacia(-1.36, -1.08, 0.3);
  hay(-0.62, -0.78, 0.2); trough(-1.0, -0.76, 0);
  // un gros ballon de jeu et une pile de rondins
  p.sphere(0.035, -0.74, F + 0.03, -0.8, 0xd84a3e, 1);
  for (let k = 0; k < 3; k++) p.add(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 5).rotateZ(Math.PI / 2), -1.38 + k * 0.03, F + 0.014 + (k === 2 ? 0.024 : 0), -0.74 - (k === 2 ? 0.015 : k * 0.03), 0x7a5a3a);

  // ---- le bassin des crocodiles (fond au milieu) : grand bassin, berge de sable, vitre basse, rondins
  floor(-0.44, -1.44, 0.44, -0.7, sand);
  pen(-0.44, -1.44, 0.44, -0.7, 0, 0x6a7a86, false, 0.1);
  p.box(0.88, 0.05, 0.012, 0, F, -0.7, rockA); p.box(0.012, 0.05, 0.74, -0.44, F, -1.07, rockA); p.box(0.012, 0.05, 0.74, 0.44, F, -1.07, rockA);
  p.cyl(0.26, 0.285, 0.04, 16, 0, F, -1.2, rockB);
  waterPool(p, 0, F + 0.04 + 0.006, -1.2, 0.25, 16);
  rock(-0.34, -1.3, 0.06, rockB); rock(0.34, -1.0, 0.05);
  p.add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 5).rotateZ(Math.PI / 2), 0.1, F + 0.014, -0.98, 0x6a4a34, 0.5);
  for (const [x, z] of [[-0.32, -0.98], [0.3, -1.38]]) for (let k = 0; k < 3; k++) p.cone(0.012, 0.1, 4, x + k * 0.03, F, z, 0x5f8040);
  // le panneau d'information : un crocodile peint
  p.box(0.012, 0.1, 0.012, 0.36, F, -0.66, 0x7a6355); p.box(0.09, 0.06, 0.008, 0.36, F + 0.09, -0.66, 0xf4f2ee); p.box(0.06, 0.012, 0.01, 0.36, F + 0.11, -0.659, 0x5f8040); p.box(0.02, 0.012, 0.01, 0.395, F + 0.122, -0.659, 0x5f8040);

  // ---- la savane des girafes (fond à droite) : acacias plats, sol sec, abreuvoir haut, plate-forme des visiteurs
  floor(0.52, -1.44, 1.44, -0.7, savanna);
  pen(0.52, -1.44, 1.44, -0.7, 0.8, 0x7a6355, false, 0.14);
  for (const [x, z] of [[1.28, -1.28], [0.62, -1.34], [1.34, -1.0]] as number[][]) p.cyl(0.07, 0.06, 0.004, 8, x, F, z, dark(savanna, 0.86));
  acacia(1.22, -1.24, 0.46); acacia(0.66, -1.34, 0.38); acacia(1.36, -0.96, 0.3);
  rock(0.58, -0.82, 0.05); rock(1.0, -1.4, 0.06, rockB);
  // abreuvoir haut sur piquets, râtelier à foin à hauteur de tête
  for (const sx of [-1, 1]) p.box(0.012, 0.22, 0.012, 0.92 + sx * 0.08, F, -1.3, 0x7a6355);
  p.box(0.2, 0.03, 0.06, 0.92, F + 0.22, -1.3, 0x7a6355); p.box(0.18, 0.02, 0.05, 0.92, F + 0.25, -1.3, 0xd8b84a);
  // la plate-forme des visiteurs (au bord de l'allée) et son escalier, ses garde-corps : on tend une branche aux girafes
  const dk = F + 0.16;
  for (const [x, z] of [[1.0, -0.59], [1.32, -0.59], [1.0, -0.66], [1.32, -0.66]] as number[][]) p.box(0.016, 0.16, 0.016, x, F, z, 0x7a6355);
  p.box(0.4, 0.016, 0.16, 1.16, dk, -0.62, 0xb08968);
  for (let k = 0; k < 3; k++) p.box(0.04, 0.05 + k * 0.045, 0.14, 1.36 + k * 0.045, F, -0.62, 0xb08968);
  p.box(0.4, 0.05, 0.008, 1.16, dk + 0.016, -0.545, 0xb08968); p.box(0.008, 0.05, 0.14, 0.97, dk + 0.016, -0.62, 0xb08968);
  p.box(0.4, 0.04, 0.008, 1.16, dk + 0.016, -0.69, 0xb08968);
  p.box(0.05, 0.03, 0.04, 1.08, dk + 0.016, -0.67, 0x7a9a4a);
  figure(p, 1.1, -0.6, 0xf28aa8, Math.PI + 0.3, false, 0x2a2420, 'cheer', 0.16);
  figure(p, 1.24, -0.62, 0x3a6ab8, Math.PI - 0.2, false, 0x4a3426, 'idle', 0.16);

  // ---- la fosse aux ours (milieu à gauche) : grotte de rochers, mare, pin, tronc couché, barreaux hauts
  floor(-1.44, -0.52, -0.52, 0.24, 0xa4a882);
  p.box(0.88, 0.002, 0.7, -0.98, F, -0.14, 0xb2b68a);
  pen(-1.44, -0.52, -0.52, 0.24, -0.9, steel, true, 0.15);
  pond(-1.18, -0.14, 0.1);
  // la grotte : dôme de rochers et son entrée sombre
  p.add(new THREE.SphereGeometry(0.17, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 0.9), -1.26, F, -0.36, rockA, 0.3);
  p.add(new THREE.SphereGeometry(0.1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 0.9), -1.12, F, -0.36, rockB, 0.1);
  p.box(0.07, 0.07, 0.03, -1.22, F, -0.24, 0x2a2622, 0.3);
  rock(-1.38, 0.08, 0.06, rockB); rock(-0.62, -0.42, 0.06);
  pine(-1.36, -0.12, 1.1); pine(-0.6, 0.16, 0.8);
  p.add(new THREE.CylinderGeometry(0.02, 0.022, 0.26, 5).rotateZ(Math.PI / 2), -0.72, F + 0.022, 0.14, 0x6a4a34, 0.4);
  p.box(0.012, 0.1, 0.012, -0.58, F, 0.27, 0x7a6355); p.box(0.1, 0.06, 0.008, -0.58, F + 0.09, 0.27, 0xf4f2ee); p.cone(0.02, 0.02, 5, -0.58, F + 0.12, 0.276, 0x6a4a34);
  // la barrique de poissons des soigneurs
  p.cyl(0.03, 0.03, 0.06, 7, -0.62, F, -0.12, 0x6a8ab8); p.cyl(0.032, 0.032, 0.008, 7, -0.62, F + 0.06, -0.12, 0x4a6a98);

  // ---- le jardin des reptiles (milieu à droite) : mare aux tortues, pierres chaudes, maison aux terrariums
  floor(0.52, -0.52, 1.44, 0.24, 0xb8c68a);
  pen(0.52, -0.52, 1.44, 0.24, 0.76, 0x7a6355, false, 0.1);
  pond(0.8, -0.14, 0.17);
  rock(0.62, -0.38, 0.05); rock(0.98, 0.0, 0.05, rockB);
  // les pierres où les lézards prennent le soleil, au pied de la maison
  p.add(new THREE.IcosahedronGeometry(0.07, 0).scale(1.4, 0.5, 1), 1.2, F + 0.02, 0.1, 0xb4a690, 0.3);
  p.add(new THREE.IcosahedronGeometry(0.06, 0).scale(1.4, 0.45, 1), 1.34, F + 0.015, 0.0, 0xc4b8a0, 1.2);
  // la maison des reptiles : socle, murs verts, toit en appentis, terrariums vitrés éclairés, bacs de plantes
  p.box(0.62, 0.06, 0.34, 1.12, F, -0.3, 0x8a8f96);
  p.box(0.6, 0.18, 0.3, 1.12, F + 0.06, -0.31, 0x6a9a7a);
  p.gable(0.66, 0.08, 0.38, 1.12, F + 0.24, -0.3, 0x4a6a58);
  for (let k = 0; k < 3; k++) {
    const x = 0.93 + k * 0.19;
    p.box(0.15, 0.1, 0.006, x, F + 0.1, -0.157, 0xffe8a0, 0, true);
    p.box(0.17, 0.012, 0.012, x, F + 0.2, -0.155, 0x3a4a44); p.box(0.17, 0.012, 0.012, x, F + 0.09, -0.155, 0x3a4a44);
    for (const s of [-1, 1]) p.box(0.01, 0.12, 0.012, x + s * 0.085, F + 0.09, -0.155, 0x3a4a44);
    p.sphere(0.02, x - 0.03, F + 0.115, -0.152, [0x6aa84a, 0x8a6a44, 0x4a8a58][k]); p.cone(0.012, 0.05, 4, x + 0.04, F + 0.1, -0.152, 0x4fa860);
  }
  p.box(0.1, 0.13, 0.01, 1.12, F + 0.06, -0.155, 0x7a5a48);
  p.box(0.3, 0.02, 0.012, 1.12, F + 0.22, -0.145, 0x9ad8a0, 0, true);
  for (const s of [-1, 1]) p.box(0.012, 0.04, 0.02, 1.12 + s * 0.15, F + 0.22, -0.145, 0xf2c23a);
  // une cage-vitrine dehors : serpent enroulé sur sa branche
  p.box(0.16, 0.002, 0.12, 0.62, F, 0.14, 0xc8a870, 0); p.box(0.14, 0.07, 0.006, 0.62, F, 0.2, 0xbfe0ee); p.box(0.006, 0.07, 0.1, 0.55, F, 0.14, 0xbfe0ee); p.box(0.006, 0.07, 0.1, 0.69, F, 0.14, 0xbfe0ee);
  p.add(new THREE.TorusGeometry(0.02, 0.007, 4, 10).rotateX(Math.PI / 2), 0.62, F + 0.03, 0.12, 0x6aa04a);
  p.add(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 4).rotateZ(Math.PI / 2), 0.62, F + 0.05, 0.12, 0x6a4a34);

  // ---- la place : fontaine ronde, bancs, parterres
  p.cyl(0.14, 0.15, 0.05, 14, 0, F, 0.37, rockB);
  waterPool(p, 0, F + 0.05 + 0.006, 0.37, 0.12, 14);
  p.cyl(0.018, 0.026, 0.1, 6, 0, F + 0.05, 0.37, rockA);
  waterJet(p, 0, F + 0.15, 0.37, 0.09);
  bench(p, -0.4, 0.5, Math.PI, F); bench(p, 0.4, 0.5, Math.PI, F);
  // parterres de fleurs de chaque côté de l'avenue
  for (const [x, z] of [[-0.3, 0.86], [0.3, 0.86], [-0.3, 1.12], [0.3, 1.12]] as number[][]) {
    p.box(0.2, 0.03, 0.14, x, y0, z, 0x8a6a44);
    for (let k = 0; k < 5; k++) p.sphere(0.02, x - 0.08 + k * 0.04, y0 + 0.045, z + (k % 2 ? 0.025 : -0.025), [0xd84a3e, 0xf2c23a, 0xf28aa8, 0xb45ad8, 0xf4f2ee][(k + (x > 0 ? 1 : 0)) % 5], 0, 0.8);
  }

  // ---- l'entrée : portique, guichets, tourniquets, enseigne aux silhouettes de girafe et d'éléphant, haies
  const gz = 1.4;
  for (const sx of [-1, 1]) {
    p.box(0.09, 0.3, 0.09, sx * 0.27, F, gz, 0x8a8f96); p.box(0.11, 0.025, 0.11, sx * 0.27, F + 0.3, gz, 0xbab6ac);
    p.sphere(0.035, sx * 0.27, F + 0.345, gz, 0xe8c66a);
    p.box(0.13, 0.12, 0.1, sx * 0.5, F, gz - 0.06, 0xf4f2ee); p.box(0.15, 0.02, 0.12, sx * 0.5, F + 0.12, gz - 0.06, 0x4fa860);
    p.box(0.08, 0.05, 0.006, sx * 0.5, F + 0.055, gz - 0.003, 0xffe8b0, 0, true);
  }
  p.box(0.6, 0.12, 0.03, 0, F + 0.26, gz, future ? 0x2a2a3a : 0x2f5a3c);
  p.box(0.58, 0.1, 0.008, 0, F + 0.27, gz + 0.016, future ? 0x2a2a3a : 0x3f7a4c);
  for (let k = 0; k < 5; k++) p.box(0.05, 0.05, 0.006, -0.22 + k * 0.11, F + 0.285, gz + 0.022, future ? 0x9ae8ff : 0xf4e8d0, 0, future ? 'neon' : false);
  // silhouettes : girafe (cou haut) et éléphant (trompe) de chaque côté du portique
  p.box(0.012, 0.075, 0.008, -0.34, F + 0.36, gz, 0xe8b858); p.box(0.04, 0.02, 0.008, -0.34, F + 0.34, gz, 0xe8b858); p.box(0.025, 0.012, 0.008, -0.32, F + 0.43, gz, 0xe8b858);
  p.box(0.04, 0.03, 0.008, 0.34, F + 0.34, gz, 0x908e94); p.box(0.02, 0.025, 0.008, 0.37, F + 0.35, gz, 0x908e94); p.box(0.006, 0.03, 0.008, 0.385, F + 0.325, gz, 0x908e94);
  for (const x of [-0.07, 0.07]) { p.box(0.012, 0.07, 0.012, x, F, gz - 0.12, 0x8a8f96); p.add(new THREE.BoxGeometry(0.07, 0.008, 0.008), x + (x > 0 ? -0.035 : 0.035), F + 0.06, gz - 0.12, 0xb8bcc2); }
  // haies et clôture sur la façade
  for (const sx of [-1, 1]) {
    const x0 = sx * 0.62, x1 = sx * 1.44;
    p.box(Math.abs(x1 - x0), 0.06, 0.06, (x0 + x1) / 2, F, 1.43, hedge);
    for (let k = 0; k < 5; k++) p.sphere(0.04, x0 + (x1 - x0) * ((k + 0.5) / 5), F + 0.07, 1.43, dark(hedge, 0.94 + (k % 3) * 0.05), 0, 0.8);
  }
  lampPost(p, -0.22, 1.2, 0.3); lampPost(p, 0.22, 1.2, 0.3); lampPost(p, -0.22, 0.62, 0.3); lampPost(p, 0.22, 0.62, 0.3);

  // ---- le kiosque aux glaces (devant à gauche) et ses tables sous parasol
  const kx = -0.92, kz = 1.1;
  p.box(0.36, 0.14, 0.22, kx, F, kz, 0xf4f2ee);
  p.box(0.36, 0.012, 0.06, kx, F + 0.1, kz + 0.14, 0xb08968);
  for (let k = 0; k < 6; k++) p.add(new THREE.BoxGeometry(0.06, 0.012, 0.16), kx - 0.15 + k * 0.06, F + 0.2 - 0.0, kz + 0.04, k % 2 ? 0xf4f2ee : 0xd84a3e, 0, false, 0, -0.35);
  for (const sx of [-1, 1]) p.box(0.01, 0.1, 0.01, kx + sx * 0.17, F, kz + 0.16, 0xf4f2ee);
  p.box(0.3, 0.05, 0.006, kx, F + 0.145, kz - 0.113, 0xffe8b0, 0, true);
  // l'enseigne : un cornet géant sur le toit
  p.cone(0.03, 0.09, 6, kx, F + 0.3 - 0.07, kz - 0.04, 0xe0b068); p.sphere(0.032, kx, F + 0.28, kz - 0.04, 0xf8d8e0, 0); p.sphere(0.024, kx, F + 0.31, kz - 0.04, 0xf28aa8, 0);
  figure(p, kx + 0.02, kz + 0.05, 0x4a8ab8, Math.PI, false, 0x2a2420, 'idle');
  for (const [x, z, c] of [[-0.58, 0.9, 0xd84a3e], [-1.18, 0.76, 0x3a6ab8]] as number[][]) {
    p.cyl(0.05, 0.05, 0.008, 9, x, F + 0.075, z, C.white); p.cyl(0.006, 0.006, 0.075, 4, x, F, z, C.metal);
    p.cyl(0.004, 0.004, 0.26, 4, x, F + 0.08, z, C.metal); p.cone(0.11, 0.05, 8, x, F + 0.3, z, c);
    seated(p, x - 0.065, y0 + 0.03, z, Math.PI / 2, bodies[Math.round(x * 10 + 8) % bodies.length]); seated(p, x + 0.065, y0 + 0.03, z, -Math.PI / 2, bodies[Math.round(z * 10 + 3) % bodies.length], 0x8a5a3a);
  }
  for (const [x, z] of [[-1.3, 1.0], [-0.62, 1.2]] as number[][]) { p.cyl(0.018, 0.016, 0.045, 6, x, F, z, 0x4a6a58); p.cyl(0.02, 0.02, 0.006, 6, x, F + 0.045, z, 0x3a5a48); }
  tree(p, -1.34, 1.3, 1.5, 0x6aa84a); tree(p, -1.38, 0.74, 1.2, 0x7fb87f);
  if (future) { p.box(0.5, 0.01, 0.3, kx, F + 0.34, kz - 0.02, 0x2a3a6a, 0, false, 0.08); for (const sx of [-1, 1]) p.box(0.01, 0.2, 0.01, kx + sx * 0.22, F + 0.15, kz + 0.1, 0x8a8f96); }

  // ---- le local des soigneurs et la boutique (devant à droite) : toit vert, croix de vétérinaire, voiturette, foin, bidons
  const lx = 1.0, lz = 1.12;
  p.box(0.42, 0.16, 0.24, lx, F, lz, 0xe0d6bc);
  p.gable(0.46, 0.1, 0.28, lx, F + 0.16, lz, 0x4a7a52);
  p.box(0.07, 0.11, 0.01, lx + 0.1, F, lz + 0.122, 0x7a5a48);
  p.box(0.1, 0.06, 0.006, lx - 0.1, F + 0.07, lz + 0.122, 0xffe8b0, 0, true);
  p.box(0.04, 0.012, 0.01, lx - 0.1, F + 0.145, lz + 0.125, 0xf4f2ee); p.box(0.012, 0.04, 0.01, lx - 0.1, F + 0.131, lz + 0.125, 0xf4f2ee);
  p.box(0.12, 0.1, 0.01, lx - 0.06, F + 0.19, lz + 0.142, 0xf4f2ee); p.box(0.04, 0.012, 0.012, lx - 0.06, F + 0.235, lz + 0.145, 0xd84a3e); p.box(0.012, 0.04, 0.012, lx - 0.06, F + 0.221, lz + 0.145, 0xd84a3e);
  // la voiturette électrique des soigneurs et sa benne de foin
  p.box(0.12, 0.035, 0.07, 1.26, F + 0.014, 0.74, 0x4fa860, 0.2); p.box(0.06, 0.04, 0.06, 1.3, F + 0.045, 0.7, 0x3a6a48, 0.2);
  p.box(0.05, 0.006, 0.07, 1.22, F + 0.05, 0.75, 0xf4f2ee, 0.2); p.box(0.1, 0.03, 0.065, 1.16, F + 0.045, 0.78, 0xd8b84a, 0.2);
  for (const [x, z] of [[1.2, 0.72], [1.32, 0.76], [1.2, 0.77], [1.32, 0.7]] as number[][]) p.cyl(0.014, 0.014, 0.012, 7, x, F, z, 0x2a2a2e);
  hay(0.62, 0.8, 0.4); hay(0.62, 0.9, 0.1); p.box(0.1, 0.05, 0.06, 0.62, F + 0.062, 0.85, 0xe4c85a, 0.3);
  for (const [x, z, c] of [[0.76, 0.96, 0x4a8ab8], [0.8, 1.02, 0xd84a3e]] as number[][]) p.cyl(0.022, 0.022, 0.05, 7, x, F, z, c);
  // la boutique de souvenirs : étal, ballons
  p.box(0.2, 0.05, 0.08, 0.62, F, 1.2, 0xb08968); p.box(0.22, 0.012, 0.1, 0.62, F + 0.05, 1.2, 0xf4f2ee);
  for (let k = 0; k < 4; k++) { p.cyl(0.003, 0.003, 0.14 + (k % 2) * 0.03, 3, 0.55 + k * 0.045, F + 0.06, 1.2, 0xf4f2ee); p.sphere(0.028, 0.55 + k * 0.045, F + 0.22 + (k % 2) * 0.03, 1.2, [0xd84a3e, 0xf2c23a, 0x3a6ab8, 0x4fa860][k], 1, 1.15); }
  tree(p, 1.38, 1.3, 1.4, 0x7fb87f);

  // ---- les visiteurs sur les allées, le soigneur et son seau
  figure(p, 0.06, 1.18, 0xd84a3e, Math.PI, false, 0x4a3426, 'idle');
  figure(p, -0.07, 0.96, 0x3a6ab8, 0.1, false, 0x2a2420, 'idle');
  figure(p, 0.08, 0.7, 0xf2c23a, Math.PI, false, 0x8a5a3a, 'cheer');
  figure(p, 0.0, 0.16, 0x4fa860, 0.3, false, 0x4a3426, 'idle');
  figure(p, -0.62, 0.38, 0xb45ad8, Math.PI / 2, false, 0x2a2420, 'idle');
  figure(p, -0.76, 0.35, 0xf28aa8, Math.PI / 2, false, 0x4a3426, 'cheer');
  figure(p, 0.72, 0.37, 0x3aa8d8, -Math.PI / 2, false, 0x2a2420, 'idle');
  figure(p, 0.5, 0.36, 0xf28a3c, -1.2, false, 0x8a5a3a, 'idle');
  figure(p, -0.3, -0.61, 0xd84a3e, 0.2, false, 0x4a3426, 'idle');
  figure(p, -0.18, -0.62, 0x4fa860, 2.6, false, 0x2a2420, 'idle');
  figure(p, 0.45, -0.6, 0x3a6ab8, 0.4, false, 0x4a3426, 'idle');
  figure(p, -0.2, 0.74, 0xf2c23a, 0, false, 0x2a2420, 'run');
  figure(p, 0.18, 0.84, 0xb45ad8, 3.4, false, 0x8a5a3a, 'run');
  // le soigneur (veste verte) devant l'enclos de l'éléphant, son seau de fruits
  figure(p, -0.66, -0.6, 0x2f7a48, 1.6, false, 0x2a2420, 'idle');
  p.cyl(0.014, 0.011, 0.025, 6, -0.6, F, -0.6, 0xe0b068); for (let k = 0; k < 3; k++) p.sphere(0.009, -0.6 + (k - 1) * 0.008, F + 0.028, -0.6, [0xd84a3e, 0xf2a03c, 0x7cc46a][k]);
  if (future) {
    // arbres lumineux le long des allées et une borne holographique devant l'entrée
    for (const [x, z] of [[-0.46, 0.7], [0.46, 0.7], [-0.46, -0.42], [0.46, -0.42]] as number[][]) {
      p.cyl(0.01, 0.014, 0.16, 5, x, F, z, 0x4a5a66);
      p.sphere(0.05, x, F + 0.2, z, 0x2a3a6a, 0, 0.8);
      p.sphere(0.052, x, F + 0.2, z, 0x9ae8ff, 0, 0.8);
      p.box(0.1, 0.006, 0.006, x, F + 0.2, z, 0x9ae8ff, 0, 'neon');
    }
    p.box(0.012, 0.1, 0.012, 0.0, F, 1.28, 0x4a5a66); p.box(0.1, 0.07, 0.006, 0.0, F + 0.1, 1.28, 0x9ae8ff, 0, 'neon');
  }
}

/** Les aides du moteur de modèles dont les défenses de l'île du portail (defenses.ts) ont besoin */
const DEF_KIT: DefKit = { sway, smoke, turn: turning, pipe, roof };
/** Les aides dont le cirque (circus.ts) a besoin */
const CIRCUS_KIT: CircusKit = { sway, turn: turning, smoke };
/** Les aides dont l'arène (arena.ts) a besoin : en plus, le balancement régulier des coups et la foule animée */
const ARENA_KIT: ArenaKit = { sway, turn: turning, smoke, swing, fan: animPart };
/** La carrière (`quarry.ts`) : les aides des modèles hors de ce fichier, et sa version de loin */
const MAQUETTE_KIT: ModelKit = { ...ARENA_KIT, far: farParts };
/**
 * Un poste dessiné pour 2 × 2, à sa taille ; resté sur une seule case dans une ancienne sauvegarde (`small`, faute de place pour
 * grandir), le même réduit de moitié, sans version de loin
 */
function onParcel(p: Parts, size: number, draw: (K: ModelKit) => void) {
  if (size >= 2) draw(MAQUETTE_KIT); else placed(p, 0, 0, 0, 0.5, () => draw({ ...MAQUETTE_KIT, far: undefined }));
}
/** L'éolienne (`turbine.ts`) : en plus, la nacelle qui se tourne face au vent et le rotor */
const TURBINE_KIT: TurbineKit = { ...MAQUETTE_KIT, vane, spin: spinner };
/** Les aides des modèles des zones des îles (chantier C) : la tête de pont (`models/frontline.ts`) et la concession (`models/concession.ts`) */
const FRONT_KIT: FrontKit = { sway, turn: turning, smoke, figure };
const CONCESSION_KIT: ConcessionKit = { ...ARENA_KIT, figure, life: lifeSize };
/** Le peuple allié : les bâtiments de la concession prennent son style (posé par `Game` au chargement et au choix de l'allié) */
let modelAlly: People = 'orient';
export function setModelAlly(p: People | null) { modelAlly = p ?? 'orient'; }
/**
 * Les bâtiments des zones des îles : chacun a ses modèles par âge, futuriste compris (ni `futureModel`, ni rehausse). Rend
 * faux pour les autres sortes
 */
function zoneModel(p: Parts, kind: KindId, age: number, v: number, size = KINDS[kind].size): boolean {
  const a = modelAlly, K = CONCESSION_KIT, F = FRONT_KIT;
  switch (kind) {
    case 'frontTower': defTower(p, Math.max(2, age), DEF_KIT); return true;
    case 'frontInfirmary': sink(0.012); frontInfirmary(p, age, F); return true;
    case 'frontForge': sink(0.012); frontForge(p, age, F); return true;
    case 'fort': sink(0.012); fortModel(p, age, F, size); return true;
    case 'battery': sink(0.012); coastBattery(p, age, F); return true;
    case 'garrison': sink(0.012); garrisonBarracks(p, age, F); return true;
    case 'milHospital': sink(0.012); milHospital(p, age, F); return true;
    case 'soldierClub': sink(0.012); soldierClub(p, age, F); return true;
    case 'garrisonHouse': sink(0.012); garrisonHouse(p, age, v, F); return true;
    case 'milHeliport': sink(0.012); milHeliport(p, age, F); return true;
    case 'radar': sink(0.012); radarStation(p, age, F); return true;
    case 'allyBarracks': sink(0.012); allyBarracks(p, age, a, K); return true;
    case 'allyShipyard': sink(0.012); allyShipyard(p, age, a, K); return true;
    case 'allyHospital': sink(0.012); allyHospital(p, age, a, K); return true;
    case 'merchantPort': sink(0.012); merchantPort(p, age, a, K); return true;
    case 'exchangeHall': sink(0.012); exchangeHall(p, age, a, K); return true;
    case 'commonSchool': sink(0.012); commonSchool(p, age, a, K); return true;
    case 'dispensary': sink(0.012); dispensary(p, age, a, K); return true;
    case 'researchCenter': sink(0.012); researchCenter(p, age, a, K); return true;
    case 'gamesSite': sink(0.012); gamesSite(p, age, a, K); return true;
  }
  return false;
}
/** La concession se bâtit chez les Septi (l'allié de l'île des pirates) : à leur manière, pas à celle des Jadéens */
const septiZone = () => modelAlly === 'asie' && pirateTale();
const ZONE_STYLED = new Set<KindId>(['allyBarracks', 'allyShipyard', 'allyHospital', 'merchantPort', 'exchangeHall', 'commonSchool', 'dispensary', 'researchCenter', 'gamesSite']);

/** Les aides dont les modèles des Mahina (models/civ-polynesiens.ts) ont besoin */
const MAHINA_KIT: MahinaKit = { figure, smoke, flame, sway, turn: turning, sink, placed, workGround, dryingRack, wickerBasket, palmTree, trampled, car, bike, bench, solar, hvac, kidAt, beam: (x, y, z, color, speed) => { beamOut = { pivot: [x, y, z], color, speed }; }, zone: () => ({ ally: modelAlly, kit: CONCESSION_KIT }) };

/** Les aides dont les décorations (decor.ts) ont besoin */
const DECOR_KIT: DecorKit = { flame, waterPool, waterJet, sway };

/** Les aides de la cloche du repaire (`models/bell.ts`) */
const BELL_KIT: BellKit = { figure: (q, x, z, b, ry) => figure(q, x, z, b, ry), palmTree: (q, x, z, h) => palmTree(q, x, z, h), cobbles: (q, x0, z0, x1, z1, c, y, sd) => cobbles(q, x0, z0, x1, z1, c, y, sd) };

/** Le peuple parent en cours de dessin (`kinModel`) : son nom en tête de la clé du cache */
let kinTag = '';
/**
 * Le modèle des Mahina d'une sorte à un âge, recoloré pour un peuple de leur famille (les Septi de l'île des pirates,
 * `models/septi.ts`) : leurs couleurs par-dessus (`tint`, voir `setKinTint`), à part dans le cache (`tag`), quel que soit le
 * peuple joué. Seulement pour une paire que les Mahina ont dessinée (`civDone`)
 */
export function kinModel(kind: KindId, age: number, v: number, tag: string, tint: { get(c: number): number | undefined }): Model {
  const civ = currentCiv();
  setCiv('polynesiens');
  kinTag = `${tag}|`;
  setKinTint(tint);
  try { return getModel(kind, age, { v, L: false, R: false, F: false }); }
  finally { setCiv(civ); kinTag = ''; setKinTint(null); }
}

export function getModel(kind: KindId, age: number, o: ModelOpts): Model {
  const size = o.small ? smallSize(kind) : KINDS[kind].size;
  // (l'île des pirates : le monument de la victoire est la cloche du repaire, à tout âge et pour tout peuple)
  const bell = kind === 'triumph' && pirateTale() && !kinTag;
  const civ = currentCiv(), own = !bell && civDone(civ, kind, age);
  // (un modèle importé, pièce choisie de l'Europe, s'efface devant le modèle propre d'un autre peuple)
  const imported = own || bell ? null : importedModel(kind, age, o.v, size);
  if (imported) return imported;
  // (le bloc ne compte qu'au Moyen Âge, pour la couleur des toits ; le rang dans la ligne d'horizon, à l'âge futuriste)
  const key = (bell ? 'bell|' : '') + kinTag + (civ === 'europe' ? '' : `${civ}${own ? '+' : '-'}|`) + (kind === 'house' ? `${kind}|${age}|${o.v}|${+o.L}${+o.R}${+o.F}|${age === 2 ? o.row ?? '' : ''}|${age >= 5 ? o.tier ?? '' : ''}`
    : `${kind}|${age}|${o.v % 3}|${size}${age >= 5 && kind === 'workshop' ? `|${o.tier ?? ''}` : ''}${isRampart(kind) || isLinear(kind) ? `|m${o.mask ?? 0}` : ''}${o.bare ? '|bare' : ''}${ZONE_STYLED.has(kind) ? `|${modelAlly}${septiZone() ? 's' : ''}` : ''}${kind === 'garrisonHouse' ? `|v${o.v % 12}` : ''}`);
  let m = cache.get(key);
  if (m) return m;
  const p = new Parts();
  // un autre peuple que l'Europe : son modèle propre s'il l'a dessiné, sinon le modèle commun à sa palette (pas dans les
  // zones de l'allié, qui gardent son style)
  setTint(civ === 'polynesiens' && !own && !bell && !ZONE_STYLED.has(kind) ? civRecolor(age) : null);
  setFigureAge(age, !ZONE_STYLED.has(kind));
  setSkinSwap(skinSwapOf(age, !ZONE_STYLED.has(kind)));
  // (la concession chez les Septi, sur la carte de l'île des pirates : à leur manière)
  setConcessionSepti(ZONE_STYLED.has(kind) && septiZone(), age);
  smokeOut = [];
  attachOut = [];
  sinkOut = 0;
  farOut = null;
  swayOut = [];
  crowdOut = [];
  mainParts = p;
  spinOut = null;
  beamOut = null;
  vaneOut = null;
  // un modèle qui sera agrandi dessine ses personnages d'autant plus petits (voir lifeSize)
  // (le moulin, l'éolienne et les bureaux façon maquette, dessinés pour 2 × 2, ne sont pas agrandis ; des bureaux restés à
  // l'ancienne taille d'une case, `small`, sont réduits de moitié)
  const office = kind === 'workshop' && age >= 4 && !own;
  const up = office ? (size >= 2 ? 1 : 0.5) : kind === 'mill' && size >= 2 ? 1 : upOf(kind, size);
  lifeK = 1 / up;
  // à l'âge futuriste : le modèle dessiné pour lui, sinon celui de l'époque moderne, rehaussé (voir futureExtras)
  const zoned = bell ? (reaversBell(p, age, BELL_KIT), true) : own ? mahinaModel(p, kind, age, o, size, MAHINA_KIT) : zoneModel(p, kind, age, o.v, size);
  // (une variante que le peuple n'a pas dessinée : le modèle commun à sa palette)
  if (own && !zoned) setTint(civRecolor(age));
  const future = !zoned && age >= 5 && futureModel(p, kind, o, size), extras = !zoned && age >= 5 && !future;
  // (le port de pêche a son modèle du futur à lui, le port aquacole : il garde l'âge 5, les ajouts du futur viennent en plus)
  if (extras && kind !== 'pier') age = 4;
  if (!future && !zoned) switch (kind) {
    case 'house': house(p, age, o); break;
    case 'well': well(p, age); break;
    case 'workshop': if (age >= 4) officeModel(p, 4, MAQUETTE_KIT, o.v); else workshop(p, age, o); break;
    case 'gather': if (size >= 3) gatherPlaza(p, age, o); else gather(p, age, o); break;
    case 'temple': temple(p, Math.max(1, age)); break;
    case 'mill': if (age >= 4 && size >= 2) turbineModel(p, extras ? 5 : 4, TURBINE_KIT, o.v); else if (size >= 2) windmillModel(p, Math.max(2, age), TURBINE_KIT, o.v); else mill(p, Math.max(2, age)); break;
    case 'landmark': landmark(p, Math.max(2, age), o.v); break;
    case 'concord': concord(p, Math.max(2, age)); break;
    case 'triumph': triumph(p, Math.max(2, age)); break;
    case 'embassy': embassy(p, Math.max(2, age)); break;
    case 'tradepost': tradepostModel(p, extras ? 5 : Math.max(2, age), MAQUETTE_KIT, o.v); break;
    case 'terminal': if (size >= 3) terminalBig(p, Math.max(3, age)); else terminal(p, Math.max(3, age)); break;
    case 'station': stationModel(p, extras ? 5 : Math.max(3, age), MAQUETTE_KIT, o.v); break;
    case 'lamp': lamp(p, age); break;
    case 'hedge': case 'fence': case 'flowerbed': case 'bench': case 'statue': case 'paving': case 'fountain': case 'pond': case 'coralpool': decorModel(p, kind, age, o.v, o.mask ?? 0, DECOR_KIT); break;
    case 'pier': if (age >= 1) pierModel(p, extras ? 5 : age, MAQUETTE_KIT, o.v); else pier(p, age, o); break;
    case 'baths': if (age >= 2) bathsModel(p, age, MAQUETTE_KIT, o.v); else baths(p); break;
    case 'tavern': tavernModel(p, Math.max(2, age), MAQUETTE_KIT, o.v); break;
    case 'mine': mineModel(p, extras ? 5 : age, MAQUETTE_KIT, o.v); break;
    case 'lumber': if (age >= 1) sawmillModel(p, extras ? 5 : age, MAQUETTE_KIT, o.v); else lumber(p, age); break;
    case 'quarry': if (age === 0) quarry(p, age); else quarryModel(p, age, MAQUETTE_KIT, o.v); break;
    case 'harbor': if (size === 3) harborModel(p, extras ? 5 : age, MAQUETTE_KIT, o.v); else harbor(p, Math.max(2, age)); break;
    case 'airport': if (size >= 4) airportModel(p, extras ? 5 : 4, MAQUETTE_KIT, o.v); else airport(p); break;
    case 'heliport': heliportModel(p, 4, MAQUETTE_KIT, o.v); break;
    case 'shipyard': shipyardModel(p, Math.max(2, age), MAQUETTE_KIT, o.v); break;
    case 'lighthouse': lighthouse(p, Math.max(2, age)); break;
    case 'fishmarket': fishmarket(p, Math.max(2, age)); break;
    case 'offshore': offshore(p, Math.max(4, age)); break;
    case 'watertower': watertower(p, Math.max(3, age)); break;
    case 'carworks': carworksModel(p, Math.max(3, age), MAQUETTE_KIT, o.v); break;
    case 'aerodrome': if (size >= 3) aeroModel(p, extras ? 4 : Math.max(3, age), MAQUETTE_KIT, o.v); else aerodrome(p, Math.max(3, age)); break;
    case 'manor': manor(p, Math.max(2, age)); break;
    case 'stadium': if (size === 3) stadiumBig(p, Math.max(3, age)); else stadium(p, Math.max(3, age)); break;
    case 'football': if (size >= 3) stadiumFoot(p, Math.max(3, age)); else placed(p, 0, 0, 0, 0.64, () => stadiumFoot(p, Math.max(3, age))); break;
    case 'waterpark': if (size >= 3) waterparkBig(p); else waterpark(p); break;
    case 'funfair': if (size === 3) funfairBig(p, Math.max(3, age)); else funfair(p, Math.max(3, age)); break;
    case 'zoo': zooBig(p, Math.max(4, age)); break;
    case 'circus': sink(0.012); circus(p, Math.max(2, age), CIRCUS_KIT); break;
    case 'explorers': sink(0.012); explorersHouse(p, Math.max(2, age), ARENA_KIT); break;
    case 'cemetery': sink(0.012); cemetery(p, age, ARENA_KIT); break;
    case 'racetrack': sink(0.012); racetrack(p, Math.max(4, age), ARENA_KIT, !!o.bare); break;
    case 'powerplant': sink(0.012); powerplant(p, Math.max(4, age), ARENA_KIT); break;
    case 'acropolis': acropolis(p, age); break;
    case 'forum': forum(p, Math.max(1, age)); break;
    case 'senate': senate(p, Math.max(1, age)); break;
    case 'oilwell': oilwellModel(p, extras ? 5 : age, MAQUETTE_KIT, o.v); break;
    case 'refinery': if (age >= 4) refineryModern(p); else refineryIndustrial(p); break;
    case 'brickworks': brickworks(p, Math.max(3, age)); break;
    case 'arcology': arcology(p, o.v); break;
    case 'fusion': fusion(p); break;
    case 'spaceport': spaceport(p); break;
    case 'maglev': maglevModel(p, MAQUETTE_KIT, o.v); break;
    // façon maquette, lot 3 : commerces et loisirs
    case 'barber': barber(p, Math.max(1, age)); break;
    case 'alpine': alpine(p, Math.max(3, age)); break;
    case 'theater': theater(p, Math.max(1, age)); break;
    case 'arena': sink(0.012); arena(p, Math.max(1, age), ARENA_KIT, !!o.bare); break;
    case 'tennis': tennis(p, Math.max(3, age)); break;
    case 'basket': basket(p); break;
    // façon maquette, lot 4 : services
    case 'police': onParcel(p, size, (K) => (age <= 1 ? guardPostModel(p, K, o.v) : policeModel(p, age, K, o.v))); break;
    case 'fire': onParcel(p, size, (K) => (age === 1 ? firehouse(p) : fireModel(p, age, K, o.v))); break;
    case 'lab': lab(p, Math.max(3, age)); break;
    case 'health': health(p, age); break;
    case 'school': school(p, age); break;
    case 'research': research(p); break;
    case 'observatory': observatory(p); break;
    // façon maquette, lot 5 : campagne
    case 'stable': stable(p, Math.max(1, age)); break;
    case 'pen': pen(p, age); break;
    case 'farm': farm(p, age); break;
    case 'apiary': if (age >= 1 && age <= 3) apiaryModel(p, age, MAQUETTE_KIT, o.v); else apiary(p, age); break;
    case 'vfarm': vfarm(p); break;
    case 'watchtower': defTower(p, age, DEF_KIT); break;
    case 'barracks': defBarracks(p, age, DEF_KIT); break;
    case 'wall': rampartWall(p, age, o.mask ?? 0, DEF_KIT); break;
    case 'gate': rampartGate(p, age, o.mask ?? 0, DEF_KIT); break;
  }
  // (l'éolienne géante et la mine robotisée ont leurs néons à elles : pas d'enseigne qui flotterait devant la nacelle)
  if (extras && !(kind === 'mill' && size >= 2) && kind !== 'mine' && kind !== 'oilwell' && kind !== 'lumber' && kind !== 'tradepost' && kind !== 'station' && !(kind === 'airport' && size >= 4) && !(kind === 'harbor' && size === 3) && kind !== 'pier') futureExtras(p, kind, kind === 'forum' && size === 3 ? 2 : size);
  if (kind === 'school') schoolSignParts(p, age, own && civ === 'polynesiens');
  setTint(null);
  setSkinSwap(null);
  lifeK = 1;
  // un modèle fait seulement de pièces importées (le point d'eau préhistorique) n'a pas de partie procédurale
  if (!p.body.length && attachOut.length) m = { body: mergeGeometries(attachOut, false)!, glow: null, smoke: smokeOut };
  else {
    m = { ...p.build(), smoke: smokeOut };
    if (attachOut.length) m.body = mergeGeometries([m.body, ...attachOut], false)!;
  }
  // roues d'un chevalement, coupole d'un observatoire, abeilles d'un rucher
  const spin = spinOut as Spin | null;
  if (spin) m.rotor = { geo: spin.p.build(false).body, pivot: spin.pivot, axis: spin.axis, speed: spin.speed };
  if (swayOut.length) m.sways = swayOut.filter((sw) => sw.p.body.length).map((sw) => { const bb = sw.p.build(false); return { geo: bb.body, glow: bb.glow, pivot: [...sw.pivot] as [number, number, number], axis: sw.axis, amp: sw.amp, freq: sw.freq, spin: sw.spin, steady: sw.steady }; });
  mainParts = null;
  if (crowdOut.length) { m.crowd = mergeGeometries(crowdOut, false); for (const g of crowdOut) g.dispose(); crowdOut = []; }
  const vn = vaneOut as { p: Parts; pivot: [number, number]; face: number } | null;
  if (vn) m.vane = { pivot: vn.pivot, face: vn.face, whole: false, geo: vn.p.build(false).body };
  const bm = beamOut as { pivot: [number, number, number]; color: number; speed: number } | null;
  if (bm) m.beam = { ...bm, pivot: [...bm.pivot] as [number, number, number] };
  const fo = farOut as Parts | null;
  if (fo?.body.length) m.far = fo.build();
  farOut = null;
  // plus de dalle : tout descend de son épaisseur (à un centimètre près, pour que les pavés ne se confondent pas avec le sol)
  if (sinkOut > 0.01) {
    const d = sinkOut - 0.01;
    m.body.translate(0, -d, 0);
    m.glow?.translate(0, -d, 0);
    m.far?.body.translate(0, -d, 0); m.far?.glow?.translate(0, -d, 0);
    m.smoke = m.smoke.map((v, i) => (i % 4 === 1 ? v - d : v));
    if (m.rotor) m.rotor.pivot[1] -= d;
    if (m.beam) m.beam.pivot[1] -= d;
    for (const sw of m.sways ?? []) sw.pivot[1] -= d;
    if (m.crowd) { m.crowd.translate(0, -d, 0); const pv = m.crowd.attributes.aPivot; for (let i = 0; i < pv.count; i++) pv.setY(i, pv.getY(i) - d); }
  }
  // dessiné pour une case, posé sur quatre (le forum : dessiné pour quatre, posé sur neuf) : tout s'agrandit, cheminées comprises
  if (up !== 1) {
    m.body.scale(up, up, up);
    m.glow?.scale(up, up, up);
    m.far?.body.scale(up, up, up); m.far?.glow?.scale(up, up, up);
    m.smoke = m.smoke.map((v, i) => (i % 4 === 3 ? v : v * up));
    for (const sw of m.sways ?? []) { sw.geo.scale(up, up, up); sw.glow?.scale(up, up, up); sw.pivot = sw.pivot.map((v) => v * up) as [number, number, number]; }
    // le rotor et la tête face au vent de l'éolienne grandissent avec elle
    if (m.rotor) { m.rotor.geo.scale(up, up, up); m.rotor.pivot = m.rotor.pivot.map((v) => v * up) as [number, number, number]; }
    if (m.vane) { m.vane.geo?.scale(up, up, up); m.vane.pivot = m.vane.pivot.map((v) => v * up) as [number, number]; }
    if (m.crowd) {
      m.crowd.scale(up, up, up);
      const pv = m.crowd.attributes.aPivot, an = m.crowd.attributes.aAnim;
      for (let i = 0; i < pv.count; i++) { pv.setXYZ(i, pv.getX(i) * up, pv.getY(i) * up, pv.getZ(i) * up); an.setW(i, an.getW(i) * up); }
    }
  }
  cache.set(key, m);
  return m;
}

// ---------------- Monstres et dents de l'eau des expéditions (requin, crocodile, mégalodon, kraken) ----------------
/**
 * Requin, museau vers +z, centré sur l'origine, long de 0,6 environ : corps modelé par sections elliptiques (torpille, plus
 * épais au tiers avant, pédoncule fin), dos ardoise, flancs plus clairs, ventre blanc à ligne nette ; nageoires épaisses de la
 * couleur du dos (dorsale courbée, pectorales en faux, caudale en croissant au lobe haut plus long) ; museau large, gueule
 * entrouverte sur deux rangées de grandes dents, narines, gros œil noir à reflet, cinq fentes de branchies de chaque côté.
 * `big` : le mégalodon (plus sombre, balafré, dents plus grandes, dorsale plus haute). La mâchoire du bas est la dernière
 * pièce fusionnée (`sharkLayout.jawFrom` = son premier sommet) : `sharkGeometry` en tire les cibles de déformation
 */
export const sharkLayout = { jawFrom: 0 };
const SHARK_JAW0 = 0.09, SHARK_JAW1 = 0.62;
const SHARK_PIVOT = [0, -0.032, 0.105];
export function shark(p: Parts, big = false) {
  const back = big ? 0x667b8f : 0x6a8197, flank = big ? 0xa6b9c9 : 0xb0c3d2, belly = big ? 0xf4f7f7 : 0xf6f8f8, fin = big ? 0x667b8f : 0x6a8197, finEdge = big ? 0x4a5d70 : 0x516a80;
  const C = (h: number) => new THREE.Color(h), cBack = C(back), cFlank = C(flank), cBelly = C(belly), cFin = C(fin), cEdge = C(finEdge), cMouth = C(0x4f1b26), cGum = C(0x8a3a46);
  // sections : z, demi-largeur, hauteur du dos, hauteur du ventre
  const S: number[][] = [
    [0.3, 0.014, 0.016, 0.012], [0.285, 0.032, 0.036, 0.028], [0.255, 0.055, 0.06, 0.048], [0.215, 0.077, 0.082, 0.072], [0.165, 0.094, 0.1, 0.092], [0.105, 0.106, 0.113, 0.102],
    [0.04, 0.111, 0.117, 0.104], [-0.04, 0.103, 0.108, 0.094], [-0.12, 0.081, 0.085, 0.073], [-0.19, 0.051, 0.054, 0.045], [-0.235, 0.027, 0.029, 0.024], [-0.262, 0.014, 0.02, 0.016],
  ];
  const SEG = 10, JA = [2, 3, 4]; // les trois tronçons de la gueule (de z = 0,255 à 0,105)
  const ring = (w: number, t: number, b: number, j: number): number[] => { const a = (j / SEG) * Math.PI * 2, c = Math.cos(a); return [w * Math.sin(a), c >= 0 ? t * c : b * c]; };
  const sec = (z: number) => {
    let i = 0;
    while (i < S.length - 2 && z < S[i + 1][0]) i++;
    const a = S[i], b = S[i + 1], f = Math.min(1, Math.max(0, (a[0] - z) / (a[0] - b[0])));
    return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
  };
  // un point de la peau, à `deg` degrés du dos (sur la facette, pas sur l'ellipse), `out` fois plus loin de l'axe
  const surf = (z: number, deg: number, out = 1): number[] => {
    const [w, t, b] = sec(z), k = (deg / 360) * SEG, j = Math.floor(k), f = k - j, A = ring(w, t, b, j), B = ring(w, t, b, j + 1);
    return [(A[0] + (B[0] - A[0]) * f) * out, (A[1] + (B[1] - A[1]) * f) * out, z];
  };
  type Build = { pos: number[]; col: number[] };
  const nb = (): Build => ({ pos: [], col: [] });
  const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  // un triangle ; `axis` : si donné, tourné pour regarder à l'opposé de ce point ; `both` : visible des deux côtés
  const tri = (bd: Build, a: number[], b: number[], c: number[], col: THREE.Color, axis?: number[], both = false) => {
    if (axis) {
      const u = sub(b, a), v = sub(c, a), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const m = [(a[0] + b[0] + c[0]) / 3 - axis[0], (a[1] + b[1] + c[1]) / 3 - axis[1], (a[2] + b[2] + c[2]) / 3 - axis[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { const t = b; b = c; c = t; }
    }
    for (const q of both ? [a, b, c, a, c, b] : [a, b, c]) { bd.pos.push(q[0], q[1], q[2]); bd.col.push(col.r, col.g, col.b); }
  };
  const quad = (bd: Build, a: number[], b: number[], c: number[], d: number[], col: THREE.Color, axis?: number[], both = false) => { tri(bd, a, b, c, col, axis, both); tri(bd, b, d, c, col, axis, both); };
  const flush = (bd: Build) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bd.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(bd.col, 3));
    g.computeVertexNormals();
    p.body.push(g);
  };
  const rotJ = (v: number[], th: number): number[] => {
    const ry = v[1] - SHARK_PIVOT[1], rz = v[2] - SHARK_PIVOT[2], c = Math.cos(th), s = Math.sin(th);
    return [v[0], SHARK_PIVOT[1] + ry * c - rz * s, SHARK_PIVOT[2] + ry * s + rz * c];
  };
  // la couleur d'une facette selon sa place autour : dos, flanc, ventre (ligne de séparation franche)
  const faceCol = (j: number) => (j === 0 || j === 1 || j === 8 || j === 9 ? cBack : j === 2 || j === 7 ? cFlank : cBelly);
  const V = (i: number, j: number): number[] => { const [z, w, t, b] = S[i], r = ring(w, t, b, j); return [r[0], r[1], z]; };
  const body = nb(), jaw = nb();
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < SEG; j++) {
    const isJaw = JA.includes(i) && j >= 3 && j <= 6, tgt = isJaw ? jaw : body, ax = [0, 0, (S[i][0] + S[i + 1][0]) / 2];
    const pts = [V(i, j), V(i, (j + 1) % SEG), V(i + 1, j), V(i + 1, (j + 1) % SEG)].map((v) => (isJaw ? rotJ(v, SHARK_JAW0) : v));
    quad(tgt, pts[0], pts[1], pts[2], pts[3], faceCol(j), isJaw ? rotJ(ax, SHARK_JAW0) : ax);
  }
  // le museau arrondi et le pédoncule : deux bouchons
  const nose = [0, -0.002, 0.309], tail = [0, 0, -0.277], last = S.length - 1;
  for (let j = 0; j < SEG; j++) {
    tri(body, V(0, j), V(0, (j + 1) % SEG), nose, faceCol(j), [0, 0, 0.29]);
    tri(body, V(last, j), V(last, (j + 1) % SEG), tail, faceCol(j), [0, 0, -0.25]);
  }
  // l'intérieur de la gueule : le fond de la gorge et la paroi du museau (sombres), de chaque côté visibles
  const rimAt = (z: number, s: number, th = 0) => { const v = surf(z, s > 0 ? 108 : 252); return th ? rotJ(v, th) : v; };
  const zA = S[2][0], zB = S[5][0];
  for (const i of JA) { const z0 = S[i][0], z1 = S[i + 1][0]; quad(body, rimAt(z0, -1), rimAt(z0, 1), rimAt(z1, -1), rimAt(z1, 1), cMouth, undefined, true); }
  const throat = [-0.055, -0.04], deep = [-0.085, -0.072];
  quad(body, rimAt(zB, -1), rimAt(zB, 1), [-0.05, deep[0], zB], [0.05, deep[0], zB], cMouth, undefined, true);
  for (let j = 3; j < 7; j++) tri(body, V(2, j), V(2, j + 1), [0, -0.02, zA], cMouth, undefined, true);
  void throat; void deep;
  // les matières posées sur la peau : fentes de branchies (sombres) et, pour le mégalodon, de vieilles balafres claires
  const ribbon = (pts: number[][], wid: number, col: THREE.Color) => {
    for (let m = 0; m < pts.length - 1; m++) {
      const a = pts[m], b = pts[m + 1], hw = wid / 2;
      quad(body, [a[0], a[1], a[2] + hw], [a[0], a[1], a[2] - hw], [b[0], b[1], b[2] + hw], [b[0], b[1], b[2] - hw], col, [0, 0, a[2]], true);
    }
  };
  const slit = (zc: number, s: number, d0: number, d1: number, tilt: number, wid: number, col: THREE.Color) => {
    const pts: number[][] = [];
    for (let m = 0; m < 4; m++) { const f = m / 3, z = zc + tilt * (0.5 - f), q = surf(z, s > 0 ? d0 + (d1 - d0) * f : 360 - (d0 + (d1 - d0) * f), 1.012); pts.push(q); }
    ribbon(pts, wid, col);
  };
  const cGill = C(0x1e2a34), cScar = C(big ? 0x9fb1be : 0xc8d2d8);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) slit(0.148 - i * 0.0155, s, 48 - i * 1.5, 112 - i * 3, 0.01, 0.0042, cGill);
    if (big) {
      // trois griffures parallèles en travers du flanc, et une plus vieille, plus bas
      for (let i = 0; i < 3; i++) slit(0.03 - i * 0.026, s, 40 + i * 3, 100 + i * 3, -0.07, 0.003, cScar);
      slit(-0.085, s, 70, 110, -0.05, 0.0035, cScar);
    }
  }
  flush(body);
  // les nageoires : de vraies plaques épaisses (profil extrudé, biseau léger), colorées du dos vers le bord
  const plate = (pts: number[][], thick: number) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v))), { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.22, bevelSize: thick * 0.22, bevelSegments: 1 }).translate(0, 0, -thick / 2);
  const vertical = (pts: number[][], thick: number) => plate(pts.map(([z, y]) => [-z, y]), thick).rotateY(Math.PI / 2);
  const flat = (pts: number[][], thick: number) => plate(pts, thick).rotateX(Math.PI / 2);
  const tmp = new THREE.Color();
  const solid = (g: THREE.BufferGeometry, mat: THREE.Matrix4 | null, cf: (x: number, y: number, z: number, ny: number) => THREE.Color) => {
    const ng = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    ng.deleteAttribute('uv');
    if (mat) ng.applyMatrix4(mat);
    ng.computeVertexNormals();
    const ps = ng.attributes.position, ns = ng.attributes.normal, arr = new Float32Array(ps.count * 3);
    for (let i = 0; i < ps.count; i++) { const c = cf(ps.getX(i), ps.getY(i), ps.getZ(i), ns.getY(i)); arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    p.body.push(ng);
  };
  const place = (x: number, y: number, z: number, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(1, 1, 1));
  // (le bord libre s'assombrit à mesure qu'on s'éloigne de la base ; le dessous des pectorales blanchit)
  const edge = (k: number) => tmp.copy(cFin).lerp(cEdge, Math.min(1, Math.max(0, k)));
  const dh = big ? 0.125 : 0.11, base = 0.098;
  // la dorsale : haute, bien courbée vers l'arrière, pointe fine
  solid(vertical([[0.075, base - 0.02], [0.058, base + dh * 0.42], [0.02, base + dh * 0.86], [-0.03, base + dh], [-0.04, base + dh * 0.62], [-0.052, base + dh * 0.3], [-0.066, base - 0.02]], 0.016), null, (x, y) => edge((y - base) / dh - 0.25));
  // la seconde dorsale et l'anale, petites ; les pelviennes
  solid(vertical([[-0.128, 0.07], [-0.15, 0.108], [-0.17, 0.07]], 0.012), null, () => cFin);
  solid(vertical([[-0.13, -0.065], [-0.152, -0.105], [-0.168, -0.062]], 0.012), null, (x, y) => tmp.copy(cFin).lerp(cBelly, 0.4));
  // les pectorales : larges, en faux, attachées bas sur les flancs, pointe en arrière et vers le bas
  for (const s of [-1, 1]) {
    const prof: number[][] = [[-0.015, 0.038], [0.05, 0.026], [0.1, -0.01], [0.15, -0.078], [0.108, -0.044], [0.065, -0.03], [0.02, -0.036], [-0.015, -0.044]];
    const pts = prof.map(([x, z]) => [s * x, z]);
    if (s < 0) pts.reverse();
    solid(flat(pts, 0.022), place(s * 0.092, -0.052, 0.068, -s * 0.34), (x, y, z, ny) => (ny < -0.45 ? tmp.copy(cFin).lerp(cBelly, 0.8) : edge(Math.abs(x) / 0.2 - 0.2)));
  }
  // la caudale : un croissant vertical, le lobe du haut plus long que celui du bas
  solid(vertical([[-0.245, 0.018], [-0.292, 0.065], [-0.345, 0.15], [-0.322, 0.085], [-0.305, 0.02], [-0.318, -0.05], [-0.332, -0.09], [-0.288, -0.05], [-0.245, -0.016]], 0.02), null, (x, y, z, ny) => edge((-0.25 - z) / 0.1 - 0.1));
  // les yeux : une bille noire enchâssée dans la tête, un reflet blanc ; les narines
  for (const s of [-1, 1]) {
    const e = surf(0.2, 80, 1.0), ex = s * (e[0] + 0.001), ey = e[1] + 0.002;
    p.add(new THREE.IcosahedronGeometry(0.0155, 1), ex, ey, 0.2, 0x0d1115);
    p.add(new THREE.IcosahedronGeometry(0.0052, 0), ex + s * 0.01, ey + 0.009, 0.209, 0xffffff);
    const n = surf(0.272, 38, 1.0);
    p.add(new THREE.IcosahedronGeometry(0.005, 0), s * n[0], n[1] + 0.001, 0.272, 0x1e2a34);
  }
  // les dents du haut, deux rangées : le long des deux bords de la gueule puis en travers du museau, pointes vers le bas
  const th = big ? 1.35 : 1, cTooth = 0xfaf8ee;
  const tooth = (down: boolean, x: number, y: number, z: number, h: number, w: number, ry: number, rx = 0) => {
    const g = new THREE.ConeGeometry(w, h, 3).scale(0.45, 1, 1);
    if (down) g.rotateX(Math.PI).translate(0, -h / 2, 0); else g.translate(0, h / 2, 0);
    p.add(g, x, y, z, cTooth, ry, false, 0, rx);
  };
  const nSide = big ? 8 : 6;
  for (let i = 0; i < nSide; i++) for (const s of [-1, 1]) {
    const z = 0.118 + (i + 0.5) * ((0.25 - 0.118) / nSide), r = rimAt(z, s), h = (0.03 + 0.012 * (1 - Math.abs(i - nSide * 0.45) / nSide)) * th;
    tooth(true, r[0] * 0.98, r[1] + 0.003, z, h, 0.0105 * th, 0);
    const z2 = z + 0.5 * ((0.25 - 0.118) / nSide), r2 = rimAt(Math.min(0.25, z2), s);
    tooth(true, r2[0] * 0.8, r2[1] + 0.002, Math.min(0.25, z2), h * 0.78, 0.009 * th, 0);
  }
  for (const x of [-0.03, -0.01, 0.01, 0.03]) tooth(true, x, rimAt(0.255, 1)[1] + 0.003, 0.253, 0.026 * th, 0.009 * th, Math.PI / 2);
  flush(nb());
  // ------------- la mâchoire du bas : TOUT ce qui suit tourne autour de la charnière (voir sharkGeometry) -------------
  sharkLayout.jawFrom = p.body.reduce((n, g) => n + g.attributes.position.count, 0);
  // son plancher (gencive), entre les deux bords
  for (const i of JA) {
    const z0 = S[i][0], z1 = S[i + 1][0];
    quad(jaw, rimAt(z0, -1, SHARK_JAW0), rimAt(z0, 1, SHARK_JAW0), rimAt(z1, -1, SHARK_JAW0), rimAt(z1, 1, SHARK_JAW0), cGum, undefined, true);
  }
  flush(jaw);
  // ses dents, deux rangées, pointes vers le haut, plus petites, entre celles du haut
  for (let i = 0; i < nSide; i++) for (const s of [-1, 1]) {
    const dz = (0.25 - 0.118) / nSide, z = 0.118 + (i + 0.25) * dz, r = rimAt(z, s, SHARK_JAW0), h = 0.024 * th;
    tooth(false, r[0] * 0.96, r[1] - 0.002, r[2], h, 0.0085 * th, 0, SHARK_JAW0);
    const z2 = Math.min(0.25, z + dz * 0.5), r2 = rimAt(z2, s, SHARK_JAW0);
    tooth(false, r2[0] * 0.76, r2[1] - 0.002, r2[2], h * 0.8, 0.0075 * th, 0, SHARK_JAW0);
  }
  for (const x of [-0.022, 0, 0.022]) { const r = rimAt(0.25, 1, SHARK_JAW0); tooth(false, x, r[1], r[2], 0.02 * th, 0.008 * th, Math.PI / 2, SHARK_JAW0); }
}

const sharkCache = new Map<boolean, THREE.BufferGeometry>();
/**
 * Le requin tout fait, avec ses cibles de déformation : 0 et 1 = les deux phases de l'ondulation latérale (le corps serpente
 * d'un S qui descend vers la queue), 2 = le dos qui s'arque (bond), 3 = la gueule qui s'ouvre. `sharkSwim` les dose
 */
export function sharkGeometry(big = false): THREE.BufferGeometry {
  let g = sharkCache.get(big);
  if (g) return g;
  const p = new Parts();
  shark(p, big);
  g = p.build(false).body;
  const ps = g.attributes.position, n = ps.count, mk = () => new Float32Array(n * 3), w0 = mk(), w1 = mk(), arch = mk(), jaw = mk();
  for (let i = 0; i < n; i++) {
    const y = ps.getY(i), z = ps.getZ(i), u = Math.min(1.1, Math.max(0, (0.3 - z) / 0.62)), amp = 0.006 + 0.082 * u * u, ph = Math.PI * 1.7 * u;
    w0[i * 3] = amp * Math.sin(ph); w1[i * 3] = amp * Math.cos(ph);
    arch[i * 3 + 1] = 0.085 * (1 - ((u - 0.5) / 0.6) ** 2);
    if (i >= sharkLayout.jawFrom) {
      const a = SHARK_JAW1 - SHARK_JAW0, ry = y - SHARK_PIVOT[1], rz = z - SHARK_PIVOT[2], c = Math.cos(a), s = Math.sin(a);
      jaw[i * 3 + 1] = ry * c - rz * s - ry; jaw[i * 3 + 2] = ry * s + rz * c - rz;
    }
  }
  g.morphAttributes.position = [w0, w1, arch, jaw].map((a) => new THREE.Float32BufferAttribute(a, 3));
  g.morphTargetsRelative = true;
  sharkCache.set(big, g);
  return g;
}
/** Règle les cibles d'un requin de `sharkGeometry` : `t` le temps, `speed` la cadence de nage, `amp` l'ampleur, `jaw` et `arch` de 0 à 1 */
export function sharkSwim(mesh: THREE.Mesh, t: number, amp = 1, jaw = 0, arch = 0, speed = 5.2) {
  const inf = mesh.morphTargetInfluences;
  if (!inf || inf.length < 4) return;
  const w = t * speed;
  inf[0] = Math.cos(w) * amp; inf[1] = -Math.sin(w) * amp; inf[2] = arch; inf[3] = jaw;
}

/**
 * Crocodile, museau vers +z, long de 0,34, pattes posées à y = 0 : cuirasse verte à crête de bosses, queue effilée, yeux
 * jaunes saillants, dents. `jaw` : seulement la mâchoire inférieure, dont la charnière est à l'origine (la scène l'ouvre en
 * la faisant tourner autour de x ; elle se place en (0, 0.024, 0.075) sur le corps)
 */
export function crocodile(p: Parts, jaw = false) {
  const hide = 0x5f8040, dark = 0x4a6a34, pale = 0xdcd8a4;
  if (jaw) {
    p.box(0.034, 0.011, 0.1, 0, -0.011, 0.05, pale);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.box(0.004, 0.009, 0.005, s * 0.016, 0.0, 0.02 + i * 0.018, 0xffffff);
    return;
  }
  p.box(0.07, 0.036, 0.17, 0, 0.012, -0.01, hide);
  p.box(0.074, 0.01, 0.17, 0, 0.044, -0.01, dark);
  p.box(0.064, 0.008, 0.16, 0, 0.008, -0.01, pale);
  // la queue, effilée
  p.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([
    -0.032, 0.048, -0.09, 0.032, 0.048, -0.09, 0, 0.038, -0.22, -0.032, 0.012, -0.09, 0, 0.012, -0.22, 0.032, 0.012, -0.09,
    -0.032, 0.048, -0.09, 0, 0.038, -0.22, -0.032, 0.012, -0.09, 0.032, 0.048, -0.09, 0.032, 0.012, -0.09, 0, 0.038, -0.22,
    -0.032, 0.012, -0.09, 0, 0.012, -0.22, 0, 0.038, -0.22, 0.032, 0.012, -0.09, 0.032, 0.048, -0.09, 0, 0.012, -0.22], 3)), 0, 0, 0, hide);
  // le museau : mâchoire supérieure longue, narines, dents de côté
  p.box(0.046, 0.018, 0.11, 0, 0.026, 0.075, hide);
  p.box(0.034, 0.012, 0.03, 0, 0.026, 0.178, hide);
  p.box(0.012, 0.01, 0.012, 0, 0.042, 0.185, 0x2a2a22);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.box(0.004, 0.009, 0.005, s * 0.022, 0.018, 0.1 + i * 0.016, 0xffffff);
  for (const s of [-1, 1]) {
    p.add(new THREE.IcosahedronGeometry(0.011, 0), s * 0.022, 0.054, 0.065, 0xe8d860);
    p.box(0.004, 0.012, 0.004, s * 0.022, 0.058, 0.066, 0x1a1a14);
    // pattes écartées
    for (const z of [-0.055, 0.06]) p.add(new THREE.BoxGeometry(0.022, 0.012, 0.026), s * 0.047, 0.006, z, dark, s * 0.4);
  }
  // la crête de bosses sur le dos, jusqu'au bout de la queue
  for (let i = 0; i < 9; i++) p.box(0.012, 0.011, 0.014, 0, 0.049 - Math.max(0, i - 4) * 0.0035, 0.07 - i * 0.026, 0x3f5a2c);
}

/** Une tentacule de kraken, dressée à y = 0 depuis l'origine : neuf anneaux qui s'amincissent en s'enroulant, ventouses roses (haute de 0,6) */
export function tentacle(p: Parts) {
  let y = 0, z = 0;
  for (let i = 0; i < 9; i++) {
    const h = 0.07, r0 = 0.055 * (1 - i / 10) + 0.006, r1 = 0.055 * (1 - (i + 1) / 10) + 0.006;
    // l'angle de chaque anneau : une courbe en S, qui s'enroule vers la pointe
    const a = 0.22 * Math.sin(i * 0.6) + i * 0.07;
    p.add(new THREE.CylinderGeometry(r1, r0, h, 6).translate(0, h / 2, 0), 0, y, z, i % 2 ? 0x8f3f66 : 0x7e3458, 0, false, 0, a);
    for (let k = 0; k < 2; k++) p.add(new THREE.IcosahedronGeometry(r0 * 0.34, 0), 0, y + h * (0.3 + k * 0.4) * Math.cos(a), z + h * (0.3 + k * 0.4) * Math.sin(a) + r0 * 0.8, 0xf0c4d4);
    y += Math.cos(a) * h; z += Math.sin(a) * h;
  }
}

/** La tête du kraken, dressée à y = 0 : manteau en dôme pointu, deux gros yeux jaunes, bec ; large de 0,36 */
export function krakenHead(p: Parts) {
  p.add(new THREE.IcosahedronGeometry(0.17, 1).scale(1, 0.8, 1.05), 0, 0.1, 0, 0x7a3254);
  p.add(new THREE.ConeGeometry(0.13, 0.3, 7), 0, 0.3, -0.03, 0x6a2a48, 0, false, 0, -0.18);
  for (let i = 0; i < 6; i++) p.add(new THREE.IcosahedronGeometry(0.02, 0), Math.sin(i * 1.4) * 0.09, 0.2 + (i % 3) * 0.06, -0.06 - Math.cos(i * 1.4) * 0.03, 0x9a4a6e);
  for (const s of [-1, 1]) {
    p.add(new THREE.IcosahedronGeometry(0.042, 1), s * 0.11, 0.12, 0.12, 0xf6e27a);
    p.box(0.012, 0.03, 0.012, s * 0.11, 0.105, 0.158, 0x1a1218);
  }
  p.add(new THREE.ConeGeometry(0.03, 0.06, 5).rotateX(Math.PI / 2), 0, 0.03, 0.17, 0x2a1a22);
}

/** Harpon lancé, pointe vers +z, centré : hampe de bois, pointe de fer à barbes, bout de corde */
export function harpoon(p: Parts) {
  p.box(0.008, 0.008, 0.3, 0, -0.004, -0.15, 0x8a6a44);
  p.add(new THREE.ConeGeometry(0.016, 0.06, 4).rotateX(Math.PI / 2), 0, 0, 0.03, 0xaab0b8);
  p.box(0.03, 0.005, 0.012, 0, -0.002, 0.0, 0x8a8f96);
  p.box(0.004, 0.004, 0.08, 0, 0, -0.34, 0xd8c8a0);
}
