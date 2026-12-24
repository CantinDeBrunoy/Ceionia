import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, blob } from './maquette';
import { folk, type FolkO } from './barber';
import { tilted } from './stable';
import { bicycle } from './police';
import { rectWater } from './buildingWater';

/**
 * La ferme verticale (1 × 1), âge futuriste seulement, façon maquette (chantier des bâtiments détaillés, lot 5, 24 déc. 2026) :
 * la commode du géant. Une tour de bois sur quatre pieds tournés, posée sur son tapis rond, six tiroirs tirés vers la rue ou
 * vers le côté, un monde cultivé dans chacun sous ses lampes roses : la rizière, la champignonnière, le blé, les tropiques, les
 * carottes, les haricots. Un haricot a poussé jusqu'au nuage du géant ; un petit y grimpe. Le verger sur le toit, le marché
 * entre les pieds, le drone qui emporte la récolte.
 * Une case, de -0,5 à 0,5, façade vers +z. Voisins à ne pas imiter : la roue de la ferme, le rayon du rucher, l'hélice du labo.
 */
const CX = -0.05, CZ = -0.12, HALF = 0.23, FOOT = 0.27, LV = 0.28, TOP = FOOT + 6 * LV, WHITE = 0xf6f4ee, BRASS = 0xe8b84a, SOIL = 0x6a4a36, PINK = 0xff7ac8, STRAW = 0xe8cf8a, LEAFY = 0x5aa84a;
/** Les six tiroirs, de bas en haut : la couleur, ce dont ils dépassent, et s'ils s'ouvrent vers le côté (+x) au lieu de la rue */
const DRAWERS: { c: number; pull: number; side: boolean }[] = [
  { c: 0x5aa8d0, pull: 0.17, side: false }, { c: 0x8468c4, pull: 0.16, side: true }, { c: 0xf0c04a, pull: 0.14, side: false },
  { c: 0xf08452, pull: 0.19, side: true }, { c: 0x6ab87a, pull: 0.2, side: false }, { c: 0xe8687e, pull: 0.14, side: true },
];

/** Repère posé à la hauteur `y`, tourné de `ry`, agrandi de `k` : ce qu'on y dessine part de son plancher */
const at = (f: Lean, x: number, y: number, z: number, ry = 0, k = 1): Lean => new Lean(f.p, f.X(x, z), f.Z(x, z), f.ry + ry, f.k * k, f.base + y * f.k);
/** Figurant des tiroirs, un peu plus petit que ceux de la rue */
const mini = (K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, body: number, o: FolkO = {}, k = 0.8) => folk(K, at(f, x, y, z, ry, k), 0, 0, 0, body, o);
const octa = (r: number, sx = 1, sy = 1, sz = 1) => new THREE.OctahedronGeometry(r).scale(sx, sy, sz);
/** Touffe de feuilles en pointe : `n` brins qui s'écartent */
function sprig(f: Lean, x: number, y: number, z: number, h: number, n: number, c: number, open = 0.45, r = 0.009) { for (let k = 0; k < n; k++) f.add(new THREE.ConeGeometry(r, h, 3, 1, true).translate(0, h / 2, 0), x, y, z, dk(c, 0.88 + (k % 3) * 0.14), false, n > 1 ? open : 0, 0, (k / n) * PI * 2); }
/** Caisse pleine : `n` pièces de couleur `c` */
function crate(f0: Lean, x: number, y: number, z: number, ry: number, c: number, n = 4) { const f = at(f0, x, y, z, ry); f.shell('tb', 0.08, 0.034, 0.056, 0, 0, 0, C.wood); f.add(new THREE.PlaneGeometry(0.076, 0.052).rotateX(-PI / 2), 0, 0.027, 0, dk(c, 0.7)); for (let k = 0; k < n; k++) f.add(octa(0.014), -0.026 + (k % 3) * 0.026, 0.035, k < 3 ? 0.012 : -0.012, dk(c, 0.9 + (k % 2) * 0.16), false, 0.4, 0, k); }

/** Le meuble : tapis, pieds, montants, étages, corniche ; les tiroirs vides et leurs lampes */
function chest(f: Lean, WOOD: number, RUG: number[], NEON: number) {
  // le tapis rond, ses franges
  [[0.475, RUG[0]], [0.41, RUG[1]], [0.37, RUG[0]], [0.24, RUG[2]]].forEach(([r, c], k) => f.add(new THREE.CircleGeometry(r, 22).rotateX(-PI / 2), 0, 0.001 + k * 0.0012, 0.0, c)); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2; f.add(new THREE.CircleGeometry(0.026, 4).rotateX(-PI / 2), Math.sin(a) * 0.39, 0.0062, Math.cos(a) * 0.39, k % 2 ? RUG[2] : WHITE, false, 0, 0, a); }
  const g = f.sub(CX, CZ);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (HALF - 0.03), z = b * (HALF - 0.03); g.wall(0.018, 0.013, 0.05, 6, x, 0, z, BRASS); g.wall(0.034, 0.016, 0.1, 6, x, 0.05, z, dk(WOOD, 0.92)); g.wall(0.022, 0.034, 0.03, 6, x, 0.15, z, WOOD); g.wall(0.032, 0.022, 0.06, 6, x, 0.18, z, dk(WOOD, 0.86)); g.shell('tb', 0.028, TOP - FOOT, 0.028, a * HALF, FOOT, b * HALF, dk(WOOD, 0.84)); }
  g.box(0.52, 0.034, 0.52, 0, FOOT - 0.034, 0, dk(WOOD, 0.9)); g.shell('rlbd', 0.4, 0.008, 0.004, 0, FOOT - 0.022, 0.261, NEON, 'neon');
  for (let i = 1; i < 6; i++) g.box(0.482, 0.014, 0.482, 0, FOOT + i * LV - 0.007, 0, dk(WOOD, 1.06));
  g.box(0.53, 0.026, 0.53, 0, TOP - 0.026, 0, dk(WOOD, 0.94)); g.box(0.57, 0.022, 0.57, 0, TOP, 0, WOOD);
  DRAWERS.forEach(({ c, pull, side }, i) => {
    const q = at(f, CX, FOOT + i * LV, CZ, side ? PI / 2 : 0), zf = HALF + pull;
    // les trois côtés fermés : le bois, une vitre allumée et sa verdure ; au fond du meuble, le mur que les lampes rosissent
    for (const s of [-1, 1]) { q.shell('tbfd', 0.01, LV - 0.014, 0.43, s * (HALF - 0.006), 0.007, 0, dk(WOOD, 0.78)); const h = at(q, 0, 0, 0, (s * PI) / 2); if ((side ? s > 0 : s < 0) && i % 2) { h.plate(0.36, 0.17, 0.006, 0, 0.05, HALF, 0x5a4a3c); h.plate(0.34, 0.15, 0.007, 0, 0.06, HALF, 0xd8f0dc, true); continue; } h.plate(0.36, 0.19, 0.006, 0, 0.04, HALF, dk(WOOD, 1.1)); h.plate(0.34, 0.17, 0.007, 0, 0.05, HALF, 0xcdeee0, true); h.plate(0.33, 0.007, 0.01, 0, 0.204, HALF, PINK, 'neon'); for (let k = 0; k < 4; k++) h.add(new THREE.CircleGeometry(0.042, 4).scale(0.95, 1 + H(k, i + 4) * 0.7, 1), -0.12 + k * 0.08, 0.082, HALF + 0.0085, dk(LEAFY, 0.8 + H(k, i) * 0.4)); }
    q.shell('b', 0.43, LV - 0.014, 0.01, 0, 0.007, -HALF + 0.006, dk(WOOD, 0.62)); { const h = at(q, 0, 0, 0, PI); h.plate(0.36, 0.19, 0.006, 0, 0.04, HALF, dk(WOOD, 1.1)); h.plate(0.34, 0.17, 0.007, 0, 0.05, HALF, 0xcdeee0, true); h.plate(0.006, 0.17, 0.009, 0, 0.05, HALF, dk(WOOD, 0.9)); }
    for (const z of [0.09, 0.232]) q.shell('d', 0.4, 0.011, 0.014, 0, LV - 0.02, z, i === 1 ? 0xa06aff : PINK, 'neon');
    // le tiroir : côtés, façade à cadre, bouton de laiton, étiquette
    for (const s of [-1, 1]) q.shell('bfd', 0.012, 0.08, 0.4, s * 0.204, 0.014, pull + 0.03, dk(c, 0.8)); q.shell('rltfd', 0.42, 0.01, 0.4, 0, 0.012, pull + 0.03, dk(WOOD, 0.7));
    q.box(0.436, 0.094, 0.016, 0, 0.01, zf - 0.008, c); q.shell('rlbd', 0.38, 0.062, 0.005, 0, 0.026, zf + 0.0015, dk(c, 1.14)); q.ball(0.021, 0, 0.057, zf + 0.018, BRASS); for (const s of [-1, 1]) q.shell('rlbd', 0.06, 0.03, 0.004, s * 0.115, 0.042, zf + 0.005, WHITE);
  });
}

/** Le blé et son cercle : la soucoupe du laboratoire voisin a l'air coupable */
function wheat(q: Lean, zf: number, NEON: number) {
  const y = 0.076, cz = zf - 0.12; for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const x = -0.175 + i * 0.05, z = zf - 0.038 - j * 0.054; if (Math.hypot(x - 0.03, z - cz) < 0.082) continue; q.add(new THREE.ConeGeometry(0.0235, 0.085, 3, 1, true).rotateX(PI), x + (H(i, j) - 0.5) * 0.012, y + 0.036, z, dk(0xe8b83e, 0.88 + H(i, j + 9) * 0.24), false, 0, 0, i + j); }
  q.add(new THREE.RingGeometry(0.05, 0.072, 14).rotateX(-PI / 2), 0.03, y + 0.003, cz, 0xf8e08a); q.add(new THREE.CircleGeometry(0.026, 10).rotateX(-PI / 2), 0.03, y + 0.003, cz, 0xf8e08a);
  q.wall(0.02, 0.05, 0.018, 10, 0.03, y + 0.112, cz, 0xc8d0d8); q.wall(0.05, 0.02, 0.014, 10, 0.03, y + 0.098, cz, 0x9aa4b0); q.add(new THREE.SphereGeometry(0.021, 7, 3, 0, PI * 2, 0, PI / 2), 0.03, y + 0.128, cz, 0x9af0d8); for (let k = 0; k < 6; k++) q.add(octa(0.0075), 0.03 + Math.sin(k * 1.05) * 0.046, y + 0.113, cz + Math.cos(k * 1.05) * 0.046, NEON, 'neon');
  for (const [x, s] of [[-0.012, 1], [0.012, 1]]) q.add(octa(0.006 * s), 0.03 + x, y + 0.138, cz + 0.016, 0x22262c);
}
/** Champignon : pied, chapeau, points clairs */
function shroom(q: Lean, x: number, y: number, z: number, k: number, c: number, lit = false) { q.wall(0.008 * k, 0.012 * k, 0.045 * k, 6, x, y, z, 0xf2e8da); q.wall(0.004 * k, 0.034 * k, 0.028 * k, 8, x, y + 0.04 * k, z, c, lit); if (k > 1.05) for (let n = 0; n < 3; n++) q.add(octa(0.006 * k), x + Math.sin(n * 1.6 + 0.5) * 0.02 * k, y + 0.055 * k, z + Math.cos(n * 1.6 + 0.5) * 0.02 * k, WHITE); }
/** Palmier : tronc courbe, couronne de palmes, régime de bananes */
function palm(q: Lean, x: number, y: number, z: number, h: number) { const a: V3 = [x, y, z], b: V3 = [x + 0.012, y + h * 0.55, z + 0.004], c: V3 = [x + 0.034, y + h, z + 0.01]; q.tube(a, b, 0.009, 0x9a7048, false, 5); q.tube(b, c, 0.0075, 0xa87c52, false, 5); for (let k = 0; k < 7; k++) q.add(octa(0.042, 1, 0.1, 0.34).translate(0.036, 0, 0).rotateZ(-0.42), ...c, dk(0x4aa04a, 0.86 + (k % 2) * 0.24), false, 0, 0, k * 0.9); for (let k = 0; k < 4; k++) q.add(new THREE.ConeGeometry(0.0055, 0.03, 4, 1, true), c[0] + 0.012 + Math.sin(k * 1.6) * 0.008, c[1] - 0.018, c[2] + 0.01 + Math.cos(k * 1.6) * 0.008, 0xf8d83a, false, 0.2 * (k - 1.5)); }
/** Pommier du toit */
function apple(q: Lean, x: number, z: number, k: number, seed: number) { q.wall(0.007 * k, 0.012 * k, 0.08 * k, 5, x, 0, z, 0x7a5638); for (const [a, b, c, r] of [[-0.006, 0.112, 0, 0.058], [0.036, 0.092, 0.014, 0.038]]) q.ball(r * k, x + a * k, b * k, z + c * k, dk(0x5fae4c, 0.9 + H(seed, Math.round(r * 900)) * 0.25)); for (let n = 0; n < 4; n++) { const a = n * 1.7 + seed; q.add(octa(0.0115), x + Math.sin(a) * 0.05 * k, (0.088 + (n % 3) * 0.022) * k, z + Math.cos(a) * 0.05 * k, 0xe8402e); } }

/** Futur : la commode du géant */
function tower(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WOOD = [0xb07a4c, 0xe2c490, 0x8a5a48][v], NEON = [0x7af0ff, 0xffc85a, 0x9aff7a][v], RUG = [[0xc8483e, 0xf2dcae, 0x3a6a8a], [0x3f7a8a, 0xf6e6c4, 0xe8885a], [0x5a7a4a, 0xf4e4ba, 0xd8a03a]][v], still = { ...K, fan: undefined };
  chest(f, WOOD, RUG, NEON);
  const tray = (i: number, soil: number | null, draw: (q: Lean, zf: number) => void) => { const { pull, side } = DRAWERS[i], q = at(f, CX, FOOT + i * LV, CZ, side ? PI / 2 : 0); if (soil !== null) q.add(new THREE.PlaneGeometry(0.4, 0.4).rotateX(-PI / 2), 0, 0.074, pull + 0.03, soil); draw(q, HALF + pull); };
  // 1. la rizière : l'eau, les rangs, le repiqueur au chapeau pointu, les canards
  tray(0, 0x4a6a5a, (q, zf) => {
    p.water(rectWater(0.39, 0.39, 0.03), q.X(0, zf - 0.212), q.base + 0.079, q.Z(0, zf - 0.212), 0x6ab8c8, q.ry);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { if (i > 3 && j < 2) continue; sprig(q, -0.17 + i * 0.055 + (j % 2) * 0.012, 0.076, zf - 0.045 - j * 0.058, 0.042 + H(i, j) * 0.018, 2, 0x7ac84a, 0.35, 0.006); }
    const m = mini(K, q, 0.095, 0.066, zf - 0.075, -0.9, 0x3a6ab8, { legs: 0xe8b894, hat: 'cone', hatColor: STRAW, L: [-0.02, 0.07, 0.055], work: { s: 1, amp: 0.4, freq: 0.9, tool: (h, a) => sprig(h, a[0], a[1] - 0.03, a[2] + 0.006, 0.045, 3, 0x7ac84a, 0.25, 0.006) }, R: [0.03, 0.07, 0.055] }); m.cone(0.044, 0.026, 8, 0, 0.176, 0, STRAW);
    for (const [x, z, r] of [[0.17, 0.05, 0.6], [0.145, 0.03, 0.9], [0.182, 0.082, 0.4]]) { const d = at(q, x, 0.08, zf - z, r, x > 0.16 && z < 0.06 ? 1.25 : 0.8); d.add(octa(0.015, 0.8, 0.7, 1.3), 0, 0.007, 0, 0xffe04a); d.add(octa(0.0095), 0, 0.02, 0.011, 0xffe04a); d.cone(0.003, 0.009, 3, 0, 0.016, 0.02, 0xf28a3c); }
  });
  // 2. la champignonnière, dans le noir violet : la maison-champignon et son nain, qui n'a jamais signé de bail
  tray(1, 0x3a2c3e, (q, zf) => {
    for (const [x, z, k, c, l] of [[-0.15, 0.06, 1.1, 0xe84a3e, 0], [-0.1, 0.12, 0.8, 0x9a7aff, 1], [0.16, 0.05, 0.9, 0x5ae0d8, 1], [0.13, 0.11, 1.3, 0xf0a04a, 0], [-0.17, 0.16, 1.4, 0x5ae0d8, 1], [0.045, 0.035, 0.6, 0x9a7aff, 1], [0.175, 0.17, 1.1, 0xe84a3e, 0], [-0.055, 0.045, 0.55, 0xf0a04a, 0]] as const) shroom(q, x, 0.074, zf - z, k, c, !!l);
    { const g = at(q, 0.015, 0.074, zf - 0.13); g.wall(0.03, 0.038, 0.06, 9, 0, 0, 0, 0xf4eadc); g.wall(0.012, 0.074, 0.05, 9, 0, 0.056, 0, 0xe8402e); for (let n = 0; n < 5; n++) g.add(octa(0.011, 1, 0.8, 1), Math.sin(n * 1.25 - 1) * 0.05, 0.076, Math.cos(n * 1.25 - 1) * 0.05, WHITE); g.plate(0.024, 0.038, 0.006, -0.008, 0, 0.036, 0x7a4a2e); g.plate(0.014, 0.014, 0.006, 0.02, 0.026, 0.032, 0xffe08a, true); }
    { const m = mini(K, q, 0.075, 0.074, zf - 0.06, 0.2, 0x3a7ac8, { legs: 0x6a4a34, hat: 'cone', hatColor: 0xe8402e, beard: [WHITE, 0.05], L: [-0.055, 0.09, 0.02], R: [0.055, 0.09, 0.02] }, 0.62); void m; }
  });
  // 3. le blé et le cercle
  tray(2, 0xc89a48, (q, zf) => wheat(q, zf, NEON));
  // 4. les tropiques : palmiers, ananas, l'arroseuse, et le singe qui a pris la banane
  tray(3, 0xd8b878, (q, zf) => {
    palm(q, -0.14, 0.074, zf - 0.1, 0.15); palm(q, 0.12, 0.074, zf - 0.17, 0.135);
    for (const [x, z] of [[-0.05, 0.045], [-0.1, 0.035], [0.0, 0.05]]) { q.wall(0.012, 0.014, 0.03, 6, x, 0.074, zf - z, 0xe8a02a); sprig(q, x, 0.1, zf - z, 0.034, 3, 0x5aae4a, 0.4, 0.008); }
    { const m = mini(K, q, 0.04, 0.074, zf - 0.1, 0.35, 0xf2f0e6, { legs: 0x6a8a4a, hat: 'brim', hatColor: STRAW, L: [-0.05, 0.12, 0.03], R: [0.03, 0.1, 0.05] }); m.wall(0.017, 0.017, 0.028, 7, 0.03, 0.082, 0.062, 0x4a9ad8); m.tube([0.03, 0.092, 0.076], [0.026, 0.114, 0.106], 0.004, 0x4a9ad8, false, 4); }
    { const g = at(q, 0.15, 0.092, zf - 0.008, 0.3, 1), F = 0x7a4e30; g.ball(0.017, 0, 0.02, 0, F, false, 1, 1.15, 0.9); g.ball(0.0145, 0, 0.047, 0.003, F); g.add(octa(0.012), 0, 0.044, 0.01, 0xe0b48c); for (const s of [-1, 1]) { g.add(octa(0.008), s * 0.015, 0.05, 0, 0xe0b48c); g.tube([s * 0.01, 0.008, 0.008], [s * 0.014, -0.02, 0.022], 0.0048, F, false, 4); } g.tube([0.012, 0.03, 0], [0.03, 0.062, 0.01], 0.0048, F, false, 4); g.tube([-0.012, 0.03, 0], [-0.02, 0.016, 0.014], 0.0048, F, false, 4); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.0075, 0.03, 4, 1, true).translate(0, 0.013, 0), 0.034, 0.068, 0.012, 0xf8d83a, false, s * 0.9 + 0.5); g.tube([0, 0.008, -0.012], [-0.03, 0.03, -0.03], 0.003, F, false, 3); }
  });
  // 5. les carottes : les rangs, et la géante qui a traversé le fond du tiroir ; ils s'y mettent à deux
  tray(4, SOIL, (q, zf) => {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = -0.17 + i * 0.068, z = zf - 0.045 - j * 0.07; if (Math.abs(x) < 0.08) continue; q.wall(0.007, 0.011, 0.01, 5, x, 0.073, z, 0xf28a2e); sprig(q, x, 0.08, z, 0.036, 3, 0x5aae4a, 0.35, 0.008); }
    const cz = zf - 0.068; q.wall(0.036, 0.05, 0.022, 9, 0, 0.073, cz, 0xf28a2e); q.add(new THREE.CircleGeometry(0.036, 9).rotateX(-PI / 2), 0, 0.095, cz, 0xd87420); q.wall(0.05, 0.002, 0.17, 9, 0, -0.158, cz, 0xf28a2e); for (const [y, r] of [[-0.03, 0.041], [-0.08, 0.0265]]) q.wall(r + 0.0012, r - 0.0004, 0.005, 9, 0, y, cz, 0xd87420); sprig(q, 0, 0.09, cz, 0.12, 7, 0x4aa04a, 0.3, 0.013);
    for (const s of [-1, 1]) { const g = at(q, s * 0.092, 0.076, cz + 0.004, -s * PI / 2, 0.8); tilted(g, 0, 0, -0.004, PI / 2, 0.28, (h) => { folk(still, h, 0, 0, -PI / 2, s > 0 ? 0xe85a4a : 0x4a8ad8, { legs: 0x3a4a6a, hat: s > 0 ? 'brim' : undefined, hatColor: STRAW, long: s < 0, hair: 0x8a4a2a, L: [-0.012, 0.125, 0.075], R: [0.012, 0.14, 0.075] }); }); }
  });
  // 6. les haricots sur leurs fils ; celui de devant est parti tout seul
  tray(5, SOIL, (q, zf) => {
    for (const z of [0.06, 0.15]) { for (const s of [-1, 1]) q.tube([s * 0.18, 0.074, zf - z], [s * 0.18, 0.2, zf - z], 0.0035, 0xc8b088, false, 3); q.tube([-0.18, 0.198, zf - z], [0.18, 0.198, zf - z], 0.002, 0xc8b088, false, 3); for (let i = 0; i < 7; i++) { const x = -0.15 + i * 0.05; if (z < 0.1 && i > 3) continue; q.tube([x, 0.074, zf - z], [x, 0.198, zf - z], 0.002, 0x6aae4a, false, 3); for (let k = 0; k < 2; k++) q.add(octa(0.024, 1, 1.2, 0.3), x + (k % 2 ? 0.009 : -0.009), 0.108 + k * 0.05, zf - z + 0.004, dk(0x5fb04a, 0.85 + H(i, k) * 0.35), false, k); if (i % 2) q.add(new THREE.ConeGeometry(0.006, 0.042, 3, 1, true).rotateX(PI), x + 0.012, 0.12, zf - z + 0.012, 0xa8e05a); } }
    mini(K, q, 0.03, 0.074, zf - 0.05, 0.4, 0xf0b43a, { legs: 0x4a5a7a, hair: 0x3a2a20, look: { amp: 0.2, freq: 0.5 }, L: [-0.05, 0.1, 0.02], R: [0.036, 0.19, 0.03] });
  });
  // le haricot magique : du tiroir au nuage, ses feuilles en marches ; le petit qui y grimpe
  const N = 13, bean = (t: number): V3 => { const a = 0.5 + t * 7.4, r = 0.028 + 0.03 * Math.sin(t * PI); return [CX + 0.315 - Math.max(0, t - 0.36) * 0.36 + Math.cos(a) * r * 0.7, FOOT + 5 * LV + 0.08 + t * 0.84, CZ - 0.1 + t * 0.06 + Math.sin(a) * r]; };
  for (let k = 0; k < N; k++) { const a = bean(k / N), b = bean((k + 1.06) / N); f.tube(a, b, 0.0145 - k * 0.0004, k % 2 ? 0x4f9e44 : 0x5cae4c, false, 5); f.add(octa(0.034, 1, 0.16, 0.62).translate(0.034, 0.004, 0), a[0], a[1], a[2], dk(0x6abc50, 0.9 + (k % 3) * 0.12), false, 0.3, 0, k * 2.4); }
  { const [x, y, z] = bean(0.56); const g = at(f, x + 0.03, y - 0.085, z + 0.012, -PI / 2 - 0.3, 0.72), draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]); folk(still, h, 0, 0, 0, 0xe8503e, { legs: 0x3a5a8a, hair: 0xe0b050, L: [-0.024, 0.18, 0.034], R: [0.024, 0.155, 0.036], step: 0.016 }); h.box(0.036, 0.04, 0.02, 0, 0.09, -0.028, BRASS); }; if (K.fan) K.fan(draw, g.w(0, 0.16, 0.03), [Math.cos(g.ry), 0, -Math.sin(g.ry)], 0.07, 1.1, 0, 0); else draw(p); }
  // le nuage et le château du géant
  { const [x, y, z] = bean(1), g = at(f, x, y + 0.02, z); for (const [a, b, c, r] of [[0, 0, 0, 0.07], [0.075, -0.008, 0.012, 0.05], [-0.078, -0.006, 0.0, 0.054], [0.025, 0.002, 0.045, 0.048], [0.125, -0.016, 0.006, 0.032], [-0.13, -0.014, 0.012, 0.03]]) g.ball(r, a, b, c, 0xfafcff, false, 1.15, 0.62, 1);
    const S = 0xf0dcc0; g.shell('b', 0.06, 0.05, 0.044, 0, 0.03, 0.0, S); for (const [a, b, h] of [[-0.036, 0.018, 0.075], [0.036, 0.018, 0.075], [0.012, -0.014, 0.115]]) { g.wall(0.013, 0.014, h, 6, a, 0.03, b, dk(S, 0.95)); g.wall(0, 0.019, 0.034, 6, a, 0.03 + h, b, [0xd2483a, 0x5a7ac8, 0x5a9a7a][v]); } g.plate(0.018, 0.026, 0.003, 0, 0.03, 0.023, 0x7a4a2e); for (const s of [-1, 1]) g.plate(0.009, 0.012, 0.003, s * 0.018, 0.056, 0.023, 0xffd870, true); }
  // le toit : le verger, sa lisse, la cueilleuse, les caisses prêtes, la piste du drone
  { const g = at(f, CX, TOP + 0.022, CZ); g.shell('b', 0.53, 0.012, 0.53, 0, 0, 0, 0x8abf5c); const h = at(g, 0, 0.012, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [-1, 0]]) h.shell('tb', 0.01, 0.055, 0.01, a * 0.25, 0, b * 0.25, WHITE); h.box(0.5, 0.007, 0.008, 0, 0.05, 0.25, WHITE); h.box(0.008, 0.007, 0.5, -0.25, 0.05, 0, WHITE); h.box(0.5, 0.007, 0.008, 0, 0.05, -0.25, WHITE);
    apple(h, -0.15, -0.12, 1.25, 1); apple(h, -0.02, -0.17, 1.05, 2); apple(h, -0.17, 0.08, 1, 3); h.add(new THREE.CircleGeometry(0.062, 8).rotateX(-PI / 2), 0.13, 0.002, 0.15, 0x5a6470); h.add(new THREE.RingGeometry(0.044, 0.052, 8).rotateX(-PI / 2), 0.13, 0.0035, 0.15, NEON, 'neon'); crate(h, 0.13, 0.002, 0.15, 0.3, 0xe8402e);
    crate(h, 0.02, 0, 0.18, -0.2, 0xf28a2e); crate(h, -0.05, 0, 0.2, 0.25, 0x8ad05a); { const m = mini(K, h, -0.06, 0, 0.05, -2.2, 0x9a5ac8, { skirt: 0x5a3a7a, long: true, hair: 0x2a2024, work: { s: 1, amp: 0.25, freq: 0.8, tool: (n, a) => n.ball(0.012, a[0], a[1] + 0.01, a[2] + 0.004, 0xe8402e) }, R: [0.03, 0.2, 0.045], L: [-0.05, 0.075, 0.02] }); m.wall(0.024, 0.018, 0.026, 7, -0.055, 0.045, 0.02, C.wood); } }
  // le drone de livraison qui tourne au-dessus du verger, sa caisse pendue
  { const c: V3 = [CX, TOP + 0.27, CZ + 0.04], piv = f.w(...c), q = K.turn(piv, [0, 1, 0], 0.4), x = 0, z = 0.33; q.box(0.062, 0.02, 0.05, x, 0, z, WHITE); q.box(0.03, 0.012, 0.03, x, 0.02, z, 0x3a424c); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { q.box(0.05, 0.005, 0.006, x + a * 0.045, 0.012, z + b * 0.026, 0x6a7480); q.cyl(0.028, 0.028, 0.003, 8, x + a * 0.068, 0.02, z + b * 0.03, 0xc8dce4); } q.box(0.02, 0.006, 0.004, x + 0.015, 0.006, z + 0.026, NEON, 0, 'neon'); q.box(0.003, 0.035, 0.003, x, -0.035, z, 0x3a424c); q.box(0.06, 0.03, 0.045, x, -0.064, z, C.wood); for (let k = 0; k < 3; k++) q.add(octa(0.015), x - 0.018 + k * 0.018, -0.03, z, [0xe8402e, 0x8ad05a, 0xf28a2e][k]); }
  // le robot grimpeur sur le montant de gauche, un panier au dos
  { const g = at(f, CX - HALF, 1.02, CZ + HALF, 0); g.box(0.052, 0.07, 0.03, 0, 0, 0.03, WHITE); g.box(0.04, 0.026, 0.028, 0, 0.075, 0.032, 0x2c3440); for (const s of [-1, 1]) { g.plate(0.009, 0.009, 0.004, s * 0.01, 0.084, 0.046, NEON, 'neon'); for (const [a, b] of [[0.06, 0.1], [0.014, -0.03]]) { g.tube([s * 0.024, a, 0.03], [s * 0.058, (a + b) / 2, 0.045], 0.005, 0x8a949e, false, 4); g.tube([s * 0.058, (a + b) / 2, 0.045], [s * 0.022, b, 0.012], 0.005, 0x8a949e, false, 4); } } g.wall(0.026, 0.02, 0.036, 7, 0, 0.006, 0.066, C.wood); for (let k = 0; k < 3; k++) g.add(octa(0.012), -0.012 + k * 0.012, 0.044, 0.066, 0xe85a7a); }
  // le marché entre les pieds : l'étal, le marchand, les clientes, celui qui rentre avec un légume plus grand que lui
  f.shell('b', 0.3, 0.068, 0.07, CX + 0.0, 0, 0.17, dk(WOOD, 1.08)); f.box(0.32, 0.008, 0.084, CX, 0.068, 0.17, WHITE); [[0xe8402e, 0], [0xf2c23a, 1], [0x8ad05a, 2]].forEach(([c, k]) => crate(f, CX - 0.1 + k * 0.1, 0.076, 0.17, 0, c)); f.box(0.12, 0.14, 0.1, CX + 0.02, 0, -0.16, 0xcdeee0, true); for (const y of [0.05, 0.1]) f.box(0.124, 0.006, 0.104, CX + 0.02, y, -0.16, NEON, 'neon');
  folk(K, f, CX - 0.02, 0.095, 0, 0x3a8a6a, { apron: WHITE, legs: 0x3a3a4a, beard: [0x5a3a24, 0.03], L: [-0.05, 0.1, 0.045], work: { s: 1, amp: 0.3, freq: 1.1, tool: (h, a) => h.ball(0.014, a[0], a[1] + 0.012, a[2], 0xe8402e) }, R: [0.045, 0.125, 0.05] });
  { const m = folk(K, f, CX - 0.12, 0.3, PI - 0.2, 0xe87a9a, { skirt: 0x8a3a5a, long: true, hair: 0xc8843a, R: [0.03, 0.115, 0.05], L: [-0.055, 0.08, 0.01] }); m.wall(0.026, 0.02, 0.028, 7, -0.058, 0.048, 0.01, C.wood); }
  { const g = f.sub(0.2, 0.36, 0.7); folk(K, g, 0, 0, 0, 0x4a6ab8, { legs: 0x5a4a3a, step: 0.026, hat: 'cap', hatColor: 0xd2483a, L: [-0.03, 0.145, 0.03], R: [0.03, 0.17, -0.01] }); tilted(g, 0.012, 0.175, -0.01, PI / 2 + 0.2, 0.24, (h) => { h.add(new THREE.CapsuleGeometry(0.024, 0.13, 1, 7).rotateZ(PI / 2), 0, 0.03, 0, 0x7a3a9a); h.add(new THREE.CylinderGeometry(0.02, 0.028, 0.02, 6).rotateZ(-PI / 2), 0.092, 0.03, 0, 0x5aae4a); h.tube([0.1, 0.03, 0], [0.13, 0.042, 0], 0.006, 0x5aae4a, false, 4); }); }
  { const g = f.sub(0.07, 0.41, 2.6, 0.74); folk(K, g, 0, 0, 0, 0xf2c23a, { legs: 0x4a6a9a, hair: 0x6a3a22, long: true, L: [-0.045, 0.075, 0.01], R: [0.05, 0.215, 0.04] }); }
  bicycle(f, 0.37, 0.12, 0.5, NEON);
  // la pantoufle du géant, devenue jardinière
  { const g = f.sub(-0.31, 0.33, 0.55), S = [0x5a7ac8, 0xd2604a, 0x7a5aa8][v]; g.add(new THREE.SphereGeometry(0.066, 8, 3, 0, PI * 2, 0, PI / 2).scale(0.95, 0.9, 1.35), 0, 0.012, 0.045, S); g.shell('tb', 0.118, 0.034, 0.12, 0, 0.012, -0.03, S); g.wall(0.058, 0.06, 0.04, 9, 0, 0.012, -0.08, dk(S, 0.95)); g.box(0.13, 0.012, 0.2, 0, 0, -0.005, 0xe8dcc0); g.wall(0.064, 0.06, 0.012, 9, 0, 0.05, -0.08, WHITE); g.add(new THREE.PlaneGeometry(0.11, 0.13).rotateX(-PI / 2), 0, 0.045, -0.05, SOIL); g.add(octa(0.024), 0, 0.074, 0.075, WHITE); for (let k = 0; k < 6; k++) { const x = -0.03 + (k % 2) * 0.06, z = -0.11 + Math.floor(k / 2) * 0.042; g.wall(0.0, 0.007, 0.05 + H(k, 7) * 0.02, 3, x, 0.045, z, 0x5aa04a); g.add(octa(0.021, 1, 0.7, 1), x, 0.1 + H(k, 7) * 0.02, z, [0xf2c84b, 0xff8ab0, WHITE, 0xe8503e][k % 4]); } }
}

/** De loin : le meuble, ses six tiroirs de couleur, leurs cultures en blocs, le haricot et son nuage */
function far(q: Parts, v: number) {
  const f = new Lean(q), WOOD = [0xb07a4c, 0xe2c490, 0x8a5a48][v], RUG = [0xc8483e, 0x3f7a8a, 0x5a7a4a][v], g = f.sub(CX, CZ);
  f.add(new THREE.CircleGeometry(0.475, 14).rotateX(-PI / 2), 0, 0.002, 0, RUG); f.add(new THREE.CircleGeometry(0.39, 14).rotateX(-PI / 2), 0, 0.004, 0, 0xf2dcae); for (const a of [-1, 1]) for (const b of [-1, 1]) g.shell('tb', 0.05, FOOT, 0.05, a * 0.2, 0, b * 0.2, dk(WOOD, 0.9));
  g.box(0.5, 0.034, 0.5, 0, FOOT - 0.034, 0, dk(WOOD, 0.9)); g.shell('tb', 0.46, TOP - FOOT, 0.46, 0, FOOT, 0, dk(WOOD, 0.75)); g.box(0.57, 0.048, 0.57, 0, TOP - 0.026, 0, WOOD); g.plate(0.53, 0.012, 0.53, 0, TOP + 0.022, 0, 0x8abf5c);
  DRAWERS.forEach(({ c, pull, side }, i) => { const h = at(f, CX, FOOT + i * LV, CZ, side ? PI / 2 : 0), zf = HALF + pull; h.box(0.436, 0.094, pull, 0, 0.01, HALF + pull / 2, c); h.shell('b', 0.38, 0.06 + (i % 2) * 0.03, pull - 0.03, 0, 0.1, HALF + pull / 2 - 0.01, [0x7ac84a, 0x9a5a9a, 0xe8b83e, 0x4aa04a, 0xc87a3a, 0x5fb04a][i]); h.plate(0.36, 0.05, 0.004, 0, LV - 0.06, HALF, PINK, 'neon'); h.box(0.03, 0.03, 0.03, 0, 0.045, zf + 0.015, BRASS); h.box(0.482, 0.014, 0.482, 0, 0, 0, dk(WOOD, 1.06)); for (const s of [-1, 1, 2]) at(h, 0, 0, 0, (s * PI) / 2).plate(0.34, 0.17, 0.006, 0, 0.05, HALF, 0xcdeee0, true); });
  f.tube([0.275, 1.75, -0.22], [0.265, 2.08, -0.2], 0.018, 0x5cae4c, false, 4); f.tube([0.265, 2.08, -0.2], [0.05, 2.56, -0.17], 0.018, 0x5cae4c, false, 4); for (const [a, r] of [[0, 0.08], [0.09, 0.055], [-0.09, 0.058]]) f.ball(r, 0.04 + a, 2.6, -0.16, 0xfafcff, false, 1.15, 0.62, 1); f.box(0.06, 0.08, 0.05, 0.04, 2.63, -0.16, 0xf0dcc0); f.cone(0.03, 0.05, 5, 0.04, 2.71, -0.16, [0xd2483a, 0x5a7ac8, 0x5a9a7a][v]);
  for (const [x, z] of [[-0.2, -0.24], [-0.07, -0.29], [-0.22, -0.04]]) { f.shell('tb', 0.02, 0.09, 0.02, x, TOP + 0.03, z, 0x7a5638); f.ball(0.07, x, TOP + 0.15, z, 0x5fae4c); }
  f.box(0.32, 0.076, 0.084, CX, 0, 0.17, WHITE); f.box(0.28, 0.03, 0.06, CX, 0.076, 0.17, 0xe8802e); blob(f, CX - 0.12, 0.3, 0, 0xe87a9a); blob(f, 0.2, 0.36, 0, 0x4a6ab8); blob(f, 0.07, 0.41, -0.03, 0xf2c23a); f.box(0.13, 0.08, 0.2, -0.31, 0, 0.33, [0x5a7ac8, 0xd2604a, 0x7a5aa8][v]);
}

/** La ferme verticale, variante `v` ; la version de loin si le kit la prend */
export function vfarmModel(p: Parts, K: ModelKit, v: number) { const w = ((v % 3) + 3) % 3; tower(p, K, w); if (K.far) far(K.far(), w); }
