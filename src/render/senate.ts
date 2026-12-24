import * as THREE from 'three';
import { Parts } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, dk, slab, tiledRoof, horse, dog, blob, neonWord } from './maquette';
import { cobbles, hound, specks } from './police';
import { folk, type FolkO } from './barber';
import { limb, sign } from './fire';
import { TEAM_BANNER, TEAM_B } from './teamPaint';

/**
 * Le Sénat de l'Antiquité (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 6b, 24 déc. 2026), de -1 à 1, façade
 * vers +z. Les palais des autres âges (autres civilisations) restent dans models.ts.
 * La séance se tient dehors, comme au Comitium : au fond la curie de brique (sa façade enduite, ses portes de bronze et sa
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
export function senateModel(p: Parts, K: ModelKit, v: number) { age1(p, K, v % 3); }
