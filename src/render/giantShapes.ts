import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Simplex } from '../world/noise';
import { hash2, smoothstep } from '../core/rng';

/**
 * Les petites formes du grand arbre et de la chute d'eau des Mahina (`giantTree.ts`, `giantFalls.ts`) : facettes franches,
 * une couleur par face
 */

const noise = new Simplex(1951);

/** Pose une couleur par face (géométrie sans index) */
export function paint(g: THREE.BufferGeometry, fn: (cx: number, cy: number, cz: number, ny: number, f: number) => THREE.Color | number) {
  const p = g.attributes.position, nrm = g.attributes.normal, c = new Float32Array(p.count * 3), tmp = new THREE.Color();
  for (let f = 0; f < p.count / 3; f++) {
    const i = f * 3;
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const v = fn(cx, cy, cz, nrm.getY(i), f);
    if (typeof v === 'number') tmp.setScalar(v); else tmp.copy(v);
    for (let k = 0; k < 3; k++) tmp.toArray(c, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Sans uv, sans index, normales par face (facettes franches) */
export function flat(g: THREE.BufferGeometry) {
  g.deleteAttribute('uv');
  const out = g.index ? g.toNonIndexed() : g;
  out.computeVertexNormals();
  return out;
}

/** Une nuée de feuillage : icosaèdre bousculé, plat dessous (les étages de la couronne), faces sombres dessous, claires dessus */
export function clump(rx: number, ry: number, x: number, y: number, z: number, seed: number, detail = 1) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) || 1, ux = p.getX(i) / l, uy = p.getY(i) / l, uz = p.getZ(i) / l;
    const j = 1 + 0.16 * noise.noise2(ux * 2.2 + seed, uy * 2.4 + uz * 1.6 - seed);
    const sy = uy < 0 ? 0.48 : 1;
    p.setXYZ(i, ux * rx * j, uy * ry * j * sy, uz * rx * j);
  }
  g = flat(g.translate(x, y, z));
  return paint(g, (cx, cy, cz, ny, f) => {
    // l'intérieur de la couronne (près du tronc) et le dessous sont dans l'ombre
    const inner = smoothstep(0.4, 2.4, Math.hypot(cx, cz));
    return (0.5 + 0.48 * smoothstep(y - ry * 0.5, y + ry * 0.85, cy)) * (0.88 + 0.18 * ny) * (0.82 + 0.18 * inner) * (0.93 + 0.12 * hash2(f, seed * 31, 7));
  });
}

/** Segment facetté de a à b (rayons ra, rb), pour branches et racines ; couleur par face */
export function limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, seg: number, color: (cx: number, cy: number, cz: number, ny: number, f: number) => THREE.Color) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 2, false).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return paint(flat(g), color);
}

/** Bosse (jointure d'une branche ou d'une racine, loupe du tronc) */
export function knob(r: number, at: THREE.Vector3, sy: number, color: (cx: number, cy: number, cz: number, ny: number, f: number) => THREE.Color) {
  return paint(flat(new THREE.IcosahedronGeometry(r, 0).scale(1, sy, 1).translate(at.x, at.y, at.z)), color);
}
