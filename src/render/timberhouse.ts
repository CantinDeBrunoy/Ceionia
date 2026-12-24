import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk, blob, barrel } from './maquette';
import { folk } from './barber';
import { facet } from './garrison';
import { type HouseO, Pitch, bar, bench, bucket, climber, flowerBox, logs, patch, pot, washing } from './housekit';

/**
 * La maison à colombages (1 × 1, kind `house`, âge 2) façon maquette (chantier des bâtiments détaillés, lot 11, 24 déc. 2026),
 * façade vers +z. Le bâtiment le plus nombreux du jeu : rien n'y bouge, une fumée au plus, et sa version de loin est très légère.
 * Accolées en bloc (`L`, `R`), les maisons partagent murs, égout et faîte, et la couleur du toit (`row`).
 *
 * Neuf maisons sur dix sont simples (`plain`), une par variante : 0, la tourelle d'angle ; 1, l'échoppe sous sa lucarne ; 2, les
 * deux lucarnes et le bûcher ; 3, la grande lucarne et le rosier ; 4, l'échoppe à la haute cheminée ; 5, l'oriel.
 *
 * Une sur dix (`scene`, tirée par la case) joue une scène de « Qui a volé… ? », trois larcins, une victime et un coupable :
 * - 0, les tartes : la grand-mère en a mis à refroidir partout, un plat est vide, elle sort avec son rouleau à pâtisserie ;
 *   3, le pêcheur de tartes : un gamin à cheval sur la lucarne, une tarte au bout de sa ligne, une pile de plats vides.
 * - 1, les saucisses : la guirlande de l'étal est coupée net, le charcutier suit les perdues à l'échelle, hachoir en main ;
 *   4, le chat : repu, affalé sur le faîte, le chapelet autour de la cheminée et jusque dans la rue, où le chien attend.
 * - 2, les ardoises : un trou dans le toit, une tête en bonnet de nuit en sort avec un parapluie, on a sorti les seaux ;
 *   5, le toit de toutes les couleurs : réparé avec les ardoises des autres, et le voisin en cloue encore une.
 */

const ROOF = [0x5f9a94, 0x6f86c4, 0x5f8f7a, 0xb06a52], BEAM = C.darkwood, WHITE = 0xf6f2e6, SAUSAGE = 0xc8402e, CRUST = 0xe0a24a;
/** Ce qui change d'un tirage à l'autre : la robe, la chemise, l'auvent, le parapluie, le pelage (fond, rayures) */
const DRESS = [0x7a5a9a, 0x3a7a8a, 0xa84a5a, 0x5a7a4a], BOY = [0xe0b040, 0xd8604a, 0x5a8a5a, 0x5a86b8], AWNING = [0xd84a3e, 0x4a8a5a, 0x4a6ab0, 0xd89030];
const UMBRELLA = [0xe0503e, 0x3a7ac0, 0xe8b030, 0x4a9a6a], COAT = [[0xe8923a, 0xb8602a], [0x3a3a44, 0x22222a], [0x9aa0a8, 0x646a74], [0xf0e2c8, 0xc88a4a]];
const SHUTTER = [0x86c4b8, 0xd8786c, 0x7fb87f, 0x8e9bb4], BERRY = [0xb8283a, 0x7a3a8a, 0xf0b428];
/** Plancher de l'étage, haut des murs, hauteur du toit, encorbellement, demi-profondeur du toit */
const G0 = 0.25, H1 = 0.54, RH = 0.42, JET = 0.04, HD = 0.29, ROWS = 10;

/** La maison en cours : son repère, ses bornes, ses couleurs */
interface Home {
  K: ModelKit; f: Lean; o: HouseO; x0: number; x1: number; w: number; cx: number; zc: number; r0: number; r1: number;
  rc: number; stone: number; wall: number; free: (s: number) => boolean;
  /** le bout libre qui porte la tourelle (1, -1), 0 sans tourelle */
  turn: number;
  /** le tirage de la maison (0 à 3), tiré de son bloc et de sa place : ses couleurs, son côté, ce qu'il y a derrière */
  k: number;
  /** 1, ou -1 pour une façade composée dans l'autre sens */
  side: number;
  /** le toit */
  P: Pitch;
}
const on = (h: Home, s: number, u: number, t: number, n: number) => h.P.on(s, u, t, n);

/** Fenêtre à croisée, allumée la nuit : cadre, vitre, meneau, appui, volets ouverts si `sh` */
function win(g: Lean, x: number, y: number, z: number, w: number, hh: number, sill: number, sh?: number) {
  g.plate(w + 0.024, hh + 0.022, 0.01, x, y - 0.011, z + 0.006, BEAM);
  g.shell('rlbdt', w, hh, 0.004, x, y, z + 0.012, C.win, true);
  bar(g, x, y, x, y + hh, 0.007, z + 0.0155, BEAM); bar(g, x - w / 2, y + hh * 0.6, x + w / 2, y + hh * 0.6, 0.007, z + 0.0155, BEAM);
  g.shell('bd', w + 0.036, 0.013, 0.026, x, y - 0.02, z + 0.013, sill);
  if (sh !== undefined) for (const s of [-1, 1]) { g.plate(w * 0.5, hh + 0.012, 0.01, x + s * (w * 0.75 + 0.015), y - 0.006, z + 0.009, sh); bar(g, x + s * (w * 0.55 + 0.015), y + hh * 0.5, x + s * (w * 0.95 + 0.015), y + hh * 0.5, 0.01, z + 0.015, dk(sh, 0.78)); }
}
/** Porte de planches et sa marche ; `arch` : cintrée dans son encadrement de pierre */
function door(h: Home, x: number, c: number, arch = false) {
  const g = h.f, z = h.zc + 0.25, fr = dk(h.stone, 0.78), y = 0.04, hh = arch ? 0.115 : 0.165;
  g.plate(0.156, hh + (arch ? 0 : 0.014), 0.01, x, y, z + 0.007, fr); g.plate(0.116, hh, 0.012, x, y, z + 0.01, c);
  if (arch) { g.add(new THREE.CircleGeometry(0.078, 8, 0, PI), x, y + hh, z + 0.012, fr); g.add(new THREE.CircleGeometry(0.058, 8, 0, PI), x, y + hh, z + 0.016, c); }
  for (const d of [-0.028, 0.028]) bar(g, x + d, y, x + d, y + hh, 0.004, z + 0.0175, dk(c, 0.7));
  g.plate(0.014, 0.014, 0.01, x + 0.036, 0.11, z + 0.021, IRON);
  g.shell('bd', 0.18, 0.024, 0.075, x, 0, z + 0.036, C.darkstone);
}
/** Lanterne à sa potence, à côté de la porte */
function lamp(h: Home, x: number, y = 0.2) {
  const z = h.zc + 0.25; h.f.shell('d', 0.008, 0.008, 0.05, x, y + 0.034, z + 0.025, IRON); h.f.shell('t', 0.022, 0.03, 0.022, x, y, z + 0.042, 0xffc070, true); h.f.cone(0.02, 0.014, 4, x, y + 0.03, z + 0.042, IRON);
}

/**
 * Les murs : rez-de-chaussée de moellons, solives, étage en encorbellement entre ses pans de bois (croix, chevrons ou
 * écharpes selon la variante), pignons aux bouts libres, l'arrière plus simple. Rend les fenêtres de l'étage (leur milieu) ;
 * `skip` : celle que l'oriel remplace
 */
function walls(h: Home, skip = -1): number[] {
  const { f, x0, x1, w, cx, zc, stone, wall } = h, v = h.o.v, zw = zc + 0.25, zu = zw + JET, d = 0.5, sh = SHUTTER[v % 4];
  f.shell('b', w + 0.03, 0.04, d + 0.03, cx, 0, zc, C.darkstone); f.shell('tb', w, G0 - 0.04, d, cx, 0.04, zc, stone);
  const course = (g: Lean, a: number, b: number, z: number, fill: number, seed: number) => {
    for (let r = 0; r < 4; r++) for (let u = a + (r % 2 ? 0.03 : 0.004), i = 0; u < b - 0.03; i++) {
      const sw = Math.min(0.055 + H(r * 9 + i, seed) * 0.06, b - u);
      if (H(i * 7 + r, seed + 1) < fill) g.plate(sw - 0.008, 0.038, 0.008, u + sw / 2, 0.045 + r * 0.046, z + 0.004, dk(stone, 0.84 + H(r + i * 3, seed + 2) * 0.24));
      u += sw;
    }
  };
  course(f, x0, x1, zw, 0.55, 600 + v);
  f.shell('b', w + 0.012, 0.024, d + 2 * JET + 0.012, cx, G0 - 0.012, zc, BEAM);
  for (let k = 0, n = Math.round(w / 0.09); k < n; k++) f.shell('td', 0.018, 0.02, JET, x0 + ((k + 0.5) * w) / n, G0 - 0.032, zw + JET / 2, dk(BEAM, 0.86));
  f.shell('tb', w, H1 - G0, d + 2 * JET, cx, G0, zc, wall);
  // les pans de bois d'une façade : poteaux, sablières, et le motif des travées pleines
  const frame = (g: Lean, a: number, b: number, z: number, n: number, open: (i: number) => boolean) => {
    const bay = (b - a) / n, y0 = G0 + 0.012, y1 = H1;
    for (let i = 0; i <= n; i++) g.shell('tbd', 0.022, y1 - y0, 0.012, a + i * bay + (i ? i === n ? -0.008 : 0 : 0.008), y0, z + 0.004, BEAM);
    g.plate(b - a, 0.02, 0.013, (a + b) / 2, y1 - 0.045, z + 0.004, BEAM);
    for (let i = 0; i < n; i++) {
      const l = a + i * bay + 0.012, r = l + bay - 0.024, m = (l + r) / 2, zz = z + 0.007, yt = y1 - 0.045;
      if (open(i)) { bar(g, l, y0, r, y0 + 0.055, 0.013, zz, BEAM); bar(g, r, y0, l, y0 + 0.055, 0.013, zz, BEAM); }
      else if (v % 3 === 0) { bar(g, l, y0, r, yt, 0.017, zz, BEAM); bar(g, r, y0, l, yt, 0.017, zz, BEAM); }
      else if (v % 3 === 1) { for (const k of [0.1, 0.55]) { const u = y0 + (yt - y0) * k, t = (yt - y0) * 0.36; bar(g, l, u, m, u + t, 0.015, zz, BEAM); bar(g, m, u + t, r, u, 0.015, zz, BEAM); } }
      else { const s = i < n / 2; bar(g, s ? l : r, y0, s ? r : l, yt, 0.018, zz, BEAM); bar(g, l, (y0 + yt) / 2, r, (y0 + yt) / 2, 0.014, zz, BEAM); }
    }
  };
  const n = w > 0.95 ? 7 : 5, ups: number[] = [], open = (i: number) => Math.min(i, n - 1 - i) % 2 === 1;
  frame(f, x0, x1, zu, n, open);
  for (let i = 0; i < n; i++) if (open(i)) { const x = x0 + ((i + 0.5) * w) / n; if (ups.push(x) - 1 !== skip) win(f, x, 0.35, zu, 0.076, 0.1, BEAM, sh); }
  // l'arrière : trois travées, une fenêtre en haut, une en bas, la porte de service
  const b = f.sub(cx, 0, PI), zg = -(zc - 0.25), hw = w / 2;
  frame(b, -hw, hw, zg + JET, 3, (i) => i === 1); win(b, 0, 0.35, zg + JET, 0.076, 0.09, BEAM, dk(sh, 0.92)); win(b, -hw + 0.16, 0.1, zg, 0.07, 0.08, dk(stone, 0.8));
  b.plate(0.12, 0.18, 0.008, hw - 0.17, 0.03, zg + 0.008, dk(stone, 0.78)); b.plate(0.096, 0.165, 0.012, hw - 0.17, 0.03, zg + 0.01, 0x6a5240); b.shell('bd', 0.14, 0.022, 0.05, hw - 0.17, 0, zg + 0.03, C.darkstone);
  course(b, -hw, hw, zg, 0.18, 640 + v);
  // les pignons aux bouts du bloc : chaîne d'angle, moellons, colombages, fenêtre, poinçon et contrefiches sous le faîte
  for (const s of [-1, 1]) {
    if (!h.free(s)) continue;
    const x = s < 0 ? x0 : x1, e = f.sub(x, zc, (s * PI) / 2);
    course(e, -0.25, 0.25, 0, 0.25, 610 + v + s);
    for (let i = 0; i < 4; i++) f.shell('bd' + (s > 0 ? 'l' : 'r'), i % 2 ? 0.08 : 0.05, 0.044, i % 2 ? 0.05 : 0.08, x - s * ((i % 2 ? 0.04 : 0.025) - 0.007), 0.043 + i * 0.05, zw - (i % 2 ? 0.025 : 0.04) + 0.007, 0xe9e2d4);
    frame(e, -HD, HD, 0, 3, (i) => i === 1); win(e, 0, 0.35, 0, 0.07, 0.09, BEAM);
    const g: V3[] = [[x, H1, zc + s * HD], [x, H1, zc - s * HD], [x, H1 + RH, zc]]; facet(f, g, wall);
    bar(e, 0, H1, 0, H1 + RH - 0.02, 0.02, 0.006, BEAM); bar(e, -0.15, H1 + 0.17, 0.15, H1 + 0.17, 0.018, 0.007, BEAM);
    for (const q of [-1, 1]) bar(e, q * 0.17, H1, q * 0.02, H1 + 0.17, 0.016, 0.006, BEAM);
  }
  return ups;
}

/** Le toit : des rangs d'ardoises, et l'épi aux bouts libres ; `patches` : le toit rapiécé */
function roofing(h: Home, patches?: (s: number, j: number, i: number) => number | undefined) {
  h.P.shingles(ROWS, 0.115, h.rc, patches); h.P.edges(dk(BEAM, 1.1), dk(BEAM, 0.8)); h.P.ridge(h.rc, dk(BEAM, 1.1));
  for (const s of [-1, 1]) if (h.free(s)) { const x = (s < 0 ? h.r0 : h.r1) - s * 0.012; h.f.cone(0.013, 0.08, 4, x, H1 + RH + 0.03, h.zc, IRON); h.f.ball(0.014, x, H1 + RH + 0.05, h.zc, C.gold); }
}
/** Cheminée de pierre et ses deux mitrons, au fond du faîte ; rend son milieu et son sommet */
function chimney(h: Home, up = 0, lit = true): V3 {
  const x = h.r0 + (h.r1 - h.r0) * 0.78, z = h.zc - 0.12, y = 1.06 + up, f = h.f;
  f.shell('tb', 0.1, y - 0.72, 0.1, x, 0.72, z, h.stone); f.box(0.118, 0.018, 0.118, x, y - 0.075, z, dk(h.stone, 0.84)); f.box(0.124, 0.026, 0.124, x, y, z, C.darkstone);
  if (lit) { for (const d of [-0.026, 0.026]) f.wall(0.013, 0.018, 0.045, 6, x + d, y + 0.026, z, C.darkbrick); h.K.smoke(x, y + 0.085, z, 0); }
  return [x, y, z];
}
/** Lucarne à fleur de façade, sous son petit toit à elle ; rend la hauteur de son faîte */
function dormer(h: Home, x: number): number {
  const { f, rc, wall } = h, z = h.zc + HD, y0 = H1 - 0.05, y1 = 0.7, top = 0.795;
  facet(f, [[x - 0.065, y0, z], [x + 0.065, y0, z], [x + 0.065, y1, z], [x, top, z], [x - 0.065, y1, z]], wall);
  for (const s of [-1, 1]) {
    const sd: V3[] = [[x + s * 0.065, y0, z], [x + s * 0.065, y0, 0], [x + s * 0.065, y1, 0], [x + s * 0.065, y1, z]]; facet(f, s > 0 ? sd : sd.reverse(), wall);
    bar(f, x + s * 0.056, y0, x + s * 0.056, y1, 0.018, z + 0.005, BEAM); bar(f, x + s * 0.062, y1, x, top - 0.004, 0.018, z + 0.005, BEAM);
    // les deux pans : dessus, dessous, et leur tranche sur la rue
    const e = x + s * 0.098, ye = 0.672, zf = z + 0.035;
    for (let k = 0; k < 3; k++) { const p = (t: number, dy: number, zz: number): V3 => [x + (e - x) * t, top + 0.03 + (ye - top) * t + dy, zz], q = [p(k / 3 - (k ? 0.06 : 0), -0.001, zf), p((k + 1) / 3, 0.007, zf), p((k + 1) / 3, 0.007, 0), p(k / 3 - (k ? 0.06 : 0), -0.001, 0)]; facet(f, s > 0 ? q : q.reverse(), dk(rc, 0.84 + k * 0.09)); }
    const tr: V3[] = [[x, top, zf], [e, ye, zf], [e, ye + 0.037, zf], [x, top + 0.03, zf]]; facet(f, s > 0 ? tr : tr.reverse(), dk(BEAM, 1.1));
    const un: V3[] = [[x, top, zf], [x, top, 0], [e, ye, 0], [e, ye, zf]]; facet(f, s > 0 ? un : un.reverse(), dk(BEAM, 0.8));
  }
  win(f, x, 0.6, z, 0.06, 0.075, BEAM); return top + 0.03;
}
/** Tourelle d'angle sur son cul-de-lampe, au bout libre du bloc */
function turret(h: Home, s: number) {
  const f = h.f, x = s > 0 ? h.x1 - 0.02 : h.x0 + 0.02, z = h.zc + 0.25;
  f.wall(0.07, 0.014, 0.09, 8, x, G0 - 0.15, z, h.stone); f.wall(0.085, 0.07, H1 - G0 + 0.16, 8, x, G0 - 0.06, z, h.wall);
  for (const y of [G0 + 0.01, H1 + 0.06]) f.wall(0.089, 0.089, 0.022, 8, x, y, z, BEAM);
  for (const a of [0, PI / 4, -PI / 4]) { const g = f.sub(x, z, a + (s * PI) / 8); g.plate(0.052, 0.09, 0.01, 0, 0.4, 0.077, BEAM); g.shell('rlbdt', 0.036, 0.074, 0.004, 0, 0.408, 0.082, C.win, true); }
  f.wall(0.075, 0.118, 0.11, 8, x, H1 + 0.08, z, h.rc); f.cone(0.076, 0.24, 8, x, H1 + 0.189, z, dk(h.rc, 0.9)); f.ball(0.018, x, H1 + 0.435, z, C.gold);
}
/** Jardinières fleuries sous les fenêtres de l'étage */
const boxes = (h: Home, ups: number[]) => ups.forEach((x) => flowerBox(h.f, x, 0.298, h.zc + 0.302, 0.1, h.o.v + h.k));
/** Échoppe sur la rue : la baie, le volet du bas rabattu en étal, celui du haut relevé en auvent */
function stall(h: Home, x: number, w: number, cloth: [number, number]) {
  const f = h.f, z = h.zc + 0.25;
  f.shell('rlbdt', w, 0.115, 0.004, x, 0.062, z + 0.009, 0x3a2a20, true);
  for (const s of [-1, 1]) f.shell('bd', 0.02, 0.15, 0.016, x + s * (w / 2 + 0.01), 0.04, z + 0.006, BEAM);
  f.shell('d', w + 0.02, 0.014, 0.085, x, 0.052, z + 0.046, C.wood);
  for (const s of [-1, 1]) f.tube([x + s * w * 0.42, 0.01, z + 0.012], [x + s * w * 0.42, 0.054, z + 0.075], 0.007, BEAM, false, 4);
  for (let k = 0; k < 6; k++) { const a = x - w / 2 - 0.01 + (k * (w + 0.02)) / 6, b = a + (w + 0.02) / 6; for (const u of [0, 1]) { const q: V3[] = [[a, 0.182, z + 0.115], [b, 0.182, z + 0.115], [b, 0.226, z + 0.008], [a, 0.226, z + 0.008]]; facet(f, u ? q.reverse() : q, dk(cloth[k % 2], u ? 0.6 : 1)); } }
}
/** Jardinet clos, quand la maison ne donne pas sur la rue */
function garden(h: Home) {
  const f = h.f;
  for (let i = 0; i < 9; i++) if (i !== 4) f.shell('b', 0.026, 0.085 + (i % 2) * 0.014, 0.012, -0.4 + i * 0.1, 0, 0.462, i % 3 ? C.wood : dk(C.wood, 0.86));
  for (const s of [-1, 1]) f.shell('bd', 0.35, 0.014, 0.01, s * 0.235, 0.05, 0.471, dk(C.wood, 0.8));
  for (const [x, c] of [[-0.38, 0x7fae58], [0.38, 0x5f9a4a]]) f.ball(0.034, x, 0.022, 0.41, c, false, 1, 0.8, 1);
}
/** Une tarte aux fruits, à plat */
function tart(f: Lean, x: number, y: number, z: number, r: number, fruit: number) {
  f.wall(r, r * 0.8, 0.017, 8, x, y, z, dk(CRUST, 0.9)); f.add(new THREE.CircleGeometry(r, 8).rotateX(-PI / 2), x, y + 0.017, z, CRUST); f.add(new THREE.CircleGeometry(r * 0.72, 8).rotateX(-PI / 2), x, y + 0.0185, z, fruit);
}
/** Une saucisse, d'un nœud à l'autre */
function link(f: Lean, a: V3, b: V3, r = 0.0125, i = 0) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r * 0.45, r, L * 0.5, 5, 1, true).translate(0, L * 0.25, 0), k = new THREE.CylinderGeometry(r, r * 0.45, L * 0.5, 5, 1, true).translate(0, -L * 0.25, 0), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  for (const e of [g, k]) f.add(e.applyQuaternion(q), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, dk(SAUSAGE, 0.92 + (i % 2) * 0.2));
}
const chain = (f: Lean, P: V3[], r?: number) => { for (let i = 0; i + 1 < P.length; i++) link(f, P[i], P[i + 1], r, i); };
/** 0, les tartes : elles refroidissent partout, un plat est vide */
function victimTarts(h: Home, ups: number[]) {
  const f = h.f, z = h.zc + 0.25; door(h, 0.04, 0x8a4a3a, true); lamp(h, 0.15); for (const x of [-0.2, 0.235]) win(f, x, 0.1, z, 0.08, 0.085, dk(h.stone, 0.8));
  f.shell('d', 0.24, 0.012, 0.09, -0.225, 0.07, 0.31, C.wood); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.07, 0.07, -0.225 + s * 0.095, 0, 0.31, BEAM); f.plate(0.2, 0.05, 0.004, -0.225, 0.022, 0.352, 0xd8584a);
  tart(f, -0.305, 0.082, 0.31, 0.034, BERRY[h.k % 3]); tart(f, -0.228, 0.082, 0.312, 0.034, BERRY[(h.k + 1) % 3]);
  f.wall(0.036, 0.024, 0.01, 8, -0.15, 0.082, 0.31, WHITE); f.add(new THREE.CircleGeometry(0.034, 8).rotateX(-PI / 2), -0.15, 0.088, 0.31, 0xdcd4c0);
  for (let k = 0; k < 5; k++) f.shell('b', 0.009, 0.006, 0.009, -0.165 + H(k, 3) * 0.03 + (k > 2 ? k * 0.035 - 0.05 : 0), k > 2 ? 0 : 0.089, 0.31 + (k > 2 ? 0.07 : (H(k, 5) - 0.5) * 0.03), CRUST);
  ups.forEach((x, i) => tart(f, x, 0.343, z + JET + 0.025, 0.036, BERRY[(i + h.k) % 3])); tart(f, 0.235, 0.093, z + 0.03, 0.03, BERRY[2]);
  const g = folk(h.K, f, 0.06, 0.32, 0.35, DRESS[h.k], { skirt: dk(DRESS[h.k], 0.75), apron: WHITE, hair: 0xe8e4dc, L: [-0.058, 0.085, 0.008], R: [0.062, 0.2, 0.012] });
  g.ball(0.016, 0, 0.19, -0.014, 0xe8e4dc); g.tube([0.02, 0.2, 0.022], [0.108, 0.222, 0.012], 0.0125, 0xd8a868, false, 6); for (const [a, b] of [[-0.002, 0.02], [0.108, 0.13]]) g.tube([a, 0.195 + a * 0.25, 0.022], [b, 0.195 + b * 0.25, 0.012], 0.005, 0xa8703a, false, 4);
  const b = f.sub(h.cx, 0, PI); tart(b, 0, 0.343, HD + 0.065, 0.034, BERRY[0]); logs(b, 0.02, 0.35);
}
/** 3, le pêcheur de tartes : à cheval sur la lucarne, la ligne au-dessus de la rue */
function thiefTarts(h: Home, ups: number[]) {
  const f = h.f, z = h.zc + 0.25; boxes(h, ups); door(h, 0, 0x4a6a7a, true); lamp(h, -0.11); for (const x of [-0.22, 0.22]) win(f, x, 0.1, z, 0.08, 0.085, dk(h.stone, 0.8));
  f.shell('d', 0.14, 0.012, 0.045, 0.22, 0.05, z + 0.045, C.wood); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.05, 0.036, 0.22 + s * 0.052, 0, z + 0.045, BEAM);
  const y = dormer(h, 0), g = folk(h.K, f, 0, 0.225, -0.35, BOY[h.k], { sit: true, y, legs: 0x4a6a8a, hair: 0xc8602a, L: [-0.02, y + 0.066, 0.055], R: [0.014, y + 0.055, 0.05] });
  g.cyl(0.034, 0.034, 0.005, 8, 0, y + 0.121, 0, 0xd8b868); g.cyl(0.014, 0.019, 0.02, 7, 0, y + 0.125, 0, 0xd8b868);
  const tip: V3 = [-0.2, y + 0.2, 0.42]; f.tube([0.0, y + 0.045, 0.25], tip, 0.0055, 0x8a5a30, false, 4); f.tube(tip, [-0.2, 0.55, 0.42], 0.0026, WHITE, false, 3);
  f.add(new THREE.CylinderGeometry(0.054, 0.042, 0.02, 9).rotateX(PI / 2), -0.2, 0.498, 0.42, CRUST); f.add(new THREE.CircleGeometry(0.04, 9), -0.2, 0.498, 0.4315, BERRY[h.k % 3]);
  for (let k = 0; k < 6; k++) f.cup(0.034, 0.02, 0.012, 8, (H(k, 8) - 0.5) * 0.012, y + k * 0.0115, 0.13, k % 2 ? 0xc8d4e0 : WHITE);
  // derrière, les draps noués par où il s'est sauvé
  const b = f.sub(h.cx, 0, PI), P: V3[] = [[0.02, 0.36, HD + 0.055], [0.03, 0.27, HD + 0.075], [0.02, 0.18, HD + 0.06], [0.035, 0.09, HD + 0.055], [0.05, 0.012, HD + 0.075]];
  P.slice(1).forEach((q, i) => { b.tube(P[i], q, 0.012, i % 2 ? 0xc8d8e8 : WHITE, false, 5); b.add(new THREE.OctahedronGeometry(0.019, 0), q[0], q[1], q[2], 0xe4e0d4); });
}
/** 1, les saucisses : la guirlande est coupée, le charcutier suit les perdues sur le toit */
function victimSausages(h: Home) {
  const f = h.f, z = h.zc + 0.25; door(h, -0.075, 0x6a4a34); lamp(h, -0.18);
  if (h.o.F) stall(h, 0.18, 0.26, [AWNING[h.k], WHITE]); else { win(f, 0.16, 0.1, z, 0.08, 0.085, dk(h.stone, 0.8)); f.shell('d', 0.24, 0.012, 0.085, 0.18, 0.052, z + 0.046, C.wood); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.052, 0.06, 0.18 + s * 0.1, 0, z + 0.046, BEAM); }
  // les jambons de l'étal, et la guirlande qui s'arrête net
  for (const x of [0.1, 0.17, 0.25]) { f.ball(0.026, x, 0.083, z + 0.05, x > 0.2 ? 0xe89a8a : 0xc86a58, false, 1.1, 0.7, 0.8); f.shell('b', 0.026, 0.009, 0.009, x + 0.034, 0.08, z + 0.05, WHITE); }
  const G: V3[] = Array.from({ length: 6 }, (_, k): V3 => [0.335 - k * 0.052, 0.292 - Math.sin((k / 5) * PI) * 0.045, z + JET + 0.035]); chain(f, [...G, [0.062, 0.245, z + JET + 0.035]]);
  for (const x of [0.335, 0.075]) f.shell('bd', 0.008, 0.008, 0.045, x, 0.292, z + JET + 0.02, IRON);
  // sur le toit : les perdues, de l'égout au faîte
  for (let k = 0; k < 6; k++) { const u = -0.24 + k * 0.05 + (k % 2) * 0.03, t = 0.54 - k * 0.1; link(f, on(h, 1, u - 0.022, t + 0.012, 0.058), on(h, 1, u + 0.026, t - 0.012, 0.058), 0.017, k); }
  dormer(h, 0.17);
  const x = -0.275; for (const s of [-1, 1]) f.tube([x + s * 0.03, 0, 0.45], [x + s * 0.03, 0.62, 0.315], 0.0065, C.wood, false, 4); for (let k = 1; k < 9; k++) f.shell('bd', 0.06, 0.008, 0.008, x, k * 0.066, 0.45 - k * 0.0144, dk(C.wood, 0.85));
  const g = folk(h.K, f, x, 0.418, PI, WHITE, { y: 0.268, legs: 0x5a4a5a, hair: 0x3a2a20, L: [-0.03, 0.4, 0.05], R: [0.066, 0.478, 0.0] });
  g.plate(0.05, 0.012, 0.004, 0, 0.335, -0.02, 0xb8283a); g.shell('b', 0.06, 0.012, 0.04, 0, 0.334, 0, 0xb8283a); g.shell('d', 0.012, 0.03, 0.012, 0.066, 0.47, 0, BEAM); g.box(0.058, 0.04, 0.007, 0.052, 0.5, 0, 0xd4dae0);
  // l'enseigne au cochon
  f.shell('bd', 0.008, 0.008, 0.1, -0.012, 0.31, z + JET + 0.05, IRON); f.box(0.012, 0.042, 0.066, -0.012, 0.25, z + JET + 0.066, 0xf0a0a0); f.box(0.013, 0.028, 0.024, -0.012, 0.262, z + JET + 0.108, 0xe08888);
  const b = f.sub(h.cx, 0, PI); for (let k = 0; k < 3; k++) { b.tube([-0.09 + k * 0.09, 0.24, HD + 0.06], [-0.09 + k * 0.09, 0.19, HD + 0.06], 0.002, ROPE, false, 3); b.ball(0.026, -0.09 + k * 0.09, 0.168, HD + 0.06, 0xc86a58, false, 0.8, 1.2, 0.7); } barrel(b, 0.05, 0, HD + 0.01, 0.034, 0.08);
}
/** 4, le chat : repu sur le faîte, le chapelet autour de la cheminée et jusque dans la rue */
function thiefSausages(h: Home) {
  const f = h.f, z = h.zc + 0.25, up = h.k % 2 === 0, ch = chimney(h, 0.04, up); door(h, 0.09, 0x4a6a4a); lamp(h, -0.01);
  if (h.o.F) { stall(h, -0.19, 0.26, [0x5a7ab8, 0xf0e0b0]); for (let k = 0; k < 4; k++) f.add(new THREE.CylinderGeometry(0.017, 0.017, 0.075, 6).rotateX(PI / 2), -0.28 + k * 0.06, 0.083, z + 0.05, [0xa83a5a, 0x3a5a9a, 0x5a8a4a, 0xd8b860][k]); }
  else { win(f, -0.18, 0.1, z, 0.08, 0.085, dk(h.stone, 0.8)); for (const x of [-0.27, -0.2]) { f.wall(0.026, 0.018, 0.034, 7, x, 0, z + 0.06, C.terracotta); f.ball(0.03, x, 0.052, z + 0.06, 0x5f9a4a); } }
  // derrière, sa porte à lui, et ce qu'il reste du poisson d'hier
  const b = f.sub(h.cx, 0, PI), bx = h.w / 2 - 0.17; b.add(new THREE.CircleGeometry(0.022, 8), bx, 0.062, HD + 0.018, 0x2a201a); b.cyl(0.03, 0.022, 0.01, 8, bx - 0.12, 0, 0.35, C.terracotta); for (let k = 0; k < 4; k++) b.shell('b', 0.004, 0.004, 0.026 - k * 0.004, bx - 0.135 + k * 0.01, 0.012, 0.35, WHITE);
  // deux tours de cheminée, le faîte, le pan, puis le vide
  for (const y of [1.0, 1.045]) for (let k = 0; k < 4; k++) { const g = f.sub(ch[0], ch[2], (k * PI) / 2); chain(g, [[-0.058, y, 0.058], [0, y - 0.006, 0.06], [0.058, y + (k === 3 ? 0.012 : 0), 0.058]], 0.0135); }
  if (up) {
    const R: V3[] = [[ch[0] + 0.05, 1.0, ch[2] + 0.06], [ch[0] + 0.02, 1.005, h.zc]]; for (let k = 0; k < 9; k++) R.push(on(h, 1, ch[0] + 0.02 + Math.sin(k * 0.9) * 0.03 + ((0.27 - ch[0]) * k) / 8, 0.05 + k * 0.071, 0.06));
    for (let k = 1; k < 6; k++) R.push([0.27, 0.47 - k * 0.055, 0.335]); chain(f, R, 0.014);
  } else chain(f, [[ch[0] - 0.058, 1.045, ch[2] + 0.06], [ch[0] - 0.09, 1.09, ch[2] + 0.07], [ch[0] - 0.12, 1.135, ch[2] + 0.05], [ch[0] - 0.135, 1.165, ch[2] + 0.012]], 0.0135);
  // le chat : couché en travers du faîte, ou roulé sur la cheminée, qui ne fume plus (une maison sur deux)
  const c = up ? new Lean(f.p, -0.09, h.zc, 0, 1.3, H1 + RH + 0.036) : new Lean(f.p, ch[0], ch[2], 0, 1.15, 1.13), [T1, T2] = COAT[h.k];
  c.ball(0.05, 0, 0.026, 0, T1, false, 1.5, 0.85, 1.05, 1); c.ball(0.04, 0.012, 0.008, 0, 0xf6dcb0, false, 1.35, 0.8, 1.42); c.ball(0.034, -0.092, 0.034, 0.008, T1, false, 1.05, 0.9, 1);
  for (const s of [-1, 1]) {
    c.add(new THREE.ConeGeometry(0.013, 0.026, 4, 1, true), -0.09, 0.068, 0.008 + s * 0.018, T2);
    for (const d of [-0.05, 0.042]) { c.tube([d, 0.016, s * 0.034], [d - 0.004, -0.022, s * 0.066], 0.014, T1, false, 5); c.add(new THREE.OctahedronGeometry(0.017, 0), d - 0.004, -0.026, s * 0.068, WHITE); }
  }
  for (const d of [-0.032, 0, 0.032]) c.shell('b', 0.011, 0.009, 0.05, d, 0.0605 - (d ? 0.005 : 0), 0, T2); c.shell('b', 0.018, 0.013, 0.026, -0.121, 0.02, 0.01, WHITE); c.box(0.008, 0.008, 0.01, -0.132, 0.032, 0.01, 0x5a2a22);
  c.tube([0.066, 0.02, 0], [0.1, 0.01, 0.04], 0.01, T1, false, 5); c.tube([0.1, 0.01, 0.04], [0.104, -0.06, 0.092], 0.009, T2, false, 5);
  if (!up) return;
  // le chien assis dessous, le nez en l'air
  const d = f.sub(0.27, 0.42, -PI / 2, 1.25), D = 0x8a6a4a; d.add(new THREE.BoxGeometry(0.03, 0.062, 0.034), 0.005, 0.034, 0, D, false, 0.35); d.box(0.028, 0.026, 0.028, -0.006, 0.062, 0, D); d.add(new THREE.BoxGeometry(0.014, 0.022, 0.014), -0.012, 0.094, 0, dk(D, 0.7), false, 0.3);
  for (const s of [-1, 1]) { d.box(0.01, 0.036, 0.01, -0.016, 0, s * 0.01, D); d.box(0.012, 0.02, 0.005, 0.004, 0.058, s * 0.017, dk(D, 0.7)); } d.tube([0.022, 0.012, 0], [0.056, 0.03, 0.012], 0.005, D, false, 4);
}
/** 2, les ardoises : le trou, l'homme en bonnet de nuit et son parapluie */
function victimSlates(h: Home, ups: number[]) {
  const f = h.f, z = h.zc + 0.25; chimney(h); door(h, 0.2, 0x5a4a6a); lamp(h, 0.09); win(f, -0.02, 0.1, z, 0.08, 0.085, dk(h.stone, 0.8)); logs(f, -0.27, z + 0.045);
  // le trou : son bord de lattes, le grenier allumé la nuit, trois chevrons, les ardoises cassées
  const u0 = -0.12, t0 = 0.27, ring = (r: number, n: number) => Array.from({ length: 9 }, (_, k): V3 => { const a = (k / 9) * PI * 2, q = r * (0.8 + H(k, 77) * 0.4); return on(h, 1, u0 + Math.cos(a) * q * 1.15, t0 - Math.sin(a) * q, n); });
  facet(f, ring(0.135, 0.05), 0xc8a878); facet(f, ring(0.112, 0.053), 0x33261e, true);
  for (const d of [-0.07, 0, 0.07]) h.P.flat(1, u0 + d - 0.007, u0 + d + 0.007, t0 - 0.09, t0 + 0.1, 0.056, 0.056, C.wood); h.P.flat(1, u0 - 0.115, u0 + 0.12, t0 + 0.03, t0 + 0.042, 0.058, 0.058, dk(C.wood, 0.85));
  for (const [u, t, r] of [[0.05, 0.4, 0.4], [-0.05, 0.47, -0.3], [-0.27, 0.43, 0.7], [0.03, 0.51, 1.1]]) { const P = on(h, 1, u, t, 0.056); f.add(new THREE.BoxGeometry(0.058, 0.007, 0.05).rotateY(r), ...P, dk(h.rc, 0.72), false, 0, h.P.ang); }
  const b0 = on(h, 1, u0, t0, 0), y = b0[1] - 0.075, g = folk(h.K, f, u0, b0[2] + 0.02, 0.15, WHITE, { y, legs: WHITE, hair: 0x8a8078, L: [-0.05, y + 0.1, 0.05], R: [0.062, y + 0.125, 0.035] });
  g.cup(0.012, 0.021, 0.035, 6, 0, y + 0.18, 0, 0xd8584a); g.tube([0, y + 0.21, 0], [-0.045, y + 0.205, -0.008], 0.009, 0xd8584a, false, 5); g.ball(0.013, -0.052, y + 0.196, -0.008, WHITE); g.shell('d', 0.034, 0.016, 0.01, 0, y + 0.137, 0.018, 0xa89c90);
  // le parapluie, penché par le vent
  const U = (r: number, up: number, k: number): V3 => { const a = (k / 8) * PI * 2, q = new THREE.Vector3(Math.cos(a) * r, up, -Math.sin(a) * r).applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.42); return [0.07 + q.x, y + 0.3 + q.y, b0[2] + 0.06 + q.z]; };
  f.tube([u0 + 0.066, y + 0.09, b0[2] + 0.046], U(0, 0.075, 0), 0.005, 0x8a5a30, false, 4);
  for (let k = 0; k < 8; k++) for (const s of [0, 1]) { const q = [U(0, 0.07, 0), U(0.095, 0.035, k), U(0.14, -0.02, k), U(0.14, -0.02, k + 1), U(0.095, 0.035, k + 1)]; facet(f, s ? q.reverse() : q, dk(k % 2 ? WHITE : UMBRELLA[h.k], s ? 0.65 : 1)); }
  // le matelas trempé, pendu à la fenêtre de l'étage
  const m = ups[0]; f.shell('d', 0.07, 0.014, 0.05, m, 0.35, z + JET + 0.03, WHITE); for (let k = 0; k < 4; k++) f.shell('bt', 0.0175, 0.1, 0.014, m - 0.026 + k * 0.0175, 0.262, z + JET + 0.05, k % 2 ? 0x6a8ab8 : WHITE);
  bucket(f, -0.14, 0.33, 0.03); bucket(f, -0.07, 0.37, 0.025); f.cyl(0.05, 0.038, 0.03, 9, 0.03, 0, 0.345, C.metal); f.add(new THREE.CircleGeometry(0.044, 9).rotateX(-PI / 2), 0.03, 0.0315, 0.345, 0x7ac0e0);
  const b = f.sub(h.cx, 0, PI); f.shell('tb', 0.012, 0.05, 0.03, h.cx + 0.07, 0, -0.35, BEAM); f.shell('tb', 0.012, 0.05, 0.03, h.cx - 0.09, 0, -0.35, BEAM); b.shell('d', 0.2, 0.01, 0.045, 0.01, 0.05, 0.35, C.wood); bucket(b, -0.04, 0.35, 0.022, 0.06); bucket(b, 0.05, 0.35, 0.022, 0.06);
}
/** 5, le toit de toutes les couleurs : le voisin en cloue encore une */
function thiefSlates(h: Home) {
  const f = h.f, z = h.zc + 0.25, other = ROOF.filter((c) => c !== h.rc).map((c) => dk(c, 1.12)); door(h, 0.21, 0x7a4a34); lamp(h, 0.1); win(f, 0, 0.1, z, 0.08, 0.085, dk(h.stone, 0.8));
  // l'échelle couchée sur le pan, l'homme et son marteau
  const u = 0.12; for (const s of [-1, 1]) { const a = on(h, 1, u + s * 0.036, 0.0, 0.062), q = on(h, 1, u + s * 0.036, 0.5, 0.062); f.tube(a, q, 0.0065, C.wood, false, 4); }
  for (let k = 0; k < 7; k++) h.P.flat(1, u - 0.036, u + 0.036, 0.04 + k * 0.068, 0.052 + k * 0.068, 0.066, 0.066, dk(C.wood, 0.85));
  const P = on(h, 1, u, 0.38, 0.075), y = P[1], g = folk(h.K, f, u, P[2] + 0.012, PI - 0.3, BOY[(h.k + 2) % 4], { y, legs: 0x5a4a3a, hair: 0x2a2220, hat: 'cap', hatColor: 0x8a5a34, L: [-0.062, y + 0.1, 0.06], R: [0.06, y + 0.2, 0.02] });
  g.tube([0.06, y + 0.185, 0.02], [0.062, y + 0.255, 0.012], 0.005, C.wood, false, 4); g.box(0.05, 0.02, 0.02, 0.062, y + 0.25, 0.012, IRON); g.add(new THREE.BoxGeometry(0.075, 0.07, 0.009), -0.085, y + 0.11, 0.075, other[2], false, 0.15, -0.6);
  // les ardoises des autres, en pile sur le faîte, et la brouette qui en est pleine
  for (let k = 0; k < 6; k++) f.shell('b', 0.075, 0.011, 0.06, -0.2 + (H(k, 21) - 0.5) * 0.02, H1 + RH + 0.036 + k * 0.011, h.zc, other[k % 3], false, 0, (H(k, 22) - 0.5) * 0.5);
  // perchée dessus, la pie, voleuse elle aussi
  const m = new Lean(f.p, -0.2, h.zc, -0.5, 1, H1 + RH + 0.102); m.ball(0.024, 0, 0.026, 0, 0x26262e, false, 1.35, 0.9, 0.85); m.ball(0.017, 0.006, 0.02, 0.008, WHITE); m.ball(0.016, 0.03, 0.05, 0, 0x26262e); m.add(new THREE.ConeGeometry(0.006, 0.02, 4, 1, true).rotateZ(-PI / 2), 0.05, 0.05, 0, 0xe0b040); m.box(0.062, 0.006, 0.016, -0.05, 0.03, 0, 0x2a4a6a, false, 0.35);
  const c = f.sub(-0.225, 0.345, 0.12); c.box(0.17, 0.012, 0.09, 0, 0.045, 0, C.wood); for (const s of [-1, 1]) { c.shell('b', 0.17, 0.035, 0.008, 0, 0.055, s * 0.043, dk(C.wood, 0.9)); c.tube([0.08, 0.05, s * 0.034], [0.155, 0.07, s * 0.034], 0.006, BEAM, false, 4); c.shell('tb', 0.01, 0.045, 0.01, 0.06, 0, s * 0.034, BEAM); }
  c.add(new THREE.CylinderGeometry(0.033, 0.033, 0.014, 9).rotateX(PI / 2), -0.105, 0.033, 0, BEAM); for (let k = 0; k < 6; k++) c.add(new THREE.BoxGeometry(0.012, 0.075, 0.07), -0.06 + k * 0.021, 0.098, 0, other[k % 3], false, -0.18);
  // derrière, le reste du butin sous une bâche trop courte
  const b = f.sub(h.cx, 0, PI); for (let k = 0; k < 4; k++) b.shell('b', 0.13, 0.02, 0.075, 0.01 + (k % 2) * 0.012, k * 0.02, 0.35, other[k % 3]); b.box(0.1, 0.012, 0.086, -0.01, 0.08, 0.35, 0xc8b48a, false, 0.06);
}
/** Les ardoises des autres, sur le toit rapiécé : des plaques de deux ou trois rangs, chacune de la couleur d'un voisin */
const PATCH: [number, number, number, number, number, number][] = [[1, 2, 4, 2, 4, 0], [1, 6, 8, 1, 2, 1], [1, 1, 2, 5, 6, 2], [1, 5, 6, 4, 4, 1], [1, 7, 9, 6, 7, 0], [1, 4, 5, 7, 8, 1], [1, 1, 2, 1, 1, 2], [-1, 1, 3, 2, 3, 1], [-1, 5, 7, 4, 6, 0], [-1, 3, 4, 6, 7, 2], [-1, 7, 8, 1, 2, 2]];

/** Châssis de toit : la vitre du grenier, dans son cadre */
function skylight(h: Home, u: number, t: number) { h.P.flat(1, u - 0.045, u + 0.045, t, t + 0.12, 0.053, 0.053, BEAM); h.P.flat(1, u - 0.034, u + 0.034, t + 0.012, t + 0.108, 0.056, 0.056, C.win, true); h.P.flat(1, u - 0.004, u + 0.004, t + 0.012, t + 0.108, 0.058, 0.058, BEAM); }
/** Milieu de la porte, par variante, sur une maison qui n'est pas retournée */
const DOOR = [0.04, -0.075, 0.2, 0, 0.09, 0.21];
/** Les marchandises de l'échoppe, selon le tirage : pains, étoffes, poteries, légumes */
function wares(h: Home, x: number) {
  const f = h.f, z = h.zc + 0.3;
  for (let i = 0; i < 4; i++) {
    const u = x - 0.09 + i * 0.06;
    if (h.k === 0) f.ball(0.022, u, 0.08, z, i % 2 ? 0xd8a058 : 0xc88a44, false, 1.2, 0.7, 0.9);
    else if (h.k === 1) f.add(new THREE.CylinderGeometry(0.017, 0.017, 0.075, 6).rotateX(PI / 2), u, 0.083, z, [0xa83a5a, 0x3a5a9a, 0x5a8a4a, 0xd8b860][i]);
    else if (h.k === 2) { f.wall(0.012, 0.022, 0.03, 7, u, 0.066, z, i % 2 ? C.terracotta : 0x6a8aa8); f.wall(0.018, 0.012, 0.012, 7, u, 0.096, z, i % 2 ? C.terracotta : 0x6a8aa8); }
    else f.ball(0.021, u, 0.082, z, [0xd8502e, 0x7aa84a, 0xe8a030, 0x8a4a7a][i], false, 1, 0.9, 1);
  }
}
/** L'oriel : une loge vitrée sous l'égout, sur ses corbeaux */
function oriel(h: Home, x: number) {
  const f = h.f, z = h.zc + HD, zf = z + 0.05;
  f.shell('bt', 0.18, 0.165, 0.05, x, 0.3, z + 0.025, h.wall); f.shell('d', 0.196, 0.016, 0.058, x, 0.287, z + 0.028, BEAM); f.shell('bd', 0.196, 0.014, 0.058, x, 0.465, z + 0.028, BEAM);
  for (const s of [-1, 1]) { f.plate(0.016, 0.165, 0.008, x + s * 0.082, 0.3, zf + 0.003, BEAM); f.shell('tbd', 0.018, 0.06, 0.03, x + s * 0.06, 0.23, z + 0.013, dk(BEAM, 0.86)); const e = f.sub(x + s * 0.09, z + 0.025, (s * PI) / 2); e.shell('rlbdt', 0.034, 0.1, 0.002, 0, 0.352, 0.002, C.win, true); }
  f.plate(0.012, 0.165, 0.008, x, 0.3, zf + 0.003, BEAM); for (const s of [-1, 1]) { f.shell('rlbdt', 0.064, 0.1, 0.003, x + s * 0.04, 0.352, zf + 0.002, C.win, true); bar(f, x + s * 0.04, 0.352, x + s * 0.04, 0.452, 0.006, zf + 0.006, BEAM); }
  bar(f, x - 0.09, 0.345, x + 0.09, 0.345, 0.014, zf + 0.008, BEAM);
}
/** Enseigne de fer forgé et son écu */
function sign(h: Home, x: number) {
  const f = h.f, z = h.zc + HD; f.shell('bd', 0.007, 0.007, 0.1, x, 0.32, z + 0.05, IRON); f.box(0.01, 0.055, 0.055, x, 0.255, z + 0.062, AWNING[h.k]); f.box(0.012, 0.02, 0.02, x, 0.272, z + 0.062, C.gold);
}
/** La cour de derrière, une sur quatre selon le tirage : le bûcher, le potager, la corde à linge, le tonneau de pluie */
function yard(h: Home) {
  const b = h.f.sub(h.cx, 0, PI), q = (h.o.v + h.k) % 4, z = 0.35;
  if (q === 0) { logs(b, 0.02, z); logs(b, -0.14, z); }
  else if (q === 1) { patch(b, 0.0, 0.39, 0.26, h.k); pot(b, -0.2, 0.37, 1, h.k); }
  else if (q === 2) washing(b, -0.03, 0.41, 0.46, h.k);
  else { barrel(b, 0.06, 0, z, 0.036, 0.09); b.box(0.08, 0.06, 0.07, -0.05, 0, z, 0xb48a5e, false, 0, 0.2); bench(b, -0.22, z, 0.15); }
}
/** Les neuf maisons sur dix : simples, chacune sa façade */
function plain(h: Home, ups: number[]) {
  const { f, k, side: s } = h, v = h.o.v, z = h.zc + 0.25, st = dk(h.stone, 0.8), x = DOOR[v] * s;
  door(h, x, [[0x8a4a3a, 0x4a6a7a, 0x4a6a4a, 0x5a4a6a], [0x6a4a34, 0x7a4a34, 0x3a5a6a, 0x5a6a3a]][v % 2][k], v % 3 === 0); lamp(h, x + (v === 3 ? -0.11 : v === 0 ? 0.11 * s : -0.11 * s));
  const low = (u: number) => win(f, u, 0.1, z, 0.08, 0.085, st), shop = (u: number) => { if (h.o.F) { stall(h, u, 0.26, [AWNING[k], WHITE]); wares(h, u); } else { low(u); bench(f, u, z + 0.05, 0.16); } };
  boxes(h, v === 5 ? ups.filter((u) => u !== orielAt(h, ups)) : ups);
  if (v !== 1 && v !== 3) chimney(h, v === 4 ? 0.04 : 0);
  if (v === 0) { if (h.turn) turret(h, h.turn); else dormer(h, 0); low(-0.2 * s); low(0.235 * s); bench(f, -0.2 * s, z + 0.045, 0.15); pot(f, -0.075 * s, z + 0.05, 1, k); }
  else if (v === 1) { shop(0.18 * s); dormer(h, 0.17 * s); sign(h, -0.0 * s); climber(f, -0.27 * s, 0.02, 0.23, z + 0.012, -s, k); pot(f, -0.29 * s, z + 0.055, 1.05); }
  else if (v === 2) { low(-0.02 * s); logs(f, -0.27 * s, z + 0.045); for (const e of [-1, 1]) dormer(h, 0.17 * e); pot(f, 0.085 * s, z + 0.05, 1, k + 2); }
  else if (v === 3) { dormer(h, 0); for (const e of [-1, 1]) { low(0.22 * e); pot(f, 0.125 * e, z + 0.05, 1.1, k); } bench(f, 0.24 * s, z + 0.045, 0.14); climber(f, -0.32 * s, 0.02, 0.23, z + 0.012, s, k + 1, 5); climber(f, -0.32 * s, 0.24, 0.5, z + JET + 0.012, s, k + 1, 9); }
  else if (v === 4) { for (const u of [-0.16, 0.12]) skylight(h, u * s, 0.3); shop(-0.19 * s); low(0.25 * s); if (h.o.F) sign(h, 0.012 * s); barrel(f, 0.265 * s, 0, z + 0.05, 0.03, 0.07); }
  else { const u = orielAt(h, ups); oriel(h, u); low(0); bench(f, u, z + 0.06, 0.16); dormer(h, 0.17 * s); pot(f, 0.09 * s, z + 0.05, 1.05, k); pot(f, 0.315 * s, z + 0.05, 1.05, k + 1); }
  yard(h);
}
/** La fenêtre de l'étage que l'oriel remplace : la plus loin de la porte */
const orielAt = (h: Home, ups: number[]) => (h.side > 0 ? ups[0] : ups[ups.length - 1]);

/** De loin : la même silhouette, la même ligne de toits, et ce qui se voyait de la façade ou de la scène */
function far(h: Home, F: Lean) {
  const { x0, x1, w, cx, zc, r0, r1, rc, side: sd } = h, P = h.P.to(F), v = h.o.v, zu = zc + HD;
  F.shell('tb', w, G0, 0.5, cx, 0, zc, h.stone); F.shell('t', w, H1 - G0, 2 * HD, cx, G0, zc, h.wall);
  for (const g of [F, F.sub(cx, 0, PI)]) {
    const s = g === F, a = s ? x0 : -w / 2, zz = (s ? zu : 0.33) + 0.004, k = w > 0.95 ? 7 : 5;
    bar(g, a, G0 + 0.006, a + w, G0 + 0.006, 0.03, zz, BEAM);
    for (let i = 0; i <= k; i++) bar(g, a + (i * w) / k + (i ? i === k ? -0.012 : 0 : 0.012), G0, a + (i * w) / k + (i ? i === k ? -0.012 : 0 : 0.012), 0.5, 0.024, zz, BEAM);
    for (let i = 1; i < k - 1; i += 2) g.shell('rlbdt', 0.085, 0.11, 0.002, a + ((i + 0.5) * w) / k, 0.35, zz + 0.002, C.win, true);
  }
  F.shell('rlbdt', 0.12, 0.17, 0.004, DOOR[v] * sd, 0.03, zc + 0.254, C.door);
  P.plain(rc, BEAM);
  for (const q of [-1, 1]) if (h.free(q)) {
    const x = q < 0 ? x0 : x1, e = F.sub(x, zc, (q * PI) / 2);
    facet(F, [[x, H1, zc + q * HD], [x, H1, zc - q * HD], [x, H1 + RH, zc]], h.wall); e.shell('rlbdt', 0.08, 0.1, 0.002, 0, 0.35, 0.004, C.win, true);
    bar(e, -HD, G0 + 0.006, HD, G0 + 0.006, 0.03, 0.005, BEAM); bar(e, -HD, H1, HD, H1, 0.024, 0.005, BEAM); bar(e, 0, H1, 0, H1 + RH, 0.024, 0.006, BEAM); for (const k of [-1, 1]) bar(e, k * 0.1, G0, k * 0.1, H1, 0.022, 0.006, BEAM);
  }
  const chx = r0 + (r1 - r0) * 0.78; if (h.o.scene ? v % 2 === 0 : v !== 1 && v !== 3) F.shell('b', 0.11, 0.36, 0.11, chx, 0.72, zc - 0.12, h.stone);
  const lucarne = (x: number) => { F.shell('bdt', 0.13, 0.22, 0.16, x, H1 - 0.05, zu - 0.08, h.wall); F.shell('rlbdt', 0.06, 0.08, 0.002, x, 0.6, zu + 0.003, C.win, true); F.add(new THREE.CylinderGeometry(0.098, 0.098, 0.24, 3, 1, false, PI).rotateX(PI / 2).scale(1, 0.75, 1), x, 0.755, zu - 0.09, dk(rc, 0.92)); };
  const tourelle = () => { const x = h.turn > 0 ? x1 - 0.02 : x0 + 0.02; F.wall(0.08, 0.04, 0.45, 6, x, 0.18, zc + 0.25, h.wall); F.cone(0.11, 0.35, 6, x, H1 + 0.08, zc + 0.25, dk(rc, 0.92)); };
  const auvent = (x: number, c: number) => { if (h.o.F) F.shell('b', 0.28, 0.02, 0.1, x, 0.19, zc + 0.3, c); };
  if (!h.o.scene) {
    if (v === 0) { if (h.turn) tourelle(); else lucarne(0); } else if (v === 2) { lucarne(-0.17); lucarne(0.17); F.shell('b', 0.15, 0.1, 0.07, -0.27 * sd, 0, zc + 0.295, C.wood); } else if (v !== 4) lucarne(v === 3 ? 0 : 0.17 * sd);
    if (v === 1 || v === 4) auvent((v === 1 ? 0.18 : -0.19) * sd, AWNING[h.k]);
    if (v === 5) { const u = orielAt(h, [cx - w * (w > 0.95 ? 2 / 7 : 0.2), cx + w * (w > 0.95 ? 2 / 7 : 0.2)]); F.shell('b', 0.196, 0.18, 0.06, u, 0.29, zu + 0.03, BEAM); F.shell('rlbdt', 0.16, 0.1, 0.002, u, 0.352, zu + 0.062, C.win, true); }
    if (v % 2) F.shell('b', 0.05, 0.075, 0.05, [0, -0.29, 0, -0.125, 0, 0.315][v] * sd, 0, zc + 0.3, 0x5f9a4a);
    return;
  }
  if (v === 4) F.shell('tb', 0.128, 0.05, 0.128, chx, 1.0, zc - 0.12, SAUSAGE);
  if (v === 0) {
    if (h.turn) tourelle();
    F.shell('b', 0.24, 0.085, 0.09, -0.225, 0, 0.31, C.wood); for (const x of [-0.3, -0.225]) F.shell('b', 0.055, 0.02, 0.055, x, 0.085, 0.31, CRUST); blob(F, 0.06, 0.32, 0.02, DRESS[h.k]);
  } else if (v === 3) {
    lucarne(0); blob(F, 0, 0.21, 0.82, BOY[h.k]); F.tube([0, 0.87, 0.25], [-0.2, 1.02, 0.42], 0.007, 0x8a5a30, false, 3); F.box(0.095, 0.095, 0.02, -0.2, 0.45, 0.42, CRUST);
  } else if (v === 1) {
    lucarne(0.17); auvent(0.18, AWNING[h.k]); bar(F, -0.275, 0, -0.275, 0.6, 0.06, 0.37, C.wood); blob(F, -0.275, 0.41, 0.29, WHITE);
    for (let k = 0; k < 3; k++) P.flat(1, -0.24 + k * 0.1, -0.17 + k * 0.1, 0.47 - k * 0.2, 0.5 - k * 0.2, 0.06, 0.06, SAUSAGE);
  } else if (v === 4) {
    auvent(-0.19, 0x5a7ab8);
    const up = h.k % 2 === 0, c = COAT[h.k][0], q: V3 = up ? [-0.09, 0.985, zc] : [Math.min(chx, 0.38), 1.12, zc - 0.12];
    F.box(0.18, 0.09, 0.11, ...q, c); F.box(0.075, 0.075, 0.075, q[0] - 0.115, q[1] + 0.015, q[2], c); if (!up) return;
    P.flat(1, chx, chx + 0.03, 0, P.sl, 0.06, 0.06, SAUSAGE); F.shell('bd', 0.028, 0.27, 0.02, Math.min(chx + 0.015, 0.4), 0.2, 0.325, SAUSAGE); F.shell('b', 0.05, 0.1, 0.05, 0.27, 0, 0.42, 0x8a6a4a);
  } else if (v === 2) {
    P.flat(1, -0.24, 0.0, 0.17, 0.38, 0.052, 0.052, 0x33261e, true); blob(F, -0.12, 0.14, 0.72, WHITE);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2, q = ((k + 1) / 6) * PI * 2; facet(F, [[0.09, 1.03, 0.19], [0.07 + Math.cos(a) * 0.14, 0.97 - Math.cos(a) * 0.05, 0.19 - Math.sin(a) * 0.14], [0.07 + Math.cos(q) * 0.14, 0.97 - Math.cos(q) * 0.05, 0.19 - Math.sin(q) * 0.14]], k % 2 ? WHITE : UMBRELLA[h.k]); }
    F.shell('b', 0.16, 0.045, 0.06, -0.05, 0, 0.345, 0x7a98a8);
  } else {
    const other = ROOF.filter((c) => c !== rc).map((c) => dk(c, 1.12));
    for (const [s, j0, j1, i0, i1, c] of PATCH) { const a = Math.max(-0.5 + i0 * 0.115, P.r0), b = Math.min(-0.5 + (i1 + 1) * 0.115, P.r1); if (b - a > 0.02) P.flat(s, a, b, (j0 * P.sl) / ROWS, Math.min(((j1 + 1) * P.sl) / ROWS, P.sl - 0.014), P.t + 0.016, P.t + 0.016, other[c]); }
    blob(F, 0.12, 0.2, 0.68, BOY[(h.k + 2) % 4]); F.shell('b', 0.17, 0.12, 0.09, -0.225, 0, 0.345, other[1]);
  }
}

/**
 * La maison de `x0` à `x1`, au fond `zc` ; le toit de rcx - rw / 2 à rcx + rw / 2 (calculés par `house` de models.ts). Le tirage
 * `k` vient du bloc et de la place dans le bloc, déjà dans la clé du cache : ses couleurs et son côté ne coûtent aucun modèle de plus
 */
export function timberHouse(p: Parts, o: HouseO, x0: number, x1: number, zc: number, rw: number, rcx: number, K: ModelKit) {
  const v = o.v % 6, k = ((o.row ?? v) + (o.L ? 1 : 0) + (o.R ? 2 : 0)) % 4, f = new Lean(p, 0, 0, 0, 1, 0), free = (s: number) => (s < 0 ? !o.L : !o.R);
  const r0 = rcx - rw / 2, r1 = rcx + rw / 2, rc = ROOF[(o.row ?? v) % 4], side = o.scene || k % 2 === 0 ? 1 : -1;
  const h: Home = { K, f, o: { ...o, v }, x0, x1, w: x1 - x0, cx: (x0 + x1) / 2, zc, r0, r1, rc, stone: [0xd3cbbd, 0xc6beb0][v % 2], wall: [0xf4ead8, 0xf1e4cc, 0xf6efe2][v % 3], free, turn: v ? 0 : free(side) ? side : free(-side) ? -side : 0, k, side, P: new Pitch(f, H1, RH, HD, zc, 0.09, r0, r1, free) };
  const ups = walls(h, v === 5 && !o.scene ? (side > 0 ? 0 : h.w > 0.95 ? 2 : 1) : -1), other = ROOF.filter((c) => c !== rc);
  roofing(h, v === 5 && o.scene ? (s, j, i) => { const q = PATCH.find((a) => a[0] === s && j >= a[1] && j <= a[2] && i >= a[3] && i <= a[4]); return q && dk(other[q[5]], 1.02 + H(i + j * 7, 91) * 0.2); } : undefined);
  if (!o.scene) plain(h, ups);
  else if (v === 0) { chimney(h); if (h.turn) turret(h, h.turn); else dormer(h, 0); victimTarts(h, ups); }
  else if (v === 3) thiefTarts(h, ups);
  else if (v === 1) victimSausages(h);
  else if (v === 4) thiefSausages(h);
  else if (v === 2) victimSlates(h, ups);
  else thiefSlates(h);
  if (!o.F) garden(h);
  const F = K.far?.(); if (F) far(h, new Lean(F, 0, 0, 0, 1, 0));
}
