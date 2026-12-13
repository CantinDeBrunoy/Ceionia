import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2, smoothstep, lerp } from '../core/rng';
import { GIANT_R } from '../world/world';
import { NOTCH_R } from '../world/giantTree';
import { fernShape } from './treeShapes';
import { paint, flat, clump, limb, knob } from './giantShapes';

/**
 * La chute d'eau des Mahina, à la place du grand camphrier dans une partie mahina (`GiantTreeView`, doc : `docs/grand-arbre.md`).
 * Même place, même emprise (`GIANT_R`), mêmes règles : seuls les dessins changent.
 *
 * Une falaise de basalte en orgues (colonnes hexagonales serrées, en gradins, moussues dessus) ferme l'arrière en arc de
 * cercle, à l'opposé de la trouée où joue Damaris. La rivière arrive sur le dessus dans une encoche, tombe en un grand voile
 * et un filet de côté qui saute une marche, dans un bassin rond cerclé de rochers moussus. Le trop-plein file en ruisseau
 * et se perd entre les pierres. Fougères arborescentes, cocotiers et touffes de feuillage sur la falaise, lianes fleuries
 * qui pendent, hibiscus et tiaré au bord de l'eau. L'eau s'anime dans le jeu (`fallsWaterMat`) : stries qui descendent,
 * rides du bassin, écume et embruns, et un arc-en-ciel dans la bruine le jour
 */

const TAU = Math.PI * 2;


/** Hauteur de la falaise au droit de la chute (le camphrier en fait 6,5 avec sa couronne) */
export const CLIFF_H = 3.3;
/**
 * La chute des Mahina (pas celle des Septi, dans un lac) : une falaise moins haute, adossée à une colline boisée qui redescend
 * jusqu'à l'herbe (retour de l'auteur, 12 déc. 2026 : la falaise seule, posée dans une prairie plate, sortait de nulle part)
 */
export const HILL_K = 0.72;
/** Rayon du pied de la falaise (sa première rangée de colonnes), demi-ouverture de son arc autour de l'arrière */
const CLIFF_R = 1.75, ARC = 1.42;
/** Le bassin : son centre (en arrière du centre, vers la falaise) et son rayon */
export const POOL_U = -0.55, POOL_R = 1.36;
/** Le pied du grand voile : où l'eau frappe le bassin (u, en arrière du centre) */
export const SPLASH_U = -1.62;
/** Damaris court le long du bassin à ce rayon, d'un bout de l'arc à l'autre */
export const FALLS_LAP_R = 2.55, FALLS_LAP_ARC = 1.15;

const BASALT = new THREE.Color(0x56575f), BASALT_DARK = new THREE.Color(0x42434a), BASALT_LIGHT = new THREE.Color(0x707179), WET = new THREE.Color(0x33393f), LICHEN = new THREE.Color(0x8a8f6e);
const MOSS = new THREE.Color(0x5f8a34), MOSS_DARK = new THREE.Color(0x456b28), STONE = new THREE.Color(0x6e6c68), SAND = new THREE.Color(0xc9b994);
const FERN_TRUNK = new THREE.Color(0x4a3426), FERN_TRUNK_LIGHT = new THREE.Color(0x6b4e38), PALM = new THREE.Color(0x8c7a60), PALM_DARK = new THREE.Color(0x6e5e48);
const VINE = new THREE.Color(0x3c6626), HIBISCUS = new THREE.Color(0xe0453c), PINK = new THREE.Color(0xec7fa0), TIARE = new THREE.Color(0xf6f1e2), HEART = new THREE.Color(0xf2c640);
const COCO = new THREE.Color(0x6a7a2e), HELICONIA = new THREE.Color(0xe8572a), HELI_TIP = new THREE.Color(0xf2c23a), HELI_LEAF = new THREE.Color(0x4f8a34);

/** Ce que construit la chute d'eau */
export interface FallsGeo {
  /** basalte, rochers, troncs, lianes, fleurs (couleurs par face) */
  rock: THREE.BufferGeometry;
  /** feuillage, par groupe de touffes (la palette `trees.giant`, comme la couronne du camphrier) */
  greens: THREE.BufferGeometry[];
  /** frondes des fougères (teinte des fougères de la saison) */
  ferns: THREE.BufferGeometry;
  /** l'eau qui coule : voile, filet, rivière du dessus, ruisseau (attribut `flowUv` : travers, longueur parcourue) */
  falls: THREE.BufferGeometry;
  /** le miroir du bassin (attribut `flowUv` : position autour du pied de la chute) */
  pool: THREE.BufferGeometry;
  /** hauteur du bassin (relative au pied) */
  poolY: number;
  /** où Damaris s'assied le soir, au bord du bassin, dans la trouée */
  seatR: number;
}

/** Un ruban d'eau le long d'une ligne (largeur par point, à plat en travers) : grille indexée, `flowUv` = (travers, longueur) */
function ribbon(pts: THREE.Vector3[], widths: number[], side: THREE.Vector3, across = 3, tint = 1) {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  let len = 0;
  pts.forEach((p, i) => {
    if (i) len += p.distanceTo(pts[i - 1]);
    for (let j = 0; j <= across; j++) {
      const t = j / across, w = (t - 0.5) * widths[i];
      pos.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
      uv.push(t, len);
      // (les bords un peu plus bleus, le cœur blanc d'écume)
      const e = 0.8 + 0.2 * Math.sin(Math.PI * t);
      col.push(e * 0.86 * tint, e * 0.95 * lerp(1, tint, 0.5), e);
    }
  });
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j, b = a + across + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('flowUv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * La chute d'eau, centrée en (0, 0, 0) comme le camphrier ; `ground(x, z)` donne le sol relatif au pied, `gap` l'angle de
 * la trouée (Damaris y joue, la falaise lui tourne le dos). `lake` : elle tombe dans un lac dont l'eau est au niveau du pied
 * (l'île des Septi) : ni bassin de sable, ni trop-plein, ni pierre où s'asseoir ; `pool` n'est plus que l'écume.
 * `born` : la chute née du relief d'une nouvelle partie mahina (`fallsFrame`) : la falaise a la hauteur de la marche de la
 * vallée (`k`, part de `CLIFF_H`), la rivière d'amont arrive toujours par le bord de l'emprise, le ruisseau part du côté
 * `side`, à `out` radians de la trouée, et file jusqu'au bord, où le torrent du relief le prend
 */
export function giantFallsGeo(ground: (x: number, z: number) => number, gap: number, seed = 7, lake = false, born: { k: number; side: number; out: number } | null = null): FallsGeo {
  const rock: THREE.BufferGeometry[] = [], ferns: THREE.BufferGeometry[] = [], falls: THREE.BufferGeometry[] = [];
  const greens: THREE.BufferGeometry[][] = [[], [], [], []];
  const fx = Math.cos(gap), fz = Math.sin(gap), sx = -fz, sz = fx, mw = born?.side ?? 1;
  /** le point (u en avant vers la trouée, w de côté, du côté du ruisseau), à la hauteur y */
  const at = (u: number, w: number, y = 0) => new THREE.Vector3(u * fx + w * mw * sx, y, u * fz + w * mw * sz);
  const gAt = (u: number, w: number, dy = 0) => { const p = at(u, w); p.y = ground(p.x, p.z) + dy; return p; };
  const back = gap + Math.PI;
  const side = new THREE.Vector3(sx, 0, sz);

  // ---- la falaise : des orgues de basalte en rangées concentriques, la plus haute au droit de la chute ----
  // (le haut s'abaisse vers les bouts de l'arc ; une encoche au milieu, où passe la rivière ; la première rangée est une
  // marche basse, absente là où tombe le grand voile ; les dernières descendent en talus vers l'arrière)
  const ROWS = [
    { r: CLIFF_R, k: 0.5 },
    { r: CLIFF_R + 0.32, k: 0.93 },
    { r: CLIFF_R + 0.64, k: 1 },
    { r: CLIFF_R + 0.96, k: 0.97 },
    { r: CLIFF_R + 1.26, k: 0.72 },
    { r: CLIFF_R + 1.52, k: 0.4 },
  ];
  const hk = lake ? 1 : born ? born.k : HILL_K;
  const topAt = (d: number) => hk * CLIFF_H * (1 - 0.6 * smoothstep(0.45, ARC, Math.abs(d))) - 0.24 * (1 - smoothstep(0.06, 0.2, Math.abs(d)));
  ROWS.forEach((row, ri) => {
    const n = Math.round((2 * ARC * row.r) / 0.34);
    for (let i = 0; i <= n; i++) {
      const d = -ARC + (2 * ARC * i) / n + 0.04 * (hash2(i, ri, seed + 3) - 0.5);
      if (ri === 0 && Math.abs(d) < 0.3) continue;
      // (les bouts de l'arc s'arrondissent : les rangées du fond n'y vont pas)
      if (Math.abs(d) > ARC - ri * 0.06) continue;
      const a = back + d, rr = row.r + 0.05 * (hash2(i, ri, seed + 5) - 0.5), x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const base = ground(x, z) - 0.12, h = Math.max(0.25, topAt(d) * row.k * (0.93 + 0.12 * hash2(i, ri, seed + 7)) - base);
      const cr = 0.17 + 0.03 * hash2(i, ri, seed + 9);
      const wet = Math.abs(d) < 0.32 && ri <= 2;
      const g = new THREE.CylinderGeometry(cr, cr * 1.03, h, 6, 1).rotateY(hash2(i, ri, seed + 11) * 1.05).translate(x, base + h / 2, z);
      rock.push(paint(flat(g), (cx, cy, cz, ny, f) => {
        const hh = hash2(f, i * 7 + ri, seed + 13);
        if (ny > 0.6) {
          // le dessus des colonnes : moussu, surtout loin de la chute
          return hh < 0.75 && !(wet && ri < 2) ? (hh < 0.4 ? MOSS : MOSS_DARK) : BASALT_LIGHT;
        }
        const c = wet ? WET : hh < 0.25 ? BASALT_DARK : hh > 0.9 ? LICHEN : hh > 0.78 ? BASALT_LIGHT : BASALT;
        // (des traînées de mousse au pied des colonnes)
        return cy < base + 0.35 && hh > 0.55 && !wet ? MOSS_DARK : c;
      }));
    }
  });
  // le talus de l'arrière : de grosses masses moussues qui ferment la silhouette derrière les orgues
  for (let i = 0; i < 5; i++) {
    const d = (i - 2) * 0.5, a = back + d, R = CLIFF_R + 1.45, x = Math.cos(a) * R, z = Math.sin(a) * R;
    const s = 0.75 - 0.08 * Math.abs(i - 2);
    rock.push(paint(flat(new THREE.IcosahedronGeometry(1, 0).scale(s, topAt(d) * 0.55, s * 0.8).rotateY(a).translate(x, ground(x, z), z)), (_x, _y, _z, ny, f) => (ny > 0.3 ? (hash2(f, i, 15) < 0.6 ? MOSS_DARK : MOSS) : BASALT_DARK)));
  }

  const hillPalms: [THREE.Vector3, number, number, number][] = [];
  /** le haut de la rivière, dans l'encoche de la falaise */
  const riverY = topAt(0) - 0.02;
  // (la chute née du relief : pas de colline, c'est l'épaulement du vrai relief qui porte la falaise, `carveFalls`)
  if (!lake && !born) {
    // la colline : un dôme moussu derrière les orgues, qui redescend jusqu'au sol (et s'enfonce dans une vraie pente de l'île),
    // creusé d'une rigole où coule la rivière ; de la jungle et des cocotiers dessus
    const UC = -2.45, RU = 1.42, RW = 2.5, H = topAt(0) * 1.02, g0 = born ? 0 : ground(at(UC, 0).x, at(UC, 0).z);
    /** la hauteur de la colline à la distance r (0 au sommet, 1 au pied) : un haut arrondi, un pied qui s'étale en pente douce */
    const prof = (r: number) => H * (1 - smoothstep(0.3, 1, r));
    const dome = new THREE.SphereGeometry(1, 28, 7, 0, TAU, 0, Math.PI / 2), pa = dome.attributes.position;
    for (let k = 0; k < pa.count; k++) {
      const u = UC + pa.getZ(k) * RU, w = pa.getX(k) * RW, q = at(u, w), y = pa.getY(k);
      let h = y > 0.02 ? g0 + prof(Math.sqrt(Math.max(0, 1 - y * y))) : ground(q.x, q.z) - 0.1;
      // (la rigole : sous la rivière, du flanc de la colline jusqu'à l'encoche)
      if (y > 0.02 && u > -3.35 && Math.abs(w) < 0.6) h = Math.min(h, riverY - 0.08);
      pa.setXYZ(k, q.x, h + 0.04 * Math.sin(k * 1.7), q.z);
    }
    rock.push(paint(flat(dome), (_x, cy, _z, ny, f) => (ny < 0.25 && cy > g0 + 0.6 ? (hash2(f, 3, 19) < 0.5 ? BASALT_DARK : BASALT) : hash2(f, 5, 21) < 0.55 ? MOSS : MOSS_DARK)));
    // la source : des pierres mouillées autour de l'eau qui sort du flanc
    for (let i = 0; i < 4; i++) {
      const p = at(-3.3 + 0.08 * (i % 2), (i - 1.5) * 0.28, riverY + 0.02), s2 = 0.16 + 0.06 * hash2(i, seed, 307);
      rock.push(paint(flat(new THREE.IcosahedronGeometry(s2, 0).scale(1, 0.7, 1).rotateY(i * 1.3).translate(p.x, p.y, p.z)), (_x, _y, _z, ny) => (ny > 0.4 ? MOSS_DARK : WET)));
    }
    for (let i = 0; i < 26; i++) {
      const t = hash2(i, seed, 301) * TAU, r = 0.25 + 0.7 * Math.sqrt(hash2(i, seed, 303));
      const uu = Math.cos(t) * r, ww = Math.sin(t) * r;
      if (UC + uu * RU > -1.9 && Math.abs(ww * RW) < 1.0) continue;
      if (Math.abs(ww * RW) < 0.7) continue;
      const q = at(UC + uu * RU, ww * RW), y = g0 + prof(r), sz = 0.4 + 0.3 * hash2(i, seed, 305);
      // (dans l'emprise du grand arbre)
      if (Math.hypot(q.x, q.z) + sz * 1.25 > GIANT_R + 0.5) continue;
      greens[i % 4].push(clump(sz * 1.2, sz * 0.8, q.x, Math.max(y, ground(q.x, q.z)) + sz * 0.2, q.z, i * 2.3 + seed));
    }
    for (const [uu, ww, h, k] of [[0.1, -0.38, 1.5, 11], [0.25, 0.36, 1.35, 12], [-0.3, 0.3, 1.6, 13]] as [number, number, number, number][]) {
      const r = Math.hypot(uu, ww), q = at(UC + uu * RU, ww * RW);
      q.y = Math.max(g0 + prof(r), ground(q.x, q.z));
      hillPalms.push([q, h, gap + k, k]);
    }
  }

  // ---- l'eau ----
  const lipU = -(CLIFF_R + 0.32 - 0.19), topY = riverY, poolY = lake ? 0.04 : ground(at(POOL_U, 0).x, at(POOL_U, 0).z) + 0.05;
  // la rivière du dessus, dans l'encoche, qui arrive de l'arrière
  {
    // (adossée à une vraie pente de l'île, elle la descend d'abord : elle suit le sol tant qu'il est plus haut que l'encoche)
    const over = (u: number, w: number, dy: number) => { const p = at(u, w); p.y = lake ? topY + dy : Math.max(topY + dy, ground(p.x, p.z) + 0.05); return p; };
    const pts = [over(-3.2, 0.05, 0.04), over(-2.6, -0.04, 0.02), over(-2.1, 0.02, 0.01), at(lipU - 0.04, 0, topY)], ws = [0.26, 0.32, 0.36, 0.42];
    if (!lake && (born || ground(at(-3.75, 0).x, at(-3.75, 0).z) + 0.05 > topY + 0.1)) { pts.unshift(over(-NOTCH_R, born ? 0 : -0.06, 0.06)); ws.unshift(0.22); }
    falls.push(ribbon(pts, ws, side, 2));
  }
  // le grand voile : il passe la lèvre, s'écarte un peu de la paroi, s'élargit en tombant
  {
    const pts: THREE.Vector3[] = [], ws: number[] = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9, u = lipU + 0.04 + 0.2 * Math.sqrt(t) + 0.02 * t;
      pts.push(at(u, 0, lerp(topY, poolY, t * t * 0.25 + t * 0.75)));
      ws.push(0.44 + 0.2 * t);
    }
    falls.push(ribbon(pts, ws, side, 4));
  }
  // le filet de côté : il quitte le haut plus bas, saute la marche, rejoint le bassin
  {
    const d = 0.5, a = back + d, R1 = CLIFF_R + 0.32 - 0.19, R0 = CLIFF_R - 0.2;
    const y1 = topAt(d) * 0.93 - 0.02, y0 = topAt(d) * 0.5 - 0.02;
    const dir = (r: number, y: number) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const pts = [dir(R1 + 0.1, y1 + 0.02), dir(R1 - 0.02, y1), dir(R1 - 0.1, lerp(y1, y0, 0.5)), dir(R0 + 0.15, y0 + 0.02), dir(R0 - 0.05, y0 - 0.02), dir(R0 - 0.14, lerp(y0, poolY, 0.5)), dir(R0 - 0.18, poolY)];
    const sd = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    falls.push(ribbon(pts, [0.12, 0.13, 0.14, 0.15, 0.15, 0.17, 0.19], sd, 2));
  }
  // le trop-plein : un ruisseau qui part du bassin vers un côté et se perd entre les pierres
  const brook: THREE.Vector3[] = [], bw: number[] = [];
  // (la chute née du relief : le ruisseau file jusqu'au bord de l'emprise, où le torrent du relief le prend)
  const bu = born ? NOTCH_R * Math.cos(born.out) : 0.45, bwEnd = born ? NOTCH_R * Math.sin(born.out) : 2.75;
  for (let k = 0; k <= 7; k++) {
    const t = k / 7, u = lerp(POOL_U + 0.5, bu, t) + 0.12 * Math.sin(t * 7.5) * (born ? 1 - t : 1), w = lerp(POOL_R - 0.2, bwEnd, t);
    brook.push(gAt(u, w, 0.035 - 0.01 * t));
    bw.push(lerp(0.28, 0.1, t));
  }
  if (!lake) {
    const dx = brook[7].x - brook[0].x, dz = brook[7].z - brook[0].z, l = Math.hypot(dx, dz);
    falls.push(ribbon(brook, bw, new THREE.Vector3(-dz / l, 0, dx / l), 2, 0.72));
    // des pierres de gué en travers du ruisseau, là où Damaris le saute en courant
    for (const [t, o] of [[0.55, -0.16], [0.6, 0.02], [0.66, 0.18]] as [number, number][]) {
      const k = Math.round(t * 7), p = brook[k].clone().addScaledVector(new THREE.Vector3(-dz / l, 0, dx / l), o);
      rock.push(paint(flat(new THREE.CylinderGeometry(0.075, 0.09, 0.06, 6).rotateY(k).translate(p.x, p.y + 0.01, p.z)), (_x, _y, _z, ny) => (ny > 0.5 ? STONE.clone().multiplyScalar(1.12) : STONE)));
    }
  }

  // le miroir du bassin : un disque un peu irrégulier, le cœur plus sombre (profond) ; `flowUv` part du pied de la chute
  const pool = (() => {
    const SEG = 28, pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
    const c = at(POOL_U, 0, poolY), sp = at(SPLASH_U, 0);
    const push = (x: number, z: number, k: number) => { pos.push(x, poolY, z); uv.push(x - sp.x, z - sp.z); col.push(k, k, k); };
    push(c.x, c.z, 0.55);
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * TAU, r = POOL_R * (0.97 + 0.06 * hash2(i, seed, 121));
      for (const [f, k] of [[0.55, 0.72], [1, 1]] as [number, number][]) push(c.x + Math.cos(a) * r * f, c.z + Math.sin(a) * r * f, k);
    }
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG, a0 = 1 + i * 2, a1 = 1 + j * 2;
      idx.push(0, a1, a0, a0, a1, a1 + 1, a0, a1 + 1, a0 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('flowUv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();
  // le fond du bassin qui se devine au bord : une grève de sable et de galets sous l'eau claire
  if (!lake) rock.push(paint(flat(new THREE.CylinderGeometry(POOL_R * 1.04, POOL_R * 0.9, 0.12, 20, 1).translate(at(POOL_U, 0).x, poolY - 0.075, at(POOL_U, 0).z)), (_x, _y, _z, ny, f) => (ny > 0.5 ? SAND : hash2(f, 3, 5) < 0.5 ? STONE : SAND)));

  // ---- les rochers moussus du bord, et la pierre plate où Damaris s'assied ----
  const seatR = POOL_U + POOL_R + 0.22;
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * TAU + 0.15 * (hash2(i, seed, 131) - 0.5);
    // (pas contre la falaise, pas devant la pierre plate de Damaris, pas sur le ruisseau)
    const ox = Math.cos(a) * POOL_R, oz = Math.sin(a) * POOL_R, u = POOL_U + ox;
    if (u < -1.55 || (Math.abs(oz) < 0.4 && ox > 0) || (oz > 1.05 && ox > 0.25 && ox < 0.85)) continue;
    const s = 0.11 + 0.12 * hash2(i, seed, 133), p = gAt(u + Math.cos(a) * 0.08, oz + Math.sin(a) * 0.08);
    rock.push(paint(flat(new THREE.IcosahedronGeometry(s, hash2(i, seed, 135) < 0.3 ? 1 : 0).scale(1.3, 0.7, 1).rotateY(i * 1.3).translate(p.x, Math.max(p.y, poolY) + s * 0.2, p.z)), (_x, _y, _z, ny, f) => (ny > 0.4 && hash2(f, i, 137) < 0.85 ? (hash2(f, i, 139) < 0.5 ? MOSS : MOSS_DARK) : STONE)));
  }
  if (!lake) {
    const p = gAt(seatR + 0.02, 0);
    rock.push(paint(flat(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 7).scale(1.2, 1, 0.9).rotateY(gap).translate(p.x, p.y + 0.01, p.z)), (_x, _y, _z, ny) => (ny > 0.5 ? STONE.clone().multiplyScalar(1.15) : STONE)));
  }
  // des galets au bout du ruisseau, où il se perd
  for (let i = 0; i < (lake || born ? 0 : 6); i++) {
    const p = gAt(0.42 + 0.18 * (hash2(i, seed, 141) - 0.5), 2.8 + 0.25 * (hash2(i, seed, 143) - 0.3)), s = 0.06 + 0.06 * hash2(i, seed, 145);
    rock.push(paint(flat(new THREE.IcosahedronGeometry(s, 0).scale(1.3, 0.7, 1).rotateY(i * 2).translate(p.x, p.y + s * 0.25, p.z)), (_x, _y, _z, ny, f) => (ny > 0.5 && hash2(f, i, 147) < 0.6 ? MOSS : STONE)));
  }

  // ---- la végétation ----
  const fern = fernShape();
  /** une fougère arborescente : tronc fibreux un peu courbe, couronne de grandes frondes, une crosse qui se déroule */
  const treeFern = (p: THREE.Vector3, h: number, i: number) => {
    const lean = 0.12 * (hash2(i, seed, 151) - 0.5), la = hash2(i, seed, 153) * TAU;
    const mid = new THREE.Vector3(p.x + Math.cos(la) * lean * 0.5, p.y + h * 0.5, p.z + Math.sin(la) * lean * 0.5);
    const top = new THREE.Vector3(p.x + Math.cos(la) * lean, p.y + h, p.z + Math.sin(la) * lean);
    const bc = (_x: number, _y: number, _z: number, _n: number, f: number) => (hash2(f, i, 155) < 0.35 ? FERN_TRUNK_LIGHT : FERN_TRUNK);
    rock.push(limb(p, mid, 0.075, 0.06, 6, bc), limb(mid, top, 0.06, 0.055, 6, bc), knob(0.08, top, 0.7, bc));
    const k = 6.5 + 2 * hash2(i, seed, 157);
    ferns.push(fern.clone().scale(k, k * 0.95, k).rotateY(i * 1.3).translate(top.x, top.y - 0.04, top.z));
    ferns.push(fern.clone().scale(k * 0.7, k * 1.3, k * 0.7).rotateY(i * 1.3 + 0.5).translate(top.x, top.y + 0.02, top.z));
  };
  /** un cocotier : stipe annelé courbé vers la trouée, bouquet de palmes qui retombent, noix */
  const palm = (p: THREE.Vector3, h: number, toward: number, i: number) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 3; k++) {
      const t = k / 3, bend = 0.35 * t * t;
      pts.push(new THREE.Vector3(p.x + Math.cos(toward) * bend, p.y + h * t, p.z + Math.sin(toward) * bend));
    }
    for (let k = 0; k < 3; k++) rock.push(limb(pts[k], pts[k + 1], 0.06 - k * 0.01, 0.05 - k * 0.01, 6, (_x, cy, _z, _n, f) => ((Math.floor(cy * 9) + f) % 3 === 0 ? PALM_DARK : PALM)));
    const c = pts[3];
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * TAU + i, L = 0.7 + 0.15 * hash2(j, i, 161), ca = Math.cos(a), sa = Math.sin(a);
      const pos: number[] = [];
      const fr = (t: number, s: number): [number, number, number] => {
        const d = L * t, w = 0.11 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * s, y = 0.22 * t - 0.62 * t * t - Math.abs(w) * 0.4;
        return [c.x + ca * d - sa * w, c.y + y, c.z + sa * d + ca * w];
      };
      for (let k = 0; k < 3; k++) {
        const t0 = k / 3, t1 = (k + 1) / 3;
        for (const s of [-1, 1]) {
          const a0 = fr(t0, 0), a1 = fr(t1, 0), e0 = fr(t0, s), e1 = fr(t1, s);
          pos.push(...(s > 0 ? [...a0, ...e0, ...a1, ...a1, ...e0, ...e1] : [...a0, ...a1, ...e0, ...a1, ...e1, ...e0]));
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      greens[j % 2 ? 1 : 0].push(paint(g, (_x, _y, _z, ny, f) => (0.78 + 0.2 * Math.abs(ny)) * (0.92 + 0.12 * hash2(f, j, 163))));
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 2.1 + i;
      rock.push(paint(flat(new THREE.IcosahedronGeometry(0.05, 0).translate(c.x + Math.cos(a) * 0.07, c.y - 0.07, c.z + Math.sin(a) * 0.07)), () => COCO));
    }
  };
  /** une fleur : quelques pétales (une boule à facettes) et son cœur */
  const flower = (p: THREE.Vector3, c: THREE.Color, s: number, i: number) => {
    rock.push(paint(flat(new THREE.IcosahedronGeometry(s, 0).scale(1, 0.55, 1).rotateY(i).translate(p.x, p.y, p.z)), () => c));
    if (c !== TIARE) rock.push(paint(flat(new THREE.OctahedronGeometry(s * 0.35, 0).translate(p.x, p.y + s * 0.4, p.z)), () => HEART));
  };

  for (const [q, h, t, k] of hillPalms) palm(q, h, t, k);
  // fougères arborescentes : de part et d'autre du bassin, et sur la falaise
  const fernSpots: [number, number, number][] = [[-0.6, -2.05, 1.55], [-0.2, 2.15, 1.9], [0.45, -1.75, 1.25], [-1.3, 2.0, 1.4], [-1.25, -2.15, 1.7]];
  // (la chute née du relief : deux fougères seulement, plus petites, la falaise se voit)
  fernSpots.forEach(([u, w, h], i) => { if (!born || i === 1 || i === 4) treeFern(gAt(u, w, -0.02), born ? h * 0.75 : h, i); });
  // sur le haut de la falaise : fougères, cocotiers, touffes de feuillage
  const onTop = (d: number, r: number) => { const a = back + d, x = Math.cos(a) * r, z = Math.sin(a) * r; return new THREE.Vector3(x, Math.max(topAt(d) * 0.97, born ? ground(x, z) : -Infinity), z); };
  if (!born) {
    treeFern(onTop(-0.55, CLIFF_R + 0.7), 1.1, 7);
    treeFern(onTop(0.75, CLIFF_R + 0.8), 0.95, 8);
  }
  // (la chute née du relief : un bouquet d'arbres sur la falaise la ferait paraître posée là ; la forêt est autour)
  if (!born) palm(onTop(-0.25, CLIFF_R + 1.1), 1.5, gap - 0.4, 2);
  palm(onTop(0.32, CLIFF_R + 1.2), 1.85, gap + 0.3, 5);
  palm(gAt(-1.0, -2.7, -0.02), 1.7, gap - 1.2, 9);
  for (let i = 0; i < 11; i++) {
    const d = -1.2 + (2.4 * i) / 10 + 0.1 * (hash2(i, seed, 171) - 0.5);
    if (Math.abs(d) < 0.16 || (born && i % 2)) continue;
    const r = CLIFF_R + 0.75 + 0.6 * hash2(i, seed, 173), p = onTop(d, r), s = (0.42 + 0.25 * hash2(i, seed, 175)) * (born ? 0.6 : 1);
    const h = hash2(i, seed, 177), slot = h < 0.4 ? 0 : h < 0.7 ? 1 : h < 0.9 ? 2 : 3;
    greens[slot].push(clump(s * 1.15, s * 0.75, p.x, p.y + s * 0.3, p.z, i * 1.7 + seed));
  }
  // des buissons au pied de la falaise, aux bouts de l'arc
  for (const [d, r, s] of [[-1.3, 2.2, 0.45], [1.32, 2.25, 0.5], [-1.05, 3.0, 0.55], [1.1, 3.05, 0.5], [1.5, 1.9, 0.32]] as [number, number, number][]) {
    const a = back + d, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const k = born ? 0.6 : 1;
    greens[(Math.round(r * 10) % 4)].push(clump(s * 1.2 * k, s * 0.8 * k, x, ground(x, z) + s * 0.25 * k, z, d * 13 + seed));
  }

  // les lianes qui pendent de la falaise, quelques-unes fleuries
  for (let i = 0; i < 16; i++) {
    const d = -1.15 + (2.3 * i) / 15 + 0.06 * (hash2(i, seed, 181) - 0.5);
    if (Math.abs(d) < 0.38) continue;
    const a = back + d, r = CLIFF_R + 0.32 - 0.21, y = topAt(d) * 0.93, L = 0.4 + 0.9 * hash2(i, seed, 183);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    rock.push(paint(flat(new THREE.ConeGeometry(0.035, L, 3).rotateX(Math.PI).translate(x, y - L / 2, z)), (_x, _y, _z, _n, f) => (hash2(f, i, 185) < 0.5 ? VINE : MOSS_DARK)));
    if (i % 3 === 0) flower(new THREE.Vector3(x, y - L * 0.6, z), PINK, 0.04, i);
  }
  // fougères basses, hibiscus et tiaré au bord de l'eau (hors de la trouée)
  for (let i = 0; i < 14; i++) {
    const a = i * 0.47 + 0.3, ox = Math.cos(a), oz = Math.sin(a);
    if (ox > 0.55 && Math.abs(oz) < 0.6) continue;
    const r = POOL_R + 0.35 + 0.5 * hash2(i, seed, 191), u = POOL_U + ox * r, w = oz * r;
    if (u < -1.6 || Math.hypot(u, w) > 3.1) continue;
    const p = gAt(u, w, -0.01), s = 1.3 + 0.8 * hash2(i, seed, 193);
    ferns.push(fern.clone().scale(s, s, s).rotateY(i * 1.9).translate(p.x, p.y, p.z));
    if (i % 2 === 0) {
      greens[3].push(clump(0.16, 0.12, p.x + 0.1, p.y + 0.1, p.z + 0.08, i * 3.1 + seed, 0));
      flower(new THREE.Vector3(p.x + 0.1, p.y + 0.2, p.z + 0.08), i % 4 ? HIBISCUS : TIARE, 0.035, i);
      flower(new THREE.Vector3(p.x + 0.17, p.y + 0.15, p.z + 0.02), i % 4 ? HIBISCUS : TIARE, 0.03, i + 1);
    }
  }
  // des héliconias au pied de la falaise : grandes feuilles dressées et bractées rouges à bout jaune
  for (const [u, w, i] of [[-1.15, 1.55, 0], [-1.2, -1.5, 1], [0.15, -1.85, 2]] as [number, number, number][]) {
    const p = gAt(u, w);
    for (let j = 0; j < 4; j++) {
      const a = j * 1.6 + i, top = new THREE.Vector3(p.x + Math.cos(a) * 0.12, p.y + 0.45 + 0.08 * j, p.z + Math.sin(a) * 0.12);
      rock.push(paint(flat(new THREE.ConeGeometry(0.06, 0.4, 3).scale(1, 1, 0.3).rotateY(a).translate((p.x + top.x) / 2, (p.y + top.y) / 2, (p.z + top.z) / 2)), () => HELI_LEAF));
    }
    for (let j = 0; j < 4; j++) {
      const y = p.y + 0.3 + j * 0.07, a = j * Math.PI + i;
      rock.push(paint(flat(new THREE.ConeGeometry(0.03, 0.09, 4).rotateZ(Math.PI / 2 * (j % 2 ? 1 : -1)).translate(p.x + Math.cos(a) * 0.04, y, p.z + Math.sin(a) * 0.04)), (_x, cy) => (cy > y + 0.01 ? HELI_TIP : HELICONIA)));
    }
  }
  fern.dispose();

  const merge = (list: THREE.BufferGeometry[]) => { const g = mergeGeometries(list, false)!; for (const x of list) x.dispose(); return g; };
  // (les rubans d'eau sont indexés, le reste non : on les fusionne à part)
  return { rock: merge(rock), greens: greens.map(merge), ferns: merge(ferns), falls: merge(falls), pool, poolY, seatR };
}

/**
 * L'eau qui coule et le bassin : un matériau qui anime ses couleurs selon `flowUv` et l'heure (`time.value`, en secondes).
 * Le voile : des stries d'écume qui descendent. Le bassin : des rides qui partent du pied de la chute, l'écume autour
 */
export function fallsWaterMat(kind: 'fall' | 'pool' | 'foam', time: { value: number }, flow: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'fall' ? 0.35 : 0.12, metalness: 0, side: THREE.DoubleSide, flatShading: false });
  // (l'écume seule, posée sur l'eau d'un lac : blanche, transparente hors des remous)
  if (kind === 'foam') { m.vertexColors = false; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  if (kind === 'fall') { m.color.set(0xe6f6f6); m.emissive.set(0x1c3a40); }
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.uniforms.uFlow = flow;
    s.vertexShader = 'attribute vec2 flowUv;\nvarying vec2 vFlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFlow = flowUv;');
    const body = kind === 'fall'
      ? `if (abs(vFlow.x - 0.5) > 0.5 * clamp(0.35 + 0.5 * uFlow, 0.0, 1.0)) discard;
  float st = fract(vFlow.y * 2.4 - uTime * (0.9 + 0.6 * uFlow) + sin(vFlow.x * 19.0 + vFlow.y * 2.0) * 0.22);
  float foam = smoothstep(0.5, 0.95, st) * (0.55 + 0.45 * sin(vFlow.x * 3.14159));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.65 * foam);`
      : `float d = length(vFlow);
  float ring = 0.5 + 0.5 * sin(d * 15.0 - uTime * 4.0);
  float near = 1.0 - smoothstep(0.15, 0.75 + 0.35 * uFlow, d);
  float wave = ring * (1.0 - smoothstep(0.2, 1.9, d)) * 0.22;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), clamp(near * (0.55 + 0.25 * ring) * uFlow + wave, 0.0, 0.85));`;
    const foam = `float d = length(vFlow);
  float ring = 0.5 + 0.5 * sin(d * 15.0 - uTime * 4.0);
  float near = 1.0 - smoothstep(0.15, 1.0 + 0.4 * uFlow, d);
  float wave = ring * (1.0 - smoothstep(0.3, 2.2, d)) * 0.5;
  diffuseColor.a = clamp(near * (0.75 + 0.25 * ring) * (0.6 + 0.4 * uFlow) + wave, 0.0, 0.92);`;
    s.fragmentShader = 'uniform float uTime;\nuniform float uFlow;\nvarying vec2 vFlow;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n  ${kind === 'foam' ? foam : body}`);
  };
  m.customProgramCacheKey = () => `giantFalls-${kind}`;
  return m;
}

/** L'arc-en-ciel dans la bruine : un demi-anneau à bandes de couleur, à peine visible */
export function rainbowGeo() {
  const g = new THREE.RingGeometry(0.62, 0.86, 24, 6, 0, Math.PI);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = (Math.hypot(p.getX(i), p.getY(i)) - 0.62) / 0.24;
    tmp.setHSL(0.78 * (1 - t), 0.9, 0.62).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
