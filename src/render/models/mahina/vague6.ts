import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { COCO, Fr, K, P0, P1, carvedPost, cloth, dark, drum, sand, tapa, torch, umu } from './kit';
import { PA, doubleCanoe as paCanoe, kumara, palisade } from './pa';
import { breadfruit, dog, gourds as ipu, hen, kavaBowl, kid, pig, stonePath } from './vie';

/**
 * Vague 6 des Mahina : les loisirs et la vie publique. Le terrain de lutte et l'arène des champions, la plateforme des chefs
 * (acropole, la même aux deux âges), dessinés pour 3 × 3. Le théâtre, les thermes, la taverne, le marché, le cimetière et le
 * trilithe de la victoire, à la norme de détail, sont dans `maquette/`. Origine au centre du lot, façade vers +z. Paires et
 * noms : `src/civ-mahina/vague6.ts`
 */

const SKIN = 0xe8b894, HAIR = 0x2a221e, GRASS = 0x7a9a52, TRUNK = 0x6a5a4a;

// ---------- Petites pièces de la vague ----------

function geo(pos: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** Un quadrilatère (a, b, c, d dans l'ordre) dont la face regarde du côté de n */
function quad(out: number[], a: number[], b: number[], c: number[], d: number[], n: number[]) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * n[0] + ny * n[1] + nz * n[2] >= 0) out.push(...a, ...b, ...c, ...a, ...c, ...d);
  else out.push(...a, ...c, ...b, ...a, ...d, ...c);
}

/** Une perche droite d'un point à un autre (repère local) */
function pole(F: Fr, a: [number, number, number], b: [number, number, number], r: number, c: number, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/**
 * Gradins en arc de cercle (ou d'ellipse, ez < 1) autour de (u, w) : chaque marche [r0, r1, hauteur] a son dessus, sa
 * contremarche et ses deux bouts, la dernière son mur extérieur. Angle 0 vers +z, de a0 à a1. `lip` : la bordure de pierre
 * au bord de chaque marche ; `slope` : au lieu du mur extérieur, un talus herbu de cette largeur
 */
function arcSteps(F: Fr, u: number, w: number, ez: number, steps: [number, number, number][], a0: number, a1: number, segs: number, top: number, wall: number, lip?: number, slope = 0) {
  const T: number[] = [], W: number[] = [], L: number[] = [];
  const P = (r: number, a: number, y: number) => [u + Math.sin(a) * r, y, w + Math.cos(a) * r * ez];
  const full = a1 - a0 > Math.PI * 1.99;
  steps.forEach(([r0, r1, y], k) => {
    const yb = k ? steps[k - 1][2] : 0;
    for (let i = 0; i < segs; i++) {
      const t0 = a0 + ((a1 - a0) * i) / segs, t1 = a0 + ((a1 - a0) * (i + 1)) / segs, tm = (t0 + t1) / 2;
      const out = [Math.sin(tm), 0, Math.cos(tm) / ez];
      quad(T, P(r0, t0, y), P(r1, t0, y), P(r1, t1, y), P(r0, t1, y), [0, 1, 0]);
      quad(W, P(r0, t0, yb), P(r0, t1, yb), P(r0, t1, y), P(r0, t0, y), [-out[0], 0, -out[2]]);
      if (lip !== undefined) quad(L, P(r0 - 0.004, t0, y + 0.006), P(r0 + 0.026, t0, y + 0.006), P(r0 + 0.026, t1, y + 0.006), P(r0 - 0.004, t1, y + 0.006), [0, 1, 0]);
      if (k === steps.length - 1) {
        if (slope > 0) quad(T, P(r1, t0, y), P(r1, t1, y), P(r1 + slope, t1, 0), P(r1 + slope, t0, 0), [out[0], 0.6, out[2]]);
        else quad(W, P(r1, t0, 0), P(r1, t1, 0), P(r1, t1, y), P(r1, t0, y), out);
      }
    }
    if (!full) for (const [t, s] of [[a0, -1], [a1, 1]]) {
      const n = [Math.cos(t) * s, 0, -Math.sin(t) * ez * s];
      quad(W, P(r0, t, 0), P(r1, t, 0), P(r1, t, y), P(r0, t, y), n);
      if (slope > 0 && k === steps.length - 1) quad(W, P(r1, t, 0), P(r1 + slope, t, 0), P(r1, t, y), P(r1, t, y), n);
    }
  });
  F.add(geo(T), 0, 0, 0, top);
  F.add(geo(W), 0, 0, 0, wall);
  if (lip !== undefined) F.add(geo(L), 0, 0, 0, lip);
}

/** Spectateur assis des gradins, en quelques boîtes (les foules) ; `up` : bras levés, il acclame */
function fan(F: Fr, u: number, v: number, w: number, ry: number, c: number, up = false) {
  const G = F.sub(u, v, w, ry);
  G.box(0.05, 0.062, 0.032, 0, 0.008, 0, c);
  G.box(0.03, 0.03, 0.03, 0, 0.07, 0, SKIN);
  G.box(0.032, 0.01, 0.032, 0, 0.098, -0.002, HAIR);
  if (up) for (const s of [-1, 1]) G.box(0.012, 0.05, 0.014, s * 0.031, 0.066, 0, c);
}

/** Une foule assise le long d'un arc (de a0 à a1, rayon r, à la hauteur v), tournée vers le centre ; quelques places vides */
function crowdArc(F: Fr, u: number, w: number, ez: number, r: number, v: number, a0: number, a1: number, n: number, age: number, seed: number) {
  for (let i = 0; i < n; i++) {
    if (hash2(i, 1, seed) < 0.18) continue;
    const t = a0 + ((a1 - a0) * (i + 0.5)) / n, x = u + Math.sin(t) * r, z = w + Math.cos(t) * r * ez;
    fan(F, x, v, z, Math.atan2(u - x, w - z), cloth(age, i * 7 + seed), hash2(i, 2, seed) > 0.78);
  }
}

/** Bannière aux couleurs du blason sur sa perche, qui ondule */
function banner(F: Fr, u: number, w: number, h: number, c = TEAM_BANNER) {
  F.cyl(0.007, 0.009, h, 4, u, 0, w, P0.postD);
  F.sphere(0.014, u, h + 0.01, w, PA.red);
  const [x, z] = F.at(u, w), R = F.ry, sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.4, 0.8), cx = Math.cos(R) * 0.055, cz = -Math.sin(R) * 0.055;
  sw.box(0.1, 0.22, 0.008, cx, -0.23, cz, c, R);
  sw.box(0.102, 0.02, 0.01, cx, -0.04, cz, TEAM_B, R);
  sw.box(0.102, 0.014, 0.01, cx, -0.2, cz, P0.tapaBlack, R);
}

/** Porte sculptée rouge du pā (waharoa) : deux montants à têtes, le linteau, ses yeux de nacre */
function gate(F: Fr, u: number, w: number, wd: number, h: number, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) {
    G.box(0.05, h, 0.04, s * wd / 2, 0, 0, PA.red);
    for (let k = 1; k < 4; k++) G.box(0.056, 0.012, 0.046, s * wd / 2, (h * k) / 4.4, 0, PA.redD);
    G.sphere(0.03, s * wd / 2, h + 0.02, 0, PA.redD, 1.2);
    for (const t of [-1, 1]) G.add(new THREE.CircleGeometry(0.006, 5), s * wd / 2 + t * 0.011, h + 0.026, 0.028, P1.nacre);
  }
  G.box(wd + 0.1, 0.05, 0.046, 0, h - 0.05, 0, PA.red);
  for (let k = 0; k < 5; k++) G.add(new THREE.CircleGeometry(0.006, 5), -wd / 2 + 0.04 + (k * (wd - 0.08)) / 4, h - 0.025, 0.024, P1.nacre);
  G.sphere(0.036, 0, h + 0.03, 0, PA.redD, 1.25);
}

/** Grand arbre (banian, ou arbre à fer) : tronc épais, racines aériennes, houppier en grosses touffes */
function banyan(F: Fr, u: number, w: number, h: number, seed: number) {
  F.cyl(0.045, 0.075, h * 0.56, 7, u, 0, w, TRUNK);
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + seed; F.cyl(0.007, 0.01, h * 0.5, 3, u + Math.cos(a) * 0.11, 0, w + Math.sin(a) * 0.11, 0x7a6a58); }
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9 + seed, d = k ? 0.19 : 0, s = k ? 0.15 : 0.2;
    F.add(new THREE.IcosahedronGeometry(s, 0).scale(1.25, 0.62, 1.25), u + Math.cos(a) * d, h * 0.62 + (k ? hash2(k, 3, seed) * 0.1 : 0.14), w + Math.sin(a) * d, [0x3f7a36, 0x4a8a3e, 0x5a9a48][k % 3], a);
  }
}

/** Cordyline (ti) : la tige fine, son bouquet de feuilles rouges ou vertes */
function ti(F: Fr, u: number, w: number, h = 0.16, red = true) {
  F.cyl(0.004, 0.005, h, 3, u, 0, w, 0x6a5a48);
  for (let k = 0; k < 5; k++) F.add(new THREE.ConeGeometry(0.012, 0.06, 3).translate(0, 0.03, 0), u, h - 0.01, w, k % 2 ? (red ? 0x7a2a3a : 0x4f8a3e) : (red ? 0x9a3a48 : 0x5fa84a), k * 1.26, false, 0.7);
}

/** Natte d'ombre à plat sur quatre poteaux, en bandes de pandanus de teintes inégales (un auvent de marché) */
function matAwning(F: Fr, u: number, w: number, wd: number, d: number, h: number, ry = 0, c = P1.mat, posts = P0.post) {
  const G = F.sub(u, 0, w, ry);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) G.cyl(0.007, 0.008, h + (b < 0 ? 0.03 : 0), 4, (a * wd) / 2 - a * 0.01, 0, (b * d) / 2 - b * 0.01, posts);
  const n = Math.max(3, Math.round(wd / 0.06));
  for (let k = 0; k < n; k++) G.add(new THREE.BoxGeometry(wd / n + 0.004, 0.008, d + 0.03).rotateX(0.12), -wd / 2 + ((k + 0.5) * wd) / n, h + 0.016 + (k % 2) * 0.003, 0, [c, dark(c, 0.88), dark(c, 1.08), dark(c, 0.94)][Math.floor(hash2(k, 5, Math.round(wd * 100)) * 4)]);
  G.box(wd + 0.01, 0.022, 0.006, 0, h - 0.004, d / 2 + 0.014, dark(c, 0.75));
}

/** Natte posée par terre, chargée de vivres (poissons, taros, ignames, régimes, cocos, étoffes) */
function goodsMat(F: Fr, u: number, w: number, ry: number, kind: number, seed: number) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.2, 0.004, 0.14, 0, 0, 0, hash2(1, 2, seed) > 0.5 ? P1.mat : dark(P1.mat, 0.9));
  for (let k = 0; k < 4; k++) {
    const x = -0.05 + (k % 2) * 0.1, z = -0.03 + Math.floor(k / 2) * 0.06;
    if (kind === 0) G.add(new THREE.ConeGeometry(0.012, 0.06, 4).rotateZ(Math.PI / 2), x, 0.014, z, k % 2 ? 0x8a9aa4 : 0x6a8a9a);
    else if (kind === 1) G.sphere(0.02, x, 0.016, z, k % 2 ? 0x6a4a5a : 0x7a5a4a, 0.8);
    else if (kind === 2) G.add(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 5).rotateZ(Math.PI / 2), x, 0.014, z, 0x9a6a44, k);
    else if (kind === 3) { G.box(0.03, 0.03, 0.03, x, 0.004, z, 0x7a9a3a); for (let j = 0; j < 3; j++) G.box(0.008, 0.026, 0.008, x - 0.01 + j * 0.01, 0.03, z, 0xe8d050); }
    else if (kind === 4) G.sphere(0.018, x, 0.016, z, k % 2 ? COCO : 0x8a6a3a);
    else G.add(new THREE.CylinderGeometry(0.013, 0.013, 0.06, 5).rotateZ(Math.PI / 2), x, 0.017, z, k % 2 ? P0.tapa : P0.tapaBrown);
  }
}

/** Tronc à fente (pahu ou lali) couché sur ses cales : on le frappe pour appeler ; ses deux batteurs */
function slitDrum(F: Fr, u: number, w: number, ry: number, len = 0.3, player = true, age = 1) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) G.box(0.03, 0.024, 0.07, s * len * 0.3, 0, 0, P0.postD);
  G.add(new THREE.CylinderGeometry(0.042, 0.042, len, 7).rotateZ(Math.PI / 2), 0, 0.064, 0, P1.carved);
  G.box(len * 0.8, 0.008, 0.014, 0, 0.102, 0, 0x2a2220);
  for (const s of [-1, 1]) G.cyl(0.044, 0.044, 0.012, 7, s * len * 0.4, 0.022, 0, P1.carvedD);
  if (player) G.fig(0, -0.1, cloth(age, 2), 0, false, 'cheer');
}

// ---------- Les pieux sculptés (tiki) ----------

/** Un pieu sculpté (tiki) : le fût, la grosse tête aux yeux de nacre et à la bouche ouverte, les mains sur le ventre */
function tiki(F: Fr, u: number, w: number, h: number, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  G.cyl(0.026, 0.03, h * 0.6, 6, 0, 0, 0, P1.carved);
  G.box(0.06, h * 0.34, 0.05, 0, h * 0.6, 0, P1.carved);
  G.box(0.064, 0.012, 0.054, 0, h * 0.94, 0, P1.carvedD);
  for (const s of [-1, 1]) G.box(0.02, 0.014, 0.004, s * 0.015, h * 0.82, 0.026, P1.nacre);
  G.box(0.032, 0.012, 0.006, 0, h * 0.7, 0.026, P1.carvedD);
  G.box(0.05, 0.012, 0.008, 0, h * 0.42, 0.028, P1.carvedD);
  G.cyl(0.032, 0.032, 0.008, 6, 0, h * 0.3, 0, P1.carvedD);
}

/** Le grand tambour (pahu nui) : haut fût sculpté sur son pied ajouré, la peau, les cordes de coco */
function bigDrum(F: Fr, u: number, w: number) {
  F.cyl(0.05, 0.045, 0.06, 8, u, 0, w, P1.carvedD);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; F.box(0.012, 0.05, 0.012, u + Math.cos(a) * 0.04, 0.005, w + Math.sin(a) * 0.04, P0.basalt); }
  F.cyl(0.055, 0.05, 0.2, 8, u, 0.06, w, P1.carved);
  F.cyl(0.058, 0.058, 0.01, 8, u, 0.26, w, P0.tapa);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; F.box(0.004, 0.14, 0.004, u + Math.cos(a) * 0.057, 0.12, w + Math.sin(a) * 0.057, P0.sennit); }
  F.cyl(0.058, 0.058, 0.01, 8, u, 0.12, w, P0.sennit);
}

// ---------- Arène ----------

function arena1(F: Fr, bare: boolean) {
  const seed = 6501, cz = -0.06, ez = 0.8;
  sand(F, seed, 9, 1.3);
  // le terrain de lutte : un ovale de gradins de terre herbue au parement de basalte, ouvert vers +z pour l'entrée, l'arène
  // de sable au milieu cerclée de pierres ; en haut au fond, l'abri des chefs ; dehors, la porte sculptée et les marchandes
  const gap = 0.62, a0 = gap / 2, a1 = Math.PI * 2 - gap / 2;
  const steps: [number, number, number][] = [[0.76, 0.88, 0.19], [0.88, 0.99, 0.29], [0.99, 1.15, 0.445], [1.15, 1.34, 0.605]];
  F.add(new THREE.CircleGeometry(0.77, 20).rotateX(-Math.PI / 2).scale(1, 1, ez), 0, 0.003, cz, GRASS);
  F.add(new THREE.CircleGeometry(0.6, 18).rotateX(-Math.PI / 2).scale(1, 1, ez), 0, 0.005, cz, P0.sand);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; F.box(0.05, 0.02, 0.035, Math.sin(a) * 0.62, 0, cz + Math.cos(a) * 0.62 * ez, i % 2 ? P0.basaltL : P1.coral, a); }
  arcSteps(F, 0, cz, ez, steps, a0, a1, 26, GRASS, P0.basalt, P0.basaltL, 0.14);
  // le talus de terre herbue dehors, ses pierres au pied, ses touffes
  for (let i = 0; i < 24; i++) {
    const t = a0 + ((a1 - a0) * (i + 0.5)) / 24, h = hash2(i, 3, seed), r = 1.47;
    F.add(new THREE.IcosahedronGeometry(0.035 + h * 0.02, 0).scale(1.3, 0.7, 1), Math.sin(t) * r, 0.01, cz + Math.cos(t) * r * ez, h > 0.5 ? P0.basaltL : P0.basalt, t);
    if (i % 3 === 0) F.sphere(0.03, Math.sin(t) * 1.4, 0.16, cz + Math.cos(t) * 1.4 * ez, dark(GRASS, 0.85), 0.6);
  }
  // le public, sur les quatre gradins, sauf l'abri des chefs au fond
  steps.forEach(([r0, r1, y], k) => {
    const r = (r0 + r1) / 2 + 0.01, n = 13 + k * 2;
    if (k < 3) crowdArc(F, 0, cz, ez, r, y, a0 + 0.08, a1 - 0.08, n, 1, seed + k);
    else { crowdArc(F, 0, cz, ez, r, y, a0 + 0.08, Math.PI - 0.32, 8, 1, seed + 7); crowdArc(F, 0, cz, ez, r, y, Math.PI + 0.32, a1 - 0.08, 8, 1, seed + 8); }
  });
  // l'abri des chefs : natte d'ombre sur quatre poteaux sculptés, les chefs assis, le bol de kava, les deux bannières
  const C = F.sub(0, 0.605, cz - 1.245 * ez);
  matAwning(C, 0, 0, 0.5, 0.17, 0.2, 0, P1.mat, P1.carved);
  for (const x of [-0.12, 0, 0.12]) C.fig(x, -0.01, cloth(1, x * 10 + 2), 0, true, 'idle', -0.05);
  for (const s of [-1, 1]) banner(C, s * 0.32, 0, 0.42);
  // au milieu : les deux lutteurs aux prises et l'arbitre à son bâton (sauf pendant le tournoi, qui a les siens)
  if (!bare) {
    F.fig(-0.05, cz, cloth(1, 2), Math.PI / 2, false, 'cheer');
    F.fig(0.05, cz + 0.01, cloth(1, 4), -Math.PI / 2, false, 'cheer');
    F.fig(0.02, cz - 0.24, cloth(1, 0), 0.2);
    F.cyl(0.004, 0.004, 0.26, 3, 0.06, 0, cz - 0.24, P1.carved);
  }
  // les tambours de l'entrée, les torches et les bannières sur le haut des gradins
  for (const s of [-1, 1]) drum(F, s * 0.3, 0.44, 0.12);
  const T = F.sub(0, 0.605, 0);
  for (const t of [1.0, 2.2, -1.0, -2.2]) torch(T, Math.sin(t) * 1.28, cz + Math.cos(t) * 1.28 * ez, 0.26);
  for (const t of [0.62, -0.62]) banner(T, Math.sin(t) * 1.25, cz + Math.cos(t) * 1.25 * ez, 0.4);
  // la porte : deux hauts poteaux sculptés, le linteau aux points de nacre, la bande de tapa ; le chemin
  for (const s of [-1, 1]) carvedPost(F, s * 0.3, 1.1, 0.92, 0.03);
  F.box(0.76, 0.06, 0.06, 0, 0.84, 1.1, P1.carved);
  for (let k = 0; k < 6; k++) F.add(new THREE.CircleGeometry(0.008, 5), -0.25 + k * 0.1, 0.87, 1.131, P1.nacre);
  tapa(F, 0, 0.78, 1.135, 0.58, 0.05);
  stonePath(F, [[0, 1.46], [0, 0.6]], seed, P0.basaltL, 0.1);
  // dehors : les marchandes, les cochons, les enfants, le four de terre, les arbres
  for (const s of [-1, 1]) { goodsMat(F, s * 0.72, 1.28, s * 0.3, s > 0 ? 4 : 3, seed + s); F.fig(s * 0.72, 1.18, cloth(1, s + 3), Math.PI, true, 'idle', -0.05); }
  F.fig(0.5, 1.38, cloth(1, 1), -2.4); F.fig(-0.5, 1.4, cloth(1, 4), 2.6);
  umu(F, 1.18, 1.2);
  pig(F, -1.12, 1.25, 0.6); pig(F, -1.0, 1.36, 2.2, 0x8a5a3a);
  kid(F, 0.18, 1.32, cloth(1, 2), 0.4); kid(F, -0.2, 1.24, cloth(1, 3), -0.6, 'cheer');
  F.palm(-1.38, 1.36, 0.9); F.palm(1.4, -1.36, 0.85); F.palm(-1.4, -1.3, 0.8);
  breadfruit(F, 1.32, 0.88, 0.56, 3);
  for (const [x, z] of [[-1.42, 0.6], [1.44, 0.2], [0.98, 1.42], [-0.96, 1.44]] as [number, number][]) ti(F, x, z, 0.16, x > 0);
}

/** Plumes rouges et jaunes des grands chefs ; les pierres sèches de l'arène, assises et murets */
const FEATHER_R = 0xb8302a, FEATHER_Y = 0xf0c040, STONE_SEAT = 0x8c867a, STONE_WALL = 0x5a5650;

/** Kāhili : l'étendard de plumes des chefs, un haut cylindre de plumes rouges et jaunes au bout de sa perche */
function kahili(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P1.carvedD);
  F.cyl(0.03, 0.026, h * 0.22, 7, u, h * 0.8, w, FEATHER_R);
  F.cyl(0.032, 0.032, 0.014, 7, u, h * 0.86, w, FEATHER_Y);
  F.sphere(0.024, u, h * 1.02, w, FEATHER_R, 0.8);
}

/** Un champion au taiaha (le bâton de combat), debout : son bâton levé en travers, pointe vers l'adversaire */
function taiahaFighter(F: Fr, u: number, w: number, ry: number, c: number, high: boolean) {
  F.fig(u, w, c, ry, false, 'idle');
  const G = F.sub(u, 0, w, ry);
  // le bâton tenu à deux mains, haut ou bas ; sa tête à touffe de plumes
  const a: [number, number, number] = [-0.04, high ? 0.09 : 0.07, -0.02], b: [number, number, number] = [0.05, high ? 0.25 : 0.16, 0.16];
  pole(G, a, b, 0.0045, P1.carvedD);
  G.box(0.014, 0.014, 0.014, b[0], b[1] - 0.004, b[2], FEATHER_R);
  // le chignon et la ceinture de sennit
  G.box(0.018, 0.016, 0.016, 0, 0.19, -0.012, 0x1e1a18);
}

/**
 * L'arène des champions (refaite le 12 déc. 2026 : l'auteur ne voulait plus de joutes de pirogues) : un grand cercle de
 * sable bordé de cinq terrasses de pierre sèche, à la manière des grands jeux hawaïens, ouvert vers +z pour l'entrée. Au
 * centre, deux champions se battent au taiaha (sauf pendant le tournoi, qui a les siens) ; autour, des lutteurs et des
 * boxeurs aux prises. Au fond, sur la plus haute terrasse, le chef sous son dais de plumes, entre ses deux kāhili. La foule
 * assise sur les terrasses, les torches, les pieux sculptés, les grands tambours ; dehors, la porte sculptée
 */
function arena2(F: Fr, bare: boolean) {
  const seed = 6601, cz = -0.08;
  sand(F, seed, 8, 1.3);
  const gap = 0.5, a0 = gap / 2, a1 = Math.PI * 2 - gap / 2;
  const steps: [number, number, number][] = [[0.7, 0.82, 0.11], [0.82, 0.94, 0.22], [0.94, 1.06, 0.33], [1.06, 1.18, 0.44], [1.18, 1.38, 0.56]];
  // l'aire de sable cerclée de pierres claires, et la ligne de galets qui marque le cercle des duels
  F.add(new THREE.CircleGeometry(0.71, 22).rotateX(-Math.PI / 2), 0, 0.009, cz, P0.sand);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; F.box(0.08, 0.022, 0.04, Math.sin(a) * 0.69, 0, cz + Math.cos(a) * 0.69, i % 2 ? P0.basaltL : P1.coral, a); }
  F.add(new THREE.RingGeometry(0.29, 0.31, 18).rotateX(-Math.PI / 2), 0, 0.011, cz, P1.coralD);
  // les cinq terrasses de pierre sèche (les assises claires, les murets de pierre de lave), et dehors le talus de pierres
  arcSteps(F, 0, cz, 1, steps, a0, a1, 16, STONE_SEAT, STONE_WALL, undefined, 0.12);
  // la foule assise sur les terrasses (pas devant le dais du chef, au fond)
  steps.forEach(([r0, r1, y], k) => {
    const r = (r0 + r1) / 2 + (k === 4 ? -0.04 : 0.01), n = 12 + k;
    if (k < 3) crowdArc(F, 0, cz, 1, r, y, a0 + 0.1, a1 - 0.1, n, 2, seed + k);
    else { crowdArc(F, 0, cz, 1, r, y, a0 + 0.1, Math.PI - 0.36, 6, 2, seed + 7 + k); crowdArc(F, 0, cz, 1, r, y, Math.PI + 0.36, a1 - 0.1, 6, 2, seed + 9 + k); }
  });
  // le dais du chef au fond : le toit couvert de plumes rouges, sa frange jaune, les poteaux sculptés ; le chef assis au
  // manteau de plumes et au casque à crête, ses deux conseillers, les deux kāhili et le grand tambour
  const C = F.sub(0, 0.56, cz - 1.26);
  matAwning(C, 0, 0, 0.42, 0.18, 0.22, 0, FEATHER_R, P1.carved);
  for (let k = 0; k < 9; k++) C.box(0.04, 0.03, 0.006, -0.18 + k * 0.045, 0.2, 0.108, k % 2 ? FEATHER_Y : FEATHER_R);
  C.box(0.3, 0.012, 0.14, 0, 0, 0, P1.mat);
  C.fig(0, -0.01, FEATHER_Y, 0, true, 'idle', -0.05);
  C.sphere(0.022, 0, 0.128, -0.01, FEATHER_R, 0.75); C.box(0.008, 0.026, 0.044, 0, 0.138, -0.01, FEATHER_Y);
  for (const x of [-0.12, 0.12]) C.fig(x, 0.02, cloth(2, x * 10 + 4), 0, true, 'idle', -0.05);
  for (const s of [-1, 1]) kahili(C, s * 0.27, 0.02, 0.4);
  bigDrum(C, 0.36, -0.02);
  // au centre : les deux champions au taiaha ; autour, les lutteurs et les boxeurs aux prises, les juges
  if (!bare) {
    taiahaFighter(F, -0.08, cz, Math.PI / 2, 0x24466e, true);
    taiahaFighter(F, 0.08, cz + 0.02, -Math.PI / 2, 0x8e3a24, false);
  }
  for (const [x, z, r, k] of [[-0.44, cz + 0.3, 0.5, 1], [0.46, cz + 0.26, -0.6, 3], [-0.42, cz - 0.36, 2.4, 0], [0.44, cz - 0.34, -2.2, 2]] as number[][]) {
    const c = Math.cos(r) * 0.05, s2 = Math.sin(r) * 0.05;
    F.fig(x - s2, z - c, cloth(2, k), r, false, 'cheer');
    F.fig(x + s2, z + c, cloth(2, k + 3), r + Math.PI, false, k % 2 ? 'cheer' : 'idle');
  }
  for (const [x, z, r] of [[-0.58, cz, Math.PI / 2], [0.58, cz + 0.04, -Math.PI / 2]] as number[][]) { F.fig(x, z, P1.nacre, r); F.cyl(0.004, 0.004, 0.24, 3, x, 0, z + 0.04, P1.carved); }
  // les torches tout autour du haut, les pieux sculptés au pied des terrasses, les tambours de l'entrée
  const T = F.sub(0, 0.56, 0);
  for (const t of [0.9, 1.7, 2.5, -0.9, -1.7, -2.5]) torch(T, Math.sin(t) * 1.3, cz + Math.cos(t) * 1.3, 0.24);
  for (const t of [1.2, 2.4, -1.2, -2.4]) carvedPost(F, Math.sin(t) * 0.66, cz + Math.cos(t) * 0.66, 0.2, 0.014);
  for (const s of [-1, 1]) { drum(F, s * 0.36, 0.68, 0.14); F.fig(s * 0.44, 0.74, cloth(2, s + 2), s > 0 ? -2.4 : 2.4); }
  // la porte : deux grands tiki, le linteau aux points de nacre, la bande de tapa ; le chemin de basalte, les bannières
  for (const s of [-1, 1]) { tiki(F, s * 0.3, 1.02, 0.46, 0); carvedPost(F, s * 0.4, 1.06, 0.7, 0.024); }
  F.box(0.9, 0.06, 0.06, 0, 0.66, 1.06, P1.carved);
  for (let k = 0; k < 8; k++) F.add(new THREE.CircleGeometry(0.008, 5), -0.32 + k * 0.09, 0.69, 1.091, P1.nacre);
  tapa(F, 0, 0.6, 1.095, 0.7, 0.05);
  stonePath(F, [[0, 1.46], [0, 0.62]], seed, P0.basaltL, 0.12);
  for (const [x, z] of [[-1.34, 0.9], [1.34, 0.9]] as [number, number][]) banner(F, x, z, 0.62, TEAM_FLAG);
  // dehors : les gens qui arrivent, les enfants, les palmiers
  for (const [x, z, r] of [[-0.62, 1.3, 2.8], [0.6, 1.34, -2.7], [0.2, 1.42, 3.0]] as number[][]) F.fig(x, z, cloth(2, x * 10), r);
  kid(F, -0.18, 1.36, cloth(2, 3), Math.PI, 'cheer');
  F.palm(-1.42, 1.38, 0.86); F.palm(1.44, 1.34, 0.8);
}

// ---------- Acropole : la plateforme des chefs ----------

/** Gradin plein parementé de dalles (devant et côtés), son dessus ; posé à la hauteur y */
function slabTier(F: Fr, u: number, y: number, w: number, wd: number, d: number, h: number, seed: number, face: number, body: number, top: number) {
  const G = F.sub(0, y, 0);
  G.box(wd, h, d, u, 0, w, body);
  G.box(wd - 0.02, 0.01, d - 0.02, u, h, w, top);
  const n = Math.max(3, Math.round(wd / 0.16)), m = Math.max(3, Math.round(d / 0.16));
  for (let i = 0; i < n; i++) { const hh = hash2(i, 1, seed); G.box(wd / n - 0.012, h * (0.6 + hh * 0.3), 0.012, u - wd / 2 + ((i + 0.5) * wd) / n, h * 0.05, w + d / 2, hh > 0.4 ? face : dark(face, 0.88)); }
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const hh = hash2(i, s + 3, seed); G.box(0.012, h * (0.6 + hh * 0.3), d / m - 0.012, u + (s * wd) / 2, h * 0.05, w - d / 2 + ((i + 0.5) * d) / m, hh > 0.4 ? face : dark(face, 0.88)); }
}

/** Plate-forme de combat sur quatre poteaux, son garde-corps, le guerrier qui veille */
function fightStage(F: Fr, u: number, w: number, h: number) {
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.cyl(0.009, 0.011, h, 4, u + a * 0.08, 0, w + b * 0.08, P1.carved);
  F.box(0.2, 0.014, 0.2, u, h, w, P1.carvedD);
  for (const s of [-1, 1]) { F.box(0.2, 0.04, 0.008, u, h + 0.014, w + s * 0.096, PA.red); F.box(0.008, 0.04, 0.2, u + s * 0.096, h + 0.014, w, PA.plank); }
  F.fig(u, w, cloth(2, 1), 0.3, false, 'idle', h + 0.014);
}

/**
 * La plateforme des chefs, qu'on garde à travers les âges (comme l'acropole) : quatre gradins parementés de dalles de corail
 * taillées sur un socle de basalte, l'escalier de face, le grand banian sacré au sommet, le siège du chef et le bol de kava,
 * l'allée de pierres dressées. Au Médiéval, le pā s'y installe : panneaux sculptés rouges, palissade au sommet, porte
 * sculptée, plates-formes de combat, haut poteau des ancêtres, pirogue de guerre, haka dans l'allée
 */
function acropolis(F: Fr, age: number) {
  const seed = 7001 + age, pa = age >= 2, w = -0.2;
  sand(F, seed, 9, 1.3);
  const tiers: [number, number, number][] = [[2.3, 1.9, 0.16], [1.8, 1.45, 0.16], [1.32, 1.02, 0.16], [0.82, 0.62, 0.14]];
  let y = 0;
  const ys: number[] = [];
  tiers.forEach(([wd, d, h], k) => {
    ys.push(y);
    slabTier(F, 0, y, w, wd, d, h, seed + k, k === 0 ? P0.basaltL : P1.coral, k === 0 ? P0.basalt : P1.coralD, pa && k < 3 ? PA.grass : k === 3 ? P1.coral : GRASS);
    // l'escalier de face, sur le gradin du dessous
    if (k > 0) for (let j = 0; j < 3; j++) F.box(0.32, (h * (j + 1)) / 3, 0.05, 0, y, w + d / 2 + 0.125 - j * 0.05, P0.basaltL);
    // la lèvre de corail clair qui borde le gradin, les deux bornes en tête de l'escalier
    F.box(wd + 0.02, 0.014, 0.035, 0, y + h, w + d / 2, k === 0 ? P0.basaltL : 0xf2eee4);
    if (k > 0) for (const t of [-1, 1]) { F.cyl(0.014, 0.018, 0.1, 5, t * 0.2, y + h, w + d / 2 - 0.03, P1.carved); F.sphere(0.018, t * 0.2, y + h + 0.11, w + d / 2 - 0.03, P1.carvedD, 1.2); }
    y += h;
  });
  for (let j = 0; j < 3; j++) F.box(0.36, (0.16 * (j + 1)) / 3, 0.05, 0, 0, w + 0.95 + 0.125 - j * 0.05, P0.basaltL);
  const top = y, T = F.sub(0, top, 0);
  // au sommet : le banian sacré, le siège de pierre du chef sur sa natte, le bol de kava, deux grands poteaux sculptés
  banyan(T, 0.2, w - 0.16, 1.24, seed);
  T.box(0.18, 0.004, 0.14, -0.14, 0, w - 0.08, P1.mat);
  T.box(0.16, 0.16, 0.03, -0.14, 0, w - 0.16, P0.basaltL);
  T.fig(-0.14, w - 0.08, cloth(age, 1), 0, true, 'idle', -0.05);
  kavaBowl(T, -0.12, w + 0.08, pa ? 2 : 3, age);
  for (const s of [-1, 1]) carvedPost(T, s * 0.34, w + 0.24, pa ? 0.5 : 0.62, 0.024);
  // les gardiens sur les paliers, les nattes et les calebasses, les cordylines aux angles des gradins
  for (const s of [-1, 1]) { F.fig(s * 0.24, w + 0.78, cloth(age, s + 2), 0, false, 'idle', ys[1]); F.fig(s * 0.22, w + 0.56, cloth(age, s + 3), 0, false, 'idle', ys[2]); }
  for (const [k, sx] of [[0, -1], [0, 1], [1, -1], [1, 1], [2, -1], [2, 1]] as [number, number][]) { const [wd, d] = tiers[k + 1]; ti(F.sub(0, ys[k], 0), sx * (wd / 2 + 0.06), w + d / 2 + 0.06, 0.15, (k + sx) % 2 === 0); }
  ipu(F.sub(0, ys[1], 0), -0.7, w + 0.86, 3, seed);
  slitDrum(F.sub(0, ys[1], 0), 0.68, w + 0.84, 0.2, 0.28, true, age);
  // l'allée de pierres dressées jusqu'à l'escalier
  stonePath(F, [[0, 1.46], [0, 0.88]], seed, P0.basaltL, 0.1);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const h = 0.12 + hash2(k, s + 2, seed) * 0.08; F.box(0.05, h, 0.04, s * 0.26, 0, 0.9 + k * 0.16, k % 2 ? P0.basaltL : P0.basalt, s * 0.1); }
  for (const s of [-1, 1]) torch(F, s * 0.4, 1.0, 0.32);
  if (!pa) {
    // les porteurs d'offrandes qui montent, les bannières de tapa sur leurs perches, la vie au pied
    for (const [x, z, k] of [[-0.08, 1.12, 1], [0.08, 1.3, 3], [-0.04, 1.42, 4]] as [number, number, number][]) { F.fig(x, z, cloth(1, k), Math.PI); F.sphere(0.022, x, 0.21, z, k % 2 ? 0xb8904a : P1.mat, 0.8); }
    for (const s of [-1, 1]) {
      F.cyl(0.007, 0.009, 0.66, 4, s * 0.5, top, w, P1.carved);
      const [x, z] = F.at(s * 0.5, w), sw = K.sway([x, F.y + top + 0.64, z], [0, 1, 0], 0.35, 0.8);
      sw.box(0.012, 0.3, 0.07, 0, -0.32, 0, P0.tapa); sw.box(0.014, 0.04, 0.072, 0, -0.1, 0, P0.tapaBrown);
    }
    // la foule de la cérémonie assise sur le premier gradin, les tambours et la conque, les offrandes au sommet
    const B = F.sub(0, ys[1], 0);
    for (let i = 0; i < 22; i++) {
      const row = i % 2, j = Math.floor(i / 2), x = (j < 6 ? -1 : 1) * (0.28 + (j % 6) * 0.13 + row * 0.06);
      if (Math.abs(Math.abs(x) - 0.69) < 0.07 || hash2(i, 9, seed) < 0.12) continue;
      fan(B, x, 0, w + 0.79 + row * 0.1, 0, cloth(1, i * 5 + 3), hash2(i, 8, seed) > 0.8);
    }
    for (const s of [-1, 1]) { drum(B, s * 1.0, w + 0.62, 0.12); B.fig(s * 1.0, w + 0.72, cloth(1, s + 3), Math.PI, true, 'idle', -0.05); }
    F.fig(0.18, w + 0.24, cloth(1, 4), 0, false, 'idle', top);
    F.add(new THREE.ConeGeometry(0.014, 0.05, 5).rotateZ(Math.PI / 2), 0.21, top + 0.17, w + 0.27, 0xf4e8d8);
    goodsMat(T, 0.06, w + 0.2, 0, 1, seed);
    goodsMat(T, -0.32, w + 0.12, 0.3, 4, seed + 1);
    F.palm(-1.36, 1.3, 0.9); F.palm(1.38, 1.24, 0.84); F.palm(1.36, -1.3, 0.8);
    breadfruit(F, -1.3, -1.2, 0.56, 2);
    pig(F, 0.9, 1.1, 0.4); kid(F, -0.62, 1.2, cloth(1, 2), 0.6); hen(F, 0.7, 1.3, 2);
    return;
  }
  // le pā : panneaux sculptés rouges dans le gradin, palissade au sommet, porte sculptée, plates-formes de combat
  const [wd1, d1] = tiers[1];
  for (let k = 0; k < 8; k++) {
    const x = -wd1 / 2 + 0.16 + k * ((wd1 - 0.32) / 7);
    if (Math.abs(x) < 0.2) continue;
    F.box(0.1, 0.12, 0.012, x, ys[1] + 0.02, w + d1 / 2 + 0.008, PA.red);
    F.sphere(0.02, x, ys[1] + 0.08, w + d1 / 2 + 0.016, PA.redD, 1.1);
    for (const t of [-1, 1]) F.add(new THREE.CircleGeometry(0.005, 5), x + t * 0.008, ys[1] + 0.085, w + d1 / 2 + 0.036, P1.nacre);
  }
  const [wd3, d3] = tiers[3], hx = wd3 / 2 - 0.02, hz = d3 / 2 - 0.02;
  palisade(T, [[-hx, w + hz - 0.1], [-hx, w - hz], [hx, w - hz], [hx, w + hz - 0.1]], 0.2, 0.09, 4);
  gate(F, 0, 1.16, 0.42, 0.5);
  for (const s of [-1, 1]) fightStage(F, s * 1.02, w + 0.86, 0.34);
  // le haut poteau des ancêtres au sommet et ses bannières aux couleurs du blason
  const px = -0.3, pz = w - 0.18;
  carvedPost(T, px, pz, 0.9, 0.03);
  for (let k = 0; k < 3; k++) { T.sphere(0.034, px, 0.2 + k * 0.22, pz + 0.02, k % 2 ? PA.red : P1.carvedD, 0.9); for (const t of [-1, 1]) T.add(new THREE.CircleGeometry(0.006, 5), px + t * 0.012, 0.21 + k * 0.22, pz + 0.052, P1.nacre); }
  banner(T, px + 0.08, pz + 0.06, 0.82);
  banner(T, 0.4, w + 0.12, 0.62, TEAM_FLAG);
  // la grande pirogue de guerre sur ses rouleaux, au pied ; le haka dans l'allée ; les palmiers
  for (const x of [-0.3, 0, 0.3]) F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 5).rotateX(Math.PI / 2), -1.12 + x * 0.9, 0.014, 1.12 + x * 0.3, P0.postD, 0.3);
  paCanoe(F.sub(0, 0.02, 0), -1.12, 1.12, 0.3, 0.7, { hut: false });
  for (const [x, z] of [[-0.14, 1.32], [0.14, 1.32], [-0.14, 1.46], [0.14, 1.46]] as [number, number][]) F.fig(x, z, cloth(2, x * 10 + z * 10), 0, false, 'cheer');
  F.palm(1.38, 1.3, 0.86); F.palm(1.36, -1.3, 0.8);
  kumara(F, 1.0, 1.24, 3, 2, seed);
  dog(F, 0.5, 1.36, 2.4, 0x4a3a30, true);
}

// ---------- L'aiguillage de la vague ----------

export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  switch (kind) {
    case 'arena':
      if (size < 3 || age < 1 || age > 2) return false;
      if (age === 1) arena1(F, !!o.bare); else arena2(F, !!o.bare);
      return true;
    case 'acropolis':
      if (size < 3 || age < 1 || age > 2) return false;
      acropolis(F, age);
      return true;
  }
  return false;
}
