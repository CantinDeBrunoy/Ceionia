import * as THREE from 'three';
import { Parts, setKinTint } from './parts';
import { mergeLit } from './materials';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TownKind, TownLook } from '../world/rivalTown';
import { orientModel, orientWall } from './models/oriental';
import * as asian from './models/asian';
import { withState, type TownState } from './townRuins';
import { townLandmark, landmarkSmoke } from './models/landmarks';
import { campaignModel, type WarLot } from './models/townWar';
import { septiCampaign } from './models/septiWar';
import { kinModel } from './models';
import { SEPTI_TINT, septiKin, septiModel, septiWall, sunBanner, sunCanoe } from './models/septi';
import { Fr, sand, bush, P0 } from './models/mahina/kit';

/** Les sommets des cheminées qui fument sur ce lot à cet âge (coordonnées du lot) ; vide sans fumée */
export function townSmoke(look: TownLook, kind: TownKind, age: number): [number, number, number][] {
  const a = Math.max(1, Math.min(5, age));
  if (look !== 'septi') return landmarkSmoke(kind, a);
  // (les fumées des usines seulement : celles des fours et des cuisines des Mahina ne sont pas des panaches de cheminée)
  const k = kind === 'factory' || kind === 'station' ? septiKin(kind, a) : null;
  if (!k) return [];
  const m = kinModel(k.kind, k.age, 0, 'septi', SEPTI_TINT), s = kinScale(m, kind), out: [number, number, number][] = [];
  for (let i = 0; i + 3 < m.smoke.length + 1; i += 4) out.push([m.smoke[i] * s, m.smoke[i + 1] * s, m.smoke[i + 2] * s]);
  return out;
}

/** Les emprises des monuments des villes (cases, largeur et profondeur, comme `SIZE` de `rivalTown.ts` ; le port déborde sur l'eau) */
const LOT: Partial<Record<TownKind, [number, number]>> = {
  temple: [5, 5], palace: [6, 5], market: [4, 4], port: [4, 4.5], caravan: [4, 4], baths: [3, 2.6], teahouse: [1.8, 1.6],
  factory: [3.2, 2.4], station: [3.6, 1.8], skyscraper: [2.4, 2.4], arcology: [5, 5],
};
const scales = new WeakMap<object, number>();
/**
 * L'échelle d'un modèle des Mahina repris par les Septi : tout ce qu'il dessine (son parvis, ses abords) tient dans le lot,
 * sans grossir de plus de 1,6 (les détails, les personnages peints)
 */
function kinScale(m: { body: THREE.BufferGeometry }, kind: TownKind) {
  let s = scales.get(m.body);
  if (s === undefined) {
    m.body.computeBoundingBox();
    const b = m.body.boundingBox!, [w, d] = LOT[kind] ?? [2, 2];
    const ex = 2 * Math.max(-b.min.x, b.max.x), ez = 2 * Math.max(-b.min.z, b.max.z);
    s = Math.min(1.6, (w + 0.3) / ex, (d + 0.3) / ez);
    scales.set(m.body, s);
  }
  return s;
}

/**
 * Un monument des Septi : le modèle des Mahina recoloré (`kinModel`), agrandi à l'emprise du lot, ses pièces qui se
 * balancent figées à leur place ; autour, sur ce qui reste du lot, du sable, des bannières au soleil, des buissons fleuris
 */
function septiKinGeo(kind: TownKind, age: number, v: number, w: number, d: number) {
  const k = septiKin(kind, age);
  if (!k) return null;
  const m = kinModel(k.kind, k.age, v % 3, 'septi', SEPTI_TINT), s = kinScale(m, kind), b = m.body.boundingBox!;
  const half = s * Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z);
  const take = (g: THREE.BufferGeometry | null | undefined, k = s) => (g ? (g.index ? g.toNonIndexed() : g.clone()).scale(k, k, k) : null);
  const p = new Parts(), F = new Fr(p);
  if (w / 2 - half > 0.35 || d / 2 - half > 0.35) {
    sand(F, v * 3 + age, 6, Math.min(w, d) * 0.48, age >= 4 ? 0xd8ccb0 : P0.sand);
    for (const sx of [-1, 1]) {
      const x = sx * Math.min(w / 2 - 0.2, half + 0.18), z = Math.min(d / 2 - 0.2, half + 0.1);
      sunBanner(F, x, z, 0.9, 0, 1);
      if (w / 2 - half > 0.5) bush(F, sx * (half + 0.35), -d * 0.3, 1, sx > 0 ? 0xd8484a : 0xf4ecd8);
    }
  }
  // (au port, deux pirogues à l'ancre devant le quai, voile au soleil)
  if (kind === 'port') for (const sx of [-1, 1]) sunCanoe(F, sx * 1.1, -0.12, s * b.max.z + 0.45 + (sx > 0 ? 0.3 : 0), 0.15 * sx + (v % 2) * 0.2, 1.1);
  const extra = p.body.length ? p.build() : null;
  const bodies = [take(m.body), ...(m.sways ?? []).map((sw) => take(sw.geo)), take(extra?.body, 1)].filter((g): g is THREE.BufferGeometry => !!g);
  const glows = [take(m.glow), ...(m.sways ?? []).map((sw) => take(sw.glow)), take(extra?.glow, 1)].filter((g): g is THREE.BufferGeometry => !!g);
  const clean = (gs: THREE.BufferGeometry[], light: boolean) => gs.map((g) => {
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', g.attributes.position);
    if (!g.attributes.normal) g.computeVertexNormals();
    o.setAttribute('normal', g.attributes.normal);
    o.setAttribute('color', g.attributes.color);
    if (light) o.setAttribute('aLight', g.attributes.aLight ?? new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    return o;
  });
  const body = mergeGeometries(clean(bodies, false), false)!, glow = glows.length ? mergeGeometries(clean(glows, true), false) : null;
  return { body, glow };
}

/**
 * Les modèles des villes des deux peuples rivaux (décor de l'archipel, voir `rivalTowns.ts` et `docs/iles.md`) : un jeu
 * propre à chaque peuple, de l'Antiquité au Futuriste, sans reprendre nos modèles. Le peuple oriental a les siens dans
 * `models/oriental.ts` (`orientModel`, `orientWall`), le peuple asiatique dans `models/asian.ts`. Ici : l'aiguillage, les
 * états de bataille (`townRuins.ts`) et le cache. Mêmes conventions que `models.ts` : coordonnées locales au lot, origine
 * au centre, façade vers +z, 1 = une case
 */

/** Dessine avec les couleurs des Septi (les formes du kit des Mahina gardent sinon les leurs : le bleu de nuit, le néon violet) */
function septi<T>(draw: () => T): T {
  setKinTint(SEPTI_TINT);
  try { return draw(); } finally { setKinTint(null); }
}

/** Dessine un lot du peuple asiatique ; faux pour une sorte qu'il n'a pas */
function asianModel(p: Parts, kind: TownKind, a: number, vv: number, qw: number, qd: number) {
  switch (kind) {
    case 'house': asian.aHouse(p, a, vv, qw, qd); return true;
    case 'workshop': asian.aWorkshop(p, a, vv, qw, qd); return true;
    case 'temple': asian.aTemple(p, a, vv); return true;
    case 'palace': asian.aPalace(p, a, vv); return true;
    // (le peuple asiatique n'a ni caravansérail ni bains : son marché, si l'on en demandait un)
    case 'market': case 'caravan': case 'baths': asian.aMarket(p, a, vv); return true;
    case 'teahouse': asian.aTeahouse(p, a, vv, qw, qd); return true;
    case 'paifang': asian.aPaifang(p, a, vv, qw); return true;
    case 'port': asian.aPort(p, a, vv); return true;
    case 'garden': asian.aGarden(p, a, vv, qw, qd); return true;
    case 'field': asian.aField(p, a, vv, qw, qd); return true;
    case 'tower': asian.aTower(p, a, vv); return true;
    case 'gate': asian.aGate(p, a, vv); return true;
  }
  return false;
}

// ---------- Cache ----------

const cache = new Map<string, THREE.BufferGeometry>();

/**
 * Géométrie (corps et lumières fondus, voir `mergeLit`) d'un lot de la ville, à l'âge `age` (1 à 5), intact, en ruine ou en
 * reconstruction (`townRuins.ts`)
 */
export function townModel(people: TownLook, kind: TownKind | WarLot, age: number, v: number, w: number, d: number, state: TownState = 'intact'): THREE.BufferGeometry {
  const a = Math.max(1, Math.min(5, age));
  const qw = Math.round(w * 5) / 5, qd = Math.round(d * 5) / 5;
  const vv = kind === 'house' || kind === 'workshop' ? v % 12 : kind === 'garden' || kind === 'field' ? v % 4 : v % 3;
  const key = `${people}|${kind}|${a}|${vv}|${qw}|${qd}|${state}`;
  let g = cache.get(key);
  if (g) return g;
  const p = new Parts();
  // (une sorte que le peuple n'a pas : une dalle, pour garder une géométrie valable)
  // (les lots de la campagne du nouveau monde d'abord : `models/townWar.ts`)
  const tk = kind as TownKind, folk = people === 'septi' ? 'asie' : people;
  // (les Septi : leurs petits lots (`models/septi.ts`), leurs monuments repris aux Mahina, leur campagne (`models/septiWar.ts`))
  const camp = people === 'septi' ? septi(() => septiCampaign(p, kind, a, qw)) : campaignModel(p, folk, kind, a, qw);
  const kin = people === 'septi' && !camp ? septiKinGeo(tk, a, vv, qw, qd) : null;
  const drawn = !!kin || camp || (people === 'septi' ? septi(() => septiModel(p, tk, a, vv, qw, qd)) : townLandmark(p, folk, tk, a, vv) || (people === 'orient' ? orientModel(p, tk, a, vv, qw, qd) : asianModel(p, tk, a, vv, qw, qd)));
  if (!drawn) p.box(Math.max(0.2, qw * 0.5), 0.02, Math.max(0.2, qd * 0.5), 0, 0, 0, 0x9a968c);
  const built = kin ?? p.build(), { body, glow } = withState(built.body, built.glow, state, vv * 13 + kind.length, false, folk);
  g = mergeLit(body, glow) ?? body;
  cache.set(key, g);
  return g;
}

/** Pan de rempart (longueur arrondie au quart de case), intact, en ruine (brèches) ou en reconstruction ; `seed` varie les brèches */
export function townWall(people: TownLook, age: number, len: number, state: TownState = 'intact', seed = 0): THREE.BufferGeometry {
  const a = Math.max(1, Math.min(5, age)), L = Math.max(0.25, Math.round(len * 4) / 4), sd = state === 'intact' ? 0 : seed % 4;
  const key = `${people}|wall|${a}|${L}|${state}|${sd}`;
  let g = cache.get(key);
  if (g) return g;
  const p = new Parts();
  if (people === 'orient') orientWall(p, a, L, 1.5);
  else if (people === 'septi') septi(() => septiWall(p, a, L, 1.5));
  else asian.aWallPiece(p, a, L, 1.5);
  const built = p.build(false), { body, glow } = withState(built.body, built.glow, state, 101 + sd * 17, true, people === 'septi' ? 'asie' : people);
  g = mergeLit(body, glow) ?? body;
  cache.set(key, g);
  return g;
}

/** Socle de pierre d'un lot en pente : une boîte d'une case de côté et de haut, posée sur y = 0 (étirée par l'instance) */
export function plinthGeo(people: TownLook): THREE.BufferGeometry {
  const key = `${people}|plinth`;
  let g = cache.get(key);
  if (g) return g;
  const p = new Parts();
  p.box(1, 1, 1, 0, 0, 0, people === 'orient' ? 0xc8b48a : people === 'septi' ? 0x6a6660 : 0x9a968c);
  const { body } = p.build(false);
  g = mergeLit(body, null) ?? body;
  cache.set(key, g);
  return g;
}

/** Nombre de triangles d'une géométrie (pour les tests) */
export const triCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
