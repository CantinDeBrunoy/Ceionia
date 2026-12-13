import * as THREE from 'three';
import { Parts, type Glow } from '../parts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Fr, person, tubeW, type V3 } from '../frame';
import { tri, quad, mesh } from './asian';
import { hash2 } from '../../core/rng';
import { SHIP_LAIR_K, FLAG_K, type LairKind } from '../../world/pirateLair';
import { lairCampModel } from './lairCamp';
import { Fr as KitFr, P0 } from './mahina/kit';
import { S, roof, septiFare, sunBanner } from './septi';

/**
 * Les modèles du repaire de Coque-Noire (île des pirates, `docs/histoire-pirates-mahina.md`, vague 3) : la Grande Épave,
 * les maisons sur pilotis, les pontons, les navires amarrés, les grues, les cabanes du quai, les tas de butin, les
 * passerelles des falaises, les cabanes en nid, les remparts de la baie, leurs bastions et leur porte, les tours à canons, le
 * phare et le vieux fort. Du Médiéval (2) au Futuriste (5) : bois, pierre sèche et toile ; tôle rivetée et vapeur ; béton
 * et conteneurs ; ferraille et néon vert pâle. Mêmes conventions que les modèles des villes : coordonnées du lot, origine au
 * centre, façade vers +z, 1 = une case. Sur l'eau, y = 0 est le niveau de la mer
 */

export const P = {
  tar: 0x2c2826, tar2: 0x3d3630, tarHi: 0x4a423a,
  plank: 0x8c6c4a, plankD: 0x66503a, plankL: 0xa8885e, drift: 0x9a917f,
  stone: 0x8e8b85, stoneD: 0x6c6a65, stoneL: 0xa8a59e,
  sail: 0xc4baa4, sailG: 0x9c968a, sailB: 0x8c7056,
  rope: 0xb09a72, iron: 0x47474c, rust: 0x8c4c2c, rust2: 0xa0623a, tin: 0x98a0a4, tin2: 0x7e868a,
  concrete: 0xaaa8a1, concreteD: 0x8a8882,
  flame: 0xffb24a, lamp: 0xffd890, neon: 0x9cf2b4, glass: 0x9cc8c6,
  flag: 0x242428, bone: 0xece6d6, gold: 0xd8b04a, ivy: 0x4c7838, ivy2: 0x5e8a44,
  red: 0x8a3a2a,
};
const CONT = [0x3f7a6a, 0xb0442a, 0x2f5f9e, 0x9a8a3a, 0x6a4a7a];
const CLOTH = [0x7a2e24, 0x3a4a5e, 0xd6ccb8, 0x5a6a3a, 0x8a6a3a, 0x2e2e34];
const LINEN = [0xe8e2d4, 0xb04a3a, 0x4a6a9a, 0xd8c070, 0x7a9a6a];

const R = (v: number, i: number) => hash2(v, i, 151);
const pick = <T>(a: T[], i: number) => a[((i % a.length) + a.length) % a.length];

// ---------- Pièces animées des navires ----------

/**
 * Les pièces animées des navires des Écumeurs (le pavillon qui flotte, les marins qui tanguent ou vont et viennent), quand
 * on les veut à part (`shipAnim`) : le shader des foules (`crowdMat`) les anime, sans rien coûter au processeur. Hors de
 * `shipAnim`, elles sont dessinées fixes avec le reste (les pavillons du repaire à terre)
 */
let animOut: THREE.BufferGeometry[] | null = null;
function animated(p: Parts, draw: (q: Parts) => void, pivot: V3, axis: V3, amp: number, freq: number, phase: number, bounce = 0) {
  if (!animOut) { draw(p); return; }
  const q = new Parts();
  draw(q);
  if (!q.body.length) return;
  const g = q.build(false).body, n = g.attributes.position.count;
  const piv = new Float32Array(n * 3), ax = new Float32Array(n * 3), an = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { piv.set(pivot, i * 3); ax.set(axis, i * 3); an.set([amp, freq, phase, bounce], i * 4); }
  g.setAttribute('aPivot', new THREE.BufferAttribute(piv, 3));
  g.setAttribute('aAxis', new THREE.BufferAttribute(ax, 3));
  g.setAttribute('aAnim', new THREE.BufferAttribute(an, 4));
  animOut.push(g);
}

/** Dessine (`draw`) un navire en mettant à part ses pièces animées : leur géométrie (pour `crowdMat`), ou null s'il n'y en a pas */
export function shipAnim(draw: () => void): THREE.BufferGeometry | null {
  const prev = animOut, out: THREE.BufferGeometry[] = [];
  animOut = out;
  try { draw(); } finally { animOut = prev; }
  if (!out.length) return null;
  const g = out.length === 1 ? out[0] : mergeGeometries(out, false);
  if (out.length > 1) for (const o of out) o.dispose();
  return g;
}

/** Les pièces animées agrandies `k` fois (le navire de combat, dessiné grand puis réduit) : sommets, pivots et rebonds */
export function scaleAnim(g: THREE.BufferGeometry, k: number) {
  g.scale(k, k, k);
  const pv = g.attributes.aPivot, an = g.attributes.aAnim;
  for (let i = 0; i < pv.count; i++) { pv.setXYZ(i, pv.getX(i) * k, pv.getY(i) * k, pv.getZ(i) * k); an.setW(i, an.getW(i) * k); }
  return g;
}

// ---------- Petits objets ----------

/**
 * Les pavillons du repaire : ceux des Écumeurs, ou, la crique devenue un port des Septi (`lairGeo`, rôle `port`), leurs
 * bannières du soleil sur les mêmes hampes
 */
let septiFlags = false;
export function setSeptiFlags(on: boolean) { septiFlags = on; }

/** Le pavillon de l'Arête et du Grappin : noir délavé, une arête de poisson blanche croisée avec un grappin */
export function lairFlag(p: Parts, x: number, y: number, z: number, h: number, s = 1, ry = 0) {
  if (septiFlags) { sunBanner(new KitFr(p, x, y, z, 0), 0, 0, h + 0.1 * s, ry, s * 1.1); return; }
  const c = Math.cos(ry), sn = Math.sin(ry), W = 0.34 * s, Ht = 0.21 * s, top = y + h;
  p.cyl(0.012 * s, 0.016 * s, h, 5, x, y, z, P.plankD);
  // (sur un navire, l'étoffe flotte au vent autour de sa hampe : `shipAnim`)
  animated(p, (q) => flagCloth(q, x, top, z, c, sn, W, Ht, s, ry), [x, top, z], [0, 1, 0], 0.32, 0.55, x * 3 + z * 5);
}

/** L'étoffe du pavillon de l'Arête, contre sa hampe (x, z), son haut en `top` */
function flagCloth(p: Parts, x: number, top: number, z: number, c: number, sn: number, W: number, Ht: number, s: number, ry: number) {
  const at = (u: number, v: number): V3 => [x + u * c, top - v, z - u * sn];
  const cloth = [at(0.01, 0), at(W, 0.015), at(W * 0.93, Ht * 0.55), at(W, Ht), at(0.01, Ht)];
  const pts: number[] = [], ref: V3 = [x + sn * 3, top, z + c * 3];
  tri(pts, cloth[0], cloth[1], cloth[2], ref); tri(pts, cloth[0], cloth[2], cloth[4], ref); tri(pts, cloth[2], cloth[3], cloth[4], ref);
  const back = pts.slice();
  for (let i = 0; i < back.length; i += 9) pts.push(back[i], back[i + 1], back[i + 2], back[i + 6], back[i + 7], back[i + 8], back[i + 3], back[i + 4], back[i + 5]);
  mesh(p, pts, 0, 0, 0, P.flag);
  // l'arête (de biais) et le grappin, en blanc, des deux côtés
  const bone = (u0: number, v0: number, u1: number, v1: number, t = 0.012) => {
    for (const o of [-0.004, 0.004]) {
      const a = at(u0, v0), b = at(u1, v1), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
      const g = new THREE.BoxGeometry(L, t * s, 0.004).rotateZ(Math.atan2(dy, Math.hypot(dx, dz)));
      p.add(g, (a[0] + b[0]) / 2 + sn * o, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + c * o, P.bone, ry);
    }
  };
  bone(W * 0.18, Ht * 0.25, W * 0.82, Ht * 0.78);
  for (const k of [0.35, 0.5, 0.65]) { bone(W * k, Ht * (0.2 + k * 0.6) - 0.025 * s, W * (k + 0.07), Ht * (0.2 + k * 0.6) + 0.01 * s, 0.008); }
  bone(W * 0.3, Ht * 0.8, W * 0.7, Ht * 0.22, 0.01);
}

/** Lanterne : à huile (Médiéval, Industriel : une flamme qui vacille), ampoule (Moderne), néon vert pâle (Futuriste) */
export function lamp(p: Parts, a: number, x: number, y: number, z: number, s = 1) {
  if (a >= 5) { p.box(0.05 * s, 0.07 * s, 0.05 * s, x, y, z, P.neon, 0, 'neon'); return; }
  p.box(0.06 * s, 0.075 * s, 0.06 * s, x, y, z, a >= 4 ? P.lamp : P.flame, 0, true);
  p.box(0.075 * s, 0.015 * s, 0.075 * s, x, y + 0.075 * s, z, P.iron);
}

/** Pieux (de bois ou de béton) d'un point bas à un point haut */
function pile(p: Parts, a: number, x: number, z: number, y0: number, y1: number, r = 0.05) {
  if (a >= 4) p.box(r * 2, y1 - y0, r * 2, x, y0, z, a >= 5 ? P.rust : P.concreteD);
  else p.cyl(r, r * 1.1, y1 - y0, 5, x, y0, z, P.plankD);
}

/** Butin en vrac : caisses, tonneaux, filet, coffre ; conteneurs et ferraille aux âges récents */
function loot(p: Parts, a: number, x: number, y: number, z: number, v: number, s = 1) {
  if (septiFlags) { goods(p, x, y, z, v, s); return; }
  const r = (i: number) => R(v, i);
  for (let i = 0; i < 3; i++) p.box(0.15 * s, 0.13 * s, 0.15 * s, x - 0.12 * s + i * 0.12 * s, y + (i === 1 ? 0.13 * s : 0), z + (r(i) - 0.5) * 0.1, pick([P.plank, P.plankL, P.plankD], v + i), r(i + 4) * 0.6);
  for (let i = 0; i < 2; i++) p.cyl(0.06 * s, 0.055 * s, 0.15 * s, 7, x + 0.16 * s, y, z + (i - 0.5) * 0.14 * s, P.plankD);
  p.box(0.14 * s, 0.09 * s, 0.09 * s, x - 0.05 * s, y, z + 0.13 * s, P.red);
  p.box(0.12 * s, 0.03 * s, 0.07 * s, x - 0.05 * s, y + 0.09 * s, z + 0.13 * s, P.gold);
  if (a >= 4) p.box(0.5 * s, 0.24 * s, 0.22 * s, x - 0.05 * s, y, z - 0.2 * s, pick(CONT, v));
  if (a >= 5) p.box(0.04 * s, 0.03 * s, 0.24 * s, x + 0.2 * s, y + 0.2 * s, z - 0.2 * s, P.neon, 0, 'neon');
}

/** Les marchandises du port des Septi, à la place du butin : paniers de poissons, noix de coco, régimes de bananes, une natte et ses perles */
function goods(p: Parts, x: number, y: number, z: number, v: number, s = 1) {
  for (let i = 0; i < 2; i++) {
    const bx = x - 0.1 * s + i * 0.2 * s;
    p.cyl(0.07 * s, 0.055 * s, 0.09 * s, 7, bx, y, z, P0.sennit);
    for (let j = 0; j < 3; j++) p.add(new THREE.IcosahedronGeometry(0.02 * s, 0).scale(2.2, 0.6, 1), bx + (j - 1) * 0.03 * s, y + 0.09 * s, z + (j % 2 - 0.5) * 0.04 * s, i ? 0x8aa4b0 : 0x6a8a9a, R(v, j) * 3);
  }
  for (let i = 0; i < 4; i++) p.sphere(0.03 * s, x + (i % 2 - 0.5) * 0.06 * s, y + 0.03 * s + (i > 1 ? 0.04 * s : 0), z + 0.14 * s, 0x6a4a2a);
  p.cyl(0.02 * s, 0.035 * s, 0.1 * s, 5, x + 0.16 * s, y, z + 0.14 * s, 0xe0b43a);
  p.box(0.2 * s, 0.006, 0.14 * s, x - 0.14 * s, y, z + 0.15 * s, 0xd4ae62);
  for (let i = 0; i < 4; i++) p.sphere(0.01 * s, x - 0.19 * s + i * 0.035 * s, y + 0.01, z + 0.15 * s, S.coral);
}

/** Corde à linge entre deux points, ses draps de couleur */
function laundry(p: Parts, a: V3, b: V3, v: number) {
  tubeW(p, a, b, 0.004, P.rope, false, 3);
  for (let i = 1; i < 4; i++) {
    const t = i / 4, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - 0.01, z = a[2] + (b[2] - a[2]) * t;
    p.box(0.07, 0.08, 0.005, x, y - 0.08, z, pick(LINEN, v + i), Math.atan2(-(b[2] - a[2]), b[0] - a[0]));
  }
}

/**
 * Un écumeur : chemise ou veste, chapeau à bord, foulard rouge parfois. Sur un navire (`shipAnim`), il tangue avec la houle,
 * ou, `pace` donné, il fait les cent pas sur le pont : un arc de `pace` de rayon, en avant puis en arrière
 */
export function reaver(p: Parts, a: number, x: number, z: number, ry: number, y: number, v: number, arms: 'down' | 'up' | 'out' | 'one' | 'front' = 'down', k = 1, pace = 0) {
  // (`k` : sa taille, plus petite sur un navire dessiné petit puis agrandi, voir `lairShip`)
  const draw = (q: Parts) => {
    const f = new Fr(q, 0, 0, 0, k, 0);
    // (le port des Septi : les gens du port, à leurs couleurs)
    if (septiFlags) { person(f, x / k, z / k, ry, pick([S.turmeric, S.ochre, S.coral, S.algae, 0xd4ae62], v), { y: y / k, legs: 0x7a5a3e, arms, hair: 0x1e1814, skin: 0x9a6a46 }); return; }
    person(f, x / k, z / k, ry, pick(a >= 4 ? [0x4a5a4a, 0x3a3a40, 0x6a5a3a] : CLOTH, v), { y: y / k, legs: a >= 4 ? 0x2e3036 : 0x4a3a2e, arms, hat: R(v, 9) < 0.5 ? 'brim' : a >= 4 ? 'cap' : 'none', hatColor: R(v, 8) < 0.5 ? P.flag : P.red });
  };
  // (le pivot des cent pas, sur le côté : il tourne autour, le pas suit l'arc)
  if (pace) animated(p, draw, [x + Math.cos(ry) * pace, y, z - Math.sin(ry) * pace], [0, 1, 0], 0.55, 0.09, R(v, 14) * 6);
  else animated(p, draw, [x, y, z], [0, 0, 1], 0.07, 0.3 + R(v, 15) * 0.08, R(v, 14) * 6);
}

/**
 * Coque-Noire, le chef des Écumeurs, un peu plus grand que ses hommes : le long manteau noir à revers rouges et boutons d'or,
 * la ceinture rouge, les bottes à revers, le tricorne et sa plume rouge, la barbe noire, le crochet à la main gauche, le sabre
 * à la droite, l'Arête brodée dans le dos. Aux âges récents, le manteau reste et la plume devient un néon vert pâle
 */
export function blackhull(p: Parts, a: number, x: number, y: number, z: number, ry: number, k = 1.25) {
  const F = new Fr(p, x, z, ry, k, y), COAT = 0x1e1c20, RED = 0x9a2a22, GOLD = P.gold;
  // les jambes, les bottes à revers
  for (const s of [-1, 1]) { F.box(0.022, 0.07, 0.024, s * 0.015, 0, 0, 0x2a2a2e); F.box(0.026, 0.012, 0.028, s * 0.015, 0.05, 0, 0x3a2a20); }
  // le manteau long, ses pans, ses revers, ses boutons, la ceinture
  F.box(0.064, 0.09, 0.042, 0, 0.06, 0, COAT);
  for (const s of [-1, 1]) { F.box(0.02, 0.08, 0.044, s * 0.024, 0.02, -0.002, COAT); F.box(0.008, 0.06, 0.003, s * 0.01, 0.09, 0.022, RED); }
  for (const yy of [0.08, 0.1, 0.12]) F.box(0.006, 0.006, 0.003, 0.018, yy, 0.023, GOLD);
  F.box(0.068, 0.012, 0.046, 0, 0.07, 0, RED);
  F.box(0.004, 0.04, 0.003, 0, 0.1, -0.023, P.bone);
  for (const yy of [0.09, 0.105, 0.12]) F.box(0.022, 0.003, 0.003, 0, yy, -0.023, P.bone);
  // les bras : le sabre levé, le crochet
  F.box(0.016, 0.06, 0.018, 0.04, 0.09, 0.01, COAT);
  F.box(0.004, 0.08, 0.012, 0.044, 0.15, 0.03, 0xc4cad2);
  F.box(0.016, 0.06, 0.018, -0.04, 0.08, 0, COAT);
  F.box(0.004, 0.02, 0.004, -0.042, 0.045, 0.008, 0xc4cad2);
  // la tête, la barbe noire, le tricorne et sa plume
  F.box(0.032, 0.032, 0.032, 0, 0.15, 0, 0xd8a878);
  F.box(0.034, 0.02, 0.012, 0, 0.142, 0.012, 0x141214);
  F.box(0.012, 0.006, 0.003, 0.008, 0.162, 0.017, 0x141214);
  F.cyl(0.02, 0.022, 0.016, 7, 0, 0.18, 0, COAT);
  for (let i = 0; i < 3; i++) F.box(0.05, 0.014, 0.006, 0, 0.184, 0, COAT, false, -0.3, (i * 2 * Math.PI) / 3);
  F.box(0.005, 0.035, 0.008, 0.016, 0.2, -0.008, a >= 5 ? P.neon : RED, a >= 5 ? 'neon' : false, -0.5);
}

/** Coque de navire (ou de la Grande Épave) : couples lissés le long de z, la proue vers +z ; renvoie la hauteur du pont */
function hull(p: Parts, L: number, B: number, Hd: number, keel: number, col: number, x = 0, y = 0, z = 0, ry = 0, heel = 0, deck = P.plankD) {
  const n = 7, pts: number[] = [], top: number[] = [], st: V3[][] = [];
  const c = Math.cos(ry), s = Math.sin(ry), ch = Math.cos(heel), sh = Math.sin(heel);
  const W = (u: number, yy: number, w: number): V3 => { const yy2 = yy * ch + u * sh, u2 = u * ch - yy * sh; return [x + u2 * c + w * s, y + yy2, z - u2 * s + w * c]; };
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2 - 1, zz = t * L / 2;
    // demi-largeur : la proue (t > 0) plus fine que la poupe
    const b = B / 2 * (t > 0 ? 1 - Math.pow(t, 1.8) : 1 - Math.pow(-t, 3) * 0.55) + 0.01;
    const sheer = Hd + 0.12 * t * t + (t < -0.6 ? 0.12 : 0);
    st.push([W(-b, sheer, zz), W(-b * 0.82, sheer * 0.35, zz), W(0, keel, zz), W(b * 0.82, sheer * 0.35, zz), W(b, sheer, zz)]);
  }
  const ref = W(0, Hd * 0.3, 0);
  for (let i = 0; i < n; i++) {
    const A = st[i], Bq = st[i + 1];
    for (let k = 0; k < 4; k++) quad(pts, A[k], Bq[k], Bq[k + 1], A[k + 1], ref);
    // le pont, un peu sous le plat-bord
    const d = (q: V3): V3 => [q[0], q[1] - 0.06, q[2]];
    quad(top, d(A[0]), d(Bq[0]), d(Bq[4]), d(A[4]), [ref[0], ref[1] - 5, ref[2]]);
  }
  // le tableau de poupe
  const s0 = st[0];
  quad(pts, s0[0], s0[1], s0[3], s0[4], st[1][2]); tri(pts, s0[1], s0[2], s0[3], st[1][2]);
  mesh(p, pts, 0, 0, 0, col);
  mesh(p, top, 0, 0, 0, deck);
  return Hd;
}

// ---------- La Grande Épave ----------

function hulk(p: Parts, a: number, v: number) {
  // la coque noire, échouée, un peu gîtée ; sa quille dans la vase de la crique, son pont au niveau du quai
  const L = 6, B = 2.4, Hd = 1.45;
  hull(p, L, B, Hd, -0.7, P.tar, 0, 0, 0, 0, 0.05, a >= 4 ? P.concreteD : P.plankD);
  // bordages rapiécés, préceintes, sabords et leurs canons
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 2; i++) p.box(0.02, 0.04, L * 0.82, sx * (B / 2 - 0.02 - i * 0.05), 0.75 + i * 0.32, -0.1, i ? P.tarHi : P.plankD);
    for (let i = 0; i < 5; i++) {
      const zz = -2 + i * 0.85;
      p.box(0.03, 0.14, 0.16, sx * (B / 2 - 0.05), 0.9, zz, a >= 3 ? P.iron : P.red);
      p.add(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 6).rotateZ(Math.PI / 2), sx * (B / 2 + 0.04), 0.97, zz, a >= 3 ? P.iron : 0x3a3a3a);
      if (R(v, i + sx * 7) < 0.5) p.box(0.012, 0.22, 0.3, sx * (B / 2 - 0.01 + 0.012), 0.3 + R(v, i) * 0.3, zz + 0.4, pick([P.plank, P.drift, P.rust], i + v));
      // fenêtres de la batterie basse, allumées la nuit
      if (i % 2) p.box(0.015, 0.08, 0.1, sx * (B / 2 - 0.02), 0.55, zz, P.lamp, 0, true);
    }
  }
  // la figure de proue (une arête de poisson) et le beaupré brisé
  tubeW(p, [0, Hd + 0.15, L / 2 - 0.1], [0, Hd + 0.55, L / 2 + 0.7], 0.04, P.plankD);
  p.box(0.06, 0.24, 0.3, 0, Hd - 0.2, L / 2 + 0.05, P.bone);
  const dy = Hd - 0.05;
  // ---- le corps bâti en dur sur le pont ----
  const wall = a === 2 ? P.stone : a === 3 ? P.stoneD : a === 4 ? P.concrete : P.tin2;
  // le château de poupe : deux étages
  p.box(2.0, 0.7, 1.5, 0, dy, -2.05, wall);
  p.box(2.1, 0.06, 1.6, 0, dy + 0.7, -2.05, a >= 4 ? P.concreteD : P.plankD);
  p.box(1.6, 0.55, 1.2, 0, dy + 0.76, -2.15, a === 2 ? P.plank : a === 3 ? P.rust : a === 4 ? P.concrete : P.rust2);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    p.box(0.012, 0.16, 0.14, sx * 1.006, dy + 0.3, -2.5 + i * 0.45, P.lamp, 0, true);
    if (i < 2) p.box(0.012, 0.14, 0.13, sx * 0.806, dy + 1.0, -2.4 + i * 0.5, P.lamp, 0, true);
  }
  // la galerie de poupe et ses vitraux
  p.box(1.8, 0.05, 0.25, 0, dy + 0.62, -2.95, P.plankD);
  for (let i = 0; i < 5; i++) p.box(0.22, 0.22, 0.012, -0.72 + i * 0.36, dy + 0.3, -2.81, P.lamp, 0, true);
  for (let i = 0; i < 7; i++) p.box(0.025, 0.16, 0.025, -0.84 + i * 0.28, dy + 0.66, -3.05, P.plankD);
  // la salle du capitaine au milieu, toit de bordages, puis de tôle, de béton, de verre
  p.box(1.5, 0.55, 1.6, 0, dy, -0.2, wall);
  for (let i = 0; i < 4; i++) { p.box(0.015, 0.2, 0.18, 0.756, dy + 0.18, -0.8 + i * 0.4, P.lamp, 0, true); p.box(0.015, 0.2, 0.18, -0.756, dy + 0.18, -0.8 + i * 0.4, P.lamp, 0, true); }
  if (a === 2) { p.gable(1.7, 0.4, 1.8, 0, dy + 0.55, -0.2, P.plankD, Math.PI / 2); for (let i = 0; i < 6; i++) p.box(0.012, 0.01, 1.86, -0.6 + i * 0.24, dy + 0.62 + 0.01, -0.2, P.tar2); }
  else if (a === 3) { p.gable(1.7, 0.32, 1.8, 0, dy + 0.55, -0.2, P.rust, Math.PI / 2); for (let i = 0; i < 9; i++) p.box(0.01, 0.014, 1.84, -0.72 + i * 0.18, dy + 0.6, -0.2, P.rust2); }
  else if (a === 4) { p.box(1.7, 0.1, 1.8, 0, dy + 0.55, -0.2, P.concreteD); p.box(0.9, 0.4, 0.8, 0.2, dy + 0.65, -0.2, P.concrete); for (let i = 0; i < 3; i++) p.box(0.012, 0.12, 0.6, 0.656, dy + 0.85, -0.2 + (i - 1) * 0.001, P.lamp, 0, true); }
  else {
    // la coupole de verre rapiécée, ses montants de ferraille et ses plaques
    p.add(new THREE.SphereGeometry(0.85, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1.05), 0, dy + 0.55, -0.2, P.glass, 0, true);
    for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; tubeW(p, [Math.cos(t) * 0.86, dy + 0.55, -0.2 + Math.sin(t) * 0.9], [0, dy + 1.17, -0.2], 0.018, P.rust); }
    for (let i = 0; i < 4; i++) p.box(0.32, 0.22, 0.02, Math.cos(i * 1.7) * 0.5, dy + 0.85, -0.2 + Math.sin(i * 1.7) * 0.5, pick([P.tin, P.rust2, P.tin2], i), i * 1.7);
  }
  // le gaillard d'avant : un fortin
  p.box(1.4, 0.45, 1.1, 0, dy, 1.75, a >= 4 ? P.concrete : P.stone);
  for (let i = 0; i < 4; i++) p.box(0.2, 0.12, 0.14, -0.5 + i * 0.33, dy + 0.45, 2.25, a >= 4 ? P.concreteD : P.stoneD);
  // les mâts, brisés, reconvertis : en hune de guet, en cheminée, en antenne
  for (const [zm, hm] of [[0.85, 2.2], [-1.2, 1.6]] as const) {
    p.cyl(0.05, 0.07, hm, 6, 0, dy, zm, a >= 4 ? P.iron : P.plankD);
    p.box(0.5, 0.04, 0.5, 0, dy + hm * 0.72, zm, P.plankD);
    if (zm > 0) for (const sx of [-1, 1]) { tubeW(p, [0, dy + hm * 0.95, zm], [sx * 1.15, dy + 0.1, zm - 0.6], 0.006, P.rope, false, 3); tubeW(p, [0, dy + hm * 0.95, zm], [sx * 1.15, dy + 0.1, zm + 0.5], 0.006, P.rope, false, 3); }
  }
  // la toile tendue sur le pont, rapiécée ; dans le port des Septi, la halle de leur marché
  if (septiFlags) hall(p, a, dy, v);
  else if (a <= 3) {
    const pts: number[] = [], y0 = dy + 0.75, y1 = dy + 1.25;
    quad(pts, [-1.05, y0, 0.7], [1.05, y0, 0.7], [0.3, y1, 1.1], [-0.3, y1, 1.1], [0, -5, 0.9]);
    mesh(p, pts, 0, 0, 0, P.sail);
    for (let i = 0; i < 3; i++) p.box(0.3, 0.012, 0.25, -0.5 + i * 0.5, y0 + 0.2, 0.82, pick([P.sailB, P.sailG], i));
    for (let i = 0; i < 4; i++) p.cyl(0.012, 0.012, 0.75, 4, -1 + (i % 2) * 2, dy, 0.55 + (i > 1 ? 0.5 : 0), P.plankD);
  }
  if (a === 3) {
    // la chaudière et ses cheminées (la fumée vient de la vue)
    p.cyl(0.24, 0.26, 0.55, 8, -0.45, dy, 0.9, P.iron);
    for (let i = 0; i < 3; i++) p.cyl(0.25, 0.25, 0.03, 8, -0.45, dy + 0.1 + i * 0.16, 0.9, P.rust);
    p.cyl(0.08, 0.09, 1.3, 6, -0.45, dy + 0.55, 0.9, P.iron);
    p.cyl(0.11, 0.08, 0.1, 6, -0.45, dy + 1.85, 0.9, P.rust);
  }
  if (a >= 4) {
    // les antennes, le projecteur sur la hune, les conteneurs
    tubeW(p, [0.4, dy + 1.3, -2.15], [0.4, dy + 2.4, -2.15], 0.015, P.iron);
    tubeW(p, [-0.4, dy + 1.3, -2.15], [-0.4, dy + 2.0, -2.15], 0.012, P.iron);
    p.box(0.3, 0.02, 0.02, 0.4, dy + 2.2, -2.15, P.iron);
    p.box(0.16, 0.16, 0.2, 0, dy + 2.2 * 0.72 + 0.04, 0.85, P.lamp, 0, true);
    if (!septiFlags) for (let i = 0; i < 2; i++) p.box(0.5, 0.26, 1.1, (i - 0.5) * 0.55, dy, 0.6, pick(CONT, v + i));
  }
  if (a >= 5) {
    // les néons du plat-bord et un drone de récupération
    for (const sx of [-1, 1]) p.box(0.02, 0.025, L * 0.7, sx * (B / 2 + 0.005), 1.25, -0.2, P.neon, 0, 'neon');
    p.box(0.2, 0.05, 0.2, 0.8, dy + 2.6, 0.2, P.iron);
    for (const [ux, uz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.cyl(0.06, 0.06, 0.01, 6, 0.8 + ux * 0.13, dy + 2.66, 0.2 + uz * 0.13, P.tin);
    p.box(0.05, 0.02, 0.05, 0.8, dy + 2.58, 0.2, P.neon, 0, 'neon');
  }
  // l'échelle de coupée et la passerelle vers le quai (à l'arrière, -z, et sur les flancs)
  for (const sx of [-1, 1]) {
    tubeW(p, [sx * 1.25, dy, -1], [sx * 1.9, 0.9, -1.4], 0.03, P.plankD);
    p.box(0.3, 0.03, 0.8, sx * 1.55, dy - 0.25, -1.2, P.plank, -sx * 0.3);
  }
  // les pavillons, les lanternes, le butin et l'équipage
  lairFlag(p, 0, dy + 2.2, 0.85, 0.55, 1.5);
  lairFlag(p, 0, dy + 1.31, -2.15, 0.5, 1.2);
  lairFlag(p, 0.95, dy + 0.06, 2.2, 0.55, 1);
  for (const [x, z] of [[-1, 1.2], [1, 1.2], [-1, -1.3], [1, -1.3], [0, 2.3]]) lamp(p, a, x, dy + 0.5, z);
  loot(p, a, -0.6, dy, 1.0, v);
  loot(p, a, 0.55, dy, -1.15, v + 3, 0.9);
  for (let i = 0; i < 4; i++) reaver(p, a, (R(v, i + 20) - 0.5) * 1.4, -1.0 + i * 0.6, R(v, i + 30) * 6.28, dy, v + i, i === 0 ? 'one' : 'down');
  // Coque-Noire sur la galerie, qui toise la crique (rendu, il n'y est plus dans le port des Septi)
  if (!septiFlags) blackhull(p, a, 0.3, dy + 0.67, -2.95, Math.PI);
}

/**
 * La halle du marché des Septi sur le pont de la Grande Épave (le port des Septi, retour n° 17 de l'auteur, variante B) : un
 * grand toit de palmes sur six poteaux, deux étals de poissons et de fruits, des guirlandes de tapa, les marchandes
 */
function hall(p: Parts, a: number, dy: number, v: number) {
  const F = new KitFr(p, 0, dy, 0.75), H = 0.85;
  for (const u of [-1.0, 0, 1.0]) for (const w of [-0.55, 0.55]) if (u || w > 0) F.cyl(0.03, 0.036, H, 5, u, 0, w, a >= 4 ? 0x8a6a48 : P0.postD);
  roof(F.sub(0, H, 0), 1.4, 0.78, 0.62, a >= 5 ? P0.thatchL : P0.thatch, [S.turmeric, S.ochre]);
  // les guirlandes de tapa sous l'égout, curcuma, ocre et corail
  for (const w of [-0.62, 0.62]) for (let i = 0; i < 9; i++) F.box(0.12, 0.07, 0.006, -1.0 + i * 0.25, H - 0.1, w, [S.turmeric, S.ochre, S.coral][i % 3]);
  // les deux étals : poissons en rang, fruits et noix ; une natte et ses perles entre eux
  for (const sx of [-1, 1]) {
    const G = F.sub(sx * 0.5, 0, -0.1);
    for (const [u, w] of [[-0.3, -0.12], [0.3, -0.12], [-0.3, 0.12], [0.3, 0.12]]) G.cyl(0.012, 0.014, 0.25, 4, u, 0, w, P0.postD);
    G.box(0.7, 0.03, 0.3, 0, 0.25, 0, P0.postD);
    G.box(0.72, 0.006, 0.32, 0, 0.28, 0, sx > 0 ? S.coral : S.turmericL);
    if (sx < 0) for (let i = 0; i < 7; i++) G.add(new THREE.IcosahedronGeometry(0.03, 0).scale(2.2, 0.6, 1), -0.27 + i * 0.09, 0.3, (i % 2 - 0.5) * 0.1, i % 2 ? 0x8aa4b0 : 0x6a8a9a);
    else { for (let i = 0; i < 6; i++) G.sphere(0.035, -0.25 + i * 0.1, 0.31, (i % 2 - 0.5) * 0.1, i % 2 ? 0x6a4a2a : 0xe0b43a); G.cyl(0.06, 0.05, 0.07, 6, 0.22, 0.285, 0.06, P0.sennit); }
  }
  F.box(0.4, 0.006, 0.3, 0, 0.005, 0.35, 0xd4ae62);
  for (let i = 0; i < 6; i++) F.sphere(0.014, -0.12 + (i % 3) * 0.12, 0.015, 0.3 + Math.floor(i / 3) * 0.1, S.coral);
  // les marchandes derrière leurs étals, des clients devant
  reaver(p, a, -0.5, 0.75 - 0.42, 0, dy, v, 'front');
  reaver(p, a, 0.5, 0.75 - 0.42, 0, dy, v + 1, 'front');
  reaver(p, a, -0.25, 0.75 + 0.3, Math.PI, dy, v + 2, 'one');
  reaver(p, a, 0.7, 0.75 + 0.35, Math.PI + 0.4, dy, v + 3, 'down');
}

// ---------- Maisons sur pilotis, pontons, navires, grues ----------

/** Une petite maison sur son plancher : murs de planches, de tôle, un conteneur, de la ferraille */
function hut(p: Parts, a: number, v: number, x: number, y: number, z: number, w: number, d: number, h: number) {
  const r = (i: number) => R(v, i);
  if (a === 4) {
    // un conteneur posé là, sa porte, ses nervures
    const c = pick(CONT, v);
    p.box(w, h, d, x, y, z, c);
    for (let i = 0; i < 6; i++) p.box(0.012, h - 0.04, d + 0.012, x - w / 2 + 0.08 + i * (w - 0.16) / 5, y + 0.02, z, dark(c, 0.8));
    p.box(w * 0.3, h * 0.6, 0.012, x - w * 0.2, y, z + d / 2 + 0.003, dark(c, 0.7));
    p.box(w * 0.22, h * 0.3, 0.012, x + w * 0.22, y + h * 0.35, z + d / 2 + 0.004, P.lamp, 0, true);
    return;
  }
  const wall = a === 2 ? pick([P.plank, P.plankD, P.drift], v) : a === 3 ? pick([P.rust, P.tin2, P.rust2], v) : pick([P.tin2, P.rust], v);
  p.box(w, h, d, x, y, z, wall);
  // planches ou plaques rapiécées
  for (let i = 0; i < 3; i++) p.box(0.18 + r(i) * 0.1, 0.12, 0.012, x + (r(i + 3) - 0.5) * w * 0.7, y + 0.06 + r(i + 6) * (h - 0.2), z + d / 2 + 0.004, pick([P.plankL, P.drift, P.tin, P.rust2], v + i));
  // la porte, une fenêtre éclairée
  p.box(0.16, h * 0.7, 0.012, x - w * 0.22, y, z + d / 2 + 0.004, P.tar2);
  p.box(0.14, 0.12, 0.012, x + w * 0.2, y + h * 0.45, z + d / 2 + 0.004, a >= 5 ? P.neon : P.lamp, 0, a >= 5 ? 'neon' : true);
  p.box(0.012, 0.12, 0.12, x + w / 2 + 0.004, y + h * 0.45, z, P.lamp, 0, true);
  // le toit : chaume de toile goudronnée, tôle ondulée, plaques de ferraille
  if (a === 2) { p.gable(w + 0.16, 0.3, d + 0.2, x, y + h, z, pick([P.sailB, P.tar2, P.sailG], v)); }
  else if (a === 3) { const rc = pick([P.rust, 0x6e625a, P.tin2, 0x7a4a34], v); p.gable(w + 0.14, 0.22, d + 0.16, x, y + h, z, rc); for (let i = 0; i < 5; i++) p.box(0.01, 0.012, d + 0.18, x - w / 2 + i * w / 4, y + h + 0.11, z, dark(rc, 1.15)); }
  else {
    p.box(w + 0.12, 0.05, d + 0.12, x, y + h, z, P.tin2, 0.04);
    p.box(w * 0.5, 0.03, d * 0.5, x + 0.1, y + h + 0.05, z - 0.1, P.rust2, 0.3);
    p.box(w + 0.1, 0.02, 0.02, x, y + h - 0.03, z + d / 2 + 0.05, P.neon, 0, 'neon');
  }
}

function stilt(p: Parts, a: number, v: number, w: number, d: number) {
  const deck = 0.72, hw = w / 2, hd = d / 2;
  // les pieux plantés dans le fond de la crique, entretoisés
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) pile(p, a, sx * (hw - 0.08), sz * (hd - 0.1), -1.3, deck, 0.045);
  for (const sx of [-1, 1]) tubeW(p, [sx * (hw - 0.08), 0.1, -hd + 0.1], [sx * (hw - 0.08), deck - 0.05, hd - 0.1], 0.02, a >= 4 ? P.iron : P.plankD, false, 4);
  // le plancher, ses planches, son garde-fou
  p.box(w, 0.06, d, 0, deck, 0, a >= 4 ? P.concreteD : P.plank);
  if (a <= 3) for (let i = 0; i < 6; i++) p.box(w + 0.01, 0.008, 0.01, 0, deck + 0.06, -hd + 0.15 + i * (d - 0.3) / 5, P.plankD);
  for (let i = 0; i < 5; i++) p.box(0.025, 0.16, 0.025, -hw + 0.05 + i * (w - 0.1) / 4, deck + 0.06, hd - 0.03, P.plankD);
  p.box(w - 0.06, 0.02, 0.02, 0, deck + 0.21, hd - 0.03, P.plankD);
  // la maison, un peu en arrière : la terrasse devant, sur la crique
  hut(p, a, v, -0.05, deck + 0.06, -0.2, w * 0.72, d * 0.58, 0.48 + R(v, 2) * 0.12);
  // l'échelle vers l'eau, la barque amarrée, la passerelle vers la falaise (-z)
  for (const sx of [-1, 1]) p.box(0.02, deck + 0.1, 0.02, hw - 0.25 + sx * 0.07, -0.1, hd + 0.02, P.plankD);
  for (let i = 0; i < 4; i++) p.box(0.15, 0.015, 0.02, hw - 0.25, 0.05 + i * 0.17, hd + 0.02, P.plankD);
  if (R(v, 4) < 0.7) {
    const bx = hw - 0.3, bz = hd + 0.35;
    hull(p, 0.7, 0.24, 0.1, -0.05, pick([P.plankD, P.tar2, P.red], v), bx, -0.02, bz, Math.PI / 2 + 0.2, 0, P.plank);
    tubeW(p, [bx, 0.06, bz], [hw - 0.25, deck * 0.4, hd], 0.004, P.rope, false, 3);
  }
  p.box(0.42, 0.04, 0.9, -0.1, deck, -hd - 0.4, P.plankD);
  for (const sz of [-0.8, -0.25]) pile(p, a, -0.1, -hd + sz - 0.1, -1.2, deck, 0.035);
  // la lanterne, le linge, le filet qui sèche, un écumeur
  lamp(p, a, hw - 0.08, deck + 0.24, hd - 0.03);
  laundry(p, [-hw + 0.05, deck + 0.42, hd - 0.05], [hw - 0.15, deck + 0.38, hd - 0.02], v);
  if (R(v, 5) < 0.5) for (let i = 0; i < 3; i++) p.box(0.012, 0.3, 0.22, -hw - 0.006, deck - 0.25, -0.4 + i * 0.25, P.rope);
  if (R(v, 6) < 0.6) reaver(p, a, 0.25, hd - 0.25, R(v, 7) * 6, deck + 0.06, v, R(v, 8) < 0.4 ? 'front' : 'down');
  if (a >= 5) { p.box(0.02, 0.02, d * 0.9, -hw - 0.01, deck - 0.02, 0, P.neon, 0, 'neon'); p.cyl(0.1, 0.02, 0.05, 6, 0.2, deck + 0.6, -0.3, P.tin); }
}

function pier(p: Parts, a: number, v: number, w: number, d: number) {
  const deck = 0.42, hd = d / 2, n = Math.max(2, Math.round(d / 0.9));
  for (let i = 0; i <= n; i++) for (const sx of [-1, 1]) pile(p, a, sx * (w / 2 - 0.06), -hd + i * d / n, -1.3, deck, 0.045);
  p.box(w, 0.05, d, 0, deck, 0, a >= 4 ? P.concreteD : P.plank);
  if (a <= 3) for (let i = 0; i < Math.round(d / 0.22); i++) p.box(w + 0.02, 0.008, 0.012, 0, deck + 0.05, -hd + 0.1 + i * 0.22, R(v, i) < 0.2 ? P.drift : P.plankD);
  else if (a >= 5) for (const sx of [-1, 1]) p.box(0.02, 0.015, d, sx * (w / 2), deck + 0.05, 0, P.neon, 0, 'neon');
  // bittes d'amarrage, cordages, lanternes au bout, caisses
  for (let i = 0; i < n; i++) for (const sx of [-1, 1]) if ((i + (sx > 0 ? 1 : 0)) % 2 === 0) p.cyl(0.035, 0.04, 0.1, 6, sx * (w / 2 - 0.08), deck + 0.05, -hd + 0.4 + i * d / n, P.iron);
  for (const sx of [-1, 1]) { p.cyl(0.02, 0.02, 0.5, 5, sx * (w / 2 - 0.06), deck, hd - 0.05, P.plankD); lamp(p, a, sx * (w / 2 - 0.06), deck + 0.5, hd - 0.05); }
  loot(p, a, 0, deck + 0.05, -hd + 0.5, v, 0.8);
  for (let i = 0; i < 2; i++) reaver(p, a, (R(v, i) - 0.5) * 0.4, -hd + 1.2 + i * d * 0.35, R(v, i + 4) * 6, deck + 0.05, v + i, i ? 'front' : 'down');
  if (septiFlags) fishers(p, a, v, w, d, deck + 0.05);
}

/**
 * Le ponton du port des Septi (retour n° 17 de l'auteur, variante B) : deux pêcheurs au bout, leurs lignes dans l'eau, un
 * séchoir où pendent les filets, une pirogue à balancier amarrée le long
 */
function fishers(p: Parts, a: number, v: number, w: number, d: number, y: number) {
  const hd = d / 2;
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.12), z = hd - 0.3;
    reaver(p, a, x, z, 0, y, v + 5 + sx, 'front');
    const tip: V3 = [x + sx * 0.2, y + 0.42, z + 0.7];
    tubeW(p, [x, y + 0.12, z + 0.06], tip, 0.006, P0.postD, false, 3);
    tubeW(p, tip, [tip[0], -0.05, tip[2] + 0.05], 0.002, 0xe8e0d0, false, 3);
  }
  // le séchoir à filets, près du quai
  const zr = -hd + 0.25;
  for (const sx of [-1, 1]) p.cyl(0.014, 0.016, 0.5, 4, sx * (w / 2 - 0.06), y, zr, P0.postD);
  p.box(w - 0.1, 0.012, 0.012, 0, y + 0.48, zr, P0.postD);
  // le filet qui pend : ses mailles, des fils croisés, plus court au milieu où il retombe
  const nw = w - 0.2, nx = Math.max(6, Math.round(nw / 0.05));
  for (let i = 0; i <= nx; i++) { const u = -nw / 2 + (i * nw) / nx, h = 0.3 - Math.sin((i / nx) * Math.PI) * 0.08; p.box(0.004, h, 0.004, u, y + 0.47 - h, zr, 0x8a7a54); }
  for (let j = 0; j < 5; j++) p.box(nw, 0.004, 0.004, 0, y + 0.44 - j * 0.05, zr, 0x9a8a62);
  for (let i = 0; i < 4; i++) p.sphere(0.018, -w / 2 + 0.15 + i * (w - 0.3) / 3, y + 0.2, zr + 0.01, i % 2 ? S.turmeric : S.coral);
  // la pirogue à balancier le long du ponton
  if (R(v, 40) < 0.7) {
    const sx = R(v, 41) < 0.5 ? -1 : 1, x = sx * (w / 2 + 0.22), zc = (R(v, 42) - 0.5) * d * 0.4;
    p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6).rotateX(Math.PI / 2).scale(1, 0.6, 1), x, 0.03, zc, P0.postD);
    p.box(0.08, 0.01, 0.7, x, 0.07, zc, S.turmericD);
    p.add(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5).rotateX(Math.PI / 2), x + sx * 0.35, 0.01, zc, P0.post);
    for (const o of [-0.15, 0.15]) p.box(0.38, 0.012, 0.015, x + sx * 0.17, 0.08, zc + o, P0.postD);
  }
}

/**
 * Un navire des Écumeurs, proue vers +z. `flag` : le vaisseau amiral de Coque-Noire (trois mâts, château doré, la sirène
 * à la proue, Coque-Noire à la poupe). `ck` : la taille des marins, le navire étant dessiné petit puis agrandi (`lairScale`)
 */
export function lairShip(p: Parts, a: number, v: number, w: number, d: number, flag = false, ck = 1) {
  const L = d * 0.95, B = w * 0.9;
  // la coque faite de plusieurs coques : des bordages de couleurs dépareillées
  const deck = hull(p, L, B, 0.42, -0.4, a >= 4 ? pick([P.rust, P.iron], v) : P.tar, 0, 0, 0, 0, 0, a >= 4 ? P.iron : P.plankD);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) if (R(v, i + sx * 3) < 0.7) { const y = 0.16 + R(v, i) * 0.12, z = -1.2 + i * 0.75; p.box(0.012, 0.12, 0.4, sx * (beam(L, B, z, y + 0.06) + 0.004), y, z, pick([P.plank, P.drift, P.rust2, P.tarHi], v + i), sx * (z > 0 ? -0.12 : 0.04)); }
  if (a === 2) brig(p, a, v, L, B, deck, flag, ck);
  else if (a === 3) steamer(p, a, v, L, B, deck, flag, ck);
  else if (a === 4) smuggler(p, a, v, L, B, deck, flag, ck);
  else {
    // hydroglisseur de ferraille : flotteurs, verrière, hélice carénée, néons
    for (const sx of [-1, 1]) { p.box(0.08, 0.04, L * 0.7, sx * B * 0.45, -0.1, 0, P.rust); p.box(0.02, 0.22, 0.04, sx * B * 0.45, -0.1, 0.8, P.iron); p.box(0.02, 0.22, 0.04, sx * B * 0.45, -0.1, -0.8, P.iron); }
    p.add(new THREE.SphereGeometry(0.35, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1.5), 0, deck, 0.1, P.glass, 0, true);
    p.add(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10, 1, true).rotateX(Math.PI / 2), 0, deck + 0.35, -L / 2 + 0.25, P.tin2);
    p.box(0.5, 0.05, 0.05, 0, deck + 0.35, -L / 2 + 0.25, P.iron);
    for (const sx of [-1, 1]) p.box(0.015, 0.02, L * 0.8, sx * (B / 2 + 0.005), deck - 0.05, 0, P.neon, 0, 'neon');
    lairFlag(p, 0, deck + 0.4, -0.6, 0.35, 0.9);
  }
  if (a >= 5) {
    if (R(v, 11) < 0.7) reaver(p, a, 0.12, -0.2, R(v, 12) * 6, deck, v, 'up', ck);
    reaver(p, a, -0.1, 0.9, 0, deck, v + 1, 'down', ck, 0.3);
    loot(p, a, 0, deck, -L / 2 + 0.95, v, 0.7);
  }
  // la figure de proue sous le beaupré (le brigantin et le vapeur) ; Coque-Noire sur la dunette de son vaisseau amiral
  if (a <= 3) figurehead(p, deck - 0.02, L / 2 + 0.02, flag);
  if (flag) blackhull(p, a, 0, deck + (a === 2 ? 0.42 : 0.36), -L / 2 + 0.3, Math.PI * 0.1, 1.25 * ck);
}

/** La tête de mort peinte des Écumeurs, à plat sur un flanc (`sx` : le bord, −1 ou 1), sa face vers l'extérieur */
function skull(p: Parts, x: number, y: number, z: number, sx: number, s = 1) {
  p.add(new THREE.CircleGeometry(0.075 * s, 8).rotateY(sx * Math.PI / 2), x, y + 0.03 * s, z, P.bone);
  p.box(0.004, 0.045 * s, 0.075 * s, x - sx * 0.001, y - 0.035 * s, z, P.bone);
  for (const e of [-1, 1]) p.add(new THREE.CircleGeometry(0.02 * s, 5).rotateY(sx * Math.PI / 2), x + sx * 0.002, y + 0.03 * s, z + e * 0.03 * s, P.flag);
  for (const r of [0.75, -0.75]) p.add(new THREE.BoxGeometry(0.004, 0.026 * s, 0.22 * s).rotateX(r), x - sx * 0.001, y - 0.07 * s, z, P.bone);
}

/** La demi-largeur de la coque (`hull`, pont à 0.42) au niveau `y`, à la hauteur `z` (proue vers +z) */
function beam(L: number, B: number, z: number, y = 0.42) {
  const t = Math.max(-1, Math.min(1, z / (L / 2))), b = B / 2 * (t > 0 ? 1 - Math.pow(t, 1.8) : 1 - Math.pow(-t, 3) * 0.55) + 0.01;
  // (sous le plat-bord, le bordé rentre : 0.82 à un tiers de la hauteur, puis vers la quille)
  const u = Math.max(0, Math.min(1, (0.42 - y) / 0.273));
  return b * (1 - 0.18 * u) * (y < 0.147 ? Math.max(0, (y + 0.4) / 0.547) : 1);
}

/** Une bande le long du flanc `sx`, qui en suit la courbe de z0 à z1 (préceinte, bandeau peint) */
function strake(p: Parts, L: number, B: number, sx: number, y: number, z0: number, z1: number, h: number, c: number, out = 0.008, n = 8) {
  for (let i = 0; i < n; i++) {
    const za = z0 + (z1 - z0) * i / n, zb = z0 + (z1 - z0) * (i + 1) / n;
    const xa = sx * (beam(L, B, za, y + h / 2) + out), xb = sx * (beam(L, B, zb, y + h / 2) + out);
    p.box(0.02, h, Math.hypot(xb - xa, zb - za) + 0.004, (xa + xb) / 2, y, (za + zb) / 2, c, Math.atan2(xb - xa, zb - za));
  }
}

/** La rambarde du pont, le long du flanc `sx`, en retrait de `inset`, qui suit la courbe de la coque */
function deckRail(p: Parts, L: number, B: number, sx: number, y: number, z0: number, z1: number, n: number, c: number, h = 0.13, inset = 0.04) {
  let prev: V3 | null = null;
  for (let i = 0; i <= n; i++) {
    const z = z0 + (z1 - z0) * i / n, x = sx * (beam(L, B, z) - inset);
    p.box(0.014, h, 0.014, x, y, z, c);
    const top: V3 = [x, y + h, z];
    if (prev) tubeW(p, prev, top, 0.008, c, false, 4);
    prev = top;
  }
}

/** Rambarde de poteaux et de lisse, de (x, z0) à (x, z1) */
function rail(p: Parts, x: number, y: number, z0: number, z1: number, n: number, c: number, h = 0.12) {
  for (let i = 0; i <= n; i++) p.box(0.014, h, 0.014, x, y, z0 + (z1 - z0) * i / n, c);
  tubeW(p, [x, y + h, z0], [x, y + h, z1], 0.008, c, false, 4);
}

/**
 * Le vapeur à roues des Écumeurs (Industriel) : la coque goudronnée rivetée, ses hublots allumés et ses sabords à canons, les
 * deux roues à aubes sous leurs tambours peints d'une tête de mort, le rouf de tôles dépareillées, la passerelle vitrée, la
 * cheminée cerclée de rouille et son sifflet (deux sur le cuirassé, `v` 7), le mât de misaine à voile noire rapiécée et sa
 * hune, le mât d'artimon et son fanal, le canot retourné sur le rouf, le charbon, les tonneaux, l'ancre et l'équipage
 */
export const STEAM_FUNNEL_Z = -0.35;
function steamer(p: Parts, a: number, v: number, L: number, B: number, deck: number, flag: boolean, ck: number) {
  const hb = B / 2, iron = flag ? 0x3a1e1a : P.tar2, two = v === 7;
  // la coque : la préceinte rivetée (dorée sur le vaisseau amiral), la ligne de flottaison rouge, les hublots, les sabords
  for (const sx of [-1, 1]) {
    strake(p, L, B, sx, deck - 0.12, -L * 0.42, L * 0.42, 0.045, iron);
    for (let i = 0; i < 7; i++) { const z = -L * 0.37 + i * L * 0.112; p.box(0.03, 0.012, 0.012, sx * (beam(L, B, z, deck - 0.1) + 0.014), deck - 0.105, z, flag ? P.gold : P.tin2); }
    strake(p, L, B, sx, 0.07, -L * 0.36, L * 0.3, 0.04, P.red, 0.004);
    for (const zz of [-1.2, -0.7, 0.7, 1.1]) { const lit = R(v, zz * 7 + sx) < 0.6; p.box(0.02, 0.05, 0.05, sx * (beam(L, B, zz, deck - 0.2) + 0.006), deck - 0.225, zz, lit ? P.lamp : 0x161414, 0, lit); }
    for (const zz of [-1.04, -0.42, 0.42, 1.04]) {
      const bx = beam(L, B, zz, deck - 0.03);
      p.box(0.012, 0.07, 0.1, sx * (bx + 0.004), deck - 0.07, zz, 0x161414);
      p.box(0.01, 0.07, 0.1, sx * (bx + 0.014), deck + 0.0, zz, P.rust, 0, false, sx * 0.9);
      p.add(new THREE.CylinderGeometry(0.02, 0.026, 0.16, 6).rotateZ(Math.PI / 2), sx * (bx + 0.04), deck - 0.035, zz, P.iron);
    }
    // la roue à aubes : le moyeu, les aubes, sous son tambour peint d'une tête de mort, la bordure de rouille
    const wx = sx * (hb + 0.11);
    p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 6).rotateZ(Math.PI / 2), wx, deck - 0.05, 0, P.iron);
    for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI * 2; p.add(new THREE.BoxGeometry(0.18, 0.03, 0.09).rotateX(an), wx, deck - 0.05 + Math.cos(an) * 0.26, Math.sin(an) * 0.26, P.plankD); }
    p.add(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), wx, deck - 0.05, 0, flag ? 0x3a1e1a : P.tar);
    p.add(new THREE.TorusGeometry(0.36, 0.018, 4, 10, Math.PI).rotateY(Math.PI / 2), sx * (hb + 0.23), deck - 0.05, 0, flag ? P.gold : P.rust);
    skull(p, sx * (hb + 0.235), deck + 0.07, 0, sx, 1.3);
  }
  // l'ancre à la joue de l'étrave, le gouvernail
  const ax = beam(L, B, L / 2 - 0.4, deck - 0.2) + 0.012;
  p.box(0.02, 0.16, 0.02, ax, deck - 0.3, L / 2 - 0.4, P.iron);
  p.add(new THREE.TorusGeometry(0.06, 0.012, 3, 6, Math.PI).rotateZ(Math.PI), ax, deck - 0.29, L / 2 - 0.4, P.iron);
  p.box(0.03, 0.5, 0.14, 0, -0.3, -L / 2 - 0.04, P.plankD);
  // le rouf : des tôles dépareillées, leurs rivets, les fenêtres allumées des deux bords, les portes, le toit qui déborde
  const hw = B * 0.62, hz = -0.15, hd = 1.0, hh = 0.3;
  p.box(hw, hh, hd, 0, deck, hz, P.tin2);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) p.box(0.008, hh * (0.4 + R(v, i + sx) * 0.4), 0.22, sx * (hw / 2 + 0.004), deck + 0.02 + R(v, i * 2 + sx) * 0.05, hz - 0.35 + i * 0.33, pick([P.rust, P.tin, P.rust2, P.iron], v + i + sx));
    for (let i = 0; i < 4; i++) p.box(0.01, 0.08, 0.1, sx * (hw / 2 + 0.006), deck + 0.15, hz - 0.36 + i * 0.24, P.lamp, 0, true);
  }
  p.box(0.16, 0.22, 0.01, 0, deck, hz + hd / 2 + 0.004, P.plankD);
  p.box(hw + 0.08, 0.035, hd + 0.08, 0, deck + hh, hz, P.iron);
  // la passerelle vitrée sur le rouf, sa barre ; la rambarde du toit
  p.box(0.46, 0.24, 0.34, 0, deck + hh + 0.035, 0.12, P.plankD);
  p.box(0.4, 0.09, 0.01, 0, deck + hh + 0.16, 0.295, P.glass, 0, true);
  for (const sx of [-1, 1]) p.box(0.01, 0.09, 0.24, sx * 0.232, deck + hh + 0.16, 0.12, P.glass, 0, true);
  p.box(0.52, 0.03, 0.4, 0, deck + hh + 0.275, 0.12, P.tar2);
  lamp(p, a, 0.18, deck + hh + 0.305, 0.26, 0.8);
  for (const sx of [-1, 1]) rail(p, sx * (hw / 2 + 0.02), deck + hh + 0.035, hz - hd / 2, hz + hd / 2 - 0.4, 3, P.iron, 0.1);
  // la cheminée : cerclée de rouille, sa coiffe noire, le sifflet et son tuyau de vapeur (deux cheminées sur le cuirassé)
  for (const fz of two ? [STEAM_FUNNEL_Z, STEAM_FUNNEL_Z - 0.38] : [STEAM_FUNNEL_Z]) {
    const fr = two ? 0.07 : 0.085;
    p.cyl(fr, fr + 0.01, 1.05, 8, 0, deck + hh + 0.035, fz, P.iron);
    for (const yy of [0.25, 0.6]) p.cyl(fr + 0.012, fr + 0.012, 0.05, 8, 0, deck + hh + 0.035 + yy, fz, P.rust);
    p.cyl(fr + 0.02, fr + 0.005, 0.1, 8, 0, deck + hh + 1.0, fz, 0x161414);
    p.cyl(fr + 0.006, fr + 0.006, 0.05, 8, 0, deck + hh + 0.8, fz, P.red);
  }
  tubeW(p, [0.1, deck + hh + 0.035, STEAM_FUNNEL_Z], [0.1, deck + hh + 0.85, STEAM_FUNNEL_Z + 0.02], 0.012, P.tin);
  p.cyl(0.018, 0.012, 0.07, 5, 0.1, deck + hh + 0.85, STEAM_FUNNEL_Z + 0.02, P.gold);
  // le canot retourné sur le toit du rouf, ses cales
  const bz = hz - 0.3;
  p.add(new THREE.SphereGeometry(0.1, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 3.2).rotateX(Math.PI), 0.1, deck + hh + 0.1, bz, P.plank);
  for (const dz of [-0.15, 0.15]) p.box(0.24, 0.05, 0.03, 0.1, deck + hh + 0.035, bz + dz, P.plankD);
  // le mât de misaine : la voile noire rapiécée sur sa corne, la hune et sa vigie, les étais ; le pavillon en tête
  const mz = 1.0, mh = 1.55;
  p.cyl(0.025, 0.032, mh, 6, 0, deck, mz, P.plankD);
  tubeW(p, [0, deck + mh * 0.82, mz], [0, deck + mh * 0.55, mz - 0.62], 0.012, P.plankD);
  tubeW(p, [0, deck + 0.25, mz], [0, deck + 0.22, mz - 0.6], 0.012, P.plankD);
  const SAILS = [0x2e2a28, 0x3a3532, 0x26221f];
  const sail: V3[] = [[0, deck + 0.28, mz - 0.04], [0, deck + mh * 0.8, mz - 0.04], [0, deck + mh * 0.56, mz - 0.6], [0, deck + 0.26, mz - 0.58]];
  const pts: number[] = [];
  for (const sgn of [1, -1]) { const ref: V3 = [sgn * 3, deck + 0.6, mz - 0.3]; tri(pts, sail[0], sail[1], sail[2], ref); tri(pts, sail[0], sail[2], sail[3], ref); }
  mesh(p, pts, 0, 0, 0, pick(SAILS, v));
  // les pièces rapiécées de toile brune et grise, et un trou (le ciel au travers : toile claire)
  for (const sgn of [-1, 1]) {
    p.box(0.004, mh * 0.16, 0.18, sgn * 0.004, deck + 0.45, mz - 0.2, pick([P.sailB, P.sailG], v));
    p.box(0.004, 0.08, 0.07, sgn * 0.005, deck + 0.75, mz - 0.38, 0xb8c4c8);
  }
  p.cyl(0.13, 0.11, 0.04, 8, 0, deck + mh * 0.72, mz, P.plankD);
  for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2; p.box(0.01, 0.08, 0.01, Math.cos(an) * 0.12, deck + mh * 0.72 + 0.04, mz + Math.sin(an) * 0.12, P.plankD); }
  reaver(p, a, 0.03, mz, 0.4, deck + mh * 0.72 + 0.04, v + 7, 'one', ck);
  tubeW(p, [0, deck + mh, mz], [0, deck + 0.3, L / 2 + 0.05], 0.005, P.rope, false, 3);
  for (const sx of [-1, 1]) tubeW(p, [0, deck + mh * 0.7, mz], [sx * (hb - 0.02), deck, mz - 0.25], 0.004, P.rope, false, 3);
  tubeW(p, [0, deck + mh * 0.95, mz], [0, deck + hh + 1.0, STEAM_FUNNEL_Z], 0.004, P.rope, false, 3);
  lairFlag(p, 0, deck + mh, mz, 0.3, flag ? 1.3 : 1);
  // le mât d'artimon à la poupe et son fanal (le vaisseau amiral : Coque-Noire y tient la poupe, le fanal sur la rambarde)
  const az = -L / 2 + 0.35;
  if (flag) lamp(p, a, hb * 0.6, deck + 0.1, az, 1.1);
  else {
    p.cyl(0.02, 0.026, 0.95, 6, 0, deck, az, P.plankD);
    lamp(p, a, 0, deck + 0.95, az, 1.1);
    tubeW(p, [0, deck + 0.9, az], [0, deck + hh + 0.9, STEAM_FUNNEL_Z], 0.004, P.rope, false, 3);
  }
  // le pont : la rambarde des deux bords, le tas de charbon, les tonneaux, les boulets, le butin derrière le rouf
  for (const sx of [-1, 1]) deckRail(p, L, B, sx, deck - 0.04, -L / 2 + 0.25, L / 2 - 0.45, 8, P.iron);
  for (let i = 0; i < 4; i++) p.add(new THREE.IcosahedronGeometry(0.05 + R(v, i + 20) * 0.03, 0), -0.16 + (i % 2) * 0.09, deck + 0.02 + (i > 1 ? 0.04 : 0), hz + hd / 2 + 0.12 + (i % 2) * 0.05, 0x1c1c1e, R(v, i) * 3);
  for (let i = 0; i < 3; i++) p.cyl(0.05, 0.045, 0.12, 7, hb * 0.55, deck, 0.55 + i * 0.11, P.plankD);
  for (let i = 0; i < 4; i++) p.sphere(0.024, -hb * 0.55 + (i % 2) * 0.05, deck + 0.024 + (i === 3 ? 0.04 : 0), 0.62 + (i > 1 ? 0.045 : 0), 0x24221f);
  p.add(new THREE.TorusGeometry(0.05, 0.016, 4, 9).rotateX(Math.PI / 2), -hb * 0.45, deck + 0.016, 1.35, P.rope);
  loot(p, a, 0, deck, -L / 2 + 0.85, v, 0.7);
  // l'équipage : au canon, à la roue, au charbon, à la proue
  reaver(p, a, hb * 0.6, -0.95, Math.PI / 2, deck, v, 'front', ck);
  reaver(p, a, -0.2, hz + hd / 2 + 0.2, Math.PI, deck, v + 2, 'down', ck);
  reaver(p, a, -0.1, 1.35, 0, deck, v + 1, 'down', ck, 0.25);
  reaver(p, a, 0.05, 0.12, 0, deck + hh + 0.035, v + 3, 'one', ck);
}

/**
 * La vedette des Écumeurs (Moderne), un bateau de contrebandiers : la coque rouillée bandée de noir et de rouge, coulures de
 * rouille, la tête de mort peinte à l'étrave, les pneus pour défenses ; la cabine et la timonerie vitrée, le mât radar et
 * ses antennes, le projecteur ; la mitrailleuse sous son bouclier à l'avant ; à l'arrière la cargaison de contrebande (deux
 * conteneurs sanglés, une bâche, des fûts), le mât de charge, le canot pneumatique et son moteur hors-bord ; l'équipage
 */
function smuggler(p: Parts, a: number, v: number, L: number, B: number, deck: number, flag: boolean, ck: number) {
  const hb = B / 2;
  // la coque : le bandeau noir sous le plat-bord, le liseré rouge (doré sur le navire de Coque-Noire), les coulures
  for (const sx of [-1, 1]) {
    strake(p, L, B, sx, deck - 0.15, -L * 0.45, L * 0.44, 0.11, P.flag, 0.006);
    strake(p, L, B, sx, deck - 0.18, -L * 0.45, L * 0.44, 0.022, flag ? P.gold : P.red, 0.01);
    for (let i = 0; i < 6; i++) { const z = -1.3 + i * 0.45 + R(v, i + 9) * 0.1, h = 0.06 + R(v, i + sx * 4) * 0.08; p.box(0.014, h, 0.025, sx * (beam(L, B, z, deck - 0.2 - h / 2) + 0.008), deck - 0.19 - h, z, P.rust2); }
    skull(p, sx * (beam(L, B, 1.0, deck - 0.1) + 0.012), deck - 0.1, 1.0, sx, 1.1);
  }
  // les pneus en guise de défenses
  for (let i = 0; i < 4; i++) { const z = -1.0 + Math.floor(i / 2) * 0.9; p.add(new THREE.TorusGeometry(0.08, 0.035, 4, 8).rotateY(Math.PI / 2), (i % 2 ? 1 : -1) * (beam(L, B, z, deck - 0.2) + 0.04), deck - 0.2, z, 0x2a2a2a); }
  // la cabine, ses fenêtres allumées, sa porte ; la timonerie vitrée tout autour ; le toit
  const cw = B * 0.64, cz = -0.05, cd = 1.0, ch = 0.34;
  p.box(cw, ch, cd, 0, deck, cz, pick([P.tin2, P.tin], v));
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) p.box(0.01, 0.07, 0.14, sx * (cw / 2 + 0.006), deck + 0.17, cz - 0.3 + i * 0.25, P.lamp, 0, true);
    p.box(0.008, ch * 0.6, 0.25, sx * (cw / 2 + 0.004), deck + 0.03, cz + 0.32, pick([P.rust, P.rust2], v + sx));
  }
  p.box(0.15, 0.24, 0.01, 0, deck, cz - cd / 2 - 0.004, P.iron);
  p.box(cw * 0.9, 0.2, 0.5, 0, deck + ch, cz + 0.2, P.tin);
  p.box(cw * 0.84, 0.11, 0.01, 0, deck + ch + 0.06, cz + 0.455, P.glass, 0, true);
  for (const sx of [-1, 1]) p.box(0.01, 0.11, 0.4, sx * (cw * 0.45 + 0.006), deck + ch + 0.06, cz + 0.2, P.glass, 0, true);
  p.box(cw * 0.96, 0.03, 0.62, 0, deck + ch + 0.2, cz + 0.22, P.iron);
  p.box(cw * 0.9, 0.025, cd * 0.45, 0, deck + ch, cz - 0.27, P.iron);
  // le mât radar : treillis, barre tournante, antennes, la corne de brume, le projecteur ; le pavillon en tête
  const rz = cz + 0.1, ry0 = deck + ch + 0.23;
  for (const [dx, dz] of [[-0.08, -0.06], [0.08, -0.06], [0, 0.07]]) tubeW(p, [dx, ry0, rz + dz], [0, ry0 + 0.7, rz], 0.01, P.iron, false, 4);
  for (const t of [0.25, 0.5]) p.cyl(0.07 * (1 - t), 0.07 * (1 - t), 0.012, 6, 0, ry0 + 0.7 * t, rz, P.iron);
  p.box(0.36, 0.04, 0.05, 0, ry0 + 0.7, rz, P.iron);
  p.cyl(0.02, 0.02, 0.05, 5, 0, ry0 + 0.66, rz, P.tin2);
  for (const sx of [-1, 1]) tubeW(p, [sx * 0.2, ry0, cz + 0.4], [sx * 0.22, ry0 + 0.55, cz + 0.42], 0.004, P.iron, false, 3);
  p.sphere(0.06, -0.15, ry0 + 0.05, cz - 0.05, P.bone, 1);
  p.add(new THREE.CylinderGeometry(0.05, 0.035, 0.08, 7).rotateX(Math.PI / 2), 0.16, ry0 + 0.05, cz + 0.5, P.tin);
  p.add(new THREE.CircleGeometry(0.045, 7), 0.16, ry0 + 0.05, cz + 0.545, P.lamp, 0, true);
  lairFlag(p, 0, ry0 + 0.72, rz, 0.25, 0.9);
  lamp(p, a, 0, ry0 + 0.72, rz + 0.06, 0.7);
  // à l'avant : la mitrailleuse sur son affût, son bouclier, la caisse de munitions ; le guindeau et l'ancre
  const gz = 1.15;
  p.cyl(0.05, 0.07, 0.12, 6, 0, deck, gz, P.iron);
  p.add(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 5).rotateX(Math.PI / 2), 0, deck + 0.17, gz + 0.12, P.iron);
  p.box(0.06, 0.06, 0.16, 0, deck + 0.13, gz - 0.02, P.iron);
  p.box(0.3, 0.16, 0.02, 0, deck + 0.1, gz + 0.06, pick([P.tin2, P.rust], v), 0, false);
  p.box(0.12, 0.07, 0.08, 0.15, deck, gz - 0.2, 0x4a5a3a);
  p.cyl(0.06, 0.06, 0.08, 7, 0, deck, gz + 0.38, P.iron);
  tubeW(p, [0, deck + 0.04, gz + 0.42], [beam(L, B, L / 2 - 0.35) * 0.8, deck - 0.02, L / 2 - 0.35], 0.008, P.iron, false, 3);
  // la rambarde de câble, ses chandeliers
  for (const sx of [-1, 1]) deckRail(p, L, B, sx, deck - 0.04, -L / 2 + 0.3, L / 2 - 0.5, 7, P.tin2, 0.14);
  // à l'arrière, la contrebande : deux conteneurs sanglés, une bâche sur des caisses, des fûts ; le mât de charge et son croc
  const kz = -L / 2 + 0.85;
  for (const [x, c] of [[-0.2, pick(CONT, v)], [0.2, pick(CONT, v + 2)]] as const) {
    p.box(0.34, 0.26, 0.6, x, deck, kz, c);
    for (let i = 0; i < 4; i++) p.box(0.35, 0.22, 0.01, x, deck + 0.02, kz - 0.25 + i * 0.167, new THREE.Color(c).multiplyScalar(0.75).getHex());
    for (const dz of [-0.2, 0.2]) p.box(0.36, 0.272, 0.02, x, deck, kz + dz, P.rope);
  }
  p.add(new THREE.BoxGeometry(0.34, 0.18, 0.3).translate(0, 0.09, 0), 0.05, deck + 0.26, kz + 0.05, P.sailB, 0.2);
  for (let i = 0; i < 3; i++) p.cyl(0.05, 0.05, 0.14, 7, -hb * 0.5 + i * 0.11, deck, kz + 0.45, pick([0x2f5f9e, P.red, 0x3f7a6a], v + i));
  tubeW(p, [hb * 0.6, deck, kz + 0.45], [hb * 0.6, deck + 0.75, kz + 0.45], 0.02, P.rust);
  tubeW(p, [hb * 0.6, deck + 0.2, kz + 0.45], [0.05, deck + 0.65, kz + 0.05], 0.014, P.rust);
  tubeW(p, [0.05, deck + 0.65, kz + 0.05], [0.05, deck + 0.5, kz + 0.05], 0.004, P.rope, false, 3);
  // le canot pneumatique sur le tableau arrière, son hors-bord (pas sur le navire de Coque-Noire, qui y tient la poupe)
  if (!flag) {
    const tz = -L / 2 + 0.12;
    for (const sx of [-1, 1]) p.add(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6).rotateX(Math.PI / 2), sx * 0.16, deck + 0.05, tz, 0x3a3a40);
    p.box(0.3, 0.02, 0.42, 0, deck + 0.01, tz, 0x2e2e34);
    p.box(0.07, 0.14, 0.07, 0, deck + 0.04, tz - 0.24, 0x2a2a2e);
  }
  // le pot d'échappement de la cabine
  p.cyl(0.03, 0.03, 0.28, 6, -cw * 0.3, deck + ch, cz - 0.4, P.rust);
  p.cyl(0.04, 0.03, 0.04, 6, -cw * 0.3, deck + ch + 0.28, cz - 0.4, 0x161414);
  // l'équipage : le tireur à la mitrailleuse, la vigie sur le toit, un homme à la cargaison, un autre qui fait les cent pas
  reaver(p, a, 0, gz - 0.12, 0, deck, v, 'front', ck);
  reaver(p, a, 0.12, cz - 0.3, 0.5, deck + ch + 0.025, v + 3, 'one', ck);
  reaver(p, a, -hb * 0.6, kz + 0.45, Math.PI / 2, deck, v + 2, 'down', ck);
  reaver(p, a, hb * 0.55, 0.65, 0, deck, v + 1, 'down', ck, 0.2);
}

/** La figure de proue : la tête de mort des Écumeurs, ou la sirène dorée du vaisseau amiral */
function figurehead(p: Parts, y: number, z: number, mermaid: boolean) {
  if (!mermaid) {
    // le crâne blanc, penché en avant, ses orbites et son nez noirs, les deux os en croix dessous
    p.sphere(0.075, 0, y, z + 0.06, P.bone, 1, 1.1);
    p.box(0.07, 0.04, 0.06, 0, y - 0.085, z + 0.06, P.bone);
    for (const sx of [-1, 1]) p.box(0.026, 0.026, 0.012, sx * 0.028, y + 0.005, z + 0.128, P.flag);
    p.box(0.014, 0.018, 0.012, 0, y - 0.04, z + 0.125, P.flag);
    for (const r of [0.7, -0.7]) p.add(new THREE.BoxGeometry(0.2, 0.026, 0.026), 0, y - 0.13, z + 0.07, P.bone, 0, false, r);
    return;
  }
  // la sirène dorée, cambrée sous le beaupré : la queue qui s'enroule contre l'étrave, le buste, les bras, la chevelure
  const G = P.gold, G2 = 0xb08a2e;
  p.add(new THREE.TorusGeometry(0.06, 0.022, 5, 9, Math.PI * 1.3).rotateY(Math.PI / 2), 0, y - 0.2, z + 0.02, G2);
  p.add(new THREE.ConeGeometry(0.04, 0.1, 5).rotateX(-0.6), 0, y - 0.27, z + 0.05, G);
  p.add(new THREE.CylinderGeometry(0.03, 0.04, 0.2, 7).rotateX(0.55), 0, y - 0.1, z + 0.08, G);
  p.add(new THREE.CylinderGeometry(0.034, 0.03, 0.11, 7).rotateX(0.75), 0, y + 0.03, z + 0.15, G);
  p.sphere(0.034, 0, y + 0.1, z + 0.2, G, 1);
  p.add(new THREE.BoxGeometry(0.07, 0.11, 0.03).rotateX(0.9), 0, y + 0.06, z + 0.17, G2);
  for (const sx of [-1, 1]) p.add(new THREE.CylinderGeometry(0.011, 0.011, 0.13, 5).rotateX(1.2).rotateZ(sx * 0.4), sx * 0.04, y + 0.06, z + 0.2, G);
}

/**
 * Le brigantin des Écumeurs au Médiéval (le vaisseau amiral : trois mâts) : la coque bordée de planches dépareillées, la
 * préceinte, les sabords et leurs canons, le château de poupe et ses fenêtres allumées, le fanal, le gouvernail, le beaupré,
 * les voiles noires rapiécées et trouées, les haubans et leurs enfléchures, la hune et sa vigie, le pavillon, le pont encombré
 * (tonneaux, cordages, boulets, butin) et l'équipage
 */
function brig(p: Parts, a: number, v: number, L: number, B: number, deck: number, flag: boolean, ck: number) {
  const hb = B / 2;
  // le bordé : des virures sombres le long des flancs, la préceinte goudronnée, quelques planches neuves
  for (const sx of [-1, 1]) {
    for (const [y, c] of [[0.12, P.tar2], [0.24, P.tar2]] as const) p.box(0.012, 0.012, L * 0.62, sx * (hb * 0.9 + 0.006), y, -0.05, c);
    p.box(0.026, 0.045, L * 0.78, sx * (hb + 0.008), deck - 0.1, -0.05, flag ? 0x3a1e1a : P.tar2);
    if (flag) p.box(0.012, 0.014, L * 0.78, sx * (hb + 0.022), deck - 0.07, -0.05, P.gold);
    // les sabords, leurs mantelets relevés, le canon qui dépasse
    const n = flag ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const zz = -L * 0.28 + i * (L * 0.56) / (n - 1);
      p.box(0.012, 0.075, 0.085, sx * (hb + 0.004), deck - 0.2, zz, 0x161414);
      p.box(0.01, 0.06, 0.085, sx * (hb + 0.012), deck - 0.12, zz, flag ? 0x8a2a22 : P.plankD, 0, false, sx * 0.9);
      p.add(new THREE.CylinderGeometry(0.018, 0.022, 0.12, 6).rotateZ(Math.PI / 2), sx * (hb + 0.04), deck - 0.16, zz, P.iron);
    }
  }
  // le gouvernail, sa barre ; le beaupré et son foc
  p.box(0.03, 0.62, 0.12, 0, -0.3, -L / 2 - 0.04, P.plankD);
  tubeW(p, [0, deck + 0.1, L / 2 - 0.1], [0, deck + 0.42, L / 2 + 0.62], 0.024, P.plankD);
  tubeW(p, [0, deck + 0.42, L / 2 + 0.62], [0, deck + 2.0, 0.7], 0.005, P.rope, false, 3);
  // les mâts : deux (le brigantin), trois (le vaisseau amiral)
  const masts: [number, number][] = flag ? [[0.85, 2.5], [-0.05, 2.75], [-0.95, 2.1]] : [[0.5, 2.1], [-0.7, 1.8]];
  const SAILS = [0x2e2a28, 0x3a3532, 0x26221f];
  masts.forEach(([zm, hm], mi) => {
    p.cyl(0.03, 0.045, hm, 6, 0, deck, zm, P.plankD);
    // les voiles carrées noires, rapiécées de toile brune et grise, trouées (des taches de ciel : toile claire au fond)
    for (let k = 0; k < (flag ? 3 : 2); k++) {
      const y = deck + hm * (0.48 + k * 0.22), ww = B * (1.25 - k * 0.28), sh = hm * 0.2;
      p.box(ww, 0.035, 0.035, 0, y, zm, P.plankD);
      p.box(ww * 0.9, sh, 0.02, 0, y - sh - 0.01, zm + 0.02, pick(SAILS, v + k + mi));
      p.box(ww * 0.22, sh * 0.35, 0.024, ww * 0.22 * (k % 2 ? -1 : 1), y - sh * 0.6, zm + 0.022, pick([P.sailB, P.sailG], v + k + mi));
      if (R(v, k * 3 + mi) < 0.75) p.box(ww * 0.08, sh * 0.2, 0.026, -ww * 0.18, y - sh * 0.45, zm + 0.023, 0xb8c4c8);
      if (flag && k === 1) p.box(ww * 0.9, 0.02, 0.024, 0, y - sh * 0.5, zm + 0.024, 0x8a2a22);
    }
    // la hune et sa vigie (le grand mât)
    if (mi === (flag ? 1 : 0)) {
      p.cyl(0.17, 0.15, 0.04, 8, 0, deck + hm * 0.76, zm, P.plankD);
      for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2; p.box(0.012, 0.09, 0.012, Math.cos(an) * 0.16, deck + hm * 0.76 + 0.04, zm + Math.sin(an) * 0.16, P.plankD); }
      reaver(p, a, 0.04, zm, 0.4, deck + hm * 0.76 + 0.04, v + 7, 'one', ck);
    }
    // les haubans de chaque bord et leurs enfléchures
    for (const sx of [-1, 1]) {
      const top: V3 = [0, deck + hm * 0.74, zm], foot: V3 = [sx * (hb + 0.02), deck - 0.02, zm - 0.12];
      for (const dz of [-0.1, 0.06]) tubeW(p, top, [foot[0], foot[1], foot[2] + dz], 0.004, P.rope, false, 3);
      for (let r = 1; r < 6; r++) {
        const t = r / 6, xx = foot[0] * (1 - t), yy = foot[1] + (top[1] - foot[1]) * t;
        p.box(0.004 + Math.abs(xx) * 0.1, 0.004, 0.17 * (1 - t) + 0.02, xx, yy, zm - 0.1 * (1 - t), P.rope);
      }
    }
    tubeW(p, [0, deck + hm, zm], [0, deck + 0.3, zm + (mi ? 0.9 : L / 2 - zm + 0.1)], 0.005, P.rope, false, 3);
  });
  // le pavillon de l'Arête en tête du grand mât, un plus grand sur le vaisseau amiral
  const [zg, hg] = masts[flag ? 1 : 0];
  lairFlag(p, 0, deck + hg, zg, 0.32, flag ? 1.5 : 1.1);
  // le château de poupe : ses fenêtres allumées sur le tableau et les flancs, sa rambarde, ses fanaux
  const cw = B * 0.82, cd = flag ? 0.95 : 0.65, ch = flag ? 0.4 : 0.26, cz = -L / 2 + cd / 2 + 0.04;
  p.box(cw, ch, cd, 0, deck, cz, flag ? 0x3a1e1a : P.plankD);
  if (flag) p.box(cw * 0.86, 0.2, cd * 0.6, 0, deck + ch, cz - cd * 0.18, 0x3a1e1a);
  for (let i = 0; i < (flag ? 4 : 3); i++) p.box(0.07, 0.07, 0.012, -cw * 0.33 + i * (cw * 0.66) / (flag ? 3 : 2), deck + ch * 0.45, cz - cd / 2 - 0.004, P.lamp, 0, true);
  for (const sx of [-1, 1]) {
    p.box(0.012, 0.06, 0.07, sx * (cw / 2 + 0.004), deck + ch * 0.45, cz, P.lamp, 0, true);
    p.box(0.012, 0.05, cd, sx * cw / 2, deck + ch + (flag ? 0.2 : 0), cz, P.plankD);
  }
  p.box(cw, 0.05, 0.012, 0, deck + ch + (flag ? 0.2 : 0), cz - cd / 2, P.plankD);
  if (flag) for (const sx of [-1, 1]) p.box(0.02, ch + 0.2, 0.02, sx * cw / 2, deck, cz - cd / 2 - 0.005, P.gold);
  // le fanal de poupe (trois sur le vaisseau amiral), sur sa potence
  for (const sx of flag ? [-1, 0, 1] : [0]) {
    const lx = sx * cw * 0.4, ly = deck + ch + (flag ? 0.2 : 0);
    p.cyl(0.01, 0.01, 0.2, 4, lx, ly, -L / 2 + 0.02, P.iron);
    lamp(p, a, lx, ly + 0.2, -L / 2 + 0.02, 1.4);
  }
  // le pont encombré : tonneaux, glènes de cordage, pyramide de boulets, caisses, le butin
  for (let i = 0; i < 3; i++) p.cyl(0.05, 0.045, 0.12, 7, (i - 1) * 0.11, deck, 0.95, P.plankD);
  for (const [x, z] of [[-hb * 0.5, 0.25], [hb * 0.45, -0.55]]) p.add(new THREE.TorusGeometry(0.05, 0.016, 4, 9).rotateX(Math.PI / 2), x, deck + 0.016, z, P.rope);
  for (let i = 0; i < 4; i++) p.sphere(0.024, hb * 0.5 + (i % 2) * 0.05 - 0.025, deck + 0.024 + (i === 3 ? 0.04 : 0), 0.3 + (i > 1 ? 0.045 : 0) - (i === 3 ? 0.022 : 0), 0x24221f);
  loot(p, a, 0, deck, -0.35, v, 0.7);
  // l'équipage : à la manœuvre, au guet, aux canons
  reaver(p, a, 0.15, -0.1, R(v, 12) * 6, deck, v, 'up', ck);
  reaver(p, a, -0.2, 0.55, 0, deck, v + 1, 'down', ck, 0.35);
  reaver(p, a, hb * 0.6, 0.7, Math.PI / 2, deck, v + 2, 'front', ck);
  if (flag) { reaver(p, a, -hb * 0.6, -0.2, -Math.PI / 2, deck, v + 3, 'front', ck); reaver(p, a, 0.2, 1.3, 0, deck, v + 4, 'out', ck); }
}

function crane(p: Parts, a: number, v: number) {
  const net = (x: number, y: number, z: number) => { p.box(0.2, 0.18, 0.2, x, y, z, P.rope); p.box(0.14, 0.1, 0.14, x, y + 0.05, z, pick([P.plank, P.gold, P.red], v)); };
  if (a === 2) {
    // le mât de charge : un mât, sa corne, ses haubans, un filet de butin
    p.box(0.4, 0.1, 0.4, 0, 0, 0, P.stone);
    p.cyl(0.05, 0.065, 1.7, 6, 0, 0.1, 0, P.plankD);
    tubeW(p, [0, 0.4, 0], [0, 1.5, 1.2], 0.03, P.plankD);
    tubeW(p, [0, 1.8, 0], [0, 1.5, 1.2], 0.006, P.rope, false, 3);
    tubeW(p, [0, 1.5, 1.2], [0, 0.75, 1.2], 0.006, P.rope, false, 3);
    net(0, 0.55, 1.2);
    for (const sx of [-1, 1]) tubeW(p, [0, 1.75, 0], [sx * 0.5, 0.1, -0.4], 0.005, P.rope, false, 3);
    p.cyl(0.12, 0.12, 0.15, 8, 0.25, 0.1, -0.2, P.plankD);
  } else if (a === 3) {
    // grue à vapeur : sa cabine sur pivot, sa chaudière, sa flèche de fer
    p.cyl(0.32, 0.36, 0.12, 8, 0, 0, 0, P.iron);
    p.box(0.55, 0.45, 0.55, 0, 0.12, -0.05, P.rust);
    p.box(0.012, 0.12, 0.2, 0.28, 0.3, -0.05, P.lamp, 0, true);
    p.cyl(0.05, 0.05, 0.5, 6, -0.15, 0.57, -0.2, P.iron);
    for (const sx of [-1, 1]) tubeW(p, [sx * 0.12, 0.4, 0.15], [sx * 0.03, 1.6, 1.2], 0.025, P.iron);
    for (let i = 1; i < 5; i++) tubeW(p, [-0.12 + i * 0.022, 0.4 + i * 0.24, 0.15 + i * 0.21], [0.12 - i * 0.022, 0.4 + (i + 0.5) * 0.24, 0.15 + (i + 0.5) * 0.21], 0.01, P.iron, false, 3);
    tubeW(p, [0, 1.6, 1.2], [0, 0.7, 1.2], 0.006, P.iron, false, 3);
    net(0, 0.5, 1.2);
  } else {
    // grue d'acier en treillis (Moderne), rafistolée de ferraille et de néon (Futuriste)
    const c = a === 4 ? 0xc0442a : P.rust;
    p.box(0.5, 0.12, 0.5, 0, 0, 0, P.concrete);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.04, 1.8, 0.04, sx * 0.15, 0.12, sz * 0.15, c);
    for (let i = 0; i < 6; i++) p.box(0.32, 0.025, 0.32, 0, 0.3 + i * 0.28, 0, c);
    p.box(0.3, 0.25, 0.3, 0, 1.92, 0, a >= 5 ? P.tin2 : P.concrete);
    p.box(0.012, 0.1, 0.2, 0.155, 2.0, 0, P.lamp, 0, true);
    p.box(0.08, 0.08, 1.9, 0, 2.17, 0.55, c);
    p.box(0.25, 0.25, 0.3, 0, 2.05, -0.5, P.concreteD);
    tubeW(p, [0, 2.17, 1.4], [0, 0.8, 1.4], 0.006, P.iron, false, 3);
    if (a === 4) p.box(0.5, 0.24, 0.24, 0, 0.56, 1.4, pick(CONT, v)); else net(0, 0.62, 1.4);
    if (a >= 5) { p.box(0.02, 0.02, 1.9, 0.045, 2.22, 0.55, P.neon, 0, 'neon'); p.box(0.05, 0.05, 0.05, 0, 2.3, 1.45, P.neon, 0, 'neon'); }
  }
  lamp(p, a, 0.25, 0.25, 0.25);
}

// ---------- Le quai, le butin ----------

function shack(p: Parts, a: number, v: number, w: number, d: number) {
  // le socle de pierre sèche, puis la cabane, plus ou moins haute
  p.box(w, 0.7, d, 0, -0.6, 0, a >= 4 ? P.concreteD : P.stoneD);
  // (le port des Septi : un de leurs fare sur le socle, sa bannière parfois, des paniers de poisson devant)
  if (septiFlags) {
    septiFare(p, a, v, w, d, 0.1);
    if (R(v, 7) < 0.3) lairFlag(p, w * 0.38, 0.1, -d * 0.3, 0.6, 0.8);
    if (R(v, 6) < 0.5) goods(p, -w * 0.3, 0.1, d * 0.3, v, 0.7);
    if (R(v, 3) < 0.6) reaver(p, a, w * 0.25, d * 0.38, R(v, 4) * 6, 0.1, v, R(v, 5) < 0.5 ? 'one' : 'down');
    return;
  }
  const two = R(v, 1) < 0.45, W = w * 0.8, D = d * 0.7;
  if (two) {
    // le rez-de-chaussée de pierre sèche, l'étage de planches en encorbellement, son escalier par dehors
    p.box(W, 0.38, D, 0, 0.1, -0.05, a >= 4 ? P.concreteD : P.stone);
    for (let i = 0; i < 2; i++) p.box(W + 0.01, 0.012, D + 0.01, 0, 0.22 + i * 0.12, -0.05, P.stoneD);
    p.box(0.14, 0.26, 0.012, -W * 0.25, 0.1, D / 2 - 0.045, P.tar2);
    for (const sx of [-1, 1]) tubeW(p, [sx * W * 0.45, 0.25, D / 2 - 0.05], [sx * W * 0.45, 0.48, D / 2 + 0.06], 0.018, P.plankD, false, 4);
    hut(p, a, v, 0, 0.48, 0.0, W + 0.1, D + 0.1, 0.42);
    for (let i = 0; i < 5; i++) p.box(0.14, 0.03, 0.1, W / 2 + 0.09, 0.12 + i * 0.075, -D / 2 + 0.05 + i * 0.09, P.plankD);
    p.box(0.02, 0.4, 0.02, W / 2 + 0.16, 0.12, 0, P.plankD);
  } else hut(p, a, v, 0, 0.1, -0.05, W, D, 0.5);
  // la cheminée de pierre, de tôle, de ferraille
  const ch = two ? 0.9 : 0.6;
  p.box(0.12, ch + 0.28, 0.12, -W / 2 + 0.06, 0.1, -D * 0.25, a === 2 ? P.stone : a === 3 ? P.rust : P.tin2);
  if (a >= 3) p.cyl(0.035, 0.035, 0.12, 5, -W / 2 + 0.06, 0.38 + ch, -D * 0.25, P.iron);
  // la gouttière d'eau de pluie, le tonneau dessous
  p.cyl(0.07, 0.065, 0.18, 7, W / 2 - 0.02, 0.1, D / 2 - 0.12, P.plankD);
  // l'auvent, le banc, les tonneaux, le linge
  p.box(w * 0.8, 0.025, 0.28, 0, 0.42, d * 0.35 + 0.14, a === 2 ? P.sailB : a === 3 ? P.rust : P.tin2, 0, false, 0.15);
  for (const sx of [-1, 1]) p.box(0.025, 0.42, 0.025, sx * w * 0.38, 0.1, d * 0.5 - 0.04, P.plankD);
  p.box(0.3, 0.05, 0.08, 0.15, 0.18, d * 0.42, P.plankD);
  for (let i = 0; i < 2; i++) p.cyl(0.06, 0.055, 0.15, 7, -w * 0.4, 0.1, -d * 0.3 + i * 0.14, P.plankD);
  lamp(p, a, w * 0.3, 0.4, d * 0.3);
  if (R(v, 3) < 0.6) reaver(p, a, -0.15, d * 0.42, R(v, 4) * 6, 0.1, v, R(v, 5) < 0.5 ? 'one' : 'down');
  if (R(v, 6) < 0.4) loot(p, a, -w * 0.3, 0.1, d * 0.42, v, 0.7);
  if (R(v, 7) < 0.3) lairFlag(p, w * 0.35, 0.1 + (two ? 0.75 : 0.5), -0.2, 0.4, 0.8);
}

function lootLot(p: Parts, a: number, v: number) {
  p.box(0.9, 0.06, 0.9, 0, -0.03, 0, a >= 4 ? P.concreteD : P.plankD);
  loot(p, a, -0.15, 0.03, -0.1, v, 1.2);
  loot(p, a, 0.2, 0.03, 0.2, v + 5, 0.9);
  // le filet tendu sur ses perches, les cordages lovés
  for (const sx of [-1, 1]) p.cyl(0.015, 0.015, 0.55, 4, sx * 0.38, 0.03, -0.35, P.plankD);
  p.box(0.76, 0.35, 0.012, 0, 0.2, -0.35, P.rope);
  p.cyl(0.08, 0.08, 0.05, 8, 0.32, 0.03, 0.3, P.rope);
  reaver(p, a, -0.25, 0.3, R(v, 3) * 6, 0.03, v, 'front');
}

/** Le quai de pierre du port : son mur qui plonge dans la crique (+z), ses bittes, son échelle, son escalier d'eau */
function quay(p: Parts, a: number, v: number, w: number, d: number) {
  const wall = a >= 4 ? P.concreteD : P.stoneD, top = a >= 4 ? P.concrete : a === 3 ? P.stone : P.stoneL;
  p.box(w + 0.04, 2.7, d, 0, -2.7, 0, wall);
  p.box(w + 0.06, 0.06, d + 0.04, 0, -0.04, 0.01, top);
  for (let i = 0; i < 4; i++) p.box(w + 0.05, 0.012, 0.012, 0, -1.1 + i * 0.3, d / 2 + 0.003, dark(wall, 0.86 + 0.08 * (i % 2)));
  // les pierres posées de travers et les algues au ras de l'eau
  for (let i = 0; i < 3; i++) p.box(0.2, 0.12, 0.012, -w / 2 + 0.2 + R(v, i) * (w - 0.4), -0.9 + R(v, i + 3) * 0.6, d / 2 + 0.006, pick([P.stone, P.stoneL], i));
  p.box(w + 0.05, 0.1, 0.012, 0, -1.33, d / 2 + 0.004, 0x3e5a3a);
  p.cyl(0.04, 0.05, 0.1, 6, -w * 0.25, 0.02, d / 2 - 0.12, P.iron);
  if (R(v, 1) < 0.5) {
    for (const sx of [-1, 1]) p.box(0.02, 1.3, 0.02, w * 0.25 + sx * 0.07, -1.3, d / 2 + 0.02, P.iron);
    for (let i = 0; i < 6; i++) p.box(0.15, 0.015, 0.02, w * 0.25, -1.15 + i * 0.2, d / 2 + 0.02, P.iron);
  }
  if (R(v, 2) < 0.45) lamp(p, a, w * 0.35, 0.3, -0.1);
  if (R(v, 2) < 0.45) p.cyl(0.015, 0.015, 0.3, 4, w * 0.35, 0.02, -0.1, P.iron);
  if (R(v, 4) < 0.35) loot(p, a, -w * 0.1, 0.02, -0.15, v, 0.8);
  if (R(v, 5) < 0.4) reaver(p, a, w * 0.1, 0.05, R(v, 6) * 6, 0.02, v, 'front');
}

// ---------- Les falaises de la crique ----------

function walk(p: Parts, a: number, v: number, w: number) {
  // passerelle de bois accrochée à la falaise (-z : la roche), ses consoles, son escalier vers le haut
  const y = 1.15, hw = w / 2;
  p.box(w, 0.045, 0.42, 0, y, 0.05, a >= 4 ? P.iron : P.plank);
  for (let i = 0; i < 4; i++) {
    const x = -hw + 0.15 + i * (w - 0.3) / 3;
    pile(p, a, x, 0.22, -1.0, y, 0.03);
    tubeW(p, [x, y - 0.4, -0.3], [x, y, 0.2], 0.022, a >= 3 ? P.iron : P.plankD, false, 4);
    p.box(0.025, 0.22, 0.025, x, y + 0.045, 0.24, P.plankD);
  }
  p.box(w - 0.1, 0.02, 0.02, 0, y + 0.25, 0.24, a >= 3 ? P.iron : P.plankD);
  // l'escalier taillé qui grimpe vers le plateau, à un bout
  for (let i = 0; i < 7; i++) p.box(0.3, 0.06, 0.2, hw - 0.2, y + 0.18 * i, -0.15 - i * 0.12, a >= 4 ? P.concreteD : P.stone);
  // l'échelle vers l'eau, à l'autre bout
  for (const sx of [-1, 1]) p.box(0.02, 1.2, 0.02, -hw + 0.2 + sx * 0.07, 0, 0.25, P.plankD);
  for (let i = 0; i < 5; i++) p.box(0.15, 0.015, 0.02, -hw + 0.2, 0.15 + i * 0.2, 0.25, P.plankD);
  lamp(p, a, 0, y + 0.3, 0.24);
  if (a >= 5) p.box(w, 0.015, 0.015, 0, y + 0.03, 0.27, P.neon, 0, 'neon');
  if (R(v, 1) < 0.6) reaver(p, a, (R(v, 2) - 0.5) * w * 0.6, 0.05, R(v, 3) < 0.5 ? Math.PI / 2 : -Math.PI / 2, y + 0.045, v);
  if (R(v, 4) < 0.5) laundry(p, [-hw + 0.1, y + 0.5, 0.0], [hw - 0.5, y + 0.55, 0.0], v);
}

function nest(p: Parts, a: number, v: number, w: number, d: number) {
  // cabane en nid au bord du plateau, en surplomb sur la crique (+z), sur ses jambes de force
  const y = 0.12;
  p.box(w, 0.05, d, 0, y - 0.05, 0.2, a >= 4 ? P.iron : P.plank);
  for (const sx of [-1, 1]) { tubeW(p, [sx * (w / 2 - 0.06), -0.9, 0.3], [sx * (w / 2 - 0.06), y - 0.05, d / 2 + 0.2], 0.025, a >= 3 ? P.iron : P.plankD, false, 4); tubeW(p, [sx * (w / 2 - 0.06), -1.2, 0.5], [sx * (w / 2 - 0.06), y - 0.05, 0.2], 0.02, a >= 3 ? P.iron : P.plankD, false, 4); }
  hut(p, a, v, 0, y, 0.05, w * 0.8, d * 0.62, 0.5);
  for (let i = 0; i < 4; i++) p.box(0.02, 0.15, 0.02, -w / 2 + 0.05 + i * (w - 0.1) / 3, y, d / 2 + 0.18, P.plankD);
  p.box(w - 0.08, 0.015, 0.015, 0, y + 0.15, d / 2 + 0.18, P.plankD);
  lamp(p, a, w / 2 - 0.08, y + 0.2, d / 2 + 0.18);
  if (R(v, 1) < 0.5) lairFlag(p, -w / 2 + 0.1, y, d / 2 + 0.15, 0.55, 0.9);
  if (R(v, 2) < 0.5) reaver(p, a, 0.2, d / 2 + 0.05, 0, y, v, 'front');
}

// ---------- Les remparts, les bastions, la porte de la gorge ----------

/** Pan de rempart : pierre grise au pied, bordages et plaques au-dessus, créneaux ; la face (+z) vers le large */
function rampart(p: Parts, a: number, v: number, len: number) {
  const L = len, Hs = 0.55, Ht = 0.32;
  p.box(L, 0.8 + Hs, 0.5, 0, -0.8, 0, a >= 4 ? P.concreteD : P.stone);
  const top = a >= 4 ? P.concrete : P.stone;
  p.box(L, Ht, 0.42, 0, Hs, -0.02, top);
  p.box(L, 0.025, 0.3, 0, Hs + Ht, -0.08, a === 2 ? P.plankD : a === 3 ? P.rust : a === 4 ? P.concreteD : P.tin2);
  // assises et bordages
  p.box(L + 0.01, 0.012, 0.51, 0, 0.2, 0, P.stoneD);
  for (let i = 0; i < Math.max(1, Math.round(L / 0.5)); i++) if (R(v, i) < 0.6) p.box(0.25 + R(v, i + 9) * 0.2, 0.14, 0.012, -L / 2 + 0.2 + i * 0.5, Hs + 0.07, 0.2, pick([P.plankL, P.drift, P.rust2, P.tin], v + i));
  // les créneaux
  const n = Math.max(1, Math.round(L / 0.42));
  for (let i = 0; i < n; i++) p.box(L / n * 0.55, 0.14, 0.12, -L / 2 + (i + 0.5) * L / n, Hs + Ht, 0.12, top);
  if (a >= 4) { tubeW(p, [-L / 2, Hs + Ht + 0.2, 0.2], [L / 2, Hs + Ht + 0.2, 0.2], 0.006, P.iron, false, 3); for (const sx of [-1, 1]) p.box(0.02, 0.22, 0.02, sx * L * 0.45, Hs + Ht, 0.2, P.iron); }
  if (a >= 5) p.box(L, 0.015, 0.015, 0, Hs + 0.05, 0.215, P.neon, 0, 'neon');
  if (R(v, 20) < 0.35) lamp(p, a, 0, Hs + Ht + 0.02, -0.15);
}

function bastion(p: Parts, a: number, v: number) {
  const wall = a >= 4 ? P.concrete : P.stone, r = 0.62, h = 1.3;
  p.cyl(r, r + 0.05, h + 0.8, 8, 0, -0.8, 0, wall);
  for (let i = 0; i < 3; i++) p.cyl(r + 0.01, r + 0.01, 0.015, 8, 0, 0.2 + i * 0.35, 0, P.stoneD);
  p.cyl(r + 0.06, r + 0.06, 0.08, 8, 0, h, 0, a >= 4 ? P.concreteD : P.plankD);
  for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; p.box(0.16, 0.14, 0.1, Math.sin(t) * (r - 0.02), h + 0.08, Math.cos(t) * (r - 0.02), wall, t); }
  // le canon, vers le large ; la meurtrière éclairée
  canon(p, a, 0, h + 0.08, 0.25, 0);
  p.box(0.06, 0.18, 0.02, 0, h * 0.5, r + 0.02, P.lamp, 0, true);
  lairFlag(p, -0.3, h + 0.08, -0.2, 0.6, 1);
  lamp(p, a, 0.35, h + 0.24, -0.25);
  reaver(p, a, 0.25, -0.15, R(v, 1) * 6, h + 0.08, v);
}

/** La pièce d'artillerie d'un âge : couleuvrine sur affût, canon de fonte, tourelle, canon à rail */
export function canon(p: Parts, a: number, x: number, y: number, z: number, ry: number) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u: number, w: number) => [x + u * c + w * s, z - u * s + w * c];
  if (a === 2) {
    const [ax, az] = at(0, 0); p.box(0.2, 0.08, 0.28, ax, y, az, P.plankD, ry);
    const [bx, bz] = at(0, 0.12); p.add(new THREE.CylinderGeometry(0.035, 0.045, 0.45, 6).rotateX(Math.PI / 2 - 0.1), bx, y + 0.13, bz, 0x3a3a3a, ry);
  } else if (a === 3) {
    const [ax, az] = at(0, 0); p.box(0.24, 0.1, 0.3, ax, y, az, P.iron, ry);
    for (const sx of [-1, 1]) { const [wx, wz] = at(sx * 0.14, -0.02); p.add(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8).rotateZ(Math.PI / 2), wx, y + 0.06, wz, P.plankD, ry); }
    const [bx, bz] = at(0, 0.15); p.add(new THREE.CylinderGeometry(0.045, 0.06, 0.5, 7).rotateX(Math.PI / 2 - 0.08), bx, y + 0.16, bz, P.iron, ry);
  } else {
    const [ax, az] = at(0, 0); p.cyl(0.2, 0.22, 0.16, 8, ax, y, az, a >= 5 ? P.tin2 : P.concreteD);
    p.box(0.26, 0.14, 0.26, ax, y + 0.16, az, a >= 5 ? P.rust : 0x5a6a5a, ry);
    const [bx, bz] = at(0, 0.32); p.add(new THREE.CylinderGeometry(0.028, 0.032, 0.5, 6).rotateX(Math.PI / 2), bx, y + 0.24, bz, P.iron, ry);
    if (a >= 5) { const [nx, nz] = at(0, 0.3); p.box(0.015, 0.015, 0.4, nx + 0.04 * c, y + 0.29, nz - 0.04 * s, P.neon, ry, 'neon'); }
  }
}

function gate(p: Parts, a: number, v: number, w: number) {
  const wall = a >= 4 ? P.concrete : P.stone, top = a === 2 ? P.plankD : a === 3 ? P.rust : a === 4 ? P.concreteD : P.tin2, hw = w / 2;
  // les deux tours, carrées, posées dans la gorge
  for (const sx of [-1, 1]) {
    p.box(1.1, 2.4, 1.2, sx * (hw - 0.55), -0.6, 0, wall);
    for (let i = 0; i < 4; i++) p.box(1.12, 0.012, 1.22, sx * (hw - 0.55), 0.1 + i * 0.4, 0, P.stoneD);
    p.box(1.2, 0.08, 1.3, sx * (hw - 0.55), 1.8, 0, top);
    for (let i = 0; i < 3; i++) for (const sz of [-1, 1]) p.box(0.22, 0.16, 0.12, sx * (hw - 0.55) + (i - 1) * 0.36, 1.88, sz * 0.55, wall);
    p.box(0.08, 0.2, 0.02, sx * (hw - 0.55), 1.1, 0.61, P.lamp, 0, true);
    canon(p, a, sx * (hw - 0.55), 1.88, 0.1, 0);
    lairFlag(p, sx * (hw - 0.35), 1.88, -0.4, 0.7, 1.3);
    lamp(p, a, sx * (hw - 1.15), 1.2, 0.62);
  }
  // l'arche et le chemin de ronde, la herse ou le portail
  p.box(w - 2.2, 0.5, 1.0, 0, 1.3, 0, wall);
  p.box(w - 2.2, 0.06, 1.1, 0, 1.8, 0, top);
  for (let i = 0; i < 4; i++) p.box(0.2, 0.14, 0.1, -0.55 + i * 0.37, 1.86, 0.5, wall);
  if (a <= 3) {
    for (const sx of [-1, 1]) p.box((w - 2.2) / 2 - 0.02, 1.25, 0.08, sx * ((w - 2.2) / 4 + 0.01), 0.02, 0.3, a === 2 ? P.plankD : P.iron, sx * 0.5);
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) p.box((w - 2.2) / 2 - 0.05, 0.05, 0.1, sx * ((w - 2.2) / 4 + 0.01), 0.25 + i * 0.4, 0.31, P.iron, sx * 0.5);
  } else {
    p.box(w - 2.25, 1.25, 0.08, 0, 0.02, -0.3, a >= 5 ? P.rust : P.iron);
    for (let i = 0; i < 6; i++) p.box(0.02, 1.2, 0.1, -0.6 + i * 0.24, 0.04, -0.26, P.iron);
    if (a >= 5) p.box(w - 2.25, 0.03, 0.03, 0, 1.25, 0.52, P.neon, 0, 'neon');
  }
  // la garde, les tonneaux, les herses de pieux devant
  for (let i = 0; i < 2; i++) reaver(p, a, (i - 0.5) * 0.8, 0.8, 0, 0.02, v + i, i ? 'one' : 'down');
  for (let i = 0; i < 5; i++) tubeW(p, [-1 + i * 0.5, 0.02, 1.0], [-1 + i * 0.5, 0.4, 1.3], 0.025, a >= 4 ? P.iron : P.plankD, false, 4);
}

// ---------- Les éperons : tours à canons et phare ----------

function gunTower(p: Parts, a: number, v: number) {
  const wall = a >= 4 ? P.concrete : P.stone, r = 0.78, h = 1.5;
  p.cyl(r - 0.06, r + 0.1, h + 1, 9, 0, -1, 0, wall);
  p.cyl(r + 0.2, r + 0.32, 0.6, 9, 0, -0.5, 0, a >= 4 ? P.concreteD : P.stoneD);
  p.box(0.22, 0.36, 0.06, 0, 0.1, -r - 0.02, P.tar2);
  p.box(0.3, 0.05, 0.1, 0, 0.46, -r - 0.02, P.stoneD);
  for (let i = 0; i < 6; i++) p.box(0.34, 0.06, 0.2, 0.35 - i * 0.02, 0.0 + i * 0.25, -r - 0.12 - i * 0.02, P.stoneD, 0.6);
  for (let i = 0; i < 4; i++) p.cyl(r + 0.01 - i * 0.02, r + 0.01 - i * 0.02, 0.015, 9, 0, -0.1 + i * 0.4, 0, P.stoneD);
  p.cyl(r + 0.04, r + 0.04, 0.08, 9, 0, h, 0, a >= 4 ? P.concreteD : P.plankD);
  for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2; if (Math.cos(t) > 0.6) continue; p.box(0.18, 0.16, 0.12, Math.sin(t) * (r - 0.02), h + 0.08, Math.cos(t) * (r - 0.02), wall, t); }
  for (const sx of [-0.3, 0.3]) canon(p, a, sx, h + 0.08, 0.3, sx * 0.4);
  for (let i = 0; i < 3; i++) { const t = -0.8 + i * 0.8; p.box(0.07, 0.18, 0.02, Math.sin(t) * (r - 0.02), h * 0.45, Math.cos(t) * (r - 0.02), P.lamp, t, true); }
  // les boulets, la poudre, la garde, le pavillon
  for (let i = 0; i < 4; i++) p.sphere(0.05, -0.3 + (i % 2) * 0.1, h + 0.13 + Math.floor(i / 2) * 0.08, -0.35, P.iron);
  p.cyl(0.07, 0.06, 0.16, 7, 0.35, h + 0.08, -0.3, P.plankD);
  lairFlag(p, 0, h + 0.08, -0.5, 0.85, 1.3);
  lamp(p, a, -0.5, h + 0.25, 0.2);
  for (let i = 0; i < 2; i++) reaver(p, a, (i - 0.5) * 0.5, 0.05, R(v, i) * 6, h + 0.08, v + i, i ? 'front' : 'down');
  if (a >= 4) { tubeW(p, [0.3, h + 0.08, -0.3], [0.3, h + 1.1, -0.3], 0.012, P.iron); p.box(0.3, 0.012, 0.012, 0.3, h + 1, -0.3, P.iron); p.box(0.14, 0.12, 0.12, -0.4, h + 0.25, -0.1, P.lamp, 0.6, true); }
}

function lighthouse(p: Parts, a: number, v: number) {
  const H = 3.2, wall = a === 2 ? P.stoneL : a === 3 ? 0xe6e0d4 : a === 4 ? P.concrete : P.tin2;
  // le pied : un empattement de pierre, des rochers, l'escalier taillé
  p.cyl(0.85, 1.0, 0.9, 9, 0, -0.75, 0, a >= 4 ? P.concreteD : P.stoneD);
  for (let i = 0; i < 5; i++) p.box(0.3 + R(v, i) * 0.2, 0.2, 0.25, Math.cos(i * 1.3) * 0.95, -0.05, Math.sin(i * 1.3) * 0.95, pick([P.stone, P.stoneD], i), i);
  for (let i = 0; i < 4; i++) p.box(0.32, 0.06, 0.18, 0, -0.1 + i * 0.06, 1.05 - i * 0.16, P.stone);
  // la tour : pierre (Médiéval), blanche et rouge (Industriel), béton (Moderne), un mât de ferraille cerclé (Futuriste)
  if (a <= 4) {
    p.cyl(0.42, 0.65, H + 1, 9, 0, -1, 0, wall);
    if (a === 3) for (let i = 0; i < 3; i++) p.cyl(0.62 - i * 0.07 - 0.04, 0.64 - i * 0.07 - 0.04, 0.3, 9, 0, 0.2 + i * 1.0, 0, 0xb0442a);
    if (a === 2) for (let i = 0; i < 5; i++) p.cyl(0.64 - i * 0.045, 0.64 - i * 0.045, 0.015, 9, 0, i * 0.6, 0, P.stoneD);
    for (let i = 0; i < 3; i++) { p.box(0.06, 0.14, 0.02, 0, 0.6 + i * 0.9, 0.6 - i * 0.07, P.lamp, 0, true); p.box(0.1, 0.02, 0.04, 0, 0.58 + i * 0.9, 0.61 - i * 0.07, P.stoneD); }
    p.box(0.2, 0.32, 0.04, 0, 0.12, 0.64, P.tar2);
    p.box(0.26, 0.04, 0.06, 0, 0.44, 0.64, P.stoneD);
    // la corniche sous la galerie, ses consoles
    p.cyl(0.5, 0.44, 0.12, 9, 0, H - 0.12, 0, dark(wall, 0.85));
    for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2; p.box(0.06, 0.16, 0.08, Math.cos(t) * 0.48, H - 0.2, Math.sin(t) * 0.48, dark(wall, 0.8), -t); }
  } else {
    for (let i = 0; i < 3; i++) { const t = i / 3 * Math.PI * 2; tubeW(p, [Math.cos(t) * 0.6, -0.6, Math.sin(t) * 0.6], [Math.cos(t) * 0.2, H, Math.sin(t) * 0.2], 0.05, i ? P.rust : P.tin2); }
    for (let i = 0; i < 4; i++) p.cyl(0.55 - i * 0.1, 0.55 - i * 0.1, 0.06, 8, 0, 0.3 + i * 0.75, 0, P.rust2);
    for (let i = 0; i < 4; i++) p.cyl(0.56 - i * 0.1, 0.56 - i * 0.1, 0.02, 8, 0, 0.34 + i * 0.75, 0, P.neon, 'neon');
  }
  // la galerie, la lanterne, le toit
  p.cyl(0.6, 0.6, 0.06, 10, 0, H, 0, a >= 4 ? P.iron : P.plankD);
  for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; p.box(0.02, 0.18, 0.02, Math.cos(t) * 0.56, H + 0.06, Math.sin(t) * 0.56, P.iron); }
  if (a === 2) {
    // le feu de bois dans sa cage de fer
    p.cyl(0.32, 0.26, 0.15, 7, 0, H + 0.06, 0, P.iron);
    p.cone(0.26, 0.45, 6, 0, H + 0.2, 0, P.flame, true);
    p.cone(0.14, 0.3, 5, 0.08, H + 0.25, 0.05, 0xffe08a, true);
    for (let i = 0; i < 4; i++) { const t = i / 4 * Math.PI * 2 + 0.4; tubeW(p, [Math.cos(t) * 0.3, H + 0.06, Math.sin(t) * 0.3], [Math.cos(t) * 0.36, H + 0.7, Math.sin(t) * 0.36], 0.015, P.iron, false, 3); }
  } else {
    p.cyl(0.3, 0.3, 0.45, 8, 0, H + 0.06, 0, a >= 5 ? P.neon : P.lamp, a >= 5 ? 'neon' : true);
    for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; p.box(0.02, 0.45, 0.02, Math.cos(t) * 0.31, H + 0.06, Math.sin(t) * 0.31, P.iron); }
    p.cone(0.36, 0.3, 8, 0, H + 0.51, 0, a === 3 ? 0xb0442a : P.iron);
    p.sphere(0.05, 0, H + 0.84, 0, P.iron);
    if (a >= 4) { tubeW(p, [0, H + 0.84, 0], [0, H + 1.4, 0], 0.012, P.iron); p.box(0.25, 0.012, 0.012, 0, H + 1.3, 0, P.iron); }
  }
  lairFlag(p, 0, H + (a === 2 ? 0.75 : 0.9), 0, 0.55, 1.3);
  // la maison du gardien, accolée ; le bûcher de réserve, la vigie
  p.box(0.75, 0.45, 0.55, 0.65, 0, -0.35, a >= 4 ? P.concrete : P.stone);
  p.gable(0.85, 0.24, 0.65, 0.65, 0.45, -0.35, a === 2 ? P.tar2 : a === 3 ? P.rust : P.tin2);
  p.box(0.012, 0.12, 0.12, 1.026, 0.2, -0.35, P.lamp, 0, true);
  if (a === 2) for (let i = 0; i < 6; i++) p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5).rotateZ(Math.PI / 2), -0.65, 0.03 + Math.floor(i / 3) * 0.06, -0.3 + (i % 3) * 0.07, P.plankD);
  reaver(p, a, 0.3, 0.5, 0, H + 0.06, v, 'out');
}

// ---------- Le vieux fort écroulé ----------

function ruinFort(p: Parts, a: number, v: number, w: number) {
  const hw = w / 2, r = (i: number) => R(v, i);
  p.box(w + 0.2, 0.8, w + 0.2, 0, -0.75, 0, P.stoneD);
  // les murs, rompus en dents de scie, le lierre
  for (let side = 0; side < 4; side++) {
    const ry = side * Math.PI / 2, c = Math.cos(ry), s = Math.sin(ry);
    for (let i = 0; i < 6; i++) {
      const u = -hw + 0.35 + i * (w - 0.7) / 5, hgt = 0.15 + r(side * 10 + i) * (i % 3 === 1 ? 0.2 : 0.9);
      const x = u * c + hw * s, z = -u * s + hw * c;
      p.box((w - 0.7) / 5 + 0.04, hgt, 0.3, x, 0, z, pick([P.stone, P.stoneL, P.stoneD], side + i), ry);
      if (r(side * 10 + i + 5) < 0.55) p.box((w - 0.7) / 5 * 0.7, hgt * 0.7, 0.04, x + s * 0.16, hgt * 0.25, z + c * 0.16, pick([P.ivy, P.ivy2], i), ry);
    }
  }
  // la tour d'angle, à moitié tombée, et ses blocs au sol
  p.cyl(0.62, 0.7, 1.6, 8, -hw + 0.5, 0, -hw + 0.5, P.stone);
  p.box(0.6, 0.6, 0.04, -hw + 0.5 + 0.45, 0.6, -hw + 0.5 + 0.45, P.ivy, Math.PI / 4);
  for (let i = 0; i < 9; i++) p.box(0.14 + r(i + 40) * 0.12, 0.1 + r(i + 50) * 0.08, 0.14 + r(i + 60) * 0.1, (r(i + 70) - 0.5) * w * 0.7, 0, (r(i + 80) - 0.5) * w * 0.7, pick([P.stone, P.stoneD, P.stoneL], i), r(i) * 3);
  // une citerne, un vieux canon renversé, des arbustes
  p.cyl(0.35, 0.38, 0.3, 8, 0.6, 0, 0.5, P.stoneD);
  p.add(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 6).rotateZ(Math.PI / 2 - 0.3), -0.4, 0.08, 0.7, P.rust);
  for (let i = 0; i < 4; i++) p.sphere(0.16 + r(i + 90) * 0.08, (r(i + 91) - 0.5) * w * 0.6, 0.1, (r(i + 92) - 0.5) * w * 0.6, pick([P.ivy, P.ivy2], i));
  // la vigie des Écumeurs sur la tour, et plus tard une antenne de ferraille
  lairFlag(p, -hw + 0.5, 1.6, -hw + 0.5, 0.6, 1.2);
  reaver(p, a, -hw + 0.4, -hw + 0.7, 0, 1.6, v, 'one');
  if (a >= 4) { tubeW(p, [0.5, 0, -0.6], [0.5, 1.6, -0.6], 0.015, P.iron); p.box(0.3, 0.3, 0.02, 0.5, 1.45, -0.6, a >= 5 ? P.tin : P.iron, 0.5); }
  if (a >= 5) p.box(0.05, 0.05, 0.05, 0.5, 1.62, -0.6, P.neon, 0, 'neon');
}

function dark(c: number, k: number) { return new THREE.Color(c).multiplyScalar(k).getHex(); }

/** Dessine un lot du repaire ; `a` : l'âge (2 à 5), `v` : la variante, `w` × `d` : l'emprise */
export function lairModel(p: Parts, kind: LairKind, a: number, v: number, w: number, d: number) {
  switch (kind) {
    case 'hulk': hulk(p, a, v); break;
    case 'quay': quay(p, a, v, w, d); break;
    case 'stilt': stilt(p, a, v, w, d); break;
    case 'pier': pier(p, a, v, w, d); break;
    case 'ship': lairShip(p, a, v, w, d, false, 1 / SHIP_LAIR_K); break;
    case 'flagship': lairShip(p, a, v, w, d, true, 1 / FLAG_K); break;
    case 'crane': crane(p, a, v); break;
    case 'shack': shack(p, a, v, w, d); break;
    case 'loot': lootLot(p, a, v); break;
    case 'walk': walk(p, a, v, w); break;
    case 'nest': nest(p, a, v, w, d); break;
    case 'rampart': rampart(p, a, v, w); break;
    case 'bastion': bastion(p, a, v); break;
    case 'gate': gate(p, a, v, w); break;
    case 'gunTower': gunTower(p, a, v); break;
    case 'lighthouse': lighthouse(p, a, v); break;
    case 'ruin': ruinFort(p, a, v, w); break;
    default: lairCampModel(p, kind, a, v, w, d);
  }
}

/** Les sommets des cheminées qui fument (coordonnées du lot) : la chaudière de la Grande Épave à l'Industriel */
export function lairSmoke(kind: LairKind, a: number): V3[] {
  if (kind === 'hulk' && a === 3) return [[-0.45, 3.4, 0.9]];
  if ((kind === 'ship' || kind === 'flagship') && a === 3) return [[0, 1.9, STEAM_FUNNEL_Z]];
  return [];
}

export type { Glow };
