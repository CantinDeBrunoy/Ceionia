import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, IRON, ROPE, dk, slab, tiledRoof, horse, dog, blob, neonWord, ladder, barrel } from './maquette';
import { arcade, cobbles, hound, lampPost, specks, tree } from './police';
import { folk, type FolkO } from './barber';
import { limb, helm, sign } from './fire';
import { tuft } from './health';
import { facet } from './garrison';
import { logs } from './housekit';
import { at, bot, tilt } from './temple';
import { discWater, fallWater, splashWater } from './buildingWater';
import { TEAM_A, TEAM_B, TEAM_BANNER, TEAM_EMBLEM, TEAM_FLAG } from './teamPaint';

/**
 * Le Sénat (2 × 2) façon maquette (chantier des bâtiments détaillés), de -1 à 1, façade vers +z : l'Antiquité (lot 6b, 24 déc.
 * 2026) ici, les palais du Moyen Âge au futur (lot 14b, 25 déc. 2026) plus bas.
 * L'Antiquité : la séance se tient dehors, comme au Comitium : au fond la curie de brique (sa façade enduite, ses portes de bronze et sa
 * Victoire dorée viennent de l'ancien modèle), devant elle les gradins en fer à cheval, l'allée qui mène à la porte et, au
 * milieu, la tribune aux éperons de navires. On y débat du nouveau consul, qui est un cheval : il siège sur son estrade
 * pourpre, couronné d'or, et l'orateur s'étrangle d'indignation. Autour, celui qui dort, celui qui applaudit, le
 * retardataire dont un chien tient la toge, les conjurés et leur couteau, les licteurs, la louve et ses jumeaux
 */
const TOGA = 0xf6f1e4, MARBLE = 0xf2ead8, SHADE = 0xe0d4bc, PURPLE = 0x8a2a5a, BRONZE = 0x9a7a44, TUFF = 0xcdb68c, LIT = 0xffc870, LAUREL = 0x6f9a4a;

/**
 * Portion d'anneau, de l'angle `a0` à `a1` (0 vers +z, comptés vers +x), entre les rayons `r0` et `r1`, de la hauteur `y0` à
 * `y1` : un gradin, un trottoir, une margelle. `faces` : t dessus, o flanc du dehors, i flanc du dedans, c les deux bouts
 */
export function sector(r0: number, r1: number, y0: number, y1: number, a0: number, a1: number, seg: number, faces = 'toi'): THREE.BufferGeometry {
  const pos: number[] = [], P = (r: number, y: number, a: number) => [Math.sin(a) * r, y, Math.cos(a) * r], q = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let k = 0; k < seg; k++) {
    const a = a0 + ((a1 - a0) * k) / seg, b = a0 + ((a1 - a0) * (k + 1)) / seg;
    if (faces.includes('t')) q(P(r0, y1, a), P(r1, y1, a), P(r1, y1, b), P(r0, y1, b));
    if (faces.includes('o')) q(P(r1, y0, a), P(r1, y0, b), P(r1, y1, b), P(r1, y1, a));
    if (faces.includes('i')) q(P(r0, y0, b), P(r0, y0, a), P(r0, y1, a), P(r0, y1, b));
  }
  if (faces.includes('c')) { q(P(r0, y0, a0), P(r1, y0, a0), P(r1, y1, a0), P(r0, y1, a0)); q(P(r1, y0, a1), P(r0, y0, a1), P(r0, y1, a1), P(r1, y1, a1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** Colonne lisse : base, fût, chapiteau */
export function column(f: Lean, x: number, y: number, z: number, h: number, r: number, c: number, seg = 6) {
  f.box(r * 2.9, r * 0.7, r * 2.9, x, y, z, dk(c, 0.93)); f.wall(r * 0.86, r, h - r * 1.6, seg, x, y + r * 0.7, z, c);
  f.wall(r * 1.35, r * 0.86, r * 0.5, seg, x, y + h - r * 0.95, z, c); f.box(r * 3, r * 0.5, r * 3, x, y + h - r * 0.45, z, dk(c, 0.95));
}
/** Cyprès : un fuseau à deux étages */
function cypress(f: Lean, x: number, z: number, h: number, c = 0x5f8a52) {
  f.wall(0.008, 0.01, 0.05, 5, x, 0, z, C.darkwood); f.cyl(0.045, 0.03, h * 0.35, 6, x, 0.035, z, c); f.wall(0, 0.045, h * 0.65, 6, x, 0.035 + h * 0.35, z, dk(c, 1.08));
}
/** Pin parasol : un tronc penché, ses branches, deux nuages plats */
export function stonePine(f: Lean, x: number, z: number, h: number, lean: number, c = 0x5f8f4e) {
  const t: V3 = [x + lean, h, z]; limb(f, [x, 0, z], t, 0.022, 0.014, 0x8a5a40, 5);
  for (const s of [-1, 1]) limb(f, [x + lean * 0.8, h * 0.8, z], [x + lean + s * 0.09, h * 1.03, z + s * 0.03], 0.008, 0.006, 0x8a5a40, 4);
  f.ball(0.17, t[0], h * 1.1, z, c, false, 1, 0.38, 0.92, 1); f.ball(0.12, t[0] + 0.07, h * 1.19, z - 0.03, dk(c, 1.1), false, 1, 0.45, 1);
}
/** Sénateur en toge : tunique longue, pli jeté sur l'épaule, bande de pourpre */
function senator(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { band?: number } = {}): Lean {
  const g = folk(K, f, x, z, ry, TOGA, { skirt: TOGA, skin: undefined, ...o }), t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07);
  g.shell('b', 0.024, 0.078, 0.042, -0.019, t - 0.004, 0, dk(TOGA, 0.94)); g.plate(0.011, 0.088, 0.005, -0.001, t - 0.008, 0.0215, o.band ?? PURPLE, false, 0.42);
  return g;
}
/** Faisceau du licteur : les verges liées et la hache */
function fasces(g: Lean, x: number, y: number, z: number) {
  g.wall(0.012, 0.012, 0.16, 6, x, y, z, 0xb08a58); for (const h of [0.03, 0.1]) g.wall(0.0135, 0.0135, 0.01, 6, x, y + h, z, 0xb8443a);
  g.box(0.04, 0.034, 0.006, x + 0.018, y + 0.13, z, 0xc8ccd2);
}

function curia(p: Parts, K: ModelKit, v: number, BRICK: number, ROOF: number, WASH: number) {
  const f = new Lean(p), bz = -0.58, W = 1.02, D = 0.54, zf = bz + D / 2, y0 = 0.07, h = 0.56, top = y0 + h;
  // le podium et ses marches, la grande salle de brique, sa façade enduite
  f.box(W + 0.14, y0, D + 0.26, 0, 0, bz + 0.07, SHADE); for (let k = 0; k < 4; k++) f.shell('bd', 0.56 + k * 0.03, y0 - 0.0175 * k, 0.034, 0, 0, -0.107 + k * 0.034, k % 2 ? MARBLE : SHADE);
  for (const s of [-1, 1]) f.box(0.07, y0 + 0.02, 0.13, s * 0.35, 0, -0.075, MARBLE);
  f.shell('bt', W, h, D, 0, y0, bz, BRICK); f.shell('bd', W + 0.02, h, 0.02, 0, y0, zf, WASH);
  for (const s of [-1, 1]) { const g = f.sub(s * (W / 2), bz, s * PI / 2); specks(g, -D / 2, D / 2, y0 + 0.03, top - 0.03, 0.002, 7, BRICK, 11 + s, 0.05, 0.02); }
  specks(f.sub(0, bz - D / 2, PI), -W / 2, W / 2, y0 + 0.03, top - 0.03, 0.002, 9, BRICK, 17, 0.05, 0.02);
  // le toit de tuiles, faîtage vers la place, ses couvre-joints, la corniche rampante du fronton
  const rh = 0.23, a = Math.atan2(rh, (W + 0.1) / 2), sl = Math.hypot((W + 0.1) / 2, rh);
  f.box(W + 0.06, 0.03, D + 0.06, 0, top, bz, MARBLE); tiledRoof(p, 0, 0.012 + top + 0.03, bz, D + 0.04, W + 0.1, rh, ROOF, WASH, PI / 2, 6);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) f.add(slab(0.014, 0.01, sl, true).translate(0, 0.02, 0).rotateY(s < 0 ? PI : 0).translate(0, 0, (s * sl) / 2).rotateX(s * a).rotateY(PI / 2), 0, top + 0.03 + rh, bz - D / 2 + 0.05 + k * 0.111, dk(ROOF, 0.8 + (k % 2) * 0.07));
  const zp = zf + 0.03;
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(sl, 0.028, 0.04), (s * (W + 0.1)) / 4, top + 0.03 + rh / 2 + 0.006, zp + 0.006, MARBLE, false, -s * a);
  // dans le fronton : le bouclier de la Victoire entre deux captifs couchés, tout en bas-relief
  f.add(new THREE.CylinderGeometry(0.052, 0.052, 0.014, 12).rotateX(PI / 2), 0, top + 0.115, zf + 0.026, C.gold); f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateX(PI / 2), 0, top + 0.115, zf + 0.027, dk(C.gold, 0.8));
  for (const s of [-1, 1]) { f.plate(0.1, 0.028, 0.012, s * 0.13, top + 0.04, zf + 0.026, SHADE, false, s * 0.1); f.plate(0.03, 0.05, 0.014, s * 0.09, top + 0.05, zf + 0.026, SHADE, false, -s * 0.3); f.ball(0.014, s * 0.083, top + 0.108, zf + 0.026, SHADE); f.plate(0.1, 0.018, 0.01, s * 0.24, top + 0.036, zf + 0.026, SHADE, false, -s * 0.12); }
  // la Victoire dorée au sommet, sur son globe, les ailes ouvertes, la couronne à bout de bras
  { const y = top + 0.03 + rh + 0.02, z = zf - 0.01; f.ball(0.024, 0, y + 0.012, z, C.gold); f.wall(0.014, 0.026, 0.075, 6, 0, y + 0.03, z, C.gold); f.box(0.034, 0.04, 0.022, 0, y + 0.1, z, C.gold); f.ball(0.015, 0, y + 0.158, z, C.gold);
    for (const s of [-1, 1]) { f.add(new THREE.BoxGeometry(0.03, 0.085, 0.006), s * 0.042, y + 0.14, z - 0.014, dk(C.gold, 0.92), false, -s * 0.5); f.add(new THREE.BoxGeometry(0.02, 0.06, 0.006), s * 0.056, y + 0.1, z - 0.014, dk(C.gold, 0.84), false, -s * 0.9); }
    f.tube([0.016, y + 0.132, z], [0.05, y + 0.17, z + 0.03], 0.005, C.gold, false, 4); f.add(new THREE.TorusGeometry(0.017, 0.004, 3, 8), 0.056, y + 0.188, z + 0.032, LAUREL); }
  // les acrotères d'angle : deux aigles
  for (const s of [-1, 1]) { const x = s * (W / 2 + 0.03), y = top + 0.03; f.box(0.04, 0.03, 0.04, x, y, zf + 0.01, MARBLE); f.box(0.018, 0.034, 0.018, x, y + 0.03, zf + 0.01, C.gold); for (const t of [-1, 1]) f.box(0.034, 0.012, 0.008, x + t * 0.022, y + 0.05, zf + 0.01, C.gold, false, t * 0.6); }
  // les trois hautes baies cintrées, allumées le soir ; les pilastres et la corniche
  for (const x of [-0.27, 0, 0.27]) {
    f.plate(0.11, 0.1, 0.006, x, 0.43, zf + 0.012, LIT, true); f.add(new THREE.CircleGeometry(0.055, 7, 0, PI), x, 0.53, zf + 0.0152, LIT, true);
    f.plate(0.006, 0.15, 0.008, x, 0.43, zf + 0.014, dk(BRONZE, 0.7)); f.plate(0.11, 0.006, 0.008, x, 0.5, zf + 0.014, dk(BRONZE, 0.7)); f.plate(0.15, 0.014, 0.03, x, 0.414, zf + 0.016, MARBLE);
    f.add(sector(0.056, 0.074, 0, 0.012, PI / 2, PI * 1.5, 6, 'to').rotateX(PI / 2), x, 0.53, zf + 0.012, MARBLE);
  }
  for (const x of [-0.49, -0.135, 0.135, 0.49]) { f.plate(0.036, 0.2, 0.014, x, 0.42, zf + 0.014, MARBLE); f.plate(0.05, 0.016, 0.02, x, 0.61, zf + 0.014, MARBLE); }
  // le porche : six colonnes de marbre, l'architrave aux lettres d'or, son petit toit de tuiles
  const zc = -0.17;
  for (const x of [-0.47, -0.29, -0.125, 0.125, 0.29, 0.47]) column(f, x, y0, zc, 0.24, 0.021, MARBLE);
  f.box(1.04, 0.062, 0.07, 0, y0 + 0.24, zc, MARBLE); neonWord(sign(f), 'SPQR', 0, y0 + 0.247, zc + 0.037, 0.6, 0xc8963a, 0xc8963a, false);
  for (let k = 0; k < 3; k++) f.add(new THREE.BoxGeometry(1.1, 0.014, 0.075), 0, y0 + 0.31 + (2 - k) * 0.022, zf + 0.03 + k * 0.062, dk(ROOF, 0.88 + (k % 2) * 0.12), false, 0, 0.34);
  for (let k = 0; k < 11; k++) f.add(slab(0.012, 0.01, 0.2, true), -0.5 + k * 0.1, y0 + 0.342, zf + 0.092, dk(ROOF, 0.8), false, 0, 0.34);
  // les grandes portes de bronze entrouvertes sur la salle éclairée
  f.plate(0.2, 0.225, 0.008, 0, y0, zf + 0.012, MARBLE); f.plate(0.15, 0.2, 0.01, 0, y0, zf + 0.014, LIT, true);
  for (const s of [-1, 1]) { const g = f.sub(s * 0.075, zf + 0.02, s * 0.95); g.box(0.075, 0.2, 0.008, -s * 0.0375, y0, 0, BRONZE); for (const y of [0.02, 0.085, 0.15]) g.plate(0.05, 0.036, 0.006, -s * 0.0375, y0 + y, 0.006, dk(BRONZE, 1.25)); }
  // les côtés : corniche, baies cintrées, contreforts ; le dos : l'abside sous son demi-cône de tuiles, la porte de service
  for (const s of [-1, 1]) {
    const g = f.sub(s * (W / 2), bz, s * PI / 2);
    for (const x of [-0.15, 0.15]) { g.plate(0.07, 0.12, 0.006, x, 0.34, 0.002, LIT, true); g.add(new THREE.CircleGeometry(0.035, 6, 0, PI), x, 0.46, 0.0052, LIT, true); g.plate(0.1, 0.012, 0.022, x, 0.326, 0.006, MARBLE); g.plate(0.005, 0.15, 0.006, x, 0.34, 0.005, dk(BRONZE, 0.7)); }
    for (const x of [-0.25, 0, 0.25]) g.box(0.04, 0.4, 0.03, x, y0, 0.012, dk(BRICK, 0.94)); g.plate(D, 0.02, 0.024, 0, 0.3, 0.006, MARBLE);
  }
  const zb = bz - D / 2;
  f.add(sector(0, 0.15, 0, 0.36, PI / 2, PI * 1.5, 7, 'o'), 0, 0, zb, BRICK); f.add(sector(0, 0.165, 0, 0.022, PI / 2, PI * 1.5, 7, 'o'), 0, 0.35, zb, MARBLE);
  f.add(new THREE.ConeGeometry(0.175, 0.1, 7, 1, true, PI / 2, PI), 0, 0.42, zb, ROOF);
  for (const t of [-0.6, 0.6]) { const g = f.sub(Math.sin(PI + t) * 0.146, zb + Math.cos(PI + t) * 0.146, PI + t); g.plate(0.045, 0.1, 0.006, 0, 0.2, 0.002, LIT, true); g.plate(0.065, 0.012, 0.016, 0, 0.188, 0.004, MARBLE); }
  { const g = f.sub(-0.33, zb, PI); g.plate(0.1, 0.17, 0.008, 0, y0, 0.002, dk(C.wood, 0.7)); g.plate(0.13, 0.018, 0.02, 0, y0 + 0.17, 0.006, MARBLE); g.box(0.14, 0.035, 0.05, 0, 0, 0.09, SHADE); }
}

/** Les gradins : l'angle du milieu de chaque aile, son ouverture, ses rangs */
const CZ = 0.42, R0 = 0.31, STEP = 0.095, RISE = 0.055, A0 = 0.62, A1 = 2.44;

function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BRICK = [0xc98a6a, 0xc07a5c, 0xd09a72][v], ROOF = [C.terracotta, 0xd8795c, 0xc98a5a][v], WASH = [0xf2e4c8, 0xf0d8b8, 0xeedcd0][v], CLOTH = [PURPLE, 0x9a2f2a, 0x3a4a8a][v];
  f.box(1.56, 0.003, 1.1, 0, -0.009, 0.4, 0xd8c8a8); cobbles(f, -0.77, 0.77, -0.13, 0.94, 8, 5, 0xdccfb2, 41, 0.08);
  curia(p, K, v, BRICK, ROOF, WASH);
  // le Comitium : le rond de marbre au milieu, les gradins à droite et à gauche, l'allée qui mène à la porte
  const c = f.sub(0, CZ);
  for (let k = 0; k < 16; k++) c.add(sector(0.13, 0.27, 0, 0, (k * PI) / 8, ((k + 1) * PI) / 8, 1, 't'), 0, 0.001, 0, k % 2 ? 0xc07a62 : MARBLE);
  c.add(sector(0.27, R0, 0, 0, 0, PI * 2, 18, 't'), 0, 0, 0, 0x9ab08a);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const [a, b] = s > 0 ? [A0, A1] : [-A1, -A0], r = R0 + i * STEP;
    c.add(sector(r, r + STEP + (i < 2 ? 0 : 0.03), i < 2 ? (i ? i * RISE : 0) : 0, (i + 1) * RISE, a, b, 8, i < 2 ? 'tic' : 'toic'), 0, 0, 0, dk(TUFF, 1 + i * 0.06));
  }
  // la tribune et ses éperons de navires pris à l'ennemi ; l'orateur qui s'étrangle, le doigt tendu vers le consul
  c.cyl(0.092, 0.1, 0.085, 12, 0, 0, 0, MARBLE); c.cyl(0.106, 0.106, 0.012, 12, 0, 0.082, 0, SHADE); c.wall(0.101, 0.103, 0.012, 12, 0, 0.02, 0, C.gold);
  for (const a of [-1.15, 0, 1.15]) { const g = c.sub(Math.sin(a) * 0.1, Math.cos(a) * 0.1, a); g.add(new THREE.ConeGeometry(0.022, 0.09, 4).rotateX(PI / 2), 0, 0.045, 0.035, BRONZE); g.box(0.034, 0.008, 0.03, 0, 0.06, 0.02, dk(BRONZE, 1.2)); g.box(0.034, 0.008, 0.03, 0, 0.024, 0.02, dk(BRONZE, 1.2)); }
  senator(K, c, 0, -0.01, -0.95, { y: 0.094, hair: 0xe8e4dc, L: [-0.05, 0.2, 0.03], R: [0.045, 0.262, 0.055], work: { s: 1, amp: 0.28, freq: 1.3, phase: 0.3 } });
  // le consul : un cheval bai en toge, sur son estrade pourpre au milieu des sénateurs, couronné d'or
  {
    const g = c.sub(-0.44, 0, 0), y = 0.115; g.box(0.27, y, 0.21, 0, 0, 0, MARBLE); g.box(0.24, 0.004, 0.19, 0.005, y, 0, CLOTH); g.shell('bd', 0.004, 0.09, 0.15, 0.137, 0.028, 0, CLOTH); g.box(0.005, 0.01, 0.152, 0.138, 0.026, 0, C.gold);
    const h = new Lean(p, g.X(-0.025, 0), g.Z(-0.025, 0), g.ry, 1.36, 0.012 + y + 0.004); horse(h, 0x8a5230, 0x2a2018);
    h.shell('b', 0.1, 0.056, 0.064, -0.03, 0.084, 0, TOGA); h.shell('b', 0.014, 0.058, 0.066, -0.004, 0.083, 0, CLOTH); h.box(0.05, 0.05, 0.046, 0.048, 0.096, 0, TOGA, false, -0.55); h.shell('b', 0.102, 0.008, 0.066, -0.03, 0.082, 0, CLOTH);
    h.add(new THREE.TorusGeometry(0.023, 0.007, 3, 8).rotateX(PI / 2), 0.093, 0.183, 0, C.gold, false, -0.35);
    // son auge d'ivoire et d'avoine dorée, l'esclave qui l'évente d'une longue palme
    g.box(0.05, 0.035, 0.07, 0.165, 0, 0.09, MARBLE); g.box(0.042, 0.006, 0.06, 0.165, 0.034, 0.09, 0xf0c24a);
  }
  // les sénateurs : sur la gauche on s'indigne, on rit, on dort ; sur la droite on écoute, on se penche vers son voisin
  const seat = (a: number, i: number, o: FolkO & { band?: number } = {}) => { const r = R0 + i * STEP + 0.05; return senator(K, c, Math.sin(a) * r, Math.cos(a) * r, a + PI, { sit: true, y: (i + 1) * RISE + 0.004, ...o }); };
  seat(-0.8, 0, { hair: 0xd8d4cc, R: [0.03, 0.2, 0.03], L: [-0.03, 0.2, 0.03] }); // (il se prend la tête)
  seat(-0.98, 1, { bald: true, R: [0.05, 0.27, 0.05], work: { s: 1, amp: 0.4, freq: 1.7, phase: 1.2 } });
  seat(-0.76, 2, { hair: 0x6a5a4a, L: [-0.012, 0.29, 0.05], R: [0.012, 0.29, 0.05] });
  seat(-1.14, 2, { hair: 0xe8e4dc, L: [-0.03, 0.225, 0.045], R: [0.03, 0.225, 0.045] });
  seat(-2.0, 1, { hair: 0xc8c4bc, beard: [0xd8d4cc, 0.04], R: [0.06, 0.18, 0.03] });
  seat(-2.16, 2, { hair: 0x4a3426, R: [0.05, 0.31, 0.03], work: { s: 1, amp: 0.3, freq: 1.1, phase: 2.4 } });
  seat(0.95, 0, { bald: true, L: [-0.03, 0.12, 0.05] }); seat(1.3, 2, { hair: 0x6a5a4a, R: [0.05, 0.3, 0.04] });
  seat(1.7, 1, { hair: 0x8a7a6a, L: [-0.01, 0.23, 0.045] }); seat(2.2, 0, { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.05] });
  // le doyen dort, allongé de tout son long sur le dernier rang, une sandale par terre
  { const r = R0 + 2 * STEP + 0.06, a = 2.12, g = c.sub(Math.sin(a) * r, Math.cos(a) * r, a), y = 3 * RISE + 0.004; g.shell('b', 0.13, 0.032, 0.055, 0.02, y, 0, TOGA); g.shell('b', 0.05, 0.036, 0.057, 0.0, y, 0, CLOTH); g.shell('b', 0.034, 0.032, 0.032, -0.064, y + 0.004, 0, 0xe8b894); g.shell('b', 0.014, 0.034, 0.034, -0.084, y + 0.004, 0, 0xf0ece4); g.box(0.03, 0.012, 0.016, 0.1, y + 0.008, 0, 0xe8b894); }
  // le scribe au pied de la tribune, ses tablettes ; les rouleaux de la loi dans leur seau
  { const g = folk(K, c, 0.2, -0.16, -0.9, 0xc8a070, { sit: true, y: 0.045, skirt: 0xc8a070, L: [-0.02, 0.1, 0.06], R: [0.02, 0.115, 0.055], work: { s: 1, amp: 0.12, freq: 2.2 } }); g.box(0.06, 0.045, 0.05, 0, 0, -0.005, C.wood); g.box(0.05, 0.006, 0.035, 0, 0.088, 0.065, 0x7a5a48); g.box(0.042, 0.003, 0.028, 0, 0.094, 0.065, 0xf0e4c0); }
  c.cyl(0.026, 0.022, 0.05, 8, 0.24, 0, -0.07, 0xa86a44); for (let k = 0; k < 3; k++) c.tube([0.232 + (k % 2) * 0.016, 0.03, -0.078 + (k >> 1) * 0.016], [0.228 + (k % 2) * 0.026, 0.085, -0.082 + (k >> 1) * 0.024], 0.006, 0xf2e8d0, false, 5);
  // les licteurs à l'entrée, leurs faisceaux sur l'épaule ; les enseignes à l'aigle
  for (const s of [-1, 1]) { const g = folk(K, f, s * 0.19, 0.93, s * -0.25, 0xb8443a, { skirt: 0xf0e4d0, hair: 0x4a3426, R: [0.045, 0.12, 0.03] }); fasces(g, 0.045, 0.085, 0.035); }
  for (const s of [-1, 1]) {
    const x = s * 0.42, z = 0.0; f.cyl(0.006, 0.008, 0.46, 5, x, 0, z, C.darkwood); f.box(0.1, 0.008, 0.008, x, 0.4, z + 0.006, C.gold); f.box(0.02, 0.03, 0.02, x, 0.462, z, C.gold); for (const t of [-1, 1]) f.box(0.042, 0.01, 0.014, x + t * 0.024, 0.482, z, C.gold, false, t * 0.5);
    f.add(new THREE.TorusGeometry(0.022, 0.005, 3, 8), x, 0.43, z + 0.002, C.gold);
    const piv = f.w(x, 0.4, z + 0.012), g = f.on(s > 0 ? K.sway(piv, [1, 0, 0], 0.16, 0.8) : p, s > 0 ? piv : [0, 0, 0]); g.box(0.085, 0.12, 0.004, x, 0.28, z + 0.012, TEAM_BANNER); g.box(0.087, 0.01, 0.006, x, 0.278, z + 0.012, TEAM_B);
  }
  // les trépieds de bronze de la séance du soir
  for (const s of [-1, 1]) { const x = s * 0.27, z = 0.075; f.wall(0.008, 0.026, 0.1, 3, x, 0, z, BRONZE); f.wall(0.04, 0.016, 0.026, 8, x, 0.1, z, C.gold); f.wall(0, 0.03, 0.035, 6, x, 0.12, z, 0xff8a3a, true); f.wall(0, 0.016, 0.075, 5, x, 0.12, z, 0xffc24a, true); }
  K.smoke(...f.w(-0.27, 0.2, 0.075), 1);
  // la louve de bronze et les jumeaux, sur leur socle ; un pigeon s'en moque
  {
    const g = f.sub(-0.8, 0.72, 0.5); g.box(0.2, 0.1, 0.12, 0, 0, 0, MARBLE); g.box(0.22, 0.014, 0.14, 0, 0.1, 0, SHADE); const w = new Lean(p, g.X(0, 0), g.Z(0, 0), g.ry, 1.5, 0.012 + 0.114); hound(w, 0, 0, 0, 0x6f7a62);
    for (const x of [-0.02, 0.03]) { g.box(0.022, 0.03, 0.02, x, 0.114, 0.012, 0xc8a058); g.ball(0.011, x, 0.153, 0.012, 0xc8a058); }
    g.ball(0.013, -0.02, 0.222, 0, 0xa8acb4, false, 1.5, 0.9, 0.9); g.ball(0.008, 0.0, 0.234, 0, 0x7a808c);
  }
  // le retardataire : il court, ses rouleaux sous le bras, et un chien tient le bout de sa toge
  {
    const g = senator(K, f, 0.64, 0.93, -PI / 2 + 0.15, { skirt: undefined, legs: 0xe8b894, step: 0.03, hair: 0x6a4a2a, L: [-0.04, 0.12, 0.03], R: [0.05, 0.2, 0.05], work: { s: 1, amp: 0.5, freq: 1.8 } });
    g.shell('b', 0.06, 0.03, 0.045, 0, 0.05, 0, TOGA); for (const x of [-0.052, -0.036]) g.tube([x, 0.11, -0.02], [x, 0.115, 0.06], 0.008, 0xf2e8d0, false, 5);
    quad(p, g.w(-0.02, 0.13, -0.02), g.w(0.024, 0.125, -0.02), g.w(0.012, 0.062, -0.17), g.w(-0.006, 0.066, -0.17), TOGA, false, true); hound(g, 0, -0.25, -PI / 2, 0x8a5a34);
    f.tube([0.5, 0.004, 0.98], [0.545, 0.004, 0.965], 0.007, 0xf2e8d0, false, 5);
  }
  // les conjurés, derrière la curie : trois toges, une seule idée, et un couteau dans le dos ; la statue ne se doute de rien
  {
    const g = f.sub(0.8, -0.34, 0.1);
    g.box(0.1, 0.12, 0.1, 0, 0, -0.16, MARBLE); g.box(0.12, 0.014, 0.12, 0, 0.12, -0.16, SHADE); g.wall(0.022, 0.034, 0.08, 7, 0, 0.134, -0.16, 0xe8e2d4); g.box(0.05, 0.06, 0.032, 0, 0.21, -0.16, 0xe8e2d4); g.ball(0.02, 0, 0.29, -0.16, 0xe8e2d4); g.tube([0.024, 0.262, -0.16], [0.06, 0.3, -0.11], 0.008, 0xe8e2d4, false, 4); g.add(new THREE.TorusGeometry(0.018, 0.004, 3, 7).rotateX(PI / 2), 0, 0.302, -0.16, LAUREL);
    const a = senator(K, g, -0.055, 0.0, 0.95, { hair: 0x2a2420, band: 0x4a3a4a, L: [-0.02, 0.15, 0.04], R: [0.03, 0.1, -0.035] }); a.box(0.006, 0.05, 0.012, 0.03, 0.105, -0.045, 0xdfe4ea); a.box(0.012, 0.008, 0.018, 0.03, 0.1, -0.045, C.gold);
    senator(K, g, 0.055, 0.02, -1.0, { hair: 0x6a5a4a, band: 0x4a3a4a, L: [-0.01, 0.17, 0.045] }); senator(K, g, 0.0, 0.1, PI, { bald: true, band: 0x4a3a4a, look: { amp: 0.9, freq: 0.5 } });
  }
  // au dos : la litière d'un sénateur qui a préféré ne pas entrer, ses porteurs assis, les amphores du banquet
  {
    const g = f.sub(0.42, -0.93, 0.0); g.box(0.24, 0.03, 0.1, 0, 0.035, 0, C.wood); g.box(0.22, 0.02, 0.09, 0, 0.065, 0, CLOTH); for (const s of [-1, 1]) { g.box(0.42, 0.01, 0.01, 0, 0.045, s * 0.055, C.darkwood); for (const x of [-0.1, 0.1]) { g.box(0.01, 0.13, 0.01, x, 0.065, s * 0.045, C.gold); g.shell('b', 0.02, 0.035, 0.02, x, 0, s * 0.045, C.darkwood); } }
    g.gable(0.25, 0.035, 0.13, 0, 0.195, 0, CLOTH); g.shell('tb', 0.04, 0.12, 0.004, -0.08, 0.075, -0.05, 0xf0dcc0); g.shell('b', 0.09, 0.03, 0.05, 0.03, 0.085, 0, TOGA); g.shell('b', 0.03, 0.03, 0.03, -0.03, 0.09, 0, 0xe8b894);
    folk(K, f, 0.74, -0.9, PI + 0.4, 0xb08a58, { sit: true, y: 0.03, legs: 0xc89870 });
  }
  for (const [x, z] of [[-0.42, -0.9], [-0.49, -0.92]]) { f.wall(0.022, 0.008, 0.06, 6, x, 0, z, 0xc8743a); f.wall(0.009, 0.022, 0.02, 6, x, 0.06, z, 0xd8844a); f.wall(0.014, 0.01, 0.014, 6, x, 0.08, z, 0xc8743a); }
  // les pins parasols et les cyprès, les lauriers au pied des murs, le banc de marbre
  stonePine(f, -0.8, -0.32, 0.46, 0.05);
  cypress(f, -0.72, -0.8, 0.42); cypress(f, 0.7, -0.68, 0.46);
  for (const [x, z] of [[-0.62, -0.62], [-0.62, -0.46], [0.6, -0.54]]) { f.ball(0.05, x, 0.035, z, LAUREL, false, 1, 0.8, 1); f.ball(0.012, x + 0.03, 0.07, z + 0.02, 0xf2a6c8); }
  f.box(0.16, 0.012, 0.05, -0.8, 0.045, 0.2, MARBLE); for (const s of [-1, 1]) f.box(0.02, 0.045, 0.045, -0.8 + s * 0.06, 0, 0.2, SHADE); dog(f, -0.8, 0.31, 0.3, 0xe8e0d0);
  if (K.far) far(K.far(), BRICK, ROOF, WASH, CLOTH);
}

/** De loin : la curie, son toit, le porche, les gradins et leurs toges */
function far(q: Parts, BRICK: number, ROOF: number, WASH: number, CLOTH: number) {
  const f = new Lean(q), bz = -0.58, W = 1.02, D = 0.54, zf = bz + D / 2;
  f.box(1.56, 0.004, 1.1, 0, -0.008, 0.4, 0xd8c8a8);
  f.box(W + 0.14, 0.07, D + 0.26, 0, 0, bz + 0.07, SHADE); f.shell('bd', 0.6, 0.045, 0.12, 0, 0, -0.06, MARBLE); f.shell('bt', W, 0.56, D, 0, 0.07, bz, BRICK); f.plate(W + 0.02, 0.56, 0.02, 0, 0.07, zf, WASH);
  f.box(W + 0.06, 0.03, D + 0.06, 0, 0.63, bz, MARBLE); q.gable(D + 0.06, 0.24, W + 0.12, 0, 0.012 + 0.66, bz, ROOF, PI / 2); q.gable(0.02, 0.21, W, 0, 0.012 + 0.66, zf + 0.03, WASH, PI / 2);
  f.box(0.04, 0.16, 0.03, 0, 0.9, zf - 0.01, C.gold); f.box(0.1, 0.05, 0.01, 0, 0.99, zf - 0.02, C.gold);
  for (const x of [-0.27, 0, 0.27]) f.plate(0.11, 0.14, 0.006, x, 0.43, zf + 0.012, LIT, true); f.plate(0.15, 0.2, 0.01, 0, 0.07, zf + 0.014, LIT, true);
  for (const x of [-0.47, -0.29, -0.125, 0.125, 0.29, 0.47]) f.wall(0.021, 0.021, 0.24, 4, x, 0.07, -0.17, MARBLE);
  f.box(1.04, 0.062, 0.07, 0, 0.31, -0.17, MARBLE); f.add(new THREE.BoxGeometry(1.1, 0.014, 0.2), 0, 0.402, -0.215, ROOF, false, 0, 0.34);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.add(sector(R0 + i * STEP, R0 + (i + 1) * STEP + (i < 2 ? 0 : 0.03), i < 2 ? i * RISE : 0, (i + 1) * RISE, s > 0 ? A0 : -A1, s > 0 ? A1 : -A0, 5, i < 2 ? 'ti' : 'toic'), 0, 0, CZ, dk(TUFF, 1 + i * 0.06));
  f.cyl(0.09, 0.1, 0.094, 7, 0, 0, CZ, MARBLE); blob(f, 0, CZ, 0.094, TOGA);
  f.box(0.27, 0.115, 0.21, -0.44, 0, CZ, CLOTH); f.box(0.2, 0.1, 0.08, -0.48, 0.21, CZ, TOGA); f.box(0.06, 0.14, 0.05, -0.38, 0.25, CZ, 0x8a5230); f.box(0.16, 0.1, 0.06, -0.48, 0.115, CZ, 0x8a5230);
  for (const [a, i] of [[-0.8, 0], [-0.98, 1], [-1.14, 2], [-2, 1], [-2.16, 2], [0.8, 1], [1.1, 0], [1.42, 2], [1.86, 1], [2.2, 0]]) { const r = R0 + i * STEP + 0.05; blob(f, Math.sin(a) * r, CZ + Math.cos(a) * r, (i + 1) * RISE, TOGA); }
  for (const s of [-1, 1]) { blob(f, s * 0.19, 0.93, 0.03, 0xb8443a); f.box(0.085, 0.12, 0.006, s * 0.42, 0.28, 0.012, TEAM_BANNER); f.wall(0.008, 0.008, 0.46, 3, s * 0.42, 0, 0, C.darkwood); }
  { f.wall(0.016, 0.02, 0.46, 4, -0.78, 0, -0.32, 0x8a5a40); f.ball(0.17, -0.75, 0.51, -0.32, 0x5f8f4e, false, 1, 0.4, 0.92); }
  for (const [x, z] of [[-0.72, -0.8], [0.7, -0.68]]) f.wall(0, 0.05, 0.44, 5, x, 0.02, z, 0x5f8a52);
  f.box(0.2, 0.114, 0.12, -0.8, 0, 0.72, MARBLE); f.box(0.13, 0.05, 0.045, -0.8, 0.15, 0.72, 0x6f7a62); f.box(0.1, 0.134, 0.1, 0.79, 0, -0.5, MARBLE); f.box(0.05, 0.16, 0.034, 0.79, 0.134, -0.5, 0xe8e2d4);
  for (const x of [0.74, 0.85]) blob(f, x, -0.33, 0.03, TOGA);
}
// ---------- Les palais du Moyen Âge au futur : le beffroi penché ----------

/**
 * Le fil des quatre palais : le même beffroi penche au même endroit d'âge en âge, et chaque époque a sa façon de le tenir (des
 * étais et tout le village, un étai de fonte, une pelleteuse qu'on n'ose plus bouger, un robot accoudé). Le cheval nommé consul
 * dans l'Antiquité revient à chaque âge : girouette et fronton, puis en voiture officielle, enfin élu.
 * Moyen Âge, les échevins votent, à la pancarte, de quel côté il penche. Âge industriel, un coup de vent emporte les feuilles
 * d'or de la coupole, les sénateurs les attrapent au filet à papillons. Moderne, la coupole est de verre : le public monte la
 * rampe et note l'orateur. Futur, elle s'ouvre comme une fleur, les élus y volent chacun à son pupitre
 */

/** Le palais (milieu en x et en z, largeur, profondeur) et le beffroi à sa droite (milieu, côté, inclinaison) : les mêmes à tous les âges */
const PX = -0.26, PZ = -0.45, PW = 1.32, PD = 0.5, ZF = PZ + PD / 2, BX = 0.56, BZ = -0.42, BS = 0.25, LEAN = 0.145;
const GLOW = 0xf2c068, GOLD = 0xf2c23a, INK = 0x2a2a30, WHITE = 0xf6f3ea, NAVY = 0x2c3e6a, WATER = 0x4a9ac4;
/** Le flanc droit du beffroi, à la hauteur `y` : là où l'on pousse */
const flank = (y: number) => BX + (BS / 2) / Math.cos(LEAN) + y * Math.tan(LEAN);

/** Le cheval du consul, en girouette : une découpe d'or, vue des deux côtés */
function vane(g: Lean, x: number, y: number, z: number, k: number, c: number, glow: Glow = false) {
  const h = at(g, x, y, z, 0.5, k), b = (w: number, t: number, u: number, v: number, rz = 0) => h.shell('rltb', w, t, 0.008, u, v, 0, c, glow, rz);
  b(0.1, 0.036, 0, 0.04); b(0.026, 0.06, 0.05, 0.058, -0.5); b(0.046, 0.022, 0.078, 0.104, -0.3); b(0.05, 0.014, -0.066, 0.056, 0.7); for (const [u, r] of [[-0.04, 0.35], [-0.028, -0.2], [0.03, 0.2], [0.046, -0.6]]) b(0.011, 0.046, u, 0, r);
}
interface Tower { st: number; trim: number; roof: number; lit: number; glow?: Glow; vane: number }
/** Le beffroi : le fût et ses chaînes d'angle, l'horloge sur trois faces, la chambre de la cloche, la flèche et sa girouette. Il penche vers la droite */
function belfry(f: Lean, o: Tower, far = false) {
  tilt(f.p, f.w(BX, 0, BZ), [0, 0, 1], -LEAN, () => {
    const g = f.sub(BX, BZ), h = BS / 2, G = o.glow ?? true, sides = [0, PI / 2, -PI / 2, PI].map((a) => g.sub(Math.sin(a) * h, Math.cos(a) * h, a));
    g.shell('bt', BS, 1.06, BS, 0, -0.06, 0, o.st); g.shell('b', BS + 0.07, 0.1, BS + 0.07, 0, -0.05, 0, dk(o.st, 0.86));
    if (far) {
      for (const q of sides.slice(0, 2)) q.shell('rltbd', 0.13, 0.13, 0.01, 0, 0.72, 0.002, o.lit, G);
      g.shell('b', 0.3, 0.03, 0.3, 0, 1, 0, o.trim); g.shell('bt', 0.2, 0.2, 0.2, 0, 1.03, 0, dk(o.lit, 0.8), G); g.shell('b', 0.31, 0.03, 0.31, 0, 1.23, 0, o.trim); g.sub(0, 0, PI / 4).wall(0, 0.23, 0.5, 4, 0, 1.26, 0, o.roof); g.shell('tb', 0.1, 0.05, 0.02, 0, 1.78, 0, o.vane); return;
    }
    // les chaînes d'angle : deux faces par pierre
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let k = 0; k < 9; k++) { const w = k % 2 ? 0.05 : 0.075, e = h + 0.005; g.shell(`tb${a > 0 ? 'l' : 'r'}${b > 0 ? 'd' : 'f'}`, w, 0.066, w, a * (e - w / 2), 0.09 + k * 0.1, b * (e - w / 2), dk(o.trim, k % 3 ? 0.97 : 0.9)); }
    for (const y of [0.32, 0.62]) g.shell('b', BS + 0.022, 0.018, BS + 0.022, 0, y, 0, o.trim);
    sides.forEach((q, i) => {
      for (const y of [0.16, 0.44]) { q.shell('rltbd', 0.05, 0.12, 0.004, 0, y - 0.01, 0.002, o.trim); q.shell('rltbd', 0.026, 0.096, 0.004, 0, y, 0.004, o.lit, G); }
      if (i < 3) {
        q.add(new THREE.CircleGeometry(0.094, 14), 0, 0.8, 0.004, o.vane); q.add(new THREE.CircleGeometry(0.08, 14), 0, 0.8, 0.007, dk(WHITE, 0.98), G); for (let k = 0; k < 4; k++) q.shell('rltbd', 0.01, 0.018, 0.002, Math.sin((k * PI) / 2) * 0.066, 0.791 + Math.cos((k * PI) / 2) * 0.066, 0.009, INK);
        q.shell('rltbd', 0.01, 0.058, 0.002, 0, 0.8, 0.01, INK); q.shell('rltbd', 0.01, 0.044, 0.002, 0.0, 0.8, 0.01, INK, false, -2.1);
      } else q.shell('rltbd', 0.05, 0.14, 0.004, 0, 0.74, 0.004, o.lit, G);
    });
    // la chambre de la cloche, à claire-voie ; la flèche à cinq rangs, ses clochetons
    g.shell('b', 0.31, 0.03, 0.31, 0, 0.99, 0, o.trim); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.shell('tb', 0.055, 0.2, 0.055, a * 0.1, 1.02, b * 0.1, o.st); g.sub(a * 0.128, b * 0.128, PI / 4).wall(0, 0.03, 0.15, 4, 0, 1.25, 0, o.roof); }
    g.wall(0.03, 0.062, 0.1, 8, 0, 1.06, 0, 0xc89a4a); g.wall(0.062, 0.072, 0.02, 8, 0, 1.045, 0, 0xe0b45a); g.shell('t', 0.13, 0.02, 0.13, 0, 1.195, 0, o.lit, G); g.shell('', 0.32, 0.032, 0.32, 0, 1.22, 0, o.trim);
    { const q = g.sub(0, 0, PI / 4); let y = 1.252; for (let k = 0; k < 5; k++) { const r = 0.2 - k * 0.04; q.wall(Math.max(0, r - 0.04), r + (k ? 0.006 : 0.012), 0.1, 4, 0, y, 0, dk(o.roof, k % 2 ? 0.9 : 1.04)); y += 0.1; } }
    g.wall(0.005, 0.007, 0.12, 4, 0, 1.73, 0, o.vane); g.ball(0.016, 0, 1.76, 0, o.vane); vane(g, 0, 1.83, 0, 1.25, o.vane);
  });
}
/** Figurant penché de `a` vers ce qu'il regarde, qui pousse en mesure (`phase`) : les mains en avant, un pied loin derrière */
function pusher(K: ModelKit, f: Lean, x: number, z: number, ry: number, body: number, o: FolkO & { a?: number; phase?: number; dress?: (g: Lean) => void } = {}) {
  const foot = f.w(x, o.y ?? 0, z), ax: V3 = [Math.cos(f.ry + ry), 0, -Math.sin(f.ry + ry)];
  const draw = (q: Parts) => tilt(q, foot, ax, o.a ?? 0.5, () => { const g = folk({ ...K, fan: undefined }, f.on(q, [0, 0, 0]), x, z, ry, body, { L: [-0.03, 0.17, 0.065], R: [0.03, 0.17, 0.065], step: o.skirt === undefined ? 0.03 : undefined, ...o }); o.dress?.(g); });
  if (K.fan) K.fan(draw, foot, ax, 0.07, 0.6, o.phase ?? 0); else draw(f.p);
}
/** Fenêtre d'une façade tournée vers +z local : cadre, carreau allumé le soir, meneau, appui */
function sash(g: Lean, x: number, y: number, w: number, h: number, trim: number, glass: number, back = false) {
  g.shell('rltbd', w + 0.024, h + 0.024, 0.006, x, y - 0.012, 0, trim); g.add(new THREE.PlaneGeometry(w, h), x, y + h / 2, 0.0052, glass, true); g.shell('rltbd', 0.006, h, 0.003, x, y, 0.006, trim); if (back) return;
  g.shell('rltbd', w, 0.006, 0.003, x, y + h * 0.6, 0.006, trim); g.plate(w + 0.04, 0.014, 0.018, x, y - 0.02, 0.006, dk(trim, 0.94));
}
/** Un pan de façade du palais : `s` de 0 (devant) à 3, dans son repère, et sa demi-largeur */
const front = (f: Lean, s: number): [Lean, number] => { const a = [0, PI / 2, PI, -PI / 2][s], d = s % 2 ? PW / 2 : PD / 2; return [f.sub(PX + Math.sin(a) * d, PZ + Math.cos(a) * d, a), s % 2 ? PD / 2 : PW / 2]; };

// ---------- Moyen Âge : la tour penchée ----------

/**
 * Pan de toit en losanges vernissés, faîte le long de x, de x0 à x1 : `s` 1 devant, -1 derrière. Les carreaux voisins de même
 * couleur sont réunis, rang par rang
 */
function glazed(f: Lean, x0: number, x1: number, y: number, zc: number, hd: number, rh: number, s: number, nx: number, ny: number, c: (d: number, j: number) => number) {
  const P = (i: number, t: number, n: number): V3 => [x0 + ((x1 - x0) * i) / nx, y + rh * (1 - t) + n, zc + s * hd * t];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) {
    const at0 = (k: number) => c(Math.abs(((k + 0.5) % 8) - 4) + Math.abs(j + 0.5 - ny / 2), j), col = at0(i); let e = i + 1; while (e < nx && at0(e) === col) e++;
    const u = j ? (j - 0.4) / ny : 0, q = [P(i, (j + 1) / ny, 0.012), P(e, (j + 1) / ny, 0.012), P(e, u, 0), P(i, u, 0)]; facet(f, s > 0 ? q : q.reverse(), dk(col, j % 2 ? 0.94 : 1.03)); i = e;
  }
  const q = [P(0, 1, 0.012), P(0, 1, -0.02), P(nx, 1, -0.02), P(nx, 1, 0.012)]; facet(f, s > 0 ? q : q.reverse(), dk(c(9, 0), 0.7));
}
/** Pancarte de vote : une flèche peinte, vers la droite ou vers la gauche (`s`) de celui qui regarde */
function ballot(h: Lean, a: V3, s: number, c: number) {
  h.tube(a, [a[0], a[1] + 0.05, a[2]], 0.004, C.darkwood, false, 3); h.shell('b', 0.075, 0.05, 0.006, a[0], a[1] + 0.045, a[2], WHITE); const z = a[2] + 0.005, y = a[1] + 0.07;
  h.shell('rltbd', 0.03, 0.012, 0.001, a[0] - s * 0.01, y - 0.006, z, c); const t: V3[] = [[a[0] + s * 0.028, y, z + 0.001], [a[0], y + 0.018, z + 0.001], [a[0], y - 0.018, z + 0.001]]; facet(h, s > 0 ? t : t.reverse(), c);
}
const RH2 = 0.4, HD2 = 0.32, YE = 0.52;
function hall2(f: Lean, ST: number, TRIM: number, TILE: number[], far = false) {
  const x0 = PX - PW / 2, x1 = PX + PW / 2, arch = 0.25, tile = (d: number) => (d < 1.5 ? TILE[1] : d < 2.5 ? TILE[2] : d < 3.5 ? TILE[1] : TILE[0]);
  // l'étage de pierre sur ses arcades, la salle basse et ses portes éclairées
  f.shell('t', PW, YE - arch, PD, PX, arch, PZ, ST); f.shell('bt', PW, arch, PD - 0.15, PX, 0, PZ - 0.075, dk(ST, 0.72)); f.box(PW + 0.03, 0.022, PD + 0.03, PX, arch - 0.005, PZ, TRIM); f.box(PW + 0.05, 0.03, PD + 0.05, PX, YE - 0.02, PZ, TRIM);
  glazed(f, x0 - 0.02, x1 + 0.005, YE + 0.005, PZ, HD2, RH2, 1, far ? 16 : 32, far ? 4 : 8, tile);
  if (far) { glazed(f, x0 - 0.02, x1 + 0.005, YE + 0.005, PZ, HD2, RH2, -1, 1, 1, () => TILE[0]); for (let i = 0; i < 5; i++) { f.plate(0.13, 0.2, 0.006, PX - 0.52 + i * 0.26, 0, ZF - 0.146, GLOW, true); f.shell('tb', 0.05, arch, 0.05, PX - 0.65 + i * 0.26, 0, ZF - 0.03, ST); f.plate(0.1, 0.14, 0.006, PX - 0.52 + i * 0.26, 0.3, ZF, GLOW, true); } }
  else glazed(f, x0 - 0.02, x1 + 0.005, YE + 0.005, PZ, HD2, RH2, -1, 16, 4, (d) => (d < 1.5 ? TILE[2] : d < 2.5 ? TILE[1] : TILE[0]));
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const q: V3[] = [[x, YE, PZ + PD / 2 + 0.03], [x, YE, PZ - PD / 2 - 0.03], [x, YE + RH2 - 0.03, PZ]]; facet(f, s > 0 ? q : q.reverse(), dk(ST, 0.96)); }
  f.add(new THREE.CylinderGeometry(0.016, 0.016, PW + 0.02, 5, 1, true).rotateZ(PI / 2), PX, YE + RH2 + 0.008, PZ, TILE[1]);
  if (far) return;
  arcade(f, PX, 0, ZF - 0.025, 5, 0.092, 0.0665, 0.13, arch, 0.05, ST);
  for (let i = 0; i < 5; i++) { const x = PX - 0.502 + i * 0.251; f.shell('rltbd', 0.12, i === 2 ? 0.21 : 0.13, 0.004, x, i === 2 ? 0 : 0.07, ZF - 0.148, GLOW, true); f.shell('rltbd', 0.007, 0.2, 0.004, x, 0, ZF - 0.146, C.darkwood); if (i !== 2) f.shell('bd', 0.15, 0.05, 0.04, x, 0, ZF - 0.13, dk(ST, 0.86)); }
  // les baies jumelles en ogive, les écus entre elles, les modillons
  const bay = (g: Lean, x: number, k = 1) => { g.shell('rltbd', 0.118, 0.13, 0.006, x, 0.288, 0, TRIM); facet(g, [[x - 0.059, 0.418, 0.003], [x + 0.059, 0.418, 0.003], [x, 0.482, 0.003]], TRIM); for (const s of [-1, 1]) { const u = x + s * 0.026; facet(g, [[u - 0.02, 0.3, 0.006], [u + 0.02, 0.3, 0.006], [u + 0.02, 0.4, 0.006], [u, 0.428, 0.006], [u - 0.02, 0.4, 0.006]], GLOW, true); if (k) g.shell('rltbd', 0.04, 0.005, 0.002, u, 0.35, 0.0065, TRIM); } if (k) g.plate(0.14, 0.014, 0.018, x, 0.278, 0.004, dk(TRIM, 0.95)); };
  const [a] = front(f, 0); specks(a, -0.64, 0.64, 0.275, 0.49, 0.001, 11, ST, 84);
  for (let i = 0; i < 5; i++) bay(a, -0.502 + i * 0.251); for (let k = 0; k < 15; k++) a.shell('tbd', 0.026, 0.026, 0.03, -0.63 + k * 0.09, 0.476, 0.012, TRIM);
  for (let k = 0; k < 4; k++) { const x = -0.376 + k * 0.251, c = k % 2 ? TEAM_A : TEAM_B; a.plate(0.05, 0.042, 0.008, x, 0.36, 0.004, c); facet(a, [[x - 0.025, 0.36, 0.008], [x, 0.325, 0.008], [x + 0.025, 0.36, 0.008]], c); a.shell('rltbd', 0.012, 0.05, 0.002, x, 0.346, 0.0095, k % 2 ? TEAM_B : TEAM_A); }
  const [l] = front(f, 3), [b] = front(f, 2); bay(l, -0.11, 0); bay(l, 0.11, 0); specks(l, -0.24, 0.24, 0.05, 0.5, 0.001, 7, ST, 86); for (const x of [-0.5, -0.17, 0.16, 0.48]) bay(b, x, 0); specks(b, -0.64, 0.64, 0.04, 0.49, 0.001, 13, ST, 88);
  b.plate(0.13, 0.2, 0.01, -0.35, 0, 0.002, C.door); b.plate(0.17, 0.02, 0.03, -0.35, 0.2, 0.006, TRIM);
  // la tourelle d'escalier à l'angle, deux lucarnes, la cheminée
  { const t = f.sub(x0 + 0.01, ZF - 0.01); t.wall(0.1, 0.1, 0.72, 9, 0, 0, 0, dk(ST, 1.04)); t.wall(0.122, 0.1, 0.03, 9, 0, 0.7, 0, TRIM); t.wall(0, 0.135, 0.3, 9, 0, 0.728, 0, TILE[0]); t.wall(0.118, 0.137, 0.036, 9, 0, 0.726, 0, TILE[1]); t.ball(0.014, 0, 1.03, 0, C.gold); for (const [r, y] of [[-0.3, 0.2], [0.5, 0.36], [-0.3, 0.52], [0.9, 0.58]]) t.sub(Math.sin(r) * 0.096, Math.cos(r) * 0.096, r).shell('rltbd', 0.03, 0.075, 0.004, 0, y, 0.003, GLOW, true); }
  for (const x of [PX - 0.3, PX + 0.3]) { const z = PZ + 0.225; f.shell('btd', 0.1, 0.1, 0.12, x, YE + 0.105, z - 0.06, ST); f.shell('rltbd', 0.055, 0.06, 0.004, x, YE + 0.125, z + 0.002, GLOW, true); f.sub(x, z - 0.05, PI / 2).gable(0.16, 0.075, 0.14, 0, YE + 0.2, 0, TILE[0]); }
  f.shell('b', 0.09, 0.2, 0.08, PX + 0.1, YE + 0.3, PZ - 0.1, dk(ST, 0.9)); f.shell('b', 0.11, 0.022, 0.1, PX + 0.1, YE + 0.5, PZ - 0.1, TRIM);
}
/** Échevin en longue robe, le bonnet plat */
const alderman = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO = {}) => { const g = folk(K, f, x, z, ry, c, { skirt: c, ...o }), y = (o.y ?? 0) + (o.sit ? 0.012 : 0.07); g.cyl(0.032, 0.026, 0.014, 7, 0, y + 0.108, -0.002, dk(c, 0.7)); g.shell('b', 0.06, 0.016, 0.04, 0, y + 0.056, 0, 0xf0e8d8); return g; };

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ST = [0xdacdb4, 0xe0c6a2, 0xcdc8bc][v], TRIM = [0xf0e8d6, 0xf2e2c8, 0xe9e6dc][v], TILE = [[0x4f6788, 0xe2b04a, 0xb8463a], [0x8a4a38, 0xe8c062, 0x3f7a62], [0x3f6f64, 0xe6b852, 0x8a3f4a]][v], PAV = [0xcfc0a2, 0xd8bf9c, 0xc6c2b4][v], WOOD = 0xa87a4e;
  f.box(1.5, 0.003, 0.86, -0.1, -0.009, 0.42, dk(PAV, 0.92)); cobbles(f, -0.84, 0.66, 0.0, 0.86, 11, 6, PAV, 71, 0.14); cobbles(f, PX - 0.14, PX + 0.14, 0.86, 1.0, 2, 1, PAV, 72, 0);
  hall2(f, ST, TRIM, TILE); belfry(f, { st: dk(ST, 1.03), trim: TRIM, roof: TILE[0], lit: GLOW, vane: C.gold }); K.smoke(...f.w(PX + 0.1, YE + 0.53, PZ - 0.1), 1);
  // les étais : un tronc à droite, un devant, sur leurs coins ; la terre retournée au pied
  for (const [a, b] of [[[0.99, 0, -0.84], [flank(0.66), 0.66, -0.5]], [[0.44, 0, 0.14], [0.63, 0.5, BZ + BS / 2 + 0.01]]] as [V3, V3][]) { limb(f, a, b, 0.026, 0.02, WOOD, 6); f.box(0.09, 0.03, 0.09, a[0] - 0.02, 0, a[2], C.darkwood); f.box(0.02, 0.09, 0.09, b[0] + (a[0] > 0.9 ? 0.006 : 0), b[1] - 0.045, b[2] + (a[0] > 0.9 ? 0 : 0.0), C.darkwood, false, -LEAN); }
  // ceux qui poussent, tous ensemble : le chevalier, le boulanger, une dame, le moine, la vache par l'arrière
  pusher(K, f, 0.8, -0.51, -PI / 2, 0xaeb6c0, { legs: 0x8a929c, dress: (g) => { helm(g, 0.004, 0xb8c0ca, true); g.shell('b', 0.057, 0.04, 0.037, 0, 0.075, 0, TEAM_A); } });
  pusher(K, f, 0.8, -0.38, -PI / 2, WHITE, { legs: 0xd8d0c0, apron: WHITE, phase: 0.15, dress: (g) => { g.cyl(0.026, 0.02, 0.02, 7, 0, 0.176, 0, WHITE); g.ball(0.03, 0, 0.205, 0, WHITE); } });
  pusher(K, f, 0.965, -0.45, -PI / 2, 0x7a5a40, { skirt: 0x7a5a40, bald: true, phase: 0.1, L: [-0.02, 0.18, 0.06], R: [0.02, 0.18, 0.06], dress: (g) => g.shell('tb', 0.058, 0.007, 0.038, 0, 0.078, 0, 0xe0d2b0) });
  pusher(K, f, 0.75, -0.18, -PI * 0.8, 0xb8504a, { skirt: 0xb8504a, long: true, hair: 0xd8a03a, apron: 0xf0e8d8, phase: 0.2 });
  { const g = at(f, 0.86, 0, -0.63, 0.12); g.shell('', 0.15, 0.075, 0.075, 0, 0.066, 0, 0xf4efe6); g.shell('', 0.055, 0.052, 0.052, 0.1, 0.1, 0, 0xf4efe6); g.box(0.024, 0.03, 0.04, 0.133, 0.1, 0, 0xe8b0a0); for (const [x, y, z, w] of [[-0.03, 0.09, 0.0385, 0.05], [0.04, 0.08, 0.0385, 0.03], [-0.05, 0.1415, 0, 0.045]]) g.box(w, y > 0.14 ? 0.002 : 0.034, y > 0.14 ? 0.05 : 0.002, x, y, z, 0x6a4632); for (const s of [-1, 1]) { g.box(0.03, 0.007, 0.008, 0.1, 0.152, s * 0.03, 0xe8e0c8); for (const x of [-0.055, 0.05]) g.shell('tb', 0.018, 0.07, 0.018, x, 0, s * 0.024, 0xf4efe6); } g.ball(0.024, -0.03, 0.062, 0, 0xe8b0a0); }
  // le conseil : cinq échevins à leur table, cinq avis ; le maire, son fil à plomb, et sa tête qui penche comme la tour
  {
    const g = f.sub(-0.42, 0.3, 0.12), robes = [0x9a2f3a, 0x2f4a7a, 0x9a2f3a, 0x3f6a4a, 0x5a3a6a], way = [1, -1, 1, 1, -1];
    g.shell('bt', 0.68, 0.09, 0.13, 0, 0, 0.08, 0x3f7a5a); g.shell('b', 0.7, 0.012, 0.15, 0, 0.09, 0.08, 0x4a8a68); g.shell('rltbd', 0.68, 0.012, 0.002, 0, 0.006, 0.146, C.gold); g.shell('bd', 0.7, 0.2, 0.03, 0, 0, -0.07, C.wood); for (const s of [-1, 1]) g.box(0.03, 0.25, 0.04, s * 0.35, 0, -0.07, C.darkwood);
    for (let k = 0; k < 5; k++) { const x = -0.27 + k * 0.135; alderman(K, g, x, -0.02, 0, robes[k], { sit: true, y: 0.06, hair: k % 2 ? 0xe0dcd2 : 0x6a4a34, beard: k % 2 ? [0xe0dcd2, 0.04] : undefined, L: [-0.03, 0.12, 0.06], R: [0.034, 0.225, 0.045], work: { s: 1, amp: 0.1, freq: 0.9, phase: k * 1.7, tool: (h, a) => ballot(h, a, way[k], way[k] > 0 ? 0xc23a30 : 0x2f5aa8) } }); }
    g.box(0.06, 0.006, 0.045, 0.06, 0.102, 0.09, 0xf6f0dc); g.cyl(0.012, 0.012, 0.02, 6, -0.2, 0.102, 0.1, 0x8a929c); g.tube([0.28, 0.1, 0.09], [0.28, 0.125, 0.09], 0.01, 0xf0e8d0, false, 5); g.ball(0.008, 0.28, 0.134, 0.09, 0xffc24a, true);
  }
  { const x = 0.24, z = 0.38, r = 2.62; tilt(p, f.w(x, 0, z), [0, 0, 1], -LEAN * 1.7, () => { const g = alderman(K, f, x, z, r, 0xb03038, { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.045], L: [-0.045, 0.14, 0.02], R: [0.03, 0.235, 0.075] }); g.shell('b', 0.062, 0.012, 0.042, 0, 0.1, 0, C.gold); }); const g = f.sub(x, z, r); g.tube([0.03, 0.25, 0.08], [0.03, 0.09, 0.08], 0.002, INK, false, 3); g.wall(0.013, 0, 0.035, 6, 0.03, 0.055, 0.08, 0xc89a4a); }
  { const x = 0.38, z = 0.52; tilt(p, f.w(x, 0, z), [0, 0, 1], -LEAN * 1.5, () => hound(f, x, z, 1.1, 0xb8804a)); }
  // le lion de la ville sur sa colonne, le puits, deux lanternes, une bannière
  { const g = f.sub(-0.84, 0.3); column(g, 0, 0, 0, 0.4, 0.028, TRIM, 8); g.box(0.09, 0.034, 0.036, 0, 0.434, 0, C.gold); g.ball(0.032, 0.046, 0.474, 0, dk(C.gold, 0.88)); g.box(0.03, 0.028, 0.026, 0.066, 0.458, 0, C.gold); g.box(0.008, 0.05, 0.008, -0.045, 0.46, 0, C.gold, false, 0.5); for (const s of [-1, 1]) for (const t of [-0.03, 0.034]) g.shell('tb', 0.012, 0.034, 0.012, t, 0.402, s * 0.012, C.gold); }
  { const g = f.sub(-0.72, 0.72); g.wall(0.09, 0.1, 0.08, 10, 0, 0, 0, dk(ST, 0.92)); g.add(new THREE.RingGeometry(0.07, 0.102, 10).rotateX(-PI / 2), 0, 0.081, 0, TRIM); f.p.water(discWater(0.072, 10, 0.03), g.X(0, 0), g.base + 0.07, g.Z(0, 0), WATER); for (const s of [-1, 1]) g.box(0.016, 0.2, 0.016, s * 0.088, 0.04, 0, C.darkwood); g.gable(0.26, 0.07, 0.15, 0, 0.24, 0, TILE[0]); g.tube([0, 0.24, 0], [0, 0.13, 0], 0.003, ROPE, false, 3); g.wall(0.022, 0.018, 0.034, 6, 0, 0.1, 0, C.wood); }
  for (const [x, z] of [[-0.02, 0.86], [0.56, 0.3]]) { f.wall(0.008, 0.012, 0.3, 5, x, 0, z, C.darkwood); f.box(0.07, 0.01, 0.01, x + 0.025, 0.29, z, C.darkwood); f.box(0.036, 0.05, 0.036, x + 0.055, 0.225, z, 0xffc868, true); f.cone(0.03, 0.022, 4, x + 0.055, 0.275, z, IRON); }
  { const x = PX, q = f.sub(x, ZF + 0.05); q.shell('b', 0.24, 0.02, 0.1, 0, 0.245, 0, TRIM); q.shell('tb', 0.24, 0.05, 0.012, 0, 0.265, 0.044, TRIM); q.shell('rltbd', 0.1, 0.15, 0.004, 0, 0.13, 0.054, TEAM_BANNER); }
  // derrière : l'appentis du concierge, son bois, ses tonneaux ; un arbre à gauche
  { const g = f.sub(-0.12, PZ - PD / 2, PI); g.shell('td', 0.4, 0.17, 0.2, 0.36, 0, 0.1, C.wood); facet(g, [[0.12, 0.16, 0.24], [0.6, 0.16, 0.24], [0.6, 0.25, 0], [0.12, 0.25, 0]], TILE[0]); g.plate(0.09, 0.13, 0.008, 0.36, 0, 0.2, C.darkwood); logs(g, 0.05, 0.05); barrel(g, -0.12, 0, 0.09, 0.042, 0.09); barrel(g, -0.02, 0, 0.17, 0.042, 0.09); }
  tree(f, -0.9, -0.86, 1.5, 0x7aa858); for (const [x, z, k] of [[0.9, 0.36, 1], [0.86, 0.72, 6], [-0.92, 0.9, 2], [0.4, 0.92, 3], [0.3, -0.86, 4], [-0.94, -0.3, 5]]) tuft(f, x, z, k);
  if (K.far) far2(K.far(), ST, TRIM, TILE, PAV);
}
function far2(q: Parts, ST: number, TRIM: number, TILE: number[], PAV: number) {
  const f = new Lean(q); f.box(1.5, 0.004, 0.86, -0.1, -0.008, 0.42, PAV); hall2(f, ST, TRIM, TILE, true); belfry(f, { st: ST, trim: TRIM, roof: TILE[0], lit: GLOW, vane: C.gold }, true);
  { const t = f.sub(PX - PW / 2 + 0.01, ZF); t.wall(0.1, 0.1, 0.72, 6, 0, 0, 0, ST); t.wall(0, 0.11, 0.3, 6, 0, 0.72, 0, TILE[0]); } for (const [a, b] of [[[0.96, 0, -0.84], [flank(0.66), 0.66, -0.5]], [[0.44, 0, 0.14], [0.63, 0.5, -0.29]]] as [V3, V3][]) limb(f, a, b, 0.026, 0.02, 0xa87a4e, 3);
  for (const [x, z, c] of [[0.76, -0.51, 0xaeb6c0], [0.76, -0.38, WHITE], [0.91, -0.45, 0x7a5a40], [0.72, -0.2, 0xb8504a], [0.24, 0.38, 0xb03038]] as const) blob(f, x, z, 0.04, c); f.box(0.2, 0.12, 0.08, 0.87, 0.03, -0.63, 0xf4efe6);
  { const g = f.sub(-0.42, 0.3, 0.12); g.shell('b', 0.7, 0.1, 0.15, 0, 0, 0.08, 0x3f7a5a); for (let k = 0; k < 5; k++) { blob(g, -0.27 + k * 0.135, -0.02, 0.05, [0x9a2f3a, 0x2f4a7a, 0x9a2f3a, 0x3f6a4a, 0x5a3a6a][k]); g.shell('tb', 0.07, 0.05, 0.01, -0.236 + k * 0.135, 0.27, 0.03, WHITE); } }
  f.shell('tb', 0.05, 0.43, 0.05, -0.84, 0, 0.3, TRIM); f.box(0.1, 0.06, 0.04, -0.84, 0.43, 0.3, C.gold); f.wall(0.1, 0.1, 0.08, 6, -0.72, 0, 0.72, ST); f.shell('tb', 0.18, 0.2, 0.012, -0.72, 0.04, 0.72, C.darkwood); f.sub(-0.72, 0.72).gable(0.26, 0.07, 0.15, 0, 0.24, 0, TILE[0]); f.wall(0.02, 0.03, 0.24, 3, -0.9, 0, -0.86, C.darkwood); f.ball(0.14, -0.86, 0.33, -0.86, 0x7aa858);
}

// ---------- Le palais à colonnes (âges 3 à 5) ----------

/** `letters` : les lettres du fronton en lumière (futur) */
interface Stone { st: number; trim: number; glass: number; roof: number; letters?: number }
const YC = 0.46, RD = 0.27, YD = 0.61;
/** Le palais : deux étages de hautes fenêtres, le péristyle et son fronton au cheval, les marches, la balustrade, le tambour de la coupole */
function palace(f: Lean, T: Stone, far = false, drum = true) {
  f.shell('b', PW, YC, PD, PX, 0, PZ, T.st); f.shell('b', PW + 0.05, 0.05, PD + 0.05, PX, 0, PZ, dk(T.st, 0.88)); f.shell('b', PW + 0.05, 0.03, PD + 0.05, PX, YC - 0.01, PZ, T.trim);
  const G = f.sub(PX, ZF), y0 = 0.06, ch = 0.33, zc = 0.17, n = far ? 4 : 6;
  // le péristyle : les marches, six colonnes, l'entablement aux lettres d'or, le fronton
  G.shell('bd', 0.62, y0, 0.24, 0, 0, 0.12, T.trim); for (let k = 0; k < (far ? 1 : 4); k++) G.shell('bd', 0.54, y0 - 0.014 * (k + 1), 0.036, 0, 0, 0.258 + k * 0.036, dk(T.trim, k % 2 ? 1 : 0.93)); for (const s of [-1, 1]) G.shell('b', 0.06, 0.075, 0.16, s * 0.3, 0, 0.31, dk(T.trim, 0.97));
  for (let i = 0; i < n; i++) { const x = -0.26 + (i * 0.52) / (n - 1); if (far) G.shell('tb', 0.04, ch, 0.04, x, y0, zc, WHITE); else column(G, x, y0, zc, ch, 0.021, WHITE, 6); }
  const ye = y0 + ch; G.shell('d', 0.6, 0.055, 0.22, 0, ye, 0.1, T.trim); G.shell('d', 0.64, 0.018, 0.25, 0, ye + 0.055, 0.105, dk(T.trim, 1.03));
  const yp = ye + 0.073, hp = 0.135, L = Math.hypot(0.32, hp), a = Math.atan2(hp, 0.32); facet(G, [[-0.3, yp, 0.2], [0.3, yp, 0.2], [0, yp + hp - 0.01, 0.2]], dk(T.trim, 0.88));
  for (const s of [-1, 1]) { const q: V3[] = [[s * 0.33, yp, 0.235], [s * 0.33, yp, -0.05], [0, yp + hp + 0.012, -0.05], [0, yp + hp + 0.012, 0.235]]; facet(G, s > 0 ? q : q.reverse(), T.roof); G.add(new THREE.BoxGeometry(L + 0.02, 0.024, 0.036), s * 0.16, yp + hp / 2 + 0.004, 0.216, T.trim, false, -s * a); }
  G.shell('rltbd', 0.13, 0.24, 0.006, 0, y0, 0.001, T.trim); G.shell('rltbd', 0.1, 0.215, 0.006, 0, y0, 0.004, T.glass, true);
  if (far) { for (let s = 0; s < 4; s++) { const [g, w] = front(f, s); for (const y of [0.08, 0.27]) for (const x of s % 2 ? [-0.12, 0.12] : s ? [-0.45, -0.15, 0.15, 0.45] : [-0.55, -0.38, 0.38, 0.55]) if (Math.abs(x) < w) g.shell('rltbd', 0.07, 0.12, 0.004, x, y, 0.003, T.glass, true); } if (drum) f.wall(0.24, 0.24, 0.15, 8, PX, YC + 0.02, PZ, T.trim); return; }
  // dans le fronton, le consul de l'Antiquité, en marbre et en or ; l'horloge ; les lettres
  vane(at(G, 0, yp + 0.012, 0.208, -0.5), 0, 0, 0, 0.62, GOLD); for (const s of [-1, 1]) for (const [x, h] of [[0.1, 0.05], [0.15, 0.034], [0.2, 0.022]]) G.plate(0.024, h, 0.008, s * x, yp + 0.008, 0.204, WHITE, false, s * 0.25);
  neonWord(sign(G), 'SENAT', 0, ye + 0.012, 0.212, 0.5, T.letters ?? 0x8a5a1c, T.letters ?? 0x8a5a1c, T.letters ? 'neon' : false); { const s = [-1, 1]; for (const e of s) { G.shell('b', 0.026, 0.05, 0.026, e * 0.31, yp + 0.02, 0.215, WHITE); G.ball(0.014, e * 0.31, yp + 0.078, 0.215, WHITE); } }
  // les façades : fenêtres, pilastres, bandeau, descentes
  for (let s = 0; s < 4; s++) {
    const [g, w] = front(f, s), xs = s === 0 ? [-0.575, -0.405, 0.405, 0.575] : s === 2 ? [-0.53, -0.32, -0.11, 0.11, 0.32, 0.53] : [-0.13, 0.13]; if (s === 1) continue;
    for (const x of xs) { if (s !== 2 || Math.abs(x) > 0.12) sash(g, x, 0.085, 0.075, 0.115, T.trim, T.glass, s === 2); sash(g, x, 0.27, 0.075, 0.13, T.trim, T.glass, s === 2); if (!s) facet(g, [[x - 0.06, 0.408, 0.004], [x + 0.06, 0.408, 0.004], [x, 0.435, 0.004]], T.trim); }
    g.shell('rlbd', w * 2, 0.02, 0.018, 0, 0.225, 0.004, T.trim); for (const x of s === 0 ? [-0.65, -0.49, -0.33, 0.33, 0.49, 0.65] : s === 2 ? [-0.64, -0.215, 0.215, 0.64] : [-0.23, 0, 0.23]) g.shell('tbd', 0.03, 0.4, 0.012, x, 0.05, 0.004, T.trim);
  }
  { const [b] = front(f, 2); b.plate(0.13, 0.17, 0.01, 0, 0, 0.003, NAVY); b.plate(0.17, 0.02, 0.05, 0, 0.175, 0.01, T.trim); }
  // la balustrade et ses vases
  for (const s of [0, 2, 3]) { const [g, w] = front(f, s); g.shell('b', w * 2 + 0.02, 0.014, 0.026, 0, YC + 0.058, -0.012, T.trim); for (let k = 0, n2 = Math.round(w * 13); k <= n2; k++) { const x = -w + 0.012 + (k * (w * 2 - 0.024)) / n2; if (s === 0 && Math.abs(x) < 0.2) continue; g.shell('tbd', 0.022, 0.04, 0.014, x, YC + 0.02, -0.012, WHITE); } }
  for (const x of [-0.62, -0.38, 0.38, 0.6]) { G.shell('b', 0.04, 0.07, 0.04, x, YC + 0.02, -0.014, T.trim); G.wall(0.026, 0.012, 0.03, 6, x, YC + 0.09, -0.014, WHITE); G.add(new THREE.OctahedronGeometry(0.028, 0), x, YC + 0.135, -0.014, 0x7aa858); }
  if (!drum) return;
  f.wall(0.24, 0.24, YD - YC, 16, PX, YC, PZ, T.st); f.wall(0.275, 0.275, 0.03, 16, PX, YC + 0.02, PZ, T.trim); f.cyl(0.285, 0.27, 0.026, 16, PX, YD - 0.02, PZ, T.trim);
  for (let k = 0; k < 12; k++) { const r = ((k + 0.5) * PI) / 6, g = f.sub(PX + Math.sin(r) * 0.24, PZ + Math.cos(r) * 0.24, r); g.shell('tbd', 0.026, 0.1, 0.024, 0, YC + 0.045, 0.01, WHITE); const h = f.sub(PX + Math.sin(r + 0.262) * 0.236, PZ + Math.cos(r + 0.262) * 0.236, r + 0.262); h.shell('rltbd', 0.05, 0.074, 0.004, 0, YC + 0.054, 0.004, T.glass, true); }
}
/** Un point de la coupole : `a` autour (0 vers la rue), `t` du bas (0) au sommet (1) */
const cap = (a: number, t: number, k = 1): V3 => [PX + Math.sin(a) * RD * k * Math.cos((t * PI) / 2), YD + Math.sin((t * PI) / 2) * RD * 1.16 * k, PZ + Math.cos(a) * RD * k * Math.cos((t * PI) / 2)];
/** Le lanternon de la coupole, à la hauteur `y`, et le drapeau du village */
function finial(K: ModelKit | null, f: Lean, y: number, T: Stone, top: number) {
  f.wall(0.045, 0.05, 0.075, 8, PX, y, PZ, T.trim); f.wall(0.04, 0.046, 0.05, 8, PX, y + 0.012, PZ, GLOW, true); f.cyl(0.056, 0.056, 0.012, 8, PX, y + 0.07, PZ, T.trim); f.wall(0, 0.052, 0.07, 8, PX, y + 0.082, PZ, top); f.wall(0.004, 0.005, 0.22, 4, PX, y + 0.14, PZ, IRON); f.ball(0.012, PX, y + 0.36, PZ, GOLD);
  if (!K) return; const piv = f.w(PX, y, PZ), g = f.on(K.sway(piv, [0, 1, 0], 0.4, 1.1), piv); g.box(0.12, 0.075, 0.004, PX + 0.064, y + 0.27, PZ, TEAM_FLAG);
}
/** Parterre à la française : la pelouse, son buis, ses fleurs */
function parterre(f: Lean, x: number, z: number, w: number, d: number, bloom: number, far = false) {
  f.box(w, 0.006, d, x, -0.004, z, 0x8cc070); for (const s of [-1, 1]) { f.shell('b', w, 0.04, 0.03, x, 0, z + (s * (d - 0.03)) / 2, 0x5f9a4e); if (!far) f.shell('b', 0.03, 0.04, d - 0.06, x + (s * (w - 0.03)) / 2, 0, z, 0x689f54); }
  f.shell('b', w - 0.12, 0.022, d * 0.34, x, 0, z, bloom); if (!far) for (let k = 0; k < 7; k++) f.add(new THREE.OctahedronGeometry(0.015, 0), x - w / 2 + 0.09 + (k * (w - 0.18)) / 6, 0.03, z + (H(k, 5) - 0.5) * d * 0.2, k % 2 ? WHITE : dk(bloom, 1.15));
}
/** Le bassin rond, sa vasque et ses jets */
function fountain(f: Lean, x: number, z: number, r: number, rim: number, far = false) {
  f.add(sector(r - 0.022, r, 0, 0.05, 0, PI * 2, far ? 8 : 16, 'toi'), x, 0, z, rim); f.p.water(discWater(r - 0.02, far ? 8 : 16, 0), f.X(x, z), f.base + 0.036, f.Z(x, z), WATER); if (far) { f.wall(0.02, 0.03, 0.14, 4, x, 0.03, z, 0xd8f2ff); return; }
  f.wall(0.016, 0.026, 0.07, 6, x, 0.03, z, rim); f.wall(0.055, 0.016, 0.02, 9, x, 0.1, z, rim); f.p.water(discWater(0.05, 9, 0), f.X(x, z), f.base + 0.118, f.Z(x, z), WATER);
  for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + 0.3, g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(Math.sin(a) * 0.05, 0.26, Math.cos(a) * 0.05), new THREE.Vector3(Math.sin(a) * r * 0.66, 0.038, Math.cos(a) * r * 0.66)), 5, 0.005, 3); f.p.water(fallWater(g, 0.2, 0.036), f.X(x, z), f.base, f.Z(x, z), 0xd8f2ff); }
  f.p.water(splashWater(0.03, 6), f.X(x, z), f.base + 0.121, f.Z(x, z), 0xd8f2ff);
}

// ---------- Âge industriel : les feuilles d'or ----------

/** Sénateur en redingote : gilet blanc, écharpe, haut-de-forme */
function frock(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { coat?: number; sash?: number } = {}) {
  const g = folk(K, f, x, z, ry, o.coat ?? 0x33343e, { legs: 0x5a5a64, hat: 'top', hatColor: 0x22222a, ...o }), y = (o.y ?? 0) + (o.sit ? 0.012 : 0.07);
  g.plate(0.02, 0.05, 0.003, 0, y + 0.016, 0.018, WHITE); g.shell('b', 0.057, 0.012, 0.037, 0, y + 0.008, 0, o.sash ?? 0xb8343a); return g;
}
/** Filet à papillons au bout de sa canne, tenu en `a` ; la poche pend du côté `s` */
function net(h: Lean, a: V3, s: number, c: number) {
  const e: V3 = [a[0] + s * 0.035, a[1] + 0.13, a[2] + 0.07], y = e[1] + 0.044; h.tube(a, e, 0.0045, 0xc89a5a, false, 4); h.add(new THREE.TorusGeometry(0.046, 0.0045, 3, 7), e[0], y, e[2], 0x8a5a2a);
  const bag = () => new THREE.ConeGeometry(0.045, 0.12, 8, 1, true).rotateX(-PI / 2 - 0.35); h.add(bag(), e[0], y - 0.02, e[2] - 0.056, c); const b = bag(), ix = b.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } h.add(b, e[0], y - 0.02, e[2] - 0.056, dk(c, 0.72));
}
/** Les feuilles d'or dans le vent : une volute qui descend de la coupole vers le jardin. Une sur trois luit le soir */
function goldLeaves(g: Lean, n: number) {
  const c = new THREE.CatmullRomCurve3([[0.02, 0.9, -0.24], [0.2, 1.04, -0.12], [0.36, 0.98, 0.1], [0.3, 0.84, 0.34], [-0.06, 0.72, 0.46], [-0.46, 0.64, 0.42], [-0.66, 0.54, 0.3], [-0.5, 0.44, 0.34], [-0.1, 0.38, 0.46], [0.22, 0.3, 0.58], [0.44, 0.2, 0.78]].map((q) => new THREE.Vector3(...(q as V3))));
  for (let i = 0; i < n; i++) {
    const t = c.getPoint((i + 0.3) / n), s = 0.015 + H(i, 3) * 0.011, w = 0.035 + 0.06 * (i / n), m = new THREE.PlaneGeometry(s * 2, s * 1.7).rotateX(H(i, 4) * 3).rotateY(H(i, 5) * 6), x = t.x + (H(i, 6) - 0.5) * w, y = t.y + (H(i, 7) - 0.5) * w, z = t.z + (H(i, 8) - 0.5) * w, lit = i % 3 === 0;
    g.add(m, x, y, z, dk(GOLD, 0.95 + H(i, 9) * 0.15), lit); g.add(m.clone().rotateX(PI), x, y, z, 0xffdc7a, lit);
  }
}
/** Guérite rayée et son garde, au garde-à-vous quoi qu'il arrive */
function sentry(K: ModelKit, f: Lean, x: number, z: number, c: number) {
  f.shell('bf', 0.1, 0.21, 0.09, x, 0, z, WHITE); for (const y of [0.03, 0.09, 0.15]) f.shell('tbf', 0.103, 0.03, 0.093, x, y, z, c); f.shell('rltbd', 0.08, 0.19, 0.002, x, 0, z + 0.018, 0x3a3a44); f.sub(x, z, PI / 4).wall(0, 0.09, 0.07, 4, 0, 0.21, 0, c); f.ball(0.012, x, 0.288, z, GOLD);
  const g = folk(K, f, x, z + 0.075, 0, NAVY, { legs: 0xb8343a, hat: 'cap', hatColor: NAVY }); g.shell('b', 0.057, 0.008, 0.037, 0, 0.085, 0, WHITE); g.tube([0.044, 0.05, 0.012], [0.044, 0.23, 0.012], 0.0045, 0x5a4636, false, 4); return g;
}
/** La coupole qu'on redore : l'or à droite, la vieille ardoise à gauche */
function gilded(f: Lean, OLD: number, seg: number, rows: number) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = (i / seg) * PI * 2, b = ((i + 1) / seg) * PI * 2, m = (a + b) / 2, d = Math.sin(m - 0.42) + (seg > 10 ? (H(i, j + 3) - 0.5) * 0.24 : 0), gold = d > 0.04, q = [cap(a, j / rows), cap(b, j / rows), cap(b, (j + 1) / rows), cap(a, (j + 1) / rows)]; facet(f, j === rows - 1 ? q.slice(0, 3) : q, gold ? dk(GOLD, (i + j) % 2 ? 1.02 : 0.92) : dk(OLD, 0.9 + H(i * 3 + j, 12) * 0.2)); }
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T: Stone = { st: [0xe9dcc2, 0xe8cdb0, 0xd6d4cc][v], trim: [0xf8f0de, 0xf6e8d4, 0xeeece6][v], glass: 0xf4cf86, roof: [0x7c8ea0, 0x8a8478, 0x6f8a86][v] }, OLD = [0x7f98a0, 0x8a9a80, 0x7a86a0][v], PAV = [0xe6d8b8, 0xe2ceb0, 0xd8d2c4][v], BL = [[0xe88aa4, 0xf2c84b], [0xd8584a, 0xf2ead8], [0xb088d8, 0xf0a040]][v];
  // l'allée de gravier, les parterres, le bassin
  f.box(0.34, 0.004, 0.96, PX, -0.008, 0.5, PAV); f.box(1.5, 0.004, 0.1, -0.1, -0.0085, 0.16, PAV); f.cyl(0.24, 0.24, 0.004, 14, PX, -0.007, 0.52, PAV);
  parterre(f, PX - 0.43, 0.5, 0.42, 0.52, BL[0]); parterre(f, PX + 0.5, 0.5, 0.42, 0.52, BL[1]); fountain(f, PX, 0.52, 0.15, T.trim);
  palace(f, T); belfry(f, { st: T.st, trim: T.trim, roof: T.roof, lit: 0xf4cf86, vane: GOLD });
  gilded(f, OLD, 18, 6); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2 + 0.07; for (let j = 0; j < 3; j++) f.tube(cap(a, j / 3.4, 1.005), cap(a, (j + 1) / 3.4, 1.005), 0.0055, Math.sin(a - 0.42) > 0 ? dk(GOLD, 0.84) : dk(OLD, 0.8), false, 3); }
  finial(K, f, YD + RD * 1.16 - 0.01, T, GOLD);
  // l'échafaudage du doreur, à la limite de l'or : deux planchers, l'échelle, les pots ; le livre d'or s'est ouvert au vent
  {
    const g = f.sub(PX + 0.13, PZ + 0.33, 0.42), W = 0xb08a5c; for (const x of [-0.1, 0.1]) for (const z of [-0.035, 0.05]) g.shell('tb', 0.01, 0.43, 0.01, x, YC + 0.02, z, W); for (const y of [0.62, 0.79]) { g.shell('', 0.24, 0.01, 0.11, 0, y, 0.006, dk(W, 1.12)); g.shell('tb', 0.21, 0.008, 0.008, 0, y + 0.085, 0.05, W); }
    ladder(p, g.w(-0.07, YC + 0.03, 0.1), g.w(-0.07, 0.8, 0.06), 7, W); const a = folk(K, g, 0.03, 0.012, PI, WHITE, { y: 0.8, legs: 0x6a7a8a, hat: 'cap', hatColor: 0xe8dcc0, L: [-0.03, 0.2, 0.06], R: [0.03, 0.24, 0.06], work: { s: 1, amp: 0.3, freq: 1.3, tool: (h, q) => { h.tube(q, [q[0], q[1] + 0.04, q[2] + 0.03], 0.004, C.wood, false, 3); h.box(0.022, 0.02, 0.012, q[0], q[1] + 0.036, q[2] + 0.03, GOLD); } } }); void a;
    folk(K, g, -0.02, 0.024, 0.5, WHITE, { y: 0.63, legs: 0x5a5a64, bald: true, L: [-0.06, 0.24, 0.03], R: [0.06, 0.25, 0.03] }); g.shell('b', 0.06, 0.012, 0.045, 0.075, 0.63, 0.02, 0x8a3a30); g.shell('b', 0.05, 0.005, 0.038, 0.075, 0.642, 0.02, GOLD); g.wall(0.018, 0.015, 0.03, 6, 0.08, 0.8, 0.03, GOLD);
  }
  { const piv = f.w(PX + 0.1, 0.5, 0.1); goldLeaves(f.on(K.sway(piv, [0, 1, 0], 0.07, 0.35), piv), 46); }
  // les sénateurs et leurs filets ; celui qui est tombé dans le massif ; celui qui a pris une feuille sous son chapeau
  const NET = 0xf4f0e2, chase = (x: number, z: number, ry: number, s: number, ph: number, o: FolkO & { coat?: number } = {}) => frock(K, f, x, z, ry, { step: 0.034, L: [-0.05, 0.2, 0.03], R: [0.045, 0.22, 0.05], beard: H(Math.round(x * 90), 2) > 0.4 ? [0xe0dcd2, 0.03] : undefined, work: { s: 1, amp: 0.5, freq: 1.5, phase: ph, tool: (h, a) => net(h, a, s, NET) }, ...o });
  chase(0.44, 0.2, 0.2, 1, 0, { coat: 0x5a4a3a }); chase(-0.02, 0.28, 0.9, 1, 1.3); chase(-0.86, 0.14, 0.5, -1, 2.2, { coat: 0x3a4a5a }); chase(0.1, 0.84, 1.2, 1, 0.7, { coat: 0x4a3a4a });
  { const g = f.sub(-0.7, 0.56, 0.6); g.shell('b', 0.06, 0.04, 0.1, 0, 0.03, 0, 0x33343e); g.shell('b', 0.034, 0.034, 0.034, 0, 0.035, 0.07, 0xf0c8a4); g.shell('b', 0.036, 0.02, 0.03, 0, 0.055, 0.066, 0xd8d4cc); for (const s of [-1, 1]) { g.tube([s * 0.016, 0.045, -0.05], [s * 0.026, 0.09, -0.11], 0.012, 0x5a5a64, false, 4); g.shell('b', 0.022, 0.02, 0.034, s * 0.027, 0.085, -0.115, INK); g.tube([s * 0.034, 0.05, 0.03], [s * 0.045, 0.03, 0.12], 0.011, 0x33343e, false, 4); } net(at(g, 0.05, 0.02, 0.1, 0.4), [0, 0, 0], 1, NET); g.cup(0.021, 0.02, 0.045, 7, -0.09, 0, 0.12, 0x22222a); g.cyl(0.032, 0.032, 0.005, 7, -0.09, 0.0, 0.12, 0x22222a); }
  // la grille aux pointes dorées, les deux gardes, dont un a pris une feuille sur le nez
  for (let i = 0; i < 27; i++) { const x = -0.95 + i * 0.068; if (x > PX - 0.32 && x < PX + 0.32) continue; f.shell('tbrld', 0.009, 0.15, 0.008, x, 0.01, 0.95, INK); f.shell('tbrlf', 0.009, 0.15, 0.008, x, 0.01, 0.95, INK); f.add(new THREE.ConeGeometry(0.009, 0.026, 3, 1, true), x, 0.172, 0.95, GOLD); }
  for (const [a, b] of [[-0.97, PX - 0.32], [PX + 0.32, 0.85]]) for (const y of [0.03, 0.135]) f.shell('rl', b - a, 0.009, 0.012, (a + b) / 2, y, 0.95, INK); for (const x of [-0.98, PX - 0.3, PX + 0.3, 0.86]) { f.shell('b', 0.05, 0.21, 0.05, x, 0, 0.95, T.trim); f.shell('', 0.064, 0.014, 0.064, x, 0.21, 0.95, WHITE); f.ball(0.022, x, 0.244, 0.95, GOLD); }
  sentry(K, f, PX - 0.2, 0.9, 0x3a5a9a); { const g = sentry(K, f, PX + 0.2, 0.9, 0xb8343a); g.shell('rltbd', 0.026, 0.026, 0.002, 0.002, 0.142, 0.019, GOLD, false, 0.4); }
  // l'étai de fonte du beffroi, ses rivets, et le sergent de ville qui pousse encore
  { const a: V3 = [0.99, 0, -0.42], b: V3 = [flank(0.7), 0.7, -0.42]; for (const z of [-0.06, 0.06]) f.tube([a[0], a[1], a[2] + z], [b[0], b[1], b[2] + z], 0.013, 0x4a5a5a, false, 5); for (let k = 0; k < 4; k++) { const t = [0.12, 0.36, 0.6, 0.84][k], u = Math.min(1, t + 0.2), X = (q: number): V3 => [a[0] + (b[0] - a[0]) * q, 0.7 * q, a[2]]; const m = X(t), n = X(u); f.tube([m[0], m[1], m[2] - 0.06], [n[0], n[1], n[2] + 0.06], 0.007, 0x5f7070, false, 3); f.tube([m[0], m[1], m[2] + 0.06], [n[0], n[1], n[2] - 0.06], 0.007, 0x5f7070, false, 3); } f.box(0.08, 0.05, 0.2, 0.97, 0, -0.42, dk(T.st, 0.8)); f.shell('', 0.02, 0.13, 0.17, b[0] + 0.005, 0.63, b[2], 0x4a5a5a, false, -LEAN); }
  pusher(K, f, 0.83, -0.24, -PI / 2 - 0.35, NAVY, { hat: 'cap', hatColor: NAVY, legs: NAVY, beard: [0x8a5a30, 0.012, 0.036] });
  // les réverbères, le jardin privé derrière : buis en cône, banc, allée ; les tilleuls
  for (const [x, z] of [[PX - 0.2, 0.2], [PX + 0.2, 0.2], [0.8, 0.2]]) lampPost(f, x, z, 0.27, 0x3c4a44, 0xffe2a0);
  for (const x of [-0.82, -0.56, 0.02, 0.28]) { f.wall(0.01, 0.012, 0.04, 4, x, 0, -0.84, C.darkwood); f.wall(0, 0.055, 0.2, 6, x, 0.03, -0.84, 0x5a8f4e); } f.box(0.9, 0.004, 0.09, PX, -0.007, -0.93, PAV); f.shell('', 0.2, 0.012, 0.05, PX, 0.05, -0.8, 0x4a7a58); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.05, 0.05, PX + s * 0.08, 0, -0.8, INK);
  tree(f, 0.84, 0.62, 1.45, 0x86b060); tree(f, -0.93, -0.72, 1.3, 0x7aa858);
  if (K.far) { const q = new Lean(K.far()); f3(q, T, OLD, PAV, BL); }
}
function f3(f: Lean, T: Stone, OLD: number, PAV: number, BL: number[]) {
  f.box(0.34, 0.004, 0.96, PX, -0.008, 0.5, PAV); parterre(f, PX - 0.43, 0.5, 0.42, 0.52, BL[0], true); parterre(f, PX + 0.5, 0.5, 0.42, 0.52, BL[1], true); fountain(f, PX, 0.52, 0.15, T.trim, true); palace(f, T, true); belfry(f, { st: T.st, trim: T.trim, roof: T.roof, lit: 0xf4cf86, vane: GOLD }, true);
  gilded(f, OLD, 10, 4); finial(null, f, YD + RD * 1.16 - 0.01, T, GOLD); for (const [a, b] of [[-0.97, PX - 0.32], [PX + 0.32, 0.85]]) f.shell('rlb', b - a, 0.1, 0.01, (a + b) / 2, 0.02, 0.95, INK); for (const [s, c] of [[-1, 0x3a5a9a], [1, 0xb8343a]]) f.shell('b', 0.1, 0.27, 0.09, PX + s * 0.2, 0, 0.9, c);
  for (const [x, z, c] of [[0.44, 0.2, 0x5a4a3a], [-0.02, 0.28, 0x33343e], [-0.86, 0.14, 0x3a4a5a], [0.1, 0.84, 0x4a3a4a], [0.8, -0.25, NAVY]] as const) blob(f, x, z, 0.04, c); f.tube([0.99, 0, -0.42], [flank(0.7), 0.7, -0.42], 0.03, 0x4a5a5a, false, 3);
  for (const [x, z] of [[0.84, 0.62], [-0.87, -0.72]]) { f.wall(0.02, 0.03, 0.24, 3, x, 0, z, C.darkwood); f.ball(0.15, x, 0.33, z, 0x86b060, false, 1, 1, 1); } { const g = f.sub(PX + 0.13, PZ + 0.33, 0.42); g.box(0.24, 0.02, 0.1, 0, 0.62, 0, 0xb08a5c); g.box(0.24, 0.02, 0.1, 0, 0.79, 0, 0xb08a5c); blob(g, 0.03, 0.01, 0.81, WHITE); }
}
// ---------- Époque moderne : la coupole de verre ----------

const RG = 0.38, HG = 0.54, YG = 0.62, TA = 0.9, TURN = PI * 2.4, CLIMB = 0.27;
/** Rayon de la verrière à la hauteur `h` au-dessus de son plancher */
const shellR = (h: number) => RG * Math.sqrt(Math.max(0, 1 - (h / HG) ** 2));
const onGlass = (a: number, t: number, k = 1): V3 => { const e = t * 1.42, r = RG * Math.cos(e) * k; return [PX + Math.sin(a) * r, YG + HG * Math.sin(e) * k, PZ + Math.cos(a) * r]; };
/** Un point de la rampe : `t` de l'entrée (0) à la terrasse (1), au rayon voulu */
const ramp = (t: number, r: number, dy = 0): V3 => { const a = TA + t * TURN; return [PX + Math.sin(a) * r, YG + 0.012 + CLIMB * t + dy, PZ + Math.cos(a) * r]; };
const rampOut = (t: number) => shellR(CLIMB * t + 0.04) - 0.012;
/** La verrière (on n'en dessine que le fond, vu de l'intérieur), sa charpente blanche, la rampe en spirale */
function glassDome(f: Lean, T: Stone, SKY: number[], far = false) {
  const seg = far ? 8 : 15, rows = far ? 3 : 5, n = far ? 12 : 24, WH = 0xf4f7f8;
  f.wall(RG + 0.012, 0.22, 0.13, far ? 8 : 20, PX, YG - 0.13, PZ, T.trim); f.wall(RG + 0.016, RG + 0.016, 0.026, far ? 8 : 20, PX, YG - 0.004, PZ, WH); f.add(new THREE.CircleGeometry(RG + 0.01, far ? 8 : 20).rotateX(-PI / 2), PX, YG + 0.006, PZ, 0x9a3040);
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = (i / seg) * PI * 2, b = ((i + 1) / seg) * PI * 2; facet(f, [onGlass(b, j / rows, 0.985), onGlass(a, j / rows, 0.985), onGlass(a, (j + 1) / rows, 0.985), onGlass(b, (j + 1) / rows, 0.985)], SKY[(i + j) % 3], true); }
  const ribs = far ? 6 : 10, cut = far ? 2 : 4; for (let i = 0; i < ribs; i++) { const a = ((i + 0.5) / ribs) * PI * 2; for (let j = 0; j < cut; j++) f.tube(onGlass(a, j / cut), onGlass(a, (j + 1) / cut), 0.0065, WH, false, 3); }
  if (!far) for (const t of [0.34, 0.68]) { const q = onGlass(0, t); f.add(new THREE.TorusGeometry(q[2] - PZ, 0.005, 3, 15).rotateX(PI / 2), PX, q[1], PZ, WH); }
  f.cyl(0.075, 0.075, 0.02, far ? 6 : 12, PX, onGlass(0, 1)[1] - 0.008, PZ, WH);
  for (let i = 0; i < n; i++) {
    const t = i / n, u = (i + 1) / n, a = rampOut(t), b = rampOut(u), w = 0.088, c = i % 2 ? 0xe4e0d6 : 0xeeeae0;
    facet(f, [ramp(t, a - w), ramp(t, a), ramp(u, b), ramp(u, b - w)], c); facet(f, [ramp(t, a, -0.014), ramp(u, b, -0.014), ramp(u, b, 0.034), ramp(t, a, 0.034)], 0xf2b84a);
    if (far) continue; facet(f, [ramp(u, b - w, -0.012), ramp(t, a - w, -0.012), ramp(t, a - w, 0.034), ramp(u, b - w, 0.034)], 0xf6c868); facet(f, [ramp(t, a, -0.012), ramp(t, a - w, -0.012), ramp(u, b - w, -0.012), ramp(u, b, -0.012)], dk(c, 0.82));
  }
}
/** Un visiteur sur la rampe, tourné vers le bas de la salle ; `note` : la note qu'il donne à l'orateur */
function onRamp(K: ModelKit, f: Lean, t: number, body: number, o: FolkO & { note?: string } = {}) {
  const [x, y, z] = ramp(t, rampOut(t) - 0.05), a = TA + t * TURN, g = at(f, x, y, z, a + PI, 0.86);
  folk({ ...K, fan: undefined }, g, 0, 0, 0, body, o.note ? { L: [-0.035, 0.185, 0.045], R: [0.035, 0.185, 0.045], ...o } : o); if (!o.note) return;
  g.shell('b', 0.1, 0.075, 0.008, 0, 0.18, 0.05, WHITE); const s = sign(g), c = +o.note > 5 ? 0x2f8a4a : 0xc23a30; neonWord(s, o.note, 0, 0.192, 0.054, 0.6, c, c, false);
}
/** La pelleteuse garée contre le beffroi depuis des années : elle le tient, on n'ose plus la bouger */
function digger(f: Lean, c: number, far = false) {
  const g = f.sub(0.87, 0.02), D = 0x3a3a40; for (const s of [-1, 1]) { g.box(0.055, 0.06, 0.3, s * 0.075, 0, 0, D); if (!far) for (let k = 0; k < 4; k++) g.shell('b', 0.06, 0.008, 0.028, s * 0.075, 0.057, -0.11 + k * 0.073, 0x55555c); }
  g.shell('b', 0.2, 0.085, 0.24, 0, 0.066, 0.02, c); g.shell('b', 0.17, 0.05, 0.08, 0, 0.15, 0.1, dk(c, 0.9)); g.shell('b', 0.09, 0.13, 0.12, 0.05, 0.15, -0.03, c); g.shell('rltbd', 0.07, 0.08, 0.004, 0.05, 0.18, 0.031, 0xbfe0ea, true); g.shell('ltbfd', 0.004, 0.08, 0.09, 0.096, 0.18, -0.03, 0xbfe0ea, true);
  // la flèche, le balancier, le godet à plat contre la pierre
  const [a, b, d]: V3[] = [[-0.045, 0.14, -0.08], [0.0, 0.66, -0.2], [-0.055, 0.6, -0.42]]; g.tube(a, b, 0.024, c, false, 4); g.tube(b, d, 0.02, dk(c, 0.92), false, 4); g.box(0.035, 0.15, 0.17, d[0] - 0.012, 0.54, d[2], D, false, -LEAN); if (far) return;
  g.tube([-0.045, 0.2, -0.12], [-0.03, 0.42, -0.2], 0.011, 0xc8ccd2, false, 4); for (let k = 0; k < 5; k++) g.box(0.02, 0.03, 0.02, d[0] - 0.012, 0.52, d[2] - 0.068 + k * 0.034, 0xb8bcc4, false, -LEAN);
  // le liseron a pris la flèche, les pâquerettes les chenilles ; un nid sur la cabine
  for (let k = 0; k < 9; k++) { const t = k / 9, r = k * 1.9; g.add(new THREE.OctahedronGeometry(0.022, 0), a[0] + (b[0] - a[0]) * t + Math.cos(r) * 0.022, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.sin(r) * 0.022, k % 3 ? 0x6aa850 : 0xf0e8f4); }
  g.wall(0.035, 0.022, 0.024, 7, 0.05, 0.28, -0.03, 0x8a6a42); g.ball(0.016, 0.05, 0.304, -0.03, 0x5a6a80); for (let k = 0; k < 5; k++) tuft(f, 0.76 + H(k, 21) * 0.2, 0.2 + H(k, 22) * 0.1, k);
}
/** La voiture officielle : le consul de retour, la tête par le toit ouvrant */
function limousine(K: ModelKit, f: Lean, x: number, z: number, ry: number, coat: number, far = false) {
  const g = f.sub(x, z, ry), B = 0x26262e; g.shell('b', 0.46, 0.055, 0.15, 0, 0.026, 0, B); g.shell('b', 0.27, 0.05, 0.13, -0.02, 0.08, 0, B);
  for (const s of [0, PI]) { const q = g.sub(0, 0, s); q.shell('rltbd', 0.24, 0.032, 0.003, s ? 0.02 : -0.02, 0.088, 0.066, 0xf4d890, true); if (far) continue; q.shell('rltbd', 0.012, 0.034, 0.003, 0, 0.087, 0.068, B); for (const e of [-0.15, 0.15]) { q.add(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 8, 1, true).rotateX(PI / 2), e, 0.032, 0.07, 0x18181c); q.add(new THREE.CircleGeometry(0.032, 8), e, 0.032, 0.08, 0x18181c); q.add(new THREE.CircleGeometry(0.017, 6), e, 0.032, 0.082, 0xd0d4da); } }
  if (!far) { for (const s of [-1, 1]) { g.shell('ltbfd', 0.003, 0.018, 0.03, 0.231, 0.05, s * 0.05, 0xfff0c0, true); g.tube([0.2, 0.08, s * 0.068], [0.2, 0.15, s * 0.068], 0.003, 0xc8ccd2, false, 3); g.box(0.04, 0.026, 0.003, 0.178, 0.122, s * 0.068, TEAM_FLAG); } }
  // l'encolure, la tête, l'écharpe et la couronne
  g.add(new THREE.BoxGeometry(0.052, 0.13, 0.045), 0.012, 0.17, 0, coat, false, -0.3); g.box(0.1, 0.042, 0.042, 0.066, 0.215, 0, coat, false, -0.3); g.box(0.03, 0.034, 0.038, 0.116, 0.196, 0, dk(coat, 0.75), false, -0.3); g.box(0.016, 0.12, 0.018, -0.018, 0.13, 0, 0x2a2018, false, -0.3);
  if (far) return; for (const s of [-1, 1]) { g.box(0.009, 0.03, 0.009, 0.034, 0.25, s * 0.014, coat); g.box(0.012, 0.01, 0.002, 0.066, 0.232, s * 0.0225, 0x1c1c20); } g.box(0.058, 0.014, 0.052, 0.006, 0.142, 0, 0xb8343a, false, -0.3); for (let k = 0; k < 5; k++) g.box(0.016, 0.01, 0.012, 0.03 + (k % 2) * 0.004, 0.246 - Math.abs(k - 2) * 0.004, (k - 2) * 0.013, 0x4f9a4a);
  void K;
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T: Stone = { st: [0xe6dcc6, 0xe2cdb2, 0xd4d4d0][v], trim: [0xf8f2e4, 0xf6ead8, 0xeeeeea][v], glass: 0xf6d898, roof: [0x8fa4ae, 0x9a9488, 0x7f9a98][v] }, SKY = [[0xdcf6ff, 0xf0fcff, 0xccf0fc], [0xdcfaf0, 0xf0fff8, 0xccf4e6], [0xdce8ff, 0xeef4ff, 0xccdcfc]][v], PAV = [0xdcdad2, 0xe0d6c8, 0xd2d6da][v], CAR = [0xf2b63a, 0xe8843a, 0xf2c83a][v];
  // le parvis de dalles, les deux pelouses, le bassin à sa place
  f.box(1.5, 0.004, 0.92, -0.18, -0.009, 0.46, PAV); for (let k = 0; k < 4; k++) f.box(1.5, 0.003, 0.012, -0.18, -0.0065, 0.16 + k * 0.21, dk(PAV, 0.86)); fountain(f, PX, 0.44, 0.15, T.trim);
  for (const [x, w, c] of [[PX - 0.43, 0.38, 0xd84a5a], [PX + 0.46, 0.34, 0xf2c84b]]) { f.box(w, 0.014, 0.3, x, -0.004, 0.42, 0x86bf68); f.shell('b', w - 0.1, 0.03, 0.07, x, 0.01, 0.34, c); f.shell('b', w + 0.02, 0.022, 0.02, x, -0.002, 0.58, T.trim); }
  palace(f, T, false, false); belfry(f, { st: T.st, trim: T.trim, roof: T.roof, lit: 0xf6d898, vane: GOLD }); glassDome(f, T, SKY);
  // la séance, au fond : l'orateur s'enflamme, un collègue dort, un autre lit, une autre applaudit
  { const g = at(f, PX, YG + 0.008, PZ, 0.62, 0.86); g.shell('b', 0.11, 0.075, 0.05, 0, 0, 0.1, 0x7a4a30); folk({ ...K, fan: undefined }, g, 0, 0.045, 0, 0x2f3a5a, { y: 0.02, L: [-0.07, 0.25, 0.02], R: [0.07, 0.26, 0.03], hair: 0xd8d4cc }); g.shell('b', 0.3, 0.05, 0.03, 0, 0, -0.055, 0x7a4a30); const q = { ...K, fan: undefined };
    folk(q, g, -0.11, -0.1, 0.2, 0x8a3a4a, { sit: true, y: 0.05, long: true, L: [-0.012, 0.13, 0.05], R: [0.012, 0.13, 0.05] }); folk(q, g, 0, -0.1, 0, 0x4a5a4a, { sit: true, y: 0.05, bald: true, beard: [0xe0dcd2, 0.04] }); folk(q, g, 0.11, -0.1, -0.2, 0x4a4a5a, { sit: true, y: 0.05, L: [-0.03, 0.11, 0.06], R: [0.03, 0.11, 0.06] }); g.shell('b', 0.08, 0.06, 0.004, 0.11, 0.13, -0.03, WHITE); }
  // le public monte la rampe et donne des notes
  onRamp(K, f, 0.3, 0xe0903a, { note: '2', long: true }); onRamp(K, f, 0.375, 0x4a8ac0, { note: '9' }); onRamp(K, f, 0.45, 0x6ab07a, { note: '3', hat: 'cap', hatColor: 0xd84a5a }); onRamp(K, f, 0.09, 0xd86a9a, { long: true }); onRamp(K, f, 0.62, 0x8a6ab0, { hat: 'brim', hatColor: 0xe8d8a8 }); onRamp(K, f, 0.86, 0xd84a5a, { long: true, hair: 0xd8a03a });
  finial4(K, f, T);
  digger(f, CAR); { const g = f.sub(0.52, 0.08, -0.5); g.shell('tb', 0.012, 0.13, 0.012, 0, 0, 0, C.darkwood); g.box(0.12, 0.075, 0.01, 0, 0.12, 0, WHITE); g.plate(0.012, 0.036, 0.002, 0, 0.148, 0.007, 0xc23a30); g.plate(0.012, 0.01, 0.002, 0, 0.131, 0.007, 0xc23a30); }
  // les micros se tendent vers le consul ; le chauffeur ; les deux gardes, lunettes noires
  limousine(K, f, 0.2, 0.84, 0.0, 0x8a5230); folk(K, f, 0.52, 0.72, 2.6, 0x3a3a44, { hat: 'cap', hatColor: 0x26262e, L: [-0.03, 0.09, 0.03] });
  for (const [x, z, ry, c, s] of [[0.42, 0.62, 2.95, 0xd86a4a, 1], [0.14, 0.65, 0.3, 0x4a8a9a, 0]] as const) folk(K, f, x, z, s ? -0.7 : ry, c, { long: !!s, hair: s ? 0xc87a3a : undefined, L: [-0.03, 0.1, 0.03], R: [0.03, 0.2, 0.1], work: { s: 1, amp: 0.08, freq: 0.9, phase: x * 9, tool: (h, a) => { h.tube(a, [a[0], a[1] + 0.012, a[2] + 0.06], 0.005, INK, false, 4); h.ball(0.014, a[0], a[1] + 0.014, a[2] + 0.066, s ? 0x3a6ad0 : 0xd83a3a); } } });
  { const g = folk(K, f, 0.285, 0.6, 0.1, 0x6a7a5a, { hat: 'cap', hatColor: 0x3a3a44, L: [-0.03, 0.17, 0.05], R: [0.06, 0.17, 0.05] }); g.box(0.045, 0.045, 0.1, 0.04, 0.155, 0.02, 0x2a2a32); g.shell('tbf', 0.03, 0.03, 0.03, 0.04, 0.162, 0.085, 0x5a5a66); g.plate(0.01, 0.01, 0.002, 0.052, 0.186, 0.071, 0xff4a3a, 'neon'); }
  for (const s of [-1, 1]) { const g = folk(K, f, PX + s * 0.2, 0.2, 0, 0x2c2c36, { legs: 0x2c2c36, L: [-0.012, 0.08, 0.03], R: [0.012, 0.08, 0.03] }); g.plate(0.034, 0.012, 0.004, 0, 0.152, 0.017, 0x101014); g.plate(0.008, 0.04, 0.003, 0, 0.09, 0.018, 0xb8343a); }
  // les drapeaux à gauche, le banc et le vélo derrière, les arbres
  for (const [k, c] of [TEAM_FLAG, WHITE, TEAM_FLAG].entries()) { const x = -0.93, z = 0.34 + k * 0.24; f.wall(0.007, 0.009, 0.62, 5, x, 0, z, 0xd8dce0); f.ball(0.011, x, 0.63, z, GOLD); const g = f.sub(x, z, 0.35 + k * 0.12); g.box(0.16, 0.1, 0.004, 0.084, 0.5, 0, c); if (k === 1) g.box(0.16, 0.03, 0.006, 0.084, 0.535, 0, 0x4a9ac4); }
  for (const x of [-0.4]) { f.shell('', 0.2, 0.012, 0.05, x, 0.05, -0.82, 0x9a6a40); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.05, 0.05, x + s * 0.08, 0, -0.82, INK); } f.box(1.1, 0.004, 0.08, PX, -0.007, -0.92, PAV);
  tree(f, -0.92, -0.78, 1.3, 0x7fb45e); tree(f, 0.24, -0.86, 1.2, 0x8aba5c); for (const x of [-0.78, 0.24]) lampPost(f, x, 0.2, 0.26, 0x50555e, 0xffe9b8);
  if (K.far) f4(new Lean(K.far()), K, T, SKY, PAV, CAR);
}
const finial4 = (K: ModelKit | null, f: Lean, T: Stone) => { const y = onGlass(0, 1)[1]; f.wall(0.004, 0.006, 0.26, 4, PX, y, PZ, T.trim); f.ball(0.012, PX, y + 0.265, PZ, GOLD); if (!K) return; const piv = f.w(PX, y, PZ), g = f.on(K.sway(piv, [0, 1, 0], 0.4, 1.1), piv); g.box(0.14, 0.085, 0.004, PX + 0.074, y + 0.165, PZ, TEAM_FLAG); };
function f4(f: Lean, K: ModelKit, T: Stone, SKY: number[], PAV: number, CAR: number) {
  f.box(1.5, 0.004, 0.92, -0.18, -0.009, 0.46, PAV); fountain(f, PX, 0.44, 0.15, T.trim, true); for (const [x, w, c] of [[PX - 0.43, 0.38, 0xd84a5a], [PX + 0.46, 0.34, 0xf2c84b]]) { f.box(w, 0.014, 0.3, x, -0.004, 0.42, 0x86bf68); f.shell('b', w - 0.1, 0.03, 0.07, x, 0.01, 0.34, c); }
  palace(f, T, true, false); belfry(f, { st: T.st, trim: T.trim, roof: T.roof, lit: 0xf6d898, vane: GOLD }, true); glassDome(f, T, SKY, true); finial4(null, f, T); digger(f, CAR, true); limousine(K, f, 0.2, 0.84, 0, 0x8a5230, true);
  for (const [t, c] of [[0.33, 0xe0903a], [0.44, 0x4a8ac0], [0.62, 0x8a6ab0], [0.9, 0xd84a5a]]) { const [x, y, z] = ramp(t, rampOut(t) - 0.045); blob(at(f, x, y, z), 0, 0, 0, c); } blob(at(f, PX, YG, PZ), 0, 0, 0.03, 0x2f3a5a);
  for (const [x, z, c] of [[0.42, 0.62, 0xd86a4a], [0.14, 0.65, 0x4a8a9a], [0.285, 0.6, 0x6a7a5a], [PX - 0.2, 0.2, 0x2c2c36], [PX + 0.2, 0.2, 0x2c2c36]]) blob(f, x, z, 0.04, c); for (let k = 0; k < 3; k++) { f.shell('tb', 0.014, 0.62, 0.014, -0.93, 0, 0.34 + k * 0.24, 0xd8dce0); f.sub(-0.93, 0.34 + k * 0.24, 0.35 + k * 0.12).box(0.16, 0.1, 0.004, 0.084, 0.5, 0, k === 1 ? 0x4a9ac4 : TEAM_FLAG); }
  for (const [x, z] of [[-0.88, -0.78], [0.24, -0.86]]) { f.wall(0.02, 0.03, 0.22, 3, x, 0, z, C.darkwood); f.ball(0.14, x, 0.3, z, 0x7fb45e); }
}

// ---------- Futur : la coupole en fleur, le consul élu ----------

/** Un pétale de la coupole ouverte : `t` du tambour (0) à la pointe (1), `s` d'un bord (-1) à l'autre */
const petal = (a: number, t: number, s: number, k = 0): V3 => { const r = 0.25 + 0.27 * Math.sin(t * 1.9) * 0.98 + 0.03 * t - k, w = s * 0.42 * Math.sqrt(Math.max(0, 1 - t ** 2.4)) * (1 - 0.25 * t) * (0.25 / (0.2 + r * 0.55)), b = a + w; return [PX + Math.sin(b) * r, YD - 0.01 + 0.4 * t ** 1.25 + Math.abs(s) * 0.02, PZ + Math.cos(b) * r]; };
function flower(f: Lean, OUT: number, IN: number[], NE: number, far = false) {
  const n = 9, rows = far ? 2 : 5;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * PI * 2, big = i % 2 ? 0.94 : 1;
    for (let j = 0; j < rows; j++) for (const s of [-1, 1]) {
      const t = (j / rows) * big, u = ((j + 1) / rows) * big, q = [petal(a, t, 0), petal(a, t, s), petal(a, u, s), petal(a, u, 0)], r = [petal(a, t, 0, 0.012), petal(a, t, s, 0.012), petal(a, u, s, 0.012), petal(a, u, 0, 0.012)];
      facet(f, s > 0 ? q : q.reverse(), dk(OUT, s > 0 ? 1 : 0.95)); facet(f, s > 0 ? r.reverse() : r, IN[Math.min(IN.length - 1, Math.floor((j * IN.length) / rows))], 'neon');
      if (!far && j) f.tube(petal(a, t, s, 0.006), petal(a, u, s, 0.006), 0.0045, NE, 'neon', 3);
    }
  }
}
/** Pupitre volant : la soucoupe, sa lumière dessous, le pupitre ; `who` dessine l'élu, face à +z */
function podium(g: Lean, c: number, NE: number, who: (h: Lean) => void) {
  g.wall(0.068, 0.03, 0.022, 7, 0, 0, 0, NE, 'neon'); g.add(new THREE.CircleGeometry(0.068, 7).rotateX(-PI / 2), 0, 0.0221, 0, 0xf4f6fa); g.add(new THREE.CircleGeometry(0.03, 7).rotateX(PI / 2), 0, 0, 0, 0xf4f6fa); g.shell('b', 0.08, 0.075, 0.014, 0, 0.022, 0.048, c); g.shell('rltbd', 0.034, 0.034, 0.002, 0, 0.042, 0.056, TEAM_EMBLEM); who(at(g, 0, 0.022, -0.008));
}
/** Pancarte à la carotte */
const carrotSign = (h: Lean, a: V3) => { h.tube(a, [a[0], a[1] + 0.07, a[2]], 0.004, 0xd0d4dc, false, 3); h.box(0.075, 0.06, 0.006, a[0], a[1] + 0.065, a[2], WHITE); const c = new THREE.ConeGeometry(0.012, 0.04, 5, 1, true).rotateZ(-2.2); h.add(c, a[0] + 0.004, a[1] + 0.092, a[2] + 0.005, 0xf28a2a); h.box(0.018, 0.008, 0.004, a[0] - 0.018, a[1] + 0.106, a[2] + 0.005, 0x4f9a4a, false, 0.7); };
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), N: Glow = 'neon', NE = [0x4fdcff, 0xff8ad0, 0x7affc4][v], NE2 = [0xffc85a, 0x8ad4ff, 0xffd66a][v], IN = [[0xffb0c4, 0xffc8d2, 0xffe0e0], [0xb8b0ff, 0xccc6ff, 0xe4e0ff], [0xffd08a, 0xffdea8, 0xfff0cc]][v], T: Stone = { st: [0xdfe4ee, 0xe8e0ea, 0xdde8e6][v], trim: 0xf8fafc, glass: 0xffe0a0, roof: [0xa8b8d0, 0xc0b0d0, 0xa8c8c4][v], letters: NE }, PAV = [0xd4dae6, 0xdcd4e0, 0xd2dedc][v], OUT = [0xffc4d2, 0xc8c0ff, 0xffdca4][v];
  f.box(1.36, 0.004, 0.96, PX, -0.009, 0.46, PAV); f.box(0.014, 0.003, 0.3, PX - 0.26, -0.006, 0.16, NE, N); f.box(0.014, 0.003, 0.3, PX + 0.26, -0.006, 0.16, NE, N); f.add(sector(0.45, 0.462, 0, 0, 0, PI * 2, 28, 't'), PX, -0.0045, 0.55, NE, N);
  palace(f, T); belfry(f, { st: T.st, trim: T.trim, roof: T.roof, lit: NE2, glow: N, vane: GOLD }); flower(f, OUT, IN, NE);
  for (const s of [0, 2, 3]) { const [g, w] = front(f, s); g.shell('rltbd', w * 2, 0.009, 0.004, 0, YC + 0.036, 0.026, NE, N); }
  // les élus volants : la ronde des pupitres au-dessus de la fleur
  {
    f.cyl(0.2, 0.2, 0.012, 14, PX, YD - 0.012, PZ, 0xfff4e0, N); f.wall(0.012, 0.035, 0.75, 8, PX, YD, PZ, NE2, N); const q = { ...K, fan: undefined }, piv = f.w(PX, 0.9, PZ), G = f.on(K.turn(piv, [0, 1, 0], 0.16), piv), CO = [0xb8343a, 0x3a5a9a, 0x4a8a5a, 0x8a5ab0, 0xd88a3a, 0x3a7a8a, 0xc04a7a];
    for (let k = 0; k < 7; k++) {
      const a = (k * PI * 2) / 7 + 0.3, r = 0.27 + (k % 2) * 0.05, y = 0.86 + [0, 0.2, 0.06, 0.28, 0.02, 0.16, 0.34][k], h = at(G, PX + Math.sin(a) * r, y, PZ + Math.cos(a) * r, a + (k % 3 === 1 ? 0.7 : 0), 0.95);
      podium(h, CO[k], NE, (m) => {
        if (k === 2 || k === 5) bot(m, 0, 0, 0, 0, 0xe8ecf4, NE2, { R: [0.05, 0.19, 0.03] }); else if (k === 3) { m.wall(0.02, 0.034, 0.09, 7, 0, 0, 0, 0x6ac87a); m.ball(0.036, 0, 0.12, 0, 0x7ad88a, false, 1.15, 0.9, 1); m.ball(0.016, 0, 0.125, 0.03, WHITE); m.ball(0.008, 0, 0.125, 0.044, INK); }
        else { const o = folk(q, m, 0, 0, 0, CO[k], { skirt: CO[k], long: k === 1, bald: k === 4, hair: k === 0 ? 0xe0dcd2 : 0x5a3a2a, beard: k === 0 ? [0xe0dcd2, 0.04] : undefined, L: k % 2 ? [-0.03, 0.12, 0.05] : [-0.06, 0.24, 0.02], R: k === 1 ? [0.06, 0.24, 0.02] : [0.03, 0.12, 0.05] }); o.shell('b', 0.058, 0.012, 0.038, 0, 0.08, 0, NE2); }
      });
    }
  }
  // la tribune au milieu du bassin : le consul est enfin élu, son interprète traduit
  {
    const z0 = 0.55, g = f.sub(PX, z0); g.add(sector(0.27, 0.295, 0, 0.045, 0, PI * 2, 22, 'toi'), 0, 0, 0, 0xf6f8fc); p.water(discWater(0.272, 22, 0), g.X(0, 0), g.base + 0.034, g.Z(0, 0), WATER);
    for (let k = 0; k < 5; k++) { const a = 1.2 + k * 0.97, j = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(Math.sin(a) * 0.25, 0.034, Math.cos(a) * 0.25), new THREE.Vector3(Math.sin(a + 0.3) * 0.24, 0.24, Math.cos(a + 0.3) * 0.24), new THREE.Vector3(Math.sin(a + 0.6) * 0.23, 0.034, Math.cos(a + 0.6) * 0.23)), 6, 0.006, 3); p.water(fallWater(j, 0.14, 0.034), g.X(0, 0), g.base, g.Z(0, 0), 0xd8f2ff); }
    g.cup(0.17, 0.12, 0.1, 14, 0, 0.0, 0, 0xf6f8fc); g.wall(0.172, 0.172, 0.01, 14, 0, 0.082, 0, NE2, N); g.shell('b', 0.1, 0.006, 0.16, 0, 0.1, 0.0, 0xb8343a);
    const h = new Lean(p, g.X(0, -0.02), g.Z(0, -0.02), 0.2, 1.5, g.base + 0.105); horse(h, 0x8a5230, 0x2a2018); h.box(0.06, 0.05, 0.062, 0.03, 0.082, 0, TEAM_BANNER, false, -0.5); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; h.box(0.014, 0.01, 0.016, 0.094 + Math.cos(a) * 0.012, 0.172 + Math.cos(a) * 0.004, Math.sin(a) * 0.022, 0x4fae4a); } h.box(0.052, 0.012, 0.062, 0.076, 0.1, 0, 0xffd24a, false, -0.55);
    // les micros volants ; l'interprète et sa bulle : « des carottes ! »
    for (const [x, y, z] of [[0.17, 0.32, 0.17], [0.21, 0.26, 0.08], [0.1, 0.25, 0.2]] as V3[]) { g.ball(0.015, x, y, z, INK); g.wall(0.006, 0.011, 0.03, 5, x + 0.01, y - 0.035, z + 0.01, NE, N); }
    bot(g, -0.1, 0.1, 0.06, 0.3, 0xf2f4f8, NE, { L: [-0.055, 0.2, 0.03], R: [0.04, 0.1, 0.05] }); { const b = at(g, -0.13, 0.36, 0.05, 0.45); b.box(0.2, 0.13, 0.006, 0, 0, 0, 0x22304a); for (const s of [-1, 1]) { b.box(0.2, 0.007, 0.01, 0, s > 0 ? 0.127 : -0.004, 0, NE, N); b.box(0.007, 0.138, 0.01, s * 0.1, -0.004, 0, NE, N); } b.box(0.022, 0.022, 0.008, 0.05, -0.014, 0, NE, N, 0.785); b.add(new THREE.ConeGeometry(0.024, 0.1, 6).rotateZ(-2.1), 0.0, 0.058, 0.008, 0xff8a2a, N); for (const r of [0.2, 0.7, 1.2]) b.box(0.01, 0.036, 0.008, -0.046 - Math.sin(r) * 0.014, 0.078 + Math.cos(r) * 0.006, 0.008, 0x6aff8a, N, r); }
  }
  // les électeurs, leurs pancartes à la carotte ; un poulain sur les épaules de personne : il a une écharpe aussi
  for (const [x, z, c, k] of [[-0.72, 0.52, 0xd84a7a, 0], [-0.68, 0.76, 0x4a8ac0, 1], [0.2, 0.62, 0xf0a040, 2], [0.12, 0.86, 0x7a5ab0, 3], [-0.36, 0.95, 0x4aa06a, 4]] as const) { const ry = Math.atan2(PX - x, 0.55 - z); folk(K, f, x, z, ry, c, k % 2 ? { long: k === 3, L: [-0.06, 0.24, 0.02], R: [0.06, 0.24, 0.02] } : { long: k === 2, hair: k === 2 ? 0xd8a03a : undefined, L: [-0.05, 0.2, 0.03], R: [0.04, 0.2, 0.05], work: { s: 1, amp: 0.12, freq: 1.4, phase: k, axis: [0, 0, 1], tool: (h, a) => { carrotSign(h.sub(a[0], a[2], PI), [0, a[1], 0]); } } }); }
  bot(f, -0.02, 0, 0.93, -0.6, 0xf2f4f8, NE2, { L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03] });
  // le géant accoudé au beffroi, un nid sur la tête, sa tasse à la main : il le tient depuis longtemps, d'une seule main
  tilt(p, f.w(0.93, 0, -0.34), [0, 0, 1], 0.12, () => { const c = [0xf0a03a, 0x6ab0d8, 0xe87a7a][v], g = at(f, 0.93, 0, -0.34, 0.25, 2.9); bot(g, 0, 0.012, 0, 0, c, NE, { L: [-0.048, 0.158, -0.02], R: [0.036, 0.1, 0.05] }); g.wall(0.012, 0.01, 0.022, 7, 0.036, 0.1, 0.056, WHITE); g.wall(0.03, 0.018, 0.016, 8, 0, 0.158, 0, 0x8a6a42); g.ball(0.013, 0, 0.176, 0, 0xf4f0e4); g.box(0.012, 0.004, 0.006, 0.014, 0.176, 0.004, 0xf2a03a); });
  // les parterres de lumière et les mâts, derrière le jardin
  for (const s of [-1, 1]) { const x = PX + s * 0.46; f.box(0.3, 0.012, 0.12, x, -0.004, 0.17, 0x7ac8a0); for (let k = 0; k < 5; k++) { f.wall(0.003, 0.004, 0.04, 3, x - 0.11 + k * 0.055, 0.008, 0.17 + (k % 2) * 0.03 - 0.015, 0x4aa06a); f.add(new THREE.OctahedronGeometry(0.018, 0), x - 0.11 + k * 0.055, 0.056, 0.17 + (k % 2) * 0.03 - 0.015, k % 2 ? NE : 0xff8ab8, N); } }
  for (const [x, z] of [[-0.94, 0.3], [0.38, 0.92], [-0.94, 0.94]]) { f.wall(0.006, 0.012, 0.3, 5, x, 0, z, 0xf6f8fc); f.ball(0.03, x, 0.33, z, NE2, N); }
  for (const x of [-0.8, -0.44, -0.08, 0.28]) { f.cup(0.06, 0.045, 0.04, 8, x, 0, -0.86, 0xf6f8fc); f.ball(0.075, x, 0.1, -0.86, [0x6ac8a0, 0x8ad86a][x > -0.3 ? 0 : 1], false, 1, 1.1, 1); } f.box(1.3, 0.004, 0.03, PX, -0.007, -0.74, NE, N);
  if (K.far) f5(new Lean(K.far()), T, OUT, IN, NE, NE2, PAV, v);
}
function f5(f: Lean, T: Stone, OUT: number, IN: number[], NE: number, NE2: number, PAV: number, v: number) {
  const N: Glow = 'neon'; f.box(1.36, 0.004, 0.96, PX, -0.009, 0.46, PAV); palace(f, T, true); belfry(f, { st: T.st, trim: T.trim, roof: T.roof, lit: NE2, glow: N, vane: GOLD }, true); flower(f, OUT, IN, NE, true); f.wall(0.02, 0.04, 0.75, 4, PX, YD, PZ, NE2, N);
  const g = f.sub(PX, 0.55); g.wall(0.295, 0.295, 0.045, 10, 0, 0, 0, 0xf6f8fc); f.p.water(discWater(0.29, 10, 0), g.X(0, 0), g.base + 0.044, g.Z(0, 0), WATER); g.wall(0.17, 0.12, 0.1, 8, 0, 0, 0, 0xf6f8fc); g.add(new THREE.CircleGeometry(0.17, 8).rotateX(-PI / 2), 0, 0.1, 0, NE2, N); { const h = g.sub(0, -0.02, 0.2); h.box(0.23, 0.1, 0.08, -0.01, 0.2, 0, 0x8a5230); h.shell('t', 0.18, 0.1, 0.06, -0.01, 0.1, 0, dk(0x8a5230, 0.8)); h.box(0.06, 0.14, 0.05, 0.11, 0.24, 0, 0x8a5230, false, -0.5); h.box(0.12, 0.05, 0.05, 0.17, 0.33, 0, 0x8a5230, false, -0.35); } at(g, -0.13, 0.36, 0.05, 0.45).box(0.2, 0.13, 0.01, 0, 0, 0, NE, N);
  for (const [x, z, c] of [[-0.72, 0.52, 0xd84a7a], [-0.68, 0.76, 0x4a8ac0], [0.2, 0.62, 0xf0a040], [0.12, 0.86, 0x7a5ab0], [-0.36, 0.95, 0x4aa06a]]) blob(f, x, z, 0.04, c); f.box(0.14, 0.42, 0.12, 0.9, 0.05, -0.34, [0xf0a03a, 0x6ab0d8, 0xe87a7a][v], false, 0.12); for (const x of [-0.8, -0.44, -0.08, 0.28]) f.ball(0.075, x, 0.09, -0.86, 0x6ac8a0); for (const [x, z] of [[-0.94, 0.3], [0.38, 0.92], [-0.94, 0.94]]) { f.shell('tb', 0.014, 0.3, 0.014, x, 0, z, 0xf6f8fc); f.box(0.05, 0.05, 0.05, x, 0.3, z, NE2, N); }
}
export function senateModel(p: Parts, age: number, K: ModelKit, v: number) { [age1, age2, age3, age4, age5][Math.max(1, Math.min(5, age)) - 1](p, K, v % 3); }
