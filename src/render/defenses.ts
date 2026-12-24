import * as THREE from 'three';
import { Parts } from './parts';
import { TEAM_A, TEAM_B, TEAM_BANNER, TEAM_FLAG } from './teamPaint';
import { hash2 } from '../core/rng';

/**
 * La caserne (2 × 2) à chaque âge ; la tour de garde est dans `watchtower.ts`. Même faction à tous les âges
 * (oriflamme rouge à liseré d'or, boule dorée au faîte) et même plan (porte face à +z, entrée de la cour devant), mais le style
 * change : pierre claire et bois (Antiquité), pierre et hourds (Moyen Âge), brique et tôle (industriel), béton et radar
 * (moderne), composite et anneaux lumineux (futuriste). Les aides du moteur de modèles (cheminées, pièces qui se balancent)
 * arrivent par `DefKit` pour ne pas importer models.ts
 */
type V3 = [number, number, number];
export interface DefKit {
  sway: (pivot: V3, axis: V3, amp: number, freq: number) => Parts;
  smoke: (x: number, y: number, z: number, kind: number) => void;
  turn: (pivot: V3, axis: V3, speed: number) => Parts;
  pipe: (p: Parts, a: V3, b: V3, r: number, color: number) => void;
  roof: (p: Parts, x: number, y: number, z: number, o: { w: number; d: number; h: number; color: number; wall: number; ry?: number; len?: number; dx?: number; ov?: number; tiles?: boolean; courses?: boolean; rows?: boolean }) => void;
}

const RED = 0xc8402e, GOLD = 0xe8c66a, FLAME = 0xffb15c, WARM = 0xffd890, IRON = 0x4a4f56;
const H = (i: number, k: number) => hash2(i, k, 77);
const dk = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const PI = Math.PI;

/** Point à `r` du centre dans la direction de la face `a` (0 = +z, la porte), décalé de `u` le long de la face */
const fx = (a: number, r: number, u = 0) => Math.sin(a) * r + Math.cos(a) * u;
const fz = (a: number, r: number, u = 0) => Math.cos(a) * r - Math.sin(a) * u;
/** Boîte posée contre la face `a` (w le long de la face, d en profondeur) */
function onFace(p: Parts, a: number, r: number, u: number, y: number, w: number, h: number, d: number, color: number, glow = false) {
  p.box(w, h, d, fx(a, r, u), y, fz(a, r, u), color, a, glow);
}

/** Drapeau du village : mât, boule dorée, toile au blason du joueur qui flotte au vent (les remparts le partagent) */
export function flag(p: Parts, kit: DefKit, x: number, y: number, z: number, h: number, w = 0.16, ht = 0.09, pole = 0x7a6355) {
  p.cyl(0.008, 0.011, h, 5, x, y, z, pole);
  p.sphere(0.017, x, y + h + 0.008, z, GOLD);
  const f = kit.sway([x, 0, z], [0, 1, 0], 0.35, 0.9), top = y + h - 0.015;
  // la toile un peu plus longue que l'ancienne oriflamme (sa queue) : l'emblème et la forme du blason s'y dessinent
  f.box(w + 0.03, ht, 0.006, (w + 0.03) / 2 + 0.008, top - ht, 0, TEAM_FLAG);
}

/** Torche murale : support, coupelle, flamme qui luit la nuit */
function torch(p: Parts, x: number, y: number, z: number, wood = 0x6e523c) {
  p.cyl(0.009, 0.012, 0.13, 5, x, y, z, wood);
  p.cyl(0.024, 0.012, 0.03, 6, x, y + 0.12, z, 0x4a4f56);
  p.box(0.038, 0.055, 0.038, x, y + 0.15, z, FLAME, 0, true);
}

/** Tonneau cerclé de fer */
function barrel(p: Parts, x: number, z: number, s = 1, c = 0x9a7550) {
  p.cyl(0.05 * s, 0.045 * s, 0.11 * s, 8, x, 0, z, c);
  p.cyl(0.054 * s, 0.054 * s, 0.012 * s, 8, x, 0.02 * s, z, IRON);
  p.cyl(0.054 * s, 0.054 * s, 0.012 * s, 8, x, 0.08 * s, z, IRON);
}
function crate(p: Parts, x: number, y: number, z: number, s: number, ry = 0, c = 0xa8805a) {
  p.box(s, s, s, x, y, z, c, ry);
  p.box(s + 0.008, 0.012, s + 0.008, x, y + s * 0.45, z, dk(c, 0.78), ry);
  p.box(s + 0.008, 0.012, s + 0.008, x, y + s * 0.05, z, dk(c, 0.78), ry);
}


/* ------------------------------------------------------------------------------------------------------------------ */
/* ANTIQUITÉ : tour carrée de pierre claire à chaînages, poutres, galerie de bois sous un toit de chaume                */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Anneau sans couvercles (cylindre ouvert) : assise, ceinture, bague */
function band(p: Parts, rt: number, rb: number, h: number, seg: number, y: number, color: number, ry = 0, x = 0, z = 0, glow = false) {
  p.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, true).translate(0, h / 2, 0), x, y, z, color, ry, glow);
}

/** Arc de porte : deux jambages, voussoirs en plein cintre autour d'un vantail de chêne cloué */
function archDoor(p: Parts, a: number, r: number, y: number, w: number, h: number, stone: number, wood: number) {
  const x = fx(a, r), z = fz(a, r);
  onFace(p, a, r + 0.004, 0, y, w, h - w / 2, 0.026, wood);
  p.add(new THREE.CylinderGeometry(w / 2, w / 2, 0.026, 8, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2).translate(0, 0, 0), x + Math.sin(a) * 0.004, y + h - w / 2, z + Math.cos(a) * 0.004, wood, a);
  for (const s of [-1, 1]) onFace(p, a, r + 0.012, s * (w / 2 + 0.02), y - 0.005, 0.04, h - w / 2 + 0.03, 0.05, stone);
  p.add(new THREE.TorusGeometry(w / 2 + 0.02, 0.022, 4, 8, PI), x + Math.sin(a) * 0.012, y + h - w / 2, z + Math.cos(a) * 0.012, stone, a);
  onFace(p, a, r + 0.014, 0, y + h + 0.02, 0.04, 0.04, 0.05, dk(stone, 0.9));
  for (const yy of [y + 0.07, y + 0.16]) onFace(p, a, r + 0.02, 0, yy, w, 0.014, 0.026, IRON);
  onFace(p, a, r + 0.03, w * 0.28, y + h * 0.4, 0.02, 0.02, 0.014, GOLD);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* MOYEN ÂGE : donjon octogonal à contreforts, hourds de bois sous un toit d'ardoise, bannières et écus                  */
/* ------------------------------------------------------------------------------------------------------------------ */


/** Plaque inclinée autour de x (rx) : auvents de tôle, pans de verre, rampes */
function tilt(p: Parts, w: number, h: number, d: number, x: number, y: number, z: number, color: number, rx: number, ry = 0, glow = false) {
  p.add(new THREE.BoxGeometry(w, h, d), x, y, z, color, ry, glow, 0, rx);
}
/** Fenêtre à encadrement, appui, linteau et croisillon, contre la face `a` ; `lit` : vitres qui luisent la nuit */
function win(p: Parts, a: number, r: number, u: number, y: number, w: number, h: number, frame: number, lit: boolean, glass = 0xffd890, cross = true) {
  onFace(p, a, r, u, y, w, h, 0.03, lit ? glass : dk(glass, 0.3), lit);
  onFace(p, a, r + 0.004, u, y + h, w + 0.04, 0.02, 0.05, frame); onFace(p, a, r + 0.008, u, y - 0.016, w + 0.04, 0.016, 0.06, frame);
  for (const s of [-1, 1]) onFace(p, a, r + 0.002, u + s * (w / 2 + 0.008), y, 0.016, h, 0.045, frame);
  if (cross) { onFace(p, a, r + 0.012, u, y, 0.008, h, 0.01, frame); onFace(p, a, r + 0.012, u, y + h * 0.5, w, 0.008, 0.01, frame); }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* INDUSTRIEL : tour de brique à pilastres, guérite de tôle vitrée, projecteur, cheminée-vigie, chaudière et télégraphe  */
/* ------------------------------------------------------------------------------------------------------------------ */

/* ------------------------------------------------------------------------------------------------------------------ */
/* MODERNE : blockhaus et fût de béton, cabine de contrôle vitrée, radar tournant, mât d'antennes, projecteurs, drapeau  */
/* ------------------------------------------------------------------------------------------------------------------ */

/* ------------------------------------------------------------------------------------------------------------------ */
/* FUTURISTE : mât effilé de composite à anneaux lumineux, nacelle vitrée, balise, drone de garde, panneaux de bouclier  */
/* ------------------------------------------------------------------------------------------------------------------ */


/* ================================================================================================================== */
/* CASERNES (2 × 2) : logis au fond (z < -0.19), cour d'exercice devant, entrée de la cour face à +z, mât et drapeau       */
/* ================================================================================================================== */

/** Mannequin d'entraînement : poteau, traverse, corps de paille ou de toile, tête casquée, bouclier et épée de bois */
function dummy(p: Parts, x: number, z: number, ry: number, body = 0xdcc080, post = 0x7a6355, shieldC = TEAM_A, metal = 0x9aa3ad) {
  p.cyl(0.014, 0.017, 0.22, 5, x, 0, z, post);
  p.box(0.16, 0.02, 0.02, x, 0.15, z, post, ry);
  p.cyl(0.04, 0.046, 0.1, 6, x, 0.07, z, body);
  p.sphere(0.034, x, 0.215, z, body, 0, 1);
  p.cone(0.037, 0.03, 6, x, 0.23, z, metal);
  p.add(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 10).rotateX(PI / 2), x + Math.sin(ry) * 0.05 + Math.cos(ry) * 0.06, 0.12, z + Math.cos(ry) * 0.05 - Math.sin(ry) * 0.06, shieldC, ry);
  p.box(0.01, 0.12, 0.014, x - Math.cos(ry) * 0.075, 0.1, z + Math.sin(ry) * 0.075, 0x9a7550, ry);
}

/** Râtelier : deux montants, deux traverses, lances (ou fusils, ou lames) debout, boucliers appuyés */
function rack(p: Parts, x: number, z: number, ry: number, n = 6, kind: 'spear' | 'rifle' = 'spear', wood = 0x7a6355) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const q = (u: number, h: number, y: number, w: number, hh: number, d: number, col: number) => p.box(w, hh, d, x + u * c, y, z - u * s, col, ry);
  for (const u of [-n * 0.035 - 0.02, n * 0.035 + 0.02]) q(u, 0, 0, 0.016, 0.18, 0.02, wood);
  q(0, 0, 0.06, n * 0.07 + 0.06, 0.014, 0.024, wood); q(0, 0, 0.16, n * 0.07 + 0.06, 0.014, 0.024, wood);
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 0.07, px = x + u * c, pz = z - u * s;
    if (kind === 'spear') { p.cyl(0.004, 0.004, 0.34, 3, px, 0.02, pz, 0x9a7550); p.cone(0.011, 0.04, 4, px, 0.36, pz, 0xb8bec6); }
    else { p.box(0.012, 0.3, 0.012, px, 0.02, pz, 0x3a3f46, ry); p.box(0.014, 0.1, 0.02, px, 0.02, pz, 0x6e523c, ry); }
  }
}

/** Cheval au repos, de profil dans le sens de `ry` (+z local = la tête) : corps, encolure, tête, crinière, queue, quatre jambes */
function horse(p: Parts, x: number, z: number, ry: number, coat: number, mane = 0x2a2420) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (u: number, v: number): [number, number] => [x + u * c + v * s, z - u * s + v * c];
  const put = (u: number, v: number, y: number, w: number, h: number, d: number, col: number, rz = 0) => { const [px, pz] = P(u, v); p.box(w, h, d, px, y, pz, col, ry, false, rz); };
  put(0, 0, 0.095, 0.085, 0.085, 0.2, coat);
  put(0, 0.1, 0.125, 0.07, 0.07, 0.06, dk(coat, 1.05));
  const [nx, nz] = P(0, 0.115); p.add(new THREE.BoxGeometry(0.05, 0.1, 0.05), nx, 0.19, nz, coat, ry, false, 0, 0.5);
  const [hx, hz] = P(0, 0.155); p.add(new THREE.BoxGeometry(0.04, 0.045, 0.09), hx, 0.255, hz, dk(coat, 0.95), ry, false, 0, -0.5);
  put(0, 0.115, 0.215, 0.012, 0.07, 0.04, mane, 0);
  put(0, -0.1, 0.12, 0.02, 0.1, 0.02, mane); put(0, -0.115, 0.07, 0.018, 0.08, 0.018, mane);
  for (const [u, v] of [[-0.028, 0.075], [0.028, 0.075], [-0.028, -0.075], [0.028, -0.075]]) put(u, v, 0, 0.02, 0.1, 0.02, dk(coat, 0.85));
  put(-0.012, 0.172, 0.285, 0.012, 0.022, 0.012, dk(coat, 0.8)); put(0.012, 0.172, 0.285, 0.012, 0.022, 0.012, dk(coat, 0.8));
}

/** Botte de foin ou de paille, légèrement tournée */
function hay(p: Parts, x: number, y: number, z: number, ry = 0, c = 0xdcc080) {
  p.box(0.12, 0.07, 0.07, x, y, z, c, ry); p.box(0.124, 0.008, 0.074, x, y + 0.02, z, dk(c, 0.7), ry); p.box(0.124, 0.008, 0.074, x, y + 0.05, z, dk(c, 0.7), ry);
}

/** Palissade de piquets pointus (boîtes à pointe de pyramide), de (x0, z0) à (x1, z1), deux liens de corde */
function stakes(p: Parts, x0: number, z0: number, x1: number, z1: number, wood: number, h = 0.2, step = 0.1, tipC = 0) {
  const len = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(len / step)), a = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= k; i++) {
    const x = x0 + ((x1 - x0) * i) / k, z = z0 + ((z1 - z0) * i) / k, hh = h + 0.025 * ((i * 7) % 3) - 0.02;
    p.box(0.052, hh, 0.052, x, 0, z, dk(wood, 0.88 + 0.2 * H(i, 11)), a); p.pyramid(0.054, 0.045, 0.054, x, hh, z, tipC || dk(wood, 1.1), a);
  }
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  for (const y of [0.05, 0.13]) p.box(0.014, 0.012, len, mx, y, mz, 0x6e523c, a);
}

/** Les piliers de l'entrée de la cour (x = ±0.26, z = R) : poteaux, traverse portant une bannière, torches */
function gateway(p: Parts, kit: DefKit, R: number, wood: number, torchOn = true, h = 0.36) {
  for (const s of [-1, 1]) { p.box(0.06, h, 0.06, s * 0.27, 0, R, wood); p.pyramid(0.07, 0.05, 0.07, s * 0.27, h, R, dk(wood, 1.1)); if (torchOn) torch(p, s * 0.27, 0.2, R + 0.05); }
  p.box(0.6, 0.035, 0.04, 0, h - 0.07, R, wood);
  p.box(0.13, 0.17, 0.008, 0, h - 0.255, R + 0.026, TEAM_BANNER); p.box(0.13, 0.014, 0.01, 0, h - 0.092, R + 0.028, TEAM_B);
}

/** Feu de camp : cercle de pierres, bûches croisées, flamme qui luit */
function firePit(p: Parts, x: number, z: number) {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; p.sphere(0.022, x + Math.sin(a) * 0.06, 0.006, z + Math.cos(a) * 0.06, dk(0x9a948c, 0.8 + 0.3 * H(i, 12)), 0, 0.7); }
  p.box(0.1, 0.02, 0.02, x, 0.012, z, 0x5a4230, 0.5); p.box(0.1, 0.02, 0.02, x, 0.012, z, 0x5a4230, -0.5);
  p.box(0.05, 0.06, 0.05, x, 0.03, z, FLAME, 0, true);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* ANTIQUITÉ : logis crépi à colombages et portique, toit de tuiles, cour à palissade, chevaux à l'attache, mannequins     */
/* ------------------------------------------------------------------------------------------------------------------ */
function barracksAntique(p: Parts, kit: DefKit) {
  const plaster = 0xe4d8bc, stoneC = 0xa89c82, wd = 0x9a7550, wdd = 0x6e523c, tile = 0xd9805e, bz = -0.5, W = 1.56, D = 0.6, zf = bz + D / 2, zb = bz - D / 2, R = 0.88;
  p.box(1.7, 0.01, 1.0, 0, 0, 0.36, 0xcdb08a);
  for (let i = 0; i < 20; i++) p.sphere(0.02 + 0.015 * H(i, 14), -0.8 + (1.6 * i) / 19, 0.004, 0.33 + 0.5 * H(i, 15) * (i % 2 ? 1 : -0.2) * 0.9, dk(0xb8a37a, 0.9 + 0.2 * H(i, 16)), 0, 0.4);
  // le logis : soubassement de moellons, murs crépis, colombage, ceintures
  p.box(W + 0.06, 0.09, D + 0.06, 0, 0, bz, stoneC);
  for (let i = 0; i < 26; i++) p.sphere(0.03 + 0.016 * H(i, 17), -0.76 + (1.52 * i) / 25, 0.03, zf + 0.04 + 0.01 * H(i, 18), dk(stoneC, 0.82 + 0.3 * H(i, 19)), 0, 0.6);
  p.box(W, 0.34, D, 0, 0.09, bz, plaster);
  for (const z of [zf + 0.012, zb - 0.012]) {
    p.box(W + 0.01, 0.026, 0.02, 0, 0.09, z, wd); p.box(W + 0.01, 0.026, 0.02, 0, 0.405, z, wd);
    for (let i = 0; i <= 8; i++) p.box(0.03, 0.34, 0.022, -W / 2 + 0.03 + ((W - 0.06) * i) / 8, 0.09, z, wdd);
  }
  for (const [x0, x1] of [[-0.78, -0.585], [0.585, 0.78]]) for (const z of [zf + 0.014, zb - 0.014]) { kit.pipe(p, [x0 + 0.02, 0.12, z], [x1 - 0.02, 0.4, z], 0.009, wd); kit.pipe(p, [x1 - 0.02, 0.12, z], [x0 + 0.02, 0.4, z], 0.009, wd); }
  for (const s of [-1, 1]) { p.box(0.02, 0.34, D + 0.02, s * (W / 2 + 0.0), 0.09, bz, wdd); for (let k = 0; k < 3; k++) p.box(0.026, 0.026, D + 0.03, s * W / 2, 0.14 + k * 0.1, bz, wd); }
  // fenêtres à volets de bois : trois de chaque côté de la porte, derrière aussi
  for (const x of [-0.6, -0.4, 0.4, 0.6]) {
    p.box(0.085, 0.1, 0.02, x, 0.24, zf + 0.004, WARM, 0, true); p.box(0.11, 0.016, 0.04, x, 0.225, zf + 0.012, stoneC); p.box(0.1, 0.014, 0.034, x, 0.34, zf + 0.01, stoneC);
    for (const s of [-1, 1]) p.box(0.04, 0.11, 0.012, x + s * 0.062, 0.235, zf + 0.022, wd, s * 0.3);
    p.box(0.07, 0.1, 0.02, x, 0.24, zb - 0.004, WARM, 0, true);
  }
  // le portique : deux colonnes, entablement, fronton, porte, marches
  p.box(0.17, 0.27, 0.026, 0, 0.09, zf + 0.012, 0x6e4a32); for (const x of [-0.04, 0.04]) p.box(0.004, 0.27, 0.03, x, 0.09, zf + 0.012, wdd);
  for (const s of [-1, 1]) { p.cyl(0.026, 0.03, 0.31, 8, s * 0.15, 0.09, zf + 0.15, 0xe8dcc0); p.box(0.07, 0.025, 0.07, s * 0.15, 0.4, zf + 0.15, stoneC); p.box(0.06, 0.02, 0.06, s * 0.15, 0.09, zf + 0.15, stoneC); }
  p.box(0.4, 0.045, 0.2, 0, 0.425, zf + 0.1, 0xe8dcc0); p.gable(0.2, 0.1, 0.44, 0, 0.47, zf + 0.1, tile, PI / 2);
  p.box(0.1, 0.05, 0.02, 0, 0.45, zf + 0.21, TEAM_A); p.box(0.1, 0.012, 0.022, 0, 0.45, zf + 0.21, TEAM_B);
  for (let k = 0; k < 3; k++) p.box(0.34 + k * 0.04, 0.06 - k * 0.02, 0.06, 0, 0, zf + 0.22 + k * 0.05, dk(stoneC, 1.0 + k * 0.06));
  for (const s of [-1, 1]) torch(p, s * 0.23, 0.18, zf + 0.04);
  // toit de tuiles, faîtage de tuiles rondes, cheminée à fumée
  kit.roof(p, 0, 0.43, bz, { w: W, d: D, h: 0.3, color: tile, wall: plaster, len: W + 0.14, ov: 0.1, tiles: true });
  p.box(W + 0.14, 0.03, 0.045, 0, 0.72, bz, dk(tile, 0.8)); for (let i = 0; i < 14; i++) p.cyl(0.026, 0.026, 0.05, 6, -W / 2 - 0.05 + (i * (W + 0.1)) / 13, 0.725, bz, dk(tile, 0.9 + 0.12 * H(i, 20)));
  p.box(0.1, 0.2, 0.1, -0.5, 0.6, bz - 0.1, stoneC); p.box(0.13, 0.025, 0.13, -0.5, 0.8, bz - 0.1, dk(stoneC, 0.8)); kit.smoke(-0.5, 0.84, bz - 0.1, 0);
  for (const s of [-1, 1]) p.box(0.02, 0.05, 0.06, s * 0.7, 0.43, zf + 0.09, wd);
  // la palissade, le portail, le mât du drapeau
  stakes(p, -R, -0.14, -R, R, wd, 0.22, 0.1); stakes(p, R, -0.14, R, R, wd, 0.22, 0.1); stakes(p, -R, R, -0.31, R, wd, 0.22, 0.1); stakes(p, 0.31, R, R, R, wd, 0.22, 0.1);
  gateway(p, kit, R, wdd);
  flag(p, kit, 0.6, 0.0, 0.62, 0.62, 0.17, 0.1);
  // cour : mannequins, cible de paille, râtelier, foyer, jarres, foin et chevaux à l'attache
  for (const [x, z, r] of [[-0.45, 0.38, 0.3], [-0.15, 0.58, -0.2], [0.1, 0.32, 0.1]] as V3[]) dummy(p, x, z, r);
  p.cyl(0.085, 0.085, 0.022, 10, -0.6, 0.0, 0.62, 0x6e523c); p.add(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 10).rotateX(PI / 2), -0.6, 0.16, 0.66, 0xdcc080, 0.3);
  p.add(new THREE.TorusGeometry(0.06, 0.008, 4, 12), -0.6, 0.16, 0.672, RED, 0.3); p.add(new THREE.TorusGeometry(0.03, 0.006, 4, 10), -0.6, 0.16, 0.674, 0xf2efe6, 0.3);
  kit.pipe(p, [-0.6, 0.02, 0.62], [-0.6, 0.16, 0.66], 0.008, wdd); kit.pipe(p, [-0.66, 0.02, 0.58], [-0.6, 0.16, 0.66], 0.006, wdd); kit.pipe(p, [-0.54, 0.02, 0.58], [-0.6, 0.16, 0.66], 0.006, wdd);
  rack(p, -0.55, -0.1, 0, 6); rack(p, 0.55, -0.08, 0, 5);
  firePit(p, -0.2, 0.1);
  for (let i = 0; i < 3; i++) { p.cyl(0.04, 0.035, 0.09, 8, -0.78 + i * 0.1, 0.0, -0.1 + (i % 2) * 0.05, 0xc88a52); p.sphere(0.04, -0.78 + i * 0.1, 0.075, -0.1 + (i % 2) * 0.05, 0xc88a52, 0, 0.7); p.cyl(0.02, 0.03, 0.04, 6, -0.78 + i * 0.1, 0.13, -0.1 + (i % 2) * 0.05, 0xc88a52); }
  p.box(0.012, 0.1, 0.012, 0.78, 0, 0.0, wdd); p.box(0.012, 0.1, 0.012, 0.78, 0, 0.5, wdd); p.box(0.014, 0.014, 0.52, 0.78, 0.08, 0.25, wd);
  horse(p, 0.7, 0.12, PI / 2, 0x7a4a2a); horse(p, 0.7, 0.36, PI / 2, 0xd8d0c0, 0x8a8478);
  hay(p, 0.6, 0, 0.55, 0.3); hay(p, 0.66, 0, 0.64, -0.2); hay(p, 0.64, 0.07, 0.58, 0.1);
  p.box(0.2, 0.06, 0.07, 0.4, 0, 0.55, wd); p.box(0.18, 0.012, 0.05, 0.4, 0.06, 0.55, 0x8fd0e0);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* MOYEN ÂGE : logis de pierre à étage de colombage et toit d'ardoise, tourelle d'escalier, enceinte crénelée à porterie  */
/* ------------------------------------------------------------------------------------------------------------------ */
function barracksMedieval(p: Parts, kit: DefKit) {
  const stone = 0xbdb5a7, stoneD = 0x8d867b, plaster = 0xe8dcc0, wd = 0x7a5a3c, wdd = 0x54402c, slate = 0x6f6a8a, bz = -0.5, W = 1.56, D = 0.62, zf = bz + D / 2, zb = bz - D / 2, R = 0.88;
  p.box(1.7, 0.01, 1.0, 0, 0, 0.36, 0xc4a77e);
  for (let i = 0; i < 24; i++) p.box(0.1, 0.006, 0.07, -0.8 + 0.07 * i, 0.008, 0.2 + 0.6 * H(i, 21), dk(0xb8a37a, 0.9 + 0.2 * H(i, 22)), H(i, 23));
  // rez-de-chaussée de pierre en assises, chaînages, soubassement
  p.box(W + 0.06, 0.07, D + 0.06, 0, 0, bz, stoneD);
  p.box(W, 0.2, D, 0, 0.07, bz, stone);
  for (let i = 1; i < 4; i++) { p.box(W + 0.008, 0.008, D + 0.008, 0, 0.07 + i * 0.05, bz, dk(stone, 0.84 + 0.12 * H(i, 24))); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) { const long = (i + (sx > 0 ? 1 : 0)) % 2; p.box(long ? 0.1 : 0.06, 0.044, long ? 0.06 : 0.1, sx * (W / 2 - 0.04), 0.075 + i * 0.05, bz + sz * (D / 2 - 0.04), dk(stoneD, 0.95 + 0.15 * H(i + sx + 2 * sz + 4, 25))); }
  // étage de colombage en encorbellement sur solives
  p.box(W + 0.05, 0.026, D + 0.05, 0, 0.27, bz, wdd);
  for (let i = 0; i <= 14; i++) p.box(0.028, 0.026, 0.05, -W / 2 + 0.03 + ((W - 0.06) * i) / 14, 0.25, zf + 0.012, wd);
  p.box(W + 0.04, 0.2, D + 0.04, 0, 0.296, bz, plaster);
  for (const z of [zf + 0.024, zb - 0.024]) {
    p.box(W + 0.05, 0.024, 0.02, 0, 0.296, z, wdd); p.box(W + 0.05, 0.024, 0.02, 0, 0.472, z, wdd);
    for (let i = 0; i <= 10; i++) p.box(0.028, 0.2, 0.02, -W / 2 + 0.02 + ((W - 0.04) * i) / 10, 0.296, z, wdd);
    for (const x of [-0.63, -0.3, 0.3, 0.63]) { kit.pipe(p, [x - 0.07, 0.3, z], [x + 0.07, 0.47, z], 0.007, wd); }
  }
  // fenêtres de pierre à meneaux (rez) et fenêtres à petits carreaux (étage), porte à arc, ferrures
  for (const x of [-0.6, -0.36, 0.36, 0.6]) win(p, 0, zf + 0.006, x, 0.12, 0.06, 0.1, stoneD, true, 0xffd890);
  for (const x of [-0.5, -0.18, 0.18, 0.5]) { p.box(0.09, 0.11, 0.02, x, 0.33, zf + 0.03, WARM, 0, true); p.box(0.01, 0.11, 0.024, x, 0.33, zf + 0.033, wdd); p.box(0.09, 0.01, 0.024, x, 0.38, zf + 0.033, wdd); for (const s of [-1, 1]) p.box(0.036, 0.11, 0.012, x + s * 0.066, 0.33, zf + 0.04, wd, s * 0.3); }
  archDoor(p, 0, zf + 0.004, 0.07, 0.17, 0.22, stoneD, 0x5e4630);
  for (const s of [-1, 1]) torch(p, s * 0.19, 0.17, zf + 0.04, wdd);
  for (let k = 0; k < 2; k++) p.box(0.3 + k * 0.04, 0.05 - k * 0.025, 0.06, 0, 0, zf + 0.04 + k * 0.05, dk(stoneD, 1.0 + k * 0.08));
  // toit d'ardoise, deux lucarnes, deux cheminées qui fument, épis de faîtage
  kit.roof(p, 0, 0.5, bz, { w: W, d: D, h: 0.3, color: slate, wall: plaster, len: W + 0.12, ov: 0.09, courses: true });
  p.box(W + 0.12, 0.022, 0.034, 0, 0.8, bz, dk(slate, 0.7));
  for (const x of [-0.42, 0.42]) { p.box(0.14, 0.12, 0.1, x, 0.58, zf - 0.06, plaster); p.gable(0.14, 0.08, 0.18, x, 0.7, zf - 0.06, slate, PI / 2); p.box(0.07, 0.07, 0.01, x, 0.6, zf, WARM, 0, true); }
  for (const x of [-0.66, 0.66]) { p.box(0.1, 0.34, 0.1, x, 0.58, bz - 0.12, stoneD); p.box(0.13, 0.03, 0.13, x, 0.9, bz - 0.12, dk(stoneD, 0.8)); p.box(0.05, 0.03, 0.05, x, 0.93, bz - 0.12, 0x24201c); kit.smoke(x, 0.96, bz - 0.12, 0); }
  for (const s of [-1, 1]) p.cone(0.014, 0.05, 4, s * (W / 2 + 0.03), 0.8, bz, GOLD);
  // la tourelle d'escalier ronde au coin arrière gauche : fût, meurtrières, toit conique et girouette
  const tx = -W / 2 - 0.02, tz = zb + 0.06;
  p.cyl(0.14, 0.16, 0.7, 8, tx, 0, tz, stone, false, PI / 8); for (let i = 1; i < 8; i++) band(p, 0.15, 0.15, 0.008, 8, 0.08 * i, dk(stone, 0.86 + 0.1 * H(i, 26)), PI / 8, tx, tz);
  for (const y of [0.18, 0.36, 0.54]) { p.box(0.024, 0.09, 0.03, tx + Math.sin(0.8) * 0.15, y, tz + Math.cos(0.8) * 0.15, 0x24201c, 0.8); p.box(0.024, 0.09, 0.03, tx + Math.sin(-0.8) * 0.15, y, tz + Math.cos(-0.8) * 0.15, 0x24201c, -0.8); }
  p.cyl(0.19, 0.15, 0.04, 8, tx, 0.68, tz, stoneD, false, PI / 8); p.cone(0.2, 0.3, 8, tx, 0.72, tz, slate, false, PI / 8);
  p.cyl(0.006, 0.006, 0.14, 4, tx, 1.0, tz, GOLD); { const f = kit.sway([tx, 0, tz], [0, 1, 0], 0.3, 0.9); f.box(0.1, 0.06, 0.006, 0.05, 1.06, 0, TEAM_A); f.box(0.1, 0.01, 0.008, 0.05, 1.11, 0, TEAM_B); }
  // l'enceinte : mur bas à créneaux sur les trois côtés, porterie à deux tourelles et herse
  const wall = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    p.box(0.07, 0.17, len, mx, 0, mz, stone, a); p.box(0.085, 0.02, len, mx, 0.17, mz, stoneD, a);
    for (let i = 1; i < 3; i++) p.box(0.074, 0.008, len, mx, i * 0.055, mz, dk(stone, 0.86), a);
    const n = Math.round(len / 0.14);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; p.box(0.075, 0.05, 0.075, x0 + (x1 - x0) * t, 0.19, z0 + (z1 - z0) * t, dk(stone, 0.95 + 0.1 * H(i, 27)), a); }
  };
  wall(-R, -0.14, -R, R); wall(R, -0.14, R, R); wall(-R, R, -0.46, R); wall(0.46, R, R, R);
  for (const s of [-1, 1]) {
    const x = s * 0.34;
    p.cyl(0.1, 0.115, 0.34, 8, x, 0, R, stone, false, PI / 8); for (let i = 1; i < 5; i++) band(p, 0.108, 0.108, 0.008, 8, 0.07 * i, dk(stone, 0.86 + 0.1 * H(i, 28)), PI / 8, x, R);
    p.cyl(0.125, 0.1, 0.04, 8, x, 0.32, R, stoneD, false, PI / 8); p.cone(0.14, 0.2, 8, x, 0.36, R, slate, false, PI / 8);
    p.box(0.018, 0.07, 0.03, x + s * 0.0, 0.16, R + 0.1, 0x24201c); flag(p, kit, x, 0.55, R, 0.18, 0.1, 0.06, GOLD);
  }
  p.box(0.34, 0.06, 0.1, 0, 0.27, R, stoneD); p.add(new THREE.TorusGeometry(0.12, 0.03, 4, 8, PI), 0, 0.22, R + 0.01, stoneD);
  for (let i = 0; i < 5; i++) p.box(0.012, 0.14, 0.012, -0.08 + i * 0.04, 0.1, R + 0.02, IRON); p.box(0.2, 0.012, 0.014, 0, 0.18, R + 0.024, IRON); p.box(0.2, 0.012, 0.014, 0, 0.12, R + 0.024, IRON);
  p.box(0.15, 0.2, 0.008, 0, 0.36, R + 0.07, TEAM_BANNER); p.box(0.15, 0.014, 0.01, 0, 0.546, R + 0.074, TEAM_B);
  // cour : mannequins, quintaine, ratelier de lances, cible, écurie en appentis avec chevaux, foin, auge
  for (const [x, z, r] of [[-0.5, 0.36, 0.3], [-0.2, 0.55, -0.2], [0.12, 0.3, 0.1]] as V3[]) dummy(p, x, z, r, 0xd8c8a0, 0x6e523c, TEAM_A, 0xb8bec6);
  p.cyl(0.012, 0.014, 0.22, 5, -0.06, 0, 0.06, wdd); p.box(0.2, 0.014, 0.014, -0.06, 0.2, 0.06, wd, 0.5); p.sphere(0.03, -0.14, 0.18, 0.1, 0x7a7e86, 0, 1); dummy(p, 0.0, 0.05, 0, 0xd8c8a0, 0x6e523c, 0x2e5ab8, 0xb8bec6);
  rack(p, -0.45, -0.09, 0, 6); rack(p, 0.45, -0.09, 0, 6);
  for (const z of [0.0, 0.58]) { p.box(0.026, 0.37, 0.026, 0.86, 0, z, wdd); p.box(0.026, 0.3, 0.026, 0.6, 0, z, wdd); }
  p.add(new THREE.BoxGeometry(0.36, 0.018, 0.7), 0.73, 0.335, 0.29, 0x7a5a3c, 0, false, 0.2); p.add(new THREE.BoxGeometry(0.36, 0.01, 0.72), 0.73, 0.347, 0.29, 0x8a6a48, 0, false, 0.2); p.box(0.3, 0.014, 0.012, 0.73, 0.12, 0.58, wdd);
  horse(p, 0.74, 0.12, PI, 0x6a3e22); horse(p, 0.74, 0.4, PI, 0x2a2420, 0x6a6460);
  hay(p, 0.66, 0, 0.5, 0.3); hay(p, 0.8, 0, 0.5, -0.2); p.box(0.18, 0.05, 0.06, 0.36, 0, 0.62, wd); p.box(0.16, 0.012, 0.04, 0.36, 0.05, 0.62, 0x8fd0e0);
  flag(p, kit, 0.32, 0.0, 0.0, 0.5, 0.18, 0.1, 0x6e523c);
  barrel(p, -0.78, 0.6, 1.0); barrel(p, -0.68, 0.68, 0.9); crate(p, -0.74, 0, 0.45, 0.09, 0.2);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* INDUSTRIEL : caserne de brique à toit de tôle, cheminées, cloche, grille de fonte, canon de campagne, lampadaires      */
/* ------------------------------------------------------------------------------------------------------------------ */
function barracksIndustrial(p: Parts, kit: DefKit) {
  const brick = 0xa8502e, pier = 0x8a3e24, brickD = 0x5e2c1a, stone = 0x9a9ca0, iron = 0x3c4046, tin = 0x7c858c, bz = -0.5, W = 1.56, D = 0.62, zf = bz + D / 2, zb = bz - D / 2, R = 0.88;
  p.box(1.7, 0.01, 1.0, 0, 0, 0.36, 0x9a9488);
  for (let i = 0; i < 26; i++) p.box(0.09, 0.005, 0.06, -0.8 + 0.065 * i, 0.008, 0.0 + 0.8 * H(i, 31), dk(0x9a9488, 0.82 + 0.3 * H(i, 32)), H(i, 33));
  // le corps de brique : soubassement de pierre, deux niveaux, pilastres, corniches
  p.box(W + 0.05, 0.07, D + 0.05, 0, 0, bz, dk(stone, 0.85)); p.box(W + 0.02, 0.05, D + 0.02, 0, 0.07, bz, stone);
  p.box(W, 0.4, D, 0, 0.12, bz, brick);
  for (let i = 1; i < 8; i++) p.box(W + 0.008, 0.01, D + 0.008, 0, 0.12 + i * 0.05, bz, dk(brick, 0.82 + 0.3 * H(i, 34)));
  for (const x of [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78]) { p.box(0.05, 0.4, 0.03, x, 0.12, zf + 0.006, pier); p.box(0.05, 0.4, 0.03, x, 0.12, zb - 0.006, pier); }
  for (const s of [-1, 1]) p.box(0.03, 0.4, D + 0.02, s * W / 2, 0.12, bz, pier);
  p.box(W + 0.05, 0.026, D + 0.05, 0, 0.52, bz, brickD); p.box(W + 0.07, 0.014, D + 0.07, 0, 0.546, bz, dk(brickD, 0.8)); p.box(W + 0.03, 0.012, D + 0.03, 0, 0.3, bz, dk(brickD, 1.05));
  for (let i = 0; i < 30; i++) p.box(0.04, 0.03, 0.03, -0.75 + i * 0.052, 0.51, zf + 0.04, dk(brickD, 0.9));
  // fenêtres cintrées à croisillons : deux rangs, quatre colonnes de chaque côté de la porte
  for (const x of [-0.65, -0.39, 0.39, 0.65]) { win(p, 0, zf + 0.006, x, 0.17, 0.07, 0.1, stone, true, 0xffe6a0); win(p, 0, zf + 0.006, x, 0.35, 0.07, 0.11, stone, x < 0, 0xffe6a0); win(p, PI, -zb + 0.006, x, 0.25, 0.07, 0.12, stone, x > 0, 0xffe6a0); }
  // porte à deux vantaux sous un auvent de tôle sur potences, perron, lampes
  p.box(0.22, 0.28, 0.026, 0, 0.12, zf + 0.012, iron); p.box(0.004, 0.28, 0.03, 0, 0.12, zf + 0.012, 0x24282c); for (const y of [0.18, 0.3]) p.box(0.22, 0.01, 0.03, 0, y, zf + 0.014, 0x6a6f76);
  p.box(0.3, 0.04, 0.04, 0, 0.4, zf + 0.02, stone); for (const s of [-1, 1]) p.box(0.04, 0.28, 0.04, s * 0.13, 0.12, zf + 0.02, stone);
  tilt(p, 0.42, 0.014, 0.22, 0, 0.5, zf + 0.12, tin, -0.3); for (const s of [-1, 1]) { kit.pipe(p, [s * 0.18, 0.4, zf + 0.02], [s * 0.18, 0.46, zf + 0.18], 0.006, iron); kit.pipe(p, [s * 0.18, 0.55, zf + 0.04], [s * 0.18, 0.4, zf + 0.2], 0.006, iron); }
  for (let k = 0; k < 3; k++) p.box(0.44 + k * 0.04, 0.06 - k * 0.02, 0.06, 0, 0, zf + 0.04 + k * 0.05, dk(stone, 0.95 + k * 0.05));
  p.box(0.12, 0.2, 0.01, 0.23, 0.3, zf + 0.03, TEAM_BANNER); p.box(0.12, 0.014, 0.012, 0.23, 0.486, zf + 0.034, TEAM_B);
  // toit de tôle à nervures, cheminées de brique (une qui fume), lucarne de ventilation, cloche sur son campanile
  kit.roof(p, 0, 0.56, bz, { w: W, d: D, h: 0.2, color: tin, wall: brick, len: W + 0.1, ov: 0.07, courses: true });
  for (let i = 0; i < 14; i++) { const x = -0.72 + (i * 1.44) / 13; p.box(0.012, 0.012, 0.31, x, 0.64, bz + 0.13, dk(tin, 0.7), 0, false, 0.3); p.box(0.012, 0.012, 0.31, x, 0.64, bz - 0.13, dk(tin, 0.7), 0, false, -0.3); }
  p.box(W + 0.1, 0.02, 0.03, 0, 0.76, bz, dk(tin, 0.6));
  for (const [x, f] of [[-0.62, 1], [0.58, 0]]) { p.box(0.09, 0.42, 0.09, x, 0.56, bz - 0.1, brick); p.box(0.12, 0.03, 0.12, x, 0.97, bz - 0.1, brickD); p.box(0.05, 0.03, 0.05, x, 1.0, bz - 0.1, 0x24201c); band(p, 0.05, 0.05, 0.012, 6, 0.8, iron, 0, x, bz - 0.1); if (f) kit.smoke(x, 1.03, bz - 0.1, 2); }
  p.box(0.012, 0.18, 0.012, 0.0, 0.76, bz, iron); for (const s of [-1, 1]) p.box(0.012, 0.18, 0.012, s * 0.07, 0.76, bz, iron); p.pyramid(0.2, 0.07, 0.14, 0, 0.94, bz, iron, 0); p.cone(0.03, 0.045, 8, 0, 0.8, bz, 0xc8913c); p.sphere(0.01, 0, 0.8, bz, iron);
  // la grille de fonte à piliers de brique, le portail, la guérite rayée
  for (const [x0, z0, x1, z1] of [[-R, -0.14, -R, R], [R, -0.14, R, R], [-R, R, -0.3, R], [0.3, R, R, R]] as number[][]) {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), k = Math.max(2, Math.round(len / 0.1)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    p.box(0.012, 0.012, len, mx, 0.03, mz, iron, a); p.box(0.012, 0.012, len, mx, 0.17, mz, iron, a);
    for (let i = 0; i <= k; i++) { const x = x0 + ((x1 - x0) * i) / k, z = z0 + ((z1 - z0) * i) / k; p.box(0.012, 0.19, 0.012, x, 0.0, z, iron, a); p.cone(0.011, 0.025, 4, x, 0.19, z, 0xc8913c, false, a); }
    for (let i = 0; i <= 2; i++) { const t = i / 2, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; p.box(0.06, 0.26, 0.06, x, 0, z, pier, a); p.box(0.07, 0.02, 0.07, x, 0.26, z, brickD, a); }
  }
  for (const s of [-1, 1]) { p.box(0.07, 0.34, 0.07, s * 0.3, 0, R, pier); p.box(0.09, 0.025, 0.09, s * 0.3, 0.34, R, brickD); p.sphere(0.03, s * 0.3, 0.38, R, 0xc8913c, 0, 1); }
  for (let i = 0; i < 4; i++) { p.box(0.012, 0.2, 0.012, -0.24 + i * 0.07, 0, R, iron); p.box(0.012, 0.2, 0.012, 0.03 + i * 0.07, 0, R, iron); }
  p.box(0.17, 0.014, 0.014, -0.15, 0.1, R, iron); p.box(0.17, 0.014, 0.014, 0.12, 0.1, R, iron);
  p.box(0.1, 0.2, 0.1, 0.56, 0, 0.76, 0xe8e4dc); for (let i = 0; i < 3; i++) p.box(0.104, 0.04, 0.104, 0.56, 0.02 + i * 0.07, 0.76, RED); p.pyramid(0.14, 0.07, 0.14, 0.56, 0.2, 0.76, iron); p.box(0.05, 0.08, 0.01, 0.56, 0.06, 0.815, 0x24201c);
  // lampadaires à gaz sur la cour, canon de campagne sur son affût, caisses de munitions, cheval attelé à l'avant-train
  for (const [x, z] of [[-0.55, 0.45], [0.2, 0.7], [-0.1, 0.0]]) { p.cyl(0.008, 0.012, 0.3, 5, x, 0, z, iron); p.box(0.03, 0.04, 0.03, x, 0.3, z, 0xfff1c9, 0, true); p.pyramid(0.045, 0.025, 0.045, x, 0.34, z, iron); p.box(0.05, 0.01, 0.01, x, 0.2, z, iron); }
  const gx = -0.45, gz = 0.3;
  p.box(0.09, 0.02, 0.22, gx, 0.07, gz, 0x4a4036); p.cyl(0.034, 0.04, 0.2, 8, gx, 0.085, gz + 0.11, 0x2f3338); p.add(new THREE.CylinderGeometry(0.034, 0.034, 0.2, 8).rotateX(PI / 2 - 0.15), gx, 0.115, gz + 0.04, 0x2f3338); p.cyl(0.044, 0.044, 0.026, 8, gx, 0.11, gz - 0.07, 0x2f3338);
  for (const s of [-1, 1]) { p.add(new THREE.TorusGeometry(0.06, 0.01, 5, 10).rotateY(PI / 2), gx + s * 0.075, 0.062, gz, 0x6e523c); p.cyl(0.012, 0.012, 0.015, 6, gx + s * 0.075, 0.056, gz, iron); for (let k = 0; k < 4; k++) p.box(0.008, 0.11, 0.008, gx + s * 0.075, 0.062, gz, 0x6e523c, 0, false, (k * PI) / 4); }
  p.box(0.01, 0.01, 0.22, gx, 0.07, gz - 0.2, iron);
  for (let i = 0; i < 4; i++) p.sphere(0.018, 0.2 + (i % 2) * 0.035, 0.016 + Math.floor(i / 2) * 0.03, 0.4, 0x2a2a2e, 0, 1);
  crate(p, 0.24, 0, 0.5, 0.08, 0.2); crate(p, 0.35, 0, 0.52, 0.07, -0.3); barrel(p, 0.6, 0.45, 0.9, 0x6a5a48);
  horse(p, 0.0, 0.42, 0.4, 0x6a4a30, 0x2a2420); p.box(0.1, 0.012, 0.05, -0.05, 0.1, 0.38, 0x2a2420, 0.4);
  flag(p, kit, -0.7, 0.0, 0.7, 0.62, 0.18, 0.1, 0x4a5058);
  dummy(p, 0.1, 0.1, 0, 0xd8c8a0, iron, TEAM_A, 0xb8bec6); rack(p, 0.5, -0.09, 0, 6, 'rifle', iron);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* MODERNE : bloc de béton à baies vitrées, antennes et parabole, cour bitumée à parcours d'obstacles, véhicules, guérite  */
/* ------------------------------------------------------------------------------------------------------------------ */
function barracksModern(p: Parts, kit: DefKit) {
  const conc = 0xb8b8b2, concD = 0x8e9196, concL = 0xd0d0ca, steel = 0x474d55, glassC = 0xa8d4ec, olive = 0x5a6444, oliveD = 0x3c4630, asphalt = 0x6a7078, bz = -0.5, W = 1.56, D = 0.62, zf = bz + D / 2, R = 0.88;
  p.box(1.78, 0.01, 1.02, 0, 0, 0.37, asphalt);
  for (let i = 0; i < 6; i++) p.box(0.14, 0.004, 0.012, -0.7 + i * 0.28, 0.01, 0.22, 0xe8e8e0); for (const x of [-0.84, 0.84]) p.box(0.012, 0.004, 0.9, x, 0.01, 0.4, 0xe8e8e0);
  for (let i = 0; i < 4; i++) p.box(0.012, 0.004, 0.18, -0.6 + i * 0.4, 0.01, 0.78, 0xe8d04a);
  // le bloc : deux niveaux de béton coffré, bandeaux, rangées de baies vitrées, escalier, auvent de verre
  p.box(W + 0.05, 0.04, D + 0.05, 0, 0, bz, concD);
  p.box(W, 0.5, D, 0, 0.04, bz, conc);
  for (let i = 1; i < 5; i++) p.box(W + 0.008, 0.008, D + 0.008, 0, 0.04 + i * 0.1, bz, dk(conc, 0.84 + 0.1 * H(i, 41)));
  p.box(W + 0.06, 0.02, D + 0.06, 0, 0.3, bz, concL); p.box(W + 0.08, 0.03, D + 0.08, 0, 0.54, bz, concL); p.box(W + 0.1, 0.012, D + 0.1, 0, 0.57, bz, concD);
  for (const z of [zf, bz - D / 2]) {
    const a = z === zf ? 0 : PI;
    for (let i = 0; i < 7; i++) {
      const x = -0.66 + i * 0.22;
      if (a === 0 && Math.abs(x) < 0.15) continue;
      for (const y of [0.1, 0.36]) { onFace(p, a, z === zf ? zf + 0.008 : -(bz - D / 2) + 0.008, a === 0 ? x : -x, y, 0.12, 0.12, 0.02, glassC, (i + (y > 0.2 ? 1 : 0)) % 3 !== 1); onFace(p, a, (z === zf ? zf : -(bz - D / 2)) + 0.014, a === 0 ? x : -x, y + 0.12, 0.14, 0.014, 0.034, steel); onFace(p, a, (z === zf ? zf : -(bz - D / 2)) + 0.012, a === 0 ? x : -x, y, 0.008, 0.12, 0.026, steel); }
    }
  }
  // entrée vitrée : porte à deux battants, marquise, marches et rampe, panneau
  p.box(0.2, 0.24, 0.02, 0, 0.04, zf + 0.01, glassC, 0, true); p.box(0.01, 0.24, 0.026, 0, 0.04, zf + 0.012, steel); p.box(0.22, 0.014, 0.03, 0, 0.28, zf + 0.012, steel);
  tilt(p, 0.38, 0.016, 0.2, 0, 0.35, zf + 0.12, glassC, -0.15, 0, true); p.box(0.38, 0.016, 0.02, 0, 0.3, zf + 0.21, steel); for (const s of [-1, 1]) { p.box(0.016, 0.3, 0.016, s * 0.18, 0.02, zf + 0.2, steel); }
  for (let k = 0; k < 2; k++) p.box(0.34 + k * 0.04, 0.04 - k * 0.02, 0.07, 0, 0, zf + 0.04 + k * 0.06, concD);
  p.box(0.12, 0.05, 0.01, 0.22, 0.34, zf + 0.012, TEAM_A); p.box(0.12, 0.012, 0.012, 0.22, 0.34, zf + 0.014, TEAM_B); p.box(0.12, 0.012, 0.012, 0.22, 0.388, zf + 0.014, TEAM_B);
  // toit-terrasse : acrotère, antennes, parabole, groupes de climatisation, escalier de service
  for (const [, z0] of [[-W / 2, zf, W / 2, zf], [-W / 2, bz - D / 2, W / 2, bz - D / 2]] as number[][]) p.box(W + 0.1, 0.05, 0.026, 0, 0.57, z0, concL);
  for (const s of [-1, 1]) p.box(0.026, 0.05, D + 0.1, s * (W / 2 + 0.04), 0.57, bz, concL);
  for (const [x, z, h] of [[-0.6, bz, 0.5], [-0.46, bz + 0.08, 0.34], [0.2, bz - 0.1, 0.26]] as V3[]) { p.cyl(0.006, 0.009, h, 4, x, 0.58, z, steel); p.sphere(0.011, x, 0.58 + h, z, 0xff4a4a); }
  p.cyl(0.012, 0.016, 0.1, 6, 0.5, 0.58, bz, steel); p.add(new THREE.SphereGeometry(0.1, 10, 5, 0, PI * 2, 0, PI / 2.6).rotateX(PI / 2.6), 0.5, 0.74, bz + 0.02, 0xe8e8e0, 0.5);
  for (const [x, z] of [[-0.1, bz + 0.1], [0.05, bz + 0.1], [-0.25, bz - 0.1]]) { p.box(0.1, 0.07, 0.08, x, 0.58, z, 0xdcdcd4); p.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8), x, 0.65, z, 0x3c4048); }
  p.box(0.12, 0.1, 0.1, 0.72, 0.58, bz - 0.1, concL); p.box(0.12, 0.012, 0.11, 0.72, 0.68, bz - 0.1, concD);
  // cour : parcours d'obstacles (pneus, mur à franchir et corde, poutre), mât du drapeau, projecteurs
  for (let i = 0; i < 5; i++) p.add(new THREE.TorusGeometry(0.03, 0.012, 5, 8).rotateX(PI / 2), -0.65 + i * 0.075, 0.02, 0.3, 0x24262a);
  p.box(0.3, 0.14, 0.03, -0.5, 0, 0.6, 0x9a7550); p.box(0.3, 0.018, 0.04, -0.5, 0.14, 0.6, 0x7a5a3c); kit.pipe(p, [-0.4, 0.14, 0.6], [-0.4, 0.24, 0.6], 0.004, 0xd8c8a0); for (let i = 0; i < 4; i++) p.box(0.012, 0.02, 0.04, -0.62 + i * 0.07, 0.03 + i * 0.03, 0.6, 0x7a5a3c);
  p.box(0.012, 0.1, 0.012, -0.2, 0, 0.5, steel); p.box(0.012, 0.1, 0.012, 0.0, 0, 0.5, steel); p.box(0.22, 0.016, 0.03, -0.1, 0.1, 0.5, 0x7a5a3c);
  flag(p, kit, 0.64, 0.0, 0.5, 0.78, 0.26, 0.14, 0xdcdcd4);
  for (const [x, z] of [[-0.78, 0.2], [0.78, 0.2], [-0.78, 0.8]]) { p.cyl(0.008, 0.012, 0.4, 5, x, 0, z, steel); p.box(0.07, 0.035, 0.05, x, 0.4, z, 0x2e3238); p.box(0.05, 0.022, 0.012, x, 0.405, z + 0.03, 0xfff1c9, 0, true); }
  dummy(p, 0.1, 0.15, 0, 0x5a6444, steel, olive, 0x3c4630); rack(p, 0.4, -0.1, 0, 5, 'rifle', steel);
  // véhicules : jeep et camion bâché ; sacs de sable
  const veh = (x: number, z: number, ry: number, len: number, truck: boolean) => {
    const c = Math.cos(ry), s = Math.sin(ry), P = (u: number, v: number): [number, number] => [x + u * c + v * s, z - u * s + v * c];
    const put = (u: number, v: number, y: number, w: number, h: number, d: number, col: number, glow = false) => { const [px, pz] = P(u, v); p.box(w, h, d, px, y, pz, col, ry, glow); };
    put(0, 0, 0.035, 0.11, 0.045, len, olive); put(0, len * 0.3, 0.08, 0.1, 0.05, len * 0.3, oliveD); put(0, len * 0.3, 0.11, 0.09, 0.025, len * 0.26, glassC);
    if (truck) { put(0, -len * 0.15, 0.08, 0.11, 0.09, len * 0.5, 0xb8aa7c); put(0, -len * 0.15, 0.17, 0.116, 0.012, len * 0.5, dk(0xb8aa7c, 0.8)); } else put(0, -len * 0.2, 0.08, 0.1, 0.03, len * 0.3, olive);
    for (const [u, v] of [[-0.058, len * 0.32], [0.058, len * 0.32], [-0.058, -len * 0.32], [0.058, -len * 0.32]]) { const [px, pz] = P(u, v); p.add(new THREE.CylinderGeometry(0.027, 0.027, 0.02, 8).rotateZ(PI / 2), px, 0.027, pz, 0x24262a, ry); }
    put(-0.03, len * 0.5, 0.05, 0.026, 0.016, 0.01, 0xfff1c9, true); put(0.03, len * 0.5, 0.05, 0.026, 0.016, 0.01, 0xfff1c9, true);
  };
  veh(-0.5, 0.82, 0.2, 0.24, false); veh(0.3, 0.55, -PI / 2 + 0.1, 0.34, true);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) p.box(0.1, 0.04, 0.06, 0.55 + i * 0.1 + r * 0.05, r * 0.04, 0.14, dk(0xb8a878, 0.85 + 0.2 * H(i + r * 5, 42)), 0.1 * (i % 2));
  // clôture grillagée et guérite avec barrière à l'entrée
  for (const [x0, z0, x1, z1] of [[-R, -0.14, -R, R], [R, -0.14, R, R], [-R, R, -0.34, R], [0.34, R, R, R]] as number[][]) {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, k = Math.max(2, Math.round(len / 0.22));
    p.box(0.008, 0.2, len, mx, 0.0, mz, 0xaab4bc, a, false); p.box(0.012, 0.012, len, mx, 0.2, mz, steel, a);
    for (let i = 0; i <= k; i++) p.box(0.016, 0.24, 0.016, x0 + ((x1 - x0) * i) / k, 0, z0 + ((z1 - z0) * i) / k, steel, a);
  }
  p.box(0.12, 0.2, 0.12, 0.44, 0, R - 0.06, concL); p.box(0.14, 0.02, 0.14, 0.44, 0.2, R - 0.06, concD); p.box(0.08, 0.08, 0.01, 0.44, 0.1, R, glassC, 0, true);
  p.box(0.03, 0.1, 0.03, 0.3, 0, R, steel); kit.pipe(p, [0.3, 0.09, R], [-0.2, 0.09, R], 0.008, 0xe8e8e0); for (let i = 0; i < 4; i++) p.box(0.04, 0.012, 0.012, -0.2 + i * 0.12, 0.085, R, RED);
  p.box(0.02, 0.012, 0.03, 0.3, 0.14, R, 0x5ae08a, 0, true);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* FUTURISTE : hangar de composite à toit en voûte nervuré, baies lumineuses, plate-forme d'envol, clôture d'énergie       */
/* ------------------------------------------------------------------------------------------------------------------ */
function barracksFuture(p: Parts, kit: DefKit) {
  const wall = 0xe4ebf1, dkc = 0x4a5664, glow = 0x5ae0ff, glass = 0x8fd4f4, panel = 0x2a4a8a, bz = -0.5, W = 1.56, D = 0.62, zf = bz + D / 2, R = 0.88;
  p.box(1.78, 0.01, 1.02, 0, 0, 0.37, 0xb8c4cc); p.box(1.6, 0.006, 0.9, 0, 0.01, 0.42, 0x6a7684);
  for (let i = 0; i <= 8; i++) p.box(0.006, 0.004, 0.9, -0.8 + i * 0.2, 0.016, 0.42, 0x7a8896);
  // le hangar : socle sombre, caisson, voûte en demi-cylindre à nervures lumineuses, pignons
  p.box(W + 0.06, 0.04, D + 0.06, 0, 0, bz, dkc);
  p.box(W, 0.3, D, 0, 0.04, bz, wall); p.box(W + 0.02, 0.012, D + 0.02, 0, 0.1, bz, 0xcdd7e0);
  p.add(new THREE.CylinderGeometry(D / 2 + 0.03, D / 2 + 0.03, W, 14, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.62, 1), 0, 0.34, bz, 0xf0f4f8);
  for (let i = 0; i <= 10; i++) { const x = -W / 2 + (W * i) / 10; p.add(new THREE.TorusGeometry(D / 2 + 0.035, 0.007, 3, 14, PI).rotateY(PI / 2).scale(1, 0.62, 1), x, 0.34, bz, i % 2 ? dkc : glow, 0, i % 2 ? false : 'neon'); }
  p.box(W + 0.02, 0.012, 0.014, 0, 0.34 + (D / 2 + 0.03) * 0.62, bz, glow, 0, 'neon');
  // baies vitrées lumineuses, grande porte coulissante, liserés néon
  for (const x of [-0.58, -0.3, 0.3, 0.58]) { p.box(0.2, 0.14, 0.016, x, 0.1, zf + 0.004, 0x7ac8f0, 0, 'neon'); p.box(0.22, 0.012, 0.03, x, 0.24, zf + 0.008, dkc); p.box(0.22, 0.012, 0.03, x, 0.09, zf + 0.008, dkc); }
  p.box(0.26, 0.26, 0.02, 0, 0.04, zf + 0.008, glass, 0, 'neon'); for (const x of [-0.13, 0.13]) p.box(0.016, 0.28, 0.034, x, 0.04, zf + 0.01, dkc); p.box(0.3, 0.02, 0.04, 0, 0.3, zf + 0.012, dkc); p.box(0.012, 0.26, 0.02, 0, 0.04, zf + 0.02, glow, 0, 'neon');
  p.box(W, 0.012, 0.012, 0, 0.32, zf + 0.012, glow, 0, 'neon'); p.box(W, 0.008, 0.012, 0, 0.045, zf + 0.012, glow, 0, 'neon');
  for (const s of [-1, 1]) { p.box(0.02, 0.3, D + 0.04, s * (W / 2 + 0.01), 0.04, bz, dkc); p.box(0.012, 0.1, D - 0.1, s * (W / 2 + 0.022), 0.1, bz, glow, 0, 'neon'); }
  p.box(0.01, 0.3, D - 0.02, 0, 0.04, bz - D / 2 - 0.004, glass, 0, 'neon');
  // toit : panneaux solaires inclinés en deux rangs, parabole, mât de balise et drapeau
  for (const [x, z, a] of [[-0.45, bz + 0.12, 0.45], [-0.15, bz + 0.12, 0.45], [0.15, bz + 0.12, 0.45], [-0.45, bz - 0.12, -0.45], [-0.15, bz - 0.12, -0.45], [0.15, bz - 0.12, -0.45]] as V3[]) {
    p.add(new THREE.BoxGeometry(0.26, 0.012, 0.18), x, 0.6, z, panel, 0, false, 0, a); p.add(new THREE.BoxGeometry(0.26, 0.004, 0.012), x, 0.607, z, glow, 0, 'neon', 0, a);
  }
  p.cyl(0.012, 0.016, 0.1, 6, 0.55, 0.58, bz, dkc); p.add(new THREE.SphereGeometry(0.09, 10, 5, 0, PI * 2, 0, PI / 2.6).rotateX(PI / 2.6), 0.55, 0.7, bz + 0.02, wall, 0.5);
  p.cyl(0.008, 0.012, 0.44, 5, -0.72, 0.58, bz, dkc); p.sphere(0.02, -0.72, 1.04, bz, 0xff4a4a, 1); p.box(0.01, 0.01, 0.01, -0.72, 1.07, bz, 0xff4a4a, 0, 'neon');
  p.add(new THREE.TorusGeometry(0.03, 0.005, 3, 10).rotateX(PI / 2), -0.72, 0.96, bz, glow, 0, 'neon');
  // la plate-forme d'envol : disque à anneaux, vaisseau de transport en vol stationnaire, projecteur de piste
  p.cyl(0.25, 0.27, 0.014, 14, 0.4, 0.01, 0.52, 0x4a5664);
  for (const r of [0.2, 0.12]) p.add(new THREE.TorusGeometry(r, 0.006, 3, 20).rotateX(PI / 2), 0.4, 0.026, 0.52, glow, 0, 'neon');
  p.box(0.012, 0.004, 0.4, 0.4, 0.026, 0.52, glow, 0, 'neon'); p.box(0.4, 0.004, 0.012, 0.4, 0.026, 0.52, glow, 0, 'neon');
  const sh = kit.sway([0.4, 0.2, 0.52], [0, 0, 1], 0.03, 0.5);
  sh.box(0.1, 0.045, 0.2, 0, 0, 0, wall); sh.add(new THREE.SphereGeometry(0.05, 8, 5).scale(1, 0.7, 1.6), 0, 0.03, 0.02, glass, 0, 'neon'); sh.box(0.26, 0.012, 0.07, 0, 0.012, -0.03, dkc);
  sh.box(0.012, 0.02, 0.012, -0.12, 0.012, -0.03, glow, 0, 'neon'); sh.box(0.012, 0.02, 0.012, 0.12, 0.012, -0.03, glow, 0, 'neon'); sh.add(new THREE.TorusGeometry(0.04, 0.008, 3, 10).rotateX(PI / 2), 0, -0.01, 0, glow, 0, 'neon');
  flag(p, kit, 0.7, 0.0, 0.8, 0.6, 0.18, 0.1, dkc);
  // clôture d'énergie : pylônes lumineux et lisse de champ, portail à deux pylônes hauts et arc de plasma
  for (const [x0, z0, x1, z1] of [[-R, -0.14, -R, R], [R, -0.14, R, R], [-R, R, -0.3, R], [0.3, R, R, R]] as number[][]) {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, k = Math.max(1, Math.round(len / 0.26));
    p.box(0.01, 0.01, len, mx, 0.1, mz, glow, a, 'neon'); p.box(0.006, 0.1, len, mx, 0.0, mz, 0x7ac8f0, a, 'neon');
    for (let i = 0; i <= k; i++) { const x = x0 + ((x1 - x0) * i) / k, z = z0 + ((z1 - z0) * i) / k; p.cyl(0.014, 0.02, 0.17, 6, x, 0, z, dkc); p.sphere(0.018, x, 0.18, z, glow, 1); }
  }
  for (const s of [-1, 1]) { p.cyl(0.02, 0.03, 0.38, 8, s * 0.3, 0, R, dkc); p.sphere(0.03, s * 0.3, 0.4, R, glow, 1); p.add(new THREE.TorusGeometry(0.036, 0.006, 3, 10).rotateX(PI / 2), s * 0.3, 0.2, R, glow, 0, 'neon'); }
  p.add(new THREE.TorusGeometry(0.3, 0.008, 3, 14, PI), 0, 0.36, R, glow, 0, 'neon'); p.box(0.18, 0.15, 0.006, 0, 0.18, R + 0.01, TEAM_BANNER); p.box(0.18, 0.012, 0.01, 0, 0.318, R + 0.014, TEAM_B);
  // cour : cibles holographiques, drones d'entraînement en orbite, râtelier d'armes à énergie
  for (const [x, z] of [[-0.55, 0.45], [-0.25, 0.65], [0.0, 0.3]]) { p.cyl(0.02, 0.03, 0.05, 6, x, 0, z, dkc); p.box(0.1, 0.18, 0.01, x, 0.07, z, glow, 0, 'neon'); p.add(new THREE.TorusGeometry(0.04, 0.005, 3, 10), x, 0.17, z + 0.01, 0xff6a6a, 0, 'neon'); }
  const dr = kit.turn([-0.3, 0.3, 0.5], [0, 1, 0], 0.4);
  for (let i = 0; i < 2; i++) { const a = i * PI; dr.sphere(0.022, Math.sin(a) * 0.14, 0, Math.cos(a) * 0.14, wall, 1, 0.7); dr.add(new THREE.TorusGeometry(0.03, 0.004, 3, 8).rotateX(PI / 2), Math.sin(a) * 0.14, 0.012, Math.cos(a) * 0.14, glow, 0, 'neon'); }
  for (let i = 0; i < 5; i++) { p.box(0.012, 0.22, 0.014, -0.7 + i * 0.05, 0.02, -0.1, dkc); p.box(0.008, 0.2, 0.01, -0.7 + i * 0.05, 0.03, -0.098, glow, 0, 'neon'); }
  p.box(0.3, 0.012, 0.03, -0.62, 0.1, -0.1, dkc);
}

/** La caserne de l'île du portail à l'âge `age` (0 et 1 : Antiquité) */
export function defBarracks(p: Parts, age: number, kit: DefKit) {
  if (age <= 1) barracksAntique(p, kit);
  else if (age === 2) barracksMedieval(p, kit);
  else if (age === 3) barracksIndustrial(p, kit);
  else if (age === 4) barracksModern(p, kit);
  else barracksFuture(p, kit);
}
