import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, ROPE, H, dk, tiledRoof, mason, lantern, brazier, CREW } from './maquette';
import { TEAM_FLAG, TEAM_A } from './teamPaint';

/**
 * Le chantier naval (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 1b, 22 déc. 2026), de -1,5 à 1,5, façade
 * vers +z : la cale descend vers le bord +z, où est l'eau. Au centre, le navire en construction sur sa cale (l'âme de l'ancien
 * modèle, gardée), entouré d'échafaudages ; autour, l'engin de levage de l'âge, l'atelier, les bois ou les tôles, la forge.
 * - Moyen Âge : la caraque sur ses couples, à demi bordée, la grue à roue où marche un homme, la cale de bois, la voilerie
 *   au toit de chaume et sa voile qui sèche, l'étuve où l'on cintre les bordages, la chaudière à brai, le sculpteur et sa
 *   figure de proue, le maître charpentier à ses plans.
 * - Âge industriel : le vapeur de tôle rivetée et sa cheminée, la grue à vapeur sur ses rails, l'atelier des tôles en dents
 *   de scie et sa haute cheminée, la rouleuse, la forge des rivets, le wagon de tôles, l'hélice de bronze qui attend.
 * - Âge moderne : le cargo dans la cale sèche, le grand portique qui descend le bloc de la passerelle, la halle
 *   d'assemblage, les blocs de coque peints, la nacelle du soudeur, les projecteurs.
 * - Âge futuriste : la coque blanche qu'imprime le portique, les bras robots, le dôme de verre et sa tour de contrôle,
 *   l'hologramme du navire, le drone qui apporte un panneau.
 */
const FLARE = 0.35, TAN = Math.tan(0.35);
const X = -0.45, Z0 = -1.2, Z1 = 1.22, ZC = 0.02, WOOD = 0xb08968, HULLW = 0x9a6a44, PITCH = 0x2e2620, LIT = 0xffd890;

/** La cale : plan incliné (haut côté terre, bas côté eau) ou bassin à plat ; `pb` pose une pièce dessus, inclinée comme elle */
function slipway(p: Parts, dry: boolean) {
  const drop = dry ? 0 : 0.16, ang = dry ? 0 : Math.atan2(drop, Z1 - Z0);
  const slip = (z: number) => (dry ? 0.05 : 0.04 + drop * (1 - (z - Z0) / (Z1 - Z0)));
  const pb = (w: number, h: number, d: number, x: number, z: number, hy: number, c: number, rz = 0, glow: boolean | 'neon' = false) =>
    p.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), x, slip(z) + hy, z, c, 0, glow, rz, ang);
  return { slip, pb, ang };
}
/**
 * La coque sur sa cale : quille, étrave, étambot, couples, bordé (tribord bien avancé, bâbord seulement à l'arrière, pour
 * qu'on voie les couples), barrots. `plate` : virures de tôle et rivets au lieu des bordages
 */
function hull(p: Parts, S: ReturnType<typeof slipway>, o: { L: number; B: number; Hh: number; ribs: number; m: number; plank: (r: number) => number; rows: number; port: number; plate: boolean; deck?: number }) {
  const { pb, slip, ang } = S, zb = ZC + o.L / 2, zs = ZC - o.L / 2, hy0 = 0.07;
  const half = (z: number) => { const t = Math.abs((z - ZC) / (o.L / 2)); return o.B * (1 - Math.pow(t, 2.6) * 0.7); };
  pb(0.06, 0.05, o.L, X, ZC, hy0 - 0.03, o.ribs);
  p.add(new THREE.BoxGeometry(0.05, 0.46, 0.06).translate(0, 0.23, 0), X, slip(zb) + hy0, zb + 0.05, o.ribs, 0, false, 0, ang - 0.45);
  p.add(new THREE.BoxGeometry(0.05, 0.4, 0.06).translate(0, 0.2, 0), X, slip(zs) + hy0, zs - 0.04, o.ribs, 0, false, 0, ang + 0.2);
  for (let i = 0; i < o.m; i++) {
    const z = zs + 0.1 + (i * (o.L - 0.2)) / (o.m - 1), w = half(z);
    pb(w * 1.6, 0.02, 0.028, X, z, hy0, o.ribs);
    for (const s of [-1, 1]) pb(0.024, o.Hh * (0.75 + 0.25 * (w / o.B)), 0.028, X + s * w * 0.48, z, hy0, o.ribs, -s * FLARE);
  }
  const seg = 8;
  for (let k = 0; k < seg; k++) {
    const za = zs + 0.04 + (k * (o.L - 0.08)) / seg, zm = za + (o.L - 0.08) / seg / 2, w = half(zm), len = ((o.L - 0.08) / seg) * 1.03;
    for (const s of [-1, 1]) {
      const rows = s > 0 ? (k < seg - 1 ? o.rows : 2) : k < o.port ? o.rows - 1 : 0;
      // (chaque virure suit l'évasement des couples : plus haute, plus au large)
      const hr = o.Hh / o.rows, out = (y: number) => w * 0.48 + 0.016 + y * TAN;
      for (let r = 0; r < rows; r++) pb(0.016, hr + 0.006, len, X + s * out(0.01 + r * hr), zm, hy0 + 0.01 + r * hr * Math.cos(FLARE), o.plank(r), -s * FLARE);
      if (o.plate && s > 0) for (let r = 0; r < rows; r++) for (const dz of [-len / 3, 0, len / 3]) pb(0.008, 0.008, 0.008, X + out(0.04 + r * hr) + 0.012, zm + dz, hy0 + 0.04 + r * hr, 0x23272e);
    }
  }
  for (let i = 0; i < 5; i++) pb(o.B * 1.7, 0.014, 0.026, X, zs + 0.3 + i * (o.L - 0.5) / 4, hy0 + o.Hh * 0.95, o.ribs);
  // le pont déjà posé sur l'arrière et le milieu, l'avant encore ouvert sur ses barrots
  if (o.deck != null) pb(o.B * 1.9, 0.012, o.L * 0.62, X, zs + o.L * 0.36, hy0 + o.Hh * 0.95 + 0.012, o.deck);
  return { zs, zb, hy0, top: hy0 + o.Hh * 0.95 };
}
/** Échafaudage le long de la coque, des deux côtés : montants, deux plateaux, lisses, échelles */
function scaffold(p: Parts, S: ReturnType<typeof slipway>, sx: number, post: number, deck: number, zs: number[], sides = [-1, 1]) {
  const { slip, ang } = S;
  for (const z of zs) for (const s of sides) p.cyl(0.01, 0.012, 0.5, 5, X + s * sx, slip(z) - 0.02, z, post);
  for (const s of sides) for (const lvl of [0.18, 0.36]) {
    const z0 = zs[0], z1 = zs[zs.length - 1], zm = (z0 + z1) / 2;
    p.add(new THREE.BoxGeometry(0.12, 0.012, z1 - z0 + 0.06), X + s * (sx - 0.05), slip(zm) + lvl, zm, deck, 0, false, 0, ang);
    p.add(new THREE.BoxGeometry(0.008, 0.008, z1 - z0 + 0.06), X + s * (sx + 0.01), slip(zm) + lvl + 0.07, zm, post, 0, false, 0, ang);
  }
  for (const s of sides) for (let i = 0; i + 1 < zs.length; i++) {
    const dz = zs[i + 1] - zs[i], zm = (zs[i] + zs[i + 1]) / 2;
    p.add(new THREE.BoxGeometry(0.008, 0.008, Math.hypot(dz, 0.36)), X + s * sx, slip(zm) + 0.2, zm, post, 0, false, 0, Math.atan2(0.36, dz) * (i % 2 ? 1 : -1));
  }
}
/** Échelle droite, appuyée (inclinaison `lean` vers -z) */
function ladderAt(p: Parts, x: number, y: number, z: number, h: number, lean: number, c: number) {
  for (const d of [-0.022, 0.022]) p.add(new THREE.BoxGeometry(0.008, h, 0.008).translate(0, h / 2, 0), x + d, y, z, c, 0, false, 0, lean);
  for (let i = 1; i < Math.floor(h / 0.06); i++) p.box(0.044, 0.006, 0.006, x, y + i * 0.06 * Math.cos(lean), z + i * 0.06 * Math.sin(lean), c);
}
/** Rouleau de cordage ou de câble */
function coil(f: Fr, x: number, z: number, c: number, r = 0.05) {
  f.add(new THREE.TorusGeometry(r, r * 0.36, 4, 10).rotateX(PI / 2), x, 0.018, z, c); f.add(new THREE.TorusGeometry(r * 0.66, r * 0.32, 4, 10).rotateX(PI / 2), x, 0.046, z, dk(c, 0.9));
}
/** Pile de grumes (le long de x) */
function logs(f: Fr, x: number, z: number, n: number, len: number, r: number, seed: number) {
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
    f.add(new THREE.CylinderGeometry(r, r, len, 6).rotateZ(PI / 2), x + (j + i * 0.5 - (n - 1) / 2) * r * 2.05, r + i * r * 1.75, z, dk(0x7a5636, 0.9 + H(i + j, seed) * 0.16));
  }
}
/** Pile de planches ou de tôles */
function stack(f: Fr, x: number, z: number, w: number, d: number, n: number, c: number, ry = 0) {
  for (let i = 0; i < n; i++) f.box(w, 0.018, d, x, i * 0.02, z, dk(c, 0.88 + (i % 2) * 0.1), false, 0, ry);
}
/** Tonneau debout */
function barrel(f: Fr, x: number, z: number, c: number, y = 0) {
  f.cyl(0.04, 0.04, 0.1, 8, x, y, z, c); for (const h of [0.014, 0.08]) f.cyl(0.043, 0.043, 0.008, 8, x, y + h, z, 0x2a2a2e);
}
/** Ancre couchée */
function anchor(f: Fr, x: number, z: number, ry: number, c = IRON) {
  const g = f.sub(x, z, ry);
  g.box(0.02, 0.012, 0.26, 0, 0, 0, c); g.box(0.12, 0.012, 0.016, 0, 0, -0.12, c);
  for (const s of [-1, 1]) g.box(0.016, 0.012, 0.05, s * 0.06, 0, -0.1, c, false, 0, s * 0.6);
  g.add(new THREE.TorusGeometry(0.02, 0.005, 3, 8).rotateX(PI / 2), 0, 0.006, 0.14, c);
}
/** Mât et pavillon à nos couleurs (immobile) */
function flagMast(f: Fr, x: number, z: number, y: number, h: number, pole: number) {
  f.cyl(0.008, 0.012, h, 5, x, y, z, pole); f.box(0.004, 0.1, 0.18, x, y + h - 0.12, z + 0.09, TEAM_FLAG);
}
/** Mât de projecteurs */
function floodMast(f: Fr, x: number, z: number, h: number, ry: number, pole: number, lamp = 0xf2f6fa) {
  f.cyl(0.012, 0.018, h, 6, x, 0, z, pole);
  for (const s of [-1, 1]) f.box(0.06, 0.04, 0.026, x + s * 0.034, h - 0.02, z, lamp, true, 0, ry);
  f.box(0.12, 0.008, 0.012, x, h + 0.02, z, pole, false, 0, ry);
}
/** Touffes d'herbe au bord de la parcelle, côté terre */
function edge(f: Fr, seed: number) {
  for (let i = 0; i < 16; i++) {
    const t = H(i, seed), x = -1.42 + t * 2.84, z = -1.42 + H(i, seed + 1) * 0.08;
    f.cone(0.024, 0.05, 4, i % 2 ? x : -1.43, 0, i % 2 ? z : -1.2 + t * 1.8, i % 3 ? GRASS : GRASSD);
  }
}

/** Moyen Âge : la caraque sur sa cale de bois */
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[2], wear = (i: number) => crew.body[(i + v) % crew.body.length], hat = crew.hat, hc = crew.hatColor;
  // le sol : terre battue, copeaux ; au bord de l'eau, le quai de planches et ses bittes
  for (let i = 0; i < 9; i++) f.cyl(0.18 + H(i, 3) * 0.12, 0.2 + H(i, 3) * 0.12, 0.004, 8, -1.2 + H(i, 4) * 2.4, -0.006, -1.1 + H(i, 5) * 2.0, dk(C.dirt, 0.9 + H(i, 6) * 0.1));
  for (let i = 0; i < 40; i++) f.box(0.02, 0.004, 0.01, -1.3 + H(i, 7) * 2.6, 0, -1.2 + H(i, 8) * 2.3, dk(0xd8b88a, 0.9 + H(i, 9) * 0.15), false, 0, H(i, 10) * 3);
  for (let i = 0; i < 12; i++) f.box(0.25, 0.02, 0.28, -1.38 + i * 0.252, -0.008, 1.36, dk(0x8a6a48, 0.9 + H(i, 11) * 0.12));
  for (const x of [-1.2, 0.2, 1.2]) f.cyl(0.03, 0.035, 0.08, 7, x, 0.012, 1.44, C.darkwood);
  // la cale : traverses graissées, glissières ; la caraque à demi bordée, sa dunette, le mât qu'on dresse
  const S = slipway(p, false);
  for (let i = 0; i < 13; i++) S.pb(0.8, 0.016, 0.07, X, Z0 + 0.08 + i * 0.185, -0.012, C.darkwood);
  for (const s of [-1, 1]) S.pb(0.06, 0.028, 2.4, X, (Z0 + Z1) / 2, 0, 0x6a4a30, 0), S.pb(0.06, 0.028, 2.4, X + s * 0.32, (Z0 + Z1) / 2, 0, 0x6a4a30);
  for (let i = 0; i < 7; i++) S.pb(0.13, 0.045, 0.09, X, -0.8 + i * 0.27, 0, C.darkwood);
  const hu = hull(p, S, { L: 1.75, B: 0.22, Hh: 0.33, ribs: C.darkwood, m: 12, rows: 5, port: 3, plate: false, deck: WOOD, plank: (r) => (r % 2 ? HULLW : dk(HULLW, 0.9)) });
  S.pb(0.34, 0.012, 0.3, X, hu.zs + 0.2, hu.top + 0.08, WOOD);
  for (const s of [-1, 1]) for (const dz of [0.06, 0.18, 0.32]) S.pb(0.012, 0.08, 0.012, X + s * 0.16, hu.zs + dz, hu.top, C.darkwood);
  p.cyl(0.012, 0.016, 0.66, 6, X, S.slip(ZC + 0.15) + hu.top, ZC + 0.15, 0x6a4a30);
  p.box(0.36, 0.012, 0.012, X, S.slip(ZC + 0.15) + hu.top + 0.52, ZC + 0.15, 0x6a4a30);
  for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.002, 0.002, 0.7, 3).rotateX(s * 0.65), X, S.slip(ZC + 0.15) + hu.top + 0.33, ZC + 0.15 + s * 0.22, ROPE);
  // les échafaudages, les échelles, les charpentiers et le calfat au maillet
  scaffold(p, S, 0.4, C.darkwood, WOOD, [-0.7, -0.15, 0.4, 0.92], [-1]);
  for (const z of [-0.3, 0.5]) for (const d of [0, 0.06]) p.cyl(0.01, 0.012, 0.24, 5, X + 0.38 + d, S.slip(z) - 0.02, z, C.darkwood);
  for (const z of [-0.3, 0.5]) p.add(new THREE.BoxGeometry(0.1, 0.012, 0.5), X + 0.41, S.slip(z + 0.25) + 0.18, z + 0.25, WOOD, 0, false, 0, S.ang);
  ladderAt(p, X - 0.5, 0.012, 0.2, 0.42, -0.25, C.darkwood); ladderAt(p, X + 0.5, 0.012, -0.5, 0.42, -0.25, C.darkwood);
  person(f, X + 0.4, -0.1, -PI / 2, wear(0), { y: S.slip(-0.1) + 0.19 - 0.012, arms: 'front', hat, hatColor: hc });
  mason(K, f, X + 0.4, 0.6, -PI / 2, wear(1), 0.2, S.slip(0.6) + 0.19 - 0.012, hat, hc);
  person(f, X - 0.36, -0.4, PI / 2, wear(2), { y: S.slip(-0.4) + 0.18 - 0.012, arms: 'up', hat, hatColor: hc });
  person(f, X - 0.58, 0.7, PI / 2, wear(3), { arms: 'front', hat, hatColor: hc }); f.box(0.3, 0.016, 0.03, X - 0.5, 0.11, 0.7, dk(HULLW, 1.1), false, 0.2);
  // la grue à roue : bâti en A, flèche, la grande roue où marche un homme (elle tourne), le bordage suspendu qui balance
  const gx = 0.32, gz = 0.62;
  for (const s of [-1, 1]) { f.add(new THREE.BoxGeometry(0.035, 0.86, 0.035).translate(0, 0.43, 0), gx + s * 0.12, 0, gz, C.darkwood, false, s * 0.12); f.box(0.03, 0.03, 0.36, gx + s * 0.1, 0.03, gz, C.darkwood); }
  f.box(0.3, 0.03, 0.04, gx, 0.76, gz, C.darkwood);
  f.add(new THREE.BoxGeometry(0.03, 0.03, 0.9), gx, 0.85, gz - 0.28, WOOD, false, 0, 0.3);
  f.tube([gx, 0.78, gz], [gx, 0.98, gz - 0.68], 0.004, ROPE);
  const wh = K.turn(f.w(gx + 0.26, 0.3, gz + 0.2), [1, 0, 0], -0.25);
  for (const dx of [-0.05, 0.05]) wh.add(new THREE.TorusGeometry(0.26, 0.018, 4, 18).rotateY(PI / 2), dx, 0, 0, WOOD);
  for (let i = 0; i < 4; i++) wh.add(new THREE.BoxGeometry(0.11, 0.012, 0.012).rotateX((i * PI) / 4), 0, 0.24, 0, C.darkwood);
  for (let i = 0; i < 4; i++) wh.add(new THREE.BoxGeometry(0.012, 0.5, 0.012).rotateX((i * PI) / 4), 0, 0, 0, C.darkwood);
  person(f, gx + 0.26, gz + 0.2, PI / 2, wear(1), { y: 0.06, arms: 'front', hat: 'none' });
  for (const s of [-1, 1]) f.box(0.03, 0.32, 0.03, gx + 0.26 + s * 0.08, 0, gz + 0.2, C.darkwood);
  const lp = f.w(gx, 0.98, gz - 0.68), ld = (K.swing ?? K.sway)(lp, [1, 0, 0], 0.06, 0.3), L = f.on(ld, lp);
  L.box(0.003, 0.3, 0.003, gx, 0.68, gz - 0.68, ROPE); L.box(0.04, 0.04, 0.04, gx, 0.64, gz - 0.68, C.darkwood);
  L.box(0.28, 0.024, 0.05, gx, 0.6, gz - 0.68, dk(HULLW, 1.05));
  // la voilerie au fond à droite : murs de planches, toit de chaume, grande porte, la voile sur son séchoir, le voilier qui coud
  const vx = 0.8, vz = -0.95;
  f.box(0.84, 0.36, 0.56, vx, 0, vz, 0x8a6a48);
  for (let i = 0; i < 14; i++) f.box(0.004, 0.36, 0.006, vx - 0.41 + i * 0.062, 0, vz + 0.282, dk(0x8a6a48, 0.85));
  tiledRoof(p, f.X(vx, vz), 0.012 + 0.36, f.Z(vx, vz), 0.9, 0.62, 0.28, C.thatch, 0x8a6a48, 0, 4, 0.04);
  f.box(0.26, 0.26, 0.01, vx - 0.1, 0, vz + 0.285, 0x3a3028); f.box(0.07, 0.06, 0.01, vx + 0.26, 0.18, vz + 0.285, LIT, true);
  for (const s of [-1, 1]) f.box(0.012, 0.36, 0.012, vx + 0.08 + s * 0.24, 0, vz + 0.5, C.darkwood);
  f.box(0.5, 0.012, 0.012, vx + 0.08, 0.36, vz + 0.5, C.darkwood);
  f.box(0.42, 0.26, 0.006, vx + 0.08, 0.09, vz + 0.5, 0xf4ecdc); f.box(0.42, 0.03, 0.007, vx + 0.08, 0.2, vz + 0.5, 0xc8443a);
  person(f, vx + 0.2, vz + 0.62, PI, wear(2), { y: -0.03, arms: 'front', hat: 'none' });
  for (let i = 0; i < 3; i++) f.box(0.12, 0.012, 0.1, vx + 0.0 + i * 0.03, 0.012 * i, vz + 0.66, 0xf4ecdc, false, 0, i * 0.4);
  flagMast(f, vx - 0.3, vz, 0.66, 0.4, C.darkwood);
  // l'étuve où l'on cintre les bordages : caisson de planches sur son foyer, la vapeur ; la chaudière à brai et ses tonneaux
  f.box(0.5, 0.1, 0.1, -1.0, 0.08, -0.32, dk(C.wood, 0.9)); for (const s of [-1, 1]) f.box(0.04, 0.08, 0.1, -1.0 + s * 0.2, 0, -0.32, C.darkstone);
  f.cone(0.05, 0.06, 5, -1.0, 0, -0.32, 0xff8a3a, true); K.smoke(...f.w(-1.22, 0.2, -0.32), 1);
  f.cyl(0.08, 0.06, 0.08, 8, 0.2, 0, 1.05, 0x2a2a2e); f.cone(0.05, 0.08, 6, 0.2, 0.0, 1.05, 0xff8a3a, true); f.cyl(0.07, 0.07, 0.004, 8, 0.2, 0.08, 1.05, PITCH);
  K.smoke(...f.w(0.2, 0.14, 1.05), 1);
  for (const [x, z] of [[0.38, 1.08], [0.46, 1.0], [0.4, 0.94]]) barrel(f, x, z, PITCH);
  // les bois : la pile de grumes, les planches qui sèchent, la scie de long
  logs(f, -1.06, -1.0, 4, 0.5, 0.035, 1);
  stack(f, -0.95, -0.62, 0.56, 0.16, 6, 0xc9a46c);
  // le maître charpentier à sa table de plans, la maquette du navire ; le sculpteur et sa figure de proue
  f.box(0.26, 0.012, 0.16, 0.38, 0.1, -0.2, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.1, 0.14, 0.38 + s * 0.11, 0, -0.2, C.darkwood);
  f.box(0.2, 0.003, 0.12, 0.38, 0.112, -0.2, 0xf4ecd8); f.box(0.1, 0.03, 0.03, 0.44, 0.115, -0.22, HULLW); f.box(0.004, 0.06, 0.004, 0.44, 0.14, -0.22, C.darkwood);
  person(f, 0.38, -0.32, 0, 0x6a3a5a, { arms: 'front', hat: 'brim', hatColor: 0x3a2a3a });
  { const g = f.sub(0.84, 0.2, -0.4); g.box(0.2, 0.06, 0.06, 0, 0.06, 0, C.darkwood); for (const s of [-1, 1]) g.box(0.012, 0.06, 0.05, s * 0.08, 0, 0, C.darkwood);
    g.ball(0.035, 0.04, 0.14, 0, 0xd8a868, false, 1, 1.4, 1); g.ball(0.024, 0.04, 0.2, 0, 0xd8a868); g.box(0.12, 0.03, 0.04, -0.04, 0.12, 0, 0xd8a868); }
  mason(K, f, 0.84, 0.36, PI, wear(3), 0.6, 0, hat, hc);
  // la barque retournée qu'on calfate sur ses chevalets, le calfat et son pot de brai
  { const g = f.sub(0.9, 0.72, 0.2); for (const u of [-0.12, 0.12]) g.box(0.03, 0.06, 0.14, u, 0, 0, C.darkwood);
    g.add(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 8, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.75, 1.3), 0, 0.06, 0, dk(HULLW, 0.95));
    g.box(0.44, 0.016, 0.02, 0, 0.14, 0, C.darkwood); g.cyl(0.02, 0.016, 0.03, 6, 0.06, 0, 0.12, PITCH);
    person(g, -0.02, 0.15, PI, wear(0), { arms: 'front', hat: 'none' }); }
  // la corderie, le long du quai : les poteaux, les torons tendus, la roue du cordier
  for (let i = 0; i < 5; i++) f.box(0.014, 0.1, 0.014, -1.2 + i * 0.36, 0, 1.08, C.darkwood);
  for (const d of [-0.012, 0, 0.012]) f.box(1.46, 0.004, 0.004, -0.48, 0.09 + d, 1.08, ROPE);
  f.add(new THREE.TorusGeometry(0.06, 0.008, 4, 12), -1.3, 0.1, 1.08, C.wood, false, 0, 0, PI / 2); f.box(0.03, 0.08, 0.03, -1.3, 0, 1.08, C.darkwood);
  person(f, -1.24, 1.16, PI / 2, wear(2), { arms: 'front', hat: 'none' });
  // seconde passe : l'ancre, les cordages, le chien, les lanternes et le brasero, la cloche du chantier, les mouettes
  anchor(f, 1.15, 0.3, 0.4); coil(f, 0.62, 0.95, ROPE); coil(f, -1.15, 0.86, ROPE, 0.06); coil(f, -0.98, 0.9, ROPE, 0.04);
  f.box(0.05, 0.026, 0.018, 0.62, 0.02, 0.2, 0x8a6a4a); f.box(0.02, 0.022, 0.018, 0.65, 0.04, 0.2, 0x8a6a4a);
  for (const [x, z] of [[-1.3, 1.1], [1.3, 0.4], [0.0, -1.25]]) { f.cyl(0.01, 0.012, 0.34, 5, x, 0, z, C.darkwood); lantern(p, ...f.w(x + 0.03, 0.33, z)); f.box(0.05, 0.008, 0.008, x + 0.02, 0.33, z, C.darkwood); }
  brazier(p, ...([f.X(-0.1, 1.0), f.Z(-0.1, 1.0)] as [number, number]));
  f.box(0.014, 0.3, 0.014, -1.3, 0, 0.3, C.darkwood); f.box(0.1, 0.014, 0.014, -1.27, 0.3, 0.3, C.darkwood); f.cone(0.03, 0.04, 7, -1.24, 0.24, 0.3, 0xb08a4a);
  for (const [x, y, z] of [[X, S.slip(hu.zb) + 0.55, hu.zb + 0.1], [1.0, 0.012, 1.3]]) { f.ball(0.02, x, y, z, 0xf4f4f0, false, 1.5, 0.8, 0.9); f.box(0.06, 0.006, 0.04, x, y + 0.016, z, 0x9aa3ad); }
  edge(f, 7 + v);
}

/** Âge industriel : le vapeur de tôle */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length], hat = crew.hat, hc = crew.hatColor;
  const BRICK = [0xa85e50, 0xb4685c, 0x9a5a48][v], BAND = 0xe2d8c4, STEEL = 0x3a3f48, RED = 0x9a3a2e;
  // le sol : mâchefer et pavés, quai de pierre au bord de l'eau, bittes de fonte
  f.box(2.9, 0.006, 2.9, 0, -0.008, 0, 0xa8a49c);
  for (let i = 0; i < 12; i++) f.box(0.25, 0.03, 0.26, -1.38 + i * 0.252, -0.012, 1.36, dk(0x8a8478, 0.9 + H(i, 3) * 0.12));
  f.box(2.9, 0.012, 0.03, 0, 0.012, 1.22, 0x6a6458);
  for (const x of [-1.2, 0.2, 1.2]) { f.cyl(0.03, 0.035, 0.06, 7, x, 0.012, 1.42, 0x2a2a2e); f.cyl(0.04, 0.04, 0.012, 7, x, 0.07, 1.42, 0x2a2a2e); }
  // la cale : traverses, glissières de fer ; le vapeur de tôle rivetée : carène rouge, œuvres mortes noires, rivets
  const S = slipway(p, false);
  for (let i = 0; i < 13; i++) S.pb(0.82, 0.016, 0.07, X, Z0 + 0.08 + i * 0.185, -0.012, 0x5a4a3c);
  for (const s of [-1, 1]) S.pb(0.06, 0.03, 2.4, X + s * 0.32, (Z0 + Z1) / 2, 0, 0x5d6168);
  for (let i = 0; i < 7; i++) S.pb(0.13, 0.045, 0.09, X, -0.8 + i * 0.27, 0, 0x4a4f58);
  const hu = hull(p, S, { L: 2.0, B: 0.24, Hh: 0.36, ribs: 0x4a4f58, m: 13, rows: 5, port: 4, plate: true, deck: 0x8a6a4a, plank: (r) => (r < 2 ? (r % 2 ? RED : dk(RED, 1.1)) : r % 2 ? STEEL : dk(STEEL, 1.15)) });
  S.pb(0.24, 0.1, 0.22, X, hu.zs + 0.45, hu.top, 0xe8e0d0); S.pb(0.25, 0.012, 0.23, X, hu.zs + 0.45, hu.top + 0.1, STEEL);
  for (let i = 0; i < 4; i++) S.pb(0.004, 0.03, 0.03, X + 0.122, hu.zs + 0.36 + i * 0.06, hu.top + 0.04, LIT, 0, true);
  const fy = S.slip(ZC + 0.1) + hu.top;
  p.cyl(0.05, 0.055, 0.34, 10, X, fy, ZC + 0.1, 0x1e1e22); p.cyl(0.056, 0.056, 0.05, 10, X, fy + 0.24, ZC + 0.1, 0xc8443a);
  p.cyl(0.01, 0.012, 0.6, 5, X, fy, ZC + 0.6, 0x4a4f58);
  // les échafaudages de fer et de planches, les riveteurs (l'un frappe), le mousse qui lance les rivets chauffés au rouge
  scaffold(p, S, 0.42, 0x4a4f58, WOOD, [-0.8, -0.2, 0.4, 1.0], [-1]);
  for (const z of [-0.6, 0.2]) { for (const d of [0, 0.06]) p.cyl(0.01, 0.012, 0.24, 5, X + 0.4 + d, S.slip(z) - 0.02, z, 0x4a4f58); p.add(new THREE.BoxGeometry(0.1, 0.012, 0.6), X + 0.43, S.slip(z + 0.3) + 0.18, z + 0.3, WOOD, 0, false, 0, S.ang); }
  ladderAt(p, X - 0.52, 0.012, 0.1, 0.42, -0.25, 0x4a4f58);
  mason(K, f, X + 0.43, 0.1, -PI / 2, wear(0), 0.3, S.slip(0.1) + 0.19 - 0.012, hat, hc);
  person(f, X + 0.43, -0.4, -PI / 2, wear(1), { y: S.slip(-0.4) + 0.19 - 0.012, arms: 'front', hat, hatColor: hc });
  person(f, X - 0.38, 0.5, PI / 2, wear(2), { y: S.slip(0.5) + 0.18 - 0.012, arms: 'front', hat, hatColor: hc });
  f.cyl(0.04, 0.03, 0.06, 7, X + 0.62, 0, 0.1, 0x2a2a2e); f.cyl(0.034, 0.034, 0.004, 7, X + 0.62, 0.06, 0.1, 0xff6a2a, true);
  for (let i = 0; i < 4; i++) f.box(0.01, 0.01, 0.01, X + 0.6 + (i % 2) * 0.03, 0.065, 0.08 + i * 0.012, 0xffa040, true);
  person(f, X + 0.7, 0.18, -PI * 0.75, 0x6a5a48, { arms: 'one', hat: 'cap', hatColor: 0x3a3a40 });
  // la grue à vapeur sur ses rails : châssis rouge, chaudière noire, cheminée qui fume, flèche en treillis, la tôle qui balance
  const cx = 0.36, cz = 0.5;
  for (const s of [-1, 1]) f.box(0.012, 0.01, 1.4, cx + s * 0.1, 0.0, 0.3, 0x4a4f58);
  for (let i = 0; i < 9; i++) f.box(0.26, 0.008, 0.024, cx, -0.004, -0.36 + i * 0.165, 0x5a4a3c);
  f.box(0.28, 0.08, 0.32, cx, 0.02, cz, 0xb8322c);
  for (const [dx, dz] of [[-0.1, -0.12], [0.1, -0.12], [-0.1, 0.12], [0.1, 0.12]]) f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateZ(PI / 2), cx + dx, 0.03, cz + dz, 0x2a2a2e);
  f.box(0.2, 0.18, 0.18, cx, 0.1, cz + 0.06, 0xb8322c); f.box(0.06, 0.06, 0.006, cx + 0.05, 0.18, cz + 0.152, LIT, true);
  f.cyl(0.06, 0.06, 0.16, 10, cx - 0.04, 0.1, cz + 0.08, 0x2a2a2e);
  f.cyl(0.022, 0.026, 0.3, 8, cx - 0.04, 0.28, cz + 0.12, 0x2a2a2e); f.cyl(0.03, 0.024, 0.02, 8, cx - 0.04, 0.58, cz + 0.12, 0x8a2a24);
  K.smoke(...f.w(cx - 0.04, 0.62, cz + 0.12), 2);
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.018, 0.018, 0.96), cx + s * 0.05, 0.56, cz - 0.3, 0xb8322c, false, 0, 0.5);
  for (let i = 0; i < 6; i++) f.add(new THREE.BoxGeometry(0.1, 0.008, 0.008), cx, 0.3 + i * 0.09, cz - 0.04 - i * 0.075, 0x8a2a24);
  f.tube([cx, 0.28, cz + 0.04], [cx, 0.78, cz - 0.7], 0.003, 0x2a2a2e);
  const hp = f.w(cx, 0.78, cz - 0.72), hk = (K.swing ?? K.sway)(hp, [1, 0, 0], 0.05, 0.3), K2 = f.on(hk, hp);
  K2.box(0.003, 0.28, 0.003, cx, 0.5, cz - 0.72, 0x2a2a2e); K2.box(0.03, 0.04, 0.03, cx, 0.46, cz - 0.72, 0x2a2a2e);
  K2.box(0.24, 0.012, 0.12, cx, 0.43, cz - 0.72, 0x6a707a, false, 0.15);
  person(f, cx + 0.1, cz + 0.22, PI, wear(3), { y: 0.1, arms: 'front', hat, hatColor: hc });
  // l'atelier des tôles au fond à droite : brique, toit en dents de scie vitrées, haute cheminée qui fume, grande porte
  const ax = 0.82, az = -0.92, AW = 0.9, AD = 0.6, AH = 0.42;
  f.box(AW, AH, AD, ax, 0, az, BRICK);
  for (let i = 0; i <= 6; i++) f.box(0.026, AH, 0.012, ax - AW / 2 + 0.013 + i * (AW - 0.026) / 6, 0, az + AD / 2, dk(BRICK, 0.86));
  f.box(AW + 0.01, 0.02, 0.016, ax, AH - 0.03, az + AD / 2 + 0.002, BAND);
  for (const i of [0, 1, 4, 5]) { const x = ax - AW / 2 + 0.013 + (i + 0.5) * (AW - 0.026) / 6; f.box(0.07, 0.14, 0.006, x, 0.12, az + AD / 2 + 0.004, LIT, true); f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 8, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), x, 0.26, az + AD / 2 + 0.005, BAND, false, PI / 2); }
  f.box(0.26, 0.28, 0.008, ax, 0, az + AD / 2 + 0.004, 0x2a2420); f.box(0.22, 0.22, 0.004, ax, 0.02, az + AD / 2 - 0.04, 0xff9a4a, true);
  for (let i = 0; i < 4; i++) { const z = az - AD / 2 + (i + 0.5) * AD / 4; f.add(new THREE.BoxGeometry(AW + 0.02, 0.012, AD / 4 + 0.01).translate(0, 0.05, 0), ax, AH, z, C.slate, false, 0, -0.5); f.box(AW, 0.08, 0.008, ax, AH, z + AD / 8 - 0.004, 0xc8e0ee, true); }
  f.box(0.4, 0.05, 0.012, ax, AH - 0.1, az + AD / 2 + 0.012, TEAM_A); for (let k = 0; k < 8; k++) f.box(0.026, 0.022, 0.004, ax - 0.15 + k * 0.043, AH - 0.086, az + AD / 2 + 0.02, C.gold);
  const kx = 1.32, kz = -1.3;
  f.box(0.14, 0.12, 0.14, kx, 0, kz, dk(BRICK, 0.9)); f.cyl(0.04, 0.06, 1.0, 10, kx, 0.12, kz, BRICK);
  for (const y of [0.45, 0.75, 1.0]) f.cyl(0.056 - y * 0.014, 0.056 - y * 0.014, 0.014, 10, kx, y, kz, IRON);
  f.cyl(0.05, 0.044, 0.04, 10, kx, 1.12, kz, dk(BRICK, 0.8)); K.smoke(...f.w(kx, 1.18, kz), 2);
  // devant l'atelier : la rouleuse qui cintre une tôle, la pile de tôles, le wagon de tôles sur sa voie
  const rx = 0.9, rz = -0.36;
  f.box(0.06, 0.12, 0.2, rx - 0.14, 0, rz, STEEL); f.box(0.06, 0.12, 0.2, rx + 0.14, 0, rz, STEEL);
  for (const [dy, dz] of [[0.08, -0.04], [0.08, 0.04], [0.13, 0]]) f.add(new THREE.CylinderGeometry(0.024, 0.024, 0.26, 8).rotateZ(PI / 2), rx, dy, rz + dz, 0x6a707a);
  f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 10, 1, true, PI * 0.6, PI * 0.8).rotateZ(PI / 2), rx, 0.15, rz + 0.06, 0x7a8088);
  person(f, rx, rz + 0.18, PI, wear(1), { arms: 'front', hat, hatColor: hc });
  stack(f, 0.42, -0.5, 0.36, 0.2, 6, 0x8a9096);
  for (const s of [-1, 1]) f.box(0.012, 0.01, 1.3, -1.0 + s * 0.06, 0, 0.0, 0x4a4f58);
  for (let i = 0; i < 9; i++) f.box(0.2, 0.008, 0.02, -1.0, -0.004, -0.6 + i * 0.15, 0x5a4a3c);
  f.box(0.18, 0.05, 0.3, -1.0, 0.03, 0.3, 0x4a3426); for (let i = 0; i < 4; i++) f.box(0.16, 0.012, 0.28, -1.0, 0.08 + i * 0.013, 0.3, 0x8a9096);
  for (const dz of [-0.1, 0.1]) for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 8).rotateZ(PI / 2), -1.0 + s * 0.06, 0.026, 0.3 + dz, 0x2a2a2e);
  // la pile de bois (pont, mâts), le tas de charbon, la forge
  logs(f, -1.05, -1.05, 3, 0.5, 0.035, 2); f.cone(0.18, 0.14, 8, -0.6, 0, -1.2, 0x2e2a28);
  f.box(0.3, 0.14, 0.2, -1.1, 0, -0.5, C.darkstone); f.box(0.16, 0.04, 0.12, -1.1, 0.14, -0.5, 0xff8a3a, true);
  f.cyl(0.04, 0.05, 0.4, 7, -1.14, 0.14, -0.58, BRICK); K.smoke(...f.w(-1.14, 0.56, -0.58), 1);
  person(f, -1.1, -0.36, PI, wear(2), { arms: 'front', hat: 'none' });
  // seconde passe : l'hélice de bronze qui attend, l'ancre et sa chaîne, les becs de gaz, le contremaître, le chat, la mouette
  { const g = f.sub(0.2, 0.95, 0.3); g.cyl(0.03, 0.03, 0.06, 8, 0, 0.0, 0, 0xc89a4a); for (let k = 0; k < 3; k++) g.add(new THREE.BoxGeometry(0.16, 0.012, 0.06).translate(0.08, 0, 0).rotateY((k * 2 * PI) / 3), 0, 0.03, 0, 0xc89a4a, false, 0.3); }
  anchor(f, -0.3, 1.0, -0.5, 0x2a2a2e); for (let i = 0; i < 8; i++) f.add(new THREE.TorusGeometry(0.014, 0.004, 3, 6), -0.4 + i * 0.022, 0.012, 1.12 + Math.sin(i) * 0.02, 0x2a2a2e, false, 0, i % 2 ? PI / 2 : 0);
  for (const [x, z] of [[-1.3, 1.0], [1.3, 0.6], [0.0, -1.2], [-0.2, 0.8]]) { f.cyl(0.006, 0.01, 0.3, 6, x, 0, z, 0x2e3a3a); f.box(0.03, 0.035, 0.03, x, 0.3, z, 0xffe0a0, true); f.cone(0.024, 0.02, 4, x, 0.335, z, 0x2e3a3a); }
  person(f, 0.7, 0.18, -PI / 2, 0x2a2a30, { arms: 'out', hat: 'top', hatColor: 0x1e1e22 });
  f.box(0.04, 0.024, 0.016, 1.1, 0.0, 1.05, 0x3a3030);
  f.ball(0.02, 1.0, 0.012, 1.3, 0xf4f4f0, false, 1.5, 0.8, 0.9);
  flagMast(f, ax - 0.4, az - 0.1, AH, 0.36, 0x2a2a2e);
  // la chaudière neuve qui attend sur son fardier, les chauffeurs ; le tas de charbon et sa brouette
  { const g = f.sub(0.95, 0.55, 0); g.box(0.36, 0.04, 0.2, 0, 0.03, 0, 0x4a3426); for (const u of [-0.12, 0.12]) for (const s2 of [-1, 1]) g.add(new THREE.TorusGeometry(0.04, 0.008, 4, 10), u, 0.04, s2 * 0.105, 0x2a2a2e);
    g.add(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 12).rotateZ(PI / 2), 0, 0.16, 0, 0x2a2a2e); for (const u of [-0.1, 0, 0.1]) g.add(new THREE.CylinderGeometry(0.093, 0.093, 0.01, 12).rotateZ(PI / 2), u, 0.16, 0, 0xb08a4a);
    g.add(new THREE.CircleGeometry(0.07, 10).rotateY(PI / 2), 0.152, 0.16, 0, 0x3a3a40); }
  person(f, 0.72, 0.62, PI / 2, wear(3), { arms: 'front', hat, hatColor: hc }); person(f, 1.18, 0.6, -PI / 2, wear(0), { arms: 'up', hat, hatColor: hc });
  f.cone(0.16, 0.12, 8, 1.15, 0, 0.98, 0x2e2a28); { const g = f.sub(0.92, 1.0, 0.4); g.box(0.07, 0.03, 0.05, 0, 0.03, 0, 0x6a6a70); g.cone(0.03, 0.02, 6, 0, 0.06, 0, 0x2e2a28); g.add(new THREE.TorusGeometry(0.016, 0.004, 4, 8), 0.04, 0.018, 0, 0x2a2a2e); }
  edge(f, 17 + v);
}

/** Âge moderne : la cale sèche et le cargo */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[4], wear = (i: number) => crew.body[(i + v) % crew.body.length], hc = crew.hatColor;
  const TOP = [0x23305a, 0x2a5a3a, 0x3a3a48][v], RED = 0xb0392e, CONC = 0xb8b4ac, GOLD = [0xf2c23a, 0xd84a3e, 0xf2c23a][v];
  f.box(2.9, 0.006, 2.9, 0, -0.008, 0, CONC);
  for (let i = 0; i < 6; i++) f.box(0.006, 0.002, 2.9, -1.4 + i * 0.56, -0.002, 0, dk(CONC, 0.9));
  // la cale sèche : fond, bajoyers, liserés jaunes, marches, le bateau-porte fermé côté eau, les tins sous la coque
  const S = slipway(p, true);
  f.box(1.1, 0.03, 2.5, X, 0, 0, 0x8a8f96);
  for (const s of [-1, 1]) { f.box(0.1, 0.1, 2.5, X + s * 0.6, 0, 0, 0xa8aeb6); f.box(0.1, 0.01, 2.5, X + s * 0.6, 0.1, 0, 0xf2c23a); }
  for (let i = 0; i < 6; i++) f.box(0.06, 0.012, 0.02, X - 0.62, 0.1, -1.0 + i * 0.4, 0x2a2a2e);
  f.box(1.1, 0.12, 0.08, X, 0, 1.2, 0x6a707a); f.box(1.1, 0.012, 0.09, X, 0.12, 1.2, 0xf2c23a);
  for (let i = 0; i < 7; i++) f.box(0.14, 0.04, 0.1, X, 0.03, -0.85 + i * 0.28, 0x6a4a34);
  // le cargo : carène rouge, coque à la couleur de la variante, bulbe d'étrave, le bloc arrière et sa passerelle déjà posés
  const hu = hull(p, S, { L: 2.1, B: 0.26, Hh: 0.38, ribs: 0x6a707a, m: 12, rows: 6, port: 5, plate: false, deck: 0x8a3a34, plank: (r) => (r < 2 ? (r % 2 ? RED : dk(RED, 1.1)) : r === 2 ? 0xf2f2ee : r % 2 ? TOP : dk(TOP, 1.15)) });
  f.ball(0.05, X, 0.09, hu.zb - 0.02, RED, false, 0.8, 0.8, 1.6);
  for (let i = 0; i < 3; i++) { S.pb(0.34, 0.03, 0.22, X, ZC - 0.25 + i * 0.27, hu.top + 0.02, 0x5a6a5a); S.pb(0.34, 0.004, 0.006, X, ZC - 0.25 + i * 0.27, hu.top + 0.05, 0x3a4a3a); }
  S.pb(0.38, 0.16, 0.22, X, hu.zs + 0.22, hu.top, 0xf2f2ee); S.pb(0.32, 0.1, 0.18, X, hu.zs + 0.2, hu.top + 0.16, 0xf2f2ee);
  for (const y of [0.05, 0.1, 0.2]) S.pb(0.386, 0.02, 0.006, X, hu.zs + 0.335, hu.top + y, 0x2a3a4a);
  for (let i = 0; i < 5; i++) S.pb(0.04, 0.02, 0.004, X - 0.12 + i * 0.06, hu.zs + 0.338, hu.top + 0.21, 0xfff1c9, 0, true);
  p.cyl(0.04, 0.045, 0.14, 8, X, 0.05 + hu.top + 0.16, hu.zs + 0.08, TOP); p.cyl(0.046, 0.046, 0.03, 8, X, 0.05 + hu.top + 0.27, hu.zs + 0.08, GOLD);
  // le grand portique à cheval sur la cale : jambes, poutre, chariot, le bloc de pont qui balance au bout des câbles
  const gz = 0.4;
  for (const s of [-1, 1]) { f.box(0.08, 1.2, 0.08, X + s * 0.82, 0, gz - 0.22, GOLD); f.box(0.08, 1.2, 0.08, X + s * 0.82, 0, gz + 0.22, GOLD); f.box(0.12, 0.04, 0.6, X + s * 0.82, 0, gz, 0x4a4f58);
    for (let i = 0; i < 4; i++) f.add(new THREE.BoxGeometry(0.014, 0.014, 0.5), X + s * 0.82, 0.18 + i * 0.26, gz, dk(GOLD, 0.85), false, 0, i % 2 ? 0.9 : -0.9); }
  f.box(1.76, 0.12, 0.14, X, 1.2, gz, GOLD); f.box(1.76, 0.03, 0.02, X, 1.24, gz + 0.075, 0xf2f2ee);
  f.box(0.4, 0.07, 0.004, X - 0.3, 1.22, gz + 0.072, TEAM_A);
  f.box(0.2, 0.1, 0.2, X + 0.2, 1.1, gz, 0xd84a3e); f.box(0.1, 0.08, 0.1, X + 0.2, 1.32, gz, 0x2a2a2e); f.box(0.08, 0.05, 0.004, X + 0.2, 1.15, gz + 0.102, 0x9fc4dc, true);
  const bp = f.w(X + 0.2, 1.1, gz), bg = (K.swing ?? K.sway)(bp, [1, 0, 0], 0.03, 0.25), B = f.on(bg, bp);
  for (const d of [-0.07, 0.07]) B.box(0.003, 0.36, 0.003, X + 0.2 + d, 0.74, gz, 0x2a2a2e);
  B.box(0.3, 0.1, 0.24, X + 0.2, 0.64, gz, TOP); B.box(0.3, 0.012, 0.24, X + 0.2, 0.74, gz, 0x8a3a34);
  // la nacelle du soudeur le long de la coque, les étincelles ; les ouvriers sur la coque et au fond du bassin
  { const g = f.sub(X + 0.42, -0.4, 0); g.box(0.12, 0.05, 0.1, 0, 0, 0, 0xf2b21a); g.tube([0, 0.05, 0], [-0.02, 0.3, 0], 0.012, 0x3a3a3e); g.box(0.1, 0.04, 0.08, -0.02, 0.3, 0, 0xf2b21a);
    for (const s of [-1, 1]) g.box(0.1, 0.03, 0.004, -0.02, 0.34, s * 0.04, 0xf2b21a);
    person(g, -0.02, 0, -PI / 2, wear(0), { y: 0.32, arms: 'front', hat: 'helmet', hatColor: hc }); }
  for (const [dz, y] of [[0.0, 0.0], [0.03, 0.03], [-0.03, -0.02], [0.02, -0.04]]) f.box(0.012, 0.012, 0.012, X + 0.3, 0.42 + y, -0.4 + dz, 0xfff0a0, true);
  person(f, X + 0.1, -0.7, PI, wear(1), { y: hu.top + 0.04, arms: 'front', hat: 'helmet', hatColor: hc });
  mason(K, f, X - 0.1, 0.94, PI, wear(2), 0.5, 0.03, 'helmet', hc);
  person(f, X - 0.68, 0.0, PI / 2, wear(3), { y: 0.11, arms: 'out', hat: 'helmet', hatColor: 0xf2f2ee });
  // la halle d'assemblage au fond à droite : bardage gris, bandeau, grande porte ouverte sur un bloc, fenêtres hautes
  const ax = 0.86, az = -0.82, AW = 1.0, AD = 0.8, AH = 0.62;
  f.box(AW, AH, AD, ax, 0, az, 0xcfd4da);
  for (let i = 0; i < 12; i++) f.box(0.006, AH, 0.004, ax - AW / 2 + 0.04 + i * 0.084, 0, az + AD / 2 + 0.002, dk(0xcfd4da, 0.88));
  f.box(AW + 0.01, 0.06, 0.01, ax, AH - 0.12, az + AD / 2 + 0.004, GOLD === 0xd84a3e ? 0xd84a3e : 0x2f5f9a);
  f.box(0.42, 0.4, 0.008, ax - 0.1, 0, az + AD / 2 + 0.004, 0x3a3f48); f.box(0.36, 0.34, 0.004, ax - 0.1, 0.02, az + AD / 2 - 0.1, 0xfff1c9, true);
  f.box(0.3, 0.16, 0.2, ax - 0.1, 0, az + AD / 2 - 0.02, TOP);
  for (let i = 0; i < 4; i++) f.box(0.12, 0.06, 0.004, ax + 0.3, 0.44 - (i % 2) * 0.0, az + AD / 2 + 0.006 - (i > 1 ? 0 : 0), 0xc8e0ee, true);
  f.add(new THREE.BoxGeometry(AW + 0.04, 0.02, AD + 0.06), ax, AH + 0.04, az, 0x8a96a2, false, 0, 0.1);
  // les blocs de coque peints qui attendent, le chariot automoteur qui en porte un, les conteneurs, le bungalow du chantier
  for (const [x, z, c] of [[0.5, 0.0, TOP], [0.86, 0.0, RED], [0.68, 0.3, TOP]] as [number, number, number][]) { f.box(0.3, 0.16, 0.22, x, 0, z, c); f.box(0.3, 0.012, 0.22, x, 0.16, z, 0x8a3a34); }
  { const g = f.sub(0.9, 0.56, 0); g.box(0.36, 0.05, 0.2, 0, 0.02, 0, 0xf2b21a); for (const u of [-0.12, 0, 0.12]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.016, 8).rotateX(PI / 2), u, 0.02, s * 0.1, 0x1e1e22);
    g.box(0.3, 0.14, 0.2, 0, 0.07, 0, RED); g.box(0.05, 0.05, 0.05, 0.16, 0.07, 0.08, 0x2a3a4a); }
  for (let i = 0; i < 3; i++) f.box(0.34, 0.12, 0.14, -1.2, i * 0.122, -0.9 + (i % 2) * 0.01, [0xd84a3e, 0x3c7fd8, 0xf2c23a][(i + v) % 3]);
  f.box(0.34, 0.12, 0.14, -1.2, 0, -0.74, 0x4fa860);
  f.box(0.36, 0.14, 0.18, -1.18, 0, 0.3, 0xeceae4); f.box(0.36, 0.14, 0.18, -1.18, 0.14, 0.3, 0xeceae4); for (const y of [0.05, 0.19]) f.box(0.2, 0.05, 0.004, -1.18, y, 0.392, 0xfff1c9, true);
  f.box(0.012, 0.15, 0.1, -0.99, 0.0, 0.3, 0x4a5058, false, 0.5);
  // les projecteurs, les rouleaux de câble, les bouteilles de gaz, le pick-up, la cabine de toilettes, les mouettes
  for (const [x, z] of [[-1.35, 1.1], [0.35, 1.1], [-1.35, -0.4]]) floodMast(f, x, z, 0.9, PI / 4, 0x6a707a);
  coil(f, 0.4, 0.86, 0x3a3a40); coil(f, 0.56, 0.9, 0xf2b21a, 0.04);
  for (let i = 0; i < 4; i++) f.cyl(0.016, 0.016, 0.1, 6, 0.2 + i * 0.036, 0, -1.3, i % 2 ? 0x3a7a4a : 0x2a5a9a);
  { const g = f.sub(1.1, 1.0, PI / 2); g.box(0.24, 0.05, 0.11, 0, 0.02, 0, 0xf2f2ee); g.box(0.09, 0.05, 0.1, 0.05, 0.07, 0, 0xf2f2ee); g.box(0.004, 0.04, 0.09, 0.096, 0.08, 0, 0x2a3a4a); for (const u of [-0.07, 0.07]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 8).rotateX(PI / 2), u, 0.022, s * 0.056, 0x1e1e22); }
  f.box(0.08, 0.17, 0.08, 1.38, 0, 0.3, 0x3a7a4a);
  f.ball(0.02, X + 0.82, 1.3, gz, 0xf4f4f0, false, 1.5, 0.8, 0.9); f.ball(0.02, 1.2, 0.012, 1.32, 0xf4f4f0, false, 1.5, 0.8, 0.9);
  flagMast(f, ax + 0.42, az + 0.36, 0, 0.84, 0xc8ccd2);
  // la tour d'escaliers au bord du bassin, sa passerelle vers le pont ; la cantine du chantier et ses tables
  { const tx = X - 0.7, tz = -0.3; for (const [a, b] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) f.box(0.012, 0.56, 0.012, tx + a, 0.1, tz + b, 0x6a707a);
    for (let k = 0; k < 5; k++) f.box(0.11, 0.008, 0.11, tx, 0.18 + k * 0.1, tz, 0xf2b21a); for (let k = 0; k < 5; k++) f.add(new THREE.BoxGeometry(0.04, 0.006, 0.13), tx, 0.2 + k * 0.1, tz, 0x4a4f58, false, 0, 0.7);
    f.box(0.18, 0.01, 0.05, tx + 0.14, 0.5, tz, 0xf2b21a); f.box(0.18, 0.04, 0.004, tx + 0.14, 0.51, tz + 0.026, 0xf2b21a); }
  f.box(0.3, 0.12, 0.16, 0.5, 0, 1.0, 0xeceae4); f.box(0.32, 0.012, 0.22, 0.5, 0.12, 1.02, 0x2f5f9a); f.box(0.2, 0.05, 0.004, 0.5, 0.05, 1.082, 0xfff1c9, true);
  for (const x of [0.3, 0.7]) { f.cyl(0.04, 0.04, 0.008, 8, x, 0.06, 1.2, C.white); f.cyl(0.006, 0.006, 0.06, 4, x, 0, 1.2, 0x6a707a); f.cyl(0.004, 0.004, 0.12, 4, x, 0.06, 1.2, 0x6a707a); f.cone(0.08, 0.04, 6, x, 0.17, 1.2, x < 0.5 ? 0xd84a3e : 0xf2c23a); }
  person(f, 0.36, 1.26, PI, wear(3), { y: -0.03, arms: 'front', hat: 'none' }); person(f, 0.64, 1.14, 0, wear(0), { y: -0.03, arms: 'front', hat: 'helmet', hatColor: hc });
  for (let k = 0; k < 4; k++) f.box(0.05, 0.05, 0.05, 1.05 + (k % 2) * 0.06, 0, 1.2 + Math.floor(k / 2) * 0.06, 0xf28a3c);
  // seconde passe : la grue mobile qui lève une hélice devant la halle, les peintres sur leur échafaudage roulant, les vélos
  { const g = f.sub(0.2, -0.36, PI / 2); g.box(0.3, 0.05, 0.12, 0, 0.03, 0, 0xf2b21a); g.box(0.08, 0.06, 0.11, 0.13, 0.08, 0, 0xf2b21a); g.box(0.004, 0.04, 0.09, 0.171, 0.1, 0, 0x2a3a4a);
    for (const u of [-0.1, 0, 0.1]) for (const s2 of [-1, 1]) g.add(new THREE.CylinderGeometry(0.025, 0.025, 0.016, 8).rotateX(PI / 2), u, 0.025, s2 * 0.062, 0x1e1e22);
    g.box(0.08, 0.05, 0.08, -0.06, 0.08, 0, 0xd8a01a); g.add(new THREE.BoxGeometry(0.03, 0.03, 0.56).translate(0, 0, -0.28), -0.06, 0.12, 0, 0xf2b21a, false, 0, -0.9);
    g.box(0.003, 0.2, 0.003, -0.06, 0.37, -0.35, 0x2a2a2e); g.cyl(0.024, 0.024, 0.03, 8, -0.06, 0.32, -0.35, 0xc89a4a);
    for (let k = 0; k < 4; k++) g.add(new THREE.BoxGeometry(0.1, 0.01, 0.04).translate(0.05, 0, 0).rotateY(k * PI / 2), -0.06, 0.34, -0.35, 0xc89a4a); }
  { const sx = X - 0.66, sz = 0.6; for (const [a, b] of [[-0.05, -0.1], [0.05, -0.1], [-0.05, 0.1], [0.05, 0.1]]) f.box(0.01, 0.3, 0.01, sx + a, 0, sz + b, 0x9aa3ad);
    f.box(0.12, 0.01, 0.24, sx, 0.3, sz, 0xf2b21a); person(f, sx + 0.02, sz, PI / 2, wear(1), { y: 0.31, arms: 'up', hat: 'helmet', hatColor: hc }); f.cyl(0.012, 0.012, 0.02, 6, sx - 0.03, 0.31, sz + 0.06, 0xd84a3e); }
  for (let k = 0; k < 4; k++) { const x = -1.3 + k * 0.07; f.add(new THREE.TorusGeometry(0.022, 0.004, 3, 8), x, 0.024, 1.3, 0x2a2a2e, false, 0, 0, PI / 2); f.add(new THREE.TorusGeometry(0.022, 0.004, 3, 8), x, 0.024, 1.36, 0x2a2a2e, false, 0, 0, PI / 2); f.box(0.004, 0.004, 0.06, x, 0.04, 1.33, [0xd84a3e, 0x3c7fd8, 0x4fa860, 0xf2c23a][k]); }
  edge(f, 27 + v);
}

/** Âge futuriste : le chantier robotisé */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0][v], WHITE = 0xf2f6fa, GL = 0xbfe0ee, PALE = 0xdde8f0;
  f.box(2.9, 0.006, 2.9, 0, -0.008, 0, 0xdfe6ec);
  for (const s of [-1, 1]) f.box(0.012, 0.004, 2.6, X + s * 0.78, 0.0, 0.0, NEON, 'neon');
  for (const z of [-1.25, 1.12]) f.box(1.56, 0.004, 0.012, X, 0.0, z, 0xff4fc8, 'neon');
  // le bassin blanc et ses liserés, les tins lumineux
  const S = slipway(p, true);
  f.box(1.1, 0.03, 2.5, X, 0, 0, 0x3a4a5a);
  for (const s of [-1, 1]) { f.box(0.1, 0.1, 2.5, X + s * 0.6, 0, 0, WHITE); f.box(0.1, 0.01, 2.5, X + s * 0.6, 0.1, 0, NEON, 'neon'); }
  f.box(1.1, 0.12, 0.08, X, 0, 1.2, WHITE);
  for (let i = 0; i < 7; i++) { f.box(0.14, 0.04, 0.1, X, 0.03, -0.85 + i * 0.28, 0x8a96a2); f.box(0.14, 0.004, 0.1, X, 0.07, -0.85 + i * 0.28, NEON, 'neon'); }
  // la coque blanche profilée, son liseré de lumière ; l'avant encore en couples (l'imprimante n'y est pas arrivée)
  const hu = hull(p, S, { L: 2.1, B: 0.24, Hh: 0.36, ribs: 0x8a96a2, m: 12, rows: 5, port: 5, plate: false, deck: 0xe6edf3, plank: (r) => (r === 3 ? NEON : r < 2 ? 0x5a7088 : r % 2 ? WHITE : 0xe6edf3) });
  for (const s of [-1, 1]) S.pb(0.012, 0.012, 1.4, X + s * 0.15, ZC - 0.1, hu.top + 0.002, NEON, 0, 'neon');
  S.pb(0.3, 0.12, 0.5, X, hu.zs + 0.35, hu.top, WHITE);
  p.add(new THREE.SphereGeometry(0.16, 10, 5, 0, PI * 2, 0, PI / 2).scale(0.9, 0.5, 1.4), X, 0.05 + hu.top + 0.12, hu.zs + 0.35, GL, 0, true);
  // le portique d'impression : deux tours blanches, la poutre, la tête qui dépose la coque (lumière bleue)
  const gz = 0.5;
  for (const s of [-1, 1]) { f.box(0.07, 0.9, 0.07, X + s * 0.72, 0, gz, WHITE); f.box(0.072, 0.012, 0.072, X + s * 0.72, 0.45, gz, NEON, 'neon'); }
  f.box(1.52, 0.07, 0.09, X, 0.9, gz, WHITE); f.box(1.5, 0.012, 0.012, X, 0.97, gz, NEON, 'neon');
  f.box(0.14, 0.12, 0.12, X + 0.14, 0.82, gz, PALE); f.box(0.03, 0.26, 0.03, X + 0.14, 0.56, gz, WHITE);
  f.cone(0.03, 0.05, 6, X + 0.14, 0.51, gz, NEON, 'neon');
  for (let i = 0; i < 3; i++) f.box(0.01, 0.01, 0.01, X + 0.12 + i * 0.02, 0.48, gz + (i - 1) * 0.02, 0xbff0ff, 'neon');
  // les bras robots sur leurs socles, côté tribord : le premier balance sa tête
  for (const [i, z] of [[0, -0.5], [1, 0.1]] as [number, number][]) {
    f.cyl(0.05, 0.06, 0.06, 8, X + 0.66, 0, z, 0x8a96a2); f.cyl(0.03, 0.04, 0.16, 8, X + 0.66, 0.06, z, WHITE);
    const ap = f.w(X + 0.66, 0.24, z), ag = i === 0 ? (K.swing ?? K.sway)(ap, [0, 0, 1], 0.45, 0.25) : null, A = ag ? f.on(ag, ap) : f;
    A.box(0.03, 0.03, 0.03, X + 0.66, 0.22, z, NEON, 'neon');
    A.box(0.03, 0.3, 0.03, X + 0.66, 0.24, z, WHITE); A.box(0.03, 0.03, 0.03, X + 0.66, 0.54, z, NEON, 'neon');
    A.box(0.2, 0.026, 0.026, X + 0.56, 0.55, z, PALE, false, 0.5);
    A.box(0.014, 0.016, 0.02, X + 0.47, 0.5, z, 0xff4fc8, 'neon');
  }
  // le dôme de verre et sa tour de contrôle au fond à droite : socle, coupole allumée, nervures, anneau, la tour et son feu
  const dx = 0.82, dz = -0.82;
  f.cyl(0.52, 0.54, 0.06, 16, dx, 0, dz, WHITE);
  f.add(new THREE.SphereGeometry(0.5, 14, 6, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1), dx, 0.06, dz, GL, true);
  for (let i = 0; i < 4; i++) f.add(new THREE.TorusGeometry(0.5, 0.008, 3, 12, PI).rotateY((i * PI) / 4).scale(1, 0.62, 1), dx, 0.06, dz, WHITE);
  f.add(new THREE.TorusGeometry(0.5, 0.012, 3, 24).rotateX(PI / 2), dx, 0.07, dz, NEON, 'neon');
  f.box(0.3, 0.18, 0.2, dx - 0.12, 0.06, dz + 0.1, PALE);
  const tx = 1.28, tz = -0.24;
  f.cyl(0.07, 0.09, 0.06, 8, tx, 0, tz, WHITE); f.cyl(0.04, 0.05, 0.9, 8, tx, 0.06, tz, WHITE);
  f.cyl(0.13, 0.1, 0.1, 10, tx, 0.9, tz, 0x2a3a4a); f.cyl(0.132, 0.132, 0.06, 10, tx, 0.92, tz, GL, true); f.cyl(0.14, 0.13, 0.02, 10, tx, 1.0, tz, WHITE);
  f.add(new THREE.TorusGeometry(0.06, 0.006, 3, 12).rotateX(PI / 2), tx, 0.6, tz, NEON, 'neon');
  f.cyl(0.004, 0.008, 0.2, 4, tx, 1.02, tz, 0xc4cad2); f.ball(0.014, tx, 1.24, tz, 0xff4a3a, true);
  // l'hologramme du navire qui tourne sur son socle, l'ingénieure qui le commande
  const hx = -1.15, hz = 0.35;
  f.cyl(0.14, 0.16, 0.05, 10, hx, 0, hz, 0x2f4a66); f.cyl(0.13, 0.13, 0.006, 10, hx, 0.05, hz, NEON, 'neon');
  const hp = f.w(hx, 0.3, hz), hg = K.turn(hp, [0, 1, 0], 0.12), Ho = f.on(hg, hp);
  Ho.ball(0.05, hx, 0.3, hz, NEON, 'neon', 1.2, 0.5, 3); Ho.cone(0.02, 0.07, 4, hx, 0.32, hz + 0.12, NEON, 'neon'); Ho.box(0.006, 0.12, 0.006, hx, 0.3, hz, 0xffffff, 'neon');
  person(f, hx + 0.2, hz + 0.1, -PI / 2, WHITE, { arms: 'front', hat: 'none' }); f.box(0.03, 0.004, 0.022, hx + 0.16, 0.11, hz + 0.1, 0xbff0ff, 'neon');
  // le drone qui apporte un panneau de coque en tournant au-dessus du chantier
  const dp = f.w(0.0, 1.1, 0.2), dg = K.turn(dp, [0, 1, 0], 0.18), D = f.on(dg, dp);
  D.box(0.12, 0.02, 0.12, 0.7, 1.1, 0.2, 0x3a3f48); D.box(0.03, 0.012, 0.03, 0.7, 1.09, 0.2, NEON, 'neon');
  for (const [u, w] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) D.cyl(0.035, 0.035, 0.004, 8, 0.7 + u, 1.12, 0.2 + w, 0x9aa3ad);
  D.box(0.004, 0.08, 0.004, 0.7, 1.02, 0.2, 0x2a2a2e); D.box(0.22, 0.012, 0.12, 0.7, 1.0, 0.2, WHITE);
  // les panneaux de coque prêts, la navette autonome, les techniciens, les bornes, les arbres en bac, notre pavillon
  for (let i = 0; i < 4; i++) f.box(0.28, 0.02, 0.18, 0.58, i * 0.022, 0.2, i % 2 ? WHITE : 0xe6edf3);
  f.box(0.282, 0.004, 0.182, 0.58, 0.09, 0.2, NEON, 'neon');
  { const g = f.sub(0.72, 0.7, PI / 2); g.add(new THREE.CapsuleGeometry(0.06, 0.18, 3, 8).rotateZ(PI / 2), 0, 0.07, 0, WHITE); g.box(0.2, 0.04, 0.122, 0, 0.07, 0, 0x2a3a4a); g.box(0.26, 0.006, 0.124, 0, 0.026, 0, NEON, 'neon');
    for (const u of [-0.08, 0.08]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(PI / 2), u, 0.022, s * 0.058, 0x2a2a2e); }
  mason(K, f, X - 0.7, 0.6, PI / 2, 0xeef0f2, 0.3, 0, 'helmet', NEON);
  for (const [x, z, ry] of [[0.3, 0.7, PI], [0.42, 0.74, -2.6], [-1.1, -0.6, 0.6]] as [number, number, number][]) person(f, x, z, ry, [0x3a5a8a, 0xd84a8a, 0x2a8a8a][Math.round(x * 10 + 20) % 3], { hat: 'helmet', hatColor: WHITE });
  for (const x of [-1.3, 0.2, 1.3]) { f.cyl(0.01, 0.012, 0.08, 6, x, 0, 1.36, WHITE); f.cyl(0.011, 0.011, 0.01, 6, x, 0.08, 1.36, NEON, 'neon'); }
  for (const [x, z] of [[-1.3, -1.25], [-1.3, -0.9], [1.3, 1.25]]) { f.cyl(0.07, 0.07, 0.04, 8, x, 0, z, WHITE); f.cyl(0.01, 0.014, 0.12, 5, x, 0.04, z, 0x6a4a30); f.ball(0.08, x, 0.2, z, dk(LEAF, 0.9 + H(Math.round(x * 10), Math.round(z * 10)) * 0.2), false, 1, 1.1, 1); }
  flagMast(f, 0.36, -1.3, 0, 0.8, WHITE);
  for (const s of [-1, 1]) f.box(0.012, 0.012, 0.012, X + s * 0.3, 0.06 + hu.top + 0.0, -0.3, 0xfff0a0, true);
  // la salle de contrôle sous le dôme (pupitres qui luisent), le robot qui balaie, la file des capsules de pièces
  for (let i = 0; i < 3; i++) { f.box(0.08, 0.05, 0.05, 0.62 + i * 0.14, 0.06, -0.62, WHITE); f.box(0.07, 0.03, 0.004, 0.62 + i * 0.14, 0.11, -0.645, NEON, 'neon'); person(f, 0.62 + i * 0.14, -0.58, PI, [0x3a4a6a, 0x6a3a5a, 0x2a6a6a][i], { y: 0.06, hat: 'none' }); }
  { const g = f.sub(1.05, 0.2, 0.6); g.cyl(0.04, 0.045, 0.03, 10, 0, 0, 0, WHITE); g.cyl(0.03, 0.03, 0.006, 10, 0, 0.03, 0, NEON, 'neon'); }
  for (let i = 0; i < 4; i++) { const g = f.sub(1.0 + (i % 2) * 0.16, 0.95 + Math.floor(i / 2) * 0.2, 0); g.box(0.12, 0.08, 0.12, 0, 0.012, 0, i % 2 ? WHITE : PALE); g.box(0.124, 0.006, 0.124, 0, 0.05, 0, NEON, 'neon'); }
  person(f, 0.82, 1.0, PI / 2, WHITE, { arms: 'front', hat: 'helmet', hatColor: NEON });
  // seconde passe : l'auvent solaire des navettes et leur borne, les plants du jardin, le banc courbe, la baie d'essai des drones
  for (const [a, b] of [[0.3, 1.1], [0.3, 1.36], [0.72, 1.1], [0.72, 1.36]]) f.box(0.012, 0.2, 0.012, a, 0, b, WHITE);
  f.add(new THREE.BoxGeometry(0.48, 0.01, 0.32), 0.51, 0.2, 1.23, 0x2a3a5a, false, 0, -0.1); f.box(0.48, 0.006, 0.01, 0.51, 0.19, 1.39, NEON, 'neon');
  { const g = f.sub(0.42, 1.24, 0); g.add(new THREE.CapsuleGeometry(0.045, 0.1, 3, 8).rotateZ(PI / 2), 0, 0.05, 0, WHITE); g.box(0.12, 0.03, 0.092, 0, 0.05, 0, 0x2a3a4a); }
  { const g = f.sub(0.62, 1.24, 0); g.add(new THREE.CapsuleGeometry(0.045, 0.1, 3, 8).rotateZ(PI / 2), 0, 0.05, 0, PALE); g.box(0.12, 0.03, 0.092, 0, 0.05, 0, 0x2a3a4a); }
  for (let i = 0; i < 6; i++) f.cone(0.03, 0.08, 5, -1.36 + (i % 2) * 0.08, 0, -0.4 + i * 0.12, dk(0x4f8a44, 0.9 + H(i, 41) * 0.2));
  f.add(new THREE.TorusGeometry(0.12, 0.016, 3, 10, PI).rotateX(PI / 2), -1.1, 0.035, 1.0, WHITE);
  f.cyl(0.16, 0.16, 0.006, 16, 1.2, 0, 0.55, 0x3a4a5a); f.add(new THREE.RingGeometry(0.12, 0.13, 16).rotateX(-PI / 2), 1.2, 0.008, 0.55, NEON, 'neon');
  edge(f, 37 + v);
}

/** Version de loin : la cale, la coque en trois blocs, l'engin, l'atelier, mêmes couleurs */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q), dry = age >= 4, S = slipway(q, dry);
  const hullC = age === 2 ? HULLW : age === 3 ? 0x3a3f48 : age === 4 ? [0x23305a, 0x2a5a3a, 0x3a3a48][v] : 0xf2f6fa;
  const low = age === 3 || age === 4 ? 0xb0392e : hullC;
  if (dry) { f.box(1.3, 0.1, 2.5, X, 0, 0, age === 5 ? 0xf2f6fa : 0xa8aeb6); }
  else S.pb(0.8, 0.03, 2.4, X, (Z0 + Z1) / 2, -0.012, age === 2 ? C.darkwood : 0x5a4a3c);
  const L = age === 2 ? 1.75 : 2.05;
  S.pb(0.34, 0.12, L * 0.9, X, ZC, 0.07, low);
  S.pb(0.42, 0.22, L * 0.8, X, ZC, 0.19, hullC);
  S.pb(0.3, 0.12, 0.3, X, ZC - L / 2 + 0.22, 0.41, age === 2 ? WOOD : 0xf2f2ee);
  if (age === 2) {
    f.box(0.84, 0.36, 0.56, 0.8, 0, -0.95, 0x8a6a48); f.gable(0.9, 0.28, 0.62, 0.8, 0.36, -0.95, C.thatch);
    f.box(0.3, 0.86, 0.06, 0.32, 0, 0.62, C.darkwood); f.box(0.06, 0.5, 0.5, 0.58, 0.05, 0.82, WOOD);
    f.box(0.5, 0.14, 0.4, -1.06, 0, -1.0, 0x7a5636); f.box(0.56, 0.12, 0.16, -0.95, 0, -0.62, 0xc9a46c);
    f.box(2.9, 0.02, 0.28, 0, -0.008, 1.36, 0x8a6a48);
  } else if (age === 3) {
    const B = [0xa85e50, 0xb4685c, 0x9a5a48][v];
    f.box(0.9, 0.42, 0.6, 0.82, 0, -0.92, B); f.box(0.92, 0.1, 0.6, 0.82, 0.42, -0.92, C.slate);
    f.cyl(0.04, 0.06, 1.12, 5, 1.32, 0, -1.3, B);
    f.box(0.28, 0.26, 0.32, 0.36, 0.02, 0.5, 0xb8322c); f.box(0.1, 0.02, 0.9, 0.36, 0.56, 0.2, 0xb8322c);
    f.box(0.36, 0.12, 0.2, 0.42, 0, -0.5, 0x8a9096); f.box(0.3, 0.14, 0.4, -1.05, 0, -1.05, 0x7a5636);
    f.box(2.9, 0.03, 0.28, 0, -0.012, 1.36, 0x8a8478);
  } else if (age === 4) {
    const G = [0xf2c23a, 0xd84a3e, 0xf2c23a][v];
    f.box(1.0, 0.62, 0.8, 0.86, 0, -0.82, 0xcfd4da);
    for (const s of [-1, 1]) f.box(0.1, 1.2, 0.5, X + s * 0.82, 0, 0.4, G);
    f.box(1.76, 0.12, 0.14, X, 1.2, 0.4, G); f.box(0.3, 0.1, 0.24, X + 0.2, 0.64, 0.4, hullC);
    f.box(0.66, 0.16, 0.5, 0.68, 0, 0.15, hullC); f.box(0.34, 0.36, 0.3, -1.2, 0, -0.82, 0xd84a3e);
  } else {
    const N = [0x5ae0f0, 0xf05ab8, 0x7af0b0][v];
    f.cyl(0.52, 0.54, 0.06, 8, 0.82, 0, -0.82, 0xf2f6fa);
    f.add(new THREE.SphereGeometry(0.5, 8, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1), 0.82, 0.06, -0.82, 0xbfe0ee, true);
    f.cyl(0.05, 0.06, 0.92, 5, 1.28, 0, -0.24, 0xf2f6fa); f.cyl(0.13, 0.13, 0.12, 6, 1.28, 0.9, -0.24, 0xbfe0ee, true);
    for (const s of [-1, 1]) f.box(0.07, 0.9, 0.07, X + s * 0.72, 0, 0.5, 0xf2f6fa);
    f.box(1.52, 0.07, 0.09, X, 0.9, 0.5, 0xf2f6fa); f.box(1.5, 0.012, 0.012, X, 0.97, 0.5, N, 'neon');
    f.cyl(0.14, 0.16, 0.05, 6, -1.15, 0, 0.35, 0x2f4a66); f.box(0.28, 0.08, 0.18, 0.58, 0, 0.2, 0xf2f6fa);
  }
}

/** Le chantier naval des âges 2 à 5 et sa version de loin si le kit la prend */
export function shipyardModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(5, Math.max(2, age)), vv = ((v % 3) + 3) % 3;
  if (a === 2) age2(p, K, vv); else if (a === 3) age3(p, K, vv); else if (a === 4) age4(p, K, vv); else age5(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
