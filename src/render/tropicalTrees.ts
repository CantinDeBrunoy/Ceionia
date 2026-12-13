import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../core/rng';

/** Une forme déjà sans index est copiée telle quelle (three.js avertit sinon : `toNonIndexed` d'une forme sans index) */
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g.clone());

/**
 * Les essences de l'île de lagon des Mahina (vague 11, `World.carte`), dessinées par le jeu dans le style facetté des autres
 * arbres (`treeShapes.ts`) : pandanus sur ses racines-échasses, arbre à pain au grand dôme sombre et ses fruits verts,
 * fougère arborescente des hauteurs. Les cocotiers sont les palmiers importés. Toujours verts : les couleurs sont dans les
 * sommets (le matériau ne prend pas de palette de saison), l'instance les éclaircit ou les assombrit un peu
 */

type Geo = THREE.BufferGeometry;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Géométrie sans index d'une liste de triangles, une couleur par triangle, normales par face */
function tris(list: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Color][]): Geo {
  const p = new Float32Array(list.length * 9), c = new Float32Array(list.length * 9);
  list.forEach(([a, b, d, col], i) => {
    p.set([a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z], i * 9);
    for (let k = 0; k < 3; k++) col.toArray(c, i * 9 + k * 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

/** Cylindre facetté, penché, d'une couleur (assombrie en bas) : tronc, branche, racine */
function stick(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, seg: number, col: number, dark = 0.75): Geo {
  const h = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(rb, ra, h, seg, 1, true).translate(0, h / 2, 0);
  g.deleteAttribute('uv');
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q).translate(a.x, a.y, a.z);
  const out = flat(g);
  out.computeVertexNormals();
  const p = out.attributes.position, c = new Float32Array(p.count * 3), base = new THREE.Color(col), tmp = new THREE.Color();
  const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y) || 1;
  for (let i = 0; i < p.count; i++) tmp.copy(base).multiplyScalar(dark + (1 - dark) * Math.min(1, (p.getY(i) - y0) / (y1 - y0 || 1))).toArray(c, i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return out;
}

/**
 * Feuille en lanière : de `base`, elle part dans la direction `ang` (montée `rise`), s'arque et retombe de `droop` au bout.
 * Une carène (deux pans) visible dessus comme dessous ; `segs` tronçons. Pointe fine
 */
function blade(base: THREE.Vector3, ang: number, rise: number, len: number, wid: number, droop: number, segs: number, col: THREE.Color, out: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Color][], tip = 0.15) {
  const dx = Math.cos(ang), dz = Math.sin(ang), sx = -dz, sz = dx;
  const pt = (t: number) => V(base.x + dx * len * t, base.y + rise * len * t - droop * t * t, base.z + dz * len * t);
  const light = col.clone().multiplyScalar(1.12), dark = col.clone().multiplyScalar(0.78);
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const w0 = wid * (t0 < 0.2 ? 0.6 + 2 * t0 : 1 - (1 - tip) * (t0 - 0.2) / 0.8), w1 = wid * (t1 < 0.2 ? 0.6 + 2 * t1 : 1 - (1 - tip) * (t1 - 0.2) / 0.8);
    const a = pt(t0), b = pt(t1);
    // la nervure un peu plus haute que les bords : deux pans
    const la = V(a.x + sx * w0, a.y - w0 * 0.35, a.z + sz * w0), ra = V(a.x - sx * w0, a.y - w0 * 0.35, a.z - sz * w0);
    const lb = V(b.x + sx * w1, b.y - w1 * 0.35, b.z + sz * w1), rb = V(b.x - sx * w1, b.y - w1 * 0.35, b.z - sz * w1);
    const c = i % 2 ? light : col;
    out.push([a, la, lb, c], [a, lb, b, c], [a, b, rb, dark], [a, rb, ra, dark]);
    // (le dessous, à l'envers)
    out.push([a, lb, la, dark], [a, b, lb, dark], [a, rb, b, dark], [a, ra, rb, dark]);
  }
}

const PANDAN_BARK = 0x8c7a62, PANDAN_ROOT = 0x9a8466, PANDAN_LEAF = new THREE.Color(0x5f9a45), PANDAN_DRY = new THREE.Color(0xa59a5a);
const FRUIT = new THREE.Color(0xd7a03a);

/** Pandanus : racines-échasses en cône, tronc penché qui se divise en deux ou trois branches, chacune portant une touffe en
 * spirale de longues feuilles en lanière qui retombent, et parfois un fruit orangé. Hauteur ~1 */
export function pandanusShape(v: number): { green: Geo; wood: Geo; top: number } {
  const r = mulberry32(811 + v * 37), woods: Geo[] = [], leaves: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Color][] = [];
  const lean = (r() - 0.5) * 0.25, foot = V(0, 0.2, 0), fork = V(lean, 0.55, lean * 0.4);
  // racines-échasses
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r() * 0.4;
    woods.push(stick(V(Math.cos(a) * 0.16, -0.02, Math.sin(a) * 0.16), V(Math.cos(a) * 0.025, 0.24, Math.sin(a) * 0.025), 0.012, 0.016, 4, PANDAN_ROOT, 0.85));
  }
  woods.push(stick(foot, fork, 0.035, 0.03, 6, PANDAN_BARK));
  const nb = 2 + (v % 2), tops: THREE.Vector3[] = [];
  for (let b = 0; b < nb; b++) {
    const a = (b / nb) * 6.28 + r() * 0.6, len = 0.22 + r() * 0.12;
    const end = V(fork.x + Math.cos(a) * len, fork.y + 0.18 + r() * 0.14, fork.z + Math.sin(a) * len);
    woods.push(stick(fork, end, 0.024, 0.018, 5, PANDAN_BARK));
    tops.push(end);
  }
  let top = 0;
  for (const [ti, t] of tops.entries()) {
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + ti, up = i < 4 ? 0.9 : i < 8 ? 0.35 : -0.1;
      const col = (i > 8 && r() < 0.5 ? PANDAN_DRY : PANDAN_LEAF).clone().multiplyScalar(0.9 + r() * 0.2);
      blade(t, a, up, 0.32 + r() * 0.08, 0.022, 0.16 + (1 - up) * 0.06, 4, col, leaves);
    }
    top = Math.max(top, t.y + 0.25);
    if (r() < 0.6) {
      const f = new THREE.IcosahedronGeometry(0.05, 0).translate(t.x + 0.02, t.y - 0.05, t.z);
      f.deleteAttribute('uv');
      const g = flat(f); g.computeVertexNormals();
      const c = new Float32Array(g.attributes.position.count * 3);
      for (let k = 0; k < g.attributes.position.count; k++) FRUIT.toArray(c, k * 3);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      woods.push(g);
    }
  }
  return { green: tris(leaves), wood: mergeGeometries(woods, false)!, top };
}

const BREAD_BARK = 0x8f8778, BREAD_LEAF = [0x3f7d34, 0x4a8a3a, 0x356f2e].map((c) => new THREE.Color(c)), BREAD_FRUIT = new THREE.Color(0x9cc24a);

/** Cime facettée (icosaèdre bousculé), sombre dessous et claire dessus, d'une couleur */
function crown(rx: number, ry: number, x: number, y: number, z: number, col: THREE.Color, r: () => number): Geo {
  const g = new THREE.IcosahedronGeometry(1, 1);
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) || 1, j = 0.9 + 0.2 * r();
    p.setXYZ(i, (p.getX(i) / l) * rx * j, (p.getY(i) / l) * ry * j, (p.getZ(i) / l) * rx * j);
  }
  const out = flat(g).translate(x, y, z);
  out.computeVertexNormals();
  const q = out.attributes.position, c = new Float32Array(q.count * 3), tmp = new THREE.Color();
  for (let f = 0; f < q.count / 3; f++) {
    const cy = (q.getY(f * 3) + q.getY(f * 3 + 1) + q.getY(f * 3 + 2)) / 3;
    tmp.copy(col).multiplyScalar(0.68 + 0.45 * Math.min(1, Math.max(0, (cy - (y - ry)) / (ry * 1.8))) * (0.95 + 0.1 * r()));
    for (let k = 0; k < 3; k++) tmp.toArray(c, (f * 3 + k) * 3);
  }
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return out;
}

/** Arbre à pain (`uru`) : tronc gris court et droit, grand dôme sombre de quatre ou cinq masses, gros fruits ronds vert
 * tendre accrochés sous les feuilles. Hauteur ~1,15 */
export function breadfruitShape(v: number): { green: Geo; wood: Geo; top: number } {
  const r = mulberry32(911 + v * 53), woods: Geo[] = [], greens: Geo[] = [];
  woods.push(stick(V(0, -0.02, 0), V(0, 0.5, 0), 0.06, 0.045, 7, BREAD_BARK, 0.7));
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); woods.push(stick(V(0, 0.42, 0), V(Math.cos(a) * 0.2, 0.66, Math.sin(a) * 0.2), 0.03, 0.02, 5, BREAD_BARK)); }
  const masses = [[0, 0.82, 0, 0.36, 0.3], [0.22, 0.7, 0.1, 0.26, 0.22], [-0.2, 0.7, -0.08, 0.26, 0.22], [0.05, 0.7, -0.24, 0.24, 0.2], [-0.06, 0.72, 0.24, 0.24, 0.2]];
  masses.forEach(([x, y, z, rx, ry], i) => greens.push(crown(rx, ry, x, y + (v ? 0.04 : 0), z, BREAD_LEAF[i % 3], r)));
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r() * 0.5, d = 0.24 + r() * 0.1;
    const f = new THREE.IcosahedronGeometry(0.045, 0).translate(Math.cos(a) * d, 0.56 + r() * 0.08, Math.sin(a) * d);
    f.deleteAttribute('uv');
    const g = flat(f); g.computeVertexNormals();
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let k = 0; k < g.attributes.position.count; k++) BREAD_FRUIT.toArray(c, k * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    greens.push(g);
  }
  return { green: mergeGeometries(greens, false)!, wood: mergeGeometries(woods, false)!, top: 1.15 };
}

const FERN_TRUNK = 0x4a3a2c, FERN_FROND = new THREE.Color(0x6fae48), FERN_DEAD = new THREE.Color(0x8a6a44);

/** Fougère arborescente (mamaku) des hauteurs humides : stipe fin, sombre et fibreux, couronne de longues frondes arquées
 * vert clair, jupe de frondes sèches dessous. Hauteur ~1,05 */
export function treeFernShape(v: number): { green: Geo; wood: Geo; top: number } {
  const r = mulberry32(1013 + v * 41), leaves: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Color][] = [];
  const h = 0.78 + v * 0.12, lean = (r() - 0.5) * 0.12;
  const top = V(lean, h, lean * 0.5);
  const wood = mergeGeometries([stick(V(0, -0.02, 0), top, 0.04, 0.03, 6, FERN_TRUNK, 0.8), stick(V(0, -0.02, 0), V(lean * 0.3, 0.14, 0), 0.06, 0.045, 6, FERN_TRUNK, 0.8)], false)!;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + r() * 0.3;
    // la fronde : une nervure arquée, des folioles en dents de peigne (deux rangs de lanières courtes)
    const len = 0.42 + r() * 0.08, rise = 0.55, droop = 0.36;
    const col = FERN_FROND.clone().multiplyScalar(0.9 + r() * 0.2);
    blade(top, a, rise, len, 0.05, droop, 5, col, leaves, 0.25);
  }
  for (let i = 0; i < 5; i++) blade(V(top.x, top.y - 0.04, top.z), i * 1.3 + 0.4, -0.6, 0.22, 0.03, 0.08, 2, FERN_DEAD, leaves, 0.3);
  return { green: tris(leaves), wood, top: h + 0.12 };
}
