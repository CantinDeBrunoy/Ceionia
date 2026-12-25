import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { World, N, GIANT_R } from '../world/world';
import { giantCenter, giantUphill, fallsFrame } from '../world/giantTree';
import { Simplex } from '../world/noise';
import { hash2, smoothstep, clamp, lerp } from '../core/rng';
import { SeasonState } from './season';
import { addSnow } from './snow';
import { fernShape } from './treeShapes';
import { paint, flat, clump, limb, knob } from './giantShapes';
import { giantFallsGeo, CLIFF_H, fallsWaterMat, rainbowGeo, SPLASH_U, POOL_U, FALLS_LAP_R, FALLS_LAP_ARC } from './giantFalls';
import { makeFolk, folkStep, disposeFolk, folkTraits, Folk, FolkPose } from './folk';
import { makeBeast } from './beasts';
import { type Civ, currentCiv } from '../civ';
import { Actor, play, releaseActor, HUMAN } from './assets';

/**
 * Le grand arbre et ses deux habitués (règles : `world/giantTree.ts`, doc : `docs/vegetation-biomes.md`).
 *
 * L'arbre : un vieux camphrier immense, quatre à cinq fois plus haut que les arbres de la forêt. Tronc massif et noueux à
 * contreforts, grosses racines qui serpentent à fleur de sol, sept maîtresses branches, couronne ronde en étages très dense
 * (des nuées de feuillage à facettes, plates dessous), mousse et fougères au pied, une corde de paille tressée nouée autour
 * du tronc avec ses papiers pliés. La teinte du feuillage suit sa palette de saison (`trees.giant`), la neige s'y pose
 * l'hiver, des feuilles tombent à l'automne.
 *
 * Damaris et son chien Captain jouent au pied de l'arbre : elle lance (un bâton jusqu'au Moyen Âge, une balle ensuite),
 * il court le chercher et le rapporte, ils font le tour de l'arbre en courant, il bondit autour d'elle. La nuit, elle
 * s'assied contre le tronc et il se couche à côté d'elle. Elle n'est pas une habitante du village (pas d'emploi, hors de la
 * population) : un clic sur elle ouvre sa fiche (`ui/giantCard.ts`).
 *
 * Dans une partie mahina, une chute d'eau tropicale remplace le camphrier, à la même place (`giantFalls.ts`) : Damaris et
 * Captain y jouent de même, elle s'assied le soir au bord du bassin
 */

const TAU = Math.PI * 2;
const noise = new Simplex(1951);

/** Hauteur du tronc, rayon du pied (avant les contreforts), et ce qui fait la couronne */
const TRUNK_H = 2.5;
/** Hauteur de la corde (shimenawa) sur le tronc */
const ROPE_Y = 1.2;
/** Damaris attend à cette distance du centre, dans la trouée des racines ; ils font le tour de l'arbre à ce rayon */
const SPOT_R = 2.95, LAP_R = 3.05;
/** Vitesses (cases par seconde) : Damaris au pas et à la course, Captain au trot et au galop */
const WALK = 0.42, RUN = 0.85, DOG_TROT = 0.7, DOG_RUN = 1.7;
/** Longueur de Captain (cases) et celle du loup dont il est tiré (`beasts.ts`) */
const DOG_LEN = 0.155, WOLF_LEN = 0.34;
/** Au-delà de cette distance de la caméra, Damaris et Captain ne sont pas dessinés */
const FAR = 70;
/** La chute d'eau : flocons d'écume au pied du voile, bouffées de bruine, lucioles du soir */
const SPLASH_N = 9, MIST_N = 7, FLY_N = 12;
/** Débit de la chute selon la saison du lagon (sortie des pluies, saison sèche, cœur de la saison sèche, saison des pluies) */
const FLOW = [1.1, 0.85, 0.6, 1.4];

const BARK = new THREE.Color(0x7a5a42), BARK_DARK = new THREE.Color(0x4e3a2c), BARK_LIGHT = new THREE.Color(0x9a7a5c);
const MOSS = new THREE.Color(0x6f8a3a), MOSS_DARK = new THREE.Color(0x4f6a2a);
const STRAW = new THREE.Color(0xdcc890), STRAW_DARK = new THREE.Color(0xb89c5e), PAPER = new THREE.Color(0xf7f4ec);
const STONE = new THREE.Color(0x8e8a80), CAP = new THREE.Color(0xa8583a), STEM = new THREE.Color(0xeae0cc);

/** Identifiants de fiche (`ToolController.citizen`) : Damaris et le grand arbre ne sont pas des habitants du village */
export const DAMARIS_ID = -1951, GIANT_ID = -1952;

/** teint de Damaris : peau blanche bronzée (`SKINS` de `folk.ts`, la quatrième) */
export const DAMARIS_SKIN = 0xdeaa86;
/** ses cheveux : bruns (`HAIRS` de `folk.ts`) */
export const DAMARIS_HAIR = 0x4a3020;
/**
 * Le tirage de l'allure de Damaris, le même dans toutes les parties d'un peuple : chez les Européens, une femme, pas une
 * ancienne, à la peau blanche bronzée et aux cheveux bruns. Chez les Mahina, dont les habitants tirent leur teint et leurs
 * cheveux ailleurs (ce teint n'y existe pas : la recherche tournait sans fin et figeait le chargement), la première jeune
 * femme du tirage. Une borne arrête la recherche dans tous les cas
 */
const damarisV = new Map<Civ, number>();
const DAMARIS_FROM = 5150, DAMARIS_TRIES = 20000;
export function damarisLook(): number {
  const civ = currentCiv();
  let v = damarisV.get(civ);
  if (v === undefined) {
    v = DAMARIS_FROM;
    for (let i = 0; i < DAMARIS_TRIES; i++) {
      const t = folkTraits(DAMARIS_FROM + i, false);
      if (t.woman && !t.old && (civ !== 'europe' || (t.skin === DAMARIS_SKIN && t.hair === DAMARIS_HAIR))) { v = DAMARIS_FROM + i; break; }
    }
    damarisV.set(civ, v);
  }
  return v;
}

// ---------- Géométrie ----------

/** Rayon du tronc à l'angle a, à la hauteur relative t (0 pied, 1 haut) : évasé au pied, contreforts, nœuds, un peu tordu */
function trunkR(a: number, t: number) {
  const tw = a + t * 0.55;
  const base = t < 0.2 ? lerp(1.0, 0.64, smoothstep(0, 0.2, t)) : t < 0.8 ? lerp(0.64, 0.54, (t - 0.2) / 0.6) : lerp(0.54, 0.66, smoothstep(0.8, 1, t));
  const buttress = 0.34 * Math.pow(Math.max(0, Math.cos(tw * 6 + 0.7)), 3) * (1 - smoothstep(0, 0.4, t));
  const gnarl = 0.11 * noise.noise2(Math.cos(tw) * 1.4 + t * 2.2, Math.sin(tw) * 1.4 + t * 3.1) + 0.05 * noise.noise2(tw * 3, t * 8);
  return base + buttress + gnarl;
}

/** Écorce : brune, sillons sombres, arêtes claires ; mousse au pied du côté nord (et sur le dessus des racines) */
function barkColor(seed: number) {
  const c = new THREE.Color();
  return (cx: number, cy: number, cz: number, ny: number, f: number) => {
    const h = hash2(f, seed, 11);
    c.copy(h < 0.22 ? BARK_DARK : h > 0.85 ? BARK_LIGHT : BARK);
    const moss = (1 - smoothstep(0.2, 1.3, cy)) * smoothstep(-0.4, 0.6, -cz / (Math.hypot(cx, cz) || 1) + 0.3 * noise.noise2(cx * 2, cz * 2)) + (ny > 0.55 ? 0.5 * smoothstep(0.55, 0.9, ny) * (cy < 0.6 ? 1 : 0) : 0);
    if (moss > 0.35 && hash2(f, seed, 13) < moss) c.copy(hash2(f, seed, 17) < 0.5 ? MOSS : MOSS_DARK);
    return c;
  };
}

/** Ce que construit le grand arbre : écorce (tronc, branches, racines), couronne par teinte, corde, papiers, sous-bois */
interface TreeGeo {
  bark: THREE.BufferGeometry;
  crowns: THREE.BufferGeometry[];
  rope: THREE.BufferGeometry;
  paper: THREE.BufferGeometry;
  floor: THREE.BufferGeometry;
  ferns: THREE.BufferGeometry;
  /** rayon du tronc à la hauteur de Damaris assise, dans la trouée */
  seatR: number;
}

/**
 * Le grand arbre, centré en (0, 0, 0) ; `ground(x, z)` donne le sol relatif au pied (les racines et les pierres le suivent),
 * `gap` l'angle de la trouée entre les racines (où Damaris joue et se repose)
 */
export function giantTreeGeo(ground: (x: number, z: number) => number, gap: number, seed = 7): TreeGeo {
  const bark: THREE.BufferGeometry[] = [], floor: THREE.BufferGeometry[] = [], ferns: THREE.BufferGeometry[] = [];
  const bc = barkColor(seed), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // tronc : cylindre déformé, 18 côtés, 14 étages
  {
    const SEG = 18, HS = 14;
    const g = new THREE.CylinderGeometry(1, 1, TRUNK_H, SEG, HS, true).translate(0, TRUNK_H / 2 - 0.25, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = clamp((y + 0.25) / TRUNK_H, 0, 1), r = trunkR(a, t);
      // (il penche un peu, et le haut s'ouvre vers les branches)
      p.setXYZ(i, Math.cos(a) * r + t * t * 0.12, y, Math.sin(a) * r + t * 0.05);
    }
    bark.push(paint(flat(g), bc));
    // loupes et nœuds sur le tronc, et un creux sombre (une vieille cavité) à mi-hauteur
    for (let k = 0; k < 7; k++) {
      const a = k * 2.3 + 0.4, t = 0.25 + (k % 4) * 0.17, r = trunkR(a, t);
      bark.push(knob(0.1 + 0.05 * (k % 3), v(Math.cos(a) * r * 0.97 + t * t * 0.12, t * TRUNK_H - 0.25, Math.sin(a) * r * 0.97 + t * 0.05), 1.3, bc));
    }
    const ha = gap + 2.2, ht = 0.42, hr = trunkR(ha, ht);
    bark.push(paint(flat(new THREE.IcosahedronGeometry(0.13, 1).scale(0.75, 1.25, 0.35).rotateY(-ha + Math.PI / 2).translate(Math.cos(ha) * (hr + 0.02), ht * TRUNK_H - 0.25, Math.sin(ha) * (hr + 0.02))), () => new THREE.Color(0x24160e)));
    // (le bourrelet d'écorce autour du creux)
    bark.push(paint(flat(new THREE.TorusGeometry(0.13, 0.04, 4, 9).scale(0.85, 1.3, 1).rotateY(-ha + Math.PI / 2).translate(Math.cos(ha) * (hr + 0.03), ht * TRUNK_H - 0.25, Math.sin(ha) * (hr + 0.03))), bc));
  }

  // les sept maîtresses branches, en deux coudes, et leurs rameaux qui plongent dans la couronne
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3 + 0.25 * (hash2(i, seed, 3) - 0.5), y0 = 1.75 + 0.55 * hash2(i, seed, 5);
    const L = 1.7 + 0.7 * hash2(i, seed, 7), rise = 0.55 + 0.6 * hash2(i, seed, 9), r0 = 0.27 + 0.06 * hash2(i, seed, 2);
    const p0 = v(Math.cos(a) * 0.35, y0, Math.sin(a) * 0.35);
    const a1 = a + 0.25 * (hash2(i, seed, 4) - 0.5), p1 = v(Math.cos(a1) * L * 0.5, y0 + rise * 0.75, Math.sin(a1) * L * 0.5);
    const a2 = a1 + 0.3 * (hash2(i, seed, 6) - 0.5), p2 = v(Math.cos(a2) * L, y0 + rise + 0.2, Math.sin(a2) * L);
    bark.push(limb(p0, p1, r0, r0 * 0.68, 7, bc), knob(r0 * 0.72, p1, 1, bc), limb(p1, p2, r0 * 0.68, r0 * 0.36, 6, bc));
    for (let j = 0; j < 2; j++) {
      const b = a2 + (j ? 0.5 : -0.5), q = v(p2.x + Math.cos(b) * 0.6, p2.y + 0.35 + 0.2 * j, p2.z + Math.sin(b) * 0.6);
      bark.push(limb(p2, q, r0 * 0.3, r0 * 0.14, 5, bc));
    }
  }

  // les racines : de gros câbles qui sortent des contreforts, serpentent à fleur de sol et s'y enfoncent ; une trouée
  // devant (`gap`), où Damaris s'assied le soir
  const ROOTS = 11;
  for (let i = 0; i < ROOTS; i++) {
    let a = (i / ROOTS) * TAU + gap + 0.35 + 0.18 * (hash2(i, seed, 21) - 0.5);
    const off = Math.atan2(Math.sin(a - gap), Math.cos(a - gap));
    if (Math.abs(off) < 0.55) a = gap + Math.sign(off || 1) * 0.55;
    const L = 1.7 + 1.0 * hash2(i, seed, 23), bend = 0.45 * (hash2(i, seed, 25) - 0.5), r0 = 0.24 + 0.08 * hash2(i, seed, 27);
    const at = (d: number, b: number, h: number) => { const x = Math.cos(a + b) * d, z = Math.sin(a + b) * d; return v(x, ground(x, z) + h, z); };
    // (un câble qui sort haut du contrefort, plonge, ressort en arche, puis s'enfonce : il serpente)
    const pts = [at(0.55, 0, 0.62), at(1.05, bend * 0.25, 0.26), at(1.05 + (L - 1.05) * 0.4, bend * 0.6, 0.17), at(1.05 + (L - 1.05) * 0.72, bend, 0.12), at(L, bend * 1.5, -0.06)];
    const rr = [r0, r0 * 0.82, r0 * 0.66, r0 * 0.5, r0 * 0.3];
    for (let k = 0; k < 4; k++) {
      bark.push(limb(pts[k], pts[k + 1], rr[k], rr[k + 1], 7, bc));
      if (k) bark.push(knob(rr[k] * 1.02, pts[k], 0.85, bc));
    }
    // une petite radicelle de côté, une fois sur deux
    if (i % 2) {
      const s = pts[2], b = a + bend + (i % 4 === 1 ? 0.7 : -0.7), e = v(s.x + Math.cos(b) * 0.7, 0, s.z + Math.sin(b) * 0.7);
      e.y = ground(e.x, e.z) - 0.04;
      bark.push(limb(s, e, rr[2] * 0.55, 0.03, 5, bc));
    }
  }

  // la couronne : un grand dôme rond, fait d'étages de nuées posés sur sa surface (plates dessous, elles font les gradins),
  // le bas un peu plus large en jupe ; trois cœurs le remplissent, des bouffées sur le pourtour cassent la silhouette
  const blobs: [number, number, number, number, number][] = [];
  const CY = 3.25, RH = 2.55, RV = 2.65;
  const tiers = [
    { e: -0.2, n: 13, r: 0.92 },
    { e: 0.2, n: 12, r: 0.98 },
    { e: 0.6, n: 10, r: 0.95 },
    { e: 0.98, n: 7, r: 0.88 },
    { e: 1.32, n: 4, r: 0.78 },
  ];
  tiers.forEach((t, ti) => {
    const R0 = RH * Math.cos(t.e) * (ti === 0 ? 1.08 : 1), Y0 = CY + RV * Math.sin(t.e);
    for (let i = 0; i < t.n; i++) {
      const a = (i / t.n) * TAU + ti * 0.41 + 0.25 * (hash2(i, ti, seed + 31) - 0.5), R = R0 * (0.92 + 0.16 * hash2(i, ti, seed + 33));
      const r = t.r * (0.85 + 0.3 * hash2(i, ti, seed + 35)), y = Y0 + 0.28 * (hash2(i, ti, seed + 37) - 0.5);
      blobs.push([r * 1.05, r * 0.8, Math.cos(a) * R, y, Math.sin(a) * R]);
      // une bouffée plus petite, dehors et un peu plus haut
      if (ti < 4 && hash2(i, ti, seed + 43) < 0.75) {
        const b = a + (0.5 / t.n) * TAU * (hash2(i, ti, seed + 39) - 0.5), R2 = R + r * 0.55 * Math.cos(t.e), r2 = r * (0.45 + 0.15 * hash2(i, ti, seed + 41));
        blobs.push([r2, r2 * 0.8, Math.cos(b) * R2, y + r * (0.35 + 0.4 * Math.sin(Math.max(0, t.e))), Math.sin(b) * R2]);
      }
    }
  });
  blobs.push([1.9, 1.1, 0.1, 3.15, 0.05], [1.75, 1.15, -0.05, 4.35, 0.1], [1.05, 0.8, 0.05, 5.6, 0]);
  const crowns: THREE.BufferGeometry[][] = [[], [], [], []];
  blobs.forEach(([rx, ry, x, y, z], i) => {
    const h = hash2(i, seed, 43), slot = h < 0.4 ? 0 : h < 0.7 ? 1 : h < 0.9 ? 2 : 3;
    crowns[slot].push(clump(rx, ry, x, y, z, i * 1.37 + seed, rx > 1.3 ? 2 : 1));
  });
  // mousses pendantes sous l'étage du bas : de fines lanières vert sombre
  for (let i = 0; i < 12; i++) {
    const a = i * 2.1 + 0.4, R = 1.4 + 1.1 * hash2(i, seed, 51), y = 2.55 + 0.15 * hash2(i, seed, 53), L = 0.2 + 0.3 * hash2(i, seed, 55);
    crowns[3].push(paint(flat(new THREE.ConeGeometry(0.035, L, 3).rotateX(Math.PI).translate(Math.cos(a) * R, y - L / 2, Math.sin(a) * R)), () => 0.55));
  }

  // la corde de paille tressée (shimenawa) : deux torons enroulés autour du tronc, le nœud devant, ses franges et les
  // papiers pliés en zigzag (shide) qui pendent
  let rr = 0;
  for (let k = 0; k < 64; k++) rr = Math.max(rr, trunkR((k / 64) * TAU, (ROPE_Y + 0.25) / TRUNK_H));
  rr += 0.05;
  const rope: THREE.BufferGeometry[] = [], paper: THREE.BufferGeometry[] = [];
  const ropeAt = (a: number) => v(Math.cos(a) * rr + 0.03, ROPE_Y + 0.05 * Math.cos(a - gap), Math.sin(a) * rr + 0.012);
  for (let j = 0; j < 2; j++) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 160; k++) {
      const a = (k / 160) * TAU, c = ropeAt(a), radial = v(Math.cos(a), 0, Math.sin(a)), w = a * 14 + j * Math.PI;
      pts.push(c.add(radial.multiplyScalar(0.045 * Math.cos(w))).add(v(0, 0.045 * Math.sin(w), 0)));
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.052, 5, true);
    rope.push(paint(flat(g), (_x, _y, _z, ny, f) => (hash2(f, j, 61) < 0.3 ? STRAW_DARK : STRAW).clone().multiplyScalar(0.85 + 0.2 * ny)));
  }
  {
    const k = ropeAt(gap), out = v(Math.cos(gap), 0, Math.sin(gap));
    rope.push(paint(flat(new THREE.IcosahedronGeometry(0.12, 0).scale(1.2, 0.9, 0.9).translate(k.x + out.x * 0.06, k.y, k.z + out.z * 0.06)), () => STRAW));
    // les deux bouts du nœud, et trois franges de paille qui pendent
    for (const s of [-1, 1]) {
      const b = gap + s * 0.08, top = v(Math.cos(b) * (rr + 0.12), k.y - 0.05, Math.sin(b) * (rr + 0.12));
      rope.push(limb(top, v(top.x + s * 0.03, top.y - 0.32, top.z), 0.04, 0.025, 5, () => STRAW_DARK));
    }
    for (let i = 0; i < 5; i++) {
      const b = gap + (i - 2) * 0.42, c = ropeAt(b), o = v(Math.cos(b), 0, Math.sin(b));
      rope.push(paint(flat(new THREE.ConeGeometry(0.045, 0.2, 6).rotateX(Math.PI).translate(c.x + o.x * 0.05, c.y - 0.15, c.z + o.z * 0.05)), (_x, _y, _z, _n, f) => (hash2(f, i, 63) < 0.4 ? STRAW_DARK : STRAW)));
    }
    // les papiers en zigzag, entre les franges : quatre rectangles décalés à gauche puis à droite, pliés vers le bas
    for (let i = 0; i < 4; i++) {
      const b = gap + (i - 1.5) * 0.42, c = ropeAt(b), o = v(Math.cos(b), 0, Math.sin(b)), side = v(-Math.sin(b), 0, Math.cos(b));
      for (let s = 0; s < 4; s++) {
        const q = new THREE.PlaneGeometry(0.075, 0.075);
        const at = c.clone().add(o.clone().multiplyScalar(0.07)).add(side.clone().multiplyScalar((s % 2 ? 0.03 : -0.03))).add(v(0, -0.08 - s * 0.072, 0));
        q.rotateY(-b + Math.PI / 2);
        q.translate(at.x, at.y, at.z);
        paper.push(paint(flat(q), () => PAPER.clone().multiplyScalar(0.94 + 0.06 * (s % 2))));
      }
    }
  }

  // au pied : pierres moussues, champignons, touffes de fougères (hors de la trouée)
  const away = (a: number) => Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) > 0.6;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 1.1;
    if (!away(a)) continue;
    const R = 1.4 + 1.2 * hash2(i, seed, 71), x = Math.cos(a) * R, z = Math.sin(a) * R, s = 0.1 + 0.12 * hash2(i, seed, 73);
    floor.push(paint(flat(new THREE.IcosahedronGeometry(s, 0).scale(1.3, 0.75, 1).rotateY(i).translate(x, ground(x, z) + s * 0.3, z)), (_x, _y, _z, ny, f) => (ny > 0.45 && hash2(f, i, 75) < 0.8 ? MOSS : STONE)));
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 0.53 + 0.2;
    if (!away(a)) continue;
    const R = 0.85 + 1.5 * hash2(i, seed, 81), x = Math.cos(a) * R, z = Math.sin(a) * R, y = ground(x, z), s = 0.5 + 0.5 * hash2(i, seed, 83);
    floor.push(paint(flat(new THREE.CylinderGeometry(0.012 * s, 0.016 * s, 0.06 * s, 5).translate(x, y + 0.03 * s, z)), () => STEM));
    floor.push(paint(flat(new THREE.ConeGeometry(0.04 * s, 0.03 * s, 6).translate(x, y + 0.072 * s, z)), (_x, _y, _z, _n, f) => CAP.clone().multiplyScalar(0.9 + 0.2 * hash2(f, i, 85))));
  }
  const fern = fernShape();
  for (let i = 0; i < 14; i++) {
    const a = i * 0.45 + 0.9;
    if (!away(a)) continue;
    const R = 1.2 + 1.8 * hash2(i, seed, 91), x = Math.cos(a) * R, z = Math.sin(a) * R, s = 1.1 + 0.7 * hash2(i, seed, 93);
    ferns.push(fern.clone().scale(s, s, s).rotateY(i * 1.7).translate(x, ground(x, z) - 0.01, z));
  }
  fern.dispose();

  const merge = (list: THREE.BufferGeometry[]) => { const g = mergeGeometries(list, false)!; for (const x of list) x.dispose(); return g; };
  return {
    bark: merge(bark), crowns: crowns.map(merge), rope: merge(rope), paper: merge(paper), floor: merge(floor), ferns: merge(ferns),
    seatR: trunkR(gap, 0.12) + 0.08,
  };
}

// ---------- La vue ----------

type Mode = 'ready' | 'windup' | 'chase' | 'grab' | 'return' | 'drop' | 'hop' | 'lap' | 'back' | 'tonight' | 'night' | 'wake';

/** Ce que voit la fiche : ce que fait Damaris */
export type DamarisDoing = 'play' | 'wait' | 'cheer' | 'hop' | 'lap' | 'night';

export class GiantTreeView {
  group = new THREE.Group();
  camera: THREE.Camera | null = null;
  /** part de la portée habituelle (qualité graphique) */
  detail = 1;
  private key = '';
  private tree = new THREE.Group();
  private crownMats: THREE.MeshStandardMaterial[] = [];
  private fernMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  /** la chute d'eau des Mahina à la place du camphrier (`giantFalls.ts`) */
  private falls = false;
  /** l'heure de l'eau (secondes) et son débit (saison) : uniformes partagés par le voile et le bassin */
  private waterTime = { value: 0 };
  private flowU = { value: 1 };
  private poolMat: THREE.MeshStandardMaterial | null = null;
  private splashAt = new THREE.Vector3();
  private foam: THREE.InstancedMesh | null = null;
  private mist: THREE.InstancedMesh | null = null;
  private flies: THREE.InstancedMesh | null = null;
  private bow: THREE.Mesh | null = null;
  private flyState: { a: number; r: number; y: number; ph: number }[] = [];
  /** la course le long du bassin (chute d'eau) : où elle en est de son aller-retour */
  private lapPh = 0;
  private pickables: THREE.Mesh[] = [];
  private cx = 0; private cz = 0; private by = 0;
  private gap = 0;
  private seatR = 1;
  private targets: [number, number][] = [];
  private targetsAt = 0;
  private time = 0;
  // Damaris
  private folk: Folk | null = null;
  private folkAge = -1;
  private dx = 0; private dz = 0; private dh = 0; private dPhase = 0; private dPose: FolkPose = 'idle';
  // Captain
  private dog: Actor | null = null;
  private jaw: THREE.Object3D | null = null;
  private gx = 0; private gz = 0; private gh = 0;
  // la balle (ou le bâton) : dans la main, en l'air, au sol, dans la gueule
  private toy = { where: 'hand' as 'hand' | 'air' | 'ground' | 'mouth', x: 0, z: 0, y: 0, fx: 0, fz: 0, tx: 0, tz: 0, t: 0, dur: 1, arc: 0.3 };
  private toyHand = new THREE.Group();
  private toyWorld = new THREE.Group();
  private toyMouth = new THREE.Group();
  private stick = true;
  private mode: Mode = 'ready';
  private t = 0;
  private wait = 2;
  private rounds = 0;
  private lapA = 0;
  private lapLeft = 0;
  // feuilles qui tombent
  private leaves: THREE.InstancedMesh;
  private leafState: { x: number; y: number; z: number; vy: number; ph: number; spin: number; slot: number }[] = [];
  private dummy = new THREE.Object3D();

  constructor(private world: World) {
    this.group.add(this.tree);
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute([-0.03, 0, 0, 0, 0, 0.045, 0.03, 0, 0, -0.03, 0, 0, 0.03, 0, 0, 0, 0, -0.03], 3));
    leaf.computeVertexNormals();
    this.leaves = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), 24);
    this.leaves.count = 0;
    this.leaves.frustumCulled = false;
    this.group.add(this.leaves);
    this.group.add(this.toyWorld);
  }

  /** Le grand arbre est-il là ? */
  get present() { return this.key !== ''; }

  /** Est-ce la chute d'eau des Mahina (et non le camphrier) ? */
  get waterfall() { return this.present && this.falls; }

  /** Où regarder pour suivre Damaris (ou l'arbre) */
  posOf(id: number): [number, number] | null {
    if (!this.present) return null;
    return id === DAMARIS_ID ? [this.dx, this.dz] : id === GIANT_ID ? [this.cx, this.cz] : null;
  }

  /** Ce que fait Damaris (pour sa fiche) */
  doing(): DamarisDoing {
    const m = this.mode;
    return m === 'night' || m === 'tonight' ? 'night' : m === 'hop' ? 'hop' : m === 'lap' || m === 'back' ? 'lap' : m === 'drop' || m === 'return' ? 'cheer' : m === 'ready' || m === 'wake' ? 'wait' : 'play';
  }

  /** Damaris joue-t-elle avec un bâton (jusqu'au Moyen Âge) ou une balle ? */
  get withStick() { return this.stick; }

  /**
   * Ce qu'il y a sous le point d'écran (x, y en pixels d'un canevas de `width` × `height`) : Damaris ou Captain (à 18 pixels
   * près), sinon le grand arbre s'il est sous le curseur (`tree`), sinon null
   */
  pickAt(x: number, y: number, camera: THREE.Camera, width: number, height: number, tree: boolean): number | null {
    if (!this.present) return null;
    const v = new THREE.Vector3();
    let best: number | null = null, bd = 18 * 18;
    for (const [px, pz, hy] of [[this.dx, this.dz, HUMAN * 0.6], [this.gx, this.gz, 0.06]] as [number, number, number][]) {
      if (!this.folk?.root.visible) break;
      v.set(px, this.world.surfaceAt(px, pz) + hy, pz).project(camera);
      if (v.z > 1) continue;
      const ddx = (v.x + 1) / 2 * width - x, ddy = (1 - v.y) / 2 * height - y, d = ddx * ddx + ddy * ddy;
      if (d < bd) { bd = d; best = DAMARIS_ID; }
    }
    if (best !== null || !tree) return best;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, -(y / height) * 2 + 1), camera);
    return ray.intersectObjects(this.pickables, false).length ? GIANT_ID : null;
  }

  /** Refait l'arbre si sa place a changé (nouvelle partie, partie chargée) */
  private sync() {
    // (dans une partie mahina, la chute d'eau à la place du camphrier : la clé suit le peuple)
    const w = this.world, c = giantCenter(w), falls = currentCiv() === 'polynesiens', key = c ? `${w.giant}|${N}|${falls ? 'chute' : 'arbre'}|${w.giantFall}` : '';
    if (key === this.key) return;
    this.key = key;
    this.clear();
    this.falls = falls;
    if (!c) return;
    [this.cx, this.cz] = c;
    // le pied : le plus bas du sol sous le tronc (le tronc ne flotte pas sur une pente douce)
    let lo = Infinity;
    for (let a = 0; a < 8; a++) lo = Math.min(lo, w.hAt(this.cx + Math.cos(a * 0.785) * 0.9, this.cz + Math.sin(a * 0.785) * 0.9));
    this.by = Math.min(lo, w.hAt(this.cx, this.cz));
    // la trouée : du côté le plus dégagé (le plus de cases libres où lancer), toujours la même pour une même place
    // (la chute d'eau : la falaise dos à la montée, s'il y en a une, et la trouée vers l'aval)
    // (la chute née du relief : face à l'aval de sa vallée, `fallsFrame`)
    const fr = falls ? fallsFrame(w) : null;
    const up = falls && !fr ? giantUphill(w, this.cx, this.cz) : null, down = fr ? fr.a + Math.PI : up && up.rise > 0.4 ? up.a + Math.PI : null;
    let bestA = 0, bestN = -Infinity;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      let n = 0;
      for (let d = 3.6; d <= 6; d += 0.6) for (let s = -0.6; s <= 0.6; s += 0.3) if (this.free(this.cx + Math.cos(a + s) * d, this.cz + Math.sin(a + s) * d)) n++;
      n += hash2(w.giant, i, 101);
      if (down !== null) n += 20 * Math.cos(a - down);
      if (n > bestN) { bestN = n; bestA = a; }
    }
    this.gap = fr ? fr.a + Math.PI : bestA;
    const ground = (x: number, z: number) => w.hAt(this.cx + x, this.cz + z) - this.by;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, pick = false) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = true; mesh.receiveShadow = true;
      this.tree.add(mesh);
      if (pick) this.pickables.push(mesh);
      return mesh;
    };
    this.tree.position.set(this.cx, this.by, this.cz);
    // (la falaise de la chute née du relief : la hauteur de la marche, du bassin à l'encoche)
    const born = fr ? { k: clamp((ground(fr.notch[0] - this.cx, fr.notch[1] - this.cz) + 0.05) / CLIFF_H, 0.25, 0.75), side: fr.side, out: fr.out } : null;
    if (this.falls) this.buildFalls(ground, add, born);
    else this.buildTree(ground, add);
    // Damaris attend dans la trouée ; Captain à ses pieds
    this.dx = this.cx + Math.cos(this.gap) * SPOT_R; this.dz = this.cz + Math.sin(this.gap) * SPOT_R; this.dh = this.yaw(Math.cos(this.gap), Math.sin(this.gap));
    this.gx = this.dx + Math.cos(this.gap) * 0.35; this.gz = this.dz + Math.sin(this.gap) * 0.35; this.gh = this.dh + Math.PI;
    this.mode = 'ready'; this.t = 0; this.wait = 1.5; this.toy.where = 'hand';
    this.targetsAt = -1;
    this.leafState = [];
  }

  /** Le grand camphrier (Europe) */
  private buildTree(ground: (x: number, z: number) => number, add: (g: THREE.BufferGeometry, m: THREE.Material, pick?: boolean) => THREE.Mesh) {
    const geo = giantTreeGeo(ground, this.gap, this.world.giant % 97);
    this.seatR = geo.seatR;
    const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 });
    addSnow(barkMat, 0.8);
    add(geo.bark, barkMat, true);
    this.crownMats = geo.crowns.map((g) => {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.82, metalness: 0 });
      addSnow(m, 0.85);
      add(g, m, true);
      return m;
    });
    const ropeMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
    add(geo.rope, ropeMat);
    add(geo.paper, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })).castShadow = false;
    const floorMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
    addSnow(floorMat, 0.8);
    add(geo.floor, floorMat);
    add(geo.ferns, this.fernMat).castShadow = false;
  }

  /**
   * La chute d'eau des Mahina (`giantFalls.ts`) : falaise et rochers, feuillage (la palette du camphrier), fougères, l'eau
   * animée, l'écume et la bruine au pied, l'arc-en-ciel, les lucioles du soir
   */
  private buildFalls(ground: (x: number, z: number) => number, add: (g: THREE.BufferGeometry, m: THREE.Material, pick?: boolean) => THREE.Mesh, born: { k: number; side: number; out: number } | null) {
    const geo = giantFallsGeo(ground, this.gap, this.world.giant % 97, false, born);
    this.seatR = geo.seatR;
    const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0 });
    addSnow(rockMat, 0.8);
    add(geo.rock, rockMat, true);
    this.crownMats = geo.greens.map((g) => {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
      addSnow(m, 0.85);
      add(g, m, true);
      return m;
    });
    add(geo.ferns, this.fernMat).castShadow = false;
    const fall = add(geo.falls, fallsWaterMat('fall', this.waterTime, this.flowU), true);
    fall.castShadow = false;
    this.poolMat = fallsWaterMat('pool', this.waterTime, this.flowU);
    const pool = add(geo.pool, this.poolMat);
    pool.castShadow = false;
    // l'écume au pied du voile, la bruine qui monte, l'arc-en-ciel, les lucioles : à part, animés dans `fallsUpdate`
    const sp = new THREE.Vector3(Math.cos(this.gap) * SPLASH_U, geo.poolY, Math.sin(this.gap) * SPLASH_U);
    this.splashAt.copy(sp);
    const foam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xf4fbfb, roughness: 0.6, flatShading: true, emissive: 0x2a3c40 }), SPLASH_N);
    const mist = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xf2f8fa, transparent: true, opacity: 0.07, depthWrite: false }), MIST_N);
    const bow = new THREE.Mesh(rainbowGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
    const flies = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xe8ff8a }), FLY_N);
    for (const m of [foam, mist, flies]) { m.frustumCulled = false; m.castShadow = false; this.tree.add(m); }
    // (l'arc dans la bruine, face à la trouée : on le voit depuis là où joue Damaris)
    bow.position.set(sp.x + Math.cos(this.gap) * 0.35, sp.y + 0.05, sp.z + Math.sin(this.gap) * 0.35);
    bow.rotation.y = -this.gap + Math.PI / 2;
    bow.scale.setScalar(1.5);
    this.tree.add(bow);
    this.foam = foam; this.mist = mist; this.bow = bow; this.flies = flies;
    this.flyState = Array.from({ length: FLY_N }, (_, i) => ({ a: hash2(i, 3, 211) * TAU, r: 0.6 + 1.6 * hash2(i, 5, 211), y: 0.25 + 0.7 * hash2(i, 7, 211), ph: hash2(i, 9, 211) * TAU }));
  }

  private clear() {
    for (const o of [...this.tree.children]) {
      this.tree.remove(o);
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material;
      if (mat && mat !== this.fernMat) mat.dispose();
    }
    this.poolMat = null; this.foam = this.mist = this.flies = null; this.bow = null; this.flyState = [];
    this.pickables = [];
    this.crownMats = [];
    if (this.folk) { this.group.remove(this.folk.root); disposeFolk(this.folk); this.folk = null; this.folkAge = -1; }
    if (this.dog) { this.group.remove(this.dog.root); releaseActor(this.dog); this.dog = null; this.jaw = null; }
    this.toyWorld.visible = false;
    this.leaves.count = 0;
  }

  /** On peut y courir : sur la carte, ni bâtiment, ni eau, ni décor autre que l'arbre, pas trop pentu */
  private free(x: number, z: number) {
    const w = this.world, cx = Math.floor(x), cz = Math.floor(z);
    if (!w.inCells(cx, cz)) return false;
    const k = w.ci(cx, cz);
    if (w.underGiant(cx, cz)) return true;
    return !w.foot[k] && !w.decor[k] && !w.lake[k] && !w.isWet(cx, cz) && w.cellSlope(cx, cz) < 0.6;
  }

  /** Cap (rotation y) d'un modèle tourné vers +z pour regarder dans la direction (dx, dz) */
  private yaw(dx: number, dz: number) { return Math.atan2(dx, dz); }

  /** Les points où lancer, devant la trouée : revus de temps en temps (un bâtiment a pu pousser à côté) */
  private refreshTargets() {
    this.targets = [];
    for (let s = -1.1; s <= 1.1; s += 0.22)
      for (let d = 2.1; d <= 4.1; d += 0.5) {
        const a = this.gap + s * 0.7, x = this.dx + Math.cos(a) * d, z = this.dz + Math.sin(a) * d;
        // (pas dans les racines : à plus de 3 cases du tronc)
        if (Math.hypot(x - this.cx, z - this.cz) > 3.1 && this.free(x, z) && this.free((x + this.dx) / 2, (z + this.dz) / 2)) this.targets.push([x, z]);
      }
    if (!this.targets.length) this.targets.push([this.dx + Math.cos(this.gap) * 0.9, this.dz + Math.sin(this.gap) * 0.9]);
  }

  /** Avance (x, z) vers la cible à la vitesse donnée ; rend la distance restante */
  private static step(p: { x: number; z: number }, tx: number, tz: number, speed: number, dt: number) {
    const ddx = tx - p.x, ddz = tz - p.z, d = Math.hypot(ddx, ddz);
    if (d < 1e-4) return 0;
    const s = Math.min(d, speed * dt);
    p.x += (ddx / d) * s; p.z += (ddz / d) * s;
    return d - s;
  }

  /** Damaris : avance vers (tx, tz) ; vrai si elle y est */
  private damGo(tx: number, tz: number, speed: number, dt: number) {
    const p = { x: this.dx, z: this.dz }, left = GiantTreeView.step(p, tx, tz, speed, dt);
    if (left > 0.01) this.dh = turn(this.dh, this.yaw(tx - this.dx, tz - this.dz), dt * 8);
    this.dPhase += Math.hypot(p.x - this.dx, p.z - this.dz) * 38;
    this.dx = p.x; this.dz = p.z;
    this.dPose = left > 0.01 ? (speed > WALK * 1.2 ? 'run' : 'walk') : 'idle';
    return left <= 0.01;
  }

  /** Captain : avance vers (tx, tz) ; vrai s'il y est */
  private dogGo(tx: number, tz: number, speed: number, dt: number) {
    const p = { x: this.gx, z: this.gz }, left = GiantTreeView.step(p, tx, tz, speed, dt);
    if (left > 0.01) { this.gh = turn(this.gh, this.yaw(tx - this.gx, tz - this.gz), dt * 10); if (this.dog) play(this.dog, [speed > DOG_TROT * 1.2 ? 'Gallop' : 'Walk'], 0.2); }
    this.gx = p.x; this.gz = p.z;
    return left <= 0.01;
  }

  private dogAnim(name: string) { if (this.dog) play(this.dog, [name, 'Idle'], 0.25); }
  private dogFace(x: number, z: number, dt: number) { this.gh = turn(this.gh, this.yaw(x - this.gx, z - this.gz), dt * 6); }
  private damFace(x: number, z: number, dt: number) { this.dh = turn(this.dh, this.yaw(x - this.dx, z - this.dz), dt * 5); }

  /** Les modèles : Damaris habillée selon l'âge du village, Captain, la balle ou le bâton */
  private ensureActors(age: number) {
    const stick = age <= 2;
    if (this.folk && this.folkAge === age) return;
    if (this.folk) { this.group.remove(this.folk.root); disposeFolk(this.folk); }
    this.folk = makeFolk({ age, v: damarisLook(), woman: true });
    this.folkAge = age;
    this.group.add(this.folk.root);
    if (!this.dog) {
      this.dog = makeBeast('captain', 0, DOG_LEN / WOLF_LEN);
      this.dog.actions.get('Walk')?.setEffectiveTimeScale(1.8);
      this.dog.actions.get('Gallop')?.setEffectiveTimeScale(1.5);
      this.group.add(this.dog.root);
      this.jaw = this.dog.root.getObjectByName('jaw') ?? null;
    }
    // la balle (ou le bâton) en trois exemplaires : dans la main, en l'air ou au sol, dans la gueule
    this.stick = stick;
    for (const g of [this.toyHand, this.toyWorld, this.toyMouth]) {
      for (const o of [...g.children]) { g.remove(o); (o as THREE.Mesh).geometry?.dispose(); }
    }
    const make = (k: number) => {
      if (stick) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0045 * k, 0.006 * k, 0.1 * k, 5).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7a5434, roughness: 0.9, flatShading: true }));
        // (une petite fourche au bout)
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.002 * k, 0.003 * k, 0.03 * k, 4).rotateZ(Math.PI / 2 - 0.7).translate(0.04 * k, 0.008 * k, 0), m.material);
        m.add(tw);
        return m;
      }
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.011 * k, 1), new THREE.MeshStandardMaterial({ color: age >= 5 ? 0x7ad8f0 : 0xd8442e, roughness: 0.6, flatShading: true, emissive: age >= 5 ? 0x2a7a90 : 0x000000 }));
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.0108 * k, 0.0022 * k, 3, 10), new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.7 }));
      ball.add(band);
      return ball;
    };
    const fk = 1 / (this.folk.root.scale.x || 1), dk = 1 / ((this.dog.root.children[0] as THREE.Object3D).scale.x || 1);
    this.toyHand.add(make(fk)); this.toyWorld.add(make(1)); this.toyMouth.add(make(dk));
    // dans la main droite ; en travers de la gueule
    this.folk.hands[0].add(this.toyHand);
    this.toyMouth.position.set(0, -0.003, 0.03);
    if (!stick) this.toyMouth.position.set(0, -0.002, 0.034);
    this.jaw?.add(this.toyMouth);
  }

  /** Où lancer : au hasard parmi les points libres (la balle part plus tard, `launch2`) */
  private launch() {
    if (this.time - this.targetsAt > 6 || this.targetsAt < 0) { this.refreshTargets(); this.targetsAt = this.time; }
    const [tx, tz] = this.targets[Math.floor(Math.random() * this.targets.length)];
    const d = Math.hypot(tx - this.dx, tz - this.dz);
    Object.assign(this.toy, { tx, tz, dur: 0.45 + d * 0.16, arc: 0.25 + d * 0.12 });
  }

  update(gdt: number, season: SeasonState, age: number, night: boolean) {
    this.sync();
    if (!this.present) return;
    this.time += gdt;
    // la couronne prend sa palette de saison (`trees.giant`) : une teinte par groupe de touffes
    const giant = season.trees.giant.colors;
    this.crownMats.forEach((m, i) => m.color.copy(giant[i]));
    this.fernMat.color.copy(season.ground.fern);
    // (la neige se pose d'elle-même sur le dessus, selon le biome : `addSnow`)
    const w = this.world;
    // le vent berce la couronne (très peu : c'est un géant)
    const sway = this.falls ? 0 : Math.sin(this.time * 0.5) * 0.004 + Math.sin(this.time * 1.3) * 0.002;
    this.tree.rotation.set(sway, 0, sway * 0.7);
    if (this.falls) this.fallsUpdate(gdt, season, night);
    else this.leavesUpdate(gdt, season);

    const cam = this.camera?.position, far = !!cam && Math.hypot(cam.x - this.cx, cam.z - this.cz) > FAR * this.detail;
    this.ensureActors(age);
    this.play(gdt, night);
    const f = this.folk!, dog = this.dog!;
    f.root.visible = dog.root.visible = !far;
    this.toyWorld.visible = !far && (this.toy.where === 'air' || this.toy.where === 'ground');
    this.toyHand.visible = this.toy.where === 'hand';
    this.toyMouth.visible = this.toy.where === 'mouth';
    if (far) return;
    f.root.position.set(this.dx, w.surfaceAt(this.dx, this.dz), this.dz);
    f.root.rotation.y = this.dh;
    dog.root.position.set(this.gx, w.surfaceAt(this.gx, this.gz), this.gz);
    dog.root.rotation.y = this.gh;
    dog.mixer.update(gdt);
    this.pose();
    if (this.toyWorld.visible) {
      this.toyWorld.position.set(this.toy.x, this.toy.y, this.toy.z);
      this.toyWorld.rotation.set(this.toy.t * 9, this.toy.t * 4, 0);
      if (this.toy.where === 'ground') this.toyWorld.rotation.set(0, this.toy.t, 0);
    }
  }

  /** La pose de Damaris : son pas, et ses gestes à elle (lancer, applaudir, se baisser) */
  private pose() {
    const f = this.folk!, m = this.mode, u = this.t;
    let pose: FolkPose = this.dPose;
    if (m === 'night') pose = 'sit';
    else if (m === 'drop' && u > 0.5 && u < 1.3) pose = 'gather';
    else if ((m === 'return' && Math.hypot(this.gx - this.dx, this.gz - this.dz) < 1.2) || m === 'hop') pose = this.dPose === 'idle' ? 'cheer' : this.dPose;
    folkStep(f, m === 'hop' || m === 'return' ? this.time * 4 : m === 'night' ? this.time : this.dPhase + (pose === 'idle' ? this.time : 0), pose);
    const [right, left] = f.arms;
    if (m === 'windup') {
      // le bras droit se lève derrière la tête, puis part vers l'avant
      const k = smoothstep(0, 0.45, u), go = smoothstep(0.45, 0.6, u);
      right.rotation.x = -0.3 - 2.9 * k + 2.2 * go; right.rotation.z = -0.15;
      left.rotation.x = -0.7 * k + 0.4 * go;
      f.body.rotation.y = 0.35 * k - 0.6 * go;
    } else if (m === 'chase' && u < 0.5) {
      // (le geste s'achève, le bras retombe)
      right.rotation.x = lerp(-1.0, 0, smoothstep(0, 0.5, u));
    } else if (m === 'night') {
      // assise contre le tronc : le buste en arrière, une main posée sur Captain
      f.body.rotation.x = -0.18;
      left.rotation.x = -0.3; left.rotation.z = 0.35;
    }
  }

  /** Le jeu de Damaris et de Captain, un état après l'autre */
  private play(dt: number, night: boolean) {
    const sx = this.cx + Math.cos(this.gap) * SPOT_R, sz = this.cz + Math.sin(this.gap) * SPOT_R;
    this.t += dt;
    const toy = this.toy;
    if (toy.where === 'air') {
      toy.t += dt;
      const k = Math.min(1, toy.t / toy.dur), w = this.world;
      toy.x = lerp(toy.fx, toy.tx, k); toy.z = lerp(toy.fz, toy.tz, k);
      toy.y = lerp(w.surfaceAt(toy.fx, toy.fz) + 0.2, w.surfaceAt(toy.tx, toy.tz) + 0.01, k) + toy.arc * 4 * k * (1 - k);
      if (k >= 1) { toy.where = 'ground'; toy.t = 0; }
    } else if (toy.where === 'ground') {
      toy.t += dt;
      // un dernier petit rebond
      toy.y = this.world.surfaceAt(toy.x, toy.z) + 0.012 + Math.max(0, Math.sin(toy.t * 14)) * 0.03 * Math.max(0, 1 - toy.t * 2.5);
    }
    // la nuit tombe : elle va s'asseoir contre le tronc, lui se couche à côté
    if (night && this.mode !== 'night' && this.mode !== 'tonight') {
      this.mode = 'tonight'; this.t = 0;
      if (toy.where !== 'hand') { toy.where = 'ground'; toy.x = this.gx; toy.z = this.gz; toy.t = 1; }
    }
    const seatX = this.cx + Math.cos(this.gap) * this.seatR, seatZ = this.cz + Math.sin(this.gap) * this.seatR;
    const side = this.gap + 0.42, lieX = this.cx + Math.cos(side) * (this.seatR + 0.1), lieZ = this.cz + Math.sin(side) * (this.seatR + 0.1);
    switch (this.mode) {
      case 'tonight': {
        const a = this.damGo(seatX, seatZ, WALK, dt);
        const b = this.dogGo(lieX, lieZ, DOG_TROT, dt);
        if (b) this.dogAnim('Rest');
        // (contre le tronc, elle regarde au loin ; au bord du bassin, elle regarde la chute)
        if (a) { this.dh = this.yaw(Math.cos(this.gap), Math.sin(this.gap)) + (this.falls ? Math.PI : 0); this.mode = 'night'; this.t = 0; }
        break;
      }
      case 'night': {
        this.dPose = 'sit';
        if (this.dogGo(lieX, lieZ, DOG_TROT, dt)) { this.gh = turn(this.gh, this.yaw(Math.cos(this.gap), Math.sin(this.gap)) - 0.6, dt * 3); this.dogAnim(this.t > 6 ? 'Sleep' : 'Rest'); }
        if (!night) { this.mode = 'wake'; this.t = 0; }
        break;
      }
      case 'wake': {
        // au matin : il s'étire en invitation au jeu, elle revient à sa place
        if (this.t < 1.4) { this.dogAnim('Bow'); this.dPose = 'idle'; break; }
        const a = this.damGo(sx, sz, WALK, dt);
        if (toy.where === 'ground' && Math.hypot(toy.x - this.dx, toy.z - this.dz) < 0.15) toy.where = 'hand';
        const fx = sx + Math.cos(this.gap) * 0.35, fz = sz + Math.sin(this.gap) * 0.35;
        if (this.dogGo(fx, fz, DOG_TROT, dt)) this.dogAnim('Sit');
        if (a) { toy.where = 'hand'; this.mode = 'ready'; this.t = 0; this.wait = 1.5; }
        break;
      }
      case 'ready': {
        // elle attend, la balle à la main ; il s'assied devant elle, ou l'invite au jeu
        this.dPose = 'idle';
        const fx = this.dx + Math.cos(this.gap) * 0.34, fz = this.dz + Math.sin(this.gap) * 0.34;
        if (this.dogGo(fx, fz, DOG_TROT, dt)) { this.dogFace(this.dx, this.dz, dt); this.dogAnim(this.rounds % 2 ? 'Bow' : 'Sit'); }
        this.damFace(this.gx, this.gz, dt);
        if (this.t > this.wait) { this.launch(); this.mode = 'windup'; this.t = 0; }
        break;
      }
      case 'windup': {
        this.dPose = 'idle';
        this.damFace(toy.tx, toy.tz, dt);
        this.dogFace(toy.tx, toy.tz, dt);
        this.dogAnim('Bow');
        if (this.t > 0.5) { this.launch2(); this.mode = 'chase'; this.t = 0; }
        break;
      }
      case 'chase': {
        // il file vers la balle ; elle la suit des yeux
        this.dPose = 'idle';
        this.damFace(toy.where === 'air' ? toy.x : toy.tx, toy.where === 'air' ? toy.z : toy.tz, dt);
        const tx = toy.where === 'air' ? toy.tx : toy.x, tz = toy.where === 'air' ? toy.tz : toy.z;
        const back = 0.07, ddx = tx - this.gx, ddz = tz - this.gz, d = Math.hypot(ddx, ddz) || 1;
        // (il s'arrête la truffe au-dessus de la balle, pas les pattes dessus)
        if (this.dogGo(tx - (ddx / d) * back, tz - (ddz / d) * back, DOG_RUN, dt)) {
          this.dogFace(tx, tz, dt);
          if (toy.where === 'ground') { this.mode = 'grab'; this.t = 0; } else this.dogAnim('Idle');
        }
        break;
      }
      case 'grab': {
        this.dogAnim('Grab');
        if (this.t > 0.32 && toy.where === 'ground') toy.where = 'mouth';
        if (this.t > 0.7) { this.mode = 'return'; this.t = 0; }
        break;
      }
      case 'return': {
        const fx = this.dx + Math.sin(this.dh) * 0.3, fz = this.dz + Math.cos(this.dh) * 0.3;
        this.damFace(this.gx, this.gz, dt);
        this.dPose = 'idle';
        if (this.dogGo(fx, fz, this.t < 0.5 ? DOG_TROT : DOG_RUN, dt)) { this.mode = 'drop'; this.t = 0; }
        break;
      }
      case 'drop': {
        // il lâche la balle à ses pieds et s'assied ; elle se baisse et la ramasse
        this.dogFace(this.dx, this.dz, dt);
        this.dogAnim('Sit');
        this.dPose = 'idle';
        if (toy.where === 'mouth' && this.t > 0.25) { toy.where = 'ground'; toy.x = (this.gx * 2 + this.dx) / 3; toy.z = (this.gz * 2 + this.dz) / 3; toy.t = 0.5; }
        if (toy.where === 'ground' && this.t > 1.0) toy.where = 'hand';
        if (this.t > 1.5) {
          this.rounds++;
          const free = this.lapFree();
          if (this.rounds % 4 === 0 && free) { this.mode = 'lap'; this.t = 0; this.lapA = Math.atan2(this.dz - this.cz, this.dx - this.cx); this.lapLeft = TAU; this.lapPh = 0; }
          else if (this.rounds % 3 === 0) { this.mode = 'hop'; this.t = 0; }
          else { this.mode = 'ready'; this.t = 0; this.wait = 1 + Math.random() * 2.5; }
        }
        break;
      }
      case 'hop': {
        // il bondit autour d'elle ; elle tourne avec lui et rit
        const a = this.t * 2.2, r = 0.3;
        const tx = this.dx + Math.cos(a) * r, tz = this.dz + Math.sin(a) * r;
        this.gx = lerp(this.gx, tx, Math.min(1, dt * 6)); this.gz = lerp(this.gz, tz, Math.min(1, dt * 6));
        this.gh = this.yaw(-Math.sin(a), Math.cos(a));
        this.dogAnim('Hop');
        this.damFace(this.gx, this.gz, dt * 2);
        this.dPose = 'idle';
        if (this.t > 4) { this.mode = 'ready'; this.t = 0; this.wait = 1.5; }
        break;
      }
      case 'lap': {
        if (this.falls) {
          // chute d'eau : ils courent le long du bassin, d'un bout de l'arc à l'autre et retour, lui un peu devant
          this.lapPh += (RUN * 1.1 / (FALLS_LAP_R * FALLS_LAP_ARC)) * dt;
          const da = this.gap + FALLS_LAP_ARC * Math.sin(this.lapPh), ga = this.gap + FALLS_LAP_ARC * Math.sin(this.lapPh + 0.22);
          this.damGo(this.cx + Math.cos(da) * FALLS_LAP_R, this.cz + Math.sin(da) * FALLS_LAP_R, RUN * 1.3, dt);
          this.dogGo(this.cx + Math.cos(ga) * (FALLS_LAP_R + 0.22), this.cz + Math.sin(ga) * (FALLS_LAP_R + 0.22), DOG_RUN, dt);
          if (this.lapPh >= TAU) { this.mode = 'back'; this.t = 0; }
          break;
        }
        // ils font le tour de l'arbre en courant, lui un peu devant, côté extérieur
        const step = (RUN / LAP_R) * dt;
        this.lapA += step; this.lapLeft -= step;
        const tx = this.cx + Math.cos(this.lapA) * LAP_R, tz = this.cz + Math.sin(this.lapA) * LAP_R;
        this.damGo(tx, tz, RUN * 1.3, dt);
        const ga = this.lapA + 0.16, gr = LAP_R + 0.22;
        this.dogGo(this.cx + Math.cos(ga) * gr, this.cz + Math.sin(ga) * gr, DOG_RUN, dt);
        if (this.lapLeft <= 0) { this.mode = 'back'; this.t = 0; }
        break;
      }
      case 'back': {
        const a = this.damGo(sx, sz, WALK, dt);
        const fx = sx + Math.cos(this.gap) * 0.34, fz = sz + Math.sin(this.gap) * 0.34;
        if (this.dogGo(fx, fz, DOG_TROT, dt)) this.dogAnim('Sit');
        if (a) { this.mode = 'ready'; this.t = 0; this.wait = 1.2; }
        break;
      }
    }
  }

  /** Le tour de l'arbre : sous la couronne, toujours libre (l'emprise de l'arbre) */
  private lapFree() { return this.falls || LAP_R <= GIANT_R + 0.5; }

  /**
   * La chute d'eau vit : l'eau coule (l'heure des matériaux), son débit suit la saison du lagon (plus fort aux pluies), le
   * bassin prend la couleur des eaux de la saison, l'écume bouillonne au pied du voile, la bruine monte, l'arc-en-ciel s'y
   * montre le jour, les lucioles la nuit. Rien de tout cela loin de la caméra
   */
  private fallsUpdate(dt: number, season: SeasonState, night: boolean) {
    this.waterTime.value = (this.waterTime.value + dt) % 1000;
    const want = FLOW[season.index] ?? 1;
    this.flowU.value += (want - this.flowU.value) * Math.min(1, dt * 0.5);
    const flow = this.flowU.value;
    if (this.poolMat) this.poolMat.color.copy(season.water.shallow).lerp(season.water.deep, 0.25);
    const cam = this.camera?.position, far = !!cam && Math.hypot(cam.x - this.cx, cam.z - this.cz) > FAR;
    const { foam, mist, flies, bow } = this;
    if (!foam || !mist || !flies || !bow) return;
    // (la bruine ne se voit qu'au jour : la nuit, ses bouffées faisaient des bulles grises)
    foam.visible = !far;
    mist.visible = !far && !night;
    flies.visible = !far && night;
    bow.visible = !far && !night && flow > 0.75;
    if (far) return;
    const t = this.waterTime.value, sp = this.splashAt, d = this.dummy, cg = Math.cos(this.gap), sg = Math.sin(this.gap);
    // l'écume : des flocons qui bouillonnent en travers du pied du voile
    foam.count = Math.round(SPLASH_N * Math.min(1, 0.5 + flow * 0.4));
    for (let i = 0; i < foam.count; i++) {
      const w = (i / (SPLASH_N - 1) - 0.5) * (0.5 + 0.2 * flow), u = 0.08 + 0.12 * Math.sin(t * 2.3 + i * 1.7);
      const k = (0.05 + 0.03 * Math.sin(t * 7 + i * 2.1)) * (0.7 + 0.35 * flow);
      d.position.set(sp.x + cg * u - sg * w, sp.y + 0.02 + Math.abs(Math.sin(t * 5 + i)) * 0.05, sp.z + sg * u + cg * w);
      d.rotation.set(t * 2 + i, t + i, 0);
      d.scale.set(k * 1.3, k * 0.7, k);
      d.updateMatrix();
      foam.setMatrixAt(i, d.matrix);
    }
    foam.instanceMatrix.needsUpdate = true;
    // la bruine : des bouffées qui montent du pied, enflent et s'effacent (elles rentrent en rapetissant)
    mist.count = Math.round(MIST_N * Math.min(1, 0.4 + flow * 0.5));
    for (let i = 0; i < mist.count; i++) {
      const ph = (t * 0.22 + i / MIST_N) % 1, w = (hash2(i, 1, 221) - 0.5) * 0.8, u = 0.15 + 0.5 * ph;
      const k = (0.12 + 0.28 * ph) * Math.sin(Math.PI * ph) * (0.7 + 0.4 * flow);
      d.position.set(sp.x + cg * u - sg * w, sp.y + 0.1 + ph * 0.9, sp.z + sg * u + cg * w);
      d.rotation.set(0, i, 0);
      d.scale.setScalar(Math.max(0.001, k));
      d.updateMatrix();
      mist.setMatrixAt(i, d.matrix);
    }
    mist.instanceMatrix.needsUpdate = true;
    if (flies.visible) {
      // les lucioles : elles errent au-dessus du bassin et clignotent
      const pu = POOL_U;
      this.flyState.forEach((f, i) => {
        const a = f.a + t * 0.15 * (i % 2 ? 1 : -1), r = f.r + 0.15 * Math.sin(t * 0.7 + f.ph);
        const blink = Math.max(0, Math.sin(t * 2.2 + f.ph * 3));
        d.position.set(cg * pu + Math.cos(a) * r, f.y + 0.15 * Math.sin(t * 1.1 + f.ph), sg * pu + Math.sin(a) * r);
        d.rotation.set(0, 0, 0);
        d.scale.setScalar(0.006 + 0.012 * blink);
        d.updateMatrix();
        flies.setMatrixAt(i, d.matrix);
      });
      flies.instanceMatrix.needsUpdate = true;
    }
  }

  /** La balle quitte la main : vers la cible tirée au début du geste */
  private launch2() {
    const t = this.toy;
    t.fx = this.dx + Math.sin(this.dh) * 0.05; t.fz = this.dz + Math.cos(this.dh) * 0.05;
    t.x = t.fx; t.z = t.fz; t.t = 0; t.where = 'air';
  }

  /** Quelques feuilles tombent de la couronne, surtout à l'automne (aucune sous la neige) */
  private leavesUpdate(dt: number, season: SeasonState) {
    const want = season.snow > 0.5 ? 0 : Math.round(season.index === 2 ? 24 : 5);
    const cam = this.camera?.position;
    if (cam && Math.hypot(cam.x - this.cx, cam.z - this.cz) > FAR) { this.leaves.count = 0; return; }
    while (this.leafState.length < want) this.leafState.push(this.newLeaf(true));
    if (this.leafState.length > want) this.leafState.length = want;
    // chaque feuille garde la teinte d'un groupe de touffes de la couronne
    const giant = season.trees.giant.colors;
    this.leafState.forEach((l, i) => {
      l.y -= l.vy * dt;
      l.ph += dt * 1.6;
      l.x += Math.sin(l.ph) * dt * 0.25;
      l.z += Math.cos(l.ph * 0.7) * dt * 0.18;
      const g = this.world.hAt(l.x, l.z);
      if (l.y <= g + 0.01) this.leafState[i] = this.newLeaf(false);
      this.dummy.position.set(l.x, Math.max(l.y, g + 0.01), l.z);
      this.dummy.rotation.set(Math.sin(l.ph) * 0.9, l.spin + l.ph * 0.5, Math.cos(l.ph) * 0.6);
      this.dummy.updateMatrix();
      this.leaves.setMatrixAt(i, this.dummy.matrix);
      this.leaves.setColorAt(i, giant[l.slot]);
    });
    this.leaves.count = this.leafState.length;
    this.leaves.instanceMatrix.needsUpdate = true;
    if (this.leaves.instanceColor) this.leaves.instanceColor.needsUpdate = true;
  }

  private newLeaf(anyHeight: boolean) {
    const a = Math.random() * TAU, r = 0.8 + Math.random() * 2.6, top = this.by + 2.4 + Math.random() * 0.6, h = Math.random();
    // (le groupe de touffes d'où elle tombe, dans les mêmes parts que la couronne : `giantTreeGeo`)
    const slot = h < 0.4 ? 0 : h < 0.7 ? 1 : h < 0.9 ? 2 : 3;
    return { x: this.cx + Math.cos(a) * r, y: anyHeight ? this.by + 0.3 + Math.random() * 2.4 : top, z: this.cz + Math.sin(a) * r, vy: 0.22 + Math.random() * 0.15, ph: Math.random() * TAU, spin: Math.random() * TAU, slot };
  }
}

/** Tourne l'angle `a` vers `b` d'au plus `k` (radians) */
function turn(a: number, b: number, k: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + clamp(d, -k, k);
}
