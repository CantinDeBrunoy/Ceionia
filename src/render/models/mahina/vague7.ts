import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { Parts } from '../../parts';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { WALL_E, WALL_N, WALL_S, WALL_W, gateAlongX } from '../../hellBase';
import { NODE_FLIP_X, NODE_FLIP_Z, TOWER_R, TOWER_SHIFT, WALK, rampartNode, type NodeKind } from '../../ramparts';
import { Fr, K, LAMP, P0, P1, P2, P3, P4, P5, TARO, WATER, bush, carvedPost, cloth, cocos, dark, fareRoof, ironRoof, nacreShell, paepae, sand, shell, solarSail, stadium, stilts, tapa, torch, umu, vaa } from './kit';
import { PA, kumara, palisade, terrace, whare } from './pa';
import { bike, breadfruit, car, coralGarden, dog, flowerBed, gourds, hen, kid, pig, rolledMats, shellLamp, stonePath, waterTank } from './vie';

/**
 * Vague 7 des Mahina : le futur et la défense. L'arcologie-récif (un récif habité en gradins arrondis, pas une tour : la
 * tour-récif est la maison), l'institut de recherche sous son grand anneau du compas d'étoiles, la ferme perlière et ses
 * lignes de nacre, la gare centrale de chaux sous sa voûte de tôle, les petites gares (chaux et tôle, coque de bois lamellé,
 * auvent de nacre) et la gare maglev sous ses côtes de nacre. Puis la défense de l'Antiquité et des pā : tour de basalte,
 * plate-forme de combat, terrain des guerriers, pā des guerriers, muraille de basalte à palissade, remblai du pā et leurs
 * portes. Les remparts se raccordent comme les européens (`ramparts.ts`) : même masque des côtés, mêmes chemins de ronde
 * (`WALK`), même soudure aux tours de garde (`TOWER_R`). Origine au centre du lot, façade vers +z. Paires et noms :
 * `src/civ-mahina/vague7.ts`
 */

type V3 = [number, number, number];
const OIL = 0xd8b04a, SKIN = 0x8e5e40;
const PI = Math.PI;

// ---------- Petites pièces de la vague ----------

/** Une perche droite d'un point à un autre (repère local) */
function pole(F: Fr, a: V3, b: V3, r: number, c: number, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, len, seg).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Pose des triangles en les tournant vers le dehors (n : une direction du dehors) */
function faceOut(pos: number[], a: number[], b: number[], c: number[], n: number[]) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * n[0] + ny * n[1] + nz * n[2] < 0) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c);
}
function geo(pos: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** Un prisme le long de x (de 0 à len), de profil convexe [z, y] : talus, remblais, gradins */
function prismX(len: number, prof: [number, number][]) {
  const pos: number[] = [], m = prof.length, cz = prof.reduce((s, p) => s + p[0], 0) / m, cy = prof.reduce((s, p) => s + p[1], 0) / m;
  for (let i = 0; i < m; i++) {
    const [z0, y0] = prof[i], [z1, y1] = prof[(i + 1) % m], out = [0, (y0 + y1) / 2 - cy, (z0 + z1) / 2 - cz];
    faceOut(pos, [0, y0, z0], [len, y0, z0], [len, y1, z1], out);
    faceOut(pos, [0, y0, z0], [len, y1, z1], [0, y1, z1], out);
    for (const x of [0, len]) faceOut(pos, [x, cy, cz], [x, y0, z0], [x, y1, z1], [x ? 1 : -1, 0, 0]);
  }
  return geo(pos);
}

/**
 * Une voûte en berceau le long de z (de z0 à z1) : demi-ellipse de demi-largeur R et de hauteur H sur n facettes, ouverte en
 * bas et aux deux bouts, tournée vers le dehors
 */
function vault(F: Fr, u: number, v: number, z0: number, z1: number, R: number, H: number, n: number, c: number, glow: false | true = false, t0 = 0, t1 = 1) {
  const pos: number[] = [], pt = (k: number) => { const t = PI * (t0 + (t1 - t0) * (k / n)); return [Math.cos(t) * R, Math.sin(t) * H]; };
  for (let k = 0; k < n; k++) {
    const [x0, y0] = pt(k), [x1, y1] = pt(k + 1), out = [(x0 + x1) / 2, (y0 + y1) / 2, 0];
    faceOut(pos, [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], out);
    faceOut(pos, [x0, y0, z0], [x1, y1, z1], [x0, y0, z1], out);
  }
  F.add(geo(pos), u, v, 0, c, 0, glow);
}

/** Un arc de baguettes qui suit la voûte, à la cote z */
function vaultRib(F: Fr, u: number, v: number, z: number, R: number, H: number, n: number, c: number, t = 0.022) {
  for (let k = 0; k < n; k++) {
    const a0 = PI * (k / n), a1 = PI * ((k + 1) / n);
    pole(F, [u + Math.cos(a0) * (R + 0.006), v + Math.sin(a0) * (H + 0.006), z], [u + Math.cos(a1) * (R + 0.006), v + Math.sin(a1) * (H + 0.006), z], t, c);
  }
}

/** Bannière aux couleurs du blason sur son mât, qui ondule */
function banner(F: Fr, u: number, w: number, h = 0.6, mast = P1.carved) {
  F.cyl(0.01, 0.012, h, 4, u, 0, w, mast);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.35, 0.7);
  sw.box(0.02, 0.24, 0.08, 0.012, -0.25, 0.04, TEAM_BANNER); sw.box(0.022, 0.012, 0.08, 0.012, -0.03, 0.04, TEAM_B);
}

/** Mât et drapeau de l'île (à partir de la vapeur) */
function flag(F: Fr, u: number, w: number, h = 0.8, mast = P3.lime) {
  F.cyl(0.008, 0.011, h, 4, u, 0, w, mast);
  F.sphere(0.014, u, h, w, OIL);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.5, 0.7);
  sw.box(0.18, 0.11, 0.004, 0.09, -0.11, 0, TEAM_FLAG);
}

/** Réverbère de l'âge de la vapeur */
function gasLamp(F: Fr, u: number, w: number, h = 0.34) {
  F.cyl(0.006, 0.01, h, 4, u, 0, w, P2.lashBlack);
  F.box(0.034, 0.045, 0.034, u, h, w, LAMP, 0, true);
  F.add(new THREE.ConeGeometry(0.03, 0.025, 4), u, h + 0.058, w, P2.lashBlack, PI / 4);
}

/** Lampadaire du Moderne : mât d'acier, tête plate */
function modernLamp(F: Fr, u: number, w: number, h = 0.36) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P4.steel);
  F.box(0.05, 0.014, 0.05, u, h, w, LAMP, 0, true);
}

/** Banc de lattes et son dossier */
function seat(F: Fr, u: number, w: number, ry: number, c: number, len = 0.18) {
  const G = F.sub(u, 0, w, ry);
  G.box(len, 0.012, 0.05, 0, 0.035, 0, c);
  G.box(len, 0.04, 0.008, 0, 0.05, -0.024, c);
  for (const s of [-1, 1]) G.box(0.012, 0.035, 0.04, s * (len / 2 - 0.015), 0, 0, dark(c, 0.7));
}

/** Anneau de néon violet couché (le compas d'étoiles des cités-récifs) */
function starRing(F: Fr, u: number, v: number, w: number, r: number, t = 0.006, c = P5.neon) {
  F.add(new THREE.TorusGeometry(r, t, 3, 24).rotateX(PI / 2), u, v, w, c, 0, 'neon');
}

/**
 * Toit papillon (deux pans qui descendent vers une noue centrale, le long de x) : dessous de bois lamellé, dessus de tôle
 * à joints debout, la noue et sa chaîne de pluie qui descend à la citerne
 */
function butterflyRoof(F: Fr, u: number, v: number, w: number, len: number, d: number, tilt: number, top: number) {
  const G = F.sub(u, v, w);
  for (const s of [-1, 1]) {
    const zc = s * (d / 2) * Math.cos(tilt), yc = (d / 2) * Math.sin(tilt);
    G.add(new THREE.BoxGeometry(len, 0.014, d).rotateX(s * -tilt), 0, yc, zc, P4.glulam);
    G.add(new THREE.BoxGeometry(len + 0.01, 0.008, d).rotateX(s * -tilt), 0, yc + 0.011, zc, top);
    for (let k = 0; k < 9; k++) G.add(new THREE.BoxGeometry(0.008, 0.01, d).rotateX(s * -tilt), -len / 2 + 0.04 + (k * (len - 0.08)) / 8, yc + 0.018, zc, dark(top, 0.78));
    G.box(len + 0.02, 0.03, 0.02, 0, d * Math.sin(tilt) - 0.012, s * d * Math.cos(tilt), P4.glulamD);
  }
  G.box(len + 0.04, 0.02, 0.05, 0, -0.012, 0, P4.steel);
  G.cyl(0.004, 0.004, v - 0.02, 3, len / 2 + 0.03, -v + 0.03, 0, P4.steel);
}

/** Sacs de coprah empilés */
function sacks(F: Fr, u: number, w: number, n = 4, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  for (let k = 0; k < n; k++) G.box(0.06, 0.035, 0.04, (k % 3) * 0.062 - 0.062, Math.floor(k / 3) * 0.035, 0, k % 2 ? P3.copra : dark(P3.copra, 0.88));
}

/** Malles et paquets des voyageurs */
function luggage(F: Fr, u: number, w: number, v = 0) {
  F.box(0.07, 0.045, 0.045, u, 0, w, [0x6a4a30, P3.paintBlue, 0x8e5a3a][v % 3]);
  F.box(0.072, 0.006, 0.047, u, 0.045, w, P2.lashBlack);
  F.box(0.04, 0.03, 0.03, u + 0.06, 0, w + 0.01, P1.mat);
  F.sphere(0.016, u - 0.05, 0.014, w, 0xb8904a);
}

/** Conque d'appel sur son support */
export function conch(F: Fr, u: number, v: number, w: number, ry = 0) {
  const G = F.sub(u, v, w, ry);
  G.add(new THREE.ConeGeometry(0.02, 0.07, 6).rotateZ(PI / 2), 0, 0.02, 0, P1.nacre);
  G.add(new THREE.ConeGeometry(0.014, 0.03, 5).rotateZ(-PI / 2), -0.044, 0.02, 0, 0xe0b8a0);
  G.box(0.03, 0.006, 0.02, 0.01, 0, 0, P0.postD);
}

/** Râtelier : deux montants, la traverse, les lances (ou les massues) debout */
function weaponRack(F: Fr, u: number, w: number, ry: number, n = 5, h = 0.36, clubs = false) {
  const G = F.sub(u, 0, w, ry), len = 0.04 * n + 0.04;
  for (const s of [-1, 1]) G.box(0.014, h * 0.55, 0.014, (s * len) / 2, 0, 0, P1.carved);
  G.box(len + 0.02, 0.012, 0.016, 0, h * 0.5, 0, P1.carvedD);
  G.box(len, 0.01, 0.03, 0, 0.004, 0, P0.postD);
  for (let k = 0; k < n; k++) {
    const x = -len / 2 + 0.04 + k * 0.04;
    if (clubs) { G.cyl(0.005, 0.005, h * 0.6, 3, x, 0.01, 0, P1.carvedD); G.add(new THREE.BoxGeometry(0.026, 0.07, 0.01).translate(0, 0.035, 0), x, h * 0.6, 0, P1.carved); }
    else { G.cyl(0.004, 0.004, h, 3, x, 0.01, 0, P0.post); G.add(new THREE.ConeGeometry(0.008, 0.04, 4), x, h + 0.03, 0, P0.basalt); }
  }
}

/** Un guerrier debout, sa lance plantée à côté de lui */
export function guard(F: Fr, u: number, w: number, ry: number, c: number, h = 0.32, up = 0) {
  F.fig(u, w, c, ry, false, 'idle', up);
  const G = F.sub(u, up, w, ry);
  G.cyl(0.004, 0.004, h, 3, 0.04, 0, 0, P0.post);
  G.add(new THREE.ConeGeometry(0.008, 0.04, 4), 0.04, h + 0.02, 0, P0.basalt);
}

/** Deux qui s'exercent au bâton, face à face */
function sparring(F: Fr, u: number, w: number, ry: number, c1: number, c2: number) {
  const G = F.sub(u, 0, w, ry);
  G.fig(-0.07, 0, c1, PI / 2, false, 'run');
  G.fig(0.07, 0, c2, -PI / 2, false, 'cheer');
  G.add(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 3), -0.02, 0.14, 0.02, P1.carved, 0, false, 1.0);
  G.add(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 3), 0.03, 0.16, -0.02, P1.carved, 0, false, -0.7);
}

/** Un frondeur qui fait tourner sa fronde au-dessus de sa tête */
function slinger(F: Fr, u: number, w: number, ry: number, c: number) {
  F.fig(u, w, c, ry, false, 'cheer');
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.TorusGeometry(0.04, 0.002, 3, 8).rotateX(PI / 2), 0.02, 0.29, 0, P0.sennit);
  G.sphere(0.008, 0.06, 0.29, 0, P0.basalt);
}

/** La cible des frondeurs : un poteau, ses calebasses enfilées, le tas de pierres rondes */
function slingTarget(F: Fr, u: number, w: number, seed: number) {
  F.cyl(0.008, 0.01, 0.3, 4, u, 0, w, P0.postD);
  F.box(0.12, 0.008, 0.008, u, 0.26, w, P0.postD);
  for (const s of [-1, 0, 1]) F.sphere(0.02, u + s * 0.05, s ? 0.22 : 0.3, w, hash2(s + 2, 1, seed) > 0.5 ? 0xb8904a : 0xa07a3a, 1.1);
}
function stones(F: Fr, u: number, w: number, n = 7, seed = 1) {
  for (let k = 0; k < n; k++) { const a = k * 2.4, r = k ? 0.018 + (k % 3) * 0.006 : 0; F.sphere(0.009, u + Math.cos(a) * r, 0.006 + (k > 4 ? 0.01 : 0), w + Math.sin(a) * r, hash2(k, 4, seed) > 0.5 ? P0.basalt : P0.basaltL, 0.8); }
}

/** Le grand tambour à fente (lali) couché sur ses cales, ses deux battes */
function slitDrum(F: Fr, u: number, w: number, ry: number, len = 0.3) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.CylinderGeometry(0.05, 0.05, len, 7).rotateZ(PI / 2).scale(1, 0.85, 1), 0, 0.06, 0, P1.carved);
  G.box(len * 0.74, 0.006, 0.018, 0, 0.102, 0, P0.tapaBlack);
  for (const s of [-1, 1]) { G.box(0.03, 0.03, 0.1, s * len * 0.34, 0, 0, P0.postD); G.add(new THREE.CircleGeometry(0.044, 7).rotateY(s * PI / 2), s * (len / 2 + 0.001), 0.06, 0, P1.carvedD); }
  for (const s of [-1, 1]) G.add(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 4), s * 0.05, 0.12, 0.03, P0.post, 0, false, s * 0.7);
}

/** Plate-forme de combat (pūwhara) : quatre hauts poteaux, plancher, garde-corps, et un guerrier dessus */
function fightStage(F: Fr, u: number, w: number, h: number, s = 1, who = true) {
  const G = F.sub(u, 0, w), a = 0.07 * s;
  for (const [x, z] of [[-a, -a], [a, -a], [-a, a], [a, a]]) G.cyl(0.009 * s, 0.011 * s, h + 0.09 * s, 4, x, 0, z, P0.postD);
  G.box(a * 2.4, 0.014, a * 2.4, 0, h, 0, P0.post);
  for (const [x, z, r] of [[0, -a * 1.1, 0], [0, a * 1.1, 0], [-a * 1.1, 0, PI / 2], [a * 1.1, 0, PI / 2]] as V3[]) G.box(a * 2.2, 0.008, 0.008, x, h + 0.07 * s, z, P0.postD, r);
  for (const [x, z] of [[-a, a], [a, a]]) G.sphere(0.016 * s, x, h + 0.1 * s, z, PA.red, 1.2);
  G.add(new THREE.BoxGeometry(0.02, h * 1.12, 0.014).translate(0, (h * 1.12) / 2, 0), a + 0.03, 0, 0.0, P0.post, 0, false, 0.33);
  if (who) guard(G, 0, 0, PI / 4, cloth(2, 2), 0.3, h + 0.014);
}

/** La grande porte sculptée rouge du pā (waharoa) : deux montants à figures, le linteau, la tête au-dessus */
function waharoa(F: Fr, u: number, w: number, h: number, half: number) {
  const G = F.sub(u, 0, w);
  for (const s of [-1, 1]) {
    G.box(0.05, h, 0.045, s * half, 0, 0, PA.red);
    for (let k = 0; k < 3; k++) { G.sphere(0.024, s * half, h * (0.25 + k * 0.27), 0.022, PA.redD, 1.1); for (const e of [-1, 1]) G.add(new THREE.CircleGeometry(0.005, 5), s * half + e * 0.009, h * (0.27 + k * 0.27), 0.046, P1.nacre); }
  }
  G.box(half * 2 + 0.08, 0.05, 0.05, 0, h, 0, PA.red);
  for (let k = 0; k < 7; k++) G.add(new THREE.CircleGeometry(0.007, 5), -half + ((k + 0.5) * half * 2) / 7, h + 0.025, 0.026, P1.nacre);
  G.box(0.05, 0.08, 0.035, 0, h + 0.05, 0, PA.redD);
  G.sphere(0.032, 0, h + 0.16, 0, PA.red, 1.2);
  for (const s of [-1, 1]) G.add(new THREE.CircleGeometry(0.007, 5), s * 0.013, h + 0.165, 0.031, P1.nacre);
}

/**
 * La grande pirogue de guerre (waka taua) le long de x, tirée sur ses rouleaux : la longue coque, la proue sculptée rouge, le
 * très haut étambot sculpté qui se dresse à l'arrière, les pagaies rangées
 */
export function warCanoe(F: Fr, u: number, w: number, ry: number, len = 1.2) {
  const G = F.sub(u, 0, w, ry);
  for (let k = 0; k < 4; k++) G.add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 5).rotateX(PI / 2), -len * 0.36 + k * len * 0.24, 0.014, 0, P0.postD);
  G.add(new THREE.CylinderGeometry(0.05, 0.05, len * 0.8, 7).rotateZ(PI / 2).scale(1, 0.7, 1), 0, 0.06, 0, P1.carvedD);
  for (const s of [-1, 1]) G.add(new THREE.ConeGeometry(0.05, len * 0.12, 7).rotateZ(-s * PI / 2).scale(1, 0.7, 1), s * len * 0.46, 0.06, 0, P1.carvedD);
  G.box(len * 0.8, 0.006, 0.06, 0, 0.095, 0, dark(P1.carvedD, 0.6));
  for (const s of [-1, 1]) G.box(len * 0.82, 0.03, 0.008, 0, 0.08, s * 0.036, PA.red);
  for (let k = 0; k < 9; k++) G.add(new THREE.CircleGeometry(0.006, 5), -len * 0.36 + k * len * 0.09, 0.096, 0.041, P1.nacre);
  // la proue : la figure de proue rouge, son visage tourné vers l'avant ; l'étambot : la haute planche ajourée
  G.box(0.1, 0.08, 0.03, len * 0.5, 0.06, 0, PA.red);
  G.sphere(0.03, len * 0.53, 0.14, 0, PA.redD, 1.2);
  for (const s of [-1, 1]) G.add(new THREE.CircleGeometry(0.007, 5), len * 0.555, 0.15, s * 0.012, P1.nacre, PI / 2);
  G.add(new THREE.BoxGeometry(0.05, 0.62, 0.02).translate(0, 0.31, 0), -len * 0.5, 0.07, 0, PA.red, 0, false, 0.18);
  for (let k = 0; k < 4; k++) G.add(new THREE.BoxGeometry(0.03, 0.06, 0.024).translate(0, 0.03, 0), -len * 0.5 - 0.02 - k * 0.022, 0.16 + k * 0.13, 0, k % 2 ? PA.redD : P0.tapaBlack, 0, false, 0.18);
  for (let k = 0; k < 6; k++) { const x = -len * 0.28 + k * len * 0.1; G.add(new THREE.BoxGeometry(0.008, 0.004, 0.2), x, 0.1, 0.0, P0.post, 0.5); }
}

/**
 * Palissade légère des longs côtés : un rideau de pieux jointifs (le panneau, ses rainures sombres, les pointes en dents de
 * scie) et, de loin en loin, un gros pieu rond à tête rouge, les deux lisses liées
 */
function stakeFence(F: Fr, pts: [number, number][], h: number, step = 0.045, every = 8) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), k = Math.max(1, Math.round(len / step));
    const G = F.sub((x0 + x1) / 2, 0, (z0 + z1) / 2, ry);
    G.box(len, h * 0.94, 0.018, 0, 0, 0, P2.palisade);
    const pos: number[] = [];
    for (let j = 0; j < k; j++) {
      const a = -len / 2 + (j * len) / k, b = a + len / k, y = h * 0.94, t = h * (j % 3 ? 0.06 : 0.09);
      for (const z of [-0.009, 0.009]) faceOut(pos, [a, y, z], [b, y, z], [(a + b) / 2, y + t, z], [0, 0, z]);
    }
    G.add(geo(pos), 0, 0, 0, dark(P2.palisade, 0.9));
    for (let j = 0; j <= k; j += every) { const x = -len / 2 + (j * len) / k; G.cyl(0.012, 0.014, h * 1.3, 4, x, 0, 0.012, dark(P2.palisade, 0.85)); G.sphere(0.018, x, h * 1.3 + 0.012, 0.012, PA.red, 1.2); }
    for (const y of [h * 0.3, h * 0.72]) for (const z of [-0.012, 0.012]) G.box(len, 0.008, 0.006, 0, y, z, P0.sennit);
  }
}

/** Haka : des guerriers en rangs, au même geste (`col` : la teinte de chacun) */
function hakaRows(F: Fr, u: number, w: number, ry: number, rows: number, cols: number, col: (i: number) => number) {
  const G = F.sub(u, 0, w, ry);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) G.fig((j - (cols - 1) / 2) * 0.09, i * 0.09, col(i + j * 2), PI, false, 'cheer');
}

// ---------- Les remparts : la même mécanique de raccord que les européens ----------

/** Miroir d'une géométrie (x → −x, ou z → −z), ses triangles retournés pour rester tournés dehors */
function mirror(g: THREE.BufferGeometry, axis: 'x' | 'z') {
  g.scale(axis === 'x' ? -1 : 1, 1, axis === 'z' ? -1 : 1);
  for (const name of ['position', 'normal', 'color', 'aLight']) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const arr = a.array as Float32Array, n = a.itemSize;
    for (let t = 0; t + 3 * n <= arr.length; t += 3 * n) for (let k = 0; k < n; k++) { const tmp = arr[t + n + k]; arr[t + n + k] = arr[t + 2 * n + k]; arr[t + 2 * n + k] = tmp; }
    a.needsUpdate = true;
  }
  return g;
}
function mirrorAll(q: Parts, axis: 'x' | 'z') { for (const g of q.body) mirror(g, axis); for (const g of q.glow) mirror(g, axis); }

/** Ce qui ondule (bannières, drapeaux) dans un dessin qu'on retournera en miroir ou qu'on tournera */
type Sway = (pv: V3, axis: V3, amp: number, freq: number) => Parts;
function swayKit(map: (pv: V3) => V3, mx: boolean, mz: boolean): { S: Sway; done: () => void } {
  const out: Parts[] = [];
  return {
    S: (pv, axis, amp, freq) => { const m = map([mx ? -pv[0] : pv[0], pv[1], mz ? -pv[2] : pv[2]]), q = K.sway(m, axis, amp, freq); out.push(q); return q; },
    done: () => { for (const q of out) { if (mx) mirrorAll(q, 'x'); if (mz) mirrorAll(q, 'z'); } },
  };
}
/** La bannière du blason d'un rempart, sur son mât (pivot dans le repère du dessin) */
function rampFlag(G: Fr, S: Sway, x: number, y: number, z: number, h: number) {
  G.cyl(0.008, 0.011, h, 4, x, y, z, P1.carved);
  G.sphere(0.016, x, y + h + 0.008, z, PA.red);
  S([x, y + h - 0.02, z], [0, 1, 0], 0.35, 0.9).box(0.17, 0.1, 0.006, 0.095, -0.1, 0, TEAM_FLAG);
}

/** Bras de l'Antiquité, du centre de la case (x = 0) au bord (x = 0,5) : pied de basalte sec, palissade liée, chemin de ronde de perches au dedans (−z) */
function arm1(G: Fr, side: number) {
  const h = (i: number, k: number) => hash2(i, k + side * 7, 71);
  G.box(0.5, 0.17, 0.24, 0.25, 0, 0.03, P0.basalt);
  G.box(0.5, 0.012, 0.25, 0.25, 0.17, 0.03, P0.basaltL);
  for (let i = 0; i < 6; i++) G.box(0.06 + h(i, 1) * 0.03, 0.045 + h(i, 2) * 0.03, 0.012, 0.04 + i * 0.085, 0.02 + (i % 2) * 0.07, 0.152, h(i, 3) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.8));
  for (let i = 0; i < 4; i++) G.box(0.07, 0.04, 0.012, 0.08 + i * 0.12, 0.05 + (i % 2) * 0.06, -0.092, h(i, 4) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.85));
  // la palissade de pieux sur le pied, pointes durcies, deux rangs de ligatures
  for (let i = 0; i < 6; i++) {
    const x = 0.04 + i * 0.084, ph = 0.33 + h(i, 5) * 0.07;
    G.cyl(0.026, 0.03, ph, 5, x, 0.17, 0.07, i % 2 ? P0.post : dark(P0.post, 0.86));
    G.add(new THREE.ConeGeometry(0.026, 0.07, 5).translate(0, 0.035, 0), x, 0.17 + ph, 0.07, i % 3 ? P0.postD : dark(P0.postD, 0.7));
  }
  for (const y of [0.27, 0.43]) for (const z of [0.1, 0.04]) G.rod(0.007, 0.5, 0.25, y, z, P0.sennit);
  // le chemin de ronde : plancher de perches sur deux poteaux, garde-corps
  G.box(0.5, 0.025, 0.17, 0.25, 0.3, -0.155, P0.post);
  for (let i = 0; i < 6; i++) G.box(0.008, 0.026, 0.172, 0.04 + i * 0.085, 0.301, -0.155, P0.postD);
  for (const x of [0.12, 0.38]) G.cyl(0.012, 0.014, 0.3, 4, x, 0, -0.225, P0.postD);
  G.rod(0.006, 0.5, 0.25, 0.43, -0.235, P0.postD);
  for (const x of [0.12, 0.38]) G.box(0.012, 0.12, 0.012, x, 0.325, -0.235, P0.postD);
  // dehors : les pieux de défense plantés en biais
  for (const x of [0.14, 0.36]) G.add(new THREE.ConeGeometry(0.012, 0.2, 4).translate(0, 0.1, 0), x, 0.0, 0.2, P0.postD, 0, false, 0, 0.8);
  // côté est : l'échelle taillée dans un tronc ; côté ouest : une étoffe de tapa pendue à la palissade
  if (side === WALL_E || side === WALL_N) {
    G.add(new THREE.BoxGeometry(0.035, 0.36, 0.02).translate(0, 0.18, 0), 0.25, 0, -0.34, P0.post, 0, false, 0, 0.3);
    for (let i = 0; i < 4; i++) G.box(0.04, 0.012, 0.02, 0.25, 0.06 + i * 0.07, -0.34 + (0.06 + i * 0.07) * 0.31 + 0.012, P0.postD);
  } else {
    G.box(0.13, 0.15, 0.006, 0.3, 0.24, 0.106, P0.tapa);
    tapa(G, 0.3, 0.33, 0.11, 0.13, 0.035);
    tapa(G, 0.3, 0.25, 0.11, 0.13, 0.035, 0, 1);
  }
}

/** Nœud de l'Antiquité : un poteau sculpté en ligne droite ; une tour de basalte et son abri de palmes aux bouts et aux angles */
function node1(G: Fr, k: NodeKind, S: Sway) {
  if (k === 'straight') {
    carvedPost(G, 0, 0, 0.6, 0.05);
    for (let i = 0; i < 2; i++) G.cyl(0.056, 0.056, 0.014, 6, 0, 0.36 + i * 0.05, 0, P0.sennit);
    torch(G, 0, 0.12, 0.4);
    return;
  }
  G.box(0.38, 0.48, 0.38, 0, 0, 0, P0.basalt);
  for (const y of [0.12, 0.24, 0.36]) G.box(0.384, 0.008, 0.384, 0, y, 0, dark(P0.basalt, 0.8));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; G.box(0.07, 0.05, 0.012, Math.sin(a) * 0.192, 0.06 + (i % 3) * 0.12, Math.cos(a) * 0.192, i % 2 ? P0.basaltL : dark(P0.basalt, 0.9), a); }
  G.box(0.42, 0.02, 0.42, 0, 0.48, 0, P0.basaltL);
  for (const [x, z] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) G.cyl(0.012, 0.014, 0.26, 4, x, 0.5, z, P1.carved);
  for (const [x, z, r] of [[0, 0.17, 0], [0, -0.17, 0], [0.17, 0, PI / 2], [-0.17, 0, PI / 2]] as V3[]) G.box(0.34, 0.01, 0.01, x, 0.6, z, P0.postD, r);
  fareRoof(G, 0, 0.76, 0, 0, 0.28, 0.24, { segs: 4, fringe: false, ridge: false });
  conch(G, 0.08, 0.5, 0.06, 0.6);
  torch(G.sub(0, 0, 0), 0.12, 0.22, 0.36);
  G.fig(-0.04, 0.02, cloth(1, 1), 0.4, false, 'idle', 0.5);
  if (k !== 'junction') rampFlag(G, S, -0.15, 1.0, 0.15, 0.24);
}

/**
 * Le remblai des pā en deux gradins, le long de x (de x0 à x0 + len) : talus du bas, banquette herbue, talus du haut, et
 * les touffes d'herbe sur les banquettes (zo : le pied du dehors, zi : le pied du dedans)
 */
function bank(G: Fr, x0: number, len: number, zo: number, zi: number, top: number, seed: number) {
  const m = 0.2;
  G.add(prismX(len, [[zi, 0], [zo, 0], [zo - 0.06, m], [zi + 0.06, m]]), x0, 0, 0, P2.earth);
  G.add(prismX(len, [[zi + 0.11, m], [zo - 0.11, m], [zo - 0.16, top], [zi + 0.15, top]]), x0, 0, 0, dark(P2.earth, 0.9));
  for (const [z, w] of [[zo - 0.085, 0.05], [zi + 0.085, 0.05]]) G.box(len, 0.008, w, x0 + len / 2, m, z, PA.grass);
  G.box(len, 0.008, zo - zi - 0.31, x0 + len / 2, top, (zo + zi) / 2 - 0.02, PA.grass);
  const n = Math.max(2, Math.round(len / 0.1));
  for (let i = 0; i < n; i++) for (const [k, z, y] of [[1, zo - 0.08, m], [2, zi + 0.08, m], [3, zo - 0.03, 0.06]] as V3[]) {
    if (hash2(i, k, seed) < 0.4) continue;
    G.sphere(0.02 + hash2(i, k + 4, seed) * 0.012, x0 + (i + 0.5) * (len / n), y + 0.008, z, hash2(i, k + 8, seed) > 0.5 ? PA.grass : dark(PA.grass, 0.78), 0.55);
  }
}

/** Bras des pā : le remblai de terre herbue, la palissade de pieux au bord du dehors, le fossé ; le guerrier marche sur le remblai */
function arm2(G: Fr, side: number) {
  const top = 0.42, h = (i: number, k: number) => hash2(i, k + side * 5, 73);
  bank(G, 0, 0.5, 0.26, -0.27, top, 73 + side);
  for (let i = 0; i < 3; i++) if (h(i, 1) > 0.4) G.add(new THREE.ConeGeometry(0.009, 0.1, 4).translate(0, 0.05, 0), 0.08 + i * 0.17, 0.2, 0.19, P0.postD, 0, false, 0, 0.5);
  // le chemin de planches au sommet, la palissade au bord du dehors, le fossé et ses pieux
  G.box(0.5, 0.012, 0.09, 0.25, top, -0.02, PA.plank);
  palisade(G.sub(0, top, 0), [[0, 0.075], [0.5, 0.075]], 0.3, 0.05, 7);
  G.box(0.5, 0.008, 0.12, 0.25, 0, 0.33, dark(P2.earth, 0.62));
  for (const x of [0.1, 0.3, 0.45]) G.add(new THREE.ConeGeometry(0.01, 0.12, 4).translate(0, 0.06, 0), x, 0, 0.33, P0.postD, 0, false, 0, 0.3);
  // le dedans : marches de rondins sur le talus, ou la fosse à kūmara sous son petit toit
  if (side === WALL_E || side === WALL_N) for (let k = 0; k < 4; k++) G.add(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5).rotateZ(PI / 2), 0.3, 0.05 + k * 0.1, -0.25 + k * 0.034, P0.postD);
  else { G.box(0.14, 0.03, 0.1, 0.28, 0, -0.34, P0.basalt); G.add(new THREE.BoxGeometry(0.16, 0.012, 0.12).rotateX(0.3), 0.28, 0.05, -0.34, PA.reed); }
}

/** Nœud des pā : un grand pieu à tête rouge en ligne droite ; une plate-forme de combat sur sa butte aux bouts et aux angles */
function node2(G: Fr, k: NodeKind, S: Sway) {
  const top = 0.42;
  if (k === 'straight') {
    G.cyl(0.032, 0.036, top + 0.42, 5, 0, 0, 0.05, P2.palisade);
    G.sphere(0.04, 0, top + 0.46, 0.05, PA.red, 1.2);
    for (const s of [-1, 1]) G.add(new THREE.CircleGeometry(0.008, 5), s * 0.014, top + 0.47, 0.092, P1.nacre);
    G.cyl(0.04, 0.04, 0.016, 5, 0, top + 0.2, 0.05, P0.sennit);
    return;
  }
  terrace(G, 0, -0.02, 0.4, 0.42, top, 61, false);
  G.box(0.36, 0.012, 0.36, 0, top + 0.008, -0.02, PA.plank);
  fightStage(G.sub(0, top, 0), 0, -0.02, 0.34, 1.6);
  palisade(G.sub(0, top, 0), [[-0.2, 0.18], [0.2, 0.18]], 0.22, 0.05, 4);
  if (k !== 'junction') rampFlag(G, S, 0.16, top + 0.5, 0.12, 0.3);
}

const ARM = [arm1, arm1, arm2], NODE = [node1, node1, node2];
const DIRS: number[] = [WALL_N, WALL_E, WALL_S, WALL_W];

/** Le raccord d'un bras à une tour de garde voisine : le mur continue jusqu'à la face de la tour, une porte y est percée */
function towerJoin(a: number, sub: Parts, side: number) {
  const ext = new Parts(), face = 1 - TOWER_R[a], wk = WALK[a];
  ARM[a](new Fr(ext), side);
  for (const k of ['body', 'glow'] as const) for (const g of ext[k]) {
    g.translate(0.5, 0, 0);
    g.computeBoundingBox();
    if (g.boundingBox!.min.x > face + 0.04) { g.dispose(); continue; }
    sub[k].push(g);
  }
  const G = new Fr(sub), dz = a <= 1 ? wk.z : wk.z * 0.5;
  G.box(0.03, 0.26, 0.13, face + 0.012, wk.y - 0.005, dz, 0x24201c);
  for (const s of [-1, 1]) G.box(0.05, 0.28, 0.025, face + 0.01, wk.y - 0.01, dz + s * 0.077, a >= 2 ? PA.red : P1.carved);
  G.box(0.05, 0.03, 0.18, face + 0.01, wk.y + 0.26, dz, a >= 2 ? PA.redD : P1.carvedD);
  G.box(0.14, 0.02, 0.15, face - 0.06, wk.y - 0.02, dz, P0.post);
}

/** Un pan de rempart mahina, selon ses côtés reliés (même masque et mêmes bits que `rampartWall`) */
function rampWall(p: Parts, age: number, mask: number) {
  const a = Math.max(1, Math.min(2, age)), m = mask & 15 ? mask & 15 : WALL_E | WALL_W, towers = (mask >> TOWER_SHIFT) & 15;
  const fz = !!(mask & NODE_FLIP_Z), fx = !!(mask & NODE_FLIP_X);
  const node = new Parts(), sk = swayKit((v) => v, fx, fz);
  NODE[a](new Fr(node), rampartNode(mask), sk.S);
  sk.done();
  if (fx) mirrorAll(node, 'x');
  if (fz) mirrorAll(node, 'z');
  p.body.push(...node.body); p.glow.push(...node.glow);
  for (const bit of DIRS) {
    if (!(m & bit)) continue;
    const sub = new Parts();
    ARM[a](new Fr(sub), bit);
    if (towers & bit) towerJoin(a, sub, bit);
    if ((bit === WALL_E || bit === WALL_W) ? fz : fx) mirrorAll(sub, 'z');
    for (const [list, into] of [[sub.body, p.body], [sub.glow, p.glow]] as const) for (const g of list) {
      if (bit === WALL_E) into.push(g);
      else if (bit === WALL_N) into.push(g.rotateY(PI / 2));
      else if (bit === WALL_W) into.push(mirror(g, 'x'));
      else into.push(mirror(g.rotateY(PI / 2), 'z'));
    }
  }
}

/** Un battant grand ouvert, rabattu vers le dedans (−z) contre le piédroit `s`, hors du passage (|x| < 0,3) */
function leaf(G: Fr, s: number, w: number, h: number, d: number, draw: (L: Fr) => void) {
  const th = -s * (PI / 2), cx = s * (0.3 + d / 2 + 0.006), cz = -0.1 - w / 2;
  draw(G.sub(cx, 0.02, cz, th));
}

/** Porte de l'Antiquité : deux piliers de basalte, la passerelle liée au-dessus (le guetteur y passe), le linteau au tapa */
function gate1(G: Fr, S: Sway) {
  for (const s of [-1, 1]) {
    G.box(0.2, 0.6, 0.3, s * 0.4, 0, 0, P0.basalt);
    for (const y of [0.15, 0.3, 0.45]) G.box(0.204, 0.008, 0.304, s * 0.4, y, 0, dark(P0.basalt, 0.8));
    for (let i = 0; i < 4; i++) G.box(0.06, 0.05, 0.01, s * (0.34 + (i % 2) * 0.1), 0.06 + i * 0.13, 0.152, i % 2 ? P0.basaltL : dark(P0.basalt, 0.88));
    G.box(0.22, 0.02, 0.32, s * 0.4, 0.6, 0, P0.basaltL);
    // les poteaux sculptés du passage, l'abri rond du guetteur sur le pilier
    for (const z of [-0.1, 0.1]) carvedPost(G, s * 0.29, z, 0.78, 0.022, false);
    for (const [x, z] of [[0.34, -0.1], [0.46, -0.1], [0.34, 0.1], [0.46, 0.1]]) G.cyl(0.008, 0.01, 0.18, 4, s * x, 0.8, z, P0.postD);
    fareRoof(G, s * 0.4, 0.98, 0, 0, 0.17, 0.16, { segs: 4, fringe: false, ridge: false });
    torch(G.sub(s * 0.4, 0, 0.17), 0, 0, 0.42);
  }
  // la passerelle de perches au-dessus du passage (le guetteur y marche), son garde-corps, le linteau sculpté et sa frise
  G.box(1.0, 0.025, 0.22, 0, 0.775, 0, P0.post);
  for (let i = 0; i < 10; i++) G.box(0.008, 0.026, 0.222, -0.45 + i * 0.1, 0.776, 0, P0.postD);
  for (const z of [-0.105, 0.105]) G.rod(0.006, 1.0, 0, 0.9, z, P0.postD);
  G.box(0.6, 0.06, 0.05, 0, 0.7, 0.1, P1.carved);
  tapa(G, 0, 0.71, 0.127, 0.56, 0.04);
  G.box(0.6, 0.05, 0.05, 0, 0.7, -0.1, P1.carvedD);
  conch(G, 0.18, 0.8, 0.0, 0.4);
  G.fig(-0.12, 0.02, cloth(1, 2), 0.2, false, 'idle', 0.8);
  rampFlag(G, S, -0.44, 0.8, -0.12, 0.42);
  // les battants de perches liées, ouverts vers le dedans
  for (const s of [-1, 1]) leaf(G, s, 0.27, 0.58, 0.03, (L) => {
    for (let i = 0; i < 6; i++) L.cyl(0.013, 0.014, 0.56 + (i % 2) * 0.03, 4, -0.11 + i * 0.044, 0, 0, P0.post);
    for (const y of [0.12, 0.42]) L.box(0.28, 0.02, 0.034, 0, y, 0, P0.sennit);
  });
  // le seuil, les pierres jetées au pied
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.sphere(0.03, s * (0.33 + i * 0.07), 0.006, 0.21 + (i % 2) * 0.04, i % 2 ? P0.basalt : P0.basaltL, 0.6);
}

/** Porte du pā : deux buttes à palissade, la grande porte rouge sculptée, la plate-forme de combat au-dessus du passage */
function gate2(G: Fr, S: Sway) {
  const top = 0.42;
  for (const s of [-1, 1]) {
    bank(G, s > 0 ? 0.3 : -0.5, 0.2, 0.26, -0.26, top, 80 + s);
    palisade(G.sub(0, top, 0), [[s * 0.31, 0.085], [s * 0.5, 0.085]], 0.3, 0.05, 3);
  }
  // la grande porte : les montants rouges à figures, le linteau, la tête qui regarde le dehors
  waharoa(G, 0, 0.13, 0.84, 0.29);
  for (const s of [-1, 1]) G.box(0.04, 0.86, 0.04, s * 0.29, 0, -0.11, PA.redD);
  // la plate-forme de combat au-dessus du passage : plancher, garde-corps, le guerrier qui guette
  G.box(1.0, 0.025, 0.24, 0, 0.865, 0, PA.plank);
  for (let i = 0; i < 10; i++) G.box(0.008, 0.026, 0.242, -0.45 + i * 0.1, 0.866, 0, PA.plankD);
  G.rod(0.006, 1.0, 0, 0.98, -0.11, P0.postD);
  for (const x of [-0.45, 0.45]) G.cyl(0.006, 0.006, 0.12, 4, x, 0.89, -0.11, P0.postD);
  guard(G, 0.15, -0.04, 0.3, cloth(2, 1), 0.3, 0.89);
  rampFlag(G, S, -0.42, top, -0.05, 0.62);
  // les battants de planches épaisses, ouverts vers le dedans
  for (const s of [-1, 1]) leaf(G, s, 0.27, 0.6, 0.035, (L) => {
    L.box(0.27, 0.6, 0.03, 0, 0, 0, PA.plank);
    for (let i = 0; i < 4; i++) L.box(0.004, 0.6, 0.034, -0.1 + i * 0.066, 0, 0, PA.plankD);
    for (const y of [0.14, 0.44]) L.box(0.27, 0.03, 0.036, 0, y, 0, PA.red);
  });
  G.box(0.5, 0.008, 0.14, 0, 0, 0.34, dark(P2.earth, 0.62));
}

/** La porte de la ville mahina (même rotation et mêmes miroirs que `rampartGate`) ; une tour voisine : une passerelle l'y relie */
function rampGate(p: Parts, age: number, mask: number) {
  const a = Math.max(1, Math.min(2, age)), towers = (mask >> TOWER_SHIFT) & 15, draw = a >= 2 ? gate2 : gate1;
  const join = (sub: Parts, s: number) => {
    const G = new Fr(sub), face = 1 - TOWER_R[a], wk = WALK[a], y = wk.gate - 0.03, x0 = 0.5, x1 = face + 0.02;
    G.box(x1 - x0, 0.03, 0.16, s * (x0 + x1) / 2, y, 0, P0.post);
    for (const z of [-0.08, 0.08]) G.box(x1 - x0, 0.012, 0.012, s * (x0 + x1) / 2, y + 0.14, z, P0.postD);
    G.box(0.03, 0.26, 0.13, s * (face + 0.012), y + 0.03, 0, 0x24201c);
    for (const t of [-1, 1]) G.box(0.05, 0.28, 0.025, s * (face + 0.01), y + 0.025, t * 0.077, a >= 2 ? PA.red : P1.carved);
  };
  if (gateAlongX(mask)) {
    const sub = new Parts(), fz = !!(mask & NODE_FLIP_Z), sk = swayKit((v) => v, false, fz);
    draw(new Fr(sub), sk.S);
    sk.done();
    if (towers & WALL_E) join(sub, 1);
    if (towers & WALL_W) join(sub, -1);
    if (fz) mirrorAll(sub, 'z');
    p.body.push(...sub.body); p.glow.push(...sub.glow);
    return;
  }
  const flip = !(mask & NODE_FLIP_X), sub = new Parts(), sk = swayKit((v) => [-v[2], v[1], v[0]], false, flip);
  draw(new Fr(sub), sk.S);
  sk.done();
  if (towers & WALL_S) join(sub, 1);
  if (towers & WALL_N) join(sub, -1);
  if (flip) mirrorAll(sub, 'z');
  for (const g of sub.body) p.body.push(g.rotateY(-PI / 2));
  for (const g of sub.glow) p.glow.push(g.rotateY(-PI / 2));
}

// ---------- La tour de garde ----------

/** Antiquité : tour carrée de basalte en assises, plate-forme de perches au sommet (le guetteur), abri de palmes, échelle */
function watchtower1(F: Fr) {
  const seed = 7101;
  paepae(F, 0, 0.04, 0.7, 0.62, 0.05, seed, P0.basaltL, false);
  F.box(0.5, 0.98, 0.5, 0, 0.05, 0, P0.basalt);
  for (let k = 1; k < 8; k++) F.box(0.504, 0.008, 0.504, 0, 0.05 + k * 0.12, 0, dark(P0.basalt, 0.78));
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(i / 10) * (PI / 2), u = -0.19 + (i % 4) * 0.125 + (Math.floor(i / 4) % 2) * 0.05, y = 0.1 + (Math.floor((i % 10) / 4) * 0.3 + hash2(i, 2, seed) * 0.2);
    F.box(0.08 + hash2(i, 3, seed) * 0.04, 0.07, 0.012, Math.sin(a) * 0.252 + Math.cos(a) * Math.min(0.19, u), y, Math.cos(a) * 0.252 - Math.sin(a) * Math.min(0.19, u), hash2(i, 1, seed) > 0.6 ? P0.basaltL : 0x8a847c, a);
  }
  // la porte haute et l'échelle taillée, les poteaux gardiens au pied
  F.box(0.12, 0.2, 0.02, 0, 0.3, 0.25, 0x24201c);
  F.box(0.16, 0.03, 0.03, 0, 0.5, 0.255, P1.carved);
  tapa(F, 0, 0.53, 0.27, 0.2, 0.03);
  F.add(new THREE.BoxGeometry(0.05, 0.42, 0.022).translate(0, 0.21, 0), 0.0, 0.05, 0.38, P0.post, 0, false, 0, -0.3);
  for (let i = 0; i < 5; i++) F.box(0.06, 0.012, 0.02, 0.0, 0.1 + i * 0.07, 0.38 - (0.05 + i * 0.07) * 0.31 + 0.01, P0.postD);
  for (const s of [-1, 1]) carvedPost(F, s * 0.2, 0.34, 0.34, 0.02);
  // la plate-forme qui déborde, son garde-corps de perches, l'abri de palmes sur quatre poteaux
  F.box(0.62, 0.03, 0.62, 0, 1.05, 0, P0.post);
  for (let i = 0; i < 7; i++) F.box(0.01, 0.032, 0.62, -0.27 + i * 0.09, 1.051, 0, P0.postD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) pole(F, [s * 0.24, 0.8, t * 0.24], [s * 0.3, 1.05, t * 0.3], 0.012, P0.postD);
  for (const [x, z, r] of [[0, 0.3, 0], [0, -0.3, 0], [0.3, 0, PI / 2], [-0.3, 0, PI / 2]] as V3[]) { F.box(0.6, 0.012, 0.012, x, 1.2, z, P0.postD, r); F.box(0.6, 0.008, 0.008, x, 1.13, z, P0.sennit, r); }
  for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) F.cyl(0.013, 0.015, 0.36, 4, x, 1.08, z, P1.carved);
  fareRoof(F, 0, 1.44, 0, 0.12, 0.38, 0.3, { segs: 4 });
  // le guetteur et sa conque, le râtelier de lances, le tas de pierres de fronde, la bannière
  F.fig(0.1, -0.12, cloth(1, 1), 2.6, false, 'idle', 1.08);
  conch(F, -0.16, 1.08, -0.14, 0.4);
  weaponRack(F, -0.12, 0.2, 0, 4, 0.28);
  stones(F, 0.16, 1.08 > 0 ? -0.18 : 0, 6, seed);
  for (const s of [-1, 1]) torch(F.sub(s * 0.26, 0, 0.26), 0, 0, 0.36);
  banner(F.sub(0, 1.08, 0), 0.28, 0.28, 0.5);
  stonePath(F, [[0, 0.5], [0.05, 0.42]], seed, P0.basaltL, 0.05);
}

/** Pā : la plate-forme de combat haute sur sa butte (pūwhara), son petit toit ouvert, sa palissade */
function watchtower2(F: Fr) {
  const seed = 7201, top = 0.44;
  terrace(F, 0, 0, 0.526, 0.526, top, seed, false);
  for (let k = 0; k < 3; k++) F.add(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5).rotateZ(PI / 2), 0, top * (0.2 + k * 0.32), 0.3 + 0.03 - k * 0.03, P0.postD);
  palisade(F.sub(0, top, 0), [[-0.24, 0.24], [-0.24, -0.24], [0.24, -0.24], [0.24, 0.24], [0.08, 0.24]], 0.2, 0.05, 5);
  // les quatre hauts poteaux rouges, le plancher, le garde-corps, le petit toit de roseaux ouvert
  for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
    F.cyl(0.02, 0.024, 1.05 - top + 0.12, 5, x, top, z, P1.carved);
    for (let k = 0; k < 3; k++) F.cyl(0.026, 0.026, 0.012, 5, x, top + 0.12 + k * 0.16, z, k % 2 ? PA.red : P2.lashBlack);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) pole(F, [s * 0.18, top, t * 0.18], [-s * 0.18, top + 0.5, t * 0.18], 0.008, P0.postD);
  F.box(0.5, 0.03, 0.5, 0, 1.035, 0, PA.plank);
  for (let i = 0; i < 6; i++) F.box(0.008, 0.032, 0.5, -0.21 + i * 0.084, 1.036, 0, PA.plankD);
  for (const [x, z, r] of [[0, 0.24, 0], [0, -0.24, 0], [0.24, 0, PI / 2], [-0.24, 0, PI / 2]] as V3[]) { F.box(0.5, 0.012, 0.012, x, 1.17, z, P0.postD, r); F.box(0.5, 0.04, 0.008, x, 1.065, z, PA.red, r); }
  whare(F.sub(0, 1.065, -0.05), 0, 0, { wd: 0.42, d: 0.36, h: 0.17, open: true, eyes: false });
  // le guetteur et sa lance, le gong de bois, la trompe, la bannière ; au pied, la fosse à kūmara
  guard(F, 0.06, 0.2, 0.2, cloth(2, 2), 0.32, 1.065);
  F.box(0.14, 0.03, 0.03, -0.12, 1.12, 0.2, P1.carved);
  F.add(new THREE.CylinderGeometry(0.012, 0.02, 0.2, 5).rotateZ(PI / 2), -0.1, 1.08, -0.18, P1.carvedD);
  banner(F.sub(0, 1.065, 0), -0.22, 0.22, 0.4, PA.red);
  kumara(F, 0.16, 0.36, 2, 1, seed);
  F.box(0.12, 0.02, 0.08, -0.18, 0, 0.38, P0.basalt);
}

// ---------- La caserne ----------

/** Pavillon carré au toit de palmes en pyramide sur quatre poteaux sculptés (l'abri des tambours) */
function drumHouse(F: Fr, u: number, w: number, s: number, h: number) {
  const G = F.sub(u, 0, w);
  paepae(G, 0, 0, s + 0.1, s + 0.1, 0.06, 7310, P0.basaltL, true);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { G.cyl(0.017, 0.02, h, 5, x * s / 2, 0.06, z * s / 2, P1.carved); for (const y of [0.3, 0.62]) G.box(0.044, 0.026, 0.044, x * s / 2, 0.06 + h * y, z * s / 2, P1.carvedD, PI / 4); }
  for (const [x, z, r] of [[0, s / 2, 0], [0, -s / 2, 0], [s / 2, 0, PI / 2], [-s / 2, 0, PI / 2]] as V3[]) { G.box(s + 0.04, 0.03, 0.03, x, 0.06 + h, z, P1.carvedD, r); tapa(G, x, 0.06 + h + 0.003, z + (r ? 0 : Math.sign(z) * 0.018), s, 0.026, r); }
  const H = 0.3, R = s / 2 + 0.1;
  G.add(new THREE.ConeGeometry(R * 1.414, H, 4, 1, true).translate(0, H / 2, 0), 0, 0.09 + h, 0, P0.thatch, PI / 4);
  for (let k = 0; k < 3; k++) G.add(new THREE.ConeGeometry(R * 1.414 * (1 - k * 0.26) + 0.012, 0.05, 4, 1, true).translate(0, 0.025, 0), 0, 0.09 + h + k * H * 0.26 - 0.01, 0, k % 2 ? dark(P0.thatch, 0.82) : P0.thatchL, PI / 4);
  G.sphere(0.04, 0, 0.09 + h + H, 0, P0.thatchD, 1.2);
  G.rod(0.008, 0.14, 0, 0.09 + h + H + 0.02, 0, P0.postD);
  slitDrum(G.sub(0, 0.06, 0), -0.08, -0.04, 0.3, 0.32);
  slitDrum(G.sub(0, 0.06, 0), 0.12, 0.1, -0.2, 0.22);
  G.fig(0.02, 0.14, cloth(1, 1), PI, false, 'cheer', 0.06);
}

/** Tour de guet liée de perches, sur trois étages (bois de cocotier, ligatures) */
function lashedTower(F: Fr, u: number, w: number, h: number, base: number) {
  const G = F.sub(u, 0, w), t = base * 0.55;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pole(G, [x * base, 0, z * base], [x * t, h, z * t], 0.012, P0.post);
  for (const f of [0.35, 0.68]) { const r = base + (t - base) * f; for (const [x, z, a] of [[0, r, 0], [0, -r, 0], [r, 0, PI / 2], [-r, 0, PI / 2]] as V3[]) G.box(r * 2, 0.01, 0.01, x, h * f, z, P0.sennit, a); }
  for (const s of [-1, 1]) pole(G, [-base, 0, s * base], [base, h * 0.68, s * (base + (t - base) * 0.68)], 0.006, P0.postD);
  G.box(t * 2 + 0.12, 0.02, t * 2 + 0.12, 0, h, 0, P0.post);
  for (const [x, z, a] of [[0, t + 0.06, 0], [0, -t - 0.06, 0], [t + 0.06, 0, PI / 2], [-t - 0.06, 0, PI / 2]] as V3[]) G.box(t * 2 + 0.12, 0.01, 0.01, x, h + 0.08, z, P0.postD, a);
  fareRoof(G, 0, h + 0.16, 0, 0, t + 0.1, 0.14, { segs: 4, fringe: false, ridge: false });
  for (const [x, z] of [[-t, -t], [t, -t], [-t, t], [t, t]]) G.cyl(0.006, 0.006, 0.17, 4, x, h, z, P0.postD);
  G.fig(0, 0, cloth(1, 2), 0.6, false, 'idle', h + 0.01);
}

/** Antiquité : le terrain des guerriers, enclos de basalte, l'abri des tambours à fente, la tour de guet, les exercices */
function barracks1(F: Fr) {
  const seed = 7301, R = 0.9;
  sand(F, seed, 8, 0.8, P0.sand);
  F.box(1.6, 0.006, 1.0, 0, 0, 0.3, dark(P0.sand, 0.92));
  // l'enclos de basalte sec, ouvert devant entre deux poteaux sculptés et leur linteau
  const wall = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.round(len / 0.24);
    F.add(new THREE.BoxGeometry(0.1, 0.16, len), (x0 + x1) / 2, 0.08, (z0 + z1) / 2, P0.basalt, a);
    F.add(new THREE.BoxGeometry(0.12, 0.03, len + 0.02), (x0 + x1) / 2, 0.17, (z0 + z1) / 2, P0.basaltL, a);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; F.add(new THREE.BoxGeometry(0.104, 0.04, 0.06), x0 + (x1 - x0) * t, 0.05 + (i % 2) * 0.06, z0 + (z1 - z0) * t, hash2(i, Math.round(a * 10), seed) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.8), a); }
  };
  wall(-R, -R, R, -R); wall(-R, -R, -R, R); wall(R, -R, R, R); wall(-R, R, -0.24, R); wall(0.24, R, R, R);
  for (const s of [-1, 1]) carvedPost(F, s * 0.22, R, 0.56, 0.026);
  F.box(0.52, 0.04, 0.04, 0, 0.56, R, P1.carvedD);
  tapa(F, 0, 0.565, R + 0.022, 0.48, 0.032);
  for (const s of [-1, 1]) banner(F, s * 0.34, R + 0.06, 0.6);
  // l'abri des tambours au fond, la tour de guet au coin, le long appentis des armes
  drumHouse(F, -0.22, -0.48, 0.42, 0.34);
  lashedTower(F, 0.64, -0.62, 1.1, 0.16);
  const A = F.sub(0.44, 0, -0.74);
  for (let k = 0; k < 3; k++) { A.cyl(0.011, 0.013, 0.26, 4, -0.14 + k * 0.14, 0, 0.08, P1.carved); A.box(0.03, 0.03, 0.03, -0.14 + k * 0.14, 0.2, 0.08, P1.carvedD); }
  for (let k = 0; k < 3; k++) A.cyl(0.01, 0.011, 0.16, 4, -0.14 + k * 0.14, 0, -0.08, P0.postD);
  A.add(new THREE.BoxGeometry(0.38, 0.02, 0.22).rotateX(-0.42), 0, 0.22, 0, P0.thatch);
  for (let k = 0; k < 3; k++) A.add(new THREE.BoxGeometry(0.39, 0.014, 0.05).rotateX(-0.42), 0, 0.17 + k * 0.045, 0.08 - k * 0.07, k % 2 ? dark(P0.thatch, 0.85) : P0.thatchL);
  weaponRack(A, -0.06, 0.0, 0, 5, 0.22, true);
  // le terrain : deux paires qui s'exercent au bâton, le rang des frondeurs face à leurs cibles, le maître d'armes
  sparring(F, -0.38, 0.16, 0.2, cloth(1, 1), cloth(1, 2));
  for (let k = 0; k < 3; k++) slinger(F, -0.72, 0.0 + k * 0.17, PI / 2, cloth(1, k + 1));
  for (let k = 0; k < 3; k++) slingTarget(F, 0.72 - (k % 2) * 0.06, -0.1 + k * 0.2, seed + k);
  stones(F, -0.62, 0.48, 8, seed);
  guard(F, -0.16, 0.56, PI * 0.9, cloth(1, 3), 0.34);
  // la pierre qu'on soulève, les râteliers, le feu, les calebasses d'eau, le chien
  F.sphere(0.06, 0.36, 0.03, 0.58, 0x4a4744, 0.8);
  F.fig(0.44, 0.6, cloth(1, 0), -2.2, false, 'cheer');
  weaponRack(F, 0.62, 0.48, -PI / 2, 5, 0.34);
  umu(F, -0.62, -0.72);
  gourds(F, -0.44, 0.72, 3, seed);
  rolledMats(F, -0.74, 0.66, 0.4, 3);
  dog(F, 0.24, 0.72, 0.6, 0xc8a070, true);
  for (let k = 0; k < 2; k++) F.palm(-0.84 + k * 0.1, -0.86 + (k % 2) * 0.05, 0.62 + k * 0.1);
  bush(F, 0.86, 0.84, 1, 0xf4f0e8);
}

/**
 * Pā : la terrasse des guerriers dans sa palissade, la porte rouge, la plate-forme de combat, le long abri ouvert de
 * l'armurerie, la grande pirogue de guerre, le terrain d'entraînement (deux paires au bâton, le maître d'armes), le pas de tir
 * des frondeurs face aux calebasses, les râteliers, le haka devant le chef de guerre
 */
function barracks2(F: Fr) {
  // (les guerriers torse nu : leur teint et leur pagne rouge, lisibles de loin, au lieu des habits sombres de l'âge)
  const BARE = [0xa8744e, 0x9a6a44, 0xb07a52, PA.red, 0xb8845a];
  const bare = (i: number) => BARE[i % BARE.length];
  const seed = 7401, th = 0.16;
  terrace(F, 0, -0.06, 1.84, 1.72, th, seed, false);
  const T = F.sub(0, th, 0);
  T.box(1.6, 0.004, 0.9, 0, 0.004, 0.1, dark(PA.grass, 0.9));
  // haute palissade au fond et à gauche, basse devant et à droite : on voit la cour
  stakeFence(T, [[-0.86, 0.72], [-0.86, -0.9], [0.86, -0.9]], 0.32, 0.06, 12);
  stakeFence(T, [[0.86, -0.9], [0.86, 0.72], [0.24, 0.72]], 0.15, 0.06, 12);
  stakeFence(T, [[-0.24, 0.72], [-0.86, 0.72]], 0.15, 0.06, 12);
  // la porte rouge, la plate-forme de combat dans l'angle
  waharoa(T, 0, 0.74, 0.5, 0.2);
  fightStage(T, -0.74, -0.78, 0.5, 1.3);
  // le long abri ouvert de l'armurerie au fond : massues et lances rangées, deux qui les entretiennent
  whare(T, 0.18, -0.66, { wd: 0.84, d: 0.4, h: 0.2, open: true });
  weaponRack(T.sub(0.18, 0, -0.66), -0.2, 0.02, 0, 6, 0.3, true);
  weaponRack(T.sub(0.18, 0, -0.66), 0.16, -0.02, 0, 6, 0.36);
  T.fig(0.0, -0.5, bare(3), 0.3, true, 'idle');
  // la grande pirogue de guerre tirée sur ses rouleaux, un qui la calfate
  warCanoe(T, -0.28, -0.2, 0.06, 1.0);
  T.fig(-0.1, -0.06, bare(0), PI, false, 'idle');
  // le terrain d'entraînement : sable bordé de pierres, deux paires au bâton, le maître d'armes et son taiaha
  T.box(0.62, 0.006, 0.38, 0.06, 0.004, 0.4, P0.sand);
  for (const [x, z, w2, d2] of [[0.06, 0.2, 0.64, 0.02], [0.06, 0.6, 0.64, 0.02], [-0.25, 0.4, 0.02, 0.4], [0.37, 0.4, 0.02, 0.4]]) T.box(w2, 0.02, d2, x, 0.004, z, P0.basaltL);
  sparring(T, -0.08, 0.34, 0.3, bare(1), bare(2));
  sparring(T, 0.2, 0.48, -0.4, bare(4), bare(0));
  guard(T, 0.06, 0.24, PI, bare(3), 0.36);
  // le pas de tir des frondeurs, face aux calebasses le long de la palissade, et leur tas de pierres
  for (let k = 0; k < 3; k++) slinger(T, 0.42, -0.1 + k * 0.14, PI / 2, bare(k + 2));
  for (let k = 0; k < 3; k++) slingTarget(T, 0.8, -0.18 + k * 0.17, seed + k);
  stones(T, 0.48, 0.3, 6, seed);
  // le haka sur la place, le chef de guerre face aux rangs
  hakaRows(T, -0.56, 0.18, 0, 2, 3, bare);
  T.fig(-0.56, 0.48, bare(1), 0, false, 'cheer');
  // le gong, le râtelier près de la porte, les bannières, les bêtes
  const g = T.sub(-0.74, 0, -0.32, PI / 2);
  for (const s of [-1, 1]) { g.box(0.026, 0.42, 0.022, s * 0.11, 0, 0, PA.red); g.sphere(0.018, s * 0.11, 0.44, 0, PA.redD, 1.2); }
  g.box(0.26, 0.026, 0.026, 0, 0.38, 0, PA.redD);
  g.box(0.18, 0.05, 0.026, 0, 0.26, 0, P1.carved);
  weaponRack(T, 0.5, 0.62, 0, 5, 0.34);
  for (const s of [-1, 1]) banner(T, s * 0.3, 0.66, 0.56, PA.red);
  hen(T, -0.7, 0.58, 1); pig(T, -0.36, 0.6, 2.2);
}

// ---------- La gare centrale (3 × 3, Industriel) ----------

/** Les trois voies de la gare centrale, en cul-de-sac (le jeu y fait entrer les trains par l'arrière, voir `railway.ts`) */
function terminal3(F: Fr, v: number) {
  const Y = 0.03, ZB = -1.48, ZF = 0.66, HZ0 = 0.86, seed = 7600 + v;
  K.sink(0.03);
  F.box(2.96, 0.012, ZF - ZB + 0.24, 0, Y - 0.012, (ZB + ZF + 0.24) / 2, 0x9a948a);
  for (const x of [-0.9, 0, 0.9]) {
    F.box(0.36, 0.012, ZF - ZB, x, Y - 0.006, (ZB + ZF) / 2, 0xa39a8e);
    for (let z = ZB + 0.05; z < ZF; z += 0.17) F.box(0.24, 0.014, 0.04, x, Y, z, P0.postD);
    for (const d of [-0.06, 0.06]) F.box(0.014, 0.02, ZF - ZB, x + d, Y + 0.014, (ZB + ZF) / 2, P3.iron);
    // le butoir : poutre de bois et ses deux tampons
    F.box(0.26, 0.1, 0.05, x, Y, ZF + 0.02, P0.postD);
    F.box(0.3, 0.04, 0.03, x, Y + 0.08, ZF + 0.005, P3.paintRust);
    for (const d of [-0.08, 0.08]) F.box(0.05, 0.03, 0.03, x + d, Y + 0.1, ZF - 0.01, P3.lime);
  }
  // les quais de corail entre les voies et le long des murs, leur bord chaulé
  for (const [x, w] of [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]] as [number, number][]) {
    F.box(w, 0.08, ZF - ZB - 0.06, x, Y, (ZB + ZF) / 2 + 0.03, P1.coral);
    for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) F.box(0.03, 0.004, ZF - ZB - 0.06, x + s * (w / 2 - 0.02), Y + 0.08, (ZB + ZF) / 2 + 0.03, P3.lime);
  }
  // la halle : murs de chaux bas, piliers, la voûte de tôle peinte verte sur ses arcs de fer, la verrière du faîte
  const L = HZ0 - ZB, zc = (HZ0 + ZB) / 2, WH = 0.32, R = 1.44, HV = 0.66, y0 = Y + WH;
  for (const s of [-1, 1]) {
    F.box(0.06, WH, L, s * 1.46, Y, zc, P3.lime);
    F.box(0.08, 0.03, L, s * 1.46, Y + WH - 0.03, zc, P3.limeD);
    for (let k = 0; k < 7; k++) { const z = ZB + 0.18 + k * 0.33; F.box(0.012, 0.16, 0.12, s * 1.492, Y + 0.08, z, P3.win, 0, true); F.box(0.07, WH, 0.05, s * 1.47, Y, z + 0.165, P3.limeD); }
    tapa(F.sub(s * 1.495, 0, zc, s * PI / 2), 0, Y + 0.27, 0, L - 0.1, 0.035);
  }
  vault(F, 0, y0, ZB, HZ0, R, HV, 12, P3.paintGreen, false, 0, 0.36);
  vault(F, 0, y0, ZB, HZ0, R, HV, 12, P3.paintGreen, false, 0.64, 1);
  vault(F, 0, y0, ZB, HZ0, R, HV, 6, P3.win, true, 0.36, 0.64);
  for (let k = 0; k <= 4; k++) vaultRib(F, 0, y0, ZB + 0.02 + (k * (L - 0.04)) / 4, R, HV, 8, P2.lashBlack, 0.014);
  // les nervures de la tôle, le lanterneau du faîte
  for (const t of [0.06, 0.12, 0.18, 0.24, 0.3, 0.7, 0.76, 0.82, 0.88, 0.94]) { const a = PI * t; F.box(0.012, 0.01, L, Math.cos(a) * (R + 0.008), y0 + Math.sin(a) * (HV + 0.008), zc, dark(P3.paintGreen, 0.78)); }
  F.box(0.4, 0.06, L, 0, y0 + HV + 0.006, zc, dark(P3.paintGreen, 0.85));
  F.box(0.44, 0.012, L + 0.02, 0, y0 + HV + 0.066, zc, P3.paintGreen);
  // le pignon de l'arrière : la grande baie en éventail au-dessus des voies
  for (let k = 0; k < 9; k++) { const a = PI * (0.1 + k * 0.1); pole(F, [0, y0, ZB], [Math.cos(a) * R * 0.98, y0 + Math.sin(a) * HV * 0.98, ZB], 0.008, P2.lashBlack); }
  // le bâtiment des voyageurs : chaux de corail, grand toit de tôle arrondi, véranda à poteaux sculptés, frises de tapa
  const bz = 1.0, BW = 2.5, BD = 0.4, BH = 0.4;
  F.box(BW, 0.04, BD + 0.08, 0, 0, bz, P0.basaltL);
  F.box(BW, BH, BD, 0, 0.04, bz, P3.lime);
  for (let k = 0; k < 8; k++) { const x = -1.05 + k * 0.3; if (Math.abs(x) < 0.2) continue; F.box(0.1, 0.18, 0.012, x, 0.12, bz + BD / 2 + 0.002, P3.win, 0, true); F.box(0.13, 0.03, 0.016, x, 0.3, bz + BD / 2 + 0.004, P3.limeD); F.add(new THREE.CircleGeometry(0.05, 6, 0, PI), x, 0.31, bz + BD / 2 + 0.006, P3.limeD); }
  tapa(F, 0, BH - 0.02, bz + BD / 2 + 0.008, BW - 0.06, 0.04);
  ironRoof(F.sub(0, 0.04 + BH, bz), BW - 0.4, BD / 2 + 0.06, 0.22, P3.paintGreen);
  // la véranda devant : poteaux sculptés, appentis de tôle, banquettes
  for (let k = 0; k < 9; k++) { const x = -1.12 + k * 0.28; F.cyl(0.012, 0.014, 0.32, 4, x, 0, bz + BD / 2 + 0.12, P1.carved); F.box(0.034, 0.03, 0.034, x, 0.16, bz + BD / 2 + 0.12, P1.carvedD); }
  F.add(new THREE.BoxGeometry(BW + 0.04, 0.014, 0.18).rotateX(0.2), 0, 0.37, bz + BD / 2 + 0.07, P3.paintRust);
  for (let k = 0; k < 14; k++) F.box(0.006, 0.012, 0.18, -1.2 + k * 0.185, 0.385, bz + BD / 2 + 0.07, dark(P3.paintRust, 0.75));
  // la tour de l'horloge au milieu : chaux, cadrans, frise, petit toit de tôle arrondi, le drapeau
  const tx = 0, tz = bz + 0.06, TH = 1.22;
  F.box(0.3, TH, 0.3, tx, 0.04, tz, P3.lime);
  for (const y of [0.5, 0.9]) F.box(0.32, 0.03, 0.32, tx, y, tz, P3.limeD);
  for (const [ry, ox, oz] of [[0, 0, 0.151], [PI / 2, 0.151, 0], [-PI / 2, -0.151, 0]] as V3[]) {
    F.add(new THREE.CircleGeometry(0.09, 10), tx + ox, TH - 0.18, tz + oz, 0xf6f0e0, ry, true);
    F.add(new THREE.PlaneGeometry(0.01, 0.07).translate(0, 0.03, 0), tx + ox * 1.03, TH - 0.18, tz + oz * 1.03, 0x2a2a2e, ry);
    F.add(new THREE.PlaneGeometry(0.05, 0.01).translate(0.02, 0, 0), tx + ox * 1.03, TH - 0.18, tz + oz * 1.03, 0x2a2a2e, ry);
    F.add(new THREE.PlaneGeometry(0.08, 0.14), tx + ox * 1.01, 0.66, tz + oz * 1.01, P3.win, ry, true);
  }
  tapa(F, tx, TH - 0.06, tz + 0.152, 0.28, 0.04);
  F.box(0.2, 0.28, 0.012, tx, 0.04, tz + 0.152, P1.carvedD);
  ironRoof(F.sub(tx, 0.04 + TH, tz), 0.04, 0.2, 0.2, P3.paintRust);
  flag(F, tx, tz, 0.4 + 0.24 + TH, P2.lashBlack);
  // la place devant : réverbères, massifs, voyageurs et leurs malles, le porteur, la charrette de coprah, les vélos
  for (const x of [-1.3, -0.5, 0.5, 1.3]) gasLamp(F, x, 1.42, 0.34);
  for (const s of [-1, 1]) { flowerBed(F, s * 1.24, 1.36, 0.26, 0.07, seed + s); breadfruit(F, s * 1.3, -1.6 + 0.3, 0.46, seed + s); }
  for (const [x, z, k, r] of [[-0.7, 1.4, 0, 0.3], [-0.6, 1.43, 1, -0.4], [0.38, 1.41, 2, 2.8], [0.9, 1.38, 3, 0]] as number[][]) F.fig(x, z, cloth(3, k), r);
  luggage(F, -0.84, 1.4, 1); luggage(F, 0.52, 1.4, 2);
  bike(F, 1.08, 1.4, P3.paintBlue, 0.3);
  // sur les quais : voyageurs qui attendent, sacs de coprah, chariot à bagages, chef de gare et son drapeau rouge
  const QY = Y + 0.08;
  for (const [x, z, k, r] of [[-0.45, 0.3, 0, 0.2], [-0.5, 0.0, 1, -0.6], [0.4, 0.2, 2, 2.6], [0.52, -0.3, 3, 1.3], [-1.3, 0.1, 4, 1.6], [1.28, -0.2, 0, -1.5]] as number[][]) F.fig(x, z, cloth(3, k), r, false, 'idle', QY);
  F.fig(0.45, 0.52, P3.paintBlue, PI, false, 'idle', QY);
  F.box(0.03, 0.02, 0.004, 0.42, QY + 0.16, 0.5, P3.paintRust);
  sacks(F.sub(0, QY, 0), 1.3, -0.7, 6);
  sacks(F.sub(0, QY, 0), -1.3, -0.9, 5);
  F.box(0.14, 0.03, 0.09, -0.42, QY + 0.04, -0.5, P0.post); luggage(F.sub(0, QY + 0.07, 0), -0.42, -0.5, 0);
  for (const x of [-0.45, 0.45]) for (const z of [-1.0, 0.2]) gasLamp(F.sub(0, QY, 0), x, z, 0.3);
  // la grue à eau des locomotives au bout du quai, la citerne
  F.cyl(0.03, 0.035, 0.04, 6, 1.3, QY, -1.3, P2.lashBlack); F.cyl(0.014, 0.016, 0.34, 5, 1.3, QY + 0.04, -1.3, P2.lashBlack);
  F.add(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 5).rotateZ(PI / 2), 1.21, QY + 0.36, -1.3, P2.lashBlack);
  waterTank(F.sub(0, QY, 0), -1.3, -1.32, P3.paintGreen, 1.2);
}

// ---------- Les petites gares (2 × 2) ----------

/** La voie devant le quai (le jeu y fait passer les trains : z = 0,34) et le quai d'en face */
function stationTrack(F: Fr, sleeper: number, far: number, edge: number) {
  const y = 0.03;
  K.sink(0.03);
  F.box(1.9, 0.012, 0.36, 0, y - 0.006, 0.34, 0xa39a8e);
  for (let x = -0.92; x <= 0.92; x += 0.11) F.box(0.04, 0.016, 0.24, x, y, 0.34, sleeper);
  for (const z of [0.28, 0.4]) F.box(1.9, 0.02, 0.014, 0, y + 0.016, z, P3.iron);
  F.box(1.9, 0.08, 0.32, 0, 0.03, 0.74, far);
  F.box(1.9, 0.004, 0.03, 0, 0.11, 0.6, edge);
  F.box(1.9, 0.08, 0.38, 0, 0.03, -0.03, far);
  F.box(1.9, 0.004, 0.04, 0, 0.11, 0.14, edge);
}

/** Industriel : la petite gare de chaux au toit de tôle bleu arrondi, l'auvent de tôle sur poteaux sculptés */
function station3(F: Fr, v: number) {
  const seed = 7700 + v, QY = 0.11, bz = -0.6, W = 1.1, D = 0.42, H = 0.36;
  stationTrack(F, P0.postD, P1.coral, P3.lime);
  F.box(W + 0.06, 0.04, D + 0.06, -0.2, 0.03, bz, P0.basaltL);
  F.box(W, H, D, -0.2, 0.07, bz, P3.lime);
  for (const x of [-0.62, -0.44, 0.04, 0.22]) { F.box(0.08, 0.15, 0.012, x, 0.14, bz + D / 2 + 0.002, P3.win, 0, true); for (const s of [-1, 1]) F.box(0.03, 0.15, 0.008, x + s * 0.055, 0.14, bz + D / 2 + 0.006, P3.paintBlue); }
  F.box(0.14, 0.24, 0.014, -0.2, 0.07, bz + D / 2 + 0.003, P1.carvedD);
  tapa(F, -0.2, H + 0.02, bz + D / 2 + 0.008, W - 0.04, 0.036);
  F.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12).rotateX(PI / 2), -0.2, 0.36, bz + D / 2 + 0.012, 0xf6f0e0, 0, true);
  F.box(0.004, 0.03, 0.004, -0.2, 0.36, bz + D / 2 + 0.02, 0x2a2a2a);
  ironRoof(F.sub(-0.2, 0.07 + H, bz), W - 0.34, D / 2 + 0.08, 0.22, P3.paintBlue);
  F.cyl(0.03, 0.035, 0.14, 6, 0.12, 0.07 + H + 0.1, bz - 0.06, P3.limeD);
  // l'auvent de tôle rouille sur ses poteaux sculptés, son lambrequin découpé
  for (let i = 0; i < 4; i++) carvedPost(F.sub(0, QY, 0), -0.72 + i * 0.48, -0.02, 0.3, 0.012, false);
  F.add(new THREE.BoxGeometry(1.7, 0.014, 0.42).rotateX(0.14), 0, 0.43, -0.06, P3.paintRust);
  for (let k = 0; k < 16; k++) F.box(0.006, 0.012, 0.42, -0.8 + k * 0.107, 0.445, -0.06, dark(P3.paintRust, 0.75));
  for (let k = 0; k < 17; k++) F.add(new THREE.ConeGeometry(0.026, 0.045, 3).rotateX(PI), -0.8 + k * 0.1, 0.385, 0.15, P3.lime);
  // l'abri de palmes du quai d'en face, son banc
  for (const x of [0.12, 0.48]) carvedPost(F.sub(0, QY, 0), x, 0.82, 0.24, 0.01, false);
  fareRoof(F, 0.3, QY + 0.24, 0.78, 0.3, 0.14, 0.12, { segs: 3, fringe: false });
  seat(F.sub(0, QY, 0), 0.3, 0.8, PI, P3.paintGreen, 0.24);
  // les voyageurs, leurs malles et leurs paniers, le chef de gare au drapeau, la citerne, le coprah, les poules
  for (const [x, z, k, r] of [[-0.42, -0.1, 0, PI], [-0.3, -0.04, 1, 2.8], [0.1, -0.12, 2, 3.4], [0.32, -0.06, 3, 2.6]] as number[][]) F.fig(x, z, cloth(3, k), r, false, 'idle', QY);
  F.fig(0.74, 0.06, P3.paintBlue, -PI / 2, false, 'idle', QY); F.box(0.04, 0.03, 0.004, 0.7, QY + 0.1, 0.08, P3.paintRust);
  luggage(F.sub(0, QY, 0), -0.12, -0.16, v);
  gourds(F.sub(0, QY, 0), 0.5, -0.14, 3, seed);
  waterTank(F, 0.62, -0.6, P3.paintGreen, 1.1);
  sacks(F, 0.76, -0.82, 5, 0.3);
  for (const x of [-0.9, 0.9]) gasLamp(F.sub(0, QY, 0), x, 0.02, 0.3);
  gasLamp(F.sub(0, QY, 0), -0.6, 0.82, 0.26);
  flowerBed(F, -0.2, -0.32, 0.5, 0.06, seed, P3.lime);
  breadfruit(F, -0.86, -0.78, 0.46, seed);
  bike(F, 0.42, -0.86, P3.paintGreen, 0.2);
  hen(F, 0.36, -0.34, 1); hen(F, 0.46, -0.3, 2.4, 0xe8e0d0);
}

/** Moderne : la gare sous son toit papillon de tôle et de bois lamellé, sa citerne, l'auvent de lattes, le grand tapa sur le mur */
function station4(F: Fr, v: number) {
  const seed = 7800 + v, QY = 0.11, bz = -0.6;
  stationTrack(F, 0xb8b4ac, P4.concreteD, 0xf2c84b);
  F.box(1.16, 0.05, 0.5, -0.25, 0.03, bz, P4.concreteD);
  F.box(1.08, 0.3, 0.42, -0.25, 0.08, bz, P4.concrete);
  F.box(0.98, 0.22, 0.012, -0.25, 0.1, bz + 0.212, P4.glass, 0, true);
  for (let k = 0; k < 8; k++) F.box(0.016, 0.24, 0.02, -0.72 + k * 0.134, 0.09, bz + 0.22, P4.glulam);
  // le grand motif de tapa sur le mur aveugle du bout
  F.box(0.012, 0.26, 0.38, -0.795, 0.09, bz, P0.tapa);
  for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) F.add(new THREE.CircleGeometry(0.028, 3), -0.802, 0.13 + j * 0.08, bz - 0.15 + k * 0.075, (k + j) % 2 ? P0.tapaBrown : P0.tapaBlack, -PI / 2, false, (k + j) % 2 ? PI / 2 : -PI / 2);
  butterflyRoof(F, -0.25, 0.39, bz, 1.2, 0.27, 0.24, P4.steel);
  for (let k = 0; k < 5; k++) F.box(0.03, 0.03, 0.03, -0.8 + k * 0.28, 0.36, bz + 0.22, P4.glulamD);
  waterTank(F, 0.42, bz, P4.concrete, 0.9);
  K.solar(F.p, -0.5, 0.48, bz - 0.12, 2, 0.12, 0.08);
  // l'auvent du quai : poutres de bois lamellé sur poteaux, brise-soleil de lattes
  for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4; F.box(0.026, 0.3, 0.026, x, QY, -0.12, P4.glulamD); pole(F, [x, QY + 0.3, -0.12], [x, QY + 0.32, 0.14], 0.012, P4.glulam); }
  F.box(1.7, 0.02, 0.03, 0, QY + 0.3, -0.12, P4.glulam);
  for (let k = 0; k < 22; k++) F.box(0.014, 0.012, 0.34, -0.8 + k * 0.076, QY + 0.33, -0.02, k % 2 ? P4.glulam : P4.glulamD);
  F.box(1.72, 0.014, 0.018, 0, QY + 0.32, 0.15, 0xf2c84b);
  // l'abri du quai d'en face sous son petit toit papillon
  for (const x of [0.06, 0.54]) F.box(0.02, 0.24, 0.02, x, QY, 0.84, P4.glulamD);
  butterflyRoof(F, 0.3, QY + 0.24, 0.8, 0.52, 0.09, 0.2, P4.steel);
  F.box(0.44, 0.18, 0.006, 0.3, QY + 0.02, 0.875, P4.glass, 0, true);
  seat(F.sub(0, QY, 0), 0.3, 0.8, PI, P4.glulam, 0.26);
  // l'écran des départs, les voyageurs, les vélos et la voiture, les lampadaires, les cordylines
  F.box(0.012, 0.16, 0.012, 0.3, QY + 0.14, -0.1, P4.steel); F.box(0.22, 0.07, 0.014, 0.3, QY + 0.2, -0.1, P4.solar); F.box(0.18, 0.04, 0.004, 0.3, QY + 0.215, -0.092, 0xffb84a, 0, true);
  for (const [x, z, k, r] of [[-0.5, -0.1, 0, PI], [-0.36, -0.04, 1, 2.8], [0.0, -0.14, 5, 3.2], [0.56, -0.08, 2, 2.4], [0.18, 0.76, 3, 0]] as number[][]) F.fig(x, z, cloth(4, k), r, false, 'idle', QY);
  luggage(F.sub(0, QY, 0), -0.22, -0.18, v + 1);
  for (let k = 0; k < 4; k++) bike(F, 0.5 + k * 0.1, -0.78, cloth(4, k), PI / 2);
  car(F, 0.64, -0.46, PI / 2, P3.paintRust);
  for (const x of [-0.9, 0.9]) modernLamp(F.sub(0, QY, 0), x, -0.18, 0.32);
  modernLamp(F.sub(0, QY, 0), -0.6, 0.82, 0.28);
  for (let k = 0; k < 5; k++) bush(F, -0.86 + k * 0.12, -0.3, 0.7, k % 2 ? 0xd8484a : 0xf4f0e8);
  surfRack(F, 0.32, -0.36, seed);
}

/** Planches de surf à leur râtelier, à la gare du bord de mer */
function surfRack(F: Fr, u: number, w: number, seed: number) {
  F.box(0.2, 0.012, 0.03, u, 0.1, w, P4.glulamD);
  for (const s of [-1, 1]) F.box(0.012, 0.1, 0.03, u + s * 0.09, 0, w, P4.glulamD);
  for (let k = 0; k < 4; k++) F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.17, 6).scale(1, 1, 0.22).translate(0, 0.085, 0), u - 0.06 + k * 0.04, 0, w + 0.02, [0xf4f0e8, 0xe0b04a, P3.paintBlue, 0xd8786c][(k + seed) % 4], 0, false, 0, -0.2);
}

/** Futuriste, gare à grande vitesse : le long auvent de nacre tressée en coque renversée au-dessus du quai */
function station5(F: Fr, v: number) {
  const seed = 7900 + v, QY = 0.11, bz = -0.6;
  stationTrack(F, P5.shellD, P5.shellD, P5.neon);
  F.box(1.9, 0.006, 0.03, 0, 0.112, 0.6, P5.neon, 0, 'neon');
  F.box(1.9, 0.006, 0.03, 0, 0.112, 0.14, P5.neon, 0, 'neon');
  // le hall : une lentille de nacre basse sur ses pilotis, sa bande de verre perle
  stilts(F, -0.3, bz, 0.6, 0.2, 0.1, P5.shellD, 0.01);
  F.box(1.1, 0.02, 0.46, -0.3, 0.1, bz, P5.shellD);
  nacreShell(F, -0.3, 0.12, bz, 0.62, 0.22, 0.26);
  F.box(0.16, 0.16, 0.006, -0.3, 0.12, bz + 0.235, P5.pearlGlass, 0, true);
  solarSail(F, 0.38, 0.12, bz - 0.05, 0.55, 0.5);
  // le long auvent : coque tressée renversée sur des arcs, ses rangs, la ligne de néon du faîte
  for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4; pole(F, [x, QY, -0.18], [x, QY + 0.34, -0.06], 0.012, P5.shellD); pole(F, [x, QY, 0.08], [x, QY + 0.34, -0.02], 0.01, P5.shellD); }
  shell(F, 0, QY + 0.3, -0.04, 1.5, [[0.22, 0], [0.18, 0.08], [0.08, 0.13], [0, 0.14]], P5.shell, { segs: 5 });
  shell(F, 0, QY + 0.3, -0.04, 1.5, [[0.21, -0.012], [0.17, 0.06], [0.06, 0.11]], P5.weave, { segs: 5 });
  for (const f of [0.03, 0.07, 0.1]) shell(F, 0, QY + 0.3 + f, -0.04, 1.5, [[0.22 - f * 1.1 + 0.004, 0], [0.22 - f * 1.1, 0.008]], P5.shellD, { segs: 5 });
  F.box(1.5, 0.008, 0.012, 0, QY + 0.445, -0.04, P5.neon, 0, 'neon');
  // l'abri du quai d'en face : petite coque de nacre, ses lanternes
  for (const x of [0.06, 0.54]) F.cyl(0.008, 0.01, 0.22, 4, x, QY, 0.84, P5.shellD);
  nacreShell(F, 0.3, QY + 0.2, 0.8, 0.34, 0.1, 0.1, P5.shell, { neon: false });
  seat(F.sub(0, QY, 0), 0.3, 0.8, PI, P5.shellD, 0.26);
  // les voyageurs, les bornes, les jardins de coraux en bacs, les lanternes, le drone porteur
  for (const [x, z, k, r] of [[-0.46, -0.1, 0, PI], [-0.3, -0.02, 1, 2.8], [0.06, -0.12, 2, 3.3], [0.44, -0.06, 3, 2.6], [-0.2, 0.78, 4, 0]] as number[][]) F.fig(x, z, cloth(5, k), r, false, 'idle', QY);
  for (const x of [-0.66, 0.66]) { F.box(0.04, 0.14, 0.03, x, QY, -0.16, P5.shellD); F.box(0.034, 0.05, 0.004, x, QY + 0.08, -0.144, P5.pearlGlass, 0, true); }
  for (const x of [-0.85, 0.85]) { F.box(0.14, 0.05, 0.1, x, 0.03, -0.62, P5.shellD); coralGarden(F.sub(0, 0.08, 0), x, -0.62, 0.05, seed, 5); }
  for (const x of [-0.92, 0.92]) shellLamp(F.sub(0, QY, 0), x, 0.0, 0.3);
  shellLamp(F, 0.66, -0.84, 0.3);
  F.box(0.05, 0.01, 0.05, 0.6, 0.62, -0.3, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.cyl(0.012, 0.012, 0.003, 8, 0.6 + s * 0.03, 0.63, -0.3 + t * 0.03, P5.neon, 'neon');
  for (let k = 0; k < 6; k++) F.cyl(0.004, 0.004, 0.08 + hash2(k, 1, seed) * 0.05, 3, 0.4 + k * 0.08, 0.03, -0.9, P5.algae);
}

/** Futuriste, gare maglev : les grandes côtes de nacre qui enjambent la voie, la tour au compas d'étoiles */
function maglev5(F: Fr, v: number) {
  const seed = 8000 + v, QY = 0.11, bz = -0.58;
  stationTrack(F, P5.shellD, P5.shell, P5.neon);
  F.box(1.9, 0.006, 0.03, 0, 0.112, 0.6, P5.neon, 0, 'neon');
  F.box(1.9, 0.006, 0.03, 0, 0.112, 0.14, P5.neon, 0, 'neon');
  // les côtes : des arcs de nacre du quai au quai d'en face, au-dessus de la voie, leur néon au sommet
  for (let i = 0; i < 6; i++) {
    const x = -0.85 + i * 0.34, zc = 0.32, R = 0.5, Hh = 0.82, n = 8;
    for (let k = 0; k < n; k++) {
      const a0 = PI * (k / n), a1 = PI * ((k + 1) / n);
      pole(F, [x, QY + Math.sin(a0) * Hh, zc + Math.cos(a0) * R], [x, QY + Math.sin(a1) * Hh, zc + Math.cos(a1) * R], 0.016, k === 3 || k === 4 ? P5.shellD : P5.shell);
    }
    F.box(0.014, 0.012, 0.06, x, QY + Hh + 0.012, zc, P5.neon, 0, 'neon');
  }
  F.box(1.8, 0.02, 0.03, 0, QY + 0.83, 0.32, P5.shellD);
  for (const z of [0.12, 0.52]) F.box(1.8, 0.014, 0.02, 0, QY + 0.66, z, P5.weave);
  // le hall : deux lentilles de nacre l'une sur l'autre, l'entrée de verre perle
  F.box(1.0, 0.03, 0.44, -0.4, 0.03, bz, P5.shellD);
  nacreShell(F, -0.4, 0.06, bz, 0.56, 0.21, 0.24);
  nacreShell(F, -0.48, 0.3, bz - 0.04, 0.32, 0.15, 0.16, P5.shell, { neon: false });
  F.box(0.18, 0.18, 0.006, -0.4, 0.06, bz + 0.215, P5.pearlGlass, 0, true);
  // la tour de l'ascenseur : fût de verre perle, ses anneaux, le compas d'étoiles en couronne au sommet, la voile solaire
  const tx = 0.5, tz = -0.6, TH = 1.15;
  F.cyl(0.06, 0.07, TH, 8, tx, 0.03, tz, P5.pearlGlass, true);
  for (let y = 0.15; y < TH; y += 0.16) F.cyl(0.074, 0.074, 0.014, 8, tx, y, tz, P5.shell);
  F.cyl(0.11, 0.08, 0.06, 8, tx, TH, tz, P5.shell);
  starRing(F, tx, TH + 0.08, tz, 0.2, 0.008);
  starRing(F, tx, TH + 0.16, tz, 0.13, 0.006);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; F.add(new THREE.OctahedronGeometry(0.014), tx + Math.cos(a) * 0.2, TH + 0.1, tz + Math.sin(a) * 0.2, P5.neon2, 0, 'neon'); }
  solarSail(F, tx + 0.22, 0.03, tz - 0.12, 0.72, -0.4);
  // l'abri d'en face, les voyageurs, les lanternes, les bacs d'algues, le drone
  nacreShell(F, 0.3, QY + 0.18, 0.8, 0.3, 0.09, 0.08, P5.shell, { neon: false });
  for (const x of [0.08, 0.52]) F.cyl(0.008, 0.01, 0.2, 4, x, QY, 0.84, P5.shellD);
  for (const [x, z, k, r] of [[-0.6, -0.08, 0, PI], [-0.42, -0.02, 1, 2.6], [0.0, -0.12, 2, 3.3], [0.3, -0.06, 3, 2.9], [0.66, 0.74, 4, -0.5]] as number[][]) F.fig(x, z, cloth(5, k), r, false, 'idle', QY);
  for (const x of [-0.92, 0.92]) shellLamp(F.sub(0, QY, 0), x, 0.02, 0.3);
  for (let k = 0; k < 4; k++) { F.box(0.1, 0.05, 0.08, -0.85 + k * 0.13, 0.03, -0.88, P5.shellD); F.sphere(0.03, -0.85 + k * 0.13, 0.1, -0.88, k % 2 ? P5.algae : TARO, 0.8); }
  coralGarden(F, 0.82, -0.86, 0.08, seed, 6);
}

// ---------- L'arcologie-récif (3 × 3) ----------

/** Un récif habité en gradins arrondis sur ses pilotis dans le lagon, jardins de taro et d'algues sur chaque gradin */
function arcology5(F: Fr, v: number) {
  const seed = 8100 + v, zc = -0.2;
  // le lagon qui baigne le pied, sa margelle de nacre, le quai devant
  F.box(3.0, 0.01, 3.0, 0, 0, 0, P5.shellD);
  shell(F, 0, 0.004, zc, 0.6, [[1.12, 0], [1.12, 0.012]], WATER, { segs: 7, cap: 'top' });
  shell(F, 0, 0.0, zc, 0.6, [[1.17, 0], [1.15, 0.03]], P5.shell, { segs: 7 });
  const tiers = [[0.6, 1.0], [0.52, 0.83], [0.42, 0.66], [0.32, 0.5], [0.22, 0.35]], th = 0.24, y0 = 0.14;
  stilts(F, 0, zc, 0.6, 0.94, y0, P5.shellD, 0.018, 5);
  tiers.forEach(([m, r], k) => {
    const y = y0 + k * th, nr = tiers[k + 1]?.[1] ?? 0;
    shell(F, 0, y, zc, m, [[r * 0.97, 0], [r, 0.06], [r * 0.99, th - 0.02]], P5.shell, { segs: 6 });
    shell(F, 0, y + 0.07, zc, m, [[r + 0.005, 0], [r * 0.995 + 0.005, 0.08]], P5.pearlGlass, { segs: 6, glow: true });
    shell(F, 0, y + 0.17, zc, m, [[r * 0.995 + 0.006, 0], [r * 0.99 + 0.006, 0.012]], dark(P5.shell, 0.86), { segs: 6 });
    shell(F, 0, y + th - 0.02, zc, m, [[r * 0.99, 0], [r * 0.99, 0.02]], k % 2 ? P5.algae : dark(TARO, 0.95), { segs: 6, cap: 'top' });
    shell(F, 0, y + th, zc, m, [[r * 0.99 + 0.004, 0], [r * 0.99 + 0.004, 0.006]], P5.neon, { segs: 6, glow: 'neon' });
    // le jardin du gradin : taros, algues, petits palmiers, les bulles d'habitation posées dessus
    const ring = stadium(m, (r + nr) / 2 + 0.02, 6);
    ring.forEach(([a, b], i) => {
      if (k < tiers.length - 1 && i % 2 === 0) F.sphere(0.035, a, y + th + 0.012, zc + b, hash2(i, k, seed) > 0.5 ? TARO : 0x6fae4e, 0.75);
      else if (k < tiers.length - 1 && i % 4 === 1) F.add(new THREE.ConeGeometry(0.03, 0.08, 4), a, y + th + 0.04, zc + b, P5.algae, i);
    });
    if (k > 0 && k < tiers.length - 1) for (let i = 0; i < 2 + (k === 1 ? 1 : 0); i++) {
      const [a, b] = ring[(i * 5 + k * 3) % ring.length];
      nacreShell(F, a * 0.98, y + th, zc + b * 0.98, 0.06, 0.07, 0.08, P5.shell, { ry: Math.atan2(a, b), neon: false });
    }
    if (k > 0) for (let i = 0; i < 2; i++) { const [a, b] = ring[(i * 7 + k) % ring.length]; F.fig(a, zc + b + 0.01, cloth(5, i + k), Math.atan2(a, b) + PI, false, 'idle', y + th); }
  });
  // le sommet : le compas d'étoiles en couronne de piliers et de néon, deux coques nacrées, les voiles solaires
  const top = y0 + tiers.length * th;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; F.cyl(0.012, 0.014, i % 3 ? 0.14 : 0.24, 4, Math.cos(a) * 0.3, top, zc + Math.sin(a) * 0.26, P5.shellD); }
  starRing(F, 0, top + 0.14, zc, 0.3, 0.008);
  starRing(F, 0, top + 0.26, zc, 0.18, 0.006);
  nacreShell(F, -0.12, top, zc + 0.02, 0.16, 0.12, 0.2);
  nacreShell(F, 0.2, top, zc - 0.06, 0.08, 0.09, 0.14, P5.shell, { neon: false });
  solarSail(F, -0.28, top + 0.1, zc - 0.12, 0.7, 0.4 + v * 0.3);
  solarSail(F, 0.1, top + 0.1, zc - 0.2, 0.9, -0.3);
  solarSail(F, 0.4, top - th + 0.1, zc + 0.1, 0.55, 1.1);
  // les deux tubes d'ascenseur de verre perle sur la façade, leurs anneaux
  for (const s of [-1, 1]) {
    const x = s * 0.56, z = zc + 0.98;
    F.cyl(0.05, 0.05, top - 0.1, 7, x, 0.02, z, P5.pearlGlass, true);
    for (let y = 0.2; y < top - 0.1; y += 0.24) F.cyl(0.056, 0.056, 0.016, 7, x, y, z, P5.shell);
    F.cyl(0.07, 0.056, 0.04, 7, x, top - 0.1, z, P5.shell);
  }
  // les cascades qui descendent des gradins, la grande baie de verre perle de l'entrée
  F.box(0.28, 0.34, 0.012, 0, y0, zc + 1.006, P5.pearlGlass, 0, true);
  F.box(0.32, 0.03, 0.03, 0, y0 + 0.34, zc + 1.006, P5.shellD);
  for (const s of [-1, 1]) F.box(0.004, top - 0.3, 0.06, s * 1.302, 0.2, zc, 0xb8d0e0, 0, true);
  // devant : le quai de nacre, les va'a, les passerelles, les jardins de coraux, les lanternes, les promeneurs
  F.box(2.6, 0.02, 0.28, 0, 0.0, 1.32, P5.shell);
  F.box(2.6, 0.008, 0.02, 0, 0.022, 1.2, P5.neon, 0, 'neon');
  for (const s of [-1, 1]) { F.box(0.16, 0.02, 0.36, s * 0.3, 0.0, 1.06, P5.shellD); for (const z of [0.92, 1.18]) F.box(0.004, 0.06, 0.004, s * 0.3 + 0.07, 0.02, z, P5.shellD); }
  vaa(F.sub(0, 0.008, 0), -0.8, 1.0, 0.2, 0.36, P5.shellD);
  vaa(F.sub(0, 0.008, 0), 0.82, 0.96, -0.3, 0.34, P0.post);
  coralGarden(F.sub(0, 0.01, 0), -1.2, 0.8, 0.12, seed, 8);
  coralGarden(F.sub(0, 0.01, 0), 1.2, 0.78, 0.12, seed + 1, 8);
  for (const x of [-1.2, -0.6, 0.6, 1.2]) shellLamp(F.sub(0, 0.02, 0), x, 1.4, 0.3);
  for (const [x, z, k, r] of [[-0.4, 1.34, 0, 0.3], [-0.3, 1.38, 1, 2.6], [0.5, 1.3, 2, -0.5], [1.0, 1.36, 3, 2.2], [0.1, 1.42, 4, 0]] as number[][]) F.fig(x, z, cloth(5, k), r, false, 'idle', 0.02);
  kid(F.sub(0, 0.02, 0), -0.95, 1.3, cloth(5, 2), 0.4);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) F.palm(s * (1.24 - k * 0.07), -1.24 + k * 0.1, 0.52 + k * 0.08);
  F.box(0.05, 0.01, 0.05, -0.9, 1.0, 0.2, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.cyl(0.012, 0.012, 0.003, 8, -0.9 + s * 0.03, 1.01, 0.2 + t * 0.03, P5.neon, 'neon');
}

// ---------- L'institut de recherche (2 × 2) ----------

/** Le grand anneau dressé du compas d'étoiles, les laboratoires en coques, le bassin à vagues et sa pirogue d'essai */
function research5(F: Fr, v: number) {
  const seed = 8200 + v, cz = -0.32, cy = 0.74;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P5.shellD);
  paepae(F, 0, cz, 0.7, 0.4, 0.08, seed, P0.basaltL, false);
  // l'anneau : deux cercles de nacre croisés, le néon, la sphère de verre perle au centre, les étoiles
  F.add(new THREE.TorusGeometry(0.58, 0.03, 4, 28), 0, cy, cz, P5.shell);
  F.add(new THREE.TorusGeometry(0.54, 0.008, 3, 28), 0, cy, cz, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.46, 0.022, 4, 24), 0, cy, cz, P5.shellD, PI / 2);
  F.add(new THREE.TorusGeometry(0.4, 0.018, 4, 22).rotateX(PI / 2), 0, cy, cz, P5.weave);
  F.sphere(0.1, 0, cy - 0.05, cz, P5.pearlGlass, 1, true);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; F.add(new THREE.OctahedronGeometry(0.018), Math.cos(a) * 0.58, cy + Math.sin(a) * 0.58, cz + 0.03, P5.neon2, 0, 'neon'); }
  for (const s of [-1, 1]) { pole(F, [s * 0.3, 0.08, cz], [s * 0.42, cy - 0.38, cz], 0.026, P0.basalt); F.box(0.14, 0.06, 0.14, s * 0.3, 0.08, cz, P0.basaltL); }
  // les deux laboratoires : longues coques nacrées sur pilotis, leurs passerelles
  for (const s of [-1, 1]) {
    const x = s * 0.66, z = -0.4;
    stilts(F, x, z, 0.16, 0.16, 0.12, P5.shellD, 0.01);
    F.box(0.3, 0.02, 0.58, x, 0.12, z, P5.shellD);
    nacreShell(F, x, 0.14, z, 0.26, 0.13, 0.22, P5.shell, { ry: PI / 2 });
    F.box(0.006, 0.08, 0.1, x - s * 0.15, 0.17, z + 0.1, P5.pearlGlass, 0, true);
    F.box(0.2, 0.012, 0.08, s * 0.44, 0.12, z + 0.12, P5.shell);
  }
  // le bassin à vagues : la cuve de verre perle, l'eau, la pirogue d'essai, les batteurs de houle, le portique et sa nacelle
  const bx = 0.3, bw = 0.5, bzz = 0.42;
  F.box(bw + 0.06, 0.08, 0.5, bx, 0, bzz, P5.shell);
  F.box(bw, 0.004, 0.44, bx, 0.078, bzz, WATER);
  for (let k = 0; k < 4; k++) F.box(bw - 0.04, 0.008, 0.012, bx, 0.08, bzz - 0.16 + k * 0.1, 0x7aa8b8);
  vaa(F.sub(0, 0.08, 0), bx, bzz + 0.02, 0.4, 0.22, P5.shellD);
  for (let k = 0; k < 4; k++) F.box(0.1, 0.06, 0.012, bx - 0.18 + k * 0.12, 0.08, bzz - 0.24, P5.shellD);
  for (const s of [-1, 1]) F.box(0.02, 0.4, 0.02, bx + s * 0.3, 0.0, bzz, P5.shellD);
  F.box(0.62, 0.03, 0.03, bx, 0.4, bzz, P5.shell);
  F.cyl(0.003, 0.003, 0.12, 3, bx + 0.12, 0.28, bzz, P2.lashBlack);
  F.sphere(0.04, bx + 0.12, 0.25, bzz, P5.pearlGlass, 1, true);
  F.add(new THREE.TorusGeometry(0.04, 0.005, 3, 10).rotateX(PI / 2), bx + 0.12, 0.25, bzz, P5.neon, 0, 'neon');
  // la serre des graines et des plants du pays, sous ses arceaux
  const gx = -0.5, gz = 0.46;
  for (let k = 0; k < 4; k++) F.add(new THREE.TorusGeometry(0.14, 0.008, 3, 10, PI), gx - 0.15 + k * 0.1, 0, gz, P5.shellD, PI / 2);
  F.add(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 10, 1, true, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2).rotateY(PI / 2), gx, 0.0, gz, P5.pearlGlass, PI / 2, true);
  for (let k = 0; k < 6; k++) F.sphere(0.03, gx - 0.12 + (k % 3) * 0.12, 0.02, gz - 0.05 + Math.floor(k / 3) * 0.1, k % 2 ? TARO : 0x6fae4e, 0.8);
  // les chercheurs, la voile solaire, les lanternes, le drone, les bancs
  for (const [x, z, k, r] of [[0.06, 0.1, 0, 0.4], [-0.08, 0.14, 1, -0.6], [0.62, 0.42, 2, -PI / 2], [-0.22, 0.4, 3, 1.4], [0.4, 0.06, 4, 2.4]] as number[][]) F.fig(x, z, cloth(5, k), r);
  solarSail(F, 0.84, 0.0, 0.84, 0.6, -0.6);
  for (const x of [-0.9, 0.9]) shellLamp(F, x, 0.1, 0.3);
  seat(F, -0.1, 0.76, 0, P5.shellD, 0.2);
  F.box(0.05, 0.01, 0.05, -0.5, 0.86, 0.1, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.cyl(0.012, 0.012, 0.003, 8, -0.5 + s * 0.03, 0.87, 0.1 + t * 0.03, P5.neon, 'neon');
  coralGarden(F, -0.84, -0.86, 0.08, seed, 6);
}

// ---------- La ferme marine (3 × 3) ----------

/** La ferme perlière et ses algues : le lagon et ses lignes de nacre, la maison de greffe sur pilotis, la grande voile-éolienne */
function offshore5(F: Fr, v: number) {
  const seed = 8300 + v;
  // le terre-plein de corail au fond, le lagon devant, sa margelle
  F.box(3.0, 0.03, 0.9, 0, 0, -1.05, P1.coral);
  F.box(3.0, 0.006, 2.1, 0, 0, 0.45, WATER);
  for (const s of [-1, 1]) F.box(0.06, 0.04, 2.1, s * 1.47, 0, 0.45, P1.coralD);
  F.box(3.0, 0.04, 0.06, 0, 0, 1.47, P1.coralD);
  F.box(3.0, 0.04, 0.05, 0, 0, -0.6, P5.shellD);
  // les lignes de perles : flotteurs noirs sur leurs filins, les huîtres qui pendent, les piquets d'amarre
  for (let j = 0; j < 4; j++) {
    const z = -0.32 + j * 0.3, x0 = -1.32, x1 = 0.3;
    F.box(x1 - x0, 0.003, 0.003, (x0 + x1) / 2, 0.014, z, P2.lashBlack);
    for (const x of [x0, x1]) F.cyl(0.01, 0.012, 0.08, 4, x, 0, z, P5.shellD);
    for (let k = 0; k < 11; k++) { const x = x0 + 0.08 + k * 0.146; F.sphere(0.018, x, 0.016, z, k % 2 ? P2.pearl : 0x24222a, 0.8); }
  }
  // les bacs des grands bénitiers près du quai
  for (let k = 0; k < 3; k++) {
    const x = -1.1 + k * 0.32, z = 1.2;
    F.box(0.26, 0.03, 0.16, x, 0, z, P5.shellD);
    for (let i = 0; i < 4; i++) F.sphere(0.024, x - 0.09 + i * 0.06, 0.03, z, [0x6a5ab8, 0x3e6a8a, 0x8a7ab8, 0x5a7a4a][(i + k) % 4], 0.6);
  }
  // la maison de greffe sur pilotis au-dessus du lagon, sa terrasse, la passerelle qui la relie au quai
  const hx = 0.86, hz = 0.18;
  stilts(F, hx, hz, 0.3, 0.22, 0.14, P5.shellD, 0.012, 3);
  F.box(0.66, 0.02, 0.5, hx, 0.14, hz, P5.shellD);
  nacreShell(F, hx, 0.16, hz - 0.04, 0.28, 0.17, 0.22);
  F.box(0.12, 0.12, 0.006, hx, 0.18, hz + 0.135, P5.pearlGlass, 0, true);
  solarSail(F, hx + 0.24, 0.16, hz - 0.12, 0.42, 0.8);
  for (let z = -0.56; z < hz - 0.24; z += 0.07) F.box(0.14, 0.012, 0.06, hx - 0.06, 0.08, z, P5.shell);
  for (const z of [-0.5, -0.3]) for (const s of [-1, 1]) F.cyl(0.006, 0.006, 0.08, 4, hx - 0.06 + s * 0.06, 0, z, P5.shellD);
  F.box(0.004, 0.004, 0.66, hx - 0.13, 0.13, -0.24, P5.neon, 0, 'neon');
  // la pirogue de récolte amarrée, chargée de paniers ; la seconde au milieu des lignes, ses deux plongeurs
  vaa(F.sub(0, 0.006, 0), 0.62, 0.62, 0.2, 0.4, P5.shellD);
  for (let k = 0; k < 3; k++) F.cyl(0.02, 0.016, 0.03, 6, 0.54 + k * 0.07, 0.04, 0.62, P1.mat);
  vaa(F.sub(0, 0.006, 0), -0.5, 0.15, -0.1, 0.36, P0.post);
  F.fig(-0.5, 0.15, cloth(5, 2), 1.6, true, 'idle', 0.04);
  for (const x of [-0.2, -0.86]) { F.sphere(0.02, x, 0.004, 0.32, SKIN, 0.8); F.add(new THREE.TorusGeometry(0.03, 0.004, 3, 8).rotateX(PI / 2), x, 0.006, 0.32, 0xf4f0e8); }
  // le radeau de travail au bout des lignes : plancher de nacre, ses flotteurs, deux qui remontent une ligne, les paniers
  const rx = -0.62, rz = 0.86;
  F.box(0.4, 0.02, 0.26, rx, 0.01, rz, P5.shellD);
  for (const s2 of [-1, 1]) F.add(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 6).rotateZ(PI / 2), rx, 0.012, rz + s2 * 0.1, P5.shell);
  F.fig(rx - 0.08, rz - 0.04, cloth(5, 4), PI, false, 'cheer', 0.03);
  F.fig(rx + 0.1, rz + 0.02, cloth(5, 1), -2.6, true, 'idle', 0.03);
  for (let k = 0; k < 3; k++) F.cyl(0.022, 0.016, 0.035, 6, rx + 0.02 + k * 0.05, 0.03, rz + 0.08, P1.mat);
  F.add(new THREE.BoxGeometry(0.003, 0.003, 0.3), rx - 0.08, 0.02, rz - 0.26, P2.lashBlack);
  // la pirogue à voile qui rentre, sa voile en pince de crabe
  const sv = F.sub(1.06, 0.006, 1.06, -0.5);
  vaa(sv, 0, 0, 0, 0.4, P0.post);
  sv.cyl(0.005, 0.006, 0.3, 4, 0.02, 0.04, 0, P0.postD);
  sv.add(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.02, 0.06, 0), new THREE.Vector3(-0.14, 0.36, 0), new THREE.Vector3(0.14, 0.32, 0), new THREE.Vector3(0.02, 0.06, 0), new THREE.Vector3(0.14, 0.32, 0), new THREE.Vector3(-0.14, 0.36, 0)]), 0, 0, 0, P1.mat);
  sv.fig(-0.08, 0, cloth(5, 0), PI / 2, true, 'idle', 0.03);
  // les bouées qui balisent la ferme
  for (const [x, z] of [[-1.38, -0.46], [0.42, -0.46], [-1.38, 0.66], [0.42, 0.66]]) { F.cyl(0.018, 0.022, 0.05, 6, x, 0, z, 0xf0c848); F.sphere(0.012, x, 0.06, z, P5.neon, 1, 'neon'); }
  // le terre-plein : la grande halle de tri en coque tressée, la table des perles sous son auvent, les séchoirs d'algues
  nacreShell(F, -0.55, 0.03, -1.15, 0.62, 0.2, 0.26, P5.weave);
  F.box(0.2, 0.18, 0.006, -0.55, 0.03, -0.94, P5.pearlGlass, 0, true);
  for (const s of [-1, 1]) F.cyl(0.008, 0.008, 0.26, 4, -0.1 + s * 0.2, 0.03, -0.72, P5.shellD);
  F.add(new THREE.BoxGeometry(0.5, 0.01, 0.24).rotateX(0.2), -0.1, 0.3, -0.8, P5.shell);
  F.box(0.34, 0.06, 0.12, -0.1, 0.03, -0.8, P5.shellD);
  for (let k = 0; k < 10; k++) F.sphere(0.008, -0.24 + (k % 5) * 0.07, 0.095, -0.83 + Math.floor(k / 5) * 0.05, k % 3 ? P2.pearl : P1.nacre);
  for (const [x, r] of [[-0.24, PI], [0.06, PI]]) F.fig(x, -0.68, cloth(5, x * 10), r, true, 'idle', 0.03);
  for (let j = 0; j < 3; j++) {
    const x = 0.36 + j * 0.24, z = -1.1, G = F.sub(x, 0.03, z);
    for (const s of [-1, 1]) G.cyl(0.006, 0.007, 0.26, 4, s * 0.09, 0, 0, P5.shellD);
    G.box(0.2, 0.008, 0.008, 0, 0.25, 0, P5.shellD);
    for (let k = 0; k < 5; k++) G.box(0.026, 0.12 + hash2(k, j, seed) * 0.06, 0.004, -0.07 + k * 0.035, 0.24 - 0.16, 0, k % 2 ? P5.algae : dark(P5.algae, 0.8));
  }
  // la grande voile-éolienne, mât de nacre et voile en pince de crabe, au coin du terre-plein
  const mx = -1.25, mz = -1.25;
  F.cyl(0.05, 0.07, 0.1, 6, mx, 0.03, mz, P0.basalt);
  solarSail(F, mx, 0.13, mz, 1.3, 0.7 + v * 0.2, P4.solar);
  F.box(0.004, 0.004, 0.4, mx, 1.45, mz, P5.neon, 0, 'neon');
  F.sphere(0.03, mx, 1.56, mz, P5.neon2, 1, 'neon');
  // les lanternes, les paniers d'huîtres, le chien, les promeneurs sur le quai
  for (const x of [-1.3, -0.2, 0.4, 1.3]) shellLamp(F.sub(0, 0.03, 0), x, -0.64, 0.26);
  for (let k = 0; k < 4; k++) F.cyl(0.024, 0.018, 0.04, 6, 1.1 + (k % 2) * 0.06, 0.03, -0.9 - Math.floor(k / 2) * 0.06, P1.mat);
  F.fig(1.2, -0.76, cloth(5, 1), -2.4, false, 'idle', 0.03);
  F.fig(0.18, -0.66, cloth(5, 3), 0.2, false, 'idle', 0.03);
  dog(F.sub(0, 0.03, 0), 1.0, -0.74, 0.4, 0xc8a070, true);
  coralGarden(F.sub(0, 0.006, 0), 1.1, 1.0, 0.14, seed, 9);
  coralGarden(F.sub(0, 0.006, 0), -0.2, 1.1, 0.1, seed + 1, 7);
  cocos(F.sub(0, 0.03, 0), 1.36, -1.36, 5);
  for (let k = 0; k < 2; k++) F.palm(1.3 + k * 0.08, -1.2 - k * 0.14, 0.6 + k * 0.1);
}

// ---------- L'aiguillage de la vague ----------

const DRAW: Partial<Record<KindId, Partial<Record<number, (F: Fr, o: ModelOpts) => void>>>> = {
  arcology: { 5: (F, o) => arcology5(F, o.v % 3) },
  research: { 5: (F, o) => research5(F, o.v % 3) },
  offshore: { 5: (F, o) => offshore5(F, o.v % 3) },
  terminal: { 3: (F, o) => terminal3(F, o.v % 3) },
  station: { 3: (F, o) => station3(F, o.v % 3), 4: (F, o) => station4(F, o.v % 3), 5: (F, o) => station5(F, o.v % 3) },
  maglev: { 5: (F, o) => maglev5(F, o.v % 3) },
  watchtower: { 1: watchtower1, 2: watchtower2 },
  barracks: { 1: barracks1, 2: barracks2 },
  wall: { 1: (F, o) => rampWall(F.p, 1, o.mask ?? 0), 2: (F, o) => rampWall(F.p, 2, o.mask ?? 0) },
  gate: { 1: (F, o) => rampGate(F.p, 1, o.mask ?? 0), 2: (F, o) => rampGate(F.p, 2, o.mask ?? 0) },
};

/** La taille pour laquelle chaque sorte est dessinée (une ancienne restée plus petite garde le modèle commun recoloré) */
const SIZE: Partial<Record<KindId, number>> = { arcology: 3, research: 2, offshore: 3, terminal: 3, station: 2, maglev: 2, watchtower: 1, barracks: 2, wall: 1, gate: 1 };

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const d = DRAW[kind]?.[age];
  if (!d || size !== SIZE[kind]) return false;
  d(F, o);
  return true;
}

