import * as THREE from 'three';
import { TEAM_A, TEAM_EMBLEM } from './teamPaint';
import { Parts } from './parts';
import { rod, type V3 } from './models/orientShips';

/**
 * Le deltaplane des Mahina, à la place de la montgolfière dans une partie mahina : l'aérodrome et son ciel, l'expédition
 * « Le premier envol » (lancé du haut d'un promontoire), les vols des équipes vers les expéditions sans héliport (un deltaplane
 * par membre, en formation). Une aile en delta de pandanus tressé tendue sur une armature de bambou (bords d'attaque, quille,
 * traverse, mât de haubanage et ses haubans), la frise de tapa en dents de scie le long du bord de fuite, la bande de tapa du
 * bord d'attaque, le blason du village au milieu de chaque demi-aile et la bande du blason sur la quille, le trapèze de bambou
 * où le pilote se tient, pendu à sa sangle. Repère : les pieds du pilote à y = 0, le nez vers +z, à l'échelle des habitants
 * (0,19 de haut) : 0,9 d'envergure. `pilot` : le pilote est dessiné (le ciel de l'aérodrome) ; sinon un habitant s'y pend
 */

const MAT = 0xcdb27a, MAT_D = 0xb89a62, TAPA = 0xe8dcc0, TAPA_D = 0x6e3e22, BAMBOO = 0xb9a86a, BAMBOO_D = 0x8a7a48, ROPE = 0x5a4630;
const SKIN = 0x9a6a44, HAIR = 0x2a221e;

/** Des triangles (des deux faces) d'une seule couleur */
function tris(p: Parts, pts: V3[], c: number) {
  const pos: number[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) { const [a, b, d] = [pts[i], pts[i + 1], pts[i + 2]]; pos.push(...a, ...b, ...d, ...a, ...d, ...b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  p.add(g, 0, 0, 0, c);
}
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const up = (a: V3, d: number): V3 => [a[0], a[1] + d, a[2]];

/** Le nez, le bout de la quille, la hauteur du trapèze (là où le pilote tient la barre) */
export const GLIDER = { nose: [0, 0.31, 0.27] as V3, tail: [0, 0.3, -0.2] as V3, bar: 0.15 };

/**
 * `lite` : la version des modèles de bâtiments, où plusieurs ailes se côtoient (la voile, ses frises, le blason, l'armature et le
 * trapèze ; ni ligatures, ni haubans, ni rubans, ni plumes)
 */
function gliderParts(p: Parts, pilot: boolean, lite = false, sail = MAT) {
  const N = GLIDER.nose, K = GLIDER.tail;
  for (const s of [-1, 1]) {
    const T: V3 = [s * 0.45, 0.28, -0.1], M: V3 = [s * 0.2, 0.335, 0.0];
    // la voile de pandanus, gonflée au milieu de chaque demi-aile ; ses lés plus sombres
    tris(p, [N, T, M, T, K, M, K, N, M], sail);
    if (!lite) for (const t of [0.35, 0.65]) rod(p, up(lerp(N, T, t), 0.004), up(lerp(K, T, t * 0.9), 0.004), 0.0012, MAT_D);
    // la frise de tapa en dents de scie le long du bord de fuite, la bande de tapa du bord d'attaque
    for (let k = 0; k < 6; k++) {
      const a = lerp(K, T, k / 6), b = lerp(K, T, (k + 1) / 6), m = lerp(lerp(a, b, 0.5), M, 0.16);
      tris(p, [up(a, 0.003), up(b, 0.003), up(m, 0.003)], k % 2 ? TAPA_D : TAPA);
    }
    if (!lite) for (let k = 0; k < 5; k++) {
      const a = lerp(N, T, 0.08 + k * 0.18), b = lerp(N, T, 0.08 + (k + 1) * 0.18), a2 = lerp(a, M, 0.14), b2 = lerp(b, M, 0.14);
      tris(p, [up(a, 0.003), up(b, 0.003), up(b2, 0.003), up(a, 0.003), up(b2, 0.003), up(a2, 0.003)], k % 2 ? TAPA : TAPA_D);
    }
    // le blason du village au milieu de la demi-aile : un disque aux couleurs, son emblème
    const c = lerp(lerp(N, T, 0.5), K, 0.3);
    p.add(new THREE.CircleGeometry(0.05, 8).rotateX(-Math.PI / 2), c[0], c[1] + 0.012, c[2], TEAM_A);
    if (!lite) p.add(new THREE.CircleGeometry(0.026, 6).rotateX(-Math.PI / 2), c[0], c[1] + 0.014, c[2], TEAM_EMBLEM);
    // le bord d'attaque de bambou et ses ligatures, le hauban du bout d'aile
    rod(p, N, T, 0.005, BAMBOO);
    if (lite) continue;
    for (const t of [0.3, 0.6, 0.9]) { const q = lerp(N, T, t); p.cyl(0.0065, 0.0065, 0.008, 5, q[0], q[1] - 0.004, q[2], BAMBOO_D); }
    rod(p, T, [0, 0.42, 0.02], 0.0008, ROPE);
    rod(p, T, [s * 0.09, GLIDER.bar, 0.06], 0.0008, ROPE);
    // la traverse, du bord d'attaque à la quille
    rod(p, lerp(N, T, 0.5), [0, 0.31, 0.02], 0.004, BAMBOO_D);
  }
  // la quille, la bande du blason dessus, le mât de haubanage et ses haubans
  rod(p, N, K, 0.0055, BAMBOO);
  if (lite) {
    const bl: V3 = [-0.09, GLIDER.bar, 0.06], br: V3 = [0.09, GLIDER.bar, 0.06], top: V3 = [0, 0.305, 0.03];
    rod(p, top, bl, 0.0035, BAMBOO); rod(p, top, br, 0.0035, BAMBOO); rod(p, bl, br, 0.004, BAMBOO_D);
    if (pilot) pilotParts(p);
    return;
  }
  p.box(0.02, 0.004, 0.36, 0, 0.312, 0.035, TEAM_A);
  rod(p, [0, 0.31, 0.02], [0, 0.42, 0.02], 0.004, BAMBOO_D);
  rod(p, [0, 0.42, 0.02], N, 0.0008, ROPE);
  rod(p, [0, 0.42, 0.02], K, 0.0008, ROPE);
  // en haut du mât, la touffe de plumes rouges du village, liée de sennit
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; rod(p, [0, 0.42, 0.02], [Math.sin(a) * 0.016, 0.46, 0.02 + Math.cos(a) * 0.016 - 0.012], 0.0035, k % 2 ? 0xb8302a : 0xd8a030); }
  p.cyl(0.006, 0.006, 0.01, 5, 0, 0.415, 0.02, ROPE);
  // la queue de la quille : deux rubans de tapa qui flottent
  for (const s of [-1, 1]) rod(p, K, [s * 0.02, 0.29, -0.3], 0.003, s > 0 ? TAPA_D : TEAM_A);
  // le trapèze de bambou, sa barre, les haubans du nez et de la queue
  const bl: V3 = [-0.09, GLIDER.bar, 0.06], br: V3 = [0.09, GLIDER.bar, 0.06], top: V3 = [0, 0.305, 0.03];
  rod(p, top, bl, 0.0035, BAMBOO); rod(p, top, br, 0.0035, BAMBOO); rod(p, bl, br, 0.004, BAMBOO_D);
  for (const b of [bl, br]) { rod(p, b, N, 0.0008, ROPE); rod(p, b, K, 0.0008, ROPE); }
  // la sangle du pilote
  rod(p, [0, 0.3, 0.0], [0, 0.16, -0.012], 0.002, ROPE);
  if (pilot) pilotParts(p);
}

/** Le pilote pendu à sa sangle */
function pilotParts(p: Parts) {
  // le pilote pendu à sa sangle, les mains à la barre : jambes nues, pagne de tapa, la couronne de plumes
  for (const s of [-1, 1]) p.box(0.014, 0.08, 0.014, s * 0.012, 0, -0.01, SKIN);
  p.box(0.042, 0.03, 0.026, 0, 0.065, -0.01, TAPA_D);
  p.box(0.038, 0.05, 0.022, 0, 0.095, -0.01, SKIN);
  for (const s of [-1, 1]) rod(p, [s * 0.024, 0.14, -0.01], [s * 0.06, GLIDER.bar, 0.058], 0.0055, SKIN);
  p.sphere(0.021, 0, 0.165, -0.008, SKIN);
  p.sphere(0.014, 0, 0.18, -0.022, HAIR);
  p.box(0.046, 0.008, 0.044, 0, 0.18, -0.008, 0xb8302a);
}

const cache = new Map<boolean, THREE.BufferGeometry>();
/** Le deltaplane (géométrie partagée) ; `pilot` : avec son pilote dessiné */
export function gliderGeo(pilot = false) {
  let g = cache.get(pilot);
  if (!g) { const p = new Parts(); gliderParts(p, pilot); g = p.build(false).body; cache.set(pilot, g); }
  return g;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(1, 1, 1);
/**
 * Pose un deltaplane dans le modèle d'un bâtiment (ses couleurs gardées) : en (x, y, z), cap ry, nez relevé de -rx (rx > 0 : il
 * pique), penché de rz, à l'échelle s. `pilot` : avec son pilote dessiné ; `sail` : la couleur de la voile (toile des âges suivants)
 */
export function gliderInto(p: Parts, x: number, y: number, z: number, ry: number, o: { rx?: number; rz?: number; s?: number; pilot?: boolean; sail?: number } = {}) {
  const t = new Parts();
  gliderParts(t, o.pilot ?? false, true, o.sail);
  _e.set(o.rx ?? 0, ry, o.rz ?? 0); _q.setFromEuler(_e); _s.setScalar(o.s ?? 1);
  _m.compose(new THREE.Vector3(x, y, z), _q, _s);
  for (const g of t.body) { g.applyMatrix4(_m); p.body.push(g); }
}
