import * as THREE from 'three';
import { paint, merge } from './battleUnits';
import { baseAgeOf, mahinaBase } from './hellBaseAges';
import { gateGeo, WALL_N, WALL_E, WALL_S, WALL_W } from './hellBase';

/**
 * Les murs de la base des Enfers, âge par âge : une case chacun, raccordés à leurs voisins (un nœud au centre de la case, un bras
 * vers chaque côté relié, jusqu'au bord : deux pans voisins se rejoignent sans couture). 1 Antiquité : pieux de bois pointus liés
 * de cordes ; 2 Médiéval : mur de pierre crénelé, contreforts, porte de bois cloutée sous une herse ; 3 Industriel : brique,
 * fil de fer barbelé, porte de fonte rivetée ; 4 Moderne : béton en L, projecteurs, porte métallique coulissante ; 5 Futuriste :
 * piliers blancs liserés de cyan reliés par un champ d'énergie, porte à champ de force qui s'efface. Mêmes emprise et hauteur
 * de porte (un peu au-dessus du mur) à chaque âge. Les formes sont gardées par (âge, voisinage) : une seule géométrie par cas
 */

export interface WallParts { solid: THREE.BufferGeometry; shine: THREE.BufferGeometry | null; field: THREE.BufferGeometry | null }
export interface GateParts extends WallParts {
  /** le battant (pièce à part, charnière en x = 0 de sa géométrie, qui s'étend vers +x sur 0,7) */
  leaf: THREE.BufferGeometry;
  /** le battant est un champ translucide (matériau d'énergie) */
  leafField: boolean;
  /** s'ouvre en coulissant le long du mur (au lieu de pivoter) */
  slide: boolean;
  /** s'ouvre en s'effaçant */
  fade: boolean;
}

const WOOD = 0x9a6a3c, DARKWOOD = 0x6a4426, TIP = 0xc89a6a, HEMP = 0xc8b078;
const STONE = 0x8a8590, STONE2 = 0x5e5a66, BRICK = 0xa4553a, IRON = 0x2a2a30, CAST = 0x4a4c56, CONCRETE = 0xc8cacc, CONCRETE2 = 0x9a9ca0;
const WHITE = 0xdfe6ee, CYAN = 0x40f0ff, WARM = 0xfff0b0;
/** Les côtés reliés, avec la rotation qui ramène un bras construit vers +x sur le côté voulu */
const DIRS: [number, number][] = [[WALL_N, Math.PI / 2], [WALL_E, 0], [WALL_S, -Math.PI / 2], [WALL_W, Math.PI]];

type Add = { solid: THREE.BufferGeometry[]; shine: THREE.BufferGeometry[]; field: THREE.BufferGeometry[] };
const shadeUp = (y: number) => 0.78 + y * 0.3;
/** Boîte dont le pied est en `y` ; cylindre de même (rt, rb : rayons haut, bas) */
const box = (l: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, c: number, rz = 0) => { l.push(paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y + h / 2, z), c, shadeUp)); };
const cyl = (l: THREE.BufferGeometry[], rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, c: number) => { l.push(paint(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), c, shadeUp)); };

/** Le nœud d'un mur : le poteau au centre de la case, à chaque angle et à chaque bout */
function node(a: number, o: Add) {
  const s = o.solid;
  if (a === 1) { cyl(s, 0.1, 0.115, 1.02, 6, 0, 0, 0, WOOD); s.push(paint(new THREE.ConeGeometry(0.1, 0.2, 6).translate(0, 1.12, 0), TIP)); cyl(s, 0.115, 0.115, 0.05, 6, 0, 0.3, 0, HEMP); }
  else if (a === 2) { box(s, 0.3, 0.78, 0.3, 0, 0, 0, STONE); box(s, 0.35, 0.06, 0.35, 0, 0.78, 0, STONE2); s.push(paint(new THREE.ConeGeometry(0.2, 0.2, 4).rotateY(Math.PI / 4).translate(0, 0.94, 0), 0x3a5a9a)); }
  else if (a === 3) { box(s, 0.26, 0.7, 0.26, 0, 0, 0, BRICK); box(s, 0.32, 0.06, 0.32, 0, 0.7, 0, STONE2); cyl(s, 0.05, 0.05, 0.08, 6, 0, 0.76, 0, IRON); }
  else if (a === 4) { cyl(s, 0.07, 0.085, 1.0, 6, 0, 0, 0, 0x8e9092); box(s, 0.22, 0.07, 0.14, 0, 1.0, 0, 0x4a4650); box(o.shine, 0.17, 0.03, 0.1, 0, 0.99, 0.0, WARM); }
  else { cyl(s, 0.06, 0.075, 1.0, 8, 0, 0, 0, WHITE); cyl(o.shine, 0.088, 0.088, 0.03, 8, 0, 0.08, 0, CYAN); cyl(o.shine, 0.088, 0.088, 0.03, 8, 0, 0.86, 0, CYAN); o.shine.push(paint(new THREE.SphereGeometry(0.06, 8, 6).translate(0, 1.04, 0), CYAN)); }
}

/** Le bras d'un mur vers +x (du centre de la case au bord, 0 à 0,5) */
function arm(a: number, side: number, o: Add) {
  const s = o.solid;
  if (a === 1) {
    for (let i = 1; i <= 2; i++) {
      const t = i * 0.2, h = 0.74 + ((side * 7 + i * 5) % 5) * 0.03;
      cyl(s, 0.075, 0.085, h, 6, t, 0, 0, WOOD);
      s.push(paint(new THREE.ConeGeometry(0.075, 0.17, 6).translate(t, h + 0.085, 0), TIP));
    }
    // les cordes qui lient les pieux (un tour à mi-hauteur et vers le haut)
    for (const y of [0.3, 0.62]) { box(s, 0.5, 0.035, 0.2, 0.25, y, 0, HEMP); }
    box(s, 0.5, 0.05, 0.045, 0.25, 0.18, 0.1, DARKWOOD);
  } else if (a === 2) {
    box(s, 0.5, 0.62, 0.22, 0.25, 0, 0, STONE);
    box(s, 0.5, 0.03, 0.225, 0.25, 0.3, 0, STONE2);
    for (const x of [0.08, 0.25, 0.42]) box(s, 0.1, 0.14, 0.26, x, 0.62, 0, STONE);
    box(s, 0.12, 0.5, 0.1, 0.3, 0, 0.15, STONE2);
  } else if (a === 3) {
    box(s, 0.5, 0.52, 0.2, 0.25, 0, 0, BRICK);
    for (const y of [0.13, 0.26, 0.39]) box(s, 0.5, 0.015, 0.205, 0.25, y, 0, 0x6a3424);
    box(s, 0.5, 0.05, 0.24, 0.25, 0.52, 0, STONE2);
    // le fil de fer barbelé : un piquet, deux fils, des barbes
    cyl(s, 0.02, 0.02, 0.34, 4, 0.25, 0.57, 0, IRON);
    for (const y of [0.74, 0.88]) {
      box(s, 0.5, 0.014, 0.014, 0.25, y, 0, IRON);
      for (let i = 0; i < 4; i++) box(s, 0.02, 0.05, 0.02, 0.07 + i * 0.12, y - 0.018, 0, IRON, 0.8);
    }
  } else if (a === 4) {
    // un élément de béton en L : la dalle debout et son patin
    box(s, 0.5, 0.85, 0.13, 0.25, 0, 0, CONCRETE);
    box(s, 0.5, 0.09, 0.34, 0.25, 0, 0.1, CONCRETE2);
    box(s, 0.5, 0.04, 0.16, 0.25, 0.85, 0, 0xaeb0b4);
    box(s, 0.012, 0.85, 0.135, 0.495, 0, 0, 0x6a6c70);
  } else {
    // le champ d'énergie entre deux piliers : rails blancs, liseré cyan, nappe translucide
    box(s, 0.5, 0.06, 0.1, 0.25, 0, 0, WHITE);
    box(s, 0.5, 0.035, 0.05, 0.25, 0.9, 0, WHITE);
    box(o.shine, 0.5, 0.014, 0.054, 0.25, 0.935, 0, CYAN);
    o.field.push(paint(new THREE.BoxGeometry(0.5, 0.8, 0.012).translate(0.25, 0.5, 0), CYAN));
  }
}

// ---------- Les murs d'une partie mahina (âges 1 et 2, voir hellBaseMahina.ts) : mêmes raccords, mêmes hauteurs ----------
const BASALT = 0x4a4744, BASALT_L = 0x6a6660, STAKE = 0x7c6448, TIP_D = 0x3a2a22, SENNIT = 0xc8a878, CARVED = 0x6b4a32, CARVED_D = 0x4a3324;
const RED = 0x9a3b26, RED_D = 0x6e2a1c, EARTH = 0x8a6a4a, GRASS = 0x6f8f4a, LASH_D = 0x1f1c1a, PLANK = 0x7c6448, NACRE = 0xece6e2, TAPA = 0xe9dcc0, TAPA_D = 0x7a3f22;
const rock = (l: THREE.BufferGeometry[], r: number, x: number, y: number, z: number, c: number, sy = 0.7) => { l.push(paint(new THREE.DodecahedronGeometry(r, 0).scale(1, sy, 1).translate(x, y, z), c, shadeUp)); };

/** Le nœud d'un mur mahina : un poteau sculpté sur son tas de basalte (1) ; au pā, le grand pieu à tête rouge sur la butte (2) */
function nodeMahina(a: number, o: Add) {
  const s = o.solid;
  if (a === 1) {
    for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; rock(s, 0.09, Math.cos(t) * 0.12, 0.05, Math.sin(t) * 0.12, i % 2 ? BASALT : BASALT_L); }
    cyl(s, 0.085, 0.1, 1.1, 6, 0, 0, 0, CARVED);
    for (const y of [0.3, 0.55, 0.8]) cyl(s, 0.1, 0.1, 0.04, 6, 0, y, 0, CARVED_D);
    cyl(s, 0.12, 0.09, 0.12, 6, 0, 1.1, 0, CARVED_D); s.push(paint(new THREE.ConeGeometry(0.1, 0.16, 6).translate(0, 1.3, 0), CARVED, shadeUp));
  } else {
    cyl(s, 0.3, 0.36, 0.3, 8, 0, 0, 0, EARTH); cyl(s, 0.29, 0.29, 0.02, 8, 0, 0.3, 0, GRASS);
    cyl(s, 0.075, 0.09, 1.25, 6, 0, 0.28, 0, STAKE);
    for (const y of [0.6, 0.95]) cyl(s, 0.095, 0.095, 0.035, 6, 0, y, 0, LASH_D);
    s.push(paint(new THREE.SphereGeometry(0.11, 7, 5).scale(1, 1.25, 1).translate(0, 1.62, 0), RED, shadeUp));
    for (const x of [-0.04, 0.04]) s.push(paint(new THREE.CircleGeometry(0.018, 6).translate(x, 1.65, 0.1), NACRE));
  }
}

/** Le bras d'un mur mahina vers +x : pied de basalte sec, pieux aux pointes durcies et leurs ligatures (1) ; au pā, le
 * remblai de terre en deux gradins herbus, la palissade dessus et ses deux lisses noires (2) */
function armMahina(a: number, side: number, o: Add) {
  const s = o.solid;
  if (a === 1) {
    box(s, 0.5, 0.16, 0.3, 0.25, 0, 0, BASALT);
    for (let i = 0; i < 4; i++) rock(s, 0.07 + ((side + i) % 3) * 0.012, 0.07 + i * 0.11, 0.17, ((i * 7 + side) % 3 - 1) * 0.06, i % 2 ? BASALT_L : BASALT);
    for (let i = 0; i < 3; i++) {
      const t = 0.12 + i * 0.15, h = 0.78 + ((side * 5 + i * 3) % 4) * 0.04;
      cyl(s, 0.055, 0.065, h, 5, t, 0.12, 0, STAKE);
      s.push(paint(new THREE.ConeGeometry(0.055, 0.16, 5).translate(t, 0.12 + h + 0.08, 0), TIP_D, shadeUp));
    }
    for (const y of [0.42, 0.76]) box(s, 0.5, 0.04, 0.15, 0.25, y, 0, SENNIT);
  } else {
    box(s, 0.5, 0.14, 0.62, 0.25, 0, 0, dark2(EARTH)); box(s, 0.5, 0.28, 0.44, 0.25, 0, 0, EARTH); box(s, 0.5, 0.02, 0.42, 0.25, 0.28, 0, GRASS); box(s, 0.5, 0.02, 0.1, 0.25, 0.14, 0.26, GRASS);
    for (let i = 0; i < 4; i++) {
      const t = 0.07 + i * 0.125, h = 0.66 + ((side * 3 + i * 5) % 4) * 0.035;
      cyl(s, 0.045, 0.055, h, 5, t, 0.28, -0.12, i % 2 ? STAKE : dark2(STAKE));
      s.push(paint(new THREE.ConeGeometry(0.045, 0.12, 5).translate(t, 0.28 + h + 0.06, -0.12), STAKE, shadeUp));
    }
    for (const y of [0.48, 0.78]) box(s, 0.5, 0.035, 0.035, 0.25, y, -0.07, LASH_D);
  }
}
const dark2 = (c: number) => new THREE.Color(c).multiplyScalar(0.8).getHex();

const wallCache = new Map<string, WallParts>();
/** Un pan de mur à un âge, selon ses côtés reliés (`mask` : WALL_N, E, S, W ; aucun : un court pan d'est en ouest) */
export function wallPartsAged(ageIn: number, mask: number): WallParts {
  const a = baseAgeOf(ageIn), m = mask & 15 ? mask & 15 : WALL_E | WALL_W, mh = mahinaBase(ageIn), key = `${mh ? 'm' : ''}${a}:${m}`;
  let p = wallCache.get(key);
  if (p) return p;
  const o: Add = { solid: [], shine: [], field: [] };
  (mh ? nodeMahina : node)(a, o);
  for (const [bit, rot] of DIRS) {
    if (!(m & bit)) continue;
    const arms: Add = { solid: [], shine: [], field: [] };
    (mh ? armMahina : arm)(a, bit, arms);
    for (const k of ['solid', 'shine', 'field'] as const) for (const g of arms[k]) o[k].push(g.rotateY(rot));
  }
  p = { solid: merge(o.solid), shine: o.shine.length ? merge(o.shine) : null, field: o.field.length ? merge(o.field) : null };
  wallCache.set(key, p);
  return p;
}

/**
 * La porte d'une partie mahina : deux piliers de basalte, le linteau sculpté et sa frise de tapa, un battant de perches liées
 * (1) ; au pā, la grande porte rouge sculptée (waharoa), ses têtes aux yeux de nacre, un battant de planches (2)
 */
function gateMahina(a: number): GateParts {
  const s: THREE.BufferGeometry[] = [], leaf: THREE.BufferGeometry[] = [], L = 0.7;
  if (a === 1) {
    for (const x of [-0.41, 0.41]) {
      for (let i = 0; i < 4; i++) box(s, 0.24 - (i % 2) * 0.03, 0.28, 0.3 - (i % 2) * 0.03, x, i * 0.28, 0, i % 2 ? BASALT_L : BASALT);
      rock(s, 0.12, x, 1.18, 0, BASALT, 0.6);
    }
    box(s, 1.06, 0.1, 0.16, 0, 1.06, 0, CARVED); box(s, 1.06, 0.03, 0.17, 0, 1.03, 0, CARVED_D);
    box(s, 0.62, 0.07, 0.02, 0, 0.96, -0.09, TAPA);
    for (let i = 0; i < 8; i++) s.push(paint(new THREE.CircleGeometry(0.03, 3).rotateZ(i % 2 ? Math.PI / 2 : -Math.PI / 2).rotateY(Math.PI).translate(-0.27 + i * 0.077, 0.995, -0.101), i % 2 ? TAPA_D : LASH_D));
    for (let i = 0; i < 6; i++) leaf.push(paint(new THREE.CylinderGeometry(0.045, 0.05, 0.86 + (i % 2) * 0.05, 5).translate(0.065 + i * 0.115, 0.47, 0), i % 2 ? STAKE : dark2(STAKE), shadeUp));
    for (const y of [0.24, 0.66]) leaf.push(paint(new THREE.BoxGeometry(L, 0.05, 0.03).translate(L / 2, y, 0.05), SENNIT));
    leaf.push(paint(new THREE.BoxGeometry(0.86, 0.045, 0.03).rotateZ(0.75).translate(L / 2, 0.45, 0.055), dark2(STAKE)));
  } else {
    for (const x of [-0.41, 0.41]) {
      box(s, 0.34, 0.24, 0.5, x, 0, 0, EARTH); box(s, 0.34, 0.02, 0.48, x, 0.24, 0, GRASS);
      box(s, 0.18, 1.4, 0.2, x, 0, 0, RED);
      for (const y of [0.4, 0.75, 1.05]) box(s, 0.2, 0.05, 0.22, x, y, 0, RED_D);
      s.push(paint(new THREE.SphereGeometry(0.12, 7, 5).scale(1, 1.3, 0.9).translate(x, 1.55, 0), RED_D, shadeUp));
      for (const e of [-0.04, 0.04]) s.push(paint(new THREE.CircleGeometry(0.02, 6).rotateY(Math.PI).translate(x + e, 1.58, -0.105), NACRE));
    }
    box(s, 1.06, 0.14, 0.18, 0, 1.2, 0, RED); box(s, 1.06, 0.04, 0.19, 0, 1.18, 0, RED_D);
    for (let i = 0; i < 7; i++) box(s, 0.04, 0.06, 0.02, -0.3 + i * 0.1, 1.24, -0.1, i % 2 ? NACRE : RED_D);
    s.push(paint(new THREE.SphereGeometry(0.1, 7, 5).scale(1, 1.2, 0.9).translate(0, 1.45, 0), RED_D, shadeUp));
    for (let i = 0; i < 5; i++) leaf.push(paint(new THREE.BoxGeometry(L / 5 - 0.012, 0.9 + (i % 2) * 0.04, 0.05).translate(0.07 + i * (L / 5), 0.49, 0), i % 2 ? PLANK : dark2(PLANK), shadeUp));
    leaf.push(paint(new THREE.BoxGeometry(L, 0.07, 0.04).translate(L / 2, 0.86, 0.045), RED));
    leaf.push(paint(new THREE.BoxGeometry(L, 0.05, 0.04).translate(L / 2, 0.25, 0.045), LASH_D));
  }
  return { solid: merge(s), leaf: merge(leaf), shine: null, field: null, leafField: false, slide: false, fade: false };
}

const gateCache = new Map<string, GateParts>();
/** Une porte à un âge (le mur d'est en ouest, fermée) : montants, battant à part, pièces lumineuses */
export function gatePartsAged(ageIn: number): GateParts {
  const a = baseAgeOf(ageIn), mh = mahinaBase(ageIn), key = `${mh ? 'm' : ''}${a}`;
  let g = gateCache.get(key);
  if (g) return g;
  if (mh) g = gateMahina(a);
  else if (a === 1) {
    const o = gateGeo();
    g = { solid: o.solid, leaf: o.leaf, shine: null, field: null, leafField: false, slide: false, fade: false };
  } else {
    const s: THREE.BufferGeometry[] = [], leaf: THREE.BufferGeometry[] = [], shine: THREE.BufferGeometry[] = [];
    const L = 0.7;
    if (a === 2) {
      for (const x of [-0.41, 0.41]) { box(s, 0.18, 1.15, 0.3, x, 0, 0, STONE); box(s, 0.22, 0.05, 0.34, x, 1.15, 0, STONE2); s.push(paint(new THREE.ConeGeometry(0.15, 0.2, 4).rotateY(Math.PI / 4).translate(x, 1.3, 0), 0x3a5a9a)); }
      box(s, 1, 0.14, 0.28, 0, 0.98, 0, STONE2);
      for (const x of [-0.24, 0, 0.24]) box(s, 0.1, 0.1, 0.3, x, 1.12, 0, STONE);
      // la herse relevée sous le linteau
      for (let i = -2; i <= 2; i++) box(s, 0.02, 0.2, 0.02, i * 0.14, 0.78, 0.1, IRON);
      box(s, 0.7, 0.02, 0.02, 0, 0.84, 0.1, IRON);
      // le battant : planches de bois, bandes de fer, clous
      for (let i = 0; i < 5; i++) box(leaf, L / 5 - 0.012, 0.72, 0.05, 0.07 + i * (L / 5), 0.04, 0, WOOD);
      for (const y of [0.18, 0.5]) box(leaf, L, 0.06, 0.04, L / 2, y, 0.045, IRON);
      for (const y of [0.21, 0.53]) for (let i = 0; i < 5; i++) leaf.push(paint(new THREE.SphereGeometry(0.022, 5, 4).translate(0.07 + i * 0.14, y, 0.07), 0x1a1a1e));
    } else if (a === 3) {
      for (const x of [-0.41, 0.41]) { box(s, 0.2, 1.1, 0.26, x, 0, 0, BRICK); box(s, 0.25, 0.06, 0.3, x, 1.1, 0, STONE2); cyl(s, 0.06, 0.06, 0.1, 6, x, 1.16, 0, IRON); }
      box(s, 1, 0.1, 0.14, 0, 1.0, 0, CAST);
      for (let i = -3; i <= 3; i++) s.push(paint(new THREE.SphereGeometry(0.02, 5, 4).translate(i * 0.13, 1.05, 0.075), IRON));
      for (let i = 0; i < 5; i++) box(leaf, L / 5 - 0.01, 0.84, 0.05, 0.07 + i * (L / 5), 0.04, 0, CAST);
      for (const y of [0.16, 0.46, 0.78]) { box(leaf, L, 0.06, 0.04, L / 2, y, 0.045, IRON); for (let i = 0; i < 5; i++) leaf.push(paint(new THREE.SphereGeometry(0.02, 5, 4).translate(0.07 + i * 0.14, y + 0.03, 0.068), 0x16161a)); }
      leaf.push(paint(new THREE.BoxGeometry(0.86, 0.05, 0.04).rotateZ(0.7).translate(L / 2, 0.46, 0.05), IRON));
    } else if (a === 4) {
      for (const x of [-0.41, 0.41]) { box(s, 0.16, 1.2, 0.22, x, 0, 0, CONCRETE); box(s, 0.2, 0.07, 0.16, x, 1.2, 0, 0x4a4650); box(shine, 0.14, 0.03, 0.1, x, 1.19, 0, WARM); }
      box(s, 1, 0.04, 0.06, 0, 0, 0.17, 0x4a4650);
      box(s, 1, 0.08, 0.16, 0, 1.0, 0, CONCRETE2);
      // le panneau de métal qui coulisse devant le mur : lames horizontales
      box(leaf, L, 0.84, 0.05, L / 2, 0.04, 0, 0x8e9aa8);
      for (const y of [0.12, 0.32, 0.52, 0.72]) box(leaf, L, 0.035, 0.06, L / 2, y, 0, 0x5a6270);
      box(leaf, 0.04, 0.84, 0.07, L - 0.02, 0.04, 0, 0xe0b030);
    } else {
      for (const x of [-0.41, 0.41]) {
        cyl(s, 0.07, 0.085, 1.25, 8, x, 0, 0, WHITE);
        cyl(shine, 0.098, 0.098, 0.03, 8, x, 0.08, 0, CYAN); cyl(shine, 0.098, 0.098, 0.03, 8, x, 1.0, 0, CYAN);
        shine.push(paint(new THREE.SphereGeometry(0.065, 8, 6).translate(x, 1.29, 0), CYAN));
      }
      box(shine, 1, 0.02, 0.03, 0, 1.22, 0, CYAN);
      box(s, 0.74, 0.04, 0.1, 0, 0, 0, WHITE);
      leaf.push(paint(new THREE.BoxGeometry(L, 1.02, 0.014).translate(L / 2, 0.58, 0), CYAN));
    }
    g = { solid: merge(s), leaf: merge(leaf), shine: shine.length ? merge(shine) : null, field: null, leafField: a === 5, slide: a === 4, fade: a === 5 };
  }
  gateCache.set(key, g);
  return g;
}
