import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../../teamPaint';
import { WATER_SURF, fallWater, rectWater, sheetWater, splashWater, waterSeed } from '../../buildingWater';
import { COCO, Fr, K, LAMP, P0, P1, P2, P3, P4, bush, carvedPost, cloth, cocos, dark, drum, fareRoof, paepae, sand, shell, stadium, tapa, tapaFrame, torch, umu, vaa } from './kit';
import { PA, doubleCanoe as paCanoe, kumara, palisade, pataka, terrace, whare } from './pa';
import { bench, bike, breadfruit, canoeOnTrestles, clothesLine, dog, fishNet, gourds as ipu, hen, kavaBowl, kid, pig, rolledMats, shellLamp, stall, stonePath, streetLamp } from './vie';

/**
 * Vague 6 des Mahina : les loisirs et la vie publique. La place des chants et la maison des danses (théâtre), la conque de
 * spectacle du Moderne, le terrain de lutte et l'arène des champions, les bassins d'eau douce et les bains de source
 * (thermes), la plateforme des chefs (acropole, la même aux deux âges), le marché du rivage, sa halle du pā et les halles de
 * fer (forum), le fare des conteurs (taverne), le tertre et le paepae des ancêtres (cimetière, sobres), le trilithe de la
 * victoire et son arc de chaux (monument de la victoire). Origine au centre du lot, façade vers +z. Le forum est dessiné
 * pour 2 × 2 (le jeu l'agrandit en 3 × 3), le théâtre, les thermes, le cimetière et le monument aussi ; l'arène et
 * l'acropole pour 3 × 3, la taverne pour une case. Paires et noms : `src/civ-mahina/vague6.ts`
 */

const SKIN = 0xe8b894, HAIR = 0x2a221e, GRASS = 0x7a9a52, TRUNK = 0x6a5a4a;
/** les dalles de la place des chants (le gris clair du dallage des Mahina, `mahina/vague14.ts`) */
const PLAZA = 0xa49c8e, PLAZA_L = 0xb8af9e, PLAZA_D = 0x8a8376;
const STONE = 0xb4aa94, POOL = 0x4f8fa8, HOT = 0x7fb0bc, SINTER = 0xeee4d8, SINTER_P = 0xe2c8bc, PLUMERIA = 0x7a6a5a;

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

/** La géométrie retournée (vue de l'autre côté) : l'intérieur d'une coque */
function flip(g: THREE.BufferGeometry) {
  const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 3) {
    const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1);
    p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
    p.setXYZ(i + 2, x, y, z);
  }
  return n;
}

/** De l'eau qui bouge (voir buildingWater.ts), posée dans le repère */
function water(F: Fr, g: THREE.BufferGeometry, u: number, v: number, w: number, c = POOL, ry = 0) {
  const [x, z] = F.at(u, w);
  F.p.water(g, x, F.y + v, z, c, F.ry + ry);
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

/** Pierre dressée effilée à quatre faces, usée : largeur wd, épaisseur d au pied, un peu plus fine en haut */
function monolith(F: Fr, u: number, v: number, w: number, wd: number, d: number, h: number, c: number, ry = 0, taper = 0.82) {
  F.add(new THREE.CylinderGeometry(0.7071 * taper, 0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0).scale(wd, h, d), u, v, w, c, ry);
}

/** Bananier : son faux tronc, ses grandes feuilles qui retombent, un régime */
function banana(F: Fr, u: number, w: number, h: number, seed: number) {
  F.cyl(0.014, 0.022, h, 5, u, 0, w, 0x7a8a4a);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + hash2(k, 1, seed);
    F.add(new THREE.BoxGeometry(0.05, 0.004, 0.2).translate(0, 0, 0.1), u, h, w, k % 2 ? 0x5a9a3e : 0x6aaa48, a, false, 0.5 + hash2(k, 2, seed) * 0.4);
  }
  F.add(new THREE.ConeGeometry(0.02, 0.07, 4).rotateX(Math.PI), u + 0.03, h - 0.06, w, 0xa8a83a);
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

/** Longues flammes de tapa et de fibre au sommet d'une perche (elles disent le vent) */
function streamers(F: Fr, u: number, w: number, h: number, cols: number[]) {
  cols.forEach((c, i) => {
    const a = (i / cols.length) * Math.PI * 2, [x, z] = F.at(u + Math.cos(a) * 0.01, w + Math.sin(a) * 0.01);
    const sw = K.sway([x, F.y + h, z], [Math.sin(a), 0, Math.cos(a)], 0.35, 0.7 + i * 0.13);
    sw.box(0.014, 0.26 + (i % 2) * 0.06, 0.004, 0, -0.27 - (i % 2) * 0.06, 0, c, a);
  });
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

/** Frangipanier : branches grises en fourche, bouquets de feuilles au bout, fleurs blanches au cœur jaune */
function plumeria(F: Fr, u: number, w: number, h: number, seed: number) {
  F.cyl(0.018, 0.026, h * 0.4, 5, u, 0, w, PLUMERIA);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + seed, x = u + Math.cos(a) * 0.12, z = w + Math.sin(a) * 0.12, y = h * (0.8 + hash2(k, 1, seed) * 0.2);
    pole(F, [u, h * 0.38, w], [x, y, z], 0.011, PLUMERIA);
    F.add(new THREE.IcosahedronGeometry(0.07, 0).scale(1, 0.55, 1), x, y + 0.02, z, k % 2 ? 0x4f8a3e : 0x5e9a46);
    for (let j = 0; j < 2; j++) F.box(0.02, 0.012, 0.02, x + (j ? 0.03 : -0.02), y + 0.05, z + (j ? -0.01 : 0.02), j ? 0xf8f4ea : 0xf2d870);
  }
}

/** Natte d'ombre à plat sur quatre poteaux, en bandes de pandanus de teintes inégales (un auvent de marché) */
function matAwning(F: Fr, u: number, w: number, wd: number, d: number, h: number, ry = 0, c = P1.mat, posts = P0.post) {
  const G = F.sub(u, 0, w, ry);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) G.cyl(0.007, 0.008, h + (b < 0 ? 0.03 : 0), 4, (a * wd) / 2 - a * 0.01, 0, (b * d) / 2 - b * 0.01, posts);
  const n = Math.max(3, Math.round(wd / 0.06));
  for (let k = 0; k < n; k++) G.add(new THREE.BoxGeometry(wd / n + 0.004, 0.008, d + 0.03).rotateX(0.12), -wd / 2 + ((k + 0.5) * wd) / n, h + 0.016 + (k % 2) * 0.003, 0, [c, dark(c, 0.88), dark(c, 1.08), dark(c, 0.94)][Math.floor(hash2(k, 5, Math.round(wd * 100)) * 4)]);
  G.box(wd + 0.01, 0.022, 0.006, 0, h - 0.004, d / 2 + 0.014, dark(c, 0.75));
}

/** Massif fleuri dans sa bordure, plus léger que celui du kit : quelques touffes, une fleur sur chacune */
function bed(F: Fr, u: number, w: number, wd: number, d: number, seed: number, edge = P0.basaltL) {
  F.box(wd, 0.016, d, u, 0, w, edge);
  F.box(wd - 0.012, 0.004, d - 0.012, u, 0.016, w, 0x5a4232);
  const n = Math.max(3, Math.round((wd * d) / 0.01));
  for (let k = 0; k < n; k++) {
    const x = u + (hash2(k, 1, seed) - 0.5) * (wd - 0.03), z = w + (hash2(k, 2, seed) - 0.5) * (d - 0.03);
    F.sphere(0.02, x, 0.026, z, k % 3 ? 0x4f8a3e : 0x5fa84a, 0.7);
    F.box(0.012, 0.01, 0.012, x, 0.04, z, [0xd8484a, 0xf4f0e8, 0xf0c848][k % 3]);
  }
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

/** Pirogue tirée sur le sable, sa pagaie et son panier de poissons */
function beached(F: Fr, u: number, w: number, ry: number) {
  vaa(F, u, w, ry, 0.34);
  const G = F.sub(u, 0, w, ry);
  G.box(0.016, 0.004, 0.12, -0.12, 0.003, -0.08, P0.post, 0.4);
  G.cyl(0.026, 0.02, 0.03, 6, 0.1, 0, -0.08, P0.sennit);
  for (let k = 0; k < 3; k++) G.add(new THREE.ConeGeometry(0.008, 0.035, 4).rotateZ(Math.PI / 2), 0.09 + k * 0.01, 0.034, -0.085, 0x8a9aa4, k);
}

// ---------- Théâtre ----------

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

/** Un danseur en jupe de feuilles (ti) : le danseur, la jupe de lanières vertes qui lui tombe aux genoux, la couronne */
function dancer(F: Fr, u: number, w: number, body: number, ry: number, k: number, up: number) {
  F.fig(u, w, body, ry, false, 'cheer', up);
  // (une seule pièce : un cône ouvert à huit pans, deux verts en alternance par la frange du bas)
  F.add(new THREE.CylinderGeometry(0.03, 0.044, 0.06, 8, 1, true), u, up + 0.04, w, k % 2 ? 0x4f8a3e : 0x6aa04a);
  F.add(new THREE.CylinderGeometry(0.044, 0.048, 0.012, 8, 1, true), u, up + 0.034, w, k % 2 ? 0x6aa04a : 0x4f8a3e);
  F.box(0.062, 0.01, 0.046, u, up + 0.094, w, k % 2 ? 0x8a6a3a : 0x5a7a34, ry);
  F.box(0.04, 0.008, 0.04, u, up + 0.184, w, k % 2 ? 0xf4f0e8 : 0xd8484a, Math.PI / 4);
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

function theater1(F: Fr) {
  const seed = 6101, cz = 0.1;
  sand(F, seed, 7, 0.86);
  // la place des chants (12 déc. 2026, l'auteur : l'ancienne, gradins en demi-cercle, scène couverte et toiles de fond,
  // était un théâtre antique habillé en tapa) : un paepae plat de dalles de basalte, l'aire des danses de corail au milieu,
  // une estrade basse de pierre sèche pour les chanteurs, le public assis à même le sol et sur des nattes tout autour, sans
  // gradins. Derrière l'estrade, les tambours sous leur abri de feuilles ; des pieux sculptés et des torches tout autour
  // (des dalles claires, usées par les pieds : un basalte sombre ferait un trou dans le pré)
  paepae(F, 0, 0.05, 1.56, 1.24, 0.026, seed, PLAZA, false);
  for (let i = 0; i < 9; i++) {
    const h = (k: number) => hash2(i, k, seed);
    F.add(new THREE.CircleGeometry(0.06 + h(1) * 0.03, 5).rotateX(-Math.PI / 2).scale(1, 1, 0.8 + h(4) * 0.3), -0.72 + h(2) * 1.44, 0.035, -0.5 + h(3) * 1.1, h(5) > 0.5 ? PLAZA_D : PLAZA_L, h(6) * 3);
  }
  // l'aire des danses : le cercle de corail, sa bordure de basalte, les dents de tapa incrustées
  F.cyl(0.31, 0.32, 0.01, 14, 0, 0.026, cz, P1.coralD);
  F.add(new THREE.CircleGeometry(0.295, 14).rotateX(-Math.PI / 2), 0, 0.037, cz, P1.coral);
  F.add(new THREE.RingGeometry(0.295, 0.325, 14).rotateX(-Math.PI / 2), 0, 0.038, cz, P0.basalt);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; F.add(new THREE.CircleGeometry(0.022, 3).rotateX(-Math.PI / 2), Math.sin(a) * 0.24, 0.039, cz + Math.cos(a) * 0.24, i % 2 ? P0.tapaBrown : P0.tapaBlack, a); }
  // les danseurs en ligne, jupes de feuilles, tournés vers le public (vers -z), et la meneuse devant eux
  for (let k = 0; k < 4; k++) dancer(F, -0.18 + k * 0.12, cz + 0.06, cloth(1, k + 1), Math.PI, k, 0.036);
  dancer(F, 0, cz - 0.12, cloth(1, 6), Math.PI, 1, 0.036);
  // l'estrade basse de pierre sèche des chanteurs : les pierres empilées de la face, son dessus de dalles et de nattes
  // (le dessus à 0,14 : le spectacle y pose ses chanteurs, `STAGES` de shows/play.ts)
  const sz = 0.44, sh = 0.13;
  F.box(0.96, sh, 0.24, 0, 0, sz, P0.basalt);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const hh = hash2(i + r * 11, 4, seed), x = -0.42 + i * 0.105 + (r % 2 ? 0.052 : 0);
    if (x > 0.46) continue;
    F.box(0.088 + hh * 0.02, 0.038, 0.012, x, 0.006 + r * 0.042, sz - 0.12, hh > 0.55 ? P0.basaltL : dark(P0.basalt, 0.88), (hh - 0.5) * 0.3, false, (hh - 0.5) * 0.12);
  }
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) F.box(0.012, 0.038, 0.1, s * 0.48, 0.006 + r * 0.042, sz + (r - 1) * 0.05, r % 2 ? P0.basaltL : dark(P0.basalt, 0.88));
  F.box(0.92, 0.008, 0.2, 0, sh, sz, P0.basaltL);
  for (let k = 0; k < 3; k++) F.box(0.26, 0.006, 0.16, -0.3 + k * 0.3, sh + 0.008, sz, k % 2 ? P1.mat : dark(P1.mat, 0.92));
  for (const s of [-1, 1]) F.box(0.16, sh * 0.5, 0.06, s * 0.3, 0, sz - 0.15, P0.basaltL);
  // les chanteurs assis sur l'estrade, face au public (le spectacle y fait monter les siens)
  for (let k = 0; k < 3; k++) fan(F, -0.3 + k * 0.3, sh + 0.008, sz + 0.07, Math.PI, cloth(1, k + 3), k === 1);
  // derrière l'estrade : l'abri de feuilles du grand tambour, les petits tambours pahu, les batteurs
  matAwning(F, 0, 0.74, 0.5, 0.2, 0.28, 0, 0x8a9a4a, P0.postD);
  for (let k = 0; k < 6; k++) F.add(new THREE.ConeGeometry(0.024, 0.07, 3, 1, true).rotateX(Math.PI), -0.22 + k * 0.088, 0.29, 0.84, k % 2 ? 0x4f8a3e : 0x6a9a48);
  bigDrum(F, 0, 0.74);
  for (const s of [-1, 1]) { drum(F, s * 0.16, 0.72, 0.12); F.fig(s * 0.24, 0.78, cloth(1, s > 0 ? 2 : 4), s > 0 ? -2.2 : 2.2, true, 'cheer', -0.05); }
  // le public, assis à même le sol et sur des nattes tout autour de l'aire, sans gradins (deux rangs, les enfants devant)
  const a0 = Math.PI / 2 + 0.25, a1 = Math.PI * 1.5 - 0.25;
  for (let k = 0; k < 7; k++) { const t = a0 + ((a1 - a0) * (k + 0.5)) / 7, r = 0.5 + (k % 2) * 0.16; F.box(0.16, 0.005, 0.1, Math.sin(t) * r, 0.03, cz + Math.cos(t) * r, k % 2 ? P1.mat : dark(P1.mat, 0.9), t); }
  crowdArc(F, 0, cz, 1, 0.46, 0.032, a0, a1, 8, 1, seed);
  crowdArc(F, 0, cz, 1, 0.64, 0.032, a0 + 0.12, a1 - 0.12, 8, 1, seed + 1);
  fan(F, 0.52, 0.032, 0.34, -1.2, cloth(1, 7), true);
  // les pieux sculptés aux angles de l'aire, les torches, les couronnes et les calebasses d'eau
  for (const [x, z] of [[-0.72, -0.44], [0.72, -0.44], [-0.72, 0.62], [0.72, 0.62]] as [number, number][]) tiki(F, x, z, 0.24, Math.atan2(-x, cz - z));
  for (const [x, z] of [[-0.42, -0.52], [0.42, -0.52], [-0.58, 0.58], [0.58, 0.58]] as [number, number][]) torch(F, x, z, 0.3);
  for (let k = 0; k < 6; k++) F.box(0.016, 0.01, 0.016, 0.56 + Math.cos(k) * 0.03, 0.04, 0.6 + Math.sin(k) * 0.03, k % 2 ? 0xd8484a : 0xf4f0e8, k);
  ipu(F, -0.6, 0.66, 3, 2);
  // côté rue : les étoffes qui sèchent, les nattes roulées, les arbres et les ti, un enfant, le chien, une poule
  tapaFrame(F, -0.62, 0.9, 0.2);
  rolledMats(F, 0.34, 0.92, 0.3, 2);
  F.palm(0.92, -0.7, 0.75);
  breadfruit(F, -0.86, -0.8, 0.5, 2);
  for (const [x, z] of [[-0.9, 0.3], [0.94, 0.34], [0.86, 0.86]] as [number, number][]) ti(F, x, z, 0.15, x < 0);
  bush(F, 0.6, 0.92, 1, 0xf4f0e8);
  dog(F, 0.2, 0.96, -0.4, 0xc8a070, true);
  hen(F, -0.5, -0.72, 1.2);
}

function theater2(F: Fr) {
  const seed = 6201;
  sand(F, seed, 6, 0.86);
  // la maison des danses : pas une maison à pignon de face, mais une longue halle ouverte (faîte le long de x) sur une haute
  // terrasse qui sert de scène ; au fond, les panneaux sculptés rouges et les treillis tressés ; devant, l'aire des danses,
  // le public assis de trois côtés, la porte sculptée, les hautes perches aux flammes
  terrace(F, 0, -0.5, 1.56, 0.6, 0.16, seed, true);
  const T = F.sub(0, 0.16, 0);
  T.box(1.36, 0.005, 0.48, 0, 0, -0.49, P1.mat);
  for (let k = 0; k < 4; k++) T.box(0.006, 0.006, 0.48, -0.45 + k * 0.3, 0, -0.49, dark(P1.mat, 0.8));
  whare(T, 0, -0.52, { wd: 0.52, d: 1.26, h: 0.32, open: true, ry: Math.PI / 2 });
  // le fond : panneaux sculptés (poupou) et treillis tressés (tukutuku) en alternance
  for (let k = 0; k < 7; k++) {
    const x = -0.6 + k * 0.2, red = k % 2 === 0;
    T.box(0.17, 0.3, 0.014, x, 0, -0.76, red ? PA.red : P1.mat);
    if (red) { for (let j = 0; j < 2; j++) { T.sphere(0.024, x, 0.08 + j * 0.12, -0.75, PA.redD, 1.1); for (const t of [-1, 1]) T.add(new THREE.CircleGeometry(0.005, 5), x + t * 0.009, 0.086 + j * 0.12, -0.726, P1.nacre); } }
    else for (let j = 0; j < 2; j++) { T.box(0.12, 0.008, 0.004, x, 0.08 + j * 0.12, -0.752, P0.tapaBlack, 0, false, 0.6); T.box(0.12, 0.008, 0.004, x, 0.05 + j * 0.07, -0.752, P2.lashRed, 0, false, -0.6); }
  }
  // la planche de rive rouge au bord de la scène, ses points de nacre
  T.box(1.5, 0.03, 0.012, 0, -0.035, -0.196, PA.red);
  for (let k = 0; k < 11; k++) T.add(new THREE.CircleGeometry(0.006, 5), -0.7 + k * 0.14, -0.02, -0.189, P1.nacre);
  // les tambours aux deux bouts de la scène, les chanteurs assis
  for (const s of [-1, 1]) drum(T, s * 0.62, -0.62, 0.11);
  T.fig(0.5, -0.66, cloth(2, 1), 0, true, 'idle', -0.05);
  // l'aire des danses, bordée de pierres blanches ; les danseuses aux poi
  F.box(1.0, 0.004, 0.62, 0, 0, 0.16, P0.sand);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.05, 0.02, 0.036, Math.cos(a) * 0.5, 0, 0.16 + Math.sin(a) * 0.3, P1.coral, a); }
  for (const x of [-0.24, 0, 0.24]) {
    F.fig(x, 0.04, cloth(2, x > 0 ? 0 : 3), 0, false, 'cheer');
    for (const s of [-1, 1]) F.box(0.018, 0.018, 0.018, x + s * 0.06, 0.16 + (s > 0 ? 0.02 : 0), 0.05, P0.tapa);
  }
  // le public, sur des nattes, à gauche, à droite et devant
  for (const s of [-1, 1]) {
    F.box(0.36, 0.004, 0.66, s * 0.74, 0, 0.22, P1.mat);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) if (hash2(i, j + (s > 0 ? 9 : 0), seed) > 0.3) { const x = s * (0.62 + i * 0.12), z = 0.0 + j * 0.15; fan(F, x, 0, z, Math.atan2(-x, -0.2 - z), cloth(2, i + j * 3 + s), hash2(i, j, seed + 3) > 0.8); }
  }
  for (let i = 0; i < 5; i++) if (i !== 2) fan(F, -0.3 + i * 0.15, 0, 0.62, Math.PI, cloth(2, i + 5), i === 4);
  // la porte sculptée de l'entrée, les torches, les hautes perches à flammes et la bannière
  gate(F, 0, 0.88, 0.36, 0.42);
  for (const s of [-1, 1]) {
    F.cyl(0.012, 0.016, 1.02, 5, s * 0.86, 0, -0.18, P1.carved);
    for (let k = 1; k < 3; k++) F.cyl(0.02, 0.02, 0.014, 5, s * 0.86, k * 0.32, -0.18, PA.red);
    F.sphere(0.024, s * 0.86, 1.03, -0.18, PA.redD, 1.2);
    streamers(F, s * 0.86, -0.18, 1.0, [PA.red, P0.tapa, P0.tapaBlack]);
  }
  banner(F, -0.6, -0.12, 0.62);
  // la palissade derrière, le grenier sur son poteau, la vie autour
  palisade(F, [[-0.95, -0.5], [-0.95, -0.95], [-0.42, -0.95]], 0.24, 0.13, 4);
  palisade(F, [[0.42, -0.95], [0.95, -0.95], [0.95, -0.5]], 0.24, 0.13, 4);
  pataka(F, 0.78, 0.74, -0.5, 0.85);
  kid(F, 0.5, 0.88, cloth(2, 1), -0.8);
  dog(F, 0.28, 0.72, 2.2, 0x4a3a30, true);
  F.palm(-0.92, 0.9, 0.7);
}

function theater4(F: Fr) {
  const seed = 6401;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // la salle de spectacle en plein air : une grande conque de béton blanc ouverte vers +z (le dedans en lattes de bois
  // lamellé), sept côtes de bois qui l'enjambent comme la coque d'une pirogue, la scène dessous, le public sur la pelouse en
  // éventail ; le foyer vitré à brise-soleil, les mâts d'éclairage, la grande affiche de tapa
  const y0 = 0.012, sz = -0.42;
  F.box(1.12, 0.08, 0.5, 0, y0, sz - 0.02, P4.concreteD);
  F.box(1.08, 0.006, 0.46, 0, y0 + 0.08, sz - 0.02, P4.glulam);
  for (let k = 0; k < 9; k++) F.box(0.004, 0.007, 0.46, -0.48 + k * 0.12, y0 + 0.08, sz - 0.02, P4.glulamD);
  F.box(1.12, 0.03, 0.012, 0, y0 + 0.05, sz + 0.23, P4.solar);
  const sx = 0.68, sy = 0.66, szz = 0.56, out = new THREE.SphereGeometry(1, 12, 5, Math.PI, Math.PI, 0, Math.PI / 2).scale(sx, sy, szz);
  F.add(out, 0, y0 + 0.08, sz + 0.14, P4.concrete);
  F.add(flip(new THREE.SphereGeometry(1, 12, 5, Math.PI, Math.PI, 0, Math.PI / 2).scale(sx - 0.015, sy - 0.015, szz - 0.015)), 0, y0 + 0.08, sz + 0.14, P4.glulam);
  // les lattes du dedans, plus sombres, en anneaux
  for (const t of [0.35, 0.62, 0.85]) F.add(flip(new THREE.SphereGeometry(1, 12, 1, Math.PI, Math.PI, t, 0.05).scale(sx - 0.02, sy - 0.02, szz - 0.02)), 0, y0 + 0.08, sz + 0.14, P4.glulamD);
  // l'arc épais du bord de la conque
  F.add(new THREE.TorusGeometry(1, 0.03, 4, 14, Math.PI).scale(sx, sy, 1), 0, y0 + 0.08, sz + 0.14, P4.concreteD);
  // les côtes de bois qui enjambent la conque, du sol au sol
  for (let k = 0; k < 7; k++) {
    const ph = Math.PI + ((k + 0.5) / 7) * Math.PI, pts: [number, number, number][] = [];
    for (let j = 0; j <= 4; j++) { const th = (j / 4) * (Math.PI / 2), r = 1.07; pts.push([-Math.cos(ph) * Math.sin(th) * sx * r, y0 + 0.08 + Math.cos(th) * sy * r, sz + 0.14 + Math.sin(ph) * Math.sin(th) * szz * r]); }
    for (let j = 0; j < 4; j++) pole(F, pts[j], pts[j + 1], 0.011, P4.glulamD);
  }
  // le rideau de scène à motif de tapa au fond de la conque, les projecteurs du bord
  tapa(F, 0, 0.12, sz - 0.2, 0.7, 0.07, 0);
  tapa(F, 0, 0.2, sz - 0.2, 0.6, 0.06, 0, 1);
  for (let k = 0; k < 5; k++) F.box(0.03, 0.02, 0.02, -0.4 + k * 0.2, 0.68, sz + 0.12, LAMP, 0, true);
  // la pelouse en éventail : le public assis, les nappes de pique-nique, l'allée
  for (let row = 0; row < 3; row++) {
    const r = 0.5 + row * 0.18, n = 6 + row * 2;
    crowdArc(F, 0, sz + 0.14, 1, r, y0, -0.95 + Math.PI, 0.95 + Math.PI, n, 4, seed + row);
  }
  for (const [x, z, c] of [[-0.5, 0.42, 0xd8484a], [0.46, 0.5, 0xe0b04a], [-0.1, 0.62, P4.solar]] as [number, number, number][]) F.box(0.16, 0.004, 0.12, x, y0, z, c, x);
  stonePath(F, [[0.0, 0.98], [0.0, 0.66]], seed, P4.concreteD, 0.08);
  // le foyer : salle de verre sous un toit plat débordant, ses lames de bois, le guichet, le panneau solaire
  const fx = -0.66, fz = 0.6;
  F.box(0.4, 0.2, 0.28, fx, y0, fz, P4.glass, 0, true);
  F.box(0.5, 0.025, 0.38, fx, y0 + 0.2, fz, P4.concrete);
  for (let k = 0; k < 9; k++) F.box(0.012, 0.2, 0.03, fx - 0.2 + k * 0.05, y0, fz + 0.155, P4.glulam);
  { const [px, pz] = F.at(fx, fz); K.solar(F.p, px, F.y + y0 + 0.225, pz, 2, 0.16, 0.12); }
  F.fig(fx + 0.06, fz + 0.24, cloth(4, 2), Math.PI);
  F.fig(fx - 0.1, fz + 0.3, cloth(4, 4), 2.6);
  // la grande affiche : un pylône de bois couvert d'un tapa géant
  F.box(0.04, 0.82, 0.04, 0.8, y0, 0.36, P4.glulamD);
  F.box(0.26, 0.5, 0.012, 0.8, y0 + 0.3, 0.38, P0.tapa);
  for (const v of [0.36, 0.5, 0.64]) tapa(F, 0.8, v, 0.39, 0.24, 0.05, 0, v > 0.4 ? 1 : 0);
  // les mâts d'éclairage
  for (const s of [-1, 1]) {
    F.cyl(0.01, 0.014, 0.92, 5, s * 0.9, y0, -0.1, P4.steel);
    F.box(0.12, 0.05, 0.03, s * 0.9, y0 + 0.9, -0.1, P4.steel);
    for (const t of [-1, 1]) F.box(0.04, 0.03, 0.012, s * 0.9 + t * 0.03, y0 + 0.91, -0.08, LAMP, 0, true);
  }
  // l'étal des boissons, les lanternes, les vélos, les palmiers, les massifs
  stall(F, 0.6, 0.86, Math.PI, 0xe0b04a, P4.glulam, cloth(4, 1));
  for (const [x, z] of [[-0.3, 0.9], [0.3, 0.9]] as [number, number][]) shellLamp(F, x, z, 0.24);
  bike(F, 0.24, 0.96, 0x3e6aa8, 0.3);
  F.palm(-0.9, -0.88, 0.8); F.palm(0.92, -0.86, 0.72); F.palm(0.94, 0.94, 0.6);
  bed(F, -0.84, -0.3, 0.16, 0.4, seed, P4.concreteD);
  bed(F, 0.86, -0.42, 0.14, 0.34, seed + 1, P4.concreteD);
  kid(F, -0.2, 0.8, cloth(4, 3), -0.6);
  dog(F, 0.4, 0.7, 2, 0xc8a070, false);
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

// ---------- Thermes ----------

/** Une nappe d'eau en stade (bassins des sources), qui bouge comme les autres eaux */
function stadiumWater(m: number, r: number, segs = 5) {
  const pts = stadium(m, r, segs), pos: number[] = [], sd: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    pos.push(0, 0, 0, b[0], 0, b[1], a[0], 0, a[1]);
    sd.push(waterSeed(WATER_SURF, r * 0.8), waterSeed(WATER_SURF, 0), waterSeed(WATER_SURF, 0));
  }
  const g = geo(pos);
  g.setAttribute('aLight', new THREE.Float32BufferAttribute(sd, 1));
  return g;
}

/** Bassin rectangulaire à margelle de basalte, son eau à la hauteur h (sur un socle plein) */
function stonePool(F: Fr, u: number, w: number, wd: number, d: number, h: number, seed: number) {
  F.box(wd, h - 0.012, d, u, 0, w, P0.basalt);
  for (const s of [-1, 1]) { F.box(wd, 0.03, 0.04, u, h - 0.02, w + s * (d / 2 - 0.02), P0.basaltL); F.box(0.04, 0.03, d - 0.08, u + s * (wd / 2 - 0.02), h - 0.02, w, P0.basaltL); }
  const n = Math.round(wd / 0.12);
  for (let i = 0; i < n; i++) { const hh = hash2(i, 5, seed); F.box(wd / n - 0.012, (h - 0.012) * (0.4 + hh * 0.3), 0.008, u - wd / 2 + (i + 0.5) * (wd / n), 0.004, w + d / 2, hh > 0.5 ? P0.basaltL : dark(P0.basalt, 0.84)); }
  water(F, rectWater(wd - 0.08, d - 0.08), u, h - 0.006, w, POOL);
}

function baths1(F: Fr) {
  const seed = 6701;
  sand(F, seed, 6, 0.86);
  for (let i = 0; i < 6; i++) F.add(new THREE.CircleGeometry(0.16 + hash2(i, 1, seed) * 0.1, 7).rotateX(-Math.PI / 2), (hash2(i, 2, seed) - 0.5) * 1.7, 0.004, (hash2(i, 3, seed) - 0.5) * 1.7, GRASS);
  // les bassins d'eau douce : une falaise de basalte au fond d'où tombe la cascade, trois bassins qui descendent vers la rue,
  // reliés par des nappes d'eau ; les baigneurs, l'abri où l'on se change, le poteau gardien de la source
  const rocks = [[-0.56, -0.8, 0.22, 0.48], [-0.2, -0.84, 0.25, 0.62], [0.18, -0.82, 0.24, 0.58], [0.56, -0.78, 0.22, 0.44], [0.84, -0.6, 0.16, 0.3], [-0.84, -0.62, 0.16, 0.32], [0, -0.92, 0.2, 0.74], [-0.4, -0.64, 0.12, 0.24], [0.4, -0.62, 0.12, 0.22], [0.86, -0.88, 0.14, 0.36]];
  rocks.forEach(([x, z, r, h], i) => F.add(new THREE.IcosahedronGeometry(r, 0).scale(1, h / (2 * r), 0.8), x, h / 2, z, [P0.basalt, P0.basaltL, dark(P0.basalt, 0.82)][i % 3], i * 1.3));
  // fougères et mousses sur les rochers
  for (let i = 0; i < 10; i++) { const [x, z, , h] = rocks[i % rocks.length], a = i * 2.4; F.add(new THREE.ConeGeometry(0.03, 0.08, 4).translate(0, 0.04, 0), x + Math.cos(a) * 0.08, h * 0.82, z + 0.06 + Math.sin(a) * 0.04, i % 2 ? 0x4f8a3e : 0x6a9a48, a, false, 0.4); }
  // la cascade et son écume
  water(F, sheetWater(0.12, 0.5, 0.1), 0, 0.14, -0.7, POOL);
  water(F, splashWater(0.07, 8), 0, 0.142, -0.58, POOL);
  // les trois bassins
  stonePool(F, 0, -0.48, 0.72, 0.34, 0.14, seed);
  stonePool(F, 0.04, -0.1, 0.94, 0.4, 0.08, seed + 1);
  stonePool(F, -0.04, 0.34, 1.12, 0.44, 0.03, seed + 2);
  water(F, sheetWater(0.14, 0.064, 0.03), 0.18, 0.08, -0.31, POOL);
  water(F, sheetWater(0.16, 0.05, 0.03), -0.22, 0.03, 0.1, POOL);
  // les becs de bambou qui versent dans le bassin du bas
  for (const s of [-1, 1]) { F.rod(0.009, 0.1, s * 0.38, 0.07, 0.13, P0.bamboo, Math.PI / 2); water(F, sheetWater(0.02, 0.04, 0.02), s * 0.38, 0.03, 0.18, POOL); }
  // les baigneurs : dans l'eau jusqu'à la taille, assis sur la margelle, sur le rocher prêt à sauter
  F.fig(0.2, -0.48, cloth(1, 1), 0.4, false, 'idle', 0.045);
  F.fig(-0.26, -0.1, cloth(1, 3), 1.6, false, 'cheer', -0.02);
  F.fig(0.3, -0.06, cloth(1, 0), -2.2, false, 'idle', -0.02);
  F.fig(-0.36, 0.34, cloth(1, 4), 0.8, false, 'idle', -0.08);
  F.fig(0.24, 0.38, cloth(1, 2), -1.2, false, 'cheer', -0.08);
  F.fig(0.5, 0.58, cloth(1, 1), Math.PI, true, 'idle', -0.04);
  F.fig(0.56, -0.72, cloth(1, 2), 2.6, false, 'cheer', 0.4);
  // le poteau gardien de la source, les cordylines, l'abri de nattes où l'on se change, les étoffes, les calebasses
  carvedPost(F, -0.62, -0.38, 0.56, 0.022);
  for (const [x, z] of [[-0.74, -0.3], [0.7, -0.36], [-0.84, 0.1], [0.82, 0.1]] as [number, number][]) ti(F, x, z, 0.16, x < 0);
  matAwning(F, 0.72, 0.74, 0.3, 0.2, 0.2, -0.1);
  F.fig(0.74, 0.76, cloth(1, 3), 0.3, true, 'idle', -0.05);
  tapaFrame(F, -0.66, 0.8, 0.3);
  rolledMats(F, 0.42, 0.84, 0.2, 3);
  ipu(F, -0.34, 0.74, 3, seed);
  cocos(F, -0.52, 0.66, 5);
  stonePath(F, [[0.06, 0.98], [0.06, 0.6]], seed, P0.basaltL, 0.09);
  bush(F, -0.9, 0.5, 1, 0xd8484a); bush(F, 0.92, 0.46, 0.9, 0xf4f0e8);
  F.palm(-0.92, 0.92, 0.78); F.palm(0.94, -0.3, 0.7);
  breadfruit(F, 0.88, 0.88, 0.46, 1);
  hen(F, -0.2, 0.84, 0.6); dog(F, 0.24, 0.9, 2.4, 0xc8a070, true);
  kid(F, -0.62, 0.52, cloth(1, 2), 1.4);
  // seconde passe : les galets le long des margelles, d'autres têtes dans l'eau, l'enfant qui saute du rocher
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, z = -0.5 + Math.floor(i / 2) * 0.17, h = hash2(i, 7, seed); F.add(new THREE.IcosahedronGeometry(0.03 + h * 0.025, 0).scale(1.2, 0.7, 1), s * (0.5 + z * 0.12 + h * 0.06), 0.01, z, h > 0.5 ? P0.basaltL : P0.basalt, i); }
  for (const [x, z, k] of [[-0.1, 0.36, 1], [0.06, 0.3, 3], [-0.14, -0.12, 0], [0.12, -0.5, 2]] as [number, number, number][]) fan(F, x, z > 0.2 ? -0.03 : z > -0.3 ? 0.02 : 0.08, z, Math.PI + x * 3, cloth(1, k), k % 2 === 1);
  kid(F.sub(0, 0.5, 0), -0.22, -0.66, cloth(1, 4), 0.4, 'cheer');
  // la longue gouttière de bambou sur ses fourches, de la falaise au bassin du milieu
  for (const z of [-0.5, -0.3]) for (const t of [-1, 1]) pole(F, [-0.5 + t * 0.03, 0, z], [-0.5, 0.2 + (z + 0.5) * -0.3, z], 0.005, P0.postD);
  F.add(new THREE.CylinderGeometry(0.01, 0.01, 0.44, 5).rotateX(Math.PI / 2 - 0.25), -0.5, 0.2, -0.42, P0.bamboo);
  water(F, sheetWater(0.02, 0.1, 0.02), -0.5, 0.08, -0.2, POOL);
  // les femmes qui lavent le tapa au bassin du bas, l'étoffe qui sèche sur la corde
  for (const [x, k] of [[-0.42, 1], [-0.24, 3]] as [number, number][]) { F.fig(x, 0.6, cloth(1, k), Math.PI, true, 'idle', -0.04); F.box(0.12, 0.004, 0.08, x, 0.034, 0.52, P0.tapa, 0.2); }
  clothesLine(F, 0.36, 0.62, 0.1, 0.3, [P0.tapa, 0xd8484a, P0.tapaBrown, P0.tapa]);
  // les bananiers près de la source
  banana(F, -0.9, -0.12, 0.3, seed); banana(F, 0.9, -0.08, 0.28, seed + 1); banana(F, -0.78, 0.3, 0.24, seed + 2);
}

function baths2(F: Fr) {
  const seed = 6801;
  sand(F, seed, 6, 0.86);
  // les bains de source du pā : des terrasses de pierre blanche et rose qu'a laissées l'eau chaude, en bassins qui débordent
  // les uns dans les autres, et le geyser qui monte derrière ; la palissade, le grenier, l'abri où l'on se change, le panier
  // qu'on fait cuire dans l'eau qui bout
  const tiers = [[0.05, -0.6, 0.7, 0.28, 0.4], [-0.22, -0.28, 0.5, 0.26, 0.29], [0.28, -0.06, 0.34, 0.23, 0.2], [-0.12, 0.22, 0.56, 0.24, 0.12], [0.3, 0.48, 0.34, 0.2, 0.05]];
  tiers.forEach(([u, w, m, r, h], i) => {
    const c = i % 2 ? SINTER_P : SINTER;
    shell(F, u, 0, w, m, [[r + 0.04, 0], [r + 0.01, h * 0.6], [r, h]], c, { segs: 5, cap: 'top' });
    shell(F, u, h - 0.008, w, m, [[r + 0.012, 0], [r + 0.012, 0.014]], dark(c, 0.92), { segs: 5 });
    water(F, stadiumWater(m, r - 0.025), u, h + 0.002, w, HOT);
    // les draperies de pierre qui pendent du bord, côté rue
    stadium(m, r + 0.01, 5).forEach(([a, b], k) => { if (b > 0.04 && k % 2 === 0) F.add(new THREE.ConeGeometry(0.016, 0.06 + hash2(k, i, seed) * 0.05, 4).rotateX(Math.PI).translate(0, -0.03, 0), u + a, h - 0.01, w + b, dark(c, 0.95)); });
    if (i < 4) F.smoke(u + m * 0.3, h + 0.03, w, 1);
  });
  // les baigneurs dans les bassins tièdes, ceux du bord
  F.fig(-0.3, -0.28, cloth(2, 1), 0.6, false, 'idle', 0.19);
  F.fig(-0.04, 0.22, cloth(2, 3), -0.6, false, 'cheer', 0.02);
  F.fig(-0.26, 0.24, cloth(2, 0), 1.2, false, 'idle', 0.02);
  F.fig(0.34, 0.48, cloth(2, 4), -0.4, false, 'idle', -0.05);
  F.fig(0.56, 0.2, cloth(2, 2), -1.6, true, 'idle', -0.04);
  // le geyser : son cône de pierre blanche, le jet qui monte, la vapeur
  const gx = 0.7, gz = -0.66;
  F.add(new THREE.ConeGeometry(0.17, 0.12, 8), gx, 0.06, gz, SINTER);
  F.cyl(0.04, 0.05, 0.014, 6, gx, 0.115, gz, dark(SINTER, 0.8));
  water(F, fallWater(new THREE.CylinderGeometry(0.014, 0.034, 0.74, 6, 1, true).translate(0, 0.37, 0), 0, 0.74), gx, 0.12, gz, 0xdce8ea);
  for (let k = 0; k < 6; k++) F.sphere(0.05 + k * 0.012, gx + Math.sin(k * 2.1) * 0.03, 0.6 + k * 0.07, gz + Math.cos(k * 2.1) * 0.03, 0xf2f4f2);
  F.smoke(gx, 0.9, gz, 1); F.smoke(gx - 0.04, 0.5, gz + 0.04, 1);
  // le panier de lin qu'on fait cuire dans l'eau qui bout, sur son trépied ; la cuisinière
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; pole(F, [0.28 + Math.cos(a) * 0.12, 0, -0.06 + Math.sin(a) * 0.12], [0.28, 0.42, -0.06], 0.006, P0.postD); }
  F.rod(0.002, 0.16, 0.28, 0.33, -0.06, P0.sennit, 0, Math.PI / 2);
  F.sphere(0.03, 0.28, 0.22, -0.06, P0.sennit, 0.8);
  F.fig(0.5, -0.12, cloth(2, 1), -1.8);
  // le pā : palissade au fond et à gauche, grenier sur son poteau, l'abri ouvert où l'on se change, la porte sculptée
  palisade(F, [[-0.95, 0.2], [-0.95, -0.95], [0.4, -0.95]], 0.24, 0.1, 5);
  pataka(F, -0.7, -0.66, 0.4, 0.8);
  whare(F, -0.7, 0.46, { wd: 0.28, d: 0.34, h: 0.14, open: true, ry: 0.4 });
  rolledMats(F, -0.7, 0.46, 0.4, 3);
  gate(F, 0.62, 0.9, 0.3, 0.38, -0.2);
  for (const s of [-1, 1]) torch(F, 0.62 + s * 0.24, 0.84, 0.28);
  banner(F, -0.92, 0.36, 0.6);
  // le lin (harakeke) en touffes, les calebasses, les nattes, la vie autour
  for (const [x, z] of [[-0.86, 0.74], [0.9, 0.18], [0.86, -0.3], [-0.42, 0.62]] as [number, number][]) for (let k = 0; k < 5; k++) F.add(new THREE.ConeGeometry(0.01, 0.13, 3).translate(0, 0.065, 0), x, 0, z, k % 2 ? 0x4f7e36 : 0x6a8a3e, k * 1.3, false, 0.25 * (k - 2));
  ipu(F, 0.06, 0.66, 3, seed);
  F.box(0.14, 0.004, 0.09, 0.62, 0, 0.36, P1.mat, 0.4);
  kid(F, 0.08, 0.86, cloth(2, 2), -0.4, 'cheer');
  dog(F, -0.3, 0.84, 0.8, 0x4a3a30, true);
  F.palm(0.92, 0.92, 0.7);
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

// ---------- Forum ----------

function forum1(F: Fr) {
  const seed = 7101;
  sand(F, seed, 8, 0.9);
  // le marché du rivage : une place de corail sous le grand banian, des nattes d'ombre et leurs vivres, la plate-forme du
  // chef du marché qui juge les disputes, les pirogues tirées sur le sable devant, le poteau à la conque qui appelle
  F.box(1.04, 0.006, 0.8, 0, 0, -0.02, P1.coral);
  for (let i = 0; i < 14; i++) F.box(0.1, 0.007, 0.1, -0.45 + (i % 7) * 0.15, 0, i < 7 ? -0.38 : 0.34, (i + Math.floor(i / 7)) % 2 ? P1.coralD : P0.basaltL);
  banyan(F, 0.6, -0.6, 1.1, 2);
  // la plate-forme du chef du marché : il juge assis, deux plaideurs devant lui
  paepae(F, -0.54, -0.62, 0.44, 0.3, 0.1, seed);
  const J = F.sub(0, 0.1, 0);
  carvedPost(J, -0.7, -0.7, 0.46, 0.018);
  J.add(new THREE.ConeGeometry(0.018, 0.06, 6).rotateZ(Math.PI / 2), -0.7, 0.52, -0.7, P1.nacre);
  J.box(0.16, 0.004, 0.12, -0.5, 0, -0.66, P1.mat);
  J.fig(-0.5, -0.66, cloth(1, 0), 0, true, 'idle', -0.05);
  F.fig(-0.6, -0.3, cloth(1, 2), Math.PI);
  F.fig(-0.42, -0.32, cloth(1, 4), Math.PI - 0.3, false, 'cheer');
  // les nattes d'ombre en cercle, leurs vivres et leurs marchandes ; les acheteurs
  const stalls: [number, number, number, number][] = [[-0.66, -0.04, Math.PI / 2, 0], [0.66, -0.06, -Math.PI / 2, 1], [-0.34, 0.5, 0.25, 2], [0.36, 0.52, -0.25, 3], [0.02, -0.6, Math.PI, 5]];
  stalls.forEach(([x, z, r, k], i) => {
    matAwning(F, x, z, 0.3, 0.22, 0.2, r);
    const G = F.sub(x, 0, z, r);
    goodsMat(G, 0, 0.02, 0, k, seed + i);
    G.fig(0, -0.07, cloth(1, i), 0, true, 'idle', -0.05);
    if (i < 4) G.fig(0.04, 0.2, cloth(1, i + 2), Math.PI);
  });
  // le poteau à la conque au milieu de la place, ses flammes de tapa
  carvedPost(F, 0.04, 0.06, 0.66, 0.022);
  F.add(new THREE.ConeGeometry(0.02, 0.07, 6).rotateZ(Math.PI / 2), 0.04, 0.74, 0.06, P1.nacre);
  streamers(F, 0.04, 0.06, 0.7, [P0.tapa, P0.tapaBrown, P0.tapaBlack]);
  // le rivage : pirogues tirées au sec, le filet qui sèche, la pirogue sur ses tréteaux, un porteur et sa palanche
  beached(F, -0.62, 0.84, 0.15);
  beached(F, -0.2, 0.9, -0.1);
  fishNet(F, 0.3, 0.88, 0, 0.22);
  canoeOnTrestles(F, 0.7, 0.8, 0.3, 0.3);
  F.fig(0.12, 0.68, cloth(1, 3), -0.3);
  F.rod(0.004, 0.24, 0.12, 0.17, 0.68, P0.bamboo, -0.3);
  for (const s of [-1, 1]) F.sphere(0.03, 0.12 + s * 0.11, 0.11, 0.68 - s * 0.034, P0.sennit, 0.9);
  // les bêtes et les enfants, les cocos, les cordylines
  pig(F, 0.86, 0.3, 2.6); pig(F, 0.9, 0.44, 1.8, 0x8a5a3a);
  hen(F, -0.3, 0.2, 0.4); hen(F, -0.26, 0.26, 2.2, 0x3a3230);
  kid(F, 0.24, 0.22, cloth(1, 1), 1.2);
  dog(F, -0.84, 0.4, 1.4, 0xc8a070, true);
  cocos(F, 0.84, -0.32, 6);
  for (const [x, z] of [[-0.9, -0.88], [-0.92, 0.12], [0.92, 0.12]] as [number, number][]) ti(F, x, z, 0.15, x < 0);
  F.palm(-0.9, 0.92, 0.76); F.palm(0.94, 0.94, 0.68); F.palm(-0.92, -0.3, 0.7);
}

function forum2(F: Fr) {
  const seed = 7201;
  sand(F, seed, 7, 0.9);
  // la halle du marché du pā : une cour close de palissade, sa porte sculptée ; au fond, la longue halle ouverte ; au milieu,
  // le haut whata où s'entassent les vivres du chef sur six poteaux rouges ; deux greniers sur leur poteau ; des rangs de
  // nattes chargées, les porteurs, la foule
  terrace(F, 0, -0.06, 1.86, 1.66, 0.05, seed, false);
  const T = F.sub(0, 0.05, 0);
  palisade(T, [[-0.24, 0.76], [-0.9, 0.76], [-0.9, -0.86], [0.9, -0.86], [0.9, 0.76], [0.24, 0.76]], 0.24, 0.17, 4);
  gate(T, 0, 0.76, 0.4, 0.46);
  whare(T, 0, -0.62, { wd: 0.4, d: 1.5, h: 0.2, open: true, ry: Math.PI / 2, roof: PA.reedD });
  for (let k = 0; k < 5; k++) { goodsMat(T, -0.56 + k * 0.28, -0.62, 0, k, seed + k); T.fig(-0.56 + k * 0.28, -0.72, cloth(2, k), 0, true, 'idle', -0.05); }
  // le whata : plate-forme haute sur six poteaux sculptés rouges, son échelle, les paniers et les poissons secs
  const wz = -0.06, wh = 0.36;
  for (const x of [-0.3, 0, 0.3]) for (const s of [-1, 1]) { T.cyl(0.013, 0.015, wh, 5, x, 0, wz + s * 0.14, PA.red); T.cyl(0.018, 0.018, 0.012, 5, x, wh * 0.6, wz + s * 0.14, PA.redD); }
  T.box(0.72, 0.016, 0.34, 0, wh, wz, P1.carvedD);
  for (let k = 0; k < 9; k++) T.sphere(0.034, -0.28 + (k % 5) * 0.14, wh + 0.04 + Math.floor(k / 5) * 0.05, wz - 0.06 + (k % 2) * 0.1, k % 3 ? P0.sennit : P1.mat, 0.85);
  for (let k = 0; k < 5; k++) T.add(new THREE.ConeGeometry(0.01, 0.05, 4).rotateX(Math.PI), -0.24 + k * 0.12, wh - 0.01, wz + 0.17, 0x8a9a9a);
  T.add(new THREE.BoxGeometry(0.03, wh * 1.2, 0.016).translate(0, wh * 0.6, 0), 0.4, 0, wz + 0.12, P0.post, 0, false, 0.32);
  T.fig(0.12, wz, cloth(2, 3), 0.4, false, 'cheer', wh + 0.016);
  // les deux greniers sur leur poteau, les rangs de nattes dans la cour, les acheteurs, les porteurs et leurs palanches
  pataka(T, -0.7, 0.3, 0.5, 0.8);
  pataka(T, 0.72, 0.28, -0.5, 0.8);
  for (let k = 0; k < 4; k++) { const x = -0.42 + k * 0.28; goodsMat(T, x, 0.42, Math.PI, (k + 2) % 6, seed + 10 + k); T.fig(x, 0.52, cloth(2, k + 1), Math.PI, true, 'idle', -0.05); }
  for (const [x, z, r] of [[-0.3, 0.22, 0.4], [0.2, 0.26, -0.3], [0.5, -0.2, -1.2], [-0.54, -0.18, 1.4]] as [number, number, number][]) T.fig(x, z, cloth(2, x * 10), r);
  for (const [x, z] of [[-0.52, 0.06], [0.48, 0.1]] as [number, number][]) { T.fig(x, z, cloth(2, 4), 0.3); T.rod(0.004, 0.24, x, 0.17, z, P0.bamboo, 0.3); for (const s of [-1, 1]) T.sphere(0.028, x + s * 0.11, 0.11, z - s * 0.034, s > 0 ? P0.sennit : 0x8a9aa4, 0.9); }
  // les torches de la porte, la bannière, le tambour ; dehors, les cochons et le chien
  for (const s of [-1, 1]) torch(F, s * 0.34, 0.92, 0.3);
  banner(T, 0.84, -0.3, 0.6);
  drum(T, -0.8, -0.3, 0.12);
  pig(F, -0.7, 0.92, 0.6); pig(F, -0.56, 0.96, 2.4, 0x8a5a3a);
  dog(F, 0.6, 0.94, 1.8, 0x4a3a30, true);
  kid(F, 0.2, 0.94, cloth(2, 2), 0.4);
  F.palm(0.95, 0.95, 0.68);
}

/** Le « truck » des îles : châssis de camion, caisse de bois peinte à bancs, ouverte sur les côtés */
function truck(F: Fr, u: number, w: number, ry: number) {
  const G = F.sub(u, 0, w, ry);
  for (const [a, b] of [[-0.11, -0.05], [0.11, -0.05], [-0.11, 0.05], [0.11, 0.05]]) G.add(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 7).rotateX(Math.PI / 2), a, 0.022, b * 1.05, 0x2a2826);
  G.box(0.3, 0.02, 0.1, 0, 0.026, 0, 0x2a2826);
  G.box(0.07, 0.07, 0.1, 0.13, 0.046, 0, P3.paintBlue);
  G.box(0.004, 0.03, 0.08, 0.167, 0.08, 0, P3.win, 0, true);
  G.box(0.2, 0.012, 0.11, -0.04, 0.046, 0, P0.post);
  for (const s of [-1, 1]) { G.box(0.2, 0.026, 0.006, -0.04, 0.058, s * 0.053, s > 0 ? P3.paintRust : P3.paintGreen); G.box(0.2, 0.01, 0.006, -0.04, 0.084, s * 0.053, 0xe0b04a); }
  for (const x of [-0.13, -0.04, 0.05]) for (const s of [-1, 1]) G.box(0.008, 0.07, 0.008, x, 0.058, s * 0.05, P0.postD);
  G.box(0.22, 0.012, 0.12, -0.04, 0.128, 0, P3.lime);
  G.fig(-0.06, 0.02, cloth(3, 2), Math.PI / 2, true, 'idle', -0.01);
}

/** Parasol de marchande : son mât, sa toile en cône de couleur */
function umbrella(F: Fr, u: number, w: number, c: number) {
  F.cyl(0.003, 0.003, 0.2, 3, u, 0, w, 0x2a2826);
  F.add(new THREE.ConeGeometry(0.1, 0.05, 8).translate(0, 0.025, 0), u, 0.19, w, c);
}

function forum3(F: Fr) {
  const seed = 7301;
  F.box(1.96, 0.01, 1.96, 0, 0, 0, P3.limeD);
  for (let k = 0; k < 7; k++) F.box(1.96, 0.002, 0.008, 0, 0.01, -0.84 + k * 0.28, dark(P3.limeD, 0.9));
  // les halles de fer : colonnes de fonte peintes en vert, grande voûte de tôle et ses arceaux, lanterne vitrée au faîte,
  // pignons de chaux à grand œil-de-bœuf, l'entrée à fronton et son horloge ; dehors, les vendeuses de couronnes de fleurs
  // sous leurs parasols, le « truck » des îles, les réverbères
  const L = 1.5, r = 0.46, zc = -0.32, eh = 0.3, ky = 0.55;
  F.box(L + 0.04, 0.05, 2 * r + 0.04, 0, 0.01, zc, P3.lime);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
    const x = -L / 2 + 0.03 + k * ((L - 0.06) / 8);
    F.cyl(0.012, 0.014, eh, 6, x, 0.06, zc + s * (r - 0.02), P3.paintGreen);
    F.box(0.034, 0.02, 0.034, x, 0.06 + eh - 0.02, zc + s * (r - 0.02), dark(P3.paintGreen, 0.8));
  }
  for (const s of [-1, 1]) F.box(L, 0.03, 0.03, 0, 0.06 + eh, zc + s * (r - 0.02), dark(P3.paintGreen, 0.85));
  const vault = new THREE.CylinderGeometry(r, r, L, 10, 1, true, Math.PI, Math.PI).rotateZ(-Math.PI / 2).scale(1, ky, 1);
  F.add(vault, 0, 0.06 + eh + 0.02, zc, P3.iron);
  // les arceaux de la voûte, les traînées de rouille
  for (let k = 0; k <= 8; k++) F.add(new THREE.TorusGeometry(r + 0.006, 0.006, 3, 8, Math.PI).rotateY(Math.PI / 2).scale(1, ky, 1), -L / 2 + (k * L) / 8, 0.06 + eh + 0.02, zc, dark(P3.iron, 0.75));
  for (let k = 0; k < 5; k++) { const x = -0.6 + hash2(k, 1, seed) * 1.2; F.add(new THREE.PlaneGeometry(0.03, 0.18).rotateX(-0.9), x, 0.06 + eh + 0.12, zc + r * 0.62, P3.ironRust); }
  // la lanterne vitrée au faîte et son petit toit
  const yt = 0.06 + eh + 0.02 + r * ky;
  F.box(1.1, 0.06, 0.16, 0, yt - 0.01, zc, P3.win, 0, true);
  for (let k = 0; k < 12; k++) F.box(0.008, 0.06, 0.17, -0.54 + k * 0.098, yt - 0.01, zc, dark(P3.paintGreen, 0.8));
  F.add(new THREE.CylinderGeometry(0.1, 0.1, 1.14, 6, 1, false, Math.PI, Math.PI).rotateZ(-Math.PI / 2).scale(1, 0.5, 1), 0, yt + 0.05, zc, P3.iron);
  // les pignons de chaux, leur œil-de-bœuf et ses rayons
  for (const s of [-1, 1]) {
    const G = F.sub(s * (L / 2 + 0.006), 0.06, zc, (s * Math.PI) / 2);
    G.box(2 * r, eh + 0.02, 0.02, 0, 0, 0, P3.lime);
    G.add(new THREE.CircleGeometry(r, 10, 0, Math.PI).scale(1, ky, 1), 0, eh + 0.02, 0.011, P3.lime);
    G.add(new THREE.CircleGeometry(r * 0.62, 8, 0, Math.PI).scale(1, ky, 1), 0, eh + 0.04, 0.014, P3.win, 0, true);
    for (let k = 1; k < 6; k++) { const a = (k / 6) * Math.PI; G.add(new THREE.BoxGeometry(0.008, r * 0.6, 0.004).translate(0, r * 0.3, 0), 0, eh + 0.04, 0.018, P3.lime, 0, false, a - Math.PI / 2); }
    G.box(0.14, 0.22, 0.008, 0, 0, 0.014, 0x3a3430);
  }
  // l'entrée de face : avant-corps de chaux à fronton, la grande porte cintrée, l'horloge
  const ez = zc + r + 0.03;
  F.box(0.42, 0.42, 0.08, 0, 0.06, ez, P3.lime);
  F.box(0.46, 0.03, 0.1, 0, 0.47, ez, P3.limeD);
  const pd: number[] = [];
  quad(pd, [-0.24, 0, 0.05], [0.24, 0, 0.05], [0, 0.13, 0.05], [0, 0.13, 0.05], [0, 0, 1]);
  quad(pd, [-0.24, 0, -0.05], [0.24, 0, -0.05], [0, 0.13, -0.05], [0, 0.13, -0.05], [0, 0, -1]);
  quad(pd, [-0.24, 0, 0.05], [0, 0.13, 0.05], [0, 0.13, -0.05], [-0.24, 0, -0.05], [-1, 1, 0]);
  quad(pd, [0.24, 0, 0.05], [0, 0.13, 0.05], [0, 0.13, -0.05], [0.24, 0, -0.05], [1, 1, 0]);
  F.add(geo(pd), 0, 0.5, ez, P3.lime);
  F.box(0.2, 0.28, 0.01, 0, 0.06, ez + 0.04, 0x3a3430);
  F.add(new THREE.CircleGeometry(0.1, 8, 0, Math.PI), 0, 0.34, ez + 0.042, 0x3a3430);
  F.add(new THREE.CircleGeometry(0.04, 10), 0, 0.555, ez + 0.052, 0xf4f0e8);
  F.box(0.004, 0.03, 0.004, 0, 0.555, ez + 0.056, 0x2a2826); F.box(0.022, 0.004, 0.004, 0.009, 0.555, ez + 0.056, 0x2a2826);
  tapa(F, 0, 0.42, ez + 0.042, 0.4, 0.035);
  // dedans : les étals en rangs, les marchands
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const x = -0.54 + k * 0.36, z = zc + s * 0.18;
    F.box(0.22, 0.06, 0.09, x, 0.06, z, P0.post);
    for (let j = 0; j < 4; j++) F.sphere(0.015, x - 0.075 + j * 0.05, 0.13, z, [0xe0b04a, 0x7a9a3a, 0xd8484a, 0x8a9aa4][(j + k) % 4]);
    F.fig(x, z - s * 0.1, cloth(3, k + s), s > 0 ? Math.PI : 0, false, 'idle', 0.05);
  }
  // les vendeuses de couronnes de fleurs sous leurs parasols
  for (const [x, z, c] of [[-0.66, 0.42, 0xd8484a], [-0.36, 0.56, 0xe0b04a], [0.04, 0.48, P3.paintBlue]] as [number, number, number][]) {
    umbrella(F, x, z, c);
    F.box(0.14, 0.05, 0.08, x, 0, z + 0.04, P0.post);
    for (let j = 0; j < 5; j++) F.sphere(0.011, x - 0.05 + j * 0.025, 0.06, z + 0.04, j % 2 ? 0xf8f4ea : 0xf2a0b0);
    F.fig(x, z - 0.04, cloth(3, x * 10), 0, true, 'idle', -0.05);
  }
  F.fig(-0.5, 0.7, cloth(3, 1), Math.PI); F.fig(-0.2, 0.72, cloth(3, 4), 2.8);
  // le truck garé, les réverbères, les bancs, les vélos, le flamboyant
  truck(F, 0.6, 0.66, Math.PI / 2);
  for (const [x, z] of [[-0.9, 0.2], [0.9, 0.2], [-0.12, 0.88], [0.3, 0.3]] as [number, number][]) streetLamp(F, x, z, 0.3);
  bench(F, -0.8, 0.86, Math.PI); bench(F, 0.88, -0.86, -Math.PI / 2);
  bike(F, 0.26, 0.86, P3.paintBlue, 0.4); bike(F, 0.94, 0.56, 0xd8786c, 1.6);
  F.cyl(0.03, 0.04, 0.34, 6, -0.84, 0, -0.86, TRUNK);
  for (let k = 0; k < 5; k++) { const a = k * 1.3; F.add(new THREE.IcosahedronGeometry(0.13, 0).scale(1.3, 0.45, 1.3), -0.84 + Math.cos(a) * (k ? 0.13 : 0), 0.4 + (k ? 0 : 0.05), -0.86 + Math.sin(a) * (k ? 0.13 : 0), k % 2 ? 0xd8482a : 0xe0602e, a); }
  dog(F, 0.4, 0.92, 2.2, 0xc8a070, true);
  kid(F, -0.04, 0.68, cloth(3, 2), 0.6);
}

// ---------- Taverne : le fare des conteurs ----------

function tavern2(F: Fr) {
  const seed = 7401;
  sand(F, seed, 4, 0.42);
  // le fare des conteurs : une case ronde ouverte (pas le whare à pignon de la maison) sur sa petite terrasse, son toit de
  // roseaux en cône, le feu au milieu ; le conteur debout, son bâton sculpté, ceux qui l'écoutent assis en rond ; le bol de
  // kava, le haut poteau aux flammes de tapa qu'on voit de la rue
  terrace(F, 0, -0.04, 0.9, 0.8, 0.05, seed, true);
  const T = F.sub(0, 0.05, 0), cz = -0.06;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; T.cyl(0.01, 0.012, 0.17, 5, Math.sin(a) * 0.27, 0, cz + Math.cos(a) * 0.27, k % 2 ? PA.red : P1.carved); }
  T.add(new THREE.TorusGeometry(0.275, 0.009, 3, 14).rotateX(Math.PI / 2), 0, 0.17, cz, PA.red);
  fareRoof(T, 0, 0.17, cz, 0, 0.37, 0.3, { c: PA.reed, ridge: false, segs: 5 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; T.add(new THREE.CircleGeometry(0.006, 5), Math.sin(a) * 0.288, 0.175, cz + Math.cos(a) * 0.288, P1.nacre, a); }
  // le feu et ses pierres, la fumée
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; T.sphere(0.016, Math.cos(a) * 0.05, 0.004, cz + Math.sin(a) * 0.05, k % 2 ? P0.basalt : P0.basaltL, 0.7); }
  T.flame(0, 0.01, cz, 0.7);
  T.smoke(0, 0.34, cz, 1);
  // le conteur et ceux qui l'écoutent, les calebasses pendues aux chevrons
  T.fig(0, cz - 0.17, cloth(2, 1), 0, false, 'cheer');
  T.cyl(0.004, 0.004, 0.24, 3, 0.04, 0, cz - 0.17, P1.carved);
  T.sphere(0.012, 0.04, 0.25, cz - 0.17, PA.red);
  for (let k = 0; k < 5; k++) { const a = -1.2 + k * 0.6, x = Math.sin(a) * 0.17, z = cz + Math.cos(a) * 0.17; T.fig(x, z, cloth(2, k + 2), Math.atan2(-x, cz - z), true, 'idle', -0.05); }
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; T.sphere(0.014, Math.sin(a) * 0.2, 0.15, cz + Math.cos(a) * 0.2, 0xb8904a); }
  // devant : le bol de kava, le haut poteau aux flammes, le tambour, les torches, le chien
  kavaBowl(T, 0.3, 0.26, 0, 2);
  T.fig(0.3, 0.34, cloth(2, 4), Math.PI, true, 'idle', -0.05);
  carvedPost(T, -0.34, 0.26, 0.56, 0.018);
  streamers(T, -0.34, 0.26, 0.6, [PA.red, P0.tapa, P2.lashBlack]);
  drum(T, 0.36, -0.36, 0.1);
  for (const s of [-1, 1]) torch(F, s * 0.4, 0.44, 0.28);
  rolledMats(T, -0.34, -0.34, 0.6, 3);
  dog(F, 0.16, 0.45, 0.2, 0xc8a070, true);
  hen(F, -0.18, 0.44, 2.6);
}

// ---------- Cimetière ----------

function cemetery0(F: Fr) {
  const seed = 7501;
  sand(F, seed, 5, 0.86);
  for (let i = 0; i < 7; i++) F.add(new THREE.CircleGeometry(0.16 + hash2(i, 1, seed) * 0.12, 7).rotateX(-Math.PI / 2), (hash2(i, 2, seed) - 0.5) * 1.7, 0.004, (hash2(i, 3, seed) - 0.5) * 1.7, GRASS);
  // le tertre des ancêtres, sobre : la butte herbue cerclée de pierres dressées et d'un rang de galets de corail blanc, la
  // haute pierre de l'ancêtre au sommet ; les petits tertres des familles, l'arbre à fer qui veille, les cordylines du
  // chemin, l'étal des offrandes, ceux qui viennent se recueillir
  const mz = -0.2;
  F.add(new THREE.IcosahedronGeometry(1, 1).scale(0.5, 0.17, 0.38), 0, 0, mz, GRASS);
  F.add(new THREE.CircleGeometry(0.56, 14).rotateX(-Math.PI / 2).scale(1, 1, 0.78), 0, 0.005, mz, 0x8a7458);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; F.box(0.022, 0.012, 0.018, Math.sin(a) * 0.58, 0.004, mz + Math.cos(a) * 0.45, 0xf2eee4, a); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, back = Math.cos(a) < 0 ? 1 : 0, h = 0.08 + hash2(i, 4, seed) * 0.06 + back * 0.08; F.box(0.045, h, 0.035, Math.sin(a) * 0.66, 0, mz + Math.cos(a) * 0.52, i % 2 ? P0.basalt : P0.basaltL, a); }
  F.box(0.07, 0.3, 0.05, 0, 0.12, mz - 0.06, P0.basaltL);
  for (const [x, z] of [[-0.18, mz + 0.04], [0.2, mz], [0.04, mz + 0.16]] as [number, number][]) for (let k = 0; k < 3; k++) F.sphere(0.022 - k * 0.005, x, 0.12 + k * 0.025, z, k % 2 ? P0.basalt : P0.basaltL, 0.8);
  for (let k = 0; k < 6; k++) F.sphere(0.012, -0.05 + k * 0.02, 0.17, mz + 0.06, k % 2 ? 0xf4f0e8 : 0xd8484a);
  // les petits tertres des familles, leur pierre, leurs coquillages et leurs fleurs
  for (const [x, z] of [[-0.62, 0.34], [0.6, 0.4], [-0.66, -0.66]] as [number, number][]) {
    F.add(new THREE.IcosahedronGeometry(1, 0).scale(0.15, 0.05, 0.11), x, 0, z, dark(GRASS, 0.9));
    F.box(0.04, 0.12, 0.03, x, 0, z - 0.08, P0.basaltL);
    for (let k = 0; k < 4; k++) F.sphere(0.01, x - 0.06 + k * 0.04, 0.012, z + 0.1, k % 2 ? 0xf4f0e8 : 0xe8d0c0);
    F.sphere(0.012, x, 0.05, z, 0xd8484a);
  }
  // l'arbre à fer (toa), haut et sombre, ses touffes qui pendent
  const ax = 0.66, az = -0.66;
  F.cyl(0.016, 0.03, 0.96, 5, ax, 0, az, TRUNK);
  for (let k = 0; k < 4; k++) pole(F, [ax, 0.3 + k * 0.14, az], [ax + Math.cos(k * 1.7) * 0.14, 0.4 + k * 0.14, az + Math.sin(k * 1.7) * 0.1], 0.006, TRUNK, 3);
  for (let k = 0; k < 11; k++) { const a = k * 1.7, y = 0.36 + k * 0.055, d = 0.15 - k * 0.009; F.add(new THREE.IcosahedronGeometry(0.05 - k * 0.0015, 0).scale(0.9, 2.1, 0.9), ax + Math.cos(a) * d, y, az + Math.sin(a) * d * 0.8, k % 3 === 0 ? 0x2e4a30 : k % 2 ? 0x3a5a36 : 0x4a6a40, a); }
  breadfruit(F, -0.82, 0.84, 0.46, 2);
  // le chemin, les cordylines qui le bordent, l'étal des offrandes, la torche
  stonePath(F, [[0, 0.98], [0, 0.34]], seed, P0.basaltL, 0.09);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) ti(F, s * 0.14, 0.42 + k * 0.16, 0.14 + (k % 2) * 0.03, true);
  const ox = 0.34, oz = 0.28;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.cyl(0.005, 0.006, 0.12, 4, ox + a * 0.05, 0, oz + b * 0.04, P0.postD);
  F.box(0.13, 0.01, 0.11, ox, 0.12, oz, P0.post);
  F.sphere(0.02, ox - 0.02, 0.14, oz, 0x9ab84a); F.sphere(0.018, ox + 0.03, 0.14, oz, COCO); F.box(0.03, 0.02, 0.03, ox, 0.13, oz + 0.03, 0xe8d050);
  torch(F, -0.3, 0.3, 0.3);
  // ceux qui viennent se recueillir : deux assis devant la butte, une qui apporte des fleurs
  F.fig(-0.1, 0.22, cloth(0, 1), Math.PI, true, 'idle', -0.05);
  F.fig(0.1, 0.24, cloth(0, 3), Math.PI, true, 'idle', -0.05);
  F.fig(0.04, 0.62, cloth(0, 2), Math.PI);
  F.sphere(0.014, 0.04, 0.13, 0.58, 0xf4f0e8);
  F.palm(0.92, 0.9, 0.7);
  // seconde passe : deux tertres de plus, l'abri de nattes au-dessus de ceux qui veillent, d'autres qui arrivent, les offrandes
  for (const [x, z] of [[0.66, 0.0], [-0.7, -0.08]] as [number, number][]) {
    F.add(new THREE.IcosahedronGeometry(1, 0).scale(0.13, 0.045, 0.1), x, 0, z, dark(GRASS, 0.86));
    F.box(0.036, 0.1, 0.03, x, 0, z - 0.07, P0.basalt);
    for (let k = 0; k < 3; k++) F.sphere(0.01, x - 0.04 + k * 0.04, 0.012, z + 0.09, 0xf4f0e8);
  }
  matAwning(F, 0, 0.24, 0.38, 0.22, 0.2, 0);
  F.fig(-0.3, 0.52, cloth(0, 4), Math.PI - 0.4);
  F.fig(-0.24, 0.64, cloth(0, 0), Math.PI - 0.3);
  kid(F, -0.4, 0.64, cloth(0, 3), Math.PI - 0.5, 'idle');
  for (let k = 0; k < 5; k++) F.add(new THREE.ConeGeometry(0.012, 0.03, 5).rotateZ(Math.PI / 2), -0.12 + k * 0.06, 0.1, mz + 0.24 + (k % 2) * 0.02, 0xf2e8d8, k);
  F.box(0.12, 0.004, 0.08, 0.16, 0.06, mz + 0.18, P0.tapa, 0.3);
  ipu(F, 0.42, 0.42, 2, seed);
  bush(F, -0.9, 0.2, 0.8, 0xf4f0e8); bush(F, 0.4, -0.86, 0.8, 0xd8484a);
}

/** Tombe des Mahina : paepae de basalte couvert de galets de corail blanc, pierre dressée au chevet, coquillages, fleurs */
function grave(F: Fr, u: number, w: number, ry: number, seed: number, cloth2 = false) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.3, 0.06, 0.18, 0, 0, 0, P0.basalt);
  for (let k = 0; k < 4; k++) G.box(0.07, 0.04, 0.008, -0.11 + k * 0.074, 0.008, 0.091, hash2(k, 1, seed) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.85));
  G.box(0.28, 0.012, 0.16, 0, 0.06, 0, 0xf2eee4);
  for (let k = 0; k < 5; k++) G.box(0.014, 0.008, 0.012, -0.1 + k * 0.05, 0.072, -0.04 + hash2(k, 2, seed) * 0.08, 0xdcd4c4);
  G.box(0.07, 0.13, 0.024, -0.11, 0.06, 0, P0.basaltL);
  for (let k = 0; k < 2; k++) G.box(0.014, 0.01, 0.018, 0.14, 0.066, -0.04 + k * 0.08, k % 2 ? 0xf4f0e8 : 0xe8d0c0);
  G.sphere(0.013, 0.02, 0.08, 0.02, hash2(3, 3, seed) > 0.5 ? 0xd8484a : 0xf2d870);
  if (cloth2) { G.box(0.12, 0.004, 0.17, 0.05, 0.073, 0, P0.tapa); G.box(0.012, 0.005, 0.17, 0.02, 0.074, 0, P0.tapaBrown); G.box(0.012, 0.005, 0.17, 0.08, 0.074, 0, P0.tapaBlack); }
}

function cemetery1(F: Fr) {
  const seed = 7601;
  sand(F, seed, 5, 0.86, P1.coral);
  // le paepae des ancêtres : un enclos de pierres sèches, sa porte entre deux poteaux sculptés, les tombes couvertes de
  // galets de corail blanc, la plate-forme de la famille du chef au fond (dalles de corail taillées, comme les tombeaux
  // royaux), les frangipaniers, les cordylines, ceux qui apportent des fleurs
  for (const [x0, z0, x1, z1] of [[-0.92, -0.92, 0.92, -0.92], [-0.92, -0.92, -0.92, 0.92], [0.92, -0.92, 0.92, 0.92], [-0.92, 0.92, -0.2, 0.92], [0.2, 0.92, 0.92, 0.92]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.18), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, h = 0.07 + hash2(k, Math.round(x0 * 10 + z0 * 7), seed) * 0.03;
      F.box(len / n - 0.006, h, 0.07, x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, k % 2 ? P0.basalt : P0.basaltL, ry);
      F.box((len / n) * 0.6, 0.02, 0.05, x0 + (x1 - x0) * t, h, z0 + (z1 - z0) * t, P0.basaltL, ry);
    }
  }
  for (const s of [-1, 1]) carvedPost(F, s * 0.17, 0.94, 0.42, 0.02);
  // la plate-forme de la famille du chef : deux gradins de dalles de corail, la pierre dressée, le tapa posé dessus
  slabTier(F, 0, 0, -0.5, 0.66, 0.46, 0.1, seed, P1.coral, P1.coralD, 0xf2eee4);
  slabTier(F, 0, 0.1, -0.54, 0.42, 0.28, 0.08, seed + 1, P1.coral, P1.coralD, 0xf2eee4);
  F.box(0.09, 0.22, 0.04, 0, 0.18, -0.6, P0.basaltL);
  F.box(0.2, 0.004, 0.14, 0, 0.181, -0.48, P0.tapa);
  tapa(F, 0, 0.185, -0.41, 0.2, 0.012);
  for (let k = 0; k < 5; k++) F.sphere(0.012, -0.08 + k * 0.04, 0.19, -0.5, k % 2 ? 0xf4f0e8 : 0xd8484a);
  // les tombes des familles
  const graves: [number, number, number][] = [[-0.56, -0.12, 0], [-0.56, 0.2, 0], [0.56, -0.14, Math.PI], [0.56, 0.18, Math.PI], [-0.5, 0.56, 0.1], [0.54, 0.56, Math.PI - 0.1]];
  graves.forEach(([x, z, r], i) => grave(F, x, z, r, seed + i, i === 1 || i === 4));
  // le chemin de corail, les cordylines, les frangipaniers
  stonePath(F, [[0, 0.98], [0, -0.22]], seed, 0xf2eee4, 0.09);
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) ti(F, s * 0.16, 0.08 + k * 0.26, 0.15, (k + s) % 2 === 0);
  plumeria(F, -0.68, -0.66, 0.62, 1);
  plumeria(F, 0.7, -0.64, 0.58, 3);
  plumeria(F, 0.74, 0.82, 0.5, 5);
  // ceux qui se recueillent : une à genoux qui pose des fleurs, deux debout, une torche
  F.fig(-0.36, 0.2, cloth(1, 1), -Math.PI / 2, true, 'idle', -0.05);
  F.sphere(0.012, -0.44, 0.08, 0.2, 0xf4f0e8);
  F.fig(0.08, 0.04, cloth(1, 3), Math.PI);
  F.fig(-0.08, 0.06, cloth(1, 0), Math.PI);
  torch(F, 0.3, 0.7, 0.3);
  bush(F, -0.76, 0.82, 0.9, 0xf4f0e8);
}

// ---------- Monument de la victoire ----------

function triumph2(F: Fr) {
  const seed = 7701;
  sand(F, seed, 6, 0.86);
  // le trilithe de la victoire : deux hautes pierres de corail dressées, le linteau posé dans leurs encoches, sur un
  // paepae ; l'allée passe dessous. Autour, les trophées de la guerre gagnée aux côtés de l'allié (étraves sculptées, massues
  // et pagaies), les bannières du blason, le haka et les tambours
  paepae(F, 0, -0.2, 1.16, 0.52, 0.06, seed, P1.coral, true);
  const T = F.sub(0, 0.06, 0), sz = -0.2;
  for (const s of [-1, 1]) {
    monolith(T, s * 0.37, 0, sz, 0.24, 0.32, 0.86, STONE, s * 0.04, 0.78);
    // les taches de lichen gris-vert et jaune, les éclats plus clairs de la pierre
    for (let k = 0; k < 6; k++) { const h = hash2(k, s + 2, seed), y = 0.08 + k * 0.13, f = 1 - 0.22 * (y / 0.86); T.box((0.05 + h * 0.05) * f, 0.04 + h * 0.05, 0.004, s * 0.37 + (h - 0.5) * 0.1 * f, y, sz + 0.16 * f + 0.003, [0x8a9a5a, 0xc8b860, dark(STONE, 0.84), 0xd0c8b4][k % 4]); }
    T.box(0.19, 0.04, 0.12, s * 0.37, 0.86, sz, dark(STONE, 0.86));
  }
  T.box(1.02, 0.14, 0.22, 0, 0.84, sz, P1.coral);
  for (let k = 0; k < 6; k++) T.box(0.1, 0.06, 0.004, -0.4 + k * 0.16, 0.88, sz + 0.112, k % 2 ? dark(P1.coral, 0.86) : P1.coralD);
  for (let k = 0; k < 8; k++) T.sphere(0.012, -0.32 + k * 0.09, 0.8, sz + 0.16, k % 2 ? 0xf4f0e8 : 0xd8484a);
  stonePath(F, [[0, 0.98], [0, -0.96]], seed, P0.basaltL, 0.1);
  // les trophées : deux hautes étraves sculptées rouges, le râtelier des massues et des pagaies prises
  for (const s of [-1, 1]) {
    const G = F.sub(s * 0.66, 0, 0.08, s * 0.3);
    G.box(0.05, 0.52, 0.1, 0, 0, 0, PA.red);
    for (let k = 0; k < 3; k++) { G.add(new THREE.TorusGeometry(0.03, 0.008, 3, 8), 0, 0.12 + k * 0.14, 0.052, PA.redD); G.add(new THREE.CircleGeometry(0.006, 5), 0, 0.12 + k * 0.14, 0.056, P1.nacre); }
    G.sphere(0.03, 0, 0.55, 0, PA.redD, 1.2);
  }
  const R = F.sub(-0.68, 0, -0.62, 0.2);
  for (const s of [-1, 1]) R.box(0.014, 0.22, 0.014, s * 0.14, 0, 0, P1.carved);
  R.box(0.3, 0.012, 0.016, 0, 0.2, 0, P1.carvedD);
  for (let k = 0; k < 5; k++) R.add(new THREE.BoxGeometry(0.024, 0.22, 0.008).translate(0, 0.11, 0), -0.1 + k * 0.05, 0, 0.012, k % 2 ? P1.carvedD : P0.post, 0, false, 0, 0.2);
  for (const s of [-1, 1]) R.add(new THREE.BoxGeometry(0.02, 0.26, 0.006).translate(0, 0.13, 0), s * 0.06, 0, 0.03, P0.post, 0, false, s * 0.5);
  // les bannières aux couleurs du blason, les tambours, le haka, ceux qui regardent
  banner(F, -0.86, -0.4, 1.08);
  banner(F, 0.86, -0.4, 1.08, TEAM_FLAG);
  for (const s of [-1, 1]) { drum(F, s * 0.52, 0.32, 0.12); F.fig(s * 0.6, 0.38, cloth(2, s + 2), -s * 0.8, true, 'idle', -0.05); }
  for (const [x, z] of [[-0.24, 0.4], [-0.08, 0.46], [0.08, 0.46], [0.24, 0.4], [-0.16, 0.56], [0.16, 0.56]] as [number, number][]) F.fig(x, z, cloth(2, x * 20 + z * 10), 0, false, 'cheer');
  for (const [x, z] of [[-0.4, 0.84], [0.42, 0.82], [0.62, 0.66]] as [number, number][]) F.fig(x, z, cloth(2, x * 10 + 4), Math.PI);
  kid(F, -0.62, 0.7, cloth(2, 1), 2.6, 'cheer');
  // la palissade aux coins du fond, les torches, les cordylines, le palmier
  palisade(F, [[-0.95, -0.2], [-0.95, -0.95], [-0.42, -0.95]], 0.24, 0.1, 5);
  palisade(F, [[0.42, -0.95], [0.95, -0.95], [0.95, -0.2]], 0.24, 0.1, 5);
  for (const s of [-1, 1]) torch(F, s * 0.24, 0.1, 0.3);
  for (const [x, z] of [[-0.86, 0.3], [0.88, 0.26], [-0.3, -0.62], [0.32, -0.62]] as [number, number][]) ti(F, x, z, 0.15, x < 0);
  F.palm(0.9, 0.92, 0.72);
}

/** Ancre de fer dressée sur son socle : la verge, les deux bras, le jas, l'organeau */
function anchor(F: Fr, u: number, w: number, ry: number) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.14, 0.05, 0.1, 0, 0, 0, P3.limeD);
  G.box(0.012, 0.22, 0.012, 0, 0.05, 0, 0x3a3836);
  G.add(new THREE.TorusGeometry(0.06, 0.008, 3, 8, Math.PI).rotateZ(Math.PI), 0, 0.11, 0, 0x3a3836);
  G.add(new THREE.TorusGeometry(0.018, 0.005, 3, 6), 0, 0.29, 0, 0x3a3836);
  G.box(0.1, 0.01, 0.01, 0, 0.24, 0, 0x3a3836);
}

function triumph3(F: Fr) {
  const seed = 7801;
  F.box(1.96, 0.008, 1.96, 0, 0, 0, P3.limeD);
  // l'arc de la victoire de l'âge de la vapeur : le trilithe refait en chaux de corail, ses encoches gardées, piliers à
  // panneaux sculptés, linteau et attique à frises de tapa, croissant de lune de nacre au sommet ; l'avenue passe dessous,
  // massifs bordés de chaux et grilles de fer, réverbères, drapeaux, ancre et hélice du vapeur en trophées
  F.box(0.42, 0.006, 1.96, 0, 0.008, 0, 0x8a8478);
  for (const s of [-1, 1]) F.box(0.02, 0.02, 1.96, s * 0.22, 0.008, 0, P3.lime);
  for (let k = 0; k < 8; k++) F.box(0.03, 0.002, 0.1, 0, 0.014, -0.84 + k * 0.24, 0xf4f0e8);
  for (const s of [-1, 1]) {
    const x = s * 0.36;
    // le socle de basalte, le monolithe de chaux effilé, ses ligatures de sennit, son panneau sculpté
    F.box(0.36, 0.14, 0.42, x, 0.008, 0, P0.basalt);
    F.box(0.38, 0.02, 0.44, x, 0.148, 0, P0.basaltL);
    for (let k = 0; k < 5; k++) F.box(0.07, 0.05, 0.004, x - 0.14 + k * 0.07, 0.05, 0.212, k % 2 ? P0.basaltL : dark(P0.basalt, 0.84));
    monolith(F, x, 0.168, 0, 0.26, 0.32, 0.7, P3.lime);
    for (const f of [0.08, 0.14, 0.86]) { const k = 1 - 0.18 * f; F.box(0.26 * k + 0.012, 0.022, 0.32 * k + 0.012, x, 0.168 + 0.7 * f, 0, P0.sennit); }
    for (const t of [-1, 1]) {
      F.box(0.12, 0.34, 0.008, x, 0.3, t * 0.152, P1.carved);
      for (let k = 0; k < 4; k++) F.add(new THREE.CircleGeometry(0.008, 5), x, 0.34 + k * 0.08, t * 0.158, P1.nacre, t < 0 ? Math.PI : 0);
    }
    F.box(0.22, 0.03, 0.26, x, 0.868, 0, P3.limeD);
  }
  // le linteau qui déborde comme celui du trilithe, sa grande frise de tapa
  F.box(1.24, 0.17, 0.3, 0, 0.898, 0, P3.lime);
  F.box(1.2, 0.012, 0.28, 0, 0.886, 0, dark(P3.limeD, 0.9));
  for (const t of [-1, 1]) {
    F.box(1.04, 0.13, 0.006, 0, 0.918, t * 0.152, P0.tapa);
    tapa(F, 0, 0.93, t * 0.156, 1.0, 0.05, t < 0 ? Math.PI : 0);
    tapa(F, 0, 0.99, t * 0.156, 1.0, 0.03, t < 0 ? Math.PI : 0, 1);
  }
  // le croissant de lune de nacre sur son bloc de basalte
  F.box(0.16, 0.08, 0.12, 0, 1.068, 0, P0.basalt);
  F.add(new THREE.TorusGeometry(0.1, 0.022, 4, 10, Math.PI * 1.2).rotateZ(Math.PI * 0.9), 0, 1.25, 0, P1.nacre);
  // les grilles de fer et les massifs de part et d'autre de l'avenue
  for (const s of [-1, 1]) {
    bed(F, s * 0.64, 0.52, 0.42, 0.3, seed + s, P3.lime);
    bed(F, s * 0.64, -0.52, 0.42, 0.3, seed + s + 4, P3.lime);
    for (let k = 0; k < 8; k++) F.box(0.004, 0.08, 0.004, s * 0.43 + s * k * 0.06, 0, 0.7, 0x2a2826);
    F.box(0.44, 0.006, 0.006, s * 0.64, 0.07, 0.7, 0x2a2826);
  }
  // les drapeaux, l'ancre et l'hélice du vapeur, les réverbères, les bancs
  banner(F, -0.86, -0.1, 1.1);
  banner(F, 0.86, -0.1, 1.1, TEAM_FLAG);
  anchor(F, -0.72, 0.1, 0.3);
  const H = F.sub(0.72, 0, 0.1);
  H.box(0.14, 0.05, 0.1, 0, 0, 0, P3.limeD);
  H.cyl(0.024, 0.024, 0.04, 6, 0, 0.13, 0, 0x8a6a3a);
  for (let k = 0; k < 3; k++) H.add(new THREE.BoxGeometry(0.05, 0.1, 0.006).translate(0, 0.05, 0), 0, 0.15, 0.02, 0xa07a3a, 0, false, (k / 3) * Math.PI * 2);
  for (const [x, z] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]] as [number, number][]) streetLamp(F, x, z, 0.32);
  bench(F, -0.62, 0.86, Math.PI); bench(F, 0.62, 0.86, Math.PI);
  // les promeneurs, l'enfant, les vélos, les palmiers
  for (const [x, z, r] of [[-0.08, 0.5, Math.PI], [0.1, 0.62, Math.PI - 0.2], [0.06, -0.48, 0.1], [-0.6, 0.94, 0]] as [number, number, number][]) F.fig(x, z, cloth(3, x * 10 + z * 5), r);
  kid(F, 0.1, 0.84, cloth(3, 2), Math.PI);
  bike(F, 0.86, 0.6, P3.paintBlue, 1.6);
  F.palm(-0.92, -0.9, 0.8); F.palm(0.92, -0.9, 0.74);
  dog(F, -0.2, -0.8, 0.6, 0xc8a070, false);
}

// ---------- L'aiguillage de la vague ----------

export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  switch (kind) {
    case 'theater':
      if (size < 2) return false;
      if (age === 1) theater1(F); else if (age === 2) theater2(F); else if (age === 4) theater4(F); else return false;
      return true;
    case 'arena':
      if (size < 3 || age < 1 || age > 2) return false;
      if (age === 1) arena1(F, !!o.bare); else arena2(F, !!o.bare);
      return true;
    case 'baths':
      if (size < 2 || age < 1 || age > 2) return false;
      if (age === 1) baths1(F); else baths2(F);
      return true;
    case 'acropolis':
      if (size < 3 || age < 1 || age > 2) return false;
      acropolis(F, age);
      return true;
    case 'forum':
      if (size < 2 || age < 1 || age > 3) return false;
      [forum1, forum2, forum3][age - 1](F);
      return true;
    case 'tavern':
      if (age !== 2) return false;
      tavern2(F);
      return true;
    case 'cemetery':
      if (size < 2 || age > 1) return false;
      if (age === 0) cemetery0(F); else cemetery1(F);
      return true;
    case 'triumph':
      if (size < 2 || age < 2 || age > 3) return false;
      if (age === 2) triumph2(F); else triumph3(F);
      return true;
  }
  return false;
}
