import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mulberry32 } from '../core/rng';
import type { Actor } from './assets';

/**
 * Bêtes sauvages articulées, dessinées par le jeu faute de modèle animé libre de droits (ours, éléphant, girafe, crocodile,
 * tortue, chameau, élan, loup, lézard, crabe) : chaque bête est un vrai maillage à squelette (os du bassin, du poitrail, du cou,
 * de la tête, de la mâchoire, des oreilles, de la queue, pattes en deux segments…) et ses animations (marche, course,
 * repos, broutage, sommeil, gestes propres) sont des clips calculés une fois ; elle se joue comme les modèles Quaternius
 * (même mélangeur, mêmes noms d'animation : Walk, Gallop, Idle, Eating, Sleep…)
 */

type V3 = [number, number, number];
type Coat = Record<string, number>;

const TAU = Math.PI * 2;
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
const _ca = new THREE.Color(), _cb = new THREE.Color(), _cc = new THREE.Color();

// ---------- Formes ----------

/** ellipsoïde à facettes */
const ell = (rx: number, ry: number, rz: number, d = 1) => new THREE.IcosahedronGeometry(1, d).scale(rx, ry, rz);
const bx = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
/** segment (tronc de cône) de p à q, rayon r1 en p et r2 en q */
function seg(p: V3, q: V3, r1: number, r2: number, n = 6) {
  const a = _v.set(...p), d = _w.set(...q).sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r2, r1, len, n).translate(0, len / 2, 0);
  g.applyQuaternion(_q.setFromUnitVectors(UP, d.normalize()));
  return g.translate(p[0], p[1], p[2]);
}
/** point d'un segment p→q à la fraction t */
const along = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
const mirror = (p: V3, s: number): V3 => [p[0] * s, p[1], p[2]];
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Rotation qui dresse +y selon la direction n */
function rotTo(n: THREE.Vector3): V3 {
  _q.setFromUnitVectors(UP, n);
  _e.setFromQuaternion(_q);
  return [_e.x, _e.y, _e.z];
}

/** Point d'un ellipsoïde (centre c, demi-axes r) à la latitude `lat` et à la longitude `lon` (0 = vers l'avant), et sa normale */
function onEll(c: V3, r: V3, lat: number, lon: number, lift = 0.001): { at: V3; rot: V3 } {
  const dx = Math.cos(lat) * Math.sin(lon), dy = Math.sin(lat), dz = Math.cos(lat) * Math.cos(lon);
  const n = new THREE.Vector3(dx / r[0], dy / r[1], dz / r[2]).normalize();
  return { at: [c[0] + r[0] * dx + n.x * lift, c[1] + r[1] * dy + n.y * lift, c[2] + r[2] * dz + n.z * lift], rot: rotTo(n) };
}

/** Point de la surface d'un segment p→q (rayons r1, r2) à la fraction t et à l'angle a autour de l'axe (0 = côté +x), et sa normale */
function onSeg(p: V3, q: V3, r1: number, r2: number, t: number, a: number, lift = 0.001): { at: V3; rot: V3 } {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
  const e1 = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), e2 = new THREE.Vector3().crossVectors(d, e1);
  const n = e1.multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).normalize();
  const r = r1 + (r2 - r1) * t + lift, c = along(p, q, t);
  return { at: [c[0] + n.x * r, c[1] + n.y * r, c[2] + n.z * r], rot: rotTo(n) };
}

type LoftRing = { c: V3; rx: number; ry: number; bone: string | [string, string] };
/**
 * Point d'une coque d'anneaux (`Rig.loft`) à la fraction `t` de sa longueur et à l'angle `a` autour de l'axe (0 = côté +x,
 * π/2 = le haut pour un corps couché vers +z), sa normale et l'os de l'anneau le plus proche
 */
function onLoft(rings: LoftRing[], t: number, a: number, lift = 0.0012): { at: V3; rot: V3; bone: string } {
  const f = Math.min(Math.max(t, 0), 1) * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(f)), u = f - i;
  const A = rings[i], B = rings[i + 1], c = along(A.c, B.c, u), rx = A.rx + (B.rx - A.rx) * u, ry = A.ry + (B.ry - A.ry) * u;
  const d = new THREE.Vector3(B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]).normalize();
  const ex = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), ey = new THREE.Vector3().crossVectors(d, ex);
  const n = ex.clone().multiplyScalar(Math.cos(a) / rx).addScaledVector(ey, Math.sin(a) / ry).normalize();
  const p = new THREE.Vector3(...c).addScaledVector(ex, rx * Math.cos(a)).addScaledVector(ey, ry * Math.sin(a)).addScaledVector(n, lift);
  const b = u < 0.5 ? A.bone : B.bone;
  return { at: [p.x, p.y, p.z], rot: rotTo(n), bone: Array.isArray(b) ? b[0] : b };
}
/** Tache plate : plaque irrégulière à `n` côtés (demi-largeurs rx, rz), un peu bombée, tournée vers +y */
function patch(rx: number, rz: number, rnd: () => number, n = 6) {
  const pts = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * TAU + (rnd() - 0.5) * 0.6, m = 0.72 + rnd() * 0.42;
    return [Math.cos(a) * rx * m, Math.sin(a) * rz * m];
  });
  const pos: number[] = [];
  for (let k = 0; k < n; k++) { const p = pts[k], q = pts[(k + 1) % n]; pos.push(0, 0.0005, 0, q[0], 0, q[1], p[0], 0, p[1]); }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}

// ---------- Squelette ----------

/**
 * Bête en construction : des os (nom, parent, pivot dans le repère du modèle) et des pièces rattachées chacune à un os,
 * d'une couleur unie ou d'un dégradé du dessous (`color`) au dessus (`top`) : ventre plus sombre, dos plus clair
 */
class Rig {
  names: string[] = [];
  parents: number[] = [];
  pivots: THREE.Vector3[] = [];
  private geos: THREE.BufferGeometry[] = [];

  bone(name: string, parent: string | null, x: number, y: number, z: number) {
    this.names.push(name);
    this.parents.push(parent === null ? -1 : this.idx(parent));
    this.pivots.push(new THREE.Vector3(x, y, z));
  }
  idx(name: string) {
    const i = this.names.indexOf(name);
    if (i < 0) throw new Error(`os inconnu : ${name}`);
    return i;
  }
  has(name: string) { return this.names.includes(name); }

  /** pièce posée en `at`, tournée de `rot` (angles d'Euler) */
  add(bone: string, g: THREE.BufferGeometry, at: V3, color: number, rot: V3 = [0, 0, 0], top?: number) {
    let ng = g;
    if (g.index) { ng = g.toNonIndexed(); g.dispose(); }
    ng.deleteAttribute('uv');
    ng.deleteAttribute('normal');
    _m.compose(_v.set(...at), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), ONE);
    ng.applyMatrix4(_m);
    ng.computeVertexNormals();
    const pos = ng.attributes.position, n = pos.count, bi = this.idx(bone);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { lo = Math.min(lo, pos.getY(i)); hi = Math.max(hi, pos.getY(i)); }
    _ca.setHex(color); _cb.setHex(top ?? color);
    const col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const t = top === undefined ? 0 : smooth((pos.getY(i) - lo) / Math.max(1e-6, hi - lo) * 1.3 - 0.15);
      col[i * 3] = _ca.r + (_cb.r - _ca.r) * t; col[i * 3 + 1] = _ca.g + (_cb.g - _ca.g) * t; col[i * 3 + 2] = _ca.b + (_cb.b - _ca.b) * t;
      si[i * 4] = bi; sw[i * 4] = 1;
    }
    ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
    ng.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    ng.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    this.geos.push(ng);
  }
  /** pièce déjà placée (segment…) */
  put(bone: string, g: THREE.BufferGeometry, color: number, top?: number) { this.add(bone, g, [0, 0, 0], color, [0, 0, 0], top); }
  /**
   * Membrane tendue entre des os (aile de dragon) : chaque sommet suit son os, ou ses os à parts égales, si bien qu'elle se
   * tend quand les os s'écartent et se plisse quand ils se replient ; triangles vus des deux côtés
   */
  web(color: number, pts: { at: V3; on: string[] }[], tris: [number, number, number][]) {
    const pos: number[] = [], si: number[] = [], sw: number[] = [];
    const push = (i: number) => {
      const p = pts[i], ids = p.on.map((b) => this.idx(b));
      pos.push(...p.at);
      for (let k = 0; k < 4; k++) { si.push(ids[k] ?? 0); sw.push(k < ids.length ? 1 / ids.length : 0); }
    };
    for (const [a, b, c] of tris) { push(a); push(b); push(c); push(a); push(c); push(b); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    _ca.setHex(color);
    const n = pos.length / 3, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = _ca.r; col[i * 3 + 1] = _ca.g; col[i * 3 + 2] = _ca.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    this.geos.push(g);
  }
  /**
   * Coque tendue sur des anneaux (corps, trompe, pattes) : l'axe passe par les centres, chaque anneau (demi-largeur `rx`,
   * demi-hauteur `ry`, perpendiculaire à l'axe) suit son os ou deux os à parts égales (jointure qui plie sans se casser) ;
   * longues facettes comme celles des modèles du pack ; dégradé du dessous (`color`) au dessus (`top`) sur la hauteur
   * `range`, chaque face un peu nuancée (`mottle`), bandes plus sombres entre deux anneaux (`band`, rides) ; bouts fermés
   */
  loft(rings: { c: V3; rx: number; ry: number; bone: string | [string, string] }[], sides: number, color: number, top: number,
    o: { range?: [number, number]; mottle?: number; band?: (i: number) => number; seed?: number; phase?: number } = {}) {
    const rnd = mulberry32(o.seed ?? 7), ph = o.phase ?? Math.PI / sides;
    const pts: THREE.Vector3[][] = [], C = rings.map((r) => new THREE.Vector3(...r.c));
    rings.forEach((r, i) => {
      const d = C[Math.min(i + 1, C.length - 1)].clone().sub(C[Math.max(i - 1, 0)]).normalize();
      const ex = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), ey = new THREE.Vector3().crossVectors(d, ex);
      const ring: THREE.Vector3[] = [];
      for (let k = 0; k < sides; k++) {
        const a = ph + (k / sides) * TAU;
        ring.push(C[i].clone().addScaledVector(ex, r.rx * Math.cos(a)).addScaledVector(ey, r.ry * Math.sin(a)));
      }
      pts.push(ring);
    });
    let [lo, hi] = o.range ?? [Infinity, -Infinity];
    if (!o.range) for (const ring of pts) for (const p of ring) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); }
    const pos: number[] = [], col: number[] = [], si: number[] = [], sw: number[] = [];
    const ids = rings.map((r) => (Array.isArray(r.bone) ? r.bone : [r.bone]).map((b) => this.idx(b)));
    _ca.setHex(color); _cb.setHex(top);
    const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ia: number, ib: number, ic: number, mid: THREE.Vector3, k: number) => {
      // face tournée vers l'extérieur
      const n = _w.subVectors(b, a).cross(_v.subVectors(c, a));
      if (n.dot(_v.subVectors(a, mid)) < 0) { [b, c] = [c, b]; [ib, ic] = [ic, ib]; }
      const t = smooth(((a.y + b.y + c.y) / 3 - lo) / Math.max(1e-6, hi - lo) * 1.3 - 0.15), m = k * (1 + (o.mottle ?? 0) * (rnd() * 2 - 1));
      const fc = _cc.setRGB(_ca.r + (_cb.r - _ca.r) * t, _ca.g + (_cb.g - _ca.g) * t, _ca.b + (_cb.b - _ca.b) * t);
      for (const [p, ri] of [[a, ia], [b, ib], [c, ic]] as [THREE.Vector3, number][]) {
        pos.push(p.x, p.y, p.z);
        col.push(fc.r * m, fc.g * m, fc.b * m);
        const b2 = ids[ri];
        for (let q = 0; q < 4; q++) { si.push(b2[q] ?? 0); sw.push(q < b2.length ? 1 / b2.length : 0); }
      }
    };
    for (let i = 0; i + 1 < rings.length; i++) {
      const mid = C[i].clone().add(C[i + 1]).multiplyScalar(0.5), k = o.band?.(i) ?? 1;
      for (let j = 0; j < sides; j++) {
        const j2 = (j + 1) % sides, a = pts[i][j], b = pts[i][j2], c = pts[i + 1][j2], d = pts[i + 1][j];
        tri(a, b, c, i, i, i + 1, mid, k);
        tri(a, c, d, i, i + 1, i + 1, mid, k);
      }
    }
    // bouts fermés : un éventail vers le centre de l'anneau, un peu en retrait de l'axe
    for (const [i, nb] of [[0, 1], [rings.length - 1, rings.length - 2]]) {
      const tip = C[i].clone().addScaledVector(C[i].clone().sub(C[nb]).normalize(), Math.min(rings[i].rx, rings[i].ry) * 0.5);
      const mid = C[i].clone().lerp(C[nb], 0.5);
      for (let j = 0; j < sides; j++) tri(pts[i][j], pts[i][(j + 1) % sides], tip, i, i, i, mid, o.band?.(Math.min(i, rings.length - 2)) ?? 1);
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    this.geos.push(g);
  }
  /** la même pièce des deux côtés (s = 1 côté gauche +x, s = -1 côté droit), os nommés `${nom}L` / `${nom}R` si `side` */
  both(fn: (s: number, L: string) => void) { fn(1, 'L'); fn(-1, 'R'); }

  build(): THREE.Group {
    const geo = mergeGeometries(this.geos, false)!;
    for (const g of this.geos) g.dispose();
    const bones = this.names.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
    const root = new THREE.Group();
    bones.forEach((b, i) => {
      const p = this.parents[i];
      b.position.copy(this.pivots[i]);
      if (p >= 0) { b.position.sub(this.pivots[p]); bones[p].add(b); } else root.add(b);
    });
    const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0 }));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    root.add(mesh);
    root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(bones));
    return root;
  }
}

// ---------- Poses et clips ----------

/** Pose d'une image : rotations (Euler, ordre YXZ), décalages de position et échelles des os */
interface Pose { r: Record<string, V3>; p: Record<string, V3>; s: Record<string, V3> }
type PoseFn = (u: number, P: Pose) => void;
type ClipDef = [name: string, dur: number, fn: PoseFn];

const sn = (u: number, f = 1, ph = 0) => Math.sin(TAU * (u * f + ph));
const cs = (u: number, f = 1, ph = 0) => Math.cos(TAU * (u * f + ph));
/** créneau adouci : 0 hors de [a, b], 1 au milieu, rampes de largeur e */
const win = (u: number, a: number, b: number, e: number) => smooth((u - a) / e) * smooth((b - u) / e);
/** brève impulsion autour de u0 (oreille qui frémit, coup de langue) */
const blip = (u: number, u0: number, w = 0.04) => Math.max(0, 1 - Math.abs(u - u0) / w);
const pos = (x: number) => Math.max(0, x);

/** ajoute une rotation à un os */
function R(P: Pose, b: string, x: number, y = 0, z = 0) { const v = P.r[b] ?? (P.r[b] = [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; }
/** décale un os */
function M(P: Pose, b: string, x: number, y: number, z: number) { const v = P.p[b] ?? (P.p[b] = [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; }
/** échelle d'un os */
function S(P: Pose, b: string, x: number, y: number, z: number) { P.s[b] = [x, y, z]; }
/** respiration : le torse se gonfle */
const breathe = (P: Pose, u: number, n: number, k = 1) => { const b = sn(u, n); S(P, 'ribs', 1 + 0.014 * b * k, 1 + 0.024 * b * k, 1 + 0.006 * b * k); };

/**
 * Pas d'un quadrupède : chaque patte (préfixe d'os, phase) balance d'avant en arrière (`A`) et plie le genou en avançant (`L`)
 * — la patte avance quand cos > 0, et c'est là qu'elle se lève
 */
function stride(P: Pose, u: number, ph: Record<string, number>, A: number, L: number) {
  for (const b in ph) {
    const w = TAU * (u - ph[b]);
    R(P, b + '1', -A * Math.sin(w));
    R(P, b + '2', L * Math.pow(pos(Math.cos(w)), 1.5));
  }
}

/** Clip d'animation : la pose est échantillonnée sur la durée (u de 0 à 1, la pose de u = 1 rejoint celle de u = 0) */
function makeClip(rig: Rig, [name, dur, fn]: ClipDef): THREE.AnimationClip {
  const n = Math.max(24, Math.ceil(dur * 14));
  const times: number[] = [], poses: Pose[] = [];
  for (let i = 0; i <= n; i++) {
    const P: Pose = { r: {}, p: {}, s: {} };
    fn(i / n, P);
    poses.push(P);
    times.push((i / n) * dur);
  }
  const tracks: THREE.KeyframeTrack[] = [];
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), prev = new THREE.Quaternion();
  rig.names.forEach((b, bi) => {
    const qv: number[] = [];
    poses.forEach((P, i) => {
      const r = P.r[b] ?? [0, 0, 0];
      q.setFromEuler(e.set(r[0], r[1], r[2], 'YXZ'));
      // continuité : pas de demi-tour entre deux images
      if (i && q.dot(prev) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      prev.copy(q);
      qv.push(q.x, q.y, q.z, q.w);
    });
    tracks.push(new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, qv));
    if (poses.some((P) => P.p[b])) {
      const rest = rig.pivots[bi].clone();
      const pi = rig.parents[bi];
      if (pi >= 0) rest.sub(rig.pivots[pi]);
      tracks.push(new THREE.VectorKeyframeTrack(`${b}.position`, times, poses.flatMap((P) => { const o = P.p[b] ?? [0, 0, 0]; return [rest.x + o[0], rest.y + o[1], rest.z + o[2]]; })));
    }
    if (poses.some((P) => P.s[b])) tracks.push(new THREE.VectorKeyframeTrack(`${b}.scale`, times, poses.flatMap((P) => P.s[b] ?? [1, 1, 1])));
  });
  return new THREE.AnimationClip(name, dur, tracks);
}

// ---------- Quadrupèdes ----------

interface Gait { dur: number; A: number; L: number; ph: Record<string, number>; bob: number; rock?: number }
interface Quad {
  walk: Gait;
  run: Gait;
  /** os du cou, de la base vers la tête, et leur flexion pour brouter (puis celle de la tête) */
  neck: string[];
  graze: number[];
  grazeHead: number;
  /** couché : abaissement du corps, plis des pattes avant et arrière (épaule, genou) ; null : dort debout */
  lie: { drop: number; f: [number, number]; h: [number, number] } | null;
  /** mouvements propres à l'espèce, ajoutés à chaque clip (trompe, oreilles, langue…) */
  hook?: (clip: string, u: number, P: Pose) => void;
}

const ears = (P: Pose, x: number, z: number) => { R(P, 'eL', x, 0, z); R(P, 'eR', x, 0, -z); };

/** Clips communs des quadrupèdes : marche, course, repos (regard, oreilles, queue, respiration), broutage, sommeil */
function quadClips(q: Quad): ClipDef[] {
  const head = (P: Pose, x: number, y = 0) => R(P, 'head', x, y);
  const hook = (n: string, u: number, P: Pose) => q.hook?.(n, u, P);
  return [
    ['Walk', q.walk.dur, (u, P) => {
      stride(P, u, q.walk.ph, q.walk.A, q.walk.L);
      M(P, 'hips', 0, -q.walk.bob * cs(u, 2), 0);
      R(P, 'hips', 0, 0.03 * sn(u), 0.03 * sn(u));
      R(P, 'chest', 0, -0.03 * sn(u), -0.045 * sn(u));
      R(P, q.neck[0], 0.05 * sn(u, 2, 0.1), 0.04 * sn(u, 1, 0.2));
      head(P, -0.03 * sn(u, 2, 0.1), 0.06 * sn(u, 1, 0.3));
      R(P, 'tail1', 0.1, 0.18 * sn(u));
      ears(P, 0, 0.08 * sn(u, 2));
      breathe(P, u, 2, 0.6);
      hook('Walk', u, P);
    }],
    ['Gallop', q.run.dur, (u, P) => {
      stride(P, u, q.run.ph, q.run.A, q.run.L);
      M(P, 'hips', 0, q.run.bob * (pos(sn(u, 1, -0.1)) - 0.4), 0);
      R(P, 'hips', (q.run.rock ?? 0.1) * sn(u));
      R(P, 'chest', -(q.run.rock ?? 0.1) * sn(u, 1, 0.2));
      R(P, q.neck[0], 0.12 * sn(u, 1, 0.35));
      head(P, -0.06 * sn(u, 1, 0.35));
      R(P, 'tail1', -0.5 + 0.15 * sn(u));
      ears(P, -0.55, 0);
      hook('Gallop', u, P);
    }],
    ['Idle', 6, (u, P) => {
      breathe(P, u, 3);
      const look = Math.sin(TAU * u) * win(u, 0.05, 0.95, 0.15);
      R(P, q.neck[0], 0.04 * sn(u, 2, 0.3), 0.15 * look);
      head(P, 0.06 * sn(u, 2, 0.3), 0.3 * look);
      ears(P, 0, 0.45 * blip(u, 0.22) + 0.3 * blip(u, 0.7));
      R(P, 'eR', 0, 0, -0.4 * blip(u, 0.47));
      R(P, 'tail1', 0.1, 0.35 * sn(u, 3) * win(u, 0.3, 0.65, 0.05));
      R(P, 'jaw', 0.06 * pos(sn(u, 8)) * win(u, 0.55, 0.95, 0.05));
      R(P, 'hips', 0, 0, 0.015 * sn(u));
      hook('Idle', u, P);
    }],
    ['Eating', 4, (u, P) => {
      breathe(P, u, 2);
      q.neck.forEach((b, i) => R(P, b, q.graze[i] + 0.04 * sn(u, 2, i * 0.1), i ? 0 : 0.12 * sn(u)));
      head(P, q.grazeHead + 0.08 * pos(sn(u, 4)), 0.15 * sn(u, 1, 0.2));
      R(P, 'jaw', 0.16 * pos(sn(u, 6)));
      R(P, 'chest', 0.04);
      ears(P, 0.1, 0.3 * blip(u, 0.35));
      R(P, 'tail1', 0.1, 0.3 * sn(u, 2) * win(u, 0.6, 0.9, 0.05));
      // un pas de côté de temps en temps
      R(P, 'fL1', -0.15 * win(u, 0.4, 0.62, 0.08));
      R(P, 'fL2', 0.4 * win(u, 0.42, 0.55, 0.05));
      hook('Eating', u, P);
    }],
    ['Sleep', 8, (u, P) => {
      breathe(P, u, 2, 1.5);
      if (q.lie) {
        M(P, 'hips', 0, -q.lie.drop, 0);
        for (const L of ['L', 'R']) {
          R(P, `f${L}1`, q.lie.f[0]); R(P, `f${L}2`, q.lie.f[1]);
          R(P, `h${L}1`, q.lie.h[0]); R(P, `h${L}2`, q.lie.h[1]);
        }
        R(P, q.neck[0], 0.25, 0.2);
        head(P, 0.3, 0.35);
      } else {
        R(P, q.neck[0], 0.35);
        head(P, 0.2);
        R(P, 'hL2', 0.3);
      }
      ears(P, 0.3, -0.25);
      R(P, 'tail1', 0.2);
      hook('Sleep', u, P);
    }],
  ];
}

// ---------- Ours ----------

const BEAR_COATS: Coat[] = [
  // brun, grizzly fauve, ours noir
  { fur: 0x4a3222, top: 0x7a5434, tip: 0x9a7650, leg: 0x3a281c, muzzle: 0xa8845c, paw: 0x2e221a, inner: 0x2a1e18 },
  { fur: 0x5e4430, top: 0x977450, tip: 0xc0a07a, leg: 0x46342a, muzzle: 0xc0a07a, paw: 0x3a2c24, inner: 0x34261e },
  { fur: 0x221c1c, top: 0x383030, tip: 0x504644, leg: 0x1a1616, muzzle: 0x9a7a5a, paw: 0x161212, inner: 0x2a2020 },
];

/**
 * Ours : corps massif à la bosse du garrot, fourrure à deux tons (pattes plus sombres, dos et bosse plus clairs, quelques
 * jarres claires), tête large au front bombé, museau clair et truffe noire, oreilles rondes, griffes claires aux larges
 * pattes ; démarche lourde qui roule des épaules, galop bondissant, se dresse sur ses pattes arrière pour humer l'air,
 * fouille le sol de la patte et du museau
 */
function bear(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.15, -0.05);
  r.bone('chest', 'hips', 0, 0.155, 0.03);
  r.bone('ribs', 'chest', 0, 0.155, 0.03);
  r.bone('neck', 'chest', 0, 0.175, 0.1);
  r.bone('head', 'neck', 0, 0.172, 0.135);
  r.bone('jaw', 'head', 0, 0.152, 0.17);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.03, 0.202, 0.148));
  r.bone('tail1', 'hips', 0, 0.17, -0.13);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.044, 0.14, 0.075);
    r.bone(`f${L}2`, `f${L}1`, s * 0.044, 0.078, 0.08);
    r.bone(`h${L}1`, 'hips', s * 0.046, 0.145, -0.085);
    r.bone(`h${L}2`, `h${L}1`, s * 0.046, 0.075, -0.09);
  });

  // corps : croupe, torse (qui respire), bosse du garrot, ventre, jabot
  r.add('hips', ell(0.066, 0.066, 0.075), [0, 0.152, -0.055], c.fur, [0, 0, 0], c.top);
  r.add('ribs', ell(0.07, 0.074, 0.085), [0, 0.158, 0.035], c.fur, [0, 0, 0], c.top);
  r.add('ribs', ell(0.056, 0.03, 0.085), [0, 0.108, 0], c.leg);
  r.add('chest', ell(0.056, 0.036, 0.066), [0, 0.2, 0.048], c.top, [0.15, 0, 0], c.tip);
  r.add('chest', ell(0.05, 0.05, 0.03), [0, 0.132, 0.096], c.fur);
  // longs poils qui pendent sous le ventre et derrière les bras
  r.both((s) => {
    for (let i = 0; i < 6; i++) {
      const z = 0.07 - i * 0.026, b = z > 0.0 ? 'ribs' : 'hips';
      r.put(b, seg([s * 0.05, 0.112, z], [s * 0.052, 0.088, z - 0.01], 0.012, 0.002, 4), c.fur);
    }
  });
  // cou et tête
  r.add('neck', ell(0.046, 0.05, 0.046), [0, 0.17, 0.118], c.fur, [0, 0, 0], c.top);
  r.add('head', ell(0.044, 0.04, 0.042), [0, 0.178, 0.152], c.fur, [0, 0, 0], c.top);
  r.add('head', ell(0.03, 0.022, 0.03), [0, 0.196, 0.164], c.top);
  r.both((s) => r.add('head', ell(0.022, 0.024, 0.024), [s * 0.03, 0.165, 0.158], c.fur));
  r.add('head', ell(0.022, 0.019, 0.032), [0, 0.162, 0.192], c.muzzle, [0.1, 0, 0]);
  r.add('head', ell(0.012, 0.008, 0.008, 0), [0, 0.171, 0.222], 0x141010);
  r.both((s) => r.add('head', ell(0.0055, 0.006, 0.004, 0), [s * 0.02, 0.186, 0.184], 0x120c0a));
  r.add('jaw', ell(0.017, 0.008, 0.026, 0), [0, 0.148, 0.19], c.muzzle);
  r.add('jaw', ell(0.024, 0.016, 0.02, 0), [0, 0.146, 0.168], c.fur);
  // oreilles rondes, intérieur sombre
  r.both((s, L) => {
    r.add(`e${L}`, ell(0.014, 0.014, 0.007), [s * 0.031, 0.212, 0.147], c.fur, [0, 0, -s * 0.2], c.top);
    r.add(`e${L}`, ell(0.0085, 0.0085, 0.004, 0), [s * 0.031, 0.211, 0.152], c.inner, [0, 0, -s * 0.2]);
  });
  r.add('tail1', ell(0.014, 0.012, 0.016, 0), [0, 0.172, -0.136], c.top);
  // pattes : bras épais, avant-bras, larges pattes aux griffes claires
  r.both((s, L) => {
    const x = s * 0.044, hx = s * 0.046;
    r.add(`f${L}1`, ell(0.026, 0.048, 0.032), [s * 0.04, 0.12, 0.074], c.leg, [0, 0, 0], c.fur);
    r.put(`f${L}2`, seg([x, 0.08, 0.08], [x, 0.016, 0.084], 0.021, 0.023, 7), c.leg);
    r.add(`f${L}2`, ell(0.024, 0.012, 0.03), [x, 0.012, 0.092], c.paw);
    for (let i = -1.5; i <= 1.5; i++) r.put(`f${L}2`, seg([x + i * 0.009, 0.01, 0.114], [x + i * 0.0095, 0.002, 0.127], 0.0035, 0.0008, 4), 0xd8ccb0);
    r.add(`h${L}1`, ell(0.032, 0.056, 0.042), [s * 0.04, 0.124, -0.078], c.leg, [0, 0, 0], c.fur);
    r.put(`h${L}2`, seg([hx, 0.078, -0.09], [hx, 0.016, -0.082], 0.021, 0.022, 7), c.leg);
    r.add(`h${L}2`, ell(0.023, 0.011, 0.036), [hx, 0.011, -0.074], c.paw);
    for (let i = -1.5; i <= 1.5; i++) r.put(`h${L}2`, seg([hx + i * 0.0085, 0.008, -0.042], [hx + i * 0.009, 0.002, -0.033], 0.003, 0.0007, 4), 0xd8ccb0);
  });

  const ph = { hL: 0, fL: 0.2, hR: 0.5, fR: 0.7 };
  const clips = quadClips({
    walk: { dur: 1.2, A: 0.36, L: 0.75, ph, bob: 0.003 },
    run: { dur: 0.6, A: 0.75, L: 1.1, ph: { hL: 0, hR: 0.08, fL: 0.45, fR: 0.55 }, bob: 0.014, rock: 0.14 },
    neck: ['neck'], graze: [0.55], grazeHead: 0.3,
    lie: { drop: 0.075, f: [-1.35, 0.25], h: [-1.0, 2.0] },
    hook: (n, u, P) => {
      // l'ours marche tête basse en la balançant
      if (n === 'Walk') { R(P, 'neck', 0.16); R(P, 'head', 0, 0.06 * sn(u)); }
    },
  }).filter(([n]) => n !== 'Eating');
  clips.push(
    // se dresse sur ses pattes arrière, hume l'air en tournant la tête, puis retombe
    ['Idle_2', 6, (u, P) => {
      const k = win(u, 0.08, 0.86, 0.2);
      breathe(P, u, 4);
      R(P, 'hips', -1.1 * k);
      M(P, 'hips', 0, 0.03 * k, -0.024 * k);
      for (const L of ['L', 'R']) { R(P, `h${L}1`, 1.1 * k); R(P, `h${L}2`, -0.08 * k); }
      R(P, 'chest', -0.15 * k);
      R(P, 'fL1', 0.75 * k + 0.12 * k * sn(u, 3)); R(P, 'fR1', 0.75 * k + 0.12 * k * sn(u, 3, 0.3));
      R(P, 'fL2', 0.75 * k); R(P, 'fR2', 0.75 * k);
      R(P, 'neck', 0.85 * k);
      R(P, 'head', 0.1 * k - 0.14 * k * pos(sn(u, 5)), 0.45 * k * sn(u, 1, 0.1));
      ears(P, -0.2 * k, 0.3 * blip(u, 0.5));
      R(P, 'tail1', 0.3 * k);
    }],
    // fouille : museau au sol, une patte avant qui gratte la terre
    ['Eating', 3, (u, P) => {
      breathe(P, u, 2);
      R(P, 'neck', 0.55, 0.08 * sn(u));
      R(P, 'head', 0.3 + 0.1 * sn(u, 6), 0.2 * sn(u));
      R(P, 'chest', 0.1);
      M(P, 'hips', 0, -0.004, 0);
      R(P, 'fR1', -0.35 + 0.45 * sn(u, 2));
      R(P, 'fR2', 0.6 * pos(cs(u, 2)));
      R(P, 'jaw', 0.12 * pos(sn(u, 5)));
      R(P, 'hips', 0, 0, 0.03 * sn(u, 2));
      ears(P, 0.1, 0.25 * blip(u, 0.6));
    }],
    // hume l'air, museau levé, en remuant la truffe
    ['Idle_3', 4, (u, P) => {
      const k = win(u, 0.05, 0.95, 0.2);
      breathe(P, u, 3);
      R(P, 'neck', -0.3 * k, 0.15 * k * sn(u));
      R(P, 'head', -0.3 * k + 0.06 * k * sn(u, 8), 0.25 * k * sn(u, 1, 0.25));
      ears(P, -0.15 * k, 0);
    }],
  );
  return { rig: r, clips };
}

// ---------- Éléphant ----------

const ELEPHANT_COATS: Coat[] = [
  // gris de savane, gris rougi de poussière de latérite, gris ardoise
  { skin: 0x8a8682, top: 0xa49e98, dark: 0x5e5a58, ear: 0xa88a86, vein: 0x8a6e6c, tusk: 0xeee4c8, nail: 0xd4cab4, tuft: 0x2a2624, eye: 0x1c1410 },
  { skin: 0x8e7e72, top: 0xaa9684, dark: 0x625650, ear: 0xae8e84, vein: 0x8c6c64, tusk: 0xeadcbc, nail: 0xd0c2a8, tuft: 0x2a2220, eye: 0x1c1410 },
  { skin: 0x726f72, top: 0x8e8a8c, dark: 0x4c4a4e, ear: 0x9a8084, vein: 0x7a6266, tusk: 0xf2eada, nail: 0xd8d0c0, tuft: 0x221e1e, eye: 0x161010 },
];

/** Contour de l'oreille d'éléphant (vue de côté : `x` vers l'arrière depuis la charnière, `y` vers le haut), en forme de carte d'Afrique */
const EAR_OUTLINE: [number, number][] = [
  [0, 0.026], [0.03, 0.036], [0.062, 0.03], [0.086, 0.01], [0.094, -0.02], [0.09, -0.052], [0.078, -0.08],
  [0.06, -0.1], [0.044, -0.122], [0.03, -0.128], [0.018, -0.11], [0.012, -0.08], [0.004, -0.05], [-0.004, -0.014],
];
/** plaque plate du contour, réduite de `k` vers son centre, épaisse de `d` (le long de +x une fois posée) */
function earPlate(k: number, d: number) {
  const sh = new THREE.Shape(), cx = 0.045, cy = -0.045;
  EAR_OUTLINE.forEach(([x, y], i) => { const px = cx + (x - cx) * k, py = cy + (y - cy) * k; if (i) sh.lineTo(px, py); else sh.moveTo(px, py); });
  // la forme est tracée dans le plan (x, y) et épaissie selon z : on la couche dans le plan (z, y), l'arrière vers -z
  return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 1 }).rotateY(Math.PI / 2);
}

/**
 * Éléphant : une seule coque du croupion au poitrail (garrot haut, léger creux des reins, croupe ronde, ventre plus
 * sombre), tête au front bombé qui se prolonge en une trompe continue, ridée de bandes et recourbée au bout ; grandes
 * oreilles plates en forme de carte d'Afrique (dos gris, intérieur rosé veiné) qui battent ; défenses ivoire qui sortent de
 * gaines de peau ; pattes en colonnes qui s'évasent au pied, ridées aux chevilles, ongles clairs ; peau nuancée face par
 * face ; queue à toupet. Marche lente et ample, charge oreilles déployées trompe levée, cueille l'herbe de la trompe et
 * la porte à la bouche, barrit
 */
function elephant(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.19, -0.05);
  r.bone('chest', 'hips', 0, 0.2, 0.04);
  r.bone('ribs', 'chest', 0, 0.2, 0.0);
  r.bone('neck', 'chest', 0, 0.225, 0.1);
  r.bone('head', 'neck', 0, 0.232, 0.122);
  r.bone('jaw', 'head', 0, 0.18, 0.158);
  r.bone('trunk1', 'head', 0, 0.192, 0.19);
  r.bone('trunk2', 'trunk1', 0, 0.128, 0.203);
  r.bone('trunk3', 'trunk2', 0, 0.07, 0.206);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.04, 0.236, 0.134));
  r.bone('tail1', 'hips', 0, 0.238, -0.148);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.046, 0.17, 0.066);
    r.bone(`f${L}2`, `f${L}1`, s * 0.046, 0.09, 0.068);
    r.bone(`h${L}1`, 'hips', s * 0.046, 0.175, -0.088);
    r.bone(`h${L}2`, `h${L}1`, s * 0.046, 0.09, -0.092);
  });
  const mot = { mottle: 0.045 };

  // corps d'une pièce : croupe ronde, creux des reins, garrot haut, poitrail ; échine en arête (un sommet en haut)
  const body: { c: V3; rx: number; ry: number; bone: string | [string, string] }[] = [
    { c: [0, 0.218, -0.156], rx: 0.03, ry: 0.034, bone: 'hips' },
    { c: [0, 0.214, -0.142], rx: 0.058, ry: 0.06, bone: 'hips' },
    { c: [0, 0.204, -0.112], rx: 0.074, ry: 0.079, bone: 'hips' },
    { c: [0, 0.198, -0.062], rx: 0.08, ry: 0.08, bone: 'hips' },
    { c: [0, 0.197, -0.015], rx: 0.082, ry: 0.085, bone: ['hips', 'ribs'] },
    { c: [0, 0.202, 0.03], rx: 0.08, ry: 0.09, bone: 'ribs' },
    { c: [0, 0.208, 0.07], rx: 0.071, ry: 0.084, bone: 'chest' },
    { c: [0, 0.218, 0.098], rx: 0.055, ry: 0.066, bone: 'chest' },
    { c: [0, 0.226, 0.118], rx: 0.044, ry: 0.052, bone: 'neck' },
  ];
  r.loft(body, 10, c.dark, c.top, { ...mot, range: [0.13, 0.29], seed: 11, phase: Math.PI / 2 });

  // tête et trompe d'une pièce : crâne, front bombé, face qui plonge vers la trompe, trompe effilée recourbée au bout
  const head: { c: V3; rx: number; ry: number; bone: string | [string, string] }[] = [
    { c: [0, 0.238, 0.112], rx: 0.036, ry: 0.04, bone: 'head' },
    { c: [0, 0.242, 0.13], rx: 0.048, ry: 0.052, bone: 'head' },
    { c: [0, 0.236, 0.152], rx: 0.049, ry: 0.054, bone: 'head' },
    { c: [0, 0.22, 0.174], rx: 0.041, ry: 0.046, bone: 'head' },
    { c: [0, 0.196, 0.188], rx: 0.03, ry: 0.032, bone: ['head', 'trunk1'] },
    { c: [0, 0.168, 0.197], rx: 0.024, ry: 0.025, bone: 'trunk1' },
    { c: [0, 0.146, 0.201], rx: 0.021, ry: 0.022, bone: 'trunk1' },
    { c: [0, 0.126, 0.203], rx: 0.019, ry: 0.02, bone: ['trunk1', 'trunk2'] },
    { c: [0, 0.104, 0.205], rx: 0.017, ry: 0.018, bone: 'trunk2' },
    { c: [0, 0.084, 0.206], rx: 0.0155, ry: 0.016, bone: 'trunk2' },
    { c: [0, 0.068, 0.206], rx: 0.014, ry: 0.0145, bone: ['trunk2', 'trunk3'] },
    { c: [0, 0.048, 0.207], rx: 0.0128, ry: 0.013, bone: 'trunk3' },
    { c: [0, 0.03, 0.211], rx: 0.0118, ry: 0.012, bone: 'trunk3' },
    { c: [0, 0.019, 0.221], rx: 0.011, ry: 0.0105, bone: 'trunk3' },
    { c: [0, 0.016, 0.232], rx: 0.0105, ry: 0.0095, bone: 'trunk3' },
  ];
  // rides de la trompe : une bande sur deux un peu plus sombre
  r.loft(head, 10, c.dark, c.top, { ...mot, range: [0.02, 0.29], seed: 12, phase: Math.PI / 2, band: (i) => (i >= 5 && i % 2 ? 0.86 : 1) });
  // bouche : lèvre inférieure rose sombre sous la trompe
  r.add('jaw', ell(0.017, 0.01, 0.017, 0), [0, 0.176, 0.176], c.dark);
  r.add('jaw', ell(0.009, 0.004, 0.008, 0), [0, 0.18, 0.184], 0x6e4a4a);
  // yeux petits, enfoncés dans un repli de peau plus sombre
  r.both((s) => {
    r.add('head', ell(0.004, 0.009, 0.012, 0), [s * 0.044, 0.226, 0.166], c.dark, [0, 0, -s * 0.25]);
    r.add('head', ell(0.004, 0.0055, 0.0065, 0), [s * 0.046, 0.227, 0.168], c.eye, [0, 0, -s * 0.25]);
  });
  // défenses : gaine de peau, puis ivoire vers l'avant, vers le bas puis relevé, pointes un peu rentrées
  r.both((s) => {
    const a: V3 = [s * 0.024, 0.19, 0.18], b: V3 = [s * 0.026, 0.168, 0.2], m: V3 = [s * 0.025, 0.152, 0.224], tip: V3 = [s * 0.018, 0.158, 0.252];
    r.put('head', seg([s * 0.022, 0.198, 0.172], a, 0.011, 0.0095, 7), c.skin);
    r.put('head', seg(a, b, 0.0078, 0.007, 6), c.tusk);
    r.put('head', seg(b, m, 0.007, 0.0055, 6), c.tusk);
    r.put('head', seg(m, tip, 0.0055, 0.001, 6), c.tusk);
  });
  // grandes oreilles plates : dos gris, intérieur rosé veiné, tenues un peu écartées du cou
  r.both((s, L) => {
    // les plaques couvrent x de 0 à leur épaisseur : le dos gris vers l'extérieur, l'intérieur rosé tourné vers la tête
    const hinge: V3 = [s * 0.04, 0.236, 0.134], rot: V3 = [0, -s * 0.62, s * 0.12];
    const back = earPlate(1, 0.005), inner = earPlate(0.86, 0.002);
    if (s > 0) inner.translate(-0.002, 0, 0); else back.translate(-0.005, 0, 0);
    r.add(`e${L}`, back, hinge, c.skin, rot, c.top);
    r.add(`e${L}`, inner, hinge, c.ear, rot);
    // veines sombres sur l'intérieur
    for (const [a, b] of [[[0.012, -0.004], [0.05, -0.03]], [[0.01, -0.02], [0.036, -0.075]], [[0.05, -0.03], [0.072, -0.06]]] as [number, number][][]) {
      const v = new THREE.BoxGeometry(0.0012, 0.0022, Math.hypot(b[0] - a[0], b[1] - a[1]));
      v.rotateX(Math.atan2(b[1] - a[1], b[0] - a[0])).translate(s > 0 ? -0.0026 : 0.0026, (a[1] + b[1]) / 2, -(a[0] + b[0]) / 2);
      r.add(`e${L}`, v, hinge, c.vein, rot);
    }
  });
  // queue fine qui pend, toupet sombre
  r.put('tail1', seg([0, 0.24, -0.15], [0, 0.19, -0.166], 0.0065, 0.004, 5), c.skin);
  r.put('tail1', seg([0, 0.19, -0.166], [0, 0.152, -0.168], 0.004, 0.003, 5), c.skin);
  r.add('tail1', ell(0.006, 0.016, 0.006, 0), [0, 0.146, -0.168], c.tuft);
  // pattes en colonnes : cuisse cachée dans le corps, genou, canon qui s'évase au pied, rides aux chevilles, ongles
  r.both((s, L) => {
    const x = s * 0.046;
    for (const [u, z, w] of [['f', 0.067, 1], ['h', -0.09, 1.1]] as [string, number, number][]) {
      const b1 = `${u}${L}1`, b2 = `${u}${L}2`, top = u === 'f' ? 0.2 : 0.21;
      r.loft([
        // le haut de la cuisse s'affine dans le corps : l'épaule et la hanche se fondent dans la coque
        { c: [x * 0.8, top, z], rx: 0.016 * w, ry: 0.028 * w, bone: b1 },
        { c: [x, 0.15, z], rx: 0.031 * w, ry: 0.037 * w, bone: b1 },
        { c: [x, 0.118, z + 0.001], rx: 0.028, ry: 0.031, bone: b1 },
        { c: [x, 0.09, z + 0.002], rx: 0.0255, ry: 0.0275, bone: [b1, b2] },
        { c: [x, 0.058, z + 0.002], rx: 0.0245, ry: 0.026, bone: b2 },
        { c: [x, 0.03, z + 0.002], rx: 0.026, ry: 0.0275, bone: b2 },
        { c: [x, 0.012, z + 0.002], rx: 0.029, ry: 0.03, bone: b2 },
        { c: [x, 0.001, z + 0.002], rx: 0.03, ry: 0.031, bone: b2 },
      ], 9, c.dark, c.skin, { ...mot, range: [0.0, 0.2], seed: u === 'f' ? 13 + s : 17 + s, band: (i) => (i === 4 || i === 5 ? 0.88 : 1) });
      for (const i of [-1.2, 0, 1.2]) r.add(b2, ell(0.0085, 0.007, 0.005, 0), [x + i * 0.0125, 0.0065, z + 0.002 + 0.028 * Math.cos(i * 0.4)], c.nail, [0, i * 0.4, 0]);
    }
  });

  return { rig: r, clips: pachyClips(null) };
}

/**
 * Gestes des pachydermes (éléphant, mammouth) : marche lente et ample, charge oreilles déployées trompe levée, cueillette de
 * la trompe, barrissement, poussière sur le dos ; `lie` : il se couche pour dormir (null : il somnole debout) ; `flapK` :
 * ampleur des battements d'oreilles (petites oreilles du mammouth : moins)
 */
function pachyClips(lie: Quad['lie'], flapK = 1): ClipDef[] {
  const ph = { hL: 0, fL: 0.2, hR: 0.5, fR: 0.7 };
  /** oreilles écartées de la tête (angle autour de la charnière) */
  const flap = (P: Pose, a: number) => { R(P, 'eL', 0, -a * flapK); R(P, 'eR', 0, a * flapK); };
  const trunk = (P: Pose, a: number, b: number, d: number, y = 0) => { R(P, 'trunk1', a, y); R(P, 'trunk2', b, y * 0.6); R(P, 'trunk3', d, y * 0.4); };
  const clips = quadClips({
    walk: { dur: 1.6, A: 0.28, L: 0.6, ph, bob: 0.004 },
    run: { dur: 0.85, A: 0.42, L: 0.8, ph, bob: 0.01, rock: 0.05 },
    neck: ['neck'], graze: [0.12], grazeHead: 0.12,
    lie,
    hook: (n, u, P) => {
      if (n === 'Walk') {
        // la trompe balance comme un pendule, les oreilles battent doucement
        trunk(P, 0.12 * sn(u, 1, 0.2), 0.18 * sn(u, 1, 0.1), 0.25 * sn(u), 0.1 * sn(u, 1, 0.3));
        ears(P, 0, 0);
        flap(P, 0.15 + 0.1 * sn(u, 2));
      } else if (n === 'Gallop') {
        // charge : oreilles déployées, trompe levée
        ears(P, 0.55, 0);
        flap(P, 0.9);
        trunk(P, -0.9 + 0.1 * sn(u), -0.6, -0.5 + 0.15 * sn(u, 1, 0.3));
        R(P, 'head', -0.15);
      } else if (n === 'Idle') {
        // éventail des oreilles, trompe qui se balance et s'enroule
        const fan = pos(sn(u, 4)) * win(u, 0.1, 0.9, 0.1);
        flap(P, 0.2 + 0.5 * fan);
        trunk(P, 0.1 * sn(u, 1), 0.25 * sn(u, 1, -0.1) + 0.3 * win(u, 0.55, 0.8, 0.08), 0.4 * sn(u, 1, -0.2) + 0.6 * win(u, 0.55, 0.8, 0.08), 0.15 * sn(u, 2));
      } else if (n === 'Eating') {
        // la trompe cueille au sol puis porte à la bouche
        const reach = win(u, 0.0, 0.45, 0.12), feed = win(u, 0.5, 0.95, 0.12);
        trunk(P, -0.35 * reach + 0.3 * feed, -0.1 * reach + 1.3 * feed, -0.3 * reach + 1.5 * feed, 0.15 * reach * sn(u, 4));
        flap(P, 0.2 + 0.2 * pos(sn(u, 3)));
      } else if (n === 'Sleep') {
        // somnole debout, la trompe posée au sol
        trunk(P, -0.12, 0.05, -0.25);
        flap(P, 0.05);
      }
    },
  });
  clips.push(
    // barrit : tête levée, trompe dressée, oreilles grandes ouvertes
    ['Idle_2', 4, (u, P) => {
      const k = win(u, 0.1, 0.85, 0.18);
      breathe(P, u, 2);
      R(P, 'neck', -0.15 * k); R(P, 'head', -0.25 * k);
      trunk(P, -1.6 * k, -0.9 * k + 0.2 * k * sn(u, 6), -0.7 * k + 0.3 * k * sn(u, 6, 0.2));
      flap(P, 0.2 + 0.8 * k);
      R(P, 'jaw', 0.35 * k);
      R(P, 'fL1', -0.2 * k); R(P, 'fL2', 0.5 * k * win(u, 0.2, 0.7, 0.1));
      R(P, 'tail1', -0.4 * k);
    }],
    // s'asperge de poussière : trompe repliée sur le dos
    ['Idle_3', 4, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.2);
      breathe(P, u, 2);
      trunk(P, -0.4 * k, -1.4 * k - 0.3 * k * pos(sn(u, 3)), -1.2 * k, 0.4 * k * sn(u, 1, 0.2));
      R(P, 'head', -0.1 * k);
      flap(P, 0.3 + 0.3 * pos(sn(u, 3)));
    }],
  );
  return clips;
}

// ---------- Mammouth ----------

const MAMMOTH_COATS: Coat[] = [
  // brun roux, brun sombre, fauve : laine du dessus plus claire, longs poils plus sombres
  { fur: 0x6a4228, top: 0x8c5a36, dark: 0x40281a, hair: 0x4e301e, skin: 0x3a302c, tusk: 0xeee2c4, tip: 0xd8c8a4, nail: 0x5a4c40, eye: 0x140e0a },
  { fur: 0x54382a, top: 0x725040, dark: 0x30201a, hair: 0x3e2a20, skin: 0x342c2a, tusk: 0xf0e6cc, tip: 0xdacca8, nail: 0x564a40, eye: 0x120c0a },
  { fur: 0x7a5434, top: 0xa47448, dark: 0x4a3220, hair: 0x5c3c24, skin: 0x3e322c, tusk: 0xeadcb8, tip: 0xd2c09a, nail: 0x5e5044, eye: 0x161008 },
];

/**
 * Mammouth : les os et les gestes de l'éléphant (`pachyClips`), une autre bête : garrot haut en bosse, dos qui tombe vers une
 * croupe basse, crâne en dôme au-dessus d'un creux de nuque ; laine nuancée face par face, longue frange de poils qui pend
 * des flancs et du poitrail jusqu'aux genoux, manchons laineux aux pattes ; petites oreilles rondes et velues ; grandes
 * défenses spiralées qui descendent, s'écartent puis remontent l'une vers l'autre ; queue courte à toupet ; il se couche
 * pour dormir (ou épuisé) au lieu de somnoler debout
 */
function mammoth(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig(), rnd = mulberry32(31);
  r.bone('hips', null, 0, 0.19, -0.05);
  r.bone('chest', 'hips', 0, 0.2, 0.04);
  r.bone('ribs', 'chest', 0, 0.2, 0.0);
  r.bone('neck', 'chest', 0, 0.23, 0.1);
  r.bone('head', 'neck', 0, 0.24, 0.122);
  r.bone('jaw', 'head', 0, 0.18, 0.158);
  r.bone('trunk1', 'head', 0, 0.194, 0.188);
  r.bone('trunk2', 'trunk1', 0, 0.128, 0.203);
  r.bone('trunk3', 'trunk2', 0, 0.07, 0.206);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.044, 0.262, 0.126));
  r.bone('tail1', 'hips', 0, 0.23, -0.15);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.05, 0.17, 0.068);
    r.bone(`f${L}2`, `f${L}1`, s * 0.05, 0.09, 0.07);
    r.bone(`h${L}1`, 'hips', s * 0.05, 0.17, -0.09);
    r.bone(`h${L}2`, `h${L}1`, s * 0.05, 0.09, -0.094);
  });
  const wool = { mottle: 0.1 };
  type Ring = { c: V3; rx: number; ry: number; bone: string | [string, string] };

  // corps d'une pièce : croupe basse et ronde, dos qui monte vers la bosse du garrot, poitrail profond
  const body: Ring[] = [
    { c: [0, 0.212, -0.16], rx: 0.03, ry: 0.032, bone: 'hips' },
    { c: [0, 0.207, -0.146], rx: 0.062, ry: 0.062, bone: 'hips' },
    { c: [0, 0.203, -0.114], rx: 0.08, ry: 0.078, bone: 'hips' },
    { c: [0, 0.204, -0.064], rx: 0.087, ry: 0.086, bone: 'hips' },
    { c: [0, 0.21, -0.016], rx: 0.09, ry: 0.096, bone: ['hips', 'ribs'] },
    { c: [0, 0.219, 0.028], rx: 0.088, ry: 0.108, bone: 'ribs' },
    { c: [0, 0.227, 0.066], rx: 0.08, ry: 0.112, bone: 'chest' },
    { c: [0, 0.232, 0.096], rx: 0.062, ry: 0.092, bone: 'chest' },
    { c: [0, 0.238, 0.116], rx: 0.047, ry: 0.066, bone: 'neck' },
  ];
  r.loft(body, 11, c.dark, c.top, { ...wool, range: [0.11, 0.34], seed: 41, phase: Math.PI / 2 });
  // la bosse du garrot, plus sombre, et des mèches sur le dos
  r.add('chest', ell(0.05, 0.03, 0.06, 1), [0, 0.318, 0.05], c.hair, [0.15, 0, 0], c.fur);
  for (let i = 0; i < 7; i++) {
    const z = -0.12 + i * 0.035, top = 0.29 + 0.035 * smooth((z + 0.12) / 0.18);
    r.add(z > 0.01 ? 'chest' : 'hips', ell(0.022, 0.012, 0.03, 0), [(rnd() - 0.5) * 0.05, top, z], i % 2 ? c.top : c.fur, [0, rnd() * 3, 0]);
  }

  // la frange : de longues mèches pendent des flancs et du poitrail jusqu'aux genoux, un peu évasées, de teintes mêlées
  body.forEach((g, i) => {
    if (i < 2 || i > 7) return;
    const bone = Array.isArray(g.bone) ? g.bone[0] : g.bone;
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (1.12 + (k / 8) * 0.76), x = g.c[0] + g.rx * Math.cos(a) * 1.02, y = g.c[1] + g.ry * Math.sin(a) * 0.96;
      const len = 0.06 + 0.035 * Math.abs(Math.cos(a)) + rnd() * 0.02, rad = 0.016 + rnd() * 0.006, out = Math.cos(a) * 0.35;
      const lock = new THREE.ConeGeometry(rad, len, 5).rotateX(Math.PI).translate(0, -len / 2 + 0.01, 0);
      r.add(bone, lock, [x, y, g.c[2] + (rnd() - 0.5) * 0.02], rnd() < 0.5 ? c.hair : c.dark, [(rnd() - 0.5) * 0.15, rnd() * 2, -out], c.fur);
    }
  });
  // le jabot : des mèches sous le cou et le poitrail
  for (let k = 0; k < 5; k++) {
    const x = (k - 2) * 0.022, len = 0.07 + rnd() * 0.02;
    const lock = new THREE.ConeGeometry(0.018, len, 5).rotateX(Math.PI).translate(0, -len / 2 + 0.01, 0);
    r.add(k % 2 ? 'chest' : 'neck', lock, [x, 0.17, 0.112 - Math.abs(k - 2) * 0.008], c.hair, [-0.25, rnd() * 2, x * 3], c.fur);
  }

  // tête et trompe d'une pièce : nuque creusée, crâne haut, face qui plonge vers la trompe, trompe effilée recourbée au bout
  const head: Ring[] = [
    { c: [0, 0.244, 0.112], rx: 0.038, ry: 0.044, bone: 'head' },
    { c: [0, 0.256, 0.128], rx: 0.05, ry: 0.062, bone: 'head' },
    { c: [0, 0.254, 0.148], rx: 0.05, ry: 0.064, bone: 'head' },
    { c: [0, 0.232, 0.17], rx: 0.043, ry: 0.052, bone: 'head' },
    { c: [0, 0.2, 0.186], rx: 0.031, ry: 0.033, bone: ['head', 'trunk1'] },
    { c: [0, 0.17, 0.196], rx: 0.025, ry: 0.026, bone: 'trunk1' },
    { c: [0, 0.146, 0.201], rx: 0.022, ry: 0.023, bone: 'trunk1' },
    { c: [0, 0.126, 0.203], rx: 0.02, ry: 0.021, bone: ['trunk1', 'trunk2'] },
    { c: [0, 0.104, 0.205], rx: 0.018, ry: 0.019, bone: 'trunk2' },
    { c: [0, 0.084, 0.206], rx: 0.0165, ry: 0.017, bone: 'trunk2' },
    { c: [0, 0.068, 0.206], rx: 0.015, ry: 0.0155, bone: ['trunk2', 'trunk3'] },
    { c: [0, 0.048, 0.207], rx: 0.0135, ry: 0.014, bone: 'trunk3' },
    { c: [0, 0.03, 0.211], rx: 0.0125, ry: 0.0125, bone: 'trunk3' },
    { c: [0, 0.019, 0.221], rx: 0.0115, ry: 0.011, bone: 'trunk3' },
    { c: [0, 0.016, 0.232], rx: 0.011, ry: 0.01, bone: 'trunk3' },
  ];
  r.loft(head, 10, c.dark, c.top, { ...wool, range: [0.02, 0.33], seed: 42, phase: Math.PI / 2, band: (i) => (i >= 5 && i % 2 ? 0.86 : 1) });
  // le dôme du crâne, laineux, et la touffe du front
  r.add('head', ell(0.04, 0.032, 0.042, 1), [0, 0.306, 0.138], c.fur, [0, 0, 0], c.top);
  r.add('head', ell(0.026, 0.014, 0.022, 0), [0, 0.296, 0.168], c.hair, [0.4, 0, 0]);
  // bouche sous la trompe
  r.add('jaw', ell(0.017, 0.01, 0.017, 0), [0, 0.176, 0.176], c.dark);
  r.add('jaw', ell(0.009, 0.004, 0.008, 0), [0, 0.18, 0.184], 0x5a3a36);
  // yeux petits, dans un repli de laine
  r.both((s) => {
    r.add('head', ell(0.005, 0.01, 0.013, 0), [s * 0.046, 0.232, 0.168], c.hair, [0, 0, -s * 0.25]);
    r.add('head', ell(0.004, 0.0055, 0.0065, 0), [s * 0.048, 0.233, 0.17], c.eye, [0, 0, -s * 0.25]);
  });
  // petites oreilles rondes et velues, plaquées contre la tête
  r.both((s, L) => {
    r.add(`e${L}`, ell(0.008, 0.024, 0.02, 1), [s * 0.048, 0.258, 0.122], c.hair, [0, -s * 0.3, s * 0.15], c.fur);
    r.add(`e${L}`, ell(0.004, 0.015, 0.012, 0), [s * 0.052, 0.256, 0.126], c.skin, [0, -s * 0.3, s * 0.15]);
  });
  // défenses spiralées : elles sortent de leur gaine, descendent en avant, s'écartent, puis remontent l'une vers l'autre
  r.both((s) => {
    const pts: V3[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, a = t * Math.PI * 1.15;
      pts.push([s * (0.026 + Math.sin(a) * 0.05 - t * t * 0.028), 0.192 - Math.sin(a * 0.9) * 0.05 + t * t * 0.06, 0.18 + (1 - Math.cos(a * 0.85)) * 0.07 - t * t * 0.03]);
    }
    r.put('head', seg([s * 0.024, 0.204, 0.168], pts[0], 0.017, 0.016, 7), c.fur);
    for (let k = 0; k < 8; k++) {
      // chaque tronçon déborde un peu sur le suivant : pas de jour aux coudes
      const a = pts[k], b = pts[k + 1], e: V3 = [b[0] + (b[0] - a[0]) * 0.15, b[1] + (b[1] - a[1]) * 0.15, b[2] + (b[2] - a[2]) * 0.15];
      r.put('head', seg(a, k < 7 ? e : b, 0.013 * (1 - k / 8) + 0.0025, 0.013 * (1 - (k + 1) / 8) + 0.002, 7), k > 5 ? c.tip : c.tusk);
    }
  });
  // queue courte qui se perd dans la laine, toupet sombre
  r.put('tail1', seg([0, 0.232, -0.155], [0, 0.195, -0.17], 0.008, 0.005, 5), c.fur);
  r.add('tail1', ell(0.009, 0.022, 0.009, 0), [0, 0.18, -0.172], c.dark);
  // pattes en colonnes, gainées de laine : cuisse dans le corps, manchon de longs poils au-dessus du genou, pied large
  r.both((s, L) => {
    const x = s * 0.05;
    for (const [u, z, w] of [['f', 0.069, 1], ['h', -0.092, 1.08]] as [string, number, number][]) {
      const b1 = `${u}${L}1`, b2 = `${u}${L}2`, top = u === 'f' ? 0.2 : 0.21;
      r.loft([
        { c: [x * 0.8, top, z], rx: 0.018 * w, ry: 0.03 * w, bone: b1 },
        { c: [x, 0.15, z], rx: 0.034 * w, ry: 0.04 * w, bone: b1 },
        { c: [x, 0.118, z + 0.001], rx: 0.031, ry: 0.034, bone: b1 },
        { c: [x, 0.09, z + 0.002], rx: 0.027, ry: 0.029, bone: [b1, b2] },
        { c: [x, 0.058, z + 0.002], rx: 0.0255, ry: 0.027, bone: b2 },
        { c: [x, 0.03, z + 0.002], rx: 0.027, ry: 0.0285, bone: b2 },
        { c: [x, 0.012, z + 0.002], rx: 0.03, ry: 0.031, bone: b2 },
        { c: [x, 0.001, z + 0.002], rx: 0.031, ry: 0.032, bone: b2 },
      ], 9, c.hair, c.fur, { ...wool, range: [0.0, 0.2], seed: u === 'f' ? 43 + s : 47 + s });
      // le manchon : des mèches tout autour, de la cuisse au genou
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU + rnd() * 0.4, len = 0.045 + rnd() * 0.015;
        const lock = new THREE.ConeGeometry(0.012, len, 5).rotateX(Math.PI).translate(0, -len / 2 + 0.008, 0);
        r.add(b1, lock, [x + Math.cos(a) * 0.028, 0.125, z + Math.sin(a) * 0.03], rnd() < 0.5 ? c.hair : c.dark, [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25], c.fur);
      }
      r.add(b2, ell(0.032, 0.006, 0.033, 1), [x, 0.004, z + 0.003], c.nail);
    }
  });

  return { rig: r, clips: pachyClips({ drop: 0.1, f: [1.3, -2.35], h: [-1.15, 2.25] }, 0.35) };
}

// ---------- Girafe ----------

const GIRAFFE_COATS: Coat[] = [
  { base: 0xe8b860, spot: 0x8a5228, belly: 0xf4e2bc, mane: 0x6a4024, muzzle: 0xd8b888, hoof: 0x3a2e28 },
  { base: 0xf0c878, spot: 0xa0602c, belly: 0xf8ecd0, mane: 0x7a4a26, muzzle: 0xe4c89c, hoof: 0x3e3028 },
  { base: 0xdcae5c, spot: 0x6e4224, belly: 0xf0dcb0, mane: 0x5a3820, muzzle: 0xd0b080, hoof: 0x342a24 },
];

/** Pose couchée des ongulés : pattes avant repliées sous le poitrail, pattes arrière ramenées sous le ventre */
const TUCK = (drop: number) => ({ drop, f: [1.35, -2.45] as [number, number], h: [-1.15, 2.3] as [number, number] });

/**
 * Girafe : très long cou en deux segments, crinière courte, ossicônes aux bouts sombres, robe réticulée de taches brunes,
 * hautes pattes aux genoux saillants, queue à toupet ; marche l'amble (les deux pattes d'un côté ensemble) en balançant
 * le cou, galope, broute les cimes en tirant la langue, écarte les pattes avant pour boire
 */
function giraffe(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig(), rnd = mulberry32(77);
  const n0: V3 = [0, 0.25, 0.065], n1: V3 = [0, 0.34, 0.094], n2: V3 = [0, 0.432, 0.112];
  r.bone('hips', null, 0, 0.22, -0.045);
  r.bone('chest', 'hips', 0, 0.235, 0.03);
  r.bone('ribs', 'chest', 0, 0.235, 0.03);
  r.bone('n1', 'chest', ...n0);
  r.bone('n2', 'n1', ...n1);
  r.bone('head', 'n2', ...n2);
  r.bone('jaw', 'head', 0, 0.428, 0.14);
  r.bone('tongue', 'head', 0, 0.426, 0.15);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.014, 0.448, 0.118));
  r.bone('tail1', 'hips', 0, 0.245, -0.09);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.022, 0.215, 0.055);
    r.bone(`f${L}2`, `f${L}1`, s * 0.022, 0.112, 0.057);
    r.bone(`h${L}1`, 'hips', s * 0.022, 0.215, -0.062);
    r.bone(`h${L}2`, `h${L}1`, s * 0.022, 0.112, -0.07);
  });

  const mot = { mottle: 0.04 };
  type Ring = LoftRing;
  // corps d'une pièce : croupe qui tombe, garrot haut, poitrail profond ; ventre clair sans taches
  const body: Ring[] = [
    { c: [0, 0.233, -0.096], rx: 0.011, ry: 0.014, bone: 'hips' },
    { c: [0, 0.233, -0.086], rx: 0.023, ry: 0.027, bone: 'hips' },
    { c: [0, 0.231, -0.066], rx: 0.031, ry: 0.035, bone: 'hips' },
    { c: [0, 0.23, -0.036], rx: 0.033, ry: 0.037, bone: 'hips' },
    { c: [0, 0.233, -0.006], rx: 0.035, ry: 0.041, bone: ['hips', 'ribs'] },
    { c: [0, 0.239, 0.024], rx: 0.037, ry: 0.046, bone: 'ribs' },
    { c: [0, 0.247, 0.048], rx: 0.034, ry: 0.049, bone: 'chest' },
    { c: [0, 0.258, 0.066], rx: 0.027, ry: 0.043, bone: 'chest' },
    { c: [0, 0.266, 0.075], rx: 0.022, ry: 0.034, bone: ['chest', 'n1'] },
  ];
  r.loft(body, 12, c.belly, c.base, { ...mot, range: [0.19, 0.27], seed: 51, phase: Math.PI / 2 });
  // long cou d'une coque, de plus en plus fin, aux plaques plus petites
  const neck: Ring[] = [
    { c: [0, 0.262, 0.066], rx: 0.024, ry: 0.03, bone: 'chest' },
    { c: [0, 0.29, 0.076], rx: 0.021, ry: 0.026, bone: 'n1' },
    { c: [0, 0.318, 0.086], rx: 0.019, ry: 0.0225, bone: 'n1' },
    { c: [0, 0.342, 0.094], rx: 0.0175, ry: 0.02, bone: ['n1', 'n2'] },
    { c: [0, 0.37, 0.101], rx: 0.016, ry: 0.018, bone: 'n2' },
    { c: [0, 0.4, 0.107], rx: 0.0145, ry: 0.0165, bone: 'n2' },
    { c: [0, 0.427, 0.112], rx: 0.0135, ry: 0.015, bone: ['n2', 'head'] },
    { c: [0, 0.442, 0.116], rx: 0.0135, ry: 0.015, bone: 'head' },
  ];
  r.loft(neck, 9, c.belly, c.base, { ...mot, range: [0.26, 0.3], seed: 52, phase: Math.PI / 2 });
  // crinière courte en arête sur la nuque
  const mane: Ring[] = neck.slice(1, 7).map((n) => {
    const w = n.ry + 0.003;
    return { c: [0, n.c[1] + 0.3 * w, n.c[2] - 0.95 * w] as V3, rx: 0.0028, ry: 0.0055, bone: n.bone };
  });
  r.loft(mane, 4, c.mane, c.mane, { mottle: 0.08, seed: 53, phase: 0 });
  // robe réticulée : plaques brunes irrégulières posées sur la coque, en quinconce, chacune sa nuance ; ventre et gorge clairs
  const spot = (rings: Ring[], t: number, a: number, w: number) => {
    const o = onLoft(rings, t, a);
    r.add(o.bone, patch(w * (0.85 + rnd() * 0.3), w * (0.85 + rnd() * 0.3), rnd), o.at, _cc.setHex(c.spot).multiplyScalar(0.88 + rnd() * 0.24).getHex(), o.rot);
  };
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) {
      const a = -0.55 + (j + (i % 2) * 0.5) * 0.53 + (rnd() - 0.5) * 0.12;
      if (a > Math.PI + 0.55) continue;
      spot(body, 0.08 + i * 0.1 + (rnd() - 0.5) * 0.03, a, 0.0115);
    }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 4; j++) {
      // autour du cou, sauf la gorge (a = −π/2) et la crinière (π/2)
      const a = -Math.PI / 2 + 0.75 + (j + (i % 2) * 0.5) * 0.62 + (rnd() - 0.5) * 0.1, k = 1 - i * 0.05;
      if (Math.abs(Math.sin(a) - 1) < 0.08) continue;
      spot(neck, 0.06 + i * 0.088, a, 0.0088 * k);
      spot(neck, 0.06 + i * 0.088, Math.PI - a, 0.0088 * k);
    }
  // tête : crâne, front, long chanfrein, museau clair
  r.loft([
    { c: [0, 0.449, 0.106], rx: 0.011, ry: 0.012, bone: 'head' },
    { c: [0, 0.451, 0.119], rx: 0.0165, ry: 0.0172, bone: 'head' },
    { c: [0, 0.446, 0.134], rx: 0.0152, ry: 0.0158, bone: 'head' },
    { c: [0, 0.438, 0.149], rx: 0.0122, ry: 0.0132, bone: 'head' },
    { c: [0, 0.431, 0.163], rx: 0.0108, ry: 0.0115, bone: 'head' },
    { c: [0, 0.427, 0.173], rx: 0.0094, ry: 0.0094, bone: 'head' },
    { c: [0, 0.425, 0.178], rx: 0.005, ry: 0.005, bone: 'head' },
  ], 8, c.muzzle, c.base, { ...mot, range: [0.42, 0.462], seed: 54, phase: Math.PI / 2 });
  r.both((s) => {
    // naseaux, œil sombre sous une arcade, ossicônes velus aux bouts noirs
    r.add('head', ell(0.0022, 0.0035, 0.0028, 0), [s * 0.0068, 0.43, 0.174], 0x2a1e1a, [0.2, 0, -s * 0.3]);
    r.add('head', ell(0.0045, 0.0045, 0.0035, 0), [s * 0.0158, 0.448, 0.134], 0x161010);
    r.add('head', ell(0.0055, 0.0022, 0.006, 0), [s * 0.0152, 0.4525, 0.134], c.base, [0, 0, -s * 0.3]);
    r.put('head', seg([s * 0.0075, 0.462, 0.114], [s * 0.011, 0.48, 0.109], 0.0042, 0.0034, 6), c.base);
    r.add('head', ell(0.0048, 0.0048, 0.0048, 0), [s * 0.0112, 0.481, 0.109], c.mane);
  });
  r.add('jaw', ell(0.0095, 0.0058, 0.017, 0), [0, 0.421, 0.155], c.muzzle);
  // langue (rentrée dans la bouche, elle sort pour cueillir)
  r.add('tongue', bx(0.006, 0.003, 0.022), [0, 0.426, 0.152], 0x3a2a4a);
  // oreilles en feuille : dos de la robe, creux clair
  r.both((s, L) => {
    r.add(`e${L}`, ell(0.012, 0.0048, 0.0058, 0), [s * 0.024, 0.449, 0.114], c.base, [0, 0, s * 0.4]);
    r.add(`e${L}`, ell(0.0085, 0.0028, 0.0035, 0), [s * 0.0245, 0.4505, 0.1162], c.belly, [0, 0, s * 0.4]);
  });
  // queue fine à toupet sombre
  r.put('tail1', seg([0, 0.245, -0.09], [0, 0.17, -0.104], 0.0035, 0.0025, 5), c.base);
  r.add('tail1', ell(0.006, 0.018, 0.006, 0), [0, 0.16, -0.106], c.mane);
  // hautes pattes : cuisse fondue dans le corps (quelques plaques), genou saillant, canon clair, boulet, sabot fendu
  r.both((s, L) => {
    for (const [u, x, z] of [['f', s * 0.022, 0.055], ['h', s * 0.022, -0.062]] as [string, number, number][]) {
      const b1 = `${u}${L}1`, b2 = `${u}${L}2`, fore = u === 'f', k = fore ? 0 : 1;
      const leg: Ring[] = [
        { c: [x * 0.75, 0.245, z - k * 0.004], rx: fore ? 0.014 : 0.016, ry: fore ? 0.028 : 0.034, bone: b1 },
        { c: [x, 0.196, z - k * 0.004], rx: fore ? 0.015 : 0.017, ry: fore ? 0.02 : 0.026, bone: b1 },
        { c: [x, 0.152, z + 0.001 - k * 0.006], rx: 0.0098, ry: fore ? 0.0112 : 0.0135, bone: b1 },
        { c: [x, 0.122, z + 0.002 - k * 0.008], rx: 0.0078, ry: 0.0088, bone: b1 },
        { c: [x, 0.112, z + 0.002 - k * 0.008], rx: 0.0092, ry: fore ? 0.0104 : 0.0115, bone: [b1, b2] },
        { c: [x, 0.098, z + 0.002 - k * 0.007], rx: 0.0068, ry: 0.0075, bone: b2 },
        { c: [x, 0.032, z + 0.003 - k * 0.001], rx: 0.006, ry: 0.0065, bone: b2 },
        { c: [x, 0.019, z + 0.003], rx: 0.0074, ry: 0.0076, bone: b2 },
        { c: [x, 0.012, z + 0.004], rx: 0.0064, ry: 0.0064, bone: b2 },
      ];
      r.loft(leg, 7, c.belly, c.base, { ...mot, range: [0.1, 0.2], seed: 55 + (fore ? 0 : 2) + s });
      // quelques taches plus petites sur la cuisse et le bras, du côté extérieur
      for (const [t, a] of [[0.07, 0.1], [0.14, -0.9], [0.21, 0.7], [0.28, -0.2]]) {
        const o = onLoft(leg, t, s > 0 ? a : Math.PI - a);
        r.add(b1, patch(0.0058, 0.0068, rnd, 5), o.at, c.spot, o.rot);
      }
      for (const o of [-1, 1]) r.put(b2, seg([x + o * 0.0034, 0, z + 0.007], [x + o * 0.003, 0.012, z + 0.003], 0.0052, 0.0034, 5), c.hoof);
    }
  });

  const pace = { hL: 0, fL: 0.06, hR: 0.5, fR: 0.56 };
  const clips = quadClips({
    walk: { dur: 1.4, A: 0.3, L: 0.7, ph: pace, bob: 0.004 },
    run: { dur: 0.8, A: 0.6, L: 1.0, ph: { hL: 0, hR: 0.1, fL: 0.45, fR: 0.55 }, bob: 0.016, rock: 0.1 },
    neck: ['n1', 'n2'], graze: [0.9, 0.5], grazeHead: 0.3,
    lie: TUCK(0.15),
    hook: (n, u, P) => {
      // le long cou balance au rythme des pas, fortement au galop
      if (n === 'Walk') { R(P, 'n1', 0.06 * sn(u, 2, 0.15)); R(P, 'n2', -0.04 * sn(u, 2, 0.25)); }
      if (n === 'Gallop') { R(P, 'n1', 0.25 * sn(u, 1, 0.3) + 0.25); R(P, 'n2', -0.15 * sn(u, 1, 0.4)); }
      if (n === 'Sleep') { R(P, 'n1', -0.25); R(P, 'n2', 0.2); }
    },
  }).filter(([n]) => n !== 'Eating');
  clips.push(
    // broute les cimes : cou dressé, tête levée, langue qui s'enroule autour des feuilles
    ['Eating', 5, (u, P) => {
      breathe(P, u, 2);
      R(P, 'n1', -0.25 + 0.04 * sn(u, 1), 0.12 * sn(u));
      R(P, 'n2', -0.15);
      R(P, 'head', -0.55 + 0.1 * pos(sn(u, 3)), 0.15 * sn(u, 1, 0.3));
      const lick = Math.max(blip(u, 0.2, 0.07), blip(u, 0.52, 0.07), blip(u, 0.8, 0.07));
      M(P, 'tongue', 0, 0.002 * lick, 0.02 * lick);
      R(P, 'tongue', -0.4 * lick);
      R(P, 'jaw', 0.25 * lick + 0.12 * pos(sn(u, 8)) * (1 - lick));
      ears(P, 0, 0.3 * blip(u, 0.65));
      R(P, 'tail1', 0, 0.4 * sn(u, 3) * win(u, 0.3, 0.6, 0.05));
    }],
    // boit : pattes avant écartées, long cou plongé vers l'eau, langue qui lape
    ['Drink', 5, (u, P) => {
      const k = win(u, 0.0, 1.0, 0.18);
      breathe(P, u, 2);
      R(P, 'fL1', 0, 0, 0.36 * k); R(P, 'fR1', 0, 0, -0.36 * k);
      R(P, 'fL2', 0, 0, -0.1 * k); R(P, 'fR2', 0, 0, 0.1 * k);
      M(P, 'chest', 0, -0.02 * k, 0);
      R(P, 'chest', 0.12 * k);
      R(P, 'n1', 1.25 * k); R(P, 'n2', 0.55 * k);
      R(P, 'head', 0.25 * k);
      const lap = pos(sn(u, 6)) * win(u, 0.25, 0.8, 0.05);
      M(P, 'tongue', 0, 0, 0.015 * lap);
      R(P, 'jaw', 0.2 * lap);
      ears(P, 0, 0.3 * blip(u, 0.5));
    }],
    // tend le cou pour regarder au loin
    ['Idle_2', 5, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.2);
      breathe(P, u, 2);
      R(P, 'n1', -0.2 * k, 0.25 * k * sn(u, 1, 0.1)); R(P, 'n2', -0.1 * k);
      R(P, 'head', 0.1 * k, 0.4 * k * sn(u, 1, 0.15));
      ears(P, -0.2 * k, 0.3 * blip(u, 0.4));
      R(P, 'jaw', 0.1 * pos(sn(u, 10)));
    }],
  );
  return { rig: r, clips };
}

// ---------- Chameau ----------

const CAMEL_COATS: Coat[] = [
  { base: 0xc89a64, hair: 0x9a6c40, belly: 0xdcbc8c, leg: 0xd2aa74, knee: 0x7a5a3a, foot: 0x8a6c50, muzzle: 0xb89068 },
  { base: 0xb48452, hair: 0x845a34, belly: 0xceac7c, leg: 0xc09460, knee: 0x6a4c30, foot: 0x7a5e44, muzzle: 0xa47c58 },
  { base: 0xd8b07a, hair: 0xac8050, belly: 0xe8cca0, leg: 0xdcb888, knee: 0x86663e, foot: 0x967858, muzzle: 0xc49e74 },
];

/**
 * Chameau : coque d'une pièce au ventre clair, deux bosses coiffées de longs poils sombres qui retombent en mèches, cou en S
 * (gorge plus sombre, barbe), tête au chanfrein busqué, lèvre supérieure fendue, naseaux en fente, yeux sous de lourdes
 * paupières, petites oreilles ; hautes pattes en coques (cuisses plates, genoux calleux, canons fins), larges pieds en
 * coussinet à deux ongles, callosité du poitrail ; marche l'amble en dodelinant, mâchonne de côté, s'agenouille pour dormir
 */
function camel(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const n0: V3 = [0, 0.165, 0.075], n1: V3 = [0, 0.19, 0.13], n2: V3 = [0, 0.262, 0.142];
  r.bone('hips', null, 0, 0.15, -0.04);
  r.bone('chest', 'hips', 0, 0.155, 0.035);
  r.bone('ribs', 'chest', 0, 0.155, 0.035);
  r.bone('n1', 'chest', ...n0);
  r.bone('n2', 'n1', ...n1);
  r.bone('head', 'n2', ...n2);
  r.bone('jaw', 'head', 0, 0.258, 0.168);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.012, 0.284, 0.143));
  r.bone('tail1', 'hips', 0, 0.168, -0.088);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.024, 0.14, 0.055);
    r.bone(`f${L}2`, `f${L}1`, s * 0.024, 0.07, 0.058);
    r.bone(`h${L}1`, 'hips', s * 0.026, 0.145, -0.06);
    r.bone(`h${L}2`, `h${L}1`, s * 0.026, 0.07, -0.068);
  });

  const mot = { mottle: 0.05 };
  type Ring = { c: V3; rx: number; ry: number; bone: string | [string, string] };

  // corps d'une pièce : croupe qui tombe, ventre rond, poitrail étroit et haut ; ventre clair
  r.loft([
    { c: [0, 0.162, -0.094], rx: 0.012, ry: 0.016, bone: 'hips' },
    { c: [0, 0.16, -0.084], rx: 0.026, ry: 0.032, bone: 'hips' },
    { c: [0, 0.156, -0.062], rx: 0.034, ry: 0.039, bone: 'hips' },
    { c: [0, 0.153, -0.028], rx: 0.037, ry: 0.041, bone: 'hips' },
    { c: [0, 0.153, 0.004], rx: 0.038, ry: 0.042, bone: ['hips', 'ribs'] },
    { c: [0, 0.156, 0.034], rx: 0.036, ry: 0.043, bone: 'ribs' },
    { c: [0, 0.16, 0.06], rx: 0.028, ry: 0.039, bone: 'chest' },
    { c: [0, 0.162, 0.074], rx: 0.02, ry: 0.03, bone: 'chest' },
  ], 10, c.belly, c.base, { ...mot, range: [0.115, 0.19], seed: 41, phase: Math.PI / 2 });
  // deux bosses (la plus haute devant), coiffées de longs poils plus sombres ; mèches qui en retombent
  for (const [b, z, top, w] of [['chest', 0.032, 0.242, 1], ['hips', -0.036, 0.234, 0.94]] as [string, number, number, number][]) {
    r.loft([
      { c: [0, 0.17, z], rx: 0.03 * w, ry: 0.036 * w, bone: b },
      { c: [0, 0.196, z - 0.001], rx: 0.027 * w, ry: 0.031 * w, bone: b },
      { c: [0, top - 0.026, z - 0.002], rx: 0.024 * w, ry: 0.027 * w, bone: b },
      { c: [0, top - 0.012, z - 0.003], rx: 0.019 * w, ry: 0.021 * w, bone: b },
      { c: [0, top - 0.003, z - 0.004], rx: 0.011 * w, ry: 0.012 * w, bone: b },
    ], 9, c.base, c.hair, { ...mot, range: [0.19, top], seed: b === 'chest' ? 42 : 43, phase: 0.2 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3, x = Math.cos(a) * 0.016 * w, dz = Math.sin(a) * 0.018 * w;
      r.put(b, seg([x * 1.1, top - 0.012, z + dz * 1.1], [x * 1.45, top - 0.028, z + dz * 1.35], 0.004, 0.0012, 4), c.hair);
    }
  }
  // callosité du poitrail, sur laquelle il s'agenouille
  r.add('ribs', ell(0.014, 0.005, 0.018, 0), [0, 0.114, 0.038], c.knee);
  // cou en S : il descend du poitrail vers l'avant puis se relève ; gorge et barbe plus sombres
  const neck: Ring[] = [
    { c: [0, 0.165, 0.062], rx: 0.02, ry: 0.027, bone: 'chest' },
    { c: [0, 0.165, 0.083], rx: 0.0175, ry: 0.022, bone: 'n1' },
    { c: [0, 0.172, 0.105], rx: 0.015, ry: 0.0185, bone: 'n1' },
    { c: [0, 0.186, 0.125], rx: 0.0135, ry: 0.0165, bone: ['n1', 'n2'] },
    { c: [0, 0.21, 0.138], rx: 0.0122, ry: 0.0145, bone: 'n2' },
    { c: [0, 0.236, 0.142], rx: 0.0115, ry: 0.0135, bone: 'n2' },
    { c: [0, 0.258, 0.142], rx: 0.0118, ry: 0.0135, bone: ['n2', 'head'] },
    { c: [0, 0.27, 0.141], rx: 0.0125, ry: 0.012, bone: 'head' },
  ];
  r.loft(neck, 8, c.hair, c.base, { ...mot, range: [0.16, 0.2], seed: 44 });
  // barbe sous la gorge, mèches au haut du cou
  for (let i = 0; i < 5; i++) {
    const t = i / 4, z = 0.088 + t * 0.042, y = 0.15 + t * 0.03;
    r.put(t < 0.6 ? 'n1' : 'n2', seg([0, y + 0.004, z + 0.002], [0, y - 0.012 + t * 0.004, z - 0.002], 0.006, 0.0015, 4), c.hair);
  }
  // tête : crâne, chanfrein, museau long, lèvre supérieure fendue qui pend, naseaux en fente
  r.loft([
    { c: [0, 0.279, 0.136], rx: 0.011, ry: 0.011, bone: 'head' },
    { c: [0, 0.282, 0.147], rx: 0.0155, ry: 0.0155, bone: 'head' },
    { c: [0, 0.279, 0.161], rx: 0.0148, ry: 0.0145, bone: 'head' },
    { c: [0, 0.272, 0.176], rx: 0.0118, ry: 0.013, bone: 'head' },
    { c: [0, 0.266, 0.19], rx: 0.0108, ry: 0.0118, bone: 'head' },
    { c: [0, 0.262, 0.2], rx: 0.0098, ry: 0.0098, bone: 'head' },
    { c: [0, 0.26, 0.206], rx: 0.0055, ry: 0.0055, bone: 'head' },
  ], 8, c.muzzle, c.base, { ...mot, range: [0.255, 0.292], seed: 45, phase: Math.PI / 2 });
  r.both((s) => {
    // lèvre supérieure : deux lobes de part et d'autre de la fente
    r.add('head', ell(0.0055, 0.0055, 0.008, 0), [s * 0.0045, 0.257, 0.199], c.muzzle);
    r.put('head', seg([s * 0.0055, 0.267, 0.199], [s * 0.0075, 0.265, 0.205], 0.0018, 0.001, 4), 0x2a1e18);
    // œil sous une lourde paupière, longs cils
    r.add('head', ell(0.0042, 0.0038, 0.0038, 0), [s * 0.0142, 0.284, 0.162], 0x1a1210);
    r.add('head', ell(0.0055, 0.0028, 0.0058, 0), [s * 0.0136, 0.2885, 0.162], c.base, [0, 0, -s * 0.25]);
  });
  r.add('jaw', ell(0.0098, 0.0058, 0.017, 0), [0, 0.253, 0.183], c.muzzle);
  r.add('jaw', ell(0.0075, 0.0035, 0.0055, 0), [0, 0.2505, 0.198], c.knee);
  // petites oreilles rondes, toupet sur le front
  r.both((s, L) => {
    r.add(`e${L}`, ell(0.0055, 0.0075, 0.0035, 0), [s * 0.0145, 0.29, 0.142], c.base, [0, 0, s * 0.35]);
    r.add(`e${L}`, ell(0.0035, 0.005, 0.002, 0), [s * 0.0145, 0.29, 0.1445], c.hair, [0, 0, s * 0.35]);
  });
  r.add('head', ell(0.008, 0.004, 0.009, 0), [0, 0.296, 0.148], c.hair);
  // queue fine à toupet
  r.put('tail1', seg([0, 0.168, -0.09], [0, 0.13, -0.098], 0.0042, 0.003, 5), c.base);
  r.put('tail1', seg([0, 0.13, -0.098], [0, 0.104, -0.1], 0.0045, 0.0015, 5), c.hair);
  // hautes pattes : cuisse plate qui se fond dans le corps, genou calleux, canon fin, boulet, large pied à deux doigts
  r.both((s, L) => {
    for (const [u, x, z] of [['f', s * 0.024, 0.056], ['h', s * 0.026, -0.06]] as [string, number, number][]) {
      const b1 = `${u}${L}1`, b2 = `${u}${L}2`, fore = u === 'f', k = fore ? 0 : 1;
      r.loft([
        { c: [x * 0.7, 0.175, z - k * 0.004], rx: fore ? 0.012 : 0.014, ry: fore ? 0.022 : 0.03, bone: b1 },
        { c: [x, 0.132, z - k * 0.004], rx: fore ? 0.0125 : 0.0135, ry: fore ? 0.017 : 0.024, bone: b1 },
        { c: [x, 0.1, z + 0.002 - k * 0.008], rx: 0.0082, ry: 0.0092, bone: b1 },
        { c: [x, 0.078, z + 0.002 - k * 0.009], rx: 0.0072, ry: 0.008, bone: b1 },
        { c: [x, 0.07, z + 0.003 - k * 0.009], rx: 0.0088, ry: 0.0098, bone: [b1, b2] },
        { c: [x, 0.06, z + 0.003 - k * 0.008], rx: 0.0066, ry: 0.0072, bone: b2 },
        { c: [x, 0.026, z + 0.004 - k * 0.003], rx: 0.0058, ry: 0.0064, bone: b2 },
        { c: [x, 0.014, z + 0.005], rx: 0.0072, ry: 0.0075, bone: b2 },
        { c: [x, 0.009, z + 0.007], rx: 0.0062, ry: 0.0062, bone: b2 },
      ], 7, c.leg, c.base, { ...mot, range: [0.08, 0.15], seed: 46 + (fore ? 0 : 2) + s, band: (i) => (i === 3 || i === 4 ? 0.72 : 1) });
      // callosité sombre du genou, large pied en coussinet, deux ongles
      if (fore) r.add(b2, ell(0.0072, 0.006, 0.004, 0), [x, 0.07, z + 0.0105], c.knee);
      r.add(b2, ell(0.0118, 0.0052, 0.0155, 1), [x, 0.0045, z + 0.009], c.foot);
      for (const o of [-1, 1]) r.add(b2, ell(0.0035, 0.0028, 0.0032, 0), [x + o * 0.0048, 0.004, z + 0.0225], c.knee);
    }
  });

  const clips = quadClips({
    walk: { dur: 1.25, A: 0.32, L: 0.8, ph: { hL: 0, fL: 0.05, hR: 0.5, fR: 0.55 }, bob: 0.004 },
    run: { dur: 0.65, A: 0.55, L: 1.0, ph: { hL: 0, fL: 0.08, hR: 0.5, fR: 0.58 }, bob: 0.012, rock: 0.05 },
    neck: ['n1', 'n2'], graze: [0.8, 0.6], grazeHead: 0.25,
    lie: { drop: 0.1, f: [1.45, -2.7], h: [-1.25, 2.5] },
    hook: (n, u, P) => {
      // l'amble fait rouler le corps d'un côté à l'autre, la tête dodeline
      if (n === 'Walk') { R(P, 'hips', 0, 0, 0.05 * sn(u)); R(P, 'chest', 0, 0, 0.03 * sn(u)); R(P, 'n2', 0.06 * sn(u, 2, 0.3)); R(P, 'head', -0.08 * sn(u, 2, 0.3)); }
      if (n === 'Gallop') { R(P, 'hips', 0, 0, 0.08 * sn(u)); R(P, 'n1', -0.2); R(P, 'head', -0.2); }
      // mâchonne en faisant aller la mâchoire de côté
      if (n === 'Idle' || n === 'Eating') R(P, 'jaw', 0.06 * pos(sn(u, 8)), 0.18 * sn(u, 8));
      if (n === 'Sleep') { R(P, 'n1', -0.3); R(P, 'n2', 0.3); }
    },
  });
  clips.push(
    // blatère : cou tendu, tête levée, bouche ouverte
    ['Idle_2', 4, (u, P) => {
      const k = win(u, 0.15, 0.85, 0.2);
      breathe(P, u, 3);
      R(P, 'n1', -0.4 * k); R(P, 'n2', 0.5 * k);
      R(P, 'head', -0.5 * k, 0.1 * k * sn(u, 2));
      R(P, 'jaw', 0.35 * k * (0.7 + 0.3 * sn(u, 5)));
      ears(P, -0.3 * k, 0);
    }],
  );
  return { rig: r, clips };
}

// ---------- Élan ----------

const MOOSE_COATS: Coat[] = [
  { fur: 0x3e2c20, top: 0x58402c, leg: 0x9a8a78, muzzle: 0x5e4636, nose: 0x2e221c, mane: 0x241a14, inner: 0x7a6250, antler: 0xd2c09c, tip: 0xeee4cc, burr: 0x8a7a60, hoof: 0x261e1a },
  { fur: 0x2e221c, top: 0x463428, leg: 0x8a7c6c, muzzle: 0x4e3a2e, nose: 0x241a16, mane: 0x1a1410, inner: 0x6a5444, antler: 0xc8b490, tip: 0xe6dcc2, burr: 0x7e6e56, hoof: 0x201a16 },
  { fur: 0x4e3a2a, top: 0x6a503a, leg: 0xa89884, muzzle: 0x6a5242, nose: 0x3a2c22, mane: 0x2e2218, inner: 0x8a725e, antler: 0xdccaa8, tip: 0xf2ead4, burr: 0x968668, hoof: 0x2a221c },
];

/**
 * Empaumure d'un bois d'élan : plaque épaisse découpée, au bord extérieur hérissé d'andouillers, à plat, partant de
 * l'origine vers l'extérieur (côté `s`), l'avant vers +z ; relevée par sa rotation
 */
function palm(s: number) {
  const pts: [number, number][] = [[0, -0.004], [0.012, -0.014]];
  // bord extérieur, de l'arrière vers l'avant : une pointe, un creux…
  const n = 11;
  for (let i = 0; i <= n; i++) {
    const a = -1.75 + (i / n) * 2.75, rr = i % 2 ? 0.026 : i === 0 || i === n - 1 ? 0.032 : 0.037 + 0.002 * Math.sin(i * 1.7);
    pts.push([0.024 + Math.cos(a) * rr * 0.95, Math.sin(a) * rr * 0.9]);
  }
  pts.push([0.012, 0.012], [0, 0.004]);
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * s, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.0032, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.0016, 0);
}

/**
 * Élan : coque d'une pièce de la croupe basse à la haute bosse du garrot, crinière raide, cou court et tête au long
 * museau busqué qui retombe en mufle sombre (naseaux fendus), fanon poilu sous la gorge, grandes oreilles en cornet ;
 * pattes en coques, sombres en haut, claires en bas (genoux, jarrets, boulets, sabots fendus) ; bois palmés : meule,
 * merrain, andouiller de front, empaumure découpée. Marche à grandes enjambées, trotte quand il fuit, broute, secoue ses bois
 */
function moose(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const n0: V3 = [0, 0.205, 0.072], n1: V3 = [0, 0.228, 0.118];
  r.bone('hips', null, 0, 0.17, -0.05);
  r.bone('chest', 'hips', 0, 0.18, 0.03);
  r.bone('ribs', 'chest', 0, 0.18, 0.03);
  r.bone('neck', 'chest', ...n0);
  r.bone('head', 'neck', ...n1);
  r.bone('jaw', 'head', 0, 0.215, 0.16);
  r.bone('bell', 'head', 0, 0.214, 0.132);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.018, 0.256, 0.124));
  r.bone('tail1', 'hips', 0, 0.188, -0.105);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.026, 0.165, 0.06);
    r.bone(`f${L}2`, `f${L}1`, s * 0.026, 0.088, 0.062);
    r.bone(`h${L}1`, 'hips', s * 0.028, 0.168, -0.07);
    r.bone(`h${L}2`, `h${L}1`, s * 0.028, 0.088, -0.078);
  });

  const mot = { mottle: 0.06 };
  type Ring = { c: V3; rx: number; ry: number; bone: string | [string, string] };

  // corps d'une pièce : croupe basse et ronde, ventre plat, torse profond, haute bosse du garrot ; échine en arête
  const body: Ring[] = [
    { c: [0, 0.18, -0.11], rx: 0.014, ry: 0.018, bone: 'hips' },
    { c: [0, 0.18, -0.098], rx: 0.03, ry: 0.036, bone: 'hips' },
    { c: [0, 0.176, -0.075], rx: 0.039, ry: 0.043, bone: 'hips' },
    { c: [0, 0.175, -0.04], rx: 0.041, ry: 0.045, bone: 'hips' },
    { c: [0, 0.181, -0.005], rx: 0.043, ry: 0.051, bone: ['hips', 'ribs'] },
    { c: [0, 0.191, 0.027], rx: 0.045, ry: 0.061, bone: 'ribs' },
    { c: [0, 0.201, 0.052], rx: 0.04, ry: 0.065, bone: 'chest' },
    { c: [0, 0.207, 0.072], rx: 0.031, ry: 0.052, bone: 'chest' },
    { c: [0, 0.21, 0.082], rx: 0.026, ry: 0.04, bone: ['chest', 'neck'] },
  ];
  r.loft(body, 10, c.fur, c.top, { ...mot, range: [0.13, 0.26], seed: 31, phase: Math.PI / 2 });
  // cou épais et court, tête au long museau busqué qui retombe en mufle, lèvre supérieure pendante
  r.loft([
    { c: [0, 0.206, 0.07], rx: 0.026, ry: 0.036, bone: 'chest' },
    { c: [0, 0.216, 0.092], rx: 0.023, ry: 0.031, bone: 'neck' },
    { c: [0, 0.228, 0.11], rx: 0.02, ry: 0.025, bone: ['neck', 'head'] },
    { c: [0, 0.241, 0.124], rx: 0.019, ry: 0.021, bone: 'head' },
    { c: [0, 0.241, 0.138], rx: 0.0185, ry: 0.02, bone: 'head' },
    { c: [0, 0.233, 0.155], rx: 0.0155, ry: 0.0185, bone: 'head' },
    { c: [0, 0.224, 0.173], rx: 0.0148, ry: 0.0178, bone: 'head' },
    { c: [0, 0.219, 0.19], rx: 0.0168, ry: 0.0172, bone: 'head' },
    { c: [0, 0.214, 0.202], rx: 0.0145, ry: 0.0142, bone: 'head' },
    { c: [0, 0.209, 0.208], rx: 0.009, ry: 0.009, bone: 'head' },
  ], 8, c.muzzle, c.top, { ...mot, range: [0.2, 0.265], seed: 32, phase: Math.PI / 2 });
  // mufle plus sombre, naseaux fendus, yeux sous un sourcil
  r.add('head', ell(0.012, 0.009, 0.008, 0), [0, 0.214, 0.203], c.nose);
  r.both((s) => {
    r.add('head', ell(0.0022, 0.0045, 0.004, 0), [s * 0.0105, 0.219, 0.203], 0x140e0c, [0.3, 0, -s * 0.4]);
    r.add('head', ell(0.0042, 0.0042, 0.0035, 0), [s * 0.0172, 0.244, 0.142], 0x140e0c);
    r.add('head', ell(0.006, 0.0025, 0.006, 0), [s * 0.0168, 0.249, 0.141], c.top, [0, 0, -s * 0.3]);
  });
  r.add('jaw', ell(0.011, 0.006, 0.02, 0), [0, 0.207, 0.18], c.muzzle);
  // crinière sombre et raide en arête, de la nuque au garrot
  r.loft([
    { c: [0, 0.249, 0.124], rx: 0.0025, ry: 0.003, bone: 'head' },
    { c: [0, 0.252, 0.11], rx: 0.0042, ry: 0.0065, bone: ['neck', 'head'] },
    { c: [0, 0.253, 0.093], rx: 0.0048, ry: 0.009, bone: 'neck' },
    { c: [0, 0.257, 0.075], rx: 0.0052, ry: 0.01, bone: ['neck', 'chest'] },
    { c: [0, 0.264, 0.056], rx: 0.005, ry: 0.0085, bone: 'chest' },
    { c: [0, 0.262, 0.036], rx: 0.004, ry: 0.006, bone: 'chest' },
    { c: [0, 0.252, 0.018], rx: 0.002, ry: 0.003, bone: 'ribs' },
  ], 4, c.mane, c.mane, { mottle: 0.1, seed: 36, phase: 0 });
  // fanon : lobe de peau poilu qui pend sous la gorge
  r.put('bell', seg([0, 0.21, 0.134], [0, 0.188, 0.131], 0.006, 0.004, 5), c.fur);
  r.put('bell', seg([0, 0.188, 0.131], [0, 0.17, 0.128], 0.004, 0.0015, 5), c.mane);
  // grandes oreilles en cornet : dos de la robe, creux plus clair
  r.both((s, L) => {
    r.add(`e${L}`, ell(0.0075, 0.016, 0.0035, 0), [s * 0.027, 0.262, 0.121], c.fur, [0, 0, -s * 0.9]);
    r.add(`e${L}`, ell(0.0052, 0.012, 0.002, 0), [s * 0.027, 0.262, 0.1235], c.inner, [0, 0, -s * 0.9]);
  });
  // bois palmés : meule, merrain, andouiller de front, empaumure découpée d'andouillers
  r.both((s) => {
    const base: V3 = [s * 0.012, 0.257, 0.13], elbow: V3 = [s * 0.032, 0.265, 0.126];
    r.put('head', seg([s * 0.008, 0.254, 0.13], base, 0.0062, 0.0058, 6), c.burr);
    r.put('head', seg(base, elbow, 0.0048, 0.0042, 6), c.antler);
    r.put('head', seg(elbow, [s * 0.036, 0.272, 0.15], 0.0036, 0.0012, 5), c.antler, c.tip);
    r.put('head', seg([s * 0.036, 0.272, 0.15], [s * 0.034, 0.284, 0.158], 0.0013, 0.0005, 4), c.tip);
    r.add('head', palm(s), elbow, c.antler, [0.1, s * 0.12, s * 0.42], c.tip);
  });
  // courte queue
  r.put('tail1', seg([0, 0.19, -0.104], [0, 0.17, -0.114], 0.006, 0.003, 5), c.fur);
  // longues pattes : cuisse et bras sombres fondus dans le corps, genou et jarret, canon clair, boulet, sabot fendu
  r.both((s, L) => {
    for (const [u, x, z] of [['f', s * 0.026, 0.06], ['h', s * 0.028, -0.07]] as [string, number, number][]) {
      const b1 = `${u}${L}1`, b2 = `${u}${L}2`, fore = u === 'f', k = fore ? 0 : 1;
      r.loft([
        { c: [x * 0.75, 0.205, z - k * 0.004], rx: fore ? 0.014 : 0.018, ry: fore ? 0.026 : 0.032, bone: b1 },
        { c: [x, 0.158, z - k * 0.003], rx: fore ? 0.016 : 0.019, ry: fore ? 0.022 : 0.028, bone: b1 },
        { c: [x, 0.125, z + 0.001 - k * 0.008], rx: fore ? 0.0105 : 0.012, ry: fore ? 0.012 : 0.015, bone: b1 },
        { c: [x, 0.098, z + 0.002 - k * 0.01], rx: 0.0088, ry: 0.0098, bone: b1 },
        { c: [x, 0.088, z + 0.002 - k * 0.011], rx: 0.0095, ry: fore ? 0.0105 : 0.012, bone: [b1, b2] },
        { c: [x, 0.074, z + 0.002 - k * 0.009], rx: 0.0074, ry: 0.0082, bone: b2 },
        { c: [x, 0.034, z + 0.003 - k * 0.002], rx: 0.0066, ry: 0.0072, bone: b2 },
        { c: [x, 0.02, z + 0.003], rx: 0.0082, ry: 0.0082, bone: b2 },
        { c: [x, 0.012, z + 0.005], rx: 0.0068, ry: 0.0066, bone: b2 },
      ], 7, c.leg, c.fur, { ...mot, range: [0.09, 0.15], seed: 33 + (fore ? 0 : 2) + s, band: (i) => (i === 4 ? 0.9 : 1) });
      // sabot fendu en deux onglons, ergots
      for (const o of [-1, 1]) r.put(b2, seg([x + o * 0.0036, 0, z + 0.008], [x + o * 0.0032, 0.012, z + 0.004], 0.0052, 0.0034, 5), c.hoof);
      r.add(b2, ell(0.0035, 0.0025, 0.003, 0), [x, 0.016, z - 0.006], c.hoof);
    }
  });

  const clips = quadClips({
    walk: { dur: 1.2, A: 0.3, L: 0.8, ph: { hL: 0, fL: 0.25, hR: 0.5, fR: 0.75 }, bob: 0.004 },
    // trot : diagonales ensemble
    run: { dur: 0.6, A: 0.55, L: 1.1, ph: { hL: 0, fR: 0.02, hR: 0.5, fL: 0.52 }, bob: 0.012, rock: 0.04 },
    neck: ['neck'], graze: [0.95], grazeHead: 0.45,
    lie: TUCK(0.11),
    hook: (n, u, P) => {
      // le fanon ballotte en retard sur la tête
      R(P, 'bell', 0.25 * sn(u, n === 'Gallop' ? 1 : 2, -0.15), 0, 0.12 * sn(u, 1, 0.1));
      if (n === 'Walk') R(P, 'neck', -0.05);
    },
  });
  clips.push(
    // secoue la tête et ses bois, oreilles qui pivotent
    ['Idle_2', 3, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.15);
      breathe(P, u, 2);
      R(P, 'neck', 0.15 * k);
      R(P, 'head', 0.1 * k, 0.35 * k * sn(u, 3), 0.15 * k * sn(u, 3, 0.1));
      R(P, 'bell', 0, 0, 0.5 * k * sn(u, 3, -0.1));
      ears(P, 0, 0.5 * k * sn(u, 3, 0.2));
    }],
  );
  return { rig: r, clips };
}

// ---------- Loup ----------

const WOLF_COATS: Coat[] = [
  // gris (dos sombre, joues et ventre crème), gris anthracite, fauve des bois
  { fur: 0xaeaeb2, top: 0x626066, saddle: 0x403e44, belly: 0xe8e4dc, cheek: 0xf0ece4, muzzle: 0xd4d0c8, leg: 0xc8c0b2, paw: 0x3a3432, inner: 0xd8ccbc, tip: 0x242020 },
  { fur: 0x7a7a80, top: 0x3c3c42, saddle: 0x28282c, belly: 0xc4c0b8, cheek: 0xd2cec6, muzzle: 0xa8a49e, leg: 0x9a948a, paw: 0x221e1e, inner: 0xa89c90, tip: 0x161414 },
  { fur: 0xa8a090, top: 0x625a50, saddle: 0x46403a, belly: 0xe2d6c0, cheek: 0xeae0cc, muzzle: 0xcebea6, leg: 0xc0aa8c, paw: 0x3a3028, inner: 0xdccab2, tip: 0x2a221c },
];

/**
 * Chiens de garde (savoir-faire de l'expédition « Le loup des bois ») : des bergers au pelage feu et selle noire, masque noir
 * au museau ; un berger tout noir et feu ; un fauve charbonné
 */
const DOG_COATS: Coat[] = [
  { fur: 0xb8823e, top: 0x2c2420, saddle: 0x1c1816, belly: 0xd8b07a, cheek: 0xc89458, muzzle: 0x3a2c22, leg: 0xc48c4c, paw: 0x2a2018, inner: 0xcc9c70, tip: 0x1c1816 },
  { fur: 0x3a302a, top: 0x1e1a18, saddle: 0x141210, belly: 0xb07a40, cheek: 0xa86e38, muzzle: 0x2a201a, leg: 0xb07a42, paw: 0x1e1814, inner: 0xa8805a, tip: 0x141210 },
  { fur: 0xc49a5c, top: 0x7a5a36, saddle: 0x4a3626, belly: 0xe2c896, cheek: 0xd2ac72, muzzle: 0x2e241e, leg: 0xd0aa70, paw: 0x3a2c22, inner: 0xd6b48a, tip: 0x2a201a },
];

/**
 * Loup : silhouette haute et sèche — poitrail étroit et profond, ventre levretté, longues pattes fines aux pieds serrés —,
 * pelage gris à dos sombre (selle et crinière de jarres hérissées sur le garrot), joues, gorge et ventre crème ; tête
 * large au long museau étroit, truffe noire, yeux ambrés, oreilles pointues dressées ; queue touffue portée bas, à bout
 * noir. Trotte tête basse, pattes dans la même trace ; galope ventre à terre, oreilles couchées, queue à l'horizontale ;
 * s'assied pour hurler, museau au ciel ; flaire le sol ; dort roulé en boule, la queue sur le museau
 * `dog` : le chien de garde qu'on en a tiré, même charpente, sans les jarres hérissées de la crinière ; un collier de cuir
 * clouté et sa médaille, des yeux bruns, la tête portée haut et la queue qui remue en marchant
 */
function wolf(c: Coat, dog = false, pal = false): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const n0: V3 = [0, 0.148, 0.07], n1: V3 = [0, 0.166, 0.106];
  r.bone('hips', null, 0, 0.13, -0.05);
  r.bone('chest', 'hips', 0, 0.134, 0.03);
  r.bone('ribs', 'chest', 0, 0.134, 0.03);
  r.bone('neck', 'chest', ...n0);
  r.bone('head', 'neck', ...n1);
  r.bone('jaw', 'head', 0, 0.158, 0.13);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.014, 0.188, 0.112));
  r.bone('tail1', 'hips', 0, 0.142, -0.098);
  r.bone('tail2', 'tail1', 0, 0.116, -0.128);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.019, 0.112, 0.056);
    r.bone(`f${L}2`, `f${L}1`, s * 0.019, 0.064, 0.058);
    r.bone(`h${L}1`, 'hips', s * 0.021, 0.118, -0.07);
    r.bone(`h${L}2`, `h${L}1`, s * 0.021, 0.068, -0.088);
  });

  // corps : croupe, poitrail étroit et profond (qui respire), ventre levretté, gorge crème, selle sombre sur le dos
  r.add('hips', ell(0.028, 0.032, 0.05), [0, 0.134, -0.056], c.fur, [0, 0, 0], c.top);
  r.add('ribs', ell(0.031, 0.042, 0.054), [0, 0.128, 0.018], c.fur, [0, 0, 0], c.top);
  r.add('ribs', ell(0.02, 0.012, 0.05), [0, 0.096, -0.012], c.belly);
  r.add('chest', ell(0.022, 0.034, 0.026), [0, 0.118, 0.06], c.belly, [0.25, 0, 0], c.fur);
  r.add('ribs', ell(0.027, 0.009, 0.068), [0, 0.162, 0.0], c.saddle, [0.06, 0, 0], c.top);
  r.add('hips', ell(0.022, 0.008, 0.036), [0, 0.164, -0.05], c.saddle, [-0.08, 0, 0]);
  // crinière : collerette épaisse autour du cou et jarres hérissées du garrot
  r.add('neck', ell(0.03, 0.034, 0.03), [0, 0.15, 0.072], c.fur, [0.3, 0, 0], c.top);
  r.add('neck', ell(0.024, 0.026, 0.02), [0, 0.136, 0.09], c.cheek, [0.4, 0, 0]);
  for (let i = 0; i < (dog || pal ? 0 : 7); i++) {
    const z = 0.088 - i * 0.016, y = 0.178 - Math.abs(i - 2) * 0.003, b = i < 2 ? 'neck' : 'ribs';
    r.both((s) => r.put(b, seg([s * 0.008, y - 0.006, z], [s * 0.011, y + 0.008 - i * 0.0008, z - 0.012], 0.006, 0.0008, 4), c.saddle));
  }
  // jarres claires le long des flancs et sous le ventre
  if (!dog && !pal) r.both((s) => {
    for (let i = 0; i < 5; i++) {
      const z = 0.05 - i * 0.022, b = z > -0.01 ? 'ribs' : 'hips';
      r.put(b, seg([s * 0.026, 0.104, z], [s * 0.028, 0.092, z - 0.008], 0.006, 0.001, 4), c.fur);
    }
  });
  r.put('neck', seg(n0, n1, 0.02, 0.016, 7), c.fur, c.top);
  if (pal) {
    // Captain : un foulard bleu noué autour du cou, sa pointe sur le poitrail, et la médaille dorée qui dépasse
    const mid = along(n0, n1, 0.4);
    r.add('neck', new THREE.TorusGeometry(0.021, 0.005, 4, 12), mid, c.scarf, [0.95, 0, 0], c.scarfTop);
    r.add('neck', new THREE.ConeGeometry(0.017, 0.034, 3), [0, mid[1] - 0.026, mid[2] + 0.008], c.scarf, [Math.PI - 0.5, 0, 0], c.scarfTop);
    r.add('neck', ell(0.006, 0.004, 0.004, 0), [0.004, mid[1] + 0.016, mid[2] - 0.014], c.scarfTop);
    r.add('neck', new THREE.CylinderGeometry(0.005, 0.005, 0.0016, 8), [0.012, mid[1] - 0.02, mid[2] + 0.016], 0xe8c060, [1.35, 0, 0]);
    // pelage long : jabot blanc sur le poitrail, culottes fournies, franges derrière les pattes avant
    r.add('chest', ell(0.026, 0.036, 0.03), [0, 0.112, 0.066], c.belly, [0.3, 0, 0]);
    r.both((s) => {
      r.add('hips', ell(0.012, 0.022, 0.026), [s * 0.024, 0.11, -0.084], c.fur, [0.2, 0, 0], c.top);
      r.put('chest', seg([s * 0.02, 0.1, 0.045], [s * 0.021, 0.07, 0.04], 0.006, 0.002, 4), c.belly);
    });
  } else if (dog) {
    // le collier de cuir rouge sombre, ses clous de laiton et la médaille qui pend sous la gorge
    const mid = along(n0, n1, 0.45);
    r.add('neck', new THREE.TorusGeometry(0.0205, 0.0042, 4, 12), mid, 0x7a2a1e, [0.95, 0, 0]);
    for (let k = 0; k < 5; k++) { const a = -1.2 + k * 0.6; r.add('neck', ell(0.0022, 0.0022, 0.0022, 0), [Math.sin(a) * 0.022, mid[1] + Math.cos(a) * 0.012, mid[2] - Math.cos(a) * 0.016], 0xd8b048); }
    r.add('neck', new THREE.CylinderGeometry(0.0055, 0.0055, 0.0016, 8), [0, mid[1] - 0.026, mid[2] + 0.012], 0xe0c060, [1.35, 0, 0]);
  }
  // tête : crâne large, joues claires, long museau étroit, arête plus sombre, truffe noire, yeux ambrés
  r.add('head', ell(0.022, 0.02, 0.024), [0, 0.174, 0.114], c.fur, [0, 0, 0], c.top);
  r.both((s) => r.add('head', ell(0.012, 0.015, 0.016), [s * 0.016, 0.163, 0.114], c.cheek, [0, 0, s * 0.3]));
  r.put('head', seg([0, 0.166, 0.128], [0, 0.161, 0.17], 0.0125, 0.0075, 6), c.muzzle);
  r.put('head', seg([0, 0.176, 0.126], [0, 0.168, 0.166], 0.0065, 0.0035, 5), c.fur);
  r.add('head', ell(0.0062, 0.0052, 0.0055, 0), [0, 0.165, 0.173], 0x141010);
  r.both((s) => {
    r.add('head', ell(0.0042, 0.0032, 0.003, 0), [s * 0.0118, 0.18, 0.13], dog || pal ? 0x6a4020 : 0xd8a030, [0, s * 0.5, 0]);
    r.add('head', ell(0.0018, 0.0022, 0.0015, 0), [s * 0.0124, 0.18, 0.1325], 0x100c0a);
    // trait sombre au coin de l'œil
    r.put('head', seg([s * 0.011, 0.179, 0.126], [s * 0.016, 0.177, 0.118], 0.0016, 0.001, 3), c.saddle);
  });
  r.put('jaw', seg([0, 0.156, 0.13], [0, 0.155, 0.164], 0.0075, 0.0045, 5), c.belly);
  // (Captain : une liste du front à la truffe et des sourcils, à peine plus clairs que sa robe noire)
  if (pal) {
    r.put('head', seg([0, 0.192, 0.112], [0, 0.172, 0.164], 0.004, 0.0068, 5), c.belly);
    r.both((s) => r.add('head', ell(0.0032, 0.0018, 0.0022, 0), [s * 0.0105, 0.187, 0.127], c.brow));
  }
  // (le chien halète : le bout de la langue rose dépasse)
  if (dog || pal) r.add('jaw', ell(0.0045, 0.0014, 0.009, 0), [0, 0.1505, 0.163], 0xd86a7a, [0.5, 0, 0]);
  // oreilles pointues et dressées, intérieur clair ; celles de Captain, dressées à la base, cassées vers l'avant au bout
  if (pal) r.both((s, L) => {
    r.add(`e${L}`, new THREE.ConeGeometry(0.011, 0.02, 4), [s * 0.0145, 0.197, 0.108], c.fur, [-0.15, 0, -s * 0.28], c.top);
    r.add(`e${L}`, ell(0.0095, 0.004, 0.011, 0), [s * 0.0175, 0.207, 0.118], c.top, [0.7, 0, -s * 0.35]);
    r.add(`e${L}`, new THREE.ConeGeometry(0.006, 0.013, 3), [s * 0.0145, 0.196, 0.1115], c.inner, [-0.15, 0, -s * 0.28]);
  });
  else r.both((s, L) => {
    const ek = dog ? 1.25 : 1;
    r.add(`e${L}`, new THREE.ConeGeometry(0.0095 * ek, 0.026 * ek, 4), [s * 0.0145, 0.199 + (ek - 1) * 0.012, 0.11], c.fur, [-0.12, 0, -s * 0.18], c.saddle);
    r.add(`e${L}`, new THREE.ConeGeometry(0.0055 * ek, 0.017 * ek, 3), [s * 0.0145, 0.197 + (ek - 1) * 0.012, 0.1135], c.inner, [-0.12, 0, -s * 0.18]);
  });
  // queue touffue portée bas, bout noir (celle de Captain, en plumeau, au bout de la couleur de `tip`)
  r.put('tail1', seg([0, 0.142, -0.098], [0, 0.116, -0.128], 0.01, 0.014, 6), c.fur, c.top);
  r.add('tail2', ell(pal ? 0.023 : 0.019, pal ? 0.05 : 0.046, pal ? 0.024 : 0.02), [0, 0.084, -0.142], c.fur, [0.32, 0, 0], c.top);
  r.add('tail2', ell(0.011, 0.016, 0.012, 0), [0, 0.046, -0.155], c.tip, [0.32, 0, 0]);
  // longues pattes fines : épaule et cuisse fournies, canons clairs, pieds serrés aux doigts sombres
  r.both((s, L) => {
    const x = s * 0.019, hx = s * 0.021;
    r.add(`f${L}1`, ell(0.014, 0.03, 0.018), [x, 0.104, 0.054], c.fur, [0, 0, 0], c.top);
    r.put(`f${L}1`, seg([x, 0.09, 0.056], [x, 0.064, 0.058], 0.0085, 0.0065), c.fur);
    r.put(`f${L}2`, seg([x, 0.064, 0.058], [x, 0.01, 0.06], 0.006, 0.005), c.leg);
    r.add(`f${L}2`, ell(0.0075, 0.005, 0.011, 0), [x, 0.005, 0.066], c.paw);
    // (Captain : des chaussettes, de la couleur de `sock`)
    if (pal) { r.put(`f${L}2`, seg([x, 0.03, 0.059], [x, 0.008, 0.061], 0.0066, 0.0062, 5), c.sock); r.put(`h${L}2`, seg([hx, 0.03, -0.08], [hx, 0.008, -0.077], 0.0066, 0.0062, 5), c.sock); }
    r.add(`h${L}1`, ell(0.017, 0.034, 0.024), [hx, 0.11, -0.07], c.fur, [0.15, 0, 0], c.top);
    r.put(`h${L}1`, seg([hx, 0.094, -0.076], [hx, 0.068, -0.088], 0.0095, 0.0065), c.fur);
    r.put(`h${L}2`, seg([hx, 0.068, -0.088], [hx, 0.01, -0.078], 0.006, 0.005), c.leg);
    r.add(`h${L}2`, ell(0.0075, 0.005, 0.011, 0), [hx, 0.005, -0.072], c.paw);
  });

  // au trot, chaque diagonale ensemble ; au galop, les arrière puis les avant
  const clips = quadClips({
    walk: { dur: 0.7, A: 0.42, L: 0.95, ph: { hL: 0, fR: 0.02, hR: 0.5, fL: 0.52 }, bob: 0.003 },
    run: { dur: 0.46, A: 0.85, L: 1.25, ph: { hL: 0, hR: 0.07, fL: 0.42, fR: 0.5 }, bob: 0.012, rock: 0.18 },
    neck: ['neck'], graze: [0.95], grazeHead: 0.35,
    lie: { drop: 0.078, f: [-1.42, 0.22], h: [-1.05, 2.15] },
    hook: (n, u, P) => {
      if (n === 'Walk' && (dog || pal)) {
        // le chien au pied : tête haute, oreilles droites, la queue levée qui remue
        R(P, 'neck', -0.05); R(P, 'head', 0.05);
        R(P, 'tail1', 0.55); R(P, 'tail2', 0.2, 0.35 * sn(u, 2));
        ears(P, -0.05, 0);
      } else if (n === 'Walk') {
        // tête portée bas, dans l'axe du dos ; pieds dans la même trace ; la queue pend et balance à peine
        R(P, 'neck', 0.32); R(P, 'head', -0.12);
        for (const [b, s] of [['fL1', 1], ['fR1', -1], ['hL1', 1], ['hR1', -1]] as [string, number][]) R(P, b, 0, 0, s * 0.06);
        R(P, 'tail1', 0.08); R(P, 'tail2', 0.05 * sn(u, 2), 0.1 * sn(u, 1, 0.2));
        ears(P, 0.1, 0);
      } else if (n === 'Gallop') {
        // ventre à terre : cou tendu, oreilles couchées, queue à l'horizontale qui ondule
        R(P, 'neck', 0.35); R(P, 'head', -0.2);
        R(P, 'tail1', 1.55); R(P, 'tail2', 0.25 + 0.12 * sn(u, 1, 0.3));
        ears(P, 0.25, 0);
      } else if (n === 'Idle') {
        // queue au repos, un léger frémissement de la truffe
        R(P, 'tail2', 0, 0.12 * sn(u, 2) * win(u, 0.3, 0.65, 0.05));
        R(P, 'head', 0.02 * pos(sn(u, 14)) * win(u, 0.1, 0.25, 0.04));
      } else if (n === 'Sleep') {
        // roulé en boule : la queue ramenée sur le museau
        R(P, 'tail1', -0.5, 0.9); R(P, 'tail2', -0.4, 0.7);
        R(P, 'neck', 0.1, 0.4); R(P, 'head', 0.2, 0.3);
      } else if (n === 'Eating') {
        // tête dans la prise, il tire et arrache
        M(P, 'hips', 0, -0.004 * pos(sn(u, 2)), -0.003 * pos(sn(u, 2)));
        R(P, 'tail1', 0.15);
      }
    },
  });
  clips.push(
    // s'assied sur son arrière-train, lève le museau au ciel et hurle (la gorge vibre), puis se relève
    ['Idle_2', 6, (u, P) => {
      const k = win(u, 0.06, 0.92, 0.12), h = win(u, 0.22, 0.82, 0.08);
      breathe(P, u, 3, 1 + h);
      R(P, 'hips', -0.45 * k);
      M(P, 'hips', 0, -0.06 * k, -0.012 * k);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, 0.5 * k); R(P, `h${L}1`, -0.85 * k); R(P, `h${L}2`, 1.5 * k); }
      R(P, 'chest', -0.06 * k);
      R(P, 'neck', -0.15 * k - 0.22 * h);
      R(P, 'head', -0.05 * k - 0.2 * h + 0.03 * h * sn(u, 9), 0.04 * h * sn(u, 2));
      R(P, 'jaw', 0.26 * h + 0.05 * h * sn(u, 11));
      ears(P, 0.35 * h, -0.1 * h);
      R(P, 'tail1', 0.6 * k); R(P, 'tail2', 0.3 * k);
    }],
    // flaire le sol en avançant la truffe, les oreilles pointées vers l'avant
    ['Idle_3', 4, (u, P) => {
      const k = win(u, 0.05, 0.95, 0.15);
      breathe(P, u, 4);
      R(P, 'neck', 0.85 * k, 0.15 * k * sn(u));
      R(P, 'head', 0.3 * k + 0.05 * k * pos(sn(u, 10)), 0.25 * k * sn(u, 1, 0.2));
      R(P, 'chest', 0.06 * k);
      R(P, 'fR1', -0.2 * win(u, 0.4, 0.6, 0.06)); R(P, 'fR2', 0.5 * win(u, 0.42, 0.56, 0.05));
      ears(P, -0.2 * k, 0);
      R(P, 'tail1', 0.2 * k); R(P, 'tail2', 0, 0.2 * k * sn(u, 3));
    }],
    // mord : il se tasse sur ses pattes arrière, bondit gueule ouverte, claque des mâchoires et recule (oreilles couchées)
    ['Attack', 0.8, (u, P) => {
      const crouch = win(u, 0, 0.35, 0.12), lunge = win(u, 0.3, 0.62, 0.08), snap = blip(u, 0.5, 0.08);
      M(P, 'hips', 0, -0.014 * crouch, -0.012 * crouch + 0.02 * lunge);
      R(P, 'hips', 0.12 * crouch - 0.1 * lunge);
      for (const L of ['L', 'R']) { R(P, `h${L}1`, -0.35 * crouch + 0.3 * lunge); R(P, `h${L}2`, 0.6 * crouch); R(P, `f${L}1`, 0.3 * crouch - 0.55 * lunge); R(P, `f${L}2`, 0.4 * crouch); }
      R(P, 'neck', 0.25 * crouch - 0.05 * lunge); R(P, 'head', -0.15 * lunge);
      R(P, 'jaw', 0.5 * lunge * (1 - snap));
      ears(P, 0.45, 0);
      R(P, 'tail1', 0.6, 0.15 * sn(u, 2)); R(P, 'tail2', 0.2);
      breathe(P, u, 2, 1.5);
    }],
    // touché : il se cabre de côté, la tête rejetée, et rentre la queue
    ['Hit', 0.5, (u, P) => {
      const k = Math.sin(Math.PI * u);
      R(P, 'hips', -0.12 * k, 0, 0.1 * k); R(P, 'chest', -0.15 * k, 0.15 * k);
      R(P, 'neck', -0.3 * k, 0.25 * k); R(P, 'head', -0.15 * k);
      R(P, 'jaw', 0.25 * k);
      ears(P, 0.6 * k, 0);
      R(P, 'fL1', -0.4 * k); R(P, 'fR1', -0.25 * k);
      R(P, 'tail1', -0.4 * k); R(P, 'tail2', -0.3 * k);
    }],
  );
  return { rig: r, clips };
}

/**
 * Captain : un berger au long poil noir, aux reflets à peine plus clairs sur les joues et le ventre (demande de l'auteur,
 * 6 déc. 2026), foulard bleu. Il tient du chien de garde (même charpente) et joue : assis à attendre la balle, la queue qui balaie
 * le sol ; l'invitation au jeu, avant baissé et croupe en l'air ; les bonds autour de Damaris ; couché, tête levée ; et le
 * geste de ramasser ce qu'il rapporte
 */
const CAPTAIN_COATS: Coat[] = [
  { fur: 0x1e1b1a, top: 0x141212, saddle: 0x0f0d0d, belly: 0x2c2726, cheek: 0x2a2523, muzzle: 0x302a28, leg: 0x1c1918, paw: 0x221e1d, inner: 0x4a3434,
    tip: 0x262221, sock: 0x221e1d, brow: 0x2e2826, scarf: 0x3a6ab0, scarfTop: 0x5a8ad0 },
];

function captain(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const { rig, clips } = wolf(c, false, true);
  const sit = (P: Pose, k: number) => {
    R(P, 'hips', -0.45 * k);
    M(P, 'hips', 0, -0.06 * k, -0.012 * k);
    for (const L of ['L', 'R']) { R(P, `f${L}1`, 0.5 * k); R(P, `h${L}1`, -0.85 * k); R(P, `h${L}2`, 1.5 * k); }
    R(P, 'chest', -0.06 * k);
  };
  clips.push(
    // assis, il attend qu'on lance : la tête penchée d'un côté puis de l'autre, il halète, la queue balaie le sol
    ['Sit', 3, (u, P) => {
      breathe(P, u, 6, 1.4);
      sit(P, 1);
      R(P, 'neck', -0.2, 0.1 * sn(u, 1, 0.1));
      R(P, 'head', -0.05, 0, 0.28 * sn(u) * win(u, 0.1, 0.9, 0.12));
      R(P, 'jaw', 0.16 + 0.06 * sn(u, 12));
      ears(P, -0.1, 0.25 * blip(u, 0.3, 0.06));
      R(P, 'tail1', 1.2, 0.5 * sn(u, 6)); R(P, 'tail2', 0.1, 0.4 * sn(u, 6, 0.15));
    }],
    // l'invitation au jeu : pattes avant allongées au sol, croupe en l'air, la queue haute qui fouette, petits rebonds
    ['Bow', 1.2, (u, P) => {
      breathe(P, u, 4, 1.2);
      const b = pos(sn(u, 2)) * 0.5;
      R(P, 'hips', 0.42 + 0.04 * b);
      M(P, 'hips', 0, -0.012 + 0.006 * b, 0.01);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -1.55); R(P, `f${L}2`, 0.25); R(P, `h${L}1`, -0.42); R(P, `h${L}2`, 0.15); }
      R(P, 'neck', -0.55); R(P, 'head', -0.2, 0, 0.12 * sn(u));
      R(P, 'jaw', 0.2 + 0.08 * sn(u, 6));
      ears(P, -0.15, 0);
      R(P, 'tail1', 1.4, 0.6 * sn(u, 4)); R(P, 'tail2', 0.2, 0.5 * sn(u, 4, 0.15));
    }],
    // il bondit autour d'elle : dressé sur l'arrière, les pattes avant repliées, il retombe et repart
    ['Hop', 0.6, (u, P) => {
      const up = pos(sn(u)), land = pos(-sn(u));
      M(P, 'hips', 0, 0.07 * up - 0.01 * land, 0);
      R(P, 'hips', -0.55 * up);
      for (const L of ['L', 'R']) {
        R(P, `f${L}1`, 0.7 * up - 0.3 * land); R(P, `f${L}2`, 1.1 * up);
        R(P, `h${L}1`, 0.25 * up - 0.45 * land); R(P, `h${L}2`, 0.6 * land);
      }
      R(P, 'neck', -0.3 * up); R(P, 'head', 0.1 * up);
      R(P, 'jaw', 0.25 * up);
      ears(P, 0.3 * up, 0);
      R(P, 'tail1', 1.2, 0.6 * sn(u, 2)); R(P, 'tail2', 0.2, 0.4 * sn(u, 2, 0.2));
    }],
    // couché, tête levée : il veille, et la queue tape le sol de temps en temps
    ['Rest', 6, (u, P) => {
      breathe(P, u, 3, 1.2);
      M(P, 'hips', 0, -0.078, 0);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -1.42); R(P, `f${L}2`, 0.22); R(P, `h${L}1`, -1.05); R(P, `h${L}2`, 2.15); }
      const look = Math.sin(TAU * u) * win(u, 0.05, 0.95, 0.15);
      R(P, 'neck', -0.1, 0.3 * look); R(P, 'head', 0.1, 0.3 * look);
      R(P, 'jaw', 0.1 * pos(sn(u, 10)) * win(u, 0.5, 0.9, 0.05));
      ears(P, 0.1, 0.3 * blip(u, 0.4));
      R(P, 'tail1', 0.1, 0.5 * sn(u, 4) * win(u, 0.2, 0.45, 0.04));
    }],
    // il ramasse : la truffe au sol, la gueule s'ouvre et se referme sur la balle (ou le bâton)
    ['Grab', 0.7, (u, P) => {
      const k = win(u, 0, 1, 0.25);
      R(P, 'neck', 0.95 * k); R(P, 'head', 0.35 * k);
      R(P, 'chest', 0.08 * k);
      R(P, 'jaw', 0.45 * win(u, 0.1, 0.55, 0.1));
      for (const L of ['L', 'R']) R(P, `f${L}1`, -0.15 * k);
      ears(P, -0.2 * k, 0);
      R(P, 'tail1', 0.8, 0.5 * sn(u, 3));
    }],
  );
  return { rig, clips };
}

// ---------- Reptiles ----------

/** Les deux diagonales d'un reptile : patte avant d'un côté avec la patte arrière de l'autre (os, phase, côté) */
const DIAG: [string, number, number][] = [['fL', 0, 1], ['hR', 0, -1], ['fR', 0.5, -1], ['hL', 0.5, 1]];

/**
 * Pas d'un reptile aux pattes écartées : chaque patte balaie d'avant en arrière autour de l'épaule (A) et se lève en
 * avançant (L) ; le corps ondule (U), la queue suit l'onde avec retard, la tête la compense
 */
function crawl(P: Pose, u: number, A: number, L: number, U: number) {
  for (const [b, ph, s] of DIAG) {
    const w = TAU * (u - ph), lift = L * pos(Math.cos(w));
    R(P, b + '1', 0, -s * A * Math.sin(w), s * lift);
    R(P, b + '2', 0, 0, -s * lift * 0.6);
  }
  R(P, 'hips', 0, U * sn(u));
  R(P, 'chest', 0, -U * 1.6 * sn(u));
  R(P, 'head', 0, U * 0.9 * sn(u));
  R(P, 'tail1', 0, U * 1.4 * sn(u, 1, -0.12));
  R(P, 'tail2', 0, U * 1.5 * sn(u, 1, -0.24));
  R(P, 'tail3', 0, U * 1.6 * sn(u, 1, -0.36));
}

interface Reptile {
  walk: [dur: number, A: number, L: number, U: number];
  run: [dur: number, A: number, L: number, U: number];
  /** repos, gestes et repas propres à l'espèce */
  idle: PoseFn;
  more: ClipDef[];
}

function reptileClips(o: Reptile): ClipDef[] {
  const [wd, wa, wl, wu] = o.walk, [rd, ra, rl, ru] = o.run;
  return [
    ['Walk', wd, (u, P) => { crawl(P, u, wa, wl, wu); M(P, 'hips', 0, 0.0015 * pos(sn(u, 2)), 0); breathe(P, u, 2, 0.5); }],
    ['Gallop', rd, (u, P) => { crawl(P, u, ra, rl, ru); R(P, 'head', -0.12); M(P, 'hips', 0, 0.002 * pos(sn(u, 2)), 0); }],
    ['Idle', 6, o.idle],
    // dort à plat ventre, pattes rabattues le long du corps, queue recourbée
    ['Sleep', 8, (u, P) => {
      breathe(P, u, 2, 1.2);
      for (const [b, , s] of DIAG) { R(P, b + '1', 0, s * (b[0] === 'f' ? 0.9 : 0.5), -s * 0.25); R(P, b + '2', 0, 0, s * 0.3); }
      M(P, 'hips', 0, -0.003, 0);
      R(P, 'head', 0.05, -0.2);
      R(P, 'jaw', 0.05);
      R(P, 'tail1', 0, 0.3); R(P, 'tail2', 0, 0.35); R(P, 'tail3', 0, 0.4);
    }],
    ...o.more,
  ];
}

const CROC_COATS: Coat[] = [
  { back: 0x4a5a32, top: 0x36442a, belly: 0xc8c08a, eye: 0xd8c040, mouth: 0xc87870, teeth: 0xf0ecd8, claw: 0x22221a },
  { back: 0x5a6438, top: 0x404a2a, belly: 0xd0c494, eye: 0xd0b438, mouth: 0xc07068, teeth: 0xece6d0, claw: 0x22221a },
  { back: 0x3e4a30, top: 0x2c3624, belly: 0xbcb684, eye: 0xc8b840, mouth: 0xb86e68, teeth: 0xf0ecd8, claw: 0x1e1e18 },
];

/** Aplatit une pièce autour de la hauteur cy (museau, queue) */
const flat = (g: THREE.BufferGeometry, cy: number, sx: number, sy: number) => g.translate(0, -cy, 0).scale(sx, sy, 1).translate(0, cy, 0);

/**
 * Crocodile : long corps bas à écailles, deux rangées de plaques dorsales qui se rejoignent en crête sur la queue, ventre
 * clair, museau plat aux dents qui dépassent, yeux et narines saillants, pattes écartées aux doigts griffus ; marche
 * haute en ondulant, court, prend le soleil la gueule ouverte, siffle gueule béante, secoue sa prise
 */
function croc(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.03, -0.04);
  r.bone('chest', 'hips', 0, 0.032, 0.04);
  r.bone('ribs', 'chest', 0, 0.032, 0.04);
  r.bone('head', 'chest', 0, 0.036, 0.11);
  r.bone('jaw', 'head', 0, 0.028, 0.125);
  r.bone('tail1', 'hips', 0, 0.03, -0.1);
  r.bone('tail2', 'tail1', 0, 0.026, -0.17);
  r.bone('tail3', 'tail2', 0, 0.021, -0.232);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.03, 0.03, 0.075);
    r.bone(`f${L}2`, `f${L}1`, s * 0.058, 0.022, 0.076);
    r.bone(`h${L}1`, 'hips', s * 0.032, 0.03, -0.06);
    r.bone(`h${L}2`, `h${L}1`, s * 0.064, 0.022, -0.062);
  });

  // corps : dessus sombre, ventre clair
  r.add('hips', ell(0.036, 0.021, 0.062), [0, 0.032, -0.045], c.belly, [0, 0, 0], c.back);
  r.add('ribs', ell(0.038, 0.022, 0.064), [0, 0.033, 0.045], c.belly, [0, 0, 0], c.back);
  // plaques dorsales : deux rangées sur le dos, rangées plus petites sur les flancs
  for (let z = -0.1; z <= 0.1; z += 0.02) {
    const b = z > 0 ? 'ribs' : 'hips', top = 0.054 - Math.abs(z) * 0.04;
    r.both((s) => {
      r.put(b, seg([s * 0.011, top - 0.004, z], [s * 0.011, top + 0.005, z], 0.0045, 0.0008, 4), c.top);
      r.put(b, seg([s * 0.025, top - 0.008, z + 0.01], [s * 0.026, top - 0.002, z + 0.01], 0.0035, 0.0006, 4), c.top);
    });
  }
  // tête : crâne, yeux saillants à iris jaune, museau plat, narines, dents, mâchoire, intérieur de la gueule
  r.add('head', ell(0.028, 0.017, 0.03), [0, 0.036, 0.108], c.belly, [0, 0, 0], c.back);
  r.add('head', bx(0.036, 0.018, 0.036), [0, 0.042, 0.132], c.back);
  r.both((s) => {
    r.add('head', ell(0.008, 0.007, 0.009, 0), [s * 0.013, 0.053, 0.135], c.back);
    r.add('head', ell(0.0045, 0.0045, 0.0045, 0), [s * 0.016, 0.055, 0.139], c.eye);
    r.add('head', bx(0.0015, 0.005, 0.002), [s * 0.0198, 0.055, 0.14], 0x101010);
  });
  r.put('head', flat(seg([0, 0.04, 0.145], [0, 0.04, 0.245], 0.017, 0.011, 6), 0.04, 1.35, 0.55), c.back, c.top);
  r.add('head', ell(0.007, 0.004, 0.006, 0), [0, 0.047, 0.243], c.top);
  for (let z = 0.156; z < 0.245; z += 0.0135) {
    const x = 0.022 - (z - 0.145) * 0.08;
    r.both((s) => r.put('head', seg([s * x, 0.037, z], [s * x, 0.029, z], 0.0018, 0.0003, 3), c.teeth));
  }
  r.put('jaw', flat(seg([0, 0.027, 0.125], [0, 0.026, 0.24], 0.017, 0.01, 6), 0.027, 1.3, 0.45), c.belly, c.back);
  r.add('jaw', bx(0.022, 0.002, 0.1), [0, 0.031, 0.185], c.mouth);
  for (let z = 0.163; z < 0.24; z += 0.0135) {
    const x = 0.019 - (z - 0.145) * 0.075;
    r.both((s) => r.put('jaw', seg([s * x, 0.028, z], [s * x, 0.036, z], 0.0016, 0.0003, 3), c.teeth));
  }
  // queue : épaisse, aplatie sur les côtés, crête qui passe de deux rangées à une seule
  r.add('tail1', ell(0.027, 0.019, 0.05), [0, 0.03, -0.135], c.belly, [0, 0, 0], c.back);
  r.add('tail2', ell(0.017, 0.015, 0.045), [0, 0.025, -0.2], c.belly, [0, 0, 0], c.back);
  r.put('tail3', flat(seg([0, 0.022, -0.232], [0, 0.017, -0.315], 0.012, 0.002, 5), 0.02, 0.65, 1), c.back, c.top);
  for (let z = -0.11; z > -0.3; z -= 0.016) {
    const b = z > -0.165 ? 'tail1' : z > -0.232 ? 'tail2' : 'tail3', h = 0.048 + (z + 0.11) * 0.16;
    if (z > -0.165) r.both((s) => r.put(b, seg([s * 0.008, h - 0.004, z], [s * 0.008, h + 0.006, z], 0.004, 0.0006, 4), c.top));
    else r.put(b, flat(seg([0, h - 0.006, z], [0, h + 0.007 + (z + 0.3) * 0.02, z], 0.006, 0.0008, 4), h, 0.4, 1), c.top);
  }
  // pattes écartées, doigts griffus
  r.both((s, L) => {
    for (const [b1, b2, z, k] of [[`f${L}1`, `f${L}2`, 0.075, 1], [`h${L}1`, `h${L}2`, -0.061, 1.25]] as [string, string, number, number][]) {
      const sh: V3 = [s * (b1[0] === 'f' ? 0.03 : 0.032), 0.03, z], el: V3 = [s * (b1[0] === 'f' ? 0.058 : 0.064), 0.022, z], ft: V3 = [el[0] + s * 0.004, 0.004, z + 0.004];
      r.put(b1, seg(sh, el, 0.009 * k, 0.007 * k), c.back, c.top);
      r.put(b2, seg(el, ft, 0.007 * k, 0.006 * k), c.back);
      r.add(b2, ell(0.009 * k, 0.003, 0.011 * k, 0), [ft[0] + s * 0.002, 0.003, ft[2] + 0.006], c.back);
      for (let i = 0; i < 4; i++) {
        const a = -0.5 + i * 0.45, tip: V3 = [ft[0] + s * (0.002 + Math.sin(a) * 0.014 * k), 0.002, ft[2] + 0.008 + Math.cos(a) * 0.014 * k];
        r.put(b2, seg([ft[0] + s * 0.002, 0.003, ft[2] + 0.008], tip, 0.0022, 0.0015, 4), c.back);
        r.put(b2, seg(tip, [tip[0] + s * Math.sin(a) * 0.004, 0.001, tip[2] + Math.cos(a) * 0.004], 0.0014, 0.0002, 3), c.claw);
      }
    }
  });

  const clips = reptileClips({
    walk: [1.6, 0.45, 0.5, 0.1],
    run: [0.7, 0.7, 0.7, 0.18],
    // prend le soleil, la gueule grande ouverte ; la queue balaie lentement
    idle: (u, P) => {
      breathe(P, u, 2);
      const k = win(u, 0.15, 0.85, 0.12);
      R(P, 'jaw', 0.55 * k);
      R(P, 'head', -0.08 * k);
      R(P, 'tail1', 0, 0.08 * sn(u)); R(P, 'tail2', 0, 0.1 * sn(u, 1, -0.1)); R(P, 'tail3', 0, 0.14 * sn(u, 1, -0.2));
    },
    more: [
      // secoue sa prise de droite à gauche en refermant la gueule
      ['Eating', 2.5, (u, P) => {
        breathe(P, u, 2);
        R(P, 'head', -0.12, 0.35 * sn(u, 2));
        R(P, 'chest', 0, 0.15 * sn(u, 2, -0.05));
        R(P, 'jaw', 0.45 * pos(sn(u, 3)));
        R(P, 'tail1', 0, 0.25 * sn(u, 2, -0.2)); R(P, 'tail2', 0, 0.3 * sn(u, 2, -0.3)); R(P, 'tail3', 0, 0.35 * sn(u, 2, -0.4));
      }],
      // siffle : se gonfle, gueule béante, tête dressée
      ['Idle_2', 3, (u, P) => {
        const k = win(u, 0.1, 0.85, 0.15);
        S(P, 'ribs', 1 + 0.1 * k, 1 + 0.14 * k, 1);
        R(P, 'head', -0.25 * k, 0.1 * k * sn(u, 2));
        R(P, 'jaw', 0.95 * k);
        M(P, 'hips', 0, 0.006 * k, 0);
        for (const [b, , s] of DIAG) R(P, b + '1', 0, 0, -s * 0.25 * k);
        R(P, 'tail2', 0, 0.3 * k * sn(u, 1)); R(P, 'tail3', 0, 0.4 * k * sn(u, 1, -0.1));
      }],
    ],
  });
  return { rig: r, clips };
}

const LIZARD_COATS: Coat[] = [
  // vert à taches sombres, sable à bandes brunes, gris-bleu, ocre
  { base: 0x7a9a48, top: 0x5e7e34, belly: 0xd8dca0, mark: 0x3e5a24, eye: 0xd8a030 },
  { base: 0xc8a868, top: 0xb09050, belly: 0xece0b8, mark: 0x7a5a34, eye: 0xc89030 },
  { base: 0x8a9488, top: 0x6e786c, belly: 0xdcdcc8, mark: 0x4a5048, eye: 0xc8a040 },
  { base: 0xb08a58, top: 0x94703e, belly: 0xe4d4b0, mark: 0x5e4428, eye: 0xd09a30 },
];

/**
 * Lézard : corps fin, longue queue effilée en trois segments, tête triangulaire, dos marqué de taches en bandes, ventre
 * clair, doigts écartés ; trottine en ondulant, détale, fait des « pompes » au soleil, darde sa langue fourchue
 */
function lizard(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const t0: V3 = [0, 0.009, -0.03], t1: V3 = [0, 0.007, -0.056], t2: V3 = [0, 0.005, -0.082], t3: V3 = [0, 0.003, -0.122];
  r.bone('hips', null, 0, 0.009, -0.012);
  r.bone('chest', 'hips', 0, 0.01, 0.012);
  r.bone('ribs', 'chest', 0, 0.01, 0.012);
  r.bone('head', 'chest', 0, 0.011, 0.03);
  r.bone('jaw', 'head', 0, 0.008, 0.036);
  r.bone('tongue', 'head', 0, 0.0085, 0.04);
  r.bone('tail1', 'hips', ...t0);
  r.bone('tail2', 'tail1', ...t1);
  r.bone('tail3', 'tail2', ...t2);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.008, 0.009, 0.02);
    r.bone(`f${L}2`, `f${L}1`, s * 0.018, 0.007, 0.021);
    r.bone(`h${L}1`, 'hips', s * 0.008, 0.009, -0.019);
    r.bone(`h${L}2`, `h${L}1`, s * 0.019, 0.007, -0.02);
  });

  const hipC: V3 = [0, 0.009, -0.014], hipR: V3 = [0.009, 0.006, 0.02], ribC: V3 = [0, 0.01, 0.01], ribR: V3 = [0.01, 0.0065, 0.02];
  r.add('hips', ell(...hipR), hipC, c.belly, [0, 0, 0], c.base);
  r.add('ribs', ell(...ribR), ribC, c.belly, [0, 0, 0], c.base);
  // taches du dos en bandes
  for (const [b, C, Rr] of [['hips', hipC, hipR], ['ribs', ribC, ribR]] as [string, V3, V3][])
    for (const lat of [0.9, 0.55])
      for (const lon of [-0.5, 0.5, 2.6, -2.6, Math.PI]) {
        const o = onEll(C, Rr, lat, lon, 0.0004);
        r.add(b, ell(0.003, 0.0006, 0.0028, 0), o.at, c.mark, o.rot);
      }
  // tête triangulaire, yeux dorés, mâchoire et langue fourchue (rentrée)
  r.add('head', ell(0.0075, 0.0055, 0.012), [0, 0.0115, 0.038], c.belly, [0, 0, 0], c.base);
  r.add('head', ell(0.0055, 0.004, 0.008), [0, 0.0105, 0.048], c.base, [0, 0, 0], c.top);
  r.both((s) => {
    r.add('head', ell(0.0022, 0.0022, 0.0022, 0), [s * 0.0058, 0.0135, 0.042], c.eye);
    r.add('head', ell(0.0012, 0.0016, 0.001, 0), [s * 0.0075, 0.0136, 0.0425], 0x101010);
  });
  r.add('jaw', ell(0.0055, 0.0022, 0.01, 0), [0, 0.0075, 0.045], c.belly);
  r.add('tongue', bx(0.0014, 0.0007, 0.012), [0, 0.0085, 0.046], 0xd04858);
  r.both((s) => r.add('tongue', bx(0.0008, 0.0006, 0.004), [s * 0.0012, 0.0085, 0.053], 0xd04858, [0, s * 0.4, 0]));
  // longue queue effilée, annelée de taches
  r.put('tail1', seg(t0, t1, 0.0062, 0.0045, 5), c.belly, c.base);
  r.put('tail2', seg(t1, t2, 0.0045, 0.003, 5), c.belly, c.base);
  r.put('tail3', seg(t2, t3, 0.003, 0.0005, 5), c.base, c.top);
  for (const [b, p, q, r1, r2] of [['tail1', t0, t1, 0.0062, 0.0045], ['tail2', t1, t2, 0.0045, 0.003], ['tail3', t2, t3, 0.003, 0.0006]] as [string, V3, V3, number, number][])
    for (const t of [0.3, 0.75]) {
      const o = onSeg(p, q, r1, r2, t, Math.PI / 2, 0.0003);
      r.add(b, ell(0.0035 * (r1 / 0.006 + 0.3), 0.0006, 0.0024, 0), o.at, c.mark, o.rot);
    }
  // pattes écartées à cinq doigts
  r.both((s, L) => {
    for (const [b1, b2, z] of [[`f${L}1`, `f${L}2`, 0.02], [`h${L}1`, `h${L}2`, -0.019]] as [string, string, number][]) {
      const sh: V3 = [s * 0.008, 0.009, z], el: V3 = [s * 0.018, 0.007, z + 0.001], ft: V3 = [s * 0.02, 0.0012, z + 0.003];
      r.put(b1, seg(sh, el, 0.0026, 0.002, 5), c.base);
      r.put(b2, seg(el, ft, 0.002, 0.0016, 5), c.base);
      for (let i = 0; i < 5; i++) {
        const a = -0.6 + i * 0.4;
        r.put(b2, seg(ft, [ft[0] + s * Math.sin(a) * 0.006, 0.0006, ft[2] + Math.cos(a) * 0.006], 0.0008, 0.0004, 3), c.base);
      }
    }
  });

  /** coup de langue */
  const flick = (P: Pose, k: number) => { M(P, 'tongue', 0, 0, 0.011 * k); R(P, 'jaw', 0.15 * k); };
  const clips = reptileClips({
    walk: [0.5, 0.55, 0.6, 0.22],
    run: [0.28, 0.8, 0.8, 0.32],
    // pompes au soleil, coups de langue, tête qui pivote par saccades
    idle: (u, P) => {
      breathe(P, u, 6, 1.5);
      const push = pos(sn(u, 12)) * win(u, 0.08, 0.34, 0.02);
      R(P, 'chest', -0.35 * push);
      M(P, 'chest', 0, 0.003 * push, 0);
      R(P, 'fL1', 0, 0, -0.5 * push); R(P, 'fR1', 0, 0, 0.5 * push);
      flick(P, Math.max(blip(u, 0.5, 0.025), blip(u, 0.56, 0.025), blip(u, 0.9, 0.025)));
      R(P, 'head', 0, 0.4 * win(u, 0.62, 0.8, 0.015) - 0.35 * win(u, 0.8, 0.95, 0.015));
      R(P, 'tail3', 0, 0.25 * sn(u, 1));
    },
    more: [
      // se plaque au sol pour chauffer, la queue qui ondule lentement
      ['Idle_2', 5, (u, P) => {
        const k = win(u, 0.1, 0.9, 0.15);
        breathe(P, u, 6, 1.5);
        M(P, 'hips', 0, -0.002 * k, 0);
        for (const [b, , s] of DIAG) R(P, b + '1', 0, 0, s * 0.35 * k);
        R(P, 'tail1', 0, 0.15 * k * sn(u)); R(P, 'tail2', 0, 0.25 * k * sn(u, 1, -0.1)); R(P, 'tail3', 0, 0.35 * k * sn(u, 1, -0.2));
        flick(P, blip(u, 0.7, 0.025));
      }],
    ],
  });
  return { rig: r, clips };
}

// ---------- Tortue ----------

const TURTLE_COATS: Coat[] = [
  { shell: 0x4e5e32, scute: 0x6e7440, ring: 0x3a4426, rim: 0x5a6038, skin: 0x7a7e50, top: 0x5e6640, plastron: 0xd8c890, streak: 0xd8c860, beak: 0x3a3a2a },
  { shell: 0x6a5434, scute: 0x8a7444, ring: 0x4a3a26, rim: 0x705a38, skin: 0x8a8460, top: 0x6a6648, plastron: 0xe0cc98, streak: 0xe0b848, beak: 0x3a3428 },
  { shell: 0x3e5240, scute: 0x5a6e50, ring: 0x2e3c30, rim: 0x485a42, skin: 0x6e7a5a, top: 0x52604a, plastron: 0xd0c49a, streak: 0xe8d070, beak: 0x30342a },
];

/**
 * Tortue : carapace bombée à écailles hexagonales (vertébrales, costales, marginales) cernées de sombre, plastron clair,
 * tête au bec corné rayée de jaune, pattes trapues griffues ; avance d'un pas lent qui fait tanguer la carapace, sort la
 * tête pour regarder, la rentre au moindre doute, se replie pour dormir
 */
function turtle(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('shell', null, 0, 0.012, 0);
  r.bone('neck', 'shell', 0, 0.013, 0.028);
  r.bone('head', 'neck', 0, 0.016, 0.048);
  r.bone('jaw', 'head', 0, 0.0145, 0.056);
  r.bone('tail1', 'shell', 0, 0.011, -0.036);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'shell', s * 0.021, 0.011, 0.022);
    r.bone(`f${L}2`, `f${L}1`, s * 0.032, 0.007, 0.027);
    r.bone(`h${L}1`, 'shell', s * 0.021, 0.011, -0.022);
    r.bone(`h${L}2`, `h${L}1`, s * 0.031, 0.007, -0.027);
  });

  // carapace : dôme, rebord, plastron
  const C: V3 = [0, 0.012, 0], Rr: V3 = [0.032, 0.022, 0.04];
  r.add('shell', new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2).scale(...Rr), C, c.rim, [0, 0, 0], c.shell);
  r.add('shell', ell(0.029, 0.005, 0.036, 1), [0, 0.011, 0], c.plastron);
  // écailles : plaque claire cernée d'un liseré sombre, centre plus foncé
  const plate = (lat: number, lon: number, k: number) => {
    const o = onEll(C, Rr, lat, lon, 0.0004), o2 = onEll(C, Rr, lat, lon, 0.0016);
    r.add('shell', new THREE.CylinderGeometry(0.0092 * k, 0.0098 * k, 0.0012, 6), o.at, c.ring, o.rot);
    r.add('shell', new THREE.CylinderGeometry(0.0078 * k, 0.0084 * k, 0.0016, 6), o2.at, c.scute, o2.rot);
    r.add('shell', new THREE.CylinderGeometry(0.0036 * k, 0.004 * k, 0.0012, 6), onEll(C, Rr, lat, lon, 0.0026).at, c.shell, o2.rot);
  };
  for (const [lat, lon] of [[1.5, 0], [1.02, 0], [1.02, Math.PI], [0.62, 0], [0.62, Math.PI]]) plate(lat, lon, 1);
  for (const lon of [0.85, 1.6, 2.35]) for (const s of [-1, 1]) plate(0.68, s * lon, 1);
  for (let i = 0; i < 18; i++) {
    const o = onEll(C, Rr, 0.1, (i / 18) * TAU, 0.0006);
    r.add('shell', bx(0.0105, 0.0055, 0.0018), o.at, i % 2 ? c.rim : c.ring, o.rot);
  }
  // cou, tête rayée de jaune, bec, yeux
  r.put('neck', seg([0, 0.012, 0.026], [0, 0.016, 0.049], 0.0058, 0.0052, 6), c.skin, c.top);
  r.both((s) => r.put('neck', seg([s * 0.0055, 0.015, 0.032], [s * 0.0052, 0.0172, 0.047], 0.0009, 0.0008, 3), c.streak));
  r.add('head', ell(0.0075, 0.0068, 0.01), [0, 0.0185, 0.054], c.skin, [0, 0, 0], c.top);
  r.both((s) => {
    r.add('head', ell(0.0018, 0.0018, 0.0016, 0), [s * 0.0058, 0.0205, 0.058], 0x101010);
    r.put('head', seg([s * 0.006, 0.017, 0.048], [s * 0.005, 0.0175, 0.058], 0.0008, 0.0006, 3), c.streak);
  });
  r.add('head', ell(0.0048, 0.0032, 0.004, 0), [0, 0.0175, 0.0625], c.beak);
  r.add('jaw', ell(0.0042, 0.0018, 0.0036, 0), [0, 0.014, 0.06], c.beak);
  r.put('tail1', seg([0, 0.011, -0.036], [0, 0.007, -0.049], 0.003, 0.0005, 4), c.skin);
  // pattes trapues, écailleuses, trois griffes
  r.both((s, L) => {
    for (const [b1, b2, z, dz] of [[`f${L}1`, `f${L}2`, 0.022, 1], [`h${L}1`, `h${L}2`, -0.022, -1]] as [string, string, number, number][]) {
      const sh: V3 = [s * 0.021, 0.011, z], el: V3 = [s * 0.032, 0.007, z + dz * 0.005], ft: V3 = [s * 0.035, 0.0015, z + dz * 0.008];
      r.put(b1, seg(sh, el, 0.0052, 0.0046, 6), c.skin, c.top);
      r.put(b2, seg(el, ft, 0.0046, 0.004, 6), c.skin);
      r.add(b2, ell(0.0052, 0.0018, 0.0058, 0), [ft[0], 0.0015, ft[2] + dz * 0.002], c.skin);
      for (let i = -1; i <= 1; i++) r.put(b2, seg([ft[0] + s * 0.001 + i * 0.0025, 0.0012, ft[2] + dz * 0.006], [ft[0] + s * 0.0015 + i * 0.003, 0.0004, ft[2] + dz * 0.0095], 0.0009, 0.0002, 3), c.beak);
    }
  });

  /** pas lent : diagonales, la carapace tangue */
  const amble = (P: Pose, u: number, A: number, L: number) => {
    for (const [b, ph, s] of DIAG) {
      const w = TAU * (u - ph), lift = L * pos(Math.cos(w));
      R(P, b + '1', 0, -s * A * Math.sin(w), s * lift);
      R(P, b + '2', 0, 0, -s * lift * 0.5);
    }
    R(P, 'shell', 0.02 * sn(u, 2), 0.04 * sn(u), 0.05 * sn(u));
    M(P, 'shell', 0, 0.0008 * pos(sn(u, 2)), 0);
    R(P, 'tail1', 0, 0.3 * sn(u));
  };
  /** tête rentrée dans la carapace (0 … 1) */
  const tuck = (P: Pose, k: number) => { M(P, 'neck', 0, -0.002 * k, -0.017 * k); R(P, 'neck', 0.2 * k); };
  const clips: ClipDef[] = [
    ['Walk', 1.6, (u, P) => { amble(P, u, 0.45, 0.45); R(P, 'neck', -0.05); R(P, 'head', 0.05 * sn(u, 2), 0.12 * sn(u)); }],
    ['Gallop', 0.9, (u, P) => { amble(P, u, 0.6, 0.6); R(P, 'neck', -0.15); M(P, 'neck', 0, 0, 0.002); }],
    // sort la tête, regarde, mâchonne, la rentre un instant
    ['Idle', 8, (u, P) => {
      const look = Math.sin(TAU * u * 2) * win(u, 0.05, 0.55, 0.08);
      R(P, 'neck', -0.15 * win(u, 0.05, 0.55, 0.1), 0.25 * look);
      R(P, 'head', 0.05 * sn(u, 3), 0.35 * look);
      R(P, 'jaw', 0.3 * pos(sn(u, 16)) * win(u, 0.3, 0.5, 0.03));
      tuck(P, win(u, 0.62, 0.85, 0.06));
      R(P, 'fL1', 0, -0.2 * win(u, 0.4, 0.5, 0.03));
      R(P, 'tail1', 0, 0.2 * sn(u, 2));
    }],
    // tête et pattes rentrées sous la carapace
    ['Sleep', 6, (u, P) => {
      tuck(P, 1);
      M(P, 'shell', 0, -0.004, 0);
      for (const [b, , s] of DIAG) {
        R(P, b + '1', 0, b[0] === 'f' ? s * 0.7 : -s * 0.7, -s * 0.35);
        M(P, b + '1', -s * 0.006, 0, 0);
      }
      R(P, 'tail1', 0, 0.8);
    }],
    // tend le cou vers le ciel et regarde alentour
    ['Idle_2', 5, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.15);
      M(P, 'neck', 0, 0.002 * k, 0.003 * k);
      R(P, 'neck', -0.6 * k);
      R(P, 'head', 0.35 * k, 0.5 * k * sn(u, 1, 0.1));
      M(P, 'shell', 0, 0.0015 * k, 0);
      for (const [b, , s] of DIAG) R(P, b + '1', 0, 0, -s * 0.2 * k);
    }],
  ];
  return { rig: r, clips };
}

// ---------- Crabe ----------

const CRAB_COATS: Coat[] = [
  { top: 0xd04a2a, shell: 0xa8341e, under: 0xf0d8b8, leg: 0xe06a40, tip: 0x3a2020 },
  { top: 0xc89060, shell: 0x9a6a40, under: 0xf2e2c8, leg: 0xd8a070, tip: 0x3a2a20 },
  { top: 0xe07040, shell: 0xb04e2a, under: 0xf6e0c0, leg: 0xec8a58, tip: 0x3a2020 },
];

/**
 * Crabe : carapace large et plate aux épines latérales, dessous clair, yeux sur pédoncules, deux pinces (bras, main,
 * doigt mobile), quatre paires de pattes en deux segments ; marche de côté en alternant ses pattes, détale pinces levées,
 * porte la nourriture à sa bouche, menace pinces ouvertes, se tasse pour dormir
 */
function crab(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const Z = [0.009, 0.0, -0.009, -0.017], DZ = [0.006, 0.001, -0.004, -0.009];
  r.bone('body', null, 0, 0.02, 0);
  r.bone('head', 'body', 0, 0.026, 0.016);
  r.both((s, L) => {
    r.bone(`e${L}`, 'head', s * 0.007, 0.032, 0.016);
    r.bone(`c${L}1`, 'body', s * 0.022, 0.02, 0.016);
    r.bone(`c${L}2`, `c${L}1`, s * 0.032, 0.022, 0.03);
    r.bone(`c${L}3`, `c${L}2`, s * 0.036, 0.026, 0.048);
    for (let i = 0; i < 4; i++) {
      r.bone(`k${L}${i}1`, 'body', s * 0.026, 0.019, Z[i]);
      r.bone(`k${L}${i}2`, `k${L}${i}1`, s * 0.044, 0.028, Z[i] + DZ[i]);
    }
  });

  // carapace bombée au bord festonné, épines latérales, dessous clair, pièces buccales
  r.add('body', ell(0.03, 0.011, 0.022, 1), [0, 0.024, 0], c.shell, [0, 0, 0], c.top);
  r.add('body', ell(0.024, 0.006, 0.017, 0), [0, 0.017, 0], c.under);
  for (let i = 0; i < 7; i++) {
    const a = -1.2 + i * 0.4;
    r.add('body', ell(0.0045, 0.0028, 0.0035, 0), [Math.sin(a) * 0.026, 0.026, Math.cos(a) * 0.019], c.top);
  }
  r.both((s) => {
    r.put('body', seg([s * 0.027, 0.025, 0.004], [s * 0.037, 0.027, 0.008], 0.0022, 0.0002, 4), c.top);
    r.add('body', ell(0.006, 0.0018, 0.006, 0), [s * 0.012, 0.0345, -0.004], c.shell);
  });
  r.add('head', bx(0.009, 0.004, 0.003), [0, 0.019, 0.021], c.under);
  // yeux sur pédoncules
  r.both((s, L) => {
    r.put(`e${L}`, seg([s * 0.007, 0.03, 0.016], [s * 0.008, 0.04, 0.018], 0.0017, 0.0013, 4), c.top);
    r.add(`e${L}`, ell(0.0028, 0.0028, 0.0028, 0), [s * 0.008, 0.0415, 0.0185], 0x101010);
  });
  // pinces : bras, main renflée, doigt fixe et doigt mobile aux pointes sombres
  r.both((s, L) => {
    r.put(`c${L}1`, seg([s * 0.022, 0.02, 0.016], [s * 0.032, 0.022, 0.03], 0.0042, 0.0036, 5), c.leg, c.top);
    r.add(`c${L}2`, ell(0.0085, 0.0068, 0.0115), [s * 0.034, 0.024, 0.04], c.shell, [0, s * 0.2, 0], c.top);
    r.put(`c${L}2`, seg([s * 0.034, 0.021, 0.049], [s * 0.032, 0.02, 0.058], 0.0034, 0.0016, 4), c.top);
    r.put(`c${L}2`, seg([s * 0.032, 0.02, 0.058], [s * 0.031, 0.0205, 0.062], 0.0016, 0.0003, 4), c.tip);
    r.put(`c${L}3`, seg([s * 0.036, 0.026, 0.048], [s * 0.034, 0.0255, 0.057], 0.003, 0.0014, 4), c.top);
    r.put(`c${L}3`, seg([s * 0.034, 0.0255, 0.057], [s * 0.033, 0.025, 0.061], 0.0014, 0.0003, 4), c.tip);
  });
  // quatre paires de pattes articulées
  r.both((s, L) => {
    for (let i = 0; i < 4; i++) {
      const base: V3 = [s * 0.026, 0.019, Z[i]], knee: V3 = [s * 0.044, 0.028, Z[i] + DZ[i]], foot: V3 = [s * 0.058, 0.0005, Z[i] + DZ[i] * 1.6];
      r.put(`k${L}${i}1`, seg(base, knee, 0.0026, 0.0021, 4), c.leg, c.top);
      r.put(`k${L}${i}2`, seg(knee, along(knee, foot, 0.8), 0.0021, 0.0012, 4), c.leg);
      r.put(`k${L}${i}2`, seg(along(knee, foot, 0.8), foot, 0.0012, 0.0002, 4), c.tip);
    }
  });

  /** pas de côté : deux groupes de pattes alternés */
  const scuttle = (P: Pose, u: number, A: number) => {
    for (const [s, L] of [[1, 'L'], [-1, 'R']] as [number, string][])
      for (let i = 0; i < 4; i++) {
        const w = TAU * (u - ((i + (s > 0 ? 0 : 1)) % 2) * 0.5);
        R(P, `k${L}${i}1`, 0, 0.12 * A * Math.sin(w), s * A * 0.4 * pos(Math.cos(w)));
        R(P, `k${L}${i}2`, 0, 0, -s * A * 0.3 * Math.sin(w));
      }
    R(P, 'body', 0, 0, 0.04 * A * sn(u, 2));
    M(P, 'body', 0, 0.0008 * pos(sn(u, 2)), 0);
  };
  const pinch = (P: Pose, L: string, k: number) => R(P, `c${L}3`, -0.45 * k);
  const clips: ClipDef[] = [
    ['Walk', 0.55, (u, P) => { scuttle(P, u, 1); R(P, 'eL', 0.1 * sn(u, 2)); R(P, 'eR', 0.1 * sn(u, 2, 0.25)); }],
    // détale pinces levées
    ['Gallop', 0.3, (u, P) => {
      scuttle(P, u, 1.4);
      for (const [s, L] of [[1, 'L'], [-1, 'R']] as [number, string][]) { R(P, `c${L}1`, -0.5, 0, s * 0.3); pinch(P, L, 0.6); }
    }],
    // porte la nourriture à la bouche d'une pince puis de l'autre, les yeux s'agitent
    ['Idle', 4, (u, P) => {
      for (const [s, L, a] of [[1, 'L', 0], [-1, 'R', 0.5]] as [number, string, number][]) {
        const k = win((u - a + 1) % 1, 0.05, 0.42, 0.08);
        R(P, `c${L}1`, -0.15 * k, -s * 0.5 * k);
        R(P, `c${L}2`, -0.2 * k, -s * 0.6 * k);
        pinch(P, L, pos(sn(u, 8)) * k);
      }
      R(P, 'eL', 0.4 * blip(u, 0.3), 0, 0.3 * blip(u, 0.7)); R(P, 'eR', 0.4 * blip(u, 0.32), 0, -0.3 * blip(u, 0.75));
      R(P, 'body', 0, 0, 0.03 * sn(u));
    }],
    // tassé, pattes repliées, yeux couchés
    ['Sleep', 6, (u, P) => {
      M(P, 'body', 0, -0.006, 0);
      for (const [s, L] of [[1, 'L'], [-1, 'R']] as [number, string][]) {
        for (let i = 0; i < 4; i++) { R(P, `k${L}${i}1`, 0, 0, s * 0.45); R(P, `k${L}${i}2`, 0, 0, -s * 0.5); }
        R(P, `c${L}1`, 0.1, -s * 0.5); R(P, `c${L}2`, 0, -s * 0.4);
        R(P, `e${L}`, -1.2);
      }
    }],
    // menace : se dresse, pinces levées grandes ouvertes, se balance
    ['Idle_2', 3, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.15);
      M(P, 'body', 0, 0.005 * k, 0);
      R(P, 'body', -0.15 * k, 0, 0.08 * k * sn(u, 2));
      for (const [s, L] of [[1, 'L'], [-1, 'R']] as [number, string][]) {
        R(P, `c${L}1`, -0.8 * k, 0, s * 0.5 * k);
        R(P, `c${L}2`, -0.3 * k);
        pinch(P, L, k * (0.7 + 0.3 * sn(u, 4)));
        for (let i = 0; i < 4; i++) R(P, `k${L}${i}1`, 0, 0, -s * 0.2 * k);
      }
    }],
  ];
  return { rig: r, clips };
}

// ---------- Dragon ----------

const DRAGON_COATS: Coat[] = [
  // rouge sang au ventre d'or, vert bronze, noir aux reflets violets
  { back: 0x7a2420, top: 0x9a3428, belly: 0xd8b070, wing: 0x6a2228, spar: 0x3a1614, spike: 0xe8d8b0, horn: 0xe2d6bc, eye: 0xffd040, mouth: 0xb8403a },
  { back: 0x2e5a2c, top: 0x3e7236, belly: 0xc8c080, wing: 0x3a5a34, spar: 0x1e3018, spike: 0xd8d0a0, horn: 0xd8ccb0, eye: 0xffb020, mouth: 0xb04a40 },
  { back: 0x2a2232, top: 0x3e3048, belly: 0x8a7a8a, wing: 0x3a2a46, spar: 0x16101c, spike: 0xc8b8d0, horn: 0xd0c4b8, eye: 0xff6a20, mouth: 0xa83a3a },
];

/** Articulations de l'aile gauche déployée : épaule, coude, poignet ; bouts des trois doigts ; attaches de la membrane au flanc */
const WING_JOINTS: V3[] = [[0.06, 0.285, 0.075], [0.2, 0.335, 0.03], [0.345, 0.375, 0.05]];
const WING_TIPS: V3[] = [[0.62, 0.385, -0.04], [0.57, 0.315, -0.2], [0.43, 0.27, -0.31]];
const WING_ROOT: V3[] = [[0.2, 0.275, -0.2], [0.055, 0.255, -0.16]];

/**
 * Point de la surface d'un ellipsoïde du corps (centre c0, demi-axes rr) à la hauteur z, à l'angle a (0 : flanc, π/2 : dos),
 * côté s, et sa normale (pour y poser une écaille, une côte)
 */
function barrel(c0: V3, rr: V3, z: number, a: number, s: number, lift = 0.002): { at: V3; rot: V3 } | null {
  const k2 = 1 - ((z - c0[2]) / rr[2]) ** 2;
  if (k2 <= 0.04) return null;
  const k = Math.sqrt(k2), x = s * rr[0] * Math.cos(a) * k, y = c0[1] + rr[1] * Math.sin(a) * k;
  const n = new THREE.Vector3(x / rr[0] ** 2, (y - c0[1]) / rr[1] ** 2, (z - c0[2]) / rr[2] ** 2).normalize();
  return { at: [x + n.x * lift, y + n.y * lift, z + n.z * lift], rot: rotTo(n) };
}

/**
 * Dragon : corps massif (tonneau des côtes aux flancs côtelés, poitrail en carène, ventre qui pend sous ses plaques claires,
 * croupe ronde et grosses cuisses), rangées d'écailles le long de l'échine, crête d'épines du crâne au bout de la queue, cou
 * puissant en trois segments, tête cornue aux yeux de braise, mâchoire dentée qui s'ouvre sur une gueule rouge ; grandes ailes
 * de chauve-souris aux os visibles (bras, avant-bras, griffe du pouce, trois longs doigts) dont la membrane suit chaque os, tendue
 * ou plissée le long des flancs ; pattes griffues (les arrière au jarret retourné), queue effilée jusqu'à un petit fer de lance. Il marche, court, se repose en balançant la queue, vole à grands coups d'ailes, se
 * dresse en rugissant, crache le feu cou tendu, tressaille sous les coups, s'effondre et meurt, dort enroulé sur lui-même
 */
function dragon(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.2, -0.08);
  r.bone('chest', 'hips', 0, 0.21, 0.08);
  r.bone('ribs', 'chest', 0, 0.21, 0.02);
  r.bone('neck1', 'chest', 0, 0.25, 0.16);
  r.bone('neck2', 'neck1', 0, 0.31, 0.23);
  r.bone('neck3', 'neck2', 0, 0.36, 0.29);
  r.bone('head', 'neck3', 0, 0.385, 0.33);
  r.bone('jaw', 'head', 0, 0.372, 0.36);
  r.bone('tail1', 'hips', 0, 0.2, -0.17);
  r.bone('tail2', 'tail1', 0, 0.18, -0.29);
  r.bone('tail3', 'tail2', 0, 0.15, -0.41);
  r.bone('tail4', 'tail3', 0, 0.12, -0.52);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.07, 0.18, 0.1);
    r.bone(`f${L}2`, `f${L}1`, s * 0.082, 0.095, 0.12);
    r.bone(`h${L}1`, 'hips', s * 0.075, 0.19, -0.1);
    r.bone(`h${L}2`, `h${L}1`, s * 0.088, 0.1, -0.06);
    // l'aile : bras (épaule → coude), avant-bras (coude → poignet), main, et trois longs doigts qui tendent la membrane
    const [S, E, W] = WING_JOINTS.map((p) => mirror(p, s));
    r.bone(`w${L}1`, 'chest', ...S);
    r.bone(`w${L}2`, `w${L}1`, ...E);
    r.bone(`w${L}3`, `w${L}2`, ...W);
    for (const f of ['a', 'b', 'c']) r.bone(`w${L}${f}`, `w${L}3`, ...W);
  });

  // corps : tonneau des côtes (qui respire), poitrail profond en carène, ventre qui pend, croupe ronde ; du ventre clair au dos
  const RIBS: V3 = [0, 0.218, 0.035], RIBR: V3 = [0.088, 0.086, 0.13], HIPS: V3 = [0, 0.208, -0.085], HIPR: V3 = [0.078, 0.076, 0.105];
  r.add('ribs', ell(RIBR[0], RIBR[1], RIBR[2]), RIBS, c.back, [0, 0, 0], c.top);
  r.add('ribs', ell(0.07, 0.052, 0.115), [0, 0.164, 0.005], c.belly, [0.05, 0, 0], c.back);
  r.add('chest', ell(0.07, 0.088, 0.072), [0, 0.205, 0.13], c.belly, [-0.3, 0, 0], c.back);
  r.add('hips', ell(HIPR[0], HIPR[1], HIPR[2]), HIPS, c.back, [0, 0, 0], c.top);
  // pectoraux saillants à la naissance des pattes avant
  r.both((s) => r.add('chest', ell(0.036, 0.05, 0.042), [s * 0.046, 0.19, 0.14], c.back, [-0.25, 0, -s * 0.2], c.top));
  // le ventre cuirassé : des plaques claires qui suivent sa courbe, du poitrail à l'entrejambe
  for (let i = 0; i < 9; i++) {
    const z = 0.175 - i * 0.034, u = (z - 0.03) / 0.15, y = 0.113 + u * u * 0.03, b = z > 0.1 ? 'chest' : z > -0.06 ? 'ribs' : 'hips';
    r.add(b, bx(0.078 - Math.abs(u) * 0.03, 0.007, 0.031), [0, y, z], i % 2 ? c.belly : c.spike, [-Math.atan(u * 0.4), 0, 0]);
  }
  // flancs côtelés : les côtes saillent sous les écailles, du dos au ventre
  r.both((s) => {
    for (let i = 0; i < 6; i++) {
      const z = 0.125 - i * 0.034, pts = [0.62, 0.15, -0.38].map((a) => barrel(RIBS, RIBR, z - a * 0.012, a, s, 0.001)).filter(Boolean) as { at: V3 }[];
      for (let j = 0; j + 1 < pts.length; j++) r.put('ribs', seg(pts[j].at, pts[j + 1].at, 0.0048 - j * 0.001, 0.004 - j * 0.001, 4), c.back, c.top);
    }
  });
  // écailles du dos, en rangées qui se chevauchent de part et d'autre de l'échine (plus grandes vers l'échine)
  r.both((s) => {
    [1.22, 0.98, 0.74].forEach((a, row) => {
      for (let i = 0; i < 10; i++) {
        const z = 0.15 - i * 0.034 - (row % 2) * 0.017, onRibs = z > -0.035, p = barrel(onRibs ? RIBS : HIPS, onRibs ? RIBR : HIPR, z, a, s);
        if (!p) continue;
        const k = 1 - row * 0.2;
        r.add(z > 0.12 ? 'chest' : onRibs ? 'ribs' : 'hips', new THREE.OctahedronGeometry(0.015 * k, 0).scale(1, 0.32, 1.35), p.at, row ? c.back : c.top, p.rot, c.top);
      }
    });
  });
  // cou en trois segments, puissant à sa naissance, gorge claire et ses plaques
  const NECK: [string, V3, V3, number, number][] = [
    ['neck1', [0, 0.245, 0.135], [0, 0.31, 0.23], 0.058, 0.045], ['neck2', [0, 0.31, 0.23], [0, 0.36, 0.29], 0.045, 0.036], ['neck3', [0, 0.36, 0.29], [0, 0.385, 0.335], 0.036, 0.03],
  ];
  for (const [b, p, q, r1, r2] of NECK) {
    r.put(b, seg(p, q, r1, r2, 8), c.back, c.top);
    for (const t of [0.12, 0.38, 0.64, 0.9]) { const o = onSeg(p, q, r1, r2, t, -Math.PI / 2, -0.004); r.add(b, ell((r1 + (r2 - r1) * t) * 0.85, 0.008, 0.019, 0), o.at, c.belly, o.rot); }
  }
  // tête : crâne, arcades, long museau, narines, yeux de braise à pupille fendue, cornes recourbées, collerette d'épines
  r.add('head', ell(0.04, 0.034, 0.048), [0, 0.392, 0.355], c.back, [0, 0, 0], c.top);
  r.put('head', flat(seg([0, 0.388, 0.37], [0, 0.382, 0.452], 0.03, 0.019, 7), 0.385, 1.15, 0.7), c.back, c.top);
  r.add('head', ell(0.016, 0.008, 0.012, 0), [0, 0.398, 0.448], c.top);
  r.both((s) => {
    r.add('head', ell(0.005, 0.004, 0.006, 0), [s * 0.009, 0.395, 0.458], 0x1a0e0c);
    r.add('head', ell(0.013, 0.006, 0.02, 0), [s * 0.024, 0.415, 0.37], c.top, [0, s * 0.3, 0]);
    r.add('head', ell(0.009, 0.008, 0.008, 0), [s * 0.03, 0.404, 0.384], c.eye);
    r.add('head', bx(0.002, 0.009, 0.003), [s * 0.0375, 0.404, 0.387], 0x140808);
    // cornes : deux segments qui filent vers l'arrière en se recourbant
    r.put('head', seg([s * 0.022, 0.415, 0.345], [s * 0.034, 0.44, 0.3], 0.011, 0.007, 5), c.horn);
    r.put('head', seg([s * 0.034, 0.44, 0.3], [s * 0.038, 0.448, 0.25], 0.007, 0.001, 5), c.horn);
    // la collerette : trois épines de chaque côté de la mâchoire
    for (let i = 0; i < 3; i++) r.put('head', seg([s * 0.034, 0.38 - i * 0.01, 0.34 - i * 0.008], [s * (0.058 + i * 0.004), 0.385 - i * 0.016, 0.31 - i * 0.012], 0.006, 0.001, 4), c.spike);
  });
  // dents du haut, de part et d'autre du museau
  for (let z = 0.39; z < 0.45; z += 0.012) {
    const x = 0.02 - (z - 0.37) * 0.09;
    r.both((s) => r.put('head', seg([s * x, 0.374, z], [s * x, 0.362, z], 0.0028, 0.0004, 3), 0xf2ecd8));
  }
  // mâchoire : os clair, gueule rouge, dents du bas, langue fourchue
  r.put('jaw', flat(seg([0, 0.366, 0.36], [0, 0.362, 0.445], 0.026, 0.015, 6), 0.364, 1.1, 0.45), c.belly, c.back);
  r.add('jaw', bx(0.026, 0.003, 0.07), [0, 0.37, 0.405], c.mouth);
  r.put('jaw', seg([0, 0.372, 0.37], [0, 0.373, 0.43], 0.006, 0.003, 4), 0xc85a5a);
  for (let z = 0.395; z < 0.445; z += 0.012) {
    const x = 0.017 - (z - 0.37) * 0.08;
    r.both((s) => r.put('jaw', seg([s * x, 0.366, z], [s * x, 0.376, z], 0.0025, 0.0004, 3), 0xf2ecd8));
  }
  // la crête : des épines du crâne au bout de la queue, plus petites vers la pointe
  const crest: [string, number, number, number][] = [
    ['neck3', 0.392, 0.315, 0.012], ['neck2', 0.37, 0.265, 0.014], ['neck2', 0.345, 0.235, 0.015], ['neck1', 0.322, 0.2, 0.017], ['neck1', 0.3, 0.17, 0.018],
    ['chest', 0.298, 0.12, 0.022], ['ribs', 0.296, 0.07, 0.024], ['ribs', 0.292, 0.02, 0.024], ['hips', 0.28, -0.03, 0.022], ['hips', 0.275, -0.08, 0.02], ['hips', 0.265, -0.13, 0.018],
    ['tail1', 0.235, -0.19, 0.016], ['tail1', 0.225, -0.24, 0.014], ['tail2', 0.205, -0.3, 0.013], ['tail2', 0.19, -0.35, 0.011], ['tail3', 0.17, -0.41, 0.01], ['tail3', 0.155, -0.46, 0.008],
    ['tail4', 0.136, -0.525, 0.0065], ['tail4', 0.124, -0.57, 0.005], ['tail4', 0.112, -0.61, 0.004],
  ];
  for (const [b, y, z, h] of crest) r.put(b, flat(seg([0, y - h * 0.4, z], [0, y + h, z - h * 0.6], h * 0.55, 0.0008, 4), y, 0.45, 1), c.spike);
  // queue : quatre segments qui s'effilent jusqu'à un fil, plaques claires dessous, petit fer de lance au bout
  const TAIL: [string, V3, V3, number, number][] = [
    ['tail1', [0, 0.205, -0.16], [0, 0.18, -0.29], 0.052, 0.037], ['tail2', [0, 0.18, -0.29], [0, 0.15, -0.41], 0.037, 0.024],
    ['tail3', [0, 0.15, -0.41], [0, 0.12, -0.52], 0.024, 0.012], ['tail4', [0, 0.12, -0.52], [0, 0.093, -0.655], 0.012, 0.0025],
  ];
  for (const [b, p, q, r1, r2] of TAIL) {
    r.put(b, seg(p, q, r1, r2, 7), c.back, c.top);
    if (r2 > 0.01) for (const t of [0.15, 0.45, 0.75]) { const o = onSeg(p, q, r1, r2, t, -Math.PI / 2, -0.003); r.add(b, ell((r1 + (r2 - r1) * t) * 0.8, 0.007, 0.022, 0), o.at, c.belly, o.rot); }
  }
  r.add('tail4', new THREE.OctahedronGeometry(0.022, 0).scale(1, 0.16, 1.5), [0, 0.092, -0.672], c.back, [0, 0, 0], c.top);
  // pattes : épaule et grosse cuisse musclées, avant-bras, jarret retourné derrière, pieds à trois griffes
  r.both((s, L) => {
    const fx = s * 0.082, hx = s * 0.088;
    r.add(`f${L}1`, ell(0.025, 0.062, 0.038), [s * 0.068, 0.15, 0.11], c.back, [0.2, 0, -s * 0.1], c.top);
    r.put(`f${L}2`, seg([fx, 0.1, 0.12], [fx, 0.018, 0.112], 0.02, 0.015, 6), c.back);
    r.add(`f${L}2`, ell(0.02, 0.01, 0.026, 0), [fx, 0.012, 0.122], c.back);
    for (let i = -1; i <= 1; i++) r.put(`f${L}2`, seg([fx + i * 0.01, 0.01, 0.138], [fx + i * 0.013, 0.002, 0.156], 0.004, 0.0008, 4), c.horn);
    // la cuisse : une masse ronde qui déborde du flanc, le mollet bombé
    r.add(`h${L}1`, ell(0.03, 0.07, 0.066), [s * 0.066, 0.165, -0.088], c.back, [0.4, 0, -s * 0.08], c.top);
    r.put(`h${L}2`, seg([hx, 0.1, -0.06], [hx, 0.045, -0.115], 0.021, 0.015, 6), c.back);
    r.put(`h${L}2`, seg([hx, 0.045, -0.115], [hx, 0.014, -0.095], 0.015, 0.013, 6), c.back);
    r.add(`h${L}2`, ell(0.021, 0.01, 0.03, 0), [hx, 0.011, -0.08], c.back);
    for (let i = -1; i <= 1; i++) r.put(`h${L}2`, seg([hx + i * 0.011, 0.009, -0.058], [hx + i * 0.014, 0.002, -0.04], 0.0045, 0.0008, 4), c.horn);
  });
  // ailes : les os bien visibles (bras, avant-bras, nœuds des articulations, griffe du pouce, trois longs doigts) et la membrane
  // tendue entre eux et le flanc, qui suit chaque os : tendue l'aile ouverte, plissée l'aile repliée
  r.both((s, L) => {
    const [S, E, W] = WING_JOINTS.map((p) => mirror(p, s)), [Ta, Tb, Tc] = WING_TIPS.map((p) => mirror(p, s)), [M, B] = WING_ROOT.map((p) => mirror(p, s));
    r.put(`w${L}1`, seg(S, E, 0.018, 0.012, 6), c.back, c.top);
    r.add(`w${L}2`, ell(0.014, 0.013, 0.014, 0), E, c.back);
    r.put(`w${L}2`, seg(E, W, 0.012, 0.009, 6), c.back, c.top);
    r.add(`w${L}3`, ell(0.012, 0.011, 0.012, 0), W, c.back);
    r.put(`w${L}3`, seg(W, [W[0] + s * 0.012, W[1] + 0.03, W[2] + 0.025], 0.006, 0.001, 4), c.horn);
    ([['a', Ta], ['b', Tb], ['c', Tc]] as [string, V3][]).forEach(([f, T]) => {
      r.put(`w${L}${f}`, seg(W, T, 0.0075, 0.0015, 5), c.spar);
      r.add(`w${L}${f}`, ell(0.0065, 0.0065, 0.0065, 0), along(W, T, 0.45), c.spar);
    });
    // le bord de fuite festonné, creusé entre les doigts
    const dip = (P: V3, Q: V3, k = 0.8): V3 => along(W, along(P, Q, 0.5), k);
    r.web(c.wing, [
      { at: S, on: ['chest'] }, { at: E, on: [`w${L}2`] }, { at: W, on: [`w${L}3`] },
      { at: Ta, on: [`w${L}a`] }, { at: dip(Ta, Tb), on: [`w${L}a`, `w${L}b`] }, { at: Tb, on: [`w${L}b`] }, { at: dip(Tb, Tc), on: [`w${L}b`, `w${L}c`] },
      { at: Tc, on: [`w${L}c`] }, { at: along(Tc, M, 0.5), on: [`w${L}c`, `w${L}1`] }, { at: M, on: [`w${L}1`, 'hips'] }, { at: B, on: ['hips'] },
    ], [[2, 3, 4], [2, 4, 5], [2, 5, 6], [2, 6, 7], [2, 7, 8], [2, 8, 9], [1, 2, 9], [1, 9, 10], [0, 1, 10]]);
  });

  /**
   * Ailes repliées le long des flancs (k = 1) ou déployées (k = 0), comme celles d'une chauve-souris : le bras se couche vers
   * l'arrière, l'avant-bras revient vers l'avant (le poignet et sa griffe au-dessus de l'épaule), la main et ses doigts
   * repartent vers l'arrière en se resserrant, la membrane plissée entre eux
   */
  const fold = (P: Pose, k: number) => {
    r.both((s, L) => {
      // (angles calculés pour amener le coude derrière l'épaule, le poignet au-dessus d'elle, les doigts le long du flanc)
      R(P, `w${L}1`, -0.234 * k, s * 0.69 * k, s * 0.077 * k);
      R(P, `w${L}2`, 0.817 * k, -s * 1.369 * k, s * 0.622 * k);
      R(P, `w${L}3`, 0.251 * k, s * 1.623 * k, -s * 0.56 * k);
      R(P, `w${L}a`, -0.024 * k, s * 0.526 * k, -s * 0.105 * k); R(P, `w${L}c`, -0.06 * k, -s * 0.455 * k, s * 0.126 * k);
    });
  };
  /** coup d'aile : `f` de -1 (aile basse) à 1 (aile haute) ; le bout suit avec retard (`g`) */
  const flap = (P: Pose, f: number, g: number) => {
    r.both((s, L) => {
      R(P, `w${L}1`, 0, s * 0.1, s * (0.15 + 0.75 * f));
      R(P, `w${L}2`, 0, -s * 0.12 * (1 - g), s * (0.1 + 0.3 * g));
      R(P, `w${L}3`, 0, s * 0.1 * (1 + g), s * 0.25 * g);
      // à la remontée, les doigts se resserrent un peu (la membrane fasèye moins)
      R(P, `w${L}a`, 0, s * 0.12 * pos(g), 0); R(P, `w${L}c`, 0, -s * 0.08 * pos(g), 0);
    });
  };
  const tail = (P: Pose, a: number, u: number, f = 1, side = true) => {
    for (let i = 1; i <= 4; i++) {
      if (side) R(P, `tail${i}`, 0, a * (0.7 + i * 0.25) * sn(u, f, -i * 0.1));
      else R(P, `tail${i}`, a * (0.6 + i * 0.2) * sn(u, f, -i * 0.12));
    }
  };
  const neck = (P: Pose, x: number, y = 0) => { R(P, 'neck1', x * 0.4, y * 0.3); R(P, 'neck2', x * 0.35, y * 0.35); R(P, 'neck3', x * 0.25, y * 0.35); };
  const walk = { hL: 0, fL: 0.2, hR: 0.5, fR: 0.7 };
  const clips: ClipDef[] = [
    ['Walk', 1.4, (u, P) => {
      stride(P, u, walk, 0.38, 0.7);
      M(P, 'hips', 0, -0.004 * cs(u, 2), 0);
      R(P, 'hips', 0, 0.04 * sn(u), 0.03 * sn(u));
      R(P, 'chest', 0, -0.05 * sn(u), -0.04 * sn(u));
      neck(P, 0.06 * sn(u, 2), 0.12 * sn(u, 1, 0.2));
      R(P, 'head', -0.05 * sn(u, 2, 0.1), -0.1 * sn(u, 1, 0.2));
      tail(P, 0.14, u);
      fold(P, 1);
      R(P, 'wL1', 0, 0, 0.04 * sn(u, 2)); R(P, 'wR1', 0, 0, -0.04 * sn(u, 2));
      breathe(P, u, 2, 0.6);
    }],
    ['Gallop', 0.8, (u, P) => {
      stride(P, u, { hL: 0, hR: 0.08, fL: 0.45, fR: 0.55 }, 0.75, 1.1);
      M(P, 'hips', 0, 0.016 * (pos(sn(u, 1, -0.1)) - 0.4), 0);
      R(P, 'hips', 0.12 * sn(u)); R(P, 'chest', -0.12 * sn(u, 1, 0.2));
      neck(P, 0.2 + 0.1 * sn(u, 1, 0.35));
      R(P, 'head', -0.15);
      tail(P, 0.12, u, 1, false);
      fold(P, 0.7);
      R(P, 'wL1', 0, 0, 0.2 * sn(u)); R(P, 'wR1', 0, 0, -0.2 * sn(u));
    }],
    ['Idle', 6, (u, P) => {
      breathe(P, u, 3);
      const look = Math.sin(TAU * u) * win(u, 0.05, 0.95, 0.15);
      neck(P, 0.05 * sn(u, 2, 0.3), 0.35 * look);
      R(P, 'head', 0.06 * sn(u, 2, 0.3), 0.3 * look);
      R(P, 'jaw', 0.12 * pos(sn(u, 6)) * win(u, 0.55, 0.9, 0.05));
      tail(P, 0.18, u, 2);
      fold(P, 1);
      // il remue les ailes de temps en temps
      const shrug = win(u, 0.3, 0.45, 0.06);
      R(P, 'wL1', 0, -0.25 * shrug, 0.3 * shrug); R(P, 'wR1', 0, 0.25 * shrug, -0.3 * shrug);
    }],
    // en vol : grands coups d'ailes (le bout des ailes suit avec retard), pattes repliées, queue qui ondule
    ['Fly', 1, (u, P) => {
      const f = sn(u);
      flap(P, f, sn(u, 1, -0.12));
      M(P, 'hips', 0, -0.02 * f, 0);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -0.9); R(P, `f${L}2`, 1.7); R(P, `h${L}1`, 1.1); R(P, `h${L}2`, 0.4); }
      neck(P, 0.25 + 0.05 * sn(u, 1, 0.3));
      R(P, 'head', -0.25);
      tail(P, 0.1, u, 1, false);
      breathe(P, u, 1, 0.8);
    }],
    // se dresse, ailes ouvertes, et rugit gueule béante
    ['Idle_2', 3, (u, P) => {
      const k = win(u, 0.08, 0.9, 0.2);
      R(P, 'hips', -0.5 * k);
      M(P, 'hips', 0, 0.02 * k, -0.02 * k);
      for (const L of ['L', 'R']) { R(P, `h${L}1`, 0.5 * k); R(P, `h${L}2`, -0.1 * k); R(P, `f${L}1`, -0.7 * k + 0.1 * k * sn(u, 3)); R(P, `f${L}2`, 0.8 * k); }
      neck(P, -0.5 * k, 0.15 * k * sn(u, 2));
      R(P, 'head', 0.45 * k);
      R(P, 'jaw', 0.75 * k * (0.85 + 0.15 * sn(u, 7)));
      fold(P, 1 - k);
      R(P, 'wL1', 0, 0, 0.55 * k); R(P, 'wR1', 0, 0, -0.55 * k);
      tail(P, 0.35 * k + 0.05, u, 3);
      breathe(P, u, 3, 2);
    }],
    // crache le feu : cou tendu vers l'avant, gueule ouverte, poitrail qui pompe, ailes à demi ouvertes
    ['Attack', 2, (u, P) => {
      neck(P, 0.3, 0.1 * sn(u));
      R(P, 'head', -0.35);
      R(P, 'jaw', 0.7 + 0.12 * sn(u, 8));
      S(P, 'ribs', 1 + 0.06 * sn(u, 2), 1 + 0.08 * sn(u, 2), 1);
      R(P, 'chest', 0.1);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -0.25); R(P, `f${L}2`, 0.2); }
      fold(P, 0.45);
      R(P, 'wL1', 0, 0, 0.1 * sn(u, 4)); R(P, 'wR1', 0, 0, -0.1 * sn(u, 4));
      tail(P, 0.25, u, 2);
    }],
    // un coup : il rejette la tête, les ailes tressaillent
    ['Hit', 0.7, (u, P) => {
      const k = Math.sin(Math.PI * u);
      neck(P, -0.35 * k, 0.3 * k);
      R(P, 'head', 0.2 * k, 0.2 * k);
      R(P, 'jaw', 0.5 * k);
      M(P, 'hips', 0, 0, -0.012 * k);
      fold(P, 1 - 0.4 * k);
      tail(P, 0.3 * k, u, 2);
    }],
    // il s'effondre : les pattes cèdent, le cou s'abat, les ailes retombent, la queue s'immobilise
    ['Death', 2.4, (u, P) => {
      const k = smooth(u * 1.3), j = smooth(u * 2.2);
      M(P, 'hips', 0, -0.13 * k, 0);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -0.9 * k); R(P, `f${L}2`, 0.4 * k); R(P, `h${L}1`, 0.8 * k); R(P, `h${L}2`, -0.6 * k); }
      neck(P, -0.4 * j * (1 - k) + 1.2 * k, 0.6 * k);
      R(P, 'head', 0.45 * k, 0.3 * k);
      R(P, 'jaw', 0.6 * j);
      fold(P, (1 - j) * 0.6 + 0.4 * k);
      R(P, 'wL1', 0, 0, -0.5 * k); R(P, 'wR1', 0, 0, 0.5 * k);
      for (let i = 1; i <= 4; i++) R(P, `tail${i}`, 0.05 * k, 0.15 * k);
    }],
    // dort enroulé : couché, le cou ramené sur le flanc, la queue autour du corps
    ['Sleep', 8, (u, P) => {
      breathe(P, u, 2, 1.6);
      M(P, 'hips', 0, -0.085, 0);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -1.2); R(P, `f${L}2`, 1.1); R(P, `h${L}1`, -0.9); R(P, `h${L}2`, 1.6); }
      neck(P, 0.45, 1.6);
      R(P, 'head', 0.25, 0.6);
      for (let i = 1; i <= 4; i++) R(P, `tail${i}`, 0, -0.45);
      fold(P, 1);
    }],
  ];
  return { rig: r, clips };
}

// ---------- Basse-cour : mouton, cochon, poule ----------
// dans le style de l'Animated Animal Pack (biche, cheval, vache) : proportions naturelles, grandes facettes, teintes sobres

/** Coups de tête, sautillement et sursaut communs au mouton et au cochon (béliers et verrats des expéditions, agneaux) */
function farmMoves(): ClipDef[] {
  return [
    // il recule, baisse la tête et charge
    ['Attack', 0.9, (u, P) => {
      const back = win(u, 0, 0.4, 0.12), hit = win(u, 0.4, 0.7, 0.06);
      M(P, 'hips', 0, -0.004 * back, -0.01 * back + 0.014 * hit);
      R(P, 'neck', 0.5 * back + 0.2 * hit); R(P, 'head', 0.35 * back + 0.25 * hit);
      for (const L of ['L', 'R']) { R(P, `h${L}1`, -0.3 * back + 0.2 * hit); R(P, `h${L}2`, 0.4 * back); R(P, `f${L}1`, 0.15 * back - 0.35 * hit); }
      ears(P, 0.3 * back, 0);
      breathe(P, u, 2, 1.4);
    }],
    // petit bond sur place, les quatre pattes ensemble (l'agneau joue)
    ['Jump', 0.7, (u, P) => {
      const up = Math.sin(Math.PI * smooth(u * 1.4)) * (u < 0.72 ? 1 : 0), crouch = blip(u, 0.02, 0.1) + blip(u, 0.76, 0.12);
      M(P, 'hips', 0, 0.028 * up - 0.006 * crouch, 0);
      R(P, 'hips', -0.15 * up);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -0.3 * up); R(P, `f${L}2`, 0.7 * up); R(P, `h${L}1`, 0.25 * up); R(P, `h${L}2`, 0.5 * up + 0.4 * crouch); }
      R(P, 'neck', -0.15 * up); R(P, 'tail1', -0.4 * up);
      ears(P, -0.3 * up, 0.2 * up);
    }],
    // touché : il fait un écart, tête rejetée
    ['Hit', 0.5, (u, P) => {
      const k = Math.sin(Math.PI * u);
      R(P, 'hips', -0.1 * k, 0, 0.08 * k); R(P, 'chest', -0.12 * k, 0.12 * k);
      R(P, 'neck', -0.25 * k, 0.2 * k); R(P, 'head', -0.12 * k);
      R(P, 'jaw', 0.2 * k);
      ears(P, 0.5 * k, 0);
      R(P, 'fL1', -0.35 * k); R(P, 'fR1', -0.2 * k);
    }],
  ];
}

const SHEEP_COATS: Coat[] = [
  // blanc à tête claire, crème à tête noire, blanc à tête noire, gris-crème à tête brune, mouton noir
  { wool: 0xe2ddd2, top: 0xf8f5ee, face: 0xd8c8b0, leg: 0xc8b8a0, hoof: 0x4a3e36, nose: 0x6a5048, inner: 0xe0a8a0, shade: 0xb8b0a2 },
  { wool: 0xdcd2bc, top: 0xf2ead8, face: 0x2c2626, leg: 0x2c2626, hoof: 0x1c1818, nose: 0x161212, inner: 0x5a4442, shade: 0xb0a690 },
  { wool: 0xe6e2da, top: 0xfcfaf6, face: 0x343030, leg: 0x302c2c, hoof: 0x1c1818, nose: 0x161212, inner: 0x5a4442, shade: 0xbab4aa },
  { wool: 0xc8c0b2, top: 0xe0dace, face: 0x6a5040, leg: 0x5a4436, hoof: 0x2e2622, nose: 0x2a201c, inner: 0xb08070, shade: 0xa09888 },
  { wool: 0x3a3436, top: 0x524a4a, face: 0x221e1e, leg: 0x221e1e, hoof: 0x141010, nose: 0x0e0c0c, inner: 0x4a3a3a, shade: 0x2a2626 },
];

/**
 * Mouton : toison épaisse et bosselée (des mèches en facettes sur le dos et les flancs), cuisses laineuses, pattes fines et
 * nues, tête étroite à la face rase, oreilles tombant à l'horizontale, bonnet de laine sur le front, queue courte ; broute,
 * bêle (mâchoire qui s'ouvre, oreilles en arrière), secoue sa toison, dort couché les pattes sous lui
 */
function sheep(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.085, -0.035);
  r.bone('chest', 'hips', 0, 0.088, 0.025);
  r.bone('ribs', 'chest', 0, 0.088, 0.0);
  r.bone('neck', 'chest', 0, 0.096, 0.052);
  r.bone('head', 'neck', 0, 0.11, 0.076);
  r.bone('jaw', 'head', 0, 0.099, 0.095);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.012, 0.116, 0.081));
  r.bone('tail1', 'hips', 0, 0.096, -0.082);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.019, 0.066, 0.04);
    r.bone(`f${L}2`, `f${L}1`, s * 0.019, 0.036, 0.042);
    r.bone(`h${L}1`, 'hips', s * 0.021, 0.068, -0.05);
    r.bone(`h${L}2`, `h${L}1`, s * 0.021, 0.036, -0.058);
  });

  // toison : trois volumes (croupe, ventre qui respire, poitrail), dessous plus sombre
  const bodyC: V3 = [0, 0.09, 0.0], bodyR: V3 = [0.045, 0.042, 0.06];
  r.add('hips', ell(0.042, 0.04, 0.04), [0, 0.091, -0.046], c.wool, [0, 0, 0], c.top);
  r.add('ribs', ell(...bodyR), bodyC, c.wool, [0, 0, 0], c.top);
  r.add('chest', ell(0.035, 0.038, 0.03), [0, 0.088, 0.042], c.wool, [0.2, 0, 0], c.top);
  r.add('ribs', ell(0.032, 0.012, 0.05), [0, 0.054, -0.004], c.shade);
  // mèches : des bosses en facettes sur le dos et les flancs
  const rnd = mulberry32(17);
  for (let i = 0; i < 22; i++) {
    const lat = 0.15 + rnd() * 1.15, lon = (rnd() * 2 - 1) * Math.PI * (0.35 + 0.6 * rnd());
    const { at } = onEll(bodyC, bodyR, lat, lon, -0.004);
    const k = 0.75 + rnd() * 0.5;
    r.add(at[2] < -0.025 ? 'hips' : at[2] > 0.035 ? 'chest' : 'ribs', ell(0.014 * k, 0.011 * k, 0.014 * k, 0), at, c.wool, [rnd(), rnd(), rnd()], c.top);
  }
  // cou laineux, tête rase (face, chanfrein, mufle, naseaux), bonnet de laine
  r.put('neck', seg([0, 0.09, 0.044], [0, 0.108, 0.07], 0.024, 0.017, 7), c.wool, c.top);
  r.add('head', ell(0.0125, 0.0145, 0.023), [0, 0.108, 0.09], c.face, [0.5, 0, 0]);
  r.add('head', ell(0.0095, 0.0105, 0.012), [0, 0.1, 0.104], c.face);
  r.add('head', ell(0.0052, 0.0032, 0.003, 0), [0, 0.1, 0.1155], c.nose);
  r.add('head', ell(0.017, 0.012, 0.016), [0, 0.121, 0.079], c.wool, [0.3, 0, 0], c.top);
  r.both((s) => r.add('head', ell(0.0026, 0.003, 0.002, 0), [s * 0.0102, 0.113, 0.095], 0x141010, [0, s * 0.5, 0]));
  r.put('jaw', seg([0, 0.097, 0.096], [0, 0.095, 0.11], 0.0065, 0.0042, 5), c.face);
  // oreilles à l'horizontale, intérieur rosé
  r.both((s, L) => {
    r.add(`e${L}`, ell(0.012, 0.0035, 0.0062), [s * 0.022, 0.114, 0.081], c.face, [0, -s * 0.2, -s * 0.3]);
    r.add(`e${L}`, ell(0.008, 0.0018, 0.0038, 0), [s * 0.023, 0.1155, 0.082], c.inner, [0, -s * 0.2, -s * 0.3]);
  });
  r.add('tail1', ell(0.011, 0.02, 0.011), [0, 0.086, -0.09], c.wool, [0.35, 0, 0], c.top);
  // pattes : haut laineux, canons fins et nus, sabots sombres
  r.both((s, L) => {
    const x = s * 0.019, hx = s * 0.021;
    r.add(`f${L}1`, ell(0.014, 0.018, 0.015), [x, 0.07, 0.04], c.wool, [0, 0, 0], c.top);
    r.put(`f${L}1`, seg([x, 0.062, 0.041], [x, 0.036, 0.042], 0.006, 0.005), c.leg);
    r.put(`f${L}2`, seg([x, 0.036, 0.042], [x, 0.006, 0.044], 0.0052, 0.0045), c.leg);
    r.add(`f${L}2`, ell(0.0056, 0.0042, 0.0066, 0), [x, 0.004, 0.046], c.hoof);
    r.add(`h${L}1`, ell(0.016, 0.021, 0.018), [hx, 0.073, -0.05], c.wool, [0.15, 0, 0], c.top);
    r.put(`h${L}1`, seg([hx, 0.062, -0.053], [hx, 0.036, -0.058], 0.0065, 0.005), c.leg);
    r.put(`h${L}2`, seg([hx, 0.036, -0.058], [hx, 0.006, -0.054], 0.0052, 0.0045), c.leg);
    r.add(`h${L}2`, ell(0.0056, 0.0042, 0.0066, 0), [hx, 0.004, -0.051], c.hoof);
  });

  // pas : une patte après l'autre ; galop : les arrière puis les avant
  const clips = quadClips({
    walk: { dur: 0.85, A: 0.34, L: 0.8, ph: { hL: 0, fL: 0.25, hR: 0.5, fR: 0.75 }, bob: 0.0025 },
    run: { dur: 0.42, A: 0.7, L: 1.1, ph: { hL: 0, hR: 0.08, fL: 0.45, fR: 0.53 }, bob: 0.009, rock: 0.14 },
    neck: ['neck'], graze: [0.95], grazeHead: 0.45,
    lie: { drop: 0.045, f: [-1.35, 2.5], h: [-1.0, 2.2] },
    hook: (n, u, P) => {
      if (n === 'Idle' || n === 'Walk') ears(P, 0, 0.12 * sn(u, 3, 0.2));
      if (n === 'Eating') R(P, 'tail1', 0, 0.25 * sn(u, 4) * win(u, 0.1, 0.3, 0.04));
    },
  });
  clips.push(
    // bêle : tête levée, mâchoire qui s'ouvre et tremble, oreilles en arrière
    ['Idle_2', 3, (u, P) => {
      const k = win(u, 0.1, 0.85, 0.12), b = win(u, 0.3, 0.7, 0.06);
      breathe(P, u, 2, 1 + b);
      R(P, 'neck', -0.25 * k); R(P, 'head', -0.15 * k);
      R(P, 'jaw', 0.32 * b + 0.06 * b * sn(u, 14));
      ears(P, 0.25 * b, -0.2 * b);
    }],
    // secoue sa toison, de la tête à la croupe
    ['Idle_3', 2, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.1);
      R(P, 'head', 0, 0, 0.4 * k * sn(u, 6));
      R(P, 'neck', 0, 0, 0.25 * k * sn(u, 6, 0.08));
      R(P, 'chest', 0, 0, 0.12 * k * sn(u, 6, 0.16));
      R(P, 'hips', 0, 0, 0.08 * k * sn(u, 6, 0.24));
      R(P, 'tail1', 0, 0.5 * k * sn(u, 8));
      ears(P, 0, 0.4 * k * sn(u, 6));
    }],
    ...farmMoves(),
  );
  return { rig: r, clips };
}

const PIG_COATS: Coat[] = [
  // rose, roux (Duroc), noir (gascon)
  { skin: 0xdc9c96, top: 0xf0bcb4, belly: 0xf2c8c0, snout: 0xd28684, hoof: 0x6a4c48, inner: 0xc87a7a },
  { skin: 0x9a5236, top: 0xb86e4a, belly: 0xbc7c5c, snout: 0x8a4a38, hoof: 0x3a2a24, inner: 0x7a3e30 },
  { skin: 0x2e2a2c, top: 0x463e42, belly: 0x4a4244, snout: 0x5a4a4a, hoof: 0x1e1a1a, inner: 0x3a3032 },
];

/**
 * Cochon : tonneau court sur pattes brèves, nuque épaisse, groin en disque aux narines sombres, oreilles tombant sur les
 * yeux, jambons ronds, queue en tire-bouchon ; trottine, fouille du groin, s'ébroue, dort couché
 */
function pig(c: Coat, wild = false): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.06, -0.03);
  r.bone('chest', 'hips', 0, 0.062, 0.03);
  r.bone('ribs', 'chest', 0, 0.062, 0.0);
  r.bone('neck', 'chest', 0, 0.066, 0.058);
  r.bone('head', 'neck', 0, 0.068, 0.072);
  r.bone('jaw', 'head', 0, 0.053, 0.09);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.015, 0.088, 0.078));
  r.bone('tail1', 'hips', 0, 0.074, -0.07);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.02, 0.042, 0.042);
    r.bone(`f${L}2`, `f${L}1`, s * 0.02, 0.022, 0.043);
    r.bone(`h${L}1`, 'hips', s * 0.021, 0.044, -0.045);
    r.bone(`h${L}2`, `h${L}1`, s * 0.021, 0.022, -0.05);
  });

  // corps en tonneau, ventre clair, échine plus claire
  r.add('hips', ell(0.036, 0.034, 0.038), [0, 0.064, -0.04], c.skin, [0, 0, 0], c.top);
  r.add('ribs', ell(0.038, 0.036, 0.05), [0, 0.064, 0.0], c.skin, [0, 0, 0], c.top);
  r.add('chest', ell(0.032, 0.034, 0.03), [0, 0.062, 0.04], c.skin, [0.15, 0, 0], c.top);
  r.add('ribs', ell(0.026, 0.009, 0.044), [0, 0.0365, -0.002], c.belly);
  // nuque épaisse, tête, groin en disque
  r.put('neck', seg([0, 0.062, 0.05], [0, 0.068, 0.074], 0.03, 0.025, 7), c.skin, c.top);
  r.add('head', ell(0.023, 0.023, 0.024), [0, 0.07, 0.082], c.skin, [0, 0, 0], c.top);
  r.put('head', seg([0, 0.065, 0.094], [0, 0.062, 0.111], 0.0125, 0.011, 7), c.skin);
  r.add('head', ell(0.0118, 0.0102, 0.0028), [0, 0.062, 0.1115], c.snout);
  r.both((s) => {
    r.add('head', ell(0.0022, 0.003, 0.0012, 0), [s * 0.0042, 0.062, 0.114], 0x2a1e1e);
    r.add('head', ell(0.0024, 0.0026, 0.0018, 0), [s * 0.0135, 0.078, 0.095], 0x161010, [0, s * 0.5, 0]);
  });
  r.put('jaw', seg([0, 0.053, 0.09], [0, 0.054, 0.103], 0.0075, 0.0052, 5), c.belly);
  // oreilles qui tombent vers l'avant, sur les yeux (le sanglier les a dressées, voir `boar`)
  if (!wild) r.both((s, L) => {
    r.add(`e${L}`, ell(0.011, 0.0028, 0.014), [s * 0.017, 0.09, 0.088], c.skin, [0.55, 0, -s * 0.45], c.top);
    r.add(`e${L}`, ell(0.007, 0.0014, 0.009, 0), [s * 0.0165, 0.0885, 0.089], c.inner, [0.55, 0, -s * 0.45]);
  });
  // queue en tire-bouchon
  r.add('tail1', new THREE.TorusGeometry(0.0045, 0.0015, 4, 9, Math.PI * 1.7), [0, 0.07, -0.076], c.skin, [0, Math.PI / 2, 0]);
  // pattes brèves, jambons ronds, onglons sombres
  r.both((s, L) => {
    const x = s * 0.02, hx = s * 0.021;
    r.add(`f${L}1`, ell(0.013, 0.017, 0.015), [x, 0.05, 0.041], c.skin, [0, 0, 0], c.top);
    r.put(`f${L}1`, seg([x, 0.045, 0.042], [x, 0.022, 0.043], 0.0082, 0.0062), c.skin);
    r.put(`f${L}2`, seg([x, 0.022, 0.043], [x, 0.005, 0.045], 0.0058, 0.005), c.skin);
    r.add(`f${L}2`, ell(0.0056, 0.0042, 0.0064, 0), [x, 0.004, 0.047], c.hoof);
    r.add(`h${L}1`, ell(0.016, 0.022, 0.021), [hx, 0.055, -0.046], c.skin, [0.1, 0, 0], c.top);
    r.put(`h${L}1`, seg([hx, 0.044, -0.047], [hx, 0.022, -0.05], 0.0085, 0.0064), c.skin);
    r.put(`h${L}2`, seg([hx, 0.022, -0.05], [hx, 0.005, -0.048], 0.0058, 0.005), c.skin);
    r.add(`h${L}2`, ell(0.0056, 0.0042, 0.0064, 0), [hx, 0.004, -0.046], c.hoof);
  });

  // trottine en diagonales, galop serré
  const clips = quadClips({
    walk: { dur: 0.55, A: 0.4, L: 0.9, ph: { hL: 0, fR: 0.02, hR: 0.5, fL: 0.52 }, bob: 0.002 },
    run: { dur: 0.34, A: 0.75, L: 1.15, ph: { hL: 0, hR: 0.08, fL: 0.45, fR: 0.53 }, bob: 0.006, rock: 0.12 },
    neck: ['neck'], graze: [0.55], grazeHead: 0.55,
    lie: { drop: 0.03, f: [-1.4, 2.4], h: [-1.0, 2.1] },
    hook: (n, u, P) => {
      // la queue frétille ; à table, le groin fouille de droite et de gauche
      R(P, 'tail1', 0, 0, 0.35 * sn(u, n === 'Gallop' ? 4 : 3));
      if (n === 'Eating') { R(P, 'head', 0.06 * sn(u, 6), 0.18 * sn(u, 3)); M(P, 'head', 0, 0, 0.003 * sn(u, 6)); }
      if (n === 'Walk' || n === 'Gallop') ears(P, 0.15 * sn(u, 2), 0);
    },
  });
  clips.push(
    // s'ébroue : la tête secoue, les oreilles battent
    ['Idle_2', 2, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.1);
      R(P, 'head', 0.05 * k, 0.35 * k * sn(u, 5));
      R(P, 'neck', 0, 0.15 * k * sn(u, 5, 0.06));
      ears(P, 0.3 * k * pos(sn(u, 10)), 0.35 * k * sn(u, 5));
      R(P, 'jaw', 0.12 * k * pos(sn(u, 10)));
      breathe(P, u, 3, 1.4);
    }],
    // renifle le sol en avançant le groin, à petits coups
    ['Idle_3', 3, (u, P) => {
      const k = win(u, 0.05, 0.95, 0.15);
      R(P, 'neck', 0.45 * k); R(P, 'head', 0.4 * k + 0.05 * k * pos(sn(u, 12)), 0.25 * k * sn(u, 1.5));
      R(P, 'fL1', -0.15 * win(u, 0.5, 0.7, 0.06)); R(P, 'fL2', 0.4 * win(u, 0.52, 0.66, 0.05));
      breathe(P, u, 6);
    }],
    ...farmMoves(),
  );
  return { rig: r, clips };
}

const HEN_COATS: Coat[] = [
  // blanche, rousse, fauve clair, noire aux reflets verts
  { f: 0xe8e2d6, top: 0xfcfaf4, breast: 0xf2eee6, neck: 0xfaf6ee, wing: 0xe0dace, tip: 0xc8c0b2, tail: 0xe6e0d4, tailTop: 0xfaf6ee },
  { f: 0x9a4e22, top: 0xc06a32, breast: 0xa85a2c, neck: 0xd08a42, wing: 0x8a4420, tip: 0x5a2c18, tail: 0x2a2220, tailTop: 0x3e3a2a },
  { f: 0xd0b07a, top: 0xe8cc96, breast: 0xdcbc86, neck: 0xecd4a2, wing: 0xc4a46e, tip: 0xa88a5a, tail: 0x8a7048, tailTop: 0xb09468 },
  { f: 0x2a2628, top: 0x3a3638, breast: 0x2e2a2c, neck: 0x34383a, wing: 0x26282a, tip: 0x1a1c1e, tail: 0x1e2826, tailTop: 0x2c3c38 },
];

/**
 * Poule : corps en goutte (bréchet bombé, croupe relevée), camail plus clair sur le cou, crête et barbillons rouges, bec
 * jaune en deux pièces, ailes repliées sur les flancs (os de l'épaule et du bout de l'aile), queue en éventail, cuisses
 * emplumées, pattes jaunes à trois doigts ; marche en avançant la tête par à-coups, court ailes entrouvertes, picore,
 * gratte le sol, s'étire et bat des ailes, dort accroupie la tête dans les plumes
 */
function hen(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const RED = 0xd83a2e, BEAK = 0xe8b040, LEG = 0xe0b048;
  r.bone('hips', null, 0, 0.036, -0.004);
  r.bone('ribs', 'hips', 0, 0.038, 0.006);
  r.bone('neck', 'ribs', 0, 0.048, 0.016);
  r.bone('head', 'neck', 0, 0.064, 0.025);
  r.bone('jaw', 'head', 0, 0.0635, 0.035);
  r.bone('tail1', 'hips', 0, 0.048, -0.022);
  r.both((s, L) => {
    r.bone(`w${L}1`, 'ribs', s * 0.017, 0.05, 0.01);
    r.bone(`w${L}2`, `w${L}1`, s * 0.019, 0.045, -0.012);
    r.bone(`l${L}1`, 'hips', s * 0.009, 0.03, 0.0);
    r.bone(`l${L}2`, `l${L}1`, s * 0.009, 0.016, 0.003);
  });

  // corps : croupe, bréchet bombé et clair, duvet du dessous
  r.add('hips', ell(0.019, 0.02, 0.025), [0, 0.04, -0.008], c.f, [-0.15, 0, 0], c.top);
  r.add('ribs', ell(0.0185, 0.021, 0.019), [0, 0.04, 0.012], c.breast, [-0.35, 0, 0], c.f);
  r.add('hips', ell(0.015, 0.009, 0.018), [0, 0.027, -0.01], c.breast);
  // cou au camail clair, tête, crête dentelée, barbillons, bec en deux pièces, yeux
  r.put('neck', seg([0, 0.046, 0.014], [0, 0.062, 0.024], 0.0108, 0.0076, 7), c.f, c.neck);
  r.add('head', ell(0.0082, 0.0092, 0.0098), [0, 0.067, 0.027], c.neck);
  for (let i = 0; i < 4; i++) r.add('head', ell(0.0016, 0.0042 - Math.abs(i - 1.5) * 0.0006, 0.0032, 0), [0, 0.0765, 0.0205 + i * 0.0042], RED, [0.25 - i * 0.12, 0, 0]);
  r.add('head', new THREE.ConeGeometry(0.0036, 0.0085, 4), [0, 0.0665, 0.0395], BEAK, [Math.PI / 2 + 0.25, 0, 0]);
  r.both((s) => {
    r.add('head', ell(0.0016, 0.0019, 0.0012, 0), [s * 0.0066, 0.0695, 0.0305], 0x1a1210, [0, s * 0.6, 0]);
    r.add('head', ell(0.0018, 0.0016, 0.001, 0), [s * 0.0068, 0.0663, 0.031], RED, [0, s * 0.6, 0]);
  });
  r.add('jaw', new THREE.ConeGeometry(0.0026, 0.0062, 4), [0, 0.0628, 0.0375], BEAK, [Math.PI / 2 + 0.45, 0, 0]);
  r.both((s) => r.add('jaw', ell(0.0022, 0.0042, 0.0026, 0), [s * 0.0018, 0.0575, 0.0335], RED));
  // queue en éventail, plumes relevées
  for (let i = -1; i <= 1; i++) r.add('tail1', ell(0.0035, 0.016, 0.009), [i * 0.004, 0.06, -0.031], c.tail, [-0.55, 0, i * 0.25], c.tailTop);
  // ailes repliées : l'épaule et le bout de l'aile, plus sombre
  r.both((s, L) => {
    r.add(`w${L}1`, ell(0.0052, 0.0135, 0.016), [s * 0.0185, 0.044, 0.003], c.wing, [0.12, 0, s * 0.06], c.f);
    r.add(`w${L}2`, ell(0.0042, 0.009, 0.013), [s * 0.0185, 0.042, -0.016], c.tip, [0.35, 0, s * 0.06], c.wing);
  });
  // cuisses emplumées, pattes jaunes, trois doigts devant et un derrière
  r.both((s, L) => {
    const x = s * 0.009;
    r.add(`l${L}1`, ell(0.007, 0.009, 0.0085), [x, 0.028, 0.0], c.breast);
    r.put(`l${L}1`, seg([x, 0.024, 0.001], [x, 0.016, 0.003], 0.0026, 0.0021, 5), LEG);
    r.put(`l${L}2`, seg([x, 0.016, 0.003], [x, 0.002, 0.002], 0.0021, 0.0017, 5), LEG);
    for (const a of [-0.45, 0, 0.45]) r.put(`l${L}2`, seg([x, 0.0016, 0.002], [x + Math.sin(a) * 0.008, 0.0012, 0.002 + Math.cos(a) * 0.008], 0.0012, 0.0008, 4), LEG);
    r.put(`l${L}2`, seg([x, 0.0016, 0.002], [x, 0.0012, -0.004], 0.0011, 0.0008, 4), LEG);
  });

  /** pas : chaque patte (phase) se porte en avant en se pliant ; la tête avance par à-coups, deux fois par cycle */
  const legs = (P: Pose, u: number, A: number, L: number) => {
    for (const [l, ph] of [['lL', 0], ['lR', 0.5]] as [string, number][]) {
      const w = TAU * (u - ph);
      R(P, l + '1', -A * Math.sin(w) + L * 0.3 * pos(Math.cos(w)));
      R(P, l + '2', -L * pos(Math.cos(w)));
    }
  };
  const wings = (P: Pose, open: number, flap = 0) => {
    R(P, 'wL1', -0.2 * open, 0, open + flap); R(P, 'wR1', -0.2 * open, 0, -open - flap);
    R(P, 'wL2', 0, 0, 0.3 * open); R(P, 'wR2', 0, 0, -0.3 * open);
  };
  const clips: ClipDef[] = [
    ['Walk', 0.6, (u, P) => {
      legs(P, u, 0.5, 0.9);
      R(P, 'hips', 0, 0.05 * sn(u), 0.07 * sn(u));
      M(P, 'hips', 0, -0.0012 * cs(u, 2), 0);
      // la tête reste en place puis se jette en avant
      const jerk = (u * 2) % 1, thrust = jerk < 0.7 ? jerk / 0.7 : 1 - (jerk - 0.7) / 0.3;
      M(P, 'neck', 0, 0, -0.004 + 0.008 * thrust);
      R(P, 'neck', 0.12 * thrust);
      R(P, 'head', -0.1 * thrust);
      R(P, 'tail1', 0.06 * sn(u, 2), 0.08 * sn(u));
    }],
    ['Gallop', 0.34, (u, P) => {
      legs(P, u, 0.8, 1.2);
      R(P, 'hips', 0.3, 0, 0.06 * sn(u));
      M(P, 'hips', 0, 0.003 * pos(sn(u, 2)), 0);
      R(P, 'neck', 0.35); R(P, 'head', -0.25);
      wings(P, 0.45, 0.25 * sn(u, 2));
      R(P, 'tail1', -0.2);
    }],
    ['Idle', 6, (u, P) => {
      breathe(P, u, 4, 1.5);
      // regards par à-coups, d'un œil puis de l'autre
      const look = Math.round(sn(u, 1) * 2) / 2, tilt = Math.round(sn(u, 2, 0.15) * 2) / 2;
      R(P, 'head', 0.1 * tilt, 0.55 * look, 0.25 * tilt);
      R(P, 'neck', -0.05 + 0.05 * tilt, 0.15 * look);
      R(P, 'jaw', 0.25 * blip(u, 0.42, 0.02) + 0.25 * blip(u, 0.46, 0.02));
      R(P, 'tail1', 0, 0.12 * sn(u, 6) * win(u, 0.7, 0.85, 0.03));
      wings(P, 0.08 * win(u, 0.6, 0.66, 0.02));
    }],
    // picore : deux coups de bec au sol, le corps basculé
    ['Eating', 1.2, (u, P) => {
      const peck = Math.pow(pos(sn(u, 2, -0.15)), 0.6);
      R(P, 'hips', 0.3 + 0.12 * peck);
      R(P, 'neck', 0.55 + 0.75 * peck);
      R(P, 'head', 0.25 + 0.35 * peck);
      R(P, 'tail1', -0.2);
      for (const l of ['lL', 'lR']) { R(P, l + '1', -0.25); R(P, l + '2', 0.15); }
    }],
    // accroupie, la tête rentrée dans les plumes du dos
    ['Sleep', 8, (u, P) => {
      breathe(P, u, 2, 1.6);
      M(P, 'hips', 0, -0.012, 0);
      for (const l of ['lL', 'lR']) { R(P, l + '1', 0.9); R(P, l + '2', -1.7); }
      M(P, 'neck', 0, -0.006, -0.008);
      R(P, 'neck', -0.6); R(P, 'head', 0.9, 2.4);
      R(P, 'tail1', 0.2);
    }],
    // se dresse, s'étire et bat des ailes en caquetant
    ['Idle_2', 2.4, (u, P) => {
      const k = win(u, 0.08, 0.9, 0.1), f = win(u, 0.25, 0.75, 0.05);
      R(P, 'hips', -0.3 * k);
      M(P, 'hips', 0, 0.004 * k, 0);
      R(P, 'neck', -0.3 * k); R(P, 'head', 0.2 * k);
      wings(P, 1.1 * f, 0.5 * f * sn(u, 7));
      R(P, 'jaw', 0.35 * f * pos(sn(u, 9)));
      R(P, 'tail1', -0.3 * k);
      breathe(P, u, 4, 2);
    }],
    // gratte le sol de la patte droite, recule d'un pas et regarde
    ['Idle_3', 2.6, (u, P) => {
      const s1 = win(u, 0.05, 0.25, 0.04), s2 = win(u, 0.28, 0.48, 0.04), look = win(u, 0.55, 0.95, 0.06);
      const rake = s1 * sn(u * 5) + s2 * sn(u * 5, 1, 0.3);
      R(P, 'lR1', -0.5 * (s1 + s2) + 0.6 * rake); R(P, 'lR2', -0.6 * (s1 + s2));
      R(P, 'hips', 0.2 * (s1 + s2) + 0.35 * look, 0, 0.06 * (s1 + s2));
      R(P, 'neck', 0.4 * look); R(P, 'head', 0.4 * look, 0.4 * look * sn(u, 2));
      wings(P, 0.12 * (s1 + s2));
    }],
    // coup de bec en avant, ailes entrouvertes
    ['Attack', 0.6, (u, P) => {
      const k = win(u, 0.1, 0.7, 0.1), hit = blip(u, 0.42, 0.12);
      R(P, 'hips', 0.25 * k);
      R(P, 'neck', 0.4 * k + 0.4 * hit); M(P, 'neck', 0, 0, 0.008 * hit);
      R(P, 'head', -0.1 * k);
      wings(P, 0.5 * k);
      R(P, 'jaw', 0.3 * k);
    }],
    // sursaut, ailes ouvertes
    ['Hit', 0.5, (u, P) => {
      const k = Math.sin(Math.PI * u);
      M(P, 'hips', 0, 0.01 * k, 0);
      R(P, 'neck', -0.4 * k); R(P, 'head', 0.2 * k);
      wings(P, 1.0 * k);
      R(P, 'jaw', 0.3 * k);
    }],
    // petit envol : bond en battant des ailes
    ['Jump', 0.8, (u, P) => {
      const up = Math.sin(Math.PI * u);
      M(P, 'hips', 0, 0.022 * up, 0);
      for (const l of ['lL', 'lR']) { R(P, l + '1', 0.6 * up); R(P, l + '2', -1.0 * up); }
      wings(P, 1.0 * up, 0.6 * up * sn(u, 6));
      R(P, 'neck', -0.2 * up);
    }],
  ];
  return { rig: r, clips };
}

// ---------- Lapin ----------

const RABBIT_COATS: Coat[] = [
  // lièvre brun, gris, blanc, brun sombre
  { fur: 0x9a7656, top: 0xb8926c, belly: 0xe8dcc8, tail: 0xf4f0e8, earTip: 0x4e3a2c, inner: 0xd8a8a0 },
  { fur: 0x86827c, top: 0xa8a29a, belly: 0xe2ded6, tail: 0xf4f2ee, earTip: 0x4a4644, inner: 0xd0a4a0 },
  { fur: 0xe4e0d8, top: 0xfaf8f4, belly: 0xf4f0e8, tail: 0xffffff, earTip: 0xd0c8bc, inner: 0xe8b0b0 },
  { fur: 0x64503e, top: 0x80664e, belly: 0xcab8a0, tail: 0xe8e0d4, earTip: 0x3a2c22, inner: 0xb88880 },
];

/**
 * Lapin : croupe ronde, longues pattes arrière repliées dont le pied repose à plat, pattes avant courtes, grands yeux sur
 * les côtés, longues oreilles à bout sombre (chacune sur son os), museau clair au nez rose, queue en pompon ; avance par
 * bonds, détale en grands sauts oreilles couchées, mâchonne, se dresse pour guetter, se lave le museau
 */
function rabbit(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.03, -0.015);
  r.bone('chest', 'hips', 0, 0.032, 0.015);
  r.bone('ribs', 'chest', 0, 0.032, 0.0);
  r.bone('neck', 'chest', 0, 0.042, 0.03);
  r.bone('head', 'neck', 0, 0.05, 0.038);
  r.bone('jaw', 'head', 0, 0.043, 0.05);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.006, 0.062, 0.036));
  r.bone('tail1', 'hips', 0, 0.036, -0.042);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.011, 0.024, 0.024);
    r.bone(`f${L}2`, `f${L}1`, s * 0.011, 0.01, 0.026);
    r.bone(`h${L}1`, 'hips', s * 0.016, 0.03, -0.022);
    r.bone(`h${L}2`, `h${L}1`, s * 0.017, 0.008, -0.036);
  });

  // croupe ronde, dos, poitrail et ventre clairs
  r.add('hips', ell(0.025, 0.026, 0.029), [0, 0.033, -0.02], c.fur, [0, 0, 0], c.top);
  r.add('ribs', ell(0.021, 0.022, 0.026), [0, 0.033, 0.006], c.fur, [0, 0, 0], c.top);
  r.add('chest', ell(0.016, 0.019, 0.015), [0, 0.03, 0.023], c.belly, [0.3, 0, 0], c.fur);
  r.add('ribs', ell(0.017, 0.007, 0.028), [0, 0.014, -0.006], c.belly);
  r.put('neck', seg([0, 0.039, 0.024], [0, 0.048, 0.035], 0.013, 0.011, 7), c.fur, c.top);
  // tête : crâne, joues, museau clair, nez rose, grands yeux
  r.add('head', ell(0.0132, 0.0138, 0.017), [0, 0.052, 0.042], c.fur, [0.15, 0, 0], c.top);
  r.both((s) => r.add('head', ell(0.007, 0.008, 0.009), [s * 0.0072, 0.047, 0.049], c.fur));
  r.add('head', ell(0.0078, 0.0068, 0.0068), [0, 0.0465, 0.0555], c.belly);
  r.add('head', ell(0.0022, 0.0016, 0.0012, 0), [0, 0.049, 0.0618], 0xd88a8a);
  r.both((s) => {
    r.add('head', ell(0.0027, 0.0032, 0.0024, 0), [s * 0.0098, 0.0555, 0.0475], 0x120e0c, [0, s * 0.7, 0]);
    r.add('head', ell(0.0009, 0.0009, 0.0006, 0), [s * 0.0112, 0.0565, 0.0495], 0xf4f0e8);
  });
  r.put('jaw', seg([0, 0.043, 0.05], [0, 0.0425, 0.058], 0.004, 0.0028, 5), c.belly);
  // longues oreilles, bout sombre, intérieur rosé
  r.both((s, L) => {
    r.add(`e${L}`, ell(0.0048, 0.022, 0.0028), [s * 0.0072, 0.08, 0.033], c.fur, [-0.22, 0, -s * 0.12], c.earTip);
    r.add(`e${L}`, ell(0.0028, 0.016, 0.0012, 0), [s * 0.0072, 0.079, 0.0352], c.inner, [-0.22, 0, -s * 0.12]);
  });
  r.add('tail1', ell(0.0082, 0.0082, 0.0072, 0), [0, 0.039, -0.047], c.tail);
  // pattes avant courtes ; arrière : cuisse ronde, long pied à plat
  r.both((s, L) => {
    const x = s * 0.011, hx = s * 0.017;
    r.put(`f${L}1`, seg([x, 0.024, 0.025], [x, 0.01, 0.026], 0.0045, 0.0036, 5), c.fur, c.top);
    r.put(`f${L}2`, seg([x, 0.01, 0.026], [x, 0.002, 0.028], 0.0036, 0.003, 5), c.fur);
    r.add(`f${L}2`, ell(0.0038, 0.0024, 0.005, 0), [x, 0.002, 0.03], c.belly);
    r.add(`h${L}1`, ell(0.0105, 0.016, 0.017), [hx, 0.027, -0.025], c.fur, [0.3, 0, 0], c.top);
    r.put(`h${L}1`, seg([hx, 0.02, -0.03], [hx, 0.008, -0.036], 0.005, 0.0042, 5), c.fur);
    r.put(`h${L}2`, seg([hx, 0.007, -0.037], [hx, 0.0022, -0.01], 0.0042, 0.0034, 5), c.fur);
    r.add(`h${L}2`, ell(0.004, 0.0022, 0.008, 0), [hx, 0.002, -0.014], c.belly);
  });

  /** un bond : les pieds arrière poussent, le corps décrit un arc, les pattes avant se tendent pour l'arrivée */
  const hop = (P: Pose, u: number, H: number, S: number) => {
    const t = Math.min(1, u / 0.62), arc = u < 0.62 ? Math.sin(Math.PI * t) : 0, push = win(u, 0, 0.3, 0.1), land = win(u, 0.5, 0.8, 0.08);
    M(P, 'hips', 0, H * arc, 0);
    R(P, 'hips', -0.25 * S * push + 0.18 * S * land);
    for (const L of ['L', 'R']) {
      R(P, `h${L}1`, 0.7 * S * push - 0.2 * land); R(P, `h${L}2`, -0.6 * S * push);
      R(P, `f${L}1`, -0.6 * S * arc + 0.25 * land); R(P, `f${L}2`, 0.3 * arc);
    }
    R(P, 'neck', 0.12 * S * arc); R(P, 'head', -0.1 * arc);
  };
  const clips: ClipDef[] = [
    ['Walk', 0.55, (u, P) => { hop(P, u, 0.012, 1); ears(P, 0.12 * Math.sin(Math.PI * Math.min(1, u / 0.62)), 0); R(P, 'tail1', -0.3 * win(u, 0, 0.6, 0.1)); }],
    ['Gallop', 0.36, (u, P) => { hop(P, u, 0.024, 1.5); ears(P, 0.9, -0.15); R(P, 'tail1', -0.5); }],
    ['Idle', 6, (u, P) => {
      breathe(P, u, 18, 0.8);
      // le nez frémit, les oreilles tournent chacune de son côté
      R(P, 'head', 0.025 * pos(sn(u, 24)) * win(u, 0.1, 0.45, 0.05), 0.2 * sn(u, 1, 0.3) * win(u, 0.5, 0.95, 0.1));
      R(P, 'jaw', 0.08 * pos(sn(u, 24)) * win(u, 0.1, 0.45, 0.05));
      R(P, 'eL', 0.1 * blip(u, 0.3, 0.06), 0.35 * win(u, 0.55, 0.8, 0.05));
      R(P, 'eR', 0.1 * blip(u, 0.7, 0.06), -0.3 * win(u, 0.2, 0.4, 0.05));
    }],
    // mâchonne, la tête dans l'herbe
    ['Eating', 2.4, (u, P) => {
      breathe(P, u, 12, 0.6);
      R(P, 'neck', 0.5); R(P, 'head', 0.35 + 0.03 * sn(u, 6));
      R(P, 'jaw', 0.14 * pos(sn(u, 12)));
      ears(P, 0.35, -0.12);
      for (const L of ['L', 'R']) R(P, `f${L}1`, 0.15);
    }],
    // en miche, oreilles couchées sur le dos
    ['Sleep', 8, (u, P) => {
      breathe(P, u, 6, 1.2);
      M(P, 'hips', 0, -0.007, 0);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -1.0); R(P, `f${L}2`, 1.4); R(P, `h${L}1`, 0.3); }
      R(P, 'neck', 0.25); R(P, 'head', 0.1);
      ears(P, 1.25, -0.1);
    }],
    // se dresse sur ses pattes arrière pour guetter
    ['Idle_2', 3.2, (u, P) => {
      const k = win(u, 0.1, 0.85, 0.15);
      R(P, 'hips', -0.95 * k);
      M(P, 'hips', 0, 0.006 * k, 0);
      for (const L of ['L', 'R']) { R(P, `h${L}1`, 0.95 * k); R(P, `h${L}2`, -0.1 * k); R(P, `f${L}1`, 0.55 * k); R(P, `f${L}2`, 0.6 * k); }
      R(P, 'neck', 0.35 * k); R(P, 'head', 0.55 * k, 0.4 * k * sn(u, 1.5));
      ears(P, -0.15 * k, -0.08 * k);
      breathe(P, u, 18);
    }],
    // se lave le museau des pattes avant
    ['Idle_3', 2.6, (u, P) => {
      const k = win(u, 0.08, 0.9, 0.12), rub = sn(u, 6);
      R(P, 'hips', -0.35 * k);
      for (const L of ['L', 'R']) { R(P, `f${L}1`, -(1.1 + 0.2 * rub) * k); R(P, `f${L}2`, (0.9 - 0.2 * rub) * k); R(P, `h${L}1`, 0.35 * k); }
      R(P, 'neck', 0.55 * k); R(P, 'head', (0.5 + 0.12 * rub) * k);
      ears(P, 0.4 * k, 0);
    }],
  ];
  return { rig: r, clips };
}

// ---------- Canards et oies ----------

const DUCK_COATS: Coat[] = [
  // cane colvert brun chiné, colvert mâle (tête verte, collier blanc, poitrail brun), canard blanc de ferme
  { f: 0x8a6a4a, top: 0xa8865e, breast: 0x9a7854, belly: 0xb89a74, head: 0x7a5c40, neck: 0x8a6a4a, bill: 0xc8903a, wing: 0x7a5a3e, tip: 0x4a3a2a, spec: 0x3a5ab0, tail: 0x8a6a4a, leg: 0xe08a30 },
  { f: 0xa8a49c, top: 0xc8c4bc, breast: 0x6a3a2a, belly: 0xd8d4cc, head: 0x1e5a3a, neck: 0x1e5a3a, ring: 0xf0f0ea, bill: 0xd8c84a, wing: 0x8a8680, tip: 0x3a3a3a, spec: 0x3a5ab0, tail: 0x2a2a2a, leg: 0xe08a30 },
  { f: 0xeae6de, top: 0xfcfaf6, breast: 0xf4f0e8, belly: 0xe8e4dc, head: 0xf8f6f0, neck: 0xf4f2ec, bill: 0xf0a030, wing: 0xe4e0d6, tip: 0xd0cabe, spec: 0xd8d2c6, tail: 0xf0ece4, leg: 0xf0a030 },
];
const DUCKLING_COATS: Coat[] = [
  { f: 0xecc850, top: 0xf8e080, breast: 0xfae49a, belly: 0xf4dc8a, head: 0xf2d460, neck: 0xf2d460, bill: 0xd88a3a, wing: 0xe8c04a, tip: 0xd8b040, spec: 0xe8c04a, tail: 0xecc850, leg: 0xe89a40 },
];
const GOOSE_COATS: Coat[] = [
  // oie blanche de ferme (bec orange à bouton), crème, oie cendrée
  { f: 0xeae6de, top: 0xfcfaf6, breast: 0xf4f0e8, belly: 0xe8e4dc, head: 0xf8f6f0, neck: 0xf6f4ee, bill: 0xf09030, knob: 0xe07020, wing: 0xe2ded4, tip: 0xd0cabe, spec: 0xdcd6ca, tail: 0xf0ece4, leg: 0xf09a40 },
  { f: 0xe0d8c8, top: 0xf2ecde, breast: 0xece4d4, belly: 0xe2dacc, head: 0xeee8da, neck: 0xece6d8, bill: 0xf09a40, knob: 0xe07a28, wing: 0xd4ccba, tip: 0xbab09e, spec: 0xd0c8b6, tail: 0xe0d8c8, leg: 0xf0a048 },
  { f: 0x847e72, top: 0xa49e92, breast: 0xb4aea2, belly: 0xd8d4cc, head: 0x7a7468, neck: 0x847e72, bill: 0xe8926a, wing: 0x6e685e, tip: 0x4a4640, spec: 0x8a8478, tail: 0x5e5a52, leg: 0xe8a07a },
];

/**
 * Canard, caneton, oie : corps en carène, poitrail bombé, queue relevée, cou (deux os : l'oie l'a long), tête ronde, bec
 * plat en deux pièces (bouton à la base pour l'oie domestique), ailes repliées en deux os (miroir bleu du colvert), pattes
 * orange aux pieds palmés. Le caneton : boule de duvet, grosse tête, moignons d'ailes. Dessinés debout : sur l'eau, la
 * faune les enfonce de `FOWL_FLOAT`. Se dandinent, battent des ailes, barbotent tête en bas, se lissent les plumes,
 * dorment la tête sous l'aile ; l'oie siffle, cou tendu
 */
function fowl(c: Coat, kind: 'duck' | 'duckling' | 'goose'): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const goose = kind === 'goose', chick = kind === 'duckling';
  // cou : base, milieu, tête (l'oie le porte haut)
  const n0: V3 = [0, 0.05, 0.024], n1: V3 = goose ? [0, 0.07, 0.037] : [0, 0.058, 0.028], hd: V3 = goose ? [0, 0.09, 0.035] : [0, 0.066, 0.033];
  r.bone('hips', null, 0, 0.04, -0.01);
  r.bone('ribs', 'hips', 0, 0.042, 0.008);
  r.bone('neck', 'ribs', ...n0);
  r.bone('neck2', 'neck', ...n1);
  r.bone('head', 'neck2', ...hd);
  r.bone('jaw', 'head', 0, hd[1] - 0.003, hd[2] + 0.008);
  r.bone('tail1', 'hips', 0, 0.046, -0.038);
  r.both((s, L) => {
    r.bone(`w${L}1`, 'ribs', s * 0.017, 0.05, 0.01);
    r.bone(`w${L}2`, `w${L}1`, s * 0.018, 0.048, -0.016);
    r.bone(`l${L}1`, 'hips', s * 0.009, 0.03, 0.0);
    r.bone(`l${L}2`, `l${L}1`, s * 0.009, 0.016, 0.002);
  });

  if (chick) {
    // boule de duvet, grosse tête, moignons d'ailes
    r.add('hips', ell(0.02, 0.018, 0.024), [0, 0.042, -0.006], c.f, [0, 0, 0], c.top);
    r.add('ribs', ell(0.017, 0.017, 0.016), [0, 0.041, 0.012], c.breast, [0, 0, 0], c.f);
    r.put('neck', seg([0, 0.048, 0.018], [0, 0.056, 0.024], 0.01, 0.009, 6), c.f, c.top);
    r.add('head', ell(0.0125, 0.0125, 0.0125), [hd[0], hd[1] + 0.002, hd[2] - 0.004], c.head, [0, 0, 0], c.top);
    r.add('head', ell(0.0045, 0.0018, 0.007), [0, hd[1] - 0.001, hd[2] + 0.011], c.bill, [0.1, 0, 0]);
    r.add('jaw', ell(0.004, 0.0014, 0.006, 0), [0, hd[1] - 0.003, hd[2] + 0.010], c.bill, [0.15, 0, 0]);
    r.both((s) => r.add('head', ell(0.0022, 0.0024, 0.0018, 0), [s * 0.0092, hd[1] + 0.004, hd[2] + 0.003], 0x161210, [0, s * 0.6, 0]));
    r.add('tail1', ell(0.006, 0.005, 0.006, 0), [0, 0.046, -0.03], c.tail);
    r.both((s, L) => {
      r.add(`w${L}1`, ell(0.0045, 0.008, 0.009), [s * 0.019, 0.045, 0.002], c.wing, [0, 0, 0], c.f);
      r.add(`w${L}2`, ell(0.003, 0.004, 0.005, 0), [s * 0.019, 0.046, -0.008], c.tip);
    });
  } else {
    // carène, poitrail bombé, dessous clair
    r.add('hips', ell(0.022, 0.019, 0.036), [0, 0.042, -0.006], c.f, [0, 0, 0], c.top);
    r.add('ribs', ell(0.02, 0.02, 0.02), [0, 0.041, 0.018], c.breast, [-0.2, 0, 0], c.f);
    r.add('hips', ell(0.018, 0.007, 0.03), [0, 0.027, -0.004], c.belly);
    r.add('tail1', ell(0.0095, 0.0055, 0.015), [0, 0.049, -0.046], c.tail, [-0.45, 0, 0]);
    // cou et tête ; collier blanc du colvert
    r.put('neck', seg([0, 0.046, 0.021], n1, goose ? 0.0105 : 0.0098, goose ? 0.0082 : 0.0086, 7), c.neck, c.neck);
    r.put('neck2', seg(n1, hd, goose ? 0.0082 : 0.0086, goose ? 0.0072 : 0.008, 7), c.neck, c.head);
    if (c.ring) r.put('neck', seg([0, 0.051, 0.024], [0, 0.0535, 0.0255], 0.0102, 0.0098, 7), c.ring);
    r.add('head', ell(goose ? 0.0092 : 0.0102, goose ? 0.0098 : 0.0102, goose ? 0.0135 : 0.0128), [0, hd[1] + 0.001, hd[2] + 0.001], c.head);
    // bec plat (supérieur sur la tête, inférieur sur la mâchoire), bouton de l'oie domestique
    const bz = hd[2] + (goose ? 0.018 : 0.017);
    r.add('head', ell(goose ? 0.0055 : 0.0062, 0.0026, goose ? 0.0105 : 0.011), [0, hd[1] - 0.0015, bz], c.bill, [0.18, 0, 0]);
    r.add('jaw', ell(goose ? 0.005 : 0.0056, 0.0018, goose ? 0.0095 : 0.01, 0), [0, hd[1] - 0.0042, bz - 0.001], c.bill, [0.22, 0, 0]);
    if (c.knob) r.add('head', ell(0.0036, 0.0038, 0.0034, 0), [0, hd[1] + 0.002, hd[2] + 0.0105], c.knob);
    r.both((s) => r.add('head', ell(0.0018, 0.002, 0.0015, 0), [s * (goose ? 0.0078 : 0.0088), hd[1] + 0.0035, hd[2] + 0.004], 0x161210, [0, s * 0.6, 0]));
    // ailes repliées : épaule (miroir) et rémiges sombres croisées sur la queue
    r.both((s, L) => {
      r.add(`w${L}1`, ell(0.0058, 0.0125, 0.024), [s * 0.0195, 0.046, -0.004], c.wing, [0.08, 0, s * 0.05], c.top);
      r.add(`w${L}1`, ell(0.0014, 0.0035, 0.0062, 0), [s * 0.025, 0.045, -0.013], c.spec);
      r.add(`w${L}2`, ell(0.0042, 0.0075, 0.015), [s * 0.0155, 0.05, -0.032], c.tip, [0.25, 0, s * 0.12], c.wing);
    });
  }
  // pattes orange, pieds palmés (sous l'eau pour les canards qui nagent)
  r.both((s, L) => {
    const x = s * 0.009;
    r.put(`l${L}1`, seg([x, 0.03, 0.0], [x, 0.016, 0.002], 0.0028, 0.0022, 5), c.leg);
    r.put(`l${L}2`, seg([x, 0.016, 0.002], [x, 0.002, 0.002], 0.0022, 0.0018, 5), c.leg);
    r.add(`l${L}2`, ell(0.0058, 0.0012, 0.0082, 0), [x, 0.0015, 0.0075], c.leg);
  });

  const legs = (P: Pose, u: number, A: number, L: number) => {
    for (const [l, ph] of [['lL', 0], ['lR', 0.5]] as [string, number][]) {
      const w = TAU * (u - ph);
      R(P, l + '1', -A * Math.sin(w) + L * 0.3 * pos(Math.cos(w)));
      R(P, l + '2', -L * pos(Math.cos(w)));
    }
  };
  const wings = (P: Pose, open: number, flap = 0) => {
    R(P, 'wL1', -0.2 * open, 0, open + flap); R(P, 'wR1', -0.2 * open, 0, -open - flap);
    R(P, 'wL2', 0, 0, 0.35 * open); R(P, 'wR2', 0, 0, -0.35 * open);
  };
  const neck = (P: Pose, a: number, b: number, h: number, y = 0) => { R(P, 'neck', a, y * 0.4); R(P, 'neck2', b, y * 0.4); R(P, 'head', h, y * 0.3); };
  const clips: ClipDef[] = [
    // se dandine (sur l'eau : les pieds pagaient, le corps roule à peine)
    ['Walk', chick ? 0.36 : 0.56, (u, P) => {
      legs(P, u, 0.55, 0.8);
      R(P, 'hips', 0, 0.04 * sn(u), 0.1 * sn(u));
      M(P, 'hips', 0, -0.0015 * cs(u, 2), 0);
      neck(P, 0.04 * sn(u, 2), -0.03 * sn(u, 2), 0, 0.1 * sn(u));
      R(P, 'tail1', 0, 0.15 * sn(u));
    }],
    ['Gallop', chick ? 0.26 : 0.34, (u, P) => {
      legs(P, u, 0.85, 1.1);
      R(P, 'hips', 0.2, 0, 0.12 * sn(u));
      neck(P, 0.3, 0.2, -0.3);
      wings(P, 0.55, 0.35 * sn(u, 2));
      R(P, 'tail1', -0.2);
    }],
    ['Idle', 6, (u, P) => {
      breathe(P, u, 4, 1.2);
      const look = Math.round(sn(u, 1) * 2) / 2;
      neck(P, 0.03 * sn(u, 2), 0, 0.08 * sn(u, 2, 0.2), 0.6 * look);
      // la queue frétille
      R(P, 'tail1', 0, 0.45 * sn(u, 10) * win(u, 0.62, 0.74, 0.03));
      R(P, 'jaw', 0.25 * (blip(u, 0.3, 0.02) + blip(u, 0.34, 0.02)));
    }],
    // barbote ou broute : le bec au sol, il fouille
    ['Eating', 2, (u, P) => {
      breathe(P, u, 4);
      R(P, 'hips', 0.25);
      neck(P, 0.75 + 0.06 * sn(u, 4), goose ? 0.7 : 0.45, 0.35 + 0.08 * pos(sn(u, 8)), 0.25 * sn(u));
      R(P, 'jaw', 0.18 * pos(sn(u, 8)));
      R(P, 'tail1', -0.35, 0.2 * sn(u, 3));
    }],
    // assis, la tête tournée sur le dos, le bec sous l'aile
    ['Sleep', 8, (u, P) => {
      breathe(P, u, 2, 1.6);
      M(P, 'hips', 0, -0.012, 0);
      for (const l of ['lL', 'lR']) { R(P, l + '1', 0.9); R(P, l + '2', -1.7); }
      R(P, 'neck', -0.9, 1.2); R(P, 'neck2', -0.6, 1.2); R(P, 'head', 0.6, 0.9);
    }],
    // se dresse et bat des ailes
    ['Idle_2', 2.2, (u, P) => {
      const k = win(u, 0.08, 0.9, 0.1), f = win(u, 0.22, 0.78, 0.05);
      R(P, 'hips', -0.45 * k);
      M(P, 'hips', 0, 0.005 * k, 0);
      neck(P, -0.3 * k, -0.15 * k, 0.3 * k);
      wings(P, 1.25 * f, 0.55 * f * sn(u, 6));
      R(P, 'tail1', -0.4 * k);
      R(P, 'jaw', 0.3 * f * pos(sn(u, 6)));
    }],
    // se lisse les plumes : le bec fouille sous l'aile, d'un côté puis de l'autre ; le canard sur l'eau s'y retourne aussi
    ['Idle_3', 3.4, (u, P) => {
      const a = win(u, 0.05, 0.45, 0.08), b = win(u, 0.55, 0.95, 0.08), nib = 0.08 * pos(sn(u, 14));
      neck(P, -0.15 * (a + b), 0.35 * (a + b), 0.6 * (a + b) + nib, 1.9 * a - 1.9 * b);
      R(P, 'wL1', 0, 0, 0.25 * a); R(P, 'wR1', 0, 0, -0.25 * b);
      R(P, 'jaw', 0.15 * (a + b) * pos(sn(u, 14)));
      R(P, 'tail1', 0, 0.3 * sn(u, 6) * win(u, 0.46, 0.54, 0.02));
    }],
  ];
  if (goose) clips.push(
    // siffle : cou tendu au ras du sol, bec ouvert, ailes entrouvertes
    ['Attack', 1.4, (u, P) => {
      const k = win(u, 0.05, 0.9, 0.12);
      R(P, 'hips', 0.2 * k);
      neck(P, 1.0 * k, -0.55 * k, -0.35 * k, 0.12 * k * sn(u, 3));
      R(P, 'jaw', 0.35 * k + 0.05 * k * sn(u, 20));
      wings(P, 0.55 * k, 0.08 * k * sn(u, 5));
    }],
  );
  return { rig: r, clips };
}

/** Hauteur dont un canard (ou un caneton) à l'échelle 1 s'enfonce dans l'eau : le dessous du corps sous la surface */
export const FOWL_FLOAT = 0.03;

// ---------- Grenouille ----------

const FROG_COATS: Coat[] = [
  // verte, rousse (grenouille rousse), vert olive tachetée
  { back: 0x4e8a3a, top: 0x6aa84a, belly: 0xe8e0b0, spot: 0x2e5a26, throat: 0xf0e8c0, hand: 0x5a8a40 },
  { back: 0x8a5e3a, top: 0xa87a4e, belly: 0xe8d8b8, spot: 0x4a3020, throat: 0xf0e2c6, hand: 0x8a6444 },
  { back: 0x6a7a3a, top: 0x8a9a4e, belly: 0xe4dcae, spot: 0x34401e, throat: 0xece4bc, hand: 0x6a7a42 },
];

/**
 * Grenouille : corps aplati qui s'affine vers la croupe, tête large au museau rond, gros yeux saillants à l'iris doré,
 * dos taché, ventre et gorge clairs (le sac vocal sur son os), pattes avant courtes, pattes arrière repliées en Z (cuisse,
 * jambe, long pied palmé) ; avance par bonds, saute loin, gonfle la gorge, coasse sac gonflé, gobe d'un coup de langue
 */
function frog(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.016, -0.012);
  r.bone('chest', 'hips', 0, 0.018, 0.008);
  r.bone('ribs', 'chest', 0, 0.018, 0.0);
  r.bone('head', 'chest', 0, 0.022, 0.02);
  r.bone('jaw', 'head', 0, 0.017, 0.016);
  r.bone('sac', 'jaw', 0, 0.013, 0.028);
  r.bone('tongue', 'jaw', 0, 0.0172, 0.024);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.012, 0.014, 0.018);
    r.bone(`f${L}2`, `f${L}1`, s * 0.016, 0.008, 0.022);
    r.bone(`h${L}1`, 'hips', s * 0.01, 0.014, -0.02);
    r.bone(`h${L}2`, `h${L}1`, s * 0.027, 0.01, -0.006);
  });

  // corps aplati, ventre clair, taches du dos
  r.add('hips', ell(0.0155, 0.0105, 0.018), [0, 0.016, -0.014], c.back, [0.2, 0, 0], c.top);
  r.add('ribs', ell(0.0172, 0.0115, 0.016), [0, 0.0185, 0.005], c.back, [0, 0, 0], c.top);
  r.add('ribs', ell(0.014, 0.004, 0.02), [0, 0.0095, -0.002], c.belly);
  const rnd = mulberry32(31);
  for (let i = 0; i < 7; i++) {
    const { at, rot } = onEll([0, 0.0175, -0.004], [0.0158, 0.0105, 0.021], 0.55 + rnd() * 0.8, (rnd() * 2 - 1) * 2.4, -0.0006);
    r.add(at[2] < -0.006 ? 'hips' : 'ribs', ell(0.0032 + rnd() * 0.002, 0.0009, 0.0032 + rnd() * 0.002, 0), at, c.spot, rot);
  }
  // tête large et plate, yeux saillants dorés à pupille noire
  r.add('head', ell(0.0165, 0.0088, 0.0145), [0, 0.0225, 0.025], c.back, [0.1, 0, 0], c.top);
  r.both((s) => {
    r.add('head', ell(0.0058, 0.0058, 0.0058), [s * 0.0098, 0.0292, 0.026], c.top);
    r.add('head', ell(0.0044, 0.0042, 0.0034, 1), [s * 0.0118, 0.0302, 0.0285], 0xd8a838, [0, s * 0.6, 0]);
    r.add('head', ell(0.0028, 0.0016, 0.0016, 0), [s * 0.0126, 0.0304, 0.031], 0x0e0c0a, [0, s * 0.6, 0]);
    r.add('head', ell(0.0006, 0.0006, 0.0005, 0), [0 + s * 0.0035, 0.0255, 0.0388], 0x1a1a14);
  });
  r.add('jaw', ell(0.0148, 0.0036, 0.0128), [0, 0.0168, 0.0262], c.belly);
  r.add('sac', ell(0.0078, 0.0048, 0.0068), [0, 0.0132, 0.03], c.throat);
  r.put('tongue', seg([0, 0.0172, 0.024], [0, 0.0172, 0.032], 0.0022, 0.0028, 4), 0xd8707a);
  // pattes avant courtes ; arrière repliées en Z, long pied palmé
  r.both((s, L) => {
    r.put(`f${L}1`, seg([s * 0.012, 0.014, 0.018], [s * 0.016, 0.008, 0.022], 0.0032, 0.0027, 5), c.back, c.top);
    r.put(`f${L}2`, seg([s * 0.016, 0.008, 0.022], [s * 0.015, 0.002, 0.026], 0.0026, 0.0022, 5), c.hand);
    r.add(`f${L}2`, ell(0.0045, 0.001, 0.0045, 0), [s * 0.015, 0.0015, 0.028], c.hand);
    r.put(`h${L}1`, seg([s * 0.01, 0.014, -0.02], [s * 0.027, 0.01, -0.006], 0.0058, 0.0042, 6), c.back, c.top);
    r.put(`h${L}2`, seg([s * 0.027, 0.01, -0.006], [s * 0.019, 0.0045, -0.029], 0.0041, 0.0031, 5), c.back, c.top);
    r.put(`h${L}2`, seg([s * 0.019, 0.0035, -0.029], [s * 0.028, 0.0018, -0.008], 0.0026, 0.0018, 4), c.hand);
    r.add(`h${L}2`, ell(0.0062, 0.001, 0.0068, 0), [s * 0.029, 0.0014, -0.006], c.hand);
  });

  /** bond : les pattes arrière se détendent, le corps décrit un arc nez levé, les pattes avant se tendent pour l'arrivée */
  const leap = (P: Pose, u: number, H: number, S: number) => {
    const t = Math.min(1, u / 0.6), arc = u < 0.6 ? Math.sin(Math.PI * t) : 0, push = win(u, 0, 0.35, 0.1), land = win(u, 0.5, 0.75, 0.08);
    M(P, 'hips', 0, H * arc, 0);
    R(P, 'hips', -0.4 * S * push + 0.15 * land);
    for (const [L, s] of [['L', 1], ['R', -1]] as [string, number][]) {
      R(P, `h${L}1`, 1.3 * S * push, -s * 0.5 * S * push); R(P, `h${L}2`, 0.5 * S * push, -s * 0.6 * S * push);
      R(P, `f${L}1`, -0.7 * arc + 0.2 * land);
    }
    R(P, 'head', 0.15 * arc);
  };
  const croak = (P: Pose, k: number) => { S(P, 'sac', 1 + 1.2 * k, 1 + 1.4 * k, 1 + 0.9 * k); R(P, 'head', -0.12 * k); };
  const clips: ClipDef[] = [
    ['Walk', 0.55, (u, P) => leap(P, u, 0.012, 1)],
    ['Jump', 0.55, (u, P) => leap(P, u, 0.012, 1)],
    ['Gallop', 0.5, (u, P) => leap(P, u, 0.03, 1.4)],
    // la gorge bat, de temps en temps un coup d'œil
    ['Idle', 5, (u, P) => {
      S(P, 'sac', 1 + 0.18 * pos(sn(u, 14)), 1 + 0.3 * pos(sn(u, 14)), 1);
      breathe(P, u, 4, 0.6);
      R(P, 'chest', 0, 0.12 * win(u, 0.55, 0.85, 0.08));
    }],
    // gobe un insecte d'un coup de langue
    ['Eating', 1.4, (u, P) => {
      const k = blip(u, 0.35, 0.1);
      R(P, 'jaw', 0.5 * k);
      S(P, 'tongue', 1, 1, 1 + 4.5 * k);
      R(P, 'head', -0.15 * k);
      M(P, 'hips', 0, 0, 0.003 * k);
    }],
    // aplatie, les yeux mi-clos
    ['Sleep', 8, (u, P) => {
      M(P, 'hips', 0, -0.002, 0);
      R(P, 'head', 0.08);
      breathe(P, u, 2, 0.8);
    }],
    // coasse : le sac vocal se gonfle et se vide trois fois
    ['Idle_2', 2.4, (u, P) => {
      const k = win(u, 0.05, 0.95, 0.06) * pos(sn(u, 3, -0.08));
      croak(P, k);
      breathe(P, u, 3, 1.5);
    }],
    // se tourne d'un petit bond sur place
    ['Idle_3', 1.6, (u, P) => {
      const k = win(u, 0.15, 0.6, 0.1);
      M(P, 'hips', 0, 0.006 * k, 0);
      R(P, 'hips', -0.2 * k, 0.6 * smooth((u - 0.15) / 0.45));
      for (const L of ['L', 'R']) R(P, `h${L}1`, 0.5 * k);
    }],
  ];
  return { rig: r, clips };
}

// ---------- Bouquetin ----------

const IBEX_COATS: Coat[] = [
  // brun-gris, fauve clair, mâle sombre
  { coat: 0x7e705e, top: 0x9c8c74, belly: 0xe0d6c4, dark: 0x3e342a, muzzle: 0x5e5244, leg: 0x4e4236, hoof: 0x26201c, horn: 0x7a6a56, hornTop: 0xa89880 },
  { coat: 0x968670, top: 0xb0a088, belly: 0xe8e0d0, dark: 0x4a4034, muzzle: 0x76685a, leg: 0x5c5044, hoof: 0x2a2420, horn: 0x84745e, hornTop: 0xb4a48a },
  { coat: 0x625646, top: 0x7c6e5a, belly: 0xccc0ac, dark: 0x2a241e, muzzle: 0x4a4036, leg: 0x3a3028, hoof: 0x1e1a16, horn: 0x6a5c4a, hornTop: 0x9a8a72 },
];

/**
 * Bouquetin : chèvre trapue des hauts pâturages, poitrail profond, raie sombre sur l'échine, ventre clair, pattes sombres
 * et sabots durs, courte barbiche, grandes cornes noueuses arquées vers l'arrière ; marche d'un pas sûr, bondit, broute,
 * bêle tête haute, se gratte le dos de la pointe des cornes, charge tête baissée
 */
function ibex(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  r.bone('hips', null, 0, 0.12, -0.045);
  r.bone('chest', 'hips', 0, 0.124, 0.035);
  r.bone('ribs', 'chest', 0, 0.124, 0.0);
  r.bone('neck', 'chest', 0, 0.135, 0.062);
  r.bone('head', 'neck', 0, 0.165, 0.086);
  r.bone('jaw', 'head', 0, 0.152, 0.108);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.012, 0.174, 0.088));
  r.bone('tail1', 'hips', 0, 0.138, -0.09);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.02, 0.1, 0.05);
    r.bone(`f${L}2`, `f${L}1`, s * 0.02, 0.052, 0.052);
    r.bone(`h${L}1`, 'hips', s * 0.022, 0.105, -0.06);
    r.bone(`h${L}2`, `h${L}1`, s * 0.022, 0.055, -0.07);
  });

  // corps trapu, poitrail profond, ventre clair, raie sombre de l'échine
  r.add('hips', ell(0.033, 0.036, 0.04), [0, 0.126, -0.05], c.coat, [0, 0, 0], c.top);
  r.add('ribs', ell(0.036, 0.042, 0.05), [0, 0.124, 0.0], c.coat, [0, 0, 0], c.top);
  r.add('chest', ell(0.03, 0.04, 0.03), [0, 0.12, 0.045], c.coat, [0.2, 0, 0], c.top);
  r.add('ribs', ell(0.026, 0.009, 0.048), [0, 0.09, -0.006], c.belly);
  r.add('ribs', ell(0.012, 0.0035, 0.04), [0, 0.1635, -0.014], c.dark);
  r.add('hips', ell(0.01, 0.003, 0.03), [0, 0.1595, -0.052], c.dark, [-0.08, 0, 0]);
  r.put('neck', seg([0, 0.128, 0.054], [0, 0.16, 0.084], 0.021, 0.015, 7), c.coat, c.top);
  // tête : chanfrein, mufle, barbiche, yeux
  r.add('head', ell(0.0135, 0.016, 0.026), [0, 0.165, 0.1], c.coat, [0.65, 0, 0], c.top);
  r.add('head', ell(0.0095, 0.0105, 0.012), [0, 0.152, 0.118], c.muzzle);
  r.add('head', ell(0.0042, 0.003, 0.0022, 0), [0, 0.1525, 0.1295], 0x1a1614);
  r.both((s) => r.add('head', ell(0.0028, 0.0032, 0.0022, 0), [s * 0.0118, 0.169, 0.102], 0x1a120c, [0, s * 0.6, 0]));
  r.add('jaw', new THREE.ConeGeometry(0.0048, 0.018, 4), [0, 0.139, 0.108], c.dark, [Math.PI - 0.25, 0, 0]);
  // cornes noueuses arquées vers l'arrière
  r.both((s) => {
    const pts: V3[] = [[s * 0.0068, 0.179, 0.094], [s * 0.0085, 0.2, 0.09], [s * 0.011, 0.217, 0.074], [s * 0.0135, 0.224, 0.052], [s * 0.016, 0.219, 0.032]];
    const rad = [0.0078, 0.0066, 0.0052, 0.0036, 0.0016];
    for (let i = 0; i < 4; i++) {
      r.put('head', seg(pts[i], pts[i + 1], rad[i], rad[i + 1], 5), c.horn, c.hornTop);
      const m = along(pts[i], pts[i + 1], 0.5);
      r.add('head', ell(rad[i] * 1.05, 0.0012, 0.0016, 0), [m[0], m[1], m[2] + 0.001], c.hornTop, [0.5 + i * 0.5, 0, 0]);
    }
  });
  r.both((s, L) => r.add(`e${L}`, ell(0.0055, 0.0035, 0.011), [s * 0.0165, 0.174, 0.088], c.coat, [0.2, -s * 0.8, -s * 0.3], c.top));
  r.add('tail1', ell(0.006, 0.013, 0.006), [0, 0.13, -0.094], c.dark, [0.4, 0, 0]);
  // pattes : épaules et cuisses fournies, canons sombres, sabots
  r.both((s, L) => {
    const x = s * 0.02, hx = s * 0.022;
    r.add(`f${L}1`, ell(0.015, 0.028, 0.02), [x, 0.104, 0.048], c.coat, [0, 0, 0], c.top);
    r.put(`f${L}1`, seg([x, 0.09, 0.05], [x, 0.052, 0.052], 0.0085, 0.0065), c.coat);
    r.put(`f${L}2`, seg([x, 0.052, 0.052], [x, 0.008, 0.054], 0.006, 0.0052), c.leg);
    r.add(`f${L}2`, ell(0.0062, 0.005, 0.0075, 0), [x, 0.005, 0.057], c.hoof);
    r.add(`h${L}1`, ell(0.016, 0.031, 0.024), [hx, 0.112, -0.058], c.coat, [0.15, 0, 0], c.top);
    r.put(`h${L}1`, seg([hx, 0.096, -0.062], [hx, 0.055, -0.07], 0.0088, 0.0064), c.coat);
    r.put(`h${L}2`, seg([hx, 0.055, -0.07], [hx, 0.008, -0.064], 0.006, 0.0052), c.leg);
    r.add(`h${L}2`, ell(0.0062, 0.005, 0.0075, 0), [hx, 0.005, -0.061], c.hoof);
  });

  const clips = quadClips({
    walk: { dur: 0.8, A: 0.36, L: 0.85, ph: { hL: 0, fL: 0.25, hR: 0.5, fR: 0.75 }, bob: 0.003 },
    run: { dur: 0.44, A: 0.8, L: 1.2, ph: { hL: 0, hR: 0.06, fL: 0.44, fR: 0.5 }, bob: 0.014, rock: 0.2 },
    neck: ['neck'], graze: [1.0], grazeHead: 0.4,
    lie: { drop: 0.072, f: [-1.4, 2.4], h: [-1.0, 2.2] },
  });
  clips.push(
    // bêle tête haute, en scrutant la pente
    ['Idle_2', 3.2, (u, P) => {
      const k = win(u, 0.08, 0.9, 0.12), b = win(u, 0.35, 0.65, 0.05);
      R(P, 'neck', -0.3 * k, 0.4 * k * sn(u, 1)); R(P, 'head', -0.1 * k, 0.3 * k * sn(u, 1, 0.1));
      R(P, 'jaw', 0.25 * b + 0.05 * b * sn(u, 14));
      ears(P, -0.2 * k, 0.2 * b);
      breathe(P, u, 3, 1 + b);
    }],
    // se gratte le dos de la pointe des cornes
    ['Idle_3', 3, (u, P) => {
      const k = win(u, 0.1, 0.9, 0.12), rub = sn(u, 5);
      R(P, 'neck', -0.55 * k, 1.1 * k); R(P, 'head', (-0.6 + 0.12 * rub) * k, 0.6 * k);
      R(P, 'chest', 0, 0.2 * k);
      R(P, 'hR1', 0.15 * k);
    }],
    ...farmMoves(),
  );
  return { rig: r, clips };
}

// ---------- Cerf blanc (chasse légendaire) ----------

const STAG_COATS: Coat[] = [
  // robe blanche à peine crème, dos nacré, bois dorés
  { fur: 0xeeebe2, top: 0xfaf8f1, belly: 0xffffff, muzzle: 0xd9d2c4, nose: 0x3a302c, leg: 0xe4dfd4, hoof: 0x4e4238, antler: 0xe2c98a, tip: 0xfff1c4, eye: 0x1a1412 },
];

/**
 * Le cerf blanc légendaire : un grand cerf élancé, robe blanche au dos nacré, poitrail profond et collier de poils sur le
 * cou, longues pattes fines aux sabots sombres, tête fine au mufle gris, grandes oreilles, et des bois immenses, dorés, plus
 * larges que son corps : merrain qui monte en lyre, andouiller d'œil, de bois et chevillure, puis une couronne de pointes au
 * sommet. Marche tête haute, bondit, broute, brame cou tendu ; couché, il replie ses pattes
 */
function whitestag(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig();
  const n0: V3 = [0, 0.2, 0.07], n1: V3 = [0, 0.262, 0.112];
  r.bone('hips', null, 0, 0.17, -0.05);
  r.bone('chest', 'hips', 0, 0.175, 0.03);
  r.bone('ribs', 'chest', 0, 0.175, 0.03);
  r.bone('neck', 'chest', ...n0);
  r.bone('head', 'neck', ...n1);
  r.bone('jaw', 'head', 0, 0.252, 0.15);
  r.both((s, L) => r.bone(`e${L}`, 'head', s * 0.016, 0.282, 0.112));
  r.bone('tail1', 'hips', 0, 0.188, -0.1);
  r.both((s, L) => {
    r.bone(`f${L}1`, 'chest', s * 0.022, 0.158, 0.058);
    r.bone(`f${L}2`, `f${L}1`, s * 0.022, 0.085, 0.06);
    r.bone(`h${L}1`, 'hips', s * 0.024, 0.165, -0.07);
    r.bone(`h${L}2`, `h${L}1`, s * 0.024, 0.085, -0.082);
  });

  // corps élancé : croupe ronde, poitrail profond, ventre blanc relevé, dos nacré
  r.add('hips', ell(0.03, 0.034, 0.048), [0, 0.172, -0.05], c.fur, [0, 0, 0], c.top);
  r.add('ribs', ell(0.032, 0.04, 0.056), [0, 0.172, 0.012], c.fur, [0, 0, 0], c.top);
  r.add('ribs', ell(0.022, 0.012, 0.05), [0, 0.138, -0.004], c.belly);
  r.add('chest', ell(0.027, 0.036, 0.03), [0, 0.18, 0.05], c.fur, [0.25, 0, 0], c.top);
  // cou long et fier, collier de poils sous la gorge
  r.put('neck', seg(n0, n1, 0.02, 0.014, 7), c.fur, c.top);
  r.add('neck', ell(0.021, 0.026, 0.02), [0, 0.2, 0.082], c.belly, [0.5, 0, 0]);
  for (let i = 0; i < 5; i++) r.put('neck', seg([(i - 2) * 0.005, 0.2 - i * 0.002, 0.092], [(i - 2) * 0.006, 0.178 - i * 0.002, 0.096], 0.005, 0.001, 4), c.belly);
  // tête fine, mufle gris, truffe sombre, yeux
  r.add('head', ell(0.015, 0.016, 0.022), [0, 0.272, 0.118], c.fur, [0.3, 0, 0], c.top);
  r.add('head', ell(0.01, 0.011, 0.022), [0, 0.258, 0.145], c.muzzle, [0.45, 0, 0]);
  r.add('head', ell(0.006, 0.004, 0.004, 0), [0, 0.252, 0.164], c.nose);
  r.both((s) => r.add('head', ell(0.0034, 0.004, 0.003, 0), [s * 0.013, 0.274, 0.128], c.eye, [0, s * 0.5, 0]));
  r.add('jaw', ell(0.008, 0.004, 0.014, 0), [0, 0.246, 0.152], c.muzzle);
  // grandes oreilles
  r.both((s, L) => r.add(`e${L}`, ell(0.007, 0.014, 0.004, 0), [s * 0.026, 0.288, 0.108], c.fur, [0, 0, -s * 0.85], c.top));
  // les bois immenses : le merrain monte en lyre, s'écarte, revient vers l'avant ; andouillers sur l'avant, couronne au sommet
  r.both((s) => {
    const beam: V3[] = [[s * 0.01, 0.284, 0.118], [s * 0.034, 0.322, 0.106], [s * 0.07, 0.364, 0.086], [s * 0.098, 0.41, 0.068], [s * 0.11, 0.456, 0.062], [s * 0.104, 0.498, 0.072], [s * 0.086, 0.53, 0.09]];
    const rad = [0.0095, 0.0085, 0.0076, 0.0066, 0.0056, 0.0045, 0.0026];
    for (let i = 0; i + 1 < beam.length; i++) r.put('head', seg(beam[i], beam[i + 1], rad[i], rad[i + 1], 5), c.antler, i > 3 ? c.tip : undefined);
    // la meule, à la base
    r.add('head', ell(0.011, 0.006, 0.011, 0), beam[0], c.antler);
    // andouillers : vers l'avant et vers le haut, le long du merrain (d'œil, de bois, chevillure, puis trois pointes)
    const tines: [number, V3, number][] = [
      [0.15, [s * 0.008, 0.024, 0.046], 0.0052], [0.3, [s * 0.014, 0.032, 0.044], 0.005], [0.48, [s * 0.02, 0.04, 0.036], 0.0046],
      [0.64, [s * 0.032, 0.04, 0.026], 0.0042], [0.76, [s * 0.008, 0.044, 0.032], 0.0038], [0.88, [-s * 0.014, 0.036, 0.034], 0.0034],
    ];
    for (const [t, d, rt] of tines) {
      const k = t * (beam.length - 1), i = Math.min(beam.length - 2, Math.floor(k)), b = along(beam[i], beam[i + 1], k - i);
      const tip: V3 = [b[0] + d[0], b[1] + d[1], b[2] + d[2]], mid: V3 = [b[0] + d[0] * 0.5, b[1] + d[1] * 0.55 - 0.002, b[2] + d[2] * 0.5];
      r.put('head', seg(b, mid, rt, rt * 0.75, 4), c.antler);
      r.put('head', seg(mid, tip, rt * 0.75, 0.0006, 4), c.tip);
    }
    // la couronne : trois pointes en éventail au bout du merrain
    const top = beam[beam.length - 1];
    for (const [dx, dz] of [[0.02, 0.0], [0.005, 0.022], [-0.014, 0.014]]) r.put('head', seg(top, [top[0] + s * dx, top[1] + 0.036, top[2] + dz], 0.003, 0.0008, 4), c.tip);
  });
  // la queue courte, blanche
  r.add('tail1', ell(0.006, 0.012, 0.005, 0), [0, 0.178, -0.103], c.belly, [0.3, 0, 0]);
  // longues pattes fines : épaules et cuisses, canons clairs, sabots sombres
  r.both((s, L) => {
    const x = s * 0.022, hx = s * 0.024;
    r.add(`f${L}1`, ell(0.015, 0.034, 0.02), [x, 0.148, 0.056], c.fur, [0, 0, 0], c.top);
    r.put(`f${L}1`, seg([x, 0.128, 0.058], [x, 0.085, 0.06], 0.008, 0.0062), c.leg);
    r.put(`f${L}2`, seg([x, 0.085, 0.06], [x, 0.01, 0.062], 0.0058, 0.0048), c.leg);
    r.put(`f${L}2`, seg([x, 0, 0.064], [x, 0.01, 0.062], 0.0062, 0.0055, 6), c.hoof);
    r.add(`h${L}1`, ell(0.017, 0.04, 0.025), [hx, 0.15, -0.068], c.fur, [0.1, 0, 0], c.top);
    r.put(`h${L}1`, seg([hx, 0.122, -0.072], [hx, 0.085, -0.082], 0.0085, 0.0062), c.leg);
    r.put(`h${L}2`, seg([hx, 0.085, -0.082], [hx, 0.01, -0.072], 0.0058, 0.0048), c.leg);
    r.put(`h${L}2`, seg([hx, 0, -0.07], [hx, 0.01, -0.072], 0.0062, 0.0055, 6), c.hoof);
  });

  const clips = quadClips({
    walk: { dur: 1.0, A: 0.32, L: 0.85, ph: { hL: 0, fL: 0.25, hR: 0.5, fR: 0.75 }, bob: 0.004 },
    // le bond : les pattes arrière ensemble, puis celles de devant
    run: { dur: 0.5, A: 0.85, L: 1.25, ph: { hL: 0, hR: 0.05, fL: 0.45, fR: 0.5 }, bob: 0.018, rock: 0.2 },
    neck: ['neck'], graze: [1.0], grazeHead: 0.4,
    lie: { drop: 0.1, f: [-1.4, 2.4], h: [-1.0, 2.2] },
  });
  clips.push(
    // il brame : cou tendu vers le ciel, mâchoire ouverte, puis secoue ses bois
    ['Idle_2', 3.4, (u, P) => {
      const k = win(u, 0.08, 0.7, 0.12), b = win(u, 0.25, 0.6, 0.05), sh = win(u, 0.72, 0.95, 0.05);
      R(P, 'neck', -0.45 * k); R(P, 'head', -0.35 * k, 0.25 * sh * sn(u, 6));
      R(P, 'jaw', 0.3 * b + 0.05 * b * sn(u, 12));
      ears(P, -0.3 * k, 0);
      breathe(P, u, 3, 1 + b);
    }],
  );
  return { rig: r, clips };
}

// ---------- Catalogue ----------

// ---------- Les bêtes des expéditions mahina : moa, Pouākai, raie géante, sanglier ----------
// (la bible des Mahina, section 10 : le moa remplace le mammouth, le Pouākai le dragon, la raie géante le cerf blanc, les
// sangliers le loup ; voir `sim/missionsMahina.ts`)

const MOA_COATS: Coat[] = [
  // brun roux, brun sombre, fauve
  { f: 0x6e4a2c, top: 0x8e6640, shag: 0x4e3420, neck: 0x7a5636, head: 0x5a3e2a, beak: 0xcdb88c, leg: 0x6c665a, claw: 0x2a2420 },
  { f: 0x4e3a2a, top: 0x6a523a, shag: 0x34261a, neck: 0x5e4630, head: 0x463426, beak: 0xc0ac80, leg: 0x5e5a50, claw: 0x221c18 },
  { f: 0x8a6a44, top: 0xa88658, shag: 0x6a4e30, neck: 0x96764c, head: 0x6e5236, beak: 0xd8c496, leg: 0x76705e, claw: 0x2e2622 },
];

/**
 * Moa : l'oiseau géant de trois mètres, sans aile. Grand corps en goutte couvert d'un plumage hirsute qui pend en mèches sur
 * les flancs, long cou épais tenu en avant (trois os), petite tête au bec court et plat, cuisses énormes, pattes écailleuses à
 * trois doigts griffus et un ergot. Marche à grandes enjambées la tête en avant, court, fouille les fougères du bec, siffle le
 * cou dressé, frappe du pied, dort accroupi
 */
function moa(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig(), rnd = mulberry32(77);
  r.bone('hips', null, 0, 0.13, -0.012);
  r.bone('ribs', 'hips', 0, 0.136, 0.022);
  r.bone('neck1', 'ribs', 0, 0.152, 0.05);
  r.bone('neck2', 'neck1', 0, 0.182, 0.07);
  r.bone('neck3', 'neck2', 0, 0.206, 0.085);
  r.bone('head', 'neck3', 0, 0.226, 0.096);
  r.bone('jaw', 'head', 0, 0.222, 0.108);
  r.bone('tail1', 'hips', 0, 0.138, -0.064);
  r.both((s, L) => {
    r.bone(`l${L}1`, 'hips', s * 0.028, 0.112, -0.004);
    r.bone(`l${L}2`, `l${L}1`, s * 0.03, 0.062, 0.01);
  });

  // corps : croupe et poitrine, dos plus clair ; le plumage hirsute qui pend en mèches sur les flancs et sous le ventre
  r.add('hips', ell(0.052, 0.048, 0.06), [0, 0.136, -0.024], c.f, [-0.12, 0, 0], c.top);
  r.add('ribs', ell(0.05, 0.05, 0.052), [0, 0.14, 0.02], c.f, [-0.3, 0, 0], c.top);
  for (let i = 0; i < 26; i++) {
    const lon = (i / 26) * TAU, side = Math.sin(lon), back = Math.cos(lon), len = 0.022 + rnd() * 0.014;
    const bone = back > 0.1 ? 'ribs' : 'hips', x = side * 0.05, z = back * 0.045 - 0.004, y = 0.118 + rnd() * 0.012;
    r.add(bone, new THREE.ConeGeometry(0.009, len, 4).translate(0, -len / 2, 0), [x, y, z], i % 3 ? c.shag : c.f, [back * 0.18, 0, -side * 0.22]);
  }
  // la queue : un court panache retombant
  for (let i = -1; i <= 1; i++) r.add('tail1', new THREE.ConeGeometry(0.012, 0.04, 4).translate(0, -0.02, 0), [i * 0.012, 0.142, -0.07], c.shag, [-1.1, 0, i * 0.2]);
  // le cou : trois tronçons, du plus épais au plus fin, plumes ébouriffées à la base
  r.put('neck1', seg([0, 0.15, 0.048], [0, 0.184, 0.072], 0.019, 0.015, 7), c.neck, c.top);
  r.put('neck2', seg([0, 0.182, 0.07], [0, 0.208, 0.087], 0.015, 0.012, 7), c.neck);
  r.put('neck3', seg([0, 0.205, 0.085], [0, 0.226, 0.097], 0.012, 0.0105, 7), c.neck);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; r.add('neck1', ell(0.008, 0.012, 0.006, 0), [Math.cos(a) * 0.018, 0.152, 0.05 + Math.sin(a) * 0.016], c.shag, [0.3, a, 0]); }
  // la tête : petite et plate, l'œil sombre, le bec court légèrement courbé, en deux pièces
  r.add('head', ell(0.0115, 0.0105, 0.0155), [0, 0.229, 0.1], c.head);
  r.both((s) => r.add('head', ell(0.0022, 0.0024, 0.0016, 0), [s * 0.0098, 0.2315, 0.104], 0x141010, [0, s * 0.5, 0]));
  r.add('head', ell(0.0064, 0.0042, 0.0135), [0, 0.2265, 0.117], c.beak, [0.15, 0, 0]);
  r.add('jaw', ell(0.0052, 0.0028, 0.011), [0, 0.2218, 0.115], c.beak, [0.1, 0, 0]);
  // les pattes : cuisse énorme emplumée, jambe écailleuse, trois doigts griffus vers l'avant et un ergot
  r.both((s, L) => {
    const x = s * 0.028, x2 = s * 0.03;
    r.add(`l${L}1`, ell(0.022, 0.03, 0.026), [x, 0.108, 0.0], c.f, [0.15, 0, 0], c.top);
    r.put(`l${L}1`, seg([x, 0.09, 0.004], [x2, 0.062, 0.01], 0.011, 0.0085, 6), c.leg);
    r.put(`l${L}2`, seg([x2, 0.062, 0.01], [x2, 0.005, 0.006], 0.0085, 0.0068, 6), c.leg);
    for (const a of [-0.5, 0, 0.5]) {
      r.put(`l${L}2`, seg([x2, 0.004, 0.006], [x2 + Math.sin(a) * 0.022, 0.0025, 0.006 + Math.cos(a) * 0.022], 0.0036, 0.0026, 4), c.leg);
      r.add(`l${L}2`, new THREE.ConeGeometry(0.0022, 0.007, 4), [x2 + Math.sin(a) * 0.025, 0.0024, 0.006 + Math.cos(a) * 0.025], c.claw, [Math.PI / 2, 0, -a]);
    }
    r.put(`l${L}2`, seg([x2, 0.006, 0.004], [x2, 0.004, -0.008], 0.003, 0.0022, 4), c.leg);
  });

  /** pas : chaque patte se porte en avant en se pliant */
  const legs = (P: Pose, u: number, A: number, L: number) => {
    for (const [l, ph] of [['lL', 0], ['lR', 0.5]] as [string, number][]) {
      const w = TAU * (u - ph);
      R(P, l + '1', -A * Math.sin(w) + L * 0.25 * pos(Math.cos(w)));
      R(P, l + '2', -L * pos(Math.cos(w)));
    }
  };
  const neck = (P: Pose, x: number, y = 0) => { R(P, 'neck1', x * 0.4, y * 0.3); R(P, 'neck2', x * 0.35, y * 0.35); R(P, 'neck3', x * 0.25, y * 0.35); };
  const clips: ClipDef[] = [
    ['Walk', 0.9, (u, P) => {
      legs(P, u, 0.42, 0.8);
      R(P, 'hips', 0, 0.05 * sn(u), 0.05 * sn(u));
      M(P, 'hips', 0, -0.0025 * cs(u, 2), 0);
      // la tête avance à chaque pas
      neck(P, 0.08 + 0.06 * sn(u, 2), 0.06 * sn(u));
      R(P, 'head', -0.05 * sn(u, 2));
      R(P, 'tail1', 0.08 * sn(u, 2), 0.1 * sn(u));
      breathe(P, u, 2, 0.6);
    }],
    ['Gallop', 0.5, (u, P) => {
      legs(P, u, 0.75, 1.15);
      R(P, 'hips', 0.25, 0, 0.06 * sn(u));
      M(P, 'hips', 0, 0.006 * pos(sn(u, 2)), 0);
      neck(P, 0.5 + 0.06 * sn(u, 2));
      R(P, 'head', -0.35);
      R(P, 'tail1', -0.3);
    }],
    ['Idle', 6, (u, P) => {
      breathe(P, u, 3, 1.3);
      const look = Math.sin(TAU * u) * win(u, 0.05, 0.95, 0.15);
      neck(P, 0.04 * sn(u, 2, 0.3), 0.45 * look);
      R(P, 'head', 0.08 * sn(u, 3), 0.35 * look, 0.1 * sn(u, 2));
      R(P, 'jaw', 0.2 * blip(u, 0.62, 0.03));
      R(P, 'tail1', 0, 0.14 * sn(u, 5) * win(u, 0.7, 0.85, 0.03));
    }],
    // fouille les fougères : le cou plonge jusqu'au sol, le bec arrache, la tête remonte en mâchant
    ['Eating', 1.8, (u, P) => {
      const dip = win(u, 0.05, 0.7, 0.15), tug = pos(sn(u, 4)) * dip;
      R(P, 'hips', 0.35 * dip);
      neck(P, 1.35 * dip + 0.15 * tug);
      R(P, 'head', 0.35 * dip - 0.2 * tug);
      R(P, 'jaw', 0.25 * tug + 0.15 * pos(sn(u, 8)) * (1 - dip));
      for (const l of ['lL', 'lR']) { R(P, l + '1', -0.25 * dip); R(P, l + '2', 0.15 * dip); }
      R(P, 'tail1', -0.25 * dip);
    }],
    // accroupi, le cou replié sur le dos
    ['Sleep', 8, (u, P) => {
      breathe(P, u, 2, 1.6);
      M(P, 'hips', 0, -0.062, 0);
      for (const l of ['lL', 'lR']) { R(P, l + '1', 1.0); R(P, l + '2', -1.8); }
      neck(P, -0.9, 0.5);
      R(P, 'head', 1.0, 0.9);
      R(P, 'tail1', 0.25);
    }],
    // se dresse de toute sa hauteur, cou tendu vers le ciel, et siffle bec ouvert
    ['Idle_2', 2.6, (u, P) => {
      const k = win(u, 0.08, 0.9, 0.12);
      R(P, 'hips', -0.35 * k);
      M(P, 'hips', 0, 0.01 * k, 0);
      for (const l of ['lL', 'lR']) { R(P, l + '1', 0.25 * k); R(P, l + '2', -0.2 * k); }
      neck(P, -0.75 * k, 0.12 * k * sn(u, 2));
      R(P, 'head', 0.5 * k);
      R(P, 'jaw', 0.55 * k * (0.8 + 0.2 * sn(u, 9)));
      R(P, 'tail1', -0.3 * k);
      breathe(P, u, 4, 2.2);
    }],
    // frappe du pied : il se cabre et lance la patte en avant, griffes ouvertes
    ['Attack', 0.9, (u, P) => {
      const up = win(u, 0.05, 0.75, 0.1), kick = blip(u, 0.45, 0.14);
      R(P, 'hips', -0.4 * up);
      neck(P, -0.3 * up + 0.3 * kick);
      R(P, 'lR1', -1.1 * kick - 0.3 * up); R(P, 'lR2', 0.4 * up - 0.5 * kick);
      R(P, 'lL1', 0.25 * up);
      R(P, 'jaw', 0.4 * up);
    }],
    ['Hit', 0.5, (u, P) => {
      const k = Math.sin(Math.PI * u);
      M(P, 'hips', 0, 0.008 * k, -0.006 * k);
      neck(P, -0.45 * k, 0.3 * k);
      R(P, 'head', 0.2 * k);
      R(P, 'jaw', 0.35 * k);
    }],
  ];
  return { rig: r, clips };
}

const POUAKAI_COATS: Coat[] = [
  // brun noir à tête claire, brun roux, brun sombre au cimier rouge
  { body: 0x2e2018, top: 0x4a3424, breast: 0x5a4430, head: 0xe0d2b4, crest: 0x6a4a30, beak: 0xe2b848, tip: 0x3a3028, leg: 0xd8b040, claw: 0x1c1814, wing: 0x2a1c14, cover: 0x4e3826, prim: 0x1a1410, tail: 0x3a2a1e, band: 0xd8ccb4 },
  { body: 0x4a2e1c, top: 0x6a4428, breast: 0x7a5636, head: 0xd8c09a, crest: 0x8a5a34, beak: 0xd8ac44, tip: 0x3a3028, leg: 0xd0a43a, claw: 0x1c1814, wing: 0x3e2818, cover: 0x6a482c, prim: 0x241a12, tail: 0x4e3422, band: 0xe0d0b0 },
  { body: 0x261c16, top: 0x3a2c22, breast: 0x4a3a2e, head: 0xcab89a, crest: 0xa83a28, beak: 0xe0b44a, tip: 0x302824, leg: 0xd4aa3e, claw: 0x161210, wing: 0x221812, cover: 0x40302a, prim: 0x161210, tail: 0x30241c, band: 0xcfc2a8 },
];

/**
 * Le Pouākai : l'aigle géant des falaises (la légende maorie, l'aigle de Haast). Corps dressé, plumage brun noir au poitrail
 * strié, tête et cou clairs, bec crochu jaune, sourcils sombres, « culottes » de plumes, pattes jaunes aux serres énormes, queue
 * en éventail barrée. Deux paires d'ailes sur leurs os : repliées le long du corps (`wfL`), ou grandes ouvertes (`wL1`, `wL2` :
 * le bras et la main aux rémiges écartées) ; chaque clip règle l'échelle des deux (`wings`), si bien qu'elles s'ouvrent quand
 * on passe d'un clip à l'autre. Les mêmes clips que le dragon, qu'il remplace dans l'antre (`dragonLair`) : marche, course,
 * repos, vol, cri ailes ouvertes, attaque en piqué, coup, mort, sommeil
 */
function pouakai(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig(), rnd = mulberry32(53);
  r.bone('hips', null, 0, 0.15, -0.04);
  r.bone('ribs', 'hips', 0, 0.17, 0.02);
  r.bone('chest', 'ribs', 0, 0.19, 0.04);
  r.bone('neck', 'chest', 0, 0.215, 0.07);
  r.bone('head', 'neck', 0, 0.248, 0.09);
  r.bone('jaw', 'head', 0, 0.242, 0.122);
  r.bone('tail1', 'hips', 0, 0.14, -0.1);
  r.both((s, L) => {
    r.bone(`l${L}1`, 'hips', s * 0.036, 0.118, -0.01);
    r.bone(`l${L}2`, `l${L}1`, s * 0.038, 0.07, 0.008);
    r.bone(`wf${L}`, 'chest', s * 0.055, 0.205, 0.04);
    r.bone(`w${L}1`, 'chest', s * 0.055, 0.205, 0.04);
    r.bone(`w${L}2`, `w${L}1`, s * 0.3, 0.212, 0.03);
  });

  // corps dressé : croupe, poitrail strié plus clair
  r.add('hips', ell(0.052, 0.058, 0.07), [0, 0.15, -0.04], c.body, [-0.6, 0, 0], c.top);
  r.add('ribs', ell(0.056, 0.064, 0.062), [0, 0.18, 0.02], c.body, [-0.7, 0, 0], c.top);
  r.add('chest', ell(0.045, 0.05, 0.04), [0, 0.19, 0.05], c.breast, [-0.8, 0, 0]);
  for (let i = 0; i < 10; i++) r.add('chest', ell(0.006, 0.012, 0.003, 0), [(rnd() - 0.5) * 0.06, 0.165 + rnd() * 0.05, 0.085], c.top, [0.3, 0, 0]);
  // cou et tête clairs, cimier de plumes, sourcils sombres, œil jaune cerclé de noir
  r.put('neck', seg([0, 0.205, 0.06], [0, 0.245, 0.088], 0.033, 0.024, 8), c.body, c.head);
  r.add('head', ell(0.026, 0.024, 0.031), [0, 0.252, 0.098], c.head);
  for (let i = 0; i < 5; i++) r.add('head', new THREE.ConeGeometry(0.007, 0.03, 4), [(i - 2) * 0.008, 0.268, 0.078 - Math.abs(i - 2) * 0.004], c.crest, [-1.1, 0, (i - 2) * 0.15]);
  r.both((s) => {
    r.add('head', ell(0.007, 0.0065, 0.006, 0), [s * 0.019, 0.258, 0.11], 0x161210, [0, s * 0.4, 0]);
    r.add('head', ell(0.004, 0.004, 0.003, 0), [s * 0.0215, 0.258, 0.113], 0xe8b830, [0, s * 0.4, 0]);
    r.add('head', bx(0.014, 0.004, 0.016), [s * 0.016, 0.266, 0.11], 0x2a2018, [0.2, s * 0.3, -s * 0.25]);
  });
  // le bec crochu : la base (cire) jaune, la pointe qui se recourbe vers le bas, plus sombre
  r.put('head', seg([0, 0.252, 0.118], [0, 0.25, 0.142], 0.011, 0.007, 6), c.beak);
  r.put('head', seg([0, 0.25, 0.141], [0, 0.236, 0.15], 0.007, 0.002, 5), c.tip);
  r.put('jaw', seg([0, 0.24, 0.12], [0, 0.238, 0.138], 0.007, 0.004, 5), c.beak);
  // la queue en éventail, barrée de clair
  for (let i = -2; i <= 2; i++) {
    r.add('tail1', ell(0.014, 0.004, 0.06), [i * 0.014, 0.12, -0.14], i % 2 ? c.tail : c.band, [0.75, 0, i * 0.18]);
    r.add('tail1', ell(0.013, 0.0035, 0.02), [i * 0.016, 0.098, -0.175], c.tail, [0.75, 0, i * 0.18]);
  }
  // les ailes repliées le long du corps, les rémiges croisées sur la queue
  r.both((s, L) => {
    r.add(`wf${L}`, ell(0.024, 0.065, 0.1), [s * 0.054, 0.17, -0.02], c.wing, [0.45, 0, s * 0.1], c.cover);
    r.add(`wf${L}`, ell(0.016, 0.03, 0.075), [s * 0.04, 0.118, -0.12], c.prim, [0.6, 0, s * 0.12]);
  });
  // les ailes ouvertes : le bras (couvertures, rémiges secondaires) et la main (rémiges primaires écartées en doigts)
  r.both((s, L) => {
    r.add(`w${L}1`, ell(0.13, 0.012, 0.06), [s * 0.18, 0.208, 0.04], c.cover, [0, 0, 0], c.cover);
    for (let k = 0; k < 6; k++) r.add(`w${L}1`, ell(0.024, 0.004, 0.06), [s * (0.08 + k * 0.042), 0.204, -0.03], k % 2 ? c.wing : c.prim, [0, s * 0.08, 0]);
    r.add(`w${L}2`, ell(0.1, 0.01, 0.05), [s * 0.38, 0.212, 0.022], c.cover);
    for (let k = 0; k < 6; k++) {
      const a = -0.35 + k * 0.16;
      r.add(`w${L}2`, ell(0.075, 0.0035, 0.013), [s * (0.48 + Math.cos(a) * 0.04), 0.21, 0.01 - Math.sin(a) * 0.06], c.prim, [0, s * a, 0]);
    }
  });
  // culottes de plumes, pattes jaunes écailleuses, serres énormes (trois devant, une derrière)
  r.both((s, L) => {
    const x = s * 0.036, x2 = s * 0.038;
    r.add(`l${L}1`, ell(0.024, 0.036, 0.027), [x, 0.11, -0.005], c.body, [0.2, 0, 0], c.breast);
    r.put(`l${L}2`, seg([x2, 0.075, 0.008], [x2, 0.012, 0.016], 0.008, 0.0072, 6), c.leg);
    for (const a of [-0.5, 0, 0.5]) {
      r.put(`l${L}2`, seg([x2, 0.009, 0.016], [x2 + Math.sin(a) * 0.024, 0.006, 0.016 + Math.cos(a) * 0.024], 0.0045, 0.0035, 4), c.leg);
      r.add(`l${L}2`, new THREE.ConeGeometry(0.003, 0.014, 4), [x2 + Math.sin(a) * 0.029, 0.003, 0.016 + Math.cos(a) * 0.029], c.claw, [Math.PI / 2 + 0.6, 0, -a]);
    }
    r.put(`l${L}2`, seg([x2, 0.009, 0.014], [x2, 0.006, -0.006], 0.0042, 0.0032, 4), c.leg);
    r.add(`l${L}2`, new THREE.ConeGeometry(0.003, 0.013, 4), [x2, 0.003, -0.011], c.claw, [-Math.PI / 2 - 0.6, 0, 0]);
  });

  /** les ailes : repliées (0) ou grandes ouvertes (1) ; chaque clip règle les deux paires */
  const wings = (P: Pose, k: number) => {
    const f = Math.max(0.01, 1 - k), o = Math.max(0.01, k);
    r.both((_s, L) => { S(P, `wf${L}`, f, f, f); S(P, `w${L}1`, o, o, o); });
  };
  /** coup d'aile : `f` de -1 (aile basse) à 1 (aile haute) ; la main suit avec retard (`g`) */
  const flap = (P: Pose, f: number, g: number) => {
    r.both((s, L) => { R(P, `w${L}1`, 0, 0, s * (0.1 + 0.6 * f)); R(P, `w${L}2`, 0, s * 0.08 * g, s * (0.05 + 0.4 * g)); });
  };
  const legs = (P: Pose, u: number, A: number, L: number) => {
    for (const [l, ph] of [['lL', 0], ['lR', 0.5]] as [string, number][]) {
      const w = TAU * (u - ph);
      R(P, l + '1', -A * Math.sin(w) + L * 0.25 * pos(Math.cos(w)));
      R(P, l + '2', -L * pos(Math.cos(w)) * 0.6);
    }
  };
  const clips: ClipDef[] = [
    ['Walk', 1.1, (u, P) => {
      wings(P, 0);
      legs(P, u, 0.35, 0.6);
      R(P, 'hips', 0.08, 0.06 * sn(u), 0.07 * sn(u));
      M(P, 'hips', 0, -0.003 * cs(u, 2), 0);
      R(P, 'neck', 0.1 * sn(u, 2)); R(P, 'head', -0.08 * sn(u, 2), 0.1 * sn(u, 1, 0.2));
      R(P, 'tail1', 0, 0.08 * sn(u));
      breathe(P, u, 2, 0.6);
    }],
    // bonds rapides, ailes à demi ouvertes
    ['Gallop', 0.6, (u, P) => {
      wings(P, 0.55);
      legs(P, u, 0.6, 1);
      flap(P, 0.4 * sn(u, 2), 0.4 * sn(u, 2, -0.1));
      R(P, 'hips', 0.45);
      M(P, 'hips', 0, 0.012 * pos(sn(u, 2)), 0);
      R(P, 'neck', 0.2); R(P, 'head', -0.3);
    }],
    ['Idle', 6, (u, P) => {
      wings(P, 0);
      breathe(P, u, 3);
      const look = Math.round(sn(u, 1) * 2) / 2, tilt = Math.round(sn(u, 2, 0.15) * 2) / 2;
      R(P, 'neck', 0.05 * tilt, 0.3 * look);
      R(P, 'head', 0.1 * tilt, 0.5 * look, 0.2 * tilt);
      R(P, 'jaw', 0.25 * blip(u, 0.42, 0.02));
      R(P, 'tail1', 0, 0.12 * sn(u, 6) * win(u, 0.7, 0.85, 0.03));
      // il ébroue ses plumes de temps en temps
      const shrug = win(u, 0.3, 0.42, 0.04);
      S(P, 'ribs', 1 + 0.08 * shrug, 1 + 0.06 * shrug, 1);
    }],
    // en vol : corps à l'horizontale, grands coups d'ailes, serres repliées sous le ventre
    ['Fly', 1, (u, P) => {
      wings(P, 1);
      const f = sn(u);
      flap(P, f, sn(u, 1, -0.12));
      R(P, 'hips', 1.05);
      M(P, 'hips', 0, -0.03 * f, 0);
      R(P, 'neck', -0.55); R(P, 'head', -0.3);
      for (const L of ['L', 'R']) { R(P, `l${L}1`, 1.0); R(P, `l${L}2`, 0.6); }
      R(P, 'tail1', -0.4 + 0.08 * sn(u, 1, 0.3));
      breathe(P, u, 1, 0.8);
    }],
    // se dresse, ailes grandes ouvertes et levées, et crie bec ouvert
    ['Idle_2', 3, (u, P) => {
      const k = win(u, 0.06, 0.92, 0.16);
      wings(P, k);
      flap(P, 0.55 * k + 0.08 * k * sn(u, 3), 0.3 * k);
      R(P, 'hips', -0.15 * k);
      R(P, 'neck', -0.3 * k, 0.12 * k * sn(u, 2)); R(P, 'head', 0.25 * k);
      R(P, 'jaw', 0.6 * k * (0.85 + 0.15 * sn(u, 7)));
      R(P, 'tail1', -0.3 * k);
      breathe(P, u, 3, 2);
    }],
    // attaque : il bondit, ailes ouvertes qui battent, serres lancées en avant, bec ouvert
    ['Attack', 2, (u, P) => {
      wings(P, 0.9);
      flap(P, 0.25 + 0.5 * sn(u, 3), 0.4 * sn(u, 3, -0.1));
      R(P, 'hips', 0.35 + 0.15 * sn(u, 3));
      M(P, 'hips', 0, 0.02 * pos(sn(u, 3)), 0);
      R(P, 'neck', 0.2); R(P, 'head', -0.35);
      R(P, 'jaw', 0.5 + 0.15 * sn(u, 6));
      for (const L of ['L', 'R']) { R(P, `l${L}1`, -0.9 + 0.2 * sn(u, 3)); R(P, `l${L}2`, -0.4); }
      R(P, 'tail1', -0.2);
    }],
    ['Hit', 0.7, (u, P) => {
      const k = Math.sin(Math.PI * u);
      wings(P, 0.6 * k);
      flap(P, 0.6 * k, 0.4 * k);
      R(P, 'neck', -0.35 * k, 0.3 * k); R(P, 'head', 0.2 * k, 0.2 * k);
      R(P, 'jaw', 0.5 * k);
      M(P, 'hips', 0, 0.01 * k, -0.012 * k);
    }],
    // il s'abat : les pattes cèdent, les ailes s'étalent au sol, le cou retombe
    ['Death', 2.4, (u, P) => {
      const k = smooth(u * 1.3), j = smooth(u * 2.2);
      wings(P, 0.3 + 0.7 * j);
      flap(P, 0.5 * j * (1 - k) - 0.25 * k, -0.2 * k);
      M(P, 'hips', 0, -0.1 * k, 0);
      R(P, 'hips', 0.9 * k, 0, 0);
      for (const L of ['L', 'R']) { R(P, `l${L}1`, -0.6 * k); R(P, `l${L}2`, 0.9 * k); }
      R(P, 'neck', -0.4 * j * (1 - k) + 0.9 * k, 0.5 * k);
      R(P, 'head', 0.4 * k, 0.3 * k);
      R(P, 'jaw', 0.5 * j);
    }],
    // dort perché, accroupi, la tête dans les plumes du dos
    ['Sleep', 8, (u, P) => {
      wings(P, 0);
      breathe(P, u, 2, 1.6);
      M(P, 'hips', 0, -0.05, 0);
      for (const L of ['L', 'R']) { R(P, `l${L}1`, 0.9); R(P, `l${L}2`, -1.4); }
      R(P, 'neck', -0.5); R(P, 'head', 0.8, 2.2);
      R(P, 'tail1', 0.2);
    }],
  ];
  return { rig: r, clips };
}

const RAY_COATS: Coat[] = [
  // dos ardoise tacheté de clair (raie léopard), dos brun sable, dos presque noir (manta)
  { belly: 0xe8e2d4, top: 0x34404e, spot: 0xd8e0e4, tail: 0x2a323c, spine: 0xd8ccb0, eye: 0x101418 },
  { belly: 0xeae2d0, top: 0x6a5a44, spot: 0xe0d4b8, tail: 0x4a3e30, spine: 0xd8ccb0, eye: 0x101418 },
  { belly: 0xe4e0d8, top: 0x22262c, spot: 0x8a96a2, tail: 0x1a1d22, spine: 0xd0c8b4, eye: 0x0c0e10 },
];

/**
 * La raie géante du lagon : un grand losange plat, dos sombre tacheté de clair et ventre blanc, deux ailes sur deux os
 * chacune (`wL1` près du corps, `wL2` vers la pointe), deux lobes de tête, une longue queue fouet en trois os avec son dard.
 * Plane en ondulant des ailes, nage vite à grands battements, meurt les ailes retombées. Elle nage à plat : l'avant vers +z,
 * le dos vers +y, environ 0,9 de large à l'échelle 1
 */
function giantray(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const r = new Rig(), rnd = mulberry32(19);
  r.bone('body', null, 0, 0, 0);
  r.bone('head', 'body', 0, 0, 0.16);
  r.bone('tail1', 'body', 0, 0, -0.18);
  r.bone('tail2', 'tail1', 0, 0, -0.4);
  r.bone('tail3', 'tail2', 0, 0, -0.62);
  r.both((s, L) => {
    r.bone(`w${L}1`, 'body', s * 0.1, 0, 0);
    r.bone(`w${L}2`, `w${L}1`, s * 0.28, 0, -0.03);
  });
  // le corps : un disque épais au milieu, ventre clair, dos sombre, qui fond dans les ailes
  r.add('body', ell(0.12, 0.034, 0.2), [0, 0, 0], c.belly, [0, 0, 0], c.top);
  r.add('head', ell(0.07, 0.026, 0.06), [0, 0.002, 0.17], c.belly, [0, 0, 0], c.top);
  // les lobes de la tête, les yeux sur les côtés
  r.both((s) => {
    r.add('head', ell(0.018, 0.012, 0.05), [s * 0.06, -0.002, 0.21], c.belly, [0, s * 0.2, 0], c.top);
    r.add('head', ell(0.008, 0.008, 0.008, 0), [s * 0.066, 0.016, 0.16], c.eye);
  });
  /** une pièce d'aile plate, du contour donné (x, z), épaisse de `th` (ventre clair, dos sombre) */
  const wing = (bone: string, pts: [number, number][], th: number) => {
    const sh = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -th / 2, 0);
    r.add(bone, g, [0, 0, 0], c.belly, [0, 0, 0], c.top);
  };
  // les ailes : un grand triangle d'une seule venue, la pièce près du corps (épaisse) et la pointe qui recule (fine)
  r.both((s, L) => {
    const W = (pts: [number, number][]) => (s > 0 ? pts : pts.map(([x, z]) => [-x, z] as [number, number]).reverse());
    wing(`w${L}1`, W([[0.06, 0.19], [0.17, 0.12], [0.29, 0.04], [0.29, -0.09], [0.17, -0.12], [0.06, -0.16]]), 0.032);
    wing(`w${L}2`, W([[0.28, 0.045], [0.4, -0.04], [0.5, -0.13], [0.47, -0.16], [0.4, -0.14], [0.28, -0.09]]), 0.014);
  });
  // les taches claires du dos, posées à plat sur lui
  for (let i = 0; i < 30; i++) {
    const x = (rnd() - 0.5) * 0.76, ax = Math.abs(x), z = (rnd() - 0.5) * Math.max(0.04, 0.26 - ax * 0.45) - Math.max(0, ax - 0.2) * 0.4;
    if (ax > 0.38) continue;
    const bone = ax < 0.08 ? 'body' : `w${x > 0 ? 'L' : 'R'}${ax < 0.28 ? 1 : 2}`, h = ax < 0.08 ? 0.034 * Math.sqrt(Math.max(0, 1 - (z / 0.2) ** 2)) + 0.001 : ax < 0.28 ? 0.017 : 0.008;
    const rr = 0.008 + rnd() * 0.008;
    r.add(bone, ell(rr, 0.0015, rr, 1), [x, h, z], c.spot);
  }
  // la queue fouet, son dard dentelé à la base
  r.put('tail1', seg([0, 0.004, -0.16], [0, 0.004, -0.41], 0.018, 0.009, 5), c.tail);
  r.put('tail2', seg([0, 0.004, -0.4], [0, 0.004, -0.63], 0.009, 0.005, 4), c.tail);
  r.put('tail3', seg([0, 0.004, -0.62], [0, 0.004, -0.86], 0.005, 0.0015, 4), c.tail);
  r.add('tail1', new THREE.ConeGeometry(0.006, 0.09, 4), [0, 0.022, -0.27], c.spine, [-Math.PI / 2 + 0.25, 0, 0]);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) r.add('tail1', new THREE.ConeGeometry(0.0025, 0.012, 3), [s * 0.005, 0.024 + k * 0.004, -0.3 - k * 0.02], c.spine, [0, 0, -s * 1.2]);

  const tail = (P: Pose, a: number, u: number, f = 1) => { for (let i = 1; i <= 3; i++) R(P, `tail${i}`, 0.05 * a * sn(u, f, -i * 0.15), a * (0.15 + i * 0.12) * sn(u, f, -i * 0.15)); };
  const flap = (P: Pose, a: number, u: number, f = 1) => {
    r.both((s, L) => { R(P, `w${L}1`, 0, 0, s * a * sn(u, f)); R(P, `w${L}2`, 0, 0, s * a * 1.5 * sn(u, f, -0.14)); });
  };
  const clips: ClipDef[] = [
    // plane : les ailes ondulent lentement, du corps vers la pointe
    ['Idle', 3, (u, P) => { flap(P, 0.16, u); tail(P, 0.25, u); R(P, 'head', 0.04 * sn(u, 1, 0.2)); }],
    ['Swim', 1.8, (u, P) => { flap(P, 0.32, u); tail(P, 0.35, u); M(P, 'body', 0, 0.01 * sn(u, 1, 0.25), 0); }],
    // à grands battements, la queue qui fouette
    ['Gallop', 0.9, (u, P) => { flap(P, 0.55, u); tail(P, 0.6, u, 2); M(P, 'body', 0, 0.02 * sn(u, 1, 0.25), 0); }],
    // touchée : elle se cabre, les ailes se relèvent d'un coup
    ['Hit', 0.6, (u, P) => { const k = Math.sin(Math.PI * u); r.both((s, L) => { R(P, `w${L}1`, 0, 0, s * 0.6 * k); R(P, `w${L}2`, 0, 0, s * 0.5 * k); }); R(P, 'body', -0.25 * k); tail(P, 0.8 * k, u, 3); }],
    // prise : les ailes retombent, la queue s'immobilise
    ['Death', 2, (u, P) => {
      const k = smooth(u * 1.4);
      r.both((s, L) => { R(P, `w${L}1`, 0, 0, -s * 0.18 * k); R(P, `w${L}2`, 0, 0, -s * 0.3 * k); });
      for (let i = 1; i <= 3; i++) R(P, `tail${i}`, 0.05 * k, 0.2 * k * (i % 2 ? 1 : -1));
    }],
  ];
  return { rig: r, clips };
}

const BOAR_COATS: Coat[] = [
  // brun noir, brun roux, gris sombre
  { skin: 0x3a2c24, top: 0x52402e, belly: 0x5a4636, snout: 0x4a3a32, hoof: 0x1a1412, inner: 0x5a3e36, mane: 0x241a14, tusk: 0xeee2c4 },
  { skin: 0x5a3c28, top: 0x76523a, belly: 0x7a5a40, snout: 0x5a4234, hoof: 0x221a16, inner: 0x6a4234, mane: 0x34241a, tusk: 0xeee2c4 },
  { skin: 0x3c3a36, top: 0x55514a, belly: 0x5c5850, snout: 0x4a4440, hoof: 0x1a1816, inner: 0x5a4844, mane: 0x26241f, tusk: 0xeee2c4 },
];

/**
 * Sanglier : le cochon sauvage des îles (pua'a), sur le squelette et les gestes du cochon (`pig`) : poil sombre, crinière de
 * soies hérissée le long de l'échine, groin plus long, défenses recourbées, oreilles dressées
 */
function boar(c: Coat): { rig: Rig; clips: ClipDef[] } {
  const { rig: r, clips } = pig(c, true), rnd = mulberry32(5);
  // la crinière : des soies hérissées de la nuque à la croupe
  for (let i = 0; i < 11; i++) {
    const z = 0.075 - i * 0.013, h = 0.016 - Math.abs(i - 3) * 0.0011, bone = z > 0.03 ? (z > 0.055 ? 'neck' : 'chest') : z > -0.02 ? 'ribs' : 'hips';
    r.add(bone, new THREE.ConeGeometry(0.0045, h, 4).translate(0, h / 2, 0), [(rnd() - 0.5) * 0.004, 0.094 - Math.abs(i - 3) * 0.0018, z], c.mane, [-0.25, 0, (rnd() - 0.5) * 0.3]);
  }
  // le groin plus long, les défenses qui sortent et se recourbent vers le haut
  r.put('head', seg([0, 0.064, 0.108], [0, 0.06, 0.122], 0.0105, 0.0095, 6), c.skin);
  r.add('head', ell(0.0105, 0.009, 0.0026), [0, 0.06, 0.1228], c.snout);
  r.both((s) => {
    r.put('head', seg([s * 0.009, 0.056, 0.106], [s * 0.016, 0.066, 0.112], 0.0026, 0.0012, 4), c.tusk);
    r.put('head', seg([s * 0.016, 0.066, 0.112], [s * 0.014, 0.074, 0.106], 0.0012, 0.0005, 3), c.tusk);
  });
  // les oreilles dressées, pointues
  r.both((s, L) => r.add(`e${L}`, new THREE.ConeGeometry(0.008, 0.02, 4), [s * 0.016, 0.098, 0.074], c.skin, [-0.2, 0, -s * 0.35], c.top));
  return { rig: r, clips };
}

export type BeastKind = 'bear' | 'elephant' | 'mammoth' | 'giraffe' | 'camel' | 'moose' | 'wolf' | 'guarddog' | 'captain' | 'croc' | 'lizard' | 'turtle' | 'crab' | 'dragon' | 'sheep' | 'pig' | 'hen'
  | 'rabbit' | 'duck' | 'duckling' | 'goose' | 'frog' | 'ibex' | 'whitestag' | 'moa' | 'pouakai' | 'giantray' | 'boar';
interface BeastDef { coats: Coat[]; build: (c: Coat) => { rig: Rig; clips: ClipDef[] }; yaw?: number }
const DEFS: Record<BeastKind, BeastDef> = {
  bear: { coats: BEAR_COATS, build: bear },
  elephant: { coats: ELEPHANT_COATS, build: elephant },
  // le mammouth de la chasse (expédition de la Préhistoire), pas une bête de la faune
  mammoth: { coats: MAMMOTH_COATS, build: mammoth },
  giraffe: { coats: GIRAFFE_COATS, build: giraffe },
  camel: { coats: CAMEL_COATS, build: camel },
  moose: { coats: MOOSE_COATS, build: moose },
  wolf: { coats: WOLF_COATS, build: wolf },
  // le chien des gardes (expédition « Le loup des bois »), qui suit les patrouilles
  guarddog: { coats: DOG_COATS, build: (c) => wolf(c, true) },
  // Captain, le chien de Damaris sous le grand arbre (`giantTree.ts`) : sa robe à lui, et ses jeux en plus
  captain: { coats: CAPTAIN_COATS, build: captain },
  croc: { coats: CROC_COATS, build: croc },
  lizard: { coats: LIZARD_COATS, build: lizard },
  turtle: { coats: TURTLE_COATS, build: turtle },
  // le crabe marche de côté : son flanc gauche mène
  crab: { coats: CRAB_COATS, build: crab, yaw: -Math.PI / 2 },
  // le dragon de la grotte (expédition du Moyen Âge), pas une bête de la faune
  dragon: { coats: DRAGON_COATS, build: dragon },
  // basse-cour (aussi dans les enclos et les expéditions, par `makeActor`, voir assets.ts)
  sheep: { coats: SHEEP_COATS, build: sheep },
  pig: { coats: PIG_COATS, build: pig },
  hen: { coats: HEN_COATS, build: hen },
  rabbit: { coats: RABBIT_COATS, build: rabbit },
  duck: { coats: DUCK_COATS, build: (c) => fowl(c, 'duck') },
  duckling: { coats: DUCKLING_COATS, build: (c) => fowl(c, 'duckling') },
  goose: { coats: GOOSE_COATS, build: (c) => fowl(c, 'goose') },
  frog: { coats: FROG_COATS, build: frog },
  ibex: { coats: IBEX_COATS, build: ibex },
  whitestag: { coats: STAG_COATS, build: whitestag },
  // les bêtes des expéditions mahina (le moa, le Pouākai, la raie géante, le sanglier), pas des bêtes de la faune
  moa: { coats: MOA_COATS, build: moa },
  pouakai: { coats: POUAKAI_COATS, build: pouakai },
  giantray: { coats: RAY_COATS, build: giantray },
  boar: { coats: BOAR_COATS, build: boar },
};
export const BEAST_KINDS = new Set<string>(Object.keys(DEFS));
/** gestes joués une fois de temps en temps au repos (se dresser, humer l'air…) */
export const GESTURES = new Set(['Idle_2', 'Idle_3']);
/** correction de cap (le crabe marche de côté) */
export const beastYaw = (k: string) => DEFS[k as BeastKind]?.yaw ?? 0;

const templates = new Map<string, { root: THREE.Group; clips: THREE.AnimationClip[] }>();

/** Bête articulée : un clone (squelette compris) du modèle de sa robe, à l'échelle `size`, ses animations prêtes */
export function makeBeast(kind: BeastKind, coat: number, size: number, shade = 1): Actor {
  const def = DEFS[kind], ci = ((coat % def.coats.length) + def.coats.length) % def.coats.length, key = `${kind}${ci}`;
  let t = templates.get(key);
  if (!t) {
    const { rig, clips } = def.build(def.coats[ci]);
    t = { root: rig.build(), clips: clips.map((c) => makeClip(rig, c)) };
    templates.set(key, t);
  }
  const inner = cloneSkinned(t.root) as THREE.Group;
  inner.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    // chaque bête a sa nuance
    const mat = (m.material as THREE.MeshStandardMaterial).clone();
    mat.color.setScalar(shade);
    // (à elle seule : libéré avec elle, `releaseActor`)
    mat.userData.own = true;
    m.material = mat;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  });
  inner.scale.setScalar(size);
  const root = new THREE.Group();
  root.add(inner);
  const mixer = new THREE.AnimationMixer(inner);
  const actions = new Map<string, THREE.AnimationAction>();
  for (const clip of t.clips) {
    const a = mixer.clipAction(clip);
    if (GESTURES.has(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; }
    // mort, il reste à terre
    if (clip.name === 'Death') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    actions.set(clip.name, a);
  }
  return { root, mixer, actions, current: null };
}

/** pour les essais : noms des os et des clips d'une bête */
export function beastInfo(kind: BeastKind) {
  const { rig, clips } = DEFS[kind].build(DEFS[kind].coats[0]);
  return { bones: rig.names, clips: clips.map((c) => c[0]) };
}
